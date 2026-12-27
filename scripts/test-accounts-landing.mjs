#!/usr/bin/env node
// test-accounts-landing — B-574d family (4) (lane lg-store-writes, 主开发 r18248): A SIGN-IN SAVED IN THE LIST OF ACCOUNTS IS WAITED FOR
// AND HOLDS NOBODY ELSE. THE LAW stands as it was (r3782): a save that carries a sign-in is in the file before the person hears that it is
// saved; a landing that fails is said as a refusal and memory never keeps what the file does not hold. What changed is who waits: the act
// alone (src/accounts.js `landed`), never the hub's loop.
// FAST, in process: the real AccountManager over scratch folders of made-up rows, each life with its own writer whose thread is a stand-in
// (scripts/fixtures/store-stand-writer.cjs) that holds a write until it is let go, or fails it.
//   A. six acts, each with its landing HELD: the loop turns, memory and the file show nothing of it, nobody is answered; let go: the answer
//      comes with the bytes in the file and the change in memory. The two acts that change memory at the press (a token taken away, a merge).
//   B. a landing REFUSED: said by name, memory never had it, a new row's folder goes; a write that lands late is written over (a key).
//   C. one act after the other: the same key pressed twice is one row.
//   D. the real doors: answered inside the hub's exit flush; a refused landing is 503 by its code; the end of a sign-in that folds a row.
//   E. the callers: no file of the hub calls an act at once, and none calls a step of an act without waiting for it.
//   F. an account on its way: while the landing is waited for, the pool's list and a start refuse it by name (主开发 r18304).
// Run: node scripts/test-accounts-landing.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { ACTS } = require('./lib/accounts-landed.cjs');
const { ok, report } = checker();
const ROOT = scratch('accounts-landing');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() { }, warn() { }, error() { } };
const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
const turn = () => new Promise((r) => setImmediate(r)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a fact waited for (bounded at 10 s: a fact that never comes is a red, never a hang) */
const until = async (f) => { for (let i = 0; i < 2000; i++) { if (f()) return true; await sleep(5); } return false; };
const F0 = 'accounts.json';
const KEY = (c) => ['sk', 'ant', 'api03', c.repeat(80)].join('-'), OAT = (c) => ['sk', 'ant', 'oat01', c.repeat(40)].join('-');   // their shapes, built at runtime
const MUT = mutantCopies('accounts-landing', REPO);
const SRC = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
const mutant = (tag, ...cuts) => MUT.load('src/accounts.js', cuts.reduce((t, [from, to]) => anchored(t, from, to, tag), SRC), tag).AccountManager;
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const AURSRC = 'src/server/account-usage-routes.js', AUR = require(path.join(REPO, AURSRC));
const ROUTES = fs.readFileSync(path.join(REPO, AURSRC), 'utf8'), AI = require(path.join(REPO, 'src/account-identity.js'));
const lives = [];
let n = 0;
/** one life of the store: its own folder, its own writer, its own stand-in thread */
function life(AM = AccountManager, o = {}) {
  const d = path.join(ROOT, 'life-' + (++n)), S = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(d, 'stand'));
  const W = SW.create({ log: quiet, workerPath: S.path, durableMs: 8000, ...o }), data = path.join(d, 'data'); fs.mkdirSync(data, { recursive: true });
  lives.push(W);
  const am = hush(() => new AM({ dataDir: data, storeWriter: W }));
  const file = () => { try { return fs.readFileSync(path.join(data, F0), 'utf8'); } catch { return ''; } };
  return { d, S, W, am, file, row: (id) => { try { return JSON.parse(file()).accounts.find((a) => a.id === id) || null; } catch { return null; } }, mem: () => JSON.stringify(am._state) };
}
/** the list is on the disk now, whatever the writer waits for (a store whose write failed tries by itself after a second at the earliest) */
const settle = (L) => { const { left } = L.W.flushSync([path.join(L.d, 'data', F0)], { waitedBy: 'a suite of the accounts' }) || {}; if (left && left.length) throw new Error(`the harness: accounts.json did not land (${left[0].why})`); };
/** the thread has the write in its hand and stands (a fact, never a pause) */
const held = (L) => until(() => L.S.applied(F0).length > 0);

// THE ACTS that carry a sign-in: what stands before each, the act, and what the list says once it is done (read in the file's rows as in memory's)
const rowOf = (list, id) => (list.accounts || []).find((a) => a.id === id) || null;
const SCENES = [
  { name: 'a key added', act: (am) => am.adding({ name: 'Typed key', key: KEY('a') }), done: (list) => (list.accounts || []).some((a) => a.name === 'Typed key' && !!a.keyEnc) },
  { name: 'a long-lived token saved', world: (am) => am.createSubscription({ name: 'Member' }).id, act: (am, id) => am.settingOat(id, OAT('b')), done: (list, id) => !!(rowOf(list, id) || {}).oatEnc },
  { name: 'a long-lived token moved', world: (am) => { const id = am.createSubscription({ name: 'Member' }).id; am.setOat(id, OAT('c')); return { id, to: am.createSubscription({ name: 'Other' }).id }; }, act: (am, w) => am.movingOat(w.id, w.to), done: (list, w) => !!(rowOf(list, w.to) || {}).oatEnc && !(rowOf(list, w.id) || {}).oatEnc },
  { name: 'a new member\'s row', act: (am) => am.creating({ name: 'New member' }), done: (list) => (list.accounts || []).some((a) => a.name === 'New member') },
  { name: 'accounts imported', act: (am) => am.importing({ accounts: [{ id: 'acct-0a0b0c0d0e0f', name: 'Imported key', key: KEY('d') }] }), done: (list) => !!(rowOf(list, 'acct-0a0b0c0d0e0f') || {}).keyEnc },
  { name: 'an account with a sign-in removed', world: (am) => { const id = am.createSubscription({ name: 'Member' }).id; am.setOat(id, OAT('e')); return id; }, act: (am, id) => am.removing(id), done: (list, id) => !rowOf(list, id) },
];
/** the act on the hub's road with its write HELD → what was seen while it was held, and at the answer */
async function heldRun(AM, s) {
  const L = life(AM), w = s.world ? hush(() => s.world(L.am)) : null;
  await L.am.persisted(); L.S.clearApplied(F0);
  L.S.holdUntil(F0);
  let turns = 0, at = null; const before = L.mem();
  const file = () => { try { return JSON.parse(L.file()); } catch { return {}; } };
  const p = hush(() => L.am.landed(s.act(L.am, w), (e, v) => { at = { e: e && e.code, v: v === undefined ? null : v, inFile: s.done(file(), w), inMemory: s.done(L.am._state, w), turns }; }));
  for (let i = 0; i < 20; i++) { await turn(); if (!at) turns++; }
  const stood = await held(L);
  const mid = { stood, answered: !!at, turns, inFile: s.done(file(), w), memorySame: L.mem() === before };
  L.S.unhold(F0); await p; await L.am.persisted();
  return { mid, at };
}
/** an act that failed its reading in a planted copy: red there */
const redOf = async (AM, s) => { try { return await heldRun(AM, s); } catch (e) { return { threw: String(e && e.message).slice(0, 120) }; } };

