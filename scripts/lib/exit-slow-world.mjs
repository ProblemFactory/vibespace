// scripts/lib/exit-slow-world.mjs — THE WORLD of the exit-on-a-slow-link roads (主开发 r11904, lane bl-tests-chrome), MOVED VERBATIM
// out of scripts/test-exit-slow-chrome.mjs so the exit-forward measure (scripts/test-exit-forward-measure.mjs) shares it: the throwaway
// worktree server, the other site beside it (its 204 page), Chrome at 382×580 over CDP, the diary's read, the bundles rebuilt with a
// round's rules, and the roads (⑤ / ⑥ slow, ⑦ the cancelled exit, ⑧ the tap, ⑨ / ⑩ the pending input). Importing it builds the world
// once (top-level); a script then runs its roads and judges them. Nothing here judges: the gate suite's checks stay in the suite.
// The only edits to the moved lines: the relative import paths (one folder deeper) and `repo` (two folders up).
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from '../scratch.mjs';
import { loadPage, afterNavigation } from '../cdp-page-load.mjs';
import { jointStep, bootPlaced } from '../joint-step.mjs';   // 主开发 r12016 / r12102: THE JOINT STEP, one helper for the four iframe-road suites
import { buildClientBundleApi } from '../client-bundle.mjs';   // 主开发 r11913 (2a): the rounds through THE product's client step
import { mintRoot, startHub, strippedEnv } from '../hub-boot.mjs';
import { armWatchdog } from '../suite-watchdog.mjs';
import { verdictOf, gateOf } from './check.mjs';
import { driverEnv } from './keeper-record-ends.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from '../scratch.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): the start's own temp folder
// B-1279 slice 3 (主开发 r11149, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-exit-slow-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT, AUX_PORT] = await freePorts(3);
const root = mintRoot('exit-slow-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeRoot = scratch('exit-slow-chrome');
const ORIGIN = `http://127.0.0.1:${PORT}`;
const AUX = `http://localhost:${AUX_PORT}`; // another site
const auxKept = [];
const keptSince = (k0, url) => auxKept.slice(k0).some((x) => x.url === url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── throwaway server in a worktree (no rebuild: overlays the built public/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const stubPath = `${wt}-claude-stub`; // never a vendor CLI: the boot probes get a version and nothing else
fs.writeFileSync(stubPath, '#!/bin/sh\nfor a in "$@"; do case "$a" in --version) echo "2.1.288 (Claude Code) stub"; exit 0;; esac; done\nexit 0\n', { mode: 0o755 });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
// the other site: /link — one link (the older document's embedded page); /p204-<n> — a page the first time, then 204
// (no-store + an unload listener, so a back asks the site again — test-exit-hop-chrome's measured trap; on Chrome 158 the
// listener runs only by «Permissions-Policy: unload=self» — test-exit-hop-chrome's r5133 note); /plain-<n> — a page
// 主开发 r13667 (row B-0673, ⑦'s probe): /answered — the instant (and the status) of each answer of a /p204- page, so the road can
// print when the page before VibeSpace answered its 204 against the stay and the next back
const aux = spawn(process.execPath, ['-e', `const hits = {}, ans = {}; require('http').createServer((q, s) => {
  const p = q.url.split('?')[0]; hits[p] = (hits[p] || 0) + 1;
  s.setHeader('content-type', 'text/html');
  const page = '<title>other</title><h1>another site</h1>';
  if (p === '/hits') return s.end(JSON.stringify(hits));
  if (p === '/answered') return s.end(JSON.stringify(ans));
  if (p === '/link') return s.end('<a href="/b" style="display:block;width:100%;height:200px;background:#eee">follow</a>');
  if (p.startsWith('/p204-')) { s.setHeader('cache-control', 'no-store'); s.setHeader('permissions-policy', 'unload=self'); (ans[p] = ans[p] || []).push([Date.now(), hits[p] > 1 ? 204 : 200]); if (hits[p] > 1) { s.statusCode = 204; return s.end(); } return s.end(page + '<script>addEventListener("unload", () => {});</script>'); }
  s.end(page);
}).listen(${AUX_PORT}, '127.0.0.1')`], { stdio: 'ignore', env: { ...process.env, HOME: chromeHome } });   // rule nine: the suite's own aux server carries a HOME in the root
let chrome = null;
const cleanup = () => {
  try { chrome?.kill('SIGKILL'); } catch {}
  try { aux.kill('SIGKILL'); } catch {}
  for (const d of [chromeRoot, stubPath]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch {} }
};
process.on('exit', cleanup);
const PENDS = new Map();
// run bare (no gate) the suite assumes its ci.mjs row's budget (budgetFor: a chrome heavy row, 900 s) and says so
const BARE = !process.env.VIBESPACE_SUITE_BUDGET_MS;
const WD = armWatchdog({ capMs: 840e3, env: BARE ? { ...process.env, VIBESPACE_SUITE_BUDGET_MS: '900000' } : process.env, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });
console.log(`watchdog: ${Math.round(WD.deadline.ms / 1000)} s (${WD.deadline.capped ? "the suite's own ceiling" : 'the budget − 30 s'}; the budget ${Math.round(WD.deadline.budgetMs / 1000)} s — ${BARE ? "a bare run: its ci.mjs row's" : "the gate's"})`);
await hub.ready();
/** What is left of the suite's own clock (ms), counted from the process's start: the forward measure asks it before each pair of tries. */
const timeLeft = () => WD.deadline.ms - process.uptime() * 1000;

// ── raw CDP onto the Chrome of the moment ──
const WebSocket = require('ws');
let sock = null, seq = 0, appLoads = 0, restores = 0;
const pend = new Map(), pageErrors = [];
/** The older document's HTML held this long (0 = answered at once): the Fetch domain's paused requests. */
let holdMs = 0;
const held = [];
// THE BROWSER'S OWN WORD (row B-0673 unit 1, 主开发 r15145; tests only): a back of the browser's steps over every entry it has MARKED as
// skippable, and it says each mark itself, as the DevTools issue below (Audits.issueAdded). Kept with the instant it ARRIVED here:
// Audits.enable also hands over the issues collected before it, so a count is taken between two instants of a road, never from the
// start. Nothing here judges, and a browser that will not tell its issues is said by name («unread»), never read as a nought
const MARK = 'NavigationEntryMarkedSkippable', marks = [];
let marksTold = false;
const marksIn = (a, b) => marks.filter((t) => t >= a && t < b);
const onMessage = (d) => {
  const m = JSON.parse(d);
  if (m.method === 'Audits.issueAdded' && m.params.issue?.details?.genericIssueDetails?.errorType === MARK) marks.push(Date.now());
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId && m.params.frame.url.startsWith(ORIGIN)) { if (m.params.type === 'BackForwardCacheRestore') restores++; else appLoads++; }
  if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId && m.params.type === 'BackForwardCacheRestore' && !m.params.frame.url.startsWith(ORIGIN)) auxKept.push({ t: Date.now(), url: m.params.frame.url }); // a page of the other site shown again from the cache (r5133)
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
  if (m.method === 'Fetch.requestPaused') {
    const { requestId, request } = m.params, go = () => cdp('Fetch.continueRequest', { requestId }).catch(() => { });
    if (holdMs && request.url === ORIGIN + '/') { held.push({ at: Date.now(), ms: holdMs }); setTimeout(go, holdMs); } else go();
  }
};
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return await evalJs(expr); } catch { return false; } };
/** Chrome with the back/forward cache off or on, its first page target attached (the init scripts on it). */
let saidBrowser = false;   // 主开发 r13124 (2) / r13136: the browser's version from its OWN answer (the suite hands it a fixed user agent: no other line shows it)
const sayBrowser = async () => { if (saidBrowser) return; saidBrowser = true; try { const v = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(); console.log(`  · the browser: ${v.Browser} (its own answer, /json/version)`); } catch (e) { console.log(`  · the browser: its version unread (${e && e.message})`); } };
/** `screen` (row B-0673 unit 1): { display, auth } — an X display of the CALLER's own; the browser is then HEADED on it, its toolbar there to
 *  press (the one scrub drops the runner's display, so the caller's is set after it). None: headless, as every road of the suite.
 *  `tag`: the profile folder's name, for a caller that starts one cache mode twice. */
