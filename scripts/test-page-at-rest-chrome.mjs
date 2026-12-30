#!/usr/bin/env node
// lane bl-design (主开发 r19464 / r19539, the owner's wish: a page that nobody touches is left alone, and a blink draws no more than itself): WHAT A BLINK COSTS, read off the browser's own
// trace. One static page over the tree's real sheets (style.css, viewers.css, chat.css) with the product's own class names: windows, a taskbar tile, a tab, a desktop's square, the phone's row.
// Counted over a rest: the pictures the page asks for and those that are drawn, the frames of the page's own thread, what is painted anew, and THE AREA that each picture draws anew.
//   ① nothing waits: the page asks for no picture; a word that changes is seen by the same counters
//   ② a waiting and a working conversation on a desktop that is not on show (the marks are view-visibility.js windowMarks' own): their signs are listed as running, and the browser asks for no
//      picture for them by itself, so the sheets need no line that stops them; shown, the same two ask for pictures
//   ③ EACH SIGN THAT BLINKS ON SHOW DRAWS ITS OWN BOX ANEW AND NO MORE, painting nothing: on an ordinary page and on one of the size of a large screen. Printed beside it: what several signs at
//      once draw, and the bar of a window that fills the page. RED: the same tile whose blink is a colour of the tile itself: the page's own thread paints it at every picture
//   ④ what the pointer lights shows its last colour in the very first picture, and fades when the pointer leaves; RED: the sheet without its one
//      place for that. A switch of desktops starts no fade of `visibility`; RED: the shared value moves «all»
// The numbers are printed at every run. No hub, no conversation, no vendor.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, anchored, ONBOARDED_SOURCE, CHROME_QUIET, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a browser's start
import { launchChrome, waitBrowserTarget } from './cdp-page-target.mjs';   // the one door of a browser's start and its first answer
const SCRUB_TMP = scratchDir('stmp-page-at-rest'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), SHOTS = process.env.VS_UI_SHOTS_DIR || null, J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const express = require(path.join(repo, 'node_modules/express')), WebSocket = require(path.join(repo, 'node_modules/ws')), { windowMarks } = require(path.join(repo, 'src/lib/view-visibility.js'));
const read = (f) => fs.readFileSync(path.join(repo, 'public', f), 'utf8'), STYLE = read('style.css');
const AT_ONCE = (() => { const a = STYLE.indexOf('\n:is(.session-item-card'), z = STYLE.indexOf('{ transition-duration: 0s; }', a); if (a < 0 || z < 0) throw new Error('the one place of the look under the pointer is not in the sheet'); return STYLE.slice(a, z + 28); })();
const SHEETS = { now: STYLE, late: anchored(STYLE, AT_ONCE, '', 'the sheet without the look at once'), all: anchored(STYLE, '  --moves: color var(--transition), ', '  --moves: all var(--transition), color var(--transition), ', 'the shared value moves everything'), painted: `${STYLE}\n@keyframes blink-paint { 50% { background-color: rgb(250,180,40); } }\n.taskbar-item.waiting { animation: blink-paint 0.7s ease-in-out infinite; }\n.taskbar-item.waiting::after { animation: none; }` };
const web = express(); web.get('/style.css', (q, r) => r.type('css').send(SHEETS[q.query.rule] || SHEETS.now));
for (const f of ['viewers.css', 'chat.css']) web.get('/' + f, (q, r) => r.type('css').send(read(f)));
const win = (id, left, { waits = false, works = false, marks = null, bar = '' } = {}) => `<div class="window${waits ? ' window-waiting' : ''}" id="${id}" ${marks && marks.ariaHidden ? 'aria-hidden="true"' : ''} style="position:absolute;left:${left}px;top:80px;width:460px;height:320px;${marks ? `visibility:${marks.visibility || 'visible'};pointer-events:${marks.pointerEvents || 'auto'};content-visibility:${marks.contentVisibility || 'visible'}` : ''}"><div class="window-titlebar" style="height:32px">${bar}<span class="window-title">A conversation</span></div><div class="window-content"><div class="chat-view"><div class="chat-stream-status">${works ? '<span class="chat-spinner"></span> working' : 'done'}</div></div></div></div>`;
const TILE = (w) => `<div class="taskbar" style="position:fixed;left:0;right:0;bottom:0;height:44px"><div class="taskbar-item${w ? ' waiting' : ''}" id="tile" style="width:180px;height:32px">A conversation</div></div>`;
const SQUARE = (w) => `<div class="desktop-preview${w ? ' desktop-preview-waiting' : ''}" style="position:fixed;right:20px;top:10px;width:64px;height:40px"><div class="desktop-preview-win${w ? ' desktop-preview-win-waiting' : ''}" id="square" style="left:6px;top:6px;width:24px;height:14px"></div></div>`;
const TAB = (w) => `<div class="tab-item${w ? ' waiting' : ''}" id="tab" style="position:fixed;left:20px;top:10px;width:150px;height:28px">A tab</div>`;
const PHONE = (w) => `<div class="mobile-win-row${w ? ' waiting' : ''}" id="phone" style="position:fixed;left:220px;top:10px;width:260px;height:44px">A row</div>`;
const off = windowMarks({ desktop: true }, { type: 'terminal' }), offChat = windowMarks({ desktop: true }, { type: 'chat' });
const SCENES = {
  still: () => win('w1', 20) + win('w2', 520) + TILE(0) + SQUARE(0) + TAB(0) + PHONE(0),
  hidden: () => win('w1', 20, { waits: true, works: true, marks: off }) + win('w2', 520, { waits: true, works: true, marks: offChat }) + TILE(0) + SQUARE(0),
  bar: () => win('w1', 20, { waits: true }) + win('w2', 520) + TILE(0) + SQUARE(0), whole: () => win('w1', 20, { waits: true }).replace('left:20px;top:80px;width:460px;height:320px', 'left:0;top:0;width:100%;height:100%'), tile: () => win('w1', 20) + TILE(1) + SQUARE(0), square: () => win('w1', 20) + TILE(0) + SQUARE(1),
  tab: () => win('w1', 20) + TAB(1), phone: () => win('w1', 20) + PHONE(1), look: () => `<div id="list" style="position:absolute;left:20px;top:60px;width:300px">${Array.from({ length: 10 }, (_, i) => `<div class="session-item-card" id="row${i}"><div class="session-card-row"><span class="session-card-name">Conversation ${i + 1}</span></div></div>`).join('')}</div>${win('w1', 380)}<button class="icon-btn" id="button" style="position:absolute;left:380px;top:440px;width:30px;height:28px">x</button><div class="context-menu" style="position:absolute;left:440px;top:440px;width:200px"><div class="context-menu-item" id="menu">Rename</div></div>` + TILE(0) + TAB(0),
  switch: () => win('w1', 20, { bar: Array.from({ length: 30 }, () => '<button class="win-btn">x</button><span class="tab-close">x</span>').join('') }) + win('w2', 520, { marks: off }), all: () => win('w1', 20, { waits: true }) + win('w2', 520) + TILE(1) + SQUARE(1) + TAB(1),
};
web.get('/', (q, r) => r.type('html').send(`<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css?rule=${q.query.rule || 'on'}"><link rel="stylesheet" href="/viewers.css"><link rel="stylesheet" href="/chat.css"></head><body><div id="workspace" class="workspace" style="position:fixed;inset:0">${SCENES[q.query.scene]()}</div></body></html>`));
const PORT = await freePort(), srv = await new Promise((r) => { const s = web.listen(PORT, '127.0.0.1', () => r(s)); }), CDP = await freePort(), prof = scratch('par-chrome-profile');
const chrome = launchChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--password-store=basic', '--window-size=3900,2400', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { srv.close(); } catch { } for (const d of [prof]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup); for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
await waitBrowserTarget(CDP, { child: chrome, suite: 'test-page-at-rest-chrome' });
const tg = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r));
let seq = 0, traceDone = null; const pend = new Map(), buf = [];
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Tracing.dataCollected') buf.push(...m.params.value); else if (m.method === 'Tracing.tracingComplete' && traceDone) traceDone(); });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); });
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
// (the window is larger than the largest page: what lies past its edge is drawn by nobody, and then no area is told of it)
const size = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await size(1280, 800);
const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + J(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
const until = async (x) => { for (let i = 0; i < 200; i++) { const v = await ev(x).catch(() => null); if (v) return v; await sleep(50); } return null; };
const open = async (scene, { rule = 'on' } = {}) => { await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?scene=${scene}&rule=${rule}&n=${seq}` }); if (!await until(`location.search.includes('scene=${scene}&') && document.readyState === 'complete' && document.styleSheets.length === 3`)) throw new Error(`the scene ${scene} did not stand`); await ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))'); };
const REST = 2000;
/** WHAT THE BROWSER DID OVER A REST, by the names its own trace has for it (read off real runs of Chrome 159, 2026-12-29; `trialNames` prints them anew at each run):
 *  asked: the beats at which the page asked for a picture · drawn: the pictures put together for the screen · main: the frames of the page's own thread · paints, raster: what was painted anew · areas: of each picture the rectangle that was drawn anew (one rectangle a picture: the browser lays all that changed into one).
 *  `act`: something the page does in the middle of it */
async function rest(act = null) {
  buf.length = 0; await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['blink.user_timing', 'devtools.timeline', 'devtools.timeline.frame', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'cc', 'viz', 'benchmark'] } });
  await sleep(200); await ev("performance.mark('rest-a'), 1"); await sleep(REST / 2); if (act) await ev(act); await sleep(REST / 2); await ev("performance.mark('rest-b'), 1");
  const done = new Promise((r) => { traceDone = r; }); await cdp('Tracing.end'); await done; traceDone = null;
  const a = buf.find((e) => e.name === 'rest-a'), b = buf.find((e) => e.name === 'rest-b'); if (!a || !b) throw new Error('the rest has no marks in its trace');
  const mine = buf.filter((e) => e.ts >= a.ts && e.ts <= b.ts && e.ph !== 'E' && e.ph !== 'e'), secs = (b.ts - a.ts) / 1e6;
  const n = (name, where = 'page') => mine.filter((e) => e.name === name && (where === 'any' || (e.pid === a.pid && (where === 'page' || e.tid === a.tid)))).length;
  const areas = mine.filter((e) => e.name === 'DirectRenderer::DrawFrame ProcessForOverlays').map((e) => /^(-?\d+),(-?\d+) (\d+)x(\d+)$/.exec((e.args || {}).root_damage_rect || '')).filter(Boolean).map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }));
  // what the browser's drawing process was busy with, by the names of its own trace, in ms a picture (its own time where the trace has it; one name may lie inside another)
  const viz = {}; for (const e of mine) if (e.ph === 'X' && e.pid !== a.pid && /viz|cc|gpu/.test(e.cat)) viz[e.name] = (viz[e.name] || 0) + (Number(e.tdur) || Number(e.dur) || 0) / 1000;
  return { mine, a, secs, areas, viz, asked: n('Scheduler::BeginImplFrame'), drawn: Math.max(n('DirectRenderer::DrawFrame ProcessForOverlays', 'any'), n('LayerTreeHostImpl::PrepareToDraw') - n('LayerTreeHostImpl::DidNotProduceFrame')), main: Math.max(n('BeginMainThreadFrame'), n('ProxyImpl::ScheduledActionSendBeginMainFrame')), paints: n('Paint', 'thread'), raster: n('RasterTask') };
}
const said = (r) => `asked for ${(r.asked / r.secs).toFixed(1)} and drew ${(r.drawn / r.secs).toFixed(1)} pictures a second, ${(r.main / r.secs).toFixed(1)} frames of the page's thread, ${r.paints} paints, ${r.raster} rasters`;
const RUNS = `document.getAnimations().filter((a) => a.effect && a.effect.getTiming().iterations === Infinity && a.playState === 'running').map((a) => a.animationName + ' of ' + (a.effect.target.id || a.effect.target.className) + (a.effect.pseudoElement || ''))`;
const trialNames = (r) => { const by = {}; for (const e of r.mine) { const k = `${e.name} · ${e.cat} · ${e.pid === r.a.pid ? (e.tid === r.a.tid ? 'page' : 'its helpers') : 'elsewhere'}`; by[k] = (by[k] || 0) + 1; } return Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 60); };
const cost = (r) => Object.entries(r.viz).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, ms]) => `${k} ${(ms / Math.max(1, r.drawn)).toFixed(2)}`).join(' · ');
const names = (what, r) => console.log(`  · trace names, ${what}: ${J(trialNames(r))}`);

