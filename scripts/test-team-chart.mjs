#!/usr/bin/env node
// test-team-chart — THE CHART OF A TEAM, WHAT CAN BE JUDGED WITHOUT A PAGE (row B-5418, 主开发 r18278, lane bl-design; src/team-chart.js).
//   ① which lines there are: who manages whom is an arrow, a right over the whole team a mark, the lead's arrow goes only to whom it deals with itself; the others have a line where they talk
//   ② where each stands: the same facts give the same picture, no card on another, and it ends within a counted number of steps
//   ③ who talks most stands nearest among equals
//   ④ it stays calm: one message more moves nobody far, a member that comes or leaves neither
//   ⑤ no line passes behind a card, and it bends only where it has to
// Run: node scripts/test-team-chart.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), FILE = 'src/team-chart.js', TEXT = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), C = require('../' + FILE);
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
  const w = of({ rights: { a: [whole('set')] } }); ok(same(said(w), ['lead>a']) && same(w.whole, ['a']), '① a right over the whole team is a mark on the card and no arrow to each', { lines: said(w), whole: w.whole });
  ok(same(said(of({ rights: { a: [named('words', 'b'), named('counts', 'b'), named('open'), named('report')] } })), ['lead>a', 'lead>b', 'lead>c']), '① to rewrite words, to see counts, to open and to report is no managing: no arrow');
  ok(same(said(of({ rights: { a: [named('end', 'b')], b: [named('end', 'a')] } })), ['a<>b', 'lead>c']), '① two that manage each other: one line, an arrow at each end, and the picture ends', said(of({ rights: { a: [named('end', 'b')], b: [named('end', 'a')] } })));
  ok(same(said(of({ rights: { a: [named('end', 'b', 'c')], b: [named('end', 'a')] }, pairs: [talk('c', 'b', 1), talk('a', 'c', 0.5)] })), ['a<>b', 'a>c', 'b-c']), '① two that only talk have a line without an arrow; the share of one message to a whole group is none yet');
  ok(same(said(C.linesOf({ here, lead: null, rights: {}, pairs: [talk('a', 'b', 4)] })), ['a-b']), '① a team that nobody leads: only who talks');
  ok(same(said(C.linesOf({ here: [L, 'a'], lead: L, rights: { a: [named('end', L, 'a', 'gone')], gone: [named('end', 'a')] }, pairs: [talk('a', 'gone', 9)] })), ['lead>a']), '① whoever left has no line, nobody has one to itself, and no arrow goes to the lead');
  const all = without('if (r.whole) whole.add(a); else for (const b of r.now)', 'for (const b of r.whole ? here : r.now)', 'an arrow to each');
  ok(said(of({ rights: { a: [whole('set')] } }, all)).length > 1, 'RED control: a right over the whole team drawn as arrows: a line to each', said(of({ rights: { a: [whole('set')] } }, all)));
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
const picture = (t, was = null, m = C) => { const { lines, whole: marks } = m.linesOf(t); return { lines, marks, ...m.layout({ ...t, lines, was }) }; };
const each = (at) => Object.entries(at), on = (at) => each(at).flatMap(([a, p], i) => each(at).slice(0, i).filter(([, q]) => Math.abs(p.x - q.x) < C.W + C.GAP_X - 2 && Math.abs(p.y - q.y) < C.H + C.GAP_Y - 2).map(([b]) => `${a} on ${b}`));
const behind = (r) => r.lines.flatMap((l, i) => { const way = [r.at[l.a], ...r.roads[i], r.at[l.b]]; return each(r.at).filter(([k, p]) => k !== l.a && k !== l.b && way.some((q, j) => j > 0 && C.hits(way[j - 1], q, p, 4))).map(([k]) => `${l.a}-${l.b} behind ${k}`); });
const far = (a, b) => Math.max(0, ...each(a.at).filter(([k]) => b.at[k]).map(([k, p]) => Math.hypot(p.x - b.at[k].x, p.y - b.at[k].y)));
const TEAMS = [0, 1, 2, 3, 4, 5, 5, 6, 7, 7, 8, 9, 10, 12, 14, 17, 20, 25, 30, 40, 50].map(drawn), FIRST = TEAMS.map((t) => picture(t));

console.log('② where each stands');
{
  ok(TEAMS.every((t, i) => same(picture(t), FIRST[i])), `② the same facts give the same picture (${TEAMS.length} teams of 1 to 51)`);
  const bad = FIRST.flatMap((r) => on(r.at)); ok(!bad.length && FIRST.every((r, i) => each(r.at).length === TEAMS[i].here.length), '② everybody has a place, and no card is on another', bad.slice(0, 6));
  const most = Math.max(...FIRST.map((r) => r.steps)); ok(most <= C.BUDGET && FIRST[1].steps > 0, `② each first picture ends within its counted steps: ${most} of ${C.BUDGET} at the most`, FIRST.map((r) => r.steps));
  const out = FIRST.filter((r) => each(r.at).some(([, p]) => p.x - C.W / 2 < r.box.x + C.EDGE - 1 || p.x + C.W / 2 > r.box.x + r.box.w - C.EDGE + 1 || p.y - C.H / 2 < r.box.y + C.EDGE - 1 || p.y + C.H / 2 > r.box.y + r.box.h - C.EDGE + 1) || r.roads.flat().some((p) => p.x < r.box.x || p.x > r.box.x + r.box.w || p.y < r.box.y || p.y > r.box.y + r.box.h));
  ok(!out.length, '② the frame holds every card and every bend');
  ok(same(C.layout({ here: [], lines: [] }), { box: { x: 0, y: 0, w: 0, h: 0 }, at: {}, roads: [], steps: 0 }), '② a team of nobody is an empty picture');
  const loose = without('let any = false;', 'if (P) return false; let any = false;', 'cards stay on each other');
  ok(TEAMS.some((t) => on(picture(t, null, loose).at).length), 'RED control: with nothing that takes cards apart, some lie on others');
}

