'use strict';
/**
 * BROWSER ACTION-TRACE + HOUSEKEEPING ROUTES (agent browser P5,
 * docs/design-agent-browser-v2.md §4.5 / §6.4 / §7.1 / §8 step 3, D7 / D8 /
 * D35). Thin: every decision is src/browser-trace.js's (PURE); the files, the
 * timers and the two seams are src/server/browser-trace.js's (ORCH); a route
 * decides nothing. `host` is a parameter refused by name (local-only).
 *
 *   UI (cookie-authed)
 *   GET    /api/browser/actions?sessionId=&conversation=&browserKey=&profile=&from=&to=&limit=
 *                                                 ONE conversation's actions — matched by its webui id OR by its browser key:
 *                                                 the key a LIVE session carries, the key the bindings store holds for a
 *                                                 `conversation` (the CLI's own id — a STOPPED conversation's cards still find
 *                                                 their actions, the point of a review), or a `browserKey` given outright (a
 *                                                 resume re-carries the key, the webui id churns); at least one of the three;
 *                                                 `profile` = a profile id, `ephemeral`, or empty for every scope; oldest first
 *   GET    /api/browser/sessions?conversation=&browserKey=&sessionId=&profile=&session=
 *                                                 (2026-09-27) the BROWSER SESSIONS — cookie only, the agent routes get
 *                                                 nothing new: one conversation's (matched like /actions: the live key, the
 *                                                 bindings store's key for `conversation`, a key given outright; its
 *                                                 helpers' browsers included) or one profile's (`profile` alone = every
 *                                                 conversation's sessions on it), newest first — `{traceOn, limit, browserKey,
 *                                                 keyFrom, sessions:[{id, implicit, browserKey, child, profileId, ephemeral,
 *                                                 label, startAt, endAt, open, reason, count, durationMs, frameEntries,
 *                                                 framesRemoved, frameBytes}], entries?, entriesTotal?}`; `session=bs-…` adds that
 *                                                 session's action list (`entries`, oldest first, the NEWEST 1000 — a cut is
 *                                                 named by `entriesTotal`; an entry's frames may be gone)
 *                                                 BROWSE YOURSELF (B-6ae8): `browserKey` may be the user's own `hu-<hex>` —
 *                                                 his browsing sessions (`holder: 'user'`, `recorded`) and his recorded acts
 *   GET    /api/browser/actions/:id                 one entry (never the bytes)
 *   GET    /api/browser/actions/:id/frame/:which    the before|after JPEG (image/jpeg, nosniff, private cache)
 *   GET    /api/browser/housekeeping              the panel: every registry row with its state + why + size, the ephemeral
 *                                                 trace digest, the adoptable orphans (§8 step 3), the forgotten ledger,
 *                                                 the last sweep, the limits — NOTHING here is a deletion
 *   POST   /api/browser/housekeeping/sweep        run the retention sweep now; answers what it removed and why
 *   GET    /api/browser/profiles/:id/use          "Who can use it" as the dialog draws it — FRESH (never the panel's copy):
 *                                                 {profile, use:{mode, who:[session rows (key, conversationId, live,
 *                                                 sessionId, name) | task rows (id, title, deleted)]}, base, usedBy, createdBy}
 *   PATCH  /api/browser/profiles/:id              { record?, label?, notes?, sharing?, use?, base? } — the editable fields;
 *                                                 "Who can use it" is a LIST (2026-09-27): `use` {mode:'all'} | {mode:'only',
 *                                                 who:[{kind:'task', id} | {kind:'session', key} | {kind:'session', session:
 *                                                 <webui id>}]} + the `base` stamp the dialog read (409 list-changed when the
 *                                                 list moved — nothing written); a picked live session is resolved to its
 *                                                 browser key by routes/browser.js's ONE resolver (one refusal ⇒ nothing
 *                                                 written); a narrowing detaches every lease the new list no longer admits
 *                                                 (each live one hears it on its next message), an unreadable Task Group list
 *                                                 keeps its lease (`undecided`); the 2.369.194 `scope`/`conversation` body is
 *                                                 refused by name; anything else refused by name
 *   POST   /api/browser/profiles/:id/forget       { release?, unpin? } archive-THEN-remove (the dir is moved beside itself, a
 *                                                 ledger row is filed BEFORE the record goes); 409 leased / running; 400 not_ours
 *                                                 by provider row; lane S2: a PINNED profile is refused `pinned` {count, names}
 *                                                 unless unpin. Owner ruling A (6): the row's Delete… sends release + unpin —
 *                                                 every lease detached by the user and the browser stopped first, then every pin
 *                                                 naming it cleared (lane S2's `unpinProfile`, the cleared MARK), then the set-aside
 *   POST   /api/browser/orphans/adopt             { dir, label }   label an unregistered directory in place
 *   POST   /api/browser/orphans/forget            { dir }          move an orphan aside + ledger row (never deleted by itself)
 *   POST   /api/browser/forgotten/:fid/delete     THE one permanent deletion — a human's click on a forgotten row
 *   GET    /api/browser/recordings/:profileId     the per-profile screencast files (D7 opt-in)
 *   GET    /api/browser/recordings/:profileId/:file   one file (video/webm | video/mp4)
 */
const path = require('path');
const fs = require('fs');
const express = require('express');
const T = require('../browser-trace.js');
const BS = require('../browser-sessions.js'); // 2026-09-27: the session ids and the pairing's shape
/** How many of one session's actions `GET /api/browser/sessions?session=` carries (the newest; `entriesTotal` says how many there are). */
const ENTRIES_MAX = 1000;
const B = require('../browser-profiles.js');
const GM = require('../grant-model.js'); // row B-96a4: a list of a holder's Task Groups for the page names living ones alone
const { answerTo } = require('../server/team-facts.js');   // row B-5418: whom an answer in For you lets use a profile, where the one who asked is of a team
const HM = require('../browser-human.js'); // BROWSE YOURSELF (B-6ae8): the user's own key (`hu-<hex>`) names his recorded sessions
const { partsOf } = require('../server/browser-goes-on.js');
/** WHAT IS ASKED FOR → { browserKey, keyFrom, whose, of }, `whose` = the conversation it is (null: a browser named outright), `of` for the recorder's readers: a window's or a stopped conversation's own parts of the browsers' records (row B-8656: up to a clear the one's before, from there on the
 *  next one's), else all that was done in the browser named outright. A window's id speaks for the steps of other browsers, as long as only one conversation has run in it. */
