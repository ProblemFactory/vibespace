#!/usr/bin/env node
// THE ORDER OF WHAT WAITS, AND WHAT IS ASKED TWICE (row B-b79a; data/bin/codex-chat-wrapper.js, «THE ONE LINE IS A CHAIN» and «may it act NOW?»). The REAL wrapper over a stand-in
// program that keeps a queue of its own (scripts/lib/codex-waits-world.mjs); every scene is judged by what RAN. Which messages wait at all: test-codex-waits-its-mode; that none is lost, also not one on its way into a turn: test-codex-waits-left; what the conversation stands at: test-codex-waits-stands
//   ① the line: the last one or the one in the middle taken out, what stands before it still goes first; no more than a bounded number wait
//   ② one instant: a message and what is picked right behind it, or two messages and a pick between them, in one piece of input
//   ③ the goal that is paused for what waits: paused again in the same turn, and left so by a Stop that meets it being given back
//   ④ notices that wait go into the first turn that may do no more than they, so many of them are one turn; one that nobody answers there never begins by itself; one that comes as a turn is asked for and not said to have begun is judged by THAT turn's mode
//   ⑤ the default: of the model there is none to tell apart, of the effort there is; a wider mode set by another client of the same conversation
//   ⑥ a program that does not say what is in its queue, or begins no row of it: said once; a message that jumps, and waits after all: under what stood as it came; a take-back of the conversation is refused while one waits
// A red copy for each part.
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const { redOf, REAL, from, runs, listed, msg, m1, m2, m3, mode, effort, goal, op, peer, notice, RO, WIDE, show, is, over } = await waitsWorld('codex-waits-line');
const m4 = msg('m4', 'four'), m5 = msg('m5', 'five'), model = (m) => ({ type: 'set-model', model: m }), out = (s, i) => s.piece(op('remove', s.list()[i].id));
const codes = (s) => s.events('wrapper_says').map((r) => r.code), goals = (s) => s.asked('thread/goal/set').map((p) => p.status), answers = (s) => s.events('peer_message_result').map((r) => (r.ok ? r.mode : `back: ${r.text}`));

