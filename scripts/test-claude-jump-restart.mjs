#!/usr/bin/env node
// B-60a0 U3 follow (主开发 r13973, lane card-door-in-chat): A JUMP's «kill» RESTARTS THE CLI INSIDE THE WRAPPER — the restart's own scenes.
// Gate row `test-claude-jump-restart`, fast. The REAL data/bin/chat-wrapper.js over the stand-in CLI (scripts/lib/claude-jump-legs.mjs —
// no real agent program in any leg), each leg its own wrapper in its own folder; every red judged by an absence has its POSITIVE control.
//   J1  the restart starts where the CLI SAID it runs (a worktree start's tree); a worktree start whose folder no word named: refused
//   J3  what arrives during the restart (a person's frame, a steer, a relay, a goal, a person's Stop) waits for the NEW CLI — placed by
//       fact: the wrapper's suite hold ($CLAUDE_WEBUI_JUMP_RESTART_HOLD) keeps the restart's window open until the leg's file exists
//   J7  the spawn's own word first: a new CLI that cannot start ends the wrapper as at any end, its message handed back, said
//   J8  the goal's clearing is bounded: a clearing that never ends sends the message back, said
//   J9  the goal put back after a person's Stop or remove of the clearing; the late chunk of a replaced handle is never the new CLI's;
//       a wrapper for another machine adverts no level and refuses one
//   r13983 N4 the window's order: the stored settings first, then what waited (a setting relayed meanwhile after it), then the message
//   r13983 N5 the last door: the ended CLI's own end read inside the restart opens no road around the message
//   r13983 N6 a new CLI that ends before its first word: the message goes back, said
//   r13983 N7 / r13987 road (a): the notice names the mode that did not come back as the person had it; a kill whose restart needs ask
//       rules the frame did not carry is refused by name
import fs from 'node:fs';
import path from 'node:path';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, read, until, hold, recOf, SID0, TEXT, HEAD, frame, killFrame, person, pr, back, notice, lostLine, makeStart, anchorOf, runSections } from './lib/claude-jump-legs.mjs';
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
const editAnchor = anchorOf(ok);
const ROOT = scratch('claude-jump-restart');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('claude-jump-restart', REPO);
const CWSRC = read('data/bin/chat-wrapper.js');
const mut = (from, to, tag) => M.write('data/bin/chat-wrapper.js', editAnchor(CWSRC, from, to, 'data/bin/chat-wrapper.js'), tag);
const mutAll = (pairs, tag) => M.write('data/bin/chat-wrapper.js', pairs.reduce((t, [a, b]) => editAnchor(t, a, b, 'data/bin/chat-wrapper.js'), CWSRC), tag);
const start = makeStart(ROOT);
const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);
const capText = (cap) => cap.filter((x) => x.type === 'user').map((x) => (x.message.content || []).map((b) => b.text || '').join(''));
const restarted = (w) => w.starts().length >= 2 && !!w.rec((r) => r.type === 'jump_restart');

