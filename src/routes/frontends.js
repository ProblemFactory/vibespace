'use strict';
// THE OWNER's PAIRED-FRONTENDS ROUTES (row B-3dc8 P2 U2a — lane bl-tests-chrome, 主开发 r8757 / r8764; the second ten lines, line 5).
// THE PERSON's OWN PAGE ONLY, the list read included: every request passes the release's one verdict (src/write-origin.js
// ownerPageWhy — no bearer of any kind, AND the strict page verdict: a person on THIS instance's own page; a header-less call is
// «no-browser» and refused, so nothing acts by leaving a header out). A token caller is refused BY NAME (`owner_only`); a frontend
// can never list, add, rename, limit, revoke, forget, pin or refuse frontends (its door, src/routes/frontend-door.js, is another
// file that calls none of these).
// THE PRESS (the second ten lines, line 5): every act mints its press HERE, at its own door (src/write-origin.js pressOf), and the
// store refuses an act without one (isPress) — no turn is started by any of them; the press binds the act to this request.
//   GET  /api/frontends              → { on, frontends: [publicRow…], pinned, max, unread?, unreadable? }
//   POST /api/frontends/word         → { ok, word, endsAt, address } — «Add a frontend»: the ONE-TIME WORD, shown once (only its hash kept,
//                                      ten minutes); the switch `frontends.pairing` (off by default) refuses it `frontends_off`
//   POST /api/frontends/:id/rename   { name } → { ok, row }
//   POST /api/frontends/:id/limit    { perMinute } → { ok, row } — a whole number from 1 to 600
//   POST /api/frontends/:id/revoke   → { ok, row } — stopped at once; «not yet saved» said when the write has not landed
//   POST /api/frontends/:id/forget   → { ok, forgotten } — a revoked row only
//   THE CARD PAGE's three (U2b; public/card.html #frontend/<request id> — the app's bundle calls none of them, a census line):
//   GET  /api/frontends/requests/:id (the page: POST …/read) → { ok, request } — what the person compares: its name, origin, KEY WORDS, when it ends
//   POST /api/frontends/requests/:id/pin    { perMinute } → { ok, row } — «Pin this key»
//   POST /api/frontends/requests/:id/refuse → { ok, refused } — «Refuse»
const WO = require('../write-origin.js');
const { Auth } = require('../auth.js');   // signInHandle: who pinned (the ONE cookie reader stays src/auth.js)

const STATUS = Object.freeze({ frontends_off: 409, too_many: 409, too_many_words: 409, no_such_frontend: 404, not_revoked: 409, bad_name: 400, bad_limit: 400, store_unreadable: 503, not_written: 503, no_press: 403, request_ended: 410 });

function register(app, { store, serverSetting = () => undefined, publicUrl = () => null } = {}) {
  const on = () => { try { return serverSetting('frontends.pairing') === true; } catch { return false; } };
  // the hub's address a frontend is told: the instance's ONE resolver (src/server/instance-url.js url(): a Publish, the setting, the
  // cluster's default, the hub's https address — 主开发 r8901 (2)), never the raw setting and never a request's Host — none ⇒ said so
  const address = () => { try { const v = publicUrl(); return typeof v === 'string' && /^https?:\/\/[^\s]+$/.test(v) ? v.replace(/\/+$/, '') : null; } catch { return null; } };
  const owner = (req, res) => {
    const why = WO.ownerPageWhy(req);
    if (!why) return true;
    res.status(403).json({ ok: false, code: 'owner_only', error: why === 'bearer'
      ? 'paired frontends are added, listed and taken back from the person\'s own page only — a token caller is refused here'
      : 'paired frontends are added, listed and taken back from the person\'s own signed-in page only' });
    return false;
  };
  const body = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});
  const answer = (res, r) => res.status(r && r.ok ? 200 : (STATUS[r && r.code] || 400)).json(r);
  // the press: minted at THIS door for THIS request (null when the page verdict fails — the owner check above refused it first)
  const act = (fn) => async (req, res) => {
    if (!owner(req, res)) return;
    const pressed = WO.pressOf(req);
    try { answer(res, await fn(req, pressed)); } catch (e) { res.status(500).json({ ok: false, code: 'not_written', error: e && e.message }); }
  };
  const handleOf = (req) => { try { return Auth.signInHandle(req); } catch { return null; } };

  // the two reads, each with its two roads (row B-fa62, src/routes/vault.js askedOf): the page asks by POST at «…/read», for over plain http its GET names no page
  const listed = (req, res) => { if (owner(req, res)) res.json({ on: on(), ...store.list() }); };
  const requested = (req, res) => {
    if (!owner(req, res)) return;
    const q = store.requestView(req.params.id);
    if (!q) return res.status(404).json({ ok: false, code: 'request_ended', error: 'this request ended: add the frontend again' });
    res.json({ ok: true, request: q, on: on() });
  };
  app.get('/api/frontends', listed);
  app.post('/api/frontends/read', listed);
  app.post('/api/frontends/word', act((req, pressed) => (on() ? { ...store.mintWord({ pressed }), address: address() } : { ok: false, code: 'frontends_off', error: 'Paired frontends are off — turn on «Paired frontends» in Settings first' })));
  app.get('/api/frontends/requests/:id', requested);
  app.post('/api/frontends/requests/:id/read', requested);
  app.post('/api/frontends/requests/:id/pin', act((req, pressed) => store.pin(req.params.id, { perMinute: body(req).perMinute, by: handleOf(req), pressed })));
  app.post('/api/frontends/requests/:id/refuse', act((req, pressed) => store.refuse(req.params.id, { pressed })));
  app.post('/api/frontends/:id/rename', act((req, pressed) => store.setName(req.params.id, body(req).name, { pressed })));
  app.post('/api/frontends/:id/limit', act((req, pressed) => store.setLimit(req.params.id, body(req).perMinute, { pressed })));
  app.post('/api/frontends/:id/revoke', act((req, pressed) => store.revoke(req.params.id, { pressed })));
  app.post('/api/frontends/:id/forget', act((req, pressed) => store.forget(req.params.id, { pressed })));
}

module.exports = { register };
