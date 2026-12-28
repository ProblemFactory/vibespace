#!/usr/bin/env node
// test-team-chart — THE CHART OF A TEAM, WHAT CAN BE JUDGED WITHOUT A PAGE (row B-5418, 主开发 r18278, lane bl-design; src/team-chart.js).
//   ① which lines there are: who manages whom is an arrow, a right over the whole team a mark, the lead's arrow goes only to whom it deals with itself; the others have a line where they talk
//   ② where each stands: the same facts give the same picture, no card on another, and it ends within a counted number of steps
//   ③ who talks most stands nearest among equals; two alone stand as far apart as their line is to be long
//   ④ it stays calm: whoever has nothing new keeps its place, but to make room; one message more moves nobody, and many of them, one at a time, still bring two together
//   ⑤ no line passes behind a card, and it bends only where it has to
//   ⑦ when a page asks: a burst is one question, one at a time, none out of sight, and again as long as the picture goes on
//   ⑥ in the window: whoever did not move stays where it is on the screen; the first one begins at its middle; what was pressed is moved to where it is seen; where there is nothing to draw, a word
// Run: node scripts/test-team-chart.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), FILE = 'src/team-chart.js', TEXT = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), C = require('../' + FILE);
const MK = mutantCopies('team-chart', REPO), without = (anchor, to, name) => MK.load(FILE, anchored(TEXT, anchor, to, name), name);

const L = 'lead', named = (act, ...now) => ({ act, whole: false, now }), whole = (act) => ({ act, whole: true, now: [] }), talk = (a, b, weight) => ({ a, b, weight });
/** the lines in a row of words: `a>b` a manages b, `a<b` the other way, `a<>b` both, `a-b` they talk alone */
const said = (r) => r.lines.map((l) => `${l.a}${l.ba ? '<' : ''}${l.ab ? '>' : ''}${l.ab || l.ba ? '' : '-'}${l.b}`);

console.log('① which lines there are');
{
  const here = [L, 'a', 'b', 'c'], of = (o, m = C) => m.linesOf({ here, lead: L, ...o });
  ok(same(said(of({})), ['lead>a', 'lead>b', 'lead>c']), '① a member that nobody else manages hangs on the lead', said(of({})));
  const r = of({ rights: { a: [named('end', 'b'), named('set', 'b', 'c')] } });
  ok(same(said(r), ['lead>a', 'a>b', 'a>c']) && !r.whole.length, '① whom another member manages is not drawn on the lead as well, though the lead may do all of it to it too', said(r));
  ok(same(said(of({ rights: { a: [named('end', 'b')] }, pairs: [talk('b', L, 3)] })), ['lead>a', 'lead>b', 'a>b', 'lead>c']), '① …but where the lead and that one talk they deal with each other, and it is the lead\'s arrow');
  const w = of({ rights: { a: [whole('set')] } }), t = of({ rights: { a: [whole('set')], b: [named('end', 'a')] }, pairs: [talk('a', 'c', 6), talk('a', L, 6)] });
  ok(same(said(w), ['lead>a', 'lead>b', 'lead>c']) && same(w.whole, ['a']), '① a right over the whole team is a mark on the card and no arrow to each: the others hang on the lead as before', { lines: said(w), whole: w.whole });
  ok(same(said(t), ['lead>a', 'lead>b', 'a<>b', 'lead>c', 'a>c']), '① …but where the two have a line all the same it says so, and never to the lead: no line that denies a right', said(t));
  ok(same(said(of({ rights: { a: [named('words', 'b'), named('counts', 'b'), named('open'), named('report')] } })), ['lead>a', 'lead>b', 'lead>c']), '① to rewrite words, to see counts, to open and to report is no managing: no arrow');
  ok(same(said(of({ rights: { a: [named('end', 'b')], b: [named('end', 'a')] } })), ['a<>b', 'lead>c']), '① two that manage each other: one line, an arrow at each end, and the picture ends', said(of({ rights: { a: [named('end', 'b')], b: [named('end', 'a')] } })));
  const share = (m) => said(of({ rights: { a: [named('end', 'b', 'c')], b: [named('end', 'a')] }, pairs: [talk('c', 'b', 1), talk(L, 'b', 0.5)] }, m)), whole1 = share(without('if (ab || ba || weight >= 1)', 'if (ab || ba || weight > 0)', 'a share is a line')); ok(same(share(), ['a<>b', 'a>c', 'b-c']), '① two that only talk have a line without an arrow; the share of one message to a whole group is none yet', share()); ok(whole1.length === 4, '① RED (any share is a line): one word to a whole group joins everybody with everybody', whole1);
  ok(same(said(C.linesOf({ here, lead: null, rights: {}, pairs: [talk('a', 'b', 4)] })), ['a-b']), '① a team that nobody leads: only who talks');
  ok(same(said(C.linesOf({ here: [L, 'a'], lead: L, rights: { a: [named('end', L, 'a', 'gone')], gone: [named('end', 'a')] }, pairs: [talk('a', 'gone', 9)] })), ['lead>a']), '① whoever left has no line, nobody has one to itself, and no arrow goes to the lead');
  const all = without('if (r.whole) whole.add(a); else for (const b of r.now)', 'for (const b of r.whole ? here : r.now)', 'an arrow to each');
  ok(said(of({ rights: { a: [whole('set')] } }, all)).includes('a>b'), 'RED control: a right over the whole team drawn as arrows: a line to each', said(of({ rights: { a: [whole('set')] } }, all)));
}

