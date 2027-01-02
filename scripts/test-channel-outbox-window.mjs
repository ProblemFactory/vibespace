#!/usr/bin/env node
// THE OUTBOX WINDOW IN A BROWSER (lane outbox-window-scroll-filter; the owner, 2026-10-22, the Outbox window 「发件箱」 at
// 2.369.342: «1 条待我审批 这一条在哪呢？而且这个界面需要优化下» + «这个窗口里不能滚动，只能拉长窗口才能看到下面那个要发的消息，太弱智
// 了吧»). Gate row `test-channel-outbox-window`, heavy tier — a scratch copy of this tree served by a REAL server, headless
// chrome, the UI in zh (the owner's language).
//
// ZERO vendor calls and no store seeding: the two reads the window makes — GET /api/channels/outbox and GET
// /api/channels/api — are answered by chrome's Fetch domain with THE OWNER'S SHAPE (157 message proposals, ONE waiting;
// 20 raw-API calls, all executed or refused — 12 deletes, 3 uploads to one folder, the rest refused).
//
//   ① 「待审批」 in the window's OWN 600 px: the list is the window's one scroll container (the toolbar over it, nothing
//      beside it); the waiting message is the FIRST row and on screen with no scroll and no resize — a press at the
//      centre of its 「批准…」 lands on it; the API section is ONE folded line with 「在「全部」里看」; no executed / refused row
//   ② 「批准…」 opens the card under its row with the keyboard on its Approve — the action is reachable
//   ③ 「全部」: scrollHeight > clientHeight, scrollTop moves (400 px) and the window keeps its 600 px; the last row is
//      reached at the bottom of the scroll
//   ④ every height: the window at 260 px — the list shrinks, the waiting row is still reached (scrolled to, then hit)
//   ⑤ the API rows are cards: «大开发 · 删除消息» · «删除 · 总是询问» · «×n» · «已执行»; no id / HTTP status /
//      size on any row; a row opens the card of each of its calls, whose ONE closed 技术细节 fold holds «对象 id：om_…»
//      and «返回：HTTP 200 · 36 B»
//   ⑥ RED CONTROL = the base's shape (THIS source with the API section mounted BESIDE the list, outside the census, and
//      the style without its two no-shrink rules — a shallow clone has no history to build the base from): at the same
//      600 px the waiting row is not where a press lands, executed rows sit under 「待审批」, the head counts 157
//   lane outbox-session-chip (the owner, 2026-11-05: «一个 agent 可能发多个 Outbox draft，有的要改有的不改，很难 keep track 每个 session
//   发了哪些、哪些被改过»), page 3 — three view-only chats over transcripts in the scratch HOME, the outbox answered with 3 proposals
//   drafted by the first (one waiting, one edited, one replaced) + 2 by another agent; the raw-API calls answered with the
//   owner's 20 (no conversation id) + 2 the first chat filed (`conv` = its id: one waiting, one executed) + ONE waiting call
//   the third chat filed (its only Outbox row) — round 2 (acceptance r1 N1): the chip and the filtered window count BOTH
//   ⑦ the chat that drafted wears «发件箱 · 5» + «2 条在等» (the accent) in its ONE chip bar; the API-only chat «发件箱 · 1» +
//      «1 条在等»; the other chat wears none
//   ⑧ a PRESS on the chip opens the Outbox filtered to that chat: the «由 <chat> 起草» chip at the top of the list, only its 3
//      cards newest first (the replaced one too) and its 2 API calls, the head «2 条等你审批 · 共 5 条提案» (the chip's numbers);
//      «你改过» / «已被替换» by name; the chip's × shows the whole Outbox in a plain open's view (round 3 m3: the filter's 「全部」 dies
//      with it — 「待审批」, the head counting all 28) and 「全部」 all 5 messages
//   ⑨ the session's right-click menu in the sidebar: «这个会话的发件箱» on the chat that drafted (the same filter) and on the
//      API-only chat (its one call), none on the other
//   ⑩ a live `channel-outbox-updated` frame on the page's socket (a 4th proposal, waiting) ⇒ «发件箱 · 6» + «3 条在等» and the
//      filtered window's 4th row — no reload, no extra read; then a live `channel-api-updated` (the owner approved the chat's
//      call) ⇒ ONE re-read of the existing route and «发件箱 · 6» + «2 条在等»
//   ⑪ a finger's target (acceptance r1 N3): the filter's × and «已被替换» measured ≥ 36 px in a 480-px render of the real CSS over
//      the window's own DOM and on the page under a coarse pointer (a 481-px render without one: the desktop sizes)
// PNGs (for the owner): $OUTBOX_WINDOW_SHOTS (default: <scratch>/shots, removed with it) outbox-awaiting-zh.png, outbox-all-zh.png,
// outbox-fold-zh.png, outbox-base-zh.png, chat-chip-zh.png, outbox-filtered-zh.png, chat-chip-live-zh.png, outbox-touch-480-zh.png,
// after-chip-rows-*, after-from-chip-row-*, after-from-tool-card-row-*, after-rejected-row-* (zh, en), after-see-them-in-all-en.png.
// Run: node scripts/test-channel-outbox-window.mjs   (SKIPs without chrome)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a suite's changed client is built as the product builds its own
import { loadPage } from './cdp-page-load.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channel-outbox-window'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1500) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000) => { const end = Date.now() + ms; for (;;) { let v; try { v = await fn(); } catch { v = null; } if (v || Date.now() > end) return v; await sleep(150); } };

const VNC_ENV = await vncEnv();
const ROOT = scratch('outbox-window');
const wt = path.join(ROOT, 'wt');
const SHOTS = process.env.OUTBOX_WINDOW_SHOTS || path.join(ROOT, 'shots');
for (const d of [wt, SHOTS]) fs.mkdirSync(d, { recursive: true });
const fakeHome = scratchHome('outbox-window-home', fs);
const chromeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'outbox-window-h-')), chromeRun = fs.mkdtempSync(path.join(os.tmpdir(), 'outbox-window-run-'));
fs.chmodSync(chromeRun, 0o700);
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
const build = (out) => buildClientBundle({ repo, root: wt, outFile: path.join(wt, out) });
// THE CONTROL BUNDLE + STYLE first — the base's shape: the API section BESIDE the list, drawing itself outside the census
const OBX = path.join(wt, 'src/lib/channel-outbox.js'), obxSrc = fs.readFileSync(OBX, 'utf-8');
const MOUNT = "  const apiSec = apiOutboxSection(app, { onRecords: (recs) => { apiCards = recs; draw(last); }, onAll });\n";
const PASS = "    const r = outboxNodes(app, list, ob, { view: pressAll ? 'all' : view, open, onToggle, onReview, apiCards, apiSection: apiSec, onAll });\n";
const CSS = path.join(wt, 'public/style.css'), cssSrc = fs.readFileSync(CSS, 'utf-8');
const NOSHRINK = ['\n.chan-outbox > .jobs-toolbar { flex-shrink: 0; }', '\n.chan-outbox-list > * { flex-shrink: 0; }'];
ok(obxSrc.split(MOUNT).length === 2 && obxSrc.split(PASS).length === 2 && verdictOf(NOSHRINK.every((r) => cssSrc.split(r).length === 2)), 'the control has its lines to cut: the API section mounted once and handed to the census once; the two no-shrink rules');
// …and one row per call, as the base drew them (no runs)
const VIEW = path.join(wt, 'src/lib/channel-api-card-view.js'), viewSrc = fs.readFileSync(VIEW, 'utf-8');
const RUNS = '    const runs = S.folded ? [] : runsOf(S.items, (r) => C.rowModel(r, { now }).runKey);\n';
ok(viewSrc.split(RUNS).length === 2, 'the control has its line to cut: the API rows are drawn as runs once');
fs.writeFileSync(OBX, editAnchor(editAnchor(obxSrc, MOUNT, '  const apiSec = apiOutboxSection(app);\n  root.insertBefore(apiSec.el, list);\n', "src/lib/channel-outbox.js"), PASS, '    const r = outboxNodes(app, list, ob, { view, open, onToggle, onReview, onAll });\n', "src/lib/channel-outbox.js"));
fs.writeFileSync(VIEW, editAnchor(viewSrc, RUNS, '    const runs = S.items.map((r) => ({ key: r.id, items: [r] }));\n', "src/lib/channel-api-card-view.js"));
build('public/bundle-control.js');
fs.writeFileSync(OBX, obxSrc);
fs.writeFileSync(VIEW, viewSrc);
fs.writeFileSync(path.join(wt, 'public/style-control.css'), NOSHRINK.reduce((s, r) => editAnchor(s, r, '', "the text a fold hands its step"), cssSrc));
build('public/bundle.js');

