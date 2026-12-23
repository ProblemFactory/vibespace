#!/usr/bin/env node
// test-usage-window-wait-chrome — B-cdad (lane hub-loop-stalls, 主开发 r8851 ruling (5)) — HEAVY (chrome, zero vendor calls, no
// product server): THE PERSON'S WAIT IN THE REAL USAGE WINDOW. An esbuild iife of the tree's usage-window.js on a stub app (the
// form of test-usage-window-pivots) in headless chrome, over a stub HTTP server whose /api/usage-stats IS the real route
// (account-usage-routes on a fake app) over a ledger in this instance's shape (scripts/usage-shape-fixture.mjs), its hot window cut at
// 20 days and its cells STOOD ASIDE — the row road a person meets during the absorb pass after an ingest — so a 30-day view reaches
// past what the hub holds in memory. The server holds an ask on cue (the first, or the fill) to photograph each state.
//   ① THE EARLY PARTIAL: the first ask (early=1) answers at once — «so far» under every tile and on every panel, the partial line naming the day the
//      older usage starts, «Reading the rest… N s» after three seconds; the server saw ONE early ask then ONE fill ask
//      and the export held (a partial total is never written to a file as the whole)
//   ② FILLED: the fill lands — no «so far», no partial line, the export open, the totals larger
//   ③ DID NOT COME BACK: the fill held past the window's bound — said with its seconds and a Retry; the tiles keep «so far»; the
//      Retry (the hold lifted) fills it
//   ④ THE WAITED TIME: the first ask held — «Loading… N s» after three seconds, never a bare «Loading…» for ever
//   ⑤ A RANGE SWITCH never draws the old range's numbers as the new range's (the 7-day ask held: no tile while it waits)
//   ⑥ A WALK THAT STANDS ON A DISK (B-54e3, 主开发 r16052): the line says since when, «so far» under every tile; the window asks again by itself
//      and, once the disk answers, draws the newest usage and takes the line down with no press. RED: a window with no ask of its own keeps it.
//      Its own ask names every split drawn; a price somebody types in the editor stands while the newest usage comes in; a second ask that failed
//      beside a standing walk is asked again too
//   ⑦ A FILE THAT CANNOT BE READ (B-41bc, 主开发 r16491): the line names it, whole inside the window; the figures the hub has can be exported and
//      the button says «partial», there and in ⑥; the file reads again: the lines go with no press
//   ⑧ WHAT A PAIRED MACHINE COULD NOT READ (B-41bc unit 3): its line at the head of the window, the path whole inside it
// Pictures (①②③⑥⑦⑧ at desktop width and at a phone's, en and zh): the kit's --shots folder (VS_UI_SHOTS_DIR), else a scratch folder.
// Requires google-chrome (SKIP without). Run: node scripts/test-usage-window-wait-chrome.mjs
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { writeUsageShapeLedger } from './usage-shape-fixture.mjs';
import { frontState, becameFront, frontShot, bringTab } from './cdp-front-shot.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { checker, verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-usage-window-wait-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const TRANSCRIPT = [];
const { ok, report } = checker({ log: (l) => { TRANSCRIPT.push(String(l)); console.log(l); } });
const say = (l) => { TRANSCRIPT.push(String(l)); console.log(l); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lateRow = 0;   // ⑥: the messages said while a walk stands
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-usage-window-wait-chrome') : scratch('usage-wait-shots');
fs.mkdirSync(SHOTS, { recursive: true });
process.on('exit', () => { try { fs.writeFileSync(path.join(SHOTS, 'run.log'), TRANSCRIPT.join('\n') + '\n'); } catch { } });

// ── the bundle: the REAL window of the tree on a stub app (one window host, settings in memory); window.__bounds = the suite's bounds
const esbuild = require(path.join(repo, 'node_modules/esbuild'));
const dir = scratch('usage-wait-win'), home = scratch('usage-wait-home'), dataDir = scratch('usage-wait-data'), chromeHome = scratch('usage-wait-chrome-home'), chromeDir = scratch('usage-wait-chrome');
{
  const entry = `import { openUsageWindow } from ${JSON.stringify(path.join(repo, 'src/lib/usage-window.js'))};
const settings = new Map(), wins = new Map();
const app = { settings: { get: (k) => settings.get(k), set: (k, v) => settings.set(k, v) },
  wm: { windows: wins, revealWindow() {}, createWindow(o) { const content = document.getElementById('win'); content.textContent = ''; const w = { id: 'w' + (wins.size + 1), type: o.type, content, onClose: null }; wins.set(w.id, w); return w; } } };
window.__open = () => { for (const [id, w] of [...wins]) { w.onClose?.(); wins.delete(id); } return !!openUsageWindow(app, { bounds: window.__bounds }); };
window.__close = () => { for (const [id, w] of [...wins]) { w.onClose?.(); wins.delete(id); } return true; };`;
  const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  // the RED window: the same sources with two of ⑥'s cures taken out of src/lib/usage-window.js
  const redWindow = { name: 'red-window', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]usage-window\.js$/ }, (a) => { let t = fs.readFileSync(a.path, 'utf8');
    for (const cure of ["    if (state.view === 'pricing' && (state.pricingTyped || document.activeElement?.classList?.contains('usage-price-inp')) && !pricesHeldOf(state.data) && root.querySelector('.usage-price-inp')) return;\n", "    if (keys.length) qs.set('pivot', keys.join(','));"]) { if (t.split(cure).length !== 2) throw new Error('the red window: a cure is not where it was — ' + cure.trim()); t = t.replace(cure, ''); }
    return { contents: t, loader: 'js' }; }); } };
  await esbuild.build({ stdin: { contents: entry, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, 'win.js'), loader: { '.css': 'empty' }, logLevel: 'error', plugins: [stubBuildVersion] });
  await esbuild.build({ stdin: { contents: entry, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, 'win-red.js'), loader: { '.css': 'empty' }, logLevel: 'error', plugins: [stubBuildVersion, redWindow] });
}

