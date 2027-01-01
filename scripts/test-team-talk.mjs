#!/usr/bin/env node
// test-team-talk — HOW MUCH THE MEMBERS OF A TEAM WRITE TO EACH OTHER (row B-5418, 主开发 r18278, lane bl-design; src/team-talk.js, src/server/groups-engine.js, src/server/team-acts.js, data/bin/vibespace-team).
// In this process, the product's own: the rule, the Task Group store and the channel store on disks of their own, the message groups' engine over them, the dispatch, the acts, the command. Stood in for: the wake, the clock.
//   ① the rule: kinds, shares, days · ② a message counts where it lands, in the write that holds it · ③ who hears it, and in which words
// Run: node scripts/test-team-talk.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J } from './layout-dup-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('ttalk-home');
const PF = 'src/team-talk.js', GF = 'src/server/groups-engine.js', WF = 'src/server/worker-dispatch.js', AF = 'src/server/team-acts.js', TALK = at(PF), GE = at(GF), CS = at('src/channel-store.js'), WD = at(WF), TA = at(AF), ROSTER = at('src/server/roster-pass.js');
const LOCK = at('src/claude-lock-capture.js'), PEER = at('src/peer-text.js'), CLI = require(path.join(REPO, 'data/bin/vibespace-team')), { TaskGroupManager } = at('src/task-groups.js');
const M = mutantCopies('team-talk', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const id = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, [LEAD, ONE, TWO, OUT] = ['a', 'b', 'c', 'd'].map(id), { OWNER } = at('src/channel-groups.js');
const DAY = 86400e3, NOON = Date.UTC(2026, 11, 20, 12), only = (rows, a, b) => rows.find((r) => same([r.a, r.b], [a, b].sort()));

say('① the rule');
{
  const teamOf = (c) => (c === OUT ? 'T-2' : 'T-1'), put = (talk, more, P = TALK) => P.withMessage(talk, { from: LEAD, to: [ONE], kind: 'direct', at: NOON, teamOf, ...more }), rows = (talk, more = {}, P = TALK) => P.pairsOf([{ talk }], { team: 'T-1', at: NOON, ...more });
  const chain = (P) => { let t = put(null, {}, P); t = put(t, { from: ONE, to: [LEAD], at: NOON + 1 }, P); t = put(t, { kind: 'named', to: [ONE, TWO] }, P); t = put(t, { kind: 'handed', to: [TWO] }, P); return put(t, { kind: 'group', to: [ONE, TWO, OUT, LEAD] }, P); };
  const t = chain(TALK), r = rows(t), first = put(null, {}), kept = J(first); put(first, {});
  ok(same(only(r, LEAD, ONE), { a: LEAD, b: ONE, direct: 2, named: 1, handed: 0, group: 1, last: NOON + 1, weight: 9.33 }) && same(only(r, LEAD, TWO), { a: LEAD, b: TWO, direct: 0, named: 1, handed: 1, group: 1, last: NOON, weight: 6.33 }) && r.length === 2 && r[0].b === ONE, 'what is meant for one weighs three, a line to a whole group one over everybody else in it, whoever is outside included; both ways are one row, the most first', r);
  ok(put(null, { to: [OUT] }) === null && put(null, { from: OUT, to: [ONE] }) === null && put(null, { teamOf: () => null }) === null && put(null, { to: [LEAD] }) === null && put(null, { kind: 'create' }) === null, 'between two that are not of one team nothing is counted, nor a line that is no message');
  ok(J(first) === kept, 'the record it was handed stays as it was: the write that holds it may still fail');
  const days = (t1) => Object.keys(t1).filter((d) => d !== 'from'), later = put(t, { at: NOON + 14 * DAY }), six = put(t, { at: NOON + 13 * DAY }); ok(same(days(later), ['2027-01-03']) && days(six).length === 2, 'a day older than two weeks goes with the next message', { later: Object.keys(later), six: Object.keys(six) });
  ok(rows(t, { at: NOON + 6 * DAY }).length === 2 && !rows(t, { at: NOON + 7 * DAY }).length && !rows(t, { team: 'T-2' }).length, '…and is read by nobody before that; another team reads its own alone');
  const gone = rows(t, { here: (c) => c !== TWO }), on = rows(t, { nowOf: (g, c) => (c === ONE ? OUT : c) }); ok(same(gone.map((x) => x.b), [ONE]) && only(on, LEAD, OUT).direct === 2, 'who has left the team is counted no more, and one that goes on under another id keeps its count', { gone, on });
  const names = (P) => { let n = 0; const l = rows(t, { team: 'T-2', nowOf: (g, c) => { n++; return c; } }, P); return [l.length, n]; }, none = names(TALK), each = names(without(PF, "if (T !== team) continue; const [a, b] = two.map((id) => nowOf(g, id)).sort(); if (", "const [a, b] = two.map((id) => nowOf(g, id)).sort(); if (T !== team || ", 'whose-row-is-asked-last')); ok(same(none, [0, 0]) && each[0] === 0 && each[1] > 0, 'the rows of another team are passed over before anybody\'s name is looked up. RED (the team is asked last): every row of every team is looked up for nothing', { none, each });
  const all = chain(without(PF, "(row.share || 0) + 1 / others.length", "(row.share || 0) + 1", 'a-line-to-all-counts-for-each')), ever = put(t, { at: NOON + 14 * DAY }, without(PF, '.filter(([d]) => d > floor)', '', 'a-day-stays-for-ever')), open = put(null, { to: [OUT] }, without(PF, 'others.filter((id) => teamOf(id) === team)', 'others', 'whoever-is-outside-too'));
  ok(only(rows(all), LEAD, ONE).weight === 10 && Object.keys(ever).length === 3 && open !== null, 'RED (three): a line to a group counts for each in full; no day ever goes; a pair with somebody outside is kept', { all: rows(all), ever: Object.keys(ever), open });
}

{
  const many = Array.from({ length: 50 }, (_, i) => `m-${String(i).padStart(2, '0')}`), day = (P) => { let t = null; for (const [i, from] of many.entries()) t = P.withMessage(t, { from, to: many, kind: 'group', at: NOON + i, teamOf: () => 'T-1' }) || t; return Object.keys(t['2026-12-20']).length; };
  const own = day(TALK), all = day(without(PF, ' if (!rows[key] && Object.keys(rows).length >= ROWS_DAY) continue;', '', 'every-pair-of-a-crowd')); ok(own === TALK.ROWS_DAY && all === 1225, 'fifty who all write in one group: the day holds so many pairs and no more, for the record is written with every message. RED (no end to it): a row for each two of them', { own, all });
}

say('② where it lands');
let made = 0;
/** ONE HUB: the team «Harbour works» with a lead and two members, a fourth conversation outside. `G`, `D`: changed copies of the groups' engine and of the dispatch */
async function hub({ G = GE, D = WD, teamOf = null } = {}) {
  const dir = scratchDir(`ttalk-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), T = tg.createTeam({ title: 'Harbour works' }).id; for (const c of [LEAD, ONE, TWO]) tg.bind(T, `claude:${c}`); tg.setTeamLead(T, `claude:${LEAD}`);
  const active = new Map(), chat = (cid) => ({ agentToken: `vsst_${cid}`, backend: 'claude', mode: 'chat', claudeSessionId: cid, backendSessionId: cid, name: `name-${cid[0]}`, cwd: dir, clients: new Map(), sockName: `cw-${cid}`, pty: { write() { } } }); for (const c of [LEAD, ONE, TWO, OUT]) active.set(`w-${c[0]}`, chat(c));
  const W = tg.create({ title: 'Work' }).id; for (const c of [LEAD, ONE, TWO, OUT]) tg.bind(W, `claude:${c}`);
  const keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : null; }, R = ROSTER.sessionRoster({ sessions: () => active, tasks: () => tg, addressableId: LOCK.addressableId, statusKey: keyOf }), lines = [], log = (...a) => lines.push(a.join(' '));
  const store = CS.createChannelStore({ dir: path.join(dir, 'channels'), log: { info() { }, warn: log, error: log, log } }), clock = { now: NOON }, eng = G.create({ store, broadcast: () => { }, now: () => (clock.now += 1000), roster: R.build, groupSetting: () => 'none', teamOf: teamOf || R.teamOf, log: { info() { }, warn: log, log } });
  const x = { dir, tg, T, active, store, eng, lines, clock, keyOf, disp: D.create({ activeSessions: active, getGroups: () => eng }),
    acts: (A = TA, talk = (t, here) => eng.talkIn(t, here)) => A.create({ tasks: () => tg, verbs: {}, sessions: () => active, keyOf, talk, belt: (t, max) => PEER.toAgentText(t, { kind: 'line', max }), log }),
    caller: (cid) => ({ sessionKey: `claude:${cid}` }), pairs: () => eng.talkIn(T, () => true) };
  return x;
}
const WORDS = 'the quay is flooded', sum = (rows) => [...rows].sort((p, q) => (p.a + p.b < q.a + q.b ? -1 : 1)).map((r) => `${r.a[0]}${r.b[0]} ${r.direct}/${r.named}/${r.handed}/${r.group}`).join(' · ');
{
  const x = await hub(), group = await x.eng.create({ name: 'harbour', by: LEAD, members: [ONE, TWO, OUT] }), gid = (group.group || {}).id;
  ok(group.ok && !x.pairs().length, 'a group that is made is no talk: neither are the lines that say so', { group: group.error, pairs: x.pairs() });
  await x.eng.sendToAgent({ from: LEAD, to: ONE, text: WORDS }); await x.eng.sendToAgent({ from: ONE, to: LEAD, text: WORDS }); await x.eng.post({ group: gid, from: TWO, text: `${WORDS} @name-a` }); await x.eng.post({ group: gid, from: LEAD, text: WORDS });
  const d = await x.disp.dispatch({ from: LEAD, target: { cid: TWO }, text: `${WORDS} again`, compactFirst: false }); await x.eng.sendToAgent({ from: LEAD, to: OUT, text: WORDS }); await x.eng.post({ group: gid, from: OWNER, text: WORDS });
  const r = x.pairs(); ok(sum(r) === 'ab 2/0/0/1 · ac 0/1/1/1' && d.ok, 'two alone, one by name, one to the whole group, a task handed over: each by its kind; what goes outside, comes from there, or is the person\'s own is not counted', { is: sum(r), d });
  ok(r[0].weight === 6.33 && r[1].weight === 6.33 && r.every((p) => p.last > NOON), 'the share of a line to four is a third each', r);
  const g = x.store.groups.live().groups[gid], raw = J(Object.values(x.store.groups.live().groups).map((y) => y.talk || null)); ok(g.talk && !raw.includes('flooded') && !raw.includes('name-') && !('talk' in x.eng.get(gid)) && !J(x.eng.list()).includes('"talk"'), 'it stands in the group\'s own record, no word of a message in it, and no page is handed it with the group', raw.slice(0, 400));
  x.tg.unbind(x.T, `claude:${TWO}`); await x.eng.sendToAgent({ from: LEAD, to: TWO, text: WORDS }); const at2 = x.eng.talkIn(x.T, (c) => c !== TWO); ok(sum(at2) === 'ab 2/0/0/1' && sum(x.pairs()) === 'ab 2/0/0/1 · ac 0/1/1/1', 'who was taken out of the team is counted no more', sum(x.pairs()));
  await x.store.groups.update((gr) => { for (const y of Object.values(gr.groups)) for (const m of y.members) if (m.member === ONE) { m.member = id('e'); m.was = [ONE]; m.wasAt = [x.clock.now]; } for (const y of Object.values(gr.groups)) if (y.pair && y.pair.includes(ONE)) y.pair = y.pair.map((c) => (c === ONE ? id('e') : c)).sort(); return { ok: true }; });
  const on = x.eng.talkIn(x.T, (c) => c !== TWO); ok(sum(on) === 'ae 2/0/0/1', 'a member that goes on under another id keeps its count', sum(on)); x.store.close();
}
{
  const x = await hub({ teamOf: () => { throw Object.assign(new Error('x'), { code: 'EODD' }); } }), r = await x.eng.sendToAgent({ from: LEAD, to: ONE, text: WORDS });
  ok(r.ok && x.lines.some((l) => /was not counted \(EODD\)/.test(l)), 'a count that fails takes no message with it, and is said', x.lines); x.store.close();
  const deaf = await hub({ D: without(WF, 'consent, handed: true }); }', 'consent }); }', 'a-dispatch-is-a-message') }), d = await deaf.disp.dispatch({ from: LEAD, target: { cid: TWO }, text: WORDS, compactFirst: false }); ok(d.ok && sum(deaf.pairs()) === 'ac 1/0/0/0', 'RED (the dispatch does not say what it is): a task handed over reads as any message', sum(deaf.pairs())); deaf.store.close();
  const sys = await hub({ G: without(GF, 'const from = rec.author.id; if (from === G.OWNER) return;', 'const from = rec.author.id === G.OWNER ? g.members[0].member : rec.author.id;', 'the-person-is-the-first-member') }), g = await sys.eng.create({ name: 'harbour', by: LEAD, members: [ONE] }); await sys.eng.post({ group: g.group.id, from: OWNER, text: WORDS }); ok(sys.pairs().length === 1, 'RED (the person\'s own message is counted as somebody\'s): two that never wrote stand there as if they had', sys.pairs()); sys.store.close();
}

say('③ who hears it');
{
  const x = await hub(); await x.eng.sendToAgent({ from: LEAD, to: ONE, text: WORDS }); await x.eng.sendToAgent({ from: ONE, to: TWO, text: WORDS }); await x.eng.sendToAgent({ from: ONE, to: TWO, text: WORDS });
  const key = (c) => `claude:${c}`, show = (cid, args = {}, A, talk) => x.acts(A, talk).show(args, x.caller(cid)), lead = show(LEAD), one = show(ONE);
  ok(lead.ok && same(lead.talk.map((r) => [r.a, r.b, r.direct]), [[key(ONE), key(TWO), 2], [key(LEAD), key(ONE), 1]]) && lead.talk.every((r) => !('weight' in r) && /^2026-12-20T12:/.test(r.last)), 'whoever leads sees each two of the team, by the ids of the team\'s list, the most first', lead);
  ok(one.ok && !('talk' in one), 'a member without the right hears nothing of it, not even that there is something', Object.keys(one));
  ok(same(show(LEAD, { member: TWO }).talk.map((r) => [r.a, r.b]), [[key(ONE), key(TWO)]]), 'asked for one member it says whom that one wrote to');
  x.tg.writeLed(x.T, 'a right', (led) => ({ ...led, manage: [{ act: 'counts', to: key(ONE), over: [key(TWO)], by: null, pass: false }] })); const right = show(ONE), other = show(TWO); ok(same((right.talk || []).map((r) => [r.a, r.b]), [[key(ONE), key(TWO)]]) && !('talk' in other), 'a member with the right over one other sees that one\'s alone', { right: right.talk, other: Object.keys(other) });
  const shut = show(LEAD, {}, TA, () => { throw Object.assign(new Error('x'), { code: 'store-blocked' }); }), none = show(LEAD, {}, TA, () => null); ok(shut.ok && shut.talk === null && none.talk === null && x.lines.some((l) => /could not be read \(store-blocked\)/.test(l)), 'the groups\' records cannot be read: the rest is said, and of the counts that they could not be read', { shut: shut.talk, none: none.talk });
  const out = async (data) => { const said = []; await CLI.run(['show'], { call: async () => ({ ok: true, data }), out: (l) => said.push(l), err: (l) => said.push(`! ${l}`) }); return said.join('\n'); };
  const words = await out({ ...lead, talk: [{ ...lead.talk[0], named: 1, handed: 1, group: 3 }, lead.talk[1]] }), quietly = await out({ ...one }), unread = await out({ ...lead, talk: null });
  ok(/who wrote to whom in the last seven days, the most first:\n  "name-b" and "name-c": 2 between the two · 1 by name in a group · 1 task handed over · 3 to a whole group; the last at 2026-12-20T12:\d\dZ\n  "name-a" and "name-b": 1 between the two; the last at/.test(words) && !/who wrote/.test(quietly) && /could not be read now/.test(unread), 'the command says it in lines, by name', { words, unread });
  const all = show(ONE, {}, without(AF, "has(w.me, 'counts'); if (!h) return {};", "has(w.team.lead, 'counts');", 'everybody-sees-the-counts')); ok(all.talk && all.talk.length === 2, 'RED (nobody asks for the right): a member reads how much the others write', all.talk); x.store.close();
}
report();
