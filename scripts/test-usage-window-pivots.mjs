#!/usr/bin/env node
// B-f95d ② (lane usage-pivots-on-demand, 2.369.274) — HEAVY (chrome, zero vendor calls, no product server): the REAL Usage
// window (an esbuild iife of the tree's usage-window.js on a stub app) in headless chrome, over a stub HTTP server whose
// /api/usage-stats IS the real route (account-usage-routes on a fake app) over a ledger in this instance's shape
// (scripts/usage-shape-fixture.mjs: 14,513 sessions, 940 projects, 234 days). The request census is read on the SERVER side:
//   ① the first paint (the default "Cost overview" dashboard, 30 days) is ONE request with NO pivot; the session × origin
//      panel — the last one, below the fold — says Loading… and asks nothing while it is off screen;
//   ② scrolled to it ⇒ exactly ONE more request, pivot=session:origin&only=pivots, and the panel draws its chart where the
//      reader is (the repaint keeps the scroll — a CONTROL bundle without that jumps back to the top);
//   ③ Refresh, then All time ⇒ one request each, carrying the held pivot beside the rest (never a second ask);
//   ④ a fresh window switched to All time before any scroll ⇒ no pivot (the All-time first paint);
//   ⑤ the classic layout: the session table draws from the held pivot at once; "By project" asks for project × origin
//      only once scrolled into view, and its rows' hover then names the origin split; back on the dashboard a Refresh
//      carries session × origin alone (a pivot nobody draws any more is let go);
// CONTROL: the bundle rebuilt with the base's unconditional fetch planted back ⇒ ① is red (the first paint asks for both).
//   §7 (lane ledger-boot-load follow-up) the ledger still LOADING through the real route over a hung first load: the words, no error
//      toast, the window's own re-ask; a LOADING answer in flight at the close ⇒ 0 asks after it; reopened ⇒ ONE loop, counted
//      as asks in flight with every answer held (a loop holds at most one), never as asks per window of time; the quiet that
//      ends a count is the re-ask the fixture hands the page × 3, and every answer the page gets is checked against it.
//      CONTROL: the window's life not checked (alive() always true) ⇒ asks after the close, two loops.
// UWP_FACTS=<file> writes §7's facts (both legs' loops, the re-asks told, the quiet, the throttle) as JSON; VS_CPU_THROTTLE=<n> slows §7's pages.
// UWP_TREE=<dir> bundles another tree (a base checkout: red there — the "before" numbers); UWP_SHOTS=<dir> [UWP_PREFIX=after]
// writes <prefix>-first-paint.png, <prefix>-panel-asking.png (its ask held open), <prefix>-panel-open.png, <prefix>-classic.png
// (the 860×600 window).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { writeUsageShapeLedger } from './usage-shape-fixture.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279, lane bl-vault's slice (主开发 r11295): THE ONE SCRUB of this suite's browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279, lane bl-vault's slice (主开发 r11295): the starts' own temp folder
// B-1279, lane bl-vault's slice (主开发 r11295): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-usage-window-pivots'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tree = process.env.UWP_TREE ? path.resolve(process.env.UWP_TREE) : repo;
const SHOTS = process.env.UWP_SHOTS || '';
const PREFIX = process.env.UWP_PREFIX || 'after';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail ? '\n      ' + String(detail).slice(0, 900) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the bundle: the REAL window of the tree on a stub app (one window host, settings in memory)
const esbuild = require(path.join(repo, 'node_modules/esbuild'));
const dir = scratch('usage-win-pivots');
const home = scratch('usage-win-pivots-home');
const dataDir = scratch('usage-win-pivots-data');
const CONTROL = { from: 'const pivots = [...new Set([...state.held, ...eager])];', to: "const pivots = [...new Set(['session:origin', 'project:origin', ...state.held, ...eager])];" };
const CONTROL_SCROLL = { from: 'if (keepTop) queueMicrotask(', to: 'if (false) queueMicrotask(' };
async function bundle(name, patch = null) {
  const entry = `import { openUsageWindow } from ${JSON.stringify(path.join(tree, 'src/lib/usage-window.js'))};
const settings = new Map(), wins = new Map();
const app = { settings: { get: (k) => settings.get(k), set: (k, v) => settings.set(k, v) },
  wm: { windows: wins, revealWindow() {}, createWindow(o) { const content = document.getElementById('win'); content.textContent = ''; const w = { id: 'w' + (wins.size + 1), type: o.type, content, onClose: null }; wins.set(w.id, w); return w; } } };
window.__open = () => { for (const [id, w] of [...wins]) { w.onClose?.(); wins.delete(id); } return !!openUsageWindow(app); };
window.__close = () => { for (const [id, w] of [...wins]) { w.onClose?.(); wins.delete(id); } return true; };
window.__open();`;
  // the generated build-version.js (npm run build) is stubbed: the suite runs on a fresh checkout or a base archive too
  const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  const plugins = [stubBuildVersion, ...(patch ? [{ name: 'patch', setup(b) { b.onLoad({ filter: /usage-window\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(patch.from)) throw new Error('patch anchor missing'); return { contents: s.replace(patch.from, patch.to), loader: 'js' }; }); } }] : [])];
  await esbuild.build({ stdin: { contents: entry, resolveDir: tree, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, name), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
}
await bundle('after.js');
let controlBuilt = true, scrollBuilt = true;
await bundle('control.js', CONTROL).catch((e) => { controlBuilt = false; if (tree === repo) ok(false, 'CONTROL bundle', e.message); else console.log('  (no CONTROL bundle on this tree: ' + e.message + ')'); });
await bundle('noscroll.js', CONTROL_SCROLL).catch((e) => { scrollBuilt = false; if (tree === repo) ok(false, 'CONTROL (scroll) bundle', e.message); });
// §7's CONTROL (ledger-boot-load follow-up): the window's life not checked — every continuation and timer as before the fix
let closeBuilt = true;
await bundle('noclose.js', { from: 'const alive = () => !closed;', to: 'const alive = () => true;' }).catch((e) => { closeBuilt = false; if (tree === repo) ok(false, 'CONTROL (window life) bundle', e.message); else console.log('  (no window-life CONTROL bundle on this tree: ' + e.message + ')'); });

// §6b's CONTROL (row B-6631 unit 4): «Custom…» opens with the page's own days, not with the hub's
let daysBuilt = true;
await bundle('owndays.js', { from: "if (!state.custom) qs.set('span', 'week');", to: "if (!state.custom) { const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); qs.set('fromDay', d(6)); qs.set('toDay', d(0)); }" }).catch((e) => { daysBuilt = false; if (tree === repo) ok(false, 'CONTROL (the page\'s own days) bundle', e.message); });

// ── the server: the REAL route over the shaped ledger; every /api/usage-stats ask logged with its bytes
const NOW = Date.now(), DAY = 86400e3;
const { rows } = writeUsageShapeLedger(dataDir, { now: NOW });
const { UsageHistory } = require(path.join(tree, 'src/usage-history.js'));
const uh = new UsageHistory({ dataDir, homeDir: home });
const handlers = {};
const fakeApp = new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } });
require(path.join(tree, 'src/server/account-usage-routes.js')).create({ app: fakeApp, rootDir: tree, engine: {}, serverSetting: () => undefined,
  getUsageHistory: () => uh, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
const LOG = [], STRAY = [];
let hold = null; // set ⇒ an only=pivots ask waits for hold.release() (the panel's wait note, photographed on screen)
// §7 (ledger-boot-load follow-up): the hub's ledger still LOADING — the REAL route over a ledger whose first load in the fold
// worker HANGS (it answers LOADING at the try's deadline, then at once: «asked again at» ≈ 0.8 s later); `holdLoad` keeps one
// such answer in flight across the window's close
let loadingMode = false, holdLoad = null;
const hungWorker = path.join(dir, 'hung-worker.cjs'); fs.writeFileSync(hungWorker, "'use strict';\nAtomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 180000); // a first load that neither answers nor dies\n");
const uhL = Object.assign(new UsageHistory({ dataDir, homeDir: home, firstLoadInWorker: true }), { rebuildWorkerFile: hungWorker, bootReaderWaitMs: 800 });
// §7's QUIET IS TIED TO THE RE-ASK THIS HARNESS HANDS THE PAGE (the .397 seam, second commit). A running LOADING answer says
// nextTryAt = now + bootReaderWaitMs (usage-history.js); the page waits max(LOADING_REASK_MIN_MS, nextTryAt − now) before it asks
// again, 5 s for an answer with no time (usage-ledger-note.js ledgerLoadingOf). QUIET = that wait × QUIET_FACTOR: under a full hold
// a live loop's next ask comes within one wait, so QUIET_FACTOR waits with no new ask mean every live loop has asked. Every answer
// the page is really handed in §7 is checked against REASK_MS (row «§7 the quiet is tied …»), so a fixture or route change that
// makes the page wait longer turns §7 red by name instead of turning the control back into a race.
const QUIET_FACTOR = 3;
let NOTE = null; try { NOTE = await import(pathToFileURL(path.join(tree, 'src/lib/usage-ledger-note.js')).href); } catch { }
const REASK_MS = NOTE && typeof NOTE.ledgerLoadingOf === 'function' ? (() => { const t = Date.now(); return NOTE.ledgerLoadingOf({ code: 'LOADING', running: true, nextTryAt: t + uhL.bootReaderWaitMs }, t).reaskInMs; })() : null;
const QUIET7 = REASK_MS ? REASK_MS * QUIET_FACTOR : 3000;
const handlersL = {};
require(path.join(tree, 'src/server/account-usage-routes.js')).create({ app: new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlersL[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } }), rootDir: tree, engine: {}, serverSetting: () => undefined,
  getUsageHistory: () => uhL, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/') {
    const b = /^[a-z]+\.js$/.test(u.searchParams.get('b') || '') ? u.searchParams.get('b') : 'after.js';
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/style.css"><style>body{margin:0;background:#000}#win{position:absolute;left:0;top:0;width:860px;height:600px}</style></head><body><div id="win" class="window-content"></div><script src="/${b}"></script></body></html>`);
    return;
  }
  if (/^\/[a-z]+\.js$/.test(u.pathname) && fs.existsSync(path.join(dir, u.pathname.slice(1)))) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(path.join(dir, u.pathname.slice(1)))); return; }
  if (u.pathname === '/style.css') { res.writeHead(200, { 'Content-Type': 'text/css' }); res.end(fs.readFileSync(path.join(tree, 'public/style.css'))); return; }
  if (u.pathname === '/api/usage-stats') {
    const q = Object.fromEntries(u.searchParams);
    const row = { pivot: q.pivot || null, only: q.only || null, range: q.from ? Math.round((NOW - Number(q.from)) / DAY) + 'd' : 'all', bytes: 0, code: 0, days: q.fromDay || q.toDay ? [q.fromDay || null, q.toDay || null] : null, span: q.span || null };
    LOG.push(row);
    if (q.only === 'pivots' && hold) await hold.p;
    if (loadingMode && holdLoad) await holdLoad.p;
    let code = 200;
    await (loadingMode ? handlersL : handlers)['GET /api/usage-stats']({ query: q, on() { } }, { writableEnded: false, status(c) { code = c; return this; },
      json(b) { const s = JSON.stringify(b); row.bytes = Buffer.byteLength(s); row.code = code; row.clock = b.clock || null; if (loadingMode && NOTE) { const n = NOTE.ledgerLoadingOf(b, Date.now()); row.reaskMs = n ? n.reaskInMs : null; } res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(s); } });
    return;
  }
  if (u.pathname === '/api/usage-stats/harvest-hosts') return json({ hosts: {} });
  if (u.pathname.startsWith('/brand/')) { const f = path.join(tree, 'public', path.normalize(u.pathname)); if (f.startsWith(path.join(tree, 'public/brand/')) && fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(fs.readFileSync(f)); return; } }
  if (u.pathname.startsWith('/api/')) STRAY.push(req.method + ' ' + u.pathname);
  res.writeHead(404, { 'Content-Type': 'application/json' }); res.end('{"error":"not in this harness"}');
});
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const CDP_PORT = await freePort();
const chromeDir = scratch('usage-win-pivots-chrome');
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { srv.close(); } catch { } for (const d of [chromeDir, dir, home, dataDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
const chromeGone = new Promise((r) => chrome.once('exit', r));
// the profile goes only once chrome has exited (removed under a dying chrome, it re-creates a few files)
const finish = async (code) => { try { chrome.kill('SIGKILL'); } catch { } await Promise.race([chromeGone, sleep(5000)]); cleanup(); process.exit(code); };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const WebSocket = require(path.join(repo, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }

async function page(b) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 900, height: 640, deviceScaleFactor: 1, mobile: false });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  const until = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(100); } return false; };
  const logUntil = async (n, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (LOG.length >= n && LOG.slice(0, n).every((r) => r.code)) return true; await sleep(50); } return false; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?b=${b}` });
  const shot = async (file) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await sleep(450); const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 860, height: 600, scale: 1 } }); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64')); };
  return { ev, until, logUntil, shot, cdp, close: () => { try { ws.close(); } catch { } },
    closeTab: async () => { try { ws.close(); } catch { } await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${tg.id}`).catch(() => null); } };
}

