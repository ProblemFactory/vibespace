#!/usr/bin/env node
// THE RAW API, SEEN IN A BROWSER (B-2198 part 3, lane channel-api-chrome; docs/design-channel-raw-api.md §7). Gate row
// `test-channel-api-chrome`, heavy tier — a scratch copy of this tree served by a REAL server, headless chrome.
//
// ZERO vendor calls: the server runs with scripts/fixtures/channels-vendor-stub.cjs preloaded (slack.com answered by the
// recorded Slack fake); the Slack account is connected through the product's own paste-back with the fake's token. A
// fake claude (CLAUDE_CMD) is the agent: on each go-<n>.json the suite drops it prints a Bash call row
// (`vibespace-channels api request …`), makes the REAL agent call (POST /api/agent/channels/api with its session bearer)
// and prints the answer as the tool result — so the §26 witness binds the call row to that chat card.
//
//   ① the "API access…" dialog: the credential picker by source, the tier per principal, the sensitive list, the
//      always-allowed shapes with Revoke, the API log (zh; en + ja words)
//   ② a write-ask call ⇒ ONE card under the chat's call row + ONE Outbox "API calls" row + ONE For-you item
//   ③ Approve in the chat ⇒ the Outbox row and the For-you item resolve IN PLACE (the row «已执行» — lane outbox-window-scroll-filter:
//      HTTP 200 sits in its card's 技术细节 fold)
//   ④ Reject from the For-you tray ⇒ the chat card says "Rejected by you" (the row: the card's title, the call in ONE
//      collapsed 技术细节 fold above Approve — lane card-grammar-exceptions)
//   ⑤ a sensitive card has NO "Run and always allow" button
//   ⑥ "Run and always allow <shape>" ⇒ the next same-shape call runs without a card; the dialog lists the shape + Revoke
//   ⑦ 390 px: nothing of the card is off-screen, its action row wraps
//   ⑧ CONTROL: a bundle whose card answers WITHOUT the frozen digest ⇒ Approve answers 409, nothing runs
//   ⑨ 完全信任 (lane api-tier-write-all): All agents at write-all is refused by name; a named agent at write-all writes
//      a grant line in the API log; its sensitive call (chat.delete) RUNS with no card, its log line + chat row say
//      完全信任 · 敏感; the dialog row in the warning colour + its note; the All row's option refused, saying why
//      (PNGs dialog-desk.png / dialog-phone.png)
//   ⑩ THE API LOG IS NEVER BLANK (lane channel-api-log-blank, the owner: 「这个 API 日志为啥一直是空的」): the hub's shape
//      (199 lines: 152 ran, 20 asked you — 15 approved, 5 rejected —, 7 refused) under a roster at the picker's cap — the
//      log keeps its height and its rows are on screen; «Loading…» while the read is held; ONE error line for a 500, a
//      failed fetch and a line that cannot be worded; «No calls yet»; a re-draw patches the keyed rows in place
//      (PNG api-log-hub-shape.png). RED CONTROL = the base: the box squeezed to 0 px, nothing while loading, «No calls
//      yet» for a 500
//   ⑪ THE LONGEST CARD ON A PHONE (row B-60d4): a storage's command past the bound of its For-you item, on a 390 px touch page — the
//      item says how long the command is, how much of it stands there and where the whole is, above its Approve; the card in the chat holds
//      every character, each technical line a box of its own, the command scrolling inside its box to its last word, the card no taller than
//      the screen. RED CONTROL: the same read of the same card with those lines drawn inline. The storage is a planted record nobody
//      connects, its program a stand-in that runs nothing; the command is never approved
//   ⑫ A LONG BODY ON A PHONE (row B-46db): a call's item and its card, each fold opened with a press: the whole body stands in a fold of its
//      own, read once when it is opened, in the item as on the card; the item in the For you list of a desktop the same, in one scrolling box
//      (RED CONTROL: the detail's own bound left on it)
//   ⑬ A KEPT «ALWAYS» THAT LETS NOTHING RUN (row B-0b74), because nobody can say whose it is: its two sentences in the dialog, for the moment and for good, at 390, 768 and 1280 px, en and zh: each line's words inside the
//      dialog and clear of its Revoke (RED CONTROL: the same lines not let wrap)
// PNGs (for the owner): $API_CHROME_SHOTS, or a folder of this suite's under $VS_UI_SHOTS_DIR (the kit's --shots), else the scratch dir:
// api-dialog-zh.png, api-card-chat-zh.png, api-card-phone-zh.png, foryou-api-row-zh.png (the For-you row: the card's title, the call folded),
// api-card-longest-phone-zh.png + foryou-longest-phone-zh.png (⑪), foryou-long-body-phone-zh.png + api-card-long-body-phone-zh.png + foryou-long-body-desktop-zh.png (⑫), api-word-unsaid-<390|768|1280>-<en|zh>.png (⑬). Run: node scripts/test-channel-api-chrome.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a suite's changed client is built as the product builds its own
import { loadPage } from './cdp-page-load.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { hubEnds } from './lib/hub-ends.mjs';   // B-a2fc (主开发 r16016): no end by a folder's name — a stopped hub's agent held before the stop, what still runs READ at the end
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
import { zhSays, zhClause } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channel-api-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000) => { const end = Date.now() + ms; for (;;) { let v; try { v = await fn(); } catch { v = null; } if (v || Date.now() > end) return v; await sleep(150); } };

const VNC_ENV = await vncEnv();
const ROOT = scratch('chapi-chrome');
const wt = path.join(ROOT, 'wt'), BIN = path.join(ROOT, 'bin'), FAKE = path.join(ROOT, 'fake'), STUB = path.join(ROOT, 'stub');
const SHOTS = process.env.API_CHROME_SHOTS || (process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channel-api-chrome') : ROOT);
for (const d of [wt, BIN, FAKE, STUB, SHOTS]) fs.mkdirSync(d, { recursive: true });
const fakeHome = scratchHome('chapi-chrome-home', fs);
const chromeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'chapi-chrome-h-')), chromeRun = fs.mkdtempSync(path.join(os.tmpdir(), 'chapi-chrome-run-'));
fs.chmodSync(chromeRun, 0o700);
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin', 'scripts/fixtures']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// ⑪'s STORAGE, in its store's own file before the hub reads it: a record nobody connects, and a stand-in for its program (it answers the
// pinned version — no install, no upgrade — and runs nothing)
// THE FILE IS A STAND-IN IN THIS SUITE's OWN FOLDER, never the machine's program. Its place is written in PIECES for that: as one quoted path scripts/ci.mjs (HOST_PROGRAMS)
// reads it as a start of the real one, and the suite then runs on no test machine and in no hosted shard (主开发 r17319). Do not join them
const STORE = { id: 'reports', name: 'Reports', type: 's3', bucket: 'reports', endpoint: 'https://storage.example.test', desired: 'unmounted' };
fs.mkdirSync(path.join(wt, 'data/bin'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'bin', 'rclone'), `#!/bin/sh\ncase "$1" in version) echo "rclone ${require(path.join(repo, 'src/rclone-pin.js')).VERSION}";; *) echo "the stand-in runs nothing" >&2; exit 1;; esac\n`, { mode: 0o755 });
fs.writeFileSync(path.join(wt, 'data/mounts.json'), JSON.stringify({ mounts: [STORE], shares: [] }));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
const build = (out) => buildClientBundle({ repo, root: wt, outFile: path.join(wt, out) });
// THE CONTROL BUNDLE first: the card's Approve answers without the frozen digest it was drawn from
const CV = path.join(wt, 'src/lib/channel-api-card-view.js'), cvSrc = fs.readFileSync(CV, 'utf-8');
const APPROVE = "answerApiProposal(m.id, 'approve', { shown: rec.digest })";
ok(verdictOf(cvSrc.includes(APPROVE)), 'the card\'s Approve names the frozen digest it was drawn from (the control has a line to cut)');
fs.writeFileSync(CV, cvSrc.replace(APPROVE, "answerApiProposal(m.id, 'approve', { shown: null })"));
build('public/bundle-control.js');
fs.writeFileSync(CV, cvSrc);
build('public/bundle.js');