const launch = async (cache, { screen = null, tag = cache } = {}) => {
  const dir = path.join(chromeRoot, tag); fs.mkdirSync(dir, { recursive: true });
  // B-1279 slice 3 (主开发 r11149, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, ...(screen ? ['--ozone-platform=x11', '--window-position=0,0'] : ['--headless=new']), `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling',
    ...(cache === 'off' ? ['--disable-features=BackForwardCache'] : []), screen ? '--window-size=900,900' : '--window-size=382,580', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, ...(screen ? { DISPLAY: screen.display, XAUTHORITY: screen.auth } : {}) } });
  let target = null;
  for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {} if (!target) await sleep(250); }
  if (!target) throw new Error('chrome never exposed a CDP page target');
  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => sock.on('open', r)); sock.on('message', onMessage);
  await sayBrowser(); await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
  marksTold = await cdp('Audits.enable').then(() => true, (e) => { console.log(`  · the browser's issues are UNREAD (${e.message}): no mark below is counted`); return false; });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
};
const quit = async () => {
  try { sock.close(); } catch { }
  if (chrome && chrome.exitCode === null) { const gone = new Promise((r) => chrome.once('exit', r)); chrome.kill('SIGKILL'); await Promise.race([gone, sleep(3000)]); }
  chrome = null;
};
/** The older document's HTML held `ms` from now on (a cold cache: the HTTP cache off while held); 0 = the network as it is. */
const slowNet = async (ms) => {
  holdMs = ms;
  await cdp('Network.setCacheDisabled', { cacheDisabled: ms > 0 });
  if (ms) await cdp('Fetch.enable', { patterns: [{ urlPattern: '*', resourceType: 'Document', requestStage: 'Request' }] }); else await cdp('Fetch.disable');
};
const nav = async () => { const h = await cdp('Page.getNavigationHistory'); return { index: h.currentIndex, url: h.entries[h.currentIndex].url }; };
const onApp = (n) => n.url.startsWith(ORIGIN);
const key = async (dir) => { for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, modifiers: 1, key: dir, code: dir, windowsVirtualKeyCode: dir === 'ArrowLeft' ? 37 : 39, nativeVirtualKeyCode: dir === 'ArrowLeft' ? 37 : 39 }); };
/** The BROWSER's back (Alt+Left → NavigationController::GoBack, the intervention's path — Android's back takes it). */
const browserBack = async (wait = 700) => { await key('ArrowLeft'); await sleep(wait); };
/** A KEY OF THE PERSON'S BEFORE THE BACK (主开发 r17872; row B-0673). The stay's own push marks the page's entry, and a back steps over a marked entry;
 *  any key or touch takes the mark away. The suites' back IS a key, but the browser hears of a key by one road and acts on it by another: once in the
 *  hosted runs the back ran first (its index 35 to 33, the mark told at 3011 ms). So a key goes AHEAD of the back: Alt with F13, which the product takes
 *  for no tap (navInput: a key held with Alt) and binds to nothing. → true once the page has heard it; two answers of the browser and 250 ms stand behind that, for it does not say when the mark is gone */