function askedOf({ sessionId, conversation, givenKey }) {
  const live = sessionId ? (ctx?.activeSessions?.get?.(sessionId) || null) : null;
  const { key, keyFrom, parts, conversationId: whose } = partsOf({ session: live, conversationId: conversation || null, bindings: ctx?.bindings || null });
  const by = live && Array.isArray(live._letGoThreads) && live._letGoThreads.length ? null : sessionId || null;
  return key ? { browserKey: key, keyFrom, whose, of: { parts, sessionId: by } } : givenKey ? { browserKey: givenKey, keyFrom: 'given', whose: null, of: { browserKey: givenKey, sessionId: by } } : { browserKey: null, keyFrom: null, whose: null, of: { sessionId: by } };
}
/** verify r1 (H1): the user's recorded browsing (his sessions, his acts, their frames) is answered to HIS cookie only — an
 *  agent's session / job token (an auth-off instance answers every cookie route) is refused `agent_forbidden` for his
 *  key / entry and never sees a `holder:'user'` row in a listing. */
const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''));
const AGENT_FORBIDDEN = { error: 'the user\'s own browsing is his — an agent token may not read it', code: 'agent_forbidden' };
/** verify r1 (F6, lane browser-admin): "Who can use it" is the USER's — an agent's token (an auth-off instance answers every cookie
 *  route) may not write the list here, exactly as the create / adopt routes refuse it (routes/browser.js USE_IS_USERS). */
const USE_IS_USERS = 'who may use a profile is the user\'s choice (Agent browser panel → Who can use it) — an agent token may not set it; an agent\'s own `new` makes a profile every conversation can use';
/** lane browser-resume (§3.9): the housekeeping answer's KEPT browsers — a kept browser's tab titles + urls are the user's
 *  (every conversation's pages); an agent's own token gets the counts only. */
function keptRowsFor(req, kept) {
  if (!Array.isArray(kept)) return [];
  return isAgentBearer(req) ? kept.map(({ tabs, ...r }) => ({ ...r, tabs: [], tabCount: Array.isArray(tabs) ? tabs.length : 0 })) : kept;
}
const router = express.Router();
/** r3941 (3): the trace off BY THE SETTINGS' HOLD rides every answer that says `traceOn` (the views say the hold, no «Turn on» door) */
const heldOf = (tr) => { try { const h = typeof tr.traceHeld === 'function' ? tr.traceHeld() : null; return h ? { traceUnread: h } : {}; } catch { return {}; } };
// row B-0e4a (主开发 r4319, L2): THE MARK LEAVES THE HUB IN NO VIEW — EVERY JSON reply of this router (an agent's status, a verb's
// answer and its notes, the takeover requests, the trace, the replay, the kept tabs) passes the ONE door (browser-tabs markOut);
// this router is mounted app-wide, so the door wraps its own paths only (every route of it is under /api/browser or /api/agent/browser)
const BROWSER_PATH_RE = /^\/api\/(?:agent\/)?browser(?:\/|$)/;
const { markOut } = require('../browser-tabs.js');
router.use((req, res, next) => { if (BROWSER_PATH_RE.test(req.path) && !res.markOutDoor) { res.markOutDoor = true; const json = res.json.bind(res); res.json = (body) => json(markOut(body)); } next(); }); // the two routers are mounted in turn: the door wraps a reply once

let ctx = null;
function setup(deps) { ctx = deps; }