// ── J1: THE RESTART's FOLDER ──
async function worktreeScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, args: ['--worktree', '--name', 'wt-leg', '--permission-mode', 'default'] });
  await w.up();
  const ran = await w.running('HOLD-T a turn in the tree');
  w.send(frame('kill'));
  await until(() => w.gone() || (w.starts().length >= 2 && w.delivered().some((x) => x.text === `${HEAD('kill')}\n${TEXT}`)), 10000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  return { w, ran, st };
}
section('J1 — the restart starts where the CLI said it runs; a worktree start with no named folder is refused', async (ok) => {
  const [T0, TR] = await Promise.all([worktreeScene('wt'), worktreeScene('wt-red', { script: mut("      cwd: jumpCwd || process.cwd(),   // r13973 J1: a kill's restart starts where the CLI said it runs", '      cwd: process.cwd(),', 'cwd') })]);
  const real = (p) => { try { return fs.realpathSync(p); } catch { return p; } };   // the CLI says its folder by its real path
  const tree = real(path.join(T0.w.d, '.claude', 'worktrees', 'stand-in'));
  const init = T0.w.rec((r) => r.type === 'system' && r.subtype === 'init');
  ok(T0.ran && !!init && init.cwd === tree && T0.st.length === 2 && T0.st[0].cwd === real(T0.w.d) && T0.st[1].cwd === tree && !T0.st[1].argv.includes('--worktree') && T0.st[1].argv[0] === '--resume' && T0.st[1].argv[1] === init.session_id, 'a worktree start (launched in its folder, the CLI moving into its tree): the CLI names its tree at its init; the new CLI starts IN THAT TREE (the hub\'s own rule for a start that asked for a worktree), resuming its id, with no worktree flag', { init: init && init.cwd, starts: T0.st.map((s) => s.cwd) });
  await T0.w.end();
  ok(restarted(TR.w) && !!TR.st[1] && TR.st[1].cwd === real(TR.w.d), 'RED CONTROL (the spawn in the wrapper\'s own folder, in a copy; its new CLI started): the conversation restarts OUT of its tree', TR.st.map((s) => s.cwd));
  await TR.w.end();
  // no word named the tree yet: the person's frame and the kill in ONE chunk, before the CLI said anything
  const r = start('wt-refused', { args: ['--resume', SID0, '--worktree'] });
  await r.up();
  r.sendAll(person('HOLD-R a turn', 'm-r'), frame('kill'));
  await until(() => r.all((x) => x.type === 'peer_result').length >= 1, 6000);
  const refused = r.rec((x) => x.type === 'peer_result');
  ok(!!refused && refused.ok === false && /worktree whose folder its CLI has not named/.test(refused.reason || '') && refused.text === TEXT && r.starts().length === 1 && !r.gone(), '«kill» REFUSED by name where no folder can be named (a worktree start, its CLI silent yet) — its words back, nothing ended', refused);
  await r.end();
});

