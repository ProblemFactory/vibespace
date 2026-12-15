'use strict';
// THE PERSON's DOORS OF THE ASKING SIDE (row B-98ea unit 1, lane B — lane bl-tests-chrome, 主开发 r6914 / r6922). Cookie doors of the
// person's own page: every bearer is refused BY NAME (`owner_only`, the release's one verdict src/write-origin.js ownerPageWhy) —
// a link is made, used and removed by a person's press, never by an agent.
//   GET    /api/browser/peer-links          → { links: [ {id, name, address, host, asks, verbs, addedAt, last} ], unread? } — A READ, NO PRESS
//                                            (主开发 r12480 M1): a bearer refused by name, a page that SAYS it is foreign refused; every other
//                                            caller answered — the person's page over plain http at a network address sends neither header the
//                                            press verdict reads (no secure context: no Sec-Fetch-Site; a same-origin GET: no Origin)
//   POST   /api/browser/peer-links/check    { code } → { ok, name, address, host, expiresAt, own } — THE PASTE ONLY DECODES: nothing
//                                            is fetched because a text arrived (the name and the address are the other side's own words)
//   POST   /api/browser/peer-links          { code, name } → { ok, link } (name: the person's name for this VibeSpace, r7199 (d)) — «Add»: the press that asks (the link secret sealed first; this
//                                            side's row written only on the other side's 200; a locked vault refuses vault_locked)
//   DELETE /api/browser/peer-links/:id      → { ok, removed, note } — «Remove»: this side's copy and its vault entry; the other side keeps
//                                            its row until its owner ends it (said)
const WO = require('../write-origin.js');

// r12579 F8: the follow's two codes by their own status — private_off: this hub's setting refuses it (a person turns it on: 409, as the
// locked vault); http-public: the code names plain http where only https goes (the request itself cannot be served: 400);
// r12644 T3 loopback_or_link: an address no setting reaches (400)
const STATUS = Object.freeze({ vault_locked: 409, peer_links_unread: 503, too_many_links: 409, no_such_link: 404, not_written: 503, outcome_unknown: 502, too_old: 502, not_sealed: 503, not_minted: 500, v_unknown: 502, pair_refused: 502, unreachable: 502, private_off: 409, 'http-public': 400, loopback_or_link: 400 });

function register(app, { client } = {}) {
  const owner = (req, res) => {
    const why = WO.ownerPageWhy(req);
    if (!why) return true;
    res.status(403).json({ ok: false, code: 'owner_only', error: why === 'bearer'
      ? 'a linked VibeSpace is added, listed and removed from the person\'s own page only — a token caller is refused here'
      : 'a linked VibeSpace is added, listed and removed from the person\'s own signed-in page only' });
    return false;
  };
  // 主开发 r12480 M1: THE LIST's READ is no press — src/write-origin.js foreignPageWhy (a stated site that is not ours, or an Origin not
  // ours; where neither is stated nothing says foreign) beside the bearer's refusal; the check, the add and the remove keep `owner`
  const reader = (req, res) => {
    const h = (req && req.headers) || {};
    const why = WO.pressBearer(h) ? 'bearer' : WO.foreignPageWhy(h, WO.ownOriginOf(h, { encrypted: !!(req && req.socket && req.socket.encrypted) }));
    if (!why) return true;
    res.status(403).json({ ok: false, code: 'owner_only', error: why === 'bearer'
      ? 'the linked VibeSpaces are listed on the person\'s own page only — a token caller is refused here'
      : 'the linked VibeSpaces are listed on the person\'s own page only — another site\'s page is refused here' });
    return false;
  };
  const code = (req) => (req.body && typeof req.body.code === 'string' ? req.body.code : '');
  const answer = (res, r) => res.status(r && r.ok ? 200 : (STATUS[r && r.code] || 400)).json(r);
  app.get('/api/browser/peer-links', (req, res) => { if (!reader(req, res)) return; res.json(client.list()); });
  app.post('/api/browser/peer-links/check', (req, res) => { if (!owner(req, res)) return; answer(res, client.decode(code(req))); });
  app.post('/api/browser/peer-links', async (req, res) => { if (!owner(req, res)) return; try { answer(res, await client.pair(code(req), { name: req.body && typeof req.body.name === 'string' ? req.body.name : '' })); } catch (e) { res.status(500).json({ ok: false, code: 'not_written', error: e && e.message }); } });
  app.delete('/api/browser/peer-links/:id', async (req, res) => { if (!owner(req, res)) return; try { answer(res, await client.remove(req.params.id)); } catch (e) { res.status(500).json({ ok: false, code: 'not_written', error: e && e.message }); } });
}

module.exports = { register, STATUS };