// the page's view of the session × origin panel and the window body
const PANEL = `(() => {
  const body = document.querySelector('.usage-body'), panels = [...document.querySelectorAll('.udash-panel')];
  const p = panels.find((x) => /Session × Origin/.test(x.querySelector('.udash-panel-title')?.textContent || ''));
  const br = body && body.getBoundingClientRect(), pr = p && p.getBoundingClientRect();
  return { panels: panels.length, tiles: !!document.querySelector('.usage-tiles'), found: !!p, last: !!p && p === panels[panels.length - 1],
    wait: !!p && /Loading/.test(p.querySelector('.udash-panel-body')?.textContent || ''), canvas: !!p && !!p.querySelector('canvas'),
    offScreen: !!(p && br && pr.top >= br.bottom), onScreen: !!(p && br && pr.top < br.bottom && pr.bottom > br.top), scrollTop: body ? body.scrollTop : -1,
    canvases: document.querySelectorAll('.udash-panel canvas').length };
})()`;
const firstPaint = async (P, label) => {
  const painted = await P.until(`(() => { const v = ${PANEL}; return v.tiles && v.panels >= 10 && v.canvases >= 6; })()`);
  await P.logUntil(1); await sleep(1200); // anything that would ask by itself has asked by now
  const v = await P.ev(PANEL);
  return { painted, v, reqs: LOG.slice() };
};
const clickText = (sel, text) => `(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.textContent.trim() === ${JSON.stringify(text)}); if (e) e.click(); return !!e; })()`;
const T = {}; // the request table for the report