const last = from('read-only', async (s) => { await runs(s); await s.piece(model('m-b'), m2, model('m-a'), m3); await listed(s, 2); await out(s, 1); await listed(s, 1); await s.piece(m4); await listed(s, 2); const rows = s.rows(); await s.on(); await s.on(); return { rows }; });
const middle = from('read-only', async (s) => { await runs(s); await s.piece(model('m-b'), m2, model('m-c'), m3, model('m-a'), m4); await listed(s, 3); await out(s, 1); await listed(s, 2); await s.on(); await s.on(); });
const full = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2, m3, m4); await listed(s, 3); await s.piece(m5, peer, goal); await s.until(() => s.events('wrapper_says').length > 0); return { rows: s.rows().length, back: s.events('queue_dropped').map((q) => `${q.by}: ${q.items.map((i) => i.text)}`), theirs: answers(s), said: s.events('wrapper_says').map((r) => `${r.code}: ${r.why}`) }; });
/** …and a notice, which goes into the turn that runs and asks for no place: that turn refuses it */
/** (its sender is told «queued» right before the list with it goes out, so the list is read behind one thing more that the wrapper was given and said it read; `atWord`: the list as it stood at that word) */
const fullNotice = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2, m3, m4); await listed(s, 3); await s.piece(notice); await s.until(() => answers(s).length > 0); await s.readOn(); const all = s.all(), at = all.findIndex((r) => r.type === 'peer_message_result'); return { rows: s.rows().length, atWord: all.slice(0, at).findLast((r) => r.type === 'queue_changed').items.length, said: answers(s), steers: s.asked('turn/steer').length }; }, { NO_STEER: '1' }), THREE = ['const HELD_MAX = 200,', 'const HELD_MAX = 3,'];
const instant = from('yolo', async (s) => { await s.piece(m1, mode('read-only'), m2); await s.begins(1); await s.orNever(() => s.rows().length === 1 || s.ran().length > 1, 3000); if (s.ran().length === 1) await s.on(); });
const picked = from('read-only', async (s) => { await runs(s); await s.piece(m2, effort('high')); await s.on(); });
const again = from('read-only', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(mode('yolo'), m2); await listed(s, 1); await s.until(() => goals(s).length === 2); await out(s, 0); await s.until(() => goals(s).length === 3); await s.piece(m3); await listed(s, 1); await s.orNever(() => goals(s).length > 3, 1500); await s.on(); await s.orNever(() => goals(s).length > 4, 3000); return { goals: goals(s) }; }, {}, true);
const stopped = from('read-only', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(mode('yolo'), m2); await listed(s, 1); await s.until(() => goals(s).length === 2); const read = s.asked('thread/goal/get').length; await s.on(); await s.until(() => s.asked('thread/goal/get').length > read); await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0); await s.orNever(() => s.ran().length > 2, 1500); return { goals: goals(s), said: codes(s) }; }, { SLOW: '700' });
/** the program pauses no goal: its next turn begins at each end, and what waits goes on waiting; then it pauses it, and does not set it active again */
const unpaused = from('read-only', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(mode('yolo'), m2); await listed(s, 1); for (let i = 1; i < 5; i++) { await s.until(() => goals(s).filter((g) => g === 'paused').length === i); if (i < 4) await s.on(); } await s.orNever(() => codes(s).length > 1, 800); return { said: codes(s), rows: s.rows() }; }, { NO_PAUSE: '1' }, true);
const unresumed = from('read-only', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(mode('yolo'), m2); await listed(s, 1); await s.until(() => goals(s).length === 2); await s.on(); await s.until(() => goals(s).length === 3); await s.orNever(() => codes(s).length > 1, 800); return { said: codes(s), goals: goals(s) }; }, { NO_ACTIVE: '1' });
const waited = from('default', async (s) => { await runs(s); await s.piece(mode('read-only'), m2, notice); await listed(s, 2); await s.on(); await s.orNever(() => s.ran().length > 2, 2500); if (s.ran().length === 2) await s.on(); await s.readOn(); return { said: answers(s), left: s.rows() }; });
/** three notices behind a narrower pick; `env`: the program lets none of them into a turn */
const many = (env = {}) => from('default', async (s) => { await runs(s); await s.piece(mode('read-only'), ...['a', 'b', 'c'].map((x) => ({ ...notice, text: x }))); await listed(s, 3); await s.on(); await s.orNever(() => !s.rows().length, 2500); for (let i = 0; i < 2 && s.rows().length; i++) await s.on(); await s.until(() => !s.rows().length); return { starts: s.asked('turn/start').length, said: answers(s) }; }, env, true), notInto = ['peerKind === \'notification\' ? () => !refused && ', 'peerKind === \'notification\' ? () => !msg.apart && !refused && '];
const asked = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2); await listed(s, 1); s.unsaid(true); await s.turnEnds(); await s.until(() => s.ran().length === 2); await s.readOn(); await s.piece(mode('read-only'), notice); await s.until(() => answers(s).length > 0); const said = answers(s); s.unsaid(false); await s.begins(2); if (s.ran().length === 2) await s.on(); return { said }; });
const plain = from('read-only', async (s) => { await runs(s, model('m-b')); await s.piece(model(''), m2); await listed(s, 1); const rows = s.rows(); await s.on(); return { rows }; });
const back = from('read-only', async (s) => { await runs(s, effort('high')); await s.piece(m2); await listed(s, 1); await s.piece(effort(''), m3); await listed(s, 2); const rows = s.rows(); await s.on(); await s.on(); return { rows }; });
/** three efforts picked in one instant, the last of them the default, and the program takes none: how often it is told of the default */
const unnamed = from('read-only', async (s) => { await runs(s); await s.piece(effort('high'), effort('medium'), effort('')); await s.readOn(); await s.turnEnds(); await s.piece(m2); await s.begins(2); await s.readOn(); return { told: s.asked('thread/settings/update').filter((p) => p.effort === null).length }; }, { MODE: 'refused', PLAIN: '1' });
/** the program answers no question for its queue, for eight of them; then it does (the time between two of them a tenth of a second here) */
const QUICK = ["says('waits-unanswered'); await until(() => false, 1000); continue; }", "says('waits-unanswered'); await until(() => false, 100); continue; }"];
const unread = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2); await listed(s, 1); s.unread(true); const n = s.asked('thread/queue/list').length; await s.turnEnds(); await s.until(() => s.asked('thread/queue/list').length >= n + 8); await s.readOn(); const said = s.events('wrapper_says').map((r) => r.code), early = s.ran().length; s.unread(false); await s.begins(2); return { said, early }; });
/** it begins no row by itself, and refuses to by hand, five times; then it does */
const SOON = ['const BEGIN_DUE_MS = 5000,', 'const BEGIN_DUE_MS = 200,'], shut = from('read-only', async (s) => { await runs(s); await s.piece(m2); await listed(s, 1); await s.piece(mode('yolo'), m3); await listed(s, 2); s.shut(true); await s.turnEnds(); await s.until(() => s.asked('thread/queue/start').length > 4); await s.readOn(); const said = codes(s), early = s.ran().length; s.shut(false); await s.begins(2); await s.on(); return { said, early }; }, { NO_DRAIN: '1' }, true);
/** a take-back is asked for in the second between two questions, as one message waits with us and nothing else does */
const takesBack = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2); await listed(s, 1); s.unread(true); const lists = () => s.asked('thread/queue/list').length, n = lists(); await s.turnEnds(); await s.until(() => lists() > n + 1); const again = lists(); await s.until(() => lists() > again); s.unread(false); await s.piece({ type: 'rewind-thread', requestId: 'r1', beforeTurnId: 'turn-1' }); await s.until(() => s.events('rewind_answer').length > 0 || s.asked('thread/revert').length > 0); return { said: s.events('rewind_answer').map((r) => r.refused), asked: s.asked('thread/revert').length }; }, {}, true);
/** another conversation's message that jumps, and is known to wait after all */
const jumps = { ...peer, jump: 'now', jumpId: 'j1' }, jumped = async (s) => { await s.until(() => s.events('peer_message_result').length > 0); await s.readOn(); const first = s.events('peer_message_result').map((r) => r.jump && r.jump.first); if (s.asked('turn/interrupt').length) await s.orNever(() => s.ran().length > 1); else await s.on(); return { first, stopped: s.asked('turn/interrupt').length }; };
const jumpOver = from('read-only', async (s) => { await runs(s); await s.wider(); await s.piece(jumps); return jumped(s); });
/** …which sets it while a narrower pick of ours is out, behind that, and the program says yes to ours: the yes takes nothing back */
const jumpAgain = from('default', async (s) => { await runs(s); s.later(true); await s.piece(mode('read-only')); await s.until(() => s.asked('thread/settings/update').length > 0); await s.wider(); s.later(false); await s.piece(mode('default'), jumps); return jumped(s); });
const jumpAs = from('yolo', async (s) => { await runs(s); await s.piece(mode('read-only'), jumps, model('m-b')); return jumped(s); });
/** …and one that finds no turn running while a row stands in the PROGRAM's queue, typed under what our last start named, and another client has set a wider mode since. (It waits as long as that row's turn may still come: five seconds, here one and a half.) */
const DUE = ['const BEGIN_DUE_MS = 5000,', 'const BEGIN_DUE_MS = 1500,'], idle = from('read-only', async (s) => { await runs(s); await s.piece(m2); await listed(s, 1); await s.wider(); await s.turnEnds(); await s.readOn(); const rows = s.rows(); await s.piece(mode('yolo'), jumps); await s.begins(2); return { rows }; }, { NO_DRAIN: '1' }, true);
/** …and what that client set is the thread's, for a narrower pick of ours was out and is refused */
const idleSince = from('default', async (s) => { await runs(s); await s.piece(m2); await listed(s, 1); s.later(true); await s.piece(mode('read-only')); await s.until(() => s.asked('thread/settings/update').length > 0); await s.wider(); s.later(false); await s.readOn(); await s.turnEnds(); await s.readOn(); const rows = s.rows(); await s.piece(mode('yolo'), jumps); await s.begins(2); return { rows }; }, { NO_DRAIN: '1', MODE: 'refused' }, true);
const outside = from('read-only', async (s) => { await runs(s); await s.wider(); await s.piece(m2); await listed(s, 1); const rows = s.rows(); await s.on(); return { rows }; });