// ── J3: WHAT ARRIVES DURING THE RESTART WAITS FOR THE NEW CLI ──
async function gapScene(tag, { script = undefined, personStop = false } = {}) {
  const hf = path.join(ROOT, tag + '-release');
  const w = start(tag, { script, env: { CLAUDE_WEBUI_JUMP_RESTART_HOLD: hf, STAND_IN_ANSWER_CONTROLS: '1' } });
  await w.up();
  const ran = await w.running('HOLD-G the long thing');
  // r13983 N4: a setting accepted BEFORE the kill (stored: the restart's own frame carries it) — and a newer one relayed in the window
  w.send({ type: 'control_request', request_id: 'r-f1', request: { subtype: 'apply_flag_settings', settings: { effortLevel: 'low' } } });
  await until(() => w.recs.some((r) => r.type === 'control_response' && r.response && r.response.request_id === 'r-f1'), 6000);
  const first = w.starts()[0];
  w.send(frame('kill'));
  // the restart's window, by fact: the old CLI gone, the restart held by the leg's file
  const inWindow = await until(() => !!first && !require_alive(first.pid) && /jump kill: the CLI ended by its handle/.test(w.log()), 8000);
  if (personStop) w.send({ type: 'control_request', request_id: 'person-stop-gap', request: { subtype: 'interrupt' } });
  else {
    w.send(person('during one', 'm-d1'));
    w.send(person('during steer', 'm-ds', { webui_steer: true }));
    w.send({ type: 'control_request', request_id: 'r-c', request: { subtype: 'set_model', model: 'model-c' } });
    w.send({ type: 'control_request', request_id: 'r-f2', request: { subtype: 'apply_flag_settings', settings: { effortLevel: 'max' } } });   // r13983 N4: the newer word
    w.send({ type: 'set-goal', goal: 'goal during' });
    await until(() => w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-ds') || w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed'), 6000);
  }
  if (personStop) await until(() => !!back(w), 6000);
  fs.writeFileSync(hf, 'go');
  await until(() => w.gone() || (w.starts().length >= 2 && (personStop ? !!w.rec((r) => r.type === 'jump_restart') : capText(w.capOf(w.starts()[1].pid)).some((t) => t === '/goal goal during'))), 10000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  return { w, ran, st, inWindow };
}
const require_alive = (pid) => fs.existsSync(`/proc/${Number(pid)}`);
section('J3 — a person\'s frame, a steer, a relay and a goal during the restart reach the NEW CLI, after the message; a person\'s Stop is honoured', async (ok) => {
  const [G0, GQ, GS, GP, GO] = await Promise.all([gapScene('gap'),
    gapScene('gap-red-queue', { script: mut('  if (OFFSET_MODE || jumpRestart) { // queue while the pipe is down', '  if (OFFSET_MODE) { // queue while the pipe is down', 'no-queue') }),
    gapScene('gap-red-steer', { script: mut('&& stateProven && !stopping && !jumpRestart && !jumpFirst()) { handOver(line, { buffered, msgId, via: \'enter\' }); return; }', '&& stateProven && !stopping) { handOver(line, { buffered, msgId, via: \'enter\' }); return; }', 'steer-open') }),
    gapScene('gap-stop', { personStop: true }),
    gapScene('gap-red-order', { script: mutAll([["  if (child && !childDead && child.stdin && child.stdin.writable && !jumpRestart) {", "  if (child && !childDead && child.stdin && child.stdin.writable) {"], ["  if (inputQueue.length && !jumpList) {", "  if (inputQueue.length) {"]], 'flush-at-spawn') })]);
  const { w, st, inWindow } = G0;
  const oldCap = capText(w.capOf(st[0].pid)), cap = st[1] ? w.capOf(st[1].pid) : [];
  const at = (pred) => cap.findIndex(pred);
  const iModel = at((x) => x.type === 'control_request' && x.request && x.request.subtype === 'set_model' && x.request.model === 'model-c');
  const iJump = at((x) => x.type === 'user' && JSON.stringify(x.message.content).includes(HEAD('kill')));
  const iD1 = at((x) => x.type === 'user' && JSON.stringify(x.message.content).includes('during one'));
  const iDs = at((x) => x.type === 'user' && JSON.stringify(x.message.content).includes('during steer'));
  const iGoal = at((x) => x.type === 'user' && JSON.stringify(x.message.content).includes('/goal goal during'));
  ok(inWindow && st.length === 2 && iModel >= 0 && iJump > iModel && iD1 > iJump && iDs > iD1 && iGoal > iDs, 'what arrived in the restart\'s window reached the NEW CLI: the relay (a model) at once, the jump\'s message FIRST, then the person\'s frames and the goal in their order', { iModel, iJump, iD1, iDs, iGoal });
  ok(!oldCap.some((t) => /during|goal during/.test(t)) && !w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed'), '…and NOTHING was written to the CLI the kill ended — the steer was held, never handed to it', oldCap);
  // r13983 N4: THE WINDOW's ORDER — the stored settings first, the newer one relayed in the window after it, both before the message
  const flagsAt = (c, pred) => c.findIndex((x) => x.type === 'control_request' && x.request && x.request.subtype === 'apply_flag_settings' && pred(x));
  const iStored = flagsAt(cap, (x) => /^vs-jump-flags-/.test(String(x.request_id))), iNewer = flagsAt(cap, (x) => x.request_id === 'r-f2');
  ok(iStored >= 0 && iNewer > iStored && iJump > iNewer && cap[iStored].request.settings.effortLevel === 'low', 'r13983 N4: the new CLI got the STORED settings first (the one accepted before the kill), then the setting relayed in the window (the newer word wins), then the message', { iStored, iNewer, iJump });
  const capO = GO.st[1] ? GO.w.capOf(GO.st[1].pid) : [];
  const oStored = flagsAt(capO, (x) => /^vs-jump-flags-/.test(String(x.request_id))), oNewer = flagsAt(capO, (x) => x.request_id === 'r-f2');
  ok(oStored >= 0 && oNewer >= 0 && oNewer < oStored, 'RED CONTROL (the waiting lines flushed at the spawn, before the stored settings — the order as it stood, in a copy): the older stored setting lands AFTER the newer one and overrides it', { oStored, oNewer });
  await GO.w.end();
  const q = w.all((r) => r.type === 'queue_op_result' && r.reason === 'not-steerable' && r.why === 'restarting');
  ok(!q.length || q.every((r) => r.why === 'restarting'), 'a hand-over asked during the restart is refused by its own reason (restarting) — never handed');
  await w.end();
  const capQ = GQ.st[1] ? GQ.w.capOf(GQ.st[1].pid) : [];
  ok(capQ.some((x) => x.type === 'user' && JSON.stringify(x.message.content).includes(HEAD('kill'))) && !capQ.some((x) => x.type === 'control_request' && x.request && x.request.model === 'model-c'), 'RED CONTROL (no wait for the new CLI, in a copy; its jump ran): the relay is written to the ended CLI and lost', capQ.length);
  await GQ.w.end();
  const capS = GS.st[1] ? capText(GS.w.capOf(GS.st[1].pid)) : [];
  const iSs = capS.findIndex((t) => t.includes('during steer')), iSj = capS.findIndex((t) => t.includes(HEAD('kill')));
  ok(iSj >= 0 && GS.w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed') && iSs >= 0 && iSs < iSj, 'RED CONTROL (the hand-over open through the restart, in a copy; its jump ran): the steer is handed through the restart and lands in the new CLI AHEAD of the jump\'s message', capS);
  await GS.w.end();
  const capP = GP.st[1] ? capText(GP.w.capOf(GP.st[1].pid)) : [];
  const lineP = lostLine(GP.w);
  ok(GP.st.length === 2 && !capP.some((t) => t.includes(TEXT)) && !!back(GP.w) && !!lineP && lineP.jump.lost === 'stop' && !GP.w.gone(), 'a person\'s Stop in the restart\'s window is honoured there: the jump goes back (the receiver told it did not run), the new CLI starts and runs nothing of it', { starts: GP.st.length, capP, lineP });
  await GP.w.end();
});

// ── J7: THE SPAWN's OWN WORD FIRST ──
async function failScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script });
  await w.up();
  const ran = await w.running('HOLD-F the long thing');
  fs.unlinkSync(w.cli);   // the CLI's command is gone: the restart's spawn fails late (its error comes after the call returned)
  w.send(frame('kill'));
  await until(() => w.gone(), 10000);
  return { w, ran };
}
section('J7 — a new CLI that cannot start: the wrapper ends as at any end, the message handed back, said', async (ok) => {
  const [F0, FR] = await Promise.all([failScene('fail'), failScene('fail-red', { script: mut("        const fresh = child;\n        jumpFresh = fresh;\n        fresh.once('spawn', () => restartSpawned(fresh));", '        jumpFresh = child;\n        restartSpawned(child);', 'early-record') })]);
  const { w, ran } = F0;
  const m = recOf(w.meta) || {}, line = lostLine(w);
  ok(ran && w.gone() && !!pr(w) && !!back(w) && back(w).text === TEXT && !!line && line.jump.lost === 'ended' && !w.rec((r) => r.type === 'jump_restart') && Object.prototype.hasOwnProperty.call(m, 'childExitCode'), 'the spawn failed late: no restart is said, the message goes back (the receiver told it did not run), and the wrapper ends as at any end of its CLI (its final record written)', { restart: !!w.rec((r) => r.type === 'jump_restart'), exitCode: m.childExitCode, line });
  ok(!!pr(FR.w) && !!FR.w.rec((r) => r.type === 'jump_restart'), 'RED CONTROL (the restart said before the spawn answered, in a copy; it took the kill): a restart is said for a CLI that never started');
});

