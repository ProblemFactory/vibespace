#!/usr/bin/env node
// WHAT THE PROGRAM SAYS OF ITS GOAL STANDS IN THE ORDER IT SAID IT (row B-0f81; data/bin/codex-chat-wrapper.js, `goalIs`). The wrapper asks for the goal at each turn's end, and what an answer's promise
// begins runs behind every line that came in the same piece: so an older answer was written over the word behind it, in the wrapper's file and in what the hub is told. The REAL wrapper over a stand-in program
// that puts an answer and its word behind it into ONE piece (scripts/lib/codex-waits-world.mjs); each scene is held by hand, no clock decides it. The wait for a turn that is due: test-codex-waits-its-mode ⑥
//   ① what is typed behind it: a goal that another client paused, or that a failed turn left blocked, begins no turn, and nothing waits for one
//   ② what the wrapper's file and the hub are left with: an active goal, one that was cleared, the reading at the start, a goal that is set
//   ③ the pause that is made for what waits, and its giving back: a turn that ends right behind the program's yes; a goal that another client set going again is not said to be paused
//   ④ one writer of the goal's fields, called at the program's word or at an answer's own line: a census over the file
// One red copy for ① to ③: each answer is heard a step after its line, as it was. The last leg of ③ has its own.
import './scratch.mjs';
import fs from 'node:fs';
import { checker } from './lib/check.mjs';
import { waitsWorld } from './lib/codex-waits-world.mjs';

const { ok, report } = checker();
const { REAL, DUE, dueOf, scene, goal, m2, mode, RO, WIDE, show, is, over } = await waitsWorld('codex-goal-order');

const LATER = dueOf('a-step-later', ['        if (over) over(null, value);\n        resolve(value);\n', '        resolve(value); if (over) Promise.resolve().then(() => over(null, value));\n']);
const narrower = [mode('read-only'), m2], asks = (s, what) => s.asked(`thread/goal/${what}`).length, lists = (s) => s.asked('thread/queue/list').length;
/** what the hub was told of the goal, in the order it was told */
const told = (s) => s.all().filter((e) => e.type === 'goal_updated' || e.type === 'goal_cleared').map((e) => (e.type === 'goal_cleared' ? 'none' : `${e.goal.objective} ${e.goal.status}${e.unchanged ? ', said again' : ''}`));
/** the wrapper's file, once it says what was read behind all that came before: a name given now */
const filed = async (s) => { await s.piece({ type: 'set-thread-name', name: 'behind it' }); await s.until(() => { try { return s.meta().threadName === 'behind it'; } catch { return false; } }, 'its file'); return s.meta(); };
/** …and what it says of the goal, and what the hub was told last */
const stands = async (s) => { const m = await filed(s); return { file: m.goal ? `${m.goal} ${m.goalStatus}` : `none ${m.goalStatus}`, told: told(s).at(-1) }; };
const waits = (s, text) => { try { return s.meta().left.items.some((i) => i.text === text); } catch { return false; } };
/** a goal's turn runs in the widest mode */
const wide = (play, env = {}) => (file) => scene(file, { mode: 'yolo', env }, async (s) => { await s.piece(goal); await s.begins(1); return (await play(s, (is, what) => (file === DUE ? s.until(is, what) : s.orNever(is)))) || {}; });   // what is to come: the real one is waited for, a copy is given a moment
/** the question about the goal, asked as the turn ends, is out: `ends` ends it */
const asked = async (s, ends) => { const n = asks(s, 'get'); s.holds(true); await ends(); await s.until(() => asks(s, 'get') > n, 'the question about the goal'); };
/** …it is answered as things stood then, and the word that the goal is `to` stands behind that in the same piece */
const says = async (s, to) => { await s.its('tells', to); s.holds(false); };