// THE FAKE AGENT (CLAUDE_CMD): init, then one scripted Bash call per go-<n>.json
const SID = crypto.randomUUID();
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), at = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
if (!a.includes('--output-format')) { setInterval(() => {}, 1e6); return; }
const SID = at('--session-id') || at('--resume') || ${JSON.stringify(SID)}, DIR = ${JSON.stringify(FAKE)};
const out = (o) => process.stdout.write(JSON.stringify({ ...o, session_id: SID }) + '\\n');
setTimeout(() => { out({ type: 'system', subtype: 'init', cwd: process.cwd(), model: 'claude-fable-5', apiKeySource: 'none', tools: ['Bash'], mcp_servers: [] }); fs.writeFileSync(path.join(DIR, 'sid'), SID); }, 500);
process.stdin.on('data', () => {});
let n = 0, busy = false;
setInterval(async () => {
  const f = path.join(DIR, 'go-' + (n + 1) + '.json');
  if (busy || !fs.existsSync(f)) return;
  busy = true; n++;
  const c = JSON.parse(fs.readFileSync(f, 'utf-8')), id = 'toolu_' + n + '_' + Date.now();
  out({ type: 'assistant', message: { id: 'msg_' + n + 'a', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: c.command, description: 'raw API call' } }] } });
  await new Promise((r) => setTimeout(r, 400));
  const t = await fetch(process.env.VIBESPACE_API + '/api/agent/channels/api', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.VIBESPACE_SESSION_TOKEN }, body: JSON.stringify(c.call) }).then(async (r) => r.status + ' ' + await r.text()).catch((e) => 'ERR ' + e.message);
  fs.writeFileSync(path.join(DIR, 'ans-' + n + '.txt'), t);
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: t.slice(0, 1500), is_error: false }] } });
  out({ type: 'assistant', message: { id: 'msg_' + n + 'b', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Called the API.' }] } });
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 10, num_turns: 1, result: 'Called the API.', total_cost_usd: 0 });
  busy = false;
}, 200);
`, { mode: 0o755 });

const PORT = await freePort(), CDP_PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const srvLog = [];
const srv = spawn(process.execPath, ['server.js'], {
  cwd: wt, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, PATH: `${BIN}:${path.join(wt, 'data/bin')}:${process.env.PATH}`, CLAUDE_CMD: path.join(BIN, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '',
    NODE_OPTIONS: `--require ${path.join(wt, 'scripts/fixtures/channels-vendor-stub.cjs')}`, VS_VENDOR_STUB_DIR: STUB },
});
for (const s of [srv.stdout, srv.stderr]) s.on('data', (d) => { srvLog.push(String(d)); if (srvLog.length > 400) srvLog.shift(); });
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun, DISPLAY: `:${200 + (process.pid % 500)}` } });
let wsMain = null;
const HUB = hubEnds([ROOT, fakeHome]);
const cleanup = () => {
  for (const r of [ROOT, fakeHome]) { try { endRootedProcesses(r); } catch {} }   // first, while the hub lives: what it started, by identity (a hub killed first leaves it no lineage)
  try { wsMain && wsMain.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv.kill('SIGKILL'); } catch {}
  HUB.end();   // B-a2fc: the held agents, then the roots once more, by number and start — no pattern
  if (!process.env.API_CHROME_KEEP) for (const d of [ROOT, fakeHome, chromeHome, chromeRun]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const api = async (method, p, body) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); let json = null; try { json = await r.json(); } catch {} return { status: r.status, json }; };
ok(verdictOf(await until(async () => (await fetch(`${BASE}/api/home`)).ok, 40000)), 'the scratch server booted (vendor stub preloaded)');

// THE ACCOUNT: a Slack account through the product's own paste-back, answered by the recorded fake
const SV = require(path.join(repo, 'scripts/fixtures/slack-vendor.cjs'));
const con = await api('POST', '/api/channels/adapters/slack/connect', {});
const credId = con.json && con.json.adapter && con.json.adapter.id;
const fin = credId ? await api('POST', `/api/channels/adapters/${encodeURIComponent(credId)}/auth/finish`, { url: SV.TOKEN }) : null;
ok(gateOf(credId) && gateOf(fin) && fin.status === 200, `a Slack account is connected through the paste-back (stub vendor) — ${credId}`, { con, fin });

// THE AGENT: a chat session on the fake claude, granted "Read + write, ask each" on the account
const WebSocket = require('ws');
wsMain = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch {} });
await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, cols: 80, rows: 24, reqId: 'r1', name: 'api-agent' }));
const created = await until(() => msgs.find((m) => m.type === 'created' && m.reqId === 'r1'), 20000);
const sessionId = created && created.sessionId;
const sid = await until(() => { try { return fs.readFileSync(path.join(FAKE, 'sid'), 'utf-8'); } catch { return null; } }, 20000);
ok(gateOf(sessionId) && verdictOf(sid), 'a chat session runs on the fake agent', srvLog.join('').slice(-800));
// a list saved whole names the list it was read as (the hub refuses one that gives and does not say)
const tiersBase = async (id = credId) => { const r = await api('GET', '/api/channels/api'); return (((r.json || {}).creds || []).find((c) => c.id === id) || {}).stamp; };
const grant = await api('PUT', `/api/channels/api/${encodeURIComponent(credId)}/grants`, { grants: [{ principal: { kind: 'agent', id: sid, name: 'api-agent' }, tier: 'write-ask' }], base: await tiersBase() });
ok(grant.status === 200, 'the agent is granted "Read + write, ask each" on the account', grant);

let goN = 0;
const agentCalls = (method, p, body) => agentAsks(`vibespace-channels api request ${credId} ${method} ${p}${body ? ` --body '${JSON.stringify(body)}'` : ''}`, { cred: credId, method, host: 'slack.com', path: p, body: body === undefined ? undefined : JSON.stringify(body) });
const agentAsks = async (command, call) => {
  goN++;
  fs.writeFileSync(path.join(FAKE, `go-${goN}.json`), JSON.stringify({ command, call }));
  const t = await until(() => { try { return fs.readFileSync(path.join(FAKE, `ans-${goN}.txt`), 'utf-8'); } catch { return null; } }, 20000);
  const sp = (t || '').indexOf(' ');
  let json = null; try { json = JSON.parse(t.slice(sp + 1)); } catch {}
  return { status: Number((t || '').slice(0, sp)), json, raw: t };
};
const cards = async () => ((await api('GET', '/api/channels/api')).json || {}).cards || [];

// ── CHROME ──
await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).ok, 20000);
async function newPage({ lang = 'zh', width = 1400, height = 1000, control = false, touch = false } = {}) {
  const t = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map(), on = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method && on.has(m.method)) on.get(m.method)(m.params); });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: width < 600 });
  if (touch) { await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }); }
  if (control) {   // the CONTROL: this page runs the bundle whose card answers without the frozen digest
    const body = fs.readFileSync(path.join(wt, 'public/bundle-control.js')).toString('base64');
    on.set('Fetch.requestPaused', (p) => cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }], body }));
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/bundle.js*', requestStage: 'Response' }] });
  }
  const evaljs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); // (lane dialog-yield: a scripted press stands for the person's — the form it opens is theirs)
    if (r.result && r.result.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)})}catch{};window.__answers=[];const __f=window.fetch;window.fetch=async(...a)=>{const r=await __f(...a);try{const u=String(a[0]&&a[0].url||a[0]);if(/\\/api\\/channels\\/api\\/proposals\\//.test(u))window.__answers.push({u,status:r.status})}catch{};return r};` });
  // (主开发 r1291) THE ONE PAGE LOAD (scripts/cdp-page-load.mjs): the wait is tied to this navigation's document; a load of the
  // suite-built CONTROL bundle prints its time and its asks (the stronger wait below — the window manager and the sidebar — stays)
  const call = async (method, params) => { const m = await cdp(method, params); if (m && m.error) throw new Error(`${method}: ${m.error.message}`); return m && m.result; };
  const lp = await loadPage(call, `${BASE}/`, { who: 'test-channel-api-chrome', bootMs: 40000 });   // the 40 s its page had before the move
  if (control) console.log(`  · a mutant load (the suite's own CONTROL bundle): the app booted in ${lp.ms} ms (${lp.asks} ask(s))`);
  const loaded = await until(() => evaljs('!!(window.app && window.app.wm && window.app.sidebar)'), 40000);
  const shot = async (file, sel) => {
    const box = sel ? await evaljs(`(async () => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); for (let i = 0; i < 100; i++) { await new Promise((q) => setTimeout(q, 200)); const b = e.getBoundingClientRect(), hit = document.elementFromPoint(Math.round(b.left + b.width / 2), Math.round(b.top + Math.min(b.height, innerHeight) / 2)); if (hit && e.contains(hit)) break; } const r = e.getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth), height: Math.min(r.height, innerHeight) }; })()`) : null;
    const r = await cdp('Page.captureScreenshot', { format: 'png', ...(box ? { clip: { ...box, scale: 1 } } : {}) });
    if (r.result && r.result.data) fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64'));
    return !!(r.result && r.result.data);
  };
  return { cdp, on, evaljs, shot, loaded, close: () => { try { ws.close(); } catch {} } };
}
/** lane dialog-yield r2: the API access FORM stands in front — the active window, its dialog's middle under the pointer (a form
 *  opened behind the chat photographed the chat after a 20 s wait, and the shot's ok() saw only that bytes existed) */
const formInFront = (p) => p.evaljs(`(async () => { let o = null; for (let i = 0; i < 25; i++) { const d = document.getElementById('chan-api-dialog'); if (!d) return { open: false }; const w = d.closest('.window'); const win = w ? [...app.wm.windows.values()].find((x) => x.element === w) : null; const r = d.querySelector('.dialog').getBoundingClientRect(); const x = Math.round(r.left + r.width / 2), y = Math.round(Math.max(0, r.top) + Math.min(r.bottom, innerHeight) / 2 - Math.max(0, r.top) / 2); const hit = document.elementFromPoint(x, y); o = { open: true, window: !!w, active: !!win && app.wm.activeWindowId === win.id, onTop: !!hit && d.contains(hit), hit: hit ? String(hit.className || hit.tagName).slice(0, 60) : null, at: [x, y], rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], vh: innerHeight, i }; if (o.active && o.onTop) return o; await new Promise((q) => setTimeout(q, 200)); } return o && { ...o, timedOut: 'the form never stood active and on top in 5 s' }; })()`); // (a fresh form re-fits for a frame or two — read until it stands, ≤ 5 s; a wait that runs out says so: 主开发 r1141, test-ci-gate §2p)
const CHAT = (sidSel) => `[...document.querySelectorAll('.chat-api-cards')].filter((b) => b.closest(${JSON.stringify(sidSel)}))`;
const openChat = (p) => p.evaljs(`(async () => { for (let i = 0; i < 80; i++) { const s = (app.sidebar._webuiSessions || []).find((x) => x.id === ${JSON.stringify(sessionId)}); if (s) { app.attachSession(s.id, s.name, s.cwd, { mode: 'chat', backend: 'claude' }); return true; } await new Promise((r) => setTimeout(r, 250)); } return false; })()`);
const chatCards = (p) => p.evaljs(`[...document.querySelectorAll('.chat-api-cards .chan-api-card')].map((c) => ({ id: c.dataset.key, fate: c.dataset.fate, text: c.innerText, always: !!c.querySelector('.chan-api-always'), alwaysText: (c.querySelector('.chan-api-always') || {}).textContent || '', tech: (c.querySelector('.chan-api-tech') || {}).textContent || '', approve: !!c.querySelector('.chan-api-approve'), underCall: !!(c.closest('.chat-api-cards') && c.closest('.chat-api-cards').previousElementSibling && c.closest('.chat-api-cards').previousElementSibling.classList.contains('chat-channel-touches')) }))`);
const outboxRows = (p) => p.evaljs(`[...document.querySelectorAll('.chan-api-outbox .chan-api-orow')].map((r) => ({ id: r.dataset.key, fate: r.dataset.fate, text: r.innerText, out: (r.querySelector('.chan-api-orow-out') || {}).textContent || '' }))`);
const forYou = (p) => p.evaljs(`(async () => { try { const r = await fetch('/api/user-todos'); const j = await r.json(); const s = j.todos; const list = Array.isArray(s) ? s : [].concat(...Object.values(s || {}).filter(Array.isArray)); return list.filter((i) => i && i.action && i.action.type === 'channel-api-proposal').map((i) => ({ id: i.action.id, status: i.status, state: i.state, resolved: !!(i.resolvedAt || i.doneAt || i.status === 'done' || i.status === 'resolved'), outcome: i.outcome || i.resolution || null, title: i.title })); } catch (e) { return String(e); } })()`);

