#!/usr/bin/env node
import { anchored, deadUrl } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE CAPTURE ON THE HOLDER's SCOPED ROAD (row B-98ea unit 2d, C3, lane lg-vault-file, 主开发 r9191 (3), (6), (7)) —
// src/server/browser-picture-take.js and the keeper's pictureForLease. Fast, in-process: a stand-in CDP socket (the ws shape) answers
// as the lease's scoped url would, the bracket's clock is the suite's own (no wall clock is judged):
//   ① THE GREEN ROAD: one socket on the url the road hands; attach (flatten) to the holder's tab; ONE isolated world of its own; read,
//      the layout metrics, Page.captureScreenshot (png, fromSurface, captureBeyondViewport false), read; the frame claimed for the
//      watches (B-4de8) and settled; the cover handed read 1's boxes and the capture's ratio; the session let go, the socket closed.
//   ② THE PINCH (F1): a visual viewport at scale 2, panned — a field's box lands where the picture shows it (the real cover, pixels read).
//   ③ THE BRACKET: a page that moved between the reads is taken once more; moved twice ⇒ NOT TAKEN (moved), no picture covered.
//   ④ NOT TAKEN BEFORE ANY CAPTURE: an open list, a focused field marked invalid, a frame (C6 reads them), a closed shadow root — no
//      capture is made at all; a read past its bound (the suite's clock) ⇒ slow; a picture whose pixels miss the scale ⇒ ratio.
//   ⑤ A TAKEOVER INSIDE THE BRACKET (the input state read AFTER the capture) ⇒ browser_interrupted, nothing covered. RED: a copy
//      without that read hands the picture over.
//   ⑥ ONE AT A TIME HUB-WIDE: a second ask while one stands ⇒ picture_busy; the hold is let go after. RED: a copy without the hold.
//   ⑦ THE SIZE BEFORE ANY DECODE: a header past 2048² px ⇒ picture_too_large; a capture past the socket's payload bound ⇒
//      picture_too_large; the bound handed to the socket. A road refusal is answered as it is, no socket opened.
//   ⑧ THE KEEPER: pictureForLease hands the GRANT's url (leaseUrlFor), refuses one equal to the browser's own, never reads rawCdpOf;
//      the current tab by its own session (only with a tab of its own); the interruption and the input state read after.
// Run: node scripts/test-browser-picture-take.mjs
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const MC = mutantCopies('browser-picture-take', REPO);
const PT = require(path.join(REPO, 'src/server/browser-picture-take.js'));
const P = require(path.join(REPO, 'src/browser-peer-picture.js'));
const PNG = require(path.join(REPO, 'src/browser-peer-png.js'));
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const TSRC = src('src/server/browser-picture-take.js');

/** a picture of w × h, every pixel a known colour */
const picture = (w, h, rgba = [10, 200, 30, 255]) => { const px = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) px.set(rgba, i * 4); return PNG.encode({ width: w, height: h, channels: 4, pixels: px }); };
const SCOPED = await deadUrl('ws', '/m/tok-abc/devtools/browser');   // a scoped url's shape on a port nothing answers (§81: never a fixed one)
const TAB = 'TAB0001';
const READ = (o = {}) => ({ viewport: { w: 100, h: 60, scale: 1, x: 0, y: 0 }, dpr: 1, designMode: false, focus: null, fields: [{ kind: 'input', type: 'password', box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: false }], frames: [], ...o });

/** THE STAND-IN CHROME behind a scoped url: answers by method; `on[method]` may return a result, {error}, a promise (held), or
 *  {tooLarge: true} (the socket's own payload refusal) */
