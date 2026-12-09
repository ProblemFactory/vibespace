#!/usr/bin/env node
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE VIEWPORT PICTURE's PURE HALF (row B-98ea unit 2d, C1, lane lg-vault-file, 主开发 r9077 / r9191; the measures F1–F3) —
// src/browser-peer-picture.js. Fast, in-process:
//   ① THE FIELD TABLE's census: every input type of the HTML standard is a row (cover, or shown with its reason); a type the table
//      does not name answers FIELD_UNKNOWN and REFUSES the picture (never shown). RED: a copy of the table missing «password».
//   ② THE RATIO (F1): dpr × the visual viewport's scale against the image's height over the viewport's, ±0.5 % — the base and the
//      pinch the measure read pass; a picture 1 % off, or a number not read, is NOT TAKEN (ratio). r9999: the scale that places the
//      cover (the layout metrics') against the read's own — two scales seen apart NOT TAKEN (ratio). RED: a copy without that check.
//   ③ THE SIZE before any decode (2048² px, 12 MiB of PNG) and as it leaves (4 MiB after the cover) — picture_too_large past each.
//   ④ ONE READ: a field to cover gives its box; an open list or picker (F2: `:open`), a focused field the page marks invalid (F2/F2b:
//      its bubble paints inside the picture and no read sees it), a document in design mode, an unnamed field — each NOT TAKEN by name.
//      RED: a copy that lets a focused invalid field through.
//   ⑤ THE BRACKET: the two reads around the capture agree (viewport, scale, ratio, focus, every box within 1 px, the frames) within
//      their bounds (5 s whole, 800 ms a read) — else moved / slow.
//   ⑥ the ONE read's source reads what the verdicts judge; ⑦ the three codes have the asking side's own words, in zh and ja.
//   ⑧ C3: a box lands in the CAPTURE's space (the visual viewport's offset taken off — F1's pinch); a closed shadow root (the owning
//      side's pierce counts it) and a frame (C6 reads them) are NOT TAKEN; a pan between the reads is moved. RED: a copy that keeps
//      the layout viewport's box.
//   ⑨ (主开发 r9750) FRAMES OF EVERY KIND by the browser's own word (pierceFacts: frame owners and closed roots; the frame tree's
//      children), the second read's field kind/type compared; THE READ RUN by a fast runner over a stand-in document — every field kind,
//      an open shadow root's field, the focus followed into it, an object whose own window is set counted a frame (C6 fact D) and one
//      without it not. RED: a copy whose selector lost «textarea»; a copy whose read never asks an object's window.
//      C6 (主开发 r10078): an object or embed is a document only by the browser's facts — A, a frame id of its OWN in the pierce (never
//      the top's; the top's not read ⇒ any counts); a picture (no fact) is no owner. REDS: a copy counting OBJECT and EMBED by name
//      refuses a picture page; a copy without fact A takes another site's embed (A and C its only names, measured).
//      r9999: a TEMPLATE's content is inert — a frame element inside it (in the light tree and in an open shadow root) is no owner, the
//      picture TAKEN. RED: a copy that still walks a template's content.
// Run: node scripts/test-browser-peer-picture.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const DIR = scratchDir('peer-picture');
const MC = mutantCopies('browser-peer-picture', REPO);
const P = require(path.join(REPO, 'src/browser-peer-picture.js'));
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const PSRC = src('src/browser-peer-picture.js');

console.log('① the field table: every input type of the HTML standard is a row; an unnamed type refuses');
{
  // the HTML standard's input type states, typed here on their own (never read off the module)
  const HTML_TYPES = ['hidden', 'text', 'search', 'tel', 'url', 'email', 'password', 'date', 'month', 'week', 'time', 'datetime-local', 'number', 'range', 'color', 'checkbox', 'radio', 'file', 'submit', 'image', 'reset', 'button'];
  const census = (M) => ({ missing: HTML_TYPES.filter((t) => !Object.prototype.hasOwnProperty.call(M.PICTURE_FIELDS.input, t)), extra: Object.keys(M.PICTURE_FIELDS.input).filter((t) => !HTML_TYPES.includes(t)), listed: [...M.INPUT_TYPES].sort().join() === [...HTML_TYPES].sort().join() });
  const c = census(P);
  console.log(`  · ① ${HTML_TYPES.map((t) => `${t} ${P.PICTURE_FIELDS.input[t] ? P.PICTURE_FIELDS.input[t].as : 'NONE'}`).join(' · ')}`);
  ok(c.missing.length === 0 && c.extra.length === 0 && c.listed, `every input type (${HTML_TYPES.length}) has its row — none missing, none extra, INPUT_TYPES the same list`, c);
  ok(['text', 'password', 'email', 'search', 'tel', 'url', 'number', 'date', 'file'].every((t) => P.fieldRow('input', t).as === 'cover') && ['textarea', 'select', 'editable', 'designMode'].every((k) => P.fieldRow(k).as === 'cover'), 'every kind that holds a person\'s typed text or choice is COVERED (the text inputs, password, the date family, number, file, textarea, select, an editable region, design mode)');
  ok(P.fieldRow('input', 'x-unknown') === P.FIELD_UNKNOWN && P.fieldRow('marquee') === P.FIELD_UNKNOWN && P.readVerdict({ viewport: { w: 1, h: 1, scale: 1 }, dpr: 1, fields: [{ kind: 'input', type: 'x-unknown', box: { x: 0, y: 0, w: 5, h: 5 } }] }).why === 'unknown_field', 'a kind the table does not name answers FIELD_UNKNOWN and REFUSES the picture (unknown_field) — never shown');
  const red = census(MC.load('src/browser-peer-picture.js', anchored(PSRC, "password: { as: 'cover', why: 'a secret' },", '', 'the table without password'), 'no-password'));
  ok(red.missing.includes('password'), 'RED (a copy of the table missing «password»): the census names it — ① reads it', red);
}

