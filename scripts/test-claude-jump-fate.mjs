#!/usr/bin/env node
// test-claude-jump-fate — A MESSAGE THAT JUMPS THE QUEUE REACHES A CLAUDE ON ANOTHER MACHINE (row B-60a0, 主开发 r18712 / r18753, lane bl-paired-term): WHAT BECOMES OF THE MESSAGE once the turn there is stopped. Given
// twice it runs twice, so it goes again only where that machine counts that it did not come; where nobody can say, that is said, and nothing waits for it any longer. The stop itself: scripts/test-claude-jump-there.mjs.
// The scenes' machinery (the real wrapper over a stand-in link): scripts/lib/claude-jump-link.mjs.
//  ① it did not arrive: once more, before what was typed behind it · RED: not at all
//  ② nobody can say whether it arrived: never given again, said to its sender and its receiver, and what waited goes on · RED: nothing said · ③ …nor where a count comes after that word · RED: given again
//  ④ a turn of that program's own begins and ends, and the message is not named: not taken for read · RED: it is · its queue names it as begun: it has it · its queue has it, and a turn of its own takes it in without a word: said, and the next
//    jump goes · RED (any word names it): neither, for good · another turn begins at once: waited for, and its own turn behind that one names it · RED: said to be not known while it waits · …or that one is over without a word too: said · the
//    program ends within such a turn: said · RED: «did not run»
//  ⑤ that program lets it go unrun (cancelled, discarded, refused): back, each with its own line, and what waited behind it goes on · RED (the last two not read): waited for, for good · RED (its turn still waited for): what waits never goes
//  ⑥ a second jump while the first is asked: no second stop, and it goes once it is known what became of the first · RED: it takes the first one's place, and nobody hears of that one
//  ⑦ a goal's clearing goes before it, and the link dies for longer than its bound: the message runs · RED (its clock runs on): given up
// Run: node scripts/test-claude-jump-fate.mjs
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { stage, J, HOLD, sleep, until, said, state, init, RESULT, STOPPED, SPOKE, ITSELF, FRAME, running, asked, answer, uuidOf, gone, itsTurn, counts, goes, all, is, but, show, judge, OTHER } from './lib/claude-jump-link.mjs';

const { ok, report } = checker(), { CW, red, scene } = stage('jump-fate');
const RED = {
  typed: red('typed', ['!(jumpAwait && jumpAwait.line === line) && (isJumps(o) || moved || typed())', '(moved || typed())']),
  silent: red('silent', ['jumpAwait.passed = false; else jumpUnsure(); }', 'jumpAwait.passed = false; }']),
  twice: red('twice', ['(isJumps(o) || moved || typed())', '(moved || typed())']),
  guess: red('guess', ['{ q.passed = true; armDoubts(); }', '{ jumpAwait = null; publishQueue(); }']),
  named: red('named', ['if (!jumpAwait.unsure && jumpAwait.idles < 2 && turnBusy) jumpAwait.passed = false;', 'if (cliNamed.has(jumpAwait.jump.uuid)) jumpAwait.unsure = jumpAwait.passed = false;']),
  first: red('first', ['if (!jumpAwait.unsure && jumpAwait.idles < 2 && turnBusy) jumpAwait.passed = false; else jumpUnsure();', 'jumpUnsure();']),
  within: red('within', ['jumpAwait && (mayRun || jumpAwait.began)) jumpUnsure();', 'jumpAwait && mayRun) jumpUnsure();']),
  unread: red('unread', ['  if (UNRUN.has(of)) {', "  if (of === 'cancelled') {"]),
  opener: red('opener', ['    for (const x of openers) if (x.line === q.line) x.gone = true;   // the turn that it was to open is waited for no longer\n', '']),
  place: red('place', ['  if (JUMP_THERE && jumpAwait && promptQueue.length && promptQueue[0].jump) return;', '  ']),
  goal: red('goal', ['awaitStopWord(false); goalBounds(false);', 'awaitStopWord(false);']),
};