const keyAhead = async () => {
  await evalJs("window.__keyAhead = 0; addEventListener('keydown', (e) => { if (e.key === 'F13') window.__keyAhead++; }, { capture: true, once: true }); true");
  for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, modifiers: 1, key: 'F13', code: 'F13', windowsVirtualKeyCode: 124, nativeVirtualKeyCode: 124 });
  const heard = await evalJs('window.__keyAhead === 1').catch(() => false);
  await nav(); await sleep(250);
  return heard;
};
const tapAt = async (x, y) => {
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(50);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(250);
};
/** A mouse's back button pressed and released (CDP: a command sent while a traversal is pending is answered at once —
 *  measured, round 6; only Runtime.evaluate waits for the commit). */
const mouseBack = async (x, y) => {
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'back', buttons: 8, clickCount: 1 }); await sleep(60);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'back', buttons: 0, clickCount: 1 });
};
/** A touch the browser takes: a vertical pan over the side bar (its pointerdown, then a pointercancel — measured). */
const pan = async (x, y0, y1) => {
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
  for (let y = y0; y1 < y0 ? y >= y1 : y <= y1; y += y1 < y0 ? -20 : 20) { await sleep(16); await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); }
  await sleep(30); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const phone = async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 382, height: 580, deviceScaleFactor: 2.75, mobile: true });
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
};
// B-1217 (13) unit 2: the boot is the navigation's own (loadPage for a navigate call, afterNavigation for one the PAGE makes —
// scripts/cdp-page-load.mjs: the old document is marked, a timeout is a named red); afterBoot() is what follows the boot
// kept AS IT IS (主开发 r14627): row B-0673's road (⑦, cancelBackRoad — its probe leg and its four notices) and the forward measure
// (test-exit-forward-measure imports it) keep the fixed 900 ms; every other road's boot takes afterBootFact
const afterBoot = async () => { await waitFor('!app.layoutManager._restoring', 15000); await sleep(900); };
// 主开发 r14627 (a) / r14632 / r15086: THE BOOT'S FACT, then the autosave gate PLACED — scripts/joint-step.mjs bootPlaced (its head says what it holds)
const afterBootFact = (where) => bootPlaced({ evalJs, sleep, where });
const atHome = async () => { await evalJs('document.querySelectorAll("[data-popover]").forEach((e) => e.remove()); if (!app.sidebar.isOpen) app.sidebar.toggle(true); true'); await sleep(300); };
const toasts = () => evalJs(`[...document.querySelectorAll('#global-toasts .global-toast-body')].map((e) => e.textContent)`).catch(() => []);
const TOAST = 'Press back again to exit';
const incidents = async () => ((await (await fetch(`${ORIGIN}/api/incidents`)).json()).incidents || []);
/** The tab's diary from t0 on — read on a VibeSpace page of the tab (its sessionStorage); off it, a fresh one is
 *  loaded in the tab to read it (after the road: its own rows come later than every judged one). */
