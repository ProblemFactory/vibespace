#!/usr/bin/env node
// THE FIT LAWS DRAWN (lane ui-phone-and-fit — the owner's «走查一下所有界面»; the tree's half is test-ui-fit). A throwaway
// server in a git worktree (the tree under test's src/ + built public/), seeded with the neutral Background Work fixture
// (scripts/jobs-triage-fixture.mjs), named accounts and a pool (fake, never used), the owner's CLI layout (a claude and a codex
// stand-in behind a scratch login shell — the Agents column's widest rows), and headless Chrome over raw CDP.
//   ① EVERY RAIL DOOR READS AT 200, 260 AND 360 (主开发 07:02Z: «the row first, NO new floor»; the width sweep's sidebar ladder,
//      scripts/lib/fit-ladder.mjs SIDEBAR_LADDER): every door of the rail (the
//      live `.rail-item[data-rail]` list) whose press shows a column, at the sidebar's 260 px and its 200 px floor —
//      scripts/ui-fit-census.mjs FIT_FACTS: no control drawn on two lines when it would fit on one, none cut, no text past
//      the column's edge, no name squeezed one character a line, no Latin word broken where it fits, no sideways scroll.
//      The hosted runner's states are PLANTED in the page's answers (no rclone ⇒ the Remote column's set-up card; a worktree
//      checkout ⇒ the Agents column's refusal with its path; a long made-up mount base ⇒ the Remote column's note, 主开发 r13965),
//      so every machine draws the rows the runner drew.
//      Manage agents (row B-6631) by its own form: its cards fold with the column, and where a program was found is said at the head
//      of its «…», whole. CONTROL: the cards as wide as in a window ⇒ that column faults; the rail row's and the button bar's wrap undone by an injected sheet ⇒ the Jobs column faults; the
//      mounts note's wrap rule undone ⇒ the Remote column at 200 draws sideways
//   ② THE CHECK ROW: every label the client builds around a checkbox or a radio (ui-fit-census checkLabelSites — its
//      classes and inline styles) drawn inside a dialog's body — the box left of its words, on the words' first line
//      (a switch drawn by its own rule — its box hidden — is counted apart). CONTROL: the row rule deleted from the live
//      sheet ⇒ a label with no row class of its own stacks (the files publish dialog's #49)
//   ③ THE PORTS PANEL RENDERS ONCE (#9): a port forwarded through the panel's own box (its re-render and the hub's
//      forwards push race) ⇒ ONE forwards section, one row, one section per machine (the base drew each twice)
//   ⑦ THE MARK AT A MOUNTED SERVICE: the same forward mounted by its row's press ⇒ the window says the sentence, the row gains one mark, a
//      mouse reads it in the quick tip; on a phone a real tap opens it in a box, whole on the screen, and a second tap closes it
//   ④ THE TOUR STEPS ASIDE (#4): a guided terminal window opened while the tour is up ⇒ the tour hidden while it is up,
//      back when it closes
//   ⑤ THE DISK NOTICE (#3): a phone (390 × 844): an edited file changed on disk ⇒ the notice drawn whole on its own line
// Requires google-chrome (SKIP without) and a fresh `npm run build`. Run: node scripts/test-ui-fit-chrome.mjs [--shots <dir>]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, stillPresser } from './scratch.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { mintRoot, startHub, DAEMON_ROOT_ENV } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (test-architecture §57c)
import { armWatchdog } from './suite-watchdog.mjs';
import { clientSources, checkLabelSites } from './ui-fit-census.mjs';
import { columnFactsSource as FIT_FACTS, columnReads as reads, SIDEBAR_LADDER } from './lib/fit-ladder.mjs'; // ONE ladder helper (pick 0)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): the starts' own temp folder
// B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-ui-fit-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (!fs.existsSync(path.join(repo, 'public', 'bundle.js'))) { console.log('✗ no public/bundle.js — run `npm run build` first'); process.exit(1); }

