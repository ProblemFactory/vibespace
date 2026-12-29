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
//   GET    /api/connections             … + grantsRead (U4's follow, r10989): whether the grants store could be read
//   PUT    /api/connections/:id/grant   { to, except, removeExcept? } → { ok, who: { to, except }, changed } — the connection's ONE
//                                       grant row (door `connection`) through the grants store's one writer (it judges the write);
//                                       the connections store held ⇒ store_unreadable FIRST; the grants store held ⇒ grants_unreadable;
//                                       a throw past the landing ⇒ ok with readBack false (r11052 T2), never «not written»
//   GET    /api/connections/record      ?per=n → { ok, connections: { <id>: { lastUsed, lines: [{ at, connection, conversation, job,
//                                       verdict, who }] } } } — every declared connection from ONE whole pass of the ring (r10989 MUST 2;
//                                       src/server/connection-record.js summary); `who` = the name as THIS hub holds it now (null: not
//                                       running / not listed); 503 unavailable BY NAME when the files cannot be read; no word of the command
// THE SWITCH `connections.cliLogins` (off by default; read here by serverSetting only): off ⇒ every write is `connections_off`.
const GM = require('../grant-model.js');   // PURE
const WO = require('../write-origin.js');
const { pressBearer } = WO;   // U5: the sign-in door's first act, spelled as the spend census's fence reads a door (test-spend-paths §2b)
const { addressableId } = require('../claude-lock-capture.js');

const STATUS = Object.freeze({ bad_declaration: 400, runtime_fact: 400, too_many: 409, connections_off: 409, no_such_connection: 404, store_unreadable: 503, grants_not_removed: 503, not_written: 503,
  sign_in_running: 409, no_sign_in: 409, tool_not_found: 409, shell_unanswered: 503, not_started: 503, except_unnamed: 409, only_unnamed: 409, list_changed: 409, base_needed: 409, unavailable: 503, grants_unreadable: 503 });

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

  /** the two reads, each with its two roads (row B-fa62, src/routes/vault.js askedOf): the page asks by POST at «…/read», for over plain http its GET names no page */
  const listed = (req, res) => { if (owner(req, res)) res.json({ on: on(), grantsRead: grantsRead(), ...store.list() }); };
  const recorded = async (req, res) => {
    if (!owner(req, res)) return;
    const record = getRecord();
    if (!record || typeof record.summary !== 'function') return res.status(503).json({ ok: false, code: 'unavailable', error: 'no record of use is kept by this VibeSpace' });
    const q = require('./vault.js').askedOf(req);
    try {
      const ids = (store.list().connections || []).map((c) => c.id);
      const s = await record.summary({ ids, per: Number(q.per) || undefined });   // r10989 MUST 2: ONE whole pass, every declared connection
      const names = namesNow();
      const shape = (l) => (l ? { at: l.at, connection: l.connection, conversation: l.conversation, job: l.job, verdict: l.verdict, who: whoOf(l, names) } : null);
      const out = {};
      for (const [cid, b] of Object.entries(s.byId)) out[cid] = { lastUsed: shape(b.lastUsed), lines: b.lines.map(shape) };
      res.json({ ok: true, connections: out });
    } catch (e) { res.status(503).json({ ok: false, code: 'unavailable', error: 'the record could not be read right now' }); }
  };

  app.get('/api/connections', (req, res) => listed(req, res));
  app.post('/api/connections/read', (req, res) => listed(req, res));
  app.post('/api/connections', act((req) => store.declare(body(req))));
  app.put('/api/connections/:id', act(async (req) => { const was = store.get(req.params.id); const r = await store.edit(req.params.id, body(req)); if (engine) engine.afterEdit(req.params.id, was); return r; }));   // r7006: the running sign-in judged on the row as the store left it
  app.delete('/api/connections/:id', act((req) => { const p = store.remove(req.params.id); if (engine) engine.afterRemoved(req.params.id); return p; }));   // r7075: the store deletes the row before its first wait — the engine acts only once it is really gone
  if (engine) {
    app.post('/api/connections/:id/check', act((req) => engine.read(req.params.id, 'person')));
    // U5 (主开发 r11263): the sign-in press makes the ATTENDED wake — a door of its own: EVERY bearer refused first, then the press
    // minted from the request; the owner's page and the switch after; the ids the button counted ride in
    app.post('/api/connections/:id/sign-in', async (req, res) => {
      if (pressBearer(req.headers)) return res.status(403).json({ ok: false, code: 'owner_only', error: 'the sign-in is the person\'s own press — a token caller (an agent, a job, an automation key) cannot make it' });
      const press = WO.pressOf(req);
      if (!owner(req, res)) return;
      if (!on()) return off(res);
      const b = body(req);
      try { answer(res, await engine.signIn(req.params.id, { pressed: press, shown: b && Array.isArray(b.shown) ? b.shown : null })); } catch (e) { res.status(500).json({ ok: false, code: 'not_written', error: e && e.message }); }
    });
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
    let r;
    try { r = grants.set('connection', id, { to: b.to, except: b.except, ...(Array.isArray(b.removeExcept) ? { removeExcept: b.removeExcept } : {}), base: b.base ?? null }, 'user'); }   // `base` (row B-708a): the stamp of the row its page read; a body without one may only take away
    catch (e) { return { ok: false, code: 'not_written', error: `who may use it was not written: ${(e && e.message) || e}` }; }
    if (r && r.ok) {   // r11052 T2: past the landing the answer says SAVED, and what could not be read back — never «not written»
      try { return { ok: true, who: grants.whoMayUse('connection', id), changed: !!r.changed }; }
      catch (e) { return { ok: true, who: null, changed: !!r.changed, readBack: false, error: `saved; who may use it now could not be read back (${(e && e.message) || e})` }; }
    }
    if (r && r.code === 'list_changed') { const [now] = grants.rowsFor('connection', id); return { ...r, row: now ? GM.publicRow(now) : null }; }   // row B-708a: …and the row that stands: the page saves over that, whether or not its own copy has heard yet
    return r && r.code === 'store_unreadable' ? { ...r, code: 'grants_unreadable' } : r;   // r10989 MUST 1: the GRANTS store's hold under its own name
  }));
  // ── U4 (r10857 (8)): THE RECORD — ids and codes on disk; the names read LIVE (above: no handler's text runs over them) ──
  app.get('/api/connections/record', (req, res) => recorded(req, res));
  app.post('/api/connections/record/read', (req, res) => recorded(req, res));
}

module.exports = { registerConnectionRoutes, STATUS };
