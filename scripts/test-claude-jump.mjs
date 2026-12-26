#!/usr/bin/env node
// B-60a0 U3 (主开发 r13948 / r13950 / r13973, lane card-door-in-chat): A MESSAGE THAT JUMPS THE QUEUE — CLAUDE's CHAT WRAPPER. Gate row
// `test-claude-jump`, fast. The REAL data/bin/chat-wrapper.js over the stand-in CLI (scripts/lib/claude-jump-legs.mjs — no real agent
// program in any leg), each leg in its own folder; the REAL ladder (src/server/conversation-deliver.js) and the REAL reader function
// (claude-stream-json noteJumpRecords) for the money. Claude's gap stays its CLI inbox; the wrapper serves:
//   now   the protocol interrupt (the Stop's window, the held queue KEPT, no hold) — the message runs first
//   kill  the CLI ended by the one kill road, a NEW CLI on the same conversation inside the same wrapper — the message first
// The fences of r13948 and r13950's conditions, each a leg with its RED (a mutant copy, scripts/mutant-copy.mjs) — every red judged by an
// absence has its POSITIVE control first (the copy's own turn ran):
//   1 one start, one child · 5 the wrapper's ordinary start · r13950 (2) what was relayed carried · (3) the new identity on disk, said
//   2 no continue: the stopped turn's message never re-run, a running goal cleared; the made-up end states no money fact (r13973 J2)
//   3 nothing waits for ever: the killed turn's asks withdrawn, its helpers ended, its turn ended; a «now» the CLI never answers goes back,
//     and the receiver is told it did not run (r13973 J6)
//   4 what the stopped turn wrote stays (NOT MEASURED said by name) · 6 the money: ONE billed turn, a slot given back, ONE card a message
//   8 a person's own Stop and Steer as before
// The restart's own scenes (r13973 J1 J3 J7 J8 and the late chunk): scripts/test-claude-jump-restart.mjs; the pure and hub legs:
// scripts/test-claude-jump-hub.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { PI } from './lib/ends-by-identity.mjs';
import { REPO, read, sleep, until, alive, hold, recOf, START, SID0, FROM, TEXT, HEAD, frame, person, pr, back, notice, lostLine, turnText, makeStart, anchorOf, runSections, ASKS, killFrame } from './lib/claude-jump-legs.mjs';
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
const editAnchor = anchorOf(ok);
const ROOT = scratch('claude-jump');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('claude-jump', REPO);
const CWSRC = read('data/bin/chat-wrapper.js');
const mut = (from, to, tag) => M.write('data/bin/chat-wrapper.js', editAnchor(CWSRC, from, to, 'data/bin/chat-wrapper.js'), tag);
const start = makeStart(ROOT);
const CS = require(path.join(REPO, 'src/cost-segments.js')), CF = require(path.join(REPO, 'src/conversation-facts.js'));
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);