const LOCAL = new Set(['', 'local']);
function hostOf(req) { const h = (req.method === 'GET' ? req.query.host : req.body?.host); return h == null ? '' : String(h); }
function refuseHost(req, res) {
  const h = hostOf(req);
  if (LOCAL.has(h)) return false;
  res.status(400).json({ error: `the browser action trace and its housekeeping are local-only in this release — host ${JSON.stringify(h)} refused`, code: 'unsupported-host' });
  return true;
}
const STATUS = {
  'not-found': 404, 'bad-request': 400, 'unsupported-host': 400, unavailable: 503, internal: 500, store_unread: 503,   // store_unread: the B-f276 remainder (the profile registry held)
  // B-8b87 round 3: an edit's proxy refusals by name (the creation's route has the same rows) — never a 500 for a refusal
  proxy_cloud_browser: 400, proxy_off_machine: 400, bad_proxy: 400, bad_proxy_credential: 400, bad_proxy_inline_credential: 400,
  // the trace
  browser_record_reading: 503, browser_record_unread: 503,   // 主开发 r15273 (4): the record's first read — not home yet, or not readable
  trace_off: 409, 'not-live': 409, ended: 409, refused: 409, browser_settings_unread: 503,   // r3941: the trace off BY THE SETTINGS' HOLD, said by its reason
  // housekeeping (§7.1 / §8 / D8): the sweep's scope, the archive-before-remove rule
  not_ours: 400, leased: 409, running: 409, forget_failed: 500, forgotten_unread: 503, passkeys_unread: 503,   // r3008: the ledger of the browsers set aside could not be read — HELD
  // BROWSE YOURSELF verify r1 (H4): Delete… while the user browses it himself — refused by name (Close / Quit first)
  browsing_yourself: 409, delete_failed: 500, adopt_failed: 409, label_required: 400, label_taken: 409,
  profile_locked: 409,   // 主开发 r11585 (c): the set-aside refused — a living process holds the folder it would move (read through the keeper's one door)
  browser_held: 409,   // row B-456e (主开发 r12474): the held refusal (the release's, the recorder's forget verdict) is a refusal by name, never a 500
  // P6 (§6.2): `sharing` edits through PATCH — refused by the verdict (no proxy / paired machine / unknown value)
  sharing_refused: 400, pinned: 409, not_editable: 409,
  // "Who can use it" is a LIST (2026-09-27): the whole-list rule + the write's refusals + the resolver's
  place_moved: 409, place_unread: 503,   // row B-5418 (src/team-answer.js)
  // row B-1c15: a profile that goes out by a paired computer, each refusal by its name, as src/routes/browser.js has them
  exit_not_allowed: 403, exit_unread: 503, exit_and_proxy: 400, exit_unusable: 400, exit_off_machine: 400, exit_cloud_browser: 400, exit_external_browser: 409, exit_by_computer: 409, exit_unpaired: 409, exit_failed: 502, groups_unreadable: 409, excepted: 403,
  'list-changed': 409, base_needed: 409, empty_list: 400, too_many: 400, unknown_task: 400, unknown_conversation: 400, no_browser_key: 409, 'session-gone': 410,
  except_unnamed: 409,   // lane held-except-doors: a Save that leaves a «除了» out without naming it (the ONE writer's refusal)
  // recording (D7)
  recording_off: 409, recording_floor: 409, recording_not_ours: 400, recording_not_local: 400, record_failed: 502, not_recording: 409, dir_unwritable: 500,
};
function fail(res, e) {
  const code = e?.code || null;
  res.status(STATUS[code] || 500).json({ error: String(e?.message || e), code, ...(e?.why ? { why: e.why } : {}), ...(e?.group ? { group: e.group } : {}), ...(e?.computer ? { computer: e.computer } : {}), ...(e?.oldWay === true ? { oldWay: true } : {}), ...(typeof e?.host === 'string' && e.host ? { host: e.host, ...(typeof e.hubState === 'string' ? { hubState: e.hubState } : {}) } : {}),
    // list-changed names the rows that differ (the dialog re-opens on the fresh list and says so)
    ...(Array.isArray(e?.added) ? { added: e.added } : {}), ...(Array.isArray(e?.removed) ? { removed: e.removed } : {}), ...(Array.isArray(e?.gives) ? { gives: e.gives } : {}) });
}
function traceOr503(res) {
  const tr = ctx?.trace || null;
  if (!tr) res.status(503).json({ error: 'the browser action trace is not available on this server', code: 'unavailable' });
  // the B-f276 remainder (its read N1): the trace's profile doors (Forget, Housekeeping, recordings) read the registry — held, by name
  else if (ctx?.keeper && typeof ctx.keeper.held === 'function' && ctx.keeper.held()) { res.status(503).json({ error: ctx.keeper.heldWords(), code: 'store_unread', unread: ctx.keeper.heldWords() }); return null; }
  return tr;
}
function keeperOr503(res) {
  const k = ctx?.keeper || null;
  if (!k) res.status(503).json({ error: 'browser profiles are not available on this server', code: 'unavailable' });
  // the B-f276 remainder (bl-jobs, its read N1): a HELD profile registry answers by name here too — never «no profile bp-…»
  else if (typeof k.held === 'function' && k.held()) { res.status(503).json({ error: k.heldWords(), code: 'store_unread', unread: k.heldWords() }); return null; }
  return k;
}
const PROFILE_ID_RE = /^bp-[0-9a-f]{8}$/;
const FORGOTTEN_ID_RE = /^fg-[0-9a-f]{8}$/;
/** The `profile` query → the ORCH `profileId` argument: '' = every scope, `ephemeral` = the no-profile scope, else an id. */
function scopeOf(q) {
  const v = q == null ? '' : String(q);
  if (!v) return { ok: true, profileId: undefined };
  if (v === T.EPHEMERAL_SCOPE) return { ok: true, profileId: null };
  if (PROFILE_ID_RE.test(v)) return { ok: true, profileId: v };
  return { ok: false, error: `profile must be a profile id, "${T.EPHEMERAL_SCOPE}" or empty — got ${JSON.stringify(v)}` };
}

// 主开发 r15273 (4): THE RECORD'S FIRST READ at a start runs off the hub's loop (src/server/browser-trace.js readRecord). An ask for a list
// that comes before it is home waits a short while (RECORD_WAIT_MS), then is told so by name — never an empty list for one that is not read
router.use(['/api/browser/actions', '/api/browser/sessions'], (req, res, next) => {
  const tr = ctx?.trace || null;
  if (!tr || typeof tr.reading !== 'function' || !tr.reading()) return next();
  tr.recordWithin().then((home) => (home ? next() : fail(res, Object.assign(new Error('the browser record is still being read — ask again in a moment'), { code: 'browser_record_reading' }))), next);
});
/** …and an EMPTY list where the start could not read the record (a browser's the ask covers, or the folder) is no answer either: refused by
 *  name, with the storage's code. A list that holds something is answered as it is. `ask` = src/server/browser-trace.js recordUnread's */
const unreadOf = (tr, ask) => {
  const code = typeof tr.recordUnread === 'function' ? tr.recordUnread(ask) : null;
  return code ? Object.assign(new Error('the browser record could not be read — it is read again at the next start; new actions are still recorded'), { code: 'browser_record_unread', why: code }) : null;
};