// ── J8: THE GOAL's CLEARING IS BOUNDED ──
async function goalBoundScene(tag, { script = undefined, redWait = false } = {}) {
  const w = start(tag, { script, env: { STAND_IN_HOLD_GOAL_CLEAR: '1', CLAUDE_WEBUI_JUMP_STOP_MS: '300' } });
  await w.up();
  w.send({ type: 'set-goal', goal: 'ship the release' });
  await until(() => w.recs.filter((r) => r.type === 'result').length >= 1, 8000);
  const ran = await w.running('HOLD-B the long thing');
  w.send(frame('now'));
  await until(() => !!back(w), redWait ? 2500 : 8000);
  return { w, ran };
}
section('J8 — the goal\'s clearing has the jump\'s own bound; a clearing that never ends sends the message back, said', async (ok) => {
  const [B0, BR] = await Promise.all([goalBoundScene('goalbound'), goalBoundScene('goalbound-red', { redWait: true, script: mut('  if (next.goalWas && next.forJump) armGoalBound(next.forJump);   // r13973 J8: the message waits behind the clearing — bounded\n', '', 'no-goal-bound') })]);
  const { w, ran } = B0;
  const cap = capText(w.capOf(w.starts()[0].pid)), line = lostLine(w);
  ok(ran && cap.includes('/goal clear') && !cap.some((t) => t.includes(TEXT)) && !!back(w) && !!line && line.jump.lost === 'goal' && /clearing the running goal did not end in time/.test(line.text), 'the clearing reached the CLI and never ended: past the bound the message goes back (its words to the hub), the receiver told it did not run', { cap, line });
  await w.end();
  const capR = capText(BR.w.capOf(BR.w.starts()[0].pid));
  ok(capR.includes('/goal clear') && !back(BR.w), 'RED CONTROL (no bound behind the clearing, in a copy; the clearing reached its CLI): the message waits for ever');
  await BR.w.end();
});

