#!/usr/bin/env node
// THE ORDER OF WHAT WAITS, AND WHAT IS ASKED TWICE (row B-b79a; data/bin/codex-chat-wrapper.js, «THE ONE LINE IS A CHAIN» and «may it act NOW?»). The REAL wrapper over a stand-in
// program that keeps a queue of its own (scripts/lib/codex-waits-world.mjs); every scene is judged by what RAN. Which messages wait at all, and that none is lost: test-codex-waits-its-mode
//   ① the line: the last one or the one in the middle taken out, what stands before it still goes first; no more than a bounded number wait
//   ② one instant: a message and what is picked right behind it, or two messages and a pick between them, in one piece of input
//   ③ the goal that is paused for what waits: paused again in the same turn, and left so by a Stop that meets it being given back
//   ④ a notice that waits once goes into no turn any more; one that comes as a turn is asked for and not said to have begun is judged by THAT turn's mode
//   ⑤ the default: of the model there is none to tell apart, of the effort there is; a wider mode set by another client of the same conversation
//   ⑥ a program that does not say what is in its queue: said once; a message that jumps, and waits after all: under what stood as it came
//   ⑦ a run that stood there already, its mode read by nobody here (B-a69b): what is typed there may wait in the program's queue, what is typed behind a pick waits with us; a goal and a review run in the mode picked before them
// A red copy for each part.
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const { redOf, REAL, scene, msg, m1, m2, m3, mode, op, peer, notice, RO, WIDE, show, is, NO_WAIT, over } = await waitsWorld('codex-waits-line');
const m4 = msg('m4', 'four'), m5 = msg('m5', 'five'), model = (m) => ({ type: 'set-model', model: m }), effort = (e) => ({ type: 'set-effort', effort: e }), goal = { type: 'set-goal', goal: 'g' };
const from = (mode, play, env = {}) => (file) => scene(file, { mode, env }, async (s) => (await play(s)) || {});
/** the first message runs */
const runs = async (s, ...frames) => { await s.piece(...frames, m1); await s.begins(1); }, listed = (s, n) => s.until(() => s.rows().length === n, `${n} in the list`), out = (s, i) => s.piece(op('remove', s.list()[i].id));
const goals = (s) => s.asked('thread/goal/set').map((p) => p.status), answers = (s) => s.events('peer_message_result').map((r) => (r.ok ? r.mode : `back: ${r.text}`));

