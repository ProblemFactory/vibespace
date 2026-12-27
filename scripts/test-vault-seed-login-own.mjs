#!/usr/bin/env node
// test-vault-seed-login-own.mjs — A TWO-STEP SEED AND A WEBSITE LOGIN AN AGENT STORED STAY ITS CONVERSATION'S WHEN THAT GETS ANOTHER ID (row B-f2ad, 主开发 r16729, lane bl-design).
// Both keep who stored them in a word beside the sealed value: the id the conversation had then. A resume as a copy gives it another one, and the release compared that word with the ids
// the caller has now: its own seed answered `not_granted`, its own login was not filled, and the name was taken. The rule is the one a stored value goes by (row B-c902): what stands under
// an id belongs to the conversation that was called so WHEN IT WAS STORED, by the Task Groups' list of the changes (src/server/stored-by.js, one ask for all three doors).
// THE RIG: one real vault engine a scene, its entries sealed at the suite's clock; the real two-step and login stores, the real grants store in memory, the real Task Groups' store
// behind the list of the changes (conv-1 goes on as conv-2 at T1); no page, no browser, no program. ⑦ calls the real routes' own handlers.
//   ① a seed · ② a login · ③ the time stays while the value changes · ④ a login's two-step code · ⑤ what a person reads · ⑥ not known just now: told of nothing · ⑦ the routes · ⑧ the wiring · ⑨ beside an archived Task Group that leaves the caller out (row B-96a4)
//   A RED CONTROL stands beside each rule, by a changed copy of the line it lives on. Without one, for they only say what a rule's other side is: the way a refusal's sentence reads, the
//   grants' file held, a list that throws or answers short, a job whose conversation runs, what the login route hands over, the wiring. A list that has let its oldest changes go is asked in ③'s table alone (its `lost`; at a door: test-vault-own-after-copy, the same ask). NOT asked here: a row with no time at all.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { useLoginWords } from '../src/lib/use-login-words.js';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), R = (rel) => require(path.join(REPO, rel));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`); } };
const M = mutantCopies('seed-login-own', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
/** a copy of `rel` with one place changed */
const copyOf = (rel, from, to, tag) => M.load(rel, anchored(read(rel), from, to, tag), tag);
const RF = 'src/routes/vault.js', TF = 'src/server/vault-totp.js', LF = 'src/server/browser-logins.js', SF = 'src/server/stored-by.js', BF = 'src/browser-login.js', MF = 'src/task-membership.js';
/** the line that says when a thing was stored (stored-by.js `since`) */
const SINCE = '(Number(row && row.ownedAt) > 0 ? { at: Number(row.ownedAt) } : { at: Number(row && (row.ownedUpTo || row.at)) || Infinity, upTo: true })';
/** …and one of the two stores over a changed copy of the shared ask */
const over = (rel, from, to, tag) => copyOf(rel, "require('./stored-by.js')", `require(${JSON.stringify(M.write(SF, anchored(read(SF), from, to, tag), `${tag}-ask`))})`, tag);
/** …and the logins over a changed copy of the verdict's file */
const overBL = (from, to, tag) => copyOf(LF, "require('../browser-login.js')", `require(${JSON.stringify(M.write(BF, anchored(read(BF), from, to, tag), `${tag}-bl`))})`, tag);
const VE = R('src/server/vault-engine.js'), VT = R(TF), LG = R(LF), BL = R('src/browser-login.js'), T = R('src/totp.js'), GS = R('src/server/grants-store.js'), HOLD = R('src/server/groups-hold.js'), { TaskGroupManager } = R('src/task-groups.js');

const ROOT = scratchDir('seed-login-own'), T0 = Date.parse('2026-10-20T12:00:05Z'), T1 = T0 + 3600e3, LATE = T1 + 5000;
const SITE = 'https://shop.example.test', SSO = 'https://sso.example.test', LOCAL = 'http://localhost:3000';
const PW = 'made-up-second-1', PW1 = 'Made!up-first-9', PW2 = 'Made!up-other-9', SEED = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';   // all made up here
let n = 0;
/** the Task Groups' store over a list of changes ([from, to, at, until?]), asked as the hub asks it */
function namesOf(...moves) {
  const later = {}; for (const [from, to, ...t] of moves) (later[`claude:${from}`] = later[`claude:${from}`] || []).push([`claude:${to}`, ...t]);
  const dir = path.join(ROOT, 'n' + (++n)); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'task-groups.json'), JSON.stringify({ version: 1, tasks: {}, later }));
  const tasks = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
  return HOLD.namesOver({ getTasks: () => tasks }).owners;
}
const T3 = LATE + 5000, moved = namesOf(['conv-1', 'conv-2', T1]), twice = namesOf(['conv-1', 'conv-2', T1], ['conv-1', 'conv-3', T3]), learned = namesOf(['conv-1', 'conv-2', T1, T1 + 100]), held = () => null;

/** one vault with both stores over it; `H.names` = the list they ask, `H.clock` = the time, `H.called` = what the Task Groups are called */
async function hub({ TT = VT, LL = LG } = {}) {
  const dir = path.join(ROOT, 'v' + (++n)); fs.mkdirSync(dir, { recursive: true });
  const H = { clock: T0, names: moved, dir, called: {} }, grants = GS.create({ memory: true });
  H.v = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, now: () => H.clock, register: false, bcast() { } });
  await H.v.setup(PW);
  const on = (Tm, Lm) => { const o = {}; o.totp = Tm.create({ dataDir: dir, vault: H.v, now: () => H.clock, namesNow: (l) => H.names(l) }); o.logins = Lm.create({ vault: H.v, grants: () => grants, totpCode: (name, q) => o.totp.codeForLogin(name, q), now: () => H.clock, groupNameOf: (id) => H.called[id] || null, namesNow: (l) => H.names(l) }); return o; };
  Object.assign(H, on(TT, LL), { on, grants });
  H.at = (t) => { H.clock = t; return H; };
  H.box = (name) => H.v.secretNames().find((s) => s.name === name) || null;
  return H;
}
/** a login's permission row that this release cannot read, as the real store hands it on from its file («judged as it is»: the model refuses it by name): from now on those of `users` on that site, none = no more */
const BAD = path.join(ROOT, 'bad-rows'); fs.mkdirSync(BAD, { recursive: true }); fs.writeFileSync(path.join(BAD, 'grants.json'), JSON.stringify({ v: 1, rows: ['ann', 'ben', 'mia'].flatMap((u) => [SITE, SSO].map((o) => ({ door: 'browser-login', resource: `${o}#${u}`, to: 'everyone' }))) }));
const BADROWS = GS.create({ dataDir: BAD }), unreadRow = (H, origin = '', ...users) => { const own = H.ownRowsFor || (H.ownRowsFor = H.grants.rowsFor), of = users.map((u) => `${origin}#${u}`); H.grants.rowsFor = (door, r) => (of.includes(r) ? BADROWS.rowsFor(door, r) : own(door, r)); };
/** a caller as the doors hand it (src/server/mounts-plugins-wiring.js sessionCallerOf); `conv: null` = a fork that waits, which shows its source's id */
const who = (id, more = {}) => ({ conversationId: id, groups: [], live: true, run: 'r'.repeat(24), scope: `sess-${id}`, conv: id, ...more });
const codeOf = (H, id, name = 's1', S = H) => { H.clock += 61e3; const r = S.totp.use(typeof id === 'string' ? who(id) : id, name); return r.ok ? 'code' : r.code; };
const seed = (H, name, id, S = H) => S.totp.agentAdd({ seed: SEED, name }, { owner: id, actor: id });
const login = (H, id, user, more = {}, S = H) => S.logins.addAgent({ origin: SITE, username: user, password: PW1, ...more }, { owner: id, actor: id, ids: [id, `sess-${id}`], conv: id });
/** …and as the browser's fill hands it (src/routes/browser.js fill-vault) */
const asks = (id) => ({ facts: { conversationKeys: [id, `webui:sess-${id}`], groupIds: [] }, conv: id, actor: id, owners: [id, `sess-${id}`] });
const WAITS = { facts: { conversationKeys: ['webui:sess-f'], groupIds: [] }, conv: 'sess-f', actor: 'f', owners: ['sess-f'] };
const fill = (H, id, spec, more = {}, S = H) => S.logins.resolveFill({ tabOrigin: SITE, spec, ...(typeof id === 'string' ? asks(id) : id), ...more });
const said = (r) => (r.ok ? (r.value === undefined ? 'may' : r.value) : r.code);
const ALICE = 'shop.example.test#alice/password', EACH = ['conv-2', 'conv-1', 'conv-7'];

