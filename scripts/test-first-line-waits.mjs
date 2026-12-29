#!/usr/bin/env node
// NOTHING IS WRITTEN INTO A CHAT BEFORE ITS NEW WRAPPER READS (row B-fea9, 主开发 r19054 / r19069). Behind the two terminals of a chat that was just started a line comes back as a record of the program, and a long one is cut; the wrapper
// says `_stdin_ack` with `reads` once both are raw, and what was sent until then waits for that word (src/server/input-road.js starts). What a real holder and a real wrapper do: test-first-message-whole.
// ① the word: messages and a picked mode go at it, once, in their order; a person's message waits in front of its door · ② no word: from the third second on the page says that it waits, at the bound it goes and the page
// says so · ③ a Stop takes them back · ④ the connection is replaced meanwhile, or never came · ⑤ who is not asked for a word: a wrapper that ran before this hub, a pipe · ⑥ the conversation ends first: the words come back ·
// ⑦ whoever else writes into it stands in the same line · ⑧ a message that its wrapper refused as torn all the same: its bubble says so, its words come back. The scenes drive the product's files with the real parts of scripts/lib/bridge-world.mjs; RED CONTROLS: copies
// of the product with ONE edit. PURE of processes.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { checker } from './lib/check.mjs';
import { REPO, N, giveConsoleBack, bridge, require, journal, sleep, until, HEAL_MS, SS, ROAD, TYPED, PRESS, REAL, PICK, CHATS, copyOf, inTurn, hears, opens, settled } from './lib/bridge-world.mjs';

const { ok, report } = checker();
const is = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const { STARTS_MS, SAYS_MS } = require(path.join(REPO, ROAD)), BOUND = STARTS_MS / 50, SAYS = SAYS_MS / 50;   // (the world's clock runs fifty times faster)
const word = (b) => b.say({ type: '_stdin_ack', timestamp: Date.now(), reads: true });
/** a chat that was just started: its bridge is there (or `up: false`: not yet), its wrapper has said nothing */
const born = (K, { up = true, newWrapper = true, pipe = false, slow = false, host = null, backend = 'claude' } = {}) => {
  const v = hears(inTurn(K, { draws: true, backend })); v.s._isStreaming = false; if (host) v.s.host = host;
  const b = bridge({ prog: v.prog, slow }); if (pipe) b._pipe = true;
  v.on(b, { newWrapper }); if (up) b.connect(); v.b = b; return v;
};
/** the door of a page's box, of a reply and of «Send again»: the landing first, then the send in that very step */
let sends = 0;
const door = async (v, text) => { const msgId = `m-${++sends}`, wait = v.typed.landing(v.id, text, { msgId }); if (wait) await wait; return v.typed.send(v.id, text, { msgId }); };
const bubble = (v, n = 0) => v.s._normalizer.messages.filter((m) => m.role === 'user').map((m) => [m.queueState || null, m.doubt || null].join())[n] || null;
const mode = (v, m = 'acceptEdits') => v.K.PR.pressMode(v.s, v.id, v.K.adapterRegistry.get('claude'), m);

console.log('① the word');
const atWord = async (K) => {
  const v = born(K); v.type('one'); mode(v); v.type('two'); const before = v.lines(); word(v.b); const at = v.lines(), words = [...v.words];
  await sleep(HEAL_MS); v.done(); return { before, at, words, end: v.lines(), codes: v.codes() };
};
const [w1, r1, r1b] = await Promise.all([atWord(REAL), atWord(copyOf('written-at-once', { [SS]: [['if (newWrapper && session.mode', 'if (false && session.mode']] })), atWord(copyOf('word-unheard', { [ROAD]: [['  reads(session, true);   // whatever it says of a line', '  // whatever it says of a line']] }))]);
ok(w1.before === '' && w1.at === `user,${PICK},user` && is(w1.words, ['one', 'two']) && w1.end === w1.at && w1.codes === '', 'two messages and a mode picked between them wait, and go at the word: once each, in the order they were given', w1);
ok(r1.before === `user,${PICK},user`, 'RED (no word is waited for): all three are written into terminals that still keep lines', r1);
ok(r1b.at === '', 'RED (the word is not heard): they wait on behind it', r1b);
const alone = async (K) => { const v = born(K); mode(v); const before = v.lines(); word(v.b); const at = v.lines(); v.done(); return [before, at]; };
const al = await alone(REAL); ok(is(al, ['', PICK]), 'a picked mode alone waits for it too', al);
const after = async () => { const v = born(REAL); word(v.b); v.type('one'); const at = v.lines(); await settled(v, 1); v.done(); return { at, end: v.lines(), codes: v.codes() }; };
const af = await after(); ok(af.at === 'user' && af.end === 'user' && af.codes === '', 'what is sent behind the word goes at once, and once', af);

const page = async (K) => { const v = born(K), a = door(v, 'one'), b = door(v, 'two'); await sleep(20); const before = [v.lines(), v.words.length, bubble(v), v.s._isStreaming]; word(v.b); const got = await Promise.all([a, b]); await sleep(HEAL_MS); v.done(); return { before, words: v.words, got: got.map((x) => x.ok) }; };
const [pg, rpg] = await Promise.all([page(REAL), page(copyOf('no-wait-at-the-door', { [TYPED]: [['const opens = whenReads(session, T);', 'const opens = null;']] }))]);
ok(is(pg.before, ['', 0, null, false]) && is(pg.words, ['one', 'two']) && is(pg.got, [true, true]), 'a person\'s message waits in front of its door: nothing is drawn or set running before the word, and at it both go in their order', pg);
ok(rpg.before[2] !== null, 'RED (the door does not wait): its bubble stands there while nobody heard it', rpg);

