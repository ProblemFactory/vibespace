#!/usr/bin/env node
// test-accounts-landing — B-574d family (4) (lane lg-store-writes, 主开发 r18248): A SIGN-IN SAVED IN THE LIST OF ACCOUNTS IS WAITED FOR
// AND HOLDS NOBODY ELSE. THE LAW stands as it was (r3782): a save that carries a sign-in is in the file before the person hears that it is
// saved; a landing that fails is said as a refusal and memory never keeps what the file does not hold. What changed is who waits: the act
// alone (src/accounts.js `landed`), never the hub's loop.
// FAST, in process: the real AccountManager over scratch folders of made-up rows, each life with its own writer whose thread is a stand-in
// (scripts/lib/accounts-lives.mjs) that holds a write until it is let go, or fails it.
//   A. six acts, each with its landing HELD: the loop turns, memory and the file show nothing of it, nobody is answered; let go: the answer
//      comes with the bytes in the file and the change in memory. The two acts that change memory at the press (a token taken away, a merge).
//   B. a landing REFUSED: said by name, memory never had it, a new row's folder goes; a write that lands late is written over (a key).
//   C. one act after the other: the same key pressed twice is one row.
//   D. the real doors: answered inside the hub's exit flush; a refused landing is 503 by its code; the end of a sign-in that folds a row.
//   E. the callers: no file of the hub calls an act at once, and none calls a step of an act without waiting for it.
// An account that is on its way while a landing is waited for, or whose folder holds a sign-in not known to be its own: test-accounts-leaving, test-accounts-foreign-signin.
// Run: node scripts/test-accounts-landing.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { livesOf } from './lib/accounts-lives.mjs';
const require = createRequire(import.meta.url);
const { ACTS } = require('./lib/accounts-landed.cjs');
const { ok, report } = checker();
const { REPO, ROOT, F0, KEY, OAT, MUT, SRC, mutant, AccountManager, AURSRC, AUR, ROUTES, hush, turn, sleep, until, life, settle, held, signIn, doorOf, counted, stop } = livesOf('accounts-landing');
const AI = require(path.join(REPO, 'src/account-identity.js'));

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
  const auth = { enabled: true, exportPasswordRecord: () => ({ salt: 's', hash: 'h' }), importPasswordRecord: () => { set++; }, issueToken: () => 'x', nameFor: () => 'vs_token', loginLine: (t, q, age, name) => `${name}=${t}` };
  let n = 0; const hub = (mod, tasks = null) => { const dataDir = path.join(ROOT, 'cfg-' + (++n)); fs.mkdirSync(dataDir, { recursive: true });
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
  // A NAME THE FILE ITSELF MAKES A SET OR A MAP is no store (2.369.462: the ids of a channel digest stand in a Set named `accounts`): its last making before the call, and the call in the same block (no line between them stands further left)
  const plainSet = (t, at, name) => { const d = [...t.slice(0, at).matchAll(new RegExp(`\\b${name} = (new (?:Set|Map)\\()?`, 'g'))].pop(); if (!d || !d[1]) return false;
    const left = (l) => /^[ \t]*/.exec(l)[0].length, L = t.slice(t.lastIndexOf('\n', d.index) + 1, at).split('\n'); return L.every((l) => !l.trim() || left(l) >= left(L[0])); };
  const atOnce = (all) => { const bad = []; for (const [f, t] of all) { for (const m of t.matchAll(AT_ONCE)) { const who = (/(?:[\w$]+(?:\?\.)?\(\)|[\w$)\]]+)\??$/.exec(t.slice(Math.max(0, m.index - 80), m.index)) || [''])[0]; if (who && (own.includes(m[1]) || (/^(?:(?:accounts|acct|A0|am|accountManager|_accounts)|(?:getAccounts|A)(?:\?\.)?\(\))\??$/.test(who) && !(/^\w+$/.test(who) && plainSet(t, m.index, who))))) bad.push(`${f}: ${who}${m[0]}`); } } return bad; };   // (whose it is: a name, or a call that answers the store)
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
  const inSet = (t) => atOnce(plant('src/zz-new.js', t)), SET = '  const ends = new Map(), accounts = new Set();\n  for (const k of ids) { accounts.add(k); }\n';
  ok(inSet(`function a() {\n${SET}}\n`).length === 0, 'E a Set of the file\'s own that is named like the store is none', inSet(`function a() {\n${SET}}\n`));
  const past = inSet(`function a() {\n${SET}}\naccounts.add({ key });\n`), anew = inSet('function a() {\n  let accounts = new Set();\n  accounts = getAccounts();\n  accounts.add({ key });\n}\n'), itsOwn = inSet(`function a() {\n${SET}  accounts.setOat(id, token);\n}\n`);
  ok(past.length === 1 && anew.length === 1 && itsOwn.length === 1, 'RED CONTROLS (planted): the store called behind that block, under a name that was a Set before, and by an act only the store has, are named all the same', { past, anew, itsOwn });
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

stop();
report('test-accounts-landing');
