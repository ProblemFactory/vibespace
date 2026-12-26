#!/usr/bin/env node
// A STOP WHILE THE HUB STILL HOLDS A MESSAGE (row B-b4bf). The connection to a program was replaced while a picked mode was on its way: what is typed then waits in the hub, so that it runs in that mode, though the new
// connection takes lines already. A Stop pressed in that time went behind it. Now it goes at once, and the message comes back into the box: the Stop wins over what waits, wherever it waits, and the pick stays on its way.
// ① a turn runs · ② none does: no Stop is sent at all, and a message typed right behind it runs alone · ③ what a silent connection was given stays there · ④ no connection at all · ⑤ the product's own Stop · ⑥ pictures,
// and every program's own list of messages · ⑦ a dispatch is over as its compaction is taken back · ⑧ everyone who types through that door has an entry. The scenes drive src/server/press-road.js, src/server/user-input.js
// and src/server/session-stdout.js with the real parts of scripts/lib/bridge-world.mjs. RED CONTROLS: copies of the product with ONE edit. PURE of processes.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { HEAL_MS, REPO, sleep, until, giveConsoleBack, bridge, reads, require, read, M, PRESS, SS, TYPED, REAL, CHATS, copyOf, inTurn, opens } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const PICK = 'set_permission_mode acceptEdits', box = (...words) => words.map((w) => w + '\n\n').join('');
const is = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** a conversation whose connection was replaced while a picked mode was on its way: the pick went into one that nobody reads, and what is typed now waits until it was given to this one */
const replaced = (K, { runs = true, backend = 'claude', ...more } = {}) => {
  const v = inTurn(K, { draws: true, backend, ...more }), A = K.adapterRegistry.get(backend);
  v.words = []; reads(v, (f) => { const c = f.type === 'user' ? f.message.content : f.type === 'chat-input' ? f.text : null; if (c !== null) v.words.push(typeof c === 'string' ? c : c.map((b) => b.text || `(${b.type})`).join(' ')); });
  if (!runs) v.s._isStreaming = false;
  v.on(bridge()).connect();
  K.PR.pressMode(v.s, v.id, A, 'acceptEdits');
  v.on(bridge({ prog: v.prog })).connect(); opens(v);
  v.stop = (o = { person: true }) => K.PR.pressStop(v.s, v.id, A, o);
  v.chip = (msgId) => v.s._normalizer.messages.filter((m) => m.role === 'user').map((m) => m.queueState || null)[msgId];
  v.toast = () => v.ops.filter((o) => o.subtype === 'queue-putback').map((o) => [o.n, o.images].join());
  return v;
};
/** the program has read that many lines, and there was time for one more. A copy that never sends the last ones is not waited for: `red`, how many it does send */
const settled = async (v, n) => { await until(() => v.prog.lines.length >= n, 1500); await sleep(HEAL_MS); }, of = (K, n, red) => (K === REAL ? n : red);

console.log('① a turn runs');
const inATurn = async (K, how) => {
  const v = replaced(K), told = []; v.box('typed since'); v.type('go on'); v.type('and on');
  v.stop(how ? { ...how, read: () => told.push('read'), lost: () => told.push('lost') } : undefined);
  const at = v.lines(), chips = [v.chip(0), v.chip(1)], marks = v.marks(), runs = v.s._isStreaming; await settled(v, 2); v.done();
  return { at, lines: v.lines(), box: v.box(), chips, toast: v.toast(), codes: v.codes(), marks, runs, told };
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
  v.stop(); const r = { box: v.box(), chip: v.chip(0), toast: v.toast(), ring: v.s.buffer.split('\n').filter((l) => l.includes('queue_dropped')).length }; v.done(); return r;
};
for (const backend of CHATS) { const r = await shot(backend); ok(is(r, { box: box('look at /tmp/a b.txt'), chip: 'removed', toast: ['1,1'], ring: 1 }), `${backend}: the words with the path in them, the picture named as one that does not come back; its own list of messages reads the record`, r); }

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