const BIG = 'w '.repeat(50000) + 'end';   // …more than a line carries: it rides a file
const byFile = async (K) => {
  const v = born(K), t = door(v, BIG); await sleep(20); const before = v.lines(); v.writeSide({ pid: -1, streaming: true, caps: { receipts: true, frameFile: true } });   // (its wrapper's side file comes with the wrapper)
  word(v.b); const got = await t; await sleep(20); const at = v.lines(), line = JSON.parse(v.b.written.pop() || '{}'); let whole = false; try { whole = JSON.parse(fs.readFileSync(line.path, 'utf8')).message.content.map((b) => b.text).join('') === BIG; } catch { }
  v.done(); return { before, ok: got.ok, at, whole, named: !!line.webui_msg_id };
};
const bf = await byFile(REAL), rbf = await byFile(copyOf('weighed-too-early', { [TYPED]: [['const big = made ? null : weigh(', 'const big = true ? null : weigh(']] }));
ok(is(bf, { before: '', ok: true, at: '_frame_file', whole: true, named: true }), 'a big first message: only at the word is it asked what its wrapper takes, and it goes by its file, whole, under its name', bf);
ok(rbf.at === 'user', 'RED (it is weighed as it comes, before its wrapper has said what it takes): one long line into the terminal', rbf);
const each = async (backend) => { const v = born(REAL, { backend }); v.type('one'); const before = v.words.length; word(v.b); const at = [...v.words]; v.done(); return [before, at.length]; };
const ea = Object.fromEntries(await Promise.all(CHATS.map(async (b) => [b, await each(b)])));
ok(CHATS.length >= 4 && Object.values(ea).every((x) => is(x, [0, 1])), 'the word is heard by the reader of each program\'s records', ea);

console.log('② no word');
const says = async (K, { waits = true, after = 0 } = {}) => {
  const v = born(K); if (after) await sleep(after); const t = waits ? door(v, 'one') : null; await sleep(5); const first = v.codes(); await sleep(SAYS + 40); const at = v.codes(); word(v.b); if (t) await t; await sleep(HEAL_MS); v.done(); return { first, at, end: v.codes(), words: v.words };
};
const [s1, s2, s0] = await Promise.all([says(REAL), says(REAL, { after: SAYS + 30 }), says(REAL, { waits: false })]);   // (side by side: each is a conversation of its own)
ok(s1.first === '' && s1.at === 'start-waits' && s1.end === s1.at && is(s1.words, ['one']), `what still waits after ${SAYS_MS / 1000} s is said, once`, s1);
ok(s2.first === 'start-waits' && s2.end === s2.first, '…and of what is sent later than that, at once', s2);
ok(s0.end === '', '…and nothing where nothing waits', s0);
const bound = async (K, { says = true } = {}) => {
  const v = born(K), n = journal.length; if (says) v.type('one'); await sleep(BOUND / 2); const half = v.lines(); await until(() => v.lines() !== '', BOUND * 2); await sleep(HEAL_MS); const at = v.lines(); word(v.b); await sleep(HEAL_MS); v.done();
  return { half, at, end: v.lines(), codes: v.codes(), told: journal.slice(n).filter((l) => l.includes(`[${v.id}] its wrapper has not said that it reads`)).length };
};
const [b1, b0, rb] = await Promise.all([bound(REAL), bound(REAL, { says: false }), bound(copyOf('unsaid', { [SS]: [['if (n) broadcastToSession(session, id, { type: \'error\', code: \'start-\' + what', 'if (false) broadcastToSession(session, id, { type: \'error\', code: \'start-\' + what']] }))]);
ok(b1.half === '' && b1.at === 'user' && b1.end === 'user' && b1.codes === 'start-waits,start-unsaid' && b1.told === 1, `a wrapper that says nothing for ${STARTS_MS / 1000} s is given what waits, once, and the page says so; a word that comes later gives nothing again`, b1);
ok(b0.at === '' && b0.codes === '' && b0.told === 1, 'nothing waited: the journal has it, and the page says nothing', b0);
ok(rb.at === 'user' && rb.codes === '', 'RED (the page is not told): the message goes on no word, and nobody knows', rb);

const repeats = async (K) => {   // …the terminals still in line mode: they give back what was written at the bound
  const v = born(K); v.prog.acks = null; v.type('one'); await until(() => v.lines() !== '', BOUND * 2); const line = v.b.written.filter((x) => x.includes('"one"')).pop().trim(), mark = JSON.parse(line).webui_msg_id;
  for (const rec of [JSON.parse(line), JSON.parse(line)]) v.b.say(rec); const count = () => v.s._normalizer.messages.filter((m) => m.role === 'user').length, at = count(), r = { mark: !!mark, at, codes: v.codes() }; v.done(); return r;
};
const [rp, rrp] = await Promise.all([repeats(REAL), repeats(copyOf('the-repeat-is-a-record', { [ROAD]: [["l && l.size ? text.slice(0, at).split('\\n').filter(", "false ? text.slice(0, at).split('\\n').filter("]] }))]);
ok(rp.at === 1 && rp.mark, 'what the terminals repeat of it before the word is no second message', rp);
ok(rrp.at > 1, 'RED (it is taken for a record of the program): a second bubble stands there', rrp);