/** a step is awaited between the last look and the act */
const AWAITED = ['      if (!mayAct(msg, as)) { if (!(await itsTurn(msg, row, as))) return; continue; }\n      if (!msg.apart || as.alone) break;', '      if (!(await (async () => mayAct(msg, as))())) { if (!(await itsTurn(msg, row, as))) return; continue; }\n      if (!msg.apart || as.alone) break;'];
const awaited = redOf('awaited', AWAITED), NO_CHAIN = ['  if (g.before) return;\n  if (linkLast === g) linkLast = null;', '  if (linkLast === g) linkLast = null;'];
const [la, laR, mi, fu, no, noR, pi, piR, ag, agR, st, stR, wa, waR, as, asR, pl, plR, ba, baR, ou, ouR, un, unR, jo, joR, jg, jgR, ja, jaR, idl, idlR, ids, idsR, fn, fnR, nd, ndR, up, upR, ur, urR, ma, maR, maN, sh, shR, tb, tbR] = await Promise.all([
  last(REAL), last(redOf('no-chain', NO_CHAIN)), middle(REAL), full(redOf('three-wait', THREE)),
  instant(REAL), instant(awaited), picked(REAL), picked(awaited),
  again(REAL), again(redOf('tried-once', ['goalPaused = null; goalTried = -1;', 'goalPaused = null;'])), stopped(REAL), stopped(redOf('not-kept', ['      if (entry.kept) return false;   // a Stop came meanwhile (goalKept)\n', ''])),
  waited(REAL), waited(redOf('listed-not-into', notInto)), asked(REAL), asked(redOf('mode-before', ['  if (!turnsBegun.has(startedId)) turnPolicy = as.permission;', '  '])),
  plain(REAL), plain(redOf('named-alone', ["modelOf = (as) => as.model || as.threadModel || '';", "modelOf = (as) => as.model || '';"])), back(REAL), back(redOf('no-default', ['const byDefault = !effort && !!effortNamed;', 'const byDefault = false;'])),
  outside(REAL), outside(redOf('not-heard', ['      if (wide) { tells++; modeTaken = null; }', '      if (wide) modeTaken = null;'])),
  unread(redOf('quick', QUICK)), unread(redOf('quick-each', QUICK, ['if (++unreadLists === 3)', 'if (++unreadLists >= 3)'])), jumpOver(REAL), jumpOver(redOf('jump-not-heard', ['[startPolicy, theirWide])]', '[startPolicy])]'])), jumpAgain(REAL), jumpAgain(redOf('jump-by-the-last', ['[startPolicy, theirWide])]', '[startPolicy, theirPolicy])]'])), jumpAs(REAL), jumpAs(redOf('jump-as-now', ['as = cameUnder || standing(under);', 'as = standing(under);'])),
  idle(redOf('idle-due', DUE)), idle(redOf('idle-as-theirs', DUE, ['told = startPolicy && startPolicy !== NOT_READ && noWider(startPolicy, has) ? startPolicy : has, narrower', 'told = widestTold(), narrower'])), idleSince(redOf('idle-since', DUE)), idleSince(redOf('idle-as-it-stands', DUE, ['told = startPolicy && startPolicy !== NOT_READ && noWider(startPolicy, has) ? startPolicy : has, narrower', 'told = has, narrower'])),
  fullNotice(redOf('three-wait-notice', THREE)), fullNotice(redOf('no-place-asked', THREE, ['if (!room) { asksRoom(); room = true; } ', ''])),
  unnamed(REAL), unnamed(redOf('the-one-before', ["return (how) => { effortNamed = namesTold.over(effortNamed, told, how === 'taken' ? how : 'refused'); };", "const had = now; return (how) => { if (how !== 'taken' && effortNamed === v) effortNamed = had; };"])),
  unpaused(REAL), unpaused(redOf('unpaused-each', ['++goalRefused === 3)', '++goalRefused >= 3)'])), unresumed(REAL), unresumed(redOf('unresumed-unsaid', ["if (!active && entry.goalStuck) goalSaid('goal-not-resumed');", "if (false) goalSaid('goal-not-resumed');"])),
  many()(REAL), many()(redOf('each-its-own', notInto)), many({ NO_STEER: '1' })(REAL),
  shut(redOf('soon', SOON)), shut(redOf('soon-each', SOON, ['++refused === 3)', '++refused >= 3)'])),
  takesBack(REAL), takesBack(redOf('not-counted', ['listed.rows.length + apartRows().length', 'listed.rows.length'])),
]);
over(ok);

