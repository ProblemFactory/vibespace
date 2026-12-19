#!/usr/bin/env node
// B-60a0 U4 KILL (主开发 r14060 / r14085 (5); the vendor quotes r14081 R3-R6, lane card-door-in-chat): CODEX's CHAT WRAPPER serves «kill».
// Gate row `test-codex-jump-kill`, fast. The REAL data/bin/codex-chat-wrapper.js over the stand-in app-server, which keeps its THREAD
// across processes (scripts/fixtures/codex-stand-in-app-server.cjs $STAND_IN_STATE_DIR: the queue, the goal, the turn numbers) — no real
// codex in any leg; every red judged by an absence has its POSITIVE control.
//   KILL    the process ended by the one kill road, ONE new one through the ordinary start, the thread resumed with the current settings,
//           the message first; an Active goal PAUSED before the end and the very pause given back once the message's turn began (R5 (b))
//   GOAL    a pause refused ends nothing; a give-back refused is the notice's goal fact; a goal changed meanwhile is never set again; no
//           Active goal is not touched
//   WINDOW  what arrives while the process is replaced waits for the new one (fence 1); the record's last line torn (R4)
//   DOOR    r14144 K1 / r14150: an app-server with no goal door lets the kill go on (the goals switch off: quoted; an older CLI's
//           unknown method: inferred); any other refusal of the read refuses; the ended process's exit is waited on within a bound
//   TWICE   r14151: a turn the kill ended ends ONCE at the reader (its own late completed record writes no second end)
import fs from 'node:fs';
import path from 'node:path';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, read, until, sleep, FROM, TEXT, HEAD, frame, answers, answer, notices, makeStart, anchorOf, runSections } from './lib/codex-jump-legs.mjs';
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
const editAnchor = anchorOf(ok);
const ROOT = scratch('codex-jump-kill');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('codex-jump-kill', REPO);
const WREL = 'data/bin/codex-chat-wrapper.js', WSRC = read(WREL);
const mut = (from, to, tag) => M.write(WREL, editAnchor(WSRC, from, to, WREL), tag);
const idxOf = (w, s) => w.recs.findIndex((r) => JSON.stringify(r).includes(s));
const start = makeStart(ROOT);
const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);
const methods = (w, name) => w.rpc().filter((r) => r.method === name);
void FROM;

