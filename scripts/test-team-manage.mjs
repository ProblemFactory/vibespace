#!/usr/bin/env node
// test-team-manage — WHO MAY DO WHAT TO WHOM IN A TEAM, GIVEN AND TAKEN BACK (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design; src/server/team-manage.js, `vibespace-team give | take <member> manage:<right>`, the form on the team's page).
// One hub in this process: the real Task Group store on a disk of its own, the real verbs of an agent (src/server/team-acts.js) and the person's presses (src/server/team-press.js) over that one record.
//   ① whoever leads gives each right, by the member's name, over whom it says; several in one command are given together or not at all; what is wrong is refused by its name
//   ② what was given lets one do it at the verb itself, over those alone, and no longer once it is taken back
//   ③ a member gives on what it may pass on, over the same ones; the answer names whom it may not
//   ④ taken back: one's own, by the right to give any member's, by whoever leads all; over some, only that it goes on, everything; the answer names whom it touched besides
//   ⑤ another one leads; a member leaves and comes back
//   ⑥ the person's form: saved whole over what the page read, what a member gave stands beside it and goes by itself
//   ⑦ a record that did not reach the disk is said · ⑧ a list that is full · ⑨ the words of the command
//   ⑩ nothing wakes: a right given again gives back that one alone; one that left and is back is under nobody; one that is archived while it runs manages nobody · ⑪ all that a take names, or nothing · ⑫ the verbs themselves
// Run: node scripts/test-team-manage.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), at = (f) => require(path.join(REPO, f));
const say = console.log.bind(console), { ok, report } = checker({ log: say }), J = JSON.stringify, same = (a, b) => J(a) === J(b), MK = mutantCopies('team-manage', REPO);
const MF = 'src/server/team-manage.js', AF = 'src/server/team-acts.js', PF = 'src/server/team-press.js';
const TR = at('src/team-record.js'), TA = at(AF), TP = at(PF), { TaskGroupManager } = at('src/task-groups.js'), CLI = require(path.join(REPO, 'data/bin/vibespace-team'));
/** the verbs and the presses over a copy of the rules of giving */
const over = (from, to, name) => { const f = MK.write(MF, anchored(text(MF), from, to, name), name), own = (file, as) => MK.load(file, anchored(text(file), "require('./team-manage.js')", `require(${J(f)})`, as), as); return { A: own(AF, `${name}-acts`), P: own(PF, `${name}-press`) }; };

const NAMES = { lead: 'The lead', web: 'Web page', prices: 'Prices', pics: 'Pictures', quay: 'Quay' }, key = (w) => `claude:c-${w}-0001`, NAME = Object.fromEntries(Object.entries(NAMES).map(([w, n]) => [key(w), n]));
const [LEAD, WEB, PRICES, PICS, QUAY] = Object.keys(NAMES).map(key), GIVABLE = TR.TO_GIVE;
let made = 0;
/** ONE TEAM of a lead and four members. `web` opened `quay` itself */
function hub({ A = TA, P = TP, TG = TaskGroupManager } = {}) {
  const dir = scratchDir(`tmanage-${++made}`), runs = new Set(), did = [], tg = new TG({ dataDir: dir, homeDir: path.join(dir, 'home'), isLiveKey: (k) => runs.has(k) }), T = tg.createTeam({ title: 'Harbour works' }).id;
  const active = new Map(Object.entries(NAMES).map(([w, name]) => [`w-${w}`, { backend: 'claude', mode: 'chat', claudeSessionId: `c-${w}-0001`, backendSessionId: `c-${w}-0001`, name, cwd: dir, clients: new Map() }])), keyOf = (s) => `claude:${s.claudeSessionId}`;
  tg.setTeamLead(T, LEAD); for (const k of [WEB, PRICES, PICS, QUAY]) tg.bind(T, k, { by: 'start', since: Date.now(), says: { for: 'a part', by: k === QUAY ? WEB : LEAD } });
  const verb = (name) => async (args, ctx) => { did.push([name, args.target, ctx.caller && ctx.caller.sessionKey]); return { ok: true, target: args.target }; }, verbs = { 'conversations.end': verb('end'), 'conversations.archive': verb('archive'), 'conversations.resume': verb('resume') };
  const acts = A.create({ tasks: () => tg, verbs, sessions: () => active, keyOf, log() { } }), press = P.create({ tasks: () => tg, sessions: () => active, keyOf, copyWaits: () => false, program: () => ({ caps: {}, told: true }), bindWindow() { } });
  const by = (w) => ({ sessionKey: key(w) }), x = { runs, did, by, tg, T, acts, press, active, rows: () => tg.ledOf(T).manage.map((r) => [NAME[r.to] || r.to, r.act, r.over === 'team' ? 'team' : r.over.map((k) => NAME[k] || k), r.by === null ? null : NAME[r.by], r.pass]),
    give: (who, to, what, more = {}) => acts.give({ member: NAMES[to] || to, what, ...more }, by(who)), take: (who, from, what, more = {}) => acts.take({ member: NAMES[from] || from, what, ...more }, by(who)),
    may: (w) => acts.show({}, by(w), { agents: ['claude'] }).you.may, words: (who, on, line) => acts.set({ member: NAMES[on], for: line }, by(who)), page: async () => (await press.state(T)).team.members, set: (w, rights, base) => press.setRights(T, { member: key(w), rights, base }) };
  return x;
}
const code = (r) => (r.ok ? 'done' : r.code);