function chrome({ reads = [READ()], doc = { nodeName: '#document', children: [] }, scale = 1, png = picture(100, 60), on = {} } = {}) {
  const st = { calls: [], sockets: [], evals: 0, T: 0 };
  const base = {
    'Target.attachToTarget': () => ({ sessionId: 'S1' }),
    'Page.getFrameTree': () => ({ frameTree: { frame: { id: 'F1' } } }),
    'Page.createIsolatedWorld': () => ({ executionContextId: 7 }),
    'Runtime.evaluate': () => ({ result: { type: 'object', value: reads[Math.min(st.evals++, reads.length - 1)] } }),
    'DOM.getDocument': () => ({ root: doc }),
    'Page.getLayoutMetrics': () => ({ cssVisualViewport: { scale, clientWidth: 100, clientHeight: 60 } }),
    'Page.captureScreenshot': () => ({ data: png.toString('base64') }),
    'Target.detachFromTarget': () => ({}),
  };
  class WS extends EventEmitter {
    constructor(url, opts) { super(); this.url = url; this.opts = opts; this.closed = false; st.sockets.push(this); setImmediate(() => this.emit('open')); }
    send(text) {
      const m = JSON.parse(text); st.calls.push(m);
      Promise.resolve((on[m.method] || base[m.method] || (() => ({ error: 'no such method' })))(m, st)).then((r) => {
        if (this.closed) return;
        if (r && r.tooLarge) { this.emit('error', Object.assign(new RangeError('Max payload size exceeded'), { code: 'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH' })); this.close(); return; }
        this.emit('message', Buffer.from(JSON.stringify(r && r.error ? { id: m.id, error: { message: r.error } } : { id: m.id, result: r || {} })));
      });
    }
    close() { if (this.closed) return; this.closed = true; setImmediate(() => this.emit('close', 1000)); }
    terminate() { this.close(); }
  }
  st.WS = WS;
  st.methods = () => st.calls.map((c) => c.method);
  return st;
}
/** a taker over a stand-in: the cover recorded (or the real one in process), the frame claims counted */
function taker(c, { cover = null, Mod = PT } = {}) {
  const seen = { covers: [], claims: 0, settled: [] };
  const t = Mod.createTaker({
    WebSocketImpl: c.WS, clock: () => c.T, log: { warn() {}, log() {} },
    noteCapture: () => { seen.claims++; return (okd) => seen.settled.push(okd); },
    cover: cover || (async (png, boxes, ratio) => { seen.covers.push({ boxes, ratio }); return { ok: true, png, painted: 1, width: 100, height: 60 }; }),
  });
  return { t, seen };
}
const road = (o = {}) => async () => ({ ok: true, url: SCOPED, targetId: TAB, ...o });
const settle = () => new Promise((r) => setImmediate(r));

console.log('① the green road: one socket on the scoped url, one world, read · capture · read, the cover, the session let go');
{
  const c = chrome(); const { t, seen } = taker(c);
  const r = await t.take({ road: road() });
  await settle();
  const m = c.methods();
  const shot = c.calls.find((x) => x.method === 'Page.captureScreenshot');
  const at = c.calls.find((x) => x.method === 'Target.attachToTarget');
  const world = c.calls.find((x) => x.method === 'Page.createIsolatedWorld');
  const evs = c.calls.filter((x) => x.method === 'Runtime.evaluate');
  ok(r.ok && Buffer.isBuffer(r.png) && r.ratio === 1, 'the picture is answered (covered), its ratio said', r);
  ok(c.sockets.length === 1 && c.sockets[0].url === SCOPED, 'ONE socket, on the url the road handed (the lease\'s scoped url)', c.sockets.map((s) => s.url));
  ok(at && at.params.targetId === TAB && at.params.flatten === true && world && world.params.worldName === PT.WORLD && world.params.frameId === 'F1', `attached (flatten) to the holder's tab; ONE isolated world of its own («${PT.WORLD}») on the top frame`, { at, world });
  ok(evs.length === 2 && evs.every((e) => e.params.contextId === 7 && e.params.returnByValue === true && e.params.expression === P.pictureReadSource() && e.sessionId === 'S1'), 'the two reads run the PURE read in THAT world, on the tab\'s session');
  const order = m.filter((x) => ['Runtime.evaluate', 'Page.getLayoutMetrics', 'Page.captureScreenshot'].includes(x));
  ok(JSON.stringify(order) === JSON.stringify(['Runtime.evaluate', 'Page.getLayoutMetrics', 'Page.captureScreenshot', 'Runtime.evaluate']), 'THE BRACKET in its order: read, the metrics, the capture, read', order);
  ok(shot && shot.params.format === 'png' && shot.params.fromSurface === true && shot.params.captureBeyondViewport === false, 'the capture: png, from the surface, the viewport only', shot && shot.params);
  ok(seen.claims === 1 && seen.settled.length === 1 && seen.settled[0] === true, 'the capture claimed its frame for the tab\'s watches (B-4de8) and settled it', seen);
  ok(seen.covers.length === 1 && seen.covers[0].ratio === 1 && JSON.stringify(seen.covers[0].boxes) === JSON.stringify([{ x: 10, y: 10, w: 30, h: 8 }]), 'the cover handed read 1\'s boxes (the password) and the capture\'s ratio', seen.covers);
  ok(m.includes('Target.detachFromTarget') && c.sockets[0].closed, 'the session let go, the socket closed', m);
  ok(t.busy() === false, 'the hold let go');
}

