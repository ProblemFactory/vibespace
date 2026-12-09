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
//   · A RUN: the verdict, then — only when the last reading SAYS signed out — `approval_needed` (unknown never blocks); else the answer
//     hands the declared plain names (their values as this hub holds them, the names U2's own runs keep: no secret-shaped name passes
//     the model) for the CLI's own child. After the command's non-zero exit the CLI reports it (`failed`): judged again, one status read
//     at most a minute (the engine's), the ONE card when the reading is not «signed in», and the conversation joins the waiters (U5
//     wakes them). `request` files or reuses the one card and waits for nobody. NO TURN IS STARTED HERE (r10733: no spend reason).
const GM = require('../grant-model.js');
const R = require('../window-reach.js');
const PRINCIPAL = require('../browser-job-principal.js');
const { addressableId, liveForkPending } = require('../claude-lock-capture.js');
const { sameToken } = require('../pairing-token.js');

const DOOR = 'connection';
const STATUS = Object.freeze({ connections_off: 409, store_unreadable: 503, grants_unreadable: 503, no_such_connection: 404, connection_hub_only: 409,
  not_granted: 403, approval_needed: 409, session_token_required: 401, unavailable: 503, job_not_running: 409, job_no_owner: 409, owner_not_running: 409 });
/** what to do, per refusal — said with it (r10733 law 1) */
const WAY = Object.freeze({
  connections_off: 'the user turns on «Connections» in Settings (Integration); nothing was run',
  store_unreadable: 'VibeSpace reads the declared connections again by itself; run it again in a few minutes — nothing was run',
  grants_unreadable: 'VibeSpace cannot read who may use what right now, so it refuses every grant; run it again once it reads — nothing was run',
  no_such_connection: 'vibespace-connection list names the connections open to this conversation',
  connection_hub_only: 'a connection\'s tool and its sign-in are on the VibeSpace machine: run it from a conversation on that machine',
  not_granted: 'the user chooses which conversations a connection serves: ask them to choose this one; nothing was run',
  approval_needed: 'its last reading says it is signed out: vibespace-connection request <id> asks the user to sign in; nothing was run',
  session_token_required: 'run it inside a VibeSpace conversation or a Background Work job',
  job_not_running: 'only a running job may ask', job_no_owner: 'create the job from a conversation', owner_not_running: 'the user resumes this job\'s conversation; the job\'s next call is judged again',
});
const STATE = (lr) => (!lr ? 'unknown' : lr.signedIn === true ? 'signed in' : lr.signedIn === false ? 'signed out' : 'unknown');