// ── teams that are drawn by a made-up chance, the same ones at every run ──
let seed = 7; const chance = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, pick = (l) => l[Math.floor(chance() * l.length)];
/** `n` members beside the lead: some opened by others, some manage, some talk */
function drawn(n) {
  const here = [L, ...Array.from({ length: n }, (_, i) => `m${i}`)], beside = {}, rights = {}, pairs = [];
  for (const k of here.slice(1)) { beside[k] = pick(here.slice(0, here.indexOf(k))); if (chance() < 0.3) rights[k] = [named(pick(C.ARROWS), ...here.filter((x) => x !== L && x !== k && chance() < 0.2))]; }
  for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) if (chance() < 2.2 / here.length) pairs.push(talk(here[j], here[i], Math.round(chance() * 60)));
  return { here, lead: L, beside, rights, pairs };
}
/** `was`: the picture before */
const picture = (t, was = null, m = C) => { const { lines, whole: marks } = m.linesOf(t); return { lines, marks, ...m.layout({ ...t, lines, was }) }; };
const each = (at) => Object.entries(at), on = (at) => each(at).flatMap(([a, p], i) => each(at).slice(0, i).filter(([, q]) => Math.abs(p.x - q.x) < C.W + C.GAP_X - 2 && Math.abs(p.y - q.y) < C.H + C.GAP_Y - 2).map(([b]) => `${a} on ${b}`));
const behind = (r) => r.lines.flatMap((l, i) => { const way = [r.at[l.a], ...r.roads[i], r.at[l.b]]; return each(r.at).filter(([k, p]) => k !== l.a && k !== l.b && way.some((q, j) => j > 0 && C.hits(way[j - 1], q, p, 4))).map(([k]) => `${l.a}-${l.b} behind ${k}`); });
const far = (a, b) => Math.max(0, ...each(a.at).filter(([k]) => b.at[k]).map(([k, p]) => Math.hypot(p.x - b.at[k].x, p.y - b.at[k].y)));
const TEAMS = [0, 1, 2, 3, 4, 5, 5, 6, 7, 7, 8, 9, 10, 12, 14, 17, 20, 25, 30, 40, 50].map(drawn), FIRST = TEAMS.map((t) => picture(t));
/** the most there can be: fifty who all write to each other, and all manage each other */
const FULL = (() => { const here = [L, ...Array.from({ length: 50 }, (_, i) => `m${i}`)]; return { here, lead: L, rights: Object.fromEntries(here.slice(1).map((k) => [k, [named('end', ...here.slice(1).filter((x) => x !== k))]])), pairs: here.flatMap((a, i) => here.slice(0, i).map((b) => talk(b, a, 1 + ((i * 7) % 40)))) }; })();