console.log('③ a Stop meanwhile');
const stopped = async (K) => { const v = born(K); v.type('one'); v.K.PR.pressStop(v.s, v.id, v.K.adapterRegistry.get('claude'), { person: true }); const box = v.box(), runs = v.s._isStreaming; word(v.b); await sleep(HEAL_MS); v.done(); return { box, runs, lines: v.lines() }; };
const st = await stopped(REAL); ok(st.box.includes('one') && st.runs === false && st.lines === '', 'the message stands in the box again, nothing runs, and at the word nothing goes', st);
const idle = async (K) => { const v = born(K), told = []; v.K.PR.pressStop(v.s, v.id, v.K.adapterRegistry.get('claude'), { person: true, lost: (why) => told.push(why) }); await sleep(SAYS + 40); const codes = v.codes(); word(v.b); await sleep(HEAL_MS); v.done(); return { told, codes, lines: v.lines() }; };
const [id, rid] = await Promise.all([idle(REAL), idle(copyOf('a-stop-for-nothing', { [PRESS]: [['if (isStarting(session) && turnMark(session).live !== true) {', 'if (false) {']] }))]);
ok(is(id.told, ['no turn runs']) && id.codes === '' && id.lines === '', 'pressed while nothing runs: nothing is sent, and nothing is said to wait', id);
ok(rid.lines === 'interrupt', 'RED (it waits like any press): the program reads a Stop as the first thing of its life', rid);
const atDoor = async () => { const v = born(REAL), t = door(v, 'one'); await sleep(5); const n = v.typed.stopAsked(v.id), got = await t; await sleep(SAYS + 40); const codes = v.codes(); word(v.b); await sleep(HEAL_MS); v.done(); return { n, code: got.code, lines: v.lines(), codes }; };
const ad = await atDoor(); ok(ad.n === 1 && ad.code === 'stopped_first' && ad.lines === '' && ad.codes === '', 'one that waits in front of its door is refused by name, for its page to give the words back; and nothing is said to wait', ad);

/** a goal, a review: `picks` says of each whether it goes */
const goes = (p) => Promise.race([p, sleep(HEAL_MS).then(() => 'waits')]);
const turns = async (K) => {
  const v = born(K), t = door(v, 'one'); await sleep(5); const goal = v.typed.behind(v.id, { turn: true }), model = v.typed.behind(v.id); v.typed.stopAsked(v.id); const got = await t, r = { code: got.code, goal: await goes(goal), model: await goes(model) };
  const t2 = door(v, 'two'); await sleep(5); word(v.b); await goes(t2); v.done(); return { ...r, words: v.words };
};
const [tn, rtn] = await Promise.all([turns(REAL), turns(copyOf('a-goal-goes-behind-the-stop', { [TYPED]: [['T.go(!T.no);', 'T.go();']] }))]);
ok(is(tn, { code: 'stopped_first', goal: false, model: true, words: ['two'] }), 'a goal that waits behind that message is dropped with it: it would open a turn behind the Stop; a model picked there goes, and what is typed after the Stop goes at the word', tn);
ok(rtn.goal === true, 'RED (it is taken for a pick like any other): it opens a turn behind the Stop', rtn);
const goalAlone = async (K, stop) => { const v = born(K), p = v.typed.behind(v.id, { turn: true }), before = p ? await goes(p) : 'at once'; if (stop) v.typed.stopAsked(v.id); else word(v.b); const at = p ? await goes(p) : null; if (stop) word(v.b); await sleep(5); const t = door(v, 'one'); await goes(t || 0); await sleep(20); v.done(); return { before, at, words: v.words }; };
const [ga, rga] = await Promise.all([Promise.all([goalAlone(REAL, false), goalAlone(REAL, true)]), goalAlone(copyOf('a-goal-hears-no-stop', { [TYPED]: [['if (T.turn) T.no = true; else T.stopped = true;', 'if (!T.turn) T.stopped = true;'], ['for (const T of all) { leaves(session, T);', 'for (const T of out) { leaves(session, T);']] }), true)]);
ok(is(ga, [{ before: 'waits', at: true, words: ['one'] }, { before: 'waits', at: false, words: ['one'] }]), 'a goal set alone into a chat that still starts: it goes at the word; a Stop before that drops it, and the next message goes as ever', ga);
ok(rga.at === 'waits', 'RED (the Stop passes it over): it waits on, and opens its turn behind the Stop', rga);
/** the page hears what became of each in the order it typed them: a goal that is dropped first would take the box, and the message would come to stand in front of it */
const order = async (K) => { const v = born(K), seen = [], t = door(v, 'one').then((r) => seen.push(r.code)), g = v.typed.behind(v.id, { turn: true }).then((its) => seen.push(`goal ${its}`)); await sleep(5); v.typed.stopAsked(v.id); await Promise.all([t, g]); v.done(); return seen.join(); };
const od = await order(REAL); ok(od === 'stopped_first,goal false', 'a message and a goal behind it, then a Stop: the message is refused first', od);
const later = async () => { const v = born(REAL); word(v.b); const p = v.typed.behind(v.id, { turn: true }); v.done(); return p; };
ok((await later()) === null, '…and once the program reads, with nothing in the line, it goes at once', null);