// ── 1 + 5 + r13950 (2) + (3): KILL — one new CLI, the ordinary start, what was relayed carried, the identity moved ──
async function killScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, env: { STAND_IN_ANSWER_CONTROLS: '1', STAND_IN_REFUSE_MODES: 'bypassPermissions' } });
  await until(() => w.starts().length >= 1 && (recOf(w.meta) || {}).childPid > 1, 8000);
  w.holdChild();
  w.send(person('/add-dir /tmp/elsewhere', 'm-dir'));
  await until(() => w.delivered().some((x) => x.text === '/add-dir /tmp/elsewhere') && w.recs.filter((r) => r.type === 'result').length >= 1, 8000);
  const ran = await w.running('HOLD-K the long thing');
  // the relays INSIDE the running turn, after its init (gate 2: a relay before an init is overwritten by the CLI's own word of its mode —
  // a copy that takes the refused one was masked there)
  const ask = (id, request) => w.send({ type: 'control_request', request_id: id, request });
  ask('r-model', { subtype: 'set_model', model: 'model-b' });
  ask('r-mode', { subtype: 'set_permission_mode', mode: 'plan' });
  ask('r-bypass', { subtype: 'set_permission_mode', mode: 'bypassPermissions' });   // refused by the CLI: never carried
  ask('r-effort', { subtype: 'apply_flag_settings', settings: { effortLevel: 'high', ultracode: false } });
  await until(() => ['r-model', 'r-mode', 'r-bypass', 'r-effort'].every((id) => w.recs.some((r) => r.type === 'control_response' && r.response && r.response.request_id === id)), 8000);
  w.send(killFrame());   // the mode moved since the start: the frame carries the hub's own ask rules (r13987 road (a)), as the hub's does
  await until(() => w.gone() || (w.starts().length >= 2 && w.delivered().some((x) => x.how === 'turn' && x.text === `${HEAD('kill')}\n${TEXT}`)), 10000);   // a copy that ends with its CLI: the decisive fact
  const st = w.starts();
  if (st[1]) hold(w.k.pid, st[1].pid);
  await until(() => w.gone() || w.recs.some((r) => r.type === 'result' && !r.webui_jump && w.recs.indexOf(r) > w.recs.findIndex((x) => x.type === 'jump_restart')), 6000);
  return { w, ran, st };
}
section('1 / 5 / r13950 (2)(3) / r13973 J2 — a «kill»: the CLI ended by the one road, ONE new CLI on the same conversation, the message first', async (ok) => {
  const [K0, R1, R2] = await Promise.all([killScene('kill'),
    killScene('kill-red-exit', { script: mut("    if (jumpRestart && jumpRestart.old === me && !shuttingDown) { jumpCloseThen(me, exitCode, signal); return; }", '', 'exit-branch') }),
    killScene('kill-red-relay', { script: mut("  if (resp.subtype !== 'success') return;\n", '', 'relay-success') })]);
  const { w, ran, st } = K0;
  const CT = require(path.join(REPO, 'src/harnesses/claude-transport.js'));
  const m = recOf(w.meta) || {};
  const p = pr(w);
  ok(ran && !!p && p.ok === true && p.mode === 'queued' && p.jump.level === 'kill' && p.jump.did === 'killed' && !!p.jump.kill && p.jump.kill.noList === false, 'the answer: peer_result ok, mode queued (its money waits for the frame\'s turn), did «killed», the kill road\'s count', p);
  ok(st.length === 2 && !alive(st[0].pid) && alive(st[1].pid) && w.k.exitCode === null, 'FENCE 1: ONE start after the kill, ONE child — the ended CLI is gone, the new one runs, the wrapper stays', { starts: st.length, old: alive(st[0] && st[0].pid), now: alive(st[1] && st[1].pid), wrapper: w.k.exitCode });
  const want = CT.claudeRestartArgs(st[0] ? st[0].argv : [], SID0, { model: 'model-b', permissionMode: 'plan' }, ASKS);
  ok(!!st[1] && JSON.stringify(st[1].argv) === JSON.stringify(want) && st[1].argv.includes('plan') && !st[1].argv.includes('bypassPermissions') && st[1].mark === 'env-kill' && st[1].cwd === st[0].cwd, 'FENCE 5 + r13950 (2): the new CLI\'s list is the one builder\'s (its start list, the conversation id, the model and the mode the CLI ACCEPTED since — never the refused bypass), through the ordinary start (the same environment, the folder the CLI said)', { argv: st[1] && st[1].argv, want });
  const cap = st[1] ? w.capOf(st[1].pid) : [];
  const fi = cap.findIndex((x) => x.type === 'control_request' && x.request && x.request.subtype === 'apply_flag_settings'), ji = cap.findIndex((x) => x.type === 'user');
  ok(fi >= 0 && ji > fi && JSON.stringify(cap[fi].request.settings) === JSON.stringify({ effortLevel: 'high', ultracode: false }) && JSON.stringify(cap[ji].message.content) === JSON.stringify([{ type: 'text', text: `${HEAD('kill')}\n${TEXT}` }]), 'r13950 (2): the flag settings relayed since the start (effort) reach the new CLI as ONE frame BEFORE anything — then the message FIRST, the agent\'s line before its words', cap.slice(0, 3));
  const n = notice(w);
  ok(!!n && n.jump.level === 'kill' && n.jump.sender === FROM && n.jump.cliName === 'Claude Code' && JSON.stringify(n.jump.back) === JSON.stringify(['add-dir']) && /Folders added with \/add-dir were not carried/.test(n.text), 'r13950 (2): ONE notice — the level, the sender, Claude Code, and what did not survive by name (a folder added by /add-dir)', n);
  const rr = w.rec((r) => r.type === 'jump_restart');
  ok(!!m.childPid && st[1] && m.childPid === st[1].pid && m.childStart === PI.startTokenOf(st[1].pid).token && m.childExitCode === undefined && !!rr, 'r13950 (3): the side file names the NEW CLI (its number AND its birth), no exit recorded, and the restart is said (the hub moves its own record of the identity)', { childPid: m.childPid, now: st[1] && st[1].pid });
  const rIdx = w.recs.findIndex((r) => r.type === 'result' && r.webui_jump), iIdx = w.recs.findIndex((r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.webui_jump);
  ok(rIdx >= 0 && iIdx > rIdx && w.recs[rIdx].subtype === 'error_during_execution' && w.recs.findIndex((r) => r.type === 'jump_restart') > iIdx, 'FENCE 3: the killed turn ENDS in every reader before the new CLI runs — its result (interrupted), then idle, each marked webui_jump', { rIdx, iIdx });
  const fake = rIdx >= 0 ? w.recs[rIdx] : {};
  ok(rIdx >= 0 && !('total_cost_usd' in fake) && !('num_turns' in fake) && !('duration_ms' in fake) && !('usage' in fake) && fake.webui_jump && fake.webui_jump.level === 'kill', 'r13973 J2: the made-up end states NO money fact — no cost, no turn count, no duration, no usage — and names the deliberate stop (webui_jump)', fake);
  const withIt = CS.costResume(null, w.recs), without = CS.costResume(null, w.recs.filter((r) => !(r.type === 'result' && r.webui_jump)));
  ok(JSON.stringify(withIt) === JSON.stringify(without) && w.recs.filter((r) => r.type === 'result').length >= 3, 'r13973 J2: the ONE cost fold across the kill equals the fold with no such record (the made-up end counts nothing)', { withIt, without });
  ok(fs.readFileSync(w.buf, 'utf8').includes('working on: HOLD-K the long thing') || w.recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message || {}).includes('working on: HOLD-K')), 'FENCE 4: what the stopped turn wrote stays (its words in the conversation\'s record)');
  ok.note('NOT MEASURED (r13948 fence 4, r13973, by name): what the REAL Claude Code keeps in its own transcript of a turn ended mid-stream by a SIGKILL (a partly streamed answer, a tool call without its result, the opening message); whether a resumed CLI restores a goal or keeps a folder /add-dir added; whether the clearing command ends with a result and bills a model call; whether its own goal hook runs after an interrupt; how a fresh CLI takes apply_flag_settings before its first message; whether the resumed CLI carries its cost total forward — this suite reads a stand-in only');
  ok(turnText(w, 'HOLD-K the long thing') === 1 && !w.capOf(st[1] ? st[1].pid : 0).some((x) => x.type === 'user' && JSON.stringify(x).includes('HOLD-K')), 'FENCE 2: the stopped turn\'s message is never run again — not on the old CLI, never handed to the new one');
  await w.end();
  ok(R1.st.length === 1 && R1.w.gone() && !!pr(R1.w), 'RED CONTROL (no restart branch at the CLI\'s exit, in a copy; it took the kill — its answer said): the wrapper ENDS with its CLI — no new process, the message never runs', { starts: R1.st.length, exit: R1.w.k.exitCode });
  await R1.w.end();
  ok(!!R2.st[1] && R2.st[1].argv.includes('bypassPermissions'), 'RED CONTROL (a relay taken without the CLI\'s success, in a copy; its new CLI started): the REFUSED bypass mode reaches the new CLI — a mode the session never had', R2.st[1] && R2.st[1].argv);
  await R2.w.end();
});

