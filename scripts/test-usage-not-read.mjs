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
//   ③ the rates file failing at the seed — not seeded; after its window it seeds — RED: never seeded
//   ④ the rates file failing at a persist — the file is not written — RED: overwritten with the one identity
//   ⑤ a file failing for many asks — its reads bounded by the window — RED: a read at every ask
//   ⑥ the line said once a file: the identity's key and the code, never a path under the data folder
// Each red reads its scene first (the stand-in met, the identity learned) before its harm.
// Run: node scripts/test-usage-not-read.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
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
const real = { stat: RRm.stat, openSync: fs.openSync, readFileSync: fs.readFileSync, warn: console.warn };
const FAIL = { stat: new Map(), open: new Map(), read: new Map() }, N = { stat: 0, open: 0, read: 0 };
const boom = (code) => Object.assign(new Error(`${code}: a stand-in failure`), { code });
RRm.stat = function (p, ...a) { if (FAIL.stat.has(p)) { N.stat++; throw boom(FAIL.stat.get(p)); } return real.stat.call(this, p, ...a); };
fs.openSync = function (p, ...a) { if (typeof p === 'string' && FAIL.open.has(p)) { N.open++; throw boom(FAIL.open.get(p)); } return real.openSync.call(this, p, ...a); };
fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && FAIL.read.has(p)) { N.read++; throw boom(FAIL.read.get(p)); } return real.readFileSync.call(this, p, ...a); };
const said = [];
console.warn = (...a) => { const s = a.map(String).join(' '); if (/could not be read/.test(s)) said.push(s); else real.warn(...a); };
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
  const w = world(REPO, { seed, ...SHAPE }), [A, B, C] = [w.IDS[0][0], w.IDS[1][0], w.IDS[2][0]];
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
    return { ok0, ok1, met, seededIn, seededAfter, unchanged: textIn === text0, keptOthers: (() => { try { const j = JSON.parse(textIn); return !!(j[A] && j[B]); } catch { return false; } })() };
  } finally { lift(); if (est) est.close(); rmWorld(w); }
}
// ⑤: B learned (its meta kept), then one record appended (its meta must read the tail) while its file cannot be opened or read
async function sceneMany(EM, seed) {
  const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0];
  let est = null;
  try {
    est = make(EM, w); const ok0 = await primed(est);
    est.ratesFor(B); const ok1 = await learned(est, B);
    const fp = est._file(B), last = JSON.parse(real.readFileSync.call(fs, fp, 'utf8').trim().split('\n').pop());
    fs.appendFileSync(fp, JSON.stringify({ ...last, ts: last.ts + 60e3, fetchedAt: last.fetchedAt + 60e3, prevFetchedAt: last.fetchedAt }) + '\n');
    N.open = 0; N.read = 0; FAIL.open.set(fp, 'EMFILE'); FAIL.read.set(fp, 'EMFILE');
    for (let k = 0; k < 20; k++) est.basisRaw(['sub-b']);   // twenty asks of the pool's basis: each wants B's meta
    const reads = N.open + N.read;
    return { ok0, ok1, reads, met: reads > 0 };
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
    const s = await sceneRates(EST, 223);
    ok(s.ok0 === true && s.ok1 === true && s.met >= 1 && !s.seededIn && s.seededAfter,
      `③ the seed's read failed (${s.met} reads, one a window): nothing seeded meanwhile; after the window the next ask seeded the kept rates`, s);
    ok(s.unchanged && s.keptOthers, `④ a landing while the rates file could not be read wrote NOTHING: the file is as it was, every identity's kept rates in it`, s);
    const R3 = red([["    let buf = null; try { buf = this._readRates(path.join(this.dir, 'rates.json')); } catch (e) { if (e && e.notRead) return; throw e; }   // B-6604: not read — not seeded; asked again after its window\n    this._seeded = true;\n",
      "    this._seeded = true;\n    let buf = null; try { buf = this._readAll(path.join(this.dir, 'rates.json')); } catch { return; }\n"]], 'seed-none');
    const r3 = R3 ? await sceneRates(R3, 227) : null;
    ok(!!r3 && r3.ok1 === true && r3.met >= 1 && !r3.seededAfter, `RED ③ (the release's seed: any failure read as none) — its scene read first (the read failed ${r3 ? r3.met : '—'} times): NEVER seeded after the window`, r3);
    const R4 = red([["        let buf = null; try { buf = this._readRates(fp); } catch (e) { if (e && e.notRead) return; throw e; }",
      "        let buf = null; try { buf = this._readAll(fp); } catch { buf = null; }"]], 'persist-blind');
    const r4 = R4 ? await sceneRates(R4, 229) : null;
    ok(!!r4 && r4.ok1 === true && r4.met >= 1 && !r4.unchanged && !r4.keptOthers, `RED ④ (the release's persist: a failed read starts from nothing) — its scene read first (the read failed): the file was OVERWRITTEN, the other identities' kept rates gone`, r4);
  }
  console.log('⑤ A FILE THAT KEEPS FAILING — read once a window, whoever asks');
  {
    const s = await sceneMany(EST, 233);
    ok(s.ok0 === true && s.ok1 === true && s.met && s.reads <= 3, `twenty asks of the pool's basis while B's file cannot be opened or read: ${s.reads} read attempts (its first ask's tail, open and whole read), none after`, s);
    const R = red([["  _notReadHeld(fp, sig) { const m = this._notReadMarks && this._notReadMarks.get(fp); return m && m.sig === sig && Date.now() < m.retryAt ? m : null; }",
      "  _notReadHeld(fp, sig) { return null; }"]], 'no-window');
    const r = R ? await sceneMany(R, 239) : null;
    ok(!!r && r.ok1 === true && r.met && r.reads >= 20, `RED (no window) — its scene read first (the reads failed): a read at every ask (${r ? r.reads : '—'})`, r);
  }
  console.log('⑥ SAID ONCE A FILE: the identity\'s key and the code, never a path');
  {
    const lines = said.filter((s) => s.includes('email:b@x')), rates = said.filter((s) => s.includes('the rates file'));
    ok(lines.length >= 1 && lines.every((s) => /\((EIO|EMFILE)\)/.test(s) && !s.includes(path.sep + 'usage-anchors')) && rates.length >= 1 && rates.every((s) => !s.includes('rates.json')),
      `the not-read lines name the identity by its key with the code (${lines.length}) and the rates file by that name (${rates.length}) — no path`, { lines: lines.slice(0, 2), rates: rates.slice(0, 1) });
  }
} finally { RRm.stat = real.stat; fs.openSync = real.openSync; fs.readFileSync = real.readFileSync; console.warn = real.warn; }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