// ── KILL (主开发 r14085 (5); r14081 R3-R6) ──
const OBJ = 'finish the report';
async function killScene(tag, { script = undefined, env = {}, person = true, during = null, settle = true } = {}) {
  const state = path.join(ROOT, tag + '-state'); fs.mkdirSync(state, { recursive: true });
  const hold = during ? path.join(ROOT, tag + '-hold') : null;
  const w = start(tag, { script, env: { STAND_IN_STATE_DIR: state, ...(hold ? { CODEX_WEBUI_JUMP_RESTART_HOLD: hold } : {}), ...env } });
  await w.up();
  const ran = await w.running('HOLD-K the long turn the kill ends');
  if (person) {
    w.send({ type: 'chat-input', text: 'HOLD-P2 the person\'s queued row', msgId: 'm-k' });
    await until(() => methods(w, 'thread/queue/add').some((r) => r.params.clientUserMessageId === 'm-k'), 6000);
  }
  w.send(frame('kill'));
  await until(() => !!answer(w) || w.events('peer_message_result').some((x) => x.mode === 'undelivered'), 8000);
  if (during) { await during(w, state); fs.writeFileSync(hold, 'go'); }
  if (settle && answer(w) && answer(w).jump.did === 'killed') await until(() => idxOf(w, 'working on: ' + HEAD('kill')) >= 0 && notices(w).length >= 1 && (!person || idxOf(w, 'working on: HOLD-P2') >= 0), 10000);
  return { w, ran, state };
}
section('KILL — the process ended, ONE new one through the ordinary start, the thread resumed with the current settings, the message first; an Active goal paused before the end and given back once the message ran', async (ok) => {
  const [K0, KR] = await Promise.all([killScene('kill', { env: { STAND_IN_GOAL_ACTIVE: OBJ } }), killScene('kill-red', { env: { STAND_IN_GOAL_ACTIVE: OBJ }, script: mut("  if (!goal || goal.status !== 'active') return null;\n  await request('thread/goal/set', { threadId: meta.threadId, status: 'paused' }, 15000);", "  if (true) return null;\n  await request('thread/goal/set', { threadId: meta.threadId, status: 'paused' }, 15000);", 'no-pause') })]);
  const { w, ran } = K0;
  const p = answer(w), st = w.starts();
  ok(ran && !!p && p.ok === true && p.mode === 'queued' && p.jump.level === 'kill' && p.jump.did === 'killed' && !!p.jump.kill && typeof p.jump.kill.listed === 'number', 'the answer: did «killed», mode queued, what the one kill road listed and ended', p);
  ok(st.length === 2 && JSON.stringify(st[1].argv) === JSON.stringify(st[0].argv) && st[1].cwd === st[0].cwd && w.events('jump_restart').length === 1, 'FENCES 1 + 5: ONE new process, through the ordinary start — the same program, arguments and folder', st.map((s) => ({ argv: s.argv.length, cwd: s.cwd })));
  const r1 = w.rpc(st[0].pid), iP = r1.findIndex((r) => r.method === 'thread/goal/set' && r.params.status === 'paused'), iA = r1.findIndex((r) => r.method === 'thread/queue/add' && String(r.params.clientUserMessageId).startsWith('jump-'));
  ok(iP >= 0 && iA > iP && !r1.some((r) => r.method === 'turn/interrupt'), 'R5 (b): the Active goal PAUSED on the old process first, before the message was queued; no interrupt (the process ends)', { iP, iA });
  const r2 = st[1] ? w.rpc(st[1].pid) : [], ts = r1.find((r) => r.method === 'thread/start'), rs = r2.find((r) => r.method === 'thread/resume');
  ok(!!ts && !!rs && rs.params.threadId === 'th-stand-in' && rs.params.approvalPolicy === ts.params.approvalPolicy && JSON.stringify(rs.params.sandbox) === JSON.stringify(ts.params.sandbox) && rs.params.cwd === ts.params.cwd && r2[0] && r2[0].method === 'initialize', 'the new process: initialize, then thread/resume of the same thread with the CURRENT settings — the permission and the folder as they were, never wider', { start: ts && ts.params, resume: rs && rs.params });
  const ev = w.evs(), iJ = ev.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), iG = ev.findIndex((e) => e.ev === 'goal' && e.status === 'active'), iGT = ev.findIndex((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text));
  ok(iJ >= 0 && iG > iJ && (iGT < 0 || iGT > iJ), 'R5 (b): the resume continued no goal before the message — its turn began first, THEN the pause this act made was given back (on a busy thread: no goal turn)', { iJ, iG, iGT });
  const n = notices(w), ab = w.events('turn_aborted')[0];
  ok(n.length === 1 && n[0].jump.level === 'kill' && n[0].jump.cliName === 'Codex' && !n[0].jump.back && /^Jumped — alpha · crew ended the Codex process \(the last resort\)/.test(n[0].text) && !!ab && !!ab.jump && ab.jump.level === 'kill', 'ONE notice once its facts were known (the goal given back: no goal fact); the killed turn\'s made-up end names the jump (fence 3; the page and the hub read it)', { n, ab });
  ok(idxOf(w, 'working on: HOLD-P2') > idxOf(w, 'working on: ' + HEAD('kill')), 'the person\'s queued row kept — it runs after the message (the queue outlived the process)');
  { const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
    const { CodexMessageManager } = req(path.join(REPO, 'src/codex-message-manager.js'));
    const mm = new CodexMessageManager('cx-kill-' + Math.random().toString(36).slice(2)); for (const r of w.recs.filter((x) => x && x.payload && x.type !== '_stdin_ack')) { try { mm.processLive(r); } catch { } }   // the records the wrapper wrote (never its stdin acks)
    ok(!mm.messages.some((m) => m.noticeKind === 'unknown-record' || m.noticeKind === 'unknown-fields') && mm.messages.filter((m) => m.status === 'interrupted').length === 0 && mm.messages.filter((m) => m.noticeKind === 'jump').length === 1, 'the page over this run\'s own records: ONE jump notice, no «Interrupted» for the killed turn, and the restart\'s record draws no «unknown record»', mm.messages.filter((m) => m.noticeKind).map((m) => m.noticeKind)); }
  await w.end();
  const ev2 = KR.w.evs(), jR = ev2.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), gR = ev2.findIndex((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text));
  ok(gR >= 0 && (jR < 0 || gR < jR), 'RED CONTROL (no pause, in a copy): the resume continues the Active goal FIRST — a goal turn before the message that jumped', { gR, jR });
  await KR.w.end();
});
section('KILL — the goal\'s roads: a pause refused ends nothing; a give-back refused is the notice\'s goal fact; a goal changed meanwhile is never set again; no Active goal is not touched', async (ok) => {
  const [GA, GAR, GB, GC, GCR, GD] = await Promise.all([
    killScene('goal-pause-refused', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_REFUSE: 'paused' } }),
    killScene('goal-pause-refused-red', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_REFUSE: 'paused' }, script: mut("    catch (e) { refuse(`its running goal could not be paused before its process was ended (${(e && e.message) || 'error'}) — nothing was ended`); return; }", '    catch (e) { }', 'pause-unread') }),
    killScene('goal-back-refused', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_REFUSE: 'active' } }),
    killScene('goal-changed', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_CHANGE_AT_RESUME: 'another objective' } }),
    killScene('goal-changed-red', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_CHANGE_AT_RESUME: 'another objective' }, script: mut("    if (!goal || goal.status !== 'paused' || String(goal.objective || '') !== p.objective) { log('jump kill: the goal changed since the pause this act made — it is not set again'); return; }", '', 'restore-unread') }),
    killScene('goal-none', { person: false })]);
  const ra = GA.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  ok(!!ra && /could not be paused/.test(ra.reason) && /nothing was ended/.test(ra.reason) && ra.text === TEXT && GA.w.starts().length === 1 && !methods(GA.w, 'thread/queue/add').some((r) => String(r.params.clientUserMessageId).startsWith('jump-')), 'a pause REFUSED: the kill does not go on — refused by name, its words back, nothing queued, nothing ended (one process)', ra);
  await GA.w.end();
  ok(GAR.w.starts().length === 2, 'RED CONTROL (the refusal unread, in a copy): the process is ended anyway — the resume will continue the goal first');
  await GAR.w.end();
  const nb = notices(GB.w)[0];
  ok(!!nb && JSON.stringify(nb.jump.back) === JSON.stringify(['goal-paused']) && nb.text.includes('The running goal was paused for the message and could not be set going again — resume it to go on with it.'), 'the give-back REFUSED: the notice says so in its goal fact, with words true of a pause (the new sentence)', nb);
  await GB.w.end();
  const r2c = GC.w.starts()[1] ? GC.w.rpc(GC.w.starts()[1].pid) : [];
  ok(GC.w.starts().length === 2 && !r2c.some((r) => r.method === 'thread/goal/set'), 'a goal the person changed while the process was replaced is NEVER set again (read first: not the pause this act made)', r2c.map((r) => r.method));
  await GC.w.end();
  const r2cr = GCR.w.starts()[1] ? GCR.w.rpc(GCR.w.starts()[1].pid) : [];
  ok(r2cr.some((r) => r.method === 'thread/goal/set' && r.params.status === 'active'), 'RED CONTROL (the give-back unread, in a copy): the person\'s changed goal is set going again by the product');
  await GCR.w.end();
  const all = [...GD.w.rpc(GD.w.starts()[0] && GD.w.starts()[0].pid), ...(GD.w.starts()[1] ? GD.w.rpc(GD.w.starts()[1].pid) : [])];
  ok(GD.w.starts().length === 2 && !all.some((r) => r.method === 'thread/goal/set'), 'no Active goal: the goal is not touched (no set on either process)');
  await GD.w.end();
});
section('KILL — the window: what arrives while the process is replaced waits for the new one (one start, one child); the record\'s last line torn (R4: the notice promises nothing of it)', async (ok) => {
  const during = async (w, state) => {
    await until(() => w.starts().length === 1 && answer(w) && answer(w).jump.did === 'killed', 4000);
    w.send({ type: 'chat-input', text: 'P-window the person\'s message, typed meanwhile', msgId: 'm-win' });
    w.send(frame('now', TEXT + ' (second)', { jumpId: 'agent-groups:g-00000001:gm-2' }));
    await sleep(150);   // the frames arrive inside the window by fact: the restart is held until the file exists
    const ro = path.join(state, 'rollout.jsonl');
    try { const b = fs.readFileSync(ro); fs.writeFileSync(ro, b.subarray(0, Math.max(0, b.length - 6))); } catch { }   // R4: the last line torn
  };
  const [W0, WR] = await Promise.all([killScene('window', { person: false, during, env: { STAND_IN_ROLLOUT: '1' } }), killScene('window-red', { person: false, during, env: { STAND_IN_ROLLOUT: '1' }, script: mut('    if (jumpRestart && jumpRestart.old === me) { jumpRestartExited(me); return; }   // B-60a0 U4: a jump\'s kill owns this exit — one new process follows\n', '', 'exit-unowned') })]);
  const { w } = W0;
  await until(() => idxOf(w, 'working on: P-window') >= 0 && answers(w).filter((x) => x.jump).length >= 2, 8000);
  const ps = answers(w).filter((x) => x.jump), rsm = w.evs().find((e) => e.ev === 'resume');
  ok(w.starts().length === 2 && ps.length === 2 && ps[1].jump.did === 'ran' && idxOf(w, 'working on: P-window') > idxOf(w, 'working on: ' + HEAD('kill')), 'FENCE 1: ONE new process — the person\'s message and a second jump that arrived meanwhile waited for it, then went behind the message (the second: «ran», nothing more to stop)', { starts: w.starts().length, ps: ps.map((x) => x.jump) });
  ok(!!rsm && rsm.torn === 1 && idxOf(w, 'working on: ' + HEAD('kill')) >= 0 && !/record|history/i.test((notices(w)[0] || {}).text || ''), 'R4: the record\'s last line torn while the process was replaced — the resume skipped it (the source\'s reader), the message ran, and the notice promises nothing of the record', { rsm, n: notices(w)[0] });
  await w.end();
  await until(() => WR.w.gone(), 4000);
  ok(WR.w.starts().length === 1 && WR.w.gone(), 'RED CONTROL (the kill\'s exit taken as the wrapper\'s end, in a copy): no new process — the conversation ends with the process the jump ended');
  await WR.w.end();
});