console.log('A. the landing held: nobody is answered, memory and the file show nothing, and the loop turns');
for (const s of SCENES) {
  const r = await heldRun(AccountManager, s);
  ok(r.mid.stood && !r.mid.answered && r.mid.turns === 20 && !r.mid.inFile && r.mid.memorySame, `A ${s.name}, its write held on the writer's thread: no answer, the list in memory as it was, and the loop turned`, r.mid);
  ok(!!r.at && !r.at.e && r.at.inFile && r.at.inMemory, `A ${s.name}: at the answer the file holds it and memory shows it`, r.at);
}
{
  const LANDS = '        this.persisted((ok) => hear(ok ? null : notInFile(step.why, missOf(this.whyNotDurable()))));';
  const early = await redOf(mutant('answers-early', [LANDS, '        hear(null);']), SCENES[0]);
  ok(!!early.at && early.mid.answered && !early.at.inFile, 'RED CONTROL (the act goes on without its landing): «saved» is said while the file does not hold the key', early);
  const RUN = '    const run = () => new Promise((resolve, reject) => {\n';
  const AT_ONCE = mutant('waits-on-the-loop', [RUN, '    if (answer) { let v, e = null; try { v = this._atOnce(act); } catch (x) { e = x; } answer(e, v); return Promise.resolve(v); }\n' + RUN]);
  // (the write held for a time here, not until let go: this copy stands on the loop itself, and nothing of the suite could let it go)
  const L = life(AT_ONCE); L.S.hold(F0, 250); let turns = 0, at = null;
  const im = setImmediate(() => turns++); hush(() => L.am.landed(SCENES[0].act(L.am), () => { at = { turns }; })); clearImmediate(im);
  ok(!!at && at.turns === 0 && L.S.applied(F0).includes('hold'), 'RED CONTROL (the thread waited for, the release\'s way): the whole landing passes inside the press, the loop never turns', { at, applied: L.S.applied(F0) });
  const MEM = '        if (step.change) (this._coming ||= []).push(step.change);\n        let not =';
  const shows = await redOf(mutant('memory-first', [MEM, '        if (step.change) { step.change(this._state); step.change = null; }\n        let not =']), SCENES[1]);
  ok(!shows.threw && !shows.mid.memorySame, 'RED CONTROL (memory takes the token at the press): it can be handed out while no file holds it', shows);
}
{
  // a token taken away leaves memory AT THE PRESS (nothing starts on it while its landing is out); the answer waits all the same
  const L = life(), id = hush(() => { const x = L.am.createSubscription({ name: 'Member' }).id; L.am.setOat(x, OAT('f')); return x; });
  await L.am.persisted(); L.S.clearApplied(F0); L.S.holdUntil(F0); let at = null;
  const p = hush(() => L.am.landed(L.am.clearingOat(id), (e) => { at = { e, inFile: !!(L.row(id) || {}).oatEnc }; }));
  const stood = await held(L), mid = { stood, answered: !!at, handedOut: !!L.am.getOat(id), inFile: !!(L.row(id) || {}).oatEnc };
  L.S.unhold(F0); await p;
  ok(stood && !mid.answered && !mid.handedOut && mid.inFile && !!at && !at.e && !at.inFile, 'A a long-lived token taken away: out of memory from the press on, and said only once the file lost it', { mid, at });
}
/** a sign-in of its own in a member's folder, as the program leaves it */
const signIn = (am, id, email = null) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-' + id, refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 864e5, subscriptionType: 'max', ...(email ? { email } : {}) } }), { mode: 0o600 });
/** two rows of one account: the one that stays holds a long-lived token (so its landing is waited for), the new one has just signed in */
const twoOfOne = (L) => hush(() => { const into = L.am.createSubscription({ name: 'one@example.com' }).id; L.am.setOat(into, OAT('m')); const from = L.am.createSubscription({ name: 'New' }).id; signIn(L.am, from, 'one@example.com'); return { into, from }; });
{
  // a merge moves files first, so memory has it from the press on (no undo); the answer waits all the same
  const L = life(), w = twoOfOne(L); await L.am.persisted(); L.S.clearApplied(F0); L.S.holdUntil(F0); let at = null;
  const p = hush(() => L.am.landed(L.am.merging(w.from, w.into, { preferFromCreds: true }), (e, v) => { at = { e: e && e.code, into: v && v.id, inFile: !!L.row(w.from) }; }));
  const stood = await held(L), mid = { stood, answered: !!at, rows: L.am._state.accounts.length, inFile: !!L.row(w.from) };
  L.S.unhold(F0); await p;
  ok(stood && !mid.answered && mid.rows === 1 && mid.inFile && !!at && !at.e && at.into === w.into && !at.inFile, 'A two rows of one account folded into one, the write held: one row in memory from the press on, and said only once the file has it', { mid, at });
}