console.log('② where each stands');
{
  ok(TEAMS.every((t, i) => same(picture(t), FIRST[i])), `② the same facts give the same picture (${TEAMS.length} teams of 1 to 51)`);
  const bad = FIRST.flatMap((r) => on(r.at)); ok(!bad.length && FIRST.every((r, i) => each(r.at).length === TEAMS[i].here.length), '② everybody has a place, and no card is on another', bad.slice(0, 6));
  const most = Math.max(...FIRST.map((r) => r.steps)); const full = picture(FULL), louder = { ...FULL, pairs: FULL.pairs.map((p) => ({ ...p, weight: p.weight * 3 })) }, next = picture(louder, full), took = [full, next].map((r) => [r.steps, r.ways]);
  ok(most <= C.BUDGET && FIRST[1].steps > 0 && took.every(([s, w]) => s <= C.BUDGET && w <= C.WAYS * 2) && !on(full.at).length, `② each picture ends within its counted steps: ${most} of ${C.BUDGET} at the most, and ${Math.max(...FIRST.map((r) => r.ways))} of ${C.WAYS} for its lines; fifty who all write to each other take ${J(took)}`, FIRST.map((r) => [r.steps, r.ways]));
  // …and one that no agent opens, only a hand: three hundred. The way over others alone would be 27 million steps
  const kept = seed, crowd = drawn(299), many = picture(crowd), all3 = picture(crowd, null, without('MANY = 100;', 'MANY = 1000;', 'the way over others, always')); seed = kept;
  ok(many.steps < 300 ** 3 / 3 && many.ways <= C.WAYS * 2 && each(many.at).length === 300 && !on(many.at).length, `② three hundred: ${many.steps} steps, less than a third of what the way over others alone would take, and no card on another`, { steps: many.steps, ways: many.ways, on: on(many.at).slice(0, 4) });
  ok(all3.steps > 300 ** 3, 'RED control: where it is worked out for them as well, the picture takes all of that', all3.steps);
  const out = FIRST.filter((r) => each(r.at).some(([, p]) => p.x - C.W / 2 < r.box.x + C.EDGE - 1 || p.x + C.W / 2 > r.box.x + r.box.w - C.EDGE + 1 || p.y - C.H / 2 < r.box.y + C.EDGE - 1 || p.y + C.H / 2 > r.box.y + r.box.h - C.EDGE + 1) || r.roads.flat().some((p) => p.x < r.box.x || p.x > r.box.x + r.box.w || p.y < r.box.y || p.y > r.box.y + r.box.h));
  ok(!out.length, '② the frame holds every card and every bend');
  ok(same(C.layout({ here: [], lines: [] }), { box: { x: 0, y: 0, w: 0, h: 0 }, at: {}, drawn: [], roads: [], short: false, steps: 0, ways: 0 }), '② a team of nobody is an empty picture');
  const loose = without('let any = false;', 'if (P) return false; let any = false;', 'cards stay on each other');
  ok(TEAMS.some((t) => on(picture(t, null, loose).at).length), 'RED control: with nothing that takes cards apart, some lie on others');
}