console.log('⑦ a dispatch');
const WD = 'src/server/worker-dispatch.js', CID = '0b4bf000-0000-4000-8000-000000000001';
const dispatched = async (module, stop, late = 0) => {
  const v = replaced(REAL, { runs: false }), did = [], led = new Map(), bounds = []; let shift = 0; v.s.claudeSessionId = v.s.backendSessionId = CID;
  const ge = { reach: () => 'messageable', sharesGroup: () => true, get: () => null, dispatchLedger: { get: (k) => led.get(k), set: (k, p) => led.set(k, { ...led.get(k), ...p }) }, sendToAgent: async () => { did.push('the brief'); return { ok: true, group: { id: 'g' }, message: null, woke: [] }; } };
  const mayWake = () => { did.push('a wake, reserved'); return true; }; mayWake.refund = () => did.push('…given back');
  const d = module.create({ activeSessions: v.act, getGroups: () => ge, getSendUserInput: () => v.typed.send, authorizeSpend: () => ({ ok: true, identity: { key: 'a', name: 'A' }, hold: 'h' }), noteSpend: () => did.push('a turn, counted'), releaseSpend: () => did.push('the turn, given back'), waitMs: 20000, now: () => Date.now() + shift, ...(late ? { awaitEnd: async (wid, o) => { bounds.push(o.timeoutMs); return { ended: false, waitedMs: 1 }; } } : {}) });
  const going = d.dispatch({ from: 'asker', target: { cid: CID }, text: 'the brief', mayWake });
  await until(() => v.s._streamingKind === 'compacting'); const label = !!v.s._streamingLabel, early = did.join(); shift = late;
  if (stop) v.stop(); const r = await going; await settled(v, 1); d.close(); v.done();
  return { ok: r.ok, code: r.code || null, label, early, did, bounds, lines: v.lines(), box: v.box(), runs: [v.s._isStreaming, v.s._streamingLabel, v.s._streamingKind], ledger: [...led.values()].map((e) => [e.compactAt > 0, e.deliveredAt > 0].join()) };
};
const wd = require(path.join(REPO, WD)), copy = (tag, from, to) => M.load(WD, anchored(read(WD), from, to, tag), tag);
const di = await dispatched(wd, true), rdi = await dispatched(copy('the-brief-all-the-same', 'if (compaction.stopped) {', 'if (false) {'), true), dw = await dispatched(wd, false), rdw = await dispatched(copy('counted-at-once', 'if (sent.held) {', 'if (false) {'), false);
ok(di.ok === false && di.code === 'stopped_first' && di.label && is(di.did, ['a wake, reserved', 'the turn, given back', '…given back']) && di.lines === PICK && di.box === '' && is(di.runs, [false, '', null]) && is(di.ledger, ['false,false']), 'its compaction is taken back: no brief follows, nobody is woken, what it held is given back, nothing stands in the person\'s box, and the same dispatch may be sent again', di);
ok(rdi.did.includes('the brief'), 'RED (the rest of it goes on): the brief is sent into the conversation that was just stopped', rdi.did);
ok(dw.ok === true && dw.early === 'a wake, reserved' && is(dw.did, ['a wake, reserved', 'a turn, counted', 'the brief']) && dw.lines === `${PICK},user`, 'with no Stop it goes behind the pick, and its turn is counted once it went', dw);
ok(rdw.early === 'a wake, reserved,a turn, counted', 'RED (counted as it is typed): a turn is counted that a Stop may still take back', rdw.early);
const lt = await dispatched(wd, false, 15000), rlt = await dispatched(copy('a-bound-for-each-wait', 'Math.max(1, waitMs - (now() - t0))', 'waitMs'), false, 15000);
ok(lt.ok === true && lt.bounds.length === 1 && lt.bounds[0] > 0 && lt.bounds[0] <= 5000, 'a compaction that went late: both waits stand under one bound', lt.bounds);
ok(is(rlt.bounds, [20000]), 'RED (each wait has the whole bound): the answer comes when nobody waits for it any more', rlt.bounds);

console.log('⑧ who types through that door');
{
  const files = ['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).filter((f) => f.endsWith('.js') && !f.startsWith('lib' + path.sep)).map((f) => path.join('src', f))];   // the page's own files (src/lib) hold no such door
  /** the origins a text's calls of that door name; one that names none is `ws` (its default), one that names it by anything but a word is unread */
  const origins = (text) => [...text.matchAll(/\bsendUserInput\((?!\))/g)].map((m) => { let j = m.index + m[0].length; for (let d = 1; d && j < text.length; j++) d += text[j] === '(' ? 1 : text[j] === ')' ? -1 : 0; const call = text.slice(m.index, j); return (/\borigin: '([\w-]+)'/.exec(call) || [])[1] || (call.includes('origin') ? 'unread' : 'ws'); });
  const seen = new Set(files.flatMap((f) => origins(read(f)))), listed = Object.keys(REAL.UI.ASKERS);
  ok(is([...seen].sort(), [...listed].sort()), 'each asker has an entry that says what it does with a line that is given back, and each entry an asker', { seen: [...seen], listed });
  ok(!listed.includes(origins("const r = sendUserInput(sid, text, { msgId: 'x', origin: 'new-door' });")[0]), 'RED (a planted asker): it has none');
  ok(is(listed.filter((o) => REAL.UI.ASKERS[o] !== 'box'), ['dispatch', 'group-handover']), 'every asker but two is a person: the words go back into the box');
}
giveConsoleBack();
report();