console.log('④ its connection');
const healed = async (K) => {
  const v = born(K); v.type('one'); opens(v); v.E.reattachLocalPty(v.id, v.s, 'a heal'); const c = v.s.pty; await sleep(HEAL_MS); const before = v.lines(); word(c); await sleep(HEAL_MS); v.done(); return { before, words: v.words, codes: v.codes() };
};
const hl = await healed(REAL), rhl = await healed(copyOf('the-client-is-taken-for-the-reader', { [ROAD]: [['  if (s) { if (up) s.up = pty; return; }', '  if (s) { if (up) { s.up = pty; reads(session); } return; }']] }));
ok(hl.before === '' && is(hl.words, ['one']) && hl.codes === 'start-waits', 'replaced while the wrapper starts: the message waits on, and goes once, at the word that comes through the new one', hl);
ok(rhl.before !== '', 'RED (the first byte of the holder\'s client is taken for the word): it is written before the wrapper reads', rhl);
const never = async () => { const v = born(REAL, { up: false }); v.type('one'); opens(v); await until(() => v.words.length > 0, BOUND * 3); await sleep(HEAL_MS * 2); v.done(); return { words: v.words }; };
const ne = await never(); ok(is(ne.words, ['one']), 'one that never connected: behind the bound the hub opens another as ever, and the message goes through that, once', ne);

console.log('⑤ who is not asked');
const ran = async (o) => { const v = born(REAL, o); v.type('one'); const at = v.lines(); await sleep(HEAL_MS); v.done(); return { at, words: v.words }; };
const old = await ran({ newWrapper: false }), pipe = await ran({ pipe: true });
ok(old.at === 'user' && is(old.words, ['one']), 'a wrapper that ran before this hub came: its message goes at once, as ever', old);
ok(pipe.at === 'user' && is(pipe.words, ['one']), 'a pipe has no terminal: at once', pipe);
const there = born(REAL, { host: 'other' }); there.type('one'); const th = [there.lines()]; word(there.b); th.push(there.lines()); there.done();
ok(is(th, ['', 'user']), '…but a chat on another machine whose wrapper runs here is: the same two terminals stand in front of it', th);

console.log('⑥ the end comes first');
const ends = async () => { const v = born(REAL), told = []; v.type('one', { told: { went: () => told.push('went'), ended: () => told.push('ended') } }); require(path.join(REPO, ROAD)).heldEnds(v.s); await sleep(BOUND + HEAL_MS); const at = v.lines(); v.done(); return { told, at, codes: v.codes() }; };
const en = await ends(); ok(is(en.told, ['ended']) && en.at === '' && en.codes === '', 'whoever sent it hears that the conversation ended, and nothing is written behind that', en);

const shut = async () => { const v = born(REAL), t = door(v, 'one'); await sleep(5); require(path.join(REPO, ROAD)).heldEnds(v.s); const got = await t; v.done(); return { ok: got.ok, code: got.code, lines: v.lines(), drawn: bubble(v) }; };
const sh = await shut(); ok(sh.ok === false && sh.code === 'no_session' && sh.lines === '' && sh.drawn === null, 'a message in front of its door is refused by name: its page gives the words back, and no bubble says that it went', sh);
const held = async (K) => { const v = born(K); v.type('one', { origin: 'doc-comment' }); K.IR.heldEnds(v.s); const r = { box: v.box(), drawn: bubble(v), by: v.ops.filter((o) => o.subtype === 'queue-putback').map((o) => o.by).join() }; v.done(); return r; };
const hd = await held(REAL), rhd = await held(copyOf('gone-with-the-end', { [TYPED]: [["if (held && !gone) unheard(sessionId, session, this, 'exit');", '']] }));
ok(hd.box.includes('one') && hd.drawn === 'removed,exit' && hd.by === 'exit', 'a person\'s words that the hub held go back into the box, and their bubble says that they were not delivered', hd);
ok(!rhd.box.includes('one'), 'RED (nobody gives them back): they are gone with the conversation', rhd);
const died = async (K, acks) => { const v = born(K); word(v.b); v.prog.acks = null; v.type('one', { msgId: 'a' }); if (acks) v.b.say({ type: '_stdin_ack', msg_id: 'a' }); K.IR.heldEnds(v.s); const r = { sent: v.lines(), box: v.box(), drawn: bubble(v) }; v.done(); return r; };
const d1 = await died(REAL, false), d2 = await died(REAL, true), rd = await died(copyOf('never-read', { [ROAD]: [["if (e.named) tell(() => e.typed.torn('exit'));", "if (false) tell(() => e.typed.torn('exit'));"]] }), false);
ok(d1.sent === 'user' && d1.box.includes('one') && d1.drawn === 'removed,exit', 'written, and its wrapper was gone before it read the line: the words come back, the bubble says so', d1);
ok(d2.sent === 'user' && d2.box === '' && d2.drawn === ',', '…one that the wrapper read is the wrapper\'s to tell of', d2);
const relinked = async (K) => { const v = born(K); word(v.b); v.prog.acks = null; v.type('one', { msgId: 'a' }); opens(v); v.E.reattachLocalPty(v.id, v.s, 'a heal'); await sleep(HEAL_MS); const sent = v.words.length; K.IR.heldEnds(v.s); const r = { sent, box: v.box(), drawn: bubble(v) }; v.done(); return r; };
const rl = await relinked(REAL), rrl = await relinked(copyOf('the-old-connection-counts', { [ROAD]: [['if (up && unread.has(session) && !unsaid.has(session)) unread.set(', 'if (false) unread.set(']] }));
ok(rl.sent === 1 && rl.box === '' && rl.drawn === ',', '…and one whose connection was replaced before the word came: that word may have been said to nobody, so nothing is claimed of it', rl);
ok(rrl.drawn === 'removed,exit', 'RED (it is claimed all the same): a message that may have run is told as not delivered', rrl);
ok(rd.box === '' && rd.drawn === ',', 'RED (nobody asks what was never read): it stands there as if it had gone', rd);

