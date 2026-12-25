#!/usr/bin/env node
// test-vault-ask-goes-on.mjs — WHAT A PERSON GIVES TO THE CONVERSATION THAT ASKED GOES TO THAT CONVERSATION, WHATEVER IT IS CALLED BY THEN (row B-0b2c, 主开发 r17511, lane bl-fleet).
// An agent asks for a secret, and its card waits for the person, for days if need be. A resume as a copy gives that conversation another id meanwhile, and the earlier id, opened again, is another
// conversation. The release gave the right by the id the card had kept: the earlier one could sign in, nobody had asked for that; the one that had asked could not, and was not told either.
// The rule is a draft's (row B-8e40): one act, one doer, looked for by the id it asked under AND by when it asked (src/server/stored-by.js doersNow).
// THE RIG: a real vault a scene, the real For-you store, the real stores of the logins, the codes and the grants, the real run door (whose runs may use what was pasted), the real list of the changes
// (conv-1 goes on as conv-2 at T1), all at the suite's clock; the stash and the windows are the suite's. No page, no browser, no program, no command is run.
//   ① a login's right · ② the login picked from the vault, a two-step code · ③ the eight hours, what the card says of them, and whose line the use is · ④ not known just now, not shown · ⑤ its open asks · ⑥ its ten quiet minutes
//   ⑦ the marks of a receipt · ⑧ the route and the wiring
//   A RED CONTROL stands beside each rule, by a changed copy of the line it lives on.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), R = (rel) => require(path.join(REPO, rel));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`); } };
const M = mutantCopies('ask-goes-on', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), PF = 'src/server/vault-paste-door.js', RF = 'src/routes/vault.js', WF = 'src/server/mounts-plugins-wiring.js', VF = 'src/vault-paste.js';
/** a copy of the paste door with some places changed, each there once */
const copyOf = (tag, ...cuts) => M.load(PF, cuts.reduce((t, [from, to]) => anchored(t, from, to, tag), read(PF)), tag);
const DOOR = R(PF), VE = R('src/server/vault-engine.js'), VT = R('src/server/vault-totp.js'), LG = R('src/server/browser-logins.js'), GS = R('src/server/grants-store.js'), RUN = R('src/server/vault-run-door.js'), VC = R('src/server/vault-contents.js'), HOLD = R('src/server/groups-hold.js'), WAITS = R('src/server/waiting-follow.js');
const { TaskGroupManager } = R('src/task-groups.js'), { UserTodoManager } = R('src/user-todos.js'), P = R('src/vault-paste.js');

const ROOT = scratchDir('ask-goes-on'), T0 = Date.parse('2026-10-20T12:00:05Z'), T1 = T0 + 3600e3, LATE = T1 + 60e3, MIN = 60e3;
const SITE = 'https://shop.example.test', SSO = 'https://sso.example.test', HOST = 'api.example.test';
const PW = 'made-up-second-1', PW1 = 'Made!up-first-9', SEED = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', VALUE = 'made-up-value-of-the-suite';   // all made up here
let n = 0;
/** the Task Groups' store over a list of changes ([from, to, at, until?]), asked as the hub asks it */
function namesOf(...moves) {
  const later = {}; for (const [from, to, ...t] of moves) (later[`claude:${from}`] = later[`claude:${from}`] || []).push([`claude:${to}`, ...t]);
  const dir = path.join(ROOT, 'n' + (++n)); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'task-groups.json'), JSON.stringify({ version: 1, tasks: {}, later }));
  const tasks = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home'), onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
  return HOLD.namesOver({ getTasks: () => tasks }).owners;
}
const moved = namesOf(['conv-1', 'conv-2', T1]), stays = namesOf(), learned = namesOf(['conv-1', 'conv-2', T1, T1 + 100]), held = () => null;
const run = (id) => id.replace(/\W/g, '').padEnd(24, '0'), EACH = ['conv-1', 'conv-2', 'conv-7'];
/** a caller as the doors hand it, in its window (w-1 is the one the card was asked from; conv-1 opened again stands in w-3) */
const who = (id, scope = { 'conv-1': 'w-1', 'conv-2': 'w-2' }[id] || `w-${id.slice(5)}`) => ({ conversationId: id, conv: id, sessionKey: `claude:${id}`, scope, name: 'Lane asker', groups: [], live: true, run: run(id) }), AGAIN = () => who('conv-1', 'w-3');
const tick = async () => { for (let i = 0; i < 3; i++) await new Promise((f) => setImmediate(f)); };

