#!/usr/bin/env node
// A TEAM IS ONE ROW OF THE USAGE WINDOW, and the figure of `vibespace-team spent` (the person's word of 2026-12-31). In-process: the real Task Groups, ledger, turn log, acts and usage route; no maker is asked.
//   ① who is of a team from when to when · ② the same figure at both places, member by member · ③ every road of the ledger gives one answer, and nothing else of it moves · ④ an hour that is cut in two is not guessed at, and read from the disk once
//   ⑤ what stays a row of its own, a team that is put away · ⑥ the route: the crosses too, and no other reader of the ledger hears of teams
import { anchored, landingWriter, scratchDir, scratchHome } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(import.meta.dirname, '..'), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('uteams-home');
const { ok: said, report } = checker(), ok = (is, name, more) => said(!!is, name, more), J = JSON.stringify, same = (a, b) => J(a) === J(b), M = mutantCopies('usage-teams', REPO);
const PF = 'src/team-people.js', PEOPLE = at(PF), UT = at('src/usage-teams.js'), NOW_TEAMS = at('src/server/usage-teams.js'), TA = at('src/server/team-acts.js'), TL = at('src/server/turn-log.js'), L = at('src/turn-lines.js'), OPS = at('src/server/conversation-ops.js'), { UsageHistory } = at('src/usage-history.js'), { TaskGroupManager } = at('src/task-groups.js');
const H = 3600e3, D = 24 * H, Q = 15 * 60e3, NOW = Date.now(), T0 = Math.floor(NOW / Q) * Q, key = (c) => `claude:${c}`, near = (a, b) => Math.abs(a - b) < 0.02, LOUD = [console.log, console.warn];
const quiet = async (fn) => { console.log = console.warn = () => { }; try { return await fn(); } finally { [console.log, console.warn] = LOUD; } };
const LEAD = key('c-lead'), OLD = key('c-old'), ONE = key('c-one'), TWO = key('c-two'), GONE = key('c-gone'), COPY = key('c-copy'), NAMES = { [LEAD]: 'The lead', [ONE]: 'Web page', [TWO]: 'Pictures', [GONE]: 'Prices', [COPY]: 'Maps' };
/** the quarter-hour in which somebody came in and somebody went, five minutes into it: a turn runs over each of the two moments */
const IN = T0 - 3 * D + 5 * 60e3, OUT = T0 - 2 * D + 5 * 60e3, CLEARED = T0 - 1.5 * D + 2 * 60e3, CHANGED = T0 - 4 * D;