console.log('② the pinch (F1): scale 2, the visual viewport panned — the box lands where the picture shows it');
{
  // the layout viewport's box (35, 25, 10 × 5) under a visual viewport panned to (25, 15) at scale 2: the picture's (20, 20, 20 × 10) device px
  const rd = READ({ viewport: { w: 50, h: 30, scale: 2, x: 25, y: 15 }, fields: [{ kind: 'input', type: 'text', box: { x: 35, y: 25, w: 10, h: 5 }, open: false, invalid: false, focused: false }] });
  const c = chrome({ reads: [rd], scale: 2 });
  const { t } = taker(c, { cover: async (png, boxes, ratio) => PNG.coverPng(png, boxes, ratio) });
  const r = await t.take({ road: road() });
  const img = r.ok ? PNG.decode(r.png) : null;
  const px = (x, y) => (img ? [...img.pixels.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)] : null);
  ok(r.ok && r.ratio === 2, 'the ratio is the scale × the device ratio (F1: a pinch ×2 pictured the visual viewport at twice its CSS px)', r.ok ? r.ratio : r);
  ok(img && JSON.stringify(px(20, 20)) === JSON.stringify([...PNG.COVER_RGBA]) && JSON.stringify(px(39, 29)) === JSON.stringify([...PNG.COVER_RGBA]), 'the field\'s box is covered WHERE THE PICTURE SHOWS IT (device px 20..39 × 20..29)', { a: px(20, 20), b: px(39, 29) });
  ok(img && JSON.stringify(px(19, 20)) === JSON.stringify([10, 200, 30, 255]) && JSON.stringify(px(70, 50)) === JSON.stringify([10, 200, 30, 255]), 'beside it the page as painted — and nothing at the unpanned spot (70, 50), where a box read in the layout viewport would land', { beside: px(19, 20), unpanned: px(70, 50) });
}

console.log('③ the bracket: moved once ⇒ taken again; moved twice ⇒ NOT TAKEN (moved)');
{
  const off = READ({ fields: [{ kind: 'input', type: 'password', box: { x: 10, y: 40, w: 30, h: 8 }, open: false, invalid: false, focused: false }] });
  const c1 = chrome({ reads: [READ(), off, READ(), READ()] }); const a = taker(c1);
  const r1 = await a.t.take({ road: road() });
  ok(r1.ok && c1.methods().filter((x) => x === 'Page.captureScreenshot').length === 2, 'a page that moved between the reads once: the bracket again, the second picture taken', { r1, shots: c1.methods().filter((x) => x === 'Page.captureScreenshot').length });
  const c2 = chrome({ reads: [READ(), off, READ(), off] }); const b = taker(c2);
  const r2 = await b.t.take({ road: road() });
  ok(!r2.ok && r2.code === 'picture_unreadable' && r2.why === 'moved' && b.seen.covers.length === 0 && PT.ATTEMPTS === 2, 'moved twice: NOT TAKEN (moved) after the two attempts — nothing covered, nothing answered', r2);
}

