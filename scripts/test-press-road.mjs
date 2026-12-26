#!/usr/bin/env node
// STOP GOES BY A ROAD THAT KNOWS WHETHER IT ARRIVED (row B-54e3's follow, 主开发 r15374). It and the permission mode were written bare: into a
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
//   (⑨ the permission mode by the same road: test-press-mode)
//   ⑩ the page's half of a lost Stop: the running line stays and the button is live again
//   ⑪ the ladder, the end of the process, an end under way, another machine, another harness and the turn mark its reader sets
//   ⑫ the wiring and the words
//   ⑬ a rewind (row B-437e): written now or not at all, and once: read twice it would cut twice. No bridge that spoke: refused, at the confirm too
// RED CONTROLS: copies of the product with ONE edit. PURE of processes: a process number here is one no process can hold, and it has no recorded
// birth, so the second step is SAID where it would signal (src/adapters/claude-code.js) — that sentence is what the legs read.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, require, read, M, realTimeout, sleep, until, HEAL_MS, giveConsoleBack, bridge, spawned, setNextBridge, journal, ROAD, PRESS, TYPED, CLAUDE, N, NAMED, REAL, copyOf, inTurn, world, callOf, askOf, deafAfterAsk } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const SECOND_MS = 80;   // more than the second step's two seconds on this clock
const OLDER = { ...NAMED, caps: {} };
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
  const t = await typedThen(REAL), rt = await typedThen(copyOf('ahead-of-the-lines', { [ROAD]: [['    after: first ? 0 : unsent(session, ptyQuietSince),', '    after: 0,']] }));
  ok(t.sent && t.lines === 'user,interrupt' && t.codes === '', 'typed, then Stop, on one dead bridge: the program reads them in that order', t);
  ok(rt.lines === 'interrupt,user', 'RED (the Stop does not wait for the lines before it): it stops nothing and the message runs after it', rt);
  // picked once the healed bridge had connected, in the half second before the typed line goes through it (a Stop takes that line back: test-stop-held)
  // (the typed line's own watch is the one thing that heals here: the first bridge's byte must not fall in its millisecond, where it counts as an answer)
  const between = async (K) => { const v = inTurn(K); await sleep(2); let at = null; v.deaf(); opens(v, () => { K.PR.pressMode(v.s, v.id, K.adapter, 'acceptEdits'); at = v.lines(); }); v.type('go on'); await until(() => v.prog.lines.length > 1, 1500); v.done(); return { at, lines: v.lines(), codes: v.codes() }; };
  const b2 = await between(REAL), rb = await between(copyOf('into-the-replay', { [ROAD]: [['connected(session, road) && !(p.after && replaying(session, session.pty));', 'connected(session, road);']] }));
  ok(b2.at === '' && b2.lines === 'user,set_permission_mode acceptEdits' && b2.codes === '', 'typed, healed, connected, then a wider mode picked before the replay: it waits for the words it was picked after', b2);
  ok(rb.at === 'set_permission_mode acceptEdits' && rb.lines === 'set_permission_mode acceptEdits,user', 'RED (written at once): it overtakes them, and they run in the wider mode', rb);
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