let made = 0;
/** requests: [conversation, when, output tokens in thousands, { origin, turn: its id where a turn is to be seen }] */
async function world({ rows, old = [], group = null, born = NOW - 20 * D } = {}) {
  const dir = scratchDir(`uteams-${++made}`), data = path.join(dir, 'data'); fs.mkdirSync(path.join(data, 'usage-history'), { recursive: true });
  const files = new Map(), put = (f, ts, l) => files.set(f, [...(files.get(f) || []), [ts, J(l)]]); let n = 0;
  put(L.fileOf(L.monthOf(born)), born, L.hubLine('up', born)); for (const [was, now, when] of [['c-old', 'c-one', CLEARED], ['c-first', 'c-copy', CHANGED]]) if (when > born) put(L.fileOf(L.monthOf(when)), when, L.movedLine({ was, now, at: when }));
  const turns = new Map(); for (const [sid, ts, k, o = {}] of [...rows, ...old]) {
    put(`events-${L.monthOf(ts)}.ndjson`, ts, { rid: `r${++n}`, mid: `m${n}`, ts, sid, be: 'claude', mode: 'chat', model: o.model || 'claude-opus-4-8', acct: null, atype: 'global', cwd: `/srv/${sid}`, i: 0, cw5: 0, cw1: 0, cr: 0, o: k * 1000, origin: o.origin || 'main' });
    if (o.turn) { const t = turns.get(o.turn) || { sid, from: ts, till: ts }; t.from = Math.min(t.from, ts); t.till = Math.max(t.till, ts); turns.set(o.turn, t); }
  }
  for (const [t, x] of turns) if (x.from > born) { const f = L.fileOf(L.monthOf(x.from)); put(f, x.from - 1000, L.startLine({ t, sid: x.sid, at: x.from - 1000, by: { kind: 'person' } })); put(f, x.till + 1000, L.endLine({ t, at: x.till + 1000, end: 'done' })); }
  for (const [f, l] of files) fs.writeFileSync(path.join(data, 'usage-history', f), l.sort((a, b) => a[0] - b[0]).map((x) => x[1] + '\n').join(''));
  const ledger = new UsageHistory({ dataDir: data, homeDir: process.env.HOME, resolveAccount: () => null }), turnLog = TL.create({ dir: ledger.dir, writer: landingWriter(), usageHistory: ledger, log: () => { } });
  const tg = await quiet(() => new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') })), G = tg.createTeam({ title: 'Harbour works' }, {}).id; for (const k of [LEAD, ONE, TWO, COPY]) tg.bind(G, k); tg.setTeamLead(G, LEAD); tg.get(G).createdAt = NOW - 10 * D;
  const row = (k, when, by, more = {}) => ({ key: k, for: null, by, at: when, ...more });
  tg.writeLed(G, 'a trial', (led) => ({ ...led, members: [row(LEAD, NOW - 10 * D, null), row(OLD, NOW - 6 * D, LEAD, { goneOn: ONE, goneAt: CLEARED }), row(ONE, NOW - 6 * D, LEAD), row(TWO, IN, ONE), row(COPY, NOW - 8 * D, LEAD)] }));
  tg.get(G).left = [{ k: GONE, by: 'archive', at: OUT }]; if (group) group(tg, G);
  const acts = TA.create({ tasks: () => tg, verbs: {}, sessions: () => new Map(), keyOf: () => null, nameOf: (k) => NAMES[k] || null, turnLog: () => turnLog, room: async () => ({ ok: false }), belt: (t, max) => String(t).slice(0, max), when: (ms) => new Date(ms).toISOString(), zoneMin: () => 0, log: () => { } });
  const teams = (o = {}) => NOW_TEAMS.teamsNow({ tasks: tg, nameOf: (k) => NAMES[k] || null, ...o });
  return { dir, data, tg, G, ledger, acts, teams, spent: (from) => quiet(() => acts.spent({ since: new Date(from).toISOString() }, { sessionKey: LEAD, conversationId: 'c-lead' })), by: (from, o = {}) => ledger.aggregateAsync({ from, teams: teams(), ...o }) };
}
const min = 60e3, ROWS = [
  ['c-lead', T0 - 2 * D, 10, { turn: 'e1' }], ['c-lead', T0 - 2 * D + min, 5, { origin: 'subagent' }],
  ['c-old', T0 - 5 * D, 20, { turn: 'a1' }], ['c-old', CLEARED - min, 3, { turn: 'a2' }], ['c-old', CLEARED + min, 4, { turn: 'a2', origin: 'subagent' }], ['c-one', CLEARED + 3 * min, 30, { turn: 'a3' }],   // (a helper goes on behind the clear)
  ['c-two', IN - 2 * min, 100, { turn: 'b1' }], ['c-two', IN + 2 * min, 7, { turn: 'b1' }], ['c-two', IN + 3 * H, 8, { turn: 'b2' }],   // (one turn runs over the moment in which it came in)
  ['c-gone', T0 - 3 * D, 40, { turn: 'd1' }], ['c-gone', OUT - 2 * min, 6, { turn: 'd2' }], ['c-gone', OUT + 2 * min, 200, { turn: 'd2' }],   // (…and one over that in which it went)
  ['c-first', CHANGED - H, 9], ['c-first', CHANGED + H, 300], ['c-copy', CHANGED + 2 * H, 1, { turn: 'f1' }],   // (its id changed; the old one was taken up again)
  ['c-out', T0 - D, 50, { turn: 'g1' }],
];
const changed = (tg) => tg.rekeyConversation(key('c-first'), COPY, { at: CHANGED }), FROM = T0 - 7 * D;
const w = await world({ rows: ROWS, group: changed }), teamIn = (a) => a.groups.session.find((r) => r.team), figs = (l) => Object.fromEntries(l.map((m) => [m.name, [m.requests, m.tokens ?? m.totalTokens, Math.round((m.usd ?? m.cost) * 1000) / 1000]]).sort());

console.log('① who is of a team, from when to when');
{
  const base = { members: [{ key: OLD, goneOn: ONE, at: 100 }, { key: ONE, at: 300 }, { key: TWO, at: 200, by: OLD }], here: [LEAD, ONE, TWO], left: [{ k: GONE, by: 'person', at: 500 }, { k: key('c-when'), by: 'person', at: 0 }], createdAt: 50 }, P = PEOPLE.peopleOf(base), spans = (P, o) => PEOPLE.spansOf(P, o).map((s) => [s.sid, s.key.slice(7), s.from, s.till === Infinity ? null : s.till]).sort();
  ok(same(spans(P), [['c-gone', 'c-gone', 50, 500], ['c-lead', 'c-lead', 50, null], ['c-old', 'c-one', 100, null], ['c-one', 'c-one', 100, null], ['c-two', 'c-two', 200, null]]) && P.openerOf(TWO) === ONE && P.left.get(key('c-when')) === 0, 'from when it came in, else from when the team was made, to when it left; a cleared one under the id it goes on with; of one that left at a time that nobody knows, nothing', spans(P));
  const before = [{ was: 'x', now: 'y', at: 120 }, { was: 'y', now: 'c-one', at: 150 }, { was: 'x', now: 'c-out', at: 400 }, { was: 'x', now: 'c-gone', at: 480 }]; ok(same(spans(P, { before, until: 450 }).filter((s) => ['x', 'y'].includes(s[0])), [['x', 'c-one', 100, 120], ['x', 'c-gone', 401, 450], ['y', 'c-one', 100, 150]].sort()), 'ids that changed: each stretch under an old one is whose it was then, and no more; the team\'s own end ends all', spans(P, { before, until: 450 }));
  const two = UT.compile([{ id: 'A', spans: [{ sid: 's', key: 's', from: 0, till: 900 }] }, { id: 'B', spans: [{ sid: 's', key: 's', from: 500, till: Infinity }] }]); ok(two.at('s', 499).row === 'team:A' && two.at('s', 500).row === 'team:B' && two.at('s', -1) === null && two.at('t', 5) === null && two.splits('s', 400, 600) && !two.splits('s', 500, 800) && !two.splits('s', 10, 400) && two.splits('s', -5, 5), 'two teams one after the other: the later coming in ends the first; an hour that lies over the change is of two rows');
}

console.log('② one figure at both places');
{
  const s = await w.spent(FROM), a = await w.by(FROM), row = teamIn(a), m = figs(row.members); for (const x of a.groups.session) console.log(`   | ${x.key} ${x.name || ''} ${x.requests} req ${x.totalTokens} tok $${x.cost.toFixed(2)}${x.members ? ' = ' + x.members.map((k) => `${k.name} ${k.totalTokens}`).join(' + ') : ''}`);
  ok(s.ok && same(m, figs(s.members)) && same(Object.keys(m).sort(), ['Maps', 'Pictures', 'Prices', 'The lead', 'Web page']), 'member by member the requests, the tokens and the dollars of `vibespace-team spent`: one that came in and one that left in the middle of a turn, a cleared one, one whose id changed', { window: m, spent: figs(s.members) });
  ok(row.requests === s.total.requests && row.totalTokens === s.total.tokens && near(row.cost, s.total.usd) && row.totalTokens === 143000 && same([m.Pictures[1], m.Prices[1], m['Web page'][1], m.Maps[1]], [15000, 46000, 57000, 10000]), '…and of the whole; the part of each is what was sent in the team, to the request', { row: [row.requests, row.totalTokens], s: s.total });
  const later = T0 - 2.5 * D, s2 = await w.spent(later), a2 = await w.by(later); ok(same(figs(teamIn(a2).members), figs(s2.members)) && teamIn(a2).totalTokens < row.totalTokens, 'the same over a shorter time', { window: figs(teamIn(a2).members), spent: figs(s2.members) });
  const young = await world({ rows: ROWS, group: changed, born: T0 - 12 * H }), s3 = await young.spent(FROM), a3 = await young.by(FROM); ok(s3.members.length === 5 && same(figs(teamIn(a3).members), figs(s3.members)) && same(figs(s3.members), m), 'where the turn log is younger than all of this the command says the same: a cleared chat is one member there, and an id that changed is known by the list of the Task Groups', { window: figs(teamIn(a3).members), spent: s3.members.map((x) => [x.name, x.tokens]) });
  const red = async (from, to, name) => { const f = 'src/server/usage-teams.js', mod = M.load(f, anchored(text(f), "require('../team-people.js')", `require(${J(M.write(PF, anchored(text(PF), from, to, name), name + '-in'))})`, name), name + '-teams'); const r = await w.ledger.aggregateAsync({ from: FROM, teams: mod.teamsNow({ tasks: w.tg, nameOf: (k) => NAMES[k] || null }) }); return teamIn(r).totalTokens - row.totalTokens; };
  const reds = { 'its coming in is not asked': await red('Math.max(from, P.came(key))', 'from', 'always-of-it'), 'its leaving is not asked': await red(', P.left.get(key) || Infinity)', ')', 'for-ever-of-it'), 'a changed id is not asked': await red('if (key) put(was, key,', 'if (false) put(was, key,', 'the-old-id-is-nobody') };
  ok(same(Object.values(reds), [100000, 200000, -9000]), 'RED CONTROLS: each of the three rules left out moves the team\'s sum away from that of the command', reds);
}

console.log('③ every road gives one answer');
{
  const from = FROM, o = { pivots: [['session', 'origin'], ['day', 'session'], ['origin', 'day']] }, cells = await w.by(from, o), rows = await w.by(from, { ...o, rows: true }), sync = w.ledger.aggregate({ from, teams: w.teams(), ...o }), plain = await w.ledger.aggregateAsync({ from, ...o });
  const r6 = (x) => JSON.parse(J(x, (k, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v)));
  ok(cells.fromCells && !rows.fromCells && same(r6(cells.groups), r6(rows.groups)) && same(r6(cells.pivots), r6(rows.pivots)) && same(r6(sync.groups), r6(rows.groups)), 'the cells, the rows and the one that waits for nobody: the same rows, members and crosses', [[cells, rows, 'groups'], [cells, rows, 'pivots'], [sync, rows, 'groups']].map(([x, y, f]) => { const a = r6(x[f]), b = r6(y[f]), d = Object.keys(a).find((k) => !same(a[k], b[k])); return d && { d, a: a[d].find((v, i) => !same(v, b[d][i])), b: b[d].find((v, i) => !same(v, a[d][i])) }; }));
  const without = (g) => r6(Object.fromEntries(Object.entries(g).filter(([d]) => d !== 'session'))); ok(same(r6(cells.totals), r6(plain.totals)) && same(without(cells.groups), without(plain.groups)) && same(r6(cells.pivots['origin:day']), r6(plain.pivots['origin:day'])), 'the total, and each cut that is not by conversation, are as they were');
  const sum = (l, f) => l.reduce((n, x) => n + x[f], 0), row = teamIn(cells); ok(['requests', 'totalTokens', 'output', 'cost'].every((f) => near(sum(row.members, f), row[f]) && near(sum(cells.groups.session, f), cells.totals[f])) && row.sessions === 7, 'the members make up their team, and the rows the total', row);
  const so = cells.pivots['session:origin'].find((x) => x.key === row.key), ds = cells.pivots['day:session']; ok(so.members.length === 5 && ['main', 'subagent'].every((k) => so.members.reduce((n, m) => n + ((m.cells[k] || {}).totalTokens || 0), 0) === so.cells[k].totalTokens) && so.cells.subagent.totalTokens === 9000 && ds.every((d) => !Object.keys(d.cells).some((k) => ['c-lead', 'c-one', 'c-old'].includes(k))) && ds.reduce((n, d) => n + ((d.cells[row.key] || {}).totalTokens || 0), 0) === row.totalTokens, 'the crosses: a team down the side has its members beside it, and a team along the top is one', { so: so.members.map((m) => m.key) });
  const names = row.members.map((m) => [m.name, m.lead || false, m.by || null, m.left || false]); ok(row.name === 'Harbour works' && row.key === `team:${w.G}` && same(names, [['Web page', false, 'c-lead', false], ['Prices', false, null, true], ['The lead', true, null, false], ['Pictures', false, 'c-one', false], ['Maps', false, 'c-lead', false]]) && cells.groups.session.indexOf(row) === cells.groups.session.filter((r) => r.cost > row.cost).length, 'who leads, who opened whom, who left; the team stands where its whole sum puts it', names);
  const worker = await quiet(async () => { const W = await world({ rows: ROWS, group: changed }); W.ledger.ledgerWindowMs = D; W.ledger._loadEvents(); W.ledger._trimHot(); const a = await W.ledger.aggregateAsync({ from, teams: W.teams().map((t) => ({ ...t, id: w.G })), ...o, rows: true }); return { a, walks: W.ledger._coldWalks || 0 }; }); ok(worker.walks === 1 && same(r6(worker.a.groups.session), r6(rows.groups.session)) && same(r6(worker.a.pivots), r6(rows.pivots)), 'a fold in the worker, whose rows lie on the disk, says the same', worker.walks);
}

console.log('④ an hour that is cut in two');
{
  const far = T0 - 80 * D, cut = far + 5 * min, old = [['c-two', far + min, 11], ['c-two', far + 9 * min, 2], ['c-out', far + 10 * min, 4]], group = (tg, G) => tg.writeLed(G, 'a trial', (led) => ({ ...led, members: led.members.map((m) => (m.key === TWO ? { ...m, at: cut } : m)) })), W = await world({ rows: ROWS, old, group }), at90 = T0 - 90 * D; W.tg.get(W.G).createdAt = NOW - 100 * D;
  let reads = 0; const real = W.ledger._slotsColdRows.bind(W.ledger); W.ledger._slotsColdRows = async (b, h) => { reads += b.cold.filter((k, j) => k && !(h && h[j].rows)).length; return real(b, h); };
  const first = await W.by(at90, { early: true }), r0 = reads, whole = await W.by(at90), r1 = reads, again = await W.by(at90), early = await W.by(at90, { early: true }), two = (a) => (teamIn(a).members.find((m) => m.name === 'Pictures') || {}).totalTokens, alone = (a) => (a.groups.session.find((r) => r.key === 'c-two') || {}).totalTokens;
  ok(r0 === 0 && first.early && first.early.slotsUnread === 1 && first.early.rowsUnread === 3, 'the window\'s first ask reads nothing of the disk, and says that an old hour is still to come', first.early);
  ok(r1 === 1 && reads === 1 && two(whole) === 117000 && alone(whole) === 11000 && same(whole.groups.session, again.groups.session) && !early.early, 'the whole answer reads that one quarter-hour, once: what was sent in it before the coming in is no part of the team\'s, and it is kept for the next ask', { r1, reads, two: two(whole), alone: alone(whole), early: early.early });
  W.ledger.cellsHook = null; const more = { rid: 'late', mid: 'late', ts: far + 12 * min, sid: 'c-two', be: 'claude', mode: 'chat', model: 'claude-opus-4-8', acct: null, atype: 'global', cwd: '/srv/c-two', i: 0, cw5: 0, cw1: 0, cr: 0, o: 1000, origin: 'main' }; fs.appendFileSync(path.join(W.ledger.dir, `events-${L.monthOf(more.ts)}.ndjson`), J(more) + '\n'); W.ledger._evCache.checkedAt = 0; const late = await W.by(at90); ok(two(late) === 118000 && reads === 2, 'a request that comes late into that hour is read with it', { two: two(late), reads });
  const weeks = await W.by(FROM); ok(reads === 2 && teamIn(weeks).members.some((m) => m.name === 'Prices'), 'a cut in the last weeks is read from memory', reads);
}

console.log('⑤ what stays a row of its own');
{
  const a = await w.by(FROM), own = Object.fromEntries(a.groups.session.filter((r) => !r.team).map((r) => [r.key, r.totalTokens])); ok(same(own, { 'c-first': 300000, 'c-gone': 200000, 'c-two': 100000, 'c-out': 50000 }), 'what was done before the coming in, behind the leaving, under an id that was taken up again, and by whoever is of no team', own);
  const when = await world({ rows: ROWS, group: (tg, G) => { tg.get(G).left = [{ k: GONE, by: 'archive', at: 0 }]; } }), b = await when.by(FROM); ok(b.groups.session.find((r) => r.key === 'c-gone').totalTokens === 246000 && !teamIn(b).members.some((m) => m.name === 'Prices'), 'one of which nobody knows when it left: all of it is its own row');
  const plain = w.tg.create({ title: 'A board' }, {}).id; w.tg.bind(plain, key('c-out')); ok(same((await w.by(FROM)).groups.session.filter((r) => r.team).map((r) => r.name), ['Harbour works']), 'an ordinary Task Group is no team: its conversations stay as they were');
  ok(same(NOW_TEAMS.teamsNow({ tasks: { isHeldUnread: () => true } }), []) && same(NOW_TEAMS.teamsNow({ tasks: null }), []), 'while the Task Groups cannot be read nobody can say: a row a conversation');
}

console.log('⑥ the route');
{
  const handlers = {}, app = new Proxy({}, { get: (_t, verb) => (p, ...fns) => { handlers[`${String(verb).toUpperCase()} ${p}`] = fns[fns.length - 1]; } });
  at('src/server/account-usage-routes.js').create({ app, rootDir: w.dir, engine: {}, serverSetting: () => undefined, getUsageHistory: () => w.ledger, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null, getTasks: () => w.tg });
  OPS.provide({ teamActs: { nameOf: (k) => NAMES[k] || null } }); const ask = async (query) => { let body = null; await quiet(() => handlers['GET /api/usage-stats']({ query, on() { } }, { json: (b) => { body = b; }, status() { return this; }, writableEnded: false })); return body; };
  const a = await ask({ from: String(FROM) }), p = await ask({ from: String(FROM), pivot: 'session:origin', only: 'pivots' }), row = teamIn(a); OPS.provide(null);
  ok(row && row.name === 'Harbour works' && same(row.members.map((m) => m.name).sort(), ['Maps', 'Pictures', 'Prices', 'The lead', 'Web page']) && !a.groups.session.some((r) => ['c-lead', 'c-one'].includes(r.key)) && p.pivots['session:origin'].find((x) => x.key === row.key).members.length === 5, 'the window\'s ask, and that of one panel: a team in one row, its members by their names now', a.groups.session.map((r) => r.key));
  const other = ['src/server/spend-room-read.js', 'src/server/team-spent.js', 'src/usage-estimator.js', 'src/usage-anchors.js'].filter((f) => /teamsNow|usage-teams/.test(text(f))); ok(!other.length && (await w.ledger.aggregateAsync({ from: FROM })).groups.session.every((r) => !r.team), 'no other reader of the ledger is told of teams: what an account\'s room is worked out of stays by conversation', other);
}
report();
