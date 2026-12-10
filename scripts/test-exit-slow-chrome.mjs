#!/usr/bin/env node
// THE EXIT ON A SLOW LINK — A STAYED go() IS SUSPENDED, NEVER FORGOTTEN, in a real Chrome both ways of the back/forward
// cache (lane phone-back-reload, acceptance rounds 4 and 7). test-exit-hop-chrome's harness: a throwaway server in a git
// worktree (the built public/ overlaid), another site beside it (the page before VibeSpace; the older document's
// embedded page), headless Chrome over raw CDP at 382×580 (an Android UA, touch, hover:none / pointer:coarse), the
// BROWSER's own back (Alt+Left); the network is slowed per document with the Fetch domain (the older document's HTML
// held — a cold cache on a slow link; the HTTP cache off while it is held). Chrome is launched twice — the cache OFF,
// then ON — and each road runs on a bundle rebuilt with ROUND 3's rules (RED: the bound drops the intent and watches
// nothing after, no re-arm, a tap only drops the intent, no incident for a late landing) — ⑨ ⑩ on ROUND 6's (cb8c0a86:
// while the go() is pending, a tap at the first pointerdown or keydown) — then on the shipped one:
//   ⑤ the exit on a slow link: G7's road (one iframe link followed inside the older document, so the exit's go() lands
//      ON it), the older document's HTML answering in 3.5 s — round 3 dropped the intent at the 3 s bound and the older
//      document booted with none, filing nothing (the owner's silent load); shipped: it goes on — the tab ends on the
//      page before VibeSpace; the diary has the stay AND the late commit (leave why cancelled, rearm, leave slow ≈3500)
//   ⑥ the same at 12 s, past the intent's 10 s window: the older document boots and files ONE incident «a slow exit»
//      (round 3: none)
//   ⑦ a cancelled exit, then a back: G3's road onto a page before VibeSpace that answers 204 — after the stay, the next
//      back is ours: the 「再返回一次退出」 toast on the same document (round 3: no sentinel above the page — the
//      browser's own back LOADED the older document)
//   ⑧ a tap while the exit's go() is pending (G7's road, the older document answering in 6 s; the tap — its pointerdown
//      and pointerup, round 7 — 1 s in): the go() is ABORTED by the step onto the sentinel above — the page stays,
//      re-armed, the older document never loads (round 3: the traversal went on and the older document booted — the tap
//      lost)
//   ⑨ a PAN while the exit's go() is pending (the same road; CDP touch moves 1 s in — the page gets a pointerdown, then
//      the pointercancel of the touch the browser took): no tap — the stay at 3 s, the commit at 6 s, the older document
//      goes on, the tab outside (round 6: the pointerdown was the tap — the step up cancelled the exit)
//   ⑩ a MOUSE's back button while the exit's go() is pending (CDP Input.dispatchMouseEvent button 'back' 1 s in — the
//      page gets its pointerdown and pointerup, button 3, and the browser goes back at the release): no tap — no step;
//      the browser's own back aborts the pending go() and takes the tab onto the page before VibeSpace, the older
//      document never loads (round 6: read as a tap — the step up ran, the exit cancelled)
// Its own clock: 840 s (suite-watchdog); run bare it assumes its ci.mjs row's budget (900 s) and says so at start.
// Requires google-chrome (SKIP without) and a fresh `npm run build`. Run: node scripts/test-exit-slow-chrome.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { loadPage, afterNavigation } from './cdp-page-load.mjs';
import { jointStep } from './joint-step.mjs';   // 主开发 r12016 / r12102: THE JOINT STEP, one helper for the four iframe-road suites
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): the start's own temp folder
// B-1279 slice 3 (主开发 r11149, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-exit-slow-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT, AUX_PORT] = await freePorts(3);
const root = mintRoot('exit-slow-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeRoot = scratch('exit-slow-chrome');
const ORIGIN = `http://127.0.0.1:${PORT}`;
const AUX = `http://localhost:${AUX_PORT}`; // another site
let pass = 0, fail = 0;
// A SCENE THAT DID NOT FORM (主开发 r5133, Chrome 158): a road onto a page that must be ASKED AGAIN judges nothing of the
// product when the browser's back/forward cache showed that page again instead — such a leg is a NAMED, COUNTED skip (the
// gate's SKIP_LINE), never a red of both legs; and only on POSITIVE evidence, a main-frame BackForwardCacheRestore commit of
// exactly that page during the road (a product that never goes there leaves none: its leg stays a red).
const auxKept = []; let skipped = 0;
const keptSince = (k0, url) => auxKept.slice(k0).some((x) => x.url === url);
// 主开发 r12016 / r12102 (scripts/joint-step.mjs): THE JOINT STEP is the helper's — read from the frame itself, pressed inside the link
// and the frame's own size, its forming a FACT. A road whose joint step did NOT form is red BY ITS OWN NAME, the Chrome named: never
// green, never a skip, never the product's red. jointRed says so and is true (the leg then judges nothing of the product).
const jointRed = (n, x, e) => { if (!x || !x.joint || x.joint.formed) return false; check(`${n} — THE JOINT STEP DID NOT FORM (${x.joint.chrome}): ${x.joint.words}`, false, e); return true; };
const jchecked = (n, x, c, e) => { if (!jointRed(n, x, e)) check(n, c, e); };
const judged = (n, x, c, e) => { if (jointRed(n, x, e)) return; if (x && x.prevKept) { skipped++; console.log(`  ⊘ SKIP ${n}: PRECONDITION NOT MET (the page before VibeSpace, ${x.prevKept}, came back from the back/forward cache and was never asked again) — not judged in this run`); return; } check(n, verdictOf(c), e); };
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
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
const aux = spawn(process.execPath, ['-e', `const hits = {}; require('http').createServer((q, s) => {
  const p = q.url.split('?')[0]; hits[p] = (hits[p] || 0) + 1;
  s.setHeader('content-type', 'text/html');
  const page = '<title>other</title><h1>another site</h1>';
  if (p === '/hits') return s.end(JSON.stringify(hits));
  if (p === '/link') return s.end('<a href="/b" style="display:block;width:100%;height:200px;background:#eee">follow</a>');
  if (p.startsWith('/p204-')) { s.setHeader('cache-control', 'no-store'); s.setHeader('permissions-policy', 'unload=self'); if (hits[p] > 1) { s.statusCode = 204; return s.end(); } return s.end(page + '<script>addEventListener("unload", () => {});</script>'); }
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

// ── raw CDP onto the Chrome of the moment ──
const WebSocket = require('ws');
let sock = null, seq = 0, appLoads = 0, restores = 0;
const pend = new Map(), pageErrors = [];
/** The older document's HTML held this long (0 = answered at once): the Fetch domain's paused requests. */
let holdMs = 0;
const held = [];
const onMessage = (d) => {
  const m = JSON.parse(d);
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
let saidBrowser = false;   // 主开发 r13124 (2): the browser's version from its OWN answer (the suite hands it a fixed user agent: no other line shows it)
const sayBrowser = async () => { if (saidBrowser) return; saidBrowser = true; try { const v = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(); console.log(`  · the browser: ${v.Browser} (its own answer, /json/version)`); } catch (e) { console.log(`  · the browser: its version unread (${e && e.message})`); } };
const launch = async (cache) => {
  const dir = path.join(chromeRoot, cache); fs.mkdirSync(dir, { recursive: true });
  // B-1279 slice 3 (主开发 r11149, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling',
    ...(cache === 'off' ? ['--disable-features=BackForwardCache'] : []), '--window-size=382,580', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
  let target = null;
  for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {} if (!target) await sleep(250); }
  if (!target) throw new Error('chrome never exposed a CDP page target');
  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => sock.on('open', r)); sock.on('message', onMessage);
  await sayBrowser(); await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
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
const afterBoot = async () => { await waitFor('!app.layoutManager._restoring', 15000); await sleep(900); };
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
const buildRound = async (swaps, tag) => {
  const esbuild = require(path.join(repo, 'node_modules/esbuild'));
  const src = fs.readFileSync(path.join(wt, 'src/lib/mobile-back.js'), 'utf8');
  if (!swaps.every(([a]) => src.split(a).length === 2)) return null;
  const red = swaps.reduce((t, [a, b]) => t.replace(a, b), src);
  const out = await esbuild.build({ entryPoints: [path.join(wt, 'src/client.js')], outfile: path.join(wt, `public/bundle.${tag}.js`), bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, minify: true, logLevel: 'silent',
    plugins: [{ name: tag, setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]mobile-back\.js$/ }, () => ({ contents: red, loader: 'js' })); } }] });
  const js = out.outputFiles.find((f) => f.path.endsWith(`bundle.${tag}.js`));
  return js ? Buffer.from(js.contents) : null;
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
  await loadPage(cdp, ORIGIN + '/', { bootMs: 25000 }); await afterBoot(); await tapAt(191, 300);
  lastJoint = await jointStep({ cdp, evalJs, tapAt, sleep, cdpPort: CDP_PORT, linkUrl: AUX + '/link' }); // the joint step, from the frame's own numbers (scripts/joint-step.mjs)
  await afterNavigation(cdp, () => evalJs(`location.href = '/?session=exit-slow-${tag}'; true`), { bootMs: 25000, what: 'after location.href = /?session=exit-slow-…' }); await afterBoot(); await tapAt(191, 300);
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
/** ⑦ — G3's road onto a page that answers 204 the second time: the exit's go() cancelled; after the stay, the next back. */
const cancelBackRoad = async () => {
  const prev = `${AUX}/p204-${++nth}`;
  await phone();
  await cdp('Page.navigate', { url: prev }); await sleep(600);
  await loadPage(cdp, ORIGIN + '/', { bootMs: 25000 }); await afterBoot(); await tapAt(191, 300);
  await afterNavigation(cdp, () => evalJs(`location.href = '/?session=exit-slow-cancel'; true`), { bootMs: 25000, what: 'after location.href = /?session=exit-slow-cancel…' }); await afterBoot(); await tapAt(191, 300);
  await atHome(); await browserBack(300);
  const armed = (await toasts()).includes(TOAST);
  const t0 = Date.now(), k0 = auxKept.length;
  await browserBack(100); // the exit: onto `prev`, which answers 204 — announced, then nothing
  await sleep(4200); // past the 3 s bound (and the first toast's 2 s)
  const asked = await (await fetch(AUX + '/hits')).json().then((h) => h[new URL(prev).pathname] || 0).catch(() => 0);
  const stayed = await evalJs(`window.__exitMark = ${t0}; ({ st: history.state, app: !!window.app })`).catch(() => null);
  const l0 = appLoads, r0 = restores;
  await browserBack(900); // the NEXT back
  const n = await nav();
  const same = onApp(n) && await evalJs(`window.__exitMark === ${t0}`).catch(() => false);
  const said = (await toasts()).includes(TOAST);
  const loads = appLoads - l0, restored = restores - r0;
  const rows = await diaryFrom(t0);
  return { prevKept: keptSince(k0, prev) ? new URL(prev).pathname : null, armed, asked, stayed, loads, restored, onApp: onApp(n), same, said, rows: told(rows) };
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

try {
  const round3 = await buildRound(ROUND3, 'round-3'), round6 = await buildRound(ROUND6, 'round-6');
  check('the client rebuilds with round 3\'s rules from the tree\'s own mobile-back.js (every anchor found once)', !!round3);
  check('…and with round 6\'s (cb8c0a86: while the go() is pending, a tap at the first pointerdown or keydown)', !!round6);
  for (const cache of ['off', 'on']) {
    console.log(`${cache === 'off' ? 'I' : 'II'}  the back/forward cache ${cache.toUpperCase()} — each road on round 3's rules (RED), then the shipped ones`);
    await launch(cache);
    const R = {}, G = {};
    if (round3) { useBundle(round3); try { R.late = await slowRoad(3500); R.later = await slowRoad(12000); R.back = await cancelBackRoad(); R.tap = await tapRoad(); } finally { useBundle(realBundle); } }
    if (round6) { useBundle(round6); try { R.pan = await pendingRoad('pan'); R.mouse = await pendingRoad('mouse'); } finally { useBundle(realBundle); } }
    G.late = await slowRoad(3500); G.later = await slowRoad(12000); G.back = await cancelBackRoad(); G.tap = await tapRoad(); G.pan = await pendingRoad('pan'); G.mouse = await pendingRoad('mouse');
    console.log(`  · round 3/6 ${JSON.stringify(R).slice(0, 2400)}`);
    console.log(`  · shipped ${JSON.stringify(G).slice(0, 2400)}`);
    const C = cache === 'off' ? 'I' : 'II';
    jchecked(`${C}⑤ RED (round 3): the exit on a slow link (the older document's HTML at 3.5 s) — the bound dropped the intent; the older document booted with none and filed NOTHING (the owner's silent load)`,
      R.late, !!R.late && gateOf(R.late.armed) && R.late.held >= 1 && gateOf(R.late.onApp) && gateOf(R.late.booted) && R.late.incidents.length === 0 && !/slow:/.test(R.late.rows), R.late);
    jchecked(`${C}⑤ the shipped rules: the same road — the page stayed at the bound and re-armed, the late commit told (leave slow ≈3.5 s), and the older document WENT ON: the tab on the page before VibeSpace, nothing filed`,
      G.late, gateOf(G.late.armed) && G.late.held >= 1 && gateOf(G.late.outside) && G.late.loads === 1 && gateOf(/^3\/0 cancelled rearm:cancelled slow:\d+ hop1\b/.test(G.late.rows)) && G.late.slow >= 3400 && G.late.slow < 5000 && G.late.incidents.length === 0, G.late);
    jchecked(`${C}⑥ RED (round 3): the same at 12 s, past the intent's window — the older document booted and filed nothing`,
      R.later, !!R.later && R.later.held >= 1 && gateOf(R.later.onApp) && gateOf(R.later.booted) && R.later.incidents.length === 0, R.later);
    jchecked(`${C}⑥ the shipped rules: at 12 s the older document boots and files ONE incident «a slow exit» (the diary: leave slow ≈12 s, then its cost row why slow)`,
      G.later, G.later.held >= 1 && gateOf(G.later.onApp) && gateOf(G.later.booted) && G.later.incidents.length === 1 && gateOf(/a slow exit/.test(G.later.incidents[0])) && gateOf(/slow:\d+/.test(G.later.rows)) && gateOf(/cost:slow/.test(G.later.rows)) && G.later.slow >= 11900, G.later);
    judged(`${C}⑦ RED (round 3): a cancelled exit (the page before VibeSpace answers 204), then a back — no sentinel above the page: the browser's own back LOADED the older document`,
      R.back, !!R.back && R.back.armed && R.back.asked === 2 && !R.back.same && R.back.loads + R.back.restored === 1, R.back);
    judged(`${C}⑦ the shipped rules: after the stay the page stands on a sentinel again (rearm why cancelled), and the next back is ours — the 「再返回一次退出」 toast on the same document, no load`,
      G.back, G.back.armed && G.back.asked === 2 && G.back.stayed?.st?.vs === 1 && G.back.same && G.back.said && G.back.loads === 0 && /cancelled rearm:cancelled/.test(G.back.rows), G.back);
    jchecked(`${C}⑧ RED (round 3): a tap 1 s into the exit's pending go() (the older document at 6 s) — the traversal went on: the older document LOADED and booted, the tap lost`,
      R.tap, !!R.tap && gateOf(R.tap.armed) && !R.tap.same && gateOf(R.tap.onApp) && R.tap.loads === 1, R.tap);
    jchecked(`${C}⑧ the shipped rules: the tap ABORTS the pending go() by the step onto the sentinel above — the page stays, re-armed (leave why input, rearm why input), the older document never loads`,
      G.tap, gateOf(G.tap.armed) && gateOf(G.tap.same) && G.tap.st?.vs === 1 && G.tap.loads === 0 && verdictOf(/input rearm:input/.test(G.tap.rows)), G.tap);
    // round 7 — the press sent by CDP while the go() is pending, answered at once (sent → answered)
    jchecked(`${C}⑨ RED (round 6, cb8c0a86): a pan 1 s into the exit's pending go() (a pointerdown, then the pointercancel of the touch the browser took) — the pointerdown was the tap: the step up CANCELLED the exit (leave why input, rearm why input), the page stays`,
      R.pan, !!R.pan && gateOf(R.pan.armed) && gateOf(/^pointerdown:0 pointercancel:/.test(R.pan.ptr)) && gateOf(R.pan.same) && R.pan.loads === 0 && gateOf(/^3\/0 input rearm:input\b/.test(R.pan.rows)) && R.pan.answered - R.pan.sent < 1500, R.pan);
    jchecked(`${C}⑨ the shipped rules: the pan is no tap — no step; the stay at 3 s, the commit at 6 s told (leave slow): the older document goes on, the tab outside, nothing filed`,
      G.pan, gateOf(G.pan.armed) && G.pan.held >= 1 && gateOf(/^pointerdown:0 pointercancel:/.test(G.pan.ptr)) && !/pointerup/.test(G.pan.ptr) && gateOf(G.pan.outside) && G.pan.loads === 1 && gateOf(/^3\/0 cancelled rearm:cancelled slow:\d+ hop1\b/.test(G.pan.rows)) && !/\binput/.test(G.pan.rows) && G.pan.incidents.length === 0, G.pan);
    jchecked(`${C}⑩ RED (round 6, cb8c0a86): a mouse's back button 1 s into the exit's pending go() (pointerdown and pointerup, button 3) — read as a tap: the step up ran (leave why input, rearm why input), the exit cancelled`,
      R.mouse, !!R.mouse && gateOf(R.mouse.armed) && gateOf(/^pointerdown:3 pointerup:3\b/.test(R.mouse.ptr)) && gateOf(/^3\/0 input rearm:input\b/.test(R.mouse.rows)) && R.mouse.answered - R.mouse.sent < 1500, R.mouse);
    jchecked(`${C}⑩ the shipped rules: the mouse's back button is no tap — no step; the browser's own back at the release: the tab outside on the page before VibeSpace, the older document never loads, nothing filed`,
      G.mouse, gateOf(G.mouse.armed) && gateOf(/^pointerdown:3 pointerup:3\b/.test(G.mouse.ptr)) && !/\binput/.test(G.mouse.rows) && gateOf(G.mouse.outside) && G.mouse.loads === 0 && G.mouse.incidents.length === 0, G.mouse);
    await quit();
  }
  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5));
} catch (err) {
  fail++; console.log('  ✗ the suite threw: ' + (err?.stack || err));
}
console.log(`${fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`}`);
await quit();
await sleep(300);
process.exit(fail ? 1 : 0);