console.log('② the ratio (F1): dpr × scale against the image\'s height over the viewport\'s, ±0.5 %');
{
  const base = P.ratioVerdict({ scale: 1, dpr: 1, viewportH: 693, imageH: 693 });
  const pinch = P.ratioVerdict({ scale: 2, dpr: 1, viewportH: 346.5, imageH: 693 });   // F1 (d): visual viewport 525×346.5 at scale 2, the PNG 1050×693
  const off = P.ratioVerdict({ scale: 1, dpr: 1, viewportH: 693, imageH: 700 });
  const none = P.ratioVerdict({ scale: 1, dpr: 1, viewportH: 0, imageH: 693 });
  ok(base.ok && pinch.ok && Math.abs(pinch.ratio - 2) < 1e-9, 'the measured base (1050×693 at scale 1) and the measured pinch (scale 2, the image twice the viewport) both pass', { base, pinch });
  ok(!off.ok && off.why === 'ratio' && !none.ok && none.why === 'ratio', 'a picture 1 % off its scale, or a number not read, is NOT TAKEN (ratio)', { off, none });
  // 主开发 r9891: THE WINDOW, both axes — a scroll bar inside the window at each real ratio (the fourth real read: the visual viewport 798,
  // the window and the picture 813); a true mismatch (another session's emulation) still refused
  const bar = [1, 2, 1.5].map((d) => P.ratioVerdict({ scale: 1, readScale: 1, dpr: d, viewportH: 798, innerH: 813, innerW: 600, imageH: Math.round(813 * d), imageW: 600 * d }));
  const side = P.ratioVerdict({ scale: 1, readScale: 1, dpr: 1, viewportH: 600, innerH: 600, innerW: 800, imageH: 600, imageW: 800 });
  const emu = P.ratioVerdict({ scale: 1, readScale: 1, dpr: 2, viewportH: 900, innerH: 900, innerW: 600, imageH: 1200, imageW: 1600 }), wide = P.ratioVerdict({ scale: 1, readScale: 1, dpr: 1, viewportH: 813, innerH: 813, innerW: 600, imageH: 813, imageW: 800 });
  ok(bar.every((v) => v.ok) && bar.map((v) => v.ratio).join() === '1,2,1.5' && side.ok, 'a scroll bar INSIDE the window, on either axis, at ratio 1, 2 and 1.5: taken; each box mapped by the scale × the ratio', { bar, side });
  ok(!emu.ok && emu.why === 'ratio' && !wide.ok && wide.why === 'ratio', 'a true mismatch — a picture of another size than the window at its ratio (another session\'s emulation), or wider than the window — still NOT TAKEN (ratio)', { emu, wide });
  const RED = MC.load('src/browser-peer-picture.js', anchored(PSRC, "  const winH = Number(innerH) > 0 ? Number(innerH) : Number(viewportH) * s;", "  const winH = Number(viewportH) * s;", 'the visual viewport'), 'ratio-visual-viewport');
  ok(!RED.ratioVerdict({ scale: 1, readScale: 1, dpr: 1, viewportH: 798, innerH: 813, innerW: 600, imageH: 813, imageW: 600 }).ok, 'RED (a copy judging the visual viewport, as the fourth real read had it): a page that scrolls sideways is refused — ② reads it');
  // 主开发 r9999: THE SCALE THAT PLACES THE COVER — the window holds the picture whatever the scale (a pinch ×2 keeps innerHeight 600 and
  // the picture 600 px at ratio 1), so the layout metrics' scale, which maps every box, is judged against the read's own
  const win = { dpr: 1, viewportH: 300, innerH: 600, innerW: 400, imageH: 600, imageW: 400 };
  const same = P.ratioVerdict({ ...win, scale: 2, readScale: 2 }), apart = P.ratioVerdict({ ...win, scale: 2, readScale: 1 }), unread = P.ratioVerdict({ ...win, scale: 2 }), noWin = P.ratioVerdict({ scale: 2, readScale: 1, dpr: 1, viewportH: 300, imageH: 600 });
  ok(same.ok && same.ratio === 2 && !apart.ok && apart.why === 'ratio' && apart.scale === 2 && apart.readScale === 1 && !unread.ok && unread.why === 'ratio' && !noWin.ok && noWin.why === 'ratio',
    'the scale that places the cover is the read\'s own: the same scale taken (each box mapped by it); a pinch the metrics and the read saw apart, or a read\'s scale not handed while the window judges, NOT TAKEN (ratio) — never mapped', { same, apart, unread, noWin });
  const NOSCALE = MC.load('src/browser-peer-picture.js', anchored(PSRC, "  if ((Number(innerH) > 0 || readScale !== undefined) && !(scaleOff <= PICTURE_BOUNDS.ratioTolerance)) return", "  if (false) return", 'no scale check'), 'ratio-no-scale');
  ok(NOSCALE.ratioVerdict({ ...win, scale: 2, readScale: 1 }).ok === true, 'RED (a copy without the scale check, as the follow had it): two scales seen apart are mapped and the picture taken — ② reads it');
}

console.log('③ the size before any decode, and as it leaves');
{
  const MiB = 1048576;
  ok(P.sizeVerdict({ width: 2048, height: 2048, bytes: MiB }).ok && P.sizeVerdict({ width: 2560, height: 1600, bytes: MiB }).ok, '2048² px and the largest measured capture (2560 × 1600) pass the header\'s read');
  ok(P.sizeVerdict({ width: 2049, height: 2048, bytes: MiB }).code === 'picture_too_large' && P.sizeVerdict({ width: 100, height: 100, bytes: 12 * MiB + 1 }).code === 'picture_too_large', 'past 2048² px, or past 12 MiB of PNG, picture_too_large BEFORE any decode');
  ok(P.sizeVerdict({ width: 100, height: 100, bytes: 4 * MiB, covered: true }).ok && P.sizeVerdict({ width: 100, height: 100, bytes: 4 * MiB + 1, covered: true }).code === 'picture_too_large', 'after the cover, 4 MiB at most as it leaves');
}