console.log('① the line');
ok(is(la.rows, ['two (waits with us)', 'four (waits with us)']) && is(la.ran, [`one: ${RO}`, 'two: readOnly m-b low', `four: ${RO}`]), 'the last one taken out: what is typed then stands behind the one that still waits', show(la));
ok(is(laR.ran, [`one: ${RO}`, `four: ${RO}`, 'two: readOnly m-b low']), 'RED (the line empty as its last one leaves): it goes before it', show(laR));
ok(is(mi.ran, [`one: ${RO}`, 'two: readOnly m-b low', `four: ${RO}`]), 'the one in the middle taken out: the one behind it still waits for the first', show(mi));
ok(fu.rows === 3 && is(fu.back, ['full: five']) && is(fu.theirs, ['back: theirs']) && is(fu.said, ['goal-unchanged: full']), 'no more than a bounded number wait (three here): the next one goes back into the box, another conversation\'s to its sender, and of a goal it is said', show(fu));
ok(is([fn.rows, fn.said, fn.steers], [3, ['back: a job ended'], 1]) && is(fnR.said, ['queued']) && fnR.rows === 4 && fnR.atWord === 3, 'a notice asks for no place, for it goes into the turn that runs: refused there it asks, and as the line is full it goes back to its sender; RED (not asked then): it is one more than the bound (the list with it goes out behind the word to its sender: read at that word there are three)', show([fn, fnR]));

