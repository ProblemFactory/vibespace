'use strict';
// THE OWNER's CONNECTIONS ROUTES (row B-2565 «Connections», unit U1 — lane bl-tests-chrome, 主开发 r6781 / r6784). THE PERSON's
// OWN PAGE ONLY, the list read included (r6784 (2)): every request passes the release's one verdict (src/write-origin.js
// ownerPageWhy — the owner's signed-in page, never a bearer). A token caller is refused BY NAME (`owner_only`): an agent learns
// that a connection exists only through its own door, by its grant (a later unit) — nothing of a declaration reaches it here.
//   GET    /api/connections        → { on, connections: [publicRow…], unread?, unreadable? }
//   POST   /api/connections        { declaration } → { ok, row } — a new connection
//   PUT    /api/connections/:id    { declared fields } → { ok, row } — an edit (the reading kept only when nothing that produces it changed)
//   DELETE /api/connections/:id    → { ok, removed } — its grants, then the row; ONLY once the store deleted it the engine ends a running
//                                     sign-in and closes the row's cards (r7075: nothing of a row is ended before the store says it is gone)
// U2 (主开发 r6825) — THE SIGN-IN, the person's own presses (the engine: src/server/connection-engine.js):
//   POST   /api/connections/:id/check          → { ok, reading } — ONE status read (an event, never a timer)
//   POST   /api/connections/:id/sign-in        → { ok, started, verb } | sign_in_running — the sign-in child, started by the hub
//   POST   /api/connections/:id/sign-in/stop   → { ok, stopping } | no_sign_in — ended by the handle the hub holds (passes while the switch is off)
//   An edit of the command, a verb, the reading rule or the plain names ends a running sign-in first.
// U4 (lane bl-windows, 主开发 r10857) — WHO MAY USE IT and THE RECORD, the person's own page too:
//   PUT    /api/connections/:id/grant   { to, except, removeExcept? } → { ok, who: { to, except }, changed } — the connection's ONE
//                                       grant row (door `connection`) through the grants store's one writer (it judges the write)
//   GET    /api/connections/record      ?connection=<id>&limit=n → { ok, lines: [{ at, connection, conversation, job, verdict, who }] }
//                                       — newest first; `who` = the conversation's or the job's name as THIS hub holds it now (null:
//                                       not running / not listed); the record holds no word of the command (src/server/connection-record.js)
// THE SWITCH `connections.cliLogins` (off by default; read here by serverSetting only): off ⇒ every write is `connections_off`.
const WO = require('../write-origin.js');
const { addressableId } = require('../claude-lock-capture.js');

const STATUS = Object.freeze({ bad_declaration: 400, runtime_fact: 400, too_many: 409, connections_off: 409, no_such_connection: 404, store_unreadable: 503, grants_not_removed: 503, not_written: 503,
  sign_in_running: 409, no_sign_in: 409, tool_not_found: 409, shell_unanswered: 503, not_started: 503, except_unnamed: 409, only_unnamed: 409, unavailable: 503, grants_unreadable: 503 });