console.log('B. a landing refused: said by name, and memory never had it');
const refusedRun = async (AM, s) => {
  const L = life(AM, { durableMs: 400 }), w = s.world ? hush(() => s.world(L.am)) : null; await L.am.persisted();
  const before = L.mem(); L.S.failOn(F0, true); let e = null, v = null;
  try { v = await hush(() => L.am.landed(s.act(L.am, w))); } catch (x) { e = x; }
  const same = L.mem() === before;
  L.S.failOn(F0, false); hush(() => L.am._save()); settle(L);   // the next write of the list, whoever asks for it
  let list = {}; try { list = JSON.parse(L.file()); } catch { }
  return { code: e && e.code, owed: !!(e && e.landingOwed), same, inFile: s.done(list, w), v };
};
const REFUSED = SCENES.slice(0, 5), was = await Promise.all(REFUSED.map((s) => refusedRun(AccountManager, s)));
for (const [i, s] of REFUSED.entries()) {
  const r = was[i];
  ok(r.code === 'not-durable' && !r.owed && r.same && !r.inFile, `B ${s.name}, the storage refusing: the refusal by its code, the list in memory as it was before the press, and the next write holds nothing of it`, r);
}
{
  const r = await refusedRun(AccountManager, SCENES[5]);
  ok(r.code === 'not-durable' && r.owed && !r.same && r.inFile, 'B an account with a sign-in removed, the storage refusing: an act with no undo finishes and says what is owed to the file (r3977 (2)); the next write pays it', r);
  const rx = await refusedRun(mutant('keeps-refused', ['      if (!miss || step.goesOn) step.change(this._state);', '      step.change(this._state);']), SCENES[0]);
  ok(rx.code === 'not-durable' && !rx.same && rx.inFile, 'RED CONTROL (memory takes the change whatever became of its landing): the refused key stays, and the next write saves it', rx);
}
{
  // a new row whose landing is refused leaves no folder behind, for each of its three makers
  const MAKERS = [['a Claude member', (am) => am.creating({ name: 'N' }), (am) => am.subDir('x'), 'this.subDir(id)'], ['a ChatGPT member', (am) => am.creatingCodex({ name: 'N' }), (am) => am.codexSubDir('x'), 'this.codexSubDir(id)'], ['a Google member', (am) => am.creatingHome('antigravity', { name: 'N' }), (am) => am._acctDir('antigravity', 'x'), 'dir']];
  const foldersOf = async (AM, [, act, dirOf]) => { const L = life(AM, { durableMs: 400 }), dir = path.dirname(dirOf(L.am)), list = () => { try { return fs.readdirSync(dir).length; } catch { return 0; } }; L.S.failOn(F0, true); let code = null, seen = 0;
    const p = hush(() => L.am.landed(act(L.am))).catch((x) => { code = x.code; }); seen = list(); await p; L.S.failOn(F0, false); return { code, seen, left: list(), rows: L.am._state.accounts.length }; };
  const got = await Promise.all(MAKERS.map((m) => foldersOf(AccountManager, m)));
  ok(got.every((r) => r.code === 'not-durable' && r.seen === 1 && r.left === 0 && r.rows === 0), 'B a new row refused, by each of its three makers: its folder was there for the act and is gone with the refusal', got);
  const stays = await Promise.all(MAKERS.map((m, i) => foldersOf(mutant('folder-stays-' + i, [`catch (e) { try { fs.rmSync(${m[3]}, { recursive: true, force: true }); } catch { } throw e; }`, 'catch (e) { throw e; }']), m)));
  ok(stays.every((r) => r.code === 'not-durable' && r.left === 1), 'RED CONTROLS (each maker without that line): a folder that no row names stays', stays);
}
{
  // the key of the program's own list of settings: the refusal keeps its name through the act's own catch
  const fromCli = async (AM) => {
    const L = life(AM, { durableMs: 300 }), home = path.join(L.d, 'home'), was = process.env.HOME; fs.mkdirSync(home); fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ primaryApiKey: KEY('p') })); L.S.failOn(F0, true); let code = 'none';
    process.env.HOME = home; let p; try { p = hush(() => L.am.landed(L.am.importingFromCli())); } finally { process.env.HOME = was; }   // (read in the act's first step, in this very call)
    await p.catch((e) => { code = e.code; }); L.S.failOn(F0, false); return { code, rows: L.am._state.accounts.length };
  };
  const r = await fromCli(AccountManager), rx = await fromCli(mutant('nameless', ['throw e && e.code ? e : new Error(e.message);', 'throw new Error(e.message);']));
  ok(r.code === 'not-durable' && r.rows === 0, 'B the program\'s own key imported, the storage refusing: refused by its name', r);
  ok(rx.code === undefined && rx.rows === 0, 'RED CONTROL (its words alone): the door answers a bare 400', rx);
  // the sweep of rows whose sign-in never came to an end asks nobody and waits for nothing, so it keeps its hands off a row that holds a token
  const swept = (AM) => { const L = life(AM), id = hush(() => { const x = L.am.pendingSignin().id; L.am.setOat(x, OAT('q')); return x; }); const said = hush(() => L.am.discardPendingSignin(id)); return { said, stays: !!L.am.get(id) }; };
  const k = swept(AccountManager), kx = swept(mutant('sweeps-a-token', ["    if (a.keyEnc || a.oatEnc) return false;   // a row that holds a sign-in", '    // a row that holds a sign-in']));
  ok(!k.said && k.stays && kx.said && !kx.stays, 'B a row whose sign-in never came to an end, holding a long-lived token: the sweep leaves it (RED CONTROL, without that line: the row goes with its token)', { k, kx });
}
const lateRun = async (AM) => {
  // the storage answers too late: the act was refused at the writer's bound, and its bytes land after that
  const L = life(AM, { durableMs: 150 }); hush(() => L.am.createSubscription({ name: 'First' })); await L.am.persisted(); L.S.clearApplied(F0);
  L.S.holdUntil(F0); let e = null; const p = hush(() => L.am.landed(SCENES[0].act(L.am))).catch((x) => { e = x; });
  const stood = await held(L); await p; const wrote = () => (L.W.stats().find((x) => path.basename(x.file) === F0) || {}).writes, w0 = wrote();
  L.S.unhold(F0); const landed = await until(() => wrote() > w0 && !L.W.pending(path.join(L.d, 'data', F0)));
  return { stood, code: e && e.code, landed, inFile: SCENES[0].done(JSON.parse(L.file())) };
};
{
  const r = await lateRun(AccountManager);
  ok(r.stood && r.code === 'not-durable' && r.landed && !r.inFile, 'B a refused key whose bytes land late, after the refusal was said: the next write takes it out of the file again', r);
  const rx = await lateRun(mutant('late-stays', ['      if (miss) this._save();', '      if (miss) void 0;']));
  ok(rx.code === 'not-durable' && rx.inFile, 'RED CONTROL (nothing written behind a refusal): the file keeps a key the person was told is not saved', rx);
}

console.log('C. one act after the other');
const twice = async (AM) => {
  const L = life(AM); L.S.holdUntil(F0);
  const ps = hush(() => [1, 2].map(() => L.am.landed(SCENES[0].act(L.am)))); await held(L); L.S.unhold(F0);
  const got = await Promise.all(ps); await L.am.persisted();
  return { rows: L.am._state.accounts.length, inFile: JSON.parse(L.file()).accounts.length, existing: got.map((x) => !!x.existing), same: got[0].id === got[1].id };
};
{
  const r = await twice(AccountManager);
  ok(r.rows === 1 && r.inFile === 1 && r.same && JSON.stringify(r.existing) === '[false,true]', 'C the same key pressed twice while its write is held: one row, and the second press is told that it was there', r);
  const rx = await twice(mutant('side-by-side', ['this._actOut ? this._actOut.then(run) : run()', 'run()']));
  ok(rx.rows === 2 && !rx.same, 'RED CONTROL (the acts side by side): two rows of one key', rx);
  // a refused act leaves the next one its turn
  const L = life(); L.S.failOn(F0, true); let e = null;
  await hush(() => L.am.landed(SCENES[0].act(L.am))).catch((x) => { e = x; }); L.S.failOn(F0, false); settle(L);
  const v = await hush(() => L.am.landed(SCENES[0].act(L.am)));
  ok(!!e && !!v.id && !v.existing && !!(L.row(v.id) || {}).keyEnc, 'C behind a refused act the next one has its turn: the same key pressed again is saved', { e: e && e.code, v });
}