say('① whoever leads gives');
{
  const x = hub(), first = x.may('web'), all = await x.give('lead', 'web', `manage:${GIVABLE.join(',')}`, { over: 'team' }), now = x.may('web'), others = [PRICES, PICS, QUAY];
  ok(same(first, []) && code(all) === 'done' && same(now, GIVABLE.map((act) => ({ act, ...(TR.TO_NOBODY.includes(act) ? {} : { over: others }) }))) && same(all.may.map((m) => m.act), GIVABLE) && all.may.filter((m) => m.over).every((m) => m.all === true && m.over.length === 3 && m.pass === false), 'every right there is, in one command, over the whole team: that member has them over everybody but the lead and itself, and passes none of them on', { first, now, all });
  ok(x.rows().length === GIVABLE.length && x.rows().every((r) => r[3] === null), 'each is one row, given from the lead\'s place', x.rows());
  const y = hub(), some = await y.give('lead', 'web', 'manage: Stop , SET', { over: 'Prices,c-pics' }), mixed = await y.give('lead', 'web', 'manage:end', { over: 'own', pass: true }), stood = y.rows().length, more = await y.give('lead', 'c-web-0001', 'manage:archive', { over: 'own,Prices,Pictures', pass: true }), again = await y.give('lead', WEB, 'manage:end', { over: `own,${PICS}` }), less = await y.give('lead', 'web', 'manage:end', { over: 'team' });
  ok(code(some) === 'done' && same(some.may, [{ act: 'end', over: ['Prices', 'Pictures'], pass: false }, { act: 'set', over: ['Prices', 'Pictures'], pass: false }]) && more.ok && more.own === true && same(more.may, [{ act: 'end', over: ['Prices', 'Pictures', 'Quay'], all: true, pass: true }]) && same(y.rows(), [['Web page', 'end', ['Prices', 'Pictures', 'own'], null, true], ['Web page', 'set', ['Prices', 'Pictures'], null, false]]), 'by a name, an id or the first of it, in whatever case; stop, resume and archive are one right; a second one adds to the first', { some, more, rows: y.rows() });
  ok(mixed.code === 'pass_differs' && /has manage:end over "Prices", "Pictures" and may not pass that on/.test(mixed.why) && stood === 2 && less.code === 'pass_differs' && /and may pass that on: say --pass here too/.test(less.why), 'one that may be passed on, beside one of the same right that may not, over somebody else: refused, for it is one word for both', { mixed, less });
  ok(again.ok && again.already === true && y.rows().length === 2, 'what it has already is said to be so, and writes nothing', again);
  const z = hub(), none = async (what, more, to = 'web', who = 'lead') => code(await z.give(who, to, what, more)), table = {
    'no right named': [await none('manage', { over: 'team' }), 'what_missing'], 'one there is not': [await none('manage:delete', { over: 'team' }), 'no_such_right'], 'one that nobody sets so far': [await none('manage:context', { over: 'team' }), 'no_such_right'], 'over whom is not said': [await none('manage:end'), 'over_missing'], 'over nobody': [await none('manage:end', { over: ' , ' }), 'over_missing'],
    'the team and somebody': [await none('manage:end', { over: 'team,Prices' }), 'bad_args'], 'over a stranger': [await none('manage:end', { over: 'Nobody' }), 'no_member'], 'over the lead': [await none('manage:end', { over: 'The lead' }), 'on_lead'], 'over the one that gets it': [await none('manage:end', { over: 'Web page' }), 'over_itself'], 'to the lead': [await none('manage:end', { over: 'team' }, 'lead'), 'on_lead'],
    'by one that has it not': [await none('manage:end', { over: 'team' }, 'pics', 'prices'), 'no_right'], 'to oneself': [await none('manage:end', { over: 'team' }, 'prices', 'prices'), 'on_oneself'], 'over whom, of a thing': [await none('browser-profile:bp-1', { over: 'team' }), 'bad_args'], '«not», of a right': [code(await z.take('lead', 'web', 'manage:end', { not: true })), 'bad_args'] };
  ok(Object.values(table).every(([g, w]) => g === w) && !z.rows().length, 'each is refused by its own name, and nothing is written', { odd: Object.fromEntries(Object.entries(table).filter(([, [g, w]]) => g !== w)), rows: z.rows() });
  const half = await z.give('lead', 'web', 'manage:open,end,frob', { over: 'team' }), nobody = await z.give('lead', 'web', 'manage:report,end'), free = await z.give('lead', 'web', 'manage:report,open');
  ok(half.code === 'no_such_right' && nobody.code === 'over_missing' && nobody.why.includes('--over own') && free.ok && same(z.rows().map((r) => [r[1], r[2]]), [['report', []], ['open', []]]), 'all that one command names, or nothing of it; to speak first and to open members is done to nobody, so nobody is named', { half, nobody, free, rows: z.rows() });
}

