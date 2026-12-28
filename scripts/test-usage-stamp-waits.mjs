#!/usr/bin/env node
// test-usage-stamp-waits — row B-10dd (lane hub-loop-stalls): A USAGE READ NOBODY PRESSED WAITS FOR ITS STAMP BESIDE THE LOOP. Before a
// continue nobody typed, the gate reads the account's usage; that read is allowed once a minute an account, and the minute is kept by a
// stamp that stands ON THE DISK before the read starts (r5806 law C: a restart opens no second read). The hub's loop used to stand still
// until the storage had taken that stamp. FAST, in process: the REAL engine's gate (beforeAutoResumeFire) over the REAL auto-resume and the
// REAL store writer, whose thread is the stand-in that keeps or refuses a write (scripts/fixtures/store-stand-writer.cjs); the read itself
// is a counted stand-in.
//   ① while the storage keeps the stamp: nothing is read, nobody waits on the loop, a second conversation's gate for the same account
//      shares it; the write landed: ONE read, with the stamp already in the file, and both gates answer. RED copy: the read not waiting.
//   ② the storage refuses the stamp: no read, both gates decide on the reading that is filed; the storage well again: the read goes.
//   ③ a person's press meanwhile waits behind no stamp: it reads at once, and the gate whose stamp was out shares that ONE read.
//      RED copy: the press waiting with the others.
//   ④ a stamp cut by its tick's bound: no read, the gate says «next tick» (never a refusal of the wall), and the next gate reads.
//   ⑤ the stamp by itself (auto-resume's askUnpressedRead; until row B-10dd section U of test-auto-resume-record): allowed only with the stamp in
//      the file, one stamp an account at a time, none left behind by a storage that refuses. RED copy: the stamp only queued.
//   ⑦ the account's ladder asks while a gate's stamp is out: it is refused by the minute, and the gate's read counts as the ladder's. RED copy: its own mark put back over it.
//   ⑥ a tick's stamps go out side by side, and the time they are out together is spent once. RED copy: each counted alone.
// Run: node scripts/test-usage-stamp-waits.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST: the re-home comes before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ENG = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
const AR = require(path.join(REPO, 'src/server/auto-resume.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const { ok, report } = checker();
const ROOT = scratch('usage-stamp-waits');
const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const STORE = 'auto-resume.json';
const quiet = { log() { }, warn() { }, error() { } };
console.warn = () => { };
const say = console.log.bind(console), hush = (fn) => { const l = console.log; console.log = () => { }; try { return fn(); } finally { console.log = l; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (pred, what, ms = 10000) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(5); } };
const PLANTS = new Map();
globalThis.__usStampPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const redIf = (n, cond, words, detail) => (PLANTS.get(n) ? ok(cond, words, detail) : say(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read`));

let seq = 0;
/** one hub's gate: one signed-in account with a reading that says «usable», two conversations on it, the read counted */
function world(engine = ENG) {
  SAND.unhold(STORE); SAND.failOn(STORE, false); SAND.clearApplied(STORE);
  const dir = path.join(ROOT, `w${++seq}`), dataDir = path.join(dir, 'data'), cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const am = new AccountManager({ dataDir }), M = am.createSubscription({ name: 'Member One' }).id;
  fs.writeFileSync(path.join(am.subDir(M), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-a', refreshToken: 'made-up-r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
  const sec = Math.floor(Date.now() / 1000);
  fs.writeFileSync(path.join(cacheDir, M + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: sec + 2 * 3600 }, sevenDay: { utilization: 0.1, resetsAt: sec + 3 * 86400 } }));
  const sessions = new Map(['s1', 's2'].map((id) => [id, { backend: 'claude', mode: 'chat', host: null, _webuiId: id, claudeSessionId: 'cid-' + id, _accountId: M, name: id, cwd: dir, sockName: 'cw-' + id, buffer: '', createdAt: Date.now(), pty: { write() { } } }]));
  const W = SW.create({ log: quiet, workerPath: SAND.path, graceMs: 30000, durableMs: 60000 });   // its bound: 10 s — no slow machine crosses it here
  let flushes = 0; const f0 = W.flushSync; W.flushSync = (...a) => { flushes++; return f0(...a); };
  const ar = hush(() => AR.create({ dataDir, activeSessions: sessions, serverSetting: () => undefined, log: () => { }, sendToSession: () => true, notify: () => { }, broadcast: () => { }, storeWriter: W }));
  const stamped = () => { try { return !!(JSON.parse(fs.readFileSync(path.join(dataDir, STORE), 'utf8')).reads || {})[M]; } catch { return false; } };
  const reads = [];
  const eng = hush(() => engine.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: () => 1, serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ar, getQuotaProbe: () => (key) => { reads.push({ own: key === M, stamped: stamped() }); return true; }, getSessionMetaStore: () => null,
  }));
  /** a conversation's gate, asked as auto-resume asks it; `done` once it has answered */
  const gate = (id, o) => { const g = { done: false, says: null }; g.p = hush(() => eng.beforeAutoResumeFire(id, sessions.get(id), o)).then((v) => { g.done = true; g.says = v; }); return g; };
  return { M, sessions, W, ar, eng, reads, stamped, gate, flushes: () => flushes, stop: () => { SAND.unhold(STORE); try { W.stop(); } catch { } } };
}
const held = () => SAND.applied(STORE).includes('hold');
const seen = (w, ...gates) => ({ reads: w.reads.slice(), gates: gates.map((g) => [g.done, g.says]), flushes: w.flushes(), stamped: w.stamped() });

say('① the storage keeps the stamp\'s write: nothing is read before it stands on the disk, and the hub goes on');
{
  const run = async (engine) => {
    const w = world(engine); SAND.holdUntil(STORE);
    const a = w.gate('s1'); await waitFor(held, 'the stamp\'s write to reach the storage');
    const b = w.gate('s2'); await sleep(50);
    const whileHeld = seen(w, a, b);
    SAND.unhold(STORE); await a.p; await b.p;
    const after = seen(w, a, b); w.stop();
    return { whileHeld, after };
  };
  const r = await run(ENG);
  ok(r.whileHeld.reads.length === 0 && !r.whileHeld.gates.some((g) => g[0]) && r.whileHeld.stamped === false, 'while the storage keeps it: no usage read has begun, and neither of the account\'s two gates has answered', r);
  ok(r.whileHeld.flushes === 0 && r.after.flushes === 0, 'the hub\'s loop waits on nothing for it: not one synchronous flush', r);
  ok(r.after.reads.length === 1 && r.after.reads[0].own === true && r.after.reads[0].stamped === true, 'the write landed: ONE read of the account for both, begun with its stamp already in the file', r);
  ok(r.after.gates.every((g) => g[0] && g[1] === true), 'both gates then answer, each on the reading it waited for: both may continue', r);
  const MC = mutantCopies('usage-stamp-waits', REPO), SRC = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
  const x = await run(MC.load('src/server/usage-pool-engine.js', anchored(SRC, '  const run = !waits ? read() : door.then((d) => {', "  const run = (globalThis.__usStampPlant('A'), true) ? read() : door.then((d) => {", 'the read not waiting'), 'not-waiting'));
  redIf('A', x.whileHeld.reads.length === 1 && x.whileHeld.reads[0].stamped === false, 'RED CONTROL (the read not waiting for its stamp): it begins while the disk has none — a restart now would begin another', x);

  say('③ a person\'s press while a stamp is out waits behind none');
  const pressRun = async (engine, came) => {
    const w = world(engine); SAND.holdUntil(STORE);
    const a = w.gate('s1'); await waitFor(held, 'the stamp\'s write to reach the storage');
    const p = w.gate('s2', { personAsked: true });
    if (came) await waitFor(() => p.done, 'the press\'s own gate to answer'); else await sleep(300);   // the copy never answers here: a pause, no bound that is judged
    const whileHeld = seen(w, a, p);
    SAND.unhold(STORE); await a.p; await p.p;
    const after = seen(w, a, p); w.stop();
    return { whileHeld, after };
  };
  const p = await pressRun(ENG, true);
  ok(p.whileHeld.reads.length === 1 && p.whileHeld.gates[1][0] === true && p.whileHeld.gates[1][1] === true && p.whileHeld.gates[0][0] === false, 'the storage still keeping the stamp, the press has read the account and has its answer', p);
  ok(p.after.reads.length === 1 && p.after.gates[0][0] === true && p.after.gates[0][1] === true, 'the stamp landed: the waiting gate takes the press\'s reading — no second read of the account', p);
  const px = await pressRun(MC.load('src/server/usage-pool-engine.js', anchored(SRC, 'if (p && p.stamp && !personAsked) return', "if (p && p.stamp && (globalThis.__usStampPlant('P'), true)) return", 'the press with the others'), 'press-waits'), false);
  redIf('P', px.whileHeld.reads.length === 0 && px.whileHeld.gates[1][0] === false, 'RED CONTROL (the press waiting with the others): a person\'s press stands as long as the storage keeps a stamp that is not its own', px);
}

say('⑦ the ladder behind a gate\'s stamp: the read that was made stands');
{
  const MC = mutantCopies('usage-stamp-ladder', REPO), SRC = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
  const both = async (engine) => {
    const w = world(engine), s1 = w.sessions.get('s1'); s1._autoResume = true; SAND.holdUntil(STORE);
    const a = w.gate('s1'); await waitFor(held, 'the stamp\'s write to reach the storage');
    hush(() => w.eng._scheduleWallProbe(s1, w.M, null, 1)); const L = w.eng._ladderOf(w.M); clearTimeout(L.timer); L.timer = null; const rung = hush(() => w.eng._ladderRung(w.M)); await sleep(20); const asks = L.reading === true;
    SAND.unhold(STORE); await a.p; await rung; clearTimeout(L.timer); const r = { asks, reads: w.reads.length, marked: L.readAt > 0, counted: L.reads || 0 }; w.stop(); return r;
  };
  const r = await both(ENG), x = await both(MC.load('src/server/usage-pool-engine.js', anchored(SRC, 'if (L.readAt === mark) L.readAt = readAt0;', "globalThis.__usStampPlant('L'); L.readAt = readAt0;", 'the rung puts its mark back'), 'mark-put-back'));
  ok(r.asks && r.reads === 1 && r.marked && r.counted === 0, 'a gate has read the account while the ladder\'s own ask waited: one read, the ladder counts none of its own, and knows that its account has been read', r);
  redIf('L', x.marked === false, 'RED CONTROL (the rung puts back what stood before it asked): the ladder forgets that read, and a gate of its own conversation may make another', x);
}

say('② the storage refuses the stamp: no read, and nothing is left behind');
{
  const w = world(); SAND.failOn(STORE, true);
  const a = w.gate('s1'), b = w.gate('s2'); await a.p; await b.p;
  const no = seen(w, a, b), applied = SAND.applied(STORE).includes('fail');
  ok(applied && no.reads.length === 0 && no.gates.every((g) => g[0]) && no.flushes === 0, 'refused: nothing is read, and both gates still answer — on the reading that is filed', no);
  SAND.failOn(STORE, false); hush(() => w.ar.tick(Date.now()));   // (the next tick: one refused wait a tick is all the storage is asked)
  const c = w.gate('s1'); await c.p;
  const yes = seen(w, c);
  ok(yes.reads.length === 1 && yes.reads[0].stamped === true && c.says === true, 'the storage well again: the next gate\'s stamp lands and the read goes — the refused one left no floor behind', yes);
  w.stop();
}

say('④ a stamp cut short by its tick\'s bound: no read, «next tick»');
{
  const w = world(); SAND.holdUntil(STORE);
  const tick = { bound: 200, held: 160, startedAt: Date.now(), left: { stamp: 0, record: 0 } };   // PLACED: what this tick's landings took before
  const a = w.gate('s1', { tick }); await a.p;
  const s = w.sessions.get('s1'), cut = { ...seen(w, a), deferred: s._gateDeferred ? { why: s._gateDeferred.why, its: s._gateDeferred.tick === tick } : null, spent: tick.held >= tick.bound };
  ok(cut.reads.length === 0 && a.says === false && cut.deferred && cut.deferred.why === 'tick-bound' && cut.deferred.its === true && cut.spent, 'given only the 40 ms its tick has left, on a storage that keeps the write: nothing is read, the gate says «next tick» with the tick it was handed, and that tick\'s bound is spent', cut);
  SAND.unhold(STORE); delete s._gateDeferred;
  await waitFor(() => !w.W.stats().some((x) => x.inflight || x.dirty), 'the cut write to settle');
  const b = w.gate('s1'); await b.p;
  ok(w.reads.length === 1 && w.reads[0].stamped === true && b.says === true, 'the next gate\'s stamp lands and the read goes', seen(w, b));
  w.stop();
}

{
  const ARS = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8'), MA = mutantCopies('usage-stamp-itself', REPO), copy = (from, to, tag) => MA.load('src/server/auto-resume.js', anchored(ARS, from, to, tag), tag.replace(/\W+/g, '-'));
  /** auto-resume alone over a folder of its own: no conversation, only the stamps */
  const alone = (Mod) => {
    SAND.unhold(STORE); SAND.failOn(STORE, false); SAND.clearApplied(STORE);
    const dataDir = path.join(ROOT, `w${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
    const W = SW.create({ log: quiet, workerPath: SAND.path, graceMs: 30000, durableMs: 60000 });   // its bound: 10 s — no slow machine crosses it here
    let flushes = 0; const f0 = W.flushSync; W.flushSync = (...a) => { flushes++; return f0(...a); };
    const ar = hush(() => Mod.create({ dataDir, activeSessions: new Map(), serverSetting: () => undefined, log: () => { }, sendToSession: () => false, notify: () => { }, broadcast: () => { }, storeWriter: W }));
    return { ar, W, flushes: () => flushes, onDisk: () => { try { return JSON.parse(fs.readFileSync(path.join(dataDir, STORE), 'utf8')).reads || {}; } catch { return {}; } }, stop: () => { SAND.unhold(STORE); try { W.stop(); } catch { } } };
  };

  say('⑤ the stamp by itself: the read is allowed only once the stamp is on the disk, and nobody waits on the loop for it');
  const stampRun = async (Mod) => {
    const w = alone(Mod); SAND.holdUntil(STORE);   // PLACED: the storage keeps the write until the leg lifts it
    const said = [], ask = (name, key) => { const r = hush(() => w.ar.askUnpressedRead(key)); if (typeof r.then !== 'function') said.push({ name, r, at: 'at once' }); else r.then((x) => { said.push({ name, r: x, disk: !!w.onDisk()[key] }); }); };
    ask('a', 'acct-a'); ask('a again', 'acct-a'); ask('b', 'acct-b');
    await waitFor(() => held() || w.W.stats().every((x) => !x.inflight && !x.dirty), 'the stamps\' write to reach the storage');
    const whileHeld = said.length, waitedOnTheLoop = w.flushes();   // the leg itself runs on: the loop is free while the write is held
    SAND.unhold(STORE); await waitFor(() => said.length === 3, 'the three answers'); await w.ar.whenSettled();
    const by = Object.fromEntries(said.map((x) => [x.name, x]));
    // a stamp the storage refuses: no read, and no floor left behind — asked again once the storage is well (a tick ends the one refused wait)
    SAND.failOn(STORE, true); const no = await hush(() => w.ar.askUnpressedRead('acct-c'));
    SAND.failOn(STORE, false); hush(() => w.ar.tick(Date.now())); const then = await hush(() => w.ar.askUnpressedRead('acct-c'));
    const o = { whileHeld, waitedOnTheLoop, a: by.a, again: by['a again'], b: by.b, no, then, disk: Object.keys(w.onDisk()).sort().join() }; w.stop(); return o;
  };
  const u = await stampRun(AR);
  ok(u.whileHeld === 0 && u.waitedOnTheLoop === 0, 'the storage keeps the stamp\'s write: nobody is told «read» and nothing waits on the loop — not one synchronous flush, the hub goes on', u);
  ok(u.a.r.ok === true && u.a.disk === true && u.b.r.ok === true && u.b.disk === true, 'the write landed: each account\'s read is allowed, its stamp ALREADY in the file as the answer comes (a restart in the next instant finds the floor)', u);
  ok(u.again.r.ok === false && u.again.r.why === 'floor', 'who asks for the same account while its stamp is out is answered behind it: the floor — one stamp, one read', u);
  ok(u.no.ok === false && u.no.why === 'not-on-disk' && u.then.ok === true && u.disk === 'acct-a,acct-b,acct-c', 'a stamp the storage refuses: no read, and it leaves no floor behind — asked again on a storage that is well, the read is allowed', u);
  const ux = await stampRun(copy("      if (!landRecordThen(`the usage-read stamp of ${k}`, { tick }, (landed, r) => (landed ? said({ ok: true }) : no(r && r.why)))) no(lastRefusal);", "      globalThis.__usStampPlant('U'); save(); said({ ok: true });", 'the stamp only queued'));
  redIf('U', ux.whileHeld > 0 && ux.a.disk === false, 'RED CONTROL (the stamp only queued, the read allowed at once): the read goes out with no stamp on the disk — a restart then opens the floor again', ux);

  // counted one after the other, three accounts on a slow disk would leave nothing of the tick's bound for the records behind them. Judged against the leg's own clock
  say('⑥ a tick\'s stamps, one an account, go out side by side: the time they are out together is spent ONCE of the tick\'s one bound');
  const together = async (Mod) => {
    const w = alone(Mod), tick = { bound: 10000, held: 0, left: { stamp: 0, record: 0 } }, t0 = Date.now(); SAND.holdUntil(STORE);
    const all = ['x', 'y', 'z'].map((k) => hush(() => w.ar.askUnpressedRead(k, { tick })));
    await waitFor(held, 'the stamps\' write to reach the storage'); await sleep(100); SAND.unhold(STORE);
    const said = await Promise.all(all), whole = Date.now() - t0; w.stop();
    return { ok: said.filter((x) => x.ok).length, held: tick.held, whole, out: tick.out };
  };
  const u5 = await together(AR);
  ok(u5.ok === 3 && u5.held > 0 && u5.held <= u5.whole && u5.out === 0, `three accounts' stamps out together on a slow storage: ${u5.held} ms of the tick's bound are spent, no more than the leg itself took (${u5.whole} ms)`, u5);
  const u5x = await together(copy('tick.held += Math.max(0, now - tick.since);', "globalThis.__usStampPlant('U5'); tick.held += now - t0;", 'each landing counted alone'));
  redIf('U5', u5x.held > u5x.whole, `RED CONTROL (each landing counted alone): ${u5x.held} ms spent in a leg of ${u5x.whole} ms`, u5x);
}
report();
