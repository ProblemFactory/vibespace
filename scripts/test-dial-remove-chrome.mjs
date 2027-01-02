#!/usr/bin/env node
// test-dial-remove-chrome — THE DIAL-OUT REMOVAL's WORDS IN A REAL BROWSER (heavy, chrome — row B-a40d's second place, 主开发 r8749: the
// pictures of the dialog and of each end's words — done, kept, not run, and r8804's «not confirmed» — in en and zh, made by its own suite's shots, kept as a guard:
// its legs judge the DRAWN words). A worktree hub (scripts/hub-boot.mjs) in UTC and a headless Chrome through the door (cdp-page-target
// startChrome). The machine and the removal's answer are PLANTED in the page's own fetch (the hub's route itself, its ONE send and the
// machine's script, are judged by test-agent-lock §6 — its fast twin, the same seven sentences pinned in the source): the dialog of a
// machine whose agent holds two conversations, and the route's answer for each end.
//   ① BEFORE THE PRESS: the dialog says the conversations it stops («Removing dial-out stops the 2 conversation(s) running on "lab box"
//      through it.»); a machine whose agent holds none gets no such line (its control).
//   ② EACH END, pressed (a real press at the button's centre): a clean run — the success words; kept — the folder kept and the numbers to end
//      by hand (only those the run SHOWED to be VibeSpace's, r8804 (d)); kept with none shown — the folder kept, nothing to end by number;
//      not confirmed (r8804 (2): the text sent, no end line back) — «it may still be running there»; not reached (r8930 (1): the
//      connection itself failed) — «nothing was done there»; not run — «The removal did not run on
//      "lab box" — its agent may still run there.» Each in en and zh, a picture each.
// Run: node scripts/test-dial-remove-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-dial-remove-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('dial-remove-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home'), BIN = path.join(root, 'bin');
for (const d of [HOME, PROFILE, chromeHome, BIN]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-dial-remove-chrome') : path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexit 0\n'); fs.chmodSync(path.join(BIN, 'claude'), 0o755);   // no agent CLI is run
// the scratch hub's Background Work reads `crontab -l` and the user's systemd units: two stand-ins that answer none, first on its PATH
const SYSBIN = path.join(root, 'sysbin'); fs.mkdirSync(SYSBIN, { recursive: true });
for (const n of ['crontab', 'systemctl']) { fs.writeFileSync(path.join(SYSBIN, n), '#!/bin/sh\nexit 0\n'); fs.chmodSync(path.join(SYSBIN, n), 0o755); }

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, TZ: 'UTC', VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: path.join(BIN, 'claude'), PATH: `${SYSBIN}:${process.env.PATH || ''}` } });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-dial-remove-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the tree, the home and the profile go with hub-boot.mjs's root
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const settled = () => until(`document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity))`, { timeout: 3000, step: 100 });
const shot = async (name) => { try { await settled(); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name.replace(/[^\w.-]+/g, '_')), Buffer.from(r.data, 'base64')); } catch (e) { console.log(`  (shot ${name} not taken: ${e.message})`); } };
await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

// THE PLANT: the page's own fetch answers the removal's POST with the end the leg places (window.__vsRemoveAnswer); nothing else is changed
const PLANT = `(() => { if (window.__vsRemovePlant) return true; window.__vsRemovePlant = true; const F = window.fetch; window.fetch = async function (input, init) {
  const u = new URL(typeof input === 'string' ? input : input.url, location.href), m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
  if (m === 'POST' && /^\\/api\\/hosts\\/h-dr\\/graduate-dial$/.test(u.pathname) && window.__vsRemoveAnswer) { window.__vsRemoveAsked = (window.__vsRemoveAsked || 0) + 1; return new Response(JSON.stringify(window.__vsRemoveAnswer), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
  return F.apply(this, arguments); }; return true; })()`;
const URL_ = hub.url('/');
const load = async (lang) => {
  await evalJs(`(() => { try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {} return true; })()`).catch(() => null);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before every navigation (the onboarded preset)
  await loadPage(cdp, URL_, { bootMs: 60000 });
  await until(`!document.getElementById('loading-screen')`, { timeout: 30000 }); await sleep(800);
  await evalJs(PLANT);
};
const MACHINE = (n) => ({ id: 'h-dr', name: 'lab box', transport: 'ssh', graduated: true, dialLive: true, deviceId: 'dv-0000000000aa', agentConversations: n });
const open = async (n) => {
  await evalJs(`(() => { const o = document.getElementById('dialout-dialog'); if (o && o._shell) o._shell.door(); return true; })()`);   // the open one closes through its own door
  await until(`!document.getElementById('dialout-dialog')`, { timeout: 4000 });
  await evalJs(`(() => { app.sidebar._showGraduateDialog(${JSON.stringify(MACHINE(n))}); return true; })()`);
  return until(`!!document.querySelector('.mounts-dialog-body button.danger')`, { timeout: 8000 });
};
const dialogText = () => evalJs(`(() => { const b = document.querySelector('.mounts-dialog-body'); return b ? b.innerText : null; })()`);
// a REAL press through THE still door (scratch.mjs realClicker: the target held still, pressed at its centre, where it landed checked)
const realClick = realClicker({ evalJs, cdp });
const press = async () => !!(await realClick('.mounts-dialog-body button.danger'));
const toast = (needle) => until(`(() => { const t = [...document.querySelectorAll('#global-toasts .global-toast-body')].map((e) => e.innerText).find((x) => x.includes(${JSON.stringify(needle)})); return t || null; })()`, { timeout: 8000 });
const clearToasts = () => evalJs(`(() => { document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); return true; })()`);

