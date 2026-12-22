#!/usr/bin/env node
// STOP AND THE PERMISSION MODE GO BY A ROAD THAT KNOWS WHETHER THEY ARRIVED (row B-54e3's follow, 主开发 r15374). Both were written bare: into a
// bridge that forwards nothing they were lost in silence, and a Stop's second step, two seconds after the press, ended the PROGRAM although the
// first step had never been heard. The scenes drive src/server/press-road.js with the real parts of scripts/lib/bridge-world.mjs.
//   ① heard: the second step's clock begins at the wrapper's word; the turn over by then ⇒ no second step; idle said and another turn begun ⇒ none
//   ② NOT HEARD ⇒ NOTHING IS SIGNALLED: it goes once more through the healed bridge, then it is said and every mark is off again
//   ③ a bridge that never spoke is handed nothing: the Stop goes at the connect, once; behind the typed lines that were given before it, one pressed
//     while they are being replayed too
//   ④ the second time only while its turn stands: another turn ⇒ not sent, said; no turn ⇒ nothing to stop, nothing said
//   ⑤ wrappers that do not name the line they read: any byte since the write counts, as the typed message has it; none ⇒ nothing is signalled
//   ⑥ an Allow that has not gone is taken off by a later Stop, the hub's own under bypass too: its card asks
//   ⑦ a new message of the person takes a waiting Stop off, by the real sender; an agent's dispatch does not
//   ⑧ the product's own stop: done and said once it was read, no page told; taking a person's place it stays the person's; the engine's own function:
//     its policy line and «turn stopped» only then, a lost one said and its mark back
//   ⑨ the permission mode: the last press wins; not delivered ⇒ the badge back, said, no restart offered (the page's own handler); on a Codex
//     and an ACP conversation it is the person's pick once its line went and the wrapper's record names it, each press by its own note, never one
//     that was lost; the page hears each confirmation, so a later loss turns its badge back to the mode that runs (主开发 r15727, r15748)
//   ⑩ the page's half of a lost Stop: the running line stays and the button is live again
//   ⑪ the ladder, the end of the process, an end under way, another machine, another harness and the turn mark its reader sets
//   ⑫ the wiring and the words
// RED CONTROLS: copies of the product with ONE edit. PURE of processes: a process number here is one no process can hold, and it has no recorded
// birth, so the second step is SAID where it would signal (src/adapters/claude-code.js) — that sentence is what the legs read.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, require, read, realTimeout, sleep, until, HEAL_MS, giveConsoleBack, bridge, spawned, setNextBridge, journal, ROAD, PRESS, TYPED, CLAUDE, CODEX_STREAM, ACP_STREAM, N, REAL, copyOf, world, callOf, askOf, deafAfterAsk } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const SECOND_MS = 80;   // more than the second step's two seconds on this clock
const NAMED = { pid: noProcessPid(900), streaming: true, caps: { receipts: true } }, OLDER = { ...NAMED, caps: {} };
/** a conversation in a turn; `stop` = the press of a person's page */
const inTurn = (K = REAL, { acks = 'named', sidecar = NAMED, ...more } = {}) => {
  const w = world(K, { acks, sidecar, ...more }), said = [];
  Object.assign(w.s, { _isStreaming: true, _turnOpenedAt: 1000, _childPid: noProcessPid(901) });
  w.stop = (o = { person: true }) => K.PR.pressStop(w.s, w.id, K.adapter, { say: (x) => said.push(x), ...o });
  w.second = () => said.length;   // the second step was reached
  w.codes = () => w.told().map((t) => t[0]).join();
  w.marks = () => [w.s._turnPersonStop === true, (w.s._stopAskedAt || 0) > 0].join();   // «stopped by the person», «a Stop is settling»
  w.lines = () => w.prog.lines.join();
  w.deaf = () => w.on(bridge({ prog: w.prog }));
  return w;
};
const LOST = 'stop-undelivered';
/** the next bridge connects by itself in the first moment of its life: before the typed lines it is to forward are replayed (half a second) */
const opens = (w, then = () => { }) => setNextBridge(() => { const b = bridge({ prog: w.prog }); realTimeout(() => { b.connect(); then(); }, 1); return b; });
const cut = (src, from, to) => { const a = src.indexOf(from), z = src.indexOf(to, a); if (a < 0 || z < 0) throw new Error(`not in the file: ${from}`); return src.slice(a, z).trim(); };

console.log('— ① a Stop that was read —');
{
  const w = inTurn(); await sleep(2); w.stop();
  const at = [w.lines(), !!w.s._interruptTimer];
  await until(() => !!w.s._interruptTimer, 500); const armed = w.second();
  await sleep(SECOND_MS);
  ok(at[0] === 'interrupt' && at[1] === false && armed === 0 && w.second() === 1, 'written at the press; the two seconds begin at the wrapper\'s word, and the turn that still streams then gets the second step', { at, second: w.second() });
  ok(w.marks() === 'true,true' && w.codes() === '' && spawned.length === 0, 'its marks stand, nothing is said', { marks: w.marks(), told: w.told() });
  w.done();
  const over = inTurn(); await sleep(2); over.stop(); over.writeSide({ ...NAMED, streaming: false }); await sleep(SECOND_MS);
  ok(over.second() === 0, 'the turn ended inside them: no second step'); over.done();
  // the CLI said idle (the reader takes the settling mark off at that word), then a queued message's turn began
  const next = async (K) => { const v = inTurn(K); await sleep(2); v.stop(); await until(() => !!v.s._interruptTimer, 500); v.s._stopAskedAt = 0; await sleep(SECOND_MS); v.done(); return v.second(); };
  const calm = await next(REAL), red = await next(copyOf('no-idle-asked', { [CLAUDE]: [['      if (settling && !(session._stopAskedAt > 0)) return;', '      ']] }));
  ok(calm === 0 && red === 1, 'the program was idle since and another turn runs: it is not signalled; RED (not asked): the next turn\'s program is ended', { calm, red });
  // the turn ends, and a queued message's begins, between the write and the wrapper's word
  const late = async (K) => { const v = inTurn(K, { acks: null }); await sleep(2); v.stop(); Object.assign(v.s, { _stopAskedAt: 0, _turnOpenedAt: 2000 }); const id = JSON.parse(v.first.written.at(-1)).request_id; v.first.say({ type: '_stdin_ack', msg_id: id }); await sleep(SECOND_MS); v.done(); return [v.second(), v.codes()].join(); };
  const lt = await late(REAL), rl = await late(copyOf('at-the-word-alone', { [PRESS]: [['if (byId && sameTurn(session, mark)) adapter.postInterrupt', 'if (byId) adapter.postInterrupt']] }));
  ok(lt === '0,' && rl === '1,', 'read when its turn was over and another ran: no second step; RED (the word alone): the next turn\'s program is ended', { lt, rl });
}

