'use strict';
// THE CONNECTION DOOR (row B-2565 «Connections», unit U3 «the agent's own run» — lane bl-windows, 主开发 r10733): the agent CLI
// `vibespace-connection` (data/bin) asks HERE. Every route sits under the agent prefix (src/door.js: an /api/agent/ path is a door its
// route judges by its OWN bearer — never the cookie). ORCH, thin, beside src/server/exit-routes.js's pattern:
//   · THE CALLER: a live conversation's own bearer (vsst_), or a RUNNING Background Work job's own bearer (jbt_) acting AS ITS OWNER
//     conversation's live session — no wider (the exit door's road, B-36d1: nothing is copied into the job).
//   · THE VERDICT AT EVERY CALL, FAILING CLOSED (r10733 law 1): the switch off, the connections store not read, no such connection,
//     a conversation on a paired machine (the tool and its sign-in are this hub's machine's), the grants file not read, no grant row
//     that admits the caller NOW — each refused BY NAME with what to do. Nothing is kept between calls: the CLI asks again each time.
//   · DECLARED FIELDS ONLY (r10733 law 4): a connection's label, its state as its last reading says it (signed in / signed out /
//     unknown), the expiry when one was declared and read, and when it was read — never the tool's raw answer, never a byte of the
//     tool's sign-in (the hub never reads it: U1's law), never a vault entry.
//   · THE ASK CARRIES THE CONNECTION's ID AND NOTHING OF THE COMMAND (r10733 law 3): no route reads a body or a query field; the agent's
//     command line never reaches the hub, a journal line or a card (the record of use is U4's, ruled there).
//   · A RUN: the verdict, then — only when the last reading SAYS signed out — `approval_needed` (unknown never blocks); else THE
//     HAND-OUT (r10799 / r10802): the declared names through THE ONE RULE (CM.declaredValues — the write, U2's two runs and this ask it,
//     r10800 R2), their values as this hub holds them; a VALUE the shapes module masks is NEVER handed — the run is refused by name
//     (`value_held_back`: the conversation asks the user to change the declaration) and the names held back are noted on the row (the
//     store's ONE writer, once a name, NEVER the value). After the command's non-zero exit the CLI reports it (`failed`): judged again,
//     one status read at most a minute (the engine's), a card only where the reading SAYS signed out, and the conversation is noted
//     among the waiters (woken once the person approves: U5). A run the READING refuses (`approval_needed`, after the grant) and a `request` met by a reading «signed out» note it the same way (r11422 (A1)).
//     A conversation on a paired machine gets ONE answer before the store is read, whatever the id (r10800 R8). NO TURN IS STARTED
//     HERE (r10733: no spend reason).
const GM = require('../grant-model.js');
const CM = require('../connection-model.js');
const SS = require('../secret-shapes.js');
const R = require('../window-reach.js');
const PRINCIPAL = require('../browser-job-principal.js');
const { addressableId, liveForkPending, waitingForkOf } = require('../claude-lock-capture.js');
const { sameToken } = require('../pairing-token.js');
const { agentTokenOf, windowNames } = require('../window-standing.js');   // the one reader of the token a window's agent hands · what carries the window's name

const DOOR = 'connection';
const STATUS = Object.freeze({ connections_off: 409, store_unreadable: 503, grants_unreadable: 503, no_such_connection: 404, connection_hub_only: 409,
  not_granted: 403, approval_needed: 409, value_held_back: 409, session_token_required: 401, unavailable: 503, job_not_running: 409, job_no_owner: 409, owner_not_running: 409 });
/** what to do, per refusal — said with it (r10733 law 1) */
const WAY = Object.freeze({
  connections_off: 'the user turns on «Connections» in Settings (Integration); nothing was run',
  store_unreadable: 'VibeSpace reads the declared connections again by itself; run it again in a few minutes — nothing was run',
  grants_unreadable: 'VibeSpace cannot read who may use what right now, so it refuses every grant; run it again once it reads — nothing was run',
  no_such_connection: 'vibespace-connection list names the connections open to this conversation',
  connection_hub_only: 'a connection\'s tool and its sign-in are on the VibeSpace machine: run it from a conversation on that machine',
  not_granted: 'the user chooses which conversations a connection serves: ask them to choose this one; nothing was run',
  approval_needed: 'its last reading says it is signed out: vibespace-connection request <id> asks the user to sign in; nothing was run',
  value_held_back: 'ask the user to change the connection\'s declaration (that name, or the value VibeSpace runs with) — a value that reads as a secret is never handed; nothing was run',
  session_token_required: 'run it inside a VibeSpace conversation or a Background Work job',
  job_not_running: 'only a running job may ask', job_no_owner: 'create the job from a conversation', owner_not_running: 'the user resumes this job\'s conversation; the job\'s next call is judged again',
});
const HUB_ONLY = 'this conversation runs on a paired machine; a connection\'s tool runs on the VibeSpace machine';
/** r11422 (A1): what a caller the reading refused is told once it waits — the CLI's own English, true in each state */
const WAITS = 'nothing was run; this conversation now waits for the sign-in: it is woken once the person approves it if it runs on this VibeSpace then, else at a later status check; a wake refused then (by the spend guard, or with no way in) reaches it at its next turn';
const STATE = (lr) => (!lr ? 'unknown' : lr.signedIn === true ? 'signed in' : lr.signedIn === false ? 'signed out' : 'unknown');

