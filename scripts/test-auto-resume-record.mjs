#!/usr/bin/env node
// test-auto-resume-record — R9 of row B-9a24 (lane lg-store-writes, the coordinator r3487 / r4350; B-574d): auto-resume.json is written
// by THE STORE WRITER, and A CONTINUE's RECORD IS ON DISK BEFORE ITS DELIVERY (src/server/auto-resume.js recordBeforeDelivery: the arm
// off and the fire noted, landed by the writer's synchronous road). FAST, in process + one child per kill: the real module over scratch
// folders, its writer thread a stand-in that runs the real writeJob after a held delay or fails the write
// (scripts/fixtures/store-stand-writer.cjs).
//   K. A REAL KILL inside the first continue's delivery (a child, scripts/fixtures/auto-resume-kill.cjs, SIGKILLed in sendToSession with
//      the writer's thread HELD): a fresh start continues nothing more — the conversation is continued at most once. RED copy: the
//      record only queued before the delivery — the fresh start continues it a second time.
//   L. A record that cannot land: nothing is delivered and the arm stands; the disk answering, the next tick continues it once. RED
//      copy: a landing that is not checked — the continue goes out with no record on disk.
//   D. A delivery that fails: the arm and the breaker are put back; the next tick continues it once. RED copy: no put-back — the
//      conversation is never continued. D2 (F2, 主开发 r4551): the put-back is ON DISK when the call returns (red: only queued); D3: a
//      put-back that cannot land says ONE journal line, a count and a code.
//   M. F1 (主开发 r4551): AT MOST ONE BOUNDED WAIT A TICK — three due arms, a writer whose thread holds past its bound: ONE flush asked in
//      the tick, nothing delivered, each spend hold given back once; the next tick, the stalled job still the lane's: no flush at all
//      (laneHeld, N); the job settled: three continues. RED copies: both guards removed (three waits); laneHeld's question removed.
//   B. the bulk resume's site: a record that cannot land — rec.failed «not-delivered», each batch hold given back once, nothing sent.
//      RED copy: the refused landing not checked there.
// Run: node scripts/test-auto-resume-record.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const SW = require(path.join(REPO, 'src/store-writer.js'));
const AR = require(path.join(REPO, 'src/server/auto-resume.js'));
const { ok, report } = checker();
const ROOT = scratch('ar-record');
const quiet = { log() { }, warn() { }, error() { } };
const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')), SAND = STAND.make(path.join(ROOT, 'stand'));
// 主开发 r15026 / r15622: SCENES SIDE BY SIDE, NONE SHORTENED — what waits on a clock the product owns or a leg places waits beside another such
// scene: O with TA and its red, M5 with its red, T3 with its red. Each has a folder, a writer and conversations of its own; a scene beside one
// that places a hold stands on BESIDE, a stand-in of its own (the switches are files of one folder, named by the store's basename alone). M, M4,
// TB, TC and F1 stay alone: they hold the loop, or judge a bound on it. Every row is judged and printed where it stood
const BESIDE = STAND.make(path.join(ROOT, 'stand-beside'));
const lives = [];
let stalls = 0;
const mkW = (o = {}) => { const W = SW.create({ log: quiet, workerPath: SAND.path, durableMs: 1500, ...o }); lives.push(W); return W; };
let dn = 0;
const dirOf = (n) => { const d = path.join(ROOT, `${n}-${++dn}`); fs.mkdirSync(d, { recursive: true }); return d; };
const sess = () => ({ mode: 'chat', backend: 'claude', pty: {}, _isStreaming: false });
const fileOf = (d) => path.join(d, 'auto-resume.json');
const armOnDisk = (d) => { try { return !!((JSON.parse(fs.readFileSync(fileOf(d), 'utf8')).armed || {}).s1); } catch { return null; } };
/** one auto-resume over `d`: its own writer, a live conversation s1, a send that answers `deliver()` (true: delivered) */
const world = (Mod, d, W, deliver = () => true) => {
  const sent = [], sessions = new Map([['s1', sess()]]);
  const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
    sendToSession: (id, s, text) => { if (!deliver()) return false; sent.push({ id, text }); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W }));
  return { ar, sessions, sent };
};
const MUT = mutantCopies('ar-record', REPO);
const ARSRC = fs.readFileSync(path.join(REPO, 'src/server/auto-resume.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 主开发 r8228 (THE TIER RULE: ten seconds alone): the red-control RUNS of the real-writer stall scenes — M's three copies (F1's two
// guards removed; laneHeld's question removed; the tick's refusal never ended), M4's (the in-flight job not marked held), O's («written»
// alone read as landed) and TC's (the lane's mark asked before the tick's bound) — run in the HEAVY TWIN, scripts/test-auto-resume-record-
// stalls.mjs (this file with VS_AR_RECORD_STALLS=1: every leg, those six with them). The fast row runs every law's own leg and every
// other red; a unit that touches the auto-resume record is handed the twin as its own heavy read (its ci.mjs row's reads)
const STALLS = process.env.VS_AR_RECORD_STALLS === '1';
if (!STALLS) console.log('(the red-control runs of the stall scenes M, M2, M4, O and TC run in the heavy twin test-auto-resume-record-stalls — r8228)');
// r7512: THE REAL WRITE UNDER A PLACED CLOCK WAITS FOR ITS OWN END (the writer's exit form, deadline: Infinity) — never the real writer's
// own wall-clock bound (a third of the grace, 200 ms in the legs of graceMs 600): only the leg's PLACED clock judges such a landing (T, TA, TB, M2, M4)
const ownEnd = (o = {}) => ({ ...o, budgetMs: undefined, deadline: Infinity });
// 主开发 r14121 (the release's hosted run, T3 red twice on a slow runner): a leg on the REAL clock whose fact is the record's LANDING
// (the yes) takes a writer whose landing bound no slow machine crosses — graceMs 30000, its bound 10 s (as T4) — never the 600-grace
// writer's 200 ms, which a loaded runner crosses between the hold and its lifting (the landing then answered NO: another road, another
// word). PAST_THE_BOUND_MS: a pause the legs place between the in-flight read and the lifting, longer than that 200 ms
const LANDS_GRACE_MS = 30000, PAST_THE_BOUND_MS = 300;
// 主开发 r16425 (T2 red once at load 29, run 61aa51747-20261223082949-box: three records not on disk in 200 ms): A SCENE THAT NEEDS THE
// 200 ms FOR ITS NO, AND THEN A YES, PLACES THE WRITER's CLOCK FOR THE YES — from there the product is handed the bound of LANDS_GRACE_MS
// (10 s) by the writer's own question (flushDeadline), and hands it on itself (T2, TC). A scene that needs no NO takes LANDS_GRACE_MS (F1)
const landsFrom = (W, at = () => 0) => { W.flushDeadline = (b = LANDS_GRACE_MS / 3) => at() + b; };
/** a wait ON THE FACT the leg judges, its expiry a NAMED harness line (r4340 law 1) */
const waitFor = async (pred, ms, what) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(10); } };
/** r14121: the product's own word for a continue not sent on its yes — its journal line «its record landed and nothing was sent (<word>)» */
const whyOf = (logs, id) => { const m = logs.map((l) => new RegExp(`^\\[auto-resume\\] ${id}: its record landed and nothing was sent \\(([a-z-]+)\\)`).exec(l)).find(Boolean); return m ? m[1] : null; };
const LAND_CHECK = "    const out = landRecordThen(`the continue of ${id}`, { tick }, (landed, why) => {";   // r11645: the record's landing, on the writer's reply road
// 主开发 r5135 law 1: A CONTROL IS JUDGED ON THE FACT THAT ITS PLANT WAS IN FORCE. Each red copy carries its WITNESS — the planted site
// marks itself when the product reaches it (MARK, counted here; the copy a CHILD runs appends its mark to a file — KMARK); a placed
// hold or refusal is witnessed by the stand-in thread that applied it (SAND.applied). A plant never read in the window is a NAMED
// SKIP the gate counts, never a red and never a green
const PLANTS = new Map();
globalThis.__arPlantRead = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const MARK = (n) => ` globalThis.__arPlantRead && globalThis.__arPlantRead(${JSON.stringify(n)});`;
const KMARK_FILE = path.join(ROOT, 'k-plant-read');
const KMARK = ` require('fs').appendFileSync(${JSON.stringify(KMARK_FILE)}, 'K ');`;
const plantRead = (n) => PLANTS.get(n) || 0;
// r6087 (主开发; legs M1, N3, M4 counted 0 in runs 594ece2e7-20261129012007-both and fee09d592-20261128224244-both): THE TICK's ONE BOUNDED
// WAIT NEVER HAPPENED because a scene's own SETUP flush is bounded too (a third of the grace): when the setup's write outlasts it (rare —
// about one in 74), the writer marks the lane held by that write, and the tick's landing is refused at once (no flush, no wait; the
// product's law, F1). Each scene waits FOR its setup's write to land before it places its own stall (M6 places the race at will)
const setupLanded = (W, f) => waitFor(() => !W.laneHeld(f) && !W.stats().some((x) => x.file === f && x.inflight), 10000, "the scene's setup write to land");
const applied = (kind) => SAND.applied('auto-resume.json').filter((x) => x === kind).length;
const plantWindow = () => { PLANTS.clear(); SAND.clearApplied('auto-resume.json'); };
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
// 主开发 r14846 (b): A RED COPY's SOFT WAIT ENDS ON THE COPY's OWN FACT, where by the copy's own construction NOTHING CAN SETTLE
// after it (scenes I and T say why, by line); the green's ends on its settle. Neither by the harness bound is a NAMED NOT FORMED,
// never the leg's verdict (was: a race against a fixed sleep(3000) / sleep(2000))
const SETTLE_OR_FACT_MS = 10000;
const settledOr = async (ar, fact, scene, what) => {
  let settled = false; ar.whenSettled().then(() => { settled = true; });
  try { await waitFor(() => settled || fact(), SETTLE_OR_FACT_MS, `scene ${scene}'s settle or ${what}`); return true; }
  catch { ok(false, `THE SCENE ${scene} NOT FORMED (主开发 r14846): neither its settle nor ${what} came in ${SETTLE_OR_FACT_MS} ms — a harness line, never the leg's verdict`); return false; }
};

console.log('K. a REAL KILL inside the first continue\'s delivery, then a fresh start');
{
  const KILL = path.join(REPO, 'scripts/fixtures/auto-resume-kill.cjs');
  const killRun = async (modPath) => {
    const d = dirOf('k'), W = mkW(), w = world(AR, d, W);
    const resets = Date.now() + 60000;
    hush(() => w.ar.armIfEnabled('s1', w.sessions.get('s1'), resets, '5h limit'));
    W.flushSync([fileOf(d)]);   // the wall's arm on disk, as a start finds it
    const armedBefore = armOnDisk(d);
    SAND.hold('auto-resume.json', 300);   // the child's writer thread is this suite's stand-in: its write waits 300 ms
    let r = null;
    try { r = spawnSync(process.execPath, [KILL, modPath, d, SAND.path, String(resets)], { encoding: 'utf8', timeout: 30000 }); } finally { SAND.unhold('auto-resume.json'); }
    const armAfterKill = armOnDisk(d);
    const fresh = world(AR, d, mkW());
    const again = hush(() => fresh.ar.tick(resets + AR.GRACE_MS + 120000));
    await fresh.ar.whenSettled();   // r11645: its continue follows its record's landing
    return { armedBefore, signal: r && r.signal, out: String((r && r.stdout) || '').trim().slice(0, 160), err: String((r && r.stderr) || '').trim().slice(-240), armAfterKill, again, sentAgain: fresh.sent.length };
  };
  const k = await killRun(path.join(REPO, 'src/server/auto-resume.js'));
  ok(k.armedBefore === true && k.signal === 'SIGKILL' && k.armAfterKill === false && k.again === 0 && k.sentAgain === 0, 'K1 a KILL inside the first continue\'s delivery: the record was on disk before it (the arm off), so the fresh start continues nothing more — at most once', k);
  const queued = MUT.write('src/server/auto-resume.js', anchored(ARSRC, LAND_CHECK, '    save();' + KMARK + '\n    const out = ((w0, o0, f) => { f(true); return true; })(`the continue of ${id}`, { tick }, (landed, why) => {', 'record only queued'), 'record-queued');
  try { fs.unlinkSync(KMARK_FILE); } catch { }
  const kx = await killRun(queued);
  const kxRead = (() => { try { return fs.readFileSync(KMARK_FILE, 'utf8').split(' ').filter(Boolean).length; } catch { return 0; } })();
  redIf(kxRead > 0 && kx.signal === 'SIGKILL', `the copy's planted «record only queued» line read in the child ${kxRead} time(s) before its kill (${kx.signal})`, kx.signal === 'SIGKILL' && kx.armAfterKill === true && kx.again === 1 && kx.sentAgain === 1, 'RED CONTROL (the record only queued before the delivery, the release\'s order on the store writer): the same kill leaves the arm on disk — the fresh start continues it a SECOND time — red', kx);
  // K2 (r4551's should): a kill placed BEFORE the landing (in the spend authorizer the fire asks first): the arm is still on disk —
  // after the restart it is continued ONCE
  const kb = await (async () => {
    const d = dirOf('kb'), W = mkW(), w = world(AR, d, W);
    const resets = Date.now() + 60000;
    hush(() => w.ar.armIfEnabled('s1', w.sessions.get('s1'), resets, '5h limit'));
    W.flushSync([fileOf(d)]);
    const r = spawnSync(process.execPath, [KILL, path.join(REPO, 'src/server/auto-resume.js'), d, SAND.path, String(resets), 'before'], { encoding: 'utf8', timeout: 30000 });
    const armAfterKill = armOnDisk(d), fresh = world(AR, d, mkW());
    const again = hush(() => fresh.ar.tick(resets + AR.GRACE_MS + 120000));
    await fresh.ar.whenSettled();   // r11645: its continue follows its record's landing
    return { signal: r.signal, armAfterKill, again, sentAgain: fresh.sent.length };
  })();
  ok(kb.signal === 'SIGKILL' && kb.armAfterKill === true && kb.again === 1 && kb.sentAgain === 1, 'K2 a kill placed BEFORE the landing: the arm is still on disk, so after the restart the conversation is continued ONCE', kb);
}

console.log('L. a record that cannot land: nothing is delivered, the arm stands');
{
  const landRun = async (Mod) => {
    const d = dirOf('l'), W = mkW({ durableMs: 300 }), auth = [], rel = [];
    const sessions = new Map([['s1', sess()]]), sent = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id, s2, text) => { sent.push({ id, text }); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W,
      authorizeSpend: (id, s2, ident, o) => { if (!(o && o.hold)) return { ok: true }; const h = { id, n: auth.length }; auth.push(h); return { ok: true, hold: h }; }, releaseSpend: (id, s2, h) => { rel.push(h); }, noteSpend: () => { } }));
    const w = { ar, sessions, sent };
    const resets = Date.now() + 60000;
    hush(() => w.ar.armIfEnabled('s1', w.sessions.get('s1'), resets, '5h limit'));
    W.flushSync([fileOf(d)]);
    SAND.failOn('auto-resume.json', true);
    let first = null;
    try { first = hush(() => w.ar.tick(resets + AR.GRACE_MS + 1)); await w.ar.whenSettled(); } finally { SAND.failOn('auto-resume.json', false); }   // r11645: its record's answer, then the storage well
    const sentWhileRefused = w.sent.length, armedWhileRefused = hush(() => w.ar.statusFor('s1')).armed === true;
    W.flushSync([fileOf(d)]);   // r14362: the disk answering — what is owed lands by the synchronous road, which sets the writer's 1 s failure backoff aside (a landing waits it out: a clock this leg does not judge)
    const second = hush(() => w.ar.tick(resets + AR.GRACE_MS + 2000));
    await w.ar.whenSettled();
    return { first, sentWhileRefused, armedWhileRefused, second, sent: w.sent.length, armOnDisk: armOnDisk(d), auth: auth.length, released: rel.length, releasedOnce: rel.length === 1 && rel[0] === auth[0] };
  };
  const l = await landRun(AR);
  ok(l.auth === 2 && l.releasedOnce, 'L2 the refused landing\'s spend hold is given back EXACTLY once (the second, delivered, is charged)', l);
  ok(l.first === 1 && l.sentWhileRefused === 0 && l.armedWhileRefused && l.second === 1 && l.sent === 1 && l.armOnDisk === false, 'L1 a continue whose record cannot land is NOT delivered (the arm stands); with the disk answering the next tick continues it once, its record on disk', l);
  const AMun = MUT.load('src/server/auto-resume.js', anchored(ARSRC, "      if (!landed) { if (flying.get(id) === token) { const left = offList(); flying.delete(id); if (left) unnote(); else { back(); save(); } } then(null, why); return; }\n", '     ' + MARK('L') + '\n', 'a landing not checked'), 'landing-unchecked');   // r11645: the reply road's no, planted away
  plantWindow();
  const lx = await landRun(AMun), lxW = { read: plantRead('L'), fail: applied('fail') };
  redIf(lxW.read > 0 && lxW.fail > 0, `the copy's unchecked landing read ${lxW.read} time(s), the placed refusal applied ${lxW.fail} time(s)`, lx.sentWhileRefused === 1, 'RED CONTROL (a landing that is not checked): the continue goes out while its record is not on disk — red', lx);
}