say('② what it lets one do');
{
  const x = hub(), before = await x.words('web', 'prices', 'the winter prices'); await x.give('lead', 'web', 'manage:words', { over: 'Prices' }); const now = await x.words('web', 'prices', 'the winter prices'), other = await x.words('web', 'pics', 'no'), act = await x.give('web', 'pics', 'manage:words', { over: 'Prices' });
  ok(before.code === 'no_right' && now.ok && x.tg.ledOf(x.T).members.find((m) => m.key === PRICES).for === 'the winter prices' && other.code === 'no_right' && act.code === 'not_to_pass_on', 'the verb takes it from that member from then on, over whom it was given and nobody else; to give it on is another thing', { before, now, other, act });
  await x.take('lead', 'web', 'manage:words'); const after = await x.words('web', 'prices', 'the summer prices'); ok(after.code === 'no_right' && x.tg.ledOf(x.T).members.find((m) => m.key === PRICES).for === 'the winter prices', 'taken back, the verb refuses it again', after);
  await x.give('lead', 'web', 'manage:words', { over: 'own' }); const own = await x.words('web', 'quay', 'the quay wall'), not = await x.words('web', 'prices', 'no'); ok(own.ok && not.code === 'no_right', 'over whom it opened itself: that one, and not the others', { own, not });
}

say('③ given on');
{
  const x = hub(); await x.give('lead', 'web', 'manage:end', { over: 'Prices,Pictures', pass: true }); await x.give('lead', 'web', 'manage:set', { over: 'team' });
  const on = await x.give('web', 'quay', 'manage:end', { over: 'Prices' }), wide = await x.give('web', 'quay', 'manage:end', { over: 'Pictures,Quay' }), far = await x.give('web', 'prices', 'manage:end', { over: 'Pictures,Quay' }), kept = await x.give('web', 'quay', 'manage:set', { over: 'Prices' });
  ok(on.ok && same(x.rows().find((r) => r[3] === 'Web page'), ['Quay', 'end', ['Prices'], 'Web page', false]) && same(x.may('quay'), [{ act: 'end', over: [PRICES] }]), 'over one it may pass it on over, in its own name', { on, rows: x.rows() });
  ok(wide.code === 'over_itself' && far.code === 'not_to_pass_on' && /"Quay"/.test(far.why) && !/"Pictures"/.test(far.why) && far.ask === LEAD && kept.code === 'not_to_pass_on' && x.rows().length === 3, 'over one it may not: that one is named, whom to ask too, and nothing is given', { far, kept });
  const team = await x.give('web', 'quay', 'manage:end', { over: 'team' }); ok(team.ok && same(team.may[0].over, ['Prices', 'Pictures']) && !team.may[0].all, 'over the whole team by one that has it over two: those two, and the answer says so', team);
  // …by their names in the record: said as the whole team it would grow with what its giver is given later
  const later = async () => { const y = hub(); await y.give('lead', 'web', 'manage:end', { over: 'Prices', pass: true }); await y.give('web', 'quay', 'manage:end', { over: 'team' }); const row = y.rows().find((r) => r[3] === 'Web page'); y.tg.setTeamLead(y.T, WEB); return { row: row && row[2], quay: y.may('quay') }; }, grown = await later(); ok(same(grown, { row: ['Prices'], quay: [{ act: 'end', over: [PRICES] }] }), 'its giver leads the team later: what it had given stays over the one it had then, and does not reach the former lead', grown);
  const z = hub(), base = async (w) => (await z.page()).find((m) => m.key === key(w)).rights.stamp, saves = async (over2) => z.set('web', [{ act: 'end', over: over2, pass: true }], await base('web')); await saves('team'); await z.give('web', 'prices', 'manage:end', { over: 'team' }); const less = await saves([PICS]), mid = z.may('prices'), whole = await saves('team'), end = z.may('prices'); await saves([QUAY]);
  ok(less.ok && !less.fell && same(less.less, ['Prices']) && same(mid, [{ act: 'end', over: [PICS] }]) && whole.ok && same(end, mid) && same(z.may('prices'), []), 'the person makes a right less, and then whole again: whoever had it by that member keeps what was left, is said to have less, and has nothing of what comes later', { less, mid, end, last: z.may('prices') });
}