console.log('③ who talks most stands nearest');
{
  const here = [L, 'a', 'b', 'c', 'd'], pairs = [talk('a', 'b', 60), talk('c', 'd', 4), talk('a', 'c', 1), talk('b', 'd', 1)], r = picture({ here, lead: L, rights: {}, pairs }), d = (a, b) => Math.hypot(r.at[a].x - r.at[b].x, r.at[a].y - r.at[b].y);
  ok(d('a', 'b') < d('c', 'd') && d('c', 'd') < d('a', 'c') && d('c', 'd') < d('b', 'd'), '③ sixty, four, one: the nearer the more', { ab: d('a', 'b'), cd: d('c', 'd'), ac: d('a', 'c'), bd: d('b', 'd') });
  const flat = without('NEAR + TALK / (1 + l.weight / 8)', 'NEAR + TALK', 'all talk alike'), f = picture({ here, lead: L, rights: {}, pairs }, null, flat), e = (a, b) => Math.hypot(f.at[a].x - f.at[b].x, f.at[a].y - f.at[b].y);
  ok(!(e('a', 'b') < e('c', 'd') * 0.9), 'RED control: where the weight counts for nothing, the two that talk most stand no nearer', { ab: e('a', 'b'), cd: e('c', 'd') });
  // the lead alone is drawn first, then it opens one: how far apart they come to stand by what they write, in the measure of the layout
  const pair = (m, weight) => { let r = picture({ here: [L], lead: L, rights: {}, pairs: [] }, null, m); for (let i = 0; i < 4; i++) r = picture({ here: [L, 'a'], lead: L, beside: { a: L }, rights: {}, pairs: weight ? [talk('a', L, weight)] : [] }, r, m); return Math.round(Math.hypot(r.at.a.x - r.at[L].x, (r.at.a.y - r.at[L].y) * 1.3)); }, LOUD = [0, 3, 21, 60, 200], far2 = LOUD.map((w) => pair(C, w));
  ok(far2.every((x, i) => i === 0 || x < far2[i - 1]) && [315, 278, 192, 162].every((x, i) => Math.abs(far2[i] - x) <= 4) && far2[4] < 162, '③ two alone: as far apart as their line is to be long, the more they write the nearer, down to the next card', far2);
  const shrunk = without('if (k !== i && k !== j) D[i][j]', 'D[i][j]', 'by the way over itself'); ok(pair(shrunk, 0) < 290, 'RED control: where the way over others may go over the two themselves, everybody stands nearer than it is to', pair(shrunk, 0));
  // …and two that are drawn for the first time, where both of them go
  const drawn2 = (m) => LOUD.slice(0, 4).map((weight) => { const at = picture({ here: [L, 'a'], lead: L, rights: {}, pairs: weight ? [talk('a', L, weight)] : [] }, null, m).at; return Math.round(Math.hypot(at.a.x - at[L].x, (at.a.y - at[L].y) * 1.3)); }), meet = (l) => l.every((x, i) => Math.abs([315, 278, 192, 162][i] - x) <= 4), both = drawn2(C);
  ok(meet(both), '③ …and at a first picture, where both go', both);
  // (a first picture is the best of many beginnings, and hides it: the next one begins where the two stand)
  const next2 = (m) => { const t2 = (weight) => ({ here: [L, 'a'], lead: L, rights: {}, pairs: [talk('a', L, weight)] }), one = picture(t2(1), null), wide = (q) => Math.round(Math.hypot(q.at.a.x - q.at[L].x, (q.at.a.y - q.at[L].y) * 1.3)); return [wide(one), wide(picture(t2(8), one, m))]; };
  const nearer = next2(C), whirl = next2(without('{ x: (p.x + x / w) / 2, y: (p.y + y / w) / 2 }', '{ x: x / w, y: y / w }', 'the whole way at once')); ok(Math.abs(nearer[0] - 309) <= 4 && Math.abs(nearer[1] - 235) <= 4 && Math.abs(whirl[1] - 235) > 30, '③ two that go at once meet where they are to stand. RED (each goes the whole way): they change sides for ever, and stand wherever the last round left them', { nearer, whirl });
}

