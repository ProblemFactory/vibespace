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
//   PROOF   B-60a0 U5 (r14361 / r14363): the kill proves its row on the new process — row lost, pause lost, both, the list refused, the
//           drain in flight (the stand-in's own switches); each red by construction
//   PROOF 2 r14364 (round 343): a turn that showed nothing is no proof; the frames held through the drain's chance; the roads after a
//           restart that had no leg (the not-read kept road, «left, it ran» only where the proof held the row, the live notice)
//   PROOF 3 r14389: the restart watch is its act's own (a first kill's end, still waiting when a second kill restarts)
import fs from 'node:fs';
import path from 'node:path';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, read, until as untilFact, sleep, FROM, TEXT, HEAD, frame, answers, answer, notices, makeStart, anchorOf, runSections, recOf, lines, alive, hold as holdPids } from './lib/codex-jump-legs.mjs';
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
const editAnchor = anchorOf(ok);
const ROOT = scratch('codex-jump-kill');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('codex-jump-kill', REPO);
const WREL = 'data/bin/codex-chat-wrapper.js', WSRC = read(WREL);
const mut = (from, to, tag) => M.write(WREL, editAnchor(WSRC, from, to, WREL), tag);
const idxOf = (w, s) => w.recs.findIndex((r) => JSON.stringify(r).includes(s));
const start0 = makeStart(ROOT);
// r14570: every wrapper a scene starts — a frame a leg wrote that met no reader is said BY NAME at the end where no leg of its own said it
const ALL = [];
const start = (...a) => { const w = start0(...a); w.unformed = []; ALL.push(w); return w; };   // r14630 (a): what a scene's start did not form, said by name at the end
const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);
const methods = (w, name) => w.rpc().filter((r) => r.method === name);
// r14323 THE LAW OF A LEG: a leg judges a fact or an order, never a wall-clock window a loaded machine can move. Every wait below waits for a
// FACT under this ONE ceiling, whose only work is to end a hung scene (well above any load); no leg sets a window of its own.
const HUNG_MS = 30000;
// r14323: a wait that reaches the ceiling is SAID under the suite's count (where it stands in this file), so a wait for a fact that never
// comes — in a green scene too — is found and cured, never left to burn the ceiling
const WAITED_OUT = [];
const until = async (fn, ms) => { const at = (new Error().stack.split('\n')[2] || '').match(/:(\d+):\d+\)?$/); const r = await untilFact(fn, ms); if (!r) WAITED_OUT.push(at ? 'line ' + at[1] : 'a wait'); return r; };   // the caller's line read BEFORE the wait (no path printed)
// r14323 (1): UNDER A RED LEG the scene says which side did not act — its wrapper's log tail, its stand-in's events (each start, each turn
// begun, each goal set, each resume) and what each of its processes was asked, bounded; scratch paths only (the suite's folder said as
// <scratch>), no line naming a home, no address
const TAIL = 30;
const said = (s) => String(s).split(ROOT).join('<scratch>').replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '<address>').slice(0, 300);
const HOMELY = /\/home\/|\/Users\/|\/root\//;
function sceneSays(w) {
  const log = w.log().split('\n').filter(Boolean);
  const evs = lines(path.join(w.d, 'argv.jsonl')).filter((x) => x && x.pid).map((x) => (x.ev ? x : { pid: x.pid, start: true }));
  const out = [`── the scene «${path.basename(w.d)}» under a red leg: its wrapper's log, the last ${Math.min(TAIL, log.length)} of ${log.length} lines ──`, ...log.slice(-TAIL).map((l) => '    ' + l),
    `── its stand-in's events, the last ${Math.min(TAIL, evs.length)} of ${evs.length} ──`, ...evs.slice(-TAIL).map((e) => '    ' + JSON.stringify(e))];
  if (w.inputLost && w.inputLost.length) out.push(`── what a leg wrote to it that met no reader (r14570): ${JSON.stringify(w.inputLost)}`);
  for (const s of w.starts()) {
    const asked = w.rpc(s.pid).map((r) => { const q = r.params || {}; const k = q.clientUserMessageId || q.queuedSubmissionId || q.status || ''; return r.method + (k ? ' ' + k : ''); });
    out.push(`── what its process ${s.pid} was asked, the last ${Math.min(TAIL, asked.length)} of ${asked.length} ──`, ...asked.slice(-TAIL).map((a) => '    ' + a));
  }
  return out;
}
const okw = (ok, ws, c, n, e) => { ok(c, n, e); if (!c && ok.note) for (const w of [].concat(ws).filter(Boolean)) for (const l of sceneSays(w).map(said)) if (!HOMELY.test(l)) ok.note(l); };
void FROM;

