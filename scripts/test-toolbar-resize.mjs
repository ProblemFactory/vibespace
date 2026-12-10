#!/usr/bin/env node
// Toolbar-resize persistence smoke (2.252.1 — the 2.250.1 snap-back rootfix).
// The bug: cssDefault()/def read the COMPUTED --toolbar-height, which the drag
// (and any saved override) itself sets — so the "within 2px of default ⇒
// reset" check compared the dragged height against ITSELF and reset on every
// mouseup / restore-apply. This smoke drives a REAL drag via CDP mouse events
// and asserts the height survives mouseup, reload, and a same-value re-apply.
// Throwaway server in a git worktree + headless chrome (test-sidebar-rail
// harness pattern). Run: node scripts/test-toolbar-resize.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): the start's own temp folder
// B-1279 slice 3 (主开发 r11149, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-toolbar-resize'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const root = mintRoot('tbresize-smoke'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) {
  execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

fs.mkdirSync(path.join(root, 'home'), { recursive: true }); // the hub's HOME lies in its root (hub-boot.mjs)
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, VIBESPACE_SKIP_AGENT_HOOKS: '1', HOME: path.join(root, 'home') } });
// B-1279 slice 3 (主开发 r11149, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, `--headless=new`, `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--disable-background-timer-throttling', `--user-data-dir=${scratch('tbresize-chrome')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const chromeAt = Date.now();   // its spawn: the browser's time to its page target is measured from here (主开发 r5665)
let chromeErr = ''; chrome.stderr.on('data', (d) => { chromeErr = (chromeErr + d).slice(-3000); });   // its own last lines, said if it ends