console.log(`§1 first paint (the default dashboard, 30 days) — ledger ${rows} rows`);
const P = await page('after.js');
const F = await firstPaint(P, 'after');
ok(gateOf(F.painted) && gateOf(F.v.found) && verdictOf(F.v.last), 'the window painted the default dashboard (tiles, 10 panels, charts); the session × origin panel is its LAST panel', JSON.stringify(F.v));
ok(F.reqs.length === 1 && F.reqs[0].pivot === null && F.reqs[0].only === null && F.reqs[0].range === '30d',
  `① the first paint is ONE request and it asks for NO pivot (${F.reqs[0]?.bytes} B)`, JSON.stringify(F.reqs));
ok(gateOf(F.v.offScreen) && gateOf(F.v.wait) && !F.v.canvas, '① the session × origin panel is below the fold, says Loading… and has asked for nothing', JSON.stringify(F.v));
T.firstPaint30d = F.reqs[0]?.bytes;
await P.shot(`${PREFIX}-first-paint.png`);

console.log('§2 scrolled to the panel ⇒ it asks for its pivot alone');
hold = (() => { let release; const p = new Promise((r) => { release = r; }); return { p, release }; })();
await P.ev(`(() => { const b = document.querySelector('.usage-body'); b.scrollTop = b.scrollHeight; return true; })()`);
const waitNote = await P.until(`(() => { const v = ${PANEL}; return v.onScreen && v.wait; })()`);
for (let i = 0; i < 200 && LOG.length < 2; i++) await sleep(50); // the ask is logged, its answer held
const waiting = waitNote && LOG.length === 2 && !LOG[1].code;
ok(verdictOf(waiting), '② on screen, while its ask is out, the panel shows its Loading… note (the rest of the dashboard stays drawn)', JSON.stringify({ v: await P.ev(PANEL), LOG }));
await P.shot(`${PREFIX}-panel-asking.png`);
hold.release(); hold = null;
const asked = await P.logUntil(2);
const drew = await P.until(`(() => { const v = ${PANEL}; return v.canvas && !v.wait; })()`);
await sleep(800);
ok(gateOf(asked) && LOG.length === 2 && LOG[1].pivot === 'session:origin' && LOG[1].only === 'pivots' && LOG[1].range === '30d',
  `② on screen ⇒ exactly ONE more request: pivot=session:origin&only=pivots, same 30 days (${LOG[1]?.bytes} B)`, JSON.stringify(LOG));