const [PORT, CDP_PORT, SVC_PORT] = await freePorts(3);
// the tree and the home live in ONE root the boot helper minted: at exit it ends the hub and everything rooted there, removes the
// worktree through git, then the root (test-architecture §57c — no hub boot outside scripts/hub-boot.mjs)
const root = mintRoot('ui-fit');
const wt = path.join(root, 't');
const fakeHome = path.join(root, 'home');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser and sleeper carry a HOME in the root, so the helper ends them before the root goes
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('ui-fit-chrome');
const stubDir = path.join(root, 'stub');
const CWD = path.join(stubDir, 'work');
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'ui-fit-chrome') : scratch('ui-fit-shots');   // the kit's shots flag (r7351) hands VS_UI_SHOTS_DIR
for (const d of [stubDir, CWD, SHOTS]) fs.mkdirSync(d, { recursive: true });
const ORIGIN = `http://127.0.0.1:${PORT}`;
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new Error(`check: the name goes FIRST (got a ${typeof n})`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// THE CLI SHAPE (test-roster-row-fold ③'s census — what the Agents column draws depends on the machine): the owner's layout,
// the widest rows — a claude and a codex stand-in in the scratch HOME's ~/.local/bin, found through a scratch login shell
// (an sh script: its PATH = that bin + a tools dir holding printenv); the hub's own PATH keeps no directory with either. A
// terminal (the guided window of ④) gets an interactive sh from the same shell.
const SHAPE_DIR = path.join(fakeHome, '.vs-shape', 'installed'), CLI_BIN = path.join(fakeHome, '.local', 'bin'), TOOLS = path.join(fakeHome, '.vs-shape', 'tools');
for (const d of [SHAPE_DIR, CLI_BIN, TOOLS]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(CLI_BIN, 'claude'), '#!/bin/sh\n[ "$1" = --version ] && { echo "2.1.314 (Claude Code)"; exit 0; }\nexit 1\n', { mode: 0o755 });
fs.writeFileSync(path.join(CLI_BIN, 'codex'), '#!/bin/sh\n[ "$1" = --version ] && { echo "codex-cli 0.130.0"; exit 0; }\nexit 1\n', { mode: 0o755 });
fs.symlinkSync(['/usr/bin/printenv', '/bin/printenv'].find((p) => fs.existsSync(p)) || '/usr/bin/printenv', path.join(TOOLS, 'printenv'));
fs.writeFileSync(path.join(SHAPE_DIR, 'login-shell'), `#!/bin/sh\nPATH='${CLI_BIN}:${TOOLS}:/usr/bin:/bin'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exec /bin/sh -i\n`, { mode: 0o755 });
const hubPath = pathWithout(['claude', 'codex']);

const srvEnv = { ...process.env, ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: fakeHome, PATH: hubPath, SHELL: path.join(SHAPE_DIR, 'login-shell'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' };
for (const k of ['CLAUDE_CMD', 'CODEX_CMD', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete srvEnv[k];
for (const k of DAEMON_ROOT_ENV) delete srvEnv[k];   // a device root, if the caller's env names one, would lie outside the minted root
// no real claude or codex is in reach of the hub (r19540): asked before anything is started, over the hub's path and what the login shell adds to the scratch's
standInsOnly({ names: ['claude', 'codex'], searchPath: [srvEnv.PATH, '/usr/bin:/bin'], roots: [root] });
// ── throwaway server in a worktree, its data/ seeded with the jobs fixture ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const dataDir = path.join(wt, 'data'); fs.mkdirSync(dataDir, { recursive: true });
const { makeFixture, writeAliveStamp } = await import(path.join(repo, 'scripts/jobs-triage-fixture.mjs'));
// THE FIXTURE'S «NOW» IS HANDED TO THE PAGE (主开发's rule, 2026-11-14 — a new suite that draws a time never reads the wall clock):
// the jobs' ages are drawn by the page's own clock (jobs-panel.js hum(Date.now() − t)), so each document starts its clock AT the
// fixture's now (advancing from there) — the rows read «2m», «1h», «4d» as the fixture wrote them, however long the run took
const FIX_NOW = Date.now();
const fx = makeFixture(FIX_NOW);
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));
fs.writeFileSync(path.join(dataDir, 'jobs.json'), JSON.stringify(fx.jobs.map(strip)));
fs.writeFileSync(path.join(dataDir, 'job-notifications.json'), JSON.stringify(fx.notifs));
const sleeper = spawn('sleep', ['900'], { stdio: 'ignore', env: { ...process.env, HOME: chromeHome } });   // HOME: rule nine
for (const id of [fx.ids.running, fx.ids.awaiting]) writeAliveStamp(fs, path, dataDir, fx.jobs.find((j) => j.id === id), sleeper.pid);
const svc = await new Promise((res) => { const s = http.createServer((q, r) => r.end('<!doctype html><title>svc</title>')); s.listen(SVC_PORT, '127.0.0.1', () => res(s)); });
const hub = startHub({ root, tree: wt, port: PORT, env: srvEnv });   // its output: <root>/hub.log
const chromeEnv = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }; delete chromeEnv.DBUS_SESSION_BUS_ADDRESS; delete chromeEnv.DISPLAY;
const chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: chromeEnv });
const cleanup = () => {
  // the helper's end ran first (registered at the mint): the hub, every process carrying the root's HOME (Chrome and the sleeper
  // by rule nine, the hub's terminals by its HOME), the worktree through git, then the root — the kills by handle are no-ops by then
  try { chrome.kill('SIGKILL'); } catch { }
  try { sleeper.kill('SIGKILL'); } catch { }
  try { svc.close(); } catch { }
  for (const d of [chromeDir]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } }
};
process.on('exit', cleanup);   // a signal is the boot helper's (armed at mintRoot: each ends in exit, so this runs) — no signal line here
const PENDS = new Map();
armWatchdog({ capMs: 840e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });
if (!(await hub.ready({ ms: 40000 }))) console.log(`  (the hub did not answer in 40 s — its log:)\n${hub.log().slice(-2000)}`);   // the log lives in the minted root, gone at exit
const api = async (p, body) => (await fetch(ORIGIN + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
const ACC = {};
for (const [k, n] of [['A', 'Work Max'], ['B', 'Personal Max'], ['L', 'A very long subscription account name that runs to sixty chars']]) ACC[k] = (await api('/api/accounts/subscription', { name: n })).id;
ACC.P = (await api('/api/accounts/pool', { name: 'Main pool', members: [ACC.A, ACC.B] })).id;

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
if (!target) { console.log('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return await evalJs(expr); } catch { return false; } };
const shot = async (name) => { try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch { } };
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: a returning user — no first-run wizard
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const T = ${FIX_NOW}, p0 = performance.now(), R = Date, at = () => Math.round(T + (performance.now() - p0));
  function D(...a) { if (!new.target) return new R(at()).toString(); return a.length ? new R(...a) : new R(at()); }
  D.prototype = R.prototype; D.now = at; D.parse = R.parse; D.UTC = R.UTC; Object.setPrototypeOf(D, R); window.Date = D; })();` }); // the fixture's now, handed to the page
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" }); // the walk's language (zh)
// THE MACHINE'S OWN STATES, PLANTED (the .408 prep mirror: green on this box, red on the hosted runner — not its fonts: the runner
// has no rclone, so the Remote column drew its set-up card this box never drew; and both draw the integration's refusal with the
// checkout's path — the suite's server runs from a git worktree — but this box's path is short and breaks at a hyphen, the runner's
// is 37 characters with no break of its own). Every machine now draws both: /api/mounts answers «no rclone», /api/agent-hooks the
// worktree refusal with a path of the runner's drawing shape — its checkout path with the account's name one letter longer (38
// characters, no hyphen, no break of its own), never a real account's home (test-architecture §68: on the hosted runner «runner» IS
// an account under /home) — the page's answers only, the hub untouched.
// 主开发 r13965 (pick 7's hosted first try: «mounts» at 200 drew sideways, its note «已连接的文件夹位于 /tmp/vs-ui-fit…» clipped — the
// suite's own temp folder as the mount base, its width turning on the folder's random name): /api/mounts answers a LONG MADE-UP BASE
// on every machine — one segment with no break of its own, wider than every column of the ladder, under no account's home
const LONG_SEG = 'ConnectedFoldersOfAPersonWhoseAccountNameIsLongerThanAnyColumnOfTheSidebar0123456789';
const LONG_BASE = '/srv/vibespace-fit-ladder/' + LONG_SEG + '/mounts';
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const F = window.fetch;
  window.fetch = async function (input, init) {
    const r = await F.apply(this, arguments);
    try {
      const u = new URL(typeof input === 'string' ? input : input.url, location.href), m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (m !== 'GET' || (u.pathname !== '/api/mounts' && u.pathname !== '/api/agent-hooks') || !r.ok) return r;
      const j = await r.clone().json();
      if (u.pathname === '/api/mounts') { j.rcloneAvailable = false; j.mountBase = ${JSON.stringify(LONG_BASE)}; } else j.refused = { kind: 'worktree', checkout: '/home/runners/work/vibespace/vibespace' };
      return new Response(JSON.stringify(j), { status: r.status, statusText: r.statusText, headers: r.headers });
    } catch { return r; }
  }; })();` });
