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
// THE SWITCH `connections.cliLogins` (off by default; read here by serverSetting only): off ⇒ every write is `connections_off`.
const WO = require('../write-origin.js');

const STATUS = Object.freeze({ bad_declaration: 400, runtime_fact: 400, too_many: 409, connections_off: 409, no_such_connection: 404, store_unreadable: 503, grants_not_removed: 503, not_written: 503,
  sign_in_running: 409, no_sign_in: 409, tool_not_found: 409, shell_unanswered: 503, not_started: 503 });

function registerConnectionRoutes(app, { store, engine = null, serverSetting = () => undefined } = {}) {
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

  app.get('/api/connections', (req, res) => {
    if (!owner(req, res)) return;
    res.json({ on: on(), ...store.list() });
  });
  app.post('/api/connections', act((req) => store.declare(body(req))));
  app.put('/api/connections/:id', act(async (req) => { const was = store.get(req.params.id); const r = await store.edit(req.params.id, body(req)); if (engine) engine.afterEdit(req.params.id, was); return r; }));   // r7006: the running sign-in judged on the row as the store left it
  app.delete('/api/connections/:id', act((req) => { const p = store.remove(req.params.id); if (engine) engine.afterRemoved(req.params.id); return p; }));   // r7075: the store deletes the row before its first wait — the engine acts only once it is really gone
  if (engine) {
    app.post('/api/connections/:id/check', act((req) => engine.read(req.params.id, 'person')));
    app.post('/api/connections/:id/sign-in', act((req) => engine.signIn(req.params.id)));
    app.post('/api/connections/:id/sign-in/stop', act((req) => engine.stop(req.params.id), { evenOff: true }));   // r6944: Stop passes while the switch is off — it only ends what the hub holds
  }
}

module.exports = { registerConnectionRoutes, STATUS };