function create({ app = null, activeSessions, getStore, getEngine = () => null, getGrants, getJobs = () => null, groupsOf = null, lineageOf = null,
  serverSetting = () => undefined, env = process.env, log = console } = {}) {
  const on = () => { try { return serverSetting('connections.cliLogins') === true; } catch { return false; } };
  const bearerOf = (req) => String((req.headers && req.headers.authorization) || '').replace(/^Bearer\s+/i, '');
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
    const cid = PRINCIPAL.ownerConversationOf(job);
    if (!cid) return no('job_no_owner', 'this job belongs to no conversation');
    for (const [id, s] of activeSessions) if (addressableId(s) === cid) return { s, id, job: { id: String(job.id) } };
    return no('owner_not_running', 'this job\'s conversation is not running on this VibeSpace');
  }
  /** the caller's facts NOW for the grant model: its keys, its Task Groups and their parents (a throw ⇒ unreadable, never «none») */
  function factsOf(s, id) {
    const keys = addressableId(s) ? R.callerKeys(s, id) : [`webui:${id}`];
    let groupIds = [], inheritedGroupIds = [], groupsUnreadable = false;
    if (typeof groupsOf === 'function') {
      try { const gs = groupsOf(s, id) || []; groupIds = gs.map((g) => String(g && typeof g === 'object' ? g.id : g)); if (gs.unread) groupsUnreadable = true; } catch { groupsUnreadable = true; }
    }
    if (!groupsUnreadable && typeof lineageOf === 'function') { try { inheritedGroupIds = (lineageOf(groupIds) || []).map(String); } catch { groupsUnreadable = true; } }
    return { conversationKeys: keys.map(GM.keyFromSessionKey).filter(Boolean), groupIds, inheritedGroupIds, groupsUnreadable, forkPending: !!liveForkPending(s) };
  }
  /** THE VERDICT (r10733 law 1: at every call, failing closed) → { ok, row } | a refusal */
  function judge(connectionId, c) {
    if (!on()) return no('connections_off', 'Connections are off in this VibeSpace\'s settings');
    const store = (() => { try { return getStore(); } catch { return null; } })();
    if (!store || (typeof store.readable === 'function' && store.readable() !== true)) return no('store_unreadable', 'the declared connections cannot be read right now');
    const row = store.get(String(connectionId || ''));
    if (!row) return no('no_such_connection', 'no connection by that id');
    if (c.s && c.s.host) return no('connection_hub_only', 'this conversation runs on a paired machine; a connection\'s tool runs on the VibeSpace machine');
    const grants = (() => { try { return getGrants(); } catch { return null; } })();
    let rows = null;
    try { rows = grants && typeof grants.rowsFor === 'function' ? grants.rowsFor(DOOR, row.id) : null; } catch { rows = null; }
    if (!Array.isArray(rows) || rows.some((r) => r && r.unreadable)) return no('grants_unreadable', 'who may use what cannot be read right now');
    const v = GM.admits(rows, factsOf(c.s, c.id));
    if (!v.ok) return no('not_granted', v.code === 'groups_unreadable' ? 'this conversation\'s Task Groups cannot be read right now, and a group could decide' : v.code === 'excepted' ? 'this conversation is excepted from the connection' : 'the connection is not open to this conversation');
    return { ok: true, row };
  }
  /** the declared fields of a connection — never the tool's raw answer */
  const fieldsOf = (row) => { const lr = row.lastReading || null; return { id: row.id, label: row.label, state: STATE(lr), expiresAt: lr && Number.isFinite(lr.expiresAt) ? lr.expiresAt : null, asOf: lr && Number.isFinite(lr.asOf) ? lr.asOf : null }; };
  /** the declared plain names handed to the CLI's child: their values as this hub holds them (U2's runs keep the same names) */
  const namesOf = (row) => { const o = {}; for (const n of Array.isArray(row.env) ? row.env : []) if (Object.prototype.hasOwnProperty.call(env, n) && typeof env[n] === 'string') o[n] = env[n]; return o; };
  const conversationOf = (c) => addressableId(c.s) || null;

  const api = {
    /** the connections open to this caller (each judged now) */
    list(c) {
      if (!on()) return no('connections_off', 'Connections are off in this VibeSpace\'s settings');
      const store = (() => { try { return getStore(); } catch { return null; } })();
      if (!store || (typeof store.readable === 'function' && store.readable() !== true)) return no('store_unreadable', 'the declared connections cannot be read right now');
      const out = [];
      for (const r of (store.list().connections || [])) { const v = judge(r.id, c); if (v.ok) out.push(fieldsOf(v.row)); else if (v.code === 'grants_unreadable' || v.code === 'connection_hub_only') return v; }
      return { ok: true, connections: out };
    },
    status(id, c) { const v = judge(id, c); return v.ok ? { ok: true, connection: fieldsOf(v.row) } : v; },
    /** a run's ONE ask: the verdict, `approval_needed` only when the reading SAYS signed out, else the declared plain names */
    run(id, c) {
      const v = judge(id, c);
      if (!v.ok) return v;
      if (v.row.lastReading && v.row.lastReading.signedIn === false) return no('approval_needed', 'its last reading says it is signed out');
      return { ok: true, connection: fieldsOf(v.row), env: namesOf(v.row) };
    },
    /** after the command's non-zero exit: judged again; the engine reads (≤ 1 a minute), the ONE card when not «signed in», a waiter */
    async failed(id, c) {
      const v = judge(id, c);
      if (!v.ok) return v;
      const engine = getEngine();
      if (!engine || typeof engine.agentReport !== 'function') return { ok: true, connection: fieldsOf(v.row), carded: false };
      return engine.agentReport(v.row.id, { kind: 'failed', conversation: conversationOf(c) });
    },
    /** the agent asks the person to look: the ONE card (filed or reused); nobody waits */
    async request(id, c) {
      const v = judge(id, c);
      if (!v.ok) return v;
      const engine = getEngine();
      if (!engine || typeof engine.agentReport !== 'function') return no('unavailable', 'the connection engine is not ready — retry shortly');
      return engine.agentReport(v.row.id, { kind: 'request' });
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