console.log('④ it stays calm');
{
  // one message more, between two that write to each other: the line is a little shorter, and nobody moves for that
  const some = TEAMS.filter((t) => t.pairs.some((p) => p.weight >= 4)), more = (t, by = 3) => { const i = t.pairs.findIndex((p) => p.weight >= 4); return { ...t, pairs: t.pairs.map((p, j) => (j === i ? { ...p, weight: p.weight + by } : p)) }; };
  const steps = (m) => some.map((t) => { const r = picture(t, null, m); return Math.round(Math.max(far(picture(t, r, m), r), far(picture(more(t), r, m), r))); }), moved = steps(C);
  ok(some.length > 12 && moved.every((x) => x === 0), `④ nothing new, or a few messages more: nobody moves, in ${some.length} teams of up to 51`, moved);
  const free = without("(i) => news.has(here[i])) : from;", '() => true) : pull(from, wished(here, lines, spent), ON, spent);', 'everybody goes'), jumps = steps(free); ok(Math.max(...jumps) > 60, 'RED control: where everybody goes at each picture, one message makes somebody jump', jumps);
  // where nobody has anything new the wished distances are not worked out: that is the dear part of a picture
  const dear = (m) => { const t = TEAMS.at(-1), r = picture(t, null, m); return picture(more(t), r, m).steps; }, cheap = dear(C), all2 = dear(without('to = news.size ? pull(from, wished(here, lines, spent), ON,', 'D = wished(here, lines, spent), to = news.size ? pull(from, D, ON,', 'worked out each time')); ok(cheap < 51 ** 3 / 4 && all2 >= 51 ** 3, `④ and such a picture of 51 takes ${cheap} steps. RED (the distances are worked out for nothing): ${all2}`, { cheap, all2 });
  // …but many of them, one at a time, do bring the two together
  const slowly = (m) => { const at = (weight) => ({ here: [L, 'a', 'b'], lead: L, beside: { a: L, b: L }, rights: {}, pairs: [talk('a', L, weight), talk('b', L, 4)] }); let r = picture(at(1), null, m), most = 0, stood = 0; const gap = () => Math.round(Math.hypot(r.at.a.x - r.at[L].x, (r.at.a.y - r.at[L].y) * 1.3)), first = gap(); for (let w = 2; w <= 60; w++) { const n = picture(at(w), r, m), d = far(n, r); most = Math.max(most, d); if (!d) stood++; r = n; } return { first, last: gap(), most: Math.round(most), stood }; };
  const slow = slowly(C), never = slowly(without('[[l.a, l.b, o[2]]] : []', '[[l.a, l.b, long(l)]] : []', 'only the last step counts')); ok(slow.last < slow.first - 90 && slow.stood > 40 && slow.most <= C.STRIDE, `④ from one message to sixty, one at a time: ${slow.first} apart, then ${slow.last}; in ${slow.stood} of 59 pictures nobody moved`, slow);
  ok(never.last > slow.last + 60, 'RED control: measured by the picture before alone, no message is ever enough, and the two stay where they are', never);
  // two that stand furthest from each other begin to write much
  const t = TEAMS.find((x) => x.here.length === 8), r = picture(t), two = (p, [a, b]) => Math.hypot(p.at[a].x - p.at[b].x, p.at[a].y - p.at[b].y), rest = t.here.slice(1), pair = rest.flatMap((a, i) => rest.slice(0, i).map((b) => [b, a])).reduce((best, p) => (two(r, p) > two(r, best) ? p : best));
  const loud = { ...t, pairs: [...t.pairs.filter((p) => !(pair.includes(p.a) && pair.includes(p.b))), talk(...pair, 200)] }, way = [r]; do way.push(picture(loud, way.at(-1))); while (way.at(-1).short && way.length < 20); const apart = way.map((p) => Math.round(two(p, pair))), hasty = without('if (d <= STRIDE || !had.includes(here[i]))', 'if (d >= 0)', 'no bound');
  ok(way.length > 2 && way.length < 20 && !r.short && way.slice(1, -1).every((p) => p.short) && way.slice(1).every((p, i) => far(p, way[i]) <= C.STRIDE + 60) && apart[1] < apart[0] && apart.at(-1) < apart[0] / 2, `④ two that begin to talk much come together picture by picture, nobody further than a stride and what it is pushed, and each picture but the last says that somebody has not come all the way: ${apart.join(', ')} apart`, way.slice(1).map((p, i) => Math.round(far(p, way[i]))));
  const after = picture(loud, way.at(-1)); ok(far(after, way.at(-1)) === 0 && !after.short, '④ …and then it is a place to stay at', Math.round(far(after, way.at(-1))));
  // …and the other way: what they wrote is older than seven days, their line is gone, and they go apart again, all the way
  const quiet = { ...loud, pairs: loud.pairs.filter((p) => p.weight !== 200) }, parts = (m) => { let p = way.at(-1); const l = []; do { p = picture(quiet, p, m); l.push(Math.round(two(p, pair))); } while (p.short && l.length < 20); return l; }, away = parts(C), stuck = parts(without('const drawn = went.concat(', 'const drawn = [].concat(', 'a line that went is forgotten'));
  ok(away.length > 1 && away.length < 20 && away.at(-1) > apart.at(-1) + 2 * C.STRIDE && stuck.at(-1) < away.at(-1) - 40, `④ two whose line is gone go apart again: ${away.join(', ')}. RED (that line is forgotten at once): they stop after a stride, ${stuck.join(', ')}`, { away, stuck });
  ok(far(picture(loud, r, hasty), r) > C.STRIDE + 60, 'RED control: without that bound somebody goes further at once', Math.round(far(picture(loud, r, hasty), r)));
  const came = picture({ ...t, here: [...t.here, 'new'], beside: { ...t.beside, new: 'm2' } }, r);
  ok(came.at.new && !on(came.at).length && far(came, r) <= C.STRIDE, `④ one that is opened finds a place, and the others go no further than it needs (${Math.round(far(came, r))})`, { new: came.at.new });
  const left = { ...t, here: t.here.filter((k) => k !== 'm3') }, gone = picture(left, r); ok(!gone.at.m3 && gone.lines.every((l) => l.a !== 'm3' && l.b !== 'm3') && far(gone, r) <= C.STRIDE, `④ one that leaves takes its lines along, and the others stay (${Math.round(far(gone, r))})`);
}