// ── J9: the goal put back after a person's Stop or remove of the clearing ──
async function goalBackScene(tag, how) {
  const w = start(tag, { env: { STAND_IN_DEAF: '1', CLAUDE_WEBUI_JUMP_STOP_MS: '60000' } });
  await w.up();
  w.send({ type: 'set-goal', goal: 'ship the release' });
  await until(() => w.recs.filter((r) => r.type === 'result').length >= 1 && (recOf(w.meta) || {}).goal === 'ship the release', 8000);
  const ran = await w.running('HOLD-C the deaf turn');
  w.send(frame('now'));
  const cleared = await until(() => !!pr(w) && (recOf(w.meta) || {}).goal === null, 6000);
  if (how === 'stop') w.send({ type: 'control_request', request_id: 'person-stop-goal', request: { subtype: 'interrupt' } });
  else {
    const qc = w.all((r) => r.type === 'queue_changed').pop();
    const item = qc && (qc.items || []).find((x) => x.preview === '/goal clear');
    w.send({ type: 'queue-op', op: 'remove', id: item ? item.id : 'none' });
  }
  const restored = await until(() => (recOf(w.meta) || {}).goal === 'ship the release', 6000);
  return { w, ran, cleared, restored };
}
section('J9 — the goal is put back when a person\'s Stop or remove takes the clearing away before it ran', async (ok) => {
  const [S, R] = await Promise.all([goalBackScene('goal-stop', 'stop'), goalBackScene('goal-remove', 'remove')]);
  ok(S.ran && S.cleared && S.restored && !!back(S.w), 'a person\'s Stop drops the clearing and the jump: the wrapper\'s record of the goal is back (the CLI never cleared it), the jump\'s words back to the hub', { cleared: S.cleared, restored: S.restored });
  ok(R.ran && R.cleared && R.restored, 'a person\'s remove of the clearing from the queue: the record of the goal is back', { cleared: R.cleared, restored: R.restored });
  await Promise.all([S.w.end(), R.w.end()]);
});

