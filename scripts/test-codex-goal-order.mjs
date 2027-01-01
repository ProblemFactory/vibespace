#!/usr/bin/env node
// WHAT THE PROGRAM SAYS OF ITS GOAL STANDS IN THE ORDER IT SAID IT, AND A PAUSE OF OURS IS OURS NO LONGER THAN THE GOAL STANDS PAUSED (rows B-0f81, B-8262, B-97a6; data/bin/codex-chat-wrapper.js, `goalIs`, `stillOurs`). The wrapper asks for the goal at each turn's end, and what an answer's promise
// begins runs behind every line that came in the same piece: so an older answer was written over the word behind it, in the wrapper's file and in what the hub is told. The REAL wrapper over a stand-in program
// that puts an answer and its word behind it into ONE piece (scripts/lib/codex-waits-world.mjs); each scene is held by hand, no clock decides it. The wait for a turn that is due: test-codex-waits-its-mode ⑥
//   ① what is typed behind it: a goal that another client paused, or that a failed turn left blocked, begins no turn, and nothing waits for one
//   ② what the wrapper's file and the hub are left with: an active goal, one that was cleared, the reading at the start, a goal that is set and one that is cleared; and one that is refused, set or cleared: the goal that stands stays, in the file and at the hub, and the person is told that it was refused, and why
//   ③ the pause that is made for what waits, and its giving back: a turn that ends right behind the program's yes; a goal that another client set going again is not said to be paused
//   ④ whose pause it is: a pause of the person's behind that, or over ours, is not undone, what waits has the goal paused anew, and both questions are decided by what is known in the step that sends; an older word is no news;
//     a goal that stands paused behind what waited, though the person was told that it goes on, is said to be left so
//   ⑤ one writer of the goal's fields, called at the program's word or at an answer's own line: a census over the file
// One red copy for ① to ③: each answer is heard a step after its line, as it was. The last leg of ③, and those of ④, have their own.
import './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const { REAL, DUE, dueOf, scene, goal, m2, m3, mode, op, peer, RO, WIDE, show, is, over } = await waitsWorld('codex-goal-order');

const LATER = dueOf('a-step-later', ['        heard(null, value);\n        resolve(value);\n', '        Promise.resolve().then(() => { heard(null, value); resolve(value); });\n'], ['        heard(err);\n        reject(err);\n', '        Promise.resolve().then(() => { heard(err); reject(err); });\n']);
/** a pause of ours counts as ours for good; it is paused anew at the goal's next turn alone, and as often as somebody sets it going */
const FOR_GOOD = dueOf('ours-for-good', ['const stillOurs = (p) => !!p && p.at === pausesOver;', 'const stillOurs = (p) => !!p;']), NEXT_TURN = dueOf('at-the-next-turn', ['    if (goalAnew !== turnsBegunCount) { goalAnew = turnsBegunCount; goalTried = -1; }\n', '']), EACH_TIME = dueOf('each-time', ['if (goalAnew !== turnsBegunCount) { goalAnew', 'if (true) { goalAnew']);
/** …and whose the pause is that stands is not read off when it was set */
const BY_COUNT = dueOf('by-the-count', [' || now.goalAt > goalAt) pausesOver++;', ') pausesOver++;']);
const narrower = [mode('read-only'), m2], sets = (s) => s.asked('thread/goal/set').map((p) => p.status), asks = (s, what) => s.asked(`thread/goal/${what}`).length, lists = (s) => s.asked('thread/queue/list').length;
/** what the hub was told of the goal, in the order it was told */
const told = (s) => s.all().filter((e) => e.type === 'goal_updated' || e.type === 'goal_cleared').map((e) => (e.type === 'goal_cleared' ? 'none' : `${e.goal.objective} ${e.goal.status}${e.unchanged ? ', said again' : ''}`));
/** the wrapper's file, once it says what was read behind all that came before: a name given now, another one each time */
let names = 0;
const filed = async (s) => { const name = `behind it ${++names}`; await s.piece({ type: 'set-thread-name', name }); await s.until(() => { try { return s.meta().threadName === name; } catch { return false; } }, 'its file'); return s.meta(); };
/** …and what it says of the goal, and what the hub was told last */
const stands = async (s) => { const m = await filed(s); return { file: m.goal ? `${m.goal} ${m.goalStatus}` : `none ${m.goalStatus}`, told: told(s).at(-1) }; };
const GOAL = `the goal: ${WIDE}`, ON = `the goal: ${RO}`, TWO = `two: ${RO}`, THREE = `three: ${RO}`;   // `ON`: a turn of the goal's behind the pick
const waits = (s, text) => { try { return s.meta().left.items.some((i) => i.text === text); } catch { return false; } };
/** a goal's turn runs in the widest mode */
const wide = (play, env = {}) => (file) => scene(file, { mode: 'yolo', env }, async (s) => { await s.piece(goal); await s.begins(1); return (await play(s, (is, what) => (file === DUE ? s.until(is, what) : s.orNever(is)), file === DUE)) || {}; });   // what is to come: the real one is waited for, a copy is given a moment
/** the question about the goal, asked as the turn ends, is out: `ends` ends it */
const asked = async (s, ends) => { const n = asks(s, 'get'); s.holds(true); await ends(); await s.until(() => asks(s, 'get') > n, 'the question about the goal'); };
/** …it is answered as things stood then, and the word that the goal is `to` stands behind that in the same piece */
const says = async (s, to) => { await s.its('tells', to); s.holds(false); };

