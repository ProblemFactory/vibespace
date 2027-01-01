#!/usr/bin/env node
// test-team-evenings — THE CHART OF A TEAM ON AN EVENING THAT IS OVER (`GET /api/teams/:id/chart?day=`; PURE src/team-then.js, src/team-talk.js `evenings`, ORCH src/server/team-chart.js): who was there, under which label, who led what, and who wrote to whom in the seven days up to it.
// In this process, the product's own: the Task Group store, its book of decisions, the labels, the acts of a team, the counts of messages, the chart. Stood in for: the program of a conversation, and the clock of the days (twelve of them go by in a second).
//   ① how long the messages are counted and kept · ② played by chance: each evening is the team as it stood then, held against what was written down that evening · ③ whoever stands there now stood there then; what is over is another no more · ④ what cannot be shown
// Run: node scripts/test-team-evenings.mjs [teams] [seed]
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), J = (v) => JSON.stringify(v), require = createRequire(import.meta.url), file = (f) => path.join(REPO, f), at = (f) => require(file(f)), text = (f) => fs.readFileSync(file(f), 'utf8');
const { ok, report } = checker(), say = console.log.bind(console), same = (a, b) => J(a) === J(b); process.env.HOME = scratchHome('evenings-home');
const DAY = 864e5, real = Date.now.bind(Date); let shift = 0; Date.now = () => real() + shift;   // (every clock of this process: the store's, the book's, the chart's)
const CF = 'src/server/team-chart.js', KF = 'src/team-talk.js', CH = at(CF), TALK = at(KF), TR = at('src/team-record.js'), LAB = at('src/team-labels.js'), TA = at('src/server/team-acts.js'), WHO = at('src/server/who-acts.js'), TRAIL = at('src/server/trail.js'), { sameConversation } = at('src/task-membership.js'), { TaskGroupManager } = at('src/task-groups.js');
const M = mutantCopies('team-evenings', REPO), cut = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const scene = async (run) => { try { await run(); } catch (e) { ok(false, 'the scene runs to its end', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };
const hush = async (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { return await f(); } finally { console.log = l; console.warn = w; } };
const K = (n) => `claude:c-${n}`, LEAD = K('lead'), KEYS = ['ada', 'bea', 'cai', 'dor', 'eli'].map(K), NAMES = { [LEAD]: 'The lead', [KEYS[0]]: 'Ada', [KEYS[1]]: 'Bea', [KEYS[2]]: 'Cai', [KEYS[3]]: 'Dor', [KEYS[4]]: 'Eli' }, dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const YOU = (fn) => WHO.as(WHO.ofFrontend({ id: 'desk', name: 'My desk' }), fn, 'a suite'), BY = (k, fn) => WHO.as(WHO.again({ kind: 'agent', id: k.slice(7), name: NAMES[k] }), fn, 'a suite');
const dice = (seed) => { let s = seed >>> 0; const n = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { in: (p) => n() < p, of: (l) => l[Math.floor(n() * l.length)], n: (k) => Math.floor(n() * k) }; };

let made = 0;
async function hub({ C = CH, W = TALK } = {}) {
  const dir = scratchDir(`evenings-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), live = new Map(), x = { dir, tg, groups: [{}, {}], said: [], off: new Set() };
  for (const k of Object.keys(NAMES)) live.set(`w-${k}`, { backend: 'claude', id: k.slice(7), name: NAMES[k], mode: 'chat', cwd: dir, _permissionMode: 'auto', _pickedModel: 'opus' });
  const T = x.T = await YOU(async () => { const id = tg.createTeam({ title: 'Harbour works' }).id; for (const k of [LEAD, ...KEYS.slice(0, 4)]) tg.bind(id, k); tg.setTeamLead(id, LEAD); tg.writeLed(id, 'more members', (led) => TR.withLimits(led, { most: 20 })); return id; });
  x.a = TA.create({ tasks: () => tg, verbs: {}, sessions: () => live, keyOf: (s) => `${s.backend}:${s.id}`, press: async () => ({ ok: true }), modelOf: () => 'opus', programs: () => ['claude'], agentFacts: () => ({ chat: true, model: 'opus', rows: [{ id: 'opus' }], accountId: null, accountType: async () => 'subscription', takesOf: () => ['low'], fixedOf: () => null }), realpath: async (p) => p, rowOf: () => ({ asks: 0, turn: 'idle' }), belt: (t, n) => String(t).slice(0, n), block: String, when: String });
  x.led = () => tg.ledOf(T); x.here = () => tg.get(T).sessions; x.label = (act, o) => BY(LEAD, () => x.a.label({ act, ...o }, { sessionKey: LEAD })); x.move = (members, to) => BY(LEAD, () => x.a.move({ members, to }, { sessionKey: LEAD }));
  /** one writes to another: `g` a group of theirs */
  x.write = (a, b, g = 0) => { const ms = Date.now(), here = x.here(), teamOf = (id) => (here.some((k) => k.endsWith(id)) ? T : null), t = W.withMessage(x.groups[g].talk, { from: a.slice(7), to: [b.slice(7)], kind: 'direct', at: ms, day: dayOf(ms), teamOf }); if (t) { x.groups[g].talk = t; x.said.push([dayOf(ms), ...[a, b].sort()]); } };
  const known = (k) => ({ live: live.has(`w-${k}`) ? { webuiName: NAMES[k], nameExplicit: true, cliTitle: null, cwd: '/' } : null, custom: NAMES[k] || '', said: '' });
  x.chart = C.create({ where: ({ team }) => (tg.ledOf(team) ? { ok: true, tk: tg, T: team, team: tg.ledOf(team), here: tg.get(team).sessions } : { ok: false, code: 'no_team' }), talk: (team, here, day) => W.pairsOf(x.groups, { team, day: day || dayOf(Date.now()), here }), evenings: (team) => W.evenings(x.groups, { team, today: dayOf(Date.now()) }), stood: async (heads, ms) => { x.asked = (x.asked || 0) + 1; await tg.persisted(); return TRAIL.of(dir).ask('stood', { heads, at: ms }); }, zone: () => 'UTC', runs: (k) => !x.off.has(k), known, now: () => Date.now(), log() { } }).chart;
  /** THE TEAM AS IT STANDS NOW, in plain words: what an evening is held against */
  x.stands = () => { const led = x.led(), here = [...x.here()].sort(), tree = LAB.treeOf(led, x.here(), sameConversation), ls = (led.labels || []).filter((l) => !l.away); return { here, lead: led.lead, labels: ls.map((l) => [l.name, l.up ? (ls.find((y) => y.id === l.up) || {}).name : null, (tree.labels.find((y) => y.id === l.id) || {}).lead || null]).sort(), under: here.map((k) => [k, (ls.find((l) => l.id === (tree.ones.find((m) => m.key === k) || {}).lid) || {}).name || null]) }; };
  return x;
}
/** …and the same out of the answer of an evening */
const shownBy = (c, here) => { const ls = c.boxes || [], of = (id) => (ls.find((l) => l.id === id) || {}).name || null, lid = (k) => Object.entries(c.under || {}).find(([, l]) => l.some((m) => m.key === k)); return { here: Object.keys(c.names).sort(), lead: c.lead, labels: ls.map((l) => [l.name, l.up ? of(l.up) : null, l.lead]).sort(), under: Object.keys(c.names).sort().map((k) => [k, lid(k) ? of(lid(k)[0]) : null]) }; };

say('① how long messages are counted, and kept');
await scene(async () => {
  const teamOf = () => 'T-1', one = (talk, n, W = TALK) => { const ms = Date.UTC(2027, 0, 1, 12) + n * DAY; return W.withMessage(talk, { from: 'a', to: ['b'], kind: 'direct', at: ms, teamOf }); }, day = (n) => dayOf(Date.UTC(2027, 0, 1) + n * DAY), sum = (talk, n, W = TALK) => W.pairsOf([{ talk }], { team: 'T-1', day: day(n) }).reduce((m, r) => m + r.direct, 0);
  let talk = null; for (let n = 0; n < 30; n++) talk = one(talk, n); ok(Object.keys(talk).length === 15 && talk.from === day(16) && sum(talk, 29) === 7 && sum(talk, 22) === 7 && same(TALK.evenings([{ talk }], { team: 'T-1', today: day(29) }), Array.from({ length: 8 }, (_, i) => day(22 + i))), 'one a day for a month: two weeks are kept, seven days are counted up to each of the last eight evenings', [Object.keys(talk).length, talk.from, TALK.evenings([{ talk }], { team: 'T-1', today: day(29) })]);
  const old = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [day(23 + i), { 'T-1 a b': { direct: 1, last: 1 } }])); ok(same(TALK.evenings([{ talk: old }], { team: 'T-1', today: day(29) }), [day(29)]) && same(TALK.evenings([{ talk: one(old, 30) }], { team: 'T-1', today: day(31) }), [day(29), day(30), day(31)]) && sum(one(old, 30), 30) === 7, 'a record from when seven days were kept: an evening whose seven days are not all there is none; each day that goes by gives one more', TALK.evenings([{ talk: one(old, 30) }], { team: 'T-1', today: day(31) }));
  ok(same(TALK.evenings([{ talk }, { talk: old }], { team: 'T-1', today: day(29) }), [day(29)]) && TALK.evenings([{ talk: old }], { team: 'T-2', today: day(29) }).length === 8, 'of several groups the one that is known for the shortest time says it, and one in which nobody of that team wrote says nothing');
});

say('② played by chance');
async function play(seed, O = {}) {
  const d = dice(seed), h = await hub(O), labels = () => (h.led().labels || []).filter((l) => !l.away), then = new Map(); let n = 0;
  for (let day = 0; day < 12; day++) {
    for (let i = 0, k = 2 + d.n(5); i < k; i++) {
      const l = d.of(labels()) || null, m = d.of(KEYS), name = NAMES[m], inIt = h.here().includes(m), what = d.of(['new', 'new', 'move', 'move', 'lead', 'rename', 'up', 'out', 'in', 'top', 'away']);
      if (what === 'new') await h.label('new', { name: `L${++n}`, ...(l && d.in(0.4) ? { under: l.name } : {}) }); else if (what === 'move' && inIt) await h.move([name], l && d.in(0.8) ? l.name : 'none'); else if (what === 'out' && inIt && d.in(0.5)) await YOU(async () => { h.tg.unbind(h.T, m); }); else if (what === 'in' && !inIt) await YOU(async () => { h.tg.bind(h.T, m, { by: 'person' }); });
      else if (what === 'top' && d.in(0.1)) { /* whoever leads the team stays: the acts below are theirs */ } else if (l && what === 'lead' && inIt) await h.label('lead', { label: l.name, lead: d.in(0.3) ? 'none' : name }); else if (l && what === 'rename') await h.label('rename', { label: l.name, name: `L${++n}` }); else if (l && what === 'up') await h.label('move', { label: l.name, under: (d.of(labels()) || l).name }); else if (l && what === 'away' && d.in(0.4)) await h.label('away', { label: l.name });
    }
    for (let i = 0, k = d.n(8); i < k; i++) { const a = d.of(h.here()), b = d.of(h.here()); if (a !== b) h.write(a, b, d.n(2)); }
    then.set(dayOf(Date.now()), h.stands()); shift += DAY;
  }
  shift -= DAY; const now = await h.chart(h.T, { form: 'wide' }); if (!now.ok || (now.days || []).length !== 8) return { seed, days: now.days || now }; const today = dayOf(Date.now());
  for (const { day } of now.days.slice(0, -1)) {
    const c = await h.chart(h.T, { form: d.of(['wide', 'tall']), day }), want = then.get(day); if (!c.ok) return { seed, day, c }; const got = shownBy(c, want); if (!same(got, want)) return { seed, day, got, want };
    const from = dayOf(Date.parse(`${day}T00:00:00Z`) - 7 * DAY), pairs = new Map(); for (const [x, a, b] of h.said) if (x > from && x <= day && want.here.includes(a) && want.here.includes(b)) pairs.set(`${a} ${b}`, (pairs.get(`${a} ${b}`) || 0) + 1); const talk = Object.fromEntries(c.talk.map((r) => [[r.a, r.b].sort().join(' '), r.direct])); if (!same(Object.entries(talk).sort(), [...pairs].sort())) return { seed, day, talk, pairs: [...pairs] };
    const top = (k) => { let l = (c.boxes || []).find((y) => (c.under[y.id] || []).some((m) => m.key === k)); return l ? l.id : k; }, drawn = new Set([...want.here.map((k) => (k === want.lead ? k : top(k))), ...(c.boxes || []).map((l) => l.id)]); if (!same(Object.keys(c.at).sort(), [...drawn].sort())) return { seed, day, drawn: Object.keys(c.at).sort(), want: [...drawn].sort() };
  }
  void today; return null;
}
const [n1, s1] = process.argv.slice(2).map(Number), seeds = s1 ? [s1] : Array.from({ length: n1 || 12 }, (_, i) => i + 1), many = (O, l = seeds) => hush(async () => { for (const s of l) { shift = 0; const r = await play(s, O); if (r) return r; } return null; });
await scene(async () => { const r = await many({}); ok(!r, `${seeds.length} teams, twelve days each: every evening of the last week is the team as it stood then, and the messages are those of its seven days`, r); });
await scene(async () => {
  for (const [name, O] of [['the team of now stands on it', { C: cut(CF, 'team = TR.read(led, here), S = RIGHTS.standing(team, here), w1', 'team = w.team, S = RIGHTS.standing(team, here), w1', 'team-of-now') }], ['what was said until now is counted', { W: cut(KF, 'if (d > back(day, DAYS) && d <= day) for', 'if (d > back(day, DAYS)) for', 'until-now') }], ['eight days are counted', { W: cut(KF, 'if (d > back(day, DAYS) && d <= day) for', 'if (d > back(day, DAYS + 1) && d <= day) for', 'eight-days') }]]) { const r = await many(O, [1, 2, 3, 4, 5, 6]); ok(!!r, `RED (${name}): a play finds it`, r); }
});

say('③ the places');
await scene(async () => {
  shift = 0; const h = await hub(); await h.label('new', { name: 'Web' }); await h.move(['Ada'], 'Web'); for (let day = 0; day < 9; day++) { h.write(LEAD, KEYS[1]); h.write(LEAD, KEYS[2]); h.write(KEYS[0], KEYS[1]); shift += DAY; } const now = await h.chart(h.T, {}), day = now.days[2].day, was = await h.chart(h.T, { day }), asked = h.asked; h.off.add(KEYS[3]); const again = await h.chart(h.T, { day }), then = await h.chart(h.T, {});
  ok(same(Object.keys(now.at).sort(), Object.keys(was.at).sort()) && Object.keys(now.at).every((k) => Math.abs(now.at[k].x - was.at[k].x) < 2 && Math.abs(now.at[k].y - was.at[k].y) < 2) && was.day === day && was.stopped.length === 0, 'whoever stands there now stood there then', [now.at, was.at]); ok(same(again.at, was.at) && h.asked === asked && !(KEYS[3] in then.at), 'an evening is read once, and is another no more: one that is stopped since stands on it still', [h.asked, asked]);
  const name = NAMES[KEYS[0]]; NAMES[KEYS[0]] = 'Ada of the north'; const other = await h.chart(h.T, { day }); NAMES[KEYS[0]] = name; ok(was.names[KEYS[0]] === name && other.names[KEYS[0]] === 'Ada of the north' && Object.values(other.under).flat().some((m) => m.name === 'Ada of the north') && same(other.at, was.at) && h.asked === asked, 'the places are kept, and what each is called is asked at every answer', [other.names, h.asked]);
});

say('④ what cannot be shown');
await scene(async () => {
  shift = 0; const h = await hub(); const first = await h.chart(h.T, {}); ok(first.ok && !('days' in first) && (await h.chart(h.T, { day: dayOf(Date.now() - DAY) })).code === 'bad_args' && (await h.chart(h.T, { day: 'x' })).code === 'bad_args', 'a team of today has no evening yet; a day from before it was there, and what is no day, are refused', first.days);
});
report('test-team-evenings');
process.exit(process.exitCode || 0);