const diaryFrom = async (t0) => {
  if (!onApp(await nav())) { await cdp('Page.navigate', { url: ORIGIN + '/?session=exit-slow-read' }); await waitFor('!!window.app', 20000); }
  return (await evalJs(`JSON.parse(sessionStorage.getItem('vibespace.navLog') || '[]')`).catch(() => [])).filter((r) => r.t >= t0 - 500);
};
const TOLD = new Set(['leave', 'rearm', 'hop', 'cost']);
const told = (rows) => rows.filter((r) => TOLD.has(r.k)).map(row).join(' ');
/** 主开发 r11902 (7a): the FORWARD STEP's rows (mobile-back.js forward()) — go1:<ms> its step onto the sentinel landed, go1-push its
 *  500 ms FALLBACK pushed a fresh entry instead; kept APART from `rows` (the legs read runs of those rows), so a red names it. */
const fwdTold = (rows) => rows.filter((r) => r.k === 'go1').map((r) => (r.push ? 'go1-push' : `go1:${r.ms}ms`)).join(' ');
const row = (r) => (r.k === 'rearm' ? `rearm:${r.why}` : r.k === 'leave' ? (r.why || (r.slow ? `slow:${r.slow}` : `${r.skip}/${r.load}`)) : r.k === 'hop' ? (r.slow ? `hop-slow:${r.slow}` : r.stay ? `hop-stay:${r.why}` : r.drop ? 'hop-drop' : `hop${r.n}`) : r.k === 'cost' ? `cost:${r.why || 'back'}` : r.k);

// ── the bundles: the shipped one, and the client rebuilt with ROUND 3's and with ROUND 6's rules ──
const bundleFile = path.join(wt, 'public/bundle.js');
const realBundle = fs.readFileSync(bundleFile);
const useBundle = (buf) => fs.writeFileSync(bundleFile, buf); // the index route stamps ?v=<mtime> per request: the next load runs it
/** Round 3's rules, from the tree's own mobile-back.js: the bound drops the intent and watches nothing after, a stay never
 *  re-arms, a tap while the go() is pending only drops the intent, and a late landing files nothing. */
const ROUND3 = [
  ["  const onLeave = () => { began = true; clearTimeout(bound); bound = setTimeout(() => { off(); stayed('cancelled'); linger(); listenTaps(); }, GONE_WAIT_MS); };", "  const onLeave = () => { began = true; clearTimeout(bound); bound = setTimeout(() => { off(); drop(); stayed('cancelled'); }, GONE_WAIT_MS); };"],
  ["  const onInput = () => {\n    off();\n    if (!began) { drop(); input(); return; }\n    stayed('input'); linger(); tapped('input');\n  };", "  const onInput = () => { off(); drop(); if (began) stayed('input'); else input(); };"],
  [" if (why === 'cancelled') rearm(why);", ''],
  ['  const late = slowExit({ navType: facts.type, prev, now: Date.now(), came, mine: navLogRead().filter((r) => r && r.d === DOC_ID) });', '  const late = false;'],
];
/** Round 6's rules (cb8c0a86's pending phase): while the go() is pending, a tap at the first pointerdown or keydown — any
 *  button, any key (the late watch's tap already ends in a pointerup). */
const ROUND6 = [
  ['  const onPendingInput = (e) => { if (tapOf(downs, e)) onInput(); };', "  const onPendingInput = (e) => { if (e.type === 'pointerdown' || e.type === 'keydown') onInput(); };"],
];
// 主开发 r11913 (2a): a round is built through THE product's client step (scripts/client-bundle.mjs buildClientBundleApi: the
// worktree's own src/client.js its entry, the round's mobile-back.js handed as an onLoad plugin) — never options of its own. The
// module's old hand-written options were the product's own word for word (主开发 r11913); the exit-forward measure proves it by its
// inputs before any try (r11914)
const buildRound = async (swaps, tag) => {
  const src = fs.readFileSync(path.join(wt, 'src/lib/mobile-back.js'), 'utf8');
  if (!swaps.every(([a]) => src.split(a).length === 2)) return null;
  const red = swaps.reduce((t, [a, b]) => t.replace(a, b), src);
  const { buf } = await buildClientBundleApi({ repo: wt, entry: path.join(wt, 'src/client.js'), plugins: [{ name: tag, setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]mobile-back\.js$/ }, () => ({ contents: red, loader: 'js' })); } }] });
  return buf || null;
};

