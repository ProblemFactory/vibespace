'use strict';
/**
 * AGENT FEEDBACK — THE ROUTES (lane agent-feedback; the model src/feedback-model.js, the store src/server/feedback-store.js).
 *
 * AGENT (Bearer vsst_ session / jbt_ job token — /api/agent/ is the auth layer's door; WHO is calling is the token's,
 * never the body's: the body carries text / about / kind only):
 *   POST /api/agent/feedback {text, about?, kind?} → {ok, report, duplicate, chars} — one report per 10 s per session
 *                                                     (429 `paced`, refused by name); a repeat of a report seen within
 *                                                     24 h bumps its count (`duplicate: true`)
 *   GET  /api/agent/feedback/mine                  → {reports} — this conversation's own reports (`vibespace-feedback list`);
 *                                                     lane feedback-forward-404: a report still on this instance carries
 *                                                     `forward` paused | refused | not-hub | declined (row B-5786) | waiting |
 *                                                     dropped (the forwarder's `forwardOf`), and `forwardWhy` beside waiting /
 *                                                     declined
 * OWNER (the cookie — auth.middleware + the write-origin gate stand before every route; an agent's bearer is refused
 * by name: the sheet is the owner's):
 *   GET   /api/feedback                            → {reports (newest first), open, dropped}
 *   PATCH /api/feedback/:id {status: open|handled} → {ok, report}
 * THE MAINTAINER HUB (lane feedback-forward — the rules src/feedback-forward-model.js; the origin's side
 * src/server/feedback-forward.js). Another INSTANCE calls these, never a browser: the collector's shared Bearer token
 * (src/telemetry.js collectorVerdict — the /api/telemetry/ingest door's own: 404 while VIBESPACE_TELEMETRY_INGEST_TOKEN is
 * unset, 403 on a bad token) and then the caller's origin key (X-VibeSpace-Feedback-Origin; the hub keeps its hash only —
 * the fleet shares ONE token, so the key, not the token, names the instance):
 *   POST /api/feedback/forward {text, about, kind, at, count, session, group, harness, origin {instance, id, version}}
 *                                                  → {ok, id, duplicate} — the body (≤ 64 KB) is read only after the token;
 *                                                     stored through the belt; the same origin's same id again = duplicate;
 *                                                     503 hub_full: no open report is pushed out for another (row B-5786);
 *                                                     400 body_bad: no JSON, or no report in it (lost on the way)
 *   GET  /api/feedback/forward/marks?since=N       → {marks: [{id (the origin's), status, version, note, by, at}], next, more}
 *                                                     — only the reports THIS origin key forwarded
 *   The reports taken and every refusal are journaled (marks served are not), bounded by the hour (doorJournal, row B-5786
 *   unit 3): by the origin key's hash and
 *   the refusal's code, never a name, an address or a word of a report. deploy/README.md states what a relay before them owes
 * The live copy every client draws is the `feedback` StateSync store (the store mirrors each change into it).
 */
const { sameToken } = require('../pairing-token.js'); // B-8dda: a raw secret is compared in constant time
const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands
const { addressableId } = require('../claude-lock-capture.js');
const express = require('express');
const FF = require('../feedback-forward-model.js');            // lane feedback-forward: the forward's rules
const { collectorVerdict } = require('../telemetry.js');      // the collector's ONE verdict (the ingest door's)
const { keyIdOf, HEADER, doorJournal } = require('../server/feedback-forward.js');

const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''));
const STATUS = { feedback_unread: 503, origin_key_bad: 400, origin_id_bad: 400, origin_instance_missing: 400, text_not_text: 400, text_missing: 400, text_too_long: 400, about_not_text: 400, about_too_long: 400, kind_unknown: 400, status_unknown: 400, paced: 429, not_found: 404, write_failed: 503, hub_full: 503 };
const answer = (res, r) => {
  if (r && r.ok) return res.json(r);
  if (r && r.retryAfterS) res.set('Retry-After', String(r.retryAfterS));
  return res.status(STATUS[r && r.code] || 400).json({ error: (r && r.error) || 'refused', code: (r && r.code) || 'refused', ...(r && r.retryAfterS ? { retryAfterS: r.retryAfterS } : {}) });
};