console.log('D. a delivery that fails: the arm and the breaker are put back');
{
  const failRun = async (Mod) => {
    const d = dirOf('d'); let tries = 0;
    const w = world(Mod, d, mkW(), () => (++tries > 1));   // the first delivery fails, the next succeeds
    const resets = Date.now() + 60000;
    hush(() => w.ar.armIfEnabled('s1', w.sessions.get('s1'), resets, '5h limit'));
    const first = hush(() => w.ar.tick(resets + AR.GRACE_MS + 1));
    await w.ar.whenSettled();   // r11645: the delivery follows its record's landing
    const armedAfterFail = hush(() => w.ar.statusFor('s1')).armed === true;
    const second = hush(() => w.ar.tick(resets + AR.GRACE_MS + 2000));
    await w.ar.whenSettled();
    return { first, armedAfterFail, second, sent: w.sent.length, tries };
  };
  const dd = await failRun(AR);
  ok(dd.first === 1 && dd.armedAfterFail && dd.second === 1 && dd.sent === 1, 'D1 a delivery that fails puts the arm and the breaker back: the next tick continues it once', dd);
  const AMnb = MUT.load('src/server/auto-resume.js', anchored(ARSRC, "could not deliver the continue prompt (will retry)`); giveBack(); putBack(() => close(false)); return; }", "could not deliver the continue prompt (will retry)`); giveBack();" + MARK('D') + " close(false); return; }", 'no put-back'), 'no-put-back');
  plantWindow();
  const dx = await failRun(AMnb), dxW = plantRead('D');
  redIf(dxW > 0, `the copy's failed-delivery branch without its put-back read ${dxW} time(s)`, dx.sent === 0 && !dx.armedAfterFail, 'RED CONTROL (no put-back after a failed delivery): the conversation is never continued — red', dx);
}

console.log('D2. F2 (主开发 r4551): the put-back is ON DISK, or said');
{
  const putRun = async (Mod) => {
    const d = dirOf('d2'), logs = [], sessions = new Map([['s1', sess()]]), W = mkW();
    let tries = 0;
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: () => (++tries > 1), notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)) }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('s1', sessions.get('s1'), resets, '5h limit'));
    W.flushSync([fileOf(d)]); await setupLanded(W, fileOf(d));   // r14362 (r6087's order): the arm on disk first — the tick's record is the file's next write
    SAND.clearApplied('auto-resume.json'); SAND.holdSeq('auto-resume.json', [0, 'until']);   // PLACED (r14362): the record written at once, the put-back's write held until the leg lifts it — a queued put-back is NOT on disk when the call returns (never a 300 ms clock on every write)
    let first = null, armOnDiskAtSettle = null;
    try {
      first = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
      // the red's settle comes with its put-back only queued (its write, whenever it starts, held on the thread); the law's settle waits
      // for its put-back, whose write the leg lifts once it is held (the thread's witness, its second hold applied)
      let settled = false; ar.whenSettled().then(() => { settled = true; });
      if (await settledOr(ar, () => applied('hold') >= 2, 'D2', 'the put-back\'s write held on the thread') && !settled) { SAND.unhold('auto-resume.json'); await ar.whenSettled(); }
      armOnDiskAtSettle = armOnDisk(d);   // r11645 law 4: read when its firing mark comes down
    } finally { SAND.unhold('auto-resume.json'); }
    return { first, armOnDiskAtSettle, said: logs.filter((l) => /had the wait put back in memory only/.test(l)).length };
  };
  const d2 = await putRun(AR);
  ok(d2.first === 1 && d2.armOnDiskAtSettle === true && d2.said === 0, 'D2 a delivery that fails after a good landing: the arm and the breaker are put back ON DISK before the conversation\'s firing mark comes down (主开发 r11645 law 4 — nothing to say)', d2);
  const AMq = MUT.load('src/server/auto-resume.js', anchored(ARSRC, "landRecordThen(`the wait of ${id} put back`, { tick }, (ok, r2) => { if (!ok) said(r2); finish(); });", "landRecordThen(`the wait of ${id} put back`, { tick }, (ok, r2) => { if (!ok) said(r2); });" + MARK('D2') + " finish();", 'put-back only queued'), 'put-back-queued');   // r11645: the mark comes down before the put-back lands
  plantWindow();
  const d2x = await putRun(AMq), d2xW = { read: plantRead('D2'), hold: applied('hold') };
  redIf(d2xW.read > 0 && d2xW.hold > 0, `the copy's site of the removed put-back landing read ${d2xW.read} time(s), the placed hold applied ${d2xW.hold} time(s)`, d2x.armOnDiskAtSettle === false, 'RED CONTROL (the put-back only queued): the call returns while the file still has the arm off — red', d2x);
  // D3: the put-back cannot land (the storage starts refusing at the failed delivery): ONE journal line, a count and a code, no account
  const d = dirOf('d3'), logs = [], sessions = new Map([['s1', sess()]]);
  const ar = hush(() => AR.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
    sendToSession: () => { SAND.failOn('auto-resume.json', true); return false; }, notify: () => { }, broadcast: () => { }, storeWriter: mkW({ durableMs: 300 }), log: (l) => logs.push(String(l)) }));
  const resets = Date.now() + 60000;
  hush(() => ar.armIfEnabled('s1', sessions.get('s1'), resets, '5h limit'));
  try { hush(() => ar.tick(resets + AR.GRACE_MS + 1)); await ar.whenSettled(); } finally { SAND.failOn('auto-resume.json', false); }   // r11645: the put-back's answer before the storage is well again
  const said = logs.filter((l) => /^\[auto-resume\] 1 continue not delivered had the wait put back in memory only \(not-durable\)/.test(l));
  ok(said.length === 1 && !/acct|account/i.test(said[0]) && hush(() => ar.statusFor('s1')).armed === true, 'D3 a put-back that cannot land is said ONCE in the journal, a count and a code (not-durable), no account — the arm stands in memory', { said, armed: ar.statusFor('s1').armed });
}

// The scenes above are judged: their writers end here. D3 leaves a refused write behind, tried again a second later by the product's own clock,
// and on a loaded machine that second is over inside a scene below
for (const W of lives.splice(0)) { try { W.stop(); } catch { } }
console.log('M. F1 (主开发 r4551): at most ONE bounded wait a tick');
{
  const stallRun = async (Mod) => {
    // a stand-in of its own: M1 and N1 count what THIS writer asked of the disk, and `applied` of the shared one says what anybody's did
    const stand = STAND.make(path.join(ROOT, 'stand-m' + (stalls += 1))), applied = (kind) => stand.applied('auto-resume.json').filter((x) => x === kind).length;
    plantWindow(); const d = dirOf('m'), W = mkW({ graceMs: 600, workerPath: stand.path });   // its bound: a third of the grace, 200 ms
    let flushes = 0; const f0 = W.flushSync, d0 = W.durable; W.durable = (...a) => { flushes++; return d0(...a); };   // r11645: a record's landing is asked on the reply road (durable)
    const auth = [], rel = [], sent = [], logs = [];
    const sessions = new Map(['m1', 'm2', 'm3'].map((k) => [k, sess()]));
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)),
      authorizeSpend: (id, s2, ident, o) => { if (!(o && o.hold)) return { ok: true }; const h = { id, n: auth.length }; auth.push(h); return { ok: true, hold: h }; }, releaseSpend: (id, s2, h) => { rel.push(h); }, noteSpend: () => { } }));
    const resets = Date.now() + 60000;
    for (const k of sessions.keys()) hush(() => ar.armIfEnabled(k, sessions.get(k), resets, '5h limit'));
    f0([fileOf(d)]); await setupLanded(W, fileOf(d)); flushes = 0;   // r6087: the setup's write landed
    stand.holdUntil('auto-resume.json');   // PLACED: the writer's thread holds its write until the leg lifts it (a fact, never a clock — r10680), past the 200 ms bound
    const n1 = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
    await ar.whenSettled();   // r11645: the tick's records are out together; their answers come at the bound
    const askedBefore = flushes; hush(() => ar.fireNow('m1', 'a pool move')); const afterRefusal = flushes - askedBefore; await ar.whenSettled();   // F1: refused at once until the next tick
    const t1 = { n: n1, afterRefusal, flushes: askedBefore, sent: sent.length, auth: auth.length, released: rel.length, onceEach: rel.length === auth.length && new Set(rel).size === rel.length, plants: Object.fromEntries(PLANTS), held: applied('hold') };
    flushes = 0;
    const heldBefore2 = applied('hold');
    const n2 = hush(() => ar.tick(resets + AR.GRACE_MS + 2));   // the next tick: the stalled job is still the lane's
    await ar.whenSettled();
    const t2 = { n: n2, flushes: flushes, asked: applied('hold') - heldBefore2, sent: sent.length, plants: Object.fromEntries(PLANTS), said: logs.filter((l) => /could not be written to auto-resume\.json — nothing was sent \(tried again later\)/.test(l)).length };
    const snap = () => JSON.stringify({ s: W.stats().map(({ oldestAgeMs, maxAgeMs, ...x }) => x), p: W.pending(fileOf(d)), w: W.waits() });
    const before = snap(); for (let q = 0; q < 100; q++) W.laneHeld(fileOf(d));
    const readsOnly = snap() === before;
    stand.unhold('auto-resume.json');
    await waitFor(() => !W.laneHeld(fileOf(d)) && !W.stats().some((x) => x.file === fileOf(d) && x.inflight), 10000, 'the stalled write to settle');
    W.flushDeadline = (b = 200) => b; W.durable = (f, o = {}) => { flushes++; return d0(f, { ...o, timeoutMs: 60000 }); }; flushes = 0;   // r8102: the writer free again, judged on the leg's clock (each landing waits for its own end)
    const n3 = hush(() => ar.tick(resets + AR.GRACE_MS + 3)), f3 = flushes;
    await ar.whenSettled();
    return { t1, t2, n3, f3, plants3: Object.fromEntries(PLANTS), sent: sent.length, once: new Set(sent).size === sent.length, readsOnly };
  };
  const m = await stallRun(AR);
  ok(m.t1.n === 3 && m.t1.flushes === 3 && m.t1.afterRefusal === 0 && m.t1.sent === 0 && m.t1.auth === 4 && m.t1.onceEach && m.t1.held === 1, 'M1 three due arms and a stalled writer: the tick\'s three records out TOGETHER, their waits inside ONE bound, the loop never waiting (主开发 r11652: the tick spends at most one bound in all with its landings out); the disk asked once (one write held); nothing delivered, each spend hold given back once (four: the tick\'s three and the pool move\'s); a continue asked after the refusal and before the next tick is refused at once (F1)', m);
  ok(m.t2.sent === 0 && m.t2.asked === 0, 'N1 the next tick while the stalled write is still the lane\'s: its records go out again (the loop never waits), the disk is asked NOTHING new (no second write while the stalled one holds the lane), nothing delivered', m.t2);
  ok(m.n3 === 3 && m.f3 === 3 && m.sent === 3 && m.once, 'M2 the writer free again (r8102: on the leg\'s clock, each landing waiting for its own end): the next tick continues all three, each once — three landings asked', m);
  if (STALLS) {   // r8228: M2's red-control run lives in the heavy twin (test-auto-resume-record-stalls); the fast row keeps the law's own leg
    // r8152 (1): M2's RED — the tick's refusal never ended (its per-tick reset removed): the writer free again, the next tick still refuses
    const m2x = await stallRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, "    landingRefused = false;   // F1: each tick may wait once on a landing\n", '   ' + MARK('M2') + '\n', 'the tick\'s refusal never ended'), 'refusal-never-ends'));
    redIf((m2x.plants3.M2 || 0) >= 3 && m2x.t1.held > 0, `the copy's site of the removed per-tick reset read ${m2x.plants3.M2 || 0} time(s) over the three ticks, the placed stall applied ${m2x.t1.held} time(s)`, m2x.n3 === 0 && m2x.sent === 0, 'RED CONTROL (the tick\'s refusal never ended — its per-tick reset removed): the writer free again, the next tick still refuses every due arm — nothing continued', m2x);
  }
  ok(m.t2.said === 2, 'N3 the stall is said ONCE A TICK in the journal — by the tick\'s first landing refused; the tick\'s other landings, out with it, say nothing again (r5209, 主开发 r11652)', m.t2);
  ok(m.readsOnly === true, 'N2 laneHeld only READS: asked a hundred times while the lane is held, the writer\'s state is the same as before (no store, no lane, no wait changed)', m.readsOnly);
  if (STALLS) {   // r8228: M's red-control run lives in the heavy twin (test-auto-resume-record-stalls); the fast row keeps the law's own leg
    const both = anchored(anchored(anchored(anchored(ARSRC, "    if (tick && !(budget > 0)) { lastRefusal = 'tick-bound'; return false; }   // r6226: this tick's landings spent a whole bound — refused at once\n", '', 'no tick bound (r6130: a third guard; the release had none)'), "...(Number.isFinite(bound) && bound > 0 ? { timeoutMs: bound } : {}), ", '', 'the landing without the budget'), "    if (landingRefused) return false;\n    const W = writer();\n    const budget = tick ? tick.bound - tick.held : null;\n", "   " + MARK('M') + "\n    const W = writer();\n    const budget = tick ? tick.bound - tick.held : null;\n", 'no per-tick refusal'), "    if (!laneCut && typeof W.laneHeld === 'function' && W.laneHeld(file)) { landingRefused = true; refusedWhy = lastRefusal = 'lane-held'; return false; }   // F1\n", '', 'no lane question');   // r11645: the reply road's own guards (landRecordThen)
    const mx = await stallRun(MUT.load('src/server/auto-resume.js', both, 'f1-off'));
    redIf((mx.t1.plants.M || 0) >= 3 && mx.t1.held > 0, `the copy's site of the removed per-tick refusal read ${mx.t1.plants.M || 0} time(s) in the tick, the placed stall applied ${mx.t1.held} time(s)`, mx.t1.afterRefusal === 1, 'RED CONTROL (F1\'s guards removed, on the reply road): a continue asked after the tick\'s refusal and before the next tick asks the stalled disk again (another landing out) — red', mx.t1);
  }
}