const V2 = await P.ev(PANEL);
ok(gateOf(drew) && verdictOf(V2.canvas), '② the panel draws its chart from that answer (no Loading… left)', JSON.stringify(V2));
ok(gateOf(V2.onScreen) && V2.scrollTop > 0, `② …where the reader is: the repaint kept the window scrolled to the panel (scrollTop ${V2.scrollTop}), never back to the top`, JSON.stringify(V2));
T.panel30d = LOG[1]?.bytes;
await P.shot(`${PREFIX}-panel-open.png`);

console.log('§3 the held pivot rides every later load');
await P.ev(clickText('.usage-controls .usage-btn', 'Refresh'));
await P.logUntil(3); await P.until(`(() => { const v = ${PANEL}; return v.canvas; })()`); await sleep(800);
ok(LOG.length === 3 && LOG[2].pivot === 'session:origin' && LOG[2].only === null, '③ Refresh = ONE request carrying session:origin beside the rest (no second ask)', JSON.stringify(LOG.slice(2)));
await P.ev(clickText('.usage-seg-btn', 'All time'));
await P.logUntil(4); await P.until(`(() => { const v = ${PANEL}; return v.canvas; })()`); await sleep(800);
ok(LOG.length === 4 && LOG[3].pivot === 'session:origin' && LOG[3].only === null && LOG[3].range === 'all', `③ All time = ONE request, the held pivot with it (${LOG[3]?.bytes} B)`, JSON.stringify(LOG.slice(3)));
T.allWithPanel = LOG[3]?.bytes;

