#!/usr/bin/env node
// test-team-chart-held — THE CHART OF A TEAM AS THE HUB HANDS IT OUT (row B-5418, 主开发 r18278, lane bl-design; src/server/team-chart.js behind GET /api/teams/:id/chart).
// One hub in this process: the real Task Group store on a disk of its own, the real verbs of an agent and the person's presses over it, the counts by the real src/team-talk.js. Who stands where: test-team-chart.
//   ① everybody of the team has a place; each line says what the one may do to the other; who manages whom beside it; the counts under the names of the team's list
//   ② one picture for all: asked again it is the same one, laid out once, and the next begins where this one stands; two that begin to write much come together over the next looks, though nothing else is new, and then it stands
//   ③ while the counts cannot be read the picture goes on by what was counted last, said once in the journal; one drawn before anything was counted is no beginning for the first real one
//   ④ whoever left is on no picture; one whose id changes keeps its place, and so does a chat that was cleared, also where another one left in the same look; a team that is gone has none, and nothing of it is kept
// Run: node scripts/test-team-chart-held.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), at = (f) => require(path.join(REPO, f));
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), MK = mutantCopies('team-chart-held', REPO), HF = 'src/server/team-chart.js', PF = 'src/server/team-press.js';
const TALK = at('src/team-talk.js'), TA = at('src/server/team-acts.js'), TP = at(PF), CH = at(HF), CHART = at('src/team-chart.js'), { TaskGroupManager } = at('src/task-groups.js');
/** the presses over a copy of the chart's holder */
const over = (from, to, name) => MK.load(PF, anchored(text(PF), "require('./team-chart.js')", `require(${J(MK.write(HF, anchored(text(HF), from, to, name), name))})`, `${name}-press`), `${name}-press`);