// ── the roads ──
let nth = 0;
/** G7's road: the page before VibeSpace (`prev`), the older document with ONE iframe link followed inside it (a joint
 *  step the Navigation API never shows), a `?` load over it; at home the exit's first back (the toast). */
/** The joint step the last iframeRoad took (scripts/joint-step.mjs) — each road built on it hands it on in its result (joint), so a
 *  road whose step did not form is the suite's red BY ITS OWN NAME (主开发 r12016), never the product's. */
let lastJoint = null;
const iframeRoad = async (prev, tag) => {
  await phone();
  await cdp('Page.navigate', { url: prev }); await sleep(600);
  await loadPage(cdp, ORIGIN + '/', { bootMs: 25000 }); await afterBootFact(`${tag}'s first boot`); await tapAt(191, 300);
  lastJoint = await jointStep({ cdp, evalJs, tapAt, sleep, cdpPort: CDP_PORT, linkUrl: AUX + '/link' }); // the joint step, from the frame's own numbers (scripts/joint-step.mjs)
  await afterNavigation(cdp, () => evalJs(`location.href = '/?session=exit-slow-${tag}'; true`), { bootMs: 25000, what: 'after location.href = /?session=exit-slow-…' }); await afterBootFact(`${tag}'s ? load`); await tapAt(191, 300);
  await atHome(); await browserBack(300);
  return (await toasts()).includes(TOAST);
};
/** ⑤ / ⑥ — the exit's go() onto the older document, its HTML held `ms`: where the tab ends, what booted, what was filed. */
const slowRoad = async (ms) => {
  const armed = await iframeRoad(`${AUX}/plain-${++nth}`, `slow-${ms}`);
  const i0 = (await incidents()).length, l0 = appLoads, r0 = restores, h0 = held.length;
  await slowNet(ms);
  const t0 = Date.now();
  await browserBack(100); // the exit: its go() lands on the older document — held
  await sleep(ms + 2500); // never an evaluate while the traversal is pending (it waits for the commit)
  await slowNet(0);
  let n = await nav();
  const booted = onApp(n) && await waitFor('!!(window.app && app.ready)', 12000);
  if (booted) await sleep(1500); // the incident's POST
  n = await nav();
  const all = await incidents(), inc = all.slice(0, all.length - i0); // newest first
  const loads = appLoads - l0, restored = restores - r0; // before the diary's own read
  const rows = await diaryFrom(t0);
  return { armed, joint: lastJoint, held: held.length - h0, outside: n.url.startsWith(AUX), onApp: onApp(n), booted, loads, restored, rows: told(rows),
    slow: rows.find((r) => r.k === 'leave' && r.slow)?.slow || null, incidents: inc.map((x) => String(x.note || '').slice(0, 40)) };
};
// 主开发 r13667 (row B-0673): ⑦'s PROBE, tests only — it judges nothing. The hosted runner's first try of 2.369.447 read the next back
// LEAVING the page after the stay (the late-commit row at 4344 ms, an older document restored from the cache, no toast). Two causes
// fit and the log could not tell them apart: the exit's go() still pending when the rearm pushed (a slow 204), or Chrome skipping
// the page's entry pushed with no activation. What this prints tells them apart: the BROWSER's own entries (Page.getNavigationHistory:
// every entry, the other site's too) and the PAGE's (navigation.entries(): this origin's, each same-document or not) with
// history.state, at the stay and just before the next back; when the page before VibeSpace answered (its 200 at the road's start,
// its 204 to the exit), from the exit's own instant; and each told row of the diary with its time from that instant
const at0 = (u) => { const s = String(u || ''); return s.startsWith(ORIGIN) ? 'vs' + s.slice(ORIGIN.length) : s.startsWith(AUX) ? 'aux' + s.slice(AUX.length) : s.slice(0, 40); };
const historyShape = async (t0) => {
  const h = await cdp('Page.getNavigationHistory').catch(() => null);
  const page = await evalJs(`(() => { const n = globalThis.navigation; if (!n) return null; return { cur: n.currentEntry ? n.currentEntry.index : null, e: n.entries().map((x) => [x.index, x.url, x.sameDocument]) }; })()`).catch(() => null);
  const st = await evalJs('history.state').catch(() => null);
  return { at: Date.now() - t0, st, browser: h ? { cur: h.currentIndex, e: h.entries.map((x) => at0(x.url)) } : null, page: page ? { cur: page.cur, e: page.e.map(([i, u, same]) => `${i}:${at0(u)}${same ? '' : '·other-doc'}`) } : null };
};
const answersOf = async (prev, t0) => (await (await fetch(AUX + '/answered')).json().catch(() => ({})))[new URL(prev).pathname]?.map(([t, code]) => `${code}@${t - t0}`) || [];
/** THE MARKS AND THE STEPS in words (row B-0673 unit 1): how many times the browser said it marked an entry as skippable between the exit
 *  and the next back, each at its ms from the exit, and before the exit; whether its listener hears at all (`heard`, markCheck); and
 *  the browser's own index before → after each of the road's three backs (the first, the exit's, the next: two down = an entry skipped) */
