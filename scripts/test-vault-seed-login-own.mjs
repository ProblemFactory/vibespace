#!/usr/bin/env node
// test-vault-seed-login-own.mjs — A TWO-STEP SEED AND A WEBSITE LOGIN AN AGENT STORED STAY ITS CONVERSATION'S WHEN THAT GETS ANOTHER ID (row B-f2ad, 主开发 r16729, lane bl-design).
// Both keep who stored them in a word beside the sealed value: the id the conversation had then. A resume as a copy gives it another one, and the release compared that word with the ids
// the caller has now: its own seed answered `not_granted`, its own login was not filled, and the name was taken. The rule is the one a stored value goes by (row B-c902): what stands under
// an id belongs to the conversation that was called so WHEN IT WAS STORED, by the Task Groups' list of the changes (src/server/stored-by.js, one ask for all three doors).
// THE RIG: one real vault engine a scene, its entries sealed at the suite's clock; the real two-step and login stores, the real grants store in memory, the real Task Groups' store
// behind the list of the changes (conv-1 goes on as conv-2 at T1); no page, no browser, no program. ⑦ calls the real routes' own handlers.
//   ① a seed · ② a login · ③ the time stays while the value changes · ④ a login's two-step code · ⑤ what a person reads · ⑥ not known just now: told of nothing · ⑦ the routes · ⑧ the wiring
//   A RED CONTROL stands beside each rule, by a changed copy of the line it lives on. Without one, for they only say what a rule's other side is: the way a refusal's sentence reads, the
//   grants' file held, a list that throws or answers short, a background job's ask, what the login route hands over, the wiring. NOT asked here: a list that has let its oldest changes go (its `lost`: test-vault-own-after-copy, the same ask), a row with no time at all.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), R = (rel) => require(path.join(REPO, rel));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`); } };
const M = mutantCopies('seed-login-own', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
/** a copy of `rel` with one place changed */
const copyOf = (rel, from, to, tag) => M.load(rel, anchored(read(rel), from, to, tag), tag);
const TF = 'src/server/vault-totp.js', LF = 'src/server/browser-logins.js', SF = 'src/server/stored-by.js', BF = 'src/browser-login.js';
/** the line that says when a thing was stored (stored-by.js `since`) */
const SINCE = '(Number(row && row.ownedAt) > 0 ? { at: Number(row.ownedAt) } : { at: Number(row && row.at) || Infinity, upTo: true })';
/** …and one of the two stores over a changed copy of the shared ask */
const over = (rel, from, to, tag) => copyOf(rel, "require('./stored-by.js')", `require(${JSON.stringify(M.write(SF, anchored(read(SF), from, to, tag), `${tag}-ask`))})`, tag);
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

/** one vault with both stores over it; `H.names` = the list they ask, `H.clock` = the time */
async function hub({ TT = VT, LL = LG } = {}) {
  const dir = path.join(ROOT, 'v' + (++n)); fs.mkdirSync(dir, { recursive: true });
  const H = { clock: T0, names: moved, dir }, grants = GS.create({ memory: true });
  H.v = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, now: () => H.clock, register: false, bcast() { } });
  await H.v.setup(PW);
  const on = (Tm, Lm) => { const o = {}; o.totp = Tm.create({ dataDir: dir, vault: H.v, now: () => H.clock, namesNow: (l) => H.names(l) }); o.logins = Lm.create({ vault: H.v, grants: () => grants, totpCode: (name, q) => o.totp.codeForLogin(name, q), now: () => H.clock, namesNow: (l) => H.names(l) }); return o; };
  Object.assign(H, on(TT, LL), { on, grants });
  H.at = (t) => { H.clock = t; return H; };
  H.box = (name) => H.v.secretNames().find((s) => s.name === name) || null;
  return H;
}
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
  H.names = held; const u0 = uses(); const hl = said(fill(H, 'conv-2', ALICE)); ok(u2 === u1 + 1 && hl === 'owner_unread' && uses() === u0, 'one not shown leaves its line among the uses, as any refusal does; one not known just now leaves none', { u1, u2, u0, hl, after: uses() });
  H.v.close();
}