// ── the trace ──
// THE PATH IS `actions`, NOT `trace` (2.369.145): EasyPrivacy carries the rule `/trace?sessionid=`
// (filters match case-insensitively), so the old `/api/browser/trace?sessionId=…` was blocked by
// every content blocker on the owner's browser — fetch threw, the card said "server unreachable".
router.get('/api/browser/actions', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  const sessionId = req.query.sessionId == null ? '' : String(req.query.sessionId);
  const conversation = req.query.conversation == null ? '' : String(req.query.conversation);
  const givenKey = req.query.browserKey == null ? '' : String(req.query.browserKey);
  if (!sessionId && !conversation && !givenKey) return res.status(400).json({ error: 'one of sessionId, conversation or browserKey is required', code: 'bad-request' });
  if (givenKey && !B.isBrowserKey(givenKey) && !HM.isHumanKey(givenKey)) return res.status(400).json({ error: `browserKey ${JSON.stringify(givenKey)} is not a browser key`, code: 'bad-request' });
  const agent = isAgentBearer(req);
  if (agent && HM.isHumanKey(givenKey)) return res.status(403).json(AGENT_FORBIDDEN);
  const sc = scopeOf(req.query.profile);
  if (!sc.ok) return res.status(400).json({ error: sc.error, code: 'bad-request' });
  // the key: the live session's, else the bindings store's for the conversation (read off the file — a stopped conversation has no live record), else the one given
  const { browserKey, keyFrom, of } = askedOf({ sessionId, conversation, givenKey });
  // nothing to match by (a conversation the store never bound, no live session) ⇒ an honest EMPTY answer, never "every entry"
  if (!of.sessionId && !browserKey) return res.json({ sessionId: null, conversation: conversation || null, browserKey: null, keyFrom: null, traceOn: tr.enabled(), ...heldOf(tr), entries: [] });
  try {
    const entries = tr.list({ ...of, anyOf: true, profileId: sc.profileId, from: Number(req.query.from) || 0, to: req.query.to != null && req.query.to !== '' ? Number(req.query.to) : Infinity, limit: Number(req.query.limit) || 200 }).filter((e) => !(agent && e && e.holder === 'user'));
    { const un = entries.length ? null : unreadOf(tr, { profileId: sc.profileId, browserKey, sessionId, marks: false }); if (un) return fail(res, un); }
    // lane trace-fits: `summary` = the agent's actions (`n`, `failed`) with the live view's page-size changes beside (`fits`)
    res.json({ sessionId: sessionId || null, conversation: conversation || null, browserKey, keyFrom, traceOn: tr.enabled(), ...heldOf(tr), entries, summary: T.traceSummary(entries) });
  } catch (e) { fail(res, e); }
});
router.get('/api/browser/sessions', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  const sessionId = req.query.sessionId == null ? '' : String(req.query.sessionId);
  const conversation = req.query.conversation == null ? '' : String(req.query.conversation);
  const givenKey = req.query.browserKey == null ? '' : String(req.query.browserKey);
  const asked = req.query.session == null ? '' : String(req.query.session);
  if (givenKey && !B.isBrowserKey(givenKey) && !HM.isHumanKey(givenKey)) return res.status(400).json({ error: `browserKey ${JSON.stringify(givenKey)} is not a browser key`, code: 'bad-request' });
  if (asked && !BS.isSessionId(asked)) return res.status(400).json({ error: `session ${JSON.stringify(asked)} is not a browser session id`, code: 'bad-request' });
  const agent = isAgentBearer(req);
  if (agent && HM.isHumanKey(givenKey)) return res.status(403).json(AGENT_FORBIDDEN);
  const sc = scopeOf(req.query.profile);
  if (!sc.ok) return res.status(400).json({ error: sc.error, code: 'bad-request' });
  if (!sessionId && !conversation && !givenKey && sc.profileId === undefined) return res.status(400).json({ error: 'one of sessionId, conversation, browserKey or profile is required', code: 'bad-request' });
  const { browserKey, keyFrom, whose, of } = askedOf({ sessionId, conversation, givenKey });
  const limit = typeof tr.bytesLimit === 'function' ? tr.bytesLimit() : T.TRACE_BYTES_PER_PROFILE;
  // a conversation this server cannot name (no live key, never bound) ⇒ an honest EMPTY list, never every session
  const conversationAsked = !!(sessionId || conversation || givenKey);
  if (conversationAsked && !browserKey && !of.sessionId) return res.json({ traceOn: tr.enabled(), ...heldOf(tr), limit, browserKey: null, keyFrom: null, sessions: [] });
  try {
    const list = tr.sessions({ ...of, profileId: sc.profileId }).filter((x) => !(agent && x && x.holder === 'user'));
    const covers = { profileId: sc.profileId, browserKey, sessionId };
    { const un = list.length ? null : unreadOf(tr, covers); if (un) return fail(res, un); }
    const out = { traceOn: tr.enabled(), ...heldOf(tr), limit, browserKey, keyFrom, conversation: whose, sessions: list };   // (`conversation`: whose list it is, for the button that opens the same one again)
    if (asked) {
      const s = list.find((x) => x.id === asked);
      // the LAST `ENTRIES_MAX` actions ride the answer; a cut is NAMED (`entriesTotal` > `entries.length`) — the window
      // says "last N of M", never a silent 1000 under a session row that says 5 000 (verifier 2026-09-28)
      const all = s ? tr.sessionEntries(asked, { scope: s.scope }) : [];
      // the session is there, its steps are not: none was done, or its browser's list could not be read
      { const un = all.length ? null : unreadOf(tr, s ? { profileId: s.scope, marks: false } : covers); if (un) return fail(res, un); }
      out.entries = all.slice(-ENTRIES_MAX);
      out.entriesTotal = all.length;
      out.session = s || null;
    }
    res.json(out);
  } catch (e) { fail(res, e); }
});
router.get('/api/browser/actions/:id', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  if (!T.isEntryId(req.params.id)) return res.status(400).json({ error: 'bad trace id', code: 'bad-request' });
  const e = tr.entry(req.params.id);
  if (!e) return res.status(404).json({ error: `no trace entry ${req.params.id}`, code: 'not-found' });
  if (e.holder === 'user' && isAgentBearer(req)) return res.status(403).json(AGENT_FORBIDDEN);
  res.json({ entry: e });
});
router.get('/api/browser/actions/:id/frame/:which', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  if (!T.isEntryId(req.params.id)) return res.status(400).json({ error: 'bad trace id', code: 'bad-request' });
  const which = req.params.which === 'before' ? 'before' : req.params.which === 'after' ? 'after' : null;
  if (!which) return res.status(400).json({ error: 'which must be before or after', code: 'bad-request' });
  if (isAgentBearer(req)) { const e = tr.entry(req.params.id); if (!e || e.holder === 'user') return res.status(e ? 403 : 404).json(e ? AGENT_FORBIDDEN : { error: `no trace entry ${req.params.id}`, code: 'not-found' }); }
  // B-574d: a picture the recorder's lane has not written yet is answered from its bytes (the page asks as soon as the step is told)
  const inHand = typeof tr.frameInHand === 'function' ? tr.frameInHand(req.params.id, which) : null;
  const fp = inHand ? null : tr.framePath(req.params.id, which);
  if (!inHand && (!fp || !fs.existsSync(fp))) return res.status(404).json({ error: `no ${which} frame for ${req.params.id}`, code: 'not-found' });
  res.set('Content-Type', 'image/jpeg');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Cache-Control', 'private, max-age=3600'); // a frame never changes under its id; it is still a secret (§6.4)
  if (inHand) return res.send(inHand);
  res.sendFile(path.resolve(fp));
});