console.log('§4 the classic layout: the session table at once, "By project" asks on screen');
await P.ev(clickText('.usage-controls .usage-btn', 'Panels…'));
await P.ev(clickText('.context-menu *', 'Switch to classic layout'));
const CLASSIC = `(() => {
  const body = document.querySelector('.usage-body'), secs = [...document.querySelectorAll('.usage-section')];
  const by = (t) => secs.find((s) => s.querySelector('.usage-section-title')?.textContent === t);
  const proj = by('By project'), sess = by('By session'), br = body.getBoundingClientRect();
  return { sections: secs.length, table: !!sess?.querySelector('table.usage-sess-tbl'), sessWait: /Loading/.test(sess?.textContent || ''),
    projRows: proj ? proj.querySelectorAll('.usage-bar-label').length : 0, projOff: !!proj && proj.getBoundingClientRect().top >= br.bottom,
    split: proj ? [...proj.querySelectorAll('.usage-bar-label')].map((l) => l.title).filter((t) => /Conversation|Subagents|Workflows|Unattributed/.test(t) && / · /.test(t)).length : 0 };
})()`;
await P.until(`(() => { const v = ${CLASSIC}; return v.sections >= 8; })()`); await sleep(1000);
const C0 = await P.ev(CLASSIC);
ok(gateOf(C0.table) && !C0.sessWait && LOG.length === 4, '⑤ the session table draws from the HELD pivot at once — no request', JSON.stringify({ C0, n: LOG.length }));
ok(C0.projRows > 0 && C0.split === 0 && (C0.projOff ? LOG.length === 4 : true), `⑤ "By project" rows draw without the split${C0.projOff ? ' and, off screen, ask for nothing' : ''}`, JSON.stringify(C0));
await P.ev(`(() => { const s = [...document.querySelectorAll('.usage-section')].find((x) => x.querySelector('.usage-section-title')?.textContent === 'By project'); s.scrollIntoView(); return true; })()`);
await P.logUntil(5); await P.until(`(() => { const v = ${CLASSIC}; return v.split > 0; })()`); await sleep(800);
const C1 = await P.ev(CLASSIC);
ok(LOG.length === 5 && LOG[4].pivot === 'project:origin' && LOG[4].only === 'pivots', `⑤ on screen ⇒ ONE ask: pivot=project:origin&only=pivots (${LOG[4]?.bytes} B)`, JSON.stringify(LOG.slice(4)));
ok(C1.split > 0, `⑤ …and the project rows' hover now names the origin split (${C1.split} rows)`, JSON.stringify(C1));
T.projectAll = LOG[4]?.bytes;
await P.shot(`${PREFIX}-classic.png`);
await P.ev(clickText('.usage-controls .usage-btn', 'Classic view'));
await P.ev(clickText('.context-menu *', 'Switch to panel dashboard'));
await P.until(`(() => { const v = ${PANEL}; return v.panels >= 10; })()`); await sleep(600);
await P.ev(clickText('.usage-controls .usage-btn', 'Refresh'));
await P.logUntil(6); await sleep(800);
ok(LOG.length === 6 && LOG[5].pivot === 'session:origin' && LOG[5].only === null, '⑤ back on the dashboard, Refresh carries session:origin ALONE — project × origin, drawn by nothing here, was let go', JSON.stringify(LOG.slice(5)));
P.close();