console.log('⑦ whoever else writes');
const others = async (K, { heals = false } = {}) => {
  const v = born(K); v.s.pty.write('{"type":"set-goal","goal":"g"}\n'); v.type('one'); if (heals) { opens(v); v.E.reattachLocalPty(v.id, v.s, 'a heal'); await sleep(HEAL_MS); v.s.pty.write('{"type":"queue-resync"}\n'); }
  const before = v.lines(); await sleep(SAYS + 40); const codes = v.codes(); word(v.s.pty); await sleep(HEAL_MS); v.s.pty.write('{"type":"queue-resync"}\n'); const end = v.lines(); v.done(); return { before, end, codes };
};
const o2 = await others(REAL, { heals: true }), [o1, ro] = await Promise.all([others(REAL), others(copyOf('at-the-doors-alone', { [SS]: [['  if (inputRoad.isStarting(session) && !ptyProcess._pipe) {', '  if (false) {']] }))]);
ok(o1.before === '' && o1.end === 'set-goal,user,queue-resync', 'a goal, a setting, a name: held at the terminal itself, in the one line, and behind the word written as ever', o1);
ok(o2.before === '' && o2.end === 'set-goal,user,queue-resync,queue-resync', '…so too through a connection that took the first one\'s place', o2);
ok(ro.before === 'set-goal', 'RED (each door by itself): one that does not know of the start writes into it', ro);
const own = async () => { const v = born(REAL); v.s.pty.write('{"type":"queue-resync"}\n'); await sleep(SAYS + 40); const codes = v.codes(); word(v.b); v.done(); return codes; };
const ow = await own(); ok(ow === '', 'a line that the hub writes by itself is nothing that a person waits for', ow);

console.log('⑧ refused as torn all the same');
const LONG = 'w '.repeat(6000) + 'end', nack = (b, bytes = 4094) => b.say({ type: '_stdin_nack', timestamp: Date.now(), reason: 'torn', bytes });
const markOf = (v, words) => v.s._normalizer.messages.filter((m) => m.role === 'user' && (m.content || []).map((b) => b.text || '').join('') === words).map((m) => [m.queueState || null, m.doubt || null].join()).join(' ');
const torn = async (K, { bytes, more = false, first = true } = {}) => {
  const v = born(K); word(v.b); v.prog.acks = null; if (first) v.type('short', { msgId: 'a' }); v.type(LONG, { msgId: 'b' }); if (more) v.type(LONG + 'c', { msgId: 'c' });
  v.b.say({ type: '_stdin_ack', msg_id: 'a' }); nack(v.b, bytes); if (more) v.b.say({ type: '_stdin_ack', msg_id: 'c' }); await sleep(20);
  const r = { box: v.box().trim() === LONG, drawn: ['short', LONG, LONG + 'c'].map((w) => markOf(v, w)), runs: v.s._isStreaming, by: v.ops.filter((o) => o.subtype === 'queue-putback').map((o) => o.by).join() }; v.done(); return r;
};
const t1 = await torn(REAL), t2 = await torn(REAL, { more: true }), t3 = await torn(REAL, { bytes: 900000 }), t4 = await torn(REAL, { first: false }), rt = await torn(copyOf('nobody-is-told', { [ROAD]: [["  if (torn && l[i].typed) tell(() => l[i].typed.torn('torn'));", '']] }));
ok(t1.box && is(t1.drawn, [',', 'removed,torn', '']) && t1.runs === true && t1.by === 'torn', 'its bubble says that it was not delivered, and its words stand in the box; the one before it, which was read, stays as it is and runs', t1);
ok(t4.box && t4.drawn[1] === 'removed,torn' && t4.runs === false, '…and where it was the only one, nothing is said to run', t4);
ok(is(t2.drawn, [',', 'removed,torn', ',']), 'of two long ones it is the older: a wrapper answers its lines in their order', t2);
ok(is(t3.drawn, [',', ',', '']) && !t3.box, 'a piece that is longer than any of them is somebody else\'s line: nothing is marked', t3);
ok(is(rt.drawn, [',', ',', '']) && !rt.box, 'RED (the wrapper\'s word goes unheard): the bubble stands there as if it had gone', rt);