console.log('⑤ the way of a line');
{
  const bad = FIRST.filter((_, i) => TEAMS[i].here.length < 32).flatMap(behind), bends = FIRST.reduce((n, r) => n + r.roads.filter((w) => w.length).length, 0); ok(!bad.length && bends > 0, `⑤ no line passes behind a card: ${FIRST.reduce((n, r) => n + r.lines.length, 0)} lines, ${bends} of them led round one`, bad.slice(0, 6));
  const idle = FIRST.filter((r) => r.roads.some((w, i) => w.length && !each(r.at).some(([k, p]) => k !== r.lines[i].a && k !== r.lines[i].b && C.hits(r.at[r.lines[i].a], r.at[r.lines[i].b], p)))); ok(!idle.length, '⑤ a line bends only where a card stands in its way');
  const row = { a: { x: 0, y: 0 }, b: { x: 400, y: 0 }, c: { x: 800, y: 0 } }; ok(C.road('a', 'c', row).length === 2 && same(C.road('a', 'b', row), []) && !behind({ lines: [{ a: 'a', b: 'c' }], roads: [C.road('a', 'c', row)], at: row }).length, '⑤ three in one row: the long line goes round the middle one', C.road('a', 'c', row));
  const straight = without('way = past(at[a], at[b], [...round].map((k) => at[k]), spent);', 'return [];', 'straight on'); ok(TEAMS.flatMap((t) => behind(picture(t, null, straight))).length > 0, 'RED control: straight on, some lines pass behind cards');
}