/** a Stop; the goal's next turn has begun and is not said yet; another client pauses the goal; that turn runs and ends, and none comes behind it */
const paused = wide(async (s, comes) => {
  s.unsaid(true); await asked(s, async () => { await s.piece({ type: 'interrupt' }); await s.until(() => s.ran().length === 2); }); await says(s, 'paused'); const stood = (await stands(s)).file;
  await s.piece(...narrower); await s.until(() => waits(s, 'two'), 'two, held'); s.unsaid(false); await s.until(() => s.events('task_started').length > 1 && s.rows().length === 1, 'two, listed');
  await s.turnEnds(); await comes(() => s.ran().length === 3, 'two, begun'); return { stood, ...await stands(s) };
});
/** a turn of the goal fails while a question for the program's queue is out as well: its answer comes in that piece too */
const blocked = wide(async (s, comes) => {
  const n = lists(s); s.lists(true); await s.its('changes'); await s.until(() => lists(s) > n, 'the question for the queue');
  await asked(s, () => s.its('fails')); await says(s, 'blocked'); s.lists(false);
  await s.piece(...narrower); await comes(() => s.ran().length > 1, 'two, begun'); return stands(s);
});
/** another client paused the goal, and sets it going again */
const active = wide(async (s) => { await s.its('pauses'); await s.until(() => told(s).length === 1); await asked(s, () => s.turnEnds()); await says(s, 'active'); await s.until(() => told(s).length === 3, 'both, told'); return stands(s); });
/** …or clears it */
const cleared = wide(async (s) => { await asked(s, () => s.turnEnds()); await says(s, 'cleared'); await s.until(() => told(s).length === 2, 'both, told'); return stands(s); });
/** the conversation is taken up again, and has a goal: the answer to the first question about it, and the program's word on it */
const start = (file) => scene(file, { mode: 'yolo', env: { CODEX_WEBUI_RESUME_ID: 'th', HAS_GOAL: 'active', BEHIND: 'paused' } }, async (s) => { await s.until(() => told(s).length === 2, 'both, told'); return stands(s); });
/** a goal is set, and the program says that it is at its limit in one piece with its yes */
const set = (file) => scene(file, { mode: 'yolo', env: { BEHIND: 'usageLimited' } }, async (s) => { await s.piece(goal); await s.until(() => told(s).length === 1, 'the word'); return stands(s); });

/** the goal is paused for a message that waits, and the turn that runs ends right behind the yes to that */
const pause = wide(async (s, comes) => { await s.piece(...narrower); await comes(() => s.ran().length > 1, 'two, begun'); return {}; }, { ENDS: 'paused' });
/** …and it is set going again once that message runs: another client pauses it, and says so right behind the yes to that */
const back = wide(async (s) => { await s.piece(...narrower); await s.until(() => s.events('wrapper_says').some((r) => r.code === 'goal-waits'), 'the goal\'s pause'); await s.on(); await s.until(() => asks(s, 'set') === 3 && told(s).filter((t) => t === 'g paused').length === 2, 'their word, behind the answer at that turn\'s end'); return stands(s); }, { THEN: 'active paused' });
/** a goal is cleared, and the program says in one piece with its yes that it has another one; a goal is set and refused, and the one it has is said to be paused */
const clears = wide(async (s) => { await s.piece({ type: 'set-goal', goal: '' }); await s.until(() => told(s).at(-1) === 'h paused', 'the word'); return stands(s); }, { CLEARED_FOR: 'h' });
const notSet = wide(async (s) => { await s.piece({ type: 'set-goal', goal: 'h' }); await s.until(() => told(s).includes('g paused'), 'the word'); return stands(s); }, { NOT_SET: 'h' });
/** …and says no more than that it refuses; a goal is cleared, and that is refused; and a program that knows no goals is asked for one */
const why = (s) => s.events('wrapper_says').map((r) => [r.code, r.why, r.detail].filter(Boolean).join(': ')), refusedOf = async (s, what) => { await s.until(() => asks(s, what) > (what === 'set' ? 1 : 0), 'that question'); await s.readOn(); return { ...await stands(s), said: why(s) }; };
const noNew = wide(async (s) => { await s.piece({ type: 'set-goal', goal: 'h' }); return refusedOf(s, 'set'); }, { NOT_SET: 'h', UNSAID: '1' }), noEnd = wide(async (s) => { await s.piece({ type: 'set-goal', goal: '' }); return refusedOf(s, 'clear'); }, { NO_CLEAR: '1' });
const noGoals = (words) => (file) => scene(file, { mode: 'yolo', env: { NO_GOALS: words } }, async (s) => { await s.piece(goal); await s.until(() => asks(s, 'set') === 1, 'that question'); await s.readOn(); return { ...await stands(s), said: why(s) }; });
/** what was refused is written down all the same, as it was; and nobody is told */
const WRITTEN = dueOf('refused-written', ["|| msg.goal, goalStatus: now?.goal?.status || 'active' }); })));", "|| msg.goal, goalStatus: now?.goal?.status || 'active' }); else if (e.rpcCode !== undefined) goalIs({ goal: msg.goal }); })));"], ['(e) => { if (!e) goalIs({ goal: null }); }', '(e) => { if (!e || e.rpcCode !== undefined) goalIs({ goal: null }); }']);
const UNTOLD = dueOf('refused-untold', ["        goalStays(e.why || (e.stopped ? 'stop' : e.rpcCode === undefined ? 'unanswered' : 'refused'), e);", "        if (e.why || e.rpcCode === undefined) goalStays(e.why || (e.stopped ? 'stop' : 'unanswered'));"], ["goalStays(e.rpcCode === undefined ? 'unanswered' : 'refused', e); }", "if (e.rpcCode === undefined) goalStays('unanswered'); }"]);
/** the goal is paused for a message that waits */
const held = async (s) => { await s.piece(...narrower); await s.until(() => s.events('wrapper_says').some((r) => r.code === 'goal-waits'), 'the goal\'s pause'); };
/** …and another client sets it going again; the program takes no second pause; then a Stop */
const theirs = wide(async (s) => { await held(s); await s.its('tells', 'active'); await s.until(() => told(s).at(-1) === 'g active', 'their word'); const left = (await filed(s)).left.goal === true; await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0 && !s.rows().length, 'its end'); await s.readOn(); return { codes: s.events('wrapper_says').map((r) => r.code), again: told(s).filter((t) => t.endsWith('said again')), left }; }, { ONE_PAUSE: '1' });