const given = async (K, { read = false, line = false } = {}) => {   // a group hand-over's frame has no name, and goes into the same line of answers
  const v = born(K); word(v.b); v.prog.acks = null; v.writeSide({ pid: -1, streaming: true, caps: { receipts: true, inputQueue: true, queueVerbs: ['remove', 'steer'] } }); v.type('short', { msgId: 'a' }); v.b.say({ type: '_stdin_ack', msg_id: 'a' }); v.s._turnLive = true; if (line) v.s.pty.write('{"type":"set-goal","goal":"g"}\n');
  const h = v.type(LONG + 'g', { origin: 'group-handover', msgId: 'h' }); v.type(LONG, { msgId: 'b' }); if (read || line) v.b.say({ type: '_stdin_ack' }); nack(v.b); await sleep(20); const r = { h: h.ok, drawn: markOf(v, LONG), box: v.box().trim() === LONG }; v.done(); return r;
};
const UNCOUNTED = ["  const l = unread.get(session) || []; for (const line of String(text).split('\\n'))", "  return; const l = []; for (const line of String(text).split('\\n'))"];
const g8 = [await given(REAL), await given(REAL, { read: true })], rg8 = [await given(copyOf('not-of-the-line', { [TYPED]: [['torn: handing ? () => { } : function', 'torn: handing ? null : function']], [ROAD]: [UNCOUNTED] })), await given(copyOf('its-answer-says-nothing', { [ROAD]: [['nameless ? l.findIndex((e) => !e.named) : own', 'nameless ? -1 : own']] }), { read: true })];
ok(is(g8, [{ h: true, drawn: ',', box: false }, { h: true, drawn: 'removed,torn', box: true }]), 'group messages handed over in front of a long message: torn, they are not laid on that message; read, the torn one is that message', g8);
ok(rg8[0].drawn === 'removed,torn', 'RED (the hand-over is not kept in the line): a message that ran says that it was not delivered', rg8[0]);
ok(rg8[1].drawn === ',', 'RED (its nameless answer is passed over): the message that was torn stands there as if it had gone', rg8[1]);
const gc = await given(REAL, { line: true }), rgc = await given(copyOf('the-rest-is-not-counted', { [ROAD]: [UNCOUNTED] }), { line: true });
ok(is(gc, { h: true, drawn: ',', box: false }), 'a goal written in front of them, and answered behind: that answer bears no name either, and it is the goal\'s; the hand-over is still the one that was torn', gc);
ok(rgc.drawn === 'removed,torn', 'RED (only what has a sender is counted): the goal\'s answer takes the hand-over off the line, and a message that ran is told as not delivered', rgc);
/** written at the bound, and its connection is replaced before the wrapper says one word (r19242): it has read none of it yet */
const between = async (K) => {
  const v = born(K); v.prog.acks = null; v.type(LONG, { msgId: 'a' }); await until(() => v.words.length > 0, BOUND * 2); opens(v); v.E.reattachLocalPty(v.id, v.s, 'a heal'); const c = v.s.pty; await sleep(HEAL_MS); nack(c); await sleep(20);
  const r = { box: v.box().trim() === LONG, drawn: markOf(v, LONG) }; v.done(); return r;
};
const [bt, rbt] = await Promise.all([between(REAL), between(copyOf('it-went-with-the-old-one', { [ROAD]: [['if (up && unread.has(session) && !unsaid.has(session)) unread.set(', 'if (up && unread.has(session)) unread.set(']] }))]);
ok(is(bt, { box: true, drawn: 'removed,torn' }), 'sent at the bound, its connection replaced before the wrapper\'s first word, and then refused as torn: its bubble says so and its words are back', bt);
ok(is(rbt, { box: false, drawn: ',' }), 'RED (what went into the old connection is let go of): the bubble stands there as if it had gone', rbt);

const OLD = { claude: { type: 'system', subtype: 'informational', level: 'warning', content: 'the wrapper says it itself' }, codex: { type: 'event_msg', payload: { type: 'task_failed', error: 'the wrapper says it itself' } } }, NOTICE = { type: 'acp', kind: 'notice', level: 'error', text: 'the wrapper says it itself', noticeKind: 'lost-input' };
const lines = (backend, { back = true, mark = true, twice = false } = {}) => {
  const mm = N.createMessageManager(backend, 'x'), A = REAL.adapterRegistry.get(backend), rec = structuredClone(OLD[backend] || NOTICE); if (mark) (rec.payload || rec).webui_torn = true;
  if (back) mm.processLive(A.droppedRecord({ dropId: 'hub-1-1', by: 'torn', turnId: null, omitted: 0, items: [{ id: '', msgId: 'm', ts: 1, text: 'w', cut: false, attachments: [] }] }));
  mm.processLive(rec); if (twice) mm.processLive(rec); return mm.messages.filter((m) => JSON.stringify(m.content).includes('says it itself')).length;
};
const once = Object.fromEntries(CHATS.map((b) => [b, [lines(b), lines(b, { back: false }), lines(b, { mark: false }), lines(b, { twice: true })].join()]));
ok(Object.values(once).every((x) => x === '0,1,1,1'), 'one sentence, not two: the wrapper\'s own line is not drawn behind a message that was given back; it is where none was, from an older wrapper, and for a second torn line (each program)', once);

console.log('⑨ what waits is told to every page');
const told9 = (v) => v.frames.filter((f) => f.type === 'waiting-sends'), lists = (v) => told9(v).map((f) => f.sends.map((r) => r.text).join('+') || '-').join(' ');
const PIC = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } }, { type: 'text', text: 'with a picture' }] } });
const told = async (K) => {
  const v = born(K), a = door(v, 'one'), b = door(v, PIC); await sleep(5); const waits = v.typed.waitingOf(v.s), before = lists(v), goes = []; v.s._normalizer.onOp((op) => { if (op.op === 'create' && op.message.role === 'user') goes.push(told9(v).length); });
  word(v.b); await Promise.all([a, b]); await sleep(20); const r = { before, all: lists(v), left: v.typed.waitingOf(v.s).length, second: waits[1] && [waits[1].text, waits[1].attachments, !!waits[1].msgId, waits[1].at > 0], goes }; v.done(); return r;
};
const wt = await told(REAL), rwt = await told(copyOf('nobody-is-told-of-it', { [TYPED]: [['    line.q.push(T);\n    tellWaiting(sessionId, session, line);', '    line.q.push(T);']] }));
ok(wt.before === 'one one+with a picture' && wt.all === 'one one+with a picture with a picture -' && wt.left === 0 && is(wt.second, ['with a picture', 1, true, true]), 'the whole list at each change, in the order they were typed: the words, the pictures as their number; empty once they went', wt);
ok(is(wt.goes, [2, 3]), '…and each bubble is drawn BEFORE its row leaves the list: a page is never without it', wt);
ok(rwt.before === '', 'RED (nobody is told as it begins): the words stand nowhere', rwt);
const outs = async (how) => { const v = born(REAL), t = door(v, 'one'); await sleep(5); how(v); await t; await sleep(20); const r = lists(v); v.done(); return r; };
const o9 = [await outs((v) => v.typed.stopAsked(v.id)), await outs((v) => require(path.join(REPO, ROAD)).heldEnds(v.s))];
ok(is(o9, ['one -', 'one -']), 'a Stop, or an end before the word: it leaves the list, for its page gives the words back', o9);
const box9 = async (K, typed) => { const v = born(K), t = door(v, 'one'); v.box(typed); await sleep(5); const waits = v.box(); word(v.b); await t; await sleep(20); const r = [waits, v.box()]; v.done(); return r; };
const bx = [await box9(REAL, 'one'), await box9(REAL, 'one more')], rbx = await box9(copyOf('its-words-stay', { [TYPED]: [['if (T) unpin(sessionId, rowOf(T).words);', '']] }), 'one');
ok(is(bx, [['one', ''], ['one more', 'one more']]), 'the page that sent it keeps its words in the store of the boxes while they wait; as they go they leave it, on every page; what was typed since stays', bx);
ok(rbx[1] === 'one', 'RED (they stay there): a page that was reloaded meanwhile shows them in its box beside their own bubble', rbx);
const long = async () => { const v = born(REAL), t = door(v, BIG); await sleep(5); const [row] = v.typed.waitingOf(v.s); word(v.b); await t; v.done(); return [row.text.length, row.cut === true]; };
const lg = await long(); ok(is(lg, [20000, true]), 'of a very long one the first 20,000 characters are told, and that it goes on', lg);

