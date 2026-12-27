#!/usr/bin/env node
// test-vault-ask-goes-on.mjs — WHAT A PERSON GIVES TO THE CONVERSATION THAT ASKED GOES TO THAT CONVERSATION, WHATEVER IT IS CALLED BY THEN (row B-0b2c, 主开发 r17511, lane bl-fleet).
// An agent asks for a secret, and its card waits for the person, for days if need be. A resume as a copy gives that conversation another id meanwhile, and the earlier id, opened again, is another
// conversation. The release gave the right by the id the card had kept: the earlier one could sign in, nobody had asked for that; the one that had asked could not, and was not told either.
// The rule is a draft's (row B-8e40): one act, one doer, looked for by the id it asked under AND by when it asked (src/server/stored-by.js doersNow).
// THE RIG: a real vault a scene, the real For-you store, the real stores of the logins, the codes and the grants, the real run door (whose runs may use what was pasted), the real list of the changes
// (conv-1 goes on as conv-2 at T1), all at the suite's clock; the stash and the windows are the suite's. No page, no browser, no program is run; one script of the suite's own, which ends at once.
//   ① a login's right · ② the login picked from the vault, a two-step code · ③ the eight hours, what the card says of them, and whose line the use is · ④ not known just now, not shown · ⑤ its open asks · ⑥ its ten quiet minutes
//   ⑦ the marks of a receipt · ⑧ the route and the wiring · ⑨ the run door's own cards: a request, a standing one, a late run card
//   A RED CONTROL stands beside each rule, by a changed copy of the line it lives on.
import { scratchDir, anchored, landingWriter } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), R = (rel) => require(path.join(REPO, rel));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra)}`}`); } };
const M = mutantCopies('ask-goes-on', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), PF = 'src/server/vault-paste-door.js', RF = 'src/routes/vault.js', WF = 'src/server/mounts-plugins-wiring.js', VF = 'src/vault-paste.js', BOX_F = 'src/lib/vault-paste-box.js';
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
const run = (id) => VT.runOfToken(id), EACH = ['conv-1', 'conv-2', 'conv-7'];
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
  H.run = RUN.create({ dataDir: dir, writer: landingWriter(), vault: H.v, sources: { secrets: () => VC.secretSource({ vault: H.v }) }, userTodos: H.todos, log, now });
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
/** new words for an entry of conv-1's own, proposed at the door `D` */
const OWN = 'agent:conv-1/deploy', proposes = (H, by = who('conv-1'), D = H.door, name = 'A better name') => { if (!H.v.secretNames().some((x) => x.name === OWN) && !H.v.agentMint(OWN, { length: 24 }).ok) throw new Error('NOT FORMED: a value of conv-1'); return D.propose({ caller: by, entry: OWN, ref: `vault://${OWN}`, seen: true, name }); };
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
    const r = formed(await H.door.answer(q.requestId, store({ login: { useLogin: `web-login:${SSO}#zoe`, allow: true } })), 'the answer'); return end(H, `${r.allowed}: ${rowOn(H, `${SSO}#zoe`)}, told ${told(H)}`);
  };
  const code = async (PD) => { const H = await hub(PD), q = formed(ask(H, CODE), 'the ask'); H.at(LATE); const r = formed(await H.door.answer(q.requestId, BOX), 'the answer'); return end(H, `${r.allowed}: ${reads(H)}, told ${told(H)}`); };
  const g = [await pick(DOOR), await code(DOOR)], BYNAME = '`session:${asker.id}`', BYID = '`session:${q.conv}`';
  ok(g.join(' / ') === 'true: conv-2, told conv-2 / true: conv-2, told conv-2', 'the site added to a login that was there, and a two-step code: the right is conv-2\'s, and conv-1, running beside it, has neither', g);
  const r = [await pick(copyOf('pick-by-id', ["logins.grant(name, 'this-account', ...holderOf(whom, asker, by)", "logins.grant(name, 'this-account', ...holderOf(whom, { id: q.conv }, by)"])), await code(copyOf('code-by-id', [`totp.grant(name, [${BYNAME}]`, `totp.grant(name, [${BYID}]`]))];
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
    const H = await hub(PD, { names, live }), q = formed(ask(H, body), 'the ask'); H.at(LATE); const hears = formed(await H.door.answer(q.requestId, given), 'the answer').notGiven === true;
    const may = WINDOWS.filter((scope) => H.run.runnableFor({ scope, conversationId: `of-${scope}`, conv: null }).entries.length), said = /for 8 hours/.test(H.stash[0].text), uses = WINDOWS.filter((scope) => H.v.usesOf(scope).some((u) => u.door === 'paste'));
    const has = may.length > 0, wrong = [said !== has && 'the receipt', says(H, Q) !== has && 'the card', /given to nobody/.test(H.logs.join('\n')) === has && 'the journal', hears === has && 'the answer'].filter(Boolean);
    out.push(end(H, `${may.join('+')}${wrong.length ? `, and ${wrong.join(', ')} says another thing` : ''}; ${uses.join('+')}`));
  } return out; };
  const TEXT = [KEY, store({ value: VALUE })], BYTES = [FILE, store({ file: { bytes: Buffer.from('a file the suite made up\n'), filename: 'notes.txt' } })], want = ROWS.map(([, , , w]) => `${w}; ${w}`);
  const t = await each(DOOR, ...TEXT), f = await each(DOOR, ...BYTES);
  ROWS.forEach(([name, , , w], i) => ok(t[i] === want[i] && f[i] === want[i], `${name}: ${w || 'no window, and the answer, the receipt, the closed card and the journal say so'}, a value and a file alike; the use is told ${w ? 'there' : 'to none'}`, { value: t[i], file: f[i] }));
  const W1 = copyOf('window-asked-from', ["if (typeof windows !== 'function') return q.scope;", 'return q.scope;']), r = [await each(W1, ...TEXT), await each(W1, ...BYTES)];
  ok(r.every((x) => x.every((y) => y === 'w-1; w-1')), 'RED, the window the card was asked from (the release): w-1 each time, also where it shows another conversation, or is closed and the eight hours are promised to no one', r);
  const r2 = await each(copyOf('window-else-asked-from', ["return at ? String(at.scope) : '';", 'return at ? String(at.scope) : q.scope;']), ...TEXT, [ROWS[2], ROWS[3], ROWS[4]]), r3 = await each(copyOf('window-by-the-id-alone', ['|| (who.id && shows[0]);', '|| shows[0];']), ...TEXT, [ROWS[7]]), USED = copyOf('use-asked-from', ['const usedIn = (q) => windowFor(q, askerNow(q)) || q.conv;', 'const usedIn = (q) => q.scope;']), r4 = await each(USED, ...TEXT, [ROWS[1], ROWS[3]]);
  ok(r2.join() === 'w-1; w-1,w-1; w-1,w-1; w-1' && r3.join() === 'w-3; w-3', 'RED: where it runs nowhere, the window it asked from: a closed one, or one that shows another conversation; the id alone looked for while the list is held, and whoever opened it again has the eight hours', { r2, r3 });
  const CARD = M.load(VF, anchored(read(VF), "(end !== 'stored' || (!given && keyOf(l) !== GRANT_NOT))", "end !== 'stored'", 'card-by-its-end'), 'card-by-its-end'), r5 = await each(DOOR, ...TEXT, [ROWS[0], ROWS[2]], CARD);
  ok(r5.join() === 'w-1; w-1,, and the card says another thing; ', 'RED, the closed card goes by its end alone: it says that the conversation may use it for eight hours, and none may', r5);
  const UNSAID = copyOf('eight-hours-unsaid', ['(grantsAsker() && !hours ? { notGiven: true } : {})', '({})']), r6 = [...await each(UNSAID, ...TEXT, [ROWS[0], ROWS[2]]), ...await each(UNSAID, ...BYTES, [ROWS[2]])];
  ok(r6.join() === 'w-1; w-1,, and the answer says another thing; ,, and the answer says another thing; ', 'RED, the answer says nothing of it: the person who gave eight hours hears «saved», and the agent alone is told that it has none', r6);
  // …and the page says it at the press, for a value and a file; the release's words where the conversation has them
  const press = async (answer, more = {}, src = read(BOX_F)) => { const at = src.indexOf('export async function postSecretAnswer('), end = src.indexOf('\n}\n', at), out = []; if (at < 0 || end < 0) throw new Error('NOT FORMED: the page\'s press'); await new Function('fetchJson', 'showToast', 't', `return ${src.slice(at + 'export '.length, end + 2)}`)(async () => answer, (words, o) => out.push(`${o ? o.type : 'plain'}: ${words}`), (k) => k)({ action: { requestId: 'q-1' } }, 'store', { value: 'x', ...more }); return out.join(' + '); };
  const FILE1 = { file: { name: 'a', size: 1, b64: 'AA==' } }, STORED = { ok: true, outcome: 'stored' }, pr = [await press({ ...STORED, notGiven: true }), await press({ ...STORED, notGiven: true }, FILE1), await press(STORED), await press(STORED, FILE1)], prR = await press({ ...STORED, notGiven: true }, {}, anchored(read(BOX_F), 'r.notGiven) {', 'false) {', 'page-says-saved'));
  ok(pr.slice(0, 2).every((x) => /^warn: Saved to the vault, but the permission for 8 hours could not be given/.test(x)) && pr.slice(2).every((x) => /^plain: Saved to the vault — the agent is told it is there/.test(x)) && prR === pr[2], 'the page says it at the press: saved, and the eight hours could not be given (RED, that fact not read: «saved» alone)', { pr, prR });
  ok(r4.join() === 'w-2; w-1,; w-1', 'RED, the line of the use where the card was asked: conv-2 looks for the receipt\'s number and has none, and another conversation reads what was pasted for it', r4);
  // …a value for a field of an Integrations row: no right, and the line of its use goes the same way. And who asked stands on a stored entry by the id it has now
  const field = async (PD, [, names, live]) => { const H = await hub(DOOR, { names, live, quiet: true }), D = H.open(PD, { integrations: { setIntegration() { }, publicView: () => ({ source: 'none', set: {} }) } }), q = formed(ask(H, { into: 'llm.apiKey' }, who('conv-1'), D), 'the ask'); H.at(LATE); formed(D.answer(q.requestId, store({ value: VALUE })), 'the answer'); return end(H, WINDOWS.filter((scope) => H.v.usesOf(scope).some((u) => u.door === 'paste')).join('+') || 'none'); };
  const fi = [await field(DOOR, ROWS[1]), await field(DOOR, ROWS[3])], fiR = [await field(USED, ROWS[1]), await field(USED, ROWS[3])];
  ok(fi.join() === 'w-2,none' && fiR.join() === 'w-1,w-1', 'a value for an Integrations field: the line of its use stands where the conversation runs now, or nowhere (RED, where the card was asked)', { fi, fiR });
  const asked = async (PD, body, given) => { const H = await hub(PD), q = formed(ask(H, body), 'the ask'); H.at(LATE); formed(await H.door.answer(q.requestId, given), 'the answer'); return end(H, H.v.secretNames().filter((x) => x.askedBy).map((x) => x.askedBy.conv).join('+') || 'nobody'); };
  const by = [await asked(DOOR, ...TEXT), await asked(DOOR, ...BYTES)], byR = [await asked(copyOf('value-asked-by-as-filed', ['askerNow(q).id || q.conv, name: who } });\n', 'q.conv, name: who } });\n']), ...TEXT), await asked(copyOf('file-asked-by-as-filed', ['askerNow(q).id || q.conv, name: who } }); }', 'q.conv, name: who } }); }']), ...BYTES)];
  ok(by.join() === 'conv-2,conv-2' && byR.join() === 'conv-1,conv-1', 'a stored value and a stored file name conv-2 as the one that asked (RED each, as the card was filed: conv-1, another one by now)', { by, byR });
}