/** one more word of ours to the goal than `n`. `goes`: it is to come, so it is waited for, in a copy as well: that is what it is there to show. Else all that would be asked is asked by then: the question goes out before the first name, and what its answer brings before the second */
const oneMore = async (s, n, goes) => { if (goes) return s.until(() => sets(s).length > n, 'one more word of ours to the goal'); await s.readOn(); await s.readOn(); };
/** that message has begun, and whatever is asked of the goal behind it is asked (`goes`: it is set going); its turn ends, and one more is typed. A turn that begins at that end is noted in the same step, so before the name is answered. But the
 *  program notes it before it says it, and a message of the same settings that is typed in between goes into it by right: so it is typed once the wrapper has HEARD that this turn began, and waits behind it */
const behindIt = async (s, n, goes) => { await s.begins(2); await oneMore(s, n, goes); await s.turnEnds(); await s.readOn(); await s.begins(s.ran().length); await s.piece(m3); await s.begins(3); return { sets: sets(s) }; };
/** another client sets the goal going while the message waits, and the person pauses it there */
const person = wide(async (s, comes, real) => { await held(s); await s.its('tells', 'active paused'); await s.turnEnds(); return behindIt(s, 2, !real); });
/** another client sets it going, and that is all: it is paused anew in the turn that runs */
const anew = wide(async (s, comes) => { await held(s); await s.its('tells', 'active'); await comes(() => sets(s).length === 3, 'its second pause'); await s.on(); if (s.ran()[1] !== TWO) return {}; await comes(() => sets(s).length === 4, 'its giving back'); await s.on(); return { sets: sets(s) }; });
/** …and that client sets it going each time it is paused */
const fought = wide(async (s, comes, real) => { await held(s); await s.its('tells', 'active'); await s.until(() => sets(s).length === 3, 'its second pause'); await s.until(() => told(s).at(-1) === 'g active' && s.meta().goalStatus === 'paused', 'its yes'); await s.its('tells', 'active'); await (real ? s.orNever(() => sets(s).length > 3) : oneMore(s, 3, true)); const again = sets(s).length - 3; await s.on(); if (s.ran()[1] === TWO) return { again }; await comes(() => sets(s).length === 4, 'the pause in its next turn'); await s.on(); return { again }; });
/** …sets it going, and the message is taken out; one more is typed in the same turn. The copies look at what waits once a minute, not each second, so the message goes while their word is not looked at yet */
const LOOK = ['await until(idle, 1000)', 'await until(idle, 60000)'], takenOut = (file, waitsFor) => wide(async (s) => { await held(s); await s.its('tells', 'active'); await s.until(() => told(s).at(-1) === 'g active', 'their word'); await s.piece(op('remove', s.list()[0].id), m3); await s.until(() => s.rows().length === 1 && s.rows()[0].startsWith('three'), 'three, listed'); if (waitsFor) await s.until(() => sets(s).length === 3, 'its second pause'); else await s.orNever(() => sets(s).length > 2); const pauses = sets(s).length - 1; await s.on(); return { pauses }; })(file);
/** the person takes the goal off, and the program refuses that with a code: it has the goal still, as we paused it */
const refused = wide(async (s, comes) => { await held(s); await s.piece({ type: 'set-goal', goal: '' }); await s.until(() => asks(s, 'clear') === 1, 'that question'); await s.readOn(); await s.on(); await comes(() => sets(s).length === 3, 'its giving back'); if (sets(s).length === 3) await s.on(); return { sets: sets(s) }; }, { NO_CLEAR: '1' });
/** …and presses Stop behind that, while the message waits */
const stopped = wide(async (s) => { await held(s); await s.piece({ type: 'set-goal', goal: '' }); await s.until(() => asks(s, 'clear') === 1, 'that question'); await s.readOn(); await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0 && !s.rows().length, 'its end'); await s.readOn(); return { codes: s.events('wrapper_says').map((r) => r.code), last: told(s).at(-1) }; }, { NO_CLEAR: '1' });
/** the question before a pause is answered «active», and right behind that the person pauses the goal elsewhere */
const asPaused = wide(async (s, comes, real) => { const n = asks(s, 'get'); s.holds(true); await s.piece(...narrower); await s.until(() => asks(s, 'get') > n, 'the question'); await says(s, 'paused'); await oneMore(s, 1, !real); await s.turnEnds(); return behindIt(s, 2, !real); });
/** the question before it is given back is answered «paused», and right behind that it is at its limit */
const asBack = wide(async (s, comes, real) => { await held(s); const n = asks(s, 'get'); s.holds(true); await s.turnEnds(); await s.begins(2); await s.until(() => asks(s, 'get') === n + 2, 'that question, and the one at that turn\'s end'); await says(s, 'usageLimited'); return { ...await behindIt(s, 2, !real), ...await stands(s) }; });
/** the program answers the giving back with another status, and says no word */
const answered = wide(async (s) => { await held(s); await s.on(); await s.until(() => s.meta().goalStatus !== 'paused', 'its yes'); return stands(s); }, { YES_AT: 'usageLimited' });
/** what the person was told */
const codes = (s) => s.events('wrapper_says').map((r) => r.code), ended = async (s) => { await s.readOn(); return { codes: codes(s), sets: sets(s), told: told(s).at(-1), again: told(s).filter((t) => t.endsWith('said again')) }; };
/** somebody else's words on the goal while ours stands (behind «active» the goal is paused anew first); the message runs, its turn ends, and one more is typed. `goes`: it is set going behind the message; where nothing is said of that, by a copy and not by the real one */
const overOurs = (words, goes = null) => wide(async (s, comes, real) => {
  await held(s);
  for (const w of words) { const n = told(s).length; await s.its('tells', w); if (!w.endsWith(':unsaid')) await s.until(() => told(s).length > n, 'their word'); if (w === 'active') { await s.until(() => sets(s).length === 3, 'its second pause'); await filed(s); } }
  const n = sets(s).length; await s.turnEnds();
  const by = await behindIt(s, n, goes ?? !real); return { ...await ended(s), ...by };
});
const declared = overOurs(['active', 'paused']), sameSecond = overOurs(['paused:same'], true), words = overOurs(['paused:words'], false);
/** the goal is paused over ours and no word tells that, and the message is taken out: it is read before ours is given back. `goes`: it is set going all the same */
const unheard = (goes) => wide(async (s) => { await held(s); await s.its('tells', 'paused:unsaid'); const n = asks(s, 'get'); await s.piece(op('remove', s.list()[0].id)); await s.until(() => asks(s, 'get') > n, 'that question'); await filed(s); await oneMore(s, 2, goes); return ended(s); });
/** another client sets it going, and the message is taken out while our second pause is on its way */
const onItsWay = wide(async (s) => { await held(s); s.pausing(true); await s.its('tells', 'active'); await s.until(() => sets(s).length === 3, 'its second pause'); await s.piece(op('remove', s.list()[0].id)); await s.until(() => !s.rows().length, 'an empty list'); await s.readOn(); s.pausing(false); await s.until(() => sets(s).length === 4, 'its giving back'); return ended(s); });
/** …and a message that ends the program's process for itself has paused the goal, and stands there; then the one that waited is taken out. `over`: that act ended first, its message refused and its pause not given back */
const byAKill = (over) => wide(async (s) => { await held(s); await s.its('tells', 'active'); await s.until(() => told(s).at(-1) === 'g active', 'their word'); await s.piece({ ...peer, jump: 'kill', jumpId: 'j1' }); await s.until(() => sets(s).length > 2, 'the pause for that one'); if (over) await s.until(() => sets(s).length === 4, 'its giving back'); await filed(s); await s.piece(op('remove', s.list().find((r) => r.preview.startsWith('two')).id)); await s.until(() => !s.rows().some((r) => r.startsWith('two')), 'the list without it'); return ended(s); }, over ? { REFUSE_ADD: 'theirs', NO_ACTIVE: '1' } : { NO_ADD: 'theirs' });
/** behind the yes to our pause stands the word that the goal is active, as the program booked it before that, and then its own word on our pause */
const booked = (how, goes = true) => wide(async (s) => { await s.piece(...narrower); await s.until(() => sets(s).length === 2, 'its pause'); await s.until(() => told(s).at(-1) === 'g paused', 'its word'); await s.on(); await oneMore(s, 2, goes); if (sets(s).length > 2) await s.on(); return ended(s); }, { BOOKED: how });
/** the goal's giving back is refused, and right before that another client set it going */
const gone = wide(async (s) => { await held(s); await s.on(); await s.until(() => told(s).includes('g active'), 'their word'); return ended(s); }, { NO_ACTIVE: 'theirs' });
/** what hears an answer throws */
const throws = (file, ends) => wide(async (s) => { await s.piece(...narrower); await s.until(() => (ends ? s.ended() : sets(s).length === 2), ends ? 'its end' : 'the pause'); return { sets: sets(s), ended: s.ended() }; })(file);