// THE OWNER'S SHAPE
const NOW = Date.now();
const LARK = { adapterId: 'lark', adapterLabel: 'Lark / 飞书', convKind: 'group', draftedBy: { kind: 'agent', id: 'a-1', name: '大开发' }, sendAs: 'user', identity: { sentAs: 'user', marking: 'none' }, policy: { mode: 'review', reasons: ['channel-policy'] } };
const MSGS = [];
for (let i = 0; i < 157; i++) MSGS.push({ ...LARK, id: `p-ow${i}`, convId: `oc_ow${i % 7}`, title: `项目群 ${i % 7}`, state: i === 101 ? 'awaiting-approval' : i % 9 ? 'sent' : 'rejected', text: i === 101 ? '今晚的发版说明：2.369.343 修好了发件箱的滚动。' : `第 ${i} 条消息`, at: NOW - (157 - i) * 60e3, updatedAt: NOW - (157 - i) * 60e3, ttlAt: NOW + 86400e3 });
const PEND = MSGS[101];
const apiRec = (i, o) => ({ id: `api-ow${i}`, cred: 'lark-1', credLabel: 'Lark · ops', host: 'open.feishu.cn', headers: { 'content-type': 'application/json' }, digest: `d-${i}`, at: NOW - 3600e3 + i * 60e3, tier: 'write-ask', ...o });
const DEL = (i) => apiRec(i, { status: 'ran', principal: { name: '大开发' }, method: 'DELETE', path: `/open-apis/im/v1/messages/om_x100b4${i}aa7c3e`, sensitive: 'delete', result: { status: 200, bytes: 36 } });
const UP = (i) => apiRec(i, { status: 'ran', principal: { name: '杂活' }, method: 'POST', path: '/open-apis/drive/v1/files/upload_all', body: JSON.stringify({ parent_node: 'doxlgPqF7a2b3c4d5e6f', file_name: `r${i}.png` }), bodyBytes: 512, sensitive: 'upload', result: { status: 200, bytes: 88 } });
const APIS = [];
for (let i = 0; i < 20; i++) APIS.push(i >= 4 && i < 7 ? UP(i) : i % 6 === 5 ? { ...DEL(i), status: 'rejected', decidedBy: 'user', result: null } : DEL(i));
const OUTBOX = { proposals: MSGS, accounts: [{ id: 'lark', kind: 'lark', label: 'Lark / 飞书' }] };
// lane outbox-session-chip: two conversations (view-only transcripts in the scratch HOME) — the first drafted 3 proposals
const SID_A = 'c0ffee00-0000-4000-8000-0000000051a1', SID_B = 'c0ffee00-0000-4000-8000-0000000051b2', SID_C = 'c0ffee00-0000-4000-8000-0000000051c3';
// the transcripts are filed under an /opt/… folder name, never the scratch cwd: src/fixture-guard.js keeps discovery off /tmp/vs-* dirs
const CWD = `/opt/outbox-window-conv-${process.pid}/work`;
const SID_D = 'c0ffee00-0000-4000-8000-0000000051d4', OCD_T0 = NOW - 600e3;
{
  const proj = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  let ts0 = NOW - 900e3;
  const ts = () => new Date((ts0 += 5e3)).toISOString();
  for (const [sid, ask, said] of [[SID_A, 'draft the release notes for the ops room', 'Drafted them — they wait in your Outbox.'], [SID_B, 'tidy the changelog', 'Tidied.'], [SID_C, 'pin the release notes in the ops room', 'Asked — the pin call waits for you.']]) {
    const lines = [
      { type: 'user', message: { role: 'user', content: ask }, uuid: `u-${sid.slice(-4)}`, timestamp: ts(), cwd: CWD, sessionId: sid },
      { type: 'assistant', message: { id: `msg_${sid.slice(-4)}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: said }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: `a-${sid.slice(-4)}`, timestamp: ts(), cwd: CWD, sessionId: sid },
    ];
    fs.writeFileSync(path.join(proj, `${sid}.jsonl`), lines.map((o) => JSON.stringify(o)).join('\n') + '\n');
  }
  // lane outbox-chip-door: the chat of the incident's shape — two channel calls (their tool cards carry the rows), every thread name invented
  const iso = (ms) => new Date(ms).toISOString();
  const call = (id, command, at) => [
    { type: 'assistant', message: { id: `msg_${id}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id, name: 'Bash', input: { command } }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: `a-${id}`, timestamp: iso(at), cwd: CWD, sessionId: SID_D },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'filed' }] }, uuid: `r-${id}`, timestamp: iso(at + 4e3), cwd: CWD, sessionId: SID_D },
  ];
  fs.writeFileSync(path.join(proj, `${SID_D}.jsonl`), [
    { type: 'user', message: { role: 'user', content: 'plan the club season' }, uuid: 'u-ocd', timestamp: iso(OCD_T0), cwd: CWD, sessionId: SID_D },
    ...call('toolu_ocd1', 'vibespace-channels send mail "Overcharge on order 42"', OCD_T0 + 5e3),
    ...call('toolu_ocd2', 'vibespace-channels reply mail/thread-4 "Kite festival permit"', OCD_T0 + 20e3),
    { type: 'assistant', message: { id: 'msg_ocd', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Drafted them all — they wait in your Outbox.' }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: 'a-ocd', timestamp: iso(OCD_T0 + 40e3), cwd: CWD, sessionId: SID_D },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n');
}
const DRAFT_A = { kind: 'agent', id: SID_A, name: 'draft the release notes' };
const CHIP_MSGS = [
  { ...LARK, id: 'p-osc-a1', convId: 'oc_ow1', title: '项目群 1', state: 'awaiting-approval', text: '发版说明第二版：修好了发件箱的滚动。', draftedBy: DRAFT_A, replaces: 'p-osc-a0', at: NOW - 60e3, updatedAt: NOW - 60e3, ttlAt: NOW + 86400e3 },
  { ...LARK, id: 'p-osc-a2', convId: 'oc_ow2', title: '项目群 2', state: 'sent', edited: true, text: '今晚 9 点发版（时间我改过）。', originalText: '今晚 8 点发版。', draftedBy: DRAFT_A, result: { vendorMessageId: 'om_osc2', parts: [{ part: 'text', ok: true }] }, at: NOW - 120e3, updatedAt: NOW - 120e3 },
  { ...LARK, id: 'p-osc-a0', convId: 'oc_ow1', title: '项目群 1', state: 'withdrawn', replacedBy: 'p-osc-a1', withdrawal: { by: DRAFT_A, why: 'replaced by p-osc-a1', at: NOW - 60e3 }, text: '发版说明第一版。', draftedBy: DRAFT_A, at: NOW - 180e3, updatedAt: NOW - 60e3 },
  { ...LARK, id: 'p-osc-o1', convId: 'oc_ow3', title: '项目群 3', state: 'sent', text: '别的 agent 发的', at: NOW - 240e3, updatedAt: NOW - 240e3 },
  { ...LARK, id: 'p-osc-o2', convId: 'oc_ow4', title: '项目群 4', state: 'rejected', text: '别的 agent 被拒的', at: NOW - 300e3, updatedAt: NOW - 300e3 },
];
const CHIP_OB = { proposals: CHIP_MSGS.slice(), accounts: OUTBOX.accounts };
// round 2 (acceptance r1 N1): the raw-API calls carry the drafting conversation's id (`conv` — server/channel-api.js
// fileProposal writes `conv: ctx.id`, the id a message proposal's draftedBy.id carries; the principal beside it)
const byConv = (sid, name) => ({ conv: sid, principal: { kind: 'agent', id: sid, name } });
const PIN = (i, sid, name, o = {}) => apiRec(i, { status: 'pending', ...byConv(sid, name), method: 'POST', path: '/open-apis/im/v1/pins', body: JSON.stringify({ message_id: `om_osc_pin${i}` }), bodyBytes: 40, offersAlways: true, ...o });
const CHIP_API = [
  PIN(40, SID_A, 'draft the release notes'),
  apiRec(41, { status: 'ran', ...byConv(SID_A, 'draft the release notes'), method: 'GET', path: '/open-apis/im/v1/chats/oc_ow1', result: { status: 200, bytes: 512 } }),
  PIN(42, SID_C, 'pin the release notes'),
  ...APIS,
];

const PORT = await freePort(), CDP_PORT = await freePort();
const BASE = `http://127.0.0.1:${PORT}`;
const srvLog = [];
const srv = spawn(process.execPath, ['server.js'], {
  cwd: wt, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, PATH: `${path.join(wt, 'data/bin')}:${process.env.PATH}`, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' },
});
for (const s of [srv.stdout, srv.stderr]) s.on('data', (d) => { srvLog.push(String(d)); if (srvLog.length > 400) srvLog.shift(); });
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun, DISPLAY: `:${200 + (process.pid % 500)}` } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv.kill('SIGKILL'); } catch {}
  for (const r of [ROOT, fakeHome]) { try { endRootedProcesses(r); } catch {} }
  if (!process.env.OUTBOX_WINDOW_KEEP) for (const d of [ROOT, fakeHome, chromeHome, chromeRun]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
ok(verdictOf(await until(async () => (await fetch(`${BASE}/api/home`)).ok, 40000)), 'the scratch server booted', srvLog.join('').slice(-600));

// ── CHROME ──
const WebSocket = require('ws');
await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).ok, 20000);
async function newPage({ control = false, outbox = OUTBOX, api = APIS, lang = 'zh', approve = null, bundle = null } = {}) {
  const tgt = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map(), on = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method && on.has(m.method)) on.get(m.method)(m.params); });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });
  // the two store reads answered with the owner's shape; the control page also takes the base-shaped bundle + style
  const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64');
  const served = { outbox: 0, api: 0 };
  on.set('Fetch.requestPaused', (p) => {
    const u = new URL(p.request.url);
    const reply = (type, body) => cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: type }, { name: 'Cache-Control', value: 'no-store' }], body });
    if (p.request.method === 'GET' && u.pathname === '/api/channels/outbox') { served.outbox++; return reply('application/json', b64(typeof outbox === 'function' ? outbox() : outbox)); }
    // B-82c2 round wke4s5jp9: a page whose Outbox is a REAL engine in this process — its approve press goes to that engine (the
    // route's own arguments; the route's status: 409 for a refusal the card draws, as answer3 maps them)
    const am = /^\/api\/channels\/outbox\/([^/]+)\/approve$/.exec(u.pathname);
    if (approve && p.request.method === 'POST' && am) return Promise.resolve(approve(decodeURIComponent(am[1]), JSON.parse(p.request.postData || '{}'))).then(([status, body]) => cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Cache-Control', value: 'no-store' }], body: b64(body) }));
    if (bundle && u.pathname === '/bundle.js') return reply('application/javascript', fs.readFileSync(path.join(wt, 'public', bundle)).toString('base64'));
    if (p.request.method === 'GET' && u.pathname === '/api/channels/api') { served.api++; return reply('application/json', b64({ cards: api })); }
    if (control && u.pathname === '/bundle.js') return reply('application/javascript', fs.readFileSync(path.join(wt, 'public/bundle-control.js')).toString('base64'));
    if (control && u.pathname === '/style.css') return reply('text/css', fs.readFileSync(path.join(wt, 'public/style-control.css')).toString('base64'));
    return cdp('Fetch.continueRequest', { requestId: p.requestId });
  });
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/channels/outbox*', requestStage: 'Request' }, { urlPattern: '*/api/channels/api', requestStage: 'Request' }, ...(control || bundle ? [{ urlPattern: '*/bundle.js*', requestStage: 'Request' }, { urlPattern: '*/style.css*', requestStage: 'Request' }] : [])] });
  const evaljs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result && r.result.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('vibespace.lang',${JSON.stringify(lang)})}catch{}` });
  // (主开发 r1291) THE ONE PAGE LOAD (scripts/cdp-page-load.mjs): the wait is tied to this navigation's document; a load of the
  // suite-built CONTROL bundle prints its time and its asks (the stronger wait below — the window manager and the sidebar — stays)
  const call = async (method, params) => { const m = await cdp(method, params); if (m && m.error) throw new Error(`${method}: ${m.error.message}`); return m && m.result; };
  const lp = await loadPage(call, `${BASE}/`, { who: 'test-channel-outbox-window', bootMs: 40000 });   // the 40 s its page had before the move
  if (control) console.log(`  · a mutant load (the suite's own CONTROL bundle): the app booted in ${lp.ms} ms (${lp.asks} ask(s))`);
  const loaded = await until(() => evaljs("!!(window.app && window.app.wm && window.app.sidebar) && (() => { const l = document.getElementById('loading-screen'); return !l || !l.isConnected || getComputedStyle(l).display === 'none' || Number(getComputedStyle(l).opacity) === 0; })()"), 40000);
  const shot = async (file) => {
    const box = await evaljs(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox'); if (!w) return null; const r = w.element.getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth), height: Math.min(r.height, innerHeight) }; })()`);
    const r = await cdp('Page.captureScreenshot', { format: 'png', ...(box ? { clip: { ...box, scale: 1 } } : {}) });
    if (r.result && r.result.data) fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64'));
    return !!(r.result && r.result.data);
  };
  return { cdp, evaljs, shot, loaded, served, close: () => { try { ws.close(); } catch {} } };
}
// THE MEASURE — the window, its list, the waiting row and what a press at its 「批准…」 hits; the visible API rows
const MEASURE = `(() => {
  const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox');
  if (!w) return null;
  const win = w.element, root = win.querySelector('.chan-outbox'), list = win.querySelector('.chan-outbox-list');
  const R = (e) => { const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), height: Math.round(b.height) }; };
  const lb = list.getBoundingClientRect();
  const inList = (e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= lb.top - 1 && b.bottom <= lb.bottom + 1; };
  const pend = win.querySelector('.chan-orow[data-orow=${JSON.stringify(PEND.id)}]');
  const btn = pend && pend.querySelector('[data-review]');
  let hit = false;
  if (btn) { const b = btn.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); hit = !!e && btn.contains(e); }
  const rows = [...list.querySelectorAll('.chan-orow')];
  const shown = (e) => !!e.offsetParent && e.getBoundingClientRect().height > 0;
  const apiHead = win.querySelector('.chan-api-outbox .chan-outbox-sec');
  const allBtn = apiHead && apiHead.querySelector('.chan-outbox-sec-all');
  return {
    win: R(win), list: { ...R(list), sh: list.scrollHeight, ch: list.clientHeight, st: list.scrollTop, overflowY: getComputedStyle(list).overflowY },
    kids: [...root.children].map((c) => c.className), summary: win.querySelector('.jobs-summary').textContent,
    first: rows[0] ? rows[0].dataset.orow || rows[0].dataset.key : null, pendIn: !!pend && list.contains(pend), pendVisible: !!pend && inList(pend), hit,
    apiRows: [...win.querySelectorAll('.chan-api-orow')].filter(shown).map((r) => ({ fate: r.dataset.fate, text: r.innerText.replace(/\\s+/g, ' ').trim() })),
    apiFolded: !!apiHead && shown(apiHead) && !!allBtn && shown(allBtn), allWords: allBtn ? allBtn.textContent : null, apiHeadWords: apiHead ? (apiHead.querySelector('.chan-outbox-sec-words') || apiHead).textContent : null,
    msgRows: rows.filter((r) => r.dataset.orow).length,
  };
})()`;
const openOutbox = (p) => p.evaljs(`(async () => { for (const w of [...app.wm.windows.values()]) if (w.type === 'channel-outbox') app.wm.closeWindow(w.id); app.openChannelOutbox(); for (let i = 0; i < 80; i++) { const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox'); if (w && w.element.querySelector('.chan-orow[data-orow]') && w.element.querySelector('.chan-api-outbox .chan-outbox-sec, .chan-api-orow')) return true; await new Promise((r) => setTimeout(r, 150)); } return false; })()`);

const p1 = await newPage();
ok(verdictOf(p1.loaded), 'page 1 (zh, 1400 × 1000) loaded the app');
ok(verdictOf(await openOutbox(p1)), 'the Outbox window opens and draws the owner\'s shape');
await sleep(400);
// ① 「待审批」 in the window's own 600 px
const m1 = await p1.evaljs(MEASURE);
ok(gateOf(m1) && p1.served.outbox >= 1 && p1.served.api >= 1 && m1.summary === '1 条等你审批 · 共 177 条提案', '① the head is the census over the owner\'s shape: «1 条等你审批 · 共 177 条提案» (157 message proposals + 20 API calls)', m1 && m1.summary);
ok(gateOf(m1) && m1.win.height <= 602 && m1.kids.length === 2 && gateOf(/jobs-toolbar/.test(m1.kids[0])) && gateOf(/chan-outbox-list/.test(m1.kids[1])) && m1.list.overflowY === 'auto' && m1.list.height > 300,
  `① the window keeps its 600 px and is the toolbar over ONE list (the list ${m1 && m1.list.height} px, overflow-y auto) — no section beside it`, m1 && { win: m1.win, kids: m1.kids, list: m1.list });
ok(gateOf(m1) && m1.first === PEND.id && gateOf(m1.pendIn) && gateOf(m1.pendVisible) && gateOf(m1.hit) && m1.msgRows === 1,
  '① 「待审批」: the waiting message is the FIRST row, on screen with no scroll and no resize, and a press at its 「批准…」 lands on it', m1 && { first: m1.first, visible: m1.pendVisible, hit: m1.hit, rows: m1.msgRows });
ok(gateOf(m1) && m1.apiRows.length === 0 && gateOf(m1.apiFolded) && m1.allWords === zhSays('See them in All') && m1.apiHeadWords === 'API 调用 · 0 个等你决定 · 共 20 个',
  '① the API section (nothing of it waits) is ONE folded line «API 调用 · 0 个等你决定 · 共 20 个» + 「在「全部」里看」 — no executed or refused row under 「待审批」', m1 && { rows: m1.apiRows.slice(0, 3), folded: m1.apiFolded, words: m1.apiHeadWords });
ok(verdictOf(await p1.shot('outbox-awaiting-zh.png')), 'outbox-awaiting-zh.png');
// ② the action is reachable: 「批准…」 opens the card under its row, the keyboard on its Approve
const rv = await p1.evaljs(`(async () => { const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox'); w.element.querySelector('.chan-orow[data-orow=${JSON.stringify(PEND.id)}] [data-review]').click(); await new Promise((r) => setTimeout(r, 300)); const card = w.element.querySelector('.chan-prop[data-proposal=${JSON.stringify(PEND.id)}]'); const a = document.activeElement; const lb = w.element.querySelector('.chan-outbox-list').getBoundingClientRect(), ab = a.getBoundingClientRect(); return { card: !!card, focused: !!card && card.contains(a) && a.hasAttribute('data-approve'), inView: ab.top >= lb.top - 1 && ab.bottom <= lb.bottom + 1, words: a.textContent }; })()`);
ok(gateOf(rv) && gateOf(rv.card) && gateOf(rv.focused) && verdictOf(rv.inView), '② 「批准…」 opens the waiting card under its row with the keyboard on its Approve, in view — the decision is reachable', rv);
// ③ 「全部」: the list scrolls; the window keeps its height; the last row is reached
await p1.evaljs(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox'); w.element.querySelector('.chan-seg [data-view="all"]').click(); return 1; })()`);
await sleep(500);
const m3 = await p1.evaljs(MEASURE);
const sc = await p1.evaljs(`(async () => { const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox'); const l = w.element.querySelector('.chan-outbox-list'); l.scrollTop = 400; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))); const at = l.scrollTop; l.scrollTop = l.scrollHeight; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))); const kids = [...l.querySelectorAll('.chan-orow, .chan-api-orow')]; const last = kids[kids.length - 1], lb = l.getBoundingClientRect(), b = last.getBoundingClientRect(); const e = document.elementFromPoint(b.left + 20, b.top + b.height / 2); return { at, bottom: Math.round(l.scrollTop + l.clientHeight) >= l.scrollHeight - 1, lastSeen: b.bottom <= lb.bottom + 1 && b.top >= lb.top - 1 && !!e && last.contains(e), win: Math.round(w.element.getBoundingClientRect().height) }; })()`);
ok(gateOf(m3) && m3.msgRows === 157 && m3.list.sh > m3.list.ch && gateOf(sc) && sc.at === 400 && gateOf(sc.bottom) && gateOf(sc.lastSeen) && sc.win <= 602,
  `③ 「全部」: 157 message rows + the API rows in ONE list that scrolls (scrollHeight ${m3 && m3.list.sh} > clientHeight ${m3 && m3.list.ch}), scrollTop moves to 400, the last row is reached at the bottom — the window stays ${sc && sc.win} px`, { m3: m3 && m3.list, sc });
ok(verdictOf(await p1.shot('outbox-all-zh.png')), 'outbox-all-zh.png');
// ⑤ the API rows are cards + the fold
const api = await p1.evaljs(`(async () => {
  const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox');
  const rows = [...w.element.querySelectorAll('.chan-api-orow')];
  const face = rows.map((r) => ({ head: r.querySelector('.chan-api-orow-head').textContent, chip: r.querySelector('.chan-api-orow-chip').hidden ? '' : r.querySelector('.chan-api-orow-chip').textContent, n: r.querySelector('.chan-api-orow-count').hidden ? '' : r.querySelector('.chan-api-orow-count').textContent, out: r.querySelector('.chan-api-orow-out').textContent, text: r.innerText }));
  const del = rows.find((r) => /大开发 · 删除消息/.test(r.textContent) && r.dataset.fate === 'ran');
  del.scrollIntoView({ block: 'center' });
  del.click();
  await new Promise((r) => setTimeout(r, 300));
  const card = del.nextElementSibling;
  const fold = card && card.querySelector('details.chan-api-tech');
  const res = { face, count: Number(del.dataset.count), card: !!card && card.classList.contains('chan-api-card'), closed: !!fold && !fold.open, foldText: fold ? fold.textContent : '', head: !!(card && card.querySelector('.chan-api-head')) };
  if (fold) { fold.open = true; fold.scrollIntoView({ block: 'center' }); }
  return res;
})()`);
const faces = (api && api.face) || [];
ok(faces.length === 7 && gateOf(faces.some((f) => f.head === '大开发 · 删除消息' && f.chip === '删除 · 总是询问' && f.out === '已执行')) && gateOf(faces.some((f) => f.head === '杂活 · 上传文件到文件夹' && f.n === '×3' && f.out === '已执行')) && verdictOf(faces.some((f) => f.out === '已拒绝')),
  '⑤ the API rows read «大开发 · 删除消息» · «删除 · 总是询问» · «已执行» — the three uploads ONE row «杂活 · 上传文件到文件夹 ×3», a refused one «已拒绝» (20 calls, 7 rows)', faces.map((f) => `${f.head} | ${f.chip} | ${f.n} | ${f.out}`));
ok(gateOf(faces.length) && verdictOf(faces.every((f) => !/om_|doxlg|\b200\b|\d+ ?B\b|https?:|open-apis/.test(f.text))), '⑤ no row carries an id, an HTTP status, a size or a path', faces.map((f) => f.text));
ok(gateOf(api) && gateOf(api.card) && gateOf(api.closed) && !api.head && gateOf(/对象 id：om_x100b4/.test(api.foldText)) && gateOf(/返回：HTTP 200 · 36 B/.test(api.foldText)) && api.count >= 2,
  '⑤ a row opens the card of each of its calls (the row not repeated); its ONE closed 技术细节 fold holds «对象 id：om_…» and «返回：HTTP 200 · 36 B»', api && { count: api.count, closed: api.closed, fold: api.foldText.slice(0, 240) });
await sleep(200);
ok(verdictOf(await p1.shot('outbox-fold-zh.png')), 'outbox-fold-zh.png');
// ④ every height: back to 「待审批」, the window at 260 px — the list shrinks, the waiting row is reached
const m4 = await p1.evaljs(`(async () => { const w = [...app.wm.windows.values()].find((x) => x.type === 'channel-outbox'); w.element.querySelector('.chan-seg [data-view="awaiting"]').click(); w.element.style.height = '260px'; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 200))); const row = w.element.querySelector('.chan-orow[data-orow=${JSON.stringify(PEND.id)}]'); row.scrollIntoView({ block: 'nearest' }); await new Promise((r) => setTimeout(r, 100)); return 1; })()`).then(() => p1.evaljs(MEASURE));
ok(gateOf(m4) && m4.win.height <= 262 && m4.list.height > 0 && gateOf(m4.pendVisible) && gateOf(m4.hit) && m4.first === PEND.id,
  `④ at 260 px the list shrinks (${m4 && m4.list.height} px) and the waiting row is still reached — a press at its 「批准…」 lands on it`, m4 && { win: m4.win, list: m4.list, visible: m4.pendVisible, hit: m4.hit });
p1.close();

// ⑥ RED CONTROL — the base's shape, the same data, the same 600 px
const p2 = await newPage({ control: true });
ok(verdictOf(p2.loaded), 'page 2 (the control bundle + style) loaded the app');
ok(verdictOf(await openOutbox(p2)), 'the control\'s Outbox window opens');
await sleep(400);
const m6 = await p2.evaljs(MEASURE);
ok(gateOf(m6) && m6.kids.length === 3 && m6.list.height < 80 && !m6.pendVisible && !m6.hit && m6.apiRows.filter((r) => r.fate !== 'pending').length === 20 && m6.summary === '1 条等你审批 · 共 157 条提案',
  `⑥ RED CONTROL (the base's shape): the API section BESIDE the list squeezes it to ${m6 && m6.list.height} px — the waiting row is off screen and not where a press lands; ${m6 && m6.apiRows.length} executed / refused API rows show under 「待审批」; the head counts 157 — legs ①'s would be red`, m6 && { kids: m6.kids, list: m6.list, visible: m6.pendVisible, hit: m6.hit, api: m6.apiRows.length, summary: m6.summary });
ok(verdictOf(await p2.shot('outbox-base-zh.png')), 'outbox-base-zh.png');
p2.close();

// ── lane outbox-session-chip: ⑦–⑩ a conversation wears its Outbox ──
const J = JSON.stringify;
const p3 = await newPage({ outbox: CHIP_OB, api: CHIP_API });
ok(verdictOf(p3.loaded), 'page 3 (zh, the chip\'s outbox: 3 proposals of one conversation + 2 of another agent; its 2 API calls + the API-only chat\'s 1 + the owner\'s 20) loaded the app');
await p3.evaljs(`app.viewSession(${J(SID_A)}, ${J(CWD)}, 'Writer'); app.viewSession(${J(SID_B)}, ${J(CWD)}, 'Quiet'); app.viewSession(${J(SID_C)}, ${J(CWD)}, 'Caller'); true`);
const CHATV = (sid) => `[...app.sessions.values()].find((x) => x && String(x.sessionId || '').includes(${J(sid)}) && x._statusBar)`;
const CHIP = (sid) => `(() => { const v = ${CHATV(sid)}; const b = v && v._statusBar._element; return b ? b.querySelector('.chat-status-outbox') : null; })()`;
const chipFace = (sid) => p3.evaljs(`(() => { const v = ${CHATV(sid)}; if (!v) return { view: false }; const bar = v._statusBar._element; const c = bar.querySelector('.chat-status-outbox'); if (!c) return { view: true, chip: false, bar: [...bar.children].map((x) => x.className).join(' | ') }; const perm = bar.querySelector('.chat-status-perm'); const w = c.querySelector('.chat-status-outbox-wait'); return { view: true, chip: true, text: c.querySelector('.chat-status-outbox-text').textContent, wait: w ? w.textContent : '', waiting: c.classList.contains('chat-status-outbox-waiting'), color: getComputedStyle(c).color, accent: (() => { const s = document.createElement('span'); s.style.color = 'var(--accent)'; bar.appendChild(s); const a = getComputedStyle(s).color; s.remove(); return a; })(), oneBar: c.parentElement === bar && !!perm && !!(perm.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING), tip: c.title, svg: !!c.querySelector('svg') }; })()`);
await until(() => p3.evaljs(`(() => { const a = ${CHIP(SID_A)}; return !!a && /5/.test(a.textContent) && !!${CHIP(SID_C)} && !!(${CHATV(SID_B)}); })()`), 30000);
await sleep(600);
const fa = await chipFace(SID_A), fb = await chipFace(SID_B), fc = await chipFace(SID_C);
ok(gateOf(fa) && gateOf(fa.chip) && fa.text === '发件箱 · 5' && fa.wait === '2 条在等' && gateOf(fa.waiting) && fa.color === fa.accent && gateOf(fa.oneBar) && gateOf(fa.svg) && verdictOf(/2 个 API 调用/.test(fa.tip)),
  '⑦ the chat that drafted wears «发件箱 · 5» + «2 条在等» (3 proposals + 2 API calls, 1 + 1 waiting) in the accent colour, an SVG icon, in its ONE chip bar (on row 2, after row 1\'s permission mode — the strip\'s table, lane mask-value-shape)', fa);
ok(gateOf(fc) && gateOf(fc.chip) && fc.text === '发件箱 · 1' && fc.wait === '1 条在等' && verdictOf(fc.waiting), '⑦ N1 the chat whose ONLY Outbox row is a waiting API call wears «发件箱 · 1» + «1 条在等»', fc);
ok(gateOf(fb) && gateOf(fb.view) && gateOf(fb.chip) && fb.text === '发件箱 · 0' && !fb.waiting, '⑦ the chat that drafted nothing wears «发件箱 · 0» — the outbox is ALWAYS findable (the strip\'s table; the cure of 644a67ec2), nothing waiting', fb);
const shotOf = async (file, expr) => {
  const box = await p3.evaljs(`(() => { const e = ${expr}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth), height: Math.min(r.height, innerHeight) }; })()`);
  const r = await p3.cdp('Page.captureScreenshot', { format: 'png', ...(box && box.width > 0 ? { clip: { ...box, scale: 1 } } : {}) });
  if (r.result && r.result.data) fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64'));
  return !!(r.result && r.result.data);
};
const CHATWIN = (sid) => `(() => { const v = ${CHATV(sid)}; return v && v._statusBar._element ? v._statusBar._element.closest('.window') : null; })()`;
await p3.evaljs(`(() => { const w = ${CHATWIN(SID_A)}; if (w) { w.style.left = '20px'; w.style.top = '20px'; w.style.width = '640px'; w.style.height = '520px'; w.style.zIndex = '5000'; } return 1; })()`);
await sleep(300);
ok(verdictOf(await shotOf('chat-chip-zh.png', CHATWIN(SID_A))), 'chat-chip-zh.png');
// ⑧ a PRESS (CDP mouse) at the chip's centre — it must land on the chip
const press = async (p, expr, button = 'left') => {
  const b = await p.evaljs(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const h = document.elementFromPoint(x, y); return { x, y, lands: !!h && (h === e || e.contains(h)) }; })()`);
  if (!b) return null;
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await p.cdp('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: type === 'mouseMoved' ? 'none' : button, clickCount: 1 });
  return b;
};
const OBWIN = `[...app.wm.windows.values()].find((x) => x.type === 'channel-outbox')`;
const FILTERED = `(() => { const w = ${OBWIN}; if (!w) return null; const l = w.element.querySelector('.chan-outbox-list'); const f = l.querySelector(':scope > .chan-outbox-filter'); const rows = [...l.querySelectorAll('.chan-orow[data-orow]')]; return { first: l.firstElementChild ? l.firstElementChild.className : null, filter: f ? f.querySelector('.chan-outbox-filter-text').textContent : null, x: !!(f && f.querySelector('.chan-outbox-filter-x svg')), rows: rows.map((r) => r.dataset.orow), api: [...l.querySelectorAll('.chan-api-orow')].map((r) => r.dataset.key).sort(), marks: Object.fromEntries(rows.map((r) => [r.dataset.orow, [...r.querySelectorAll('.chan-prop-state, .chan-prop-mark')].map((m) => m.textContent).join(' | ')])), summary: w.element.querySelector('.jobs-summary').textContent }; })()`;
const SEG = `(() => { const w = ${OBWIN}; const b = w && w.element.querySelector('.chan-seg .chan-seg-on'); return b ? b.dataset.view : null; })()`;
const NAME_A = `(() => { const v = ${CHATV(SID_A)}; return v ? String((v.winInfo && (v.winInfo.name || v.winInfo.title)) || '').split(' — ')[0] : null; })()`;
const nameA0 = await p3.evaljs(NAME_A);
const pr = await press(p3, CHIP(SID_A));
await until(() => p3.evaljs(`(() => { const w = ${OBWIN}; return !!w && !!w.element.querySelector('.chan-orow[data-orow]'); })()`), 15000);
await sleep(400);
const f8 = await p3.evaljs(FILTERED);
// the chat's name as its window says it now (discovery may have retitled the view-only chat by the time of the press)
const nameA = await p3.evaljs(NAME_A);
ok(gateOf(pr) && verdictOf(pr.lands), '⑧ a press at the chip\'s centre lands on the chip', pr);
const seg8 = await p3.evaljs(SEG);
ok(gateOf(f8) && gateOf(/chan-outbox-filter/.test(f8.first || '')) && !!nameA && gateOf([nameA0, nameA].some((n) => f8.filter === `由 ${n} 起草`)) && gateOf(f8.x) && seg8 === 'awaiting' && J(f8.rows) === J(['p-osc-a1']) && J(f8.api) === J(['api-ow40']) && f8.summary === '2 条等你审批 · 共 5 条提案',
  '⑧ …it opens the Outbox FILTERED on what WAITS (lane outbox-chip-door): «由 <the chat\'s name> 起草» (a removable chip, ×) at the top of the list; 「待审批」: that chat\'s waiting card and its waiting API call; the head «2 条等你审批 · 共 5 条提案» = the chip\'s numbers', { seg8, f8 });
await p3.evaljs(`(() => { const w = ${OBWIN}; const b = w && w.element.querySelector('.chan-seg [data-view="all"]'); if (b) b.click(); return 1; })()`);
await sleep(300);
const f8all = await p3.evaljs(FILTERED);
ok(gateOf(f8all) && J(f8all.rows) === J(['p-osc-a1', 'p-osc-a2', 'p-osc-a0']) && J(f8all.api) === J(['api-ow40', 'api-ow41']),
  '⑧ …「全部」: its 3 cards, newest first — the replaced one too — and its 2 API calls', f8all);
ok(gateOf(f8all) && gateOf(f8all.marks) && f8all.marks['p-osc-a2'] === '已发送 | 你改过' && f8all.marks['p-osc-a0'] === '已撤回 | 已被替换' && f8all.marks['p-osc-a1'] === '等你审批',
  '⑧ each card says it by name: «你改过» (the owner edited it), «已被替换» (the agent replaced it), beside its state', f8all && f8all.marks);
await p3.evaljs(`(() => { const w = ${OBWIN}; const b = w && w.element.querySelector('.chan-seg [data-view="awaiting"]'); if (b) b.click(); return 1; })()`);
await sleep(200);
if (!f8) await p3.evaljs('app.openChannelOutbox(); true');   // the base: no chip, no filter — the plain window for the «before» picture
await sleep(300);
await p3.evaljs(`(() => { const w = ${OBWIN}; if (w) { w.element.style.left = '680px'; w.element.style.top = '20px'; } return 1; })()`);
await sleep(200);
ok(verdictOf(await shotOf('outbox-filtered-zh.png', `(${OBWIN} || {}).element`)), 'outbox-filtered-zh.png');
const px = await press(p3, `(() => { const w = ${OBWIN}; return w ? w.element.querySelector('.chan-outbox-filter-x') : null; })()`);
await sleep(400);
const f8x = await p3.evaljs(FILTERED), seg8x = await p3.evaljs(SEG);
// round 3 (acceptance r2 m3): the filter's All went with the filter — the whole Outbox in the view a plain open shows (Awaiting:
// the waiting rows of every section, the head counting all 28); 「全部」 pressed: all 5 message proposals
const pa8 = await press(p3, `(() => { const w = ${OBWIN}; return w ? w.element.querySelector('.chan-seg [data-view="all"]') : null; })()`);
await sleep(300);
const f8a = await p3.evaljs(FILTERED);
ok(gateOf(px) && gateOf(px.lands) && gateOf(f8x) && f8x.filter === null && !f8x.x && seg8x === 'awaiting' && J(f8x.rows) === J(['p-osc-a1']) && J(f8x.api) === J(['api-ow40', 'api-ow42']) && f8x.summary === '3 条等你审批 · 共 28 条提案' && gateOf(pa8) && gateOf(pa8.lands) && gateOf(f8a) && f8a.rows.length === 5,
  '⑧ a press on the chip\'s × removes the filter — the chip gone, the whole Outbox in a plain open\'s view (「待审批」: its waiting rows, the head «3 条等你审批 · 共 28 条提案»); 「全部」 shows all 5 message proposals', { px, seg8x, f8x, pa8, all: f8a && f8a.rows });
// ⑨ the right-click door: the sidebar card of the chat that drafted
await p3.evaljs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'channel-outbox') app.wm.closeWindow(w.id); return 1; })()`);
const CARD = (sid) => `[...document.querySelectorAll('.session-item-card')].find((c) => c._sessionId === ${J(sid)})`;
// the sidebar lists both (discovery of the scratch HOME's transcripts); «Locate in sidebar» (the app's own verb) brings a card on screen
await p3.evaljs('(() => { try { app.sidebar.toggle(true); } catch {} return 1; })()');   // the desktop page boots with the sidebar folded to its rail
const locate = (sid) => until(() => p3.evaljs(`(() => { if (!${CARD(sid)}) { try { app.locateSessionInSidebar(${J(sid)}); } catch {} } const c = ${CARD(sid)}; return !!c && c.getBoundingClientRect().height > 0; })()`), 20000);
const cardSeen = !!(await locate(SID_A));
const sideDiag = () => p3.evaljs(`({ sessions: (app.sidebar && app.sidebar._allSessions || []).map((s) => [String(s.sessionId).slice(-4), s.status, s.webuiId || null]), cards: document.querySelectorAll('.session-item-card').length })`);
const menuOf = async (sid) => {
  await locate(sid);
  await p3.evaljs(`document.querySelectorAll('.context-menu').forEach((m) => m.remove()); true`);
  const b = await press(p3, CARD(sid), 'right');
  await sleep(300);
  return { b, items: await p3.evaljs(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => e.textContent)`) };
};
const mA = await menuOf(SID_A);
const doorA = mA.items && mA.items.includes(zhSays('Outbox of this conversation'));
if (doorA) await p3.evaljs(`([...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => e.textContent === ${JSON.stringify(zhSays('Outbox of this conversation'))})).click(); true`);
await until(() => p3.evaljs(`(() => { const w = ${OBWIN}; return !!w && !!w.element.querySelector('.chan-orow[data-orow]'); })()`), 10000);
await sleep(300);
const f9 = await p3.evaljs(FILTERED);
const mC = await menuOf(SID_C);
const doorC = mC.items && mC.items.includes(zhSays('Outbox of this conversation'));
if (doorC) await p3.evaljs(`([...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => e.textContent === ${JSON.stringify(zhSays('Outbox of this conversation'))})).click(); true`);
await sleep(500);
const f9c = await p3.evaljs(FILTERED);
const mB = await menuOf(SID_B);
await p3.evaljs(`document.querySelectorAll('.context-menu').forEach((m) => m.remove()); true`);
ok(gateOf(cardSeen) && gateOf(doorA) && gateOf(f9) && gateOf(/^由 .+ 起草$/.test(f9.filter || '')) && J(f9.rows) === J(['p-osc-a1']) && f9.summary === '2 条等你审批 · 共 5 条提案',
  '⑨ the sidebar session\'s right-click menu offers «这个会话的发件箱» on the chat that drafted — it opens the SAME filter (what waits first; the head its 5)', { cardSeen, items: mA.items, f9, side: cardSeen ? null : await sideDiag() });
ok(gateOf(doorC) && gateOf(f9c) && gateOf(/^由 .+ 起草$/.test(f9c.filter || '')) && f9c.rows.length === 0 && J(f9c.api) === J(['api-ow42']) && f9c.summary === '1 条等你审批 · 共 1 条提案',
  '⑨ N1 …and on the chat whose ONLY Outbox row is a waiting API call: «这个会话的发件箱» opens its filter — its one call, the head «1 条等你审批 · 共 1 条提案»', { items: mC.items, f9c });
ok(gateOf(cardSeen) && gateOf(mB.items) && mB.items.length > 0 && !mB.items.includes(zhSays('Outbox of this conversation')), '⑨ …and not on the chat that drafted nothing', mB.items);
// back to the first chat's filter for ⑩ (the door names it)
await p3.evaljs(`(() => { const b = ${CHATV(SID_A)}._statusBar._element.querySelector('.chat-status-outbox'); if (b) b.click(); return 1; })()`);
await sleep(400);
// ⑩ live: a `channel-outbox-updated` frame through the page's socket's own dispatch — a 4th proposal of the chat, waiting
await p3.evaljs('window.__oscNoReload = 1; true');
const readsBefore = p3.served.outbox;
const A3 = { ...LARK, id: 'p-osc-a3', convId: 'oc_ow2', title: '项目群 2', state: 'awaiting-approval', text: '再补一条：回滚步骤。', draftedBy: DRAFT_A, at: NOW - 10e3, updatedAt: NOW - 10e3, ttlAt: NOW + 86400e3 };
CHIP_OB.proposals = [A3, ...CHIP_MSGS];
await p3.evaljs(`(() => { app.ws.ws.onmessage({ data: ${J(J({ type: 'channel-outbox-updated', changed: ['p-osc-a3'], outbox: CHIP_OB }))} }); return 1; })()`);
await until(() => p3.evaljs(`(() => { const c = ${CHIP(SID_A)}; return !!c && /6/.test(c.textContent); })()`), 8000);
await sleep(300);
const fl = await chipFace(SID_A), f10 = await p3.evaljs(FILTERED), still = await p3.evaljs('window.__oscNoReload === 1');
ok(gateOf(fl) && fl.text === '发件箱 · 6' && fl.wait === '3 条在等' && gateOf(fl.waiting) && gateOf(still) && p3.served.outbox === readsBefore,
  `⑩ a live channel-outbox-updated changes the chip to «发件箱 · 6» + «3 条在等» — no reload, no extra read (${p3.served.outbox - readsBefore} reads)`, { fl, still, reads: p3.served.outbox - readsBefore });
ok(gateOf(f10) && J(f10.rows) === J(['p-osc-a3', 'p-osc-a1']) && f10.summary === '3 条等你审批 · 共 6 条提案', '⑩ …and the open filtered Outbox lists the new waiting card first (the same push)', f10);
// …then the owner approved the chat's API call elsewhere: `channel-api-updated` (the existing push) ⇒ the existing re-read
const apiBefore = p3.served.api;
CHIP_API[0] = { ...CHIP_API[0], status: 'ran', decidedBy: 'user', decidedAt: NOW, result: { status: 200, bytes: 64 } };
await p3.evaljs(`(() => { app.ws.ws.onmessage({ data: ${J(J({ type: 'channel-api-updated' }))} }); return 1; })()`);
await until(() => p3.evaljs(`(() => { const c = ${CHIP(SID_A)}; const w = c && c.querySelector('.chat-status-outbox-wait'); return !!w && /2/.test(w.textContent); })()`), 8000);
await sleep(300);
const fla = await chipFace(SID_A), f10a = await p3.evaljs(FILTERED);
ok(gateOf(fla) && fla.text === '发件箱 · 6' && fla.wait === '2 条在等' && p3.served.api - apiBefore === 1 && gateOf(f10a) && f10a.summary === '2 条等你审批 · 共 6 条提案' && (verdictOf(await p3.evaljs('window.__oscNoReload === 1'))),
  `⑩ N1 a live channel-api-updated (the chat's call approved) ⇒ ONE re-read of the existing route (${p3.served.api - apiBefore}) and the chip «发件箱 · 6» + «2 条在等», the filtered head the same — no reload`, { fla, reads: p3.served.api - apiBefore, summary: f10a && f10a.summary });
// a plain open (⚙ Outbox…) shows everything again — the filter is never kept silently (on the base this is the window's
// SECOND open of the page life with API records held: it throws in the page — red by name, never a crash of the suite)
const tryEval = async (expr) => { try { return { v: await p3.evaljs(expr) }; } catch (e) { return { err: String((e && e.message) || e).slice(0, 300) }; } };
const po = await tryEval('app.openChannelOutbox(); true');
await sleep(300);
const f10p = await p3.evaljs(FILTERED), seg10p = await p3.evaljs(SEG);
const pa10 = await press(p3, `(() => { const w = ${OBWIN}; return w ? w.element.querySelector('.chan-seg [data-view="all"]') : null; })()`);
await sleep(300);
const f10all = await p3.evaljs(FILTERED);
ok(!po.err && gateOf(f10p) && f10p.filter === null && seg10p === 'awaiting' && J(f10p.rows) === J(['p-osc-a3', 'p-osc-a1']) && f10p.summary === '3 条等你审批 · 共 29 条提案' && gateOf(pa10) && gateOf(pa10.lands) && gateOf(f10all) && f10all.rows.length === 6,
  '⑩ a plain open of the Outbox (no filter named) shows the WHOLE Outbox again in its own first view (「待审批」, the head counting all 29) — an earlier filter, and its 「全部」, never kept silently; 「全部」 shows all 6', { po, seg10p, f10p, all: f10all && f10all.rows });
await p3.evaljs(`(() => { const w = ${OBWIN}; if (w) { w.element.style.left = '680px'; w.element.style.top = '20px'; } const c = ${CHATWIN(SID_A)}; if (c) c.style.zIndex = '6000'; return 1; })()`);
await sleep(300);
ok(verdictOf(await shotOf('chat-chip-live-zh.png', CHATWIN(SID_A))), 'chat-chip-live-zh.png');
// ⑪ a finger's target (acceptance r1 N3): the filter's × and «已被替换» (a door to the newer proposal) — ≥ 36 px where their
// siblings are (≤ 480 px, a coarse pointer). Measured (a) in a 480-px frame that renders the REAL style.css + chat.css over
// the window's own DOM (its outerHTML: the filter chip, the rows), a 481-px frame beside it as the control (the desktop sizes —
// the rule, not the layout, makes the 36 px); (b) on the page itself under an emulated coarse pointer.
const fo = await tryEval(`app.openChannelOutbox({ filter: { keys: [${J(SID_A)}], name: 'Writer' } }); true`);
if (fo.err) console.log('  (⑪ the filtered open threw in the page:', fo.err.slice(0, 160) + ')');
await sleep(300);
await p3.evaljs(`(() => { const w = ${OBWIN}; const b = w && w.element.querySelector('.chan-seg [data-view="all"]'); if (b) b.click(); return 1; })()`);   // «已被替换» sits under 「全部」
await sleep(200);
const TOUCH = (w) => `(async () => {
  const win = ${OBWIN}; if (!win) return null;
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;left:0;top:0;width:${w}px;height:760px;border:0;z-index:99999;background:#fff';
  f.srcdoc = '<!doctype html><html><head><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/chat.css"></head><body style="margin:0">' + win.element.querySelector('.chan-outbox').outerHTML + '</body></html>';
  document.body.appendChild(f);
  await new Promise((r) => { f.onload = r; setTimeout(r, 4000); });
  await new Promise((r) => setTimeout(r, 300));
  const d = f.contentDocument;
  const box = (q) => { const e = d.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
  const out = { vw: f.contentWindow.innerWidth, x: box('.chan-outbox-filter-x'), replaced: box('.chan-prop-mark-replaced'), role: (() => { const e = d.querySelector('.chan-prop-mark-replaced'); return e ? e.tagName + ':' + (e.getAttribute('type') || '') + ':' + !!e.getAttribute('aria-label') : null; })() };
  f.dataset.touch = String(${w});
  return out;
})()`;
const t480 = await p3.evaljs(TOUCH(480));
const big = (b) => !!b && b.w >= 36 && b.h >= 36;
ok(gateOf(t480) && t480.vw === 480 && gateOf(big(t480.x)) && gateOf(big(t480.replaced)) && t480.role === 'BUTTON:button:true',
  `⑪ N3 a 480-px render of the real CSS over the window's DOM: the filter's × ${t480 && t480.x && `${t480.x.w}×${t480.x.h}`}, «已被替换» ${t480 && t480.replaced && `${t480.replaced.w}×${t480.replaced.h}`} — both ≥ 36 px; «已被替换» a real button with its words for a screen reader`, t480);
ok(verdictOf(await shotOf('outbox-touch-480-zh.png', `document.querySelector('iframe[data-touch="480"]')`)), 'outbox-touch-480-zh.png');
await p3.evaljs(`document.querySelectorAll('iframe[data-touch]').forEach((f) => f.remove()); true`);
const t481 = await p3.evaljs(TOUCH(481));
await p3.evaljs(`document.querySelectorAll('iframe[data-touch]').forEach((f) => f.remove()); true`);
ok(gateOf(t481) && t481.vw === 481 && gateOf(t481.x) && t481.x.h < 36 && gateOf(t481.replaced) && t481.replaced.h < 36,
  `⑪ CONTROL a 481-px render with a fine pointer keeps the desktop sizes (× ${t481 && t481.x && `${t481.x.w}×${t481.x.h}`}, «已被替换» ${t481 && t481.replaced && `${t481.replaced.w}×${t481.replaced.h}`}) — the touch rule makes the 36 px`, t481);
await p3.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });   // a touch screen ⇒ (pointer: coarse), (hover: none)
await sleep(300);
const tc = await p3.evaljs(`(() => { const w = ${OBWIN}; if (!w) return null; const box = (q) => { const e = w.element.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; }; return { coarse: matchMedia('(pointer: coarse)').matches, x: box('.chan-outbox-filter-x'), replaced: box('.chan-prop-mark-replaced') }; })()`);
await p3.cdp('Emulation.setTouchEmulationEnabled', { enabled: false });
ok(gateOf(tc) && gateOf(tc.coarse) && gateOf(big(tc.x)) && verdictOf(big(tc.replaced)), `⑪ N3 on the page under a coarse pointer (a touch screen at desktop width): × ${tc && tc.x && `${tc.x.w}×${tc.x.h}`}, «已被替换» ${tc && tc.replaced && `${tc.replaced.w}×${tc.replaced.h}`} — both ≥ 36 px`, tc);
p3.close();

// ══ lane outbox-chip-door (userW inc-mw5r944f-60vt, 2026-11-07 — 8 minutes after «A conversation wears its Outbox» shipped: «新加的 channel
// chips 只能展示有哪些信息, 想要查看细节或发送需要点进去, 然后会跳转到常规 outbox 页面, 我还是无法分辨当前 session 相关的待发送 message 是哪些»): page 4 (zh) +
// page 5 (en, the incident's language) — A FIXTURE OF THE REAL NUMBERS, every name invented: 23 drafted by this conversation (10
// awaiting, 9 rejected, 4 sent), 23 awaiting across 11 conversations, the other ten conversations' cards NEWEST (on top of the plain
// Outbox, as they were). The person presses the row that NAMES the message:
//   ㉑ the Channels chip's seven rows each say their proposal's state in the card's own words
//   ㉒ a chip row ⇒ «drafted by <this conversation>», 「Awaiting」, the head = the chip's numbers, only this conversation's ten cards,
//     the pressed card marked, open under its row, Approve on screen where a press lands
//   ㉓ a tool-card row of a drafted reply ⇒ the same door (never the thread; the card's «Open the conversation» is the next tap)
//   ㉔ a row whose proposal no longer waits ⇒ 「All」, marked, in view, the filter kept; another press never clears the filter; a door
//     from outside still does; ㉔b the five steps of a press's All (r2)
//   ㉕ (below) what the window scrolls to is never under the sticky bar (r2) ══
const OCD_WORDS = {
  zh: { waiting: '等你审批', rejected: '已拒绝', sent: '已发送', edited: '你改过', chip: '发件箱 · 23', wait: '10 条在等', head: '10 条等你审批 · 共 23 条提案', filter: (n) => `由 ${n} 起草`, plain: '23 条等你审批 · 共 36 条提案', gone: '这条提案已不在发件箱的列表里' },
  en: { waiting: 'awaiting your approval', rejected: 'rejected', sent: 'sent', edited: 'edited by you', chip: 'Outbox · 23', wait: '10 waiting', head: '10 awaiting your approval · 23 proposals', filter: (n) => `drafted by ${n}`, plain: '23 awaiting your approval · 36 proposals', gone: 'This proposal is not in the Outbox list any more' },
};
const DRAFT_D = { kind: 'agent', id: SID_D, name: 'plan the club season' };
const MAIL = { ...LARK, identity: { sentAs: 'user', marking: 'none' } };
const ocdProp = (id, state, k, extra = {}) => ({ ...MAIL, id, convId: `oc_d_${id}`, title: `Club thread ${id.slice(-2)}`, state, text: `Hello, about the club season (${id}).`, draftedBy: DRAFT_D, at: OCD_T0 + 5e3 + k * 1e3, updatedAt: OCD_T0 + 5e3 + k * 1e3, ...(state === 'awaiting-approval' ? { ttlAt: NOW + 86400e3 } : {}), ...(state === 'sent' ? { result: { vendorMessageId: `om_${id}`, parts: [{ part: 'text', ok: true }] } } : {}), ...extra });
const OCD_MINE = [
  ...Array.from({ length: 10 }, (_, i) => ocdProp(`p-ocd-a${i}`, 'awaiting-approval', i)),
  ...Array.from({ length: 9 }, (_, i) => ocdProp(`p-ocd-r${i}`, 'rejected', 10 + i)),
  ...Array.from({ length: 4 }, (_, i) => ocdProp(`p-ocd-s${i}`, 'sent', 19 + i, i === 1 ? { edited: true, originalText: 'x' } : {})),
];
// 13 more awaiting, across ten other conversations, all NEWER than this conversation's: the top of the plain Outbox
const OCD_OTHERS = Array.from({ length: 13 }, (_, i) => ({ ...MAIL, id: `p-ocd-o${i}`, convId: `oc_o_${i}`, title: `Another thread ${i}`, state: 'awaiting-approval', text: `Somebody else's draft ${i}`, draftedBy: { kind: 'agent', id: `c0ffee00-0000-4000-8000-00000000f${String(i % 10).padStart(3, '0')}`, name: `Other conversation ${i % 10}` }, at: NOW - 30e3 - i * 1e3, updatedAt: NOW - 30e3 - i * 1e3, ttlAt: NOW + 86400e3 }));
const OCD_OB = { proposals: [...OCD_OTHERS, ...OCD_MINE].sort((a, b) => b.at - a.at), accounts: OUTBOX.accounts };
const touchOf = (i, op, proposalId, title, extra = {}) => ({ id: `t-ocd-${i}`, op, adapterId: 'lark', proposalId, title, account: 'ops@example.test', kind: 'lark', at: OCD_T0 + 6e3 + i * 50, ...extra });
const OCD_TOUCHES = [
  touchOf(1, 'compose', 'p-ocd-a0', 'Overcharge on order 42'),
  touchOf(2, 'reply', 'p-ocd-a2', 'Bicycle rack quote', { convId: 'thread-1', placement: 'chat' }),
  touchOf(3, 'reply', 'p-ocd-r0', 'Garden shed delivery', { convId: 'thread-2', placement: 'chat' }),
  touchOf(4, 'compose', 'p-ocd-a1', 'Picnic rota for March'),
  touchOf(5, 'compose', 'p-ocd-s0', 'Library card renewal'),
  touchOf(6, 'reply', 'p-ocd-s1', 'Choir hall booking', { convId: 'thread-3', placement: 'chat' }),
  touchOf(7, 'reply', 'p-ocd-a3', 'Kite festival permit', { convId: 'thread-4', placement: 'chat' }),
  touchOf(8, 'reply', 'p-ocd-a3', 'Kite festival permit', { convId: 'thread-4', placement: 'chat', at: OCD_T0 + 21e3 }),
];
// the layout is the hub's: a later page restores the earlier pages' chats and offers to resume them — answered, those windows closed
const cleanDesk = async (p) => {
  const OFFER = `[...document.querySelectorAll('.dialog')].find((x) => /恢复被中断|Resume interrupted/.test(x.textContent))`;
  await until(() => p.evaljs(`!!(${OFFER})`), 3500);
  await p.evaljs(`(() => { const d = ${OFFER}; const b = d && [...d.querySelectorAll('button')].find((x) => !/全部恢复|Resume all/.test(x.textContent) && x.textContent.trim().length > 1); if (b) b.click(); for (const w of [...app.wm.windows.values()]) app.wm.closeWindow(w.id); return 1; })()`);
  await sleep(400);
};
const ocdPage = async (lang) => {
  const W = OCD_WORDS[lang];
  const tag = (s) => `${lang} ${s}`;
  const p = await newPage({ outbox: OCD_OB, api: [], lang });
  ok(verdictOf(p.loaded), tag('㉑ the page of the incident\'s numbers loaded the app'));
  await cleanDesk(p);
  await p.evaljs(`app.viewSession(${J(SID_D)}, ${J(CWD)}, ${J(DRAFT_D.name)}); true`);
  await until(() => p.evaljs(`(() => { const c = ${CHIP(SID_D)}; return !!c && /23/.test(c.textContent) && document.querySelectorAll('.chat-msg[data-tool-id]').length >= 2; })()`), 30000);
  const VIEW = CHATV(SID_D);
  const chatWin = `(${VIEW})._statusBar._element.closest('.window')`;
  await p.evaljs(`(() => { const v = ${VIEW}; v._channelTouches.onTouch({ sessionId: v.sessionId, turnAt: ${OCD_T0 - 1000}, touches: ${J(OCD_TOUCHES)} }); const w = ${chatWin}; w.style.left = '20px'; w.style.top = '20px'; w.style.width = '640px'; w.style.height = '700px'; return 1; })()`);
  await until(() => p.evaljs(`(() => { const v = ${VIEW}; const c = v._statusBar._element.querySelector('.chat-status-channels'); return !!c && document.querySelectorAll('.chat-msg[data-tool-id="toolu_ocd2"] .chat-channel-touch').length === 1; })()`), 15000);
  await sleep(300);
  const shotP = async (file, expr) => {
    const box = await p.evaljs(`(() => { const e = ${expr}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.width, innerWidth), height: Math.min(r.height, innerHeight) }; })()`);
    const r = await p.cdp('Page.captureScreenshot', { format: 'png', ...(box && box.width > 0 ? { clip: { ...box, scale: 1 } } : {}) });
    if (r.result && r.result.data) fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64'));
    return !!(r.result && r.result.data);
  };
  const face = await p.evaljs(`(() => { const v = ${VIEW}; const c = v._statusBar._element.querySelector('.chat-status-outbox'); const w = c && c.querySelector('.chat-status-outbox-wait'); const t = c && c.cloneNode(true); if (t) { const x = t.querySelector('.chat-status-outbox-wait'); if (x) x.remove(); } return c ? { text: t.textContent.trim(), wait: w ? w.textContent : null } : null; })()`);
  ok(gateOf(face) && face.text === W.chip && face.wait === W.wait, tag(`㉑ the conversation wears the incident's numbers: «${W.chip}» + «${W.wait}»`), face);
  const openChip = async () => {
    const b = await press(p, `(${VIEW})._statusBar._element.querySelector('.chat-status-channels')`);
    await until(() => p.evaljs(`document.querySelectorAll('.chat-status-channel-row').length > 0`), 5000);
    return b;
  };
  await openChip();
  const rowsOf = await p.evaljs(`[...document.querySelectorAll('.chat-status-channel-row')].map((r) => ({ key: r.dataset.key, words: (r.querySelector('.chat-status-channel-words') || {}).textContent, state: [...r.querySelectorAll('.chat-status-channel-states > *')].map((x) => x.textContent).join(' | ') }))`);
  const stateOf = (frag) => { const r = (rowsOf || []).find((x) => x.key.includes(frag)); return r ? r.state : null; };
  ok(gateOf(rowsOf) && rowsOf.length === 7, tag('㉑ the Channels chip lists the turn\'s seven rows'), rowsOf);
  ok(stateOf('p-ocd-a0') === W.waiting && stateOf('p-ocd-a1') === W.waiting && stateOf('thread-1') === W.waiting && stateOf('thread-4') === W.waiting, tag(`㉑ the rows still waiting say «${W.waiting}» — the card's own words`), rowsOf);
  ok(stateOf('thread-2') === W.rejected && stateOf('p-ocd-s0') === W.sent && stateOf('thread-3') === `${W.sent} | ${W.edited}`, tag(`㉑ …a rejected row «${W.rejected}», a sent one «${W.sent}», one the owner edited «${W.sent} | ${W.edited}» — which of them still wait is readable in the popover`), rowsOf);
  await shotP(`after-chip-rows-${lang}.png`, `document.querySelector('.chat-status-dropdown')`);
  const OPENED = `(() => { const w = ${OBWIN}; if (!w) return null; const l = w.element.querySelector('.chan-outbox-list'); const lb = l.getBoundingClientRect(); const rows = [...l.querySelectorAll('.chan-orow[data-orow]')]; const pr = rows.filter((r) => r.classList.contains('chan-orow-pressed')); const f = l.querySelector('.chan-outbox-filter-text'); const seg = w.element.querySelector('.chan-seg .chan-seg-on'); const one = pr[0]; const card = one && l.querySelector('.chan-prop[data-proposal="' + one.dataset.orow + '"]'); const appr = card && card.querySelector('button[data-approve]'); const inView = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); const cx = b.left + b.width / 2, cy = b.top + b.height / 2; const h = document.elementFromPoint(cx, cy); return b.top >= lb.top - 1 && b.bottom <= lb.bottom + 1 && !!h && (h === e || e.contains(h) || h.contains(e)); }; return { filter: f ? f.textContent : null, x: !!l.querySelector('.chan-outbox-filter-x'), seg: seg ? seg.dataset.view : null, head: w.element.querySelector('.jobs-summary').textContent, n: rows.length, foreign: rows.filter((r) => /p-ocd-o/.test(r.dataset.orow)).length, pressed: pr.map((r) => r.dataset.orow), rowInView: inView(one), card: !!card, approveInView: inView(appr), filterInView: inView(l.querySelector('.chan-outbox-filter-chip')), barGap: (() => { const x = l.querySelector('.chan-outbox-filter'); return x ? Math.round(x.getBoundingClientRect().top - lb.top) : null; })(), segInView: !!seg && seg.getBoundingClientRect().right <= innerWidth, link: !!(card && [...card.querySelectorAll('.chan-prop-link')].length) }; })()`;
  const closeOB = () => p.evaljs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'channel-outbox') app.wm.closeWindow(w.id); return 1; })()`);
  const waitOB = () => until(() => p.evaljs(`(() => { const w = ${OBWIN}; return !!w && !!w.element.querySelector('.chan-orow[data-orow]'); })()`), 15000);
  // beside the chat, wholly on the page (a window's left is its desk's; the sidebar takes the page's first 260 px)
  const placeOB = async () => { await p.evaljs(`(() => { const w = ${OBWIN}; if (w) { const e = w.element; e.style.top = '20px'; const over = e.getBoundingClientRect().right - innerWidth + 12; if (over > 0) e.style.left = (parseFloat(getComputedStyle(e).left) - over) + 'px'; } return 1; })()`); await sleep(200); };
  // ㉒ the row the person pressed in the incident: a composed message (its card FIFTH and unmarked in the plain window)
  const namedName = await p.evaljs(`String((${VIEW}).winInfo.name || (${VIEW}).winInfo.title || '').split(' — ')[0]`);
  const prA = await press(p, `document.querySelector('.chat-status-channel-row[data-key*="p-ocd-a1"]')`);
  await waitOB(); await sleep(400); await placeOB();
  const a = await p.evaljs(OPENED);
  const nameNow = await p.evaljs(`String((${VIEW}).winInfo.name || (${VIEW}).winInfo.title || '').split(' — ')[0]`);
  ok(gateOf(prA) && gateOf(prA.lands) && gateOf(a) && gateOf([namedName, nameNow].some((n) => a.filter === W.filter(n))) && verdictOf(a.x), tag(`㉒ a chip row opens THIS conversation's Outbox: «${W.filter(nameNow)}» with its ×`), a);
  ok(gateOf(a) && a.seg === 'awaiting' && a.head === W.head && a.n === 10 && a.foreign === 0, tag(`㉒ …on 「Awaiting」: the head «${W.head}» = the chip's numbers, its ten cards, no other conversation's`), a);
  ok(gateOf(a) && J(a.pressed) === J(['p-ocd-a1']) && gateOf(a.rowInView) && gateOf(a.card) && verdictOf(a.approveInView), tag('㉒ …the pressed proposal marked, its row in view, its card open under it with Approve on screen where a press lands'), a);
  ok(gateOf(a) && gateOf(a.filterInView) && gateOf(a.segInView) && a.barGap === 0, tag('㉒ …and «drafted by …» stays on screen above it, flush with the list\'s top (no row showing over it), 「Awaiting」 selected beside the head: the row scrolled under the bar, never the bar away'), a);
  await shotP(`after-from-chip-row-${lang}.png`, `(${OBWIN} || {}).element`);
  // ㉓ a tool-card row: a drafted reply opens its DRAFT
  await closeOB(); await sleep(200);
  const TOOLROW = `document.querySelector('.chat-msg[data-tool-id="toolu_ocd2"] .chat-channel-touch')`;
  await p.evaljs(`(() => { const r = ${TOOLROW}; if (r) r.scrollIntoView({ block: 'center' }); return 1; })()`);
  await sleep(200);
  const tip = await p.evaljs(`(() => { const r = ${TOOLROW}; return r ? r.title : null; })()`);
  const prB = await press(p, TOOLROW);
  await waitOB(); await sleep(400); await placeOB();
  const b = await p.evaljs(OPENED);
  const threadOpened = await p.evaljs(`[...app.wm.windows.values()].some((w) => w && w._openSpec && w._openSpec.action === 'openChannel')`);
  ok(gateOf(prB) && gateOf(prB.lands) && gateOf(b) && !!b.filter && b.seg === 'awaiting' && b.head === W.head && b.foreign === 0 && J(b.pressed) === J(['p-ocd-a3']) && gateOf(b.approveInView) && gateOf(b.filterInView) && !threadOpened, tag('㉓ a tool-card row of a drafted reply: the same door — the filter, 「Awaiting」, its draft marked with Approve in reach; the thread did not open'), { b, tip, threadOpened });
  ok(gateOf(b) && gateOf(b.link) && !!tip && !/^(Not sent yet|还没发出)/.test(tip), tag('㉓ …the thread is one tap further: the card offers «Open the conversation»; the row\'s tooltip no longer says «not sent yet»'), { link: b && b.link, tip });
  await shotP(`after-from-tool-card-row-${lang}.png`, `(${OBWIN} || {}).element`);
  // ㉔ a row that no longer waits; a second press never clears the filter; a door from outside does
  await openChip();
  await press(p, `document.querySelector('.chat-status-channel-row[data-key*="thread-2"]')`);
  await sleep(500);
  const c = await p.evaljs(OPENED);
  ok(gateOf(c) && !!c.filter && c.seg === 'all' && c.n === 23 && c.foreign === 0 && J(c.pressed) === J(['p-ocd-r0']) && gateOf(c.rowInView) && gateOf(c.card) && verdictOf(c.filterInView), tag('㉔ a row no longer waiting (rejected): 「All」, the filter kept, its 23 cards, the pressed one marked and in view'), c);
  await shotP(`after-rejected-row-${lang}.png`, `(${OBWIN} || {}).element`);
  await p.evaljs(`app.openChannelOutbox(); true`);
  await sleep(300);
  const d = await p.evaljs(OPENED);
  ok(gateOf(d) && d.filter === null && d.head === W.plain && d.foreign > 0, tag(`㉔ a door from OUTSIDE (⚙ Outbox…) still shows the whole Outbox: «${W.plain}»`), d);
  // a composed row whose proposal fell off the list: the conversation's Outbox, and the window says so in its own words
  // r3 (acceptance J2): a row is marked first, so «nothing marked» is the press moving the mark, not a window that never had one
  await p.evaljs(`(() => { const v = ${VIEW}; app.openChannelOutbox({ inside: true, filter: v._outboxFilter(), show: 'p-ocd-a3' }); return 1; })()`);
  await sleep(300);
  const g0 = await p.evaljs(OPENED);
  ok(gateOf(g0) && J(g0.pressed) === J(['p-ocd-a3']), tag('㉔ setup for the next press: a row is marked'), g0);
  await p.evaljs(`(() => { const v = ${VIEW}; const b = document.getElementById('global-toasts'); if (b) b.replaceChildren(); app.openChannelOutbox({ inside: true, filter: v._outboxFilter(), show: 'p-ocd-gone' }); return 1; })()`);
  await sleep(300);
  const g = await p.evaljs(OPENED);
  const said = await p.evaljs(`[...document.querySelectorAll('#global-toasts .global-toast-body')].map((n) => n.textContent)`);
  ok(gateOf(g) && !!g.filter && g.seg === 'awaiting' && !g.pressed.length && verdictOf((said || []).includes(W.gone)), tag(`㉔ a proposal the list no longer holds: «${W.gone}», the conversation's filter on, the mark gone from the row pressed before it`), { g, said });
  // ㉔b r2 (acceptance H3): the five steps by real presses — a press's All is the press's, never the owner's
  await press(p, `(${OBWIN}).element.querySelector('.chan-seg [data-view="awaiting"]')`);
  await sleep(200);
  const h3a = await p.evaljs(OPENED);
  await openChip();
  await press(p, `document.querySelector('.chat-status-channel-row[data-key*="thread-2"]')`);
  await sleep(400);
  const h3b = await p.evaljs(OPENED);
  await openChip();
  await press(p, `document.querySelector('.chat-status-channel-row[data-key*="thread-1"]')`);
  await sleep(400);
  const h3c = await p.evaljs(OPENED);
  ok(gateOf(h3a) && h3a.seg === 'awaiting' && gateOf(h3b) && h3b.seg === 'all' && J(h3b.pressed) === J(['p-ocd-r0']) && gateOf(h3c) && h3c.seg === 'awaiting' && h3c.head === W.head && J(h3c.pressed) === J(['p-ocd-a2']) && !!h3c.filter, tag('㉔b THE FIVE STEPS: 「Awaiting」 picked, a rejected row (「All」, marked), a waiting row of the same conversation ⇒ 「Awaiting」 again, marked, the filter kept'), { h3a, h3b, h3c });
  await press(p, `(${OBWIN}).element.querySelector('.chan-outbox-filter-x')`);
  await sleep(300);
  const h3d = await p.evaljs(OPENED);
  ok(gateOf(h3d) && h3d.filter === null && h3d.seg === 'awaiting' && h3d.head === W.plain, tag(`㉔b …× ⇒ what a plain open shows: 「Awaiting」, «${W.plain}»`), h3d);
  p.close();
};
for (const lang of ['zh', 'en']) await ocdPage(lang);

