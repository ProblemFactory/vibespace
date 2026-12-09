#!/usr/bin/env node
import { anchored, deadUrl, scratchDir } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE CAPTURE ON THE HOLDER's SCOPED ROAD (row B-98ea unit 2d, C3, lane lg-vault-file, 主开发 r9191 (3), (6), (7)) —
// src/server/browser-picture-take.js and the keeper's pictureForLease. Fast, in-process: a stand-in CDP socket (the ws shape) answers
// as the lease's scoped url would, the bracket's clock is the suite's own (no wall clock is judged):
//   ① THE GREEN ROAD: one socket on the url the road hands; attach (flatten) to the holder's tab; ONE isolated world of its own; read,
//      the layout metrics, Page.captureScreenshot (png, fromSurface, captureBeyondViewport false), read; the frame claimed for the
//      watches (B-4de8) and settled; the cover handed read 1's boxes and the capture's ratio; the session let go, the socket closed.
//   ② THE PINCH (F1): a visual viewport at scale 2, panned — a field's box lands where the picture shows it (the real cover, pixels read).
//   ③ THE BRACKET: a page that moved between the reads is taken once more; moved twice ⇒ NOT TAKEN (moved), no picture covered.
//   ④ NOT TAKEN BEFORE ANY CAPTURE: an open list, a focused field marked invalid, a frame (C6 reads them), a closed shadow root — no
//      capture is made at all; a read past its bound (the suite's clock) ⇒ slow; a picture whose pixels miss the scale ⇒ ratio;
//      r9999: the layout metrics' scale against the READ's own (a pinch the two saw apart) ⇒ ratio, both scales said. RED: a taker
//      handing the metrics' own scale as the read's.
//   ⑤ A TAKEOVER INSIDE THE BRACKET (the input state read AFTER the capture) ⇒ browser_interrupted, nothing covered. RED: a copy
//      without that read hands the picture over.
//   ⑥ ONE AT A TIME HUB-WIDE: a second ask while one stands ⇒ picture_busy; the hold is let go after. RED: a copy without the hold.
//   ⑦ THE SIZE BEFORE ANY DECODE: a header past 2048² px ⇒ picture_too_large; a capture past the socket's payload bound ⇒
//      picture_too_large; the bound handed to the socket. A road refusal is answered as it is, no socket opened.
//   ⑨ (主开发 r9750, THE MUST) FRAMES OF EVERY KIND: the frame tree's children, a frame owner in the pierced document (an object, an
//      embed), the read's own element list — each NOT TAKEN (frame) before any capture; A FRAME THE BROWSER SAID CAME inside the bracket
//      (its frame or target event on the session — F3's scene: both reads «no frame») ⇒ taken again once, then NOT TAKEN; an event of
//      another session is not ours; no events to be had ⇒ read_failed. REDS: no frame tree count; no owners; no events.
//      C6 (主开发 r10078): an object or embed holding a picture is TAKEN; one with a frame id of its own (fact A) is not; an attached
//      frame target STANDING at the read (fact C — another site's document, in no frame tree) is not, nor one that came and stays; a
//      pierce that failed is never «no document». REDS: a taker without the standing targets; a taker without the top's frame id.
//   ⑩ (r9750 (a)) THE SECOND READ JUDGED: a list that opened, a field turned invalid, a field whose type changed, design mode — each by
//      its name (red: a copy that only compares the second read); the cover paints BOTH reads' boxes, padded by the slack.
//   ⑪ (r9750 (d)) THE HUB's ROAD: the socket's work in ONE worker (a local socket server as the stand-in Chrome): the picture, the frame
//      claim settled by message, the worker's heap bound; a silent Chrome ⇒ slow at the take's bound.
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
function chrome({ reads = [READ()], doc = { nodeName: '#document', children: [] }, scale = 1, png = picture(100, 60), on = {}, childFrames = [] } = {}) {
  const st = { calls: [], sockets: [], evals: 0, T: 0 };
  const base = {
    'Target.attachToTarget': () => ({ sessionId: 'S1' }),
    'Page.getFrameTree': () => ({ frameTree: { frame: { id: 'F1' }, childFrames } }),
    'Page.enable': () => ({}), 'Target.setAutoAttach': () => ({}),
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
        for (const e of (r && r.__events) || []) this.emit('message', Buffer.from(JSON.stringify(e)));   // the browser's own events, before the answer
        const { __events, ...res } = r || {};
        this.emit('message', Buffer.from(JSON.stringify(r && r.error ? { id: m.id, error: { message: r.error } } : { id: m.id, result: res })));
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
  ok(seen.covers.length === 1 && seen.covers[0].ratio === 1 && JSON.stringify(seen.covers[0].boxes) === JSON.stringify([{ x: 9, y: 9, w: 32, h: 10 }, { x: 9, y: 9, w: 32, h: 10 }]), 'the cover handed BOTH reads\' boxes (the password), each padded by the slack (r9750), and the capture\'s ratio', seen.covers);
  ok(m.includes('Target.detachFromTarget') && c.sockets[0].closed, 'the session let go, the socket closed', m);
  const pe = c.calls.find((x) => x.method === 'Page.enable'), aa = c.calls.find((x) => x.method === 'Target.setAutoAttach');
  ok(!!pe && pe.sessionId === 'S1' && !!aa && aa.sessionId === 'S1' && aa.params.autoAttach === true && aa.params.waitForDebuggerOnStart === false && aa.params.flatten === true && m.indexOf('Target.setAutoAttach') < m.indexOf('Runtime.evaluate'),
    'r9750: the browser\'s own frame and target events are asked on the tab\'s session BEFORE the bracket (the Page domain; frames auto-attached, never paused)', { pe, aa });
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
  ok(img && JSON.stringify(px(18, 18)) === JSON.stringify([...PNG.COVER_RGBA]) && JSON.stringify(px(17, 20)) === JSON.stringify([10, 200, 30, 255]) && JSON.stringify(px(42, 20)) === JSON.stringify([10, 200, 30, 255]) && JSON.stringify(px(70, 50)) === JSON.stringify([10, 200, 30, 255]), 'the slack\'s pad covered too (18, 18); beside it the page as painted — and nothing at the unpanned spot (70, 50), where a box read in the layout viewport would land', { pad: px(18, 18), beside: px(17, 20), unpanned: px(70, 50) });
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
  ok(!rr.ok && rr.why === 'ratio' && !!rr.detail && rr.detail.imageH === 90 && rr.detail.viewportH === 60 && rr.detail.dpr === 1 && rr.detail.scale === 1, 'a picture 90 px high of a viewport 60 CSS px at scale 1: NOT TAKEN (ratio) — its numbers said on the owning side (r9854)', rr);
  // 主开发 r9999: THE SCALE THAT PLACES THE COVER — the window holds the picture (100 × 60 at ratio 1), the metrics say scale 2, the read 1
  const apartRead = READ({ viewport: { w: 100, h: 60, scale: 1, x: 0, y: 0, iw: 100, ih: 60 } });
  const ca = chrome({ reads: [apartRead], scale: 2 }); const sa = taker(ca); const ra = await sa.t.take({ road: road() });
  ok(!ra.ok && ra.why === 'ratio' && !!ra.detail && ra.detail.scale === 2 && ra.detail.readScale === 1 && sa.seen.covers.length === 0, 'the layout metrics\' scale (2) is not the read\'s own (1): NOT TAKEN (ratio), both scales said on the owning side — never mapped', ra);
  const SAMESCALE = MC.load('src/server/browser-picture-take.js', anchored(TSRC, 'readScale: av.scale, dpr: a.read.dpr', 'readScale: vv.scale, dpr: a.read.dpr', 'the metrics as the read'), 'metrics-as-read');
  const ca2 = chrome({ reads: [apartRead], scale: 2 }); const ra2 = await taker(ca2, { Mod: SAMESCALE }).t.take({ road: road() });
  ok(ra2.ok === true, 'RED (a taker handing the metrics\' own scale as the read\'s): the two scales never disagree and the boxes are mapped at scale 2 — ④ reads it', { ok: ra2.ok, why: ra2.why });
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

console.log('⑨ r9750 THE MUST: frames of every kind; a frame the browser said came inside the bracket');
{
  const none = (r, seen, c) => !r.ok && r.code === 'picture_unreadable' && r.why === 'frame' && seen.covers.length === 0 && !c.methods().includes('Page.captureScreenshot');
  const cT = chrome({ childFrames: [{ frame: { id: 'C1', parentId: 'F1' } }] }); const tT = taker(cT); const rT = await tT.t.take({ road: road() });
  ok(none(rT, tT.seen, cT), 'the frame tree holds a child (a frame the read\'s elements did not name): NOT TAKEN (frame), no capture made', rT);
  for (const [label, kid] of [['an EMBED with a frame id of its own (C6 fact A)', { nodeName: 'EMBED', frameId: 'C2' }], ['an OBJECT holding a document', { nodeName: 'OBJECT', contentDocument: { nodeName: '#document', children: [{ nodeName: 'INPUT' }] } }], ['an element holding a document', { nodeName: 'X-VIEWER', contentDocument: { nodeName: '#document', children: [] } }]]) {
    const c = chrome({ doc: { nodeName: '#document', children: [kid] } }); const t = taker(c); const r = await t.t.take({ road: road() });
    ok(none(r, t.seen, c), `${label}: NOT TAKEN (frame) by the browser's own word, no capture made`, r);
  }
  const cE = chrome({ reads: [READ({ frames: [{ x: 0, y: 0, w: 300, h: 200, src: 'http://x.test' }] })] }); const tE = taker(cE); const rE = await tE.t.take({ road: road() });
  ok(none(rE, tE.seen, cE), 'a frame the read names (an iframe, a frame, a fenced frame, a portal, an object whose own window is set): NOT TAKEN (frame)', rE);
  // F3's scene as a stand-in: both reads «no frame», the browser says a frame came between them (its event on our session)
  const came = (n) => { let k = 0; return { 'Page.captureScreenshot': () => ({ data: picture(100, 60).toString('base64'), __events: k++ < n ? [{ method: 'Page.frameAttached', params: { frameId: 'C9', parentFrameId: 'F1' }, sessionId: 'S1' }] : [] }) }; };
  const cA = chrome({ on: came(9) }); const tA = taker(cA); const rA = await tA.t.take({ road: road() });
  ok(!rA.ok && rA.why === 'frame' && cA.methods().filter((x) => x === 'Page.captureScreenshot').length === PT.ATTEMPTS && tA.seen.covers.length === 0, 'F3\'s scene — both reads «no frame», the browser\'s event says one came between them: taken again ONCE, then NOT TAKEN (frame)', rA);
  const cB = chrome({ on: came(1) }); const rB = await taker(cB).t.take({ road: road() });
  ok(rB.ok && cB.methods().filter((x) => x === 'Page.captureScreenshot').length === 2, 'the event in the first bracket only: the picture taken again, the second taken', { ok: rB.ok });
  let k2 = 0; const cO = chrome({ on: { 'Page.captureScreenshot': () => ({ data: picture(100, 60).toString('base64'), __events: k2++ < 1 ? [{ method: 'Target.attachedToTarget', params: { sessionId: 'S7', targetInfo: { type: 'iframe', targetId: 'T7' } }, sessionId: 'S1' }] : [] }) } }); const rO = await taker(cO).t.take({ road: road() });
  ok(!rO.ok && rO.why === 'frame' && cO.methods().filter((x) => x === 'Page.captureScreenshot').length === 1, 'a frame of another site that CAME inside the bracket (its target event) and STAYS: taken again, and at the retake its target stands — NOT TAKEN (frame, C6 fact C)', { ok: rO.ok, why: rO.why });
  const cX = chrome({ on: { 'Page.captureScreenshot': () => ({ data: picture(100, 60).toString('base64'), __events: [{ method: 'Page.frameAttached', params: { frameId: 'Z', parentFrameId: 'Q' }, sessionId: 'S-OTHER' }] }) } }); const rX = await taker(cX).t.take({ road: road() });
  ok(rX.ok && cX.methods().filter((x) => x === 'Page.captureScreenshot').length === 1, 'an event of another session is not this tab\'s: the picture stands', { ok: rX.ok });
  // r9834 — ITS OPPOSITE: a page with no frame is never refused as one — the real shape (the document's root carries its own frame's
  // id) taken; a page's WORKER attached and let go inside the bracket is no frame's event
  // r9891: a scroll bar inside the window — the visual viewport 45 high, the window 60, the picture 60: taken
  const cS = chrome({ reads: [READ({ viewport: { w: 100, h: 45, scale: 1, x: 0, y: 0, iw: 100, ih: 60 } })] }); const rS = await taker(cS).t.take({ road: road() });
  ok(rS.ok === true && rS.ratio === 1, 'r9891: a page with a scroll bar inside its window (the visual viewport 45 high, the window and the picture 60) is taken', rS.ok ? null : rS);
  const cR = chrome({ doc: { nodeName: '#document', frameId: 'F1', children: [{ nodeName: 'HTML', frameId: 'F1', children: [{ nodeName: 'BODY', children: [{ nodeName: 'INPUT' }] }] }] } }); const rR = await taker(cR).t.take({ road: road() });
  ok(rR.ok === true, 'r9834: the real shape — the document and its root carrying the page\'s OWN frame id — is no frame: the picture taken', rR.ok ? null : rR);
  const cW = chrome({ on: { 'Page.captureScreenshot': () => ({ data: picture(100, 60).toString('base64'), __events: [{ method: 'Target.attachedToTarget', params: { sessionId: 'SW', targetInfo: { type: 'worker', targetId: 'W1' } }, sessionId: 'S1' }, { method: 'Target.detachedFromTarget', params: { sessionId: 'SW' }, sessionId: 'S1' }] }) } }); const rW = await taker(cW).t.take({ road: road() });
  ok(rW.ok === true && cW.methods().filter((x) => x === 'Page.captureScreenshot').length === 1, 'a page\'s worker attached and let go inside the bracket is no frame: the picture stands (r9834)', { ok: rW.ok });
  const cN = chrome({ on: { 'Target.setAutoAttach': () => ({ error: 'not allowed' }) } }); const tN = taker(cN); const rN = await tN.t.take({ road: road() });
  ok(!rN.ok && rN.why === 'read_failed' && !cN.methods().includes('Page.captureScreenshot'), 'no events to be had (the auto-attach refused): no frame can be witnessed — NOT TAKEN, nothing captured', rN);
  // 主开发 r10078 (C6): THE BROWSER's FACTS, NEVER A NAME — a picture's object and embed taken; another site's document standing as an
  // attached target (in no frame tree, no element the read names) refused; a worker attached at the setup is no frame; a failed pierce
  const PIC_DOC = { nodeName: '#document', frameId: 'F1', children: [{ nodeName: 'HTML', frameId: 'F1', children: [{ nodeName: 'BODY', children: [{ nodeName: 'OBJECT' }, { nodeName: 'EMBED' }] }] }] };
  const cP = chrome({ doc: PIC_DOC }); const rP = await taker(cP).t.take({ road: road() });
  ok(rP.ok === true, 'C6: a page whose object and embed hold a picture (no frame id, no child frame, no target, no window of their own) — TAKEN', rP.ok ? null : rP);
  const atSetup = (type) => ({ 'Target.setAutoAttach': () => ({ __events: [{ method: 'Target.attachedToTarget', params: { sessionId: 'SC', targetInfo: { type, targetId: 'TC' } }, sessionId: 'S1' }] }) });
  const cC = chrome({ on: atSetup('iframe') }); const tC = taker(cC); const rC = await tC.t.take({ road: road() });
  const cCw = chrome({ on: atSetup('service_worker') }); const rCw = await taker(cCw).t.take({ road: road() });
  ok(none(rC, tC.seen, cC) && rCw.ok === true, 'C6 fact C: a frame target attached at the setup and STANDING (another site\'s document: in no frame tree, no element named) — NOT TAKEN (frame), no capture; a worker attached at the setup is no frame — taken', { rC, worker: rCw.ok });
  const cF = chrome({ on: { 'DOM.getDocument': () => ({ error: 'the document went' }) } }); const tF = taker(cF); const rF = await tF.t.take({ road: road() });
  ok(!rF.ok && rF.why === 'read_failed' && !cF.methods().includes('Page.captureScreenshot'), 'C6: a pierce that failed is never «no document» — NOT TAKEN (read_failed), nothing captured', rF);
  const red = (at, to, tag) => MC.load('src/server/browser-picture-take.js', anchored(TSRC, at, to, tag), tag);
  const R1 = red("  const kids = Array.isArray(ft.result.frameTree.childFrames) ? ft.result.frameTree.childFrames.length : 0;\n", "  const kids = 0;\n", 'no-tree-count');
  const R2 = red("  return { ok: true, read: { ...value, childFrames: kids, closed: pf.closed, owners: pf.owners }, ms: clock() - t0 };\n", "  return { ok: true, read: { ...value, childFrames: kids, closed: pf.closed, owners: 0 }, ms: clock() - t0 };\n", 'no-owners');
  const R3 = red("  if (events.length > mark) return { ...unreadable('frame'), again: true };   // the browser's own word: a frame came, went or navigated\n", '', 'no-events');
  const r1 = await taker(chrome({ childFrames: [{ frame: { id: 'C1' } }] }), { Mod: R1 }).t.take({ road: road() });
  const r2 = await taker(chrome({ doc: { nodeName: '#document', children: [{ nodeName: 'EMBED', frameId: 'C2' }] } }), { Mod: R2 }).t.take({ road: road() });
  const r3 = await taker(chrome({ on: came(9) }), { Mod: R3 }).t.take({ road: road() });
  ok(r1.ok === true && r2.ok === true && r3.ok === true, 'REDS (a copy without the frame tree\'s count; without the owners; without the browser\'s events): each pictures a page whose frame holds what the cover cannot reach — ⑨ reads them', { r1: r1.ok, r2: r2.ok, r3: r3.ok });
  const R4 = red('  a.read.targets = standing();   // C6 fact C (r10078): the frame targets attached and standing — another site\'s document is in no frame tree\n', '', 'no-standing-targets');
  const R5 = red('  const pf = P.pierceFacts(doc.result.root, { top: ft.result.frameTree.frame ? ft.result.frameTree.frame.id : null });', '  const pf = P.pierceFacts(doc.result.root, { top: \'C2\' });', 'a wrong top');
  const r4 = await taker(chrome({ on: atSetup('iframe') }), { Mod: R4 }).t.take({ road: road() });
  const r5 = await taker(chrome({ doc: { nodeName: '#document', children: [{ nodeName: 'EMBED', frameId: 'C2' }] } }), { Mod: R5 }).t.take({ road: road() });
  ok(r4.ok === true && r5.ok === true, 'REDS (C6: a taker without the standing frame targets pictures another site\'s document; a taker judging fact A against another frame\'s id than the top\'s takes an embed holding a document) — ⑨ reads them', { r4: r4.ok, r5: r5.ok });
}

console.log('⑩ r9750 (a): the second read JUDGED, not only compared');
{
  const second = [
    ['a list that opened', READ({ fields: [{ kind: 'select', type: null, box: { x: 10, y: 10, w: 30, h: 8 }, open: true, invalid: false, focused: false }] }), 'open_field', [{ kind: 'select', type: null, box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: false }]],
    ['a focused field turned invalid', READ({ focus: 'f0', fields: [{ kind: 'input', type: 'email', box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: true, focused: true }] }), 'invalid_focus', [{ kind: 'input', type: 'email', box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: true }]],
    ['a field whose type changed in the same box', READ({ fields: [{ kind: 'input', type: 'text', box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: false }] }), 'field_changed', [{ kind: 'input', type: 'checkbox', box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: false }]],
    ['a page turned editable', READ({ designMode: true }), 'design_mode', null],
  ];
  for (const [label, b, why, aFields] of second) {
    const a = aFields ? READ({ focus: b.focus, fields: aFields }) : READ();
    const c = chrome({ reads: [a, b] }); const t = taker(c); const r = await t.t.take({ road: road() });
    ok(!r.ok && r.why === why && t.seen.covers.length === 0, `${label} between the first read and the capture: NOT TAKEN (${why})`, r);
  }
  const RED = MC.load('src/server/browser-picture-take.js', anchored(TSRC, "  const vb = P.readVerdict(b.read);   // r9750 (a): THE SECOND READ JUDGED — a list that opened, a field turned invalid, a frame, design mode\n  if (!vb.ok) return unreadable(vb.why);\n", "  const vb = { ok: true, cover: [] };\n", 'no-second-judge'), 'no-second-judge');
  const rr = await taker(chrome({ reads: [READ({ fields: [{ kind: 'select', type: null, box: { x: 10, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: false }] }), second[0][1]] }), { Mod: RED }).t.take({ road: road() });
  ok(rr.ok === true, 'RED (a copy that only compares the second read): a list that opened inside the bracket is pictured — ⑩ reads it', { ok: rr.ok });
  const moved1 = READ({ fields: [{ kind: 'input', type: 'password', box: { x: 11, y: 10, w: 30, h: 8 }, open: false, invalid: false, focused: false }] });
  const cU = chrome({ reads: [READ(), moved1] }); const tU = taker(cU); const rU = await tU.t.take({ road: road() });
  ok(rU.ok && JSON.stringify(tU.seen.covers[0].boxes) === JSON.stringify([{ x: 9, y: 9, w: 32, h: 10 }, { x: 10, y: 9, w: 32, h: 10 }]), 'a box that moved within the slack: BOTH reads\' boxes painted, each padded — an edge of glyphs never left showing', tU.seen.covers);
}

console.log('⑪ r9750 (d): the hub\'s road — the socket\'s work in ONE worker');
await (async () => {
  const { WebSocketServer } = require('ws');
  const png = picture(100, 60);
  const answers = { 'Target.attachToTarget': { sessionId: 'S1' }, 'Page.enable': {}, 'Target.setAutoAttach': {}, 'Page.getFrameTree': { frameTree: { frame: { id: 'F1' } } }, 'Page.createIsolatedWorld': { executionContextId: 7 },
    'Runtime.evaluate': { result: { type: 'object', value: READ() } }, 'DOM.getDocument': { root: { nodeName: '#document', children: [] } }, 'Page.getLayoutMetrics': { cssVisualViewport: { scale: 1 } }, 'Page.captureScreenshot': { data: png.toString('base64') }, 'Target.detachFromTarget': {} };
  const serve = (silent) => new Promise((res) => { const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 }, () => res(wss)); wss.on('connection', (sock) => sock.on('message', (d) => { if (silent) return; const m = JSON.parse(String(d)); sock.send(JSON.stringify({ id: m.id, result: answers[m.method] || {} })); })); });
  const wss = await serve(false);
  const claims = [];
  try {
    const t = PT.createTaker({ log: { warn() {}, log() {} }, noteCapture: (tid) => { claims.push(['claim', tid]); return (okd) => claims.push(['settled', okd]); }, cover: async (p, boxes, ratio) => ({ ok: true, png: p, painted: boxes.length, width: 100, height: 60, ratio }) });
    const r = await t.take({ road: async () => ({ ok: true, url: `ws://127.0.0.1:${wss.address().port}/devtools/browser/x`, targetId: TAB }) });
    ok(r.ok === true && Buffer.isBuffer(r.png) && r.png.equals(png) && r.painted === 2, 'THE HUB\'s ROAD: the socket, the reads and the capture in ONE worker — the picture\'s bytes back (transferred), the cover on the hub\'s side', { ok: r.ok, painted: r.painted });
    ok(JSON.stringify(claims) === JSON.stringify([['claim', TAB], ['settled', true]]), 'the frame claim for the tab\'s live watches made and settled from the worker, by message (the watches live on the hub)', claims);
  } finally { await new Promise((res) => wss.close(() => res())); }
  const quiet = await serve(true);
  try {
    const t2 = PT.createTaker({ log: { warn() {}, log() {} }, takeMs: 1500, noteCapture: () => () => {}, cover: async () => ({ ok: false }) });
    const r2 = await t2.take({ road: async () => ({ ok: true, url: `ws://127.0.0.1:${quiet.address().port}/devtools/browser/x`, targetId: TAB }) });
    ok(!r2.ok && r2.code === 'picture_unreadable' && ['slow', 'read_failed'].includes(r2.why) && t2.busy() === false, 'a Chrome that never answers: the worker is ended at the take\'s bound — NOT TAKEN, the hold let go', r2);
  } finally { for (const c of quiet.clients) { try { c.terminate(); } catch { /* */ } } await new Promise((res) => quiet.close(() => res())); }
  ok(TSRC.includes('resourceLimits: { maxOldGenerationSizeMb: P.PICTURE_BOUNDS.workerHeapMb.take }') && src('src/server/browser-picture-cover.js').includes('resourceLimits: { maxOldGenerationSizeMb: P.PICTURE_BOUNDS.workerHeapMb.cover }') && P.PICTURE_BOUNDS.workerHeapMb.take > 0 && P.PICTURE_BOUNDS.workerHeapMb.cover > 0,
    `the two workers' heap bound in ONE place (PICTURE_BOUNDS.workerHeapMb: take ${P.PICTURE_BOUNDS.workerHeapMb.take} MB, cover ${P.PICTURE_BOUNDS.workerHeapMb.cover} MB) — r9750 (f)`);
})().catch((e) => ok(false, '⑪ threw', e && (e.stack || e.message)));

console.log('⑧ the keeper: the grant\'s url only, the current tab by its own session, the input state read after');
{
  const K = src('src/server/browser-keeper.js');
  const at = K.indexOf('  async function pictureForLease(');
  const fn = at >= 0 ? K.slice(at, K.indexOf('\n  }\n', at)) : '';
  ok(fn.includes('await leaseUrlFor(p, bk, raw)') && fn.includes("if (!url || url === raw) return { ok: false, code: raw ? 'scope_unavailable' : 'browser_no_cdp' }") && !fn.includes('rawCdpOf'), 'pictureForLease hands the GRANT\'s url (leaseUrlFor) and refuses one equal to the browser\'s own by the keeper\'s own name (scope_unavailable, r9750 (f)); rawCdpOf (the whole tab set) is never read there', fn.slice(0, 200));
  ok(fn.includes('holderTabs(pid, bk).length') && fn.includes('await currentTabOf({ profileId: pid, browserKey: bk })'), 'the current tab by the lease\'s own session (currentTabOf), asked only once the lease has a tab of its own');
  ok(fn.includes("interruptionFor({ browserKey: bk, profileId: pid, since: t0, verb: 'screenshot' })") && fn.includes("inputStateFor(bk, pid).input === 'user'") && fn.includes('peerRoadOf(pid, bk)'), 'the scope road judged first (peerRoadOf); after the capture the interruption since the ask and the input state are read');
  ok(/\n {4}pictureForLease,/.test(K), 'the keeper exports pictureForLease (the door\'s road, C4)');
}

console.log('⑫ unit 2e (主开发 r10255, r10301 (2), r10432): ONE PART on the taker\'s OWN session — found by the fill\'s lookup and read back before the bracket, its box in BOTH reads, the page\'s law first, cover then crop');
{
  const SPEC = { ref: '@e1', role: 'button', name: 'Go', nth: 0 };
  const quad = (b) => [b.x, b.y, b.x + b.w, b.y, b.x + b.w, b.y + b.h, b.x, b.y + b.h];
  /** a stand-in that answers the part's road: the lookup's root (its own world's evaluate), the query, the read-back, the box per read */
  const partChrome = ({ boxes = [{ x: 60, y: 20, w: 30, h: 10 }], found = [{ backendDOMNodeId: 42, role: { value: 'button' }, name: { value: 'Go' } }], back = { role: 'button', name: 'Go' }, reads, childFrames } = {}) => {
    let bm = 0;
    return chrome({ ...(reads ? { reads } : {}), ...(childFrames ? { childFrames } : {}), on: {
      'Runtime.evaluate': (m, st) => (m.params && m.params.objectGroup === '__vs_login_ax__' ? { result: { type: 'object', objectId: 'root-1' } } : { result: { type: 'object', value: (reads || [READ()])[Math.min(st.evals++, (reads || [READ()]).length - 1)] } }),
      'DOM.enable': () => ({}), 'Runtime.releaseObjectGroup': () => ({}),
      'Accessibility.queryAXTree': () => ({ nodes: found }),
      'Accessibility.getPartialAXTree': (m) => ({ nodes: back ? [{ backendDOMNodeId: m.params.backendNodeId, role: { value: back.role }, name: { value: back.name } }] : [] }),
      'DOM.getBoxModel': () => { const b = boxes[Math.min(bm++, boxes.length - 1)]; return b ? { model: { border: quad(b) } } : { error: 'Could not compute box model.' }; },
    } });
  };
  const partRoad = (spec = SPEC) => road({ part: { spec } });
  const sess = (c, method) => c.calls.filter((x) => x.method === method && x.sessionId === 'S1').length;
  // the green road: taken, the crop handed to the cover, one socket, the lookup and the read-back on the taker's own session
  const c1 = partChrome(); const g = taker(c1); const r1 = await g.t.take({ road: partRoad() });
  const cov = g.seen.covers[0] || {};
  ok(r1.ok === true && c1.sockets.length === 1 && sess(c1, 'Accessibility.queryAXTree') >= 1 && sess(c1, 'Accessibility.getPartialAXTree') === 1 && sess(c1, 'DOM.getBoxModel') === 2 && sess(c1, 'Page.captureScreenshot') === 1,
    'a part apart from every field: TAKEN — ONE socket (the taker\'s), the fill\'s lookup and its read-back on that session before the bracket, the box read in both reads, one capture', { ok: r1.ok, sockets: c1.sockets.length, methods: c1.methods() });
  const covers = [];
  const cc = partChrome(); const tc = PT.createTaker({ WebSocketImpl: cc.WS, clock: () => cc.T, log: { warn() {}, log() {} }, noteCapture: () => () => {}, cover: async (png, boxes, ratio, o) => { covers.push({ boxes, ratio, o }); return { ok: true, png, painted: 1, width: 30, height: 10 }; } });
  const rc = await tc.take({ road: partRoad() });
  ok(rc.ok && covers.length === 1 && JSON.stringify(covers[0].o) === JSON.stringify({ crop: { x: 60, y: 20, w: 30, h: 10 } }) && covers[0].boxes.length === 2,
    'the cover is handed every field\'s box of both reads (the whole picture\'s, padded) AND the crop: cover first, then the crop, in its worker', covers[0] && covers[0].o);
  // each refusal, by its own code — and NOTHING captured when the part is refused on the first read
  const bad = [];
  for (const [label, o, spec, want, captures] of [
    ['the part IS the password field', { boxes: [{ x: 10, y: 10, w: 30, h: 8 }] }, SPEC, 'picture_part_field', 0],
    ['the part lies inside the password field', { boxes: [{ x: 12, y: 11, w: 10, h: 5 }] }, SPEC, 'picture_part_field', 0],
    ['the part is below the window', { boxes: [{ x: 20, y: 3000, w: 10, h: 10 }] }, SPEC, 'picture_part_outside', 0],
    ['the part draws no box', { boxes: [null] }, SPEC, 'picture_part_outside', 0],
    ['the part has no name', {}, { ...SPEC, name: '' }, 'picture_part_unconfirmed', 0],
    ['the part is of the generic role', {}, { ...SPEC, role: 'generic' }, 'picture_part_unconfirmed', 0],
    ['the part reads back as another part', { back: { role: 'button', name: 'Other' } }, SPEC, 'picture_part_unconfirmed', 0],
    ['the part is not on the page', { found: [] }, SPEC, 'picture_part_not_found', 0],
    ['the part moved between the reads (each bracket)', { boxes: [{ x: 60, y: 20, w: 30, h: 10 }, { x: 64, y: 20, w: 30, h: 10 }, { x: 60, y: 20, w: 30, h: 10 }, { x: 64, y: 20, w: 30, h: 10 }] }, SPEC, 'picture_unreadable', 2],
  ]) {
    const c = partChrome(o); const { t, seen } = taker(c); const r = await t.take({ road: partRoad(spec) });
    const shots = sess(c, 'Page.captureScreenshot');
    if (r.ok || r.code !== want || shots !== captures || seen.covers.length !== 0) bad.push([label, r.code, r.why, shots]);
    if (label.startsWith('the part has no name') && c.calls.some((x) => x.method === 'Accessibility.queryAXTree')) bad.push([label, 'a query was asked']);
  }
  ok(bad.length === 0, 'each part refused by its own code — a field or inside one, outside the window, no box, no name, the generic role, read back as another, not on the page (nothing captured, nothing covered); moved in both brackets: NOT TAKEN (moved) after once more', bad);
  const half = partChrome({ boxes: [{ x: 80, y: 50, w: 40, h: 20 }] }); const hc = [];
  const th = PT.createTaker({ WebSocketImpl: half.WS, clock: () => half.T, log: { warn() {}, log() {} }, noteCapture: () => () => {}, cover: async (png, boxes, ratio, o) => { hc.push(o); return { ok: true, png, painted: 0, width: 20, height: 10 }; } });
  const rh = await th.take({ road: partRoad() });
  ok(rh.ok && JSON.stringify(hc[0]) === JSON.stringify({ crop: { x: 80, y: 50, w: 20, h: 10 } }), 'a part half in the window: cropped to what shows (the read\'s own window, 100 × 60)', hc[0]);
  // THE PAGE's LAW FIRST: a page with a child frame is refused whole (frame) — never a part code
  const fr = partChrome({ childFrames: [{ frame: { id: 'F2' } }] }); const tf = taker(fr); const rf = await tf.t.take({ road: partRoad() });
  ok(!rf.ok && rf.code === 'picture_unreadable' && rf.why === 'frame' && sess(fr, 'Page.captureScreenshot') === 0, 'the page\'s whole law before the part: a page holding a frame is NOT TAKEN (frame), as 2d refuses it', rf);
  // RED: a copy of the taker without the read-back — the part that reads back as another part is pictured
  const NOBACK = MC.load('src/server/browser-picture-take.js', anchored(TSRC, "      const rb = await LF.readBackRef(send, rr.entry.backendNodeId, part.spec);\n      if (!rb.ok) return no('picture_part_unconfirmed', rb.why);\n", '', 'no read-back'), 'u2e-no-read-back');
  const cr = partChrome({ back: { role: 'button', name: 'Other' } }); const tr = taker(cr, { Mod: NOBACK }); const rr = await tr.t.take({ road: partRoad() });
  ok(rr.ok === true, 'RED (a taker copy with no read-back): the part that reads back as another part is pictured — the leg above reads it', { ok: rr.ok, code: rr.code });
}

console.log('⑬ unit 2e\'s follow (主开发 r10646 R3, R4): a part under a pinch refused by name on the taker\'s road; the worker\'s message CARRIES the part and its crop; a part asked never comes back as the whole picture');
{
  const SPEC = { ref: '@e1', role: 'button', name: 'Go', nth: 0 };
  const quad = (b) => [b.x, b.y, b.x + b.w, b.y, b.x + b.w, b.y + b.h, b.x, b.y + b.h];
  // R3: a read whose visual viewport is panned (an offset of its own): the part refused (zoomed), nothing captured
  const panned = READ(); panned.viewport = { ...panned.viewport, x: 12 };
  const cz = chrome({ reads: [panned], on: {
    'Runtime.evaluate': (m, st) => (m.params && m.params.objectGroup === '__vs_login_ax__' ? { result: { type: 'object', objectId: 'root-1' } } : { result: { type: 'object', value: panned } }),
    'DOM.enable': () => ({}), 'Runtime.releaseObjectGroup': () => ({}),
    'Accessibility.queryAXTree': () => ({ nodes: [{ backendDOMNodeId: 42, role: { value: 'button' }, name: { value: 'Go' } }] }),
    'Accessibility.getPartialAXTree': (m) => ({ nodes: [{ backendDOMNodeId: m.params.backendNodeId, role: { value: 'button' }, name: { value: 'Go' } }] }),
    'DOM.getBoxModel': () => ({ model: { border: quad({ x: 70, y: 20, w: 20, h: 10 }) } }),
  } });
  const tz = taker(cz); const rz = await tz.t.take({ road: road({ part: { spec: SPEC } }) });
  ok(!rz.ok && rz.code === 'picture_part_zoomed' && cz.calls.filter((x) => x.method === 'Page.captureScreenshot').length === 0 && tz.seen.covers.length === 0, 'a part where the visual viewport has an offset of its own (a pinch): NOT TAKEN, by its own name (picture_part_zoomed) — nothing captured, nothing covered', rz);
  // R4: THE WORKER's MESSAGE — a stand-in worker file that answers what it was handed: the part crossed ⇒ a crop back
  const WD = scratchDir('picture-take-u2e');
  const echo = path.join(WD, 'echo-take-worker.js'), drop = path.join(WD, 'drop-take-worker.js');
  const body = (keep) => `const { parentPort } = require('worker_threads'); parentPort.on('message', (msg) => { if (!msg || msg.type !== 'take') return; parentPort.postMessage({ type: 'done', seq: msg.seq, result: { ok: true, ratio: 1, cover: [], ${keep ? "...(msg.part && msg.part.spec ? { crop: { x: 1, y: 1, w: 2, h: 2 }, saw: msg.part.spec.ref } : {})" : ''} }, png: [] }); });`;
  fs.writeFileSync(echo, body(true)); fs.writeFileSync(drop, body(false));
  const viaWorker = async (file, Mod = PT) => { const covers = []; const t = Mod.createTaker({ log: { warn() {}, log() {} }, noteCapture: () => () => {}, workerFile: file, cover: async (png, boxes, ratio, o) => { covers.push(o); return { ok: true, png: Buffer.from([1]), painted: 0, width: 2, height: 2 }; } }); const r = await t.take({ road: road({ part: { spec: SPEC } }) }); return { r, covers }; };
  const e1 = await viaWorker(echo);
  ok(e1.r.ok === true && e1.covers.length === 1 && JSON.stringify(e1.covers[0]) === JSON.stringify({ crop: { x: 1, y: 1, w: 2, h: 2 } }), 'the hub\'s road: the part crosses to the take\'s worker by its message and the crop comes back to the cover — cover first, then the crop', e1.covers);
  const d1 = await viaWorker(drop);
  ok(!d1.r.ok && d1.r.code === 'picture_unreadable' && d1.covers.length === 0, 'a part asked whose answer carries no crop: NOT TAKEN — never the whole picture handed back as if it were the part', d1.r);
  const NOGUARD = MC.load('src/server/browser-picture-take.js', anchored(TSRC, "      if (part && !r.crop) return unreadable('read_failed');   // r10646 R4: a part asked never comes back as the whole picture unsaid\n", '', 'no part guard'), 'u2e-no-part-guard');
  const g1 = await viaWorker(drop, NOGUARD);
  ok(g1.r.ok === true && g1.covers.length === 1 && JSON.stringify(g1.covers[0]) === '{}', 'RED (a taker without the guard): a part ask comes back as the WHOLE picture, unsaid — the leg above reads it', { ok: g1.r.ok, cover: g1.covers[0] });
  const WK = src('src/server/browser-picture-take-worker.js');
  ok(WK.includes('...(msg.part ? { part: msg.part } : {})') && WK.includes('...(r.crop ? { crop: r.crop } : {})') && TSRC.includes("w.postMessage({ type: 'take', seq: 1, url, targetId, ...(part ? { part } : {}) });"), 'the real worker file hands the message\'s part to the bracket and its crop back; the hub posts the part (the lines this leg\'s stand-in stands for)');
  fs.rmSync(WD, { recursive: true, force: true });
}

report();
