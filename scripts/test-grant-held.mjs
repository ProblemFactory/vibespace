#!/usr/bin/env node
// test-grant-held — WHO MAY USE IT TODAY, WHERE A ROW NAMES A PLACE IN A TEAM (row B-5418, 主开发 r18278 (4), lane bl-design; src/grant-held.js over src/grant-model.js, src/server/grants-store.js, team-facts.js placesOver).
//   ① the lead's place: whoever leads now, nobody else of the team, and nobody writes the row for it
//   ② a share stands while its giver may use the thing itself: along a chain, in a circle, after the giver lost it or left
//   ②b a share may be of less than its giver has: one login of a site, one chat of an account; «only the lead» holds in the wider list too
//   ②d A SHARE OF THE WIDER THING REACHES NO PART OF IT THAT THE PERSON CLOSED TO ITS MEMBER; while nobody can tell whether a list leaves it out, it is «not known»
//   ②c an automation key is shared by whoever leads, and by nobody else
//   ③ along a share the settings only get narrower; two roads to one member are two entries
//   ④ what is not passed on, and whoever the row leaves out
//   ⑤ THE LAW OF THE ROW AS STORED: one that was worked out is refused by the writer and shown on no page to be saved again
//   ⑥ what nobody can read now is «not known», for whoever it hangs on, and never «no»
//   ⑦ the real thing: the Task Group store, the live conversations, the grants store, a door's own judge
//   ⑧ the row beside it: an id that changes, a team that is deleted, «only this one» leaves by name only, a release before this one reads less
//   ⑨ who asks this reading: the judges, and nobody who writes
//   ⑩ A PLACE LEAVES A ROW BY ITS NAME ONLY: a Save that is silent on the team loses none of it, and is not held up by what came and went there
//   ⑪ NOT FOR THIS ONE: what the lead keeps from a member reaches it by no road of the team, neither the group's entry nor a share; what the person gave it by its name, and what everybody has, it has
// Run: node scripts/test-grant-held.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { trackedFiles } from './tracked-files.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), MK = mutantCopies('grant-held', REPO);
const HF = 'src/grant-held.js', MF = 'src/grant-model.js', SF = 'src/server/grants-store.js', FF = 'src/server/team-facts.js';
const H = require('../' + HF), GM = require('../' + MF), GS = require('../' + SF), TF = require('../' + FF);
const without = (from, to, name, f = HF) => MK.load(f, anchored(text(f), from, to, name), name);

const [L, A, B, C, OUT] = ['lead', 'a', 'b', 'c', 'out'], RES = 'cn-000000000001', ALL = [L, A, B, C, OUT];
const conv = (key, more = {}) => ({ kind: 'conversation', key, ...more }), group = (id, more = {}) => ({ kind: 'group', id, ...more }), post = (more = {}) => ({ kind: 'post', team: 'T', ...more }), share = (key, from, more = {}) => ({ kind: 'member', team: 'T', key, from, ...more });
const row = (to, except = [], door = 'connection', resource = RES) => ({ door, resource, to, except });
/** a team as the hub's reader hands it out; `of`: other Task Groups somebody is in, `dark`: whose groups cannot be read now, `not`: what the lead keeps from somebody (things, null = everything), `mute`: who shares nothing */
const world = ({ lead = L, here = [L, A, B, C], of = {}, dark = [], not = {}, mute = [] } = {}) => {
  const nots = (key, id) => (not[key] || []).map((x) => GM.markNot(id, x)), facts = (key) => ({ conversationKeys: [key], groupIds: [...(here.includes(key) && !dark.includes(key) ? ['T', ...nots(key, 'T')] : []), ...(of[key] || [])], inheritedGroupIds: here.includes(key) && !dark.includes(key) ? ['UP', ...nots(key, 'UP')] : [], ...(dark.includes(key) ? { groupsUnreadable: true } : {}) });
  return { of: (id) => (id === 'T' ? { lead, members: here.map((key) => ({ key, keys: [key], ...(mute.includes(key) ? { shares: false } : {}) })) } : null), facts: (id, m) => facts(m.key), ask: facts };
};
const verdicts = (r, w, held = H, opts) => { const rows = held.heldRows(r, w, opts); return Object.fromEntries(ALL.map((k) => [k, GM.admits(rows, w.ask(k))])); };
const inn = (r, w = world(), held = H) => Object.entries(verdicts(r, w, held)).filter(([, v]) => v.ok).map(([k]) => k);

console.log('① the lead\'s place');
{
  const r = row([post()]), asWas = J(r), now = [world(), world({ lead: A }), world({ lead: null }), world({ lead: OUT })];
  ok(same(now.map((w) => inn(r, w)), [[L], [A], [], []]) && J(r) === asWas, 'whoever leads now may use it, nobody else of the team; with another lead that one may and the one before may not; and the row is as it was', now.map((w) => inn(r, w)));
  const R = without('lead = team.lead ? at(team.lead) : null', 'lead = team.members[0]', 'the-lead-of-that-day'); ok(same(inn(r, now[1], R), [L]), 'RED (who led when it was given): with another lead it stays with the one before', inn(r, now[1], R));
  ok(!inn(r, world(), { heldRows: (x) => [x] }).length, 'the row as stored lets nobody in by a place');
  const plain = row([group('T'), conv(OUT)]); ok(H.heldRows(plain, world())[0] === plain, 'a row that names no place is that very row');
}

console.log('② a share and its giver');
{
  const cases = [
    ['from the lead, who has it by its place', row([post(), share(A, L)]), world(), [L, A]],
    ['another leads, and nobody shared it with the one who does', row([post(), share(A, L)]), world({ lead: B }), [B]],
    ['from one the person named', row([conv(C), share(A, C)]), world(), [A, C]],
    ['…who left the team, and keeps what it has', row([conv(C), share(A, C)]), world({ here: [L, A, B] }), [C]],
    ['with one who left the team', row([conv(C), share(A, C)]), world({ here: [L, B, C] }), [C]],
    ['from one who has it through another Task Group: whoever is of that one was chosen by the person, and it goes no further', row([group('G'), share(A, C)]), world({ of: { [C]: ['G'] } }), [C]],
    ['…by its name as well: that goes on', row([group('G'), conv(C), share(A, C)]), world({ of: { [C]: ['G'] } }), [A, C]],
    ['…and another team\'s share is that team\'s', row([conv(B), { ...share(C, B), team: 'T2' }, share(A, C)]), (() => { const w = world(); return { ...w, of: (id) => w.of(id === 'T2' ? 'T' : id) }; })(), [B, C]],
    ['along a chain', row([share(B, A), post(), share(A, L)]), world(), [L, A, B]],
    ['taken from the one it all hangs on', row([share(B, A), share(A, L)]), world(), []],
    ['two who shared it with each other', row([share(A, B), share(B, A)]), world(), []],
    ['a circle that one of them holds up', row([conv(A), share(A, C), share(C, B), share(B, A)]), world(), [A, B, C]],
    ['of a team that is no more', { ...row([conv(L), { ...share(A, L), team: 'T-gone' }]) }, world(), [L]],
  ];
  for (const [what, r, w, want] of cases) ok(same(inn(r, w).sort(), [...want].sort()), what, inn(r, w));
  const R = without('for (const e of [...has(from).on])', "for (const e of [{ kind: 'conversation', key: from.key }])", 'a-share-by-itself');
  const at = (words) => cases.find(([what]) => what.startsWith(words)); ok(same(inn(at('two who shared')[1], world(), R), [A, B]) && same(inn(at('taken from the one')[1], world(), R), [A, B]), 'RED (it is not asked whether the giver has it): a circle holds itself up, and what was taken from the giver stays', inn(at('two who shared')[1], world(), R));
  const RG = without("(e, team) => e.kind === 'conversation' && ", "(e, team) => ['conversation', 'group'].includes(e.kind) && ", 'any-group-travels'); ok(same(inn(at('from one who has it through')[1], at('from one who has it through')[2], RG), [A, C]), 'RED (what comes by any Task Group goes on): one of the team has what the person gave to the members of another group', inn(at('from one who has it through')[1], at('from one who has it through')[2], RG));
}

