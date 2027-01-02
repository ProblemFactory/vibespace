#!/usr/bin/env node
// VIBESPACE'S OWN AUTOMATION KEYS ON A REAL HUB (heavy: a worktree hub, a stub claude behind the real chat wrapper, headless
// Chrome — design q-046 L1, lane automation-keys-core). The whole chain, end to end:
//   ① the vault set up from the page · ② a LIVE conversation through the real spawn (its own vsst_ in the stub's env)
//   ③ the Vault window's «自动化 key»: 铸造… (a name + 给对话改名) ⇒ the row: its name, its verb, 「显示」's help says why (lane vault-window-v2: never a line beside it),
//      no grant yet — and no value anywhere in the page
//   ④ THE FIRST USE: the conversation runs the REAL `vibespace-api call conversations.rename` with no grant ⇒ ONE urgent card
//      in For you; the person presses 「一直（授权给这个会话）」 in the tray ⇒ the waiting call renames the conversation (the
//      session list's broadcast says so) and the CLI prints ok
//   ⑤ THE AUDIT: exactly two lines for that conversation (the grant, the rename — asked: always), names only; `vibespace-api
//      audit` prints them
//   ⑥ 授权给… (the picker, multi-select): unchecked ⇒ the grant goes; checked ⇒ it is back
//   ⑦ 显示 ⇒ 验证是你 ⇒ the value (vsak_…) in ITS row only, nothing said beside it as a state; the vault's audit has the reveal
//   ⑧ THE LOCK ⇒ the door answers 423 vault_locked and the CLI exits 3 saying so; the unlock ⇒ it works again
//   ⑨ 撤销 ⇒ the row goes, the CLI's `keys` says nothing is granted · ⑩ the words in Japanese (自動化キー / 発行…)
//   ⑨b THE LIMITS (lane automation-open-limits — the q-048 verify's M2): 铸造… with 开一个对话 ticked shows the limits (absent
//      until then): a folder picked in the hub's file tree (type a path, open a subfolder, ↑, 加入这个文件夹), the CLI's own
//      login, 全部放行，不问 beside 照程序自己的设置 ⇒ the row's limits line and the hub's record; 编辑… edits them (another folder, 终端);
//      a key minted before limits reads as folderless 「未设边界」 (refuses every open) and its first 编辑… sets them; the CLI's open outside ⇒ refused naming the
//   ⑨b2 WHAT ANSWERS IN THE PERSON'S PLACE (row B-36ef, lane bl-tests-chrome): a rule over every command and a hook in the key's folder: the row, its page, the answer of a start, the card in the chat it opens
//      — q-049 M2 (lane automation-open-permission-resolve): the picker's `default` row says 「照程序自己的设置（现在是：X）」 — 铸造… resolved for the
//      hub's own folder (那里没设过，所以是：每次都问), 编辑… for the key's first folder (its project settings say acceptEdits ⇒ 跑命令前问，改文件不问, the file as its title)
//      limits; 审计… lists that refused open with its code
//   THE GRANT'S REACH (lane key-instance-scope — the owner 2026-10-20 「key 应该可以被授权在整个 vibe space 上工作」): ④ the card offers
//      作用范围 beside its answers — 只有它开的会话 (checked) · 整个 VibeSpace (red, its title says it reaches your own conversations
//      too; no Task Group row for a conversation in none); ⑥ the key row's 授权给 chip carries the reach as a chip — a click opens
//      the reach dialog, 整个 VibeSpace + 保存 ⇒ the chip is red with its title and the hub's grant row says instance; a grant the
//      picker adds reads 只有它开的会话; ⑩ the chip's Japanese word; lane key-grant-everyone: after a RELOAD the chip still reads
//      整个 VibeSpace and the grants store holds its reach row (a PIN — 91bf7e18 passes it)
//   ⑫ ALL AGENTS (lane key-grant-everyone — the owner 2026-10-26: 「Vault 里的自动化 key 没有办法保存给整个 vibespace 这个权限」):
//      READING B as the owner met it — 授权给… with 整个 VibeSpace picked and NOBODY added said 已保存 and wrote nothing (RED on
//      91bf7e18) ⇒ refused by name, the dialog kept; READING A — the picker's FIRST row 「所有 agent」 (RED on 91bf7e18: none),
//      its «除了» leaves the live conversation out ⇒ 保存 ⇒ the hub's grant everyone:* + the store's use row; a RELOAD ⇒ the
//      fold's first row 「所有 agent」 «除了：1 个已排除», 审计… «→ 所有 agent»; the left-out conversation refused BY NAME at
//      once (no card); a SECOND conversation started after the save uses the key with no card (the real CLI), `keys` says
//      «via all agents (everyone:*)»; R3 — the two in different Task Groups: 只有它开的会话 ⇒ the stranger may not rename the
//      live one; the reach dialog's 整个 VibeSpace + 保存 + a RELOAD ⇒ the red chip, the store's reach row, and it may.
//      r2: the reach rows alone with a grant kept ⇒ still refused; a «除了» edit / a removal with the reach rows changed go
//      through (the toast: the reach was not used); an add rides the reach (instance, a plain 已保存).
//      Every press through the real-click door; AK_FONT=dejavu runs Chrome under the hosted runner's fontconfig and
//      VS_CPU_THROTTLE=4 throttles this leg's page 4× (the lane's robustness runs before the pin)
//   UNSAVED (lane dialog-unsaved-guard, B-bc31): 编辑… with a verb taken away asks on ✕ / Esc (继续编辑 / 放弃 / 保存) — 放弃 writes
//      nothing, 保存 writes the dialog's own Save; a clean 编辑… closes at once
//   ⑥b 编辑… (lane key-folder-picker-all — the owner 2026-10-21): the key's row edits its VERBS — the mint's checkboxes, one a verb of the closed table (+ conversations.pin, + conversations.list, + conversations.resume, + piece 7's jobs.wakeGrant, + conversations.propose, + browsers.stop), its own
//      ticked; 把 agent 的反馈标为已处理 + 读 agent 未处理的反馈 added ⇒ the row says them, the REAL `vibespace-api call feedback.list`
//      runs at once on the existing grant (no card: its audit line was never asked); taken away ⇒ the next call refused by
//      name (verb_not_in_scope) · ⑨c 「所有路径」: 铸造… offers it above the browser (red, its title says your home is in it) ⇒
//      the record holds exactly ['/'], the row says 「文件夹: 所有路径」, the first-use card says 所有路径; 编辑… round-trips it
//      (一个文件夹 及子文件夹 ⇔ 所有路径); a folder chip and the row say 及子文件夹; the browser's first listing HELD (CDP Fetch):
//      a folder typed meanwhile keeps the typed words when it comes, 加入 adds that folder (B-1217 (5))
//   ⑪ MANY GRANTS (lane vault-key-row-compact — the owner 2026-10-21 05:4xZ: 「授权很多的时候，这个界面需要优化一下」): a key holding every
//      verb and unrestricted limits, granted to 2 then 12 (8 Task Groups, the live conversation, 3 ended conversations) — the row
//      does not grow (measured desk / phone, 2 vs 12), folded ≤ 120 px, never names the permission modes (任何, the names in the title),
//      the head counts (「12 个动作」 · 「授权给 12 个」; two lines in the 980-px window, ONE maximized), the limits in ONE line; the list
//      opens in place (groups › running › ended, dim 已结束, a kept name), scrolls inside the row (≤ 400 px opened), a filter past
//      eight, 清理已结束的授权 takes EXACTLY the 3 (one audit line), stays open; the verbs popover by family + 编辑…; the 需要你 band's
//      head «<who> 用 key「Fleet」做「归档一个对话」被拒» over its cause (the count under ONE fold) and the tray's same head; phones 390×844
//      and 375×812 (and 375×812 again in DejaVu Sans, the Actions runner's wide default sans): the head in two lines, or three when the
//      font is wide (a font fact, lane ci-335-reds), the folded row ≤ 200 px, every door ≥ 36 px on screen, nothing off the side,
//      the list scrolls inside the row. RED CONTROL: this leg on the base
//      tree (the lane's base.sh) — 818 px, the modes named, every grant drawn
// Run: node scripts/test-automation-keys-chrome.mjs   (AK_SHOTS=<dir> keeps the 1280×800 screenshots; SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, realClicker, runnerFontEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): the starts' own temp folder
import { zhSays, zhLike, zhClause } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 third slice (主开发 r11039, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-automation-keys-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TABLE_N = require(path.join(repo, 'src/automation-keys.js')).SCOPES.length;   // B-2083 unit A: the closed table's size, read off the table (15 with conversations.pin) — never typed again
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const BASE = `http://127.0.0.1:${PORT}`;
const root = mintRoot('ak-chrome-wt'), wt = path.join(root, 't'), stubDir = path.join(root, 'stub'), fakeHome = path.join(root, 'home'), CWD = path.join(root, 'cwd');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
// lane key-grant-everyone: AK_FONT=dejavu ⇒ Chrome under the hosted runner's fontconfig (scratch.mjs runnerFontEnv)
const fontDir = process.env.AK_FONT === 'dejavu' ? scratch('ak-chrome-font') : null;
const SHOTS = process.env.AK_SHOTS ? path.resolve(process.env.AK_SHOTS) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-automation-keys-chrome') : '';   // (the kit's --shots too)
for (const d of [stubDir, fakeHome, CWD, ...(SHOTS ? [SHOTS] : [])]) fs.mkdirSync(d, { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 800) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SECOND = 'automation leg second password';
const LIVE_SID = crypto.randomUUID();

// ── a throwaway hub: the committed tree + this tree's src / public / data/bin (the CLI ships there) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
execSync(`rm -rf ${wt}/data/bin && mkdir -p ${wt}/data && cp -r ${repo}/data/bin ${wt}/data/bin`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const stubPath = path.join(stubDir, 'claude');
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
fs.writeFileSync(${JSON.stringify(stubDir)} + '/env-' + process.pid + '.json', JSON.stringify(process.env));
const SID = (() => { try { return fs.readFileSync(${JSON.stringify(stubDir)} + '/next-sid', 'utf8').trim() || ${JSON.stringify(LIVE_SID)}; } catch { return ${JSON.stringify(LIVE_SID)}; } })();   // ⑫: a SECOND conversation's own id
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: ${JSON.stringify(CWD)}, tools: [], permissionMode: 'default', claude_code_version: '2.1.274' }) + '\\n');
process.stdin.on('data', () => {});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ ...process.env, ...(fontDir ? (fs.mkdirSync(fontDir, { recursive: true }), runnerFontEnv(fontDir)) : {}) }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  for (const d of [...(fontDir ? [fontDir] : [])]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }   // the tree, its Chrome profile, the home, the stub and the cwd go with hub-boot.mjs's root
};
process.on('exit', cleanup);
await hub.ready();

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {} if (!target) await sleep(250); }
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map();
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
// what a wait for a fact gives up after: a guard against a hang, never a measure of anything (a shorter word at a call is no bound: a page on a
// busy machine has stood still for longer than the 3 to 10 s some legs named, and every leg judges the fact it waited for)
const HANG_MS = 30000;
const until = async (expr, ms = HANG_MS) => { const t0 = Date.now(), end = Math.max(ms, HANG_MS); let v = null; while (Date.now() - t0 < end) { try { v = await evalJs(expr); } catch { v = null; } if (v) return v; await sleep(150); } return v; };
/** …and one whose test is asked on this side: of the hub, of a file it writes, of what it said */
const untilHere = async (fn, ms = HANG_MS) => { for (const t0 = Date.now(); ; await sleep(150)) { const v = await fn(); if (v || Date.now() - t0 > ms) return v || null; } };
const visible = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`;
const click = (sel) => evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`);
const clickWait = (sel, ms = 10000) => until(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true; })()`, ms); // poll until the target exists, then click (the dialog renders late under load)
// A FORM IS OVER WHEN IT HAS LEFT THE PAGE. The hub's record holds a Save before the page has heard its answer, and the form stands until
// then; a press for the same key in between raises that form instead of opening a new one. A hosted run read the record and pressed 编辑… at once:
// the old form came to the front and asked for no listing, it closed when its answer came, and the path box was written to with no form there.
// So a leg goes on from a Save only when the form is gone
const formGone = (sel) => until(`!document.querySelector(${JSON.stringify(sel)})`);
const saveEdit = async () => { await clickWait('.vw-ak-edit-save'); return formGone('#vault-ak-edit'); };
const typeInto = (sel, text) => evalJs(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return false; i.focus(); i.value = ${JSON.stringify(text)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const textOf = (sel) => evalJs(`(document.querySelector(${JSON.stringify(sel)}) || {}).textContent || ''`);
const api = (method, p, body) => evalJs(`fetch(${JSON.stringify(p)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))`);
const pageText = () => evalJs(`document.documentElement.outerHTML + '\\n' + [...document.querySelectorAll('input, textarea')].map((i) => i.value).join('\\n')`);
const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
/** …in the dark theme, and in the light one; the page goes on in the one it had */
const inBoth = async (name) => { const was = await evalJs('app.themeManager.current'); for (const t of ['dark', 'light']) { await evalJs(`(app.themeManager.apply(${JSON.stringify(t)}, { store: false }), true)`); await sleep(300); await shot(`${name}-${t}.png`); } await evalJs(`(app.themeManager.apply(${JSON.stringify(was)}, { store: false }), true)`); };
const load = async (lang) => {
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `${BASE}/` });
  await until(`!!(window.app && window.app.ready)`, 30000);
  await evalJs('app.ready');
  await until(`!document.getElementById('loading-screen')`, 30000);
  void lang;
};
const ROW = '.vw-row[data-store="automation"]';
// lane vault-window-v2: the window groups by PURPOSE and 全部 draws a purpose only when it holds a row — the rail's «自动化 key» opens
// the purpose itself (its head with 铸造… even while it is empty)
const openWindow = async () => { await evalJs(`app.replayOpenSpec({ action: 'openVault' })`); if (!(await until(visible('.vw-rail-item[data-purpose="automation"]'), 15000))) return false; await click('.vw-rail-item[data-purpose="automation"]'); return until(visible('.vw-group[data-purpose="automation"]'), 15000); };
// lane vault-window-v2: wait until the old window has LEFT the page — openWindow then reads the new one's rail and head (a
// closing window's rail answered the click and its rows the next read: the new window had not drawn yet)
const closeWindows = async () => { await evalJs(`(() => { for (const [id, w] of app.wm.windows) if (w && w.type === 'vault') app.wm.closeWindow(id); return true; })()`); return until(`!document.querySelector('.vw')`, 5000); };
// B-1217 (5): THE FOLDER PICKER IS TYPED INTO ONCE IT HAS DRAWN. The limits editor asks its first listing (GET /api/files) when the
// dialog opens and writes that listing's folder into the path field when the answer COMES — a path typed before it was overwritten
// under load, 加入 added the listing's folder, and ⑨c's two legs went red together (.391 prep mirror, try 1). A person types into a
// picker that shows a folder: wait for the field to hold the listing's folder (bounded, said on a line when it never came), then type;
// the typed folder's chip is judged by name, with what the field held at the press.
const listed = async (dlg) => {
  const v = await until(`(document.querySelector(${JSON.stringify(`${dlg} .vw-ak-path`)}) || {}).value || null`, 8000);
  if (!v) console.log(`    (${dlg}: the folder browser's first listing did not come in ${HANG_MS / 1000} s — the path is typed anyway; its last read ${JSON.stringify(v)})`);
  return v;
};
/** A path typed into the picker once its box is on the page and in sight (`enter`: and asked for) → was it */
const typePath = (dlg, p, { enter = false } = {}) => until(`(() => { const i = document.querySelector(${JSON.stringify(`${dlg} .vw-ak-path`)}); if (!i || !i.getClientRects().length) return false; i.value = ${JSON.stringify(p)}; ${enter ? "i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); " : ''}return true; })()`);
const addFolder = async (dlg, p, what) => {
  await listed(dlg);
  await typePath(dlg, p);
  await clickWait(`${dlg} .vw-ak-add-root`);
  const chip = !!(await until(`!!document.querySelector(${JSON.stringify(`${dlg} .vw-ak-root[data-root="${p}"]`)})`, 8000));
  check(`${what}: 加入 with a folder typed ⇒ that folder's chip (typed once the browser has listed)`, verdictOf(chip), chip ? undefined : { typed: p, field: await evalJs(`(document.querySelector(${JSON.stringify(`${dlg} .vw-ak-path`)}) || {}).value`), chips: await evalJs(`[...document.querySelectorAll(${JSON.stringify(`${dlg} .vw-ak-root`)})].map((c) => c.dataset.root)`) });
  return chip;
};
const cli = (args, { token }) => new Promise((resolve) => {
  const p = spawn(process.execPath, [path.join(wt, 'data/bin/vibespace-api'), ...args], { env: { PATH: process.env.PATH, HOME: fakeHome, VIBESPACE_API: BASE, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] });   // rule nine: the root's HOME
  let out = '', err = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code) => resolve({ code, out, err }));
});

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { if (!localStorage.getItem('ak-lang-set')) { localStorage.setItem('vibespace.lang', 'zh'); localStorage.setItem('ak-lang-set', '1'); } } catch {}` });
  await load();

  console.log('① the vault set up from the page');
  const su = await api('POST', '/api/vault/setup', { password: SECOND });
  check('the second password set ⇒ the vault is unlocked', gateOf(su) && su.status === 200 && gateOf(su.json) && su.json.state === 'unlocked', su);

  console.log('② a LIVE conversation through the real spawn path');
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => ws.on('open', r));
  const frames = [];
  ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'ak1' }));
  const wid = await untilHere(() => (frames.find((m) => m && m.type === 'created') || {}).sessionId);
  const token = await untilHere(() => { let v = null; for (const f of fs.readdirSync(stubDir).filter((x) => x.startsWith('env-'))) { try { const e = JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')); if (e.VIBESPACE_SESSION_TOKEN) v = e.VIBESPACE_SESSION_TOKEN; } catch {} } return v; });
  const live = () => untilHere(() => { const s = [...frames].reverse().find((m) => m && m.type === 'active-sessions'); return s && (s.sessions || []).find((x) => x && (x.backendSessionId === LIVE_SID || x.claudeSessionId === LIVE_SID)); });
  check('a live claude chat session (stub CLI behind the real wrapper), its own vsst_ in its env, its conversation id known', !!wid && !!token && gateOf(token.startsWith('vsst_')) && !!(await live()), { wid, token: !!token });

  console.log('③ the Vault window: 铸造… an automation key');
  check('the window opens on «自动化 key» (a group head with 铸造…)', !!(await openWindow()) && (await textOf('.vw-group[data-purpose="automation"] .vw-group-name')) === zhSays('Automation keys') && (await textOf('.vw-ak-mint')) === '铸造…');
  await click('.vw-ak-mint');
  check('铸造… opens its dialog: a name and the closed table of verbs (开一个对话 says it bills)', !!(await until(visible('#vault-ak-mint'), 5000)) && gateOf(/（会开始一个计费回合）/.test(await textOf('#vault-ak-mint'))) && (await evalJs(`document.querySelectorAll('#vault-ak-mint .vw-ak-verbs .vw-ak-pick input[type=checkbox]').length`)) === TABLE_N && TABLE_N === 15 && !(await evalJs(visible('#vault-ak-mint .vw-ak-limwrap')))); // B-2083 unit A: + conversations.pin (15, read off the table); lane browsers-stop: + browsers.stop (14); lane login-request-card piece 3b: 13 = the closed table (+ conversations.propose; the pin read 11 on piece 7's base, where the table already held 12); lane automation-verbs: + conversations.status (a read); lane feedback-handled-verb: + feedback.handled, feedback.list; lane conversations-archive-verb: + conversations.archive (re-pinned by lane key-instance-scope); lane conversation-facts: + conversations.list; the manager design's piece 4: + conversations.resume
  await typeInto('#vault-ak-mint .vw-ak-name', 'Lane dispatch');
  await evalJs(`(() => { const c = document.querySelector('#vault-ak-mint input[value="conversations.rename"]'); c.checked = true; return true; })()`);
  await click('.vw-ak-mint-go'); await formGone('#vault-ak-mint');
  const row = await until(`(() => { const r = document.querySelector(${JSON.stringify(ROW)}); return r ? { label: r.querySelector('.vw-label').textContent, why: (r.querySelector('.vw-show') || {}).title, line: r.querySelectorAll('.vw-ak-why').length, none: (r.querySelector('.vw-ak-none') || {}).textContent, scopes: (r.querySelector('.vw-ak-verbs-chip') || {}).textContent } : null; })()`, 15000);
  check('the row: the key\'s name, its verbs COUNTED in the head (「1 个动作」 — lane vault-key-row-compact), the reason as 「显示」\'s HELP (lane vault-window-v2 — the owner read the old line beside it as the key\'s state), no grant yet', gateOf(row) && row.label === 'Lane dispatch' && row.why === zhSays('Show the key\'s value — only to hand it to an outside system; agents inside use it by grant and never need to see it') && row.line === 0 && row.scopes === '1 个动作' && row.none === zhSays('Not granted to anything yet'), row);
  check('no value anywhere in the page (markup + every input)', !/vsak_/.test(await pageText()));
  await evalJs(`(() => { document.querySelector('.vw-group[data-purpose="automation"]').scrollIntoView({ block: 'start' }); return true; })()`);
  await shot('ak-1-window.png');

  console.log('④ THE FIRST USE — the real CLI, no grant ⇒ the card ⇒ 一直');
  const call = cli(['call', 'conversations.rename', '--name', '自动改名'], { token });
  await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`);
  const card = await until(`(() => { const b = document.querySelector('#user-todos-popup .ut-item .ut-hub-always'); if (!b) return null; const it = b.closest('.ut-item'); return { always: b.textContent, once: (it.querySelector('.ut-hub-once') || {}).textContent, deny: (it.querySelector('.ut-hub-deny') || {}).textContent, text: (it.querySelector('.ut-text') || {}).textContent,
    lbl: (it.querySelector('.ut-ak-reach-lbl') || {}).textContent, reach: [...it.querySelectorAll('.ut-ak-reach label')].map((l) => ({ text: l.textContent.trim(), value: l.querySelector('input').value, checked: l.querySelector('input').checked, red: l.classList.contains('ut-ak-reach-instance'), title: l.title })) }; })()`, 20000);
  const early = card ? null : await Promise.race([call, sleep(3000).then(() => 'still waiting')]);
  check('ONE urgent card in For you — 「允许一次 / 一直（授权给这个会话） / 拒绝」, naming the key and the verb', gateOf(card) && card.always === zhSays('Always for this conversation') && card.once === '允许一次' && card.deny === '拒绝' && gateOf(/Lane dispatch/.test(card.text)) && verdictOf(/conversations\.rename/.test(card.text)), card || { cli: early, items: await api('GET', '/api/user-todos') });
  check('the card offers the REACH beside its answers (lane key-instance-scope): 作用范围 — 只有它开的会话 (checked) · 整个 VibeSpace (red; its title says it reaches your own conversations too); no Task Group row for a conversation in none',
    gateOf(card) && card.lbl === '作用范围' && card.reach.length === 2 && card.reach[0].text === zhSays('Only the conversations it opens') && card.reach[0].value === 'opened' && gateOf(card.reach[0].checked) && !card.reach[0].red && card.reach[1].text === '整个 VibeSpace' && card.reach[1].value === 'instance' && gateOf(card.reach[1].red) && card.reach[1].title === zhSays('This key may act on every conversation here, including yours'), card && { lbl: card.lbl, reach: card.reach });
  if (!card) throw new Error('no card — the legs below need it');
  await shot('ak-2-card.png');
  await sleep(1100);   // the press-arm: an Allow shown less than 700 ms ago is not the one the person read
  await evalJs(`(() => { const b = document.querySelector('#user-todos-popup .ut-item .ut-hub-always'); b.scrollIntoView({ block: 'center' }); return true; })()`);
  await sleep(300);
  const at = await evalJs(`(() => { const r = document.querySelector('#user-todos-popup .ut-item .ut-hub-always').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', clickCount: 1 });
  const res = await Promise.race([call, sleep(30000).then(() => ({ code: 'timeout' }))]);
  check('the waiting call ran: the CLI prints ok (exit 0)', res.code === 0 && verdictOf(/ok — conversations\.rename with key "Lane dispatch": now "自动改名"/.test(res.out)), res);
  const me = await untilHere(() => { const s = [...frames].reverse().find((m) => m && m.type === 'active-sessions'); const x = s && (s.sessions || []).find((y) => y && (y.backendSessionId === LIVE_SID || y.claudeSessionId === LIVE_SID)); return x && x.name === '自动改名' ? x : null; });
  check('the conversation IS renamed — the session list\'s broadcast says 自动改名', !!me && me.name === '自动改名', me && me.name);

  console.log('⑤ THE AUDIT');
  // the store writer's thread appends the file (row B-574d) and nobody who asks for the audit waits for that: read again till `n` of the lines `pick` names are there (the check behind it judges them) → those lines
  const auditLines = async (pick, n = 1) => { for (const t0 = Date.now(); ; await sleep(50)) { const got = fs.readFileSync(path.join(wt, 'data', 'automation-audit.jsonl'), 'utf8').split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((l) => l && pick(l)); if (got.length >= n || Date.now() - t0 > HANG_MS) return got; } };
  const lines = await auditLines((l) => l.subject === `session:${LIVE_SID}`, 2);
  check('exactly two lines for that conversation: the grant (by the person) and the rename (ok, asked: always) — names only', lines.length === 2 && lines[0].verb === 'key.grant' && lines[1].verb === 'conversations.rename' && gateOf(lines[1].ok) && lines[1].ask === 'always' && lines[1].args.name === '自动改名' && !JSON.stringify(lines).includes('vsak_'), lines);
  const au = await cli(['audit'], { token });
  check('`vibespace-api audit` prints them (its own lines)', au.code === 0 && au.out.trim().split('\n').length === 2 && verdictOf(/conversations\.rename/.test(au.out)), au);
  const ks = await cli(['keys'], { token });
  check('`vibespace-api keys` names the key and how it is held — never a value', ks.code === 0 && gateOf(/Lane dispatch .* conversations\.rename — via session:/.test(ks.out)) && !/vsak_/.test(ks.out), ks);

  console.log('⑥ 授权给… — the picker');
  await closeWindows(); await openWindow();
  // lane vault-key-row-compact: the head says 「授权给 1 个」; a press opens the grants list in place (one row per grant)
  check('the head counts the grant (「授权给 1 个」) and opens the list in place: the conversation\'s name', !!(await until(`(() => { const b = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-grants-chip')}); if (!b || b.textContent !== '授权给 1 个') return false; const f = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-gfold')}); if (f.hidden) b.click(); const c = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g')}); return !f.hidden && c && /自动改名/.test(c.textContent); })()`, 10000)));
  // lane key-instance-scope: the grant's REACH chip on the 授权给 chip — a click opens the reach dialog; 整个 VibeSpace is red and says what it means
  const chip0 = await evalJs(`(() => { const c = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g .vw-ak-reach')}); return c ? { text: c.textContent, reach: c.dataset.reach, red: c.classList.contains('vw-ak-reach-instance') } : null; })()`);
  check('…and its REACH chip: 只有它开的会话 (the card\'s default)', gateOf(chip0) && chip0.text === zhSays('Only the conversations it opens') && chip0.reach === 'opened' && !chip0.red, chip0);
  await click(ROW + ' .vw-ak-g .vw-ak-reach');
  const dlgRows = (await until(visible('#vault-ak-reach'), 5000)) ? await evalJs(`[...document.querySelectorAll('#vault-ak-reach .vw-ak-reach-row')].map((r) => r.querySelector('span').textContent + ':' + r.querySelector('input').checked + ':' + r.classList.contains('vw-ak-reach-instance')).join('|')`) : null;
  check('the chip opens the reach dialog: 只有它开的会话 checked · 整个 VibeSpace red (no Task Group row — there is no Task Group here)', dlgRows === `${zhSays('Only the conversations it opens')}:true:false|整个 VibeSpace:false:true`, dlgRows);
  await evalJs(`document.querySelector('#vault-ak-reach input[value="instance"]').click()`);
  await shot('ak-3b-reach-dialog.png');
  await click('.vw-ak-reach-save'); await formGone('#vault-ak-reach');
  const chip1 = await until(`(() => { const c = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g .vw-ak-reach-instance')}); return c ? { text: c.textContent, title: c.title, reach: c.dataset.reach } : null; })()`, 10000);
  const grantNow = (((await api('GET', '/api/automation/keys')).json || {}).keys || []).find((k) => k.name === 'Lane dispatch');
  check('整个 VibeSpace + 保存 ⇒ the chip is RED and its title says what it means; the hub\'s grant row holds reach: instance', gateOf(chip1) && chip1.text === '整个 VibeSpace' && chip1.reach === 'instance' && chip1.title === zhSays('This key may act on every conversation here, including yours') && gateOf(grantNow) && gateOf(grantNow.grants[0]) && grantNow.grants[0].reach === 'instance', { chip1, grants: grantNow && grantNow.grants });
  await shot('ak-3c-reach-chip.png');
  // lane key-grant-everyone (R3 — reading B on the reach dialog): the reach SAVED survives a RELOAD — the chip re-read from the hub,
  // the grants store's reach row {to:[{kind:everyone}]} (a PIN: 91bf7e18 passes it — the dialog's road was never the broken one)
  await load(); await openWindow();
  const chipR0 = await until(`(() => { const b = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-grants-chip')}); const f = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-gfold')}); if (b && f && f.hidden) b.click(); const c = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g .vw-ak-reach')}); return c && c.getBoundingClientRect().height > 0 ? { text: c.textContent, reach: c.dataset.reach } : null; })()`, 10000);
  const rrow0 = (() => { try { const gid = grantNow && grantNow.grants[0] && grantNow.grants[0].id; return JSON.parse(fs.readFileSync(path.join(wt, 'data', 'grants.json'), 'utf8')).rows.find((r) => r.door === 'automation-key-reach' && r.resource === gid) || null; } catch { return null; } })();
  check('PIN (reading B, the reach dialog): after a RELOAD the chip still reads 整个 VibeSpace and the grants store holds the reach row {to:[{kind:everyone}]} (91bf7e18 passes this leg too)', !!chipR0 && chipR0.text === '整个 VibeSpace' && chipR0.reach === 'instance' && !!rrow0 && JSON.stringify(rrow0.to) === '[{"kind":"everyone"}]', { chipR0, rrow0 });
  // lane grants-unify: 授权给… is THE principal picker (it was a checkbox list) — a granted conversation is a CHIP, its ✕
  // takes the grant back at 保存, a row of the list grants it again
  await click(ROW + ' .vw-ak-grant');
  const chipSel = `#vault-ak-grant .pp-chip[data-key="session:${LIVE_SID}"]`;
  check('the picker shows the live conversation picked (its chip)', !!(await until(`!!document.querySelector(${JSON.stringify(chipSel)})`, 8000)));
  await shot('ak-3-picker.png');
  await click(chipSel + ' .pp-chip-x');
  await click('.vw-ak-save'); await formGone('#vault-ak-grant');
  check('its chip removed + 保存 ⇒ the grant goes (no chip)', !!(await until(`!document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g')}) && !!document.querySelector(${JSON.stringify(ROW + ' .vw-ak-none')})`, 10000)));
  await click(ROW + ' .vw-ak-grant');
  const rowSel = `#vault-ak-grant .pp-row[data-key="session:${LIVE_SID}"]`;
  await until(visible('#vault-ak-grant .pp-input'), 8000);
  await click('#vault-ak-grant .pp-input');
  await until(visible(rowSel), 8000);
  await click(rowSel);
  await until(`!!document.querySelector(${JSON.stringify(chipSel)})`, 8000);
  await click('.vw-ak-save'); await formGone('#vault-ak-grant');
  check('picked again + 保存 ⇒ it is back', !!(await until(`!!document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g')})`, 10000)));
  check('…a grant the picker adds reads 只有它开的会话 (the picker\'s default reach — lane key-instance-scope)', !!(await until(`(() => { const c = document.querySelector(${JSON.stringify(ROW + ' .vw-ak-g .vw-ak-reach')}); return c && c.dataset.reach === 'opened' && c.textContent === ${JSON.stringify(zhSays('Only the conversations it opens'))}; })()`, 10000)));

  console.log('⑥b 编辑… — the key\'s verbs after minting (lane key-folder-picker-all: a verb a later release added, given to a key already granted)');
  await clickWait(ROW + ' .vw-ak-edit');
  const editBoxes = await until(`(() => { const d = document.querySelector('#vault-ak-edit'); if (!d) return null; const cbs = [...d.querySelectorAll('.vw-ak-verbs input[type=checkbox]')]; const l = d.querySelector('.vw-ak-limwrap'); const r = l && l.getBoundingClientRect(); return cbs.length ? { n: cbs.length, on: cbs.filter((c) => c.checked).map((c) => c.value).join(), hint: (d.querySelector('.vw-ak-grant-hint') || {}).textContent, title: (d.querySelector('h3') || {}).textContent, lim: !!(r && r.width && r.height) } : null; })()`, 8000);
  check('编辑… opens on the key\'s own verbs — the same checkboxes as 铸造…, one a verb of the closed table (B-2083 unit A: + conversations.pin, 15; lane conversation-facts: + conversations.list; piece 4: + conversations.resume; piece 7: + jobs.wakeGrant; lane login-request-card piece 3b: + conversations.propose; lane browsers-stop: + browsers.stop) (its own ticked, the others unticked), the grant hint, no limits (it does not open)',
    gateOf(editBoxes) && editBoxes.n === TABLE_N && editBoxes.on === 'conversations.rename' && gateOf((editBoxes.hint || '').includes(zhClause('A verb you add works at once wherever this key is granted — a grant is for the key and a conversation, not for each verb; a verb you take away is refused from its next call.'))) && editBoxes.title === zhSays('Edit "{name}"', { name: 'Lane dispatch' }) && !editBoxes.lim, editBoxes);
  await evalJs(`(() => { for (const v of ['feedback.handled', 'feedback.list']) document.querySelector('#vault-ak-edit input[value="' + v + '"]').click(); return true; })()`);
  await shot('ak-3b-edit-verbs.png');
  await saveEdit();
  // lane vault-key-row-compact: the head counts them (「3 个动作」); the chip's popover lists them by family
  const scopesNow = await until(`(() => { const r = document.querySelector(${JSON.stringify(ROW)}); const x = r && r.querySelector('.vw-ak-verbs-chip'); if (!x || x.textContent !== '3 个动作') return null; if (!document.querySelector('.vw-ak-verbs-pop')) x.click(); const p = document.querySelector('.vw-ak-verbs-pop'); return p ? [...p.querySelectorAll('.vw-ak-vrow')].map((v) => v.textContent).join(' · ') : null; })()`, 10000);
  check('保存 ⇒ the row says the new verbs (「3 个动作」; its popover lists them)', scopesNow === `给对话改名 · ${zhSays("Mark an agent's feedback handled")} · ${zhSays("Read the agents' open feedback")}`, scopesNow);
  await evalJs(`(() => { const p = document.querySelector('.vw-ak-verbs-pop'); if (p) p.remove(); return true; })()`);
  const fl = await cli(['call', 'feedback.list'], { token });
  const flLines = await auditLines((l) => l.verb === 'feedback.list');
  check('a call with a verb ADDED runs at once on the existing grant: the real CLI prints ok — NO first-use card (its audit line was never asked)', fl.code === 0 && gateOf(/^ok — feedback\.list with key "Lane dispatch"/.test(fl.out)) && flLines.length === 1 && gateOf(flLines[0].ok) && !flLines[0].ask, { fl, flLines });
  const scl = await auditLines((l) => l.verb === 'key.scopes');
  check('the key\'s audit line says what changed: «scopes changed by the owner: +feedback.handled +feedback.list»', scl.length === 1 && scl[0].note === 'scopes changed by the owner: +feedback.handled +feedback.list' && scl[0].subject === 'owner', scl);
  await clickWait(ROW + ' .vw-ak-edit');
  check('编辑… again: the added verbs are ticked now', (await until(`(() => { const d = document.querySelector('#vault-ak-edit'); return d ? [...d.querySelectorAll('.vw-ak-verbs input')].filter((c) => c.checked).map((c) => c.value).join() : null; })()`, 8000)) === 'conversations.rename,feedback.handled,feedback.list');
  await evalJs(`(() => { document.querySelector('#vault-ak-edit input[value="feedback.list"]').click(); return true; })()`);
  await saveEdit();
  await until(`(() => { const r = document.querySelector(${JSON.stringify(ROW)}); const x = r && r.querySelector('.vw-ak-verbs-chip'); return !!x && x.textContent === '2 个动作'; })()`, 10000);
  const fl2 = await cli(['call', 'feedback.list'], { token });
  check('a verb taken away ⇒ the NEXT call is refused by name: exit 1, verb_not_in_scope, the key named', fl2.code === 1 && gateOf(/\(verb_not_in_scope\)/.test(fl2.err)) && verdictOf(/\(Lane dispatch\) does not hold feedback\.list/.test(fl2.err)), fl2);

  console.log('⑦ 显示 ⇒ 验证是你 ⇒ the value, only to hand to an outside party');
  await click(ROW + ' .vw-show');
  check('「显示」 asks 验证是你', (await until(`document.querySelector('#vault-reveal-dialog h3')?.textContent`, 8000)) === '验证是你');
  await typeInto('#vault-reveal-pw', SECOND); await click('.vault-reveal-go');
  const plain = await until(`document.querySelector(${JSON.stringify(ROW + ' .vw-plain')})?.value`, 10000);
  check('the value appears in ITS row (vsak_ + 43); no sentence beside it reads as a state (lane vault-window-v2)', gateOf(/^vsak_[A-Za-z0-9_-]{43}$/.test(plain || '')) && (await evalJs(`document.querySelectorAll(${JSON.stringify(ROW + ' .vw-ak-why')}).length`)) === 0, plain && plain.slice(0, 5));
  await shot('ak-4-revealed.png');
  let va = ''; for (const t0 = Date.now(); ; await sleep(50)) { va = fs.readFileSync(path.join(wt, 'data', 'vault-audit.jsonl'), 'utf8'); if (/"event":"vault-reveal".*"store":"automation"/.test(va) || Date.now() - t0 > HANG_MS) break; }   // B-574d: the hub answers first, and its line is on the disk a moment later
  check('the vault\'s audit has the reveal (store automation) — never the value', gateOf(/"event":"vault-reveal".*"store":"automation"/.test(va)) && !va.includes(plain), null);
  await click(ROW + ' .vw-show');

  console.log('⑧ THE LOCK ⇒ 423; the unlock ⇒ it works again');
  await api('POST', '/api/vault/lock');
  const door = await fetch(`${BASE}/api/agent/automation/conversations.rename`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: 'x' }) });
  const doorBody = await door.json().catch(() => ({}));
  const lk = await cli(['call', 'conversations.rename', '--name', 'locked'], { token });
  check('LOCKED: the door answers 423 vault_locked; the CLI exits 3 and says so', door.status === 423 && doorBody.code === 'vault_locked' && lk.code === 3 && verdictOf(/vault_locked/.test(lk.err)), { status: door.status, cli: lk });
  await load();
  const un = await api('POST', '/api/vault/unlock', { password: SECOND });
  const again = await cli(['call', 'conversations.rename', '--name', '又一次'], { token });
  check('the person unlocks ⇒ the same call runs again (nothing cached across the lock)', gateOf(un) && un.status === 200 && again.code === 0, { un: un && un.status, again });

  console.log('⑨ 撤销');
  await closeWindows(); await openWindow();
  await until(visible(ROW + ' .vw-ak-revoke'), 8000);
  await click(ROW + ' .vw-ak-revoke');
  await until(visible('.dialog-footer .btn-create.danger'), 5000);
  await click('.dialog-footer .btn-create.danger');
  check('撤销 (confirmed) ⇒ the row leaves the window', !!(await until(`!document.querySelector(${JSON.stringify(ROW)})`, 10000)));
  const ks2 = await cli(['keys'], { token });
  const gone = await cli(['call', 'conversations.rename', '--name', 'x'], { token });
  check('the CLI\'s keys says nothing is granted; a call is refused (not_granted)', gateOf(/no key is granted/.test(ks2.out)) && gone.code === 1 && verdictOf(/not_granted/.test(gone.err)), { ks2, gone });

  console.log('⑨b THE LIMITS — mint with limits, 编辑…, 「未设边界」 (q-049 M1 fail closed), the refused open in 审计…');
  const SUB = path.join(CWD, 'lane-sub');
  fs.mkdirSync(SUB, { recursive: true });
  // q-049 M2: the conversation folder's own project settings say acceptEdits — what a key's `default` IS there
  fs.mkdirSync(path.join(CWD, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(CWD, '.claude/settings.json'), JSON.stringify({ permissions: { defaultMode: 'acceptEdits' } }));
  // row B-36ef: the folder below brings a rule over every command, a narrow one, and a hook (⑨b2)
  fs.mkdirSync(path.join(SUB, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(SUB, '.claude/settings.local.json'), JSON.stringify({ permissions: { allow: ['Bash(*)', 'WebFetch(*)', 'mcp__<img/src=x/onerror=window.asksMark=1>', 'Bash(npm test:*)'] } }));
  fs.writeFileSync(path.join(SUB, '.claude/settings.json'), JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'true' }] }] } }));
  await closeWindows(); await openWindow();
  await clickWait('.vw-ak-mint');
  await until(visible('#vault-ak-mint'), 5000);
  await typeInto('#vault-ak-mint .vw-ak-name', 'Opener');
  // 恢复一个对话 alone (主开发 r16199 M1): its resumes are judged by the permission modes, so those are shown and nothing else of the limits
  const secsSeen = () => evalJs(`[...document.querySelectorAll('#vault-ak-mint .vw-ak-limits .vw-ak-sec')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent).join('|')`), tickResume = () => evalJs(`document.querySelector('#vault-ak-mint input[value="conversations.resume"]').click()`);
  const secs0 = await secsSeen(); await tickResume(); const secs1 = await until(`(() => { const x = [...document.querySelectorAll('#vault-ak-mint .vw-ak-limits .vw-ak-sec')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent).join('|'); return x || null; })()`, 3000), modesShown = await evalJs(`[...document.querySelectorAll('#vault-ak-mint .vw-ak-perms input')].filter((e) => e.getClientRects().length > 0).length`); await tickResume(); const secs2 = await secsSeen();
  check('ticking 恢复一个对话 alone shows the permission modes and no folder, account, model or mode; unticked, nothing', secs0 === '' && secs1 === '权限模式' && modesShown > 0 && secs2 === '', { secs0, secs1, modesShown, secs2 });
  await evalJs(`document.querySelector('#vault-ak-mint input[value="conversations.open"]').click()`);
  const itself = await evalJs(`[...document.querySelectorAll('#vault-ak-mint .vw-ak-permpart .vw-ak-itself')].map((e) => e.dataset.agent + ': ' + e.textContent)`);
  check('铸造…: under the permission modes the programs that cannot ask, or ask by their own setting alone, say so (row B-36ef)', Array.isArray(itself) && itself.length === 2 && itself[0] === 'opencode: OpenCode 按它自己的设置运行：只有它自己的配置要求问的时候才会问你。' && itself[1] === 'antigravity: 没有指定权限模式时，Antigravity CLI 按它自己的设置运行，不问你就做的事可能更多。在聊天里 Antigravity CLI 没有办法问你：本来要问你的步骤会被跳过。', itself);
  await evalJs(`(() => { const e = document.querySelector('#vault-ak-mint .vw-ak-itself'); if (e) e.scrollIntoView({ block: 'center' }); return true; })()`); await shot('ak-9b-mint-itself.png');
  const mintDefaultRow = await until(`(() => { const i = document.querySelector('#vault-ak-mint .vw-ak-perms input[value="default"]'); return i ? { words: i.parentNode.textContent, title: i.parentNode.title, now: i.parentNode.dataset.now } : null; })()`, 5000);
  check('铸造…: the `default` row says what the CLI\'s own setting is NOW for the hub\'s own folder — no settings file there ⇒ 「照程序自己的设置（那里没设过，所以是：每次都问）」', gateOf(mintDefaultRow) && mintDefaultRow.words === '照程序自己的设置（那里没设过，所以是：每次都问）' && mintDefaultRow.now === 'default' && verdictOf(/^它的设置文件里都没设过权限模式。/.test(mintDefaultRow.title)), mintDefaultRow);
  check('ticking 开一个对话 shows the limits (folders · accounts · permission modes · models · modes · what a folder nobody knows brings, row B-d4c0; which agents and how many at a time have no field before the team\'s page, row B-5418) — absent before',
    !!(await until(visible('#vault-ak-mint .vw-ak-limwrap'), 3000)) && gateOf((await textOf('#vault-ak-mint .vw-ak-limwrap')).includes('它开的对话能用什么')) && (await evalJs(`[...document.querySelectorAll('#vault-ak-mint .vw-ak-limits .vw-ak-sec')].map((e) => e.textContent).join('|')`)) === '文件夹|账号|权限模式|模型|模式|这里还没有人用过的文件夹');
  // lane key-folder-picker-all: two choices above the browser — 所有路径 (red, its title) / 只有这些文件夹（含子文件夹） (checked: a fresh key picks)
  const seg = await evalJs(`(() => { const d = document.querySelector('#vault-ak-mint'); const all = d.querySelector('.vw-ak-seg .vw-ak-allpaths'), some = d.querySelector('.vw-ak-seg .vw-ak-somepaths'); return all && some ? { all: all.textContent, allOn: all.querySelector('input').checked, title: all.title, red: (() => { const probe = document.createElement('span'); probe.style.color = 'var(--bad-text)'; d.append(probe); const want = getComputedStyle(probe).color; probe.remove(); return getComputedStyle(all).color === want && want !== getComputedStyle(some).color; })(), some: some.textContent, someOn: some.querySelector('input').checked, add: d.querySelector('.vw-ak-add-root').textContent } : null; })()`);
  check('铸造…\'s folders: 「所有路径」 (red-tinted, its title «这台 VibeSpace 上的任何文件夹，包括你的主目录») above 「只有这些文件夹（含子文件夹）」 (picked — a fresh key has no folder); the add button says 「加入这个文件夹及其子文件夹」',
    gateOf(seg) && seg.all === '所有路径' && !seg.allOn && seg.title === zhSays('Any folder on this VibeSpace, including your home') && gateOf(seg.red) && seg.some === '只有这些文件夹（含子文件夹）' && gateOf(seg.someOn) && seg.add === '加入这个文件夹及其子文件夹', seg);
  // the folder picker over the hub's file tree: type a path ⇒ its subfolders; open one; ↑ back; 加入这个文件夹及其子文件夹
  await listed('#vault-ak-mint');   // B-1217 (5): typed once the first listing has come (a late first answer drew its own folder over the typed one)
  await typePath('#vault-ak-mint', CWD, { enter: true });
  const subBtn = `#vault-ak-mint .vw-ak-dir[data-path="${SUB}"]`;
  check('a typed path lists its subfolders (the hub\'s file tree)', !!(await until(visible(subBtn), 8000)));
  await click(subBtn);
  check('a subfolder opens', (await until(`document.querySelector('#vault-ak-mint .vw-ak-path').value === ${JSON.stringify(SUB)}`, 8000)) === true);
  await click('#vault-ak-mint .vw-ak-up');
  check('↑ goes back up', (await until(`document.querySelector('#vault-ak-mint .vw-ak-path').value === ${JSON.stringify(CWD)}`, 8000)) === true);
  await click('#vault-ak-mint .vw-ak-add-root');
  check('加入这个文件夹及其子文件夹 ⇒ a folder chip that says 「… 及子文件夹」', (await until(`(document.querySelector('#vault-ak-mint .vw-ak-root[data-root="${CWD}"]') || {}).textContent`, 3000)) === `${CWD}及子文件夹✕`);
  check('a fresh key: no account picked, 默认 the only permission mode, any model, chat, and nothing of what a strange folder brings',
    (await evalJs(`(() => { const d = document.querySelector('#vault-ak-mint'); const on = (sel) => [...d.querySelectorAll(sel)].filter((c) => c.checked).map((c) => c.value).join(); return [on('.vw-ak-accts input'), d.querySelector('.vw-ak-acct-any input').checked, on('.vw-ak-perms input'), d.querySelector('.vw-ak-model-any input').checked, on('.vw-ak-modes input'), d.querySelector('.vw-ak-brings input').checked].join('|'); })()`)) === '|false|default|true|chat|false');
  await evalJs(`document.querySelector('#vault-ak-mint .vw-ak-brings input').click()`);   // (this key may take along what a folder brings, as every key from before the tick: ⑨b2 opens such a folder with it)
  await evalJs(`document.querySelector('#vault-ak-mint .vw-ak-accts input[value="subscription"]').click()`);
  await evalJs(`document.querySelector('#vault-ak-mint .vw-ak-perms input[value="bypassPermissions"]').click()`);
  await evalJs(`(() => { const b = document.querySelector('#vault-ak-mint .vw-ak-dialog .dialog-body, #vault-ak-mint .dialog-body'); if (b) b.scrollTop = 0; return true; })()`);
  await shot('ak-6-mint-limits.png');
  await evalJs(`(() => { const b = document.querySelector('#vault-ak-mint .dialog-body'); if (b) b.scrollTop = b.scrollHeight; return true; })()`);
  await shot('ak-6b-mint-limits-lower.png');
  await click('.vw-ak-mint-go'); await formGone('#vault-ak-mint');
  const OPENER = `${ROW}:has(.vw-ak-limits-line)`;   // the one live key that opens (Lane dispatch was revoked in ⑨)
  const line = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => x.querySelector('.vw-label').textContent === 'Opener'); return r && r.querySelector('.vw-ak-limits-line') ? [...r.querySelectorAll('.vw-ak-limits-line .vw-ak-lim')].map((e) => e.textContent).join(' · ') : null; })()`, 10000);
  check('the row says what its conversations may use (one line per field): the folder, the program\'s own sign-in, 照程序自己的设置 + 全部放行，不问, any model, chat', line === `文件夹: ${CWD} 及子文件夹 · 账号: 程序自己的登录 · 权限模式: 照程序自己的设置 / ${zhSays('Allow everything, never ask')} · 模型: 任何 · 模式: 聊天`, line);
  const keysNow = async () => ((await api('GET', '/api/automation/keys')).json || {}).keys || [];
  const opener = (await keysNow()).find((k) => k.name === 'Opener');
  check('…and the hub\'s record holds exactly that pick', gateOf(opener) && JSON.stringify(opener.limits) === JSON.stringify({ cwdRoots: [CWD], accounts: ['subscription'], permissionModes: ['default', 'bypassPermissions'], models: 'any', modes: ['chat'] }), opener && opener.limits);
  await until(`(() => { const r = document.querySelector(${JSON.stringify(OPENER)}); if (!r) return false; r.scrollIntoView({ block: 'center' }); return true; })()`);
  await shot('ak-7-row-limits.png');
  // row B-5418 U3: which agents, and how many at a time: the form has no field for them before the team's page. Set by the hub's own road meanwhile, the row says both, and both stand through the form's save (below)
  const bounds = await api('POST', `/api/automation/keys/${opener.id}/edit`, { limits: { ...opener.limits, agents: ['claude'], running: 2 } });
  await closeWindows(); await openWindow();   // (the window reads the keys when it opens and after its own dialogs: an edit from elsewhere shows at the next opening)
  const boundsLine = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => x.querySelector('.vw-label').textContent === 'Opener'); const at = (f) => { const e = r && r.querySelector('.vw-ak-limits-line .vw-ak-lim[data-field="' + f + '"]'); return e ? e.textContent : null; }; return at('running') ? at('agents') + ' · ' + at('running') : null; })()`, 10000);
  // 编辑… (lane key-folder-picker-all; was 边界…) — another folder, terminal too
  await click(OPENER + ' .vw-ak-edit');
  check('编辑… opens on the key\'s own limits (its folder chip, its checks)', !!(await until(`!!document.querySelector('#vault-ak-edit .vw-ak-root[data-root="${CWD}"]') && document.querySelector('#vault-ak-edit .vw-ak-perms input[value="bypassPermissions"]').checked`, 5000)));
  const editDefaultRow = await until(`(() => { const i = document.querySelector('#vault-ak-edit .vw-ak-perms input[value="default"]'); return i ? { words: i.parentNode.textContent, title: i.parentNode.title, now: i.parentNode.dataset.now } : null; })()`, 5000);
  check('编辑…: the `default` row is resolved for the key\'s FIRST folder — its project settings say acceptEdits ⇒ 「照程序自己的设置（现在是：跑命令前问，改文件不问）」, the file as its title', gateOf(editDefaultRow) && editDefaultRow.words === '照程序自己的设置（现在是：跑命令前问，改文件不问）' && editDefaultRow.now === 'acceptEdits' && editDefaultRow.title === `设在 ${CWD}/.claude/settings.json`, editDefaultRow);
  await clickWait(`#vault-ak-edit .vw-ak-root[data-root="${CWD}"] .vw-ak-x`); await until(`!document.querySelector('#vault-ak-edit .vw-ak-root[data-root="${CWD}"]')`);
  await addFolder('#vault-ak-edit', SUB, '编辑… another folder');
  await clickWait('#vault-ak-edit .vw-ak-modes input[value="terminal"]');
  await saveEdit();
  const edited = await untilHere(async () => { const k = (await keysNow()).find((x) => x.name === 'Opener'); return k && k.limits && k.limits.cwdRoots[0] === SUB ? k.limits : null; });
  check('保存 ⇒ the hub holds the edit (the other folder, chat + terminal)', gateOf(edited) && edited.cwdRoots.join() === SUB && edited.modes.join() === 'chat,terminal', edited);
  check('…and keeps the agent and the number that it has no field for, which the row said', gateOf(bounds) && gateOf(edited) && (edited.agents || []).join() === 'claude' && edited.running === 2 && boundsLine === `${zhSays('Agents')}: Claude · ${zhSays('At most {n} running at a time', { n: 2 })}`, { bounds, edited, boundsLine });
  // the CLI's open outside the limits ⇒ refused naming them; 审计… lists it with its code
  await api('POST', `/api/automation/keys/${opener.id}/grants`, { subjects: [`session:${LIVE_SID}`] });
  const outside = await cli(['conversations', 'open', '--key', 'Opener', '--cwd', '/etc', '--name', 'nope'], { token });
  check('the conversation\'s open outside the key\'s folder ⇒ exit 1, cwd_outside_roots, the key\'s limits printed by name (chat + terminal = every mode ⇒ «modes any» — lane vault-key-row-compact)', outside.code === 1 && gateOf(/\(cwd_outside_roots\)/.test(outside.err)) && verdictOf(outside.err.includes(`this key's limits: folders ${SUB} (with subfolders) · accounts subscription · permission modes default, bypassPermissions · models any · modes any`)), outside);
  await closeWindows(); await openWindow();
  await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Opener'); const b = r && r.querySelector('.vw-ak-audit'); if (!b) return false; b.click(); return true; })()`);
  const refusedLine = await until(`(() => { const l = document.querySelector('#vault-ak-audit .vw-ak-audit-line.vw-ak-refused[data-code="cwd_outside_roots"]'); return l ? { outcome: l.querySelector('.vw-ak-outcome').textContent, verb: l.querySelector('.vw-ak-verb').textContent, arg: (l.querySelector('.vw-ak-arg') || {}).textContent } : null; })()`, 8000);
  check('审计… lists the refused open: 开一个对话 · cwd_outside_roots · /etc', gateOf(refusedLine) && refusedLine.outcome === 'cwd_outside_roots' && refusedLine.verb === '开一个对话' && refusedLine.arg === '/etc', refusedLine);
  await shot('ak-9-audit.png');
  const shutAudit = () => evalJs(`(() => { const b = document.querySelector('#vault-ak-audit .btn-cancel'); if (b) b.click(); return true; })()`), lostWord = () => evalJs(`(() => { const l = document.querySelector('#vault-ak-audit .vw-ak-lost'); return l ? l.textContent : null; })()`);
  const wholeWord = await lostWord(); await shutAudit();
  // row B-574d: lines that no disk took and that memory could not hold are counted in the hub's answer: the window says how many, above the lines it has (the answer's count is the page's here: no disk is filled)
  await evalJs(`(() => { const real = window.fetch; window.__auditLost = real; window.fetch = async (u, ...a) => { const r = await real(u, ...a); if (!/\\/audit(?:\\?|\\/read$)/.test(String(u && u.url || u))) return r; const b = await r.json(); return new Response(JSON.stringify({ ...b, lost: { total: 3, lastAt: Date.now() } }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; const row = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Opener'); row.querySelector('.vw-ak-audit').click(); return true; })()`);
  const lostSaid = await until(`(() => { const l = document.querySelector('#vault-ak-audit .vw-ak-lost'); return l && document.querySelector('#vault-ak-audit .vw-ak-audit-line') ? l.textContent : null; })()`, 8000);
  await evalJs(`(() => { window.fetch = window.__auditLost; return true; })()`); await shutAudit();
  check('审计… says how many lines the storage did not take in time, above the ones it has; and nothing of it where none was lost', wholeWord === null && zhLike('Since the hub started, the audit of all automation keys dropped {n} lines, the last at {when}: the storage did not write them in time — this list may miss some', { as: { n: '3' } }).test(String(lostSaid)), { wholeWord, lostSaid });

  console.log('⑨b2 WHAT ANSWERS IN YOUR PLACE (row B-36ef, 主开发 r18726): on the row, on its page, in the answer of a start and in the chat it opens');
  {
    const RULE = `${SUB}/.claude/settings.local.json 允许不问你就运行任何命令（Bash(*)）。`, WEB = `${SUB}/.claude/settings.local.json 允许不问你就打开任何网页（WebFetch(*)）。`, TAG = `${SUB}/.claude/settings.local.json 允许不问你就用服务器 <img/src=x/onerror=window.asksMark=1> 的任何工具。`, HOOK = `${SUB}/.claude/settings.json 里有一个钩子，可能会替你回答（PreToolUse）。`;
    const unmarked = () => evalJs(`window.asksMark === undefined && !document.querySelector('.vw-ak-asks img, .chat-vs-notice img')`);   // (a name out of a file is a name, never a part of the page)
    await closeWindows(); await openWindow();
    const inOpener = (js) => `(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Opener'); return r ? (${js})(r) : null; })()`;
    const row = await until(inOpener(`(r) => { const l = [...r.querySelectorAll('.vw-ak-asks > *')].map((e) => e.textContent); return l.length ? { l, seen: r.querySelector('.vw-ak-asks').getClientRects().length > 0 } : null; }`), 10000);
    check('the row names the file and the rule that lets it go on without asking; a hook that may answer is no line there', gateOf(row) && gateOf(row.seen) && JSON.stringify(row.l) === JSON.stringify([RULE, WEB, '还有 1 条，见“编辑…”']), row);
    await until(inOpener(`(r) => { r.scrollIntoView({ block: 'center' }); return true; }`)); await shot('ak-9b-row-asks.png');
    await until(inOpener(`(r) => { r.querySelector('.vw-ak-edit').click(); return true; }`));
    const page = await until(`(() => { const b = document.querySelector('#vault-ak-edit .vw-ak-permpart .vw-ak-asks-page'); return b && b.children.length > 1 ? [...b.children].map((e) => e.textContent) : null; })()`, 10000);
    check('编辑…: beside the permission modes both grades, each by its file, the narrow rules as a number, and that a folder below may bring its own', gateOf(page) && gateOf(await unmarked()) && JSON.stringify(page) === JSON.stringify([zhSays('What the files in the folders saved for this key change about that'), RULE, WEB, TAG, HOOK, '那里有 1 条规则，只允许某一个命令或工具。', '里面的子文件夹可能另有自己的文件：每次启动都会说明查到了什么。']), page);
    await evalJs(`(() => { document.querySelector('#vault-ak-edit .vw-ak-asks-page').scrollIntoView({ block: 'center' }); return true; })()`); await shot('ak-9c-page-asks.png');
    await evalJs(`(() => { document.querySelector('#vault-ak-edit .btn-cancel').click(); return true; })()`); await until(`!document.querySelector('#vault-ak-edit')`, 5000);
    const at = await cli(['conversations', 'open', '--key', 'Opener', '--cwd', SUB, '--name', 'asks probe', '--permission', 'default'], { token });
    let opened = null; try { opened = JSON.parse(at.out); } catch { /* said below */ }
    check('the start goes on, and its answer says both grades to the agent, in English', at.code === 0 && gateOf(opened) && gateOf(opened.asks) && opened.asks.looked === 'whole' && opened.asks.allows.length === 3 && JSON.stringify(opened.asks.allows.slice(0, 2)) === JSON.stringify([`${SUB}/.claude/settings.local.json allows every command without asking you (Bash(*)).`, `${SUB}/.claude/settings.local.json allows every web page without asking you (WebFetch(*)).`]) && opened.asks.mayAnswer.length === 1 && opened.asks.narrowRules === 1 && !opened.asks.notLookedAt.length, { code: at.code, opened, err: String(at.err).slice(0, 300) });
    const sid = opened && opened.sessionId, CARD = zhSays('An automation key started this conversation. Files here let some steps go on without asking you, whatever its permission mode says.');
    if (sid) await evalJs(`(app.attachSession(${JSON.stringify(sid)}, 'asks probe', ${JSON.stringify(SUB)}, { mode: 'chat' }), true)`);
    const inChat = async () => until(`(() => { const v = [...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(sid)} && x.chatView) || null; const root = (v && v.chatView.el) || document; const l = [...root.querySelectorAll('.chat-msg.chat-vs-notice')].filter((e) => e.textContent.includes(${JSON.stringify(CARD)})); return l.length ? { n: l.length, lines: [...l[0].querySelectorAll('.chat-text > div')].map((e) => e.innerText), fold: !!l[0].querySelector('details'), marks: l[0].querySelectorAll('.chat-text a, .chat-text em').length } : null; })()`, 15000), card = sid ? await inChat() : null;
    check('…and the chat it opened says once what the file allows, each rule a line in sight as it stands in the file (its stars too), with no word of the hook', gateOf(card) && card.n === 1 && gateOf(await unmarked()) && JSON.stringify(card.lines) === JSON.stringify([RULE, WEB, TAG]) && !card.fold && card.marks === 0, card);
    await shot('ak-9d-chat-asks.png');
    if (sid) { await evalJs(`(app.ws.send({ type: 'kill', sessionId: ${JSON.stringify(sid)} }), true)`); await until(`(() => { for (const [id, w] of app.wm.windows) if (w && w.type !== 'vault' && /asks probe/.test(w.title || '')) app.wm.closeWindow(id); return true; })()`, 3000); }
    // THE TICK BESIDE THOSE LINES (row B-36ef U3): off; on, the same files are asked about all the same, on the page and in the answer of a start
    const pageLines = async () => until(`(() => { const b = document.querySelector('#vault-ak-edit .vw-ak-permpart .vw-ak-asks-page'), i = document.querySelector('#vault-ak-edit .vw-ak-asks-each input'); return b && b.children.length > 1 && i ? { l: [...b.children].map((e) => e.textContent), behind: b.nextElementSibling === i.closest('.vw-ak-asks-each'), on: i.checked } : null; })()`, 10000);
    const saved = async (want) => !!(await untilHere(async () => { const k = (await keysNow()).find((x) => x.name === 'Opener'); return !!k && JSON.stringify(k.limits.asks || null) === JSON.stringify(want); })), editKey = async () => { await until(inOpener(`(r) => { r.querySelector('.vw-ak-edit').click(); return true; }`)); return pageLines(); }, tickEach = async () => { await evalJs(`document.querySelector('#vault-ak-edit .vw-ak-asks-each input').click()`); };
    const off = await editKey(); await tickEach(); await evalJs(`(() => { document.querySelector('#vault-ak-edit .vw-ak-asks-each').scrollIntoView({ block: 'center' }); return true; })()`); await inBoth('ak-9e-tick'); await saveEdit(); const kept = await saved(['each']);
    await closeWindows(); await openWindow(); const on = await editKey(), rowNow = await evalJs(inOpener(`(r) => [...r.querySelectorAll('.vw-ak-asks-allows')].length`)); await evalJs(`(() => { document.querySelector('#vault-ak-edit .vw-ak-asks-page').scrollIntoView({ block: 'center' }); return true; })()`); await inBoth('ak-9f-asked-in-chats');
    // (a rule over a server whose name no server can have is none that a start could name to ask: it stays told as the file has it. This key opens terminals too, and nothing of the tick goes into one: its row warns as before)
    check('right behind the files\' lines stands the tick «也问我», off; saved, the page says that the chats ask about these files all the same and the terminals do not, and the row goes on warning', gateOf(off) && off.behind && !off.on && kept && gateOf(on) && on.on && JSON.stringify(on.l.slice(0, 5)) === JSON.stringify([zhSays('What the files in the folders saved for this key change about that'), TAG, '下面这些文件允许的，在它的对话里仍会问你，在它的终端里不会问：', RULE, WEB]) && rowNow === 2, { off, kept, on, rowNow });
    const each = await cli(['conversations', 'open', '--key', 'Opener', '--cwd', SUB, '--name', 'each probe', '--permission', 'default'], { token }); let said = null; try { said = JSON.parse(each.out); } catch { /* said below */ }
    check('…and the answer of a start names them as asked about, not as allowed', each.code === 0 && gateOf(said) && gateOf(said.asks) && said.asks.asksEach === true && said.asks.allows.length === 1 && /onerror/.test(said.asks.allows[0]) && (said.asks.askedAnyway || []).length === 2, { code: each.code, said, err: String(each.err).slice(0, 300) });
    if (said && said.sessionId) await evalJs(`(app.ws.send({ type: 'kill', sessionId: ${JSON.stringify(said.sessionId)} }), true)`);
    await tickEach(); await saveEdit(); check('the tick taken away: as before', await saved(null));
    // …and one that opens chats alone warns of nothing that they ask about
    const bw = await api('POST', '/api/automation/keys', { name: 'Chats alone', scopes: ['conversations.open'], limits: { cwdRoots: [SUB], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'], asks: ['each'] } }), bwid = ((bw.json || {}).key || {}).id, inAlone = (body) => `(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Chats alone'); return r ? (${body})(r) : false; })()`;
    await closeWindows(); await openWindow(); const warned = await until(inAlone(`(r) => { const l = [...r.querySelectorAll('.vw-ak-asks-allows')].map((e) => e.textContent); return l.length ? l : false; }`), 10000); await until(inAlone(`(r) => { r.querySelector('.vw-ak-edit').click(); return true; }`), 5000); const alone = await pageLines(); await evalJs(`(() => { document.querySelector('#vault-ak-edit .vw-ak-asks-page').scrollIntoView({ block: 'center' }); return true; })()`); await inBoth('ak-9g-chats-alone');
    check('a key that opens chats alone: its row warns of none that they ask about, and its page says that you are asked all the same', JSON.stringify(warned) === JSON.stringify([TAG]) && gateOf(alone) && alone.on && JSON.stringify(alone.l.slice(0, 5)) === JSON.stringify([zhSays('What the files in the folders saved for this key change about that'), TAG, '在它的对话里，下面这些文件允许的，仍会问你：', RULE, WEB]), { warned, alone });
    await evalJs(`(() => { document.querySelector('#vault-ak-edit .btn-cancel').click(); return true; })()`); await until(`!document.querySelector('#vault-ak-edit')`, 5000); await api('POST', `/api/automation/keys/${bwid}/revoke`, {});
    // a key that resumes and does not open has the tick on its page, beside the modes: a Save sends it
    const rs = await api('POST', '/api/automation/keys', { name: 'Resumer', scopes: ['conversations.resume'], limits: { cwdRoots: [SUB], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] } }), rid = ((rs.json || {}).key || {}).id; await closeWindows(); await openWindow();
    const inRow = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Resumer'); if (!r) return false; r.querySelector('.vw-ak-edit').click(); return true; })()`, 10000); await until(visible('#vault-ak-edit .vw-ak-asks-each'), 5000); await tickEach(); await saveEdit();
    const itsOwn = await untilHere(async () => { const k = (await keysNow()).find((x) => x.id === rid); return k && k.limits.asks; }); check('a key that only resumes: the tick is there, and saved', !!inRow && JSON.stringify(itsOwn) === JSON.stringify(['each']), { inRow, itsOwn }); await api('POST', `/api/automation/keys/${rid}/revoke`, {});
    // THE PAGE ASKS FOR ONE KEY AT A TIME (主开发 r18817): each such request is held here until the leg lets it go, so no clock has a say
    const queued = []; for (const n of [1, 2, 3, 4]) { const m = await api('POST', '/api/automation/keys', { name: `Queue ${n}`, scopes: ['conversations.open'], limits: { cwdRoots: [SUB], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] } }); queued.push(((m.json || {}).key || {}).id); }
    await closeWindows();
    await evalJs(`(() => { const real = window.fetch, A = window.asksAsked = { ids: [], held: [], free: false, real }; window.fetch = (u, ...a) => { const m = /\\/api\\/automation\\/keys\\/([^/]+)\\/asks(?:\\/read)?$/.exec(String(u)); if (!m) return real(u, ...a); A.ids.push(decodeURIComponent(m[1])); return A.free ? real(u, ...a) : new Promise((go) => A.held.push(go)).then(() => real(u, ...a)); }; return true; })()`);
    await openWindow();
    const rowsNow = `[...document.querySelectorAll(${JSON.stringify(ROW)})].filter((r) => /^Queue /.test((r.querySelector('.vw-label') || {}).textContent)).map((r) => r.querySelector('.vw-label').textContent)`, asksNow = () => evalJs('({ ids: window.asksAsked.ids.slice(), held: window.asksAsked.held.length })');
    const names = await until(`(() => { const l = ${rowsNow}; return l.length === 4 && window.asksAsked.ids.length ? l : null; })()`, 10000), first = await asksNow(), last = names ? names[3] : 'Queue 4', lastId = queued[Number(last.slice(6)) - 1];
    await evalJs(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === ${JSON.stringify(last)}); r.querySelector('.vw-ak-edit').click(); return true; })()`); await until(visible('#vault-ak-edit .vw-ak-asks-page'), 5000);
    const waiting = await asksNow(), saysSo = await evalJs(`document.querySelector('#vault-ak-edit .vw-ak-asks-page').textContent`); await evalJs('(() => { window.asksAsked.held.shift()(); return true; })()'); await until('window.asksAsked.ids.length > 1', 10000); const next = await asksNow();
    await evalJs('(() => { const A = window.asksAsked; A.free = true; for (const go of A.held.splice(0)) go(); return true; })()');
    const drawn = await until(`(() => { const A = window.asksAsked, l = [...document.querySelectorAll(${JSON.stringify(ROW)})].filter((r) => /^Queue /.test((r.querySelector('.vw-label') || {}).textContent)).map((r) => (r.querySelector('.vw-ak-asks > *') || {}).textContent); return l.length === 4 && l.every((x) => x === ${JSON.stringify(RULE)}) && document.querySelector('#vault-ak-edit .vw-ak-asks-page').children.length > 1 ? { l, twice: A.ids.length - new Set(A.ids).size } : null; })()`, 15000);
    check('a list of keys asks the hub for one key at a time, the one whose page is opened goes before the rest, and in the end each has its lines, asked for once', gateOf(names) && first.ids.length === 1 && first.held === 1 && waiting.ids.length === 1 && saysSo === '正在读它那些文件夹里的文件允许什么…' && next.ids.length === 2 && next.ids[1] === lastId && gateOf(drawn) && drawn.twice === 0, { names, first, waiting, saysSo, next, lastId, drawn });
    await evalJs(`(() => { window.fetch = window.asksAsked.real; delete window.asksAsked; document.querySelector('#vault-ak-edit .btn-cancel').click(); return true; })()`); await until(`!document.querySelector('#vault-ak-edit')`, 5000); for (const id of queued) await api('POST', `/api/automation/keys/${id}/revoke`, {});
  }

  console.log('⑨c 「所有路径」 (lane key-folder-picker-all) — mint it, the record, the row, the first-use card, 编辑… round trip');
  await closeWindows(); await openWindow();
  await clickWait('.vw-ak-mint');
  await until(visible('#vault-ak-mint'), 5000);
  await typeInto('#vault-ak-mint .vw-ak-name', 'Anywhere');
  await evalJs(`document.querySelector('#vault-ak-mint input[value="conversations.open"]').click()`);
  await until(visible('#vault-ak-mint .vw-ak-limwrap'), 3000);
  await evalJs(`document.querySelector('#vault-ak-mint .vw-ak-allpaths input').click()`);
  check('所有路径 picked ⇒ the folder browser is gone (absent, never greyed)', !(await evalJs(visible('#vault-ak-mint .vw-ak-some'))) && !(await evalJs(visible('#vault-ak-mint .vw-ak-add-root'))));
  await evalJs(`document.querySelector('#vault-ak-mint .vw-ak-acct-any input').click()`);
  await evalJs(`document.querySelector('#vault-ak-mint .vw-ak-perms input[value="acceptEdits"]').click()`);   // the folder's own setting (acceptEdits) — so the card is asked, not refused
  await shot('ak-10-mint-allpaths.png');
  await click('.vw-ak-mint-go'); await formGone('#vault-ak-mint');
  const anyRow = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Anywhere'); const f = r && r.querySelector('.vw-ak-limits-line .vw-ak-lim'); return f ? { text: f.textContent, red: f.classList.contains('vw-ak-allpaths'), title: f.title } : null; })()`, 10000);
  const anyKey = (await keysNow()).find((k) => k.name === 'Anywhere');
  check('所有路径 ⇒ the hub\'s record holds exactly ["/"]', gateOf(anyKey) && JSON.stringify(anyKey.limits.cwdRoots) === '["/"]', anyKey && anyKey.limits);
  check('…and the row says 「文件夹: 所有路径」 (red, its title) — never a bare /', gateOf(anyRow) && anyRow.text === '文件夹: 所有路径' && gateOf(anyRow.red) && anyRow.title === zhSays('Any folder on this VibeSpace, including your home'), anyRow);
  await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Anywhere'); if (!r) return false; r.scrollIntoView({ block: 'center' }); return true; })()`);
  await shot('ak-11-row-allpaths.png');
  // the first-use card says 所有路径 (the conversation asks to open with the key — no grant yet)
  const anyCall = cli(['conversations', 'open', '--key', 'Anywhere', '--cwd', CWD, '--name', 'anywhere probe'], { token });
  await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`);
  const anyCard = await until(`(() => { const it = [...document.querySelectorAll('#user-todos-popup .ut-item')].find((x) => x.querySelector('.ut-hub-deny') && /Anywhere/.test((x.querySelector('.ut-text') || {}).textContent || '')); return it ? { text: it.querySelector('.ut-text').textContent, plan: (it.querySelector('.ut-proposal-plan') || {}).textContent || '' } : null; })()`, 20000);
  check('the first-use card of an all-paths key says 「这把 key 的文件夹：所有路径」', gateOf(anyCard) && gateOf(anyCard.plan.includes(zhSays('The key\'s folders: all paths — any folder on this VibeSpace.'))) && verdictOf(anyCard.plan.includes(zhSays('This call would open "{name}" in {cwd}.', { cwd: CWD, name: 'anywhere probe' }))), anyCard);
  await shot('ak-12-card-allpaths.png');
  await sleep(1100);   // the press-arm
  const denyAt = await evalJs(`(() => { const it = [...document.querySelectorAll('#user-todos-popup .ut-item')].find((x) => x.querySelector('.ut-hub-deny') && /Anywhere/.test((x.querySelector('.ut-text') || {}).textContent || '')); const b = it && it.querySelector('.ut-hub-deny'); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (denyAt) { await sleep(300); await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: denyAt.x, y: denyAt.y, button: 'left', clickCount: 1 }); await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: denyAt.x, y: denyAt.y, button: 'left', clickCount: 1 }); }
  const anyRes = await Promise.race([anyCall, sleep(70000).then(() => ({ code: 'timeout' }))]);
  check('拒绝 ⇒ the open is refused (ask_denied) — nothing opened', anyRes.code === 1 && verdictOf(/\((ask_denied|ask_expired)\)/.test(anyRes.err)), anyRes);
  // 编辑… round trip: 所有路径 ⇒ one folder 及子文件夹 ⇒ 所有路径
  const anyEdit = async () => { await closeWindows(); await openWindow(); return until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Anywhere'); const b = r && r.querySelector('.vw-ak-edit'); if (!b) return false; b.click(); return true; })()`, 10000); };
  await anyEdit();
  const e1 = await until(`(() => { const d = document.querySelector('#vault-ak-edit'); const a = d && d.querySelector('.vw-ak-allpaths input'); return a ? { all: a.checked, browser: (() => { const x = d.querySelector('.vw-ak-some'); const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; })() } : null; })()`, 8000);
  check('编辑… opens on 所有路径 (picked, no browser)', gateOf(e1) && gateOf(e1.all) && !e1.browser, e1);
  await evalJs(`document.querySelector('#vault-ak-edit .vw-ak-somepaths input').click()`);
  await addFolder('#vault-ak-edit', SUB, '所有路径 ⇒ 只有这些文件夹');
  await saveEdit();
  const toSome = await untilHere(async () => { const k = (await keysNow()).find((x) => x.name === 'Anywhere'); return k && k.limits.cwdRoots[0] === SUB ? k.limits.cwdRoots : null; });
  const someLine = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Anywhere'); const f = r && r.querySelector('.vw-ak-limits-line .vw-ak-lim'); return f && f.textContent !== '文件夹: 所有路径' ? { text: f.textContent, red: f.classList.contains('vw-ak-allpaths') } : null; })()`, 10000);
  check('只有这些文件夹 + one folder ⇒ the record holds exactly it; the row says 「… 及子文件夹」 (not red)', JSON.stringify(toSome) === JSON.stringify([SUB]) && gateOf(someLine) && someLine.text === `文件夹: ${SUB} 及子文件夹` && !someLine.red, { toSome, someLine });
  await anyEdit();
  check('编辑… again: 只有这些文件夹 picked, its folder chip there', !!(await until(`(() => { const d = document.querySelector('#vault-ak-edit'); return !!d && d.querySelector('.vw-ak-somepaths input').checked && !!d.querySelector('.vw-ak-root[data-root="${SUB}"]'); })()`, 8000)));
  await evalJs(`document.querySelector('#vault-ak-edit .vw-ak-allpaths input').click()`);
  await saveEdit();
  const backAll = await untilHere(async () => { const k = (await keysNow()).find((x) => x.name === 'Anywhere'); return k && k.limits.cwdRoots[0] === '/' ? k.limits.cwdRoots : null; });
  check('…所有路径 again ⇒ exactly ["/"] (the round trip)', JSON.stringify(backAll) === '["/"]', backAll);
  // B-1217 (5) ALSO: THE FIRST LISTING HELD — the picker's own answer comes late on purpose: a folder typed while it is on its way
  // keeps the typed words when it comes (the late answer wrote its own folder over them, and 加入 added that one to the key's limits)
  {
    const heldIds = [], HELD = '/held-listing';
    const onPaused = (d) => { try { const m = JSON.parse(d); if (m.method === 'Fetch.requestPaused') heldIds.push(m.params.requestId); } catch { /* not ours */ } };
    await closeWindows(); await openWindow();
    sock.on('message', onPaused);
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/files*', requestStage: 'Request' }] });
    let n = 0, landed = false, field = null;
    try {
      await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Anywhere'); const b = r && r.querySelector('.vw-ak-edit'); if (!b) return false; b.click(); return true; })()`, 10000);
      for (const t0 = Date.now(); !heldIds.length && Date.now() - t0 < HANG_MS;) await sleep(50);
      await clickWait('#vault-ak-edit .vw-ak-somepaths input');
      await typePath('#vault-ak-edit', SUB);
      n = heldIds.length;
      if (!n) console.log(`    (the first listing was never seen held in ${HANG_MS / 1000} s — the leg below judges what came)`);
      for (const id of heldIds.splice(0)) await cdp('Fetch.fulfillRequest', { requestId: id, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify({ path: HELD, items: [{ name: 'came-late', isDirectory: true }] })).toString('base64') });
    } finally { await cdp('Fetch.disable').catch(() => {}); sock.off('message', onPaused); }
    landed = !!(await until(`!!document.querySelector('#vault-ak-edit .vw-ak-dir[data-path="${HELD}/came-late"]')`, 8000));
    field = await evalJs(`(document.querySelector('#vault-ak-edit .vw-ak-path') || {}).value`);
    check('a folder typed while the browser\'s first listing is held keeps the typed words when that listing comes (its folders drawn below)', n > 0 && gateOf(landed) && field === SUB, { held: n, landed, field });
    await clickWait('#vault-ak-edit .vw-ak-add-root');
    const chips = await until(`(() => { const c = [...document.querySelectorAll('#vault-ak-edit .vw-ak-root')].map((x) => x.dataset.root); return c.length ? c : null; })()`, 8000);
    check('…and 加入 adds the typed folder, never the late listing\'s', JSON.stringify(chips) === JSON.stringify([SUB]), chips);
    await evalJs(`(() => { const b = document.querySelector('#vault-ak-edit .dialog-close'); if (b) b.click(); return true; })()`);
    await until(`(() => { const b = [...document.querySelectorAll('#vault-ak-edit .dialog-unsaved button')].find((x) => x.textContent.trim() === '放弃'); if (!b) return false; b.click(); return true; })()`, 5000);
    check('…放弃 leaves the key on 所有路径 (nothing written)', !!(await until(`!document.querySelector('#vault-ak-edit')`, 5000)) && JSON.stringify(((await keysNow()).find((x) => x.name === 'Anywhere') || { limits: {} }).limits.cwdRoots) === '["/"]');
  }
  check('no greyed control anywhere in the automation section or its dialogs', (await evalJs(`document.querySelectorAll('.vw-row[data-store="automation"] [disabled], .vw-ak [disabled], .vw-ak-dialog [disabled]').length`)) === 0);

  console.log('⑪ MANY GRANTS — the row stays short (lane vault-key-row-compact — the owner 2026-10-21 05:4xZ: 「授权很多的时候，这个界面需要优化一下」)');
  // THE CAPS (1280×800): the row with its grants FOLDED — one head line + the limits line + 技术细节; OPENED — + the bounded list
  // (about five rows, a filter, the cleanup door). The base row with the same twelve grants stacks a chip per grant and lists every
  // permission mode: taller than the folded cap (the RED control runs this leg on the base tree)
  const CAP_FOLDED = 120, CAP_OPEN = 400;
  await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && !p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); for (const t of document.querySelectorAll('.toast')) t.remove(); return true; })()`);
  const kc = ((await api('GET', '/api/automation/keys')).json || {}).limitChoices || {};
  const ALL_PERMS = [...new Set((kc.permissionModes || []).map((r) => r.value))];
  const ALL_VERBS = ['conversations.open', 'conversations.rename', 'conversations.bind', 'conversations.end', 'conversations.resume', 'groups.invite', 'conversations.status', 'conversations.archive', 'conversations.list', 'jobs.wakeGrant', 'feedback.handled', 'feedback.list'];   // every verb of the closed table (the manager design's piece 4: + conversations.resume; lane conversation-facts: + conversations.list)
  const fleet = await api('POST', '/api/automation/keys', { name: 'Fleet', scopes: ALL_VERBS, limits: { cwdRoots: ['/'], accounts: 'any', permissionModes: ALL_PERMS, models: 'any', modes: ['chat', 'terminal'] } });
  const FLEET = fleet.json && fleet.json.key && fleet.json.key.id;
  const GROUP_NAMES = ['ops', 'web', 'data', 'infra', 'docs', 'qa', 'ml', 'sec'].map((x, i) => `岗位 ${String(i + 1).padStart(2, '0')} ${x}`);
  const groupIds = [];
  for (const title of GROUP_NAMES) { const r = await api('POST', '/api/tasks', { title }); if (r.json && r.json.task) groupIds.push(r.json.task.id); }
  const ENDED = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
  const us = ((await api('GET', '/api/user-state')).json) || {};
  await api('PATCH', '/api/user-state', { customNames: { ...(us.customNames || {}), [`claude:${ENDED[0]}`]: '旧车道 alpha' } });   // the sidebar kept one ended conversation's name
  const FROW = `[...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Fleet')`;
  // THE MEASURES (the report's before / after — this leg runs on the base tree too): the row's height with its grants as the
  // window first draws them, in the default 980-px window (1280×800) and on a phone (390×844), with 2 grants and then with 12
  const rowH = `(() => { const r = ${FROW}; if (!r) return null; r.scrollIntoView({ block: 'start' }); return Math.round(r.getBoundingClientRect().height); })()`;
  const measure = async () => {
    await closeWindows(); await openWindow();
    const desk = await until(rowH, 10000);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await load(); await openWindow();
    const phone = await until(rowH, 10000);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await load(); await openWindow();
    return { desk, phone };
  };
  const gr2 = await api('POST', `/api/automation/keys/${FLEET}/grants`, { subjects: [`group:${groupIds[0]}`, `session:${LIVE_SID}`] });
  const H2 = await measure();
  const gr = await api('POST', `/api/automation/keys/${FLEET}/grants`, { subjects: [...groupIds.slice(1).map((g) => `group:${g}`), ...ENDED.map((c) => `session:${c}`)] });
  const H12 = await measure();
  console.log(`  · measured: the row with 2 grants — ${H2.desk} px (980-px window) / ${H2.phone} px (phone 390×844); with 12 grants — ${H12.desk} px / ${H12.phone} px`);
  check('the fixture: a key holding every verb and every limit unrestricted (all paths, any account, EVERY permission mode, any model, chat + terminal) granted to 2, then to 12 — 8 Task Groups, the live conversation, 3 conversations that ended',
    !!FLEET && ALL_PERMS.length >= 5 && groupIds.length === 8 && gateOf(gr2.json) && gateOf(gr2.json.added) && gr2.json.added.length === 2 && gateOf(gr.json) && gateOf(gr.json.added) && gr.json.added.length === 10, { FLEET, perms: ALL_PERMS.length, groups: groupIds.length, gr: gr.json });
  check(`the row does not grow with its grants: 12 grants draw it no taller than 2 (desk ${H2.desk} → ${H12.desk} px, phone ${H2.phone} → ${H12.phone} px)`, !!H2.desk && H12.desk === H2.desk && !!H2.phone && H12.phone === H2.phone, { H2, H12 });
  await closeWindows(); await openWindow();
  const m0 = await until(`(() => { const r = ${FROW}; if (!r) return null; r.scrollIntoView({ block: 'start' }); const txt = r.innerText; return { h: Math.round(r.getBoundingClientRect().height), enumerated: [${JSON.stringify(zhSays('Allow everything, never ask').split('，')[0])}, '只做计划', '跑命令前问', '只看，不改'].filter((w) => txt.includes(w)), grantsShown: [...r.querySelectorAll('[data-subject]')].filter((x) => x.getBoundingClientRect().height > 0).length }; })()`, 10000);
  await shot('ak-13-many-folded.png');
  check(`THE ROW WITH 12 GRANTS IS SHORT: folded, ≤ ${CAP_FOLDED} px tall at 1280×800 (no grant drawn until 「授权给 12 个」 opens them)`, !!m0 && m0.h <= CAP_FOLDED && m0.grantsShown === 0, m0);
  check('…and it never enumerates the permission modes (every mode allowed ⇒ 任何; the names only in the title)', !!m0 && m0.enumerated.length === 0, m0 && m0.enumerated);
  const head = await evalJs(`(() => { const r = ${FROW}; if (!r) return null; const l = r.querySelector('.vw-ak-limits-line'); const perm = l && l.querySelector('[data-field="permissionModes"]'); return { verbs: (r.querySelector('.vw-ak-verbs-chip') || {}).textContent || null, grants: (r.querySelector('.vw-ak-grants-chip') || {}).textContent || null, line: l ? l.innerText.replace(/\\s+/g, ' ').trim() : null, lineH: l ? Math.round(l.getBoundingClientRect().height) : 0, permTitle: perm ? perm.title : null, meta: !!r.querySelector('.vw-meta'), used: (r.querySelector('.vw-used') || {}).textContent, scopesLine: !!r.querySelector('.vw-ak-scopes') }; })()`);
  check('THE HEAD counts: 「12 个动作」 · 「授权给 12 个」 · 从未使用 — no run-on verbs line, no meta line (the kind is the chip)', !!head && head.verbs === '12 个动作' && head.grants === '授权给 12 个' && head.used === '从未使用' && !head.meta && !head.scopesLine, head);
  check('THE LIMITS in ONE line of words: 「文件夹: 所有路径 · 账号: 任何 · 权限模式: 任何 · 模型: 任何 · 模式: 任何」 (one visual line); 权限模式\'s title names every mode', !!head && head.line === '文件夹: 所有路径 · 账号: 任何 · 权限模式: 任何 · 模型: 任何 · 模式: 任何' && head.lineH <= 22 && gateOf(/照程序自己的设置/.test(head.permTitle || '')) && verdictOf(new RegExp(String.raw` / ${zhLike('Allow everything, never ask').source}`).test(head.permTitle || '')), head);
  // the head in lines: the distinct rows the name, the chips, the last use and the doors sit on (the default 980-px window: two — name · chips · last use, then the doors; maximized: ONE)
  const headLines = `(() => { const r = ${FROW}; const items = [r.querySelector('.vw-label'), ...r.querySelectorAll('.vw-chips > *'), r.querySelector('.vw-used'), ...r.querySelectorAll('.vw-act .vw-btn:not([hidden])')].filter(Boolean); const mids = items.map((e) => { const q = e.getBoundingClientRect(); return Math.round(q.top + q.height / 2); }).sort((a, b) => a - b); return { lines: mids.filter((m, i) => i === 0 || m - mids[i - 1] > 12).length, h: Math.round(r.getBoundingClientRect().height), w: Math.round(r.getBoundingClientRect().width) }; })()`;
  const hl980 = await evalJs(headLines);
  await evalJs(`(() => { for (const [id, w] of app.wm.windows) if (w && w.type === 'vault' && !w.isMaximized) app.wm.toggleMaximize(id); return true; })()`);
  await sleep(400);
  const hlMax = await until(`(() => { const x = ${headLines}; return x && x.w > 900 ? x : null; })()`, 5000);
  await shot('ak-13b-many-maximized.png');
  await evalJs(`(() => { for (const [id, w] of app.wm.windows) if (w && w.type === 'vault' && w.isMaximized) app.wm.toggleMaximize(id); return true; })()`);
  await sleep(400);
  console.log(`  · measured: the head — ${hl980 && hl980.lines} line(s), the row ${hl980 && hl980.h} px (980-px window); maximized ${hlMax && hlMax.lines} line(s), ${hlMax && hlMax.h} px`);
  check('THE HEAD: two lines in the default 980-px window (name · kind · 12 个动作 · 授权给 12 个 · last use, then 显示 and the doors); ONE line in a maximized window', !!hl980 && hl980.lines === 2 && !!hlMax && hlMax.lines === 1 && hlMax.h <= CAP_FOLDED, { hl980, hlMax });
  if (!(head && head.grants)) check('the head has its 「授权给 N 个」 chip (the legs below need it)', false);
  else {
    await evalJs(`(() => { const r = ${FROW}; const open = r.querySelector('.vw-ak-gfold'); if (open && open.hidden) r.querySelector('.vw-ak-grants-chip').click(); return true; })()`);
    const g1 = await until(`(() => { const r = ${FROW}; const f = r && r.querySelector('.vw-ak-gfold'); if (!f || f.hidden) return null; const l = f.querySelector('.vw-ak-glist'); const rows = [...l.querySelectorAll('.vw-ak-g')]; return { expanded: r.querySelector('.vw-ak-grants-chip').getAttribute('aria-expanded'), order: rows.map((x) => x.dataset.subject), names: rows.map((x) => x.querySelector('.vw-ak-gname').textContent), states: rows.map((x) => (x.querySelector('.vw-ak-gstate') || {}).textContent || ''), ended: rows.filter((x) => x.classList.contains('vw-ak-g-ended')).length, ch: l.clientHeight, sh: l.scrollHeight, rowH: Math.round(rows[0].getBoundingClientRect().height), filter: !!f.querySelector('.vw-ak-gfilter'), n: (f.querySelector('.vw-ak-ended-n') || {}).textContent, prune: (f.querySelector('.vw-ak-prune') || {}).textContent, h: Math.round(r.getBoundingClientRect().height) }; })()`, 8000);
    await shot('ak-14-many-open.png');
    console.log(`  · measured: the row with its 12 grants OPENED — ${g1 && g1.h} px (the list ${g1 && g1.ch} px of ${g1 && g1.sh} px, rows ${g1 && g1.rowH} px)`);
    const ord = g1 && g1.order;
    check('「授权给 12 个」 opens the grants IN PLACE (aria-expanded): one row per grant — the 8 Task Groups by name, then the live conversation (运行中), then the 3 ended ones (dim, 已结束) — each by name',
      !!g1 && g1.expanded === 'true' && ord.length === 12 && gateOf(ord.slice(0, 8).every((x) => x.startsWith('group:'))) && g1.names.slice(0, 8).join('|') === GROUP_NAMES.join('|') && ord[8] === `session:${LIVE_SID}` && g1.states[8] === '运行中' && gateOf(ENDED.every((c) => ord.slice(9).includes(`session:${c}`))) && g1.ended === 3 && verdictOf(g1.states.slice(9).every((x) => x === '已结束')), g1);
    check('an ended conversation is named by what the sidebar kept (旧车道 alpha), else its id shortened to 8 characters — never a raw id', !!g1 && gateOf(g1.names.includes('旧车道 alpha')) && verdictOf(ENDED.slice(1).every((c) => g1.names.includes(`${c.slice(0, 8)}…`))), g1 && g1.names);
    check(`THE LIST IS BOUNDED: about five rows show and the rest SCROLL inside the row (client ${g1 && g1.ch} px < content ${g1 && g1.sh} px); the opened row stays ≤ ${CAP_OPEN} px`, !!g1 && g1.ch <= g1.rowH * 5.5 && g1.sh > g1.ch + g1.rowH && g1.h <= CAP_OPEN, g1);
    check('past eight grants a filter box appears; the ended ones get ONE door 「清理已结束的授权」 with their count (3) beside it', !!g1 && gateOf(g1.filter) && g1.prune === '清理已结束的授权' && g1.n === '3', g1);
    const filt = async (q) => { await evalJs(`(() => { const i = ${FROW}.querySelector('.vw-ak-gfilter'); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`); return evalJs(`(() => { const f = ${FROW}.querySelector('.vw-ak-gfold'); const none = f.querySelector('.vw-ak-gnone'); return { shown: [...f.querySelectorAll('.vw-ak-g')].filter((x) => !x.hidden).map((x) => x.querySelector('.vw-ak-gname').textContent), none: none.hidden ? null : none.textContent }; })()`); };
    const fa = await filt('岗位 03'), fb = await filt('zzz'), fc = await filt('已结束'), fd = await filt('');
    check('the filter narrows the list by name (岗位 03 ⇒ one Task Group), says when nothing matches, finds the ended ones by 已结束; cleared ⇒ all 12', fa.shown.join() === GROUP_NAMES[2] && fb.shown.length === 0 && fb.none === zhSays('No grant matches “{q}”', { q: 'zzz' }) && fc.shown.length === 3 && fd.shown.length === 12 && fd.none === null, { fa, fb, fc, fd });
    await evalJs(`${FROW}.querySelector('.vw-ak-prune').click()`);
    const after = await untilHere(async () => { const k = (await keysNow()).find((x) => x.id === FLEET); return k && k.grants.length === 9 ? k : null; });
    const pruned = await auditLines((l) => l.verb === 'key.prune' && l.key === FLEET);
    check('清理已结束的授权 takes back EXACTLY the 3 ended grants — the 8 Task Groups and the live conversation stay; ONE audit line names what went', !!after && gateOf(after.grants.every((g) => !ENDED.some((c) => g.subject === `session:${c}`))) && gateOf(after.grants.some((g) => g.subject === `session:${LIVE_SID}`)) && after.grants.filter((g) => g.subject.startsWith('group:')).length === 8
      && pruned.length === 1 && gateOf(ENDED.every((c) => pruned[0].note.includes(c))) && verdictOf(/^took back 3 grants to ended conversations: /.test(pruned[0].note)), { after: after && after.grants.map((g) => g.subject), pruned });
    const g2 = await until(`(() => { const r = ${FROW}; const f = r && r.querySelector('.vw-ak-gfold'); const c = r && r.querySelector('.vw-ak-grants-chip'); return c && c.textContent === '授权给 9 个' ? { open: !f.hidden, expanded: c.getAttribute('aria-expanded'), prune: !!f.querySelector('.vw-ak-prune'), rows: f.querySelectorAll('.vw-ak-g').length, filter: !!f.querySelector('.vw-ak-gfilter') } : null; })()`, 10000);
    check('…the row says 「授权给 9 个」, the cleanup door is gone, and the list STAYS open (remembered per key for this page)', !!g2 && gateOf(g2.open) && g2.expanded === 'true' && !g2.prune && g2.rows === 9 && verdictOf(g2.filter), g2);
    // the verbs: 「12 个动作」 ⇒ a popover grouped by family, 编辑… beside
    await evalJs(`${FROW}.querySelector('.vw-ak-verbs-chip').click()`);
    const vp = await until(`(() => { const p = document.querySelector('.vw-ak-verbs-pop'); if (!p || !p.getBoundingClientRect().height) return null; return { fams: [...p.querySelectorAll('.vw-ak-vfam')].map((f) => f.querySelector('.vw-ak-vfam-name').textContent + ':' + f.querySelectorAll('.vw-ak-vrow').length).join('|'), first: (p.querySelector('.vw-ak-vrow') || {}).textContent, edit: (p.querySelector('.vw-ak-vedit') || {}).textContent }; })()`, 5000);
    await shot('ak-15-verbs.png');
    check('「12 个动作」 opens the verbs as a popover grouped by family — 对话 8 · Agent 群组 1 · 后台工作 1 · 反馈 2 (a billed verb says so) — with 编辑… beside', !!vp && vp.fams === `对话:8|${zhSays('Agent groups')}:1|后台工作:1|反馈:2` && vp.first === '开一个对话 （会开始一个计费回合）' && vp.edit === '编辑…', vp);
    await evalJs(`document.querySelector('.vw-ak-verbs-pop .vw-ak-vedit').click()`);
    check('…its 编辑… opens the key\'s edit dialog (the popover closes)', !!(await until(`!!document.querySelector('#vault-ak-edit') && !document.querySelector('.vw-ak-verbs-pop')`, 5000)) && (await textOf('#vault-ak-edit h3')) === zhSays('Edit "{name}"', { name: 'Fleet' }));
    // lane dialog-unsaved-guard (B-bc31): 编辑… closing with an unsaved change ASKS — a clean ✕ closes at once; a verb taken
    // away + ✕ ⇒ the in-place sheet «有未保存的更改» (继续编辑 / 放弃 / 保存); Esc on it returns; 放弃 writes nothing; Esc on
    // the dialog asks; 保存 writes the dialog's own Save (the hub's key loses the verb); the verb back through 保存
    const UK = '#vault-ak-edit';
    const ust = `(() => { const o = document.querySelector('${UK}'); const sh = o && o.querySelector('.dialog-unsaved'); const cb = o && o.querySelector('${UK} input[value="feedback.list"]'); return { open: !!o, sheet: !!sh, words: sh ? sh.querySelector('.dialog-unsaved-words').textContent : null, buttons: sh ? [...sh.querySelectorAll('button')].map((b) => b.textContent.trim()) : [], on: cb ? cb.checked : null }; })()`;
    const uact = async (js) => { await evalJs(`(() => { ${js}; return true; })()`); await sleep(250); return evalJs(ust); };
    const fleetHas = async (v) => ((await keysNow()).find((x) => x.id === FLEET) || { scopes: [] }).scopes.includes(v);
    // (row B-acf4: opened from the row as the hub's key is now, else its Save is one over a former key)
    const uopen = async () => { for (const t0 = Date.now(); Date.now() - t0 < HANG_MS;) { await evalJs(`(() => { const r = ${FROW}; if (r) r.querySelector('.vw-ak-edit').click(); return true; })()`); const s = await until(`(() => { const s = ${ust}; return s.open && s.on !== null ? s : null; })()`, 8000); if (!s || s.on === (await fleetHas('feedback.list'))) return s; await evalJs(`document.querySelector('${UK} .dialog-close').click()`); await sleep(150); } return null; };
    const UX = `document.querySelector('${UK} .dialog-close').click()`;
    const UB = (w) => `[...document.querySelectorAll('${UK} .dialog-unsaved button')].find((b) => b.textContent.trim() === ${JSON.stringify(w)}).click()`;
    const UESC = (sel) => `document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))`;
    const u0 = await uact(UX);
    check('UNSAVED: 编辑… with nothing changed closes on ✕ at once (no question)', !u0.open, u0);
    const u1 = await uopen();
    const u2 = await uact(`document.querySelector('${UK} input[value="feedback.list"]').click(); ${UX}`);
    await shot('ak-18-unsaved-sheet.png');
    check('UNSAVED: a verb taken away + ✕ ⇒ the dialog STAYS and asks in place «有未保存的更改» · 继续编辑 / 放弃 / 保存', !!u1 && gateOf(u2.open) && gateOf(u2.sheet) && u2.words === '有未保存的更改' && u2.buttons.join('|') === '继续编辑|放弃|保存' && u2.on === false, { u1, u2 });
    const u3 = await uact(UESC(`${UK} .dialog-unsaved-save`));
    check('UNSAVED: Esc on the sheet = 继续编辑 (the dialog and the change stay)', gateOf(u3.open) && !u3.sheet && u3.on === false, u3);
    const u4 = await uact(`${UX}; ${UB('放弃')}`);
    check('UNSAVED: 放弃 closes and writes nothing (the key still holds 读 agent 未处理的反馈)', !u4.open && (verdictOf(await fleetHas('feedback.list'))), u4);
    await uopen();
    const u5 = await uact(`document.querySelector('${UK} input[value="feedback.list"]').click(); ${UESC(`${UK} input[value="feedback.list"]`)}`);
    check('UNSAVED: Esc on the dialog with the change ⇒ the same question', gateOf(u5.open) && verdictOf(u5.sheet), u5);
    await uact(UB('保存'));
    await formGone(UK);   // …and only then the hub's record is read: the form goes when the Save is answered
    const dropped = !(await fleetHas('feedback.list'));
    const u6 = await evalJs(ust);
    check('UNSAVED: 保存 on the sheet runs the dialog\'s own Save — the hub\'s key no longer holds the verb, the dialog closed', gateOf(dropped) && !u6.open, { u6, dropped });
    await uopen();
    await evalJs(`(() => { document.querySelector('${UK} input[value="feedback.list"]').click(); document.querySelector('${UK} .vw-ak-edit-save').click(); return true; })()`);
    await formGone(UK); const back = await fleetHas('feedback.list');
    check('UNSAVED teardown: the verb back through the dialog\'s own 保存', gateOf(back) && !!(await until(`!document.querySelector('${UK}')`, 5000)));
    await evalJs(`(() => { const r = ${FROW}; if (r) r.querySelector('.vw-ak-verbs-chip').click(); return true; })()`);
    await until(`!!document.querySelector('.vw-ak-verbs-pop .vw-ak-vedit')`, 5000);
    await evalJs(`document.querySelector('.vw-ak-verbs-pop .vw-ak-vedit').click()`);
    await until(`!!document.querySelector('#vault-ak-edit')`, 5000);
    await evalJs(`(() => { const b = document.querySelector('#vault-ak-edit .btn-cancel'); if (b) b.click(); return true; })()`);
    // THE NOTICE HEAD SPEAKS: the live conversation archives a conversation the key never opened ⇒ refused (the grant reaches only what it opened)
    const who = ((await live()) || {}).name;
    const ar = await cli(['conversations', 'archive', 'lane-zz', '--key', 'Fleet'], { token });
    const band = await until(`(() => { const r = [...document.querySelectorAll('.vw-band-row[data-type="vault-use-failed"]')].find((x) => /Fleet/.test(x.querySelector('.vw-band-txt').textContent)); if (!r) return null; const more = r.querySelector('.vw-band-more'); return { head: r.querySelector('.vw-band-txt').textContent, cause: (r.querySelector('.vw-band-cause') || {}).textContent, foldOpen: more ? more.open : null, fold: more ? more.querySelector('.vw-band-more-body').textContent : null, summary: more ? more.querySelector('summary').textContent : null, doors: [...r.querySelectorAll('[data-door]')].map((b) => b.dataset.door).join() }; })()`, 15000);
    await evalJs(`(() => { const b = document.querySelector('.vw-band'); if (b) b.scrollIntoView({ block: 'start' }); return true; })()`);
    await shot('ak-16-band.png');
    check(`THE 需要你 NOTICE'S HEAD SPEAKS: «${who} 用 key「Fleet」做「归档一个对话」被拒» (actor · the key · the verb in the table's words) — the CLI was refused not_granted`, ar.code === 1 && gateOf(/\(not_granted\)/.test(ar.err)) && !!band && band.head === zhSays('{who} used “{name}” for “{verb}” — refused', { who, name: 'Fleet', verb: '归档一个对话' }), { ar, band, who });
    check('…the cause is its SECOND line (the reach it has + the door); the count and the rest under ONE closed fold (详情); 打开行 / 知道了 stay', !!band && band.cause === zhSays("The key did not open {target} and its grant reaches only what it opened — widen the reach on the key's row in the Vault window (The conversations of its Task Groups / The whole VibeSpace)", { target: 'lane-zz' }) && band.foldOpen === false && band.summary === '详情' && gateOf(/1/.test(band.fold || '')) && band.doors === 'open,ack', band);
    await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`);
    const tray = await until(`(() => { const it = [...document.querySelectorAll('#user-todos-popup .ut-item')].find((x) => /Fleet/.test((x.querySelector('.ut-text') || {}).textContent || '')); return it ? it.querySelector('.ut-text').textContent : null; })()`, 10000);
    check('…and For you\'s row says the same head (the same item, the verb a param that IS words)', tray === zhSays('{who} used “{name}” for “{verb}” — refused', { who, name: 'Fleet', verb: '归档一个对话' }), tray);
    await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && !p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`);
    // THE PHONE (390×844 · 375×812, then 375×812 again in DejaVu Sans): every door reachable, nothing runs off the side, the grants
    // list scrolls inside the row, the folded row ≤ CAP_PHONE (measured: 162 px in two head lines, 178 px in three). The
    // head wraps to two lines, or to three when the font is wide: the Actions runner's default sans is DejaVu Sans, and there the
    // last use took a line of its own at 375×812 (the .335 cut's red, lane ci-335-reds). A line count is a font fact, not the rule
    const CAP_PHONE = 200;
    const WIDE = `.vw-row, .vw-row * { font-family: 'DejaVu Sans', 'Noto Sans CJK SC', sans-serif !important; }`;
    for (const [W, H, wide] of [[390, 844, false], [375, 812, false], [375, 812, true]]) {
      const tag = `${W}×${H}${wide ? ' in DejaVu Sans' : ''}`;
      await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
      await load();
      await openWindow();
      if (wide) {
        const has = await evalJs(`(() => { const c = document.createElement('canvas').getContext('2d'); const w = (f) => { c.font = '13px ' + f; return c.measureText('Fleet 10/21, 08:57 hub').width; }; return w("'DejaVu Sans', monospace") !== w('monospace'); })()`);
        if (!has) { console.log(`  SKIP: PHONE ${tag} — DejaVu Sans is not installed here, so the wide-font pass did not run (1 check skipped)`); continue; }
        await evalJs(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(WIDE)}; document.head.appendChild(s); return true; })()`);
      }
      const folded = await until(`(() => { const r = ${FROW}; if (!r) return null; const f = r.querySelector('.vw-ak-gfold'); r.scrollIntoView({ block: 'start' }); return { closed: !f || f.hidden, h: Math.round(r.getBoundingClientRect().height) }; })()`, 10000);
      await until(`(() => { const r = ${FROW}; if (!r) return false; const c = r.querySelector('.vw-ak-grants-chip'); const f = r.querySelector('.vw-ak-gfold'); if (f && f.hidden) c.click(); r.scrollIntoView({ block: 'start' }); return true; })()`, 10000);
      const ph = await until(`(() => { const r = ${FROW}; const f = r && r.querySelector('.vw-ak-gfold'); if (!f || f.hidden) return null; const rr = r.getBoundingClientRect(); const items = [r.querySelector('.vw-label'), ...r.querySelectorAll('.vw-chips > *'), r.querySelector('.vw-used'), ...r.querySelectorAll('.vw-act .vw-btn:not([hidden])')].filter(Boolean); const tops = [...new Set(items.map((e) => Math.round(e.getBoundingClientRect().top)))].sort((a, b) => a - b); const lines = tops.filter((t, i) => i === 0 || t - tops[i - 1] > 12).length; const doors = [...r.querySelectorAll('.vw-show, .vw-ak-grant, .vw-ak-edit, .vw-ak-audit, .vw-ak-revoke')].map((b) => { const q = b.getBoundingClientRect(); return { cls: b.className.split(' ').pop(), l: Math.round(q.left), r: Math.round(q.right), h: Math.round(q.height) }; }); const l = f.querySelector('.vw-ak-glist'); return { rowW: Math.round(rr.width), right: Math.round(rr.right), h: Math.round(rr.height), lines, items: items.map((e) => { const q = e.getBoundingClientRect(); return [e.className.split(' ').pop(), Math.round(q.left), Math.round(q.width), Math.round(q.top), e.textContent.slice(0, 20), getComputedStyle(e).flexBasis, getComputedStyle(e).display]; }), doors, ch: l.clientHeight, sh: l.scrollHeight, pageScroll: document.documentElement.scrollWidth }; })()`, 10000);
      await evalJs(`(() => { const r = ${FROW}; r.scrollIntoView({ block: 'start' }); return true; })()`);
      await shot(`ak-17-phone-${W}${wide ? '-dejavu' : ''}.png`);
      console.log(`  · measured: phone ${tag} — the head ${ph && ph.lines} line(s), the row ${folded && folded.h} px folded / ${ph && ph.h} px opened, the grants list ${ph && ph.ch} px of ${ph && ph.sh} px, the row ${ph && ph.rowW} px wide`);
      check(`PHONE ${tag}: every door reachable (inside the screen, ≥ 36 px); nothing runs off the side; the grants list scrolls INSIDE the row; the head wraps to two lines (name + chips · the doors) or three (the last use alone, a wide font); the folded row ≤ ${CAP_PHONE} px`,
        !!ph && !!folded && gateOf(folded.closed) && folded.h <= CAP_PHONE && ph.lines >= 2 && ph.lines <= 3 && ph.doors.length === 5 && gateOf(ph.doors.every((d) => d.l >= 0 && d.r <= W && d.h >= 36)) && ph.sh > ph.ch && ph.right <= W && ph.pageScroll <= W, { folded, ...ph });
    }
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  }

  console.log('⑫ ALL AGENTS (lane key-grant-everyone — the owner 2026-10-26: 「Vault 里的自动化 key 没有办法保存给整个 vibespace 这个权限」): 授权给… offers it, it saves, a conversation that was not running then uses the key; the reach 整个 VibeSpace saved, reloaded, read');
  // the presses after a measure go through the real-click door (scratch.mjs realClicker: measured, hit-tested at press time)
  const RCK = realClicker({ evalJs, cdp });
  const THROTTLE = Number(process.env.VS_CPU_THROTTLE) > 1 ? Number(process.env.VS_CPU_THROTTLE) : 1;
  if (THROTTLE > 1) { await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); console.log(`  (this leg runs with the page's CPU throttled ${THROTTLE}×)`); }
  const clearToasts = () => evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (p && !p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); for (const t of document.querySelectorAll('.global-toast')) t.remove(); return true; })()`);
  await clearToasts();
  const ek = await api('POST', '/api/automation/keys', { name: 'Everyone key', scopes: ['conversations.rename'] });
  const EK = ek.json && ek.json.key && ek.json.key.id;
  const keyNow = async () => (((await api('GET', '/api/automation/keys')).json || {}).keys || []).find((k) => k.id === EK) || null;
  const storeRows = (door) => { try { return JSON.parse(fs.readFileSync(path.join(wt, 'data', 'grants.json'), 'utf8')).rows.filter((r) => r.door === door); } catch { return []; } };
  await closeWindows(); await openWindow();
  const erowId = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Everyone key'); return r ? r.dataset.id : null; })()`, 10000);
  const EROW = `${ROW}[data-id=${JSON.stringify(String(erowId))}]`;
  check('a fresh key for the leg («Everyone key» — 给对话改名), its row in the window', !!EK && !!erowId, { ek: ek.json, erowId });
  // READING B as the owner met it: 授权给… — the reach rows say 整个 VibeSpace, nobody added, 保存
  await RCK(`${EROW} .vw-ak-grant`);
  await until(visible('#vault-ak-grant .pp-input'), 8000);
  await RCK('#vault-ak-grant .vw-ak-reach-row.vw-ak-reach-instance');
  await RCK('.vw-ak-save');
  const noop = await until(`(() => { const t = [...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | '); return t ? { toasts: t, open: !!document.querySelector('#vault-ak-grant .pp-input') } : null; })()`, 6000);
  const k0 = await keyNow();
  check('READING B (the owner\'s): 整个 VibeSpace picked in 授权给… with NOBODY added + 保存 ⇒ refused BY NAME, the dialog kept, nothing written — never 已保存 over nothing (RED on 91bf7e18: 已保存, the dialog closed, no grant)',
    !!noop && gateOf(noop.open) && gateOf(/这个作用范围只用于这次新加的授权/.test(noop.toasts)) && !/已保存/.test(noop.toasts) && !!k0 && k0.grants.length === 0, { noop, grants: k0 && k0.grants });
  await shot('ak-6a-reach-alone.png');
  await clearToasts();
  // READING A: the WHO 所有 agent — the picker's FIRST row
  await RCK('#vault-ak-grant .vw-ak-reach-row.vw-ak-reach-opened');
  await RCK('#vault-ak-grant .pp-input');
  const allRow = await until(`(() => { const rows = [...document.querySelectorAll('#vault-ak-grant .pp-row')].filter((r) => !r.closest('.pp-except-picker')); const a = document.querySelector('#vault-ak-grant .pp-row[data-key="everyone:*"]'); return a && a.getBoundingClientRect().height > 0 ? { first: rows[0] === a, text: a.textContent } : null; })()`, 8000);
  check('READING A: 授权给… offers ALL AGENTS — its FIRST row, 「所有 agent」 (RED on 91bf7e18: the picker lists conversations and Task Groups only)', !!allRow && gateOf(allRow.first) && verdictOf(zhLike('All agents').test(allRow.text)), allRow);
  await RCK('#vault-ak-grant .pp-row[data-key="everyone:*"]');
  const allChip = await until(`(() => { const c = document.querySelector('#vault-ak-grant .pp-chip[data-key="everyone:*"]'); const x = document.querySelector('#vault-ak-grant .pp-except-toggle'); return c && x && x.getBoundingClientRect().height > 0 ? { chip: c.textContent, toggle: x.textContent } : null; })()`, 6000);
  check('picked ⇒ its chip 「所有 agent」 and the «除了（可选）» row beside it (the same picker road as a Task Group)', !!allChip && verdictOf(zhLike('All agents').test(allChip.chip)), allChip);
  // «除了»: the live conversation left out
  await RCK('#vault-ak-grant .pp-except-toggle');
  await until(visible('#vault-ak-grant .pp-except-picker .pp-input'), 6000);
  await RCK('#vault-ak-grant .pp-except-picker .pp-input');
  const exSel = `#vault-ak-grant .pp-except-picker .pp-row[data-key="session:${LIVE_SID}"]`;
  await until(visible(exSel), 8000);
  await RCK(exSel);
  check('…«除了» offers every conversation under All agents; the live one picked ⇒ «除了：1 个已排除»', !!(await until(`/1/.test((document.querySelector('#vault-ak-grant .pp-except-toggle') || {}).textContent || '')`, 6000)));
  await shot('ak-6b-all-agents-picker.png');
  await RCK('.vw-ak-save');
  await until(`!document.querySelector('#vault-ak-grant')`, 8000);
  const k1 = await keyNow();
  const g1 = k1 && k1.grants.find((g) => g.subject === 'everyone:*');
  const useRow1 = g1 ? storeRows('automation-key-use').find((r) => r.resource === g1.id) : null;
  check('保存 ⇒ the hub holds ONE grant to everyone:* (always, 只有它开的会话) with the live conversation in its «除了»; the grants store\'s use row is {to:[{kind:everyone}], except:[that conversation]}',
    !!g1 && k1.grants.length === 1 && g1.mode === 'always' && g1.reach === 'opened' && g1.except.length === 1 && g1.except[0].key === LIVE_SID && !!useRow1 && JSON.stringify(useRow1.to) === '[{"kind":"everyone"}]' && useRow1.except.length === 1 && useRow1.except[0].key === LIVE_SID, { g1, useRow1 });
  // a RELOAD: the chip is there — the first row of the grants fold, in words, never the bare subject
  await clearToasts();
  await load(); await openWindow();
  await until(visible(`${EROW} .vw-ak-grants-chip`), 10000);
  await RCK(`${EROW} .vw-ak-grants-chip`);
  const chipA = await until(`(() => { const g = document.querySelector(${JSON.stringify(EROW + ' .vw-ak-g')}); if (!g || g.getBoundingClientRect().height === 0) return null; return { all: g.classList.contains('vw-ak-g-everyone'), name: (g.querySelector('.vw-ak-gname') || {}).textContent, title: (g.querySelector('.vw-ak-gname') || {}).title, state: !!g.querySelector('.vw-ak-gstate'), except: (g.querySelector('.vw-ak-gexcept') || {}).textContent, reach: (g.querySelector('.vw-ak-reach') || {}).textContent, head: (document.querySelector(${JSON.stringify(EROW + ' .vw-ak-grants-chip')}) || {}).textContent, bare: /everyone:\\*/.test(document.querySelector(${JSON.stringify(EROW)}).textContent) }; })()`, 10000);
  check('after a reload: the grants fold\'s FIRST row 「所有 agent」 (its title: every conversation, now and later), no running / ended state, «除了：1 个已排除», reach 只有它开的会话 — never the bare everyone:*',
    !!chipA && gateOf(chipA.all) && chipA.name === zhSays('All agents') && gateOf(zhLike('every conversation, now and later').test(chipA.title || '')) && !chipA.state && chipA.except === '除了：1 个已排除' && chipA.reach === zhSays('Only the conversations it opens') && chipA.head === '授权给 1 个' && !chipA.bare, chipA);
  await shot('ak-6c-all-agents-row.png');
  // 审计… says it in words
  await RCK(`${EROW} .vw-ak-audit`);
  const auditA = await until(`(() => { const l = document.querySelector('#vault-ak-audit .vw-ak-audit-line[data-verb="key.grant"]'); return l ? l.textContent : null; })()`, 8000);
  check('审计… names the grant 「→ 所有 agent」 — never everyone:*', !!auditA && gateOf(new RegExp(String.raw`→ ${zhLike('All agents').source}`).test(auditA)) && !/everyone/.test(auditA), auditA);
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await until(`!document.querySelector('#vault-ak-audit')`, 5000);
  // the left-out conversation: refused BY NAME at once (no card — a card would hold the call up to 60 s)
  const t0x = Date.now();
  const outCall = await cli(['call', 'conversations.rename', '--name', '不该改', '--key', 'Everyone key'], { token });
  check('the live conversation LEFT OUT of All agents is refused BY NAME (excepted) at once — no first-use card', outCall.code !== 0 && gateOf(/excepted/.test(outCall.err + outCall.out)) && Date.now() - t0x < 15000, { outCall, ms: Date.now() - t0x });
  // A CONVERSATION THAT WAS NOT RUNNING when the grant was saved: a second conversation through the real spawn
  const STRANGER_SID = crypto.randomUUID();
  const envBefore = new Set(fs.readdirSync(stubDir).filter((x) => x.startsWith('env-')));
  fs.writeFileSync(path.join(stubDir, 'next-sid'), STRANGER_SID);
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'ak-everyone' }));
  const stoken = await untilHere(() => { let v = null; for (const f of fs.readdirSync(stubDir).filter((x) => x.startsWith('env-') && !envBefore.has(x))) { try { const e = JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')); if (e.VIBESPACE_SESSION_TOKEN && e.VIBESPACE_SESSION_TOKEN !== token) v = e.VIBESPACE_SESSION_TOKEN; } catch {} } return v; });
  fs.rmSync(path.join(stubDir, 'next-sid'), { force: true });
  const strangerLive = () => untilHere(() => { const s = [...frames].reverse().find((m) => m && m.type === 'active-sessions'); return s && (s.sessions || []).find((x) => x && (x.backendSessionId === STRANGER_SID || x.claudeSessionId === STRANGER_SID)); });
  check('a SECOND conversation starts after the grant (the real spawn; its own vsst_, its own conversation id)', !!stoken && gateOf(stoken.startsWith('vsst_')) && !!(await strangerLive()), { stoken: !!stoken });
  const sCall = await cli(['call', 'conversations.rename', '--name', '陌生人', '--key', 'Everyone key'], { token: stoken });
  check('…it uses the key AT ONCE — no card (it was not in the roster when 所有 agent was saved): the CLI prints ok', sCall.code === 0 && verdictOf(/ok — conversations\.rename with key "Everyone key": now "陌生人"/.test(sCall.out)), sCall);
  const sKeys = await cli(['keys'], { token: stoken });
  check('`vibespace-api keys` for it: «Everyone key … via all agents (everyone:*)»', sKeys.code === 0 && verdictOf(/Everyone key .* — via all agents \(everyone:\*\)/.test(sKeys.out)), sKeys);
  // R3 — THE REACH 整个 VibeSpace: the two conversations in DIFFERENT Task Groups; the stranger renames the live one
  const tA = await api('POST', '/api/tasks', { title: '岗位 everyone A', sessions: [`claude:${LIVE_SID}`] });
  const tB = await api('POST', '/api/tasks', { title: '岗位 everyone B', sessions: [`claude:${STRANGER_SID}`] });
  check('the live conversation in Task Group A, the stranger in Task Group B', !!(tA.json && tA.json.task) && !!(tB.json && tB.json.task), { tA: tA.json, tB: tB.json });
  const before = await cli(['conversations', 'rename', LIVE_SID, '被别组改名', '--key', 'Everyone key'], { token: stoken });
  check('reach 只有它开的会话: the stranger may NOT rename the live conversation of another Task Group (All agents is a WHO, never a reach)', before.code !== 0 && verdictOf(/not_granted/.test(before.err + before.out)), before);
  await closeWindows(); await openWindow();
  await until(visible(`${EROW} .vw-ak-grants-chip`), 10000);
  if (!(await evalJs(`(() => { const f = document.querySelector(${JSON.stringify(EROW + ' .vw-ak-gfold')}); return !!f && !f.hidden; })()`))) await RCK(`${EROW} .vw-ak-grants-chip`);
  await until(visible(`${EROW} .vw-ak-g-everyone .vw-ak-reach`), 8000);
  await RCK(`${EROW} .vw-ak-g-everyone .vw-ak-reach`);
  await until(visible('#vault-ak-reach .vw-ak-reach-row.vw-ak-reach-instance'), 6000);
  await RCK('#vault-ak-reach .vw-ak-reach-row.vw-ak-reach-instance');
  await RCK('.vw-ak-reach-save');
  await until(`!document.querySelector('#vault-ak-reach')`, 8000);
  await clearToasts();
  await load(); await openWindow();
  await until(visible(`${EROW} .vw-ak-grants-chip`), 10000);
  await RCK(`${EROW} .vw-ak-grants-chip`);
  const chipR = await until(`(() => { const c = document.querySelector(${JSON.stringify(EROW + ' .vw-ak-g-everyone .vw-ak-reach')}); return c && c.getBoundingClientRect().height > 0 ? { text: c.textContent, red: c.classList.contains('vw-ak-reach-instance'), title: c.title } : null; })()`, 10000);
  const g2 = (await keyNow() || { grants: [] }).grants.find((g) => g.subject === 'everyone:*');
  const reachRow = g2 ? storeRows('automation-key-reach').find((r) => r.resource === g2.id) : null;
  check('R3: the reach dialog\'s 整个 VibeSpace + 保存 ⇒ after a RELOAD the chip reads 整个 VibeSpace (red, its title: every conversation here, yours included); the hub says instance; the grants store holds the reach row {to:[{kind:everyone}]}',
    !!chipR && chipR.text === '整个 VibeSpace' && gateOf(chipR.red) && chipR.title === zhSays('This key may act on every conversation here, including yours') && !!g2 && g2.reach === 'instance' && !!reachRow && JSON.stringify(reachRow.to) === '[{"kind":"everyone"}]', { chipR, g2, reachRow });
  await shot('ak-6d-reach-instance.png');
  const after = await cli(['conversations', 'rename', LIVE_SID, '被别组改名', '--key', 'Everyone key'], { token: stoken });
  check('…and the stranger (Task Group B) now renames the live conversation of Task Group A — reached through 整个 VibeSpace', after.code === 0 && verdictOf(/被别组改名/.test(after.out)), after);
  // r2 (the acceptance of 01b6db270, minor 3): the refusal is for a save that changes NOTHING but the reach rows — a «除了» edit
  // and a removal go through as on the base (the reach unused, the toast says so), an add rides the reach; the reach alone is
  // still refused with a grant KEPT
  await clearToasts();
  const UNUSED = '已保存——你选的作用范围没有用上';
  const savedToast = () => until(`(() => { if (document.querySelector('#vault-ak-grant')) return null; const t = [...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | '); return t || null; })()`, 8000);
  const openGrant = async () => { await RCK(`${EROW} .vw-ak-grant`); await until(visible('#vault-ak-grant .pp-input'), 8000); await RCK('#vault-ak-grant .vw-ak-reach-row.vw-ak-reach-instance'); };
  await openGrant();
  await RCK('.vw-ak-save');
  const kept0 = await until(`(() => { const t = [...document.querySelectorAll('.global-toast')].map((x) => x.textContent).join(' | '); return t ? { toasts: t, open: !!document.querySelector('#vault-ak-grant .pp-input') } : null; })()`, 6000);
  const kg0 = await keyNow();
  check('r2 — the reach rows ALONE with a grant kept (所有 agent, «除了» the live conversation) + 保存 ⇒ still refused by name, the dialog kept, the grant untouched',
    !!kept0 && gateOf(kept0.open) && gateOf(/这个作用范围只用于这次新加的授权/.test(kept0.toasts)) && !!kg0 && kg0.grants.length === 1 && kg0.grants[0].except.length === 1, { kept0, grants: kg0 && kg0.grants });
  await clearToasts();
  // shape «除了»: the live conversation's exception lifted (its chip's ✕), the reach rows still at 整个 VibeSpace
  const exChipX = `#vault-ak-grant .pp-except-picker .pp-chip[data-key="session:${LIVE_SID}"] .pp-chip-x`;
  await until(visible(exChipX), 6000);
  await RCK(exChipX);
  await RCK('.vw-ak-save');
  const s1 = await savedToast();
  const kg1 = await keyNow();
  check('r2 shape «除了»: an exception edited with the reach rows changed and nothing added ⇒ 保存 goes through (as on the base) — the hub\'s grant has no exception now, nothing added, and the toast says the reach was not used',
    !!s1 && gateOf(s1.includes(UNUSED)) && !!kg1 && kg1.grants.length === 1 && kg1.grants[0].subject === 'everyone:*' && kg1.grants[0].except.length === 0, { s1, grants: kg1 && kg1.grants });
  await clearToasts();
  // shape REMOVE: the grant to 所有 agent taken back (its chip's ✕), the reach rows at 整个 VibeSpace
  await openGrant();
  await RCK('#vault-ak-grant .pp-chip.pp-chip-everyone .pp-chip-x');
  await RCK('.vw-ak-save');
  const s2 = await savedToast();
  const kg2 = await keyNow();
  check('r2 shape REMOVE: a grant taken back with the reach rows changed ⇒ 保存 goes through (as on the base) — the key holds no grant, and the toast says the reach was not used',
    !!s2 && gateOf(s2.includes(UNUSED)) && !!kg2 && kg2.grants.length === 0, { s2, grants: kg2 && kg2.grants });
  await clearToasts();
  // shape ADD: 所有 agent picked again with 整个 VibeSpace — the reach rides the grant this save adds
  await openGrant();
  await RCK('#vault-ak-grant .pp-input');
  await until(visible('#vault-ak-grant .pp-row[data-key="everyone:*"]'), 8000);
  await RCK('#vault-ak-grant .pp-row[data-key="everyone:*"]');
  await RCK('.vw-ak-save');
  const s3 = await savedToast();
  const kg3 = await keyNow();
  check('r2 shape ADD: 所有 agent added with 整个 VibeSpace ⇒ the grant lands with reach instance, the toast a plain 已保存 (the reach was used)',
    !!s3 && gateOf(/已保存/.test(s3)) && !s3.includes(UNUSED) && !!kg3 && kg3.grants.length === 1 && kg3.grants[0].subject === 'everyone:*' && kg3.grants[0].reach === 'instance', { s3, grants: kg3 && kg3.grants });
  await shot('ak-6e-save-shapes.png');
  if (THROTTLE > 1) await cdp('Emulation.setCPUThrottlingRate', { rate: 1 });

  console.log('⑨d 「未设边界」 — a key minted BEFORE limits (q-049 M1), its store read at a START (r5716 (1))');
  {
    // q-049 M1: a key minted BEFORE limits (record has no `limits` field) reads as folderless ⇒ 「未设边界」 (refuses every open); its first 编辑… sets them
    const legacy = await api('POST', '/api/automation/keys', { name: 'Legacy', scopes: ['conversations.open'], limits: { cwdRoots: [CWD], accounts: 'any' } });
    // r5716 (1): the store is read at the hub's START (the record in memory is the store) — the form 2.369.323 wrote is planted the way
    // production meets it: the hub stopped, its store holding that form, the hub started again over it
    hub.stop({ hubOnly: true });   // the hub alone (Chrome's profile sits under the same root); its stub children end with their stdin
    for (const t0 = Date.now(); Date.now() - t0 < HANG_MS; await sleep(25)) { try { process.kill(hub.pid, 0); } catch { break; } }   // its port free before the next start
    const store = path.join(wt, 'data', 'automation-keys.json');
    const st = JSON.parse(fs.readFileSync(store, 'utf8'));
    delete st.keys.find((k) => k.id === legacy.json.key.id).limits;   // the shape 2.369.323 wrote
    fs.writeFileSync(store, JSON.stringify(st), { mode: 0o600 });
    const hubB = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-restart' });
    check('r5716 (1): the hub starts again over the store a 2.369.323 hub wrote', !!(await hubB.ready()));
    await load();
    const un2 = await api('POST', '/api/vault/unlock', { password: SECOND });
    check('…and the vault unlocks after the start', gateOf(un2) && un2.status === 200, un2 && un2.status);
    await closeWindows(); await openWindow();
    const chip = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => x.querySelector('.vw-label').textContent === 'Legacy'); const c = r && r.querySelector('.vw-ak-unbounded'); return c ? { text: c.textContent, title: c.title, line: !!r.querySelector('.vw-ak-limits-line .vw-ak-lim') } : null; })()`, 10000);
    check('a key minted before limits shows 「未设边界」 (its title says every open is refused) and no limits line', gateOf(chip) && chip.text === '未设边界' && gateOf(/会被拒/.test(chip.title)) && !chip.line, chip);
    // the window re-renders on store broadcasts — re-find the ROW each poll and act only once it exists (wait for the EFFECT, never a sleep; the pre-fix bare .find().scrollIntoView() was RED under 4-lane load, int325 heavy)
    await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Legacy'); if (!r) return false; r.scrollIntoView({ block: 'center' }); return true; })()`);
    await shot('ak-8-unbounded.png');
    await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Legacy'); const b = r && r.querySelector('.vw-ak-edit'); if (!b) return false; b.click(); return true; })()`);
    const legacyLim = ((await keysNow()).find((k) => k.name === 'Legacy') || {}).limits;
    check('its 编辑… says these will be its FIRST limits (nothing changes until 保存)', !!(await until(visible('#vault-ak-edit .vw-ak-first'), 5000)) && gateOf(legacyLim) && legacyLim.cwdRoots.length === 0);
    await addFolder('#vault-ak-edit', CWD, 'a key minted before limits, its first 编辑…');
    await clickWait('#vault-ak-edit .vw-ak-acct-any input');
    await saveEdit();
    const firstSet = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => x.querySelector('.vw-label').textContent === 'Legacy'); return r && !r.querySelector('.vw-ak-unbounded') && r.querySelector('.vw-ak-limits-line') ? [...r.querySelectorAll('.vw-ak-limits-line .vw-ak-lim')].map((e) => e.textContent).join(' · ') : null; })()`, 10000);
    check('…its first 保存 sets them: the chip gives way to the limits line', firstSet === `文件夹: ${CWD} 及子文件夹 · 账号: 任何 · 权限模式: 照程序自己的设置 · 模型: 任何 · 模式: 聊天`, firstSet);
  }

  // round 567 (1): a key that resumes and does not open is judged by its permission modes alone, so its row says them and nothing else of the limits
  const resumer = await api('POST', '/api/automation/keys', { name: 'Resumer', scopes: ['conversations.resume'], limits: { cwdRoots: [], accounts: [], permissionModes: ['default', 'plan'], models: 'any', modes: ['chat'] } });
  const resumerLine = await until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Resumer'); return r && r.querySelector('.vw-ak-limits-line') ? { fields: [...r.querySelectorAll('.vw-ak-limits-line .vw-ak-lim')].map((e) => e.dataset.field).join(), text: r.querySelector('.vw-ak-limits-line').textContent } : null; })()`, 10000);
  check('a key that only resumes: its row shows the permission modes it is judged by, alone', gateOf(resumer) && resumer.status < 300 && !!resumerLine && resumerLine.fields === 'permissionModes' && resumerLine.text.startsWith('权限模式: 照程序自己的设置 / '), { status: resumer && resumer.status, resumerLine });

  console.log('⑨e a form left open while its key is changed on another device (row B-acf4)');
  {
    const two = await api('POST', '/api/automation/keys', { name: 'Two devices', scopes: ['conversations.open', 'conversations.rename', 'conversations.end'], limits: { cwdRoots: [CWD], accounts: 'any', permissionModes: ['default', 'bypassPermissions'], models: 'any', modes: ['chat'] } });
    const now = async () => (await keysNow()).find((k) => k.name === 'Two devices'), form = (f) => evalJs(`(() => { const d = document.querySelector('#vault-ak-edit'); if (!d) return null; const on = (s) => { const i = d.querySelector(s); return i ? i.checked : null; }; const said = d.querySelector('.vw-ak-changed'); return (${f})(d, on, said); })()`);
    const inRow = (what) => until(`(() => { const r = [...document.querySelectorAll(${JSON.stringify(ROW)})].find((x) => (x.querySelector('.vw-label') || {}).textContent === 'Two devices'); if (!r) return null; return (${what})(r); })()`, 10000);
    check('a key made elsewhere stands in the open window by itself', gateOf(two) && two.status < 300 && !!(await inRow('(r) => { const b = r.querySelector(".vw-ak-edit"); if (!b) return false; b.click(); return true; }')));
    await until(visible('#vault-ak-edit .vw-ak-perms input[value="plan"]'), 5000);
    // the person ticks one mode here; on the other device a verb and a permission mode are taken away meanwhile
    await click('#vault-ak-edit .vw-ak-perms input[value="plan"]');
    const was = await now(), less = await api('POST', `/api/automation/keys/${was.id}/edit`, { scopes: ['conversations.open', 'conversations.rename'], limits: { ...was.limits, permissionModes: ['default'] }, base: was.stamp });
    const rowSays = await inRow('(r) => { const m = r.querySelector(\'.vw-ak-limits-line .vw-ak-lim[data-field="permissionModes"]\'); return m && !m.textContent.includes(' + JSON.stringify(zhSays('Allow everything, never ask').split('，')[0]) + ') ? m.textContent : null; }');
    const still = await form('(d, on, said) => ({ end: on(\'input[value="conversations.end"]\'), bypass: on(\'.vw-ak-perms input[value="bypassPermissions"]\'), said: !!said && !said.hidden })');
    check('the other device takes a verb and a permission mode away: the row behind the form says it by itself, the open form is not redrawn under the person', less.status === 200 && !!rowSays && gateOf(still) && still.end === true && still.bypass === true && still.said === false, { less: less.status, rowSays, still });
    await clickWait('.vw-ak-edit-save');
    const said = await until(`(() => { const e = document.querySelector('#vault-ak-edit .vw-ak-changed'); return e && !e.hidden ? e.textContent : null; })()`, 10000), mid = await now();
    const after = await form('(d, on, said) => ({ focus: document.activeElement === said, end: on(\'input[value="conversations.end"]\'), rename: on(\'input[value="conversations.rename"]\'), bypass: on(\'.vw-ak-perms input[value="bypassPermissions"]\'), plan: on(\'.vw-ak-perms input[value="plan"]\'), beside: [...d.querySelectorAll(".vw-ak-nowline")].map((e) => [e.previousElementSibling.textContent, e.textContent]) })');
    check('its Save is refused and says so at the head of the form, in the person\'s language; the hub holds what stood', !!said && said.startsWith('这个窗口打开期间，这项内容在别处被改动过，所以刚才没有保存。') && !!mid && mid.scopes.join() === 'conversations.open,conversations.rename' && mid.limits.permissionModes.join() === 'default', { said, mid: mid && [mid.scopes, mid.limits.permissionModes] });
    check('the form shows what stands: the verb and the mode taken away are not ticked, the mode ticked here is, and what stands now is said beside that one alone; the sentence has the focus, not Save', gateOf(after) && after.focus === true && after.end === false && after.rename === true && after.bypass === false && after.plan === true && after.beside.length === 1 && after.beside[0][0] === '权限模式' && after.beside[0][1] === zhSays('Now: {value}', { value: zhSays("The program's own setting") }), after);
    await shot('ak-13-changed-elsewhere.png');
    await clickWait('.vw-ak-edit-save');
    const closed = await until(`!document.querySelector('#vault-ak-edit')`, 10000), end = await now();
    check('Save pressed again: over what it had just shown; the verb and the mode taken away on the other device stay away', !!closed && !!end && end.scopes.join() === 'conversations.open,conversations.rename' && [...end.limits.permissionModes].sort().join() === 'default,plan', end && [end.scopes, end.limits.permissionModes]);
    // one Save pressed twice, a Save whose answer was lost, the Save of «You have unsaved changes»; then the reach's form
    // …opened from a row that is as the hub's key is now: one pressed before the page had read the last change again shows the former key, and is opened anew
    const openForm = async () => {
      for (const t0 = Date.now(); Date.now() - t0 < HANG_MS;) {
        if (!(await inRow('(r) => { const b = r.querySelector(".vw-ak-edit"); if (!b || document.querySelector("#vault-ak-edit")) return false; b.click(); return true; }')) || !(await until(visible('#vault-ak-edit input[value="conversations.status"]'), 5000))) return false;
        const has = await form('(d) => [...d.querySelectorAll(".vw-ak-verbs input:checked")].map((b) => b.value).sort().join()'), k = await now(); if (k && has === k.scopes.slice().sort().join()) return true;
        await click('#vault-ak-edit .dialog-close'); await until(`!document.querySelector('#vault-ak-edit')`, 5000); await sleep(150);
      }
      return false;
    };
    const shut = (id) => until(`!document.querySelector('${id}')`, 10000), shown = (id) => until(`(() => { const e = document.querySelector('${id} .vw-ak-changed'); return e && !e.hidden ? e.textContent : null; })()`, 10000), STATUS = '#vault-ak-edit input[value="conversations.status"]';
    await evalJs(`(() => { const go = window.fetch; window.__saves = 0; window.__lose = false; window.fetch = async (u, o) => { const save = /\\/api\\/automation\\/(keys|grants)\\/[^/]+\\/(edit|reach)$/.test(String(u)); if (save) window.__saves++; const r = await go(u, o); if (save && window.__lose) { window.__lose = false; throw new TypeError('the answer was lost'); } return r; }; return true; })()`);
    const open2 = await openForm(); await click(STATUS); await evalJs(`(() => { window.__saves = 0; const b = document.querySelector('.vw-ak-edit-save'); b.click(); b.click(); return true; })()`);
    const twice = { closed: !!(await shut('#vault-ak-edit')), sent: await evalJs('window.__saves'), has: (await now()).scopes.includes('conversations.status') };
    check('Save pressed twice in one moment is one Save: sent once, the form closes, the verb stands', open2 && twice.closed && twice.sent === 1 && twice.has, twice);
    await openForm(); await click(STATUS); await evalJs(`(() => { window.__lose = true; document.querySelector('.vw-ak-edit-save').click(); return true; })()`);
    const lost = { sent: !!(await until('window.__lose === false', 10000)), stood: !(await now()).scopes.includes('conversations.status'), open: await evalJs(`!!document.querySelector('#vault-ak-edit')`) };
    await clickWait('.vw-ak-edit-save'); lost.closed = !!(await shut('#vault-ak-edit')); lost.after = !(await now()).scopes.includes('conversations.status');
    check('a Save whose answer was lost, pressed again: what stands is what the form holds, so it is done, and nobody is told that somebody changed the key', lost.sent && lost.stood && lost.open && lost.closed && lost.after, lost);
    await openForm(); await click(STATUS); const k1 = await now(), took = await api('POST', `/api/automation/keys/${k1.id}/edit`, { scopes: ['conversations.open'], base: k1.stamp });
    await click('#vault-ak-edit .dialog-close'); const sheet = !!(await until(visible('#vault-ak-edit .dialog-unsaved-save'), 5000)); await click('#vault-ak-edit .dialog-unsaved-save');
    const said3 = await shown('#vault-ak-edit'), over = await form('(d, on) => ({ sheet: !!d.querySelector(".dialog-unsaved"), status: on(\'input[value="conversations.status"]\'), rename: on(\'input[value="conversations.rename"]\') })');
    check('✕, then Save out of «You have unsaved changes», over a key changed elsewhere: that sheet goes, the form stands with its sentence and what stands now', took.status === 200 && sheet && !!said3 && gateOf(over) && over.sheet === false && over.status === true && over.rename === false, { took: took.status, sheet, said3, over });
    await clickWait('.vw-ak-edit-save'); await shut('#vault-ak-edit');
    // the reach: the form was opened on «this whole VibeSpace», the other device narrows it, the Save of the form does not widen it again
    await api('POST', `/api/automation/keys/${k1.id}/grants`, { subjects: [`session:${LIVE_SID}`], reach: 'instance' });
    const reachForm = !!(await inRow('(r) => { const c = r.querySelector(".vw-ak-reach-instance"); if (!c) return false; c.click(); return true; }')) && !!(await until(`!!document.querySelector('#vault-ak-reach input[value="instance"]:checked')`, 5000));
    const g1 = ((await now()).grants || []).find((g) => g.subject === `session:${LIVE_SID}`) || {}, less2 = await api('POST', `/api/automation/grants/${g1.id}/reach`, { reach: 'opened', base: g1.stamp });
    await clickWait('.vw-ak-reach-save'); const said4 = await shown('#vault-ak-reach'), picked = await evalJs(`(document.querySelector('#vault-ak-reach .vw-ak-reach-row input:checked') || {}).value || null`), held = (((await now()).grants || [])[0] || {}).reach;
    await clickWait('.vw-ak-reach-save'); const closed4 = !!(await shut('#vault-ak-reach')), end4 = (((await now()).grants || [])[0] || {}).reach;
    check('a reach narrowed elsewhere: the Save of the form that still showed the wider one is refused and says so, the form then shows what stands, and saved again it stays narrow', reachForm && less2.status === 200 && !!said4 && picked === 'opened' && held === 'opened' && closed4 && end4 === 'opened', { reachForm, less2: less2.status, said4, picked, held, closed4, end4 });
    await api('POST', `/api/automation/keys/${was.id}/revoke`, {});
  }

  console.log('⑩ the words in Japanese');
  await evalJs(`(() => { localStorage.setItem('vibespace.lang', 'ja'); return true; })()`);
  await load();
  await openWindow();
  check('「自動化キー」 + 「発行…」', (await textOf('.vw-group[data-purpose="automation"] .vw-group-name')) === '自動化キー' && (await textOf('.vw-ak-mint')) === '発行…');
  check('「編集…」 + 「監査ログ…」 on every key (lane key-folder-picker-all: 編集… holds the limits); the all-paths key says 「すべてのパス」', !!(await until(`[...document.querySelectorAll('.vw-ak-edit')].some((b) => b.textContent === '編集…') && [...document.querySelectorAll('.vw-ak-audit')].some((b) => b.textContent === '監査ログ…') && [...document.querySelectorAll('.vw-ak-lim.vw-ak-allpaths')].some((x) => x.textContent === 'フォルダ: すべてのパス')`, 8000)));
  check('the reach chip in Japanese: 「この鍵が開いた会話だけ」 (lane key-instance-scope)', !!(await until(`[...document.querySelectorAll('.vw-ak-reach')].some((b) => b.textContent === 'この鍵が開いた会話だけ')`, 8000)));
  await shot('ak-5-ja.png');
} catch (e) {
  failed++;
  console.error('✗ threw: ' + (e && e.stack || e));
}
console.log(failed ? `\nFAILED (${failed} failed, ${passed} passed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