console.log('⑩ what no page keeps any more');
/** a page's own message: `at` = its socket. Refused, its page gives the words back; where that socket is closed the hub does (src/ws-handler.js, in the step of the refusal) */
const OPEN = { readyState: 1 }, GONE = { readyState: 3 };
const paged = async (v, text, page = GONE, names = null, refused = null) => {
  const msgId = `${Date.now()}-p${++sends}`, wait = v.typed.landing(v.id, text, { msgId, page, names }); if (wait) await wait; const r = refused ? { ok: false, code: refused } : v.typed.send(v.id, text, { msgId }); if (!r.ok) v.typed.refusedHeld(v.s, msgId, r.code); return { ...r, msgId };
};
const notice = (v) => v.ops.filter((o) => o.subtype === 'queue-putback').map((o) => [o.n, o.by || 'stop', o.images, (o.names || []).join('+')].join()).join(' ');
const reloaded = async (K, { how = (v) => v.typed.stopAsked(v.id), box = 'typed since', names = ['shot.png'], page = GONE, back = null, conv = null } = {}) => {
  const v = born(K); if (conv) v.s.claudeSessionId = conv; const all = [paged(v, 'one', page), paged(v, 'two', page), paged(v, PIC, page, names)]; await sleep(5); v.box(box); if (back) v.typed.keptBy(v.s, [(await Promise.resolve(v.typed.waitingOf(v.s)))[0].msgId], back);
  const row = v.typed.waitingOf(v.s)[2]; how(v); const got = await Promise.all(all); await sleep(20);
  const r = { codes: [...new Set(got.map((x) => x.code))].join(), box: v.box(), says: notice(v), lists: lists(v).split(' ').pop(), row: row && row.names, given: (require(path.join(REPO, 'src/server/session-broadcast.js')).takenAnswerOf(v.s, got.map((x) => x.msgId)).given || []).length }; word(v.b); await sleep(HEAL_MS); r.heard = v.words.length; v.done(); return r;
};
const THREE = 'one\n\ntwo\n\nwith a picture', shutDown = (v) => v.K.IR.heldEnds(v.s);
const [ka, kb, kc, kd, ke, kf, rka] = await Promise.all([reloaded(REAL), reloaded(REAL, { box: 'two' }), reloaded(REAL, { page: OPEN }), reloaded(REAL, { back: OPEN }), reloaded(REAL, { how: shutDown, conv: 'c-1' }), reloaded(REAL, { how: shutDown }),
  reloaded(copyOf('the-hub-keeps-quiet', { [TYPED]: [['T.msgId === msgId && unkept(T)) {', 'false) {']] }))]);