console.log('§5 a fresh window: All time before any scroll');
const SEQ = { window1: LOG.map((r) => ({ ...r })) };
LOG.length = 0;
const Q = await page('after.js');
const F2 = await firstPaint(Q, 'after');
await Q.ev(clickText('.usage-seg-btn', 'All time'));
await Q.logUntil(2); await Q.until(`(() => { const v = ${PANEL}; return v.tiles && v.panels >= 10; })()`); await sleep(1000);
ok(F2.reqs.length === 1 && LOG.length === 2 && LOG[1].pivot === null && LOG[1].range === 'all', `④ All time before any scroll = ONE request with NO pivot (${LOG[1]?.bytes} B)`, JSON.stringify(LOG));
T.firstPaintAll = LOG[1]?.bytes;
SEQ.window2 = LOG.map((r) => ({ ...r }));
Q.close();
ok(STRAY.length === 0, 'the window asked the API for nothing else (no stray route)', STRAY.join(', '));

console.log('§6 CONTROL: the base\'s unconditional fetch planted back');
if (controlBuilt) {
  LOG.length = 0;
  const R = await page('control.js');
  const F3 = await firstPaint(R, 'control');
  ok(gateOf(F3.painted) && F3.reqs.length === 1 && gateOf(/session:origin/.test(F3.reqs[0].pivot || '')) && verdictOf(/project:origin/.test(F3.reqs[0].pivot || '')),
    `CONTROL: the first paint asks for BOTH crosses (${F3.reqs[0]?.bytes} B vs ${T.firstPaint30d} B) — leg ① would be red`, JSON.stringify(F3.reqs));
  R.close();
}
if (scrollBuilt) {
  LOG.length = 0;
  const S = await page('noscroll.js');
  await firstPaint(S, 'noscroll');
  await S.ev(`(() => { const b = document.querySelector('.usage-body'); b.scrollTop = b.scrollHeight; return true; })()`);
  await S.logUntil(2); await S.until(`(() => { const v = ${PANEL}; return v.canvas; })()`); await sleep(500);
  const V = await S.ev(PANEL);
  ok(gateOf(V.canvas) && !V.onScreen && V.scrollTop === 0, 'CONTROL: without the kept scroll the pivot\'s repaint throws the window back to the top (the panel off screen again) — leg ② would be red', JSON.stringify(V));
  S.close();
}
console.log('§6b «Custom…» asks for DAYS, and the hub knows where they begin (row B-6631 unit 4)');
{
  // a zone in which it is another day now than in UTC (one of the two always is): what the page would come to by itself is wrong there
  const OF = require(path.join(tree, 'src/server/owner-facts.js')), utc = new Date().toISOString().slice(0, 10), zone = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'].find((z) => new Intl.DateTimeFormat('en-CA', { timeZone: z }).format(new Date()) !== utc);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date()), week = new Date(Date.parse(today) - 6 * DAY).toISOString().slice(0, 10), DATES = `[...document.querySelectorAll('.usage-date')].map((i) => i.value)`;
  OF.configure({ setting: (k) => (k === 'instance.timezone' ? zone : undefined) });
  const customOn = async (b) => {
    LOG.length = 0; const D = await page(b); await D.logUntil(1); await D.until(`document.querySelectorAll('.usage-tiles').length > 0`);
    const pressed = await D.ev(clickText('.usage-seg-btn', 'Custom…')); await D.logUntil(2); await D.until(`document.querySelectorAll('.usage-date').length === 2 && document.querySelectorAll('.usage-tiles').length > 0`);
    return { D, pressed, days: LOG[1] && LOG[1].days, span: LOG[1] && LOG[1].span, clock: LOG[1] && LOG[1].clock, dates: await D.ev(DATES), foot: await D.ev(`document.querySelector('.usage-footer')?.textContent || ''`) };
  };
  const c = await customOn('after.js');
  ok(gateOf(c.pressed) && c.span === 'week' && c.days === null && JSON.stringify(c.dates) === JSON.stringify([week, today]), `§6b it opens with the last seven days as they are at the hub (${zone}: ${today}, ${utc} in UTC) asked for as such: the hub says which they are`, JSON.stringify({ span: c.span, days: c.days, dates: c.dates }));
  ok(!!c.clock && c.clock.zone === zone && c.clock.today.day === today && c.foot.includes(`${c.clock.first} → ${c.clock.last}`) && c.foot.includes('Days and hours as in ' + zone), '§6b the window\'s last line gives the days by the hub\'s zone, and names it', JSON.stringify({ foot: c.foot.slice(0, 200), clock: c.clock }));
  await c.D.shot(`${PREFIX}-custom-days.png`);
  const day3 = new Date(Date.parse(today) - 3 * DAY).toISOString().slice(0, 10);
  await c.D.ev(`(() => { const i = document.querySelector('.usage-date'); i.value = ${JSON.stringify(day3)}; i.dispatchEvent(new Event('change')); return true; })()`); await c.D.logUntil(3);
  await c.D.ev(`(() => { const i = document.querySelector('.usage-date'); i.value = '0002-12-22'; i.dispatchEvent(new Event('change')); return true; })()`); await sleep(400); const typing = LOG.length === 3;
  await c.D.ev(clickText('.usage-seg-btn', '7 days')); await c.D.logUntil(4); await c.D.ev(clickText('.usage-seg-btn', 'Custom…')); await c.D.logUntil(5);
  ok(JSON.stringify(LOG[2] && LOG[2].days) === JSON.stringify([day3, today]) && !(LOG[3] || {}).days && JSON.stringify(LOG[4] && LOG[4].days) === JSON.stringify([day3, today]), '§6b a day a person picks is asked for by its name, and is still there after another range', JSON.stringify(LOG.map((r) => r.days)));
  ok(typing, '§6b a year half typed (0002) asks nothing', JSON.stringify(LOG.map((r) => r.days)));
  await c.D.closeTab();
  if (daysBuilt) { const x = await customOn('owndays.js'); ok(gateOf(x.pressed) && Array.isArray(x.days) && x.days[1] === utc && x.days[1] !== today, '§6b CONTROL (the page asked for its own days): another day than the hub has', JSON.stringify(x.days)); await x.D.closeTab(); }
  OF.configure({ setting: () => undefined });
}