function registerConnectionRoutes(app, { store, engine = null, serverSetting = () => undefined, getGrants = () => null, getRecord = () => null, activeSessions = null, getJobs = () => null } = {}) {
  const on = () => { try { return serverSetting('connections.cliLogins') === true; } catch { return false; } };
  /** THE PERSON's OWN PAGE: the release's one verdict; a token caller refused by name */
  const owner = (req, res) => {
    const why = WO.ownerPageWhy(req);
    if (!why) return true;
    res.status(403).json({ ok: false, code: 'owner_only', error: why === 'bearer'
      ? 'the connections are the person\'s own: a token caller is refused here — an agent learns of a connection only through its own door, by its grant'
      : 'the connections are read and changed from the person\'s own signed-in page only' });
    return false;
  };
  const body = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null);
  const answer = (res, r) => res.status(r && r.ok ? 200 : (STATUS[r && r.code] || 400)).json(r);
  const off = (res) => answer(res, { ok: false, code: 'connections_off', error: 'Connections are off — turn on «Connections» in Settings first' });
  const act = (fn, { evenOff = false } = {}) => async (req, res) => {
    if (!owner(req, res)) return;
    if (!evenOff && !on()) return off(res);
    try { answer(res, await fn(req)); } catch (e) { res.status(500).json({ ok: false, code: 'not_written', error: e && e.message }); }
  };

  // U4 (r10857 (8)): the names a record line is drawn with — the hub's own, read live (a conversation running now, a job listed);
  // above the first registration, so no route's handler text runs over them (the record-clear census reads a handler to the next)
  const namesNow = () => { const m = new Map(); if (activeSessions) for (const [id, s] of activeSessions) { const a = addressableId(s); if (a && !m.has(a)) m.set(a, String(s.name || s.webuiName || id)); } return m; };   // r10989 small: ONE map a request
  const nameOfJob = (jid) => { try { const jm = getJobs(); if (!jm || !jm.ready || typeof jm.labelOf !== 'function') return null; const j = jm.jobs.get(jid); return j ? String(jm.labelOf(j)) : null; } catch { return null; } };   // §93: the label by the engine's ONE accessor; held or gone: no name
  const whoOf = (l, names) => (l.job ? nameOfJob(l.job) : ((l.conversation && names.get(l.conversation)) || null));
  const grantsRead = () => { try { const g = getGrants(); const h = g && typeof g.health === 'function' ? g.health() : null; return !!(h && h.readable); } catch { return false; } };   // r10989 MUST 3: the page says «not read», never «nobody»
  const heldOf = () => { try { return store.list().unread || null; } catch (e) { return (e && e.message) || 'the declared connections cannot be read right now'; } };   // r10989 S3

  app.get('/api/connections', (req, res) => {
    if (!owner(req, res)) return;
    res.json({ on: on(), grantsRead: grantsRead(), ...store.list() });
  });
  app.post('/api/connections', act((req) => store.declare(body(req))));
  app.put('/api/connections/:id', act(async (req) => { const was = store.get(req.params.id); const r = await store.edit(req.params.id, body(req)); if (engine) engine.afterEdit(req.params.id, was); return r; }));   // r7006: the running sign-in judged on the row as the store left it
  app.delete('/api/connections/:id', act((req) => { const p = store.remove(req.params.id); if (engine) engine.afterRemoved(req.params.id); return p; }));   // r7075: the store deletes the row before its first wait — the engine acts only once it is really gone
  if (engine) {
    app.post('/api/connections/:id/check', act((req) => engine.read(req.params.id, 'person')));
    app.post('/api/connections/:id/sign-in', act((req) => engine.signIn(req.params.id)));
    app.post('/api/connections/:id/sign-in/stop', act((req) => engine.stop(req.params.id), { evenOff: true }));   // r6944: Stop passes while the switch is off — it only ends what the hub holds
  }
  // ── U4 (主开发 r10857 (7)): WHO MAY USE IT — the one grant row, through the grants store's one writer ──
  app.put('/api/connections/:id/grant', act((req) => {
    const id = String(req.params.id || '');
    const held = heldOf();
    if (held) return { ok: false, code: 'store_unreadable', error: held };   // r10989 S3: the store's hold by name, never «no such connection»
    if (!store.get(id)) return { ok: false, code: 'no_such_connection', error: 'no connection by that id' };
    const grants = getGrants();
    if (!grants || typeof grants.set !== 'function') return { ok: false, code: 'unavailable', error: 'who may use what cannot be written right now' };
    const b = body(req) || {};
    const r = grants.set('connection', id, { to: b.to, except: b.except, ...(Array.isArray(b.removeExcept) ? { removeExcept: b.removeExcept } : {}) }, 'user');
    if (r && r.ok) return { ok: true, who: grants.whoMayUse('connection', id), changed: !!r.changed };
    return r && r.code === 'store_unreadable' ? { ...r, code: 'grants_unreadable' } : r;   // r10989 MUST 1: the GRANTS store's hold under its own name
  }));
  // ── U4 (r10857 (8)): THE RECORD — ids and codes on disk; the names read LIVE (above: no handler's text runs over them) ──
  app.get('/api/connections/record', async (req, res) => {
    if (!owner(req, res)) return;
    const record = getRecord();
    if (!record || typeof record.summary !== 'function') return res.status(503).json({ ok: false, code: 'unavailable', error: 'no record of use is kept by this VibeSpace' });
    const q = req.query || {};
    try {
      const ids = (store.list().connections || []).map((c) => c.id);
      const s = await record.summary({ ids, per: Number(q.per) || undefined });   // r10989 MUST 2: ONE whole pass, every declared connection
      const names = namesNow();
      const shape = (l) => (l ? { at: l.at, connection: l.connection, conversation: l.conversation, job: l.job, verdict: l.verdict, who: whoOf(l, names) } : null);
      const out = {};
      for (const [cid, b] of Object.entries(s.byId)) out[cid] = { lastUsed: shape(b.lastUsed), lines: b.lines.map(shape) };
      res.json({ ok: true, connections: out });
    } catch (e) { res.status(503).json({ ok: false, code: 'unavailable', error: 'the record could not be read right now' }); }
  });
}

module.exports = { registerConnectionRoutes, STATUS };
