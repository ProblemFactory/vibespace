#!/usr/bin/env node
// Desktop-preview drop resolves the target desktop by the preview's OWN id,
// NOT by DOM index (task #165, real report: dropping a window on a preview
// landed it on the desktop to the RIGHT). Root cause: the Stage preview also
// carries `.desktop-preview` and sits BEFORE the real ones, so
// querySelectorAll('.desktop-preview').indexOf(target) was off by one.
// This proves: (a) every real desktop preview carries dataset.desktopId ===
// its desktop, in order; (b) with a stage-preview present in the NodeList, the
// OLD index map is wrong while the id read is right.
// Runs a throwaway worktree server + headless chrome. Run: node scripts/test-desktop-drop.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): the start's own temp folder
// B-1279 slice 2 (主开发 r11064, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-desktop-drop'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const root = mintRoot('deskdrop-smoke'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + JSON.stringify(e) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) { execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

fs.mkdirSync(path.join(root, 'home'), { recursive: true }); // the hub's HOME lies in its root (hub-boot.mjs)
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: path.join(root, 'home') } });
// B-1279 slice 2 (主开发 r11064, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--disable-background-timer-throttling', `--user-data-dir=${scratch('deskdrop-chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { fs.rmSync(scratch('deskdrop-chrome'), { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);

await hub.ready();
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };

try {
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(1500);
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })' /* in-page poll (2.369.118): the heavy tier went red with "no app" in two chrome lanes at once — one probe 1.5 s after navigate is a bet on load speed */);
  await sleep(600);

  // create 2 more desktops (→ 3), then re-render the switcher
  await evalJs(`(async () => { const dm = app.desktopManager; dm.createDesktop && dm.createDesktop(); dm.createDesktop && dm.createDesktop(); dm.renderSwitcher ? dm.renderSwitcher() : dm._renderSwitcher && dm._renderSwitcher(); })()`);
  await sleep(500);

  const n = await evalJs(`app.desktopManager.desktops.length`);
  check('created 3 desktops', n >= 3, n);

  // every real desktop preview carries dataset.desktopId === its desktop, in order
  const mapping = await evalJs(`(() => {
    const dm = app.desktopManager;
    const reals = [...document.querySelectorAll('.desktop-preview:not(.stage-preview)')];
    return { ok: reals.length === dm.desktops.length && reals.every((p, i) => p.dataset.desktopId === dm.desktops[i].id),
             ids: reals.map(p => p.dataset.desktopId), deskIds: dm.desktops.map(d => d.id) };
  })()`);
  check('every real preview has dataset.desktopId matching its desktop (in order)', verdictOf(mapping.ok), mapping);

  // simulate the Stage preview: prepend a `.desktop-preview.stage-preview` into
  // the switcher container, then prove the OLD index map is off by one while
  // the NEW id read is correct — for the drop target = the 2nd real desktop.
  const result = await evalJs(`(() => {
    const dm = app.desktopManager;
    const reals = [...document.querySelectorAll('.desktop-preview:not(.stage-preview)')];
    const container = reals[0].parentElement;
    const fakeStage = document.createElement('div');
    fakeStage.className = 'desktop-preview stage-preview';
    container.insertBefore(fakeStage, reals[0]);
    const targetPreview = reals[1];            // user drops on the 2nd desktop
    const intended = dm.desktops[1].id;
    // OLD (buggy) resolution: index into the full .desktop-preview NodeList
    const all = [...document.querySelectorAll('.desktop-preview')];
    const oldIdx = all.indexOf(targetPreview);
    const oldResolved = dm.desktops[oldIdx] ? dm.desktops[oldIdx].id : null;
    // NEW resolution: read the id off the preview
    const newResolved = targetPreview.dataset.desktopId;
    fakeStage.remove();
    return { intended, oldResolved, newResolved, oldIdx };
  })()`);
  check('OLD index map lands one desktop to the RIGHT (reproduces the bug)', result.oldResolved !== result.intended, result);
  check('NEW id read resolves to the intended desktop', result.newResolved === result.intended, result);
} catch (e) {
  failed++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  ws.close();
}
console.log(failed ? `\n${failed} FAILED` : '\ndesktop-drop test passed');
process.exit(failed ? 1 : 0);