console.log('④ NOT KNOWN JUST NOW, NOT SHOWN');
{
  const timeOf = ({ stands: st }) => (st ? `as of ${st.filedAt === T0 ? 'the ask' : '?'}, or ${st.orAt === LATE ? 'the answer' : '?'}, kept ${WAITS.standsOf(st).filedAt === T0}` : 'as of now');
  const scene = async (PD, names, body, given, by) => {
    const H = await hub(PD, { names }), q = formed(ask(H, body), 'the ask'); H.at(LATE); const r = formed(await H.door.answer(q.requestId, given), 'the answer'), e = H.stash[0], time = timeOf(e);
    const say = /could not be written/.test(e.text) && !/\bann\b/.test(e.text) ? 'says it could not' : 'says nothing';
    return end(H, `${r.outcome} ${r.allowed}${r.whyNot ? ` ${r.whyNot}` : ''}: ${by(H)}, ${H.stash.length} to ${e.cid} ${time}, ${say}; ${(H.logs.join('\n').match(/given to nobody \((\w+)\)/) || [])[1]}`);
  };
  const pair = async (PD, names) => [await scene(PD, names, LOGIN, ANN, signs), await scene(PD, names, CODE, BOX, reads)], u = await pair(DOOR, held), s = await pair(DOOR, learned);
  const AS = 'as of the ask, or the answer, kept true, says it could not; owner_unread', NOT = 'as of the ask, or the answer, kept true, says it could not; owner_not_shown';
  ok(u.join(' / ') === `stored false: nobody, 1 to conv-1 ${AS} / stored false owner_unread: nobody, 1 to conv-1 ${AS}`, 'the list held: what the person typed is stored and the right is nobody\'s; the receipt says so without the user\'s name, and waits under the id it asked under, dated by the ask, so that it goes on with the conversation', u);
  ok(s.join(' / ') === `stored false: nobody, 1 to conv-1 ${NOT} / stored false owner_not_shown: nobody, 1 to conv-1 ${NOT}`, 'a change learned from the records shows nothing: the same, by its own name; whoever follows what waits says whether the receipt may stand under that id (test-went-on-doors ③)', s);
  const guess = copyOf('guess', [RELEASE[0], "askerNow = (q) => ({ id: SB.doersNow(namesNow, [filedAs(q)])[0].id || q.conv });"]), gr = [...await pair(guess, held), ...await pair(guess, learned)];
  ok(gr.every((x) => /^stored true: conv-1, 1 to conv-1/.test(x)), 'RED, in doubt the id it asked under: conv-1 has every one of them', gr);
  const undated = await scene(copyOf('undated', ['SB.leftFor(askerNow(q), filedAs(q), now())', 'SB.leftFor(askerNow(q), { id: q.conv }, now())']), held, LOGIN, ANN, signs);
  ok(/1 to conv-1 as of now/.test(undated), 'RED, the receipt with no word of its time: it is dated by the answer, and is the earlier id\'s for good', undated);
  const words = async (PD) => { const H = await hub(PD, { names: held }), q = formed(proposes(H), 'the words proposed'); H.at(LATE); formed(H.door.answerWords(q.proposalId, DENY), 'the refusal'); return end(H, `${H.stash.length} to ${H.stash[0].cid} ${timeOf(H.stash[0])}`); };
  const wo = await words(DOOR), woR = await words(copyOf('words-undated', ['to = toldAs(w), st =', 'to = { conv: w.conv, stands: {} }, st =']));
  ok(wo === '1 to conv-1 as of the ask, or the answer, kept true' && woR === '1 to conv-1 as of now', '…and the receipt of new words for an entry has both its times too (RED, as of now)', { wo, woR });
}