const last = from('read-only', async (s) => { await runs(s); await s.piece(model('m-b'), m2, model('m-a'), m3); await listed(s, 2); await out(s, 1); await listed(s, 1); await s.piece(m4); await listed(s, 2); const rows = s.rows(); await s.on(); await s.on(); return { rows }; });
const middle = from('read-only', async (s) => { await runs(s); await s.piece(model('m-b'), m2, model('m-c'), m3, model('m-a'), m4); await listed(s, 3); await out(s, 1); await listed(s, 2); await s.on(); await s.on(); });
const full = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2, m3, m4); await listed(s, 3); await s.piece(m5, peer, goal); await s.until(() => s.events('wrapper_says').length > 0); return { rows: s.rows().length, back: s.events('queue_dropped').map((q) => `${q.by}: ${q.items.map((i) => i.text)}`), theirs: answers(s), said: s.events('wrapper_says').map((r) => `${r.code}: ${r.why}`) }; });
/** …and a notice, which goes into the turn that runs and asks for no place: that turn refuses it */
const fullNotice = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2, m3, m4); await listed(s, 3); await s.piece(notice); await s.until(() => answers(s).length > 0); return { rows: s.rows().length, said: answers(s), steers: s.asked('turn/steer').length }; }, { NO_STEER: '1' }), THREE = ['const HELD_MAX = 200,', 'const HELD_MAX = 3,'];
const instant = from('yolo', async (s) => { await s.piece(m1, mode('read-only'), m2); await s.begins(1); await s.orNever(() => s.rows().length === 1 || s.ran().length > 1, 3000); if (s.ran().length === 1) await s.on(); });
const picked = from('read-only', async (s) => { await runs(s); await s.piece(m2, effort('high')); await s.on(); });
const again = from('read-only', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(mode('yolo'), m2); await listed(s, 1); await s.until(() => goals(s).length === 2); await out(s, 0); await s.until(() => goals(s).length === 3); await s.piece(m3); await listed(s, 1); await s.orNever(() => goals(s).length > 3, 1500); await s.on(); await s.orNever(() => goals(s).length > 4, 3000); return { goals: goals(s) }; });
const stopped = from('read-only', async (s) => { await s.piece(goal); await s.begins(1); await s.piece(mode('yolo'), m2); await listed(s, 1); await s.until(() => goals(s).length === 2); const read = s.asked('thread/goal/get').length; await s.on(); await s.until(() => s.asked('thread/goal/get').length > read); await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0); await s.orNever(() => s.ran().length > 2, 1500); return { goals: goals(s), said: s.events('wrapper_says').map((r) => r.code) }; }, { SLOW: '700' });
const waited = from('default', async (s) => { await runs(s); await s.piece(mode('read-only'), m2, notice); await listed(s, 2); await s.on(); await s.readOn(); await s.orNever(() => s.ran().length > 2, 600); if (s.ran().length === 2) await s.on(); return { said: answers(s) }; });
const asked = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2); await listed(s, 1); await s.turnEnds(); await s.until(() => s.ran().length === 2); await s.readOn(); await s.piece(mode('read-only'), notice); await s.until(() => answers(s).length > 0); const said = answers(s); await s.begins(2); if (s.ran().length === 2) await s.on(); return { said }; }, { LATE: '1500' });
const plain = from('read-only', async (s) => { await runs(s, model('m-b')); await s.piece(model(''), m2); await listed(s, 1); const rows = s.rows(); await s.on(); return { rows }; });
const back = from('read-only', async (s) => { await runs(s, effort('high')); await s.piece(m2); await listed(s, 1); await s.piece(effort(''), m3); await listed(s, 2); const rows = s.rows(); await s.on(); await s.on(); return { rows }; });
/** three efforts picked in one instant, the last of them the default, and the program takes none: how often it is told of the default */
const unnamed = from('read-only', async (s) => { await runs(s); await s.piece(effort('high'), effort('medium'), effort('')); await s.readOn(); await s.turnEnds(); await s.piece(m2); await s.begins(2); await s.readOn(); return { told: s.asked('thread/settings/update').filter((p) => p.effort === null).length }; }, { MODE: 'refused' });
/** the program answers no question for its queue, for eight of them; then it does (the time between two of them a tenth of a second here) */
const QUICK = ["says('waits-unanswered'); await until(() => false, 1000); continue; }", "says('waits-unanswered'); await until(() => false, 100); continue; }"];
const unread = from('read-only', async (s) => { await runs(s); await s.piece(mode('yolo'), m2); await listed(s, 1); s.unread(true); const n = s.asked('thread/queue/list').length; await s.turnEnds(); await s.until(() => s.asked('thread/queue/list').length >= n + 8); await s.readOn(); const said = s.events('wrapper_says').map((r) => r.code), early = s.ran().length; s.unread(false); await s.begins(2); return { said, early }; });
/** another conversation's message that jumps, and is known to wait after all */
const jumps = { ...peer, jump: 'now', jumpId: 'j1' }, jumped = async (s) => { await s.until(() => s.events('peer_message_result').length > 0); await s.readOn(); const first = s.events('peer_message_result').map((r) => r.jump && r.jump.first); if (s.asked('turn/interrupt').length) await s.orNever(() => s.ran().length > 1); else await s.on(); return { first, stopped: s.asked('turn/interrupt').length }; };
const jumpOver = from('read-only', async (s) => { await runs(s); await s.wider(); await s.piece(jumps); return jumped(s); });
const jumpAs = from('yolo', async (s) => { await runs(s); await s.piece(mode('read-only'), jumps, model('m-b')); return jumped(s); });
/** …and one that finds no turn running while a row stands in the PROGRAM's queue, typed under what our last start named, and another client has set a wider mode since */
const idle = from('read-only', async (s) => { await runs(s); await s.piece(m2); await listed(s, 1); await s.wider(); await s.turnEnds(); await s.readOn(); const rows = s.rows(); await s.piece(mode('yolo'), jumps); await s.begins(2); return { rows }; }, { NO_DRAIN: '1' });
const outside = from('read-only', async (s) => { await runs(s); await s.wider(); await s.piece(m2); await listed(s, 1); const rows = s.rows(); await s.on(); return { rows }; });
/** a run that stood there already: nobody here has read its mode */
const stood = from('', async (s) => { await runs(s); await s.piece(m2, mode('yolo'), m3); await listed(s, 2); const rows = s.rows(); await s.on(); await s.on(); return { rows }; }, { CODEX_WEBUI_AS_IT_RUNS: '1' });
/** …and a goal or a review there, which names no mode itself */
const ofItsOwn = (...frames) => from('', async (s) => { await s.piece(...frames); await s.begins(1); }, { CODEX_WEBUI_AS_IT_RUNS: '1' }), goalThere = ofItsOwn(mode('default'), goal), goalLess = ofItsOwn(mode('read-only'), goal), goalFirst = ofItsOwn(goal, mode('yolo')), reviews = { type: 'review-start', target: { type: 'uncommittedChanges' } }, review = ofItsOwn(mode('default'), msg('m9', '/review'), mode('yolo'));
const why = (s) => s.events('wrapper_says').map((r) => `${r.code}: ${r.why}`), sent = (s) => [...s.asked('thread/goal/set'), ...s.asked('review/start')].length;
/** …where the program does not take that mode, where a Stop comes before its answer, where the program took nothing that was told before it either (a narrower mode, a start), and where a message typed before the pick is still in its queue */
const notHad = (MODE, first, frames, then = null) => from('', async (s) => { const said = () => why(s).filter((w) => !w.startsWith('mode-')); await s.piece(mode(first), ...frames); if (then) { await s.until(() => s.asked('thread/settings/update').length > 0); await s.piece(...then); } await s.until(() => said().length >= [...frames, ...(then || [])].filter((f) => f.type === 'set-goal' || f.type === 'review-start').length || sent(s) > 0); return { said: said(), sent: sent(s) }; }, { CODEX_WEBUI_AS_IT_RUNS: '1', MODE });
const refused = notHad('refused', 'default', [goal, reviews]), stopFirst = notHad('silent', 'default', [goal], [{ type: 'interrupt' }]), lessRefused = notHad('refused', 'read-only', [goal]), bothRefused = notHad('both', 'yolo', [goal], [mode('default'), goal]);
const startNot = (...frames) => from('', async (s) => { await s.piece(...frames); await s.until(() => s.asked('turn/start').length > 0); await s.readOn(); await s.piece(goal); await s.until(() => why(s).some((w) => w.startsWith('goal-')) || sent(s) > 0); return { said: why(s).filter((w) => w.startsWith('goal-')), sent: sent(s) }; }, { CODEX_WEBUI_AS_IT_RUNS: '1', MODE: 'held', REFUSE: 'one' }), startRefused = startNot(mode('read-only'), mode('default'), m1), wideRefused = startNot(mode('yolo'), m1, mode('default'));
/** the mode of our own start stood, and another client has set a wider one since */
const widened = from('', async (s) => { await runs(s, mode('default')); await s.wider(); await s.turnEnds(); await s.readOn(); await s.piece(goal); await s.begins(2); }, { CODEX_WEBUI_AS_IT_RUNS: '1' });
/** …and a yes of before, while a wider one that was asked for since (a review that a Stop ended meanwhile) is not answered yet: the program takes that one, and none behind it */
const yesOfBefore = from('', async (s) => { const said = () => why(s).filter((w) => w.startsWith('goal-')); await s.piece(mode('default'), reviews); await s.begins(1); await s.turnEnds(); await s.readOn(); const told = () => s.asked('thread/settings/update').length; s.later(true); await s.piece(mode('read-only'), mode('yolo'), reviews); await s.until(() => told() === 3, 'the wide one'); await s.piece({ type: 'interrupt' }, mode('default'), goal); await s.until(() => told() === 5 || goals(s).length > 0, 'the goal, or what it asks first'); s.later(false); await s.until(() => said().length > 0 || goals(s).length > 0); if (goals(s).length) await s.begins(2); return { said: said(), goals: goals(s).length }; }, { CODEX_WEBUI_AS_IT_RUNS: '1', MODE: 'widest' });
/** a copy that goes by what was told, not by what the program said yes to */
const believed = redOf('believed', ['(!modesOut && modeTaken && samePolicy(modeTaken, threadPolicy) && noWider(modeTaken, picked))', 'threadPolicy !== NOT_READ']);
const rowFirst = from('', async (s) => { await runs(s); await s.piece(m2, mode('default')); await listed(s, 1); await s.piece(goal); await s.until(() => why(s).length > 0 || sent(s) > 0); return { said: why(s), sent: sent(s) }; }, { CODEX_WEBUI_AS_IT_RUNS: '1' });

