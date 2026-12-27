#!/usr/bin/env node
// A STOP WHILE THE HUB STILL HOLDS A MESSAGE (row B-b4bf). The connection to a program was replaced while a picked mode was on its way: what is typed then waits in the hub, so that it runs in that mode, though the new
// connection takes lines already. A Stop pressed in that time went behind it. Now it goes at once, and the message comes back into the box: the Stop wins over what waits, wherever it waits, and the pick stays on its way.
// ① a turn runs · ② none does: no Stop is sent at all, and a message typed right behind it runs alone · ③ what a silent connection was given stays there · ④ no connection at all · ⑤ the product's own Stop · ⑥ pictures,
// and every program's own list of messages. Whoever else types through that door: test-stop-held-askers. The scenes drive src/server/press-road.js, src/server/user-input.js and src/server/session-stdout.js with the real
// parts of scripts/lib/bridge-world.mjs. RED CONTROLS: copies of the product with ONE edit; the legs of ④, ⑤ and ⑥ without one drive the same lines as ① and ②, in another place. PURE of processes.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { anchored, landingWriter } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ROOT, until, giveConsoleBack, bridge, require, read, M, PRESS, SS, TYPED, REAL, CHATS, PICK, copyOf, inTurn, hears, opens, replace, replaced, settled, setNextBridge } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const box = (...words) => words.map((w) => w + '\n\n').join('');
const is = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const chip = (v, n) => v.s._normalizer.messages.filter((m) => m.role === 'user').map((m) => m.queueState || null)[n], toast = (v) => v.ops.filter((o) => o.subtype === 'queue-putback').map((o) => [o.n, o.images].join());
/** how many lines a scene waits for: a copy that never sends the last ones is not waited for (`red`, how many it does send) */
const of = (K, n, red) => (K === REAL ? n : red);

console.log('① a turn runs');
const inATurn = async (K, how) => {
  const v = replaced(K), told = []; v.box('typed since'); v.type('go on'); v.type('and on');
  v.stop(how ? { ...how, read: () => told.push('read'), lost: () => told.push('lost') } : undefined);
  const at = v.lines(), chips = [chip(v, 0), chip(v, 1)], marks = v.marks(), runs = v.s._isStreaming; await settled(v, 2); v.done();
  return { at, lines: v.lines(), box: v.box(), chips, toast: toast(v), codes: v.codes(), marks, runs, told };
};
const one = await inATurn(REAL), r1 = await inATurn(copyOf('behind-what-waits', { [PRESS]: [['deps.heldBack?.(sessionId) && ', 'false && ']] }));
ok(one.at === 'interrupt' && one.lines === `interrupt,${PICK}` && one.runs === true && one.marks === 'true,true' && one.codes === '', 'the Stop goes at the press, for the turn that runs; the messages never go, and the pick goes at its time', one);
ok(one.box === box('go on', 'and on') + 'typed since' && is(one.chips, ['removed', 'removed']) && is(one.toast, ['2,0']), 'their words stand in the box, the older first, in front of what was typed since; each bubble says so, in one word for both', one);
ok(r1.at === '' && r1.lines === `${PICK},user,user,interrupt` && r1.box === 'typed since', 'RED (what waits is left where it is): the Stop goes behind the pick and the messages', r1);