say('④ taken back');
{
  /** web may end everybody and pass that on; it gave it to prices, and prices to pics; quay may give over everybody */
  const set = async (o) => { const x = hub(o); await x.give('lead', 'web', 'manage:end', { over: 'team', pass: true }); await x.give('web', 'prices', 'manage:end', { over: 'team', pass: true }); await x.give('prices', 'pics', 'manage:end', { over: 'team' }); await x.give('lead', 'pics', 'manage:set', { over: 'Prices,Quay' }); await x.give('lead', 'quay', 'manage:give', { over: 'team' }); return x; };
  const x = await set(), all = await x.take('lead', 'web', 'manage:end'); ok(all.ok && same(all.took, ['end']) && same(all.still, []) && same(all.fell, ['Prices', 'Pictures']) && same([x.may('web'), x.may('prices'), x.may('pics').map((m) => m.act)], [[], [], ['set']]), 'whoever had it through that member has it no more, and the answer names them', { all, pics: x.may('pics') });
  const y = await set(), other = await y.take('pics', 'prices', 'manage:end'), own = await y.take('web', 'prices', 'manage:end'); ok(other.code === 'nothing_to_take' && /"Web page"/.test(other.why) && other.ask === LEAD && own.ok && same(own.fell, ['Pictures']), 'one takes back what it gave itself; what another gave is refused, with the name of who gave it', { other, own });
  const z = await set(), any = await z.take('quay', 'pics', 'manage:end'), its = await z.take('quay', 'pics', 'manage:set'); ok(any.ok && its.code === 'nothing_to_take' && /its lead/.test(its.why) && z.may('pics').length === 1, 'by the right to give over that member: what any member gave it, never what was given from the lead\'s place', { any, its });
  const w = await set(), whole = await w.take('lead', 'web', 'manage:end', { over: 'Prices' }), one = await w.take('lead', 'pics', 'manage:set', { over: 'Prices' }), none = await w.take('lead', 'pics', 'manage:set', { over: 'Web page' }), two = await w.take('lead', 'pics', 'manage:set', { over: 'Quay', pass: true });
  ok(whole.code === 'over_whole' && one.ok && same(one.over, ['Prices']) && same(one.still, [{ act: 'set', over: ['Quay'], pass: false }]) && none.code === 'nothing_to_take' && two.code === 'bad_args', 'over some of them, and what is left is said; the whole team is no list to take one from', { whole, one, none, two });
  const pass = await w.take('lead', 'web', 'manage:end', { pass: true }), twice = await w.take('lead', 'web', 'manage:end', { pass: true }); ok(pass.ok && pass.pass === true && same(pass.fell, ['Prices', 'Pictures']) && w.may('web')[0].over.length === 3 && !w.may('web')[0].pass && twice.code === 'nothing_to_take', 'only that it may be passed on: it keeps the right itself, and whoever had it by that one has it no more', { pass, twice });
  const v = await set(); await v.give('lead', 'web', 'manage:open,set', { over: 'team' }); const every = await v.take('lead', 'web', 'manage'), bare = await v.take('lead', 'web', 'manage'); ok(every.ok && same([...every.took].sort(), ['end', 'open', 'set']) && !v.may('web').length && bare.code === 'nothing_to_take', 'with no right named: all of it', { every, bare });
  const red = await set(over('fell = of(2), less = of(1);', 'fell = [], less = [];', 'says-nothing-of-the-others')), quiet = await red.take('lead', 'web', 'manage:end'); ok(quiet.ok && !quiet.fell && !red.may('prices').length, 'RED (whom it touches is not looked for): two lose a right and nobody says so', quiet);
}