const desk = async (w = 1440, h = 900) => { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }] }); };
const phone = async (w = 390, h = 844) => { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 3, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }); };
const load = async () => { await loadPage(cdp, ORIGIN + '/', { bootMs: 60000 }); await waitFor(`!document.getElementById('loading-screen')`, 30000); await sleep(1200); };
/** where a program was found («found by your shell at …»), at the head of its «…» on Manage agents (row B-6631; it was a fold on its row): the menu opened by a REAL press → its lines, and how the menu and they stand on the screen */
const programHead = async (program, sheet = '') => {
  if (!await press(`#all-sessions-list .prog-card[data-program="${program}"] .prog-more`)) return null;
  const m = await evalJs(`(() => { const m = document.querySelector('.context-menu.row-more-menu'); if (!m) return null; const st = document.createElement('style'); st.textContent = ${JSON.stringify(sheet)}; document.head.appendChild(st); const b = m.getBoundingClientRect(), lines = [...m.querySelectorAll('.row-head-line')].map((e) => { const q = document.createRange(); q.selectNodeContents(e); return { text: e.textContent, right: Math.max(0, ...[...q.getClientRects()].map((x) => x.right)) }; }); st.remove();
    return { lines: lines.map((x) => x.text), onScreen: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, past: lines.filter((x) => x.right > b.right + 1).map((x) => x.text) }; })()`);
  await evalJs(`document.querySelectorAll('.context-menu').forEach((e) => e.remove()); true`); return m;
};
/** a fold planted into the column (the machines' rows and other columns have such ones): the walk must judge its words only once it is open */
const plantFold = () => evalJs(`(() => { const d = document.createElement('details'); d.className = 'tech-fold'; d.id = 'zz-fold'; d.innerHTML = '<summary>details</summary><div class="tech-fold-body" style="width:2em;max-width:2em">several words of a planted fold that has no room at all</div>'; document.querySelector('#all-sessions-list .agents-machine-sec').prepend(d); return true; })()`);
const press = async (sel) => { const p = await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); if (!p) return false; await evalJs(`(() => { let t = document.elementFromPoint(${p.x}, ${p.y}); while (t && typeof t.click !== 'function') t = t.parentElement; t?.click(); return !!t; })()`); /* what is under the point — an icon's SVG has no click(): its nearest clickable ancestor, the control the person pressed (its first claim: «elementFromPoint(...)?.click is not a function» on a rail door's icon) */ await sleep(300); return true; };
const openRail = async (id) => {
  for (let k = 0; k < 2; k++) { if (await evalJs(`!!(app.sidebar.isOpen && app.sidebar._activeTab === ${JSON.stringify(id)})`)) break; await press(`.rail-item[data-rail="${id}"]`); await sleep(400); }
  return evalJs(`!!(app.sidebar.isOpen && app.sidebar._activeTab === ${JSON.stringify(id)})`);
};
// C2 OF STAGE C (memo 2): the System column's memory list — both folds opened by a real press (the workers fold carries the open state
// the 5 s refresh keeps), then the loaded chat histories' two rows read: a WEIGHT in characters («… Mi», «characters»), never MB
const openMemFolds = async () => {
  for (const sel of ['.sys-mem-fold > summary.sys-mem-workers', '.sys-mem-fold > summary.sys-mem-caches']) {
    const open = await evalJs(`(() => { const s = document.querySelector('#all-sessions-list ${sel}'); return s ? s.parentElement.open : null; })()`);
    if (open === false) { await press(`#all-sessions-list ${sel}`); await sleep(400); }
  }
  await evalJs(`(() => { const r = [...document.querySelectorAll('#all-sessions-list .sys-mem-row')].find((x) => !!x.dataset.mem); if (r) r.scrollIntoView({ block: 'center' }); return !!r; })()`); await sleep(300);   // the picture shows the two rows (the list is longer than the window)
  return evalJs(`[...document.querySelectorAll('#all-sessions-list .sys-mem-row')].map((r) => ({ name: (r.querySelector('.sys-mem-name') || {}).textContent || '', mb: (r.querySelector('.sys-mem-mb') || {}).textContent || '', sub: (r.querySelector('.sys-mem-sub') || {}).textContent || '', drawn: r.getClientRects().length > 0, mem: r.dataset.mem || '' })).filter((r) => r.mem === 'histories-loaded' || r.mem === 'histories-off')`);   // r8512 (e): the two rows by their own mark (their words are the page's language)
};
const memRowsRead = (mr, lang = 'zh') => Array.isArray(mr) && mr.length === 2 && mr.every((r) => r.drawn && r.mb.endsWith(' Mi') && (lang === 'en' ? r.sub.includes('characters') && r.sub.includes('conversations') && r.name.startsWith('chat histories') : r.sub.includes('按字符计') && r.sub.includes('个对话') && r.name.endsWith('的聊天历史')));   // r8512 (e): the rows in the page's language
// ⑦ the mark at a mounted service: what the page says just now — the quick tip (drawn), the small box, and whether the box stands whole on the screen
const MARK_SAYS = `(() => { const t = document.querySelector('.instant-tooltip'), b = document.querySelector('.ports-svc-says'), r = b && b.getBoundingClientRect(); return { marks: document.querySelectorAll('.ports-svc-mark').length, label: document.querySelector('.ports-svc-mark')?.getAttribute('aria-label') || null, tip: t && t.style.display !== 'none' ? t.textContent : null, box: b ? b.textContent : null, wide: r ? Math.round(r.width) : null, inside: r ? r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight : null }; })()`;
const centreOf = (sel) => evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
/** a finger, by the one still press: the browser's own tap, so its «mouseover» comes too */
const stillPress = stillPresser({ evalJs, cdp }), tap = async (sel) => { const r = await stillPress(sel, { touch: true }); await sleep(400); return r; };
const openGearPorts = async () => {
  if (await evalJs(`document.getElementById('mobile-nav-gear').getClientRects().length > 0`)) await tap('#mobile-nav-gear');
  else { await tap('#mobile-nav-overflow'); await tap('.mnav-more-menu .context-menu-item[data-key="gear"]'); }
  await waitFor(`!!document.querySelector('.global-settings-popover')`, 5000);
  return evalJs(`(async () => { const row = () => [...document.querySelectorAll('.global-settings-popover .gs-menu-item')].find((e) => /^(Ports…|端口…)/.test(e.textContent.trim())); const sub = row()?.closest('.gs-sub'); if (sub && !sub.classList.contains('open')) { sub.previousElementSibling?.click(); await new Promise((r) => setTimeout(r, 200)); } const r = row(); if (r) r.click(); return !!r; })()`);
};
const UNDO_CARD = '#all-sessions-list .prog-card { width: 460px !important; }';   // the cards of Manage agents follow their column by its own width (a container, style.css)
const UNDO_HEAD = '.ports-machine-head { display: flex !important; } .ports-machine-head > .mounts-btn { flex-shrink: 1 !important; white-space: normal !important; }';   // the button beside a machine's name keeps its words on one line
// the ports: a forward's port is read whole, a sign behind it is whole or not drawn, and what «Hub» is stands on one line, at every width of the sidebar
const UNDO_PORT = '.ports-forward { flex-wrap: nowrap !important; } .ports-no { flex: 0 1 auto !important; min-width: 0; overflow: hidden; } .ports-machine-says { grid-column: 1 !important; }';
const PORTS_READ = `(() => { const p = document.querySelector('.rail-panel-ports'), n = p && p.querySelector('.ports-forward .ports-no'), s = p && p.querySelector('.ports-machine-says'); if (!n || !s) return null; const R = (e) => e.getBoundingClientRect(), L = R(n.closest('.ports-row-label')), r = document.createRange(); r.selectNodeContents(s);
  const box = R(n.closest('.ports-row-label').querySelector('.ports-tags')); return { port: n.textContent, whole: n.scrollWidth <= n.clientWidth + 1 && R(n).left >= L.left - 0.5 && R(n).right <= L.right + 0.5, says: new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size, half: [...p.querySelectorAll('.ports-tags > *')].filter((e) => { const b = R(e); return b.top < box.bottom - 1 && b.right > box.right + 1; }).map((e) => e.textContent) }; })()`;