const lostThen = async (S) => { const f = await goes(S, true); S.raw(said('b1')); f.held = await until(() => S.recs.some((r) => r.type === 'queue_changed' && J(r).includes('"b1"'))); return Object.assign(f, await counts(S)); };
const messageLost = async (S) => { const f = await lostThen(S); await S.has('in', 'MESSAGE', S.soon(HOLD * 2)); if (S.of('in', 'MESSAGE').length) Object.assign(f, await itsTurn(S)); f.next = await S.has('in', 'b1'); return f; };
const messageUnknown = async (S) => { const f = await goes(S, true); S.raw(said('b1')); f.again = await S.drops(1); await until(() => S.told().includes('unsure'), S.soon(HOLD * 2)); f.next = await S.has('in', 'b1'); return f; };
const toldThen = async (S) => { const f = await goes(S, true); f.own = await S.says(...ITSELF); f.told = await until(() => S.told().includes('unsure')); Object.assign(f, await counts(S)); await S.has('in', 'MESSAGE', HOLD); return f; };
const ownTurn = async (S) => { const f = await goes(S); f.own = await S.says(...ITSELF); await until(() => S.told().includes('unsure'), S.soon(HOLD)); return f; };
const begun = async (S) => { const f = await goes(S); f.own = await S.says(state('running'), init(), { type: 'command_lifecycle', command_uuid: uuidOf(S), state: 'started' }, SPOKE, RESULT, state('idle')); f.gone = await gone(S); await sleep(HOLD); return f; };
const life = (S, word) => ({ type: 'command_lifecycle', command_uuid: uuidOf(S), state: word }), TOOK = { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'done' }] } };
const SECOND = { ...FRAME, text: OTHER, jumpId: 'rec-2' };
/** its queue has it, and the turn that runs there takes it in without a word (2.1.332 says «queued» of one written into a running turn). Then a second jump */
const takenIn = async (S) => { const f = await goes(S); f.own = await S.says(state('running'), init(), life(S, 'queued'), TOOK, SPOKE, RESULT, state('idle')); await until(() => S.told().includes('unsure'), S.soon(HOLD)); S.raw(SECOND); await S.has('in', 'other', S.soon(HOLD * 2)); return f; };
/** …another turn begins right behind that one, before any word of it: `named`: its own is the one after */
const behindAnother = (named) => async (S) => {
  const f = await goes(S); f.own = await S.says(state('running'), init(), life(S, 'queued'), SPOKE, RESULT, state('idle'), state('running'), init(), SPOKE); await sleep(HOLD); S.note = { meanwhile: S.told().join(), listed: S.listed() };
  f.second = await S.says(RESULT, state('idle'), ...(named ? [state('running'), init(uuidOf(S)), SPOKE, RESULT, state('idle')] : [])); await until(() => S.told().includes('unsure'), named ? HOLD : S.soon(HOLD)); return f;
};
const endsWithin = async (S) => { const f = await goes(S); f.own = await S.says(state('running'), init(), life(S, 'queued'), SPOKE); S.writes({ type: '_remote_exit', code: 0 }); f.told = await until(() => /remote session exited on host/.test(S.journal())); S.mark('drop.1'); f.over = await S.ended(); return f; };
const letGo = (word) => async (S) => { const f = await goes(S); S.raw(said('b1')); f.held = await until(() => S.recs.some((r) => r.type === 'queue_changed' && J(r).includes('"b1"'))); f.word = await S.says(life(S, 'queued'), life(S, word)); await until(() => S.told().length > 1, S.soon(HOLD)); await S.has('in', 'b1', S.soon(HOLD * 2)); return f; };
const secondOne = async (S) => { const f = await asked(S); S.raw(SECOND); f.waits = await until(() => S.listed() === 2); f.stopped = await S.says(answer(S), STOPPED, state('idle')); f.goes = await S.has('in', 'MESSAGE'); f.own = await S.says(...ITSELF); f.other = await S.has('in', 'other'); return f; };
/** the goal's clearing has gone before the message, and the link dies for longer than its bound before that is over */
const goalOwed = async (S) => {
  const f = await running(S); f.goal = await S.says({ type: 'attachment', attachment: { type: 'goal_status', condition: 'ship it', met: false } }); S.raw(FRAME); f.asked = await S.has('in', 'stop'); f.stopped = await S.says(answer(S), STOPPED, state('idle')); f.clears = await S.has('in', 'clear');
  S.mark('down'); S.mark('drop.1'); f.gone = await until(() => /reconnect #1/.test(S.journal())); await sleep(1800); S.writes(state('running'), init(), RESULT, state('idle')); S.clear('down'); f.again = await until(() => S.text('up.2') !== ''); await S.has('in', 'MESSAGE', S.soon(HOLD * 2)); return f;
};

const R = await all({
  goalOwed: () => scene(CW, goalOwed, { bound: 1000 }), goal: () => scene(RED.goal, goalOwed, { bound: 1000 }), messageLost: () => scene(CW, messageLost), typed: () => scene(RED.typed, messageLost),
  unknown: () => scene(CW, messageUnknown), silent: () => scene(RED.silent, messageUnknown), toldThen: () => scene(CW, toldThen), twice: () => scene(RED.twice, toldThen),
  ownTurn: () => scene(CW, ownTurn), heardLate: () => scene(CW, ownTurn, { late: true }), tooEarly: () => scene(CW, ownTurn, { late: true, early: true }), guess: () => scene(RED.guess, ownTurn), begun: () => scene(CW, begun), takenIn: () => scene(CW, takenIn),
  anyWord: () => scene(RED.named, takenIn), another: () => scene(CW, behindAnother(true)), first: () => scene(RED.first, behindAnother(true)), twoOver: () => scene(CW, behindAnother(false)),
  endsWithin: () => scene(CW, endsWithin), within: () => scene(RED.within, endsWithin), cancelled: () => scene(CW, letGo('cancelled')), discarded: () => scene(CW, letGo('discarded')),
  refused: () => scene(CW, letGo('refused')), unread: () => scene(RED.unread, letGo('discarded')), unreadToo: () => scene(RED.unread, letGo('refused')), opener: () => scene(RED.opener, letGo('cancelled')),
  secondOne: () => scene(CW, secondOne), place: () => scene(RED.place, secondOne),
});
judge(R, ok);

ok(is(R.messageLost, 'm0 stop MESSAGE b1', 'runs', '') && !/MESSAGE/.test(R.typed.given), '① the message did not arrive: given once more, before what was typed behind it · RED (the person has gone on): not at all, and a turn was stopped for it', { green: show(R.messageLost), red: show(R.typed) });
ok(is(R.unknown, 'm0 stop b1', 'runs,unsure', 'maybe'), '② nobody can say whether the message arrived: never given again, said to its sender and on the page, and what waited behind it goes on', show(R.unknown));
ok(R.silent.told === 'runs' && R.silent.back === '', '② RED (not said): it is nowhere, and nobody hears of it', show(R.silent));
ok(is(R.toldThen, 'm0 stop', 'runs,unsure', 'maybe') && R.twice.given === 'm0 stop MESSAGE', '③ a count that comes behind that word: it is not given again · RED: it runs after its sender was told', { green: show(R.toldThen), red: show(R.twice) });
ok(is(R.ownTurn, 'm0 stop MESSAGE', 'runs,unsure', 'maybe') && R.guess.told === 'runs' && R.guess.back === '', '④ a turn of that program\'s own begins and ends and the message is not named: said to be not known · RED (taken for read)', { green: show(R.ownTurn), red: show(R.guess) });
ok(is(R.heardLate, 'm0 stop MESSAGE', 'runs,unsure', 'maybe') && R.tooEarly.told === 'runs,unsure' && R.tooEarly.listed === 1, '④ …the scene itself, where this reader is slow: the list without the message comes right behind that word, and is read before anything is judged · RED (looked at as soon as the program was given all): the list of before', { green: show(R.heardLate), red: show(R.tooEarly) });
ok(is(R.begun, 'm0 stop MESSAGE', 'runs', ''), '④ …and where its queue names it as begun, that program has it', show(R.begun));
ok(is(but(R.takenIn), 'm0 stop MESSAGE other', 'runs,unsure', 'maybe') && R.anyWord.told === 'runs' && R.anyWord.back === '' && R.anyWord.given === 'm0 stop MESSAGE' && R.anyWord.listed === 2, '④ its queue has it, and a turn of that program takes it in without a word: said to be not known, and the next jump goes · RED (any word of its queue names it): neither, for good', { green: show(R.takenIn), red: show(R.anyWord) });
ok(is(R.another, 'm0 stop MESSAGE', 'runs', '') && R.another.note.meanwhile === 'runs' && R.another.note.listed === 1 && R.first.note.meanwhile === 'runs,unsure', '④ another turn begins at once: the message still waits there, and its own turn behind that one names it · RED (the first end decides): said to be not known while it waits', { green: show(R.another), red: show(R.first) });
ok(is(R.twoOver, 'm0 stop MESSAGE', 'runs,unsure', 'maybe') && R.twoOver.note.meanwhile === 'runs', '④ …and where that one is over without a word too, it is said', show(R.twoOver));
ok(is(R.endsWithin, 'm0 stop MESSAGE', 'runs,unsure', 'maybe') && R.within.told === 'runs,ended' && R.within.back === 'back', '④ the program ends within a turn that may have taken it in: said to be not known · RED: «did not run», and its words go out once more', { green: show(R.endsWithin), red: show(R.within) });
ok(['cancelled:stop', 'discarded:removed', 'refused:refused'].every((x) => { const [k, lost] = x.split(':'); return is(R[k], 'm0 stop MESSAGE b1', 'runs,' + lost, 'back'); }), '⑤ that program lets it go unrun: cancelled, discarded, refused, each with its own line, the words back once, and what waited behind it goes on', ['cancelled', 'discarded', 'refused'].map((k) => show(R[k])));
ok([R.unread, R.unreadToo].every((r) => r.told === 'runs' && r.back === '' && r.given === 'm0 stop MESSAGE') && R.opener.told === 'runs,stop' && R.opener.given === 'm0 stop MESSAGE', '⑤ RED (discarded and refused not read): waited for, and nothing goes · RED (its turn still waited for): it is back, and what waits behind it never goes', { red: [R.unread, R.unreadToo, R.opener].map(show) });
ok(is(but(R.secondOne), 'm0 stop MESSAGE other', 'runs,unsure', 'maybe') && R.place.told === 'runs' && R.place.back === '' && R.place.given === 'm0 stop MESSAGE other', '⑥ a second jump while the first is asked: no second stop, and it goes once it is known what became of the first · RED: it takes the first one\'s place, and nobody hears of that one', { green: show(R.secondOne), red: show(R.place) });
ok(is(but(R.goalOwed), 'm0 stop clear MESSAGE', 'runs', '') && R.goal.told === 'runs,goal' && !/MESSAGE/.test(R.goal.given), '⑦ a goal\'s clearing goes before it, and the link dies for longer than its bound: the turn was stopped, and the message runs · RED (its clock runs on while no link stands): given up', { green: show(R.goalOwed), red: show(R.goal) });
report('test-claude-jump-fate');
