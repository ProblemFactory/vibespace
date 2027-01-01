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
//   (⑨ the permission mode by the same road: test-press-mode)
//   ⑩ the page's half of a lost Stop: the running line stays and the button is live again
//   ⑫ the wiring and the words
//   (⑧ the product's own stop, ⑪ the ladder and the ends, ⑬ a rewind: test-press-road-ends)
// RED CONTROLS: copies of the product with ONE edit. PURE of processes: a process number here is one no process can hold, and it has no recorded
// birth, so the second step is SAID where it would signal (src/adapters/claude-code.js) — that sentence is what the legs read.
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { read, realTimeout, sleep, until, HEAL_MS, giveConsoleBack, bridge, spawned, setNextBridge, journal, ROAD, PRESS, TYPED, CLAUDE, N, NAMED, REAL, copyOf, inTurn, callOf, askOf, deafAfterAsk } from './lib/bridge-world.mjs';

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

console.log('— ⑩ the page\'s half of a lost Stop —');
{
  const VIEW = read('src/lib/chat-view.js');
  const err = (src) => { const seen = []; const v = new Function('isScopedRefusal', 't', 'track', 'answerRefusalWords', `return ({ ${cut(src, '  _onSessionError(msg) {', '\n  // Attach failed for a window that never rendered')} });`)(() => true, (x) => x, () => { }, () => '');
    Object.assign(v, { _hideTyping: () => seen.push('the running line is hidden'), _telemDetail: (x) => x, _chatInput: { _endStopPending: () => seen.push('live again') }, _renderers: { appendSystem: (x) => seen.push(x) } });
    v._onSessionError({ type: 'error', scope: 'action', code: LOST, message: 'x' }); return seen.join(' | '); };
  const e = err(VIEW), re = err(anchored(VIEW, "      if (msg.code === 'stop-undelivered') {", '      if (false) {', 'as any refusal'));
  ok(e === `live again | ✗ ${REAL.PR.STOP_UNDELIVERED}` && /the running line is hidden/.test(re), 'the button is live again and the sentence stands; RED (as any refusal): the running turn\'s line and its Stop are hidden', { e, re });
}

console.log('— ⑫ the wiring and the words —');
{
  const ws = read('src/ws-handler.js'), readers = ['claude-stream-json', 'codex-events', 'acp-events'].map((r) => read(`src/server/stdout/${r}.js`));
  ok(read('server.js').includes("require('./src/server/press-road.js').install({ road: { activeSessions, reattachLocalPty, ptyQuietSince }, patch: patchSessionMeta, adapterOf: (b) => adapterRegistry.get(b), broadcast: broadcastToSession, buffersDir: BUFFERS_DIR, heldBack: (id) => sendUserInput.heldBack(id) });"), 'server.js hands the road, the windows, the wrappers\' files and what the hub holds in');
  ok(/pressStop\(session, data\.sessionId, session && adapterRegistry\.get\(session\.backend\), \{ person: ws\._personPage === true, say \}\)/.test(ws) && /pressMode\(session, data\.sessionId, session && adapterRegistry\.get\(session\.backend\), data\.mode, data\.by, \{ person: ws\._personPage === true, nth \}\)/.test(ws) && !/formatInterrupt|formatSetPermissionMode/.test(ws), 'the two ws cases press by this road and write no line of their own');
  ok(readers.every((r) => r.includes("if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack') { acked(session, msg); continue; }") && !/_stdinAckReceived/.test(r)), 'every reader hands the wrapper\'s word to the road');
  const pool = read('src/server/usage-pool-engine.js');
  ok(read('server.js').includes("wss, WS_OPEN, presses: () => require('./src/server/press-road.js'),") && pool.includes('\n  presses = () => null,') && /presses\(\)\.pressStop\(session, id, adapter, \{ origin: 'fallback-stop', replaced: again, lost: \(why, runs\) => \{/.test(pool) && !/adapter\.(formatInterrupt|postInterrupt)\(/.test(pool), 'the stop on a forbidden fallback goes by it, and says «turn stopped» once it was read');
  ok(['zh', 'ja'].every((l) => [REAL.PR.STOP_UNDELIVERED, REAL.PR.MODE_UNDELIVERED, REAL.PR.MODE_OVER].every((s) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(s)}: "`))) && [REAL.PR.STOP_UNDELIVERED, REAL.PR.MODE_UNDELIVERED, REAL.PR.MODE_OVER].every((s) => read('src/lib/chat-view.js').includes(`t('${s}')`)), 'the three sentences are the page\'s own, in zh and ja');
}

giveConsoleBack();
report();
