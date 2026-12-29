#!/usr/bin/env node
// test-who-lists-save-over — FAST. A «WHO MAY USE IT» LIST IS SAVED OVER THE LIST ITS PAGE READ (row B-708a, lane bl-design): what a person took away on one device does not come back by a Save
// on another that never named it, and a body that does not say what it read may only take away. The one grants store in memory, the real doors over it, the page's own rules for a form that is
// read again. Most laws stand beside a copy without the one line they rest on (RED). The keys' own lists: test-key-save-over; the channels engine's grains: test-channels-engine.
//   ① a row's stamp · ② what a save would give, held against the model's own verdict · ③ the doors whose entries carry a setting that is more or less · ④ the one writer: two devices
//   ⑤ the doors that hand on what a page read · ⑥ the form after a refusal · ⑦ who sends such a list, and who may write one
// Run: node scripts/test-who-lists-save-over.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { trackedFiles } from './tracked-files.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PURE = 'src/grant-save.js', SF = 'src/server/grants-store.js', CGF = 'src/server/channels-grants.js', EXF = 'src/exit-reach.js', LGF = 'src/server/browser-logins.js', CNF = 'src/routes/connections.js', PMF = 'src/lib/principal-picker-model.js', APF = 'src/lib/channel-api-dialog.js';
const GV = require('../src/grant-save.js'), LS = require('../src/list-stamp.js'), GM = require('../src/grant-model.js'), GS = require('../src/server/grants-store.js'), CGM = require('../src/server/channels-grants.js');
const F = require('../src/channel-api.js'), ACL = require('../src/channel-acl.js'), EX = require('../src/exit-reach.js'), RT = require('../src/routes/connections.js');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = scratch('who-lists-save-over'); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const MK = mutantCopies('who-lists-save-over', REPO), without = (file, from, to, name) => MK.load(file, anchored(text(file), from, to, name), name);
const need = (r, what) => { if (!r || !r.ok) throw new Error(`${what}: ${r && r.code} ${r && (r.error || r.why)}`); return r; }, code = (r) => (r && r.ok ? 'saved' : r && r.code);
const all = { kind: 'everyone' }, conv = (key, more = {}) => ({ kind: 'conversation', key, ...more }), group = (id, more = {}) => ({ kind: 'group', id, ...more }), LINK = 'pl-0000a001', linked = { kind: 'peer', peer: LINK, of: 'everyone' }, linkedOne = (key) => ({ kind: 'peer', peer: LINK, of: 'conversation', key, name: 'One' });
const BP = 'browser-profile', PID = 'bp-0000a001', row = (to, except = [], door = BP, resource = PID) => ({ door, resource, to, except }), A = conv('conv-a'), B = conv('conv-b'), G1 = group('g-1'), G2 = group('g-2');

console.log('① a row\'s stamp');
{
  const S = GV.rowStamp, base = S(row([A, G1], [B])), moved = {
    'one more': row([A, G1, G2], [B]), 'one less': row([A], [B]), 'one left out more': row([A, G1], [B, G2]), 'nobody left out': row([A, G1]), 'everyone': row([all, A, G1], [B]), 'this group only': row([A, group('g-1', { only: true })], [B]), 'given and left out change places': row([B, G1], [A]), 'nobody at all': row([], [B]) };
  const marks = Object.entries(moved).map(([what, r]) => [what, S(r)]);
  ok(marks.every(([, s]) => s !== base) && new Set(marks.map(([, s]) => s)).size === marks.length, 'whom a row names, whom it leaves out and «this group only» each move its stamp', marks.filter(([, s]) => s === base));
  const still = { 'its times': { ...row([conv('conv-a', { at: 5, by: 'user' }), G1], [B]), at: 7, by: 'user' }, 'a name as shown': row([conv('conv-a', { name: 'Ada' }), G1], [conv('conv-b', { name: 'Bo' })]), 'the order': row([G1, A], [B]) };
  ok(Object.values(still).every((r) => S(r) === base), 'its times, a name as shown and the order do not: nobody\'s Save is refused for them', Object.entries(still).filter(([, r]) => S(r) !== base).map(([w]) => w));
  const api = (e) => S(row([conv('conv-a', e), G1], [], 'channel-api', 'cred-1'));
  ok(api({ tier: 'read' }) !== api({ tier: 'write-ask' }) && api({ tier: 'read' }) !== api({ tier: 'read', perDay: 5 }), 'a door\'s own settings are of the stamp: a tier, a number of calls');
  const W = require('../src/channel-api-window.js'), opened = GS.create({ memory: true }), cg = CGM.create({ grants: opened }), who = { kind: 'agent', id: 'conv-a', name: 'Ada', groups: [] };
  need(cg.setApiRows('cred-1', [F.apiGrant({ principal: who, cred: 'cred-1', tier: 'write-ask' })]), 'a tier'); const before = cg.apiStampOf('cred-1'), win = cg.setApiWindow('cred-1', who, (e) => W.open(e, 'upload', { now: Date.now(), by: 'user' }), { by: 'user' }), holds = JSON.stringify(opened.rowsFor('channel-api', 'cred-1')).includes('"windows"');
  ok(!!(win && win.ok) && holds && cg.apiStampOf('cred-1') === before, 'an hour that was opened on an entry does not move it: it is written by its own door alone and ends by the clock', { win: win && win.code, holds });
  ok(same(GV.rowFacts(null), []) && S(null) === '' && S({ door: BP, resource: PID, to: 'x', except: [], at: 3 }) !== '', 'no row: an empty stamp, not «none said»; a row that cannot be read has a stamp of its own');
  const newer = { ...row([A], [{ kind: 'newer' }]), at: 3 }, seen = GM.publicRow(newer), timed = without(PURE, 'if (row.unknown === true || !n.ok) return [[NOT_READ]];', "if (!n.ok) return [[NOT_READ, String(row.at || '')]];", 'its-time-in-the-stamp');
  ok(seen.unknown === true && S(newer) === S(seen) && S(seen) !== '' && timed.rowStamp(newer) !== timed.rowStamp(seen), '…the same one from the copy a page is given, which says only that it cannot be read; RED (its time is of the stamp): the page\'s Save, which repairs it, is refused for ever', [S(newer), S(seen)]);
}