console.log('② no turn runs');
const idle = async (K, then) => {
  const v = replaced(K, { runs: false }); v.type('go on'); const set = v.s._isStreaming; v.stop();
  const at = [v.s._isStreaming, v.marks(), v.frames.filter((f) => f.type === 'streaming-label').map((f) => f.label).at(-1)];
  if (then) v.type(then); await settled(v, then ? 2 : 1); v.done();
  return { set, at, lines: v.lines(), words: v.words, second: v.second(), timer: !!v.s._interruptTimer, runs: v.s._isStreaming, box: v.box(), codes: v.codes() };
};
const none = await idle(REAL), next = await idle(REAL, 'something else');
ok(none.set === true && is(none.at, [false, 'false,false', '']) && none.lines === PICK && none.box === box('go on') && none.codes === '', 'the message alone had set the conversation running: it is idle again, no Stop is sent, and the pick goes at its time', none);
ok(next.lines === `${PICK},user` && is(next.words, ['something else']) && next.runs === true && next.second === 0 && next.timer === false, 'a message typed right behind that Stop: one turn begins, its own, in the picked mode, and neither step of the Stop touches it', next);
const r2 = await idle(copyOf('a-stop-for-nothing', { [PRESS]: [['&& !turnMark(session).live) {', '&& false) {']] }), 'something else'), r2b = await idle(copyOf('running-still', { [TYPED]: [['if (alone && alone.opened', 'if (false && alone.opened']] }));
ok(r2.lines === `interrupt,${PICK},user`, 'RED (sent though nothing runs): the program reads a Stop in front of the new message', r2);
ok(r2b.lines.startsWith('interrupt') && r2b.runs === true, 'RED (the state is left as the message had set it): the conversation goes on running with nothing in it', r2b);
// …a turn that the program began meanwhile is a turn: the Stop is for it
const began = async (K) => { const v = replaced(K, { runs: false }); v.type('go on'); v.s._turnOpenedAt = 2000; v.stop(); const at = v.lines(); await settled(v, of(K, 2, 1)); v.done(); return { at, box: v.box(), runs: v.s._isStreaming }; };
const be = await began(REAL), rbe = await began(copyOf('whatever-opened', { [TYPED]: [['alone.opened === (Number(session._turnOpenedAt) || 0)', 'true']] }));
ok(be.at === 'interrupt' && be.box === box('go on') && be.runs === true, 'the program began a turn by itself while the message waited: the Stop goes, for that turn', be);
ok(rbe.at === '' && rbe.runs === false, 'RED (that turn is not asked for): it runs on, and the page says that nothing does', rbe);
// …and whoever counts the turns that begin (a reset mark's one proof is spent with the first) hears of this one as it goes, not as it is typed
const begins = async (K, stop) => { const v = replaced(K, { runs: false }); v.type('go on'); const typed = v.begun(); if (stop) v.stop(); await settled(v, stop ? 1 : 2); v.done(); return [typed, v.begun()].join(); };
const bg = [await begins(REAL, true), await begins(REAL, false)], rbg = await begins(copyOf('begun-as-typed', { [TYPED]: [['if (held) begins = tell; else tell();', 'tell();']] }), true);
ok(is(bg, ['0,0', '0,1']), 'a message that is taken back began no turn, and one that goes begins it as it goes', bg);
ok(rbg === '1,1', 'RED (told as it is typed): a turn is said to begin, and none runs', rbg);

console.log('③ a connection that has said nothing yet');
const silent = async (K) => {
  const v = inTurn(K, { draws: true }); v.on(bridge({ prog: v.prog, slow: true })); v.type('one'); K.PR.pressMode(v.s, v.id, K.adapter, 'acceptEdits'); v.type('two'); v.stop(); const at = v.box();
  v.s.pty.connect(); await settled(v, 3); v.done(); return { at, lines: v.lines(), box: v.box() };
};
const si = await silent(REAL), rsi = await silent(copyOf('all-that-is-held', { [SS]: [['const from = held.from || 0, off = held', 'const from = 0, off = held']] }));
ok(si.at === box('two') && si.lines === `user,${PICK},interrupt` && si.box === si.at, 'the message that was written into it may arrive: it stays, the Stop goes behind it, and only the one behind the pick comes back', si);
ok(rsi.at === box('one', 'two') && rsi.lines.startsWith('user,'), 'RED (every held line is taken): the first one stands in the box and the program reads it as well', rsi);