say('⑤ who leads, and who leaves');
{
  const x = hub(); await x.give('lead', 'web', 'manage:end', { over: 'team', pass: true }); await x.give('web', 'prices', 'manage:end', { over: 'Pictures' }); await x.give('lead', 'pics', 'manage:words', { over: 'Quay' });
  x.tg.setTeamLead(x.T, PICS); ok(same(x.may('prices'), []) && x.may('web').length === 1 && x.may('pics').length === TR.ACTS.length && x.may('lead').length === 0, 'another one leads: what was given from the lead\'s place stands, over whoever leads now it reaches nobody, and the former one has no more than was given to it', { prices: x.may('prices'), web: x.may('web'), was: x.may('lead') });
  x.tg.setTeamLead(x.T, LEAD); ok(same(x.may('pics'), []) && !x.may('prices').length && x.may('web').length === 1, 'and back: what the one between had been given before does not come back, nor what others had over it by its name; what was given over the whole team stands', { pics: x.may('pics'), prices: x.may('prices'), rows: x.rows() });
  await x.give('web', 'prices', 'manage:end', { over: 'Quay' }); x.tg.unbind(x.T, WEB, { by: 'person' }); const away = x.may('prices'); x.tg.bind(x.T, WEB); ok(same(away, []) && same(x.may('web'), []) && same(x.may('prices'), []) && !x.rows().length, 'whoever leaves takes along what it gave, and comes back with nothing', x.rows());
}

say('⑥ the person\'s form');
{
  const x = hub(), its = async (w) => (await x.page()).find((m) => m.key === key(w)), a0 = await its('web'), want = [{ act: 'end', over: [PRICES, 'own'], pass: true }, { act: 'report', pass: false }], a = await x.set('web', want, a0.rights.stamp), a1 = await its('web');
  ok(same(a0.rights, { rows: [], stamp: a0.rights.stamp, by: [] }) && a.ok && !a.already && same(a.rows, [{ act: 'end', over: [PRICES, 'own'], pass: true }, { act: 'report', over: [], pass: false }]) && same(a1.rights, { rows: a.rows, stamp: a.stamp, by: [] }) && a.stamp !== a0.rights.stamp && (await its('lead')).rights === undefined, 'what one may do is on the page of each member and not of the lead; saved, it stands as it was said', { a0: a0.rights, a, a1: a1.rights });
  ok(same(x.may('web'), [{ act: 'end', over: [PRICES, QUAY], pass: true }, { act: 'report' }]), '…and that member has it', x.may('web'));
  const again = await x.set('web', want, a0.rights.stamp), stale = await x.set('web', [], a0.rights.stamp), bare = await x.set('web', [{ act: 'set', over: 'team' }]); ok(again.ok && again.already === true && stale.code === 'list_changed' && same(stale.rows, a.rows) && stale.stamp === a.stamp && bare.code === 'base_needed' && x.rows().length === 2, 'the same save pressed twice is done; over anything else than the page read nothing is saved, and what stands comes with the answer', { again, stale, bare });
  await x.give('web', 'pics', 'manage:end', { over: 'Prices' }); const p = await its('pics'); ok(same(p.rights.rows, []) && same(p.rights.by, [{ act: 'end', by: WEB, over: [PRICES], pass: false }]), 'what another member gave stands beside the form, with whose it is', p.rights);
  const mine = await x.set('pics', [{ act: 'set', over: 'team' }], p.rights.stamp), both = (await its('pics')).rights; ok(mine.ok && both.by.length === 1 && both.rows.length === 1, 'and a save of the form leaves it', both);
  const cut = await x.press.cutRight(x.T, { member: PICS, act: 'end', by: WEB }), twice = await x.press.cutRight(x.T, { member: PICS, act: 'end', by: WEB }), half = await x.press.cutRight(x.T, { member: PICS, act: 'end' }), after = (await its('pics')).rights; ok(cut.ok && twice.code === 'nothing_to_take' && half.code === 'bad_args' && !after.by.length && after.rows.length === 1, 'it goes by a press of its own, once, and the form\'s own rows stay', { cut, twice, half, after });
  await x.give('web', 'pics', 'manage:end', { over: 'Prices' }); const fell = await x.set('web', [], a.stamp), gone = (await its('pics')).rights; ok(fell.ok && same(fell.fell, ['Pictures']) && same(gone.by, []) && !x.rows().some((r) => r[3] === 'Web page'), 'a right taken out of the form goes from whoever had it by that one, named in the answer, and off the record', { fell, gone });
  const base = (await its('quay')).rights.stamp, odd = { 'no list': await x.set('quay', 'all', base), 'an act twice': await x.set('quay', [{ act: 'end', over: 'team' }, { act: 'end', over: [PICS] }], base), 'pass is a word': await x.set('quay', [{ act: 'end', over: 'team', pass: 'yes' }], base), 'over is a word': await x.set('quay', [{ act: 'end', over: 'all' }], base), 'over nobody': await x.set('quay', [{ act: 'end', over: [] }], base), 'over itself': await x.set('quay', [{ act: 'end', over: [QUAY] }], base), 'over the lead': await x.set('quay', [{ act: 'end', over: [LEAD] }], base), 'one that nobody sets so far': await x.set('quay', [{ act: 'context', over: 'team' }], base), 'the lead': await x.set('lead', [{ act: 'end', over: 'team' }], base), 'a stranger': await x.press.setRights(x.T, { member: 'claude:c-none', rights: [], base }), 'no team': await x.press.setRights('T-none', { member: QUAY, rights: [], base }) };
  ok(same(Object.values(odd).map(code), ['bad_args', 'bad_args', 'bad_args', 'bad_args', 'over_missing', 'over_itself', 'over_leads', 'no_such_right', 'on_lead', 'no_member', 'no_team']) && !(await its('quay')).rights.rows.length, 'what a page would not send is refused by its name, and nothing is saved', Object.fromEntries(Object.entries(odd).map(([n, r]) => [n, code(r)])));
  // who can be meant is said with each No that has to do with it
  const known = await x.set('quay', [{ act: 'end', over: [PRICES] }], 'an older one'), off = await x.set('quay', [{ act: 'end', over: [PRICES, 'claude:c-none'] }], base); ok(known.code === 'list_changed' && same(known.others, [WEB, PRICES, PICS]) && off.code === 'over_gone' && off.who === 'claude:c-none' && same(off.others, known.others) && odd['over the lead'].who === LEAD && same(odd['over the lead'].others, known.others), 'a No that has to do with who is in the team says who it is, and whom a right can be over now', { known, off });
  x.tg.setTeamLead(x.T, null); const lone = await x.set('quay', [{ act: 'end', over: 'team' }], base); ok(lone.ok && !x.may('quay').length, 'while nobody leads the person may say it all the same, and it holds once somebody does', { lone: code(lone), may: x.may('quay') }); x.tg.setTeamLead(x.T, LEAD); ok(x.may('quay').length === 1, '…then', x.may('quay'));
  // while nobody leads the form shows what stands in the record, and saves over that
  x.tg.setTeamLead(x.T, null); const shown = (await its('quay')).rights, blind = await x.set('quay', [{ act: 'report', pass: false }], base), keeps = await x.set('quay', [...shown.rows, { act: 'report', pass: false }], shown.stamp); ok(same(shown.rows, [{ act: 'end', over: 'team', pass: false }]) && shown.stamp !== base && blind.code === 'list_changed' && keeps.ok && x.rows().filter((r) => r[0] === 'Quay').length === 2, 'while nobody leads the form shows what one has from the lead\'s place all the same, though none of it holds; a page that did not see it saves nothing over it', { shown, blind: code(blind), rows: x.rows() });
  x.tg.setTeamLead(x.T, LEAD); const top = await x.set('lead', [], base); ok(top.code === 'on_lead', 'for whoever leads nothing is saved, and an empty form is no «done»', top);
  x.tg.update(x.T, { archived: true }); const put = await x.set('quay', [], base), cut2 = await x.press.cutRight(x.T, { member: PICS, act: 'end', by: WEB }); x.tg.update(x.T, { archived: false }); ok(put.code === 'team_away' && cut2.code === 'team_away', 'in a team that is archived nobody\'s right is changed: bring it back first', { put, cut2 });
  x.tg.isHeldUnread = () => true; ok((await x.set('quay', [], base)).code === 'TASK_GROUPS_UNREAD', 'while the Task Groups are held unread nothing is saved');
  const y = hub(over('if (!v.ok) return no(v.code, STAMP.WORDS[v.code], { ...rowsFor(S, m.key), others });', '', 'the-later-save-wins')), s = (await y.page()).find((m) => m.key === WEB).rights.stamp; await y.set('web', [], s); await y.set('web', [{ act: 'end', over: 'team' }], s); await y.set('web', [{ act: 'set', over: 'team' }], s); ok(y.may('web')[0].act === 'set', 'RED (the stamp is not asked): a page that never saw what another one saved writes over it', y.may('web'));
}