const OFF = 'goals feature is disabled', OLDER = 'Invalid request: unknown variant `thread/goal/set`, expected one of `initialize`, `thread/start`';
const PLANTED = ['function goalHeard(err, got) {\n', "function goalHeard(err, got) {\n  throw new Error('planted');\n"], BY_ANSWER = "await request('thread/goal/get', { threadId: meta.threadId }, 10000, goalHeard);";
const [pa, paR, bl, blR, ac, acR, cl, clR, st, stR, se, seR, pu, puR, ba, baR, th, thR, ce, ceR, ns, nn, nnR, nnU, ne, neR, neU, ng, nv, nvR, pe, peR, an, anR, anL, fo, foR, ap, apR, ab, abR, aw, awR, tw, twR, to, toR, re, reR, sp, spR, thS, de, deR, deT, un, unR, unL, wa, waR, ki, kiR, ko, koR, sa, wo, woR, bo, boR, bi, go, goR] = await Promise.all([
  paused(DUE), paused(LATER), blocked(DUE), blocked(LATER), active(DUE), active(LATER), cleared(DUE), cleared(LATER), start(DUE), start(LATER), set(DUE), set(LATER),
  pause(DUE), pause(LATER), back(DUE), back(LATER), theirs(DUE), theirs(FOR_GOOD),
  clears(DUE), clears(LATER), notSet(DUE), noNew(DUE), noNew(WRITTEN), noNew(UNTOLD), noEnd(DUE), noEnd(WRITTEN), noEnd(UNTOLD), noGoals(OFF)(DUE), noGoals(OLDER)(DUE), noGoals(OLDER)(dueOf('no-goals-unread', ["if (refused && noGoalCall(refusal)) says('goal-not-there'); else says(", 'says('])), person(DUE), person(FOR_GOOD), anew(DUE), anew(FOR_GOOD), anew(NEXT_TURN), fought(DUE), fought(EACH_TIME),
  asPaused(DUE), asPaused(dueOf('paused-by-the-answer', [`try { ${BY_ANSWER} }`, `let was; try { was = ${BY_ANSWER} }`], ["if (!meta.goal || meta.goalStatus !== 'active') return null;", "if (was?.goal?.status !== 'active') return null;"])),
  asBack(DUE), asBack(dueOf('back-by-the-answer', [`    ${BY_ANSWER}\n    const went`, `    const was = ${BY_ANSWER}\n    const went`], ["      if (!stillOurs(p)) { log('jump kill: the goal changed", "      if (was?.goal?.status !== 'paused') { log('jump kill: the goal changed"])),
  answered(DUE), answered(dueOf('as-asked', ["      return request('thread/goal/set', { threadId: meta.threadId, status: 'active' }, 15000, (e, now) => { if (!e) goalIs({ goalStatus: now?.goal?.status || 'active' });", "      return request('thread/goal/set', { threadId: meta.threadId, status: 'active' }, 15000, (e, now) => { if (!e) goalIs({ goalStatus: 'active' });"])),
  throws(dueOf('throws', PLANTED), false), throws(dueOf('throws-out', PLANTED, ['const heard = (err, value) => { if (over) try { over(err, value); } catch (e) { ', 'const heard = (err, value) => { if (over) over(err, value); if (0) { const e = null; ']), true),
  takenOut(dueOf('a-long-look', LOOK), true), takenOut(dueOf('a-long-look-tried', LOOK, ['if (goalPaused) goalTried = -1; ', '']), false), refused(DUE), refused(WRITTEN), stopped(DUE), stopped(WRITTEN),
  theirs(dueOf('said-unread', ["if (goalTold && meta.goalStatus === 'paused' && ", 'if (goalTold && '])), declared(DUE), declared(BY_COUNT), overOurs(['active', 'paused'], false)(dueOf('said-each-time', ['if (goalTold < 2 && ', 'if ('])), unheard(false)(DUE), unheard(true)(BY_COUNT), unheard(false)(dueOf('back-unsaid', ['else if (!active) goalEnds();', ''])),
  onItsWay(DUE), onItsWay(dueOf('said-for-none', ['if (goalTold < 2 && apartRows().length) {', 'if (goalTold < 2) {'])), byAKill(false)(dueOf('a-long-look', LOOK)), byAKill(false)(dueOf('a-long-look-kill', LOOK, [' && !killHolds()) goalSaid(', ') goalSaid('])),
  byAKill(true)(dueOf('a-long-look', LOOK)), byAKill(true)(dueOf('a-long-look-over', LOOK, ['  if (entry.paused) entry.paused.over = true;\n', ''])), sameSecond(DUE),
  words(DUE), words(dueOf('left-unsaid', ['if (!goalReturns) goalEnds(); return; }', 'return; }'])), booked('turn')(DUE), booked('turn', false)(dueOf('older-taken', ['    if (goalOlder(params)) return;\n', ''])), booked('no turn', false)(DUE),
  gone(DUE), gone(dueOf('stuck-unread', ['if (stillOurs(p) && !entry.kept) entry.goalStuck = true;', 'if (!entry.kept) entry.goalStuck = true;'])),
]);
over(ok);