const p1 = await newPage({ lang: 'zh' });
ok(verdictOf(p1.loaded), 'page 1 (zh, 1400 px) loaded the app');
ok(verdictOf(await openChat(p1)), 'the agent\'s chat window opens');
await p1.evaljs('app.openChannelOutbox(); 1');

// ② a write-ask call ⇒ ONE card under the call row, ONE Outbox row, ONE For-you item
const c1 = await agentCalls('POST', '/api/chat.postMessage', { channel: 'C0VIBE', text: 'hello from the API' });
const pid1 = c1.json && c1.json.proposal && c1.json.proposal.id;
ok(c1.status === 202 && gateOf(c1.json) && c1.json.code === 'api_pending' && verdictOf(pid1), `a write under "ask each" is a proposal (202 api_pending ${pid1})`, c1.raw);
// (lane dialog-yield r2: the card's frame lands a beat before its words — read it once its text is drawn; the empty-text red, base 2/4, was that race)
const seen1 = await until(async () => { const cc = await chatCards(p1), ob = await outboxRows(p1); return cc.length === 1 && String(cc[0].text || '').trim() && ob.filter((r) => r.id === pid1).length === 1 ? { cc, ob } : null; }, 20000);
ok(gateOf(seen1) && seen1.cc[0].id === pid1 && seen1.cc[0].fate === 'pending' && verdictOf(seen1.cc[0].underCall), 'ONE card in the chat, keyed by the proposal, right under the call row\'s touch box', seen1 || await chatCards(p1));
ok(gateOf(seen1) && seen1.ob.length === 1 && seen1.ob[0].fate === 'pending', 'ONE Outbox "API calls" row for it (pending)', seen1 && seen1.ob);
const fy1 = await until(async () => { const f = await forYou(p1); return Array.isArray(f) && f.filter((i) => i.id === pid1).length === 1 ? f : null; });
ok(verdictOf(fy1), 'ONE For-you item names the proposal', await forYou(p1));
ok(gateOf(seen1) && gateOf(seen1.cc[0].always) && gateOf(/以后不再问|never ask again/.test(seen1.cc[0].alwaysText)) && !/chat\.postMessage|POST /.test(seen1.cc[0].alwaysText) && gateOf(/chat\.postMessage/.test(seen1.cc[0].tech)) && verdictOf([zhClause('Allowed from then on: {shape}'), 'Allowed from then on'].some((w) => seen1.cc[0].tech.includes(w))), 'a non-sensitive write card offers "Run and never ask again (<phrase>)"; the shape it allows + the frozen request sit in the 技术细节 fold', seen1 && seen1.cc[0]);
ok(verdictOf(await p1.shot('api-card-chat-zh.png', '.chat-api-cards')), 'api-card-chat-zh.png');

// ③ Approve in the chat ⇒ the Outbox row and the For-you item resolve in place
await p1.evaljs(`(() => { const b = document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid1)}] .chan-api-approve'); b.click(); return 1; })()`);
const ran1 = await until(async () => { const ob = await outboxRows(p1), cc = await chatCards(p1); return ob.find((r) => r.id === pid1 && r.fate === 'ran') && cc.find((c) => c.id === pid1 && c.fate === 'ran') ? { ob, cc } : null; }, 20000);
ok(gateOf(ran1) && gateOf(/^已执行$/.test(ran1.ob.find((r) => r.id === pid1).out)) && !/\b200\b/.test(ran1.ob.find((r) => r.id === pid1).text) && !ran1.cc.find((c) => c.id === pid1).approve, 'Approve in the chat ⇒ the Outbox row says «已执行» (lane outbox-window-scroll-filter: the short status — HTTP 200 sits in its card\'s fold), the chat card lost its buttons (patched in place)', ran1 || { ob: await outboxRows(p1), cc: await chatCards(p1), ans: await p1.evaljs('window.__answers') });
const fyRan = await until(async () => { const f = await forYou(p1); const it = Array.isArray(f) && f.find((i) => i.id === pid1); return it && it.status !== 'open' && it.status !== 'pending' ? it : null; });
ok(verdictOf(fyRan), 'the For-you item resolved in place', await forYou(p1));
ok(verdictOf(fs.readFileSync(path.join(STUB, 'calls.ndjson'), 'utf-8').split('\n').some((l) => /"host":"slack.com","path":"\/api\/chat\.postMessage"/.test(l))), 'the approved call reached the STUB vendor (slack.com answered by the fake)');

// ④ Reject from the For-you tray ⇒ the chat card says "Rejected by you"
const c2 = await agentCalls('POST', '/api/chat.postMessage', { channel: 'C0VIBE', text: 'second' });
const pid2 = c2.json && c2.json.proposal && c2.json.proposal.id;
await until(async () => (await chatCards(p1)).some((c) => c.id === pid2));
// card grammar (lane card-grammar-exceptions): the row says the CARD's title (the object C0VIBE named — never the method or
// the path), the call itself sits in ONE collapsed 技术细节 fold above Approve; the row is found by its words, then pressed
const tray = await p1.evaljs(`(async () => { const tb = document.getElementById('taskbar-user-todos'); if (tb && !(document.getElementById('user-todos-popup') || {}).offsetWidth) tb.click(); for (let i = 0; i < 60; i++) { const it = [...document.querySelectorAll('.ut-item')].find((r) => /C0VIBE/.test(r.innerText) && [...r.querySelectorAll('button')].some((b) => /拒绝|Reject/.test(b.textContent))); if (it) { const f = [...it.querySelectorAll('[data-fold="tech"]')], ap = it.querySelector('.ut-proposal-approve'); return { id: it.dataset.id, text: it.innerText, folds: f.length, open: f.length ? f[0].open : null, tech: f.length ? f[0].textContent : '', above: f.length && ap ? !!(f[0].compareDocumentPosition(ap) & Node.DOCUMENT_POSITION_FOLLOWING) : false }; } await new Promise((r) => setTimeout(r, 250)); } return [...document.querySelectorAll('.ut-item')].map((r) => r.innerText.slice(0, 120)); })()`);
ok(gateOf(tray) && gateOf(tray.id) && !/chat\.postMessage|https?:\/\/|sha256|\/api\//.test(tray.text) && tray.folds === 1 && tray.open === false && gateOf(tray.above) && gateOf(/POST https:\/\/slack\.com\/api\/chat\.postMessage/.test(tray.tech)) && verdictOf(/sha256 [0-9a-f]{64}/.test(tray.tech)),
  'the For-you row says the card\'s title (no method, path or sha256 on its face); the call + its sha256 sit in ONE collapsed 技术细节 fold above Approve', tray);
ok(verdictOf(await p1.shot('foryou-api-row-zh.png', `.ut-item[data-id=${JSON.stringify(String((tray && tray.id) || 'none'))}]`)), 'foryou-api-row-zh.png');
const pressed = tray && tray.id ? await p1.evaljs(`(() => { const it = document.querySelector('.ut-item[data-id=${JSON.stringify(String(tray.id))}]'); const b = it && [...it.querySelectorAll('button')].find((x) => /拒绝|Reject/.test(x.textContent)); if (!b) return false; b.click(); return true; })()`) : false;
ok(pressed === true, 'the For-you tray shows the item with a Reject button, pressed', tray);
const rej = await until(async () => (await chatCards(p1)).find((c) => c.id === pid2 && c.fate === 'rejected'), 15000);
ok(gateOf(rej) && verdictOf(/被你拒绝|Rejected by you/.test(rej.text)), 'the chat card says it was rejected by you (zh)', rej || await chatCards(p1));

// ⑤ a sensitive card has NO "Run and always allow"
const c3 = await agentCalls('POST', '/api/chat.delete', { channel: 'C0VIBE', ts: '1.2' });
const pid3 = c3.json && c3.json.proposal && c3.json.proposal.id;
const sens = await until(async () => (await chatCards(p1)).find((c) => c.id === pid3));
ok(gateOf(sens) && gateOf(sens.approve) && !sens.always, 'a SENSITIVE card (chat.delete) has Approve but no "Run and always allow"', sens);
await api('POST', `/api/channels/api/proposals/${pid3}/reject`, {});

// ⑥ "Run and always allow <shape>" ⇒ the next same-shape call runs without a card; the dialog lists the shape + Revoke
const c4 = await agentCalls('POST', '/api/reactions.add', { channel: 'C0VIBE', name: 'thumbsup', timestamp: '1.2' });
const pid4 = c4.json && c4.json.proposal && c4.json.proposal.id;
await until(async () => (await chatCards(p1)).find((c) => c.id === pid4 && c.always));
await p1.evaljs(`(() => { document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid4)}] .chan-api-always').click(); return 1; })()`);
ok(verdictOf(await until(async () => (await cards()).find((r) => r.id === pid4 && C_ran(r)))), '"Run and always allow" ran the call', (await cards()).find((r) => r.id === pid4));
function C_ran(r) { return r.status === 'ran' || r.status === 'done' || (r.outcome && r.outcome.status === 200); }
const before = (await cards()).length;
const c5 = await agentCalls('POST', '/api/reactions.add', { channel: 'C0VIBE', name: 'eyes', timestamp: '1.3' });
ok(c5.status === 200 && gateOf(c5.json) && gateOf(c5.json.ok) && (await cards()).length === before, 'the next same-shape call RUNS with no new card (200, no proposal)', c5.raw);
await sleep(800);
ok((await chatCards(p1)).length === 4, 'the chat holds exactly the four proposals\' cards — none for the always-allowed call', await chatCards(p1));
// open the dialog the user's way: the account card's ⋯ menu → "API access…" (falls back to the call row's click)
const opened = await p1.evaljs(`(async () => {
  app.sidebar._railGo && app.sidebar._railGo('channels');
  for (let i = 0; i < 60; i++) { if (document.getElementById('chan-api-dialog')) return 'already'; const row = document.querySelector('.chat-channel-touches .chat-channel-touch'); if (row) { row.click(); } await new Promise((r) => setTimeout(r, 250)); if (document.getElementById('chan-api-dialog')) return 'row'; }
  return false; })()`);