console.log('M3. the per-tick refusal ends at the next tick\'s start — a fact of the tick, never a clock of its own');
{
  const d = dirOf('m3'), W = mkW({ durableMs: 300 }); let flushes = 0; const f0 = W.flushSync, d0 = W.durable; W.durable = (...a) => { flushes++; return d0(...a); };   // r11645: a record's landing is asked on the reply road
  const sessions = new Map([['p1', sess()], ['p2', sess()]]), sent = [];
  const ar = hush(() => AR.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
    sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W }));
  const resets = Date.now() + 60000;
  hush(() => ar.armIfEnabled('p1', sessions.get('p1'), resets, '5h limit'));
  f0([fileOf(d)]); await setupLanded(W, fileOf(d)); flushes = 0;   // r6087: the setup's write landed
  SAND.failOn('auto-resume.json', true);   // PLACED: the write fails at once (no stall)
  let first = null; try { first = hush(() => ar.tick(resets + AR.GRACE_MS + 1)); await ar.whenSettled(); } finally { SAND.failOn('auto-resume.json', false); }   // r11645: its record's answer (failed), then the storage well
  const f1 = flushes;
  f0([fileOf(d)]);   // r14362: the writer answers again — what is owed lands by the synchronous road, which sets its 1 s failure backoff aside (the next tick's landing then writes at once, never after that clock)
  // the writer answers again — but no tick has started: a continue asked outside the tick (a pool move's fireNow) is still refused at once
  hush(() => ar.armIfEnabled('p2', sessions.get('p2'), Date.now() + 3600e3, '5h limit'));
  const moved = hush(() => ar.fireNow('p2', 'a pool move')), f2 = flushes;
  const next = hush(() => ar.tick(resets + AR.GRACE_MS + 2)), f3 = flushes;   // the next tick's start ends it
  await ar.whenSettled();
  ok(first === 1 && f1 === 1 && moved === false && f2 === 1 && next === 1 && f3 === 2 && sent.join() === 'p1', 'M3 after a refused landing the writer answers again, yet a continue asked before the next tick starts is refused at once (no flush); the next tick\'s start ends the refusal and its continue goes', { first, f1, moved, f2, next, f3, sent });
}

console.log('B. the bulk resume\'s site: a record that cannot land');
{
  const bulkRun = async (Mod, two = false) => {
    const d = dirOf('b'), rel = [], sent = [], taken = [];
    const stoppedRow = (name) => ({ backend: 'claude', mode: 'chat', pty: {}, name, _slot: 'A', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } });
    const rows = new Map([['b', stoppedRow('B1')], ...(two ? [['c', stoppedRow('C1')]] : [])]);
    const W = mkW({ durableMs: 300 }); let flushes = 0; const d0 = W.durable; W.durable = (...a) => { flushes++; return d0(...a); };   // r11645: the bulk's record is asked on the reply road
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: rows, serverSetting: () => false, sendToSession: (id) => { sent.push(id); return true; }, storeWriter: W,
      fireIdentity: (id, s2) => ({ key: s2._slot, name: s2._slot }),
      authorizeSpendBatch: (items) => { const holds = items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + (taken.push(null)) })); taken.splice(taken.length - holds.length, holds.length, ...holds.map((x) => x.hold)); return { ok: true, holds }; },   // every hold its own name (the row re-asks the gate: a new hold)
      renewSpend: () => { }, releaseSpend: (id, s2, h) => { rel.push(h); }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }),
      bulkPaceMs: 5, bulkGateWaitMs: 20, bulkGateHoldMs: 40 }));
    SAND.failOn('auto-resume.json', true);
    let st = null;
    try {
      const r0 = hush(() => ar.resumeBatch({}));
      await waitFor(() => { st = ar.batchStatus(r0.batchId); return !!(st && st.done); }, 10000, 'the bulk resume to end');
    } finally { SAND.failOn('auto-resume.json', false); }
    const eachOnce = rel.length === taken.length && new Set(rel).size === rel.length && taken.every((x) => rel.includes(x));
    return { sent: sent.length, failed: ((st && st.failed) || []).map((f) => f.why), taken: taken.slice(), released: rel.slice(), eachOnce, flushes };
  };
  const b = await bulkRun(AR);
  ok(b.sent === 0 && b.failed.join() === 'storage-busy' && b.eachOnce, 'B1 the bulk resume\'s continue whose record cannot land: not delivered, said by its row (rec.failed «storage-busy»), its batch hold given back ONCE, nothing sent', b);
  // B2 (主开发 r4555 (2)): A PERSON's PRESS IS ANSWERED AT ONCE — after the first refused landing the next row is answered at once
  // (no landing tried: one flush in all), each row said by its reason
  const b2 = await bulkRun(AR, true);
  ok(b2.sent === 0 && b2.failed.join() === 'storage-busy,storage-busy' && b2.flushes === 1 && b2.eachOnce, 'B2 a person\'s bulk press the storage refuses: the first row waits ONCE, the next is answered at once (one flush in all), both rows said «storage-busy», every hold taken given back exactly once (nothing spent)', b2);
  // the person's words for that row, with their zh and ja (the dialog draws them by row: src/lib/bulk-resume.js)
  const KEYW = '«{name}» was not resumed: the storage is busy and its record could not be written — try again in a moment.';
  const said = ['src/lib/bulk-resume.js', 'src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].map((f) => fs.readFileSync(path.join(REPO, f), 'utf8').includes(KEYW));
  ok(said.every(Boolean), 'B3 the row\'s words — the storage is busy, try again — are drawn by the dialog and carry their zh and ja', said);
  plantWindow();
  const bx = await bulkRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, "        if (!putBack) { log(`[auto-resume] ${e.id}: the record of this continue could not be written to auto-resume.json — nothing was sent (the bulk resume ${batchId})`); giveBack(); busy = true; rec.failed.push({ id: e.id, name: e.name, why: 'storage-busy' }); continue; }   // (a hold begun mid-batch too: answered at once, its row said)\n", '        ' + MARK('B') + '\n', 'bulk landing unchecked'), 'bulk-unchecked'));
  const bxW = { read: plantRead('B'), fail: applied('fail') };
  redIf(bxW.read > 0 && bxW.fail > 0, `the copy's site of the removed bulk check read ${bxW.read} time(s), the placed refusal applied ${bxW.fail} time(s)`, bx.sent === 1, 'RED CONTROL (the bulk site\'s refused landing not checked): the continue goes out with no record on disk — red', bx);
}

console.log('M4. r4812 M1: a write given up on IN FLIGHT marks its lane held — the stamp\'s sync wait (主开发 r11645: the stamp keeps that road) gives up on the file\'s own write; every later landing of the lane is refused at once until THAT job settles — the record\'s landing asks the lane first');
{
  const heldLaneRun = async (Mod, SWm = SW) => {
    plantWindow(); const d = dirOf('m4'), W = SWm.create({ log: quiet, workerPath: SAND.path, durableMs: 1500, graceMs: 600 }); lives.push(W);   // its bound: 200 ms
    let flushes = 0, asks = 0; const f0 = W.flushSync, d0 = W.durable;
    W.flushSync = (...a) => { flushes++; return f0(...a); }; W.durable = (...a) => { asks++; return d0(...a); };
    const sessions = new Map([['q1', sess()], ['q2', sess()]]), sent = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('q1', sessions.get('q1'), resets, '5h limit'));
    f0([fileOf(d)]); await setupLanded(W, fileOf(d)); flushes = 0;   // r6087: the setup's write landed
    SAND.holdUntil('auto-resume.json');   // PLACED: the thread holds the file's next write until the leg lifts it (a fact — r10680)
    hush(() => ar.armIfEnabled('q2', sessions.get('q2'), Date.now() + 3600e3, '5h limit'));   // a save: the file's OWN async write …
    d0(fileOf(d)).catch(() => { }); asks = 0;                                                    // … posted at once
    await waitFor(() => W.stats().some((x) => x.file === fileOf(d) && x.inflight), 5000, 'the file\'s own write to be in flight');
    const s1 = hush(() => ar.askUnpressedRead('k1')), f1 = flushes;          // the stamp's sync wait gives up on THAT job (the bound)
    // a tick with nothing due ends F1's one refused wait (it is a tick's), so the next stamp is judged by the LANE alone — without it F1
    // refused it in the red copy too and M4's red control could not bite (the kit's heavy read at 77ec24c6e, 77ec24c6e-20261213191316-box)
    hush(() => ar.tick(resets - 3600e3));   // an hour early: before every arm's six-minute lead (WF_LEAD_MS) — nothing due, nothing read
    const s2 = hush(() => ar.askUnpressedRead('k2')), f2 = flushes - f1;     // the job still in flight: the lane held — refused at once
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1)), a1 = asks;       // the tick's record: the lane held — refused at once, no landing asked
    await ar.whenSettled();
    SAND.unhold('auto-resume.json');
    await waitFor(() => !W.laneHeld(fileOf(d)) && !W.stats().some((x) => x.file === fileOf(d) && x.inflight), 10000, 'the stalled write to settle');
    W.flushDeadline = (b = 200) => b; W.durable = (f, o = {}) => d0(f, { ...o, timeoutMs: 60000 });   // r8102: the writer free again, on the leg's clock
    const n3 = hush(() => ar.tick(resets + AR.GRACE_MS + 2));
    await ar.whenSettled();
    return { s1: s1 && s1.ok, f1, s2: s2 && s2.ok, f2, n, a1, n3, sent: sent.join(), read: { M4: plantRead('M4'), N: plantRead('N') }, held: applied('hold') };
  };
  const m4 = await heldLaneRun(AR);
  ok(m4.s1 === false && m4.f1 === 1 && m4.s2 === false && m4.f2 === 0 && m4.n === 0 && m4.a1 === 0 && m4.n3 === 1 && m4.sent === 'q1', 'M4 the file\'s own write in flight: the stamp\'s sync wait gives up on it ONCE (its bound), and the lane is held — the next stamp and the tick\'s record are refused at once (no flush, no landing asked, nothing delivered) until THAT job settles; settled, the next tick continues it once', m4);
  if (STALLS) {   // r8228: M4's red-control runs live in the heavy twin (test-auto-resume-record-stalls); the fast row keeps the law's own leg
    const SWSRC = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
    const SWx = MUT.write('src/store-writer.js', anchored(SWSRC, '{ held.add(l); l.heldBy = l.inflight; const s0 = stores.get(busy.name);', '{ held.add(l);' + MARK('M4') + ' const s0 = stores.get(busy.name);', 'in-flight job not marked'), 'inflight-unmarked');   // stale-pins: kept (the red copy plants the pre-cure form on purpose)
    const SWm = require(SWx);
    const m4x = await heldLaneRun(AR, SWm);
    redIf(m4x.read.M4 > 0 && m4x.held > 0, `the writer copy's unmarked give-up read ${m4x.read.M4} time(s), the placed hold applied ${m4x.held} time(s)`, m4x.f2 === 1, 'RED CONTROL (the in-flight job given up on not marked held — the tip before r4812): the next stamp waits again (a second flush)', m4x);
    // r11645: the RECORD's own lane question (landRecordThen) removed — on a held lane its landing is asked anyway
    const lq = MUT.load('src/server/auto-resume.js', anchored(ARSRC, "    if (!laneCut && typeof W.laneHeld === 'function' && W.laneHeld(file)) { landingRefused = true; refusedWhy = lastRefusal = 'lane-held'; return false; }   // F1\n", '   ' + MARK('N') + '\n', 'no lane question'), 'lane-question-off');
    const nx = await heldLaneRun(lq);
    redIf(nx.read.N > 0 && nx.held > 0, `the copy's site of the removed lane question read ${nx.read.N} time(s), the placed hold applied ${nx.held} time(s)`, nx.a1 === 1, 'RED CONTROL (the record\'s lane question removed): on the lane the stamp\'s give-up holds, the tick\'s record asks a landing anyway — red', nx);
  }
}
console.log('M5. r4812 M2: while the store is held nothing touches the arms — a person\'s press, then the lift: the file\'s arm stands');
{
  const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const heldPress = async (Mod) => {
    const d = dirOf('m5'), F = fileOf(d), now = Date.now(), W = mkW();
    fs.writeFileSync(F, JSON.stringify({ armed: { w1: { at: now - 60e3, resetsAt: now + 3600e3, reason: '5h limit', fired: false } }, fires: {} }));
    const sw = { backend: 'claude', mode: 'chat', pty: {}, name: 'W1', _slot: 'A', _stoppedBy: { kind: 'quota', at: now - 60000, resetsAt: now - 1000 } };
    const rs0 = fs.readFileSync;   // PLACED: the module's start read of its file answers EIO — the store starts HELD
    fs.readFileSync = function (p2, ...a) { if (String(p2) === F) throw Object.assign(new Error('EIO: a placed refusal'), { code: 'EIO' }); return rs0.call(this, p2, ...a); };
    let ar = null;
    try {
      ar = hush(() => Mod.create({ dataDir: d, activeSessions: new Map([['w1', sw]]), serverSetting: () => false, sendToSession: () => true, storeWriter: W,
        fireIdentity: (id, s2) => ({ key: s2._slot, name: s2._slot }), authorizeSpendBatch: (items) => ({ ok: true, holds: items.map((x, i) => ({ sessionId: x.id, identity: x.identity, hold: 'p' + i })) }),
        renewSpend: () => { }, releaseSpend: () => { }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }), bulkPaceMs: 5, bulkGateWaitMs: 20, bulkGateHoldMs: 40 }));
    } finally { fs.readFileSync = rs0; }
    const heldAtPress = !!ar._hold.held();
    const r0 = hush(() => ar.resumeBatch({ pressed: PRESS }));
    if (r0 && r0.batchId) await waitFor(() => { const st = ar.batchStatus(r0.batchId); return !!(st && st.done); }, 10000, 'the pressed batch to end');
    const lifted = await ar._hold.again();
    // 主开发 r14846 (c): the nap made a fact: the lift's own write landed (lifted() saves at once, src/server/auto-resume.js; while
    // held nothing wrote the file): the store has a landed write and nothing dirty or out, then the disk is read
    await waitFor(() => W.stats().some((x) => x.file === F && x.writes >= 1 && !x.dirty && !x.inflight), 10000, 'the lift\'s write to land');
    let onDisk = null; try { onDisk = !!(JSON.parse(fs.readFileSync(F, 'utf8')).armed || {}).w1; } catch { onDisk = null; }
    return { heldAtPress, refused: !!(r0 && r0.ok === false && r0.code === 'auto_resume_unread'), lifted, armInMemory: ar._armed.has('w1'), onDisk };
  };
  let red = anchored(ARSRC, "    if (hold.held()) return { ok: false, why: 'held', code: 'auto_resume_unread', error: hold.words() };", "    if (hold.held() && !isPress(pressed)) return { ok: false, why: 'held', code: 'auto_resume_unread', error: hold.words() };" + MARK('M5press'), 'a press passes the hold');   // stale-pins: kept (the red copy plants the pre-cure form on purpose)
  red = anchored(red, "    if (hold.held()) { refusedWhy = 'held'; then(null, { atOnce: true, why: 'held' }); return; }\n", '   ' + MARK('M5rec') + '\n', 'the record step touches arms while held');   // r11645: the record step's held refusal on the reply road
  plantWindow();
  const M5X = MUT.load('src/server/auto-resume.js', red, 'held-press-touches');
  const [m5, m5x] = await Promise.all([heldPress(AR), heldPress(M5X)]), m5xW = { press: plantRead('M5press'), rec: plantRead('M5rec') };
  ok(m5.heldAtPress && m5.refused && m5.lifted && m5.armInMemory && m5.onDisk === true, 'M5 a person\'s press while the store is held is refused up front by its code (the hold\'s words); at the lift the arm the file held stands — in memory and on disk', m5);
  redIf(m5xW.press > 0 && m5xW.rec > 0 && m5x.heldAtPress, `the copy's press past the hold read ${m5xW.press} time(s), its record step without the held refusal ${m5xW.rec} time(s), the placed unreadable start ${m5x.heldAtPress ? 'in force' : 'NOT in force'}`, m5x.lifted && m5x.armInMemory === false, 'RED CONTROL (this unit\'s tip: a press passes the hold and the record step takes the arm off): at the lift the file\'s arm is deleted — red', m5x);
}