console.log('② what a save would give');
{
  const g = (was, next, M = GV) => M.rowGives(was, next), T = [
    ['one more', row([A]), row([A, B]), ['conversation:conv-b']], ['one less', row([A, B]), row([A]), []], ['the row gone', row([A]), row([]), []], ['a first one', null, row([A]), ['conversation:conv-a']], ['nothing changed', row([A, G1], [B]), row([G1, A], [B]), []],
    ['everyone instead of a list', row([A]), row([all]), ['everyone']], ['a list out of everyone', row([all]), row([A, G1]), []], ['everyone but one', row([all]), row([all], [A]), []], ['that one no longer left out', row([all], [A]), row([all]), ['everyone (whom it left out)']],
    ['one left out changed for another', row([all], [A]), row([all], [B]), ['everyone (whom it left out)']], ['a group no longer left out', row([all], [G1]), row([all]), ['everyone (whom it left out)']], ['one left out, given by its own name', row([G1], [A]), row([G1, A]), ['group:g-1 (whom it left out)', 'conversation:conv-a']],
    ['a group beside', row([G1]), row([G1, G2]), ['group:g-2']], ['this group only', row([G1]), row([group('g-1', { only: true })]), []], ['the groups below it again', row([group('g-1', { only: true })]), row([G1]), ['group:g-1']],
    ['an exception that let nobody in', row([A], [G2]), row([A], []), ['conversation:conv-a (whom it left out)']], ['a linked VibeSpace', row([all]), row([all, linked]), [GM.principalKey(linked)]], ['one conversation of it', row([linked]), row([linkedOne('conv-l')]), []],
    ['one of it no longer left out', row([linked], [linkedOne('conv-l')]), row([linked]), [`${GM.principalKey(linked)} (whom it left out)`]], ['over a row that cannot be read', { door: BP, resource: PID, to: [A], except: [{ kind: 'newer' }] }, row([A]), ['conversation:conv-a']],
  ];
  const wrong = T.filter(([, was, next, want]) => !same(g(was, next), want)).map(([what, was, next, want]) => [what, g(was, next), want]);
  ok(T.length === 20 && !wrong.length, 'one step wider and one narrower, by each kind of entry and of exception: what a save gives is named, and what only takes away names nothing', wrong);
  // THE JUDGE ITSELF: every caller there can be over two groups, a group below them, two conversations somebody names, one nobody does, and a linked VibeSpace's own, asked of both rows
  const sets = (l) => l.reduce((s, x) => [...s, ...s.map((y) => [...y, x])], [[]]), callers = [];
  for (const own of sets(['g-1', 'g-2', 'g-below'])) for (const above of own.includes('g-below') ? sets(['g-1', 'g-2'].filter((x) => !own.includes(x))) : [[]]) for (const k of ['conv-a', 'conv-b', 'conv-x']) callers.push({ conversationKey: k, groupIds: own, inheritedGroupIds: above });
  for (const k of ['conv-l', 'conv-m']) callers.push({ conversationKey: k, peer: LINK });
  const lets = (r) => { const p = r ? [GM.prepareRow(r)] : []; return callers.map((f) => GM.admits(p, f).ok); };
  let seed = 20261224; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const one = () => [A, B, G1, group('g-1', { only: true }), G2, linkedOne('conv-l')][rnd(6)], keyOf = GM.principalKey, uniq = (l) => l.filter((e, i) => l.findIndex((x) => keyOf(x) === keyOf(e)) === i), plain = ({ only, ...e }) => e;
  const drawn = () => { const to = uniq([...(rnd(3) ? [] : [all]), ...(rnd(4) ? [] : [linked]), ...Array.from({ length: rnd(4) }, one)]), named = new Set(to.map(keyOf)); return row(to, uniq(Array.from({ length: rnd(4) }, one).map(plain)).filter((e) => !named.has(keyOf(e)))); };
  const step = (r) => { const to = uniq([...r.to.filter(() => rnd(4)), ...(rnd(2) ? [one()] : [])]), named = new Set(to.map(keyOf)); return row(to, uniq([...r.except.filter(() => rnd(3)), ...(rnd(3) ? [] : [plain(one())])]).filter((e) => !named.has(keyOf(e)))); };
  const pairs = Array.from({ length: 900 }, () => { const was = drawn(), next = rnd(4) ? step(was) : drawn(), w = lets(was), n = lets(next); return { was, next, more: n.some((x, i) => x && !w[i]) }; }), wide = pairs.filter((p) => p.more).length;
  const missed = pairs.filter((p) => p.more && !g(p.was, p.next).length), loud = pairs.filter((p) => !p.more && g(p.was, p.next).length);
  ok(callers.length === 41 && wide >= 100 && pairs.length - wide >= 100 && !missed.length && !loud.length, `${pairs.length} pairs of rows, ${callers.length} callers each asked of the model: a save is named as giving exactly where one is let in whom the standing row refuses (${wide} do)`, { callers: callers.length, missed: missed.slice(0, 2), loud: loud.slice(0, 2) });
  const blind = { 'the ones who were left out are not asked': ["else if (leftOut.some((x) => asked.map((a) => leftOutToo(a, e, x)).filter(Boolean).some(more)))", 'else if (false)'], 'the groups below a group are not asked': ["...(e.only === true ? [] : [{ conversationKey: NOBODY, groupIds: [NO_GROUP], inheritedGroupIds: [e.id] }])", ''], 'one of them is not asked in the groups left out': ['groupIds: [...(a.groupIds || []), ...left]', 'groupIds: a.groupIds || []'] };
  const seen = Object.entries(blind).map(([what, [from, to]], i) => { const M = without(PURE, from, to, `blind-${i}`); return [what, pairs.filter((p) => p.more && !g(p.was, p.next, M).length).length]; });
  ok(seen.every(([, n]) => n > 0), `RED (${seen.map(([w]) => w).join(' · ')}): saves that give pass as if they only took away, and the drawn pairs find each`, seen);
}

