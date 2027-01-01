#!/usr/bin/env node
// test-team-tasks — THE TASKS OF A TEAM ON ITS PAGE (row B-5418; the owner's word of 2026-12-29: the task is the main line of a team), without a browser: src/lib/team-tasks-model.js over the very lists that src/team-task-book.js makes, and the words of the page
//   ① where a task lies, by what the hub says and what the page knows (a question, a stopped member, one that nobody but the person checks) · ② each once, under one head, in the order of who has to do something · ③ what one has in hand · ④ the life of a task, out of the book's own lines · ⑤ the day ends at the reader's midnight · ⑥ every refusal that a press of the person's can meet has words
// Run: node scripts/test-team-tasks.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs'; import { mutantCopies } from './mutant-copy.mjs'; import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), F = 'src/lib/team-tasks-model.js', { ok, report } = checker(), J = JSON.stringify, MK = mutantCopies('team-tasks', REPO), href = (f) => pathToFileURL(f).href, text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const M = await import(href(path.join(REPO, F))), BOOK = require('../src/team-task-book.js'), red = async (from, to, name) => import(href(MK.write(F, anchored(text(F), from, to, name), name, { esm: true })));
const MIN = 60e3, H = 60 * MIN, T0 = Date.parse('2026-12-30T12:00:00Z'), L = 'claude:lead', A = 'claude:a', B = 'claude:b', C = 'claude:c', names = { [L]: 'Lead', [A]: 'Cook', [B]: 'Pilot', [C]: 'Mate' }, called = (k) => names[k] || '';
/** a book out of its lines, as the hub reads them: [minutes, did, task, by, more] → what GET …/tasks and …/tasks/:task answer */
const book = (lines, team = { lead: L, here: [L, A, B, C], opened: () => false }) => { const b = BOOK.fold(lines.map(([m, did, t, by, more = {}], i) => ({ n: i + 1, at: T0 + m * MIN, t, did, by, name: called(by), ...(more.to ? { toName: called(more.to) } : {}), ...more }))); return { b, list: { ok: true, lead: L, tasks: BOOK.open(b).map((x) => BOOK.rowOf(x, team, called)), days: BOOK.daysOf(b, 'UTC').map((d) => ({ day: d.day, n: d.tasks.length })) }, one: (id) => BOOK.wholeOf(b.tasks.get(id), team, called) }; };
const at = (d, id) => d.tasks.find((x) => x.id === id) || null;

const { b, list, one } = book([
  [0, 'made', '1', L, { text: 'Chart the coast' }], [0, 'given', '1', L, { to: A }], [0, 'begun', '1', L, { to: A }],
  [1, 'made', '2', L, { text: 'Count the ropes' }], [1, 'given', '2', L, { to: B }], [1, 'begun', '2', L, { to: B }], [30, 'in', '2', B, { text: 'forty of them' }],
  [2, 'made', '3', L, { text: 'Paint the hull' }], [3, 'made', '4', L, { text: 'Mend the sail' }], [3, 'given', '4', L, { to: A }],
  [4, 'made', '5', L, { text: 'Order tar' }], [4, 'later', '5', L, { till: 'spring' }],
  [5, 'made', '6', 'you', { text: 'Write the log' }], [5, 'given', '6', 'you', { to: L }], [5, 'begun', '6', 'you', { to: L }], [20, 'in', '6', L, { text: 'written' }],
  [6, 'made', '7', L, { text: 'Oil the winch' }], [6, 'given', '7', L, { to: C }], [6, 'begun', '7', L, { to: C }], [40, 'left', '7', L, { to: C }],
  [7, 'made', '8', L, { text: 'Sweep the deck' }], [7, 'given', '8', L, { to: B }], [90, 'begun', '8', L, { to: B }],
  [8, 'made', '9', L, { text: 'Tie the knot' }], [8, 'given', '9', L, { to: C }], [8, 'begun', '9', L, { to: C }], [9, 'in', '9', C, { text: 'tied' }], [10, 'taken', '9', L, { text: 'good' }],
]);