console.log('②b a share of less than its giver has');
{
  const G = { of: { [L]: ['G'] } }, wide = (to, except) => [row(to, except, 'connection', 'cn-0000000000ff')], held = (key, by) => conv(key, { worked: { team: 'T', ...by } }), wideOf = (to, rule = H) => rule.heldRows(row(to, [], 'connection', 'cn-0000000000ff'), world()), cases = [
    ['the giver has the wider thing: the share gives this one', row([share(A, L)]), wide([conv(L)]), world(), [A]],
    ['…through another Task Group: it goes no further', row([share(A, L)]), wide([group('G')]), world(G), []],
    ['…as whoever leads', row([share(A, L)]), wide([held(L, { post: true })]), world(), [A]],
    ['…and along a chain', row([share(B, A), share(A, L)]), wide([conv(L)]), world(), [A, B]],
    ['nobody gave the giver the wider one', row([share(A, L)]), wide([conv(OUT)]), world(), []],
    ['the wider one leaves the giver out', row([share(A, L)]), wide([group('G')], [conv(L)]), world(G), []],
    ['only the giver may have the wider one', row([share(A, L)]), wide([conv(L, { keeps: true })]), world(), []],
    ['…only the lead, by its place', row([share(A, L)]), wideOf([post({ keeps: true })]), world(), []],
    ['…whoever leads, and it may go on', row([share(A, L)]), wideOf([post()]), world(), [A]],
    ['this one leaves the giver out, and it has the wider one all the same', row([share(A, L)], [conv(L)]), wide([conv(L)]), world(), [A]],
    ['this one leaves out whom it is for', row([share(A, L)], [conv(A)]), wide([conv(L)]), world(), []],
    ['the wider one leaves out whom it is for: no part of it comes to that one by another member', row([share(A, L)]), wide([conv(L)], [conv(A)]), world(), []],
    ['…and by the person\'s own word here it does, which it may pass on', row([conv(A), share(A, L), share(B, A)]), wide([conv(L)], [conv(A)]), world(), [A, B]],
    ['a giver that is nobody now', row([share(A, L)]), wide([conv(L)]), (() => { const w = world(); return { ...w, facts: (id, m) => ({ ...w.facts(id, m), ...(m.key === L ? { nobody: true } : {}) }) }; })(), []],
  ];
  const by = (r, wider, w, held = H) => { const rows = held.heldRows(r, w, { wider }); return ALL.filter((k) => GM.admits(rows, w.ask(k)).ok); };
  for (const [what, r, wider, w, want] of cases) ok(same(by(r, wider, w), want), what, by(r, wider, w));
  const dim = world({ dark: [L] }), rows = H.heldRows(row([share(A, L)]), dim, { wider: wide([group('G')]) }); ok(GM.admits(rows, { ...dim.ask(A), groupsUnreadable: true }).code === 'groups_unreadable' && GM.admits(rows, dim.ask(A)).code === 'groups_unreadable', 'whether the giver has the wider one cannot be read now: «not known»', rows);
  const both = [row([share(A, C), share(C, L)], [conv(C)]), wide([conv(L), conv(C)]), world()]; ok(same(by(...both), [A]), 'one that this row leaves out, and that has the wider one: it shares what it has, and no share lets it in here', by(...both));
  const R = without('above.length ? GM.admits(above, facts, things) : { ok: false }', '{ ok: false }', 'this row alone'), whole = [cases[0], cases.find(([what]) => what.startsWith('this one leaves the giver out'))]; ok(whole.every(([, r, wider]) => !by(r, wider, world(), R).length), 'RED (this row alone is asked whether the giver has it): nothing narrower can be shared');
  { const RK = without("...(keeps && kind === 'post' ? { keeps: true } : {}), ", '', 'only-the-lead-forgotten'), red = by(row([share(A, L)]), wideOf([post({ keeps: true })], RK), world(), RK); ok(same(red, [A]), 'RED (the place in the wider list is worked out without its «only the lead»): the lead hands a part of it on', red); }
  { const at = cases.findIndex(([what]) => what.startsWith('the wider one leaves out whom')), RS = without('has(x.m).open && !has(x.m).shut && !has(x.m).dim)', 'has(x.m).open)', 'the wider list is not asked whom it leaves out'), red = by(cases[at][1], cases[at][2], world(), RS); ok(same(red, [A]), 'RED (nobody asks whom the wider list leaves out): the person left that one out of the account, and another member lets it into a chat of it', red); }
  // what the lists say of one and the same in both is what the nearer says
  const reach = (to, resource) => row(to, [], 'channel-reach', resource), chat = 'conversation:lark-1/c1', acct = 'account:lark-1', may = (r, wider, held = H) => { const v = GM.admits(held.heldRows(r, world(), { wider: [wider] }), world().ask(A)); return v.ok ? v.hits.map((h) => h.entry.authority || null) : v.code; };
  const send = { level: 'visible', authority: 'send' }, draft = { level: 'visible', authority: 'draft' }, here = reach([conv(L, draft), share(A, L, send)], chat), there = reach([conv(L, send)], acct);
  ok(same(may(here, there), ['draft']) && same(may(reach([share(A, L, send)], chat), there), ['send']), 'the giver may answer every chat of the account by itself and this one only draft: the share of this one says «draft»; where nothing is said of this one, as the account has it', [may(here, there), may(reach([share(A, L, send)], chat), there)]);
  const R2 = without('return hits.filter((h) => at(h) === best.get(GM.principalKey(h.entry)));', 'return hits;', 'every list counts'); ok(may(here, there, R2).includes('send'), 'RED (the wider one counts beside it): the member may send where its giver may not', may(here, there, R2));
}