console.log('① nothing waits');
await open('still'); const still = await rest(); console.log(`  · nothing blinks: ${said(still)}`);
ok((await ev(RUNS)).length === 0 && still.asked <= 8 && still.drawn <= 8 && still.main <= 8, '① a page on which nothing waits asks for no picture and draws none', said(still));
const word = await rest("document.getElementById('tile').textContent = 'Another word', 1"); ok(word.paints > 0 && word.main > 0 && word.asked > still.asked && word.paints < 40, '① …and what is painted anew is counted: one word on it changed', said(word)); names('a word', word);

console.log('② a desktop that is not on show');
await open('hidden'); const calm = await rest(), runs = await ev(RUNS); console.log(`  · hidden windows, both signs listed as running: ${said(calm)} · ${J(runs)}`);
ok(runs.length > 0 && calm.main <= 10 && calm.asked <= 10 && calm.drawn <= 10, '② signs that run in windows that are not on show: the browser asks for no picture for them', { runs, said: said(calm) });
await ev(`(() => { for (const w of document.querySelectorAll('.window')) { w.removeAttribute('aria-hidden'); w.style.visibility = ''; w.style.contentVisibility = ''; } })(), 1`); await sleep(100);
const shown = await rest(); console.log(`  · the same two on show: ${said(shown)}`); ok(shown.drawn > 20 && shown.asked > 20, '② …and the same two on show are drawn', said(shown));

