#!/usr/bin/env node
// test-chat-scroll — lane door-healthy-chat (2.369.344): THE FIRST TURNS LOOK HEALTHY, SEEN in a real page. The naive-user
// studies on 2.369.342 (study 1 W1 W2 W3 W4 W5 W9, study 2 B3 C1 C10 C11): red protocol cards in the person's chat, a
// first turn silently waiting on a «Permission: Bash» card below the fold, shell code in every card, a chat the keys did
// not move, a document opened before its file existed that stayed «ENOENT», a bare dollar figure.
//
// A THROWAWAY server in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP (test-chat-hygiene-ui's
// skeleton). A stub `claude` 2.1.309 (a build this release has not registered) runs behind the REAL chat-wrapper through
// the REAL create path: turn 1 plays a long answer with Bash cards, two record kinds no pinned build writes (the studies saw `api-request-blob` /
// `api-request` — lane claude-steer-inject r5 registered those, so the fixture's kinds are invented ones) and a
// result that grew a field no pinned build declares (the studies saw `model_usage_since_last_result` grow — 2.1.312 registered
// it, int360 — so the fixture's grown field is an invented one); turns 2–3 answer one line (the minimap
// needs three turns); turn 4 asks three permissions like the CLI (`control_request can_use_tool`): a pip install + reads,
// a Write of Summary.md (the file lands only when allowed), a shell loop.
//   ① no record kind in the chat: zero failed ops while the turn streamed (the `msg` create key threw on every unknown
//      record), no «Unknown event» / «New fields» card; ONE quiet chip «3 record kinds this version added — Diagnostics»
//      (never red) whose press opens ⚙ Diagnostics
//   ② the cost says what it is: «This chat ≈ $0.47 · included in your subscription» (the stub's login = a subscription),
//      quiet; an API key ⇒ «· billed per use (API key)» in a tier colour; an unknown basis ⇒ the figure and its words only
//   ③ a real wheel (Input.dispatchMouseEvent mouseWheel) over the list moves it up and down
//   ④ a press on a message focuses the LIST: PageUp / PageDown move it
//   ⑤ the message box focused: PageUp / PageDown page the conversation; a draft that outgrew its box keeps them
//   ⑥ three turns ⇒ the minimap replaces the scrollbar; a real wheel over its strip moves the list (a pin — the base does too)
//   ⑦ a product dialog (Update VibeSpace, its changelog answered by CDP Fetch) scrolls with a real wheel and PageDown
//   ⑧ the permission card says the request in words above the folded command («install python-docx · read 3 files»);
//      the line above the message box says «Waiting for you to allow: …» and a press on it brings the card into view
//   ⑨ the Write's document opened BEFORE its file existed says «Waiting for the file…» and opens it when it lands
//   ⑩ the THIRD prompt offers «Let it work in work/ without asking» (the first two do not); a press answers with the
//      folder's allow rules (Bash, Edit, Write, MultiEdit, NotebookEdit → localSettings) on the CLI's stdin
// FONT LEGS + THE COLLAPSE (ci358-reds — the 2.369.358 mirror red on ③ ④, green here): the whole suite runs in the hosted
//   runner's DejaVu Sans (a scratch fontconfig, scripts/scratch.mjs runFontLegs) and in this box's face. ③ first censuses the
//   list: NO card on display is laid out 0 px tall — the list is a flex column and a content-visibility:auto card is
//   size-contained (automatic minimum 0), so an overflowing list shrank the cards it skipped to nothing (overlapping, words
//   clipped) until a wheel brought them back and the list grew +311 px under the reader (the −500 wheel read 188 px).
//   CONTROL at the end: `flex-shrink: 1` put back on .chat-msg ⇒ the census finds collapsed cards. VS_CPU_THROTTLE=<n>
//   slows the page's main thread n× (the runner's 2 vCPU).
// ⑪ THE INCIDENT NAMES THE INPUT (lane run-open-jump, B-a7a9): the page's real capture, read back from the hub's bundle — the
//   ⑪ wheel-up is a wheel record (deltaY, deltaMode, n, list position before > after), the ↓ press carries pointerType, the
//   window's fine scroll trace holds the header toggles' and the ↓'s arms and every scroll event after them
// RED CONTROL: the same suite on the base tree (2.369.342) fails 22 legs: ① ② ④ ⑤ ⑦'s PageDown ⑧ ⑨ ⑩ (③, ⑥ and ⑦'s wheel
// are pins — a real wheel always worked; the studies' «dead wheel» was the harness: agent-browser 0.38.2 `mouse wheel` lands at 0,0).
// Requires google-chrome (SKIP without). Run: node scripts/test-chat-scroll.mjs [--tree <dir>] [--font dejavu|box]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, runFontLegs, runnerFontEnv, drawnFace, CHROME_QUIET, stillPresser } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): the starts' own temp folder
// B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-chat-scroll'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const ti = process.argv.indexOf('--tree');
const repo = ti > 0 ? path.resolve(process.argv[ti + 1]) : path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const fi = process.argv.indexOf('--font'), FONT = fi > 0 ? process.argv[fi + 1] : null; // one font leg; none = every leg, each a child
if (!FONT) process.exit(runFontLegs(fileURLToPath(import.meta.url)));

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('chat-scroll-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub');
fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'work');
fs.mkdirSync(CWD, { recursive: true });
const SUMMARY = path.join(CWD, 'Summary.md');
const SID = '5c3a0000-0000-4000-8000-0000000c5c01';
const STDIN_LOG = path.join(stubDir, 'stdin.ndjson');
const fontsDir = scratch('chat-scroll-fonts');
const FONT_ENV = FONT === 'dejavu' ? runnerFontEnv(fontsDir) : {};
const NTH_FILE = path.join(stubDir, 'nth'); // the stub's chat-process counter: the 2nd chat (⑪) gets its own conversation id and script
let failed = 0, passed = 0, skipped = 0;
const skip = (n) => { skipped++; console.log('  ⊘ SKIPPED ' + n); };   // 主开发 r10616: a counted skip in the suite's own count (its last line says it)
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── ⑪ census (lane chat-live-tail-pin, inc-mvl02dkn-gop0): THE PIN CHANGES IN ONE PLACE. The owner's capture lost its pin
// with no `unpin` in 300 events — fifteen sites assigned `_pinned` bare and only one traced. Every write to a chat view's
// `_pinned` in the client goes through ChatView._setPinned(v, why) (traced `pin` / `unpin` {why}); the ONE assignment is
// inside it. src/lib/terminal.js is a different object (the terminal's own follow flag) — the named exemption.
console.log('⑪ census: no bare `_pinned =` outside ChatView._setPinned');
{
  const LIB = path.join(repo, 'src/lib');
  const EXEMPT = { 'terminal.js': 'TerminalSession keeps its own follow flag (not a chat view)' };
  const ASSIGN = /\b_pinned\s*(?:\|\||&&|\?\?)?=(?!=)/g;
  const rows = [];
  for (const f of fs.readdirSync(LIB).filter((x) => x.endsWith('.js')).sort()) {
    if (EXEMPT[f]) continue;
    const src = fs.readFileSync(path.join(LIB, f), 'utf8');
    for (const m of src.matchAll(ASSIGN)) rows.push({ f, line: src.slice(0, m.index).split('\n').length, text: src.slice(src.lastIndexOf('\n', m.index) + 1, src.indexOf('\n', m.index)).trim().slice(0, 120) });
  }
  const cvSrc = fs.readFileSync(path.join(LIB, 'chat-view.js'), 'utf8');
  const setter = cvSrc.match(/\n  _setPinned\(v, why, extra\) \{[\s\S]*?\n  \}\n/);
  const inSetter = (r) => r.f === 'chat-view.js' && !!setter && (() => { const at = cvSrc.indexOf(setter[0]); const a = cvSrc.slice(0, at).split('\n').length; return r.line > a && r.line <= a + setter[0].split('\n').length; })();
  const bare = rows.filter((r) => !inSetter(r));
  check(`the setter exists and holds the ONE assignment (${rows.length - bare.length} inside it)`, !!setter && rows.length - bare.length === 1, rows);
  check(`no bare \`_pinned =\` anywhere else in src/lib (${bare.length}${bare.length ? ': ' + bare.map((r) => `${r.f}:${r.line}`).join(', ') : ''})`, bare.length === 0, bare);
  check('…and the setter traces every change with its reason (`pin` / `unpin` {why})', !!setter && verdictOf(/this\._trace\(on \? 'pin' : 'unpin', \{ why:/.test(setter[0])));
  // CONTROL: the census sees a bare assignment (the base's wheel-top site, re-inserted into a scratch copy of the text)
  const ctl = cvSrc.replace("this._setPinned(false, 'wheelUp');\n        this._trace('wheelTop',", "this._pinned = false;\n        this._trace('wheelTop',");
  check('CONTROL: the base\'s silent wheel-top unpin, put back in a copy, is a bare assignment the census counts', ctl !== cvSrc && [...ctl.matchAll(ASSIGN)].length === [...cvSrc.matchAll(ASSIGN)].length + 1);
}

// ── the stub CLI ──
const A = (id, content, extra = {}) => ({ type: 'assistant', message: { id, type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content, usage: { input_tokens: 1, output_tokens: 1 }, ...extra } });
const PLAY1 = [];
for (let i = 0; i < 36; i++) {
  PLAY1.push(A('msg_t' + i, [{ type: 'text', text: `Paragraph ${i}: ` + 'The numbers in the draft were checked against the cap table and the compute bills. '.repeat(4) }]));
  if (i % 3 === 0) { PLAY1.push({ type: 'later-build-blob', request_id: 'req_' + i, blob: 'x'.repeat(120) }); PLAY1.push({ type: 'later-build-request', request_id: 'req_' + i, model: 'claude-sonnet-5-5' }); }
  if (i % 4 === 1) {
    PLAY1.push(A('msg_b' + i, [{ type: 'tool_use', id: 'toolu_b' + i, name: 'Bash', input: { command: `for d in a b c; do echo $d ${i}; done`, description: 'Loop' } }]));
    PLAY1.push({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_b' + i, content: 'a\nb\nc' }] } });
  }
}
PLAY1.push(A('msg_end1', [{ type: 'text', text: 'LAST-LINE-1 all done.' }], { stop_reason: 'end_turn' }));
// ⑪'s BUSY LIVE TURN (inc-mvl02dkn-gop0: a 1.4 h chat at ~100 frames a minute, two helpers working): groups of one line of
// text and a run of three tool cards (Read / Grep / Bash — folded under a run header), a fast prologue, then a slow
// stream that keeps going (a record every 250 ms, a tool card's result landing = a live edit) until the next message.
const LIVE = [];
for (let g = 0; g < 120; g++) {
  LIVE.push(A('msg_lv_t' + g, [{ type: 'text', text: `TICK-${g}: ` + 'Working through the next file of the colony code. '.repeat(3) }]));
  for (const [k, name, input] of [['r', 'Read', { file_path: '/work/room' + g + '.js' }], ['g', 'Grep', { pattern: 'spawn' + g, path: '/work' }], ['b', 'Bash', { command: 'ls /work/' + g, description: 'List' }]]) {
    LIVE.push(A(`msg_lv_${k}${g}`, [{ type: 'tool_use', id: `toolu_lv_${k}${g}`, name, input }]));
    LIVE.push({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_lv_${k}${g}`, content: 'ok\n'.repeat(4) }] } });
  }
}
const LIVE_FAST = 15 * 7; // the prologue: fifteen groups at 30 ms, then the slow stream from TICK-15 on
const ASKS = [
  { tool: 'Bash', input: { command: 'pip install python-docx && cat a.pdf b.pdf c.pdf', description: 'Install and read' } },
  { tool: 'Write', input: { file_path: SUMMARY, content: '# Summary\n\nTHE-SUMMARY-LANDED: two contracts renew automatically.\n' } },
  { tool: 'Bash', input: { command: 'for d in a b c; do echo "$d"; done', description: 'Loop' } },
];
fs.writeFileSync(path.join(stubDir, 'claude'), `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.309 (Claude Code)'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const NTH = args.includes('stream-json') ? (() => { let n = 0; try { n = Number(fs.readFileSync(${JSON.stringify(NTH_FILE)}, 'utf8')) || 0; } catch {} fs.writeFileSync(${JSON.stringify(NTH_FILE)}, String(n + 1)); return n; })() : 0;
const SID = NTH ? ${JSON.stringify(SID.slice(0, -2))} + String(10 + NTH) : ${JSON.stringify(SID)}; const PLAY1 = ${JSON.stringify(PLAY1)}; const ASKS = ${JSON.stringify(ASKS)};
const LIVE = ${JSON.stringify(LIVE)}; const LIVE_FAST = ${LIVE_FAST};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
const result = (cost, extra) => out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 900, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: cost, usage: { input_tokens: 1, output_tokens: 1 }, ...(extra || {}) });
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-sonnet-5-5', cwd: ${JSON.stringify(CWD)}, tools: ['Bash', 'Write'], permissionMode: 'default', claude_code_version: '2.1.309', apiKeySource: 'none' });
let turn = 0, k = -1, buf = '', lturn = 0, stopLive = false;
const ask = () => {
  const s = ASKS[k]; const id = 'toolu_ask_' + k;
  out({ type: 'assistant', message: { id: 'msg_ask_' + k, type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'tool_use', id, name: s.tool, input: s.input }], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'ask-a-' + k });
  out({ type: 'control_request', request_id: 'req-ask-' + k, request: { subtype: 'can_use_tool', tool_name: s.tool, input: s.input, tool_use_id: id, permission_suggestions: s.tool === 'Bash' ? [{ type: 'addRules', rules: [{ toolName: 'Bash', ruleContent: s.input.command.split(' ').slice(0, 2).join(' ') + ':*' }], behavior: 'allow', destination: 'localSettings' }] : [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }] } });
};
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1);
  if (!line.trim()) continue;
  fs.appendFileSync(${JSON.stringify(STDIN_LOG)}, line + '\\n');
  let m = null; try { m = JSON.parse(line); } catch {} if (!m) continue;
  // ⑪'s busy turn ends on the composer's Stop (2.369.354: a message typed mid-turn is HELD by the chat-wrapper, so it can
  // no longer be what ends a running turn — the interrupt is): the same LIVE-END line + result the third message wrote
  if (m.type === 'control_request' && m.request && m.request.subtype === 'interrupt' && NTH && lturn === 2 && !stopLive) { stopLive = true; setTimeout(() => { out({ type: 'assistant', message: { id: 'msg_lv_end', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'LIVE-END' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'lv-end' }); result(0.02); }, 300); continue; }
  if (m.type === 'user' && NTH) { // ⑪'s chat: turn 1 one line (a one-screen chat), turn 2 the busy stream, turn 3 ends it
    lturn++;
    if (lturn === 1) setTimeout(() => { out({ type: 'assistant', message: { id: 'msg_lv_hello', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'HELLO-LIVE ready.' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'lv-hello' }); result(0.01); }, 150);
    else if (lturn === 2) { let j = 0; const next = () => { if (stopLive) return; if (j < LIVE.length) { out({ ...LIVE[j], session_id: SID, uuid: 'lv-' + j }); j++; setTimeout(next, j < LIVE_FAST ? 30 : 250); } }; setTimeout(next, 150); }
    else { stopLive = true; setTimeout(() => { out({ type: 'assistant', message: { id: 'msg_lv_end', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'LIVE-END' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'lv-end' }); result(0.02); }, 300); }
    continue;
  }
  if (m.type === 'user') {
    turn++;
    if (turn === 1) { let j = 0; const next = () => { if (j < PLAY1.length) { out({ ...PLAY1[j], session_id: SID, uuid: 'sc-' + j }); j++; setTimeout(next, 30); return; } result(0.47, { model_usage_since_a_later_build: { x: 1 } }); }; setTimeout(next, 150); }
    else if (turn <= 3) { const n = turn; setTimeout(() => { out({ type: 'assistant', message: { id: 'msg_turn' + n, type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'Short answer ' + n + '.' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'turn-' + n }); result(0.47); }, 150); }
    else { k = 0; setTimeout(ask, 300); }
    continue;
  }
  if (m.type === 'control_response' && m.response && m.response.request_id === 'req-ask-' + k) {
    const allowed = m.response.response && m.response.response.behavior === 'allow';
    if (allowed && ASKS[k].tool === 'Write') fs.writeFileSync(ASKS[k].input.file_path, ASKS[k].input.content); // the file lands only when the write is allowed
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_ask_' + k, content: allowed ? 'ok' : 'denied', is_error: !allowed }] }, session_id: SID, uuid: 'ask-u-' + k });
    k++;
    if (k < ASKS.length) setTimeout(ask, 400);
    else { out({ type: 'assistant', message: { id: 'msg_ask_end', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'ASKS-DONE' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'ask-end' }); result(0.52); }
  }
} });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── throwaway server in a worktree (the tree's src/ + built public/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' } });
const chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ ...process.env, ...FONT_ENV }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  for (const d of [fontsDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
armWatchdog({ capMs: 360e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) }); // the shared clock names the leg it hung in
await hub.ready();

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {} if (!target) await sleep(250); }
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = []; const fetchHooks = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
  if (m.method === 'Fetch.requestPaused') for (const h of fetchHooks) h(m.params);
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000);
  pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); });
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch {} await sleep(150); } try { return await evalJs(expr); } catch { return false; } };
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`;
const LIST = `${VIEW}._messageList`;
const st = () => evalJs(`${LIST}.scrollTop`);
const wheelAt = async (x, y, dy) => { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy }); await sleep(500); };
const key = async (k, vk) => { await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: vk }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: vk }); await sleep(400); };
const press = async (x, y) => { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await sleep(250); };
const rectOf = (sel) => evalJs(`(() => { const e = ${sel}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
// CHAT_SCROLL_PNG_DIR=<dir> keeps a PNG at ① (the turn + the bar) and ⑧ (the card + the waiting line) — the report's evidence
const png = async (name) => { const dir = process.env.CHAT_SCROLL_PNG_DIR; if (!dir) return; try { const shot = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(shot.data, 'base64')); console.log('    PNG ' + path.join(dir, name + '.png')); } catch {} };
const stdinLines = () => { try { return fs.readFileSync(STDIN_LOG, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const THROTTLE = Number(process.env.VS_CPU_THROTTLE) || 0;
  if (THROTTLE > 1) { await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); console.log(`  (the page's CPU throttled ×${THROTTLE} — VS_CPU_THROTTLE)`); }
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
  await sleep(800);

  console.log('setup: a live stub claude 2.1.309 behind the real chat-wrapper');
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => ws.on('open', r));
  const frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'cs1' }));
  let sid = null;
  for (let i = 0; i < 80 && !sid; i++) { const f = frames.find((m) => m?.type === 'created'); if (f) sid = f.sessionId; else await sleep(250); }
  check('a live claude chat session is created through the real spawn path', !!sid);
  await evalJs(`window.__sid = ${JSON.stringify(sid)}; app.attachSession(${JSON.stringify(sid)}, 'scroll', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
  check('the live chat window attaches', verdictOf(await waitFor(`!!(${VIEW}) && !!document.querySelector('.chat-view .chat-input')`, 20000)));
  await sleep(600);
  await evalJs(`(() => { const v = ${VIEW}; window.__fails = 0; const ot = v._trace?.bind(v); v._trace = (k, d) => { if (k === 'op:failed') window.__fails++; return ot ? ot(k, d) : undefined; }; app._openDiagnostics = () => { window.__diag = (window.__diag || 0) + 1; }; return true; })()`);
  const say = (text) => ws.send(JSON.stringify({ type: 'chat-input', sessionId: sid, text }));

  // ── ① ──
  console.log('① the record kinds this CLI added are never drawn in the chat — said in Session Properties (no strip chip; ⚙ Diagnostics holds their cause)');
  say('Check the numbers please');
  const played = await waitFor(`/LAST-LINE-1/.test(${LIST}.textContent)`, 60000);
  check('the stub\'s long turn rendered live (its last line is on screen)', verdictOf(played));
  await sleep(1200);
  // lane mask-value-shape (the strip's step two, page §4): the kinds are no strip chip — the bar holds them (addedKindsWords) for
  // Session Properties' «At its start» row
  const c1 = await evalJs(`(() => { const l = ${LIST}; const kw = (${VIEW})?._statusBar?.addedKindsWords?.();
    return { fails: window.__fails, unknown: l.querySelectorAll('.chat-unknown-event, .chat-unknown-fields').length, words: /Unknown event|New fields on a known record/.test(l.innerText),
      chip: kw ? kw.text : null, title: kw ? kw.title : '', onStrip: !!document.querySelector('.chat-view .chat-status-kinds') }; })()`);
  check('zero failed ops while the turn streamed (every live unknown record used to throw: the create op said `msg`)', c1.fails === 0, c1);
  check('no «Unknown event» / «New fields on a known record» card and none of their words in the chat', c1.unknown === 0 && !c1.words, c1);
  check('ONE line says «3 record kinds this version added — Diagnostics» (two invented record kinds, the grown result) — and the strip draws no chip for it', c1.chip === '3 record kinds this version added — Diagnostics' && gateOf(/later-build-blob/.test(c1.title)) && gateOf(/result: new fields/.test(c1.title)) && !c1.onStrip, c1);
  await png('1-turn-and-bar');
  // its home: Session Properties' «At its start» section says it — opened as the person's doors open it, on the conversation's
  // sidebar ROW (session-card / the command pass the row; a bare webui id finds no row, the hosted run's red)
  const rowSeen = await waitFor(`(app.sidebar._allSessions || []).some((s) => s.webuiId === window.__sid)`, 10000);
  await evalJs(`app.openSessionProps((app.sidebar._allSessions || []).find((s) => s.webuiId === window.__sid)); true`);
  const sp = (await waitFor(`!!document.querySelector('.session-props-start')`, 8000)) ? await evalJs(`document.querySelector('.session-props-start').innerText`) : null;
  console.log(`  the sidebar row seen: ${rowSeen}; «At its start» reads: ${JSON.stringify(sp)}`);
  check('…and Session Properties says it in «At its start» (the kinds\' home off the strip; ⚙ Diagnostics holds the builds without a record table)', !!sp && verdictOf(/3 record kinds this version added/.test(sp)), sp);
  await evalJs(`(() => { const w = [...app.wm.windows.values()].find((x) => x._sessionPropsKey); if (w) app.wm.closeWindow(w.id); return true; })()`);

  // ── ② ──
  console.log('② the cost says what it is');
  // lane mask-value-shape (the strip's step two): the spend is a ROW of the context door (its panel), on the door's face only
  // when billed per use — read from the bar's door rows, and whether the face carries it
  const COSTROW = `((${VIEW})?._statusBar?._doorRows || []).find((x) => x.key === 'cost')`;
  const cost = () => evalJs(`(() => { const r = ${COSTROW}; if (!r) return null; const face = (${VIEW})._statusBar.element.querySelector('.chat-status-ctx .chat-status-cost'); return { text: r.value, title: r.title, color: r.style, onFace: !!face }; })()`);
  await waitFor(`/subscription/.test((${COSTROW})?.value || '')`, 8000);
  const k1 = await cost();
  check('a subscription conversation: «This chat ≈ $0.47 · included in your subscription», quiet (the dim colour) — in the context door\'s panel, never on its face', gateOf(k1) && k1.text === 'This chat ≈ $0.47 · included in your subscription' && gateOf(/--text-dim/.test(k1.color)) && gateOf(/nothing is billed per use/.test(k1.title)) && !k1.onFace, k1);
  await evalJs(`${VIEW}.setCostBasis?.({ source: 'api-key' }); true`);
  const k2 = await cost();
  check('an API key: «This chat ≈ $0.47 · billed per use (API key)» in a tier colour — and on the context door\'s face', gateOf(k2) && k2.text === 'This chat ≈ $0.47 · billed per use (API key)' && gateOf(/--green/.test(k2.color)) && verdictOf(k2.onFace), k2);
  await evalJs(`${VIEW}.setCostBasis?.(null); true`);
  const k3 = await cost();
  // (主开发's ruling on the strip's cure: a spend whose billing basis is UNKNOWN is inside the context panel and SAID as unknown there)
  check('nobody knows: «This chat ≈ $0.47 · whether it is billed is not known» — the figure, said as unknown (in the panel, off the face)', gateOf(k3) && k3.text === 'This chat ≈ $0.47 · whether it is billed is not known' && gateOf(/depends on the account/.test(k3.title)) && !k3.onFace, k3);
  await evalJs(`${VIEW}.setCostBasis?.({ source: 'subscription' }); true`);

  // ── ③ ──
  console.log('③ a real wheel moves the chat');
  const face = await drawnFace(cdp, '.chat-msg-assistant .chat-text p');
  check(`the leg's face, read back from Chrome: ${face} (${FONT === 'dejavu' ? "the hosted runner's DejaVu Sans" : "this box's own"})`, FONT === 'dejavu' ? face === 'DejaVu Sans' : !!face, face);
  // NO CARD COLLAPSED (ci358-reds): a card on display with words is never laid out 0 px tall — a skipped card keeps its
  // placeholder (contain-intrinsic-size), a rendered one its words
  const collapsed = () => evalJs(`[...document.querySelectorAll('.chat-message-list > .chat-msg')].filter((e) => getComputedStyle(e).display !== 'none' && (e.textContent || '').trim() && e.getBoundingClientRect().height < 1).map((e) => (e.textContent || '').trim().slice(0, 32))`);
  const c0 = await collapsed();
  check('no card of the list is laid out 0 px tall (a flex column shrank the cards content-visibility skipped: overlapping, words clipped, the list short by their height)', c0.length === 0, c0);
  const g = (await rectOf(LIST)) || { x: 0, y: 0, w: 0, h: 0 };
  if (!(g.w > 0 && g.h > 0)) check('the list is on screen to wheel over', false, g);
  const cx = Math.round(g.x + g.w / 2), cy = Math.round(g.y + g.h / 2);
  const w0 = await st(); await wheelAt(cx, cy, -500); const w1 = await st(); await wheelAt(cx, cy, 250); const w2 = await st();
  check('wheel up over the list moves it up, wheel down moves it down', w1 < w0 - 200 && w2 > w1 + 100, { w0, w1, w2 });

  // ── ④ ──
  console.log('④ a press on a message, then the page keys');
  await press(cx, cy);
  const foc = await evalJs(`document.activeElement === ${LIST}`);
  check('a press in the transcript focuses the LIST (it was its parent, .chat-view — the keys found no scroller)', verdictOf(foc));
  const p0 = await st(); await key('PageUp', 33); const p1 = await st(); await key('PageDown', 34); const p2 = await st();
  const ch = await evalJs(`${LIST}.clientHeight`);
  check('PageUp moves the chat up most of a screen, PageDown back down', p1 < p0 - ch * 0.5 && p2 > p1 + ch * 0.5, { p0, p1, p2, ch });

  // ── ⑤ ──
  console.log('⑤ the message box focused');
  await evalJs(`(() => { const ta = document.querySelector('.chat-view textarea.chat-input'); ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return true; })()`);
  const b0 = await st(); await key('PageUp', 33); const b1 = await st(); await key('PageDown', 34); const b2 = await st();
  check('PageUp / PageDown in the message box page the conversation', b1 < b0 - ch * 0.5 && b2 > b1 + ch * 0.5, { b0, b1, b2 });
  await evalJs(`(() => { const ta = document.querySelector('.chat-view textarea.chat-input'); ta.value = Array.from({ length: 60 }, (_, i) => 'line ' + i).join('\\n'); ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return ta.scrollHeight > ta.clientHeight + 1; })()`);
  const d0 = await st(); await key('PageUp', 33); const d1 = await st();
  check('…a draft that outgrew its box keeps the keys (the chat stays)', d1 === d0, { d0, d1 });
  await evalJs(`(() => { const ta = document.querySelector('.chat-view textarea.chat-input'); ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

  // ── ⑥ ──
  console.log('⑥ three turns: a wheel over the minimap strip');
  say('Second question'); await waitFor(`/Short answer 2/.test(${LIST}.textContent)`, 20000);
  say('Third question'); await waitFor(`/Short answer 3/.test(${LIST}.textContent)`, 20000);
  const mm = await waitFor(`${LIST}.classList.contains('chat-minimap-active') && !!document.querySelector('.chat-view .chat-minimap:not(.hidden)')`, 10000);
  check('three user turns ⇒ the minimap replaces the native scrollbar', verdictOf(mm));
  const mr = (await rectOf(`document.querySelector('.chat-view .chat-minimap')`)) || { x: 0, y: 0, w: 0, h: 0 };
  const m0 = await st(); await wheelAt(Math.round(mr.x + mr.w / 2), Math.round(mr.y + mr.h / 2), -400); const m1 = await st();
  check('a real wheel over the minimap strip moves the chat (a pin: the compositor scrolls the list under the strip — measured on the base too)', m1 < m0 - 150, { m0, m1, mr });

  // ── ⑦ ──
  console.log('⑦ a dialog scrolls with the wheel and PageDown');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/changelog-diff*' }, { urlPattern: '*/api/version?fresh*' }] });
  fetchHooks.push((p) => {
    const body = /changelog-diff/.test(p.request.url)
      ? { current: '2.369.344', latest: '2.369.344', entries: Array.from({ length: 40 }, (_, i) => ({ version: '2.369.' + (344 - i), head: '2.369.' + (344 - i) + ' — 2026-10-23', body: '### Fixed\n- A line of what changed in this version, long enough to wrap once in the dialog. ' + i + '\n- Another line ' + i })) }
      : { version: '2.369.344', latest: '2.369.344' };
    cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') }).catch(() => {});
  });
  await evalJs(`app._showUpdateConfirmDialog(); true`);
  const dlgOk = await waitFor(`(() => { const b = document.querySelector('#update-confirm-dialog .ucl-list'); return !!b && b.scrollHeight > b.clientHeight + 50; })()`, 10000);
  check('the Update dialog opens with its changelog taller than its box (40 versions answered by CDP Fetch)', verdictOf(dlgOk));
  const db = await rectOf(`document.querySelector('#update-confirm-dialog .ucl-list')`);
  const dst = () => evalJs(`document.querySelector('#update-confirm-dialog .ucl-list').scrollTop`);
  const q0 = await dst(); await wheelAt(Math.round(db.x + db.w / 2), Math.round(db.y + db.h / 2), 300); const q1 = await dst();
  check('a real wheel over the dialog\'s list scrolls it', q1 > q0 + 100, { q0, q1 });
  await press(Math.round(db.x + 20), Math.round(db.y + 20));
  const q2 = await dst(); await key('PageDown', 34); const q3 = await dst();
  check('…and PageDown after a press in it', q3 > q2 + 100, { q2, q3 });
  await evalJs(`document.querySelector('#update-confirm-dialog')?.remove(); true`);
  await cdp('Fetch.disable');

  // ── ⑧ ⑨ ⑩ ──
  console.log('⑧ the permission card in words; the waiting line above the message box');
  say('Please write the summary');
  const card1 = await waitFor(`!!${LIST}.querySelector('.chat-permission-inline .chat-perm-allow')`, 20000);
  check('the first permission card arrives', verdictOf(card1));
  await sleep(500);
  const c8 = await evalJs(`(() => { const card = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop(); if (!card) return {}; const fold = card.querySelector('details.chat-permission-cmd-fold');
    return { summary: card.querySelector('.chat-permission-summary')?.textContent, folded: !!fold && !fold.open, cmd: fold?.querySelector('pre.chat-permission-cmd')?.textContent, label: card.querySelector('.chat-permission-label')?.textContent, folder: !!card.querySelector('.chat-perm-folder') }; })()`);
  check('the card says «install python-docx · read 3 files» above the command', c8.summary === 'install python-docx · read 3 files', c8);
  check('…the command folded under «Show the command», whole', gateOf(c8.folded) && c8.cmd === 'pip install python-docx && cat a.pdf b.pdf c.pdf', c8);
  check('…and the first prompt offers no folder-wide answer', !c8.folder, c8);
  const line = await waitFor(`/Waiting for you to allow: install python-docx · read 3 files/.test(document.querySelector('.chat-view .chat-stream-status .chat-stream-label')?.textContent || '')`, 8000);
  check('the line above the message box says «Waiting for you to allow: install python-docx · read 3 files»', verdictOf(line), await evalJs(`document.querySelector('.chat-view .chat-stream-status')?.innerText`));
  await evalJs(`(() => { const c = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop(); if (c) c.scrollIntoView({ block: 'center' }); return true; })()`); await sleep(300);
  await png('8-card-and-waiting-line');
  await evalJs(`${LIST}.scrollTop = 0; true`); await sleep(400);
  const hiddenBefore = await evalJs(`(() => { const l = ${LIST}.getBoundingClientRect(); const c = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop()?.getBoundingClientRect(); return !c || c.bottom < l.top || c.top > l.bottom; })()`);
  await evalJs(`document.querySelector('.chat-view .chat-stream-status .chat-stream-label')?.click(); true`);
  const shown = await waitFor(`(() => { const l = ${LIST}.getBoundingClientRect(); const c = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop()?.getBoundingClientRect(); return !!c && c.bottom > l.top && c.top < l.bottom; })()`, 6000);
  check('…a press on that line brings the waiting card into view (it was out of view)', gateOf(hiddenBefore) && verdictOf(shown), { hiddenBefore, shown });
  await evalJs(`[...${LIST}.querySelectorAll('.chat-permission-inline .chat-perm-allow')].pop()?.click(); true`);

  console.log('⑨ the Write’s document opens before its file exists — it waits, then opens');
  const card2 = await waitFor(`(() => { const c = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop(); return !!c && /write Summary\\.md/.test(c.textContent) && !!c.querySelector('.chat-perm-allow'); })()`, 20000);
  check('the second card (the Write) says «write Summary.md»', verdictOf(card2));
  if (!(await waitFor(`!!document.querySelector('.doc-page')`, 4000))) await evalJs(`app.openFile(${JSON.stringify(SUMMARY)}); true`); // the auto-open is the agent's write record; the same door a card press takes
  const waiting = await waitFor(`/Waiting for the file/.test(document.querySelector('.doc-page')?.textContent || '')`, 8000);
  check('the document opened before its file exists says «Waiting for the file…» (not «Could not read this document: ENOENT»)', verdictOf(waiting), await evalJs(`document.querySelector('.doc-page')?.textContent?.slice(0, 200) || null`));
  await evalJs(`[...${LIST}.querySelectorAll('.chat-permission-inline .chat-perm-allow')].pop()?.click(); true`);
  const landed = await waitFor(`/THE-SUMMARY-LANDED/.test(document.querySelector('.doc-page')?.textContent || '')`, 10000);
  check('…the write is allowed, the file lands, and the same window opens it by itself', verdictOf(landed), await evalJs(`document.querySelector('.doc-page')?.textContent?.slice(0, 200) || null`));

  console.log('⑩ the third prompt offers «Let it work in work/ without asking»');
  const card3 = await waitFor(`(() => { const c = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop(); return !!c && /repeat a step for each item/.test(c.textContent) && !!c.querySelector('.chat-perm-allow'); })()`, 20000);
  check('the third card arrives in words («repeat a step for each item»)', verdictOf(card3));
  const f3 = await evalJs(`(() => { const c = [...${LIST}.querySelectorAll('.chat-permission-inline')].pop(); if (!c) return {}; const b = c.querySelector('.chat-perm-folder'); return { btn: b ? b.textContent : null, title: b ? b.title : '', what: c.querySelector('.chat-permission-folder-what')?.textContent || '' }; })()`);
  check('…with «Let it work in work/ without asking», what it sends in its title and its sentence under it', f3.btn === 'Let it work in work/ without asking' && gateOf(/Always allow Bash, Edit, Write, MultiEdit, NotebookEdit/.test(f3.title)) && verdictOf(/without a card each time/.test(f3.what)), f3);
  await evalJs(`[...${LIST}.querySelectorAll('.chat-permission-inline')].pop()?.querySelector('.chat-perm-folder')?.click(); true`);
  const done = await waitFor(`/ASKS-DONE/.test(${LIST}.textContent)`, 15000);
  const resp = stdinLines().filter((m) => m.type === 'control_response' && m.response?.request_id === 'req-ask-2').pop();
  const up = resp?.response?.response?.updatedPermissions;
  check('a press answers the request with the folder’s allow rules on the CLI’s stdin (Bash, Edit, Write, MultiEdit, NotebookEdit → localSettings)', gateOf(done) && resp?.response?.response?.behavior === 'allow' && gateOf(Array.isArray(up)) && up.length === 1 && up[0].type === 'addRules' && up[0].behavior === 'allow' && up[0].destination === 'localSettings' && JSON.stringify(up[0].rules) === JSON.stringify(['Bash', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit'].map((toolName) => ({ toolName }))), resp);
  const resp0 = stdinLines().filter((m) => m.type === 'control_response' && m.response?.request_id === 'req-ask-0').pop();
  check('…while a plain Allow sent none (the first card)', resp0?.response?.response?.behavior === 'allow' && !resp0.response.response.updatedPermissions, resp0);

  // ── ⑪ ── (lane chat-live-tail-pin, inc-mvl02dkn-gop0 — the owner: «为啥没办法把这个对话pin to bottom»)
  console.log('⑪ a chat THIS window created (its creator never attaches): the live tail is the window; the pin is an intent');
  await evalJs(`app.createSession({ cwd: ${JSON.stringify(CWD)}, name: 'live tail', mode: 'chat', backend: 'claude' }); true`);
  let sid2 = null;
  for (let i = 0; i < 80 && !sid2; i++) { sid2 = await evalJs(`([...app.sessions.values()].find((v) => v && v._messageList && v.sessionId !== window.__sid)?.sessionId) || null`); if (!sid2) await sleep(250); }
  check('a second chat is created by the page\'s own createSession (the creator road — no attach, no history load)', !!sid2);
  const V2 = `([...app.sessions.values()].find((v) => v && v.sessionId === ${JSON.stringify(sid2)}))`;
  const L2 = `${V2}._messageList`;
  await waitFor(`!!${V2} && !!${V2}._container.querySelector('.chat-input')`, 20000);
  // the new window on top, alone: close the first chat's window (its session ends with it — every earlier leg is done)
  await evalJs(`(() => { const w = [...(app.wm?.windows?.values?.() || [])].find((x) => x && app.sessions.get(x.id)?.sessionId === window.__sid); if (w) app.wm.closeWindow(w.id); return true; })()`);
  await sleep(800);
  const say2 = (text) => ws.send(JSON.stringify({ type: 'chat-input', sessionId: sid2, text }));
  const GEO2 = `((v) => { const l = v._messageList; return { st: Math.round(l.scrollTop), sh: l.scrollHeight, ch: l.clientHeight, ws: v._windowStart, we: v._windowEnd, total: v._total, n: v._messages.length, pin: v._pinned, btn: !v._scrollBtn.classList.contains('hidden') }; })`;
  const geo2 = () => evalJs(`${GEO2}(${V2})`);
  // AT THE END, AS IT IS PAINTED. geo2 is a task of its own, and a task can come between a card's draw (the socket's task) and the next frame, in which
  // the view follows and the fold pass folds that card: a pinned view then reads as that card's own height short of the end, in a state no frame ever
  // shows (a hosted run, 12-24: 85 px at 95 cards, a tool card not folded yet). An element a ResizeObserver has just begun to watch is told of after
  // every frame step and the layout, before the paint: no task comes between. NEAR = less than the lowest thing that can land (a run's header).
  const NEAR = 10, short = (g) => g.sh - g.st - g.ch;
  const painted2 = () => evalJs(`new Promise((done) => requestAnimationFrame(() => { const v = ${V2}, ro = new ResizeObserver(() => { ro.disconnect(); done(${GEO2}(v)); }); ro.observe(v._messageList); }))`);
  /** EVERY frame painted until `cards` more have come (a fact, whatever the machine's pace): `worst` = the most a frame was short of the end, `drawn` = the
   *  same view read where a card or its result was drawn, before the frame. `held`: the view's follow is taken away meanwhile (the red control), a follow
   *  still running from the card before too: on a slow page it would go on for up to ten frames, and follow the new cards */
  const follow2 = (cards, held = false) => evalJs(`new Promise((done) => {
    const v = ${V2}, l = v._messageList, follow = v._scrollToBottom, from = v._total, t0 = performance.now(), o = { frames: 0, cards: 0, worst: 0, at: null, drawn: 0, pin: true };
    const short = () => l.scrollHeight - Math.round(l.scrollTop) - l.clientHeight;
    if (${held}) { v._cancelForcedScroll('control'); v._programmaticScroll = true; }
    v._scrollToBottom = () => { o.drawn = Math.max(o.drawn, short()); if (${held}) v._programmaticScroll = true; else follow.call(v); };
    const look = () => requestAnimationFrame(() => ro.observe(l)), ro = new ResizeObserver(() => {
      ro.disconnect(); const g = ${GEO2}(v), far = short(); o.frames++; o.cards = g.total - from; o.pin = o.pin && g.pin; if (far > o.worst) { o.worst = far; o.at = g; }
      if (o.cards < ${cards} && performance.now() - t0 < 15000) look(); else { delete v._scrollToBottom; done(o); }
    });
    look();
  })`);
  const seq2 = () => evalJs(`${V2}._traceSeq || 0`);
  const ring2 = (since) => evalJs(`(${V2}._traceRing || []).filter((e) => e.seq > ${Number(since) || 0}).map((e) => ({ ...e }))`);
  const at2 = async () => { const r = await rectOf(L2); return { x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2) }; };
  const onList = (x, y) => evalJs(`${L2}.contains(document.elementFromPoint(${x}, ${y}))`);
  say2('Hello there');
  check('the first answer renders live in the created chat', verdictOf(await waitFor(`/HELLO-LIVE/.test(${L2}.textContent)`, 20000)));
  await sleep(900);
  const g1 = await geo2();
  check(`its window is DEFINED with no history load: 0 … the live count (ws ${g1.ws} · we ${g1.we} · total ${g1.total} · rendered ${g1.n}) — the bundle's geom was ws/we/total null`,
    gateOf(Number.isFinite(g1.ws)) && gateOf(Number.isFinite(g1.we)) && gateOf(Number.isFinite(g1.total)) && g1.ws === 0 && g1.we === g1.total && g1.total === g1.n && g1.n >= 2, g1);
  check('one screen (scrollHeight ≈ clientHeight), pinned, and ↓ hidden — there is nothing to scroll to', g1.sh <= g1.ch + 1 && g1.pin === true && g1.btn === false, g1);
  const c11 = await at2();
  check('…the created window is on top where the wheel lands', verdictOf(await onList(c11.x, c11.y)), c11);
  let m11 = await seq2();
  for (let i = 0; i < 6; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c11.x, y: c11.y }); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c11.x, y: c11.y, deltaX: 0, deltaY: -100 }); await sleep(120); }
  await sleep(500);
  let r11 = await ring2(m11); const g2 = await geo2();
  const said = await evalJs(`(${V2}._container.querySelector('.chat-history-status')?.textContent) || ''`);
  check('six real wheel-ups at the top of a chat with nothing earlier: the pin STAYS (the capture: wheelTop carry 100 … 818, then pin 0)', g2.pin === true && !r11.some((e) => e.tag === 'unpin'), r11.filter((e) => /pin|wheel|page/.test(e.tag)));
  check('…no page up fires and no notch is carried (the capture: 34 pageUp in 0.4 s into history that does not exist)', !r11.some((e) => e.tag === 'pageUp' || e.tag === 'wheelTop') && !r11.some((e) => e.tag === 'wheelCarry'), r11.map((e) => e.tag));
  check(`…and the chat says «No earlier messages» ONCE (${r11.filter((e) => e.tag === 'noEarlier').length} for six notches; on screen: «${said}»)`, r11.filter((e) => e.tag === 'noEarlier').length === 1 && said === 'No earlier messages', r11.map((e) => e.tag));

  console.log('⑪ the busy live turn: ~240 records a minute, runs of tool cards, results landing as live edits');
  say2('Now get busy');
  check('the fast prologue lands and the slow stream begins (TICK-15)', verdictOf(await waitFor(`/TICK-15:/.test(${L2}.textContent)`, 30000)));
  await sleep(1500);
  m11 = await seq2();
  const samples = [];
  for (let i = 0; i < 8; i++) { await sleep(500); samples.push(await painted2()); }
  r11 = await ring2(m11);
  check(`it streams on while pinned: the pin holds through ${samples.length} samples, each at the bottom, the window defined (we = total)`,
    gateOf(samples.every((g) => g.pin === true && short(g) < NEAR && Number.isFinite(g.total) && g.we === g.total)) && samples[samples.length - 1].total > samples[0].total && !r11.some((e) => e.tag === 'unpin'), samples);
  check('…the stream\'s tool cards fold under run headers', await evalJs(`${L2}.querySelectorAll('.chat-run-header').length`) > 0);
  // a run header press — open, then close — never unpins. B-1217 (6): ONE run, named by its first card (the header is rebuilt
  // each pass, always before that card), pressed twice through the real-click door (measured, hit-tested at the press, aimed
  // 40 px in, never scrolled: it is in view). The base re-found «the last header in view» for the close — the stream can add a
  // newer run in the 700 ms between, so the second press OPENED that one (no runClose in the fine trace, 1 red in 11) — and
  // pressed where the header HAD been while the pinned list moved under it.
  // 主开发 r8922 (the 432 proof's first try: false → false → true, the trace runOpen twice): the run pressed is the LIVE TAIL's — its
  // header stays in view while pinned (a run before the last, opened, rises out of view and its close needs a scroll, an unpin: tried
  // at 1dfc95594, «covered» at the second press). Opening the live tail's run while pinned is by design «watching»
  // (src/lib/chat-view.js, the 2.227.x re-fold): it re-folds by itself once the busy stream starts a newer run. So each press waits on
  // ITS OWN FACT (the header's open state, bounded) — no 700 ms — and an attempt in which a NEWER RUN started before the second press
  // is the design's: said by name and tried again (at most 3); the toggle is judged on an attempt the stream did not cut
  // 主开发 r10438 (the train's hosted run 48196695233, its first try): the SECOND press MISSED — the door's own words «landed on
  // div.chat-tool-use, not on the target»: aimed at the header where it stood at the look (y 443), the header stood at y 480 at the press;
  // the list's scrollTop was written between the look and the press (a runs-restore and the pinned follow, both in its fine trace).
  // 12-05's cure waited on each press's OWN FACT and tried again when a NEWER RUN cut in; it covered nothing for the SAME header moving
  // under the aim (it was still the last run's: no retry, the miss stood). So each press goes through THE STILL DOOR (scratch.mjs
  // stillPresser: two looks a frame apart that agree, then the press, then its landing checked), aimed 40 px in as before; a press the
  // door could not land (a header that would not hold still, or a landing elsewhere) is an attempt NOT FORMED, said by name and tried
  // again; three attempts with no landed pair are a counted, named SKIP, never a cross — the toggle is judged only on presses that landed
  const SP = stillPresser({ evalJs, cdp }), AIM40 = (look) => ({ x: look.rect[0] + 40, y: look.y });
  const pressStill = async (sel) => { const ok = await SP('JS:' + sel, { aim: AIM40 }); const l = SP.last || {}; return { ok, miss: ok ? null : { verdict: l.verdict || null, why: l.landed ? l.landed.why : null, under: l.look ? l.look.under : null, looks: l.looks || 0 } }; };
  const LAST_HDR = `(() => { const l = ${L2}, lr = l.getBoundingClientRect(), all = [...l.querySelectorAll('.chat-run-header')], h = all[all.length - 1]; if (!h || !h.nextElementSibling || !h.nextElementSibling.dataset.msgId) return null; const r = h.getBoundingClientRect(); return r.height > 0 && r.top > lr.top + 4 && r.bottom < lr.bottom - 4 ? h.nextElementSibling.dataset.msgId : null; })()`;
  const tries = [], rAll = [], geos = [];   // the pin is judged in EVERY attempt, never only the last: an unpin in a cut attempt still counts
  let T = null;
  for (let k = 0; k < 3 && !(T && T.ok); k++) {
    const m = await seq2();
    await waitFor(LAST_HDR, 15000);
    const runMid = await evalJs(LAST_HDR);
    if (!runMid) { T = { k, runMid: null, ok: false, r: [] }; tries.push({ k, runMid: null }); break; }
    const RUN_HDR = `([...${L2}.querySelectorAll('.chat-run-header')].find((h) => h.nextElementSibling && h.nextElementSibling.dataset.msgId === ${JSON.stringify(runMid)}) || null)`;
    const isLast = `(() => { const all = [...${L2}.querySelectorAll('.chat-run-header')]; return all[all.length - 1] === ${RUN_HDR}; })()`;
    const openIs = (v) => `(() => { const h = ${RUN_HDR}; return !!h && h.classList.contains('open') === ${v}; })()`;
    const runWas = await evalJs(`(() => { const h = ${RUN_HDR}; return h ? h.classList.contains('open') : null; })()`);
    const p1 = await pressStill(RUN_HDR), press1 = p1.ok, miss1 = p1.miss;
    const opened = press1 === true && typeof runWas === 'boolean' ? !!(await waitFor(openIs(!runWas), 3000)) : false;
    const lastAtPress2 = await evalJs(isLast);
    const gOpen = await geo2();
    const p2 = opened ? await pressStill(RUN_HDR) : { ok: false, miss: null }, press2 = p2.ok, miss2 = p2.miss;
    const closed = press2 === true ? !!(await waitFor(openIs(runWas), 3000)) : false;
    const gClose = await geo2(); const r = await ring2(m);
    T = { k, runMid, runWas, press1, miss1, opened, lastAtPress2, press2, miss2, closed, gOpen, gClose, r, ok: press1 === true && press2 === true && typeof runWas === 'boolean' && opened && closed };
    tries.push({ k, runMid, runWas, press1, opened, lastAtPress2, press2, closed, miss1, miss2 });
    rAll.push(...r); geos.push({ k, gOpen, gClose });
    if (!press1 || (opened && !press2)) { console.log(`  · attempt ${k + 1}: NOT FORMED — the still door could not land press ${press1 ? 2 : 1} (${JSON.stringify(press1 ? miss2 : miss1)}): tried again`); continue; }
    if (!T.ok && lastAtPress2 === true) break;   // both presses landed and no newer run cut it: the toggle stands, judged below by name
    if (!T.ok) console.log(`  · attempt ${k + 1}: a newer run started between the presses — the live tail's run re-folds by design (the 2.227.x rule): said, tried again`);
  }
  r11 = rAll;
  const formed = tries.some((t) => t.press1 === true && (!t.opened || t.press2 === true));   // a pair of presses that landed (or a first that landed and opened nothing: judged)
  if (!formed) { skip(`(not formed, counted): the SAME run's header pressed twice through the still door — in ${tries.length} attempt(s) no press pair landed (the header would not hold still under the stream): ${JSON.stringify(tries.map((t) => ({ k: t.k, miss1: t.miss1, miss2: t.miss2 })))}`); }
  else check(`…the SAME run's header pressed twice through the still door toggles it and back (${T && T.runWas} → ${T && T.opened ? !T.runWas : '—'} → ${T && T.closed ? T.runWas : '—'}; ${tries.length} attempt(s), each press still and landed, each waited on its own fact)`, !!T && T.ok === true, { tries });
  check('a run header pressed open and closed while it streams never unpins (the owner opened one at 13:21:59)', geos.length > 0 && geos.every((g) => !!g.gOpen && !!g.gClose && g.gOpen.pin === true && g.gClose.pin === true) && !r11.some((e) => e.tag === 'unpin'), { attempts: geos.length, geos, tags: r11.filter((e) => /pin|run/i.test(e.tag)) });

  console.log('⑪ a real wheel up unpins; scrolling back to the end re-pins; ↓ pins at the live tail');
  const c12 = await at2();
  m11 = await seq2();
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c12.x, y: c12.y });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c12.x, y: c12.y, deltaX: 0, deltaY: -700 }); await sleep(600);
  const gUp = await geo2(); r11 = await ring2(m11);
  const unp = r11.find((e) => e.tag === 'unpin');
  // (which of the two depends on how far its first told frame got: within the 50 px it is a pull up, r17803)
  check(`a real wheel up unpins — traced \`unpin\` {why: ${unp?.why}} — and ↓ shows`, gUp.pin === false && ['scrolledAway', 'pulledUp'].includes(unp?.why) && gUp.btn === true, { gUp, unp });
  m11 = await seq2();
  for (let i = 0; i < 10; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c12.x, y: c12.y, deltaX: 0, deltaY: 400 }); await sleep(250); if ((await geo2()).pin) break; }
  await sleep(400);
  const gBack = await geo2(); r11 = await ring2(m11);
  const rep = r11.find((e) => e.tag === 'pin');
  check(`wheeling back to the end RE-PINS (traced \`pin\` {why: ${rep?.why}}) and ↓ hides — NaN bounds made the live tail unreachable: no scroll ever re-pinned`, gBack.pin === true && rep?.why === 'tail' && gBack.btn === false, { gBack, tags: r11.filter((e) => /pin/.test(e.tag)) });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c12.x, y: c12.y, deltaX: 0, deltaY: -900 }); await sleep(700);
  const btn2 = await evalJs(`(() => { const b = ${V2}._scrollBtn; if (b.classList.contains('hidden')) return null; const r = b.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: r.width }; })()`);
  check('wheeled up again: ↓ is on screen to press', !!btn2 && btn2.w > 0, btn2);
  m11 = await seq2();
  if (btn2) await press(btn2.x, btn2.y);
  await sleep(1800);
  const gBtn = await painted2(); r11 = await ring2(m11);
  const newest = await evalJs(`(() => { const v = ${V2}; const els = [...v._messageList.querySelectorAll(':scope > .chat-msg')]; const last = els[els.length - 1]; const ticks = [...v._messageList.textContent.matchAll(/TICK-(\\d+)/g)].map((m) => +m[1]); const u = [...new Set(ticks)].sort((a, b) => a - b); return { lastId: last?.dataset.msgId || null, newestId: v._messages[v._messages.length - 1]?.id || null, maxTick: u.length ? u[u.length - 1] : -1, holes: u.filter((x, i) => i && x !== u[i - 1] + 1).length, first: u[0] }; })()`);
  check(`↓ PINS and hides until a real scroll: pinned, at the bottom, ↓ hidden (pin {why: ${r11.find((e) => e.tag === 'pin')?.why}})`, gBtn.pin === true && gBtn.btn === false && short(gBtn) < NEAR && verdictOf(r11.some((e) => e.tag === 'pin' && e.why === 'scrollBtn')), gBtn);
  check(`…at the LIVE tail, not the conversation's start: the newest record is the last card (TICK-${newest.maxTick}) and the window runs to it unbroken (${newest.holes} holes from TICK-${newest.first}) — the base fetched offset NaN, which the server read as 0, and «pinned» the first fifty messages`, !!newest.lastId && newest.lastId === newest.newestId && newest.maxTick >= 15 && newest.holes === 0, newest);
  // (the base landed the FIRST slab and the stream appended below it: TICK-0 … TICK-11, a hole, then the live ticks)
  check('…without rebuilding a window that already ended at the tail (no tail refetch: no gapReset)', !r11.some((e) => e.tag === 'gapReset' || e.tag === 'tailRefetch'), r11.map((e) => e.tag));
  m11 = await seq2();
  const f11 = await follow2(4); r11 = await ring2(m11);   // four cards: a whole group of the stream, its results landing as edits between them
  check(`…and it keeps following the stream (live edits never unpin): ${f11.cards} more cards, ${f11.frames} painted frames, the worst of them ${f11.worst} px short of the end`, f11.pin === true && f11.worst < NEAR && f11.cards >= 4 && !r11.some((e) => e.tag === 'unpin'), { gBtn, f11, ring: r11.slice(-12) });
  check(`CONTROL: the same view read where those cards and their results were drawn, before the frame, is ${f11.drawn} px short — what one look of the suite's own could meet`, f11.drawn >= NEAR, f11);

  // ── ⑪ THE INCIDENT NAMES THE INPUT (lane run-open-jump, B-a7a9 — inc-mvzai8oc-j70t: a 767 px move 0–1 ms after a stamp
  // no ring could name): the REAL capture of this page, read back from the hub's bundle — the −700 wheel-up above is a
  // wheel record with its delta and the list's position before and after, the ↓ press carries its pointerType, and the
  // window's fine scroll trace holds every scroll event after the header toggles and the ↓
  console.log('⑪ the incident capture carries the wheel record, the pointer type and the fine scroll trace');
  const incId = await evalJs(`app.autoCaptureIncident('chat-scroll', 'recorder check')`);
  let bundle = null; try { bundle = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'incidents', String(incId), 'bundle.json'), 'utf8')); } catch {}
  const acts = bundle?.client?.rings?.action || [];
  const wheels = bundle?.client?.rings?.wheel || []; // the wheel's OWN ring (r2) — never the action ring
  const wheel700 = wheels.find((a) => a.deltaY === -700);
  check(`the −700 wheel-up is ONE record in the WHEEL ring (none in the action ring) {deltaY −700, deltaMode 0, n 1}, its list position before > after (${wheel700?.stBefore} → ${wheel700?.stAfter}), over the chat (${wheel700?.el} — the recorder describes four levels up from the target)`,
    !!wheel700 && wheel700.deltaMode === 0 && wheel700.n === 1 && wheel700.stBefore > wheel700.stAfter && gateOf(/chat-(message-list|msg|compact|text)/.test(wheel700.el)) && !acts.some((a) => a.k === 'wheel'), wheels);
  const btnPtr = acts.filter((a) => a.k === 'ptr' && /chat-scroll-btn/.test(a.el)).pop();
  check(`…the ↓ press is a ptr record with its pointerType (${btnPtr?.pointerType})`, btnPtr?.pointerType === 'mouse', btnPtr);
  const fine = Object.values(bundle?.client?.snapshot?.chatTraces || {}).find((x) => x.sid === sid2)?.fine || [];
  const arms = fine.filter((e) => e.arm).map((e) => e.arm);
  const afterBtn = fine.slice(fine.findIndex((e) => e.arm === 'scrollBtn') + 1).filter((e) => !e.arm);
  check(`…and the window's fine trace: arms ${JSON.stringify(arms)} (the header open + close, the ↓), every scroll event after the ↓ kept with its writer (${afterBtn.length}: ${[...new Set(afterBtn.map((e) => e.by))].join(', ')})`,
    gateOf(arms.includes('runOpen')) && gateOf(arms.includes('runClose')) && gateOf(arms.includes('scrollBtn')) && afterBtn.length > 0 && verdictOf(afterBtn.every((e) => Number.isFinite(e.st) && Number.isFinite(e.sh) && Number.isFinite(e.ch) && typeof e.by === 'string')), fine.slice(-12));

  console.log('⑪ the server: a new conversation is born with its history loaded');
  const ids2 = await evalJs(`${V2}._getSessionIds()`);
  const pageQ = new URLSearchParams({ backend: 'claude', backendSessionId: ids2.backendSessionId || '', cwd: CWD, offset: '0', limit: '3' });
  const pg = await (await fetch(`http://127.0.0.1:${PORT}/api/session-messages?${pageQ}`)).json();
  const gNow = await geo2();
  check(`a history page of the created chat is served by its LIVE normalizer (ids ${JSON.stringify((pg.messages || []).map((m) => String(m.id).split(':')[0]))}, total ${pg.total} vs the view's ${gNow.total}) — the base re-converted the transcript under other ids every page`,
    gateOf(Array.isArray(pg.messages)) && pg.messages.length === 3 && gateOf(pg.messages.every((m) => String(m.id).startsWith(sid2 + ':'))) && Math.abs(pg.total - gNow.total) <= 8, { ids: (pg.messages || []).map((m) => m.id), total: pg.total, view: gNow.total });
  const fRed = await follow2(4, true);
  check(`RED (the view's follow taken away while four cards come): the painted frames say so — ${fRed.worst} px short of the end`, fRed.cards >= 4 && fRed.worst >= NEAR, fRed);
  ws.send(JSON.stringify({ type: 'interrupt', sessionId: sid2 }));   // Stop (a typed message mid-turn is held by the wrapper since 2.369.354)
  const ended = await waitFor(`/LIVE-END/.test(${L2}.textContent)`, 15000); await sleep(800); const gEnd = await painted2();
  check('the turn ends (LIVE-END) and the view is still pinned at the bottom', gateOf(ended) && gEnd.pin === true && short(gEnd) < NEAR, gEnd);

  { // CONTROL (ci358-reds): the base's shrink put back on the cards ⇒ the census finds collapsed cards; taken off ⇒ none
    await evalJs(`(() => { const st = document.createElement('style'); st.id = 'cs-shrink-ctl'; st.textContent = '.chat-msg { flex-shrink: 1 !important; }'; document.head.appendChild(st); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))); })()`);
    const cRed = await collapsed();
    await evalJs(`(() => { document.getElementById('cs-shrink-ctl')?.remove(); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))); })()`);
    const cBack = await collapsed();
    check(`CONTROL: \`flex-shrink: 1\` put back on .chat-msg ⇒ the census finds collapsed cards (${cRed.length}); taken off ⇒ none (${cBack.length})`, cRed.length > 0 && cBack.length === 0, { cRed: cRed.slice(0, 4), cBack });
  }
  check('no page exception in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('✗ the suite threw: ' + (e && e.stack || e));
}
console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}${skipped ? ` · ${skipped} skipped` : ''}`);
process.exit(failed ? 1 : 0);
