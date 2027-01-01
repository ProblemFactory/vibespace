#!/usr/bin/env node
// A MESSAGE SENT WHILE A CLAUDE TURN RUNS — HANDED TO THE TURN OR HELD FOR ITS END (lane claude-steer-inject, 2.369.361 —
// the owner, 2026-10-27: «现在 claude 也是默认排队了吗？？ … 我没法插入啊», then ruling «A»: «Enter 立即送入，Alt+Enter 排队»).
// HEAVY (a real binary, a server, a browser). The fast half (the PURE door table, the composer's stamp / hold, the adapter,
// the chips, Stop's kept count) is scripts/test-claude-steer.mjs.
//   §0 THE REAL WRAPPER over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs — the R0 turn shape), its legs in
//      parallel: ① Enter mid-tool ⇒ the CLI gets it at once, it lands at the tool result (RED: the 6428c67e wrapper holds
//      it to the turn's end) · ② the ⚡ on a held row (RED: refused) · ③ «inject all» · ④ a command is held · ⑤ no tool
//      result left ⇒ its own turn, and a held frame waits behind it · ⑥ Stop with a frame the CLI still holds ⇒ its
//      follow-up turn is interrupted on its init, nothing answers (CONTROL: without it the CLI answers) · ⑦ a stamped frame
//      with no turn running is a plain send · ⑧ the hello names the steer door — only from the CLI's first state word
//      ACCEPTANCE r2 (each RED on the eeece327 tree, the round it fixed): ⑨ a CLI that says NO state word: the door is never
//      advertised, a stamped frame is held, a dispatch at idle still runs, Stop answers nothing · ⑩ the STOP WINDOW: a
//      stamped frame right after Stop is HELD (its own turn once the stop settles), and with the split shape EVERY
//      follow-up turn is interrupted · ⑪ ONE record per Stop says each frame's fate: one that rode a tool result is
//      `landed` (never kept), a frame whose own turn Stop ended is in no count · ⑫ a row VibeSpace typed is never
//      steerable · ⑬ the Stop window is BOUNDED (2 s after the last result, one log line) · ⑭ the follow-up interrupt
//      leaves in the init line's own tick (the in-process CLI; CONTROL: a 25 ms-late copy is not)
//   §A THE REAL CLI behind the REAL wrapper, talking only to a LOCAL MOCK of POST /v1/messages (a scratch HOME, a
//      loopback ANTHROPIC_BASE_URL, a fake key built by concatenation, nonessential traffic off: no vendor request,
//      nothing billed — the R0 recording as a regression). Evidence-SKIP without the binary ($VS_CLAUDE_BIN, `claude` on
//      PATH, $HOME/.local/bin/claude — of the env the suite was HANDED: scratch.mjs handedCliCandidates, REAL_CLI_ALLOW's row):
//      ① a stamped frame written while a Bash runs reaches the model INSIDE the turn — the request after the tool result
//        carries «The user sent a new message while you were working: <text>»; the wrapper says handed → landed; ONE turn
//      ② Stop while the CLI still holds it: the CLI starts a turn for it, the wrapper interrupts that turn on its init —
//        no request reaches the model after Stop; the next message's request carries it (it stayed in the conversation)
//      ③ (r2) a message C typed δ = 0 / 20 / 45 ms after Stop is HELD and runs as the next turn once the stop settles: the
//        frame the CLI held is never answered on its own (eeece327 answered one billed request at δ = 20)
//      ④ (r2) Stop after the frame rode a tool result: the record says `landed`, never kept
//      ⑧ (B-fcd6) THE UNRECORDED SHAPE, RECORDED — only in its fenced row (VS_STEER_RECORD_DIR names its kept folder;
//        VS_STEER_ONLY=A8 runs it alone): a Stop while the CLI still holds a rider, a background task's notification let go
//        after it — the wrapper's buffer, the CLI's transcript, the mock's requests and the scene's facts, written whole
//   §B THE CHAT WINDOW in a REAL browser (the runner's shape: DejaVu fontconfig, the page's CPU throttled ×$VS_CPU_THROTTLE
//      (default 4), trusted input, realClicker): a worktree server (the working tree overlaid), claude chat sessions on the
//      stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs — the R0 turn shape):
//      ① mid-turn ENTER ⇒ the CLI gets it at once (before the tool result), the bubble reads «Handed to the turn», then
//        «Steered» where it landed — never a strip row (RED on 6428c67e: the strip row «Queued», it runs after the turn)
//      ② the ⚡ on a held row ⇒ the CLI gets it, the row leaves the strip, it lands at the tool result
//      ③ CONTROL: Alt+Enter still holds — the strip row with ✎ ✕ ⚡, the CLI never got it
//      ④ CONTROL: a session spawned on the OLD wrapper (its hello names no steer): «Enter queues» alone — no Alt+Enter
//        segment, no hold button, no ⚡ on its row
//      ⑤ Stop with a handed message ⇒ ONE toast «1 message(s) unread when stopped — they go with your next message», the bubble reads
//        «Unread when stopped — goes with your next message», nothing answers it, the box stays empty
//      ⑥ ≤ 768 px: the hold button beside Send (the hint hidden), and it holds — at idle too (the capability's, r2)
//      ⑦ (r2) a SECOND TAB whose streaming flag lags (pinned false): its Alt+Enter mid-tool still HOLDS (eeece327 stamped
//        it — the hold became a hand-over)
//      ⑧ (r2) the server RESTARTS and the page reloads: every mid-turn bubble comes back ONCE with its last chip
//        («Steered», «Read after the Stop — it went with a later message» — ⑤'s stopped message, which ⑦'s answered turn carried
//        (B-fcd6, 主开发 r5807's third law) — a still-held «Queued»)
// Shots: $VS_STEER_SHOTS (a dir) — the hint, the ⚡, an injected row, the phone face.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored, freePorts, scratch, scratchDir, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, runnerFontEnv, realClicker, stopWrapper, CHROME_STORE, CHROME_QUIET, handedCliCandidates, handedCliNamed, fencedVerdict, fencedProgram, withoutVendorKeys, CSP_REPORTS_ENV } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { owedVerdict } from './lib/hosted-program.mjs';   // r15128: a program the hosted run owes this leg is never a skip there
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const WebSocket = require('ws');
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
const INPROC = path.join(REPO, 'scripts/fixtures/claude-inproc-cli.cjs');
const RACE = path.join(REPO, 'scripts/fixtures/claude-race-cli.cjs');
const CLOCK = path.join(REPO, 'scripts/fixtures/clock-scale.cjs'); // r5: the wrapper's clock ×$CLOCK_SCALE (its bounds END in a leg)
const BASE = '6428c67e';
let pass = 0, fail = 0, skipped = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 1400) : '')); } return !!c; };
const skip = (name, why) => { skipped++; console.log(`  ○ SKIP ${name} — ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 10000, step = 40) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch { } await sleep(step); } try { return !!(await fn()); } catch { return false; } };
const S = JSON.stringify;
// 主开发 r13965 (record 4357's law): the ONE named bound under which ⑪'s own-stop scene judges each of its facts — a fact comes
// when it comes; the bound only names how long the scene waits for it before it is said NOT FORMED
const FACT_MS = 15000;
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js')); // r5 ⑲: the person's view of the wrapper's records
const SHOTS = process.env.VS_STEER_SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
// B-fcd6 (主开发 r5688 / r5705): §A ⑧ records the one unrecorded Stop shape, in its fenced row only. The row hands VS_STEER_RECORD_DIR
// (its kept folder: the scene runs only then, and writes its four files there) and may hand VS_STEER_ONLY=A8 (§A ⑧ alone: the other
// §A scenes and §B are named skips; §0, the stand-in CLI only, runs as ever). A filter this suite does not have, or a folder that is
// not absolute or lies inside this tree, is red by name, and then nothing is written — never a silent run of everything, or of nothing.
const RECORD_DIR = process.env.VS_STEER_RECORD_DIR || '';
const STEER_ONLY = process.env.VS_STEER_ONLY || '';
const recordRel = RECORD_DIR && path.isAbsolute(RECORD_DIR) ? path.relative(REPO, RECORD_DIR) : null;
const RECORD_OK = recordRel !== null && (recordRel === '..' || recordRel.startsWith('..' + path.sep));
if (STEER_ONLY && STEER_ONLY !== 'A8') ok(false, `VS_STEER_ONLY names no scene this suite runs alone (${STEER_ONLY}): A8 is the one — the recording scene, §A ⑧`);
if (RECORD_DIR && !RECORD_OK) ok(false, `VS_STEER_RECORD_DIR is not an absolute folder outside this tree (${RECORD_DIR}): the recording is never written into the tree`);
// THIS SUITE'S TEARDOWN RUNS FIRST AT EXIT (r2 hygiene): registered before any scratch dir is minted — scratch.mjs removes
// those at exit too, in registration order, and a browser still alive then wrote its profile back (an 8 KB
// /tmp/vs-cst-chrome-<pid> left by every run that ended early). Each section pushes what ends its processes.
const atExit = [];
process.on('exit', () => { for (const f of atExit.splice(0)) { try { f(); } catch { } } });
// …and on a SIGNAL (acceptance r4): node's default for SIGTERM / SIGINT / SIGHUP ends the process WITHOUT its 'exit'
// handlers, so a run stopped in its first half (§0 / §A) left its wrappers, its CLIs and its scratch dirs behind. The
// teardown runs first; process.exit then lets scratch.mjs remove the dirs.
for (const [sig, code] of [['SIGTERM', 143], ['SIGINT', 130], ['SIGHUP', 129]]) process.on(sig, () => { for (const f of atExit.splice(0)) { try { f(); } catch { } } process.exit(code); });

// ── §0 THE REAL WRAPPER over the stand-in CLI (moved from the fast suite: the fast tier's 910 s sum had 0.77 s left) ──
console.log('§0 the REAL chat-wrapper over the stand-in CLI (the R0 turn shape)');
const NEW = ['remove', 'steer', 'steer-all', 'reorder', 'edit'];
const scratchRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-claude-steer-'));
atExit.push(() => fs.rmSync(scratchRoot, { recursive: true, force: true }));
/** A wrapper copy in a scratch tree (its src/ = this repo's: it requires only PURE src modules). */
function wrapperCopy(name, src) {
  const dir = path.join(scratchRoot, 'copy-' + name);
  fs.mkdirSync(path.join(dir, 'data', 'bin'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'src'), path.join(dir, 'src'));
  fs.writeFileSync(path.join(dir, 'data', 'bin', 'chat-wrapper.js'), src);
  return path.join(dir, 'data', 'bin', 'chat-wrapper.js');
}
let baseSrc = null;
try { baseSrc = execFileSync('git', ['-C', REPO, 'show', `${BASE}:data/bin/chat-wrapper.js`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { baseSrc = null; }
const BASE_WRAPPER = baseSrc ? wrapperCopy('base', baseSrc) : null;
const LANE_WRAPPER = path.join(REPO, 'data/bin/chat-wrapper.js');
async function boot(wrapperPath, label, { toolMs = 1500, env = {}, inproc = false, race = false, clock = 0, hooks = null } = {}) {
  const dir = fs.mkdtempSync(path.join(scratchRoot, label + '-'));
  // r6: the UserPromptSubmit hooks the CLI "loads" — the wrapper keys its hook bound on WHICH hook runs (its settings census)
  const cfg = hooks ? path.join(dir, 'claude-config') : null;
  if (cfg) {
    fs.mkdirSync(cfg, { recursive: true });
    const hook = hooks === 'product' ? { type: 'command', command: `node ${path.join(REPO, 'data/bin/vibespace-hook.mjs')}`, timeout: 10 } : { type: 'command', command: 'sleep 125' };
    fs.writeFileSync(path.join(cfg, 'settings.json'), JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: [hook] }] } }));
  }
  const cap = path.join(dir, 'cli-got.jsonl'), dlv = path.join(dir, 'delivered.jsonl'), inOut = path.join(dir, 'inproc.jsonl'), raceOut = path.join(dir, 'race.jsonl');
  // ⑭ the in-process CLI (scripts/fixtures/claude-inproc-cli.cjs) is preloaded INTO the wrapper's own process — and ⑮ the
  // riding race's scripted CLI (scripts/fixtures/claude-race-cli.cjs) the same way
  const argv = inproc ? ['-r', INPROC, wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), 'inproc-claude']
    : race ? ['-r', RACE, wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), 'race-claude']
    : [...(clock ? ['-r', CLOCK] : []), wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, STAND_IN];
  const w = spawn(process.execPath, argv, { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, STUB_CAPTURE: cap, STAND_IN_DELIVERED: dlv, INPROC_OUT: inOut, RACE_OUT: raceOut, STAND_IN_LONG_MS: String(toolMs), ...(clock ? { CLOCK_SCALE: String(clock) } : {}), ...(cfg ? { CLAUDE_CONFIG_DIR: cfg } : {}), VIBESPACE_SKIP_AGENT_HOOKS: '1', ...env } });
  atExit.push(() => { try { w.kill('SIGKILL'); } catch { } }); // a signal mid-run ends it too (its stand-in exits on stdin's end)
  const recs = []; let lb = '';
  w.stdout.setEncoding('utf8');
  w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { const r = JSON.parse(l); r.__at = Date.now(); recs.push(r); h.heard?.(r, l); } catch { } } });
  const lines = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
  const h = {
    dir, recs,
    got: () => lines(cap), delivered: () => lines(dlv),
    write: (line) => w.stdin.write(line + '\n'),
    say: (text, msgId, opts) => w.stdin.write(ad.formatChatInput(text, msgId, opts).stdinPayload + '\n'),
    of: (type) => recs.filter((r) => r.type === type && r.type !== '_stdin_ack'),
    hand: (state) => recs.filter((r) => r.type === 'input_handover' && (!state || r.state === state)),
    results: () => recs.filter((r) => r.type === 'result').length,
    toolUse: () => recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message?.content || []).includes('"tool_use"')),
    held: (msgId) => recs.some((r) => r.type === 'queue_changed' && (r.items || []).some((it) => it.msgId === msgId)),
    queueItems: () => { const q = recs.filter((r) => r.type === 'queue_changed'); return q.length ? q[q.length - 1].items || [] : []; },
    idx: (pred) => recs.findIndex(pred),
    meta: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8')); } catch { return null; } },
    inproc: () => lines(inOut),
    race: () => lines(raceOut),
    buf: () => { try { return fs.readFileSync(path.join(dir, 's.buf'), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { return []; } },
    log: () => { try { return fs.readFileSync(path.join(dir, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } },
    stop: () => w.stdin.write(ad.formatInterrupt() + '\n'),
    queued: (msgId) => recs.some((r) => r.type === 'queued_input' && r.msg_id === msgId),
    follows: () => lines(cap).filter((f) => f.type === 'control_request' && /^vs-stop-follow-/.test(f.request_id || '')).length,
    // Stop's ONE record, each frame's fate (r2): put back / kept by the CLI / already read
    drops: () => recs.filter((r) => r.type === 'queue_dropped').map((d) => ({ items: (d.items || []).map((it) => it.msgId), kept: d.kept || 0, keptIds: d.keptIds || [], landed: d.landed || 0, landedIds: d.landedIds || [] })),
    // the wrapper is stopped (SIGTERM, its exit awaited) before its dir goes — §55
    kill: () => stopWrapper(w, { dir }),
  };
  await until(() => fs.existsSync(path.join(dir, 's.json')));
  return h;
}
const isToolResult = (r) => r.type === 'user' && Array.isArray(r.message?.content) && r.message.content.some((b) => b.type === 'tool_result');
const said = (h, re) => h.recs.some((r) => r.type === 'assistant' && re.test(JSON.stringify(r.message?.content || [])));

/** ① Enter mid-tool. */
async function legEnter(wp, label) {
  const h = await boot(wp, label);
  h.say('TOOL-A run the slow command', 'm-a', { steer: true });   // ⑦ a stamped frame with no turn running = a plain send
  await until(h.toolUse);
  h.say('B handed while the tool runs', 'm-b', { steer: true });
  await until(() => h.results() >= (label.startsWith('base') ? 2 : 1), 12000);
  await sleep(300);
  const out = {
    aPlain: !h.hand().some((r) => (r.msg_ids || []).includes('m-a')),
    tookAtToolResult: h.delivered().some((d) => d.how === 'tool_result' && d.text === 'B handed while the tool runs'),
    ownTurns: h.delivered().filter((d) => d.how === 'turn').map((d) => d.text),
    held: h.held('m-b'),
    iHanded: h.idx((r) => r.type === 'input_handover' && r.state === 'handed' && (r.msg_ids || []).includes('m-b')),
    iTool: h.idx(isToolResult),
    iLanded: h.idx((r) => r.type === 'input_handover' && r.state === 'landed' && (r.msg_ids || []).includes('m-b')),
    iResult: h.idx((r) => r.type === 'result'),
    answered: said(h, /took in: B handed while the tool runs/),
    results: h.results(),
  };
  await h.kill();
  return out;
}
/** ② the ⚡ on a held row (and ③ «inject all»). */
async function legSteerHeld(wp, label, { all = false } = {}) {
  const h = await boot(wp, label, { toolMs: 2000 });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse);
  h.say('B held behind the turn', 'm-b');
  if (all) h.say('C held behind it', 'm-c');
  await until(() => h.held('m-b') && (!all || h.held('m-c')), 4000);
  const q = h.queueItems();
  // the WIRE frame the wrapper reads (the adapter's own spelling is §3's) — so an older wrapper's own answer is what is judged
  h.write(S(all ? { type: 'queue-op', op: 'steer-all', id: null } : { type: 'queue-op', op: 'steer', id: (q.find((it) => it.msgId === 'm-b') || {}).id }));
  await until(() => h.results() >= 1, 12000);
  await sleep(300);
  const out = {
    heldFirst: q.map((it) => it.msgId),
    opResults: h.of('queue_op_result').map((r) => `${r.op}:${r.ok}${r.reason ? ':' + r.reason : ''}`),
    handedVia: h.hand('handed').map((r) => `${(r.msg_ids || []).join(',')}@${r.via}`),
    landed: h.hand('landed').flatMap((r) => r.msg_ids || []),
    tookAtToolResult: h.delivered().filter((d) => d.how === 'tool_result').map((d) => d.text),
    emptied: h.queueItems().length === 0,
  };
  await h.kill();
  return out;
}
/** ④ a slash command stamped mid-turn is held (a command never joins a turn), and the ⚡ on it says why. */
async function legCommand(wp) {
  const h = await boot(wp, 'command', { toolMs: 1500 });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse);
  h.say('/cost', 'm-cmd', { steer: true });
  await until(() => h.held('m-cmd'), 4000);
  const id = (h.queueItems().find((it) => it.msgId === 'm-cmd') || {}).id;
  h.write(S({ type: 'queue-op', op: 'steer', id }));
  await until(() => h.of('queue_op_result').length >= 1, 4000);
  const out = { held: h.held('m-cmd'), handed: h.hand().length, refusal: h.of('queue_op_result').map((r) => `${r.ok}:${r.reason}:${r.detail}`), stillHeld: h.queueItems().some((it) => it.msgId === 'm-cmd') };
  await h.kill();
  return out;
}
/** ⑤ no tool result left: the CLI runs the handed frame as a turn of its own; a frame held behind it waits for that turn. */
async function legOwnTurn(wp) {
  const h = await boot(wp, 'ownturn', { toolMs: 1200 });
  h.say('LONG-A a long text answer, no tool', 'm-a');
  await until(() => h.recs.some((r) => r.type === 'system' && r.subtype === 'init'));
  await sleep(150);
  h.say('B handed with no tool result left', 'm-b', { steer: true });
  await sleep(100);
  h.say('C held behind the turn', 'm-c');
  await until(() => h.results() >= 3, 15000);
  await sleep(200);
  const turns = h.delivered().filter((d) => d.how === 'turn').map((d) => d.text);
  const out = {
    handed: h.hand('handed').flatMap((r) => r.msg_ids || []), own: h.hand('own-turn').flatMap((r) => r.msg_ids || []), landed: h.hand('landed').flatMap((r) => r.msg_ids || []),
    turns,
    // the held frame reached the CLI only AFTER the result of B's own turn (never inside it)
    cAfterB: (() => { const got = h.got().filter((f) => f.type === 'user').map((f) => JSON.stringify(f)); return got.findIndex((g) => g.includes('C held')) > got.findIndex((g) => g.includes('B handed')); })(),
    cRanOwn: turns[2] === 'C held behind the turn',
  };
  await h.kill();
  return out;
}
/** ⑥ Stop while the CLI still holds a handed frame (its tool is running): nothing may answer it after Stop. */
async function legStop(wp, label, { withHeld = false } = {}) {
  const h = await boot(wp, label, { toolMs: 4000 });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse);
  h.say('B handed, then Stop', 'm-b', { steer: true });
  if (withHeld) h.say('C held, then Stop', 'm-c');
  await until(() => h.hand('handed').length >= 1 && (!withHeld || h.held('m-c')), 4000);
  h.write(ad.formatInterrupt());
  await until(() => h.results() >= 2, 6000);
  await sleep(900);   // the stand-in's follow-up turn answers 300 ms in — anything that would answer B has by now
  const out = {
    drop: h.drops().map((d) => ({ items: d.items, kept: d.kept })),
    followInterrupt: h.follows(),
    kept: h.drops().flatMap((d) => d.keptIds),
    answeredB: said(h, /reply: B handed, then Stop/),
    cReached: h.got().some((f) => f.type === 'user' && JSON.stringify(f).includes('C held, then Stop')),
    results: h.results(),
  };
  await h.kill();
  return out;
}

/** ⑨ (r2) a CLI that says NO state word (before 2.1.257, or the switch unset): nothing proves "the turn ended, it runs
 *  what it holds", so the wrapper never advertises the door and holds a stamped frame — the base's order holds. */
async function legNoState(wp) {
  const h = await boot(wp, 'nostate', { toolMs: 800, env: { STAND_IN_NO_STATE: '1' } });
  h.say('LONG-A a text turn', 'm-a', { steer: true });
  await sleep(200);
  h.say('B stamped mid text turn', 'm-b', { steer: true });
  await until(() => h.results() >= 2, 6000);
  await sleep(200);
  h.say('H typed by VibeSpace at idle', 'm-h', { origin: 'dispatch' });
  await until(() => h.results() >= 3, 3000);
  const verbs = { sidecar: h.meta()?.caps?.queueVerbs, inBand: (h.of('queue_changed').pop() || {}).verbs };
  h.say('TOOL-C run the slow command', 'm-c');
  await until(h.toolUse, 4000);
  await sleep(100);
  h.say('D stamped mid tool, then Stop', 'm-d', { steer: true });
  await sleep(150);
  h.stop();
  await sleep(1500);
  const out = { verbs, bHeld: h.queued('m-b'), handed: h.hand().flatMap((r) => r.msg_ids || []), ranH: h.delivered().some((d) => /H typed/.test(d.text)), drops: h.drops(), answeredD: said(h, /D stamped mid tool/), dReached: h.got().some((f) => f.type === 'user' && S(f).includes('D stamped')) };
  await h.kill();
  return out;
}
/** ⑩ (r2) THE STOP WINDOW: C, stamped, reaches the wrapper `delay` ms after Stop — it is HELD, then runs as a turn of its
 *  own once the stop settles; the frame the CLI held at Stop is never answered. */
async function legLateC(wp, label, { delay = 0 } = {}) {
  const h = await boot(wp, label, { toolMs: 3000 });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('B handed, then Stop', 'm-b', { steer: true });
  await until(() => h.hand('handed').some((r) => (r.msg_ids || []).includes('m-b')), 3000);
  h.stop();
  if (delay) await sleep(delay);
  h.say('C typed right after Stop', 'm-c', { steer: true });
  await until(() => h.delivered().some((d) => d.how === 'turn' && d.text === 'C typed right after Stop'), 4000);
  await sleep(400);
  const out = { cHeld: h.queued('m-c'), cHanded: h.hand('handed').some((r) => (r.msg_ids || []).includes('m-c')), follows: h.follows(), answeredB: said(h, /reply:[^"]*B handed, then Stop/), cOwnTurn: h.delivered().some((d) => d.how === 'turn' && d.text === 'C typed right after Stop'), drops: h.drops() };
  await h.kill();
  return out;
}
/** ⑩ (r2) the SPLIT shape ($STAND_IN_SPLIT_FOLLOW — the real CLI's for a frame that reached it 15–22 ms after Stop): the CLI
 *  starts one follow-up turn per frame it held — EVERY one is interrupted on its init, nothing is answered. */
async function legSplit(wp) {
  const h = await boot(wp, 'split', { toolMs: 3000, env: { STAND_IN_SPLIT_FOLLOW: '1' } });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('B1 handed', 'm-b1', { steer: true });
  h.say('B2 handed', 'm-b2', { steer: true });
  await until(() => h.hand('handed').length >= 2, 3000);
  h.stop();
  await sleep(1500);
  const out = { follows: h.follows(), answered: said(h, /reply: B/), drops: h.drops(), settled: /stop settled \(idle\): 2 frame\(s\) the CLI held at Stop, 2 follow-up/.test(h.log()) };
  await h.kill();
  return out;
}
/** ⑪ (r2) the record's truth: Stop after B RODE a tool result (the model reads it in the request Stop cut) ⇒ `landed`. */
async function legRide(wp) {
  // r5473 (⑬'s placement, the same class): the Stop must land after the tool result and BEFORE the model speaks — the model's answer is
  // HELD by a file the leg never writes (the stand-in's STAND_IN_POST_HOLD), not a 1500 ms clock; the PREMISE is read at the Stop
  const postHold = path.join(fs.mkdtempSync(path.join(scratchRoot, 'ride-holds-')), 'post');
  const h = await boot(wp, 'ride', { toolMs: 600, env: { STAND_IN_POST_HOLD: postHold } });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('B handed mid tool', 'm-b', { steer: true });
  const toolResult = await until(() => h.recs.some(isToolResult), 4000);
  await sleep(200);
  const premise = { toolResult, results: h.results(), postHeld: !fs.existsSync(postHold) };
  h.stop();
  await sleep(800);
  const out = { premise, tookIn: h.delivered().filter((d) => d.how === 'tool_result').map((d) => d.text), drops: h.drops(), follows: h.follows(), landedAfter: h.hand('landed').flatMap((r) => r.msg_ids || []) };
  await h.kill();
  return out;
}
/** ⑪ (r2) …and Stop while B's OWN turn runs a tool: that is a stopped turn, no message is kept. */
// 主开发 r13965 (the hosted first try of 12-15 read no record at all for B: own, drops and follow-ups empty): B was said 200 ms
// after A by the suite's clock — but the wrapper hands a steer over only once its CLI has said a state word (data/bin/chat-wrapper.js
// stateProven), and before that word B is a plain next turn: never handed, so no own-turn. Each step now waits on its FACT under
// FACT_MS: A's init (the stand-in says its state word first, the wrapper reads its lines in order — the word is said by then), B's
// handed record, B's own turn running its tool; and the Stop's read is taken once the Stop has settled (the wrapper's «stop settled»).
async function legOwnStop(wp) {
  const h = await boot(wp, 'ownstop', { toolMs: 1500 });
  h.say('LONG-A a text turn', 'm-a');
  const aInit = await until(() => h.recs.some((r) => r.type === 'system' && r.subtype === 'init'), FACT_MS);
  h.say('TOOL-B handed with no tool result left', 'm-b', { steer: true });
  const handed = await until(() => h.hand('handed').some((r) => (r.msg_ids || []).includes('m-b')), FACT_MS);
  const bTool = await until(h.toolUse, FACT_MS);
  h.stop();
  const settled = await until(() => /stop settled/.test(h.log()), FACT_MS);
  const out = { formed: { aInit, handed, bTool, settled }, own: h.hand('own-turn').flatMap((r) => r.msg_ids || []), drops: h.drops(), follows: h.follows() };
  await h.kill();
  return out;
}
/** ⑪'s RED AT WILL (主开发 r13965): the hosted first try's order, BY ORDER — A and B reach the wrapper in ONE write, so it reads both
 *  lines in one pass before its CLI can say a state word: B is a plain next turn, never handed. Its own turn runs its tool, Stop,
 *  the Stop settles — and the record holds no own-turn for B, exactly the red's read. */
async function legOwnStopRed(wp) {
  const h = await boot(wp, 'ownstop-red', { toolMs: 1500 });
  h.write(ad.formatChatInput('LONG-A a text turn', 'm-a').stdinPayload + '\n' + ad.formatChatInput('TOOL-B handed with no tool result left', 'm-b', { steer: true }).stdinPayload);
  const bTool = await until(h.toolUse, FACT_MS);
  h.stop();
  const settled = await until(() => /stop settled/.test(h.log()), FACT_MS);
  const out = { formed: { bTool, settled }, handed: h.hand('handed').flatMap((r) => r.msg_ids || []), own: h.hand('own-turn').flatMap((r) => r.msg_ids || []), drops: h.drops(), follows: h.follows() };
  await h.kill();
  return out;
}
/** ⑫ (r2) a row VibeSpace typed (a dispatch) is never the person's to push into the turn. */
async function legOrigin(wp) {
  const h = await boot(wp, 'origin', { toolMs: 2000 });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('a dispatch frame', 'm-o', { origin: 'dispatch' });
  await until(() => h.held('m-o'), 3000);
  const row = h.queueItems().find((it) => it.msgId === 'm-o') || {};
  h.write(S({ type: 'queue-op', op: 'steer', id: row.id }));
  await until(() => h.of('queue_op_result').length >= 1, 3000);
  const out = { steerable: row.steerable, res: h.of('queue_op_result').map((r) => `${r.ok}:${r.reason}:${r.why || ''}`), reached: h.got().some((f) => f.type === 'user' && S(f).includes('a dispatch frame')) && !h.queueItems().some((it) => it.msgId === 'm-o') };
  await h.kill();
  return out;
}
/** ⑬ (r2) the Stop window is BOUNDED: a background helper keeps the CLI 'running' past the interrupted result (no idle) —
 *  2 s after that result the window closes with ONE log line and the frame held in it runs. */
async function legBound(wp) {
  // r5473 (the placement of the 2.369.423 candidate's ⑬ red {cHeld:false, reachedMs:40, boundLines:0}: made AT WILL at the candidate without
  // unit 3, by either clock of this scene — a Stop after the A turn's own result (no Stop window opens: C is handed over at once), or no
  // helper at the Stop (its idle settles the window)): the scene stands on FACTS — the model's answer after the tool result and the helper
  // are each HELD by a file the leg never writes (the stand-in's STAND_IN_POST_HOLD / STAND_IN_HELPER_HOLD; the kill ends the stand-in),
  // and the PREMISE is read at the Stop. The verdict and the bound (2 s) are unmoved
  const holds = fs.mkdtempSync(path.join(scratchRoot, 'bound-holds-')), postHold = path.join(holds, 'post'), helperHold = path.join(holds, 'helper');
  const h = await boot(wp, 'bound', { toolMs: 600, env: { STAND_IN_POST_HOLD: postHold, STAND_IN_HELPER_HOLD: helperHold } });
  h.say('TOOL-A BGAGENT-x run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  const toolResult = await until(() => h.recs.some(isToolResult), 4000);
  await sleep(100);
  const premise = { toolResult, results: h.results(), postHeld: !fs.existsSync(postHold), helperHeld: !fs.existsSync(helperHold) };
  h.stop();
  await sleep(50);
  h.say('C typed after Stop', 'm-c', { steer: true });
  const t0 = Date.now();
  await until(() => h.got().some((f) => f.type === 'user' && S(f).includes('C typed after Stop')), 5000);
  const out = { premise, cHeld: h.queued('m-c'), reachedMs: Date.now() - t0, boundLines: h.log().split('\n').filter((l) => /bound: the CLI owes nothing and said no idle 2000 ms after its last result \(a background task keeps it running\) — closed the Stop window/.test(l)).length };
  await h.kill();
  return out;
}
/** ⑮ (r4) RIDING IS NOT LANDED: B handed mid-tool reached the CLI just before its tool_result line but MISSED that request
 *  (scripts/fixtures/claude-race-cli.cjs) — a Stop before the model spoke counts B as HELD: kept, its follow-up interrupted
 *  in the same tick, nothing answered (7df30f96: `landed`, no interrupt, the follow-up answered after Stop). */
async function legRace(wp, label) {
  const h = await boot(wp, label, { race: true });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 3000);
  h.say('MARK-B handed mid tool', 'm-b', { steer: true });
  await until(() => h.race().some((x) => x.toolResultAfterB), 3000);
  h.stop();
  await sleep(600);
  const out = { drops: h.drops(), race: h.race(), landedAfter: h.hand('landed').flatMap((r) => r.msg_ids || []) };
  await h.kill();
  return out;
}
/** ⑮b (r7) EVERY FRAME A STOP TOUCHED SETTLES ONCE: the same race, B a 9 KB text (kept as a file beside the buffer) — the
 *  follow-up that took the riding B is interrupted, the window settles, and B's copy settles with it: its kept file goes
 *  (1f8de752 settled only `kept`: the riding copy re-pinned on every trim for ever, its file never dropped). */
async function legRidingSettles(wp, label) {
  const h = await boot(wp, label, { race: true });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 3000);
  h.say('MARK-B riding ' + 'b'.repeat(9000), 'm-b', { steer: true });
  await until(() => h.race().some((x) => x.toolResultAfterB), 3000);
  const files = () => { try { return fs.readdirSync(path.join(h.dir, 's.img')).length; } catch { return 0; } };
  const before = files();
  h.stop();
  await until(() => /stop settled/.test(h.log()), 4000);
  await sleep(200);
  const out = { before, after: files(), riding: /1 kept \(1 of them riding/.test(h.log()), said: /the Stop's frames settled \(idle\): kept \[\], riding into the interrupted follow-up \[m-b\]/.test(h.log()) };
  await h.kill();
  return out;
}
/** ⑯ (r4) THE WINDOW CLOSES ON THE CLI'S WORDS: a Stop that found B held by the CLI, and a 2.5 s prompt hook before the
 *  follow-up's init (the product's own hook waits on the hub up to 3 s) — the window waits through the hook and the init
 *  is interrupted. `emit` = the CLI says the hook's phase (the adapter's switch); without it the 30 s backstop alone. */
async function legHookStop(wp, label, { emit = true, hookMs = 2500 } = {}) {
  const h = await boot(wp, label, { toolMs: 1500, env: { STAND_IN_PROMPT_HOOK_MS: String(hookMs), ...(emit ? { CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1' } : {}) } });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, hookMs + 4000);
  h.say('MARK-B handed mid tool', 'm-b', { steer: true });
  await sleep(300);
  h.stop();
  await until(() => /stop settled|bound:|backstop:/.test(h.log()), hookMs + 6000);
  // a clock that closed the window early lets the follow-up run once the hook ends: wait for its answer or the settle
  await until(() => said(h, /reply: MARK-B/) || /stop settled/.test(h.log()), hookMs + 4000);
  await sleep(500);
  const lg = h.log();
  const out = { answeredB: said(h, /reply: MARK-B/), follows: h.follows(), hookWordsTeed: h.recs.filter((r) => r.type === 'system' && r.hook_event === 'UserPromptSubmit').length, settled: /stop settled \(idle\)/.test(lg), clockLines: lg.split('\n').filter((l) => /bound:|backstop:/.test(l)).map((l) => l.replace(/^\[[^\]]+\] /, '')), waited: /the window waits for its init/.test(lg) };
  await h.kill();
  return out;
}
/** ⑰ (r4) …and an OWED turn waits for its words too: A a text turn, B handed (the CLI owes it its own turn, which runs a
 *  tool, after a 2.5 s prompt hook), C held with Alt+Enter — C stays held until B's own turn ENDS (7df30f96: the 2 s bound
 *  drained C into the turn the CLI was starting, and C rode B's tool result — the hold became a hand-over). */
async function legHookOwed(wp, label) {
  const h = await boot(wp, label, { toolMs: 1200, env: { STAND_IN_PROMPT_HOOK_MS: '2500', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1', STAND_IN_LONG_MS: '1200' } });
  h.say('LONG-A a text turn', 'm-a');
  await until(() => h.recs.some((r) => r.type === 'system' && r.subtype === 'init'), 6000);
  await sleep(200);
  h.say('TOOL-B handed, owed its own turn', 'm-b', { steer: true });
  await sleep(100);
  h.say('C held until the turn ends', 'm-c');
  await until(() => h.results() >= 3, 15000);
  await sleep(300);
  const out = { rodeB: h.delivered().filter((d) => d.how === 'tool_result').map((d) => d.text), turns: h.delivered().filter((d) => d.how === 'turn').map((d) => d.text), cHeld: h.queued('m-c') };
  await h.kill();
  return out;
}
/** ⑱ (r4) THE COPY IS THE MESSAGE'S ONE RECORD — an edit rewrites it, and it names its witness: the uuid the wrapper
 *  stamped on the frame the CLI got (the CLI keeps it as its user record's uuid). */
async function legEditCopy(wp) {
  const h = await boot(wp, 'editcopy', { toolMs: 1500 });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('E please run the tests on staging', 'm-e');
  await until(() => h.held('m-e'), 3000);
  const row = h.queueItems().find((it) => it.msgId === 'm-e') || {};
  h.write(S({ type: 'queue-op', op: 'edit', id: row.id, text: 'E please run the tests locally, NOT on staging' }));
  await until(() => h.got().some((f) => f.type === 'user' && S(f).includes('locally, NOT on staging')), 6000);
  await sleep(2300); // the wrapper persists its buffer on a 2 s timer (the leg's dir goes with the kill)
  const copies = h.buf().filter((r) => r.webui_copy && r.msgId === 'm-e');
  const sent = h.got().find((f) => f.type === 'user' && S(f).includes('locally, NOT on staging')) || {};
  await h.kill();
  return { copies: copies.map((c) => ({ text: (c.message?.content || []).map((b) => b.text).join(''), cliUuid: c.cliUuid || null })), sentUuid: sent.uuid || null };
}
/** ⑲ (r5) EVERY WINDOW HAS A NAMED END — and THE BACKSTOP SPEAKS: after a Stop that found B held by the CLI, the follow-up's
 *  prompt hook says hook_started and then NOTHING (a lost hook_response). The pause ends at its bound («the prompt hook never
 *  answered»), the window falls to its 30 s backstop, and D — sent inside the window, held — is said to be «held — the turn is
 *  settling» (queue_settle: paused by the hook, then counting down to the backstop) and, at the backstop, «the turn did not
 *  answer in 30 s — delivered now». 6334e9a8: held for ever (48 s and counting; a second Stop did not free it). The wrapper's
 *  clock runs ×50 here (scripts/fixtures/clock-scale.cjs): its 15 s bound is 0.3 s, its 30 s backstop 0.6 s. */
async function legHookWedged(wp, label) {
  const h = await boot(wp, label, { toolMs: 1200, clock: 50, hooks: 'product', env: { STAND_IN_PROMPT_HOOK_MS: '200', STAND_IN_PROMPT_HOOK_WEDGED: '1', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1' } });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('B handed mid tool', 'm-b', { steer: true });
  await sleep(150);
  h.stop();
  await until(() => h.recs.some((r) => r.type === 'result' && r.is_error), 3000);
  await sleep(100);
  h.say('D sent inside the window', 'm-d');
  await until(() => h.got().some((f) => f.type === 'user' && S(f).includes('D sent inside the window')), 4000);
  await sleep(200);
  const lg = h.log();
  const out = { dHeld: h.queued('m-d'), dReached: h.got().some((f) => f.type === 'user' && S(f).includes('D sent inside the window')),
    neverAnswered: (lg.match(/the prompt hook never answered[^\n]*/) || [''])[0], backstop: (lg.match(/backstop: [^\n]*/) || [''])[0],
    settle: h.recs.filter((r) => r.type === 'queue_settle').map((r) => ({ state: r.state, until: r.until == null ? null : typeof r.until, hook: !!r.hook, ids: r.msg_ids })) };
  // the person's view, from the wrapper's records: D's bubble (the server's own record of the send) through the live normalizer
  const mm = createMessageManager('claude', 'w-wedged');
  mm.processLive({ type: 'user', _fromWebui: true, msgId: 'm-d', message: { role: 'user', content: [{ type: 'text', text: 'D sent inside the window' }] }, timestamp: new Date().toISOString() });
  const chips = [];
  for (const r of h.recs) { mm.processLive(JSON.parse(S(r))); const b = mm.messages.find((m) => m.webuiMsgId === 'm-d'); if (r.type === 'queue_settle') chips.push({ after: r.state, chip: b?.queueState || null, settling: b?.settling ? (b.settling.until ? 'until' : 'paused') : null }); }
  out.chips = chips;
  out.notice = mm.messages.filter((m) => m.noticeKind === 'queue-backstop').map((m) => m.content[0].text);
  await h.kill();
  return out;
}
/** ⑲b (r6) THE BOUND IS KEYED ON WHICH HOOK RUNS, NEVER ON HOW MANY: the product's hook absent, ONE hook of the person's own
 *  (the settings name `sleep 125`, no timeout — the CLI's 600 s) runs 1.5 s ×50 ≈ 75 s, past r5's 15 s + 30 s. The window
 *  waits on its words: B kept, its follow-up interrupted on its init, nothing answered after Stop (r5 gave a LONE hook the
 *  product's 15 s: the window closed inside the hook and the follow-up was answered — a billed turn). */
async function legLoneUserHook(wp, label, { hooks = 'user', env = {} } = {}) {
  const h = await boot(wp, label, { toolMs: 1200, clock: 50, hooks, env: { STAND_IN_PROMPT_HOOK_MS: '1500', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1', ...env } });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('B handed mid tool', 'm-b', { steer: true });
  await sleep(150);
  h.stop();
  // the lane settles at the idle after the follow-up's interrupted init; a window that closed early lets the follow-up answer
  await until(() => /stop settled/.test(h.log()) || said(h, /reply: B handed/), 6000);
  await sleep(400);
  const out = { answeredB: said(h, /reply: B handed/), follows: h.follows(), kept: h.drops().flatMap((d) => d.keptIds), closedEarly: /the prompt hook never answered|backstop:/.test(h.log()) };
  await h.kill();
  return out;
}
/** ⑳ (r5) A SECOND STOP INSIDE THE WINDOW IS HELD: Stop, and 100 ms later Stop again while the follow-up's 1.5 s prompt hook
 *  runs. Written raw, the second interrupt cancels the hook and the CLI DROPS the frame it held (measured on 2.1.312: no user
 *  record, the next request lacks it — the stand-in models it) while the record says «kept». Held, it is THE one interrupt on
 *  the follow-up's init: the frame stays in the conversation. */
async function legSecondStop(wp, label) {
  const h = await boot(wp, label, { toolMs: 1200, env: { STAND_IN_PROMPT_HOOK_MS: '1500', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1' } });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 5000);
  h.say('B handed mid tool', 'm-b', { steer: true });
  await sleep(150);
  h.stop();
  // the hook's own lines are the wrapper's (never teed): its log says when the follow-up's prompt hook started
  await until(() => /running a follow-up turn's prompt hook/.test(h.log()), 2000);
  await sleep(100);
  h.write(S({ type: 'control_request', request_id: 'person-stop-2', request: { subtype: 'interrupt' } }));
  await until(() => /stop settled/.test(h.log()), 6000);
  await sleep(300);
  const ints = h.got().filter((f) => f.type === 'control_request' && f.request?.subtype === 'interrupt').map((f) => f.request_id.replace(/-\d+-\d+$/, ''));
  const out = { kept: h.delivered().filter((d) => d.how === 'kept').map((d) => d.text), dropped: h.delivered().filter((d) => d.how === 'dropped').map((d) => d.text), interrupts: ints, drops: h.drops() };
  await h.kill();
  return out;
}
/** ⑭ (r2) the follow-up interrupt leaves IN THE SAME TICK as the init line's parse (the in-process CLI looks at once). */
async function legSameTick(wp, label) {
  const h = await boot(wp, label, { inproc: true });
  h.say('TOOL-A run the slow command', 'm-a');
  await until(h.toolUse, 4000);
  h.say('B handed, then Stop', 'm-b', { steer: true });
  await until(() => h.hand('handed').length >= 1, 3000);
  h.stop();
  await until(() => h.inproc().length >= 1, 3000);
  await sleep(200);
  const out = { inproc: h.inproc(), answered: said(h, /reply: B handed/) };
  await h.kill();
  return out;
}
/** ㉑ (B-5a4d; 主开发 r19183) WHAT A TURN BEGINS AND ENDS WITH IS IN THE FILE WHEN IT IS SAID: at each such line, as it is heard here, where the hub hears it, the file is
 *  read: is the very line in it? No clock: a slow machine says the line later, and it is in the file as it says it. (§B's legs ⑧d and ⑧e restart a real hub there.) Judged on the SECOND turn: at the
 *  CLI's first state word the wrapper proves its hand-over door and records the queue anew, and that record writes the file by itself, the word with it (box row 4557: the red copy had it) */
async function legWritten(wp, label) {
  const h = await boot(wp, label, { toolMs: 300 }), heard = [], idles = () => h.recs.filter((r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle').length;
  h.say('TOOL-A the first turn', 'm-0');
  await until(() => h.results() >= 1 && idles() >= 1, 8000);
  h.heard = (r, l) => {
    const word = r.type === 'result' ? 'result' : r.type !== 'system' ? null : r.subtype === 'init' ? 'init' : r.subtype === 'session_state_changed' ? r.state : null;
    if (word) heard.push([word, fs.readFileSync(path.join(h.dir, 's.buf'), 'utf8').includes(l)]);
  };
  h.say('TOOL-A run the slow command', 'm-a');
  await until(() => heard.some(([w]) => w === 'result') && heard[heard.length - 1][0] === 'idle', 8000);
  await h.kill();
  return { heard };
}
/** ⑧ the hello: the .354 three at boot, the steer pair from the CLI's first state word on (r2). */
async function legAdvert(wp) {
  const h = await boot(wp, 'advert');
  await until(() => h.of('queue_changed').length >= 1, 3000);
  const atBoot = { sidecar: h.meta()?.caps?.queueVerbs, inBand: h.of('queue_changed')[0]?.verbs };
  h.say('first turn', 'm-1');
  await until(() => h.results() >= 1, 4000);
  const proven = { sidecar: h.meta()?.caps?.queueVerbs, inBand: (h.of('queue_changed').pop() || {}).verbs };
  await h.kill();
  return { atBoot, proven };
}

const followMutant = wrapperCopy('no-follow-interrupt', fs.readFileSync(LANE_WRAPPER, 'utf8').replace("sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-stop-follow-", "void (JSON.stringify({ type: 'control_request', request_id: `vs-stop-follow-"));
// ⑭'s CONTROL: the same interrupt, 25 ms late (what a timer between the init line and the write would do)
const lateMutant = wrapperCopy('late-follow-interrupt', fs.readFileSync(LANE_WRAPPER, 'utf8').replace("sendChild(JSON.stringify({ type: 'control_request', request_id: `vs-stop-follow-", "setTimeout(sendChild, 25, JSON.stringify({ type: 'control_request', request_id: `vs-stop-follow-"));
// r4: the r2 rule, replayed — a 2 s clock from the result that never hears the prompt hook (the RED control for ⑯ / ⑰)
const LANE_SRC = fs.readFileSync(LANE_WRAPPER, 'utf8');
// B-fcd6 (主开发 r5807): A STOP HOLDS UNTIL THE PERSON SPEAKS AGAIN — this wrapper interrupts every turn the CLI begins by itself after a
// Stop, so an OLD window rule replayed in a copy (one that closed the window too early) would be caught by the hold and its control
// would answer nothing. Each such control replays its rule WITHOUT the hold (its branch cut): what that rule did is what it shows; the
// hold's own legs are scripts/test-claude-steer.mjs §8d
const HOLD_BRANCH = '      } else if (stopHold && !opened && !cliOwesTurn) {\n';
const noHold = (src) => src.replace(HOLD_BRANCH, '      } else if (false) {\n');
const r2Clock = LANE_SRC.includes('const OWED_BACKSTOP_MS = 30000;') && LANE_SRC.includes("if (msg.type === 'system' && msg.hook_event === 'UserPromptSubmit' && !msg.parent_tool_use_id")
  ? wrapperCopy('r2-clock', noHold(LANE_SRC).replace('const OWED_BACKSTOP_MS = 30000;', 'const OWED_BACKSTOP_MS = 2000;').replace("if (msg.type === 'system' && msg.hook_event === 'UserPromptSubmit' && !msg.parent_tool_use_id", "if (false && msg.type === 'system' && msg.hook_event === 'UserPromptSubmit' && !msg.parent_tool_use_id"))
  : null;
// r5's RED controls: the 6334e9a8 rules, replayed — a prompt-hook pause with no bound, a second Stop written raw
// 主开发 r7555 (lane bl-tests-a, the anchor census's SILENT row): since r6 (1f8de7524) every road's bound is its hook's timeout PLUS
// PROMPT_HOOK_MARGIN_MS (the product's own constant PRODUCT_PROMPT_HOOK_MS is no longer read), so r5's two anchors stood 0 times, the
// copy was null and ⑲'s control never ran, silently. The pause with no bound is now planted where every road adds it, through a
// named anchor (a move fails by name)
const noHookBound = wrapperCopy('no-hook-bound', anchored(LANE_SRC, 'const PROMPT_HOOK_MARGIN_MS = 5000;', 'const PROMPT_HOOK_MARGIN_MS = 1e9;', 'r5 RED: the prompt-hook pause with no bound (6334e9a8): no road\'s bound ever fires'));
const r5CountBound = LANE_SRC.includes('  const b = promptHookBound(hooksStarted);') ? wrapperCopy('r5-count-bound', noHold(LANE_SRC).replace('  const b = promptHookBound(hooksStarted);', "  const b = { ms: promptHooks.size > 1 ? OWN_PROMPT_HOOK_MS : PRODUCT_PROMPT_HOOK_MS, why: 'r5: by count' };")) : null;
// r7's RED controls: r6's census that never asks where the CLI runs (no remote line), and r6's settle of `kept` alone
const r6NoRemote = LANE_SRC.includes('  if (process.env.VIBESPACE_REMOTE_SID) return') ? wrapperCopy('r6-no-remote', noHold(LANE_SRC).replace('  if (process.env.VIBESPACE_REMOTE_SID) return', '  if (false) return')) : null;
const r6KeptOnly = LANE_SRC.includes('settleCopies(kept); settleCopies(rode);') ? wrapperCopy('r6-kept-only', LANE_SRC.replace('settleCopies(kept); settleCopies(rode);', 'settleCopies(kept);')) : null;
const rawSecondStop = LANE_SRC.includes(" && holdSecondStop(line)) continue;") ? wrapperCopy('raw-second-stop', LANE_SRC.replace(" && holdSecondStop(line)) continue;", " && false) continue;")) : null;
// ㉑'s RED copy: the lines of a turn's start and end left to the timer (2 s), as before B-5a4d, and no journal of what is said
const timerOnly = wrapperCopy('timer-only', anchored(anchored(LANE_SRC, 'const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => persistNow(), say: log }) : null;', 'const JOURNAL = null;', '㉑ RED: no journal'), "msg.subtype === 'compact_boundary')))) durable();", "msg.subtype === 'compact_boundary')))) schedulePersist();", '㉑ RED: the timer alone'));
const leg = (p) => p.catch((e) => ({ threw: String(e && e.message || e) }));
const [race, hookStop, hookStopNoEmit, hookStopCtl, hookOwed, hookOwedCtl, editCopy, riding, ridingCtl, remoteHook, remoteHookCtl] = await Promise.all([
  leg(legRace(LANE_WRAPPER, 'race')),
  leg(legHookStop(LANE_WRAPPER, 'hookstop')),
  leg(legHookStop(LANE_WRAPPER, 'hookstop-noemit', { emit: false })),
  r2Clock ? leg(legHookStop(r2Clock, 'hookstop-ctl')) : null,
  leg(legHookOwed(LANE_WRAPPER, 'hookowed')),
  r2Clock ? leg(legHookOwed(r2Clock, 'hookowed-ctl')) : null,
  leg(legEditCopy(LANE_WRAPPER)),
  leg(legRidingSettles(LANE_WRAPPER, 'riding')),
  r6KeptOnly ? leg(legRidingSettles(r6KeptOnly, 'riding-ctl')) : null,
  leg(legLoneUserHook(LANE_WRAPPER, 'remote-hook', { hooks: 'product', env: { VIBESPACE_REMOTE_SID: 'r-1' } })),
  r6NoRemote ? leg(legLoneUserHook(r6NoRemote, 'remote-hook-ctl', { hooks: 'product', env: { VIBESPACE_REMOTE_SID: 'r-1' } })) : null,
]);
const [wedged, lone, loneCtl, wedgedCtl, secondStop, secondStopCtl] = await Promise.all([
  leg(legHookWedged(LANE_WRAPPER, 'wedged')),
  leg(legLoneUserHook(LANE_WRAPPER, 'lone-hook')),
  r5CountBound ? leg(legLoneUserHook(r5CountBound, 'lone-hook-ctl')) : null,
  leg(legHookWedged(noHookBound, 'wedged-ctl')),
  leg(legSecondStop(LANE_WRAPPER, 'second-stop')),
  rawSecondStop ? leg(legSecondStop(rawSecondStop, 'second-stop-ctl')) : null,
]);
const [noState, late0, lateAfter, split, ride, ownStop, ownStopRed, origin, bound, sameTick, sameTickCtl, written, writtenCtl] = await Promise.all([
  leg(legNoState(LANE_WRAPPER)),
  leg(legLateC(LANE_WRAPPER, 'late0', { delay: 0 })),
  leg(legLateC(LANE_WRAPPER, 'late-after', { delay: 400 })),
  leg(legSplit(LANE_WRAPPER)),
  leg(legRide(LANE_WRAPPER)),
  leg(legOwnStop(LANE_WRAPPER)),
  leg(legOwnStopRed(LANE_WRAPPER)),
  leg(legOrigin(LANE_WRAPPER)),
  leg(legBound(LANE_WRAPPER)),
  leg(legSameTick(LANE_WRAPPER, 'sametick')),
  leg(legSameTick(lateMutant, 'sametick-ctl')),
  leg(legWritten(LANE_WRAPPER, 'written')),
  leg(legWritten(timerOnly, 'written-ctl')),
]);
const [enter, enterBase, steer1, steer1Base, steerAll, cmd, own, stop, stopCtl, stopHeld, advert] = await Promise.all([
  leg(legEnter(LANE_WRAPPER, 'enter')),
  BASE_WRAPPER ? leg(legEnter(BASE_WRAPPER, 'base-enter')) : null,
  leg(legSteerHeld(LANE_WRAPPER, 'steer')),
  BASE_WRAPPER ? leg(legSteerHeld(BASE_WRAPPER, 'base-steer')) : null,
  leg(legSteerHeld(LANE_WRAPPER, 'steer-all', { all: true })),
  leg(legCommand(LANE_WRAPPER)),
  leg(legOwnTurn(LANE_WRAPPER)),
  leg(legStop(LANE_WRAPPER, 'stop')),
  leg(legStop(followMutant, 'stop-ctl')),
  leg(legStop(LANE_WRAPPER, 'stop-held', { withHeld: true })),
  leg(legAdvert(LANE_WRAPPER)),

]);
ok(verdictOf(enter.aPlain), '⑦ a stamped frame with NO turn running is a plain send (no hand-over record — it opens the turn)', enter);
ok(enter.iHanded >= 0 && enter.iHanded < enter.iTool && !enter.held, '① Enter mid-tool: the wrapper writes the frame to the CLI AT ONCE (input_handover handed, before the tool result) — never held', enter);
ok(gateOf(enter.tookAtToolResult) && gateOf(enter.answered) && enter.results === 1 && S(enter.ownTurns) === S(['TOOL-A run the slow command']), '① …the CLI took it INTO THE RUNNING TURN at the tool result and answered it there — one turn, never a turn of its own', enter);
ok(enter.iLanded > enter.iTool && enter.iLanded < enter.iResult, '① …and the wrapper says it LANDED (after the tool result that carried it, before the turn\'s result)', enter);
if (enterBase) ok(gateOf(enterBase.held) && !enterBase.tookAtToolResult && S(enterBase.ownTurns) === S(['TOOL-A run the slow command', 'B handed while the tool runs']) && enterBase.iHanded < 0, `① RED on ${BASE}: the same Enter is HELD (queued) and runs as its own turn after the turn ends — the owner's «我没法插入»`, enterBase);
else console.log(`  ○ SKIP ①/② RED legs — ${BASE} is not in this checkout (a depth-1 clone: git show ${BASE}:data/bin/chat-wrapper.js failed); the lane legs above still ran`);
ok(S(steer1.heldFirst) === S(['m-b']) && S(steer1.opResults) === S(['steer:true']) && S(steer1.handedVia) === S(['m-b@steer']) && S(steer1.landed) === S(['m-b']) && S(steer1.tookAtToolResult) === S(['B held behind the turn']) && verdictOf(steer1.emptied), '② the ⚡ on a HELD row: steer ok → handed (via steer) → it leaves the strip → it lands at the tool result', steer1);
if (steer1Base) ok(S(steer1Base.opResults) === S(['steer:false:not-steerable']) && !steer1Base.tookAtToolResult.length, `② RED on ${BASE}: the wrapper refused the ⚡ («Claude Code takes no input into a running turn»)`, steer1Base);
ok(S(steerAll.heldFirst) === S(['m-b', 'm-c']) && S(steerAll.opResults) === S(['steer-all:true', 'steer-all:true']) && S(steerAll.tookAtToolResult) === S(['B held behind the turn', 'C held behind it']) && verdictOf(steerAll.emptied), '③ «inject all»: every held row, in queue order, each its own frame — both land at the tool result', steerAll);
ok(gateOf(cmd.held) && cmd.handed === 0 && gateOf(/^false:not-steerable:a command runs between turns/.test(cmd.refusal[0] || '')) && verdictOf(cmd.stillHeld), '④ a slash command is HELD even on Enter (the CLI runs a command between turns), and the ⚡ on it says so — it stays held', cmd);
ok(S(own.handed) === S(['m-b']) && S(own.own) === S(['m-b']) && !own.landed.length, '⑤ no tool result left: the turn ended first — the wrapper says own-turn (never «landed»)', own);
ok(S(own.turns) === S(['LONG-A a long text answer, no tool', 'B handed with no tool result left', 'C held behind the turn']) && gateOf(own.cAfterB) && verdictOf(own.cRanOwn), '⑤ …the CLI ran it as a turn of its own right after, and the HELD frame waited for THAT turn to end (never cut in)', own);
ok(S(stop.drop) === S([{ items: [], kept: 1 }]), '⑥ Stop with a handed frame: ONE queue_dropped that puts nothing back and counts it — «1 message you sent into the turn stays with it»', stop);
ok(stop.followInterrupt === 1 && S(stop.kept) === S(['m-b']) && !stop.answeredB, '⑥ the CLI started a turn for the frame it still held — the wrapper interrupted it on its init: NOTHING answers after Stop (the 2026-09-07 law), the frame stays in the conversation', stop);
ok(stopCtl.followInterrupt === 0 && verdictOf(stopCtl.answeredB), '⑥ CONTROL: a wrapper copy without that second interrupt — the CLI ANSWERS the frame after Stop (the measured 2.1.308 behaviour; the leg above can say no)', stopCtl);
ok(S(stopHeld.drop) === S([{ items: ['m-c'], kept: 1 }]) && !stopHeld.cReached && !stopHeld.answeredB, '⑥ Stop with BOTH: the held one comes back into the box (the .354 rule), the handed one stays with the turn — one record says both', stopHeld);
const HOLD3 = ['remove', 'reorder', 'edit'];
ok(S(advert.atBoot?.sidecar) === S(HOLD3) && S(advert.atBoot?.inBand) === S(HOLD3), '⑧ at boot the hello names NO steer — the sidecar caps and the first queue_changed say the .354 three (nothing has proven the CLI says its turn state yet)', advert);
ok(S(advert.proven?.sidecar) === S(NEW) && S(advert.proven?.inBand) === S(NEW), '⑧ …from the CLI\'s first state word on, both say [remove, steer, steer-all, reorder, edit] — the door the composer draws', advert);
// ── ACCEPTANCE r2 ──
ok(S(noState.verbs?.sidecar) === S(HOLD3) && S(noState.verbs?.inBand) === S(HOLD3) && gateOf(noState.bHeld) && !noState.handed?.length, '⑨ a CLI with NO state words: the door is never advertised and a STAMPED frame mid-turn is HELD (never written to a turn whose end nothing can prove)', noState);
ok(verdictOf(noState.ranH), '⑨ …a frame VibeSpace types at idle still RUNS (eeece327: held for the life of the wrapper)', noState);
ok(!noState.answeredD && !noState.dReached && verdictOf(noState.drops?.some((d) => d.items.includes('m-d'))), '⑨ …and Stop there answers nothing after it: the held frame comes back into the box', noState);
// (the stand-in settles a Stop in a few ms — the real CLI's 40–80 ms window, δ = 0 / 20 / 45, is §A ③)
ok(gateOf(late0.cHeld) && !late0.cHanded && verdictOf(late0.cOwnTurn), '⑩ the Stop window: C stamped right after Stop is HELD as a plain queued send, never handed — it ran as a turn of its own once the stop settled (eeece327: handed into the stopping turn)', late0);
ok(late0.follows === 1 && !late0.answeredB && S(late0.drops?.map((x) => x.keptIds)) === S([['m-b']]), '⑩ …the frame the CLI held at Stop is never answered (its follow-up interrupted), and the ONE record keeps it', late0);
ok(!lateAfter.cHeld && !lateAfter.cHanded && gateOf(lateAfter.cOwnTurn) && lateAfter.follows === 1 && !lateAfter.answeredB, '⑩ CONTROL: C typed once the stop has SETTLED is a plain send at idle (the window closed — it holds nothing for ever)', lateAfter);
ok(split.follows === 2 && !split.answered && S(split.drops?.map((x) => x.keptIds)) === S([['m-b1', 'm-b2']]) && verdictOf(split.settled), '⑩ the split shape: the CLI started a follow-up turn PER held frame — EVERY one interrupted on its init (eeece327: the second was answered); one record, kept 2', split);
ok(!!ride.premise && gateOf(ride.premise.toolResult) && ride.premise.results === 0 && verdictOf(ride.premise.postHeld), '⑪ PREMISE: at the Stop B\'s tool result had come and the model had NOT spoken (its answer HELD by the leg\'s file, 0 results) — a fact, not a clock (a broken premise is said here)', ride.premise || ride);
ok(S(ride.tookIn) === S(['B handed mid tool']) && S(ride.drops) === S([{ items: [], kept: 1, keptIds: ['m-b'], landed: 0, landedIds: [] }]) && ride.follows === 0 && S(ride.landedAfter) === S(['m-b']), '⑪ (r4) Stop after B RODE the tool result, before the model spoke: not proven read, so the record KEEPS it (its follow-up would be interrupted) — no follow-up came, so the settle says `landed` afterwards (chip «Steered»)', ride);
const ownStopReads = (x) => !!x && S(x.own) === S(['m-b']) && !x.drops?.length && x.follows === 0;
const unformed = (x) => Object.entries((x && x.formed) || {}).filter(([, v]) => !v).map(([k]) => k);
ok(unformed(ownStop).length === 0 && ownStopReads(ownStop), `⑪ Stop while B's OWN turn runs a tool: a stopped turn — no record counts B as kept (eeece327: kept 1)${unformed(ownStop).length ? ` — NOT FORMED under ${FACT_MS} ms: ${unformed(ownStop).join(', ')}` : ' — A\'s init, B handed, B\'s tool, the Stop settled, each a fact'}`, ownStop);
ok(unformed(ownStopRed).length === 0 && !ownStopRed.handed.includes('m-b') && !ownStopRed.own.length && !ownStopReads(ownStopRed), `⑪ RED (the hosted first try's order, by order — B reaches the wrapper before its CLI's first state word): B is never handed, no own-turn — the judge above reads it red${unformed(ownStopRed).length ? ` — NOT FORMED under ${FACT_MS} ms: ${unformed(ownStopRed).join(', ')}` : ''}`, ownStopRed);
ok(origin.steerable === false && S(origin.res) === S(['false:not-steerable:origin']), '⑫ a row VibeSpace typed: `steerable: false` on the row (no ⚡) and the wrapper refuses «VibeSpace\'s own message runs between turns» (eeece327: handed it)', origin);
ok(!!bound.premise && gateOf(bound.premise.toolResult) && bound.premise.results === 0 && gateOf(bound.premise.postHeld) && verdictOf(bound.premise.helperHeld), '⑬ PREMISE: at the Stop the A turn was in its post-tool window (its tool result came, no result yet: the answer HELD by the leg\'s file) and its helper still worked (HELD by the leg\'s file) — facts, not clocks (a broken premise is said here)', bound.premise || bound);
ok(gateOf(bound.cHeld) && bound.reachedMs >= 1500 && bound.reachedMs < 4000 && bound.boundLines === 1, '⑬ the Stop window is BOUNDED where the CLI owes nothing: no idle came (a helper kept the CLI running) — 2 s after the last result ONE log line says why it closed, and the frame held in it runs', bound);
// ── ACCEPTANCE r4 ──
ok(S(race.drops) === S([{ items: [], kept: 1, keptIds: ['m-b'], landed: 0, landedIds: [] }]) && gateOf(race.race?.some((x) => x.followInit && x.interruptedSameTick === true)) && !race.race?.some((x) => x.answeredAfterStop) && !race.landedAfter?.length, '⑮ RIDING IS NOT LANDED: B reached the CLI just before its tool_result line but missed that request — Stop counts it HELD (kept 1), the follow-up is interrupted in the same tick, nothing is answered (7df30f96: landed 1 and the follow-up answered)', race);
ok(!hookStop.answeredB && hookStop.follows === 1 && gateOf(hookStop.settled) && gateOf(hookStop.waited) && hookStop.hookWordsTeed === 0 && !hookStop.clockLines?.length, '⑯ a 2.5 s prompt hook before the follow-up\'s init: the window WAITS through it (the CLI said the hook\'s phase) and the init is interrupted — nothing answered; the hook words never reach the chat; no clock closed anything', hookStop);
ok(!hookStopNoEmit.answeredB && hookStopNoEmit.follows === 1 && gateOf(hookStopNoEmit.settled) && !hookStopNoEmit.clockLines?.length, '⑯ …and where the CLI says no hook phase, the 30 s backstop (above the product\'s 10 s hook timeout) still outlasts it: the init is interrupted, nothing answered', hookStopNoEmit);
if (hookStopCtl) ok(gateOf(hookStopCtl.answeredB) && hookStopCtl.follows === 0 && hookStopCtl.clockLines?.length === 1, '⑯ RED CONTROL: the r2 rule (a 2 s clock from the result, deaf to the hook) — the clock closed the window inside the hook and the follow-up was ANSWERED after Stop', hookStopCtl);
ok(!hookOwed.rodeB?.length && S(hookOwed.turns) === S(['LONG-A a text turn', 'TOOL-B handed, owed its own turn', 'C held until the turn ends']) && verdictOf(hookOwed.cHeld), '⑰ an OWED turn under a 2.5 s prompt hook: C (Alt+Enter) stays held until B\'s own turn ENDS — it never rides B\'s tool result, it runs as a turn of its own', hookOwed);
if (hookOwedCtl) ok(S(hookOwedCtl.rodeB) === S(['C held until the turn ends']), '⑰ RED CONTROL: the r2 rule drained C inside B\'s hook — it rode B\'s tool result (the hold became a hand-over)', hookOwedCtl);
ok(editCopy.copies?.length === 1 && editCopy.copies[0].text === 'E please run the tests locally, NOT on staging' && !!editCopy.sentUuid && editCopy.copies[0].cliUuid === editCopy.sentUuid, '⑱ an EDITED held frame: its ONE buffer copy says the latest words (7df30f96 kept the never-sent original) and names the uuid the wrapper stamped on the frame the CLI got — its witness', editCopy);
// ── ACCEPTANCE r5 ──
ok(gateOf(/the prompt hook never answered: 1 UserPromptSubmit hook\(s\) said started and no hook_response in 15 s \(the product's hook — every UserPromptSubmit hook the CLI loads is data\/bin\/vibespace-hook\.mjs: its registered 10 s timeout \+ 5 s\)/.test(wedged.neverAnswered || '')) && gateOf(/^backstop: /.test(wedged.backstop || '')) && gateOf(wedged.dHeld) && verdictOf(wedged.dReached), '⑲ (r5) a prompt hook that never answers: the pause ENDS at its bound and SAYS so («the prompt hook never answered» — the product\'s 10 s timeout + 5 s), the window falls to its 30 s backstop and D, held inside it, goes', wedged);
ok(S(wedged.settle) === S([{ state: 'settling', until: null, hook: true, ids: undefined }, { state: 'settling', until: 'number', hook: false, ids: undefined }, { state: 'backstop', until: null, hook: false, ids: ['m-d'] }])
  && S(wedged.chips) === S([{ after: 'settling', chip: 'queued', settling: 'paused' }, { after: 'settling', chip: 'queued', settling: 'until' }, { after: 'backstop', chip: 'queued', settling: null }]) && S(wedged.notice) === S(['The turn did not answer in 30 s — the held messages are delivered now']), '⑲ …THE BACKSTOP SPEAKS: D\'s chip says «held — the turn is settling» (paused while the hook runs, then counting down to the backstop), and at the backstop ONE notice says «the turn did not answer in 30 s — the held messages are delivered now»', wedged);
ok(!lone.answeredB && lone.follows === 1 && S(lone.kept) === S(['m-b']) && !lone.closedEarly, '⑲b (r6) a LONE hook of the person\'s own (the product\'s absent; 600 s by its settings) running ~75 s: the window waits on its words — B kept, the follow-up interrupted on its init, nothing answered after Stop', lone);
ok(!remoteHook.answeredB && remoteHook.follows === 1 && S(remoteHook.kept) === S(['m-b']) && !remoteHook.closedEarly, '⑲c (r7) a REMOTE-shaped session (VIBESPACE_REMOTE_SID; the hub\'s settings name only the product\'s hook, the hook that runs is the device\'s ~75 s): the census cannot read where the CLI runs ⇒ fail closed — B kept, nothing answered after Stop', remoteHook);
if (remoteHookCtl) ok(gateOf(remoteHookCtl.answeredB) && verdictOf(remoteHookCtl.closedEarly), '⑲c RED CONTROL: r6\'s census of the hub\'s files alone — the product\'s 15 s, the window closed inside the device\'s hook and B was ANSWERED after Stop', remoteHookCtl);
ok(riding.before === 1 && riding.after === 0 && gateOf(riding.riding) && verdictOf(riding.said), '⑮b (r7) a frame RIDING at Stop whose follow-up the window interrupted SETTLES by name: its kept file goes', riding);
if (ridingCtl) ok(ridingCtl.before === 1 && ridingCtl.after === 1, '⑮b RED CONTROL: r6\'s settle of `kept` alone — the riding frame\'s kept file LEAKS', ridingCtl);
if (loneCtl) ok(gateOf(loneCtl.answeredB) && verdictOf(loneCtl.closedEarly), '⑲b RED CONTROL: r5\'s bound by COUNT (a lone hook = the product\'s 15 s) — the window closed inside the hook and B was ANSWERED after Stop', loneCtl);
ok(!!wedgedCtl && gateOf(wedgedCtl.dHeld) && !wedgedCtl.dReached && !wedgedCtl.neverAnswered && !wedgedCtl.backstop, '⑲ RED CONTROL: the pause with no bound (6334e9a8) — D is still held when the leg gives up, nothing said', wedgedCtl);
ok(S(secondStop.kept) === S(['B handed mid tool']) && !secondStop.dropped?.length && secondStop.interrupts?.[secondStop.interrupts.length - 1] === 'person-stop-2' && !secondStop.interrupts.some((x) => /^vs-stop-follow/.test(x)) && S(secondStop.drops?.map((d) => d.keptIds)) === S([['m-b']]), '⑳ (r5) a second Stop inside the follow-up\'s prompt hook is HELD and becomes THE one interrupt on its init: B stays in the conversation, as the record says («kept»)', secondStop);
if (secondStopCtl) ok(S(secondStopCtl.dropped) === S(['B handed mid tool']) && S(secondStopCtl.drops?.map((d) => [d.keptIds, d.items])) === S([[['m-b'], []], [[], ['m-b']]]), '⑳ CONTROL: written raw (6334e9a8) it cancels the hook and the CLI DROPS B, which the first record had said was kept. Since row B-2f5a the wrapper hears that: a second record gives B back into the box', secondStopCtl);
ok(sameTick.inproc?.length === 1 && sameTick.inproc[0].sameTick === true && !sameTick.answered, '⑭ the follow-up interrupt is written IN THE SAME TICK as the init line\'s parse (the in-process CLI saw it before init() returned)', sameTick);
ok(sameTickCtl.inproc?.length === 1 && sameTickCtl.inproc[0].sameTick === false, '⑭ CONTROL: a copy that writes it 25 ms late (a timer between) is caught — the pin can say no', sameTickCtl);
ok(['running', 'init', 'result', 'idle'].every((w) => written.heard?.some((x) => x[0] === w)) && verdictOf(written.heard.every((x) => x[1])), '㉑ a turn\'s start (its state word, its init) and its end (its result, its idle) are in the wrapper\'s file as each is said, in a conversation\'s second turn too, where nothing else writes it: a hub that restarts the moment it hears one reads it', written);
ok(['running', 'init'].every((w) => writtenCtl.heard?.some((x) => x[0] === w)) && writtenCtl.heard.some((x) => (x[0] === 'running' || x[0] === 'init') && !x[1]), '㉑ RED (left to the timer of 2 s): the turn\'s start is said and is not in the file, not whole (the timer may ring between its two words)', writtenCtl);

try { fs.rmSync(scratchRoot, { recursive: true, force: true }); } catch { }

// ── §A THE REAL CLI, A LOCAL MOCK ──
console.log('§A the real claude CLI behind the real wrapper, a local mock of the messages API (no vendor traffic)');
// B-ddb9 (lane bl-scratch, 2026-11-17): VS_NO_REAL_CLI=1 (every acceptance run, every lane env, the test machine) means the
// REAL CLI is not run here — SKIP by name, whatever the PATH holds (a claude on it ran this leg under the flag before)
// B-ec25 (r117 part 4, 2026-11-20): the hosted heavy job runs EVERY suite under VS_NO_REAL_CLI=1 and names THIS leg among the legs
// sanctioned BY NAME (VS_REAL_CLI_SANCTIONED, a `;` list; test-ci-gate §2r: only the named suites read it) — honoured on the Actions
// runner only (GITHUB_ACTIONS): a lane env or a test machine that carries the word still skips. §A runs the installed claude
// only through its own fence: a scratch HOME and the LOCAL mock below — no vendor traffic. Without the sanction the flag skips it.
const REAL_CLI_SANCTION = 'test-claude-steer-chrome §A';
const REAL_CLI_SANCTIONED = String(process.env.VS_REAL_CLI_SANCTIONED || '').split(';').map((x) => x.trim()).includes(REAL_CLI_SANCTION) && process.env.GITHUB_ACTIONS === 'true';
const NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1' && !REAL_CLI_SANCTIONED;
if (process.env.VS_NO_REAL_CLI === '1' && REAL_CLI_SANCTIONED) console.log(`  (VS_NO_REAL_CLI=1 with the hosted heavy job's sanction «${REAL_CLI_SANCTION}»: §A runs the installed claude through its fence — every other leg stays under the flag)`);
// B-ba47 pick B: the HANDED env's candidates — this suite is a row of scratch.mjs REAL_CLI_ALLOW (a suite handed a non-temp
// home runs re-homed, so its own PATH / HOME no longer name the person's CLI; test-architecture §113)
const claudeCands = NO_REAL_CLI ? [] : handedCliCandidates('claude');
const claudeNamed = NO_REAL_CLI ? null : handedCliNamed('claude');   // the run NAMES its claude only by the handed VS_CLAUDE_BIN (r1139)
// the binary: the NAMED path itself when the run names one, else the first usable candidate (scripts/scratch.mjs fencedProgram)
const usableClaude = (c) => { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile() && fs.statSync(real).size > 10 * 1048576) return real; } catch { } return null; };
const claudeBin = fencedProgram({ off: NO_REAL_CLI, named: claudeNamed, candidates: claudeCands, usable: usableClaude });
// the checks the real CLI would have run, counted off this file's own block — a skip says its leg count, never a pass
const legsOf = (marker) => { const t = fs.readFileSync(new URL(import.meta.url), 'utf8'), i = t.indexOf(marker), j = t.indexOf('else {', i) + 6; let d = 1, k = j; while (d && k < t.length) { const c = t[k++]; if (c === '{') d++; else if (c === '}') d--; } return (t.slice(j, k).match(/(?<![\w.])ok\(/g) || []).length; };
const skips = [];
const fenced = owedVerdict(fencedVerdict({ off: NO_REAL_CLI, named: claudeNamed, found: claudeBin }), { env: process.env, owed: REAL_CLI_SANCTIONED ? `its sanction by name («${REAL_CLI_SANCTION}»)` : '' });   // ONE verdict for both fenced suites (scripts/scratch.mjs); r15128: sanctioned on the hosted runner and no program there ⇒ red
// §A ⑧'s placed waits END BY THEMSELVES (主开发 r5765): they are loops the vendor's program runs, not this leg — when the leg throws
// inside the scene, or the suite is ended from outside, nobody writes their file, the scratch folder goes at exit, and no one else
// may end a shell that program started. So a count beside the file test bounds each: HOLD_TICKS × 0.05 s ≈ 300 s, longer than the
// scene's own expiries summed (60 + 30 + 10 + 10 + 30 + 30 + 30 = 200 s). The background one still prints its mark at its end.
const HOLD_TICKS = 6000;
/** The mock (R0's): a main-loop request (its tools name Bash) whose last user message holds `TOOL-<n>S` answers ONE Bash
 *  `sleep <n>`; one that carries a tool_result answers text; anything else answers text at once. Every main request is
 *  logged with the FLAT text of its last user message (tool_result content included) and every mark in the request. */
async function startMock({ postMs = 0, holds = null } = {}) {
  const reqs = [];
  let seqN = 0;   // one order for every request's facts on this mock
  const flat = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => (b.type === 'text' ? b.text : b.type === 'tool_result' ? flat(b.content) : '')).join(' | ') : '');
  const srv = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', async () => {
      let body = null; try { body = JSON.parse(raw); } catch { }
      const msgs = Array.isArray(body?.messages) ? body.messages : [];
      const last = [...msgs].reverse().find((m) => m.role === 'user');
      const lastText = last ? flat(last.content) : '';
      const main = Array.isArray(body?.tools) && body.tools.some((t) => t && t.name === 'Bash');
      const hasTool = !!last && Array.isArray(last.content) && last.content.some((b) => b.type === 'tool_result');
      const entry = main ? { t: Date.now(), lastText, hasTool, all: S(msgs).match(/\bMARK-[A-Z0-9]+\b/g) || [], hungUpBeforeFirst: false, log: [] } : null;
      if (entry) reqs.push(entry);
      // §A ⑧ (B-fcd6): which words reached the model — the notification, the rider — read off the request's LAST user message
      if (entry && holds) Object.assign(entry, { notifInLast: /task-notification/i.test(lastText), rInLast: /\bMARK-R\b/.test(lastText) });
      // THE ORDER OF FACTS (the coordinator's rulings 2026-11-20 06:19Z / 06:25Z): each write and the response's close are RECORDED
      // with their order — never sampled from how fast this loop turned. A response emits `close` after EVERY finished reply, kept
      // connection or not, so only `close-before-finish` (the connection went while the reply was not all written) is a WITNESS of a
      // client gone; `close-after-finish` witnesses nothing — the mock cannot see whether a burst it wrote whole was read
      const note = (what) => { if (entry) entry.log.push([++seqN, what]); };
      res.on('finish', () => note('finish'));
      res.on('close', () => note(res.writableFinished ? 'close-after-finish' : 'close-before-finish'));
      if (!/\/v1\/messages(\?|$)/.test(req.url) || req.method !== 'POST' || !body?.stream) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(S({ id: 'msg_mock', type: 'message', role: 'assistant', model: body?.model || 'mock', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
        return;
      }
      // ④ the model takes `postMs` to answer after a tool result — the window a person presses Stop in after the frame rode it
      if (main && hasTool && postMs > 0) { let closed = false; res.on('close', () => { closed = true; }); await sleep(postMs); if (closed) { if (entry) entry.hungUpBeforeFirst = true; return; } }
      // KIND (c), MEASURED, never assumed (the coordinator's ruling 2026-11-19 22:56Z): the first event waits ONE tick, and a client
      // whose connection closed before it is RECORDED — «reached the server, the client hung up before the first event»
      let gone = false; const onGone = () => { gone = true; }; res.once('close', onGone);
      await new Promise((r) => setImmediate(r));
      res.off('close', onGone);
      if (gone || res.destroyed || !res.socket || res.socket.destroyed) { if (entry) entry.hungUpBeforeFirst = true; return; }
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      note('first-write');
      const ev = (type, data) => { try { res.write(`event: ${type}\ndata: ${S({ type, ...data })}\n\n`); } catch { } };
      ev('message_start', { message: { id: 'msg_mock_' + reqs.length, type: 'message', role: 'assistant', model: body.model || 'mock', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
      const tool = main && !hasTool && lastText.match(/\bTOOL-(\d+)S\b/);
      // §A ⑧ (B-fcd6), the scene's two answers: A's first request gets a BACKGROUND Bash held by its file, the request after that
      // tool's result a FOREGROUND Bash held by another — each command first writes its own «on» file (the leg's placed witness);
      // the background one prints BG-DONE-MARK-N only when it ends (its quotes keep the mark out of the command's own text)
      const holdAs = !holds || !entry ? null : !hasTool && !holds.bgSent && /\bBGHOLD\b/.test(lastText) ? 'bg' : hasTool && holds.bgSent && !holds.fgSent ? 'fg' : null;
      if (holdAs) {
        holds[holdAs + 'Sent'] = true; entry.answer = holdAs + '-tool';
        const q = (p) => `'${p}'`, heldOn = (f) => `n=0; while [ ! -e ${q(f)} ] && [ "$n" -lt ${HOLD_TICKS} ]; do sleep 0.05; n=$((n+1)); done`;   // bounded: HOLD_TICKS above
        const input = holdAs === 'bg'
          ? { command: `: > ${q(holds.bgOn)}; ${heldOn(holds.bg)}; echo BG-DONE-MARK-''N`, description: 'A background wait', run_in_background: true }
          : { command: `: > ${q(holds.fgOn)}; ${heldOn(holds.fg)}`, description: 'A foreground wait' };
        ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: `toolu_rec_${holdAs}_${reqs.length}`, name: 'Bash', input: {} } });
        ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: S(input) } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 5 } });
      } else if (tool) {
        ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_steer_' + reqs.length, name: 'Bash', input: {} } });
        ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: S({ command: `sleep ${tool[1]}`, description: `Sleep ${tool[1]} seconds` }) } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 5 } });
      } else {
        ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
        ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: (hasTool ? 'done after the tool ' : 'reply ') + (lastText.match(/\bMARK-[A-Z0-9]+\b/g) || []).join(',') } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 3 } });
      }
      ev('message_stop', {});
      note('end');
      res.end();
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, reqs, close: () => srv.close() };
}
const cliEnv = (home, port) => ({
  HOME: home, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', TERM: 'dumb',
  ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`, ANTHROPIC_API_KEY: ['sk-ant-api03', 'MOCK', 'not-a-real-key-measurement-only'].join('-'),
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1', DISABLE_BUG_COMMAND: '1', CLAUDE_CODE_ENABLE_TELEMETRY: '0',
  // the product's chat spawn sets both (src/adapters/claude-code.js): the turn state, and the prompt hook's phase (r4)
  CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1', CLAUDE_CODE_EMIT_USER_PROMPT_SUBMIT_HOOK_EVENTS: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1',
  // r6 (§ban-safety): the real CLI reaches ONLY the loopback mock — every other host behind a dead proxy (the acceptance's own patch, kept)
  HTTPS_PROXY: 'http://127.0.0.1:9', HTTP_PROXY: 'http://127.0.0.1:9', NO_PROXY: '127.0.0.1,localhost',
});
/** r4: the product's OWN hooks — registered the product's way (data/bin/vibespace-hook-register.mjs into the leg's HOME:
 *  SessionStart / UserPromptSubmit / Stop → node data/bin/vibespace-hook.mjs, `timeout: 10`) — against a loopback stand-in
 *  for the hub's /api/agent/* whose prompt-context answers after `ctxMs` (the hook aborts its fetch at 3 s).
 *  r15299: ONE prompt-context ask may be HELD — after `hold()` the next one waits for `release()`, and `holding()` says that it waits
 *  now: the CLI is inside that turn's prompt hook then, before its init. The hook's own abort ends the wait at 3 s (`holding()` false). */
async function hubStandIn(ctxMs) {
  const calls = [];
  let armed = false, held = null;
  const srv = http.createServer((req, res) => {
    const at = Date.now();
    const answer = (o) => { try { res.writeHead(200, { 'content-type': 'application/json' }); res.end(S(o)); } catch { } calls.push({ url: req.url, at }); };
    if (armed && /^\/api\/agent\/prompt-context(\?|$)/.test(req.url)) { armed = false; held = { waits: true, answer: () => answer({ context: '' }) }; res.on('close', () => { held.waits = false; }); }
    else if (req.url.startsWith('/api/agent/prompt-context')) setTimeout(() => answer({ context: '' }), ctxMs);
    else if (req.url.startsWith('/api/agent/stop-check')) answer({ block: false });
    else answer({ context: '' });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, calls, close: () => srv.close(), hold: () => { armed = true; }, holding: () => !!held && held.waits, release: () => { armed = false; if (held && held.waits) { held.waits = false; held.answer(); } } };
}
async function realWrapper(label, { postMs = 0, hookCtxMs = null, holds = null, script = null } = {}) {   // r14670 3: `script` — a copy of the wrapper (wrapperCopy)
  const mock = await startMock({ postMs, holds });
  const dir = scratchDir('cst-real-' + label);
  const home = path.join(dir, 'home'), work = path.join(dir, 'work');
  fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(work, { recursive: true });
  const env = cliEnv(home, mock.port);
  let hub = null;
  if (hookCtxMs !== null) {
    fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
    execFileSync(process.execPath, [path.join(REPO, 'data/bin/vibespace-hook-register.mjs')], { env: { HOME: home, PATH: process.env.PATH }, encoding: 'utf8' });
    hub = await hubStandIn(hookCtxMs);
    Object.assign(env, { VIBESPACE_API: 'http://127.0.0.1:' + hub.port, VIBESPACE_SESSION_TOKEN: ['vsst', 'suite', 'not-a-token'].join('_'), HTTPS_PROXY: 'http://127.0.0.1:9', HTTP_PROXY: 'http://127.0.0.1:9', NO_PROXY: '127.0.0.1,localhost' });
    delete env.VIBESPACE_SKIP_AGENT_HOOKS;
  }
  const w = spawn(process.execPath, [script || path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(dir, 's.buf'), path.join(dir, 's.json'), claudeBin, '--model', 'claude-sonnet-4-5'], { cwd: work, env, stdio: ['pipe', 'pipe', 'pipe'] });
  atExit.push(() => { try { w.kill('SIGKILL'); } catch { } try { endRootedProcesses(dir); } catch { } });
  const recs = []; let lb = '';
  w.stdout.setEncoding('utf8');
  w.stdout.on('data', (d) => {
    lb += d; let i;
    while ((i = lb.indexOf('\n')) >= 0) {
      const l = lb.slice(0, i); lb = lb.slice(i + 1); let r; try { r = JSON.parse(l); } catch { continue; }
      r.__at = Date.now(); recs.push(r);
      // the product answers a permission ask over stdio: allow the one Bash the mock asked for
      if (r.type === 'control_request' && r.request?.subtype === 'can_use_tool') w.stdin.write(S({ type: 'control_response', response: { subtype: 'success', request_id: r.request_id, response: { behavior: 'allow', updatedInput: r.request.input } } }) + '\n');
    }
  });
  await sleep(500);
  return {
    recs, mock, w, dir, home, work, hub,
    log: () => { try { return fs.readFileSync(path.join(dir, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } },
    sayBig: (o) => { const fp = path.join(dir, 'frame-' + Date.now() + '.json'); fs.writeFileSync(fp, S(o)); w.stdin.write(S({ type: '_frame_file', path: fp }) + '\n'); },
    write: (o) => w.stdin.write(S(o) + '\n'),
    say: (text, msgId, opts) => w.stdin.write(ad.formatChatInput(text, msgId, opts).stdinPayload + '\n'),
    stop: () => w.stdin.write(ad.formatInterrupt() + '\n'),
    hand: (state) => recs.filter((r) => r.type === 'input_handover' && r.state === state).flatMap((r) => r.msg_ids || []),
    results: () => recs.filter((r) => r.type === 'result').length,
    toolUse: () => recs.some((r) => r.type === 'assistant' && S(r.message?.content || []).includes('"tool_use"')),
    queued: (msgId) => recs.some((r) => r.type === 'queued_input' && r.msg_id === msgId),
    drops: () => recs.filter((x) => x.type === 'queue_dropped').map((d) => ({ items: (d.items || []).length, kept: d.kept || 0, keptIds: d.keptIds || [], landed: d.landed || 0, landedIds: d.landedIds || [] })),
    follows: () => recs.filter((x) => x.type === 'control_response' && /^vs-stop-follow-/.test(x.response?.request_id || '')).length,
    // the wrapper ends its CLI with it (SIGTERM, its exit awaited), then whatever is still rooted in the leg's dir
    end: async () => { await stopWrapper(w); try { endRootedProcesses(dir); } catch { } mock.close(); if (hub) hub.close(); },
  };
}
/** THE RESTART, replayed (r4): the wrapper's history buffer (what boot-restore loads as session.buffer) merged with the CLI's
 *  JSONL by src/session-store.js, then rebuilt by the claude normalizer — in a child whose HOME is the leg's (the JSONL is
 *  found under it). Returns the user bubbles: words, images, chip, msgId. */
function restartReplay(r) {
  const js = `const path=require('path'),fs=require('fs');const SS=require(${S(path.join(REPO, 'src/session-store.js'))});const {createMessageManager}=require(${S(path.join(REPO, 'src/normalizers.js'))});
const buffer=fs.readFileSync(${S(path.join(r.dir, 's.buf'))},'utf8');let sid=null;for(const l of buffer.split('\\n')){try{const x=JSON.parse(l);if(x.type==='system'&&x.subtype==='init'&&x.session_id){sid=x.session_id;break;}}catch{}}
const recs=new SS.SessionMessages({buffer,cwd:${S(r.work)},claudeSessionId:sid,backend:'claude'},'replay',{buffersDir:${S(r.dir)}}).raw();
const mm=createMessageManager('claude','replay');mm.convertHistory(recs);
process.stdout.write(JSON.stringify(mm.messages.filter(m=>m.role==='user').map(m=>({text:(m.content||[]).filter(b=>b.type==='text').map(b=>b.text).join(' ').slice(0,80),images:(m.content||[]).filter(b=>b.type==='image').length,chip:m.queueState||null,msgId:m.webuiMsgId||null}))));`;
  try { return JSON.parse(execFileSync(process.execPath, ['-e', js], { env: { HOME: r.home, PATH: process.env.PATH }, encoding: 'utf8', maxBuffer: 64 * 1048576, timeout: 60000 })); } catch (e) { return { threw: String(e.message || e).slice(0, 300) }; }
}
/** §A ③ (r2, re-derived r4): C, stamped, after a Stop that found B still held by the CLI — sent on the CLI's SIGNALS, never
 *  a fixed δ (the settle lands 38–70 ms after Stop on this box, so a fixed 45 ms was a coin flip): 'stop' (at once — always
 *  inside the window), 'result' (the wrapper teed the CLI's interrupted result and B's follow-up is still to come — inside BY
 *  CONSTRUCTION, r15299: the product's own prompt hook of that follow-up is HELD at the hub's stand-in until the wrapper said its word on
 *  C, so the CLI says neither its init nor its idle meanwhile — up to the hook's own 3 s; past it `windowOpenAt` reads the scene; by the
 *  result alone C raced the settle, and lost once on a hosted runner: C at +229 ms, after it),
 *  'settled' (once the wrapper logged the settle — outside: a plain send), or a number = a fixed δ the leg CLASSIFIES by what the wrapper did (held ⇒ it came inside, a plain send ⇒ after the settle) and prints. */
// THE LAW AS IT NOW IS (B-28b1 — the same row as B-1c04; the coordinator's ruling 2026-11-18 «TELL, DO NOT PRETEND»). The CLI runs
// the frame it held at Stop as a follow-up, and the wrapper interrupts it on its init in the same tick; on a loaded machine the CLI
// can read that interrupt after its request left. So after a Stop EITHER no request reached the model before the stop settled, OR
// exactly the held frame's ONE follow-up did — and then the wrapper recorded the stop-late fact on its result and the page drew it
// once. Anything else is red: a second leaked request, C before the settle, a leak that was not told, a fact told where nothing
// leaked. Every run prints how many follow-ups leaked, by leg: a leak is never a silent green.
// THE THIRD KIND (the coordinator's ruling 2026-11-19 22:56Z — measured, never assumed): (c) the follow-up's request reached the
// SERVER and its client hung up BEFORE the model's first event. The CLI's own result then says no reply and no spend; the product
// has no fact to tell, and telling «may be billed» on a guess is the pretending the law forbids. The leg calls a leak (c) ONLY when
// the mock MEASURED it (startMock: the first event held one tick, the client's close seen before it); (c) is printed and counted
// every run under its own name and is not red. A leak that is neither a told (b) nor a measured (c) stays RED. Whether the vendor
// bills (c) is unmeasured (row B-28b1).
// THE KIND FROM FACTS (the coordinator's rulings 2026-11-20 06:19Z / 06:25Z — the one-tick sample above read a hang-up that landed
// just past its tick as served): the judge says ONLY what it knows. (b) is owed exactly when THE CLI'S OWN RECORDS show the follow-up
// reached the model — tokens in its result's own usage, or an assistant record of that turn (what the wrapper reads, stopLateOf):
// told once, untold RED. (c) WITNESSED: the mock saw the client gone before its first write, or a close BEFORE the reply's finish,
// and the CLI's record is empty. (c) UNWITNESSED: the mock wrote its whole reply and the CLI's record is empty — lawful untold by the
// ruling (in the CLI the same event: it dropped the request before it took any event), but the mock CANNOT SEE whether a burst it
// wrote whole was read, so it is printed under its own name with its count every run. THE EDGE: a CLI that took the reply and states
// nothing reads as (c) unwitnessed — its count is the tripwire: on an idle machine it is expected to be 0 (the integrator's box run
// prints it; a number above 0 there goes to the coordinator). THE SKEPTIC'S CONTROL (a must): a reply the client really consumed,
// judged as if it leaked untold, is RED — widening (c) never passes a reply whose reading the CLI recorded.
const { createMessageManager: stopLawMM } = require(path.join(REPO, 'src/normalizers.js'));
function lateOf(recs) { return recs.filter((x) => x.type === 'result' && x.webui_stop_late).length; }
function shownOf(recs) {
  const mm = stopLawMM('claude', 'stop-law');
  mm.convertHistory(recs.filter((x) => x.type !== '_stdin_ack').map(({ __at, ...x }) => x));
  return mm.messages.filter((m) => m.content?.[0]?.stopLate).length;
}
/** `leaked` = each request after Stop that is not C's own, as asLeak reads it (its marks, the mock's facts, the CLI's records). */
function stopLaw(leaked, late, shown) {
  const k = kindOf(leaked);
  if (k === 'a') return late === 0 && shown === 0;
  if (k !== 'b' && k !== 'c' && k !== 'c-unwitnessed') return false;   // two leaks, or a request no kind knows
  if (!leaked[0].carries.includes('MARK-B') || leaked[0].carries.includes('MARK-C')) return false;
  return k === 'b' ? late === 1 && shown === 1 : late === 0 && shown === 0;   // (b): told once · (c), (c-unwitnessed): nothing told
}
const KIND_C = 'reached the server, the client hung up before the first event';
const KIND_C_UNWITNESSED = 'the mock wrote its whole reply and the CLI\'s record is empty (whether the burst was read the mock cannot see)';
/** the kind by FACTS: the CLI's own records say (b); else the mock's WITNESS (gone before the first write, a close before the
 *  reply's finish) says (c); else a reply written whole with an empty CLI record is (c) UNWITNESSED; anything else is no kind */
const kindOf = (leaked) => {
  if (!leaked.length) return 'a';
  if (leaked.length > 1) return 'many';
  const q = leaked[0];
  if (q.cli && (q.cli.tokens > 0 || q.cli.answered)) return 'b';
  if (q.hungUp || q.closedEarly) return 'c';
  if (q.served) return 'c-unwitnessed';
  return 'unknown';
};
/** the follow-up turn's OWN records (the CLI's — what stopLateOf reads): the first init after Stop, its result's own usage, and
 *  an assistant record of that turn (a `<synthetic>` one sent nothing) */
function followFactsOf(recs, tStop) {
  const i = recs.findIndex((x) => x.__at >= tStop && x.type === 'system' && x.subtype === 'init');
  if (i < 0) return { init: false, result: false, tokens: 0, answered: false };
  const j = recs.findIndex((x, k) => k > i && x.type === 'result');
  const u = (j >= 0 && recs[j].usage) || {};
  const tokens = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'].reduce((a, k) => a + (Number(u[k]) > 0 ? Number(u[k]) : 0), 0);
  const answered = recs.slice(i + 1, j < 0 ? recs.length : j).some((x) => x.type === 'assistant' && x.message && x.message.model !== '<synthetic>');
  return { init: true, result: j >= 0, tokens, answered };
}
/** a request after Stop as the law reads it: its marks, the mock's ordered facts — its WITNESSES only (gone before the first write;
 *  a close before the reply's finish) and whether it wrote its whole reply (`served`: finish) — and the CLI's own records (`cli`) */
const asLeak = (q, cli = null) => {
  const order = q.order || (q.log || []).map(([, w]) => w);
  return { carries: q.all || q.carries || [], hungUp: !!(q.hungUpBeforeFirst || q.hungUp), closedEarly: order.includes('close-before-finish'),
    served: order.includes('finish'), order, cli: cli || q.cli || null };
};
const leakedOf = (l) => (l.reqsAfterStop || []).filter((q) => !q.carries.includes('MARK-C')).map((q) => asLeak(q, l.cli));
// THE LAW's own red control (PURE): each kind a measured fact — and what stays red
{
  const B = ['MARK-A', 'MARK-B'], EMPTY = { tokens: 0, answered: false }, READ = { tokens: 14, answered: false };
  const told = { carries: B, hungUp: false, closedEarly: false, served: true, cli: READ };
  const hung = { carries: B, hungUp: true, closedEarly: false, served: false, cli: EMPTY };              // gone before the first write: witnessed
  const cutShort = { carries: B, hungUp: false, closedEarly: true, served: false, cli: EMPTY };          // closed before the reply's finish: witnessed
  const unwitnessed = { carries: B, hungUp: false, closedEarly: false, served: true, cli: EMPTY };       // the whole reply written, the CLI's record empty
  const consumed = { carries: B, hungUp: false, closedEarly: false, served: true, cli: READ };           // written whole AND the CLI's own result carries its tokens
  const answered = { carries: B, hungUp: false, closedEarly: false, served: true, cli: { tokens: 0, answered: true } };
  ok(gateOf(stopLaw([], 0, 0)) && gateOf(stopLaw([told], 1, 1)) && gateOf(stopLaw([hung], 0, 0)) && gateOf(stopLaw([cutShort], 0, 0)) && gateOf(stopLaw([unwitnessed], 0, 0))
      && !stopLaw([told], 0, 0) && !stopLaw([hung], 1, 1) && !stopLaw([unwitnessed], 1, 1) && !stopLaw([consumed], 0, 0) && !stopLaw([answered], 0, 0)
      && !stopLaw([told, told], 1, 1) && !stopLaw([hung, told], 1, 1) && !stopLaw([], 1, 1)
      && !stopLaw([{ carries: ['MARK-B', 'MARK-C'], hungUp: false, closedEarly: false, served: true, cli: READ }], 1, 1)
      && kindOf([hung]) === 'c' && kindOf([cutShort]) === 'c' && kindOf([unwitnessed]) === 'c-unwitnessed' && kindOf([told]) === 'b' && kindOf([consumed]) === 'b' && kindOf([answered]) === 'b' && kindOf([]) === 'a',
    'THE STOP LAW (B-28b1 + the rulings of 2026-11-19 and 2026-11-20), PURE: (a) none · (b) the CLI\'s own records show the follow-up reached the model, told once · (c) WITNESSED — gone before the first write, or closed before the reply\'s finish — with an empty CLI record: told nothing · (c) UNWITNESSED — the reply written whole, the CLI\'s record empty: told nothing, counted by name; RED: an untold (b) — a reply written whole AND consumed, or answered — a told (c), two leaks, a fact told where nothing leaked, C in a leak');
}
/** r15299: did the Stop window stand open as the wrapper took C? `word` = the wrapper's first word on C, null = none came; `hookWaits` = the
 *  follow-up's prompt hook still waited then (no word: as C went in). A frame is HELD only inside the window, so that word alone says open;
 *  sent, handed or lost while the hook waited = open, and the law's own red; sent or handed after the hook gave up = nobody knows */
const windowOpenAt = (word, hookWaits) => word === 'queued_input' || hookWaits === true;
/** r15299: C «inside the Stop window» — judged only where the window stood open as the wrapper took C (`formed.windowOpen`, the leg that
 *  holds it); where that is not known, the row is red as NOT FORMED, never as the law. `held` = the law: a plain queued send, never handed, ONE record keeps B */
const insideRow = (l) => { const open = !l.formed || l.formed.windowOpen !== false; return { open, held: l.cHeld === true && !l.cHanded && S(l.drops?.map((d) => d.keptIds)) === S([['m-b']]) }; };
{
  const B = [{ keptIds: ['m-b'] }], late = { cHeld: false, cHanded: false, drops: B, formed: { windowOpen: false, followSettled: true } };   // late = the hosted red's facts: C came after the settle
  const rows = [late, { ...late, formed: { ...late.formed, windowOpen: true } }, { ...late, cHeld: true, formed: { windowOpen: true } }, { ...late, cHeld: true, cHanded: true, formed: {} }].map(insideRow);
  ok(S(rows) === S([{ open: false, held: false }, { open: true, held: false }, { open: true, held: true }, { open: true, held: false }]) && S(unformed(late)) === S(['windowOpen']),
    'C INSIDE THE STOP WINDOW (r15299), PURE: a C the wrapper took after the window closed is a scene NOT FORMED, by its name; RED as the law\'s own: a C not held, or handed, while the window stood open');
  ok(S([['queued_input', true], ['queued_input', false], ['frame_stamp', true], ['input_handover', true], [null, true]].map((a) => windowOpenAt(...a))) === S([true, true, true, true, true]) && !windowOpenAt('frame_stamp', false) && !windowOpenAt('input_handover', false) && !windowOpenAt(null, false),
    '…and WAS IT OPEN, PURE: a held C says so by itself; a C sent, handed or LOST while the follow-up\'s hook waited is the law\'s to judge (never «not formed»); sent, handed or lost with no hook waiting is NOT FORMED');
}
const cReqsOf = (l) => (l.reqsAfterStop || []).filter((q) => q.carries.includes('MARK-C'));
// r14670 2: every word the wrapper closes a Stop window with (data/bin/chat-wrapper.js settleStop and onBound)
const SETTLE_WORDS = /stop settled \(|(?:bound: the CLI owes nothing|backstop: no prompt hook)[^\n]*the Stop window/;
// r14670 3: THE RED COPY of «after the drain» — the drain does NOT wait for the stop in flight. Formed by construction: the real CLI says
// its interrupted RESULT before its IDLE word (the wrapper settles a CLI that says state words at the idle), and the drain runs at every
// turn end — so the copy hands C to the CLI at the result, before the window's close: the one-stream order reads it
const DRAIN_UNHELD = wrapperCopy('drain-unheld', anchored(LANE_SRC, '  if (turnBusy || cliOwesTurn || stopping || jumpRestart || !promptQueue.length) return;', '  if (turnBusy || cliOwesTurn || jumpRestart || !promptQueue.length) return;', 'r14670 3 RED: the drain not waiting for the stop in flight'));
async function realLateC(at, { script = null } = {}) {
  const r = await realWrapper('late-' + at + (script ? '-red' : ''), { script, hookCtxMs: at === 'result' ? 0 : null });
  r.say('TOOL-5S run a slow command', 'm-a');
  await until(r.toolUse, 30000);
  await sleep(1200);
  r.say('MARK-B handed while the Bash runs', 'm-b', { steer: true });
  await sleep(1200);
  const reqsAtStop = r.mock.reqs.length, formed = {};
  if (at === 'result') r.hub.hold();
  const tStop = Date.now();
  r.stop();
  if (at === 'result') await until(() => r.hub.holding() && r.recs.some((x) => x.type === 'result' && x.__at >= tStop), FACT_MS, 1);
  else if (at === 'settled') await until(() => /stop settled/.test(r.log()), 8000, 2);
  else if (typeof at === 'number' && at > 0) { const tgt = tStop + at; while (Date.now() < tgt) await sleep(1); }
  const tC = Date.now() - tStop;
  let hookWaits = at === 'result' && r.hub.holding(), word = null;   // as C goes in; then as the wrapper says its word on it
  r.say('MARK-C sent after Stop', 'm-c', { steer: true });
  if (at === 'result') {   // the wrapper's FIRST word on C: held (queued_input), handed (input_handover) or sent (frame_stamp)
    const hookWaited = hookWaits;
    await until(() => { const x = r.recs.find((y) => y.type !== '_stdin_ack' && (y.msg_id === 'm-c' || (y.msg_ids || []).includes('m-c'))); if (x) { word = x.type; hookWaits = r.hub.holding(); } return !!x; }, FACT_MS, 1);
    r.hub.release();
    formed.windowOpen = windowOpenAt(word, hookWaits);
    if (!formed.windowOpen) formed.windowWhy = `the follow-up's prompt hook ${hookWaited ? 'gave up (its own 3 s) before' : 'was not waiting as C went in, nor when'} the wrapper took C (its word: ${word || 'none'})`;
  }
  // r14642: THE FACTS, never a fixed 3.5 s — C's own turn answered (the CLI's assistant record naming C), and the follow-up settled (its
  // own result, and every request after the Stop that is not C's finished at the mock: gone before the first write, closed before the
  // reply's finish, or its reply written whole); each under the suite's FACT_MS — not seen: NOT FORMED by name, never a verdict
  const answeredCNow = () => r.recs.some((x) => x.type === 'assistant' && /MARK-C/.test(S(x.message?.content || [])));
  await until(answeredCNow, FACT_MS);   // r14670 1: C's own turn answered is the LAW's to judge (a lost C is its red), never a formation fact
  formed.followSettled = await until(() => followFactsOf(r.recs, tStop).result && r.mock.reqs.slice(reqsAtStop).filter((q) => !(q.all || []).includes('MARK-C')).every((q) => { const o = asLeak(q).order; return !!q.hungUpBeforeFirst || o.includes('close-before-finish') || o.includes('finish'); }), FACT_MS);
  // r14642: «AFTER THE DRAIN» IN ONE STREAM — the wrapper's own output in its order (never two events the suite read from two places by
  // its own clock: the wrapper's line and the mock's socket): the queue line without C BEFORE the init record of the turn that answered
  // C; and the wrapper's own log: «stop settled» before «drained a held frame» (C reached the CLI only after the stop settled)
  const iq = r.recs.findIndex((y) => y.type === 'queued_input' && y.msg_id === 'm-c');
  const iDrain = iq < 0 ? -1 : r.recs.findIndex((x, k) => k > iq && x.type === 'queue_changed' && !(x.items || []).some((it) => it.msgId === 'm-c'));
  const iAns = r.recs.findIndex((x) => x.type === 'assistant' && /MARK-C/.test(S(x.message?.content || [])));
  const iCTurn = iAns < 0 ? -1 : r.recs.slice(0, iAns).map((x) => x.type === 'system' && x.subtype === 'init').lastIndexOf(true);
  // r14670 2: THE WINDOW's CLOSE BY EVERY WORD the wrapper closes it with — «stop settled (idle | result | a jump's kill)», its BOUND
  // («bound: the CLI owes nothing …, closed … the Stop window», SETTLE_BOUND_MS 2 s) and its BACKSTOP («backstop: no prompt hook … disarmed
  // … the Stop window», OWED_BACKSTOP_MS 30 s); each then drains C lawfully. THE TWO BOUNDS against FACT_MS (15 s): the bound closes inside
  // it; the backstop closes PAST it — a C drained by the backstop is not answered inside the wait, and the lost-C red names that road
  const lgOrd = r.log(), mSettled = SETTLE_WORDS.exec(lgOrd), iSettled = mSettled ? mSettled.index : -1, iDrained = lgOrd.indexOf('drained a held frame');
  const streamOrder = { drainBeforeCTurn: iDrain >= 0 && iCTurn > iDrain, settledBeforeDrained: iSettled >= 0 && iDrained > iSettled, closedBy: mSettled ? mSettled[0].slice(0, 40) : null, iDrain, iCTurn };
  const after = r.mock.reqs.slice(reqsAtStop);
  const out = {
    at, tC, delta: at, cHeld: r.queued('m-c'), cHanded: r.hand('handed').includes('m-c'), follows: r.follows(), drops: r.drops(),
    // the wrapper's own order of events: its settle line before C's «held» line (or C never held) = C came after the settle
    settledBeforeC: (() => { const lg = r.log(); const iS = lg.indexOf('stop settled'), iC = lg.indexOf('held a mid-turn frame'); return iS >= 0 && (iC < 0 || iS < iC); })(),
    formed, streamOrder,   // r14642: the facts the scene waited on, and «after the drain» read in one stream
    saysState: r.recs.some((x) => x.type === 'system' && x.subtype === 'session_state_changed'),   // r14670 3: the CLI says state words (the wrapper then settles at its idle)
    reqsAfterStop: after.map((q) => ({ carries: q.all, hungUp: !!q.hungUpBeforeFirst, order: asLeak(q).order })),
    cli: followFactsOf(r.recs, tStop),   // the follow-up's own records: the kind is read from them first
    answeredC: r.recs.some((x) => x.type === 'assistant' && /MARK-C/.test(S(x.message?.content || []))),
    late: lateOf(r.recs), shown: shownOf(r.recs),
  };
  await r.end(); return out;
}
/** §A ⑧ THE UNRECORDED SHAPE, RECORDED (row B-fcd6 — 主开发 r5688 / r5705, the lane's form row-form-B-fcd6.md). The wrapper's
 *  comment above initNames names it: a Stop while the CLI still HOLDS a rider (handed, in no request yet) and a background task's
 *  notification due in the same window — does the CLI merge them into ONE follow-up whose init names nothing? Only the real CLI can
 *  say. Every step waits on a FACT (a hold is a file this leg writes), each with a named HARNESS expiry; the leg judges nothing of
 *  the CLI: the form's witnesses say whether the scene formed (else a named skip), and what the CLI and the wrapper did is WRITTEN,
 *  whole, into VS_STEER_RECORD_DIR — frames.jsonl (the wrapper's buffer), transcript.jsonl (the CLI's own, under the scene's
 *  scratch HOME), mock-requests.json, meta.json. R never rides a tool result here (the foreground hold outlives the Stop), so the
 *  wrapper settles it kept whatever a follow-up says: the CLI's own shape is the measurement. */