// ── housekeeping (§6.4 / §7.1 / §8 step 3 / D8) ──
/** Owner ruling A: the panel names WHO USES each profile (the live conversations holding a lease or pinning it — the
 *  Delete… warning's count and the "Who can use it" options) and lists every live conversation that has a browser key
 *  (an "Only …" choice). Names are the user's own conversations — the panel is the user's, never an agent's. */
function conversationRows() {
  const out = [];
  for (const [id, s] of (ctx?.activeSessions || new Map())) {
    if (!s || !B.isBrowserKey(s._browserKey)) continue;
    out.push({ browserKey: s._browserKey, sessionId: id, name: String(s.webuiName || s.name || id), pinned: s._browserProfileId || null, lastActive: Number(s.createdAt || 0) || 0 });
  }
  return out.sort((a, b) => b.lastActive - a.lastActive);
}
/** The conversation id a live session is filed under: its OWN (row B-f7b2: a copy that shows its source's id has none, and is never drawn as that one). */
const convIdOf = require('../claude-lock-capture.js').addressableId;
/** A live session on another machine carrying this browser key → {sessionId, name}, else null. */
function remoteHolderOf(key) {
  for (const [id, s] of (ctx?.activeSessions || new Map())) if (s && s._browserKey === key && (s.hostId || s.host)) return { sessionId: id, name: String(s.webuiName || s.name || id) };
  return null;
}
/** Live sessions by their browser key → {sessionId, name, backend, conversationId}. */
function liveByKey() {
  const out = new Map();
  for (const [id, s] of (ctx?.activeSessions || new Map())) {
    if (!s || !B.isBrowserKey(s._browserKey)) continue;
    out.set(s._browserKey, { sessionId: id, name: String(s.webuiName || s.name || id), backend: s.backend || null, conversationId: convIdOf(s) });
  }
  return out;
}
/**
 * "Who can use it" as the panel and the dialog draw it (§6.1): every row NAMED where this server can name it — a
 * conversation's live session (its name, its webui id) or, stopped, the conversation id the bindings store holds for its
 * key (the client names it from its own rows); a Task Group's title, `deleted` when the store no longer lists it,
 * `archived` when it does but its conversations no longer belong. `bindingsMap` is read at most once per request.
 */