say('⑦ the disk');
{
  const x = hub(); x.tg.persisted = async () => false; const g = await x.give('lead', 'web', 'manage:open'), again = await x.give('lead', 'web', 'manage:open'), base = (await x.page()).find((m) => m.key === WEB).rights.stamp, f = await x.set('web', [], base);
  ok(g.ok && g.notOnDisk === true && again.already === true && again.notOnDisk === true && f.ok && f.notOnDisk === true, 'it stands and is not on the disk yet: said to the agent and to the page, and again where it is given a second time', { g, again, f });
}

say('⑧ a full list');
{
  const x = hub(); x.tg.writeLed(x.T, 'a trial', (led) => ({ ...led, manage: Array.from({ length: TR.MANAGE_MAX }, (_, i) => ({ to: i ? PRICES : WEB, act: 'end', over: [PICS], by: null, pass: false, at: i })) }));
  const add = await x.give('lead', 'web', 'manage:end', { over: 'Quay' }), more = await x.give('lead', 'web', 'manage:end,set', { over: 'Prices' }), base = (await x.page()).find((m) => m.key === QUAY).rights.stamp, form = await x.set('quay', [{ act: 'end', over: 'team' }], base);
  ok(add.ok && more.code === 'list_full' && form.code === 'list_full' && x.rows().length === TR.MANAGE_MAX && !x.rows()[0][2].includes('Prices'), 'one row more is refused by name, the whole command with it; a row that stands is added to', { add: code(add), more, form: code(form) });
}