/** one hub: `H.names` = the list it asks, `H.clock` = the time, `H.live` = the windows that run, `H.stash` = what was left for a conversation's next turn */
async function hub(PD = DOOR, { names = moved, live = [['w-2', 'conv-2'], ['w-3', 'conv-1']], quiet = false } = {}) {
  const dir = path.join(ROOT, 'v' + (++n)); fs.mkdirSync(dir, { recursive: true });
  const H = { clock: T0, names, live, stash: [], logs: [], disk: null, lifts: [], heard: [], unread: false }, now = () => H.clock, log = (m) => H.logs.push(String(m));
  H.v = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, now, register: false, bcast() { } });
  await H.v.setup(PW);
  H.grants = GS.create({ memory: true }); H.todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, now });
  H.totp = VT.create({ dataDir: dir, vault: H.v, now }); H.logins = LG.create({ vault: H.v, grants: () => H.grants, now });
  H.run = RUN.create({ dataDir: dir, vault: H.v, sources: { secrets: () => VC.secretSource({ vault: H.v }) }, userTodos: H.todos, log, now });
  // the stash: on disk at once, or (`H.disk`, a set of «id ref») in memory only until its lift
  const deliver = { stashFor: (cid, e) => { H.stash.push({ cid, ...e }); return H.disk ? { stored: false, why: 'held by the suite' } : { stored: true }; }, stashOnDisk: (cid, ref) => !!H.disk && H.disk.has(`${cid} ${ref}`), stashHeld: () => (H.unread ? { code: 'EIO' } : null), onStashLift: (fn) => { H.lifts.push(fn); }, onStashLanded() { }, onStash() { } };
  const once = new Proxy(H.todos, { get: (t, k) => (k === 'onStatus' ? () => { } : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });   // a door whose hub has ended hears nothing more
  H.open = (Mod, more = {}) => Mod.create({ vault: H.v, userTodos: H.todos, deliver, vaultRun: H.run, logins: H.logins, totp: H.totp, runOf: (cid) => run(cid), namesNow: (l) => H.names(l), whenNames: (fn) => { H.heard.push(fn); }, windows: () => H.live.map(([scope, conv]) => ({ scope, conv })), now, log, ...more });
  H.door = H.open(PD, quiet ? { userTodos: once } : {}); H.at = (t) => { H.clock = t; return H; };
  return H;
}
/** the scene is over: what it said, read before its vault is closed */
const end = (H, said) => { H.v.close(); return said; };
const formed = (r, what) => { if (!r || !r.ok) throw new Error(`NOT FORMED: ${what}: ${(r && r.code) || 'no answer'}`); return r; };
const ask = (H, body, by = who('conv-1'), D = H.door) => D.request({ caller: by, words: 'something the suite made up', purpose: 'a leg of the suite', ...body });
const LOGIN = { kind: 'login', hosts: SITE }, CODE = { kind: 'totp', name: 'build-box' }, KEY = { kind: 'apikey', name: 'Payments', hosts: HOST }, FILE = { kind: 'file', name: 'Deploy file', hosts: HOST };
const store = (more) => ({ answer: 'store', person: true, ...more }), DENY = { answer: 'deny', person: true };
const ANN = store({ login: { username: 'ann', password: PW1, allow: true } }), BOX = store({ totp: { seed: SEED, name: 'build-box', allow: true } });
/** who may sign in with ann's login, by the browser's own question */
const signs = (H) => EACH.filter((id) => H.logins.resolveFill({ tabOrigin: SITE, spec: 'shop.example.test#ann/password', facts: { conversationKeys: [id, `webui:${id}`], groupIds: [] }, conv: id, actor: id, owners: [id] }).ok).join('+') || 'nobody';
/** …who may read the code, and who has a standing row on a login */
const reads = (H) => EACH.filter((id) => { H.clock += 61e3; return H.totp.use(who(id), 'build-box').ok; }).join('+') || 'nobody';
const rowOn = (H, resource) => H.grants.rowsFor('browser-login', resource).flatMap((r) => (r.to || []).map((p) => p.key || p.id)).join('+') || 'nobody';
const told = (H, re = /$^/) => H.stash.map((e) => `${e.cid}${re.test(e.text) ? '!' : ''}`).join('+') || 'nobody';
/** THE RELEASE'S ROAD: the id the card was asked under, whoever has it by now */
const RELEASE = ['askerNow = (q) => (q.conv ? SB.doersNow(namesNow, [filedAs(q)])[0] : { unshown: true });', 'askerNow = (q) => ({ id: q.conv });'];