console.log('⑥ in the window');
{
  const see = (m, o) => { const r = m.inView(o); return [r.off, r.scroll, r.pos].map((n) => Math.round(n)); }, frame = { x: -200, w: 400, view: 700 };
  const first = C.inView(frame), grown = see(C, { x: -200, w: 520, view: 700, pos: first.pos }), left = see(C, { x: -300, w: 500, view: 700, pos: first.pos }), tight = see(C, { x: -200, w: 660, view: 700, pos: first.pos });
  ok(same(see(C, frame), [150, 0, 350]) && same(grown, [150, 0, 350]) && same(left, [50, 0, 350]) && same(tight, [40, 0, 240]), '⑥ the first stands in the middle; where it grows, to either side, whoever did not move stays where it is on the screen, and gives way only where the window ends', { grown, left, tight });
  const wide = { x: -500, w: 1400, view: 700 }, at = C.inView({ ...wide, mid: 100 }), on2 = see(C, { ...wide, x: -620, w: 1520, pos: at.pos }), end = see(C, { ...wide, pos: 9000 });
  ok(same([at.off, at.scroll, at.pos], [0, 250, 250]) && same(on2, [0, 370, 250]) && same(end, [0, 0, 500]), '⑥ where not all of it fits it begins at whoever leads, and is moved, not shifted', { at, on2, end });
  const small = C.inView({ ...wide, pos: 250, z: 1, to: 0.8 }); ok(Math.round(small.pos + 100 * 0.8) === 350, '⑥ drawn smaller, what stood in the middle stays there', small);
  const shown = C.inView({ ...wide, view: 420, pos: at.pos, see: [600, 748] }), begins = 600 + shown.pos, ends = 748 + shown.pos; ok(begins >= 0 && ends <= 420 && see(C, { ...wide, view: 420, pos: at.pos, see: [0, 148] })[2] === 250, '⑥ what was pressed is moved to where it is seen, and nothing is moved for one that is seen', { begins, ends });
  const centred = without('let s = pos === null ?', 'let s = true ?', 'in the middle each time'); ok(see(centred, { x: -200, w: 520, view: 700, pos: first.pos })[2] !== 350, 'RED control: put in the middle each time, everybody jumps where one comes in', see(centred, { x: -200, w: 520, view: 700, pos: first.pos }));
  // the first look: everybody in it, as large as it can be; the frame is wider than the cards by EDGE on each side
  const looks = (m, w, h, vw = 860, vh = 540) => { const r = m.firstLook({ x: 0, y: 0, w, h }, { w: vw, h: vh }); return [r.whole, Math.round(r.zoom * 1000) / 1000]; }, sees = (m, w, vw) => { const [whole, z] = looks(m, w, 100, vw), at = m.inView({ x: 0, w, view: vw, to: z }); return whole && at.pos + C.EDGE * z >= 0 && at.pos + (w - C.EDGE) * z <= vw; };
  const looked = (m) => [looks(m, 400, 300), looks(m, 1000, 300), looks(m, 400, 720), looks(m, 1000, 900), looks(m, 1470, 300), looks(m, 1482, 300), looks(m, 400, 1000), looks(m, 0, 0)];
  ok(same(looked(C), [[true, 1], [true, 0.86], [true, 0.75], [true, 0.6], [true, 0.6], [false, 0.8], [false, 0.8], [true, 1]]), '⑥ the first look has everybody in it, as large as that can be and never larger than it is, down to six tenths; then the room around them gives way; and where a card would be cut it is no whole one, in a size that is read with ease', looked(C));
  ok([300, 860, 1000, 1433, 1470, 1481].every((w) => sees(C, w, 860)), '⑥ in every one that is called whole, the outermost cards are inside the window', [300, 860, 1000, 1433, 1470, 1481].filter((w) => !sees(C, w, 860)));
  const part = without('SMALL = 0.6', 'SMALL = 0.8', 'a part is shown'), cut = without('fit(EDGE) >= SMALL', 'fit(EDGE * 2) >= SMALL', 'cards give way'); ok(looks(part, 1200, 300)[0] === false && looks(C, 1200, 300)[0] === true, '⑥ RED (no smaller than eight tenths): the page opens on a part of a team that would fit', looks(part, 1200, 300)); ok(looks(cut, 1500, 300)[0] === true && !sees(cut, 1500, 860), '⑥ RED (more than the room gives way): it is called whole, and a card is cut', looks(cut, 1500, 300));
  const words = (m) => [m.few(1, true), m.few(2, true), m.few(0, false), m.few(1, false), m.few(3, false)], red = without('n ? null', 'n > 1 ? null', 'one-is-none'); ok(same(words(C), ['lead', null, 'nobody', null, null]), '⑥ the lead alone is told what to do, a team of nobody that nobody is here; one member that nobody leads is a picture, and nothing is said beside it', words(C)); ok(words(red)[3] === 'nobody', '⑥ RED (one is none): «No members yet» beside a member\'s card', words(red));
}