console.log('③ settings that are more or less');
const api = (list) => list.map(([p, tier, perDay = null]) => F.apiGrant({ principal: p, cred: 'cred-1', tier, perDay, by: 'user', allWrite: true })), agent = (id) => ({ kind: 'agent', id, name: id }), team = (id, more = {}) => ({ kind: 'group', id, name: id, ...more }), ev = { kind: 'everyone', id: '*' };
/** a credential's row as it stands, and one Save of a body that says no stamp */
const apiSave = (was, next, { except = [], then = except, CG = CGM, Store = GS } = {}) => { const st = Store.create({ memory: true }), cg = CG.create({ grants: st }); if (was.length) need(cg.setApiRows('cred-1', api(was), { except }), 'the standing tiers'); const at = JSON.stringify(st.rowsFor('channel-api', 'cred-1')), r = cg.setApiRows('cred-1', api(next), { except: then, removeExcept: except.map(GM.principalKey), base: null }); return { r, got: r.ok ? 'saved' : r.gives || r.code, kept: JSON.stringify(st.rowsFor('channel-api', 'cred-1')) === at }; };
{
  const a = agent('conv-a'), b = agent('conv-b'), T = [
    ['a higher tier', [[a, 'read']], [[a, 'write-ask']], ['conversation:conv-a']], ['a lower one', [[a, 'write-auto']], [[a, 'read']], 'saved'], ['another conversation', [[a, 'read']], [[a, 'read'], [b, 'read']], ['conversation:conv-b']], ['all of it gone', [[a, 'read']], [], 'saved'],
    ['more calls a day', [[a, 'read', 5]], [[a, 'read', 9]], ['conversation:conv-a']], ['fewer', [[a, 'read', 9]], [[a, 'read', 5]], 'saved'], ['no number of its own, for a small one', [[a, 'read', 5]], [[a, 'read']], ['conversation:conv-a']], ['a small number, for none of its own', [[a, 'read']], [[a, 'read', 5]], 'saved'],
    ['one of a group by its own name as well', [[team('g-1'), 'write-ask']], [[team('g-1'), 'write-ask'], [a, 'write-ask']], ['conversation:conv-a']], ['everyone at a tier one of them holds', [[a, 'write-ask']], [[a, 'write-ask'], [ev, 'read']], ['everyone']], ['a group for everyone', [[ev, 'read']], [[team('g-1'), 'read']], 'saved'],
  ];
  const wrong = T.map(([what, was, next, want]) => [what, apiSave(was, next).got, want]).filter(([, got, want]) => !same(got, want)), no = apiSave([[a, 'read']], [[a, 'write-ask']]);
  ok(T.length === 11 && !wrong.length, 'the raw API: a tier and a number of calls are more or less, by the judge of the calls itself', wrong);
  ok(no.r.code === LS.BASE_NEEDED && no.r.error === LS.WORDS[LS.BASE_NEEDED] && no.kept, '…refused by name with the sentence of that law, and nothing is written', { r: no.r, kept: no.kept });
  const left = apiSave([[team('g-1'), 'read']], [[team('g-1'), 'read']], { except: [A], then: [] }), kept = apiSave([[team('g-1'), 'read']], [], { except: [A] });
  ok(same(left.got, ['group:g-1 (whom it left out)']) && left.kept && kept.got === 'saved', 'one a group\'s tier leaves out, no longer left out: given; the tier gone and the exception kept: taken away', [left.got, kept.got]);
  // round 802: an exception is of the Task Group and All agents lines alone here, and a conversation's own line counts beside it. «All agents except Task Group g-1», conv-a is in it, and its own line was taken
  // away on another device: a page of before the update gives it back, and to a list that knows no members it looks as if All agents had held it all the while
  const LEFT = { except: [G1], then: [G1] }, back = apiSave([[ev, 'read']], [[ev, 'read'], [a, 'read']], LEFT), raised = apiSave([[ev, 'write-ask'], [a, 'read']], [[ev, 'write-ask'], [a, 'write-ask']], LEFT), lowered = apiSave([[ev, 'read'], [a, 'write-ask']], [[ev, 'read'], [a, 'read']], LEFT);
  ok([back, raised].every((x) => same(x.got, ['conversation:conv-a (whom it left out)']) && x.kept) && lowered.got === 'saved', 'a Task Group is left out of All agents\' tier: a conversation let in by its own name beside that is given its calls, and one raised is, whatever All agents may do; one lowered is not', [back.got, raised.got, lowered.got]);
  // the judge of the calls over drawn pairs of tiers
  const users = ['conv-a', 'conv-b', 'conv-x', 'conv-y'].flatMap((id) => [[id, []], [id, ['g-1']]]), rank = (rows) => users.map(([id, groups]) => ACL.API_RANK[ACL.effectiveApi({ kind: 'agent', id, groups, inheritedGroups: [] }, 'cred-1', rows).tier]);
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }, tier = () => ['read', 'write-ask', 'write-auto'][rnd(3)];
  // …each with what it leaves out: nobody, the Task Group, one conversation, or both
  const drawn = () => { const except = [[], [], [G1], [conv('conv-x')], [G1, conv('conv-x')]][rnd(5)]; return { except, list: [...(rnd(2) ? [[a, tier()]] : []), ...(rnd(2) ? [[b, tier()]] : []), ...(rnd(2) && !except.includes(G1) ? [[team('g-1'), tier()]] : []), ...(rnd(2) ? [] : [[ev, tier() === 'read' ? 'read' : 'write-ask']])] }; };
  const tiers = (p, was) => ({ except: p.except, removeExcept: was ? was.except.map(GM.principalKey) : [] });
  const run = (CG, Store = GS) => { seed = 7; return Array.from({ length: 160 }, () => { const was = drawn(), next = drawn(), st = Store.create({ memory: true }), cg = CG.create({ grants: st }); need(cg.setApiRows('cred-1', api(was.list), tiers(was)), 'the standing tiers'); const w = rank(cg.apiGrants()), r = cg.setApiRows('cred-1', api(next.list), { ...tiers(next, was), base: null }); need(cg.setApiRows('cred-1', api(next.list), tiers(next, r.ok ? null : was)), 'the same by the hub'); return { was, next, more: rank(cg.apiGrants()).some((n, i) => n > w[i]), said: !r.ok }; }); };
  // the judge without one of its lines, in the store that asks it
  const judgedBy = (from, to, name) => { const P = MK.write(PURE, anchored(text(PURE), from, to, name), name); return MK.load(SF, anchored(text(SF), "require('../grant-save.js')", `require(${JSON.stringify(P)})`, name), name); };
  const pairs = run(CGM), more = pairs.filter((p) => p.more).length;
  ok(more >= 30 && pairs.length - more >= 30 && pairs.every((p) => p.more === p.said), `${pairs.length} pairs of tiers, ${pairs.filter((p) => p.was.except.length).length} over a list that leaves somebody out: a save with no stamp is refused exactly where somebody's calls would go further (${more} do)`, { more, wrong: pairs.filter((p) => p.more !== p.said).slice(0, 2) });
  const inNoGroup = judgedBy("...(e.kind === 'conversation' ? [groups] : [])", '', 'asked-in-no-group'), missed = run(CGM, inNoGroup).filter((p) => p.more && !p.said);
  ok(apiSave([[ev, 'read']], [[ev, 'read'], [a, 'read']], { ...LEFT, Store: inNoGroup }).got === 'saved' && missed.length > 0 && missed.every((p) => p.was.except.includes(G1)), 'RED (one let in by its own name is asked as if it were in no Task Group): a page of before the update gives it back its calls', missed.length);
  const flat = without(CGF, '}, by, { judge: apiJudge });', '}, by);', 'tiers-not-ranked');
  ok(apiSave([[a, 'read']], [[a, 'write-auto']], { CG: flat }).got === 'saved' && run(flat).some((p) => p.more && !p.said), 'RED (the door asks who may, not how far): a read turned into writing passes as if it gave nothing');
}
{
  // a conversation's grain: who may use it (draft, send) and who is told (settings that have no order)
  const RES = 'conversation:a1/c1', P = (id) => ({ kind: 'agent', id, name: id }), ac = (id, authority = 'draft') => ({ principal: P(id), authority }), w = (id, more = {}) => ({ principal: P(id), notify: 'wake', mode: 'all', dailyWakeCap: 5, ...more });
  const gives = (was, next, CG = CGM) => { const st = GS.create({ memory: true }), cg = CG.create({ grants: st }); need(cg.setGrainRows(RES, { access: was.access || [], watchers: was.watchers || [], except: was.except || [] }, 'user'), 'the standing lists'); return cg.grainGives(RES, { access: next.access || [], watchers: next.watchers || [], except: next.except, lift: 'always' }, { access: was.access || [], watchers: was.watchers || [] }); };
  const T = [
    ['one more', { access: [ac('conv-a')] }, { access: [ac('conv-a'), ac('conv-b')] }, ['access conversation:conv-b']], ['one less', { access: [ac('conv-a'), ac('conv-b')] }, { access: [ac('conv-a')] }, []], ['send, where it may draft', { access: [ac('conv-a')] }, { access: [ac('conv-a', 'send')] }, ['access conversation:conv-a']],
    ['draft, where it may send', { access: [ac('conv-a', 'send')] }, { access: [ac('conv-a')] }, []], ['told as well', { access: [ac('conv-a')] }, { access: [ac('conv-a')], watchers: [w('conv-a')] }, ['notify conversation:conv-a']], ['no longer told', { watchers: [w('conv-a')] }, {}, []],
    ['told as it was', { watchers: [w('conv-a')] }, { watchers: [w('conv-a')] }, []], ['told otherwise', { watchers: [w('conv-a')] }, { watchers: [w('conv-a', { dailyWakeCap: 50 })] }, ['notify conversation:conv-a']],
    ['one a group leaves out, given by its own name', { access: [{ principal: { kind: 'group', id: 'g-1', name: 'g' }, authority: 'draft' }], except: [A] }, { access: [{ principal: { kind: 'group', id: 'g-1', name: 'g' }, authority: 'draft' }, ac('conv-a')] }, ['access group:g-1 (whom it left out)', 'access conversation:conv-a']],
    ['one whose Task Group is left out of All agents, let in by its own name', { access: [{ principal: ev, authority: 'draft' }], except: [G1] }, { access: [{ principal: ev, authority: 'draft' }, ac('conv-a')] }, ['access conversation:conv-a (whom it left out)']], ['its own line gone again', { access: [{ principal: ev, authority: 'draft' }, ac('conv-a')], except: [G1] }, { access: [{ principal: ev, authority: 'draft' }] }, []],
  ];
  const wrong = T.map(([what, was, next, want]) => [what, gives(was, next), want]).filter(([, got, want]) => !same(got, want));
  ok(T.length === 11 && !wrong.length, 'a channel\'s conversation: «send» is more than «draft»; how somebody is told has no order, so what is not as it stands counts as given', wrong);
  // drawn pairs of access lists, each with whom it leaves out, held against what the list lets each caller do
  const callers = ['conv-a', 'conv-b', 'conv-x', 'conv-y'].flatMap((id) => [{ kind: 'agent', id, groups: [], inheritedGroups: [] }, { kind: 'agent', id, groups: ['g-1'], inheritedGroups: [] }]), may = (rows) => callers.map((c) => Math.max(0, ...rows.filter((x) => ACL.principalApplies(c, x)).map((x) => (x.authority === 'send' ? 2 : 1))));
  let seed = 11; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }, word = () => ['draft', 'send'][rnd(2)], TEAM = { kind: 'group', id: 'g-1', name: 'g' };
  const drawn = () => { const except = [[], [], [G1], [conv('conv-x')], [G1, conv('conv-x')]][rnd(5)]; return { except, access: [...(rnd(2) ? [ac('conv-a', word())] : []), ...(rnd(2) ? [ac('conv-b', word())] : []), ...(rnd(2) && !except.includes(G1) ? [{ principal: TEAM, authority: word() }] : []), ...(rnd(2) ? [] : [{ principal: ev, authority: word() }])] }; };
  const stands = (p) => { const cg = CGM.create({ grants: GS.create({ memory: true }) }); need(cg.setGrainRows(RES, { access: p.access, watchers: [], except: p.except }, 'user'), 'the drawn list'); return may(cg.accessOf(RES)); };
  const run = (CG) => { seed = 11; return Array.from({ length: 160 }, () => { const was = drawn(), next = drawn(), w = stands(was); return { was, next, more: stands(next).some((n, i) => n > w[i]), said: gives(was, next, CG).length > 0 }; }); }, pairs = run(CGM), more = pairs.filter((p) => p.more).length;
  ok(more >= 30 && pairs.length - more >= 30 && pairs.every((p) => p.more === p.said), `${pairs.length} pairs of access lists: a save is named as giving exactly where somebody may do more (${more} do)`, { more, wrong: pairs.filter((p) => p.more !== p.said).slice(0, 2) });
  const judgedBy = (from, to, name) => { const P = MK.write(PURE, anchored(text(PURE), from, to, name), name); return MK.load(CGF, anchored(text(CGF), "require('../grant-save.js')", `require(${JSON.stringify(P)})`, name), name); };
  const blind = [judgedBy("...(e.kind === 'conversation' ? [groups] : [])", '', 'grain-in-no-group'), judgedBy("except: e.kind === 'group' || e.kind === 'everyone' ? row.except : []", 'except: row.except', 'grain-row-whole')].map((CG) => run(CG).filter((p) => p.more && !p.said).length);
  ok(blind.every((n) => n > 0), 'RED (one let in by its own name is asked in no Task Group; an exception is held against the whole row, its own line too): each lets one back in whose group is left out, and the drawn pairs find it', blind);
  const crew = (more = {}) => ({ principal: { kind: 'group', id: 'g-1', name: 'g', ...more }, authority: 'draft' }), silent = gives({ access: [crew({ only: true }), ac('conv-a')] }, { access: [crew()] }), wider = gives({ access: [crew({ only: true })] }, { access: [crew({ only: false })] });
  ok(same(silent, []) && same(wider, ['access group:g-1']), '…«this group only» that a body is silent on stays as it is, so one taken off beside it gives nothing; the groups below it said aloud are given', [silent, wider]);
}
{
  // a machine's exit: two lists, «ask me first», and the hub's own acts
  const acc = (o = {}) => EX.exitAccessOf({ exit: { ask: o.ask === true, ...(o.hub ? { hub: { mode: o.hub } } : {}) } }, { use: o.use ? [row(o.use, o.useX || [], 'exit', 'h-1:use')] : [], run: o.run ? [row(o.run, o.runX || [], 'exit', 'h-1:run')] : [] });
  const save = (cur, body, M = EX) => { const v = M.patchVerdict(cur, { ...body, base: null }, { now: 5, by: 'user' }); return v.ok ? 'saved' : v.gives || v.code; }, only = (...who) => ({ mode: 'only', who, except: [] }), T = [
    ['a first conversation', acc(), { use: only(A) }, ['use conversation:conv-a']], ['nobody', acc({ use: [A] }), { use: { mode: 'nobody' } }, 'saved'], ['one less', acc({ use: [A, B] }), { use: only(A) }, 'saved'], ['everyone', acc({ use: [A] }), { use: { mode: 'everyone', who: [], except: [] } }, ['use everyone']],
    ['a command by another', acc({ use: [A, B], run: [A] }), { run: { ...only(A, B), ask: false } }, ['run conversation:conv-b']], ['a command nobody is asked about any more', acc({ run: [A], ask: true }), { run: { ...only(A), ask: false } }, ['run unasked']], ['a command that is asked about from now on', acc({ run: [A] }), { run: { ...only(A), ask: true } }, 'saved'],
    ['the hub\'s own acts', acc(), { hub: { mode: 'everyone' } }, ['hub everyone']], ['none of them', acc(), { hub: { mode: 'nobody' } }, 'saved'],
  ];
  const wrong = T.map(([what, cur, body, want]) => [what, save(cur, body), want]).filter(([, got, want]) => !same(got, want)), said = EX.patchVerdict(acc(), { use: only(A), base: null }, { now: 5 });
  ok(T.length === 9 && !wrong.length && said.error === LS.WORDS[LS.BASE_NEEDED], 'a machine\'s exit: each list by the model\'s verdict, a command that would no longer be asked about, and the hub\'s own acts', { wrong, said: said.error });
  const OWN = group('g-1', { only: true }), quiet = [save(acc({ use: [OWN, A] }), { use: only(G1) }), save(acc({ use: [OWN] }), { use: only(group('g-1', { only: false })) })];
  ok(same(quiet, ['saved', ['use group:g-1']]), '…and «this group only» the same way: silent on it, it stays', quiet);
  ok(EX.patchVerdict(acc({ use: [A] }), { use: only(A, B), base: EX.exitStamp(acc({ use: [A] })) }, { now: 5 }).ok && EX.patchVerdict(acc({ use: [A] }), { use: only(A, B) }, { now: 5 }).ok, 'the stamp that was read, or a writer of the hub\'s own (it says no base at all): not asked');
  const lax = without(EXF, 'if (body.base === null) { const gives = accessGives(cur, access);', 'if (false) { const gives = [];', 'exit-not-asked');
  ok(save(acc(), { use: only(A) }, lax) === 'saved', 'RED (that door does not ask): a page of before the update opens the exit');
}