console.log('D. the real door');
/** the door of the module as the hub makes it: the /api/accounts middleware first, then the route */
function doorOf(am, method, route, { mod = AUR, live = new Set(), hosts = null } = {}) {
  let mw = null, fn = null;
  const app = new Proxy({}, { get: (t, k) => (...a) => { if (k === 'use' && a[0] === '/api/accounts' && !mw) mw = a[1]; else if (k === method && a[0] === route) fn = a[a.length - 1]; } });
  try { hush(() => mod.create({ app, rootDir: path.join(ROOT, 'none'), HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: path.join(ROOT, 'none', 'helper.js'), activeSessions: new Map(), auth: { enabled: false }, engine: { clearSealedOrders: () => { } }, serverSetting: () => null, recordUsageAttribution: () => { }, liveAccountIdSet: () => live, buildClaudeSubscriptionLoginCommand: () => 'claude auth login', getAccounts: () => am, getHosts: () => hosts, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null })); } catch { }
  return (req) => { const res = { statusCode: 200, sent: null, status(c) { this.statusCode = c; return this; }, json(b) { this.sent = b; return this; }, setHeader() { }, getHeader() { } }; hush(() => mw({ method: method.toUpperCase(), path: route }, res, () => fn({ params: {}, query: {}, body: {}, headers: {}, ...req }, res))); return res; };
}
const atExit = async (AM) => {
  const L = life(AM), post = doorOf(L.am, 'post', '/api/accounts'); L.S.hold(F0, 120);
  const res = post({ body: { name: 'At the stop', key: KEY('g') } }), before = res.sent;
  hush(() => { L.W.beginExit(); L.W.exitFlush(); });
  return { before, sent: res.sent, code: res.statusCode, inFile: L.file().includes('At the stop') };   // read in the exit's own run: no turn of the loop between
};
{
  const r = await atExit(AccountManager);
  ok(r.before === null && !!r.sent && r.sent.success === true && r.code === 200 && r.inFile, 'D a key typed as the hub stops: its answer goes out inside the exit\'s flush, with the key in the file (r3763 required 3)', r);
  const rx = await atExit(mutant('promise-road', ['        this.persisted((ok) => hear(', '        this.persisted().then((ok) => hear(']));
  ok(rx.sent === null && rx.inFile, 'RED CONTROL (the act goes on in a promise\'s then): the key is in the file and nobody was told, so the person types it again', rx);
  const L = life(AccountManager, { durableMs: 300 }), post = doorOf(L.am, 'post', '/api/accounts'); L.S.failOn(F0, true);
  const res = post({ body: { name: 'Refused', key: KEY('h') } }); await until(() => !!res.sent); L.S.failOn(F0, false);
  ok(res.statusCode === 503 && !!res.sent && res.sent.code === 'not-durable' && res.sent.notKept === true && L.am._state.accounts.length === 0, 'D the storage refusing: the door answers 503 not-durable and says that nothing is kept', { code: res.statusCode, sent: res.sent });
  const res2 = post({ body: { name: 'No key', key: 'nonsense' } }); await until(() => !!res2.sent);
  ok(res2.statusCode === 400 && /not an Anthropic API key/.test(res2.sent.error || ''), 'D a refusal of the act itself is said as before (400, its own words)', { code: res2.statusCode, sent: res2.sent });
}
/** how often the store was handed an act (a door that reads something first hands it over some turns after the press) */
const counted = (am) => { const c = { n: 0 }, l0 = am.landed; am.landed = (...a) => { c.n++; return l0.apply(am, a); }; return c; };
{
  // the key of another machine's program: read there first, saved here, and its answer in the landing's own step too
  const hosts = { cliPrimaryKey: async () => ({ key: KEY('i'), org: null }), get: () => ({ name: 'A machine' }) };
  const run = async (mod) => { const L = life(), c = counted(L.am), post = doorOf(L.am, 'post', '/api/accounts/import-cli-host', { mod, hosts }); L.S.hold(F0, 120); const res = post({ body: { hostId: 'h1' } });
    const asked = await until(() => c.n === 1), before = res.sent; hush(() => { L.W.beginExit(); L.W.exitFlush(); }); return { asked, before, sent: res.sent, rows: (JSON.parse(L.file()).accounts || []).length }; };
  const r = await run(AUR);
  ok(r.asked && r.before === null && !!r.sent && r.sent.success === true && r.rows === 1, 'D the key of another machine\'s program, imported as the hub stops: its answer goes out inside the exit\'s flush', r);
  const text = anchored(anchored(ROUTES, 'asAct(res, function* () { res.json({ success: true, account: yield* accounts.adding({ name: (org', 'accounts.landed((function* () { return { success: true, account: yield* accounts.adding({ name: (org', 'its head'), "originHost: hostName }) }); });", "originHost: hostName }) }; })()).then((v) => res.json(v));", 'its end');
  const rx = await run(MUT.load(AURSRC, text, 'import-by-promise'));
  ok(rx.asked && rx.sent === null && rx.rows === 1, 'RED CONTROL (answered from a promise): the key is saved and nobody was told', rx);
}
{
  // THE END OF A SIGN-IN that turns out to be a row we have: the fold, on its own door
  const FIN = '/api/accounts/subscription/:id/finalize';
  const signedIn = async (o = {}, wo = {}) => { const L = life(AccountManager, wo), w = twoOfOne(L), c = counted(L.am), live = new Set(); L.am.subscriptionStatus = () => ({ loggedIn: true }); await L.am.persisted(); L.S.clearApplied(F0); return { L, w, c, live, end: doorOf(L.am, 'post', FIN, { live, ...o }) }; };
  { const { L, w, c, end } = await signedIn(); L.S.holdUntil(F0); const res = end({ params: { id: w.from } }), stood = await until(() => c.n === 1) && await held(L); for (let i = 0; i < 20; i++) await turn(); const mid = res.sent; L.S.unhold(F0); await until(() => !!res.sent);
    ok(stood && mid === null && res.statusCode === 200 && !!res.sent && res.sent.merged === true && !!res.sent.account && res.sent.account.id === w.into && !L.row(w.from), 'D a sign-in that is a row we have, its write held: no answer yet; let go, it is told as folded into that row, with one row in the file', { stood, mid, sent: res.sent && { merged: res.sent.merged } }); }
  { const { L, w, end } = await signedIn({}, { durableMs: 300 }); L.S.failOn(F0, true); const res = end({ params: { id: w.from } }); await until(() => !!res.sent); L.S.failOn(F0, false); const rows = L.am._state.accounts.length; settle(L);
    ok(res.statusCode === 503 && !!res.sent && res.sent.code === 'not-durable' && res.sent.kept === true && res.sent.merged === true && !!res.sent.account && res.sent.account.id === w.into && rows === 1 && !L.row(w.from), 'D …the storage refusing: told by name that it is folded and what is owed (503, kept), and the next write pays it', { code: res.statusCode, rows }); }
  // the act waits for its turn behind another one, and judges what it finds then: a poll beside it may have folded the row, a conversation may have started
  const behind = async (o, between) => { const x = await signedIn(o), { L, w, c, end } = x; L.S.holdUntil(F0); hush(() => L.am.landed(L.am.adding({ name: 'Before it', key: KEY('n') }))); const a = end({ params: { id: w.from } }), b = between ? null : end({ params: { id: w.from } });
    const queued = await until(() => c.n === (b ? 3 : 2)); if (between) between(x); L.S.unhold(F0); await until(() => !!a.sent && (!b || !!b.sent)); const of = (r) => r && { code: r.statusCode, merged: r.sent.merged, elsewhere: !!r.sent.foldedElsewhere, blocked: !!r.sent.mergeBlocked }; return { queued, a: of(a), b: of(b), rows: L.am._state.accounts.length }; };
  const two = await behind({}), GONE = 'accounts.get(req.params.id) ? yield* accounts.merging(req.params.id, dup.id, { preferFromCreds: true, liveAccountIds: liveAccountIdSet, facts: mf }) : null;';
  ok(two.queued && two.a.merged && !two.a.elsewhere && two.b.code === 200 && two.b.merged && two.b.elsewhere && two.rows === 2, 'D two polls of one sign-in that both wait for their turn: the first folds the row, the second is told that it was folded', two);
  const twox = await behind({ mod: MUT.load(AURSRC, anchored(ROUTES, GONE, GONE.replace('accounts.get(req.params.id) ? ', '').replace(' : null;', ';'), 'never asked again'), 'fold-unasked') });
  ok(twox.b.code === 400, 'RED CONTROL (the row not asked for again): the second poll of a sign-in that went well is told that it failed', twox);
  const starts = (x) => x.live.add(x.w.into), one = await behind({}, starts);
  ok(one.queued && one.a.code === 200 && one.a.merged === false && one.a.blocked && one.rows === 3, 'D a conversation started on the row while the fold waited for its turn: nothing is folded under it', one);
  const onex = await behind({ mod: MUT.load(AURSRC, anchored(anchored(ROUTES, 'const mf = {};', 'const mf = {}, then = new Set(liveAccountIdSet());', 'read at the press'), GONE, GONE.replace('liveAccountIds: liveAccountIdSet', 'liveAccountIds: then'), 'its use'), 'live-at-the-press') }, starts);
  ok(onex.a.merged === true && onex.rows === 2, 'RED CONTROL (who runs, read at the press): the sign-in is written over under a running conversation', onex);
}

