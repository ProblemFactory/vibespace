#!/usr/bin/env node
// THE VAULT WINDOW IN A REAL PAGE (heavy, chrome — lane vault-contents-window). A worktree hub WITH a sign-in password and
// a test-only clock shim (`node -r`: SIGUSR2 moves the hub's Date.now 6 minutes on — nothing in src/ knows it), a real
// headless Chrome, the built bundle:
//   ① sign in, set the second password, store two secrets (an integration key that is an HTML payload, an API key)
//   ② the window lists them MASKED: no value anywhere in the page's DOM (markup or any input's value)
//   ②e (lane browser-login): 添加… ▸ 网站登录… adds a website login — its row under Web logins («user · site», By you); its 用于…
//      is about THAT login (no radio — the owner 2026-11-17), «Any site…» on the Web logins head writes ONE grants row and the row
//      shows it «through» with no ✕; 删除 in its own words; the password never in the page.
//   ②d (lane vault-paste-request, the owner's 「我压根没法添加啊」): 添加… ▸ 其他密钥或密码… adds a FREE entry (name, kind, a masked
//      value, a note) — its row under Passwords & keys (Password · By you), 显示 behind 验证是你, a bearer refused human_only, 删除
//      through the usual confirm; lane vault-entry-description: the note IS its description — its own line under the name, and
//      Edit… changes the name and the description (the owner's own words: no card), the row reads them, the audit line names the owner
//   ③ 「显示」 ⇒ 「验证是你」: a wrong second password says so; the right one ⇒ the value appears in ITS row's field, the
//      countdown chip shows; the HTML payload stays text (no element made, no handler ran)
//   ④ a second 「显示」 inside the window asks nothing more; the SAME cookie without the page secret (a second tab) and
//      another sign-in each need their own window (r2: the window is the PAGE's)
//   ⑤ 5 MINUTES (the hub's clock and the page's both moved on) ⇒ every value masked again, the chip gone, the hub answers
//      reveal_needs_password, and 「显示」 asks for the password again
//   ⑥ a LOCK anywhere ⇒ the open values vanish and the window says locked
//   ⑥b Manage Agents' Show key… (r2): a fresh page ⇒ 验证是你 first — in the click's own task, before any key request (lane
//      takeover-surface-census) — then the key on ONE request; a second Show key… inside the window asks nothing
//   ⑦ a phone viewport: the rows fit, 「显示」 is reachable (on top, ≥ 36 px)
//   ⑦f (lane lg-vault-file, B-0830, 主开发 r5316): a FILE row's «Replace file…» and its «Cancel» PRESSED AS A PERSON presses (CDP
//      mouse events at the control's centre once the page says it is the topmost element there — never a script's click()):
//      the form gone and no form left in the taskbar, at 1280 and at 768; RED CONTROL: the same reading over a Cancel planted to
//      do nothing sees the form standing; the file entry removed after (⑧ on read the rows they always had)
//   ⑧ the words in Chinese: 「验证是你」, 「显示」; no value or password in the server log; the audit has the reveals
//   THE HEADER (lane vault-one-door — the old ⚙ System ▸ Vault… dialog is the window's header now): ⓪ not set up ⇒ only
//   设置第二密码…, which sets it from the header; unlocked ⇒ 立即锁定 + 修改第二密码… (opens the change dialog) + the idle row
//   (writes the same setting); ⑥ locked ⇒ 解锁… + 修改第二密码…, the list says locked, 解锁… from the header unlocks and the
//   rows come back; the vault's door (`vs-vault-door`) opens the UNLOCK modal while locked and the window once unlocked;
//   ⑨ 立即锁定 from the header locks (the page lands on the sign-in) and the window lists nothing. --shots keeps a 1280×800
//   PNG of the header in each state (vw-head-*.png).
//   ⑥c (lane vault-agent-own — the owner: 「它自己存的使用为啥还要我的允许？」): an agent's own rows (a value it PUT, a seed it added
//      with `totp add`) sealed while the hub was down: the agent row's meta says the rule «Its own conversation uses it directly
//      · another one only as you share it («Who may use it…»)» (B-bc3b) + who kept it, and carries NO «Usable by agent runs» switch (the owner's rows keep
//      theirs); its chip says «stored by an agent» (a PUT is never «never shown»); the seed's row says «· other conversations
//      need a grant»; «Kept by agents» says its rule under its name; ⑧ the same words in Chinese (本对话可直接使用 · …)
//   V2 (lane vault-window-v2, design q-047 §3): ②b the RAIL — 全部 + the nine purposes, each count = its rows in the list =
//   its group head (NINE-COLUMN COUNTS = ROWS), a purpose picked shows its rows only; a row = name · kind chip · provenance
//   chip; THE REVEAL DOOR'S HELP (the automation key's why is its 「显示」's title — no free-floating line); the provenance
//   filter, 只看可显示, the search, «nothing matches»; no greyed control; 添加… and its doors. ②c 「需要你」 — two cards the
//   REAL producers filed (seeded into the store's own file before the boot): answered in the band ⇒ gone from the tray;
//   answered in the tray ⇒ gone from the band. ④ KEYED: a search moves rows, an open value stays in its element.
//   ⑥a LOCKED: one sentence + 解锁… in the list, the rail counts «—», NO 添加…. ⑦ THE PHONE COLUMN (375×812): the rail a
//   chip strip, the filters behind 筛选… (a modal — the list behind follows), a row stacks. ⑧ the zh words of the rail and
//   the 「显示」 help (the owner's own sentence).
//   ⑩ SAY THE WAIT (lane vault-slow-load — inc-mvk5jyv3 «保险库操作好像加载时间有点长»; zh): each answer HELD at the page's own
//   request (CDP Fetch) — 解锁's button says 「正在解锁…」 (disabled) and the dialog 「正在核对第二密码…」 with a spinner until the
//   answer; the window's open says 「正在读取保险库…」 in the list, the keys' grants are asked WHILE the list is still out (one
//   round trip, not two) and the chat accounts are never asked; the page's request ring (the incident snapshot's) has the
//   held list's real wait; 验证是你 says 「正在验证…」, 显示全部 counts 「正在显示 1 / N…」, 审计… says 「正在读取审计记录…」.
//   RED CONTROL: the base tree under this suite (each of these blank).
// Run: node scripts/test-vault-window-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET, realClicker } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10864, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-vault-window-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('vault-window-wt'), PROFILE = scratch('vault-window-chrome'), FIXTURE = scratch('vault-window-canonical'), SHIM_DIR = scratch('vault-window-shim');
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-vault-window-chrome') : scratch('vault-window-shots');   // the kit's --shots (r7403): its PNGs are carried back
for (const d of [FIXTURE, SHOTS, SHIM_DIR]) fs.mkdirSync(d, { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 800) : ''}`); } };
// r5604: a named, counted skip in the suite's own form; a run with one closes PARTIAL (never ALL PASS) and names each
const SKIPPED = [];
const skip = (label, why) => { SKIPPED.push(label); console.log(`  ~ SKIP (named, counted): ${label} — ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SIGN_IN = 'window-leg-sign-in-7';
const SECOND = 'window leg second password';
const RAND = crypto.randomBytes(12).toString('hex');
const PLANT_INT = `<img/src=x/onerror=window.__vwXss=1>${RAND}`;
const PLANT_KEY = `sk-ant-api03-WINDOWLEG${crypto.randomBytes(12).toString('hex')}`;
// THE CLOCK SHIM (test-only, never in src/): the hub's Date.now jumps 6 minutes per SIGUSR2
const SHIM = path.join(SHIM_DIR, 'clock-shim.cjs');
fs.writeFileSync(SHIM, "'use strict';\nlet off = 0; const real = Date.now; Date.now = () => real() + off;\nprocess.on('SIGUSR2', () => { off += 6 * 60e3; });\n");

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const DATA = path.join(wt, 'data');
/** the vault's audit once it says what the act before it wrote, or as it stands 10 s later (B-574d: the hub answers first, and its line is on the disk a moment later) → its text */
const auditOnce = async (says) => { for (const t0 = Date.now(); ; await sleep(50)) { let t = ''; try { t = fs.readFileSync(path.join(DATA, 'vault-audit.jsonl'), 'utf8'); } catch { } if (says(t) || Date.now() - t0 > 10000) return t; } };
// lane vault-window-v2: two 「需要你」 cards filed by the REAL producers (src/server/vault-hooks.js) into the For-you store's own
// file — the hub loads them at boot (no test door in the product)
const SEED = {};
{
  fs.mkdirSync(DATA, { recursive: true });
  const { UserTodoManager } = require(path.join(wt, 'src/user-todos.js'));
  const VH = require(path.join(wt, 'src/server/vault-hooks.js'));
  const ut = new UserTodoManager({ dataDir: DATA, expirySweepMs: 0 });
  const att = VH.createVaultAttention({ userTodos: ut });
  SEED.fail = att.useFailed({ entry: 'apikey:ak-release', name: 'release-bot', code: 'vault_locked', who: 'Release helper', verb: 'conversations.open', target: 'lane a' }).id;   // lane conversations-archive-verb: the notice names the verb, the target, the reason, the door
  SEED.rotate = att.agentPut({ entry: 'agent:github-token', name: 'github-token', who: 'Release helper' }).id;
  ut.stop();
}
let srv = null;
const srvLog = fs.openSync(path.join(SHOTS, 'server.log'), 'a');
const startServer = () => { srv = spawn(process.execPath, ['-r', SHIM, 'server.js'], { cwd: wt, env: { ...driverEnv({ ...process.env, ...VNC_ENV, PORT: String(PORT), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: SIGN_IN, VIBESPACE_CHANGELOG_FIXTURE_DIR: FIXTURE }), TMPDIR: SCRUB_TMP }, stdio: ['ignore', srvLog, srvLog] }); };
const stopServer = async () => { const p = srv; srv = null; if (!p) return; p.kill('SIGTERM'); await new Promise((r) => { const t = setTimeout(() => { try { p.kill('SIGKILL'); } catch { } r(); }, 8000); if (p.exitCode !== null || p.signalCode !== null) { clearTimeout(t); r(); return; } p.once('exit', () => { clearTimeout(t); r(); }); }); };
const ready = async (ms = 60000) => { const t0 = Date.now(); for (;;) { try { const r = await fetch(`http://127.0.0.1:${PORT}/login`); if (r.status === 200) return true; } catch { } if (Date.now() - t0 > ms) return false; await sleep(300); } };
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--window-size=1280,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });   // B-1279 slice (主开发 r10864, lane lg-vault-file): through the one scrub
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.kill('SIGKILL'); } catch { }
  try { endRootedProcesses(wt); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  for (const d of [PROFILE, FIXTURE, SHIM_DIR]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });

const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 80, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
if (!target) { console.error('  ✗ boot: no chrome page'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
// lane vault-slow-load: an answer HELD at the page's own request (CDP Fetch, request stage) — the wait the page shows is the subject
const paused = [];
let autoGo = false;
ws.on('message', (d) => { const m = JSON.parse(d); if (m.method !== 'Fetch.requestPaused') return; if (autoGo) cdp('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => {}); else paused.push(m.params); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const shot = async (name) => { try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch { } };
await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
const URL = `http://127.0.0.1:${PORT}/`;
const api = (method, p, body) => evalJs(`fetch(${JSON.stringify(p)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))`);
const typeInto = (sel, text) => evalJs(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return false; i.focus(); i.value = ${JSON.stringify(text)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const click = (sel) => evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const visible = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`;
const onTop = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && (at === e || e.contains(at)); })()`;
const splashGone = () => until(`!document.getElementById('loading-screen')`, { timeout: 30000 });
const ROW_INT = '.vw-row[data-id="integrations:cloud:browserless#apiKey"]';
const rowKey = (id) => `.vw-row[data-id="accounts:${id}#key"]`;
const plainOf = (sel) => evalJs(`(() => { const i = document.querySelector(${JSON.stringify(sel + ' .vw-plain')}); return i ? i.value : null; })()`);
/** every value-bearing surface of the page: its markup + every input's value */
const pageText = () => evalJs(`document.documentElement.outerHTML + '\\n' + [...document.querySelectorAll('input, textarea')].map((i) => i.value).join('\\n')`);
const openWindow = async () => { await evalJs(`app.replayOpenSpec({ action: 'openVault' })`); return until(visible('.vw-list .vw-row'), { timeout: 15000 }); };
// lane vault-one-door: the window's HEADER — its state word and its doors (the `vault-do-*` class of each button, in order)
const headState = () => evalJs(`document.querySelector('.vw-head')?.dataset.state || ''`);
const headDoors = () => evalJs(`[...document.querySelectorAll('.vw-head .vault-actions button')].map((b) => (b.className.match(/vault-do-[a-z]+/) || ['?'])[0]).join(',')`);
const headIdle = () => evalJs(`!!document.querySelector('.vw-head .vault-idle-select')`);
/** a 1280×800 PNG of the page with the window's header (the brief's size; the headless window's own viewport is shorter) */
const headShot = async (name) => { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await sleep(400); await shot(name); await cdp('Emulation.clearDeviceMetricsOverride'); await sleep(200); };
const closeVaultWindow = () => evalJs(`for (const w of [...app.wm.windows.values()]) if (w.type === 'vault') app.wm.closeWindow(w.id); true`);

startServer();
check('the hub boots (sign-in password on, the clock shim loaded)', verdictOf(await ready()));

console.log('① sign in, the second password, two secrets');
await cdp('Page.navigate', { url: URL + 'login' });
await until(`document.readyState === 'complete'`);
const login = await evalJs(`fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${JSON.stringify(SIGN_IN)} }) }).then((r) => r.status)`);
check('signed in', login === 200, login);
await cdp('Page.navigate', { url: URL });
check('the app loads', !!(await until(`!!(window.app && app.wm && document.getElementById('taskbar-tray'))`, { timeout: 30000 })));
await splashGone();
console.log('⓪ the header (lane vault-one-door): not set up ⇒ 设置第二密码…, the second password set from it');
await evalJs(`app.replayOpenSpec({ action: 'openVault' })`);
check('the window\'s header says not set up', (await until(`document.querySelector('.vw-head')?.dataset.state === 'not_set_up'`, { timeout: 15000 })) === true);
check('… and offers ONLY 设置第二密码… (no lock, no change, no idle row)', (await headDoors()) === 'vault-do-setup' && !(await headIdle()), await headDoors());
await headShot('vw-head-0-not-set-up.png');
await click('.vw-head .vault-do-setup');
check('设置第二密码… opens the setup modal', !!(await until(visible('#vault-setup-dialog'), { timeout: 5000 })));
await typeInto('#vault-setup-pw', SECOND); await typeInto('#vault-setup-pw2', SECOND); await click('.vault-setup-go');
check('set ⇒ the modal closes', !!(await until(`!document.getElementById('vault-setup-dialog')`, { timeout: 20000 })));
const su = await api('GET', '/api/vault/state');
check('the second password is set (unlocked)', su.status === 200 && su.json.state === 'unlocked', su);
check('the header follows: unlocked ⇒ 立即锁定 + 修改第二密码… + the idle row, and since when', (await until(`document.querySelector('.vw-head')?.dataset.state === 'unlocked'`, { timeout: 5000 })) === true && (await headDoors()) === 'vault-do-lock,vault-do-change' && (gateOf(await headIdle())) && (await evalJs(`document.querySelectorAll('.vw-head .vault-state-when').length`)) === 2, await headDoors());
await evalJs(`(() => { const s = document.querySelector('.vw-head .vault-idle-select'); s.value = '4'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
check('the idle row writes the same setting (4 h)', !!(await until(`fetch('/api/vault/state').then((r) => r.json()).then((j) => j.idleLockHours === 4)`, { timeout: 5000, step: 200 })));
check('… and the header keeps showing it (redrawn from the facts)', (await until(`document.querySelector('.vw-head .vault-idle-select')?.value === '4'`, { timeout: 3000 })) === true);
await evalJs(`(() => { const s = document.querySelector('.vw-head .vault-idle-select'); s.value = '0'; s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
check('… back to never', !!(await until(`fetch('/api/vault/state').then((r) => r.json()).then((j) => j.idleLockHours === 0)`, { timeout: 5000, step: 200 })));
await headShot('vw-head-1-unlocked.png');
await click('.vw-head .vault-do-change');
check('修改第二密码… opens the change dialog', !!(await until(visible('#vault-change-dialog'), { timeout: 5000 })));
await click('#vault-change-dialog .btn-cancel');
check('… which closes on Cancel', !!(await until(`!document.getElementById('vault-change-dialog')`, { timeout: 3000 })));
await closeVaultWindow();
const put = await api('PUT', '/api/integrations/cloud:browserless', { values: { apiKey: PLANT_INT, apiUrl: 'https://chrome.example.net' } });
const acc = await api('POST', '/api/accounts', { name: 'Window leg key', key: PLANT_KEY });
const accId = acc.json && acc.json.account && acc.json.account.id;
check('an integration key (an HTML payload) and an API key are stored', put.status === 200 && !!accId, { put: put.status, acc });
// lane vault-one-door: an account's long-lived setup-token (the owner: the row must say it is LONG-LIVED)
const subAcc = await api('POST', '/api/accounts/subscription', { name: 'Window leg subscription' });
const subId = subAcc.json && (subAcc.json.id || (subAcc.json.account && subAcc.json.account.id));
const oatSave = subId ? await api('POST', `/api/accounts/${subId}/oat`, { token: 'sk-ant-oat01-' + crypto.randomBytes(24).toString('hex') }) : null;
check('a subscription account holds a long-lived setup-token', !!subId && gateOf(oatSave) && oatSave.status === 200, { subAcc, oat: oatSave && oatSave.status });
const ROW_OAT = `.vw-row[data-id="accounts:${subId}#oat"]`;

console.log('② the window lists them, masked');
check('the Vault window opens with its rows', !!(await openWindow()));
check('the integration row and the API-key row are listed', !!(await until(`!!document.querySelector(${JSON.stringify(ROW_INT)}) && !!document.querySelector(${JSON.stringify(rowKey(accId))})`, { timeout: 5000 })));
check('their value fields are masked (no field open)', (await evalJs(`document.querySelectorAll('.vw-plain').length`)) === 0 && (await evalJs(`document.querySelector(${JSON.stringify(ROW_INT + ' .vw-mask')}).textContent`)) === '••••••••');
const t0 = await pageText();
check('NO VALUE IN THE PAGE: neither planted value (nor its random part) in the markup or any input', ![PLANT_INT, PLANT_KEY, RAND].some((v) => t0.includes(v)));
check('the setup-token row says 「Long-lived OAuth token」 (its own kind word) and setup-token', gateOf(/Long-lived OAuth token/.test(await until(`document.querySelector(${JSON.stringify(ROW_OAT + ' .vw-meta')})?.textContent`, { timeout: 5000 }) || '')) && verdictOf(/setup-token/.test(await evalJs(`document.querySelector(${JSON.stringify(ROW_OAT + ' .vw-meta')})?.textContent || ''`))));
await shot('vw-1-list.png');

console.log('②b V2 (lane vault-window-v2, design q-047 §3): the purposes, the chips, the 显示 help, the filters, 添加…');
const mintAk = await api('POST', '/api/automation/keys', { name: 'release-bot', scopes: ['conversations.rename'] });
check('an automation key minted (a row of the automation purpose, made by the hub)', mintAk.status === 200 && !!(mintAk.json && mintAk.json.ok), mintAk);
await closeVaultWindow();
check('the window opens again with it', !!(await openWindow()) && !!(await until(`!!document.querySelector('.vw-row[data-store="automation"]')`, { timeout: 8000 })));
const RAIL = `[...document.querySelectorAll('.vw-rail .vw-rail-item')].map((b) => [b.dataset.purpose, b.querySelector('.vw-rail-n').textContent])`;
const railNow = await until(`(() => { const r = ${RAIL}; return r.length >= 10 ? r : null; })()`, { timeout: 5000 });
check('THE RAIL: 全部 + the twelve purposes in the design\'s order (Other only when something lands in it; lane vault-paste-request: + Passwords & keys; lane browser-login: + Web logins; row B-0b6d: + User names)', !!railNow && railNow.map(([p]) => p).join() === 'all,two-step,accounts,integrations,machines,storage,app-logins,passkeys,web-logins,automation,keys,user-names,agents', railNow);
const countsNow = () => evalJs(`(() => { const rows = [...document.querySelectorAll('.vw-list .vw-row')]; const by = {}; for (const r of rows) by[r.dataset.purpose] = (by[r.dataset.purpose] || 0) + 1; return { by, total: rows.length, rail: Object.fromEntries(${RAIL}), heads: Object.fromEntries([...document.querySelectorAll('.vw-list .vw-group')].map((h) => [h.dataset.purpose, h.querySelector('.vw-group-n').textContent])) }; })()`);
const c0 = await countsNow();
check('NINE-COLUMN COUNTS = ROWS: each purpose\'s rail count = its rows in the list = its group head; 全部 = every row (accounts 2 · integrations 1 · automation 1)', Number(c0.rail.all) === c0.total && gateOf(Object.entries(c0.rail).filter(([p]) => p !== 'all').every(([p, n]) => Number(n) === (c0.by[p] || 0))) && gateOf(Object.entries(c0.heads).every(([p, n]) => Number(n) === c0.by[p])) && c0.by.accounts === 2 && c0.by.integrations === 1 && c0.by.automation === 1 && c0.total === 4, c0);
await click('.vw-rail-item[data-purpose="accounts"]');
check('a purpose picked in the rail shows ITS rows only (its own head, the two account rows)', !!(await until(`(() => { const rows = [...document.querySelectorAll('.vw-list .vw-row')]; return rows.length === 2 && rows.every((r) => r.dataset.purpose === 'accounts') && document.querySelector('.vw-rail-item[data-purpose="accounts"]').classList.contains('on'); })()`, { timeout: 5000 })));
await click('.vw-rail-item[data-purpose="all"]');
check('全部 brings every row back', !!(await until(`document.querySelectorAll('.vw-list .vw-row').length === 4`, { timeout: 5000 })));
const AK = '.vw-row[data-store="automation"]';
const chipsOf = (sel) => evalJs(`(() => { const r = document.querySelector(${JSON.stringify(sel)}); if (!r) return null; const p = r.querySelector('.vw-chip-prov'); return { kind: r.querySelector('.vw-chip-kind')?.textContent, prov: p && p.dataset.prov, provText: p && p.textContent, help: p && p.title, purpose: r.dataset.purpose }; })()`);
const akc = await chipsOf(AK), kc = await chipsOf(rowKey(accId));
check('a row = name · KIND chip · PROVENANCE chip: the automation key «API key · Minted by the hub · never shown»; an account\'s key «API key · By you» (each chip says where the value came from as its help)', gateOf(akc) && akc.kind === 'API key' && akc.prov === 'hub-mint' && akc.provText === 'Minted by the hub · never shown' && gateOf(/nobody typed it in/.test(akc.help)) && gateOf(kc) && kc.prov === 'me' && kc.provText === 'By you' && kc.purpose === 'accounts', { akc, kc });
const helpNow = await evalJs(`(() => ({ ak: document.querySelector(${JSON.stringify(AK + ' .vw-show')})?.title, int: document.querySelector(${JSON.stringify(ROW_INT + ' .vw-show')})?.title, why: document.querySelectorAll('.vw-ak-why').length, words: [...document.querySelectorAll(${JSON.stringify(AK + ' .vw-meta, ' + AK + ' .vw-value, ' + AK + ' .vw-chips')})].map((e) => e.textContent).join(' | ') }))()`);
check('THE REVEAL DOOR\'S HELP (the owner\'s confusion note): the automation key\'s 「显示」 says WHY as its own help — «only to hand it to an outside system…» — and no sentence sits beside the value as if it were the key\'s state', helpNow.ak === "Show the key's value — only to hand it to an outside system; agents inside use it by grant and never need to see it" && gateOf(/second password is asked once/.test(helpNow.int || '')) && helpNow.why === 0 && !/outside party|outside system/.test(helpNow.words), helpNow);
const rowsShown = () => evalJs(`[...document.querySelectorAll('.vw-list .vw-row')].map((r) => r.dataset.store)`);
await click('.vw-fchip[data-prov="system"]');
check('the provenance filter «System»: only the hub\'s own row stays; the rail counts follow (全部 1 · accounts 0)', !!(await until(`(() => { const rows = [...document.querySelectorAll('.vw-list .vw-row')]; return rows.length === 1 && rows[0].dataset.store === 'automation' && document.querySelector('.vw-rail-item[data-purpose="all"] .vw-rail-n').textContent === '1' && document.querySelector('.vw-rail-item[data-purpose="accounts"] .vw-rail-n').textContent === '0'; })()`, { timeout: 5000 })), await rowsShown());
await click('.vw-fchip[data-prov="system"]');
await click('.vw-fchip[data-prov="me"]');
check('«By you»: the person\'s own three rows, the hub\'s key gone', !!(await until(`(() => { const rows = [...document.querySelectorAll('.vw-list .vw-row')]; return rows.length === 3 && rows.every((r) => r.dataset.prov === 'me'); })()`, { timeout: 5000 })), await rowsShown());
await click('.vw-fchip[data-prov="me"]');
await click('.vw-only-shown');
check('只看可显示: every row here can be shown — all four stay', !!(await until(`document.querySelectorAll('.vw-list .vw-row').length === 4 && document.querySelector('.vw-only-shown').classList.contains('on')`, { timeout: 5000 })));
await click('.vw-only-shown');
await typeInto('.vw-search', 'release');
check('the search: «release» finds the key by its name', !!(await until(`(() => { const rows = [...document.querySelectorAll('.vw-list .vw-row')]; return rows.length === 1 && rows[0].dataset.store === 'automation'; })()`, { timeout: 5000 })));
await typeInto('.vw-search', 'zz-nothing-here');
await until(`!document.querySelector('.vw-list .vw-empty[data-key="reading-stores"]')`, { timeout: 15000 });   // r12407: a store still being read draws «Reading {what}…» FIRST — the fact (that line gone) before the no-match is read
check('nothing matches ⇒ the list says so', verdictOf(/No stored value matches/.test(await until(`document.querySelector('.vw-list .vw-nomatch')?.textContent`, { timeout: 5000 }) || '')));   // the no-match element itself, never the first empty line
await typeInto('.vw-search', '');
check('cleared ⇒ the four rows back', !!(await until(`document.querySelectorAll('.vw-list .vw-row').length === 4`, { timeout: 5000 })));
check('NO GREYED CONTROL anywhere in the window (a door a row has not is not drawn)', (await evalJs(`document.querySelectorAll('.vw [disabled]').length`)) === 0);
check('unlocked ⇒ 「添加…」 in the bar', !!(await until(visible('.vw-add'), { timeout: 3000 })));
await click('.vw-add');
const addMenu = await until(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => e.textContent).join('|') || null`, { timeout: 3000 });
check('添加… lists the doors that add a value — each the store\'s own (an account, an integration key, a channel account, an automation key) and (lane vault-paste-request, the owner\'s 「我压根没法添加啊」) any other key or password (row B-0b6d: + User name…)', addMenu === 'Account…|Integration key…|Channel account…|Two-step code…|Automation key…|Website login…|Other key or password…|User name…|File…', addMenu);   // lane browser-login: + 网站登录… · lane vault-totp-add: + 两步验证… (the kind registry's order) · lane lg-vault-file: + 文件…
await evalJs(`document.querySelectorAll('.context-menu').forEach((m) => m.remove()); true`);
await shot('vw-v2-list.png');

console.log('②c 「需要你」 — For you\'s own vault items: answered in one place, gone from both');
const b0 = await until(`(() => { const r = [...document.querySelectorAll('.vw-band .vw-band-row')]; return r.length === 2 ? r.map((x) => ({ id: x.dataset.id, type: x.dataset.type, text: x.querySelector('.vw-band-txt').textContent, cause: (x.querySelector('.vw-band-cause') || {}).textContent || null, fold: (x.querySelector('.vw-band-more') || {}).open, doors: [...x.querySelectorAll('[data-door]')].map((b) => b.dataset.door).join() })) : null; })()`, { timeout: 8000 });
check('the band at the top shows the two cards the producers filed, with 2 in its head', !!b0 && gateOf(b0.some((x) => x.id === SEED.rotate && x.type === 'vault-rotate')) && gateOf(b0.some((x) => x.id === SEED.fail && x.type === 'vault-use-failed')) && (await evalJs(`document.querySelector('.vw-band-n').textContent`)) === '2', b0);
// lane vault-key-row-compact (the card grammar): a use failure's HEAD says who · the key · the verb, its CAUSE is the second line, the rest under ONE closed fold
check('their words and doors: «Release helper used “release-bot” for “Open a conversation” — refused» over «The vault is locked — Unlock… at the top of the page» (the count under ONE closed fold) — 打开行 + 知道了; «“github-token” was stored by an agent that saw its value — rotate it» — 换新… + 知道了', !!b0 && b0.find((x) => x.id === SEED.fail).text === 'Release helper used “release-bot” for “Open a conversation” — refused' && b0.find((x) => x.id === SEED.fail).cause === 'The vault is locked — Unlock… at the top of the page' && b0.find((x) => x.id === SEED.fail).fold === false && b0.find((x) => x.id === SEED.fail).doors === 'open,ack' && gateOf(/github-token/.test(b0.find((x) => x.id === SEED.rotate).text)) && b0.find((x) => x.id === SEED.rotate).cause === null && b0.find((x) => x.id === SEED.rotate).doors === 'renew,ack', b0);
const trayOpen = (id) => `!!document.querySelector('#user-todos-popup .ut-item[data-id="${id}"]:not(.ut-item-resolved)')`;
await click('#taskbar-user-todos');
await until(visible('#user-todos-popup'), { timeout: 5000 });
await click('#user-todos-popup .ut-notice-head');
check('the For-you tray lists the SAME two items, open', !!(await until(`${trayOpen(SEED.fail)} && ${trayOpen(SEED.rotate)}`, { timeout: 8000 })));
await click(`.vw-band-row[data-id="${SEED.rotate}"] .vw-band-ack`);
check('知道了 in the BAND ⇒ its row leaves the band', !!(await until(`!document.querySelector('.vw-band-row[data-id="${SEED.rotate}"]')`, { timeout: 8000 })));
const storeOpen = async (id) => ((await api('GET', '/api/user-todos')).json?.todos?.open || []).some((i) => i.id === id);
check('… and the TRAY: the same item is no longer open there (its row resolved in place; the store says so)', !!(await until(`!(${trayOpen(SEED.rotate)})`, { timeout: 8000 })) && !(await storeOpen(SEED.rotate)));
await click(`#user-todos-popup .ut-item[data-id="${SEED.fail}"] .ut-done`);
check('✓ in the TRAY ⇒ the same card leaves the band, and the band goes (nothing left)', !!(await until(`!document.querySelector('.vw-band-row[data-id="${SEED.fail}"]') && document.querySelector('.vw-band').hidden`, { timeout: 8000 })) && !(await storeOpen(SEED.fail)));
await click('#taskbar-user-todos');

console.log('②d 「其他密钥或密码…」 (lane vault-paste-request — the owner: 「我压根没法添加啊」): add, reveal, delete a free entry');
{
  const FREE = `free-entry-${crypto.randomBytes(10).toString('hex')}`;
  await click('.vw-add');
  await until(`[...document.querySelectorAll('.context-menu .context-menu-item')].length >= 5`, { timeout: 3000 });
  await evalJs(`(() => { const m = [...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => e.textContent === 'Other key or password…'); if (m) m.click(); return !!m; })()`);
  check('the menu item opens its dialog: a name, a kind, the value (a masked field), a note', !!(await until(visible('.vault-secret-add-dialog'), { timeout: 5000 })) && (await evalJs(`(() => { const d = document.querySelector('.vault-secret-add-dialog'); const v = d.querySelector('.vault-secret-input'); return !!d.querySelector('.vault-secret-name') && !!d.querySelector('.vault-secret-kind') && v.type === 'password' && v.getAttribute('autocomplete') === 'off' && !!d.querySelector('.vault-secret-note'); })()`)) === true);
  await typeInto('.vault-secret-add-dialog .vault-secret-name', 'Router admin');
  await evalJs(`(() => { const k = document.querySelector('.vault-secret-add-dialog .vault-secret-kind'); k.value = 'password'; k.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await typeInto('.vault-secret-add-dialog .vault-secret-input', FREE);
  await typeInto('.vault-secret-add-dialog .vault-secret-note', 'the flat\'s router');
  await click('.vault-secret-add-dialog .btn-create');
  check('Save to vault ⇒ the dialog closes', !!(await until(`!document.querySelector('.vault-secret-add-dialog')`, { timeout: 8000 })));
  const ROW_FREE = '.vw-row[data-purpose="keys"]';
  const fr = await until(`(() => { const r = document.querySelector(${JSON.stringify(ROW_FREE)}); if (!r) return null; const p = r.querySelector('.vw-chip-prov'); return { id: r.dataset.id, name: r.querySelector('.vw-name, .vw-label')?.textContent || r.textContent, kind: r.querySelector('.vw-chip-kind')?.textContent, prov: p && p.dataset.prov, del: !!r.querySelector('.vw-del'), show: !!r.querySelector('.vw-show'), rail: document.querySelector('.vw-rail-item[data-purpose="keys"] .vw-rail-n')?.textContent }; })()`, { timeout: 8000 });
  check('its row: «Router admin» under Passwords & keys — Password · By you, 显示 and 删除 (the rail counts it)', !!fr && gateOf(/^secrets:secret:[0-9a-f]{10}#secret$/.test(fr.id)) && gateOf(/Router admin/.test(fr.name)) && fr.kind === 'Password' && fr.prov === 'me' && gateOf(fr.show) && gateOf(fr.del) && fr.rail === '1', fr);
  check('the value is in no markup and no field of the page (masked; the dialog\'s field emptied)', !(await pageText()).includes(FREE));
  // lane vault-entry-description: its DESCRIPTION under the name and its Edit… (the owner's own words — the ONE writer, no card)
  const desc0 = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(ROW_FREE)}); const d = r && r.querySelector('.vw-desc'); return d ? { text: d.textContent, shared: !d.classList.contains('vw-desc-private'), edit: !!r.querySelector('.vw-words-edit'), pend: !!r.querySelector('.vw-desc-pending:not([hidden])') } : null; })()`);
  check('its description is its own line under the name (the dialog\'s note — agents read it), with Edit…, no «proposes» mark', !!desc0 && desc0.text === 'the flat\'s router' && gateOf(desc0.shared) && gateOf(desc0.edit) && !desc0.pend, desc0);
  await click(ROW_FREE + ' .vw-words-edit');
  const dlg = await until(`(() => { const d = document.querySelector('.vault-words-dialog'); return d ? { name: d.querySelector('.vault-words-name').value, note: d.querySelector('.vault-words-note').value } : null; })()`, { timeout: 5000 });
  check('Edit… ⇒ its dialog holds the name and the description', !!dlg && dlg.name === 'Router admin' && dlg.note === 'the flat\'s router', dlg);
  const NEWD = 'The flat\'s router admin login (192.168.1.1) — DNS and port forwards.';
  await typeInto('.vault-words-dialog .vault-words-name', 'Flat router admin');
  await typeInto('.vault-words-dialog .vault-words-note', NEWD);
  await click('.vault-words-dialog .btn-create');
  check('Save ⇒ the dialog closes, the row reads the new name and description', !!(await until(`(() => { const r = document.querySelector(${JSON.stringify(ROW_FREE)}); return !document.querySelector('.vault-words-dialog') && !!r && r.querySelector('.vw-desc')?.textContent === ${JSON.stringify(NEWD)} && /Flat router admin/.test(r.querySelector('.vw-name, .vw-label')?.textContent || ''); })()`, { timeout: 8000 })));
  await click(ROW_FREE + ' .vw-words-edit');
  await until(visible('.vault-words-dialog'), { timeout: 5000 });
  await typeInto('.vault-words-dialog .vault-words-note', 'a ' + ['sk', 'proj', crypto.randomBytes(20).toString('hex')].join('-'));
  await click('.vault-words-dialog .btn-create');
  const refused = await until(`document.querySelector('.vault-words-dialog .vault-secret-error')?.textContent || null`, { timeout: 5000 });
  check('a token\'s shape in the description ⇒ refused by name in the dialog, nothing written', !!refused && gateOf(/may not contain a secret/.test(refused)) && (await evalJs(`document.querySelector(${JSON.stringify(ROW_FREE + ' .vw-desc')})?.textContent`)) === NEWD, refused);
  await evalJs(`(() => { const d = document.querySelector('.vault-words-dialog'); const c = d && d.querySelector('.btn-cancel'); if (c) c.click(); return true; })()`);
  check('Cancel ⇒ the dialog closes, the words as they were', !!(await until(`!document.querySelector('.vault-words-dialog')`, { timeout: 3000 })));
  const wl = (await auditOnce((t) => t.includes('"event":"vault-entry-words"'))).trim().split('\n').map((l) => { try { return JSON.parse(l); } catch { return {}; } }).filter((x) => x.event === 'vault-entry-words');
  check('ONE audit line for the edit: the owner proposed and approved it, from → to (words, never the value)', wl.length === 1 && wl[0].proposedBy === 'user' && wl[0].approvedBy === 'user' && wl[0].from.note === 'the flat\'s router' && wl[0].to.note === NEWD && !JSON.stringify(wl).includes(FREE), wl);
  await click(ROW_FREE + ' .vw-show');
  check('显示 ⇒ 验证是你 (the second password again)', !!(await until(visible('#vault-reveal-dialog'), { timeout: 5000 })));
  await typeInto('#vault-reveal-pw', SECOND); await click('.vault-reveal-go');
  check('… the right one ⇒ the value appears in ITS row\'s field (the owner\'s cookie door)', (await until(`document.querySelector(${JSON.stringify(ROW_FREE + ' .vw-plain')})?.value || null`, { timeout: 8000 })) === FREE);
  const bear = await evalJs(`fetch('/api/vault/reveal', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer vsst_' + 'f'.repeat(32) }, body: JSON.stringify({ id: ${JSON.stringify(fr ? fr.id : '')} }) }).then(async (r) => ({ status: r.status, body: await r.text() }))`);
  check('a BEARER asking the same door for it gets the existing refusal by name (human_only) — no value', bear.status === 403 && gateOf(/human_only/.test(bear.body)) && !bear.body.includes(FREE), bear);
  await click(ROW_FREE + ' .vw-del');
  check('删除 ⇒ the usual confirm dialog (its own words: the value leaves the vault)', verdictOf(/The value leaves the vault/.test(await until(`[...document.querySelectorAll('.dialog-overlay')].map((o) => o.textContent).join(' ') || null`, { timeout: 5000 }) || '')));
  await evalJs(`(() => { const o = [...document.querySelectorAll('.dialog-overlay')].pop(); o.querySelector('.btn-create').click(); return true; })()`);
  check('confirmed ⇒ the row is gone, the rail counts 0', !!(await until(`!document.querySelector(${JSON.stringify(ROW_FREE)}) && document.querySelector('.vw-rail-item[data-purpose="keys"] .vw-rail-n')?.textContent === '0'`, { timeout: 8000 })));
  const left = await api('GET', '/api/vault/contents');
  check('… and the vault holds it no more (the contents list)', !((left.json && left.json.rows) || []).some((r) => r.label === 'Router admin' || r.label === 'Flat router admin'), left.status);
  await closeVaultWindow();
  check('the window reopens (its 5-minute reveal window ended with the close)', !!(await openWindow()) && (await evalJs(`document.querySelectorAll('.vw-plain').length`)) === 0);
}

console.log('②e lane browser-login: 添加… ▸ 网站登录… — a website login: its row under Web logins, its own 用于…, «Any site…» on the head, 删除; never a password in the page');
{
  const WPW = ['wl', crypto.randomBytes(8).toString('hex'), 'Q7'].join('-');   // built at run time
  await click('.vw-add');
  await until(`[...document.querySelectorAll('.context-menu .context-menu-item')].length >= 6`, { timeout: 3000 });
  await evalJs(`(() => { const m = [...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => e.textContent === 'Website login…'); if (m) m.click(); return !!m; })()`);
  check('网站登录… opens its dialog: the site, the user name, the password (a masked field), the two-step name', !!(await until(visible('.vault-login-add-dialog'), { timeout: 5000 })) && !!(await evalJs(`(() => { const d = document.querySelector('.vault-login-add-dialog'); return !!d.querySelector('.vault-login-site') && !!d.querySelector('.vault-login-user') && d.querySelector('.vault-login-pass').type === 'password' && !!d.querySelector('.vault-login-otp'); })()`)));
  await typeInto('.vault-login-add-dialog .vault-login-site', 'https://shop.example.test/login');
  await typeInto('.vault-login-add-dialog .vault-login-user', 'Alice@Example.test');
  await typeInto('.vault-login-add-dialog .vault-login-pass', WPW);
  await click('.vault-login-add-dialog .btn-create');
  check('Save to vault ⇒ the dialog closes', !!(await until(`!document.querySelector('.vault-login-add-dialog')`, { timeout: 8000 })));
  const ROW_WL = '.vw-row[data-purpose="web-logins"]';
  const wr = await until(`(() => { const r = document.querySelector(${JSON.stringify(ROW_WL)}); if (!r || !r.querySelector('.vw-login-grant')) return null; const p = r.querySelector('.vw-chip-prov'); return { id: r.dataset.id, text: r.textContent, prov: p && p.dataset.prov, use: true, del: !!r.querySelector('.vw-del'), rail: document.querySelector('.vw-rail-item[data-purpose="web-logins"] .vw-rail-n')?.textContent }; })()`, { timeout: 10000 });
  check('its row: «alice@example.test · shop.example.test» under Web logins — By you, 用于… and 删除 (the rail counts it)', !!wr && wr.id === 'secrets:web-login:https://shop.example.test#alice@example.test#password' && gateOf(/alice@example\.test · shop\.example\.test/.test(wr.text)) && wr.prov === 'me' && gateOf(wr.use) && gateOf(wr.del) && wr.rail === '1', wr);
  check('the password is in no markup and no field of the page', !(await pageText()).includes(WPW));
  await click(ROW_WL + ' .vw-login-grant');
  const pk = await until(`(() => { const d = document.querySelector('.vw-login-grant-dialog'); if (!d || !d.querySelector('.pp')) return null; return { radios: d.querySelectorAll('input[type=radio]').length, head: (d.querySelector('.vw-login-head') || {}).textContent || '', everyone: !!d.querySelector('.pp-row[data-key="everyone:*"]') }; })()`, { timeout: 5000 });
  check('用于… is about THIS login (the owner 2026-11-17): no radio — the house picker (Everyone among its rows) under the login\'s own facts (its user name, its site, «Two-step code: none»)', !!pk && pk.radios === 0 && gateOf(pk.everyone) && gateOf(/alice@example\.test/.test(pk.head)) && gateOf(/shop\.example\.test/.test(pk.head)) && verdictOf(/Two-step code: none/.test(pk.head)), pk);
  await click('.vw-login-grant-dialog .btn-cancel');
  await until(`!document.querySelector('.vw-login-grant-dialog')`, { timeout: 5000 });
  await click('.vw-group[data-purpose="web-logins"] .vw-login-wide-any-site');
  await until(`!!document.querySelector('.vw-login-grant-dialog .pp-row[data-key="everyone:*"]')`, { timeout: 5000 });
  await click('.vw-login-grant-dialog .pp-row[data-key="everyone:*"]');
  await click('.vw-login-save');
  const g = await until(`fetch('/api/vault/web-logins').then((r) => r.json()).then((j) => { const e = (j.entries || [])[0]; return e && e.grants.length ? e.grants.map((x) => x.scope + ':' + (x.to || []).map((p) => p.kind).join('+')).join() : null; })`, { timeout: 8000 });
  check('«Any site…» on the Web logins head, Everyone, Save ⇒ ONE row of the grants store («any site» to everyone, door browser-login); the login\'s row shows it «through» with NO ✕', g === 'any-site:everyone' && !!(await until(`(() => { const c = document.querySelector(${JSON.stringify(ROW_WL + ' .vw-ak-chip[data-scope="any-site"]')}); return !!c && c.classList.contains('vw-ak-chip-through') && !c.querySelector('.vw-ak-x'); })()`, { timeout: 8000 })), g);
  await click(ROW_WL + ' .vw-del');
  check('删除 ⇒ the confirm in its own words (the password leaves the vault)', verdictOf(/Its password leaves the vault/.test(await until(`[...document.querySelectorAll('.dialog-overlay')].map((o) => o.textContent).join(' ') || null`, { timeout: 5000 }) || '')));
  await evalJs(`(() => { const o = [...document.querySelectorAll('.dialog-overlay')].pop(); o.querySelector('.btn-create').click(); return true; })()`);
  check('confirmed ⇒ the row is gone, the rail counts 0', !!(await until(`!document.querySelector(${JSON.stringify(ROW_WL)}) && document.querySelector('.vw-rail-item[data-purpose="web-logins"] .vw-rail-n')?.textContent === '0'`, { timeout: 8000 })));
  await api('POST', '/api/vault/web-logins/ungrant', { resource: '*', principal: 'everyone' });   // the wildcard names no entry — the owner takes it back by hand
  await closeVaultWindow();
  check('the window reopens', !!(await openWindow()));
}

console.log('②f B-ab6c (主开发 r5287 / r5317, must 1): EVERY door of EVERY kind of row inside the pane — a login row with every door it draws and a file row with all of its (where the tree draws one), en and zh, at 768 and in the default window at 1280: the list never scrolls sideways');
{
  const postJ = (p, body) => evalJs(`fetch(${JSON.stringify(p)}, { method: 'POST', headers: { 'content-type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(body))} }).then((r) => r.json())`);
  const P1 = ['fit', crypto.randomBytes(6).toString('hex'), 'A1'].join('-'), P2 = ['fit', crypto.randomBytes(6).toString('hex'), 'B2'].join('-');   // built at run time
  await postJ('/api/vault/web-logins', { origin: 'https://fit.example.test', username: 'fit-user', loginPassword: P1, expect: 'new' });
  await postJ('/api/vault/web-logins', { origin: 'https://fit.example.test', username: 'fit-user', loginPassword: P2, expect: 'update' });   // a previous one kept: «Use the previous password» is drawn
  const FILE_ROWS = fs.existsSync(path.join(wt, 'src/lib/vault-file-row.js'));   // lane lg-vault-file's file row: only where the tree draws one
  const f1 = FILE_ROWS ? await postJ('/api/vault/files', { label: 'fit file', filename: 'fit.bin', bytes: Buffer.from('invented-fit-bytes').toString('base64'), size: 18 }) : null;
  const LOGIN = '.vw-row[data-purpose="web-logins"]:has(.vw-login-previous)', FILE = '.vw-row:has(.vw-file-download)';
  const fitOf = (sel) => `(() => { const list = document.querySelector('.vw-list'); const row = document.querySelector(${JSON.stringify(sel)}); if (!list || !row) return null; row.scrollIntoView({ block: 'center' }); const L = list.getBoundingClientRect(); const doors = [...row.querySelectorAll('.vw-doors button')].filter((b) => b.getBoundingClientRect().width > 0); return { sw: list.scrollWidth, cw: list.clientWidth, pane: Math.round(L.width), n: doors.length, doors: doors.map((b) => b.textContent.trim()), inside: doors.every((b) => { const r = b.getBoundingClientRect(); return r.left >= L.left - 0.5 && r.right <= L.right + 0.5; }) }; })()`;
  const sizes = [['768', 768, 1000], ['the default window at 1280', 1280, 800]];
  const reopen = async () => { await closeVaultWindow(); await sleep(200); await openWindow(); };
  for (const lang of ['en', 'zh']) {
    if (lang === 'zh') { await closeVaultWindow(); await evalJs(`localStorage.setItem('vibespace.lang', 'zh')`); await cdp('Page.navigate', { url: URL }); await until(`!!(window.app && app.wm)`, { timeout: 30000 }); await splashGone(); }
    for (const [tag, w, h] of sizes) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await reopen();
      const lf = await until(fitOf(LOGIN), { timeout: 8000 });
      check(`②f the login row at ${tag} (${lang}): every door the row draws (${lf ? lf.n : '?'}: ${lf ? lf.doors.join(' · ') : '?'}) inside the pane, and the list does not scroll sideways (scrollWidth ${lf && lf.sw}, clientWidth ${lf && lf.cw})`, !!lf && lf.n >= 4 && gateOf(lf.doors.some((d) => /Change password|修改密码/.test(d))) && gateOf(lf.doors.some((d) => /previous password|上一个密码/.test(d))) && gateOf(lf.inside) && lf.sw <= lf.cw, lf);
      if (FILE_ROWS) { const ff = await until(fitOf(FILE), { timeout: 8000 }); check(`②f the file row at ${tag} (${lang}): every door inside the pane, no sideways scroll`, !!ff && ff.n >= 2 && gateOf(ff.inside) && ff.sw <= ff.cw, ff); }
      await shot(`vw-fit-${lang}-${w}.png`);
      if (lang === 'en' && w === 768) {
        // RED CONTROL BY PLACEMENT (r5135 law 1, its witness): the release's rule ABOVE 640 px planted back as page CSS exactly (its 640 px rules stand below) — read in force (the doors' cell
        // on the name's line, four tracks) — and the same row goes past the pane; and the RELEASE's row (its three doors: the two new hidden)
        // read under the same plant, said, so the line says whether the release already overflowed at 768
        await evalJs(`(() => { const st = document.createElement('style'); st.id = 'vw-fit-plant'; st.textContent = '@container vw (min-width: 641px) { .vw-row { grid-template-columns: minmax(200px, 1.2fr) minmax(170px, 1fr) 140px minmax(250px, auto) !important; } .vw-row > .vw-act { grid-column: auto !important; } }'; document.head.appendChild(st); return true; })()`);
        await sleep(300);
        const witness = await evalJs(`(() => { const row = document.querySelector(${JSON.stringify(LOGIN)}); const a = row && row.querySelector('.vw-act'), m = row && row.querySelector('.vw-main'); return !!(a && m) && Math.abs(a.getBoundingClientRect().top - m.getBoundingClientRect().top) < 30 && getComputedStyle(row).gridTemplateColumns.split(' ').length === 4; })()`);
        const pf = await evalJs(fitOf(LOGIN));
        check('②f RED CONTROL (the release\'s grid planted back, read in force): the same row with all its doors goes past the pane at 768 — the leg above can fail', witness === true && !!pf && (pf.sw > pf.cw || !pf.inside), { witness, pf });
        await evalJs(`(() => { const st = document.createElement('style'); st.id = 'vw-fit-three'; st.textContent = '.vw-login-change, .vw-login-previous { display: none !important; }'; document.head.appendChild(st); return true; })()`);
        await sleep(300);
        const rf = await evalJs(fitOf(LOGIN));
        console.log(`    THE RELEASE's login row (three doors, the release's grid) at 768 (the pane ${rf && rf.pane} px): scrollWidth ${rf && rf.sw}, clientWidth ${rf && rf.cw} — ${rf && rf.sw > rf.cw ? 'it ALREADY scrolled sideways' : 'it fit'}${rf && !rf.inside ? ', a door outside the pane' : ''}`);
        await evalJs(`for (const id of ['vw-fit-plant', 'vw-fit-three']) document.getElementById(id)?.remove(); true`);
      }
    }
  }
  if (!FILE_ROWS) console.log('  ~ SKIP (named): the file row — this tree draws none (src/lib/vault-file-row.js is lane lg-vault-file\'s); its leg runs where the row is: the trial of this cure onto that lane\'s 6562a0f62');
  // the suite's own state again: English, its own size, the window; the rows this leg added leave
  await cdp('Emulation.clearDeviceMetricsOverride');
  await closeVaultWindow(); await evalJs(`localStorage.removeItem('vibespace.lang')`); await cdp('Page.navigate', { url: URL }); await until(`!!(window.app && app.wm)`, { timeout: 30000 }); await splashGone();
  // THE LEG REMOVES WHAT IT PLANTED AND PROVES IT GONE BEFORE IT ENDS (主开发 r5543 — the second candidate's hosted heavy red: this
  // cleanup deleted the file by its whole entry «keyfile:<hex>», the files door takes the hex alone (src/server/vault-paste-door.js
  // dropFile adds the prefix), it answered entry_unknown_id, the file row stayed and section ⑥'s phone list counted one row more).
  // Each by its own door, each answer read, then the vault's own list asked: neither the login nor the file is in it
  const FIT_LOGIN = 'web-login:https://fit.example.test#fit-user';
  const dropAnswer = (u) => evalJs(`fetch(${JSON.stringify(u)}, { method: 'DELETE' }).then(async (r) => JSON.stringify({ status: r.status, ok: ((await r.json().catch(() => null)) || {}).ok === true }))`).then((x) => { try { return JSON.parse(x); } catch { return { status: null, ok: false }; } });
  const dropLogin = await dropAnswer('/api/vault/web-logins/' + encodeURIComponent(FIT_LOGIN));
  const fileEntry = FILE_ROWS && f1 && typeof f1.entry === 'string' ? f1.entry : null;
  const dropFile = fileEntry ? await dropAnswer('/api/vault/files/' + encodeURIComponent(fileEntry.replace(/^keyfile:/, ''))) : null;
  const leftText = String(await evalJs(`fetch('/api/vault/contents').then((r) => r.text())`) || '');
  check(`②f's cleanup: the login${FILE_ROWS ? ' and the file' : ''} this leg planted are removed by their own doors and are GONE from the vault's own list before the leg ends`,
    gateOf(dropLogin.ok) && (!FILE_ROWS || (!!fileEntry && !!dropFile && gateOf(dropFile.ok))) && leftText.length > 0 && !leftText.includes('fit.example.test') && !(fileEntry && leftText.includes(fileEntry)),
    { dropLogin, dropFile, fileEntry: !!fileEntry, loginLeft: leftText.includes('fit.example.test'), fileLeft: !!(fileEntry && leftText.includes(fileEntry)) });
  await openWindow();
}

console.log('③ 显示 ⇒ 验证是你 ⇒ the value');
await click(ROW_INT + ' .vw-show');
check('「显示」 asks for the second password (the 验证是你 modal)', !!(await until(visible('#vault-reveal-dialog'), { timeout: 5000 })));
check('… on top (its Confirm button is what a click reaches)', !!(await until(onTop('.vault-reveal-go'), { timeout: 5000 })));
await shot('vw-2-verify.png');
await typeInto('#vault-reveal-pw', 'not the second password'); await click('.vault-reveal-go');
check('a wrong second password says so (the modal stays)', (await until(`document.querySelector('#vault-reveal-dialog .vault-err')?.textContent`, { timeout: 8000 })) === 'That is not the second password');
await typeInto('#vault-reveal-pw', SECOND); await click('.vault-reveal-go');
check('the right one closes the modal', !!(await until(`!document.getElementById('vault-reveal-dialog')`, { timeout: 10000 })));
check('the value appears in ITS row\'s field', (await until(`document.querySelector(${JSON.stringify(ROW_INT + ' .vw-plain')})?.value`, { timeout: 8000 })) === PLANT_INT);
check('… and only there (the API key row stays masked)', (await plainOf(rowKey(accId))) === null);
check('the countdown chip shows (4:5x)', verdictOf(/4:5\d|5:00/.test(await until(`(() => { const t = document.querySelector('.vw-timer'); return t && !t.hidden ? t.textContent : ''; })()`, { timeout: 3000 }) || '')));
check('THE HTML PAYLOAD STAYS TEXT: no element made from it, no handler ran', (await evalJs(`document.querySelectorAll('img[src="x"]').length === 0 && window.__vwXss === undefined`)) === true);
await shot('vw-3-shown.png');

console.log('④ inside the window: no second ask; another sign-in needs its own');
await click(rowKey(accId) + ' .vw-show');
check('a second 「显示」 shows its value without asking', (await until(`document.querySelector(${JSON.stringify(rowKey(accId) + ' .vw-plain')})?.value`, { timeout: 8000 })) === PLANT_KEY && !(await evalJs(`!!document.getElementById('vault-reveal-dialog')`)));
// lane vault-window-v2: KEYED — a search / a filter MOVES row elements; an open value stays in its own element
await evalJs(`document.querySelector(${JSON.stringify(rowKey(accId))}).__vwMark = 7; true`);
await typeInto('.vw-search', 'Window leg key');
check('KEYED: a search moves rows — the open row is the SAME element, its value still there; the other open row leaves the list', !!(await until(`(() => { const r = document.querySelector(${JSON.stringify(rowKey(accId))}); return !!r && r.__vwMark === 7 && r.querySelector('.vw-plain')?.value === ${JSON.stringify(PLANT_KEY)} && !document.querySelector(${JSON.stringify(ROW_INT)}); })()`, { timeout: 5000 })));
await typeInto('.vw-search', '');
check('… cleared: the row that left comes back with ITS value still shown (never redrawn)', (await until(`document.querySelector(${JSON.stringify(ROW_INT + ' .vw-plain')})?.value`, { timeout: 5000 })) === PLANT_INT && (await evalJs(`document.querySelector(${JSON.stringify(rowKey(accId))}).__vwMark`)) === 7);
const tab2 = await api('POST', '/api/vault/reveal', { id: 'integrations:cloud:browserless#apiKey' });
check('the SAME cookie without the page secret (a second tab) ⇒ 403 reveal_needs_password while this page\'s window is open', tab2.status === 403 && gateOf(tab2.json) && tab2.json.code === 'reveal_needs_password', tab2);
const OWN = `http://127.0.0.1:${PORT}`;
const ck2 = await (async () => { const lr = await fetch(`${OWN}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', origin: OWN }, body: JSON.stringify({ password: SIGN_IN }) }); return String(lr.headers.get('set-cookie') || '').split(';')[0]; })();
const node = (p, body) => fetch(`${OWN}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: ck2, 'sec-fetch-site': 'same-origin', origin: OWN }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const other = await node('/api/vault/reveal', { id: 'integrations:cloud:browserless#apiKey' });
check('another sign-in (a second cookie) ⇒ 403 reveal_needs_password', other.status === 403 && gateOf(other.json) && other.json.code === 'reveal_needs_password', other);
const nodeWin = await node('/api/vault/reveal-session', { password: SECOND });
const nodePage = nodeWin.json && nodeWin.json.page;
const nodeRev = await node('/api/vault/reveal', { id: 'integrations:cloud:browserless#apiKey', page: nodePage });
check('… which opens ITS OWN window with its own page secret (and reveals)', gateOf(/^[0-9a-f]{32}$/.test(String(nodePage))) && nodeRev.status === 200 && nodeRev.json.value === PLANT_INT, { s: nodeRev.status });
const hide = await click(ROW_INT + ' .vw-show');
check('「隐藏」 forgets that row\'s value (the field is gone)', gateOf(hide) && (await plainOf(ROW_INT)) === null && (await plainOf(rowKey(accId))) === PLANT_KEY);

console.log('⑤ five minutes later — the hub\'s clock and the page\'s moved on');
srv.kill('SIGUSR2');
await evalJs(`(() => { const real = Date.now; Date.now = () => real() + 6 * 60e3; return true; })()`);
check('every value is masked again (no open field) and the chip is gone', !!(await until(`document.querySelectorAll('.vw-plain').length === 0 && document.querySelector('.vw-timer').hidden`, { timeout: 5000 })));
const exp = await node('/api/vault/reveal', { id: 'integrations:cloud:browserless#apiKey', page: nodePage });
check('the hub answers 403 reveal_needs_password to a page secret that WAS open (the hub\'s own 5 minutes are over too)', exp.status === 403 && gateOf(exp.json) && exp.json.code === 'reveal_needs_password', exp);
const t1 = await pageText();
check('no value left in the page', ![PLANT_INT, PLANT_KEY, RAND].some((v) => t1.includes(v)));
await click(ROW_INT + ' .vw-show');
check('「显示」 asks for the second password again', !!(await until(visible('#vault-reveal-dialog'), { timeout: 5000 })));
await shot('vw-4-expired.png');
await typeInto('#vault-reveal-pw', SECOND); await click('.vault-reveal-go');
check('… and shows the value once it is given', (await until(`document.querySelector(${JSON.stringify(ROW_INT + ' .vw-plain')})?.value`, { timeout: 8000 })) === PLANT_INT);

console.log('⑥ a lock anywhere (int317: since vault-e2e-password-fix-r2 a LOCK act signs every login out too)');
const lk = await api('POST', '/api/vault/lock');
check('the vault is locked (the lock door, outside the window)', lk.status === 200 && lk.json.state === 'locked', lk);
check('the open value vanishes: the lock signed this login out — the page lands on the sign-in', !!(await until(`location.pathname === '/login'`, { timeout: 20000 })));
const tLock = await pageText();
check('… and no value is left in the page', ![PLANT_INT, PLANT_KEY, RAND].some((v) => tLock.includes(v)));
await shot('vw-5-locked.png');
const relogin = await evalJs(`fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${JSON.stringify(SIGN_IN)} }) }).then((r) => r.status)`);
check('signed in again', relogin === 200, relogin);
// lane vault-agent-own: an agent's OWN rows, sealed while the hub is down (the engine over the hub's own data dir — an agent's
// put and `totp add` write exactly these boxes; no test door in the product). The restart boots LOCKED: ⑥a unlocks it.
const AGENT_ROW = '.vw-row[data-id="secrets:agent:conv-chrome-1/deploy-token#secret"]', AGENT_SEED_ROW = '.vw-row[data-id="secrets:totp:agent-shop#seed"]';
{
  await stopServer();
  const VEc = require(path.join(wt, 'src/server/vault-engine.js'));
  const ec = VEc.create({ dataDir: DATA, log: { log() {}, warn() {} }, idleTimer: false, register: false });
  const un = await ec.unlock(SECOND, {});
  const put = ec.agentPut('agent:conv-chrome-1/deploy-token', ['agent', crypto.randomBytes(10).toString('hex')].join('-'), { actor: 'Deploy helper' });
  const seed = ec.secretPut('totp:agent-shop', JSON.stringify({ v: 1, seed: ['JBSW', 'Y3DP', 'EHPK', '3PXP'].join(''), digits: 6, period: 30, algorithm: 'SHA1', issuer: 'Shop', account: 'me', source: 'manual' }), { kind: 'agent-typed', actor: 'Deploy helper', owner: 'conv-chrome-1' });
  ec.close();
  check('⑥c the agent\'s own entries sealed while the hub was down (a put + an agent-added two-step seed)', !!(un && un.ok && put.ok && seed.ok), { un: un && un.ok, put, seed });
  startServer();
  check('⑥c the hub is back', verdictOf(await ready()));
  const again = await evalJs(`fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${JSON.stringify(SIGN_IN)} }) }).then((r) => r.status)`);
  check('⑥c signed in again after the restart', again === 200, again);
}
console.log('⑥a the header while LOCKED (lane vault-one-door): 解锁… is the one door; the vault\'s door event');
await cdp('Page.navigate', { url: URL });
// wait-for-effect, staged (lane vault-unlock-modal-race): a locked vault opens the unlock modal only after the load's
// /api/home pass runs (app._localHome) and the vault-state read it then kicks off answers. Give the modal its OWN bounded
// deadline from the boot pass, so a slow boot (two serial round-trips + the 13 MB bundle under build-server load) is never
// charged against the modal's wait — the base «one 30 s timer from navigate» reds once the serial boot exceeds 30 s.
const bootedLocked = await until(`!!(window.app && app.wm && app._localHome)`, { timeout: 45000 });
check('the load opens the unlock modal (locked)', !!(bootedLocked && (await until(visible('#vault-unlock-dialog'), { timeout: 10000 }))), bootedLocked ? 'the unlock modal did not open within 10 s of the load reading the vault state' : 'the page did not finish its /api/home boot pass within 45 s of the load');
await splashGone();
await click('#vault-unlock-dialog .vault-later');
check('「稍后」 closes it', !!(await until(`!document.getElementById('vault-unlock-dialog')`, { timeout: 3000 })));
await evalJs(`window.dispatchEvent(new CustomEvent('vs-vault-door')); true`);
check('a locked card\'s door (vs-vault-door) opens the UNLOCK modal — not merely the window', !!(await until(visible('#vault-unlock-dialog'), { timeout: 5000 })) && !(await evalJs(`[...app.wm.windows.values()].some((w) => w.type === 'vault')`)));
await click('#vault-unlock-dialog .vault-later');
await until(`!document.getElementById('vault-unlock-dialog')`, { timeout: 3000 });
await evalJs(`app.replayOpenSpec({ action: 'openVault' })`);
check('the header says locked and offers 解锁… + 修改第二密码… (the change works locked too) + the idle row', (await until(`document.querySelector('.vw-head')?.dataset.state === 'locked'`, { timeout: 15000 })) === true && (await headDoors()) === 'vault-do-unlock,vault-do-change' && (verdictOf(await headIdle())), await headDoors());
check('LOCKED (design q-047 §3.5): the list says so with 解锁… and holds no row; the rail counts say «—»; NO 「添加…」 (the bar is away — nothing greyed)', gateOf(/locked/.test(await until(`document.querySelector('.vw-locked-box')?.textContent`, { timeout: 8000 }) || '')) && (await evalJs(`document.querySelectorAll('.vw-row').length`)) === 0 && (gateOf(await evalJs(`!!document.querySelector('.vw-locked-box .vw-unlock')`))) && (gateOf(await evalJs(`[...document.querySelectorAll('.vw-rail .vw-rail-n')].every((n) => n.textContent === '—') && document.querySelectorAll('.vw-rail .vw-rail-item').length >= 10`))) && (await evalJs(`getComputedStyle(document.querySelector('.vw-bar')).display`)) === 'none' && !(await evalJs(visible('.vw-add'))));
await click('.vw-locked-box .vw-unlock');
check('the list\'s 解锁… opens the unlock modal', !!(await until(visible('#vault-unlock-dialog'), { timeout: 5000 })));
await click('#vault-unlock-dialog .vault-later');
await until(`!document.getElementById('vault-unlock-dialog')`, { timeout: 3000 });
await headShot('vw-head-2-locked.png');
await click('.vw-head .vault-do-unlock');
check('解锁… from the header opens the unlock modal', !!(await until(visible('#vault-unlock-dialog'), { timeout: 5000 })));
await typeInto('#vault-unlock-pw', SECOND); await click('.vault-unlock-go');
check('the right password ⇒ unlocked, the rows appear in the window', !!(await until(`!document.getElementById('vault-unlock-dialog') && !!document.querySelector(${JSON.stringify(ROW_INT)})`, { timeout: 20000 })));
check('… and the header follows (立即锁定 + 修改第二密码…)', (await until(`document.querySelector('.vw-head')?.dataset.state === 'unlocked'`, { timeout: 5000 })) === true && (await headDoors()) === 'vault-do-lock,vault-do-change', await headDoors());
await evalJs(`window.dispatchEvent(new CustomEvent('vs-vault-door')); true`);
check('unlocked, the door opens the Vault window (still ONE window, no dialog)', !!(await until(`[...app.wm.windows.values()].filter((w) => w.type === 'vault').length === 1 && !document.getElementById('vault-dialog') && !document.getElementById('vault-unlock-dialog')`, { timeout: 3000 })));
await closeVaultWindow();

console.log('⑥c lane vault-agent-own: an agent\'s own rows say the rule — no switch for its conversation');
{
  await openWindow();
  await until(`!!document.querySelector(${JSON.stringify(AGENT_ROW)})`, { timeout: 15000 });
  const ag = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(AGENT_ROW)}), s = document.querySelector(${JSON.stringify(AGENT_SEED_ROW)}), own = document.querySelector('.vw-row[data-store="mounts"], .vw-row[data-store="app-secrets"]'), head = document.querySelector('.vw-group[data-purpose="agents"]');
    const rule = r?.querySelector('.vw-own-rule'), rb = rule?.getBoundingClientRect();
    return { meta: rule?.textContent || '', ruleSeen: !!(rb && rb.height > 0 && rule.scrollWidth <= rule.clientWidth + 1 && getComputedStyle(rule).whiteSpace !== 'nowrap'), run: !!r?.querySelector('.vw-run'), prov: r?.dataset.prov, chip: r?.querySelector('.vw-chip-prov')?.getAttribute('aria-label') || '', purpose: r?.dataset.purpose,
      seedMeta: s?.querySelector('.vw-own-rule')?.textContent || '', seedProv: s?.dataset.prov, ownerRun: own ? !!own.querySelector('.vw-run') : null, help: head?.querySelector('.vw-group-help')?.textContent || '', railHelp: document.querySelector('.vw-rail-item[data-purpose="agents"]')?.title || '' }; })()`);
  check('⑥c the agent row (a value it PUT): its own line says the rule — «Its own conversation uses it directly · another one only as you share it («Who may use it…»)» (B-bc3b) and who kept it — WHOLE (it wraps; the one-line meta would clip it); NO «Usable by agent runs» switch', gateOf(/Its own conversation uses it directly · another one only as you share it/.test(ag.meta)) && gateOf(/kept by Deploy helper/.test(ag.meta)) && gateOf(ag.ruleSeen) && ag.run === false && ag.purpose === 'agents', ag);
  check('⑥c …its chip says «Stored by an agent · it saw the value» (a PUT — never «never shown»)', ag.prov === 'agent-put' && verdictOf(/Stored by an agent/.test(ag.chip)), [ag.prov, ag.chip]);
  check('⑥c the seed an agent added itself (Two-step codes): «stored by an agent», «… · other conversations need a grant»', ag.seedProv === 'agent-put' && verdictOf(/Its own conversation uses it directly · other conversations need a grant/.test(ag.seedMeta)), [ag.seedProv, ag.seedMeta]);
  check('⑥c «Kept by agents» says its rule under its name (and as the rail item\'s help)', gateOf(/the conversation that kept it uses it without asking you; another conversation only as you share it/.test(ag.help)) && ag.help === ag.railHelp, [ag.help, ag.railHelp]);
  check('⑥c an OWNER\'s row (storage / an app login) keeps its «Usable by agent runs» switch', ag.ownerRun !== false, ag.ownerRun);
  await evalJs(`document.querySelector(${JSON.stringify(AGENT_ROW)})?.scrollIntoView({ block: 'center' }); true`);
  await shot('vw-agent-row.png');
  await closeVaultWindow();
}

console.log('⑥b Manage Agents\' Show key… through the page\'s window');
await cdp('Page.navigate', { url: URL });
await until(`!!(window.app && app.wm)`, { timeout: 30000 });
await splashGone();
await evalJs(`app._showAgentsDialog()`);
const menuSel = `.acct-key-row[data-id="${accId}"] .acct-menu`;
check('Manage Agents lists the API-key account', !!(await until(visible(menuSel), { timeout: 15000 })));
const showKey = async () => { await click(menuSel); await until(`[...document.querySelectorAll('.context-menu-item')].some((e) => /Show key/.test(e.textContent))`, { timeout: 5000 }); return evalJs(`(() => { const e = [...document.querySelectorAll('.context-menu-item')].find((x) => /Show key/.test(x.textContent)); if (!e) return false; e.click(); return true; })()`); };
// lane takeover-surface-census: the ask opens in the click's own task, before any key request (asked after the hub's refusal it
// opened a round trip late — a driven agent browser kept the keys, and the second password went to its page)
await evalJs(`(() => { if (window.__vsKeyGets == null) { window.__vsKeyGets = 0; const f0 = window.fetch; window.fetch = (u, o) => { const p = String(u); if (p.startsWith('/api/accounts/') && p.endsWith('/key')) window.__vsKeyGets++; return f0(u, o); }; } return true; })()`);
check('⋯ ▸ Show key…', verdictOf(await showKey()));
check('a fresh page ⇒ 验证是你 first — in the click\'s own task, before any key request', !!(await until(visible('#vault-reveal-dialog'), { timeout: 8000 })) && (await evalJs('window.__vsKeyGets')) === 0, await evalJs('window.__vsKeyGets'));
check('the 验证是你 text says a second tab asks again', verdictOf(/Another tab or window asks again/.test(await evalJs(`document.querySelector('#vault-reveal-dialog .vault-text')?.textContent || ''`))));
const keyShown = `[...document.querySelectorAll('.dialog-overlay input, .dialog-form input')].some((i) => i.value === ${JSON.stringify(PLANT_KEY)})`; // (lane dialog-yield r2: Show key…'s showInputDialog is a FORM)
check('no key on the page before the password', !(await evalJs(keyShown)));
await typeInto('#vault-reveal-pw', SECOND); await click('.vault-reveal-go');
check('the right second password ⇒ the key in Show key…\'s dialog (ONE key request, inside the window)', !!(await until(keyShown, { timeout: 10000 })) && (await evalJs('window.__vsKeyGets')) === 1, await evalJs('window.__vsKeyGets'));
await shot('vw-8-showkey.png');
await evalJs(`document.querySelectorAll('.dialog-overlay, .dialog-form').forEach((o) => { if ([...o.querySelectorAll('input')].some((i) => i.value)) o.remove(); })`);
check('⋯ ▸ Show key… again', verdictOf(await showKey()));
check('… inside the window: the key at once, nothing asked', !!(await until(keyShown, { timeout: 8000 })) && !(await evalJs(`!!document.getElementById('vault-reveal-dialog')`)));
await evalJs(`document.querySelectorAll('.dialog-overlay, .dialog-form').forEach((o) => o.remove())`);

console.log('⑦ a phone (375×812 — design q-047 §3.6)');
await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
await cdp('Page.navigate', { url: URL });
await until(`!!(window.app && app.wm)`, { timeout: 30000 });
await splashGone();
check('the window opens on a phone with its rows', !!(await openWindow()));
const ph = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(ROW_INT)}).getBoundingClientRect(); const b = document.querySelector(${JSON.stringify(ROW_INT + ' .vw-show')}).getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth, bh: b.height }; })()`);
check(`a row fits the screen (${Math.round(ph.l)}…${Math.round(ph.r)} of ${ph.w}) and 「显示」 is a ≥ 36 px target`, ph.l >= 0 && ph.r <= ph.w + 1 && ph.bh >= 36, ph);
check('「显示」 is reachable (on top)', !!(await until(onTop(ROW_INT + ' .vw-show'), { timeout: 5000 })));
const pf = await evalJs(`(() => { const rail = document.querySelector('.vw-rail'); const items = [...rail.querySelectorAll('.vw-rail-item')]; const tops = new Set(items.map((i) => Math.round(i.getBoundingClientRect().top))); const row = document.querySelector(${JSON.stringify(ROW_INT)}); const g = (s) => row.querySelector(s).getBoundingClientRect(); const main = g('.vw-main'), chips = g('.vw-chips'), act = g('.vw-act'); const rr = rail.getBoundingClientRect(); return { items: items.length, tops: tops.size, overflow: getComputedStyle(rail).overflowX, railW: Math.round(rr.width), w: innerWidth, filters: getComputedStyle(document.querySelector('.vw-filters')).display, filterBtn: document.querySelector('.vw-filter-btn').getBoundingClientRect().height, add: document.querySelector('.vw-add').getBoundingClientRect().height, stacked: chips.top >= main.bottom - 1 && act.top >= chips.bottom - 1 }; })()`);
check('THE PHONE COLUMN: the rail is ONE scrolling chip strip; the filters sit behind 筛选… (≥ 36 px, 添加… too); a row stacks — name → chips → value + doors', pf.items >= 10 && pf.tops === 1 && pf.overflow === 'auto' && pf.railW <= pf.w && pf.filters === 'none' && pf.filterBtn >= 36 && pf.add >= 36 && verdictOf(pf.stacked), pf);
await click('.vw-filter-btn');
check('筛选… opens the filters in a modal (sort · where from · only the ones I can show)', !!(await until(visible('#vault-filter-dialog .vw-fchip[data-prov="system"]'), { timeout: 5000 })) && !!(await evalJs(`!!document.querySelector('#vault-filter-dialog .vw-only-shown') && !!document.querySelector('#vault-filter-dialog select')`)));
await click('#vault-filter-dialog .vw-fchip[data-prov="system"]');
check('… a press applies at once: the list behind it follows (the hub\'s own row only)', !!(await until(`(() => { const rows = [...document.querySelectorAll('.vw-list .vw-row')]; return rows.length === 1 && rows[0].dataset.store === 'automation'; })()`, { timeout: 5000 })));
await click('#vault-filter-dialog .vw-fchip[data-prov="system"]');
await click('#vault-filter-dialog .vw-filter-done');
check('… and back: every row, the modal closed', !!(await until(`document.querySelectorAll('.vw-list .vw-row').length === 4 + 2 && !document.getElementById('vault-filter-dialog')`, { timeout: 5000 })),   // + ⑥c's two agent rows (lane vault-agent-own)
  await evalJs(`JSON.stringify({ rows: document.querySelectorAll('.vw-list .vw-row').length, modal: !!document.getElementById('vault-filter-dialog'), kinds: [...document.querySelectorAll('.vw-list .vw-row')].map((r) => r.dataset.purpose || r.dataset.store || '?') })`));   // a red says what the list holds (主开发 r5543)
await shot('vw-6-phone.png');
await cdp('Emulation.clearDeviceMetricsOverride');

console.log('⑦f a FILE row: «Replace file…» and its «Cancel» pressed as a person presses (lane lg-vault-file, 主开发 r5316)');
/** A PERSON's press through the ONE door (scratch.mjs realClicker, §108): measured scrolled into view, held still, pressed
 *  only where the element under the pointer IS the control — never a script's click(); a miss says why (lastMiss). */
const RC = realClicker({ evalJs, cdp });
const pressAsPerson = async (sel) => { const pressed = await RC(sel); return { pressed, miss: pressed ? null : (RC.lastMiss && RC.lastMiss.why) || 'not pressed' }; };
/** the Replace form in the page, and the taskbar's forms (the window manager's form windows — a sheet has none) */
const replaceState = () => evalJs(`({ form: !!document.getElementById('vault-file-replace'), forms: [...app.wm.windows.values()].filter((w) => w.type === 'form').length })`);
const FILE_TEXT = ['# build server', 'server = build.example.test', 'port = 8443', 'retries = 3', ''].join('\n');
const fput = await api('POST', '/api/vault/files', { label: 'Build server settings', note: 'How the build server is reached', filename: 'build.conf', size: Buffer.byteLength(FILE_TEXT), bytes: Buffer.from(FILE_TEXT).toString('base64') });
const fentry = (fput && fput.json && fput.json.entry) || '';
check('a FILE entry stored through the owner\'s door (POST /api/vault/files)', gateOf(fput) && fput.status === 200 && verdictOf(/^keyfile:[0-9a-f]+$/.test(fentry)), fput);
const FROW = `.vw-row[data-id^="secrets:${fentry}#"]`, FREPLACE = `${FROW} .vw-file-replace`, FCANCEL = '#vault-file-replace .dialog-footer .btn-cancel';   // the FOOTER's Cancel: the picker's «Choose a file…» carries btn-cancel too, and comes first
for (const sz of [{ w: 1280, h: 800 }, { w: 768, h: 1024 }]) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: sz.w, height: sz.h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: URL });
  await until(`!!(window.app && app.wm)`, { timeout: 30000 });
  await splashGone();
  await openWindow();
  const hasRow = !!(await until(visible(FROW), { timeout: 10000 }));
  const p1 = await pressAsPerson(FREPLACE);
  const opened = !!(await until(visible(FCANCEL), { timeout: 8000 }));
  const s0 = await replaceState();
  const named = await evalJs(`document.querySelector(${JSON.stringify(FCANCEL)})?.textContent || ''`);   // the press's own witness: the control IS Cancel
  const p2 = await pressAsPerson(FCANCEL);
  const gone = !!(await until(`!document.getElementById('vault-file-replace') && [...app.wm.windows.values()].every((w) => w.type !== 'form')`, { timeout: 5000 }));
  const s1 = await replaceState();
  check(`${sz.w}×${sz.h}: «Replace file…» pressed as a person opens its form, and its «Cancel» pressed as a person CLOSES it — the form gone, no form left in the taskbar`, gateOf(hasRow) && gateOf(p1.pressed) && gateOf(opened) && gateOf(s0.form) && named === 'Cancel' && gateOf(p2.pressed) && gateOf(gone) && !s1.form && s1.forms === 0, { hasRow, p1, named, p2, s0, s1 });
  if (sz.w === 1280) {
    // RED CONTROL: the same press and the same reading over a Cancel PLANTED to do nothing (its witness: the button's handler is the plant)
    const p3 = await pressAsPerson(FREPLACE);
    const again = !!(await until(visible(FCANCEL), { timeout: 8000 }));
    const planted = await evalJs(`(() => { const b = document.querySelector(${JSON.stringify(FCANCEL)}); if (!b) return false; b.onclick = function plantedNoClose() {}; return b.onclick.name === 'plantedNoClose'; })()`);
    const p4 = await pressAsPerson(FCANCEL);
    await sleep(1500);
    const s2 = await replaceState();
    check('red control: «a Cancel that leaves the form standing» (planted on the button, its handler read back) — the same press and reading see the form and its taskbar entry', gateOf(p3.pressed) && gateOf(again) && gateOf(planted) && gateOf(p4.pressed) && gateOf(s2.form) && s2.forms >= 1, { p3, planted, p4, s2 });
    await evalJs(`for (const w of [...app.wm.windows.values()]) if (w.type === 'form') app.wm.closeWindow(w.id); document.querySelectorAll('.dialog-overlay, .dialog-form').forEach((o) => o.remove()); true`);
  }
}
await cdp('Emulation.clearDeviceMetricsOverride');
const fdrop = await api('DELETE', `/api/vault/files/${fentry.slice('keyfile:'.length)}`);
check('… the file entry removed again (⑧ on read the rows they always had)', gateOf(fdrop) && fdrop.status === 200 && gateOf(fdrop.json) && fdrop.json.ok === true, fdrop);

console.log('⑧ the words in Chinese; the log; the audit');
await evalJs(`localStorage.setItem('vibespace.lang', 'zh')`);
await cdp('Page.navigate', { url: URL });
await until(`!!(window.app && app.wm)`, { timeout: 30000 });
await splashGone();
await openWindow();
check('「显示」', (await evalJs(`document.querySelector(${JSON.stringify(ROW_INT + ' .vw-show')})?.textContent`)) === '显示');
check('the setup-token row says 「长期 OAuth 令牌」', verdictOf(/长期 OAuth 令牌/.test(await evalJs(`document.querySelector(${JSON.stringify(ROW_OAT + ' .vw-meta')})?.textContent || ''`))));
// lane vault-agent-own: the agent row's rule in Chinese (the brief's words), and the group's help sentence
const zhAgent = await evalJs(`({ meta: document.querySelector(${JSON.stringify(AGENT_ROW + ' .vw-own-rule')})?.textContent || '', help: document.querySelector('.vw-group[data-purpose="agents"] .vw-group-help')?.textContent || '' })`);
check('⑥c in Chinese: the agent row says 「本对话可直接使用 · 其他对话只能按你的共享使用」 (B-bc3b) + 「由 Deploy helper 保存」; «agent 存放» says its rule', zhAgent.meta.includes('本对话可直接使用 · 其他对话只能按你的共享使用') && zhAgent.meta.includes('由 Deploy helper 保存') && /存它的那个对话直接使用/.test(zhAgent.help), zhAgent);
check('the rail in Chinese: 全部 · 两步验证 · 登录与账号 · 集成与频道 · 机器与中继 · 存储 · 应用登录 · 通行密钥 · 网站登录 · 自动化 key · 密码与密钥 · 用户名 · agent 存放 (lane vault-paste-request: + 密码与密钥; lane browser-login: + 网站登录; row B-0b6d: + 用户名)', (await evalJs(`[...document.querySelectorAll('.vw-rail .vw-rail-name')].map((e) => e.textContent).join(' · ')`)) === `全部 · 两步验证 · 登录与账号 · 集成与频道 · ${zhSays('Machines & relay')} · 存储 · 应用登录 · 通行密钥 · 网站登录 · ${zhSays('Automation keys')} · 密码与密钥 · 用户名 · ${zhSays('Kept by agents')}`);
check('「显示」 on the automation key carries the owner\'s own sentence as its help; the chips read 「hub 铸造 · 从未显示」 / 「我自己」', (await evalJs(`document.querySelector('.vw-row[data-store="automation"] .vw-show')?.title`)) === zhSays('Show the key\'s value — only to hand it to an outside system; agents inside use it by grant and never need to see it') && (await evalJs(`document.querySelector('.vw-row[data-store="automation"] .vw-chip-prov')?.textContent`)) === zhSays('Minted by the hub · never shown') && (await evalJs(`document.querySelector(${JSON.stringify(rowKey(accId) + ' .vw-chip-prov')})?.textContent`)) === '我自己');
await click(ROW_INT + ' .vw-show');
check('「验证是你」', (await until(`document.querySelector('#vault-reveal-dialog h3')?.textContent`, { timeout: 5000 })) === '验证是你');
await shot('vw-7-zh.png');
const log = fs.readFileSync(path.join(SHOTS, 'server.log'), 'utf8');
const audit = await auditOnce((t) => t.split('\n').filter((l) => l.includes('"event":"vault-reveal"')).length >= 3);
check('no value and no password in the server log or the audit', ![PLANT_INT, PLANT_KEY, RAND, SECOND, 'not the second password'].some((v) => log.includes(v) || audit.includes(v)));
check('the audit holds the reveals (vault-reveal: who / ip / entry)', audit.split('\n').filter((l) => l.includes('"event":"vault-reveal"')).length >= 3 && verdictOf(/"entry":"cloud:browserless"/.test(audit)));

console.log('⑨ 立即锁定 from the header (lane vault-one-door; zh)');
await evalJs(`document.querySelectorAll('.dialog-overlay, .dialog-form').forEach((o) => o.remove()); true`);
check('the header\'s words in Chinese: 「已解锁」, 「锁定并登出」 (a sign-in is on: every browser goes, this one too), 「修改第二密码…」', (await until(`document.querySelector('.vw-head .vw-state')?.textContent === '已解锁'`, { timeout: 5000 })) === true && (await evalJs(`[...document.querySelectorAll('.vw-head .vault-actions button')].map((b) => b.textContent).join('|')`)) === '锁定并登出|修改第二密码…');
await headShot('vw-head-3-unlocked-zh.png');
await click('.vw-head .vault-do-lock');
check('立即锁定 locks the vault — a lock signs every login out: the page lands on the sign-in', !!(await until(`location.pathname === '/login'`, { timeout: 20000 })));
const relogin9 = await evalJs(`fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${JSON.stringify(SIGN_IN)} }) }).then((r) => r.status)`);
// lane vault-locked-loud: 立即锁定 is a LOCK ACT — the hub filed THE urgent For-you item at that moment (nobody refused yet),
// and the load behind the new sign-in asks at once (a NEW lock: an earlier 「稍后」 set aside another one), the ⚙ red
const items9 = ((((await api('GET', '/api/user-todos')).json || {}).todos || {}).open || []).filter((i) => i.sessionKey === 'vault' && i.action && i.action.type === 'vault-unlock');
// r5589 + r5604 (主开发): THE ORDER IS NOT THE LEG'S, AND A LEG SAYS GREEN ONLY FOR WHAT IT SAW. The lock act files THE row in the
// lock's own words; a refusal AFTER it re-files the SAME row in that refusal's words (vault-hooks onBlocked: by design). The lock act's
// own read (the integrations store) is refused INSIDE the act, before its words, and never changes them. A later reader can come first
// on a slow box: the hub's token sync (the accounts store, accounts.js _syncOatFileNow, once, 2 to 3 s after the lock). Then the lock's
// own words are NOT OBSERVABLE in this run (a lock act that filed nothing reads the same by then: its own refusal files the row, the
// token sync's then names both stores), so that half is a named, counted skip naming who came first, and the run closes PARTIAL by it.
// Judged on both roads: ONE row, an action, urgent. The lock act's own refusal alone, or any other words: red.
// The law itself is held in process by scripts/test-vault-loud.mjs («a LOCK ACT files it again AT ONCE», with its red «the base
// files NOTHING at a lock act»).
const LOCK_WORDS9 = 'The vault is locked — agents that need a credential will be refused until you unlock it. Enter the second password to unlock.';
const WAIT_WORDS9 = 'The vault is locked — what waits on it is listed below. Enter the second password to unlock.';   // B-627b (主开发 r6629): the head, then ONE LINE A WAITER
const LOCK_ACT_OWN9 = 'VibeSpace waits to open the integrations store';   // what the lock act itself reads (the probe's placing) — its line (src/vault-blocked.js WAITS store-integrations)
/** → { shape, road, read, first } over the vault's open rows of one read. shape: ONE row, an action, urgent. road: 'seen' (the lock's
 *  own words) · 'unseen' (a later refusal's words: the callers beyond the lock act's own in `first`) · 'red' (anything else) */
const judge9L = (rows) => {
  const r = rows.length === 1 ? rows[0] : null;
  const shape = !!r && r.kind === 'action' && r.urgency === 'urgent';
  if (!shape) return { shape, road: 'red', read: r ? `a ${r.kind} row, ${r.urgency}` : `${rows.length} rows` };
  const key = r.i18n && r.i18n.text && r.i18n.text.key;
  if (key === LOCK_WORDS9) return { shape, road: 'seen', read: 'the lock’s own words' };
  if (key !== WAIT_WORDS9) return { shape, road: 'red', read: `other words: ${String(key).slice(0, 90)}` };
  const lines = Array.isArray(r.i18n.detail) ? r.i18n.detail : [];
  const said = (l) => String((l && l.key) || '').replace(/\{(\w+)\}/g, (m, x) => (l.params && l.params[x] != null ? String(l.params[x]) : m));
  // the waiter lines (src/vault-blocked.js itemWords — one a waiter, a flat word), the lock act's own read taken out, and the «…and N more» line
  const all = lines.map(said), first = lines.filter((l) => l.key !== LOCK_ACT_OWN9 && !/^…and /.test(String(l.key || ''))).map(said);
  return first.length ? { shape, road: 'unseen', read: `a later refusal’s lines: ${all.join(' | ')}`, first: first.join(' | ') } : { shape, road: 'red', read: `the lock act’s own refusal alone: ${all.join(' | ') || '(no one named)'}` };
};
const j9 = judge9L(items9);
const rows9 = items9.map((i) => ({ kind: i.kind, urgency: i.urgency, i18n: i.i18n }));
console.log(`  ⑨L the read: ${j9.read}`);
check('⑨L lane vault-locked-loud: the lock act filed THE urgent For-you item at once — ONE row, an action, urgent (judged on both roads)', relogin9 === 200 && j9.shape === true, { relogin9, read: j9.read, rows: rows9 });
if (j9.road === 'unseen') skip('⑨L the lock’s own words', `not observable in this run: ${j9.first} was refused before the read, so the row reads that refusal’s words (by design); a lock act that filed nothing would read the same by then (the law is held in process by scripts/test-vault-loud.mjs)`);
else check('⑨L … in the lock’s own words: the law seen (a later refusal’s words are a named skip; the lock act’s own refusal alone or any other words: red)', j9.road === 'seen', { read: j9.read, rows: rows9 });
// the judge's three roads, each fed the row it names: the slow box's reading (the probe's words, 20 s after the sign-in) is the
// not-observable road, never a pass; the row a lock act that filed nothing leaves at once is refused; the lock's own words are the law seen
const row9 = (key, lines) => [{ kind: 'action', urgency: 'urgent', i18n: { text: { key }, detail: lines || [] } }];   // B-627b: the head, then ONE LINE A WAITER
const late9 = judge9L(row9(WAIT_WORDS9, [{ key: 'VibeSpace waits to open the integrations store' }, { key: 'VibeSpace waits to open the accounts store' }]));
check('⑨L … the judge sends the slow box’s reading to the not-observable road, naming who came first (the accounts store), never to a pass', late9.road === 'unseen' && late9.first === 'VibeSpace waits to open the accounts store', late9);
const seen9 = judge9L(row9(LOCK_WORDS9));
check('⑨L … the judge takes the lock’s own words as the law seen', seen9.road === 'seen' && seen9.shape === true, seen9);
const ctl9 = judge9L(row9(WAIT_WORDS9, 'VibeSpace (the integrations store)'));
check('red control: «a lock act that filed nothing» — the row of the lock act’s own refusal alone (the integrations store) — is refused by the same judge', ctl9.road === 'red' && verdictOf(ctl9.read.startsWith('the lock act')), ctl9);
await cdp('Page.navigate', { url: URL });
// wait-for-effect, staged (lane vault-unlock-modal-race): the same shape as ⑥a — the on-load unlock modal is gated behind
// the serial /api/home → /api/vault/state boot, so wait for the /api/home pass (app._localHome), then the modal's OWN 10 s.
const bootedRelock = await until(`!!(window.app && app.wm && app._localHome)`, { timeout: 45000 });
check('⑨L the load after the lock asks at once — the unlock dialog (a new lock is a new ask)', !!(bootedRelock && (await until(visible('#vault-unlock-dialog'), { timeout: 10000 }))), bootedRelock ? 'the unlock modal did not open within 10 s of the load reading the vault state' : 'the page did not finish its /api/home boot pass within 45 s of the load');
check('⑨L … the ⚙ wears the red mark (its title in Chinese: 「保险库已锁定——点击解锁（「待你处理」里写明了在等它的事）」 — the chip\'s full words since int332) and the tray badge is urgent', !!(await until(`(() => { const b = document.getElementById('btn-global-settings'); const t = document.getElementById('taskbar-user-todos'); return !!b.querySelector('.vault-gear-mark') && b.classList.contains('vault-locked') && b.title === ${JSON.stringify(zhSays('Vault locked — click to unlock (For you names what is waiting on it)'))} && t && t.dataset.urgency === 'urgent' && !!t.querySelector('.ut-seg-urgent'); })()`, { timeout: 8000 })), await evalJs(`({ title: document.getElementById('btn-global-settings').title, urgency: document.getElementById('taskbar-user-todos')?.dataset.urgency })`));
await splashGone();
await evalJs(`document.querySelectorAll('.dialog-overlay, .dialog-form').forEach((o) => o.remove()); app.replayOpenSpec({ action: 'openVault' }); true`);
check('signed in again: the hub says locked; the window lists nothing and says so (「解锁…」 in its header)', relogin9 === 200 && (await api('GET', '/api/vault/state')).json?.state === 'locked' && (await until(`document.querySelector('.vw-head')?.dataset.state === 'locked'`, { timeout: 15000 })) === true && (await evalJs(`document.querySelectorAll('.vw-row').length`)) === 0 && (await evalJs(`document.querySelector('.vw-head .vault-do-unlock')?.textContent`)) === '解锁…');
await headShot('vw-head-4-locked-zh.png');

console.log('⑩ SAY THE WAIT (lane vault-slow-load — inc-mvk5jyv3; zh): from the press to the answer, never a blank second');
{
  // (globalThis.URL below: the suite's own `URL` is the hub's address)
  const hold = (...pats) => { autoGo = false; return cdp('Fetch.enable', { patterns: pats.map((u) => ({ urlPattern: u, requestStage: 'Request' })) }); };
  const heldOf = async (pathname, ms = 15000) => { const t0 = Date.now(); for (;;) { const i = paused.findIndex((p) => { const u = new globalThis.URL(p.request.url).pathname; return pathname instanceof RegExp ? pathname.test(u) : u === pathname; }); if (i >= 0) return paused.splice(i, 1)[0]; if (Date.now() - t0 > ms) return null; await sleep(50); } };
  const release = (p) => (p ? cdp('Fetch.continueRequest', { requestId: p.requestId }) : null);
  const unhold = async () => { autoGo = true; for (const p of paused.splice(0)) await release(p); await cdp('Fetch.disable'); autoGo = false; };
  const waitOf = (scope) => evalJs(`(() => { const w = document.querySelector(${JSON.stringify(scope + ' .vault-wait')}); return w ? { text: w.textContent, spin: !!w.querySelector('.vault-spin'), role: w.getAttribute('role'), shown: w.getBoundingClientRect().height > 0 } : null; })()`);
  // 解锁 (the vault is locked since ⑨): its button and the dialog say the step while the answer is out
  await hold('*/api/vault/unlock');
  await click('.vw-head .vault-do-unlock');
  await until(visible('#vault-unlock-dialog'), { timeout: 5000 });
  await typeInto('#vault-unlock-pw', SECOND); await click('.vault-unlock-go');
  const heldUnlock = await heldOf('/api/vault/unlock');
  await sleep(400);
  const wU = await waitOf('#vault-unlock-dialog');
  const goU = await evalJs(`(() => { const b = document.querySelector('.vault-unlock-go'); return b ? { text: b.textContent, disabled: b.disabled } : null; })()`);
  check('⑩ 解锁 held: the button is disabled and says 「正在解锁…」', !!heldUnlock && gateOf(goU) && goU.disabled === true && goU.text === '正在解锁…', { held: !!heldUnlock, goU });
  check('⑩ … and the dialog says the step: a spinner + 「正在核对第二密码…」 (role=status) — not a blank second', !!wU && gateOf(wU.shown) && gateOf(wU.spin) && wU.role === 'status' && wU.text === '正在核对第二密码…', wU);
  await release(heldUnlock);
  check('⑩ the answer ⇒ unlocked, the dialog closes (the line goes with it)', !!(await until(`!document.getElementById('vault-unlock-dialog') && document.querySelector('.vw-head')?.dataset.state === 'unlocked'`, { timeout: 20000 })));
  await unhold();
  await closeVaultWindow();
  await sleep(300);
  // the window's OPEN: the list held 700 ms
  await hold('*/api/vault/contents/read');
  const t0 = await evalJs(`(() => { const t = performance.now(); app.replayOpenSpec({ action: 'openVault' }); return t; })()`);   // its reads start inside the call
  const heldList = await heldOf('/api/vault/contents/read');
  await sleep(700);
  const wL = await waitOf('.vw-list');
  const early = await evalJs(`performance.getEntriesByType('resource').filter((e) => e.startTime >= ${t0}).map((e) => new URL(e.name).pathname)`);
  check('⑩ the open, the list held: it SAYS 「正在读取保险库…」 with a spinner (the owner\'s blank list on a busy hub)', !!heldList && !!wL && gateOf(wL.shown) && gateOf(wL.spin) && wL.text === '正在读取保险库…', wL);
  check('⑩ … the keys\' grants were asked WHILE the list is out (one round trip, not two)', verdictOf(early.includes('/api/automation/keys/read')), early);
  await release(heldList);
  check('⑩ the answer ⇒ the rows, and the wait line is gone', !!(await until(`!!document.querySelector(${JSON.stringify(ROW_INT)}) && !document.querySelector('.vw-list .vault-wait')`, { timeout: 15000 })));
  await unhold();
  await sleep(600);
  const opened = await evalJs(`performance.getEntriesByType('resource').filter((e) => e.startTime >= ${t0}).map((e) => new URL(e.name).pathname + new URL(e.name).search)`);
  check('⑩ the window loads what it shows: the open never asks the chat accounts (/api/channels)', gateOf(opened.includes('/api/vault/contents/read')) && !opened.some((u) => u.startsWith('/api/channels')), opened);
  const ring = await evalJs(`typeof window.__vsFetchTimings === 'function' ? window.__vsFetchTimings() : null`);
  const listT = Array.isArray(ring) ? ring.filter((r) => r.route === '/api/vault/contents').pop() : null;
  check('⑩ the page\'s request ring (what an incident snapshot carries) has the held list\'s real wait — route + ms, no query', !!listT && listT.ms >= 600 && Object.keys(listT).join() === 'at,route,ms' && ring.length <= 20 && verdictOf(ring.every((r) => !/[?#]/.test(r.route))), { listT, n: ring && ring.length });
  // 验证是你 and 显示全部
  const showWord = await evalJs(`document.querySelector('.vw-show-all')?.textContent || ''`);
  await hold('*/api/vault/reveal-session', '*/api/vault/reveal');
  await click('.vw-show-all');
  await until(visible('#vault-reveal-dialog'), { timeout: 5000 });
  await typeInto('#vault-reveal-pw', SECOND); await click('.vault-reveal-go');
  const heldRs = await heldOf('/api/vault/reveal-session');
  await sleep(300);
  const wR = await waitOf('#vault-reveal-dialog');
  const goR = await evalJs(`(() => { const b = document.querySelector('.vault-reveal-go'); return b ? { text: b.textContent, disabled: b.disabled } : null; })()`);
  check('⑩ 验证是你 held: 「正在验证…」 on the disabled button, 「正在核对第二密码…」 in the dialog', !!heldRs && gateOf(goR) && gateOf(goR.disabled) && goR.text === '正在验证…' && !!wR && gateOf(wR.spin) && wR.text === '正在核对第二密码…', { goR, wR });
  await release(heldRs);
  const heldRv = await heldOf('/api/vault/reveal');
  await sleep(200);
  const prog = await evalJs(`document.querySelector('.vw-show-all')?.textContent || ''`);
  check('⑩ 显示全部 counts its reveals: 「正在显示 1 / N…」 while the first is out', !!heldRv && verdictOf(/^正在显示 1 \/ \d+…$/.test(prog)), prog);
  await release(heldRv);
  await unhold();
  check('⑩ … and says its own word again (「全部显示」) once every value is in', showWord === '全部显示' && !!(await until(`document.querySelector('.vw-show-all')?.textContent === ${JSON.stringify(showWord)} && document.querySelectorAll('.vw-row.vw-open').length >= 3`, { timeout: 20000 })), { showWord, now: await evalJs(`document.querySelector('.vw-show-all')?.textContent`) });
  // 审计… of the automation key
  await hold('*/api/automation/keys/*/audit*');
  await evalJs(`(() => { const b = document.querySelector('.vw-row[data-store="automation"] .vw-ak-audit'); if (b) b.click(); return !!b; })()`);
  const heldAu = await heldOf(/^\/api\/automation\/keys\/[^/]+\/audit\/read$/);
  await sleep(300);
  const wA = await waitOf('#vault-ak-audit');
  check('⑩ 审计… held: the dialog says 「正在读取审计记录…」 with a spinner', !!heldAu && !!wA && gateOf(wA.spin) && wA.text === '正在读取审计记录…', { held: !!heldAu, wA });
  await release(heldAu);
  check('⑩ … the answer replaces it (the lines, or «none yet»)', !!(await until(`!document.querySelector('#vault-ak-audit .vault-wait') && !!document.querySelector('#vault-ak-audit .vw-ak-audit-line, #vault-ak-audit .vw-empty')`, { timeout: 10000 })));
  await unhold();
  await shot('vw-10-waits-zh.png');
}

// row B-0b6d — 主开发 r7400 / r7403: THE PICTURES of the user-name kind by this suite's OWN shots (the kit's --shots hands
// VS_UI_SHOTS_DIR): the 添加… door, the row SHOWING the name with its press, the turn BOTH ways — English and Chinese, a desktop
// and a phone. Read LAST (no leg above counts these rows); the hub and the page as they are — nothing planted.
if (process.env.VS_UI_SHOTS_DIR) {
  console.log('⑪ PICTURES (row B-0b6d) — the add door, the row and its press, the turn both ways: en + zh, desktop + phone');
  const pic = async (name) => { await sleep(400); await shot(name); return fs.existsSync(path.join(SHOTS, name)); };
  const W = { en: { door: 'User name…', other: 'Other key or password…', toName: 'It is a user name', toSecret: 'It is a secret', make: 'Make it a user name' }, zh: { door: '用户名…', other: '其他密钥或密码…', toName: '这是用户名', toSecret: '这是机密', make: '设为用户名' } };
  const toastsGone = () => until(`!document.querySelector('.global-toast')`, { timeout: 15000 });   // r7504 (3): a phone's picture waits for the stacked toasts to go
  const rowOf = (label) => `[...document.querySelectorAll('.vw-list .vw-row')].find((x) => x.textContent.includes(${JSON.stringify(label)}))`;
  const rowFacts = (label) => evalJs(`(() => { const r = ${rowOf(label)}; if (!r) return null; r.scrollIntoView({ block: 'center' }); const t = r.querySelector('.vw-kind-turn'); return { purpose: r.dataset.purpose, shown: r.querySelector('.vw-shown')?.textContent || null, masked: !!r.querySelector('.vw-mask:not([hidden])'), turn: t ? t.textContent : null }; })()`);
  const pressTurn = (label) => evalJs(`(() => { const r = ${rowOf(label)}; const t = r && r.querySelector('.vw-kind-turn'); if (!t) return false; t.click(); return true; })()`);
  const addVia = async (door, { label, kind, value }) => {
    await click('.vw-add');
    await until(`[...document.querySelectorAll('.context-menu .context-menu-item')].length >= 5`, { timeout: 3000 });
    const opened = await evalJs(`(() => { const m = [...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => e.textContent === ${JSON.stringify(door)}); if (m) m.click(); return !!m; })()`);
    if (!opened || !(await until(visible('.vault-secret-add-dialog'), { timeout: 5000 }))) return false;
    await typeInto('.vault-secret-add-dialog .vault-secret-name', label);
    if (kind) await evalJs(`(() => { const k = document.querySelector('.vault-secret-add-dialog .vault-secret-kind'); k.value = ${JSON.stringify(kind)}; k.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await typeInto('.vault-secret-add-dialog .vault-secret-input', value);
    return true;
  };
  for (const [lang, view] of [['en', 'desktop'], ['zh', 'desktop'], ['en', 'phone'], ['zh', 'phone']]) {
    const tag = `${lang}-${view}`, w = W[lang], phone = view === 'phone';
    await closeVaultWindow();
    if (view === 'phone') await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true }); else await cdp('Emulation.clearDeviceMetricsOverride');
    await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
    await cdp('Page.navigate', { url: URL }); await until(`!!(window.app && app.wm)`, { timeout: 30000 }); await splashGone();
    check(`⑪ ${tag}: the window opens`, !!(await openWindow()));
    // (1) THE ADD DOOR — 添加… lists «User name…»; its dialog's field SHOWS what is typed and says so
    await click('.vw-add');
    const menu = await until(`(() => { const m = [...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => e.textContent); return m.length >= 5 ? m : null; })()`, { timeout: 3000 });
    check(`⑪ ${tag}: 添加… lists «${w.door}» after «${w.other}»`, !!menu && menu.indexOf(w.door) === menu.indexOf(w.other) + 1, menu);
    check(`⑪ ${tag}: picture — the add menu`, await pic(`b0b6d-1-add-menu-${tag}.png`));
    await evalJs(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true`); await sleep(200);
    const NAME = `Deploy account (${tag})`;
    const added = await addVia(w.door, { label: NAME, value: 'admin' });
    const dlg = await evalJs(`(() => { const d = document.querySelector('.vault-secret-add-dialog'); if (!d) return null; const v = d.querySelector('.vault-secret-input'); const k = d.querySelector('.vault-secret-kind'); const n = d.querySelector('.vault-secret-shown-note'); return { type: v.type, value: v.value, kind: k.value, note: !!n && !n.hidden }; })()`);
    check(`⑪ ${tag}: «${w.door}» opens the dialog with the kind chosen and the value SHOWN as typed, saying so`, added && !!dlg && dlg.type === 'text' && dlg.value === 'admin' && dlg.kind === 'user-name' && dlg.note, dlg);
    check(`⑪ ${tag}: picture — the add dialog`, await pic(`b0b6d-2-add-dialog-${tag}.png`));
    await click('.vault-secret-add-dialog .btn-create');
    check(`⑪ ${tag}: Save to vault ⇒ the dialog closes`, !!(await until(`!document.querySelector('.vault-secret-add-dialog')`, { timeout: 8000 })));
    // (2) THE ROW SHOWING THE NAME, WITH ITS PRESS — on its own rail line
    await click('.vw-rail .vw-rail-item[data-purpose="user-names"]');
    const r1 = await until(`(() => { const r = ${rowOf(NAME)}; return r && r.querySelector('.vw-shown') ? true : null; })()`, { timeout: 8000 }) ? await rowFacts(NAME) : null;
    check(`⑪ ${tag}: its row under «User names» SHOWS «admin» (no mask, no Show) and carries «${w.toSecret}»`, !!r1 && r1.purpose === 'user-names' && r1.shown === 'admin' && !r1.masked && r1.turn === w.toSecret, r1);
    if (phone) await toastsGone();
    check(`⑪ ${tag}: picture — the row showing the name`, await pic(`b0b6d-3-row-${tag}.png`));
    // (3) THE TURN, BOTH WAYS — a password «Screen share login» turned to a user name (验证是你 asked when this page's window is closed), then back
    await click('.vw-rail .vw-rail-item[data-purpose="all"]');
    const LOGIN = `Screen share login (${tag})`;
    const added2 = await addVia(w.other, { label: LOGIN, kind: 'password', value: 'deployer-ops' });
    await click('.vault-secret-add-dialog .btn-create');
    await until(`!document.querySelector('.vault-secret-add-dialog')`, { timeout: 8000 });
    const p0 = await until(`(() => { const r = ${rowOf(LOGIN)}; return r ? true : null; })()`, { timeout: 8000 }) ? await rowFacts(LOGIN) : null;
    check(`⑪ ${tag}: a password's row is masked and carries «${w.toName}»`, added2 && !!p0 && p0.purpose === 'keys' && p0.shown === null && p0.turn === w.toName, p0);
    if (phone) await toastsGone();
    check(`⑪ ${tag}: picture — before the turn`, await pic(`b0b6d-4-turn-before-${tag}.png`));
    await pressTurn(LOGIN);
    // r7504 (1): the turn toward a user name SAYS ITSELF before it lands — its own dialog, asked at every such turn
    const dlg5 = await until(`(() => { const d = document.querySelector('#vault-kind-turn'); if (!d || d.getBoundingClientRect().height === 0) return null; return { says: d.querySelector('.vault-kind-turn-says')?.textContent || '', go: d.querySelector('.vault-kind-turn-go')?.textContent || '', pw: !!d.querySelector('#vault-kind-turn-pw') }; })()`, { timeout: 8000 });
    check(`⑪ ${tag}: «${w.toName}» opens the turn's OWN dialog — it names «${LOGIN}», says what the turn does, asks the second password; its Confirm says «${w.make}»`, !!dlg5 && dlg5.says.includes(LOGIN) && dlg5.pw && dlg5.go === w.make && (lang !== 'en' || /never hidden from an agent’s text/.test(dlg5.says)), dlg5);
    if (phone) await toastsGone();
    check(`⑪ ${tag}: picture — the turn says itself before it lands`, await pic(`b0b6d-5-turn-asks-${tag}.png`));
    // 主开发 r7634 (2): the window the turn's own press opens at the hub ENDS once the turn has landed — judged by its difference: its
    // end HELD (Fetch, request stage), the page secret it names is OPEN at the hub; released, the same secret is CLOSED
    autoGo = false; await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/vault/reveal-end', requestStage: 'Request' }] });
    await typeInto('#vault-kind-turn-pw', SECOND); await click('.vault-kind-turn-go');
    let endHeld = null;
    for (const t0 = Date.now(); !endHeld && Date.now() - t0 < 15000;) { const i = paused.findIndex((p) => new globalThis.URL(p.request.url).pathname === '/api/vault/reveal-end'); if (i >= 0) endHeld = paused.splice(i, 1)[0]; else await sleep(100); }
    const endPage = (() => { try { return String(JSON.parse((endHeld && endHeld.request.postData) || '{}').page || ''); } catch { return ''; } })();
    // the header carries the page secret AS THE PAGE SENDS IT (src/lib/vault-reveal.js revealHeaders) — one string literal, never a
    // JSON-quoted one (the first form's «"…"» named no page, so the hub answered «closed» for a window that stood open: row 09c2aaf92's red)
    const winOf = (pg) => evalJs(`fetch('/api/vault/contents', { headers: { 'X-Vault-Page': ${JSON.stringify(pg)} } }).then((r) => r.json()).then((j) => (j && j.reveal) || null).catch(() => null)`);
    const winHeld = endPage ? await winOf(endPage) : null;
    if (endHeld) await cdp('Fetch.continueRequest', { requestId: endHeld.requestId });
    for (const p of paused.splice(0)) await cdp('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {});
    await cdp('Fetch.disable');
    let winAfter = null;
    for (const t0 = Date.now(); endPage && Date.now() - t0 < 8000;) { winAfter = await winOf(endPage); if (winAfter && winAfter.open === false) break; await sleep(150); }
    check(`⑪ ${tag}: the window the turn's press opened at the hub ENDS once the turn has landed — its page secret OPEN while its end was held, CLOSED after (r7634 (2))`, !!endPage && !!winHeld && winHeld.open === true && !!winAfter && winAfter.open === false, { held: !!endHeld, winHeld, winAfter });
    const p1 = await until(`(() => { const r = ${rowOf(LOGIN)}; return r && r.dataset.purpose === 'user-names' && r.querySelector('.vw-shown') ? true : null; })()`, { timeout: 10000 }) ? await rowFacts(LOGIN) : null;
    check(`⑪ ${tag}: «${w.toName}» ⇒ the same entry now SHOWS «deployer-ops» under «User names», with «${w.toSecret}»`, !!p1 && p1.shown === 'deployer-ops' && p1.turn === w.toSecret, p1);
    if (phone) await toastsGone();
    check(`⑪ ${tag}: picture — turned to a user name${phone ? '' : ' (its toast)'}`, await pic(`b0b6d-6-turned-to-name-${tag}.png`));
    await pressTurn(LOGIN);
    const p2 = await until(`(() => { const r = ${rowOf(LOGIN)}; return r && r.dataset.purpose === 'keys' ? true : null; })()`, { timeout: 10000 }) ? await rowFacts(LOGIN) : null;
    check(`⑪ ${tag}: «${w.toSecret}» (a click, no password) ⇒ masked again among the keys, with «${w.toName}»`, !!p2 && p2.shown === null && p2.turn === w.toName, p2);
    if (phone) await toastsGone();
    check(`⑪ ${tag}: picture — turned back${phone ? '' : ' (its toast)'}`, await pic(`b0b6d-7-turned-back-${tag}.png`));
  }
  await cdp('Emulation.clearDeviceMetricsOverride');
}

await stopServer();
if (SKIPPED.length && !failed) { console.log(`\nPARTIAL (${passed} passed; ${SKIPPED.length} named skip(s), each said above: ${SKIPPED.join('; ')})`); process.exit(0); }
console.log(failed ? `\nFAILED (${passed} passed, ${failed} failed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