console.log('④ the one writer');
const CN = 'cn-0123456789ab';
{
  // the harm itself: one page takes a conversation and leaves one out, the other saves the list it still shows
  const story = (Store) => {
    const st = Store.create({ memory: true }), put = (to, except, base, more = {}) => st.set('connection', CN, { to, except, base, ...more }, 'user'), now = () => st.rowsFor('connection', CN)[0], stamp = () => GV.rowStamp(now());
    need(st.set('connection', CN, { to: [A, B, G1], except: [] }, 'user'), 'the standing row'); const was = stamp(); need(put([A, G1], [conv('conv-c')], was), 'the narrowing'); const at = JSON.stringify(now()), r = put([A, B, G1, G2], [], was, { removeExcept: ['conversation:conv-c'] });
    return { r, untouched: JSON.stringify(now()) === at, b: now().to.some((e) => e.key === 'conv-b'), c: now().except.some((e) => e.key === 'conv-c'), put, stamp, now };
  };
  const s = story(GS);
  ok(code(s.r) === LS.LIST_CHANGED && s.r.error === LS.WORDS[LS.LIST_CHANGED] && s.untouched && !s.b && s.c, 'a conversation taken away and one left out on one device: the Save of the list another still shows is refused, nothing is written, neither comes back', { code: code(s.r), b: s.b, c: s.c });
  ok(same(s.r.removed, [JSON.stringify(['to', 'conversation:conv-b'])]) && same(s.r.added, [JSON.stringify(['except', 'conversation:conv-c'])]), 'the refusal says what differs from what that page read', { added: s.r.added, removed: s.r.removed });
  const again = s.put([A, G1, G2], [conv('conv-c')], s.stamp());
  ok(again.ok && s.now().to.length === 3 && !s.now().to.some((e) => e.key === 'conv-b'), 'read again and saved over what stands, the change goes in', code(again));
  const gone = GS.create({ memory: true }); need(gone.set('connection', CN, { to: [A], except: [] }, 'user'), 'a row'); const was = GV.rowStamp(gone.rowsFor('connection', CN)[0]); gone.remove('connection', CN, 'user');
  ok(code(gone.set('connection', CN, { to: [A], except: [], base: was }, 'user')) === LS.LIST_CHANGED && !gone.rowsFor('connection', CN).length && gone.set('connection', CN, { to: [A], except: [], base: '' }, 'user').ok, 'a row taken away whole elsewhere is not made anew by the Save of a page that still shows it; one who read «nobody» gives the first', gone.rowsFor('connection', CN));
  const bare = GS.create({ memory: true }); need(bare.set('connection', CN, { to: [A, B], except: [] }, 'user'), 'a row'); const wide = bare.set('connection', CN, { to: [A, B, G1], except: [], base: null }, 'user'), less = bare.set('connection', CN, { to: [A], except: [], base: null }, 'user'), own = bare.set('connection', CN, { to: [A, G1], except: [] }, 'user');
  ok(code(wide) === LS.BASE_NEEDED && same(wide.gives, ['group:g-1']) && less.ok && own.ok, 'a body that says none (null) may take away and gives nothing; a writer of the hub\'s own says no base at all and is not asked', [code(wide), code(less), code(own)]);
  const red = story(without(SF, "if (base !== undefined) { const { ok, ...no } = GS.saveVerdict({ base, was, next: v.row, judge }); if (!ok) return { ok, ...no, error: OVER_WORDS[no.code] }; }", '', 'a-save-not-asked'));
  ok(red.r.ok && red.b && !red.c, 'RED (the writer asks nothing): the conversation is back and the one left out is in, and nobody named either', { code: code(red.r), b: red.b, c: red.c });
}