say('⑨ the words of the command');
{
  const x = hub(), run = async (who, ...argv) => { const out = [], err = []; const rc = await CLI.run(argv, { call: async (_m, route, body) => { const r = await x.acts[route.split('/').pop()](body, { sessionKey: key(who) }); return { ok: r.ok, data: r.ok ? r : { ok: false, code: r.code, error: r.why } }; }, out: (t) => out.push(t), err: (t) => err.push(t), read: () => '', there: () => true }); return rc ? `${rc} ${err.join('\n').split('\n')[0]}` : out.join('\n'); };
  const lines = [await run('lead', 'give', 'Web page', 'manage:end', '--over', 'Prices,own', '--pass'), await run('web', 'give', 'Quay', 'manage:end', '--over', 'Prices'), await run('lead', 'give', 'Web page', 'manage:report'), await run('lead', 'take', 'Web page', 'manage:end', '--over', 'own'), await run('lead', 'take', 'Web page', 'manage:end', '--pass'), await run('lead', 'take', 'Web page', 'manage')];
  ok(same(lines, ['Web page may stop, bring back and archive "Prices", "Quay" (and may pass that on). Whom it opens itself later is in it. Tell it: vibespace-msg send c-web-0001 "…"', 'Quay may stop, bring back and archive "Prices". Tell it: vibespace-msg send c-quay-0001 "…"', 'Web page may speak first to the user. Tell it: vibespace-msg send c-web-0001 "…"',
    'Web page: manage:end is taken back over whom it opens itself\n  it may still stop, bring back and archive "Prices" (and may pass that on)', 'Web page: manage:end is not to be passed on any more\n  with it went what others had by it: "Quay"', 'Web page: manage:end, manage:report is taken back']), 'given, given on, taken back in part and whole: who may do what to whom, and whom it touched', lines);
  const no = [await run('prices', 'give', 'Web page', 'manage:end', '--over', 'team'), await run('lead', 'give', 'Web page', 'manage:end')]; ok(/^1 vibespace-team: refused \[no_right\]/.test(no[0]) && /^1 vibespace-team: refused \[over_missing\]: say over whom Web page may do that: --over team/.test(no[1]), 'a refusal comes with its name and what to say instead', no);
  await run('lead', 'give', 'Web page', 'manage:end', '--over', 'team'); const seen = x.acts.show({}, { sessionKey: LEAD }, { agents: ['claude'] }), words = CLI.showWords(seen); ok(/"Web page" \(claude:c-web-0001\)[^\n]*\n[^\n]*\n    may: stop, bring back and archive every member\n/.test(words) && !/"Prices" \([^\n]*\n[^\n]*\n    may:/.test(words), '`show` says beside each member what it may do to the others', words);
}

say('⑩ nothing wakes');
{
  /** a chain, its source taken back, and the same right given again over somebody else */
  const again = async (o) => { const x = hub(o); await x.give('lead', 'web', 'manage:end', { over: 'team', pass: true }); await x.give('web', 'prices', 'manage:end', { over: 'team' }); const t = await x.take('lead', 'web', 'manage:end'), g = await x.give('lead', 'web', 'manage:end', { over: 'Pictures', pass: true }); return { fell: t.fell, given: g.ok, prices: x.may('prices'), rows: x.rows().length }; };
  const own = await again(), sleeps = MK.load('src/task-groups.js', anchored(text('src/task-groups.js'), 'TEAM_RIGHTS.pruned(TR.kept(t.led, t.sessions), t.sessions)', 'TR.kept(t.led, t.sessions)', 'rows-that-sleep'), 'rows-that-sleep').TaskGroupManager, red = await again({ TG: sleeps });
  ok(same(own, { fell: ['Prices'], given: true, prices: [], rows: 1 }) && same(red.prices, [{ act: 'end', over: [PICS] }]) && red.rows === 2, 'a right that was taken back and is given again gives back that one alone (RED: the rows behind it are left where they lay, and one that nobody named has it again)', { own, red });
  const x = hub(); await x.give('lead', 'web', 'manage:end', { over: 'Prices' }); await x.give('lead', 'web', 'manage:words', { over: 'own' }); const before = x.may('web'); x.tg.unbind(x.T, PRICES, { by: 'person' }); x.tg.unbind(x.T, QUAY, { by: 'person' }); x.tg.bind(x.T, PRICES); x.tg.bind(x.T, QUAY);
  ok(before.length === 2 && same(x.may('web'), []), 'one that was taken out and is put back is under nobody: not by its name, and not as one that somebody opened', { before, now: x.may('web'), rows: x.rows() });
  const y = hub(); await y.give('lead', 'web', 'manage:end', { over: 'team', pass: true }); await y.give('web', 'prices', 'manage:end', { over: 'Pictures' }); y.runs.add(WEB); y.tg.noteArchived([]); y.tg.noteArchived([WEB]);
  const still = y.tg.get(y.T).sessions.includes(WEB), act = await y.acts.archive({ member: 'Pictures' }, y.by('web')); ok(still && same(y.may('web'), []) && !y.may('prices').length && act.code === 'no_right' && !y.did.length, 'one that is archived while its program runs is of the team until that ends, and manages nobody from then on; what it gave is gone', { still, rows: y.rows(), act });
}

say('⑪ all that a take names, or nothing');
{
  const x = hub(); await x.give('lead', 'prices', 'manage:end,open', { over: 'Web page' }); await x.give('lead', 'prices', 'manage:set', { over: 'Web page,Pictures' }); await x.give('lead', 'web', 'manage:words', { over: 'team', pass: true }); await x.give('web', 'prices', 'manage:words', { over: 'Pictures' }); await x.give('lead', 'web', 'manage:give', { over: 'Prices' }); const rows = J(x.rows());
  const no = { 'one done to nobody, over somebody': await x.take('lead', 'prices', 'manage:end,open', { over: 'Web page' }), 'a right it has not': await x.take('lead', 'prices', 'manage:end,counts'), 'a name one of them is not over': await x.take('lead', 'prices', 'manage:end,set', { over: 'Pictures' }), 'a name none is over': await x.take('lead', 'prices', 'manage', { over: 'Pictures,Quay' }), 'one that the lead gave, by a member': await x.take('web', 'prices', 'manage:words,end'), 'no right behind the colon': await x.take('lead', 'prices', 'manage:') };
  ok(same(Object.values(no).map(code), ['bad_args', 'nothing_to_take', 'nothing_to_take', 'nothing_to_take', 'nothing_to_take', 'what_missing']) && J(x.rows()) === rows && no['a right it has not'].why.includes('manage:counts') && no['a name none is over'].why.includes('"Quay"') && no['one that the lead gave, by a member'].why.includes('its lead'), 'what cannot be taken is named, and the rest of that command stays with it', Object.fromEntries(Object.entries(no).map(([k, r]) => [k, `${r.code}: ${r.why}`])));
  const some = await x.take('lead', 'prices', 'manage', { over: 'Pictures' }), two = await x.take('lead', 'prices', 'manage:end,open'); ok(some.ok && same([...some.took].sort(), ['set', 'words']) && two.ok && same([...two.took].sort(), ['end', 'open']) && same(x.may('prices'), [{ act: 'set', over: [WEB] }]), 'with no right named: those that are over that one, and the answer names no other', { some, two, now: x.may('prices') });
  const z = hub(), none = await z.give('lead', 'prices', 'manage:end', { over: 'own' }), alone = await z.give('lead', 'web', 'manage:end', { over: 'Prices', pass: true }), own = await z.give('web', 'pics', 'manage:end', { over: 'own' }); ok(none.ok && same(none.may, [{ act: 'end', over: [], pass: false }]) && none.own === true && alone.ok && own.code === 'not_to_pass_on', 'over whom it opens itself, and it has opened nobody: said so; by one that has it over names, and none of them is one it opened: refused', { none, own });
}

say('⑫ the verbs themselves');
{
  const x = hub(), tries = async () => [code(await x.acts.stop({ member: 'Prices' }, x.by('web'))), code(await x.acts.archive({ member: 'Prices' }, x.by('web'))), code(await x.acts.archive({ member: 'Pictures' }, x.by('web')))], before = await tries(); await x.give('lead', 'web', 'manage:end', { over: 'Prices' }); const now = await tries(), did = x.did.map((d) => [d[0], d[2]]); await x.take('lead', 'web', 'manage:end'); const after = await tries();
  ok(same(before, ['no_right', 'no_right', 'no_right']) && same(now, ['done', 'done', 'no_right']) && same(did, [['end', WEB], ['archive', WEB]]) && same(after, before) && x.did.length === 2, 'a member stops and archives whom it was given, by the verbs of whoever leads, nobody else, and no longer once it is taken back', { before, now, did, after });
}
report();