console.log('M6. r4812 REQUIRED 2: landed means WRITTEN — a flush that wrote nothing and left nothing is no landing');
{
  const nothingRun = async (Mod) => {
    const d = dirOf('m6'), W = mkW(), logs = [];
    const d0 = W.dirty; let broken = false;
    W.dirty = function (f, o) { if (broken && path.basename(String(f)) === 'auto-resume.json') throw new Error('placed: the hand-over throws'); return d0.call(this, f, o); };
    const sessions = new Map([['n1', sess()]]), sent = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)) }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('n1', sessions.get('n1'), resets, '5h limit'));
    W.flushSync([fileOf(d)]);
    broken = true;   // PLACED: the save's hand-over to the writer throws (save logs it) — the flush then has nothing to write and nothing left
    let n = null; try { n = hush(() => ar.tick(resets + AR.GRACE_MS + 1)); } finally { broken = false; }
    await ar.whenSettled();
    return { n, sent: sent.length, persistFailed: logs.some((l) => /persist failed/.test(l)) };
  };
  const m6 = await nothingRun(AR);
  ok(m6.n === 0 && m6.sent === 0 && m6.persistFailed, 'M6 the save\'s hand-over throws: the flush writes nothing and leaves nothing — NOT a landing: nothing is sent', m6);
  plantWindow();
  const m6x = await nothingRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, "    if (!handed) { end(false); return true; }", '   ' + MARK('M6'), 'nothing handed read as landed'), 'not-handed-landed'));   // r11645: the reply road's «nothing handed» answer planted away — the writer, owed nothing, says landed
  const m6xW = plantRead('M6');
  redIf(m6xW > 0 && m6x.persistFailed, `the copy's «nothing handed» answer planted away, read ${m6xW} time(s), the placed hand-over throw ${m6x.persistFailed ? 'in force' : 'NOT in force'}`, m6x.sent === 1, 'RED CONTROL (the reply road\'s «nothing handed» answer removed — the writer, owed nothing, says landed): the continue goes out on a record only memory holds — red', m6x);
}

// TA (r6226 M1, restated by 主开发 r11652): THE BOUND IS OF TIME A TICK's LANDINGS ARE OUT, NOT OF THE CLOCK — an asynchronous gate
// answers TA_GATE_MS after the tick's start, past its bound — storage free: its record LANDS, ONE delivery, the gate asked ONCE over the
// ticks after (the clock form refused it and asked the gate — a vendor read — again every tick). r14362: the tick's bound PLACED at
// TA_BOUND_MS through the writer's flushDeadline, each landing waiting for its own end (M2's form, r8102 — no slow machine crosses a
// landing bound, r14121); it was a real 0.6 s bound (a grace of 1.8 s) and a gate of 0.9 s, asked at every tick of the red's run
const TA_BOUND_MS = 100, TA_GATE_MS = 250;
const asyncRun = async (Mod) => {
  const d = dirOf(Mod === AR ? 'ta' : 'tax'), W = mkW({ graceMs: LANDS_GRACE_MS, workerPath: BESIDE.path }), sent = []; let gates = 0;
  const sessions = new Map([['g1', sess()]]);
  const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
    sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W,
    beforeFire: () => { gates++; return new Promise((r) => setTimeout(() => r(true), TA_GATE_MS)); } }));
  const resets = Date.now() + 60000;
  hush(() => ar.armIfEnabled('g1', sessions.get('g1'), resets, '5h limit'));
  W.flushSync([fileOf(d)]);
  await waitFor(() => !W.laneHeld(fileOf(d)) && !W.stats().some((x) => x.file === fileOf(d) && x.inflight), 10000, 'the setup write to land');
  const d0 = W.durable; W.flushDeadline = (b = TA_BOUND_MS) => b; W.durable = (f, o = {}) => d0(f, { ...o, timeoutMs: 60000 });   // PLACED (r14362): the tick's bound; each landing waits for its own end
  for (let k = 1; k <= 3; k++) { hush(() => ar.tick(resets + AR.GRACE_MS + k)); await waitFor(() => !sessions.get('g1')._arFiring, 8000, 'the gate to answer and its continue to settle'); }
  return { gates, sent: sent.slice() };
};
const TASRC = anchored(ARSRC, "    const W = writer();\n    const budget = tick ? tick.bound - tick.held : null;", "    const W = writer();\n    const budget = tick ? tick.bound - (Date.now() - tick.startedAt) : null; " + MARK('TA'), 'the clock form');
let taBeside = null;   // TA's two runs, made beside O's (below), judged in T

console.log('O. r5209: LANDED is the CURRENT version WRITTEN — an older job of the file written, the current version not yet');
{
  // r11645: the record rides durable(), which answers its OWN version (src/store-writer.js: a waiter resolves only when the written
  // version reaches the one it asked for). The scene: another store's write holds the whole-write lane (PLACED, 600 ms); auto-resume.json's
  // first job, made meanwhile, waits for it MADE (parked) — the older job. The tick's record is a NEWER version: when the lane frees, the
  // older job is written at once and the current version's write is held UNTIL the leg lifts it after the record's answer (PLACED: holdSeq 0 then until, 主开发 r14846 (a),
  // was a fixed 4 s; the thread's own witness, its second hold
  // applied), past the tick's bound (1 s: a grace of 3 s); the record's answer at its bound is NO — nothing sent, the hold given back
  const olderRun = async (Mod, SWm = SW) => {
    plantWindow();
    const d = dirOf('o'), W = SWm.create({ log: quiet, workerPath: SAND.path, durableMs: 1500, graceMs: 3000 }), F = fileOf(d), BUSY = path.join(d, 'busy.json'); lives.push(W);
    const auth = [], rel = [], sent = [], sessions = new Map([['o1', sess()]]);
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W,
      authorizeSpend: (id, s2, ident, o) => { if (!(o && o.hold)) return { ok: true }; const h = { id, n: auth.length }; auth.push(h); return { ok: true, hold: h }; }, releaseSpend: (id, s2, h) => { rel.push(h); }, noteSpend: () => { } }));
    SAND.hold('busy.json', 600);
    W.dirty(BUSY, { name: 'busy.write', produce: () => '{}' }); W.durable(BUSY).catch(() => { });
    await waitFor(() => W.stats().some((x) => x.file === BUSY && x.inflight), 5000, 'the other store\'s write to hold the lane');
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('o1', sessions.get('o1'), resets, '5h limit')); W.durable(F).catch(() => { });
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight && !x.dirty), 5000, 'auto-resume.json\'s first job to wait for the lane, made');
    const parked = W.stats().some((x) => x.file === BUSY && x.inflight);
    SAND.clearApplied('auto-resume.json'); SAND.holdSeq('auto-resume.json', [0, 'until']);   // PLACED: the older job written at once; the current version's write held UNTIL the leg lifts it below (主开发 r14846 (a): never a fixed 4 s)
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
    await ar.whenSettled();
    // the current version's write begins once the older job is written. In a writer copy whose waiters answer at ANY landing the record
    // is answered at the older job's landing, BEFORE that write begins — so its hold (the thread's witness) is waited for, bounded, before
    // the holds are read and lifted; else the red's scene read «not formed» and its control was never judged (the kit's PARTIAL reading at
    // 21f4e5425, run 21f4e5425-20261214002632-box). The law's own run has it already at its settle (the tick's bound outlasts the lane's hold)
    for (let i = 0; i < 300 && applied('hold') < 2; i++) await sleep(10);
    const holds = applied('hold');
    SAND.unhold('auto-resume.json'); SAND.unhold('busy.json');
    await waitFor(() => !W.stats().some((x) => x.file === F && x.inflight), 10000, 'the file\'s writes to settle');
    const formed = parked && holds >= 2;   // the older job written (the current version's write began after it)
    return { parked, holds, formed, n, sent: sent.length, auth: auth.length, releasedOnce: rel.length === 1 && rel[0] === auth[0], read: plantRead('O') };
  };
  const TAX = MUT.load('src/server/auto-resume.js', TASRC, 'clock-form');
  const [o, ta, tax] = await Promise.all([olderRun(AR), asyncRun(AR), asyncRun(TAX)]);   // O's run first: its window opens before TA's red can mark
  taBeside = { ta, tax, read: plantRead('TA') };
  redIf(o.formed, `the scene: the older job parked behind the busy lane (${o.parked}), written before the current version's held write (the thread's holds applied ${o.holds})`,
    o.n === 1 && o.sent === 0 && o.auth === 1 && o.releasedOnce, 'O1 an older job of the file written and the CURRENT version not yet at the bound: NOT landed — nothing sent, the spend hold given back once', o);
  if (STALLS) {   // r8228: O's red-control run lives in the heavy twin (test-auto-resume-record-stalls); the fast row keeps the law's own leg
    const SWSRC2 = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
    const SWo = require(MUT.write('src/store-writer.js', anchored(SWSRC2, 'for (const w of s.waiters) { if (w.version <= s.writtenVersion) {', 'for (const w of s.waiters) { if (true) {' + MARK('O'), 'any landing answers every waiter'), 'any-landing-answers'));
    const ox = await olderRun(AR, SWo);
    redIf(ox.formed && ox.read > 0, `the writer copy's waiters answered by any landing, read ${ox.read} time(s); the scene formed (holds ${ox.holds})`,
      ox.sent === 1, 'RED CONTROL (a waiter answered by ANY landing of its file — an older job): the continue goes out while the current record is unwritten — red', ox);
  }
  // r4784 on every push (a source pin; the heavy loop suite judges the line itself): the continue's journal line names no account
  ok(ARSRC.includes("${moved ? ' (landed on another account)' : ''} — continued immediately") && !/landed on \$\{/.test(ARSRC), 'O2 the continue\'s journal line names no account — «(landed on another account)», never a name (r4784)');
}

console.log('G. 主开发 r11708 (the must): A CONVERSATION THAT IS GONE GETS NOTHING BACK — forgotten while its record is out, the write then failing');
{
  const goneRun = async (Mod) => {
    plantWindow(); const d = dirOf('g'), W = mkW({ graceMs: LANDS_GRACE_MS, durableMs: 60000 }), F = fileOf(d);   // r14121: the placed failure is what makes it not land, never the bound
    const sessions = new Map([['g1', sess()]]), sent = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('g1', sessions.get('g1'), resets, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    SAND.holdUntil('auto-resume.json');   // PLACED: the record's write held until the leg lifts it
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight), 5000, 'the record\'s write to be in flight');
    hush(() => ar.forget('g1')); sessions.delete('g1');   // the conversation ends while its record is out
    SAND.failOn('auto-resume.json', true); SAND.unhold('auto-resume.json');   // PLACED: then that write fails
    await ar.whenSettled();
    SAND.failOn('auto-resume.json', false);
    W.flushSync([F]);   // the store's state owed now, landed — r14362: by the synchronous road, which sets the writer's 1 s failure backoff aside (a durable() waits it out)
    let disk = null; try { disk = JSON.parse(fs.readFileSync(F, 'utf8')); } catch { disk = null; }
    const back = !!disk && (!!(disk.armed || {}).g1 || !!(disk.fires || {}).g1);
    return { n, sent: sent.length, back, memory: ar._armed.has('g1') || ar._fires.has('g1'), read: plantRead('G'), failed: applied('fail') };
  };
  const g = await goneRun(AR);
  ok(g.n === 1 && g.sent === 0 && g.back === false && g.memory === false, 'G1 a conversation forgotten while its record is out, the write then failing: NOTHING comes back — no arm and no fire of it in memory or in the store, nothing sent', g);
  const GSRC = anchored(ARSRC, "      if (!landed) { if (flying.get(id) === token) { const left = offList(); flying.delete(id); if (left) unnote(); else { back(); save(); } } then(null, why); return; }\n", "      if (!landed) { if (flying.get(id) === token) flying.delete(id); back(); save();" + MARK('G') + " then(null, why); return; }\n", 'the not-landed branch as it stood');
  const gx = await goneRun(MUT.load('src/server/auto-resume.js', GSRC, 'gone-gets-back'));
  redIf(gx.read > 0 && gx.failed > 0, `the copy's not-landed branch read ${gx.read} time(s), the placed failure applied ${gx.failed} time(s)`, gx.back === true, 'RED CONTROL (the not-landed branch as it stood before r11708): the gone conversation\'s arm and fire come back into the store — red', gx);
}