console.log('⑦ when a page asks');
{
  /** a page whose while goes by at `tick()`, and whose hub answers at `answer(more)` */
  const page = (m = C) => {
    const s = { asked: 0, most: 0, seen: true, later: [], open: [] }, a = m.asker({ seen: () => s.seen, later: (fn) => { s.later.push(fn); return () => { s.later = s.later.filter((x) => x !== fn); }; }, ask: () => { s.asked++; return new Promise((done) => { s.open.push(done); s.most = Math.max(s.most, s.open.length); }); } });
    const tick = () => { const l = s.later; s.later = []; for (const fn of l) fn(); }, answer = async (more = false) => { for (const done of s.open.splice(0)) done(more); await new Promise((r) => setImmediate(r)); };
    return { s, ...a, tick, answer, async rest() { for (let i = 0; i < 9 && (s.later.length || s.open.length); i++) { tick(); await answer(); } } };
  };
  const burst = async (m) => { const p = page(m); p.shown(true); await p.answer(); for (let i = 0; i < 12; i++) p.heard(); await p.rest(); return p.s.asked; }, one = await burst(C), each2 = await burst(without('if (!on || back) return;', 'if (!on) return;', 'a question a message')); ok(one === 2 && each2 > 2, `⑦ twelve messages at once are one question more. RED (each has a while of its own): ${each2 - 1}`, { one, each2 });
  const over = async (m) => { const p = page(m); p.shown(true); p.heard(); p.tick(); p.heard(); p.tick(); const now = p.s.most; await p.answer(); await p.rest(); return [now, p.s.asked]; }, single = await over(C), many = await over(without('if (asks) { owed = true; return; } ', '', 'two at once')); ok(same(single, [1, 2]) && many[0] > 1, '⑦ while one is on its way no other goes, and what was heard meanwhile is asked for once, behind the answer. RED (not looked at): several at once', { single, many });
  const away = async (m) => { const p = page(m); p.shown(true); await p.answer(); p.heard(); p.s.seen = false; p.tick(); const hidden = p.s.asked - 1; await p.answer(); p.heard(); p.heard(); await p.rest(); const still = p.s.asked - 1 - hidden; p.wakes(); const no = p.s.asked - 1 - hidden - still; p.s.seen = true; p.wakes(); await p.rest(); return [hidden, still, no, p.s.asked]; };
  const sight = await away(C), blind = await away(without('if (seen()) read(); else owed = true;', 'read();', 'not looked at again')); ok(same(sight, [0, 0, 0, 2]) && blind[0] === 1, '⑦ out of sight it asks nothing, neither for what it heard a moment before nor for what comes then, and once when it is seen again. RED (at the end of the while nobody looks whether it is seen): one question that nobody sees', { sight, blind });
  const goes = async (m) => { const p = page(m); p.shown(true); for (let i = 0; i < 9 && p.s.open.length; i++) { await p.answer(i < 3); p.tick(); } return p.s.asked; }, on3 = await goes(C), stops = await goes(without('if (more || owed) heard();', 'if (owed) heard();', 'the first is the last')); ok(on3 === 4 && stops === 1, '⑦ a picture that goes on is asked for again after the same while, until it is said no more. RED (not heard): the first one is the last', { on3, stops });
  const left = page(); left.shown(true); await left.answer(); left.heard(); left.shown(false); left.tick(); left.heard(); left.tick(); const gone = left.s.asked; left.shown(true); ok(gone === 1 && left.s.asked === 2, '⑦ with its tab left it asks nothing; at the tab\'s next opening it asks at once', { gone, then: left.s.asked });
}

report();
