#!/usr/bin/env node
// test-inbox-reply-ui — the For-you inbox's REPLY on a real page (docs/design-user-inbox-reply.md
// chunks 2–3): keyed rows, the reply box, option chips, the running dot, the phone sheet, the title-bar mini inbox.
//
// A THROWAWAY server in a git worktree (own data/, a scratch HOME) + headless
// chrome over raw CDP (test-mobile-gaps' skeleton). A stub `claude` runs behind
// the REAL chat-wrapper through the REAL create path: it answers the boot
// probes, announces an init frame, appends every stdin line to a file, dumps
// its env (the session's own vsst_ token, used to file items through the REAL
// agent route) and answers each user turn after 2.5 s (assistant + result), so
// the payload's `turn` column really flips running → idle.
//   ① hostile item strings (title / option label / detail) render as TEXT — no
//      handler runs, textContent equals the raw string
//   ② the live session's dot is `idle`, its reply button enabled; typing + Enter
//      ⇒ the stub's stdin gets `[For you reply #<id>] … <reply>`, a toast says
//      so, the row resolves IN PLACE with "You replied", the chat shows the
//      reply card with its quote folded
//   ③ a stopped session's item (lane inbox-reply-dead-session): NOTHING is disabled — the reply button, the
//      chips and the box stay pressable / typeable; the box's note says the conversation ended and the send
//      reopens it, the send reads "Reopen and send"
//   ④ a reply box being typed into survives a broadcast (another item filed by
//      the agent): the SAME textarea, its text, its focus; the new row appended
//      at its group's end
//   ⑤ an option chip sends its label as the whole reply, the row resolves
//   ⑤g (lane controls-that-lie, naive study round 4 R1) an ask filed with --grant browser:<profile> draws «Let this conversation
//      use …»: a REAL click adds THIS conversation to the profile's «Who can use it» (the owner's GET …/use + PATCH) and THEN the
//      stub's stdin gets the quoted «Granted — … vibespace-browser use <id>»; a plain option reads «Reply: Granted access», posts
//      exactly that label and grants nothing (the 2.369.344 lie, now a reply that says so)
//   ⑧ the dot flips to `running` after a chat-input and back to `idle` after
//      the result — through the active-sessions broadcast, no row rebuilt
//   ⑦ NEGATIVE CONTROL: the same hostile title through a raw innerHTML copy
//      DOES set window.__xss (so ① can go red)
//   ⑥ 390×844 phone: the nav inbox opens the sheet with the same reply box,
//      every reply control ≥ 36 px, Esc folds the box then closes the sheet
// chunk 3 — THE TITLE-BAR MINI INBOX:
//   ⑨ each window's .win-inbox-badge = its session's open ACTION items (worst
//      urgency; a view-only window of the stopped fixture its own; a session
//      with only notices none)
//   ⑩ a real click opens .ut-mini-popover[data-popover] with exactly that
//      session's rows; replying there ⇒ the stub's stdin, the row resolves in
//      place, the badge counts down and is gone at 0
//   ⑪ Escape closes the popover first, the panel on the next press
//   ⑪b the same with a MODAL above the panel (a createModalShell dialog — the ⤢ viewer until
//      design §9 retired it for the For-you window; the Update VibeSpace confirm now — lane dialog-yield made the layout history a form window): one real
//      Escape closes the modal only, the next the panel
//   ⑫ in a tab chain the badge rides the tab; un-tabbed it is back on the bar
//   ⑬ a hostile session name stays text (popover head, title bar, aria-label)
//   ⑭ NEGATIVE CONTROL: a patched miniInboxEntries without its key filter
//      lists another session's row
// chunk 4 — THE USAGE SET:
//   ⑮ a seeded 30-ask group renders 5 rows + "25 more…"; the expander opens all
//      30 without moving the first 5 rows; "Mark all seen" ⇒ ONE POST, every row
//      struck IN PLACE (same nodes), the taskbar count drops by 30, the window's
//      title-bar badge is gone, and a second client sees exactly ONE
//      user-todos-updated broadcast
//   ⑯ the board chip: the agent's `needs-input` (vibespace-status's route, its
//      own token) paints "needs input" beside the group name without touching a
//      row — a reply box being typed into keeps its node, text and focus; a
//      clear removes the chip
// B-328d — NOTICES BY ORIGIN + THE TAB COUNTS:
//   ⑰ the Notices area = a chip strip (all + one chip per origin with its open
//      count) over one group per ORIGIN in the set's order (a legacy item with
//      no origin under its read-time rung, a forged origin as text under
//      Agents); a real click on a chip HIDES the other groups — every ask row,
//      every chip and the half-typed reply box keep their node (and the text);
//      a notice filed while filtered lands hidden in its group, its chip and
//      the Inbox tab's grey count tick in place
//   ⑱ the tab counts: Inbox = the open asks (the taskbar badge's sentence) +
//      the grey notices; Notifications = toasts since the last look — a real
//      toast ticks it in place, showing the page clears it (the tabs node never
//      rebuilt), a switch back keeps the typed reply as a draft; the filter is
//      per device (survives a close/open)
//   ⑱c (r2) the HELD filter: Accounts and sign-ins chosen, its only notice dismissed
//      elsewhere, the popup reopened ⇒ All shown AND stored; the notice
//      reopened elsewhere (it ARRIVES by broadcast) ⇒ every group stays shown,
//      All still active (r1 re-applied the stored login: every other group hid)
//   ⑲ NEGATIVE CONTROL: a patched noticeGroups that ignores the filter shows
//      every group (so ⑰ can go red)
// lane foryou-folds (design q-044) — THE TRAY IS THE ATTENTION LIST: flat rows in five bands + 搁置 (each row names its
// conversation, its running dot in front), the first 6 rows on the first screen, the rest folded BY BAND, the badges
// counting bands 1–4, a toast only for bands 1–2, the notices a grey count that opens in one click:
//   ④ an arrival while open joins its band's fold (the head counts it; a shown row never moves)
//   ⑨/⑩b a title-bar badge counts that conversation's rows in bands 1–4 (a band-4 decision; band-5 asks only grow the list)
//   ⑮ THE BAND FOLD: band 5's fold opens IN PLACE; 「全部标为已看」 on ONE band strikes every row in place; the taskbar's
//      bands 1–4 do not move; B-7a51: three real toasts raised over the open panel stand clear of it (read on the PLACED stack),
//      and a RED control proves the plant — the panel unseen by the step, the same toasts stand on it
//   ⑯ the board chip left the tray (a blocked board PLACES a row now); a status broadcast rebuilds no row
//   ⑱ only a band 1–2 arrival toasts; a band-5 ask files silently
//   ⑳ THE FIRST SCREEN, MEASURED: the 480 px popup at 1280×800 shows ≤ 6 rows + every band's fold head WITHOUT scrolling
//      (production-shaped words: text 150 / 330 characters, a detail, option chips); ⑥ the same list in the 375×812 sheet
// lane inbox-reply-dead-session (userW inc-mvfuzlom-nwav 2026-10-19: 「在 inbox 里面回复 session 的时候, 如果那个 session 已经挂了,
// 就回不了了.」 — ten presses on a disabled box):
//   ㉑ last, on the desktop: the stopped fixture's item in zh / ja / en (a real reload each) — the box typeable, its
//      note above it in the device's words, its send 「重新打开并发送」; then a REAL click + typing + Enter: the
//      conversation RESUMES through the real create path (the stub echoes --resume's id and logs that run's stdin
//      apart), the reply is its FIRST user input, the conversation is live under ONE session, its window opens on
//      the page showing the reply, the toast says so, the item is resolved by the reply
// 主开发 r10866 / r10869 (lane card-door-in-chat) — A PRESS SAYS WHAT IT SAW:
//   ㉒ after ㉑: a page that did not repaint presses on the copy its row DREW — ✓, its Undo, ✕, ↺, a typed reply, a chip (the
//      page holding the refiled item but not its paint), the setting press, «Mark all seen», «Mark all read», the browser grant:
//      each REFUSED on an item refiled since (nothing changed, sent, applied or granted), the row / head says ONE line, its control
//      lands; RED A (today's model, no digest) and RED B (today's panel: the chip's label off the list) land on the refiled items
//      r10911: a press whose answer is held says it works (aria-busy, «Working…»), a second press of it sends nothing, another row's
//      ✓ lands meanwhile, the answer ends it; RED B (today's panel) says nothing and posts twice
//      r11006: ONE REPLY (the tray, the For-you window: Enter twice, the button twice, Enter then the button — ONE request, ONE
//      frame); R4 the window's «Mark all read» says its line; R1 the window's sight-read is no press (no line, read again on the
//      copy as redrawn); RED B / RED D (today's panel / window) send two, and the sight-read draws the false line
//      r11067 T4: the sight-read answered by a failure that is not «changed» draws no toast and no line, and is read again on the copy
//      as redrawn; RED A (today's model) toasts it
// Requires google-chrome (SKIP without). Run: node scripts/test-inbox-reply-ui.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, takeCspReports, realClicker, CHROME_STORE, relayBroadcastJs, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { buildPatchedBundle } from './pairing-ui-harness.mjs';   // ㉒: today's road, a patched client bundle served to this page
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice of lane card-door-in-chat (主开发 r11101 / r11103 / r11112): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice of lane card-door-in-chat (主开发 r11101 / r11103 / r11112): the starts' own temp folder
// B-1279 slice of lane card-door-in-chat (主开发 r11101 / r11103 / r11112): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-inbox-reply-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const AM = require('../src/attention-model.js'); // lane foryou-folds: the bands the badges count

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('inbox-reply-ui-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub');
fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'proj');
const STOPPED_SID = 'f01d0000-0000-4000-8000-0000000ab2e1'; // a view-only fixture conversation (not running)
const LIVE_SID = 'f01d0000-0000-4000-8000-0000000ab2fe';
const FLOOD_SID = 'f01d0000-0000-4000-8000-0000000ab30f'; // a second stopped fixture whose agent flooded the inbox (chunk 4)
const FLOOD_N = 30;
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── fixtures: a stopped conversation + its HOSTILE item, seeded in the store's own shape ──
fs.mkdirSync(CWD, { recursive: true });
{
  const lines = [];
  let ts0 = Date.now() - 3600e3; let n = 0;
  const ts = () => new Date((ts0 += 5e3)).toISOString();
  const proj = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  for (const SID of [STOPPED_SID, FLOOD_SID]) {
    lines.length = 0;
    for (let k = 0; k < 3; k++) {
      lines.push(JSON.stringify({ type: 'user', message: { role: 'user', content: `question ${k}` }, uuid: `u-${n++}`, timestamp: ts(), cwd: CWD, sessionId: SID }));
      lines.push(JSON.stringify({ type: 'assistant', message: { id: `msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `answer ${k}` }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: `a-${n++}`, timestamp: ts(), cwd: CWD, sessionId: SID }));
    }
    fs.writeFileSync(path.join(proj, `${SID}.jsonl`), lines.join('\n') + '\n');
  }
}
const HOSTILE_ID = 'ut-00000000a1';
const HOSTILE_TITLE = '<img src=x onerror=window.__xss=1>';
const HOSTILE_OPT = '"><svg onload=window.__xss=2>';
const HOSTILE_DETAIL = '</div><img src=y onerror=window.__xss=3><script>window.__xss=4</script>';
// B-328d: notices from four producers, in the store's own shape — two declared
// spend notices + one LEGACY spend notice (no origin: the read-time rung puts it
// under Spending by its frozen sessionName), a login notice, a channels notice,
// and a FORGED origin (a hostile string no add() would accept) that must read
// as an agent's notice and paint as text
const NOTICE_SEEDS = [
  ['ut-5bed000001', 'accounts', { origin: 'spend', sessionName: 'Spending', text: 'Account A has used 10 of its 12 unattended turns this hour (83%).' }],
  ['ut-5bed000002', 'accounts', { origin: 'spend', sessionName: 'Spending', text: 'Account B has used 48 of its 60 unattended turns today (80%).' }],
  ['ut-5bed000003', 'accounts', { sessionName: 'Spending', text: 'VibeSpace refused the Stop bookkeeping mini-turn in "legacy"' }],
  ['ut-10910000a1', 'accounts', { origin: 'login', sessionName: 'Manage Agents', text: 'Account C: login session ends in 20 h' }],
  ['ut-c4a0000001', 'channels', { origin: 'channels', sessionName: 'Channels', text: 'Channel fixture: backfill finished' }],
  ['ut-f0e6000001', 'claude:f01d0000-0000-4000-8000-0000000ab3a0', { origin: '"><img src=z onerror=window.__xss=7>', sessionName: 'forged fixture', text: 'A notice with a forged origin' }],
];

// ── throwaway server in a worktree (overlays the built public/ + the working src/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// the FLOOD (chunk 4): 30 low-urgency asks from one agent, seeded in the store's
// own shape (the agent route caps a session at 20 open — the file the store
// loads does not), newest first: flood-00 is the newest
const FLOOD_IDS = Array.from({ length: FLOOD_N }, (_, k) => 'ut-f100d' + String(k).padStart(5, '0'));
fs.writeFileSync(path.join(wt, 'data', 'user-todos.json'), JSON.stringify({ items: [{
  id: HOSTILE_ID, sessionKey: 'claude:' + STOPPED_SID, text: HOSTILE_TITLE, detail: HOSTILE_DETAIL, urgency: 'high', kind: 'action',
  options: [HOSTILE_OPT, 'fine'], reply: null, cwd: CWD, // the asker's folder (filed with the ask) — ㉑'s reopen locates the transcript there
  status: 'open', by: 'agent', sessionName: 'stopped fixture', jobId: null, createdAt: Date.now() - 60e3, resolvedAt: null, resolvedBy: null,
}, ...FLOOD_IDS.map((id, k) => ({
  id, sessionKey: 'claude:' + FLOOD_SID, text: `flood ask ${String(k).padStart(2, '0')}`, detail: null, urgency: 'low', kind: 'action',
  options: null, reply: null, status: 'open', by: 'agent', sessionName: 'flood fixture', jobId: null,
  createdAt: Date.now() - 120e3 - k * 1000, resolvedAt: null, resolvedBy: null,
})), ...NOTICE_SEEDS.map(([id, sessionKey, x], k) => ({
  id, sessionKey, detail: null, urgency: 'normal', kind: 'notice', options: null, reply: null,
  status: 'open', by: 'agent', jobId: null, createdAt: Date.now() - 90e3 - k * 1000, resolvedAt: null, resolvedBy: null, ...x,
}))] }, null, 2));

// The stub CLI (node, absolute shebang — agentEnv() strips unknown env, so its
// paths are baked into its text).
const stubPath = path.join(stubDir, 'claude');
const STDIN_LOG = path.join(stubDir, 'stdin.ndjson');
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
fs.writeFileSync(${JSON.stringify(stubDir)} + '/env-' + process.pid + '.json', JSON.stringify(process.env));
// a RESUMED run (lane inbox-reply-dead-session ㉑) is that conversation: it echoes --resume's id and logs its stdin apart
const RESUME = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : null;
const SID = RESUME || ${JSON.stringify(LIVE_SID)};
const STDIN_TO = RESUME ? ${JSON.stringify(stubDir)} + '/stdin-' + RESUME + '.ndjson' : ${JSON.stringify(STDIN_LOG)};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5', cwd: ${JSON.stringify(CWD)}, tools: [], permissionMode: 'default', claude_code_version: '2.1.274' });
let n = 0, buf = '';
process.stdin.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    fs.appendFileSync(STDIN_TO, line + '\\n');
    let m = null; try { m = JSON.parse(line); } catch {}
    if (!m || m.type !== 'user') continue;
    const k = ++n;
    setTimeout(() => {
      out({ type: 'assistant', message: { id: 'msg_stub_' + k, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'ack ' + k }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }, session_id: SID, uuid: 'stub-a-' + k });
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 2500, num_turns: 1, result: 'ack ' + k, session_id: SID, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 } });
    }, 2500);
  }
});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  // the hub and every process it caused (the dtach session, the wrapper, the stub, the device daemon) end with hub-boot.mjs's root
};
process.on('exit', cleanup);
await hub.ready();

// ── raw CDP ─────────────────────────────────────────────────────────────────
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {}
  if (!target) await sleep(250);
}
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result));
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evalJs(expr)) return true; await sleep(150); } return evalJs(expr); };
const waitApp = () => evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
const pressEnter = async () => {
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await cdp('Input.dispatchKeyEvent', { type: 'char', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
};
const stdinFrames = () => {
  if (!fs.existsSync(STDIN_LOG)) return [];
  return fs.readFileSync(STDIN_LOG, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((m) => m && m.type === 'user')
    .map((m) => { const c = m.message && m.message.content; return typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => b.text || '').join('') : ''; });
};
const waitFrames = async (n, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (stdinFrames().length >= n) return true; await sleep(100); } return stdinFrames().length >= n; };
const stubToken = () => {
  for (const f of fs.readdirSync(stubDir).filter((x) => x.startsWith('env-'))) {
    try { const e = JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')); if (e.VIBESPACE_SESSION_TOKEN) return e.VIBESPACE_SESSION_TOKEN; } catch {}
  }
  return null;
};
const fileItem = async (token, add) => {
  const r = await fetch(`http://127.0.0.1:${PORT}/api/agent/user-todo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ add }) });
  return r.json();
};
const REPLY_WHY_ENDED = 'This conversation has ended — sending reopens it with this reply as its first message';
// VS_SHOT_DIR=<dir> saves the B-328d screenshots (the desktop popup, the phone sheet) for a visual check
const shot = async (name, sel) => {
  const dir = process.env.VS_SHOT_DIR;
  if (!dir) return;
  try {
    const r = sel ? await evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const q = e.getBoundingClientRect(); return { x: Math.max(0, q.left - 4), y: Math.max(0, q.top - 4), width: q.width + 8, height: q.height + 8, scale: 1 }; })()`) : null;
    const img = await cdp('Page.captureScreenshot', { format: 'png', ...(r ? { clip: r } : {}), captureBeyondViewport: false });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(img.data, 'base64'));
    console.log(`    (screenshot ${name}.png)`);
  } catch (e) { console.log(`    (screenshot ${name} failed: ${e.message})`); }
};
const rowSel = (id) => `#user-todos-popup .ut-item[data-id=${JSON.stringify(id)}]`;
// lane foryou-folds: the notices are a grey count until one click on their head opens them (per open)
const openNotices = async () => { if (await evalJs(`!!document.querySelector('#user-todos-popup .ut-notices.ut-notices-open')`)) return true; await evalJs(`document.querySelector('#user-todos-popup .ut-notices > .ut-notice-head')?.click(); true`); return waitFor(`!!document.querySelector('#user-todos-popup .ut-notices.ut-notices-open')`, 3000); };
// A REAL click (CDP mouse events) on the element `sel` names (B-328d legs): the
// element is scrolled to the middle of its scroller and the point is PROVEN to
// hit it (elementFromPoint) — the legs file items, every arrival is a toast, and
// the toast stack sits over the popup's lower edge, where a click is an outside
// click that closes the popup. A covered point clears the stack once and retries.
// B-4f03 (lane bl-tests-e): the ONE real-click door, scratch.mjs realClicker — measure, wait until it holds still, the point
// proven at press time (a target that moved is re-aimed once), the landing checked; false = no press or a missed one (`.lastMiss` says why).
// The stack clears and the door tries again only when it made NO press (`.landed` stays null until it presses).
const RC = realClicker({ evalJs, cdp });
const realClick = async (sel) => {
  for (let k = 0; k < 2; k++) {
    if (await RC(sel)) return true;
    if (k || RC.landed || !RC.lastMiss) return false;
    await evalJs(`document.querySelectorAll('#global-toasts > .global-toast').forEach((el) => el.remove()); true`);
  }
  return false;
};

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(800);

  // a LIVE chat session through the real create path
  console.log('setup: a live stub session + items filed through the REAL agent route');
  const liveWs = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => liveWs.on('open', r));
  const frames = [];
  liveWs.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  liveWs.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'live1' }));
  let sid = null;
  for (let i = 0; i < 80 && !sid; i++) { const f = frames.find((m) => m?.type === 'created'); if (f) sid = f.sessionId; else await sleep(250); }
  check('a live claude chat session is created through the real spawn path (stub CLI behind the real wrapper)', !!sid, frames.slice(-3).map((f) => JSON.stringify(f).slice(0, 200)).join('\n'));
  let token = null;
  for (let i = 0; i < 80 && !token; i++) { token = stubToken(); if (!token) await sleep(250); }
  check('the stub received its session token in its env (vsst_)', !!token && verdictOf(token.startsWith('vsst_')), token);
  const plan = await fileItem(token, { text: 'Tell me the plan', urgency: 'high' });
  const third = await fileItem(token, { text: 'Third ask — keep typing here', urgency: 'normal' });
  const choose = await fileItem(token, { text: 'Which way?', urgency: 'normal', options: ['Run now', 'Wait for backup'] });
  const pick = await fileItem(token, { text: 'Pick a region for the bucket', urgency: 'normal', options: ['eu-west', 'us-east'] }); // lane foryou-folds: a band-4 decision the title-bar legs count
  check('four items filed by the agent route (two with option chips)', gateOf(plan?.success) && gateOf(third?.success) && gateOf(choose?.success) && gateOf(pick?.success) && verdictOf(Array.isArray(choose.item?.options)), { plan, third, choose, pick });
  const liveKey = plan.item.sessionKey;
  await evalJs(`app.attachSession(${JSON.stringify(sid)}, 'live stub', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
  check('the live chat window attaches (composer present)', verdictOf(await waitFor(`!!document.querySelector('.chat-view .chat-input')`, 20000)));
  await sleep(500);

  // ── ① XSS ──
  console.log('① hostile strings render as text');
  await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
  check('the popup opens with the seeded hostile row', verdictOf(await waitFor(`!!document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID))})`)));
  await evalJs(`(() => { const d = document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID) + ' .ut-detail-exp')}); if (d) d.open = true; return true; })()`);
  await sleep(400);
  const x1 = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID))}); return { xss: window.__xss, text: r.querySelector('.ut-text').textContent, chips: [...r.querySelectorAll('.ut-opt')].map((c) => c.getAttribute('aria-label') || c.textContent), detail: r.querySelector('.ut-detail')?.textContent, imgs: r.querySelectorAll('img, svg:not(.ut-act svg), script').length }; })()`);
  check('window.__xss is undefined after the hostile row painted (title, option label and detail)', x1.xss === undefined, x1);
  check('the row text is the RAW title, the chips the RAW labels (as replies: «Reply: <label>», lane controls-that-lie), the detail the RAW detail', x1.text === HOSTILE_TITLE && x1.chips[0] === 'Reply: ' + HOSTILE_OPT && x1.chips[1] === 'Reply: fine' && x1.detail === HOSTILE_DETAIL, x1);

  // ── ③ stopped ⇒ NOTHING disabled: the fact is said, the send reopens (lane inbox-reply-dead-session) ──
  console.log('③ a stopped session: no control disabled — the box says the conversation ended and its send reopens it');
  const x3 = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID))}); const b = r.querySelector('.ut-reply-btn'); const dot = document.querySelector('#user-todos-popup .ut-live-dot[data-key=' + JSON.stringify(${JSON.stringify('claude:' + STOPPED_SID)}) + ']'); return { has: !!b, disabled: b?.disabled, title: b?.title, anyChipDisabled: [...r.querySelectorAll('.ut-opt')].some((c) => c.disabled), chipTitles: [...r.querySelectorAll('.ut-opt')].map((c) => c.title), dot: dot?.dataset.state, dotTitle: dot?.title }; })()`);
  check(`the reply button is ENABLED, its title the fact: "${x3.title}"`, gateOf(x3.has) && x3.disabled === false && x3.title === REPLY_WHY_ENDED, x3);
  check('its option chips stay pressable, each titled "Reopen and send …"; the group dot says not running', !x3.anyChipDisabled && x3.chipTitles.length === 2 && gateOf(x3.chipTitles.every((tt) => tt.startsWith('Reopen and send'))) && x3.dot === 'off' && x3.dotTitle === 'not running', x3);
  await evalJs(`document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID) + ' .ut-reply-btn')}).click(); true`);
  check('the reply button opens its box, the textarea focused (typeable)', verdictOf(await waitFor(`document.activeElement === document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID) + ' .ut-reply textarea')})`, 3000)));
  const x3b = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID))}); const n = r.querySelector('.ut-reply-why'); const s = r.querySelector('.ut-reply-send'); return { note: n && n.textContent, shown: !!n && n.getClientRects().length > 0, label: s && (s.querySelector('.ut-reply-send-label') || {}).textContent, aria: s && s.getAttribute('aria-label'), sendDisabled: s && s.disabled }; })()`);
  check('…its note says 「the conversation ended — sending reopens it」 and its send reads "Reopen and send" (pressable)', x3b.note === REPLY_WHY_ENDED && gateOf(x3b.shown) && x3b.label === 'Reopen and send' && x3b.aria === 'Reopen and send' && x3b.sendDisabled === false, x3b);
  await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID))}); r.querySelector('.ut-reply textarea').value = ''; r.querySelector('.ut-reply-btn').click(); return true; })()`);
  check('(the empty box folds again — nothing sent here; ㉑ sends for real)', verdictOf(await waitFor(`!document.querySelector(${JSON.stringify(rowSel(HOSTILE_ID) + ' .ut-reply')})`, 2000)));

  // ── ② reply to a live item ──
  console.log('② reply from the box: the typing path, quoted, resolved in place');
  // 主开发 r208 (place-20, the suite's own fault): an item's surface is found by the key the item holds NOW — an item filed before the
  // CLI reported its id is keyed webui:<sid> and the product re-keys it a moment later (claude:<id>), redrawing its row's dot under
  // the NEW key; a key frozen at filing then matches nothing (the leg printed null). Each look reads the item's key FROM THE STORE at
  // that moment and the dot must EXIST under it (never «under any of the known keys»); every fact judged is printed; bounds unchanged
  const keyNow = async (id) => { try { const s = (await (await fetch(`http://127.0.0.1:${PORT}/api/user-todos`)).json()).todos || {}; const it = [...(s.open || []), ...(s.resolved || [])].find((x) => x && x.id === id); return it ? it.sessionKey : null; } catch { return null; } };
  const dotOf = async (id) => { const key = await keyNow(id); const dot = key ? await evalJs(`(() => { const d = document.querySelector(${JSON.stringify('#user-todos-popup .ut-live-dot[data-key=')} + JSON.stringify(${JSON.stringify(key)}) + ']'); return d ? { state: d.dataset.state, title: d.title } : null; })()`) : null; return { id, key, dot }; };
  const dotIs = async (id, state, ms) => { const t0 = Date.now(); let last = await dotOf(id); while (!(last.dot && last.dot.state === state) && Date.now() - t0 < ms) { await sleep(150); last = await dotOf(id); } return { ok: !!(last.dot && last.dot.state === state), ms: Date.now() - t0, ...last }; };
  const d1 = await dotIs(plan.item.id, 'idle', 8000);
  check('the live session\'s group dot is idle (hollow green), titled "running, idle" — under the plan row\'s key NOW', verdictOf(d1.ok), d1);   console.log(`    · the dot judged: ${JSON.stringify(d1)}`);
  const planSel = rowSel(plan.item.id);
  check('its reply button is ENABLED', verdictOf(await evalJs(`(() => { const b = document.querySelector(${JSON.stringify(planSel + ' .ut-reply-btn')}); return !!b && !b.disabled && b.getAttribute('aria-label') === 'Reply'; })()`)));   // its NAME (lane ui-controls-and-bugs pick 6: a title that only repeated the drawn word is the aria-label now)
  await evalJs(`document.querySelector(${JSON.stringify(planSel + ' .ut-reply-btn')}).click(); true`);
  check('the reply button opens a box under the row with the textarea focused', verdictOf(await waitFor(`document.activeElement === document.querySelector(${JSON.stringify(planSel + ' .ut-reply textarea')})`, 3000)));
  const before = stdinFrames().length;
  await cdp('Input.insertText', { text: 'B — wait' });
  await pressEnter();
  const got = await waitFrames(before + 1, 5000);
  const frame = stdinFrames()[before] || '';
  check(`within 5 s the stub's stdin holds ONE user frame opening with [For you reply #${plan.item.id}] and ending with the reply`, gateOf(got) && gateOf(frame.startsWith(`[For you reply #${plan.item.id}]`)) && verdictOf(frame.endsWith('B — wait')), frame.slice(0, 300));
  check('…the quote carries the item\'s own text', verdictOf(frame.includes('> Tell me the plan')), frame.slice(0, 300));
  check('a toast says "Reply sent"', verdictOf(await waitFor(`[...document.querySelectorAll('.global-toast')].some((e) => e.textContent.includes('Reply sent'))`, 4000)));
  check('the row resolves IN PLACE (ut-item-inplace) with "You replied" in its meta, the box gone', verdictOf(await waitFor(`(() => { const r = document.querySelector(${JSON.stringify(planSel)}); return !!r && r.classList.contains('ut-item-inplace') && r.querySelector('.ut-meta').textContent.includes('You replied: B — wait') && r.querySelector('.ut-meta').textContent.includes('by your reply') && !r.querySelector('.ut-reply'); })()`, 5000)),
    await evalJs(`document.querySelector(${JSON.stringify(planSel)})?.outerHTML.slice(0, 600)`));
  check('the chat window shows the reply card: head naming the item, quote in a COLLAPSED <details>, the reply as body', verdictOf(await waitFor(`(() => { const c = [...document.querySelectorAll('.chat-msg-inbox-reply')].pop(); if (!c) return false; const d = c.querySelector('details.chat-inbox-quote'); return !!d && !d.open && c.textContent.includes(${JSON.stringify('#' + plan.item.id)}) && c.querySelector('.chat-text')?.textContent.trim() === 'B — wait'; })()`, 6000)),
    await evalJs(`[...document.querySelectorAll('.chat-msg-inbox-reply')].map((c) => c.outerHTML.slice(0, 300))`));

  // ── ⑧ the dot follows the turn through the broadcast ──
  console.log('⑧ the running dot: running after a chat-input, idle after the result, rows untouched');
  const d2 = await dotIs(third.item.id, 'idle', 8000);   // the plan row is resolved now (a resolved row draws no dot): an open row of the same session carries it
  check('(the stub answered the reply turn: the dot is idle again — under the open row\'s key NOW)', verdictOf(d2.ok), d2);   console.log(`    · the dot judged: ${JSON.stringify(d2)}`);
  await evalJs(`window.__rowsBefore = [...document.querySelectorAll('#user-todos-popup .ut-item')]; true`);
  await evalJs(`app.ws.send({ type: 'chat-input', sessionId: ${JSON.stringify(sid)}, text: 'hello there', msgId: 'dot-1' }); true`);
  const t0 = Date.now();
  const r8 = await dotIs(third.item.id, 'running', 2000);   // the 2 s bound stays
  check(`the dot flips to "running" within 2 s (${Date.now() - t0} ms) titled "running (mid-turn)"`, gateOf(r8.ok) && r8.dot.title === 'running (mid-turn)', r8);   console.log(`    · the dot judged: ${JSON.stringify(r8)}`);
  const d8 = await dotIs(third.item.id, 'idle', 8000);
  check('…and back to "idle" after the stub\'s result', verdictOf(d8.ok), d8);   console.log(`    · the dot judged: ${JSON.stringify(d8)}`);
  check('…with every row the SAME node (a live-fact broadcast patches, never re-renders)', verdictOf(await evalJs(`(() => { const now = [...document.querySelectorAll('#user-todos-popup .ut-item')]; return now.length === window.__rowsBefore.length && now.every((r, i) => r === window.__rowsBefore[i]); })()`)));

  // ── ④ a box being typed into survives a broadcast ──
  console.log('④ the reply box survives a broadcast');
  const thirdSel = rowSel(third.item.id);
  await evalJs(`document.querySelector(${JSON.stringify(thirdSel + ' .ut-reply-btn')}).click(); true`);
  await waitFor(`document.activeElement === document.querySelector(${JSON.stringify(thirdSel + ' .ut-reply textarea')})`, 3000);
  await cdp('Input.insertText', { text: 'half-typed draft' });
  await evalJs(`window.__ta = document.querySelector(${JSON.stringify(thirdSel + ' .ut-reply textarea')}); true`);
  const fold5 = `document.querySelector('#user-todos-popup .ut-band[data-band="5"] .ut-fold')`;
  const n4 = await evalJs(`(() => { const f = ${fold5}; window.__fold4 = f; window.__rows4 = [...document.querySelectorAll('#user-todos-popup .ut-item')]; return f ? Number((f.textContent.match(/\\d+/) || [0])[0]) : -1; })()`);
  check(`(band 5 is folded: its head holds ${n4} rows back)`, n4 > 0, n4);
  const fourth = await fileItem(token, { text: 'A fourth ask arrives', urgency: 'low' });
  check('a fourth item is filed through the agent route meanwhile', verdictOf(fourth?.success), fourth);
  check(`the broadcast lands: band 5's fold counts it (${n4} → ${n4 + 1} more — the same node), the row joins the fold`, verdictOf(await waitFor(`(() => { const f = ${fold5}; return f === window.__fold4 && f.textContent === ${JSON.stringify(`${n4 + 1} more — expand`)}; })()`, 5000)), await evalJs(`${fold5}?.textContent`));
  const x4 = await evalJs(`(() => { const ta = document.querySelector(${JSON.stringify(thirdSel + ' .ut-reply textarea')}); const rows = [...document.querySelectorAll('#user-todos-popup .ut-item')]; return { same: ta === window.__ta, connected: window.__ta.isConnected, value: ta && ta.value, focused: document.activeElement === ta, drawn: !!document.querySelector(${JSON.stringify(rowSel(fourth.item.id))}), rows: rows.length === window.__rows4.length && rows.every((r, i) => r === window.__rows4[i]) }; })()`);
  check('the SAME textarea is still in the DOM, with its text and its focus', gateOf(x4.same) && gateOf(x4.connected) && x4.value === 'half-typed draft' && verdictOf(x4.focused), x4);
  check('the new row is not drawn (it waits in the fold) and every shown row is the same node — nothing moved', !x4.drawn && verdictOf(x4.rows), x4);

  // ── ⑤ an option chip ──
  console.log('⑤ an option chip replies with its label');
  const chooseSel = rowSel(choose.item.id);
  const before5 = stdinFrames().length;
  await evalJs(`[...document.querySelectorAll(${JSON.stringify(chooseSel + ' .ut-opt')})].find((c) => (c.getAttribute('aria-label') || c.textContent) === 'Reply: Wait for backup').click(); true`); // lane controls-that-lie: a chip reads as the reply it sends
  await waitFrames(before5 + 1, 5000);
  const f5 = stdinFrames()[before5] || '';
  const reply5 = f5.split('\n\n').pop();
  check('the next frame is a quoted reply to that item whose reply line IS the label', gateOf(f5.startsWith(`[For you reply #${choose.item.id}]`)) && reply5 === 'Wait for backup' && verdictOf(f5.includes('> options: Run now | Wait for backup')), f5.slice(0, 400));
  check('…and the row resolves in place', verdictOf(await waitFor(`document.querySelector(${JSON.stringify(chooseSel)})?.classList.contains('ut-item-inplace')`, 5000)));
  check('…while the half-typed box on the other row is still there', verdictOf(await evalJs(`window.__ta.isConnected && window.__ta.value === 'half-typed draft'`)));

  // ── ⑤g THE GRANT ASK (lane controls-that-lie, naive study round 4 R1 on 2.369.344: the tray's «Granted access» only
  // TYPED those words — no grant changed, the profile stayed invisible to the chat) ──
  console.log('⑤g an ask that names a grant: its button CHANGES «Who can use it», then the agent is answered; a plain option is a reply and says so');
  {
    const pageJson = (url, method, body) => evalJs(`fetch(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(body))} }).then((r) => r.json()).catch((e) => ({ error: String(e) }))`);
    const getUse = (pid) => evalJs(`fetch(${JSON.stringify('/api/browser/profiles/' + encodeURIComponent(pid) + '/use')}).then((r) => r.json())`);
    const task = await pageJson('/api/tasks', 'POST', { title: 'Vendor contracts' });
    const taskId = task && (task.task?.id || task.id);
    const mkProfile = (label) => pageJson('/api/browser/profiles', 'POST', { label, use: { mode: 'only', who: [{ kind: 'task', id: taskId }] } });
    const lark = await mkProfile('Lark (company login)'), gmail = await mkProfile('Gmail (company login)');
    const LARK = lark && lark.profile && lark.profile.id, GMAIL = gmail && gmail.profile && gmail.profile.id;
    check('setup: two profiles kept to a Task Group this conversation is NOT in (the R1 shape: invisible to the chat)', !!taskId && !!LARK && !!GMAIL, { task, lark, gmail });
    const mineIn = (u) => !!(u && u.use && u.use.mode === 'only' && (u.use.who || []).some((w) => w.kind === 'session' && w.sessionId === sid));
    check('…«Who can use it» of Lark does not list this conversation before the press', !mineIn(await getUse(LARK)), await getUse(LARK));
    const g = await fileItem(token, { text: "Share 'Lark (company login)' with me so I can message the vendor", urgency: 'normal', grant: 'browser:Lark (company login)', options: ['Send it myself'] });
    check('the agent route files it WITH the grant (action browser-grant on Lark\'s id)', gateOf(g.item) && gateOf(g.item.action) && g.item.action.type === 'browser-grant' && g.item.action.profileId === LARK, g);
    const gSel = rowSel(g.item.id);
    await waitFor(`!!document.querySelector(${JSON.stringify(gSel + ' .ut-action-grant')})`, 6000);
    const face = await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(gSel)}); return r ? { grant: r.querySelector('.ut-action-grant')?.textContent || null, chips: [...r.querySelectorAll('.ut-opt')].map((c) => c.getAttribute('aria-label') || c.textContent) } : null; })()`);
    check('the row: ONE button naming the grant («Let this conversation use Lark (company login)»), its option a «Reply: …»', gateOf(face) && face.grant === 'Let this conversation use Lark (company login)' && face.chips.length === 1 && face.chips[0] === 'Reply: Send it myself', face);
    const before5g = stdinFrames().length;
    await sleep(900);   // press-arm: a button is pressable once it sat still ARM_MS (700 ms)
    check('a REAL click lands on the grant button', verdictOf(await realClick(gSel + ' .ut-action-grant')));
    await waitFrames(before5g + 1, 8000);
    const f5g = stdinFrames()[before5g] || '';
    const useAfter = await getUse(LARK);
    check('«Who can use it» of Lark now lists THIS conversation (the press names the window that asked) — the Task Group row kept', gateOf(mineIn(useAfter)) && verdictOf((useAfter.use.who || []).some((w) => w.kind === 'task' && w.id === taskId)), useAfter.use);
    check('…and THEN the agent was answered: the quoted reply says «Granted» and the door it now has', gateOf(f5g.startsWith(`[For you reply #${g.item.id}]`)) && f5g.split('\n\n').pop() === `Granted — this conversation may now use the browser profile «Lark (company login)» (${LARK}). Attach it with \`vibespace-browser use ${LARK}\`.`, f5g.slice(-400));
    check('…the row resolves in place, and the toast names the grant (not just «Reply sent»)', gateOf(await waitFor(`document.querySelector(${JSON.stringify(gSel)})?.classList.contains('ut-item-inplace')`, 5000))
      && verdictOf(await waitFor(`[...document.querySelectorAll('#global-toasts .global-toast')].some((x) => x.textContent.includes('Lark (company login): this conversation may use it now — the agent was told'))`, 5000)));
    // the 2.369.344 shape — the agent's own words as an option: a REPLY (it says so), which grants nothing
    const p = await fileItem(token, { text: "Share 'Gmail (company login)' with me", urgency: 'normal', options: ['Granted access', 'Send it myself'] });
    const pSel = rowSel(p.item.id);
    await waitFor(`!!document.querySelector(${JSON.stringify(pSel + ' .ut-opt')})`, 6000);
    const chips = await evalJs(`[...document.querySelectorAll(${JSON.stringify(pSel + ' .ut-opt')})].map((c) => c.getAttribute('aria-label') || c.textContent)`);
    check('a plain option reads as a reply: «Reply: Granted access» (pre-fix: a bare «Granted access» button), and no grant button', JSON.stringify(chips) === JSON.stringify(['Reply: Granted access', 'Reply: Send it myself']) && !(await evalJs(`!!document.querySelector(${JSON.stringify(pSel + ' .ut-action-grant')})`)), chips);
    const beforeP = stdinFrames().length;
    await evalJs(`[...document.querySelectorAll(${JSON.stringify(pSel + ' .ut-opt')})].find((c) => (c.getAttribute('aria-label') || c.textContent) === 'Reply: Granted access').click(); true`);
    await waitFrames(beforeP + 1, 5000);
    const fP = stdinFrames()[beforeP] || '';
    check('…pressing it posts exactly its label as the reply (what it says it does) — and Gmail\'s «Who can use it» is unchanged (a reply grants nothing)', gateOf(fP.startsWith(`[For you reply #${p.item.id}]`)) && fP.split('\n\n').pop() === 'Granted access' && !mineIn(await getUse(GMAIL)), fP.slice(-200));
  }

  // ── ⑨–⑭ THE TITLE-BAR MINI INBOX (chunk 3) ──
  console.log('⑨ the title-bar badge counts THIS session\'s open asks');
  const storeNow = async () => (await (await fetch(`http://127.0.0.1:${PORT}/api/user-todos`)).json()).todos;
  // an item filed before the CLI reported its id is keyed webui:<id> and re-keyed on the next call — the window answers for both
  const LIVE_KEYS = [...new Set([liveKey, `webui:${sid}`, `claude:${LIVE_SID}`])];
  const openActionsOf = async (keys) => (await storeNow()).open.filter((i) => keys.includes(i.sessionKey) && i.kind !== 'notice');
  // lane foryou-folds: a title-bar badge counts that conversation's rows in bands 1–4 (src/attention-model.js badgeRows)
  const badgeItemsOf = async (keys) => { const all = await openActionsOf(keys); const t = Date.now(); const ids = new Set(AM.badgeRows(all.map((i) => AM.rowOf(i, t)), t).map((r) => r.id)); return all.filter((i) => ids.has(i.id)); };
  const WORST = (items) => ['urgent', 'high', 'normal', 'low'].find((u) => items.some((i) => (i.urgency || 'normal') === u)) || '';
  const liveWin = await evalJs(`[...app.sessions.entries()].find(([w, v]) => v.sessionId === ${JSON.stringify(sid)})?.[0] || null`);
  check('the live chat window is found by its view (app.sessions)', !!liveWin, liveWin);
  const badgeOf = (winId) => `(() => { const w = app.wm.windows.get(${JSON.stringify(winId)}); const b = w && w.titleBar.querySelector(':scope > .win-inbox-badge'); return b ? { n: b.textContent.trim(), urgency: b.dataset.urgency, label: b.getAttribute('aria-label'), title: b.title, iconHidden: b.querySelector('svg')?.getAttribute('aria-hidden'), tag: b.tagName, afterTitle: b.previousElementSibling === w.titleSpan || !!(w.titleSpan.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) } : null; })()`;
  const open9 = await badgeItemsOf(LIVE_KEYS);
  const all9 = await openActionsOf(LIVE_KEYS);
  // lane foryou-honest (the stress evaluation's P1-1): the NUMBER is every open action row of the conversation (its row's
  // «needs you · N» says the same), the COLOUR its loud rows (bands 1–4)
  await waitFor(`(${badgeOf(liveWin)})?.n === ${JSON.stringify(String(all9.length))}`, 6000);
  const b9 = await evalJs(badgeOf(liveWin));
  check(`the live window's title bar shows .win-inbox-badge = ${all9.length} (EVERY open action row — the honest count: its decision + its ${all9.length - open9.length} band-5 asks), data-urgency = the worst LOUD row (${WORST(open9)})`, open9.length === 1 && open9[0].id === pick.item.id && all9.length > open9.length && gateOf(b9) && b9.n === String(all9.length) && b9.urgency === WORST(open9), { b9, open9: open9.map((i) => [i.id, i.urgency]) });
  check('…a <button> after the title, labelled in plain words, its SVG icon aria-hidden', gateOf(b9) && b9.tag === 'BUTTON' && b9.label === `${all9.length} items from this agent` && b9.title === b9.label && b9.iconHidden === 'true' && verdictOf(b9.afterTitle), b9);
  const viewWin = await evalJs(`app.viewSession(${JSON.stringify(STOPPED_SID)}, ${JSON.stringify(CWD)}, 'stopped fixture', { backend: 'claude' })?.id || null`);
  check('the stopped fixture conversation opens as a view-only window', !!viewWin, viewWin);
  check('…whose title bar shows ITS OWN count (1, high — the hostile item)', verdictOf(await waitFor(`(() => { const b = (${badgeOf(viewWin)}); return !!b && b.n === '1' && b.urgency === 'high'; })()`, 6000)), await evalJs(badgeOf(viewWin)));
  await evalJs(`app.wm.focusWindow(${JSON.stringify(liveWin)}); true`);
  await sleep(200);

  console.log('⑩ the badge opens a popover of THIS session\'s rows');
  check('(the For-you panel is still open from ①)', verdictOf(await evalJs(`!document.getElementById('user-todos-popup').classList.contains('hidden')`)));
  const clickBadge = async (winId) => {
    const r = await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(winId)}); const b = w && w.titleBar.querySelector(':scope > .win-inbox-badge'); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    if (!r) return false;
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    return true;
  };
  const miniIds = `[...document.querySelectorAll('.ut-mini-popover[data-popover] .ut-item')].map((r) => r.dataset.id)`;
  // ⑩w LAYOUT (owner 2026-09-25 "排版有点问题", a screenshot): an item whose words carry a long
  // unbroken token (a path, an id) must WRAP inside the popover, never run out of its right
  // edge — `.ut-text` wraps anywhere and the popover clips horizontally. Filed BEFORE the
  // popover opens so the append-only-while-open legs below keep their rows.
  // no hyphens: a hyphen is a line-break opportunity even under overflow-wrap: normal — the owner's path had none for 60+ chars
  const longPath = '/tmp/fixturehome/workspace/averylongprojectname/docs/designdesktopappsseamlessandthensome/section/five/six/seven/eight.zh.md';
  const wide = await fileItem(token, { text: 'Decision needed (the design is at ' + longPath + longPath.replace('/tmp', '/again') + ' §5-§6)', urgency: 'normal' });
  check('⑩w a wide item is filed for the live session', !!(wide && wide.item && wide.item.id), wide);
  check('a real click on the badge', verdictOf(await clickBadge(liveWin)));
  check('…opens .ut-mini-popover[data-popover]', verdictOf(await waitFor(`!!document.querySelector('.ut-mini-popover[data-popover]')`, 3000)));
  const ids10 = await evalJs(miniIds);
  const want10 = (await storeNow()).open.filter((i) => LIVE_KEYS.includes(i.sessionKey)).map((i) => i.id);
  check(`…listing EXACTLY this session's open rows (${want10.length}), nothing from another session`, ids10.length === want10.length && gateOf(want10.every((id) => ids10.includes(id))) && !ids10.includes(HOSTILE_ID), { ids10, want10 });
  check('…headed "Inbox for this session" with the session\'s running dot', verdictOf(await evalJs(`(() => { const p = document.querySelector('.ut-mini-popover'); return !!p && p.querySelector('.ut-mini-title')?.textContent === 'Inbox for this session' && !!p.querySelector('.ut-live-dot[data-key=' + JSON.stringify(${JSON.stringify(`claude:${LIVE_SID}`)}) + ']'); })()`)));
  check('…and the badge\'s mousedown did NOT close the For-you panel or drag the window', verdictOf(await evalJs(`!document.getElementById('user-todos-popup').classList.contains('hidden')`)));
  const wideId = wide && wide.item ? wide.item.id : '';
  check('⑩w the wide item is listed in the popover', verdictOf(await waitFor(`!!document.querySelector(${JSON.stringify('.ut-mini-popover .ut-item[data-id="' + wideId + '"]')})`, 4000)), { wideId });
  const measure = `(() => { const p = document.querySelector('.ut-mini-popover'); const row = p && p.querySelector(${JSON.stringify('.ut-item[data-id="' + wideId + '"]')}); const t = row && row.querySelector('.ut-text'); const b = row && row.querySelector(':scope > .ut-body'); const a = row && row.querySelector('.ut-actions'); if (!p || !t || !b || !a) return null; const tr = t.getBoundingClientRect(), br = b.getBoundingClientRect(), ar = a.getBoundingClientRect(), rr = row.getBoundingClientRect(); return { popOver: p.scrollWidth - p.clientWidth, textOver: t.scrollWidth - t.clientWidth, lines: Math.round(tr.height / parseFloat(getComputedStyle(t).lineHeight)), textShare: tr.width / br.width, actionsTop: ar.top - rr.top, actionsRight: rr.right - ar.right, textBelowActions: tr.bottom - ar.bottom }; })()`;
  const m10 = await evalJs(measure);
  check('⑩w …its long path WRAPS: the text and the popover have no horizontal overflow, the row spans more than one line', !!m10 && m10.popOver <= 1 && m10.textOver <= 1 && m10.lines >= 2, m10);
  // the buttons FLOAT at the row's top-right and the words use the full width below them (owner 2026-09-25: a sibling
  // column reserved the right third of every tall row); the pre-2.369.175 flex column fails textShare (≈0.65) by construction
  check('⑩w …the words use the FULL row width (textShare ≥ 0.95), the buttons sit at the top-right and the text runs on below them', !!m10 && m10.textShare >= 0.95 && m10.actionsTop < 12 && m10.actionsRight < 12 && m10.textBelowActions > 0, m10);
  // the control is LIVE: the old `overflow-wrap: normal` put back on the same row must overflow, else the assertion proves nothing —
  // on the words AND the links in them (2.369.247: a path in an item's words is a .fy-link that wraps by its own rule)
  await evalJs(`(() => { const st = document.createElement('style'); st.id = 'x10w-control'; st.textContent = '.ut-mini-popover .ut-text, .ut-mini-popover .ut-text .fy-link { overflow-wrap: normal !important; }'; document.head.appendChild(st); return true; })()`);
  const m10c = await evalJs(measure);
  await evalJs(`document.getElementById('x10w-control')?.remove(); true`);
  check('⑩w CONTROL: with the old overflow-wrap the same row runs past its text box (the wrap rule is what holds it)', !!m10c && m10c.textOver > 1, m10c);
  await shot('mini-inbox-wide', '.ut-mini-popover');

  console.log('⑪ Escape closes the popover first, then the panel');
  await evalJs(`document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); true`);
  await sleep(150);
  const x11 = await evalJs(`({ mini: !!document.querySelector('.ut-mini-popover'), panel: !document.getElementById('user-todos-popup').classList.contains('hidden') })`);
  check('the first Escape removes the popover and leaves the panel open', !x11.mini && verdictOf(x11.panel), x11);
  await evalJs(`document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); true`);
  await sleep(150);
  check('the second Escape closes the panel', verdictOf(await evalJs(`document.getElementById('user-todos-popup').classList.contains('hidden')`)));

  console.log('⑪b a modal above the panel (a createModalShell dialog) takes ONE Escape; the panel the next');
  await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
  check('(the panel reopens)', verdictOf(await waitFor(`!document.getElementById('user-todos-popup').classList.contains('hidden') && !!document.querySelector('#user-todos-popup .ut-item .ut-view')`, 3000)));
  // the ⤢ viewer is retired (design-user-inbox-reply §9: the row's ⤢ opens the For-you WINDOW, test-inbox-window-ui ①);
  // the rule under test is the panel's Escape deferring to ANY visible .dialog-overlay — a createModalShell DECISION (lane
  // dialog-yield: Restore a previous layout is a FORM window now, no overlay; Update VibeSpace is a decision — a consent)
  await evalJs(`app._showUpdateConfirmDialog(); true`);
  check('a createModalShell modal opens above the panel (#update-confirm-dialog, focused)', verdictOf(await waitFor(`document.activeElement === document.getElementById('update-confirm-dialog')`, 3000)), await evalJs(`document.activeElement?.id || document.activeElement?.className`));
  const realEsc = async () => {
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(200);
  };
  await realEsc();
  const x11b = await evalJs(`({ viewer: !!document.getElementById('update-confirm-dialog'), panel: !document.getElementById('user-todos-popup').classList.contains('hidden') })`);
  check('ONE real Escape closes the modal only — the panel stays open', !x11b.viewer && verdictOf(x11b.panel), x11b);
  if (x11b.panel) {
    await evalJs(`document.getElementById('user-todos-popup').focus?.(); true`);
    await realEsc();
    check('the next Escape closes the panel', verdictOf(await evalJs(`document.getElementById('user-todos-popup').classList.contains('hidden')`)));
  }

  console.log('⑩b replying from the popover: the typing path, resolved in place, the badge counts down');
  await clickBadge(liveWin);
  check('(the popover reopens)', verdictOf(await waitFor(`(() => { const p = document.querySelector('.ut-mini-popover[data-popover]'); return !!p && !!p.querySelector('.ut-item') && getComputedStyle(p).visibility === 'visible'; })()`, 3000))); // createPopover reveals on the next frame — a focus() before that lands nowhere
  const target10 = pick.item.id; // lane foryou-folds: the band-4 decision — the row the badge counts
  const miniRow = (id) => `.ut-mini-popover .ut-item[data-id=${JSON.stringify(id)}]`;
  const n10 = Number((await evalJs(badgeOf(liveWin)))?.n || 0);
  await evalJs(`document.querySelector(${JSON.stringify(miniRow(target10) + ' .ut-reply-btn')}).click(); true`);
  check('the row\'s reply button opens the box in the popover, focused', verdictOf(await waitFor(`document.activeElement === document.querySelector(${JSON.stringify(miniRow(target10) + ' .ut-reply textarea')})`, 3000)),
    await evalJs(`({ row: document.querySelector(${JSON.stringify(miniRow(target10))})?.outerHTML.slice(0, 900), active: document.activeElement?.className, mini: document.querySelector('.ut-mini-popover .ut-mini-head')?.outerHTML })`));
  const before10 = stdinFrames().length;
  await cdp('Input.insertText', { text: 'from the title bar' });
  await pressEnter();
  await waitFrames(before10 + 1, 5000);
  const f10 = stdinFrames()[before10] || '';
  check(`the stub's stdin gets [For you reply #${target10}] … from the title bar`, gateOf(f10.startsWith(`[For you reply #${target10}]`)) && verdictOf(f10.endsWith('from the title bar')), f10.slice(0, 300));
  check('…the popover row resolves IN PLACE (still listed, struck through)', verdictOf(await waitFor(`document.querySelector(${JSON.stringify(miniRow(target10))})?.classList.contains('ut-item-inplace')`, 5000)));
  check(`…and the badge counts down ${n10} → ${n10 - 1}`, verdictOf(await waitFor(`(() => { const b = (${badgeOf(liveWin)}); return ${n10 - 1} === 0 ? !b : (!!b && b.n === ${JSON.stringify(String(n10 - 1))}); })()`, 5000)), await evalJs(badgeOf(liveWin)));
  for (const id of await evalJs(`[...document.querySelectorAll('.ut-mini-popover .ut-item:not(.ut-item-resolved)')].map((r) => r.dataset.id)`)) {
    await evalJs(`document.querySelector(${JSON.stringify(miniRow(id) + ' .ut-done')}).click(); true`);
    await waitFor(`document.querySelector(${JSON.stringify(miniRow(id))})?.classList.contains('ut-item-inplace')`, 4000);
  }
  check('marking the rest done from the popover removes the badge at 0', verdictOf(await waitFor(`!(${badgeOf(liveWin)})`, 5000)), await evalJs(badgeOf(liveWin)));
  check('…while the popover keeps every row in its slot (append-only while open)', verdictOf(await evalJs(`${miniIds}.length === ${ids10.length}`)), await evalJs(miniIds));
  await evalJs(`document.querySelectorAll('.ut-mini-popover').forEach((p) => p.remove()); true`);
  const notice9 = await fileItem(token, { text: 'FYI: nothing to decide', urgency: 'normal', kind: 'notice' });
  check('a NOTICE filed by the same session (kind notice)', gateOf(notice9?.success) && notice9.item?.kind === 'notice', notice9);
  await sleep(1200);
  check('⑨ …a session with only notices shows NO badge', !(await evalJs(badgeOf(liveWin))), await evalJs(badgeOf(liveWin)));

  console.log('⑫ in a tab chain the badge rides the tab');
  const after12 = await fileItem(token, { text: 'After the merge', urgency: 'urgent' });
  check('an urgent ask is filed', verdictOf(after12?.success), after12);
  check('(the live badge is back: 1, urgent)', verdictOf(await waitFor(`(() => { const b = (${badgeOf(liveWin)}); return !!b && b.n === '1' && b.urgency === 'urgent'; })()`, 5000)));
  await evalJs(`app.wm.createTabChain(app.wm.windows.get(${JSON.stringify(viewWin)}), app.wm.windows.get(${JSON.stringify(liveWin)})); true`);
  await sleep(300);
  const tabBadge = (hostId, winId) => `(() => { const h = app.wm.windows.get(${JSON.stringify(hostId)}); const b = h && h.titleBar.querySelector('.tab-item[data-win-id=' + JSON.stringify(${JSON.stringify(winId)}) + '] .win-inbox-badge'); return b ? { n: b.textContent.trim(), urgency: b.dataset.urgency, label: b.getAttribute('aria-label') } : null; })()`;
  const x12 = await evalJs(`({ live: ${tabBadge(viewWin, liveWin)}, view: ${tabBadge(viewWin, viewWin)}, hostBar: !!app.wm.windows.get(${JSON.stringify(viewWin)}).titleBar.querySelector(':scope > .win-inbox-badge'), guestBar: !!app.wm.windows.get(${JSON.stringify(liveWin)}).titleBar.querySelector(':scope > .win-inbox-badge') })`);
  check('merged: each window\'s badge is on ITS tab item (live 1 urgent, stopped 1 high) and on no standalone bar', gateOf(x12.live) && x12.live.n === '1' && x12.live.urgency === 'urgent' && gateOf(x12.view) && x12.view.n === '1' && x12.view.urgency === 'high' && !x12.hostBar && !x12.guestBar, x12);
  await evalJs(`(() => { const h = app.wm.windows.get(${JSON.stringify(viewWin)}); h.titleBar.querySelector('.tab-item[data-win-id=' + JSON.stringify(${JSON.stringify(liveWin)}) + '] .win-inbox-badge').click(); return true; })()`);
  check('the tab\'s badge opens the popover of ITS session', verdictOf(await waitFor(`${miniIds}.includes(${JSON.stringify(after12.item.id)}) && !${miniIds}.includes(${JSON.stringify(HOSTILE_ID)})`, 3000)), await evalJs(miniIds));
  await evalJs(`document.querySelectorAll('.ut-mini-popover').forEach((p) => p.remove()); true`);
  await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(liveWin)}); app.wm._detachFromChain(w._tabChain, w.id); return true; })()`);
  await sleep(300);
  const x12b = await evalJs(`({ live: ${badgeOf(liveWin)}, view: ${badgeOf(viewWin)}, tabs: document.querySelectorAll('.tab-item .win-inbox-badge').length })`);
  check('un-tabbed: both standalone title bars show their badges again, no tab badge left', gateOf(x12b.live) && x12b.live.n === '1' && gateOf(x12b.view) && x12b.view.n === '1' && x12b.tabs === 0, x12b);

  console.log('⑬ a hostile session name stays text');
  const HOSTILE_NAME = '<b onmouseover=window.__xss=3>';
  await evalJs(`window.__xss = undefined; app.sidebar.setCustomName(${JSON.stringify(`claude:${LIVE_SID}`)}, ${JSON.stringify(HOSTILE_NAME)}); true`);
  await evalJs(`app.wm.focusWindow(${JSON.stringify(liveWin)}); true`); // the detached window sits exactly over the host — bring the live one up
  await sleep(300);
  await clickBadge(liveWin);
  check('the popover head names the session by its (hostile) name, as TEXT', verdictOf(await waitFor(`document.querySelector('.ut-mini-popover .ut-mini-name')?.textContent === ${JSON.stringify(HOSTILE_NAME)}`, 6000)), await evalJs(`document.querySelector('.ut-mini-popover .ut-mini-head')?.outerHTML`));
  const x13 = await evalJs(`(() => { const p = document.querySelector('.ut-mini-popover'); const w = app.wm.windows.get(${JSON.stringify(liveWin)}); const b = w.titleBar.querySelector(':scope > .win-inbox-badge'); for (const el of [p, b, w.titleBar, ...(p ? p.querySelectorAll('*') : [])]) el && el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return { xss: window.__xss, bInPop: p ? p.querySelectorAll('b').length : -1, bInBar: w.titleBar.querySelectorAll('b').length, label: b ? b.getAttribute('aria-label') : null }; })()`);
  check('no <b> element was made from the name (popover or title bar), window.__xss stays undefined after mouseover', x13.xss === undefined && x13.bInPop === 0 && x13.bInBar === 0, x13);
  check('the badge\'s aria-label is plain text (no name, no markup)', x13.label === '1 items from this agent', x13);
  await evalJs(`document.querySelectorAll('.ut-mini-popover').forEach((p) => p.remove()); true`);

  console.log('⑭ negative control: the popover\'s key filter is what isolates it');
  {
    const src = fs.readFileSync(path.join(repo, 'src/lib/user-todos-layout.js'), 'utf8');
    const FILTER = 'ks.has(i.sessionKey)';
    check('the PURE module carries the key filter the panel calls (miniInboxEntries)', gateOf(src.includes(FILTER)) && verdictOf(fs.readFileSync(path.join(repo, 'src/lib/user-todos-panel.js'), 'utf8').includes('miniInboxEntries(')));
    // both copies live OUTSIDE the checkout (scripts/mutant-copy.mjs, test-architecture §51); their
    // relative imports (inbox-reply.js, inbox-origin.js) are rewritten to the real files' URLs
    const MUT = mutantCopies('inbox-reply-ui-14', repo);
    const realF = MUT.write('src/lib/user-todos-layout.js', src, 'real', { same: true });
    const patchedF = MUT.write('src/lib/user-todos-layout.js', editAnchor(src, FILTER, 'true', "src/lib/user-todos-layout.js", 'join'), 'patched');
    for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 2, label: '⑭ ' })) check(row.name, verdictOf(row.pass), row.detail);
    {
      const real = await import(realF);
      const patched = await import(patchedF);
      const todos = await storeNow();
      const keys = LIVE_KEYS;
      const r = real.miniInboxEntries(null, todos, keys).entries.map((e) => e.item.id);
      const p = patched.miniInboxEntries(null, todos, keys).entries.map((e) => e.item.id);
      check('the real filter lists only this session\'s rows', r.length >= 1 && !r.includes(HOSTILE_ID), r);
      check('a patched copy WITHOUT the key filter lists another session\'s row (the hostile item) — ⑩ can go red', verdictOf(p.includes(HOSTILE_ID)), p);
    }
  }

  // ── ⑮ THE BAND FOLD + "Mark all seen" on ONE band (chunk 4; lane foryou-folds) ──
  console.log('⑮ band 5 folds behind ONE head ("N more — expand"); the head opens it in place; "Mark all seen" strikes the band in place');
  {
    const floodKey = 'claude:' + FLOOD_SID;
    const floodWin = await evalJs(`app.viewSession(${JSON.stringify(FLOOD_SID)}, ${JSON.stringify(CWD)}, 'flood fixture', { backend: 'claude' })?.id || null`);
    check('the flood fixture conversation opens as a view-only window', !!floodWin, floodWin);
    await sleep(800);
    check(`…whose title-bar badge SAYS its ${FLOOD_N} low asks — quiet (band 5 is counted, never loud: lane foryou-honest)`, verdictOf(await waitFor(`(() => { const b = (${badgeOf(floodWin)}); return !!b && b.n === ${JSON.stringify(String(FLOOD_N))} && b.urgency === 'quiet'; })()`, 4000)), await evalJs(badgeOf(floodWin)));
    const taskbarN = `[...document.querySelectorAll('#taskbar-user-todos .ut-count:not(.ut-seg-notice)')].reduce((a, e) => a + Number(e.textContent || 0), 0)`;
    const tb0 = await evalJs(taskbarN);
    await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (!p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); document.getElementById('taskbar-user-todos').click(); return true; })()`);
    const bSel = '#user-todos-popup .ut-band[data-band="5"]';
    check('the For-you panel opens with band 5', verdictOf(await waitFor(`!!document.querySelector(${JSON.stringify(bSel)})`, 5000)));
    const rowsOf = `[...document.querySelectorAll(${JSON.stringify(bSel + ' > .ut-item')})]`;
    const x15 = await evalJs(`(() => { const g = document.querySelector(${JSON.stringify(bSel)}); const rows = ${rowsOf}; const f = g.querySelector('.ut-fold'); const all = document.querySelectorAll('#user-todos-popup .ut-bands .ut-item').length; return { n: rows.length, all, ids: rows.map((r) => r.dataset.id), fold: f ? f.textContent : null, foldLast: !!f && (g.lastElementChild === f || f.parentNode === g.firstElementChild), count: g.querySelector('.ut-band-n').textContent }; })()`);
    const open15 = (await storeNow()).open.filter((i) => i.sessionKey === floodKey).length;
    check(`the first screen draws ${x15.all} rows (≤ 6); band 5 shows its NEWEST ${x15.n} and ONE head "${x15.fold}" for the rest`, x15.all <= 6 && x15.n >= 1 && x15.fold === `${open15 - x15.n} more — expand` && gateOf(x15.foldLast) && JSON.stringify(x15.ids) === JSON.stringify(FLOOD_IDS.slice(0, x15.n)), x15);
    check(`…while the band's bar counts all its open rows (${open15})`, x15.count === String(open15), x15);
    await evalJs(`window.__f5 = ${rowsOf}; window.__f5top = window.__f5.map((r) => r.offsetTop); true`);
    // lane attention-predicate-shared (the owner 2026-10-19 on the .318 tray, 「很容易误触」): the fold is a TOGGLE in the bar's last
    // slot and 「全部标为已看」 keeps its own — read both rects before the press, again after it
    const rectsOf = `(() => { const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }; return { seen: r(${JSON.stringify(bSel + ' > .ut-band-bar > .ut-seen-all')}), fold: r(${JSON.stringify(bSel + ' > .ut-band-bar > .ut-fold')}) }; })()`;
    // THE POINT IS THE TOGGLE (the 2.369.410 train's hosted red, 主开发 15:10Z — a probe on the runner): a global toast («Marked
    // done · Undo», ⑭'s marks) stood over the open panel's right side and a raw press there landed on the toast's Undo, OUTSIDE the
    // panel, whose outside rule hid it. B-7a51 CURED IT: the stack avoids the OPEN panel (above it when there is room, else beside it
    // on its left) — so the toasts are NOT cleared any more: three more real ones are raised (server notices, the page's own toast
    // door) while the panel is open, none may meet the panel, and the point is CHECKED — its top element is the toggle inside the
    // panel; the three presses below stay raw at that point
    const topAt = (x, y) => `(() => { const e = document.elementFromPoint(${x}, ${y}); if (!e) return { fold: false, what: 'nothing' }; const t = e.closest('.global-toast'); const inPanel = !!e.closest('#user-todos-popup'); return { fold: !!e.closest('.ut-fold') && inPanel, what: t ? 'a toast: ' + (e.className || e.tagName) + ' «' + t.textContent.trim().slice(0, 60) + '»' : (inPanel ? 'in the panel: ' : 'outside the panel: ') + (e.className || e.tagName) }; })()`;
    await evalJs(`(() => { for (let k = 0; k < 3; k++) ${relayBroadcastJs(`{ type: 'server-notice', key: 'b7a51-' + k + '-' + Date.now(), level: 1, text: 'B-7a51 stand-in notice ' + (k + 1) }`, "app.ws.globalHandlers")} return true; })()`);
    // WAIT ON THE PLACED STACK (its round's MUST — not a fixed 900 ms): the placement runs on the frame after each toast lands, so
    // two frames, then every toast's entrance (toast-in: a transform) finished, then one more frame — the rects read are the placed ones
    const PLACED15 = `(async () => { const fr = () => new Promise((r) => requestAnimationFrame(r)); await fr(); await fr(); const st = document.getElementById('global-toasts'); if (st) await Promise.all([...st.children].flatMap((t) => t.getAnimations()).map((a) => a.finished.catch(() => null))); await fr(); return true; })()`;
    const READ15 = `(() => { const real = document.querySelector('#user-todos-popup:not(.zz-decoy-15)'), p = real.getBoundingClientRect(); const st = document.getElementById('global-toasts'); const all = st ? [...st.querySelectorAll(':scope > .global-toast')] : []; const ts = all.filter((t) => getComputedStyle(t).display !== 'none' && getComputedStyle(st).visibility !== 'hidden').map((t) => t.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0); return { toasts: ts.length, held: all.filter((t) => t.classList.contains('global-toast-held')).length, open: !real.classList.contains('hidden'), meet: ts.filter((r) => r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top).length, out: ts.filter((r) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).length }; })()`;
    await evalJs(PLACED15);
    const clear15 = await evalJs(READ15);
    check(`B-7a51: ${clear15 && clear15.toasts} toast(s) drawn while the panel is open (at 1280 there is room beside it: ${clear15 && clear15.held} held) — none stands on the panel (${clear15 && clear15.meet} meet it), none off screen (${clear15 && clear15.out})`, !!clear15 && gateOf(clear15.open) && clear15.toasts >= 3 && clear15.held === 0 && clear15.meet === 0 && clear15.out === 0, clear15);
    // RED CONTROL — THE PLANT PROVES ITSELF (its round's MUST): would these three toasts stand ON the panel without B-7a51's step? A
    // hidden decoy `#user-todos-popup` first in <body> is the panel the step reads (getElementById: the first in the tree) — the
    // real panel stays open, untouched; the decoy's arrival re-places the stack (the body's child list is watched) at its own place:
    // the same toasts MEET the panel there. The decoy gone, the stack is placed clear again before the point is read
    const plant15 = await evalJs(`(async () => { const d = document.createElement('div'); d.id = 'user-todos-popup'; d.className = 'hidden zz-decoy-15'; document.body.prepend(d); await ${PLACED15}; const r = ${READ15}; d.remove(); return r; })()`);
    check(`CONTROL PROVES ITS PLANT: the panel unseen by the step (a hidden decoy first in the tree), the same ${plant15 && plant15.toasts} toast(s) stand ON the open panel (${plant15 && plant15.meet} meet it) — the check above is RED without B-7a51`, !!plant15 && gateOf(plant15.open) && plant15.toasts >= 3 && plant15.meet >= 1, plant15);
    await evalJs(PLACED15);
    const back15 = await evalJs(READ15), gone15 = await evalJs(`!document.querySelector('.zz-decoy-15')`);
    check(`…the decoy gone (${gone15}), the stack is placed clear again (${back15 && back15.meet} meet the panel)`, gone15 === true && !!back15 && back15.toasts >= 3 && back15.meet === 0, back15);
    const fb = await evalJs(`(() => { const f = document.querySelector(${JSON.stringify(bSel + ' .ut-fold')}); f.scrollIntoView({ block: 'nearest' }); const q = f.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    // RED CONTROL — IT PROVES ITSELF FIRST (主开发 15:21Z, the runner: the first plant never stood at the point — .global-toast's
    // entrance animation (toast-in, a transform) made the planted box the containing block of its fixed button, so the point still
    // read the toggle). The planted toast is FIXED at the point itself with no animation and no transform, its button filling it;
    // the leg proves the plant stands there — the point inside the button's own rect AND the top element there IS that button —
    // and only then reads the step's verdict; the plant is gone again before the real step reads the point
    await evalJs(`(() => { const t = document.createElement('div'); t.className = 'global-toast zz-plant-15'; t.style.cssText = 'position:fixed;left:${Math.round(fb.x) - 20}px;top:${Math.round(fb.y) - 10}px;width:40px;height:20px;margin:0;padding:0;z-index:2147483647;animation:none;transform:none;opacity:1'; t.appendChild(document.createTextNode('Marked done · ')); const u = document.createElement('button'); u.className = 'global-toast-action'; u.textContent = 'Undo'; u.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;margin:0;padding:0'; t.appendChild(u); document.body.appendChild(t); return true; })()`);
    const proof15 = await evalJs(`(() => { const u = document.querySelector('.zz-plant-15 .global-toast-action'); if (!u) return { planted: false }; const q = u.getBoundingClientRect(); return { planted: true, inside: ${fb.x} >= q.left && ${fb.x} <= q.right && ${fb.y} >= q.top && ${fb.y} <= q.bottom, top: document.elementFromPoint(${fb.x}, ${fb.y}) === u, rect: [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)] }; })()`);
    check(`CONTROL PROVES ITSELF FIRST: the planted toast's button stands AT the point — the point inside its own rect and the top element there IS that button (${JSON.stringify(proof15)})`, !!proof15 && gateOf(proof15.planted) && gateOf(proof15.inside) && verdictOf(proof15.top), proof15);
    const planted15 = await evalJs(topAt(fb.x, fb.y));
    await evalJs(`document.querySelectorAll('.zz-plant-15').forEach((el) => el.remove()); true`);
    check(`CONTROL: a toast's action button left over the point — the step is RED and names the toast (${planted15 && planted15.what})`, !!planted15 && !planted15.fold && verdictOf(/^a toast: global-toast-action «Marked done/.test(planted15.what)), planted15);
    check('…the plant is gone before the real step reads the point', await evalJs(`!document.querySelector('.zz-plant-15')`) === true);
    const at15 = await evalJs(topAt(fb.x, fb.y));
    check(`the point the presses below use is the TOGGLE inside the panel — no toast over it (what stands there: ${at15 && at15.what})`, !!at15 && verdictOf(at15.fold), at15);
    const rBefore = await evalJs(rectsOf);
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: fb.x, y: fb.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fb.x, y: fb.y, button: 'left', clickCount: 1 });
    check(`a real click on the head opens the band IN PLACE: all ${open15} rows (the panel stays open)`, verdictOf(await waitFor(`${rowsOf}.length === ${open15} && !document.getElementById('user-todos-popup').classList.contains('hidden')`, 3000)), await evalJs(`${rowsOf}.length`));
    const x15b = await evalJs(`(() => { const rows = ${rowsOf}; return { same: window.__f5.every((r, i) => rows[i] === r), tops: window.__f5.map((r) => r.offsetTop), before: window.__f5top, fold: !!document.querySelector(${JSON.stringify(bSel + ' .ut-fold')}), order: JSON.stringify(rows.map((r) => r.dataset.id).filter((id) => id.startsWith('ut-f100d'))) === ${JSON.stringify(JSON.stringify(FLOOD_IDS))} }; })()`);
    check("…the shown rows are the SAME nodes at the SAME offsetTop, the rest below them in the list's order; the toggle stays (「收起」)", gateOf(x15b.same) && JSON.stringify(x15b.tops) === JSON.stringify(x15b.before) && gateOf(x15b.fold) && gateOf(x15b.order) && (await evalJs(`document.querySelector(${JSON.stringify(bSel + ' .ut-fold')}).textContent`)) === 'Show less', x15b);
    const rAfter = await evalJs(rectsOf);
    check('THE SLOTS HOLD: 「全部标为已看」 and the toggle have the SAME rect after 展开 as before it (nothing destructive slid into the spot just pressed)', JSON.stringify(rAfter) === JSON.stringify(rBefore) && !!rBefore.seen && !!rBefore.fold, { rBefore, rAfter });
    const hit = await evalJs(`(() => { const e = document.elementFromPoint(${fb.x}, ${fb.y}); return e ? (e.closest('.ut-fold') ? 'fold' : e.closest('.ut-seen-all') ? 'seen-all' : e.className) : null; })()`);
    check('the spot just pressed is the toggle again — never 「全部标为已看」', hit === 'fold', hit);
    const open15a = (await storeNow()).open.filter((i) => i.sessionKey === floodKey).length;
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: fb.x, y: fb.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fb.x, y: fb.y, button: 'left', clickCount: 1 });
    check(`a SECOND press at the same spot collapses the band back to ${x15.n} rows and marks nothing (${open15a} open in the store)`, gateOf(await waitFor(`${rowsOf}.length === ${x15.n} && !document.getElementById('user-todos-popup').classList.contains('hidden')`, 3000)) && (await storeNow()).open.filter((i) => i.sessionKey === floodKey).length === open15a && open15a === open15, await evalJs(`${rowsOf}.length`));
    check('…the toggle reads 「还有 N 条 — 展开」 again in the same rect; 「全部标为已看」 never moved', JSON.stringify(await evalJs(rectsOf)) === JSON.stringify(rBefore) && (await evalJs(`document.querySelector(${JSON.stringify(bSel + ' .ut-fold')}).textContent`)) === `${open15 - x15.n} more — expand`, await evalJs(rectsOf));
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: fb.x, y: fb.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fb.x, y: fb.y, button: 'left', clickCount: 1 });
    check(`…and a third opens it again (all ${open15} rows — the legs below act on the open band)`, verdictOf(await waitFor(`${rowsOf}.length === ${open15}`, 3000)), await evalJs(`${rowsOf}.length`));
    const saSel = bSel + ' > .ut-band-bar > .ut-seen-all';
    check('the band bar carries "Mark all seen" (≥ 2 open rows) — and 紧急 has none', verdictOf(await evalJs(`(() => { const b = document.querySelector(${JSON.stringify(saSel)}); return !!b && b.textContent === 'Mark all seen' && getComputedStyle(b).display !== 'none' && !document.querySelector('#user-todos-popup .ut-band[data-band="1"] .ut-seen-all'); })()`)));
    await evalJs(`window.__f30 = ${rowsOf}; true`);
    const utu0 = frames.filter((m) => m && m.type === 'user-todos-updated').length;
    await evalJs(`document.querySelector(${JSON.stringify(saSel)}).click(); true`);
    check('every row of the band strikes IN PLACE (.ut-item-inplace, the text line-through)', verdictOf(await waitFor(`(() => { const rows = ${rowsOf}; return rows.length === ${open15} && rows.every((r) => r.classList.contains('ut-item-inplace') && getComputedStyle(r.querySelector('.ut-text')).textDecorationLine.includes('line-through')); })()`, 5000)),
      await evalJs(`${rowsOf}.map((r) => r.className).slice(0, 3)`));
    check('…the SAME nodes in the same order (nothing moved, nothing re-rendered)', verdictOf(await evalJs(`(() => { const rows = ${rowsOf}; return rows.length === window.__f30.length && rows.every((r, i) => r === window.__f30[i]); })()`)));
    const st15 = await storeNow();
    check(`the store holds all ${FLOOD_N} dismissed by the user`, gateOf(FLOOD_IDS.every((id) => { const i = st15.resolved.find((x) => x.id === id) || st15.open.find((x) => x.id === id); return !i || (i.status === 'dismissed'); })) && !st15.open.some((i) => i.sessionKey === floodKey), st15.open.filter((i) => i.sessionKey === floodKey).length);
    const left15 = (await storeNow()).open.filter((i) => i.kind !== 'notice').length;
    check(`the taskbar count drops with the band (${tb0} → ${left15}): it counts every open item — band 5 too (lane foryou-honest)`, gateOf(await waitFor(`(${taskbarN}) === ${left15}`, 3000)) && left15 <= tb0 - FLOOD_N, await evalJs(taskbarN));
    check('"Mark all seen" hides itself (no open row left in the band)', verdictOf(await evalJs(`getComputedStyle(document.querySelector(${JSON.stringify(saSel)})).display === 'none'`)));
    await sleep(1200);
    const utu = frames.filter((m) => m && m.type === 'user-todos-updated').length - utu0;
    check('a SECOND client (the node ws) saw exactly ONE user-todos-updated for the whole batch', utu === 1, utu);
    // a refusal reaches the user: the route's own 400 (an unknown status) worded in a toast — driven through the panel's handler with a stubbed fetch
    await evalJs(`(() => { window.__of = window.fetch; window.fetch = (u, o) => String(u).includes('resolve-many') ? Promise.resolve(new Response(JSON.stringify({ error: 'the store is read-only', code: 'failed' }), { status: 500, headers: { 'Content-Type': 'application/json' } })) : window.__of(u, o); return true; })()`);
    const live15 = await fileItem(token, { text: 'Flood check one', urgency: 'low' });
    const live15b = await fileItem(token, { text: 'Flood check two', urgency: 'low' });
    await waitFor(`!!document.querySelector(${JSON.stringify(saSel)}) && getComputedStyle(document.querySelector(${JSON.stringify(saSel)})).display !== 'none'`, 5000);
    await evalJs(`document.querySelector(${JSON.stringify(saSel)}).click(); true`);
    check('a failed "Mark all seen" is a toast naming the count and the reason', verdictOf(await waitFor(`[...document.querySelectorAll('.global-toast')].some((e) => /Could not update \\d+ items: the store is read-only/.test(e.textContent))`, 4000)),
      await evalJs(`[...document.querySelectorAll('.global-toast')].map((e) => e.textContent).slice(-3)`));
    await evalJs(`window.fetch = window.__of; true`);
    check('…and nothing was resolved', !!live15?.success && !!live15b?.success && verdictOf((await storeNow()).open.some((i) => i.id === live15.item.id)));
  }

  // ── ⑯ THE BOARD CHIP (chunk 4) ──
  console.log('⑯ the board chip left the tray (lane foryou-folds): a status broadcast paints no chip and rebuilds no row');
  {
    const rowSel16 = rowSel(after12.item.id);
    check('(the live urgent row is in band 1, its reply button drawn)', verdictOf(await waitFor(`!!document.querySelector('#user-todos-popup .ut-band[data-band="1"] .ut-item[data-id=' + ${JSON.stringify(JSON.stringify(after12.item.id))} + '] .ut-reply-btn')`, 5000)));
    await evalJs(`document.querySelector(${JSON.stringify(rowSel16 + ' .ut-reply-btn')}).click(); true`);
    await waitFor(`document.activeElement === document.querySelector(${JSON.stringify(rowSel16 + ' .ut-reply textarea')})`, 3000);
    await cdp('Input.insertText', { text: 'typing while the board moves' });
    await evalJs(`window.__ta16 = document.querySelector(${JSON.stringify(rowSel16 + ' .ut-reply textarea')}); window.__rows16 = [...document.querySelectorAll('#user-todos-popup .ut-item')]; true`);
    const st = async (body) => (await fetch(`http://127.0.0.1:${PORT}/api/agent/session-status`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })).json();
    const s1 = await st({ state: 'needs-input', reason: 'which region?', detail: 'us-east or eu-west — I recommend eu-west' });
    check('the agent reports needs-input through its own route', gateOf(s1) && verdictOf(s1.success), s1);
    await sleep(1500);
    check('no board chip anywhere in the tray (a blocked board PLACES a row in band 2 now — the pass\'s facts, not a chip)', verdictOf(await evalJs(`!document.querySelector('#user-todos-popup .ut-board')`)));
    const x16 = await evalJs(`(() => { const ta = document.querySelector(${JSON.stringify(rowSel16 + ' .ut-reply textarea')}); const rows = [...document.querySelectorAll('#user-todos-popup .ut-item')]; return { same: ta === window.__ta16, value: ta && ta.value, focused: document.activeElement === ta, rows: rows.length === window.__rows16.length && rows.every((r, i) => r === window.__rows16[i]) }; })()`);
    check('…no row was rebuilt: the SAME reply textarea with its text and focus, every row the same node', gateOf(x16.same) && x16.value === 'typing while the board moves' && gateOf(x16.focused) && verdictOf(x16.rows), x16);
    const s2 = await st({ clear: true });
    check('the agent clears its status', gateOf(s2) && verdictOf(s2.success), s2);
    check('…the reply box still holds its text', verdictOf(await evalJs(`window.__ta16.isConnected && window.__ta16.value === 'typing while the board moves'`)));
  }

  // ── ⑰ NOTICES BY ORIGIN (B-328d) ──
  console.log('⑰ the Notices area groups by ORIGIN behind filter chips; a chip hides the other groups — asks, chips and a typed reply box untouched');
  {
  try { // a leg that throws (a reverted panel has no strip) fails BY NAME and the battery goes on
    const P = '#user-todos-popup';
    check('(the panel is open with the half-typed reply box from ⑯)', verdictOf(await evalJs(`!document.getElementById('user-todos-popup').classList.contains('hidden') && window.__ta16?.isConnected && window.__ta16.value === 'typing while the board moves'`)));
    const n0 = await evalJs(`(() => { const n = document.querySelector('${P} .ut-notices'); return { open: n.classList.contains('ut-notices-open'), strip: getComputedStyle(n.querySelector(':scope > .ut-chips')).display, groups: getComputedStyle(n.querySelector(':scope > .ut-notice-groups')).display, head: n.querySelector(':scope > .ut-notice-head').textContent, tag: n.querySelector(':scope > .ut-notice-head').tagName }; })()`);
    check('lane foryou-folds: the notices start as ONE grey line — a button head with the count; the strip and the groups not drawn', !n0.open && n0.strip === 'none' && n0.groups === 'none' && n0.tag === 'BUTTON' && verdictOf(/for your information/.test(n0.head)), n0);
    check('…a real click on the head opens them in place (the asks untouched)', gateOf(await realClick(`${P} .ut-notices > .ut-notice-head`)) && verdictOf(await waitFor(`document.querySelector('${P} .ut-notices').classList.contains('ut-notices-open') && getComputedStyle(document.querySelector('${P} .ut-notices > .ut-notice-groups')).display !== 'none' && window.__ta16?.isConnected`, 3000)));
    const st = await storeNow();
    const openNotices = st.open.filter((i) => i.kind === 'notice');
    const agentN = openNotices.filter((i) => i.sessionKey !== 'accounts' && i.sessionKey !== 'channels').map((i) => i.id);
    const want = { spend: ['ut-5bed000001', 'ut-5bed000002', 'ut-5bed000003'], login: ['ut-10910000a1'], channels: ['ut-c4a0000001'], agent: agentN };
    check(`(the store holds the six seeded notices + the agent's own — agent group = ${agentN.length}: the ⑨ notice and the forged-origin seed)`, agentN.length >= 2 && gateOf(agentN.includes('ut-f0e6000001')) && openNotices.length === 5 + agentN.length, openNotices.map((i) => [i.id, i.origin]));
    const chipsNow = `[...document.querySelectorAll('${P} .ut-notices > .ut-chips > .ut-chip')].map((c) => ({ o: c.dataset.origin, label: c.querySelector('.ut-chip-label').textContent, n: c.querySelector('.ut-chip-n').textContent, on: c.classList.contains('on'), pressed: c.getAttribute('aria-pressed') }))`;
    const groupsNow = `[...document.querySelectorAll('${P} .ut-notices > .ut-notice-groups > .ut-notice-group')].map((g) => ({ o: g.dataset.origin, name: g.querySelector('.ut-group-name').textContent, n: g.querySelector('.ut-group-n').textContent, shown: getComputedStyle(g).display !== 'none', ids: [...g.querySelectorAll(':scope > .ut-item')].map((r) => r.dataset.id) }))`;
    const x17 = await evalJs(`({ chips: ${chipsNow}, groups: ${groupsNow}, strip: (() => { const e = document.querySelector('${P} .ut-notices > .ut-chips'); return e ? getComputedStyle(e).display : 'absent'; })(), xss: window.__xss })`);
    const total = Object.values(want).reduce((a, v) => a + v.length, 0);
    check(`the chip strip shows: All ${total} · Spending 3 · Accounts and sign-ins 1 · Channels 1 · Agents ${agentN.length} (in the set's order, All first, "All" active)`,
      x17.strip !== 'none' && JSON.stringify(x17.chips.map((c) => [c.o, c.label, c.n])) === JSON.stringify([['all', 'All', String(total)], ['spend', 'Spending', '3'], ['login', 'Accounts and sign-ins', '1'], ['channels', 'Channels', '1'], ['agent', 'Agents', String(agentN.length)]]) && gateOf(x17.chips[0].on) && x17.chips[0].pressed === 'true' && verdictOf(x17.chips.slice(1).every((c) => !c.on && c.pressed === 'false')), x17.chips);
    check('one group per origin in the same order, each head naming its producer with its OPEN count, every group shown',
      JSON.stringify(x17.groups.map((g) => [g.o, g.name, g.n, g.shown])) === JSON.stringify([['spend', 'Spending', '3', true], ['login', 'Accounts and sign-ins', '1', true], ['channels', 'Channels', '1', true], ['agent', 'Agents', String(agentN.length), true]]), x17.groups);
    const byO = Object.fromEntries(x17.groups.map((g) => [g.o, g.ids]));
    check('each group lists exactly its producer\'s notices — the LEGACY spend notice (no origin) under Spending, the forged origin under Agents', verdictOf(Object.entries(want).every(([o, ids]) => (byO[o] || []).length === ids.length && ids.every((id) => byO[o].includes(id)))), { byO, want });
    // lane ci-337-reds: `data-origin` is not For-you's alone — the New Session dialog's browser-profile <select> keeps its
    // provenance word there ('' | 'task-group' | 'instance' | 'chosen', the client's own), filled at BOOT since the .337
    // pick new-session-account-follows-backend (applyBackend 'boot'). So: For-you's origin attributes are plain keys, and
    // NO data-origin anywhere carries markup; an offender is printed (tag, id, the value, its outerHTML).
    const SWEEP = `(() => { const all = [...document.querySelectorAll('[data-origin]')]; const show = (e) => ({ tag: e.tagName, id: e.id, cls: String(e.className), origin: JSON.stringify(e.dataset.origin), html: e.outerHTML.slice(0, 200) }); const fy = all.filter((e) => e.matches('.ut-chip, .ut-notice-group')); return { fy: fy.length, fyBad: fy.filter((e) => !/^[a-z]+$/.test(e.dataset.origin)).map(show), markup: all.filter((e) => /[<>"'=]|onerror|__xss/i.test(e.dataset.origin)).map(show) }; })()`;
    const o17 = await evalJs(SWEEP);
    check('the forged origin string painted nothing (window.__xss undefined, no data-origin carries markup; For-you\'s origin attributes are plain keys)', x17.xss === undefined && o17.fy >= x17.chips.length + x17.groups.length && x17.chips.length > 0 && !o17.fyBad.length && !o17.markup.length, { xss: x17.xss, sweep: JSON.stringify(o17) });
    const c17 = await evalJs(`(() => { const d = document.createElement('div'); d.dataset.origin = ${JSON.stringify('"><img src=z onerror=window.__xss=7>')}; document.body.appendChild(d); const r = ${SWEEP}; d.remove(); return r.markup.length; })()`);
    check('CONTROL: the same sweep catches a data-origin that carries the forged string (one planted element ⇒ 1 offender) — the check above can go red', c17 === 1, c17);
    const tabSpan = (tabId, k) => `document.querySelector('${P} > .ut-tabs > .ut-tab[data-tab="${tabId}"] > .ut-tab-n[data-n="${k}"]')`;
    const openActs = st.open.filter((i) => i.kind !== 'notice'); // lane foryou-honest: the Inbox tab = the badge = THE honest count (every open action item)
    const loudActs = (() => { const t = Date.now(); const ids = new Set(AM.badgeRows(openActs.map((i) => AM.rowOf(i, t)), t).map((r) => r.id)); return openActs.filter((i) => ids.has(i.id)); })(); // …coloured by its loud rows (bands 1–4)
    const WORSTSEG = loudActs.length ? { urgent: 'ut-seg-urgent', high: 'ut-seg-high', normal: 'ut-seg-norm', low: 'ut-seg-norm' }[WORST(loudActs)] : 'ut-seg-quiet';
    const t17 = await evalJs(`(() => { const a = ${tabSpan('inbox', 'action')}, n = ${tabSpan('inbox', 'notice')}, b = document.getElementById('taskbar-user-todos'); return { a: a && a.textContent, aShown: a && getComputedStyle(a).display !== 'none', aCls: a && a.className, aTitle: a && a.title, n: n && n.textContent, nCls: n && n.className, nTitle: n && n.title, btnTitle: b.title, label: a && a.parentElement.getAttribute('aria-label') }; })()`);
    check(`the Inbox tab carries the honest count (${openActs.length}, coloured by the worst LOUD tier: ${WORSTSEG}) and the grey notice count (${openNotices.length})`,
      gateOf(t17.aShown) && t17.a === String(openActs.length) && gateOf(t17.aCls.includes(WORSTSEG)) && t17.n === String(openNotices.length) && verdictOf(t17.nCls.includes('ut-seg-notice')), t17);
    check('…in the taskbar badge\'s own words (badge title = the ask words · the notice words)', t17.btnTitle === `${t17.aTitle} · ${t17.nTitle}` && t17.label === `Inbox, ${t17.aTitle}, ${t17.nTitle}`, t17);
    await evalJs(`document.querySelector('${P} .ut-notices')?.scrollIntoView({ block: 'start' }); true`);
    await shot('b328d-desktop-all', '#user-todos-popup');

    // a REAL click on the Spending chip
    await evalJs(`window.__act17 = [...document.querySelectorAll('${P} .ut-groups .ut-item')]; window.__chip17 = [...document.querySelectorAll('${P} .ut-chips > .ut-chip')]; window.__nt17 = ${tabSpan('inbox', 'notice')}; window.__tabs17 = document.querySelector('${P} > .ut-tabs'); true`);
    const chipSel = (o) => `${P} .ut-chips > .ut-chip[data-origin="${o}"]`;
    check('a real click on the Spending chip', verdictOf(await realClick(chipSel('spend'))));
    check('…only the Spending group is shown; the chip is .on + aria-pressed, All is not', verdictOf(await waitFor(`(() => { const g = ${groupsNow}; const c = ${chipsNow}; return g.every((x) => x.shown === (x.o === 'spend')) && c.find((x) => x.o === 'spend').on && c.find((x) => x.o === 'spend').pressed === 'true' && !c.find((x) => x.o === 'all').on; })()`, 3000)), await evalJs(`({ g: ${groupsNow}, c: ${chipsNow} })`));
    const x17b = await evalJs(`(() => { const act = [...document.querySelectorAll('${P} .ut-groups .ut-item')]; const chips = [...document.querySelectorAll('${P} .ut-chips > .ut-chip')]; return { acts: act.length === window.__act17.length && act.every((r, i) => r === window.__act17[i]), actShown: act.filter((r) => r.getClientRects().length).length, chips: chips.length === window.__chip17.length && chips.every((c, i) => c === window.__chip17[i]), ta: window.__ta16.isConnected && window.__ta16.value, tabs: document.querySelector('${P} > .ut-tabs') === window.__tabs17, open: !document.getElementById('user-todos-popup').classList.contains('hidden'), stored: localStorage.getItem('vibespace.ut-notice-filter') }; })()`);
    check('…the ask rows are the SAME nodes and still shown, every chip the same node, the tabs untouched, the panel still open', gateOf(x17b.acts) && x17b.actShown === await evalJs(`window.__act17.length`) && gateOf(x17b.chips) && gateOf(x17b.tabs) && verdictOf(x17b.open), x17b);
    check('…the half-typed reply box on an ask is the SAME node with its text', x17b.ta === 'typing while the board moves', x17b);
    check('…and the filter is stored per device (localStorage vibespace.ut-notice-filter = spend)', x17b.stored === 'spend', x17b);
    await shot('b328d-desktop-spend', '#user-todos-popup');

    // a broadcast while filtered: an agent notice lands HIDDEN in its group
    const filtered = await fileItem(token, { text: 'FYI: filed while the filter is on', urgency: 'low', kind: 'notice' });
    check('an agent notice is filed through the agent route while Spending is the filter', gateOf(filtered?.success) && filtered.item?.origin === 'agent', filtered);
    check('…the Agents chip counts it IN PLACE (same node), still inactive', verdictOf(await waitFor(`(() => { const c = document.querySelector('${chipSel('agent')}'); return !!c && c === window.__chip17.find((x) => x.dataset.origin === 'agent') && c.querySelector('.ut-chip-n').textContent === ${JSON.stringify(String(agentN.length + 1))} && !c.classList.contains('on'); })()`, 5000)), await evalJs(chipsNow));
    const x17c = await evalJs(`(() => { const row = document.querySelector('${P} .ut-notice-group[data-origin="agent"] > .ut-item[data-id=${JSON.stringify(filtered.item.id)}]'); const g = ${groupsNow}; const act = [...document.querySelectorAll('${P} .ut-groups .ut-item')]; return { row: !!row, rowHidden: !!row && !row.getClientRects().length, onlySpend: g.every((x) => x.shown === (x.o === 'spend')), acts: act.length === window.__act17.length && act.every((r, i) => r === window.__act17[i]), ta: window.__ta16.isConnected && window.__ta16.value, nt: ${tabSpan('inbox', 'notice')} === window.__nt17 && window.__nt17.textContent }; })()`);
    check('…its row is in the (hidden) Agents group, only Spending still shows', gateOf(x17c.row) && gateOf(x17c.rowHidden) && verdictOf(x17c.onlySpend), x17c);
    check('…the ask rows and the typed reply box survived the broadcast (same nodes, same text)', gateOf(x17c.acts) && x17c.ta === 'typing while the board moves', x17c);
    check(`…and the Inbox tab's grey count ticked to ${openNotices.length + 1} in place (same span)`, x17c.nt === String(openNotices.length + 1), x17c);
    check('a click on the active Spending chip again = All', gateOf(await realClick(chipSel('spend'))) && verdictOf(await waitFor(`(() => { const g = ${groupsNow}; const c = ${chipsNow}; return g.every((x) => x.shown) && c.find((x) => x.o === 'all').on && localStorage.getItem('vibespace.ut-notice-filter') === 'all'; })()`, 3000)), await evalJs(`({ g: ${groupsNow}, c: ${chipsNow} })`));
  } catch (e) { check('⑰ ran to its end', false, e.message); }
  }

  // ── ⑱ THE TAB COUNTS (B-328d) ──
  console.log('⑱ the tab counts patch in place: a toast ticks Notifications, showing it clears; the tabs node is never rebuilt');
  {
  try {
    const P = '#user-todos-popup';
    const tabSpan = (tabId, k) => `document.querySelector('${P} > .ut-tabs > .ut-tab[data-tab="${tabId}"] > .ut-tab-n[data-n="${k}"]')`;
    const unread = `(() => { const s = ${tabSpan('history', 'unread')}; return s && getComputedStyle(s).display !== 'none' ? Number(s.textContent) : 0; })()`;
    await evalJs(`window.__tabs18 = document.querySelector('${P} > .ut-tabs'); window.__un18 = ${tabSpan('history', 'unread')}; window.__ac18 = ${tabSpan('inbox', 'action')}; true`);
    const u0 = await evalJs(unread);
    const a0 = Number(await evalJs(`window.__ac18.textContent || 0`));
    // lane foryou-folds: a band-5 ask files SILENTLY — no toast, the Notifications count unchanged; lane foryou-honest: the Inbox tab COUNTS it
    const quiet18 = await fileItem(token, { text: 'A plain ask moves only the list', urgency: 'normal' });
    await sleep(1500);
    check(`a band-5 ask files silently: no toast, the Notifications count unchanged (only bands 1–2 toast) — and the Inbox tab counts it (${a0} → ${a0 + 1}, the honest count)`, gateOf(quiet18?.success) && !(await evalJs(`[...document.querySelectorAll('.global-toast')].some((e) => e.textContent.includes('A plain ask moves only the list'))`)) && (await evalJs(unread)) === u0 && verdictOf(await waitFor(`Number(window.__ac18.textContent || 0) === ${a0 + 1}`, 3000)), { quiet18: !!quiet18?.success, u: await evalJs(unread), a: await evalJs(`window.__ac18.textContent`) });
    const ask18 = await fileItem(token, { text: 'A new ask makes a toast', urgency: 'urgent' });
    check('an URGENT ask is filed (band 1 — its arrival is a real toast: "For you · …")', gateOf(ask18?.success) && verdictOf(await waitFor(`[...document.querySelectorAll('.global-toast')].some((e) => e.textContent.includes('A new ask makes a toast'))`, 5000)), ask18);
    check(`the Notifications tab's unread count ticks ${u0} → ${u0 + 1} in place (same span, same tabs node)`, verdictOf(await waitFor(`${unread} === ${u0 + 1} && ${tabSpan('history', 'unread')} === window.__un18 && document.querySelector('${P} > .ut-tabs') === window.__tabs18`, 4000)), await evalJs(unread));
    check(`…and the Inbox tab's ask count ${a0 + 1} → ${a0 + 2} (same span)`, verdictOf(await waitFor(`${tabSpan('inbox', 'action')} === window.__ac18 && window.__ac18.textContent === ${JSON.stringify(String(a0 + 2))}`, 4000)), await evalJs(`window.__ac18.textContent`));
    const seen0 = Date.now();
    check('a real click on Notifications shows the history page with the toast on top', gateOf(await realClick(`${P} > .ut-tabs > .ut-tab[data-tab="history"]`)) && verdictOf(await waitFor(`(() => { const h = document.querySelector('${P} > .ut-hist'); return !!h && !document.querySelector('${P} > .ut-inbox') && (h.querySelector('.ut-hist-msg')?.textContent || '').includes('A new ask makes a toast'); })()`, 3000)));
    const x18 = await evalJs(`(() => { const tabs = document.querySelector('${P} > .ut-tabs'); const h = tabs.querySelector('.ut-tab[data-tab="history"]'); return { same: tabs === window.__tabs18 && ${tabSpan('history', 'unread')} === window.__un18, unread: ${unread}, on: h.classList.contains('on') && h.getAttribute('aria-pressed') === 'true', inboxOff: !tabs.querySelector('.ut-tab[data-tab="inbox"]').classList.contains('on'), seen: Number(localStorage.getItem('vibespace.ut-history-seen')) }; })()`);
    check('…the unread count is gone, the history tab .on, the tabs node never rebuilt, the last look stamped', gateOf(x18.same) && x18.unread === 0 && gateOf(x18.on) && gateOf(x18.inboxOff) && x18.seen >= seen0 - 2000, x18);
    const ask18b = await fileItem(token, { text: 'A toast while the history is read', urgency: 'urgent' });
    check('a toast while the page is being read lands on it and never counts as unread', gateOf(ask18b?.success) && gateOf(await waitFor(`(document.querySelector('${P} > .ut-hist .ut-hist-msg')?.textContent || '').includes('A toast while the history is read')`, 5000)) && (await evalJs(unread)) === 0, await evalJs(unread));
    check('back on Inbox: the page returns under the SAME tabs node', gateOf(await realClick(`${P} > .ut-tabs > .ut-tab[data-tab="inbox"]`)) && verdictOf(await waitFor(`!!document.querySelector('${P} > .ut-inbox .ut-notice-group') && document.querySelector('${P} > .ut-tabs') === window.__tabs18 && document.querySelector('${P} > .ut-tabs > .ut-tab[data-tab="inbox"]').classList.contains('on')`, 3000)));
    const after12Row = rowSel(after12.item.id);
    await evalJs(`document.querySelector(${JSON.stringify(after12Row + ' .ut-reply-btn')})?.click(); true`);
    check('…and the reply typed before the page switch comes back as the box\'s draft', verdictOf(await waitFor(`document.querySelector(${JSON.stringify(after12Row + ' .ut-reply textarea')})?.value === 'typing while the board moves'`, 3000)), await evalJs(`document.querySelector(${JSON.stringify(after12Row + ' .ut-reply textarea')})?.value`));
    console.log('⑱b the filter is per DEVICE: it survives a close and an open');
    const clickChip = (o) => realClick(`${P} .ut-chips > .ut-chip[data-origin="${o}"]`);
    check('a click on the Accounts and sign-ins chip', gateOf(await clickChip('login')) && verdictOf(await waitFor(`localStorage.getItem('vibespace.ut-notice-filter') === 'login'`, 3000)));
    await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
    await sleep(200);
    await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
    await openNotices();
    check('closed and reopened: only the Accounts and sign-ins group shows, its chip active', verdictOf(await waitFor(`(() => { const p = document.getElementById('user-todos-popup'); if (p.classList.contains('hidden')) return false; const gs = [...p.querySelectorAll('.ut-notice-group')]; return gs.length >= 4 && gs.every((g) => (getComputedStyle(g).display !== 'none') === (g.dataset.origin === 'login')) && p.querySelector('.ut-chip[data-origin="login"]').classList.contains('on'); })()`, 3000)),
      await evalJs(`[...document.querySelectorAll('#user-todos-popup .ut-notice-group')].map((g) => [g.dataset.origin, getComputedStyle(g).display])`));
    check('(back to All)', gateOf(await clickChip('all')) && verdictOf(await waitFor(`localStorage.getItem('vibespace.ut-notice-filter') === 'all' && [...document.querySelectorAll('#user-todos-popup .ut-notice-group')].every((g) => getComputedStyle(g).display !== 'none')`, 3000)));
  } catch (e) { check('⑱ ran to its end', false, e.message); }
  }

  // ── ⑱c THE HELD FILTER (r2, the verifier's S5) ──
  console.log('⑱c the filter in force is HELD per open: a stored choice absent at open becomes All (stored too), and a notice of that origin ARRIVING keeps every group shown');
  {
  try {
    const P = '#user-todos-popup';
    const LOGIN = 'ut-10910000a1';
    const shownNow = `Object.fromEntries([...document.querySelectorAll('${P} .ut-notices > .ut-notice-groups > .ut-notice-group')].map((g) => [g.dataset.origin, getComputedStyle(g).display !== 'none']))`;
    const orderNow = `[...document.querySelectorAll('${P} .ut-notices > .ut-notice-groups > .ut-notice-group')].map((g) => g.dataset.origin)`;
    const onNow = `[...document.querySelectorAll('${P} .ut-chips > .ut-chip.on')].map((c) => c.dataset.origin)`;
    const state = `({ shown: ${shownNow}, order: ${orderNow}, on: ${onNow}, stored: localStorage.getItem('vibespace.ut-notice-filter') })`;
    // another device's action: the panel's own cookie route (auth off in the scratch server)
    const setStatus = async (id, status) => (await fetch(`http://127.0.0.1:${PORT}/api/user-todos/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })).json();
    check('(the panel is open on All)', verdictOf(await evalJs(`!document.getElementById('user-todos-popup').classList.contains('hidden') && JSON.stringify(${onNow}) === '["all"]'`)), await evalJs(state));
    await openNotices();
    check('a real click on the Accounts and sign-ins chip: the device stores login', gateOf(await realClick(`${P} .ut-chips > .ut-chip[data-origin="login"]`)) && verdictOf(await waitFor(`localStorage.getItem('vibespace.ut-notice-filter') === 'login'`, 3000)), await evalJs(state));
    const d = await setStatus(LOGIN, 'dismissed');
    check('the only login notice is dismissed elsewhere (POST /api/user-todos/:id) — its row resolves in place, the chip at 0', gateOf(d?.success) && d.item?.status === 'dismissed' && verdictOf(await waitFor(`document.querySelector('${P} .ut-chip[data-origin="login"] > .ut-chip-n')?.textContent === '0'`, 4000)), d);
    await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
    await sleep(200);
    await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
    await openNotices();
    check('closed and reopened: no login group (a resolved row is not in an open\'s layout), every group shown, All the active chip — and the device now STORES all (the strip and the store agree; r1 left login stored)',
      verdictOf(await waitFor(`(() => { if (document.getElementById('user-todos-popup').classList.contains('hidden')) return false; const s = ${state}; return !('login' in s.shown) && s.order.length >= 3 && Object.values(s.shown).every(Boolean) && JSON.stringify(s.on) === '["all"]' && s.stored === 'all'; })()`, 3000)), await evalJs(state));
    await evalJs(`window.__g18c = Object.fromEntries([...document.querySelectorAll('${P} .ut-notice-group')].map((g) => [g.dataset.origin, g])); window.__o18c = ${orderNow}; true`);
    const r = await setStatus(LOGIN, 'open');
    check('the login notice is reopened elsewhere (a notice of the formerly chosen origin ARRIVES by broadcast)', gateOf(r?.success) && r.item?.status === 'open', r);
    check('…its group APPENDS and EVERY group stays shown: All is still the active chip, login is not — nothing was clicked',
      verdictOf(await waitFor(`(() => { const s = ${state}; return s.shown.login === true && Object.values(s.shown).every(Boolean) && JSON.stringify(s.on) === '["all"]' && s.stored === 'all' && !!document.querySelector('${P} .ut-notice-group[data-origin="login"] > .ut-item[data-id="${LOGIN}"]'); })()`, 4000)), await evalJs(state));
    const x18c = await evalJs(`(() => { const now = [...document.querySelectorAll('${P} .ut-notice-group')]; return { order: now.map((g) => g.dataset.origin), same: window.__o18c.every((o) => window.__g18c[o] && window.__g18c[o].isConnected && now.includes(window.__g18c[o])) }; })()`);
    check('…the groups already drawn keep their nodes and slots, login joins at the END', gateOf(x18c.same) && JSON.stringify(x18c.order) === JSON.stringify([...await evalJs('window.__o18c'), 'login']), x18c);
  } catch (e) { check('⑱c ran to its end', false, e.message); }
  }

  // ── ⑲ negative control for ⑰ ──
  console.log('⑲ negative control: noticeGroups\' filter is what hides the other groups');
  {
    const src = fs.readFileSync(path.join(repo, 'src/lib/user-todos-layout.js'), 'utf8');
    const FILTER = "shown: f === 'all' || f === origin";
    check('the PURE module carries the filter the panel hides by', gateOf(src.includes(FILTER)) && verdictOf(fs.readFileSync(path.join(repo, 'src/lib/user-todos-panel.js'), 'utf8').includes("const disp = g.shown ? '' : 'none';")));
    const MUT = mutantCopies('inbox-reply-ui-19', repo); // outside the checkout (§51), as ⑭
    const realF = MUT.write('src/lib/user-todos-layout.js', src, 'real', { same: true });
    const patchedF = MUT.write('src/lib/user-todos-layout.js', editAnchor(src, FILTER, 'shown: true', "src/lib/user-todos-layout.js", 'join'), 'patched');
    for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 2, label: '⑲ ' })) check(row.name, verdictOf(row.pass), row.detail);
    {
      const real = await import(realF);
      const patched = await import(patchedF);
      const notices = (await storeNow()).open.filter((i) => i.kind === 'notice').map((item) => ({ item, resolved: false }));
      const shownOf = (m) => m.noticeGroups(notices, 'spend').filter((g) => g.shown).map((g) => g.origin);
      check('the real filter shows the Spending group only', JSON.stringify(shownOf(real)) === JSON.stringify(['spend']), shownOf(real));
      check('a patched copy that ignores the filter shows every group — ⑰ can go red', shownOf(patched).length >= 4, shownOf(patched));
    }
  }

  // ── ⑦ negative control ──
  console.log('⑦ negative control');
  const x7 = await evalJs(`new Promise((res) => { const d = document.createElement('div'); d.className = 'ut-item'; d.innerHTML = '<div class="ut-text">' + ${JSON.stringify(HOSTILE_TITLE)} + '</div>'; document.body.appendChild(d); setTimeout(() => { const v = window.__xss; d.remove(); res(v); }, 800); })`);
  check('a patched renderer copy that assigns innerHTML = the raw title DOES run it (window.__xss === 1) — ① can go red', x7 === 1, x7);
  // lane app-page-csp: the planted handler is what the app page's report-only policy exists for — it REPORTS it (the enforced
  // policy will block it); the suite takes that one report, so its zero-report teardown (scripts/scratch.mjs) judges the rest
  // lane chrome-156-drift: taken by the planted handler's OWN SAMPLE (src/app-csp.js 'report-sample' — a suite's hub keeps
  // it), so a product report with other code is never taken; Chrome ≤ 155 reports it once (when it compiles), Chrome 156
  // twice (also when its attribute is SET — measured, the same sample)
  const planted = await takeCspReports((r) => r.directive === 'script-src-attr' && r.blocked === 'inline' && r.sample === 'window.__xss=1' && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(r.document), { want: 2, ms: 3000 });
  check('…and the app page\'s report-only policy REPORTED the planted inline handler (script-src-attr inline, its sample the planted code — when it compiles; on Chrome 156 also when its attribute is set — the enforced policy blocks it)', planted.length >= 1 && planted.length <= 2, planted);
  check('no uncaught page exceptions on the desktop page', pageErrors.length === 0, pageErrors.slice(0, 3));

  // ── ⑳ THE FIRST SCREEN, MEASURED (lane foryou-folds, design q-044 decision 1) ──
  console.log('⑳ the first screen at 1280×800: ≤ 6 rows + every band head and fold head inside the popup, no scroll (production-shaped words)');
  const MEASURE = `(() => { const p = document.getElementById('user-todos-popup'); const pr = p.getBoundingClientRect(); const box = (el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top - pr.top), h: Math.round(r.height), inside: r.bottom <= pr.bottom + 0.5 && r.top >= pr.top - 0.5 }; };
    return { h: Math.round(pr.height), maxH: getComputedStyle(p).maxHeight, scrollTop: p.scrollTop, rows: [...p.querySelectorAll('.ut-bands .ut-item')].map(box), bars: [...p.querySelectorAll('.ut-bands .ut-band-bar')].map(box), folds: [...p.querySelectorAll('.ut-bands .ut-fold')].map((f) => ({ ...box(f), text: f.textContent })) }; })()`;
  const inside = (m) => m.scrollTop === 0 && m.rows.length >= 1 && m.rows.length <= 6 && [...m.rows, ...m.bars, ...m.folds].every((x) => x.inside);
  {
    // a clean slate: every open ask dismissed (the cookie route), then a production-SHAPED set filed through the agent route —
    // the words are invented at the measured lengths (ask text p50 ~100–150 / p90 ~240–300 characters, ~40 % CJK, a detail
    // on each, 2 of 8 with option chips)
    const ids0 = (await storeNow()).open.filter((i) => i.kind !== 'notice').map((i) => i.id);
    const rm = await (await fetch(`http://127.0.0.1:${PORT}/api/user-todos/resolve-many`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ids0, status: 'dismissed' }) })).json();
    check(`(the slate is cleared: ${ids0.length} open rows dismissed)`, !!rm && (verdictOf(rm.ok) || verdictOf(rm.success)), rm);
    const EN = 'Should the nightly export run against the staging bucket or the archive bucket? The staging one is faster but keeps only thirty days of history, ';
    const ZH = '要不要把夜间导出改到归档桶？暂存桶更快但只保留三十天，归档桶慢一些但不会丢历史记录，你决定后我就改配置并重跑一次。';
    const words = (n, k) => { let x = ''; let i = 0; while (x.length < n) x += (i++ + k) % 5 < 2 ? ZH : EN; return x.slice(0, n); };
    const LENS = [97, 147, 239, 120, 304, 180, 90, 260];
    await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (!p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`); // closed while the asks arrive (an arrival into an OPEN popup appends — the slot law)
    const filed20 = [];
    for (let k = 0; k < LENS.length; k++) filed20.push(await fileItem(token, { text: words(LENS[k], k), detail: words(LENS[(k + 3) % 8] + 50, k + 1), urgency: 'normal', ...(k === 1 || k === 4 ? { options: ['Run now', 'Wait for backup'] } : {}) }));
    check('8 production-shaped asks are filed (2 decisions with chips, 6 plain asks)', verdictOf(filed20.every((r) => r && r.success)), filed20.map((r) => r && r.error));
    // a FRESH open once the page holds all 8 (the broadcasts of the filings may trail the route's answers). The page's OWN copy
    // of the store is read BEFORE each open (lane chat-needs-you-card, acceptance round 3): the band counts read AFTER it
    // cannot tell a fresh open from one that landed among the broadcasts and appended the rest (the slot law — an arrival
    // into an open popup never opens a fold): under load that open drew 6, appended 2 and passed the counts — 8 rows, no fold
    const ids20 = JSON.stringify(filed20.map((r) => r && r.item && r.item.id).filter(Boolean));
    for (let k = 0; k < 20; k++) {
      await waitFor(`(() => { const o = new Set((app._inboxModel?.todos?.open || []).map((i) => i.id)); return ${ids20}.every((id) => o.has(id)); })()`, 10000);
      await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (!p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); document.getElementById('taskbar-user-todos').click(); return true; })()`);
      await sleep(300);
      if (await evalJs(`document.querySelector('#user-todos-popup .ut-band[data-band="5"] .ut-band-n')?.textContent === '6' && document.querySelector('#user-todos-popup .ut-band[data-band="4"] .ut-band-n')?.textContent === '2'`)) break;
    }
    await sleep(400);
    const m20 = await evalJs(MEASURE);
    check(`the desktop popup (max-height ${m20.maxH} — anchorFixedPopup's room above the taskbar) draws ${m20.rows.length} rows [${m20.rows.map((x) => x.h).join(', ')} px] and ${m20.bars.length} band heads + ${m20.folds.length} fold head(s), every one inside the popup at scrollTop 0`, m20.rows.length === 6 && verdictOf(inside(m20)), m20);
    check('…the band-5 fold names what it holds back ("2 more — expand")', verdictOf(m20.folds.some((f) => f.text === '2 more — expand')), m20.folds);
    await shot('ff-first-screen-desktop', '#user-todos-popup');
    // CONTROL: without the two-line preview the same six rows do NOT fit (the measured reason the preview exists)
    await evalJs(`(() => { const st = document.createElement('style'); st.id = 'x20-control'; st.textContent = '#user-todos-popup .ut-bands .ut-item > .ut-body > .ut-text { display: block !important; -webkit-line-clamp: none !important; overflow: visible !important; }'; document.head.appendChild(st); return true; })()`);
    await sleep(200);
    const m20c = await evalJs(MEASURE);
    await evalJs(`document.getElementById('x20-control')?.remove(); true`);
    check(`CONTROL: the whole words on every row ⇒ the same 6 rows run past the popup (rows [${m20c.rows.map((x) => x.h).join(', ')} px]) — the fit is the preview's, not luck`, !inside(m20c), m20c.rows.map((x) => [x.top, x.h, x.inside]));
    // the preview opens in place: 「▸ 详情」 shows the whole words (and the detail) of THAT row only
    const firstAsk = filed20[4].item.id;   // the 304-character decision
    const h0 = await evalJs(`document.querySelector(${JSON.stringify(rowSel(firstAsk) + ' .ut-text')}).getBoundingClientRect().height`);
    await evalJs(`document.querySelector(${JSON.stringify(rowSel(firstAsk) + ' .ut-detail-exp')}).open = true; true`);
    await sleep(150);
    const h1 = await evalJs(`document.querySelector(${JSON.stringify(rowSel(firstAsk) + ' .ut-text')}).getBoundingClientRect().height`);
    check(`the row's 「▸ detail」 opens its WHOLE words in place (${Math.round(h0)} → ${Math.round(h1)} px)`, h1 > h0 * 1.5, { h0, h1 });
    await evalJs(`document.querySelector(${JSON.stringify(rowSel(firstAsk) + ' .ut-detail-exp')}).open = false; true`);
  }

  // ── ⑥ the phone sheet ──
  console.log('⑥ the phone sheet (375×812 — the same list inside the sheet)');
  const phoneAsk = await fileItem(token, { text: 'Phone ask', urgency: 'high', options: ['Yes', 'No'] });
  check('a phone-sized item is filed', verdictOf(phoneAsk?.success), phoneAsk);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await waitApp();
  await sleep(1200);
  check('the page is a phone (app.isMobile, the nav inbox button present)', verdictOf(await evalJs(`app.isMobile && !!document.getElementById('mobile-nav-todos')`)));
  // lane foryou-honest: the nav badge on a phone opens its first-screen PAGE (one surface) — the sheet is reached through its own
  // door (the taskbar's, hidden on a phone: the page with no row to show falls back to it); the rows are the page's rows
  await evalJs(`document.getElementById('taskbar-user-todos').click(); true`);
  const phoneSel = rowSel(phoneAsk.item.id);
  check('the sheet opens on the phone listing the phone item', verdictOf(await waitFor(`!document.getElementById('user-todos-popup').classList.contains('hidden') && !!document.querySelector(${JSON.stringify(phoneSel)})`, 6000)));
  await sleep(400);
  const m6 = await evalJs(MEASURE);
  check(`⑳ the 375×812 sheet draws the SAME first screen: ${m6.rows.length} rows [${m6.rows.map((x) => x.h).join(', ')} px] + every band / fold head inside the sheet at scrollTop 0`, m6.rows.length === 6 && verdictOf(inside(m6)), m6);
  await shot('ff-first-screen-phone', '#user-todos-popup');
  await waitFor(`!!document.querySelector(${JSON.stringify(phoneSel + ' .ut-reply-btn')}) && !document.querySelector(${JSON.stringify(phoneSel + ' .ut-reply-btn')}).disabled`, 8000);
  await evalJs(`document.querySelector(${JSON.stringify(phoneSel + ' > .ut-body > .ut-text')}).click(); true`); // lane foryou-honest: a touch screen's row is FOLDED — the tap opens it (its verbs, its chips) before Reply
  await evalJs(`document.querySelector(${JSON.stringify(phoneSel + ' .ut-reply-btn')}).click(); true`);
  check('the same reply box opens on the phone', verdictOf(await waitFor(`!!document.querySelector(${JSON.stringify(phoneSel + ' .ut-reply textarea')})`, 3000)));
  const sizes = await evalJs(`[...document.querySelectorAll('#user-todos-popup .ut-opt, #user-todos-popup .ut-reply-btn, #user-todos-popup .ut-act, #user-todos-popup .ut-reply textarea')].filter((el) => el.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return { c: el.className.split(' ').pop(), w: Math.round(r.width), h: Math.round(r.height) }; })`);
  check(`every .ut-opt / .ut-reply-btn / .ut-act / the reply textarea is ≥ 36 px tall, the buttons ≥ 36 wide (${sizes.length} targets)`, sizes.length >= 8 && gateOf(sizes.every((s) => s.h >= 36)) && verdictOf(sizes.filter((s) => s.c !== 'ut-opt' && s.c !== 'ut-reply-input').every((s) => s.w >= 36)), sizes);
  // B-328d on the phone: the same chip strip + origin groups, the chips ≥ 36 px, the tab counts (lane foryou-folds: one tap on the notices' head opens them)
  check('the notices open with one tap on their head', verdictOf(await openNotices()));
  const phone17 = await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); const chips = [...p.querySelectorAll('.ut-chips > .ut-chip')].filter((c) => c.getClientRects().length).map((c) => ({ o: c.dataset.origin, h: Math.round(c.getBoundingClientRect().height) })); const tabs = [...p.querySelectorAll('.ut-tabs > .ut-tab')].map((b) => ({ t: b.dataset.tab, h: Math.round(b.getBoundingClientRect().height), n: [...b.querySelectorAll('.ut-tab-n')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.textContent) })); return { chips, groups: [...p.querySelectorAll('.ut-notice-group')].map((g) => g.dataset.origin), tabs }; })()`);
  check(`the phone sheet carries the chip strip (${phone17.chips.length} chips, each ≥ 36 px) and the four origin groups`, phone17.chips.length >= 5 && phone17.chips[0].o === 'all' && gateOf(phone17.chips.every((c) => c.h >= 36)) && verdictOf(['spend', 'login', 'channels', 'agent'].every((o) => phone17.groups.includes(o))), phone17);
  check('…and both tabs (≥ 36 px) carry their counts', phone17.tabs.length === 2 && gateOf(phone17.tabs.every((b) => b.h >= 36)) && phone17.tabs[0].n.length >= 1, phone17.tabs);
  await evalJs(`document.querySelector('#user-todos-popup .ut-notices')?.scrollIntoView({ block: 'start' }); true`);
  await shot('b328d-phone-sheet');
  await evalJs(`document.querySelector(${JSON.stringify(phoneSel + ' .ut-reply textarea')}).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); true`);
  await sleep(150);
  check('Escape inside the box FOLDS the box and the sheet stays open', verdictOf(await evalJs(`!document.querySelector(${JSON.stringify(phoneSel + ' .ut-reply')}) && !document.getElementById('user-todos-popup').classList.contains('hidden')`)));
  await evalJs(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); true`);
  await sleep(150);
  check('the next Escape closes the sheet', verdictOf(await evalJs(`document.getElementById('user-todos-popup').classList.contains('hidden')`)));
  check('no uncaught page exceptions on the phone', pageErrors.length === 0, pageErrors.slice(0, 3));

  // ── ㉑ A REPLY TO A CONVERSATION THAT ENDED REOPENS IT (lane inbox-reply-dead-session, userW inc-mvfuzlom-nwav) ──
  // last, on the desktop again: the stopped fixture's own item (nothing after this needs it stopped) — the note in
  // zh / ja / en on a real page, then 重新打开并发送 for real: the conversation resumes behind the REAL create path, its
  // window opens, and the stub (resumed: it echoes --resume's id) records the reply as its FIRST input
  console.log('㉑ a reply to a conversation that ENDED: the box says so (zh / ja / en), its send reopens it with the reply as its first message');
  {
    const UA0 = (await cdp('Browser.getVersion')).userAgent;
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: false });
    await cdp('Emulation.setEmulatedMedia', { features: [] });
    await cdp('Emulation.setUserAgentOverride', { userAgent: UA0 });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const tableOf = (lang) => { const src = fs.readFileSync(path.join(repo, `src/lib/i18n-${lang}.js`), 'utf8'); const m = src.match(new RegExp('\\n  ' + JSON.stringify(REPLY_WHY_ENDED).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': ("(?:[^"\\\\]|\\\\.)*"),')); const b = src.match(/\n  "Reopen and send": ("(?:[^"\\]|\\.)*"),/); return { note: m ? JSON.parse(m[1]) : null, send: b ? JSON.parse(b[1]) : null }; };
    const WORDS = { en: { note: REPLY_WHY_ENDED, send: 'Reopen and send' }, zh: tableOf('zh'), ja: tableOf('ja') };
    check('the zh words are the brief\'s own: 「这个对话已结束；发送会重新打开它并把这条回复作为第一条消息」 · 「重新打开并发送」', WORDS.zh.note === '这个对话已结束；发送会重新打开它并把这条回复作为第一条消息' && WORDS.zh.send === '重新打开并发送' && !!WORDS.ja.note && !!WORDS.ja.send, WORDS);
    const hostileSel = rowSel(HOSTILE_ID);
    // an earlier leg resolved the stopped fixture's item (a band's 「全部标为已看」): the owner's own ↺ Reopen brings it back open
    const was = [...(await storeNow()).resolved, ...(await storeNow()).open].find((i) => i.id === HOSTILE_ID);
    if (was && was.status !== 'open') await fetch(`http://127.0.0.1:${PORT}/api/user-todos/${HOSTILE_ID}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'open' }) });
    check(`(the stopped fixture's item is OPEN for this leg — it was ${was ? was.status + (was.resolvedBy ? ' by ' + was.resolvedBy : '') : 'missing'}; reopened by the owner's ↺ if needed)`, verdictOf((await storeNow()).open.some((i) => i.id === HOSTILE_ID)));
    const openBoxOn = async () => {
      await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (!p || p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return true; })()`);
      // the row may sit in its band's fold by now (every earlier leg filed asks): open the folds that hold rows back, one by one
      await waitFor(`!!document.querySelector('#user-todos-popup .ut-bands')`, 8000);
      for (let k = 0; k < 6 && !(await evalJs(`!!document.querySelector(${JSON.stringify(hostileSel + ' .ut-reply-btn')})`)); k++) {
        const opened = await evalJs(`(() => { const f = [...document.querySelectorAll('#user-todos-popup .ut-fold[data-state="folded"]')].find((x) => !x.disabled); if (!f) return false; f.click(); return true; })()`);
        if (!opened) break;
        await sleep(300);
      }
      if (!(await waitFor(`!!document.querySelector(${JSON.stringify(hostileSel + ' .ut-reply-btn')})`, 8000))) return { missing: await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); return { hidden: !p || p.classList.contains('hidden'), mobile: !!(window.app && app.isMobile), w: innerWidth, rows: [...document.querySelectorAll('#user-todos-popup .ut-item')].map((r) => r.dataset.id).slice(0, 40), row: !!document.querySelector(${JSON.stringify(hostileSel)}), folds: [...document.querySelectorAll('#user-todos-popup .ut-fold')].map((f) => f.dataset.state + ':' + f.disabled + ':' + f.textContent) }; })()`), store: (await storeNow()).open.some((i) => i.id === HOSTILE_ID) };
      await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(hostileSel)}); if (!r.querySelector('.ut-reply')) r.querySelector('.ut-reply-btn').click(); return true; })()`);
      await waitFor(`!!document.querySelector(${JSON.stringify(hostileSel + ' .ut-reply textarea')})`, 3000);
      return evalJs(`(() => { const r = document.querySelector(${JSON.stringify(hostileSel)}); const n = r.querySelector('.ut-reply-why'); const s = r.querySelector('.ut-reply-send'); const ta = r.querySelector('.ut-reply textarea'); return { note: n && n.textContent, shown: !!n && n.style.display !== 'none' && n.getClientRects().length > 0, above: !!n && !!ta && n.getBoundingClientRect().bottom <= ta.getBoundingClientRect().top + 1, send: s && (s.querySelector('.ut-reply-send-label') || {}).textContent, sendDisabled: s && s.disabled, taDisabled: ta && ta.disabled, btnDisabled: r.querySelector('.ut-reply-btn').disabled }; })()`);
    };
    for (const lang of ['zh', 'ja', 'en']) {
      await evalJs(`(() => { ${lang === 'en' ? "localStorage.removeItem('vibespace.lang')" : `localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)})`}; return true; })()`);
      await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
      await waitApp();
      await sleep(1200);
      const b = await openBoxOn();
      const w = WORDS[lang];
      check(`${lang}: the box on the ended conversation is TYPEABLE (no control disabled), its note ABOVE it says 「${w.note}」, its send reads 「${w.send}」`, !!b && b.note === w.note && gateOf(b.shown) && gateOf(b.above) && b.send === w.send && b.taDisabled === false && b.sendDisabled === false && b.btnDisabled === false, b);
    }
    // en: a REAL click into the box, real typing, Enter — 重新打开并发送
    const taSel = hostileSel + ' .ut-reply textarea';
    check('a REAL click into the ended conversation\'s box focuses it (the incident\'s ten presses landed on a disabled box)', gateOf(await realClick(taSel)) && verdictOf(await waitFor(`document.activeElement === document.querySelector(${JSON.stringify(taSel)})`, 2000)));
    const REOPEN_REPLY = 'reopen it and carry on — from the tray';
    await cdp('Input.insertText', { text: REOPEN_REPLY });
    check('…and the typed words land in it', (await evalJs(`document.querySelector(${JSON.stringify(taSel)}).value`)) === REOPEN_REPLY);
    const resumedLog = path.join(stubDir, `stdin-${STOPPED_SID}.ndjson`);
    await pressEnter();
    const t0 = Date.now();
    let firstUser = null;
    while (Date.now() - t0 < 30000 && !firstUser) {
      if (fs.existsSync(resumedLog)) { for (const l of fs.readFileSync(resumedLog, 'utf8').split('\n').filter(Boolean)) { let m = null; try { m = JSON.parse(l); } catch { } if (m && m.type === 'user') { const c = m.message && m.message.content; firstUser = typeof c === 'string' ? c : Array.isArray(c) ? c.map((x) => x.text || '').join('') : ''; break; } } }
      if (!firstUser) await sleep(200);
    }
    check(`within 30 s the RESUMED conversation's CLI (--resume ${STOPPED_SID.slice(0, 8)}…) reads the reply as its FIRST user input: [For you reply #${HOSTILE_ID}] … ${REOPEN_REPLY}`, !!firstUser && gateOf(firstUser.startsWith(`[For you reply #${HOSTILE_ID}]`)) && verdictOf(firstUser.endsWith('\n\n' + REOPEN_REPLY)), (firstUser || '(none)').slice(0, 300));
    const live = await evalJs(`fetch('/api/active').then((r) => r.json()).then((j) => (Array.isArray(j) ? j : j.sessions || []).filter((s) => s.backendSessionId === ${JSON.stringify(STOPPED_SID)}).map((s) => s.id))`);
    check('the conversation is LIVE again under ONE session (the resume road: the same conversation id, never a fresh one)', gateOf(Array.isArray(live)) && live.length === 1, live);
    const wid = live && live[0];
    check('its conversation window OPENS on this page and shows the reply as a user message', verdictOf(await waitFor(`(() => { const v = [...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(wid)}); const el = v && (v.container || v.el || v.root); return !!v && !!document.querySelector('.chat-view') && [...document.querySelectorAll('.chat-view')].some((cv) => (cv.textContent || '').includes(${JSON.stringify(REOPEN_REPLY)})); })()`, 15000)));
    check('the toast says it: "Reopened the conversation and sent your reply"', verdictOf(await waitFor(`[...document.querySelectorAll('#global-toasts .global-toast')].some((e) => (e.textContent || '').includes('Reopened the conversation and sent your reply'))`, 5000)));
    const store21 = await storeNow();
    check('the item is resolved by the reply (the reply kept on it)', verdictOf(store21.resolved.some((i) => i.id === HOSTILE_ID && i.resolvedBy === 'reply' && i.reply && i.reply.text === REOPEN_REPLY)), store21.resolved.find((i) => i.id === HOSTILE_ID));
    check('no uncaught page exceptions through the reopen', pageErrors.length === 0, pageErrors.slice(0, 3));
    try { if (wid) liveWs.send(JSON.stringify({ type: 'kill', sessionId: wid })); } catch {}
  }

  // ── ㉒ A PRESS SAYS WHAT IT SAW (主开发 r10866 / r10869, lane card-door-in-chat) ──
  // a page that did not repaint (a phone that wakes, a tab not redrawn) presses on the copy its row DREW: every door is asked with
  // that copy's digest and refuses an item that moved since — nothing changed, sent or applied — and the row says ONE line in its
  // place. Each door: the stale press refused, then its control (the item as it stands) landing; then the SAME scenarios on TODAY's
  // road (a patched bundle that sends no digest — RED A; today's panel, whose chip reads its label off the list at the press — RED B)
  // land on the refiled item: the legs can go red.
  console.log('㉒ a press says what it saw: every For-you door refuses a press on an item that moved since its row drew it (and its RED on today\'s road)');
  {
    const S = (x) => JSON.stringify(x);
    const MOVED = 'This changed since you looked — nothing was done; read it again';
    const itemOf = async (id) => { const s = await storeNow(); return s.open.find((i) => i.id === id) || s.resolved.find((i) => i.id === id) || null; };
    const post = async (url, body) => (await fetch(`http://127.0.0.1:${PORT}${url}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
    const clearTray = async () => { const s = await storeNow(); const ids = s.open.map((i) => i.id); for (let k = 0; k < ids.length; k += 200) await post('/api/user-todos/resolve-many', { ids: ids.slice(k, k + 200), status: 'dismissed' }); };
    // THE STALE PAGE: the page keeps back the store's broadcasts (its row stays as it was drawn) while the item is refiled on the hub
    const HOLD = `(() => { const w = app.ws; if (!w.__d0) { w.__d0 = w._dispatch.bind(w); w._dispatch = (d) => { if (window.__hold && d && d.type === 'user-todos-updated') return; w.__d0(d); }; } window.__hold = true; return true; })()`;
    const RELEASE = `(() => { window.__hold = false; return true; })()`;
    const openTray = async () => { if (await evalJs(`document.getElementById('user-todos-popup').classList.contains('hidden') === false`)) return true; await evalJs(`document.getElementById('taskbar-user-todos').click(); true`); return waitFor(`document.getElementById('user-todos-popup').classList.contains('hidden') === false`, 5000); };
    const rowReady = (id, extra = '') => waitFor(`(() => { const r = document.querySelector(${S(rowSel(id))}); return !!r && !!r.dataset.shown${extra ? ` && !!r.querySelector(${S(extra)})` : ''}; })()`, 8000);
    const click = (sel) => evalJs(`(() => { const e = document.querySelector(${S(sel)}); if (!e) return false; e.click(); return true; })()`);
    const lineOn = (id) => waitFor(`((document.querySelector(${S(rowSel(id) + ' .ut-moved')}) || {}).textContent || '') === ${S(MOVED)}`, 6000);
    const rowSays = (id, w) => waitFor(`((document.querySelector(${S(rowSel(id))}) || {}).textContent || '').includes(${S(w)})`, 6000);
    // r11006 R6: every scenario reads its press's OWN answer (a tap on the page's writes), never a clock — a slow page waits, it never reads «not landed»
    const TAP = `(() => { if (window.__tap22) return true; window.__tap22 = []; const f0 = window.fetch; window.fetch = function (u, o) { const p = f0.apply(this, arguments); if (o && o.method && o.method !== 'GET') { const rec = { url: String(u), done: false }; window.__tap22.push(rec); p.then(() => { rec.done = true; }, () => { rec.done = true; }); } return p; }; return true; })()`;
    const tapAt = () => evalJs('(window.__tap22 || []).length');
    const answered = (part, from) => waitFor(`(window.__tap22 || []).slice(${from}).some((r) => r.url.includes(${S(part)}) && r.done)`, 12000);
    const statusOf = async (id) => ((await itemOf(id)) || {}).status;
    const boot = async () => { await evalJs(RELEASE).catch(() => {}); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await waitApp(); await sleep(1200); await evalJs(TAP); return openTray(); };
    const pageJson = (url, method, body) => evalJs(`fetch(${S(url)}, { method: ${S(method)}, headers: { 'Content-Type': 'application/json' }, body: ${S(JSON.stringify(body))} }).then((r) => r.json()).catch((e) => ({ error: String(e) }))`);
    const getUse = (pid) => evalJs(`fetch(${S('/api/browser/profiles/' + encodeURIComponent(pid) + '/use')}).then((r) => r.json())`);
    const mineIn = (u) => !!(u && u.use && u.use.mode === 'only' && (u.use.who || []).some((w) => w.kind === 'session' && w.sessionId === sid));
    const lastFrame = () => { const f = stdinFrames(); return f.length ? f[f.length - 1] : ''; };
    // ONE SCENARIO per door — `today`: the press is expected to LAND on the refiled item (the RED); else refused, then its control lands
    const D = {};
    D.done = async (tag, today) => {
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const id = (await fileItem(token, { text: `S22${tag} ship the patch now?`, detail: 'the build is green', urgency: 'high' })).item.id;
      await rowReady(id, '.ut-done');
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} ship the patch now?`, detail: 'NEW: the build went red — roll back?', urgency: 'high' });
      await sleep(400);
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-done');
      const ans = await answered('/api/user-todos/' + id, t0); const st = await statusOf(id);
      if (today) return { id, pressed, ans, landed: st === 'done' };
      const line = await lineOn(id), words = await rowSays(id, 'NEW: the build went red');
      await evalJs(RELEASE);
      const ctl = await click(rowSel(id) + ' .ut-done');
      const ok2 = await waitFor(`fetch('/api/user-todos').then((r) => r.json()).then((d) => d.todos.resolved.some((i) => i.id === ${S(id)} && i.status === 'done'))`, 6000);
      return { id, pressed, refused: st === 'open', line, words, control: ctl && ok2 };
    };
    D.undo = async (id, today) => {   // the ✓'s Undo toast: another client re-stamped the item since (done → dismissed); the Undo carries what ITS press left
      // the ✓'s toast is up and its own read of the item as the ✓ left it (the Undo's digest) has landed BEFORE the other client acts
      const toast = await waitFor(`[...document.querySelectorAll('#global-toasts .global-toast button')].some((x) => x.textContent.trim() === 'Undo')`, 6000);
      await sleep(1500);
      await post('/api/user-todos/resolve-many', { ids: [id], status: 'dismissed' });
      await sleep(500);
      const t0 = await tapAt();
      const pressed = await evalJs(`(() => { const b = [...document.querySelectorAll('#global-toasts .global-toast button')].reverse().find((x) => x.textContent.trim() === 'Undo'); if (!b) return false; b.click(); return true; })()`);
      await answered('/api/user-todos/' + id, t0);
      const st = await statusOf(id);
      return today ? { toast, pressed, landed: st === 'open' } : { toast, pressed, refused: st === 'dismissed' };
    };
    D.dismiss = async (tag, today) => {
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const id = (await fileItem(token, { text: `S22${tag} drop the cache?`, detail: 'it is 2 GB', urgency: 'high' })).item.id;
      const ready = await rowReady(id, '.ut-dismiss');
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} drop the cache?`, detail: 'NEW: it holds the only copy of the logs', urgency: 'high' });
      await sleep(400);
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-dismiss');
      await answered('/api/user-todos/' + id, t0);
      const st = await statusOf(id);
      if (today) return { id, ready, pressed, landed: st === 'dismissed' };
      const line = await lineOn(id);
      await evalJs(RELEASE);
      return { id, pressed, refused: st === 'open', line };
    };
    D.reopen = async (tag, today) => {   // a resolved row's ↺: another client re-stamped it since (done → dismissed)
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const id = (await fileItem(token, { text: `S22${tag} rotate the key?`, urgency: 'high' })).item.id;
      const ready = await rowReady(id, '.ut-done');
      await click(rowSel(id) + ' .ut-done');
      const ready2 = await rowReady(id, '.ut-reopen');
      await sleep(400);
      await evalJs(HOLD);
      await post('/api/user-todos/resolve-many', { ids: [id], status: 'dismissed' });
      await sleep(400);
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-reopen');
      await answered('/api/user-todos/' + id, t0);
      const st = await statusOf(id);
      await evalJs(RELEASE);
      return today ? { id, ready, ready2, pressed, landed: st === 'open' } : { id, ready, ready2, pressed, refused: st === 'dismissed' };
    };
    D.reply = async (tag, today) => {
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const id = (await fileItem(token, { text: `S22${tag} which region?`, detail: 'eu or us', urgency: 'high' })).item.id;
      await rowReady(id, '.ut-reply-btn');
      await click(rowSel(id) + ' .ut-reply-btn');
      await waitFor(`!!document.querySelector(${S(rowSel(id) + ' .ut-reply textarea')})`, 4000);
      const WORDS = `S22${tag} eu, please`;
      await evalJs(`(() => { const ta = document.querySelector(${S(rowSel(id) + ' .ut-reply textarea')}); ta.focus(); ta.value = ${S(WORDS)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} which region?`, detail: 'NEW: eu is closed — us or asia?', urgency: 'high' });
      await sleep(400);
      const before = stdinFrames().length;
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-reply-send');
      await answered('/reply', t0);
      const sent = today ? await waitFrames(before + 1, 6000) : stdinFrames().length > before;   // the hub types the frame BEFORE it answers
      if (today) return { id, pressed, landed: sent };
      const line = await lineOn(id), kept = (await evalJs(`(document.querySelector(${S(rowSel(id) + ' .ut-reply textarea')}) || {}).value || ''`)) === WORDS;
      await evalJs(RELEASE);
      // 主开发 r11159 — THE CONTROL WAITS ON ITS FACT (bounded): the line can be drawn by any repaint (a session's status) from the copy
      // as it WAS, before the list read again lands — a press then carries the old stamp and is refused again. So the control waits until
      // the row's stamp IS the store's digest of the item as it stands and its send is free, then reads its own press's answer
      const fresh = await waitFor(`fetch('/api/user-todos').then((r) => r.json()).then((d) => { const it = (d.todos.open || []).find((i) => i.id === ${S(id)}); const row = document.querySelector(${S(rowSel(id))}); const b = row && row.querySelector('.ut-reply-send'); return !!it && !!row && row.dataset.shown === it.rowShown && !!b && b.getAttribute('aria-busy') !== 'true'; })`, 10000);
      const t1 = await tapAt(); const ctl = await click(rowSel(id) + ' .ut-reply-send');
      const ans = ctl && await answered('/reply', t1);
      const got = !!ans && await waitFrames(before + 1, 8000) && lastFrame().endsWith(WORDS);   // the hub types the frame before it answers; the stub logs it a moment later
      return { id, pressed, refused: !sent, line, kept, fresh, control: got };
    };
    // the chip: the page HOLDS the refiled item in its list but has not repainted (the list changed, no draw) — the person sees Alpha
    D.chip = async (tag, today) => {
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const id = (await fileItem(token, { text: `S22${tag} which build?`, urgency: 'high', options: ['Alpha', 'Beta'] })).item.id;
      await rowReady(id, '.ut-opt');
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} which build?`, urgency: 'high', options: ['Gamma', 'Delta'] });
      await sleep(400);
      const swapped = await evalJs(`(async () => { const d = await (await fetch('/api/user-todos')).json(); const nw = d.todos.open.find((i) => i.id === ${S(id)}); const t = app._inboxModel.todos; const k = t.open.findIndex((i) => i.id === ${S(id)}); if (k < 0 || !nw) return false; t.open[k] = nw; return true; })()`);
      const shown = await evalJs(`[...document.querySelectorAll(${S(rowSel(id) + ' .ut-opt')})].map((c) => c.textContent.trim())`);
      const before = stdinFrames().length;
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-opt[data-idx="0"]');
      await answered('/reply', t0);
      if (today) await waitFrames(before + 1, 6000);
      const sent = stdinFrames().length > before ? lastFrame().split('\n\n').pop() : null;
      await evalJs(RELEASE);
      return { id, swapped, shown, pressed, sent, refused: sent === null, line: today ? false : await lineOn(id) };
    };
    // a LOWER (no «until») of one ceiling under its default, proposed, then proposed again lower — each run its own ceiling (a lowered
    // one would make the next run's first proposal a raise, which needs an «until»)
    D.setting = async (tag, today, { KEY, hi, lo }) => {
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const id = (await fileItem(token, { text: `S22${tag} lower the ceiling`, urgency: 'high', propose: `${KEY}=${hi}` })).item.id;
      const ready = await rowReady(id, '.ut-action-setting');
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} lower the ceiling`, urgency: 'high', propose: `${KEY}=${lo}` });
      await sleep(1000);   // the press arm (ARM_MS 700): the button sat still
      const before = stdinFrames().length;
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-action-setting');
      await answered('/api/setting-holds/press', t0);
      if (today) { await answered('/reply', t0); await waitFrames(before + 1, 6000); }
      const f = stdinFrames().length > before ? lastFrame() : '';
      if (today) return { id, ready, pressed, landed: new RegExp(`to ${hi}\\b`).test(f) };
      const line = await lineOn(id);
      await evalJs(RELEASE);
      await rowReady(id, '.ut-action-setting');
      await sleep(1000);
      const ctl = await click(rowSel(id) + ' .ut-action-setting');
      const got = ctl && await waitFrames(before + 1, 8000) && new RegExp(`to ${lo}\\b`).test(lastFrame());
      return { id, pressed, refused: !f, line, control: got };
    };
    D.seenAll = async (tag, today) => {   // «Mark all seen» on ONE band: one of its two rows refiled since the band was drawn
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const a = (await fileItem(token, { text: `S22${tag} seen one`, urgency: 'normal' })).item.id;
      const b = (await fileItem(token, { text: `S22${tag} seen two`, urgency: 'normal' })).item.id;
      await rowReady(a); await rowReady(b);
      const sa = await waitFor(`(() => { const g = document.querySelector(${S(rowSel(a))})?.closest('.ut-band'); const x = g && g.querySelector(':scope > .ut-band-bar > .ut-seen-all'); return !!x && x.style.display !== 'none' && g.contains(document.querySelector(${S(rowSel(b))})); })()`, 6000);
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} seen two`, urgency: 'normal', detail: 'NEW: this one now needs your word' });
      await sleep(400);
      const t0 = await tapAt();
      const pressed = await evalJs(`(() => { const g = document.querySelector(${S(rowSel(a))}).closest('.ut-band'); g.querySelector(':scope > .ut-band-bar > .ut-seen-all').click(); return true; })()`);
      await answered('/api/user-todos/resolve-many', t0);
      const [ia, ib] = [await itemOf(a), await itemOf(b)];
      await evalJs(RELEASE);
      if (today) return { pressed, sa, landed: ia.status === 'dismissed' && ib.status === 'dismissed' };
      const line = await waitFor(`[...document.querySelectorAll('#user-todos-popup .ut-band-moved')].some((x) => x.textContent === '1 changed since you looked — left as they are; read them again')`, 6000);
      return { pressed, sa, refused: ia.status === 'dismissed' && ib.status === 'open', line };
    };
    D.readAll = async (tag, today) => {   // «Mark all read» on the notices: one refiled since the head chose the ids
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const n1 = (await fileItem(token, { text: `S22${tag} notice one`, kind: 'notice' })).item.id;
      const n2 = (await fileItem(token, { text: `S22${tag} notice two`, kind: 'notice' })).item.id;
      await openNotices();
      await evalJs(`(() => { const c = [...document.querySelectorAll('#user-todos-popup .ut-chips > .ut-chip')].find((x) => (x.dataset.origin || x.dataset.o) === 'all'); if (c && !c.classList.contains('on')) c.click(); return true; })()`);
      const ready = (await rowReady(n1)) && (await rowReady(n2));
      await sleep(300);
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} notice two`, kind: 'notice', detail: 'NEW: the disk is at 98 %' });
      await sleep(400);
      const t0 = await tapAt(); const pressed = await click('#user-todos-popup .ut-read-all');
      await answered('/api/user-todos/notices/read-all', t0);
      const [i1, i2] = [await itemOf(n1), await itemOf(n2)];
      await evalJs(RELEASE);
      if (today) return { ready, pressed, landed: i1.status === 'done' && i2.status === 'done' };
      const line = await waitFor(`((document.querySelector('#user-todos-popup .ut-notices-moved') || {}).textContent || '') === '1 changed since you looked — left as they are; read them again'`, 6000);
      return { pressed, refused: i1.status === 'done' && i2.status === 'open', line };
    };
    D.grant = async (tag, today) => {   // r10869: the heaviest allowing press — the item's door asked FIRST, nothing written on a moved item
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const task = await pageJson('/api/tasks', 'POST', { title: `S22${tag} vendor group` });
      const taskId = task && (task.task?.id || task.id);
      const label = `S22${tag} Lark`;
      const prof = await pageJson('/api/browser/profiles', 'POST', { label, use: { mode: 'only', who: [{ kind: 'task', id: taskId }] } });
      const pid = prof && prof.profile && prof.profile.id;
      const id = (await fileItem(token, { text: `S22${tag} share ${label} with me`, urgency: 'high', grant: `browser:${label}` })).item.id;
      await rowReady(id, '.ut-action-grant');
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} share ${label} with me`, urgency: 'high', grant: `browser:${label}`, detail: 'NEW: only for the next hour' });
      await sleep(1000);   // the press arm
      const before = stdinFrames().length;
      const t0 = await tapAt(); const pressed = await click(rowSel(id) + ' .ut-action-grant');
      if (today) { await answered('/api/browser/profiles/' + pid, t0); await answered('/reply', t0); await waitFrames(before + 1, 6000); }
      else await lineOn(id);   // the law's road: the item's door said no (a GET) — the row's line is its answer
      const granted = mineIn(await getUse(pid)), told = stdinFrames().length > before;
      await evalJs(RELEASE);
      if (today) return { pid, pressed, landed: granted && told };
      return { pid, pressed, refused: !granted && !told, line: await lineOn(id) };
    };
    // 主开发 r10911 — A PRESS THAT WAITS FOR ITS ANSWER SHOWS THAT IT WAITS: X's ✓ answer HELD (the page's own fetch holds that one POST);
    // the control says it works (aria-busy, «Working…»); a second press of it sends nothing more; another row's ✓ taken meanwhile; the
    // answer ends it — never a clock of the page's own
    D.working = async (tag, today) => {
      await openTray();   // the tray open (a toast's press — the Undo — is an outside click: it closed the popup)
      const x = (await fileItem(token, { text: `S22${tag} hold my answer`, urgency: 'high' })).item.id;
      const y = (await fileItem(token, { text: `S22${tag} the other one`, urgency: 'high' })).item.id;
      await rowReady(x, '.ut-done'); await rowReady(y, '.ut-done');
      await evalJs(`(() => { const f0 = window.__f22 || (window.__f22 = window.fetch); window.__held22 = []; window.__posts22 = 0; window.fetch = function (u, o) { if (String(u) === ${S('/api/user-todos/' + encodeURIComponent(x))} && o && o.method === 'POST') { window.__posts22++; return new Promise((res) => window.__held22.push(() => res(f0.call(window, u, o)))); } return f0.apply(window, arguments); }; return true; })()`);
      const p1 = await click(rowSel(x) + ' .ut-done');
      await sleep(300);
      const busy = await evalJs(`(() => { const b = document.querySelector(${S(rowSel(x) + ' .ut-done')}); return !!b && b.getAttribute('aria-busy') === 'true' && b.classList.contains('ut-working') && b.title === 'Working…'; })()`);
      await click(rowSel(x) + ' .ut-done');   // a second press of the SAME control while it works
      await sleep(300);
      const posts = await evalJs('window.__posts22');
      const other = await click(rowSel(y) + ' .ut-done');   // ANOTHER control, taken meanwhile
      const yDone = await waitFor(`fetch('/api/user-todos').then((r) => r.json()).then((d) => d.todos.resolved.some((i) => i.id === ${S(y)} && i.status === 'done'))`, 6000);
      const stillBusy = await evalJs(`((document.querySelector(${S(rowSel(x) + ' .ut-done')}) || { getAttribute: () => null }).getAttribute('aria-busy')) === 'true'`);
      await evalJs(`(() => { for (const r of window.__held22 || []) r(); window.__held22 = []; window.fetch = window.__f22; return true; })()`);
      const ended = await waitFor(`!document.querySelector(${S(rowSel(x) + ' [aria-busy="true"]')})`, 6000);
      const xDone = await waitFor(`fetch('/api/user-todos').then((r) => r.json()).then((d) => d.todos.resolved.some((i) => i.id === ${S(x)} && i.status === 'done'))`, 6000);
      return { p1, busy, posts, other, yDone, stillBusy, ended, xDone, today };
    };

    // 主开发 r11006 THE MUST — ONE REPLY, WHICHEVER WAY IT IS SENT: Enter twice, the button twice, Enter then the button — the FIRST send's
    // answer held at the page (a slow link), each held request let go only after the one before it answered: ONE frame in the
    // conversation. The tray's on an item RESOLVED meanwhile (its box in use: a reply keeps the status, so the hub's digest cannot stop a
    // second); the window's on an open item (a second request there is a second POST and a false «changed» line). RED: the door's guard
    // cut (today's road) — two
    // 主开发 r15146 (4) — THE PAGE HOLDS THE ITEM BEFORE THE WINDOW IS ASKED FOR IT. The hub's answer to a filing comes here, the list's
    // broadcast goes to the page: two roads, no order between them. The window takes an item off the page's OWN list (every door of the
    // product names one the page drew, or one a job's record carries, told after it); asked for one the page has not read yet it stays on the item it showed, and the box asked for
    // never comes — a hosted run waited six seconds for it and typed into nothing. So the wait is for the page's own fact, on its
    // model's own event (the clock is a ceiling that ends in a red by name), and what stood on the page is told with that red
    const pageHolds = (id, ceilingMs = 60000) => evalJs(`new Promise((res) => { const m = app._inboxModel, has = () => !!m.byId(${S(id)}); if (has()) return res(true); let off = () => {}; const clock = setTimeout(() => { off(); res(false); }, ${ceilingMs}); off = m.on('todos', () => { if (has()) { clearTimeout(clock); off(); res(true); } }); })`);
    const stoodOn = (id) => evalJs(`(() => { const m = app._inboxModel, w = [...app.wm.windows.values()].find((x) => x && x.type === 'inbox'), it = document.querySelector('.iw-item'), n = (s) => document.querySelectorAll(s).length; return { asked: ${S(id)}, held: !!m.byId(${S(id)}), listRead: m.loaded, open: m.todos.open.length, resolved: m.todos.resolved.length, window: w && w._inbox ? w._inbox.state : null, pane: it ? it.dataset.id : null, windowRows: n('.iw-row'), trayOpen: !document.getElementById('user-todos-popup').classList.contains('hidden'), trayRows: n('#user-todos-popup .ut-item'), askedRow: !!document.querySelector(${S(rowSel(id))}) }; })()`);
    D.oneReply = async (surface, how, today) => {
      const tag = `${surface}-${how}-${today ? 'r' : 'a'}`, WORDS = `S22 one reply ${tag}`;
      if (surface === 'tray') await openTray();
      const id = (await fileItem(token, { text: `S22 one ${tag}`, urgency: 'high' })).item.id;
      // a scene that did not form is a RED BY NAME with what stood on the page — never a crash of the battery, never a press judged
      const notFormed = async (what) => { check(`NOT FORMED (㉒ one reply, ${tag}): ${what}`, false, await stoodOn(id)); return { surface, how, boxed: false, notFormed: what, pressed: [], posts: null, frames: null, falseLine: null }; };
      if (!(await pageHolds(id))) return notFormed('the page never read the item just filed (its list\'s broadcast)');
      let ta = '', btn = '';
      if (surface === 'tray') {
        if (!(await rowReady(id, '.ut-reply-btn'))) return notFormed('the page holds the item and the tray drew no row of it with a Reply');
        await click(rowSel(id) + ' .ut-reply-btn');
        ta = rowSel(id) + ' .ut-reply textarea'; btn = rowSel(id) + ' .ut-reply-send';
      } else {
        await evalJs(`(() => { app.openInbox({ itemId: ${S(id)} }); return true; })()`);
        ta = `.iw-item[data-id=${S(id)}] .iw-reply-input`; btn = `.iw-item[data-id=${S(id)}] .iw-act[data-act="reply"]`;
      }
      const boxed = await waitFor(`!!document.querySelector(${S(ta)})`);
      if (!boxed) return notFormed('the page holds the item, it was opened, and no reply box of it was drawn');
      const typed = await evalJs(`(() => { const t = document.querySelector(${S(ta)}); if (!t) return false; t.focus(); t.value = ${S(WORDS)}; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
      if (!typed) return notFormed('the reply box was drawn and was gone at the next look');
      if (surface === 'tray') {
        await post(`/api/user-todos/${encodeURIComponent(id)}`, { status: 'done' });
        if (!(await waitFor(`!!document.querySelector(${S(ta)}) && fetch('/api/user-todos').then((r) => r.json()).then((d) => d.todos.resolved.some((i) => i.id === ${S(id)}))`))) return notFormed('the item resolved elsewhere with its box in use: the box did not stand, or the hub does not say it resolved');
        await sleep(400);
      }
      await evalJs(`(() => { const f0 = window.__f22r || (window.__f22r = window.fetch); window.__held22r = []; window.__posts22r = 0; window.fetch = function (u, o) { if (String(u) === ${S('/api/user-todos/' + encodeURIComponent(id) + '/reply')} && o && o.method === 'POST') { window.__posts22r++; return new Promise((res) => window.__held22r.push(() => { const p = f0.call(window, u, o); res(p); return p; })); } return f0.apply(window, arguments); }; return true; })()`);
      const enter = () => evalJs(`(() => { const t = document.querySelector(${S(ta)}); if (!t) return false; t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()`);
      const keys = how === 'enter2' ? ['enter', 'enter'] : how === 'button2' ? ['button', 'button'] : ['enter', 'button'];
      const pressed = [];
      for (const k of keys) { pressed.push(k === 'enter' ? await enter() : await click(btn)); await sleep(300); }
      const posts = await evalJs('window.__posts22r');
      const before = stdinFrames().filter((f) => f.endsWith(WORDS)).length;
      await evalJs(`(async () => { while ((window.__held22r || []).length) { try { await window.__held22r.shift()(); } catch { } } window.fetch = window.__f22r; return true; })()`);
      // the hub types each frame before it answers; the stub logs it a moment later — wait (bounded) for as many frames as requests went,
      // then read: one request can never make two frames (no clock judges an absence)
      const count = () => stdinFrames().filter((f) => f.endsWith(WORDS)).length - before;
      for (const t1 = Date.now(); Date.now() - t1 < 8000 && count() < posts;) await sleep(150);
      const frames = count();
      const falseLine = surface === 'window' ? await evalJs(`((document.querySelector(${S(`.iw-item[data-id=${S(id)}] .iw-moved`)}) || {}).textContent || '') !== ''`) : false;
      return { surface, how, boxed, pressed, posts, frames, falseLine };
    };
    // r11006 R4 — the For-you window's «Mark all read» says what it left, IN the window
    D.windowReadAll = async (tag) => {
      const n1 = (await fileItem(token, { text: `S22${tag} window notice one`, kind: 'notice' })).item.id;
      const n2 = (await fileItem(token, { text: `S22${tag} window notice two`, kind: 'notice' })).item.id;
      await evalJs(`(() => { app.openInbox({ itemId: ${S(n1)} }); return true; })()`);
      await waitFor(`!!document.querySelector('.iw-tab[data-tab="notices"]')`, 6000);
      await evalJs(`(() => { const b = document.querySelector('.iw-tab[data-tab="notices"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); return true; })()`);
      const listed = await waitFor(`!!document.querySelector(${S(`.iw-row[data-id=${S(n1)}]`)}) && !!document.querySelector(${S(`.iw-row[data-id=${S(n2)}]`)})`, 6000);
      await evalJs(HOLD);
      await fileItem(token, { text: `S22${tag} window notice two`, kind: 'notice', detail: 'NEW: the window drew the old words' });
      await sleep(300);
      const t0 = await tapAt(); const pressed = await click('.iw-read-all');
      await answered('/api/user-todos/notices/read-all', t0);
      const [s1, s2] = [await statusOf(n1), await statusOf(n2)];
      await evalJs(RELEASE);
      const line = await waitFor(`(() => { const r = document.querySelector('.iw-read-all'); const n = r && r.parentNode ? r.parentNode.querySelector(':scope > .ut-notices-moved') : null; return !!n && n.textContent === '1 changed since you looked — left as they are; read them again'; })()`, 6000);
      return { listed, pressed, read: s1 === 'done', left: s2 === 'open', line };
    };
    // r11006 R1 — THE SIGHT-READ IS NO PRESS: a notice the window's pane shows is read by its clock; its FIRST read is held at the page
    // while the notice is refiled on the hub (the page keeps the broadcast back), then let go: the hub refuses it — and NO line is drawn
    // anywhere (the window's pane, its row, the tray), the list is read again and the notice read again on its copy as redrawn (done).
    // A line is caught the moment it is drawn (an observer), so «none» is read after the second read's own answer, never on a clock.
    // `today`: the window that judges it as a press — the line drawn.
    D.sightRead = async (tag, today) => {
      const text = `S22${tag} sight notice`;
      const id = (await fileItem(token, { text, kind: 'notice' })).item.id;
      const URL1 = '/api/user-todos/' + encodeURIComponent(id);
      await evalJs(`(() => { window.__sawLine22 = false; const seen = () => { for (const e of document.querySelectorAll('.ut-moved, .iw-moved, .iw-row-moved')) if (e.textContent === ${S(MOVED)}) window.__sawLine22 = true; }; if (window.__mo22) window.__mo22.disconnect(); window.__mo22 = new MutationObserver(seen); window.__mo22.observe(document.body, { subtree: true, childList: true, characterData: true }); return true; })()`);
      await evalJs(`(() => { const f0 = window.__f22s || (window.__f22s = window.fetch); window.__held22s = []; window.__posts22s = 0; window.fetch = function (u, o) { if (String(u) === ${S(URL1)} && o && o.method === 'POST') { window.__posts22s++; if (window.__posts22s === 1) return new Promise((res) => window.__held22s.push(() => { const p = f0.call(window, u, o); res(p); return p; })); } return f0.apply(window, arguments); }; return true; })()`);
      await evalJs(`(() => { app.openInbox({ itemId: ${S(id)} }); return true; })()`);
      await waitFor(`!!document.querySelector('.iw-tab[data-tab="notices"]')`, 6000);
      await evalJs(`(() => { const b = document.querySelector('.iw-tab[data-tab="notices"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); return true; })()`);
      const opened = await waitFor(`!!document.querySelector(${S(`.iw-row[data-id=${S(id)}]`)})`, 6000);
      await evalJs(`(() => { const r = document.querySelector(${S(`.iw-row[data-id=${S(id)}]`)}); if (r) r.click(); const l = document.querySelector('.iw-list'); if (l) l.focus(); return true; })()`);
      const held = await waitFor('window.__posts22s >= 1', 8000);   // the pane's clock read it (the person in the window)
      await evalJs(HOLD);
      await fileItem(token, { text, kind: 'notice', detail: 'NEW: the pane drew the old words' });
      await sleep(300);
      const t0 = await tapAt();
      await evalJs('(() => { const go = (window.__held22s || []).shift(); if (go) go(); return true; })()');
      await answered(URL1, t0);
      const refused = (await statusOf(id)) === 'open';
      let landed = false, line = false;
      if (today) line = await waitFor('window.__sawLine22 === true', 6000);
      else {
        landed = await waitFor(`fetch('/api/user-todos').then((r) => r.json()).then((d) => d.todos.resolved.some((i) => i.id === ${S(id)} && i.status === 'done'))`, 8000);
        line = await evalJs('window.__sawLine22 === true');
      }
      const posts = await evalJs('window.__posts22s');
      await evalJs(`(() => { if (window.__mo22) window.__mo22.disconnect(); window.fetch = window.__f22s; return true; })()`);
      await evalJs(RELEASE);
      return { id, opened, held, refused, landed, line, posts };
    };
    // 主开发 r11067 T4 — A READ NOBODY PRESSED SAYS NOTHING, ON ANY FAILURE: the pane's first read is answered at the page by a failure
    // that is not «changed» (the hub not reached: never sent) — NO toast, NO line; the copy as redrawn (the notice refiled: its broadcast)
    // is read again and lands (done). Toasts and lines are caught the moment they are drawn (an observer); «none» is read after the
    // second read's own answer. `today`: the model that toasts a read nobody pressed — the toast is drawn (RED A).
    D.sightFail = async (tag, today) => {
      const text = `S22${tag} sight fail notice`;
      const id = (await fileItem(token, { text, kind: 'notice' })).item.id;
      const URL1 = '/api/user-todos/' + encodeURIComponent(id);
      await evalJs(`(() => { window.__toasts22 = 0; window.__sawLine22 = false; const seen = (muts) => { for (const mu of muts) for (const n of mu.addedNodes) if (n.nodeType === 1 && (n.matches('.global-toast') || (n.querySelector && n.querySelector('.global-toast')))) window.__toasts22++; for (const e of document.querySelectorAll('.ut-moved, .iw-moved, .iw-row-moved')) if (e.textContent === ${S(MOVED)}) window.__sawLine22 = true; }; if (window.__mo22) window.__mo22.disconnect(); window.__mo22 = new MutationObserver(seen); window.__mo22.observe(document.body, { subtree: true, childList: true, characterData: true }); return true; })()`);
      await evalJs(`(() => { const f0 = window.__f22s || (window.__f22s = window.fetch); window.__posts22s = 0; window.__failed22 = false; window.fetch = function (u, o) { if (String(u) === ${S(URL1)} && o && o.method === 'POST') { window.__posts22s++; if (window.__posts22s === 1) { window.__failed22 = true; return Promise.resolve(new Response(JSON.stringify({ error: 'the hub could not be reached' }), { status: 503, headers: { 'Content-Type': 'application/json' } })); } } return f0.apply(window, arguments); }; return true; })()`);
      await evalJs(`(() => { app.openInbox({ itemId: ${S(id)} }); return true; })()`);
      await waitFor(`!!document.querySelector('.iw-tab[data-tab="notices"]')`, 6000);
      await evalJs(`(() => { const b = document.querySelector('.iw-tab[data-tab="notices"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); return true; })()`);
      const opened = await waitFor(`!!document.querySelector(${S(`.iw-row[data-id=${S(id)}]`)})`, 6000);
      await evalJs(`(() => { const r = document.querySelector(${S(`.iw-row[data-id=${S(id)}]`)}); if (r) r.click(); const l = document.querySelector('.iw-list'); if (l) l.focus(); return true; })()`);
      const failed = await waitFor('window.__failed22 === true', 8000);   // the pane's clock read it; its answer: the hub not reached
      let toasted = false, landed = false, line = false;
      if (today) toasted = await waitFor('window.__toasts22 >= 1', 6000);
      else {
        await sleep(300);
        await fileItem(token, { text, kind: 'notice', detail: 'NEW: the copy as redrawn' });   // the copy redrawn (its broadcast): read again
        landed = await waitFor(`fetch('/api/user-todos').then((r) => r.json()).then((d) => d.todos.resolved.some((i) => i.id === ${S(id)} && i.status === 'done'))`, 10000);
        toasted = await evalJs('window.__toasts22 >= 1');
        line = await evalJs('window.__sawLine22 === true');
      }
      const posts = await evalJs('window.__posts22s');
      await evalJs(`(() => { if (window.__mo22) window.__mo22.disconnect(); window.fetch = window.__f22s; return true; })()`);
      return { id, opened, failed, toasted, landed, line, posts };
    };

    await clearTray();
    check('setup: the tray cleared of earlier legs, a fresh page, the tray open', verdictOf(await boot()));
    const done = await D.done('a', false);
    check('㉒ ✓ on a REFILED item from a page that did not repaint: REFUSED — the item stays open, its row redrawn as it stands with ONE line in its place (no toast, no dialog)', gateOf(done.pressed) && gateOf(done.refused) && gateOf(done.line) && verdictOf(done.words), done);
    check('…its control: ✓ again on the row as it stands now — done', verdictOf(done.control), done);
    const undo = await D.undo(done.id, false);
    check('㉒ the Undo of that ✓ after another client re-stamped the item: REFUSED (it carried the item as ITS press left it) — the item stays dismissed', gateOf(undo.pressed) && verdictOf(undo.refused), undo);
    const dis = await D.dismiss('a', false);
    check('㉒ ✕ on a refiled item: REFUSED, the item stays open, the row says its line', gateOf(dis.pressed) && gateOf(dis.refused) && verdictOf(dis.line), dis);
    const reo = await D.reopen('a', false);
    check('㉒ ↺ on a resolved row another client re-stamped since: REFUSED — it stays dismissed', gateOf(reo.pressed) && verdictOf(reo.refused), reo);
    const rep = await D.reply('a', false);
    check('㉒ a typed reply to a refiled question: NOTHING sent, the box keeps the words, the row says its line', gateOf(rep.pressed) && gateOf(rep.refused) && gateOf(rep.line) && verdictOf(rep.kept), rep);
    check('…its control: send again on the question as it stands — the conversation reads the words (the row redrawn as the item stands first: its stamp the store\'s)', gateOf(rep.fresh) && verdictOf(rep.control), rep);
    const chip = await D.chip('a', false);
    check('㉒ THE CHIP (r10866 (2)): the page holds the refiled item (Gamma / Delta) but its row still shows Alpha / Beta — the press on «Alpha» sends NOTHING (neither Alpha to a question that moved nor Gamma, never seen), the row says its line', gateOf(chip.swapped) && gateOf(JSON.stringify(chip.shown).includes('Alpha')) && gateOf(chip.pressed) && gateOf(chip.refused) && verdictOf(chip.line), chip);
    const set = await D.setting('a', false, { KEY: 'spend.unattendedPerIdentityHour', hi: 12, lo: 7 });
    check('㉒ the setting press on a proposal refiled lower (12 → 7): judged BEFORE the value — nothing applied, nothing told, the row says its line', gateOf(set.pressed) && gateOf(set.refused) && verdictOf(set.line), set);
    check('…its control: the row redrawn (7), pressed — 7 applied and told', verdictOf(set.control), set);
    const seen = await D.seenAll('a', false);
    check('㉒ «Mark all seen» on a band one of whose rows was refiled: the other dismissed, the refiled one LEFT OPEN — the band\'s head says «1 changed since you looked»', gateOf(seen.sa) && gateOf(seen.pressed) && gateOf(seen.refused) && verdictOf(seen.line), seen);
    const ra = await D.readAll('a', false);
    check('㉒ «Mark all read» with one notice refiled: the other read, the refiled one LEFT OPEN — the notices\' head says its line', gateOf(ra.pressed) && gateOf(ra.refused) && verdictOf(ra.line), ra);
    const gr = await D.grant('a', false);
    check('㉒ THE BROWSER GRANT (r10869) on a refiled ask: the item\'s door asked first — NO profile write, nothing told, the row says its line', !!gr.pid && gateOf(gr.pressed) && gateOf(gr.refused) && verdictOf(gr.line), gr);
    const wk = await D.working('a', false);
    check('㉒ r10911 A PRESS THAT WAITS SHOWS THAT IT WAITS: ✓ with its answer held — the control says it works (aria-busy, «Working…»), a second press of it sends nothing more (ONE POST), ANOTHER row\'s ✓ is taken meanwhile and lands, and the answer ends it (no clock of the page\'s own)', gateOf(wk.p1) && gateOf(wk.busy) && wk.posts === 1 && gateOf(wk.other) && gateOf(wk.yDone) && gateOf(wk.stillBusy) && gateOf(wk.ended) && verdictOf(wk.xDone), wk);
    for (const how of ['enter2', 'button2', 'enterButton']) {
      await clearTray(); await boot();
      const o = await D.oneReply('tray', how, false);
      check(`㉒ r11006 THE MUST (the tray, ${how}): a reply pressed twice while the first is in flight — ONE request, ONE frame in the conversation`, gateOf(o.boxed) && o.posts === 1 && o.frames === 1, o);
    }
    for (const how of ['enter2', 'button2', 'enterButton']) {
      await clearTray(); await boot();
      const o = await D.oneReply('window', how, false);
      check(`㉒ r11006 THE MUST (the For-you window, ${how}): ONE request, ONE frame, no false «changed» line on the pane`, gateOf(o.boxed) && o.posts === 1 && o.frames === 1 && o.falseLine === false, o);
    }
    // 主开发 r15146 (4) — THE HOSTED RED'S CAUSE, HELD IN HAND: the list's broadcast kept back, the window asked for an item the page has
    // not read stays on the item it showed and draws no box of the one asked for; the list read, the SAME ask draws it at once.
    // The pane is given an OPEN item to show first: the leg before leaves it with none (its item resolved by the reply), and an empty
    // pane takes the first open item of the list by itself, which is another road
    {
      const text = 'S22 asked for before the page holds it', box = (id) => `.iw-item[data-id=${S(id)}] .iw-reply-input`;
      const ask = (id) => evalJs(`(() => { app.openInbox({ itemId: ${S(id)} }); const it = document.querySelector('.iw-item'); return { box: !!document.querySelector(${S(box(id))}), pane: it ? it.dataset.id : null }; })()`);
      const first = (await fileItem(token, { text: 'S22 the item the pane shows meanwhile', urgency: 'high' })).item.id;
      const formed = (await pageHolds(first)) && (await ask(first)) && (await waitFor(`!!document.querySelector(${S(box(first))})`));
      const showed = (await stoodOn(first)).pane;
      await evalJs(HOLD);
      const id = (await fileItem(token, { text, urgency: 'high' })).item.id;
      const heldEarly = await pageHolds(id, 1000);
      const early = await ask(id);
      await evalJs(RELEASE);
      const again = (await fileItem(token, { text, urgency: 'high', detail: 'the page reads the list now' })).item.id;
      const heldNow = await pageHolds(id);
      const alone = (await stoodOn(id)).pane === id;   // told below, not judged: nobody asked again
      const now = await ask(id);
      check('㉒ r15146 the window asked for an item the page has not read yet: no reply box of it, the pane still on the item it showed — the list read, the same ask draws its box at once', gateOf(formed === true && showed === first && first !== id) && again === id && heldEarly === false && early.box === false && early.pane === showed && heldNow === true && now.box === true && now.pane === id, { first, formed, showed, id, again, heldEarly, early, heldNow, alone, now });
      console.log(`    · told, not judged: the list read and nobody asking again, the pane ${alone ? 'came to the item by itself' : 'stayed on the item it showed'}`);
    }
    await clearTray(); await boot();
    const wra = await D.windowReadAll('a');
    check('㉒ r11006 R4: «Mark all read» in the For-you window with one notice refiled — the other read, the refiled one left open, and THE WINDOW says its line beside the button', gateOf(wra.listed) && gateOf(wra.pressed) && gateOf(wra.read) && gateOf(wra.left) && verdictOf(wra.line), wra);
    await clearTray(); await boot();
    const sr = await D.sightRead('a', false);
    check('㉒ r11006 R1: the For-you window\'s sight-read of a notice refiled since its pane drew it is NO PRESS — the hub refuses it, NO line is drawn anywhere, and the notice is read again on its copy as redrawn (done; two reads in all)', gateOf(sr.opened) && gateOf(sr.held) && gateOf(sr.refused) && sr.line === false && sr.posts === 2 && verdictOf(sr.landed), sr);
    await clearTray(); await boot();
    const sf = await D.sightFail('a', false);
    check('㉒ r11067 T4: the sight-read answered by a failure that is not «changed» (the hub not reached) says NOTHING — no toast, no line — and the copy as redrawn is read again: done', gateOf(sf.opened) && gateOf(sf.failed) && sf.toasted === false && sf.line === false && sf.posts >= 2 && verdictOf(sf.landed), sf);
    await clearTray(); await boot();
    check('㉒ no uncaught page exceptions through the doors', pageErrors.length === 0, pageErrors.slice(0, 3));

    // THE REDS — today's road on a patched bundle (outside the checkout, scripts/mutant-copy.mjs), served to this page by interception
    const MUT = mutantCopies('inbox-reply-ui-22', repo);
    const ACT = 'src/lib/user-todos-actions.js', PAN = 'src/lib/user-todos-panel.js';
    const actSrc = fs.readFileSync(path.join(repo, ACT), 'utf8'), panSrc = fs.readFileSync(path.join(repo, PAN), 'utf8');
    let todayA = actSrc;   // RED A — the model carries no digest anywhere (today's bodies; the grant writes without asking)
    for (const [from, to] of [
      ['JSON.stringify(shown ? { status, shown } : { status })', 'JSON.stringify({ status })'],
      ['...(images ? { images } : {}), ...(shown ? { shown } : {}) })', '...(images ? { images } : {}) })'],
      ["post('read-all', shown ? { ids: list, shown } : { ids: list })", "post('read-all', { ids: list })"],
      [', ...(itemShown ? { item: rec.id, itemShown } : {}) };', ' };'],
      ['    if (itemShown) {\n      const chk = await fetchJson(', '    if (false) {\n      const chk = await fetchJson('],
      ["{ if (!quiet) showToast(t('Could not update the item')", "{ showToast(t('Could not update the item')"],   // r11067 T4: today's model toasts a read nobody pressed
    ]) { check(`RED A anchor (${ACT}): ${from.slice(0, 60)}`, todayA.split(from).length === 2); todayA = todayA.replace(from, to); }
    let todayB = panSrc;   // RED B — today's panel: the chip reads its label off the list at the press; no digest on a reply or a band's batch
    for (const [from, to] of [
      ['      const rec = drawn;   // r10866: the label THIS chip drew', '      const rec = byId(id);   // TODAY: the list at the press'],
      ["shown: row.dataset.shown || null };   // r10866: what the row drew", 'shown: null };'],
      ["status: 'dismissed', ...(ids.shown && Object.keys(ids.shown).length ? { shown: ids.shown } : {}) })", "status: 'dismissed' })"],
      ['    const track = (p) => (own ? model.trackWorking(id, key, p) : p);', '    const track = (p) => p;   // TODAY: no press says it works'],
      ['    if (own && model.isWorking(id, key)) { e.preventDefault(); e.stopPropagation(); return; }\n', ''],
      ["    if (model.isWorking(id, 'reply')) return Promise.resolve(false);\n    return model.trackWorking(id, 'reply', sendReplyNow(row, text, opts));", '    return sendReplyNow(row, text, opts);   // TODAY: no one door'],
    ]) { check(`RED B anchor (${PAN}): ${from.slice(0, 60)}`, todayB.split(from).length === 2); todayB = todayB.replace(from, to); }
    const serve = async (bundleText) => {
      const body = Buffer.from(bundleText).toString('base64');
      const on = (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (m.method !== 'Fetch.requestPaused') return; const rid = m.params.requestId; if (/\/bundle\.js(\?|$)/.test(m.params.request.url)) cdp('Fetch.fulfillRequest', { requestId: rid, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }], body }).catch(() => {}); else cdp('Fetch.continueRequest', { requestId: rid }).catch(() => {}); };
      sock.on('message', on);
      await cdp('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
      const up = await boot();
      return { up, off: async () => { await cdp('Fetch.disable'); sock.off('message', on); } };
    };
    const bundleA = await buildPatchedBundle(MUT, ACT, todayA, 'today-model');
    const bundleB = await buildPatchedBundle(MUT, PAN, todayB, 'today-panel');
    for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 2, label: '㉒ ' })) check(row.name, verdictOf(row.pass), row.detail);
    await clearTray();
    const A = await serve(bundleA);
    const marked = await evalJs(`!!document.querySelector('#user-todos-popup')`);
    check('RED A: the page booted on today\'s model (served by interception)', gateOf(A.up) && verdictOf(marked));
    const fresh = async () => { await clearTray(); await boot(); };   // each scenario on its own fresh page — today's bundle stays served (the interception holds across a load)
    const rDone = await D.done('r', true), rUndo = await D.undo(rDone.id, true);
    await fresh(); const rDis = await D.dismiss('r', true);
    await fresh(); const rReo = await D.reopen('r', true);
    await fresh(); const rRep = await D.reply('r', true);
    await fresh(); const rSet = await D.setting('r', true, { KEY: 'spend.unattendedPerIdentityDay', hi: 120, lo: 70 });
    await fresh(); const rRa = await D.readAll('r', true);
    await fresh(); const rGr = await D.grant('r', true);
    await fresh(); const rSf = await D.sightFail('r', true);
    check('RED A (r11067 T4, today\'s model): the sight-read answered by a failure draws a TOAST — a press nobody made', gateOf(rSf.failed) && verdictOf(rSf.toasted), rSf);
    check('RED A (today\'s road): the same stale presses LAND on the refiled items — ✓ done, its Undo reopens, ✕ dismissed, ↺ reopens, the reply sent, the OLD proposal (120) applied, both notices read, the profile granted', [rDone, rUndo, rDis, rReo, rRep, rSet, rRa, rGr].every((x) => x && x.landed === true), { rDone, rUndo, rDis, rReo, rRep, rSet, rRa, rGr });
    await A.off();
    await clearTray();
    const B = await serve(bundleB);
    check('RED B: the page booted on today\'s panel', verdictOf(B.up));
    const rChip = await D.chip('r', true), rSeen = await D.seenAll('r', true), rWork = await D.working('r', true);
    const rOne = [];
    for (const how of ['enter2', 'button2', 'enterButton']) { await clearTray(); await boot(); rOne.push(await D.oneReply('tray', how, true)); }
    check('RED B (today\'s panel): the chip drawn «Alpha» SENDS «Gamma» — an option the person never saw, as their own word', rChip.sent === 'Gamma', rChip);
    check('RED B: «Mark all seen» dismisses the refiled row too', rSeen.landed === true, rSeen);
    check('RED B (r10911, today\'s panel): the held ✓ says nothing (no aria-busy) and a second press posts AGAIN', rWork.busy === false && rWork.posts === 2, rWork);
    check('RED B (r11006 THE MUST, today\'s road: the reply door\'s guard cut): every double press on the tray sends TWO requests and the conversation reads TWO frames', rOne.every((o) => o.posts === 2 && o.frames === 2), rOne);
    await B.off();
    // RED D — today's window: its reply door's guard cut and its Reply not awaited
    const WIN = 'src/lib/inbox-window.js', winSrc = fs.readFileSync(path.join(repo, WIN), 'utf8');
    let todayD = winSrc;
    for (const [from, to] of [
      ["    if (model.isWorking(c.id, 'reply')) return Promise.resolve(false);\n    return model.trackWorking(c.id, 'reply', sendReplyNow(c, text, opts));", '    return sendReplyNow(c, text, opts);   // TODAY: no one door'],
      ['      return sendReply(txt);   // r11006: awaited — the Reply button\'s working state lasts until the send\'s own end', '      sendReply(txt); return;   // TODAY: not awaited'],
      [', quiet: true }).then((ok) => { if (!ok) { readFailed = { id: want, drawn }; if (readFor === want) readFor = null; } });', ' }) /* TODAY: the sight-read judged as a press */;'],
    ]) { check(`RED D anchor (${WIN}): ${from.slice(0, 60)}`, todayD.split(from).length === 2); todayD = todayD.replace(from, to); }
    const bundleD = await buildPatchedBundle(MUT, WIN, todayD, 'today-window');
    await clearTray();
    const Dw = await serve(bundleD);
    check('RED D: the page booted on today\'s window', verdictOf(Dw.up));
    const rWin = [];
    for (const how of ['enter2', 'button2', 'enterButton']) { await clearTray(); await boot(); rWin.push(await D.oneReply('window', how, true)); }
    check('RED D (r11006 THE MUST, today\'s window): every double press sends TWO requests (the second refused by the digest says a false «changed» line on the person\'s own answered item)', rWin.every((o) => o.posts === 2), rWin);
    await clearTray(); await boot();
    const rSr = await D.sightRead('r', true);
    check('RED D (r11006 R1, today\'s window: the sight-read judged as a press): its refusal draws the false «changed» line — a line of a press nobody made', gateOf(rSr.held) && gateOf(rSr.refused) && verdictOf(rSr.line), rSr);
    await Dw.off();
    await clearTray();
    check('after the REDs: the real bundle back', verdictOf(await boot()));
    // row B-5418: a question that went on to the person closes under their hand (its lead answered after all, its member took it back or was put away). All of these are one thing to the page: the item is over, and somebody else ended it
    console.log('㉓ a question closes while its answer is being typed: the words stay where they are, and still go out');
    for (const where of ['tray', 'window']) {
      const q = await fileItem(token, { text: `Which price list holds, ${where}?`, urgency: 'urgent' }), id = q.item.id, box = where === 'tray' ? `${rowSel(id)} .ut-reply textarea` : `.iw-item[data-id=${S(id)}] .iw-reply-input`, words = `The new one, from the ${where}`;
      if (where === 'tray') { await openTray(); await rowReady(id); await click(`${rowSel(id)} .ut-reply-btn`); } else { await waitFor(`!!app._inboxModel.byId(${S(id)})`, 60000); await evalJs(`app.openInbox({ itemId: ${S(id)} }); true`); }   // (the window is asked for an item the page has: one that is still on its way it does not wait for)
      await waitFor(`!!document.querySelector(${S(box)})`, 6000);
      // the hand is in the box once it stands there for three frames: a window that was opened this very moment lays itself out in its first one, and the browser takes the caret away with no script at all (11 of 18 fresh windows lost it 14 to 20 ms behind the focus; nobody types that soon)
      const held = await evalJs(`(async () => { const ta = window.__ta23 = document.querySelector(${S(box)}); let stood = 0; for (let n = 0; ta && stood < 3 && n < 120; n++) { if (document.activeElement === ta) stood++; else { stood = 0; ta.focus(); } await new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 100); }); } return stood === 3; })()`);
      check(`(${where}: the box takes the hand, and keeps it)`, gateOf(held)); await cdp('Input.insertText', { text: words });
      const r = await fetch(`http://127.0.0.1:${PORT}/api/agent/user-todo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ resolve: id }) }), over = where === 'tray' ? `document.querySelector(${S(rowSel(id))})?.classList.contains('ut-item-resolved')` : `document.querySelector(${S(`.iw-item[data-id=${S(id)}]`)})?.classList.contains('iw-item-resolved')`;
      check(`(${where}: the one that asked takes it back, and the page shows it as over)`, r.ok && gateOf(await waitFor(over, 6000)));
      const kept = await evalJs(`(() => { const ta = document.querySelector(${S(box)}); return { same: ta === window.__ta23, value: ta && ta.value, focused: document.activeElement === ta }; })()`);
      check(`${where}: the half-written answer stands in the same box, and the hand is still in it`, gateOf(kept.same) && gateOf(kept.focused) && kept.value === words, kept);
      const n = stdinFrames().length; await evalJs(`window.__ta23.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); true`); await waitFrames(n + 1, 6000); const f = stdinFrames()[n] || '';
      check(`${where}: sent all the same, it reaches the conversation as the answer to that question`, f.includes(`#${id}`) && f.split('\n\n').pop() === words, f.slice(0, 300));
    }
    // …and THE WINDOW'S BOX, what it says and when it goes: with the keyboard, with an input method that is still composing, on a phone by its button, and with no word in it
    const PANE = (id) => `.iw-item[data-id=${S(id)}]`, paneNow = (id) => evalJs(`(() => { const p = document.querySelector(${S(PANE(id))}); if (!p) return null; const q = (x) => p.querySelector(x), h = (e) => (e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().height) : 0), ta = q('.iw-reply-input'), b = q('[data-act="reply"]'), r = b && b.getBoundingClientRect(); return { over: p.classList.contains('iw-item-resolved'), box: h(ta), same: ta === window.__ta23, hand: document.activeElement === ta, value: ta && ta.value, says: h(q('.iw-reply-why')) ? q('.iw-reply-why').textContent : '', send: h(b), sendIn: !!r && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, chips: p.querySelectorAll('.iw-opt').length }; })()`);
    // (the pane must be on the screen before a hand goes to its box: on a phone the window is drawn first and measured behind it, and the item that the door named is shown as soon as it is, with no tap)
    const askIn = async (text) => { const q = await fileItem(token, { text, urgency: 'urgent' }), id = q.item.id, box = `${PANE(id)} .iw-reply-input`; await waitFor(`!!app._inboxModel.byId(${S(id)})`, 60000); await evalJs(`app.openInbox({ itemId: ${S(id)} }); true`); await waitFor(`!!document.querySelector(${S(box)})`, 6000); return { id, box, drawn: gateOf(await waitFor(`!!document.querySelector(${S(box)})?.getClientRects().length`, 6000)) }; };
    const handIn = (box) => evalJs(`(async () => { const ta = window.__ta23 = document.querySelector(${S(box)}); let stood = 0; for (let n = 0; ta && stood < 3 && n < 120; n++) { if (document.activeElement === ta) stood++; else { stood = 0; ta.focus(); } await new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 100); }); } return stood === 3; })()`);
    const takeBack = async (id) => { const r = await fetch(`http://127.0.0.1:${PORT}/api/agent/user-todo`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ resolve: id }) }); return r.ok && gateOf(await waitFor(`document.querySelector(${S(PANE(id))})?.classList.contains('iw-item-resolved')`, 6000)); };
    const boxGone = (id) => waitFor(`(() => { const p = document.querySelector(${S(PANE(id))}); return !!p && !p.querySelector('.iw-reply-input').getClientRects().length && !p.querySelector('[data-act="reply"]'); })()`, 6000);
    const OVER = 'done · by the agent', ended = async (id) => { const i = await itemOf(id); return i && [i.status, i.resolvedBy].join(' '); };
    const sentAs = async (id, n, words) => { await waitFrames(n + 1, 6000); const f = stdinFrames()[n] || ''; return stdinFrames().length === n + 1 && f.includes(`#${id}`) && f.split('\n\n').pop() === words; };
    {
      const words = 'The new one, by the keyboard', { id, box, drawn } = await askIn('Which price list holds, by the keyboard?');
      check('(window: the hand is in the box)', drawn && gateOf(await handIn(box))); await cdp('Input.insertText', { text: words });
      check('(window: the question closes)', verdictOf(await takeBack(id))); const k = await paneNow(id);
      check('window: the box stands as high as it did, and above it that the question is over and by whom; its Reply stands below', k.box > 30 && k.same && k.hand && k.value === words && k.says === OVER && k.send > 0 && k.chips === 0, k); await shot('b5418-window-over');
      const n = stdinFrames().length; await evalJs(`window.__ta23.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); true`);
      check('window: it goes out once, as the answer to that question', verdictOf(await sentAs(id, n, words)));
      check('window: …and then the box is gone, its Reply with it, and the question is over as it was, by the one that took it back', gateOf(await boxGone(id)) && (await ended(id)) === 'done agent', [await paneNow(id), await ended(id)]);
    }
    {
      const { id, box, drawn } = await askIn('Which price list holds, by an input method?');
      check('(window, composing: the hand is in the box)', drawn && gateOf(await handIn(box))); await cdp('Input.imeSetComposition', { text: 'xin', selectionStart: 3, selectionEnd: 3 });
      check('(window, composing: the question closes)', verdictOf(await takeBack(id))); const k = await paneNow(id); await cdp('Input.insertText', { text: '新' }); const w = await paneNow(id);
      check('window: a word that is still being composed stays in the same box, under the same hand, and is written to its end', k.box > 30 && k.same && k.hand && k.value === 'xin' && k.says === OVER && w.value === '新' && w.hand, [k, w]);
      await evalJs(`window.__ta23.select(); true`); await cdp('Input.insertText', { text: '' }); await evalJs(`if (window.__ta23.value) { window.__ta23.value = ''; window.__ta23.dispatchEvent(new InputEvent('input', { bubbles: true })); } true`); const e = await paneNow(id);
      check('window: emptied by hand, the box stays while the caret is in it', e.box > 30 && e.hand && e.value === '', e);
      await evalJs(`window.__ta23.blur(); true`); check('window: …and goes when the hand leaves it', verdictOf(await boxGone(id)), await paneNow(id));
    }
    {
      const { id, drawn } = await askIn('Which price list holds, for nobody?'); await evalJs(`document.activeElement && document.activeElement.blur(); true`);
      check('window: a box with no word in it and no hand goes with its question, as it always did', drawn && gateOf(await takeBack(id)) && gateOf(await boxGone(id)) && (await paneNow(id)).says === '', await paneNow(id));
    }
    {
      const UA0 = (await cdp('Browser.getVersion')).userAgent, words = 'The new one, from the phone';
      await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
      await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
      await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await waitApp(); await sleep(1200);
      const { id, box, drawn } = await askIn('Which price list holds, on the phone?'), one = await evalJs(`(() => { const r = document.querySelector('.iw'); return { single: r.classList.contains('iw-single'), view: r.dataset.view, list: !!r.querySelector('.iw-list').getClientRects().length }; })()`);
      check('phone: a door that names one item shows that item at once, not the list it stands in', gateOf(one.single) && one.view === 'item' && !one.list && drawn, one);
      check('(phone: the page is a phone, and the hand is in the box)', gateOf(await evalJs('app.isMobile')) && drawn && gateOf(await handIn(box))); await cdp('Input.insertText', { text: words });
      check('(phone: the question closes)', verdictOf(await takeBack(id))); const k = await paneNow(id); await shot('b5418-phone-over');
      check('phone: the words stay in the same box, with the line above it and its Reply in sight', k.box > 30 && k.same && k.hand && k.value === words && k.says === OVER && k.send > 30 && k.sendIn, k);
      const n = stdinFrames().length; check('(phone: its Reply is pressed)', gateOf(await realClick(`${PANE(id)} [data-act="reply"]`)), RC.lastMiss);
      check('phone: it goes out once, and the box goes with it', gateOf(await sentAs(id, n, words)) && gateOf(await boxGone(id)) && (await ended(id)) === 'done agent', await paneNow(id));
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [] }); await cdp('Emulation.setUserAgentOverride', { userAgent: UA0 }); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    }
  }

  try { liveWs.send(JSON.stringify({ type: 'kill', sessionId: sid })); await sleep(500); liveWs.close(); } catch {}
} catch (e) {
  failed++;
  console.error('  ✗ battery crashed: ' + (e.stack || e.message));
}

console.log(failed ? `FAILED (${failed})` : 'ALL PASS');
cleanup();
process.exit(failed ? 1 : 0);