const marksWords = (m, heard) => `marked skippable by the browser: ${!m ? 'UNREAD (it would not tell its issues)' : `${m.after.length}${m.after.length ? ` (at ${m.after.join(', ')} ms)` : ''} between the exit and the next back, ${m.before.length}${m.before.length ? ` (at ${m.before.join(', ')} ms)` : ''} between the first back and the exit`}${heard ? `; its listener heard ${heard.bare} of a push with no touch, ${heard.touched} of a push after one` : ''}`;
const indexNow = () => nav().then((n) => n.index, () => '-');   // read for the probe alone: a refusal is a dash, never the road's end
const stepsWords = (l) => l.map(([a, b]) => `${a}→${b}`).join(', ');
/** THE LISTENER HEARS (row B-0673 unit 1): a small page of the other site pushes an entry before any touch — the browser says ONE mark; the
 *  same page touched before its push — NONE. It stands beside ⑦'s count, so a nought there is a nought and never a deaf listener. */
const markCheck = async () => {
  const pushOn = async (touch) => {
    await cdp('Page.navigate', { url: `${AUX}/plain-mark-${++nth}` }); await sleep(600);
    if (touch) await tapAt(191, 300);
    const a = Date.now();
    await evalJs("history.pushState({ mark: 1 }, ''); true"); await sleep(400);
    return marksIn(a, Date.now()).length;
  };
  await phone();
  return marksTold ? { bare: await pushOn(false), touched: await pushOn(true) } : null;
};
/** What the page itself is given from now on: each key and press with its instant, in the tab's sessionStorage (a page that left
 *  cannot be asked), and a mark on this document (the exit's own back may already have left it). The forward measure's keyless tries. */
const INPUTS = 'exit-slow.inputs';
const inputWatch = () => evalJs(`window.__roadDoc = 1; sessionStorage.setItem('${INPUTS}', '[]'); for (const t of ['keydown', 'pointerdown', 'mousedown', 'touchstart']) addEventListener(t, () => { try { const l = JSON.parse(sessionStorage.getItem('${INPUTS}') || '[]'); l.push([t, Date.now()]); sessionStorage.setItem('${INPUTS}', JSON.stringify(l)); } catch { } }, true); true`);
const inputRead = () => evalJs(`sessionStorage.getItem('${INPUTS}')`).then((x) => JSON.parse(x), () => null);
/** ⑦'s probe as a hosted NOTICE (row B-0673, 主开发 r13903; lane bl-ci's green-notice seam, record 4423: a green suite's own
 *  «::notice …» stdout lines reach the job log, cut at 2000 characters) — the same facts as probeLine, the deciding ones FIRST (the
 *  204's answer, the stay, where the browser's and the page's indexes stood, where the tab went, the timed rows), the browser's whole
 *  entry list LAST, so a cut takes only its tail */
const probeNotice = (p, heard = null) => !p ? 'no probe' : [
  `204 answered ${p.answered.join(', ') || 'never'} ms from the exit`,
  `stay ${p.atStay.at} ms, state ${JSON.stringify(p.atStay.st)}`,
  marksWords(p.marks, heard), `the browser's index at the three backs ${stepsWords(p.steps)}`,
  `browser at ${p.atStay.browser ? p.atStay.browser.cur : '-'} of ${p.atStay.browser ? p.atStay.browser.e.length : '-'} (before the next back ${p.beforeBack.browser ? p.beforeBack.browser.cur : '-'} of ${p.beforeBack.browser ? p.beforeBack.browser.e.length : '-'})`,
  `page at ${p.atStay.page ? p.atStay.page.cur : '-'} [${p.atStay.page ? p.atStay.page.e.join(' | ') : '-'}]`,
  `after the next back ${p.after}`, `rows ${p.rowsAt}`,
  `browser entries [${p.atStay.browser ? p.atStay.browser.e.join(' | ') : '-'}]`].join(' · ');