/** deps: store (feedback-store), activeSessions (Map), getJobs, groupOf(session, sessionId) → {id, name} | null,
 *  instance() → {name, version}; collectorToken() → the hub's VIBESPACE_TELEMETRY_INGEST_TOKEN ('' ⇒ the doors are off);
 *  selfKeyId() → this instance's own origin id (a forward from itself is answered `self` and kept once);
 *  forwardOf(id) → the report's forward state on this instance (lane feedback-forward-404); forwardWhy(id) → why a WAITING report
 *  waits ({ tries, lastWhy, since } — list B1, r12266), or the code by which the hub refused it for good ({ code });
 *  log / setTimeout: the two hub doors' journal (row B-5786) */
function registerFeedbackRoutes(app, { store, activeSessions, getJobs = () => null, groupOf = () => null, groupRead = () => null, instance = () => ({}), collectorToken = () => '', selfKeyId = () => null, forwardOf = () => null, forwardWhy = () => null, log = () => { }, setTimeout: setT = setTimeout }) {
  // the name the user's sidebar shows for a live session (src/session-name.js's ladder, the user's own rename aside): a
  // name GIVEN at creation / by a rename, else the harness's own title, else the live name ('Session N')
  const nameOf = (s) => (s && ((s._nameExplicit && s.name) || s._cliTitle || s.name || s.webuiName)) || null;
  const groupFor = (s, id) => { try { return s ? groupOf(s, id) : null; } catch { return null; } };
  // B-55dc: the report KEEPS its reporter's group — the Task Group store's first reads for this caller (a promise | null)
  const groupReadFor = (s, id) => { try { return s ? groupRead(s, id) : null; } catch { return null; } };
  const reportRead = new WeakSet();
  /** THE CALLER, from its token: { facts (the record's), ids (whose reports are "mine") } | null (answered) */
  const agentCaller = (req, res) => {
    const token = agentTokenOf(req, { body: false });
    if (token.startsWith('jbt_')) {
      const jm = getJobs && getJobs();
      const job = jm && jm.ready !== false && typeof jm.jobByToken === 'function' ? jm.jobByToken(token) : null;
      if (!job) { const h = (jm && typeof jm.tokenHeldAnswer === 'function' ? jm.tokenHeldAnswer(token) : null); if (h) { res.status(h.status).json({ error: h.error, code: h.code }); return null; } res.status(401).json({ error: 'unknown job token', code: 'unauthorized' }); return null; }   // B-f276 (r3230's table): jobs.json held ⇒ the hold by name
      let sid = null, s = null; const now = require('../server/groups-hold.js').ownerNow(job), lost = require('../server/groups-hold.js').ownerUnread(job);   // row B-34bd: whose live session the job is lent, and whose reports are its own, by what its conversation is called now
      if (lost) { res.status(lost.status).json({ error: lost.error, code: lost.code }); return null; }
      if (now) for (const [id, x] of activeSessions) if (x && addressableId(x) === now) { sid = id; s = x; break; }
      const key = now || `job:${job.id}`;
      return { read: groupReadFor(s, sid), ids: [key, sid], facts: { session: { id: key, name: nameOf(s) || `job ${require('../job-model.js').labelVia(jm)(job) || job.id}` }, group: groupFor(s, sid), harness: s ? (s.backend || 'claude') : null, instance: instance() } };
    }
    if (!token.startsWith('vsst_')) { res.status(401).json({ error: 'missing session token — vibespace-feedback runs inside a VibeSpace session', code: 'unauthorized' }); return null; }
    for (const [id, s] of activeSessions) {
      if (!s || !sameToken(token, s.agentToken)) continue;
      const cid = addressableId(s);
      return { read: groupReadFor(s, id), ids: [cid || id, id], facts: { session: { id: cid || id, name: nameOf(s) }, group: groupFor(s, id), harness: s.backend || 'claude', instance: instance() } };
    }
    res.status(401).json({ error: 'unknown session token', code: 'unauthorized' });
    return null;
  };
  const ownerOnly = (req, res) => {
    if (!isAgentBearer(req)) return true;
    res.status(403).json({ error: 'the feedback list is the user\'s — an agent files with vibespace-feedback and reads its own with vibespace-feedback list', code: 'agent_forbidden' });
    return false;
  };
  const body = (req) => (req.body && typeof req.body === 'object' ? req.body : {});

  // ── agent ──
  app.post('/api/agent/feedback', function feedbackRoute(req, res) {
    const c = agentCaller(req, res);
    if (!c) return;
    if (c.read && !reportRead.has(req)) { reportRead.add(req); c.read.then(() => feedbackRoute(req, res), () => feedbackRoute(req, res)); return; }   // B-55dc: the label from a READ answer
    const b = body(req);
    // B-574d family (4), S-small (主开发 r12116): a NEW report is answered once the forward outbox has it on disk — the answer
    // rides that landing (the store writer's synchronous road: at the hub's stop it goes out inside the exit's flush), the loop
    // never waits for it; a refusal, a repeat or no forward target is answered at once, as before
    store.report({ text: b.text, about: b.about, kind: b.kind }, c.facts, { answer: (r) => { try { require('../store-writer.js').identityAtExit(res); answer(res, r); } catch { } } });
  });
  app.get('/api/agent/feedback/mine', (req, res) => {
    const c = agentCaller(req, res);
    if (!c) return;
    if (typeof store.isHeldUnread === 'function' && store.isHeldUnread()) { const w = store.list().unread; return res.status(503).json({ error: w, code: 'feedback_unread', unread: w, reports: [] }); }   // r3104 (a): held — never «no reports filed»
    res.json({ reports: store.mine(c.ids).map((r) => { const f = forwardOf(r.id); if (!f) return r; const w = f === 'waiting' || f === 'declined' ? forwardWhy(r.id) : null; return { ...r, forward: f, ...(w ? { forwardWhy: w } : {}) }; }) });   // list B1: a waiting report says why, one refused for good the hub's code
  });
  // ── owner ──
  app.get('/api/feedback', (req, res) => {
    if (!ownerOnly(req, res)) return;
    res.json(store.list());
  });
  app.patch('/api/feedback/:id', (req, res) => {
    if (!ownerOnly(req, res)) return;
    answer(res, store.setStatus(String(req.params.id || ''), String(body(req).status || '')));
  });
  // ── the maintainer hub: another instance (lane feedback-forward) — the collector's token, then the caller's origin key ──
  const journal = doorJournal({ log, setTimeout: setT });
  /** a refusal of these doors, journaled by its code */
  const refuse = (res, status, code, error) => { journal.refused(code); res.status(status).json({ error, code }); };
  const collector = (req, res) => {
    const v = collectorVerdict(req.headers && req.headers.authorization, collectorToken());
    if (v.ok) { const ver = (instance() || {}).version; if (ver) res.set(FF.VERSION_HEADER, String(ver)); return true; }   // lane feedback-forward-404: the release, to a caller holding the token
    refuse(res, v.status, v.status === 404 ? 'collector_disabled' : 'bad_token', v.error);
    return false;
  };
  const originOf = (req, res) => {
    const k = String((req.headers && req.headers[HEADER.toLowerCase()]) || '');
    if (FF.KEY_RE.test(k)) return keyIdOf(k);
    refuse(res, 400, 'origin_key_missing', `the origin key is missing (${HEADER})`);
    return null;
  };
  const forwardJson = express.json({ limit: FF.LIMITS.bodyMax });
  const readForward = (req, res, next) => forwardJson(req, res, (e) => (!e ? next() : e.status === 413 ? refuse(res, 413, 'too_large', `the report is over ${FF.LIMITS.bodyMax / 1024} KB`) : refuse(res, 400, 'body_bad', 'the body is not JSON')));
  app.post('/api/feedback/forward', (req, res, next) => { if (collector(req, res)) readForward(req, res, next); }, (req, res) => {
    const key = originOf(req, res);
    if (!key) return;
    if (key === selfKeyId()) return res.json({ ok: true, self: true });   // a hub whose own target is itself: the report is here already
    if (!Object.keys(body(req)).length) return refuse(res, 400, 'body_bad', 'no report in the body: it, or its Content-Type, was lost on the way');   // row B-5786: the road's fault, never «text_missing» — that code drops the report
    const r = store.receive(body(req), { key });
    if (!r.ok) { journal.refused(r.code || 'refused'); return answer(res, r); }
    journal.took(key, r.duplicate);
    res.json({ ok: true, id: r.report.id, duplicate: r.duplicate });
  });
  app.get('/api/feedback/forward/marks', (req, res) => {
    if (!collector(req, res)) return;
    const key = originOf(req, res);
    if (!key) return;
    const m = store.marks(key, Number(req.query && req.query.since) || 0);
    if (m && m.ok === false) { journal.refused(m.code || 'refused'); return answer(res, m); }   // r3193: the list held — 503 feedback_unread (the origin's cursor stays, it asks again)
    res.json(m);
  });
}

module.exports = { registerFeedbackRoutes };
