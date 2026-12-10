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
// Pictures (①②③ at desktop width and at a phone's, en and zh): the kit's --shots folder (VS_UI_SHOTS_DIR), else a scratch folder.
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
  await esbuild.build({ stdin: { contents: entry, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, 'win.js'), loader: { '.css': 'empty' }, logLevel: 'error', plugins: [stubBuildVersion] });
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
const handlers = {};
require(path.join(repo, 'src/server/account-usage-routes.js')).create({ app: new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } }), rootDir: repo, engine: {}, serverSetting: () => undefined,
  getUsageHistory: () => uh, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
const LOG = [];
const hold = () => { let release; const p = new Promise((r) => { release = r; }); return { p, release }; };
let holdEarly = null, holdFill = null;
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style.css"><style>body{margin:0;background:#000}#win{position:absolute;left:0;top:0;width:860px;height:600px}</style></head><body><div id="win" class="window-content"></div><script src="/win.js"></script></body></html>`); return; }
  if (u.pathname === '/win.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(path.join(dir, 'win.js'))); return; }
  if (u.pathname === '/style.css') { res.writeHead(200, { 'Content-Type': 'text/css' }); res.end(fs.readFileSync(path.join(repo, 'public/style.css'))); return; }
  if (u.pathname === '/api/usage-stats') {
    const q = Object.fromEntries(u.searchParams), early = q.early === '1';
    LOG.push({ early, only: q.only || null, days: q.from ? Math.round((NOW - Number(q.from)) / DAY) : null });
    const h = early ? holdEarly : (q.only ? null : holdFill);
    if (h) await h.p;
    let code = 200;
    await handlers['GET /api/usage-stats']({ query: q, on() { } }, { writableEnded: false, status(c) { code = c; return this; }, json(b) { if (res.writableEnded || res.destroyed) return; res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(b)); } });
    return;
  }
  if (u.pathname === '/api/usage-stats/harvest-hosts') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"hosts":{}}'); return; }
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
    reading: r.querySelector('.usage-ledger-note-fill-reading')?.textContent || null, failed: r.querySelector('.usage-ledger-note-fill-failed')?.textContent || null, retry: !!r.querySelector('.usage-fill-retry'),
    wait: r.querySelector('.usage-wait-said')?.textContent || null, exportOff: !!r.querySelector('.usage-export')?.disabled, panels: r.querySelectorAll('.udash-panel').length, panelsSoFar: r.querySelectorAll('.udash-panel-p').length, requests: req ? Number(String(req.querySelector('.usage-tile-v').textContent).replace(/[^0-9]/g, '')) : null, empty: r.querySelector('.usage-empty')?.textContent || null }; })()`;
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
    await ev('window.__close()');
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally { try { ws.close(); } catch { } if (holdFill) holdFill.release(); if (holdEarly) holdEarly.release(); }
say(`pictures: ${SHOTS}`);
report();