// ── ㉕ r2 (acceptance H2): WHAT THE WINDOW SCROLLS TO IS NEVER UNDER THE STICKY BAR. A conversation with twelve waiting messages and twenty
// API calls all decided: its filtered window opens on 「Awaiting」, the API section one folded line; «See them in All» scrolls that
// section's head to the top — below the bar, its first row whole. CONTROL r1's selector list (no margin on a head): the head sits under
// the bar. A finger's bar (56 px) the same. No bar, no margin: a plain window's head lands at the list's top, as it did ──
const SID_F = 'c0ffee00-0000-4000-8000-0000000051f6';
const DRAFT_F = { kind: 'agent', id: SID_F, name: 'tidy the club list' };
const FOLD_OB = { accounts: OUTBOX.accounts, proposals: Array.from({ length: 12 }, (_, i) => ({ ...MAIL, id: `p-fold-${i}`, convId: `oc_fold_${i}`, title: `Club list ${i}`, state: 'awaiting-approval', text: `Hello, about the club list (${i}).`, draftedBy: DRAFT_F, at: NOW - 60e3 - i * 1e3, updatedAt: NOW - 60e3 - i * 1e3, ttlAt: NOW + 86400e3 })) };
// ran and refused in turn: twenty rows, no run folds them, or the head could not reach the list's top and the judge would say nothing
const FOLD_API = Array.from({ length: 20 }, (_, i) => apiRec(60 + i, { ...byConv(SID_F, DRAFT_F.name), method: 'GET', path: `/open-apis/im/v1/chats/oc_fold_${i}`, ...(i % 2 ? { status: 'rejected', decidedBy: 'user', result: null } : { status: 'ran', result: { status: 200, bytes: 64 } }) }));
const p5 = await newPage({ outbox: FOLD_OB, api: FOLD_API, lang: 'en' });
ok(verdictOf(p5.loaded), '㉕ the page of the folded API section loaded the app');
await cleanDesk(p5);
await p5.evaljs(`app.openChannelOutbox({ inside: true, filter: { keys: [${J(SID_F)}], name: 'Club list' } }); true`);
await until(() => p5.evaljs(`(() => { const w = ${OBWIN}; return !!w && !!w.element.querySelector('.chan-orow[data-orow]') && !!w.element.querySelector('.chan-api-outbox .chan-outbox-sec-all:not([hidden])'); })()`), 15000);
await p5.evaljs(`(() => { const e = (${OBWIN}).element; e.style.top = '20px'; e.style.height = '460px'; const over = e.getBoundingClientRect().right - innerWidth + 12; if (over > 0) e.style.left = (parseFloat(getComputedStyle(e).left) - over) + 'px'; return 1; })()`);
await sleep(300);
const SEEALL = `(() => { const w = ${OBWIN}; const l = w.element.querySelector('.chan-outbox-list'); const bar = l.querySelector('.chan-outbox-filter'); const h = l.querySelector('.chan-api-outbox .chan-outbox-sec'); const row = l.querySelector('.chan-api-outbox .chan-api-orow'); const lb = l.getBoundingClientRect(), hb = h.getBoundingClientRect(), rb = row ? row.getBoundingClientRect() : null, bb = bar ? bar.getBoundingClientRect() : null; const hit = (e, b) => { const x = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!x && (x === e || e.contains(x)); }; const seg = w.element.querySelector('.chan-seg .chan-seg-on'); return { seg: seg && seg.dataset.view, scrollTop: l.scrollTop, barH: bb && Math.round(bb.height), barFits: bar ? bar.scrollHeight <= bar.clientHeight : null, barBottom: bb && Math.round(bb.bottom), listTop: Math.round(lb.top), headTop: Math.round(hb.top), headHit: hit(h, hb), rowTop: rb && Math.round(rb.top), rowBottom: rb && Math.round(rb.bottom), listBottom: Math.round(lb.bottom), rowHit: rb && hit(row, rb), margin: getComputedStyle(h).scrollMarginTop }; })()`;
const seeAll = async () => {
  await p5.evaljs(`(() => { (${OBWIN}).element.querySelector('.chan-seg [data-view="awaiting"]').click(); return 1; })()`);
  await sleep(150);
  await press(p5, `(${OBWIN}).element.querySelector('.chan-api-outbox .chan-outbox-sec-all')`);
  await sleep(300);
  return p5.evaljs(SEEALL);
};
const clear = (m) => !!m && m.seg === 'all' && m.scrollTop > 0 && m.headTop >= m.barBottom && m.headHit && m.rowTop >= m.barBottom && m.rowBottom <= m.listBottom && m.rowHit;
const s25 = await seeAll();
ok(gateOf(clear(s25)) && s25.headTop <= s25.barBottom + 12 && s25.barH === 44 && verdictOf(s25.barFits), `㉕ «See them in All» with a filter on: the API section's head (top ${s25 && s25.headTop}) lands below the ${s25 && s25.barH}-px bar (bottom ${s25 && s25.barBottom}), a press on it lands on it, its first row whole on screen`, s25);
ok(verdictOf(await p5.shot('after-see-them-in-all-en.png')), 'after-see-them-in-all-en.png');
await p5.evaljs(`(() => { const s = document.createElement('style'); s.id = 'r1-list'; s.textContent = '.chan-outbox-list .chan-outbox-sec { scroll-margin-top: 0 !important; }'; document.head.appendChild(s); return 1; })()`);
const s25c = await seeAll();
await p5.evaljs(`(() => { document.getElementById('r1-list').remove(); return 1; })()`);
ok(gateOf(s25c) && s25c.headTop < s25c.barBottom && !s25c.headHit, `㉕ CONTROL r1's selector list (no margin on a section's head): the head sits at ${s25c && s25c.headTop}, under the bar (bottom ${s25c && s25c.barBottom}) — the judge above is red`, s25c);
await p5.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });   // a touch screen ⇒ (pointer: coarse): the × is 36 px, the bar 56
await sleep(300);
const s25t = await seeAll();
await p5.cdp('Emulation.setTouchEmulationEnabled', { enabled: false });
await sleep(200);
ok(gateOf(clear(s25t)) && s25t.headTop <= s25t.barBottom + 12 && s25t.barH === 56 && verdictOf(s25t.barFits), `㉕ a finger's bar (${s25t && s25t.barH} px, its 36-px × inside): the head and the first row land below it all the same — one variable, the bar's height`, s25t);
await press(p5, `(${OBWIN}).element.querySelector('.chan-outbox-filter-x')`);
await sleep(300);
const s25p = await seeAll();
ok(gateOf(s25p) && s25p.barH === null && s25p.margin === '0px' && s25p.headTop >= s25p.listTop - 1 && s25p.headTop <= s25p.listTop + 12 && s25p.scrollTop > 0, `㉕ law 4 no bar, no margin: a plain window's head lands at the list's top (${s25p && s25p.headTop} over ${s25p && s25p.listTop}), as it did`, s25p);
p5.close();