// …and one that the hub opened by its own look: in its first half second the line waits to be given again, with the pick behind it
const again = async (K) => {
  const v = inTurn(K, { draws: true }), at = {}; let once = false; v.on(bridge({ prog: v.prog, slow: true })); v.type('one'); K.PR.pressMode(v.s, v.id, K.adapter, 'acceptEdits');
  opens(v, () => { if (once) return; once = true; v.stop(); v.type('next'); Object.assign(at, { lines: v.lines(), box: v.box() }); });
  await until(() => once); await settled(v, of(K, 3, 1)); v.done(); return { ...at, end: v.lines(), codes: v.codes() };
};
const ag = await again(REAL), rag = await again(copyOf('nothing-ends-the-hold', { [SS]: [['&& !inputRoad.unanswered(session)) held.go?.();', '&& false) held.go?.();']] }));
ok(ag.box === box('one') && ag.lines === `${PICK},interrupt,user` && ag.end === ag.lines && ag.codes === '', 'it is taken back too; the pick goes at once, for that connection speaks, and so does what is typed behind the Stop', ag);
ok(rag.box === box('one') && rag.lines === 'interrupt' && rag.end === rag.lines, 'RED (nothing ends the hold): the pick and the next message stand there still', rag);
// …the same, and it says nothing in that half second either: what is typed behind the Stop is written into it at once, and the end of the half second finds nothing left to give. (The Stop comes right behind the opening, the first word behind that end, in front of the hub's next look: by the timers' own order)
const slowly = async (K) => {
  const v = hears(inTurn(K, { draws: true })); let b = null; v.s._isStreaming = false; v.on(bridge({ prog: v.prog, slow: true })); v.type('one');
  setNextBridge(() => { const first = !b, next = bridge({ prog: v.prog, slow: true }); if (first) { b = next; queueMicrotask(() => { v.stop(); v.type('next'); setTimeout(() => b.connect(), 1000); }); } return next; });
  await until(() => v.words.length > 0); await settled(v, of(K, 1, 2)); v.done(); return { words: v.words, lines: v.lines(), box: v.box(), codes: v.codes() };
};
const sl = await slowly(REAL), rsl = await slowly(copyOf('given-once-more', { [SS]: [['session.pty !== pty || !held.replaying) return;', 'session.pty !== pty) return;']] }));
ok(is(sl.words, ['next']) && sl.lines === 'user' && sl.box === box('one') && sl.codes === '', 'the message typed then runs once, and the one before it stands in the box', sl);
ok(is(rsl.words, ['next', 'next']), 'RED (that end gives what it was given): it runs twice', rsl);
// …an older Stop that waits behind that line: with the line taken back nothing runs, so neither of the two is sent
const older = async (K) => {
  const v = inTurn(K, { draws: true }), at = {}; let once = false; v.s._isStreaming = false; v.on(bridge({ prog: v.prog, slow: true })); v.type('one'); v.stop(); at.first = v.lines();
  opens(v, () => { if (once) return; once = true; v.stop(); Object.assign(at, { lines: v.lines(), box: v.box(), runs: v.s._isStreaming }); });
  await until(() => once); await settled(v, of(K, 0, 1)); v.done(); return { ...at, end: v.lines(), codes: v.codes() };
};
const ol = await older(REAL), rol = await older(copyOf('judged-before-it-is-idle', { [SS]: [['settle?.(typed);\n  if (held.lines.length <= from && !inputRoad.unanswered(session)) held.go?.();', 'if (held.lines.length <= from && !inputRoad.unanswered(session)) held.go?.();\n  settle?.(typed);']] }));
ok(ol.first === '' && ol.lines === '' && ol.end === '' && ol.box === box('one') && ol.runs === false && ol.codes === '', 'a second Stop takes the line back that an older one waits behind: nothing runs, and the program reads neither', ol);
ok(rol.lines === 'interrupt', 'RED (the hold ends first): the older one is judged as if the line ran, and the program reads it', rol);
// …two picks with a message between them, and the Stop takes that message back: both picks stand in front of what is typed next
const picks = async (K) => {
  const v = hears(inTurn(K, { draws: true })), pick = (mode) => K.PR.pressMode(v.s, v.id, K.adapter, mode); v.on(bridge({ prog: v.prog, slow: true })); v.type('one'); pick('acceptEdits'); v.type('two'); pick('bypassPermissions');
  v.stop(); v.type('three'); v.s.pty.connect(); await settled(v, 4); v.done(); return { lines: v.lines(), words: v.words, box: v.box() };
};
const pk = await picks(REAL), rpk = await picks(copyOf('the-place-it-had', { [SS]: [['  inputRoad.takenOff(session, held.lines.length);\n', '']] }));
ok(pk.lines === `user,${PICK},set_permission_mode bypassPermissions,user` && is(pk.words, ['one', 'three']) && pk.box === box('two'), 'the next message runs in the mode that was picked last', pk);
ok(rpk.lines === `user,${PICK},user,set_permission_mode bypassPermissions`, 'RED (the pick keeps its place behind two lines): it goes behind the message, which runs in the mode before', rpk);
// …an answer waits its half second behind first words that are not a connection's own, and a pick behind it: the end of the hold hurries neither
const answers = async (K) => {
  const v = inTurn(K, { draws: true }); v.ask(v.first, 'R1', 'T1'); const b = v.deaf(); v.press('R1', false); K.PR.pressMode(v.s, v.id, K.adapter, 'acceptEdits'); b.connect('a link that speaks\n'); v.type('go on');
  v.stop(); const at = v.lines(), back = v.box(); await settled(v, 3); v.done(); return { at, back, lines: v.lines() };
};
const an = await answers(REAL), ran = await answers(copyOf('past-the-answer', { [SS]: [['held.lines.length <= from && !inputRoad.unanswered(session)) held.go', 'held.lines.length <= from) held.go']] }));
ok(an.at === 'interrupt' && an.back === box('go on') && an.lines === `interrupt,answer deny,${PICK}`, 'the Stop goes at once, the answer and the pick at their time', an);
ok(ran.at.startsWith('answer deny'), 'RED (whatever waits goes with the hold): the answer is written at once, into what may be no connection yet', ran);
// …and the connection takes the first of two lines and no more: the second comes back, the first is not written twice. The Stop comes right behind that write, in front of every timer: the hub's own look at a typed line, late on a busy machine, opens another connection and gives it the second line alone
const broke = async (K) => { const v = replaced(K), to = v.s.pty, write = to.write; let n = 0; to.write = (l) => { if (l.includes('"type":"user"') && n++ === 1) { queueMicrotask(() => v.stop()); throw new Error('it takes nothing'); } return write.call(to, l); }; v.type('one'); v.type('two'); await until(() => n > 1); await settled(v, of(K, 3, 4)); v.done(); return { n, lines: v.lines(), words: v.words, box: v.box() }; };
const br = await broke(REAL), rbr = await broke(copyOf('from-the-first-again', { [SS]: [['let i = held.from; i < held.lines.length', 'let i = from; i < held.lines.length']] }));
ok(br.lines === `${PICK},user,interrupt` && is(br.words, ['one']) && br.box === box('two') && br.n === 2, 'the second line did not go into that connection: it comes back at the Stop, and the first runs once', br);
ok(is(rbr.words, ['one', 'one']) && rbr.box === box('two'), 'RED (given from the first one on again): it runs twice', rbr);
// …the conversation stands at a question: that is a turn, though no request is out
const asked = async (K) => { const v = replaced(K, { runs: false }); v.s._turnState = 'requires_action'; v.type('go on'); v.stop(); const at = v.lines(), runs = v.s._isStreaming; await settled(v, of(K, 2, 1)); v.done(); return { at, runs, box: v.box() }; };
const qu = await asked(REAL), rqu = await asked(copyOf('a-question-is-no-turn', { [TYPED]: [["ran: wasInFlight || session._turnState === 'requires_action'", 'ran: wasInFlight']] }));
ok(qu.at === 'interrupt' && qu.runs === true && qu.box === box('go on'), 'at a question the Stop goes, and the page goes on showing the turn until it ends', qu);
ok(rqu.runs === false, 'RED (a question counts as no turn): the page says that nothing runs, with the question open', rqu);