console.log('③ what blinks on show');
const told = [], tell = (line) => { told.push(line); console.log(line); };   // (a green suite's lines are kept by nobody; its pictures are, so the numbers are drawn into one)
const rect = (a) => `${a.w}×${a.h} at ${a.x},${a.y}`, SIGN = { bar: '#w1 .window-titlebar', whole: '#w1 .window-titlebar', tile: '#tile', square: '#square', tab: '#tab', phone: '#phone' };
/** the largest rectangle among the pictures of a rest, and in how many of them it stood */
const largest = (r) => { const m = r.areas.reduce((o, a) => (!o || a.w * a.h > o.w * o.h ? a : o), null); return m && { ...m, in: r.areas.filter((a) => a.w === m.w && a.h === m.h).length, of: r.areas.length }; };
for (const [W, H] of [[1280, 800], [3840, 2160]]) {
  await size(W, H); tell(`  — a page of ${W}×${H}`);
  for (const scene of Object.keys(SIGN)) {
    await open(scene); await sleep(300); const box = await ev(`(() => { const r = document.querySelector(${J(SIGN[scene])}).getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })()`), r = await rest(), a = largest(r);
    tell(`  · ${scene}: the sign ${rect(box)}; drawn anew ${a ? `${rect(a)} (${a.in} of ${a.of} pictures), ${(100 * a.w * a.h / (W * H)).toFixed(2)} % of the page` : 'nothing told'}; ${said(r)}`); tell(`      ms a picture: ${cost(r)}`);
    ok(!!a && r.drawn > 20 && a.w <= box.w + 4 && a.h <= box.h + 4 && a.w >= box.w - 2 && a.h >= box.h - 2 && r.paints === 0 && r.raster === 0, `③ ${scene}, ${W}×${H}: its own box is drawn anew, no more, and nothing is painted`, { box, a, said: said(r) });
  }
  await open('all'); await sleep(300); const four = await rest(), a4 = largest(four); tell(`  · four at once (bar, tile, square, tab): ${a4 ? `${rect(a4)} (${a4.in} of ${a4.of} pictures), ${(100 * a4.w * a4.h / (W * H)).toFixed(2)} % of the page` : 'nothing told'}; ${said(four)}`); tell(`      ms a picture: ${cost(four)}`);
}
await size(1280, 800); await open('tile', { rule: 'painted' }); await sleep(300); const inked = await rest(); tell(`  · a tile whose blink is a colour of its own: ${said(inked)}`); ok(inked.main > 20 && inked.paints > 20, 'RED (a blink that is a colour of the tile itself): the page\'s own thread paints it at every picture', said(inked));