console.log('②d a share of the wider thing, asked about a part of it');
{
  const SEEN = { level: 'visible', authority: 'draft' }, reach = (to, except, resource) => row(to.map((e) => ({ ...e, ...SEEN })), except, 'channel-reach', resource), chat = 'conversation:lark-1/c1', acct = 'account:lark-1', ACCT = [conv(L), share(A, L), share(B, A)];
  const by = (nearer, w = world(), held = H, to = ACCT) => { const rows = held.heldRows(reach(to, [], acct), w, { nearer: nearer.map((r) => ({ ...r })) }); return ALL.map((k) => { const v = GM.admits(rows, w.ask(k)); return v.ok ? k : v.code === 'groups_unreadable' ? `${k}?` : ''; }).filter(Boolean); }, out = (...who) => [reach([], who, chat)], LATER = { ...reach([], [], chat), to: 'in the words of a later release' }; if (GM.normRow(LATER).ok) throw new Error('NOT FORMED: a row that this release cannot read');
  const cases = [
    ['nobody is left out of the chat', by([reach([], [], chat)]), [L, A, B]],
    ['the member is: the account reaches it there by no share, nor whoever has it from that one', by(out(conv(A))), [L]],
    ['the next one is', by(out(conv(B))), [L, A]],
    ['by a Task Group that it is of', by(out(group('G')), world({ of: { [A]: ['G'] } })), [L]],
    ['a rule that the chat falls under leaves it out', by([reach([], [], chat), reach([group('G')], [conv(A)], 'rule:r1')]), [L]],
    ['the lead is, who has the account by the person\'s word: each list speaks for itself, as ever', by(out(conv(L))), [L, A, B]],
    ['the lead\'s place in the account is the person\'s word too', by(out(conv(L)), world(), H, [post(), share(A, L)]), [L, A]],
    ['the member has the account by the person\'s word as well', by(out(conv(A)), world(), H, [conv(L), conv(A), share(A, L), share(B, A)]), [L, A, B]],
    ['that list cannot be read', by([{ door: 'channel-reach', resource: chat, to: null, unreadable: true }]), [L]],
    ['a later release wrote that list in another shape, and it says that it leaves out nobody', by([LATER]), [L]],
    ['while its groups are read, a list that leaves a group out: not known now, for the next one either', by(out(group('G')), world({ dark: [A] })), [L, `${A}?`, `${B}?`]],
    ['…one that leaves out somebody else by name', by(out(conv(C)), world({ dark: [A] })), [L, A, B]],
  ];
  for (const [what, got, want] of cases) ok(same(got, want), what, got);
  // …and a share of one chat, while nobody can tell whether the account leaves its member out
  const near = reach([share(A, L)], [], chat), wide = (except) => [reach([conv(L)], except, acct)], dark = world({ dark: [A] }), code = (except, held = H) => GM.admits(held.heldRows(near, dark, { wider: wide(except) }), { ...dark.ask(A) }).code || 'in';
  ok(code([group('G')]) === 'groups_unreadable' && code([conv(C)]) === 'in', 'one chat is shared with a member whose groups are being read, and the account leaves a group out: not known now; where it leaves out somebody else by name, that one is in', [code([group('G')]), code([conv(C)])]);
  const RN = without('...codes([...within, ', '...codes([', 'the-nearer-lists-unasked'), RD = without(" && !has(x.m).shut && !has(x.m).dim)", ' && !has(x.m).shut)', 'unknown-is-let-in'); ok(same(by(out(conv(A)), world(), RN), [L, A, B]) && code([group('G')], RD) === 'in', 'RED (the nearer lists are not asked): the member reads the very chat that the person closed to it; RED (what is not known is let in): it reads there until its groups are known', [by(out(conv(A)), world(), RN), code([group('G')], RD)]);
}

console.log('②c an automation key is passed on by whoever leads');
{
  const key = (to) => row(to, [], 'automation-key-use', 'gr-1'), cases = [
    ['the lead has it by its place, and shares it', key([post(), share(A, L)]), world(), [L, A]],
    ['the lead has it by its name, and shares it', key([conv(L), share(A, L)]), world(), [L, A]],
    ['a member that the person named has it, and passes it on to nobody', key([conv(C), share(A, C)]), world(), [C]],
    ['nor does one that has it from the lead', key([post(), share(A, L), share(B, A)]), world(), [L, A]],
    ['another leads: what the one before passed on is over, though that one has the key by its name', key([conv(L), share(A, L)]), world({ lead: B }), [L]],
    ['nobody leads', key([conv(L), share(A, L)]), world({ lead: null }), [L]],
  ];
  for (const [what, r, w, want] of cases) ok(same(inn(r, w), want), what, inn(r, w));
  const R = without(' && (!GM.BY_LEAD.includes(head.door) || x.from === lead)', '', 'a key like any other'), red = [2, 3, 4].map((i) => inn(cases[i][1], cases[i][2], R)); ok(same(red, [[A, C], [L, A, B], [L, A]]), 'RED (a key is shared like any other thing): each of the three lets one more in', red);
}

console.log('③ the settings along a share');
{
  const api = (to) => row(to, [], 'channel-api', 'lark-1'), of = (r, key, held = H, w = world()) => { const v = GM.admits(held.heldRows(r, w), w.ask(key)); return v.ok ? v.hits.map(({ entry: e }) => [e.tier, e.perDay || null]) : v.code; };
  const giver = conv(L, { tier: 'write-ask', perDay: 50 });
  ok(same(of(api([giver, share(A, L, { tier: 'read', perDay: 10 })]), A), [['read', 10]]), 'less than the giver has: as the share says');
  ok(same(of(api([giver, share(A, L, { tier: 'write-auto', perDay: 90 })]), A), [['write-ask', 50]]) && same(of(api([giver, share(A, L, { tier: 'write-auto' })]), A), [['write-ask', 50]]), 'more than the giver has, or not a word of how much: as the giver has it', of(api([giver, share(A, L, { tier: 'write-auto', perDay: 90 })]), A));
  ok(same(of(api([conv(L, { tier: 'write-ask', perDay: 50 }), share(A, L, { tier: 'write-ask', perDay: 20 }), share(B, A, { tier: 'write-auto', perDay: 40 })]), B), [['write-ask', 20]]), 'along two shares: the narrowest of it all');
  const two = api([giver, conv(C, { tier: 'read', perDay: 900 }), share(A, L, { tier: 'write-ask', perDay: 5 }), share(A, C, { tier: 'read', perDay: 900 })]);
  ok(same(of(two, A).map(J).sort(), [['read', 900], ['write-ask', 5]].map(J).sort()) && H.heldRows(two, world()).length === 2, 'two roads to one member: both hold, each as it is, in two rows', of(two, A));
  ok(of(api([giver, share(A, L)]), A) === 'not_granted', 'a share that says nothing of it where the door has to be told gives nothing');
  const R = without('x = meet(head.door, as(s, m, { team: id, from: from.key }), e)', 'x = as(s, m, { team: id, from: from.key })', 'as the share says');
  ok(['channel-api', 'channel-reach', 'connection'].every((d) => GM.normEntry(share(A, L, d === 'channel-api' ? { tier: 'write-auto' } : {}), d)) && [post({ tier: 'write-all' }), share(A, L, { tier: 'write-all' }), post({ tier: 'read', windows: [{ cls: 'send', until: 9e15 }] })].every((e) => GM.normEntry(e, 'channel-api') === null), '«Full trust», and an hour\'s leave, are given to one by its name: no place in a team carries either');
  ok(same(of(api([giver, share(A, L, { tier: 'write-auto', perDay: 90 })]), A, R), [['write-auto', 90]]), 'RED (a share gives what it says): more than its giver ever had', of(api([giver, share(A, L, { tier: 'write-auto', perDay: 90 })]), A, R));
}