{
  // THE CONFIG IMPORT: what comes behind the accounts goes on in their landing's own step, the hub's own password last of all
  const PF = 'src/routes/persistence.js', PER = require(path.join(REPO, PF)), PTEXT = fs.readFileSync(path.join(REPO, PF), 'utf8'), WITH = ['accounts', 'vsPassword'], PASS = 'walk-pass-0001';
  const from = life(); hush(() => from.am.add({ name: 'Work key', key: KEY('r') })); let store = from.am, set = 0, handle = null;
  const auth = { enabled: true, exportPasswordRecord: () => ({ salt: 's', hash: 'h' }), importPasswordRecord: () => { set++; }, issueToken: () => 'x' };
  const hub = (mod, tasks = null) => { const dataDir = path.join(ROOT, 'cfg-' + (++n)); fs.mkdirSync(dataDir, { recursive: true });
    hush(() => mod.setup({ dataDir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth, getHosts: () => null, getMounts: () => [], getTasks: () => tasks, getAccounts: () => store, getUsageHistory: () => null, onSettingsWrite: () => { } }));
    return (p, body) => { const out = { status: 200, body: null }, end = (o) => { out.body = o === undefined ? {} : o; }, res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, get() { }, json: end, send: end, end }; const h = mod.router.stack.filter((l) => l.route && l.route.path === p && l.route.methods.post).pop().route.stack[0].handle;   // (one router a module: this setup's own doors are its last)
      hush(() => h({ body, headers: { 'sec-fetch-site': 'same-origin' }, query: {}, params: {}, app: { locals: {} }, socket: {} }, res, () => end())); return out; }; };
  const ex = hub(PER)('/api/config/export', { sections: [], includeSensitive: WITH, passphrase: PASS }); await until(() => !!ex.body);
  const imp = async (mod, how) => {
    const L = life(AccountManager, how === 'refused' ? { durableMs: 300 } : {}), c = counted(L.am); store = L.am; set = 0; handle = { applied: false, stopped: false }; if (how === 'refused') L.S.failOn(F0, true); else L.S.holdUntil(F0);
    const out = hub(mod, { importTurn: (run) => run(() => { }, handle) })('/api/config/import', { file: ex.body, sections: [], includeSensitive: WITH, passphrase: PASS }), asked = await until(() => c.n === 1), stood = how === 'refused' || await held(L), mid = `${out.body ? 'answered' : 'no answer'}, password ${set ? 'set' : 'not set'}`;
    if (how === 'stopped') handle.stopped = true; L.S.unhold(F0); if (how === 'stopped') { await L.am.persisted(); for (let i = 0; i < 20; i++) await turn(); } else await until(() => !!out.body); const b = out.body; L.S.failOn(F0, false);
    return { asked, stood, mid: how === 'refused' ? null : mid, end: `${b ? `${out.status} ${(b.applied || []).join(' + ')}${b.notImported ? `, not ${b.notImported.join()}` : ''}` : 'no answer'}, password ${set ? 'set' : 'not set'}` };
  };
  const lands = await imp(PER, 'lands'), refused = await imp(PER, 'refused'), stopped = await imp(PER, 'stopped');
  ok(!!ex.body.sensitive && lands.asked && lands.stood && lands.mid === 'no answer, password not set' && lands.end === '200 accounts (1 imported, 0 skipped) + vsPassword, password set', 'D a config file with an account and the hub\'s password, the list\'s write held: no answer, and the password not touched yet; landed: both, the password last', lands);
  ok(refused.end === '503 vsPassword, not accounts, password set', 'D …the storage refusing: told that the accounts were not imported, and the rest of the file is applied', refused);
  ok(stopped.stood && stopped.end === 'no answer, password not set', 'D …the hub stopping in between: the import was answered then (r13320), so nothing more of it is applied behind the landing', stopped);
  const GO = 'guard((e, r) => (turn.stopped ? undefined : heard(e, r)))', ON = MUT.load(PF, anchored(PTEXT, GO, 'guard((e, r) => heard(e, r))', 'a stopped turn goes on'), 'stopped-goes-on'), EARLY = MUT.load(PF, anchored(PTEXT, `A0.landed(A0.importing(sens.accounts), ${GO}); return undefined; }`, `A0.landed(A0.importing(sens.accounts), () => { }); }`, 'the landing not waited for'), 'import-not-waited');
  const onx = await imp(ON, 'stopped'), earlyx = await imp(EARLY, 'lands');
  ok(onx.end.endsWith('password set') && earlyx.mid === 'answered, password set', 'RED CONTROLS (a stopped import goes on; the accounts\' landing not waited for): the password is set behind the hub\'s stop, or said and set before the file has the accounts', { onx, earlyx });
}