console.log('H. 主开发 r11652 (1): A HEALTHY DISK — five waiting, ONE tick, FIVE deliveries, each after ITS record is on disk');
{
  // the second fire of the tick meets the first one's write in flight on the same file: a write in flight is no held lane (laneHeld is
  // set only where a synchronous flush GAVE UP on a lane's job) — every fire's record goes out, and each delivery reads its own record
  // landed (the conversation's arm off ON DISK) at the moment it is sent. The bound is the writer's (a grace of 30 s: never a race)
  const d = dirOf('h'), W = mkW({ graceMs: 30000 }), F = fileOf(d), ids = ['h1', 'h2', 'h3', 'h4', 'h5'];
  const sessions = new Map(ids.map((k) => [k, sess()])), sent = [], seen = [];
  const armOff = (id) => { try { return !(JSON.parse(fs.readFileSync(F, 'utf8')).armed || {})[id]; } catch { return null; } };
  const ar = hush(() => AR.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
    sendToSession: (id) => { seen.push(armOff(id)); sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W }));
  const resets = Date.now() + 60000;
  for (const [i, k] of ids.entries()) hush(() => ar.armIfEnabled(k, sessions.get(k), resets + i * 1000, '5h limit'));
  W.flushSync([F]); await setupLanded(W, F);
  const n = hush(() => ar.tick(resets + 5000 + AR.GRACE_MS + 1));
  await ar.whenSettled();
  ok(n === 5 && sent.length === 5 && new Set(sent).size === 5 && seen.every((x) => x === true) && ids.every((k) => !sessions.get(k)._arFiring), 'H1 five waiting conversations, ONE tick: FIVE deliveries in that tick, each once, each after ITS record was on disk (its arm off on disk when it was sent); every firing mark down after', { n, sent, seen });
}

console.log('I. 主开发 r11646 (i): A THROW ON THE WRITER\'s REPLY ROAD IS THIS CONVERSATION\'s ALONE');
{
  // the conversation's state read by the delivery's re-check (on the record's yes) throws (PLACED: a getter armed only after the tick handed the record out):
  // contained — said once; NOT delivered: the money hold given back, the wait put back (its card still waiting), the firing mark down;
  // another store's reply in the same window is answered as ever (the writer is not hurt)
  const throwRun = async (Mod) => {
    plantWindow(); const d = dirOf('i'), W = mkW({ graceMs: 30000 }), F = fileOf(d), OTHER = path.join(d, 'other.json');
    let armThrow = false;
    const s1 = sess(); Object.defineProperty(s1, '_isStreaming', { configurable: true, get() { if (armThrow) throw new Error('PLANT: the conversation\'s state read throws on the reply road'); return false; } });
    const sessions = new Map([['i1', s1]]), sent = [], rel = [], logs = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)),
      fireIdentity: () => ({ key: 'A', name: 'A' }),
      authorizeSpend: (id, s2, ident, o) => (o && o.hold ? { ok: true, hold: 'h1' } : { ok: true }), releaseSpend: (id, s2, h) => { rel.push(h); }, noteSpend: () => { } }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('i1', sessions.get('i1'), resets, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    W.dirty(OTHER, { name: 'other.write', produce: () => '{"o":1}' });
    const otherP = W.durable(OTHER, { timeoutMs: 10000 });   // another store's reply in the same window
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1)); armThrow = true;
    // 主开发 r14846 (b): the green ends on its settle; the red copy on its OWN fact, its marked catch, read right before its rethrow.
    // NOTHING CAN SETTLE AFTER THAT READ in the copy (src/server/auto-resume.js at 6731e3e75): the plant throws at the re-check's read
    // of the conversation (1942), before any put-back is handed (1947, 1951); the copy's catch rethrows on its first line (1973), so the
    // rest of it, the only put-back and close of a throw (1975-1978), is never reached; close (1930) is called only inside that one
    // reply of the record (1931), so the continue's promise (1928) never resolves, track() keeps it (744, 2037) and whenSettled (745)
    // never returns: the mark, lowered only at that settle (2037), stays up for good
    await settledOr(ar, () => plantRead('I') > 0, 'I', 'the copy\'s marked catch');
    armThrow = false;   // the plant read once on the reply road — the leg's own reads below see the conversation as it is
    const otherOk = await otherP;
    return { n, sent: sent.length, released: rel.length, mark: !!sessions.get('i1')._arFiring, armed: hush(() => ar.statusFor('i1')).armed === true, said: logs.filter((l) => /the continue's delivery threw/.test(l)).length, otherOk, read: plantRead('I') };
  };
  const i = await throwRun(AR);
  ok(i.n === 1 && i.sent === 0 && i.released === 1 && i.mark === false && i.armed && i.said === 1 && i.otherOk === true, 'I1 a throw on the reply road (the re-check\'s read of the conversation) is contained: said once, NOT delivered — the money hold given back once, the wait put back (the card still waiting), the firing mark down; another store\'s reply in the same window answered', i);
  const ISRC = anchored(ARSRC, "         } catch (e) {   // r11646 (i): A THROW ON THE WRITER's REPLY ROAD IS THIS CONVERSATION's ALONE", "         } catch (e) { " + MARK('I') + " throw e;   // the plant: not contained", 'the reply road\'s catch rethrows');
  const ix = await throwRun(MUT.load('src/server/auto-resume.js', ISRC, 'not-contained'));
  redIf(ix.read > 0, `the copy's rethrowing catch read ${ix.read} time(s)`, ix.mark === true, 'RED CONTROL (the throw not contained — rethrown into the writer\'s reply): the conversation\'s firing mark stays up for good (its continues stopped until a restart) — red', ix);
}

console.log('X. 主开发 r11646 (ii): THE FIRING MARK COMES DOWN ON EVERY ROAD — the hub stops while a record is out');
{
  // the record's write held; the hub's stop begins (beginExit); the write lands: the reply's yes meets the stop — NOT delivered, the wait
  // put back, and the exit's flush writes it: the next start finds the arm; the firing mark is down. (Delivered: H1; not delivered: L1, T1;
  // gone: G1 — each ends with the mark down.) RED: the fire's settle that lowers the mark removed — it stays up for good
  const exitRun = async (Mod) => {
    plantWindow(); const d = dirOf(Mod === AR ? 'x' : 'xx'), W = mkW({ graceMs: LANDS_GRACE_MS, durableMs: 60000 }), F = fileOf(d), logs = [];   // r14121: the yes lands on any machine
    const sessions = new Map([['x1', sess()]]), sent = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)) }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('x1', sessions.get('x1'), resets, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    SAND.holdUntil('auto-resume.json');
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight), 5000, 'the record\'s write to be in flight');
    W.beginExit();   // the hub's stop begins while the record's write is held
    SAND.unhold('auto-resume.json');
    await waitFor(() => !W.stats().some((x) => x.file === F && x.inflight), 10000, 'the held write to land');
    hush(() => W.exitFlush());   // the exit's flush: what is owed now is written
    await Promise.race([ar.whenSettled(), sleep(3000)]);
    let armAfter = null; try { armAfter = !!(JSON.parse(fs.readFileSync(F, 'utf8')).armed || {}).x1; } catch { armAfter = null; }
    return { n, sent: sent.length, armAfter, mark: !!sessions.get('x1')._arFiring, why: whyOf(logs, 'x1'), read: plantRead('X') };
  };
  const x = await exitRun(AR);
  ok(x.n === 1 && x.sent === 0 && x.why === 'stopping' && x.armAfter === true && x.mark === false, 'X1 the hub stops while a record is out: its yes meets the stop (its own word, stopping) — NOT delivered, the wait put back and written by the exit\'s flush (the next start continues it once); the firing mark down', x);
  const XSRC = anchored(ARSRC, "      track(done.then(() => { }, () => { }).then(() => { pressEnd(0); session._arFiring = false; }));", "      track(done.then(() => { }, () => { }).then(() => { pressEnd(0);" + MARK('X') + " }));", 'the settle that lowers the mark');
  const xx = await exitRun(MUT.load('src/server/auto-resume.js', XSRC, 'mark-left-up'));
  redIf(xx.read > 0, `the copy's settle without the mark read ${xx.read} time(s)`, xx.mark === true, 'RED CONTROL (the fire\'s settle without lowering the mark): the firing mark stays up for good — that conversation\'s continues stopped until a restart — red', xx);
}

