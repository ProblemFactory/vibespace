#!/usr/bin/env node
// NOT READ IS NEVER EMPTY — the estimator's synchronous readers (row B-6604, 主开发 r11680 / r11681, lane hub-loop-stalls). On the
// road with no view a failed read was read as empty: lines()' stat as an absent file, its whole read as no lines KEPT in the line
// cache under the file's signature, the rates file's seed as none, and a persist whose read of the rates file failed wrote the
// file holding one identity. Now only «no such file» is absent; any other failure THROWS «not read»: nothing enters the cache,
// nothing lands, nothing is written, the last rates are served marked stale, and a file that keeps failing is read once a window
// (5 s doubling to 5 min, a moved signature at once) whoever asks. Every failure here is a STAND-IN (no real fault is made).
//   ① a stat failing with EIO — the fold throws, nothing lands or is written, the last rates are served stale — RED (the release's
//      stat read as absent): rates fitted from the priors alone land fresh and are written
//   ② a whole read failing with EMFILE — nothing cached; the next asks in the window read nothing; after it the real rates land —
//      RED (the release's catch): the empty read is cached and served from a readable file
//   ③ the rates file failing at the seed — not seeded, its read EXACTLY once a window; after its window it seeds — RED: never seeded
//   ④ the rates file failing at a persist — the file is not written — RED: overwritten with the one identity
//   ⑤ a file failing for many asks — EXACTLY three read attempts at the first ask, none at each ask after it — RED: a read at
//      every ask
//   ⑥ the line said EXACTLY once a file (over two windows): the identity's key and the code, never a path under the data folder
// THE FOLLOW (主开发 r11852):
//   ⑦ F2 — the SMALL cost prime meets a file not read: the prime lands (failed, master's road for the epoch), said once — RED:
//      the epoch never primed and never said
//   ⑧ F3 — a STAT that fails: twenty asks inside its window stat nothing, one stat at its end — RED: a stat at every ask
//   ⑧b (主开发 r11886 (4)) F3 on THE RATES FILE's synchronous road: the seed and a persist asked twenty times inside one window while
//      the rates file's STAT fails — no stat inside it, one at its end, nothing written, said once — RED: a stat at every ask
//   ⑧c (主开发 r11886 (2)) a FRESH mark (a failed stat a swallowing reader met) taken over later in its window by the reader that
//      says it keeps its END (retryAt) — RED (the release's takeover): the window restarted from the takeover
//   ⑨ T1 — the road production takes: a landing in a relearn TURN whose view could not read the rates file writes nothing,
//      every identity's rates kept — RED (the views' failure read as absent): the file rewritten with one identity
//   ⑩ ⑪ ⑫ T3 — as at the base: a truly absent rates and anchors file (a new account) lands and is written; a damaged rates file
//      is read as empty; a file whose signature MOVES inside a window is read at once (the file changed, the window not aged)
//   (F1, the boot's relearn, is read by scripts/test-migrations.mjs leg (F): the backfill's own world)
// Each red reads its scene first (the stand-in met, the identity learned) before its harm.
// Run: node scripts/test-usage-not-read.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';   // FIRST after node's own (B-ba47; 主开发 r11852 T4): handed a home outside every temp root, this suite runs on a temp home of its own before any of its code
import { mutantCopies } from './mutant-copy.mjs';
import { rmWorld, world, near, EST } from './usage-relearn-world.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 900) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const editAnchor = (text, from, to, file) => { const n = text.split(from).length - 1; if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant`); return text.replace(from, to); };
const until = async (cond, ms) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 5)); } return true; };
const tick = () => new Promise((r) => setImmediate(r));

// THE STAND-INS: a path's stat (run-reads, the readers' own), its open and its whole read fail with a code while the path is listed
const RRm = require(path.join(REPO, 'src/run-reads.js'));
const real = { stat: RRm.stat, openSync: fs.openSync, readFileSync: fs.readFileSync, warn: console.warn, pstat: fs.promises.stat, preadFile: fs.promises.readFile };
const FAIL = { stat: new Map(), open: new Map(), read: new Map(), vstat: new Map(), vread: new Map() }, N = { stat: 0, open: 0, read: 0, vstat: 0, vread: 0 };
const boom = (code) => Object.assign(new Error(`${code}: a stand-in failure`), { code });
RRm.stat = function (p, ...a) { if (FAIL.stat.has(p)) { N.stat++; throw boom(FAIL.stat.get(p)); } return real.stat.call(this, p, ...a); };
fs.openSync = function (p, ...a) { if (typeof p === 'string' && FAIL.open.has(p)) { N.open++; throw boom(FAIL.open.get(p)); } return real.openSync.call(this, p, ...a); };
fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && FAIL.read.has(p)) { N.read++; throw boom(FAIL.read.get(p)); } return real.readFileSync.call(this, p, ...a); };
// the VIEWS' own reads (off the loop: fs.promises) — a relearn turn's view and the sweep's read the rates file through these (T1)
fs.promises.stat = function (p, ...a) { if (typeof p === 'string' && FAIL.vstat.has(p)) { N.vstat++; return Promise.reject(boom(FAIL.vstat.get(p))); } return real.pstat.call(this, p, ...a); };
fs.promises.readFile = function (p, ...a) { if (typeof p === 'string' && FAIL.vread.has(p)) { N.vread++; return Promise.reject(boom(FAIL.vread.get(p))); } return real.preadFile.call(this, p, ...a); };
const said = [], primeSaid = [];
console.warn = (...a) => { const s = a.map(String).join(' '); if (/could not be read/.test(s)) said.push(s); else if (/the first cost sweep/.test(s)) primeSaid.push(s); else real.warn(...a); };
const lift = () => { for (const m of Object.values(FAIL)) m.clear(); };