// ── KILL (主开发 r14085 (5); r14081 R3-R6) ──
const OBJ = 'finish the report';
async function killScene(tag, { script = undefined, env = {}, person = true, during = null, settle = true, before = null, inTurn = null } = {}) {
  const state = path.join(ROOT, tag + '-state'); fs.mkdirSync(state, { recursive: true });
  const hold = during ? path.join(ROOT, tag + '-hold') : null;
  const w = start(tag, { script, env: { STAND_IN_STATE_DIR: state, ...(hold ? { CODEX_WEBUI_JUMP_RESTART_HOLD: hold } : {}), ...env } });
  if (!(await w.up())) w.unformed.push('the wrapper never held its thread within the helper\'s 8 s (its up)');   // r14630 (a)
  if (before) await before(w);   // r14198 F4.3: what the person changed mid-session, before the turn the kill ends
  const ran = await w.running('HOLD-K the long turn the kill ends');
  if (!ran) w.unformed.push('the turn the kill ends never ran within the helper\'s 8 s (its running)');   // r14630 (a)
  if (person) {
    w.send({ type: 'chat-input', text: 'HOLD-P2 the person\'s queued row', msgId: 'm-k' });
    await until(() => methods(w, 'thread/queue/add').some((r) => r.params.clientUserMessageId === 'm-k'), HUNG_MS);
  }
  if (inTurn) await inTurn(w);   // r17094: what the person picks while the turn the kill ends still runs
  w.send(frame('kill'));
  await until(() => answers(w).length >= 1, HUNG_MS);   // r14324: the kill frame's answer WHATEVER it is (a refused add answers {ok: false} with no jump and no mode) — no other peer frame goes before it
  if (during) { await during(w, state); fs.writeFileSync(hold, 'go'); }
  // r14198 F4.6 / r14630 (b): THE REPLACEMENT's pid is held for the end — once the side file names the SECOND start's pid, never the old,
  // dead one; watched in the background by fact (a scene with no new process — a failure road, the wrapper gone — holds nothing)
  if (answer(w) && answer(w).jump.did === 'killed') untilFact(() => { const m2 = recOf(w.meta) || {}; return w.gone() || (w.starts().length >= 2 && m2.childPid > 1 && m2.childPid === w.starts()[1].pid); }, HUNG_MS).then(() => { const m2 = recOf(w.meta) || {}; if (!w.gone() && w.starts()[1] && m2.childPid > 1 && m2.childPid === w.starts()[1].pid) holdPids(w.k.pid, m2.childPid); });
  if (settle && answer(w) && answer(w).jump.did === 'killed') await until(() => w.gone() || (idxOf(w, 'working on: ' + HEAD('kill')) >= 0 && notices(w).length >= 1 && (!person || idxOf(w, 'working on: HOLD-P2') >= 0)), HUNG_MS);   // r14323 (2): the message's own turn after the restart, by FACT (or the wrapper gone: nothing more comes)
  return { w, ran, state };
}
// r14480 (a): THE SCENES ARE BOUND TO THEIR NAMES BY KEY — one table, a name and its scene, never the position in two lists; a leg that
// asks a name the table does not hold fails BY THAT NAME (the slip of r14479 cannot repeat)
async function scenes(table) {
  const names = Object.keys(table);
  const got = await Promise.all(names.map((n) => table[n]));
  const byName = Object.fromEntries(names.map((n, i) => [n, got[i]]));
  return new Proxy(byName, { get: (o, k) => { if (typeof k === 'string' && k !== 'then' && !Object.prototype.hasOwnProperty.call(o, k)) throw new Error(`NO SCENE NAMED «${k}» in this table (its names: ${names.join(', ')})`); return o[k]; } });
}
section('KILL — the process ended, ONE new one through the ordinary start, the thread resumed with the current settings, the message first; an Active goal paused before the end and given back once the message ran', async (ok) => {
  const { K0, KR } = await scenes({K0: killScene('kill', { env: { STAND_IN_GOAL_ACTIVE: OBJ } }), KR: killScene('kill-red', { env: { STAND_IN_GOAL_ACTIVE: OBJ }, script: mut("  if (!meta.goal || meta.goalStatus !== 'active') return null;\n", '  if (true) return null;\n', 'no-pause') })});
  const { w, ran } = K0;
  const p = answer(w), st = w.starts();
  okw(ok, w, ran && !!p && p.ok === true && p.mode === 'queued' && p.jump.level === 'kill' && p.jump.did === 'killed' && !!p.jump.kill && typeof p.jump.kill.listed === 'number' && ['ended', 'stale', 'unknown', 'refused'].every((k) => typeof p.jump.kill[k] === 'number') && /it started listed, \d+ ended by identity, \d+ gone or another process at the act, \d+ not judged, \d+ not ours to signal/.test(w.log()), 'the answer: did «killed», mode queued, what the one kill road listed and ended — and (r14301 (3)) its stale, unknown and refused, in the answer and the log line', { kill: p.jump.kill });
  okw(ok, w, st.length === 2 && JSON.stringify(st[1].argv) === JSON.stringify(st[0].argv) && st[1].cwd === st[0].cwd && w.events('jump_restart').length === 1, 'FENCES 1 + 5: ONE new process, through the ordinary start — the same program, arguments and folder', st.map((s) => ({ argv: s.argv.length, cwd: s.cwd })));
  const r1 = w.rpc(st[0].pid), iP = r1.findIndex((r) => r.method === 'thread/goal/set' && r.params.status === 'paused'), iA = r1.findIndex((r) => r.method === 'thread/queue/add' && String(r.params.clientUserMessageId).startsWith('jump-'));
  okw(ok, w, iP >= 0 && iA > iP && !r1.some((r) => r.method === 'turn/interrupt'), 'R5 (b): the Active goal PAUSED on the old process first, before the message was queued; no interrupt (the process ends)', { iP, iA });
  const r2 = st[1] ? w.rpc(st[1].pid) : [], ts = r1.find((r) => r.method === 'thread/start'), rs = r2.find((r) => r.method === 'thread/resume');
  // (a new thread is asked for read-only and told its mode behind the answer: what it ran in is the mode it was told last)
  const ranIn = r1.filter((r) => r.method === 'thread/settings/update' && r.params.sandboxPolicy).at(-1), WORD = { readOnly: 'read-only', workspaceWrite: 'workspace-write', dangerFullAccess: 'danger-full-access' };
  okw(ok, w, !!ts && !!rs && rs.params.threadId === 'th-stand-in' && ts.params.sandbox === 'read-only' && !!ranIn && rs.params.approvalPolicy === ranIn.params.approvalPolicy && !!rs.params.sandbox && rs.params.sandbox === WORD[ranIn.params.sandboxPolicy.type] && rs.params.cwd === ts.params.cwd && r2[0] && r2[0].method === 'initialize', 'the new process: initialize, then thread/resume of the same thread with the CURRENT settings — the permission and the folder as they were, never wider', { start: ts && ts.params, resume: rs && rs.params });
  const ev = w.evs(), iJ = ev.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), iG = ev.findIndex((e) => e.ev === 'goal' && e.status === 'active'), iGT = ev.findIndex((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text));
  okw(ok, w, iJ >= 0 && iG > iJ && (iGT < 0 || iGT > iJ), 'R5 (b): the resume continued no goal before the message — its turn began first, THEN the pause this act made was given back (on a busy thread: no goal turn)', { iJ, iG, iGT });
  const n = notices(w), ab = w.events('turn_aborted')[0];
  okw(ok, w, n.length === 1 && n[0].jump.level === 'kill' && n[0].jump.cliName === 'Codex' && !n[0].jump.back && /^Jumped — alpha · crew ended the Codex process \(the last resort\)/.test(n[0].text) && !!ab && !!ab.jump && ab.jump.level === 'kill', 'ONE notice once its facts were known (the goal given back: no goal fact); the killed turn\'s made-up end names the jump (fence 3; the page and the hub read it)', { n, ab });
  okw(ok, w, idxOf(w, 'working on: HOLD-P2') > idxOf(w, 'working on: ' + HEAD('kill')), 'the person\'s queued row kept — it runs after the message (the queue outlived the process)');
  { const { createRequire } = await import('node:module'); const req = createRequire(import.meta.url);
    const { CodexMessageManager } = req(path.join(REPO, 'src/codex-message-manager.js'));
    const mm = new CodexMessageManager('cx-kill-' + Math.random().toString(36).slice(2)); for (const r of w.recs.filter((x) => x && x.payload && x.type !== '_stdin_ack')) { try { mm.processLive(r); } catch { } }   // the records the wrapper wrote (never its stdin acks)
    okw(ok, w, !mm.messages.some((m) => m.noticeKind === 'unknown-record' || m.noticeKind === 'unknown-fields') && mm.messages.filter((m) => m.status === 'interrupted').length === 0 && mm.messages.filter((m) => m.noticeKind === 'jump').length === 1, 'the page over this run\'s own records: ONE jump notice, no «Interrupted» for the killed turn, and the restart\'s record draws no «unknown record»', mm.messages.filter((m) => m.noticeKind).map((m) => m.noticeKind)); }
  await w.end();
  const ev2 = KR.w.evs(), jR = ev2.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), gR = ev2.findIndex((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text));
  okw(ok, KR.w, gR >= 0 && (jR < 0 || gR < jR), 'RED CONTROL (no pause, in a copy): the resume continues the Active goal FIRST — a goal turn before the message that jumped', { gR, jR });
  await KR.w.end();
});
section('KILL — the goal\'s roads: a pause refused ends nothing; a give-back refused is the notice\'s goal fact; a goal changed meanwhile is never set again; no Active goal is not touched', async (ok) => {
  const { GA, GAR, GB, GC, GCR, GD, GDR } = await scenes({
    GA: killScene('goal-pause-refused', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_REFUSE: 'paused' } }),
    GAR: killScene('goal-pause-refused-red', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_REFUSE: 'paused' }, script: mut("    catch (e) { refuse(`its running goal could not be paused before its process was ended (${(e && e.message) || 'error'}) — nothing was ended`); return; }", '    catch (e) { }', 'pause-unread') }),
    GB: killScene('goal-back-refused', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_REFUSE: 'active' } }),
    GC: killScene('goal-changed', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_CHANGE_AT_RESUME: 'another objective' } }),
    GCR: killScene('goal-changed-red', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_GOAL_CHANGE_AT_RESUME: 'another objective' }, script: mut("      if (!stillOurs(p)) { log('jump kill: the goal changed since the pause this act made — it is not set again'); return false; }\n", '', 'restore-unread') }),
    GD: killScene('goal-none', { person: false, env: { STAND_IN_REFUSE_ONCE: 'thread/goal/get' } }),
    GDR: killScene('goal-none-red', { person: false, env: { STAND_IN_REFUSE_ONCE: 'thread/goal/get' }, script: mut('stood = () => `${meta.goal || null} ${meta.goalStatus || null}`', 'stood = () => `${meta.goal} ${meta.goalStatus}`', 'none-is-news') })});
  const ra = GA.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  okw(ok, GA.w, !!ra && /could not be paused/.test(ra.reason) && /nothing was ended/.test(ra.reason) && ra.text === TEXT && GA.w.starts().length === 1 && !methods(GA.w, 'thread/queue/add').some((r) => String(r.params.clientUserMessageId).startsWith('jump-')), 'a pause REFUSED: the kill does not go on — refused by name, its words back, nothing queued, nothing ended (one process)', ra);
  await GA.w.end();
  okw(ok, GAR.w, GAR.w.starts().length === 2, 'RED CONTROL (the refusal unread, in a copy): the process is ended anyway — the resume will continue the goal first');
  await GAR.w.end();
  const nb = notices(GB.w)[0];
  okw(ok, GB.w, !!nb && JSON.stringify(nb.jump.back) === JSON.stringify(['goal-paused']) && nb.text.includes('The running goal was paused for the message and could not be set going again — resume it to go on with it.'), 'the give-back REFUSED: the notice says so in its goal fact, with words true of a pause (the new sentence)', nb);
  await GB.w.end();
  const r2c = GC.w.starts()[1] ? GC.w.rpc(GC.w.starts()[1].pid) : [];
  okw(ok, GC.w, GC.w.starts().length === 2 && !r2c.some((r) => r.method === 'thread/goal/set'), 'a goal the person changed while the process was replaced is NEVER set again (read first: not the pause this act made)', r2c.map((r) => r.method));
  await GC.w.end();
  const r2cr = GCR.w.starts()[1] ? GCR.w.rpc(GCR.w.starts()[1].pid) : [];
  okw(ok, GCR.w, r2cr.some((r) => r.method === 'thread/goal/set' && r.params.status === 'active'), 'RED CONTROL (the give-back unread, in a copy): the person\'s changed goal is set going again by the product');
  await GCR.w.end();
  const all = [...GD.w.rpc(GD.w.starts()[0] && GD.w.starts()[0].pid), ...(GD.w.starts()[1] ? GD.w.rpc(GD.w.starts()[1].pid) : [])];
  okw(ok, GD.w, GD.w.starts().length === 2 && !all.some((r) => r.method === 'thread/goal/set'), 'no Active goal: the goal is not touched (no set on either process)');
  okw(ok, [GD.w, GDR.w], !GD.w.events('goal_cleared').length && GDR.w.events('goal_cleared').length === 1, 'a conversation that never had a goal, and whose first question about one was not answered: the question before the kill draws no «Goal cleared»; RED CONTROL (nothing read yet taken for news, in a copy): it does', [GD.w.events('goal_cleared').length, GDR.w.events('goal_cleared').length]);
  await GD.w.end(); await GDR.w.end();
});
section('KILL — the window: what arrives while the process is replaced waits for the new one (one start, one child); the record\'s last line torn (R4: the notice promises nothing of it)', async (ok) => {
  // r14561 / r14570: THE SHARED PART WRITES ONLY TO A WRAPPER STILL TO READ IT, BY CONSTRUCTION — after the kill's answer it waits for the
  // FACT of its road: the product's own act on the old process's exit (the killed turn's made-up end, turn_aborted with level kill, written
  // by jumpRestartExited — the suite's hold file then keeps the wrapper until this returns) → the frames go «meanwhile»; or the wrapper
  // ENDED (the red copy's road: the kill's exit taken as its end — that end IS its scene, nothing is written to it). Neither: NOT FORMED
  const killedEnd = (w) => w.events('turn_aborted').some((p) => p.jump && p.jump.level === 'kill');
  const during = async (w, state) => {
    await until(() => w.starts().length === 1 && answer(w) && answer(w).jump.did === 'killed', HUNG_MS);
    await until(() => w.gone() || killedEnd(w), HUNG_MS);
    w.road = w.gone() ? 'ended' : killedEnd(w) ? 'held' : null;
    if (w.road !== 'held') return;
    w.send({ type: 'chat-input', text: 'P-window the person\'s message, typed meanwhile', msgId: 'm-win' });
    w.send(frame('now', TEXT + ' (second)', { jumpId: 'agent-groups:g-00000001:gm-2' }));
    await until(() => w.gone() || (w.log().match(/held until the kill's new process holds the conversation/g) || []).length >= 2, HUNG_MS);   // r14198 F4.2: BOTH frames reached the hold (its own line), never a sleep; r14324: or the wrapper ended (the red copy's road) — nothing more is held
    const ro = path.join(state, 'rollout.jsonl');
    try { const b = fs.readFileSync(ro); fs.writeFileSync(ro, b.subarray(0, Math.max(0, b.length - 6))); } catch { }   // R4: the last line torn
  };
  const BEHIND = "  const meant = jumpAct || (heldFor && meta.activeTurnId && cidTurns.get(heldFor.cid) === meta.activeTurnId) ? null : meta.activeTurnId;";
  const mkWB = () => killScene('window-behind-red', { person: false, during, env: { STAND_IN_ROLLOUT: '1', STAND_IN_TURN_MS: '6000' }, script: mut(BEHIND, '  const meant = jumpAct ? null : meta.activeTurnId;', 'behind-cut') });   // r14408 / r14630 (f): its turns last 6 s, so the held «now» meets the kill's message running
  // r14630 (g): with the old scene's FENCE 1 judging no turn of the queued rows (r14626), THIS scene is now the ONLY leg that judges the held
  // message's ORDER (the person's message begins after the kill's message: (b) below)
  const mkWP = () => killScene('window-behind', { person: false, during, env: { STAND_IN_ROLLOUT: '1', STAND_IN_TURN_MS: '6000' } });   // r14581: THE PRODUCT in the red copy's scene — the two differ by the one line (BEHIND)
  // r14583 (1): THE LATEST HOLD WINS — three frames held through the first kill: a «now», a kill, a «now». The first kill's row is lost at its
  // resume (row@1: the first resume only) — known gone, no turn — so the first «now» wakes a turn that holds (HOLD-); the held kill stops it
  // (a second hold); the last «now», which MET the first hold, is taken under the SECOND: it goes behind the second kill's own message (its
  // turns last 6 s, r14630 (f)). The product and its red copy (the met hold first) differ by the one line
  const LATEST = '  const heldFor = (jumpRestartHold ? jumpRestartHold.entry : null) || metHold;';
  const during3 = async (w) => {
    await until(() => w.starts().length === 1 && answer(w) && answer(w).jump.did === 'killed', HUNG_MS);
    await until(() => w.gone() || killedEnd(w), HUNG_MS);
    w.road = w.gone() ? 'ended' : killedEnd(w) ? 'held' : null;
    if (w.road !== 'held') return;
    w.send(frame('now', 'HOLD-N1 the first held now — a turn that holds', { jumpId: 'agent-groups:g-00000001:gm-2' }));
    w.send(frame('kill', TEXT + ' (the second kill)', { jumpId: 'agent-groups:g-00000001:gm-3' }));
    w.send(frame('now', TEXT + ' (the last held now)', { jumpId: 'agent-groups:g-00000001:gm-4' }));
    await until(() => w.gone() || (w.log().match(/held until the kill's new process holds the conversation/g) || []).length >= 3, HUNG_MS);
  };
  const S3 = { person: false, settle: false, during: during3, env: { STAND_IN_LOSE_AT_RESUME: 'row@1', STAND_IN_TURN_MS: '6000' } };
  const mkWS = () => killScene('window-latest', S3);
  const mkWSR = () => killScene('window-latest-red', { ...S3, script: mut(LATEST, '  const heldFor = metHold || (jumpRestartHold ? jumpRestartHold.entry : null);', 'met-first') });
  // r14630 (e): the six window scenes in ONE table — none started outside it, none left un-awaited
  const { W0, WR, WB, WP, WS, WSR } = await scenes({WB: mkWB(), WP: mkWP(), WS: mkWS(), WSR: mkWSR(), W0: killScene('window', { person: false, during, env: { STAND_IN_ROLLOUT: '1' } }), WR: killScene('window-red', { person: false, during, env: { STAND_IN_ROLLOUT: '1' }, script: mut('    if (jumpRestart && jumpRestart.old === me) { jumpRestartExited(me); return; }   // B-60a0 U4: a jump\'s kill owns this exit — one new process follows\n', '', 'exit-unowned') })});
  const { w } = W0;
  w.inputSaid = true;   // r14570: its own legs say what its frames met
  if (w.road === 'ended') okw(ok, w, false, 'FENCE 1 — THE WRAPPER ENDED at the kill\'s exit (no new process): the frames meant for the window were not written (r14570)', { road: w.road });
  else if (w.road !== 'held') okw(ok, w, false, 'FENCE 1 — NOT FORMED: after the kill\'s answer neither the product\'s act on the old exit (the killed turn\'s end) nor the wrapper\'s end was read (the scene\'s order, not a verdict)', { road: w.road });
  else {
    // r14626: WHAT THIS SCENE FORMS BY CONSTRUCTION — its turns last 5 ms, so the kill's message can end before the wrapper's two adds reach
    // the stand-in (which before 144be945e started a queued row only at a turn's END; it now plays the source's add rule — the verdict below
    // holds on both, a clock never waited on): the rows reached the NEW process (an add, or a
    // start where no turn ran), the second jump «ran», no interrupt asked; that they RUN after the message is judged where it forms by
    // construction (FENCE 1 r14581 and (b): 6 s turns)
    const textOf = (r) => ((r && r.params && Array.isArray(r.params.input)) ? r.params.input : []).filter((x) => x && x.type === 'text').map((x) => x.text).join(' ');
    const r2of = () => (w.starts()[1] ? w.rpc(w.starts()[1].pid) : []);
    const reached = (text) => r2of().some((r) => (r.method === 'thread/queue/add' || r.method === 'turn/start') && textOf(r).includes(text));
    await until(() => idxOf(w, 'working on: ' + HEAD('kill')) >= 0 && answers(w).filter((x) => x.jump).length >= 2 && reached('P-window') && reached(TEXT + ' (second)'), HUNG_MS);   // r14323 (2): facts that form on every order
    const ps = answers(w).filter((x) => x.jump), rsm = w.evs().find((e) => e.ev === 'resume');
    const holds = (w.log().match(/held until the kill's new process holds the conversation/g) || []).length, stops = r2of().filter((r) => r.method === 'turn/interrupt').length;
    const afterIt = /jump now: held through a kill's restart — taken while [^\n]*, the kill's act ended/.test(w.log());   // the hold opened after the kill's act ended (its message's turn began): both rows went after it, on either order
    okw(ok, w, w.inputLost.length === 0 && w.starts().length === 2 && ps.length === 2 && ps[1].jump.did === 'ran' && holds >= 2 && reached('P-window') && reached(TEXT + ' (second)') && stops === 0 && afterIt && idxOf(w, 'working on: ' + HEAD('kill')) >= 0, 'FENCE 1: ONE new process — the person\'s message and a second jump that arrived meanwhile were HELD for it and reached it (the second: «ran», nothing stopped: no interrupt asked); both frames went to a wrapper still to read them (r14570); that they run after the message: FENCE 1 r14581 and (b) (r14626)', { starts: w.starts().length, ps: ps.map((x) => x.jump), holds, stops, afterIt, met: w.inputLost });
    okw(ok, w, !!rsm && rsm.torn === 1 && idxOf(w, 'working on: ' + HEAD('kill')) >= 0 && !/record|history/i.test((notices(w)[0] || {}).text || ''), 'R4: the record\'s last line torn while the process was replaced — the resume skipped it (the source\'s reader), the message ran, and the notice promises nothing of the record', { rsm, n: notices(w)[0] });
  }
  await w.end();
  await until(() => WR.w.gone(), HUNG_MS);
  WR.w.inputSaid = true;   // r14570: its end IS its scene — the shared part wrote nothing to it
  okw(ok, WR.w, WR.w.road === 'ended' && WR.w.inputLost.length === 0 && WR.w.starts().length === 1 && WR.w.gone(), 'RED CONTROL (the kill\'s exit taken as the wrapper\'s end, in a copy): no new process — the conversation ends with the process the jump ended; its end read before any frame, nothing written to it (r14570)', { road: WR.w.road, met: WR.w.inputLost });
  await WR.w.end();
  // r14581: THE TAKE's OWN FACT — the held «now» taken while the kill's own message runs and the kill's act has ended (the absent road: the
  // witness ended it, then the frames opened) — formed by construction (its turns last 6 s); not formed: a red BY NAME. The product and its
  // red copy: the same scene, the one line (BEHIND) apart
  const TAKEN_OWN = /jump now: held through a kill's restart — taken while the turn \S+ runs, the kill's own message, the kill's act ended/;
  { const P = await WP, wp = P.w; await until(() => answers(wp).filter((x) => x.jump).length >= 2 && wp.evs().some((e) => e.ev === 'begin' && e.text.startsWith('P-window')), HUNG_MS); const pp = answers(wp).filter((x) => x.jump);
    const r2 = wp.starts()[1] ? wp.rpc(wp.starts()[1].pid) : [], ev = wp.evs(), iK = ev.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), iP = ev.findIndex((e) => e.ev === 'begin' && e.text.startsWith('P-window'));
    const stops = r2.filter((r) => r.method === 'turn/interrupt').length;
    if (!TAKEN_OWN.test(wp.log())) okw(ok, wp, false, 'FENCE 1 (r14581) — NOT FORMED: the held «now» was not taken while the kill\'s own message ran with the kill\'s act ended (the take\'s own line)', pp.map((x) => x.jump));
    else {
      okw(ok, wp, !!pp[1] && pp[1].jump.did === 'ran' && stops === 0 && wp.log().includes("held through the kill's restart — it goes behind that kill's own message"), 'FENCE 1 (r14581): the held «now», taken while the kill\'s own message runs and the kill\'s act has ended, goes BEHIND it — «ran», no interrupt asked of the new process (the kill it waited for, read where it met the hold); its closing words name the held road (r14583 (3))', { ps: pp.map((x) => x.jump), stops });
      okw(ok, wp, iK >= 0 && iP > iK && stops === 0, 'r14581 (b): the person\'s message held in the same window stays BEHIND the kill\'s message — it begins after it, and the kill\'s message ran to its end (no interrupt)', { iK, iP, stops });
    }
    await wp.end(); }
  { const B = await WB, wb = B.w; await until(() => answers(wb).filter((x) => x.jump).length >= 2, HUNG_MS); const pb = answers(wb).filter((x) => x.jump);
    if (!TAKEN_OWN.test(wb.log())) okw(ok, wb, false, 'RED CONTROL FENCE 1 — NOT FORMED: the held «now» was not taken while the kill\'s own message ran with the kill\'s act ended (the take\'s own line)', pb.map((x) => x.jump));
    else okw(ok, wb, !!pb[1] && pb[1].jump.did === 'stopped', 'RED CONTROL FENCE 1 (r14408 / r14581; the product\'s scene with the kill it waited for unread, in a copy — the one line cut): the held «now» STOPS the turn of the kill\'s own message', pb.map((x) => x.jump));
    await wb.end(); }
  // r14583 (1): the last «now»'s take — the turn running then, and that turn's first user item naming the second kill's message (the new
  // process's own line) — read for both, the product and its red copy; not formed: a red BY NAME
  const latestFormed = (w) => { const m = [...w.log().matchAll(/jump now: held through a kill's restart — taken while the turn (\S+) runs(?:, the kill's own message)?, the kill's act ended/g)].pop(); return !!m && w.log().includes(`a turn of the new process (${m[1].slice(-8)}) — its first user item names the message: yes`); };
  for (const [S, red] of [[WS, false], [WSR, true]]) { const { w } = await S;
    await until(() => w.gone() || (w.starts().length === 3 && answers(w).filter((x) => x.jump).length >= 4), HUNG_MS);
    const ps = answers(w).filter((x) => x.jump), r3 = w.starts()[2] ? w.rpc(w.starts()[2].pid) : [], stops = r3.filter((r) => r.method === 'turn/interrupt').length;
    const name = red ? 'RED CONTROL r14583 (1) (the met hold first, in a copy — the one line)' : 'r14583 (1): THE LATEST HOLD WINS';
    if (!latestFormed(w) || !ps[2] || ps[2].jump.did !== 'killed') okw(ok, w, false, `${name} — NOT FORMED: the last held «now» was not taken under the second kill's hold while that kill's own message ran with its act ended (the take's own line, the new process's)`, ps.map((x) => x.jump));
    else if (red) okw(ok, w, !!ps[3] && ps[3].jump.did === 'stopped', `${name}: the last held «now», judged by the FIRST kill it met, STOPS the second kill's own message`, ps.map((x) => x.jump));
    else okw(ok, w, !!ps[3] && ps[3].jump.did === 'ran' && stops === 0, `${name} — the last «now», which met the first kill's hold and was taken under the second's, goes BEHIND the second kill's own message («ran», no interrupt asked of the third process)`, { ps: ps.map((x) => x.jump), stops });
    await w.end(); }
});

section('DOOR — r14144 K1 / r14150: no goal door lets the kill go on (the goals switch off: quoted; an older CLI\'s unknown method: inferred); any other refusal of the read refuses; the exit waited on within a bound', async (ok) => {
  const noKill = "  const k = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: true, cut: false };";
  const { D1, D2, D3, D4, D4R, DR, DG, DX, DXR } = await scenes({
    D1: killScene('door-none', { person: false, env: { STAND_IN_GOAL_DOOR: 'none' } }),
    D2: killScene('door-variant', { person: false, env: { STAND_IN_GOAL_DOOR: 'variant' } }),
    D3: killScene('door-named', { person: false, env: { STAND_IN_GOAL_DOOR: 'named' } }),
    D4: killScene('door-disabled', { person: false, env: { STAND_IN_GOAL_DOOR: 'disabled' } }),
    D4R: killScene('door-disabled-red', { person: false, env: { STAND_IN_GOAL_DOOR: 'disabled' }, script: mut("(/goals feature is disabled/i.test(w) || (/^Invalid request: /.test(w)", "((/^Invalid request: /.test(w)", 'switch-unread') }),
    DR: killScene('door-red', { person: false, env: { STAND_IN_GOAL_DOOR: 'variant' }, script: mut("const noGoalDoor = (e) => { if (!e) return false; const w = String(e.message || ''); return e.rpcCode === -32601 || (e.rpcCode === -32600 && (/goals feature is disabled/i.test(w) || (/^Invalid request: /.test(w) && (/unknown variant/i.test(w) || w.includes('thread/goal/get'))))); };", 'const noGoalDoor = (e) => false;', 'door-unread') }),
    DG: killScene('door-get-refused', { person: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_REFUSE: 'thread/goal/get' } }),
    DX: killScene('no-exit', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '400' }, script: M.write(WREL, [['  const k = JK.killWithDescendants(old, { PI, log });', noKill], ['  try { old.stdin.destroy(); } catch { }', '  ']].reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), 'no-kill') }),   // its input left open: it lives on
    DXR: killScene('no-exit-red', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '400' }, script: M.write(WREL, [['  rr.exitBound = setTimeout(() => { jumpRestartNoExit(rr); }, JUMP_EXIT_BOUND_MS);   // r14144: an exit that never comes ends the act by its failure road', '  rr.exitBound = setTimeout(() => { }, JUMP_EXIT_BOUND_MS);'], ['  const k = JK.killWithDescendants(old, { PI, log });', noKill], ['  try { old.stdin.destroy(); } catch { }', '  ']].reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), 'no-exit-unbound') })});
  for (const [D, what] of [[D1, '-32601 «Method not found» (kept, never the ground)'], [D2, 'the -32600 «unknown variant» (inferred)'], [D3, 'a -32600 «Invalid request» naming the method (inferred)'], [D4, 'the -32600 «goals feature is disabled» (QUOTED at rust-v0.177.3)']]) {
    const p = answer(D.w), r1 = D.w.rpc(D.w.starts()[0] && D.w.starts()[0].pid);
    okw(ok, D.w, !!p && p.jump.did === 'killed' && D.w.starts().length === 2 && !r1.some((r) => r.method === 'thread/goal/set'), `no goal door (${what}): nothing to pause — the kill goes on, one new process, no goal set`, p);
    await D.w.end();
  }
  const r4 = D4R.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  okw(ok, D4R.w, !!r4 && /could not be paused/.test(r4.reason) && D4R.w.starts().length === 1, 'RED CONTROL (the goals switch\'s words unread, in a copy): on a CLI whose goals switch is off «kill» is refused every time — for a goal that cannot be Active', r4);
  await D4R.w.end();
  const rr = DR.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  okw(ok, DR.w, !!rr && /could not be paused/.test(rr.reason) && DR.w.starts().length === 1, 'RED CONTROL (every failure of the read taken as a refusal, in a copy): on an app-server with no goal door «kill» is refused every time, in words that are false', rr);
  await DR.w.end();
  const rg = DG.w.events('peer_message_result').find((x) => x.mode === 'undelivered');
  okw(ok, DG.w, !!rg && /could not be paused/.test(rg.reason) && DG.w.starts().length === 1, 'any OTHER failure of the read refuses as built — nothing ended', rg);
  await DG.w.end();
  await until(() => DX.w.gone(), HUNG_MS);
  const tf = DX.w.events('task_failed').find((x) => /did not exit within 400 ms/.test(String(x.error || '')));
  okw(ok, DX.w, DX.w.gone() && !!tf && DX.w.starts().length === 1 && DX.w.events('jump_result').some((x) => x.did === 'kept'), 'r14144: an exit that never comes (the kill road a no-op, in a copy) — the act ends by its failure road within the bound: the frames released, the row said kept, the wrapper ends; never a second process beside the first', { tf, starts: DX.w.starts().length });
  await DX.w.end();
  // r14630 (c): DXR judges an ABSENCE no positive fact can say (the copy's point: nothing fires) — a window set against the product's OWN
  // bound seen to fire on this machine: DX (the same start, 400 ms) ended by it above; then ten times that bound
  await sleep(4000);
  okw(ok, DXR.w, !DXR.w.gone() && !DXR.w.events('task_failed').length, 'RED CONTROL (no bound, in a copy): the wrapper waits on an exit that does not come — every frame of a person held for ever');
  await DXR.w.end();
});

section('TWICE — r14151: a turn the kill ended ends ONCE at the reader: the ended process\'s own completed record read AFTER the made-up end writes no second end', async (ok) => {
  // the made-up end placed at once (in a copy: the kill road a no-op, the made-up end right after it), so the ended process's OWN completed
  // record of the same turn (its turn ends by itself 5 s after its start — seconds, r14630 MUST 1, so the kill's round trips meet it running;
  // its input left open so it lives to say it) is read after it — the order a
  // pipe read past the exit gives
  const earlyEnd = '  const k = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: true, cut: false }; jumpEndKilledTurn(meant);';
  const scene = async (tag, extra) => {
    const state = path.join(ROOT, tag + '-state'); fs.mkdirSync(state, { recursive: true });
    const w = start(tag, { env: { STAND_IN_STATE_DIR: state, CODEX_WEBUI_JUMP_EXIT_MS: '30000' }, script: M.write(WREL, [['  const k = JK.killWithDescendants(old, { PI, log });', earlyEnd], ['  try { old.stdin.destroy(); } catch { }', '  '], ...extra].reduce((t2, [a2, b2]) => editAnchor(t2, a2, b2, WREL), WSRC), tag) });
    if (!(await w.up())) w.unformed.push('the wrapper never held its thread within the helper\'s 8 s (its up)');   // r14630 (a)
    const ran = await w.running('HOLDMS-5000- the turn the kill ends, which ends by itself too');
    if (!ran) w.unformed.push('the turn the kill ends never ran within the helper\'s 8 s (its running)');   // r14630 (a)
    w.send(frame('kill'));
    await until(() => answers(w).length >= 1, HUNG_MS);
    const formed = !!answer(w) && answer(w).jump.did === 'killed';   // r14630 MUST 1: the order FORMED — the kill met the held turn running
    if (formed) {
      await until(() => w.events('turn_aborted').length >= 1, HUNG_MS);
      await until(() => w.log().includes(`turn/completed for `) || w.events('task_complete').length >= 1, HUNG_MS);   // its own completed record read (an event, not a sleep)
    }
    return { w, ran, formed };
  };
  const GUARD_LINE = "    { const kd = params?.turn?.id || params?.turnId || null; if (kd && jumpKilledTurns.has(kd)) { log(`turn/completed for ${kd} read after the kill's made-up end — no second end record (r14151)`); return; } }   // B-60a0 U4: a turn the kill ended ends ONCE";
  const { T0, TR } = await scenes({T0: scene('twice', []), TR: scene('twice-red', [[GUARD_LINE + '\n', '']])});
  // the KILLED turn's ends only: in the copy the old process lives on, and its queue starts the jump's message by itself — that turn's own
  // end (its own id) is another turn's; the killed turn's made-up end names it, a second end of it carries its id or none (the made-up end
  // cleared the running turn)
  const ends = (w) => { const ab = w.events('turn_aborted').find((x) => x.jump && x.jump.level === 'kill'); const meant = ab ? ab.turn_id : undefined; return [...w.events('turn_aborted'), ...w.events('task_complete'), ...w.events('task_failed')].filter((x) => (x.turn_id === meant || x.turn_id == null) && !(x.error && x.turn_id == null)).length; };   // r14198 F4.1: by fact — the exit bound's failure record (an error, no turn id) is no end
  for (const [T, name] of [[T0, 'TWICE'], [TR, 'RED CONTROL TWICE']]) if (!T.formed) okw(ok, T.w, false, `${name} — NOT FORMED: the kill did not answer «killed» (the held turn ended before the kill's round trips: the scene's order, not a verdict)`, answers(T.w));   // r14630 MUST 1
  if (T0.formed) okw(ok, T0.w, T0.ran && ends(T0.w) === 1 && T0.w.events('turn_aborted')[0].jump && T0.w.events('turn_aborted')[0].jump.level === 'kill' && T0.w.log().includes('no second end record'), 'ONE end at the reader: the made-up end (named the kill\'s), and the ended process\'s own completed record of the same turn writes none — the delivery\'s turn count and the pool\'s evaluation see one end', { ends: ends(T0.w) });
  await T0.w.end();
  if (TR.formed) okw(ok, TR.w, ends(TR.w) === 2, 'RED CONTROL (the guard removed, in a copy): the same turn ends TWICE at the reader — a second end for the pool\'s evaluation and the delivery\'s turn count', { ends: ends(TR.w) });
  await TR.w.end();
});

// ── THE FOLLOW (主开发 r14198, round 335) ──
// r14701 (3a): EVERY SCENE ON $STAND_IN_RESUME_NO_DRAIN (f1-stop and its two reds, f1-kept and its red, f4-onerun, p2-unread-turn and its
// red, p2-drops and its two, p2-watch and its red, own-watch and its red) plays the thread RESTORED INTERRUPTED — the one resume that
// starts nothing the scenes play (the source names three cases where a queued row waits with nothing to start it) — and is NOT the measured road after a kill (r14406: the real program's resume drained); the wrapper's
// defensive road, its order unchanged (an add on an Interrupted thread starts nothing)
const GOAL_LINE = 'The running goal was paused for the message and could not be set going again — resume it to go on with it.';
const noKill = '  const k = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: true, cut: false };';
const noExitScript = (tag, extra = []) => M.write(WREL, [['  const k = JK.killWithDescendants(old, { PI, log });', noKill], ['  try { old.stdin.destroy(); } catch { }', '  '], ...extra].reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), tag);
section('F1 — the pause a kill made is given back or SAID at every end of the act (law 6): the no-exit road, the refused add, the not-placed road, a person\'s Stop while it waits, the kept road', async (ok) => {
  const SAY_A = '    await jumpKillSettle(entry, { noProcess: true });   // r14198 F1 a';
  // r14323 (3): the d scenes need an ORDER — the person's Stop reaches the wrapper before its own start of the message's row (the scenes'
  // 20 s bound, set long so the order forms). Each Stop is CHAINED to ITS OWN scene's promise — sent at its restart's witness, at once,
  // never behind another scene's wait (r14324); the order is read from its witness: the wrapper's own start said before the Stop is red by name NOT FORMED
  const OWN_START = (w) => w.log().includes("the wrapper starts the message's row");
  const stopAtRestart = (D) => until(() => D.w.starts().length === 2 && D.w.events('jump_restart').length >= 1, HUNG_MS).then(() => { D.formed = !OWN_START(D.w); D.w.send({ type: 'interrupt' }); return D; });
  // …a goal that another client gave other words while the process was replaced is told first (the wrapper reads it on the new process), and then comes the Stop
  const stopAtTheirs = (D) => until(() => D.w.events('goal_updated').some((x) => x.goal && x.goal.objective === 'another objective'), HUNG_MS).then(() => { D.formed = !OWN_START(D.w); D.w.send({ type: 'interrupt' }); return D; });
  const THEIRS = { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_RESUME_NO_DRAIN: '1', CODEX_WEBUI_JUMP_RUN_MS: '20000', STAND_IN_GOAL_CHANGE_AT_RESUME: 'another objective' };
  const { A0, AR, B0, BR, C0, CR, D0, DR, DW, DT, DTR, E0, ER } = await scenes({
    A0: killScene('f1-noexit', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, CODEX_WEBUI_JUMP_EXIT_MS: '500' }, script: noExitScript('f1-noexit') }),
    AR: killScene('f1-noexit-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, CODEX_WEBUI_JUMP_EXIT_MS: '500' }, script: noExitScript('f1-noexit-red', [[SAY_A, '    if (!entry.told && !entry.left) sayJump(entry);']]) }),
    B0: killScene('f1-add', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_ADD_FAIL: 'jump-', STAND_IN_GOAL_REFUSE: 'active' } }),
    BR: killScene('f1-add-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_ADD_FAIL: 'jump-', STAND_IN_GOAL_REFUSE: 'active' }, script: mut('if (entry.paused) await jumpKillSettle(entry, { ended: false }); throw e; }', 'if (entry.paused) await jumpGoalBack(entry); throw e; }', 'add-unsaid') }),
    C0: killScene('f1-unplaced', { person: true, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_REFUSE: 'thread/queue/reorder', STAND_IN_GOAL_REFUSE: 'active' } }),
    CR: killScene('f1-unplaced-red', { person: true, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_REFUSE: 'thread/queue/reorder', STAND_IN_GOAL_REFUSE: 'active' }, script: mut('  if (entry.paused) await jumpKillSettle(entry, { ended: false });   // nothing was ended: the pause this act made goes back at once, or is said (r14198 F1)', '  if (entry.paused) await jumpGoalBack(entry);', 'unplaced-unsaid') }),
    D0: killScene('f1-stop', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_RESUME_NO_DRAIN: '1', CODEX_WEBUI_JUMP_RUN_MS: '20000' }, during: async (w) => { } }).then(stopAtRestart),
    DR: killScene('f1-stop-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_RESUME_NO_DRAIN: '1', CODEX_WEBUI_JUMP_RUN_MS: '20000' }, during: async (w) => { }, script: mut("keepPause: code === 'stop' || code === 'removed' })", 'keepPause: false })', 'stop-gives-back') }).then(stopAtRestart),
    DW: killScene('f1-stop-whole-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_RESUME_NO_DRAIN: '1', CODEX_WEBUI_JUMP_RUN_MS: '20000' }, during: async (w) => { }, script: mut('unrun: true, ', '', 'stop-whole-sentence') }).then(stopAtRestart),   // r14243 red
    DT: killScene('f1-stop-theirs', { person: false, settle: false, env: THEIRS, during: async (w) => { } }).then(stopAtTheirs),
    DTR: killScene('f1-stop-theirs-red', { person: false, settle: false, env: THEIRS, during: async (w) => { }, script: mut('if (stillOurs(entry.paused) && !entry.paused.back) {', 'if (entry.paused && !entry.paused.back) {', 'settles-theirs') }).then(stopAtTheirs),
    E0: killScene('f1-kept', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_RESUME_NO_DRAIN: '1' }, during: async (w) => { w.send({ type: 'chat-input', text: 'HOLD-K2 a person\'s message typed while the process was replaced', msgId: 'm-k2' }); await until(() => w.log().includes('held until the kill'), HUNG_MS); } }),
    ER: killScene('f1-kept-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_RESUME_NO_DRAIN: '1' }, during: async (w) => { w.send({ type: 'chat-input', text: 'HOLD-K2 a person\'s message typed while the process was replaced', msgId: 'm-k2' }); await until(() => w.log().includes('held until the kill'), HUNG_MS); }, script: mut("did: 'kept', why: 'another turn began before its own after the stop — it waits at the head of the queue', at: Date.now() });", "did: 'kept', why: 'another turn began before its own after the stop — it waits at the head of the queue', at: Date.now() }); if (entry.level === 'kill') await jumpKillSettle(entry);", 'kept-settles') })});
  await until(() => A0.w.gone() && AR.w.gone(), HUNG_MS);
  const na = notices(A0.w)[0], nar = notices(AR.w)[0];
  okw(ok, A0.w, !!na && JSON.stringify(na.jump.back) === JSON.stringify(['goal-paused']) && na.text.includes(GOAL_LINE), 'a: the no-exit road — none to ask, the pause stays, SAID as the notice\'s goal fact', na);
  okw(ok, AR.w, !!nar && !nar.jump.back, 'RED CONTROL a (the plain notice, in a copy): the goal left paused, nothing said of it', nar);
  await A0.w.end(); await AR.w.end();
  await until(() => B0.w.events('peer_message_result').some((x) => x.ok === false), HUNG_MS); await until(() => notices(B0.w).length >= 1, HUNG_MS);
  const nb = notices(B0.w)[0];
  okw(ok, B0.w, !!nb && nb.jump.held === true && JSON.stringify(nb.jump.back) === JSON.stringify(['goal-paused']) && nb.text === GOAL_LINE, 'b: the add refused — nothing was ended, the give-back refused: the pause that stays is said ALONE (no «Jumped» before it)', nb);
  await until(() => BR.w.events('peer_message_result').some((x) => x.ok === false), HUNG_MS);   // r14630 (c): a POSITIVE fact — the refusal's answer is written after the point where the product says the notice (jumpKillSettle runs before the throw that writes it): read at the answer, no window
  okw(ok, BR.w, !notices(BR.w).length, 'RED CONTROL b (the give-back alone, in a copy): the goal stays paused with nothing said');
  await B0.w.end(); await BR.w.end();
  await until(() => notices(C0.w).length >= 1, HUNG_MS);
  const nc = notices(C0.w)[0];
  okw(ok, C0.w, !!nc && nc.jump.held === true && nc.text === GOAL_LINE && answer(C0.w) && answer(C0.w).jump.did === 'ran', 'c: not placed (the reorder refused) — nothing ended, the pause that stays said alone; the answer: it runs in its place', nc);
  await until(() => !!answer(CR.w), HUNG_MS);   // r14630 (c): a POSITIVE fact — the answer is written after jumpKillSettle, where the product says the notice: read at the answer, no window
  okw(ok, CR.w, !notices(CR.w).length, 'RED CONTROL c (the give-back alone, in a copy): nothing said');
  await C0.w.end(); await CR.w.end();
  for (const D of [D0, DR, DW, DT, DTR]) if (D.formed) await until(() => D.w.events('jump_result').some((x) => x.did === 'lost') || D.w.events('peer_message_result').some((x) => /dropped by Stop/.test(x.reason || '')), HUNG_MS);
  const formedD = (D, name) => { if (!D.formed) okw(ok, D.w, false, `${name} — NOT FORMED: the wrapper's own start of the message's row came before the person's Stop (the scene's order, not a verdict on the product)`, { ownStart: OWN_START(D.w) }); return !!D.formed; };
  if (formedD(D0, 'd (r14241 M-B)')) {
    await until(() => notices(D0.w).length >= 2, HUNG_MS);   // r14323 (2): the notices d reads, by FACT
    const r2d = D0.w.starts()[1] ? D0.w.rpc(D0.w.starts()[1].pid) : [], nd = notices(D0.w);
    okw(ok, D0.w, nd.length === 2 && nd[0].jump.level === 'kill' && !nd[0].jump.lost && nd[0].jump.stayed === 'unrun' && nd[0].text.startsWith(`Jumped — ${FROM} ended the Codex process (the last resort): what it already did stays. `) && !nd[0].text.includes('runs now') && /did not run: a Stop dropped it\./.test(nd[1].text) && JSON.stringify(nd[0].jump.back) === JSON.stringify(['goal-kept']) && nd[0].text.includes('The running goal was paused for the message and stays paused — resume it to go on with it.') && nd[1].jump.lost === 'stop' && !r2d.some((r) => r.method === 'thread/goal/set' && r.params.status === 'active') && !D0.w.evs().some((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text)), 'd (r14241 M-B): a person\'s Stop while the kill\'s message waits — the pause STAYS (no give-back: the thread is idle, a goal set going would start a goal turn) and is SAID, the ONE notice — its first sentence ends at «what it already did stays.» (r14243: the message does not run now) —, then the one more line', { nd, sets: r2d.filter((r) => r.method === 'thread/goal/set').map((r) => r.params.status) });
  }
  if (formedD(DT, 'd, another\'s') && formedD(DTR, 'RED CONTROL d, another\'s')) {
    await until(() => notices(DT.w).length >= 2 && notices(DTR.w).length >= 2, HUNG_MS);
    const [t, tr] = [DT, DTR].map((D) => notices(D.w)[0]);
    okw(ok, [DT.w, DTR.w], !!t && t.jump.level === 'kill' && !t.jump.back && !t.text.includes('The running goal') && !!tr && JSON.stringify(tr.jump.back) === JSON.stringify(['goal-kept']), 'd: that Stop where another client changed the goal meanwhile: the notice says nothing of a pause of ours; RED CONTROL (it still counts as ours, in a copy): it says that the goal was paused for the message and stays so', [t, tr]);
  }
  if (formedD(DR, 'RED CONTROL d')) {
    await until(() => DR.w.evs().some((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text)), HUNG_MS);   // r14323 (4): its fact first (the goal turn the copy starts), THEN its read
    const r2dr = DR.w.starts()[1] ? DR.w.rpc(DR.w.starts()[1].pid) : [];
    okw(ok, DR.w, r2dr.some((r) => r.method === 'thread/goal/set' && r.params.status === 'active') && DR.w.evs().some((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text)), 'RED CONTROL d (the give-back on the Stop\'s road, in a copy): the goal set going on the idle thread STARTS A GOAL TURN — a billed turn right after the person\'s Stop');
  }
  if (formedD(DW, 'RED CONTROL d2')) {
    await until(() => notices(DW.w).some((x) => x.jump && x.jump.lost === 'stop'), HUNG_MS);   // r14323 (2): the notices d2 reads, by FACT
    const ndw = notices(DW.w);
    okw(ok, DW.w, !!ndw[0] && !ndw[0].jump.stayed && ndw[0].text.includes('what it already did stays, and the message runs now on a new process of the same conversation.') && ndw.some((x) => x.jump.lost === 'stop'), 'RED CONTROL d2 (r14243: the settle not told the row left, in a copy): the WHOLE sentence at the Stop — «the message runs now on a new process» — then the line that it did not run', ndw);
  }
  await D0.w.end(); await DR.w.end(); await DW.w.end(); await DT.w.end(); await DTR.w.end();
  // r14323 (3): e's scene needs an ORDER — the held person's message begins its turn before the wrapper's own start of the message's row.
  // The product's default bound stands (no window of the leg's own); the order is formed by construction (the held message released as the
  // new process takes the conversation, the bound armed after it) and READ from its witness: the wrapper's own start said in its log means
  // the order did not form — the leg is red BY NAME as NOT FORMED, never a product red and never a skip
  const KEPT = (w) => w.events('jump_result').some((x) => x.did === 'kept');
  for (const E of [E0, ER]) await until(() => KEPT(E.w) || OWN_START(E.w), HUNG_MS);
  const formed = (E, name) => { const f = KEPT(E.w) && !OWN_START(E.w); if (!f) okw(ok, E.w, false, `${name} — NOT FORMED: the held person's message did not begin its turn before the wrapper's own start of the message's row (the scene's order, not a verdict on the product)`, { kept: KEPT(E.w), ownStart: OWN_START(E.w) }); return f; };
  if (formed(E0, 'e (r14241 (3))')) {
    await sleep(300);   // e judges an ABSENCE at the kept point (no give-back, no notice): a short look that can only miss, never redden
    const r2e = E0.w.starts()[1] ? E0.w.rpc(E0.w.starts()[1].pid) : [];
    okw(ok, E0.w, KEPT(E0.w) && !r2e.some((r) => r.method === 'thread/goal/set' && r.params.status === 'active') && !notices(E0.w).length, 'e (r14241 (3)): the kept road (another turn — a held person\'s message — began before the message\'s own) — NO give-back and NO notice there: the witness settles it when the message\'s turn really begins, jumpLeft when it leaves', notices(E0.w));
  }
  if (formed(ER, 'RED CONTROL e')) {
    await until(() => { const r = ER.w.starts()[1] ? ER.w.rpc(ER.w.starts()[1].pid) : []; return r.some((x) => x.method === 'thread/goal/set' && x.params.status === 'active') && notices(ER.w).some((x) => x.jump.level === 'kill' && !x.jump.lost); }, HUNG_MS);   // r14323 (2): its facts, never a window
    const r2er = ER.w.starts()[1] ? ER.w.rpc(ER.w.starts()[1].pid) : [];
    okw(ok, ER.w, r2er.some((r) => r.method === 'thread/goal/set' && r.params.status === 'active') && notices(ER.w).some((x) => x.jump.level === 'kill' && !x.jump.lost), 'RED CONTROL e (the settle at the kept point, in a copy): the goal set going before the message (the pause defeated) and «runs now» said one turn early');
  }
  await E0.w.end(); await ER.w.end();
});
section('F2 + F3 — the failure roads say what is true; a held frame refuses by name, never reaches a child that cannot take it; the old process read gone (law 3)', async (ok) => {
  const NOEXIT = /asked the Codex process to end \(the last resort\), and it did not exit: the message stays queued and runs at the conversation's next start\./;
  // r14630 MUST 2: A SETUP STEP NEVER SITS UNDER THE SCENE's OWN SMALL BOUND — the window frame of X0 and F3R is written only to a wrapper
  // still living (their exit bound 5 s, no leg reads its number); an ended wrapper: NOT FORMED by name, nothing written
  const deadDuring = async (w) => { if (w.gone()) { w.unformed.push('the wrapper had ended before its window frame was written (its exit bound)'); return; } w.send({ type: 'chat-input', text: 'P-dead a person\'s message typed in the window', msgId: 'm-dead' }); await until(() => w.gone() || w.log().includes('held until the kill'), HUNG_MS); };
  // B-b79a: a message that waits with the wrapper for a start of its own as the kill comes
  const oneWaits = async (w) => { w.send({ type: 'set-permission-mode', mode: 'read-only' }); w.send({ type: 'chat-input', text: 'P-waits typed under another mode', msgId: 'm-waits' }); if (!(await until(() => w.events('queue_changed').some((q) => (q.items || []).some((r) => r.msgId === 'm-waits' && r.held)), HUNG_MS))) w.unformed.push('the message that waits was never listed'); };
  const givenBack = (s) => s.w.events('queue_dropped').filter((q) => q.by === 'exit').flatMap((q) => q.items.map((r) => r.msgId)).join();
  const { X0, XR, Y0, YW, YWR, F3R } = await scenes({
    X0: killScene('f2-noexit', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '5000' }, script: noExitScript('f2-noexit'), during: deadDuring }),
    XR: killScene('f2-noexit-red', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '500' }, script: noExitScript('f2-noexit-red', [["  r.entry.stayed = noProcess ? 'no-exit' : 'no-resume';   // r14198 F2: the notice says what holds the message (none)\n", '']]) }),
    Y0: killScene('f2-noresume', { person: false, settle: false, env: { STAND_IN_REFUSE: 'thread/resume' } }),
    YW: killScene('f2-noresume-waits', { person: false, settle: false, env: { STAND_IN_REFUSE: 'thread/resume' }, inTurn: oneWaits }), YWR: killScene('f2-noresume-waits-red', { person: false, settle: false, env: { STAND_IN_REFUSE: 'thread/resume' }, inTurn: oneWaits, script: mut("  heldBack(true);   // B-b79a: what waited with us goes back as at any end\n", '', 'waits-lost') }),
    F3R: killScene('f3-red', { person: false, settle: false, env: { CODEX_WEBUI_JUMP_EXIT_MS: '5000' }, script: noExitScript('f3-red', [["  jumpNoProcess = true;   // r14198 F3: set BEFORE the hold opens — a held frame refuses by name, never reaches a child that cannot take it\n", '']]), during: deadDuring })});
  await until(() => X0.w.gone() && XR.w.gone() && Y0.w.gone() && YW.w.gone() && YWR.w.gone(), HUNG_MS);
  const oldPid = X0.w.starts()[0] && X0.w.starts()[0].pid;
  const nx = notices(X0.w)[0], tfx = X0.w.events('task_failed').map((x) => String(x.error || ''));
  okw(ok, X0.w, !!nx && nx.jump.stayed === 'no-exit' && NOEXIT.test(nx.text) && !/runs now on a new process/.test(nx.text) && tfx.some((e) => /did not exit after a message that jumped the queue ended it — the conversation ends here; the message stays queued/.test(e)), 'F2: the no-exit road — the notice says the process did not exit and the message stays queued for the next start; the failure card says the same (no «new process» where none holds it)', { nx, tfx });
  okw(ok, X0.w, tfx.some((e) => /^not delivered: the agent's process was ended for a message that jumped the queue, and no process holds the conversation now/.test(e)) && idxOf(X0.w, 'working on: P-dead') < 0, 'F3: a person\'s message held in the window REFUSED by name (its own failure line) — never sent to the old process the act gave up on', tfx);
  okw(ok, X0.w, !!oldPid && !alive(oldPid), 'F4.6 (law 3): after the no-exit road the old stand-in is read GONE (the wrapper\'s end road ended it)', { oldPid });
  const nxr = notices(XR.w)[0];
  okw(ok, XR.w, !!nxr && /runs now on a new process/.test(nxr.text), 'RED CONTROL F2 (no road word, in a copy): the notice says the message runs now on a new process — while none holds it', nxr);
  await until(() => F3R.w.gone(), HUNG_MS);
  okw(ok, F3R.w, !F3R.w.events('task_failed').some((x) => /^not delivered: /.test(String(x.error || ''))), 'RED CONTROL F3 (no dead mark, in a copy): the held message is released to the child the act gave up on — it shows as sent, and no line of its own ever says it was not delivered');
  const ny = notices(Y0.w)[0], tfy = Y0.w.events('task_failed').map((x) => String(x.error || ''));
  okw(ok, Y0.w, !!ny && ny.jump.stayed === 'no-resume' && /and the new process could not take the conversation\./.test(ny.text) && tfy.some((e) => /and the new process could not take the conversation — it ends here/.test(e)), 'F2: the failed resume — the notice and the card say the new process could not take the conversation', { ny, tfy });
  okw(ok, [YW.w, YWR.w], givenBack(YW) === 'm-waits' && givenBack(YWR) === '', 'F2: a message that waited with the wrapper goes back to its person where the new process could not take the conversation; RED (not given back there): it is gone without a word', { real: givenBack(YW), red: givenBack(YWR) });
  for (const s of [X0, XR, Y0, YW, YWR, F3R]) await s.w.end();
});
section('F4.3 to F4.5 — the CURRENT settings at the resume; ONE run of the message across both processes, by the wrapper\'s own start too; the made-up end holds no money', async (ok) => {
  // r14630 (d): the three settings waited on the wrapper's OWN facts — the permission's wrapper_meta record, the model's and the style's own
  // lines — never a sleep; not seen: NOT FORMED by name
  const lawFive = async (w) => { w.send({ type: 'set-permission-mode', mode: 'read-only' }); w.send({ type: 'set-model', model: 'gpt-law-five' }); w.send({ type: 'set-response-style', style: 'friendly' }); if (!(await until(() => idxOf(w, '"permissionMode":"read-only"') >= 0 && w.log().includes('Model set for next turn: gpt-law-five') && w.log().includes('Response style set live: friendly'), HUNG_MS))) w.unformed.push('the three settings were not all taken before the kill (law five)'); };
  // r17094: a wider mode picked while the turn runs. The new process is told it at the resume, so the message's own turn there says it ran under it (its record's `told`, which the hub's doors read)
  const picksWide = async (w) => { w.send({ type: 'set-permission-mode', mode: 'yolo' }); if (!(await until(() => idxOf(w, '"permissionMode":"yolo"') >= 0, HUNG_MS))) w.unformed.push('the mode picked in the running turn was not taken before the kill'); };
  const toldOf = (s) => s.w.recs.filter((r) => r && r.type === 'turn_context').map((r) => (r.payload.told ? `${r.payload.told.approvalPolicy} ${r.payload.told.sandbox}` : 'nothing'));
  // …and one picked while the process is being replaced: said at once, and never a wider one for what was sent before it
  const pickWider = async (w) => { w.send({ type: 'set-permission-mode', mode: 'yolo' }); if (!(await until(() => idxOf(w, '"permissionMode":"yolo"') >= 0, HUNG_MS))) w.unformed.push('the wider mode was not taken while the process was replaced'); };
  // …a narrower one, picked while the new process holds the thread already and its queue is being proven (the row lost here, so the hold stands on)
  const toldAt = (S) => (S.w.starts()[1] ? S.w.rpc(S.w.starts()[1].pid).filter((r) => r.method === 'thread/settings/update' && r.params.sandboxPolicy).map((r) => r.params.sandboxPolicy.type).join() : 'no second start');
  const pickNarrower = async (S) => { if (!(await until(() => S.w.log().includes('the message is NOT there'), HUNG_MS))) S.w.unformed.push('the new process\'s queue was never read');
    S.w.send({ type: 'set-permission-mode', mode: 'read-only' }); if (!(await until(() => idxOf(S.w, '"permissionMode":"read-only"') >= 0, HUNG_MS))) S.w.unformed.push('the narrower mode was not taken while the frames were held');
    if (toldAt(S) !== '' || S.w.log().includes('no turn began on the new process within')) S.w.unformed.push('the frames were held no more as the mode was picked');
    await until(() => S.w.log().includes('no turn began on the new process within'), HUNG_MS); await untilFact(() => toldAt(S) !== '', 3000); return S; };
  const NARROWER = { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row', CODEX_WEBUI_JUMP_RUN_MS: '4000' } };
  const { L0, LR, O0, T0, TR, TP, TPR, WD, WDR, WN, WNR } = await scenes({
    T0: killScene('told-after', { person: false, inTurn: picksWide }),
    TR: killScene('told-after-red', { person: false, inTurn: picksWide, script: mut(" else threadPolicy = perm;   // B-b79a: …nor for a row that was typed before it\n", '\n', 'resume-untold') }),
    TP: killScene('told-row', { inTurn: picksWide }), TPR: killScene('told-row-red', { inTurn: picksWide, script: mut('programRows.some((q) => !r.entry || q.id !== r.entry.qid)) {', 'false) {', 'row-not-asked') }),
    WN: killScene('f4-narrower', NARROWER).then(pickNarrower), WNR: killScene('f4-narrower-red', { ...NARROWER, script: mut('if (h) h.open(); tellMode(); }', 'if (h) h.open(); }', 'not-told-behind-the-kill') }).then(pickNarrower),
    WD: killScene('f4-wider', { person: false, during: pickWider }), WDR: killScene('f4-wider-red', { person: false, during: pickWider, script: mut('perm = held && !noWider(currentPermission, held) ? held : currentPermission;', 'perm = currentPermission;', 'wider-at-resume') }),
    L0: killScene('f4-law5', { person: false, before: lawFive }),
    LR: killScene('f4-law5-red', { person: false, before: lawFive, script: mut("  { const pinned = meta.modelPinned === false ? null : (meta.model || model); if (pinned) params.model = pinned; }", "  { if (model) params.model = model; }", 'boot-model') }),
    O0: killScene('f4-onerun', { person: false, env: { STAND_IN_RESUME_NO_DRAIN: '1' } })});
  const rs = L0.w.starts()[1] ? L0.w.rpc(L0.w.starts()[1].pid).find((r) => r.method === 'thread/resume') : null;
  okw(ok, L0.w, !!rs && rs.params.approvalPolicy === 'never' && rs.params.sandbox === 'read-only' && rs.params.model === 'gpt-law-five' && rs.params.personality === 'friendly', 'F4.3 (law 5): the permission, the model and the style changed mid-session — the resume carries the CURRENT ones, never the boot\'s', rs && rs.params);
  const rsr = LR.w.starts()[1] ? LR.w.rpc(LR.w.starts()[1].pid).find((r) => r.method === 'thread/resume') : null;
  okw(ok, LR.w, !!rsr && rsr.params.model !== 'gpt-law-five', 'RED CONTROL (the boot\'s model captured, in a copy): the resume runs the model the person left', rsr && rsr.params);
  const sandboxAt = (S) => (S.w.starts()[1] ? S.w.rpc(S.w.starts()[1].pid).filter((r) => r.method === 'thread/resume').map((r) => r.params.sandbox).join() : 'no second start');
  okw(ok, WD.w, sandboxAt(WD) === 'workspace-write', 'F4.3: a wider mode picked while the process is replaced is not the resume\'s: the message that jumped was sent under the one before it', sandboxAt(WD));
  okw(ok, WDR.w, sandboxAt(WDR) === 'danger-full-access', 'RED CONTROL (the mode read as the new process begins, in a copy): the resume carries the wider one', sandboxAt(WDR));
  okw(ok, WN.w, sandboxAt(WN) === 'workspace-write' && toldAt(WN) === 'readOnly', 'F4.3: a narrower mode picked behind that resume, while the frames are still held, is told to the new process as they open', { resumed: sandboxAt(WN), told: toldAt(WN) });
  okw(ok, WNR.w, sandboxAt(WNR) === 'workspace-write' && toldAt(WNR) === '', 'RED CONTROL (not told as they open, in a copy): what the new process begins by itself runs on under the wider one', { resumed: sandboxAt(WNR), told: toldAt(WNR) });
  // r14323 (2): «once» is read when the message's turn has ENDED and the scene's wrapper is gone — the two counts final, never at a tick
  await until(() => O0.w.evs().some((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))) && O0.w.events('task_complete').length >= 1, HUNG_MS);
  await O0.w.end();
  const runs = O0.w.evs().filter((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill')));
  const st2 = O0.w.starts()[1] ? O0.w.rpc(O0.w.starts()[1].pid).filter((r) => r.method === 'thread/queue/start') : [];
  okw(ok, O0.w, runs.length === 1 && st2.length === 1, 'F4.4: ONE run of the message across the two processes — the resume started nothing (the stand-in), so the wrapper\'s own start of its row ran it, once', { runs: runs.length, starts: st2.length });
  const ab = L0.w.events('turn_aborted').find((x) => x.jump && x.jump.level === 'kill');
  okw(ok, L0.w, !!ab && Object.keys(ab).filter((k) => !['type', 'turn_id', 'jump', 'webui_history_mode'].includes(k)).length === 0 && ab.webui_history_mode === 'paginated', 'F4.5: the killed turn\'s made-up end holds no money field (no usage, no cost, no tokens) — its keys are the turn, the jump and the thread\'s kind alone, and the kind is the word the program gave its thread', ab);
  const D = 'on-request workspace-write', Y = 'never danger-full-access', t0 = toldOf(T0), tR = toldOf(TR);
  okw(ok, T0.w, t0.length >= 2 && t0[0] === D && t0[t0.length - 1] === Y, 'r17094: the turn that ran says the mode it began under, and the message\'s turn on the new process the one picked meanwhile, which the resume told it', t0);
  okw(ok, TR.w, tR.length >= 2 && tR[tR.length - 1] === D, 'RED CONTROL (the resume\'s word not kept, in a copy): that turn is said to run under the mode of the process that is gone', tR);
  okw(ok, [TP.w, TPR.w], sandboxAt(TP) === 'workspace-write' && sandboxAt(TPR) === 'danger-full-access', 'B-b79a: a row typed before the wider pick stands in the program\'s queue as its process is replaced: the thread is taken up in the narrower mode, for the program begins that row by itself; RED CONTROL (the row not asked for, in a copy): in the wider one', { real: sandboxAt(TP), red: sandboxAt(TPR) });
  for (const s of [L0, LR, O0, T0, TR, TP, TPR, WD, WDR, WN, WNR]) await s.w.end();
});

// ── THE ROW PROOF (B-60a0 U5, 主开发 r14361; the design accepted r14363 with three additions) ──
section('PROOF — r14361 / r14363: the kill proves its row on the new process (a goal read, ONE list read to its end); known gone only once the drain\'s chance is over; not known claims nothing', async (ok) => {
  const PROOF = "  await jumpRowProof(entry);   // B-60a0 U5 (r14361 / r14363): BEFORE the held frames open and before the run bound\n";
  const GOAL_READ = "      if (got && got.goal && got.goal.status === 'active') { entry.paused.back = true; entry.goalResumed = true;";
  const AFTER_PROOF = "      if (pr && !afterProof() && !cidTurns.has(entry.cid)) { pr.lostTrack = true; log(`jump: thread/queue/delete said deleted:false for ${entry.qid} — ${!own() ? 'its watch passed to another kill' : pr.state === 'held' ? 'no turn began on the new process after its proof list' : pr.state === 'unread' ? 'its proof list was not read' : 'its proof list did not hold it'}: where it went cannot be told`); return 'kept'; }\n";   // r14408: the line as it stands at the tip
  const CHANCE1 = "    const began = await awaitJumpFact(() => cidTurns.has(cid) || restartTurnCount > entry.proof.turnsAt, entry.proof.at + JUMP_RUN_BOUND_MS);\n";
  const CHANCE2 = "  if (!cidTurns.has(cid) && turns.length) await awaitJumpFact(() => cidTurns.has(cid) || turns.every(notIt), Date.now() + JUMP_PROOF_BOUND_MS);   // r14406 (4): the real program showed the user item 1.4 s after its turn's start — the proof bound, not the run bound\n";
  const muts = (pairs, tag) => M.write(WREL, pairs.reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), tag);
  const GONE = /the new process did not hold it in its queue — it did not run/;
  const LINE = `The message from ${FROM} did not run: the new process did not hold it in its queue. It reaches this conversation on its next turn.`;
  const UNREAD = /the new process's queue could not be read to its end — where the message is cannot be told; it runs if the queue still holds it/;
  const RAN = 'it left the queue (it ran)';
  const handBack = (w) => w.events('peer_message_result').filter((x) => x.ok === false && GONE.test(String(x.reason || '')));
  const backs = (w) => w.events('peer_message_result').filter((x) => x.ok === false);
  const lostLines = (w) => notices(w).filter((x) => x.jump && x.jump.lost === 'restart');
  const heads = (w) => w.evs().filter((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill')));
  const p2 = (w) => (w.starts()[1] ? w.starts()[1].pid : null);
  const p2evs = (w) => w.evs().filter((e) => e.pid === p2(w));
  const at2 = (w, pred) => p2evs(w).findIndex(pred);
  const asked = (w, m) => (p2(w) ? w.rpc(p2(w)).filter((r) => r.method === m) : []);
  const { R0, RR, P0, PR, PT, B0, BR, U0, UR, G0, GR } = await scenes({
    R0: killScene('proof-row', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row' } }),
    RR: killScene('proof-row-red', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row' }, script: mut(PROOF, '', 'no-proof') }),
    P0: killScene('proof-pause', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'pause', STAND_IN_GOAL_TURN_TO_LIST: '2' } }),
    PR: killScene('proof-pause-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'pause', STAND_IN_GOAL_TURN_TO_LIST: '2' }, script: mut(GOAL_READ, "      if (false) { entry.paused.back = true; entry.goalResumed = true;", 'no-goal-read') }),
    PT: killScene('proof-pause-untold', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'pause', STAND_IN_GOAL_TURN_TO_LIST: '2' }, script: mut('const got = await request(\'thread/goal/get\', { threadId: meta.threadId }, 10000, goalHeard);', 'const got = await request(\'thread/goal/get\', { threadId: meta.threadId }, 10000);', 'goal-untold') }),
    B0: killScene('proof-both', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'both', STAND_IN_GOAL_TURN_TO_LIST: '2' } }),
    BR: killScene('proof-both-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'both', STAND_IN_GOAL_TURN_TO_LIST: '2' }, script: mut(PROOF, '', 'no-proof-both') }),
    U0: killScene('proof-unread', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row', STAND_IN_LIST_FAIL_AFTER_RESUME: '1' } }),
    UR: killScene('proof-unread-red', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row', STAND_IN_LIST_FAIL_AFTER_RESUME: '1' }, script: mut(AFTER_PROOF, '', 'old-inference') }),
    G0: killScene('proof-drain', { person: false, settle: false, env: { STAND_IN_DRAIN_ON_LIST: '2' } }),
    GR: killScene('proof-drain-red', { person: false, settle: false, env: { STAND_IN_DRAIN_ON_LIST: '2' }, script: muts([[CHANCE1, '    const began = true;\n'], [CHANCE2, '']], 'verdict-at-list') })});
  // each scene's facts, by FACT under the ceiling (r14323)
  await Promise.all([
    until(() => handBack(R0.w).length >= 1 && lostLines(R0.w).length >= 1, HUNG_MS),
    until(() => RR.w.log().includes(RAN) || backs(RR.w).length >= 1, HUNG_MS),
    until(() => heads(P0.w).length >= 1 && notices(P0.w).length >= 1 && P0.w.events('task_complete').length >= 2, HUNG_MS),
    until(() => heads(PR.w).length >= 1 && notices(PR.w).length >= 1, HUNG_MS),
    until(() => PT.w.events('task_complete').length >= 1, HUNG_MS),
    until(() => handBack(B0.w).length >= 1 && lostLines(B0.w).length >= 1, HUNG_MS),
    until(() => BR.w.log().includes(RAN) || BR.w.log().includes("it waits at the queue's head") || backs(BR.w).length >= 1, HUNG_MS),   // r14479: the goal turn holds the queue to the second list (C2) — the kept road
    until(() => U0.w.events('jump_result').some((x) => x.did === 'kept') || backs(U0.w).length >= 1, HUNG_MS),
    until(() => UR.w.log().includes(RAN) || UR.w.events('jump_result').some((x) => x.did === 'kept'), HUNG_MS),
    until(() => heads(G0.w).length >= 1 && G0.w.events('task_complete').length >= 1, HUNG_MS),
    until(() => handBack(GR.w).length >= 1 && heads(GR.w).length >= 1, HUNG_MS)]);
  { const w = R0.w, n = notices(w), hb = handBack(w), ll = lostLines(w);
    okw(ok, w, hb.length === 1 && backs(w).length === 1 && hb[0].text === TEXT && ll.length === 1 && ll[0].text === LINE && n.length === 2 && n[0].jump.stayed === 'unrun' && !n[0].text.includes('runs now') && asked(w, 'thread/queue/add').length === 0 && heads(w).length === 0, 'ROW LOST: KNOWN GONE (read to its end without it, no turn began) — ONE hand-back, its words back; the notice ends at what stays, then the ONE more line («restart»); never a second add, the message never runs', { backs: backs(w).length, n: n.map((x) => x.text), adds: asked(w, 'thread/queue/add').length, heads: heads(w).length }); }
  okw(ok, RR.w, backs(RR.w).length === 0 && RR.w.log().includes(RAN), 'RED CONTROL (the proof list removed, in a copy): the absent row is read «it left the queue (it ran)» — nothing goes back, nothing is said of it', { backs: backs(RR.w).length });
  { const w = P0.w, e2 = p2evs(w), iG = e2.findIndex((e) => e.ev === 'begin' && /^GOAL-TURN/.test(e.text)), iM = e2.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill')));
    if (!(iG >= 0 && iM > iG && at2(w, (e) => e.ev === 'list' && e.n === 2) < iM)) okw(ok, w, false, 'PAUSE LOST — NOT FORMED: the goal\'s turn did not begin before the message\'s, ending on the second list after the resume (the stand-in forms that order on the lists — the scene\'s order, not a verdict on the product)', { iG, iM });
    else { const n = notices(w);
      okw(ok, w, n.length === 1 && n[0].jump.stayed === 'queued' && JSON.stringify(n[0].jump.back) === JSON.stringify(['goal-resumed']) && !n[0].text.includes('runs now') && n[0].text.includes('and the message waits in the queue of the new process.') && n[0].text.includes('The running goal was paused for the message, but the new process holds it active again.') && asked(w, 'thread/goal/set').length === 0 && heads(w).length === 1, 'PAUSE LOST: the new process read the goal Active — said (the goal fact), never set again; its turn went first, so the ONE notice never says «runs now» (the message waits in the queue); the message then runs once', { n: n.map((x) => x.text), sets: asked(w, 'thread/goal/set').length }); } }
  okw(ok, PR.w, notices(PR.w).some((x) => /runs now on a new process/.test(x.text)) && !notices(PR.w).some((x) => (x.jump.back || []).includes('goal-resumed')), 'RED CONTROL (the goal read removed, in a copy): «runs now» said though the goal\'s turn went first, and the lost pause unsaid', notices(PR.w).map((x) => x.text));
  { // row B-8262: the new process says no word by itself of the goal it holds active again, so the hub is told what it answered, before that goal's turn is over
    const order = (w) => { const at = (is, from = 0) => w.recs.findIndex((r, i) => i >= from && r && r.payload && is(r.payload)), p = at((e) => e.type === 'goal_updated' && e.goal.status === 'paused'), a = at((e) => e.type === 'goal_updated' && e.goal.status === 'active', p + 1), end = at((e) => e.type === 'task_complete', p + 1); return p < 0 || end < 0 ? 'not formed' : a >= 0 && a < end ? 'told' : 'later'; };
    okw(ok, [P0.w, PT.w], order(P0.w) === 'told' && order(PT.w) === 'later', 'PAUSE LOST: the page shows the goal as running once the new process was read; RED CONTROL (its answer not told, in a copy): it shows it as paused through that whole turn', [order(P0.w), order(PT.w)]); }
  { const w = B0.w, n = notices(w);
    okw(ok, w, handBack(w).length === 1 && backs(w).length === 1 && lostLines(w).length === 1 && n.length === 2 && n[0].jump.stayed === 'unrun' && JSON.stringify(n[0].jump.back) === JSON.stringify(['goal-resumed']) && asked(w, 'thread/queue/add').length === 0 && asked(w, 'thread/goal/set').length === 0 && heads(w).length === 0, 'BOTH LOST: known gone once the turn that began (the goal\'s) carried another message — the notice ends at what stays with the goal fact, then the ONE more line; ONE hand-back, no add, the goal never set again', { n: n.map((x) => x.text), backs: backs(w).length }); }
  okw(ok, BR.w, backs(BR.w).length === 0 && BR.w.log().includes("it waits at the queue's head") && !BR.w.log().includes(RAN), 'RED CONTROL (both lost, the proof list removed, in a copy): the goal\'s turn holds the queue to the second list (C2), so the run bound meets it — the lost row is said to wait at the queue\'s head, nothing goes back (r14480 (b): the one road its scene forms)', { backs: backs(BR.w).length });
  { const w = U0.w, kept = w.events('jump_result').filter((x) => x.did === 'kept');
    okw(ok, w, kept.length === 1 && UNREAD.test(String(kept[0].why || '')) && backs(w).length === 0 && !w.log().includes(RAN) && w.log().includes("the new process's queue could not be read") && notices(w).every((x) => !x.text.includes('runs now')), 'LIST REFUSED: NOT KNOWN — said kept with its own words, nothing handed back, never «it ran», and the notice claims no run', { kept, backs: backs(w).length, n: notices(w).map((x) => x.text) }); }
  okw(ok, UR.w, UR.w.log().includes(RAN) && !UR.w.events('jump_result').some((x) => x.did === 'kept'), 'RED CONTROL (the old inference, in a copy): the row the unread list could not place is read «it ran»');
  { const w = G0.w, e2 = p2evs(w), iT = e2.findIndex((e) => e.ev === 'took'), iL = e2.findIndex((e) => e.ev === 'list' && e.rows === 0), iB = e2.findIndex((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill')));
    if (!(iT >= 0 && iL > iT && iB > iL)) okw(ok, w, false, 'DRAIN IN FLIGHT — NOT FORMED: the proof list did not answer between the row\'s leaving and its turn\'s start (the stand-in forms that order on the lists — the scene\'s order, not a verdict on the product)', { iT, iL, iB });
    else okw(ok, w, heads(w).length === 1 && backs(w).length === 0 && lostLines(w).length === 0 && w.log().includes('the message is NOT there'), 'DRAIN IN FLIGHT (r14363 ADDITION ONE): the list answered without the row while its turn was on its way — the drain\'s chance awaited: the message runs ONCE and nothing goes back', { heads: heads(w).length, backs: backs(w).length }); }
  okw(ok, GR.w, handBack(GR.w).length === 1 && heads(GR.w).length === 1, 'RED CONTROL (the verdict taken at the list\'s answer, in a copy): handed back AND run', { backs: backs(GR.w).length, heads: heads(GR.w).length });
  for (const s of [R0, RR, P0, PR, PT, B0, BR, U0, UR, G0, GR]) await s.w.end();
});

// ── THE ROW PROOF's ROUND (r14364, round 343): A — never «known gone» over a turn that showed nothing; B — the frames held through the
// drain's chance on the absent road; C1 / C3 — the roads after a restart that had no leg ──
section('PROOF 2 — r14364: a turn that showed nothing is no proof (not known, kept); the frames stay held through the drain\'s chance; «left, it ran» only where the proof held the row; the live notice', async (ok) => {
  const UNTOLD_CUT = '  const untold = turns.filter((t) => !notIt(t));\n';
  const HOLD_CUT = '  if (!holdAbsent) openAfterRestart();   // the held and the not-read roads open them at once, as built\n';
  const UNREAD_ROAD = "    if (entry.proof && entry.proof.state !== 'held') {   // B-60a0 U5 (r14363): its proof list was not read — nothing is claimed of where it is\n";
  const C1_DELETE = "      if (pr && !afterProof() && !cidTurns.has(entry.cid)) { pr.lostTrack = true; log(`jump: thread/queue/delete said deleted:false for ${entry.qid} — ${!own() ? 'its watch passed to another kill' : pr.state === 'held' ? 'no turn began on the new process after its proof list' : pr.state === 'unread' ? 'its proof list was not read' : 'its proof list did not hold it'}: where it went cannot be told`); return 'kept'; }\n";   // r14408: the line as it stands at the tip
  const LIVE = "  if (ke && ke.level === 'kill' && ke.goalResumed && !ke.told && !ke.left && !ke.ending && ke.proof && ke.proof.state === 'held' && restartTurnIds.includes(t) && c !== ke.cid) { ke.stayed = 'queued'; sayJump(ke); }\n";
  const GONE = /the new process did not hold it in its queue — it did not run/;
  const UNTOLD = /the new process's queue, read to its end, did not hold it, and a turn that began on it could not be told apart from its own within the bound — where the message is cannot be told/;
  const UNREAD = /the new process's queue could not be read to its end — where the message is cannot be told; it runs if the queue still holds it/;
  const RAN = 'it left the queue (it ran)';
  const backs = (w) => w.events('peer_message_result').filter((x) => x.ok === false);
  const handBack = (w) => backs(w).filter((x) => GONE.test(String(x.reason || '')));
  const lostLines = (w) => notices(w).filter((x) => x.jump && x.jump.lost);
  const kept = (w) => w.events('jump_result').filter((x) => x.did === 'kept');
  const heads = (w) => w.evs().filter((e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill')));
  const p2 = (w) => (w.starts()[1] ? w.starts()[1].pid : null);
  const p2evs = (w) => w.evs().filter((e) => e.pid === p2(w));
  const at = (w, pred) => p2evs(w).findIndex(pred);
  const held = (text) => async (w) => { w.send({ type: 'chat-input', text, msgId: 'm-' + text.slice(0, 6) }); await until(() => w.log().includes('held until the kill'), HUNG_MS); };
  const P_HELD = 'P-HELD a person\'s message typed while the process was replaced';
  const ACTOFF = "function actOff(entry) { if (jumpAct && jumpAct.entry === entry) { clearTimeout(jumpAct.bound); jumpAct = null; } }";
  const WATCH_ENV = { STAND_IN_RESUME_NO_DRAIN: '1', STAND_IN_REFUSE: 'thread/queue/start,thread/queue/delete', STAND_IN_DRAIN_AT_LIST: '3' };
  const SECOND_WAIT = '  if (!cidTurns.has(cid) && turns.length) await awaitJumpFact(() => cidTurns.has(cid) || turns.every(notIt), Date.now() + JUMP_PROOF_BOUND_MS);';
  const LATE_ENV = { STAND_IN_DRAIN_ON_LIST: '2', STAND_IN_ITEM_LATE_MS: '6000' };   // r14630 (f): 6 s against the 2 s run bound (the proof bound 15 s)
  const { A1, A1R, A2, HB, HBR, UB, UBR, SD, SDR, SL, P1, P1R, MW, MWR, IL, ILR } = await scenes({
    A1: killScene('p2-untold', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row', STAND_IN_TURN_AT_RESUME: 'silent' } }),
    A1R: killScene('p2-untold-red', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row', STAND_IN_TURN_AT_RESUME: 'silent' }, script: mut(UNTOLD_CUT, '  const untold = [];\n', 'untold-cut') }),
    A2: killScene('p2-agentfirst', { person: false, settle: false, env: { STAND_IN_LOSE_AT_RESUME: 'row', STAND_IN_TURN_AT_RESUME: 'agentfirst' } }),
    HB: killScene('p2-hold', { person: false, settle: false, env: { STAND_IN_DRAIN_LATE_MS: '300' }, during: held(P_HELD) }),
    HBR: killScene('p2-hold-red', { person: false, settle: false, env: { STAND_IN_DRAIN_LATE_MS: '300' }, during: held(P_HELD), script: mut(HOLD_CUT, '  openAfterRestart();\n', 'frames-first') }),
    UB: killScene('p2-unread-turn', { person: false, settle: false, env: { STAND_IN_LIST_FAIL_AFTER_RESUME: '1', STAND_IN_RESUME_NO_DRAIN: '1' }, during: held('HOLD-U3 a person\'s message that runs on') }),
    UBR: killScene('p2-unread-turn-red', { person: false, settle: false, env: { STAND_IN_LIST_FAIL_AFTER_RESUME: '1', STAND_IN_RESUME_NO_DRAIN: '1' }, during: held('HOLD-U3 a person\'s message that runs on'), script: mut(UNREAD_ROAD, '    if (false) {\n', 'unread-road-cut') }),
    SD: killScene('p2-drops', { person: false, settle: false, env: { STAND_IN_RESUME_NO_DRAIN: '1', STAND_IN_START_DROPS: '1' } }),
    SDR: killScene('p2-drops-red', { person: false, settle: false, env: { STAND_IN_RESUME_NO_DRAIN: '1', STAND_IN_START_DROPS: '1' }, script: mut(C1_DELETE, '', 'c1-cut') }),
    SL: killScene('p2-drops-list', { person: false, settle: false, env: { STAND_IN_RESUME_NO_DRAIN: '1', STAND_IN_START_DROPS: '1', STAND_IN_REFUSE: 'thread/queue/delete' } }),
    P1: killScene('p2-live', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'pause', STAND_IN_GOAL_TURN_TO_LIST: '2', STAND_IN_GOAL_ITEM_LATE: '1' } }),
    P1R: killScene('p2-live-red', { person: false, settle: false, env: { STAND_IN_GOAL_ACTIVE: OBJ, STAND_IN_LOSE_AT_RESUME: 'pause', STAND_IN_GOAL_TURN_TO_LIST: '2', STAND_IN_GOAL_ITEM_LATE: '1' }, script: mut(LIVE, '', 'live-cut') }),
    MW: killScene('p2-watch', { person: false, settle: false, env: WATCH_ENV }),
    MWR: killScene('p2-watch-red', { person: false, settle: false, env: WATCH_ENV, script: mut(ACTOFF, "function actOff(entry) { if (jumpAct && jumpAct.entry === entry) { clearTimeout(jumpAct.bound); jumpAct = null; if (entry.level === 'kill') restartWatch = false; } }", 'watch-off-at-actoff') }),
    IL: killScene('p2-itemlate', { person: false, settle: false, env: LATE_ENV }),
    ILR: killScene('p2-itemlate-red', { person: false, settle: false, env: LATE_ENV, script: mut(SECOND_WAIT, '  if (!cidTurns.has(cid) && turns.length) await awaitJumpFact(() => cidTurns.has(cid) || turns.every(notIt), Date.now() + JUMP_RUN_BOUND_MS);', 'second-wait-run-bound') })});
  await Promise.all([
    until(() => kept(A1.w).length >= 1 || backs(A1.w).length >= 1, HUNG_MS),
    until(() => backs(A1R.w).length >= 1 || kept(A1R.w).length >= 1, HUNG_MS),
    until(() => handBack(A2.w).length >= 1 && lostLines(A2.w).length >= 1, HUNG_MS),
    until(() => heads(HB.w).length >= 1 && HB.w.evs().some((e) => e.ev === 'begin' && e.text.startsWith('P-HELD')) && HB.w.events('task_complete').length >= 2, HUNG_MS),
    until(() => backs(HBR.w).length >= 1 && heads(HBR.w).length >= 1, HUNG_MS),
    until(() => kept(UB.w).length >= 1 || backs(UB.w).length >= 1, HUNG_MS),
    until(() => kept(UBR.w).length >= 1 || backs(UBR.w).length >= 1, HUNG_MS),
    until(() => kept(SD.w).length >= 1 || backs(SD.w).length >= 1 || SD.w.log().includes(RAN), HUNG_MS),
    until(() => SDR.w.log().includes(RAN) || kept(SDR.w).length >= 1, HUNG_MS),
    until(() => backs(SL.w).length >= 1 || kept(SL.w).length >= 1, HUNG_MS),
    until(() => heads(P1.w).length >= 1 && notices(P1.w).length >= 1 && P1.w.events('task_complete').length >= 2, HUNG_MS),
    until(() => heads(P1R.w).length >= 1 && notices(P1R.w).length >= 1, HUNG_MS),
    until(() => (MW.w.log().includes('already left the queue (it ran)') || backs(MW.w).length >= 1) && MW.w.events('task_complete').length >= 1, HUNG_MS),   // r14480 (b): the scene refuses the delete — the LIST road's words
    until(() => (backs(MWR.w).length >= 1 || MWR.w.log().includes('already left the queue (it ran)')) && MWR.w.events('task_complete').length >= 1, HUNG_MS),
    until(() => (heads(IL.w).length >= 1 && IL.w.events('task_complete').length >= 1) || kept(IL.w).length >= 1 || backs(IL.w).length >= 1, HUNG_MS),
    until(() => (kept(ILR.w).length >= 1 || backs(ILR.w).length >= 1) && ILR.w.events('task_complete').length >= 1, HUNG_MS)]);
  // A — a turn that showed NOTHING is no proof: not known, kept, nothing handed back
  okw(ok, A1.w, kept(A1.w).length === 1 && UNTOLD.test(String(kept(A1.w)[0].why || '')) && backs(A1.w).length === 0 && lostLines(A1.w).length === 0 && notices(A1.w).every((x) => !x.text.includes('runs now')) && A1.w.log().includes('NOT KNOWN: kept, nothing handed back'), 'A: the list read to its end without the row, a turn that began showed NOTHING within the bound — NOT KNOWN: kept with its own words (the list WAS read), no hand-back, no «did not run» line, the notice claims no run', { kept: kept(A1.w), backs: backs(A1.w).length });
  okw(ok, A1R.w, backs(A1R.w).length === 1 && handBack(A1R.w).length === 1, 'RED CONTROL A (the check cut, in a copy): the turn that showed nothing is read as another message\'s — the message is handed back', { backs: backs(A1R.w).length });
  okw(ok, A2.w, handBack(A2.w).length === 1 && lostLines(A2.w).length === 1 && lostLines(A2.w)[0].jump.lost === 'restart' && heads(A2.w).length === 0, 'A (2): a turn whose FIRST item is no user item (an agent item) is not the message\'s — KNOWN GONE as before: ONE hand-back, the line «restart»', { backs: backs(A2.w).length });
  // B — the frames held through the drain's chance: the person's turn never begins inside it
  { const w = HB.w, iM = at(w, (e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), iP = at(w, (e) => e.ev === 'begin' && e.text.startsWith('P-HELD'));
    if (w.log().includes('no turn began on the new process within')) okw(ok, w, false, 'B — NOT FORMED: the stand-in\'s late drain did not begin inside the run bound (the scene\'s order, not a verdict on the product)', { iM, iP });
    else okw(ok, w, iM >= 0 && iP > iM && heads(w).length === 1 && backs(w).length === 0 && lostLines(w).length === 0, 'B: the row absent (the drain took it), a person\'s message held in the restart — the frames stay held through the drain\'s chance: the message\'s own turn is its witness, the person\'s turn begins after it, nothing goes back', { iM, iP, backs: backs(w).length }); }
  { const w = HBR.w, iM = at(w, (e) => e.ev === 'begin' && e.text.startsWith(HEAD('kill'))), iP = at(w, (e) => e.ev === 'begin' && e.text.startsWith('P-HELD'));
    if (!(iP >= 0 && iM > iP)) okw(ok, w, false, 'RED CONTROL B — NOT FORMED: the person\'s turn did not begin before the drain\'s (the scene\'s order)', { iM, iP });
    else okw(ok, w, handBack(w).length === 1 && heads(w).length === 1, 'RED CONTROL B (the frames opened first, in a copy): the person\'s turn begins first, «known gone» is said over it, the drain runs the row after — handed back AND run', { backs: backs(w).length }); }
  // C3 — the run bound's kept road where the proof was NOT read and another turn began first
  { const w = UB.w, k = kept(w);
    okw(ok, w, k.length === 1 && UNREAD.test(String(k[0].why || '')) && !/waits at the head of the queue/.test(String(k[0].why || '')) && backs(w).length === 0 && w.evs().some((e) => e.ev === 'begin' && e.text.startsWith('HOLD-U3')), 'C3: the proof NOT read, a person\'s turn began first — kept with the not-read words, never «it waits at the head of the queue», nothing handed back', { k }); }
  okw(ok, UBR.w, kept(UBR.w).some((x) => /waits at the head of the queue/.test(String(x.why || ''))), 'RED CONTROL C3 (the not-read branch cut, in a copy): «it waits at the head of the queue» — a place the unread list never showed', kept(UBR.w));
  // C1 — after a restart «left, it ran» by inference only where the proof HELD the row and a turn began after it
  okw(ok, SD.w, kept(SD.w).length === 1 && backs(SD.w).length === 0 && !SD.w.log().includes(RAN) && SD.w.log().includes('no turn began on the new process after its proof list'), 'C1 (the delete road): the proof held the row, the wrapper\'s start took it and began nothing, the delete said «not deleted» — no turn began after the proof: kept, never «it ran»', { kept: kept(SD.w), backs: backs(SD.w).length });
  okw(ok, SDR.w, SDR.w.log().includes(RAN) && kept(SDR.w).length === 0, 'RED CONTROL C1 (the check cut, in a copy): «it left the queue (it ran)» — said of a row no turn took');
  okw(ok, SL.w, backs(SL.w).length === 1 && /its turn did not begin after the wrapper's start/.test(String(backs(SL.w)[0].reason || '')) && !SL.w.log().includes(RAN), 'C1 (the list road): the delete refused, the fresh list without the row, the proof held it and no turn began after — gone, as before: ONE hand-back', backs(SL.w));
  // C3 — the live notice: the goal's turn shows its first item after the proof
  { const w = P1.w, iI = at(w, (e) => e.ev === 'goal-item'), iL = at(w, (e) => e.ev === 'list' && e.n === 1);
    if (!(iL >= 0 && iI > iL)) okw(ok, w, false, 'C3 live — NOT FORMED: the goal\'s turn showed its item before the proof list answered (the scene\'s order)', { iI, iL });
    else { const n = notices(w);
      okw(ok, w, n.length === 1 && n[0].jump.stayed === 'queued' && JSON.stringify(n[0].jump.back) === JSON.stringify(['goal-resumed']) && !n[0].text.includes('runs now') && heads(w).length === 1, 'C3 live: the goal\'s turn showed its first item AFTER the proof — the ONE notice is said at that item (the message waits in the queue), never «runs now»', n.map((x) => x.text)); } }
  okw(ok, P1R.w, notices(P1R.w).some((x) => /runs now on a new process/.test(x.text)), 'RED CONTROL C3 live (the live notice cut, in a copy): «runs now» said after the goal\'s turn went first', notices(P1R.w).map((x) => x.text));
  // r14382 M1 — the restart watch ends AFTER the verdict: the proof held the row, the wrapper's start and the delete refused, the drain takes
  // the row and begins its turn while the fresh list is read, the list answers without it before that turn shows its user item
  { const w = MW.w, iD = at(w, (e) => e.ev === 'drain-at-list'), iL = at(w, (e) => e.ev === 'list' && e.n === 3), iI = at(w, (e) => e.ev === 'item-late');
    if (!(iD >= 0 && iL > iD && iI > iL)) okw(ok, w, false, 'M1 — NOT FORMED: the fresh list did not answer between the drained turn\'s start and its user item (the scene\'s order)', { iD, iL, iI });
    else okw(ok, w, backs(w).length === 0 && lostLines(w).length === 0 && w.log().includes('already left the queue (it ran)') && heads(w).length === 1, 'M1: a turn that began on the new process while the fresh list was read is COUNTED (the watch ends after the verdict) — «left, it ran», nothing goes back; the message ran once', { backs: backs(w).length, heads: heads(w).length }); }
  okw(ok, MWR.w, backs(MWR.w).length === 1 && heads(MWR.w).length === 1, 'RED CONTROL M1 (the watch off at actOff, in a copy): the turn is not counted, the held proof reads «gone» — handed back AND run', { backs: backs(MWR.w).length, heads: heads(MWR.w).length });
  // r14406 (4) — the user item 6 s after its turn's start: later than the run bound, inside the proof bound; r14630 (f): NOT FORMED by name
  // where it came within the run bound of the proof list (the wrapper's own clock)
  const lateAt = (w) => { const t = (re) => { const l = w.log().split('\n').find((x) => re.test(x)); const m = l && /^\[([^\]]+)\]/.exec(l); return m ? Date.parse(m[1]) : NaN; }; return t(/its first item: userMessage/) - t(/the new process's queue read to its end — the message is NOT there/); };
  if (!(lateAt(IL.w) > 2000)) okw(ok, IL.w, false, '(4) — NOT FORMED: the message\'s user item came within the run bound (2 s) of the proof list — the second wait was not the one that carried it (the scene\'s order)', { late: lateAt(IL.w) });
  else okw(ok, IL.w, heads(IL.w).length === 1 && backs(IL.w).length === 0 && kept(IL.w).length === 0 && lostLines(IL.w).length === 0 && notices(IL.w).length === 1 && /runs now on a new process/.test(notices(IL.w)[0].text), '(4) r14406: the message\'s user item 6 s after its turn\'s start (the real program showed 1.4 s) — the wait takes the proof bound: nothing handed back, nothing kept, the ONE notice at its witness', { kept: kept(IL.w), backs: backs(IL.w).length });
  if (!kept(ILR.w).length) okw(ok, ILR.w, false, 'RED CONTROL (4) — NOT FORMED: the late item came inside the run bound (the scene\'s order)', { heads: heads(ILR.w).length });
  else okw(ok, ILR.w, kept(ILR.w).length === 1 && heads(ILR.w).length === 1, 'RED CONTROL (4) (the run bound on the second wait, in a copy): NOT KNOWN said, kept — then the message runs', { kept: kept(ILR.w) });
  for (const s of [A1, A1R, A2, HB, HBR, UB, UBR, SD, SDR, SL, P1, P1R, MW, MWR, IL, ILR]) await s.w.end();
});

// ── THE WATCH IS ITS ACT's OWN STATE (r14389): a second kill restarts while the end of the first still waits — the first's end never turns
// off the second's watch, and a watch passed to another is NOT KNOWN to the first ──
section('PROOF 3 — r14389: the restart watch is its act\'s own — a first kill\'s end, still waiting when a second kill restarts, never ends the second\'s watch', async (ok) => {
  const OWN_END = "function restartWatchEnd(entry) { if (entry && entry.level === 'kill' && restartCid === entry.cid) { restartWatch = false; restartCid = ''; } }";
  const OWN_COUNT = "  const own = () => !!pr && restartCid === entry.cid;";
  const OWN_ENV = { STAND_IN_RESUME_NO_DRAIN: '1', STAND_IN_REFUSE: 'thread/queue/start,thread/queue/delete', STAND_IN_DELETE_HOLD_AT: '2', STAND_IN_DRAIN_AFTER_DELETE: '1', CODEX_WEBUI_JUMP_RUN_MS: '20000' };   // the bound lengthened to FORM the order: the first's list (to the ended process) times out at 15 s, before the second's count is read
  const TEXT2 = TEXT + ' (the second kill)';
  const p = (w, k) => (w.starts()[k - 1] ? w.starts()[k - 1].pid : null);
  const backs2 = (w) => w.events('peer_message_result').filter((x) => x.ok === false && x.text === TEXT2);
  const runs2 = (w) => w.evs().filter((e) => e.ev === 'begin' && e.text.includes('(the second kill)'));
  const RAN2 = 'the queued message already left the queue (it ran)';
  const scene = async (tag, script) => {
    const S = await killScene(tag, { person: false, settle: false, env: OWN_ENV, ...(script ? { script } : {}) });
    const w = S.w;
    await until(() => !!p(w, 2) && w.rpc(p(w, 2)).some((r) => r.method === 'thread/queue/delete'), HUNG_MS);   // the first kill's delete taken by the new process, never answered
    w.send({ type: 'chat-input', text: 'HOLD-P2 a person\'s turn the second kill ends', msgId: 'm-own' });
    await until(() => !!p(w, 2) && w.rpc(p(w, 2)).some((r) => r.method === 'turn/start'), HUNG_MS);
    await until(() => w.events('task_started').length >= 2, HUNG_MS);
    w.send(frame('kill', TEXT2, { jumpId: 'agent-groups:g-00000001:gm-2' }));
    await until(() => answers(w).filter((x) => x.jump && x.jump.did === 'killed').length >= 2, HUNG_MS);
    await until(() => (w.log().includes(RAN2) || backs2(w).length >= 1) && runs2(w).length >= 1, HUNG_MS);
    return w;
  };
  const { O0, OR } = await scenes({O0: scene('own-watch'), OR: scene('own-watch-red', M.write(WREL, [[OWN_END, "function restartWatchEnd(entry) { if (entry && entry.level === 'kill') { restartWatch = false; restartCid = ''; } }"], [OWN_COUNT, '  const own = () => !!pr;']].reduce((t, [a, b]) => editAnchor(t, a, b, WREL), WSRC), 'watch-shared'))});
  { const w = O0, lg = w.log(), iT = lg.indexOf('jump: thread/queue/list failed'), iS = lg.lastIndexOf("the wrapper starts the message's row");
    if (!(iT >= 0 && iS > iT)) okw(ok, w, false, 'PROOF 3 — NOT FORMED: the first kill\'s end did not end (its list to the ended process timing out) before the second\'s count was read (the scene\'s order)', { iT, iS });
    else okw(ok, w, w.log().includes(RAN2) && backs2(w).length === 0 && runs2(w).length === 1, 'PROOF 3 (r14389): the first kill\'s end, waiting when the second kill restarted, ended after it — it did NOT end the second\'s watch: the second\'s drained turn is counted, «left, it ran», nothing goes back, it ran once', { backs: backs2(w).length, runs: runs2(w).length }); }
  okw(ok, OR, backs2(OR).length === 1 && runs2(OR).length === 1, 'RED CONTROL PROOF 3 (the watch shared, in a copy): the first kill\'s end turns off the second\'s watch — the second\'s held proof reads «gone»: handed back AND run', { backs: backs2(OR).length, runs: runs2(OR).length });
  await O0.end(); await OR.end();
});

section('INPUT — r14561 / r14570: a frame a leg writes to a wrapper that no longer reads is HEARD — its scene keeps what it met and the writer lives (its red: the pipe\'s error unheard, in a copy of the helper — the writer dies)', async (ok) => {
  // THE SCENE BY CONSTRUCTION: a «wrapper» that closes its own input, says so (a fact, never a clock) and lives — a write after that fact meets
  // no reader, certainly (EPIPE). Each side is a driver of its own started by the helper (its death is the driver's, never this suite's); the
  // driver WATCHES an unheard error (uncaughtExceptionMonitor: watched, never handled — the process still ends by it) and says its code
  const closer = path.join(ROOT, 'input-closer.cjs'), driver = path.join(ROOT, 'input-driver.mjs');
  fs.writeFileSync(closer, [
    "const fs = require('fs'); const parent = process.ppid;",
    "fs.closeSync(0);   // the only reader of its input gone",
    "process.stdout.write(JSON.stringify({ type: 'input_closed' }) + '\\n');",
    "setInterval(() => { if (process.ppid !== parent) process.exit(0); }, 100);   // lives until ended by its handle, or its driver is gone",
  ].join('\n') + '\n');
  fs.writeFileSync(driver, [
    "import { pathToFileURL } from 'node:url';",
    "const say = (o) => process.stdout.write(JSON.stringify(o) + '\\n');",
    "process.on('uncaughtExceptionMonitor', (e) => say({ type: 'unheard', code: (e && e.code) || String((e && e.message) || e) }));",
    "const { makeStart, until } = await import(pathToFileURL(process.env.INPUT_HELPER).href);",
    "const hung = Number(process.env.INPUT_HUNG), w = makeStart(process.cwd())('closer', { script: process.env.INPUT_CLOSER });",
    "if (!(await until(() => w.recs.some((r) => r && r.type === 'input_closed'), hung))) { say({ type: 'formed', formed: false }); await w.end(); process.exit(3); }",
    "say({ type: 'formed', formed: true });",
    "w.send({ type: 'chat-input', text: 'a frame to no reader', msgId: 'm-none' });",
    "await until(() => w.inputLost.length >= 1, hung);",
    "say({ type: 'met', met: w.inputLost });",
    "await w.end();",
    "process.exit(0);",
  ].join('\n') + '\n');
  const HREL = 'scripts/lib/codex-jump-legs.mjs';
  const drive = (tag, helper) => start(tag, { script: driver, env: { INPUT_HELPER: helper, INPUT_CLOSER: closer, INPUT_HUNG: String(HUNG_MS) } });
  const I0 = drive('input-heard', path.join(REPO, HREL));
  const IR = drive('input-unheard-red', M.write(HREL, editAnchor(read(HREL), "    k.stdin.on('error', () => { });\n", '', HREL), 'listener-off'));
  await until(() => I0.gone() && IR.gone(), HUNG_MS);
  const said1 = (w, type) => w.recs.find((r) => r && r.type === type) || null;
  const facts = (w) => ({ exit: w.k.exitCode, signal: w.k.signalCode, formed: said1(w, 'formed'), met: said1(w, 'met'), unheard: said1(w, 'unheard') });
  for (const [w, name] of [[I0, 'INPUT'], [IR, 'RED CONTROL INPUT']]) if (!(said1(w, 'formed') || {}).formed) ok(false, `${name} — NOT FORMED: the closer never said its input closed (the scene's order, not a verdict)`, facts(w));
  if ((said1(I0, 'formed') || {}).formed) { const m = (said1(I0, 'met') || {}).met || [];
    ok(I0.k.exitCode === 0 && !said1(I0, 'unheard') && m.length === 1 && m[0].code === 'EPIPE' && m[0].type === 'chat-input', 'INPUT (r14570): a frame written to a wrapper that no longer reads is HEARD — its scene keeps what it met (EPIPE, the frame\'s type) and the writer lives', facts(I0)); }
  if ((said1(IR, 'formed') || {}).formed) ok(IR.k.exitCode !== 0 && (said1(IR, 'unheard') || {}).code === 'EPIPE' && !said1(IR, 'met'), 'RED CONTROL INPUT (the pipe\'s error unheard, in a copy of the helper): the writer DIES of the unheard «write EPIPE» before any verdict — the first try at C2', facts(IR));
  await I0.end(); await IR.end();
});

await runSections(SECTIONS, [[0, 2, 4], [1, 3], [5], [6, 7, 8], [9], [10], [11]], ok);
// r14570: a frame a leg wrote that met no reader where no leg of its own said it — said BY NAME (the scene, what it met)
{ const met = ALL.filter((w) => w.inputLost.length && !w.inputSaid).map((w) => ({ scene: path.basename(w.d), met: w.inputLost }));
  ok(met.length === 0, `every frame a leg wrote went to a wrapper still to read it (${ALL.length} scenes; r14570)`, met); }
// r14630 (a): a scene whose start did not form (the helper's up or running answered false within its 8 s, a window frame not written,
// law five's settings unseen) — NOT FORMED BY NAME (the scene, what did not form)
{ const unf = ALL.filter((w) => w.unformed && w.unformed.length).map((w) => ({ scene: path.basename(w.d), unformed: w.unformed }));
  ok(unf.length === 0, `every scene formed its start (${ALL.length} scenes; r14630) — else NOT FORMED by name`, unf); }
if (WAITED_OUT.length) console.log(`\nWAITED OUT — ${WAITED_OUT.length} wait(s) reached the ceiling of ${HUNG_MS} ms (r14323: each a hung scene's end, to be cured): ${[...new Set(WAITED_OUT)].map((a) => `${a} ×${WAITED_OUT.filter((x) => x === a).length}`).join(' · ')}`);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