console.log('§7 the ledger still LOADING (ledger-boot-load follow-up): a closed window asks nothing; one loop per open window');
// THE LISTENER LIFECYCLE: a LOADING answer that lands after the close must not arm the re-ask (the release has no such loop);
// a reopened window runs ONE loop — the closed one's never beside it.
// LOOPS ARE COUNTED, NOT TIMED (the .397 seam: a count of asks per 4 s window was decided by the runner's pace, both ways). A
// loop has at most ONE ask in flight: it asks, awaits the answer (fetchJson has no timeout), then re-arms. So with EVERY
// answer held, each live loop ends with exactly one ask waiting in the server and asks nothing more — the number of asks
// held, once no new one comes, IS the number of live loops. Held while no window is open, an ask can only be the closed
// window's loop's; held after the reopen, the asks are every live loop's. Who asked, at any pace.
// VS_CPU_THROTTLE=<n> slows §7's pages n× through CDP (the tree's stand-in for a slow runner).
const THROTTLE7 = Number(process.env.VS_CPU_THROTTLE) > 1 ? Number(process.env.VS_CPU_THROTTLE) : 0;
if (THROTTLE7) console.log(`  (§7's pages run with their CPU throttled ×${THROTTLE7} — VS_CPU_THROTTLE)`);
// wait until no new ask has come for QUIET7 ms (bounded): under a full hold, the loops that will ask have asked
const settle = async (QUIET = QUIET7, cap = Math.max(15000, 5 * QUIET7)) => { const t0 = Date.now(); let n = LOG.length, at = Date.now(); while (Date.now() - t0 < cap) { await sleep(100); if (LOG.length !== n) { n = LOG.length; at = Date.now(); } else if (Date.now() - at >= QUIET) return true; } return false; };
const FACTS7 = {};
async function loadingLeg(b) {
  LOG.length = 0; loadingMode = true; holdLoad = null;
  const X = await page(b);
  if (THROTTLE7) await X.cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE7 });
  const shown = await X.until(`!!document.querySelector('.usage-ledger-loading')`, 20000);
  const words = shown ? await X.ev(`document.querySelector('.usage-ledger-loading').textContent`) : '';
  const toast = await X.ev(`!!document.querySelector('.global-toast-error')`).catch(() => false);
  let t0 = Date.now(); while (LOG.length < 2 && Date.now() - t0 < 20000) await sleep(50);
  const asksAgain = LOG.length >= 2; // the window asked again BY ITSELF (an event, not a count per window of time)
  let rel = null; holdLoad = { p: new Promise((r) => { rel = r; }) }; // the next re-ask is held in flight …
  const n0 = LOG.length, e = Date.now() + 10000; while (LOG.length === n0 && Date.now() < e) await sleep(20);
  const held = LOG.length > n0;
  await X.ev('window.__close()'); // … the window closes under it …
  const atClose = LOG.length; holdLoad = null; rel(); // … and the LOADING answer lands after the close
  await sleep(4000); const afterClose = LOG.length - atClose;
  // THE LOOPS: every answer held from here on
  let relAll = null; holdLoad = { p: new Promise((r) => { relAll = r; }) }; const i0 = LOG.length;
  const quiet1 = await settle(); const closedLoops = LOG.length - i0; // no window open: only a closed window's loop can ask
  await X.ev('window.__open()');
  t0 = Date.now(); while (LOG.length - i0 <= closedLoops && Date.now() - t0 < 20000) await sleep(50); // the reopened window's first ask
  const quiet2 = await settle(); const openLoops = LOG.length - i0; // every live loop: each one ask waiting, none asking more
  holdLoad = null; relAll();
  await X.ev('window.__close()').catch(() => null); await X.closeTab(); loadingMode = false;
  const told = LOG.filter((r) => typeof r.reaskMs === 'number').map((r) => r.reaskMs); // the re-ask every LOADING answer handed the page
  return { shown, words: String(words).slice(0, 120), toast, asksAgain, held, afterClose, closedLoops, openLoops, settled: quiet1 && quiet2, told: told.length, maxTold: told.length ? Math.max(...told) : null };
}
{
  const LD = await loadingLeg('after.js'); FACTS7.LD = LD;
  ok(REASK_MS >= 1 && QUIET7 === REASK_MS * QUIET_FACTOR && LD.told >= 2 && LD.maxTold <= REASK_MS,
    `§7 the quiet is tied to the re-ask the fixture hands the page: ${REASK_MS} ms (bootReaderWaitMs ${uhL.bootReaderWaitMs}, floor ${NOTE && NOTE.LOADING_REASK_MIN_MS}) × ${QUIET_FACTOR} = QUIET ${QUIET7} ms; the page was told at most ${LD.maxTold} ms over ${LD.told} answers`, JSON.stringify({ REASK_MS, QUIET7, told: LD.told, maxTold: LD.maxTold }));
  ok(gateOf(LD.shown) && gateOf(/The usage ledger is still loading — (next try at|its first load is running; asked again at) \d\d:\d\d:\d\d/.test(LD.words)) && !LD.toast && verdictOf(LD.asksAgain),
    `§7 the ledger still LOADING is a state: «${LD.words}», no error toast, the window asks again by itself`, JSON.stringify(LD));
  ok(gateOf(LD.held) && LD.afterClose === 0, `§7 a LOADING answer in flight at the close lands after it ⇒ ${LD.afterClose} asks in the 4 s after the close (nothing a closed window awaited arms, asks or draws)`, JSON.stringify(LD));
  ok(gateOf(LD.settled) && LD.closedLoops === 0 && LD.openLoops === 1, `§7 reopened ⇒ ONE loop: with every answer held, ${LD.closedLoops} asks wait from the closed window and ${LD.openLoops} once reopened (each live loop holds one)`, JSON.stringify(LD));
  if (closeBuilt) {
    const LX = await loadingLeg('noclose.js'); FACTS7.LX = LX;
    ok(gateOf(LX.held) && LX.afterClose > 0 && gateOf(LX.settled) && LX.closedLoops >= 1 && LX.openLoops >= 2 && LX.told >= 1 && LX.maxTold <= REASK_MS, `CONTROL (the window's life not checked — alive() always true): ${LX.afterClose} asks after the close; with every answer held, ${LX.closedLoops} wait from the closed window and ${LX.openLoops} once reopened (the closed window's loop beside the new one) — leg §7 would be red`, JSON.stringify(LX));
  }
}
// UWP_FACTS=<file>: §7's facts (both legs, the quiet and the throttle) as JSON — ci.mjs keeps no output of a passing suite
if (process.env.UWP_FACTS) { try { fs.writeFileSync(process.env.UWP_FACTS, JSON.stringify({ at: new Date().toISOString(), throttle: THROTTLE7 || 1, REASK_MS, QUIET_FACTOR, QUIET7, LD: FACTS7.LD, LX: FACTS7.LX }, null, 1) + '\n'); } catch (e) { console.log('  (UWP_FACTS not written: ' + e.message + ')'); } }
console.log('  TABLE ' + JSON.stringify(T));
console.log('  REQUESTS ' + JSON.stringify(SEQ));
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass} passed, 0 failed)`);
await finish(fail ? 1 : 0);
