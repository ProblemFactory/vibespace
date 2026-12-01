'use strict';
// THE LINKED-VIBESPACE DOORS of the side that OWNS a profile (row B-98ea unit 1, lane A; 主开发 r6913 / r6995; lane hub-loop-stalls).
//   THE OWNER's doors (the cookie's; a bearer never reaches them — every request rides the auth layer's page class):
//     POST /api/peer-link/codes            {name}  → a one-time code for the who-dialog's «Link another VibeSpace…» (10 minutes, once)
//     GET  /api/peer-link/links                    → the «Linked VibeSpaces» list (each name the linked VibeSpace's own words)
//     POST /api/peer-link/links/:id/end            → End link: every holder of it detached (its tabs close), its hash a tombstone
//   THE TWO DOORS of a linked VibeSpace (rows of src/door.js: judged by their own credential, never the cookie), behind the
//   stranger gate (src/webhook-auth.js createIpGate — asked before any read, charged by a refusal):
//     POST /api/peer-link/pair   {v, nonce, proof, name}       → the code's one use (its person's press on the other side)
//     POST /api/peer-link/ask    Bearer vslk_… {v, ask, conversation:{key,name}, profile?, argv?} → status · browser.profiles · browser.run
//   NO LINKED ASK WHILE THIS VIBESPACE HAS NO SIGN-IN (主开发 r6995 (3)): open_instance, refused first, at both doors and the mint.
const express = require('express');
const PL = require('../peer-link.js');
const WA = require('../webhook-auth.js');

const PAIR_BYTES = 4 * 1024, ASK_BYTES = 64 * 1024;
const LIMITS = Object.freeze({ commandMs: 60000, asksPerMinute: 120, leasesPerLink: 8, idleCloseMs: 30 * 60 * 1000, outBytes: 256 * 1024 });

/**
 * @param engine      src/server/peer-link-engine.js
 * @param door        src/server/browser-peer-door.js
 * @param keeper      the browser keeper (or a getter): End link detaches the link's holders' leases
 * @param authEnabled () => true when an owner signs in to this VibeSpace
 * @param address     () => this VibeSpace's address others reach (src/server/instance-url.js url()), or null
 */