console.log('— ② a Stop that was NOT read: nothing is signalled —');
const unheard = async (K) => {
  const w = inTurn(K, { acks: null }); await sleep(2); w.stop();
  await sleep(SECOND_MS);
  const early = { second: w.second(), codes: w.codes() };
  await until(() => spawned.length > 0, 1500); spawned[0]?.connect();
  const said = await until(() => w.codes() !== '', 2500); await sleep(SECOND_MS);
  const x = { early, said, lines: w.lines(), second: w.second(), codes: w.codes(), marks: w.marks(), asked: w.s._exitAsked, heals: spawned.length, words: w.frames.filter((f) => f.type === 'error').map((f) => f.message).join() }; w.done(); return x;
};
{
  const x = await unheard(REAL);
  ok(x.early.second === 0 && x.second === 0 && x.asked === undefined, 'no word that it was read: the two seconds pass and the program is NOT signalled, then or later', x);
  ok(x.lines === 'interrupt,interrupt' && x.heals === 1, 'it goes ONE more time, through the one healed bridge', x);
  ok(x.said && x.codes === LOST && x.words === REAL.PR.STOP_UNDELIVERED && x.marks === 'false,false', 'then the conversation\'s windows are told, once, and the turn is not «stopped by the person» any more', x);
  ok(journal.some((l) => /a Stop never reached the program \(not read\): nothing was signalled/.test(l)), 'the journal says it too');
  const red = await unheard(copyOf('by-the-press', { [PRESS]: [["went: (heard) => { if (!byId) adapter.postInterrupt(session, sessionId, { say, heard }); }", 'went: () => { adapter.postInterrupt(session, sessionId, { say }); }']] }));
  ok(red.early.second === 1 && !!red.asked, 'RED (the release: the clock begins at the press): the program is signalled for a Stop it never heard', red);
  const twice = async (K) => { const w = inTurn(K); await sleep(2); w.stop(); await until(() => !!w.s._interruptTimer, 500); w.prog.acks = null; await sleep(2); w.stop(); await until(() => w.codes() !== '', 2500); w.done(); return [w.codes(), w.marks()]; };
  const second = await twice(REAL), forgot = await twice(copyOf('the-first-forgotten', { [PRESS]: [['return h && h.opened === mark.opened ? h : null; };', 'return null; };']] }));
  ok(second[0] === LOST && second[1] === 'true,true', 'a second press in a turn whose first Stop was read, itself lost: said, and the marks of the first stand', second);
  ok(forgot[0] === LOST && forgot[1] === 'false,false', 'RED (the first is not asked): the turn it stopped is not «stopped by the person» any more', forgot);
}

console.log('— ③ a bridge that never spoke —');
{
  const w = inTurn(), b = w.deaf(); w.stop(); await sleep(SECOND_MS);
  const before = [b.written.length, w.second(), !!w.s._interruptTimer];
  await until(() => spawned.length > 0, 1500); spawned[0].connect(); const at = w.lines(); await until(() => w.second() > 0, 500);
  ok(before.join() === '0,0,false' && at === 'interrupt' && spawned.length === 1 && w.codes() === '' && w.second() === 1, 'handed nothing; one heal, it goes at the connect, once, and its clock begins there', { before, at, second: w.second() });
  w.done();
  const typedThen = async (K) => {
    const v = inTurn(K), deaf = v.deaf(); opens(v); const sent = v.type('go on'); v.stop();
    await until(() => v.prog.lines.length > 1, 1500); await sleep(HEAL_MS); v.done();
    return { sent: sent && sent.ok, deaf: deaf.up, lines: v.lines(), codes: v.codes() };
  };
  const t = await typedThen(REAL), rt = await typedThen(copyOf('ahead-of-the-lines', { [ROAD]: [['    after: !!(held && held.pty === session.pty && held.lines.length),', '    after: false,']] }));
  ok(t.sent && t.lines === 'user,interrupt' && t.codes === '', 'typed, then Stop, on one dead bridge: the program reads them in that order', t);
  ok(rt.lines === 'interrupt,user', 'RED (the Stop does not wait for the lines before it): it stops nothing and the message runs after it', rt);
  // pressed once the healed bridge had connected, in the half second before the typed line goes through it
  // (the typed line's own watch is the one thing that heals here: the first bridge's byte must not fall in its millisecond, where it counts as an answer)
  const between = async (K) => { const v = inTurn(K); await sleep(2); let at = null; v.deaf(); opens(v, () => { v.stop(); at = v.lines(); }); v.type('go on'); await until(() => v.prog.lines.length > 1, 1500); v.done(); return { at, lines: v.lines(), codes: v.codes() }; };
  const b2 = await between(REAL), rb = await between(copyOf('into-the-replay', { [ROAD]: [['connected(session, road) && !(p.after && replaying(session, session.pty));', 'connected(session, road);']] }));
  ok(b2.at === '' && b2.lines === 'user,interrupt' && b2.codes === '', 'typed, healed, connected, then Stop before the replay: it waits for the words it was pressed after', b2);
  ok(rb.at === 'interrupt' && rb.lines === 'interrupt,user', 'RED (written at once): it overtakes them, and its second step ends the program in their turn', rb);
  // the clock stands still while the first bridge speaks, the next is opened and the line is typed: one millisecond holds all three
  const sameMs = async (K, ms) => { const now = Date.now, at = now(); let v; Date.now = () => at; try { v = inTurn(K); v.deaf(); opens(v); v.type('go on'); } finally { Date.now = now; } await until(() => v.lines() !== '', ms); v.done(); return v.lines(); };
  const tie = await sameMs(REAL, 1500), rtie = await sameMs(copyOf('the-bare-time', { [ROAD]: [['const sentAt = Math.max(Date.now(), Number(session._ptyOpenedAt) || 0);', 'const sentAt = Date.now();']] }), 2 * HEAL_MS);
  ok(tie === 'user' && rtie === '', 'typed over a new bridge in the millisecond of the old one\'s last byte: healed, and it goes; RED (the bare time): that byte counts as its answer and nothing heals', { tie, rtie });
}