console.log('⑤ ITS OPEN ASKS');
{
  const nth = (i) => ({ kind: 'apikey', name: `Key ${i}` });
  const scene = async (PD, names = moved) => {
    const H = await hub(PD, { names }), first = [0, 1, 2, 3].map((i) => formed(ask(H, nth(i)), `the ask ${i}`).requestId); H.at(LATE);
    const say = (r) => (!r.ok ? r.code : r.already ? `open${first.includes(r.requestId) ? '' : ', another'}` : 'filed'), out = [say(ask(H, nth(0), who('conv-2'))), say(ask(H, nth(5), who('conv-2'))), say(ask(H, nth(0), AGAIN())), say(ask(H, nth(6), AGAIN()))];
    out.push(['w-2 conv-2', 'w-3 conv-1', 'w-7 conv-7', 'w-1 conv-1'].map((x) => H.door.openFor(...x.split(' ')).length).join('+')); return end(H, out.join(' / '));
  };
  const WHOSE = "=> SB.ownOf(namesNow, conv, now(), all.filter((q) => q.conv), filedAs);", READ = 'own = new Set(w.own), may = new Set(w.unread ? asked : w.unshown);', BYID = copyOf('asks-by-id', [WHOSE, '=> all.filter((q) => q.conv === conv);'], [READ, 'own = new Set(asked.filter((q) => q.conv === me)), may = new Set();']), g = await scene(DOOR), r = await scene(BYID);
  ok(g === 'open / too_many_requests / filed / filed / 4+2+0+2', 'conv-2 is told that its card waits already, has its four, and reads them; conv-1, opened again, asks for the same thing anew, and has its own two, also in the very window the others were asked from', g);
  ok(r === 'filed / filed / open / too_many_requests / 2+4+0+4', 'RED, by the id alone (the release): conv-2 files a second card beside its own, and conv-1 is told that another conversation\'s card is its own', r);
  const h = await scene(DOOR, held), NONE = copyOf('asks-none', [WHOSE, '=> { const list = all.filter((q) => q.conv); return list.length ? SB.doneBy(namesNow, conv, now(), list, filedAs).own : []; };']), hr = await scene(NONE, held), ANYWHERE = copyOf('reads-in-any-window', [' && q.conv === me && q.scope === by) ||', ' && q.conv === me) ||']), hw = await scene(ANYWHERE, held);
  ok(h === 'filed / filed / open / too_many_requests / 2+0+0+4' && hr === 'filed / filed / filed / filed / 2+2+0+4', 'the list held: by the id alone, so that nobody files a card twice under one id (RED, nothing is its own then: it does), and each is read out in the window it was asked from alone', { h, hr });
  ok(hw === 'filed / filed / open / too_many_requests / 2+4+0+4', 'RED, the list held and the window not asked: conv-1, opened again in w-3, reads what was asked for in w-1, which may be another conversation\'s by now', hw);
  const ls = await scene(DOOR, learned), lsr = await scene(NONE, learned), lsw = await scene(ANYWHERE, learned), win = await scene(copyOf('reads-by-window', ['(!me && (q.conv === by || q.scope === by))', 'q.conv === by || q.scope === by']));
  ok(ls === 'filed / filed / open / too_many_requests / 2+0+0+4' && lsr === 'filed / filed / filed / filed / 2+2+0+6' && lsw === 'filed / filed / open / too_many_requests / 2+4+0+4', 'the list does not show whose they are: each counts for whoever has the very id it was asked under, where its receipt goes too, and is read out in the window it was asked from alone (RED twice: nobody\'s, and the same card is filed twice; the window not asked, and that id opened again reads them)', { ls, lsr, lsw });
  ok(win === 'open / too_many_requests / filed / filed / 4+2+0+6', 'RED, read out by the window: the earlier id, opened again in w-1, reads what conv-2 asks for', win);
  // a key to decrypt is asked for once, whoever asks; an entry's words too: only the one that asked is told that it is its own card
  const once = async (PD) => {
    const H = await hub(PD), ref = 'vault://secrets/keyfile:0a1b2c3d4e/file', caller = (by) => ({ caller: by, words: 'the deploy key', purpose: 'a leg of the suite', kind: 'decrypt', entry: ref });
    const vault = new Proxy(H.v, { get: (v, k) => (k === 'fileOf' ? () => ({ name: 'id_deploy', encrypted: true, derived: { publicKey: 'made up' } }) : k === 'fileDecryptReady' ? async () => ({ ok: true }) : v[k]) }), D = H.open(PD, { vault, contents: { decryptFile() { } }, vaultRun: { runnableFor: () => ({ entries: [{ ref }] }) } });
    formed(await D.request(caller(who('conv-1'))), 'the ask to decrypt');
    const words = (by, name) => proposes(H, by, H.door, name); formed(words(who('conv-1'), 'A better name'), 'the words proposed'); H.at(LATE);
    const say = (x) => (x.ok ? x.already || 'filed' : x.code), out = [who('conv-2'), AGAIN()].map(async (by) => `${say(await D.request(caller(by)))}, ${say(words(by, 'Another name'))}`), got = (await Promise.all(out)).join(' / '); return end(H, got);
  };
  const o = await once(DOOR), or = await once(BYID);
  ok(o === 'open, open / decrypt_asked, words_pending' && or === 'decrypt_asked, words_pending / open, open', 'a key to decrypt, an entry\'s words: conv-2 is told that the card is its own, conv-1 that another conversation asked (RED, by the id alone: the other way round)', { o, or });
}

console.log('⑥ ITS TEN QUIET MINUTES');
{
  /** the person refuses at `no`, the list as `names` has it then; a minute later, with the change in the list, conv-2 and conv-1 opened again ask for the same thing → who is told to be quiet. `again`: the hub starts between the ask and the refusal */
  const scene = async (PD, { askAt = T0, by = who('conv-1'), no = LATE, names = moved, after = moved, then = null, words = false, again = false } = {}) => {
    const H = await hub(PD, { names, quiet: again }); let D = H.door; const go = (who1) => (words ? proposes(H, who1, D) : ask(H, KEY, who1, D));
    H.at(askAt); const q = formed(go(by), 'the ask'); if (again) D = H.open(PD); H.at(no); formed(words ? D.answerWords(q.proposalId, DENY) : D.answer(q.requestId, DENY), 'the refusal'); H.names = after; H.at(then || Math.max(no, T1) + MIN);
    const out = []; for (const c of [who('conv-2'), AGAIN()]) { const r = go(c); if (!r.ok) out.push(r.code === 'request_quiet' ? c.conv : `${c.conv} ${r.code}`); else D[words ? 'answerWords' : 'answer'](r.proposalId || r.requestId, DENY); } return end(H, `${out.join('+') || 'nobody'}, told ${H.stash[0].cid}`);
  };
  const SCENES = [{}, { words: true }, { no: T1 - MIN, names: stays }, { names: held }, { askAt: T1 + 5000, by: AGAIN() }, { then: LATE + 10 * MIN + 1 }, { names: learned, after: learned }], all = async (PD) => { const out = []; for (const s of SCENES) out.push(await scene(PD, s)); return out; };
  const g = await all(DOOR), Q2 = 'conv-2, told conv-2', Q1 = 'conv-1, told conv-1';
  ok(g[0] === Q2 && g[1] === Q2, 'refused after it went on: conv-2 is quiet for that thing, and conv-1, opened again, may ask; an entry\'s words the same', g);
  ok(g[2] === 'conv-2, told conv-1' && g[3] === 'conv-2, told conv-1' && g[4] === Q1 && g[5] === 'nobody, told conv-2', 'refused before it went on, or while the list was held: the minutes go on with it; what conv-1 asked for itself is its own quiet; after ten minutes nobody\'s', g);
  ok(g[6] === Q1, 'the list does not show whose the refused one was: whoever has the very id it was asked under is quiet, and hears of it', g[6]);
  const r = await all(copyOf('quiet-by-id', ['...(who.id ? { conv: who.id, at: t } : { conv: q.conv, at: q.at })', 'conv: q.conv, at: t'])), z = await scene(copyOf('quiet-no-time', ['{ conv: who.id, at: t }', '{ conv: who.id, at: 0 }']), SCENES[4]);
  ok(r[0] === 'conv-1, told conv-2' && r[1] === 'conv-1, told conv-2' && r[3] === 'conv-1, told conv-1', 'RED, the id the card kept, as of the refusal: conv-2 asks again at once, and conv-1 is quiet for what it never asked', r);
  ok(z === 'conv-2, told conv-1', 'RED, the quiet with no word of its time: conv-1\'s own refusal keeps conv-2 quiet', z);
  const AW = { ...SCENES[4], words: true, again: true }, wa = [await scene(DOOR, { words: true, again: true }), await scene(DOOR, AW)], waR = await scene(copyOf('words-start-no-time', ["proposalId: a.askId, todoId: it.id, conv: String(a.conv || ''), at: Number(it.createdAt) || 0", "proposalId: a.askId, todoId: it.id, conv: String(a.conv || ''), at: 0"]), AW);
  ok(wa.join(' / ') === `${Q2} / ${Q1}` && waR === Q2, 'a start between new words for an entry and the refusal: its card says when they were proposed, and the quiet and the word of it go by that (RED, that not read back: conv-2 is told of what conv-1, opened again, proposed)', { wa, waR });
}