console.log('① A SEED');
{
  const H = await hub(); seed(H, 's1', 'conv-1'); H.at(LATE); seed(H, 's2', 'conv-1');
  const row = async (o = {}) => { const S = H.on(o.TT || VT, LG); return [...EACH.map((id) => codeOf(H, id, 's1', S)), codeOf(H, who('conv-2', { conv: null }), 's1', S), codeOf(H, 'conv-2', 's2', S)].join(' / '); };
  const g = await row(), NOW = 'code / code / not_granted / not_granted / not_granted';
  ok(g === NOW, 'what conv-1 added is conv-2\'s, for conv-1 goes on as conv-2: its code with no grant; the old id opened again has it still; not another conversation, not a fork that shows its source\'s id; what the old id adds after the change is its own', g);
  const red = await row({ TT: copyOf(TF, "const whoseOf = (entry, caller) => { const s = rowOf(entry); return stored.reader([s], caller)(s); };", "const whoseOf = () => '';", 'seed-present-id') });
  ok(red === 'not_granted / code / not_granted / not_granted / not_granted', 'RED, the present id alone (the release): the conversation is refused its own seed', red);
  const time = await row({ TT: over(TF, SINCE, '({ at: 0 })', 'seed-no-time') });
  ok(time === 'code / code / not_granted / not_granted / code', 'RED, the time not asked: it has the code of a seed another conversation added', time);
  const borrow = await row({ TT: copyOf(TF, 'conv = caller ? (caller.conv !== undefined ? caller.conv : caller.conversationId) : null;', 'conv = caller ? caller.conversationId : null;', 'seed-borrowed-id') });
  ok(borrow === 'code / code / not_granted / code / not_granted', 'RED, the borrowed id asked: a waiting fork has its source\'s seed', borrow);
  H.names = learned; const ln = EACH.map((id) => codeOf(H, id)).join(' / ');
  ok(ln === 'owner_not_shown / code / not_granted', 'a change that was learned from the records shows nothing: refused by its own name, never «not granted»; to another conversation it is another\'s', ln);
  const trusts = EACH.map((id) => codeOf(H, id, 's1', H.on(over(TF, "return n.lost || n.maybe.some((id) => mine.includes(id)) ? 'unshown' : '';", "return n.maybe.some((id) => mine.includes(id)) ? 'own' : '';", 'seed-learned'), LG))).join(' / ');
  ok(trusts === 'code / code / not_granted', 'RED, a learned change taken as one that was heard: it has the code', trusts);
  // the grants that cannot be read are another matter: its own seed needs none; what is not its own for sure may stand on one of them, so that is what it is told
  const GF = path.join(H.dir, 'vault-grants.json'); fs.rmSync(GF, { force: true }); fs.mkdirSync(GF); const S = H.on(VT, LG), un = [codeOf(H, 'conv-2', 's1', S)]; H.names = held; un.push(codeOf(H, 'conv-2', 's1', S)); H.names = moved; un.push(codeOf(H, 'conv-2', 's1', S)); H.v.close();
  ok(un.join() === 'vault_grants_unread,vault_grants_unread,code', 'the grants\' file held: its own is answered; one that is not shown to be, or not known just now, is refused as what a grant may open', un);
}

console.log('② A LOGIN');
{
  const H = await hub(); login(H, 'conv-1', 'alice'); H.logins.addOwn({ origin: SITE, username: 'carol', password: PW2 }, { who: 'owner' }); login(H, 'conv-1', 'dev', { origin: LOCAL }); H.at(LATE); login(H, 'conv-1', 'bob');
  const local = (S, spec = 'localhost:3000#dev/password') => { const r = fill(H, 'conv-2', spec, { tabOrigin: '', skipOrigin: true, checkOnly: true }, S); return r.ok ? `may, ${r.origin}` : `${r.code}, ${(/ on (\S+?):? /.exec(r.error) || [])[1]}`; };
  const row = (LL = LG) => { const S = H.on(VT, LL); return [...EACH.map((id) => said(fill(H, id, ALICE, {}, S))), said(fill(H, WAITS, ALICE, {}, S)), said(fill(H, 'conv-2', 'shop.example.test#bob/password', {}, S)), said(fill(H, 'conv-2', 'shop.example.test/password', {}, S)), local(S)].join(' / '); };
  const NG = 'login_not_granted', g = row();
  ok(g === `${PW1} / ${PW1} / ${NG} / ${NG} / ${NG} / ${PW1} / may, ${LOCAL}`, 'the login conv-1 stored is typed for conv-2 with no grant, by its name, by the site alone and on this machine\'s own site; for the old id as before; not for another conversation, nor a waiting fork; what the old id stored after the change is not conv-2\'s', g);
  const red = row(copyOf(LF, 'whose = stored.reader(allEntries, callerIs);', "whose = () => '';", 'login-present-id'));
  ok(red === `${NG} / ${PW1} / ${NG} / ${NG} / ${NG} / ${NG} / ${NG}, https://localhost:3000`, 'RED, the present id alone (the release): its own login is not filled anywhere', red);
  const time = row(over(LF, SINCE, '({ at: 0 })', 'login-no-time'));
  ok(time.split(' / ')[4] === PW1, 'RED, the time not asked: a login another conversation stored is typed', time);
  const asIs = row(copyOf(LF, "convs: conv && ((facts && facts.conversationKeys) || []).map(String).includes(str(conv)) ? [str(conv)] : [] }", "convs: ['conv-2'] }", 'login-fork'));
  ok(asIs.split(' / ')[3] === PW1, 'RED, a fork that waits asks as its source: the login is typed', asIs);
  H.names = learned; const uses = () => H.v.usesOf('conv-2').length, u1 = uses(), r = fill(H, 'conv-2', ALICE), u2 = uses(), site = fill(H, 'conv-2', 'shop.example.test/password');
  const ln = [said(r), said(site), said(fill(H, 'conv-7', ALICE)), local(H)];
  ok(ln.join() === `owner_not_shown,owner_not_shown,${NG},owner_not_shown, ${LOCAL}` && /cannot tell that this conversation stored the login for alice on https:\/\/shop\.example\.test/.test(r.error) && /ask the user/.test(r.error) && !/not granted|may not use/.test(r.error) && !/alice|bob/.test(site.error), 'a change learned from the records: refused by its own name with the way on, and asked for by the site alone no account is named', { ln, r, site });
  const JOB = { facts: { conversationKeys: ['conv-2'], groupIds: [] }, conv: 'conv-2', actor: null, owners: ['conv-2'] }; H.names = moved; const job = said(fill(H, JOB, ALICE)); H.names = learned;
  ok(job === PW1, 'a background job asks as the conversation it belongs to, which has no window of its own there: filled', job);
  const gone = row(copyOf(LF, ": w === 'unshown' ? w : '';", ": '';", 'login-local-unsaid')).split(' / ')[6];
  ok(gone === `${NG}, https://localhost:3000`, 'RED, only what is its own picks this machine\'s site: the refusal is of an address nothing stands for, and says «not granted»', gone);
  // one not known just now picks no site at all: the site its refusal names would tell that a login stands there
  H.names = held; const LIES = ": w === 'unshown' ? w : '';", dk = ['localhost:3000#dev/password', 'localhost:3000#nobody/password'].map((x) => local(H, x)), dr = local(H.on(VT, copyOf(LF, LIES, ": w ? 'unshown' : '';", 'local-tells')));
  ok(dk.every((x) => x === 'owner_unread, https://localhost:3000') && dr === `owner_unread, ${LOCAL}`, 'the list held: the refusal names the site as it was asked for, whether a login stands on this machine\'s own or not (RED: it tells)', { dk, dr });
  H.names = learned;
  // …and one not shown takes the site from no login that the conversation may use on another port there, where no port is asked for; where one is, a login on another port is no answer
  H.logins.addOwn({ origin: 'http://localhost:4000', username: 'dev4', password: PW2 }, { who: 'owner' }); H.logins.grant('web-login:http://localhost:4000#dev4', 'this-account', 'session:conv-2');
  const DEV4 = 'localhost#dev4/password', p4 = local(H, DEV4), p4r = local(H.on(VT, copyOf(LF, "those('may').length ? those('may') : those('unshown');", "[...those('unshown'), ...those('may')];", 'local-unshown-first')), DEV4);
  ok(p4 === 'may, http://localhost:4000' && p4r === `${NG}, ${LOCAL}`, 'one that is not shown to be its own stands in the way of none it may use (RED: it does)', { p4, p4r });
  const p5 = local(H), p5r = local(H.on(VT, copyOf(LF, 'httpLocal === `http://${localHost}` && ', '', 'local-any-port')));
  ok(p5 === `owner_not_shown, ${LOCAL}` && p5r === `${NG}, https://localhost:3000`, '…and with the port asked for, one it may use on another port does not hide that it is not shown (RED: it does, and the refusal names an address nothing stands for)', { p5, p5r });
  // two of one site that are its own now, asked for by the site alone: neither is picked for it; the original has one of them
  { const K = await hub(); login(K, 'conv-1', 'alice'); K.at(LATE); login(K, 'conv-2', 'amy', { password: PW2 }); const bare = (id, S = K) => fill(K, id, 'shop.example.test/password', {}, S), a = bare('conv-2'), b = [said(a), said(bare('conv-1')), said(bare('conv-7'))].join(' / ');
    const br = said(bare('conv-2', K.on(VT, copyOf(LF, 'whose = stored.reader(allEntries, callerIs);', "whose = () => '';", 'two-present-id'))));
    ok(b === `login_ambiguous / ${PW1} / ${NG}` && /2 logins match .*\(alice, amy\)/.test(a.error) && br === PW2, 'two of one site, stored before and after its id changed: both are its own, so the site alone picks neither and both are named; its original has the one of before alone (RED, the present id alone: the later one is typed)', { b, error: a.error, br }); K.v.close(); }
  // …and where it may use none of them, the refusal told is the one that can be helped, whichever login comes first
  { const K = await hub(); login(K, 'conv-7', 'abel'); login(K, 'conv-1', 'alice'); K.at(LATE); K.names = learned; const bare = (S = K) => said(fill(K, 'conv-2', 'shop.example.test/password', {}, S)), g2 = bare(), r2 = bare(K.on(VT, overBL("of('groups_unreadable') || of('unknown_shape') || denied.find((d) => d.said) || denied[0]", 'denied[0]', 'first-refusal')));
    ok(g2 === 'owner_not_shown' && r2 === NG, 'another conversation\'s login and one not shown to be its own, on one site: told that it is not shown, which the person can help (RED, the first one\'s refusal: «not granted»)', { g2, r2 }); K.v.close(); }
  H.names = held; const u0 = uses(); const hl = said(fill(H, 'conv-2', ALICE)), h1 = uses(); fill(H, 'conv-2', ALICE); ok(u2 === u1 + 1 && hl === 'owner_unread' && h1 === u0 + 1 && uses() === h1, 'one not shown leaves its line among the uses, as any refusal does; one not known just now leaves one, however often it is tried (⑨: until when)', { u1, u2, u0, hl, h1, after: uses() });
  H.v.close();
}