console.log('— ④ the second time, only while its turn stands —');
{
  const again = async (K, meanwhile, came = null) => {   // `came` = what to wait for; none: the time of one look, and nothing came
    const w = inTurn(K, { acks: null }); await sleep(2); w.stop(); meanwhile(w); w.prog.acks = 'named';
    await until(() => spawned.length > 0, 1500); spawned[0].connect(); await (came ? until(() => came(w), 1500) : sleep(HEAL_MS)); w.done();
    return { lines: w.lines(), codes: w.codes(), marks: w.marks(), second: w.second() };
  };
  const same = await again(REAL, () => { }, (w) => w.second() > 0);
  ok(same.lines === 'interrupt,interrupt' && same.codes === '' && same.second === 1, 'the turn stands: it goes again, is read, and has its second step', same);
  const nextTurn = (w) => { w.s._turnOpenedAt = 2000; w.s._turnPersonStop = false; }, other = await again(REAL, nextTurn, (w) => w.codes() !== '');
  ok(other.lines === 'interrupt' && other.codes === LOST && other.second === 0 && other.marks === 'false,false', 'another turn runs (a queued message\'s, a goal\'s): not sent into it, and said', other);
  const none = await again(REAL, (w) => { w.s._isStreaming = false; });
  ok(none.lines === 'interrupt' && none.codes === '' && none.second === 0, 'no turn runs any more: nothing is sent, nothing is said', none);
  const red = await again(copyOf('any-turn', { [PRESS]: [['still: () => sameTurn(session, mark),', 'still: null,']] }), nextTurn, (w) => w.prog.lines.length > 1);
  ok(red.lines === 'interrupt,interrupt' && red.codes === '', 'RED (its turn is not asked): the old press goes into the next turn and stops it, and nothing is said', red);
}

console.log('— ⑤ a wrapper that does not name the line it read —');
{
  const old = inTurn(REAL, { acks: 'plain', sidecar: OLDER }); await sleep(2); old.stop(); await sleep(SECOND_MS);
  ok(old.second() === 1 && old.codes() === '', 'it says that it read a line, not which: that word counts', { second: old.second() }); await sleep(HEAL_MS);
  ok(spawned.length === 0 && old.codes() === '', '…and ends the press'); old.done();
  const mute = async (K, speaks) => {
    const w = inTurn(K, { acks: null, sidecar: OLDER }); await sleep(2); w.stop(); await sleep(4);
    if (speaks) w.first.say({ type: 'system', subtype: 'status' });
    await sleep(SECOND_MS); const x = { second: w.second(), codes: w.codes() }; await until(() => spawned.length > 0, speaks ? HEAL_MS : 1500); x.heals = spawned.length; w.done(); return x;
  };
  const spoke = await mute(REAL, true), silent = await mute(REAL, false), red = await mute(copyOf('clock-alone', { [CLAUDE]: [["      if (typeof opts.heard === 'function' && !opts.heard()) return;\n", '']] }), false);
  ok(spoke.second === 1 && spoke.heals === 0, 'the oldest says nothing of a line: a byte since the write counts, the second step comes as before', spoke);
  ok(silent.second === 0 && silent.heals === 1, 'not one byte since: nothing is signalled, the bridge is healed', silent);
  ok(red.second === 1, 'RED (the clock alone): signalled over a dead bridge', red);
  const named = inTurn(REAL, { acks: null }); await sleep(2); named.stop(); await sleep(4); named.first.say({ type: 'system', subtype: 'status' }, { type: '_stdin_ack', msg_id: 'another-line' }, { type: '_stdin_ack' });
  await sleep(SECOND_MS);
  ok(named.second() === 0, 'a wrapper that names its lines: bytes, and its word on another line, say nothing about this one'); named.done();
}

console.log('— ⑥ an Allow that has not gone, then a Stop —');
{
  const both = (K) => { const w = inTurn(K), late = deafAfterAsk(w), r = w.press('R1'); w.ops.length = 0; w.stop(); const at = { card: w.card('T1').permission.resolved || 'open', edits: w.ops.filter((o) => o.op === 'edit' && o.fields.permission).length }; late.connect(); const x = { held: r.held, at, lines: w.lines(), waits: w.waits().join(), kept: w.kept(), codes: w.codes() }; w.done(); return x; };
  const x = both(REAL), red = both(copyOf('the-allow-goes', { [PRESS]: [["  takeBack(session, 'stopped');\n", '']] }));
  ok(x.held && x.lines === 'interrupt' && x.waits === 'R1' && x.kept === 0 && x.codes === '', 'the program reads the Stop alone: the call was never allowed', x);
  ok(x.at.card === 'open' && x.at.edits >= 1, 'its card is drawn with its buttons again at the press', x.at);
  ok(red.lines === 'answer allow,interrupt', 'RED (it is left on the road): the call begins although the later word was Stop', red);
  const deny = inTurn(), late = deafAfterAsk(deny); deny.press('R1', false); deny.stop(); late.connect();
  ok(deny.lines() === 'answer deny,interrupt', 'a Deny that waits is no yes: it goes, then the Stop', deny.lines()); deny.done();
  const hub = inTurn(REAL, { mode: 'bypassPermissions' }), b = hub.deaf(); hub.prog.asks.add('R1'); N.feedLive(hub.s, callOf('T1'));
  const allowed = REAL.D.door(hub.s, hub.id, askOf('R1', 'T1'), { feedLive: N.feedLive, serverSetting: () => true, log: { log() { }, warn() { } } });
  const hidden = hub.waits().join(); hub.stop(); const asks = hub.waits().join(); b.connect();
  ok(allowed && hidden === '' && asks === 'R1' && hub.lines() === 'interrupt' && !hub.s._autoAllowed, 'the hub\'s own under bypass too: its question is asked on a card, nothing is counted as allowed', { hidden, asks, lines: hub.lines() }); hub.done();
}