function create({ app = null, activeSessions, getStore, getEngine = () => null, getGrants, getJobs = () => null, getRecord = () => null, groupsOf = null, lineageOf = null, groupNameOf = null,
  serverSetting = () => undefined, env = process.env, log = console } = {}) {
  const on = () => { try { return serverSetting('connections.cliLogins') === true; } catch { return false; } };
  const bearerOf = (req) => agentTokenOf(req, { body: false });
  const no = (code, why, extra = {}) => ({ ok: false, code, error: why, ...(WAY[code] ? { hint: WAY[code] } : {}), ...extra });
  const send = (res, v) => { const { httpStatus, ...body } = v; res.status(v.ok ? 200 : (httpStatus || STATUS[v.code] || 409)).json(body); };

  /** THE CALLER → { s, id, job } | a refusal: a live conversation's vsst_, or a running job's jbt_ as its owner's LIVE session */
  function callerOf(req) {
    const token = bearerOf(req);
    if (token.startsWith('vsst_')) {
      for (const [id, s] of activeSessions) if (sameToken(token, s.agentToken)) return { s, id, job: null };
      return no('session_token_required', 'missing or unknown session token');
    }
    if (!token.startsWith('jbt_')) return no('session_token_required', 'missing or unknown session token');
    const jm = (() => { try { return getJobs(); } catch { return null; } })();
    if (!jm || !jm.ready || typeof jm.jobByToken !== 'function') return no('unavailable', (jm && typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) || 'the jobs engine is not ready — retry shortly');
    const job = jm.jobByToken(token);
    if (!job) {
      const h = typeof jm.tokenHeldAnswer === 'function' ? jm.tokenHeldAnswer(token) : null;   // the jobs store held: its hold by name (the exit door's form)
      if (h) return { ok: false, code: h.code, error: h.error, httpStatus: h.status };
      return no('session_token_required', 'unknown job token');
    }
    if (!PRINCIPAL.isRunningJob(job)) return no('job_not_running', 'this job is not running');
    const cid = require('./groups-hold.js').ownerNow(job), unread = require('./groups-hold.js').ownerUnread(job);   // row B-34bd: what the job's conversation is called now, or why that is not known
    if (unread) return { ok: false, code: unread.code, error: unread.error, httpStatus: unread.status };
    if (!cid) return no('job_no_owner', 'this job belongs to no conversation');
    for (const [id, s] of activeSessions) if (addressableId(s) === cid) return { s, id, job: { id: String(job.id) } };
    return no('owner_not_running', 'this job\'s conversation is not running on this VibeSpace');
  }
  /** the caller's facts NOW for the grant model: its keys, its Task Groups and their parents (a throw ⇒ unreadable, never «none») */
  function factsOf(s, id) {
    const keys = addressableId(s) ? R.callerKeys(s, id) : windowNames(s, id, { browser: false });   // (row B-0848: a terminal that is nobody answers to none)
    let groupIds = [], inheritedGroupIds = [], groupsUnreadable = false;
    if (typeof groupsOf === 'function') {
      try { const gs = groupsOf(s, id) || []; groupIds = gs.map((g) => String(g && typeof g === 'object' ? g.id : g)); if (gs.unread) groupsUnreadable = true; } catch { groupsUnreadable = true; }
    }
    if ((!groupsUnreadable || groupIds.length) && typeof lineageOf === 'function') {   /* row B-96a4: of a list still being read too, as the exit */ try { inheritedGroupIds = (lineageOf(groupIds) || []).map(String); } catch { groupsUnreadable = true; } }
    return { conversationKeys: keys.map(GM.keyFromSessionKey).filter(Boolean), groupIds, inheritedGroupIds, groupsUnreadable, forkPending: !!liveForkPending(s), forkOf: waitingForkOf(s) };   // row B-34bd: + a waiting fork's source, for a list that leaves that one out
  }
  /** THE VERDICT (r10733 law 1: at every call, failing closed) → { ok, row } | a refusal */
  function judge(connectionId, c) {
    if (!on()) return no('connections_off', 'Connections are off in this VibeSpace\'s settings');
    if (c.s && c.s.host) return no('connection_hub_only', HUB_ONLY);   // r10800 R8: ONE answer for a paired machine, before the store is read, whatever the id
    const store = (() => { try { return getStore(); } catch { return null; } })();
    if (!store || (typeof store.readable === 'function' && store.readable() !== true)) return no('store_unreadable', 'the declared connections cannot be read right now');
    const row = store.get(String(connectionId || ''));
    if (!row) return no('no_such_connection', 'no connection by that id');
    const grants = (() => { try { return getGrants(); } catch { return null; } })();
    let rows = null;
    try { rows = grants && typeof grants.rowsFor === 'function' ? grants.rowsFor(DOOR, row.id) : null; } catch { rows = null; }
    if (!Array.isArray(rows) || rows.some((r) => r && r.unreadable)) return no('grants_unreadable', 'who may use what cannot be read right now');
    const v = GM.admits(rows, factsOf(c.s, c.id));
    if (!v.ok) return no('not_granted', v.code === 'groups_unreadable' ? `${GM.unreadWhy(v, 'this conversation\'s Task Groups cannot be read right now, and a group could decide')} — nothing waits here for that: call again in a moment; if it repeats, tell the user` : v.code === 'excepted' ? `this conversation is excepted from the connection${GM.archivedWords(v, groupNameOf)}` : 'the connection is not open to this conversation');
    return { ok: true, row };
  }
  /** the declared fields of a connection — never the tool's raw answer */
  const fieldsOf = (row) => { const lr = row.lastReading || null; return { id: row.id, label: row.label, state: STATE(lr), expiresAt: lr && Number.isFinite(lr.expiresAt) ? lr.expiresAt : null, asOf: lr && Number.isFinite(lr.asOf) ? lr.asOf : null }; };
  /** a VALUE the tree's one shapes module masks (a word inside a URL, a pasted credential under a plain name); a judge that throws
   *  holds the value back (failing closed) */
  const masked = (v) => { try { return SS.redactSecrets(v, { runs: true }).redacted > 0 || SS.hasTokenShape(v); } catch { return true; } };
  /** THE HAND-OUT (r10799 / r10800 / r10802): the declared names through THE ONE RULE, their values as this hub holds them; a value
   *  that reads as a secret is NEVER handed, and the names held back are noted on the row (the store's ONE writer, once a name, NEVER
   *  the value; none held back clears it) → { env } | { held: [names] } */
  function handOut(row) {
    const { values } = CM.declaredValues(row, env);
    const held = Object.keys(values).filter((n) => masked(values[n]));
    try { const st = getStore(); if (st && typeof st.noteHeldBack === 'function') st.noteHeldBack(row.id, held.map((name) => ({ name, why: CM.HELD_WHY[0] }))); } catch (e) { log.warn(`[connections] the held-back names could not be noted: ${e && e.message}`); }
    return held.length ? { held } : { env: values };
  }
  const conversationOf = (c) => addressableId(c.s) || null;
  /** the conversation's name as THIS hub holds it (the sidebar's) — never a word the agent sent (r10800 R4) */
  const conversationNameOf = (c) => String((c.s && (c.s.name || c.s.webuiName)) || c.id || '');
  /** U4 (主开发 r10857 (8)) — THE RECORD: ONE line a run or a request of a KNOWN caller (one the door judged): the connection, the
   *  conversation or job (ids — the names are read live where the record is drawn), the verdict by its code. Never a word of the
   *  command (none reaches here); a record that cannot write never changes the answer. */
  const noteOf = (verdict, connectionId, c) => {
    const conversation = c && c.s ? conversationOf(c) : null, job = c && c.job ? c.job.id : null;
    if (!conversation && !job) return;   // r10989 small: no known caller, no line (and no warn a call)
    const v = CM.VERDICTS.includes(verdict) ? verdict : 'unavailable';   // r10989 S2: a judged request leaves its line — a code outside the table kept as «unavailable»
    try { const rec = getRecord(); if (rec && CM.ID_RE.test(String(connectionId || ''))) rec.note({ connection: String(connectionId), conversation, job, verdict: v }); }
    catch (e) { log.warn(`[connections] the record line was not noted: ${e && e.message}`); }
  };
  /** a run's ONE ask: the verdict, `approval_needed` only when the reading SAYS signed out, else the hand-out */
  function runAnswer(id, c) {
    const v = judge(id, c);
    if (!v.ok) return v;
    if (v.row.lastReading && v.row.lastReading.signedIn === false) {
      // r11422 (A1): the GRANT is judged first (judge above: a caller refused not_granted never reaches here, so it never waits); a
      // caller it admits, refused by the READING, waits — through the engine's one writer, once — and is told so in true words
      let noted = null;
      try { const engine = getEngine(); noted = engine && typeof engine.noteRefused === 'function' ? engine.noteRefused(v.row.id, { conversation: conversationOf(c) }) : null; } catch { noted = null; }
      return no('approval_needed', 'its last reading says it is signed out', noted && noted.waiting ? { waiting: true, hint: WAITS } : {});
    }
    const h = handOut(v.row);
    if (h.held) return no('value_held_back', `the value VibeSpace holds for «${h.held.join('», «')}» reads as a secret, so it is never handed to a run`);
    return { ok: true, connection: fieldsOf(v.row), env: h.env };
  }

  const api = {
    /** the connections open to this caller (each judged now) */
    list(c) {
      if (!on()) return no('connections_off', 'Connections are off in this VibeSpace\'s settings');
      if (c.s && c.s.host) return no('connection_hub_only', HUB_ONLY);   // r10800 R8: before the store is read
      const store = (() => { try { return getStore(); } catch { return null; } })();
      if (!store || (typeof store.readable === 'function' && store.readable() !== true)) return no('store_unreadable', 'the declared connections cannot be read right now');
      const out = [];
      for (const r of (store.list().connections || [])) { const v = judge(r.id, c); if (v.ok) out.push(fieldsOf(v.row)); else if (v.code === 'grants_unreadable') return v; }
      return { ok: true, connections: out };
    },
    status(id, c) { const v = judge(id, c); return v.ok ? { ok: true, connection: fieldsOf(v.row) } : v; },
    /** a run's ONE ask (runAnswer) and its record line: `used`, or the refusal's own code */
    run(id, c) { const a = runAnswer(id, c); noteOf(a.ok ? 'used' : a.code, id, c); return a; },
    /** after the command's non-zero exit: judged again; the engine reads (≤ 1 a minute), a card only where it SAYS signed out, a waiter */
    async failed(id, c) {
      const v = judge(id, c);
      if (!v.ok) return v;
      const engine = getEngine();
      if (!engine || typeof engine.agentReport !== 'function') return { ok: true, connection: fieldsOf(v.row), carded: false };
      return engine.agentReport(v.row.id, { kind: 'failed', conversation: conversationOf(c), conversationName: conversationNameOf(c) });
    },
    /** the agent asks the person to look: the ONE card, naming the conversation that asks; with the reading «signed out» it also waits (r11422) */
    async request(id, c) {
      const v = judge(id, c);
      if (!v.ok) { noteOf(v.code, id, c); return v; }
      const engine = getEngine();
      if (!engine || typeof engine.agentReport !== 'function') { noteOf('unavailable', v.row.id, c); return no('unavailable', 'the connection engine is not ready — retry shortly'); }
      const r = await engine.agentReport(v.row.id, { kind: 'request', conversation: conversationOf(c), conversationName: conversationNameOf(c) });
      noteOf(r && r.ok ? 'requested' : (r && r.code) || 'unavailable', v.row.id, c);
      return r;
    },
  };

  if (app) {
    // law 3: the ask carries the connection's id and nothing of the command — no route reads a body or a query field
    const caller = (req, res) => { const c = callerOf(req); if (!c.ok && c.ok !== undefined) { send(res, c); return null; } return c; };
    app.get('/api/agent/connection', (req, res) => { const c = caller(req, res); if (!c) return; try { send(res, api.list(c)); } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: (e && e.message) || 'failed' }); } });
    app.get('/api/agent/connection/:id', (req, res) => { const c = caller(req, res); if (!c) return; try { send(res, api.status(req.params.id, c)); } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: (e && e.message) || 'failed' }); } });
    app.post('/api/agent/connection/:id/run', (req, res) => { const c = caller(req, res); if (!c) return; try { send(res, api.run(req.params.id, c)); } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: (e && e.message) || 'failed' }); } });
    app.post('/api/agent/connection/:id/failed', async (req, res) => { const c = caller(req, res); if (!c) return; try { send(res, await api.failed(req.params.id, c)); } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: (e && e.message) || 'failed' }); } });
    app.post('/api/agent/connection/:id/request', async (req, res) => { const c = caller(req, res); if (!c) return; try { send(res, await api.request(req.params.id, c)); } catch (e) { res.status(500).json({ ok: false, code: 'failed', error: (e && e.message) || 'failed' }); } });
  }
  return { ...api, judge, callerOf, factsOf, DOOR };
}

module.exports = { create, DOOR, STATUS, WAY };