console.log('E. the callers, read in the text of src and server.js');
{
  const files = []; const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const f = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules') walk(f); } else if (e.name.endsWith('.js')) files.push(f); } }; walk('src'); files.push('server.js');
  const texts = new Map(files.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*(?![\w$]+\()|\/\*)/.test(l)).join('\n')]));   // (a star, a name, a bracket: a generator method's head, which is code)
  // the old names wait for the thread. Those that other stores have too (add, remove, importBundle) count on the accounts store's own names
  const own = Object.keys(ACTS).filter((x) => !['add', 'remove', 'importBundle'].includes(x));
  const AT_ONCE = new RegExp(`\\.(${Object.keys(ACTS).join('|')})\\??\\.?\\(`, 'g');   // (the name first, then whose it is, read backwards: one pass over the tree)
  const atOnce = (all) => { const bad = []; for (const [f, t] of all) { for (const m of t.matchAll(AT_ONCE)) { const who = (/(?:[\w$]+(?:\?\.)?\(\)|[\w$)\]]+)\??$/.exec(t.slice(Math.max(0, m.index - 80), m.index)) || [''])[0]; if (who && (own.includes(m[1]) || /^(?:(?:accounts|acct|A0|am|accountManager|_accounts)|(?:getAccounts|A)(?:\?\.)?\(\))\??$/.test(who))) bad.push(`${f}: ${who}${m[0]}`); } } return bad; };   // (whose it is: a name, or a call that answers the store)
  // a step's name called with nobody driving it does nothing at all, in silence: each call stands behind yield*, landed( or _atOnce(
  const steps = [...Object.values(ACTS), '_reloginMoveFailed', 'rebinding', 'oatRebind'];
  const STEP = new RegExp(`\\.(${steps.join('|')})\\(`, 'g');
  const loose = (all) => { const bad = []; let seen = 0; for (const [f, t] of all) for (const m of t.matchAll(STEP)) {
    const line = t.slice(t.lastIndexOf('\n', m.index) + 1, m.index), who = (/(?:\bA\(\)|[\w$.?]*)$/.exec(line) || [''])[0], before = line.slice(0, line.length - who.length); if (/\bcoldDoors$/.test(who)) continue;   // another store's word
    seen++; if (!/(?:yield\* |_atOnce\(|const oatRebind = \(fromId, toId\) => )$|\blanded\([^;]*$/.test(before)) bad.push(`${f}: ${before.slice(-24)}${who}${m[0]}`);
  } return { bad, seen }; };
  const a = atOnce(texts), l = loose(texts);
  ok(a.length === 0, 'E no file of the hub calls an act of the accounts at once (the names that wait for the thread are the suites\')', a);
  ok(l.bad.length === 0 && l.seen >= Object.keys(ACTS).length, `E each of the ${l.seen} calls of an act's steps is waited for (yield*, landed or _atOnce)`, l.bad);
  const plant = (f, t) => new Map([[f, t]]);   // (the tree itself was read above)
  ok(atOnce(plant('src/zz-new.js', "accounts.add({ key });\nthis._accounts.setOat(id, token);\n")).length === 2 && loose(plant('src/zz-new.js', 'accounts.settingOat(id, token);\n')).bad.length === 1, 'RED CONTROLS (planted): a key added at once, a token saved at once, and an act that nobody drives are each named', { a: atOnce(plant('src/zz-new.js', 'accounts.add({ key });\n')) });
  // MANY SUITES READ src BY THE LINE and take each line with a star at its head for a comment's: a generator method's head reads so too, and a body on that line would be hidden from all of them. So the head stands alone
  const HEAD = /^[ \t]*\*[\w$]+\(/gm, oneLine = (all) => { const bad = []; let heads = 0; for (const [f, t] of all) for (const m of t.matchAll(HEAD)) {
    let i = m.index + m[0].length, d = 1; for (; i < t.length && d; i++) d += t[i] === '(' ? 1 : t[i] === ')' ? -1 : 0;   // (its arguments, their own brackets with them)
    heads++; if (!/^\s*\{[ \t]*(?:\/\/.*|\/\*.*\*\/[ \t]*)?$/.test(t.slice(i, t.indexOf('\n', i)))) bad.push(`${f}: ${t.slice(m.index, t.indexOf('\n', m.index)).trim().slice(0, 60)}`); } return { bad, heads }; };
  const o = oneLine(texts), op = oneLine(plant('src/zz-new.js', '  *whole(id, { f = () => 1 } = {}) {   // its words\n    yield 1;\n  }\n  *hidden(id) { this.remove(id); }\n'));
  ok(o.bad.length === 0 && o.heads >= Object.keys(ACTS).length, `E the head of each of the ${o.heads} generator methods of src stands on a line of its own`, o.bad);
  ok(op.heads === 2 && op.bad.length === 1 && op.bad[0].includes('*hidden('), 'RED CONTROL (planted): one with its body on the same line is named', op);
  const called = atOnce(plant('src/zz-new.js', "out = getAccounts?.()?.importBundle?.(sens.accounts);\ngetAccounts().add({ key });\nA().remove(id);\ngetTasks?.()?.importBundle?.(sens.tasks);\n"));
  ok(called.length === 3, 'RED CONTROL (planted): the store named by a call before the point (the config import\'s line of 2.369.461, two more) is named, another store\'s is not', called);
}

console.log('F. an account on its way: refused by name by the pool\'s list and by a start');
/** a pool of a member with a sign-in of its own and one on a long-lived token alone: our file for that token stands in the member's folder */
const poolOf = async (AM, { mismatch = false } = {}, o = {}) => {
  const L = life(AM, o), am = L.am; am.oatFileCaps = () => ({ known: true, ok: true, cli: '2.1.296' });
  const w = hush(() => { const own = am.createSubscription({ name: 'Own sign-in' }).id, id = am.createSubscription({ name: 'On a token' }).id; signIn(am, own); am.get(id).oatShape = { scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' }; am.setOat(id, OAT('k')); return { own, id }; });
  await hush(() => am.oatFileSettled(w.id)); hush(() => { w.pool = am.createPool({ name: 'Pool', members: [w.own, w.id] }).id; if (mismatch) am.setOatCheck(w.id, { state: 'mismatch', since: Date.now() }); });
  await am.persisted(); L.S.clearApplied(F0);
  const file = path.join(am.subDir(w.id), '.credentials.json');
  const start = (id) => { try { const r = hush(() => am.resolveForSpawn(id, 'claude')); return r ? 'started' : 'none'; } catch (e) { return e.code || e.message.slice(0, 40); } };
  return { L, am, ...w, start, sees: () => ({ offered: am.poolMembers(w.pool).some((m) => m.id === w.id), member: am.isPoolMember(w.pool, w.id), why: (am._unplaceableWhy('claude', w.id) || {}).code || null, start: start(w.id), file: fs.existsSync(file) }) };
};
{
  // THE MUST: the pool asks the member's folder. A token taken away is offered no more from the press on: at once by the row, which holds none; and its file leaves the folder right behind, whatever the list's disk does
  const taken = async (AM, o) => { const x = await poolOf(AM, o), before = x.sees(); x.L.S.holdUntil(F0); let said = false; const p = hush(() => x.am.landed(x.am.clearingOat(x.id), () => { said = true; })), press = x.sees(); const stood = await held(x.L); await hush(() => x.am.oatFileSettled(x.id)); const mid = { stood, said, ...x.sees() }; x.L.S.unhold(F0); await p; await hush(() => x.am.oatFileSettled(x.id)); return { before, press, mid, after: x.sees() }; };
  const [r, m] = [await taken(AccountManager), await taken(AccountManager, { mismatch: true })], out = (v) => !v.offered && !v.member && v.start !== 'started';
  ok(r.before.offered && r.before.file && r.press.file && out(r.press) && r.press.why === 'no-login' && r.mid.stood && !r.mid.said && !r.mid.file && out(r.mid) && !r.after.offered, 'F a member\'s long-lived token taken away, the list\'s write held: the pool offers the member no more from the press on, and its file is out of the folder before the person hears', r);
  ok(!m.before.offered && m.before.why === 'oat-mismatch' && m.press.file && out(m.press) && !m.mid.said && !m.mid.file && out(m.mid), 'F …a token found to be another account\'s: refused before the press by that name, and never offered in the wait, where its check is gone', m);
  const AT_PRESS = '    this.syncOatFile(id).catch(() => { }); // no token ⇒ \'none\' ⇒ our file (only ours — the mark names this row) goes\n', SAID = "    this._oatCheckReplaced(id, prevCheck, 'the token was removed');\n";
  const NOT_ASKED = mutant('row-not-asked', ['    if (!(this.get(id) || {}).oatEnc) return false;', '    if (false) return false;']), mx = await taken(NOT_ASKED, { mismatch: true });
  ok(mx.press.offered && mx.press.member, 'RED CONTROL (the row not asked): in the moments before its file is gone the pool offers the member on a token of another account', mx.press);
  const rx = await taken(mutant('file-behind-the-landing', [AT_PRESS, ''], [SAID, AT_PRESS + SAID]));
  ok(rx.mid.stood && rx.mid.file && !rx.after.file, 'RED CONTROL (the file\'s act behind the landing): the token taken away stands in the member\'s folder while the write is out', rx.mid);
}
{
  // an account on its way out: off the file first, so its row and its folder stand while the write is out
  const goes = async (AM, fails = false) => { const x = await poolOf(AM, {}, fails ? { durableMs: 300 } : {}); hush(() => x.am.updatePool(x.pool, { members: [x.id] })); await x.am.persisted(); x.L.S.clearApplied(F0);
    const before = { ...x.sees(), pool: x.start(x.pool) }; let code = null; if (fails) x.L.S.failOn(F0, true); else x.L.S.holdUntil(F0); const p = hush(() => x.am.landed(x.am.removing(x.id), (e) => { code = e ? e.code : 'done'; }));
    const stood = await held(x.L), mid = fails ? null : { stood, code, ...x.sees(), pool: x.start(x.pool) }; if (fails) { await p; x.L.S.failOn(F0, false); settle(x.L); } else { x.L.S.unhold(F0); await p; } return { before, mid, code, marks: x.am._leaving ? x.am._leaving.size : 0, gone: !x.am.get(x.id) }; };
  const r = await goes(AccountManager), f = await goes(AccountManager, true);
  ok(r.before.offered && r.before.start === 'started' && r.before.pool === 'started' && r.mid.stood && r.mid.code === null && r.mid.file && !r.mid.offered && !r.mid.member && r.mid.why === 'leaving' && r.mid.start === 'account_leaving' && r.mid.pool === 'account_leaving' && r.code === 'done' && r.gone && r.marks === 0, 'F an account being removed, the write held: the pool\'s list, a start on it and a start on a pool of it alone refuse it by name, and the mark leaves with the row', r);
  ok(f.before.start === 'started' && f.code === 'not-durable' && f.gone && f.marks === 0, 'F …the storage refusing: the removal has no undo, the row and its mark are gone all the same', f);
  const rx = await goes(mutant('no-mark-out', ["this._leaves(id, 'removed'); ", '']));
  ok(rx.mid.offered && rx.mid.start === 'started' && rx.mid.pool === 'started', 'RED CONTROL (no mark): a conversation starts on an account whose folder goes in the next moment', rx.mid);
}
{
  // a removal's conversations go where the engine says, else to the pool's default: never to one that is on its way itself
  const moves = async (AM) => { const L = life(AM), am = L.am, id = (nm) => { const v = am.createSubscription({ name: nm }).id; signIn(am, v); return v; }; am.oatFileCaps = () => ({ known: true, ok: true, cli: '2.1.296' });
    return hush(() => { const def = id('Default'), gone = id('Goes'), other = id('Other'), pool = am.createPool({ name: 'Pool', members: [def, gone, other] }).id; am.setPoolTarget(pool, def); am.resolveForSpawn(pool, 'claude', { sessionKey: 'conv-1', chooseMember: () => gone });
      const at = () => { const l = am.sessionPoolLinks(pool)[0]; try { return { [def]: 'default', [gone]: 'gone', [other]: 'other' }[path.basename(fs.readlinkSync(l.path))]; } catch { return null; } }; const before = at(); am._leaves(def, 'elsewhere'); am.remove(gone); return { before, after: at(), def: am.poolCurrent(pool) === def }; }); };
  const r = await moves(AccountManager), rx = await moves(mutant('default-not-asked', ['def = leavingHow(this, def0) ? null : def0;', 'def = def0;']));
  ok(r.before === 'gone' && r.def && r.after === 'other', 'F a removed member\'s conversation while the pool\'s default holds another account\'s sign-in: it goes to a member that stands', r);
  ok(rx.after === 'default', 'RED CONTROL (the default as it is): that conversation is put on the other account', rx);
}
{
  // A SIGN-IN MADE ON A ROW THAT TURNS OUT TO BE ANOTHER ACCOUNT'S, by the real road and the real judge: the press, the CLI's two files, the helper's word, then the page's polls
  let session = 0; const PERSON = 'mine@example.com', OTHER = 'other@example.com';
  const live = (dir, email) => { const rte = Date.now() + 29 * 864e5 + (++session); fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-' + session, refreshToken: 'r-' + session, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: rte, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } }), { mode: 0o600 });
    fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, accountUuid: 'p-' + email.split('@')[0], organizationUuid: 'org-' + email.split('@')[0], organizationName: 'Org' } })); };
  const wrong = async (AM, o = {}) => { const x = await poolOf(AM, {}, o), { am, id } = x, dir = am.subDir(id); await hush(() => am.landed(am.clearingOat(id))); await hush(() => am.oatFileSettled(id)); live(dir, PERSON); hush(() => am.finalizeSubscription(id));
    x.word = (state, attempt) => fs.writeFileSync(path.join(dir, '.vibespace-login-status.json'), JSON.stringify({ version: 1, state, attempt, updatedAt: Date.now() }));
    x.press = async (as) => { const b = await hush(() => am.landed(am.beginningRelogin(id))); if (as) { live(dir, as); x.word('success', b.attempt); } return b.attempt; };
    x.poll = () => hush(() => am.landed(am.resolvingRelogin(id))).then((v) => v.outcome, (e) => e.code); x.who = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, '.claude.json'), 'utf8')).oauthAccount.emailAddress; } catch { return null; } };
    x.before = x.sees(); x.first = await x.press(OTHER); await am.persisted(); x.L.S.clearApplied(F0); return x; };
  const split = async (AM) => { const x = await wrong(AM); x.L.S.holdUntil(F0); const p = x.poll(), stood = await held(x.L), mid = { stood, ...x.sees() }; x.L.S.unhold(F0); return { before: x.before, mid, outcome: await p, after: x.sees(), who: x.who(), marks: (x.am._leaving || new Map()).size }; };
  const r = await split(AccountManager);
  ok(r.before.offered && r.mid.stood && r.mid.file && !r.mid.offered && !r.mid.member && r.mid.why === 'leaving' && r.mid.start === 'account_leaving' && r.outcome === 'split' && !r.after.file && r.who === null && r.after.why !== 'leaving' && r.after.start !== 'account_leaving' && r.marks === 0, 'F another account\'s sign-in in a row\'s folder, its new row\'s write held: this row is refused by name; landed, the sign-in moved and the row is signed out as before', r);
  // the storage refusing: the sign-in stays, so does the refusal; the page's next poll judges it by the same facts, and a new press of the person's own is judged against what this row was
  const refused = async (AM) => { const x = await wrong(AM, { durableMs: 300 }); x.L.S.failOn(F0, true); const outcome = await x.poll(); return Object.assign(x, { outcome, after: x.sees() }); }, mends = (x) => { x.L.S.failOn(F0, false); settle(x.L); };
  const again = async (AM) => { const x = await refused(AM); mends(x); const next = await x.poll(); return { outcome: x.outcome, after: x.after, next, last: x.sees(), rows: x.am._state.accounts.filter((a) => a.name === OTHER).length }; };
  const HOW = { atOnce: async () => { }, later: async (x) => { x.am._reloginBefore.get(x.id).at = 0; }, cancelled: async (x) => { x.word('error', await x.press(null)); } };   // the press at once; more than half an hour later; after one that was broken off
  const own = async (AM, how) => { const x = await refused(AM); await HOW[how](x); const second = await x.press(null), mid = x.sees(); mends(x); live(x.am.subDir(x.id), PERSON); x.word('success', second); return { fresh: second !== x.first, start: mid.start, outcome: await x.poll(), last: x.sees(), who: x.who() }; };
  // …and a judgement that has lost what the row was, and whose question cannot be saved either: nothing was proved, so the refusal stays
  const unproved = async (AM) => { const x = await refused(AM); await HOW.later(x); const outcome = await x.poll(), after = x.sees(); mends(x); return { outcome, after }; };
  const a = await again(AccountManager), u = await unproved(AccountManager), o = { atOnce: await own(AccountManager, 'atOnce'), later: await own(AccountManager, 'later'), cancelled: await own(AccountManager, 'cancelled') };
  ok(a.outcome === 'not-durable' && a.after.file && !a.after.offered && a.after.start === 'account_leaving' && a.next === 'split' && a.rows === 1 && !a.last.file && a.last.why !== 'leaving', 'F …the storage refusing: that sign-in stays in the folder and so does the refusal; the page\'s next poll makes the new row and moves it out', a);
  ok(Object.values(o).every((v) => v.fresh && v.start === 'account_leaving' && v.outcome === 'same' && v.last.offered && v.last.start === 'started' && v.who === PERSON), 'F …and the person who signs in again on this row has it back, at once, half an hour later or after a press broken off: judged against what the row was, not against the other account\'s sign-in', o);
  ok(u.outcome === 'refused' && u.after.file && !u.after.offered && u.after.start === 'account_leaving', 'F …and a late poll whose question cannot be saved either leaves the refusal where it is', u);
  const NO = mutant('no-mark-elsewhere', ["    this._leaves(id, 'elsewhere', kept);\n", '']), rx = await split(NO), fx = await refused(NO);
  ok(rx.mid.offered && rx.mid.start === 'started' && fx.after.offered, 'RED CONTROL (no mark): the pool and a start spend the other account while the write is out, and after it was refused', { mid: rx.mid, after: fx.after });
  const ax = await again(mutant('before-forgotten', ['    catch (e) { if (kept) (this._reloginBefore ||= new Map()).set(id, kept); throw e; }', '    catch (e) { throw e; }']));
  ok(ax.next === 'ask', 'RED CONTROL (what the row was before is forgotten with the refused landing): the next poll cannot tell the sign-in any more, and asks', { next: ax.next });
  const FOLDER = mutant('before-of-the-folder', ["leavingHow(this, id) === 'elsewhere' ? this._leaving.get(id).before : null", 'null']), ox = { atOnce: await own(FOLDER, 'atOnce'), later: await own(FOLDER, 'later'), cancelled: await own(FOLDER, 'cancelled') };
  const ux = await unproved(mutant('mark-off-first', ['    const be = this._acctBackend(a), creds = this._credsOf(be), src = this.subDir(id);\n    let afterAuth', '    this._stays(id); const be = this._acctBackend(a), creds = this._credsOf(be), src = this.subDir(id);\n    let afterAuth']));
  ok(ux.outcome === 'refused' && ux.after.offered && ux.after.start === 'started', 'RED CONTROL (the mark taken off as the judgement begins): a question that cannot be saved leaves the other account\'s sign-in to the pool', ux);
  ok(Object.values(ox).every((v) => v.outcome !== 'same' && !v.last.offered), 'RED CONTROL (the new press takes the folder\'s sign-in for this row\'s own): the person who comes back is turned out of the row', ox);
  // the door: the page asks every 3 s, a landing may take up to a minute
  const FINR = '/api/accounts/:id/relogin-finalize', polls = async (mod) => { const x = await wrong(AccountManager), c = counted(x.am), end = doorOf(x.am, 'post', FINR, { mod }); x.L.S.holdUntil(F0); const one = end({ params: { id: x.id } }), stood = await held(x.L), two = end({ params: { id: x.id } }); await turn();
    const mid = { stood, one: one.sent, two: two.sent && two.sent.outcome, acts: c.n }; x.L.S.unhold(F0); await until(() => !!one.sent && !!two.sent); const three = end({ params: { id: x.id } }); await until(() => !!three.sent); return { mid, one: one.sent.outcome, three: three.sent.outcome, acts: c.n }; };
  const d = await polls(AUR), dx = await polls(MUT.load(AURSRC, anchored(ROUTES, 'if (judging.has(row)) return', 'if (false) return', 'every poll an act'), 'every-poll-an-act'));
  ok(d.mid.stood && d.mid.one === null && d.mid.two === 'pending' && d.mid.acts === 1 && d.one === 'split' && d.three === 'pending' && d.acts === 2, 'F the page\'s next poll while the first one\'s landing is out hears «pending» at once and queues nothing; the first carries the answer, and the row can be asked again behind it', d);
  ok(dx.mid.two === null && dx.mid.acts === 2, 'RED CONTROL (every poll an act): it waits behind the landing too, one more every 3 s', dx);
}

for (const W of lives) { try { W.stop(); } catch { } }
report('test-accounts-landing');