console.log('⑤ the doors');
{
  // a connection: the route over the one store
  const PAGE = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' }, store = { list: () => ({ connections: [{ id: CN, name: 'one' }], unread: null }), get: (id) => (id === CN ? { id: CN, name: 'one' } : null) };
  const door = (mod, st) => { const h = {}, reg = (m) => (p, f) => { h[`${m} ${p}`] = f; }; mod.registerConnectionRoutes({ get: reg('GET'), post: reg('POST'), put: reg('PUT'), delete: reg('DELETE') }, { store, serverSetting: (k) => (k === 'connections.cliLogins' ? true : undefined), getGrants: () => st, getRecord: () => null, activeSessions: new Map(), getJobs: () => null });
    return async (body) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await h['PUT /api/connections/:id/grant']({ headers: PAGE, body, params: { id: CN }, query: {} }, res); return res; }; };
  const st = GS.create({ memory: true }), put = door(RT, st), stamp = () => GV.rowStamp(st.rowsFor('connection', CN)[0]);
  const none = await put({ to: [A], except: [] }), first = await put({ to: [A, B], except: [], base: '' }), was = stamp(), cut = await put({ to: [A], except: [], base: was }), late = await put({ to: [A, B, G1], except: [], base: was }), less = await put({ to: [], except: [] });
  ok(same([none, first, cut, late, less].map((r) => [r.statusCode, r.body.ok ? 'saved' : r.body.code]), [[409, LS.BASE_NEEDED], [200, 'saved'], [200, 'saved'], [409, LS.LIST_CHANGED], [200, 'saved']]) && !st.rowsFor('connection', CN).length, 'a connection: a page of before the update gives nothing and may take away; two devices: the later one is asked again', [none, first, cut, late, less].map((r) => [r.statusCode, r.body.code]));
  ok(!!late.body.row && GV.rowStamp(late.body.row) === GV.rowStamp(row([A], [], 'connection', CN)), 'the refusal carries the row that stands: the page draws that, whether or not its own copy has heard yet', late.body.row);
  const lax = GS.create({ memory: true }), old = await door(without(CNF, ', base: b.base ?? null }', ' }', 'the-route-drops-it'), lax)({ to: [all], except: [] });
  ok(old.statusCode === 200 && lax.rowsFor('connection', CN).length === 1, 'RED (the route does not hand it on): a body that says nothing opens the connection to everyone', old.body);
  // a row a newer release left: «nobody» on the page, and its Save is the repair
  const dir = path.join(TMP, 'newer'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'grants.json'), JSON.stringify({ v: 1, rows: [{ ...row([A], [{ kind: 'newer' }], 'connection', CN), at: 3 }], syncVersion: 1 }));
  const kept = GS.create({ dataDir: dir }), shown = GM.publicRow(kept.rowsFor('connection', CN)[0]), mend = await door(RT, kept)({ to: [B], except: [], base: GV.rowStamp(shown) });
  ok(shown.unknown === true && mend.statusCode === 200 && same(kept.rowsFor('connection', CN)[0].to.map(GM.principalKey), ['conversation:conv-b']), 'a row this release cannot read is replaced by the Save of the page that was told so', mend.body);
}
{
  // a website login: one subject by its name, the exceptions of its row as a whole list
  const VE = require('../src/server/vault-engine.js'), LG = require('../src/server/browser-logins.js'), dir = path.join(TMP, 'vault'); fs.mkdirSync(dir, { recursive: true });
  const eng = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { }, error() { } }, idleTimer: false }); await eng.setup(['Who', 'Lists', String(process.pid), '#9'].join(''));
  const ORIGIN = 'https://shop.example.test', name = `web-login:${ORIGIN}#ada`, world = (M) => { const g = GS.create({ memory: true }), lg = M.create({ vault: eng, grants: () => g, log: () => { }, forYou: { add: () => 'fy-1', resolve() { } } }); return { g, lg, give: (subject, more) => lg.grant(name, 'any-account', subject, more), now: () => g.rowsFor('browser-login', `${ORIGIN}#*`)[0] }; };
  const w0 = world(LG); need(w0.lg.addOwn({ origin: ORIGIN, username: 'ada', password: ['pw', String(process.pid), 'x'].join('-') }, { who: 'owner' }), 'the login');
  const w = world(LG), a = need(w.give('group:g-1', { except: ['session:conv-a'], base: '' }), 'a group, one left out'), listed = ((w.lg.list().entries.find((e) => e.name === name) || {}).grants || []).find((r) => r.resource === `${ORIGIN}#*`) || {};
  const page = await import(pathToFileURL(path.join(REPO, 'src/lib/login-grant-model.js')).href), read = page.rowAt((w.lg.list().entries.find((e) => e.name === name) || {}).grants, `${ORIGIN}#*`);
  ok(typeof a.stamp === 'string' && a.stamp === GV.rowStamp(w.now()) && listed.stamp === a.stamp && read.stamp === a.stamp && read.to.length === 1 && !('stamp' in page.rowAt([], 'x')), 'the list and each answer carry the stamp of the row, and so does the row as the form reads it: the next one of the same Save is over that', { answer: a.stamp, listed: listed.stamp, read });
  need(w.give('group:g-1', { except: ['session:conv-a', 'session:conv-b'], base: a.stamp }), 'another left out elsewhere'); const late = w.give('group:g-1', { except: ['session:conv-a'], base: a.stamp }), bare = w.give('group:g-1', { except: [] }), named = w.give('session:conv-b');
  ok(code(late) === LS.LIST_CHANGED && code(bare) === LS.BASE_NEEDED && same(bare.gives, ['conversation:conv-a', 'conversation:conv-b']) && named.ok && same(w.now().except.map(GM.principalKey), ['conversation:conv-a']), 'one left out elsewhere stays out: a Save over the former list is refused, one that says none drops no exception, and only the subject given by its own name leaves that list', [code(late), code(bare), code(named), w.now().except]);
  const r = world(without(LGF, "if (!over.ok) { const { ok, code, ...facts } = over; return named(code, LS.WORDS[code], facts); }", '', 'a-login-not-asked')); need(r.give('group:g-1', { except: ['session:conv-a'] }), 'a group, one left out');
  ok(r.give('group:g-1', { except: [] }).ok && !r.now().except.length, 'RED (that door asks nothing): the one left out is in again by a body that never said it');
  // «Everyone, and Bo» saved as «Everyone except Bo»: one write, and Bo has no line of their own beside it
  const swap = (M) => { const x = world(M); need(x.give('everyone', { base: '' }), 'everyone'); const two = need(x.give('session:conv-b', { base: GV.rowStamp(x.now()) }), 'one beside them'), r3 = x.give('everyone', { except: ['session:conv-b'], base: two.stamp }); return [r3.ok, x.now().to.map(GM.principalKey), x.now().except.map(GM.principalKey)]; };
  const out = swap(LG), beside = swap(without(LGF, '.filter((e) => !nextKeys.has(GM.principalKey(e))), except: nextExcept', ', except: nextExcept', 'left-out-and-named'));
  ok(same(out, [true, ['everyone'], ['conversation:conv-b']]) && beside[0] !== true && beside[1].includes('conversation:conv-b'), 'one who was let in by name and is left out now goes from the one list to the other in the same Save; RED (both lines stay): the store refuses it, and they keep the login', { out, beside });
  // what the form reckons one of its writes leaves (writtenOn: after a lost answer it asks whether what stands is that), against the writer
  const LM = 'src/lib/login-grant-model.js', { rowToPick, seenAgain } = await import(pathToFileURL(path.join(REPO, PMF)).href), pickOf = (x) => rowToPick(x.now() ? GM.publicRow(x.now()) : { to: [], except: [] }, [], { everyoneKey: page.EVERYONE_KEY, notRunning: '' });
  const STEPS = [{ subject: 'session:conv-a' }, { subject: 'group:g-1', except: ['session:conv-b'] }, { subject: 'session:conv-b' }, { subject: 'everyone', except: ['session:conv-a', 'session:conv-c'] }, { subject: 'group:g-1', except: ['session:conv-c'] }, { principal: 'conversation:conv-b' }, { principal: 'everyone' }, { principal: 'group:g-1' }];
  const walk = (written) => { const x = world(LG); return STEPS.map((s, i) => { const was = pickOf(x), then = written(was, s); need(s.principal ? x.lg.ungrant(`${ORIGIN}#*`, s.principal) : x.give(s.subject, { except: s.except, base: GV.rowStamp(x.now()) }), `write ${i}`); return seenAgain(was, [], was, pickOf(x)).as(then) ? null : i; }).filter((i) => i !== null); };
  const two2 = await import(pathToFileURL(MK.write(LM, anchored(text(LM), '.filter((x) => !out.includes(x)), except: out', ', except: out', 'left-out-and-still-named'), 'left-out-and-still-named')).href), walked = [walk(page.writtenOn), walk(two2.writtenOn)];
  ok(same(walked, [[], [3]]), 'each write of a login\'s Save leaves the list as the form reckons it, eight in a row; RED (whom it leaves out keeps a line): the one that says so is not known for its own', walked);
  eng.lock('test');
}
{
  // the raw API's answer to the page carries the stamp, and its door hands on what the page read
  const C = text('src/routes/channels.js'), V = text('src/routes/vault.js'), W = text('src/server/channel-api.js'), B2 = text('src/routes/browser-trace.js'), H = text('src/server/exit-routes.js');
  const hands = { 'raw API': /\.setTiers\(String\(req\.params\.cred\), [^\n]*, base: \(req\.body \|\| \{\}\)\.base \?\? null/.test(C), 'its list': /stamp: e\.apiStampOf\(c\.id\)/.test(W), 'the writer below it': /e\.setApiGrants\(cred, rows, \{ by, except, removeExcept: [^\n]*, base \}\)/.test(W), 'website logins': /logins\.grant\([^\n]*, base: b\.base \}\)/.test(V) };
  const lists = [...C.matchAll(/engine\(\)\.(setAccess|setWatchers|setGrain|setAssignment|setScopeAssignment)\(([^\n]*)/g)], bare = lists.filter((m) => !/base: baseOf\(/.test(m[2])).map((m) => m[0].slice(0, 120));
  ok(Object.values(hands).every(Boolean), 'the raw API and the website logins: the list a page is given carries its stamp, and what the page hands back reaches the writer', hands);
  ok(lists.length >= 12 && bare.length === 2 && bare.every((l) => /, \{ kind: 'pattern' \}, /.test(l)) && /const baseOf = \(b\) => \(b && b\.base !== undefined \? b\.base : null\);/.test(C), `the channels' doors: ${lists.length} calls that write a whole list, each with what the body says or null (a new rule is read from none)`, bare);
  const says = { vault: /\(\(code === 'code_paced' \|\| code === LS\.BASE_NEEDED\) && r && r\.error\)/.test(V), profile: /Array\.isArray\(e\?\.gives\) \? \{ gives: e\.gives \}/.test(B2), machine: /e && e\.gives \? \{ gives: e\.gives \}/.test(H) };
  ok(Object.values(says).every(Boolean), 'a refusal reaches the script whole: whom the save would let in, and a vault entry\'s door in its own words (its stamp goes by another name there)', says);
  ok(/patch\.base = patch\.base \?\? null;/.test(B2) && /\bb\.base = b\.base \?\? null;/.test(H), 'a browser profile\'s door and a machine\'s hand on what the body says or null');
}

console.log('⑥ the form after a refusal');
const PM = await import(pathToFileURL(path.join(REPO, PMF)).href);
{
  const L = (selected, except = [], only = []) => ({ selected, except, only }), run = (M) => { const T = [
    ['nothing touched', L(['a', 'b']), L(['a', 'b']), L(['a'], ['c']), ['a'], ['c'], false], ['one given here', L(['a', 'b']), L(['a', 'b', 'd']), L(['a']), ['a', 'd'], [], true], ['one taken out here', L(['a', 'b']), L(['a']), L(['a', 'b', 'e']), ['a', 'e'], [], true], ['both did the same', L(['a', 'b']), L(['a']), L(['a']), ['a'], [], false],
    ['one left out here', L(['g'], []), L(['g'], ['a']), L(['g'], ['b']), ['g'], ['b', 'a'], true], ['given here, left out elsewhere: it stands where the person put it', L(['g']), L(['g', 'a']), L(['g'], ['a']), ['g', 'a'], [], true], ['left out here, given elsewhere: it stands where the person put it', L(['g']), L(['g'], ['a']), L(['g', 'a']), ['g'], ['a'], true],
    ['«this group only» of a group that is gone', L(['g', 'h'], [], ['h']), L(['g', 'h'], [], ['h']), L(['g']), ['g'], [], false],
  ]; return T.map(([what, read, mine, now, selected, except, beside]) => { const r = M.picksOver(read, mine, now); return same([r.selected, r.except, r.beside], [selected, except, beside]) && r.only.every((k) => r.selected.includes(k)) ? null : [what, r]; }).concat(T.length === 8 ? [] : [['how many', T.length]]).filter(Boolean); };
  ok(!run(PM).length, 'whom the person did not touch is as it stands now, whom they gave or left out here is theirs, and what stands is said beside it only where the two differ', run(PM));
  ok(PM.picksOver(L(['a']), L(['a', 'b']), L(['b', 'a'])).same === true && PM.picksOver(L(['a']), L(['a', 'b']), L(['a'])).same === false, 'where what stands is what the form holds, its Save is done: the answer of the first one was lost on its way');
  const LSF = MK.write('src/list-stamp.js', anchored(text('src/list-stamp.js'), 'mine.includes(x) || !read.includes(x)), ...mine.filter((x) => !read.includes(x) && !now.includes(x))]', 'mine.includes(x) || !read.includes(x)), ...mine.filter((x) => !now.includes(x))]', 'an-old-tick-stays'), 'an-old-tick-stays');
  const old = await import(pathToFileURL(MK.write(PMF, anchored(text(PMF), "from '../list-stamp.js'", `from ${JSON.stringify(pathToFileURL(LSF).href)}`, 'over-that-copy'), 'an-old-tick-stays')).href);
  ok(old.picksOver(L(['a', 'b']), L(['a', 'b', 'd']), L(['a'])).selected.includes('b') && run(old).length >= 1, 'RED (the form keeps everybody it showed): the second Save gives back whom somebody took away', run(old).map((r) => r[0]));
  // the four forms' own words: a double click is one Save, and a form that was closed before its refusal came is not drawn again (what each does: test-held-except-doors ⑱b)
  const FORMS = ['vault-automation', 'channel-api-dialog', 'connections-dialog', 'vault-login-grants'], left = FORMS.map((n) => { const s = text(`src/lib/${n}.js`), c = (re) => (s.match(re) || []).length; return [n, c(/= oneSave\(async /g), c(/\bonePress\((?:doSave|saveGrants)\)/g), c(/\.left\(\)\) return (?:true|'drawn'|'changed');|\bsavesOver\(\{.*\bleft: \(\) => changed\.left\(\),/g), c(/^ {2,4}\}, \(\) => \[[\w.]+(?:, \w+)*\]\);$/gm)]; });
  ok(same(left, [['vault-automation', 3, 3, 2, 3], ['channel-api-dialog', 1, 1, 1, 1], ['connections-dialog', 1, 1, 1, 1], ['vault-login-grants', 1, 1, 1, 1]]), 'each Save that is sent once at a time is pressed by one click of a double one and names the parts of the form it reads, and each form that is read again asks first whether it still stands', left);
  // read again behind a Save of the form's own (a part of it went in, or its answer was lost): which of the changes are its own, and which somebody else's
  const A1 = 'agent:a', B1 = 'agent:b', C1 = 'agent:c', GR = 'group:g', copyOf = async (from, to, name) => import(pathToFileURL(MK.write(PMF, anchored(text(PMF), from, to, name), name)).href);
  const SINCE = [['its own ticks went in', L([A1]), L([A1, B1]), L([A1, B1]), false], ['all of them went in and one was taken away again elsewhere', L([A1]), L([A1, B1, C1]), L([A1, B1]), true], ['nothing of it did', L([A1]), L([A1, B1]), L([A1]), false], ['one taken out here is gone', L([A1, B1]), L([A1]), L([A1]), false], ['one taken away elsewhere beside its own', L([A1, B1]), L([A1, B1, C1]), L([A1, C1]), true], ['one given elsewhere', L([A1]), L([A1, B1]), L([A1, B1, C1]), true],
    ['one left out elsewhere', L([GR]), L([GR, B1]), L([GR, B1], [A1]), true], ['one left out here', L([GR]), L([GR], [A1]), L([GR], [A1]), false], ['an exception that went with the last group', L([GR, B1], [A1]), L([B1], [A1]), L([B1]), false], ['one no longer left out, the group still there', L([GR], [A1]), L([GR, B1], [A1]), L([GR, B1]), true], ['«this group only» set elsewhere', L([GR]), L([GR, B1]), L([GR, B1], [], [GR]), true], ['its own exception taken away again elsewhere', L([GR]), L([GR, B1], [A1]), L([GR, B1]), true]];
  const wrong = (M) => SINCE.filter(([, read, sent, now, theirs]) => M.seenAgain(read, [sent], sent, now).theirs !== theirs).map((x) => x[0]), now1 = wrong(PM), blindTo = await copyOf('own = [read, ...sent], has', 'own = [read], has', 'its-own-counted'), ownToo = wrong(blindTo), noMark = wrong(await copyOf(" && !off(p, 'only').some((k) => has(now, 'selected', k));", ';', 'the-mark-unread'));
  const byName = wrong(await copyOf("const as = (p) => !off(p, 'selected').length", "const as = (p) => !off(p, 'selected').filter((k) => has(read, 'selected', k) !== has(now, 'selected', k)).length", 'explained-name-by-name'));
  ok(SINCE.length === 12 && !now1.length, 'read again after its own Save, a form tells what that Save moved from what somebody else did', now1);
  ok(ownToo.includes('its own ticks went in') && same(noMark, ['«this group only» set elsewhere']) && same(byName, ['all of them went in and one was taken away again elsewhere']), 'RED (its own writes are counted too): its own tick is «changed somewhere else» · RED (the mark is not looked at): «this group only», set elsewhere, goes unsaid · RED (what stands is explained name by name): whom somebody took away again goes unsaid, and the next Save gives them back', { ownToo, noMark, byName });
  // …and whoever was taken out of the form since goes out again; of two Saves whose answers were lost it is told which one stands
  const back = (M, sent) => M.seenAgain(L([A1]), sent, L([A1]), L([A1, B1])), first = back(PM, [L([A1, B1]), L([A1, C1])]);
  ok(same([back(PM, [L([A1, B1])]), first].map((x) => [x.selected, x.theirs, x.beside]), [[[A1], false, true], [[A1], false, true]]) && same(back(blindTo, [L([A1, B1])]).selected, [A1, B1]) && PM.seenAgain(L([A1]), [], L([A1]), L([A1, B1])).theirs === true, 'one ticked here, that Save\'s answer lost, taken out since: out again, though it stands, and nobody else is named for it; RED (its own Save is not known): ticked again', { one: back(PM, [L([A1, B1])]), first });
  // the second Save, over the one store
  const st = GS.create({ memory: true }), toRow = (p) => ({ to: p.selected.map((k) => conv(k)), except: p.except.map((k) => conv(k)) }), set = (p, base) => st.set('connection', CN, { ...toRow(p), base }, 'user'), stamp = () => GV.rowStamp(st.rowsFor('connection', CN)[0]);
  need(set(L(['conv-a', 'conv-b']), ''), 'the standing row'); const was = stamp(); need(set(L(['conv-a']), was), 'the narrowing'); const mine = L(['conv-a', 'conv-b', 'conv-d']), no = set(mine, was), shown = PM.picksOver(L(['conv-a', 'conv-b']), mine, L(['conv-a'])), yes = set(shown, stamp());
  ok(code(no) === LS.LIST_CHANGED && yes.ok && same(st.rowsFor('connection', CN)[0].to.map((e) => e.key), ['conv-a', 'conv-d']), 'pressed again, the Save gives the one the person picked here and not the one taken away elsewhere', st.rowsFor('connection', CN)[0].to.map((e) => e.key));
  // the raw API's rows: the tier, the number of calls and the tick for every agent, each as fine as it is set
  const src = /export function rowsOver\(keys, read, mine, now\) (\{[\s\S]*?\n\})\n/.exec(text(APF)), rowsOver = src && new Function('laidOver', 'sameField', `return function (keys, read, mine, now) ${src[1]}`)(LS.laidOver, LS.sameField), r = (key, tier, perDay = null, more = {}) => ({ key, tier, perDay, allWrite: false, onlyWas: false, principal: { id: key }, ...more });
  const got = rowsOver && ((read, mine, now) => rowsOver(['a'], [read], mine ? [mine] : [], now ? [now] : []).map((x) => [x.tier, x.perDay])[0]);
  ok(!!got && same(got(r('a', 'write-auto'), r('a', 'write-auto'), r('a', 'read')), ['read', null]) && same(got(r('a', 'read', 5), r('a', 'read', 9), r('a', 'write-ask', 5)), ['write-ask', 9]) && same(got(r('a', 'read'), r('a', 'write-ask'), r('a', 'read', 7)), ['write-ask', 7]) && same(got(r('a', 'read', 5), r('a', 'write-ask', 9), null), ['write-ask', 9]),
    'the raw API\'s form: a tier lowered elsewhere is lowered in it too, a number changed here beside it stays the person\'s, each value on its own');
  // …and as the form knows them that sent a Save whose answer was lost: a tier raised, and set back since
  const ks = /export function rowsKnown\(read, sent, mine\) (\{[\s\S]*?\n\})\n/.exec(text(APF)), rowsKnown = ks && new Function('sameField', `return function (read, sent, mine) ${ks[1]}`)(LS.sameField), of = (l) => l.map((x) => [x.tier, x.perDay])[0];
  const over = rowsKnown && ((read, sent, mine, now) => of(rowsOver(['a'], rowsKnown(read ? [read] : [], sent.map((x) => [x]), [mine]), [mine], [now])));
  const UP = r('a', 'write-ask', 9), LOW = r('a', 'read'), got2 = over && { back: over(LOW, [UP], LOW, UP), first: of(rowsOver(['a'], [LOW], [LOW], [UP])), untouched: over(LOW, [LOW], LOW, UP), added: over(null, [UP], UP, LOW), addedBack: over(null, [UP], LOW, UP), one: over(r('a', 'read', 5), [r('a', 'write-ask', 5)], r('a', 'write-ask', 5), r('a', 'read', 7)) };
  ok(same(got2, { back: ['read', null], first: ['write-ask', 9], untouched: ['write-ask', 9], added: ['write-ask', 9], addedBack: ['read', null], one: ['write-ask', 7] }), 'a tier and a number raised here, that Save\'s answer lost, both set back since: they are lowered again; held against what was first read they would stay raised; one the person did not touch is as it stands; whoever was added here keeps the tier and the number set here, and each value is taken on its own', got2);
  const lent = new Function('sameField', `return function (read, sent, mine) ${anchored(ks[1], '(of(read, m.key) ? m : none)', 'm', 'an-added-row-is-no-word')}`)(LS.sameField); ok(same(of(rowsOver(['a'], lent([], [[UP]], [UP]), [UP], [LOW])), ['read', null]), 'RED (a row the form was not read with is held for untouched): the tier the person set for somebody they added is gone');
  const tick = rowsOver && rowsOver(['everyone'], [r('everyone', 'read')], [r('everyone', 'write-ask', null, { allWrite: true })], [r('everyone', 'read')]);
  ok(!!tick && tick[0].tier === 'write-ask' && tick[0].allWrite === true, 'the tick «every agent writes» goes with the tier it was set for', tick);
}

console.log('⑦ who sends such a list, and who may write one');
{
  // every page call that saves a whole list of who may, by its address and its body
  const LISTY = /\/api\/connections\/\$\{[^}]*\}\/grant`|\/api\/channels\/api\/\$\{[^}]*\}\/grants`|\/access`|\/exit-access`|\baccessUrl\b|\bwatchersUrl\b|web-logins\/grants'|\/use-grants'|browser\/profiles\/\$\{[^}]*\}`/, SENDS = /\b(?:PUT|PATCH)\b|\bpost\(/, WHO = /\b(?:access|watchers|use|to|grants|except)\b\s*[,:}(]|JSON\.stringify\(out\)/;
  const census = (read = text) => trackedFiles(REPO, 'src/lib', 'src/plugins').filter((f) => /\.js$/.test(f)).flatMap((f) => read(f).split('\n').map((l, i) => ({ f, line: i + 1, l })).filter(({ l }) => LISTY.test(l) && SENDS.test(l) && WHO.test(l.replace(LISTY, '')) && !/^\s*(?:\/\/|\*)/.test(l) ).map((r) => ({ f: r.f, line: r.line, says: /\bbase\b|\brev\b|JSON\.stringify\(out\)/.test(r.l) })));
  const rows = census(), files = [...new Set(rows.map((r) => r.f))].sort();
  ok(rows.length >= 11 && rows.every((r) => r.says), `every form that saves a whole list of who may says what it read (${rows.length} calls in ${files.length} files)`, rows.filter((r) => !r.says));
  const must = ['browser-who-dialog', 'channel-api-dialog', 'channel-filter-editor', 'connections-dialog', 'exit-access-dialog', 'may-use-section', 'new-session-form', 'vault-login-grants', 'vault-use-row'].map((n) => `src/lib/${n}.js`);
  // (a card of For you saves none: its press names whoever asked, and the hub adds that one line: src/server/browser-keeper.js letAsker)
  ok(same(must.filter((f) => !files.includes(f)), []), 'the forms known to do so are all among them', { missing: must.filter((f) => !files.includes(f)), files });
  ok(/if \([^\n]*base[^\n]*\) out\.base = |out = \{[^\n]*\bbase\b|out\.base = /.test(text('src/lib/exit-access-dialog.js')), 'the machine\'s form puts it into the body it sends');
  const planted = census((f) => (f === 'src/lib/may-use-section.js' ? `${text(f)}\nconst bad = (a, access) => fetchJson(\`/api/channels/adapters/\${a.id}/access\`, { method: 'PUT', body: JSON.stringify({ access }) });\n` : text(f))).filter((r) => !r.says);
  ok(planted.length === 1 && planted[0].f === 'src/lib/may-use-section.js', 'CONTROL: a form that saves a whole list and does not say what it read is found', planted);
  // no bearer's door writes such a list: the engine's three refuse an agent by name, the page's routes ask for the person
  const C = text('src/routes/channels.js'), agentDoor = /if \(refuseAgentBearer\(req, res, API_IS_OWNERS\)\) return; const r = await rawApi\(\)\.setTiers\(/;
  ok(agentDoor.test(C) && /const why = WO\.ownerPageWhy\(req\);/.test(text(CNF)) && /'\/api\/vault\/web-logins\/grants', noStoreL\(person\(/.test(text('src/routes/vault.js')), 'the raw API\'s, a connection\'s and a login\'s doors stay the person\'s own');
}
report('test-who-lists-save-over');