const UNDO_ROW = `.btn-bar, .rail-panel .agent-actions, .rail-row, .rail-row > .rail-row-ctl { flex-wrap: nowrap !important; } .btn-bar > :is(button, .btn-bar-group), .rail-panel .agent-actions > button { white-space: normal !important; flex: 0 1 auto !important; }`;

try {
  await desk(); await load();
  // ③ THE PORTS PANEL RENDERS ONCE — a forward through the panel's own box
  if (await openRail('ports')) {
    await waitFor(`!!document.querySelector('.rail-panel-ports .ports-manual-input')`, 10000);
    await evalJs(`(() => { const i = document.querySelector('.rail-panel-ports .ports-manual-input'); i.focus(); i.value = '${SVC_PORT}'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
    await press('.rail-panel-ports .ports-manual .mounts-icon-btn');
    await waitFor(`!!document.querySelector('.rail-panel-ports .ports-row[data-forward-id]')`, 10000); await sleep(2500);
    const p = await evalJs(`(() => { const c = document.querySelector('.rail-panel-ports'); return { machines: c.querySelectorAll(':scope > .ports-machine').length, forwards: c.querySelectorAll('.ports-row[data-forward-id]').length, heads: [...c.querySelectorAll(':scope > div > .usage-section-title')].map((e) => e.textContent) }; })()`);
    check(`③ a port forwarded through the panel's box: ONE section per machine (${p.machines}), ONE forward row (${p.forwards}), the forwards head once (${p.heads.length})`, p.machines === 1 && p.forwards === 1 && p.heads.filter((h) => h === p.heads[0]).length === 1, p);
  } else check('③ the Ports door opens its column', false);

  // ⑦ THE MARK AT A MOUNTED SERVICE (src/lib/svc-mark.js) — the service above mounted by the row's own press
  const MOUNT_BTN = `[...document.querySelectorAll('.ports-row[data-forward-id] .ports-row-actions button')].find((b) => /\\/svc\\//.test(b.dataset.tip || ''))`;
  if (await evalJs(`(() => { const b = ${MOUNT_BTN}; if (b) b.dataset.uf = 'mount'; return !!b; })()`)) {
    const noMark = await evalJs(`document.querySelectorAll('.ports-svc-mark').length`);
    await press('[data-uf="mount"]');
    await waitFor(`!!document.querySelector('.dialog-hint[role="status"]:not(.hidden)')`, 8000);
    const asked = await evalJs(`(() => { const h = document.querySelector('.dialog-hint[role="status"]:not(.hidden)'); return h && h.textContent; })()`);
    await shot('svc-mark.window.png');
    await evalJs(`(() => { const h = document.querySelector('.dialog-hint[role="status"]:not(.hidden)'), d = h.closest('.dialog-overlay') || h.parentElement.parentElement; const i = d.querySelector('input[type="text"]'); i.value = 'notes-app'; i.dispatchEvent(new Event('input', { bubbles: true })); d.querySelector('.btn-create').dataset.uf = 'mount-yes'; return true; })()`);
    await press('[data-uf="mount-yes"]');
    await waitFor(`document.querySelectorAll('.ports-svc-mark').length === 1`, 8000); await sleep(2500);
    const at = await centreOf('.ports-svc-mark');
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y, pointerType: 'mouse' }); await sleep(300);
    const over = await evalJs(MARK_SAYS);
    await shot('svc-mark.desk.png');
    check(`⑦ a service mounted under our address: no mark before, ONE after; its window had said «${asked}», and a mouse over the mark reads the same, in the quick tip alone`, noMark === 0 && over.marks === 1 && !!asked && over.tip === asked && over.box === null && over.label === asked, { noMark, asked, over });
    await phone(); await load();
    await openGearPorts();
    const there = await waitFor(`!!document.querySelector('.ports-svc-mark')`, 15000); await sleep(2500);
    await tap('.ports-svc-mark');
    const tapped = await evalJs(MARK_SAYS);
    await shot('svc-mark.390.png');
    check('⑦ on a phone a tap on the mark opens the sentence, once, whole on the screen and as wide as it is at a desk (never squeezed into the room right of the mark)', there && tapped.box === asked && tapped.tip === null && tapped.inside === true && tapped.wide > 200, tapped);
    await tap('.ports-svc-mark');
    const again = await evalJs(MARK_SAYS);
    check('⑦ …and a second tap closes it', again.box === null && again.tip === null, again);
    await desk(); await load(); await openRail('ports');
  } else check('⑦ the forward has the press that mounts it', false);

  // ① EVERY RAIL DOOR AT 260 AND AT 200
  const doors = await evalJs(`[...document.querySelectorAll('.rail-item[data-rail]')].filter((b) => b.getClientRects().length).map((b) => b.dataset.rail)`);
  const columns = {};
  for (const w of SIDEBAR_LADDER) {
    await evalJs(`localStorage.setItem('sidebarWidth', '${w}'); true`); await load();
    const sw = await evalJs(`Math.round(document.getElementById('sidebar').getBoundingClientRect().width)`);
    for (const id of doors) {
      if (!await openRail(id)) continue;                       // a door that opens a window or a menu: not a column
      columns[id] = true;
      await sleep(id === 'agents' || id === 'plugins' || id === 'jobs' ? 2200 : 1200);
      await evalJs(`document.querySelectorAll('.context-menu, #global-toasts > .global-toast').forEach((e) => e.remove()); true`);
      if (id === 'agents') {   // checkpoint 61's line «found by your shell at …» stands at the head of the program's «…» now
        await waitFor(`!!document.querySelector('#all-sessions-list .prog-card[data-program="claude"] .prog-more')`, 15000);
        const h = await programHead('claude'), long = await programHead('claude', '.row-head-line { white-space: nowrap; overflow-wrap: normal; }');
        check(`① «agents» at ${w}: where Claude Code was found is a press away, at the head of its «…», whole and on the screen (${h && h.lines.length} lines)`, !!h && h.onScreen && !h.past.length && h.lines.some((x) => /\/claude/.test(x)), h);
        if (w === 200) check('① CONTROL: with the head\'s wrap undone its path runs past the menu', !!long && long.past.length > 0, long);
      }
      if (id === 'system') { await waitFor(`!!document.querySelector('#all-sessions-list .sys-mem-fold')`, 10000); const mr = await openMemFolds(); check(`C2: «system» at ${w}: the memory list draws the loaded chat histories' two rows as a WEIGHT (characters, «Mi»), never MB — ${(mr || []).map((r) => r.name + ' ' + r.mb).join(' · ')}`, memRowsRead(mr), mr); if (w === 200 || w === 260) check(`C3 (主开发 r8894): «system» at ${w}: the loaded row says the budget in force in the page's language («预算 256.0 Mi») and what cannot be let go now («其中 … 现在不能释放», 主开发 r9049 (1)) — ${((mr || [])[0] || {}).sub || ''}`, Array.isArray(mr) && !!mr[0] && mr[0].sub.includes('预算 256.0 Mi') && !mr[0].sub.includes('建议值') && /其中 \d+\.\d Mi 现在不能释放/.test(mr[0].sub), mr); }
      const f = await evalJs(FIT_FACTS('#all-sessions-list'));
      await shot(`rail-${id}.${w}.png`);
      check(`① «${id}» at a ${w} px sidebar (${sw} px drawn, its column ${f && f.w} px): it reads — ${f ? f.controls + ' controls' : 'no column'}`, reads(f), f);
      if (id === 'ports') {
        const P = (v) => !!v && /^:\d+$/.test(v.port) && v.whole && v.says === 1 && !v.half.length, v = await evalJs(PORTS_READ);
        check(`① «ports» at ${w}: a forward says its port whole (${v && v.port}), no sign behind it is cut in half, and what the hub is stands on one line — ${v ? `port ${v.whole ? 'whole' : 'CUT'}, cut signs: ${v.half.join(' ') || 'none'}, the line on ${v.says}` : 'no list'}`, P(v), v);
        // (the fonts of another computer are wider: two hosted runs stood on two lines at 260, where this one stood on one, 2027-01-02)
        if (w === 260) {
          const WIDE = '.ports-machine-head > * { letter-spacing: .13em !important; }', BESIDE = '.ports-machine-says { grid-column: 1 !important; } .ports-machine-head > .mounts-btn { grid-row: 1 / span 2 !important; }', wide = (css) => evalJs(`(() => { const s = document.createElement('style'); s.id = 'zz-wide'; s.textContent = ${JSON.stringify(css)}; document.head.appendChild(s); const v = ${PORTS_READ}; s.remove(); return v; })()`);
          const a = await wide(WIDE), b = await wide(WIDE + BESIDE);
          check(`① «ports» at 260 with letters an eighth of their size further apart: what the hub is stands on ${a && a.says} line; CONTROL: beside the button on ${b && b.says}`, !!a && a.says === 1 && !!b && b.says > 1, { a, b });
        }
        if (w === 200) { const u = await evalJs(`(() => { const s = document.createElement('style'); s.id = 'zz-undo'; s.textContent = ${JSON.stringify(UNDO_PORT)}; document.head.appendChild(s); return true; })()`) && await evalJs(PORTS_READ); await evalJs(`document.getElementById('zz-undo')?.remove(); true`); check(`① CONTROL: «ports» at 200 with the buttons beside the name and the small line beside the button: the port is ${u && u.whole ? 'whole' : 'cut'}, the line stands on ${u && u.says}`, !!u && !u.whole && u.says > 1, u); }
      }
      // a row made by rule still reads as its PARTS (the reader's must-fix: «dev-serverdown»): two inline parts of a row's main
      // are on different lines or at least 4 px apart
      const glued = await evalJs(`[...document.querySelectorAll('#all-sessions-list .rail-row-main')].flatMap((m) => { const kids = [...m.children].filter((k) => getComputedStyle(k).display.startsWith('inline') || k.tagName === 'SPAN'); const out = []; for (let i = 1; i < kids.length; i++) { const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect(); if (!a.width || !b.width) continue; const same = Math.abs(a.top - b.top) < 3; if (same && b.left - a.right < 4) out.push(kids[i - 1].textContent.slice(0, 20) + '|' + kids[i].textContent.slice(0, 12)); } return out; }).slice(0, 5)`);
      if (id === 'jobs' || glued.length) check(`① «${id}» at ${w}: a row's parts never run together (${glued.length ? glued.join(' · ') : 'name · state apart'})`, glued.length === 0, glued);
    }
    if (w === 200) { // THE LAW OF THE FOLDS (checkpoint 61), by a planted one: the walk never judges the words INSIDE a closed fold and judges them once it is open
      await openRail('agents'); await sleep(1500); await plantFold();
      const inIt = (f) => (f ? f.squeezed.filter((q) => 'several words of a planted fold that has no room at all'.includes(q)) : null), closed = inIt(await evalJs(FIT_FACTS('#all-sessions-list')));
      await press('#zz-fold > summary'); const open = await evalJs(`document.getElementById('zz-fold').open`), said = inIt(await evalJs(FIT_FACTS('#all-sessions-list'))); await evalJs(`document.getElementById('zz-fold').remove(); true`);
      check(`① CONTROL: a fold planted in «agents» at 200, its body 2 em wide — CLOSED none of its words is judged (${closed && closed.length}), OPEN they are (${said && said.slice(0, 2).join(' · ')})`, open === true && !!closed && closed.length === 0 && !!said && said.length > 0, { closed, said, open });
    }
    if (w === 200) { // CONTROL: the row's and the bar's wrap undone
      for (const id of ['agents', 'jobs', 'ports']) {
        await openRail(id); await sleep(1500);
        const f = await evalJs(`(() => { const s = document.createElement('style'); s.id = 'zz-undo'; s.textContent = ${JSON.stringify({ agents: UNDO_CARD, jobs: UNDO_ROW, ports: UNDO_HEAD }[id])}; document.head.appendChild(s); return true; })()`) && await evalJs(FIT_FACTS('#all-sessions-list'));
        await evalJs(`document.getElementById('zz-undo')?.remove(); true`);
        check(`① CONTROL: «${id}» at 200 with ${{ agents: 'its cards as wide as in a window', jobs: 'the rail row\'s and the bar\'s wrap undone', ports: 'the button free to shrink beside the machine\'s name' }[id]} faults (${f && [...(f.sideways ? ['sideways'] : []), ...f.wrapped, ...f.cut, ...f.clipped, ...f.squeezed].slice(0, 3).join(' · ')})`, !!f && !reads(f), f);
      }
    }
    if (w === 200) { // 主开发 r13965: the Remote column's note with the long made-up base wraps INSIDE the column; RED: its wrap rule undone
      if (await openRail('mounts')) {
        const NOTE = `(() => { const c = document.getElementById('all-sessions-list'), n = c && [...c.querySelectorAll('.mounts-note')].find((x) => x.textContent.includes(${JSON.stringify(LONG_SEG)})); if (!n) return null;
          const r = document.createRange(); r.selectNodeContents(n); const rs = [...r.getClientRects()].filter((q) => q.width > 0.5);
          return { lines: new Set(rs.map((q) => Math.round(q.top + q.height / 2))).size, right: Math.round(Math.max(...rs.map((q) => q.right))), colRight: Math.round(c.getBoundingClientRect().right), sideways: c.scrollWidth > c.clientWidth + 1 }; })()`;
        const drawn = await waitFor(`(${NOTE}) !== null`, 10000);
        const on = drawn ? await evalJs(NOTE) : null, fOn = await evalJs(FIT_FACTS('#all-sessions-list'));
        const off = await evalJs(`(() => { const s = document.createElement('style'); s.id = 'zz-no-note-wrap'; s.textContent = '.mounts-note { overflow-wrap: normal !important; }'; document.head.appendChild(s); return true; })()`) && await evalJs(NOTE);
        const fOff = await evalJs(FIT_FACTS('#all-sessions-list'));
        await evalJs(`document.getElementById('zz-no-note-wrap')?.remove(); true`);
        check(`① «mounts» at 200: the note «…live under {base}» with a ${LONG_BASE.length}-character made-up base wraps INSIDE the column (${on ? `${on.lines} lines, its right edge ${on.right} within ${on.colRight}` : 'no note drew the base'}) and the column reads`, !!on && on.lines >= 2 && on.right <= on.colRight + 1 && !on.sideways && reads(fOn), { on, fOn });
        check(`① CONTROL: «mounts» at 200 with the note's wrap rule undone faults (${off ? (off.sideways ? 'the column sideways' : `its right edge ${off.right} past ${off.colRight}`) : 'no note'}; ${fOff ? [...(fOff.sideways ? ['sideways'] : []), ...fOff.clipped].slice(0, 3).join(' · ') : 'no column'}) — the hosted first try's red`, !!off && (off.sideways || off.right > off.colRight + 1) && !!fOff && !reads(fOff), { off, fOff });
      } else check('① «mounts» at 200: the Remote door opens its column', false);
    }
  }
  check(`① the rail's columns were all read: ${Object.keys(columns).join(', ')}`, ['ports', 'agents', 'plugins', 'jobs', 'channels', 'system'].every((k) => columns[k]), { doors, columns });

  // ② THE CHECK ROW
  const SITES = checkLabelSites(clientSources(repo));
  const shapes = [...new Map(SITES.map((s) => [s.classes.join(' ') + '|' + s.inline, { classes: s.classes, inline: s.inline, at: `${s.file}:${s.line}` }])).values()];
  const drawRows = (rowRuleOn) => evalJs(`(() => {
    const shapes = ${JSON.stringify(shapes)};
    ${rowRuleOn ? '' : `for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } for (let i = rs.length - 1; i >= 0; i--) if ((rs[i].selectorText || '').includes(':where(:has(> input')) sh.deleteRule(i); }`}
    const ov = document.createElement('div'); ov.className = 'dialog-overlay'; ov.id = 'zz-check-rows'; ov.style.cssText = 'display:flex; overflow:auto';
    const dlg = document.createElement('div'); dlg.className = 'dialog'; const body = document.createElement('div'); body.className = 'dialog-body'; dlg.appendChild(body); ov.appendChild(dlg); document.body.appendChild(ov);
    const out = [];
    for (const sh of shapes) {
      const lab = document.createElement('label'); if (sh.classes.length) lab.className = sh.classes.join(' '); if (sh.inline) lab.style.cssText = sh.inline;
      const cb = document.createElement('input'); cb.type = 'checkbox'; const words = document.createElement('span'); words.textContent = '允许它用这个账号登录 Let it sign in';
      lab.append(cb, words); body.appendChild(lab);
      const c = cb.getBoundingClientRect(), cs = getComputedStyle(cb);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || c.width < 4) { out.push({ at: sh.at, cls: sh.classes.join(' '), switch: true }); continue; }
      const r = document.createRange(); r.selectNodeContents(words); const first = [...r.getClientRects()][0];
      out.push({ at: sh.at, cls: sh.classes.join(' '), row: !!first && c.right <= first.left + 1 && c.top + c.height / 2 >= first.top - 2 && c.top + c.height / 2 <= first.bottom + 2, box: [Math.round(c.left), Math.round(c.top)], words: first && [Math.round(first.left), Math.round(first.top)] });
    }
    return out;   // the overlay stays for its picture; the caller removes it
  })()`);
  const dropRows = () => evalJs(`document.getElementById('zz-check-rows')?.remove(); true`);
  const rowsNow = await drawRows(true); await shot('check-rows.png'); await dropRows();
  const stacked = rowsNow.filter((x) => !x.switch && !x.row);
  check(`② every check-row label the client builds (${SITES.length} sites, ${shapes.length} shapes; ${rowsNow.filter((x) => x.switch).length} switches drawn by their own rule) draws its box left of its words, on their first line`, rowsNow.length === shapes.length && shapes.length >= 30 && !stacked.length, stacked);
  const rowsOff = await drawRows(false); await shot('check-rows.control.png'); await dropRows();
  const stackedOff = rowsOff.filter((x) => !x.switch && !x.row);
  check(`② CONTROL: the row rule deleted from the live sheet ⇒ ${stackedOff.length} shapes stack (${stackedOff.slice(0, 3).map((x) => x.at).join(', ')})`, stackedOff.length > 0, rowsOff.slice(0, 5));
  await load(); // the deleted rule back

  // ④ THE TOUR STEPS ASIDE
  const tour = await evalJs(`(async () => {
    const w = document.getElementById('welcome'); if (!w) return null;
    w.classList.remove('hidden'); w.classList.add('onboarding'); w.style.display = '';
    const p = app.runGuidedCli({ title: 'Install', cmd: 'true', hint: '', checkDone: async () => false });
    await new Promise((r) => setTimeout(r, 1500));
    const dlg = document.querySelector('.guided-cli-dialog');
    const during = { yield: w.classList.contains('ob-yield'), vis: getComputedStyle(w).visibility, dialog: !!dlg && dlg.getClientRects().length > 0 };
    const cancel = dlg && (dlg.querySelector('.dialog-close') || [...dlg.querySelectorAll('button')].find((b) => /取消|Cancel|关闭|Close/.test(b.textContent + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.title || '')))); // its ✕ (.dialog-close) — the first claim pressed nothing
    cancel?.click();
    await Promise.race([p, new Promise((r) => setTimeout(r, 5000))]);
    await new Promise((r) => setTimeout(r, 300));
    const after = { yield: w.classList.contains('ob-yield'), vis: getComputedStyle(w).visibility };
    w.classList.remove('onboarding'); w.classList.add('hidden');
    return { during, after, cancelled: !!cancel };
  })()`);
  check(`④ a guided window opened while the tour is up: the tour steps aside (${tour && tour.during.vis}) while the window is up, and is back (${tour && tour.after.vis}) once it closes`, !!tour && tour.during.dialog && tour.during.yield && tour.during.vis === 'hidden' && tour.cancelled && !tour.after.yield && tour.after.vis === 'visible', tour);

  // ⑤ THE DISK NOTICE ON A PHONE — the need line on its OWN row under the toolbar (the restack for 2.369.412: ui-needs-a-button's need
  // line MEETS ui-phone-and-fit's wrap mark; 主开发's ruling 2026-11-11 14:09Z, restated 2026-11-18 20:10Z): the toolbar stays ONE line
  // at a phone width with the notice shown and after each of its two doors is pressed. RED CONTROL: the notice put back INTO the bar
  // (where the release drew it) — the plant proven first — and the leg reads it red
  const file = path.join(CWD, 'notes.txt'); fs.writeFileSync(file, 'notes\n\nfirst\n');
  await phone(); await load();
  await evalJs(`app.openEditor(${JSON.stringify(file)}, 'notes.txt'); true`);
  const opened = await waitFor(`!!document.querySelector('.editor-toolbar') && !!document.querySelector('.cm-content')`, 15000);
  const BAR = `(() => { const bar = document.querySelector('.editor-toolbar'); if (!bar) return null; const kids = [...bar.children].filter((e) => e.getClientRects().length); const rows = (() => { const rs = kids.map((e) => e.getBoundingClientRect()).sort((a, b) => a.top - b.top); let n = 0, bottom = -Infinity; for (const r of rs) { if (r.top >= bottom - 0.5) { n++; bottom = r.bottom; } else bottom = Math.max(bottom, r.bottom); } return n; })(); const n = document.querySelector('.code-editor-disk-need'); const shown = !!n && getComputedStyle(n).display !== 'none' && n.getClientRects().length > 0; const r = n && n.getBoundingClientRect(), b = bar.getBoundingClientRect(); return { rows, h: Math.round(b.height), shown, inBar: !!n && bar.contains(n), below: !!r && shown && r.top >= b.bottom - 0.5, doors: n ? n.querySelectorAll('.need-door').length : 0, inside: !!r && r.left >= 0 && r.right <= innerWidth + 0.5, text: n ? n.textContent.trim().slice(0, 80) : '' }; })()`;
  const edit = async (txt) => { await evalJs(`(() => { const c = document.querySelector('.cm-content'); c.focus(); document.execCommand('insertText', false, ${JSON.stringify(txt)}); return true; })()`); await sleep(400); };
  const diskChange = async (txt) => { await sleep(1100); fs.writeFileSync(file, txt); await evalJs(`window.dispatchEvent(new Event('focus')); true`); return waitFor(`(() => { const n = document.querySelector('.code-editor-disk-need'); return !!n && getComputedStyle(n).display !== 'none'; })()`, 8000); };
  const gone = () => waitFor(`(() => { const n = document.querySelector('.code-editor-disk-need'); return !n || getComputedStyle(n).display === 'none'; })()`, 8000);
  if (opened) {
    await sleep(1500);
    await edit('mine ');
    const s1 = await diskChange('notes\n\nchanged on disk\n');
    const shown = await evalJs(BAR);
    await shot('disk-notice.390.png');
    check(`⑤ 390 × 844: an edited file changed on disk ⇒ the notice «${shown && shown.text}» on its OWN row under the toolbar (${shown && shown.doors} doors, inside the screen) and the toolbar ONE line`, s1 && !!shown && shown.shown && !shown.inBar && shown.below && shown.doors === 2 && shown.inside && shown.rows === 1, shown);
    await press('.code-editor-disk-need .need-door[data-door="disk-keep"]'); await gone();
    const kept = await evalJs(BAR);
    check('⑤ …«Keep my changes» pressed: the notice goes and the toolbar is still ONE line', !!kept && !kept.shown && kept.rows === 1, kept);
    await edit('more ');
    const s2 = await diskChange('notes\n\nchanged again\n');
    const yesBefore = await evalJs(`document.querySelectorAll('.dialog-footer .btn-create').length`);
    await press('.code-editor-disk-need .need-door[data-door="disk-reload"]');
    // the confirm of the dialog the reload OPENED — the newest one drawn (checkpoint 61: the first .btn-create in the page may be another dialog's)
    const asked = await waitFor(`[...document.querySelectorAll('.dialog-footer .btn-create')].filter((b) => b.getClientRects().length).length > 0 && document.querySelectorAll('.dialog-footer .btn-create').length > ${yesBefore}`, 8000);
    if (asked) { await evalJs(`(() => { const b = [...document.querySelectorAll('.dialog-footer .btn-create')].filter((x) => x.getClientRects().length).pop(); b.dataset.uf = 'reload-yes'; return true; })()`); await press('[data-uf="reload-yes"]'); }
    await gone();
    const reloaded = await evalJs(BAR);
    const doc = await evalJs(`(document.querySelector('.cm-content')?.textContent || '')`);
    check(`⑤ …«Reload from disk» pressed (and confirmed in the dialog it opened): the notice goes, the editor holds the disk's text («${doc.slice(0, 40)}»), and the toolbar is still ONE line`, s2 && asked && !!reloaded && !reloaded.shown && reloaded.rows === 1 && /changed again/.test(doc) && !/more /.test(doc), { s2, asked, reloaded, doc: doc.slice(0, 80) });
    // CONTROL (checkpoint 61): the measure can fail — a bar made to WRAP (its left part a whole row) reads TWO lines
    const wrapped = await evalJs(`(() => { const s = document.createElement('style'); s.id = 'zz-wrap-bar'; s.textContent = '.editor-toolbar { flex-wrap: wrap !important; } .editor-toolbar > .editor-toolbar-left { flex-basis: 100% !important; }'; document.head.appendChild(s); const r = ${BAR}; s.remove(); return r; })()`);
    check(`⑤ CONTROL: the toolbar made to wrap reads ${wrapped && wrapped.rows} lines by the same measure (a child that starts at or below the line's bottom starts a new one)`, !!wrapped && wrapped.rows === 2, wrapped);
    await edit('red ');
    await diskChange('notes\n\nchanged for the control\n');
    const plant = await evalJs(`(() => { const n = document.querySelector('.code-editor-disk-need'), left = document.querySelector('.editor-toolbar .editor-toolbar-left'); if (!n || !left) return null; left.append(n); return true; })()`);
    const red = await evalJs(BAR);
    check('⑤ RED CONTROL: the plant is in place (the notice inside the bar, as the release drew it) — and the own-row leg reads it red', plant === true && !!red && red.inBar && !(red.shown && !red.inBar && red.below && red.rows === 1), { plant, red });
  } else check('⑤ the editor opened the file', false);
  // C2 (r7403 (1)): the same System column in ENGLISH — its own language script for one load, then taken away
  {
    const enId = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'en'); } catch {}" }))?.identifier;
    await desk();   // the walk before it ended at a phone's size (⑤ 390 × 844): the desktop's rail again
    await evalJs(`localStorage.setItem('sidebarWidth', '260'); true`); await load();
    if (await openRail('system')) {
      await waitFor(`!!document.querySelector('#all-sessions-list .sys-mem-fold')`, 10000); await sleep(800);
      const mr = await openMemFolds(); await shot('rail-system.en.260.png');
      const lang = await evalJs(`(document.querySelector('#all-sessions-list .sys-mem-caches .sys-mem-name') || {}).textContent || ''`);
      check(`C2: the System column in English («${lang}»): the loaded chat histories' two rows drawn as a weight — ${(mr || []).map((r) => r.name + ' ' + r.mb + ' (' + r.sub + ')').join(' · ')}`, lang === 'Caches in the main heap' && memRowsRead(mr, 'en'), mr);
      check(`C3 (主开发 r8894): the loaded row in English says the budget in force («budget 256.0 Mi»), never «proposed», and what cannot be let go now (主开发 r9049 (1)) — ${((mr || [])[0] || {}).sub || ''}`, Array.isArray(mr) && !!mr[0] && mr[0].sub.includes('budget 256.0 Mi') && !mr[0].sub.includes('proposed') && /\d+\.\d Mi cannot be let go now/.test(mr[0].sub), mr);
    } else check('C2: the System column opens (English)', false);
    if (enId) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: enId });
  }
  // r8648 THE MEASURE OF «WOULD FIT ON ONE LINE» IS THE CONTROL's OWN ONE-LINE WIDTH, FREE OF ITS LINE, BORDER INCLUDED (scripts/lib/
  // fit-ladder.mjs oneLine): two planted doors in the page — the BORDER plant (its line one px wider than its content and padding: its
  // own 8 px of border make it miss the line — a door wider than its line, it may wrap inside itself) and the SQUEEZE plant (a line with
  // room for the whole door, a sibling squeezing it — a real fault). RED, each alone: the release's measure (the scroll width) and the
  // first cure's (the scroll width + the border: under max-width:100% that width is held to the door's own padding box) call the border
  // plant «would fit» as well
  {
    const PLANT = `(() => {
      document.getElementById('zz-fit-plant')?.remove();
      const host = document.createElement('div'); host.id = 'zz-fit-plant'; host.style.cssText = 'position:fixed;left:420px;top:140px;z-index:99999;';
      const mk = (text, border) => { const line = document.createElement('div'); line.style.cssText = 'display:flex;flex-wrap:wrap;'; const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = 'white-space:normal;max-width:100%;flex:0 0 auto;font-size:11px;padding:3px 10px;border:' + border + 'px solid currentColor;box-sizing:border-box;'; line.appendChild(b); host.appendChild(line); return { line, b }; };
      const a = mk('Border plant door', 4), c = mk('Squeeze plant door', 1);
      document.body.appendChild(host);
      a.b.style.whiteSpace = 'nowrap'; const needA = a.b.scrollWidth; a.b.style.whiteSpace = 'normal'; a.line.style.width = (needA + 1) + 'px';
      c.b.style.whiteSpace = 'nowrap'; const needC = c.b.scrollWidth + 2; c.b.style.whiteSpace = 'normal'; c.line.style.width = (needC + 40) + 'px'; c.line.style.flexWrap = 'nowrap'; c.b.style.flex = '0 1 auto';
      const sib = document.createElement('span'); sib.textContent = '·'; sib.style.cssText = 'display:inline-block;flex:0 0 auto;width:' + (needC - 10) + 'px;'; c.line.appendChild(sib);
      return { needA, needC };
    })()`;
    const OLD_ONE = "const oneLine = (b) => { const ws = b.style.whiteSpace; b.style.whiteSpace = 'nowrap'; const need = b.scrollWidth; b.style.whiteSpace = ws; return need; };";
    const NEW_ONE = "const oneLine = (b) => { const s = b.style, keep = [s.whiteSpace, s.maxWidth, s.width, s.flex]; s.whiteSpace = 'nowrap'; s.maxWidth = 'none'; s.width = 'max-content'; s.flex = '0 0 auto'; const k = cs(b), need = b.getBoundingClientRect().width + (parseFloat(k.marginLeft) || 0) + (parseFloat(k.marginRight) || 0); [s.whiteSpace, s.maxWidth, s.width, s.flex] = keep; return need; };";
    const BORDER_ONE = "const oneLine = (b) => { const ws = b.style.whiteSpace; b.style.whiteSpace = 'nowrap'; const need = b.scrollWidth; b.style.whiteSpace = ws; const k = cs(b); return need + (parseFloat(k.borderLeftWidth) || 0) + (parseFloat(k.borderRightWidth) || 0) + (parseFloat(k.marginLeft) || 0) + (parseFloat(k.marginRight) || 0); };";
    const planted = await evalJs(PLANT);
    const now = await evalJs(FIT_FACTS('#zz-fit-plant'));
    const oldSrc = FIT_FACTS('#zz-fit-plant'), red = oldSrc.includes(NEW_ONE) ? await evalJs(oldSrc.replace(NEW_ONE, OLD_ONE)) : null;
    const red2 = oldSrc.includes(NEW_ONE) ? await evalJs(oldSrc.replace(NEW_ONE, BORDER_ONE)) : null;
    await evalJs(`document.getElementById('zz-fit-plant')?.remove(); true`);
    check(`① r8648 THE MEASURE: a door that misses its line by its OWN border alone is not «would fit» (it may wrap inside itself); a door a sibling squeezes on a line with room is (${JSON.stringify(now && now.wrapped)})`,
      !!now && JSON.stringify(now.wrapped) === JSON.stringify(['Squeeze plant door']), { planted, now });
    check(`① r8648 RED CONTROL (the release's measure, the scroll width alone): the border plant read as «would fit» too (${JSON.stringify(red && red.wrapped)})`,
      !!red && red.wrapped.includes('Border plant door') && red.wrapped.includes('Squeeze plant door'), red);
    check(`① r8648 RED CONTROL (the first cure's measure, the scroll width + the border): the border plant read as «would fit» too (${JSON.stringify(red2 && red2.wrapped)})`,
      !!red2 && red2.wrapped.includes('Border plant door') && red2.wrapped.includes('Squeeze plant door'), red2);
  }
  // r8648 THE PLUGINS COLUMN AT A 200 px SIDEBAR IN en AND ja (the walk above reads it in zh): it reads, the Voice row's door with it — the
  // pictures beside the walk's zh one (rail-plugins.200.png)
  for (const lang of ['en', 'ja']) {
    const langId = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', '${lang}'); } catch {}` }))?.identifier;
    try {
      await desk(); await evalJs(`localStorage.setItem('sidebarWidth', '200'); true`); await load();
      if (await openRail('plugins')) {
        await sleep(2200);
        await evalJs(`document.querySelectorAll('.context-menu, #global-toasts > .global-toast').forEach((e) => e.remove()); true`);
        const f = await evalJs(FIT_FACTS('#all-sessions-list'));
        const door = await evalJs(`(() => { const b = document.querySelector('#all-sessions-list button.plugin-chip-primary'); return b ? b.textContent.trim() : null; })()`);
        await shot(`rail-plugins.200.${lang}.png`);
        check(`① r8648 «plugins» at a 200 px sidebar in ${lang}: it reads (the Voice row's door «${door}») — ${f ? f.controls + ' controls' : 'no column'}`, reads(f) && !!door, { f, door });
      } else check(`① r8648 the Plugins column opens (${lang})`, false);
    } finally { if (langId) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langId }); }
  }
  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5));
} catch (e) {
  check('the suite ran to its end', false, String(e && e.stack || e));
}
console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass}${fail ? ' passed, ' + fail + ' failed' : ''})`);
process.exit(fail ? 1 : 0);