// ── NOW — the Stop's window, the held queue kept, no hold; the goal cleared; a deliberate stop on its own result ──
// `held`: a person's frame held behind the turn (it runs after the message); `helper`: a background helper whose end makes the CLI begin a
// turn of its OWN after the jump — read on a scene with NO person's frame after the jump (a person's frame ends a Stop's hold by itself)
async function nowScene(tag, { script = undefined, goal = false, held = true, helper = false } = {}) {
  const hp = path.join(ROOT, tag + '-helper');
  const w = start(tag, { script, env: helper ? { STAND_IN_HELPER_HOLD: hp } : {} });
  await w.up();
  if (goal) { w.send({ type: 'set-goal', goal: 'ship the release' }); await until(() => w.delivered().some((x) => x.text === '/goal ship the release') && w.recs.filter((r) => r.type === 'result').length >= 1, 8000); }
  const ran = await w.running(helper ? 'BGAGENT-N HOLD-N the long thing' : 'HOLD-N the long thing');
  if (held) {
    w.send(person('the next thing, held', 'm-held'));   // no steer stamp: HELD behind the turn (the strip)
    await until(() => w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-held'), 6000);
  }
  w.send(frame('now'));
  const jumped = () => w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`);
  const jumpEnded = () => jumped() && w.recs.filter((r) => r.type === 'result').length >= 2 + (goal ? 2 : 0);
  // the held frame ran after the message — or (a copy that drops it) the drop was said and the message's own turn ended
  if (held) await until(() => w.delivered().some((x) => x.text === 'the next thing, held') || (jumpEnded() && w.recs.some((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.length)), 10000);
  else await until(jumpEnded, 10000);
  if (helper) {
    fs.writeFileSync(hp, 'done');   // the helper ends: the CLI begins a turn of its OWN for its notification
    const lastInitEnded = () => { const i = w.recs.map((r) => r.type === 'system' && r.subtype === 'init').lastIndexOf(true); return i >= 0 && w.recs.slice(i).some((r) => r.type === 'result'); };
    await until(() => w.delivered().some((x) => /task-notification/.test(x.text)) && lastInitEnded(), 10000);
  }
  await sleep(50);
  return { w, ran, jumped: jumped() };
}
section('now — the interrupt and the Stop\'s window, the held queue KEPT, no hold; a running goal is not continued', async (ok) => {
  const [N0, N1, N2, N3, N4] = await Promise.all([nowScene('now', { goal: true }),
    nowScene('now-red-drop', { script: mut('  try { dropHeldForStop({ keep: true }); } finally { handedAfterStop = false; }', '  try { dropHeldForStop(); } finally { handedAfterStop = false; }', 'drop-all') }),
    nowScene('now-red-hold', { held: false, helper: true, script: mut("  sayJump(entry, { back });\n  publishQueue();\n  log(`jump now:", "  sayJump(entry, { back }); noteStopBy(null);\n  publishQueue();\n  log(`jump now:", 'hold') }),
    nowScene('now-red-goal', { script: mut('  const back = goalStopForJump(entry);\n  handedAfterStop = true;', '  const back = [];\n  handedAfterStop = true;', 'goal'), goal: true }),
    nowScene('now-nohold', { held: false, helper: true })]);
  const { w, ran } = N0;
  const p = pr(w);
  ok(ran && !!p && p.mode === 'queued' && p.jump.level === 'now' && p.jump.did === 'stopped', 'the answer: did «stopped», mode queued', p);
  const cap = w.starts()[0] ? w.capOf(w.starts()[0].pid) : [];
  const ii = cap.findIndex((x) => x.type === 'control_request' && x.request && x.request.subtype === 'interrupt' && /^vs-jump-/.test(String(x.request_id)));
  const gi = cap.findIndex((x, i) => i > ii && x.type === 'user' && JSON.stringify(x.message) === JSON.stringify({ role: 'user', content: [{ type: 'text', text: '/goal clear' }] }));
  const ji = cap.findIndex((x) => x.type === 'user' && JSON.stringify(x.message.content) === JSON.stringify([{ type: 'text', text: `${HEAD('now')}\n${TEXT}` }]));
  const hi = cap.findIndex((x) => x.type === 'user' && JSON.stringify(x.message).includes('the next thing, held'));
  ok(ii >= 0 && gi > ii && ji > gi && hi > ji, 'the order the CLI got: the jump\'s own interrupt, then the goal\'s clear, then the message FIRST (the agent\'s line before it), then the held frame', { ii, gi, ji, hi });
  ok(!w.recs.some((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.length) && turnText(w, 'the next thing, held') === 1, 'the held queue is KEPT — nothing put back into the composer, the held frame runs after the message', w.all((r) => r.type === 'queue_dropped'));
  const m = recOf(w.meta) || {};
  const n = notice(w);
  ok(m.goal === null && !!n && n.jump.level === 'now' && JSON.stringify(n.jump.back) === JSON.stringify(['goal']) && /The running goal was cleared/.test(n.text), 'FENCE 2 + r13950 (2): the running goal is cleared before the message (the CLI\'s loop would carry on after it), and the notice says so', { goal: m.goal, n });
  const stopped = w.rec((r) => r.type === 'result' && r.subtype === 'error_during_execution');
  ok(!!stopped && !!stopped.webui_jump && stopped.webui_jump.level === 'now' && w.all((r) => r.type === 'result' && r.webui_jump).length === 1, 'r13973 J2: the turn a «now» stopped ends on the CLI\'s own result, marked a deliberate stop (webui_jump) — once', stopped);
  const own = N4.w.recs.filter((r) => r.type === 'result').pop();
  ok(N4.jumped && N4.w.delivered().some((x) => /task-notification/.test(x.text)) && !!own && own.subtype === 'success' && !own.webui_stop_hold, 'NO HOLD: a turn the CLI begins by itself after the jump (a helper\'s end, no person\'s frame after the jump) runs — a jump is not the person\'s Stop', own);
  await N4.w.end();
  ok(turnText(w, 'HOLD-N the long thing') === 1, 'FENCE 2: the stopped turn\'s message ran once — never again');
  // B-60a0 U4 (主开发 r14080 (ii) / r14090 Q6): THE REAL WRAPPER's RECORDS through the REAL normalizer — the turn a «now» stopped draws no
  // «Interrupted» (the person's own cancel's row); the jump's notice is that stop's one line
  const cancels = (MMx) => { const mm = new MMx('cj-drawn-' + Math.random().toString(36).slice(2)); for (const r of w.recs) { try { mm.processLive(r); } catch { } } return mm.messages.filter((x) => x.status === 'interrupted').length; };
  const MMP = 'src/message-manager.js';
  ok(cancels(MessageManager) === 0, 'r14080 (ii): the turn the «now» stopped draws NO «Interrupted» on the page (this run\'s own records, the real normalizer)');
  ok(cancels(M.load(MMP, editAnchor(read(MMP), " && !(raw.webui_jump && typeof raw.webui_jump === 'object');", ';', MMP), 'cancel-row').MessageManager) === 1, 'RED CONTROL (the normalizer without the jump\'s mark, in a copy): the same records draw the jump\'s stop as the person\'s own cancel');
  await w.end();
  const dropped = N1.w.recs.find((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.length);
  ok(!!dropped && JSON.stringify(dropped.items).includes('the next thing, held') && turnText(N1.w, 'the next thing, held') === 0, 'RED CONTROL (the Stop\'s whole drop, in a copy): the held frame is put back into the composer and never runs (the jump\'s own entry goes back with it)', dropped && dropped.items);
  await N1.w.end();
  const own2 = N2.w.recs.filter((r) => r.type === 'result').pop();
  ok(N2.jumped && N2.w.delivered().some((x) => /task-notification/.test(x.text)) && !!own2 && !!own2.webui_stop_hold, 'RED CONTROL (a jump that opens the Stop\'s hold, in a copy; its jump ran, its helper ended): the turn the CLI begins by itself is interrupted', own2 && own2.webui_stop_hold);
  await N2.w.end();
  ok(N3.jumped && (!N3.w.starts()[0] || !N3.w.capOf(N3.w.starts()[0].pid).some((x) => x.type === 'user' && JSON.stringify(x.message).includes('/goal clear'))), 'RED CONTROL (no goal clear, in a copy; its jump ran): the CLI never gets /goal clear — its loop would carry on after the message');
  await N3.w.end();
});

// ── r13983 N3 (a): ONLY A RESULT THAT SAYS IT WAS INTERRUPTED IS THE JUMP's STOP ──
async function walledScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script });
  await w.up();
  const ran = await w.running('WALLED- HOLD-W a turn that meets its wall');
  w.send(frame('now'));
  await until(() => w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`) && w.recs.filter((r) => r.type === 'result').length >= 2, 8000);
  return { w, ran };
}
section('r13983 N3 (a) — the CLI\'s own walled end already in the pipe is never marked as the jump\'s stop', async (ok) => {
  const [V0, VR] = await Promise.all([walledScene('walled'), walledScene('walled-red', { script: mut("      if (jumpAct && msg.type === 'result' && !jumpAct.marked && saysInterrupted(msg)) {", "      if (jumpAct && msg.type === 'result' && !jumpAct.marked) {", 'mark-any') })]);
  const own = V0.w.rec((r) => r.type === 'result' && /hit your limit/.test(String(r.result || '')));
  ok(V0.ran && !!own && !own.webui_jump && V0.w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`), 'the turn ended on its own wall before the interrupt was read: its walled result carries NO jump mark (the pool reads it as the wall it is) — and the message still ran first', own);
  await V0.w.end();
  const ownR = VR.w.rec((r) => r.type === 'result' && /hit your limit/.test(String(r.result || '')));
  ok(!!ownR && !!ownR.webui_jump, 'RED CONTROL (the first result after a «now» marked whatever it is — the line as it stood, in a copy): the CLI\'s own walled end is marked a deliberate stop', ownR);
  await VR.w.end();
});

// ── 3: nothing waits for ever — the killed turn's asks and helpers ──
async function askScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script });
  await w.up();
  const ran = await w.running('BGSHELL-A BGWAIT-A ASK-A the asking turn');
  await until(() => w.recs.some((r) => r.type === 'control_request' && /^ask-/.test(String(r.request_id))), 6000);
  const waited = await until(() => waitsOf(w).join() === 'wait-stand-in-1', 6000);   // B-939e: its own record says a helper waits for its own helpers
  w.send(frame('kill'));
  await until(() => w.starts().length >= 2 && w.recs.some((r) => r.type === 'jump_restart'), 10000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  return { w, ran, waited };
}
/** the helpers the wrapper's own record says wait for their own helpers */
const waitsOf = (w) => (((recOf(w.meta) || {}).facts || {}).bgStarted || []).filter((t) => t && t.waits === true).map((t) => t.id);
section('3 — nothing waits for ever: a kill\'s open ask and helper', async (ok) => {
  const [A0, AR, AF] = await Promise.all([askScene('ask'), askScene('ask-red', { script: mut("  for (const id of openAsks) record('control_cancel_request', { request_id: id, webui_jump: mark });\n", '', 'no-cancel') }), askScene('ask-facts-red', { script: mut("  noteFacts({ type: 'system', ...none });\n", '', 'facts-unheard') })]);
  const { w, ran } = A0;
  const askId = (w.rec((r) => r.type === 'control_request' && /^ask-/.test(String(r.request_id))) || {}).request_id;
  const cancel = w.rec((r) => r.type === 'control_cancel_request' && r.request_id === askId);
  const helper = w.rec((r) => r.type === 'system' && r.subtype === 'task_notification' && r.tool_use_id === 'toolu_stand_in_bgsh' && r.status === 'killed');
  ok(ran && !!cancel && !!cancel.webui_jump && !!helper && !!helper.webui_jump, 'the killed CLI\'s open ask is WITHDRAWN on its behalf (control_cancel_request), its helper ENDED (task_notification killed) — each marked', { cancel, helper });
  const upTo = (pred) => { const mm = new MessageManager('cj-' + Math.random().toString(36).slice(2)); for (const r of w.recs) { if (pred(r)) break; try { mm.processLive(r); } catch { } } return mm; };
  const before = upTo((r) => r.type === 'control_cancel_request');
  const after = upTo(() => false);
  ok(before.pendingAsks().length === 1 && after.pendingAsks().length === 0, 'through the REAL normalizer: the ask is waiting before the kill, and NOTHING waits after it (the card and its For-you item end)', { before: before.pendingAsks().length, after: after.pendingAsks().length });
  const meta = recOf(w.meta) || {};
  ok(!Object.values(meta.tasks || {}).some((t) => t && t.status === 'running'), 'the wrapper\'s own record lists no helper running after the kill', meta.tasks);
  const over = await until(() => waitsOf(w).length === 0, 3000), workOf = (x) => CF.trackedFacts(CF.factsFromSidecar((recOf(x.meta) || {}).facts), { keeps: { background: true }, turn: 'idle' }).background;
  const none = w.rec((r) => r.type === 'system' && r.subtype === 'background_tasks_changed' && r.webui_jump);
  ok(A0.waited && over && !!none && typeof none.uuid === 'string' && none.uuid.length === 36 && none.tasks.length === 0 && Array.isArray(workOf(w)) && workOf(w).length === 0, 'B-939e every task of the killed program ended with it: the wrapper says its list is empty, under a uuid of its own (the hub hears a record once by it), and its facts hear it, so a restarted hub counts no work of a program that is gone — the helper that waited, and a shell whose end it never said', { waits: waitsOf(w), work: workOf(w), none });
  await w.end();
  ok(AF.waited && !!AF.w.rec((r) => r.type === 'jump_restart') && !(await until(() => waitsOf(AF.w).length === 0, 2000)), 'B-939e RED CONTROL (its own word not handed to its facts): the killed helper waits there for ever', waitsOf(AF.w));
  await AF.w.end();
  const mm = new MessageManager('cj-red'); for (const x of AR.w.recs) { try { mm.processLive(x); } catch { } }
  ok(!!AR.w.rec((r) => r.type === 'jump_restart') && mm.pendingAsks().length === 1, 'RED CONTROL (no withdrawal, in a copy; its new CLI started): the ask waits for ever — a card nobody can answer', mm.pendingAsks().length);
  await AR.w.end();
});
async function deafScene(tag, { script = undefined, personStop = false, redWait = false } = {}) {
  const w = start(tag, { script, env: { STAND_IN_DEAF: '1', CLAUDE_WEBUI_JUMP_STOP_MS: personStop ? '60000' : '300' } });   // the person's Stop: the bound far away
  await w.up();
  const ran = await w.running('HOLD-D the deaf turn');
  if (personStop) {
    w.send(person('a steer for the running turn', 'm-steer', { webui_steer: true }));
    await until(() => w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed'), 6000);
    w.send(person('held for later', 'm-later'));
    await until(() => w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-later'), 6000);
  }
  w.send(frame('now'));
  await until(() => !!pr(w), 6000);
  if (personStop) w.send({ type: 'control_request', request_id: 'person-stop-1', request: { subtype: 'interrupt' } });
  await until(() => !!back(w) && !!lostLine(w), redWait ? 1500 : 6000);   // a copy with no bound: five of its bounds' time, then read
  return { w, ran };
}
section('3 + r13973 J6 — a «now» its CLI never answers goes back, and the receiver is told', async (ok) => {
  const [DF0, DFR] = await Promise.all([deafScene('deaf'), deafScene('deaf-red', { redWait: true, script: mut('  jumpAct = { entry, at: Date.now(), ended: false, bound: setTimeout(() => jumpStopBound(entry), JUMP_STOP_BOUND_MS) };', '  jumpAct = { entry, at: Date.now(), ended: false, bound: setTimeout(() => { }, JUMP_STOP_BOUND_MS) };', 'no-bound') })]);
  const { w, ran } = DF0;
  const b = back(w), lost = w.rec((r) => r.type === 'jump_result'), line = lostLine(w);
  ok(ran && !!b && b.text === TEXT && b.fromName === FROM && !!lost && lost.did === 'lost' && /did not stop/.test(lost.why), 'a «now» whose interrupt the CLI never answers: past its bound the message GOES BACK (its words, no mode: the hub returns its slot and it rides the next turn), said once (jump_result lost)', { b, lost });
  ok(!!line && line.jump.lost === 'bound' && line.jump.sender === FROM && /did not run: the running turn did not stop in time/.test(line.text) && w.all((r) => r.type === 'jump_notice').length === 2, 'r13973 J6: the receiver, told the message runs now, is told ONE more line — it did not (by its code)', line);
  const mm = new MessageManager('cj-lost'); for (const r of w.recs) { try { mm.processLive(r); } catch { } }
  const drawn = mm.messages.filter((x) => x.noticeKind === 'jump');
  ok(drawn.length === 2 && drawn[1].content[0].jump.lost === 'bound' && !drawn[0].content[0].jump.lost, 'through the REAL normalizer: two jump lines on the page — the act, then its loss by code', drawn.map((x) => x.content[0].jump));
  await w.end();
  ok(!!pr(DFR.w) && !back(DFR.w), 'RED CONTROL (no bound, in a copy; it took the jump — its answer said): the message waits behind a turn that never ends — for ever');
  await DFR.w.end();
});

// ── 8: a person's own Stop and Steer work as before ──
section('8 — a person\'s own Stop and Steer, as before; the receiver told the jump did not run', async (ok) => {
  const { w } = await deafScene('person', { personStop: true });
  const drop = w.rec((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.some((x) => x.msgId === 'm-later'));
  const b = back(w);
  const why = (w.rec((r) => r.type === 'jump_result') || {}).why;
  ok(w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed') && !!drop && !!b && b.text === TEXT && why === 'a Stop dropped it before it ran', 'the person\'s Steer is handed to the running turn as before; the person\'s Stop drops what is held (their own words back in the composer) and hands the waiting jump BACK to the hub (never the person\'s composer)', { drop: !!drop, b: !!b });
  const line = lostLine(w);
  ok(!!line && line.jump.lost === 'stop', 'r13973 J6: the receiver is told the message did not run — a Stop dropped it', line);
  await w.end();
});

// ── an idle process; the refusals ──
section('idle and refused — the wake it is; a level it does not serve', async (ok) => {
  const w = start('idle');
  await w.up();
  w.send(frame('now'));
  await until(() => !!pr(w) && w.delivered().some((x) => x.text === TEXT), 6000);
  const p = pr(w);
  ok(!!p && p.mode === 'turn' && p.jump.did === 'ran' && !notice(w), 'an idle wrapper runs the message now as the wake it is (mode turn, did «ran»): no head, no notice — the level unused', p);
  w.send(frame('gap')); w.send({ ...frame('now'), kind: 'notification' }); w.send({ ...frame('now'), jump: undefined });
  await until(() => w.all((r) => r.type === 'peer_result' && r.ok === false).length >= 3, 6000);
  const no = w.all((r) => r.type === 'peer_result' && r.ok === false);
  ok(no.length === 3 && no.every((r) => r.mode === 'undelivered' && r.text === TEXT), 'a gap (Claude\'s CLI inbox carries it), a notification, a frame with no level: each refused with its words back — never a plain message here', no.map((r) => r.reason));
  const caps = (recOf(w.meta) || {}).caps || {};
  ok(JSON.stringify(caps.jumpLevels) === JSON.stringify(['now', 'kill']), 'the advert: this process serves «now» and «kill»', caps.jumpLevels);
  await w.end();
});

// ── 6: the money and the card — the REAL wrapper behind the REAL ladder, the REAL reader function between them ──
const D0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const { noteJumpRecords: NJ0 } = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js'));
const B = 'b0b0b0b0-2222-4000-8000-000000000002';
section('6 + r13973 J6 — ONE billed turn, a slot given back, ONE card a message', async (ok) => {
  const money = async (tag, { NJ = NJ0, deaf = false } = {}) => {
    const dataDir = path.join(ROOT, 'money-' + tag); fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
    const w = start('money-' + tag, { metaFile: path.join(dataDir, 'session-buffers', 'w-beta.json'), bufFile: path.join(dataDir, 'session-buffers', 'w-beta.buf'), env: deaf ? { STAND_IN_DEAF: '1', CLAUDE_WEBUI_JUMP_STOP_MS: '300' } : {}, args: ['--resume', B] });
    await w.up();
    const ran = await w.running('HOLD-M the long thing');
    const s = { claudeSessionId: B, name: 'beta', mode: 'chat', backend: 'claude', cwd: '/tmp', _isStreaming: true, _turnStateSeen: true, pty: { write: (l) => w.k.stdin.write(l) } };
    const spends = [], releases = [], cards = [];
    const deliver = D0.create({
      dataDir, activeSessions: new Map([['w-beta', s]]), serverSetting: () => undefined,
      peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }) }, emitPeerCard: (cid, card) => { cards.push({ cid, card }); },
      authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: { n: 1 } }),
      noteSpend: (c) => { spends.push(c); }, releaseSpend: (c) => { releases.push(c || {}); },
      getHosts: () => ({}), getConvIndex: () => ({ ownerHost: () => null }),
    });
    let fed = w.recs.length;
    const feed = () => { for (; fed < w.recs.length; fed++) NJ(s, 'w-beta', w.recs[fed], deliver, { refreshPids: () => { } }); };
    const r = await deliver.deliverToConversation(B, TEXT, { kind: 'peer', jump: 'now', jumpShared: true, fromName: FROM, jumpId: 'agent-groups:g-00000001:gm-1' });
    const cardsAtWrite = cards.length;
    await until(() => { feed(); return deaf ? !!back(w) : (w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`) && w.recs.filter((x) => x.type === 'result').length >= 2); }, 10000);
    await sleep(100); feed();
    return { w, r, spends, releases, cards, cardsAtWrite, deliver, ran, jumped: w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`) };
  };
  const NJSRC = read('src/server/stdout/claude-stream-json.js');
  const NJR = M.load('src/server/stdout/claude-stream-json.js', editAnchor(NJSRC, "    try { if (qcid) deliverRef?.settleRpcDelivery?.(qcid, { ok: msg.ok !== false, mode: msg.mode || null, did: msg.jump && typeof msg.jump.did === 'string' ? msg.jump.did : null }); } catch (e) { console.warn(`[deliver] ${id}: spend settle failed: ${e.message}`); }   // r13989: told or not\n", '', 'src/server/stdout/claude-stream-json.js'), 'no-settle').noteJumpRecords;
  const [m1, m2, m3] = await Promise.all([money('carried'), money('back', { deaf: true }), money('red', { NJ: NJR })]);
  const res = m1.spends.filter((c) => c.reservation && !c.carried), conv = m1.spends.filter((c) => c.reservation && c.carried);
  ok(m1.ran && m1.r.ok === true && m1.r.jumpHanded === 'now' && res.length === 1 && conv.length === 1 && conv[0].reservation === res[0].reservation && m1.releases.length === 0, 'FENCE 6: the jump that stopped a turn is ONE billed turn — the slot RESERVED at the write, CONVERTED once when the frame\'s turn started (the wrapper\'s answer, its queue and the turn read by the real reader), nothing returned', { spends: m1.spends.map((c) => ({ reservation: c.reservation, carried: !!c.carried })), releases: m1.releases.length });
  ok(m1.cardsAtWrite === 0 && m1.cards.length === 1 && m1.cards[0].card.recorded === TEXT && m1.cards[0].card.fromName === FROM && m1.cards[0].card.kind === 'peer', 'r13973 J6: ONE card a message — none at the write, ONE when the frame\'s turn carried it (the sender\'s name, the words the transcript records)', m1.cards);
  await m1.w.end();
  const res2 = m2.spends.filter((c) => c.reservation && !c.carried);
  ok(res2.length === 1 && !m2.spends.some((c) => c.carried) && m2.releases.some((c) => c && c.reservation === res2[0].reservation) && m2.deliver.stashCount(B) === 1, 'FENCE 6: a jump that never ran gives its slot BACK (the reservation returned) and its words ride the next turn (the stash)', { spends: m2.spends.length, releases: m2.releases, stash: m2.deliver.stashCount(B) });
  ok(m2.cards.length === 0, 'r13973 J6: …and no card is drawn for it here — the turn that carries its words draws the one card (the stash\'s drain)', m2.cards);
  await m2.w.end();
  ok(m3.jumped && !m3.spends.some((c) => c.carried) && m3.cards.length === 0, 'RED CONTROL (the reader without the settle, in a copy; its jump\'s turn ran): the reservation is never carried — the jump\'s turn would be counted as owed for ever, and no card', m3.spends.map((c) => !!c.carried));
  await m3.w.end();
});

// ── the wrapper's own start: the flags it speaks by, in front of a text typed behind the program's own separator ──
section('row B-4b24 — a bare «--» typed into the extra arguments: the wrapper\'s own flags stand in front of it', async (ok) => {
  const TYPED = ['--', 'explain', 'this folder'], PIPED = require(path.join(REPO, 'src/harnesses/claude-transport.js')).CHAT_TRANSPORT_ARGS.flat();
  const lineOf = async (tag, { args = [...START, ...TYPED], ...o } = {}) => { const w = start(tag, { ...o, args }); await until(() => w.starts().length >= 1 && (recOf(w.meta) || {}).childPid > 1, 8000); w.holdChild(); const argv = (w.starts()[0] || {}).argv || []; await w.end(); return argv; };
  // …and a line that is the TRANSPORT'S (an ssh machine's chat by its keeper): the separator there is ssh's, and what stands behind it is the script that holds the program's own line
  const SSH = ['-o', 'BatchMode=yes', 'u@h', '-T', '--', 'a script'], far = { args: SSH, env: { VIBESPACE_REMOTE_SID: 'sess-1-1' } };
  // …and a flag typed last without its value: it would take the first of the wrapper's own for that value
  const LAST = { args: [...START, '--append-system-prompt'] }, FIRST_BARE = ["require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'claude-transport.js')).flagsEnd(args)", "args.indexOf('--') < 0 ? args.length : args.indexOf('--')", 'last-uncut'];
  const [now, red, farNow, farRed, last, lastRed] = await Promise.all([lineOf('typed-text'), lineOf('typed-text-red', { script: mut("const typedText = OFFSET_MODE ? [] : args.splice(require(path.join(__dirname, '..', '..', 'src', 'harnesses', 'claude-transport.js')).flagsEnd(args));", 'const typedText = [];', 'typed-uncut') }),
    lineOf('typed-far', far), lineOf('typed-far-red', { ...far, script: mut('const typedText = OFFSET_MODE ? [] : args.splice(', 'const typedText = args.splice(', 'far-cut') }), lineOf('typed-last', LAST), lineOf('typed-last-red', { ...LAST, script: mut(...FIRST_BARE) })]);
  ok(JSON.stringify(last) === JSON.stringify([...START, ...PIPED, '--append-system-prompt']), 'a flag typed last without its value stays last, behind every flag of the wrapper\'s own', last);
  ok(JSON.stringify(lastRed) === JSON.stringify([...START, '--append-system-prompt', ...PIPED]), 'RED CONTROL (only a bare separator ends the flags, in a copy): that flag takes the first of the wrapper\'s own for its value, and the chat can read nothing', lastRed);
  ok(JSON.stringify(farNow) === JSON.stringify([...SSH, ...PIPED]), 'a remote chat\'s line keeps ssh\'s own words together, in the order they were built, with nothing of the wrapper\'s in front of the separator', farNow);
  ok(JSON.stringify(farRed) === JSON.stringify([...SSH.slice(0, 4), ...PIPED, ...SSH.slice(4)]), 'RED CONTROL (that separator taken for a person\'s, in a copy): ssh is handed the program\'s flags as its own, and ends', farRed);
  ok(JSON.stringify(now) === JSON.stringify([...START, ...PIPED, ...TYPED]), 'the program is started with every flag in front of the typed text, which stands last as it was typed', now);
  ok(JSON.stringify(red) === JSON.stringify([...START, ...TYPED, ...PIPED]), 'RED CONTROL (the flags laid behind the typed words, in a copy): the program takes them for text, and answers nothing the chat can read', red);
});

await runSections(SECTIONS, [[0, 1, 2, 3], [4, 5, 6, 7, 8]], ok);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
