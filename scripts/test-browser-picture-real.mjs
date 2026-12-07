#!/usr/bin/env node
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// row B-98ea unit 2d's follow (lane lg-vault-file, 主开发 r9750 (b), (d), (f)) — HEAVY (chrome, no product server, no driver, zero vendor
// calls): THE PICTURE TAKEN ON A REAL PAGE. The product's taker (src/server/browser-picture-take.js createTaker) on its HUB road — the
// socket's work in its worker over a real socket, the read source run in a real isolated world, the real capture, the real cover worker —
// against a headless Chrome and this suite's own stub pages (two sites: 127.0.0.1 and localhost):
//   ① ONE OF EVERY FIELD KIND (every typed input type, a textarea, a select, an editable region; a checkbox, a radio and a button shown) in
//      the light tree AND in an open shadow root, at device ratio 2 and 1.5: the picture taken, and EVERY pixel under each field's own box
//      (this suite's own read of the page, × the ratio) is the cover's grey; the page's own words beside them are not.
//   ② FRAMES OF EVERY KIND (r9750's must): an object holding a form, an embed holding a form, an iframe of the same site and one of
//      another site — each NOT TAKEN (frame), no picture.
//   ③ A PAGE THAT SCROLLS SIDEWAYS (r9891): its scroll bar inside the window — TAKEN at each real ratio (1, 2, 1.5) with every field
//      covered (the ratio verdict judges the WINDOW on both axes; the visual viewport alone refused every such page).
//   ⑤ (r9896) A RIGHT-TO-LEFT page with a vertical scroll bar at ratio 1 and 2: where the bar stands (said, by the picture's own
//      pixels) and every field's box covered there — a box mapped from the wrong edge by a bar's width would leave a strip bare.
//   ⑥ (r9999) A PAGE THAT KEEPS A FRAME INSIDE A TEMPLATE until a click (a shop's video, a consent embed — an iframe in the light
//      tree's template, an embed in an open shadow root's): TAKEN, its fields covered; what the real browser returns for a template at
//      depth -1 with pierce, said (the measure of that fact), and what the walk that entered a template's content would have counted.
//   EVERY TAKEN SCENE (①, ③, ⑤, ⑥) is also judged BY THE SUITE ITSELF (r9999 (1)): the fields' loud text colour counted over the WHOLE
//      picture reads nought, and the product's ratio equals the page's own device ratio × its scale — a cover shifted by a bar's width
//      would move the box-by-box check with it and stay green.
//   ④ THE LOOP (r9750 (d)): a large page (20 000 elements) asked while the hub's own loop is watched (perf_hooks' delay monitor): the
//      figure said — the take's time, and the loop's worst delay — the loop never held past 250 ms; the picture taken, or (r9999 (2))
//      NOT TAKEN by its read's bound: the size leg a skip said by name, never a green leg.
// Run: node scripts/test-browser-picture-real.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { startChrome } from './cdp-page-target.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PT = require(path.join(repo, 'src/server/browser-picture-take.js'));
const PNG = require(path.join(repo, 'src/browser-peer-png.js'));
const WebSocket = require(path.join(repo, 'node_modules/ws'));
const GREY = JSON.stringify([...PNG.COVER_RGBA]);