const ENDS = {
  done: { success: true, removed: true, teardown: { outcome: 'done', agent: 'ended', pid: 4194320, ended: 3, nleft: 0, left: [], folder: 'removed', clean: true } },
  kept: { success: true, removed: true, teardown: { outcome: 'kept', agent: 'ended', pid: 4194320, ended: 2, nleft: 1, left: [{ pid: 4194321, why: 'stands' }], folder: 'kept', clean: false, ask: [4194321] } },
  keptUnshown: { success: true, removed: true, teardown: { outcome: 'kept', agent: 'left-differs', pid: 4194322, ended: 0, nleft: 0, left: [], folder: 'kept', clean: false, ask: [] } },
  notConfirmed: { success: true, removed: true, teardown: { outcome: 'not-confirmed', why: 'cut' } },
  notReached: { success: true, removed: true, teardown: { outcome: 'not-reached', why: 'connect' } },
  notRun: { success: true, removed: true, teardown: { outcome: 'not-run', why: 'script' } },
};
const WORDS = {
  en: { before: 'Removing dial-out stops the 2 conversation(s) running on "lab box" through it.', done: 'Dial-out removed — "lab box" is a plain ssh machine again',
    kept: 'Dial-out removed from "lab box", but its folder on that machine was kept: 1 process(es) VibeSpace started there may still run (4194321) — end them on that machine.',
    keptUnshown: 'Dial-out removed from "lab box", but its folder on that machine was kept: something there may still run that could not be shown to belong to VibeSpace — check that machine.',
    notConfirmed: 'The removal on "lab box" is not confirmed: it may still be running there — check that machine before you pair it again.',
    notReached: 'The removal did not reach "lab box": no connection to it could be made, so nothing was done there — its agent may still run there.',
    notRun: 'The removal did not run on "lab box" — its agent may still run there.' },
  zh: { before: '移除拨出连接会停止经由它在“lab box”上运行的 2 个对话。', done: zhSays('Dial-out removed — "{name}" is a plain ssh machine again', { name: 'lab box' }),
    kept: zhSays('Dial-out removed from "{name}", but its folder on that machine was kept: {n} process(es) VibeSpace started there may still run ({pids}) — end them on that machine.', { name: 'lab box', n: 1, pids: 4194321 }),
    keptUnshown: zhSays('Dial-out removed from "{name}", but its folder on that machine was kept: something there may still run that could not be shown to belong to VibeSpace — check that machine.', { name: 'lab box' }),
    notConfirmed: zhSays('The removal on "{name}" is not confirmed: it may still be running there — check that machine before you pair it again.', { name: 'lab box' }),
    notReached: zhSays('The removal did not reach "{name}": no connection to it could be made, so nothing was done there — its agent may still run there.', { name: 'lab box' }),
    notRun: zhSays('The removal did not run on "{name}" — its agent may still run there.', { name: 'lab box' }) },
};
await cdp('Page.enable'); await cdp('Runtime.enable');   // the domains on BEFORE the new-document preset (gate 4's red: without them the preset never ran and the first-run wizard covered every press)
const up = await hub.ready() === true;   // the hub's own listening line, then an answer on /api/home (gate 2's red: the page was loaded first)
ok(up, 'the hub is up before the page is loaded');
if (!up) report();
for (const lang of ['en', 'zh']) {
  const W = WORDS[lang];
  console.log(`— ${lang}: ① before the press, ② each end —`);
  await load(lang);
  ok(await evalJs(`localStorage.getItem('vs-onboarded') === '1' && !document.getElementById('welcome')?.classList.contains('onboarding')`) === true, `(${lang}) the onboarded preset took: no first-run wizard over the page (§47)`);
  // ① BEFORE THE PRESS
  const opened = await open(2), said = opened ? await dialogText() : null;
  ok(!!opened && typeof said === 'string' && said.includes(W.before), `① (${lang}) the dialog of a machine whose agent holds two conversations says, BEFORE the press, that they stop with it`, { said });
  await shot(`dialog-before-press-${lang}.png`);
  const opened0 = await open(0), said0 = opened0 ? await dialogText() : null;
  ok(!!opened0 && typeof said0 === 'string' && !said0.includes(W.before.slice(0, 12)), `① (${lang}) CONTROL: a machine whose agent holds none gets no such line`, { said0 });
  // ② EACH END, pressed
  for (const end of ['done', 'kept', 'keptUnshown', 'notConfirmed', 'notReached', 'notRun']) {
    await clearToasts();
    await evalJs(`(() => { window.__vsRemoveAnswer = ${JSON.stringify(ENDS[end])}; window.__vsRemoveAsked = 0; return true; })()`);
    const o = await open(2), pressed = o ? await press() : false;
    const t = pressed ? await toast(W[end].slice(0, 14)) : null, asked = await evalJs('window.__vsRemoveAsked || 0');
    ok(pressed && asked === 1 && typeof t === 'string' && t.includes(W[end]), `② (${lang}) ${end}: one press, ONE POST, and the end's own words drawn — «${(t || '').slice(0, 90)}»`, { t, asked, want: W[end] });
    if (end !== 'done') ok(typeof t === 'string' && !t.includes(W.done), `② (${lang}) ${end}: the success words are NOT drawn (they are for a clean run only; the WHOLE sentence: en's kept words begin with its first words)`, { t });
    await shot(`end-${end}-${lang}.png`);
  }
}
console.log(`  pictures in ${SHOTS}`);
report();