const of = (r) => [r.file, r.told];
console.log('① what is typed behind it');
ok(is(pa.ran, [GOAL, GOAL, TWO]) && pa.stood === 'g paused' && is(of(pa), ['g paused', 'g paused']), 'another client pauses the goal, and the wrapper reads that right behind the older answer that it is active: once the turn that runs is over none is due, and what was typed for another mode begins at once', show(pa));
ok(paR.stood === 'g active' && !paR.threw, 'RED (each answer heard a step after its line): the goal counts as active', show(paR));
ok(is(bl.ran, [GOAL, TWO]) && is(of(bl), ['g blocked', 'g blocked']), 'a turn of the goal fails, and the word that it is blocked stands behind that older answer and one on the program\'s queue: the wait ends as that queue was read', show(bl));
ok(is(blR.ran, [GOAL]) && !blR.threw && is(of(blR), ['g active', 'g active']), 'RED: the message waits for a turn that does not come, and the goal is shown as running', show(blR));

console.log('② what the wrapper\'s file and the hub are left with');
ok(is(of(ac), ['g active', 'g active']) && is(of(acR), ['g paused', 'g paused']), 'the other way round, a goal that was paused and goes on again: active; RED: paused, and a later start of the conversation would be judged by that', show([ac, acR]));
ok(is(of(cl), ['none null', 'none']) && clR.told === 'g active', 'a goal that was cleared meanwhile is gone; RED: the hub is told of it again, though nobody has it', show([cl, clR]));
ok(is(of(st), ['g paused', 'g paused']) && is(of(stR), ['g active', 'g active']), 'a conversation that is taken up again: the program\'s word right behind its answer to the first question stands; RED: the answer', show([st, stR]));
ok(is(of(se), ['g usageLimited', 'g usageLimited']) && seR.file === 'g active', 'a goal that is set, and is at its limit at once; RED: active', show([se, seR]));