ok(!!opened, `the API access… dialog opens (${opened})`);
const dlg = await until(() => p1.evaljs(`(() => { const d = document.getElementById('chan-api-dialog'); if (!d || !d.querySelector('.chan-api-logrow')) return null; return { text: d.innerText, cred: [...d.querySelectorAll('.chan-api-cred option')].map((o) => o.textContent), tiers: [...d.querySelectorAll('.chan-api-row')].map((r) => ({ key: r.dataset.key, tier: r.querySelector('.chan-api-tier').value })), shapes: [...d.querySelectorAll('.chan-api-shape')].map((s) => ({ text: s.innerText, revoke: !!s.querySelector('button') })), sens: (d.querySelector('.chan-api-sensitive') || {}).textContent || '', logs: d.querySelectorAll('.chan-api-logrow').length }; })()`), 15000);
ok(gateOf(dlg) && dlg.cred.length === 2 && gateOf(/^Channels|^频道/.test(dlg.cred[0])) && dlg.cred[1] === `存储挂载 · ${STORE.name}`, 'the dialog: ONE credential picker, each credential labelled by its source (the account, ⑪\'s storage)', dlg && dlg.cred);
ok(verdictOf(/档位：读写，每次询问|所在档位：读/.test(seen1 && seen1.cc[0].text || '')) || verdictOf(/所在档位：(?!write)/.test(seen1 && seen1.cc[0].text || '')), 'the card words its tier as the dialog does (not the raw id)', seen1 && seen1.cc[0].text);
ok(gateOf(dlg) && dlg.tiers.length === 1 && dlg.tiers[0].key === `agent:${sid}` && dlg.tiers[0].tier === 'write-ask', 'the dialog: the agent\'s row at "Read + write, ask each"', dlg && dlg.tiers);
ok(gateOf(dlg) && gateOf(/delete/.test(dlg.sens)) && !/\\\/|\^/.test(dlg.sens), 'the dialog: the vendor\'s sensitive list, worded (no regex source)', dlg && dlg.sens);
ok(gateOf(dlg) && dlg.shapes.length === 1 && gateOf(/reactions\.add/.test(dlg.shapes[0].text)) && verdictOf(dlg.shapes[0].revoke), 'the dialog: the always-allowed shape with its Revoke', dlg && dlg.shapes);
ok(gateOf(dlg) && dlg.logs >= 2, `the dialog: the API log (${dlg && dlg.logs} rows)`);
ok(verdictOf(await p1.shot('api-dialog-zh.png', '#chan-api-dialog .modal-content, #chan-api-dialog > *')), 'api-dialog-zh.png');
const zhLeft = dlg ? ['API access', 'Credential', 'Always allowed', 'Waiting for you', 'API log', 'Revoke', ' · proposed', ' · ok', ' · approved'].filter((w) => dlg.text.includes(w)) : ['no dialog'];
ok(!zhLeft.length, 'zh: no English label left in the dialog', zhLeft);
p1.close();

// en + ja words
for (const lang of ['en', 'ja']) {
  const p = await newPage({ lang });
  await openChat(p);
  await p.evaljs(`(async () => { for (let i = 0; i < 60; i++) { const row = document.querySelector('.chat-channel-touches .chat-channel-touch'); if (row) { row.click(); return 1; } await new Promise((r) => setTimeout(r, 250)); } return 0; })()`);
  // lane dialog-yield: API access… is a FORM window on the desktop — its title is drawn in the window's title bar (the dialog's head is hidden)
  const tx = await until(() => p.evaljs(`(() => { const d = document.getElementById('chan-api-dialog'); if (!d || !d.querySelector('.chan-api-shape')) return null; const w = d.closest('.window'); return (w ? w.querySelector('.window-title').textContent + '\\n' : '') + d.innerText; })()`), 15000);
  const want = lang === 'en' ? /API access[\s\S]*Always allowed[\s\S]*Revoke/ : /常に許可|取り消/;
  ok(gateOf(tx) && gateOf(want.test(tx)) && (lang === 'en' || !/Always allowed|Waiting for you/.test(tx)), `${lang}: the dialog speaks ${lang}`, tx && tx.slice(0, 400));
  p.close();
}

// ⑦ 390 px: a pending card, nothing off-screen, the action row wraps
const c6 = await agentCalls('POST', '/api/chat.postMessage', { channel: 'C0VIBE', text: 'a phone-width card with a long enough body to wrap '.repeat(3) });
const pid6 = c6.json && c6.json.proposal && c6.json.proposal.id;
const p3 = await newPage({ lang: 'zh', width: 390, height: 844 });
await openChat(p3);
// lane phone-first-screen: a phone booting with asks open lands on the attention page once its restore is done (app.ready)
// — the chat attached above, before ready (no person can: the splash covers the page), lies under it; open it again as a
// person would after the boot (the existing window is focused — the central yield hides the page)
await p3.evaljs('app.ready.then(() => new Promise((r) => setTimeout(r, 800)))');
await openChat(p3);
const phone = await until(() => p3.evaljs(`(() => { const c = document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid6)}]'); if (!c || !c.offsetWidth) return null; c.scrollIntoView({ block: 'center' }); const off = [...c.querySelectorAll('*')].filter((e) => e.offsetWidth && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map((e) => e.className + ' ' + Math.round(e.getBoundingClientRect().right)); const btns = [...c.querySelectorAll('.chan-api-actions > *')].map((b) => Math.round(b.getBoundingClientRect().top)); const r = c.getBoundingClientRect(), top = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + Math.min(r.height, innerHeight) / 2)); return top && c.contains(top) ? { off, rows: new Set(btns).size, w: Math.round(r.width) } : null; })()`), 30000);
ok(gateOf(phone) && !phone.off.length, `390 px: the card is on top (no overlay) and nothing of it is off-screen (card ${phone && phone.w} px)`, phone);
ok(gateOf(phone) && phone.rows >= 2, `390 px: the action row wraps (${phone && phone.rows} lines)`, phone);
ok(verdictOf(await p3.shot('api-card-phone-zh.png', `.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid6)}]`)), 'api-card-phone-zh.png');
p3.close();

// ⑧ CONTROL: the card without the frozen digest ⇒ Approve answers 409, nothing runs
const pc = await newPage({ lang: 'zh', control: true });
await openChat(pc);
await until(() => pc.evaljs(`!!document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid6)}] .chan-api-approve')`), 20000);
await pc.evaljs(`(() => { document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid6)}] .chan-api-approve').click(); return 1; })()`);
const ctl = await until(() => pc.evaljs('window.__answers.find((a) => /approve/.test(a.u))'), 10000);
ok(gateOf(ctl) && ctl.status === 409 && (await cards()).find((r) => r.id === pid6).status === 'pending', 'CONTROL: a card that answers without its frozen digest gets 409 — the proposal still waits, nothing ran (RED for that card)', ctl);
pc.close();
const p4 = await newPage({ lang: 'zh' });
await openChat(p4);
await until(() => p4.evaljs(`!!document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid6)}] .chan-api-approve')`), 20000);
await p4.evaljs(`(() => { document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid6)}] .chan-api-approve').click(); return 1; })()`);
const real = await until(() => p4.evaljs('window.__answers.find((a) => /approve/.test(a.u))'), 10000);
ok(gateOf(real) && real.status === 200, '…and the real bundle\'s Approve on the same card answers 200', real);
p4.close();