console.log('④ the look under the pointer');
const over = async (sel) => { const p = await ev(`(() => { const r = document.querySelector(${J(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); return cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...p }); };
/** the colour behind a thing: before, in the first picture after the pointer is on it, at last; then in the first picture after it left, and at last */
async function look(sel) {
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1270, y: 790 }); await sleep(400);
  await ev(`(() => { const e = document.querySelector(${J(sel)}), ink = () => getComputedStyle(e).backgroundColor + ' ' + getComputedStyle(e).color + ' ' + getComputedStyle(e).borderTopColor; window.__look = { before: ink() }; const next = (k) => requestAnimationFrame(() => { window.__look[k] = ink(); }); e.addEventListener('mouseenter', () => next('first'), { once: true }); e.addEventListener('mouseleave', () => next('left'), { once: true }); window.__ink = ink; })(), 1`);
  await over(sel); await sleep(400); await ev('(window.__look.last = window.__ink()), 1'); await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1270, y: 790 }); await sleep(400); return ev('({ ...window.__look, end: window.__ink() })');
}
const LIT = ['#row3', '#tile', '#tab', '#button', '#menu']; await open('look'); const looks = {}; for (const s of LIT) looks[s] = await look(s);
ok(Object.values(looks).every((l) => l.first === l.last && l.last !== l.before && l.left !== l.end && l.end === l.before), '④ a row of the list, a tile, a tab, a button, a menu\'s row: the last colour at once, the fade on leaving', looks);
await open('look', { rule: 'late' }); const late = await look('#row3'); ok(late.first !== late.last && late.last !== late.before, 'RED CONTROL (the sheet without its one place): the first picture is still on its way', late);
if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await size(1500, 60 + told.length * 18); await open('still'); await ev(`(() => { const p = document.createElement('pre'); p.textContent = ${J(told.join('\n'))}; p.style.cssText = 'margin:20px;font:12px/18px monospace;color:#ddd'; document.body.replaceChildren(p); return 1; })()`); await sleep(200);
  const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, 'blink-areas.png'), Buffer.from(r.result.data, 'base64')); await size(1280, 800); }
if (SHOTS) { await open('look'); for (const [k, i] of [['a', 3], ['b', 4], ['c', 5]]) { await over(`#row${i}`); await ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))'); const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 40, width: 360, height: 400, scale: 2 } }); fs.writeFileSync(path.join(SHOTS, `look-list-${k}.png`), Buffer.from(r.result.data, 'base64')); } }
const flips = async (rule) => { await open('switch', { rule }); return ev(`(async () => { const [a, b] = ['w1', 'w2'].map((x) => document.getElementById(x)); a.style.visibility = 'hidden'; a.setAttribute('aria-hidden', 'true'); b.style.visibility = ''; b.removeAttribute('aria-hidden'); document.body.offsetWidth; const n = document.getAnimations().filter((x) => x.transitionProperty === 'visibility').length; await new Promise((r) => requestAnimationFrame(r)); return n; })()`); };
const calm2 = await flips('on'), loud = await flips('all'); ok(calm2 === 0 && loud > 20, '④ another desktop comes on show: no fade of `visibility` in any button; RED: with «all» one in each', { named: calm2, all: loud });
report();