ok(is(of(ce), ['h paused', 'h paused']) && ceR.file === 'none paused', 'a goal that is cleared, and another one that another client set right behind the yes to that: it is there; RED: none', show([ce, ceR]));
ok(is(of(ns), ['g paused', 'g paused, said again']), 'a goal that the program refuses, and its word right behind that on the one it has: that one stands, as the word says', show(ns));
ok(is(of(nn), ['g active', 'g active, said again']) && is(nn.said, ['goal-unchanged: refused: not this goal']), 'one that it refuses and says no more: the goal it has stays in the wrapper\'s file, the hub, which had said the new one set, is told it again, and the person that it was refused, in the program\'s own words', show(nn));
ok(nnR.file === 'h active' && nnR.told === 'h active, said again' && is(of(nnU), ['g active', undefined]) && is(nnU.said, []), 'RED (the refused words are written down): the file and the hub have a goal that nobody has; RED (not said): the hub is told nothing, and nobody reads that it was refused', show([nnR, nnU]));
ok(is(of(ne), ['g active', 'g active, said again']) && is(ne.said, ['goal-unchanged: refused: not now']), 'a goal that is cleared, and the program refuses that: it stands, and it is said', show(ne));
ok(neR.file === 'none active' && neR.told === 'none' && is(neU.said, []) && neU.told === undefined, 'RED (written down): it is gone from the file and at the hub, and runs on; RED (not said): not a word', show([neR, neU]));
ok(ng.file.startsWith('none ') && ng.told === 'none' && is(ng.said, [`goal-unchanged: refused: ${OFF}`]) && nv.file.startsWith('none ') && nv.told === 'none' && is(nv.said, ['goal-not-there']), 'a program whose goals are switched off says so itself; one that is older than goals are is told as that, not with the list of all it knows, and no goal stands at the hub', show([ng, nv]));
ok(is(nvR.said, [`goal-unchanged: refused: ${OLDER}`]), 'RED (not told apart): that list', show(nvR));

console.log('③ the pause for what waits');
ok(is(pu.ran, [GOAL, TWO]), 'the turn that runs ends right behind the program\'s yes to the pause: none is due any more, and the message begins', show(pu));
ok(is(puR.ran, [GOAL]) && !puR.threw, 'RED: the goal still counts as active at that end, and the message waits', show(puR));
ok(is(ba.ran, [GOAL, TWO]) && is(of(ba), ['g paused', 'g paused']) && baR.file === 'g active', 'the goal is set going again behind that message, and another client pauses it right behind the yes to that: paused; RED: active in the wrapper\'s file', show([ba, baR]));
ok(is(th.codes, ['goal-waits']) && is(th.again, []) && !th.left, 'another client set the goal going again meanwhile: the wrapper\'s file says no more that it is paused for what waits, and a Stop does not say that it is left so, to the person or to the hub', show(th));
ok(thR.left && is(thS.codes, ['goal-waits', 'goal-left-paused']) && is(thS.again, ['g paused, said again']), 'RED (that pause still counts as ours): the file says so; RED (how the goal stands is not looked at): the person and the hub are told so', show([thR, thS]));

console.log('④ whose pause it is');
ok(is(pe.ran, [GOAL, TWO, THREE]) && is(pe.sets, ['active', 'paused']), 'the goal is paused for a message that waits, another client sets it going, and the person pauses it there: once that message has run the goal stands still, and what is typed next begins', show(pe));
ok(is(peR.ran, [GOAL, TWO, ON]) && is(peR.sets, ['active', 'paused', 'active']), 'RED (a pause of ours is ours for good): it is set going over the person\'s pause, and a turn of it is paid for', show(peR));
ok(is(an.ran, [GOAL, TWO, ON]) && is(an.sets, ['active', 'paused', 'paused', 'active']), 'another client sets it going and leaves it so: it is paused anew in the turn that runs, the message is next, and then the goal goes on', show(an));
ok(is(anR.ran, [GOAL, ON]) && is(anL.ran, [GOAL, ON]), 'RED (that pause still counts as ours; and, paused anew at its next turn alone): that turn goes before the message', show([anR, anL]));
ok(is(fo.ran, [GOAL, ON, TWO]) && fo.again === 0 && is(foR.ran, [GOAL, TWO]) && foR.again === 1, 'a client that sets it going each time is not fought over: once more in a turn, then in the goal\'s next one; RED: again in the same turn', show([fo, foR]));
ok(is(ap.sets, ['active']) && is(ap.ran, [GOAL, TWO, THREE]), 'the person pauses it right behind the program\'s older answer that it is active: no pause of ours is asked for, and none is given back', show(ap));
ok(is(apR.sets, ['active', 'paused', 'active']) && is(apR.ran, [GOAL, TWO, ON]), 'RED (decided by the answer): ours goes over the person\'s, and is given back', show(apR));
ok(is(ab.sets, ['active', 'paused']) && is(ab.ran, [GOAL, TWO, THREE]) && is(of(ab), ['g usageLimited', 'g usageLimited']), 'it is at its limit right behind the older answer that it is paused: it is not set going', show(ab));
ok(is(abR.sets, ['active', 'paused', 'active']) && is(abR.ran, [GOAL, TWO, ON]), 'RED (decided by the answer): it is', show(abR));
ok(aw.file === 'g usageLimited' && awR.file === 'g active', 'the yes to that names another status: that one stands; RED: the one that was asked for', show([aw, awR]));
ok(is(tw.sets, ['active', 'paused']) && !tw.ended && is(twR.sets, ['active']) && twR.ended, 'what hears an answer throws: the answer\'s promise ends all the same, and the wrapper goes on; RED (not caught): it ends', show([tw, twR]));