/** ⑦'s probe as one printed line (no judge reads it). */
const probeLine = (p, heard = null) => !p ? 'no probe' : `${marksWords(p.marks, heard)} · the browser's index at the three backs ${stepsWords(p.steps)} · the page before VibeSpace answered ${p.answered.join(', ') || 'nothing'} ms from the exit · at the stay (${p.atStay.at} ms) state ${JSON.stringify(p.atStay.st)}, the browser's entries [${p.atStay.browser ? p.atStay.browser.e.join(' | ') : '—'}] at ${p.atStay.browser ? p.atStay.browser.cur : '—'}, the page's [${p.atStay.page ? p.atStay.page.e.join(' | ') : '—'}] at ${p.atStay.page ? p.atStay.page.cur : '—'} · just before the next back (${p.beforeBack.at} ms) the browser's at ${p.beforeBack.browser ? p.beforeBack.browser.cur : '—'} of ${p.beforeBack.browser ? p.beforeBack.browser.e.length : '—'}, the page's at ${p.beforeBack.page ? p.beforeBack.page.cur : '—'} of ${p.beforeBack.page ? p.beforeBack.page.e.length : '—'} · after it the tab at ${p.after} · the rows ${p.rowsAt}`;
/** ⑦ — G3's road onto a page that answers 204 the second time: the exit's go() cancelled; after the stay, the next back.
 *  `back` (row B-0673 unit 1): the hand that presses all three backs, the browser's Alt+Left unless the measure gives its own; `watch`: the
 *  page's own count of keys and presses across them (inputWatch) — the suite asks neither; `ahead`: a key before the next back (keyAhead; the measure asks what a back does WITHOUT one). */
const cancelBackRoad = async ({ back = browserBack, watch = false, ahead = true } = {}) => {
  const prev = `${AUX}/p204-${++nth}`;
  await phone();
  await cdp('Page.navigate', { url: prev }); await sleep(600);
  await loadPage(cdp, ORIGIN + '/', { bootMs: 25000 }); await afterBoot(); await tapAt(191, 300);
  await afterNavigation(cdp, () => evalJs(`location.href = '/?session=exit-slow-cancel'; true`), { bootMs: 25000, what: 'after location.href = /?session=exit-slow-cancel…' }); await afterBoot(); await tapAt(191, 300);
  await atHome(); if (watch) await inputWatch();
  const at0th = await indexNow(), tFirst = Date.now();
  await back(300);
  const armed = (await toasts()).includes(TOAST), at1st = await indexNow();
  const t0 = Date.now(), k0 = auxKept.length;
  await back(100); // the exit: onto `prev`, which answers 204 — announced, then nothing
  const at2nd = await indexNow();
  await sleep(4200); // past the 3 s bound (and the first toast's 2 s)
  const asked = await (await fetch(AUX + '/hits')).json().then((h) => h[new URL(prev).pathname] || 0).catch(() => 0);
  const stayed = await evalJs(`window.__exitMark = ${t0}; ({ st: history.state, app: !!window.app, doc: window.__roadDoc === 1 })`).catch(() => null);
  const atStay = await historyShape(t0);   // r13667's probe: read, never judged
  const l0 = appLoads, r0 = restores;
  const beforeBack = await historyShape(t0), answered = await answersOf(prev, t0).catch(() => []);
  const keyed = ahead ? await keyAhead().catch(() => false) : null;
  const tNext = Date.now();
  await back(900); // the NEXT back
  const n = await nav();
  const same = onApp(n) && await evalJs(`window.__exitMark === ${t0}`).catch(() => false);
  const said = (await toasts()).includes(TOAST);
  const loads = appLoads - l0, restored = restores - r0;
  const rows = await diaryFrom(t0);
  const inputs = watch ? await inputRead() : null;
  const probe = { answered, atStay, beforeBack, marks: marksTold ? { before: marksIn(tFirst, t0).map((t) => t - t0), after: marksIn(t0, tNext).map((t) => t - t0) } : null,
    steps: [[at0th, at1st], [at1st, at2nd], [beforeBack.browser ? beforeBack.browser.cur : '-', n.index]], after: `${n.index}:${at0(n.url)}`, rowsAt: rows.filter((r) => TOLD.has(r.k)).map((r) => `${row(r)}@${r.t - t0}`).join(' ') };
  return { prevKept: keptSince(k0, prev) ? new URL(prev).pathname : null, armed, asked, stayed, keyed, loads, restored, onApp: onApp(n), same, said, rows: told(rows), fwd: fwdTold(rows), probe,
    ...(watch ? { inputs, popped: rows.filter((r) => r.k === 'pop' && r.t >= tNext).length } : {}) };
};
/** ⑧ — G7's road, the older document's HTML held 6 s; a tap 1 s into the exit's pending go(). The tap: a pointerdown and
 *  its pointerup (round 7: a tap ends in one) the page dispatches to itself on a timer set just before the back
 *  (Runtime.evaluate waits while a traversal is pending — measured in round 3: it would land after the commit, on the
 *  next document; ⑨ ⑩ send theirs by CDP's Input domain, which answers at once — measured, round 6). */