/** a step is awaited between the last look and the act */
const AWAITED = ['      if (!mayAct(msg, as)) { if (!(await itsTurn(msg, row, as))) return; continue; }\n      if (!msg.apart || as.alone) break;', '      if (!(await (async () => mayAct(msg, as))())) { if (!(await itsTurn(msg, row, as))) return; continue; }\n      if (!msg.apart || as.alone) break;'];
const awaited = redOf('awaited', AWAITED), NO_CHAIN = ['  if (g.before) return;\n  if (linkLast === g) linkLast = null;', '  if (linkLast === g) linkLast = null;'];
const [la, laR, mi, fu, no, noR, pi, piR, ag, agR, st, stR, wa, waR, as, asR, pl, plR, ba, baR, ou, ouR, un, unR, jo, joR, ja, jaR, idl, idlR, sd, sdR, go, goR, gf, gl, rv, rvR, rf, sf, lr, lrR, br, brR, sr, srR, wr, wrR, wi, wiR, yb, ybR, rw, rwR, fn, fnR, nd, ndR] = await Promise.all([
  last(REAL), last(redOf('no-chain', NO_CHAIN)), middle(REAL), full(redOf('three-wait', THREE)),
  instant(REAL), instant(awaited), picked(REAL), picked(awaited),
  again(REAL), again(redOf('tried-once', ['goalPaused = null; goalTried = -1;', 'goalPaused = null;'])), stopped(REAL), stopped(redOf('not-kept', ['    if (entry.kept) return;   // a Stop came meanwhile (goalKept)\n', ''])),
  waited(REAL), waited(redOf('steers-listed', ['if (msg.steers && !msg.apart && msg.steers()) {', 'if (msg.steers && msg.steers()) {'])), asked(REAL), asked(redOf('mode-before', ['  if (!turnsBegun.has(startedId)) turnPolicy = as.permission;', '  '])),
  plain(REAL), plain(redOf('named-alone', ["modelOf = (as) => as.model || as.threadModel || '';", "modelOf = (as) => as.model || '';"])), back(REAL), back(redOf('no-default', ['const byDefault = !effort && !!effortNamed;', 'const byDefault = false;'])),
  outside(REAL), outside(redOf('not-heard', ['&& !noWider(s, threadPolicy)) { tells++; theirPolicy = {', '&& !noWider(s, threadPolicy)) { const unheard = {'])),
  unread(redOf('quick', QUICK)), unread(redOf('quick-each', QUICK, ['if (++unreadLists === 3)', 'if (++unreadLists >= 3)'])), jumpOver(REAL), jumpOver(redOf('jump-not-heard', ['[startPolicy, theirPolicy])]', '[startPolicy])]'])), jumpAs(REAL), jumpAs(redOf('jump-as-now', ['as = cameUnder || standing(under);', 'as = standing(under);'])),
  idle(REAL), idle(redOf('idle-as-theirs', ['const told = widestOf(modeOut), narrower', 'const told = widestTold(), narrower'])), stood(REAL), stood(redOf('all-queued', NO_WAIT)),
  goalThere(REAL), goalThere(redOf('not-told', ['  if (!intoARun || picked === NOT_READ || (!modesOut && modeTaken && samePolicy(modeTaken, threadPolicy) && noWider(modeTaken, picked))) return go();', '  return go();'])), goalFirst(REAL), goalLess(REAL), review(REAL), review(redOf('the-last-pick', ['}, false, under) === false', '}, false) === false'])),
  refused(REAL), stopFirst(REAL), lessRefused(REAL), lessRefused(believed),
  bothRefused(REAL), bothRefused(believed), startRefused(REAL), startRefused(believed), wideRefused(REAL), wideRefused(believed), widened(REAL), widened(redOf('theirs-unheard', ['sandboxPolicy: s.sandboxPolicy }; modeTaken = null; }', 'sandboxPolicy: s.sandboxPolicy }; }'])), yesOfBefore(REAL), yesOfBefore(redOf('an-older-yes', ['(!modesOut && modeTaken && samePolicy(', '(modeTaken && samePolicy('])), rowFirst(REAL), rowFirst(redOf('goes-anyway', ["  if (rowsWait() && !noWider(picked, modeTaken || NOT_READ)) not('waits');", '  if (rowsWait()) return go();'])),
  fullNotice(redOf('three-wait-notice', THREE)), fullNotice(redOf('no-place-asked', THREE, ['if (!room) { asksRoom(); room = true; } ', ''])),
  unnamed(REAL), unnamed(redOf('the-one-before', ["return (how) => { effortNamed = namesTold.over(effortNamed, told, how === 'taken' ? how : 'refused'); };", "const had = now; return (how) => { if (how !== 'taken' && effortNamed === v) effortNamed = had; };"])),
]);
over();