ok(is(to.ran, [GOAL, THREE]) && to.pauses === 2 && is(toR.ran, [GOAL, ON]) && toR.pauses === 1, 'the message is taken out behind that word, and one more is typed in the same turn: the goal is paused anew for it; RED (it counts as tried): the goal\'s next turn goes first', show([to, toR]));
ok(is(re.sets, ['active', 'paused', 'active']) && is(re.ran, [GOAL, TWO, ON]), 'the person takes the goal off, and the program refuses that: it has it still, paused by us, and it goes on behind the message', show(re));
ok(is(reR.sets, ['active', 'paused']) && is(reR.ran, [GOAL, TWO]), 'RED (the refused words count as the program\'s): our pause is let go, and the goal stands still for good', show(reR));
ok(is(sp.codes, ['goal-waits', 'goal-unchanged', 'goal-left-paused']) && sp.last.startsWith('g paused') && is(spR.codes, ['goal-waits', 'goal-unchanged']), 'and where a Stop comes instead, the person is told that it is left paused, and the hub that it is there; RED (the refused words are written down): nobody is told', show([sp, spR]));

const LEFT_SO = ['goal-waits', 'goal-left-paused'];
ok(is(de.sets, ['active', 'paused', 'paused']) && is(de.ran, [GOAL, TWO, THREE]) && is(de.codes, LEFT_SO), 'another client sets it going, it is paused anew, and then the person pauses it as well: that pause stands behind the message. The person is told once that the goal waits, and at the end that it is left paused', show(de));
ok(is(deR.sets, ['active', 'paused', 'paused', 'active']) && is(deR.ran, [GOAL, TWO, ON]), 'RED (not read off when it was set): it is set going over the person\'s pause', show(deR));
ok(is(deT.codes, ['goal-waits', ...LEFT_SO]), 'RED (said with each pause): the same sentence twice in one turn', show(deT.codes));
ok(is(un.sets, ['active', 'paused']) && is(un.codes, LEFT_SO), 'a pause over ours of which no word comes, as another process sets it: it is read before ours is given back, and stands, and the person is told', show(un));
ok(is(unR.sets, ['active', 'paused', 'active']) && is(unL.sets, ['active', 'paused']) && is(unL.codes, ['goal-waits']), 'RED (not read off when it was set): undone; RED (nothing said there): the last word is that it goes on by itself', show([unR, unL]));
ok(is(wa.sets, ['active', 'paused', 'paused', 'active']) && is(wa.codes, ['goal-waits']) && is(waR.codes, ['goal-waits', 'goal-waits']), 'the message is taken out while our second pause is on its way: the goal goes on, and nothing more is said; RED: the goal is said to wait for a message that is gone', show([wa, waR]));
ok(is(ki.codes, ['goal-waits']) && is(ki.sets, ['active', 'paused', 'paused']) && is(kiR.codes, LEFT_SO), 'the pause that stands is a kill\'s whose act is not over, and gives it back itself: nothing is said of it; RED: the person reads that it stays paused', show([ki, kiR]));
ok(is(ko.codes, LEFT_SO) && is(ko.sets, ['active', 'paused', 'paused', 'active']) && ko.told === 'g paused, said again' && is(koR.codes, ['goal-waits']), 'that act is over and could not give it back: the goal is said to be left paused; RED (it counts as the kill\'s for good): the last word of the wait is that it goes on by itself', show([ko, koR]));
ok(is(sa.sets, ['active', 'paused', 'active']) && is(sa.ran, [GOAL, TWO, ON]), 'NOT TOLD APART, and named so: a pause set over ours in the very second of ours; the goal goes on behind the message', show(sa));
ok(is(wo.sets, ['active', 'paused']) && is(wo.codes, LEFT_SO) && is(wo.again, ['h paused, said again']), 'another client gives the goal other words while ours stands, and leaves it paused: it is not set going, and the person is told that it is left paused', show(wo));
ok(is(woR.sets, ['active', 'paused']) && is(woR.codes, ['goal-waits']), 'RED: the last word is that it goes on by itself, and it stands still for good', show(woR));
ok(is(bo.sets, ['active', 'paused', 'active']) && is(bo.ran, [GOAL, TWO, ON]) && is(bo.codes, ['goal-waits']), 'behind the yes to our pause stands an older word, booked before it for the turn that runs: the pause is ours still, and the goal goes on behind the message', show(bo));
ok(is(boR.sets, ['active', 'paused']) && is(boR.ran, [GOAL, TWO]), 'RED (taken as news): our pause is let go for nothing, and the goal stands still', show(boR));
ok(is(bi.sets, ['active', 'paused']) && is(bi.ran, [GOAL, TWO]) && is(bi.codes, ['goal-left-paused']), 'NOT TOLD APART: such a word that names no turn. The goal is left paused then, and that is said', show(bi));
ok(is(go.codes, ['goal-waits']) && go.told === 'g active' && is(goR.codes, ['goal-waits', 'goal-not-resumed']), 'the giving back is refused, and another client set the goal going right before that: it is not said to be stuck; RED: it is, while it runs', show([go, goR]));

