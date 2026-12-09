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
//   ⑦ C6 MEASURE (主开发 r10032 / r10049), a measure only (no product line reads it yet): an object and an embed of each kind (a PNG typed
//      and untyped, an SVG, an HTML page of this site and of another, a PDF, an unknown plugin type, a missing resource with its fallback
//      field, no data) — per element the browser's four facts printed side by side (A the pierce's owner mark, B the frame tree's children
//      by DOM.getFrameOwner, C the attached targets by DOM.getFrameOwner, D the page world's contentWindow) with what was drawn under its
//      box; an iframe of this site and of another as the CONTROLS (a fact that names neither a document is struck); THE LOADING OBJECT,
//      its answer held — the facts and the pixels under its box while it loads, the browser's events, then after it came.
//      C6's RULE JUDGED (主开发 r10078) beside the measure: three more kinds — an HTML document handed as a data address, one as a blob
//      address the page made, a plain-text resource — each must be named by a fact; and THE PRODUCT's taker on every kind page: the PNG
//      (typed and untyped), the unknown plugin, the missing resource and no data TAKEN (a fallback field covered, the suite's own
//      loud-pixel judge); the SVG, the HTML of both sites, the PDF, the three new kinds, the iframe controls and the loading object
//      NOT TAKEN (frame).
//   ⑧ UNIT 2e MEASURE (a) (主开发 r10255), a measure only: each field's role-and-name spec built as the driver's interactive snapshot
//      lists it (the accessibility tree, the nth of a pair in tree order), resolved by the PRODUCT's own bounded lookup
//      (resolveSnapshotRef) — its own node or which; every field kind, two of one name, an open shadow root's.
//   ⑧ UNIT 2e MEASURE (b) (主开发 r10255 (1)), a measure only: each part's box model (DOM.getBoxModel, its border quad) against its
//      own getBoundingClientRect at device ratio 1, 2 and 1.5 — parts in the window, one half in it (the bottom edge), one half past
//      its right edge, one outside it — at the top and again scrolled; each pair's largest gap said, nothing judged but its forming.
//   ⑧ UNIT 2e MEASURE (c) (主开发 r10255 (1)), a measure only: a ref whose box is a field's — each part of a page of fields, its
//      role-and-name spec resolved by the product's own lookup, its box model set against the fields' boxes the PRODUCT's own page read
//      lists (pictureReadSource): IS a field's box, lies INSIDE one, HOLDS one, MEETS one, or apart; every relation said.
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
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r10117): THE ONE SCRUB of the browser's start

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
// ⑦ C6 MEASURE: the resources an object or an embed may hold, each by its own type; the HELD answer (a document that comes late)
const RAW = {};
const HELD = [];
const releaseHeld = () => { for (const r of HELD.splice(0)) { try { r.setHeader('content-type', 'text/html'); r.end(PAGES['/form']); } catch {} } };
const srv = http.createServer((req, res) => { const u = new URL(req.url, 'http://x'); if (u.pathname === '/held.html') { HELD.push(res); return; } const raw = RAW[u.pathname]; if (raw) { res.setHeader('content-type', raw[0]); res.end(raw[1]); return; } const body = PAGES[u.pathname]; if (!body) { res.writeHead(404); res.end(); return; } res.setHeader('content-type', 'text/html'); res.end(body); });
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
PAGES['/iframe-other'] = page(`<p>a frame of another site</p><iframe src="http://localhost:${PORT}/form" width="300" height="80"></iframe>`);
// r9999: frames kept inside TEMPLATEs until a click — a video of another site in the light tree's, an embed in an open shadow root's
PAGES['/template'] = page(`<p id="words">The page's own words</p><input type="text" value="typed beside a template"><textarea>typed lines beside it</textarea><template id="later"><iframe src="http://localhost:${PORT}/form" width="300" height="80"></iframe></template><div id="host"></div><script>
const r = document.getElementById('host').attachShadow({ mode: 'open' }); r.innerHTML = ${JSON.stringify(STYLE + '<input type="email" value="shadow@example.test"><template><embed src="/form" type="text/html" width="300" height="80"></template>')};</script>`);
/** a one-page PDF of a few words (its cross-reference offsets counted here) */
function tinyPdf() {
  const stream = 'BT /F1 18 Tf 20 40 Td (a page of a document) Tj ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 260 120] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let out = '%PDF-1.4\n'; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
RAW['/pic.png'] = ['image/png', PNG.encode({ width: 260, height: 120, channels: 4, pixels: Buffer.alloc(260 * 120 * 4).fill(Buffer.from([0, 170, 0, 255])) })];
RAW['/pic.svg'] = ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="120"><rect width="260" height="120" fill="#0000ff"/><foreignObject x="10" y="10" width="220" height="40"><input xmlns="http://www.w3.org/1999/xhtml" value="typed inside an svg" style="color:#e00;background:#ffe"/></foreignObject></svg>'];
RAW['/doc.pdf'] = ['application/pdf', tinyPdf()];
RAW['/plugin.bin'] = ['application/x-vs-unknown', Buffer.from('not a known plugin')];
RAW['/note.txt'] = ['text/plain', 'a plain text resource the browser draws as a document — typed words in it'];
// r10078: a document handed as a DATA address (an opaque origin of its own) and one as a BLOB address the page makes itself
const C6_DOC_SRC = '<style>input{color:#e00;background:#ffe}</style><input value="typed in a handed document">';
const C6_DATA = `data:text/html,${encodeURIComponent(C6_DOC_SRC)}`;
const C6_BOX = 'width="260" height="120"';
const C6_KINDS = [
  ['png', `<object id="o-png" data="/pic.png" type="image/png" ${C6_BOX}></object><embed id="e-png" src="/pic.png" type="image/png" ${C6_BOX}>`],
  ['png-untyped', `<object id="o-png-untyped" data="/pic.png" ${C6_BOX}></object><embed id="e-png-untyped" src="/pic.png" ${C6_BOX}>`],
  ['svg', `<object id="o-svg" data="/pic.svg" type="image/svg+xml" ${C6_BOX}></object><embed id="e-svg" src="/pic.svg" type="image/svg+xml" ${C6_BOX}>`],
  ['html-same', `<object id="o-html-same" data="/form" type="text/html" ${C6_BOX}></object><embed id="e-html-same" src="/form" type="text/html" ${C6_BOX}>`],
  ['html-other', `<object id="o-html-other" data="http://localhost:${PORT}/form" type="text/html" ${C6_BOX}></object><embed id="e-html-other" src="http://localhost:${PORT}/form" type="text/html" ${C6_BOX}>`],
  ['pdf', `<object id="o-pdf" data="/doc.pdf" type="application/pdf" ${C6_BOX}></object><embed id="e-pdf" src="/doc.pdf" type="application/pdf" ${C6_BOX}>`],
  ['plugin', `<object id="o-plugin" data="/plugin.bin" type="application/x-vs-unknown" ${C6_BOX}><p>no plugin for it</p></object><embed id="e-plugin" src="/plugin.bin" type="application/x-vs-unknown" ${C6_BOX}>`],
  ['missing', `<object id="o-missing" data="/missing.png" type="image/png" ${C6_BOX}><input type="text" value="a fallback field"></object><embed id="e-missing" src="/missing.png" type="image/png" ${C6_BOX}>`],
  ['nodata', `<object id="o-nodata" ${C6_BOX}><input type="text" value="a fallback field"></object><embed id="e-nodata" ${C6_BOX}>`],
  ['data', `<object id="o-data" data="${C6_DATA}" type="text/html" ${C6_BOX}></object><embed id="e-data" src="${C6_DATA}" type="text/html" ${C6_BOX}>`],
  ['blob', `<object id="o-blob" type="text/html" ${C6_BOX}></object><embed id="e-blob" type="text/html" ${C6_BOX}><script>const u = URL.createObjectURL(new Blob([${JSON.stringify(C6_DOC_SRC)}], { type: 'text/html' })); document.getElementById('o-blob').data = u; document.getElementById('e-blob').src = u;</script>`],
  ['text', `<object id="o-text" data="/note.txt" type="text/plain" ${C6_BOX}></object><embed id="e-text" src="/note.txt" type="text/plain" ${C6_BOX}>`],
  ['control', `<iframe id="c-same" src="/form" ${C6_BOX}></iframe><iframe id="c-other" src="http://localhost:${PORT}/form" ${C6_BOX}></iframe>`],
];
for (const [k, body] of C6_KINDS) PAGES[`/c6-${k}`] = page(`<div id="m">${body}</div>`);
PAGES['/c6-held'] = page('<div id="slot"></div>');
// unit 2e MEASURE (a) (r10255): named fields (two of ONE name), an open shadow root's, a button beside them
// unit 2e MEASURE (c) (r10255): named fields of each kind, buttons that the page read counts as fields, parts inside an editable
// region, a group holding a field, a button beside, one laid over a field's corner
PAGES['/fieldrefs'] = page(`<input id="c-name" aria-label="Your name" value="typed name"><input id="c-check" type="checkbox" aria-label="Remember me"><select id="c-country" aria-label="Country"><option>One</option><option>Two</option></select><input id="c-search" type="search" aria-label="Search the site" value="find"><input id="c-range" type="range" aria-label="Volume"><br><textarea id="c-notes" aria-label="Notes">typed notes</textarea><button id="c-over" style="position:absolute;margin:0">Over the corner</button><br><input id="c-ibutton" type="button" value="Send it"><input id="c-isubmit" type="submit" value="Submit it"><button id="c-button">Apart</button><div id="c-editor" contenteditable="true" role="textbox" aria-label="Editor" style="width:300px;padding:8px">Some typed words <a id="c-elink" href="#x">Inside link</a> <button id="c-ebutton" type="button">Bold</button></div><fieldset id="c-group"><legend>Address</legend><input id="c-street" aria-label="Street" value="typed street"></fieldset><script>const t = document.getElementById('c-notes').getBoundingClientRect(), o = document.getElementById('c-over'); o.style.left = (t.right + scrollX - 20) + 'px'; o.style.top = (t.bottom + scrollY - 12) + 'px';</script>`);
// unit 2e MEASURE (b) (r10255): parts in the window, one half in it at the bottom, one half past its right edge, one outside it
PAGES['/boxes'] = page(`<p id="words">The page's own words</p><input id="b-top" aria-label="Top field" value="top"><textarea id="b-area" aria-label="An area">area</textarea><input id="b-half" aria-label="Half in the window" value="half" style="position:absolute;left:20px;width:200px;height:40px;margin:0"><input id="b-right" aria-label="Half past the right edge" value="right" style="position:absolute;top:160px;width:200px;height:40px;margin:0"><input id="b-out" aria-label="Outside the window" value="out" style="position:absolute;left:20px;top:3000px;width:200px;height:40px;margin:0"><script>document.getElementById('b-half').style.top = (innerHeight - 20) + 'px'; document.getElementById('b-right').style.left = (innerWidth - 100) + 'px';</script>`);
PAGES['/refs'] = page(`<p id="words">The page's own words</p><label>Name <input type="text" value="typed name one"></label><label>Name <input type="text" value="typed name two"></label><input type="search" aria-label="Search the site" value="find me"><input type="password" aria-label="Your password" value="hunter2secret"><textarea aria-label="A note">typed lines</textarea><select aria-label="A choice"><option>chosen option</option></select><div contenteditable="true" aria-label="An editor" style="display:inline-block;width:160px;height:24px">an editable region</div><button>Go</button><div id="host"></div><script>
const r = document.getElementById('host').attachShadow({ mode: 'open' }); r.innerHTML = ${JSON.stringify(STYLE + '<input type="email" aria-label="Inside the shadow" value="shadow@example.test">')};</script>`);
// r9854: A REAL DEVICE RATIO, as a holder's page has it — one Chrome a ratio (its window 600 × 900, its device scale its own: the
// browser's switch, never a session's emulation — the taker captures on a session of ITS own, where another session's emulation does
// not govern the capture: the first reading refused every page by the ratio)
const browsers = [];
// 主开发 r10117 (the scrub judge at the train's tip): every Chrome of this suite starts through the ONE scrub — driverEnv with a temp
// folder, a runtime folder and a home of the run's own (never the session's bus, displays, runtime or temp folder); no debt row
const RUN = scratch('picture-real-run');
const RUN_TMP = path.join(RUN, 'tmp');
const RUN_XDG = path.join(RUN, 'xr');
const CHROME_HOME = path.join(RUN, 'chrome-home');
for (const d of [RUN_TMP, RUN_XDG, CHROME_HOME]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
async function launch(dpr) {
  const port = await freePort(), dir = scratch(`picture-real-chrome-${String(dpr).replace('.', 'p')}`);   // the scratch helper's own alphabet: lower-case letters, digits, hyphens (1.5 ⇒ 1p5)
  const { child } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--window-size=600,900', `--force-device-scale-factor=${dpr}`, `--user-data-dir=${dir}`, 'about:blank'], { suite: 'test-browser-picture-real', env: driverEnv({ ...process.env }, { roots: [RUN], tmp: RUN_TMP, xdg: RUN_XDG, home: CHROME_HOME, runnerNames: false }) });
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const b = { dpr, port, dir, child, ws: version.webSocketDebuggerUrl };
  browsers.push(b);
  return b;
}
const cleanup = () => { releaseHeld(); for (const b of browsers) { try { b.child.kill('SIGKILL'); } catch {} try { fs.rmSync(b.dir, { recursive: true, force: true }); } catch {} } try { fs.rmSync(RUN, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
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
    let entered = 0; for (const st = [root].filter(Boolean); st.length;) { const x = st.pop(); const nm = String(x.nodeName || '').toUpperCase(); if ([...PIC.FRAME_OWNER_NAMES, ...PIC.DOC_HOLDER_NAMES].includes(nm) || (x.contentDocument && nm !== '#DOCUMENT')) entered++; for (const c of [...kids(x), ...(x.templateContent ? [x.templateContent] : [])]) st.push(c); }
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

// ⑦ C6 MEASURE (主开发 r10032 / r10049) — what tells a document from a picture in an object or an embed, by the browser's own facts; a
// MEASURE only (no product line reads it yet): per element the four facts side by side and what was drawn under its box; the iframe
// controls (a fact that cannot name a frame a document is struck); the loading object with its answer held.
/** a session of this suite's own on the browser's endpoint, the taker's own way (flatten; Page events and the auto-attach on) */
async function sessionOn(b, targetId) {
  const ws = new WebSocket(b.ws, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  let seq = 0, sid = null; const pend = new Map(), events = [], t0 = Date.now();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method && sid && m.sessionId === sid) events.push({ at: Date.now() - t0, method: m.method, params: m.params || {} }); });
  const raw = (method, params, sessionId) => new Promise((r) => { const id = ++seq; const timer = setTimeout(() => { pend.delete(id); r({ error: { message: 'no answer in 3 s' } }); }, 3000); pend.set(id, (m) => { clearTimeout(timer); r(m); }); ws.send(JSON.stringify({ id, method, params: params || {}, ...(sessionId ? { sessionId } : {}) })); });
  const at = await raw('Target.attachToTarget', { targetId, flatten: true });
  sid = at.result ? at.result.sessionId : null;
  const call = (method, params) => raw(method, params, sid);
  await call('Page.enable'); await call('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  return { call, events, now: () => Date.now() - t0, close: () => { try { ws.close(); } catch {} } };
}
/** the pixels under a box (device ratio 1), by colour: white, the fields' loud red, the PNG's green, the SVG's blue, other */
function c6Colours(img, box) {
  const c = { white: 0, loud: 0, green: 0, blue: 0, other: 0 };
  if (!img || !box) return c;
  const x0 = Math.max(0, Math.ceil(box.x)), y0 = Math.max(0, Math.ceil(box.y)), x1 = Math.min(img.width, Math.floor(box.x + box.w)), y1 = Math.min(img.height, Math.floor(box.y + box.h));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * img.width + x) * img.channels, r = img.pixels[o], g = img.pixels[o + 1], bl = img.pixels[o + 2]; if (r >= 240 && g >= 240 && bl >= 240) c.white++; else if (r >= 180 && g <= 70 && bl <= 70) c.loud++; else if (g >= 140 && r <= 60 && bl <= 60) c.green++; else if (bl >= 180 && r <= 60 && g <= 60) c.blue++; else c.other++; }
  return c;
}
/** THE FOUR FACTS for each element id: A the pierce's owner mark (a frameId other than the top's), B the frame tree's children by
 *  DOM.getFrameOwner, C the attached targets (an iframe-type target's owner by DOM.getFrameOwner), D the page world (contentWindow) */
async function c6Facts(s, ids) {
  const ft = await s.call('Page.getFrameTree');
  const tree = ft.result && ft.result.frameTree;
  const top = tree && tree.frame ? tree.frame.id : null;
  const kidsOf = (n) => (n.childFrames || []).flatMap((c) => [c, ...kidsOf(c)]);
  const kids = tree ? kidsOf(tree) : [];
  const doc = await s.call('DOM.getDocument', { depth: -1, pierce: true });
  const node = {};
  for (const st = [doc.result && doc.result.root].filter(Boolean); st.length;) { const x = st.pop(); const a = x.attributes || []; for (let i = 0; i < a.length; i += 2) if (a[i] === 'id' && ids.includes(a[i + 1])) node[a[i + 1]] = x; for (const c of [...(x.children || []), ...(x.shadowRoots || []), ...(x.contentDocument ? [x.contentDocument] : [])]) st.push(c); }
  const treeOwners = [];
  for (const k of kids) { const o = await s.call('DOM.getFrameOwner', { frameId: k.frame.id }); treeOwners.push({ url: k.frame.url, mime: k.frame.mimeType, backend: o.result ? o.result.backendNodeId : null, error: o.error ? o.error.message : null }); }
  const attached = [];
  for (const e of s.events.filter((x) => x.method === 'Target.attachedToTarget')) { const ti = e.params.targetInfo || {}; const o = ti.type === 'iframe' ? await s.call('DOM.getFrameOwner', { frameId: ti.targetId }) : null; attached.push({ type: ti.type, url: ti.url, at: e.at, backend: o && o.result ? o.result.backendNodeId : null, error: o && o.error ? o.error.message : null }); }
  const dv = await s.call('Runtime.evaluate', { expression: `(${JSON.stringify(ids)}).map((id) => { const el = document.getElementById(id); if (!el) return [id, null]; const r = el.getBoundingClientRect(); let svg; try { svg = typeof el.getSVGDocument === 'function' ? el.getSVGDocument() !== null : 'no method'; } catch (e) { svg = 'threw ' + e.name; } return [id, { cw: 'contentWindow' in el ? el.contentWindow !== null : 'no property', cd: 'contentDocument' in el ? el.contentDocument !== null : 'no property', svg, box: { x: r.left, y: r.top, w: r.width, h: r.height } }]; })`, returnByValue: true });
  const world = Object.fromEntries((dv.result && dv.result.result && dv.result.result.value) || []);
  await s.call('Page.bringToFront');   // test-ci-gate §2o: the page measured is the page in front at its capture (the suite opens a page a kind)
  const shot = await s.call('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
  const img = shot.result && shot.result.data ? PNG.decode(Buffer.from(shot.result.data, 'base64')) : null;
  const rows = ids.map((id) => {
    const n = node[id] || null, d = world[id] || null, be = n ? n.backendNodeId : null;
    const tb = treeOwners.filter((o) => be && o.backend === be), ca = attached.filter((o) => be && o.backend === be);
    return {
      id, aDoc: !!(n && n.frameId && n.frameId !== top), bDoc: tb.length > 0, cDoc: ca.length > 0, dDoc: !!(d && d.cw === true),
      A: n ? `${n.frameId ? (n.frameId === top ? 'the top\'s own frame id' : 'a frame id of its own') : 'no frame id'}${n.contentDocument ? ', its document in the pierce' : ''}` : 'no node',
      B: tb.length ? `owner of ${tb.map((o) => `${o.mime || '?'} ${String(o.url).slice(0, 48)}`).join(' + ')}` : 'owner of none',
      C: ca.length ? `owner of ${ca.map((o) => `${o.type} ${String(o.url).slice(0, 48)}`).join(' + ')}` : 'owner of none',
      D: d ? `contentWindow ${d.cw}, contentDocument ${d.cd}, svg document ${d.svg}` : 'no element',
      drawn: d && img ? c6Colours(img, d.box) : null,
    };
  });
  return { rows, treeOwners, attached, failed: [...treeOwners, ...attached].filter((o) => o.error).map((o) => `${String(o.url).slice(0, 40)} ${o.error}`), shot: !!img };
}
const c6Say = (label, f) => {
  for (const r of f.rows) console.log(`  · C6 MEASURE ${label} ${r.id} — A (the pierce's owner mark) ${r.A}; B (the frame tree) ${r.B}; C (the attach word) ${r.C}; D (the page world) ${r.D}; drawn under its box ${JSON.stringify(r.drawn)}`);
  console.log(`    ${label}: the frame tree's children ${f.treeOwners.length} (${f.treeOwners.map((o) => `${o.mime || '?'} ${String(o.url).slice(0, 48)}`).join(' + ') || 'none'}); attached targets ${f.attached.length} (${f.attached.map((o) => `${o.type} ${String(o.url).slice(0, 48)}`).join(' + ') || 'none'}); a fact's call that failed: ${f.failed.join('; ') || 'none'}; the capture ${f.shot ? 'read' : 'NOT read'}`);
};
const c6Facts4 = (r) => ['A', 'B', 'C', 'D'].filter((F) => r && r[`${F.toLowerCase()}Doc`]);
/** the kinds no fact named at dd2d4f25a — the page's, TAKEN (r10078); every other kind page is NOT TAKEN */
const C6_TAKEN = ['png', 'png-untyped', 'plugin', 'missing', 'nodata'];

console.log('⑦ C6 MEASURE (r10032 / r10049): an object and an embed of each kind, and the iframe controls — a document or a picture, by the browser\'s own facts');
{
  const says = {};
  for (const [k] of C6_KINDS) {
    const ids = k === 'control' ? ['c-same', 'c-other'] : [`o-${k}`, `e-${k}`];
    const t = await tab(`/c6-${k}`, B1);
    let s = null;
    try {
      s = await sessionOn(B1, t.id); await sleep(200); const f = await c6Facts(s, ids); c6Say(k, f); for (const r of f.rows) says[r.id] = r;
      s.close(); s = null;
      // C6's RULE (r10078): THE PRODUCT's taker on the same page — a kind no fact names is the page's and TAKEN, any other NOT TAKEN
      const b = await t.ev(BOXES);
      const r = await take(t);
      const img = r.ok ? PNG.decode(r.png) : null;
      if (C6_TAKEN.includes(k)) {
        const bad = img ? (b.boxes || []).filter((x) => !SHOWN.includes(x.t)).map((x) => uncovered(img, x, r.ratio)).reduce((a, n) => a + n, 0) : -1;
        ok(r.ok === true && bad === 0, `C6 ${k}: an object and an embed no fact names (${ids.map((id) => `${id} ${c6Facts4(says[id]).join('+') || 'no fact'}`).join(', ')}) — TAKEN (${said(r)}), every fallback field covered`, { r: r.ok ? 'taken' : r, bad });
        await ownJudge(t, r, img, `⑦ C6 ${k}`);
      } else ok(!r.ok && r.code === 'picture_unreadable' && r.why === 'frame' && !r.png, `C6 ${k}: ${ids.map((id) => `${id} a document by ${c6Facts4(says[id]).join('+') || 'NO fact'}`).join(', ')} — NOT TAKEN (frame), no picture`, r);
    } finally { if (s) s.close(); t.close(); }
  }
  // r10078: the three more kinds — a data address, a blob address the page made, a plain-text resource — each must be NAMED by a fact
  const more = ['o-data', 'e-data', 'o-blob', 'e-blob', 'o-text', 'e-text'].map((id) => [id, c6Facts4(says[id]), says[id] ? says[id].drawn : null]);
  console.log(`  · C6 MEASURE THE THREE MORE KINDS (r10078): ${more.map(([id, f, d]) => `${id} a document by ${f.join('+') || 'NO fact'}, drawn ${JSON.stringify(d)}`).join(' · ')}`);
  ok(more.every(([, f]) => f.length > 0), 'r10078: a document handed as a data address, one as a blob address the page made, and a plain-text resource — each as an object and an embed — is NAMED by at least one of the browser\'s facts (else the rule is not safe as stated)', more);
  const ctl = [says['c-same'], says['c-other']];
  const struck = ['A', 'B', 'C', 'D'].filter((F) => !ctl.some((r) => c6Facts4(r).includes(F)));
  console.log(`  · C6 MEASURE THE CONTROLS (r10049 (1)): this site's iframe a document by ${c6Facts4(ctl[0]).join(' ') || 'NO fact'}; another site's by ${c6Facts4(ctl[1]).join(' ') || 'NO fact'} — a fact that named NEITHER control a document is struck: ${struck.join(', ') || 'none'}`);
  console.log(`  · C6 MEASURE the kinds, a document by: ${Object.values(says).filter((r) => !r.id.startsWith('c-')).map((r) => `${r.id} ${c6Facts4(r).join('+') || 'none'}`).join(' · ')}`);
  ok(ctl.every((r) => c6Facts4(r).length > 0), 'C6 measure formed: each iframe control (this site, another site) is named a document by at least one of the browser\'s facts', ctl.map((r) => (r ? { id: r.id, facts: c6Facts4(r) } : null)));
}

console.log('⑦ C6 MEASURE — THE LOADING OBJECT (r10049 (3)): its answer held — each fact and the pixels under each box while it loads, then after it came');
{
  const t = await tab('/c6-held', B1);
  let s = null;
  try {
    s = await sessionOn(B1, t.id);
    const ids = ['h-o', 'h-e', 'h-x'];
    const ins = s.now();
    await s.call('Runtime.evaluate', { expression: `document.getElementById('slot').innerHTML = ${JSON.stringify(`<object id="h-o" data="/held.html" type="text/html" ${C6_BOX}></object><embed id="h-e" src="/held.html" type="text/html" ${C6_BOX}><object id="h-x" data="http://localhost:${PORT}/held.html" type="text/html" ${C6_BOX}></object>`)}; true` });
    await sleep(500);
    const waiting = HELD.length;
    const f1 = await c6Facts(s, ids); c6Say('loading (the answer held)', f1);
    const held = await take(t);   // THE PRODUCT's taker while the answer is held
    const rel = s.now(); releaseHeld();
    await sleep(1000);
    const f2 = await c6Facts(s, ids); c6Say('after the answer came', f2);
    const ev = s.events.filter((e) => /^(Page\.frame(Attached|Navigated|Detached|StartedLoading)|Target\.(attachedToTarget|detachedFromTarget))$/.test(e.method)).map((e) => `${e.method} ${e.at < rel ? `+${e.at - ins} ms after the insert` : `+${e.at - rel} ms after the release`}`);
    const loud = (f) => f.rows.reduce((a, r) => a + (r.drawn ? r.drawn.loud : 0), 0);
    ok(!held.ok && held.code === 'picture_unreadable' && held.why === 'frame' && !held.png, 'C6 (r10078): a page whose object is still LOADING (its answer held) — NOT TAKEN (frame): its frame stands from the insert', held);
    console.log(`  · C6 MEASURE the loading object: ${waiting} answer(s) held while it loaded; the browser's frame and attach events — ${ev.join('; ') || 'none'}; the late document's loud pixels under the three boxes at the capture WHILE it loaded ${loud(f1)}, after it came ${loud(f2)}`);
    ok(waiting >= 1 && loud(f2) > 0, 'C6 measure formed: an answer was held while the objects loaded, and the late document once it came drew its loud field under a box (the pixels read while it loaded have their control)', { waiting, before: loud(f1), after: loud(f2) });
  } finally { if (s) s.close(); t.close(); }
}

// ⑧ UNIT 2e, MEASURE (a) (主开发 r10255 (1), one at a time — its numbers to the coordinator before any product line stands on it): a ref's
// role-and-name spec, built as the driver's interactive snapshot lists it (the page's accessibility tree: role, name, the nth of that
// role-and-name in tree order — src/browser-verbs.js parseSnapshotRefs' own counting), resolved to its node by the PRODUCT's own
// bounded lookup (src/server/browser-login-fill.js resolveSnapshotRef, the fills' on-demand road) — each field's own node, or which
console.log('⑧ unit 2e MEASURE (a) (r10255): a ref\'s role-and-name spec resolved to its node by the product\'s own bounded lookup — every field kind, an open shadow root\'s, two fields of one name');
{
  const LF = require(path.join(repo, 'src/server/browser-login-fill.js'));
  const FIELD_NAMES = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'];
  for (const pg of ['/refs', '/fields']) {
    const t = await tab(pg, B1);
    let s = null;
    try {
      s = await sessionOn(B1, t.id);
      const doc = await s.call('DOM.getDocument', { depth: -1, pierce: true });
      const want = [];   // the fields in document order (the light tree, then an open shadow root's), each with its own backend node
      const attrOf = (x, k) => { const a = x.attributes || []; for (let i = 0; i < a.length; i += 2) if (a[i] === k) return a[i + 1]; return null; };
      const visit = (x) => {
        if (!x || typeof x !== 'object') return;
        const nm = String(x.nodeName || '').toUpperCase();
        if (FIELD_NAMES.includes(nm) || attrOf(x, 'contenteditable') === 'true') want.push({ bid: x.backendNodeId, tag: nm.toLowerCase(), type: nm === 'INPUT' ? (attrOf(x, 'type') || 'text') : null });
        for (const c of x.children || []) visit(c);
        for (const sr of x.shadowRoots || []) if (sr.shadowRootType === 'open') visit(sr);
      };
      visit(doc.result && doc.result.root);
      // the accessibility tree as the driver reads it: each non-ignored node's role and name, the nth of that pair in tree order
      const ax = await s.call('Accessibility.getFullAXTree', {});
      const seen = new Map(), spec = new Map();
      for (const n of (ax.result && ax.result.nodes) || []) {
        if (n.ignored) continue;
        const role = n.role && typeof n.role.value === 'string' ? n.role.value.toLowerCase().trim() : '';
        if (!role) continue;
        const name = String((n.name && n.name.value) || '').replace(/\s+/g, ' ').trim(), key = `${role}\u0000${name}`, nth = seen.get(key) || 0;
        seen.set(key, nth + 1);
        if (n.backendDOMNodeId && !spec.has(n.backendDOMNodeId)) spec.set(n.backendDOMNodeId, { role, name, nth });
      }
      const rows = [];
      for (const [i, f] of want.entries()) {
        const sp = spec.get(f.bid) || null;
        const rr = sp ? await LF.resolveSnapshotRef({ wsUrl: B1.ws, targetId: t.id, parsedRef: { ref: `@e${i + 1}`, ...sp } }) : null;
        rows.push({ f, sp, got: rr && rr.ok && rr.entry ? rr.entry.backendNodeId : null, why: rr && !rr.ok ? `${rr.reason || rr.code}` : null });
      }
      const own = rows.filter((r) => r.got === r.f.bid).length;
      console.log(`  · ⑧ MEASURE (a) ${pg}: ${rows.length} fields — ${rows.map((r) => `${r.f.tag}${r.f.type ? ' ' + r.f.type : ''} ${r.sp ? `«${r.sp.role}» «${r.sp.name.slice(0, 28)}» nth ${r.sp.nth} → ${r.got === r.f.bid ? 'its OWN node' : r.got ? `ANOTHER node (${r.got}, its own ${r.f.bid})` : `NOT resolved (${r.why})`}` : 'NO accessibility node'}`).join(' · ')} — resolved to its own node ${own} of ${rows.length}`);
      ok(rows.length >= 6 && rows.every((r) => !!r.sp), `⑧ measure (a) formed on ${pg}: ${rows.length} fields, each with its accessibility node (a spec to resolve)`, rows.filter((r) => !r.sp).map((r) => r.f));
    } finally { if (s) s.close(); t.close(); }
  }
}

// ⑧ UNIT 2e, MEASURE (b) (主开发 r10255 (1), one at a time — its numbers to the coordinator before any product line stands on it): a part's box as
// the browser's own box model gives it (DOM.getBoxModel by the node's backend id: its border quad) against the page's own
// getBoundingClientRect, at each device ratio this suite launches (1, 2, 1.5): in which units, from which edge, and whether the two
// part ways when a part is half in the window, past its edge or outside it, or when the page is scrolled. A measure only: it says the
// numbers; its one leg is that every reading formed.
console.log('⑧ unit 2e MEASURE (b) (r10255): each part\'s box model against its own getBoundingClientRect, at device ratio 1, 2 and 1.5 — in the window, half in it, past its edge, outside it, at the top and scrolled');
{
  const IDS = ['b-top', 'b-area', 'b-half', 'b-right', 'b-out'];
  const f2 = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 100) / 100 : n);
  for (const B of [B1, B2, B15]) {
    const t = await tab('/boxes', B);
    let s = null;
    try {
      s = await sessionOn(B, t.id);
      const doc = await s.call('DOM.getDocument', { depth: -1, pierce: true });
      const bidOf = new Map();
      const attrOf = (x, k) => { const a = x.attributes || []; for (let i = 0; i < a.length; i += 2) if (a[i] === k) return a[i + 1]; return null; };
      const visit = (x) => { if (!x || typeof x !== 'object') return; const id = attrOf(x, 'id'); if (id && IDS.includes(id)) bidOf.set(id, x.backendNodeId); for (const c of x.children || []) visit(c); };
      visit(doc.result && doc.result.root);
      const read = async (at) => {
        const pv = await t.ev('({ dpr: devicePixelRatio, iw: innerWidth, ih: innerHeight, sx: scrollX, sy: scrollY, vv: visualViewport ? visualViewport.scale : null })');
        const lm = await s.call('Page.getLayoutMetrics', {});
        const vvm = lm.result && lm.result.cssVisualViewport ? lm.result.cssVisualViewport : null;
        const rows = [];
        for (const id of IDS) {
          const rc = await t.ev(`(() => { const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
          const bm = bidOf.has(id) ? await s.call('DOM.getBoxModel', { backendNodeId: bidOf.get(id) }) : null;
          const q = bm && bm.result && bm.result.model ? bm.result.model.border : null;
          const box = Array.isArray(q) && q.length === 8 ? { x: Math.min(q[0], q[2], q[4], q[6]), y: Math.min(q[1], q[3], q[5], q[7]), w: Math.max(q[0], q[2], q[4], q[6]) - Math.min(q[0], q[2], q[4], q[6]), h: Math.max(q[1], q[3], q[5], q[7]) - Math.min(q[1], q[3], q[5], q[7]) } : null;
          const gap = rc && box ? Math.max(Math.abs(box.x - rc.x), Math.abs(box.y - rc.y), Math.abs(box.w - rc.w), Math.abs(box.h - rc.h)) : null;
          const where = !rc ? '?' : (rc.y >= pv.ih || rc.x >= pv.iw || rc.y + rc.h <= 0 || rc.x + rc.w <= 0) ? 'outside' : (rc.y + rc.h > pv.ih || rc.x + rc.w > pv.iw || rc.y < 0 || rc.x < 0) ? 'half in' : 'in';
          rows.push({ id, where, rc, box, gap, err: bm && bm.error ? bm.error.message : (bidOf.has(id) ? null : 'no backend node') });
        }
        console.log(`  · ⑧ MEASURE (b) ratio ${B.dpr} ${at}: page ratio ${pv.dpr}, window ${pv.iw}×${pv.ih}, scrolled ${f2(pv.sx)},${f2(pv.sy)}, page scale ${f2(pv.vv)}, metrics scale ${vvm ? f2(vvm.scale) : '?'} (metrics window ${vvm ? `${f2(vvm.clientWidth)}×${f2(vvm.clientHeight)} at ${f2(vvm.pageX)},${f2(vvm.pageY)}` : '?'}) — ${rows.map((r) => `${r.id} ${r.where}: rect ${r.rc ? `${f2(r.rc.x)},${f2(r.rc.y)} ${f2(r.rc.w)}×${f2(r.rc.h)}` : '?'} box ${r.box ? `${f2(r.box.x)},${f2(r.box.y)} ${f2(r.box.w)}×${f2(r.box.h)}` : `NONE (${r.err || '?'})`} gap ${r.gap === null ? '?' : f2(r.gap)}`).join(' | ')}`);
        return rows;
      };
      const top = await read('at the top');
      await t.ev('window.scrollTo(0, 50)'); await sleep(150);
      const down = await read('scrolled 50');
      ok([...top, ...down].every((r) => !!r.rc && (!!r.box || !!r.err)), `⑧ measure (b) formed at ratio ${B.dpr}: ${IDS.length} parts read twice (at the top, scrolled), each a rect and a box model or its error`, [...top, ...down].filter((r) => !r.rc || (!r.box && !r.err)).map((r) => r.id));
    } finally { if (s) s.close(); t.close(); }
  }
}

// ⑧ UNIT 2e, MEASURE (c) (主开发 r10255 (1), one at a time — its numbers to the coordinator before any product line stands on it): A REF WHOSE BOX
// IS A FIELD's. Each part of /fieldrefs: its role-and-name spec as the driver's list counts it (the accessibility tree, the nth of a pair
// in tree order — measure (a)'s counting), resolved by the PRODUCT's own lookup (resolveSnapshotRef), its node's box model (measure (b):
// the rect's own numbers); the fields' boxes as the PRODUCT's own page read lists them (src/browser-peer-picture.js pictureReadSource,
// the one the cover reads). Each part's relation said — IS a field's box, lies INSIDE one, HOLDS one, MEETS one, or apart — with the
// part's own spec, and a part the lookup cannot resolve or the law would not picture (no name, the generic role) said as that. A
// measure only: its one leg is that every reading formed.
console.log('⑧ unit 2e MEASURE (c) (r10255): a ref whose box is a field\'s — each part\'s box against the fields\' boxes the product\'s own page read lists');
{
  const LF = require(path.join(repo, 'src/server/browser-login-fill.js'));
  const P = require(path.join(repo, 'src/browser-peer-picture.js'));
  const IDS = ['c-name', 'c-check', 'c-country', 'c-search', 'c-range', 'c-notes', 'c-over', 'c-ibutton', 'c-isubmit', 'c-button', 'c-editor', 'c-elink', 'c-ebutton', 'c-group', 'c-street'];
  const f2 = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 100) / 100 : n);
  const t = await tab('/fieldrefs', B1);
  let s = null;
  try {
    s = await sessionOn(B1, t.id);
    const doc = await s.call('DOM.getDocument', { depth: -1, pierce: true });
    const bidOf = new Map();
    const attrOf = (x, k) => { const a = x.attributes || []; for (let i = 0; i < a.length; i += 2) if (a[i] === k) return a[i + 1]; return null; };
    const visit = (x) => { if (!x || typeof x !== 'object') return; const id = attrOf(x, 'id'); if (id && IDS.includes(id)) bidOf.set(id, x.backendNodeId); for (const c of x.children || []) visit(c); };
    visit(doc.result && doc.result.root);
    const ax = await s.call('Accessibility.getFullAXTree', {});
    const seen = new Map(), spec = new Map();
    for (const n of (ax.result && ax.result.nodes) || []) {
      if (n.ignored) continue;
      const role = n.role && typeof n.role.value === 'string' ? n.role.value.toLowerCase().trim() : '';
      if (!role) continue;
      const name = String((n.name && n.name.value) || '').replace(/\s+/g, ' ').trim(), key = `${role}\u0000${name}`, nth = seen.get(key) || 0;
      seen.set(key, nth + 1);
      if (n.backendDOMNodeId && !spec.has(n.backendDOMNodeId)) spec.set(n.backendDOMNodeId, { role, name, nth });
    }
    const read = await t.ev(P.pictureReadSource());
    const fields = read && Array.isArray(read.fields) ? read.fields : [];
    const E = 0.5;
    const inside = (a, b) => a.x >= b.x - E && a.y >= b.y - E && a.x + a.w <= b.x + b.w + E && a.y + a.h <= b.y + b.h + E;
    const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const rel = (box) => {
      const out = [];
      fields.forEach((f, i) => {
        const fb = f.box, tag = `f${i} ${f.kind}${f.type ? ' ' + f.type : ''}`;
        if (inside(box, fb) && inside(fb, box)) out.push(`IS ${tag}`);
        else if (inside(box, fb)) out.push(`INSIDE ${tag}`);
        else if (inside(fb, box)) out.push(`HOLDS ${tag}`);
        else if (meets(box, fb)) out.push(`MEETS ${tag}`);
      });
      return out.length ? out.join(', ') : 'apart';
    };
    const rows = [];
    for (const [i, id] of IDS.entries()) {
      const bid = bidOf.get(id), sp = bid ? spec.get(bid) || null : null;
      const law = !sp ? 'no accessibility node' : sp.role === 'generic' ? 'the generic role' : !sp.name ? 'no name' : null;
      const rr = sp ? await LF.resolveSnapshotRef({ wsUrl: B1.ws, targetId: t.id, parsedRef: { ref: `@e${i + 1}`, ...sp } }) : null;
      const got = rr && rr.ok && rr.entry ? rr.entry.backendNodeId : null;
      const bm = got ? await s.call('DOM.getBoxModel', { backendNodeId: got }) : null;
      const q = bm && bm.result && bm.result.model ? bm.result.model.border : null;
      const box = Array.isArray(q) && q.length === 8 ? { x: Math.min(q[0], q[2], q[4], q[6]), y: Math.min(q[1], q[3], q[5], q[7]), w: Math.max(q[0], q[2], q[4], q[6]) - Math.min(q[0], q[2], q[4], q[6]), h: Math.max(q[1], q[3], q[5], q[7]) - Math.min(q[1], q[3], q[5], q[7]) } : null;
      rows.push({ id, sp, law, own: got === bid, got, box, rel: box ? rel(box) : null, why: rr && !rr.ok ? `${rr.reason || rr.code}` : (bm && bm.error ? bm.error.message : null) });
    }
    console.log(`  · ⑧ MEASURE (c) the page read's fields: ${fields.length} — ${fields.map((f, i) => `f${i} ${f.kind}${f.type ? ' ' + f.type : ''} ${f2(f.box.x)},${f2(f.box.y)} ${f2(f.box.w)}×${f2(f.box.h)}`).join(' | ')}`);
    for (const r of rows) console.log(`  · ⑧ MEASURE (c) ${r.id}: ${r.sp ? `«${r.sp.role}» «${r.sp.name.slice(0, 28)}» nth ${r.sp.nth}` : 'no spec'}${r.law ? ` (the law would not picture it: ${r.law})` : ''} → ${r.got ? `${r.own ? 'its OWN node' : `ANOTHER node (${r.got})`}, box ${f2(r.box && r.box.x)},${f2(r.box && r.box.y)} ${f2(r.box && r.box.w)}×${f2(r.box && r.box.h)} — ${r.rel}` : `NOT RESOLVED (${r.why || '?'})`}`);
    ok(rows.length === IDS.length && fields.length >= 8 && rows.every((r) => !!r.sp && (!!r.box || !!r.why)), `⑧ measure (c) formed: ${IDS.length} parts each with its spec and a box or its reason, against the page read's ${fields.length} fields`, rows.filter((r) => !r.sp || (!r.box && !r.why)).map((r) => r.id));
  } finally { if (s) s.close(); t.close(); }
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