console.log('② one instant');
ok(is(no.ran, [`one: ${WIDE}`, `two: ${RO}`]), 'two messages and a narrower mode between them, in one piece while nothing runs: each has a turn of its own, in the mode it was typed in', show(no));
ok((noR.ran || []).includes('INTO turn-1: two'), 'RED (a step awaited between the last look and the act): both find nothing before them, and the second goes into the wider turn', show(noR));
ok(is(pi.ran, [`one: ${RO}`, `two: ${RO}`]), 'an effort picked right behind a message is not for it', show(pi));
ok(is(piR.ran, [`one: ${RO}`, 'two: readOnly m-a high']), 'RED (the same step): the program is told of it first', show(piR));

console.log('③ the goal that is paused for what waits');
ok(is(ag.ran, [`the goal: ${RO}`, `three: ${WIDE}`]) && is(ag.goals, ['active', 'paused', 'active', 'paused', 'active']), 'taken out, the goal goes on; one more typed in the same turn pauses it again, runs first, and then the goal goes on', show(ag));
ok(is(agR.ran, [`the goal: ${RO}`, `the goal: ${RO}`]), 'RED (once a turn): the goal\'s next turn runs before it', show(agR));
ok(is(st.goals, ['active', 'paused']) && is(st.said, ['goal-waits', 'goal-left-paused']) && st.ran.length === 2, 'it is said that the goal waits; a Stop while the goal is being given back leaves it paused, and says so', show(st));
ok(is(stR.goals, ['active', 'paused', 'active']) && stR.ran.length === 3, 'RED (not asked again): it runs on behind the Stop', show(stR));
ok(is(up.said, ['goal-not-paused']) && is(up.rows, ['two (waits with us)']) && up.ran.length === 4 && (upR.said || []).length === 2, 'a program that does not pause it: its turns go on, the message waits, and after the third time that is said, once; RED (not counted): each time from there on', show([up, upR]));
ok(is(ur.said, ['goal-waits', 'goal-not-resumed']) && is(ur.goals, ['active', 'paused', 'active']) && is(ur.ran, [`the goal: ${RO}`, `two: ${WIDE}`]) && is(urR.said, ['goal-waits', 'goal-left-paused']), 'a program that does not set it active again: it stays paused, and that is said; RED: it is told as one that somebody left paused', show([ur, urR]));