// ── the server: the REAL route over the shaped ledger; the cells stood aside (the row road); every ask logged; holds on cue
const NOW = Date.now(), DAY = 864e5;
writeUsageShapeLedger(dataDir, { now: NOW });
const { UsageHistory } = require(path.join(repo, 'src/usage-history.js'));
const uh = new UsageHistory({ dataDir, homeDir: home });
uh.ledgerWindowMs = 20 * DAY;   // the hot window: 20 days — a 30-day view reaches past it
uh._loadEvents();
uh._evCache.cells = null;       // THE ROW ROAD: the cells stood aside, as during the absorb pass after an ingest
const CUT = uh._evCache.cutoff;
// ⑥: one call of the walk on the conversations' folders held (the walk's own wait stays around it)
let holdWalk = null, walkHeld = 0;
{ const wait = uh._walkWait; uh._walkWait = function (what, work, where) { const h = where === undefined ? null : holdWalk; return wait.call(this, what, () => { if (!h) return work(); walkHeld++; return h.p.then(work); }, where); }; }
const SAID_IN = path.join(uh.projectsDir, '-w-wait', '0b0e5f1e-0000-4000-8000-0000000000bb.jsonl');   // the file the next function says its lines in
function sayOneMore() {
  const k = ++lateRow, dir1 = path.join(uh.projectsDir, '-w-wait'), sid = '0b0e5f1e-0000-4000-8000-0000000000bb'; fs.mkdirSync(dir1, { recursive: true });
  fs.appendFileSync(path.join(dir1, sid + '.jsonl'), JSON.stringify({ type: 'assistant', timestamp: new Date(Date.now() - 1000).toISOString(), sessionId: sid, cwd: '/w/wait', requestId: 'req_wait_' + k, message: { id: 'msg_wait_' + k, role: 'assistant', model: 'claude-sonnet-4-5', content: [], usage: { input_tokens: 10, output_tokens: 20 } } }) + '\n');
}
const handlers = {};
require(path.join(repo, 'src/server/account-usage-routes.js')).create({ app: new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } }), rootDir: repo, engine: {}, serverSetting: () => undefined,
  getUsageHistory: () => uh, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