console.log('④ what is not passed on');
{
  const G = { of: { [C]: ['G'], [OUT]: ['G'] } }, cases = [
    ['the person named one, and only that one', row([conv(C, { keeps: true }), share(A, C)]), world(), [C]],
    ['whoever leads, and only the lead', row([post({ keeps: true }), share(A, L)]), world(), [L]],
    ['…another leads: that one, and still nobody beside it', row([post({ keeps: true }), share(A, B)]), world({ lead: B }), [B]],
    ['a Task Group\'s own members and nobody else', row([group('G', { only: true }), share(A, C)]), world(G), [C, OUT]],
    ['the giver is left out', row([post(), share(A, L)], [conv(L)]), world(), []],
    ['…through a Task Group it is in', row([conv(C), share(A, C)], [group('G')]), world(G), []],
    ['the one it is for is left out', row([conv(C), share(A, C), share(B, A)], [conv(A)]), world(), [C]],
    ['a terminal that is nobody now passes on nothing', row([conv(C), share(A, C)]), (() => { const w = world(); return { ...w, facts: (id, m) => ({ ...w.facts(id, m), ...(m.key === C ? { nobody: true } : {}) }) }; })(), [C]],
  ];
  for (const [what, r, w, want] of cases) ok(same(inn(r, w).sort(), [...want].sort()), what, inn(r, w));
  // …nor what it has by its place in another team. The store has no such state (⑦ says why); of a list and teams that say otherwise nothing travels
  const inner = { ...world(), of: (id) => (id === 'IN' ? { lead: A, members: [A, B].map((key) => ({ key, keys: [key] })) } : world({ here: [L, A] }).of(id)) }, two = row([post(), share(A, L), { kind: 'member', team: 'IN', key: B, from: A }]), ANY = without(' && e.worked.team !== team', ' && false', 'any-team-is-this-one');
  const wide = (Mod) => { const rows = Mod.heldRows(row([{ kind: 'member', team: 'IN', key: B, from: A }]), inner, { wider: () => Mod.heldRows(row([post(), share(A, L)], [], 'connection', 'cn-000000000002'), inner) }); return [A, B].filter((k) => GM.admits(rows, inner.ask(k)).ok); }; ok(same(inn(two, inner), [L, A]) && same(wide(H), []), 'what one has by its place in one team goes no further in another one: neither in the same list nor from the list of a wider thing', [inn(two, inner), wide(H)]); ok(same(wide(ANY), [B]), 'RED (it is not asked which team it is): it does', wide(ANY));
  const R = without('!e.keeps && ', '', 'only-this-one-is-a-word');
  ok(same(inn(cases[0][1], world(), R), [A, C]), 'RED (the word is not read): what the person gave to one goes on to others', inn(cases[0][1], world(), R));
}

console.log('⑤ the row as stored, and nothing else, is written');
{
  const made = (Store = GS) => { const st = Store.create({ memory: true }), w = world(); st.setTeams(() => w); const r = st.set('connection', RES, { to: [conv(L), share(A, L)], except: [conv(B)] }, 'user'); if (!r.ok) throw new Error(`the row is refused: ${r.code} ${r.error}`); return { st, w }; };
  const { st, w } = made(), asks = (s, key) => GM.admits(s.heldRows('connection', RES), w.ask(key)).ok, [held] = st.heldRows('connection', RES);
  ok(asks(st, A) && asks(st, L) && !asks(st, B) && [...held.to, ...held.except].every((e) => e.worked) && held.worked === true, 'the reading for the judges names who it is today, and every entry of it says that it was worked out', held);
  const back = st.set('connection', RES, { to: held.to, except: held.except }, 'user'), some = st.set('connection', RES, { to: [conv(L), held.to.find((e) => e.key === A)], except: [conv(B)] }, 'user'), out = st.set('connection', RES, { to: [], except: held.except }, 'user');
  ok(same([back.code, some.code, out.code], ['worked_out', 'worked_out', 'worked_out']) && st.rowsFor('connection', RES)[0].to[1].kind === 'member', 'written back whole, or one entry of it, or its exceptions alone: refused by that word, and the row stands', [back.code, some.code, out.code]);
  ok(GM.publicRow(held).unknown === true && st.whoMayUse('connection', RES).to[1].kind === 'member' && !J(st.whoMayUse('connection', RES)).includes('worked'), 'no page is shown one to be saved again: what a page reads is the row as stored, the share in it', st.whoMayUse('connection', RES));
  st.set('connection', RES, { to: [share(A, L)], except: [conv(B)] }, 'user'); ok(!asks(st, A) && !asks(st, L), 'the person takes it from the giver: it is gone for both');
  const takes = MK.write(MF, anchored(text(MF), "  if ([...to, ...except].some((e) => e && e.worked)) return no('worked_out', WORKED_WORDS);\n", '', 'any row is written'), 'takes'), R = MK.load(SF, anchored(text(SF), "require('../grant-model.js')", `require(${J(takes)})`, 'its model'), 'store-takes');
  const red = made(R).st, [h] = red.heldRows('connection', RES); red.set('connection', RES, { to: h.to, except: h.except }, 'user'); red.set('connection', RES, { to: red.rowsFor('connection', RES)[0].to.filter((e) => e.key !== L), except: [conv(B)] }, 'user');
  ok(asks(red, A) && !asks(red, L), 'RED (a writer handed the wrong reading): the share became a grant of the person\'s own, and stays when the giver has lost the thing');
}

console.log('⑥ not known now');
{
  const w = world({ here: [L, A, B, C], dark: [C] }), r = row([group('G'), share(A, C), share(B, A)]), codes = (held = H) => { const v = verdicts(r, w, held); return [L, A, B, C].map((k) => (v[k].ok ? 'in' : v[k].code)); };
  ok(same(codes(), ['not_granted', 'groups_unreadable', 'groups_unreadable', 'groups_unreadable']), 'the giver\'s Task Groups cannot be read: whoever has it from that one, and from the next, is told «not known», and the rest «no»', codes());
  const R = without("    for (const x of all) if (dark.has(x.from)) got.push({ ...x.s, key: x.m.key });\n", '', 'what-is-not-read-is-a-no'); ok(same(codes(R).slice(1, 3), ['not_granted', 'not_granted']), 'RED (it is left away): «no», and whoever holds the thing lets it go for a reading that comes a moment later', codes(R));
  const by = row([conv(C), share(A, C)]); ok(verdicts(by, w)[A].ok, 'what the person gave the giver by name does not hang on any group');
  // …and where the list leaves a group out, whether it leaves the giver out hangs on them: nothing goes on for sure, from the lead's place neither
  const out = (to, dark, held = H) => { const u = world({ dark }), v = verdicts(row(to, [group('G')]), u, held); return [L, A, B].map((k) => (v[k].ok ? 'in' : v[k].code)); }, CHAIN = [conv(L), share(A, L), share(B, A)], NK = 'groups_unreadable', RO = without('here = leaves([n.row]);', 'here = [];', 'the-own-list-unasked');
  ok(same([out(CHAIN, [A]), out(CHAIN, [L]), out([post(), share(A, L)], [L]), out(CHAIN, [])], [['in', NK, NK], [NK, NK, NK], [NK, NK, 'not_granted'], ['in', 'in', 'in']]), '…nor what one has, where the list leaves a group out that it may be of: «not known» for it and for whoever has it from that one, the lead\'s place too', [out(CHAIN, [A]), out(CHAIN, [L]), out([post(), share(A, L)], [L])]);
  ok(out(CHAIN, [A], RO)[2] === 'in' && out([post(), share(A, L)], [L], RO)[1] === 'in', 'RED (it is not asked of the giver): the next one is let in by somebody who may be left out', [out(CHAIN, [A], RO), out([post(), share(A, L)], [L], RO)]);
  // …and where some Task Group has it besides, and those of the one it is for, or of whoever leads, are being read: what the lead keeps from it stands in them, so it waits, and the row says who for
  const waitsFor = (to, except, dark, Mod = H) => Mod.heldRows(row(to, except), world({ dark })).flatMap((r) => r.to).filter(GM.ofTeam).map((e) => `${e.kind} ${e.key}`).sort(), BESIDE = [conv(L), group('G'), share(A, L)], BY_LEAD = [post(), share(A, L)];
  ok(same([waitsFor(BESIDE, [], [A]), waitsFor(BY_LEAD, [group('G')], [L]), waitsFor(BESIDE, [], [])], [[`member ${A}`], [`member ${A}`, `post ${L}`], []]), 'a share for a member whose Task Groups are being read, where a group has the thing too, is undecided and not gone; the lead\'s place, undecided, says whose it is', [waitsFor(BESIDE, [], [A]), waitsFor(BY_LEAD, [group('G')], [L])]);
  const GONE = without("(!!outs.length || v.code === 'groups_unreadable'), unread:", '!!outs.length, unread:', 'a-group-has-it-too'), NOBODYS = without('got.push({ ...p, key: lead.key }); continue;', 'got.push(p); continue;', 'whose-place'); ok(same([waitsFor(BESIDE, [], [A], GONE), waitsFor(BY_LEAD, [group('G')], [L], NOBODYS)], [[], [`member ${A}`, 'post undefined']]), 'RED (only a list that leaves somebody out is waited for; the place names nobody): the share is gone from the reading, and nobody is written down as waiting', [waitsFor(BESIDE, [], [A], GONE), waitsFor(BY_LEAD, [group('G')], [L], NOBODYS)]);
  const st = GS.create({ memory: true }); st.set('connection', RES, { to: [post(), share(A, L)], except: [] }, 'user'); st.setTeams(() => { throw new Error('not read'); });
  const v = (f) => GM.admits(st.heldRows('connection', RES), f).code; ok(v({ conversationKeys: [A], groupsUnreadable: true }) === 'groups_unreadable' && v({ conversationKeys: [L], groupsUnreadable: true }) === 'groups_unreadable' && v({ conversationKeys: [OUT], groupIds: [] }) === 'not_granted', 'while no team can be read: «not known» for the lead and for the member, «no» for who is of none');
}