section('DOOR — r14144 K1 / r14150: no goal door lets the kill go on (the goals switch off: quoted; an older CLI\'s unknown method: inferred); any other refusal of the read refuses; the exit waited on within a bound', async (ok) => {
  const noKill = "  const k = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: true, cut: false };";
  const [D1, D2, D3, D4, D4R, DR, DG, DX, DXR] = await Promise.all([
    killScene('door-none', { person: false, env: { STAND_IN_GOAL_DOOR: 'none' } }),
    killScene('door-variant', { person: false, env: { STAND_IN_GOAL_DOOR: 'variant' } }),
    killScene('door-named', { person: false, env: { STAND_IN_GOAL_DOOR: 'named' } }),
    killScene('door-disabled', { person: false, env: { STAND_IN_GOAL_DOOR: 'disabled' } }),
    killScene('door-disabled-red', { person: false, env: { STAND_IN_GOAL_DOOR: 'disabled' }, script: mut("(/goals feature is disabled/i.test(w) || (/^Invalid request: /.test(w)", "((/^Invalid request: /.test(w)", 'switch-unread') }),
    killScene('door-red', { person: false, env: { STAND_IN_GOAL_DOOR: 'variant' }, script: mut("const noGoalDoor = (e) => { if (!e) return false; const w = String(e.message || ''); return e.rpcCode === -32601 || (e.rpcCode === -32600 && (/goals feature is disabled/i.test(w) || (/^Invalid request: /.test(w) && (/unknown variant/i.test(w) || w.includes('thread/goal/get'))))); };", 'const noGoalDoor = (e) => false;', 'door-unread') }),
    killScene('door-get-refused', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_REFUSE: 'thread/goal/get' } }),
    killScene('no-exit', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '400' }, script: M.write(WREL, [['  const k = JK.killWithDescendants(old, { PI, log });', noKill], ['  try { old.stdin.destroy(); } catch { }', '  ']].reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), 'no-kill') }),   // its input left open: it lives on
    killScene('no-exit-red', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '400' }, script: M.write(WREL, [['  rr.exitBound = setTimeout(() => { jumpRestartNoExit(rr); }, JUMP_EXIT_BOUND_MS);   // r14144: an exit that never comes ends the act by its failure road', '  rr.exitBound = setTimeout(() => { }, JUMP_EXIT_BOUND_MS);'], ['  const k = JK.killWithDescendants(old, { PI, log });', noKill], ['  try { old.stdin.destroy(); } catch { }', '  ']].reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), 'no-exit-unbound') })]);
  for (const [D, what] of [[D1, '-32601 «Method not found» (kept, never the ground)'], [D2, 'the -32600 «unknown variant» (inferred)'], [D3, 'a -32600 «Invalid request» naming the method (inferred)'], [D4, 'the -32600 «goals feature is disabled» (QUOTED at rust-v0.177.3)']]) {
    const p = answer(D.w), r1 = D.w.rpc(D.w.starts()[0] && D.w.starts()[0].pid);
    ok(!!p && p.jump.did === 'killed' && D.w.starts().length === 2 && !r1.some((r) => r.method === 'thread/goal/set'), `no goal door (${what}): nothing to pause — the kill goes on, one new process, no goal set`, p);
    await D.w.end();
  }
  const r4 = D4R.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  ok(!!r4 && /could not be paused/.test(r4.reason) && D4R.w.starts().length === 1, 'RED CONTROL (the goals switch\'s words unread, in a copy): on a CLI whose goals switch is off «kill» is refused every time — for a goal that cannot be Active', r4);
  await D4R.w.end();
  const rr = DR.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  ok(!!rr && /could not be paused/.test(rr.reason) && DR.w.starts().length === 1, 'RED CONTROL (every failure of the read taken as a refusal, in a copy): on an app-server with no goal door «kill» is refused every time, in words that are false', rr);
  await DR.w.end();
  const rg = DG.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  ok(!!rg && /could not be paused/.test(rg.reason) && DG.w.starts().length === 1, 'any OTHER failure of the read refuses as built — nothing ended', rg);
  await DG.w.end();
  await until(() => DX.w.gone(), 6000);
  const tf = DX.w.events('task_failed').find((x) => /did not exit within 400 ms/.test(String(x.error || '')));
  ok(DX.w.gone() && !!tf && DX.w.starts().length === 1 && DX.w.events('jump_result').some((x) => x.did === 'kept'), 'r14144: an exit that never comes (the kill road a no-op, in a copy) — the act ends by its failure road within the bound: the frames released, the row said kept, the wrapper ends; never a second process beside the first', { tf, starts: DX.w.starts().length });
  await DX.w.end();
  await sleep(1500);
  ok(!DXR.w.gone() && !DXR.w.events('task_failed').length, 'RED CONTROL (no bound, in a copy): the wrapper waits on an exit that does not come — every frame of a person held for ever');
  await DXR.w.end();
});