console.log('④ one read: the boxes to cover; an open list, a focused invalid field, design mode — NOT TAKEN by name');
{
  const vp = { viewport: { w: 1050, h: 693, scale: 1 }, dpr: 1 };
  const fine = P.readVerdict({ ...vp, fields: [{ kind: 'input', type: 'password', box: { x: 10, y: 20, w: 200, h: 30 } }, { kind: 'input', type: 'checkbox', box: { x: 10, y: 60, w: 16, h: 16 } }, { kind: 'input', type: 'email', invalid: true, box: { x: 10, y: 90, w: 200, h: 30 } }] });
  ok(fine.ok && fine.cover.length === 2 && fine.cover[0].w === 200, 'a password and an email (invalid but not focused) are COVERED by their boxes; a checkbox is shown', fine);
  const open = P.readVerdict({ ...vp, fields: [{ kind: 'select', open: true, box: { x: 0, y: 0, w: 100, h: 20 } }] });
  const bubble = P.readVerdict({ ...vp, fields: [{ kind: 'input', type: 'text', invalid: true, focused: true, box: { x: 0, y: 0, w: 100, h: 20 } }] });
  const design = P.readVerdict({ ...vp, designMode: true, fields: [] });
  const unread = P.readVerdict(null);
  ok(open.why === 'open_field' && bubble.why === 'invalid_focus' && design.why === 'design_mode' && unread.why === 'read_failed', 'an open list (it may paint outside its box), a FOCUSED field the page marks invalid (its bubble paints inside the picture and no read sees it — F2/F2b), design mode, a read not formed: each NOT TAKEN by its name', { open, bubble, design, unread });
  const RED = MC.load('src/browser-peer-picture.js', anchored(PSRC, "    if (f.focused === true && f.invalid === true) return { ok: false, why: 'invalid_focus' };\n", '', 'no bubble refusal'), 'no-bubble');
  const redV = RED.readVerdict({ ...vp, fields: [{ kind: 'input', type: 'text', invalid: true, focused: true, box: { x: 0, y: 0, w: 100, h: 20 } }] });
  ok(redV.ok === true, 'RED (a copy that lets a focused invalid field through): the picture would carry the bubble — ④ reads it', redV);
}

console.log('⑤ the bracket: the two reads agree, within their bounds');
{
  const r = (o = {}) => ({ viewport: { w: 1050, h: 693, scale: 1 }, dpr: 1, focus: null, fields: [{ kind: 'input', type: 'text', box: { x: 10, y: 20, w: 200, h: 30 } }], frames: [], ...o });
  const t = { wholeMs: 900, readsMs: [40, 45] };
  ok(P.bracketVerdict(r(), r(), t).ok && P.bracketVerdict(r(), r({ fields: [{ kind: 'input', type: 'text', box: { x: 11, y: 20, w: 200, h: 30 } }] }), t).ok, 'the same reads pass; a box one CSS px off passes');
  const moved = [P.bracketVerdict(r(), r({ viewport: { w: 730, h: 493, scale: 1 } }), t), P.bracketVerdict(r(), r({ viewport: { w: 1050, h: 693, scale: 2 } }), t), P.bracketVerdict(r(), r({ fields: [{ kind: 'input', type: 'text', box: { x: 12, y: 20, w: 200, h: 30 } }] }), t), P.bracketVerdict(r(), r({ focus: 'f0' }), t), P.bracketVerdict(r(), r({ frames: [{ x: 0, y: 0, w: 10, h: 10, src: 'http://x.test' }] }), t)];
  ok(moved.every((v) => !v.ok && v.why === 'moved'), 'a resize, a pinch, a box two px off, the focus moved, a frame that came between the reads: each NOT TAKEN (moved) — F1 read the second read seeing a resize and a pinch', moved);
  const slow = [P.bracketVerdict(r(), r(), { wholeMs: 5001, readsMs: [40, 40] }), P.bracketVerdict(r(), r(), { wholeMs: 900, readsMs: [801, 40] })];
  ok(slow.every((v) => !v.ok && v.why === 'slow'), 'past 5 s whole or 800 ms a read: NOT TAKEN (slow)', slow);
}

console.log('⑤b every reason a verdict refuses by has its words (UNREADABLE_WHYS)');
{
  const seen = new Set();
  const vp = { viewport: { w: 1, h: 1, scale: 1 }, dpr: 1 };
  for (const v of [P.ratioVerdict({}), P.readVerdict(null), P.readVerdict({ ...vp, designMode: true }), P.readVerdict({ ...vp, fields: [{ kind: 'select', open: true }] }), P.readVerdict({ ...vp, fields: [{ kind: 'input', type: 'text', invalid: true, focused: true }] }), P.readVerdict({ ...vp, fields: [{ kind: 'zz' }] }), P.bracketVerdict({}, { viewport: { w: 2 } }, { wholeMs: 1, readsMs: [] }), P.bracketVerdict({}, {}, { wholeMs: 9999, readsMs: [] }), P.sizeVerdict({}), P.readVerdict({ ...vp, closed: 1 }), P.readVerdict({ ...vp, frames: [{}] }), P.bracketVerdict({ fields: [{ kind: 'input', type: 'text', box: { x: 0, y: 0, w: 1, h: 1 } }] }, { fields: [{ kind: 'input', type: 'email', box: { x: 0, y: 0, w: 1, h: 1 } }] }, { wholeMs: 1, readsMs: [] })]) if (v && v.why) seen.add(v.why);
  const missing = [...seen].filter((w) => !Object.prototype.hasOwnProperty.call(P.UNREADABLE_WHYS, w));
  ok(seen.size >= 11 && missing.length === 0, `every reason the verdicts refuse by (${[...seen].join(', ')}) has its words in UNREADABLE_WHYS — the owning side logs and counts them, never page text`, { missing });
}