console.log('⑦ the store of the groups, the live conversations, a door');
{
  const { TaskGroupManager } = require('../src/task-groups.js'), CD = require('../src/server/connection-door.js'), dir = scratchDir('gheld'), key = (c) => `claude:${c}`, uuid = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, [LE, ONE, TWO, ELSE] = [1, 2, 3, 4].map(uuid);
  const tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), T = tg.createTeam({ title: 'Harbour works' }).id; for (const c of [LE, ONE, TWO]) tg.bind(T, key(c)); tg.setTeamLead(T, key(LE));
  const live = new Map([LE, ONE, TWO, ELSE].map((c, i) => [`w-${i}`, { backend: 'claude', claudeSessionId: c, cwd: '/w', mode: 'chat' }])), statusKey = (s, id) => (s.claudeSessionId ? key(s.claudeSessionId) : `webui:${id}`); let unread = false;
  const store = new Proxy(tg, { get: (o, k) => (k === 'isHeldUnread' ? () => unread : k === 'unreadRefusal' ? () => 'not read' : k === 'groupIdsForGrant' ? (...a) => { if (unread) throw new Error('not read'); return o.groupIdsForGrant(...a); } : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
  const ended = (tk, cid) => ({ groups: tk.memberIds({ sessionKey: key(cid) }), inherited: [] }), st = GS.create({ memory: true }); st.setTeams(TF.placesOver({ tasks: () => store, sessions: () => live, statusKey, ended }));
  const door = CD.create({ activeSessions: live, getStore: () => ({ get: (id) => ({ id }) }), getGrants: () => st, serverSetting: () => true, groupsOf: (s, id) => store.groupIdsForGrant({ sessionKey: statusKey(s, id), cwd: s.cwd }), lineageOf: (ids) => store.grantGroupsOf(ids).inherited });
  const asks = (c) => { const [id, s] = [...live].find(([, x]) => x.claudeSessionId === c); const v = door.judge(RES, { s, id }); return v.ok ? 'in' : v.code; }, all = () => [LE, ONE, TWO, ELSE].map(asks).join(' '), NO = 'not_granted';
  const set = (to) => { const r = st.set('connection', RES, { to, except: [] }, 'user'); if (!r.ok) throw new Error(r.code); }, place = { kind: 'post', team: T }, given = { kind: 'member', team: T, key: ONE, from: LE };
  set([place, given]); ok(all() === `in in ${NO} ${NO}`, 'the lead and the one it shares with, and nobody else', all());
  const was = live.get('w-0'); live.delete('w-0'); ok(asks(ONE) === 'in', 'the lead is stopped: the member goes on with it'); live.set('w-0', was);
  tg.setTeamLead(T, key(TWO)); ok(all() === `${NO} ${NO} in ${NO}`, 'another leads, by the person\'s press and with no write of the row: that one may use it, and the one before shares nothing any more', all());
  tg.setTeamLead(T, key(LE)); tg.unbind(T, key(ONE), { by: 'person' }); ok(all() === `in ${NO} ${NO} ${NO}`, 'the member is out of the team, and out of this with it', all()); tg.bind(T, key(ONE), { by: 'person' });
  // WHAT THE LEAD KEEPS FROM A MEMBER STANDS IN THE TEAM'S OWN RECORD, so it counts also while nothing else can be said of that member's groups: a start of the hub has not brought it back, or its machine does not answer
  { const TR = require('../src/team-record.js'), dim = (tk, cid) => (cid === ONE ? { groups: [], inherited: null, groupsUnreadable: true, folderUnknown: 'running' } : ended(tk, cid)), gone = live.get('w-1'), chain = [place, given, { kind: 'member', team: T, key: TWO, from: ONE }], teamsBy = (Mod) => Mod.placesOver({ tasks: () => store, sessions: () => live, statusKey, ended: dim }), next = (Mod) => { st.setTeams(teamsBy(Mod)); return [asks(TWO), st.heldRows('connection', RES).flatMap((r) => r.to).some((e) => e.kind === 'conversation' && e.key === ONE)]; };
    set(chain); live.delete('w-1'); const free = next(TF); tg.writeLed(T, 'a trial', (l) => TR.withNot(l, key(ONE), { door: 'connection', resource: RES })); const kept = next(TF), OLD = MK.load(FF, anchored(text(FF), 'its = tk.grantGroupsOf([team, ...g.groups], key);', 'its = { ids: g.groups, inherited: g.inherited || [] };', 'what its team keeps from it'), 'by-its-groups-alone'), red = next(OLD);
    ok(same(free, ['in', true]) && same(kept, [NO, false]), 'a member that this start has not brought back: what it was given it has, and the next one by it; what the lead keeps from it neither of them has', { free, kept }); ok(same(red, ['in', true]), 'RED (its own Task Groups alone are asked, and nobody can tell them now): the word of the lead is not seen, and both have it', red);
    // …and of a group above, that it reaches by the team alone; one that it is in by itself gives what it gives
    const UP = tg.create({ title: 'Harbour' }).id; tg.update(T, { parents: [UP] }); const at = teamsBy(TF)(), f = at.facts(T, { key: ONE, keys: [ONE], on: null }); ok(f.groupIds.includes(T) && f.groupIds.includes(GM.markNot(T, { door: 'connection', resource: RES })) && f.inheritedGroupIds.includes(UP) && f.inheritedGroupIds.includes(GM.markNot(UP, { door: 'connection', resource: RES })) && f.groupsUnreadable === true, 'its facts say the team and the group above it, what is kept from it by both, and that the rest is not known', f);
    const refused = (fn) => { try { fn(); return 'done'; } catch (e) { return e.code; } }, T9 = tg.createTeam({ title: 'Inner quay' }).id; ok(same([refused(() => tg.update(T9, { parents: [T] })), refused(() => tg.bind(T9, key(ONE)))], ['team_no_parent', 'in_other_team']), 'no team lies under another one, and nobody is of two: so nobody has a place in a team above its own, and the judge has no road for it'); tg.remove(T9, { answer: () => { } });
    tg.update(T, { parents: [] }); tg.writeLed(T, 'a trial', (l) => TR.withoutNot(l, key(ONE), { door: 'connection', resource: RES })); live.set('w-1', gone); st.setTeams(TF.placesOver({ tasks: () => store, sessions: () => live, statusKey, ended })); set([place, given]); }
  unread = true; const dark = door.judge(RES, { s: live.get('w-1'), id: 'w-1' }); ok(dark.code === NO && /cannot be read right now/.test(dark.error), 'while the Task Groups are not read the door says so, and not that it was never given', dark); unread = false;
  tg.update(T, { archived: true }); ok(all() === `${NO} ${NO} ${NO} ${NO}`, 'a team that is put away holds nobody\'s right', all()); tg.update(T, { archived: false });
  // …one with no id of its own yet, by its window's name
  live.set('w-9', { backend: 'claude', cwd: '/w', mode: 'chat' }); tg.bind(T, 'webui:w-9', { by: 'person' }); set([place, { ...given, key: 'webui:w-9' }]); const early = door.judge(RES, { s: live.get('w-9'), id: 'w-9' }).ok; live.get('w-9').claudeSessionId = uuid(9);
  ok(early && door.judge(RES, { s: live.get('w-9'), id: 'w-9' }).ok, 'a window that has no conversation yet has it by its window\'s name, and still while the lists wait for the new one (that they follow it: ⑧)', early);
  ok(st.rowsForPrincipal({ conversationKeys: [LE], groupIds: [T] }).some((r) => r.ok && r.resource === RES), 'what one conversation may use is told by the same reading');
}

console.log('⑧ what happens to the row');
{
  const r = row([post(), conv(A, { keeps: true }), share(A, L, { name: 'Tests' }), share(B, A)]), moved = GM.moveConversationKey(r, A, 'a-new');
  ok(moved.moved === 3 && same(moved.row.to, [post(), conv('a-new', { keeps: true }), share('a-new', L, { name: 'Tests' }), share(B, 'a-new')]), 'an id that changes: the entry, the share with that one and the one from it go by the new name', moved);
  const twice = GM.moveConversationKey(row([share('webui:w', L), share(A, L), share(A, 'webui:w')]), 'webui:w', A); ok(same(twice.row.to, [share(A, L)]), '…and where it would stand there twice, or share with itself, it goes', twice);
  const gone = GM.withoutGroup(row([post(), share(A, L), conv(C), { kind: 'post', team: 'T-2' }]), 'T', 'to'); ok(same(gone.row.to, [conv(C), { kind: 'post', team: 'T-2' }]) && gone.gone === 2 && GM.withoutGroup(row([post()]), 'T', 'to').row === null, 'a team that is deleted takes its places along', gone);
  const st = GS.create({ memory: true }), to = () => st.rowsFor('connection', RES)[0].to[0]; st.set('connection', RES, { to: [conv(C, { keeps: true })], except: [] }); st.set('connection', RES, { to: [conv(C), conv(A)], except: [] }); const kept = to().keeps; st.set('connection', RES, { to: [conv(C, { keeps: false }), conv(A)], except: [] });
  ok(kept === true && to().keeps === undefined, '«only this one» stays where a Save does not say it, and goes where it says so');
  const v = (door, e, except = []) => GM.validateWrite(door, door === 'connection' ? RES : 'x', { to: [e], except }); ok(['channel-watch', 'automation-key-reach', 'group-visibility'].every((d) => v(d, post()).code === 'bad_principal' && v(d, conv(A, { keeps: true })).code === 'bad_principal') && v('connection', group('T', { keeps: true })).code === 'bad_principal' && v('connection', share(A, A)).code === 'bad_principal' && v('connection', conv(C), [post()]).code === 'bad_except', 'refused by name: on a door whose judge does not ask this reading, of a whole group, a share with oneself, a place that is left out');
  const seen = GM.namesNow([post(), share(A, L)], { sessions: [{ id: 'w', name: 'One', claudeSessionId: A }, { id: 'v', name: 'First', claudeSessionId: L }], groups: [{ id: 'T', title: 'Harbour works' }] }); ok(seen[0].name === 'Harbour works' && seen[1].name === 'One' && seen[1].fromName === 'First' && !seen.some((p) => p.absent), 'for a page: the team by its name, the member and the one who shares it by theirs', seen);
  const before = path.join(REPO, 'scripts/fixtures/grain-act-durable/release-a3f329c05/src/grant-model.js.frozen'), OLD = MK.load(MF, fs.readFileSync(before, 'utf8'), 'a-release-before'), old = OLD.normRow(row([post(), share(A, L), conv(C, { keeps: true })], [], 'exit', 'h:use'));
  ok(old.ok && same(old.row.to, [conv(C)]), 'a release before this one reads neither place, so it lets in less, never more', old);
}

console.log('⑨ who asks this reading');
{
  // file → how often it asks. A file on this list judges with what it is handed; one that also writes rows (`set(`, `setMany(` of the grants store) has its reason here
  const ASKS = { 'src/exit-proxy.js': 2, 'src/server/automation-engine.js': 1, 'src/server/browser-keeper.js': 1, 'src/server/browser-logins.js': 1, 'src/server/channels-grants.js': 1, 'src/server/connection-door.js': 1, 'src/server/team-gives.js': 4 /* the verbs of a share: what its giver has today, and the row as it would be, held before the one judge before it is written */, 'src/server/vault-use-grants.js': 1, 'src/server/window-targets-engine.js': 1 }, HOME = SF, files = trackedFiles(REPO, 'src', 'server.js').filter((f) => f.endsWith('.js') && f !== HOME);
  const seen = (textOf = text) => Object.fromEntries(files.map((f) => [f, (textOf(f).match(/\.(?:heldRows|heldFrom)\(/g) || []).length]).filter(([f, n]) => n && f !== HF));
  ok(same(seen(), ASKS), 'the doors that judge, each counted, and nobody else', seen());
  const plus = seen((f) => (f === 'src/routes/connections.js' ? `${text(f)}\nconst [now] = grants.heldRows('connection', id);\n` : text(f))); ok(!same(plus, ASKS) && plus['src/routes/connections.js'] === 1, 'RED (the page that saves the list asks it): it stands here by name', plus);
  ok(same([...GM.TEAM_DOORS], ['connection', 'exit', 'window', 'browser-profile', 'browser-login', 'channel-reach', 'channel-api', 'automation-key-use', 'vault-use']), 'a door is on the list of those that may name a place only when its judge asks this reading: nine so far (each asked by its own verdict: test-team-rights-doors)');
  // WHO WRITES INTO THE LIST OF AN AUTOMATION KEY (主开发 r16972, r18473): no word of an agent did, before a team's lead could pass one on. Every file of the hub that names that list stands here with what it does with it; the store itself is HOME
  const LISTS = { 'src/server/automation-engine.js': 'writes: what the person gives and takes on its pages and by its answers', 'src/server/grants-migration.js': 'writes: once, out of the file of an older release', 'src/server/may-use.js': 'reads', 'src/server/start-ticks.js': 'hears that it changed', 'src/server/task-groups-wiring.js': 'says which page hears of a deleted group', 'src/server/team-gives.js': 'writes by an agent\'s word, the only one: a share of whoever leads, and that share taken back', 'src/server/why.js': 'reads: an entry of such a list is not said to be of a part of the key' };
  const hubs = files.filter((f) => f === 'server.js' || /^src\/(?:server|routes)\//.test(f)), names = (textOf = text) => hubs.filter((f) => textOf(f).includes("'automation-key-use'")).sort(), one = names((f) => (f === 'src/routes/connections.js' ? `${text(f)}\ngrants.set('automation-key-use', id, b);\n` : text(f)));
  ok(same(names(), Object.keys(LISTS).sort()), 'the files of the hub that name the list of a key, each with what it does there', names()); ok(!same(one, Object.keys(LISTS).sort()) && one.includes('src/routes/connections.js'), 'RED (another file writes there): it stands here by name', one);
}

console.log('⑩ a place leaves a row by its name only');
{
  const RS = require('../src/grant-save.js'), PO = GM.principalKey(post()), SH = GM.principalKey(share(A, L)), KC = GM.principalKey(conv(C)), KO = GM.principalKey(conv(OUT));
  /** one row with both places in it, saved over by the writes of `list` in turn → the names in it after each */
  const after = (Store, list) => { const st = Store.create({ memory: true }), put = (w) => { const r = st.set('connection', RES, { except: [], ...w }, 'user'); if (!r.ok) throw new Error(`refused: ${r.code} ${r.error}`); return st.rowsFor('connection', RES).flatMap((r2) => r2.to).map(GM.principalKey); }; put({ to: [post(), conv(C), share(A, L)] }); return list.map(put); };
  const silent = [{ to: [conv(C), conv(OUT)] }, { to: [conv(OUT)], removePlaces: [SH] }, { to: [conv(OUT), share(A, L)] }, { to: [conv(C)], removePlaces: [PO, SH] }], want = [[KC, KO, PO, SH], [KO, PO], [KO, SH, PO], [KC]];
  ok(same(after(GS, silent), want), 'a Save that says nothing of the team keeps both; one goes by its name, one that is written again stands there once, and both named leave none', after(GS, silent));
  const empties = (Store) => after(Store, [{ to: [] }, { to: [], removePlaces: [PO, SH] }]); ok(same(empties(GS), [[PO, SH], []]), 'a list that is saved with nobody on it keeps both, too, and is empty when both are named', empties(GS));
  const drops = MK.write(MF, anchored(text(MF), 'kept.length ? [...to, ...kept] : to;', 'to;', 'a silent Save'), 'drops'), RD = MK.load(SF, anchored(text(SF), "require('../grant-model.js')", `require(${J(drops)})`, 'its model'), 'store-drops');
  const whole = MK.write(MF, anchored(text(MF), 'Array.isArray(was.to) && Array.isArray(to) ? was.to.filter(ofTeam)', 'Array.isArray(was.to) && Array.isArray(to) && to.length ? was.to.filter(ofTeam)', 'an emptied list'), 'emptied'), RW = MK.load(SF, anchored(text(SF), "require('../grant-model.js')", `require(${J(whole)})`, 'its model'), 'store-emptied');
  ok(same(empties(RW), [[], []]), 'RED (an emptied list is emptied whole): the person takes the last name off, and whoever leads a team loses it without a word', empties(RW));
  ok(same(after(RD, silent.slice(0, 1)), [[KC, KO]]), 'RED (what a Save is silent on goes): a page that never drew the team takes it out of the row', after(RD, silent.slice(0, 1)));
  // THE THING ITSELF IS GONE: its row goes with everybody in it, by whichever road; a row that goes on under another name leaves none behind it
  const RES2 = `${RES.slice(0, -1)}${RES.endsWith('1') ? '2' : '1'}`, gone = (Store, by) => { const st = Store.create({ memory: true }), at = (r) => st.rowsFor('connection', r).flatMap((x) => x.to).map(GM.principalKey); st.set('connection', RES, { to: [post(), conv(C), share(A, L)], except: [] }, 'user'); by(st); return [at(RES), at(RES2)]; };
  const ROADS = [(st) => st.remove('connection', RES), (st) => st.setMany([{ door: 'connection', resource: RES, to: [], except: [], removePlaces: true }]), (st) => st.goesOn('connection', RES, RES2)], left = ROADS.map((by) => gone(GS, by)), old = text(SF).split('to: [], except: [], removePlaces: true').join('to: [], except: []'), RG = MK.load(SF, old, 'a-row-stays');
  ok(same(left, [[[], []], [[], []], [[], [PO, KC, SH]]]), 'what is gone takes its row with it, whoever has it through a team too: its removal, a door\'s own, and the name that a thing had before', left);
  { const red = [ROADS[0], ROADS[2]].map((by) => gone(RG, by)[0]); ok(same(red, [[PO, SH], [PO, SH]]), 'RED (a removal says nothing of the team): whoever leads it has what comes under that name next', red); }
  // …and every file of the hub that empties a row because the thing is gone says so
  const files = trackedFiles(REPO).filter((f) => /^src\/(?!lib\/).*\.js$/.test(f)), SAYS = 'to: [], except: [], removePlaces: true', mute = (textOf = text) => files.flatMap((f) => (textOf(f).includes('to: [], except: [], removeExcept') ? [f] : [])), says = files.filter((f) => text(f).includes(SAYS)).sort();
  ok(same(mute(), []) && same(says, ['src/exit-proxy.js', 'src/server/automation-engine.js', 'src/server/channels-grants.js', 'src/server/grants-store.js']), 'each writer that takes a whole row away names the team with it', { mute: mute(), says });
  { const red = mute((f) => (f === 'src/server/channels-grants.js' ? text(f).split(SAYS).join('to: [], except: []') : text(f))); ok(same(red, ['src/server/channels-grants.js']), 'RED (one of them says it no more): it stands here by name', red); }
  // a key's row is its receiver's: the place of whoever leads goes, or the name of whoever had it, and what hung on it goes in the same write
  const AG = 'ag-0123456789ab', key1 = (Store, to, w) => { const st = Store.create({ memory: true }); st.set('automation-key-use', AG, { to, except: [] }, 'user'); st.set('automation-key-use', AG, { except: [], ...w }, 'user'); return st.rowsFor('automation-key-use', AG).flatMap((x) => x.to).map(GM.principalKey); };
  const keyed = (Store) => [key1(Store, [post(), share(A, L)], { to: [share(A, L)], removePlaces: [PO] }), key1(Store, [conv(L), share(A, L)], { to: [] }), key1(Store, [post(), share(A, L)], { to: [post()], removePlaces: [SH] })], alone = MK.write(MF, anchored(text(MF), "door === 'automation-key-use' && all.length", "false && all.length", 'a share by itself'), 'alone'), RK = MK.load(SF, anchored(text(SF), "require('../grant-model.js')", `require(${J(alone)})`, 'its model'), 'store-alone');
  ok(same(keyed(GS), [[], [], [PO]]), 'a key is taken from whoever leads, or from whom the person gave it to by name: what that one had passed on goes with it, and a share alone goes alone', keyed(GS)); ok(same(keyed(RK).slice(0, 2), [[SH], [SH]]), 'RED (a share stands by itself in it): it lies in the list of a key that nobody has, where no page shows it', keyed(RK));
  const page = row([conv(C)]), now = row([conv(C), post(), share(A, L)]), one = row([conv(C), conv(OUT)]), RR = MK.load('src/grant-save.js', anchored(text('src/grant-save.js'), ' && !GM.ofTeam(e)', '', 'every line is stamped'), 'stamps');
  ok(RS.rowStamp(page) === RS.rowStamp(now) && RS.rowStamp(page) !== RS.rowStamp(one), 'a page that read the list before a member was let in may save it: what comes and goes in the team is under nobody\'s form; another person in it is');
  ok(RR.rowStamp(page) !== RR.rowStamp(now), 'RED (the places are stamped with the rest): the lead shares a thing, and the person\'s open page is told that somebody changed the list');
}

console.log('⑪ not for this one');
{
  const ME = { door: 'connection', resource: RES }, OTHER = { door: 'connection', resource: 'cn-000000000002' }, keep = (x, more = {}) => world({ not: { [A]: [x] }, ...more }), EVERY = { kind: 'everyone' }, cases = [
    ['the team has it: the member it is kept from does not', row([group('T')]), keep(ME), [L, B, C]],
    ['…nor by the group above, which it reaches by the team', row([group('UP')]), keep(ME), [L, B, C]],
    ['another group of its own has it: so does it', row([group('G')]), keep(ME, { of: { [A]: ['G'] } }), [A]],
    ['another thing is kept from it', row([group('T')]), keep(OTHER), [L, A, B, C]],
    ['everything is', row([group('T')]), keep(null), [L, B, C]],
    ['the person gave it to that one by its name', row([group('T'), conv(A)]), keep(ME), [L, A, B, C]],
    ['everybody has it', row([EVERY]), keep(ME), ALL],
    ['…and the person left the team out', row([EVERY], [group('T')]), keep(ME), [OUT]],
    ['another member shares it with that one', row([group('T'), conv(B), share(A, B)]), keep(ME), [L, B, C]],
    ['…along a chain: nobody has it through that one', row([conv(B), share(A, B), share(C, A)]), keep(ME), [B]],
    ['that one has it by the person\'s word: it may pass it on, and no share comes to it', row([conv(A), share(C, A), share(A, B), conv(B)]), keep(ME), [A, B, C]],
    ['whoever shares nothing passes on nothing, and has what it has', row([conv(A), share(C, A), share(B, C)]), world({ mute: [A] }), [A]],
  ];
  for (const [what, r, w, want] of cases) ok(same(inn(r, w), want), what, inn(r, w));
  const v = verdicts(cases[0][1], cases[0][2])[A], x = verdicts(row([EVERY], [group('T')]), keep(ME))[A]; ok(v.code === 'not_granted' && v.kept && v.kept.id === 'T' && GM.lineageWords(v) === GM.KEPT_WORDS && x.code === 'excepted' && !x.kept, 'the refusal says who keeps it, and it is no word of the owner\'s list; where the owner left it out, that is what is said', { v, x });
  // the thing the question is about, where the row that lets one in is a wider thing's, or has no name in it
  const CHAT = { door: 'channel-reach', resource: 'conversation:lark-1/c1' }, ACCT = { door: 'channel-reach', resource: 'account:lark-1' }, things = (key, adapterId = 'lark-1') => GM.channelThings({ key, adapterId }), SEEN = { level: 'visible', authority: 'draft' }, acct = row([group('T', SEEN)], [], 'channel-reach', 'account:lark-1'), dash = row([group('T', SEEN)], [], 'channel-reach', '-'), has = (r, thing, about) => GM.admits([r], keep(thing).ask(A), about).ok;
  ok(!has(acct, CHAT, things('lark-1/c1')) && has(acct, CHAT, things('lark-1/c2')) && has(acct, CHAT, things('')) && !has(acct, ACCT, things('lark-1/c2')) && !has(dash, ACCT, things('')) && !has(dash, null, things('')), 'one chat is kept from it, and the account lets it into the others; the account is, and so is every chat of it; a row with no name in it is asked by what the question names');
  ok(has(acct, CHAT) && has(dash, ACCT), 'RED (the row is asked for itself alone): the account lets it into the very chat that is kept from it, and a row with no name into everything');
  const wide = [row([conv(L, SEEN)], [], 'channel-reach', 'account:lark-1')], near = row([share(A, L, SEEN)], [], 'channel-reach', 'conversation:lark-1/c1'), by = (thing, H2 = H) => { const w = keep(thing), rows = H2.heldRows(near, w, { wider: wide, parts: wide.map((r) => r.resource) }); return GM.admits(rows, w.ask(A), things('lark-1/c1')).ok; };
  ok(!by(CHAT) && !by(ACCT) && by(OTHER), 'the lead\'s own share of one chat, by the account it has: nothing for the one that this chat, or the account, is kept from');
  ok(same(GM.groupsAt(['T', 'G', GM.markNot('T', CHAT)], things('lark-1/c1')), ['G', GM.markOut('T')]) && same(GM.groupsAt(['T', GM.markNot('T', CHAT)], things('lark-1/c2')), ['T', GM.markNot('T', CHAT)]), 'a list for a judge that cannot be told the thing: that group gives nothing and leaves out all the same; asked about another thing it is the list as it was');
  // A SHARE OF THE WIDER THING, asked about a part of it: the store hands the part to every row of the chain
  { const wideRow = 'account:lark-1', C1 = CHAT.resource, ask = (Store, to, near, who, about, key) => { const st = Store.create({ memory: true }); for (const [res, list] of [[wideRow, to], [C1, near]]) if (list.length) { const r = st.set('channel-reach', res, { to: list, except: [] }, 'user'); if (!r.ok) throw new Error(`the row is refused: ${r.code} ${r.error}`); } const w = keep(CHAT, who); st.setTeams(() => w); const rows = about ? [...st.heldRows('channel-reach', C1, [wideRow]), ...st.heldRows('channel-reach', wideRow, [], things('lark-1/c1'))] : st.heldRows('channel-reach', wideRow, [], things('lark-1/c2')); return GM.admits(rows, w.ask(key), things(about ? 'lark-1/c1' : 'lark-1/c2')).ok; };
    const S = (key, from) => share(key, from, SEEN), three = (Store) => [
      ask(Store, [conv(L, SEEN), S(A, L)], [], A, true, A), ask(Store, [conv(L, SEEN), S(A, L)], [], A, false, A),   // the member it is kept from: this chat, another one
      ask(Store, [conv(L, SEEN), S(A, L), S(B, A)], [], A, true, B), ask(Store, [conv(L, SEEN), S(A, L), S(B, A)], [], A, false, B),   // whoever has the account from that one
      ask(Store, [conv(L, SEEN), S(A, L)], [S(B, A)], A, true, B)];   // and whom that one hands this very chat
    const RC = MK.load(SF, anchored(text(SF), 'undefined, all, () =>', 'undefined, chain.slice(i), () =>', 'a wider row is asked for itself alone'), 'chain-unnamed');
    ok(same(three(GS), [false, true, false, true, false]), 'a share of the account gives no chat that is kept from whom it is for, and none that is kept from its giver; the other chats it gives', three(GS));
    ok(same(three(RC), [true, true, true, true, true]), 'RED (the account\'s row is worked out without the chat that is asked about): each of them is let in', three(RC)); }
  // …red
  const RM = MK.load(MF, anchored(text(MF), "if (nots.some((ids) => ids.has(e.id))) kept = kept || e; else hits.push(e);", 'hits.push(e);', 'the mark is not read'), 'mark-unread'), loose = ALL.filter((k) => RM.admits(cases[0][1], cases[0][2].ask(k)).ok);
  ok(same(loose, [L, A, B, C]), 'RED (the judge does not read the mark): the member has it as the others do', loose);
  const R = without(' || GM.notForThis(facts, things)', '', 'a share comes to whoever it is kept from'), R2 = without(' && x.from.shares !== false', '', 'whoever shares nothing shares');
  ok(same(inn(cases[8][1], cases[8][2], R), [L, A, B, C]) && same(inn(cases[11][1], cases[11][2], R2), [A, B, C]), 'RED (a share is not asked): what the lead keeps from a member another one hands it, and whoever may share nothing does', [inn(cases[8][1], cases[8][2], R), inn(cases[11][1], cases[11][2], R2)]);
}
report();