// ── J9: the late chunk of a replaced handle; a wrapper for another machine ──
async function lateScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script });
  await w.up();
  const ran = await w.running('LATE- HOLD-L a turn that leaves a writer');
  w.send(frame('kill'));
  await until(() => restarted(w), 10000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  await until(() => /a late \d+-byte chunk of the CLI a jump ended/.test(w.log()) || w.recs.some((r) => r.late_chunk), 9000);
  return { w, ran };
}
section('J9 — a replaced handle\'s late chunk is never read as the new CLI\'s; a wrapper for another machine adverts no level', async (ok) => {
  const [L0, LR] = await Promise.all([lateScene('late'), lateScene('late-red', { script: mut("    if (me !== child && jumpReplaced.has(me)) { log(`a late ${chunk.length}-byte chunk of the CLI a jump ended — not read as the new CLI's`); return; }\n", '', 'no-late-guard') })]);
  ok(L0.ran && restarted(L0.w) && /a late \d+-byte chunk of the CLI a jump ended/.test(L0.w.log()) && !L0.w.recs.some((r) => r.late_chunk), 'the ended CLI\'s orphaned writer wrote after the restart: the chunk is said in the log and never read as the new CLI\'s record');
  await L0.w.end();
  ok(restarted(LR.w) && LR.w.recs.some((r) => r.late_chunk), 'RED CONTROL (no guard on the replaced handle\'s output, in a copy; its new CLI started): the ended CLI\'s late words are read as the new CLI\'s');
  await LR.w.end();
  const r = start('remote', { env: { VIBESPACE_REMOTE_SID: 'remote-leg' } });
  await r.up();
  const caps = (recOf(r.meta) || {}).caps || {};
  r.send(frame('now'));
  await until(() => !!r.rec((x) => x.type === 'peer_result'), 6000);
  const no = r.rec((x) => x.type === 'peer_result');
  ok(!caps.jumpLevels && !!no && no.ok === false && /serves no «now» jump/.test(no.reason || '') && no.text === TEXT, 'a wrapper whose CLI runs on another machine adverts no level and refuses one, its words back (one that the device agent carries serves «now», r18712: test-claude-jump-there)', { caps: caps.jumpLevels, no });
  await r.end();
});