console.log('③ THE TIME STAYS WHILE THE VALUE CHANGES');
{
  const again = async (LL) => { const H = await hub({ LL }); login(H, 'conv-1', 'alice'); H.at(T0 + 1000); const g = fill(H, 'conv-1', ALICE, { generate: true }); H.at(LATE); const c = H.logins.addOwn({ origin: SITE, username: 'alice', password: PW2, expect: 'update' }, { who: 'owner' });
    const b = H.box(`web-login:${SITE}#alice`), out = `${g.ok && c.ok} / ${b.owner} / ${b.at === LATE} / ${b.ownedAt === T0} / ${said(fill(H, 'conv-2', ALICE))}`; H.v.close(); return out; };
  const g = await again(LG), red = await again(copyOf(LF, '      ...(!effOwner ? {} : owner !== undefined ? { ownedAt: now() } : stored.keptSince(prevMeta)),\n', '', 'login-time-lost'));
  ok(g === `true / conv-1 / true / true / ${PW2}`, 'a password the agent changed and then the person, after the id did: the login says still who stored it and when, and is its conversation\'s', g);
  ok(red === 'true / conv-1 / true / false / owner_not_shown', 'RED, the last sealing taken for it: the conversation loses its login by a changed password', red);
  // another conversation that uses it by the person's grant changes its password: whose it is, and since when, stays as it was
  const lent = async (LL) => { const H = await hub({ LL }); login(H, 'conv-1', 'alice'); H.logins.grant(`web-login:${SITE}#alice`, 'this-account', 'session:conv-7'); H.at(T0 + 1000); const r = fill(H, 'conv-7', ALICE, { generate: true }), b = H.box(`web-login:${SITE}#alice`), c = H.logins.confirmOwn(`web-login:${SITE}#alice`, { who: 'owner' }); H.at(LATE);
    const out = `${r.ok && c.ok && r.value !== PW1} / ${b.owner} / ${b.ownedAt === T0} / ${fill(H, 'conv-2', ALICE).value === r.value}`; H.v.close(); return out; };
  const le = await lent(LG), lr = await lent(copyOf(LF, "actor: actor || (v.entry && v.entry.actor) || conv,\n          });   // (whose", "actor: actor || (v.entry && v.entry.actor) || conv, owner: conv,\n          });   // (whose", 'lent-taken'));
  ok(le === 'true / conv-1 / true / true' && lr === 'true / conv-7 / false / false', 'a password changed by a conversation the person let use the login: it is still the one\'s that stored it, since then, and is typed for it (RED: the login goes to the borrower)', { le, lr });
  // one from before this was kept says only when it was last sealed: the latest it can have been stored; the next write keeps that time where it settles whose the login is
  const H = await hub(), raw = (user) => H.v.secretPut(`web-login:${SITE}#${user}`, BL.textOf(BL.newRecord({ origin: SITE, username: user, password: PW1, source: 'agent-typed', now: H.clock, rev: 1 })), { kind: 'agent-typed', owner: 'conv-1', rev: 1 });
  raw('alice'); raw('cleo'); raw('cora'); H.at(LATE); raw('bob'); const first = [said(fill(H, 'conv-2', ALICE)), said(fill(H, 'conv-2', 'shop.example.test#bob/password'))];
  const c = H.logins.addOwn({ origin: SITE, username: 'alice', password: PW2, expect: 'update' }, { who: 'owner' }), b = H.box(`web-login:${SITE}#alice`);
  ok(first.join() === `${PW1},owner_not_shown` && c.ok && b.ownedAt === T0 && said(fill(H, 'conv-2', ALICE)) === PW2, 'one from before: sealed before the change it is the conversation\'s, and a person\'s new password keeps that; sealed anew after it, nothing shows whose it is', { first, at: b.ownedAt });
  // …typed while the list cannot be asked: the earlier sealing stays beside it as the bound it is, and settles whose the login is as soon as the list is read
  const typed = (user, names, S = H) => { H.names = names; const r = S.logins.addOwn({ origin: SITE, username: user, password: PW2, expect: 'update' }, { who: 'owner' }), x = H.box(`web-login:${SITE}#${user}`); H.names = moved; return `${r.ok}, ${x.ownedAt === T0 ? 'its time' : x.ownedAt || 'no time'}, ${x.ownedUpTo === T0 ? 'its bound' : x.ownedUpTo || 'no bound'}, ${said(fill(H, 'conv-2', `shop.example.test#${user}/password`))}`; };
  const kb = [typed('cleo', held), typed('cleo', held), typed('cleo', moved)].join(' / '), kr = typed('cora', held, H.on(VT, over(LF, ': { ownedUpTo: s.at }; }', ': {}; }', 'bound-lost')));
  ok(kb === `true, no time, its bound, ${PW2} / true, no time, its bound, ${PW2} / true, its time, no bound, ${PW2}` && kr === 'true, no time, no bound, owner_not_shown', 'a new password typed while the list cannot be asked costs a login from before nothing: the earlier sealing is kept, as a bound, and the next one with the list read writes it as the time (RED: the new sealing takes its place, and the conversation loses its login)', { kb, kr });
  // …the old id opened again went on as a third one after that sealing: by the sealing alone the login is that one's, whoever stored it
  H.at(T3 + 1000); H.names = twice; const BOB = 'shop.example.test#bob/password', whom = (S = H) => ['conv-1', 'conv-2', 'conv-3', 'conv-7'].map((id) => said(fill(H, id, BOB, {}, S))).join(' / '), NS = 'owner_not_shown', wh = whom(), wr = whom(H.on(VT, over(LF, ', upTo: true }', ' }', 'login-by-sealing')));
  ok(wh === `${PW1} / ${NS} / ${NS} / login_not_granted` && wr === `${PW1} / login_not_granted / ${PW1} / login_not_granted`, 'sealed anew between two changes of its id: the one before that sealing or the one after may have stored it, so neither has it, by that name (RED, the last sealing taken for the storing: the third conversation has the second\'s login)', { wh, wr });
  const next = (user, S = H) => { S.logins.addOwn({ origin: SITE, username: user, password: PW2, expect: 'update' }, { who: 'owner' }); return `${H.box(`web-login:${SITE}#${user}`).ownedAt || 'no time'}, ${said(fill(H, 'conv-3', `shop.example.test#${user}/password`))}`; };
  raw('bea'); H.names = namesOf(['conv-1', 'conv-2', T1], ['conv-1', 'conv-3', T3 + 5000]); const nx = next('bob'), nr = next('bea', H.on(VT, over(LF, '!s.upTo || shown(row) ? { ownedAt', 'true ? { ownedAt', 'login-time-guessed')));
  ok(nx === `no time, ${NS}` && nr === `${T3 + 1000}, ${PW2}`, 'and a new password on it settles nothing: no time is written for it (RED: that sealing is written as the storing, and the third conversation has it)', { nx, nr });
  H.v.close();
  // the rule itself, over every list of three changes among three names, and every last time: shown only where it can be no other name
  const P = R(MF), IDS = ['a', 'b', 'c'].map((x) => `claude:${x}`), STEPS = [null, ...IDS.flatMap((f) => IDS.filter((t) => t !== f).map((t) => [f, t]))], ME = IDS[0];
  const mapOf = (l) => { const map = {}; for (const [f, e] of l) (map[f] = map[f] || []).push(e); return map; };
  /** what a thing kept under `name` at `t` can be called now, by lines of its own: a change that was heard ([to, at]) took it along, the first one from `t` on; one learned from the records ([to, at,
   *  until]) may have come at any time between, before that one, and may not have taken it along at all */
  const walk = (map, name, t, used = []) => {
    const left = (map[name] || []).filter((e) => !used.includes(e)), next = left.filter((e) => e.length === 2 && e[1] >= t).sort((x, y) => x[1] - y[1])[0], out = new Set(next ? walk(map, next[0], next[1], [...used, next]) : [name]);
    for (const e of left) for (let u = e[1]; e.length === 3 && u <= e[2]; u += 5) if (u >= t && !(next && next[1] < u)) for (const to of walk(map, e[0], u, [...used, e])) out.add(to);
    return out;
  };
  /** `kind` 'heard' · 'learned': each of the changes in turn was learned · 'dropped': the earliest is no longer in the list, which says until when one may be missing. What can be is asked of the WHOLE list */
  const table = (Q, kind) => {
    let asked = 0, wrong = 0, blind = 0, shown = 0; const learnt = ([f, [to, at]]) => [f, [to, at, at + 15]];
    for (const x of STEPS) for (const y of STEPS) for (const z of STEPS) {
      const l = [x, y, z].map((m, i) => m && [m[0], [m[1], 10 * (i + 1)]]).filter(Boolean), lists = kind === 'heard' ? [[l, l, 0]] : kind === 'learned' ? l.map((_, k) => l.map((m, i) => (i === k ? learnt(m) : m))).map((w) => [w, w, 0]) : l.length ? [[l, l.slice(1), l[0][1][1]], [[learnt(l[0]), ...l.slice(1)], l.slice(1), l[0][1][1] + 15]] : [];
      for (const [whole, kept, gone] of lists) for (const by of kind === 'heard' ? [5, 10, 15, 20, 25, 30, 35] : [5, 15, 25, 35]) {
        const all = mapOf(whole), map = { ...mapOf(kept), ...(gone ? { '(gone)': gone } : {}) }, at = walk(all, ME, by), can = new Set(); for (let t = 0; t <= by; t += 5) for (const w of walk(all, ME, t)) can.add(w);
        const d = Q.laterDoubtBy(map, ME, by), e = Q.laterDoubt(map, ME, by), name = Q.laterName(map, ME, by), good = (r, of) => (r === null ? of.size === 1 && of.has(name) : r.lost || [...of].every((w) => r.maybe.includes(w)));
        asked++; if (!good(d, can) || !good(e, at)) wrong++;
        if (d === null || e === null) shown++;
        if (kind === 'heard') { if ((d === null) !== !(all[ME] || []).some((m) => m[1] < by) || (d && d.maybe.some((w) => !can.has(w)))) wrong++; if (can.size > 1 && e === null) blind++; }
      }
    }
    return { asked, wrong, blind, shown };
  };
  const th = table(P, 'heard'), tl = table(P, 'learned'), td = table(P, 'dropped');
  ok(th.asked === 2401 && th.wrong === 0 && th.blind > 0, 'kept at a time nobody wrote down: every name it can be is said, and no other; and where one name is shown, it can be no other (RED, asked as if kept at that last time: a name is shown where it can be another)', th);
  const RT = (from, to, tag) => copyOf(MF, from, to, tag), tlr = table(RT('if (next.some((x) => x[2])) learned = true;', '', 'learned-as-heard'), 'learned'), tdr = table(RT('lost = from <= laterGone(map) && laterGone(map) > 0; let learned', 'lost = false; let learned', 'dropped-unsaid'), 'dropped');
  ok(tl.asked === 3528 && tl.wrong === 0 && tl.shown > 0 && tlr.wrong > 0, '…one of the changes learned from the records, which may have come at any time in between, or not have taken the thing along: every name it can be is said, and one is shown only where it can be no other (RED, taken as one that was heard: a name is shown where it can be another)', { tl, tlr });
  const ALONG = " if (x[2]) for (const y of laterOf(map, x[0])) if (!y[2] && y[1] >= x[1] && y[1] < x[2]) todo.push([x[0], y[1] + 1]);", tlb = table(RT(ALONG, '', 'learned-at-its-earliest'), 'learned');
  ok(tlb.asked === 3528 && tlb.wrong > 0, 'RED, a learned change followed from the earliest time it can have come alone: a name that it reaches by a later one is left out', tlb);
  ok(td.asked === 2736 && td.wrong === 0 && td.shown > 0 && tdr.wrong > 0, '…and the earliest of them no longer in the list: a name is shown only where the whole list says that one and no other (RED, the list does not say that one may be missing: another\'s name is shown)', { td, tdr });
}

console.log('④ THE TWO-STEP CODE OF A LOGIN');
{
  const DANA = 'shop.example.test#dana/otp', H = await hub(); seed(H, 's1', 'conv-1'); login(H, 'conv-1', 'dana', { totpName: 's1' });
  H.at(LATE); seed(H, 's2', 'conv-1'); H.v.secretPut('totp:pers', JSON.stringify(T.valueOf({ seed: SEED }, { now: H.clock, source: 'manual' }).value), { kind: 'manual' });
  const otp = (id = 'conv-2', S = H) => { H.clock += 61e3; const p = fill(H, id, DANA, { checkOnly: true }, S), r = fill(H, id, DANA, {}, S); return `${p.ok ? 'may' : p.code}, ${r.ok ? (/^\d{6}$/.test(r.value) ? 'typed' : '?') : r.code}`; };
  const g = [otp(), otp('conv-1'), otp('conv-7')].join(' / ');
  ok(g === 'may, typed / may, typed / login_not_granted, login_not_granted', 'a login and its code, both stored before the change: typed for the conversation by its new id', g);
  // …and for another conversation the person let use that login: the grant covers its code, whose seed the first one added
  H.logins.grant(`web-login:${SITE}#dana`, 'this-account', 'session:conv-7'); const l7 = otp('conv-7'), l7r = otp('conv-7', H.on(VT, copyOf(LF, 'const own = v.own === true || !!(v.entry && v.entry.owner && callerIs.ids.includes(v.entry.owner));', 'const own = true;', 'lent-code-shut')));
  ok(l7 === 'may, typed' && l7r === 'login_no_otp, login_no_otp', 'a login the person let another conversation use, paired with a seed the first one added: its code is typed there too (RED, the seed asked for as that conversation\'s own: no code)', { l7, l7r });
  // whose the CODE is counts too: a person pairs the login with a seed the old id added later
  const bind = (name) => H.logins.bindTotp(`web-login:${SITE}#dana`, name, { who: 'owner' }).ok, b2 = bind('s2'), later = otp(), lone = otp('conv-2', H.on(copyOf(TF, 'if (Array.isArray(owners)) {', 'if (false) {', 'code-any'), LG));
  ok(b2 && later === 'login_no_otp, login_no_otp' && lone === 'login_no_otp, typed', 'its login paired with a seed another conversation added: no code (RED, the code\'s own store does not ask whose it is: typed)', { later, lone });
  // …and a login the person GRANTED it covers the code the person paired, also where it stored the login itself
  bind('pers'); const own = otp(); const gr = H.logins.grant(`web-login:${SITE}#dana`, 'this-account', 'session:conv-2'), granted = otp(), narrow = otp('conv-2', H.on(VT, copyOf(LF, 'const own = v.own === true || !!(v.entry && v.entry.owner && callerIs.ids.includes(v.entry.owner));', 'const own = whose(v.entry) === \'own\';', 'own-hides-the-grant')));
  ok(gr.ok && own === 'login_no_otp, login_no_otp' && granted === 'may, typed' && narrow === 'login_no_otp, login_no_otp', 'a code the person paired stays the person\'s until they let this conversation use the login (RED: that grant is not seen where the conversation stored the login)', { own, granted, narrow });
  // …which is so of a login stored under an id it had before alone, as the release had it: under the id it has, the code is its own or stays shut
  login(H, 'conv-2', 'gil'); H.logins.bindTotp(`web-login:${SITE}#gil`, 'pers', { who: 'owner' }); H.logins.grant(`web-login:${SITE}#gil`, 'this-account', 'session:conv-2'); const GIL = 'shop.example.test#gil/otp', two = (S) => { H.clock += 61e3; return [said(fill(H, 'conv-2', GIL, { checkOnly: true }, S)), fill(H, 'conv-2', GIL, {}, S).ok].join(); };
  const gl = two(H), glr = two(H.on(VT, copyOf(LF, ' || !!(v.entry && v.entry.owner && callerIs.ids.includes(v.entry.owner));', ';', 'own-now-by-grant')));
  ok(gl === 'login_no_otp,false' && glr === 'may,true', 'a login stored under the id the conversation has, granted too: a code the person paired stays shut, as before (RED: the grant opens it)', { gl, glr });
  // the code alone not shown: the login is its own by the id it has
  login(H, 'conv-2', 'erin', { totpName: 's1' }); H.names = learned; const E = 'shop.example.test#erin/otp', e = [fill(H, 'conv-2', E, { checkOnly: true }), fill(H, 'conv-2', E)]; H.names = held; const eh = [fill(H, 'conv-2', E, { checkOnly: true }), fill(H, 'conv-2', E)];
  ok(e.every((r) => r.code === 'owner_not_shown' && /added s1, the two-step code paired with the login for erin/.test(r.error) && /vibespace-vault totp s1 then answers it/.test(r.error)) && eh.every((r) => r.code === 'owner_unread' && /two-step code/.test(r.error)), 'where the code alone is not shown to be its own, or not known just now, that is what is said, before the fill and at it', { e: e.map(said), eh: eh.map(said) });
  // which seed a new login may be paired with
  const pair = (id, user, names, S = H) => { H.names = names; const r = login(H, id, user, { totpName: 's1' }, S); return `${r.ok ? 'saved' : r.code}, ${H.box(`web-login:${SITE}#${user}`) ? 'there' : 'none'}`; };
  const p = [pair('conv-2', 'p1', moved), pair('conv-7', 'p2', moved), pair('conv-2', 'p3', learned), pair('conv-2', 'p4', held), pair('conv-1', 'p5', held)].join(' / ');
  ok(p === 'saved, there / bad_totp, none / owner_not_shown, none / owner_unread, none / saved, there', 'a new login is paired with a seed the conversation added under its earlier id; not with another\'s; not shown, or not known just now, is said so and nothing is saved', p);
  const pr = pair('conv-2', 'p6', moved, H.on(VT, copyOf(LF, "const w = stored.reader([t], { ids, convs: [conv] })(t || null);", "const w = t && t.owner === str(owner) ? 'own' : '';", 'pair-present-id')));
  ok(pr === 'bad_totp, none', 'RED, the present id alone: refused as another\'s', pr);
  H.v.close();
}

console.log('⑤ WHAT A PERSON READS');
{
  const H = await hub(); login(H, 'conv-1', 'alice'); login(H, 'sess-9', 'nina'); H.at(LATE); login(H, 'conv-2', 'ann', { origin: SSO });
  const may = (keys, S = H) => S.logins.mayUseFor({ conversationKeys: keys, groupIds: [] }).filter((x) => x.ok && x.via === 'own').map((x) => x.detail.user).sort().join();
  const l = [may(['conv-2', 'webui:sess-2']), may(['conv-1']), may(['conv-7']), may(['conv-8', 'webui:sess-9'])]; H.names = learned; l.push(may(['conv-2'])); H.names = moved;
  ok(l.join(' / ') === 'alice,ann / alice /  / nina / ann', '«What it may use» lists what the conversation stored under every id it had, and before it had one; what is not shown to be its own is not listed as such', l);
  H.names = learned; const lr = [may(['conv-2'], H.on(VT, copyOf(LF, "if (e.owner && whose(e) === 'own') { out.push(", 'if (e.owner && whose(e)) { out.push(', 'list-unshown')))]; H.names = moved; lr.push(may(['conv-2', 'webui:sess-2'], H.on(VT, copyOf(LF, 'convs: keys.filter((k) => !/^webui:/.test(k)) });', 'convs: [] });', 'list-present-id'))));
  ok(lr.join(' / ') === 'alice,ann / ann', 'RED, what only may be its own is listed; and the present id alone asked: what it stored before is missing', lr);
  const asked = (S = H, user = 'alice', live = []) => S.logins.siteWordsFor(`web-login:${SITE}#${user}`, SSO, { subjects: { sessions: [['conv-2', 'Lane X'], ...live].map(([id, name]) => ({ subject: `session:${id}`, name, webuiId: `sess-${id}` })), groups: [] } }), words = (S = H) => { const w = asked(S); return `${w.widens.owner}, ${w.widens.ownerName || 'no name'}`; };
  const wd = words(), wr = words(H.on(VT, copyOf(LF, '= stored.opensTo(metaOf(name));', '= [(metaOf(name) || {}).owner];', 'words-old-id')));
  ok(wd === 'conv-2, Lane X' && wr === 'conv-1, no name', 'before a site is added, the conversation that stored the login is named by what it is called now (RED: by an id nobody has, with no name)', { wd, wr });
  // both use it, the copy and the conversation that stored it, opened again, so the sentence before the press names both; a login stored since names the one
  const line = (w) => useLoginWords(w, { site: SSO, login: 'x', t: (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]) }).slice(-1)[0].replace(/^.* by: /, ''), SAVED = 'the conversation that saved it (Lane X)', OF = 'the earlier conversation that one goes back to';
  login(H, 'conv-2', 'una'); const ws = [asked(), asked(H, 'alice', [['conv-1', 'Lane W']]), asked(H, 'una')].map(line), wo = line(asked(H.on(VT, over(LF, '[...new Set([calledNow(row), String(row.owner)])]', '[calledNow(row)]', 'original-unsaid'))));
  ok(JSON.stringify(ws) === JSON.stringify([`${SAVED}, ${OF}, if you open it again (conv-1).`, `${SAVED}, ${OF} (Lane W).`, `${SAVED}.`]) && wo === `${SAVED}.`, '…and with it the conversation that stored it, which fills it too: said as one the person may open again, by its name where it runs; not of a login stored since (RED: only the copy is named)', { ws, wo });
  const wx = [held, learned, () => { throw new Error('held'); }].map((names) => { H.names = names; return words(); }); H.names = moved;
  ok(wx.every((x) => x === 'conv-1, no name'), '…and by the id it stands under where that is not known just now, not shown, or the ask fails: the words are given all the same', wx);
  // a copy that was copied in its turn: the newer one has it, and the one that stored it; the one in between has what it stored itself, and what is said before the press names no «original» of it
  H.names = namesOf(['conv-1', 'conv-2', T1], ['conv-2', 'conv-3', T1 + 2000]); const chain = [...['conv-1', 'conv-2', 'conv-3'].map((id) => may([id]) || 'none'), line(asked(H, 'alice', [['conv-3', 'Lane Z']]))].join(' / '); H.names = moved;
  ok(chain === `alice / ann,una / alice / the conversation that saved it (Lane Z), ${OF}, if you open it again (conv-1).`, 'copied twice: the latest copy and the conversation that stored it both use it, the copy in between does not', chain);
  const lose = (m) => `${m.ok}, ${m.ownerLoses || 'none'}, ${m.ownerBeforeLoses || 'none'}`, merge = (S = H) => { const m = S.logins.mergeWordsFor(`web-login:${SITE}#alice`, `web-login:${SSO}#ann`); return `${lose(m)}, ${m.widens.owner}`; }, BOTHOF = 'const [kOwner, kBefore] = stored.opensTo(km), [xOwner, xBefore] = stored.opensTo(xm);', LOSES = 'id && ![kOwner, kBefore].includes(id) ? id';
  const mg = merge(), mr = merge(H.on(VT, copyOf(LF, BOTHOF, 'const [kOwner, kBefore] = [km && km.owner], [xOwner, xBefore] = [xm && xm.owner];', 'merge-old-id')));
  ok(mg === 'true, none, none, conv-2' && mr === 'true, conv-2, none, conv-1', 'two logins one conversation stored under two ids: their merge takes nothing from it (RED: it says that the conversation loses its fill)', { mg, mr });
  login(H, 'conv-1', 'ned', { origin: SSO }); const both = (S = H, [k, x] = [`web-login:${SITE}#alice`, `web-login:${SSO}#ned`]) => lose(S.logins.mergeWordsFor(k, x)), bt = both(), br = both(H.on(VT, copyOf(LF, LOSES, 'id && id !== kOwner ? id', 'merge-one-word')));
  ok(bt === 'true, none, none' && br === 'true, conv-1, none', 'nor do two stored under one id, before and after it changed, where the one of before is kept: the original fills either (RED: it is said to lose one)', { bt, br });
  const BACK = [`web-login:${SSO}#ned`, `web-login:${SITE}#alice`], bk = both(H, BACK), bkr = both(H.on(VT, copyOf(LF, LOSES, 'id && ![kOwner, kBefore].includes(id) && xm.owner !== (km && km.owner) ? id', 'merge-word-alone')), BACK), wb = ((m) => [m.widens.owner, m.widens.ownerBefore || 'none'].join())(H.logins.mergeWordsFor(...BACK.slice().reverse()));
  ok(bk === 'true, conv-2, none' && bkr === 'true, none, none' && wb === 'conv-2,conv-1', 'the two exchanged: the one of after is kept, which the copy cannot fill, and the merge says that the copy loses its login (RED, one word on both taken for one conversation: nothing says so); with the one of before kept, both are named as those who fill it', { bk, bkr, wb });
  // …the one of before dropped, one the copy stored since kept: the copy has both, and the original, opened again, loses its own; a stranger's kept, both lose. The press answers the same
  login(H, 'conv-7', 'gil', { origin: SSO }); const SINCE1 = [`web-login:${SSO}#ann`, `web-login:${SITE}#alice`], GIL = [`web-login:${SSO}#gil`, SINCE1[1]], bo = [both(H, SINCE1), both(H, GIL)], bor = both(H.on(VT, copyOf(LF, 'ownerBeforeLoses = losesIt(xBefore);', 'ownerBeforeLoses = null;', 'merge-original-unsaid')), SINCE1), done = lose(H.logins.merge(...SINCE1));
  ok(bo.join(' / ') === 'true, none, conv-1 / true, conv-2, conv-1' && bor === 'true, none, none' && done === bo[0], 'kept, a login the copy stored since: the original, opened again, loses the one of before, and the words and the answer say so; under another conversation\'s login both lose (RED: the copy alone is asked of, and nobody hears of the original)', { bo, bor, done });
  H.v.close();
}

console.log('⑥ NOT KNOWN JUST NOW');
{
  const H = await hub(); for (const u of ['alice', 'kai', 'lea', 'mia']) login(H, 'conv-1', u); H.logins.addOwn({ origin: SITE, username: 'carol', password: PW2 }, { who: 'owner' }); seed(H, 's1', 'conv-1'); H.v.secretPut('totp:pers', JSON.stringify(T.valueOf({ seed: SEED }, { now: H.clock, source: 'manual' }).value), { kind: 'manual' });
  H.at(LATE); H.names = held; const NAMES = ['alice', 'carol', 'nobody'], ask = (S = H) => NAMES.map((u) => { const r = fill(H, 'conv-2', `shop.example.test#${u}/password`, {}, S); return `${r.code}: ${r.error}`; }), code = (S = H) => ['s1', 'pers', 'none'].map((x) => codeOf(H, 'conv-2', x, S)).join();
  const g = ask(), c = code(), bare = fill(H, 'conv-2', 'shop.example.test/password'), away = fill(H, 'conv-2', 'other.example.test/password', { tabOrigin: 'https://other.example.test' });
  ok(new Set(g).size === 1 && g[0].startsWith('owner_unread: whether a saved login') && /run the same command again then/.test(g[0]) && c === 'owner_unread,owner_unread,owner_unread' && bare.code === 'owner_unread' && away.code === 'owner_unread', 'the list of the changes held: one of its own, one of the person\'s and one that is not there are answered alike, so nothing tells which stands', { g, c, bare: bare.code, away: away.code });
  const fk = said(fill(H, WAITS, ALICE)), fr = said(fill(H, WAITS, ALICE, {}, H.on(VT, copyOf(LF, 'convs: conv && ((facts && facts.conversationKeys) || []).map(String).includes(str(conv)) ? [str(conv)] : [] }', 'convs: conv ? [str(conv)] : [] }', 'login-fork-asks'))));
  ok(fk === 'login_not_granted' && fr === 'owner_unread', 'a fork that waits has no id of its own to ask by: it is told «not granted», now too (RED: it is asked about as if it had one)', { fk, fr });
  // a login a Task Group may open, one the owner left this conversation out of, one whose permission row cannot be read, one nothing is said of. Until it is known whose they are, that is said of all four; once it is known that each only may be its own, the
  // cause that waiting or asking again answers is said where there is one
  const GR = (user, ...more) => { const w = H.logins.grant(`web-login:${SITE}#${user}`, 'this-account', ...more); if (!w.ok) throw new Error(`NOT FORMED: the grant of ${user} is refused: ${w.code}`); }; GR('kai', 'group:T-1'); GR('lea', 'everyone', { except: ['session:conv-2'] }); unreadRow(H, SITE, 'mia');
  const WHO = ['#kai', '#lea', '#mia', '#alice'], causes = (names, S = H) => { H.names = names; const o = WHO.map((user) => { const q = asks('conv-2'), r = S.logins.resolveFill({ tabOrigin: SITE, spec: `shop.example.test${user}/password`, ...q, facts: { ...q.facts, groupsUnreadable: 'held' } }); return r.code === 'login_not_granted' ? r.grant : r.code; }).join(); H.names = held; return o; };
  const LIST = "w !== 'unread' && ['excepted', 'groups_unreadable', 'unknown_shape'].includes(code) ? null", cz = [causes(held), causes(learned)], CZ = ['groups_unreadable', 'excepted', 'unknown_shape', 'owner_not_shown'], czr = causes(held, H.on(VT, overBL(LIST, LIST.slice("w !== 'unread' && ".length), 'cause-before-unread'))), czh = CZ.slice(0, 3).map((c) => causes(learned, H.on(VT, overBL(LIST, LIST.replace(`'${c}'`, "''"), `cause-hidden-${c}`))));
  ok(cz.join(' / ') === `owner_unread,owner_unread,owner_unread,owner_unread / ${CZ}`, 'a login a Task Group may open, one the owner left this conversation out of, one whose permission row cannot be read: not known just now, as every other; and, known to be not shown, refused by that cause', cz);
  ok(czr === 'groups_unreadable,excepted,unknown_shape,owner_unread', 'RED, the cause said before it is known whose they are: it is told that it is left out of what may be its own', czr);
  ok(czh.every((x, i) => x === CZ.map((c, k) => (k === i ? 'owner_not_shown' : c)).join()), 'RED, each of the three causes alone never said: it asks for a grant that changes nothing', czh);
  const tells = [(L) => ask(H.on(VT, L)), (TT) => code(H.on(TT, LG))], F = ["return told.get(row && row.owner ? keyOf(row) : '') || '';", "return (row && row.owner && told.get(keyOf(row))) || '';"], red = [new Set(tells[0](over(LF, F[0], F[1], 'login-tells'))).size, tells[1](over(TF, F[0], F[1], 'seed-tells'))];
  ok(red[0] === 2 && red[1] === 'owner_unread,not_granted,not_granted', 'RED, only a thing that stands is said to be not known: which names stand is told', red);
  const own = [codeOf(H, 'conv-1'), said(fill(H, 'conv-1', ALICE))], gr = H.logins.grant(`web-login:${SITE}#carol`, 'this-account', 'session:conv-2'), by = said(fill(H, 'conv-2', 'shop.example.test#carol/password'));
  H.names = () => { throw new Error('held'); }; const threw = said(fill(H, 'conv-2', ALICE)); H.names = () => []; const short = codeOf(H, 'conv-2');
  ok(own.join() === `code,${PW1}` && gr.ok && by === PW2 && threw === 'owner_unread' && short === 'owner_unread', 'meanwhile the id it stands under and what the person granted open as ever; a list that throws, or answers short, is one that is not known', { own, by, threw, short });
  H.v.close();
}

console.log('⑦ THE ROUTES');
{
  const H = await hub(); seed(H, 's1', 'conv-1'); login(H, 'conv-1', 'alice'); H.at(LATE);
  /** the routes' own handlers, called with what express would hand them */
  const appOf = (routes) => new Proxy({}, { get: (_, verb) => (p, ...f) => { if (typeof p === 'string') routes[`${String(verb)} ${p}`] = f[f.length - 1]; } });
  const live = new Map(['conv-2', 'conv-7'].map((id) => [`sess-${id}`, { agentToken: ['vsst', id].join('_'), claudeSessionId: id, backendSessionId: id, _webuiId: `sess-${id}`, _browserKey: id === 'conv-2' ? 'bk-0000000a' : 'bk-0000000b' }]));
  const callerOf = (t) => { if (t.endsWith('_wait-1')) return who('conv-1', { name: 'wait-1', conv: null, scope: 'sess-wait-1' }); for (const s of live.values()) if (s.agentToken === t) return who(s.claudeSessionId, { name: s.claudeSessionId }); return null; };
  const routesOf = (RV, S = H) => { const routes = {}; RV.registerVaultRoutes(appOf(routes), { vault: H.v, activeSessions: live, totp: S.totp, logins: S.logins, callerOf }); return routes; }, routes = routesOf(R(RF));
  const call = async (key, id, { params = {}, body = {}, on = routes } = {}) => { let out = null, code = 200; const res = { set() { return res; }, once() { }, status(c) { code = c; return res; }, json(j) { out = j; return res; } }; await on[key]({ headers: { authorization: `Bearer ${['vsst', id].join('_')}` }, params, body, query: {}, method: 'POST', socket: {} }, res); return { status: code, ...out }; };
  const code = async (names) => { H.names = names; H.clock += 61e3; const r = await call('get /api/agent/vault/totp/:name', 'conv-2', { params: { name: 's1' } }); return `${r.status} ${r.ok ? 'code' : r.code}${r.ok || (/two-step code/.test(r.error) && r.error.length > 80) ? '' : ' (no words)'}`; };
  const cd = [await code(moved), await code(learned), await code(held)].join(' / ');
  ok(cd === '200 code / 409 owner_not_shown / 503 owner_unread', 'a code asked for by the command: given, or refused by its own name in words', cd);
  const add = async (id, user) => { H.names = moved; const r = await call('post /api/agent/vault/login', id, { body: { origin: SITE, username: user, loginPassword: PW1, totpName: 's1' } }); return `${r.status} ${r.ok ? 'saved' : r.code}`; };
  const ad = [await add('conv-2', 'w1'), await add('conv-7', 'w2')].join(' / ');
  ok(ad === '200 saved / 400 bad_totp', 'a login stored with the code added under the earlier id: saved, and another conversation\'s is refused', ad);
  // the route hands over every id the caller has, and none for a fork that waits: the store's own defaults would ask by the id it is stored under
  const add2 = async (id, user, names) => { H.names = names; const r = await call('post /api/agent/vault/login', id, { body: { origin: SITE, username: user, loginPassword: PW1, totpName: 's1' } }); H.names = moved; return `${r.status} ${r.ok ? 'saved' : r.code}`; };
  const a2 = [await add2('conv-2', 'w3', learned), await add2('conv-2', 'w4', held), await add2('wait-1', 'w5', held), await add2('wait-1', 'w6', moved)].join(' / ');
  ok(a2 === '409 owner_not_shown / 503 owner_unread / 400 bad_totp / 400 bad_totp', '…not shown, and not known just now: by name, with the status that goes with it; a fork that waits is asked about by no id', a2);
  // a seed added before the conversation had an id stands under its window's: the route hands that one over too, and the store asks by both
  seed(H, 's0', 'sess-conv-2'); const early = async (id, user, on) => { const r = await call('post /api/agent/vault/login', id, { body: { origin: SITE, username: user, loginPassword: PW1, totpName: 's0' }, on }); return `${r.status} ${r.ok ? 'saved' : r.code}`; };
  const e0 = [await early('conv-7', 'w7'), await early('conv-2', 'w8', routesOf(M.load(RF, anchored(read(RF), 'ids: [caller.conv, caller.scope]', 'ids: [caller.conv]', 'pair by its id alone'), 'pair-by-id-alone'))), await early('conv-2', 'w8', routesOf(R(RF), H.on(VT, copyOf(LF, 'const w = stored.reader([t], { ids, convs: [conv] })(t || null);', 'const w = stored.reader([t], { ids: [owner], convs: [conv] })(t || null);', 'pair-first-id')))), await early('conv-2', 'w8')].join(' / ');
  ok(e0 === '400 bad_totp / 400 bad_totp / 400 bad_totp / 200 saved', 'a login paired with a seed the conversation added before it had an id: saved; not for another conversation (RED, twice: the window\'s id not handed over, or not asked: refused as another\'s)', e0);
  // the browser's fill: the route's own facts reach the store
  const WF = 'src/routes/browser.js', RB = R(WF), seen = [], hears = (Rm, more = {}) => { Rm.setup({ keeper: { held: () => false, jobHandleFor: () => 'bk-0000000c' }, activeSessions: live, tasksForSession: () => [], dialogs: { fillVaultField: async () => ({ ok: false }), precheckVaultFill: (q) => { seen.push(q); return H.logins.resolveFill({ ...q, tabOrigin: '', skipOrigin: true, checkOnly: true }); } }, ...more }); return Rm.router.stack.find((l) => l.route && l.route.path === '/api/agent/browser/fill-vault').route.stack.slice(-1)[0].handle; };
  const door = hears(RB), press = async (names, to = door, token = ['vsst', 'conv-2'].join('_')) => { H.names = names; let out = null, st = 200; const res = { set() { return res; }, status(c) { st = c; return res; }, json(j) { out = j; return res; } }; await to({ headers: { authorization: `Bearer ${token}` }, originalUrl: '/api/agent/browser/fill-vault', body: { target: '#pw', spec: ALICE, prepare: true }, query: {}, socket: {} }, res); return `${st} ${out && out.ok ? 'may' : out && out.code}`; };
  const pr = [await press(moved), await press(learned), await press(held)].join(' / ');
  ok(pr === '200 may / 409 owner_not_shown / 503 owner_unread' && seen.every((q) => q.conv === 'conv-2' && q.facts.conversationKeys.includes('conv-2')), 'the browser\'s fill hands the store the conversation by the id it has now: it may, or is refused by the same names', { pr, seen: seen.length });
  const pw = await press(moved, hears(M.load('src/routes/browser.js', anchored(read('src/routes/browser.js'), 'const conv = cid ? String(cid) : f.sessionId;', 'const conv = f.sessionId;', 'fill by its window'), 'fill-by-window')));
  ok(pw === '403 login_not_granted', 'RED, the fill hands over the window\'s id: what the conversation stored before is not its own', pw);
  // …and of a background job, by the route's own facts of it: made by conv-1 while it was called so, it asks as that conversation is called now, whether that runs or not
  const JT = ['jbt', 'made-up'].join('_'), job = { id: 'jb-0000000a', name: 'night', state: 'up', owner: { conversation: { id: 'conv-1' }, madeAt: T0 } }, jobs = { ready: true, jobByToken: (t) => (t === JT ? job : null), labelOf: () => 'night' }, idle = new Map([...live].filter(([id]) => id !== 'sess-conv-2'));
  HOLD.setOwnerNow((cid, owner) => { const [o] = moved([{ id: cid, at: owner.madeAt }]); return o.id; });
  const asJob = async (Rm, activeSessions) => { const at = seen.length, r = await press(moved, hears(Rm, { getJobs: () => jobs, bindingsLookup: (id) => (id === 'conv-2' ? 'bk-0000000a' : null), activeSessions }), JT); return `${r}, ${seen.length > at ? `${seen[at].conv} of ${seen[at].owners.join('+')}` : 'not asked'}`; };
  const jo = [await asJob(RB, live), await asJob(RB, idle)].join(' / '), jr = await asJob(M.load(WF, anchored(read(WF), "|| (f.job && f.job.cid ? String(f.job.cid) : null);\n    const facts", '|| null;\n    const facts', 'job by nobody'), 'job-by-nobody'), idle); HOLD.setOwnerNow(null);
  ok(jo === '200 may, conv-2 of conv-2+sess-conv-2 / 200 may, conv-2 of conv-2' && /^403 login_not_granted, /.test(jr), 'a background job of that conversation, made under the id it had: the route\'s facts of the job hand the store the conversation as it is called now, running or not, and the login is its own (RED, the job\'s conversation not handed over: refused)', { jo, jr });
  // a copy that waits for its first message shows the id of the conversation it is made of, and has none of its own: a login everyone may use but that conversation is not opened to it (row B-fdab)
  if (!H.grants.set('browser-login', `${SITE}#alice`, { to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: 'conv-9' }] }).ok) throw new Error('NOT FORMED: everyone but conv-9'); const copy = { agentToken: ['vsst', 'copy'].join('_'), claudeSessionId: 'conv-9', backendSessionId: 'conv-9', _webuiId: 'sess-copy', _browserKey: 'bk-0000000d', _forkRequested: true, _forkSourceId: 'conv-9' }; live.set('sess-copy', copy); const open = hears(RB);
  const its = async (to = open) => { const o = []; for (const id of ['conv-9', 'conv-10']) { copy.claudeSessionId = copy.backendSessionId = id; o.push(await press(moved, to, copy.agentToken)); } copy.claudeSessionId = copy.backendSessionId = 'conv-9'; return o.join(' / '); }, wc = [await its(), await press(moved, open, ['vsst', 'conv-7'].join('_')), await its(hears(M.load(WF, anchored(read(WF), 'if (f.forkOf) facts.forkOf = f.forkOf;', '', 'the copy says no source'), 'copy-says-no-source')))];
  // …and it hears why: its source is the one left out, with no way named to lift that; what its source alone was given is not its own
  const words = (S, forkOf, rows) => { const was = H.grants.rowsFor('browser-login', `${SITE}#alice`)[0]; if (!H.grants.set('browser-login', `${SITE}#alice`, { ...rows, removeExcept: was ? was.except : [] }).ok) throw new Error('NOT FORMED: the rows'); const r = S.logins.resolveFill({ tabOrigin: SITE, spec: ALICE, facts: { conversationKeys: ['webui:sess-copy'], groupIds: [], ...(forkOf ? { forkOf } : {}) }, conv: 'sess-copy', actor: 'sess-copy', owners: ['sess-copy'] }); return r.ok ? 'may' : r.error; };
  const BUT9 = { to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: 'conv-9' }] }, ONLY9 = { to: [{ kind: 'conversation', key: 'conv-9' }] }, MUTE = H.on(VT, overBL(' || GM.copyWords(v, facts && facts.forkOf) || (', ' || (', 'copy-unsaid')), LIFTS = H.on(VT, overBL("if (code === 'excepted' && left === GM.COPY_WORDS.leftOut) return", 'if (false) return', 'copy-lift'));
  const wd = [words(H, 'conv-9', BUT9), words(H, 'conv-9', ONLY9), words(H, null, ONLY9), words(MUTE, 'conv-9', BUT9), words(LIFTS, 'conv-9', BUT9)]; words(H, null, BUT9);
  ok(/the conversation it was made from is the one left out/.test(wd[0]) && !/lift/.test(wd[0]) && /what was approved for the conversation it was made from is not approved for it/.test(wd[1]) && /may not use a saved login/.test(wd[2]) && !/copy/.test(wd[2]) && !/made from/.test(wd[3]) && /only they lift that/.test(wd[4]), 'the words of that refusal: its source is the one left out, and nobody is asked to lift it; a login its source alone was given is not its own; a stranger hears nothing of a copy (RED: no word of the source; the advice to lift it)', wd);
  const says = H.logins.mayUseFor({ conversationKeys: ['webui:sess-copy'], groupIds: [], forkOf: 'conv-9' }).find((x) => x.detail.user === 'alice');
  ok(wc.join(' | ') === '403 login_not_granted / 200 may | 200 may | 200 may / 200 may' && says && says.code === 'excepted', 'a copy that waits for its first message: refused where the conversation it is made of is left out, as «What it may use» says; with an id of its own, and for any other conversation, it may (RED, the route does not say what it is a copy of: it may at once)', { wc, says });
  H.v.close();
}