console.log('③ who talks most stands nearest');
{
  const here = [L, 'a', 'b', 'c', 'd'], pairs = [talk('a', 'b', 60), talk('c', 'd', 4), talk('a', 'c', 1), talk('b', 'd', 1)], r = picture({ here, lead: L, rights: {}, pairs }), d = (a, b) => Math.hypot(r.at[a].x - r.at[b].x, r.at[a].y - r.at[b].y);
  ok(d('a', 'b') < d('c', 'd') && d('c', 'd') < d('a', 'c') && d('c', 'd') < d('b', 'd'), '③ sixty, four, one: the nearer the more', { ab: d('a', 'b'), cd: d('c', 'd'), ac: d('a', 'c'), bd: d('b', 'd') });
  const flat = without('NEAR + TALK / (1 + l.weight / 8)', 'NEAR + TALK', 'all talk alike'), f = picture({ here, lead: L, rights: {}, pairs }, null, flat), e = (a, b) => Math.hypot(f.at[a].x - f.at[b].x, f.at[a].y - f.at[b].y);
  ok(!(e('a', 'b') < e('c', 'd') * 0.9), 'RED control: where the weight counts for nothing, the two that talk most stand no nearer', { ab: e('a', 'b'), cd: e('c', 'd') });
}

console.log('④ it stays calm');
{
  /** the picture settled: asked again and again until nobody moves */
  const settled = (t, m = C) => { let r = picture(t, null, m); for (let i = 0; i < 12; i++) { const next = picture(t, r.at, m); if (far(next, r) < 1) return next; r = next; } return r; };
  const some = TEAMS.filter((t) => t.pairs.length && t.here.length > 3 && t.here.length < 32), more = (t) => ({ ...t, pairs: t.pairs.map((p, i) => (i ? p : { ...p, weight: p.weight + 3 })) });
  const moved = some.map((t) => { const r = settled(t); return Math.round(far(picture(more(t), r.at), r)); });
  ok(moved.every((x) => x <= 40), `④ one message more: whoever goes furthest goes ${Math.max(...moved)}`, moved);
  const anew = without("had = here.filter((k) => was && was[k])", 'had = []', 'laid out anew'), jumps = some.map((t) => { const r = picture(t, null, anew); return Math.round(far(picture(more(t), r.at, anew), r)); });
  ok(Math.max(...jumps) > 100, 'RED control: laid out anew each time, one message makes somebody jump', jumps);
  const t = TEAMS.find((x) => x.here.length === 8), r = settled(t), loud = { ...t, pairs: [...t.pairs.filter((p) => !(p.a === 'm0' && p.b === 'm6')), talk('m0', 'm6', 200)] }, once = picture(loud, r.at), hasty = without('d <= STRIDE || !had.includes(here[i])', 'd <= STRIDE || true', 'no bound');
  ok(far(once, r) <= C.STRIDE + 30 && far(picture(loud, once.at), r) >= far(once, r) - 1, `④ two that begin to talk much come together picture by picture: nobody further than a stride (${Math.round(far(once, r))})`);
  ok(far(picture(loud, r.at, hasty), r) > C.STRIDE + 30, 'RED control: without that bound somebody goes further at once', Math.round(far(picture(loud, r.at, hasty), r)));
  const came = picture({ ...t, here: [...t.here, 'new'], beside: { ...t.beside, new: 'm2' } }, r.at), d = (k) => Math.hypot(came.at.new.x - came.at[k].x, came.at.new.y - came.at[k].y);
  ok(came.at.new && !on(came.at).length && far(came, r) <= C.STRIDE + 60, `④ one that is opened comes up beside whoever opened it, and the others stay (${Math.round(far(came, r))})`, { new: came.at.new, m2: Math.round(d('m2')) });
  const left = { ...t, here: t.here.filter((k) => k !== 'm3') }, gone = picture(left, r.at); ok(!gone.at.m3 && gone.lines.every((l) => l.a !== 'm3' && l.b !== 'm3') && far(gone, r) <= C.STRIDE + 30, `④ one that leaves takes its lines along, and the others stay (${Math.round(far(gone, r))})`);
}

console.log('⑤ the way of a line');
{
  const bad = FIRST.flatMap(behind), bends = FIRST.reduce((n, r) => n + r.roads.filter((w) => w.length).length, 0); ok(!bad.length && bends > 0, `⑤ no line passes behind a card: ${FIRST.reduce((n, r) => n + r.lines.length, 0)} lines, ${bends} of them led round one`, bad.slice(0, 6));
  const idle = FIRST.filter((r) => r.roads.some((w, i) => w.length && !each(r.at).some(([k, p]) => k !== r.lines[i].a && k !== r.lines[i].b && C.hits(r.at[r.lines[i].a], r.at[r.lines[i].b], p)))); ok(!idle.length, '⑤ a line bends only where a card stands in its way');
  const row = { a: { x: 0, y: 0 }, b: { x: 400, y: 0 }, c: { x: 800, y: 0 } }; ok(C.road('a', 'c', row).length === 2 && same(C.road('a', 'b', row), []) && !behind({ lines: [{ a: 'a', b: 'c' }], roads: [C.road('a', 'c', row)], at: row }).length, '⑤ three in one row: the long line goes round the middle one', C.road('a', 'c', row));
  const straight = without('way = past(at[a], at[b], [...round].map((k) => at[k]));', 'return [];', 'straight on'); ok(TEAMS.flatMap((t) => behind(picture(t, null, straight))).length > 0, 'RED control: straight on, some lines pass behind cards');
}

report();