const tapRoad = async () => {
  const armed = await iframeRoad(`${AUX}/plain-${++nth}`, 'tap');
  const l0 = appLoads, r0 = restores;
  await evalJs(`window.__exitMark = 1; setTimeout(() => { for (const t of ['pointerdown', 'pointerup']) window.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true })); }, 1100); true`);
  await slowNet(6000);
  const t0 = Date.now();
  await browserBack(100); // the exit: its go() pending on the held older document; the tap 1 s in
  await sleep(8000);
  await slowNet(0);
  const n = await nav();
  const same = onApp(n) && await evalJs('window.__exitMark === 1').catch(() => false);
  const st = same ? await evalJs('history.state').catch(() => null) : null;
  const loads = appLoads - l0, restored = restores - r0;
  const rows = await diaryFrom(t0);
  return { armed, joint: lastJoint, loads, restored, onApp: onApp(n), same, st, rows: told(rows) };
};
/** The page's own record of the pointer events it got from now on (the tab's sessionStorage — read after the diary). */
const PTR = 'exit-slow.ptr';
const ptrWatch = () => evalJs(`sessionStorage.setItem('${PTR}', '[]'); for (const t of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(t, (e) => { try { const l = JSON.parse(sessionStorage.getItem('${PTR}') || '[]'); l.push(t + ':' + e.button); sessionStorage.setItem('${PTR}', JSON.stringify(l)); } catch { } }, true); true`);
const ptrRead = async () => (await evalJs(`sessionStorage.getItem('${PTR}') || '[]'`).then(JSON.parse).catch(() => [])).join(' ');
/** ⑨ ⑩ — G7's road, the older document's HTML held 6 s; 1.1 s into the exit (its go() pending, before the 3 s stay) the
 *  press, by CDP: `pan` — a touch the browser takes, `mouse` — a mouse's back button (the browser's back at its release). */
const pendingRoad = async (kind) => {
  const armed = await iframeRoad(`${AUX}/plain-${++nth}`, `pending-${kind}`);
  await evalJs('window.__exitMark = 1; true'); await ptrWatch();
  const i0 = (await incidents()).length, l0 = appLoads, r0 = restores, h0 = held.length;
  await slowNet(6000);
  const t0 = Date.now();
  await browserBack(100); // the exit: its go() pending on the held older document
  await sleep(1100 - (Date.now() - t0));
  const sent = Date.now() - t0;
  if (kind === 'mouse') await mouseBack(191, 300); else await pan(191, 440, 180);
  const answered = Date.now() - t0;
  await sleep(8500 - (Date.now() - t0));
  await slowNet(0);
  let n = await nav();
  const same = onApp(n) && await evalJs('window.__exitMark === 1').catch(() => false);
  const st = same ? await evalJs('history.state').catch(() => null) : null;
  const booted = !same && onApp(n) && await waitFor('!!(window.app && app.ready)', 12000);
  if (booted) await sleep(1500); // the incident's POST
  n = await nav();
  const all = await incidents(), inc = all.slice(0, all.length - i0); // newest first
  const loads = appLoads - l0, restored = restores - r0; // before the diary's own read
  const rows = await diaryFrom(t0);
  return { armed, joint: lastJoint, sent, answered, held: held.length - h0, outside: n.url.startsWith(AUX), onApp: onApp(n), same, st, booted, loads, restored, rows: told(rows), ptr: await ptrRead(), incidents: inc.map((x) => String(x.note || '').slice(0, 40)) };
};

export { ROUND3, ROUND6, buildRound, useBundle, realBundle, launch, quit, pageErrors, sleep, slowRoad, cancelBackRoad, probeLine, probeNotice, tapRoad, pendingRoad, TOLD, told, row, fwdTold, wt, repo, cdp, evalJs, phone, afterBoot, tapAt, ORIGIN, AUX, nav, browserBack, markCheck, timeLeft };