ok(is(ka, { codes: 'stopped_first', box: `${THREE}\n\ntyped since`, says: '3,stop,1,shot.png', lists: '-', row: ['shot.png'], given: 3, heard: 0 }), 'three messages of a page that was reloaded, then a Stop: the hub gives them back, whole, in the order they were sent, in front of what was typed since; the picture that does not come back is said by its name; nobody hears them', ka);
ok(kb.box.trim() === THREE, '…one of them that the store of the boxes still held is not there twice', kb);
ok(kc.box === 'typed since' && kc.says === '' && kc.given === 0, '…and nothing of it where their page is there: that one gives them back itself', kc);
ok(kd.box === `two\n\nwith a picture\n\ntyped since` && kd.given === 2, '…nor of the one that a page named as it came back on another connection', kd);
ok(ke.codes === 'no_session' && ke.box === `${THREE}\n\ntyped since` && ke.says.startsWith('3,exit'), 'the conversation ends meanwhile: they stand in the box of its next run', ke);
ok(kf.codes === 'no_session' && kf.box === 'typed since' && kf.says === '', '…and where nobody can resume it, no box is promised: its bubbles say that they were not delivered', kf);
ok(rka.box === 'typed since' && rka.says === '', 'RED (the refusal is all there is): the words stand nowhere, and nothing is said', rka);
/** refused one by one for another reason than a Stop (a move, a rewind): each is called right behind the one before it */
const oneByOne = async (K, why = 'rewind_out') => { const v = born(K), all = ['one', 'two', 'three'].map((w) => paged(v, w, GONE, null, why)); await sleep(5); word(v.b); await Promise.all(all); await sleep(20); const r = [v.box().trim(), notice(v)]; v.done(); return r; };
const [ob, obl, rob] = await Promise.all([oneByOne(REAL), oneByOne(REAL, 'reconnecting'), oneByOne(copyOf('each-by-itself', { [TYPED]: [[' || (next && unkept(next) && next.ready && !next.moves)) return;', ') return;']] }))]);
ok(is(ob, ['one\n\ntwo\n\nthree', '3,refused,0,']) && is(obl, ['one\n\ntwo\n\nthree', '3,held,0,']), 'refused one by one for another reason, a rewind that is out: they stand in their order too, and no restart is named as the cause; a connection that did not come is', { ob, obl });
ok(rob[0] === 'three\n\ntwo\n\none', 'RED (each comes back by itself, in front of the last): the wrong way round', rob);
const shutWindow = async () => { const v = born(REAL), t = paged(v, 'one', OPEN), t2 = paged(v, 'two', OPEN); await sleep(5); v.typed.letGo(v.s, [v.typed.waitingOf(v.s)[0].msgId], OPEN); v.typed.stopAsked(v.id); await Promise.all([t, t2]); await sleep(20); const r = v.box().trim(); v.done(); return r; };
const sw = await shutWindow(); ok(sw === 'one', 'a page that is there, and whose window of this chat was closed, keeps nothing of it any more: the hub gives back what that window sent', sw);
const LONGEST = 'w '.repeat(require(path.join(REPO, 'src/queue-putback.js')).PUTBACK_ITEM_MAX_CHARS / 2 + 5000) + 'end', veryLong = async (box) => { const v = born(REAL), t = paged(v, LONGEST), t2 = paged(v, 'two'); v.box(box); await sleep(5); v.typed.stopAsked(v.id); const got = await Promise.all([t, t2]); await sleep(20); const r = { whole: v.box().includes(LONGEST), two: v.box().startsWith('two\n\n'), given: (require(path.join(REPO, 'src/server/session-broadcast.js')).takenAnswerOf(v.s, got.map((x) => x.msgId)).given || []).length, says: notice(v) }; v.done(); return r; };
const [vl, vs] = await Promise.all([veryLong(LONGEST), veryLong('typed since')]);
ok(vl.whole && vl.two && vl.says === '1,stop,0,', 'one that is longer than a record carries, and that the store of the boxes still has: it stays there, whole', vl);
ok([vl, vs].every((x) => x.given === 1) && vs.says.startsWith('2,stop'), '…and a page that comes back after all is not told of it, there or where the store lost it: it has the whole of it, and gives it back itself', { vl, vs });
const goalBehind = async (K) => { const v = born(K), t = paged(v, 'one'), g = v.typed.behind(v.id, { turn: true, pin: '/goal be done' }); v.box('/goal be done'); await sleep(5); v.typed.stopAsked(v.id); await Promise.all([t, g]); await sleep(20); const r = v.box().trim(); v.done(); return r; };
const [gb, rgb] = await Promise.all([goalBehind(REAL), goalBehind(copyOf('its-pin-stays', { [TYPED]: [['if (P.no && P.pin) unpin(sessionId, P.pin);', '']] }))]);
ok(gb === 'one', 'a /goal that its page had pinned there too, dropped by the same Stop: it is no part of the message that comes back', gb);
ok(rgb === 'one\n\n/goal be done', 'RED (its pin stays): one Enter sends it as the end of the message', rgb);
/** an end in the wait: each bubble is marked by its message's own refusal, so its row stands in the list until then */
const endOf = async (K, n) => { const v = born(K), at = [], all = Array.from({ length: n }, (x, i) => door(v, `m${i + 1}`).then(() => at.push(lists(v)))); await sleep(5); v.K.IR.heldEnds(v.s); await Promise.all(all); await sleep(20); const r = { at: at.map((x) => x.split(' ').pop()), end: lists(v).split(' ').slice(n - 1).join(' ') }; v.done(); return r; };
const [e2, e3, re3] = await Promise.all([endOf(REAL, 2), endOf(REAL, 3), endOf(copyOf('the-list-is-short-at-once', { [TYPED]: [['!T.stopped && T.msgId != null)', '!T.stopped && !T.over && T.msgId != null)']] }), 3)]);
ok(is(e2, { at: ['m1+m2', 'm2'], end: 'm1+m2 m2 -' }) && is(e3, { at: ['m1+m2+m3', 'm2+m3', 'm3'], end: 'm1+m2+m3 m2+m3 m3 -' }), 'two and three messages, and an end before the word: each leaves the list behind its own refusal', { e2, e3 });
ok(re3.at[1] === '-', 'RED (all leave it with the first): the second and the third are taken off each page, and their refusals find nothing to mark', re3);
const gone9 = async () => { const v = born(REAL), t = door(v, 'one'), t2 = door(v, 'two'); await sleep(5); word(v.b); await Promise.all([t, t2]); await sleep(20); const r = told9(v).map((f) => (f.went || []).length).join(); v.done(); return r; };
const gn = await gone9(); ok(gn === '0,0,1,2', 'the list says which of them went last: a page that misses one in both keeps it, for it has not gone', gn);

giveConsoleBack();
report();