// ── r13983 N5: THE LAST DOOR — the ended CLI's own end read inside the restart opens no road around the message ──
async function endLateScene(tag, { script = undefined } = {}) {
  const hf = path.join(ROOT, tag + '-release');
  const w = start(tag, { script, env: { CLAUDE_WEBUI_JUMP_RESTART_HOLD: hf } });
  await w.up();
  const ran = await w.running('ENDLATE- HOLD-E the long thing');
  w.send(frame('kill'));
  const ownEnd = await until(() => w.recs.some((r) => r.type === 'result' && r.endlate), 6000);   // the ended CLI's own end, read from its pipe in the window
  w.send(person('after its own end', 'm-e'));
  await until(() => w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-e') || w.recs.some((r) => r.type === 'frame_stamp' && r.msg_id === 'm-e'), 4000);
  fs.writeFileSync(hf, 'go');
  await until(() => w.gone() || (w.starts().length >= 2 && capText(w.capOf(w.starts()[1].pid)).some((t) => t === 'after its own end')), 10000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  return { w, ran, st, ownEnd };
}
section('r13983 N5 — a person\'s frame after the ended CLI\'s own end, inside the restart: held behind the message', async (ok) => {
  const [E0, ER] = await Promise.all([endLateScene('endlate'), endLateScene('endlate-red', { script: mut("  if (jumpRestart && opensTurn(o)) { holdFrame(line, o, buffered); return; }", '', 'no-last-door') })]);
  const cap = E0.st[1] ? capText(E0.w.capOf(E0.st[1].pid)) : [];
  const iJ = cap.findIndex((t) => t.includes(HEAD('kill'))), iP = cap.indexOf('after its own end');
  ok(E0.ran && E0.ownEnd && iJ >= 0 && iP > iJ && E0.w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-e'), 'the ended CLI\'s own result was read inside the restart (its turn read as over): the person\'s frame is HELD (its chip said) and reaches the new CLI AFTER the jump\'s message', { iJ, iP, cap });
  await E0.w.end();
  const capR = ER.st[1] ? capText(ER.w.capOf(ER.st[1].pid)) : [];
  const rJ = capR.findIndex((t) => t.includes(HEAD('kill'))), rP = capR.indexOf('after its own end');
  ok(ER.ownEnd && rJ >= 0 && rP >= 0 && rP < rJ, 'RED CONTROL (no restart test at the immediate road, in a copy; its jump ran): the person\'s frame goes AHEAD of the jump\'s message', { rJ, rP });
  await ER.w.end();
});

// ── r13983 N6: A NEW CLI THAT STARTS AND ENDS AT ONCE ──
async function dieScene(tag, { script = undefined } = {}) {
  const w = start(tag, { script, env: { STAND_IN_DIE_ON_RESTART: '1' } });
  await w.up();
  const ran = await w.running('HOLD-X the long thing');
  w.send(frame('kill'));
  await until(() => w.gone(), 10000);
  return { w, ran };
}
section('r13983 N6 — a new CLI that ends before its first word: the message goes back, the receiver told it did not run', async (ok) => {
  const [D0, DR] = await Promise.all([dieScene('die'), dieScene('die-red', { script: mut("  if (jumpAwait) { const q = jumpAwait; jumpAwait = null; jumpBack(q, 'its CLI ended before it ran', 'ended'); }   // r13983 N6: drained, but the CLI never began its turn\n", '', 'no-await') })]);
  const st = D0.w.starts(), cap = st[1] ? capText(D0.w.capOf(st[1].pid)) : [], line = lostLine(D0.w), b = back(D0.w);
  ok(D0.ran && st.length === 2 && cap.some((t) => t.includes(HEAD('kill'))) && !!b && b.text === TEXT && !!line && line.jump.lost === 'ended' && D0.w.gone(), 'the message was drained into the new CLI, which ended before any word of its own: the message goes back (its words to the hub), the receiver told it did not run, the wrapper ends as at any end', { starts: st.length, cap, b, line });
  ok(DR.w.starts().length === 2 && DR.w.gone() && !back(DR.w), 'RED CONTROL (the drained jump not kept until the CLI\'s first word, in a copy; its new CLI got the message): nothing goes back and nothing is said — the message is lost');
});

// ── r13983 N7 / r13987 road (a): the mode as the person had it; a kill that cannot start as the person set it ──
async function modeScene(tag, { script = undefined, asks = true } = {}) {
  const w = start(tag, { script, env: { STAND_IN_ANSWER_CONTROLS: '1' }, args: ['--resume', SID0, '--name', 'jump-leg', '--dangerously-skip-permissions'] });
  await w.up();
  const ran = await w.running('HOLD-M the long thing');
  w.send({ type: 'control_request', request_id: 'r-narrow', request: { subtype: 'set_permission_mode', mode: 'default' } });   // the person narrows the mode
  await until(() => w.recs.some((r) => r.type === 'control_response' && r.response && r.response.request_id === 'r-narrow'), 6000);
  w.send(asks ? killFrame() : frame('kill'));
  await until(() => !!w.rec((r) => r.type === 'peer_result') && (!asks || w.starts().length >= 2 || w.gone()), 8000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  return { w, ran, st };
}
section('r13983 N7 / r13987 road (a) — the notice names the mode that did not come back; no ask rules where the restart needs them: refused', async (ok) => {
  const [M0, MR, MN] = await Promise.all([modeScene('mode'), modeScene('mode-red', { script: mut("  if (typeof RML === 'function' && RML(args, RA(args, convId, relayed.now, entry.jump.asks), personMode)) back.push('mode');   // r13983 N7: the mode did not come back as the person had it\n", '', 'no-mode') }), modeScene('mode-no-asks', { asks: false })]);
  const n = notice(M0.w), a = M0.st[1] ? M0.st[1].argv : [];
  ok(M0.ran && !!n && Array.isArray(n.jump.back) && n.jump.back.includes('mode') && /The permission mode was not carried as it was/.test(n.text) && a.includes('default') && !a.includes('--dangerously-skip-permissions'), 'a start with the skip flag the person narrowed (accepted): the new CLI runs in the narrowed mode without the skip flag — and the notice names «the mode» among what did not survive (the wider mode is no longer offered)', { back: n && n.jump.back, argv: a });
  await M0.w.end();
  const nR = notice(MR.w);
  ok(!!nR && MR.st.length === 2 && !(nR.jump.back || []).includes('mode'), 'RED CONTROL (no mode in the notice, in a copy; its kill ran): the person is never told the wider mode is gone', nR && nR.jump.back);
  await MR.w.end();
  const refused = MN.w.rec((r) => r.type === 'peer_result');
  ok(!!refused && refused.ok === false && /carried no ask rules/.test(refused.reason || '') && refused.text === TEXT && MN.w.starts().length === 1 && !MN.w.gone(), 'r13987 road (a), its fence: a kill frame that carries no ask rules for a restart whose mode changed since its start is REFUSED by name — its words back, nothing ended', refused);
  await MN.w.end();
});

await runSections(SECTIONS, [[0, 1, 2], [3, 4, 5], [6, 7, 8]], ok);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