console.log('④ a notice');
ok(is(wa.ran, ['one: workspaceWrite m-a low', `two: ${RO}`, 'steered into turn-2: a job ended']) && is(wa.said, ['queued']) && is(wa.left, []), 'one that waits behind a narrower pick goes into the first turn that may do no more than it, and out of the list; its sender, told «queued», hears no second word', show(wa));
ok((waR.ran || [])[2] === `a job ended: ${RO}`, 'RED (one that is listed goes into no turn): it has a turn of its own, that a person pays for', show(waR));
ok(is(ma.ran, ['one: workspaceWrite m-a low', `a: ${RO}`, 'steered into turn-2: b', 'steered into turn-2: c']) && ma.starts === 2 && is(ma.said, ['queued', 'queued', 'queued']) && maR.starts === 4, 'three of them are one turn; RED: three', show([ma, maR]));
ok(is(maN.ran, ['one: workspaceWrite m-a low', `a: ${RO}`, `b: ${RO}`, `c: ${RO}`]) && is(maN.said, ['queued', 'queued', 'queued']), 'a program that lets none of them in: each has its own, in the order they came', show(maN));
ok(is(as.ran, [`one: ${RO}`, `two: ${WIDE}`, `a job ended: ${RO}`]) && is(as.said, ['queued']), 'one that comes between the answer to a wider start and the word that it began does not go into it', show(as));
ok((asR.ran || [])[2] === 'steered into turn-2: a job ended', 'RED (judged by the turn before): it does', show(asR));

console.log('⑤ the default, and another client');
ok(is(pl.rows, ['two']) && is(pl.ran, [`one: readOnly m-b low`, `two: readOnly m-b low`]), 'no model picked is the model the thread has: such a message may wait in the program\'s queue', show(pl));
ok(is(plR.rows, ['two (waits with us)']), 'RED (compared by its name alone): each one waits with us, for good', show(plR));
ok(is(ba.rows, ['two', 'three (waits with us)']) && is(ba.ran, ['one: readOnly m-a high', 'two: readOnly m-a high', 'three: readOnly m-a its own']), 'the default effort picked while a row waits in the program\'s queue is for what is typed then, not for the row', show(ba));
ok((baR.ran || [])[2] === 'three: readOnly m-a high', 'RED: that message runs at the one before', show(baR));
ok(nd.told === 1 && is(nd.ran, [`one: ${RO}`, `two: ${RO}`]), 'three efforts picked at once and none taken: the thread was never named one, and a message at the default tells it nothing', show(nd));
ok(ndR.told === 2, 'RED (each refusal gives back the one before it): the thread is believed to have the second, and is told once more', show(ndR));
ok(is(ou.rows, ['two (waits with us)']) && is(ou.ran, [`one: ${RO}`, `two: ${RO}`]), 'another client of the same conversation set a wider mode: what is typed here runs in its own', show(ou));
ok(is(ouR.ran, [`one: ${RO}`, `two: ${WIDE}`]), 'RED (not heard): in the wider one', show(ouR));