async function recordStopRiderNotification() {
  const t0 = Date.now(), at = {}, harness = [], w = {}, holds = {};
  const r = await realWrapper('record', { holds });
  Object.assign(holds, { bg: path.join(r.dir, 'hold-bg'), fg: path.join(r.dir, 'hold-fg'), bgOn: path.join(r.dir, 'on-bg'), fgOn: path.join(r.dir, 'on-fg') });
  const wait = async (name, fn, ms, step = 20) => { if (await until(fn, ms, step)) { at[name] = Date.now(); return true; } harness.push(`HARNESS: ${name} — not seen in ${ms / 1000} s`); return false; };
  const stampOf = (id) => (r.recs.find((x) => x.type === 'frame_stamp' && x.msg_id === id) || {}).cli_uuid || null;
  const initsFrom = (t) => r.recs.filter((x) => x.type === 'system' && x.subtype === 'init' && x.__at >= t);
  const sid = () => (r.recs.find((x) => x.type === 'system' && x.subtype === 'init' && x.session_id) || {}).session_id || null;
  const transcriptFile = () => {
    const root = path.join(r.home, '.claude', 'projects'), want = sid();
    if (!want) return null;
    try { for (const d of fs.readdirSync(root)) { const f = path.join(root, d, want + '.jsonl'); if (fs.existsSync(f)) return f; } } catch { }
    return null;
  };
  const transcriptText = () => { const f = transcriptFile(); try { return f ? fs.readFileSync(f, 'utf8') : ''; } catch { return ''; } };
  const recordsOf = (txt) => txt.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return { unparsed: l.slice(0, 200) }; } });
  const NOTIF = /task-notification|BG-DONE-MARK-N/;
  const notifFrom = (t) => recordsOf(transcriptText()).find((x) => NOTIF.test(S(x)) && Date.parse(x.timestamp) >= t) || null;
  scene: {
    r.say('BGHOLD FGHOLD MARK-A start the work', 'm-a');
    if (!await wait('bgOn', () => fs.existsSync(holds.bgOn), 60000)) break scene;   // the background task runs (its own file)
    if (!await wait('fgOn', () => fs.existsSync(holds.fgOn), 30000)) break scene;   // the turn runs, on its placed foreground hold
    const aUuid = stampOf('m-a');
    w.aNamed = !!aUuid && r.recs.some((x) => x.type === 'system' && x.subtype === 'init' && Array.isArray(x.user_message_uuids) && x.user_message_uuids.includes(aUuid));
    w.bgWord = { taskStarted: r.recs.some((x) => x.type === 'system' && x.subtype === 'task_started'), toolResult: r.recs.some((x) => x.type === 'user' && S(x.message?.content || []).includes('toolu_rec_bg_')) };
    r.say('MARK-R a rider while it runs', 'm-r', { steer: true });
    if (!await wait('rHanded', () => r.hand('handed').includes('m-r'), 10000)) break scene;
    w.rHanded = true;
    w.rInNoRequest = !r.mock.reqs.some((q) => (q.all || []).includes('MARK-R'));
    at.stop = Date.now();
    r.stop();
    // the wrapper's own word that its Stop went out: the drop record it writes in the same tick as the interrupt (dropHeldForStop)
    if (!await wait('stopOut', () => r.recs.some((x) => x.type === 'queue_dropped' && x.__at >= at.stop), 10000)) break scene;
    w.stopOut = true;
    fs.writeFileSync(holds.bg, ''); at.bgHold = Date.now();   // the background task let go AFTER the Stop: its notification is due now
    await wait('settled', () => /stop settled/.test(r.log()), 30000);
    w.notifAfterStop = await wait('notifInTranscript', () => !!notifFrom(at.stop), 30000, 100);
    if (!w.notifAfterStop) break scene;
    // every turn the CLI began after the Stop has its result, and its last state word is idle after the notification's record
    const nAt = Date.parse(notifFrom(at.stop).timestamp);
    await wait('quiet', () => {
      const st = r.recs.filter((x) => x.type === 'system' && x.subtype === 'session_state_changed'), last = st[st.length - 1];
      return !!last && last.state === 'idle' && last.__at >= nAt && r.recs.filter((x) => x.type === 'result' && x.__at >= at.stop).length >= initsFrom(at.stop).length;
    }, 30000, 50);
  }
  // the foreground hold let go only now (the session is ended as §A's scenes end it); a hold the scene never reached is let go too
  for (const [k, f] of [['fgHold', holds.fg], ['bgHoldAtEnd', holds.bg]]) { try { if (!fs.existsSync(f)) { fs.writeFileSync(f, ''); at[k] = Date.now(); } } catch { } }
  await r.end();
  let version = '?'; try { version = execFileSync(claudeBin, ['--version'], { encoding: 'utf8', timeout: 20000, env: cliEnv(r.home, 9) }).trim(); } catch { }
  const rel = (t) => (typeof t === 'number' && Number.isFinite(t) ? t - (at.stop || t0) : null);
  const rUuid = stampOf('m-r'), aUuid = stampOf('m-a');
  const tText = transcriptText(), T = recordsOf(tText);
  const follows = at.stop ? initsFrom(at.stop).map((x) => ({ at: rel(x.__at), names: Array.isArray(x.user_message_uuids) ? x.user_message_uuids : 'absent', namesR: !!rUuid && Array.isArray(x.user_message_uuids) && x.user_message_uuids.includes(rUuid) })) : [];
  const tIndex = T.map((x, i) => ({ i, type: x.type || null, kind: (x.attachment && x.attachment.type) || x.subtype || x.operation || null, at: x.timestamp ? rel(Date.parse(x.timestamp)) : null,
    uuidIsR: !!rUuid && x.uuid === rUuid, sourceIsR: !!rUuid && !!x.attachment && x.attachment.source_uuid === rUuid, markR: /\bMARK-R\b/.test(S(x)), notif: NOTIF.test(S(x)) }))
    .filter((x) => x.uuidIsR || x.sourceIsR || x.markR || x.notif);
  const afterStop = (x) => x.at !== null && x.at >= 0;
  const rInT = tIndex.some((x) => (x.uuidIsR || x.sourceIsR) && afterStop(x)), nInT = tIndex.some((x) => x.notif && afterStop(x));
  const shape = !at.stop ? 'no Stop: the scene broke before it'
    : !follows.length ? 'no follow-up turn after the Stop'
      : follows.length === 1 ? (rInT && nInT ? 'merged: ONE follow-up after the Stop, and the transcript holds R and the notification after it' : `one follow-up after the Stop (the transcript after it: R ${rInT ? 'in' : 'absent'}, the notification ${nInT ? 'in' : 'absent'})`)
        : `not merged: ${follows.length} follow-ups after the Stop`;
  const drop = at.stop ? r.recs.find((x) => x.type === 'queue_dropped' && x.__at >= at.stop) || null : null;
  const rKept = !!drop && (drop.keptIds || []).includes('m-r');
  const rLanded = !!at.stop && r.recs.some((x) => x.type === 'input_handover' && x.state === 'landed' && (x.msg_ids || []).includes('m-r') && x.__at >= at.stop);
  const lg = r.log();
  const riding = /handed: \d+ kept \((\d+) of them riding a tool result\)/.exec(lg);
  const verdict = { shape, follows, rByWrapper: rLanded ? 'landed' : rKept ? 'kept' : 'neither: no record of R at the Stop', ridingAtStop: riding ? Number(riding[1]) : null, settled: (/stop settled \([^\n]*/.exec(lg) || [null])[0] };
  const missing = [['A named by its own init', w.aNamed], ['R handed', w.rHanded], ['R in no request before the Stop', w.rInNoRequest], ['the Stop went out', w.stopOut], ['the notification in the transcript after the Stop', w.notifAfterStop]]
    .filter(([, v]) => !v).map(([n]) => n);
  const formed = !missing.length;
  const meta = {
    row: 'B-fcd6', scene: 'test-claude-steer-chrome §A ⑧: a Stop while the CLI still holds a rider, a background notification due in the same window',
    cli: { version, program: path.basename(claudeBin) },
    environment: { platform: process.platform, arch: process.arch, kernel: os.release(), node: process.version, cpus: os.cpus().length, load: os.loadavg().map((x) => Math.round(x * 100) / 100), hosted: process.env.GITHUB_ACTIONS === 'true' },
    startedAt: new Date(t0).toISOString(),
    times: { note: 'ms from the moment the leg wrote the Stop (negative: before it)', ...Object.fromEntries(Object.entries(at).map(([k, v]) => [k, rel(v)])) },
    holds, frames: { a: { msgId: 'm-a', cliUuid: aUuid }, r: { msgId: 'm-r', cliUuid: rUuid } },
    witnesses: w, formed, missing, verdict,
    transcript: { found: !!tText, records: T.length, index: tIndex },
    stdout: r.recs.map((x) => [rel(x.__at), x.type || null, x.subtype || x.state || null]),
    wrapperLog: lg.split('\n').filter(Boolean),
    harness,
  };
  const reqs = r.mock.reqs.map((q, i) => ({ i, at: rel(q.t), hasTool: q.hasTool, answer: q.answer || 'text', marksInRequest: q.all, notifInLast: !!q.notifInLast, rInLast: !!q.rInLast,
    hungUpBeforeFirst: !!q.hungUpBeforeFirst, order: (q.log || []).map(([, x]) => x), lastText: String(q.lastText || '').slice(0, 4000) }));
  let frames = ''; try { frames = fs.readFileSync(path.join(r.dir, 's.buf'), 'utf8'); } catch { }
  const files = { 'frames.jsonl': frames, 'transcript.jsonl': tText, 'mock-requests.json': JSON.stringify(reqs, null, 2) + '\n', 'meta.json': JSON.stringify(meta, null, 2) + '\n' };
  const writeFacts = { dir: RECORD_DIR, wrote: [], there: [], bytes: {} };
  try {
    fs.mkdirSync(RECORD_DIR, { recursive: true });
    writeFacts.there = Object.keys(files).filter((f) => fs.existsSync(path.join(RECORD_DIR, f)));   // an earlier recording is never written over
    if (!writeFacts.there.length) for (const [f, body] of Object.entries(files)) { fs.writeFileSync(path.join(RECORD_DIR, f), body); writeFacts.wrote.push(f); writeFacts.bytes[f] = Buffer.byteLength(body); }
  } catch (e) { writeFacts.threw = String((e && e.message) || e).slice(0, 200); }
  const whole = writeFacts.wrote.length === 4 && frames.length > 0 && Object.entries(files).every(([f, body]) => { try { return fs.readFileSync(path.join(RECORD_DIR, f), 'utf8') === body; } catch { return false; } });
  return { formed, missing, witnesses: w, verdict, harness, whole, writeFacts, version };
}
if (fenced.act === 'red') ok(false, `§A ${fenced.why} — a fenced leg is RED, never a skip (主开发 r1139)`);
else if (fenced.act === 'skip') { const n = legsOf("else if (fenced.act === 'skip') { const n = legsOf"); skip(`§A (${n} checks)`, `${fenced.why} — the stand-in legs below still run`); skips.push(`§A: ${n} checks`); }
else {
  console.log(`  (claude ${(() => { try { return execFileSync(claudeBin, ['--version'], { encoding: 'utf8', timeout: 20000, env: { HOME: os.tmpdir(), PATH: '/usr/bin:/bin' } }).trim(); } catch { return '?'; } })()})`);
  // VS_STEER_ONLY=A8 (row B-fcd6): §A ⑧ alone — the scenes below are a named skip with their count, never a silent pass (the
  // count's marker is this comment's own words: a marker holding a brace would unbalance §A's own count around it)
  if (STEER_ONLY === 'A8') { const n = legsOf('VS_STEER_ONLY=A8 (row B-fcd6): §A ⑧ alone —'); skip(`§A ①–⑦ (${n} checks)`, 'VS_STEER_ONLY=A8: the row runs §A ⑧ alone'); }
  else {
  const [lands, stops, rl0, rlRes, rlSet, rl20, rl45, rlRed, rride] = await Promise.all([
    (async () => {
      const r = await realWrapper('lands');
      r.say('TOOL-6S run a slow command', 'm-a');
      await until(r.toolUse, 30000);
      await sleep(1500);
      r.say('MARK-B handed while the Bash runs', 'm-b', { steer: true });
      await until(() => r.results() >= 1, 30000);
      await sleep(800);
      const after = r.mock.reqs.filter((q) => q.hasTool);
      // THE SKEPTIC'S CONTROL (2026-11-20, a must): this turn's reply after the tool was really CONSUMED — the mock wrote it whole,
      // and the CLI's own result carries its tokens. Judged as if it had leaked after a Stop and nothing was told, it must be RED
      const consumed = after.length ? asLeak({ ...after[after.length - 1], all: ['MARK-B'] }, followFactsOf(r.recs, 0)) : null;
      const out = { handed: r.hand('handed'), landed: r.hand('landed'), results: r.results(), afterTool: after.map((q) => q.lastText.slice(0, 400)), reqs: r.mock.reqs.length, consumed };
      await r.end(); return out;
    })(),
    (async () => {
      const r = await realWrapper('stop');
      r.say('TOOL-8S run a slow command', 'm-a');
      await until(r.toolUse, 30000);
      await sleep(1500);
      r.say('MARK-B handed then Stop', 'm-b', { steer: true });
      await sleep(1500);
      const reqsAtStop = r.mock.reqs.length, tStop = Date.now();
      r.stop();
      await until(() => r.results() >= 2, 15000);
      await sleep(2500);
      const reqsAfterStop = r.mock.reqs.length - reqsAtStop;
      const cli = followFactsOf(r.recs, tStop);
      const leaked = r.mock.reqs.slice(reqsAtStop).map((q) => asLeak(q, cli));   // B-28b1: before MARK-D, every one is a leaked follow-up
      const late = lateOf(r.recs), shown = shownOf(r.recs);
      const follow = r.follows();
      const kept = r.drops().flatMap((d) => d.keptIds);
      const drop = r.drops().map((d) => ({ items: d.items, kept: d.kept }));
      r.say('MARK-D the next message after Stop', 'm-d');
      await until(() => r.mock.reqs.length > reqsAtStop + reqsAfterStop, 20000);
      await sleep(500);
      const next = r.mock.reqs[r.mock.reqs.length - 1];
      const out = { reqsAfterStop, leaked, late, shown, follow, kept, drop, nextCarries: next ? next.all : null };
      await r.end(); return out;
    })(),
    realLateC('stop'), realLateC('result'), realLateC('settled'), realLateC(20), realLateC(45), realLateC('stop', { script: DRAIN_UNHELD }),
    (async () => {
      // ④ B rides the tool result, the model takes 1.5 s to answer it — Stop in that window
      const r = await realWrapper('ride', { postMs: 1500 });
      r.say('TOOL-3S run a slow command', 'm-a');
      await until(r.toolUse, 30000);
      await sleep(800);
      r.say('MARK-B handed while the Bash runs', 'm-b', { steer: true });
      await until(() => r.mock.reqs.some((q) => q.hasTool), 20000);
      await sleep(300);
      r.stop();
      await sleep(2000);
      const out = { rodeWith: (r.mock.reqs.find((q) => q.hasTool) || {}).lastText?.includes('MARK-B') || false, drops: r.drops(), follows: r.follows(), landedAfter: r.hand('landed') };
      await r.end(); return out;
    })(),
  ]);
  ok(!!lands.consumed && gateOf(lands.consumed.order.includes('end')) && gateOf(lands.consumed.cli) && lands.consumed.cli.tokens > 0 && kindOf([lands.consumed]) === 'b' && !stopLaw([lands.consumed], 0, 0),
    '§A ① THE SKEPTIC\'S CONTROL (a must): a reply the client really CONSUMED (the mock wrote it whole; the CLI\'s own result carries its tokens), judged as if it had leaked after a Stop with nothing told, is RED — kind (b), owed; widening (c) never passes a reply that was read', lands.consumed);
  ok(lands.afterTool.length === 1 && gateOf(/The user sent a new message while you were working:\s*MARK-B handed while the Bash runs/.test(lands.afterTool[0])) && lands.results === 1, '§A ① the REAL CLI took the stamped frame INTO THE RUNNING TURN: the request after the tool result carries «The user sent a new message while you were working: …» — one turn', lands);
  ok(S(lands.handed) === S(['m-b']) && S(lands.landed) === S(['m-b']), '§A ① …and the wrapper said handed → landed', lands);
  console.log(`    §A leaked follow-ups (B-28b1: the CLI read the second interrupt after its request left) — ② ${stops.leaked.length} · ③ stop ${leakedOf(rl0).length} · result ${leakedOf(rlRes).length} · settled ${leakedOf(rlSet).length} · δ20 ${leakedOf(rl20).length} · δ45 ${leakedOf(rl45).length}; told ${[stops, rl0, rlRes, rlSet, rl20, rl45].map((l) => l.late).join('/')}, shown ${[stops, rl0, rlRes, rlSet, rl20, rl45].map((l) => l.shown).join('/')}`);
  { const K = [['②', stops.leaked], ['③ stop', leakedOf(rl0)], ['result', leakedOf(rlRes)], ['settled', leakedOf(rlSet)], ['δ20', leakedOf(rl20)], ['δ45', leakedOf(rl45)]];
    const facts = (l) => (l.length ? ` [cli ${l[0].cli ? `${l[0].cli.tokens} tokens${l[0].cli.answered ? ', answered' : ''}` : '?'} · mock ${l[0].order.join('>') || '—'}${l[0].hungUp ? ' · hung up before the first write' : ''}]` : '');
    console.log(`    §A the kind of each (a none · b told · c ${KIND_C} · c-unwitnessed ${KIND_C_UNWITNESSED}): ${K.map(([n, l]) => `${n} ${kindOf(l)}${facts(l)}`).join(' · ')}`);
    console.log(`    §A counts — (c) witnessed: ${K.filter(([, l]) => kindOf(l) === 'c').length} · (c) UNWITNESSED, the tripwire (0 expected on an idle machine): ${K.filter(([, l]) => kindOf(l) === 'c-unwitnessed').length}`); }
  ok(stops.follow === 1 && S(stops.kept) === S(['m-b']) && verdictOf(stopLaw(stops.leaked, stops.late, stops.shown)), '§A ② Stop while the CLI held it: the CLI started a turn for it, the wrapper interrupted it on its init — THE LAW (B-28b1): no request reached the model after Stop, or the held frame\'s ONE follow-up did and the stop-late fact was recorded and shown', stops);
  ok(S(stops.drop) === S([{ items: 0, kept: 1 }]), '§A ② …ONE queue_dropped that puts nothing back and counts the handed frame (the toast\'s «stays with the turn»)', stops);
  ok(gateOf(Array.isArray(stops.nextCarries)) && gateOf(stops.nextCarries.includes('MARK-B')) && verdictOf(stops.nextCarries.includes('MARK-D')), '§A ② …and it stayed in the conversation: the next message\'s request carries it too', stops);
  // r14642: a red law leg prints its deciding facts WHOLE on a line of their own (the detail of ok() is cut at 900 characters)
  const lawFacts = (l) => `    §A ③ «${l.at}» THE LAW's facts, whole (r14642): kind ${kindOf(leakedOf(l))} · the follow-up's own record ${S(l.cli)} · told ${l.late} · shown ${l.shown} · C's requests ${cReqsOf(l).length} · answered C ${l.answeredC} · the requests after the Stop ${S((l.reqsAfterStop || []).map((q) => ({ carries: q.carries, order: q.order })))} · the wrapper's stream ${S(l.streamOrder)}`;
  const notFormed = (l, name) => { if (!unformed(l).length) return false; ok(false, `${name} — NOT FORMED under ${FACT_MS} ms: ${unformed(l).join(', ')} (the scene's order, not a verdict)`, l); return true; };
  const drainedAfter = (l) => !!l.streamOrder && l.streamOrder.drainBeforeCTurn && l.streamOrder.settledBeforeDrained;
  // r14670 1: A LOST C IS THE LAW's RED, SAID AS ONE — words true of every cause, the facts printed whole
  const lostC = (l, name) => { if (l.answeredC) return false; ok(false, `${name} — C's own turn was NOT ANSWERED within ${FACT_MS} ms: the product lost C, or the runner was slow, or the window closed on the wrapper's 30 s backstop (past the wait) — red whichever (the facts below)`, l); console.log(lawFacts(l)); return true; };
  for (const l of [rl0, rlRes]) {
    const row = insideRow(l);
    ok(row.open && gateOf(row.held), row.open ? `§A ③ the REAL CLI, C stamped at «${l.at}» (inside the Stop window by its signal, +${l.tC} ms): HELD as a plain queued send, never handed — ONE record keeps B`
      : `§A ③ the REAL CLI, C stamped at «${l.at}» (+${l.tC} ms): HELD as a plain queued send — NOT FORMED: ${l.formed.windowWhy} (the scene's order, not a verdict)`, l);
    if (!notFormed(l, `§A ③ …«${l.at}»: THE LAW (B-28b1)`) && !lostC(l, `§A ③ …«${l.at}»: THE LAW (B-28b1)`)) {
      const lawOk = cReqsOf(l).length === 1 && drainedAfter(l) && gateOf(stopLaw(leakedOf(l), l.late, l.shown)) && verdictOf(l.answeredC);
      ok(lawOk, `§A ③ …«${l.at}»: THE LAW (B-28b1) — before the stop settled no request reached the model, or the held frame's ONE follow-up did and it was told; C's own turn came after the drain, read in ONE stream: the wrapper's own output and log in their order (eeece327 at δ=20: a billed follow-up answered B and C)`, l);
      if (!lawOk) console.log(lawFacts(l));
    }
  }
  // r14670 3: THE RED COPY (the drain not waiting for the stop in flight): C held at the Stop, then drained BEFORE the window closed —
  // the one-stream order reads it; C not held, or no drain line: NOT FORMED by name
  { const fr = !!rlRed.cHeld && !!rlRed.saysState && !!rlRed.streamOrder && rlRed.streamOrder.iDrain >= 0;   // formed: C held at the Stop, the CLI says state words (its idle comes after its result), the copy drained C
    if (!fr) ok(false, '§A ③ RED CONTROL (the drain not waiting for the stop in flight, in a copy) — NOT FORMED: C was not held at the Stop, the CLI said no state word (it settles at its result, where the drain follows as in the product), or the copy drained nothing (the scene\'s order)', rlRed);
    else { ok(!drainedAfter(rlRed), '§A ③ RED CONTROL (the drain not waiting for the stop in flight, in a copy): C handed to the CLI BEFORE the Stop window closed — the law row is red by the order read in ONE stream (the wrapper\'s output and log)', rlRed); console.log(lawFacts(rlRed)); } }
  if (!notFormed(rlSet, '§A ③ C stamped once the stop SETTLED') && !lostC(rlSet, '§A ③ C stamped once the stop SETTLED')) {
    const setOk = !rlSet.cHeld && !rlSet.cHanded && gateOf(rlSet.answeredC) && cReqsOf(rlSet).length === 1 && gateOf(stopLaw(leakedOf(rlSet), rlSet.late, rlSet.shown)) && rlSet.follows === 1;
    ok(setOk, `§A ③ C stamped once the stop SETTLED (+${rlSet.tC} ms, the wrapper's own settle line): a plain send — it runs as its own turn, and B's follow-up was still interrupted`, rlSet);
    if (!setOk) console.log(lawFacts(rlSet));
  }
  for (const l of [rl20, rl45]) {
    const inside = l.cHeld;
    console.log(`    §A ③ δ=${l.at} ms: C came ${inside ? 'INSIDE the window (held)' : 'AFTER the settle (a plain send)'} — the settle ${l.settledBeforeC ? 'preceded' : 'followed'} it`);
    if (!notFormed(l, `§A ③ δ=${l.at} ms`) && !lostC(l, `§A ③ δ=${l.at} ms`)) {
      const dOk = !l.cHanded && gateOf(l.answeredC) && cReqsOf(l).length === 1 && (!inside || drainedAfter(l)) && gateOf(stopLaw(leakedOf(l), l.late, l.shown)) && S(l.drops?.map((d) => d.keptIds)) === S([['m-b']]) && (verdictOf(inside) || verdictOf(l.settledBeforeC));
      ok(dOk, `§A ③ δ=${l.at} ms, judged by its signal: never handed, nothing answered B, C ran as its own turn — ${inside ? 'held until the settle' : 'a plain send after it'}`, l);
      if (!dOk) console.log(lawFacts(l));
    }
  }
  ok(gateOf(rride.rodeWith) && S(rride.drops) === S([{ items: 0, kept: 1, keptIds: ['m-b'], landed: 0, landedIds: [] }]) && rride.follows === 0 && S(rride.landedAfter) === S(['m-b']), '§A ④ (r4) the REAL CLI, Stop after B rode the tool result but before the model spoke: not proven read, so the record KEEPS it — the CLI started no follow-up (it had taken it in), so the settle says `landed` afterwards', rride);
  // ── §A, ACCEPTANCE r4: the product's own prompt hook, and the restart ──
  const [hookStopReal, copyReal, editReal] = await Promise.all([
    (async () => {
      // ⑤ the product's hook taking ~2.9 s (prompt-context answers after 2.8 s) before the follow-up's init
      const r = await realWrapper('hookstop', { hookCtxMs: 2800 });
      r.say('TOOL-8S run a slow command', 'm-a');
      await until(r.toolUse, 30000);
      await sleep(1500);
      r.say('MARK-B handed then Stop', 'm-b', { steer: true });
      await sleep(1500);
      const reqsAtStop = r.mock.reqs.length, tStop = Date.now();
      r.stop();
      await until(() => /stop settled/.test(r.log()), 15000);
      await until(() => r.results() >= 2, 15000);   // the follow-up's OWN result: B-28b1's stop-late fact rides it
      await sleep(800);
      const lg = r.log();
      // B-28b1 (TELL, DO NOT PRETEND): nothing else is sent after Stop here — every request after it is a leaked follow-up
      const leaked = r.mock.reqs.slice(reqsAtStop).map((q) => asLeak(q, followFactsOf(r.recs, tStop)));
      const fres = r.recs.filter((x) => x.type === 'result' && x.__at >= tStop).pop() || null;
      const out = { reqsAfterStop: r.mock.reqs.length - reqsAtStop, leaked, late: lateOf(r.recs), shown: shownOf(r.recs),
        // the facts the wrapper judges a leak by (stopLateOf): the follow-up result's OWN usage and its answer — printed every run
        followResult: fres ? { subtype: fres.subtype || null, usage: fres.usage || null, stopLate: fres.webui_stop_late || null } : null,
        follows: r.follows(), waited: /the window waits for its init/.test(lg), clockLines: lg.split('\n').filter((l) => /bound:|backstop:/.test(l)).length, hookAfterStop: r.hub.calls.filter((c) => c.at > tStop && /prompt-context/.test(c.url)).length };
      await r.end(); return out;
    })(),
    (async () => {
      // ⑥ a 400 KB screenshot frame held mid-tool (the server's _frame_file road), drained, run — then THE RESTART
      const r = await realWrapper('copy');
      r.say('TOOL-4S run a slow command', 'm-a');
      await until(r.toolUse, 30000);
      await sleep(800);
      r.sayBig({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'IMG-1 what is wrong in this screenshot?' }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo' + 'A'.repeat(400 * 1024) } }] }, webui_msg_id: 'm-i' });
      await until(() => r.results() >= 2, 30000);
      await sleep(500);
      await r.end();
      return { bubbles: restartReplay(r) };
    })(),
    (async () => {
      // ⑦ a held frame EDITED on the strip, drained, run — then THE RESTART
      const r = await realWrapper('edit');
      r.say('TOOL-4S run a slow command', 'm-a');
      await until(r.toolUse, 30000);
      await sleep(800);
      r.say('MARK-E please run the tests on staging', 'm-e');
      await until(() => r.recs.some((x) => x.type === 'queue_changed' && (x.items || []).some((it) => it.msgId === 'm-e')), 5000);
      const row = (r.recs.filter((x) => x.type === 'queue_changed').pop().items || []).find((it) => it.msgId === 'm-e') || {};
      r.write({ type: 'queue-op', op: 'edit', id: row.id, text: 'MARK-E please run the tests locally, NOT on staging' });
      await until(() => r.results() >= 2, 30000);
      await sleep(500);
      await r.end();
      return { bubbles: restartReplay(r) };
    })(),
  ]);
  console.log(`    §A ⑤ leaked follow-ups (B-28b1): ${hookStopReal.leaked.length} · kind ${kindOf(hookStopReal.leaked)}${kindOf(hookStopReal.leaked) === 'c' ? ` (${KIND_C})` : ''} · told ${hookStopReal.late} · shown ${hookStopReal.shown} · the follow-up's result ${S(hookStopReal.followResult)}`);
  ok(hookStopReal.follows === 1 && gateOf(hookStopReal.waited) && hookStopReal.clockLines === 0 && hookStopReal.hookAfterStop >= 1, '§A ⑤ the REAL CLI with the product\'s OWN prompt hook (~2.9 s before the follow-up\'s init): the window waited through it (no bound / backstop line), the hook ran after Stop, the follow-up\'s init was interrupted (7df30f96: its 2 s clock closed the window inside the hook and the follow-up was answered)', hookStopReal);
  ok(verdictOf(stopLaw(hookStopReal.leaked, hookStopReal.late, hookStopReal.shown)), '§A ⑤ …THE LAW (B-28b1), as ② and ③: no request reached the model after Stop, or the held frame\'s ONE follow-up did and the stop-late fact rides its result and is shown once, or it reached the server and its client hung up before the first event (MEASURED by the mock) and nothing is told', hookStopReal);
  const img = Array.isArray(copyReal.bubbles) ? copyReal.bubbles.filter((b) => /IMG-1/.test(b.text)) : [];
  ok(img.length === 1 && img[0].images === 1 && img[0].msgId === 'm-i', '§A ⑥ a 400 KB screenshot held mid-turn, after THE RESTART (the buffer merged with the CLI\'s JSONL, rebuilt): ONE bubble, WITH the image (7df30f96: one bubble, 0 images — its text-only copy hid the record)', copyReal);
  const ed = Array.isArray(editReal.bubbles) ? editReal.bubbles.filter((b) => /MARK-E/.test(b.text)) : [];
  ok(ed.length === 1 && verdictOf(/locally, NOT on staging/.test(ed[0].text)), '§A ⑦ a held frame EDITED then run, after THE RESTART: ONE bubble with the latest words (7df30f96: the never-sent original beside it)', editReal);
  }
  // ── §A ⑧ THE UNRECORDED SHAPE, RECORDED (row B-fcd6): only in its fenced row, which names its kept folder ──
  if (!RECORD_OK) skip('§A ⑧ (B-fcd6, a Stop with a held rider and a background notification)', RECORD_DIR ? 'VS_STEER_RECORD_DIR is no folder the scene may write (red above): nothing runs, nothing is written' : 'no VS_STEER_RECORD_DIR: the recording scene runs only in its fenced row, which names its kept folder');
  else {
    const rec = await recordStopRiderNotification();
    const yn = (v) => (v ? 'yes' : 'NO');
    console.log(`    §A ⑧ (claude ${rec.version}) witnesses — A named by its own init: ${yn(rec.witnesses.aNamed)} · the CLI's word of the background task: ${S(rec.witnesses.bgWord || null)} · R handed: ${yn(rec.witnesses.rHanded)} · R in no request before the Stop: ${yn(rec.witnesses.rInNoRequest)} · the Stop went out: ${yn(rec.witnesses.stopOut)} · the notification in the transcript after the Stop: ${yn(rec.witnesses.notifAfterStop)}`);
    console.log(`    §A ⑧ what it did — ${rec.verdict.shape} · each follow-up's init: ${S(rec.verdict.follows)} · the wrapper read R: ${rec.verdict.rByWrapper} (riding a tool result at the Stop: ${rec.verdict.ridingAtStop}) · ${rec.verdict.settled || 'no settle line'}`);
    for (const h of rec.harness) console.log(`    ${h}`);
    if (!rec.formed) skip('§A ⑧ (B-fcd6) the scene', `it did not form (${rec.missing.join('; ')}) — recorded as it is, in ${RECORD_DIR}`);
    else console.log('    §A ⑧ the scene formed: every witness of the form was read');
    ok(verdictOf(rec.whole), '§A ⑧ (B-fcd6) the recording is written whole into VS_STEER_RECORD_DIR: frames.jsonl, transcript.jsonl, mock-requests.json, meta.json, each read back byte for byte (an earlier recording is never written over)', rec.writeFacts);
  }
}

// ── §B THE CHAT WINDOW IN A REAL BROWSER ──
console.log('§B the chat window: a worktree server, claude sessions on the stand-in CLI, headless chrome (the runner\'s shape)');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let baseWrapperSrc = null;
try { baseWrapperSrc = execFileSync('git', ['-C', REPO, 'show', `${BASE}:data/bin/chat-wrapper.js`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { }
if (STEER_ONLY === 'A8') skip('§B', 'VS_STEER_ONLY=A8: the row runs §A ⑧ alone');
else if (!CHROME) skip('§B', 'no chrome/chromium');
else {
  const VNC_ENV = await vncEnv();
  const procs = new Set();
  const wt = scratch('cst-wt');
  const home = scratchHome('cst-home', fs);
  const cwd = scratchDir('cst-cwd');
  const capDir = scratchDir('cst-cap');
  const chromeDir = scratchDir('cst-chrome');
  // HYGIENE (r2): every process this leg started — the browser (its profile dir names it), the server and what it
  // spawned (HOME: the device daemon, the dtach masters, the wrappers), the CLIs (their cwd) — ends BEFORE the scratch
  // dirs go: scratch.mjs removes them at exit, and a browser still running then wrote its profile back (8 KB left each run)
  const cleanup = () => {
    for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
    for (const root of [chromeDir, home, wt, cwd, capDir]) { try { endRootedProcesses(root); } catch { } }
    try { execSync(`git worktree remove --force ${wt}`, { cwd: REPO, stdio: 'ignore' }); } catch { }
    try { fs.rmSync(wt, { recursive: true, force: true }); } catch { }
  };
  atExit.push(cleanup);
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
  const cap = path.join(capDir, 'cli-got.jsonl'), dlv = path.join(capDir, 'delivered.jsonl');
  const release8 = path.join(capDir, 'release-longer');   // ⑧: the LONGER turn's tool ends when the leg writes this (the stand-in's STAND_IN_RELEASE_FILE)
  // the CLI the server spawns: answers the boot probes, else the stand-in (a TOOL- turn's Bash works 6 s)
  const launcher = path.join(scratchDir('cst-bin'), 'claude');
  fs.writeFileSync(launcher, `#!/bin/sh\ncase "$1" in --version) echo "2.1.308 (Claude Code) stand-in"; exit 0;; --help) echo "Usage: claude [options]"; exit 0;; esac\nSTUB_CAPTURE=${S(cap)} STAND_IN_DELIVERED=${S(dlv)} STAND_IN_LONG_MS=6000 STAND_IN_RELEASE_FILE=${S(release8)} exec ${S(process.execPath)} ${S(STAND_IN)} "$@"\n`, { mode: 0o755 });
  try { execSync(`git worktree remove --force ${wt}`, { cwd: REPO, stdio: 'ignore' }); } catch { }
  execSync(`git worktree add --detach ${wt} HEAD`, { cwd: REPO, stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${REPO}/${f} ${wt}/${f}`);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
  // ALWAYS this tree's own version (the copied src/ may carry a stale generated one — the page then reloads itself mid-leg)
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${S(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
  execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
  const laneWrapperSrc = fs.readFileSync(path.join(wt, 'data/bin/chat-wrapper.js'), 'utf8');
  const [PORT, CDP_PORT] = await freePorts(2);
  let journal = '';
  // B-1279 (主开发 r9490, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv over the
  // vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the runner's own
  // names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
  // 主开发 r10130 (B-1279): the run's temp and runtime folders under a base MINTED here and declared ONCE (an exclusive make under this
  // leg's home): the scrub judge follows a folder to ONE declaration of its base, and «home» is declared three times in this file
  const CST_RUN = fs.mkdtempSync(path.join(home, 'r-'));
  const RUN_TMP = path.join(CST_RUN, 'tmp'), RUN_XDG = path.join(CST_RUN, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  const envNoBus = driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, home, chromeDir], tmp: RUN_TMP, xdg: RUN_XDG });   // a scratch server never reaches the desktop bus (the scrub's own seven names)
  const chromeEnv = driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, home, chromeDir], tmp: RUN_TMP, xdg: RUN_XDG, home: path.join(chromeDir, 'home') });
  let srv = null;
  const startServer = () => {
    srv = spawn(process.execPath, ['server.js'], { cwd: wt, stdio: ['ignore', 'pipe', 'pipe'], env: { ...envNoBus, ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: home, CLAUDE_CMD: launcher, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
    procs.add(srv);
    srv.stdout.on('data', (d) => { journal = (journal + d).slice(-8000); }); srv.stderr.on('data', (d) => { journal = (journal + d).slice(-8000); });
  };
  // ⑧ a server restart: SIGTERM (its sessions live on in their own processes — the product's promise), its exit awaited
  const stopServer = async () => {
    const s = srv; const exited = new Promise((r) => s.once('exit', r));
    try { s.kill('SIGTERM'); } catch { }
    const t = setTimeout(() => { try { s.kill('SIGKILL'); } catch { } }, 8000);
    await exited; clearTimeout(t); procs.delete(s);
  };
  const serverBack = () => until(async () => (await fetch(`http://127.0.0.1:${PORT}/api/home`)).ok, 60000, 200);
  const restartServer = async () => { await stopServer(); startServer(); return serverBack(); };
  startServer();
  const fontEnv = runnerFontEnv(scratchDir('cst-fonts'));
  const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,950', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...chromeEnv, ...fontEnv } });
  procs.add(chrome);
  const up = await until(async () => (await fetch(`http://127.0.0.1:${PORT}/api/home`)).ok, 60000, 250);
  ok(verdictOf(up), '§B the scratch server answered', journal.slice(-1200));
  const ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const frames = []; ctl.on('message', (d) => { if (d.length > 65536) return; try { frames.push(JSON.parse(String(d))); } catch { } });
  await new Promise((r, e) => { ctl.on('open', r); ctl.on('error', e); });
  const create = async (reqId, name) => {
    ctl.send(S({ type: 'create', backend: 'claude', mode: 'chat', cwd, reqId, name, cols: 80, rows: 24 }));
    await until(() => frames.some((m) => (m.type === 'created' || m.type === 'error') && m.reqId === reqId), 20000, 100);
    return frames.find((m) => m.type === 'created' && m.reqId === reqId) || null;
  };
  const s1 = await create('c1', 'steer new');
  // ④'s session: spawned while the tree still had the OLD wrapper (a session that predates the update) — then the new one
  // goes back in place; a wrapper process runs the code it started with for the rest of its life
  let s2 = null;
  // a wrapper process that has loaded its code has written its sidecar (both start with the .354 three: this one gains the
  // steer pair at its CLI's first state word, r2) — so the swap waits on the COUNT of sidecars carrying caps
  const sidecars = () => { const d = path.join(wt, 'data', 'session-buffers'); try { return fs.readdirSync(d).filter((f) => f.endsWith('.json')).filter((f) => { try { return Array.isArray(JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).caps?.queueVerbs); } catch { return false; } }).length; } catch { return 0; } };
  if (baseWrapperSrc) {
    await until(() => sidecars() >= 1, 15000, 100);   // s1's wrapper is up
    fs.writeFileSync(path.join(wt, 'data/bin/chat-wrapper.js'), baseWrapperSrc);
    s2 = await create('c2', 'steer old wrapper');
    // the old process has loaded its code once its sidecar exists — only then does the new file go back
    await until(() => sidecars() >= 2, 15000, 100);
    fs.writeFileSync(path.join(wt, 'data/bin/chat-wrapper.js'), laneWrapperSrc);
  }
  ok(!!s1 && (!baseWrapperSrc || !!s2), '§B two claude chat sessions: one on this wrapper, one on the 6428c67e wrapper (④)', S(frames.filter((m) => m.reqId === 'c1' || m.reqId === 'c2')).slice(0, 400));
  let target = null;
  for (let i = 0; i < 80 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
  const cdpWs = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => cdpWs.on('open', r));
  let seq = 0; const pend = new Map(); const pageErrors = [];
  cdpWs.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '?'); });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); cdpWs.send(S({ id, method, params })); });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(S(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  const realClick = realClicker({ evalJs: ev, cdp });
  const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); if (r.result?.data) fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')); };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const THROTTLE = Number(process.env.VS_CPU_THROTTLE) || 4;
  await cdp('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  console.log(`  (the page's CPU throttled ×${THROTTLE} — VS_CPU_THROTTLE; Chrome under the runner's DejaVu fontconfig)`);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}` });
  await until(() => ev('!!(window.app && window.app.ready)'), 45000, 250);
  await ev('window.app.ready.then(() => true)');
  const open = async (created, key, name) => created && ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const winId = window.app.attachSession(${S(created.sessionId)}, ${S(name)}, ${S(cwd)}, { mode: 'chat', backend: 'claude' }).id;
    let v = null;
    for (let i = 0; i < 150; i++) { v = window.app.sessions.get(winId); if (v && v._chatInput && !v._readOnly) break; await sleep(200); }
    if (v) { window[${S('__' + key)}] = v; v._container.dataset.steerLeg = ${S(key)}; }
    return { ok: !!(v && v._chatInput), ro: v ? !!v._readOnly : null };
  })()`);
  const capFrames = () => (fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
  const cliGot = (t) => capFrames().some((f) => f.type === 'user' && S(f).includes(t));
  const delivered = () => (fs.existsSync(dlv) ? fs.readFileSync(dlv, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }) : []);
  /** the wrapper's history FILE of the session whose lines name `t` — read at a made restart's instant (B-5a4d: what a hub
   *  restarting then reads; the page alone cannot tell the cure from the base — the old hub's exit and the boot outlast the timer) */
  const wrapperFile = (t) => { const d = path.join(wt, 'data', 'session-buffers'); let names = []; try { names = fs.readdirSync(d).filter((f) => f.endsWith('.buf')); } catch { }
    for (const f of names) { let text = ''; try { text = fs.readFileSync(path.join(d, f), 'utf8'); } catch { } if (text.includes(t)) return text.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); }
    return []; };
  /** ⑧'s evidence on a red: the wrapper's queue records of a message, from every session buffer of the scratch server */
  const queueRecs = (t) => { const d = path.join(wt, 'data', 'session-buffers'), out = []; let names = []; try { names = fs.readdirSync(d).filter((f) => f.endsWith('.buf')); } catch { }
    for (const f of names) { let lines = []; try { lines = fs.readFileSync(path.join(d, f), 'utf8').split('\n'); } catch { }
      for (const l of lines) { if (!l.includes(t)) continue; let x = null; try { x = JSON.parse(l); } catch { continue; } if (/^(queued_input|queue_changed|queue_dropped|queue_settle|input_handover|user)$/.test(x.type)) out.push({ buf: f, type: x.type, state: x.state || null, msgId: x.msgId || x.msg_id || x.webui_msg_id || null, ...(x.webui_copy ? { webui_copy: true, handNo: x.handNo } : {}), items: Array.isArray(x.items) ? x.items.length : undefined }); } }
    return out; };
  const focus = (key) => ev(`(() => { const t = window.__${key}._chatInput._textarea; t.focus(); return document.activeElement === t; })()`);
  const key = async (k, modifiers = 0) => {
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers, ...(modifiers ? {} : { text: '\r' }) });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers });
  };
  const typeSend = async (k, text, { alt = false } = {}) => { await focus(k); await cdp('Input.insertText', { text }); await key('Enter', alt ? 1 : 0); };
  const streaming = (k) => ev(`!!document.querySelector('[data-steer-leg="${k}"] .chat-interrupt-btn')`);
  // a tool_use becomes a `role: 'tool'` card (id `<session>:t:<tool_use_id>`) — how many this window drew
  const toolCards = (k) => ev(`(window.__${k}._messages || []).filter((m) => m.role === 'tool').length`);
  const toolCardUp = async (k) => (await toolCards(k)) >= 1;
  const bubble = (k, text) => ev(`(() => { const m = (window.__${k}._messages || []).filter((x) => x.role === 'user' && JSON.stringify(x.content).includes(${S(text)})).pop(); const el = m && document.querySelector('[data-steer-leg="${k}"] [data-msg-id="' + m.id + '"]'); const chip = el && el.querySelector('[data-queue-state]'); return { state: m ? m.queueState || null : null, chip: chip ? chip.dataset.queueState : null, label: chip ? chip.textContent : null }; })()`);
  const STRIP = (k) => `(() => { const s = document.querySelector('[data-steer-leg="${k}"] .chat-queue-strip'); return { visible: !!(s && !s.classList.contains('hidden') && s.getBoundingClientRect().height > 0), text: s ? s.textContent : '', edits: s ? s.querySelectorAll('[data-queue-op="edit"]').length : 0, removes: s ? s.querySelectorAll('[data-queue-op="remove"]').length : 0, steers: s ? s.querySelectorAll('[data-queue-op="steer"]').length : 0 }; })()`;
  const HINT = (k) => `(() => { const root = document.querySelector('[data-steer-leg="${k}"]'); const h = root && root.querySelector('.chat-send-hint'); const hb = root && root.querySelector('.chat-hold-btn'); const sb = root && root.querySelector('.chat-steer-btn'); const vis = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; return { hint: h && vis(h) ? h.textContent : '', hold: vis(hb), bolt: vis(sb) }; })()`;
  /** ON A PHONE the hold is the last row behind the «+», in words (2026-12-31: a lone clock beside the box said nothing to whoever saw it first): its rows, and a press on it */
  const plusOpen = async (k) => (await realClick(`[data-steer-leg="${k}"] .chat-plus-btn`)) && (await until(() => ev(`!!document.querySelector('.chat-plus-sheet .context-menu-item:last-child')`), 3000, 50));
  const plusRows = async (k) => { if (!(await plusOpen(k))) return null; const rows = await ev(`[...document.querySelectorAll('.chat-plus-sheet .context-menu-item')].map((e) => e.textContent.trim())`); await ev(`(document.querySelectorAll('.chat-plus-sheet').forEach((e) => e.remove()), true)`); return rows; };
  const holdOnPhone = async (k) => (await plusOpen(k)) && realClick('.chat-plus-sheet .context-menu-item:last-child'), HOLD_ROW = 'Send when this turn is over';
  const waitTurnEnd = (k, ms = 20000) => until(async () => !(await streaming(k)), ms, 150);
  /** Every user bubble holding `text` in window `k`: how many, and each one's chip (⑧ — the same message is drawn once). */
  const bubbles = (k, text) => ev(`(window.__${k}._messages || []).filter((x) => x.role === 'user' && JSON.stringify(x.content).includes(${S(text)})).map((m) => { const el = document.querySelector('[data-steer-leg="${k}"] [data-msg-id="' + m.id + '"]'); const chip = el && el.querySelector('[data-queue-state]'); return { state: m.queueState || null, chip: chip ? chip.dataset.queueState : null }; })`);
  /** The window of `created` in this page — the one the restored layout drew, else a fresh attach — once its history is in. */
  const reopen = (created, key, name) => ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let v = null;
    for (let i = 0; i < 40 && !v; i++) { v = [...window.app.sessions.values()].find((x) => x && x._chatInput && !x._disposed && x.sessionId === ${S(created.sessionId)}) || null; if (!v) await sleep(250); }
    if (!v) { const winId = window.app.attachSession(${S(created.sessionId)}, ${S(name)}, ${S(cwd)}, { mode: 'chat', backend: 'claude' }).id; for (let i = 0; i < 150; i++) { v = window.app.sessions.get(winId); if (v && v._chatInput && !v._readOnly) break; await sleep(200); } }
    for (let i = 0; i < 150 && v && !(v._messages || []).length; i++) await sleep(200);
    if (v) { window[${S('__' + key)}] = v; v._container.dataset.steerLeg = ${S(key)}; }
    return { ok: !!(v && v._chatInput), ro: v ? !!v._readOnly : null, n: v ? (v._messages || []).length : 0 };
  })()`);
  /** ⑦ A SECOND TAB on the same conversation (its own CDP socket). Its layout never travels — a second tab saving its
   *  layout closes the first one's window (the acceptance probe's isolation, kept): only the conversation is shared. */
  const openTab = async (created, name) => {
    const t = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const sock = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((r) => sock.on('open', r));
    let sq = 0; const pd = new Map();
    sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pd.has(m.id)) { pd.get(m.id)(m); pd.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push('tab 2: ' + (m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '?')); });
    const c2 = (method, params = {}) => new Promise((res) => { const id = ++sq; pd.set(id, res); sock.send(S({ id, method, params })); });
    const e2 = async (expr) => { const r = await c2('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(S(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
    await c2('Runtime.enable'); await c2('Page.enable');
    await c2('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    await c2('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await c2('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}-tab2` });
    await until(() => e2('!!(window.app && window.app.ready)'), 45000, 250);
    await e2('window.app.ready.then(() => true)');
    await e2('(() => { const lm = window.app.layoutManager; lm._handleRemoteSync = () => {}; lm.scheduleAutoSave = () => {}; return true; })()');
    const o = await e2(`(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      let v = [...window.app.sessions.values()].find((x) => x && x._chatInput && !x._disposed && x.sessionId === ${S(created.sessionId)}) || null;
      if (!v) { const winId = window.app.attachSession(${S(created.sessionId)}, ${S(name)}, ${S(cwd)}, { mode: 'chat', backend: 'claude' }).id; for (let i = 0; i < 150; i++) { v = window.app.sessions.get(winId); if (v && v._chatInput && !v._readOnly) break; await sleep(200); } }
      window.__vt = v; return { ok: !!(v && v._chatInput && !v._readOnly) };
    })()`);
    const altEnter = async (text) => {
      await c2('Page.bringToFront');
      await e2('(() => { const t = window.__vt._chatInput._textarea; t.focus(); return document.activeElement === t; })()');
      await c2('Input.insertText', { text });
      for (const type of ['keyDown', 'keyUp']) await c2('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers: 1 });
    };
    // THE LAG: this composer believes no turn runs — a pinned getter (every event that would flip it is kept aside)
    const lag = (on) => e2(on
      ? '(() => { const ci = window.__vt._chatInput; ci.__real = ci._isStreaming; Object.defineProperty(ci, "_isStreaming", { get() { return false; }, set(v) { ci.__real = v; }, configurable: true }); return ci._isStreaming; })()'
      : '(() => { const ci = window.__vt._chatInput; const r = ci.__real; delete ci._isStreaming; ci._isStreaming = r; delete ci.__real; return ci._isStreaming; })()');
    const sent = () => e2('(window.__vtSent || [])');
    await e2('(() => { const ws = window.__vt._chatInput._ws; const orig = ws.send.bind(ws); window.__vtSent = []; ws.send = (m) => { try { if (m && m.type === "chat-input") window.__vtSent.push({ steer: m.steer === true, text: String(m.text || "").slice(0, 60) }); } catch { } return orig(m); }; return true; })()');
    return { o, altEnter, lag, sent, ev: e2, close: async () => { try { sock.close(); } catch { } try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${t.id}`); } catch { } await cdp('Page.bringToFront'); } };
  };
  /** What the CLI got, where the stand-in took it, and the wrapper's own log — printed beside a red assert. */
  const dump = () => {
    let wlog = ''; try { wlog = fs.readFileSync(path.join(wt, 'data', 'session-buffers', 'chat-wrapper.log'), 'utf8').split('\n').slice(-25).join('\n'); } catch { }
    return { cli: capFrames().map((f) => f.type === 'user' ? 'user:' + S(f.message?.content).slice(0, 60) + (f.webui_steer ? ' [steer]' : '') : f.type + (f.request ? ':' + S(f.request).slice(0, 200) : '')), delivered: delivered(), wlog };
  };

  const o1 = await open(s1, 'v1', 'steer new');
  ok(gateOf(o1) && gateOf(o1.ok) && !o1.ro, '§B the new-wrapper chat window opened live with a composer', o1);
  if (o1 && o1.ok) {
    // ① ENTER mid-turn — hands it to the running turn
    await typeSend('v1', 'TOOL-1 run a slow command');
    await until(() => streaming('v1'), 10000, 100);
    await until(() => toolCardUp('v1'), 10000, 100);
    const hint1 = await ev(HINT('v1'));
    await shot('1-hint-desktop');
    await typeSend('v1', 'ENTER-B sent with Enter while the tool runs');
    const gotFast = await until(() => cliGot('ENTER-B sent with Enter'), 3000, 50);
    const toolDoneAtGot = delivered().some((d) => d.how === 'tool_result');
    const handedChip = await until(async () => (await bubble('v1', 'ENTER-B')).chip === 'handed', 4000, 80) ? await bubble('v1', 'ENTER-B') : await bubble('v1', 'ENTER-B');
    await shot('2-handed-row');
    const strip1 = await ev(STRIP('v1'));
    await waitTurnEnd('v1');
    await sleep(500);
    const landedChip = await bubble('v1', 'ENTER-B');
    await shot('3-injected-row');
    if (!ok(gateOf(/Enter sends now/.test(hint1.hint)) && gateOf(/Alt\+Enter queues until the turn ends/.test(hint1.hint)) && !hint1.hold && !hint1.bolt, '§B ① the hint under the box while the turn runs: «Enter sends now · Alt+Enter queues until the turn ends» (desktop: no buttons)', hint1)) console.log(dump());
    ok(gateOf(gotFast) && !toolDoneAtGot && !strip1.visible, '① mid-turn ENTER ⇒ the CLI got it AT ONCE (before the tool result), never a strip row', { gotFast, toolDoneAtGot, strip1 });
    ok(handedChip.chip === 'handed' && verdictOf(/Handed to the turn/.test(handedChip.label || '')), '① …the bubble reads «Handed to the turn» while the tool runs', handedChip);
    ok(gateOf(delivered().some((d) => d.how === 'tool_result' && d.text === 'ENTER-B sent with Enter while the tool runs')) && landedChip.chip === 'steered' && verdictOf(/Steered/.test(landedChip.label || '')), '① …it LANDED at the tool result (the stand-in took it into the turn) and the bubble now reads «Steered» where it sits — never a turn of its own', { landedChip, delivered: delivered() });

    // ③ CONTROL: Alt+Enter still holds — then ② the ⚡ on that held row
    await typeSend('v1', 'TOOL-2 run another slow command');
    await until(() => streaming('v1'), 10000, 100);
    await until(async () => (await toolCards('v1')) >= 2, 10000, 100);
    await typeSend('v1', 'ALT-C held with Alt+Enter', { alt: true });
    await until(async () => (await ev(STRIP('v1'))).visible, 6000, 100);
    const strip3 = await ev(STRIP('v1'));
    const heldChip = await bubble('v1', 'ALT-C');
    await shot('4-held-row-bolt');
    ok(gateOf(strip3.visible) && gateOf(/ALT-C held with Alt\+Enter/.test(strip3.text)) && strip3.edits === 1 && strip3.removes === 1 && strip3.steers === 1 && heldChip.chip === 'queued' && !cliGot('ALT-C held'), '③ CONTROL: Alt+Enter HOLDS it — the strip row with ✎ ✕ ⚡, the bubble «Queued», the CLI never got it', { strip3, heldChip });
    const clicked = await realClick('[data-steer-leg="v1"] .chat-queue-strip [data-queue-op="steer"]');
    const gotC = await until(() => cliGot('ALT-C held'), 4000, 50);
    await until(async () => !(await ev(STRIP('v1'))).visible, 4000, 100);
    const strip2 = await ev(STRIP('v1'));
    await waitTurnEnd('v1');
    await sleep(500);
    const cChip = await bubble('v1', 'ALT-C');
    ok(gateOf(clicked) && gateOf(gotC) && !strip2.visible, '② a trusted click on the ⚡ of the held row ⇒ the CLI got it at once and the row left the strip', { clicked, miss: realClick.lastMiss, gotC, strip2 });
    ok(gateOf(delivered().some((d) => d.how === 'tool_result' && d.text === 'ALT-C held with Alt+Enter')) && cChip.chip === 'steered', '② …it landed at the tool result, «Steered»', { cChip });

    // ⑤ Stop with a handed message
    await typeSend('v1', 'TOOL-3 a third slow command');
    await until(() => streaming('v1'), 10000, 100);
    await until(async () => (await toolCards('v1')) >= 3, 10000, 100);
    await typeSend('v1', 'STOP-D handed, then Stop');
    await until(() => cliGot('STOP-D handed'), 3000, 50);
    const stopped = await realClick('[data-steer-leg="v1"] .chat-interrupt-btn');
    await until(async () => (await ev(`[...document.querySelectorAll('#global-toasts .global-toast')].some((t) => /unread when stopped/.test(t.textContent))`)), 6000, 100);
    await waitTurnEnd('v1');
    await sleep(1500);   // the stand-in's follow-up turn answers 300 ms in — anything that would answer D has by now
    const toasts = await ev(`[...document.querySelectorAll('#global-toasts .global-toast')].map((t) => t.textContent)`);
    const dChip = await bubble('v1', 'STOP-D');
    const box = await ev('window.__v1._chatInput._textarea.value');
    const answeredD = await ev(`(window.__v1._messages || []).some((m) => m.role === 'assistant' && /reply: STOP-D/.test(JSON.stringify(m.content || [])))`);
    await shot('5-stop-kept');
    ok(gateOf(stopped) && toasts.filter((t) => /1 message\(s\) unread when stopped — they go with your next message/.test(t)).length === 1, '⑤ Stop with a handed message ⇒ ONE toast «1 message(s) unread when stopped — they go with your next message»', { stopped, toasts });
    ok(dChip.chip === 'kept' && gateOf(/^Unread when stopped — goes with your next message$/.test(dChip.label || '')) && !answeredD && box === '', '⑤ …the bubble reads «Unread when stopped — goes with your next message» (lane midturn-order), NOTHING answered it after Stop, and the box stays empty (it is the turn\'s, never put back)', { dChip, answeredD, box });

    // ⑦ (r2) A SECOND TAB whose streaming flag LAGS: its Alt+Enter mid-tool is still the person's HOLD
    const tab2 = await openTab(s1, 'steer new');
    ok(gateOf(tab2.o) && verdictOf(tab2.o.ok), '§B ⑦ a second tab opened the same conversation live', tab2.o);
    await typeSend('v1', 'TOOL-5 a turn two tabs watch');
    await until(() => streaming('v1'), 10000, 100);
    await until(async () => (await toolCards('v1')) >= 4, 10000, 100);
    await until(() => tab2.ev('!!window.__vt._chatInput._isStreaming'), 5000, 100);
    const lagged = await tab2.lag(true);
    await tab2.altEnter('LAG-G held from the lagging tab');
    const reachedMidTurn = await until(() => cliGot('LAG-G held'), 1500, 50);
    await cdp('Page.bringToFront');
    await until(async () => (await ev(STRIP('v1'))).visible, 4000, 100);
    const strip7 = await ev(STRIP('v1'));
    const gChip = await until(async () => (await bubble('v1', 'LAG-G')).chip === 'queued', 3000, 80) ? await bubble('v1', 'LAG-G') : await bubble('v1', 'LAG-G');
    const sent7 = await tab2.sent();
    await tab2.lag(false);
    await waitTurnEnd('v1');
    await until(() => delivered().some((d) => d.how === 'turn' && d.text === 'LAG-G held from the lagging tab'), 8000, 100);
    const gOwn = delivered().some((d) => d.how === 'turn' && d.text === 'LAG-G held from the lagging tab');
    await tab2.close();
    ok(lagged === false && S(sent7) === S([{ steer: false, text: 'LAG-G held from the lagging tab' }]) && !reachedMidTurn, '⑦ the lagging tab\'s Alt+Enter went out UNSTAMPED and the CLI never got it mid-turn (eeece327: stamped — the hold became a hand-over)', { lagged, sent7, reachedMidTurn });
    ok(gateOf(strip7.visible) && gateOf(/LAG-G held from the lagging tab/.test(strip7.text)) && gChip.chip === 'queued' && verdictOf(gOwn), '⑦ …a strip row and «Queued» on the bubble, and it ran as its own turn after this one', { strip7, gChip, gOwn });
    await waitTurnEnd('v1');

    // ⑥ ≤ 768 px: the hold button beside Send (Send itself hands the message over). ⑤'s toast sits over the composer's
    // controls on a phone for its 6 s — a person taps after it is gone, so the leg starts after it too
    await until(async () => !(await ev(`document.querySelectorAll('#global-toasts .global-toast').length`)), 12000, 200);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(800);
    // the phone face sends with its Send button (a touch keyboard's Enter is a newline there)
    const phoneIdle = { ...(await ev(HINT('v1'))), rows: await plusRows('v1') };
    // ⑧ needs this turn alive across a server restart: its tool (LONGER-) ends only when the leg RELEASES it, after the page is back
    // (the stand-in's STAND_IN_RELEASE_FILE) — never a clock: a fixed 18 s tool could end while a loaded runner restarted
    await focus('v1'); await cdp('Input.insertText', { text: 'TOOL-4 LONGER- a phone turn' });
    await realClick('[data-steer-leg="v1"] .chat-send-btn');
    await until(() => streaming('v1'), 10000, 100);
    await sleep(400);
    const phone = { ...(await ev(HINT('v1'))), rows: await plusRows('v1') };
    await focus('v1'); await cdp('Input.insertText', { text: 'PHONE-E held with the button' });
    const held6 = await holdOnPhone('v1');
    await until(async () => (await ev(STRIP('v1'))).visible, 6000, 100);
    const strip6 = await ev(STRIP('v1'));
    await shot('6-phone-hold-button');
    ok(gateOf(phone.rows) && phone.rows.at(-1) === HOLD_ROW && !phone.hold && !phone.bolt && phone.hint === '', '⑥ ≤ 768 px mid-turn: to send as the turn is over is the last row behind the «+», no clock beside Send (no bolt — Send itself hands it over), the hint line is hidden', phone);
    ok(gateOf(phoneIdle.rows) && phoneIdle.rows.at(-1) === HOLD_ROW && !phoneIdle.bolt, '⑥ …and at IDLE too: the hold door is the capability\'s, never the streaming flag\'s (r2 — a lagging client still has it; at idle it is a plain send)', phoneIdle);
    ok(gateOf(held6) && gateOf(strip6.visible) && gateOf(/PHONE-E held with the button/.test(strip6.text)) && !cliGot('PHONE-E held'), '⑥ …a tap on it HOLDS the message (a strip row; the CLI never got it)', { held6, miss: realClick.lastMiss, strip6 });
    await cdp('Emulation.clearDeviceMetricsOverride');

    // ⑧ (r2) THE SERVER RESTARTS while PHONE-E is still held, and the page reloads: every message the person sent mid-turn
    // is a record of the conversation — its bubble comes back ONCE, with its last chip
    const isE = (d) => d.text === 'PHONE-E held with the button';
    const t8 = Date.now(), dBefore = delivered().filter(isE);
    const restarted = await restartServer();
    const tBack = Date.now(), dBack = delivered().filter(isE);
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}-restarted` });
    await until(() => ev('!!(window.app && window.app.ready)'), 45000, 250);
    await ev('window.app.ready.then(() => true)');
    const o1r = await reopen(s1, 'v1', 'steer new');
    await until(async () => (await bubbles('v1', 'PHONE-E')).some((b) => b.chip === 'queued'), 8000, 150);
    const tReopen = Date.now(), dReopen = delivered().filter(isE);
    // the evidence a red prints: PHONE-E as the stand-in read it, by its time against the restart, and the wrapper's queue records
    const ev8 = () => ({ restartMs: tBack - t8, reopenMs: tReopen - t8, delivered: { beforeRestart: dBefore, serverBack: dBack, reopened: dReopen, now: delivered().filter(isE) }, queue: queueRecs('PHONE-E') });
    // THE PREMISE, asserted (never assumed from a clock): the LONGER turn still runs now — the page says it streams, the leg has not
    // released it, the stand-in has not read PHONE-E. A broken premise is THIS line, never a misread of the bubble lines below
    const premise8 = { streaming: await streaming('v1'), released: fs.existsSync(release8), phoneEread: delivered().some(isE) };
    ok(gateOf(premise8.streaming) && !premise8.released && !premise8.phoneEread, '§B ⑧ PREMISE: the LONGER turn still runs with the page back — held by the leg\'s release, not a clock (a broken premise is said here)', { premise8, ...ev8() });
    const after8 = {};
    for (const t of ['ENTER-B', 'ALT-C', 'STOP-D', 'LAG-G', 'PHONE-E']) after8[t] = await bubbles('v1', t);
    const strip8 = await ev(STRIP('v1'));
    await shot('8-after-restart');
    ok(gateOf(restarted) && gateOf(o1r) && verdictOf(o1r.ok), '§B ⑧ the server restarted mid-turn and the reloaded page reopened the conversation live', { restarted, o1r, journal: journal.slice(-600) });
    ok(S(after8['ENTER-B'].map((b) => b.chip)) === S(['steered']) && S(after8['ALT-C'].map((b) => b.chip)) === S(['steered']) && S(after8['STOP-D'].map((b) => b.chip)) === S(['read']) && S(after8['LAG-G'].map((b) => b.chip)) === S([null]), '⑧ after the restart each handed message is back ONCE with its last chip — «Steered», «Steered», and ⑤\'s stopped message «read» (⑦\'s answered turn carried it: B-fcd6, r5807\'s third law — «Unread when stopped» until then, ⑤) — and the one that was held and ran, once with none (eeece327: gone)', after8);
    ok(S(after8['PHONE-E'].map((b) => b.chip)) === S(['queued']) && gateOf(strip8.visible) && verdictOf(/PHONE-E held with the button/.test(strip8.text)), '⑧ …the message STILL HELD across it: its bubble «Queued» and its strip row (the base lost a held bubble the same way)', { phoneE: after8['PHONE-E'], strip8, ...ev8() });
    fs.writeFileSync(release8, 'released after the reopen\n');   // the LONGER turn's tool may end now
    await waitTurnEnd('v1', 40000);
    await until(() => delivered().some((d) => d.how === 'turn' && d.text === 'PHONE-E held with the button'), 8000, 100);
    await sleep(600);
    const eAfter = await bubbles('v1', 'PHONE-E');
    ok(S(eAfter.map((b) => b.chip)) === S([null]) && verdictOf(delivered().some((d) => d.how === 'turn' && d.text === 'PHONE-E held with the button')), '⑧ …and when the turn ended it ran — still one bubble', { eAfter, ...ev8() });
    // ⑧c (B-5a4d — the coordinator's law 2026-11-20, THE MADE RESTART): a hub that restarts 50 ms after a hold is SAID (its strip row
    // shows) reads the wrapper's file once — the held copy and its queue record must already be in it. The page then draws the held
    // message «Queued» with its strip row, and once the turn ends it ran: ONE bubble, no chip, the page idle. Placed by the leg's own
    // stall (the LONGER turn held by its release), never by load; the page is left as it was found (idle, no phone metrics)
    await waitTurnEnd('v1', 20000);
    fs.rmSync(release8, { force: true });   // the next LONGER turn waits for the leg again
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(800);
    await focus('v1'); await cdp('Input.insertText', { text: 'TOOL-4 LONGER- a turn the hub restarts inside' });
    await realClick('[data-steer-leg="v1"] .chat-send-btn');
    await until(() => streaming('v1'), 10000, 100);
    await sleep(400);
    await focus('v1'); await cdp('Input.insertText', { text: 'PHONE-H held, then the hub restarts at +50 ms' });
    const heldH = await holdOnPhone('v1');
    const saidH = await until(async () => (await ev(STRIP('v1'))).visible, 6000, 10);   // the hold SAID: the wrapper's queue record reached the page
    await sleep(50);   // (the hold's word was heard before this, and it is in the file before it is said: nothing here waits for the 50 ms)
    const fileH = wrapperFile('PHONE-H held, then the hub restarts'), atStopH = { copy: fileH.some((x) => x.type === 'user' && x.webui_copy && S(x.message).includes('PHONE-H held')), queueRecord: fileH.some((x) => x.type === 'queue_changed' && S(x.items || []).includes('PHONE-H held')) };
    await stopServer();
    await cdp('Emulation.clearDeviceMetricsOverride');
    startServer();
    const backH = await serverBack();
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}-made-restart` });
    await until(() => ev('!!(window.app && window.app.ready)'), 45000, 250);
    await ev('window.app.ready.then(() => true)');
    const oH = await reopen(s1, 'v1', 'steer new');
    await until(async () => (await bubbles('v1', 'PHONE-H')).some((b) => b.chip === 'queued'), 8000, 150);
    const isH = (d) => d.text === 'PHONE-H held, then the hub restarts at +50 ms';
    const hHeld = await bubbles('v1', 'PHONE-H'), stripH = await ev(STRIP('v1'));
    const evH = () => ({ delivered: delivered().filter(isH), queue: queueRecs('PHONE-H') });
    ok(gateOf(heldH) && gateOf(saidH) && gateOf(backH) && gateOf(oH) && gateOf(oH.ok) && !delivered().some(isH), '§B ⑧c PREMISE: PHONE-H was HELD and its hold said (the strip row), the hub stopped 50 ms later and came back, the page reopened — the LONGER turn still runs (PHONE-H unread)', { heldH, saidH, backH, oH, ...evH() });
    ok(gateOf(atStopH.copy) && verdictOf(atStopH.queueRecord), '§B ⑧c THE CURE\'S FACT at the made instant (+50 ms, the moment the hub was stopped): the wrapper\'s file ALREADY holds the held copy and its queue record (the base\'s 2 s timer had written neither — B-5a4d\'s placement)', atStopH);
    ok(S(hHeld.map((b) => b.chip)) === S(['queued']) && gateOf(stripH.visible) && verdictOf(/PHONE-H held, then the hub restarts/.test(stripH.text)), '§B ⑧c THE MADE RESTART (+50 ms after the hold was said): the held message is back ONCE, «Queued», with its strip row — drawn from the wrapper\'s file (B-5a4d: none of it was there before the cure)', { hHeld, stripH, ...evH() });
    fs.writeFileSync(release8, 'released after the made restart\n');
    await waitTurnEnd('v1', 40000);
    await until(() => delivered().some((d) => d.how === 'turn' && isH(d)), 8000, 100);
    // a wait for WHAT HAPPENED (lesson c): the page says the held message ran — its bubble's chip gone — then the reads; red at the bound
    await until(async () => (await bubbles('v1', 'PHONE-H')).some((b) => b.chip === null), 8000, 100);
    const hAfter = await bubbles('v1', 'PHONE-H'), idleH = !(await streaming('v1'));
    ok(S(hAfter.map((b) => b.chip)) === S([null]) && gateOf(delivered().some((d) => d.how === 'turn' && isH(d))) && verdictOf(idleH), '§B ⑧c …and when the turn ended it ran: ONE bubble, no chip, and the page IDLE (never left «streaming»)', { hAfter, idleH, ...evH() });
    // ⑧d (the coordinator's law 08:14Z — A TURN THAT ENDED): a hub restarted as a turn's END is said comes back IDLE: the
    // turn has its end and nothing is drawn twice (the wrapper's file held the result before it was said)
    // THE INSTANT (主开发 r19183): as this turn's words are in the file, which a slow machine's CLI says later than 50 ms behind what the leg saw (its prompt taken, the page
    // idle at the result): asked every 10 ms for one second at most, half of the timer that wrote them before B-5a4d, and how long it took is said. That each is in the file AS IT IS SAID: §0 ㉑, with no clock
    const WORDS_MS = 1000;
    const madeRestart = async (tag, atInstant) => {
      const t0 = Date.now(); let seen = {}; await until(() => { seen = atInstant(); return Object.values(seen).every(Boolean); }, WORDS_MS, 10);
      const atStop = { ...seen, afterMs: Date.now() - t0 };   // the wrapper's file as it stands the moment the hub is stopped
      console.log(`  (made restart «${tag}»: ${S(atStop)})`);
      await stopServer();
      startServer();
      const back = await serverBack();
      await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}-${tag}` });
      await until(() => ev('!!(window.app && window.app.ready)'), 45000, 250);
      await ev('window.app.ready.then(() => true)');
      const o = await reopen(s1, 'v1', 'steer new');
      return { back, ok: !!(o && o.ok), atStop };
    };
    const replies = (t) => ev(`(window.__v1._messages || []).filter((x) => x.role === 'assistant' && JSON.stringify(x.content).includes(${S(t)})).length`);
    await focus('v1'); await cdp('Input.insertText', { text: 'ENDS-I a turn that ends just before the hub restarts' });
    await realClick('[data-steer-leg="v1"] .chat-send-btn');
    const endedI = await until(() => delivered().some((d) => d.how === 'turn' && /ENDS-I/.test(d.text)), 10000, 50) && await waitTurnEnd('v1', 15000);   // the turn's end SAID: the page went idle
    const rI = await madeRestart('turn-end', () => { const f = wrapperFile('ENDS-I'); const i = f.findIndex((x) => x.type === 'assistant' && S(x.message || {}).includes('ENDS-I'));
      return { reply: i >= 0, endAfter: i >= 0 && f.slice(i + 1).some((x) => x.type === 'result'), idleAfter: i >= 0 && f.slice(i + 1).some((x) => x.type === 'system' && x.subtype === 'session_state_changed' && x.state === 'idle') }; });
    // a wait for WHAT HAPPENED (the release's lesson c): the reopened page has drawn the turn's answer — its rebuild is done, and the
    // idle read below is of that same rebuild (a turn with no end would show its Stop beside the answer); red by name at the bound
    const drawnI = await until(async () => (await replies('ENDS-I')) >= 1, 15000, 100);
    const iBubbles = await bubbles('v1', 'ENDS-I'), iReplies = await replies('ENDS-I'), idleI = !(await streaming('v1'));
    ok(verdictOf(drawnI), '§B ⑧d the reopened page DREW the ended turn\'s answer (its rebuild is done) before the idle read below', { iReplies });
    ok(!!rI.atStop && gateOf(rI.atStop.reply) && gateOf(rI.atStop.endAfter) && verdictOf(rI.atStop.idleAfter), '§B ⑧d THE CURE\'S FACT at the made instant: the wrapper\'s file already holds the turn\'s answer, its result and its «idle» after it (the base\'s timer had not written them)', rI.atStop);
    // the prompt was sent at IDLE: the wrapper records it nowhere (the hub's record is in its memory, the stand-in writes no
    // transcript — a real CLI's transcript holds it), so after the restart it is drawn at most once: never twice
    ok(gateOf(endedI) && gateOf(rI.back) && gateOf(rI.ok) && gateOf(idleI) && iBubbles.length <= 1 && iReplies === 1, '§B ⑧d A TURN THAT ENDED: a hub restarted as its end was said comes back IDLE — the turn has its end, its answer ONCE, nothing drawn twice (B-5a4d: the page stayed «still working»)', { endedI, rI, idleI, iBubbles, iReplies });
    // ⑧e (the coordinator's question — A TURN'S START in the same window): a hub restarted as a turn's START was said (the
    // page showed it running) comes back showing it RUNNING while the CLI works — a text-free tool wait sends nothing that says it
    // runs until its end, so the file must hold the start — then idle once it ends
    fs.rmSync(release8, { force: true });
    const turnWords = () => wrapperFile('PHONE-H held, then the hub restarts').filter((x) => x.type === 'system' && (x.subtype === 'init' || x.subtype === 'session_state_changed')).map((x) => x.state || 'init'), before = turnWords().length;   // (the turns before this one are over, and all of theirs is in the file)
    await focus('v1'); await cdp('Input.insertText', { text: 'TOOL-4 LONGER- a turn the hub restarts at its start' });
    await realClick('[data-steer-leg="v1"] .chat-send-btn');
    // the turn's start SAID: the stand-in CLI took it as a turn (the page's Stop button is drawn optimistically at send)
    const startedJ = await until(() => delivered().some((d) => d.how === 'turn' && /a turn the hub restarts at its start/.test(d.text)), 10000, 10);
    const rJ = await madeRestart('turn-start', () => { const mine = turnWords().slice(before); return { running: mine.filter((w) => w !== 'init').pop() === 'running', init: mine.includes('init') }; });
    const runningJ = await until(() => streaming('v1'), 5000, 100);
    fs.writeFileSync(release8, 'released after the start restart\n');
    const endJ = await waitTurnEnd('v1', 40000);
    ok(gateOf(rJ.atStop.running) && verdictOf(rJ.atStop.init), '§B ⑧e THE CURE\'S FACT at the made instant: the wrapper\'s file already holds THIS turn\'s init, and its last state word is «running»', rJ.atStop);
    ok(gateOf(startedJ) && gateOf(rJ.back) && gateOf(rJ.ok) && gateOf(runningJ) && verdictOf(endJ), '§B ⑧e A TURN\'S START: a hub restarted as it was said comes back showing the turn RUNNING while the CLI works (its tool still held), and idle once it ends', { startedJ, rJ, runningJ, endJ });
    // ⑨ (r5) THE IDLE CHORD ON THE PRODUCT'S COMPOSER — at idle, where Enter is a newline (the expanded editor; chat.enterSends
    // off), Alt+Enter TYPES one at the caret, nothing is sent. Chrome inserts nothing for the chord itself: 6334e9a8 left it to
    // the textarea's default, and the key was dead (the reviewers' bare textarea, here on the real composer)
    await waitTurnEnd('v1', 20000);
    const idleChord = async (mode) => {
      const prep = await ev(`(() => { const ci = window.__v1._chatInput; const t = ci._textarea;
        const btn = document.querySelector('[data-steer-leg="v1"] .chat-expand-btn');
        if ((${S(mode)} === 'expanded') !== !!ci._expanded && btn) btn.click();
        if (${S(mode)} === 'enterSends-off') { ci.__ges = ci.__ges || ci._getEnterSends; ci._getEnterSends = () => false; }
        t.value = 'IDLE-' + ${S(mode)} + '-a|b'; t.focus(); const at = t.value.indexOf('|'); t.setSelectionRange(at, at + 1);
        return { expanded: !!ci._expanded, enterSends: ci._getEnterSends() !== false, streaming: !!ci._isStreaming, focused: document.activeElement === t }; })()`);
      await key('Enter', 1);
      await sleep(1500);
      const after = await ev(`(() => { const ci = window.__v1._chatInput; const t = ci._textarea; const v = t.value;
        if (ci.__ges) { ci._getEnterSends = ci.__ges; delete ci.__ges; }
        if (ci._expanded) document.querySelector('[data-steer-leg="v1"] .chat-expand-btn')?.click();
        t.value = ''; return { value: v, caret: t.selectionStart }; })()`);
      return { mode, prep, value: after.value, sent: cliGot('IDLE-' + mode) };
    };
    const ix = await idleChord('expanded'), io = await idleChord('enterSends-off');
    ok(gateOf(ix.prep.expanded) && !ix.prep.streaming && ix.value === 'IDLE-expanded-a\nb' && !ix.sent
      && !io.prep.enterSends && !io.prep.streaming && io.value === 'IDLE-enterSends-off-a\nb' && !io.sent, '⑨ (r5) at IDLE on the product\'s composer — the expanded editor and chat.enterSends off: Alt+Enter TYPES a newline at the caret (replacing the selection), nothing reaches the CLI — never a dead key', { ix, io });
  }

  // ④ the OLD wrapper's session: its hello names no steer
  if (s2) {
    const o2 = await open(s2, 'v2', 'steer old wrapper');
    ok(gateOf(o2) && verdictOf(o2.ok), '§B the old-wrapper chat window opened live', o2);
    if (o2 && o2.ok) {
      await typeSend('v2', 'TOOL-9 a turn on the old wrapper');
      await until(() => streaming('v2'), 10000, 100);
      await until(() => toolCardUp('v2'), 10000, 100);
      const hint2 = await ev(HINT('v2'));
      await typeSend('v2', 'OLD-F typed on the old wrapper');
      await until(async () => (await ev(STRIP('v2'))).visible, 6000, 100);
      const strip4 = await ev(STRIP('v2'));
      await shot('7-old-wrapper');
      ok(gateOf(/Enter queues/.test(hint2.hint)) && !/Alt\+Enter/.test(hint2.hint) && !/sends now/.test(hint2.hint) && !hint2.hold, '④ CONTROL — the 6428c67e wrapper (hello without steer): «Enter queues» alone, no Alt+Enter segment, no hold button', hint2);
      ok(gateOf(strip4.visible) && strip4.steers === 0 && !cliGot('OLD-F typed'), '④ …Enter there HOLDS (it is what that wrapper does) and its row has no ⚡', strip4);
    }
  } else skip('§B ④', `git show ${BASE}:data/bin/chat-wrapper.js failed — the base is not reachable from this checkout`);
  ok(pageErrors.length === 0, '§B no page exceptions', pageErrors.slice(0, 3));
  try { cdpWs.close(); } catch { }
  try { ctl.close(); } catch { }
  // the browser, the server, its daemon and every session process end NOW — before the exit hook removes their dirs
  cleanup();
  await sleep(500);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed, ${skipped} skipped${skips.length ? ` — ${skips.join('; ')}` : ''})` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped${skips.length ? ` — ${skips.join('; ')}` : ''}` : ''})`);
process.exit(fail ? 1 : 0);