console.log('① the line');
ok(is(la.rows, ['two (waits with us)', 'four (waits with us)']) && is(la.ran, [`one: ${RO}`, 'two: readOnly m-b low', `four: ${RO}`]), 'the last one taken out: what is typed then stands behind the one that still waits', show(la));
ok(is(laR.ran, [`one: ${RO}`, `four: ${RO}`, 'two: readOnly m-b low']), 'RED (the line empty as its last one leaves): it goes before it', show(laR));
ok(is(mi.ran, [`one: ${RO}`, 'two: readOnly m-b low', `four: ${RO}`]), 'the one in the middle taken out: the one behind it still waits for the first', show(mi));
ok(fu.rows === 3 && is(fu.back, ['full: five']) && is(fu.theirs, ['back: theirs']) && is(fu.said, ['goal-unchanged: full']), 'no more than a bounded number wait (three here): the next one goes back into the box, another conversation\'s to its sender, and of a goal it is said', show(fu));
ok(is([fn.rows, fn.said, fn.steers], [3, ['back: a job ended'], 1]) && is(fnR.said, ['queued']) && fnR.rows === 4, 'a notice asks for no place, for it goes into the turn that runs: refused there it asks, and as the line is full it goes back to its sender; RED (not asked then): it is one more than the bound', show([fn, fnR]));