console.log('① where each lies');
{
  const s = (live, MM = M) => MM.standing(list, live), where = (d) => Object.fromEntries(d.tasks.map((x) => [x.id, x.state])), d = s({});
  ok(J(where(d)) === J({ 1: 'work', 2: 'waits', 3: 'none', 4: 'none', 5: 'later', 6: 'you', 7: 'left', 8: 'work' }) && at(d, '6').judge && !at(d, '2').judge, 'as the hub has it; one that was put off stands apart; one that whoever leads made itself is checked by nobody but the person, and waits for them', where(d));
  const q = (key, t = 'which one?', since = T0 + 5) => ({ key, name: called(key), text: t, since }), asks = s({ asks: [q(A), q(C, 'and now?')] });
  ok(at(asks, '1').state === 'you' && at(asks, '1').since === T0 + 5 && at(asks, '1').asks[0].text === 'which one?' && J(asks.tasks.filter((x) => x.free).map((x) => [x.name, x.state, x.by[0].name])) === J([['and now?', 'you', 'Mate']]), 'a question of whoever has one in hand makes that one wait for the person, since it was asked; of one that has none it is a line of its own', where(asks));
  const still = s({ stopped: new Map([[B, T0 + 99]]) }); ok(at(still, '8').state === 'stopped' && at(still, '8').since === T0 + 99 && at(still, '2').state === 'waits' && at(still, '1').state === 'work', 'the task of one that is stopped is not in work, and stands still since that one stopped; what it handed in waits all the same', where(still));
  const both = s({ stopped: new Map([[A, T0 + 99]]), asks: [q(A)] }); ok(at(both, '1').state === 'you', 'of one that is stopped and asked, it is the question that counts');
  ok(list.tasks.find((x) => x.id === '1').state === 'work' && !('asks' in list.tasks[0]), 'the hub\'s own list is not written in');
  { const R = await red("x.state === 'waits' && x.waits && x.waits.you ? 'you' : x.state,", 'x.state,', 'judged-by-nobody'); ok(at(s({}, R), '6').state === 'waits', 'RED (the hub\'s word alone): what only the person can check lies under «the team\'s own check», folded'); }
  { const R = await red('if (mine.length === 1) mine[0].asks.push(a); else ', '', 'ask-apart'); ok(at(s({ asks: [q(A)] }, R), '1').state === 'work', 'RED (each question by itself): the task reads as in work while its member waits for the person'); }
  { const R = await red("x.state = 'stopped'; x.since = Math.max(...x.by.map((w) => stopped.get(w.key) || 0)) || x.since;", "x.state = 'stopped';", 'still-since-it-began'); ok(at(s({ stopped: new Map([[B, T0 + 99]]) }, R), '8').since !== T0 + 99, 'RED (since it began): of one whose member stopped a minute ago it says hours'); }
}

console.log('② under one head, each once');
{
  const d = M.standing(list, { asks: [{ key: A, name: 'Cook', text: '?', since: T0 }] }), l = M.sectionsOf(d); ok(J(l.map((x) => [x.is, x.tasks.map((y) => y.id)])) === J([['you', ['1', '6']], ['left', ['7']], ['work', ['8']], ['waits', ['2']], ['none', ['3', '4']], ['later', ['5']]]), 'the person\'s first, then what nobody has, what is in work, what the team checks, what is not begun, what was put off; the oldest first', l.map((x) => [x.is, x.tasks.map((y) => y.id)]));
  const all = l.flatMap((x) => x.tasks.map((y) => y.id)); ok(new Set(all).size === all.length && all.length === d.tasks.length && M.STATES.every((s) => l.filter((x) => x.is === s).length <= 1), 'each once, and none is left out');
  ok(M.plainName(list.tasks[0]) === 'Chart the coast' && M.plainName({ id: '4', name: '40 ropes' }) === '40 ropes', 'a task by its words: the number before them is its own alone');
}

console.log('③ what one has in hand');
{
  const d = M.standing(list, {}), h = (k, dd = d) => { const x = M.handOf(dd, k); return [x.task && x.task.id, x.n]; }; ok(J([h(A), h(B), h(C), h(L)]) === J([['1', 2], ['8', 1], [null, 0], [null, 0]]), 'the one it is at, and how many it has with that: not what it handed in, and not what was put off', [h(A), h(B), h(C), h(L)]);
  ok(J(h(A, M.standing(list, { asks: [{ key: A, name: 'Cook', text: '?', since: T0 }] }))) === J(['1', 2]) && J(h(A, { ...d, tasks: d.tasks.filter((x) => x.id !== '1') })) === J(['4', 1]), 'what waits for the person first; where nothing is begun, what is next');
}