console.log('① A LOGIN\'S RIGHT');
{
  const scene = async (PD, { askAt = T0, by = who('conv-1'), again = false } = {}) => {
    const H = await hub(PD, { quiet: again }); H.at(askAt); const q = formed(ask(H, LOGIN, by), 'the ask'); H.at(LATE);
    const r = formed((again ? H.open(PD) : H.door).answer(q.requestId, ANN), 'the answer'); return end(H, `${r.allowed}: ${signs(H)}, told ${told(H, /user ann/)}`);
  };
  const LATER = { askAt: T1 + 5000, by: AGAIN() }, g = await scene(DOOR), red = await scene(copyOf('login-release', RELEASE));
  ok(g === 'true: conv-2, told conv-2!', 'conv-1 asked and goes on as conv-2: that one may sign in and is told so, with the user\'s name; the earlier id, opened again, may not and hears of nothing', g);
  ok(red === 'true: conv-1, told conv-1!', 'RED, the id the card was asked under (the release): the earlier id has the right and the name', red);
  const NOTIME = ['filedAs = (q) => ({ id: q.conv, at: q.at })', 'filedAs = (q) => ({ id: q.conv, at: 0 })'], l = await scene(DOOR, LATER), lr = await scene(copyOf('login-no-time', NOTIME), LATER);
  ok(l === 'true: conv-1, told conv-1!' && lr === 'true: conv-2, told conv-2!', 'asked by that id after it was opened again: the right is its own (RED, not looked at when it asked: conv-2 has it)', { l, lr });
  const s = [await scene(DOOR, { again: true }), await scene(DOOR, { ...LATER, again: true })], sr = await scene(copyOf('login-start-no-time', ["requestId: a.requestId, todoId: it.id, conv: String(a.conv || ''), at: Number(it.createdAt) || 0", "requestId: a.requestId, todoId: it.id, conv: String(a.conv || ''), at: 0"]), { ...LATER, again: true });
  ok(s.join(' / ') === 'true: conv-2, told conv-2! / true: conv-1, told conv-1!' && sr === 'true: conv-2, told conv-2!', 'a start between the ask and the answer: the card says when it was asked, and both are as before (RED, that not read back: conv-2 has the other\'s right)', { s, sr });
}

