#!/usr/bin/env node
// WHAT A TEAM SPENT (piece 5 of the owner's word on spending): `vibespace-team spent` over the real Task Groups, the real acts, the agent's own door, the real turn log and the real usage ledger. No maker is asked and nobody's turn is made.
//   ① the whole of it, for whoever leads: each member, what began it, what is not known · ② who may read what · ③ what counts: since when, a cleared chat, one that came later · ④ the cuts, and one member's turns with who wrote into them
//   ⑤ what cannot be counted is said · ⑥ the question itself: its words, one walk for the same question, a team that changes meanwhile
import { anchored, landingWriter, scratchDir, scratchHome } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(import.meta.dirname, '..'), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
process.env.HOME = scratchHome('tspent-home');
const { ok: said, report } = checker(), ok = (is, name, more) => said(!!is, name, more), say = console.log.bind(console), J = JSON.stringify, same = (a, b) => J(a) === J(b), M = mutantCopies('team-spent', REPO);
const SF = 'src/server/team-spent.js', SPENT = at(SF), TA = at('src/server/team-acts.js'), DOOR = at('src/routes/team-agent.js'), TL = at('src/server/turn-log.js'), L = at('src/turn-lines.js'), CLI = require(path.join(REPO, 'data/bin/vibespace-team')), { UsageHistory } = at('src/usage-history.js'), { TaskGroupManager } = at('src/task-groups.js');
const without = (from, to, name) => M.load(SF, anchored(text(SF), from, to, name), name), LOUD = [console.log, console.warn]; let hushed = 0;
/** (several at once: the last one that ends gives the voice back) */
const quiet = async (fn) => { hushed++; console.log = console.warn = () => { }; try { return await fn(); } finally { if (!--hushed) [console.log, console.warn] = LOUD; } };
const H = 3600e3, D = 24 * H, NOW = Date.now(), OPUS = 'claude-opus-4-8', key = (c) => `claude:${c}`, LEAD = key('c-lead'), ONE = key('c-one'), TWO = key('c-two'), THREE = key('c-three'), MAPS = 'opencode:c-maps', near = (a, b) => Math.abs(a - b) < 0.02;