console.log('④ no connection at all');
const gone = async (K) => { const v = replaced(K); v.type('go on'); v.s.pty.end(); const none = !v.s.pty; v.stop(); const at = v.box(); await settled(v, 2); v.done(); return { none, at, lines: v.lines(), codes: v.codes() }; };
const go = await gone(REAL);
ok(go.none && go.at === box('go on') && go.lines.split(',').sort().join() === `interrupt,${PICK}` && go.codes === '', 'the words come back at the press; the Stop and the pick go with the next connection, the message with none', go);

console.log('⑤ the product\'s own Stop');
const own = await inATurn(REAL, { origin: 'fallback-stop' });
ok(own.at === 'interrupt' && own.box === one.box && own.marks === 'false,true' && is(own.told, ['read']), 'it does with what waits here what it does with what waits in a wrapper: back into the box; and it is no Stop of the person\'s', own);

console.log('⑥ what comes back');
const shot = async (backend) => {
  const v = replaced(REAL, { backend }); v.type(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo=' } }, { type: 'text', text: 'look at /tmp/a b.txt' }] } }));
  v.stop(); const r = { box: v.box(), chip: chip(v, 0), toast: toast(v), ring: v.s.buffer.split('\n').filter((l) => l.includes('queue_dropped')).length }; v.done(); return r;
};
for (const backend of CHATS) { const r = await shot(backend); ok(is(r, { box: box('look at /tmp/a b.txt'), chip: 'removed', toast: ['1,1'], ring: 1 }), `${backend}: the words with the path in them, the picture named as one that does not come back; its own list of messages reads the record`, r); }

// …with the hub's list of pictures (row B-1e68, src/server/draft-pictures.js; its own suite: test-draft-pictures) the picture comes back as well: out of the card that this program's own list drew for the message
const DP = require(path.join(REPO, 'src/server/draft-pictures.js')), told = [];
for (const backend of CHATS) {
  const pics = DP.install(DP.create({ dataDir: path.join(ROOT, 'pictures-' + backend), activeSessions: { get: (id) => ({ id, clients: { size: 1 } }) }, broadcastToSession: (s, id, m) => told.push(m), writer: landingWriter(), log() { } }));
  const r = await shot(backend), key = told.at(-1).sessionId; await pics.idle(); const rows = pics.rowsOf(key), got = rows.length ? await pics.open(key, rows[0].id) : null, bytes = got && got.fh ? (await got.fh.readFile()).toString('base64') : null; if (got && got.fh) await got.fh.close(); DP.install(null);
  ok(is(r, { box: box('look at /tmp/a b.txt'), chip: 'removed', toast: ['1,0'], ring: 1 }) && rows.length === 1 && bytes === 'iVBORw0KGgo=', `${backend}: with the hub's list of pictures the picture comes back too, byte for byte, and nobody is asked to attach it again`, { r, rows, bytes });
}

// …a long one stands in a file: nobody will read that any more, and its words come back cut, as a wrapper's queue gives them back
const LONG = 'a long story '.repeat(6000), long = async (K) => {
  const v = inTurn(K, { draws: true }); v.s._wrapperFrameFile = true; await v.typed.landing(v.id, LONG, { msgId: 'long' }); replace(v); v.type(LONG, { msgId: 'long' });
  const file = JSON.parse(v.s._bridgeHeldInputs.lines.at(-1)).path || '', stood = fs.existsSync(file); v.stop(); const gone = await until(() => !fs.existsSync(file), of(K, 4000, 200)); v.done(); return { stood, gone, cut: v.box() === box(LONG.slice(0, 20000)), toast: toast(v) };
};
const lo = await long(REAL), rlo = await long(copyOf('its-file-stays', { [TYPED]: [['for (const o of off) if (o.file) dropFrame(o.file);', '']] }));
ok(is(lo, { stood: true, gone: true, cut: true, toast: ['1,0'] }), 'a message of 78 000 characters: its file goes, and 20 000 of them stand in the box', lo);
ok(rlo.stood && !rlo.gone, 'RED (its file is left): it stands there for good', rlo);

// …«Send again» on a message that was not delivered: the new one is taken back, so the old bubble takes a press again
const UD = 'src/server/undelivered-door.js';
const sentAgain = (module) => {
  const v = replaced(REAL), press = () => { const r = module.resend(v.s, v.id, { by: 'a person', msgId: 'old', sendUserInput: v.typed.send }); return r.ok ? 'sent' : r.reason; };
  v.s._undeliveredActs = true; v.s._normalizer.undeliveredOf = () => ({ state: 'undelivered', acts: 0, words: 'once more', pictures: 0 });
  const r = [press(), press()]; v.stop(); const back = v.box(); r.push(press()); v.done(); return { r, back };
};
const se = sentAgain(require(path.join(REPO, UD))), rse = sentAgain(M.load(UD, anchored(read(UD), 'told = { back: () => pend.delete(msgId) }', 'told = null', 'pressed-for-good'), 'pressed-for-good'));
ok(is(se.r, ['sent', 'pending', 'sent']) && se.back === box('once more'), '«Send again»: the words come back into the box, and the button on the old message can be pressed again', se);
ok(is(rse.r, ['sent', 'pending', 'pending']), 'RED (its door is not told): the button answers «pending» for good', rse);

giveConsoleBack();
report();