const SHAPE = { rows: 600, pairs: [300, 300, 120, 120], steps: [2, 20, 60, 20] };
const make = (EM, w) => new EM.UsageEstimator({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 });
const primed = async (est) => { est.primeIfCold(); return until(() => !est._ledgerLoading(), 30000); };
const ended = (est, k) => !(est._folds && est._folds.get(k));
const learned = (est, k) => until(() => ended(est, k) && !!(est._rateCache.get(k) || {}).rates, 30000);
const landings = (est, k) => { let n = 0; const rl = est._ratesLanded.bind(est); est._ratesLanded = (x) => { if (x === k) n++; return rl(x); }; return () => n; };
const persists = (est, k) => { let n = 0; const pr = est._persistRates.bind(est); est._persistRates = (x, ...a) => { if (x === k) n++; return pr(x, ...a); }; return () => n; };
// the windows passed (the leg moves their times back: 5 s doubling would cost the suite its run)
const windowsPass = (est) => { for (const m of [est._notReadMarks, est._foldFail]) if (m) for (const v of m.values()) v.retryAt = 0; };
const priorsOnly = (est, k) => near((est._rateCache.get(k) || {}).rates, EST.learnRates([], { priors: est.priorsFor(k) }));
const syncLearn = (est, k) => { const lines = est.lines(k); return near((est._rateCache.get(k) || {}).rates, EST.learnRates(lines, { priors: est.priorsFor(k), costFn: est._costFn(est.accountIdsFor(k, [], lines)) })); };