console.log('⑧ THE WIRING, AND ONE ASK');
{
  // each of the three is asked in the statement that makes it (to the next line that begins at the margin); who else is handed that list is no concern of this leg (主开发 r17129)
  const W = read('src/server/mounts-plugins-wiring.js'), HANDS = 'namesNow: (list) => openedNamesNow.owners(list)', CALLED = 'groupNameOf: (id) =>', made = (file, t) => { const i = t.indexOf(`require('./${file}').create(`), s = i < 0 ? '' : t.slice(i), e = s.search(/\n\S/); return e < 0 ? s : s.slice(0, e); };
  const HANDED = [['the run door', 'vault-run-door.js', HANDS], ['the codes', 'vault-totp.js', HANDS], ['the logins', 'browser-logins.js', HANDS], ['the logins, what a Task Group is called', 'browser-logins.js', CALLED]];
  const missed = (t) => HANDED.filter(([, file, word]) => !made(file, t).includes(word)).map(([name]) => name), more = `${W}\nconst another = { ${HANDS} };\n`;
  ok(missed(W).length === 0 && missed(more).length === 0, 'the hub hands the run of a command, the codes and the logins the list of who a conversation is by now, and the logins what a Task Group is called beside it; one more that is handed that list changes nothing here', { missed: missed(W), more: missed(more) });
  const cuts = HANDED.map(([name, file, word]) => { const m = made(file, more); return missed(anchored(more, m, anchored(m, word, 'none: null', name), name)); });
  ok(JSON.stringify(cuts) === JSON.stringify(HANDED.map(([name]) => [name])), 'RED, one hand cut out of the wiring\'s text, each of the four in turn: that one is missed, by its name, though others are handed the same list', cuts);
  const own = ['src/server/vault-run-door.js', TF, LF].map((f) => [read(f).includes("require('./stored-by.js')"), /(?<![.\w])namesNow\(/.test(read(f))]);
  ok(JSON.stringify(own) === '[[true,false],[true,false],[true,false]]', 'the three doors ask that list in one file, and none of them by itself', own);
}
console.log('⑨ BESIDE AN ARCHIVED TASK GROUP THAT LEAVES THE CALLER OUT (row B-96a4)');
{
  // three places of a fill's verdict refuse, and each says two things in this order: that it is not known just now whose a login is; else the refusal, with the name of the archived group that leaves the conversation out
  const { markOut, markReading } = R('src/grant-model.js'), H = await hub(), BARE = 'https://bare.example.test'; H.called = { 'T-night': 'Night crew', 'T-day': 'Day crew', 'T-far': 'Far crew' };
  const row = (resource, ...left) => { const was = H.grants.rowsFor('browser-login', resource)[0], w = H.grants.set('browser-login', resource, { to: [{ kind: 'everyone' }], except: left.map((id) => (id.startsWith('T-') ? { kind: 'group', id } : { kind: 'conversation', key: id })), removeExcept: was ? was.except : [] }); if (!w.ok) throw new Error(`NOT FORMED: the row of ${resource} is refused: ${w.code}`); };
  for (const [u, origin] of [['ann', SITE], ['ben', SITE], ['ann', SSO]]) H.logins.addOwn({ origin, username: u, password: PW2 }, { who: 'owner' });
  login(H, 'conv-1', 'zoe', { origin: SSO }); H.at(LATE); row(`${SITE}#ann`, 'T-night'); row(`${SITE}#ben`, 'T-day'); row(`${BARE}#*`, 'T-night'); row(`${SSO}#ann`, 'T-night');
  const of = (...groupIds) => { const q = asks('conv-2'); return { ...q, facts: { ...q.facts, groupIds } }; }, ME = of(markOut('T-night'), markOut('T-day'));
  /** a fill → what it is told: the value, or the code (of a refusal, its grant's) and the Task Group its words name */
  const tell = (origin, user = '', S = H, me = ME) => { const r = S.logins.resolveFill({ tabOrigin: origin, spec: `${origin}${user}/password`, ...me }); return r.ok ? r.value : [r.code === 'login_not_granted' ? r.grant : r.code, (/ archived Task Group "([^"]+)"/.exec(r.error) || [])[1] || 'no group'].join(' '); };
  const PLACES = [[SITE, '#ann'], [BARE], [SITE]], three = (S = H) => PLACES.map(([o, u]) => tell(o, u, S)), both = (S = H) => { const o = [three(S)]; H.names = held; o.push(three(S)); H.names = moved; return o; }, LEFT = 'excepted Night crew', UNREAD = 'owner_unread no group';
  const g = both();
  ok(g[0].every((x) => x === LEFT) && g[1].every((x) => x === UNREAD), 'a login by its name, a site nothing stands on, a site with two logins: refused with the name of the archived group; and, not known just now whose they are, that alone, with no word of being left out', g);
  // a try refused by the row stands among the uses; one refused while that is not known too, once a conversation as long as it lasts: it is told to try again, and the owner may have left it out
  const COPY = 'sess-copy', tried = (S = H) => { const c = (id = 'conv-2') => H.v.usesOf(id).length, o = [], step = (names, user, id = 'conv-2') => { const n = c(id), q = id === COPY ? { facts: { conversationKeys: [`webui:${COPY}`], forkOf: 'conv-9' }, conv: COPY, actor: COPY, owners: [COPY] } : asks(id); H.names = names; tell(SITE, user, S, { ...q, facts: { ...q.facts, groupIds: ME.facts.groupIds } }); H.names = moved; o.push(c(id) - n); }; step(moved, '#ann'); step(held, '#ann'); const was = H.v.usesOf('conv-2')[0]; step(held, '#ben'); step(held, '#ann', 'conv-7'); step(moved, '#ann'); step(held, '#ann'); step(held, '#ann', COPY); step(held, '#ann'); return `${o.join('')} ${was && was.outcome}${was && was.entry === `web-login:${SITE}` ? '' : ' of a login'}`; };
  const WHO1 = "v.code === 'owner_unread' && !heldTold.has(str(conv || actor))", tr = [tried(), ...[[WHO1, 'false', 'held-untold'], [WHO1, "v.code === 'owner_unread'", 'held-each'], ["if (heldTold.size && callerIs.convs.length && whose(null) !== 'unread') heldTold.clear();", '', 'held-for-good'], [WHO1, "v.code === 'owner_unread' && !heldTold.size", 'held-one-for-all'], ["heldTold.size && callerIs.convs.length &&", 'heldTold.size &&', 'held-until-anyone'], ["use(`${BL.PREFIX}${v.origin}`, {", "use(`${BL.PREFIX}${v.origin}#${parsed.user}`, {", 'held-names-the-login']].map(([a, b, tag]) => tried(H.on(VT, copyOf(LF, a, b, tag))))];
  ok(tr.join(' / ') === '11011110 owner_unread / 10001010 not_granted / 11111111 owner_unread / 11011010 owner_unread / 11001110 owner_unread / 11011111 owner_unread / 11011110 owner_unread of a login', 'a try refused by the row stands among the uses; refused while it is not known whose the login is, the first does, by that name, and not the next; another conversation\'s does; known again and not known once more, one again; a copy that waits for its first message, which has no login of its own to ask about, ends nobody\'s mark; and the line names the site, never the login (RED, six times: none; each one; never again; one for all conversations; the copy ends the marks; the login is named)', tr);
  const NAMES = [["spec.user, cause, leftWordsOf(gm, nameOf, facts))", 'spec.user, cause)'], ["'', cause, leftWordsOf(gmSite, nameOf, facts))", "'', cause)"], ["'', cause, leftWordsOf(deny, nameOf, facts))", "'', cause)"]], FIRST = [['return notShown(exact, spec.user, gm.code) || no(', 'return no('], ["return notShown(null, '', gmSite.code) || no(", 'return no('], ['return said || no(', 'return no(']];
  const only = (i, w, x) => PLACES.map((_, k) => (k === i ? x : w)).join(), rn = NAMES.map(([a, b], i) => both(H.on(VT, overBL(a, b, `join-unnamed-${i}`)))), rf = FIRST.map(([a, b], i) => both(H.on(VT, overBL(a, b, `join-unasked-${i}`))));
  ok(rn.every(([known], i) => known.join() === only(i, LEFT, 'excepted no group')), 'RED, at each of the three alone: the group is not named', rn);
  ok(rf.every(([, unread], i) => unread.join() === only(i, UNREAD, LEFT)), 'RED, at each of the three alone: it is told that it is left out while nobody knows whose the login is', rf);
  const hand = [both(H.on(VT, copyOf(LF, '      nameOf: groupNameOf,\n', '', 'join-name-unhanded'))), both(H.on(VT, copyOf(LF, '      whose,\n', '', 'join-whose-unhanded')))];
  ok(hand[0][0].every((x) => x === 'excepted T-night') && hand[1][1].every((x) => x === LEFT), 'RED, twice: the verdict is not handed what the groups are called (their ids are said), or whose a login is', hand);
  // the fourth refusal, of a login that is not there yet: whose it is is never asked, the site's rows alone answer
  const reg = (S = H) => [moved, held, learned].map((names) => { H.names = names; const r = S.logins.resolveFill({ tabOrigin: BARE, spec: `new:${BARE}#amy/password`, generate: true, ...ME }); H.names = moved; return r.ok ? 'made' : `${r.code === 'login_not_granted' ? r.grant : r.code} ${(/ archived Task Group "([^"]+)"/.exec(r.error) || [])[1] || 'no group'}`; }).join();
  const nw = [reg(), reg(H.on(VT, overBL("return no('login_not_granted', grantWords(gNew.code,", "return notShown(null, targetUser, gNew.code) || no('login_not_granted', grantWords(gNew.code,", 'join-new-asked'))), reg(H.on(VT, overBL('true, targetUser, cause, leftWordsOf(gNew, nameOf, facts))', 'true, targetUser, cause)', 'join-new-unnamed')))];
  ok(nw.join(' / ') === `${LEFT},${LEFT},${LEFT} / ${LEFT},${UNREAD},${LEFT} / excepted no group,excepted no group,excepted no group`, 'a new login registered on that site: left out, by the archived group\'s name, also while nobody knows whose the stored ones are (RED, it is asked whose it is: not known just now; RED, the group is not named)', nw);
  // one of its own that the row leaves it out of by that group: why the order is this one
  row(`${SSO}#zoe`, 'T-night'); const own = [moved, held, learned].map((names) => { H.names = names; return tell(SSO, '#zoe'); }); H.names = moved;
  ok(own.join() === `${PW1},${UNREAD},${LEFT}`, 'a login of its own is typed though a row leaves it out: so while that is not known, «left out» is not said; known to be not shown, it is', own);
  const lists = (S = H) => [moved, held, learned].map((names) => { H.names = names; return S.logins.mayUseFor(ME.facts).filter((x) => x.detail.origin === SSO).map((x) => `${x.detail.user} ${x.ok ? x.via : x.code}`).sort().join('+'); }).join(), ls = [lists(), lists(H.on(VT, copyOf(LF, "v.code === 'excepted' && e.owner && whose(e) === 'unread'", 'false', 'list-left-out')))]; H.names = moved;
  ok(ls[0] === 'ann excepted+zoe own,ann excepted,ann excepted+zoe excepted' && ls[1] === 'ann excepted+zoe own,ann excepted+zoe excepted,ann excepted+zoe excepted', '…and «What it may use» does not call it left out while nobody knows whose it is: its own; not listed then; not shown, left out. The person\'s login beside it, left out all along (RED: it is said while nobody knows). Asked here of that one word alone: a Task Group list or a row nobody could read keeps its own word there', ls);
  // two that refuse: the first one's verdict is the answer, whole. The group it names is the one whose lifting opens a login
  const LAST = H.on(VT, overBL('leftWordsOf(deny, nameOf, facts)', 'leftWordsOf(denied[denied.length - 1].gm, nameOf, facts)', 'join-other-group')), two = (S = H) => tell(SITE, '', S), t = [two(), two(LAST)]; row(`${SITE}#ann`, 'conv-2'); t.push(two(), two(LAST)); row(`${SITE}#ann`); t.push(two());
  ok(t.join() === `${LEFT},excepted Day crew,excepted no group,excepted Day crew,${PW2}`, 'two logins, each left out: the first one\'s own reason, a group by its name or none where the conversation is left out by itself; and with that taken back the first is typed (RED, the first one\'s refusal with the last one\'s group: a reason and a group that do not belong together, and a group named to one who is left out by itself)', t);
  // one refuses, one could not be read: that is said first, whichever comes first
  const FAR = of(markOut('T-night'), markReading('T-far')), GU = 'groups_unreadable no group', NOGROUPS = ["of('groups_unreadable') || ", '', 'join-refusal-first'], mix = (a, b, S = H) => { row(`${SITE}#ann`, a); row(`${SITE}#ben`, b); return tell(SITE, '', S, FAR); };
  const m = [mix('T-night', 'T-far'), mix('T-far', 'T-night'), mix('T-night', 'T-far', H.on(VT, overBL(...NOGROUPS)))]; H.names = held; m.push(tell(SITE, '', H, FAR)); H.names = moved;
  ok(m.join() === `${GU},${GU},${LEFT},${UNREAD}`, 'one left out through an archived group, one whose group is still being read: not known yet, in either order (RED, the first refusal alone: it is told that it is left out, while the other may open)', m);
  // …nor could one's permission row be read: the same, in either order, behind a group still being read
  const NOSHAPE = ["of('unknown_shape') || ", '', 'join-row-behind'], SWAP = ["of('groups_unreadable') || of('unknown_shape')", "of('unknown_shape') || of('groups_unreadable')", 'join-row-first'], US = 'unknown_shape no group', bad = (u, other, S = H) => { row(`${SITE}#${u === 'ann' ? 'ben' : 'ann'}`, other); unreadRow(H, SITE, u); try { return tell(SITE, '', S, FAR); } finally { unreadRow(H); } };
  const b = [bad('ben', 'T-night'), bad('ann', 'T-night'), bad('ben', 'T-night', H.on(VT, overBL(...NOSHAPE))), bad('ann', 'T-far'), bad('ann', 'T-far', H.on(VT, overBL(...SWAP)))]; H.names = held; b.push(bad('ben', 'T-night')); H.names = moved;
  ok(b.join() === `${US},${US},${LEFT},${GU},${US},${UNREAD}`, 'one left out through an archived group, one whose permission row cannot be read: that is said, in either order (RED, the first refusal alone: it is told that it is left out, while the other may open), and a group still being read before it (RED: behind it)', b);
  // …and one that only may be its own beside one that refuses; a group still being read, and a row nobody could read, come before it
  if (!H.grants.remove('browser-login', `${SSO}#zoe`).ok) throw new Error('NOT FORMED: the row of zoe is taken off'); const NOSAID = ['denied.find((d) => d.said) || ', '', 'join-unshown-behind'], ss = () => tell(SSO), s1 = [ss()]; H.names = learned; s1.push(ss(), tell(SSO, '', H.on(VT, overBL(...NOSAID)))); row(`${SSO}#ann`, 'T-far'); s1.push(tell(SSO, '', H, FAR)); unreadRow(H, SSO, 'ann'); s1.push(ss(), tell(SSO, '', H.on(VT, overBL("of('unknown_shape') || denied.find((d) => d.said)", "denied.find((d) => d.said) || of('unknown_shape')", 'join-row-behind-unshown')))); unreadRow(H); H.names = moved;
  ok(s1.join() === `${PW1},owner_not_shown no group,${LEFT},${GU},${US},owner_not_shown no group`, 'a login it stored under an id it had, beside one it is left out of: typed; where that is not shown, that is said, with the way on (RED, the first refusal alone: it is told of the other); behind a group still being read, and behind a row nobody could read (RED: ahead of it)', s1);
  // …and beside one that a row opens to it: that one is typed as long as the other is not known to be its own; known, there are two, and it is asked which
  row(`${SSO}#ann`); const pair = (S = H) => [moved, held, learned].map((names) => { H.names = names; const r = tell(SSO, '', S); H.names = moved; return r; }), p2 = [pair(), pair(H.on(VT, overBL('if (!admitted.length) {', 'if (!admitted.length || denied.some((d) => d.said)) {', 'join-doubt-stops-it'))), pair(H.on(VT, overBL('if (admitted.length > 1) {', 'if (false) {', 'join-first-of-two')))], TWO = 'login_ambiguous no group';
  ok(p2[0].join() === `${TWO},${PW2},${PW2}` && p2[1].join() === `${TWO},${UNREAD},owner_not_shown no group` && [PW1, PW2].includes(p2[2][0]), 'a login a row opens to it beside one that may be its own: both its own to use, it is asked which; the other not known just now, or not shown, the open one is typed (RED, one in doubt stops the open one; RED, the first of two is typed unasked)', p2);
  H.v.close();
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 15 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