console.log('② THE LOGIN PICKED FROM THE VAULT, A TWO-STEP CODE');
{
  const pick = async (PD) => {
    const H = await hub(PD); formed(H.logins.addOwn({ origin: SSO, username: 'zoe', password: PW1 }, { who: 'owner' }), 'a login of the person\'s'); const q = formed(ask(H, LOGIN), 'the ask'); H.at(LATE);
    const r = formed(H.door.answer(q.requestId, store({ login: { useLogin: `web-login:${SSO}#zoe`, allow: true } })), 'the answer'); return end(H, `${r.allowed}: ${rowOn(H, `${SSO}#zoe`)}, told ${told(H)}`);
  };
  const code = async (PD) => { const H = await hub(PD), q = formed(ask(H, CODE), 'the ask'); H.at(LATE); const r = formed(H.door.answer(q.requestId, BOX), 'the answer'); return end(H, `${r.allowed}: ${reads(H)}, told ${told(H)}`); };
  const g = [await pick(DOOR), await code(DOOR)], BYNAME = '`session:${asker.id}`', BYID = '`session:${q.conv}`';
  ok(g.join(' / ') === 'true: conv-2, told conv-2 / true: conv-2, told conv-2', 'the site added to a login that was there, and a two-step code: the right is conv-2\'s, and conv-1, running beside it, has neither', g);
  const r = [await pick(copyOf('pick-by-id', [`logins.grant(name, 'this-account', ${BYNAME}`, `logins.grant(name, 'this-account', ${BYID}`])), await code(copyOf('code-by-id', [`totp.grant(name, [${BYNAME}]`, `totp.grant(name, [${BYID}]`]))];
  ok(r.join(' / ') === 'true: conv-1, told conv-2 / true: conv-1, told conv-2', 'RED, each of the two by the id the card kept: conv-1 has it', r);
}

console.log('③ THE EIGHT HOURS, AND WHOSE LINE THE USE IS');
{
  // what is pasted may be used by the runs of ONE window for eight hours: of the window in which the conversation that asked runs. The card was asked from w-1
  const WINDOWS = ['w-1', 'w-2', 'w-3', 'w-4'], ROWS = [
    ['it runs there still', stays, [['w-1', 'conv-1']], 'w-1'],
    ['it has gone on, in w-2; the earlier id is open again, in w-3', moved, [['w-3', 'conv-1'], ['w-2', 'conv-2']], 'w-2'],
    ['it has gone on and runs nowhere', moved, [['w-3', 'conv-1']], ''],
    ['…and w-1 shows the earlier id, opened again', moved, [['w-1', 'conv-1']], ''],
    ['w-1 shows another conversation by now, for its chat was cleared', stays, [['w-1', 'conv-9']], ''],
    ['…and it runs in w-4', stays, [['w-1', 'conv-9'], ['w-4', 'conv-1']], 'w-4'],
    ['not known just now, w-1 shows it still', held, [['w-1', 'conv-1']], 'w-1'],
    ['not known just now, w-1 is closed, and w-3 shows the id it asked under', held, [['w-3', 'conv-1']], ''],
    ['not shown, and w-1 shows it still', learned, [['w-1', 'conv-1'], ['w-2', 'conv-2']], 'w-1'],
    ['not shown, and w-1 is closed', learned, [['w-3', 'conv-1'], ['w-2', 'conv-2']], ''],
  ];
  const SAVED = Object.values(P.SAVED_OF), says = (H, Q = P) => Q.cardLinesOf(H.todos.resolvedOf(P.ACTION_TYPE)[0], { end: 'stored' }).some((l) => SAVED.includes(l.key || l));
  /** → for each row: the windows whose runs may use it, whether the receipt, the closed card and the journal say so, and the windows that read the line of the use */
  const each = async (PD, body, given, rows = ROWS, Q = P) => { const out = []; for (const [, names, live] of rows) {
    const H = await hub(PD, { names, live }), q = formed(ask(H, body), 'the ask'); H.at(LATE); formed(await H.door.answer(q.requestId, given), 'the answer');
    const may = WINDOWS.filter((scope) => H.run.runnableFor({ scope, conversationId: `of-${scope}`, conv: null }).entries.length), said = /for 8 hours/.test(H.stash[0].text), uses = WINDOWS.filter((scope) => H.v.usesOf(scope).some((u) => u.door === 'paste'));
    const has = may.length > 0, wrong = [said !== has && 'the receipt', says(H, Q) !== has && 'the card', /given to nobody/.test(H.logs.join('\n')) === has && 'the journal'].filter(Boolean);
    out.push(end(H, `${may.join('+')}${wrong.length ? `, and ${wrong.join(', ')} says another thing` : ''}; ${uses.join('+')}`));
  } return out; };
  const TEXT = [KEY, store({ value: VALUE })], BYTES = [FILE, store({ file: { bytes: Buffer.from('a file the suite made up\n'), filename: 'notes.txt' } })], want = ROWS.map(([, , , w]) => `${w}; ${w}`);
  const t = await each(DOOR, ...TEXT), f = await each(DOOR, ...BYTES);
  ROWS.forEach(([name, , , w], i) => ok(t[i] === want[i] && f[i] === want[i], `${name}: ${w || 'no window, and the receipt, the closed card and the journal say so'}, a value and a file alike; the use is told ${w ? 'there' : 'to none'}`, { value: t[i], file: f[i] }));
  const W1 = copyOf('window-asked-from', ["if (typeof windows !== 'function') return q.scope;", 'return q.scope;']), r = [await each(W1, ...TEXT), await each(W1, ...BYTES)];
  ok(r.every((x) => x.every((y) => y === 'w-1; w-1')), 'RED, the window the card was asked from (the release): w-1 each time, also where it shows another conversation, or is closed and the eight hours are promised to no one', r);
  const r2 = await each(copyOf('window-else-asked-from', ["return at ? String(at.scope) : '';", 'return at ? String(at.scope) : q.scope;']), ...TEXT, [ROWS[2], ROWS[3], ROWS[4]]), r3 = await each(copyOf('window-by-the-id-alone', ['|| (who.id && shows[0]);', '|| shows[0];']), ...TEXT, [ROWS[7]]), r4 = await each(copyOf('use-asked-from', ['const usedIn = (q) => windowFor(q, askerNow(q)) || q.conv;', 'const usedIn = (q) => q.scope;']), ...TEXT, [ROWS[1], ROWS[3]]);
  ok(r2.join() === 'w-1; w-1,w-1; w-1,w-1; w-1' && r3.join() === 'w-3; w-3', 'RED: where it runs nowhere, the window it asked from: a closed one, or one that shows another conversation; the id alone looked for while the list is held, and whoever opened it again has the eight hours', { r2, r3 });
  const CARD = M.load(VF, anchored(read(VF), "(end !== 'stored' || (!given && keyOf(l) !== GRANT_NOT))", "end !== 'stored'", 'card-by-its-end'), 'card-by-its-end'), r5 = await each(DOOR, ...TEXT, [ROWS[0], ROWS[2]], CARD);
  ok(r5.join() === 'w-1; w-1,, and the card says another thing; ', 'RED, the closed card goes by its end alone: it says that the conversation may use it for eight hours, and none may', r5);
  ok(r4.join() === 'w-2; w-1,; w-1', 'RED, the line of the use where the card was asked: conv-2 looks for the receipt\'s number and has none, and another conversation reads what was pasted for it', r4);
}

console.log('④ NOT KNOWN JUST NOW, NOT SHOWN');
{
  const scene = async (PD, names, body, given, by) => {
    const H = await hub(PD, { names }), q = formed(ask(H, body), 'the ask'); H.at(LATE); const r = formed(H.door.answer(q.requestId, given), 'the answer'), e = H.stash[0], st = e.stands;
    const say = /could not be written/.test(e.text) && !/\bann\b/.test(e.text) ? 'says it could not' : 'says nothing', time = st ? `as of ${st.filedAt === T0 ? 'the ask' : '?'}, or ${st.orAt === LATE ? 'the answer' : '?'}, kept ${WAITS.standsOf(st).filedAt === T0}` : 'as of now';
    return end(H, `${r.outcome} ${r.allowed}${r.whyNot ? ` ${r.whyNot}` : ''}: ${by(H)}, ${H.stash.length} to ${e.cid} ${time}, ${say}; ${(H.logs.join('\n').match(/given to nobody \((\w+)\)/) || [])[1]}`);
  };
  const pair = async (PD, names) => [await scene(PD, names, LOGIN, ANN, signs), await scene(PD, names, CODE, BOX, reads)], u = await pair(DOOR, held), s = await pair(DOOR, learned);
  const AS = 'as of the ask, or the answer, kept true, says it could not; owner_unread', NOT = 'as of the ask, or the answer, kept true, says it could not; owner_not_shown';
  ok(u.join(' / ') === `stored false: nobody, 1 to conv-1 ${AS} / stored false owner_unread: nobody, 1 to conv-1 ${AS}`, 'the list held: what the person typed is stored and the right is nobody\'s; the receipt says so without the user\'s name, and waits under the id it asked under, dated by the ask, so that it goes on with the conversation', u);
  ok(s.join(' / ') === `stored false: nobody, 1 to conv-1 ${NOT} / stored false owner_not_shown: nobody, 1 to conv-1 ${NOT}`, 'a change learned from the records shows nothing: the same, by its own name; whoever follows what waits says whether the receipt may stand under that id (test-went-on-doors ③)', s);
  const guess = copyOf('guess', [RELEASE[0], "askerNow = (q) => ({ id: SB.doersNow(namesNow, [filedAs(q)])[0].id || q.conv });"]), gr = [...await pair(guess, held), ...await pair(guess, learned)];
  ok(gr.every((x) => /^stored true: conv-1, 1 to conv-1/.test(x)), 'RED, in doubt the id it asked under: conv-1 has every one of them', gr);
  const undated = await scene(copyOf('undated', ['stands: q.at ? { stands: { filedAt: q.at, orAt: now() } } : {}', 'stands: {}']), held, LOGIN, ANN, signs);
  ok(/1 to conv-1 as of now/.test(undated), 'RED, the receipt with no word of its time: it is dated by the answer, and is the earlier id\'s for good', undated);
}

console.log('⑤ ITS OPEN ASKS');
{
  const nth = (i) => ({ kind: 'apikey', name: `Key ${i}` }), OWN = 'agent:conv-1/deploy';
  const scene = async (PD, names = moved) => {
    const H = await hub(PD, { names }), first = [0, 1, 2, 3].map((i) => formed(ask(H, nth(i)), `the ask ${i}`).requestId); H.at(LATE);
    const say = (r) => (!r.ok ? r.code : r.already ? `open${first.includes(r.requestId) ? '' : ', another'}` : 'filed'), out = [say(ask(H, nth(0), who('conv-2'))), say(ask(H, nth(5), who('conv-2'))), say(ask(H, nth(0), AGAIN())), say(ask(H, nth(6), AGAIN()))];
    out.push(['w-2 conv-2', 'w-3 conv-1', 'w-7 conv-7', 'w-1 conv-1'].map((x) => H.door.openFor(...x.split(' ')).length).join('+')); return end(H, out.join(' / '));
  };
  const WHOSE = 'return w.unread ? list.filter((q) => q.conv === conv) :', BYID = copyOf('asks-by-id', [WHOSE, 'return true ? list.filter((q) => q.conv === conv) :']), g = await scene(DOOR), r = await scene(BYID);
  ok(g === 'open / too_many_requests / filed / filed / 4+2+0+2', 'conv-2 is told that its card waits already, has its four, and reads them; conv-1, opened again, asks for the same thing anew, and has its own two, also in the very window the others were asked from', g);
  ok(r === 'filed / filed / open / too_many_requests / 2+4+0+4', 'RED, by the id alone (the release): conv-2 files a second card beside its own, and conv-1 is told that another conversation\'s card is its own', r);
  const h = await scene(DOOR, held), hr = await scene(copyOf('asks-held-none', [WHOSE, 'return']), held);
  ok(h === 'filed / filed / open / too_many_requests / 2+4+0+4' && hr === 'filed / filed / filed / filed / 0+0+0+0', 'the list held: by the id alone, so that nobody files a card twice under one id (RED, nothing is its own then: it does)', { h, hr });
  const ls = await scene(DOOR, learned), lsr = await scene(copyOf('asks-not-shown-none', ['[...w.own, ...w.unshown.filter((q) => q.conv === conv && (inWindow === null || q.scope === inWindow))]', 'w.own']), learned), win = await scene(copyOf('reads-by-window', ['(!me && (q.conv === by || q.scope === by))', 'q.conv === by || q.scope === by']));
  ok(ls === 'filed / filed / open / too_many_requests / 2+0+0+4' && lsr === 'filed / filed / filed / filed / 2+2+0+2', 'the list does not show whose they are: each counts for whoever has the very id it was asked under, where its receipt goes too, and is read out in the window it was asked from alone (RED, nobody\'s: the same card is filed twice)', { ls, lsr });
  ok(win === 'open / too_many_requests / filed / filed / 4+2+0+6', 'RED, read out by the window: the earlier id, opened again in w-1, reads what conv-2 asks for', win);
  // a key to decrypt is asked for once, whoever asks; an entry's words too: only the one that asked is told that it is its own card
  const once = async (PD) => {
    const H = await hub(PD), ref = 'vault://secrets/keyfile:0a1b2c3d4e/file', caller = (by) => ({ caller: by, words: 'the deploy key', purpose: 'a leg of the suite', kind: 'decrypt', entry: ref });
    const vault = new Proxy(H.v, { get: (v, k) => (k === 'fileOf' ? () => ({ name: 'id_deploy', encrypted: true, derived: { publicKey: 'made up' } }) : k === 'fileDecryptReady' ? async () => ({ ok: true }) : v[k]) }), D = H.open(PD, { vault, contents: { decryptFile() { } }, vaultRun: { runnableFor: () => ({ entries: [{ ref }] }) } });
    formed(await D.request(caller(who('conv-1'))), 'the ask to decrypt'); if (!H.v.agentMint(OWN, { length: 24 }).ok) throw new Error('NOT FORMED: a value of conv-1');
    const words = (by, name) => H.door.propose({ caller: by, entry: OWN, ref: `vault://${OWN}`, seen: true, name }); formed(words(who('conv-1'), 'A better name'), 'the words proposed'); H.at(LATE);
    const say = (x) => (x.ok ? x.already || 'filed' : x.code), out = [who('conv-2'), AGAIN()].map(async (by) => `${say(await D.request(caller(by)))}, ${say(words(by, 'Another name'))}`), got = (await Promise.all(out)).join(' / '); return end(H, got);
  };
  const o = await once(DOOR), or = await once(BYID);
  ok(o === 'open, open / decrypt_asked, words_pending' && or === 'decrypt_asked, words_pending / open, open', 'a key to decrypt, an entry\'s words: conv-2 is told that the card is its own, conv-1 that another conversation asked (RED, by the id alone: the other way round)', { o, or });
}

console.log('⑥ ITS TEN QUIET MINUTES');
{
  const OWN = 'agent:conv-1/deploy';
  /** the person refuses at `no`, the list as `names` has it then; a minute later, with the change in the list, conv-2 and conv-1 opened again ask for the same thing → who is told to be quiet */
  const scene = async (PD, { askAt = T0, by = who('conv-1'), no = LATE, names = moved, after = moved, then = null, words = false } = {}) => {
    const H = await hub(PD, { names }); if (words && !H.v.agentMint(OWN, { length: 24 }).ok) throw new Error('NOT FORMED: a value of conv-1');
    const go = (who1) => (words ? H.door.propose({ caller: who1, entry: OWN, ref: `vault://${OWN}`, seen: true, name: 'A better name' }) : ask(H, KEY, who1));
    H.at(askAt); const q = formed(go(by), 'the ask'); H.at(no); formed(words ? H.door.answerWords(q.proposalId, DENY) : H.door.answer(q.requestId, DENY), 'the refusal'); H.names = after; H.at(then || Math.max(no, T1) + MIN);
    const out = []; for (const c of [who('conv-2'), AGAIN()]) { const r = go(c); if (!r.ok) out.push(r.code === 'request_quiet' ? c.conv : `${c.conv} ${r.code}`); else H.door[words ? 'answerWords' : 'answer'](r.proposalId || r.requestId, DENY); } return end(H, `${out.join('+') || 'nobody'}, told ${H.stash[0].cid}`);
  };
  const SCENES = [{}, { words: true }, { no: T1 - MIN, names: stays }, { names: held }, { askAt: T1 + 5000, by: AGAIN() }, { then: LATE + 10 * MIN + 1 }, { names: learned, after: learned }], all = async (PD) => { const out = []; for (const s of SCENES) out.push(await scene(PD, s)); return out; };
  const g = await all(DOOR), Q2 = 'conv-2, told conv-2', Q1 = 'conv-1, told conv-1';
  ok(g[0] === Q2 && g[1] === Q2, 'refused after it went on: conv-2 is quiet for that thing, and conv-1, opened again, may ask; an entry\'s words the same', g);
  ok(g[2] === 'conv-2, told conv-1' && g[3] === 'conv-2, told conv-1' && g[4] === Q1 && g[5] === 'nobody, told conv-2', 'refused before it went on, or while the list was held: the minutes go on with it; what conv-1 asked for itself is its own quiet; after ten minutes nobody\'s', g);
  ok(g[6] === Q1, 'the list does not show whose the refused one was: whoever has the very id it was asked under is quiet, and hears of it', g[6]);
  const r = await all(copyOf('quiet-by-id', ['...(who.id ? { conv: who.id, at: t } : { conv: q.conv, at: q.at })', 'conv: q.conv, at: t'])), z = await scene(copyOf('quiet-no-time', ['{ conv: who.id, at: t }', '{ conv: who.id, at: 0 }']), SCENES[4]);
  ok(r[0] === 'conv-1, told conv-2' && r[1] === 'conv-1, told conv-2' && r[3] === 'conv-1, told conv-1', 'RED, the id the card kept, as of the refusal: conv-2 asks again at once, and conv-1 is quiet for what it never asked', r);
  ok(z === 'conv-2, told conv-1', 'RED, the quiet with no word of its time: conv-1\'s own refusal keeps conv-2 quiet', z);
}

console.log('⑦ THE MARKS OF A RECEIPT');
{
  // the receipt was taken in memory only; the person's record says so until it is on disk, and by then it stands under the id the conversation has
  const scene = async (PD, { start = false, names = moved, lost = false, both = false, after = null } = {}) => {
    const H = await hub(PD, { names: stays, quiet: start }), q = formed(ask(H, KEY), 'the ask'); H.disk = new Set(); H.at(T0 + MIN); formed(H.door.answer(q.requestId, DENY), 'the refusal'); await tick();
    const mark = () => { const it = H.todos.resolvedOf(P.ACTION_TYPE).find((i) => i.action.requestId === q.requestId); return (it && it.resolvedFact && it.resolvedFact.receipt) || 'none'; }, out = [`${H.stash[0].cid} ${mark()}`];
    H.at(LATE); if (!lost) H.disk.add(`conv-2 ${q.requestId}`); H.names = names; H.unread = both; if (start) { H.lifts.length = H.heard.length = 0; H.open(PD); } else for (const fn of H.lifts) fn(); await tick(); out.push(mark());
    if (both) { H.unread = false; for (const fn of H.lifts) fn(); await tick(); out.push(mark()); }   // the stash reads first
    if (after) { H.names = after; for (const fn of H.heard) fn(); await tick(); out.push(mark()); } return end(H, out.join(' / '));   // the names are known: the one word that comes then
  };
  const ONE = copyOf('mark-one-id', ['[...new Set([o.conv, askerNow(o).id])]', '[o.conv]']), LOST = copyOf('mark-unread-lost', [' || !!askerNow(its).unread)', ')']);
  const g = [await scene(DOOR), await scene(DOOR, { start: true }), await scene(DOOR, { start: true, names: held, after: moved })], r = [await scene(ONE), await scene(ONE, { start: true })], rl = await scene(LOST, { start: true, names: held });
  ok(g.join(' | ') === 'conv-1 not-on-disk / none | conv-1 not-on-disk / none | conv-1 not-on-disk / not-on-disk / none', 'it went on with the conversation and is on disk under conv-2: the mark goes, at the stash\'s word, at a start, and once the names are known, which is after every start', g);
  ok(r.join(' | ') === 'conv-1 not-on-disk / not-on-disk | conv-1 not-on-disk / not-queued', 'RED, looked for under the id it was filed under alone: the mark stays for good, and after a start the person reads that the agent was never told', r);
  ok(rl === 'conv-1 not-on-disk / not-queued', 'RED, a start that cannot ask whose it is takes it for lost', rl);
  const GONE = { start: true, names: held, lost: true, after: moved }, BOTH = { start: true, names: held, both: true, after: moved };
  const lo = await scene(DOOR, GONE), loR = await scene(copyOf('mark-names-unheard', ["if (typeof whenNames === 'function') whenNames(onDiskNow);", '']), GONE);
  ok(lo === 'conv-1 not-on-disk / not-on-disk / not-queued' && loR === 'conv-1 not-on-disk / not-on-disk / not-on-disk', 'it never reached the disk and is under no id: once the names are known the person reads that the agent was not told (RED, that word not heard: «not on disk yet» for good, for a start asks before anybody knows the names)', { lo, loR });
  const bo = await scene(DOOR, BOTH), boR = await scene(copyOf('mark-lifted-lost', [' && !askerNow(o).unread) due(', ') due(']), BOTH);
  ok(bo === 'conv-1 not-on-disk / not-on-disk / not-on-disk / none' && boR === 'conv-1 not-on-disk / not-on-disk / not-queued / not-queued', 'the stash and the names both unread at the start, and the stash reads first: nothing is said to be lost before the names are known (RED, at the stash\'s word: «the agent was not told» of a receipt that waits for it)', { bo, boR });
}

console.log('⑧ THE ROUTE AND THE WIRING');
{
  const H = await hub(); for (const i of [0, 1]) formed(ask(H, { kind: 'apikey', name: `Key ${i}` }), 'an ask'); H.at(LATE);
  /** the route's own handler of `vibespace-vault uses`, called with what express would hand it */
  const uses = async (text, id) => {
    const RV = text ? M.load(RF, text, 'uses-by-window') : R(RF), routes = {}, app = new Proxy({}, { get: (_, verb) => (p, ...f) => { if (typeof p === 'string') routes[`${String(verb)} ${p}`] = f[f.length - 1]; } }), T = ['vsst', id].join('_');
    const [c] = [who('conv-2'), AGAIN()].filter((x) => x.conv === id), live = new Map([[c.scope, { agentToken: T, claudeSessionId: id, backendSessionId: id, _webuiId: c.scope }]]);
    RV.registerVaultRoutes(app, { vault: H.v, activeSessions: live, run: H.run, paste: H.door, callerOf: (t) => (t === T ? c : null) });
    let out = null; const res = { set() { return res; }, once() { }, status() { return res; }, json(j) { out = j; return res; } }; await routes['get /api/agent/vault/uses']({ headers: { authorization: `Bearer ${T}` }, params: {}, body: {}, query: {}, method: 'GET', socket: {} }, res);
    return out && out.ok ? out.pastes.length : `${(out && out.code) || 'no answer'}`;
  };
  const g = [await uses(null, 'conv-2'), await uses(null, 'conv-1')], r = await uses(anchored(read(RF), 'paste.openFor(caller.scope, caller.conv)', 'paste.openFor(caller.scope)', 'uses-by-window'), 'conv-2'); H.v.close();
  ok(g.join() === '2,0' && r === 0, '`vibespace-vault uses` names conv-2 its two cards that wait, asked from w-1, and conv-1 none (RED, asked by the window alone: none is told to anybody)', { g, r });
  // the hub hands the door the list and the windows; the windows' function is run over windows of three kinds
  const made = (t) => { const i = t.indexOf("require('./vault-paste-door.js').create("), s = i < 0 ? '' : t.slice(i), e = s.search(/\n\S/); return e < 0 ? s : s.slice(0, e); }, W = made(read(WF)), LIST = 'namesNow: (list) => openedNamesNow.owners(list)', HEARD = "whenNames: (fn) => require('./groups-hold.js').whenNames(fn)", FN = (/windows: (\(\) => .+?\) \}\)\)) \}\);/.exec(W) || [])[1];
  const live = new Map([['a', { _webuiId: 'w-2', claudeSessionId: 'conv-2' }], ['b', { claudeSessionId: 'conv-7' }], ['c', { _webuiId: 'w-5', isTmuxView: true, claudeSessionId: 'conv-1' }], ['d', { _webuiId: 'w-6', _forkRequested: true, _forkSourceId: 'conv-1', claudeSessionId: 'conv-1' }]]);
  const seen = FN ? new Function('activeSessions', 'require', `return (${FN})();`)(live, (p) => require(path.join(REPO, 'src/server', p))) : null;
  ok(W.includes(LIST) && W.includes(HEARD) && JSON.stringify(seen) === '[{"scope":"w-2","conv":"conv-2"},{"scope":"b","conv":"conv-7"},{"scope":"w-6","conv":null}]', 'the hub hands the paste door the list of who a conversation is by now, the word that it is known, and the windows that run: no view of another program\'s, and a fork that waits for its first message shows none of its own', { list: W.includes(LIST), heard: W.includes(HEARD), seen });
  ok(!made(anchored(read(WF), W, anchored(W, LIST, 'none: null', 'wired'), 'wired')).includes(LIST), 'RED, the list not handed over: seen by its text');
}

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 23 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