/** a Stop; the goal's next turn has begun and is not said yet; another client pauses the goal; that turn runs and ends, and none comes behind it */
const paused = wide(async (s, comes) => {
  s.unsaid(true); await asked(s, async () => { await s.piece({ type: 'interrupt' }); await s.until(() => s.ran().length === 2); }); await says(s, 'paused');
  await s.piece(...narrower); await s.until(() => waits(s, 'two'), 'two, held'); s.unsaid(false); await s.until(() => s.events('task_started').length > 1 && s.rows().length === 1, 'two, listed');
  await s.turnEnds(); await comes(() => s.ran().length === 3, 'two, begun'); return stands(s);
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
/** the goal is paused for a message that waits, and another client sets it going again; then a Stop */
const theirs = wide(async (s) => { await s.piece(...narrower); await s.until(() => s.events('wrapper_says').some((r) => r.code === 'goal-waits'), 'the goal\'s pause'); await s.its('tells', 'active'); await s.until(() => told(s).at(-1) === 'g active', 'their word'); const left = (await filed(s)).left.goal === true; await s.piece({ type: 'interrupt' }); await s.until(() => s.events('turn_aborted').length > 0 && !s.rows().length, 'its end'); await s.readOn(); return { codes: s.events('wrapper_says').map((r) => r.code), again: told(s).filter((t) => t.endsWith('said again')), left }; });

const [pa, paR, bl, blR, ac, acR, cl, clR, st, stR, se, seR, pu, puR, ba, baR, th, thR] = await Promise.all([
  paused(DUE), paused(LATER), blocked(DUE), blocked(LATER), active(DUE), active(LATER), cleared(DUE), cleared(LATER), start(DUE), start(LATER), set(DUE), set(LATER),
  pause(DUE), pause(LATER), back(DUE), back(LATER), theirs(DUE), theirs(dueOf('said-all-the-same', ["const pausedStill = () => meta.goalStatus === 'paused';", 'const pausedStill = () => true;'])),
]);
over(ok);

const GOAL = `the goal: ${WIDE}`, TWO = `two: ${RO}`, of = (r) => [r.file, r.told];
console.log('① what is typed behind it');
ok(is(pa.ran, [GOAL, GOAL, TWO]) && is(of(pa), ['g paused', 'g paused']), 'another client pauses the goal, and the wrapper reads that right behind the older answer that it is active: once the turn that runs is over none is due, and what was typed for another mode begins at once', show(pa));
ok(is(paR.ran, [GOAL, GOAL]) && !paR.threw, 'RED (each answer heard a step after its line): the goal counts as active, and the message waits for a turn that does not come', show(paR));
ok(is(bl.ran, [GOAL, TWO]) && is(of(bl), ['g blocked', 'g blocked']), 'a turn of the goal fails, and the word that it is blocked stands behind that older answer and one on the program\'s queue: the wait ends as that queue was read', show(bl));
ok(is(blR.ran, [GOAL]) && !blR.threw && is(of(blR), ['g active', 'g active']), 'RED: it goes on, and the goal is shown as running', show(blR));

console.log('② what the wrapper\'s file and the hub are left with');
ok(is(of(ac), ['g active', 'g active']) && is(of(acR), ['g paused', 'g paused']), 'the other way round, a goal that was paused and goes on again: active; RED: paused, and a later start of the conversation would be judged by that', show([ac, acR]));
ok(is(of(cl), ['none null', 'none']) && clR.told === 'g active', 'a goal that was cleared meanwhile is gone; RED: the hub is told of it again, though nobody has it', show([cl, clR]));
ok(is(of(st), ['g paused', 'g paused']) && is(of(stR), ['g active', 'g active']), 'a conversation that is taken up again: the program\'s word right behind its answer to the first question stands; RED: the answer', show([st, stR]));
ok(is(of(se), ['g usageLimited', 'g usageLimited']) && seR.file === 'g active', 'a goal that is set, and is at its limit at once; RED: active', show([se, seR]));

console.log('③ the pause for what waits');
ok(is(pu.ran, [GOAL, TWO]), 'the turn that runs ends right behind the program\'s yes to the pause: none is due any more, and the message begins', show(pu));
ok(is(puR.ran, [GOAL]) && !puR.threw, 'RED: the goal still counts as active at that end, and the message waits', show(puR));
ok(is(ba.ran, [GOAL, TWO]) && is(of(ba), ['g paused', 'g paused']) && baR.file === 'g active', 'the goal is set going again behind that message, and another client pauses it right behind the yes to that: paused; RED: active in the wrapper\'s file', show([ba, baR]));
ok(is(th.codes, ['goal-waits']) && is(th.again, []) && !th.left, 'another client set the goal going again meanwhile: the wrapper\'s file says no more that it is paused for what waits, and a Stop does not say that it is left so, to the person or to the hub', show(th));
ok(is(thR.codes, ['goal-waits', 'goal-left-paused']) && is(thR.again, ['g paused, said again']) && thR.left, 'RED (not looked at again): all three are told so', show(thR));

console.log('④ one writer');
/** every line but the writer's own that writes one of the goal's fields, or many fields of that object at once; every call of the writer that stands neither at the program's word nor INSIDE what hears an answer at its own line; and the questions about the goal, by whether their answer is heard there */
const census = (src) => {
  const own = src.split('\n').filter((l) => l.startsWith('const goalIs = (now) => { ')), out = own.length === 1 ? [] : [`the writer stands ${own.length} times`];
  for (const l of src.split('\n')) if (l !== own[0] && /\bmeta\.goal\w*\s*(?:=(?!=)|\+=|\?\?=|\|\|=|\+\+)|\bdelete meta\.goal|\bObject\.assign\(meta\b|\bmeta\[|\bmeta\.goal\w*\s*[,}\]][^=]*=\s/.test(l) && !/^\s*(?:\*|\/\/|\/\*)/.test(l)) out.push(`by itself: ${l.trim().slice(0, 90)}`);
  /** where the block or the expression that begins at `i` ends: by its brackets */
  const till = (i) => { let deep = 0; for (let k = i; k < src.length; k++) { if ('([{'.includes(src[k])) deep++; else if (')]}'.includes(src[k])) { if (--deep < 0) return k; if (!deep && src[i] === '{') return k + 1; } } return src.length; };
  const asks = [...src.matchAll(/request\('thread\/goal\/(\w+)', \{[^\n]*?\}, \d+(, \((?:\w+(?:, \w+)?)\) => )?/g)].map((m) => ({ what: m[1], from: m.index + m[0].length, to: m[2] ? till(m.index + m[0].length) : 0 })), words = [...src.matchAll(/\n {2}if \(method === 'thread\/goal\/\w+'\) \{/g)].map((m) => ({ from: m.index, to: src.indexOf('\n  }\n', m.index) }));
  const at = { word: 0, answer: 0, none: 0 }, within = (all, i) => all.some((a) => i >= a.from && i < a.to);
  for (const { index: i } of src.matchAll(/\bgoalIs\(/g)) {
    const line = src.slice(src.lastIndexOf('\n', i) + 1, src.indexOf('\n', i)).trim();
    if (within(words, i)) at.word++; else if (within(asks, i)) at.answer++; else if (line === 'goalIs({ goal: msg.goal || null });') at.none++;   // a goal picked before there is a conversation to ask: no program has said anything
    else out.push(`at no line of the program's: ${line.slice(0, 90)}`);
  }
  return { out, at, asks: asks.map((a) => a.what + (a.to ? '' : ', read alone')).sort() };
};
const SRC = fs.readFileSync(REAL, 'utf8'), now = census(SRC), plant = (from, to) => { if (SRC.split(from).length !== 2) throw new Error(`stands ${SRC.split(from).length - 1} times: ${from}`); return census(SRC.replace(from, () => to)); };
ok(!now.out.length && is(now.at, { word: 2, answer: 9, none: 1 }), 'the goal\'s fields have one writer, and it is called at the program\'s word or in what hears an answer at its own line', show(now));
ok(is(now.asks, ['clear', 'get', 'get', 'get', 'get, read alone', 'get, read alone', 'set', 'set', 'set']), 'every question about the goal is known: two are read to decide a pause and its giving back, and write nothing; the yes to each change is heard at its line', show(now.asks));
const YES = '15000, (e) => { if (!e) goalIs({ goalStatus: \'paused\' }); });', reds = [plant('    goalOver();\n    scheduleMeta();', '    meta.goalStatus = null;\n    scheduleMeta();'), plant('    goalOver();\n    scheduleMeta();', '    Object.assign(meta, { goalStatus: null });\n    scheduleMeta();'), plant(YES, '15000).then(() => goalIs({ goalStatus: \'paused\' }));'), plant(YES, `${YES}\n  goalIs({ goalStatus: 'paused' });`)];
ok(reds.every((r) => r.out.length === 1) && reds[2].asks.includes('set, read alone'), 'RED: a line that writes one of them by itself, one that writes any field, a yes that is heard in the step its promise begins, and a call behind the `await`, are each named', show(reds.map((r) => r.out)));
report();