console.log('⑦ THE MARKS OF A RECEIPT');
{
  // the receipt was taken in memory only; the person's record says so until it is on disk, and by then it stands under the id the conversation has
  const scene = async (PD, { start = false, names = moved, lost = false, both = false, after = null, askAt = T0, by = who('conv-1'), words = false, under = 'conv-2' } = {}) => {
    const H = (await hub(PD, { names: stays, quiet: start })).at(askAt), q = formed(words ? proposes(H, by) : ask(H, KEY, by), 'the ask'), id = q.requestId || q.proposalId; H.disk = new Set(); H.at(askAt + 10e3); formed(words ? H.door.answerWords(id, DENY) : H.door.answer(id, DENY), 'the refusal'); await tick();
    const mark = () => { const it = H.todos.resolvedOf(words ? P.WORDS_TYPE : P.ACTION_TYPE).find((i) => (i.action.requestId || i.action.askId) === id); return (it && it.resolvedFact && it.resolvedFact.receipt) || 'none'; }, out = [`${H.stash[0].cid} ${mark()}`];
    H.at(LATE); if (!lost) H.disk.add(`${under} ${id}`); H.names = names; H.unread = both; if (start) { H.lifts.length = H.heard.length = 0; H.open(PD); } else for (const fn of H.lifts) fn(); await tick(); out.push(mark());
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
  // …new words for an entry have a mark of their own, dated as they were proposed: by conv-1 opened again, which went on as conv-9
  const WM = { words: true, askAt: T1 + 5000, by: AGAIN(), names: namesOf(['conv-1', 'conv-2', T1], ['conv-1', 'conv-9', T1 + 30e3]), under: 'conv-9' }, wm = [await scene(DOOR, WM), await scene(DOOR, { ...WM, start: true })], wmR = await scene(copyOf('words-mark-no-time', ['owedReceipts.set(w.proposalId, { conv: w.conv, at: w.at,', 'owedReceipts.set(w.proposalId, { conv: w.conv, at: 0,']), WM);
  ok(wm.every((x) => x === 'conv-1 not-on-disk / none') && wmR === 'conv-1 not-on-disk / not-on-disk', 'the mark of new words goes once they are on disk under conv-9, at the stash\'s word and at a start (RED, not dated: it is looked for under conv-2, and stays for good)', { wm, wmR });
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
  // the hub hands the door the list and the windows; the windows' function is run over windows of four kinds, and each has the name that the route hands the doors for it
  const made = (t, door = 'vault-paste-door') => { const i = t.indexOf(`require('./${door}.js').create(`), s = i < 0 ? '' : t.slice(i), e = s.search(/\n\S/); return e < 0 ? s : s.slice(0, e); }, W = made(read(WF)), LIST = 'namesNow: (list) => openedNamesNow.owners(list)', HEARD = "whenNames: (fn) => require('./groups-hold.js').whenNames(fn)", FN = (/\nconst windowsNow = (\(\) => .+);\n/.exec(read(WF)) || [])[1], SHOWS = 'windows: windowsNow', V = made(read(WF), 'vault-run-door');
  const live = new Map([['a', { _webuiId: 'w-2', claudeSessionId: 'conv-2' }], ['b', { backend: 'codex', claudeSessionId: 'conv-7' }], ['c', { _webuiId: 'w-5', isTmuxView: true, claudeSessionId: 'conv-1' }], ['d', { _webuiId: 'w-6', _forkRequested: true, _forkSourceId: 'conv-1', claudeSessionId: 'conv-1' }], ['e', { _webuiId: 'w-8', backend: 'claude', mode: 'terminal', claudeSessionId: 'conv-8', _letGoAt: 1234, _letGoThreads: ['conv-1'] }]]);
  const seenBy = (f) => (f ? new Function('activeSessions', 'require', `return (${f})();`)(live, (p) => require(path.join(REPO, 'src/server', p))) : null), seen = seenBy(FN), SCOPED = "require('../window-standing.js').windowScope(s, String(s._webuiId || id))", bare = seenBy(FN && anchored(FN, SCOPED, 'String(s._webuiId || id)', 'window-by-its-page')), asked = R('src/window-standing.js').windowScope(live.get('e'), 'w-8');
  ok(asked === 'w-8.1234' && (seen || []).some((w) => w.scope === asked && w.conv === 'conv-8') && !(bare || []).some((w) => w.scope === asked) && read(RF).includes('windowScope(s, String(s._webuiId || '), 'a window whose chat was cleared goes by the name its own asks carry (RED, by its page alone: what is given for its card is given to a name nobody has)', { asked, seen, bare });
  ok(W.includes(LIST) && W.includes(HEARD) && W.includes(SHOWS) && V.includes(LIST) && V.includes(SHOWS) && JSON.stringify(seen) === '[{"scope":"w-2","conv":"conv-2","program":"claude"},{"scope":"b","conv":"conv-7","program":"codex"},{"scope":"w-6","conv":null,"program":"claude"},{"scope":"w-8.1234","conv":"conv-8","program":"claude"}]', 'the hub hands the paste door the list of who a conversation is by now, the word that it is known, and the windows that run, and the run door the list and the windows: no view of another program\'s, a fork that waits for its first message shows none of its own, and each with its agent program', { list: W.includes(LIST), heard: W.includes(HEARD), shows: W.includes(SHOWS), run: [V.includes(LIST), V.includes(SHOWS)], seen });
  ok(!made(anchored(read(WF), W, anchored(W, LIST, 'none: null', 'wired'), 'wired')).includes(LIST), 'RED, the list not handed over: seen by its text');
}

{
  // …and what the hub tells the run door of a fork that waits: found by its window, by its own name, its source for a list that leaves that one out; never by the id it shows
  const STANDS = require(path.join(REPO, 'src/window-standing.js')), factsBy = (text) => { const i = text.indexOf('const vaultUseFacts = (caller) => {\n'), e = text.indexOf('\n};\n', i); if (i < 0 || e < 0) throw new Error('NOT FORMED: what the hub tells the run door of a caller'); return new Function('activeSessions', 'getTasks', 'sessionStatusKey', 'grantMemberIds', 'require', 'windowKeys', 'windowNames', `${text.slice(i, e + 4)}\nreturn vaultUseFacts;`)(new Map([['w-6', { claudeSessionId: 'conv-1', _forkRequested: true, _forkSourceId: 'conv-1' }], ['w-1', { claudeSessionId: 'conv-1' }], ['w-2', { claudeSessionId: 'conv-2' }]]), () => null, null, null, createRequire(path.join(REPO, WF)), STANDS.windowKeys, STANDS.windowNames); };
  const say = (f) => ['webui:w-6', 'conv-1', 'conv-2', 'webui:w-9'].map((id) => { const x = f({ conversationId: id }); return `${x.conversationKeys.join('+')}${x.forkOf ? ` of ${x.forkOf}` : ''}`; }).join(' / ');
  const F = [say(factsBy(read(WF))), say(factsBy(anchored(read(WF), "namesOf(s, s._webuiId || id), groupIds,", "namesOf(s, s._webuiId || id), conversationKeys: windowKeys(s, s._webuiId || id), groupIds,", 'fork-keys')))];
  ok(F[0] === 'webui:w-6 of conv-1 / conv-1+webui:w-1 / conv-2+webui:w-2 / webui:w-9' && F[1].startsWith('conv-1+webui:w-6 of conv-1 /'), 'the hub names a waiting fork to the run door by its window alone, and its source beside it (RED, by every key of its session: it has its parent\'s rights)', F);
}

{
  const PF = 'src/lib/principal-picker.js', PM = await import(path.join(REPO, 'src/lib/principal-picker-model.js')), rosterOf = (t) => { const i = t.indexOf('export function rosterFromApp('); return new Function('PM', `${t.slice(i, t.indexOf('\n}\n', i) + 2).replace('export ', '')}; return rosterFromApp;`)(PM); };
  const APP = { sidebar: { _tasks: [], _webuiSessions: [{ id: 'w-1', name: 'The one', backendSessionId: 'conv-1' }, { id: 'w-6', name: 'A fork of it', backendSessionId: 'conv-1', early: { fork: true, started: [] } }, { id: 'w-7', name: 'Another', backendSessionId: 'conv-7' }] } }, names9 = (t) => rosterOf(t)(APP).map((r) => `${r.name}: ${r.id}`).join();
  const P9 = [names9(read(PF)), names9(anchored(read(PF), 's.early?.fork ? null : s.backendSessionId', 's.backendSessionId', 'picker-fork'))];
  // …nor do the lists that the hub hands the pickers of a key, a login and a code, nor the two of the channels. Its source is closed here: beside a source that runs it was passed over as the same one
  const LF = 'src/lib/channel-filter-editor.js', EF = 'src/lib/channel-reach-editor.js', SHUT = { sidebar: { _tasks: [], _webuiSessions: APP.sidebar._webuiSessions.slice(1) } }, fnOf = (t, head) => { const i = t.indexOf(head), e = t.indexOf('\n}\n', i); if (i < 0 || e < 0) throw new Error(`NOT FORMED: ${head}`); return t.slice(i, e + 2); }, said9 = (l) => l.filter((x) => x.kind === 'agent').map((x) => `${x.name}: ${x.id}`).join();
  const choices = (t) => said9(new Function('t', 'EVERYONE_KEY', 'groupTitle', 'archivedNamed', 'pkOf', 'principalKindText', `${fnOf(t, 'function principalChoices(')}\nreturn principalChoices;`)((k) => k, 'everyone:*', String, String, String, String)(SHUT)), named9 = (t) => said9(new Function('t', 'groupTitle', `${fnOf(t, 'function principals(app) {')}\nreturn principals;`)((k) => k, String)(SHUT));
  const subjects = (t) => { const i = t.indexOf('const conversationSubjects = () => {'), END = 'return { sessions, pages, groups, archived }; };\n', e = t.indexOf(END, i); if (i < 0 || e < 0) throw new Error('NOT FORMED: the subjects'); return new Function('getTasks', 'activeSessions', 'automationGroupsRead', 'require', `${t.slice(i, e)}${END}return conversationSubjects().sessions.map((x) => x.subject).join();`)(() => null, new Map([['w-6', { claudeSessionId: 'conv-1', _forkRequested: true, _forkSourceId: 'conv-1' }], ['w-7', { backend: 'codex', backendSessionId: 'conv-7' }]]), () => ({ ids: [], inherited: [] }), createRequire(path.join(REPO, WF))); };
  const S9 = [subjects(read(WF)), choices(read(LF)), named9(read(EF))], S9r = [subjects(anchored(read(WF), "require('../claude-lock-capture.js').addressableId(s); /* row B-0b2c: none for a fork", 's && (s.backendSessionId || s.claudeSessionId); /* row B-0b2c: none for a fork', 'subjects-fork')), choices(anchored(read(LF), 'if (!cid || s.early?.fork || out.some(', 'if (!cid || out.some(', 'choices-fork')), named9(anchored(read(EF), 'if (!cid || s.early?.fork) continue;', 'if (!cid) continue;', 'reach-fork'))];
  ok(S9.join(' / ') === 'session:conv-7 / Another: conv-7 / Another: conv-7' && S9r.join(' / ') === 'session:conv-1,session:conv-7 / A fork of it: conv-1,Another: conv-7 / A fork of it: conv-1,Another: conv-7', '…nor the lists for a key, a login, a code and a channel (RED, each: under its source\'s id)', { S9, S9r });
  ok(P9[0] === 'The one: conv-1,Another: conv-7' && P9[1] === 'The one: conv-1,A fork of it: conv-1,Another: conv-7', 'the pickers of who may use a thing offer no fork that waits for its first message (RED: it is offered under its source\'s id, and the right that is picked for it is its source\'s)', P9);
}

console.log('⑨ THE RUN DOOR\'S OWN CARDS: a request to use an entry, a standing one, a run card nobody answered in its minute');
{
  const VR = R('src/vault-run.js'), UG = R('src/server/vault-use-grants.js'), DF = 'src/server/vault-run-door.js', cut = (tag, ...cuts) => M.load(DF, cuts.reduce((t, [from, to]) => anchored(t, from, to, tag), read(DF)), tag);
  const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN); fs.writeFileSync(path.join(BIN, 'curl'), '#!/bin/sh\nexit 7\n', { mode: 0o555 });   // named on a card, started by one leg alone
  /** a run door of its own on a vault of its own, over an entry of the person's; `H.live` = the windows that run */
  const desk = async (Mod = RUN, { names = moved, live = [['w-1', 'conv-1']], kind = 'cluster', rights = true, judge = false } = {}) => {
    const dir = path.join(ROOT, 'd' + (++n)), work = path.join(ROOT, 'work' + n);   // (beside the vault's own folder: no run starts in that one)
    fs.mkdirSync(work, { recursive: true }); fs.mkdirSync(dir, { recursive: true });
    const H = { clock: T0, live, timers: [], work, names, run: path.join(dir, 'run') }, now = () => H.clock, log = () => { };
    H.v = VE.create({ dataDir: dir, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { } }, idleTimer: false, now, register: false, bcast() { } }); formed(await H.v.setup(PW), 'the vault');
    H.todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, now }); H.grants = GS.create({ memory: true }); H.at = (t) => { H.clock = t; return H; };
    const name = 'secret:' + String(n).padStart(10, '0'); formed(H.v.secretPut(name, VALUE, { prov: 'owner', label: 'Payments', kind: 'api-key', hosts: [] }), 'the entry'); H.id = `secrets:${name}#secret`; H.ref = `vault://secrets/${name}/secret`;
    H.door = Mod.create({ dataDir: dir, writer: landingWriter(), vault: H.v, sources: { secrets: () => VC.secretSource({ vault: H.v }) }, userTodos: H.todos, log, now, namesNow: (asks) => H.names(asks), windows: () => H.live.map(([scope, conv, program = 'claude']) => ({ scope, conv, program })), liveOf: (id) => H.live.some(([, c]) => c === id),
      useGrants: rights ? UG.create({ grants: () => H.grants, vault: H.v, dataDir: dir, now, log }) : null, useFacts: (c) => ({ conversationKeys: [c.conversationId], groupIds: [] }), instanceKind: () => kind, runRoot: () => H.run, agentEnv: () => ({ ...process.env, PATH: `${BIN}:${process.env.PATH}` }), isRootOwned: (p) => String(p).startsWith(BIN), ...(judge ? { policyJudge: async () => ({ ok: true, answers: [{ name: 'within_policy', probability: 0.95 }] }), policyOn: () => true } : {}),
      timers: { set: (fn, ms) => { const t = { fn, ms }; H.timers.push(t); return t; }, clear: (t) => { if (t) t.fn = null; } } });
    return H;
  };
  const BOTH = [['w-2', 'conv-2'], ['w-3', 'conv-1']];   // it went on, and its earlier id was opened again
  const want = (H, by = who('conv-1'), more = { standing: true, hosts: [HOST] }) => H.door.request({ caller: { ...by, cwd: H.work }, entry: H.ref, purpose: 'a leg of the suite', ...more });
  const given = (H) => H.grants.rowsFor('vault-use', H.id).flatMap((r) => (r.to || []).map((p) => p.key || p.id)).join('+') || [...H.door._grants.values()].map((g) => g.conv).join('+') || 'nobody';
  const over = (H, said) => { H.door.closeAll(); return end(H, said); };
  const RELEASE9 = ["if (typeof windows !== 'function') return qs.map((q) => !!liveOf(q.conv));", 'return qs.map((q) => !!liveOf(q.conv));'];
  const scene = async (Mod, { live = BOTH, askAt = T0, by = who('conv-1'), names = moved, answer = 'standing' } = {}) => {
    const H = await desk(Mod, { names }); H.live = [[by.scope, by.conv]]; H.at(askAt); const q = formed(await want(H, by, answer === 'standing' ? undefined : {}), 'the request'); H.at(LATE); H.live = live;
    const r = await H.door.answerRequest(q.askId, { answer, reauthed: true, person: true }); return over(H, `${r.ok ? r.outcome : r.code}: ${given(H)}, the card ${H.todos.get(q.todoId).status}`);
  };
  const HOURS = { answer: '8h' }, REL = cut('run-release', RELEASE9), g = [await scene(RUN), await scene(RUN, HOURS)], r = [await scene(REL), await scene(REL, HOURS)];
  ok(g.join(' / ') === 'granted: conv-2, the card done / granted: w-2, the card done', 'conv-1 asked and goes on as conv-2: the standing right is that one\'s, and the eight hours are its window\'s; the earlier id, opened again, has neither', g);
  ok(r.join(' / ') === 'granted: conv-1, the card done / granted: w-1, the card done', 'RED, «one runs that has that id» (the release): the standing right is given to the earlier id, opened again, and the eight hours to a window that is closed', r);
  const LATER = { askAt: T1 + 5000, by: AGAIN(), live: [['w-2', 'conv-2'], ['w-5', 'conv-1']] }, l = await scene(RUN, LATER), lr = await scene(cut('run-no-time', ['({ id: q.conv, at: q.namedAt || q.askedAt })', '({ id: q.conv, at: 0 })']), LATER);
  ok(l === 'granted: conv-1, the card done' && lr === 'granted: conv-2, the card done', 'asked by that id after it was opened again, and it runs in another window by now: the right is its own (RED, not looked at when it asked: conv-2 has it)', { l, lr });
  const ALONE = { live: [['w-3', 'conv-1']] }, HELD = { live: [['w-1', 'conv-1']], names: held }, a = [await scene(RUN, ALONE), await scene(RUN, HELD), await scene(RUN, { ...HELD, live: ALONE.live })], ar = await scene(cut('run-window-unseen', ['w && w.conv === q.conv ? true : null;', 'null;']), HELD);
  ok(a.join(' / ') === 'conversation_gone: nobody, the card done / granted: conv-1, the card done / conversation_gone: nobody, the card done', 'the one that asked runs nowhere, and the earlier id does: nobody has it. Whose it is not known just now: the very window it asked from has it as long as it runs, another one that shows that id has not', a);
  ok(ar === 'conversation_gone: nobody, the card done', 'RED, that window not looked at first: a request of a conversation that never changed is refused while the list cannot be read', ar);
  // a fork that waits for its first id shows its parent's: it asked from w-6, and the parent, conv-1, runs in w-1
  const FORK = { ...who('conv-1', 'w-6'), conv: null }, FORKS = [[['w-1', 'conv-1'], ['w-6', 'conv-7']], [['w-1', 'conv-1'], ['w-6', null]], [['w-6', null]], [['w-1', 'conv-1']]];
  const forks = async (Mod, more = {}) => { const out = []; for (const live of FORKS) out.push((await scene(Mod, { by: FORK, names: stays, live, ...more })).replace(', the card done', '')); return out.join(' / '); };
  const BYPARENT = cut('run-by-the-parent', ['const itself = (caller) => (caller && caller.conv === null &&', 'const itself = (caller) => (false &&']), fk = [await forks(RUN), await forks(RUN, HOURS)], fr = [await forks(BYPARENT), await forks(BYPARENT, HOURS)];
  ok(fk[0] === 'granted: conv-7 / granted: webui:w-6 / granted: webui:w-6 / conversation_gone: nobody' && fk[1] === 'granted: w-6 / granted: w-6 / granted: w-6 / conversation_gone: nobody', 'a fork asked before it had an id of its own: the right is the fork\'s, by the id it has by now or else by its window, whether its parent runs or not; with its window closed nobody has it', fk);
  ok(fr[0] === 'granted: conv-1 / granted: conv-1 / conversation_gone: nobody / granted: conv-1' && fr[1] === 'granted: w-1 / granted: w-1 / conversation_gone: nobody / granted: w-1', 'RED, filed under the id it showed: the parent has the right, and with the parent closed the fork, which runs, is told it is gone', fr);
  // …and what it HAS is its own too, as long as it waits
  const PARENT = who('conv-1'), WAITS2 = [['w-1', 'conv-1'], ['w-6', null], ['w-7', null]], has = async (Mod, giver) => {
    const H = await desk(Mod, { names: stays, live: WAITS2 }), q = formed(await want(H, giver), 'the request'); formed(await H.door.answerRequest(q.askId, { answer: 'standing', reauthed: true, person: true }), 'the answer');
    const out = []; for (const by of [FORK, PARENT]) { const listed = H.door.usesFor(by).standing.length, x = await want(H, by); out.push(`${listed} ${x.already || (x.ok ? 'a card' : x.code)}`); } return over(H, out.join(', '));
  };
  const hs = [await has(RUN, FORK), await has(RUN, PARENT)], hr = [await has(BYPARENT, FORK), await has(BYPARENT, PARENT)];
  ok(hs.join(' / ') === '1 standing, 0 a card / 0 a card, 1 standing' && hr.every((x) => x === '1 standing, 1 standing'), 'a standing right given to a fork that waits is listed to it and not asked for again, and its parent asks by itself; the parent\'s is not the fork\'s either (RED, by the id it shows: each has the other\'s)', { hs, hr });
  // an id that had gone on once before the conversation came to it: from its naming on, that id is the asker's
  const TWICE = namesOf(['conv-2', 'conv-7', T0 + 10 * MIN], ['conv-1', 'conv-2', T1]), named = async (Mod) => { const H = await desk(Mod, { names: TWICE }), q = formed(await want(H), 'the request'); H.at(LATE); H.live = [['w-2', 'conv-2']]; const seen = H.door.usesFor(who('conv-2')).requests.length; H.at(LATE + MIN); H.live = [['w-5', 'conv-2']]; const a = await H.door.answerRequest(q.askId, { answer: 'standing', reauthed: true, person: true }); return over(H, `${seen}, ${a.ok ? a.outcome : a.code}: ${given(H)}`); };
  const nm = [await named(RUN), await named(cut('run-named-no-time', ['q.namedAt || q.askedAt', 'q.askedAt']))];
  ok(nm[0] === '1, granted: conv-2' && nm[1] === '1, conversation_gone: nobody', 'it goes on as conv-2, an id that had itself gone on before that, and moves to another window: the right is conv-2\'s still (RED, asked by the time of the request: it is looked for as conv-7)', nm);
  // the ten quiet minutes, and one open request an entry
  const quiet = async (Mod, elsewhere) => {
    const H = await desk(Mod), q = formed(await want(H), 'the request'); H.at(LATE); H.live = BOTH; if (elsewhere) H.todos.setStatus(q.todoId, 'done', 'denied'); else formed(H.door.answerRequest(q.askId, { answer: 'deny', person: true }), 'the refusal');
    const x = [await want(H, who('conv-2')), await want(H, AGAIN())]; return over(H, x.map((y) => (y.ok ? 'a card' : y.code)).join());
  };
  const qu = [await quiet(RUN), await quiet(RUN, true)], qr = [await quiet(REL), await quiet(cut('run-closed-elsewhere', ["if (outcome === 'denied') askerRuns(q);", '']), true)];
  ok(qu.join(' / ') === 'request_quiet,a card / request_quiet,a card' && qr.join(' / ') === 'a card,a card / a card,a card', 'refused, or its card closed as refused by another door: conv-2 waits its ten minutes, and the earlier id opened again may ask (RED each, the quiet minutes by the window it asked from: conv-2 asks again at once)', { qu, qr });
  const one = async (Mod) => { const H = await desk(Mod); formed(await want(H), 'the request'); H.at(LATE); H.live = BOTH; const u = [who('conv-2'), AGAIN()].map((c) => H.door.usesFor(c).requests.length), x = await want(H, who('conv-2')); return over(H, `${u.join()}, then ${x.ok ? 'a second card' : x.code}`); };
  const o = [await one(RUN), await one(cut('run-second-card', ['askersRun([...requests.values()]);   // row B-0b2c: what it asked before', '// row B-0b2c: what it asked before'], ['askersRun([...requests.values()]);   // row B-0b2c: its open requests', '// row B-0b2c: its open requests']))];
  ok(o[0] === '1,0, then request_pending' && o[1] === '0,0, then a second card', 'its open request is told to conv-2, not to the earlier id, and it is not asked twice (RED, neither looked for: a second card of one conversation for one entry)', o);
  // a run card nobody answered in its minute stands for a day; its «allow once» lets ONE run of this command pass
  const comes = async (fact, what) => { for (const last = Date.now() + 10e3; !fact(); await new Promise((f) => setTimeout(f, 5))) if (Date.now() > last) throw new Error(`NOT FORMED in ten seconds: ${what}`); };   // (a slow machine starts the script, and the scrubber beside it, late)
  const runCards = (H) => { H.door.setRunnable({ id: H.id, on: true, reauthed: true }); const cards = () => H.todos.snapshot().open.filter((i) => i.action && i.action.type === 'vault-run-ask').map((i) => i.action.askId);
    return { cards, run9: async (by, before = cards(), cmd = ['curl', '-s', `https://${HOST}/v1`]) => { let r9 = null; H.door.run({ caller: { ...by, cwd: H.work }, args: ['--env', `T=${H.ref}`, '--', ...cmd], cwd: H.work }).then((x) => { r9 = x; }, (e) => { r9 = { code: e.message }; }); await comes(() => r9 || cards().length !== before.length, 'the run ends, or draws its card'); const id = cards().find((x) => !before.includes(x)); return { r: () => r9, id }; } }; };
  const late = async (Mod, { live = BOTH, by = who('conv-2'), first: asks = who('conv-1'), names = moved, keyed = false } = {}) => {
    const H = await desk(Mod, { names }), { run9 } = runCards(H);
    const first = await run9(asks); if (!first.id) throw new Error(`NOT FORMED: the run card: ${(first.r() || {}).code}`);
    H.at(T0 + VR.ASK_TTL_MS); for (const t of H.timers.filter((x) => x.fn && x.ms === VR.ASK_TTL_MS)) t.fn(); await tick(); if (!H.door._lateAsks.has(first.id)) throw new Error('NOT FORMED: the late card');
    H.at(LATE); H.live = live; const next = await run9(by), its = next.id ? 'a card of its own' : next.r().code; if (next.id) H.door.answer(next.id, { answer: 'deny' });
    const under = keyed ? `, under ${(H.door._lateAsks.get(first.id) || {}).sessionKey}, in For you under ${(H.todos.snapshot().open.find((i) => i.action && i.action.askId === first.id) || {}).sessionKey}` : '', r2 = H.door.answer(first.id, { answer: 'once', person: true }); return over(H, `${its}; ${r2.outcome || r2.code} to ${[...H.door._lateOnce.keys()].map((k) => k.split('\n')[0]).join('+') || 'nobody'}${under}`);
  };
  const la = [await late(RUN), await late(REL)];
  ok(la[0] === 'ask_pending; late-allowed to conv-2' && la[1] === 'a card of its own; late-allowed to conv-1', 'the late card is conv-2\'s: its next run asks that one again, and the owner\'s «allow once» is kept for conv-2 (RED, the release: conv-2 has a second card, and the pass is kept for the earlier id)', la);
  const CLOSED = { live: [['w-3', 'conv-1']], by: AGAIN() }, lc = [await late(RUN, CLOSED), await late(cut('run-late-holds', ['if (at || (id && (id !== q.conv || all.some((w) => w.scope === q.scope)))) goesOn(', 'if (at) goesOn(']), CLOSED)];
  ok(lc[0] === 'a card of its own; conversation_gone to nobody' && lc[1] === 'ask_pending; conversation_gone to nobody', '…and with conv-2 closed, the earlier id opened again has a card of its own for that command (RED, the card left as it was: it is told to wait for the answer to another conversation\'s card, which gives it nothing)', lc);
  // …a fork that waits shows its parent's id in the card's key too, by which a late card is found again
  const FORK2 = { ...FORK, scope: 'w-7' }, ASIDE = [{ first: FORK, by: PARENT }, { first: PARENT, by: FORK }, { first: FORK, by: FORK2 }].map((x) => ({ ...x, live: WAITS2, names: stays })), KEYPARENT = cut('run-key-of-the-parent', ['sessionKey: `webui:${caller.scope}`, forkOf:', 'forkOf:']);
  const lf = [], lk = []; for (const x of ASIDE) { lf.push(await late(RUN, x)); lk.push((await late(KEYPARENT, x)).split(';')[0]); }
  ok(lf.join(' / ') === 'a card of its own; late-allowed to webui:w-6 / a card of its own; late-allowed to conv-1 / a card of its own; late-allowed to webui:w-6' && lk.every((x) => x === 'ask_pending'), 'a fork that waits, its parent, and another fork of it: each has a card of its own for one command, and one\'s «allow once» is its own (RED, the card kept under the parent\'s key: each is told to wait for the other\'s)', { lf, lk });
  const BORN = { first: FORK, by: { ...who('conv-7', 'w-6'), sessionKey: 'codex:conv-7' }, live: [['w-1', 'conv-1'], ['w-6', 'conv-7', 'codex']], names: stays, keyed: true }, lb = [await late(RUN, BORN), await late(cut('run-program-guessed', ['goesOn(q, w.conv, q.scope, w.program);', 'goesOn(q, w.conv, q.scope);']), BORN)];
  ok(lb[0] === 'ask_pending; late-allowed to conv-7, under codex:conv-7, in For you under codex:conv-7' && lb[1] === 'ask_pending; late-allowed to conv-7, under claude:conv-7, in For you under claude:conv-7', '…once it has its id the card is found by that one, under the name of its program, in For you too (RED, a program taken for granted)', lb);
  const lbn = await late(cut('run-item-stays', ["if (/^webui:/.test(q.sessionKey || '') && its !== q.sessionKey &&", 'if (null &&']), BORN); ok(lbn.endsWith('in For you under webui:w-6'), 'RED, its item in For you left under its window: beside that conversation nobody sees it', lbn);
  // WHAT THE DOOR WAS TOLD OF conv-1 BEFORE THE CHANGE stands under that id: a command allowed once (a machine of the person's own asks once), an «always» for eight hours and one for good (a hub with no list of rights), the pass of a late «allow once».
  // The script `curl` of this suite is started here, as the only one: it ends at once
  const before = async (Mod, how, { kind = 'local', rights = true, late: isLate = false } = {}) => {
    const H = await desk(Mod, { names: stays, kind, rights }), { run9 } = runCards(H); fs.mkdirSync(H.run); const said = (x) => (x.id ? 'a card' : x.r().by || x.r().code), out = [], first = await run9(who('conv-1')); if (!first.id) throw new Error(`NOT FORMED: the run card: ${(first.r() || {}).code}`);
    if (isLate) { H.at(T0 + VR.ASK_TTL_MS); for (const t of H.timers.filter((x) => x.fn && x.ms === VR.ASK_TTL_MS)) t.fn(); await tick(); }
    formed(await H.door.answer(first.id, { person: true, reauthed: true, ...how }), 'the answer'); await comes(() => first.r(), 'the run that was allowed ends');
    const next = async (by) => { const x = await run9(by); out.push(said(x)); if (x.id) H.door.answer(x.id, { answer: 'deny' }); };
    if (!isLate) { H.at(T0 + 2 * MIN); await next(who('conv-1')); } H.at(LATE); H.names = moved; H.live = BOTH; await next(AGAIN()); await next(who('conv-2')); return over(H, out.join());
  };
  const TOLD = [[{ answer: 'once' }], [{ answer: 'always', ttl: '8h' }, { rights: false, kind: 'cluster' }], [{ answer: 'always', ttl: 'forever' }, { rights: false, kind: 'cluster' }], [{ answer: 'once' }, { late: true, kind: 'cluster' }]], ANYBODY = cut('run-told-by-the-id', ['const its = (x) => (x && toldOf(caller, x.at) ? x : null);', 'const its = (x) => x || null;']), bf = [], br = [];
  for (const x of TOLD) { bf.push(await before(RUN, ...x)); br.push(await before(ANYBODY, ...x)); }
  ok(bf.join(' / ') === 'seen,a card,a card / always,a card,a card / always,a card,a card / a card,a card', 'allowed once, «always» for eight hours, «always» for good, a late «allow once»: each is conv-1\'s as long as that one is called so; opened again after it went on, that id is asked anew, and so is conv-2', bf);
  ok(br.join(' / ') === 'seen,seen,a card / always,always,a card / always,always,a card / late,a card', 'RED, by the id alone: the earlier id, opened again, runs the command on what the person allowed another conversation', br);
  // …and one still in its minute as the id changes: its next run under the new id is told of that card
  const soon = async (Mod) => { const H = await desk(Mod), { run9 } = runCards(H); H.at(T1 - 5e3); const first = await run9(who('conv-1')); if (!first.id) throw new Error(`NOT FORMED: the run card: ${(first.r() || {}).code}`); H.at(T1 + 5e3); H.live = BOTH; const next = await run9(who('conv-2')), its = next.id ? 'a second card' : next.r().code; for (const id of [first.id, next.id]) if (id) H.door.answer(id, { answer: 'deny' }); return over(H, its); };
  const so = [await soon(RUN), await soon(cut('run-asked-in-its-minute', ['if (asks.size) askersRun([...asks.values()]);', '']))];
  ok(so[0] === 'ask_pending' && so[1] === 'a second card', 'its id changed while its card stood open: asked for the same command once more it is told of that one (RED: a second card)', so);
  // …and the person's own Allow on that card, in its minute: «Always», «Allow for 1 hour» (a command whose host nobody can read), and «Allow» where the one that asked runs nowhere
  const pressed = async (Mod, how, { live = BOTH, cmd = undefined } = {}) => { const H = await desk(Mod), { run9 } = runCards(H); fs.mkdirSync(H.run); H.at(T1 - 5e3); const first = await run9(who('conv-1'), undefined, cmd); if (!first.id) throw new Error(`NOT FORMED: the run card: ${(first.r() || {}).code}`); H.at(T1 + 5e3); H.live = live; const a = H.door.answer(first.id, { person: true, reauthed: true, ...how }), to = given(H); await comes(() => first.r(), 'the run that was answered ends'); return over(H, `${a.outcome || a.code} to ${to}`); };
  const GONE9 = "if (!askerRuns(q)) { settle(q, 'denied', 'gone'); return { ok: false, code: 'conversation_gone' }; }\n", BYID9 = GONE9.replace('askerRuns(q)', 'liveOf(q.conv)'), ALLOWR = cut('run-allow-by-the-id', [`${GONE9}    let held = null, so = null`, `${BYID9}    let held = null, so = null`]), HOURR = cut('run-hour-by-the-id', [`${GONE9}    const until = now() + VUG.WINDOW_MS;`, `${BYID9}    const until = now() + VUG.WINDOW_MS;`]);
  const PRESS = [[{ answer: 'always', ttl: '8h' }], [{ answer: 'window' }, { cmd: ['sh', '-c', `curl -s https://${HOST}/v1`] }], [{ answer: 'once' }, ALONE]], pr9 = [], pr9R = []; for (const x of PRESS) { pr9.push(await pressed(RUN, ...x)); pr9R.push(await pressed(x[0].answer === 'window' ? HOURR : ALLOWR, ...x)); }
  ok(pr9.join(' / ') === 'always to conv-2 / window to conv-2 / conversation_gone to nobody' && pr9R.join(' / ') === 'always to conv-1 / window to conv-1 / allowed to nobody', 'its id changed while its card stood open, and the person allows it: always, and for one hour, is conv-2\'s; where the one that asked runs nowhere, the command does not run (RED each, by the id of the card: the earlier id, opened again, has the right, and the command of a conversation that is gone runs)', { pr9, pr9R });
  // THE OWNER'S REVOKE of what the policy judge approves, by both its times, and the look for a fork's own id at the press (at length: test-vault-use-grants ⑱)
  const taken = async (Mod, asks, { askAt = T0, by = who('conv-1'), live = [['w-1', 'conv-1']], then = BOTH, after = then, names = moved } = {}) => {
    const H = await desk(Mod, { live, judge: true }), { run9 } = runCards(H); fs.mkdirSync(H.run); formed(H.door.setPolicy({ id: H.id, text: 'read-only status', reauthed: true }), 'the policy');
    const says = async (c) => { const x = await run9(c); if (x.id) H.door.answer(x.id, { answer: 'deny' }); return x.id ? 'a card' : x.r().by || x.r().code; };
    H.at(askAt); const first = await says(by); if (first !== 'policy') throw new Error(`NOT FORMED: the judge approves: ${first}`); H.at(LATE); H.live = then; if (!H.door.revokeApprovals({ id: H.id }).revoked) throw new Error('NOT FORMED: nothing was revoked');
    H.live = after; H.names = names; H.at(T1 + 3 * 3600e3); const out = []; for (const c of asks) out.push(await says(c)); return over(H, out.join());
  };
  const TIMES = '[...new Set([Number(x.from) || 0, Number(x.at) || 0])]', AFTER = [[who('conv-2'), AGAIN(), who('conv-7')]], ONCEMORE = [[who('conv-2'), who('conv-9')], { askAt: T1 + 5000, by: AGAIN(), names: namesOf(['conv-1', 'conv-2', T1], ['conv-1', 'conv-9', T1 + 2 * 3600e3]) }], BORN9 = [[PARENT, who('conv-7', 'w-8')], { by: FORK, live: WAITS2, then: [['w-1', 'conv-1'], ['w-6', 'conv-7']], after: [['w-1', 'conv-1']] }];
  const tk = [await taken(RUN, ...AFTER), await taken(RUN, ...ONCEMORE), await taken(RUN, ...BORN9)], tkR = [await taken(cut('revoke-by-the-act', [TIMES, '[Number(x.at) || 0]']), ...AFTER), await taken(cut('revoke-by-the-beginning', [TIMES, '[0]']), ...ONCEMORE), await taken(cut('revoke-no-look', ['    revokesNow();\n    if (userTodos)', '    if (userTodos)']), ...BORN9)];
  ok(tk[0] === 'a card,a card,policy' && tkR[0] === 'policy,a card,policy', 'approved before the change and revoked after it: conv-2 is asked, and so is that id, opened again; another one is not (RED, by the moment of the Revoke alone: conv-2 is approved again with no card)', { tk, tkR });
  ok(tk[1] === 'policy,a card' && tkR[1] === 'a card,policy', 'approved and revoked for the earlier id, opened again, which goes on as conv-9: that one is asked, and conv-2, of which nothing was revoked, is not (RED, as of the beginning: the other way round)', { tk, tkR });
  ok(tk[2] === 'policy,a card' && tkR[2] === 'a card,a card', 'a fork\'s, taken back once it has an id: written under that id at the press, so it is nobody else\'s when its window closes (RED, not looked at there: everybody is asked)', { tk, tkR });
  // two conversations that went on and are closed, each with a request for one entry: each finds its own when it is opened again. And one whose window shows another by now, for its chat was cleared
  const TWO = namesOf(['conv-1', 'conv-2', T1], ['conv-7', 'conv-8', T1]), shut = async (Mod) => { const H = await desk(Mod, { names: TWO, live: [['w-1', 'conv-1'], ['w-7', 'conv-7']] }); for (const by of [who('conv-1'), who('conv-7')]) formed(await want(H, by), 'the request'); H.at(LATE); H.live = []; H.door.usesFor(who('conv-9')); H.live = [['w-2', 'conv-2'], ['w-8', 'conv-8']]; const out = []; for (const by of [who('conv-2'), who('conv-8')]) { const x = await want(H, by); out.push(x.ok ? 'a second card' : x.code); } return over(H, out.join()); };
  const st = [await shut(RUN), await shut(cut('run-closed-in-one', ['at ? String(at.scope) : `gone:${id}`', "at ? String(at.scope) : ''"]))];
  ok(st[0] === 'request_pending,request_pending' && st[1] === 'request_pending,a second card', 'two that went on and are closed asked for one entry: opened again, each still has its one request (RED, the closed ones kept as if in one window: the second asks twice)', st);
  const cleared = async (Mod) => { const H = await desk(Mod, { names: stays }); formed(await want(H), 'the request'); H.at(LATE); H.live = [['w-1', 'conv-9']]; const by = who('conv-9', 'w-1'), seen = H.door.usesFor(by).requests.length, x = await want(H, by); return over(H, `${seen} ${x.ok ? 'a card' : x.code}`); };
  const cl = [await cleared(RUN), await cleared(cut('run-window-of-another', ['(id !== q.conv || all.some((w) => w.scope === q.scope))', '(id !== q.conv)']))];
  ok(cl[0] === '0 a card' && cl[1] === '1 request_pending', 'its window shows another conversation by now, and it runs nowhere: that one is not told of the request and asks by itself (RED, the request left with the window)', cl);
}

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 49 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