const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { fs.rmSync(scratch('tbresize-chrome'), { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);

await hub.ready();

const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
// a browser that exposed no page target is ONE named red with what the waiter last saw — never a crash on a null (主开发 r4861:
// the second hosted proof's Node 24 try died on `target.webSocketDebuggerUrl` while the runner's Chrome was stalled)
// A BROWSER THAT NEVER CAME UP IS A SCENE THAT DID NOT FORM (主开发 r5665 — the release's own hosted run: the endpoint refused for
// the whole wait while chrome lived, «in an uninterruptible wait (state D)» at teardown: the runner's kernel held it). The suite
// starts its own Chrome at about:blank and asks Chrome's own DevTools endpoint — no line of VibeSpace stands between the two — so
// a miss while that browser LIVES (its /proc state read, said) is a NAMED, COUNTED skip and the run PARTIAL (none of its legs
// judged the product); a browser that EXITED is a RED: the suite's own launch failed (its exit, its signal, its last lines said).
// THE BOUND (40 asks 250 ms apart, from the hub's ready) was never measured against the hosted runner's Chrome start: every run
// prints the browser's time to its page target, and a bound is set from that number, not a guess
const chromeMs = Date.now() - chromeAt;
if (target) console.log(`  · chrome's page target answered ${chromeMs} ms after its spawn (the waiter: 40 asks 250 ms apart, from the hub's ready) — the runner's measure`);
if (!target) {
  const st = (() => { try { const x = fs.readFileSync(`/proc/${chrome.pid}/stat`, 'utf8'); return x.slice(x.lastIndexOf(')') + 2).split(' ')[0]; } catch { return null; } })();
  const lives = chrome.exitCode === null && chrome.signalCode === null && st !== null && st !== 'Z' && st !== 'X';
  if (lives) { console.log(`  ⊘ SKIP test-toolbar-resize: PRECONDITION NOT MET (the browser never came up: its DevTools endpoint gave no page target after 40 asks 250 ms apart, ${chromeMs} ms after its spawn — it last saw: ${waitPageTarget.lastSeen} — while chrome ${chrome.pid} LIVED in state ${st}${st === 'D' ? ', an uninterruptible wait: the machine held it' : ''}) — the run is PARTIAL: none of its 18 legs judged the product`); process.exit(0); }
  check('headless chrome exposed a page target on its DevTools port', false, `the waiter gave up after 40 asks 250 ms apart (${chromeMs} ms after its spawn) — it last saw: ${waitPageTarget.lastSeen} — and the browser ENDED (exit ${chrome.exitCode}, signal ${chrome.signalCode}, state ${st}): the suite's own launch failed; its last lines: ${chromeErr.split('\n').map((l) => l.trim()).filter(Boolean).slice(-4).join(' ⏎ ').slice(0, 600) || '(none written)'}`); console.log(`${failed} FAILED`); process.exit(1);
}
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
// every DevTools call has a bound of its own and fails BY NAME; the link's close fails every waiting call at once (r4861)
ws.on('close', (code) => { for (const [id, f] of pend) { pend.delete(id); f({ error: { message: `the DevTools link closed (code ${code}) — chrome exit ${chrome.exitCode}, signal ${chrome.signalCode}` } }); } });
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  const timer = setTimeout(() => { if (pend.delete(id)) rej(new Error(`DevTools ${method} had no answer in 30000 ms (its own bound)`)); }, 30000);
  pend.set(id, (m) => { clearTimeout(timer); if (m.error) rej(new Error(`${method}: ${m.error.message}`)); else res(m.result); });
  if (ws.readyState !== 1) { pend.get(id)({ error: { message: `the DevTools link is closed — chrome exit ${chrome.exitCode}, signal ${chrome.signalCode}` } }); pend.delete(id); return; }
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const mouse = (type, x, y) => cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const toolbarH = () => evalJs(`document.getElementById('toolbar').offsetHeight`);
// A REAL drag on the handle: press, move in steps (rAF-coalesced handlers need
// real successive events), release.
const dragHandle = async (dy) => {
  const r = await evalJs(`(() => { const h = document.getElementById('toolbar-resize-handle').getBoundingClientRect(); return { x: h.left + h.width / 2, y: h.top + h.height / 2 }; })()`);
  await mouse('mousePressed', r.x, r.y);
  for (let i = 1; i <= 6; i++) { await mouse('mouseMoved', r.x, r.y + (dy * i) / 6); await sleep(30); }
  await mouse('mouseReleased', r.x, r.y + dy);
  await sleep(200);
};

try {
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(1500);
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })' /* in-page poll (2.369.118): the heavy tier went red with "no app" in two chrome lanes at once — one probe 1.5 s after navigate is a bet on load speed */);
  await sleep(500);

  // 2.254.0 SCALE MODEL: the toolbar height auto-fits content; the handle
  // drives --toolbar-scale (zoom on #toolbar + #toolbar-row2). Truth metric =
  // RENDERED height (getBoundingClientRect) + workspace absorption.
  const rendered = () => evalJs(`Math.round(document.getElementById('toolbar').getBoundingClientRect().height)`);
  const workspaceH = () => evalJs(`document.getElementById('workspace').offsetHeight`);
  const scaleVar = () => evalJs(`document.documentElement.style.getPropertyValue('--toolbar-scale')`);

  const h0 = await rendered(); const ws0 = await workspaceH();
  check('handle exists', verdictOf(await evalJs(`!!document.getElementById('toolbar-resize-handle')`)));

  // drag DOWN → scale up → toolbar renders taller, workspace shrinks
  await dragHandle(80);
  const h1 = await rendered(); const ws1 = await workspaceH();
  check(`drag down scales the toolbar UP and it sticks (${h0} → ${h1})`, h1 > h0 + 5);
  check('workspace shrank by the toolbar delta', ws0 - ws1 >= (h1 - h0) - 3);
  check('scale persisted to localStorage', verdictOf(await evalJs(`parseFloat(localStorage.getItem('toolbarScale')) > 1.05`)));
  const s1 = await evalJs(`parseFloat(localStorage.getItem('toolbarScale'))`);

  // same-value re-apply is a no-op (restore/sync path)
  await evalJs(`app.layoutManager._applyToolbarScale(${s1})`);
  await sleep(100);
  check('re-applying the same scale does not reset', Math.abs((await rendered()) - h1) <= 1);

  // NO DEAD BAND: the toolbar's rendered height ≈ scale × content height —
  // an empty gap would make rendered >> content. Compare against row content.
  const noBand = await evalJs(`(() => {
    const tb = document.getElementById('toolbar');
    const inner = Math.max(...[...tb.children].map(c => c.getBoundingClientRect().height), 0);
    return { outer: tb.getBoundingClientRect().height, inner };
  })()`);
  check(`no dead band (outer ${Math.round(noBand.outer)} ≈ content+pad, inner ${Math.round(noBand.inner)})`, noBand.outer - noBand.inner < 30);

  // cross-desktop broadcast applies the scale (2.252.2 invariant, scale edition)
  await evalJs(`app.layoutManager._handleRemoteSync({ desktopId: 'not-the-active-desktop', state: { toolbarScale: 0.8, windows: [] } })`);
  await sleep(150);
  check('non-active-desktop broadcast applies the scale', (await rendered()) < h0);
  // legacy fixed-height state migrates (toolbarHeight 64 → scale 1.25-capped 1.6)
  await evalJs(`app.layoutManager._handleRemoteSync({ desktopId: 'not-the-active-desktop', state: { toolbarHeight: 64, windows: [] } })`);
  await sleep(150);
  check('legacy toolbarHeight state migrates to a scale', parseFloat(await scaleVar()) > 1.1);
  // an OLD-bundle client echoes its fixed default (40) on every autosave —
  // that is NO information, it must NOT erase the fleet's scale (review catch)
  await evalJs(`app.layoutManager._handleRemoteSync({ desktopId: 'not-the-active-desktop', state: { toolbarHeight: 40, windows: [] } })`);
  await sleep(150);
  check('legacy default (40) echo does NOT erase the scale', parseFloat(await scaleVar()) > 1.1);
  // companion legacy field rides captureState so old bundles can track + round-trip
  check('captureState emits the companion legacy toolbarHeight', verdictOf(await evalJs(`(() => { const st = app.layoutManager.captureState(); return typeof st.toolbarHeight === 'number' && Math.abs(st.toolbarHeight - Math.round(40 * (st.toolbarScale || 1))) <= 1; })()`)));
  // absurd values clamp
  await evalJs(`app.layoutManager._applyToolbarScale(500)`);
  await sleep(100);
  check('absurd value clamps to the range', parseFloat(await scaleVar()) <= 1.25);
  // a remote RESET (explicit toolbarScale:null in the state) must propagate —
  // skipping null left other clients scaled forever after a dblclick reset
  await evalJs(`app.layoutManager._handleRemoteSync({ desktopId: 'not-the-active-desktop', state: { toolbarScale: null, windows: [] } })`);
  await sleep(150);
  check('remote reset (null) propagates', (await scaleVar()) === '');
  await evalJs(`app.layoutManager._applyToolbarScale(${s1})`);
  await sleep(2800); // let the autosave land before reload

  // survives a reload (localStorage boot restore)
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(1500);
  await evalJs('app.ready');
  await sleep(500);
  check('scale survives reload', Math.abs((await rendered()) - h1) <= 2);

  // theme switch must NOT wipe the override (2.252.1 third leg, scale edition)
  await evalJs(`app.themeManager.apply('nord')`);
  await sleep(200);
  check('theme switch keeps the scale', Math.abs((await rendered()) - h1) <= 2);
  await evalJs(`app.themeManager.apply('dark')`);

  // dblclick resets to default
  await evalJs(`document.getElementById('toolbar-resize-handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
  await sleep(200);
  check(`dblclick resets to default (${h0})`, Math.abs((await rendered()) - h0) <= 1);
  check('reset cleared localStorage', verdictOf(await evalJs(`localStorage.getItem('toolbarScale') === null`)));

  // drag away then back to ~default clears the override
  await dragHandle(60);
  await dragHandle(-60);
  check('drag back to default clears the override', verdictOf(await evalJs(`localStorage.getItem('toolbarScale') === null && document.documentElement.style.getPropertyValue('--toolbar-scale') === ''`)));

  // BOOT DIVERGENCE (review catch): the server state carries the reset
  // (toolbarScale null after the resets above, persisted by the autosaves);
  // a client with a STALE localStorage must not resurrect the erased scale
  // at boot — the loadAutoSave heal applies the explicit-null reset even
  // when restoreState is skipped (no windows).
  // The 5s post-load _restoring window suppresses autosaves (deliberate) —
  // the resets above happened inside it. Wait it out, re-trigger the reset
  // with a REAL interaction, and give the debounce time to send.
  await sleep(6000);
  await evalJs(`document.getElementById('toolbar-resize-handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))`);
  await evalJs(`document.dispatchEvent(new Event('pointerdown'))`); // arm _userDirty (capture listener)
  await evalJs(`app.layoutManager.scheduleAutoSave()`);
  await sleep(1500); // debounce + send + server write
  await evalJs(`localStorage.setItem('toolbarScale', '1.2')`);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(1500);
  await evalJs('app.ready');
  await sleep(500);
  check('stale localStorage does NOT resurrect an erased scale at boot', Math.abs((await rendered()) - h0) <= 1, 'rendered=' + (await rendered()));
} catch (e) {
  failed++;
  console.error('  ✗ harness error: ' + e.message);
}

ws.close();
console.log(failed ? `${failed} FAILED` : 'ALL PASS (18)');
process.exit(failed ? 1 : 0);