console.log('④ NOT TAKEN before any capture; a read past its bound; a picture that misses the scale');
{
  const cases = [
    ['an open list', READ({ fields: [{ kind: 'select', type: null, box: { x: 0, y: 0, w: 50, h: 10 }, open: true, invalid: false, focused: true }] }), null, 'open_field'],
    ['a focused field marked invalid', READ({ fields: [{ kind: 'input', type: 'email', box: { x: 0, y: 0, w: 50, h: 10 }, open: false, invalid: true, focused: true }] }), null, 'invalid_focus'],
    ['a frame (C6 reads it)', READ({ frames: [{ x: 0, y: 0, w: 50, h: 50, src: 'http://other.test' }] }), null, 'frame'],
    ['a closed shadow root', READ(), { nodeName: '#document', children: [{ nodeName: 'DIV', shadowRoots: [{ shadowRootType: 'closed', children: [{ nodeName: 'INPUT' }] }] }] }, 'shadow'],
  ];
  for (const [label, rd, doc, why] of cases) {
    const c = chrome({ reads: [rd], ...(doc ? { doc } : {}) }); const { t, seen } = taker(c);
    const r = await t.take({ road: road() });
    ok(!r.ok && r.code === 'picture_unreadable' && r.why === why && !c.methods().includes('Page.captureScreenshot') && seen.covers.length === 0, `${label}: NOT TAKEN (${why}) — no capture made at all`, { r, methods: c.methods() });
  }
  const cs = chrome({ on: { 'Runtime.evaluate': (m, st) => { st.T += P.PICTURE_BOUNDS.readMs + 1; return { result: { type: 'object', value: READ() } }; } } });
  const s = taker(cs); const rs = await s.t.take({ road: road() });
  ok(!rs.ok && rs.why === 'slow' && s.seen.covers.length === 0, 'a read that passed its bound on the bracket\'s clock: NOT TAKEN (slow)', rs);
  const cr = chrome({ png: picture(100, 90) }); const rr = await taker(cr).t.take({ road: road() });
  ok(!rr.ok && rr.why === 'ratio', 'a picture 90 px high of a viewport 60 CSS px at scale 1: NOT TAKEN (ratio)', rr);
}

console.log('⑤ a takeover inside the bracket ⇒ browser_interrupted (the input state read AFTER the capture)');
{
  const c = chrome(); const { t, seen } = taker(c);
  let asked = null;
  const r = await t.take({ road: road(), interrupted: async () => { asked = c.methods().filter((x) => x === 'Page.captureScreenshot').length; return true; } });
  ok(!r.ok && r.code === 'browser_interrupted' && seen.covers.length === 0 && asked === 1, 'the person took the browser inside the bracket: browser_interrupted — asked AFTER the capture, nothing covered, no picture', { r, asked });
  const RED = MC.load('src/server/browser-picture-take.js', anchored(TSRC, "      if (gone) return no('browser_interrupted');\n", '', 'no post-capture read'), 'no-interrupt');
  const c2 = chrome(); const red = taker(c2, { Mod: RED });
  const r2 = await red.t.take({ road: road(), interrupted: async () => true });
  ok(r2.ok === true, 'RED (a copy without the read after the capture): the picture of a page the person was driving is handed over — ⑤ reads it', r2);
}