console.log('② one instant');
ok(is(no.ran, [`one: ${WIDE}`, `two: ${RO}`]), 'two messages and a narrower mode between them, in one piece while nothing runs: each has a turn of its own, in the mode it was typed in', show(no));
ok((noR.ran || []).includes('INTO turn-1: two'), 'RED (a step awaited between the last look and the act): both find nothing before them, and the second goes into the wider turn', show(noR));
ok(is(pi.ran, [`one: ${RO}`, `two: ${RO}`]), 'an effort picked right behind a message is not for it', show(pi));
ok(is(piR.ran, [`one: ${RO}`, 'two: readOnly m-a high']), 'RED (the same step): the program is told of it first', show(piR));

console.log('③ the goal that is paused for what waits');
ok(is(ag.ran, [`the goal: ${RO}`, `three: ${WIDE}`]) && is(ag.goals, ['active', 'paused', 'active', 'paused', 'active']), 'taken out, the goal goes on; one more typed in the same turn pauses it again, runs first, and then the goal goes on', show(ag));
ok(is(agR.ran, [`the goal: ${RO}`, `the goal: ${RO}`]), 'RED (once a turn): the goal\'s next turn runs before it', show(agR));
ok(is(st.goals, ['active', 'paused']) && is(st.said, ['goal-left-paused']) && st.ran.length === 2, 'a Stop while the goal is being given back leaves it paused, and says so', show(st));
ok(is(stR.goals, ['active', 'paused', 'active']) && stR.ran.length === 3, 'RED (not asked again): it runs on behind the Stop', show(stR));

console.log('④ a notice');
ok(is(wa.ran, ['one: workspaceWrite m-a low', `two: ${RO}`, `a job ended: ${RO}`]) && is(wa.said, ['queued']), 'one that waited, its sender told «queued», has a turn of its own, though one it could go into runs by then', show(wa));
ok((waR.ran || [])[2] === 'steered into turn-2: a job ended', 'RED: it goes into that turn, and its sender hears a second word', show(waR));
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
ok(is(jo.first, [false]) && jo.stopped === 0 && is(jo.ran, [`one: ${RO}`, `theirs: ${RO}`]), 'another client set a wider mode since our last start: a message that jumps, sent in the narrower one, stops nothing and has a start of its own', show(jo));
ok(joR.stopped === 1 && (joR.ran || [])[1] === `theirs: ${WIDE}`, 'RED (not heard): the program begins it in the wider one', show(joR));
ok(is(ja.first, [false]) && is(ja.ran, [`one: ${WIDE}`, `theirs: ${RO}`]), 'a model picked right behind a message that jumps and waits after all is not for it', show(ja));
ok(is(jaR.ran, [`one: ${WIDE}`, 'theirs: readOnly m-b low']), 'RED (what stands once it is known to wait): it runs with that one', show(jaR));
ok(is(idl.rows, ['two']) && is(idl.ran, [`one: ${RO}`, `theirs: ${RO}`]), 'one that finds no turn running goes before a row of the program\'s queue, under what that row was typed under, though another client set a wider mode since and the menu says a wider one', show(idl));
ok(is(idlR.ran, [`one: ${RO}`, `theirs: ${WIDE}`]), 'RED (what the other client set counted as ours): in the wider one, which the row behind it would then have', show(idlR));