section('TWICE — r14151: a turn the kill ended ends ONCE at the reader: the ended process\'s own completed record read AFTER the made-up end writes no second end', async (ok) => {
  // the made-up end placed at once (in a copy: the kill road a no-op, the made-up end right after it), so the ended process's OWN completed
  // record of the same turn (its turn ends by itself at 600 ms; its input left open so it lives to say it) is read after it — the order a
  // pipe read past the exit gives
  const earlyEnd = '  const k = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: true, cut: false }; jumpEndKilledTurn(meant);';
  const scene = async (tag, extra) => {
    const state = path.join(ROOT, tag + '-state'); fs.mkdirSync(state, { recursive: true });
    const w = start(tag, { env: { STAND_IN_STATE_DIR: state, CODEX_WEBUI_JUMP_EXIT_MS: '4000' }, script: M.write(WREL, [['  const k = JK.killWithDescendants(old, { PI, log });', earlyEnd], ['  try { old.stdin.destroy(); } catch { }', '  '], ...extra].reduce((t2, [a2, b2]) => editAnchor(t2, a2, b2, WREL), WSRC), tag) });
    await w.up();
    const ran = await w.running('HOLDMS-600- the turn the kill ends, which ends by itself too');
    w.send(frame('kill'));
    await until(() => w.events('turn_aborted').length >= 1, 4000);
    await until(() => w.log().includes(`turn/completed for `) || w.events('task_complete').length >= 1, 3000);   // its own completed record read (an event, not a sleep)
    return { w, ran };
  };
  const GUARD_LINE = "    { const kd = params?.turn?.id || params?.turnId || null; if (kd && jumpKilledTurns.has(kd)) { log(`turn/completed for ${kd} read after the kill's made-up end — no second end record (r14151)`); return; } }   // B-60a0 U4: a turn the kill ended ends ONCE";
  const [T0, TR] = await Promise.all([scene('twice', []), scene('twice-red', [[GUARD_LINE + '\n', '']])]);
  // the KILLED turn's ends only: in the copy the old process lives on, and its queue starts the jump's message by itself — that turn's own
  // end (its own id) is another turn's; the killed turn's made-up end names it, a second end of it carries its id or none (the made-up end
  // cleared the running turn)
  const ends = (w) => { const ab = w.events('turn_aborted').find((x) => x.jump && x.jump.level === 'kill'); const meant = ab ? ab.turn_id : undefined; return [...w.events('turn_aborted'), ...w.events('task_complete'), ...w.events('task_failed')].filter((x) => x.turn_id === meant || x.turn_id == null).length; };
  ok(T0.ran && ends(T0.w) === 1 && T0.w.events('turn_aborted')[0].jump && T0.w.events('turn_aborted')[0].jump.level === 'kill' && T0.w.log().includes('no second end record'), 'ONE end at the reader: the made-up end (named the kill\'s), and the ended process\'s own completed record of the same turn writes none — the delivery\'s turn count and the pool\'s evaluation see one end', { ends: ends(T0.w) });
  await T0.w.end();
  ok(ends(TR.w) === 2, 'RED CONTROL (the guard removed, in a copy): the same turn ends TWICE at the reader — a second end for the pool\'s evaluation and the delivery\'s turn count', { ends: ends(TR.w) });
  await TR.w.end();
});

await runSections(SECTIONS, [[0, 2, 4], [1, 3]], ok);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