console.log('⑥ one picture at a time hub-wide');
{
  let release = null; const held = new Promise((r) => { release = r; });
  const c = chrome({ on: { 'Page.getLayoutMetrics': async () => { await held; return { cssVisualViewport: { scale: 1 } }; } } });
  const { t } = taker(c);
  const first = t.take({ road: road() });
  for (let i = 0; i < 20 && !c.methods().includes('Page.getLayoutMetrics'); i++) await settle();
  const second = await t.take({ road: road() });
  release();
  const r1 = await first; const third = await t.take({ road: road() });
  ok(second.ok === false && second.code === 'picture_busy' && c.sockets.length === 2, 'a second ask while one stands: picture_busy at once (no socket of its own)', { second, sockets: c.sockets.length });
  ok(r1.ok && third.ok, 'the first answers; after it the hold is let go (a third is taken)', { r1: r1.ok, third: third.ok });
  const RED = MC.load('src/server/browser-picture-take.js', anchored(TSRC, "    if (busy) return no('picture_busy');\n", '', 'no hold'), 'no-busy');
  let rel2 = null; const held2 = new Promise((r) => { rel2 = r; });
  const c2 = chrome({ on: { 'Page.getLayoutMetrics': async () => { await held2; return { cssVisualViewport: { scale: 1 } }; } } });
  const red = taker(c2, { Mod: RED });
  const f2 = red.t.take({ road: road() });
  for (let i = 0; i < 20 && !c2.methods().includes('Page.getLayoutMetrics'); i++) await settle();
  const s2p = red.t.take({ road: road() });
  for (let i = 0; i < 20 && c2.sockets.length < 2; i++) await settle();
  const twoOpen = c2.sockets.length;
  rel2(); await f2; await s2p;
  ok(twoOpen === 2, 'RED (a copy without the hold): a second capture runs beside the first — ⑥ reads it', { sockets: twoOpen });
}

console.log('⑦ the size before any decode; a road refusal answered as it is');
{
  const big = picture(4, 4); big.writeUInt32BE(3000, 16); big.writeUInt32BE(3000, 20);   // a header past 2048² px (its stream never read)
  const c = chrome({ png: big }); const { t, seen } = taker(c);
  const r = await t.take({ road: road() });
  ok(!r.ok && r.code === 'picture_too_large' && seen.covers.length === 0, 'a header of 3000 × 3000 px: picture_too_large before any decode, nothing covered', r);
  const c2 = chrome({ on: { 'Page.captureScreenshot': () => ({ tooLarge: true }) } }); const r2 = await taker(c2).t.take({ road: road() });
  ok(!r2.ok && r2.code === 'picture_too_large', 'a capture past the socket\'s payload bound: picture_too_large', r2);
  ok(c2.sockets[0].opts.maxPayload === PT.MAX_PAYLOAD && PT.MAX_PAYLOAD === Math.ceil(P.PICTURE_BOUNDS.maxPngBytes * 4 / 3) + 1048576, `the socket's bound is 12 MiB of PNG in base64 and its JSON (${PT.MAX_PAYLOAD} bytes)`, c2.sockets[0].opts);
  const c3 = chrome(); const r3 = await taker(c3).t.take({ road: async () => ({ ok: false, code: 'browser_no_cdp' }) });
  ok(!r3.ok && r3.code === 'browser_no_cdp' && c3.sockets.length === 0, 'a road refusal (no scoped url) is answered as it is — no socket opened', r3);
}

console.log('⑧ the keeper: the grant\'s url only, the current tab by its own session, the input state read after');
{
  const K = src('src/server/browser-keeper.js');
  const at = K.indexOf('  async function pictureForLease(');
  const fn = at >= 0 ? K.slice(at, K.indexOf('\n  }\n', at)) : '';
  ok(fn.includes('await leaseUrlFor(p, bk, raw)') && fn.includes("if (!url || url === raw) return { ok: false, code: 'browser_no_cdp' }") && !fn.includes('rawCdpOf'), 'pictureForLease hands the GRANT\'s url (leaseUrlFor) and refuses one equal to the browser\'s own; rawCdpOf (the whole tab set) is never read there', fn.slice(0, 200));
  ok(fn.includes('holderTabs(pid, bk).length') && fn.includes('await currentTabOf({ profileId: pid, browserKey: bk })'), 'the current tab by the lease\'s own session (currentTabOf), asked only once the lease has a tab of its own');
  ok(fn.includes("interruptionFor({ browserKey: bk, profileId: pid, since: t0, verb: 'screenshot' })") && fn.includes("inputStateFor(bk, pid).input === 'user'") && fn.includes('peerRoadOf(pid, bk)'), 'the scope road judged first (peerRoadOf); after the capture the interruption since the ask and the input state are read');
  ok(/\n {4}pictureForLease,/.test(K), 'the keeper exports pictureForLease (the door\'s road, C4)');
}

report();