const NAMES = { lead: 'The lead', web: 'Web page', prices: 'Prices', pics: 'Pictures' }, id = (w) => `c-${w}-0001`, key = (w) => `claude:${id(w)}`, wordOf = (k) => Object.keys(NAMES).find((w) => key(w) === k) || k, words = (l) => l.map(wordOf);
let made = 0;
/** ONE TEAM of a lead and three members. `x.post(from, to, kind)`: a message as the message groups count it, by the conversations' bare ids, which is how they know them; `x.chart()`: a look a second behind the one before, `x.look()`: one more at the same moment; `x.off`: the groups are not up; `x.fails`: reading them throws */
function hub({ P = TP } = {}) {
  const dir = scratchDir(`tchart-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), T = tg.createTeam({ title: 'Harbour works' }).id, said = [];
  const active = new Map(Object.entries(NAMES).map(([w, name]) => [`w-${w}`, { backend: 'claude', mode: 'chat', claudeSessionId: id(w), backendSessionId: id(w), name, cwd: dir, clients: new Map() }])), keyOf = (s) => `claude:${s.claudeSessionId}`;
  tg.setTeamLead(T, key('lead')); for (const w of ['web', 'prices', 'pics']) tg.bind(T, key(w), { by: 'start', since: Date.now(), says: { for: 'a part', by: key('lead') } });
  let talk = null; const x = { tg, T, said, off: false, fails: false, at: Date.now(),
    post(from, to, kind = 'direct') { const every = Object.keys(NAMES).map(id); talk = TALK.withMessage(talk, { from: id(from), to: to.map(id), kind, at: Date.now(), teamOf: (c) => (every.includes(c) ? T : null) }) || talk; },
    chart: () => { x.at += 1000; return x.press.chart(T); }, look: () => x.press.chart(T), give: (who, to, what, more = {}) => acts.give({ member: NAMES[to], what, ...more }, { sessionKey: key(who) }) };
  const acts = TA.create({ tasks: () => tg, verbs: {}, sessions: () => active, keyOf, log() { } });
  x.press = P.create({ tasks: () => tg, sessions: () => active, keyOf, copyWaits: () => false, program: () => ({ caps: {}, told: true }), bindWindow() { }, now: () => x.at, log: (m) => said.push(m),
    talk: (team, here) => { if (x.fails) throw Object.assign(new Error('the words of a message'), { code: 'EIO' }); return x.off ? null : TALK.pairsOf([{ talk }], { team, at: Date.now(), here }); } });
  return x;
}
/** the lines in a row of words, by the names of this suite */
const lines = (c) => c.lines.map((l) => `${wordOf(l.a)}${l.ba ? '<' : ''}${l.ab ? '>' : ''}${l.ab || l.ba ? '' : '-'}${wordOf(l.b)}`).sort(), lineOf = (c, a, b) => c.lines.find((l) => wordOf(l.a) === a && wordOf(l.b) === b);
const far = (a, b) => Math.max(0, ...Object.keys(a.at).filter((k) => b.at[k]).map((k) => Math.hypot(a.at[k].x - b.at[k].x, a.at[k].y - b.at[k].y)));

console.log('① what the page gets');
{
  const x = hub(), first = x.chart();
  ok(first.ok && same(words(Object.keys(first.at)), ['lead', 'web', 'prices', 'pics']) && same(lines(first), ['lead>pics', 'lead>prices', 'lead>web']) && first.box.w > 0 && same(first.talk, []) && !first.whole.length, '① a team in which nothing was said: everybody has a place, and hangs on the lead', { lines: lines(first), talk: first.talk });
  await x.give('lead', 'web', 'manage:end,set', { over: 'Prices' }); await x.give('lead', 'web', 'manage:words', { over: 'Pictures' }); await x.give('lead', 'prices', 'manage:end', { over: 'team' });
  x.post('web', ['pics']); x.post('pics', ['web'], 'handed'); x.post('lead', ['web', 'prices', 'pics'], 'group');
  const c = x.chart(), web = lineOf(c, 'web', 'prices'), talk = lineOf(c, 'web', 'pics');
  ok(web && web.ab && web.ba && same(web.can, { ab: ['end', 'set'], ba: ['end'] }) && talk && !talk.ab && !talk.ba && talk.weight === 6 && same(talk.can, { ab: ['words'], ba: [] }), '① a line says what each may do to the other, that by a right over the whole team too, and what draws no arrow as well', { web, talk });
  ok(same(words(c.whole), ['prices']) && !lineOf(c, 'prices', 'pics') && lineOf(c, 'lead', 'pics').ab, '① a right over the whole team is a mark on whoever has it, and no arrow to each', { whole: c.whole, lines: lines(c) });
  ok(same(Object.fromEntries(Object.entries(c.managed).map(([k, by]) => [wordOf(k), words(by)])), { web: ['lead', 'prices'], prices: ['lead', 'web'], pics: ['lead', 'prices'] }), '① who may manage each of them, whoever leads first', c.managed);
  const row = c.talk.find((r) => words([r.a, r.b]).sort().join() === 'pics,web');
  ok(row && row.direct === 1 && row.handed === 1 && row.group === 0 && c.talk.length === 4 && c.talk.every((r) => c.at[r.a] && c.at[r.b]) && !J(c).includes('Harbour'), '① the counts of each two, under the names the team\'s list has them by: only how many, and when the last one was', c.talk);
  const bare = over('a: at(r.a), b: at(r.b)', 'a: r.a, b: r.b', 'bare-ids'), r = hub({ P: bare }); r.post('web', ['pics']); const o = r.chart();
  ok(!lines(o).some((l) => l.includes('web-pics')), 'RED control: with the ids the messages have, no line of the picture is found for them', lines(o));
}

{
  // «over the whole team», given on by one whose own right is made less: over whom that one has it still, by an arrow, and no mark. And while nobody leads nobody has a right
  const x0 = hub(); await x0.give('lead', 'web', 'manage:end', { over: 'team', pass: true }); await x0.give('web', 'pics', 'manage:end', { over: 'team' }); const all = x0.chart(); x0.tg.writeLed(x0.T, 'a right', (led) => ({ ...led, manage: led.manage.map((r) => (r.to === key('web') ? { ...r, over: [key('prices')] } : r)) })); const c = x0.chart();
  ok(same(words(all.whole), ['web', 'pics']) && !c.whole.length && lineOf(c, 'prices', 'pics').ba && lineOf(c, 'web', 'prices').ab, '① over the whole team by one whose own right is made less: an arrow to whom it is over still, and no mark', { was: all.whole, lines: lines(c), whole: c.whole });
  const lone = async (o) => { const y = hub(o); await y.give('lead', 'prices', 'manage:end', { over: 'team' }); await y.give('lead', 'web', 'manage:end', { over: 'Pictures' }); y.tg.setTeamLead(y.T, null); y.tg.unbind(y.T, key('lead'), { by: 'person' }); const g = y.chart(); return [words(g.whole), lines(g).filter((l) => /[<>]/.test(l)), Object.values(g.managed).flat().length]; }, nobody = await lone(), red = await lone({ P: over('.filter((r) => S.has(k, r.act))', '', 'whatever-the-record-says') });
  ok(same(nobody, [[], [], 0]), '① while nobody leads there is no arrow and no mark, whatever the record keeps for whoever comes', nobody); ok(same(red[0], ['prices']), 'RED (the record alone is asked): «manages all» stands on the card of one that may do nothing now', red);
  const o5 = hub(); o5.tg.writeLed(o5.T, 'opened by', (led) => ({ ...led, members: led.members.map((m) => (m.key === key('pics') ? { ...m, by: key('web') } : m)) })); await o5.give('lead', 'web', 'manage:end', { over: 'own' }); const c5 = o5.chart(); ok(lineOf(c5, 'web', 'pics')?.ab === true && !lineOf(c5, 'web', 'prices') && !c5.whole.length, '① a right over those it opens is an arrow to each of them, and to nobody else', lines(c5));
  const x = hub(); x.tg.setTeamLead(x.T, key('pics')); await x.give('pics', 'web', 'manage:end', { over: 'Prices' }); const m = x.chart().managed[key('prices')]; ok(same(words(m), ['pics', 'web']), '① whoever leads is named first, wherever it stands on the list', m);
}

console.log('② one picture for all');
{
  const laid = (P) => { const h = hub({ P }), real = CHART.layout; h.post('web', ['prices']); let n = 0; CHART.layout = (...a) => { n++; return real(...a); }; try { h.chart(); h.chart(); return n; } finally { CHART.layout = real; } }, once = laid(TP), each = laid(over('let picture = still && !(goesOn(had) && Math.abs(clock() - had.at) >= PACE_MS) ? had.picture : null;', 'let picture = null;', 'laid-each-time')); ok(once === 1 && each === 2, '② two pages that ask are one layout. RED (nothing is kept): each page costs one', { once, each });
  // PURE lets nobody go further than a stride at once. The two that stand furthest from each other write forty messages, the lead five with each: the next looks go on, though nothing else is new
  const meets = (P) => {
    const h = hub({ P }), first = h.chart(), ws = ['web', 'prices', 'pics'], d = (c, a, b) => Math.round(Math.hypot(c.at[key(a)].x - c.at[key(b)].x, c.at[key(a)].y - c.at[key(b)].y)), two = [['web', 'prices'], ['web', 'pics'], ['prices', 'pics']].sort((p, q) => d(first, ...q) - d(first, ...p))[0];
    for (let i = 0; i < 40; i++) h.post(two[0], [two[1]]); for (const w of ws) for (let i = 0; i < 5; i++) h.post('lead', [w]); const looks = []; let c = null; do { c = h.chart(); looks.push(d(c, ...two)); } while (c.more && looks.length < 40); const then = h.chart();
    return { first: d(first, ...two), more: first.more, looks, lead: ws.map((w) => d(c, 'lead', w)), stands: same(then.at, c.at) && !then.more };
  };
  const come = meets(TP), stay = meets(over('let picture = still && !(goesOn(had) && Math.abs(clock() - had.at) >= PACE_MS) ? had.picture : null;', 'let picture = still ? had.picture : null;', 'never-finished'));
  ok(come.first > 400 && come.more === undefined && come.looks.length > 1 && come.looks.length <= CH.GO_ON && come.looks.at(-1) <= CHART.W + CHART.GAP_X && come.stands, `② the two that write most stand side by side, as near as two cards may, once the looks have gone on: ${come.first} apart, then ${come.looks.join(', ')}, and there they stay`, come);
  ok(stay.looks.at(-1) === stay.looks[0] && stay.looks.at(-1) > CHART.W + CHART.GAP_X + CHART.STRIDE, 'RED control: with the same picture for the same facts, the thickest line stays the longest, however often it is looked at', { ...stay, looks: stay.looks.slice(0, 4) });
  // three pages that look at one moment: one picture, though somebody goes on in the next
  const crowd = (P) => { const h = hub({ P }), first = h.chart(), ks = Object.keys(first.at).filter((k) => k !== key('lead')).map(wordOf); for (let i = 0; i < 40; i++) h.post(ks[0], [ks[1]]); const c = [h.chart(), h.look(), h.look()]; return { more: c[0].more === true, one: c.every((x) => same(x.at, c[0].at)), next: !same(h.chart().at, c[0].at) }; };
  const calm = crowd(TP), rush = crowd(over('goesOn(had) && Math.abs(clock() - had.at) >= PACE_MS', 'goesOn(had)', 'a-picture-a-page')); ok(same(calm, { more: true, one: true, next: true }) && !rush.one, '② however many pages look at one moment, they have the same picture, and the next one comes a while later. RED (each look lays the next): the cards go a stride a page', { calm, rush });
  // whoever is pushed back at each picture would be asked for ever
  const asks = (to, name) => { const h = hub({ P: over('h.picture.short && h.went < GO_ON', to, name) }); let n = 0; do n++; while (h.chart().more && n < 60); return n; }, ends = [asks('h.went < GO_ON', 'somebody-is-always-short'), asks('true', 'and-no-end-to-it')]; ok(ends[0] === CH.GO_ON + 1 && ends[1] === 60, `② …and where somebody never comes all the way, it is said no more after ${CH.GO_ON} pictures over the same facts. RED (no end to it): every page asks as long as it is looked at`, ends);
  const x = hub(); x.post('web', ['prices']); const a = x.chart(), b = x.chart(); ok(same(a, b), '② asked twice, one answer');
  for (let i = 0; i < 3; i++) x.post('web', ['pics']); const c = x.chart(); ok(!same(c.at, a.at), '② three messages more are another picture', { was: a.at, is: c.at });
  ok(far(c, a) <= CHART.STRIDE + 60, `② it begins where the last one stood: whoever goes furthest goes ${Math.round(far(c, a))}`);
  const y = hub({ P: over('was: had && (had.pairs || !counted) ? asBefore(had.picture, here, w.team.members) : null', 'was: null', 'anew') }), had = []; for (const m of [['web', 'prices'], ['pics', 'web'], ['lead', 'pics'], ['prices', 'lead']]) { for (let i = 0; i < 5; i++) y.post(m[0], [m[1]]); had.push(y.chart()); }
  const z = hub(), held = []; for (const m of [['web', 'prices'], ['pics', 'web'], ['lead', 'pics'], ['prices', 'lead']]) { for (let i = 0; i < 5; i++) z.post(m[0], [m[1]]); held.push(z.chart()); }
  const jump = (l) => Math.max(...l.slice(1).map((p, i) => far(p, l[i]))); ok(jump(had) > jump(held), `RED control: laid out anew each time they go further: ${Math.round(jump(had))} against ${Math.round(jump(held))}`);
}

console.log('③ while the counts cannot be read');
{
  const x = hub(); for (let i = 0; i < 4; i++) x.post('web', ['prices']); const a = x.chart(); x.off = true; const b = x.chart();
  ok(b.ok && b.talk === null && same(b.at, a.at) && same(b.lines, a.lines), '③ the picture that stands goes on standing, and the counts are said to be unknown, not none', { at: b.at, talk: b.talk });
  x.off = false; x.fails = true; const c = x.chart(); x.chart(); ok(c.ok && c.talk === null && same(c.at, a.at) && x.said.length === 1 && x.said[0].includes('EIO') && !x.said[0].includes('words'), '③ the same where reading them fails: one line of the journal, not one a look, with the code and nothing of a message', x.said);
  x.fails = false; for (let i = 0; i < 6; i++) x.post('pics', ['prices']); const d = x.chart(); ok(d.talk.length === 2 && far(d, a) <= CHART.STRIDE + 60, `③ read again, it goes on from there (${Math.round(far(d, a))})`);
  /** a start of VibeSpace: asked before the message groups are up, and once they are */
  const start = (P) => { const h = hub({ P }); for (let i = 0; i < 6; i++) h.post('web', ['prices']); h.off = true; const early = h.chart(), twice = same(h.chart(), early); h.off = false; return { early, twice, then: h.chart(), first: (() => { const f = hub({ P }); for (let i = 0; i < 6; i++) f.post('web', ['prices']); return f.chart(); })() }; };
  const s = start(TP), r = start(over('was: had && (had.pairs || !counted) ?', 'was: had ?', 'kept-blind')); ok(s.early.ok && s.early.talk === null && s.twice && !same(s.early.at, s.first.at) && same(s.then.at, s.first.at), '③ one that was drawn before they are up is not kept: the first with the counts is laid out as if nobody had asked before', { early: s.early.at, then: s.then.at, first: s.first.at });
  ok(!same(r.then.at, r.first.at), 'RED control: kept, the picture without the counts is where the real one begins');
}

console.log('④ who is on it no more');
{
  const x = hub(); x.post('web', ['prices']); x.post('web', ['pics']); x.chart(); x.tg.unbind(x.T, key('web')); const c = x.chart();
  ok(c.ok && !c.at[key('web')] && !c.talk.length && !c.lines.some((l) => [l.a, l.b].includes(key('web'))) && !(key('web') in c.managed), '④ whoever left takes its lines and its counts along', { at: Object.keys(c.at), talk: c.talk });
  // an id that changes: one goes and one comes in one picture
  const moved = (o) => { const y = hub(o); for (let i = 0; i < 9; i++) y.post('web', ['prices']); const a = y.chart(); y.tg.unbind(y.T, key('pics')); y.tg.bind(y.T, 'claude:c-other-0002'); const b = y.chart(), p = a.at[key('pics')], q = b.at['claude:c-other-0002']; return Math.round(Math.hypot(p.x - q.x, p.y - q.y)); }, own = moved(), red = moved({ P: over('if (gone.length === 1 && come.length === 1)', 'if (false)', 'placed-as-a-new-one') });
  ok(own <= 40 && red > own, `④ one whose id changes keeps its place: ${own} from it (RED: placed as a new one, ${red})`, { own, red });
  // a chat that is cleared, once and twice between two looks: its window has its place in the team and on the chart, and the one of before is still of the team
  const cleared = (o, n = 1) => { const y = hub(o); for (let i = 0; i < 9; i++) y.post('web', ['prices']); const a = y.chart(); let k = key('web'); for (let i = 0; i < n; i++) { const to = `claude:c-web-1${i}`; y.tg.placeMovesOn(k, to, { log() { } }); k = to; } const b = y.chart(), p = a.at[key('web')], q = b.at[k]; return [Math.round(Math.hypot(p.x - q.x, p.y - q.y)), !!b.at[key('web')]]; };
  /** …cleared, looked at, and cleared once more: how far the third stands from where the second stood */
  const again = async (o) => { const y = hub(o), [one, two, three] = [key('web'), 'claude:c-web-21', 'claude:c-web-22']; for (let i = 0; i < 9; i++) y.post('web', ['prices']); y.chart(); y.tg.placeMovesOn(one, two, { log() { } }); const p = y.chart().at; await new Promise((r) => setTimeout(r, 5)); y.tg.placeMovesOn(two, three, { log() { } }); const q = y.chart().at, d = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y)); return { third: d(p[two], q[three]), first: d(p[one], q[one]), apart: d(p[one], p[two]) }; };
  const seen2 = await again(), first2 = await again({ P: over('.sort((a, b) => (rowOf(b).goneAt || 0) - (rowOf(a).goneAt || 0))', '', 'the-first-clear-first') });
  ok(seen2.third <= CHART.STRIDE + 60 && seen2.third < seen2.apart / 2 && first2.third > first2.apart / 2, `④ …and looked at between two clears: the third stands where the second stood (${seen2.third} from it; the first stood ${seen2.apart} away). RED (the first clear is asked first): it takes the spot of the first one, ${first2.third} away`, { seen2, first2 });
  /** a chat is cleared and another member leaves, both seen in one look: how far the window's next one stands from where the window stood */
  const both1 = (o) => { const y = hub(o), next = 'claude:c-web-31'; for (let i = 0; i < 9; i++) y.post('web', ['prices']); const a = y.chart().at; y.tg.placeMovesOn(key('web'), next, { log() { } }); y.tg.unbind(y.T, key('pics')); const b = y.chart().at, d = (p, q) => Math.round(Math.hypot(p.x - q.x, p.y - q.y)); return { next: d(a[key('web')], b[next]), left: d(a[key('pics')], b[next]) }; };
  const LOOP = 'for (const x of [...old].sort((a, b) =>', first3 = both1(), pairs3 = both1({ P: over(LOOP, `{ const g = old.filter((x) => !now.get(x)), c = here.filter((k) => ![...now.values()].includes(k)); if (g.length === 1 && c.length === 1) now.set(g[0], c[0]); } ${LOOP}`, 'one-for-one-first') });
  ok(first3.next <= CHART.STRIDE + 60 && first3.next < first3.left && pairs3.next > pairs3.left, `④ a chat that is cleared and another one that leaves, in one look: the window's next one stands where its window stood (${first3.next} from it). RED (one for one is asked first): it takes the spot of the one that left`, { first3, pairs3 });
  const goes = [cleared(), cleared(undefined, 2)], stays = cleared({ P: over('for (const x of [...old].sort((a, b) => (rowOf(b).goneAt || 0) - (rowOf(a).goneAt || 0))) {', 'for (const x of []) {', 'the-old-one-stays-there') });
  ok(goes.every(([d, both]) => d <= CHART.STRIDE + 60 && both) && stays[0] > Math.max(...goes.map(([d]) => d)), `④ a chat that was cleared: the window's next one stands where it stood (${goes.map(([d]) => d).join(' and ')} from it), and the one of before beside the team as a new one (RED: the old one keeps the spot, ${stays[0]})`, { goes, stays });
  // nothing is kept of a team that is gone
  const held = async (m) => { const y = hub(), T2 = y.tg.createTeam({ title: 'Quay' }).id, C = m.create({ where: ({ team: id }) => { const team = y.tg.ledOf(id), raw = team && y.tg.get(id); return team ? { ok: true, tk: y.tg, T: id, raw, team, here: raw.sessions } : { ok: false, code: 'no_team' }; }, talk: () => [] }); C.chart(y.T); C.chart(T2); const both = C.held().length; await y.tg.remove(y.T); C.chart(T2); const one = C.held().length; await y.tg.remove(T2); C.chart(T2); return [both, one, C.held().length]; };
  const keeps = await held(at(HF)), leaks = await held(MK.load(HF, anchored(text(HF), 'if (!w.tk.ledOf(T)) { last.delete(T); dark.delete(T); }', ';', 'never-forgets'), 'never-forgets')); ok(same(keeps, [2, 1, 0]) && leaks[1] === 2, '④ of a team that is gone nothing is kept, whoever asks next (RED: it stays in memory)', { keeps, leaks });
  const no = x.press.chart('T-none'), plain = x.tg.create({ title: 'No team' }).id; ok(no.code === 'no_team' && x.press.chart(plain).ok === false, '④ a team that is not there, and a Task Group that is none, have no chart', { no, plain: x.press.chart(plain) });
}

report();