console.log('⑥ a program that does not say what is in its queue; one that jumps and waits after all');
ok(is(un.said, ['waits-unanswered']) && un.early === 1 && is(un.ran, [`one: ${RO}`, `two: ${WIDE}`]), 'as long as the question for the program\'s queue is not answered, a message that waits goes on waiting: that is said, once, and it runs when the answer comes', show(un));
ok(is([...new Set(unR.said)], ['waits-unanswered']) && unR.said.length > 1, 'RED (not counted): it is said at each question', show(unR));
ok(is(sh.said, ['row-refused']) && sh.early === 1 && is(sh.ran, [`one: ${RO}`, `two: ${RO}`, `three: ${WIDE}`]) && (shR.said || []).length > 1, 'as long as it does not begin the row before it, one that waits goes on waiting: said after the third time, once, and both run when it does; RED (not counted): each time from there on', show([sh, shR]));
ok(is(tb.said, ['queued']) && tb.asked === 0 && tbR.asked === 1, 'a take-back of the conversation is refused while a message waits with us, though the program\'s own queue is empty; RED (that one not counted): it is asked for', show([tb, tbR]));
ok(is(jo.first, [false]) && jo.stopped === 0 && is(jo.ran, [`one: ${RO}`, `theirs: ${RO}`]), 'another client set a wider mode since our last start: a message that jumps, sent in the narrower one, stops nothing and has a start of its own', show(jo));
ok(joR.stopped === 1 && (joR.ran || [])[1] === `theirs: ${WIDE}`, 'RED (not heard): the program begins it in the wider one', show(joR));
ok(is(jg.first, [false]) && jg.stopped === 0 && is(jg.ran, ['one: workspaceWrite m-a low', 'theirs: workspaceWrite m-a low']), 'the same where that client set it while a pick of ours was out, though the program said yes to ours behind it', show(jg));
ok(jgR.stopped === 1 && (jgR.ran || [])[1] === `theirs: ${WIDE}`, 'RED (by what is written down of the thread alone): the program begins it in the wider one', show(jgR));
ok(is(ja.first, [false]) && is(ja.ran, [`one: ${WIDE}`, `theirs: ${RO}`]), 'a model picked right behind a message that jumps and waits after all is not for it', show(ja));
ok(is(jaR.ran, [`one: ${WIDE}`, 'theirs: readOnly m-b low']), 'RED (what stands once it is known to wait): it runs with that one', show(jaR));
ok(is(idl.rows, ['two']) && is(idl.ran, [`one: ${RO}`, `theirs: ${RO}`]), 'one that finds no turn running goes before a row of the program\'s queue, under what that row was typed under, though another client set a wider mode since and the menu says a wider one', show(idl));
ok(is(idlR.ran, [`one: ${RO}`, `theirs: ${WIDE}`]), 'RED (what the other client set counted as ours): in the wider one, which the row behind it would then have', show(idlR));
ok(is(ids.rows, ['two']) && is(ids.ran, ['one: workspaceWrite m-a low', 'theirs: workspaceWrite m-a low']), 'the same where that client set it while a narrower pick of ours was out, and the program refused ours', show(ids));
ok(is(idsR.ran, ['one: workspaceWrite m-a low', `theirs: ${WIDE}`]), 'RED (by what the thread has): in the wider one', show(idsR));
report();
