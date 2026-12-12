#!/usr/bin/env node
// Stage × desktop-preview regression smoke (task #131, 2.150.x):
//  BUG 1 (ghost): a stage-borrowed hero must render in its HOME desktop's
//    preview at its HOME bounds — the first fix read `_stageHomeBounds?.gridBounds`
//    but _stageHomeBounds IS the flat bounds object, so the slot geometry leaked.
//  BUG 2 (blank): right after stage.leave() the ACTIVE desktop's preview must
//    have window rects — leave()'s setGrid fired an intermediate render while
//    every target window was still _hiddenByDesktop and the digest (which didn't
//    cover hidden flags) cached the blank render.
// Runs a THROWAWAY server in a git worktree (own data dir — never touches a
// live instance) + headless chrome over raw CDP. Requires google-chrome.
// Run: node scripts/test-stage-preview.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, endRootedProcesses, CHROME_QUIET } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf } from './lib/check.mjs';
import { driverEnv, SOCKET_BASE_ENV } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts, and the name of the run's own socket folder
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the starts' own temp folder
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-stage-preview'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const wt = scratch('stage-smoke'), home = scratch('stage-smoke-home'), chromeDir = scratch('stage-smoke-chrome');
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// B-ddc5 (test-window-menu's shape): the stop is installed BEFORE the worktree add — a signal during the add, the copy or the build no
// longer kills the suite outright: Node holds it and the stop runs at the first await after them (or at exit, when the signal reached
// the build's child too); a SIGKILL first still wins
let srv = null, chrome = null, cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome?.kill('SIGKILL'); } catch {}
  try { srv?.kill('SIGKILL'); } catch {}
  // dtach sessions spawned by the throwaway (shell terminal) and every child — ended BY IDENTITY (rooted in the worktree, the home or the profile)
  for (const r of [wt, home, chromeDir]) { try { endRootedProcesses(r); } catch {} }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [chromeDir, home]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });   // a gate's timeout ends it too

