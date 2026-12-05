'use strict';
// THE OWNER's PAIRED-FRONTENDS ROUTES (row B-3dc8 P2 U2a — lane bl-tests-chrome, 主开发 r8757 / r8764; the second ten lines, line 5).
// THE PERSON's OWN PAGE ONLY, the list read included: every request passes the release's one verdict (src/write-origin.js
// ownerPageWhy — no bearer of any kind, AND the strict page verdict: a person on THIS instance's own page; a header-less call is
// «no-browser» and refused, so nothing acts by leaving a header out). A token caller is refused BY NAME (`owner_only`); a frontend
// can never list, add, rename, limit, revoke or forget frontends (its door, U2b / U3, is another file that calls none of these).
// No press is minted here: nothing on these routes starts a turn.
//   GET  /api/frontends              → { on, frontends: [publicRow…], pinned, max, unread?, unreadable? }
//   POST /api/frontends/word         → { ok, word, endsAt, address } — «Add a frontend»: the ONE-TIME WORD, shown once (only its hash kept,
//                                      ten minutes); the switch `frontends.pairing` (off by default) refuses it `frontends_off`
//   POST /api/frontends/:id/rename   { name } → { ok, row }
//   POST /api/frontends/:id/limit    { perMinute } → { ok, row } — a whole number from 1 to 600
//   POST /api/frontends/:id/revoke   → { ok, row } — stopped at once; «not yet saved» said when the write has not landed
//   POST /api/frontends/:id/forget   → { ok, forgotten } — a revoked row only
const WO = require('../write-origin.js');

const STATUS = Object.freeze({ frontends_off: 409, too_many: 409, too_many_words: 409, no_such_frontend: 404, not_revoked: 409, bad_name: 400, bad_limit: 400, store_unreadable: 503, not_written: 503 });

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
  const act = (fn) => async (req, res) => {
    if (!owner(req, res)) return;
    try { answer(res, await fn(req)); } catch (e) { res.status(500).json({ ok: false, code: 'not_written', error: e && e.message }); }
  };

  app.get('/api/frontends', (req, res) => { if (!owner(req, res)) return; res.json({ on: on(), ...store.list() }); });
  app.post('/api/frontends/word', act(() => (on() ? { ...store.mintWord(), address: address() } : { ok: false, code: 'frontends_off', error: 'Paired frontends are off — turn on «Paired frontends» in Settings first' })));
  app.post('/api/frontends/:id/rename', act((req) => store.setName(req.params.id, body(req).name)));
  app.post('/api/frontends/:id/limit', act((req) => store.setLimit(req.params.id, body(req).perMinute)));
  app.post('/api/frontends/:id/revoke', act((req) => store.revoke(req.params.id)));
  app.post('/api/frontends/:id/forget', act((req) => store.forget(req.params.id)));
}

module.exports = { register };