const LOG = [];
const hold = () => { let release; const p = new Promise((r) => { release = r; }); return { p, release }; };
let redPage = false;   // the next page is given the RED window
let harvestSays = '{"hosts":{}}';   // what the paired machines' harvest answers the window (⑧)
let holdEarly = null, holdFill = null, failFill = 0;   // failFill: so many whole asks are refused by name
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style.css"><style>body{margin:0;background:#000}#win{position:absolute;left:0;top:0;width:860px;height:600px}</style></head><body><div id="win" class="window-content"></div><script src="/win.js"></script></body></html>`); return; }
  if (u.pathname === '/win.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(path.join(dir, redPage ? 'win-red.js' : 'win.js'))); return; }
  if (u.pathname === '/style.css') { res.writeHead(200, { 'Content-Type': 'text/css' }); res.end(fs.readFileSync(path.join(repo, 'public/style.css'))); return; }
  if (u.pathname === '/api/usage-stats') {
    const q = Object.fromEntries(u.searchParams), early = q.early === '1';
    const asked = { early, only: q.only || null, days: q.from ? Math.round((NOW - Number(q.from)) / DAY) : null, requests: null, own: !!q.again, splits: String(q.pivot || '').split(',').filter(Boolean).sort().join() }; LOG.push(asked);   // requests: the answer's own total (a tile abbreviates it); own: the window asked by itself
    if (!early && !q.only && failFill > 0) { failFill--; res.writeHead(429, { 'Content-Type': 'application/json' }); res.end('{"error":"refused in this harness"}'); return; }
    const h = early ? holdEarly : (q.only ? null : holdFill);
    if (h) await h.p;
    let code = 200;
    await handlers['GET /api/usage-stats']({ query: q, on() { } }, { writableEnded: false, status(c) { code = c; return this; }, json(b) { asked.requests = b.totals ? b.totals.requests : null; if (res.writableEnded || res.destroyed) return; res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(b)); } });
    return;
  }
  if (u.pathname === '/api/usage-stats/harvest-hosts') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(harvestSays); return; }
  if (u.pathname.startsWith('/brand/')) { const f = path.join(repo, 'public', path.normalize(u.pathname)); if (f.startsWith(path.join(repo, 'public/brand/')) && fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(fs.readFileSync(f)); return; } }
  res.writeHead(404, { 'Content-Type': 'application/json' }); res.end('{"error":"not in this harness"}');
});
const PORT = await freePort(), CDP_PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { srv.close(); } catch { } for (const d of [chromeDir, dir, home, dataDir, chromeHome]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const WebSocket = require(path.join(repo, 'node_modules/ws'));
const FS = frontState();
const tgt = await waitPageTarget(CDP_PORT, { child: chrome });   // the door's wait: a browser that never answers is the run's law, said by name
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const bring = bringTab(CDP_PORT, tgt.id);
becameFront(FS, tgt.id, bring);
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // the onboarding preset (test-architecture §47)
const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result && r.result.result ? r.result.result.value : undefined; };
const until = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(100); } return false; };
const WIDTHS = { desktop: { vw: 900, vh: 640, w: 860, h: 600, mobile: false, dpr: 1 }, phone: { vw: 390, vh: 780, w: 390, h: 780, mobile: true, dpr: 2 } };
let langScript = null;
async function load(lang, width) {
  const W = WIDTHS[width];
  await cdp('Emulation.setDeviceMetricsOverride', { width: W.vw, height: W.vh, deviceScaleFactor: W.dpr, mobile: W.mobile });
  if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
  langScript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` })).result.identifier;
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  const up = await until('typeof window.__open === "function"');
  await ev(`(() => { const w = document.getElementById('win'); w.style.width = '${W.w}px'; w.style.height = '${W.h}px'; return true; })()`);
  return up;
}
// the picture shows the partial line (on a phone the controls fill half the screen): the line under the totals scrolled into view first
const shot = (name, width) => frontShot(FS, tgt.id, bring, async () => { const W = WIDTHS[width]; await ev(`(() => { const n = document.querySelector('#win .usage-ledger-note'); if (n) n.scrollIntoView({ block: 'center' }); return true; })()`); await sleep(300); const { result } = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W.w, height: W.h, scale: 1 } }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(result.data, 'base64')); return name; }, { name: `picture ${name}`, say });
const VIEW = `(() => { const r = document.getElementById('win'); const tiles = [...r.querySelectorAll('.usage-tile')]; const req = tiles.find((x) => /Requests|请求/.test(x.querySelector('.usage-tile-l')?.textContent || ''));
  return { tiles: tiles.length, soFar: r.querySelectorAll('.usage-tile-p').length, early: [...r.querySelectorAll('.usage-ledger-note-early')].map((n) => n.textContent),
    stands: r.querySelector('.usage-ledger-note-walk-stands')?.textContent || null, reading: r.querySelector('.usage-ledger-note-fill-reading')?.textContent || null, failed: r.querySelector('.usage-ledger-note-fill-failed')?.textContent || null, retry: !!r.querySelector('.usage-fill-retry'),
    wait: r.querySelector('.usage-wait-said')?.textContent || null, exportOff: !!r.querySelector('.usage-export')?.disabled, exportSays: r.querySelector('.usage-export')?.textContent || null, where: r.querySelector('.usage-ledger-note-walk-where')?.textContent || null, fits: (() => { const w = r.querySelector('.usage-ledger-note-walk-where'); return !!w && w.scrollWidth <= w.clientWidth && w.getBoundingClientRect().right <= r.getBoundingClientRect().right; })(), panels: r.querySelectorAll('.udash-panel').length, panelsSoFar: r.querySelectorAll('.udash-panel-p').length, requests: req ? Number(String(req.querySelector('.usage-tile-v').textContent).replace(/[^0-9]/g, '')) : null, empty: r.querySelector('.usage-empty')?.textContent || null }; })()`;
const view = () => ev(VIEW);
/** the day the older usage starts, in the page's own sentence words (page-time stampAt words: «Nov 14» / «11月14日») */
const dayWords = (lang) => { const x = new Date(CUT); return lang === 'zh' ? `${x.getMonth() + 1}月${x.getDate()}日` : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
let n = 0;
try {
  for (const lang of ['en', 'zh']) for (const width of ['desktop', 'phone']) {
    const tag = `${lang} ${width}`;
    console.log(`①②③ ${tag}: the early partial, filled, did not come back`);
    ok(verdictOf(await load(lang, width)), `${tag}: the page loaded the window's bundle`);
    // ① THE EARLY PARTIAL — the fill held
    LOG.length = 0; holdFill = hold();
    await ev('(() => { window.__bounds = { fill: 60000 }; return window.__open(); })()');
    const e1 = await until(`(() => { const v = ${VIEW}; return v.soFar > 0 && v.early.length > 0 && !!v.reading; })()`, 15000);
    const v1 = await view();
    ok(e1 && v1.soFar === v1.tiles && v1.tiles >= 8 && v1.panels > 0 && v1.panelsSoFar === v1.panels && v1.exportOff && v1.early.some((l) => l.includes(dayWords(lang))) && LOG.filter((r) => r.early).length === 1 && LOG.filter((r) => !r.early && !r.only).length === 1,
      `${tag} ①: «so far» under all ${v1.tiles} tiles and on all ${v1.panels} panels, the export held, the partial line naming ${dayWords(lang)} (${JSON.stringify(v1.early)}), «${v1.reading}»; the server saw ${LOG.filter((r) => r.early).length} early ask(s), ${LOG.filter((r) => !r.early && !r.only).length} fill ask(s)`, v1);
    await shot(`${++n}-early-partial-${width}-${lang}`, width);
    // ② FILLED
    holdFill.release(); holdFill = null;
    const e2 = await until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && v.soFar === 0 && v.early.length === 0 && !v.reading; })()`, 30000);
    const v2 = await view();
    ok(e2 && v2.requests > v1.requests && !v2.exportOff && v2.panelsSoFar === 0, `${tag} ②: filled — no «so far», no partial line, the export open; requests ${v1.requests} → ${v2.requests}`, v2);
    await shot(`${++n}-filled-${width}-${lang}`, width);
    // ③ DID NOT COME BACK — the fill held past the window's bound (3 s here)
    holdFill = hold();
    await ev('(() => { window.__bounds = { fill: 3000 }; return window.__open(); })()');
    const e3 = await until(`(() => { const v = ${VIEW}; return !!v.failed && v.retry; })()`, 15000);
    const v3 = await view();
    ok(e3 && /3/.test(v3.failed) && v3.soFar === v3.tiles && v3.tiles >= 8 && v3.panelsSoFar === v3.panels, `${tag} ③: «${v3.failed}» with a Retry; «so far» kept under all ${v3.tiles} tiles`, v3);
    await shot(`${++n}-not-back-${width}-${lang}`, width);
    holdFill.release(); holdFill = null;
    if (lang === 'en' && width === 'desktop') {
      await ev(`(() => { document.querySelector('#win .usage-fill-retry').click(); return true; })()`);
      const e3b = await until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && v.soFar === 0 && !v.failed; })()`, 30000);
      ok(e3b, `${tag} ③: the Retry (the hold lifted) fills it`, await view());
      // ④ THE WAITED TIME — the first ask held
      console.log('④ the waited time: the first ask held');
      holdEarly = hold();
      await ev('(() => { window.__bounds = { fill: 60000 }; return window.__open(); })()');
      await sleep(3400);
      const v4 = await view();
      ok(/^Loading… [3-9] s$/.test(v4.wait || '') && v4.tiles === 0, `④ the first ask held: «${v4.wait}» after three seconds, no tile`, v4);
      holdEarly.release(); holdEarly = null;
      await until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && v.soFar === 0; })()`, 30000);
      // ⑤ A RANGE SWITCH — the 7-day ask held: the 30-day numbers are never drawn as the 7 days'
      console.log('⑤ a range switch never shows the old range\'s numbers as the new range\'s');
      holdEarly = hold();
      const clicked = await ev(`(() => { const b = [...document.querySelectorAll('#win button')].find((x) => x.textContent.trim() === '7 days'); if (!b) return false; b.click(); return true; })()`);
      await sleep(600);
      const v5 = await view();
      ok(clicked && v5.tiles === 0 && /^Loading…/.test(v5.wait || ''), `⑤ 7 days asked (held): «${v5.wait}», ${v5.tiles} tiles drawn — no 30-day number under the 7-day button`, v5);
      holdEarly.release(); holdEarly = null;
      const e5 = await until(`(() => { const v = ${VIEW}; return v.tiles >= 8; })()`, 30000);
      const v5b = await view();
      ok(e5 && v5b.requests > 0 && v5b.requests < v2.requests, `⑤ the 7-day numbers drawn once they landed: requests ${v5b.requests} (30 days: ${v2.requests})`, v5b);
    }
    // ⑥ A WALK THAT STANDS
    const standing = async (walk) => {
      uh.walkStandsMs = 200; uh.figuresWalkMs = 400; await uh.scanSettled(); holdWalk = hold(); walkHeld = 0; sayOneMore(); uh._lastScanAt = 0; uh.scan();
      for (const end = Date.now() + 15000; !walkHeld && Date.now() < end;) await sleep(5);
      await sleep(uh.walkStandsMs + 20); LOG.length = 0;
      await ev(`(() => { window.__bounds = { fill: 60000, walk: ${walk}, walkMost: ${walk} }; performance.clearResourceTimings(); return window.__open(); })()`);
    };
    const answers = async () => { holdWalk.release(); holdWalk = null; await uh.scanSettled(); uh.walkStandsMs = uh.figuresWalkMs = undefined; };
    await standing(700);
    const e6 = await until(`(() => { const v = ${VIEW}; return !!v.stands && v.tiles >= 8 && !v.reading; })()`, 20000);
    const v6 = await view(), wholes = () => LOG.filter((r) => !r.early && !r.only).length, last = () => (LOG.filter((r) => !r.early && !r.only && r.requests !== null).pop() || {}).requests;
    for (const end = Date.now() + 20000; wholes() < 3 && Date.now() < end;) await sleep(50);
    ok(e6 && walkHeld > 0 && v6.soFar === v6.tiles && (lang === 'zh' ? /没有回应/ : /has not answered since/).test(v6.stands) && wholes() >= 3, `${tag} ⑥: «${v6.stands}», «so far» under all ${v6.tiles} tiles; the window asked again by itself (${wholes()} whole asks)`, v6);
    // B-41bc: once the older usage is in too, the figures the hub has can be exported, and the button says what they lack
    const e6w = await until(`(() => { const v = ${VIEW}; return !!v.stands && v.early.length === 0 && v.tiles >= 8; })()`, 20000), v6w = await view();
    ok(e6w && !v6w.exportOff && (lang === 'zh' ? /不全/ : /partial/).test(v6w.exportSays), `${tag} ⑥: the export is open: «${v6w.exportSays}»`, v6w);
    await shot(`${++n}-walk-stands-${width}-${lang}`, width);
    const short = last(); await answers();
    const e6b = await until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && !v.stands && v.soFar === 0; })()`, 30000);
    const v6b = await view();
    ok(e6b && last() === short + 1 && !v6b.exportOff && !(lang === 'zh' ? /不全/ : /partial/).test(v6b.exportSays), `${tag} ⑥: the disk answered — with no press the line is gone and the newest usage is in (${short} → ${last()} requests)`, v6b);
    // ⑦ A FILE THAT CANNOT BE READ (B-41bc): which one, its whole path inside the window; the export open; it reads again, the lines go with no press
    { const P = fs.promises, open0 = P.open, file = SAID_IN; P.open = async (p, ...a) => { if (String(p) === file) throw Object.assign(new Error('made up: refused'), { code: 'EIO' }); return open0.call(P, p, ...a); };
      sayOneMore(); uh._lastScanAt = 0; uh.scan(); await uh.scanSettled(); LOG.length = 0;
      await ev(`(() => { window.__bounds = { fill: 60000, walk: 1500, walkMost: 1500 }; return window.__open(); })()`);
      const e7 = await until(`(() => { const v = ${VIEW}; return !!v.where && v.early.length === 0 && v.tiles >= 8; })()`, 20000), v7 = await view();
      ok(e7 && v7.where.includes(file) && v7.fits && v7.soFar === v7.tiles && !v7.exportOff && (lang === 'zh' ? /不全/ : /partial/).test(v7.exportSays), `${tag} ⑦: «${v7.where}», whole inside the window; «${v7.exportSays}»`, v7);
      await shot(`${++n}-file-unread-${width}-${lang}`, width);
      P.open = open0; uh._lastScanAt = 0; const e7b = await until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && !v.where && v.soFar === 0; })()`, 30000);
      ok(e7b, `${tag} ⑦: the file reads again, the lines are gone with no press`, await view()); }
    // ⑧ WHAT A PAIRED MACHINE COULD NOT READ (B-41bc unit 3): its own line at the head of the window, the path whole inside it; a machine whose harvest failed says that alone
    { const place = '/srv/' + 'a-long-folder-name/'.repeat(8) + 'rollout-1.jsonl', since = Date.now() - 36e5, unread = { n: 3, code: 'EIO', place, more: 2, since };
      harvestSays = JSON.stringify({ hosts: { 'box-one': { added: 0, unread }, 'box-two': { error: 'made up: it does not answer', unread }, 'box-three': { added: 0 } } });
      await ev(`(() => { window.__bounds = { fill: 60000, walk: 1500, walkMost: 1500 }; return window.__open(); })()`);
      const BOX = `(() => { const r = document.getElementById('win'), b = r.querySelector('.usage-harvest-unread'); return b ? { rows: [...b.children].map((x) => x.textContent), fits: b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= r.getBoundingClientRect().right, tiles: r.querySelectorAll('.usage-tile').length, soFar: r.querySelectorAll('.usage-tile-p').length } : null; })()`;
      const e8 = await until(`(() => { const v = ${BOX}; return !!v && v.tiles >= 8; })()`, 20000), v8 = await ev(BOX); harvestSays = '{"hosts":{}}';
      ok(e8 && v8.rows.length === 1 && v8.rows[0].startsWith('box-one') && v8.rows[0].includes(place) && v8.rows[0].includes(lang === 'zh' ? '另有 2 处' : 'and 2 more') && v8.fits, `${tag} ⑧: «${v8 && v8.rows[0]}», whole inside the window`, v8);
      await shot(`${++n}-machine-unread-${width}-${lang}`, width); }
    if (lang === 'en' && width === 'desktop') {
      await standing(36e5);
      // the WHOLE answer beside the standing walk is drawn: the disk's line alone, no line of the early answer (its older days) any more
      const filled = async () => { for (const end = Date.now() + 20000; last() === undefined && Date.now() < end;) await sleep(20); return until(`(() => { const v = ${VIEW}; return !!v.stands && v.tiles >= 8 && v.early.length === 0; })()`, 20000); };
      const up = await filled();
      const n0 = wholes(); await answers(); await sleep(2500);
      const v6c = await view();
      ok(up && n0 > 0 && !!v6c.stands && v6c.soFar === v6c.tiles && wholes() === n0, '⑥ RED: a window that does not ask again by itself keeps the line and the short figures', v6c);
      // the page has taken every own ask the server answered (its own list of what it fetched), and had a moment to draw it
      const taken = async () => { const k = LOG.filter((r) => r.own && r.requests !== null).length; const all = await until(`performance.getEntriesByType('resource').filter((e) => /[?&]again=/.test(e.name)).length >= ${k}`, 20000); await ev('new Promise((r) => setTimeout(() => r(true), 300))'); return all; };
      const whole = () => until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && !v.stands && v.soFar === 0; })()`, 20000);
      // a price typed in the editor while the walk stands: the newest usage comes in behind it, the typing stands, the way back draws the figures
      // (key: false = the field is only stood in, nothing is typed yet: a paint would take the focus, and the next key would go nowhere)
      const typeOne = async (key = true) => {
        await standing(700); const drawnWhole = await filled();
        const typed = await ev(`(() => { const b = [...document.querySelectorAll('#win button')].find((x) => /^Pricing/.test(x.textContent.trim())); if (!b) return 'no button'; b.click(); const i = document.querySelector('#win .usage-pricing .usage-price-inp'); if (!i) return 'no field'; window.__field = i; if (${!key}) { i.focus(); return 'focus'; } i.value = '7.77'; i.dispatchEvent(new Event('input', { bubbles: true })); return 'typed'; })()`);
        const was = last(); await answers();
        for (const end = Date.now() + 20000; !(last() > was) && Date.now() < end;) await sleep(50);
        const all = await taken(), field = await ev(`document.querySelector('#win .usage-pricing .usage-price-inp')?.value || null`), inField = await ev('document.activeElement === window.__field && window.__field.isConnected');
        await ev(`(() => { const b = [...document.querySelectorAll('#win button')].find((x) => /Back to dashboard/.test(x.textContent)); if (b) b.click(); return !!b; })()`);
        return { drawnWhole, typed, was, now: last(), all, field, inField, back: await whole() };
      };
      // a split drawn while the walk stands (the sessions by origin, once on screen): every own ask after it names it
      const splitOne = async () => {
        await standing(700); const drawnWhole = await filled();
        await ev(`(() => { const b = document.querySelector('#win .usage-body'); b.scrollTop = b.scrollHeight; return true; })()`);
        for (const end = Date.now() + 20000; !LOG.some((r) => r.only === 'pivots') && Date.now() < end;) await sleep(20);
        const split = (LOG.find((r) => r.only === 'pivots') || {}).splits || null, from = LOG.length, mine = () => LOG.slice(from).filter((r) => r.own);
        for (const end = Date.now() + 20000; mine().length < 3 && Date.now() < end;) await sleep(20);
        const later = mine().slice(1); await answers();   // the first may have left before the panel's
        return { drawnWhole, split, later: later.map((r) => r.splits), named: !!split && later.length >= 2 && later.every((r) => r.splits.split(',').includes(split)), back: await whole() };
      };
      const t1 = await typeOne(), f1 = await typeOne(false), s1 = await splitOne();
      ok(t1.drawnWhole && t1.typed === 'typed' && t1.now === t1.was + 1 && t1.all && t1.field === '7.77' && t1.back, `⑥ a price typed in the editor (${t1.field}) stands while the newest usage comes in (${t1.was} → ${t1.now} requests); the way back draws it`, t1);
      ok(f1.drawnWhole && f1.typed === 'focus' && f1.now === f1.was + 1 && f1.all && f1.inField && f1.back, '⑥ a price field somebody stands in, nothing typed yet: the focus stays in it while the newest usage comes in', f1);
      ok(s1.drawnWhole && s1.named && s1.back, `⑥ each own ask after a split was drawn names it (${s1.split}) — none is kept older than the totals`, s1);
      redPage = true; await load(lang, width); const t2 = await typeOne(), f2 = await typeOne(false), s2 = await splitOne(); redPage = false; await load(lang, width);
      ok(t2.drawnWhole && t2.typed === 'typed' && t2.now === t2.was + 1 && !!t2.field && t2.field !== '7.77', `⑥ RED: a paint that comes by itself builds the editor anew — the typed price is gone (${t2.field})`, t2);
      ok(f2.drawnWhole && f2.typed === 'focus' && f2.now === f2.was + 1 && !f2.inField, '⑥ RED: the same paint takes the focus out of the field', f2);
      ok(s2.drawnWhole && !!s2.split && s2.later.length >= 2 && !s2.named, '⑥ RED: without that line none of the own asks names the drawn split', s2);
      // somebody types, the prices become unreadable (the editor says so, the typing is gone), they read again: the table comes back by itself
      await standing(700); await filled(); const facts = uh.pricesFacts;
      await ev(`(() => { [...document.querySelectorAll('#win button')].find((x) => /^Pricing/.test(x.textContent.trim())).click(); const i = document.querySelector('#win .usage-pricing .usage-price-inp'); i.value = '7.77'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      uh.pricesFacts = () => ({ held: true }); const gone = await until(`!!document.querySelector('#win .usage-pricing .usage-prices-typed') && !document.querySelector('#win .usage-price-inp')`, 20000);
      uh.pricesFacts = facts; const again = await until(`!document.querySelector('#win .usage-prices-typed') && !!document.querySelector('#win .usage-price-inp')`, 20000);
      await ev(`(() => { window.__field = document.querySelector('#win .usage-price-inp'); return true; })()`); await answers();
      const anew = await until(`!!document.querySelector('#win .usage-price-inp') && document.querySelector('#win .usage-price-inp') !== window.__field`, 20000);   // nothing is typed in the new table: what comes is drawn
      ok(gone && again && anew, '⑥ the prices unreadable while somebody typed: said in the editor; readable again, the table is back by itself and holds no paint back', { gone, again, anew });
      // the second ask refused while the walk stands: the line promises an ask by itself, and it comes
      failFill = 1; await standing(3000);
      const e6e = await until(`(() => { const v = ${VIEW}; return !!v.failed && !!v.stands; })()`, 20000);
      await answers();
      const e6f = await until(`(() => { const v = ${VIEW}; return v.tiles >= 8 && !v.failed && !v.stands && v.soFar === 0; })()`, 30000);
      ok(e6e && e6f && failFill === 0, '⑥ the second ask was refused beside a standing walk: said, and asked again by itself until it is whole', await view());
    }
    await ev('window.__close()');
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally { try { ws.close(); } catch { } if (holdFill) holdFill.release(); if (holdEarly) holdEarly.release(); if (holdWalk) holdWalk.release(); }
say(`pictures: ${SHOTS}`);
report();