let made = 0;
/** ONE TEAM over a ledger and a log. A turn: [conversation, its id, days ago, who began it, dollars, { of, w, h, task, end, joined, model, acct }] */
async function world({ turns, S = SPENT, slow = null } = {}) {
  const dir = scratchDir(`tspent-${++made}`), data = path.join(dir, 'data'), rec = { main: { id: 'main', name: 'Main', type: 'subscription' }, other: { id: 'other', name: 'someone@example.org', type: 'subscription' } }; fs.mkdirSync(path.join(data, 'usage-history'), { recursive: true });
  const ledger = new UsageHistory({ dataDir: data, homeDir: process.env.HOME, resolveAccount: (id) => rec[id] || null }), usd = (model) => ledger._cost({ model, o: 1e6, i: 0, cr: 0, cw5: 0, cw1: 0, ts: NOW, acct: null }) || 25, files = new Map(), put = (f, l) => files.set(f, [...(files.get(f) || []), J(l)]), month = (t) => L.monthOf(t); let n = 0;
  put(L.fileOf(month(NOW - 20 * D)), L.hubLine('up', NOW - 20 * D));
  for (const [sid, t, ago, by, dollars, o = {}] of turns) {
    const from = NOW - ago * D, f = L.fileOf(month(from)); if (by) { put(f, L.startLine({ t, sid, at: from, by, of: o.of, h: o.h, w: o.w, place: { task: o.task || null } })); for (const [b, h, w] of o.joined || []) put(f, L.joinedLine({ t, at: from + h * 60e3, by: b, w })); if (o.end !== null) put(f, L.endLine({ t, at: from + H, end: o.end || 'done' })); }
    if (dollars) for (let i = 0; i < 2; i++) { const ts = from + (10 + i) * 60e3, model = o.model || OPUS; put(`events-${month(ts)}.ndjson`, { rid: `r${++n}`, mid: `m${n}`, ts, sid, be: 'claude', mode: 'chat', model, acct: o.acct || 'main', atype: 'subscription', i: 0, cw5: 0, cw1: 0, cr: 0, o: Math.round((dollars / 2 / usd(model)) * 1e6), origin: 'main' }); }
  }
  for (const m of [['c-old', 'c-one', 4.5]]) put(L.fileOf(month(NOW - m[2] * D)), L.movedLine({ was: m[0], now: m[1], at: NOW - m[2] * D }));
  for (const [f, l] of files) fs.writeFileSync(path.join(ledger.dir, f), l.map((x) => JSON.parse(x)).sort((a, b) => (a.ts || a.at) - (b.ts || b.at)).map((x) => J(x) + '\n').join(''));
  const walks = { n: 0 }, each = ledger.eachRow.bind(ledger); ledger.eachRow = async (...a) => { walks.n++; if (slow) await slow(); return each(...a); };
  const turnLog = TL.create({ dir: ledger.dir, writer: landingWriter(), usageHistory: ledger, log: () => { } });
  const tg = await quiet(() => new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') })), G = tg.createTeam({ title: 'Harbour works' }, {}).id; for (const k of [LEAD, ONE, TWO, THREE, MAPS]) tg.bind(G, k); tg.setTeamLead(G, LEAD); tg.get(G).createdAt = NOW - 8 * D;
  const row = (k, ago, by, more = {}) => ({ key: k, for: null, by, at: NOW - ago * D, ...more }); tg.writeLed(G, 'a trial', (led) => ({ ...led, members: [row(key('c-old'), 6, LEAD, { goneOn: ONE, goneAt: NOW - 4.5 * D }), row(ONE, 4.5, LEAD), row(TWO, 5, ONE), row(MAPS, 6, LEAD)] }));
  const names = { [LEAD]: 'The lead', [ONE]: 'Web page', [TWO]: 'Pictures', [THREE]: 'Prices', [MAPS]: 'Maps' }, was = require.cache[require.resolve('../' + SF)], logs = []; let T = TA;
  if (S !== SPENT) { const f = require.resolve('../src/server/team-acts.js'), old = require.cache[f], s = require.resolve('../' + SF); require.cache[s] = { ...was, exports: S }; delete require.cache[f]; T = require('../src/server/team-acts.js'); require.cache[f] = old; require.cache[s] = was; }
  const room = Object.assign(async () => ({ ok: false }), { accountWord: (id) => (id === 'main' ? { id, name: 'Main' } : { id, program: 'Claude Code', plan: 'max' }) });
  const acts = T.create({ tasks: () => tg, verbs: {}, sessions: () => new Map(), keyOf: () => null, nameOf: (k) => names[k] || null, turnLog: () => (w.up === false ? null : turnLog), room, when: (ms) => `<${Math.round((NOW - ms) / H)} h ago>`, zoneMin: () => 120, log: (l) => logs.push(l) });
  const R = {}; DOOR.registerTeamAgentRoutes({ post: (p, h) => { R.h = h; } }, { acts, callerOf: (token) => ({ sessionKey: token.slice(5), conversationId: token.slice(token.indexOf(':') + 1) }) });
  const call = (verb, body, who) => new Promise((done) => { const res = { code: 200, set() { }, status(c) { this.code = c; return this; }, json(o) { done({ http: this.code, ...o }); } }; R.h({ params: { verb }, headers: { authorization: `Bearer vsst_${who}`, 'x-vibespace-token': `vsst_${who}` }, get: (h) => (String(h).toLowerCase() === 'authorization' ? `Bearer vsst_${who}` : undefined), body }, res); });
  const w = { tg, G, ledger, walks, logs, acts, ask: (o = {}, who = LEAD) => quiet(() => call('spent', o, who)), words: async (argv, who = LEAD) => { const out = []; const rc = await quiet(() => CLI.run(['spent', ...argv], { call: async (m, r, b) => { const { http, ...data } = await call(r.split('/').pop(), b, who); return { ok: http === 200, data }; }, out: (t) => out.push(t), err: (t) => out.push(`ERR ${t}`) })); return `${out.join('\n')}${rc ? `\nrc ${rc}` : ''}`; } }; return w;
}
const person = { kind: 'person' }, member = (c, name) => ({ kind: 'member', id: c, name }), out = (c) => ({ kind: 'outside', id: c, name: 'Nobody you know' }), job = { kind: 'job', id: 'job-1', name: 'nightly' };
const TURNS = [
  ['c-old', 'o1', 5.5, person, 7], ['c-one', 'a1', 3, person, 30, { task: { id: 'B-12', name: 'the front page' } }], ['c-one', 'a2', 2, member('c-lead', 'The lead'), 20, { end: 'refused', joined: [[person, 5, null], [job, 9, 'job-notification']] }], ['c-one', 'a3', 1.5, { kind: 'continue' }, 10, { of: 'a2' }], ['c-one', 'a4', 1, job, 4],
  ['c-two', 'b0', 5.5, person, 50], ['c-two', 'b1', 4, member('c-one', 'Web page'), 5], ['c-two', 'b2', 3, out('c-out'), 2], ['c-two', 'b3', 2, out('c-far'), 1, { acct: 'other' }],
  ['c-three', 'd0', 9, person, 60], ['c-three', 'd1', 4, person, 40], ['c-three', null, 2, null, 3], ['c-lead', 'e1', 2, person, 8], ['c-maps', 'f1', 2, member('c-lead', 'The lead'), 0], ['c-out', 'g1', 2, member('c-one', 'Web page'), 900],
];
const w = await world({ turns: TURNS });

say('① the whole of it, for whoever leads');
{
  const r = await w.ask(), of = (n) => r.members.find((m) => m.name === n) || {}, by = (f) => r.started.filter(f).reduce((n, x) => n + x.usd, 0), words = await w.words([]); say(words.split('\n').map((l) => `   | ${l}`).join('\n'));
  ok(r.ok && r.all === true && near(r.total.usd, 130) && near(of('Web page').usd, 71) && near(of('Prices').usd, 43) && near(of('Pictures').usd, 8) && near(of('The lead').usd, 8) && of('The lead').you && r.members.length === 4, 'each member\'s part, what it did before it was cleared in it; nobody outside the team is in the sum', { total: r.total, members: r.members });
  ok(near(r.members.reduce((n, m) => n + m.usd, 0), r.total.usd) && near(r.started.reduce((n, m) => n + m.usd, 0), r.total.usd) && r.total.requests === 22, 'the members make up the whole, and so does what began it');
  ok(near(by((x) => x.who === 'user'), 85) && near(by((x) => x.you), 30) && near(by((x) => x.who === 'member' && x.name === 'Web page'), 5) && near(by((x) => x.who === 'job'), 4) && near(by((x) => x.who === 'outside'), 3) && r.started.filter((x) => x.who === 'outside').length === 1 && !J(r).includes('Nobody you know'), 'what began it: a turn that went on behind a limit is of whoever began the first; two conversations outside the team are one row, without a name', r.started);
  ok(near(r.afterLimit.usd, 10) && near(r.notKnown.gap.usd, 3), 'what went on behind a limit, and what nobody saw begin', { after: r.afterLimit, not: r.notKnown });
  ok(/^at list price \$130 · [\d.]+ [KM] tokens · 10 turns, since <168 h ago>/m.test(words) && /^ {2}"Web page": \$71 · .* · 55 %$/m.test(words) && /^ {2}you: \$8\.00/m.test(words) && /^begun by: the user 65 % · you 23 % · /m.test(words) && /\(8 % of it went on behind a limit\)/.test(words) && /not known, while VibeSpace did not run, or had lost sight of it: \$3\.00/.test(words) && !/undefined|NaN|null|\[object/.test(words) && Buffer.byteLength(words) < 1500, 'and in words, short', words);
}

say('② who may read what');
{
  const one = await w.ask({}, ONE), two = await w.ask({}, TWO), names = (r) => (r.members || []).map((m) => m.name).sort();
  ok(one.ok && one.all === false && same(names(one), ['Pictures', 'Web page']) && near(one.total.usd, 79) && same(names(two), ['Pictures']) && near(two.total.usd, 8), 'a member reads itself and whom it opened, and no sum of the others', { one: names(one), two: names(two) });
  ok(two.started.some((x) => x.who === 'other') && !two.started.some((x) => x.name === 'Web page'), 'another member that began a turn of it is told as one, not by its name', two.started);
  const no = { 'another one': await w.ask({ member: 'Prices' }, ONE), 'its opener': await w.ask({ member: 'Web page' }, TWO), 'one that is not here': await w.ask({ member: 'Quay' }), 'the turns of nobody': await w.ask({ turns: true }), 'not in a team': await w.ask({}, key('c-out')) }, mine = await w.ask({ member: 'Pictures' }, ONE);
  ok(same(Object.values(no).map((r) => `${r.http} ${r.code}`), ['409 no_right', '409 no_right', '404 no_member', '400 member_missing', '409 not_in_team']) && mine.ok && near(mine.total.usd, 8) && !Object.values(no).some((r) => /\$|usd/.test(J(r))), 'whoever asks for more is refused by name, and no figure is in the refusal', Object.fromEntries(Object.entries(no).map(([k, r]) => [k, `${r.http} ${r.code}`])));
  const acc = await w.ask({ by: 'account' }), hid = await w.ask({ by: 'account' }, TWO); ok(same(acc.by.account.rows.map((x) => x.name || x.program), ['Main', 'Claude Code']) && hid.by.account.rows.length === 2 && hid.by.account.rows.every((x) => x.hidden && !x.id && !x.name) && !J(acc).includes('@'), 'the name of an account is for whoever leads; an address is in nobody\'s answer', { acc: acc.by.account.rows, hid: hid.by.account.rows });
  const lax = await world({ turns: TURNS, S: without("w.me === w.team.lead || k === w.me || P.openedBy(k, w.me)", 'true', 'everybody-reads-all') }), red = await lax.ask({}, TWO); ok(red.members.length === 4, 'RED CONTROL (nobody is asked who it is): a member reads what everybody spent', names(red));
}

say('③ what counts');
{
  const r = await w.ask({ since: '10d' }), later = Object.fromEntries(r.later.map((x) => [x.name, [x.from.said, !!x.made]]));
  ok(near(r.total.usd, 130) && same(later, { 'The lead': ['<192 h ago>', true], 'Web page': ['<144 h ago>', false], Pictures: ['<120 h ago>', false], Prices: ['<192 h ago>', true], Maps: ['<144 h ago>', false] }), 'what a member did before it came into the team is not counted, however far back one asks; where nobody knows when it came, it is from when the team was made; and each is said', { total: r.total.usd, later });
  const red = await (await world({ turns: TURNS, S: without('|| at < from.get(k)', '', 'from-its-first-day') })).ask({ since: '10d' }); ok(near(red.total.usd, 180), 'RED CONTROL (all of it counts): what it did for somebody else before is in the team\'s sum', red.total.usd);
  const day = await w.ask({ since: '60h' }), was = await (await world({ turns: TURNS, S: without("P0.keyOf(B.memberOf(row.sid, p.turn ? p.turn.at : at)) || P0.keyOf(row.sid)", 'P0.keyOf(row.sid) === P0.keyOf(\'c-old\') && row.sid === \'c-old\' ? null : P0.keyOf(row.sid)', 'a-cleared-chat-is-gone') })).ask(); ok(near(day.total.usd, 46) && near(was.total.usd, 123), 'a shorter time is less. RED CONTROL (a cleared chat is another one): what it did until then is missing', [day.total.usd, was.total.usd]);
  // whoever left the team (a lead archives who is done) counts up to then, and is told as one that left
  const gone = async (S, marks = { [THREE]: NOW - 3 * D, [TWO]: NOW - 2.5 * D }, who = LEAD) => { const x = await world({ turns: TURNS, ...(S ? { S } : {}) }), g = x.tg.get(x.G), ks = Object.keys(marks); g.sessions = g.sessions.filter((k) => !ks.includes(k)); g.left = ks.filter((k) => marks[k]).map((k) => ({ k, by: 'archive', at: marks[k] })); const a = await x.ask({}, who); return { a, usd: Math.round(a.total.usd), of: Object.fromEntries(a.members.map((m) => [m.name, [Math.round(m.usd), !!m.left]])), words: await x.words([], who) }; };
  const left = await gone(), opener = await gone(null, undefined, ONE), before = await gone(null, { [THREE]: NOW - 7.5 * D }), when = await gone(null, { [TWO]: 0 });
  ok(left.usd === 126 && same([left.of.Prices, left.of.Pictures, left.of['Web page']], [[40, true], [7, true], [71, false]]) && /^ {2}"Prices" \(in the team no more\): \$40 /m.test(left.words) && near(left.a.started.reduce((n, m) => n + m.usd, 0), left.a.total.usd), 'one that was archived counts up to that hour, and is told as one that is in the team no more; the parts make up the whole', left);
  ok(same(Object.keys(opener.of).sort(), ['Pictures', 'Web page']) && !opener.words.includes('Prices'), 'another member reads of those that left whom it had opened, and hears no name of the others', opener);
  ok(before.usd === 87 && !before.words.includes('Prices') && when.usd === 122 && same(when.a.leftAt, ['Pictures']) && /NOT COUNTED, for when they left the team is not known: "Pictures"/.test(when.words), 'one that left before the time that is asked for is not in it; one of which nobody knows when it left is named, and not counted', { before, when });
  const short = await gone(without("...were.filter(([, till]) => till).map(([k]) => k)", '', 'who-left-is-nowhere')), on = await gone(without('|| at > (P0.left.get(k) || Infinity)', '', 'past-its-end')); ok(short.usd === 79 && !short.words.includes('Prices') && on.usd === 130, 'RED CONTROL (who left is nowhere): the sum is smaller by all of their part, without a word. RED CONTROL (its end is not asked): what it did for somebody else since is in it', { short: short.usd, on: on.usd });
  // a day is one of whoever reads it: 22:40 UTC is the next one, two hours to the east
  const late = Math.floor(NOW / D) * D - 2 * D + 22.5 * H, days = async (S) => (await (await world({ turns: [['c-one', 'z1', (NOW - late) / D, person, 6]], ...(S ? { S } : {}) })).ask({ by: 'day' })).by.day.rows.map((x) => x.day), day1 = (ms) => new Date(ms).toISOString().slice(0, 10), theirs = await days(), utc = await days(without(', zoneMin: zoneMin() });', ' });', 'days-of-utc')); ok(same(theirs, [day1(late + 2 * H)]) && same(utc, [day1(late)]), 'by day: the days of the owner\'s clock, as for --since. RED CONTROL (UTC): an evening stands under another day', { theirs, utc });
  const Z = { now: Date.UTC(2027, 0, 10, 12), zoneMin: 120 }, S = (t) => { const x = SPENT.sinceOf(t, Z); return x.ok ? new Date(x.at).toISOString().slice(0, 16) : x.code; };
  ok(same(['', '24h', '2w', '1.5d', '2027-01-05', '2027-01-05T09:00', '2027-01-05T09:00Z', '2027-01-11', 'last week', '4000h', '5m'].map(S), ['2027-01-03T12:00', '2027-01-09T12:00', '2026-12-27T12:00', '2027-01-09T00:00', '2027-01-04T22:00', '2027-01-05T07:00', '2027-01-05T09:00', 'bad_since', 'bad_since', 'bad_since', 'bad_since']), 'each way to say since when, on the owner\'s clock: a stretch, a day, a moment; none that is to come, none too far back', ['', '24h', '2w'].map(S));
}

say('④ the cuts, and one member\'s turns');
{
  const r = await w.ask({ by: 'task,model,day,starter' }), rows = (c) => r.by[c].rows; ok(same(Object.keys(r.by), ['task', 'model', 'day']) && rows('task')[0].none && rows('task').some((x) => x.id === 'B-12' && x.name === 'the front page' && near(x.usd, 30)) && rows('model')[0].model === OPUS && rows('day').length >= 4 && rows('day').every((x, i, l) => !i || l[i - 1].day < x.day) && Object.values(r.by).every((t) => near(t.rows.reduce((n, x) => n + x.usd, 0), r.total.usd)), 'by task, by model, by day: each makes up the whole', r.by);
  const t = await w.ask({ member: 'Web page', turns: true }), of = Object.fromEntries(t.turns.map((x) => [x.at.said, x])), words = await w.words(['Web page', '--turns']); say(words.split('\n').map((l) => `   | ${l}`).join('\n'));
  const cut = of['<48 h ago>'], on = of['<36 h ago>']; ok(t.turns.length === 5 && t.turns[0].at.at > t.turns[4].at.at && cut.began.you && cut.end === 'refused' && same(cut.joined.map((j) => [j.who, j.name || null]), [['user', null], ['job', 'nightly']]) && near(cut.usd, 20) && on.began.who === 'continue' && on.first.you, 'its turns, the newest first: who began each, who wrote into it, and of one that went on whose it is', t.turns);
  ok(/: you · \$20 · .* · refused by a limit or its model\n {6}wrote into it \(it stays the turn of whoever began it\): the user at <48 h ago>; the job "nightly" at /.test(words) && /: it went on behind a limit, for you · \$10/.test(words) && /· "the front page" \(B-12\)$/m.test(words) && !/undefined|NaN|null|\[object/.test(words), '…in words', words);
  const few = await w.ask({ member: 'Web page', turns: true, limit: '2' }); ok(few.turns.length === 2 && few.moreTurns === 3 && near(few.total.usd, 71), 'a few of them, how many more there are, and the whole sum all the same', few.moreTurns);
}

say('⑤ what cannot be counted is said');
{
  const r = await w.ask(), words = await w.words([]); ok(same(r.quiet, ['Maps']) && /NOT COUNTED, for no tokens came of their turns: "Maps"/.test(words), 'a member that had turns and no tokens is named', r.quiet);
  const x = await world({ turns: [...TURNS, ['c-one', 'a9', 0.5, person, 5, { model: 'a-model-nobody-prices', acct: 'pv-1' }]] }), u = await x.ask(), uw = await x.words([]); ok(u.total.unpriced && u.total.unpriced.requests === 2 && near(u.total.usd, 130) && /of them of a model without a known price/.test(uw), 'a model without a price: its tokens are told apart, and are no $0', u.total);
  const early = await world({ turns: [['c-one', 'a1', 3, person, 10], ['c-three', null, 5, null, 20]] }); fs.writeFileSync(path.join(early.ledger.dir, L.fileOf(L.monthOf(NOW))), [L.hubLine('up', NOW - 4 * D), L.startLine({ t: 'a1', sid: 'c-one', at: NOW - 3 * D, by: person }), L.endLine({ t: 'a1', at: NOW - 3 * D + H, end: 'done' })].map((l) => J(l) + '\n').join('')); for (const f of fs.readdirSync(early.ledger.dir)) if (L.FILE_RE.test(f) && f !== L.fileOf(L.monthOf(NOW))) fs.rmSync(path.join(early.ledger.dir, f));
  const e = await early.ask(), ew = await early.words([]); ok(near(e.notKnown.before.usd, 20) && /from before VibeSpace wrote this down: \$20/.test(ew), 'what is older than the log is told as that', e.notKnown);
  const none = await world({ turns: [] }), nw = await none.words([]); ok(/nothing was used here since then, as far as it is counted/.test(nw) && !/NaN|undefined/.test(nw), 'nothing was used: it says so', nw);
  w.up = false; const down = await w.ask(); w.up = true; const broken = await world({ turns: TURNS, slow: async () => { throw Object.assign(new Error('/srv/secret/path'), { code: 'EIO' }); } }), b = await broken.ask(); ok(down.code === 'not_ready' && b.code === 'not_ready' && !J(b).includes('secret') && /EIO/.test(broken.logs.join()), 'a ledger that is not up, or cannot be read: refused by name, and no part of a sum is told', [down.code, b]);
}

say('⑥ the question itself');
{
  let open; const gate = new Promise((r) => { open = r; }), x = await world({ turns: TURNS, slow: () => gate }), a = x.ask({ since: '3d' }), b = x.ask({ since: '3d' }), c = x.ask({ since: '2d' }); await new Promise((r) => setTimeout(r, 20)); const during = x.walks.n; open(); const [ra, rb, rc] = await Promise.all([a, b, c]);
  ok(during === 1 && same(ra.total, rb.total) && rc.total.usd < ra.total.usd, 'the same question while it is out is one walk of the ledger; another one waits for it', { during, total: [ra.total.usd, rc.total.usd] });
  let go; const g2 = new Promise((r) => { go = r; }), y = await world({ turns: TURNS, slow: () => g2 }), q = y.ask(), p = y.ask({}, ONE); await new Promise((r) => setTimeout(r, 20)); y.tg.unbind(y.G, TWO); go(); const [lost, own] = await Promise.all([q, p]); ok(lost.code === 'team_changed' && own.code === 'team_changed', 'one that leaves while it is counted: nothing is told, ask again', [lost.code, own.code]);
  const bad = { cut: await w.ask({ by: 'label' }), limit: await w.ask({ member: 'Prices', turns: true, limit: '0' }), 'a limit alone': await w.ask({ limit: '5' }), since: await w.ask({ since: 'yesterday' }), odd: await w.ask({ colour: 'red' }) }; ok(same(Object.values(bad).map((r) => `${r.http} ${r.code}`), ['400 bad_args', '400 bad_args', '400 bad_args', '400 bad_since', '400 bad_args']) && /task/.test(bad.cut.error), 'each word that it does not know is refused by its name', Object.values(bad).map((r) => r.error));
  const cli = [await w.words(['--by', 'task', '--since', '2d']), await w.words(['--by']), await w.words(['Web page', 'Prices'])]; ok(/^by task:$/m.test(cli[0]) && /rc 2$/.test(cli[1]) && /one word too many/.test(cli[2]) && /spent \[<member>\]/.test(CLI.USAGE), 'the command says what it takes, and sends nothing it cannot read', cli.map((t) => t.slice(0, 120)));
}
report();