console.log('④ its life, out of the book\'s own lines');
{
  const says = (id, MM = M) => MM.lifeOf(one(id).life).map((x) => [x.did, (x.did === 'back' ? x.from : x.who)?.you ? 'you' : (x.did === 'back' ? x.from : x.who)?.name || ''].join(' ').trim()); ok(J(says('1')) === J(['begun Cook']), 'put down, given and begun in one moment is one line', says('1'));
  ok(J(says('2')) === J(['begun Pilot', 'handed Pilot']) && J(says('9')) === J(['begun Mate', 'handed Mate', 'taken Lead']) && M.lifeOf(one('9').life).at(-1).word === 'good', 'handed in, and passed the check with its word', [says('2'), says('9')]);
  ok(J(says('8')) === J(['given Pilot', 'begun Pilot']), 'that it lay a while before its member began is told', says('8'));
  ok(J(says('7')) === J(['begun Mate', 'left Mate']) && J(says('5')) === J(['later Lead']) && M.lifeOf(one('5').life)[0].till === 'spring', 'whoever had it left; put off, till when', [says('7'), says('5')]);
  const came = book([[0, 'made', '1', L, { text: 'x' }], [0, 'given', '1', L, { to: A }], [0, 'begun', '1', L, { to: A }], [20, 'left', '1', A, { to: A }], [30, 'came', '1', A, { to: A }]]), back1 = M.lifeOf(came.one('1').life).map((x) => x.did); ok(J(back1) === J(['begun', 'left', 'came']) && came.one('1').task.state === 'work', 'whoever had it is back from the archive: it has it again, and its life says so', back1);
  const again = book([[0, 'made', '1', L, { text: 'x' }], [0, 'given', '1', L, { to: A }], [0, 'begun', '1', L, { to: A }], [10, 'in', '1', A, { text: 'there' }], [20, 'back', '1', L, { text: 'the end is missing' }], [30, 'joined', '1', L, { to: B }], [40, 'off', '1', L, { to: A }], [50, 'dropped', '1', 'you', {}]]), l = M.lifeOf(again.one('1').life);
  ok(J(l.map((x) => x.did)) === J(['begun', 'handed', 'back', 'joined', 'off', 'dropped']) && l[2].from.name === 'Lead' && l[2].word === 'the end is missing' && l[1].to - l[1].at === 10 * MIN && l[4].to === l[4].at && l[5].who.you === true, 'sent back by whom and with which word, one that joined, one that is off it, and the person who ended it; how long it stayed so', l.map((x) => [x.did, x.word, x.to - x.at]));
  const R = await red("if (did === 'given' && short && x.to - x.at < MOMENT && next.s === 'work' && same(next.who, x.who)) return;", '', 'twice-told'); ok(J(says('1', R)) === J(['given Cook', 'begun Cook']), 'RED (each of the hub\'s stretches is a line): one act is told twice', says('1', R));
}

console.log('⑤ the day');
{
  const late = Date.parse('2026-12-30T03:50:00Z'); ok(M.dayOf(late, 'America/Los_Angeles') === '2026-12-29' && M.dayOf(late, 'UTC') === '2026-12-30' && M.dayOf(late, 'UTC') === BOOK.dayOf(late, 'UTC') && M.dayOf(late, 'America/Los_Angeles') === BOOK.dayOf(late, 'America/Los_Angeles'), 'it ends at the midnight of whoever looks, and the page cuts it where the hub does');
  const Z = ['UTC', 'Asia/Shanghai', 'America/Los_Angeles', 'Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Etc/GMT+12', 'Asia/Kolkata'], far = (MM) => Z.filter((z) => ['2026-12-29', '2027-03-14', '2026-06-30'].some((d) => MM.dayOf(MM.noonOf(d, z), z) !== d)); ok(!far(M).length, 'a day that is printed is that day in every zone, whatever zone this device has', far(M));
  const R = await red('[noon, noon - 12 * HOUR].find((ms) => dayOf(ms, zone) === day) ?? noon', 'noon', 'noon-anywhere'); ok(far(R).includes('Pacific/Kiritimati'), 'RED (one noon for all): far enough to the east it is printed as the next one', far(R));
}

console.log('⑥ the words');
{
  // what the person's own presses can meet: the book judges them as «you», who has every right over a task, so what is left is that the page is older than what happened
  const TW = await import(href(path.join(REPO, 'src/lib/team-words.js'))), src = text('src/team-task-book.js') + text('src/server/team-tasks.js'), codes = [...new Set([...src.matchAll(/\bno\('([a-z_]+)'/g)].map((m) => m[1]))], NEVER = { bad_args: 'the page sends whole answers', no_right: 'the person has every right', no_row: 'the page names no row', row_taken: 'the page names no row', not_in_team: 'an agent', not_yours: 'an agent', own_work: 'the person made none', task_missing: 'the page names the task', no_note: 'an agent: a note is its own', over: 'an agent that is opened with a task' };
  const bare = codes.filter((c) => !Object.hasOwn(NEVER, c) && !TW.knowsNo(c)); ok(codes.length > 15 && !bare.length && Object.keys(NEVER).every((c) => codes.includes(c)), `of ${codes.length} refusals each that a press of the person's can meet has its sentence, and the others say why not`, bare);
}
report();