// ── throwaway server in a worktree ──────────────────────────────────────────
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
// uncommitted fix under test: copy the working-tree client sources + bundle
for (const f of ['src', 'public', 'server.js']) {
  execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(chromeDir, { recursive: true });   // the throwaway hub's own HOME (never the user's — its device daemon root lives under it) and Chrome's profile
// B-ddc5: the hub's env drops the machine user's XDG stores (its children resolve them under the scratch home) and the session
// bus VARIABLE — the bus itself stays reachable at XDG_RUNTIME_DIR's default socket; the keyring is kept away by
// --password-store=basic, not by the env;
// XDG_RUNTIME_DIR stays — the tree's own socket rules read it, keyed by the scratch root (src/agentd/client.js)
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the hub's base through THE ONE SCRUB (it drops the session names the suite cut by hand), TMPDIR this
// suite's own folder; the names the scrub keeps stay dropped inside the one function, each with its reason; THE LEG reads a copy
// built with every name the old code dropped PLANTED (an absence read that can fail on every runner)
const HUB_DROPPED = ['XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME'];   // the runner's own config, data, cache and state folders: the hub's would land there, and the scrub keeps them
const HUB_OLD_DROPS = ['DBUS_SESSION_BUS_ADDRESS', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME'];   // what the old hand cut dropped: each must be gone in the planted build
const baseOf = (plant = {}) => { const e = { ...driverEnv({ ...process.env, ...plant }), TMPDIR: SCRUB_TMP }; for (const k of HUB_DROPPED) delete e[k]; return e; };
const hubBase = { ...baseOf() };
const plantedBase = baseOf(Object.fromEntries(HUB_OLD_DROPS.map((k) => [k, 'planted'])));
check('B-1279 hub slice C: the hub\'s base built on the one scrub from a copy with every name the old code dropped PLANTED drops each of them, names this suite\'s own TMPDIR and gains the run\'s own socket folder', HUB_OLD_DROPS.every((k) => !(k in plantedBase)) && plantedBase.TMPDIR === SCRUB_TMP && !!plantedBase[SOCKET_BASE_ENV], { left: HUB_OLD_DROPS.filter((k) => k in plantedBase), ownTmp: plantedBase.TMPDIR === SCRUB_TMP, socketFolder: !!plantedBase[SOCKET_BASE_ENV] });
srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...hubBase, ...VNC_ENV, HOME: home, PORT: String(PORT), VIBESPACE_SKIP_AGENT_HOOKS: '1' }, stdio: 'ignore' });
// the EXCLUDED package (2026-11-17): its old reason (PORT=3987 / CDP 9337 hard-coded) was cured long ago (freePorts above); what was left
// is its cleanup — a `pkill -f <socket path>` per dtach socket, a kill BY PATTERN — now the tree's identity stop (endRootedProcesses
// over the throwaway worktree), and its Chrome asks no keyring (--password-store=basic; the bus variable dropped)
// B-1279 hub slice C (主开发 r11409 / r11426, lane bl-ci): the browser's base through THE ONE SCRUB (it drops the session names the suite cut by hand), TMPDIR this
// suite's own folder; the names the scrub keeps stay dropped inside the one function, each with its reason; THE LEG reads a copy
// built with every name the old code dropped PLANTED (an absence read that can fail on every runner)
const CHROME_DROPPED = ['XDG_CONFIG_HOME'];   // the runner's own config folder: the browser's would land there, and the scrub keeps it
const CHROME_OLD_DROPS = ['DBUS_SESSION_BUS_ADDRESS', 'XDG_CONFIG_HOME'];   // what the old hand cut dropped: each must be gone in the planted build
const chromeBaseOf = (plant = {}) => { const e = { ...driverEnv({ ...process.env, ...plant }, { runnerNames: false }), TMPDIR: SCRUB_TMP }; for (const k of CHROME_DROPPED) delete e[k]; return e; };
const chromeEnv = { ...chromeBaseOf() }; chromeEnv.HOME = chromeDir;   // its crash handler too lives under the profile (B-ddc5)
const plantedChrome = chromeBaseOf(Object.fromEntries(CHROME_OLD_DROPS.map((k) => [k, 'planted'])));
check('B-1279 hub slice C: the browser\'s base built on the one scrub from a copy with every name the old code dropped PLANTED drops each of them, names this suite\'s own TMPDIR and gains the run\'s own socket folder', CHROME_OLD_DROPS.every((k) => !(k in plantedChrome)) && plantedChrome.TMPDIR === SCRUB_TMP && !!plantedChrome[SOCKET_BASE_ENV], { left: CHROME_OLD_DROPS.filter((k) => k in plantedChrome), ownTmp: plantedChrome.TMPDIR === SCRUB_TMP, socketFolder: !!plantedChrome[SOCKET_BASE_ENV] });
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, `--headless=new`, `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: chromeEnv });


// wait for server
for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250); } }

// ── raw CDP ─────────────────────────────────────────────────────────────────
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result));
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};

try {
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(1500);
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })' /* in-page poll (2.369.118): the heavy tier went red with "no app" in two chrome lanes at once — one probe 1.5 s after navigate is a bet on load speed */);
  // enable the stage + settle
  await evalJs(`app.settings.set('desktop.dynamicEnabled', true)`);
  await sleep(600);
  check('stage enabled', verdictOf(await evalJs('!!(app.stage && app.stage.enabled)')));

  // one shell terminal window on the home desktop at a KNOWN position
  await evalJs(`app.openShellTerminal(${JSON.stringify(wt)})`);
  let winId = null;
  for (let i = 0; i < 40 && !winId; i++) {
    winId = await evalJs(`[...app.wm.windows.values()].find(w => w.type === 'terminal')?.id || null`);
    if (!winId) await sleep(300);
  }
  check('terminal window opened', !!winId);
  const HOME = { left: 0.1, top: 0.1, width: 0.3, height: 0.3 };
  await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(winId)});
    w.gridBounds = ${JSON.stringify(HOME)}; app.wm._applyGridBounds(w);
    app.desktopManager.refreshSwitcher(); return true; })()`);
  await sleep(300);

  const rectOf = (id) => evalJs(`(() => {
    const rs = [...document.querySelectorAll('.desktop-preview:not(.stage-preview) .desktop-preview-win')];
    const r = rs.find((el) => el.dataset.winId === ${JSON.stringify(id)});
    return r ? { left: r.style.left, top: r.style.top } : null; })()`);
  const base = await rectOf(winId);
  check('baseline: home preview draws the window at home bounds', !!base && base.left === '10%', JSON.stringify(base));

  // ── enter stage + materialize the terminal as hero ──
  await evalJs('app.stage.enter()');
  await sleep(500);
  await evalJs(`app.wm.focusWindow(${JSON.stringify(winId)})`);
  for (let i = 0; i < 20; i++) {
    if (await evalJs(`!!app.wm.windows.get(${JSON.stringify(winId)})?._onStage`)) break;
    await sleep(250);
  }
  check('hero materialized on the stage', verdictOf(await evalJs(`!!app.wm.windows.get(${JSON.stringify(winId)})?._onStage`)));
  const slotLeft = await evalJs('app.stage.slotBounds().left');
  await evalJs('app.desktopManager.refreshSwitcher()');
  await sleep(300);
  // BUG 1: the home desktop's preview must draw the borrowed hero at HOME bounds
  const staged = await rectOf(winId);
  check('GHOST FIX: staged hero renders at HOME bounds in home preview', !!staged && staged.left === '10%',
    `rect=${JSON.stringify(staged)} slotLeft=${slotLeft}`);
  check('…and NOT at the slot position', !staged || staged.left !== (slotLeft * 100) + '%', JSON.stringify(staged));

  // ── leave back to the home desktop ──
  const deskId = await evalJs('app.desktopManager.desktops[0].id');
  await evalJs(`app.stage.leave(${JSON.stringify(deskId)})`);
  // IMMEDIATE assertion (no settle sleep): the blank bug cached an empty preview
  const rightAfter = await evalJs(`(() => {
    const pv = [...document.querySelectorAll('.desktop-preview:not(.stage-preview)')].find((p) => p.classList.contains('active'));
    return pv ? pv.querySelectorAll('.desktop-preview-win').length : -1; })()`);
  check('BLANK FIX: active desktop preview has window rects right after leave()', rightAfter >= 1, `rects=${rightAfter}`);
  const backHome = await rectOf(winId);
  check('hero back at home bounds in preview after leave', !!backHome && backHome.left === '10%', JSON.stringify(backHome));
  check('hero window visible again', verdictOf(await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(winId)});
    return !!w && !w._hiddenByDesktop && !w._hiddenByStage && w.element.style.visibility !== 'hidden'; })()`)));
} catch (e) {
  failed++; console.error('  ✗ harness threw:', e.message);
} finally {
  try { ws.close(); } catch {}
}

if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nstage preview smoke passed — no ghost at slot position, no blank preview after leave');
process.exit(0);
