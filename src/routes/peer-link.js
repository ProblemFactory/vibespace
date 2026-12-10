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
const GM = require('../grant-model.js');   // row B-98ea unit 3: an ended link's left-out conversations named by their principal keys
const WA = require('../webhook-auth.js');

const PAIR_BYTES = 4 * 1024, ASK_BYTES = 64 * 1024;
const LIMITS = Object.freeze({ commandMs: 60000, asksPerMinute: 120, leasesPerLink: 8, idleCloseMs: 30 * 60 * 1000, outBytes: 256 * 1024 });

/**
 * @param engine      src/server/peer-link-engine.js
 * @param door        src/server/browser-peer-door.js
 * @param keeper      the browser keeper (or a getter): End link detaches the link's holders' leases
 * @param authEnabled () => true when an owner signs in to this VibeSpace
 * @param address     () => this VibeSpace's address others reach (src/server/instance-url.js url()), or null
 * @param grants      the grants store (or a getter): End link drops the ended link's entries from every profile's row through it
 */
function create({ engine, door, keeper, grants = () => null, authEnabled = () => false, address = () => null, serverSetting = () => undefined, now = () => Date.now(), log = console } = {}) {
  const router = express.Router();
  const gate = WA.createIpGate();
  const K = () => (typeof keeper === 'function' ? keeper() : keeper);
  const G = () => (typeof grants === 'function' ? grants() : grants);
  /** 主开发 r7319 M2 / r7386 (2): the ended link's {kind:'peer'} entry — and in the SAME write EVERY linked entry whose link no longer
   *  stands (one left by an earlier drop that did not land would make this whole write refused) — leaves every profile's row, through
   *  the grants store's ONE writer, in ONE write (all or nothing). A store that cannot be read, or a write that did not land, is SAID */
  function dropLinkRows(linkId) {
    const g = G();
    if (!g || typeof g.rowsOfDoor !== 'function' || typeof g.setMany !== 'function') return { ok: true, rows: 0 };
    let readable = true; try { readable = typeof g.health !== 'function' || g.health().readable !== false; } catch { readable = false; }
    if (!readable) return { ok: false, rows: 0, code: 'store_unreadable', error: 'the grants store could not be read' };
    // 主开发 r7413: the standing set as READ — a list that cannot be had (no reader, a reader that throws or answers no list) drops
    // ONLY the ended link's own entry, never every link's grants in silence
    let standing = null;
    try { const l = typeof engine.standingIds === 'function' ? engine.standingIds() : null; standing = Array.isArray(l) || l instanceof Set ? new Set(l) : null; } catch { standing = null; }
    if (standing) standing.delete(linkId);
    const isIt = (x) => !!x && x.kind === 'peer' && (standing ? !standing.has(x.peer) : x.peer === linkId);
    const list = [];
    for (const r of g.rowsOfDoor('browser-profile') || []) {
      const to = Array.isArray(r && r.to) ? r.to : [], ex = Array.isArray(r && r.except) ? r.except : [];
      if (!to.some(isIt) && !ex.some(isIt)) continue;
      // row B-98ea unit 3: the ended link's LEFT-OUT conversations go with it too — each named (a 除了 leaves by name only; the writer
      // refuses an exception of a link that no longer stands, so one kept would refuse the whole drop)
      const gone = ex.filter(isIt).map((x) => GM.principalKey(x)).filter(Boolean);
      list.push({ door: 'browser-profile', resource: r.resource, to: to.filter((x) => !isIt(x)), except: ex.filter((x) => !isIt(x)), ...(gone.length ? { removeExcept: gone } : {}), ...(r.rule !== undefined ? { rule: r.rule } : {}), ...(r.blocks !== undefined ? { blocks: r.blocks } : {}) });
    }
    if (!list.length) return { ok: true, rows: 0 };
    const w = g.setMany(list, 'user');
    return w && w.ok ? { ok: true, rows: list.length } : { ok: false, rows: 0, code: (w && w.code) || 'not_written', error: (w && w.error) || 'the rows could not be written' };
  }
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
    // 主开发 r7621: «linkable» — a link can be made here (sign-in on: the code door refuses OPEN without it); the who-dialog draws its
    // linked section only where a link can be made or one stands (nothing is drawn for a thing that cannot be used)
    res.json({ ok: true, linkable: !!authEnabled(), links: engine.list().map((l) => ({ ...l, holders: l.holders.map((h) => ({ ...h, profiles: profilesOf(h.browserKey) })) })), limits: LIMITS });
  });
  // «Close its tab» (the owner's press on a linked holder's row): that holder's lease on that profile detached — its tab closes
  router.post('/api/peer-link/holders/:bk/close', express.json({ limit: '4kb' }), (req, res) => {
    const bk = String(req.params.bk || ''), pid = String((req.body && req.body.profileId) || '');
    if (!engine.heldKey(bk)) return res.status(404).json({ ok: false, code: 'not-found', error: 'no linked holder by that key' });
    const k = K();
    try { k.detach({ profileId: pid, browserKey: bk, by: 'user' }); } catch (e) { return res.status(409).json({ ok: false, code: (e && e.code) || 'no_lease', error: String((e && e.message) || 'not detached') }); }
    res.json({ ok: true, closed: { browserKey: bk, profileId: pid } });
  });
  // END LINK (主开发 r7319 M4): the link is ended in memory FIRST (synchronous), its holders' leases detached and its entries dropped
  // from every row BEFORE the write is awaited — a command that returns meanwhile finds neither its link nor its lease
  router.post('/api/peer-link/links/:id/end', async (req, res) => {
    const r = engine.end(String(req.params.id || ''));
    if (!r.ok) return res.status(r.code === 'not-found' ? 404 : 503).json(r);
    const k = K(); let detached = 0;
    for (const bk of r.holders) for (const l of (k && typeof k.leasesFor === 'function' ? k.leasesFor(bk) || [] : [])) { try { k.detach({ profileId: l.profileId, browserKey: bk, by: 'user' }); detached++; } catch (e) { log.warn?.(`[peer-link] End link could not detach ${bk} from ${l.profileId} — ${e && e.message}`); } }
    const rows = dropLinkRows(String(req.params.id));
    if (!rows.ok) log.warn?.(`[peer-link] End link could not drop ${req.params.id} from the profiles' rows — ${rows.error}`);
    const landed = await r.landed;
    // 主开发 r7319 (should): a write that did not land is SAID, as the mint and the pair do — ended here; the record is written again
    // with the next change, and a restart before that would bring the link back
    if (!landed) return res.status(503).json({ ok: false, code: 'not_written', ended: req.params.id, detached, rows: rows.rows, error: 'the link is ended in this VibeSpace, but its file could not be written yet — it is written with the next change; if this VibeSpace restarts first, end it again' });
    // 主开发 r7386 (2b): rows that could not be read or written are SAID (never ok with nothing shown): the link IS ended and its entries
    // admit nothing, but a profile's list keeps them until its «Who can use it» is saved again
    if (!rows.ok) return res.status(503).json({ ok: false, code: 'not_written', ended: req.params.id, detached, rows: 0, error: `the link is ended, but its entries could not be removed from the profiles' «Who can use it» lists (${rows.error}) — they let nobody in; open each list and save it` });
    res.json({ ok: true, ended: req.params.id, detached, rows: rows.rows });
  });

  // ── a linked VibeSpace's two doors ──
  const refuse = (req, res, status, body) => { gate.charge(addrOf(req), now()); return res.status(status).json(body); };
  // 主开发 r7319 M7: A STRANGER's BODY IS BOUNDED BEFORE ANY PARSE — the two doors are in server.js's OWN_BODY_RE (the hub's 50 MB
  // parser never reads them); the stranger gate and the sign-in are asked FIRST, then the door's own bound parses; a body over it,
  // or one that does not parse, is charged like any refusal
  const DOORS = new Set(['/api/peer-link/pair', '/api/peer-link/ask']);
  const front = (req, res, next) => {
    if (gate.blocked(addrOf(req), now())) return res.status(429).json({ ok: false, code: 'rate_limited' });
    if (!authEnabled()) return refuse(req, res, 403, OPEN);
    next();
  };
  // 主开发 r7319 (should): a store not read yet (or held) answers a stranger EXACTLY as an unknown credential — no word about the
  // store before a credential is proven
  router.post('/api/peer-link/pair', front, express.json({ limit: PAIR_BYTES }), async (req, res) => {
    const addr = addrOf(req);
    if (engine.held()) return refuse(req, res, 403, { ok: false, v: 1, code: 'code_unknown' });
    const r = await engine.pair({ body: req.body, from: addr });
    if (!r.ok) return refuse(req, res, r.code === 'not_written' ? 503 : r.code === 'v_unknown' ? 400 : 403, { ok: false, v: 1, code: r.code === 'peer_links_unread' || r.code === 'peer_links_held' ? 'code_unknown' : r.code });
    res.json(PL.pairLine({ link: r.link, name: r.name, limits: LIMITS }));   // 主开发 r9071: the line both sides read, by its ONE maker (its verbs stated)
  });
  router.post('/api/peer-link/ask', front, express.json({ limit: ASK_BYTES }), async (req, res) => {
    if (engine.held()) return refuse(req, res, 401, UNKNOWN);
    const auth = String(req.headers.authorization || '');
    const found = engine.linkOf(auth.startsWith('Bearer ') ? auth.slice(7).trim() : '');   // by the secret's hash, never by the body
    if (!found) return refuse(req, res, 401, UNKNOWN);
    if (found.ended) return res.status(410).json({ ok: false, v: 1, code: 'link_ended' });
    const link = found.link;
    const lim = door.rate(link.id); if (lim) return res.status(429).json(lim);
    const v = PL.askVerdict({ body: req.body });
    if (!v.ok) return res.status(v.code === 'ask_unknown' ? 404 : 400).json({ ok: false, v: 1, code: v.code, ...(v.why ? { why: v.why } : {}) });
    if (v.ask === 'status') return res.json(PL.statusLine({ limits: LIMITS }));   // 主开发 r9071: by its ONE maker
    // row B-98ea unit 3 R7 (主开发 r11206): every JSON answer STATES this side's forms — the asking side learns a form this side gained by its
    // next ask, never only at the pair (a picture's answer is bytes: its form rides the status line it re-reads)
    if (v.ask === 'browser.profiles') return res.json({ ...door.profiles({ link, conversation: v.conversation }), forms: [...PL.STATED_FORMS] });
    const a = await door.run({ link, conversation: v.conversation, profile: v.profile, argv: v.argv, snap: v.snap || null });   // r10717 (1): a part's own snapshot
    // r9069 (2): THE HAND-BACK THE ANSWER CARRIES is not lost on the way — put back on the holder's record when the answer cannot be sent
    // (the asking side's socket already gone); when the socket closes before the answer is finished, its arrival is not known: one line
    // on the link says so (src/server/peer-link-engine.js noteUnknown)
    const told = a && door.TOLD ? a[door.TOLD] : null;
    if (told && (res.destroyed || (req.socket && req.socket.destroyed))) { try { engine.noteHandback(told.browserKey, told.note); } catch { /* its own write said it */ } }
    else if (told) { const sock = req.socket; let finished = false; res.on('finish', () => { finished = true; }); res.on('close', () => { if (!finished || (sock && sock.errored)) { try { engine.noteUnknown(told.browserKey, told.note); } catch { /* said in the log */ } } }); }   // 主开发 r9276: Node 22 says 'finish' for an answer whose socket broke mid-write (the write's callback runs before the stream errs out) — the socket's own error says it was not finished, on every Node
    // row B-98ea unit 2d C4a (主开发 r9191 (10)): A PICTURE's ANSWER — its PNG as the body, its small line in ONE ASCII header (no note
    // rides it: the door never takes one for a picture)
    if (a && a.ok && Buffer.isBuffer(a.picture)) { res.status(200).set({ 'Content-Type': 'image/png', 'Cache-Control': 'no-store', [PL.PICTURE_HEADER]: PL.pictureHeader(a.line) }); return res.end(a.picture); }
    res.status(a.ok ? 200 : 409).json(a && typeof a === 'object' ? { ...a, forms: [...PL.STATED_FORMS] } : a);   // R7: the forms beside every answer
  });
  // the doors' own parse refusals (over the bound, or no JSON): charged at the stranger gate, said by a code — never the hub's error page
  router.use((err, req, res, next) => {
    if (!DOORS.has(req.path)) return next(err);
    const big = err && (err.type === 'entity.too.large' || err.status === 413);
    return refuse(req, res, big ? 413 : 400, { ok: false, v: 1, code: big ? 'body_too_large' : 'bad_body' });
  });
  return { router, LIMITS };
}

module.exports = { create, LIMITS };