console.log('⑤ one writer');
/** every line but the writer's own that writes one of the goal's fields, or many fields of that object at once; every call of the writer that stands neither at the program's word nor INSIDE what hears an answer at its own line (the function they share, `goalHeard`, or the question's own), or that is put off there; and the questions about the goal, by whether their answer is heard there */
const census = (src) => {
  const own = src.split('\n').filter((l) => l.startsWith('const goalIs = (now) => { ')), out = own.length === 1 ? [] : [`the writer stands ${own.length} times`];
  for (const l of src.split('\n')) if (l !== own[0] && /\bmeta\.goal\w*\s*(?:=(?!=)|\+=|\?\?=|\|\|=|\+\+)|\bdelete meta\.goal|\bObject\.assign\(meta\b|\bmeta\[|\bmeta\.goal\w*\s*[,}\]][^=]*=\s/.test(l) && !/^\s*(?:\*|\/\/|\/\*)/.test(l)) out.push(`by itself: ${l.trim().slice(0, 90)}`);
  /** where the block or the expression that begins at `i` ends: by its brackets */
  const till = (i) => { let deep = 0; for (let k = i; k < src.length; k++) { if ('([{'.includes(src[k])) deep++; else if (')]}'.includes(src[k])) { if (--deep < 0) return k; if (!deep && src[i] === '{') return k + 1; } } return src.length; };
  const asks = [...src.matchAll(/request\('thread\/goal\/(\w+)', \{[^\n]*?\}, \d+(, goalHeard\)|, \((?:\w+(?:, \w+)?)\) => )?/g)].map((m) => ({ what: m[1], from: m.index + m[0].length, to: !m[2] ? 0 : m[2].endsWith(')') ? m.index + m[0].length : till(m.index + m[0].length) })), shared = [...src.matchAll(/\nfunction goalHeard\(err, got\) \{/g)].map((m) => ({ from: m.index, to: src.indexOf('\n}\n', m.index) })), words = [...src.matchAll(/\n {2}if \(method === 'thread\/goal\/\w+'\) \{/g)].map((m) => ({ from: m.index, to: src.indexOf('\n  }\n', m.index) }));
  const at = { word: 0, answer: 0, shared: 0, none: 0 }, putOff = (a) => /\bawait\b|\.then\(|\bset(?:Timeout|Immediate)\(|\bqueueMicrotask\(|\bnextTick\(/.test(src.slice(a.from, a.to)), within = (all, i) => all.some((a) => i >= a.from && i < a.to);
  for (const { index: i } of src.matchAll(/\bgoalIs\(/g)) {
    const line = src.slice(src.lastIndexOf('\n', i) + 1, src.indexOf('\n', i)).trim();
    if ([...asks, ...shared].some((a) => i >= a.from && i < a.to && putOff(a))) out.push(`put off: ${line.slice(0, 90)}`); else if (within(words, i)) at.word++; else if (within(asks, i)) at.answer++; else if (within(shared, i)) at.shared++; else if (line === 'goalIs({ goal: msg.goal || null });') at.none++;   // a goal picked before there is a conversation to ask: no program has said anything
    else out.push(`at no line of the program's: ${line.slice(0, 90)}`);
  }
  return { out, at, asks: asks.map((a) => a.what + (a.to ? '' : ', read alone')).sort() };
};
const SRC = fs.readFileSync(REAL, 'utf8'), now = census(SRC), plant = (from, to) => { if (SRC.split(from).length !== 2) throw new Error(`stands ${SRC.split(from).length - 1} times: ${from}`); return census(SRC.replace(from, () => to)); };
ok(!now.out.length && is(now.at, { word: 2, answer: 8, shared: 1, none: 1 }), 'the goal\'s fields have one writer, and it is called at the program\'s word or in what hears an answer at its own line', show(now));
ok(is(now.asks, ['clear', 'get', 'get', 'get', 'get', 'get', 'get', 'get', 'set', 'set', 'set', 'set']), 'every question about the goal is known, and each is heard at its answer\'s line: none is read alone', show(now.asks));
const YES = '15000, (e, now) => { if (!e) { goalAt = goalTimes(now?.goal).goalAt || goalAt; goalIs({ goalStatus: now?.goal?.status || \'paused\' }); if (meta.goalStatus === \'paused\') at = pausesOver; } });', reds = [plant('    goalOver();\n    scheduleMeta();', '    meta.goalStatus = null;\n    scheduleMeta();'), plant('    goalOver();\n    scheduleMeta();', '    Object.assign(meta, { goalStatus: null });\n    scheduleMeta();'), plant(YES, '15000).then(() => goalIs({ goalStatus: \'paused\' }));'), plant(YES, `${YES}\n  goalIs({ goalStatus: 'paused' });`), plant(YES, '15000, (e) => Promise.resolve().then(() => { if (!e) goalIs({ goalStatus: \'paused\' }); }));')];
ok(reds.every((r) => r.out.length === 1) && reds[2].asks.includes('set, read alone') && reds[4].out[0].startsWith('put off: '), 'RED: a line that writes one of them by itself, one that writes any field, a yes that is heard in the step its promise begins, a call behind the `await`, and one that is put off inside what hears the answer, are each named', show(reds.map((r) => r.out)));
report();