// ①: B learned; its rates made stale; its stat fails with EIO at the next ask's open
async function sceneStat(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0];
  let est = null;
  try {
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(B); const ok1 = await learned(est, B);
    const before = est._rateCache.get(B).rates, landedB = landings(est, B), persistedB = persists(est, B);
    est.invalidate(B);
    N.stat = 0; FAIL.stat.set(est._file(B), 'EIO');
    const served = est.ratesFor(B);
    await tick(); await tick();
    const out = { ok0, ok1, met: N.stat, landed: landedB(), persisted: persistedB(), servedLast: served === before, stale: !!(est._rateCache.get(B) || {}).stale, priorsOnly: priorsOnly(est, B) };
    lift(); return out;
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ②: B learned, then its file repaired (cold: its re-fold reads it whole); the whole read fails with EMFILE
async function sceneWhole(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0];
  let est = null;
  try {
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(B); const ok1 = await learned(est, B);
    const fp = est._file(B), b = real.readFileSync.call(fs, fp); fs.rmSync(fp); fs.writeFileSync(fp, b); est.invalidate(B);
    const landedB = landings(est, B);
    N.read = 0; FAIL.read.set(fp, 'EMFILE');
    est.ratesFor(B); await tick(); await tick();
    const met = N.read, cachedEmpty = (est._lineCache.get(B) || {}).lines;
    for (let k = 0; k < 10; k++) { est.ratesFor(B); est.basisRaw(['sub-b']); }   // the next asks, inside the window
    const inWindow = N.read - met, landedIn = landedB();
    lift();
    let servedEmpty = false; try { servedEmpty = est.lines(B).length === 0; } catch { servedEmpty = false; }   // the file readable now, unchanged: what the reader serves (inside the window: not read, never empty)
    windowsPass(est); est.invalidate(B); est.ratesFor(B);
    const settled = await until(() => ended(est, B) && landedB() > landedIn, 30000);
    return { ok0, ok1, met, cachedEmptyLen: Array.isArray(cachedEmpty) && cachedEmpty.length === 0, inWindow, landedIn, servedEmpty, settled, sync: settled === true && syncLearn(est, B) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ③ ④: the rates file holds A's and B's rates; a fresh estimator whose read of it fails with EIO seeds nothing and writes nothing
async function sceneRates(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), [A, B, C] = [w.IDS[0][0], w.IDS[1][0], w.IDS[2][0]], s0 = said.length;
  let est = null;
  try {
    const rf = path.join(w.adir, 'rates.json'), kept = { computedAt: 1, nAnchors: 3, buckets: { sevenDay: { rate: 0.0123, impliedFullUsd: 81.3, nPairs: 3, obsDu: 0.1, obsCostUsd: 8, priorFullUsd: null } } };
    fs.writeFileSync(rf, JSON.stringify({ [A]: kept, [B]: kept }, null, 1));
    const text0 = real.readFileSync.call(fs, rf, 'utf8');
    est = make(EM, w); const ok0 = await primed(est);
    N.read = 0; FAIL.read.set(rf, 'EIO');
    est.ratesFor(C); const ok1 = await learned(est, C);   // C's first learn lands while the rates file cannot be read: its persist
    est.flushRates();
    const met = N.read, seededIn = !!est._rateCache.get(A), textIn = real.readFileSync.call(fs, rf, 'utf8');
    lift(); windowsPass(est);
    est.ratesFor(B);   // the next ask after the window: the seed reads again
    const seededAfter = !!(est._rateCache.get(A) || {}).seeded;
    return { ok0, ok1, met, seededIn, seededAfter, unchanged: textIn === text0, keptOthers: (() => { try { const j = JSON.parse(textIn); return !!(j[A] && j[B]); } catch { return false; } })(), said: said.slice(s0).filter((x) => x.includes('the rates file')) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑤: B learned (its meta kept), then one record appended (its meta must read the tail) while its file cannot be opened or read
async function sceneMany(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0], s0 = said.length;
  let est = null;
  try {
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(B); const ok1 = await learned(est, B);
    const fp = est._file(B), last = JSON.parse(real.readFileSync.call(fs, fp, 'utf8').trim().split('\n').pop());
    fs.appendFileSync(fp, JSON.stringify({ ...last, ts: last.ts + 60e3, fetchedAt: last.fetchedAt + 60e3, prevFetchedAt: last.fetchedAt }) + '\n');
    N.open = 0; N.read = 0; FAIL.open.set(fp, 'EMFILE'); FAIL.read.set(fp, 'EMFILE');
    const now = () => N.open + N.read;
    est.basisRaw(['sub-b']);   // the first ask of the pool's basis: it wants B's meta
    const first = now(), each = [];
    for (let k = 0; k < 19; k++) { const n0 = now(); est.basisRaw(['sub-b']); each.push(now() - n0); }   // nineteen more, inside the window
    const reads = now();
    windowsPass(est); const n1 = now(); est.basisRaw(['sub-b']); const again = now() - n1;   // the window passed, the file failing still: read again
    return { ok0, ok1, reads, first, each, after: each.reduce((a, b) => a + b, 0), again, met: reads > 0, said: said.slice(s0).filter((x) => x.includes('the anchors of')) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}

// ⑦ (r11852 F2): a FRESH estimator; B's whole read fails once (EMFILE, a stand-in: B marked not read), then B is readable — the
// first cost prime (the SMALL path) reads B's file for its key (it answers) and asks B's lines inside the mark's window
async function scenePrime(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0], p0 = primeSaid.length;
  let est = null;
  try {
    est = make(EM, w); est.primeOpts = { syncMaxRows: 1e9 };   // the small path, whatever the ledger's rows
    N.read = 0; FAIL.read.set(est._file(B), 'EMFILE');
    let threw = false; try { est.lines(B); } catch (e) { threw = !!(e && e.notRead); }
    const met = N.read; lift();
    est.primeIfCold();
    const pr = est._priming || {}, ep = pr.epoch;
    est.primeIfCold();   // a later ask of the same epoch
    return { threw, met, done: pr.done === true, primed: ep != null && est._primedEpoch === ep, failed: !!(pr.result && pr.result.failed), said: primeSaid.slice(p0) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑧ (r11852 F3): B learned, its rates made stale; its STAT fails with EIO (a stand-in); an ask = B's rates and the pool's basis
async function sceneStatWindow(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0], s0 = said.length;
  let est = null;
  try {
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(B); const ok1 = await learned(est, B);
    est.invalidate(B);
    const ask = () => { est.ratesFor(B); est.basisRaw(['sub-b']); };
    N.stat = 0; FAIL.stat.set(est._file(B), 'EIO');
    ask(); const first = N.stat, each = [];
    for (let k = 0; k < 20; k++) { const n0 = N.stat; ask(); each.push(N.stat - n0); }   // twenty asks inside the window
    windowsPass(est); const n1 = N.stat; ask(); const atEnd = N.stat - n1;   // the window's end
    return { ok0, ok1, first, each, inWindow: each.reduce((a, b) => a + b, 0), atEnd, said: said.slice(s0).filter((x) => x.includes('the anchors of')) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑧b (主开发 r11886 (4)): the rates file holds A's and B's rates; a fresh estimator; the rates file's STAT fails with EIO (a stand-in);
// an ask = the seed (ratesFor: not seeded yet) and a persist (its first: the file read before any write) — _readRates both
async function sceneRatesStatWindow(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), [A, B, C] = [w.IDS[0][0], w.IDS[1][0], w.IDS[2][0]], s0 = said.length;
  let est = null;
  try {
    const rf = path.join(w.adir, 'rates.json'), kept = { computedAt: 1, nAnchors: 3, buckets: { sevenDay: { rate: 0.0123, impliedFullUsd: 81.3, nPairs: 3, obsDu: 0.1, obsCostUsd: 8, priorFullUsd: null } } };
    fs.writeFileSync(rf, JSON.stringify({ [A]: kept, [B]: kept }, null, 1));
    const text0 = real.readFileSync.call(fs, rf, 'utf8');
    est = make(EM, w); const ok0 = await primed(est);
    const ask = () => { est.ratesFor(A); est._persistRates(C, kept.buckets, 3); };
    N.stat = 0; FAIL.stat.set(rf, 'EIO');
    ask(); const first = N.stat, each = [];
    for (let k = 0; k < 20; k++) { const n0 = N.stat; ask(); each.push(N.stat - n0); }   // twenty asks inside the window: the seed and a persist each
    windowsPass(est); const n1 = N.stat; ask(); const atEnd = N.stat - n1;   // the window's end
    est.flushRates();
    return { ok0, first, each, inWindow: each.reduce((a, b) => a + b, 0), atEnd, seeded: !!est._seeded, unchanged: real.readFileSync.call(fs, rf, 'utf8') === text0, said: said.slice(s0).filter((x) => x.includes('the rates file')) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑧c (主开发 r11886 (2)): the rates file's stat fails once inside a reader that swallows it (the fresh mark opened at _stat); 30 ms later
// the rates file's reader meets the mark and takes it over (it says it)
async function sceneTakeover(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE });
  let est = null;
  try {
    const rf = path.join(w.adir, 'rates.json'); fs.writeFileSync(rf, '{}');
    est = make(EM, w);
    FAIL.stat.set(rf, 'EIO');
    try { est._stat(rf); } catch { }   // a reader that swallows its error (the meta's, _sigNow's): the fresh mark opened
    const m0 = est._notReadMarks && est._notReadMarks.get(rf), r0 = m0 ? m0.retryAt : null, fresh0 = !!(m0 && m0.fresh);
    await new Promise((r) => setTimeout(r, 30));   // later, inside the window
    let threw = false; try { est._readRates(rf); } catch (e) { threw = !!(e && e.notRead); }   // the reader that says it takes the mark over
    const m1 = est._notReadMarks && est._notReadMarks.get(rf);
    return { fresh0, threw, fresh1: !!(m1 && m1.fresh), moved: m1 && r0 !== null ? m1.retryAt - r0 : null };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑨ (r11852 T1): the rates file holds B's and C's rates; a fresh estimator seeds them (on the loop: read); A's first learn (300
// pairs: past a fold's first chunk, RELEARN_CHUNK_LINES) goes on after its ask under a small turn budget and LANDS IN A TURN —
// through the turn's view, whose own stat and read of the rates file (fs.promises, off the loop) fail with EIO
async function sceneView(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), [A, B, C] = [w.IDS[0][0], w.IDS[1][0], w.IDS[2][0]];
  let est = null;
  try {
    const rf = path.join(w.adir, 'rates.json'), kept = { computedAt: 1, nAnchors: 3, buckets: { sevenDay: { rate: 0.0123, impliedFullUsd: 81.3, nPairs: 3, obsDu: 0.1, obsCostUsd: 8, priorFullUsd: null } } };
    fs.writeFileSync(rf, JSON.stringify({ [B]: kept, [C]: kept }, null, 1));
    const text0 = real.readFileSync.call(fs, rf, 'utf8');
    est = make(EM, w); const ok0 = await primed(est);
    est.relearnStepLines = 16;   // A's fold goes past its first chunk at the ask: the rest, and its landing, in a turn under the turn's view
    const inView = [], pr = est._persistRates.bind(est);
    est._persistRates = (k, ...a) => { if (k === A) inView.push(!!(est._view && est._view.turn)); return pr(k, ...a); };
    N.vstat = 0; N.vread = 0; FAIL.vstat.set(rf, 'EIO'); FAIL.vread.set(rf, 'EIO');
    est.ratesFor(A);   // its seed first (on the loop: the file read, B and C seeded stale)
    const seeded = !!(est._rateCache.get(B) || {}).seeded;
    const ok1 = await learned(est, A);
    est.flushRates();
    const met = N.vstat + N.vread, textIn = real.readFileSync.call(fs, rf, 'utf8');
    let j = null; try { j = JSON.parse(textIn); } catch { j = null; }
    return { ok0, ok1, seeded, met, inView, unchanged: textIn === text0, keptOthers: !!(j && j[B] && j[C]), onlyA: !!(j && j[A] && !j[B] && !j[C]) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑩ (r11852 T3): a NEW account — no anchors file and no rates file (each «no such file»)
async function sceneAbsent(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), NEW = 'email:new@x', s0 = said.length;
  let est = null;
  try {
    const rf = path.join(w.adir, 'rates.json'); fs.rmSync(rf, { force: true });
    est = make(EM, w); const ok0 = await primed(est);
    const absent = !fs.existsSync(est._file(NEW)) && !fs.existsSync(rf);
    est.ratesFor(NEW); const ok1 = await learned(est, NEW);
    est.flushRates();
    let j = null; try { j = JSON.parse(real.readFileSync.call(fs, rf, 'utf8')); } catch { j = null; }
    return { ok0, ok1, absent, written: !!(j && j[NEW]), marks: est._notReadMarks ? est._notReadMarks.size : 0, notRead: est.notReadN || 0, said: said.length - s0 };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑪ (r11852 T3): a DAMAGED rates file (it reads, it does not parse)
async function sceneDamaged(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), C = w.IDS[2][0], s0 = said.length;
  let est = null;
  try {
    const rf = path.join(w.adir, 'rates.json'); fs.writeFileSync(rf, '{"torn": {"computedAt": 1, "buck');
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(C); const ok1 = await learned(est, C);
    est.flushRates();
    let j = null; try { j = JSON.parse(real.readFileSync.call(fs, rf, 'utf8')); } catch { j = null; }
    return { ok0, ok1, seededN: est.ratesSeeded || 0, onlyC: !!(j && Object.keys(j).length === 1 && j[C]), notRead: est.notReadN || 0, said: said.length - s0 };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑫ (r11852 T3): B learned; a record appended while B's file cannot be opened or read (EMFILE): marked; readable again, then the
// FILE changes inside the window (one more record) — the window is never aged by hand
async function sceneMoved(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0];
  let est = null;
  try {
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(B); const ok1 = await learned(est, B);
    const fp = est._file(B), n0 = est.lines(B).length;
    const rec = () => { const last = JSON.parse(real.readFileSync.call(fs, fp, 'utf8').trim().split('\n').pop()); return JSON.stringify({ ...last, ts: last.ts + 60e3, fetchedAt: last.fetchedAt + 60e3, prevFetchedAt: last.fetchedAt }) + '\n'; };
    fs.appendFileSync(fp, rec());
    FAIL.open.set(fp, 'EMFILE'); FAIL.read.set(fp, 'EMFILE');
    let threw = false; try { est.lines(B); } catch (e) { threw = !!(e && e.notRead); }
    lift();
    let heldSame = false; try { est.lines(B); } catch (e) { heldSame = !!(e && e.notRead); }   // the same signature, inside the window: held
    fs.appendFileSync(fp, rec());   // the file itself changes: its signature moves
    let lines = null; try { lines = est.lines(B); } catch { lines = null; }
    return { ok0, ok1, threw, heldSame, readAtOnce: Array.isArray(lines) && lines.length === n0 + 2, markGone: !(est._notReadMarks && est._notReadMarks.has(fp)) };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}

try {
  const M = mutantCopies('usage-not-read', REPO), src = read('src/usage-estimator.js'), F = 'src/usage-estimator.js';
  const red = (pairs, tag) => { let t = src; for (const [a, b] of pairs) t = editAnchor(t, a, b, F); return t === src ? null : require(M.write(F, t, tag)); };
  console.log('① A STAT THAT FAILS (EIO, a stand-in) — the fold throws, nothing lands or is written, the last rates are served stale');
  {
    const s = await sceneStat(EST, 211);
    ok(s.ok0 === true && s.ok1 === true && s.met >= 1 && s.landed === 0 && s.persisted === 0 && s.servedLast && s.stale,
      `B's stat failed (${s.met} times): nothing landed (${s.landed}), nothing written (${s.persisted}), the ask served B's last rates (${s.servedLast}), marked stale (${s.stale})`, s);
    const R = red([["      if (!(e && e.code === 'ENOENT')) { const sig = `error:${(e && e.code) || 'error'}`, held = this._notReadHeld(fp, sig); if (held) throw notReadError(held.code); this._notRead(identityKey, fp, e, sig); }   // B-6604: only «no such file» is absent\n", '']], 'stat-absent');
    const r = R ? await sceneStat(R, 213) : null;
    ok(!!r && r.ok1 === true && r.met >= 1 && r.landed >= 1 && r.persisted >= 1 && !r.stale && r.priorsOnly,
      `RED (the release: a failed stat read as absent) — its scene read first (B learned, its stat failed ${r ? r.met : '—'} times): rates from the PRIORS ALONE landed fresh (${r ? r.landed : '—'}) and were written (${r ? r.persisted : '—'})`, r);
  }
  console.log('② A WHOLE READ THAT FAILS (EMFILE) — nothing cached, no read inside the window, the real rates after it');
  {
    const s = await sceneWhole(EST, 217);
    ok(s.ok0 === true && s.ok1 === true && s.met === 1 && !s.cachedEmptyLen && s.inWindow === 0 && s.landedIn === 0 && !s.servedEmpty && s.settled === true && s.sync,
      `B's whole read failed (${s.met}): nothing cached; twenty asks inside the window read nothing (${s.inWindow}); nothing landed meanwhile; after the window the real rates landed (the synchronous learn's)`, s);
    const R = red([["      let buf = null;\n      try { buf = this._readAll(fp); } catch (e) {\n        if (e && e.code === 'ENOENT') { this._lastRead = { key: identityKey, sig: 'absent' }; if (this._meta) this._meta.delete(identityKey); return []; }   // gone since its stat: absent, nothing kept\n        this._notRead(identityKey, fp, e, sigOf(st));   // B-6604: NOT READ IS NEVER EMPTY — nothing enters the cache, nothing lands (throws)\n      }\n      try { const text = buf.toString('utf-8');",
      "      try { const buf = this._readAll(fp); const text = buf.toString('utf-8');"]], 'whole-empty');
    const r = R ? await sceneWhole(R, 219) : null;
    ok(!!r && r.ok1 === true && r.met >= 1 && r.cachedEmptyLen && r.servedEmpty,
      `RED (the release's catch) — its scene read first (B learned, its whole read failed): the EMPTY read was cached under the file's signature and served from the readable file (${r ? r.servedEmpty : '—'})`, r);
  }
  console.log('③ ④ THE RATES FILE THAT CANNOT BE READ (EIO) — not seeded, not written; seeded after its window');
  {
    const s = await sceneRates(EST, 223); globalThis.__rates = s;
    ok(s.ok0 === true && s.ok1 === true && s.met === 1 && !s.seededIn && s.seededAfter,
      `③ the seed's read failed (${s.met} reads, one a window): nothing seeded meanwhile; after the window the next ask seeded the kept rates`, s);
    ok(s.unchanged && s.keptOthers, `④ a landing while the rates file could not be read wrote NOTHING: the file is as it was, every identity's kept rates in it`, s);
    const R3 = red([["    let buf = null; try { buf = this._readRates(path.join(this.dir, 'rates.json')); } catch (e) { if (e && e.notRead) return; throw e; }   // B-6604: not read — not seeded; asked again after its window\n    this._seeded = true;\n",
      "    this._seeded = true;\n    let buf = null; try { buf = this._readAll(path.join(this.dir, 'rates.json')); } catch { return; }\n"]], 'seed-none');
    const r3 = R3 ? await sceneRates(R3, 227) : null;
    ok(!!r3 && r3.ok1 === true && r3.met >= 1 && !r3.seededAfter, `RED ③ (the release's seed: any failure read as none) — its scene read first (the read failed ${r3 ? r3.met : '—'} times): NEVER seeded after the window`, r3);
    const R4 = red([["        let buf = null; try { buf = this._readRates(fp); } catch (e) { if (e && e.notRead) return e; throw e; }",
      "        let buf = null; try { buf = this._readAll(fp); } catch { buf = null; }"]], 'persist-blind');
    const r4 = R4 ? await sceneRates(R4, 229) : null;
    ok(!!r4 && r4.ok1 === true && r4.met >= 1 && !r4.unchanged && !r4.keptOthers, `RED ④ (the release's persist: a failed read starts from nothing) — its scene read first (the read failed): the file was OVERWRITTEN, the other identities' kept rates gone`, r4);
  }
  console.log('⑤ A FILE THAT KEEPS FAILING — read once a window, whoever asks');
  {
    const s = await sceneMany(EST, 233);
    ok(s.ok0 === true && s.ok1 === true && s.first === 3 && s.after === 0 && s.each.length === 19,
      `twenty asks of the pool's basis while B's file cannot be opened or read: EXACTLY ${s.first} read attempts at the first (the meta's tail open, the lines' tail open and whole read), ${s.after} at the nineteen after it`, s);
    const R = red([["  _notReadHeld(fp, sig) { const m = this._notReadMarks && this._notReadMarks.get(fp); return m && !m.fresh && m.sig === sig && Date.now() < m.retryAt ? m : null; }",
      "  _notReadHeld(fp, sig) { return null; }"]], 'no-window');
    const r = R ? await sceneMany(R, 239) : null;
    ok(!!r && r.ok1 === true && r.first >= 1 && r.each.every((n) => n >= 1), `RED (no window) — its scene read first (the reads failed at the first ask: ${r ? r.first : '—'}): a read at EVERY ask (${r ? r.reads : '—'} in all)`, r);
    globalThis.__many = s;
  }
  console.log('⑥ SAID ONCE A FILE: the identity\'s key and the code, never a path');
  {
    const lines = said.filter((s) => s.includes('email:b@x')), rates = said.filter((s) => s.includes('the rates file'));
    ok(lines.length >= 1 && lines.every((s) => /\((EIO|EMFILE)\)/.test(s) && !s.includes(path.sep + 'usage-anchors')) && rates.length >= 1 && rates.every((s) => !s.includes('rates.json')),
      `the not-read lines name the identity by its key with the code (${lines.length}) and the rates file by that name (${rates.length}) — no path`, { lines: lines.slice(0, 2), rates: rates.slice(0, 1) });
    const m = globalThis.__many || {}, r3 = globalThis.__rates || {};
    ok(Array.isArray(m.said) && m.said.length === 1 && m.again >= 1 && /the anchors of email:b@x could not be read \(EMFILE\)/.test(m.said[0]),
      `SAID EXACTLY ONCE: B's file failing over two windows (read again after the first: ${m.again}) — one line (${m.said ? m.said.length : '—'})`, m.said);
    ok(Array.isArray(r3.said) && r3.said.length === 1 && /the rates file could not be read \(EIO\)/.test(r3.said[0]), `SAID EXACTLY ONCE: the rates file failing at the seed and at a persist — one line (${r3.said ? r3.said.length : '—'})`, r3.said);
  }
  console.log('⑦ F2 — THE SMALL COST PRIME MEETS A FILE NOT READ: it lands (failed), said once an epoch');
  {
    const s = await scenePrime(EST, 241);
    ok(s.threw && s.met === 1 && s.done && s.primed && s.failed && s.said.length === 1 && /the first cost sweep stopped \(reading anchor file \d+ of \d+ threw: not read \(EMFILE\)\)/.test(s.said[0]),
      `B's mark stood (its read failed: ${s.met}); the prime LANDED (failed: master's road for the epoch, never pending), said once over two asks`, s);
    const R = red([["    if (small) {\n      const groups = []; let k = 0;\n      try { while (k < files.length) { const g = groupOf(files[k++]); if (g) groups.push(g); } } catch (e) { stopped(e, `reading anchor file ${k} of ${files.length}`); return; }\n      finish(groups, () => { }); return;\n    }\n",
      "    if (small) { const groups = []; for (const f of files) { const g = groupOf(f); if (g) groups.push(g); } finish(groups, () => { }); return; }\n"]], 'prime-small-uncaught');
    const r = R ? await scenePrime(R, 243) : null;
    ok(!!r && r.threw && r.met === 1 && !r.done && !r.primed && r.said.length === 0, `RED (the small path with no catch) — its scene read first (B's mark stood: ${r ? r.met : '—'}): the epoch NEVER primed (pending for good) and NEVER said`, r);
  }
  console.log('⑧ F3 — A STAT THAT FAILS (EIO): no stat inside its window, whoever asks; one at its end');
  {
    const s = await sceneStatWindow(EST, 247);
    ok(s.ok0 === true && s.ok1 === true && s.first === 1 && s.inWindow === 0 && s.each.length === 20 && s.atEnd === 1,
      `B's stat failed at the first ask (${s.first}): twenty asks inside its window statted it ${s.inWindow} times; ONE stat at the window's end (${s.atEnd})`, s);
    ok(s.said.length === 1, `…said once over the two windows (${s.said.length})`, s.said);
    const R = red([["    const m = this._notReadMarks && this._notReadMarks.get(fp); if (m && m.sig.startsWith('error:') && Date.now() < m.retryAt) throw notReadError(m.code);\n",
      "    const m = this._notReadMarks && this._notReadMarks.get(fp);\n"]], 'stat-every-ask');
    const r = R ? await sceneStatWindow(R, 251) : null;
    ok(!!r && r.ok1 === true && r.first >= 1 && r.each.every((n) => n >= 1), `RED (the stat before the window) — its scene read first (the stat failed: ${r ? r.first : '—'}): a stat at EVERY ask (${r ? r.inWindow : '—'} over twenty)`, r);
  }
  console.log('⑧b F3 ON THE RATES FILE (主开发 r11886 (4)) — the seed and a persist under a failing stat (EIO): no stat inside the window, one at its end');
  {
    const s = await sceneRatesStatWindow(EST, 263);
    ok(s.ok0 === true && s.first === 1 && s.inWindow === 0 && s.each.length === 20 && s.atEnd === 1 && !s.seeded && s.unchanged && s.said.length === 1,
      `the rates file's stat failed at the first ask (${s.first}): twenty asks inside its window (the seed and a persist each) statted it ${s.inWindow} times; ONE stat at the window's end (${s.atEnd}); never seeded meanwhile (${s.seeded}), nothing written (${s.unchanged}), said once (${s.said.length})`, s);
    const R = red([["    const m = this._notReadMarks && this._notReadMarks.get(fp); if (m && m.sig.startsWith('error:') && Date.now() < m.retryAt) throw notReadError(m.code);\n",
      "    const m = this._notReadMarks && this._notReadMarks.get(fp);\n"]], 'rates-stat-every-ask');
    const r = R ? await sceneRatesStatWindow(R, 269) : null;
    ok(!!r && r.first >= 1 && r.each.every((n) => n >= 1), `RED (the stat before the window) — its scene read first (the rates file's stat failed: ${r ? r.first : '—'}): a stat at EVERY ask (${r ? r.inWindow : '—'} over twenty)`, r);
  }
  console.log('⑧c A FRESH MARK TAKEN OVER KEEPS ITS END (主开发 r11886 (2)) — the window never restarts at the takeover');
  {
    const s = await sceneTakeover(EST, 271);
    ok(s.fresh0 && s.threw && !s.fresh1 && s.moved === 0, `the fresh mark (opened at the failed stat: ${s.fresh0}) taken over 30 ms later by the reader that says it (not read: ${s.threw}; fresh after: ${s.fresh1}) — its end moved ${s.moved} ms`, s);
    const R = red([['const retryAt = was && was.fresh ? was.retryAt : Date.now() +', 'const retryAt = Date.now() +']], 'takeover-restarts');
    const r = R ? await sceneTakeover(R, 277) : null;
    ok(!!r && r.fresh0 && r.threw && r.moved >= 25, `RED (the release's takeover: retryAt from the takeover) — its scene read first (the fresh mark opened: ${r ? r.fresh0 : '—'}): the window's end moved ${r ? r.moved : '—'} ms — it restarted`, r);
  }
  console.log('⑨ T1 — THE ROAD PRODUCTION TAKES: a landing in a relearn turn whose view could not read the rates file');
  {
    const s = await sceneView(EST, 257);
    ok(s.ok0 === true && s.ok1 === true && s.seeded && s.met >= 1 && s.inView.length >= 1 && s.inView.every(Boolean) && s.unchanged && s.keptOthers,
      `A's first learn landed in a TURN (its persist under the turn's view: ${JSON.stringify(s.inView)}), the view's reads of the rates file failed (${s.met}): NOTHING written, every identity's rates kept`, s);
    const R = red([["      if (!bad) { const ms = this.viewReadMs || VIEW_READ_MS; try { rst = await answered(fsp.stat(rf), ms); whole = await answered(fsp.readFile(rf), ms); } catch (err) { rst = null; whole = null; bad = !(err && err.code === 'ENOENT');",
      "      if (!bad) { const ms = this.viewReadMs || VIEW_READ_MS; try { rst = await answered(fsp.stat(rf), ms); whole = await answered(fsp.readFile(rf), ms); } catch (err) { rst = null; whole = null; bad = false;"],
      ["let rst = null, whole = null, bad = false; const ms = this.viewReadMs || VIEW_READ_MS; try { rst = await answered(fsp.stat(rf), ms); whole = await answered(fsp.readFile(rf), ms); } catch (err) { rst = null; whole = null; bad = !(err && err.code === 'ENOENT');",
      "let rst = null, whole = null, bad = false; const ms = this.viewReadMs || VIEW_READ_MS; try { rst = await answered(fsp.stat(rf), ms); whole = await answered(fsp.readFile(rf), ms); } catch (err) { rst = null; whole = null; bad = false;"]], 'view-absent');
    const r = R ? await sceneView(R, 263) : null;
    ok(!!r && r.ok1 === true && r.met >= 1 && r.inView.some(Boolean) && !r.unchanged && r.onlyA, `RED (the views' failed read taken for «no such file») — its scene read first (a landing in a turn, the view's reads failed: ${r ? r.met : '—'}): the file REWRITTEN holding one identity`, r);
  }
  console.log('⑩ ⑪ ⑫ T3 — AS AT THE BASE: absent is absent, a damaged file reads as empty, a moved signature reads at once');
  {
    const a = await sceneAbsent(EST, 269);
    ok(a.ok0 === true && a.absent && a.ok1 === true && a.written && a.marks === 0 && a.notRead === 0 && a.said === 0, `⑩ a NEW account (no anchors file, no rates file — «no such file» each): its first learn landed and the rates file was written; nothing marked, nothing said`, a);
    const d = await sceneDamaged(EST, 271);
    ok(d.ok0 === true && d.ok1 === true && d.seededN === 0 && d.onlyC && d.notRead === 0 && d.said === 0, `⑪ a DAMAGED rates file (it reads, it does not parse): read as empty — nothing seeded, written anew holding the one identity; not a «not read»`, d);
    const v = await sceneMoved(EST, 277);
    ok(v.ok0 === true && v.ok1 === true && v.threw && v.heldSame && v.readAtOnce && v.markGone, `⑫ inside the window the same signature is held, and the FILE CHANGED (its signature moved) is read AT ONCE — the window never aged by hand`, v);
  }
} finally { RRm.stat = real.stat; fs.openSync = real.openSync; fs.readFileSync = real.readFileSync; fs.promises.stat = real.pstat; fs.promises.readFile = real.preadFile; console.warn = real.warn; }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
