#!/usr/bin/env node
// test-accounts-landing — B-574d family (4) (lane lg-store-writes, 主开发 r18248): A SIGN-IN SAVED IN THE LIST OF ACCOUNTS IS WAITED FOR
// AND HOLDS NOBODY ELSE. THE LAW stands as it was (r3782): a save that carries a sign-in is in the file before the person hears that it is
// saved; a landing that fails is said as a refusal and memory never keeps what the file does not hold. What changed is who waits: the act
// alone (src/accounts.js `landed`), never the hub's loop.
// FAST, in process: the real AccountManager over scratch folders of made-up rows, each life with its own writer whose thread is a stand-in
// (scripts/fixtures/store-stand-writer.cjs) that holds a write until it is let go, or fails it.
//   A. every act, its landing HELD: the loop turns, memory and the file show nothing of it, nobody is answered; let go: the answer comes
//      with the bytes in the file and the change in memory.
//   B. a landing REFUSED: said by name, memory never had it; a write that lands late is written over.
//   C. one act after the other: the same key pressed twice is one row.
//   D. the real door: answered inside the hub's exit flush; a refused landing is 503 by its code.
//   E. the callers: no file of the hub calls an act at once, and none calls a step of an act without waiting for it.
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
const AURSRC = 'src/server/account-usage-routes.js', AUR = require(path.join(REPO, AURSRC));
/** the door of the module as the hub makes it: the /api/accounts middleware first, then the route */
function doorOf(am, method, route) {
  let mw = null, fn = null;
  const app = new Proxy({}, { get: (t, k) => (...a) => { if (k === 'use' && a[0] === '/api/accounts' && !mw) mw = a[1]; else if (k === method && a[0] === route) fn = a[a.length - 1]; } });
  try { hush(() => AUR.create({ app, rootDir: path.join(ROOT, 'none'), HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: path.join(ROOT, 'none', 'helper.js'), activeSessions: new Map(), auth: { enabled: false }, engine: { clearSealedOrders: () => { } }, serverSetting: () => null, recordUsageAttribution: () => { }, liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'claude auth login', getAccounts: () => am, getHosts: () => null, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null })); } catch { }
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

console.log('E. the callers, read in the text of src and server.js');
{
  const files = []; const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const f = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules') walk(f); } else if (e.name.endsWith('.js')) files.push(f); } }; walk('src'); files.push('server.js');
  const texts = new Map(files.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')]));
  // the old names wait for the thread. Those that other stores have too (add, remove, importBundle) count on the accounts store's own names
  const own = Object.keys(ACTS).filter((x) => !['add', 'remove', 'importBundle'].includes(x));
  const AT_ONCE = new RegExp(`\\.(${Object.keys(ACTS).join('|')})\\??\\.?\\(`, 'g');   // (the name first, then whose it is, read backwards: one pass over the tree)
  const atOnce = (all) => { const bad = []; for (const [f, t] of all) { for (const m of t.matchAll(AT_ONCE)) { const who = (/[\w$)\]]+\??$/.exec(t.slice(Math.max(0, m.index - 80), m.index)) || [''])[0]; if (who && (own.includes(m[1]) || /^(?:accounts|acct|A0|am|accountManager|_accounts)\??$/.test(who))) bad.push(`${f}: ${who}${m[0]}`); } } return bad; };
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
}

for (const W of lives) { try { W.stop(); } catch { } }
report('test-accounts-landing');