console.log('⑦ a run that stood there already, its mode read by nobody here');
ok(is(sd.rows, ['two', 'three (waits with us)']) && is(sd.ran, ['one: none m-a low', 'two: none m-a low', `three: ${WIDE}`]), 'a message there names no mode and may wait in the program\'s queue, for it is the same thing; one typed behind a pick waits with us and runs in that one', show(sd));
ok(is(sdR.rows, ['two', 'three']) && (sdR.ran || [])[2] === 'three: none m-a low', 'RED (all in the program\'s queue): the pick reaches nothing', show(sdR));
ok(is(go.ran, ['the goal: workspaceWrite m-a low']) && is(goR.ran, ['the goal: none m-a low']), `a goal names no mode, so the one picked before it is told first: ${go.ran}; RED (not told): ${goR.ran}`, show({ go, goR }));
ok(is(gl.ran, ['the goal: readOnly m-a low']), `…a read-only one, which is told as it is picked, too: ${gl.ran}`, show(gl));
ok(is(gf.ran, ['the goal: none m-a low']), `one set before the pick goes on as the run does: ${gf.ran}`, show(gf));
ok(is(rv.ran, ['the review: workspaceWrite m-a low']) && is(rvR.ran, [`the review: ${WIDE}`]), `a typed /review runs in the mode picked before it, not in the one picked behind it: ${rv.ran}; RED: ${rvR.ran}`, show({ rv, rvR }));
ok(is([rf.said, rf.sent], [['goal-unchanged: mode', 'review-not-started: mode'], 0]) && is([sf.said, sf.sent], [['goal-unchanged: stop'], 0]), `where that mode is not taken neither goes, and it is said why: ${rf.said}; nor where a Stop comes before the answer: ${sf.said}`, show({ rf, sf }));
ok(is([lr.said, lr.sent], [['goal-unchanged: mode'], 0]) && lrR.sent === 1, `a read-only one, told as it was picked and then not taken: the goal does not go: ${lr.said}; RED (what was told counts as taken): ${show(lrR)}`, show({ lr, lrR }));
ok(is([br.said, br.sent], [['goal-unchanged: mode', 'goal-unchanged: mode'], 0]) && brR.sent === 1, `the widest told for a goal, a narrower one picked behind it, neither taken: the thread's mode is as unread as before, and a second goal does not go either: ${br.said}; RED: ${show(brR)}`, show({ br, brR }));
ok(is([sr.said, sr.sent], [['goal-unchanged: mode'], 0]) && srR.sent === 1, `a mode told and not taken, and the start of a message behind it refused too: what the thread has is as unread as before, and a goal does not go: ${sr.said}; RED: ${show(srR)}`, show({ sr, srR }));
ok(is([wr.said, wr.sent], [['goal-unchanged: mode'], 0]) && wrR.sent === 1, `the same behind a start in the widest one and a narrower one picked behind that: ${wr.said}; RED: ${show(wrR)}`, show({ wr, wrR }));
ok((wi.ran || [])[1] === 'the goal: workspaceWrite m-a low' && (wiR.ran || [])[1] === `the goal: ${WIDE}`, `our start's mode was taken, and another client set a wider one since: the picked one is told again before a goal: ${wi.ran}; RED (not heard): ${wiR.ran}`, show({ wi, wiR }));
ok(is([yb.said, yb.goals], [['goal-unchanged: mode'], 0]) && ybR.goals === 1 && ybR.ran.at(-1) === `the goal: ${WIDE}`, `the program said yes to this mode before, and a wider one asked for since is not answered: that yes does not count, and a goal does not go: ${yb.said}; RED (it counts): ${show(ybR)}`, show({ yb, ybR }));
ok(is([rw.said, rw.sent], [['goal-unchanged: waits'], 0]) && is([rwR.said, rwR.sent], [[], 1]), `nor while a message typed before the pick stands in the program\'s queue: ${rw.said}; RED (it goes): ${show(rwR)}`, show({ rw, rwR }));
report();