function useViewOf(p, live, cache = {}) {
  const k = ctx?.keeper || null;
  const U = B.whoMayUse(p);
  if (U && U.mode === 'unknown') return { mode: 'unknown', who: [] };
  const exceptOf = () => ((U && U.except) || []).map(rowView);   // lane grants-unify: the members left out, named like the list's
  // lane everyone-principal: All agents may KEEP the rows picked beside it (named like a list's, restored when All goes)
  if (!U || (U.mode === 'all' && !(U.kept && U.kept.length))) { const ex = exceptOf(); return ex.length ? { mode: 'all', except: ex } : { mode: 'all' }; }
  const convOf = (key) => {
    if (cache.byKey === undefined) { cache.byKey = null; try { cache.byKey = ctx?.bindings?.conversationsByKey ? ctx.bindings.conversationsByKey() : null; } catch { cache.byKey = null; } }
    return cache.byKey ? cache.byKey.get(key) || null : null;
  };
  // 主开发 r7813: THE ONE MAP (src/who-rows.js whoRowAs) turns every kind into what a person sees — a linked VibeSpace's row too
  // (it came back as a deleted Task Group: the dialog opened unticked)
  // (its facts read at the call: exceptOf maps rows before convOf below is set, as before)
  function rowView(w) {
    return B.whoRowAs(w, 'view', { live, convOf: (key) => convOf(key), taskInfo: (id) => (k && typeof k.taskInfo === 'function' ? k.taskInfo(id) : undefined) });
  }
  const ex = exceptOf();
  return {
    mode: U.mode === 'all' ? 'all' : 'only',
    who: (U.mode === 'all' ? U.kept : U.who).map(rowView),
    ...(ex.length ? { except: ex } : {}),
  };
}
function usedByOf(profileId, convs) {
  const k = ctx?.keeper || null;
  const byKey = new Map(convs.map((c) => [c.browserKey, c]));
  const out = new Map();
  const add = (bk, what) => { const c = byKey.get(bk) || null; const r = out.get(bk) || { browserKey: bk, sessionId: c ? c.sessionId : null, name: c ? c.name : null, leased: false, pinned: false }; r[what] = true; out.set(bk, r); };
  if (k) {
    for (const l of (typeof k.leasesOn === 'function' ? k.leasesOn(profileId) : [])) {
      const bk = B.parentKeyOf(l.browserKey); add(bk, 'leased');
      // row B-98ea unit 3 R4 (主开发 r11206): a LINKED holder carries its link facts, so the dialog's «will lose it» judges it by the draft's
      // linked choices (its link and its key) — never by this VibeSpace's own picks
      const lp = B.leasePeerOf(l); if (lp) out.get(bk).peer = { link: lp.link, key: lp.key };
    }
    for (const x of (typeof k.pinnedBy === 'function' ? k.pinnedBy(profileId) : [])) add(x.browserKey, 'pinned');
  }
  for (const c of convs) if (c.pinned === profileId) add(c.browserKey, 'pinned');
  return [...out.values()];
}
router.get('/api/browser/housekeeping', async (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  if (!isAgentBearer(req) && !require('../write-origin.js').pressBearer(req.headers) && ctx?.keeper && typeof ctx.keeper.personLook === 'function') { try { ctx.keeper.personLook(); } catch { /* its own line */ } }   // r12862 W3: the person's own look at the panel files the doubt again; an agent's read files nothing
  try {
    const h = await tr.housekeeping();
    const convs = conversationRows();
    const k = ctx?.keeper || null;
    const live = liveByKey(), cache = {};
    for (const r of h.profiles || []) {
      const p = k && typeof k.profile === 'function' ? k.profile(r.id) : null;
      r.scope = p ? B.scopeOf(p) : null;
      // "Who can use it" (2026-09-27): the list, named (the panel's chips) — the dialog re-reads it FRESH (GET …/use)
      r.use = p ? useViewOf(p, live, cache) : null;
      r.createdBy = p ? p.createdBy || null : null;
      r.usedBy = usedByOf(r.id, convs);
      // lane browser-admin 2a: the profile's Chrome build choice + a vanished build's mark (the row's build line)
      r.browser = p && p.browser ? require('../browser-builds.js').choiceView(p.browser) : null;
      // lane browser-profile-clone (B-9669): where a copy's logins came from (the row's fold: "copied from {label} on {date}")
      r.clonedFrom = p && p.clonedFrom ? { label: String(p.clonedFrom.label || ''), at: Number(p.clonedFrom.at) || 0 } : null;
      r.buildMissing = require('../browser-builds.js').missingView(p && p.buildMissing);
      // B-cf42: an engine profile whose RUNNING kernel answers otherwise than its plugin's probe (the keeper's mark — the row's build line)
      r.kernelLive = p && p.kernelLive ? { engine: p.kernelLive.engine, version: p.kernelLive.version, why: p.kernelLive.why, probe: p.kernelLive.probe, live: p.kernelLive.live } : null;
    }
    h.kept = keptRowsFor(req, h.kept); // lane browser-resume (§3.9)
    if (isAgentBearer(req) || require('../write-origin.js').pressBearer(req.headers)) h.profiles = (h.profiles || []).map(B.withoutOtherComputer);   // row B-456e U2
    if (isAgentBearer(req)) for (const r of h.profiles || []) delete r.refused;   // r12722 s5: the sites a profile's proxy refused are the user's page's, never an agent's (as the kept tabs)
    res.json({ ...h, conversations: convs.map(({ pinned, lastActive, ...c }) => c) });
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/housekeeping/sweep', async (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  // lane browser-resume (§3.9): the panel's Sweep also runs the kept browsers' (ends + the size bound) — it answers by its own broadcast
  let keptHeld = false;   // r3941: the press's own reply says the settings' hold (the kept sweep waits; its bounds are unread)
  try { const ks = ctx?.keeper && typeof ctx.keeper.keptStore === 'function' ? ctx.keeper.keptStore() : null; if (ks) { try { keptHeld = !!(typeof ks.limits === 'function' && ks.limits().unread); } catch { keptHeld = false; } } if (ks) ks.sweep().catch((e) => console.warn('[browser-kept] sweep failed: ' + (e && e.message))); } catch (e) { console.warn('[browser-kept] sweep failed: ' + (e && e.message)); }
  // r4703 (the hung-mount class): the press waits for the sweep up to its bound, then answers «still running» BY NAME with the sweep's start
  // (one sweep at a time: the running one finishes by itself); the answer counts the profiles NOT swept (`scopesHeld`, never a path)
  try { const p = tr.sweep(); let to = null; const bound = new Promise((resolve) => { to = setTimeout(() => resolve(null), typeof tr.sweepPressBound === 'function' ? tr.sweepPressBound() : 25000); if (to.unref) to.unref(); }); const r = await Promise.race([p, bound]); clearTimeout(to);
    if (!r) { p.catch(() => { }); return res.json({ ok: true, running: { code: 'sweep_running', since: typeof tr.sweepRunningSince === 'function' ? tr.sweepRunningSince() || null : null }, ...(keptHeld ? { held: { code: 'browser_settings_unread', trace: false, kept: true } } : {}) }); }
    res.json({ ok: true, scopesHeld: r.scopesHeld || 0, ...(r.held || keptHeld ? { held: { code: 'browser_settings_unread', trace: !!r.held, kept: keptHeld } } : {}), removed: r.removed, bytesRemoved: r.bytesRemoved, recordingsRemoved: r.recordingsRemoved, recordingBytesRemoved: r.recordingBytesRemoved, plan: r.plan, recordings: r.recordings, at: r.at, ...(r.stopped ? { stopped: r.stopped } : {}) /* r4739: a pass stopped at a read that did not answer — said */ }); }
  catch (e) { fail(res, e); }
});
/** "Who can use it" as the dialog draws it — FRESH from the registry (mirror-193: never the panel's broadcast copy), with
 *  the `base` stamp the dialog's Save must send back, and who USES it now (the dialog's "will lose it" count: each
 *  holder's key, its live session, and the Task Groups it belongs to now). */
router.get('/api/browser/profiles/:id/use', (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!PROFILE_ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  const p = k.profile(req.params.id);
  if (!p) return res.status(404).json({ error: `no profile ${req.params.id}`, code: 'not-found' });
  if (B.isEphemeralProfile(p)) return res.status(409).json({ error: `"${p.label}" is a conversation's own temporary browser — it has no "Who can use it"`, code: 'not_editable' });
  try {
    const live = liveByKey(), cache = {};
    const use = useViewOf(p, live, cache);
    // `live` = a running session carries the key; a STOPPED holder's Task Groups are not readable now, so the dialog's
    // "will lose it" count mirrors the keeper's re-judge (kept, undecided, when a Task Group row could admit it)
    const usedBy = usedByOf(p.id, conversationRows()).map((u) => ({ key: u.browserKey, sessionId: u.sessionId, name: u.name, leased: !!u.leased, pinned: !!u.pinned, ...(u.peer ? { peer: u.peer } : {}), live: !!u.sessionId, taskIds: typeof k.taskIdsForKey === 'function' ? GM.livingOf(k.taskIdsForKey(u.browserKey).ids) : [] }));   // row B-96a4: an archived group is none of them: it gives nothing
    let createdBy = null;
    if (p.createdBy) {
      const l = live.get(p.createdBy) || null;
      let cid = l ? l.conversationId : null;
      if (!cid) { try { cid = ctx?.bindings?.conversationOf ? ctx.bindings.conversationOf(p.createdBy) || null : null; } catch { cid = null; } }
      createdBy = { key: p.createdBy, conversationId: cid, live: !!l, sessionId: l ? l.sessionId : null, name: l ? l.name : null };
    }
    res.json({ profile: { id: p.id, label: p.label, legacy: !!p.legacy }, use, base: B.useStamp(p), usedBy, createdBy, road: typeof k.agentRoadFor === 'function' ? k.agentRoadFor(p.id).why : null });   // (lane chrome-157: the road an agent's lease takes — the dialog's All-agents sentence says what is true on it)
  } catch (e) { fail(res, e); }
});
router.patch('/api/browser/profiles/:id', async (req, res) => {
  if (refuseHost(req, res)) return;
  const k = keeperOr503(res); if (!k) return;
  if (!PROFILE_ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  if (typeof k.updateProfile !== 'function') return res.status(503).json({ error: 'this keeper cannot edit a profile', code: 'unavailable' });
  const { host, ...patch } = req.body || {};
  if ((patch.use !== undefined || patch.asked !== undefined) && isAgentBearer(req)) return res.status(403).json({ error: USE_IS_USERS, code: 'agent_forbidden' }); // verify r1 (F6)
  if (patch.exitVia !== undefined && isAgentBearer(req)) return res.status(403).json({ error: 'which paired computer a browser profile goes out by is the user\'s choice, on the profile\'s card — an agent\'s token cannot make it', code: 'agent_forbidden' });   // row B-1c15
  if ((patch.proxy !== undefined || patch.proxyCredential !== undefined) && isAgentBearer(req)) return res.status(403).json({ error: 'an agent may give a proxy address when it creates a profile, but never edits an existing profile\'s proxy or its login — the person sets them on the profile\'s card (Goes out by…) (B-8b87)', code: 'agent_forbidden' });
  try {
    // "Who can use it" (§6.2): shape → base → resolve the picked live sessions (the ONE resolver, routes/browser.js — one
    // refusal and NOTHING is written: a partial list is a list the user never saw) → the keeper validates the rows,
    // dedups, caps, RE-ASKS the base (after these awaits), applies, re-judges the leases, commits once
    const knownKeys = [];
    if (patch.use !== undefined && patch.scope === undefined && patch.conversation === undefined) {
      const sv = B.useShapeVerdict(patch.use);
      if (!sv.ok) return res.status(STATUS[sv.code] || 400).json({ error: sv.error, code: sv.code });
      const p0 = k.profile(req.params.id);
      if (!p0) return res.status(404).json({ error: `no profile ${req.params.id}`, code: 'not-found' });
      patch.base = patch.base ?? null;   // row B-708a: a body that does not say which list it was read from is judged by what it would give (the keeper, over the rows as they stand)
      const bv = B.useBaseVerdict(p0, patch.base);
      if (!bv.ok) return res.status(STATUS[bv.code] || 409).json({ error: bv.error, code: bv.code, added: bv.added || [], removed: bv.removed || [] });
      // 主开发 r7703: THE ONE RESOLVER (src/who-rows.js) — this door and src/routes/browser.js's walk the rows through ONE function,
      // over every kind the model names (the picture tree's find: this door's own loop sent a linked VibeSpace's row to the task branch);
      // its facts are this door's: the picked live session's key, a left-out conversation's key, a key held on another machine
      const wr = await require('../who-rows.js').resolveWhoRows(sv, {
        keyForPickedSession: typeof ctx?.keyForPickedSession === 'function' ? ctx.keyForPickedSession : null,
        exceptKeyForPicked: typeof ctx?.exceptKeyForPicked === 'function' ? ctx.exceptKeyForPicked : null,
        remoteHolderOf, status: STATUS,
      });
      if (!wr.ok) return res.status(wr.status).json(wr.body);
      knownKeys.push(...wr.knownKeys);
      patch.use = wr.use;
    }
    // row B-5418: «Allow» on an ask of For you: the window whose conversation asked, and what its card said of its place in a team
    let asker = null;
    if (patch.asked !== undefined) {
      if (typeof patch.asked !== 'string' || Object.keys(patch).some((f) => !['asked', 'place', 'alone'].includes(f))) return res.status(400).json({ error: '`asked` (the window that asked) goes with `place` and `alone` alone', code: 'bad-request' });
      asker = await ctx.keyForPickedSession(patch.asked);
      if (!asker.ok) return res.status(STATUS[asker.code] || 409).json({ error: asker.error, code: asker.code, ...(asker.name ? { name: asker.name } : {}), ...(asker.why ? { why: asker.why } : {}) });
    }
    const r = asker ? k.letAsker(req.params.id, asker.key, answerTo(req)) : k.updateProfile(req.params.id, patch, { knownKeys }), person = !isAgentBearer(req) && !require('../write-origin.js').pressBearer(req.headers);
    // a narrowing's detached conversations each hear it on their next message (layer ②, zero billed turns)
    for (const d of r.detached || []) {
      const s = d.sessionId ? ctx?.activeSessions?.get?.(d.sessionId) : null;
      if (!s || typeof ctx?.notice !== 'function') continue;
      try { ctx.notice(d.sessionId, s, { ...B.profileChangeNotice({ was: r.profile.label, now: '', by: 'user', handles: [] }), kind: 'browser-profile' }); } catch { /* optional */ }
    }
    require('./browser.js').answerKept(k, res, person ? r : { ...r, profile: B.withoutExit(r.profile) });   // row B-10dd: once the profile is on disk; row B-1c15: an agent's answer names no computer's network
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/profiles/:id/forget', async (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  if (!PROFILE_ID_RE.test(req.params.id)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  const release = req.body?.release === true, unpin = req.body?.unpin === true;
  // row B-456e U2: what the page's confirm said is kept on the paired machine (null: the folder goes too; absent: a page that does not say)
  const keeps = req.body && 'keeps' in req.body ? (typeof req.body.keeps === 'string' ? req.body.keeps.slice(0, 16) : null) : undefined;
  try {
    // owner ruling A (6): Delete… — release every lease + stop the browser FIRST (a user act: the leases are what a plain
    // set-aside would be refused for), then lane S2's refuse-or-warn — the housekeeping verdict (leased / running / not
    // ours: never an unpin for a set-aside that cannot happen), a PINNED profile only with `unpin` (every pin cleared with
    // its MARK, each chat's browser chip says so; never a dangling pin) — THEN the set-aside (archive-before-remove)
    { const ph = ctx.keeper && typeof ctx.keeper.passkeyHeldNow === 'function' ? ctx.keeper.passkeyHeldNow() : null; if (ph) return res.status(503).json({ error: `this browser was not set aside: its passkeys could not be read (${ph.code || 'unread'}) — nothing was released, stopped, unpinned or moved; VibeSpace reads them again by itself, then it can be set aside`, code: 'passkeys_unread' }); }   // r3632 MUST 1: HELD — refused BEFORE the release and the stop
    let released = null;
    if (ctx.keeper && typeof ctx.keeper.ready === 'function') await ctx.keeper.ready();   // 主开发 r11540 A1: the Delete… door waits for this start's proof reads before its release and its verdicts
    if (unpin && typeof ctx.pinFilesBack === 'function') await ctx.pinFilesBack(req.params.id);   // row B-f36a: the files first, before any verdict they would make old (r18236)
    // 主开发 r11585 (c): the set-aside renames the folder — a living holder of it is read FIRST, before any lease is released or pin cleared
    { const fd = ctx.keeper && typeof ctx.keeper.folderDoor === 'function' ? ctx.keeper.folderDoor(req.params.id) : { ok: true }; if (!fd.ok) return res.status(STATUS[fd.code] || 409).json({ error: fd.error, code: fd.code, ...(fd.endable ? { endable: true } : {}) }); }
    { const dc = ctx.keeper && typeof ctx.keeper.deleteChanged === 'function' ? ctx.keeper.deleteChanged(req.params.id, keeps) : null; if (dc) return res.status(409).json(dc); }   // before anything is released
    if (release && typeof ctx?.releaseProfile === 'function') released = await ctx.releaseProfile(req.params.id, { act: require('./vault.js').pressOfReq(req) });
    const kv = ctx.keeper && typeof ctx.keeper.removeVerdict === 'function' ? ctx.keeper.removeVerdict(req.params.id) : { ok: true };
    if (!kv.ok) return res.status(STATUS[kv.code] || 409).json({ error: kv.error, code: kv.code });
    const g = typeof ctx.pinGuard === 'function' ? ctx.pinGuard(req.params.id, unpin) : null;
    if (g) return res.status(409).json(g);
    const u = unpin && typeof ctx.unpinProfile === 'function' ? ctx.unpinProfile(req.params.id) : null;
    const r = await tr.forgetProfile(req.params.id, { unpin, keeps, act: require('./vault.js').pressOfReq(req) });
    res.json({ ...r, ...(released ? { detached: released.detached.length, stopped: released.stopped } : {}), unpinned: u ? u.cleared : 0 });
  } catch (e) { fail(res, e); }
});
router.post('/api/browser/orphans/adopt', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  const dir = req.body?.dir == null ? '' : String(req.body.dir);
  const label = req.body?.label == null ? '' : String(req.body.label);
  if (!dir) return res.status(400).json({ error: 'dir is required', code: 'bad-request' });
  if (!label.trim()) return res.status(400).json({ error: 'a label is required', code: 'label_required' });
  try { res.json(tr.adoptOrphan({ dir, label })); } catch (e) { fail(res, e); }
});
router.post('/api/browser/orphans/forget', async (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  const dir = req.body?.dir == null ? '' : String(req.body.dir);
  if (!dir) return res.status(400).json({ error: 'dir is required', code: 'bad-request' });
  try { res.json(await tr.forgetOrphan(dir)); } catch (e) { fail(res, e); }   // B-574d «browser-trace»: answered once its ledger row landed (bounded)
});
router.post('/api/browser/forgotten/:fid/delete', async (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  if (!FORGOTTEN_ID_RE.test(req.params.fid)) return res.status(400).json({ error: 'bad ledger id', code: 'bad-request' });
  try { res.json(await tr.deleteForgotten(req.params.fid)); } catch (e) { fail(res, e); }
});

// ── recordings (D7: opt-in per profile) ──
router.get('/api/browser/recordings/:profileId', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  if (!PROFILE_ID_RE.test(req.params.profileId)) return res.status(400).json({ error: 'bad id', code: 'bad-request' });
  try { res.json({ profileId: req.params.profileId, recordings: tr.recordingsOf(req.params.profileId), live: tr.digest().recording[req.params.profileId] || null }); } catch (e) { fail(res, e); }
});
router.get('/api/browser/recordings/:profileId/:file', (req, res) => {
  if (refuseHost(req, res)) return;
  const tr = traceOr503(res); if (!tr) return;
  const fp = tr.recordingPath(req.params.profileId, req.params.file);
  if (!fp) return res.status(400).json({ error: 'bad recording name', code: 'bad-request' });
  if (!fs.existsSync(fp)) return res.status(404).json({ error: `no recording ${req.params.file}`, code: 'not-found' });
  res.set('Content-Type', req.params.file.endsWith('.mp4') ? 'video/mp4' : 'video/webm');
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Cache-Control', 'private, no-store'); // a recording of a logged-in profile is a secret (§6.4)
  res.sendFile(path.resolve(fp));
});

module.exports = { router, setup, STATUS };