for (const W of lives) { try { W.stop(); } catch { } }
console.log('T. r6130 restated (主开发 r11652): ONE TICK SPENDS AT MOST ONE BOUND IN ALL WITH ITS LANDINGS OUT — what it could not land keeps its place at the head of the next');
{
  // r11645: a tick's records go out together on the writer's reply road (the loop never waits); the bound is the tick's (a third of the
  // grace, 200 ms) — the writer's own durable bound never limits here (60 s). The records' write is held until the leg lifts it (a fact,
  // r10680): every landing of the tick is answered NO at the tick's bound — nothing sent, each hold given back; lifted, the write lands
  // and NOTHING goes out until a tick asks (a continue only inside a tick's bound); the next tick sends them ONCE, the left first
  // 主开发 r16425: the NEXT tick's three records must be ON DISK for T2, and the 600-grace writer gave them 200 ms of real time — a loaded
  // machine's disk crossed it. `placed`: that tick is handed the long bound (landsFrom); `pauseMs`: its write is held until the leg lifts
  // it, after a pause past the 200 ms — a slow disk, PLACED: the leg is judged on it, and the scene as it was is red on it (T2's own red)
  const tickRun = async (Mod, { placed = true, pauseMs = PAST_THE_BOUND_MS, stand = SAND, tag = Mod === AR ? 't' : 'tx' } = {}) => {
    plantWindow(); const d = dirOf(tag), W = mkW({ graceMs: 600, durableMs: 60000, workerPath: stand.path }), F = fileOf(d);
    const sent = [], auth = [], rel = [], logs = [];
    const sessions = new Map(['t1', 't2', 't3'].map((k) => [k, sess()]));
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)),
      authorizeSpend: (id, s2, ident, o) => { if (!(o && o.hold)) return { ok: true }; const h = { id, n: auth.length }; auth.push(h); return { ok: true, hold: h }; }, releaseSpend: (id, s2, h) => { rel.push(h); }, noteSpend: () => { } }));
    const resets = Date.now() + 60000;
    for (const [i, k] of ['t1', 't2', 't3'].entries()) hush(() => ar.armIfEnabled(k, sessions.get(k), resets + i * 1000, '5h limit'));   // t1 the oldest
    W.flushSync([F]); await setupLanded(W, F);
    stand.holdUntil('auto-resume.json');
    const n1 = hush(() => ar.tick(resets + 2000 + AR.GRACE_MS + 1));
    // 主开发 r14846 (b): the green ends on its settle (its 200 ms bound answers each landing NO); the red copy on its OWN fact, its
    // marked site read where the tick's guard stood, once a landing (three), with the records' write out on the held storage.
    // NOTHING CAN SETTLE BEFORE THE LEG LIFTS THE HOLD in the copy (src/server/auto-resume.js at 6731e3e75): its landing hands durable()
    // no bound (the timeoutMs removed at 736), so the landing's answer (end, 723) is the writer's alone: the held write (holdUntil, the
    // stand-in's thread waits while the hold file stands) or the writer's own durable bound (this scene's durableMs 60000, past the
    // harness bound); the continue settles only on that answer (1928, 1931)
    await settledOr(ar, () => plantRead('T') >= 3 && W.stats().some((x) => x.file === F && x.inflight), 'T', 'the copy\'s marked site read three times with the write out');
    const sent1 = sent.slice(), rel1 = rel.length;
    stand.unhold('auto-resume.json');
    await waitFor(() => !W.stats().some((x) => x.file === F && x.inflight), 10000, 'the held write to land');
    await sleep(50); await ar.whenSettled();
    const sentBetween = sent.length - sent1.length;   // nothing goes out between the ticks
    if (placed) landsFrom(W);
    if (pauseMs) { stand.clearApplied('auto-resume.json'); stand.holdUntil('auto-resume.json'); }
    const n2 = hush(() => ar.tick(resets + 2000 + AR.GRACE_MS + 2));
    if (pauseMs) { await sleep(pauseMs); stand.unhold('auto-resume.json'); }
    await ar.whenSettled();
    return { n1, sent1, rel1, sentBetween, n2, sent2: sent.slice(sent1.length + sentBetween), said: logs.filter((l) => /the last tick's storage bound left \d+ landing\(s\)/.test(l)).length, held2: pauseMs ? stand.applied('auto-resume.json').filter((x) => x === 'hold').length : null, read: plantRead('T') };
  };
  const [t, tWas] = await Promise.all([tickRun(AR), tickRun(AR, { placed: false, stand: BESIDE, tag: 'tw' })]);
  ok(t.n1 === 3 && t.sent1.length === 0 && t.rel1 === 3 && t.sentBetween === 0, 'T1 three records out together, the storage holding their write past the tick\'s bound: every landing answered NO at that ONE bound — nothing sent, each money hold given back, and nothing goes out after the bound until a tick asks', t);
  ok(t.held2 > 0 && t.n2 === 3 && t.sent2.join() === 't1,t2,t3', 'T2 the next tick sends each ONCE, the oldest first (what the last tick left keeps its place at the head) — on a disk that takes longer than the old 200 ms (r16425: held, the writer\'s clock placed)', t);
  ok(tWas.held2 > 0 && tWas.n2 === 3 && tWas.sent2.length === 0 && tWas.sent1.length === 0, 'RED FORMED AT WILL (r16425, the leg as it stood: the next tick on the 600-grace writer\'s 200 ms, the same held disk): none of the three is on disk in time and nothing is sent — the loaded machine\'s red, its mechanism shown; T2 is red on it', tWas);
  ok(t.said === 1, 'T3 the journal says ONCE how many landings the last tick\'s bound left for this one (code words, no account)', t);
  // RED: the bound removed from the record's landing (and its tick guard) — the records stay out past the tick's bound and land when the
  // storage answers: the continues go out AFTER their tick, outside any tick's bound
  const TSRC = anchored(anchored(ARSRC, "    if (tick && !(budget > 0)) { lastRefusal = 'tick-bound'; return false; }   // r6226: this tick's landings spent a whole bound — refused at once\n", '   ' + MARK('T') + '\n', 'no tick bound'),
    "...(Number.isFinite(bound) && bound > 0 ? { timeoutMs: bound } : {}), ", '', 'the landing without the budget');
  const tx = await tickRun(MUT.load('src/server/auto-resume.js', TSRC, 'no-tick-bound'), { pauseMs: 0 });
  redIf(tx.read > 0, `the copy's site of the removed bound read ${tx.read} time(s)`, tx.sentBetween >= 1, 'RED CONTROL (the record\'s landing without the tick\'s bound): the continues go out after their tick, when the storage answers — outside any tick\'s bound', tx);
  const { ta, tax, read: taRead } = taBeside;   // TA (above O, beside which it ran)
  ok(ta.sent.join() === 'g1' && ta.gates === 1, 'TA r6226 M1 (restated): a gate answering past the tick\'s bound on free storage — the record LANDS (the bound counts the time the tick\'s landings are OUT, not the clock), ONE delivery, the gate asked ONCE', ta);
  redIf(taRead > 0, `the copy's clock form read ${taRead} time(s)`, tax.sent.length === 0 && tax.gates >= 2, 'RED CONTROL (the tip 61cf72201: a clock deadline from the tick\'s start): the gate answered past it refuses the landing, and the gate is asked again every tick — red', tax);
  // TB (r6226 M2, restated by 主开发 r11652): A PERSON's PRESS AND A POOL's FIRE KEEP THEIR OWN BOUND — the tick's CUT arises where a
  // landing still waits with the tick's bound: the usage-read STAMP (r11645: it keeps the synchronous road), asked by the fire's gate with
  // the tick. The tick's first stamp lands in 80 ms of the writer's own (placed) clock; the second gets only the 120 ms left and is PLACED
  // past it (250 ms): cut by the tick's word, its fire deferred to the next tick — and right after it a pool's fire and a bulk resume
  // pressed are each delivered on their own bound (the tick's cut sets no shared flag). A tick whose ONE landing outlasts its whole bound
  // is a stall, not a cut (F1's shared refusal, M3)
  // 主开发 r13959 (lane bl-tests-a): THE ORDER, NOT A WINDOW (r13735's law). This scene PLACES the writer's clock (flushDeadline), and the
  // product bounds a landing's durable answer by that bound — so after the tick, the pool's fire and the bulk resume waited on the REAL
  // disk under the placed 200 ms, and a loaded runner moved it (the port claim's whole tier 3, 1a9c22694-20261219064829-both, box zone:
  // «pDelivered» false, «bulkSent» [] — the fire's record not on disk in 200 ms, its hold skipping the bulk). After the tick each
  // landing's answer is waited on as the fact it is, under the suite's own wait bound; the tick's own scene (its placed cut) is untouched
  const LAND_WAIT_MS = 10000;   // the suite's own wait bound (its waitFor's), for a landing's answer after the tick
  const pressRun = async (Mod, { heldMs = 0, byFact = true } = {}) => {
    const d = dirOf(Mod === AR ? 'tb' : 'tbx'), W = mkW({ graceMs: 600 });
    let clock = 0; const realFlush = W.flushSync.bind(W);
    W.flushDeadline = (b = 200) => clock + b;
    let k = 0;
    W.flushSync = (files, o = {}) => { const r = realFlush(files, ownEnd(o)); const cost = ++k === 1 ? 80 : 250; if (o.budgetMs != null && cost > o.budgetMs) { clock += o.budgetMs; return { written: [], left: (files || []).map((f) => ({ file: f, why: 'the bound' })) }; } clock += cost; return r; };
    const sent = [], taken = [];
    const stopped = (name) => ({ backend: 'claude', mode: 'chat', pty: {}, name, _slot: 'A', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } });
    const sessions = new Map([...['t2', 't3', 'p1'].map((x) => [x, sess()]), ['b1', stopped('B1')], ['b2', stopped('B2')]]);
    let ar = null;
    ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, fireIdentity: (id, s2) => ({ key: 'A', name: 'A' }),
      // the gate asks the stamp with the tick (as the engine's unpressedReadDoor does); a stamp the tick's bound cut defers the fire
      beforeFire: (id, s2, o) => { const r = ar.askUnpressedRead('k-' + id, o && o.tick ? { tick: o.tick } : undefined); if (r && r.why === 'tick-bound') s2._gateDeferred = { why: 'tick-bound', tick: o && o.tick }; return !!(r && r.ok); },
      authorizeSpendBatch: (items) => ({ ok: true, holds: items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + taken.push(x.id) })) }),
      renewSpend: () => { }, releaseSpend: () => { }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }), bulkPaceMs: 5, bulkGateWaitMs: 50, bulkGateHoldMs: 80 }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('t2', sessions.get('t2'), resets, '5h limit'));
    hush(() => ar.armIfEnabled('t3', sessions.get('t3'), resets + 1000, '5h limit'));
    hush(() => ar.armIfEnabled('p1', sessions.get('p1'), Date.now() + 3600e3, '5h limit'));
    realFlush([fileOf(d)]);
    await waitFor(() => !W.laneHeld(fileOf(d)) && !W.stats().some((x) => x.file === fileOf(d) && x.inflight), 10000, 'the setup write to land');
    clock = 0; k = 0;
    hush(() => ar.tick(resets + 1000 + AR.GRACE_MS + 1));   // t2's stamp lands (80 ms); t3's is cut by the tick's bound: the tick's own refusal
    await ar.whenSettled();
    const afterTick = sent.slice();
    if (byFact) { const realDurable = W.durable.bind(W); W.durable = (file, o = {}) => realDurable(file, { ...o, timeoutMs: LAND_WAIT_MS }); }
    if (heldMs) { SAND.clearApplied('auto-resume.json'); SAND.hold('auto-resume.json', heldMs); }   // the red at will: the disk's answer held past the placed bound
    try {
      const fired = hush(() => ar.fireNow('p1', 'a pool move'));
      await ar.whenSettled();
      let st = null; const r0 = hush(() => ar.resumeBatch({}));
      await waitFor(() => { st = ar.batchStatus(r0.batchId); return !!(st && st.done); }, 10000, 'the bulk resume to end');
      return { afterTick, fired, pDelivered: sent.includes('p1'), bulkSent: sent.filter((x) => x === 'b1' || x === 'b2'), failed: ((st && st.failed) || []).map((f) => f.why), held: heldMs ? applied('hold') : null };
    } finally { if (heldMs) SAND.unhold('auto-resume.json'); }
  };
  const tb = await pressRun(AR);
  ok(!tb.afterTick.includes('t3') && tb.fired === true && tb.pDelivered && tb.bulkSent.length === 2 && tb.failed.length === 0, 'TB r6226 M2 (restated): right after a tick whose stamp its own bound cut, a pool\'s fire is delivered and a bulk resume delivers every row on its own bound — the tick\'s cut refuses no landing that is not the tick\'s', tb);
  // 主开发 r13959: THE RED AT WILL — the disk's answer held 300 ms on the stand-in's thread, past the scene's placed 200 ms (a loaded
  // runner's disk): the scene as it was (each landing after the tick bounded by the placed clock) loses the pool's fire and skips the
  // bulk — tier 3's red; the scene as it is (each landing's answer waited on as a fact) delivers both under the same hold
  const tbWas = await pressRun(AR, { heldMs: 300, byFact: false });
  ok(tbWas.held > 0 && !(tbWas.pDelivered && tbWas.bulkSent.length === 2), `RED FORMED AT WILL (主开发 r13959, the port claim's whole tier 3, box zone): the disk's answer held 300 ms past the scene's placed 200 ms — as it was, the pool's fire ${tbWas.pDelivered ? 'delivered' : 'NOT delivered'}, the bulk sent ${tbWas.bulkSent.length} of 2`, tbWas);
  const tbHeld = await pressRun(AR, { heldMs: 300 });
  ok(tbHeld.held > 0 && !tbHeld.afterTick.includes('t3') && tbHeld.fired === true && tbHeld.pDelivered && tbHeld.bulkSent.length === 2 && tbHeld.failed.length === 0, 'TB UNDER THE SAME HOLD (each landing\'s answer waited on as a fact): right after the tick\'s cut, the pool\'s fire is delivered and the bulk resume delivers every row', tbHeld);
  const TBSRC = anchored(ARSRC, "    if (!landed && tick && budget < tick.bound && !(r && r.deferred) && waited + 1 >= budget) { lastRefusal = 'tick-bound'; refusedAtOnce = true; tick.held = Math.max(tick.held, tick.bound); laneCut = true; }", "   " + MARK('TB') + " if (false) { }", 'the tick refusal as a shared flag');
  plantWindow(); const tbx = await pressRun(MUT.load('src/server/auto-resume.js', TBSRC, 'shared-flag'));
  redIf(plantRead('TB') > 0, `the copy's line read ${plantRead('TB')} time(s)`, !(tbx.fired === true && tbx.pDelivered && tbx.bulkSent.length === 2), 'RED CONTROL (the tick\'s cut sets the shared flag, as the tip\'s did): the pool\'s fire or the bulk resume is refused after it', tbx);
  // TC (r6279, restated by 主开发 r11652): A LANE HELD BY A TICK's CUT LANDING IS A FACT OF THAT TICK — over the REAL flush, on the road
  // that still waits with the tick's bound (the STAMP, asked by the fire's gate with the tick). t0's stamp holds the loop 160 ms on the
  // writer's placed clock; the next write of the file is held on the thread until the pool's fire flushes it (PLACED by order, r16425: a
  // hold of 140 ms against the 40 was a window of 100) — t1's stamp gets only the 40 ms left, gives up with that write in flight (the
  // writer really marks the lane held) and is cut by the tick's own word (t0's record, in the same write, is cut with it: nothing is
  // delivered in the tick). Then a pool's fire and a bulk resume land on their own whole bound (the flush settles the cut write first) —
  // no shared flag, and the cut lane is no stall
  const cutRun = async (Mod) => {
    const d = dirOf(Mod === AR ? 'tc' : 'tcx'), W = mkW({ graceMs: 600 });   // the bound: 200 ms
    let clock = 0, n = 0; const realFlush = W.flushSync.bind(W);
    W.flushDeadline = (b = 200) => clock + b;
    W.flushSync = (files, o = {}) => { n++; if (n === 1) { clock += 160; return realFlush(files, ownEnd(o)); } const r = realFlush(files, o.budgetMs != null ? o : ownEnd(o)); clock += o.budgetMs != null ? o.budgetMs : 200; return r; };   // r7512: the cut — a real budget against the PLACED held write
    const cutFlush = W.flushSync;   // r16425: the first landing with its own whole bound (the pool's fire, its lane question asked already) finds the cut write still held, and lifts it
    W.flushSync = (files, o = {}) => { if (o.budgetMs == null) SAND.unhold('auto-resume.json'); return cutFlush(files, o); };
    const sent = [], taken = [];
    const stopped = (name) => ({ backend: 'claude', mode: 'chat', pty: {}, name, _slot: 'A', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } });
    const sessions = new Map([...['t0', 't1', 'p1'].map((k) => [k, sess()]), ['b1', stopped('B1')], ['b2', stopped('B2')]]);
    let ar = null;
    ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, fireIdentity: (id, s2) => ({ key: 'A', name: 'A' }),
      beforeFire: (id, s2, o) => { const r = ar.askUnpressedRead('k-' + id, o && o.tick ? { tick: o.tick } : undefined); if (r && r.why === 'tick-bound') s2._gateDeferred = { why: 'tick-bound', tick: o && o.tick }; return !!(r && r.ok); },
      authorizeSpendBatch: (items) => ({ ok: true, holds: items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + taken.push(x.id) })) }),
      renewSpend: () => { }, releaseSpend: () => { }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }), bulkPaceMs: 5, bulkGateWaitMs: 50, bulkGateHoldMs: 80 }));
    const resets = Date.now() + 60000;
    for (const [i, k] of ['t0', 't1'].entries()) hush(() => ar.armIfEnabled(k, sessions.get(k), resets + i * 1000, '5h limit'));
    hush(() => ar.armIfEnabled('p1', sessions.get('p1'), Date.now() + 3600e3, '5h limit'));
    realFlush([fileOf(d)]);
    await waitFor(() => !W.laneHeld(fileOf(d)) && !W.stats().some((x) => x.file === fileOf(d) && x.inflight), 10000, 'the setup write to land');
    clock = 0; n = 0; plantWindow();
    SAND.holdSeq('auto-resume.json', [0, 'until']);   // PLACED: the tick's second write is held until the pool's fire lifts it (above); every other write takes nothing
    hush(() => ar.tick(resets + 1000 + AR.GRACE_MS + 1));
    const cutHeld = W.laneHeld(fileOf(d));   // the witness: the writer's own lane mark, really set by the cut landing
    await ar.whenSettled();
    const afterTick = sent.slice();
    landsFrom(W, () => clock);   // r16425: after the tick each record's landing is judged as the fact it is (as TB, r13959), never by 200 ms of the real disk
    const fired = hush(() => ar.fireNow('p1', 'a pool move'));
    await ar.whenSettled();
    let st = null; const r0 = hush(() => ar.resumeBatch({}));
    await waitFor(() => { st = ar.batchStatus(r0.batchId); return !!(st && st.done); }, 10000, 'the bulk resume to end');
    SAND.unhold('auto-resume.json');
    return { afterTick, cutHeld, holds: applied('hold'), fired, pDelivered: sent.includes('p1'), bulkSent: sent.filter((x) => x === 'b1' || x === 'b2'), failed: ((st && st.failed) || []).map((f) => f.why) };
  };
  const tc = await cutRun(AR);
  ok(tc.cutHeld === true && tc.holds >= 2, 'TC r6279 (the witness): the tick\'s second stamp, given only the 40 ms left, gave up with its write in flight — the writer\'s own lane mark is really set', tc);
  ok(tc.afterTick.length === 0 && tc.fired === true && tc.pDelivered && tc.bulkSent.length === 2 && tc.failed.length === 0, 'TC r6279 (restated): a lane held by a tick\'s cut landing refuses the tick\'s own landings by the tick\'s word and nothing else — a pool\'s fire is delivered and a bulk resume delivers every row, the cut lane no stall', tc);
  if (STALLS) {   // r8228: TC's red-control run lives in the heavy twin (test-auto-resume-record-stalls); the fast row keeps the law's own leg
    const TCSRC = anchored(ARSRC, "    const W = writer();\n    const wNow = ", "    const W = writer();\n    if (typeof W.laneHeld === 'function' && W.laneHeld(file)) {" + MARK('TC') + " landingRefused = true; refusedWhy = 'lane-held'; return false; }\n    const wNow = ", 'the tip\'s order: the lane\'s mark asked before the tick\'s bound');   // stale-pins: kept (the red control plants the tip's order on purpose)
    const tcx = await cutRun(MUT.load('src/server/auto-resume.js', TCSRC, 'lane-first'));
    redIf(plantRead('TC') > 0 && tcx.cutHeld === true, `the copy's lane question refused ${plantRead('TC')} landing(s) on the cut write's mark (the mark really set: ${tcx.cutHeld})`, !(tcx.fired === true && tcx.pDelivered && tcx.bulkSent.length === 2), 'RED CONTROL (the tip b1efb2c31: the lane\'s mark asked before the tick\'s bound): the cut landing\'s mark sets the shared flag — the pool\'s fire or the bulk resume is refused after it', tcx);
  }
}