function create({ engine, door, keeper, authEnabled = () => false, address = () => null, serverSetting = () => undefined, now = () => Date.now(), log = console } = {}) {
  const router = express.Router();
  const gate = WA.createIpGate();
  const K = () => (typeof keeper === 'function' ? keeper() : keeper);
  const addrOf = (req) => WA.clientIp(req.socket && req.socket.remoteAddress, req.headers['x-forwarded-for'], serverSetting('webhook.trustProxyHops'));
  const OPEN = { ok: false, code: 'open_instance', error: 'this VibeSpace runs with no sign-in — no linked VibeSpace may use anything here until its owner turns sign-in on' };
  const UNKNOWN = { error: 'unauthorized', code: 'unauthorized' };   // the ONE shape an unknown caller hears

  // ── the owner's doors ──
  router.post('/api/peer-link/codes', express.json({ limit: '4kb' }), async (req, res) => {
    if (!authEnabled()) return res.status(403).json(OPEN);
    const r = await engine.mint({ address: address(), name: req.body && req.body.name });
    if (!r.ok) return res.status(r.code === 'no_address' ? 409 : r.code === 'too_many_codes' ? 429 : 409).json(r);
    res.json(r);
  });
  router.get('/api/peer-link/links', (req, res) => {
    const h = engine.held(); if (h) return res.status(503).json(h);
    const k = K();
    const profilesOf = (bk) => { try { return (k && typeof k.leasesFor === 'function' ? k.leasesFor(bk) || [] : []).map((l) => { const p = k.profile(l.profileId); return { profileId: l.profileId, label: p ? String(p.label || '') : '' }; }); } catch { return []; } };
    res.json({ ok: true, links: engine.list().map((l) => ({ ...l, holders: l.holders.map((h) => ({ ...h, profiles: profilesOf(h.browserKey) })) })), limits: LIMITS });
  });
  // «Close its tab» (the owner's press on a linked holder's row): that holder's lease on that profile detached — its tab closes
  router.post('/api/peer-link/holders/:bk/close', express.json({ limit: '4kb' }), (req, res) => {
    const bk = String(req.params.bk || ''), pid = String((req.body && req.body.profileId) || '');
    if (!engine.heldKey(bk)) return res.status(404).json({ ok: false, code: 'not-found', error: 'no linked holder by that key' });
    const k = K();
    try { k.detach({ profileId: pid, browserKey: bk, by: 'user' }); } catch (e) { return res.status(409).json({ ok: false, code: (e && e.code) || 'no_lease', error: String((e && e.message) || 'not detached') }); }
    res.json({ ok: true, closed: { browserKey: bk, profileId: pid } });
  });
  router.post('/api/peer-link/links/:id/end', async (req, res) => {
    const r = await engine.end(String(req.params.id || ''));
    if (!r.ok) return res.status(r.code === 'not-found' ? 404 : 503).json(r);
    const k = K(); let detached = 0;
    for (const bk of r.holders) for (const l of (k && typeof k.leasesFor === 'function' ? k.leasesFor(bk) || [] : [])) { try { k.detach({ profileId: l.profileId, browserKey: bk, by: 'user' }); detached++; } catch (e) { log.warn?.(`[peer-link] End link could not detach ${bk} from ${l.profileId} — ${e && e.message}`); } }
    res.json({ ok: true, ended: req.params.id, detached });
  });

  // ── a linked VibeSpace's two doors ──
  const refuse = (req, res, status, body) => { gate.charge(addrOf(req), now()); return res.status(status).json(body); };
  router.post('/api/peer-link/pair', express.json({ limit: PAIR_BYTES }), async (req, res) => {
    const addr = addrOf(req);
    if (gate.blocked(addr, now())) return res.status(429).json({ ok: false, code: 'rate_limited' });
    if (!authEnabled()) return refuse(req, res, 403, OPEN);
    const r = await engine.pair({ body: req.body, from: addr });
    if (!r.ok) return refuse(req, res, r.code === 'peer_links_unread' || r.code === 'peer_links_held' || r.code === 'not_written' ? 503 : r.code === 'v_unknown' ? 400 : 403, { ok: false, v: 1, code: r.code });
    res.json({ ok: true, v: 1, link: r.link, name: r.name, asks: PL.ASKS, limits: LIMITS });
  });
  router.post('/api/peer-link/ask', express.json({ limit: ASK_BYTES }), async (req, res) => {
    const addr = addrOf(req);
    if (gate.blocked(addr, now())) return res.status(429).json({ ok: false, code: 'rate_limited' });
    if (!authEnabled()) return refuse(req, res, 403, OPEN);
    const h = engine.held(); if (h) return res.status(503).json({ ok: false, v: 1, code: h.code });
    const auth = String(req.headers.authorization || '');
    const found = engine.linkOf(auth.startsWith('Bearer ') ? auth.slice(7).trim() : '');   // by the secret's hash, never by the body
    if (!found) return refuse(req, res, 401, UNKNOWN);
    if (found.ended) return res.status(410).json({ ok: false, v: 1, code: 'link_ended' });
    const link = found.link;
    const lim = door.rate(link.id); if (lim) return res.status(429).json(lim);
    const v = PL.askVerdict({ body: req.body });
    if (!v.ok) return res.status(v.code === 'ask_unknown' ? 404 : 400).json({ ok: false, v: 1, code: v.code, ...(v.why ? { why: v.why } : {}) });
    if (v.ask === 'status') return res.json({ ok: true, v: 1, asks: PL.ASKS, limits: LIMITS });
    if (v.ask === 'browser.profiles') return res.json(door.profiles({ link, conversation: v.conversation }));
    const a = await door.run({ link, conversation: v.conversation, profile: v.profile, argv: v.argv });
    res.status(a.ok ? 200 : 409).json(a);
  });
  return { router, LIMITS };
}

module.exports = { create, LIMITS };