console.log('— ⑦ a new message, then —');
{
  const typed = async (K, o) => { const w = inTurn(K); await sleep(2); w.deaf(); opens(w); w.stop(); const r = w.type('go on with the tests', o); const x = { ok: r && r.ok, codes: w.codes(), marks: w.marks() }; await until(() => w.prog.lines.includes('user'), 1500); await sleep(HEAL_MS); w.done(); return { ...x, lines: w.lines(), end: w.codes() }; };
  const x = await typed(REAL), red = await typed(copyOf('stop-stands', { [TYPED]: [['    if (human) dropStop(session);', '    ']] })), agent = await typed(REAL, { origin: 'dispatch' });
  ok(x.ok && x.lines === 'user' && x.codes === LOST && x.marks === 'false,false' && x.end === LOST, 'the person\'s words go, the Stop that waited does not, and that is said', x);
  ok(red.lines === 'interrupt,user' || red.lines === 'user,interrupt', 'RED (it stays on the road): it goes with the very words typed after it', red);
  ok(agent.ok && /interrupt/.test(agent.lines) && agent.codes === '', 'words an agent dispatched take no person\'s Stop off', agent);
}

console.log('— ⑧ the product\'s own stop —');
{
  const own = (w) => { const got = []; w.stop({ origin: 'fallback-stop', read: () => got.push('read'), lost: (why, runs) => got.push(runs ? 'lost, its turn runs' : 'lost'), replaced: () => got.push('replaced') }); return got; };
  const w = inTurn(); await sleep(2); const got = own(w), at = got.join(); await until(() => got.length > 0, 500);
  ok(at === '' && got.join() === 'read' && /fallback-stop/.test(w.first.written[0]) && w.marks() === 'false,true', 'done once the program read it, by its own name; the turn is not «stopped by the person»', { at, got, frame: w.first.written[0] }); w.done();
  const l = inTurn(REAL, { acks: null }); await sleep(2); const lost = own(l); await until(() => lost.length > 0, 2500);
  ok(lost.join() === 'lost, its turn runs' && l.codes() === '' && l.second() === 0, 'lost: its asker is told, no page is, nothing is signalled', { lost, told: l.told() }); l.done();
  const p = inTurn(); p.deaf(); p.stop(); const over = own(p), b = p.s.pty; b.connect(); await until(() => over.length > 0, 500);
  ok(p.lines() === 'interrupt' && over.join() === 'read' && p.marks() === 'true,true', 'in the place of a person\'s that waited: one Stop goes, and the turn is stopped by the person', { lines: p.lines(), marks: p.marks() }); p.done();
  // THE ENGINE's OWN FUNCTION, by its own text, over this road
  const ENGINE = read('src/server/usage-pool-engine.js');
  const fallback = async (src, acks, then = () => { }) => {
    const v = inTurn(REAL, { acks }), notices = []; await sleep(2);
    new Function('harnessDeclares', 'harnessSetting', 'SFW', 'adapterRegistry', 'presses', 'broadcastToSession', 'i18nKey', `${cut(src, 'function maybeStopOnFallback(', '\n// SyncStore imported')}\nreturn maybeStopOnFallback;`)(
      () => true, () => true, { fileGoverns: () => false }, REAL.adapterRegistry, () => REAL.PR, (s, i, m) => notices.push(m), (x) => x)(v.s, v.id, 'model-a', 'model-b');
    const x = { at: [v.lines(), notices.length, v.s._fallbackStopFired].join() }; then(v);
    x.fired = v.s._fallbackStopFired; await until(() => notices.length > 0 || v.s._fallbackStopFired === false || v.codes() !== '', 2500);
    v.done(); return { ...x, end: v.s._fallbackStopFired, lines: v.lines(), keys: notices.map((n) => n.key.split(':')[0]).join(), n: notices[0] };
  };
  const f1 = await fallback(ENGINE, 'named'), f2 = await fallback(ENGINE, null), f3 = await fallback(ENGINE, null, (v) => { v.s._isStreaming = false; });
  ok(f1.at === 'interrupt,0,true' && /^interrupt,./.test(f1.lines) && f1.keys === 'fallback-stop' && /turn stopped/.test(f1.n.text) && f1.end === true, 'the engine on a forbidden fallback: «turn stopped» and its policy line only once the Stop was read', f1);
  ok(f2.at === 'interrupt,0,true' && f2.lines === 'interrupt' && f2.keys === 'fallback-not-stopped' && f2.end === false && f2.n.text.includes('(model-a → model-b)') && /did not reach the agent\. It still runs\.$/.test(f2.n.text) && f2.n.i18n.params.to === 'model-b', '…lost: the conversation\'s windows are told that it runs on, no policy line goes, and a later fallback of this turn may be stopped', f2);
  ok(f3.keys === '' && f3.end === false, '…lost when its turn was over: nothing to say of it', f3);
  const f4 = await fallback(ENGINE, null, (v) => v.stop()), r2 = await fallback(anchored(ENGINE, 'if (!runs) return;', 'return;', 'only the journal'), null), r4 = await fallback(anchored(ENGINE, "replaced: again, ", '', 'its mark stays'), null, (v) => v.stop());
  ok(f4.fired === false && f4.keys === '' && r4.fired === true, 'a person\'s Stop takes its place before it was read: its mark is back; RED (it is not told): no later fallback of this turn is stopped', { f4, r4 });
  ok(r2.keys === '' && r2.end === false, 'RED (only the journal has it): the turn runs on the forbidden model and no window says so', r2);
  ok(['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(f2.n.i18n.key)}: "`)), 'its sentence is in zh and ja', f2.n.i18n.key);
}

console.log('— ⑨ the permission mode —');
{
  const acks = (w) => w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => [f.ok, f.undelivered === true, f.mode].join(' ')).join();
  const w = inTurn(REAL), b = w.deaf(), mode = (v, m) => REAL.PR.pressMode(v.s, v.id, REAL.adapter, m);
  mode(w, 'plan'); w.stop(); mode(w, 'default'); const noted = [...w.s._pendingModeReqs.values()].map((x) => x.mode).join(); b.connect();
  ok(noted === 'default' && w.lines() === 'interrupt,set_permission_mode default', 'two modes picked while the bridge is dead: the last one goes, beside the Stop', { noted, lines: w.lines() }); w.done();
  const l = inTurn(REAL, { acks: null, mode: 'default' }); await sleep(2); mode(l, 'bypassPermissions'); await until(() => spawned.length > 0, 1500); spawned[0].connect(); await until(() => acks(l) !== '', 2500);
  ok(l.lines() === 'set_permission_mode bypassPermissions,set_permission_mode bypassPermissions' && acks(l) === 'false true bypassPermissions' && l.s._pendingModeReqs.size === 0 && l.s._permissionMode === 'default', 'not read, twice: said as not delivered, no press is left noted, the mode is what it was', { lines: l.lines(), acks: acks(l) }); l.done();
  // two picks under bypass on a bridge that died after the first was written: neither was answered
  const refuses = (K, v) => K.D.judge(v.s, askOf('R1', 'T1')) === null;   // the hub's own allowing, asked as its door asks it
  const older = async (K) => {
    const v = inTurn(K, { acks: null, mode: 'bypassPermissions' }); await sleep(2);
    for (const m of ['default', 'plan']) K.PR.pressMode(v.s, v.id, K.adapter, m);
    const x = { noted: v.s._pendingModeReqs.size, off: refuses(K, v) }; await until(() => acks(v) !== '', 2500); Object.assign(x, { acks: acks(v), left: v.s._pendingModeReqs.size, still: refuses(K, v) }); v.done(); return x;
  };
  const o1 = await older(REAL), ro = await older(copyOf('its-own-note-alone', { [PRESS]: [['for (const rid of [...pend.keys()]) { pend.delete(rid); if (rid === id) break; }', 'pend.delete(id);']] }));
  ok(o1.noted === 2 && o1.off === true && o1.acks === 'false true plan' && o1.left === 0 && o1.still === false, 'the last of two is lost: the older one\'s note goes with it, the badge and the hub\'s own allowing under bypass are back together', o1);
  ok(ro.left === 1 && ro.still === true, 'RED (its own note alone): the badge says bypass and the hub goes on refusing to allow', ro);
  const VIEW = read('src/lib/chat-view.js');
  // 主开发 r15727 / r15748: Codex and an ACP agent answer with no id of the ask. Their wrapper's record that names the mode makes it the person's pick,
  // kept with the conversation (src/stated-picks.js), when that press went. The readers and the picks' writer are the product's own, the store is the
  // suite's; the page's half is its own pick, badge and handler. Scenes of different copies run side by side: none looks at what another opened
  const handler = (src, say) => new Function('t', 'showToast', 'showConfirmDialog', `return ({ ${cut(src, '  async _onPermissionModeAck({', '\n  /** Kill + resume with the mode')} });`)((x) => x, say, async () => { say('RESTART?'); return false; });
  const OPS = require(path.join(REPO, 'src/server/conversation-ops.js')), BAR = read('src/lib/chat-status-bar.js'), kept = {}; let nth = 0;
  OPS.provide({ getSessionKey: (s) => s.backendSessionId, savePicks: (rows) => { for (const r of rows) (kept[r.key] ||= []).push(r.config.permission); return rows.length; } });
  const NAMES = { codex: (cid, m) => ({ type: 'wrapper_meta', payload: { threadId: cid, permissionMode: m } }), opencode: (cid, m) => ({ type: 'acp', kind: 'config', ts: Date.now(), mode: m }) };
  const refusal = (m) => `Mode "${m}" was rejected by the agent: not here`;   // data/bin/acp-wrapper.js applyMode's words
  const noId = (K, backend = 'codex') => {
    const v = inTurn(K, { backend, acks: 'plain' }), cid = v.s.backendSessionId = `thread-${++nth}`, adapter = backend === 'codex' ? K.adapterRegistry.get(backend) : new (require(path.join(REPO, 'src/adapters/acp.js')).AcpAdapter)();
    const page = (name, toasts, src) => {   // a window: its bar's press hands the window's name on, as src/ws-handler.js does
      const bar = new Function(`return ({ render() { }, ${cut(BAR, '  setPermMode(mode) {', '\n  }\n')} }, ${cut(BAR, '  revertPermMode() {', '\n  }\n')} }, pick(mode) { ${cut(BAR, 'if (this._permModePrev === undefined) this._permModePrev = this._statusPermMode;', 'this.render();')} } })`)();
      Object.assign(bar, { _statusPermMode: 'default', _permModePrev: undefined, _pressBy: name, _ws: { send: (m) => K.PR.pressMode(v.s, v.id, adapter, m.mode, m.by) } });
      return Object.assign(handler(src, (x) => toasts.push(x)), { _statusBar: bar });
    };
    const view = page(`w${nth}`, v.toasts = [], K.VIEW || VIEW), other = page(`x${nth}`, v.others = [], VIEW); v.bar = view._statusBar; v.far = other._statusBar; let heard = 0;
    return Object.assign(v, { noted: () => [...(v.s._pendingModeReqs || new Map()).values()].map((x) => x.mode).join(), kept: () => (kept[cid] || []).join(),
      names: async (m) => { v.s.pty.say(NAMES[backend](cid, m)); await sleep(3); v.hears(); }, hears: () => { const all = v.frames.filter((f) => f.type === 'permission-mode-ack'); while (heard < all.length) { const f = all[heard++]; view._onPermissionModeAck(f); other._onPermissionModeAck(f); } },
      refuses: async (m) => { v.s.pty.say({ type: 'acp', kind: 'notice', ts: Date.now(), level: 'error', noticeKind: 'rejected', text: refusal(m), modeRefused: m }); await sleep(3); v.hears(); },
      lost: async () => { await until(() => /false true/.test(acks(v)), 2500); v.hears(); v.s.pty.connect(); } });
  };
  const waited = async (K, backend) => {   // two modes on a dead bridge, then its connect
    const v = noId(K, backend), late = v.deaf(); for (const m of ['full-access', 'read-only']) v.bar.pick(m);
    const x = { pressed: v.noted() }; late.connect(); Object.assign(x, { lines: v.prog.lines.length, went: v.noted() }); await v.names('read-only');
    Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const written = async (K) => {   // A went and was read; B, pressed before A's record came, went and was never read
    const v = noId(K); await sleep(2); v.bar.pick('read-only'); await sleep(5); v.prog.acks = null; v.bar.pick('full-access'); await v.lost();
    const x = { acks: acks(v), toasts: (v.toasts || []).join(), back: v.bar._statusPermMode }; await v.names('full-access'); x.word = v.kept(); await v.names('read-only');
    Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const waiting = async (K) => {   // A confirmed; B went and was read; C waits for a bridge that never connects; then B's record
    const v = noId(K); await sleep(2); v.bar.pick('read-only'); await sleep(5); await v.names('read-only'); v.bar.pick('yolo'); await sleep(5); v.deaf(); v.bar.pick('full-access'); await v.lost();
    const x = { back: v.bar._statusPermMode, toasts: (v.toasts || []).join() }; await v.names('yolo'); Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const NOTE = '    if (note) session._pendingModeReqs?.delete(note);', c1 = await waited(REAL), a1 = await waited(REAL, 'opencode');
  const rn = await waited(copyOf('no-note-on-the-road', { [PRESS]: [['namesLines(session, sessionId), went, lost: undelivered,', 'namesLines(session, sessionId), lost: undelivered,']] }));
  ok([c1, a1].every((x) => x.pressed === '' && x.lines === 1 && x.went === 'read-only' && x.kept === 'read-only' && x.runs === 'read-only' && x.badge === 'read-only'), 'a Codex and an ACP conversation, the bridge dead: nothing is noted while two modes wait; the last goes at the connect, and the record that names it makes it the pick the next run starts on', { c1, a1 });
  ok(rn.lines === 1 && rn.kept === '' && rn.runs === 'default', 'RED (not noted on the road): the mode is set, and the next run starts on the old one', rn);
  const [w1, one, stays] = await Promise.all([written(REAL), written(copyOf('one-note-for-all', { [PRESS]: [['all.set(note, note);', "all.set('untracked', note);"], [NOTE, "    if (note) session._pendingModeReqs?.delete('untracked');"]] })), written(copyOf('noted-though-lost', { [PRESS]: [[NOTE, '    ']] }))]);
  ok(w1.acks === 'false true full-access' && w1.toasts === REAL.PR.MODE_UNDELIVERED && w1.word === '' && w1.kept === 'read-only' && w1.runs === 'read-only' && w1.badge === 'read-only', 'the first was read, the second, pressed before the first\'s record, was not: said; a record that names the second is the wrapper\'s own word; the first\'s record confirms the first: kept, known to the hub, on the badge', w1);
  ok(one.kept === '' && one.runs === 'default' && stays.word === 'full-access', 'RED (one note for all): the first runs and is neither kept nor known, a restart starts on the mode before it; RED (the note stays): a mode the person was told is not set is kept as the pick', { one, stays });
  const [w2, all, mute] = await Promise.all([waiting(REAL), waiting(copyOf('takes-every-note', { [PRESS]: [[NOTE, '    session._pendingModeReqs?.clear();']] })), waiting(copyOf('no-yes-to-the-page', { [CODEX_STREAM]: [['          if (picked) Promise.resolve(saved)', '          if (false) Promise.resolve(saved)']] }))]);
  ok(w2.back === 'read-only' && w2.toasts === REAL.PR.MODE_UNDELIVERED, 'a first mode confirmed, a later press lost: the badge goes back to the first', w2);
  ok(w2.kept === 'read-only,yolo' && w2.runs === 'yolo' && w2.badge === 'yolo', '…and the press between them, read and not yet confirmed, keeps its note while a later one waits and is lost: its record confirms it', w2);
  ok(all.kept === 'read-only' && all.runs === 'read-only', 'RED (a lost press takes every note): the mode that runs is neither kept nor known', all);
  ok(mute.back === 'default' && mute.kept === 'read-only,yolo', 'RED (the Codex reader tells no page): the badge goes back to the mode from before the first', mute);
  // 主开发 r15891: no id, and an agent that refuses: its wrapper's notice names the mode (scripts/test-acp-harness.mjs drives the wrapper itself)
  const refused = async (K, m) => {   // one mode confirmed, then one refused; another window looks on
    const v = noId(K, 'opencode'); await sleep(2); await v.refuses(m); const start = acks(v);   // the wrapper's own ask at its start: nobody pressed
    v.bar.pick('build'); await sleep(5); await v.names('build'); v.bar.pick(m); await sleep(5); const noted = v.noted(); await v.refuses(m); await sleep(2);
    const x = { start, noted, badge: v.bar._statusPermMode, far: v.far._statusPermMode, toasts: v.toasts.join(), others: v.others.join(), left: v.noted(), kept: v.kept(), runs: v.s._permissionMode }; v.done(); return x;
  };
  const overtaken = async (K) => {   // A waits for the agent; B, a mode it does not offer, is refused by the wrapper at once; then A's yes
    const v = noId(K, 'opencode'); await sleep(2); v.bar.pick('build'); await sleep(5); v.bar.pick('plan'); await sleep(5); await v.refuses('plan');
    const x = { between: v.bar._statusPermMode, toasts: v.toasts.join(), left: v.noted() }; await v.names('build');
    Object.assign(x, { kept: v.kept(), runs: v.s._permissionMode, badge: v.bar._statusPermMode }); v.done(); return x;
  };
  const [o2, olderToo] = await Promise.all([overtaken(REAL), overtaken(copyOf('a-refusal-ends-the-older', { [ACP_STREAM]: [['.refusedPress(session, msg.modeRefused) : null;', '.refusedPress(session, msg.modeRefused) : null; if (press) for (const [k, a] of [...session._pendingModeReqs]) if (a.untracked && a.ts <= press.ts) session._pendingModeReqs.delete(k);']] }))]);
  ok(o2.between === 'default' && o2.toasts === refusal('plan') && o2.left === 'build' && o2.kept === 'build' && o2.runs === 'build' && o2.badge === 'build', 'a refusal that comes before an older press\'s yes ends its own press alone: the yes makes the older one the pick, kept for the next start', o2);
  ok(olderToo.badge === 'build' && olderToo.kept === '', 'RED (a refusal ends the older presses too): the older mode runs and is on the badge, and the next start is on the one before it', olderToo);
  const [f1, bypass, unread, unnamed, offers] = await Promise.all([refused(REAL, 'plan'), refused(REAL, 'bypassPermissions'), refused(copyOf('refusal-not-read', { [ACP_STREAM]: [["          if (msg.kind === 'notice') noteRefusedMode(msg);", '']] }), 'plan'),
    refused(copyOf('note-with-no-window', { [PRESS]: [['untracked: true, by: windowName(by) };', 'untracked: true };']] }), 'plan'), refused({ ...REAL, VIEW: anchored(VIEW, "mode === 'bypassPermissions' && !final", "mode === 'bypassPermissions'", 'any refusal of bypass') }, 'bypassPermissions')]);
  ok(f1.start === '' && f1.noted === 'plan' && f1.badge === 'build' && f1.far === 'build' && f1.toasts === refusal('plan') && f1.others === '' && f1.left === '' && f1.kept === 'build' && f1.runs === 'build', 'an ACP agent refuses a mode: the badge goes back to the mode in force, the window that pressed says it in the agent\'s words, the other one nothing; no press is left noted, nothing is kept; a refusal nobody pressed for is told to nobody', f1);
  ok(bypass.toasts === refusal('bypassPermissions') && bypass.badge === 'build', 'a refused bypass: said, and no restart is offered (it would ask the same agent again)', bypass);
  ok(unread.badge === 'plan' && unread.toasts === '' && unread.left === 'plan', 'RED (the refusal is not read, as in the release): the badge goes on showing a mode that nobody set, in silence', unread);
  ok(unnamed.badge === 'build' && unnamed.toasts === '' && unnamed.others === '' && /RESTART\?/.test(offers.toasts), 'RED (the note does not keep the window): said to nobody; RED (any refusal of bypass): a restart is offered', { unnamed, offers });
  OPS.provide(null);
  const page = async (src) => { const seen = [], v = handler(src, (x) => seen.push(x));
    v._statusBar = { _permModePrev: 'default', _pressBy: 'w1', revertPermMode: () => seen.push('back') }; await v._onPermissionModeAck({ ok: false, undelivered: true, mode: 'bypassPermissions', by: 'w1', error: 'x' }); return seen.join(' | '); };
  const p = await page(VIEW), rp = await page(anchored(VIEW, "    if (undelivered) { showToast(", "    if (false) { showToast(", 'read as a refusal'));
  ok(p === 'back | ' + REAL.PR.MODE_UNDELIVERED && /RESTART\?/.test(rp), 'the page: its badge goes back and it says so; RED (read as a refusal): it offers to restart the conversation in bypass', { p, rp });

  console.log('— ⑩ the page\'s half of a lost Stop —');
  const err = (src) => { const seen = []; const v = new Function('isScopedRefusal', 't', 'track', 'answerRefusalWords', `return ({ ${cut(src, '  _onSessionError(msg) {', '\n  // Attach failed for a window that never rendered')} });`)(() => true, (x) => x, () => { }, () => '');
    Object.assign(v, { _hideTyping: () => seen.push('the running line is hidden'), _telemDetail: (x) => x, _chatInput: { _endStopPending: () => seen.push('live again') }, _renderers: { appendSystem: (x) => seen.push(x) } });
    v._onSessionError({ type: 'error', scope: 'action', code: LOST, message: 'x' }); return seen.join(' | '); };
  const e = err(VIEW), re = err(anchored(VIEW, "      if (msg.code === 'stop-undelivered') {", '      if (false) {', 'as any refusal'));
  ok(e === `live again | ✗ ${REAL.PR.STOP_UNDELIVERED}` && /the running line is hidden/.test(re), 'the button is live again and the sentence stands; RED (as any refusal): the running turn\'s line and its Stop are hidden', { e, re });
}

console.log('— ⑪ the ladder, an ended process, another machine, another harness —');
{
  const w = inTurn(); w.first.end(); await until(() => !!w.s._ladder && !w.s.pty, 500); w.stop(); const none = w.s.pty === null; await until(() => spawned.length === 1, 1000); spawned[0]?.connect();
  ok(none && w.lines() === 'interrupt' && w.codes() === '', 'pressed between two bridges of the re-attach ladder: it goes at its connect (the release dropped it in silence)', w.lines()); w.done();
  const g = inTurn(); setNextBridge(() => { const b = bridge({ prog: g.prog }); realTimeout(() => b.end(), 1); return b; });
  g.first.end(); await until(() => !!g.s._ladder && !g.s.pty, 500); g.stop(); await until(() => g.s._ladder && g.s._ladder.stopped, 4000);
  const first = g.codes(); g.stop();
  ok(first === LOST && g.codes() === `${LOST},${LOST}` && g.marks() === 'false,false', 'the ladder stopped: said then, and at each later press', g.codes()); g.done();
  const d = inTurn(), dead = d.deaf(); d.stop(); fs.rmSync(d.sock, { force: true }); dead.end({ exitCode: 0 });
  ok(d.codes() === '' && d.lines() === '', 'the process ended while it waited: nothing to say about a Stop', d.told()); d.done();
  const far = inTurn(); Object.assign(far.s, { host: 'h1', socketPath: null }); far.prog.acks = null; await sleep(2); far.stop(); await sleep(HEAL_MS * 2);
  ok(far.lines() === 'interrupt' && far.second() === 0 && far.codes() === '' && spawned.length === 0, 'another machine\'s conversation: written, never healed, never signalled from here, and nothing is claimed', { lines: far.lines(), told: far.told() }); far.done();
  // a restored conversation whose attach still waits: its first use opens the bridge, never under an end that is under way
  const restored = (K, mark) => {
    const v = inTurn(K); let opened = 0;
    Object.assign(v.s, { pty: null, _attachPending: () => { opened++; v.on(bridge({ prog: v.prog })).connect(); }, ...mark });
    v.stop(); K.PR.pressMode(v.s, v.id, K.adapter, 'plan'); const x = [opened, v.lines(), v.frames.filter((f) => f.type === 'error' || f.type === 'permission-mode-ack').length, v.marks(), v.s._pendingModeReqs.size].join(' | '); v.done(); return x;
  };
  const used = restored(REAL, {}), under = [{ _ending: Promise.resolve() }, { _endState: 'not-proven-gone' }].map((m) => restored(REAL, m)), ru = restored(copyOf('under-an-end', { [ROAD]: [['  if (ending(session)) return', '  if (false) return']] }), { _ending: Promise.resolve() });
  ok(used.startsWith('1 | interrupt,set_permission_mode plan | 0 |') && under.every((x) => x === '0 |  | 0 | false,false | 0'), 'a Stop and a mode are its first use and open its bridge; while it is being ended, or was, they open none and nothing is claimed', { used, under });
  ok(ru.startsWith('1 |'), 'RED (the end is not asked): a bridge is attached under the end', ru);
  // the turn's mark as the Codex reader sets it: a queued message's turn began after the press
  const marked = async (K) => {
    const v = inTurn(K, { backend: 'codex', acks: null }), ev = (...types) => v.first.say(...types.map((type) => ({ type: 'event_msg', payload: { type, turn_id: 't1' } }))); Object.assign(v.s, { _isStreaming: false, _turnOpenedAt: 0 });
    ev('task_started'); const at = v.s._turnOpenedAt > 0 && v.s._isStreaming === true; v.first.say({ type: '_stdin_ack' });   // this wrapper is one that says it read a line
    await sleep(2); K.PR.pressStop(v.s, v.id, K.adapterRegistry.get('codex'), { person: true }); await sleep(2); ev('task_complete', 'task_started');
    await until(() => spawned.length > 0, 1500); spawned[0]?.connect(); await until(() => v.codes() !== '' || v.prog.lines.length > 1, 1500); v.done(); return { at, lines: v.lines(), codes: v.codes(), marks: v.marks() };
  };
  const m1 = await marked(REAL), rm = await marked(copyOf('any-codex-turn', { [PRESS]: [['still: () => sameTurn(session, mark),', 'still: null,']] }));
  ok(m1.at && m1.lines === 'interrupt' && m1.codes === LOST && m1.marks === 'false,false', 'a Codex conversation, by the mark its own reader sets: the next turn is not stopped by the old press, and that is said', m1);
  ok(rm.lines === 'interrupt,interrupt' && rm.codes === '', 'RED (its turn is not asked): it is', rm);
  const cx = inTurn(REAL, { acks: 'plain' }), codex = REAL.adapterRegistry.get('codex'); cx.deaf();
  REAL.PR.pressStop(cx.s, cx.id, codex, { person: true }); cx.s.pty.connect(); await sleep(HEAL_MS);
  ok(cx.lines() === 'interrupt' && cx.codes() === '' && spawned.length === 0, 'a harness whose Stop has no id: its wrapper\'s word on any line ends it', { lines: cx.lines(), told: cx.told() }); cx.done();
}

console.log('— ⑫ the wiring and the words —');
{
  const ws = read('src/ws-handler.js'), readers = ['claude-stream-json', 'codex-events', 'acp-events'].map((r) => read(`src/server/stdout/${r}.js`));
  ok(read('server.js').includes("require('./src/server/press-road.js').install({ road: { activeSessions, reattachLocalPty, ptyQuietSince }, broadcast: broadcastToSession, buffersDir: BUFFERS_DIR });"), 'server.js hands the road, the windows and the wrappers\' files in');
  ok(/pressStop\(session, data\.sessionId, session && adapterRegistry\.get\(session\.backend\), \{ person: ws\._personPage === true, say \}\)/.test(ws) && /pressMode\(session, data\.sessionId, session && adapterRegistry\.get\(session\.backend\), data\.mode, data\.by\)/.test(ws) && !/formatInterrupt|formatSetPermissionMode/.test(ws), 'the two ws cases press by this road and write no line of their own');
  ok(readers.every((r) => r.includes("if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack') { acked(session, msg); continue; }") && !/_stdinAckReceived/.test(r)), 'every reader hands the wrapper\'s word to the road');
  const pool = read('src/server/usage-pool-engine.js');
  ok(read('server.js').includes("wss, WS_OPEN, presses: () => require('./src/server/press-road.js'),") && pool.includes('\n  presses = () => null,') && /presses\(\)\.pressStop\(session, id, adapter, \{ origin: 'fallback-stop', replaced: again, lost: \(why, runs\) => \{/.test(pool) && !/adapter\.(formatInterrupt|postInterrupt)\(/.test(pool), 'the stop on a forbidden fallback goes by it, and says «turn stopped» once it was read');
  ok(['zh', 'ja'].every((l) => [REAL.PR.STOP_UNDELIVERED, REAL.PR.MODE_UNDELIVERED].every((s) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(s)}: "`))) && [REAL.PR.STOP_UNDELIVERED, REAL.PR.MODE_UNDELIVERED].every((s) => read('src/lib/chat-view.js').includes(`t('${s}')`)), 'both sentences are the page\'s own, in zh and ja');
}
giveConsoleBack();
report();