console.log('R. 主开发 r11891 / r11894 — THE FOLLOW: gone is the product\'s own kill (F1), the bulk\'s free (F2), each check of the yes alone (T2), the bulk\'s exit road (T3), the hold given back once (T4)');
{
  // F1: THE KILL AS THE PRODUCT MAKES IT (ws-handler: the hub's list alone, no forget) while the record's write is held — then that write
  // FAILS, meets its BOUND (the tick's 200 ms: the answer NO), or LANDS (the yes reads gone); or the conversation ended and started again
  // under its id (ANOTHER SESSION THERE, r11894 (1): the new one gets no arm from the old one). Nothing comes back for it — no arm in
  // memory, no fire of this call noted (the breaker's record as it was before the call) — and NOTHING WRITTEN FOR IT (r11894 (2): no save is called; the module hands the writer no write of the file
  // after the kill); nothing sent. RED (the heavy twin): today's lines — the list never read
  // r16425: only `bound` needs the 200 ms (its NO). The other three are answered by the write itself: under that bound a loaded machine turned
  // each into `bound` in silence — green, another road judged. `why`: the product's own word for a yes that sent nothing (null: no yes came)
  const killRun = async (Mod, end) => {
    plantWindow(); const d = dirOf('f1-' + end), W = mkW({ graceMs: end === 'bound' ? 600 : LANDS_GRACE_MS, durableMs: 60000 }), F = fileOf(d);
    const sessions = new Map([['f1', sess()]]), sent = [], logs = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)) }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('f1', sessions.get('f1'), resets, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    let saves = 0, counting = false; const dt0 = W.dirty; W.dirty = (f, o) => { if (counting && f === F) saves++; return dt0(f, o); };
    SAND.holdUntil('auto-resume.json');   // PLACED: the record's write held until the leg lifts it
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight), 5000, 'the record\'s write to be in flight');
    counting = true;
    if (end === 'another') sessions.set('f1', sess()); else sessions.delete('f1');   // THE KILL (the list alone) — or a new session under the id
    if (end === 'fails') SAND.failOn('auto-resume.json', true);
    if (end !== 'bound') SAND.unhold('auto-resume.json');   // 'bound': still held at the tick's bound — its answer is NO
    await ar.whenSettled();
    counting = false;
    SAND.failOn('auto-resume.json', false); SAND.unhold('auto-resume.json');
    await waitFor(() => !W.stats().some((x) => x.file === F && x.inflight), 10000, 'the file\'s writes to settle');
    const fr = ar._fires.get('f1');   // the breaker's record of it stands as it was before the call (the tick's breaker read made it); this call's fire is not noted in it
    return { end, n, sent: sent.length, arm: ar._armed.has('f1'), noted: !!(fr && fr.last), saves, why: whyOf(logs, 'f1'), read: plantRead('F1') };
  };
  for (const end of ['fails', 'bound', 'lands', 'another']) {
    const k = await killRun(AR, end);
    ok(k.n === 1 && k.sent === 0 && k.arm === false && k.noted === false && k.saves === 0 && k.why === (end === 'lands' || end === 'another' ? 'gone' : null), `F1 (${end}) the conversation killed the product's way while its record is out${end === 'another' ? ' — and started again under its id (another session there)' : ''}, the write then ${end === 'fails' ? 'failing' : end === 'bound' ? 'held past its bound' : 'landing'}: NOTHING comes back — no arm in memory, no fire of this call noted (the breaker's record as it was), no save called for it, nothing sent${end === 'lands' || end === 'another' ? '; the record LANDED and the yes read «gone»' : '; no yes came'}`, k);
    if (STALLS) {   // the red-control runs of the follow's stall scenes live in the heavy twin (r8228's tier rule)
      const kx = await killRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, '    const offList = () => activeSessions.get(id) !== listed;\n', '    const offList = () => {' + MARK('F1') + ' return false; };\n', 'today: the list never read'), 'list-never-read'), end);
      redIf(kx.read > 0, `the copy's list question read ${kx.read} time(s)`, kx.arm === true && kx.saves > 0, `RED CONTROL (${end}; today's lines — the hub's list never read): the killed conversation's arm comes back and is written — red`, kx);
    }
  }

  // F2: THE BULK's FREE LOWERS THE MARK ONLY WHILE NO RECORD IS OUT. A press whose gate gave no answer in its wait keeps the firing mark up
  // until that gate settles (its hold); while the hold stands a record of the same conversation is out; the gate then settles: the mark
  // stays up (the record's own settle lowers it). PLACED: the readers' order needs the mark down inside the hold — no product road lowers
  // it there (every road reads the mark before raising it), so the leg lowers it once as that order has it. RED: today's free
  const freeRun = async (Mod) => {
    plantWindow(); const d = dirOf('f2'), W = mkW({ graceMs: 30000, durableMs: 60000 }), F = fileOf(d), sent = [];
    const row = { backend: 'claude', mode: 'chat', pty: {}, name: 'B1', _slot: 'A', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } };
    const rows = new Map([['b', row]]);
    let gates = 0, openGate = null; let hn = 0, frees = 0;
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: rows, serverSetting: () => false, sendToSession: (id) => { sent.push(id); return true; }, storeWriter: W,
      fireIdentity: (id, s2) => ({ key: s2._slot, name: s2._slot }),
      beforeFire: () => { gates++; if (gates === 1) return new Promise((r) => { openGate = r; }); return true; },   // the first press's gate answers only when the leg opens it
      noteDelivered: (id, delivered, gateWas) => { if (gateWas) frees++; },   // 主开发 r14846 (c): the free's own word, with the gate's state (only the free hands one)
      authorizeSpendBatch: (items) => ({ ok: true, holds: items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + (++hn) })) }),
      renewSpend: () => { }, releaseSpend: () => { }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }),
      bulkPaceMs: 5, bulkGateWaitMs: 20, bulkGateHoldMs: 60000 }));
    const press = () => hush(() => ar.resumeBatch({}));
    const r1 = press(); let st1 = null;
    await waitFor(() => { st1 = ar.batchStatus(r1.batchId); return !!(st1 && st1.done); }, 10000, 'the first press to end (its gate abandoned)');
    const heldUp = row._arFiring === true;   // the hold: the mark stays up while the abandoned gate runs
    row._arFiring = false;   // PLACED (see above): the mark down inside the hold, as the readers' order has it
    SAND.holdUntil('auto-resume.json');
    const r2 = press();
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight), 5000, 'the second press\'s record to be out');
    // 主开发 r14846 (c): the nap made a fact: the abandoned gate settles and its hold's free runs; the free's own word (noteDelivered
    // with the gate's state, src/server/auto-resume.js 1169, said only when the free held its token) is waited on
    openGate(true); await waitFor(() => frees > 0, 10000, 'the abandoned gate\'s free to run');
    const markAfterFree = row._arFiring === true;
    SAND.unhold('auto-resume.json');
    let st2 = null; await waitFor(() => { st2 = ar.batchStatus(r2.batchId); return !!(st2 && st2.done); }, 10000, 'the second press to end');
    return { heldUp, markAfterFree, sent: sent.length, markEnd: row._arFiring === true, read: plantRead('F2') };
  };
  const f2 = await freeRun(AR);
  ok(f2.heldUp && f2.markAfterFree && f2.sent === 1 && f2.markEnd === false, 'F2 the bulk\'s abandoned gate settles while a record of that conversation is out: its free leaves the firing mark UP (nothing else enters for it); the record delivered once, the mark down at its settle', f2);
  if (STALLS) {
    const f2x = await freeRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, 'gateHeld.delete(e.id); if (!flying.has(e.id)) session._arFiring = false; return true;', 'gateHeld.delete(e.id);' + MARK('F2') + ' session._arFiring = false; return true;', 'today\'s free'), 'free-any-time'));
    redIf(f2x.read > 0, `the copy's free read ${f2x.read} time(s)`, f2x.markAfterFree === false, 'RED CONTROL (today\'s free): the mark comes down while the record is out — a second continue of the same conversation could enter — red', f2x);
  }

  // T2: EACH CHECK MADE AGAIN ON THE YES, ALONE — the record's write held, ONE change while it is out (armed again, switched off, the account
  // moved, the person's own turn — the plain streaming half —, the hub's stop), then it lands: NOT delivered. Each red removes that ONE check
  const recheckRun = async (Mod, check) => {
    plantWindow(); const d = dirOf('t2-' + check), W = mkW({ graceMs: LANDS_GRACE_MS, durableMs: 60000 }), F = fileOf(d), logs = [];   // r14121: the yes lands on any machine
    let on = true, key = 'A';
    const s1 = sess(), sessions = new Map([['r1', s1]]), sent = [];
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? on : undefined),
      sendToSession: (id) => { sent.push(id); return true; }, notify: () => { }, broadcast: () => { }, storeWriter: W, fireIdentity: () => ({ key, name: key }), log: (l) => logs.push(String(l)) }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('r1', s1, resets, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    SAND.holdUntil('auto-resume.json');
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1));
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight), 5000, 'the record\'s write to be in flight');
    if (check === 're-armed') hush(() => ar.armIfEnabled('r1', s1, Date.now() + 3600e3, '5h limit'));
    if (check === 'switched-off') on = false;
    if (check === 'account-moved') key = 'B';
    if (check === 'streaming') s1._isStreaming = true;
    if (check === 'stopping') W.beginExit();
    SAND.unhold('auto-resume.json');
    if (check === 'stopping') { await waitFor(() => !W.stats().some((x) => x.file === F && x.inflight), 10000, 'the held write to land'); hush(() => W.exitFlush()); }
    await Promise.race([ar.whenSettled(), sleep(3000)]);
    return { check, n, sent: sent.length, why: whyOf(logs, 'r1'), read: plantRead('T2') };
  };
  const WHY = { 'stopping': 'stopping', 're-armed': 're-armed', 'streaming': 'its-own-turn', 'switched-off': 'switched-off', 'account-moved': 'account-moved' };   // r14121: the product's own word for each
  const CHECKS = {
    'stopping': ["            try { const W = writer(); if (typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null) return 'stopping'; } catch { }\n", ''],
    're-armed': ["            if (armed.has(id)) return 're-armed';\n", ''],
    'streaming': ["            if (session._isStreaming || outlived(session, a2)) return 'its-own-turn';\n", " if (outlived(session, a2)) return 'its-own-turn';"],
    'switched-off': ["            if (!enabledFor(session)) return 'switched-off';\n", ''],
    'account-moved': ["            const i3 = billsOn(id, session) || (pressed ? ident2 : null); if (!i3 ? !!key2 : i3.missing) return 'payer-not-known'; if ((i3 ? i3.key : null) !== key2) return 'account-moved';   // B-54e3 c3a: nobody named where somebody was is no «as before»\n", ''],
  };
  for (const [check, [line, kept]] of Object.entries(CHECKS)) {
    const t = await recheckRun(AR, check);
    ok(t.n === 1 && t.sent === 0 && t.why === WHY[check], `T2 (${check}) changed while the record is out: on its yes NOTHING is delivered — that check alone stops it, said by its own word (${WHY[check]})`, t);
    if (STALLS) {
      const tx = await recheckRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, line, '           ' + MARK('T2') + kept + '\n', `only the ${check} check removed`), 'recheck-' + check), check);
      redIf(tx.read > 0, `the copy's yes read ${tx.read} time(s)`, tx.sent === 1, `RED CONTROL (only the ${check} check removed from the yes): the continue is delivered — red`, tx);
    }
  }

  // T3: THE BULK's OWN EXIT ROAD — its record's write held, the hub's stop begins, the write lands: the yes meets the stop — nothing sent,
  // its row says «stopping», its hold given back once, the noted fire taken back, the firing mark down
  const bulkExitRun = async (Mod, { graceMs = LANDS_GRACE_MS, pauseMs = PAST_THE_BOUND_MS, tag = 't3', stand = SAND } = {}) => {
    plantWindow(); const d = dirOf(tag), W = mkW({ graceMs, durableMs: 60000, workerPath: stand.path }), F = fileOf(d), sent = [], rel = [], taken = [];
    const row = { backend: 'claude', mode: 'chat', pty: {}, name: 'B3', _slot: 'A', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } };
    const rows = new Map([['b3', row]]);
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: rows, serverSetting: () => false, sendToSession: (id) => { sent.push(id); return true; }, storeWriter: W,
      fireIdentity: (id, s2) => ({ key: s2._slot, name: s2._slot }),
      authorizeSpendBatch: (items) => { const holds = items.map((x) => ({ sessionId: x.id, identity: x.identity, hold: 'h' + taken.push(0) })); return { ok: true, holds }; },
      renewSpend: () => { }, releaseSpend: (id, s2, h) => { rel.push(h); }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }),
      bulkPaceMs: 5, bulkGateWaitMs: 20, bulkGateHoldMs: 40 }));
    stand.holdUntil('auto-resume.json');
    const r0 = hush(() => ar.resumeBatch({}));
    await waitFor(() => W.stats().some((x) => x.file === F && x.inflight), 5000, 'the bulk record\'s write to be in flight');
    if (pauseMs) await sleep(pauseMs);   // r14121: a slow machine's pause, PLACED — past the 600-grace writer's 200 ms landing bound
    W.beginExit(); stand.unhold('auto-resume.json');
    await waitFor(() => !W.stats().some((x) => x.file === F && x.inflight), 10000, 'the held write to land');
    hush(() => W.exitFlush());
    let st = null; await waitFor(() => { st = ar.batchStatus(r0.batchId); return !!(st && st.done); }, 10000, 'the bulk resume to end');
    return { sent: sent.length, failed: ((st && st.failed) || []).map((f) => f.why), held: taken.length, released: rel.length, eachOnce: new Set(rel).size === rel.length && rel.length === taken.length, fire: ar._fires.has('b3'), mark: row._arFiring === true, read: plantRead('T3') };
  };
  const [t3, t3w] = await Promise.all([bulkExitRun(AR), bulkExitRun(AR, { graceMs: 600, tag: 't3w', stand: BESIDE })]);
  ok(t3.sent === 0 && t3.failed.join() === 'stopping' && t3.eachOnce && t3.fire === false && t3.mark === false, 'T3 the bulk\'s record lands inside the hub\'s stop — even after a pause past the old 200 ms bound (r14121): nothing sent, its row «stopping», every hold taken given back once, its noted fire taken back, the firing mark down', t3);
  // r14121, THE MECHANISM OF THE HOSTED RED, as a control: the release's 600-grace writer (its landing bound 200 ms) with the same pause —
  // the landing is answered NO at its bound, no put-back comes, and the row says storage-busy: the leg as it stood judged that window
  ok(t3w.sent === 0 && t3w.failed.join() === 'storage-busy' && t3w.eachOnce && t3w.mark === false, 'RED CONTROL (the leg as it stood: the 600-grace writer, a pause past its 200 ms landing bound): the row says storage-busy, never stopping — the hosted runner\'s red, its mechanism shown; the leg above is red on it', t3w);
  if (STALLS) {
    const t3x = await bulkExitRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, '          if (stopping) { pb(); r({ putBack: null, stopping: true }); return; }\n', '         ' + MARK('T3') + '\n', 'the bulk\'s stop on the yes removed'), 'bulk-no-stop'));
    redIf(t3x.read > 0, `the copy's yes read ${t3x.read} time(s)`, t3x.sent === 1, 'RED CONTROL (the bulk\'s stop check on its yes removed): the continue is delivered inside the hub\'s stop — red', t3x);
  }

  // T4: THE HOLD GIVEN BACK ONCE — the delivery fails (the verb refuses): the hold is given back, then the put-back THROWS (PLACED: the
  // writer's lane question, armed after the tick, throws for the put-back's landing): the reply road's catch gives back again — that second
  // give-back finds nothing (r11708). RED: the give-back that leaves the hold on the charge — the count moves twice
  const twiceRun = async (Mod) => {
    plantWindow(); const d = dirOf('t4'), W = mkW({ graceMs: 30000 }), F = fileOf(d), rel = [], logs = [];
    const sessions = new Map([['t4', sess()]]);
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: () => false, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)),
      fireIdentity: () => ({ key: 'A', name: 'A' }),
      authorizeSpend: (id, s2, ident, o) => (o && o.hold ? { ok: true, hold: 'h1' } : { ok: true }), releaseSpend: (id, s2, h) => { rel.push(h); }, noteSpend: () => { } }));
    const resets = Date.now() + 60000;
    hush(() => ar.armIfEnabled('t4', sessions.get('t4'), resets, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    let armThrow = false; const lh0 = W.laneHeld; W.laneHeld = (f) => { if (armThrow && f === F) throw new Error('PLANT: the put-back\'s lane question throws'); return lh0(f); };
    const n = hush(() => ar.tick(resets + AR.GRACE_MS + 1)); armThrow = true;   // the record's own question was asked inside the tick
    await Promise.race([ar.whenSettled(), sleep(3000)]);
    armThrow = false;
    return { n, released: rel.length, said: logs.filter((l) => /the continue's delivery threw/.test(l)).length, read: plantRead('T4') };
  };
  const t4 = await twiceRun(AR);
  ok(t4.n === 1 && t4.released === 1 && t4.said === 1, 'T4 a failed delivery whose put-back then throws: the hold given back, and the reply road\'s second give-back finds nothing — ONE release in all, the throw said once', t4);
  if (STALLS) {
    const t4x = await twiceRun(MUT.load('src/server/auto-resume.js', anchored(ARSRC, 'const giveBack = () => { const h0 = charge.hold; charge.hold = null; if (h0 && releaseSpend)', 'const giveBack = () => { const h0 = charge.hold;' + MARK('T4') + ' if (h0 && releaseSpend)', 'the hold left on the charge'), 'hold-twice'));
    redIf(t4x.read > 0, `the copy's give-back read ${t4x.read} time(s)`, t4x.released === 2, 'RED CONTROL (the give-back that leaves the hold on the charge): the second give-back releases it AGAIN — the count moves twice — red', t4x);
  }
}

const AR_POOL = require(path.join(REPO, 'src/account-pool-auto.js'));
console.log('J. B-ae8c (主开发 r11980 / r11982): THE JOURNAL NAMES AN ACCOUNT BY ITS ID, A REFUSAL BY ITS CODE — never a name a person gave');
{
  // (1) THE FILE's JOURNAL, read whole: no log line of src/server/auto-resume.js interpolates an identity's NAME (identity, ident,
  // ident2, bill) or its label — each names the account by its id; the spend gate's refusal by its code, never its detail sentence
  const LOGS = (src) => src.split('\n').map((l, i) => ({ n: i + 1, l })).filter((x) => /\blog\(/.test(x.l));
  const NAMED = /\$\{[^}]*\b(?:identity|ident2?|bill)\b[^}]*\.name\b|\$\{\s*label2?\b|refused\.detail|soonest\.name/;
  const named = (src) => LOGS(src).filter((x) => NAMED.test(x.l)).map((x) => x.n);
  ok(named(ARSRC).length === 0 && /const via = cause && cause\.soonest && cause\.soonest\.id \? `, via \$\{journalWordOf\(cause\.soonest\.id\)\}\//.test(ARSRC) && LOGS(ARSRC).length >= 60, `J1 every journal line of the file (${LOGS(ARSRC).length}) names an account by its id — none prints an identity's name, a label or the spend gate's detail sentence; the armed line's via member by its id`, named(ARSRC));
  const planted = ARSRC.replace("the gate moved it onto ${journalWordOf(ident2.key)} — re-authorized", "the gate moved it onto ${ident2.name} — re-authorized");
  ok(planted !== ARSRC && named(planted).length === 1, 'J1 RED CONTROL (an identity\'s name planted back into the bulk\'s moved line): found by its line', named(planted));
  // (2) THE IMMEDIATE FIRE's HEAD LINE (r11982 / r11998): a caller that hands the journal's TWIN of its why (fireNow's option `whyJournal`,
  // the pool engine's field) is journalled by the twin, its words never; a caller that hands none keeps its words. RED: the words whatever
  const codeRun = async (Mod, twin) => {
    plantWindow(); const d = dirOf('j'), W = mkW({ graceMs: 30000 }), F = fileOf(d), logs = [];
    const sessions = new Map([['j1', sess()]]);
    const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined),
      sendToSession: () => true, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)) }));
    hush(() => ar.armIfEnabled('j1', sessions.get('j1'), Date.now() + 60000, '5h limit'));
    W.flushSync([F]); await setupLanded(W, F);
    const fired = hush(() => ar.fireNow('j1', 'the pool switched onto Personal Plan', twin ? { whyJournal: twin } : {}));
    await ar.whenSettled();
    const line = logs.find((l) => /— continued immediately/.test(l)) || null;
    return { fired: !!fired, line, read: plantRead('J') };
  };
  const jc = await codeRun(AR, 'the pool switched onto acct-p1');
  ok(jc.fired && !!jc.line && jc.line.includes('j1: the pool switched onto acct-p1') && !/Personal/.test(jc.line), 'J2 a caller that hands its why\'s journal twin: the continued line prints the twin (the account by its id), never the words', jc);
  const jw = await codeRun(AR, null);
  ok(jw.fired && !!jw.line && jw.line.includes('the pool switched onto Personal Plan'), 'J2 …a caller that hands none: its words, as before', jw);
  // (3) THE ARMED LINE (r11998): armIfEnabled's twin (opts.whyJournal) where handed, the reason otherwise; the arm keeps its reason for
  // the person (statusFor's reason, the card's words) unchanged
  const armRun = (twin) => { const d = dirOf('j3'), W = mkW({ graceMs: 30000 }), logs = []; const sessions = new Map([['j3', sess()]]);
    const ar = hush(() => AR.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined), sendToSession: () => true, notify: () => { }, broadcast: () => { }, storeWriter: W, log: (l) => logs.push(String(l)) }));
    hush(() => ar.armIfEnabled('j3', sessions.get('j3'), Date.now() + 60000, 'removed from the pool (Personal Plan)', twin ? { whyJournal: twin } : {}));
    return { line: logs.find((l) => /j3: armed for /.test(l)) || null, reason: (hush(() => ar.statusFor('j3')) || {}).reason || null };
  };
  const j3 = armRun('removed from the pool (acct-p1)'), j3w = armRun(null);
  ok(!!j3.line && j3.line.includes('removed from the pool (acct-p1)') && !/Personal/.test(j3.line) && /Personal/.test(String(j3.reason)), 'J3 the armed line prints the caller\'s journal twin (the account by its id), never the reason\'s name — and the arm keeps its reason for the person', j3);
  ok(!!j3w.line && j3w.line.includes('removed from the pool (Personal Plan)'), 'J3 …a caller that hands no twin: the reason, as before', j3w);
  // (4) r12002: AN ACCOUNT OUTSIDE THE POOL — a conversation billed to its OWN usage id of the email kind (identityKeyFor mints «email:» and the
  // address where no organisation id stands; the address built here at run time from pieces): driven down the bulk's refused line, the
  // timed refusal, the spend budget's refusal and the fire's rejected-again line — no journal line carries an at-sign or any part of the
  // address (the journal word says its KIND); a pool member's row id prints as itself. RED: today's raw id (the word replaced by the identity)
  const AT = String.fromCharCode(64), LOCAL = ['some', 'one'].join(''), DOM = ['example', 'org'].join('.'), EKEY = 'email:' + LOCAL + AT + DOM;
  const leaks = (logs) => logs.filter((l) => l.includes(AT) || l.includes(LOCAL) || l.includes(DOM));
  const emailRun = async (Mod) => {
    plantWindow(); const logs = [], log = (l) => logs.push(String(l));
    // (a) the bulk's refused line: the spend gate hands the row back SKIPPED on that account
    { const d = dirOf('j4a'), W = mkW({ graceMs: 30000 });
      const rows = new Map([['e1', { backend: 'claude', mode: 'chat', pty: {}, name: 'E1', _stoppedBy: { kind: 'quota', at: Date.now() - 60000, resetsAt: Date.now() - 1000 } }]]);
      const ar = hush(() => Mod.create({ dataDir: d, activeSessions: rows, serverSetting: () => false, sendToSession: () => true, storeWriter: W, log,
        fireIdentity: () => ({ key: EKEY, name: LOCAL + AT + DOM }),
        authorizeSpendBatch: (items) => ({ ok: true, holds: [], skipped: items.map((x) => ({ sessionId: x.id, identity: { key: EKEY, name: LOCAL + AT + DOM }, why: 'overage' })) }),
        renewSpend: () => { }, releaseSpend: () => { }, noteBatchSpend: () => { }, wallVerdict: () => ({ usable: true, blockedUntil: 0 }), bulkPaceMs: 5, bulkGateWaitMs: 20, bulkGateHoldMs: 40 }));
      const r0 = hush(() => ar.resumeBatch({})); let st = null;
      await waitFor(() => { st = ar.batchStatus(r0.batchId); return !!(st && st.done); }, 10000, 'the bulk resume to end'); }
    // (b) the spend budget's refusal, (c) the fire's rejected-again line, (d) the timed refusal (that account quarantined: same-identity)
    { const d = dirOf('j4b'), W = mkW({ graceMs: 30000 }); let refuse = true;
      const sessions = new Map([['e2', sess()]]);
      const ar = hush(() => Mod.create({ dataDir: d, activeSessions: sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined), sendToSession: () => true, notify: () => { }, broadcast: () => { }, storeWriter: W, log,
        fireIdentity: () => ({ key: EKEY, name: LOCAL + AT + DOM }),
        authorizeSpend: (id, s2, ident, o) => (refuse ? { ok: false, why: 'hour-cap' } : (o && o.hold ? { ok: true, hold: 'h1' } : { ok: true })), releaseSpend: () => { }, noteSpend: () => { } }));
      const resets = Date.now() + 60000;
      hush(() => ar.armIfEnabled('e2', sessions.get('e2'), resets, '5h limit'));
      W.flushSync([fileOf(d)]); await setupLanded(W, fileOf(d));
      hush(() => ar.tick(resets + AR.GRACE_MS + 1)); if (typeof ar.whenSettled === 'function') await ar.whenSettled();   // (b) refused by the spend budget
      refuse = false;
      hush(() => ar.tick(resets + AR.GRACE_MS + 2)); if (typeof ar.whenSettled === 'function') await ar.whenSettled();   // delivered on that account
      hush(() => ar.noteFireOutcome('e2', false, 'limit rejection'));   // (c) the continue answered by another limit: rejected again
      hush(() => ar.armIfEnabled('e2', sessions.get('e2'), Date.now() + 60000, '5h limit'));
      hush(() => ar.tick(Date.now() + 60000 + AR.GRACE_MS + 1)); if (typeof ar.whenSettled === 'function') await ar.whenSettled();   // (d) a timed fire onto the quarantined account: refused
    }
    return { logs, leaked: leaks(logs), said: { bulk: logs.some((l) => /left stopped — their account is refused \(email:/.test(l)), budget: logs.some((l) => /continue onto email:\S* \(spend budget/.test(l)), rejected: logs.some((l) => /the continue onto email:\S* was rejected again/.test(l)), timed: logs.some((l) => /refused a timed continue onto email:\S* \(/.test(l)) }, read: plantRead('J4') };
  };
  const j4 = await emailRun(AR);
  ok(j4.leaked.length === 0 && j4.said.bulk && j4.said.budget && j4.said.rejected && j4.said.timed, 'J4 an account outside the pool (its own usage id of the email kind) down the bulk\'s refused line, the spend budget\'s refusal, the fire\'s rejected-again line and the timed refusal: each says the account by its KIND, no at-sign and no part of the address in any journal line', { leaked: j4.leaked, said: j4.said });
  ok(JSON.stringify([...new Set(['sub-a', 'acct:sub-b'].map((v) => AR_POOL.journalWordOf(v)))]) === JSON.stringify(['sub-a', 'acct:sub-b']), 'J4 …and a pool member\'s row id prints as itself', ['sub-a', 'acct:sub-b'].map((v) => AR_POOL.journalWordOf(v)));
  if (STALLS) {
    const J4SRC = anchored(ARSRC, "const { said, i18nOfSaid, journalWordOf } = require('../account-pool-auto.js');", "const { said, i18nOfSaid } = require('../account-pool-auto.js'); const journalWordOf = (v) => {" + MARK('J4') + " return String(v == null ? '' : v); };", 'today: the raw id');
    const j4x = await emailRun(MUT.load('src/server/auto-resume.js', J4SRC, 'raw-id'));
    redIf(j4x.read > 0, `the copy's raw word read ${j4x.read} time(s)`, j4x.leaked.length > 0, 'RED CONTROL (today\'s raw id): the address reaches the journal — red', { leaked: j4x.leaked.length });
    const JSRC = anchored(ARSRC, "            ? `[auto-resume] ${id}: ${whyJournal || why}${moved ? ' (landed on another account)' : ''} — continued immediately`", "            ?" + " (globalThis.__arPlantRead && globalThis.__arPlantRead('J'), `[auto-resume] ${id}: ${why}${moved ? ' (landed on another account)' : ''} — continued immediately`)", 'the words whatever is handed');
    const jx = await codeRun(MUT.load('src/server/auto-resume.js', JSRC, 'words-always'), 'the pool switched onto acct-p1');
    redIf(jx.read > 0, `the copy's continued line read ${jx.read} time(s)`, !!jx.line && /Personal/.test(jx.line), 'RED CONTROL (the line that prints the handed words whatever twin is handed): the account\'s name reaches the journal — red', jx);
  }
}

report();