// ── the stub pages: fields of every kind (a value typed into each, text in a loud colour), frames of every kind, a wide page, a large page
const FIELDS = `<input type="text" value="Typed Name"><input type="password" value="hunter2secret"><input type="search" value="find me">
<input type="email" value="bob@example.test"><input type="tel" value="5550100"><input type="url" value="https://x.example.test/">
<input type="number" value="42"><input type="date" value="2026-12-07"><input type="time" value="09:30"><input type="month" value="2026-12">
<input type="week" value="2026-W49"><input type="datetime-local" value="2026-12-07T09:30"><input type="color" value="#ff0000">
<input type="range" value="70"><input type="file"><textarea>typed lines of text</textarea><select><option>chosen option</option></select>
<div contenteditable="true" style="display:inline-block;width:160px;height:24px">an editable region</div>
<input type="checkbox" checked><input type="radio" checked><input type="button" value="A button">`;
// the fields' text in a LOUD colour (#e00) found nowhere else on a page: the shown inputs (a checkbox, a radio, a button) are not loud (r9999 (1))
const STYLE = `<style>body{margin:8px;font:16px sans-serif;background:#fff;color:#222}input,textarea,select,[contenteditable]{margin:6px;color:#e00;background:#ffe}input[type=checkbox],input[type=radio],input[type=button]{color:#222;accent-color:#06c}</style>`;
const page = (body) => `<!doctype html><meta name="viewport" content="width=device-width">${STYLE}<body>${body}</body>`;
const PAGES = {
  '/fields': page(`<p id="words">The page's own words</p>${FIELDS}<div id="host"></div><script>
const r = document.getElementById('host').attachShadow({ mode: 'open' }); r.innerHTML = ${JSON.stringify(STYLE + '<input type="email" value="shadow@example.test"><textarea>shadow typed</textarea>')};</script>`),
  '/form': page(`<input type="text" value="inside the frame">`),
  '/object': page(`<p>an object</p><object data="/form" type="text/html" width="300" height="80"></object>`),
  '/embed': page(`<p>an embed</p><embed src="/form" type="text/html" width="300" height="80">`),
  '/iframe-same': page(`<p>a frame of this site</p><iframe src="/form" width="300" height="80"></iframe>`),
  '/iframe-other': null,   // its other site's address is known once the server listens
  '/wide': page(`<div style="width:3000px;height:20px;background:#ddf"></div><input type="text" value="typed beside a wide page">`),
  // r9896: a RIGHT-TO-LEFT page with a vertical scroll bar — fields at both edges below an empty band (the band's edge columns say where the bar stands)
  '/rtl': `<!doctype html><html dir="rtl"><meta name="viewport" content="width=device-width">${STYLE}<body style="margin:0;background:#fff"><div style="height:3000px"></div><input type="text" value="typed at the left edge" style="position:absolute;top:300px;left:0;width:160px"><input type="text" value="typed at the right edge" style="position:absolute;top:360px;right:0;width:160px"><textarea style="position:absolute;top:420px;left:200px">typed in the middle</textarea></body></html>`,
  '/large': page(`<input type="text" value="among many"><div id="many"></div><script>const m = document.getElementById('many'); for (let i = 0; i < 20000; i++) { const s = document.createElement('span'); s.textContent = i % 10; m.appendChild(s); }</script>`),
};
const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); const body = PAGES[u.pathname]; if (!body) { res.writeHead(404); res.end(); return; } res.setHeader('content-type', 'text/html'); res.end(body); });
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
PAGES['/iframe-other'] = page(`<p>a frame of another site</p><iframe src="http://localhost:${PORT}/form" width="300" height="80"></iframe>`);
// r9999: frames kept inside TEMPLATEs until a click — a video of another site in the light tree's, an embed in an open shadow root's
PAGES['/template'] = page(`<p id="words">The page's own words</p><input type="text" value="typed beside a template"><textarea>typed lines beside it</textarea><template id="later"><iframe src="http://localhost:${PORT}/form" width="300" height="80"></iframe></template><div id="host"></div><script>
const r = document.getElementById('host').attachShadow({ mode: 'open' }); r.innerHTML = ${JSON.stringify(STYLE + '<input type="email" value="shadow@example.test"><template><embed src="/form" type="text/html" width="300" height="80"></template>')};</script>`);
// r9854: A REAL DEVICE RATIO, as a holder's page has it — one Chrome a ratio (its window 600 × 900, its device scale its own: the
// browser's switch, never a session's emulation — the taker captures on a session of ITS own, where another session's emulation does
// not govern the capture: the first reading refused every page by the ratio)
const browsers = [];
async function launch(dpr) {
  const port = await freePort(), dir = scratch(`picture-real-chrome-${String(dpr).replace('.', 'p')}`);   // the scratch helper's own alphabet: lower-case letters, digits, hyphens (1.5 ⇒ 1p5)
  const { child } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--window-size=600,900', `--force-device-scale-factor=${dpr}`, `--user-data-dir=${dir}`, 'about:blank'], { suite: 'test-browser-picture-real' });
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const b = { dpr, port, dir, child, ws: version.webSocketDebuggerUrl };
  browsers.push(b);
  return b;
}
const cleanup = () => { for (const b of browsers) { try { b.child.kill('SIGKILL'); } catch {} try { fs.rmSync(b.dir, { recursive: true, force: true }); } catch {} } try { srv.close(); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const B1 = await launch(1), B2 = await launch(2), B15 = await launch(1.5);

/** this suite's own tab on a page (its own session: the viewport's size and ratio, its own read of the fields' boxes) */
async function tab(pathname, b = B1) {
  const tg = await (await fetch(`http://127.0.0.1:${b.port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}${pathname}` });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  for (let i = 0; i < 100 && (await ev('document.readyState')) !== 'complete'; i++) await sleep(50);
  await sleep(300);
  return { id: tg.id, b, ev, cdp, close: () => { try { ws.close(); } catch {} fetch(`http://127.0.0.1:${b.port}/json/close/${tg.id}`).catch(() => {}); } };
}
/** THE PRODUCT's taker on its hub road (the worker, a real socket, the real cover worker) */
const take = (t) => PT.createTaker({ log: { warn() {}, log() {} }, noteCapture: () => () => {} }).take({ road: async () => ({ ok: true, url: t.b.ws, targetId: t.id }) });
/** a refusal's own numbers (the owning side's detail), said */
const said = (r) => (r.ok ? `taken ${r.width}×${r.height}, ratio ${r.ratio}` : `NOT TAKEN ${r.why || r.code}${r.detail ? ' ' + JSON.stringify(r.detail) : ''}`);
/** every pixel of a box (CSS px × ratio, the edges rounded INWARD: the field's own pixels) — how many are not the cover's grey */
function uncovered(img, box, ratio) {
  const x0 = Math.ceil(box.x * ratio), y0 = Math.ceil(box.y * ratio), x1 = Math.floor((box.x + box.w) * ratio), y1 = Math.floor((box.y + box.h) * ratio);
  let bad = 0;
  for (let y = Math.max(0, y0); y < Math.min(img.height, y1); y++) for (let x = Math.max(0, x0); x < Math.min(img.width, x1); x++) { const o = (y * img.width + x) * img.channels; if (JSON.stringify([...img.pixels.subarray(o, o + 4)]) !== GREY && !(img.channels === 3 && JSON.stringify([...img.pixels.subarray(o, o + 3)]) === JSON.stringify([...PNG.COVER_RGBA].slice(0, 3)))) bad++; }
  return bad;
}
const BOXES = `(() => { const out = []; const visit = (root) => { for (const el of root.querySelectorAll('input, textarea, select, [contenteditable]')) { const t = el.nodeName === 'INPUT' ? el.type : el.nodeName.toLowerCase(); const r = el.getBoundingClientRect(); out.push({ t, x: r.left, y: r.top, w: r.width, h: r.height }); } for (const el of root.querySelectorAll('*')) if (el.shadowRoot) visit(el.shadowRoot); }; visit(document); const w = document.getElementById('words'); const wr = w ? w.getBoundingClientRect() : null; return { boxes: out, words: wr ? { x: wr.left, y: wr.top, w: wr.width, h: wr.height } : null }; })()`;
const SHOWN = ['checkbox', 'radio', 'button'];
const PIC = require(path.join(repo, 'src/browser-peer-picture.js'));
/** r9999 (1): the fields' LOUD text colour (#e00, its core pixels) anywhere in the WHOLE picture — no box and no ratio of the product's */
function loudPixels(img) { let n = 0; for (let i = 0; i < img.width * img.height; i++) { const o = i * img.channels; if (img.pixels[o] >= 180 && img.pixels[o + 1] <= 70 && img.pixels[o + 2] <= 70) n++; } return n; }
/** r9999 (1): THE SUITE's OWN JUDGE of a taken picture — no loud pixel in the whole picture, and the product's ratio the page's own
 *  device ratio × its scale (read on this suite's own session) */
async function ownJudge(t, r, img, label) {
  const own = await t.ev('devicePixelRatio * (window.visualViewport ? visualViewport.scale : 1)');
  const n = img ? loudPixels(img) : -1;
  console.log(`  · ${label} BY THE SUITE ITSELF: ${n} pixels of the fields' loud colour in the whole picture; the ratio ${r.ratio}, the page's own device ratio × scale ${own}`);
  ok(!!img && n === 0 && Math.abs(Number(r.ratio) - Number(own)) < 1e-9, `${label}: by the suite's own judge — no pixel of the fields' loud text colour anywhere in the picture, and the ratio (${r.ratio}) the page's own device ratio × scale (${own})`, { n, ratio: r.ratio, own });
}

// r9834: THE REAL BROWSER's OWN SHAPE, said — which nodes of a page with no frame carry a frame id or a document, and the frame tree's children
{
  const t = await tab('/fields', B1);
  try {
    const d = await t.cdp('DOM.getDocument', { depth: -1, pierce: true }), ft = await t.cdp('Page.getFrameTree');
    const withId = [], withDoc = [];
    const st = [d.result && d.result.root].filter(Boolean);
    while (st.length) { const x = st.pop(); if (x.frameId) withId.push(x.nodeName); if (x.contentDocument) withDoc.push(x.nodeName); for (const c of [...(x.children || []), ...(x.shadowRoots || []), ...(x.contentDocument ? [x.contentDocument] : [])]) st.push(c); }
    const P = require(path.join(repo, 'src/browser-peer-picture.js'));
    const pf = P.pierceFacts(d.result && d.result.root);
    console.log(`  · MEASURE (r9834): on this Chrome a page with no frame — nodes carrying a frame id: ${withId.join(', ') || 'none'}; holding a document: ${withDoc.join(', ') || 'none'}; the frame tree's children: ${((ft.result && ft.result.frameTree && ft.result.frameTree.childFrames) || []).length}; pierceFacts: ${JSON.stringify(pf)}`);
    ok(pf.owners === 0, 'r9834: on a REAL Chrome a page with no frame has no frame owner by pierceFacts — a page with no frame is never refused as one', pf);
  } finally { t.close(); }
}

console.log('① one of every field kind, in the light tree and an open shadow root — every pixel of each field\'s box is the cover\'s');
for (const b of [B2, B15]) {
  const dpr = b.dpr;
  const t = await tab('/fields', b);
  try {
    const b = await t.ev(BOXES);
    const r = await take(t);
    console.log(`  · ① MEASURE at device ratio ${dpr}: ${said(r)}; the page's own ratio ${await t.ev('devicePixelRatio')}, its visual viewport ${await t.ev('visualViewport.width + "×" + visualViewport.height')}`);
    const img = r.ok ? PNG.decode(r.png) : null;
    const covered = (b.boxes || []).filter((x) => !SHOWN.includes(x.t));
    const bad = img ? covered.map((x) => [x.t, uncovered(img, x, r.ratio)]).filter(([, n]) => n > 0) : [['no picture', r.why || r.code]];
    ok(!!img && covered.length >= 20 && bad.length === 0, `device ratio ${dpr}: the picture taken (${r.ok ? `${r.width}×${r.height}, ratio ${r.ratio}` : r.code + ' ' + (r.why || '')}) and every pixel under ${covered.length} fields' boxes (the shadow root's two among them) is the cover's grey`, { bad, why: r.why });
    const wordsGrey = img && b.words ? uncovered(img, b.words, r.ratio) : -1;
    const wordsPx = b.words ? Math.floor(b.words.w * r.ratio) * Math.floor(b.words.h * r.ratio) : 0;
    ok(wordsGrey > wordsPx / 2, `device ratio ${dpr}: the page's own words beside them are NOT covered (${wordsGrey} of ~${wordsPx} pixels not grey)`, { wordsGrey, wordsPx });
    await ownJudge(t, r, img, `① device ratio ${dpr}`);
  } finally { t.close(); }
}

console.log('② frames of every kind — NOT TAKEN (frame)');
for (const p of ['/object', '/embed', '/iframe-same', '/iframe-other']) {
  const t = await tab(p, B1);
  try { const r = await take(t); ok(!r.ok && r.code === 'picture_unreadable' && r.why === 'frame' && !r.png, `${p}: NOT TAKEN (frame) — no picture`, r); } finally { t.close(); }
}

console.log('③ a page that scrolls sideways (a scroll bar inside the window) at each real ratio — TAKEN with every field covered (r9891)');
for (const B of [B1, B2, B15]) {
  const t = await tab('/wide', B);
  try {
    const b = await t.ev(BOXES);
    const vv = await t.ev('({ h: visualViewport.height, ih: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, ch: document.documentElement.clientHeight })');
    const r = await take(t);
    const img = r.ok ? PNG.decode(r.png) : null;
    const bad = img ? (b.boxes || []).filter((x) => !SHOWN.includes(x.t)).map((x) => uncovered(img, x, r.ratio)).reduce((a, n) => a + n, 0) : 0;
    console.log(`  · ③ MEASURE at device ratio ${B.dpr}: the page ${vv.sw} CSS px wide in a viewport of ${vv.cw}; the visual viewport ${vv.h} px high, innerHeight ${vv.ih}, the layout's client height ${vv.ch} — ${r.ok ? `TAKEN, ${r.width}×${r.height}, ratio ${r.ratio}, ${bad} field pixels uncovered` : said(r)}`);
    ok(r.ok === true && !!img && bad === 0 && (b.boxes || []).filter((x) => !SHOWN.includes(x.t)).length >= 1, `device ratio ${B.dpr}: a page that scrolls sideways (its scroll bar inside the window) is TAKEN, every field covered`, { r: r.ok ? 'taken' : r, bad });
    await ownJudge(t, r, img, `③ device ratio ${B.dpr}`);
  } finally { t.close(); }
}

console.log('⑤ a right-to-left page with a vertical scroll bar (r9896) — where the bar stands, and every field\'s box still covered');
for (const B of [B1, B2]) {
  const t = await tab('/rtl', B);
  try {
    const b = await t.ev(BOXES);
    const geo = await t.ev('({ dir: getComputedStyle(document.documentElement).direction, bar: innerWidth - document.documentElement.clientWidth, htmlLeft: document.documentElement.getBoundingClientRect().left, iw: innerWidth, cw: document.documentElement.clientWidth })');
    const r = await take(t);
    const img = r.ok ? PNG.decode(r.png) : null;
    const rows = img ? (b.boxes || []).map((x) => [x.t, Math.round(x.x), uncovered(img, x, r.ratio)]) : [];
    // where the bar stands, by the picture's own pixels: the empty band's left and right edge columns (white page, a bar is not white)
    const notWhite = (x0, x1) => { let n = 0; if (!img) return -1; for (let y = 0; y < Math.min(img.height, Math.round(200 * r.ratio)); y++) for (let x = Math.max(0, x0); x < Math.min(img.width, x1); x++) { const o = (y * img.width + x) * img.channels; if (img.pixels[o] < 240 || img.pixels[o + 1] < 240 || img.pixels[o + 2] < 240) n++; } return n; };
    const w = img ? img.width : 0, strip = Math.max(1, Math.round(geo.bar * (r.ratio || 1)));
    const left = notWhite(0, strip), right = notWhite(w - strip, w);
    const side = !img ? 'not read' : left > right ? 'the LEFT' : right > left ? 'the RIGHT' : 'neither edge (no bar painted)';
    console.log(`  · ⑤ MEASURE at device ratio ${B.dpr}: direction ${geo.dir}; the bar ${geo.bar} CSS px (innerWidth ${geo.iw}, clientWidth ${geo.cw}), the root's left ${geo.htmlLeft}; by the picture's pixels the bar stands on ${side} (not-white pixels, left strip ${left}, right strip ${right}) — ${said(r)}; fields (kind, left CSS px, uncovered pixels): ${JSON.stringify(rows)}`);
    ok(r.ok === true && rows.length === 3 && rows.every(([, , n]) => n === 0), `device ratio ${B.dpr}: a right-to-left page with its vertical scroll bar on ${side} is TAKEN and every field's box is covered there (no strip of a field bare)`, { r: r.ok ? 'taken' : r, rows });
    await ownJudge(t, r, img, `⑤ device ratio ${B.dpr}`);
  } finally { t.close(); }
}

console.log('⑥ a page that keeps a frame inside a TEMPLATE until a click (r9999) — TAKEN; what the real browser returns for a template, said');
{
  const t = await tab('/template', B2);
  try {
    const d = await t.cdp('DOM.getDocument', { depth: -1, pierce: true }), ft = await t.cdp('Page.getFrameTree');
    const root = d.result && d.result.root;
    const kids = (x) => [...(x.children || []), ...(x.shadowRoots || []), ...(x.contentDocument ? [x.contentDocument] : [])];
    const tpls = []; for (const st = [root].filter(Boolean); st.length;) { const x = st.pop(); if (x.nodeName === 'TEMPLATE') tpls.push(x); for (const c of kids(x)) st.push(c); }
    const inside = (tc) => { const names = []; for (const st = [...kids(tc)]; st.length;) { const y = st.pop(); names.push(y.nodeName); for (const c of kids(y)) st.push(c); } return names; };
    const shape = tpls.map((x) => (x.templateContent ? `a template with its content ${x.templateContent.nodeName} (childNodeCount ${x.templateContent.childNodeCount}; nodes returned inside: ${inside(x.templateContent).join(', ') || 'none'})` : `a template WITHOUT its content (childNodeCount ${x.childNodeCount})`));
    // the walk the follow had — a template's content entered — on this real page
    let entered = 0; for (const st = [root].filter(Boolean); st.length;) { const x = st.pop(); const nm = String(x.nodeName || '').toUpperCase(); if (PIC.FRAME_OWNER_NAMES.includes(nm) || (x.contentDocument && nm !== '#DOCUMENT')) entered++; for (const c of [...kids(x), ...(x.templateContent ? [x.templateContent] : [])]) st.push(c); }
    const pf = PIC.pierceFacts(root);
    console.log(`  · ⑥ MEASURE (r9999): DOM.getDocument (depth -1, pierce) on this Chrome returned ${tpls.length} template node(s): ${shape.join(' · ') || 'none'}; the frame tree's children ${((ft.result && ft.result.frameTree && ft.result.frameTree.childFrames) || []).length}; the walk entering a template's content would count ${entered} frame owner(s); pierceFacts ${JSON.stringify(pf)}`);
    const b = await t.ev(BOXES);
    const r = await take(t);
    const img = r.ok ? PNG.decode(r.png) : null;
    const covered = (b.boxes || []).filter((x) => !SHOWN.includes(x.t));
    const bad = img ? covered.map((x) => uncovered(img, x, r.ratio)).reduce((a, n) => a + n, 0) : -1;
    ok(tpls.length === 2 && pf.owners === 0 && r.ok === true && !!img && covered.length === 3 && bad === 0, `a page holding an iframe and an embed only inside TEMPLATEs (the light tree's, an open shadow root's) is TAKEN at device ratio 2 (${said(r)}), its ${covered.length} fields covered — a page with no frame is never refused as one`, { templates: tpls.length, owners: pf.owners, r: r.ok ? 'taken' : r, bad });
    await ownJudge(t, r, img, '⑥ the template page');
  } finally { t.close(); }
}

console.log('④ the loop — a large page taken while the hub\'s loop is watched');
{
  const t = await tab('/large', B1);
  try {
    const n = await t.ev('document.getElementsByTagName("*").length');
    const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
    const t0 = process.hrtime.bigint();
    const r = await take(t);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    h.disable();
    const worst = h.max / 1e6;
    console.log(`  · ④ MEASURE: ${n} elements; the take ${ms.toFixed(0)} ms (${said(r)}); the hub's loop's worst delay meanwhile ${worst.toFixed(1)} ms (the socket's work, every pierced document and the capture's base64, in the take's worker)`);
    if (n >= 20000 && !r.ok && r.why === 'slow') console.log(`  · ④ SKIP: the large page's size leg — NOT TAKEN by its read's bound (slow) on this machine, never a picture; it judged nothing (the loop's leg below is judged either way)`);
    else ok(n >= 20000 && r.ok === true, `a large page (${n} elements) on the hub's road: taken`, r.ok ? { width: r.width } : r);
    ok(worst < 250, `the hub's loop held at most ${worst.toFixed(1)} ms while it was taken — under the loop's own law (250 ms)`, { worst });
  } finally { t.close(); }
}

report();