console.log('⑥ the one read\'s source; ⑦ the three codes in the asking side\'s own words, zh and ja');
{
  const s = P.pictureReadSource();
  ok(/^\(\(\) => \{/.test(s.trim()) && ["':open'", "':invalid'", 'visualViewport', 'devicePixelRatio', 'designMode', 'getBoundingClientRect', "'iframe, frame, fencedframe, portal'", "querySelectorAll('object')", 'ob.contentWindow', "'input, textarea, select, [contenteditable]'"].every((w) => s.includes(w)), 'the ONE read (an expression for an isolated world) reads the viewport, the device ratio, design mode, each field\'s box, `:open`, `:invalid`, the focus, the frames by their names and an object\'s own window (C6 fact D)');
  const PL = src('src/peer-link.js'), ZH = src('src/lib/i18n-zh.js'), JA = src('src/lib/i18n-ja.js');
  const keyOf = (code) => { const m = PL.match(new RegExp(`\\n  ${code}: i18nKey\\('((?:[^'\\\\]|\\\\.)*)'\\)`)); return m ? m[1].replace(/\\'/g, "'") : null; };
  const rows = P.PICTURE_CODES.map((c) => ({ c, key: keyOf(c) }));
  const inDict = (D, k) => D.includes(JSON.stringify(k) + ':') || D.includes(`'${k.replace(/'/g, "\\'")}':`);
  ok(rows.every((x) => x.key) && rows.every((x) => inDict(ZH, x.key) && inDict(JA, x.key)), `picture_busy, picture_too_large and picture_unreadable each have the asking side's own words in CODE_WORDS, with zh and ja — ${rows.map((x) => `${x.c} «${x.key}»`).join('; ')}`, rows);
  ok(!/\bref\b|@e\d/.test(rows.find((x) => x.c === 'picture_too_large').key || 'ref'), 'picture_too_large names no ref form: its bound is the whole capture\'s, judged before a part is cut from it (unit 2e)');
}

console.log('⑧ C3: the box in the capture\'s space; a closed shadow root, a frame — NOT TAKEN; a pan between the reads moved');
{
  // F1's pinch: the visual viewport at scale 2, panned to (25, 15) CSS px — a box read at (35, 25) in the layout viewport is at (10, 10) in the picture
  const vp = { viewport: { w: 50, h: 30, scale: 2, x: 25, y: 15 }, dpr: 1, fields: [{ kind: 'input', type: 'text', box: { x: 35, y: 25, w: 10, h: 5 } }] };
  const v = P.readVerdict(vp);
  ok(v.ok && JSON.stringify(v.cover) === JSON.stringify([{ x: 10, y: 10, w: 10, h: 5 }]), 'a field\'s box lands where the PICTURE shows it: the visual viewport\'s offset taken off (the capture is of the visual viewport — F1)', v);
  const RED = MC.load('src/browser-peer-picture.js', anchored(PSRC, "cover.push({ x: Number(f.box.x) - vx, y: Number(f.box.y) - vy,", "cover.push({ x: Number(f.box.x), y: Number(f.box.y),", 'the layout box'), 'layout-box');
  const rv = RED.readVerdict(vp);
  ok(rv.ok && rv.cover[0].x === 35, 'RED (a copy that keeps the layout viewport\'s box): under a pinch the cover lands 25 CSS px off the field — ⑧ reads it', rv);
  const shadow = P.readVerdict({ ...vp, closed: 1 }), frame = P.readVerdict({ ...vp, frames: [{ x: 0, y: 0, w: 5, h: 5, src: 'http://x.test' }] });
  ok(shadow.why === 'shadow' && frame.why === 'frame', 'a closed shadow root (a field there no read reaches) and a frame (C6 reads them; until then): each NOT TAKEN by its name', { shadow, frame });
  const r = (o = {}) => ({ viewport: { w: 50, h: 30, scale: 2, x: 25, y: 15 }, dpr: 1, focus: null, fields: [], frames: [], closed: 0, ...o });
  const t = { wholeMs: 900, readsMs: [40, 45] };
  const pan = P.bracketVerdict(r(), r({ viewport: { w: 50, h: 30, scale: 2, x: 30, y: 15 } }), t), cl = P.bracketVerdict(r(), r({ closed: 1 }), t);
  ok(P.bracketVerdict(r(), r(), t).ok && pan.why === 'moved' && cl.why === 'moved', 'a pan of the visual viewport, or a closed shadow root that came, between the reads: moved', { pan, cl });
  const doc = { nodeName: '#document', children: [
    { nodeName: 'INPUT', shadowRoots: [{ shadowRootType: 'user-agent', children: [] }] },
    { nodeName: 'X-OPEN', shadowRoots: [{ shadowRootType: 'open', children: [{ nodeName: 'X-IN', shadowRoots: [{ shadowRootType: 'closed', children: [] }] }] }] },
    { nodeName: 'IFRAME', contentDocument: { nodeName: '#document', children: [{ nodeName: 'X-C', shadowRoots: [{ shadowRootType: 'closed', children: [] }] }] } },
  ] };
  ok(P.closedShadowRoots(doc) === 2 && P.closedShadowRoots(null) === 0, 'the closed shadow roots of a pierced document are counted — inside an open one and inside a frame\'s document; a field\'s own (the user agent\'s) is not', P.closedShadowRoots(doc));
  const s = P.pictureReadSource();
  ok(['shadowRoot', 'offsetLeft', 'offsetTop', 'shadowRoot.activeElement'].every((w) => s.includes(w)), 'the ONE read walks every OPEN shadow root, follows the focus into them, and reads the visual viewport\'s offset');
}

console.log('⑨ r9750: frames of every kind by the browser\'s own word; the second read\'s fields compared; THE READ RUN over a stand-in document');
{
  const doc = { nodeName: '#document', children: [
    { nodeName: 'DIV', children: [{ nodeName: 'IFRAME', frameId: 'C1' }] },
    { nodeName: 'OBJECT', contentDocument: { nodeName: '#document', children: [{ nodeName: 'X-IN', shadowRoots: [{ shadowRootType: 'closed', children: [] }] }] } },
    { nodeName: 'EMBED', frameId: 'C7' }, { nodeName: 'FENCEDFRAME' }, { nodeName: 'X-VIEWER', contentDocument: { nodeName: '#document', children: [] } },
    { nodeName: 'OBJECT' }, { nodeName: 'EMBED' },   // C6: an object and an embed holding a picture — no fact names them
    { nodeName: 'INPUT', shadowRoots: [{ shadowRootType: 'user-agent', children: [] }] },
  ] };
  const pf = P.pierceFacts(doc);
  ok(pf.owners === 5 && pf.closed === 1 && [...pf.named].sort().join() === ['EMBED', 'FENCEDFRAME', 'IFRAME', 'OBJECT', 'X-VIEWER'].join() && JSON.stringify(P.pierceFacts(null)) === '{"closed":0,"owners":0,"named":[]}' && P.FRAME_OWNER_NAMES.join() === 'IFRAME,FRAME,FENCEDFRAME,PORTAL' && P.DOC_HOLDER_NAMES.join() === 'OBJECT,EMBED',
    'the pierced document\'s FRAME OWNERS — an iframe, an object holding a document, an embed with a frame id of its own, a fenced frame, any element holding a document — and a closed root inside the object\'s document; an object and an embed holding a picture are none', pf);
  // 主开发 r10078 (C6): AN OBJECT OR EMBED IS A DOCUMENT ONLY BY THE BROWSER's OWN FACTS — A: a frame id of its OWN (the top's is no owner's;
  // the top's not read ⇒ any frame id counts); measured at dd2d4f25a: a PNG has none, every document had one (another site's too)
  const C6DOC = (kids) => ({ nodeName: '#document', frameId: 'TOP', children: [{ nodeName: 'HTML', frameId: 'TOP', children: [{ nodeName: 'BODY', children: kids }] }] });
  const PICS = C6DOC([{ nodeName: 'OBJECT' }, { nodeName: 'EMBED' }, { nodeName: 'OBJECT', children: [{ nodeName: 'INPUT' }] }]), OTHER_EMBED = C6DOC([{ nodeName: 'EMBED', frameId: 'CHILD-OF-ANOTHER-SITE' }]);
  const pics = P.pierceFacts(PICS, { top: 'TOP' }), other = P.pierceFacts(OTHER_EMBED, { top: 'TOP' }), topOwn = P.pierceFacts(C6DOC([{ nodeName: 'OBJECT', frameId: 'TOP' }]), { top: 'TOP' }), unread = P.pierceFacts(C6DOC([{ nodeName: 'OBJECT', frameId: 'TOP' }]));
  ok(pics.owners === 0 && P.readVerdict({ viewport: { w: 1, h: 1, scale: 1 }, dpr: 1, fields: [], childFrames: 0, targets: 0, ...pics }).ok === true && other.owners === 1 && topOwn.owners === 0 && unread.owners === 1,
    'C6: an object or an embed holding a picture (no frame id, its fallback field the page\'s) is no owner — the picture TAKEN; an embed with a frame id of its OWN is a document; the top\'s own id is no owner\'s; the top\'s id not read ⇒ any frame id counts', { pics, other, topOwn, unread });
  const RED_NAMES = MC.load('src/browser-peer-picture.js', anchored(PSRC, "const FRAME_OWNER_NAMES = Object.freeze(['IFRAME', 'FRAME', 'FENCEDFRAME', 'PORTAL']);", "const FRAME_OWNER_NAMES = Object.freeze(['IFRAME', 'FRAME', 'OBJECT', 'EMBED', 'FENCEDFRAME', 'PORTAL']);", 'holders by name'), 'holders-by-name');
  const RED_A = MC.load('src/browser-peer-picture.js', anchored(PSRC, '    const ownFrame = DOC_HOLDER_NAMES.includes(nm) && !!x.frameId && x.frameId !== top;', '    const ownFrame = false;', 'no fact A'), 'no-fact-a');
  ok(RED_NAMES.pierceFacts(PICS, { top: 'TOP' }).owners === 3 && RED_A.pierceFacts(OTHER_EMBED, { top: 'TOP' }).owners === 0,
    'REDS (a copy counting OBJECT and EMBED by their names: a picture page refused for good; a copy without fact A: another site\'s embed, in no frame tree of the top\'s, taken) — ⑨ reads them');
  ok(P.readVerdict({ viewport: { w: 1, h: 1, scale: 1 }, dpr: 1, fields: [], targets: 1 }).why === 'frame', 'C6 fact C: an attached frame target standing at the read (another site\'s document) — NOT TAKEN (frame)');
  // C6, the rule's read at 02bb51790: the PDF viewer keeps a CLOSED root inside its own frame's document — the page is refused as a FRAME
  // (its true name), the closed root judged after the frames; a closed root on a page with no frame is still «shadow»
  const vpc = { viewport: { w: 1, h: 1, scale: 1 }, dpr: 1, fields: [] };
  const RED_ORDER = MC.load('src/browser-peer-picture.js', anchored(PSRC, "  if (r.designMode) return { ok: false, why: 'design_mode' };", "  if (r.designMode) return { ok: false, why: 'design_mode' };\n  if (Number(r.closed) > 0) return { ok: false, why: 'shadow' };", 'closed first'), 'closed-first');
  ok(P.readVerdict({ ...vpc, closed: 1, childFrames: 1, owners: 1 }).why === 'frame' && P.readVerdict({ ...vpc, closed: 1 }).why === 'shadow' && RED_ORDER.readVerdict({ ...vpc, closed: 1, childFrames: 1, owners: 1 }).why === 'shadow',
    'a frame whose own document holds a closed root (the PDF viewer, read at 02bb51790) — NOT TAKEN by its true name, frame; a closed root on a page with no frame — shadow; RED: a copy judging the closed root first names the PDF page «shadow»');
  // 主开发 r9834 — ITS OPPOSITE: A PAGE WITH NO FRAME IS NEVER REFUSED AS ONE. The real browser puts its frame's id on every document's own
  // root (a real Chrome refused every page as a frame while a frame id alone counted)
  const REAL = { nodeName: '#document', frameId: 'F1', children: [{ nodeName: 'HTML', frameId: 'F1', children: [{ nodeName: 'HEAD', children: [] }, { nodeName: 'BODY', children: [{ nodeName: 'INPUT', shadowRoots: [{ shadowRootType: 'user-agent', children: [] }] }] }] }] };
  const RED_ID = MC.load('src/browser-peer-picture.js', anchored(PSRC, "    if (FRAME_OWNER_NAMES.includes(nm) || ownFrame || (x.contentDocument && nm !== '#DOCUMENT')) {", "    if (x.frameId || FRAME_OWNER_NAMES.includes(nm) || ownFrame || (x.contentDocument && nm !== '#DOCUMENT')) {", 'frame id counts'), 'frame-id-counts');
  ok(P.pierceFacts(REAL).owners === 0 && P.readVerdict({ viewport: { w: 1, h: 1, scale: 1 }, dpr: 1, fields: [], ...P.pierceFacts(REAL) }).ok === true && RED_ID.pierceFacts(REAL).owners > 0,
    'r9834: a page whose document and root element carry its OWN frame\'s id (the real shape) holds NO frame owner — the picture is not refused; RED: a copy counting a frame id alone refuses every real page', { real: P.pierceFacts(REAL), red: RED_ID.pierceFacts(REAL) });
  // 主开发 r9999: A TEMPLATE's CONTENT IS INERT — never drawn, in no frame tree: a frame element kept there until a click (a shop's video,
  // a consent embed) is no frame owner; the picture TAKEN (the light tree's template and one inside an open shadow root)
  const TPL = { nodeName: '#document', frameId: 'F1', children: [{ nodeName: 'HTML', frameId: 'F1', children: [{ nodeName: 'BODY', children: [
    { nodeName: 'INPUT', shadowRoots: [{ shadowRootType: 'user-agent', children: [] }] },
    { nodeName: 'TEMPLATE', children: [], templateContent: { nodeName: '#document-fragment', children: [{ nodeName: 'IFRAME', attributes: ['src', 'https://video.example.test/embed/1'] }] } },
    { nodeName: 'X-CARD', shadowRoots: [{ shadowRootType: 'open', children: [{ nodeName: 'TEMPLATE', children: [], templateContent: { nodeName: '#document-fragment', children: [{ nodeName: 'EMBED' }, { nodeName: 'X-IN', shadowRoots: [{ shadowRootType: 'closed', children: [] }] }] } }] }] },
  ] }] }] };
  const RED_TPL = MC.load('src/browser-peer-picture.js', anchored(PSRC, "    if (x.contentDocument) st.push(x.contentDocument);\n  }\n  return { closed, owners, named };", "    if (x.contentDocument) st.push(x.contentDocument);\n    if (x.templateContent) st.push(x.templateContent);\n  }\n  return { closed, owners, named };", 'template walked'), 'template-walked');
  const tf = P.pierceFacts(TPL), tr = RED_TPL.pierceFacts(TPL);
  ok(tf.owners === 0 && tf.closed === 0 && P.closedShadowRoots(TPL) === 0 && P.readVerdict({ viewport: { w: 1, h: 1, scale: 1 }, dpr: 1, fields: [], childFrames: 0, ...tf }).ok === true && tr.owners === 1 && tr.closed === 1,   // C6: the template's EMBED (no frame id of its own) is no owner by name — the red counts the IFRAME
    'r9999: a frame element (and a closed root) inside a TEMPLATE\'s inert content — in the light tree and in an open shadow root — counts nothing: no owner, the picture TAKEN; RED: a copy that still walks a template\'s content refuses the page as a frame', { cured: tf, red: tr });
  const vp = { viewport: { w: 100, h: 60, scale: 1 }, dpr: 1, fields: [] };
  ok(P.readVerdict({ ...vp, childFrames: 1 }).why === 'frame' && P.readVerdict({ ...vp, owners: 1 }).why === 'frame' && P.readVerdict(vp).ok,
    'a child in the frame tree, or a frame owner in the pierced document: NOT TAKEN (frame) — whatever the read\'s elements named');
  const r = (o = {}) => ({ viewport: { w: 100, h: 60, scale: 1 }, dpr: 1, focus: null, fields: [{ kind: 'input', type: 'text', box: { x: 1, y: 1, w: 10, h: 5 } }], frames: [], closed: 0, owners: 0, childFrames: 0, ...o });
  const t = { wholeMs: 900, readsMs: [40, 40] };
  const fc = P.bracketVerdict(r(), r({ fields: [{ kind: 'input', type: 'email', box: { x: 1, y: 1, w: 10, h: 5 } }] }), t), kc = P.bracketVerdict(r(), r({ fields: [{ kind: 'textarea', type: null, box: { x: 1, y: 1, w: 10, h: 5 } }] }), t), oc = P.bracketVerdict(r(), r({ owners: 1 }), t), cc = P.bracketVerdict(r(), r({ childFrames: 1 }), t);
  ok(fc.why === 'field_changed' && kc.why === 'field_changed' && oc.why === 'frame' && cc.why === 'frame', 'between the reads: a field whose type or kind changed in the same box (field_changed); a frame owner or a frame tree child that came (frame)', { fc, kc, oc, cc });
  // THE READ RUN: the source executed over a stand-in document (no page library here: the few calls the read makes)
  const vm = require('node:vm');
  const runRead = (Pm) => {
    const el = (tag, o = {}) => { const e = { nodeName: tag.toUpperCase(), tag, type: o.type, children: o.children || [], shadowRoot: null, isContentEditable: !!o.editable, parentElement: null, attrs: o.attrs || {}, open: !!o.open, invalid: !!o.invalid, src: o.src || '', contentWindow: o.cw === undefined ? null : o.cw, box: o.box || { left: 1, top: 2, width: 30, height: 10 } };
      e.getBoundingClientRect = () => e.box; e.matches = (q) => (q === ':open' ? e.open : q === ':invalid' ? e.invalid : false); return e; };
    const matchOne = (e, q) => q === '*' || (q === '[contenteditable]' ? Object.prototype.hasOwnProperty.call(e.attrs, 'contenteditable') : e.tag === q);
    const qsaOf = (root) => (sel) => { const parts = String(sel).split(',').map((x) => x.trim()); const out = []; const walk = (n) => { for (const c of n.children) { if (parts.some((q) => matchOne(c, q))) out.push(c); walk(c); } }; walk(root); return out; };
    const inner = el('input', { type: 'email', box: { left: 5, top: 70, width: 40, height: 10 } });
    const host = el('x-form'); host.shadowRoot = { children: [inner], activeElement: inner }; host.shadowRoot.querySelectorAll = qsaOf(host.shadowRoot);
    const body = { children: [el('input', { type: 'text' }), el('input', { type: 'password' }), el('textarea'), el('select'), el('div', { editable: true, attrs: { contenteditable: 'true' } }), el('input', { type: 'checkbox' }), host, el('object', { src: 'http://x.test/form.html', cw: {} }), el('object', { src: 'http://x.test/pic.png' })] };   // C6 D: a document's object (its own window) and a picture's
    const document = { designMode: 'off', activeElement: host, children: body.children };
    document.querySelectorAll = qsaOf(document);
    return vm.runInNewContext(Pm.pictureReadSource(), { window: { visualViewport: { width: 800, height: 600, scale: 1, offsetLeft: 0, offsetTop: 0 } }, innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, document, location: { href: 'http://x.test/' }, URL });
  };
  const got = runRead(P);
  const kinds = got.fields.map((f) => (f.kind === 'input' ? 'input:' + f.type : f.kind)).join(' ');
  ok(kinds === 'input:text input:password textarea select editable input:checkbox input:email' && got.focus === 'f6' && got.frames.length === 1 && got.viewport.w === 800 && got.dpr === 1,
    `THE READ RUN: every field kind found (${kinds}) — the open shadow root's email among them, the focus followed into it (${got.focus}), the object holding a document counted a frame (its own window, C6 fact D) and the picture's not`, got);
  const RED = MC.load('src/browser-peer-picture.js', anchored(PSRC, "querySelectorAll('input, textarea, select, [contenteditable]')", "querySelectorAll('input, select, [contenteditable]')", 'no textarea'), 'no-textarea');
  const redKinds = runRead(RED).fields.map((f) => f.kind);
  ok(!redKinds.includes('textarea'), 'RED (a copy whose selector lost «textarea»): the runner\'s read misses the typed text area — ⑨ reads it (the source pin alone would not)', redKinds);
  const RED_D = MC.load('src/browser-peer-picture.js', anchored(PSRC, "for (const ob of root.querySelectorAll('object'))", 'for (const ob of [])', 'no fact D'), 'no-fact-d');
  ok(runRead(RED_D).frames.length === 0, 'RED (a copy whose read never asks an object\'s own window): the object holding a document is not counted — ⑨ reads it');
}

console.log('⑩ unit 2e (主开发 r10255, r10301 (2), r10432): ONE PART — its box against the visible window and the boxes the whole picture covers (THE ONE TABLE); still between the reads; its codes worded on the asking side, zh and ja');
{
  const WIN = { w: 585, h: 798 };   // measure (b): the layout metrics' own visible window (600 × 813 less the scroll bars)
  const f = (x, y, w, h) => ({ x, y, w, h });
  const cover = [f(14, 14, 185, 21), f(14, 160, 316, 37)];   // a text field; an editable region (measure (c)'s numbers)
  const cases = [
    ['a part apart from every field', f(157.36, 127, 47.86, 21), f(157.36, 127, 47.86, 21)],
    ['the field itself (IS a covered field\'s box)', f(14, 14, 185, 21), 'picture_part_field'],
    ['a field within the slack of its read', f(14.5, 13.5, 185, 21.5), 'picture_part_field'],
    ['a link inside the editable region (INSIDE one)', f(158.95, 169, 71.16, 17), 'picture_part_field'],
    ['a group that HOLDS a covered field', f(10, 10, 300, 60), f(10, 10, 300, 60)],
    ['a button that MEETS a covered field\'s corner', f(176, 30, 108.61, 21), f(176, 30, 108.61, 21)],
    ['half in the window at the bottom — cropped to what shows', f(20, 793, 208, 46), f(20, 793, 208, 5)],
    ['past the right edge — cropped to what shows', f(500, 160, 208, 46), f(500, 160, 85, 46)],
    ['wholly outside the window', f(20, 3000, 208, 46), 'picture_part_outside'],
    ['above the window (scrolled past)', f(20, -60, 208, 46), 'picture_part_outside'],
    ['a part with no box', f(20, 20, 0, 0), 'picture_part_outside'],
  ];
  const near = (a, b) => ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) < 0.01);
  const bad = [];
  for (const [label, box, want] of cases) {
    const v = P.partVerdict({ box, win: WIN, cover });
    const got = v.ok ? v.crop : v.code;
    if (typeof want === 'string' ? got !== want : !(v.ok && near(v.crop, want))) bad.push([label, got]);
  }
  console.log(`  · ⑩ ${cases.map(([l, b]) => { const v = P.partVerdict({ box: b, win: WIN, cover }); return `${l} → ${v.ok ? `TAKEN ${v.crop.w.toFixed(2)}×${v.crop.h.toFixed(2)}` : v.code}`; }).join(' · ')}`);
  ok(bad.length === 0, `each part judged (${cases.length}): IS or INSIDE a covered field ⇒ field; holds or meets one ⇒ taken (the field covered in the crop); half in ⇒ cut to the visible window; outside or no box ⇒ outside`, bad);
  ok(P.partVerdict({ box: f(1, 1, 5, 5), win: { w: 0, h: 10 }, cover }).code === 'picture_unreadable' && P.partVerdict({ box: null, win: WIN, cover }).code === 'picture_unreadable', 'a window or a box not read: NOT TAKEN (never a crop of nothing)');
  // r10646 R3: WHAT WAS NOT MEASURED IS NOT SERVED — a pinch (the visual viewport's scale not one, or its offset not nought): refused by name
  const viewOf = (view) => { const v = P.partVerdict({ box: f(157.36, 127, 47.86, 21), win: WIN, cover, ...(view === undefined ? {} : { view }) }); return v.ok ? 'TAKEN' : v.code; };
  const views = [[{ scale: 2, x: 0, y: 0 }, 'picture_part_zoomed'], [{ scale: 1, x: 12, y: 0 }, 'picture_part_zoomed'], [{ scale: 1, x: 0, y: 30 }, 'picture_part_zoomed'], [{ scale: 1, x: 0, y: 0 }, 'TAKEN'], [undefined, 'TAKEN']];
  ok(views.every(([v, want]) => viewOf(v) === want), 'a part under a pinch (scale 2, or an offset of the visual viewport) is refused by name (picture_part_zoomed); at scale one and offset nought it is taken; no view handed is judged at nought', views.map(([v]) => [v, viewOf(v)]));
  const NOZOOM = MC.load('src/browser-peer-picture.js', anchored(PSRC, "  if (view && (Number(view.scale) !== 1 || (Number(view.x) || 0) !== 0 || (Number(view.y) || 0) !== 0)) return { ok: false, code: 'picture_part_zoomed' };\n", '', 'no zoom check'), 'u2e-no-zoom');
  const nz = NOZOOM.partVerdict({ box: f(157.36, 127, 47.86, 21), win: WIN, cover, view: { scale: 2, x: 0, y: 0 } });
  ok(nz.ok === true, 'RED (a verdict without the pinch check): a part under scale 2 is cut where measure (b) never read — the leg above reads it', nz);
  ok(P.partStill(f(1, 1, 10, 10), f(1.5, 0.5, 10.5, 10)) && !P.partStill(f(1, 1, 10, 10), f(3, 1, 10, 10)) && !P.partStill(f(1, 1, 10, 10), null), 'the part between the two reads: within boxSlackPx on every edge is still; past it, or gone, it moved');
  // THE ONE TABLE (r10432): a part is judged by the rows the whole picture reads — a kind moved from shown to cover in a copy of the
  // table changes BOTH verdicts alike: the whole picture covers it AND a part that is it is refused
  const READ1 = { viewport: { w: 585, h: 798, scale: 1, x: 0, y: 0 }, dpr: 1, fields: [{ kind: 'input', type: 'checkbox', box: f(211, 16, 13, 13), open: false, invalid: false, focused: false }] };
  const judge = (M) => { const v = M.readVerdict(READ1); const pv = M.partVerdict({ box: f(211, 16, 13, 13), win: WIN, cover: v.cover }); return { covered: v.cover.length, part: pv.ok ? 'TAKEN' : pv.code }; };
  const SHOWN = "checkbox: { as: 'shown', why: 'a state, no text' },", COVERED = "checkbox: { as: 'cover', why: 'a state, no text' },";
  const real = judge(P), moved = judge(MC.load('src/browser-peer-picture.js', anchored(PSRC, SHOWN, COVERED, 'checkbox to cover'), 'u2e-checkbox-cover'));
  ok(real.covered === 0 && real.part === 'TAKEN' && moved.covered === 1 && moved.part === 'picture_part_field', 'THE ONE TABLE: the checkbox shown — the whole picture leaves it, its part is TAKEN; moved to cover in a copy — the whole picture covers it AND its part is refused (field), the two verdicts alike', { real, moved });
  const SECOND = MC.load('src/browser-peer-picture.js', anchored(anchored(PSRC, SHOWN, COVERED, 'checkbox to cover'), '  for (const c0 of Array.isArray(cover) ? cover : []) {', '  for (const c0 of []) {', 'a part read by a second list'), 'u2e-second-list');
  const sec = judge(SECOND);
  ok(sec.covered === 1 && sec.part === 'TAKEN', 'RED (a part verdict that reads a second list, not the boxes the whole picture covers): the checkbox covered in the whole picture is TAKEN as a part — the two verdicts part ways; the leg above reads it', sec);
  const PLs = src('src/peer-link.js'), ZH = src('src/lib/i18n-zh.js'), JA = src('src/lib/i18n-ja.js');
  const keyOf = (code) => { const m = PLs.match(new RegExp(`\\n  ${code}: i18nKey\\('((?:[^'\\\\]|\\\\.)*)'\\)`)); return m ? m[1].replace(/\\'/g, "'") : null; };
  const inDict = (D, k) => D.includes(JSON.stringify(k) + ':');
  const rows = P.PART_CODES.map((c) => ({ c, key: keyOf(c) }));
  ok(rows.length === 6 && rows.every((x) => x.key && inDict(ZH, x.key) && inDict(JA, x.key)) && /date, time, month, week, date-and-time or colour/.test(rows.find((x) => x.c === 'picture_part_not_found').key) && /whole view/.test(rows.find((x) => x.c === 'picture_part_not_found').key),
    `the five part codes each have the asking side's own words with what to ask instead, zh and ja beside; the not-found sentence names the six kinds no ref finds and the whole view (r10301 (2)) — ${rows.map((x) => x.c).join(', ')}`, rows.filter((x) => !x.key || !inDict(ZH, x.key) || !inDict(JA, x.key)).map((x) => x.c));
}

fs.rmSync(DIR, { recursive: true, force: true });
report();