console.log(`PNGs: ${SHOTS}`);
// ── ㉖ B-82c2 round wke4s5jp9 MUST 1 — THE PAGE HALF OF RULE C, through the REAL page: the Outbox window's card over a REAL engine in this
// process (its read and its approve press routed there by the page's own requests; the route's arguments and statuses). An edit whose
// mention decision changed: the press stores it and sends nothing (mentions-changed) — the page draws AT ONCE, from the reply, the stored
// text with its decision and the one «changed» line, the editor CLOSED; the next press sends exactly that: ONE message, tagged at the
// stored places. RED: the card kept (the round as it was) — the old card stays, every later press is refused, nothing is sent.
{
  const R26 = (rel) => require(path.join(wt, rel));
  const ENG26 = R26('src/server/channels-engine.js'), CH26 = R26('src/channels/index.js'), fake26 = R26('src/channels/fake.js'), LM26 = R26('src/channels/lark/mentions.js');
  const { UserTodoManager: UTM26 } = R26('src/user-todos.js');
  const AGENT26 = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: ['g1'], msgLevelFor: () => 'none' };
  const ZS = { id: 'ou_zhang00001', name: '张三' }, LS = { id: 'ou_li00000001', name: '李四' }, SL = { alice: 'U0ALICE02', bob: 'U0BOB0001' };
  // a channel dressed with a mention contract: Lark's (the one decision over a whole stand-in member list, the wire at the decided
  // places) or Slack's shape (its own ids; @name → <@ID> for a decided name)
  const dressed26 = (kind) => {
    const registry = CH26.createChannelRegistry();
    const base = fake26.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'] });
    const sends = [];
    const mod = { ...base, caps: { ...base.caps, prepareSend: true, mentionId: kind === 'lark' ? LM26.MENTION_ID : '^[A-Z0-9][A-Z0-9_]{1,40}$' } };
    mod.create = (rec, deps) => {
      const impl = base.create(rec, deps);
      return { ...impl,
        async prepareSend(c, { text } = {}) {
          if (kind === 'lark') return { text, ...LM26.decideMentions({ text, known: [], members: { list: [ZS, LS], whole: true, why: null } }), tooLong: false, sendMax: null, at: Date.now() };
          const mentions = [], notifies = [];
          for (const m of String(text).matchAll(/(^|\s)@([a-z]+)/g)) if (SL[m[2]] && !mentions.some((x) => x.id === SL[m[2]])) { mentions.push({ name: m[2], id: SL[m[2]] }); notifies.push(m[2]); }
          return { text, mentions, notifies, unresolved: [], plain: [], over: [], tooLong: false, sendMax: null, at: Date.now() };
        },
        async send(c, args) {
          const pr = args.prepared || {};
          sends.push(kind === 'lark' ? LM26.wireText(args.text, pr.places) : String(args.text).replace(/(^|\s)@([a-z]+)/g, (all, sp, n) => ((pr.mentions || []).some((x) => x.name === n) ? `${sp}<@${SL[n]}>` : all)));
          return impl.send(c, args);
        } };
    };
    registry.register(mod);
    return { registry, sends };
  };
  const DELIVER26 = { async deliverToConversation() { return { ok: true }; }, stashFor() {}, onStash() { return () => {}; }, onRetry() { return () => {}; }, retryEvent() {}, drain() { return []; }, stashPeek() { return []; }, forget() {} };
  const engineFor = async (D) => {
    const dataDir = fs.mkdtempSync(path.join(ROOT, 'eng26-'));
    const eng = ENG26.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry: D.registry, broadcast: () => {}, userTodos: new UTM26({ dataDir }), deliver: DELIVER26, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
    await eng.pass('fake-poll', { force: true }); await eng.refresh('fake-poll', 'fake-poll-ops'); await eng.pass('fake-poll', { force: true });
    await eng.setReach('fake-poll', 'fake-poll-ops', { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, level: 'visible' });
    return eng;
  };
  // the route's status (answer3): 409 for a refusal the card draws (mentions-changed, changed-since-shown, …), 400 bad-proposal
  const statusOf = R26('src/routes/channels.js').answer3Status;   // the follow (主开发 r1402 (5)): the route's OWN status table, never a hand copy
  const OBW = "[...app.wm.windows.values()].find((x) => x.type === 'channel-outbox')";
  const P26 = R26('src/channel-policy.js');
  // ONE page over ONE engine: the card of proposal `id`, pressed the way a person can (r1065 (4): the arming waited for by what
  // happened — the card's arming class gone —, the press only when the button is the TOPMOST element at its centre)
  const roadFor = async (D, { first, bundle = null } = {}) => {
    const eng = await engineFor(D), presses = [];
    const made = await eng.propose(AGENT26, 'fake-poll', 'fake-poll-ops', { text: first });
    let id = made.ok ? made.proposal.id : null;   // proposed BEFORE the page: the window reads the outbox when it opens
    const pg = await newPage({ outbox: () => eng.outboxView(), api: APIS, approve: async (pid, b) => { const a = await eng.approve(pid, { text: typeof b.text === 'string' ? b.text : null, by: 'user', deliver: b.deliver || null, shown: b.shown, withoutFiles: b.withoutFiles === true }); presses.push(a.code || 'ok'); return [statusOf(a), a]; }, ...(bundle ? { bundle } : {}) });
    const opened = !!id && await openOutbox(pg);
    const CARD = () => `(() => { const w = ${OBW}; return w && w.element.querySelector('.chan-prop[data-proposal=${JSON.stringify(id)}]'); })()`;
    const R = {
      eng, pg, presses, opened,
      async openCard() { return pg.evaljs(`(async () => { for (let i = 0; i < 40; i++) { const w = ${OBW}; const rv = w && w.element.querySelector('.chan-orow[data-orow=${JSON.stringify(id)}] [data-review]'); if (rv) { rv.click(); break; } await new Promise((r) => setTimeout(r, 150)); } for (let i = 0; i < 40; i++) { if (${CARD()}) return true; await new Promise((r) => setTimeout(r, 100)); } return false; })()`); },
      async edit(text) { return pg.evaljs(`(async () => { const c = ${CARD()}; if (!c) return 'no card'; let ta = c.querySelector('textarea.chan-prop-edit'); if (!ta) { const eb = c.querySelector('.chan-prop-actions button[data-edit]'); if (!eb) return 'no edit button'; eb.click(); await new Promise((r) => setTimeout(r, 80)); ta = c.querySelector('textarea.chan-prop-edit'); } if (!ta) return 'no editor'; if (${JSON.stringify(text)} !== null) { ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event('input', { bubbles: true })); } return 'ok'; })()`); },
      async press() {
        const n = presses.length;
        const armed = await until(() => pg.evaljs(`(() => { const c = ${CARD()}; return !!c && !c.classList.contains('chan-prop-arming'); })()`), 6000);
        const hit = await pg.evaljs(`(() => { const c = ${CARD()}; const b = c && c.querySelector('.chan-prop-actions button[data-approve]'); if (!b || b.disabled) return { top: false }; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const top = !!e && (e === b || b.contains(e)); if (top) b.click(); return { top }; })()`);
        await until(() => presses.length > n, 8000); await sleep(300);
        return { armed: !!armed, top: !!(hit && hit.top), code: presses[n] || null };
      },
      card() { return pg.evaljs(`(() => { const c = ${CARD()}; if (!c) return null; const ch = c.querySelector('.chan-prop-changed'); const ta = c.querySelector('textarea.chan-prop-edit'); return { changed: ch ? ch.textContent : null, editor: !!ta, typed: ta ? ta.value : null, kept: c.__mark === 1 }; })()`); },
      mark() { return pg.evaljs(`(() => { const c = ${CARD()}; if (c) c.__mark = 1; return !!c; })()`); },
      broadcast() { return pg.evaljs(`(() => { app.ws.ws.onmessage({ data: ${J(J({ type: 'channel-outbox-updated', changed: [id], outbox: eng.outboxView() }))} }); return 1; })()`); },
      shown() { return P26.shownDigest(eng.outboxView({ ids: [id] }).proposals[0]); },
      get id() { return id; },
      done() { pg.close(); eng.stop(); },
    };
    return R;
  };
  // THE RED BUNDLES: this tree's card with (a) the redraw cut (the card kept, as round wfgpbe038 had it), (b) the stale answer cut
  // (a changed-since-shown press keeps the stale card, as round wke4s5jp9 had it)
  const obx26 = fs.readFileSync(OBX, 'utf-8');
  const RB = obx26.indexOf('      if (r.changed || r.stale) {\n'), RE = RB < 0 ? -1 : obx26.indexOf('\n        return;\n      }\n', RB);
  const STALE = obx26.split('\n').find((l) => l.startsWith("  if (r && r.code === 'changed-since-shown' && r.proposal"));
  ok(RB > 0 && RE > RB && obx26.split('      if (r.changed || r.stale) {\n').length === 2 && !!STALE && obx26.split(STALE).length === 2, '㉖ the controls have their lines to cut: the card drawn again from the reply (once), the stale answer handed back (once)');
  fs.writeFileSync(OBX, obx26.slice(0, RB) + '      if (r.changed || r.stale) { lock(false); return; }' + obx26.slice(RE + '\n        return;\n      }'.length));
  build('public/bundle-keep.js');
  fs.writeFileSync(OBX, obx26.replace(STALE + '\n', ''));
  build('public/bundle-stale.js');
  fs.writeFileSync(OBX, obx26);
  const ZW = `<at user_id="${ZS.id}">张三</at> 和 <at user_id="${LS.id}">李四</at> 请看`;
  // MUST 1 + (4): the edit that changes the decision — shown, not sent; an editor opened on the redrawn card; the broadcast after it
  // keeps the card and the open editor; the next press sends ONE message at the stored places
  const l26 = await (async () => { const D = dressed26('lark'); const R = await roadFor(D, { first: '@张三 请看' }); const o = { opened: R.opened && await R.openCard() };
    o.e1 = await R.edit('@张三 和 @李四 请看'); o.p1 = await R.press(); o.after1 = await R.card(); o.sends1 = D.sends.length;
    await R.mark(); o.reopen = await R.edit(null); await R.broadcast(); await sleep(500); o.afterB = await R.card();
    o.p2 = await R.press(); o.presses = R.presses.slice(); o.sends = D.sends.slice(); R.done(); return o; })();
  ok(gateOf(l26.opened) && l26.e1 === 'ok' && gateOf(l26.p1.armed) && gateOf(l26.p1.top) && l26.p1.code === 'mentions-changed' && l26.sends1 === 0 && gateOf(l26.after1) && gateOf(/这条消息会通知的人变了/.test(l26.after1.changed || '')) && l26.after1.editor === false,
    `㉖ MUST 1 (Lark, the REAL page): the edit adding @李四 — pressed armed and topmost, stored and NOTHING sent; the card drawn AT ONCE from the reply: «${l26.after1 && l26.after1.changed}», the editor closed`, l26);
  ok(l26.reopen === 'ok' && gateOf(l26.afterB) && gateOf(l26.afterB.kept) && gateOf(l26.afterB.editor) && l26.afterB.changed !== null, '㉖ r1065 (4): the reply followed by the BROADCAST, driven in the page — the card is kept (the same node), and an editor opened on it meanwhile stays open', l26.afterB);
  ok(gateOf(l26.p2.armed) && gateOf(l26.p2.top) && l26.p2.code === 'ok' && l26.sends.length === 1 && l26.sends[0] === ZW, `㉖ …the next press (armed, topmost) sends ONE message tagged at the stored places («${l26.sends[0]}»)`, l26);
  const l26R = await (async () => { const D = dressed26('lark'); const R = await roadFor(D, { first: '@张三 请看', bundle: 'bundle-keep.js' }); const o = { opened: R.opened && await R.openCard() };
    o.e1 = await R.edit('@张三 和 @李四 请看'); o.p1 = await R.press(); o.after1 = await R.card(); o.p2 = await R.press(); o.presses = R.presses.slice(); o.sends = D.sends.slice(); R.done(); return o; })();
  ok(gateOf(l26R.after1) && l26R.after1.changed === null && l26R.after1.editor === true && J(l26R.presses) === J(['mentions-changed', 'changed-since-shown']) && l26R.sends.length === 0,
    '㉖ RED CONTROL: the card kept (round wfgpbe038 as it was) — no «changed» line, the old editor open, the next press refused: the owner\'s own road cannot send', l26R);
  // r1065 (2): A REFUSED PRESS LEAVES A WAY FORWARD AND LOSES NOTHING TYPED — this device's editor is open when another device's edit
  // lands; its press is refused (changed-since-shown) WITH the record: the card is drawn from it and the typed text goes back into an
  // open editor; the next presses are judged against what the card shows, and ONE message leaves
  const staleRoad = async (bundle = null) => { const D = dressed26('lark'); const R = await roadFor(D, { first: '@张三 请看', ...(bundle ? { bundle } : {}) }); const o = { opened: R.opened && await R.openCard() };
    o.e1 = await R.edit('@张三 请再看一下');
    const other = await R.eng.approve(R.id, { text: '@张三 和 @李四 请看', by: 'user', shown: R.shown() });   // ANOTHER DEVICE's edit lands meanwhile
    o.other = other.code || 'ok';
    o.p1 = await R.press(); o.after1 = await R.card(); o.sends1 = D.sends.length;
    o.p2 = await R.press(); o.after2 = await R.card();
    if (o.p2.code === 'mentions-changed') o.p3 = await R.press();
    o.presses = R.presses.slice(); o.sends = D.sends.slice(); R.done(); return o; };
  const st26 = await staleRoad();
  ok(st26.other === 'mentions-changed' && st26.p1.code === 'changed-since-shown' && st26.sends1 === 0 && gateOf(st26.after1) && st26.after1.editor === true && st26.after1.typed === '@张三 请再看一下' && st26.after1.changed !== null,
    `㉖ r1065 (2): another device's edit lands while this editor is open — the press is refused (changed-since-shown) WITH the record: the card drawn from it, its rows and line, and the person's typed text back in an open editor («${st26.after1 && st26.after1.typed}»)`, st26);
  ok(st26.p2.code === 'mentions-changed' && gateOf(st26.after2) && st26.after2.editor === false && gateOf(st26.p3) && st26.p3.code === 'ok' && st26.sends.length === 1 && st26.sends[0] === `<at user_id="${ZS.id}">张三</at> 请再看一下`,
    `㉖ …judged against what the card now shows: the typed edit is decided and shown (mentions-changed), and the next press sends ONE message («${st26.sends[0]}»)`, st26);
  const st26R = await staleRoad('bundle-stale.js');
  ok(J(st26R.presses) === J(['changed-since-shown', 'changed-since-shown']) && st26R.sends.length === 0 && gateOf(st26R.after1) && st26R.after1.changed === null,
    '㉖ RED CONTROL: today\'s stale card (round wke4s5jp9 as it was) — an error toast, the stale card kept, every later press refused until a reload', st26R);
  const s26 = await (async () => { const D = dressed26('slack'); const R = await roadFor(D, { first: '@bob please look' }); const o = { opened: R.opened && await R.openCard() };
    o.e1 = await R.edit('@bob and @alice please look'); o.p1 = await R.press(); o.after1 = await R.card(); o.sends1 = D.sends.length; o.p2 = await R.press(); o.presses = R.presses.slice(); o.sends = D.sends.slice(); R.done(); return o; })();
  ok(J(s26.presses) === J(['mentions-changed', 'ok']) && s26.sends1 === 0 && gateOf(s26.after1) && s26.after1.editor === false && !!s26.after1.changed && gateOf(s26.p2.top) && s26.sends.length === 1 && s26.sends[0] === '<@U0BOB0001> and <@U0ALICE02> please look',
    `㉖ MUST 1 (a Slack-shaped channel, the REAL page): an edit that adds a name — two presses, ONE message («${s26.sends[0]}»)`, s26);
}

console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