console.log('— ⑩ the page\'s half of a lost Stop —');
{
  const VIEW = read('src/lib/chat-view.js');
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
  ok(read('server.js').includes("require('./src/server/press-road.js').install({ road: { activeSessions, reattachLocalPty, ptyQuietSince }, broadcast: broadcastToSession, buffersDir: BUFFERS_DIR, heldBack: (id) => sendUserInput.heldBack(id) });"), 'server.js hands the road, the windows, the wrappers\' files and what the hub holds in');
  ok(/pressStop\(session, data\.sessionId, session && adapterRegistry\.get\(session\.backend\), \{ person: ws\._personPage === true, say \}\)/.test(ws) && /pressMode\(session, data\.sessionId, session && adapterRegistry\.get\(session\.backend\), data\.mode, data\.by, \{ person: ws\._personPage === true, nth \}\)/.test(ws) && !/formatInterrupt|formatSetPermissionMode/.test(ws), 'the two ws cases press by this road and write no line of their own');
  ok(readers.every((r) => r.includes("if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack') { acked(session, msg); continue; }") && !/_stdinAckReceived/.test(r)), 'every reader hands the wrapper\'s word to the road');
  const pool = read('src/server/usage-pool-engine.js');
  ok(read('server.js').includes("wss, WS_OPEN, presses: () => require('./src/server/press-road.js'),") && pool.includes('\n  presses = () => null,') && /presses\(\)\.pressStop\(session, id, adapter, \{ origin: 'fallback-stop', replaced: again, lost: \(why, runs\) => \{/.test(pool) && !/adapter\.(formatInterrupt|postInterrupt)\(/.test(pool), 'the stop on a forbidden fallback goes by it, and says «turn stopped» once it was read');
  ok(['zh', 'ja'].every((l) => [REAL.PR.STOP_UNDELIVERED, REAL.PR.MODE_UNDELIVERED, REAL.PR.MODE_OVER].every((s) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(s)}: "`))) && [REAL.PR.STOP_UNDELIVERED, REAL.PR.MODE_UNDELIVERED, REAL.PR.MODE_OVER].every((s) => read('src/lib/chat-view.js').includes(`t('${s}')`)), 'the three sentences are the page\'s own, in zh and ja');
}

console.log('— ⑬ a rewind: now or not at all, and once —');
{
  const DOOR = 'src/server/rewind-requests.js', DSRC = read(DOOR), RQ = require(path.join(REPO, DOOR)), uuid = (n) => `e2e00000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const door = (from, to, tag) => M.load(DOOR, anchored(DSRC, from, to, tag), tag).requestRewind;
  const talked = async (more) => { const w = world(REAL, more); await sleep(2);   // its bridge's first byte is not read in the millisecond of what follows
    w.s._normalizer.messages.push({ id: 'p1', role: 'user', uuid: uuid(1), content: [{ type: 'text', text: 'ask' }] }, { id: 'a1', role: 'assistant', uuid: uuid(2), content: [{ type: 'text', text: 'done' }] }); return w; };
  const ask = (w, dryRun = false, ofDoor = RQ.requestRewind) => { const r = ofDoor({ session: w.s, msgId: 'p1', lastSeenUuid: uuid(1), by: { kind: 'human' }, reqId: 'rw-road', dryRun }); return r.ok ? 'ok' : r.reason; };
  const LINE = 'rewind_conversation';
  const w = await talked({ acks: 'named' }), said = [ask(w, true), w.prog.lines.join(), ask(w), w.prog.lines.join()]; await sleep(HEAL_MS * 2);
  ok(said.join('|') === `ok||ok|${LINE}` && w.prog.lines.join() === LINE && spawned.length === 0 && !!w.s._rewindOut, 'a bridge that spoke: asked first, nothing is written; pressed, its line goes, once', { said, lines: w.prog.lines, heals: spawned.length }); w.done();
  // the bridge took it and nothing ever came back: healed for what comes next, the line never written again
  const silent = async (ofDoor) => { const x = await talked(); ask(x, false, ofDoor); await until(() => spawned.length > 0, 1200); spawned[0]?.connect(); await sleep(HEAL_MS); const got = { lines: x.prog.lines.join(), heals: spawned.length, again: (spawned[0]?.written || []).length }; x.done(); return got; };
  const dead = await silent(), alone = await silent(door('  rewindWritten(session);\n', '', 'not-looked-after'));
  ok(dead.lines === LINE && dead.heals === 1 && dead.again === 0, 'nothing comes back from a bridge that had spoken: it is opened again, and the rewind is not written a second time', dead);
  ok(alone.heals === 0, 'RED (the bridge that took it not looked after): it stays dead for the next message too', alone);
  // the files' press of the same confirm (src/server/rewind-files-door.js) goes by the same two
  const FILES = 'src/server/rewind-files-door.js', { filesRequestOf } = require(path.join(REPO, 'src/rewind-files.js'));
  const files = async (mod, more, over) => { const x = await talked(more); if (over) x.on(bridge({ prog: x.prog })); const asked = mod.askCli(x.s, filesRequestOf(uuid(1)), { timeoutMs: 20000 });
    if (!over) { await until(() => spawned.length > 0, 600); spawned[0]?.connect(); await sleep(HEAL_MS); } const got = { lines: x.prog.lines.join(), heals: spawned.length, again: (spawned[0]?.written || []).length, said: (await asked).why }; x.done(); return got; };
  const back = await files(require(path.join(REPO, FILES))), backAlone = await files(M.load(FILES, anchored(read(FILES), '  rewindWritten(session);\n', '', 'files-not-looked-after'), 'files-not-looked-after')), nowhere = await files(require(path.join(REPO, FILES)), {}, true);
  ok(back.lines === 'rewind_files' && back.heals === 1 && back.again === 0 && back.said === 'no-answer' && nowhere.lines === '' && nowhere.said === 'not-connected', 'the files\' press: nothing comes back from a bridge that had spoken ⇒ opened again, the line not written a second time; on one that never spoke nothing is written, and it is said', { back, nowhere });
  ok(backAlone.lines === 'rewind_files' && backAlone.heals === 0, 'RED (the bridge that took the files\' press not looked after): it stays dead for the next message too', backAlone);
  // no bridge that forwards it
  const refused = async (set, ofDoor) => { const x = await talked(), b = set(x) || x.s.pty, got = [ask(x, true, ofDoor), ask(x, false, ofDoor), b ? b.written.length : 0, !!x.s._rewindOut].join(); return { x, b, got }; };
  const never = await refused((x) => x.on(bridge({ prog: x.prog }))); never.b.connect(); const then = [ask(never.x), never.x.prog.lines.join()].join(); never.x.done();
  ok(never.got === 'not-connected,not-connected,0,false' && then === `ok,${LINE}`, 'a bridge that never spoke: refused by name, at the confirm and at the press, nothing written and none on its way; once it speaks the next press goes', { got: never.got, then });
  const cut = await refused((x) => x.on(bridge({ prog: x.prog })), door('  if (closed) return no(closed);\n', '', 'road-unasked')); cut.x.done();
  ok(cut.got === 'ok,ok,1,true' && cut.x.prog.lines.length === 0, 'RED (the road not asked): written into the bridge that forwards nothing, and the page waits for its answer', { got: cut.got, lines: cut.x.prog.lines });
  const between = await refused((x) => { x.s.pty = null; x.s._ladder = { tries: 1 }; }), behind = await refused((x) => { x.s._bridgeHeldInputs = { pty: x.s.pty, replaying: true, lines: ['x'] }; }), over = await refused((x) => { x.s.pty = null; x.s._ladder = { stopped: 'the process is gone' }; }), ended = await refused((x) => { x.s.pty = null; x.s._endState = 'not-proven-gone'; });
  for (const x of [between, behind, over, ended]) x.x.done();
  // another machine's conversation whose link is down by the wrapper's own word: it would hold the line and send it at the reconnect, whenever that is
  const BOUND = REAL.IR.LINK_WORD_MS, word = (state, age) => (x) => { x.s._remoteState = { state, attempts: 2, at: Date.now() - age }; };
  const link = await refused(word('reconnecting', 0)), road = { activeSessions: new Map(), ptyQuietSince: () => false };
  const asked = [REAL, copyOf('link-unread', { [ROAD]: [["  if (linkDown(session)) return 'not-connected';\n", '']] })].map((K) => K.IR.closedNow(link.x.s, road)); link.x.s._remoteState = null;
  const back2 = [ask(link.x), link.x.prog.lines.join()].join(); link.x.done();
  ok(link.got === between.got && back2 === `ok,${LINE}`, 'the link to its machine is down: «not connected», nothing written for the wrapper to send later; once it stands the next press goes', { got: link.got, back2 });
  ok(asked[0] === 'not-connected' && asked[1] === null, 'RED (the link\'s state not read): the press is written, held by the wrapper, and cuts at the reconnect', asked);
  // attached again with no byte after it (an idle program sends none): a wrapper that began before this says nothing of it, and the «connected» of a newer one can be lost (said while this hub starts). The word is said anew at every failed try, so an old one means that the last try stands
  const late = await refused(word('reconnecting', BOUND + 1000)), lateLines = late.x.prog.lines.join(), byAny = copyOf('link-any-age', { [ROAD]: [['if (linkDown(session)) return', 'if (session._remoteState) return']] }).IR.closedNow(late.x.s, road); late.x.done();
  const near = await refused(word('reconnecting', BOUND - 20000)), others = []; near.x.done();
  const ahead = await refused(word('reconnecting', -3600000)), staysYoung = copyOf('link-ahead', { [ROAD]: [['!(Math.abs(age) >= LINK_WORD_MS)', '!(age >= LINK_WORD_MS)']] }).IR.closedNow(ahead.x.s, road); ahead.x.done();
  const stepped = await refused(word('reconnecting', -20000)); stepped.x.done();
  for (const w of ['may-run', 'record-unread']) { const o = await refused(word(w, BOUND * 10)); others.push(o.got); o.x.done(); }
  ok(late.got === 'ok,ok,1,true' && lateLines === LINE, 'the link stands again and the program has said nothing since: past the bound the press goes, its line once', { got: late.got, lateLines });
  ok(byAny === 'not-connected', 'RED (the word taken at any age): an idle conversation whose link dropped once refuses every rewind until its program speaks', byAny);
  ok(ahead.got === late.got && stepped.got === link.got && staysYoung === 'not-connected', 'a word dated further ahead of this hub\'s clock than the bound counts as an old one, one of a clock that made a small step back as a young one; RED (ahead is always young): refused for as long as the clock stood ahead', { ahead: ahead.got, stepped: stepped.got, staysYoung });
  ok(near.got === link.got && others.every((g) => g === link.got), '…within the bound it is refused, and every other word stands at any age (a wrapper\'s last one, a record a restart could not read)', { near: near.got, others });
  // the ground of the bound: a wrapper that says the word again while a try hangs says it several times within it; for the others the longest wait between two tries, and behind it the time of one try: ssh gives up a silent link, or a machine's own link waits for its agent's update
  const WRAPPERS = ['data/bin/chat-wrapper.js', 'data/bin/codex-chat-wrapper.js'], again = WRAPPERS.map((f) => Number((/const LINK_AGAIN_MS = (\d+),/.exec(read(f)) || [])[1])), waits = WRAPPERS.map((f) => JSON.parse((/const delay = (\[[\d, ]+\])\[Math\.min\(\d, reconnectAttempts - 1\)\];/.exec(read(f)) || [0, '[]'])[1]));
  const DEVICE = read('src/agentd/client.js'), push = Number((/helloCeilingMs: (\d+),/.exec(DEVICE) || [])[1]), unit = /_unitCureMs = \{ read: (\d+), cure: (\d+), wait: (\d+) \}/.exec(DEVICE), hello = push + Number(unit[1]) + Number(unit[2]) + 2 * Number(unit[3]);
  ok(again.every((ms) => ms > 0 && 3 * ms < BOUND), 'both chat wrappers say the word again at least three times within the bound', { again, BOUND });
  ok(waits.every((w) => w.length > 1 && Math.max(...w) + hello + 60000 < BOUND) && hello > 120000, 'the bound covers the longest wait of both chat wrappers, a hello with its update behind it, and the dial after that', { waits, hello, BOUND });
  ok(between.got === 'not-connected,not-connected,0,false' && behind.got === between.got && over.got === 'stopped,stopped,0,false' && ended.got === over.got, 'between two tries of the re-attach, and while typed lines still go through a bridge just opened: «not connected»; a re-attach given up, an ended conversation: «stopped»', [between.got, behind.got, over.got, ended.got]);
}
giveConsoleBack();
report();