// ⑨ 完全信任 (write-all)
const noAll = await api('PUT', `/api/channels/api/${encodeURIComponent(credId)}/grants`, { grants: [{ principal: { kind: 'everyone', id: '*' }, tier: 'write-all', allWrite: true }] });
ok(noAll.status >= 400 && noAll.json.code === 'write_all_named_only', 'All agents at 完全信任 is REFUSED by name, even with the "every agent writes" tick', noAll);
const noGroup = await api('PUT', `/api/channels/api/${encodeURIComponent(credId)}/grants`, { grants: [{ principal: { kind: 'group', id: 'T-x', name: 'Team' }, tier: 'write-all' }] });
ok(noGroup.status === 400 && noGroup.json.code === 'write_all_named_only', 'a Task Group at 完全信任 is REFUSED by name (tier-verify M1: its members join by cwd)', noGroup);
const full = await api('PUT', `/api/channels/api/${encodeURIComponent(credId)}/grants`, { grants: [{ principal: { kind: 'agent', id: sid, name: 'api-agent' }, tier: 'write-all' }, { principal: { kind: 'everyone', id: '*' }, tier: 'read' }], base: await tiersBase() });
ok(full.status === 200, 'the named agent is granted 完全信任 (write-all); All agents stay at Read', full);
const logOf = async () => ((await api('GET', `/api/channels/api/${encodeURIComponent(credId)}/log?n=50`)).json || {}).lines || [];
const gl = (await logOf()).filter((l) => l.verdict === 'granted');
ok(gl.length === 1 && gl[0].tier === 'write-all' && gl[0].principal.id === sid && gl[0].by === 'user' && gl[0].at > 0 && gl[0].cred === credId, 'the grant writes ONE audit line: who holds it, when, by whom, on which credential', gl);
const nCards = (await cards()).length;
const c9 = await agentCalls('POST', '/api/chat.delete', { channel: 'C0VIBE', ts: '1.9' });
ok(gateOf(c9.json) && c9.json.code !== 'api_pending' && !(c9.json && c9.json.proposal) && (await cards()).length === nCards, 'a SENSITIVE call (chat.delete) under 完全信任 RUNS — no proposal, no card', c9.raw);
const tl = (await logOf()).filter((l) => l.path === '/api/chat.delete' && l.trust === 'write-all');
ok(tl.length === 1 && gateOf(tl[0].sensitive) && tl[0].verdict !== 'proposed', `its API log line says it ran under 完全信任 (sensitive: ${tl[0] && tl[0].sensitive}, ${tl[0] && tl[0].verdict})`, (await logOf()).slice(-3));
const p9 = await newPage({ lang: 'zh' });
await openChat(p9);
const row9 = await until(() => p9.evaljs(`(() => { const r = [...document.querySelectorAll('.chat-channel-touches .chat-channel-touch')].find((x) => /完全信任 · 敏感/.test(x.innerText)); return r ? r.innerText : null; })()`), 15000);
ok(verdictOf(row9), 'the chat\'s API call row says 完全信任 · 敏感', row9);
const dialogOf = (p) => until(() => p.evaljs(`(async () => {
  if (!document.getElementById('chan-api-dialog')) { const row = document.querySelector('.chat-channel-touches .chat-channel-touch'); if (row) row.click(); return null; }
  const d = document.getElementById('chan-api-dialog'); if (![...d.querySelectorAll('.chan-api-logrow')].some((r) => /你授予了完全信任/.test(r.innerText))) return null;
  const rows = [...d.querySelectorAll('.chan-api-row')].map((r) => { const s = r.querySelector('.chan-api-tier'); const o = [...s.options].find((x) => x.value === 'write-all'); return { key: r.dataset.key, tier: s.value, warn: s.classList.contains('chan-api-trust'), color: getComputedStyle(s).color, opt: o && o.textContent, disabled: o && o.disabled }; });
  const note = d.querySelector('.chan-api-trust-note'); const nb = note && note.getBoundingClientRect();
  return { rows, note: note && note.innerText, noteColor: note && getComputedStyle(note).color, noteRight: nb && nb.right, vw: innerWidth, logs: [...d.querySelectorAll('.chan-api-logrow.chan-api-trust')].map((r) => r.innerText) };
})()`), 20000);
const d9 = await dialogOf(p9);
const me = d9 && d9.rows.find((r) => r.key === `agent:${sid}`), all = d9 && d9.rows.find((r) => r.key === 'everyone:*');
ok(gateOf(me) && me.tier === 'write-all' && me.opt === '完全信任 — 写和删除等敏感操作都不再问你' && gateOf(me.warn) && me.color !== (all && all.color), `the dialog: the agent's row at 「${me && me.opt}」 in the warning colour (${me && me.color})`, d9);
ok(gateOf(d9) && d9.note === zhSays('Only for an agent you fully trust; still logged, daily cap unchanged') && d9.noteColor === (me && me.color), 'the dialog: its second line says who it is for, that it is still logged and capped', d9 && d9.note);
ok(gateOf(all) && all.tier === 'read' && all.disabled === true && all.opt === zhSays('Full trust goes to one agent or conversation only; groups, rules and All agents go up to "Read + write, auto"'), `the dialog: the All agents row's 完全信任 is refused, saying why — one agent only (tier-verify M1) (「${all && all.opt}」)`, all);
ok(gateOf(d9) && gateOf(d9.logs.some((l) => /你授予了完全信任/.test(l))) && verdictOf(d9.logs.some((l) => /chat\.delete[\s\S]*完全信任 · 敏感/.test(l))), 'the dialog\'s API log: the grant line + the sensitive call that ran, in the warning colour', d9 && d9.logs);
{ const f9 = await formInFront(p9); ok(gateOf(f9) && gateOf(f9.window) && gateOf(f9.active) && verdictOf(f9.onTop), 'the API access form stands IN FRONT on the desktop (its window active, nothing over it) — dialog-desk.png is the form', f9); }
ok(verdictOf(await p9.shot('dialog-desk.png', '#chan-api-dialog .modal-content, #chan-api-dialog > *')), 'dialog-desk.png');
p9.close();
const p10 = await newPage({ lang: 'zh', width: 390, height: 844 });
await openChat(p10);
const d10 = await dialogOf(p10);
ok(gateOf(d10) && gateOf(d10.note) && d10.noteRight <= d10.vw + 0.5, `390 px: the 完全信任 row and its note fit (note right ${d10 && Math.round(d10.noteRight)} ≤ ${d10 && d10.vw})`, d10);
ok(verdictOf(await p10.shot('dialog-phone.png', '#chan-api-dialog .modal-content, #chan-api-dialog > *')), 'dialog-phone.png');
p10.close();
{ // ⑬ the two marks are put into the answer on its way to the page (how the hub comes to them: test-api-call-follows-conversation ⑪); what is judged here is how they are drawn
  const line13 = (id, call, more = {}) => ({ id, shape: `POST slack.com/api/${call}`, principal: `agent:${sid}`, principalName: 'api-agent', ...more }), WORDS = [line13('w-1', 'reactions.add'), line13('w-2', 'chat.postMessage', { unsaid: 'unread' }), line13('w-3', 'conversations.setTopic', { unsaid: 'not-shown' })];
  const SAYS = { en: ['Paused: VibeSpace cannot tell right now which conversation this belongs to. It looks again in a few minutes.', 'Not in use any more: VibeSpace cannot tell which conversation this belongs to now, so such a call asks you again.'], zh: ['已暂停：VibeSpace 现在分不清这条属于哪个对话，几分钟后会自动再查一次。', '已失效：VibeSpace 分不清这条现在属于哪个对话，遇到这样的调用会重新问你。'] };
  const DRAWN = `(() => { const d = document.getElementById('chan-api-dialog'); if (!d) { const row = document.querySelector('.chat-channel-touches .chat-channel-touch'); if (row) row.click(); return null; } const rows = [...d.querySelectorAll('.chan-api-shape')]; if (rows.length !== 3) return null; rows[1].scrollIntoView({ block: 'center' });
    const ink = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter((b) => b.width > 0); }, over = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    const at = rows.map((r) => ({ ink: [...r.querySelectorAll('code, span')].flatMap(ink), press: r.querySelector('button').getBoundingClientRect(), box: r.getBoundingClientRect() })), room = rows[0].parentElement.getBoundingClientRect(), right = Math.min(room.right, innerWidth) + 0.5;
    return { said: rows.map((r) => r.querySelector('span').textContent), fits: at.every((r) => r.ink.length > 1 && [...r.ink, r.press].every((b) => b.left >= room.left - 0.5 && b.right <= right)), clear: at.every((r, i) => r.ink.every((b) => !over(b, r.press)) && (!i || r.box.top >= at[i - 1].box.bottom - 0.5)), vw: innerWidth }; })()`;
  for (const [width, height, touch] of [[390, 844, true], [768, 1024, true], [1280, 860, false]]) for (const lang of ['en', 'zh']) {
    const p = await newPage({ lang, width, height, touch });
    await p.evaljs(`(() => { const f = window.fetch; window.fetch = async (u, ...a) => { const r = await f(u, ...a); if (!/\\/api\\/channels\\/api$/.test(String((u && u.url) || u))) return r; const j = await r.json(); for (const c of j.creds || []) if (c.id === ${JSON.stringify(credId)}) c.shapes = ${JSON.stringify(WORDS)}; return new Response(JSON.stringify(j), { status: r.status, headers: { 'Content-Type': 'application/json' } }); }; return true; })()`);
    await openChat(p);
    const g = await until(() => p.evaljs(DRAWN), 20000);
    ok(gateOf(g) && !g.said[0].includes('VibeSpace') && g.said[1].endsWith(` · ${SAYS[lang][0]}`) && g.said[2].endsWith(` · ${SAYS[lang][1]}`) && g.vw === width, `⑬ ${width} px, ${lang}: one line in use, one paused, one not in use any more, each in its whole sentence`, g);
    ok(gateOf(g) && verdictOf(g.fits) && verdictOf(g.clear), `⑬ ${width} px, ${lang}: every word stands inside the dialog and clear of its Revoke`, g);
    ok(verdictOf(await p.shot(`api-word-unsaid-${width}-${lang}.png`, '#chan-api-dialog .modal-content, #chan-api-dialog > *')), `api-word-unsaid-${width}-${lang}.png`);
    if (width === 390 && lang === 'en') {
      await p.evaljs(`(() => { const s = document.createElement('style'); s.textContent = '#chan-api-dialog .chan-api-shape, #chan-api-dialog .chan-api-shape * { flex-wrap: nowrap !important; white-space: nowrap !important; flex-shrink: 0 !important; }'; document.head.append(s); return true; })()`);
      const b = await p.evaljs(DRAWN); ok(gateOf(b) && b.fits === false, '⑬ RED CONTROL: lines that may not wrap run out of the dialog', b);
    }
    p.close();
  }
}
{ // row B-708a: ANOTHER DEVICE TAKES RIGHTS AWAY WHILE THE DIALOG STANDS OPEN — the agent goes from 完全信任 to «read + write, ask each», All agents go; the person had set a number of calls
  const pC = await newPage({ lang: 'zh' });
  await openChat(pC);
  const first = await until(() => pC.evaljs(`(() => { const d = document.getElementById('chan-api-dialog'); if (!d) { const row = document.querySelector('.chat-channel-touches .chat-channel-touch'); if (row) row.click(); return null; } return d.querySelectorAll('.chan-api-row').length === 2 ? true : null; })()`), 20000);
  const seen = () => pC.evaljs(`(() => { const d = document.getElementById('chan-api-dialog'); if (!d) return null; const s = d.querySelector('.vw-ak-changed'); return { said: s && !s.hidden ? s.textContent : '', rows: [...d.querySelectorAll('.chan-api-row')].map((r) => [r.dataset.key, r.querySelector('.chan-api-tier').value, r.querySelector('.chan-api-cap').value]), now: [...d.querySelectorAll('.vw-ak-nowline')].map((n) => n.textContent) }; })()`);
  const pressSave = () => pC.evaljs(`(() => { const d = document.getElementById('chan-api-dialog'); const b = [...d.querySelectorAll('.mounts-btn-primary')].find((x) => x.textContent === '保存'); if (b) b.click(); return !!b; })()`);
  await pC.evaljs(`(() => { const r = [...document.querySelectorAll('#chan-api-dialog .chan-api-row')].find((x) => x.dataset.key === 'agent:${sid}'); const c = r.querySelector('.chan-api-cap'); c.value = '50'; c.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  const less = await api('PUT', `/api/channels/api/${encodeURIComponent(credId)}/grants`, { grants: [{ principal: { kind: 'agent', id: sid, name: 'api-agent' }, tier: 'write-ask' }], base: await tiersBase() });
  const standing = async () => ((((await api('GET', '/api/channels/api')).json || {}).creds || []).find((c) => c.id === credId) || { grants: [] }).grants.map((g) => [`${g.principal.kind}:${g.principal.id}`, g.tier, g.perDay || null]);
  const pressed = await pressSave(), refused = await until(async () => { const v = await seen(); return v && v.said ? v : null; }, 10000), kept = await standing();
  ok(gateOf(first) && less.status === 200 && gateOf(pressed) && gateOf(refused) && /刚才没有保存/.test(refused.said) && JSON.stringify(kept) === JSON.stringify([[`agent:${sid}`, 'write-ask', null]]), 'row B-708a: a Save over the older list is not written — 完全信任 taken away on another device is not given back, and the dialog says so', { first, less, pressed, refused, kept });
  ok(gateOf(refused) && JSON.stringify(refused.rows) === JSON.stringify([[`agent:${sid}`, 'write-ask', '50']]) && refused.now.length === 1 && refused.now[0].startsWith(zhSays('Now: {value}', { value: '' })) && /1000/.test(refused.now[0]), '…the dialog stands on what is there now: the lower tier, All agents gone; the number the person set is kept, with what stands beside it', refused);
  ok(verdictOf(await pC.shot('dialog-changed-elsewhere.png', '#chan-api-dialog .modal-content, #chan-api-dialog > *')), 'dialog-changed-elsewhere.png');
  await pressSave();
  const done = await until(async () => { const g = await standing(); return g.length === 1 && g[0][2] === 50 ? g : null; }, 10000);
  ok(gateOf(done) && done[0][1] === 'write-ask', '…and the next Save is over that: the number is in, the tier is not back', done || await standing());
  pC.close();
}
// 主开发 r8958 (a train cure): the hosts the stub answers for this Slack account — its Web API (slack.com) AND its files (files.slack.com:
// the fetch of attachments by itself, B-5ab4 part B unit 2, takes the planted history's files there through the adapter, on by default
// since that unit). Anything else is a miss, and the miss NAMES each call: its host, path, method and the product's frames that asked it
const callsOf = (text) => String(text).split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return { unparsable: l.slice(0, 160) }; } });
const SLACK_HOSTS = new Set(['slack.com', 'files.slack.com']);
const callerOf = (c) => (Array.isArray(c.by) && c.by.length ? c.by.join(' ← ') : 'no product frame');
// a REFUSED record (主开发 r8961: a host the stub does not answer is never sent, recorded with the mark) is a miss as well, named the same way
const missesOf = (calls) => calls.filter((c) => c.refused === true || !SLACK_HOSTS.has(c.host)).map((c) => ({ host: c.host, path: c.path, method: c.method, by: callerOf(c), ...(c.refused === true ? { refused: true } : {}), unparsable: c.unparsable }));
const stubCalls = callsOf(fs.readFileSync(path.join(STUB, 'calls.ndjson'), 'utf-8'));
const offHost = missesOf(stubCalls), fileCalls = stubCalls.filter((c) => c.host === 'files.slack.com');
ok(offHost.length === 0, `every vendor call went to the stub's Slack hosts (slack.com, files.slack.com), none refused (a host the stub does not answer is never sent): ${stubCalls.length} call(s), ${fileCalls.length} to files.slack.com${fileCalls.length ? ` — ${[...new Set(fileCalls.map((c) => `${c.path} by ${callerOf(c)}`))].join('; ')}` : ''}`,
  offHost.length ? { misses: offHost } : undefined);
// its RED CONTROL: one planted record off the Slack hosts — the same judge names it by host, path and caller
const planted = missesOf(callsOf(JSON.stringify({ at: 1, method: 'GET', host: 'gmail.googleapis.com', path: '/gmail/v1/users/me/messages', by: ['plantedCaller src/planted.js:1'] })));
ok(planted.length === 1 && planted[0].host === 'gmail.googleapis.com' && planted[0].path === '/gmail/v1/users/me/messages' && planted[0].by === 'plantedCaller src/planted.js:1',
  'RED CONTROL: a call the stub took off the Slack hosts is a miss NAMED by its host, path and caller (gmail.googleapis.com /gmail/v1/users/me/messages by plantedCaller src/planted.js:1)', planted);
const plantedRefused = missesOf(callsOf(JSON.stringify({ at: 2, method: 'GET', host: 'updates.example.test', path: '/check', by: ['plantedCheck src/planted.js:2'], refused: true })));
ok(plantedRefused.length === 1 && plantedRefused[0].refused === true && plantedRefused[0].host === 'updates.example.test' && plantedRefused[0].by === 'plantedCheck src/planted.js:2',
  'RED CONTROL: a call the stub REFUSED (never sent) is a miss named by its host, path and caller, marked refused', plantedRefused);

// ⑩ THE API LOG IS NEVER BLANK (lane channel-api-log-blank) — the hub's shape, a roster at the picker's cap
console.log('⑩ the API log is never blank: the hub\'s shape under a full roster, «Loading…», the error line, the empty state, keyed rows');
{
  const logFile = path.join(wt, 'data/channels', String(credId).replace(/[^A-Za-z0-9._-]/g, '_'), 'api.ndjson');
  // the hub's measured mix (2026-10-21, read only): 152 calls ran, 20 asked you (15 approved, 5 rejected), 7 refused
  const shape = []; let at = Date.now() - 8 * 86400e3, pn = 0;
  const push = (verdict, x = {}) => shape.push({ at: (at += 61e3), cred: credId, principal: { kind: 'agent', id: sid, name: 'api-agent' }, conv: sid, method: x.method || 'GET', host: 'slack.com', path: x.path || '/api/conversations.history', queryKeys: [], status: verdict === 'ok' || verdict === 'approved' ? 200 : null, bytes: 0, ms: 0, verdict, code: x.code || null, proposal: x.proposal || null, by: x.by || null, bodySha: null });
  for (let i = 0; i < 152; i++) {
    push('ok', { path: `/api/conversations.history/${i}` });
    if (i % 7 === 3 && pn < 20) { const id = `api-hub${pn}`; push('proposed', { method: 'POST', path: `/api/chat.postMessage/${pn}`, proposal: id }); push(pn < 15 ? 'approved' : 'rejected', { method: 'POST', path: `/api/chat.postMessage/${pn}`, proposal: id, by: 'user' }); pn++; }
    if (i % 21 === 10) push('refused', { code: 'api_budget' });
  }
  fs.writeFileSync(logFile, shape.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const tally = shape.reduce((o, l) => ({ ...o, [l.verdict]: (o[l.verdict] || 0) + 1 }), {});
  ok(shape.length === 199 && tally.ok === 152 && tally.proposed === 20 && tally.approved === 15 && tally.rejected === 5 && tally.refused === 7, `the hub's shape in the credential's log: ${shape.length} lines ${JSON.stringify(tally)}`);
  // the owner's roster: enough Task Groups that the picker's list sits at its cap (260 px)
  for (let i = 1; i <= 12; i++) await api('POST', '/api/tasks', { title: `Hub group ${String(i).padStart(2, '0')}` });
  const look = (p) => p.evaljs(`(() => { const d = document.getElementById('chan-api-dialog'); const log = d && d.querySelector('.chan-api-log'); if (!log) return null; const rows = [...log.querySelectorAll('.chan-api-logrow')], note = log.querySelector('.chan-api-lognote'), list = d.querySelector('.pp-list'); return { rows: rows.length, h: Math.round(log.getBoundingClientRect().height), sh: log.scrollHeight, note: note ? note.textContent : null, err: !!(note && note.classList.contains('chan-api-logerr')), first: rows[0] ? rows[0].textContent : null, listH: list ? Math.round(list.getBoundingClientRect().height) : 0, text: log.innerText.slice(0, 200), marked: !!(rows[0] && rows[0].__vsMark), markedAt: rows.findIndex((r) => r.__vsMark) }; })()`);
  // after the boot (app.ready): the splash covers the page until then — no person opens a dialog under it
  const openLog = async (p, until20 = true) => { await p.evaljs('app.ready.then(() => new Promise((r) => setTimeout(r, 800)))'); await openChat(p); return until(async () => { if (!(await p.evaljs(`!!document.getElementById('chan-api-dialog')`))) { await p.evaljs(`(() => { const row = document.querySelector('.chat-channel-touches .chat-channel-touch'); if (row) row.click(); return 1; })()`); return null; } const v = await look(p); return v && (!until20 || v.rows === 20) ? v : null; }, 20000); };
  const pH = await newPage({ lang: 'zh', width: 1400, height: 900 });
  const hub = await openLog(pH);
  const vis = await pH.evaljs(`(async () => { const r = document.querySelector('#chan-api-dialog .chan-api-logrow'); if (!r) return null; r.scrollIntoView({ block: 'center' }); await new Promise((q) => setTimeout(q, 300)); const b = r.getBoundingClientRect(), hit = document.elementFromPoint(Math.round(b.left + Math.min(b.width, 200) / 2), Math.round(b.top + b.height / 2)); return { onTop: !!(hit && (hit === r || r.contains(hit))), h: Math.round(b.height) }; })()`);
  ok(gateOf(hub) && hub.listH >= 250, `the owner's roster: the picker's list sits at its cap (${hub && hub.listH} px)`, hub);
  ok(gateOf(hub) && hub.rows === 20 && gateOf(/api\/conversations\.history\/151 · 200 · 已执行/.test(hub.first)) && !hub.note, `the log shows the hub's last 20 lines, newest first (${hub && hub.rows} rows)`, hub);
  ok(gateOf(hub) && hub.h >= Math.min(hub.sh, 170), `· measured: the log box keeps its height in the dialog's column — ${hub && hub.h} px of ${hub && hub.sh} (never squeezed to 0 by the roster above it)`, hub);
  ok(gateOf(vis) && gateOf(vis.onTop) && vis.h > 0, 'scrolled to, the newest line is on screen and on top (nothing covers it)', vis);
  { const fH = await formInFront(pH); ok(gateOf(fH) && gateOf(fH.window) && gateOf(fH.active) && verdictOf(fH.onTop), 'the API access form stands IN FRONT (its window active, nothing over it) — api-log-hub-shape.png is the form', fH); }
  ok(verdictOf(await pH.shot('api-log-hub-shape.png', '#chan-api-dialog .modal-content, #chan-api-dialog > *')), 'api-log-hub-shape.png');
  // KEYED: a re-draw (the credential picked again) patches the rows in place — a new line lands on top, the rest are the same nodes
  await pH.evaljs(`(() => { document.querySelector('#chan-api-dialog .chan-api-logrow').__vsMark = 1; return 1; })()`);
  fs.appendFileSync(logFile, JSON.stringify({ ...shape[shape.length - 1], at: Date.now(), path: '/api/conversations.history/new', proposal: null }) + '\n');
  await pH.evaljs(`(() => { const s = document.querySelector('#chan-api-dialog .chan-api-cred'); s.dispatchEvent(new Event('change')); return 1; })()`);
  const re = await until(async () => { const v = await look(pH); return v && /history\/new/.test(v.first || '') ? v : null; }, 10000);
  ok(gateOf(re) && re.rows === 20 && re.markedAt === 1, `a re-draw patches the keyed rows in place: the new line on top, the old newest row is the same node one below (at ${re && re.markedAt})`, re || await look(pH));
  pH.close();
  // «Loading…» at once, while the read is held; then the lines
  const pL = await newPage({ lang: 'zh', width: 1400, height: 900 });
  const held = [];
  pL.on.set('Fetch.requestPaused', (q) => { held.push(q.requestId); });
  await pL.cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/channels/api/*/log*', requestStage: 'Request' }] });
  const wait = await openLog(pL, false);
  await until(() => held.length > 0, 10000);
  const during = await look(pL);
  ok(held.length > 0 && gateOf(during) && during.note === '加载中…' && during.rows === 0, `while the read is held the log says 「${during && during.note}」 (never a blank box)`, during);
  for (const id of held.splice(0)) await pL.cdp('Fetch.continueRequest', { requestId: id });
  const after = await until(async () => { const v = await look(pL); return v && v.rows === 20 ? v : null; }, 10000);
  ok(gateOf(after) && !after.note, '…then the lines, the «Loading…» line gone', after || await look(pL));
  pL.close();
  // ONE error line: a 500, a failed fetch, a line that cannot be worded
  const errCase = async (name, answer) => {
    const p = await newPage({ lang: 'zh', width: 1400, height: 900 });
    p.on.set('Fetch.requestPaused', (q) => { answer(p, q.requestId); });
    await p.cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/channels/api/*/log*', requestStage: 'Request' }] });
    await openLog(p, false);
    const v = await until(async () => { const x = await look(p); return x && x.note && x.note !== '加载中…' ? x : null; }, 10000);
    p.close();
    return v;
  };
  const j64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
  const e500 = await errCase('500', (p, id) => p.cdp('Fetch.fulfillRequest', { requestId: id, responseCode: 500, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: j64({ ok: false, error: 'the ring could not be read' }) }));
  ok(gateOf(e500) && gateOf(e500.err) && e500.note === '无法读取 API 日志：the ring could not be read' && e500.rows === 0 && !/还没有调用/.test(e500.text), `a 500 ⇒ ONE error line saying why (「${e500 && e500.note}」), never «No calls yet»`, e500);
  const eNet = await errCase('net', (p, id) => p.cdp('Fetch.failRequest', { requestId: id, errorReason: 'ConnectionRefused' }));
  ok(gateOf(eNet) && gateOf(eNet.err) && gateOf(/^无法读取 API 日志：/.test(eNet.note)) && eNet.rows === 0, `a failed fetch ⇒ ONE error line (「${eNet && eNet.note}」)`, eNet);
  const good = (i) => ({ ...shape[i], at: shape[i].at });
  const eBad = await errCase('bad', (p, id) => p.cdp('Fetch.fulfillRequest', { requestId: id, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: j64({ ok: true, lines: [good(0), null, good(1)] }) }));
  ok(gateOf(eBad) && gateOf(eBad.err) && gateOf(/^无法读取 API 日志：/.test(eBad.note)) && eBad.rows === 2, `a line that cannot be worded ⇒ the lines that can + ONE error line (${eBad && eBad.rows} rows, 「${eBad && eBad.note}」)`, eBad);
  // the empty state
  fs.writeFileSync(logFile, '');
  const pE = await newPage({ lang: 'zh', width: 1400, height: 900 });
  await openLog(pE, false);
  const empty = await until(async () => { const v = await look(pE); return v && v.text.trim() && v.text.trim() !== '加载中…' ? v : null; }, 10000);
  ok(gateOf(empty) && empty.text.trim() === '还没有调用' && !empty.err && empty.rows === 0, `a credential with no calls says 「${empty && empty.text.trim()}」`, empty);
  pE.close();
}

// ⑪ THE LONGEST CARD ON A PHONE (row B-60d4)
console.log('⑪ a storage\'s long command on a phone: its For-you item says what it does not show, its card in the chat holds the whole and stays on the screen, on a desktop too');
{
  const cred = `mount:${STORE.id}`, N = 100, last = `draft-${N}.txt`;
  const given = await api('PUT', `/api/channels/api/${encodeURIComponent(cred)}/grants`, { grants: [{ principal: { kind: 'agent', id: sid, name: 'api-agent' }, tier: 'write-ask' }], base: await tiersBase(cred) });
  // a download to a folder that is not the conversation's: three technical lines (the command, where it runs, where it lands). Asked, never approved
  const words = ['copy', 'VS:reports/2026', '/srv/reports-archive', ...Array.from({ length: N }, (_, i) => ['--exclude', `quarter-${1 + (i % 4)}/draft-${String(i + 1).padStart(3, '0')}.txt`]).flat()], whole = `rclone ${words.join(' ')}`;
  const asked = await agentAsks(`vibespace-channels api ${cred} ${whole}`, { cred, rclone: words, cwd: ROOT });
  const pid = asked.json && asked.json.proposal && asked.json.proposal.id;
  ok(given.status === 200 && asked.status === 202 && gateOf(pid) && whole.length > 2000 && whole.endsWith(last), `a storage's command of ${whole.length} characters waits for the person`, { given: given.status, asked: String(asked.raw).slice(0, 400) });
  const p = await newPage({ lang: 'zh', width: 390, height: 844, touch: true });
  await p.evaljs('app.ready.then(() => new Promise((r) => setTimeout(r, 800)))');
  const OFF = `(root) => [...root.querySelectorAll('*')].filter((e) => e.offsetWidth && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map((e) => e.className + ' ' + Math.round(e.getBoundingClientRect().right))`;
  // the item first: a phone opens on the page of what waits; a folded row opens with a tap
  const item = await until(() => p.evaljs(`(async () => { const it = [...document.querySelectorAll('#phone-home .ut-item')].find((r) => /rclone copy VS:reports/.test(r.textContent)); if (!it || !it.offsetWidth) return null; if (!it.classList.contains('ut-open')) { it.click(); await new Promise((r) => setTimeout(r, 500)); } const cut = it.querySelector('.ut-api-cut'), a = it.querySelector('.ut-proposal-approve'); if (!cut || !cut.offsetWidth || !a || !a.offsetWidth) return null; a.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400)); return { cut: cut.textContent, above: cut.getBoundingClientRect().bottom <= a.getBoundingClientRect().top + 0.5, off: (${OFF})(it), title: it.querySelector('.ut-text').textContent }; })()`), 30000);
  ok(gateOf(item) && item.cut.includes(String(whole.length)) && item.cut.includes('1999') && gateOf(item.above) && !item.off.length && item.title.includes(String(whole.length)), `390 px: the item says above its Approve that the command is ${whole.length} characters long and how much of it stands there; nothing of it is off-screen`, item);
  ok(verdictOf(await p.shot('foryou-longest-phone-zh.png')), 'foryou-longest-phone-zh.png');
  await openChat(p);
  const read = (on = p) => on.evaljs(`(async () => { const c = document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid)}]'); if (!c || !c.offsetWidth) return null; const d = c.querySelector('.chan-api-tech'); d.open = true; c.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400));
    const R = (e) => e.getBoundingClientRect(), u = [...c.querySelectorAll('.chan-api-url')], a = c.querySelector('.chan-api-approve'), l = u[0], tn = l && l.firstChild; if (!tn || !a) return null;
    const g = document.createRange(); g.setStart(tn, tn.length - ${last.length}); g.setEnd(tn, tn.length); l.scrollTop = l.scrollHeight; const e = g.getBoundingClientRect(), b = R(l), lastSeen = e.top >= b.top - 1 && e.bottom <= b.bottom + 1; l.scrollTop = 0;
    return { lines: u.map((x) => x.textContent), apart: u.every((x, i) => !i || R(x).top >= R(u[i - 1]).bottom - 0.5), scrolls: l.clientHeight > 0 && l.scrollHeight > l.clientHeight + 1, lastSeen, card: Math.round(R(c).height), line: Math.round(R(l).height), screen: innerHeight, off: (${OFF})(c) }; })()`);
  const right = (r) => !!r && r.apart && r.scrolls && r.lastSeen && r.card <= r.screen;
  const card = await until(read, 30000);
  ok(gateOf(card) && card.lines.length === 3 && card.lines[0] === whole && card.lines[1] === `在 ${ROOT} 里运行` && card.lines[2] === '保存到 /srv/reports-archive', '390 px: the card in the chat holds the command\'s every character, the folder it runs in and where it lands, both said in the page\'s language', card);
  ok(right(card) && !card.off.length, `390 px: each of the three is a box of its own; the command scrolls inside its box (${card && card.line} px) to its last word; the card (${card && card.card} px) is no taller than the screen (${card && card.screen} px), nothing of it off-screen`, card);
  ok(verdictOf(await p.shot('api-card-longest-phone-zh.png')), 'api-card-longest-phone-zh.png');
  await p.evaljs(`(() => { const s = document.createElement('style'); s.textContent = '.chan-api-card .chan-api-tech .chan-api-url { display: inline !important; }'; document.head.append(s); return 1; })()`);
  const inline = await until(read, 10000);
  ok(gateOf(inline) && !inline.apart && !inline.scrolls && !right(inline), 'RED CONTROL: the same read of the same card with its lines drawn inline: they run into one and nothing scrolls', inline && { ...inline, lines: inline.lines.length });
  p.close();
  // the same card on a desktop, in the chat where the command was asked: as it first stands there, its details folded; then with them opened
  const d = await newPage({ lang: 'zh' });
  await d.evaljs('app.ready.then(() => new Promise((r) => setTimeout(r, 800)))');
  await openChat(d);
  const stands = (by) => d.evaljs(`(async () => { const c = document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid)}]'), a = c && c.querySelector('.chan-api-approve'), n = c && c.querySelector('.chan-api-reject'), list = c && c.closest('.chat-message-list'); if (!a || !n || !list || !c.offsetWidth) return null;
    ${by}.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400)); const L = list.getBoundingClientRect(), seen = (x) => { const b = x.getBoundingClientRect(); return b.height > 0 && b.top >= L.top - 0.5 && b.bottom <= L.bottom + 0.5; };
    return { opened: c.querySelector('.chan-api-tech').open, whole: seen(c), approve: seen(a), reject: seen(n), card: Math.round(c.getBoundingClientRect().height), chat: Math.round(L.height) }; })()`);
  const first = await until(async () => { const v = await stands('c'); return v && v.whole ? v : null; }, 30000) || await stands('c');
  ok(gateOf(first) && !first.opened && first.whole && first.approve && first.reject, `1400 px: the waiting command's card stands in the chat, the whole of it (${first && first.card} px) in the chat's own box (${first && first.chat} px), Approve and Reject with it`, first);
  ok(verdictOf(await d.shot('api-card-longest-desktop-zh.png')), 'api-card-longest-desktop-zh.png');
  const desk = await until(() => read(d), 30000), after = await stands('a');
  ok(gateOf(desk) && desk.lines.length === 3 && desk.lines[0] === whole && right(desk) && !desk.off.length && gateOf(after) && after.opened && after.approve && after.reject, '1400 px, its details opened: the command\'s every character, the folder and where it lands, each a box of its own, nothing off-screen; the chat scrolls to Approve and Reject', { ...(desk && { ...desk, lines: desk.lines.map((x) => x.slice(-60)) }), after });
  ok(verdictOf(await d.shot('api-card-longest-desktop-open-zh.png')), 'api-card-longest-desktop-open-zh.png');
  d.close();
  await api('POST', `/api/channels/api/proposals/${pid}/reject`, {});
}

// ⑫ A LONG BODY ON A PHONE (row B-46db): the item's fold draws what the call's card draws, and the whole body stands in a fold of its own in both
console.log('⑫ a call with a long body on a phone: what can be approved in For you is read there, whole, and on the card in the chat the same');
{
  const given = await api('PUT', `/api/channels/api/${encodeURIComponent(credId)}/grants`, { grants: [{ principal: { kind: 'agent', id: sid, name: 'api-agent' }, tier: 'write-ask' }], base: await tiersBase() });
  const text = `${Array.from({ length: 700 }, (_, i) => `line ${i + 1}`).join(' ')} the-last-word`, asked = await agentCalls('POST', '/api/chat.postMessage', { channel: 'C0VIBE', text }), pid = asked.json && asked.json.proposal && asked.json.proposal.id;
  const bytes = Buffer.byteLength(JSON.stringify({ channel: 'C0VIBE', text }));
  ok(given.status === 200 && asked.status === 202 && gateOf(pid) && bytes > 4096, `a call with a body of ${bytes} bytes waits for the person`, { given: given.status, asked: String(asked.raw).slice(0, 400) });
  const p = await newPage({ lang: 'zh', width: 390, height: 844, touch: true });
  await p.evaljs('app.ready.then(() => new Promise((r) => setTimeout(r, 800)))');
  const reads = () => p.evaljs(`window.__answers.filter((a) => /\\/proposals\\/${pid}\\/body$/.test(a.u)).map((a) => a.status)`);
  /** in `root`: the fold's heading pressed, then the inner fold's; what stands there, and nothing off the screen */
  const WHOLE = (root) => `const wait = async (fn) => { for (let i = 0; i < 60; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 150)); } return null; };
    const tech = ${root}.querySelector('[data-fold="tech"]'); if (!tech.open) tech.querySelector('summary').click();
    const inner = await wait(() => { const f = tech.querySelector('.chan-api-whole'); return f && f.offsetWidth ? f : null; }); if (!inner) return { why: 'no fold with the whole', tech: tech.textContent.slice(0, 200) };
    const start = tech.querySelector('.chan-api-body').textContent, said = (tech.querySelector('.chan-api-body-cut') || {}).textContent, name = inner.querySelector('summary').textContent, shut = !inner.open;
    inner.querySelector('summary').click();
    const box = inner.querySelector('.chan-api-body'); await wait(() => box.textContent.includes('the-last-word')); inner.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 400));
    const off = [...tech.querySelectorAll('*')].filter((e) => e.offsetWidth && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)).map((e) => e.className);
    const outer = tech.querySelector('.ut-detail'), oneScroll = !outer || outer.scrollHeight <= outer.clientHeight + 1;
    return { shut, name, said, oneScroll, startEnds: !start.includes('the-last-word'), whole: box.textContent, scrolls: box.scrollHeight > box.clientHeight + 1, address: (tech.querySelector('.chan-api-url') || {}).textContent, off };`;
  const right = (r) => gateOf(r) && r.shut === true && r.name === '完整请求正文' && gateOf(r.said) && r.said.includes(String(bytes)) && r.said.includes('4096') && r.said.includes('完整请求正文') && r.startEnds && r.whole === `{\n  "channel": "C0VIBE",\n  "text": "${text}"\n}` && r.scrolls && r.oneScroll && r.address === 'POST https://slack.com/api/chat.postMessage' && !r.off.length;
  const brief = (r) => r && { ...r, whole: r.whole && [r.whole.length, r.whole.slice(-40)] };
  const item = await until(() => p.evaljs(`(async () => { const f = document.querySelector('#phone-home .ut-api-tech[data-api=${JSON.stringify(pid)}]'), it = f && f.closest('.ut-item'); if (!it || !it.offsetWidth) return null; if (!it.classList.contains('ut-open')) { it.click(); await new Promise((r) => setTimeout(r, 500)); } if (!f.offsetWidth) return null; ${WHOLE("document.querySelector('#phone-home .ut-api-tech[data-api=" + JSON.stringify(pid) + "]').parentNode")} })()`), 30000);
  ok(right(item), `390 px: the item's fold, opened, says the body is ${bytes} bytes long and how much of it stands there; «完整请求正文» holds every character of it and scrolls; nothing off-screen`, brief(item));
  ok(JSON.stringify(await reads()) === '[200]', 'the whole body was read once, when its fold was opened', await reads());
  ok(verdictOf(await p.shot('foryou-long-body-phone-zh.png')), 'foryou-long-body-phone-zh.png');
  await openChat(p);
  const card = await until(() => p.evaljs(`(async () => { const c = document.querySelector('.chat-api-cards .chan-api-card[data-key=${JSON.stringify(pid)}]'); if (!c || !c.offsetWidth) return null; ${WHOLE('c')} })()`), 30000);
  ok(right(card), '390 px: the call\'s card in the chat the same', brief(card));
  ok(verdictOf(await p.shot('api-card-long-body-phone-zh.png')), 'api-card-long-body-phone-zh.png');
  p.close();
  // a desktop: there an item's detail is a box of 120 px that scrolls (on a phone it has no bound of its own); the call's card drawn in it must not be
  const d = await newPage({ lang: 'zh' });
  await d.evaljs('app.ready.then(() => new Promise((r) => setTimeout(r, 800)))');
  const inTray = `document.querySelector('#user-todos-popup .ut-api-tech[data-api=${JSON.stringify(pid)}]')`;
  const readTray = () => d.evaljs(`(async () => { const tb = document.getElementById('taskbar-user-todos'); if (tb && !(document.getElementById('user-todos-popup') || {}).offsetWidth) { tb.click(); await new Promise((r) => setTimeout(r, 500)); } const f = ${inTray}; if (!f || !f.offsetWidth) return null; ${WHOLE(`${inTray}.parentNode`)} })()`);
  const desk = await until(readTray, 30000);
  ok(right(desk), '1400 px: the item\'s fold in the For you list the same, and it scrolls in one box alone', brief(desk));
  ok(verdictOf(await d.shot('foryou-long-body-desktop-zh.png')), 'foryou-long-body-desktop-zh.png');
  await d.evaljs(`(() => { const s = document.createElement('style'); s.textContent = '.ut-api-tech .ut-detail:has(> .chan-api-in-item) { max-height: 120px !important; }'; document.head.append(s); return 1; })()`);
  const twice = await d.evaljs(`(() => { const o = ${inTray}.querySelector('.ut-detail'); return { over: o.scrollHeight > o.clientHeight + 1, tall: o.clientHeight }; })()`);
  ok(gateOf(twice) && twice.over === true && twice.tall <= 120, 'RED CONTROL: the same fold with the detail\'s own bound left on it: a scrolling box inside a scrolling box', twice);
  d.close();
  await api('POST', `/api/channels/api/proposals/${pid}/reject`, {});
}

{ // B-a2fc (主开发 r16016): what the hub started, ended by identity while the hub lives, judged; then what still runs, read
  const first = HUB.end().named, again = HUB.end().named;
  ok(first.includes(srv.pid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`);
  HUB.rest((n, c) => ok(c, n));
}
console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
if (fail && process.env.API_CHROME_DEBUG) console.error(srvLog.join('').slice(-3000));
process.exit(fail ? 1 : 0);