console.log('③ THE TIME STAYS WHILE THE VALUE CHANGES');
{
  const again = async (LL) => { const H = await hub({ LL }); login(H, 'conv-1', 'alice'); H.at(T0 + 1000); const g = fill(H, 'conv-1', ALICE, { generate: true }); H.at(LATE); const c = H.logins.addOwn({ origin: SITE, username: 'alice', password: PW2, expect: 'update' }, { who: 'owner' });
    const b = H.box(`web-login:${SITE}#alice`), out = `${g.ok && c.ok} / ${b.owner} / ${b.at === LATE} / ${b.ownedAt === T0} / ${said(fill(H, 'conv-2', ALICE))}`; H.v.close(); return out; };
  const g = await again(LG), red = await again(copyOf(LF, '      ownedAt: !effOwner ? null : owner !== undefined ? now() : stored.keptSince(prevMeta),\n', '', 'login-time-lost'));
  ok(g === `true / conv-1 / true / true / ${PW2}`, 'a password the agent changed and then the person, after the id did: the login says still who stored it and when, and is its conversation\'s', g);
  ok(red === 'true / conv-1 / true / false / owner_not_shown', 'RED, the last sealing taken for it: the conversation loses its login by a changed password', red);
  // one from before this was kept says only when it was last sealed: the latest it can have been stored; the next write keeps that time where it settles whose the login is
  const H = await hub(), raw = (user) => H.v.secretPut(`web-login:${SITE}#${user}`, BL.textOf(BL.newRecord({ origin: SITE, username: user, password: PW1, source: 'agent-typed', now: H.clock, rev: 1 })), { kind: 'agent-typed', owner: 'conv-1', rev: 1 });
  raw('alice'); H.at(LATE); raw('bob'); const first = [said(fill(H, 'conv-2', ALICE)), said(fill(H, 'conv-2', 'shop.example.test#bob/password'))];
  const c = H.logins.addOwn({ origin: SITE, username: 'alice', password: PW2, expect: 'update' }, { who: 'owner' }), b = H.box(`web-login:${SITE}#alice`);
  ok(first.join() === `${PW1},owner_not_shown` && c.ok && b.ownedAt === T0 && said(fill(H, 'conv-2', ALICE)) === PW2, 'one from before: sealed before the change it is the conversation\'s, and a person\'s new password keeps that; sealed anew after it, nothing shows whose it is', { first, at: b.ownedAt });
  // …the old id opened again went on as a third one after that sealing: by the sealing alone the login is that one's, whoever stored it
  H.at(T3 + 1000); H.names = twice; const BOB = 'shop.example.test#bob/password', whom = (S = H) => ['conv-1', 'conv-2', 'conv-3', 'conv-7'].map((id) => said(fill(H, id, BOB, {}, S))).join(' / '), NS = 'owner_not_shown', wh = whom(), wr = whom(H.on(VT, over(LF, ', upTo: true }', ' }', 'login-by-sealing')));
  ok(wh === `${PW1} / ${NS} / ${NS} / login_not_granted` && wr === `${PW1} / login_not_granted / ${PW1} / login_not_granted`, 'sealed anew between two changes of its id: the one before that sealing or the one after may have stored it, so neither has it, by that name (RED, the last sealing taken for the storing: the third conversation has the second\'s login)', { wh, wr });
  const next = (user, S = H) => { S.logins.addOwn({ origin: SITE, username: user, password: PW2, expect: 'update' }, { who: 'owner' }); return `${H.box(`web-login:${SITE}#${user}`).ownedAt || 'no time'}, ${said(fill(H, 'conv-3', `shop.example.test#${user}/password`))}`; };
  raw('bea'); H.names = namesOf(['conv-1', 'conv-2', T1], ['conv-1', 'conv-3', T3 + 5000]); const nx = next('bob'), nr = next('bea', H.on(VT, over(LF, '(Number.isFinite(s.at) && shown(row))', 'Number.isFinite(s.at)', 'login-time-guessed')));
  ok(nx === `no time, ${NS}` && nr === `${T3 + 1000}, ${PW2}`, 'and a new password on it settles nothing: no time is written for it (RED: that sealing is written as the storing, and the third conversation has it)', { nx, nr });
  H.v.close();
  // the rule itself, over every list of three changes among three names, and every last time: shown only where no change of the name came before it, and then it is the one name it can be
  const P = R('src/task-membership.js'), IDS = ['a', 'b', 'c'].map((x) => `claude:${x}`), STEPS = [null, ...IDS.flatMap((f) => IDS.filter((t) => t !== f).map((t) => [f, t]))]; let asked = 0, wrong = 0, blind = 0;
  for (const x of STEPS) for (const y of STEPS) for (const z of STEPS) {
    const map = {}; [x, y, z].forEach((m, i) => { if (m) (map[m[0]] = map[m[0]] || []).push([m[1], 10 * (i + 1)]); });
    for (const by of [5, 10, 15, 20, 25, 30, 35]) {
      const can = new Set(); for (let t = 0; t <= by; t++) can.add(P.laterName(map, IDS[0], t));
      const d = P.laterDoubtBy(map, IDS[0], by), early = (map[IDS[0]] || []).some((m) => m[1] < by); asked++;
      if ((d === null) !== !early || (d ? ![...can].every((n) => d.maybe.includes(n)) || d.maybe.some((n) => !can.has(n)) : can.size !== 1 || !can.has(P.laterName(map, IDS[0], by)))) wrong++;
      if (can.size > 1 && P.laterDoubt(map, IDS[0], by) === null) blind++;
    }
  }
  ok(asked === 2401 && wrong === 0 && blind > 0, 'kept at a time nobody wrote down: every name it can be is said, and no other; and where one name is shown, it can be no other (RED, asked as if kept at that last time: a name is shown where it can be another)', { asked, wrong, blind });
}

console.log('④ THE TWO-STEP CODE OF A LOGIN');
{
  const DANA = 'shop.example.test#dana/otp', H = await hub(); seed(H, 's1', 'conv-1'); login(H, 'conv-1', 'dana', { totpName: 's1' });
  H.at(LATE); seed(H, 's2', 'conv-1'); H.v.secretPut('totp:pers', JSON.stringify(T.valueOf({ seed: SEED }, { now: H.clock, source: 'manual' }).value), { kind: 'manual' });
  const otp = (id = 'conv-2', S = H) => { H.clock += 61e3; const p = fill(H, id, DANA, { checkOnly: true }, S), r = fill(H, id, DANA, {}, S); return `${p.ok ? 'may' : p.code}, ${r.ok ? (/^\d{6}$/.test(r.value) ? 'typed' : '?') : r.code}`; };
  const g = [otp(), otp('conv-1'), otp('conv-7')].join(' / ');
  ok(g === 'may, typed / may, typed / login_not_granted, login_not_granted', 'a login and its code, both stored before the change: typed for the conversation by its new id', g);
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
  const words = (S = H) => { const w = S.logins.siteWordsFor(`web-login:${SITE}#alice`, SSO, { subjects: { sessions: [{ subject: 'session:conv-2', name: 'Lane X', webuiId: 'sess-2' }], groups: [] } }); return `${w.widens.owner}, ${w.widens.ownerName || 'no name'}`; };
  const wd = words(), wr = words(H.on(VT, copyOf(LF, 'const owner = stored.calledNow(metaOf(name));', 'const owner = (metaOf(name) || {}).owner;', 'words-old-id')));
  ok(wd === 'conv-2, Lane X' && wr === 'conv-1, no name', 'before a site is added, the conversation that stored the login is named by what it is called now (RED: by an id nobody has, with no name)', { wd, wr });
  const wx = [held, learned, () => { throw new Error('held'); }].map((names) => { H.names = names; return words(); }); H.names = moved;
  ok(wx.every((x) => x === 'conv-1, no name'), '…and by the id it stands under where that is not known just now, not shown, or the ask fails: the words are given all the same', wx);
  const merge = (S = H) => { const m = S.logins.mergeWordsFor(`web-login:${SITE}#alice`, `web-login:${SSO}#ann`); return `${m.ok}, ${m.ownerLoses || 'none'}, ${m.widens.owner}`; };
  const mg = merge(), mr = merge(H.on(VT, copyOf(LF, 'const kOwner = stored.calledNow(km), xOwner = stored.calledNow(xm);', 'const kOwner = km && km.owner, xOwner = xm && xm.owner;', 'merge-old-id')));
  ok(mg === 'true, none, conv-2' && mr === 'true, conv-2, conv-1', 'two logins one conversation stored under two ids: their merge takes nothing from it (RED: it says that the conversation loses its fill)', { mg, mr });
  login(H, 'conv-1', 'ned', { origin: SSO }); const both = (S = H) => { const m = S.logins.mergeWordsFor(`web-login:${SITE}#alice`, `web-login:${SSO}#ned`); return `${m.ok}, ${m.ownerLoses || 'none'}`; }, bt = both(), br = both(H.on(VT, copyOf(LF, ' && xm.owner !== (km && km.owner) ? xOwner', ' ? xOwner', 'merge-one-word')));
  ok(bt === 'true, none' && br === 'true, conv-1', 'nor do two stored under one id, before and after it changed: whoever has that id fills either (RED: it is said to lose one)', { bt, br });
  H.v.close();
}

console.log('⑥ NOT KNOWN JUST NOW');
{
  const H = await hub(); login(H, 'conv-1', 'alice'); H.logins.addOwn({ origin: SITE, username: 'carol', password: PW2 }, { who: 'owner' }); seed(H, 's1', 'conv-1'); H.v.secretPut('totp:pers', JSON.stringify(T.valueOf({ seed: SEED }, { now: H.clock, source: 'manual' }).value), { kind: 'manual' });
  H.at(LATE); H.names = held; const NAMES = ['alice', 'carol', 'nobody'], ask = (S = H) => NAMES.map((u) => { const r = fill(H, 'conv-2', `shop.example.test#${u}/password`, {}, S); return `${r.code}: ${r.error}`; }), code = (S = H) => ['s1', 'pers', 'none'].map((x) => codeOf(H, 'conv-2', x, S)).join();
  const g = ask(), c = code(), bare = fill(H, 'conv-2', 'shop.example.test/password'), away = fill(H, 'conv-2', 'other.example.test/password', { tabOrigin: 'https://other.example.test' });
  ok(new Set(g).size === 1 && g[0].startsWith('owner_unread: whether a saved login') && /run the same command again then/.test(g[0]) && c === 'owner_unread,owner_unread,owner_unread' && bare.code === 'owner_unread' && away.code === 'owner_unread', 'the list of the changes held: one of its own, one of the person\'s and one that is not there are answered alike, so nothing tells which stands', { g, c, bare: bare.code, away: away.code });
  const fk = said(fill(H, WAITS, ALICE)), fr = said(fill(H, WAITS, ALICE, {}, H.on(VT, copyOf(LF, 'convs: conv && ((facts && facts.conversationKeys) || []).map(String).includes(str(conv)) ? [str(conv)] : [] }', 'convs: conv ? [str(conv)] : [] }', 'login-fork-asks'))));
  ok(fk === 'login_not_granted' && fr === 'owner_unread', 'a fork that waits has no id of its own to ask by: it is told «not granted», now too (RED: it is asked about as if it had one)', { fk, fr });
  // a refusal with a cause of its own says that one: the same store that holds the list knows no group just now, and the owner may have left the conversation out by name
  H.logins.addOwn({ origin: SITE, username: 'gus', password: PW2 }, { who: 'owner' }); H.logins.addOwn({ origin: SITE, username: 'ivy', password: PW2 }, { who: 'owner' }); H.logins.grant(`web-login:${SITE}#gus`, 'this-account', 'group:T-1'); H.logins.grant(`web-login:${SITE}#ivy`, 'this-account', 'everyone', { except: ['session:conv-2'] });
  const inHeld = (user, S = H) => { const q = asks('conv-2'), r = S.logins.resolveFill({ tabOrigin: SITE, spec: `shop.example.test${user}/password`, ...q, facts: { ...q.facts, groupsUnreadable: 'held' } }); return r.code === 'login_not_granted' ? r.grant : r.code; }, WHO = ['#gus', '#ivy', '#nobody'];
  const cz = WHO.map((u) => inHeld(u)), czr = WHO.map((u) => inHeld(u, H.on(VT, copyOf(LF, "require('../browser-login.js')", `require(${JSON.stringify(M.write(BF, anchored(read(BF), "(['excepted', 'groups_unreadable', 'unknown_shape'].includes(code) ? null : ownerRefusal(", '(false ? null : ownerRefusal(', 'cause-hidden'), 'cause-hidden-bl'))})`, 'cause-hidden'))));
  ok(cz.join() === 'groups_unreadable,excepted,owner_unread' && czr.join() === 'owner_unread,owner_unread,owner_unread', 'a login a Task Group may open, and one the owner left this conversation out of: refused by that cause, which waiting or asking again answers; the rest as not known just now (RED: all three are told to ask again)', { cz, czr });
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
  const routes = {}, app = new Proxy({}, { get: (_, verb) => (p, ...f) => { if (typeof p === 'string') routes[`${String(verb)} ${p}`] = f[f.length - 1]; } });
  const live = new Map(['conv-2', 'conv-7'].map((id) => [`sess-${id}`, { agentToken: ['vsst', id].join('_'), claudeSessionId: id, backendSessionId: id, _webuiId: `sess-${id}`, _browserKey: id === 'conv-2' ? 'bk-0000000a' : 'bk-0000000b' }]));
  const callerOf = (t) => { if (t.endsWith('_wait-1')) return who('conv-1', { name: 'wait-1', conv: null, scope: 'sess-wait-1' }); for (const s of live.values()) if (s.agentToken === t) return who(s.claudeSessionId, { name: s.claudeSessionId }); return null; };
  R('src/routes/vault.js').registerVaultRoutes(app, { vault: H.v, activeSessions: live, totp: H.totp, logins: H.logins, callerOf });
  const call = async (key, id, { params = {}, body = {} } = {}) => { let out = null, code = 200; const res = { set() { return res; }, once() { }, status(c) { code = c; return res; }, json(j) { out = j; return res; } }; await routes[key]({ headers: { authorization: `Bearer ${['vsst', id].join('_')}` }, params, body, query: {}, method: 'POST', socket: {} }, res); return { status: code, ...out }; };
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
  // the browser's fill: the route's own facts reach the store
  const RB = R('src/routes/browser.js'), seen = [], hears = (Rm) => { Rm.setup({ keeper: { held: () => false }, activeSessions: live, tasksForSession: () => [], dialogs: { fillVaultField: async () => ({ ok: false }), precheckVaultFill: (q) => { seen.push(q); return H.logins.resolveFill({ ...q, tabOrigin: '', skipOrigin: true, checkOnly: true }); } } }); return Rm.router.stack.find((l) => l.route && l.route.path === '/api/agent/browser/fill-vault').route.stack.slice(-1)[0].handle; };
  const door = hears(RB), press = async (names, to = door) => { H.names = names; let out = null, st = 200; const res = { set() { return res; }, status(c) { st = c; return res; }, json(j) { out = j; return res; } }; await to({ headers: { authorization: `Bearer ${['vsst', 'conv-2'].join('_')}` }, body: { target: '#pw', spec: ALICE, prepare: true }, query: {}, socket: {} }, res); return `${st} ${out && out.ok ? 'may' : out && out.code}`; };
  const pr = [await press(moved), await press(learned), await press(held)].join(' / ');
  ok(pr === '200 may / 409 owner_not_shown / 503 owner_unread' && seen.every((q) => q.conv === 'conv-2' && q.facts.conversationKeys.includes('conv-2')), 'the browser\'s fill hands the store the conversation by the id it has now: it may, or is refused by the same names', { pr, seen: seen.length });
  const pw = await press(moved, hears(M.load('src/routes/browser.js', anchored(read('src/routes/browser.js'), 'const conv = cid ? String(cid) : f.sessionId;', 'const conv = f.sessionId;', 'fill by its window'), 'fill-by-window')));
  ok(pw === '403 login_not_granted', 'RED, the fill hands over the window\'s id: what the conversation stored before is not its own', pw);
  H.v.close();
}

console.log('⑧ THE WIRING, AND ONE ASK');
{
  const W = read('src/server/mounts-plugins-wiring.js'), made = (file) => { const i = W.indexOf(`require('./${file}').create(`); return i < 0 ? '' : W.slice(i, W.indexOf('\n', W.indexOf('log: (m)', i))); }, HANDS = 'namesNow: (list) => openedNamesNow.owners(list)';
  ok(made('vault-totp.js').includes(HANDS) && made('browser-logins.js').includes(HANDS) && W.split(HANDS).length === 4, 'the hub hands both stores the list it hands the run of a command', [made('vault-totp.js').length, made('browser-logins.js').length]);
  const own = ['src/server/vault-run-door.js', TF, LF].map((f) => [read(f).includes("require('./stored-by.js')"), /(?<![.\w])namesNow\(/.test(read(f))]);
  ok(JSON.stringify(own) === '[[true,false],[true,false],[true,false]]', 'the three doors ask that list in one file, and none of them by itself', own);
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 15 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
