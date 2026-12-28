#!/usr/bin/env node
// A RELEARN HOLDS THE LOOP A SLICE A TURN — after ONE whole walk of its identity's lines (lane usage-relearn-stepped, 2026-11-11 —
// on commit B usage-ledger-walk; THE BOUND, round 2 MUST 4, measured by 主开发's panel: the walk before the first slice + a cold
// file's whole read 6.7–8.5 ms at 11 286 lines, 37–62 ms at 200 000, 256–333 ms at 700 000; past the 128 MB live cap a handler
// asking every identity re-reads the evicted ones whole, 1.3 s at 27 × 20 000; commit B more in every cell:
// the owner's bench, a relearn tick of 0 ledger rows still held the loop 0.69 s; the largest identity, 11 286 anchor pairs,
// 106 ms in ONE ratesFor). src/usage-estimator.js: extractPairs is ONE generator (_extractPairsSteps) driven whole or
// RELEARN_STEP_LINES lines a turn; ratesFor serves the rates it has while ONE fold an identity runs (none yet ⇒ «still
// learning»: null), judged after every turn (the memo's epoch, the identity's lines — a move abandons it, the next ask folds
// again), the fit (_fitRates) at the end, the rates swapped in. Pins:
//   §1 THE SLICE — at most RELEARN_STEP_LINES pairs a turn, the first slice inside the ask, the fold lands later; RED: the
//      slice back at Infinity (commit B's one synchronous fold)
//   §2 EQUALITY — the stepped fold's rates EQUAL the synchronous learnRates bit for bit: 32 synthetic seeds (taints, scoped
//      buckets, class splits, absent counts) at three slice sizes, and real worlds through the estimator
//   §3 ONE EPOCH — a pricing edit / a rewritten ledger / new anchor lines mid-fold ⇒ abandoned, the next ask folds again, the
//      landed rates the synchronous fold's of the NEW epoch / lines
//   §4 ONE FOLD — asks while a fold runs join it (each pair costed once)
//   §5 THE CACHED RATES MEANWHILE — every estimate and every pool verdict inside a fold equals one on the cached rates; the
//      first learn of an identity with none ⇒ «still learning» (no estimate) until it lands
//   §6 THE ROADS — the boot migration's synchronous learnNow is ratesFor's only other learner; the fold map holds ≤ 1 an identity
//   ROUND 2 (主开发 23:07Z): §7 THE TAIL READ ONLY ON PROVEN BYTES (the six rewrite scenes + a read between + another file
//   taking the inode: the cached lines = a fresh read; a plain append reads its tail only) · §8 THE ESTIMATES GO WHEN NEWER
//   RATES LAND (a restart, a sweep behind a large identity: the first pass after the landing = commit B's) · §9 A FOLD IS
//   ABANDONED ONLY WHEN ITS OWN INPUTS MOVED (a device's push between every two turns: 0 abandoned, the rates land; a real
//   anchor append abandons once) · §10 THE REAL SCHEDULER (a loop pass between every two turns, counted) · §11 THE RATES
//   MEANWHILE = commit B's at the instant before the move, the landed = B's after it · §12 a fold that throws (said once, a
//   backoff), an estimator let go (folds and writes nothing; rates.json keeps the newest learning), the smallest first
//   ROUNDS 3–4 live in test-usage-relearn-cap (§13–§21). ROUND 3 (主开发 01:32Z): §13 A FOLD OWNS WHAT IT FOLDS — past the line cache's live cap (scaled: the same rule at a
//   lower cap) every identity lands, read whole once, no read after the landing, ONE fold's uncached lines at a time ·
//   §14 the dirty mark · §15 a late row mid-fold · §16 the fast path's signature · §17 a repaired file retries at once ·
//   §18 a filesystem with no birth time (the proof windows carry the tail decision)
//   ROUND 4 (主开发 05:21Z): §19 NO DECISION ON A MIXED BASIS (a cold boot reads every member raw until all can be estimated;
//   a restart seeds the last rates from rates.json) · §20 the pins that bite (an uncached identity's rates = a synchronous
//   fold's; the 4 MB stop; one fold holds uncached lines — driven by an eviction mid-fold) · §21 the basis bounded (round 4b:
//   a member whose fold throws, whose file keeps changing or whose meta is starved holds its pool raw ≤ 60 s, said by name)
//   THE VIEW (主开发 r11467 (3)): §13 the relearn turn reads through its view · §14 its follow (r11615): an invalidation after the
//   view's read leaves the landing stale (M1); a view's bytes and stat of one moment (M2); a grown file's stat only waits (S1); a
//   view that failed reads nothing (S2); a lone file past the cold budget read whole (S4) — each with its red; the second follow
//   (r11678): absent is «no such file» only, any other failure of a view's read is no view (E1); a torn read waits (E2)
// Run: node scripts/test-usage-relearn-stepped.mjs (~4 s, no network; RLS_SIZES=full adds §9's 200 000 / 700 000-line rows)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
import { rmWorld, DAY, NOW, world, near, same, tick, EST, STEP, stepper, counting, syncTurnView } from './usage-relearn-world.mjs'; // the world and its helpers (shared with test-usage-relearn-cap)
import { verdictOf, gateOf } from './lib/check.mjs';
console.log('§1 THE SLICE — at most ' + STEP + ' pairs a turn; the first slice inside the ask; the fold lands later');
{
  const w = world(REPO, { seed: 51, rows: 2000, pairs: [7000, 300, 120, 400], steps: [2, 30, 60, 20] });
  const S = stepper(w.est);
  w.est.ratesFor('email:a@x'); while (S.q.length) S.turn(); // the prime + the first learn (stepped too) landed
  const pairs = counting(w.est);
  w.est.invalidate('email:a@x');
  const cached = w.est._rateCache.get('email:a@x').rates;
  let calls = pairs(); const first = w.est.ratesFor('email:a@x'); const inAsk = pairs() - calls;
  const perTurn = []; while (S.q.length) { calls = pairs(); S.turn(); perTurn.push(pairs() - calls); }
  const landed = w.est._rateCache.get('email:a@x'), lines = w.est.lines('email:a@x');
  const sync = EST.learnRates(lines, { priors: w.est.priorsFor('email:a@x'), costFn: w.est._costFn(w.est.accountIdsFor('email:a@x')) });
  ok(first === cached && inAsk <= STEP && perTurn.length >= 3 && gateOf(perTurn.every((n) => n <= STEP)) && gateOf(landed) && !landed.stale && verdictOf(same(landed.rates, sync)),
    `THE SLICE (a slice a turn, after ONE walk of the identity's lines before the first — the bound, measured by 主开发's panel: 6.7–8.5 ms at 11 286 lines, 37–62 ms at 200 000, 256–333 ms at 700 000): a relearn of ${lines.length} anchor lines — the ask folded ${inAsk} pairs and answered the CACHED rates; ${perTurn.length} more turns of ${perTurn.join(' / ')} pairs (each ≤ ${STEP}); the landed rates are the synchronous fold's, bit for bit`, { inAsk, perTurn });
  rmWorld(w);
}
{
  // RED: the slice back at Infinity — commit B's road: ONE synchronous fold of every pair inside the ask
  const M = mutantCopies('usage-relearn-stepped', REPO), src = read('src/usage-estimator.js');
  const from = 'const RELEARN_STEP_LINES = 2000;';
  ok(verdictOf(src.includes(from)), 'the slice patch site exists');
  const EM = require(M.write('src/usage-estimator.js', editAnchor(src, from, 'const RELEARN_STEP_LINES = Infinity;', "src/usage-estimator.js"), 'one-fold'));
  const w = world(REPO, { seed: 51, rows: 2000, pairs: [7000, 300, 120, 400], steps: [2, 30, 60, 20] });
  const est = new EM.UsageEstimator({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 });
  est.ratesFor('email:a@x'); const pairs = counting(est); est.invalidate('email:a@x');
  const c0 = pairs(); est.ratesFor('email:a@x'); const inAsk = pairs() - c0;
  ok(inAsk > STEP * 3, `RED: the slice at Infinity (commit B) ⇒ ONE ask folds ${inAsk} pairs synchronously (the owner's largest: 11 286 pairs, 106 ms)`, inAsk);
  rmWorld(w);
}

{
  // ONE BUDGET A TURN: an anchor sweep's invalidation makes EVERY identity stale and the next GET asks them all in ONE handler —
  // together they fold at most one slice (RELEARN_STEP_LINES pairs) in that turn; the rest folds on the next turns
  const run = (EM) => {
    const w = world(REPO, { seed: 59, rows: 2000, pairs: [3000, 2500, 2000, 2500], steps: [2, 3, 4, 3] });
    const est = EM ? new EM.UsageEstimator({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }) : w.est;
    const S = stepper(est); for (const [key] of w.IDS) est.ratesFor(key); while (S.q.length) S.turn();
    const pairs = counting(est); for (const [key] of w.IDS) est.invalidate(key);
    const c0 = pairs(); for (const [key] of w.IDS) est.ratesFor(key); const inHandler = pairs() - c0; // the GET: every identity, one handler
    const perTurn = []; while (S.q.length) { const c = pairs(); S.turn(); perTurn.push(pairs() - c); }
    const landed = w.IDS.every(([key]) => { const c = est._rateCache.get(key); return c && !c.stale; });
    rmWorld(w);
    return { inHandler, perTurn, landed };
  };
  const fx = run(null);
  ok(fx.inHandler <= STEP && gateOf(fx.perTurn.every((n) => n <= STEP)) && verdictOf(fx.landed), `ONE BUDGET A TURN: every identity stale (an anchor sweep's invalidation), one handler asks all four (10 000 pairs) — it folds ${fx.inHandler} pairs (≤ ${STEP}) and answers the cached rates; the rest folds ${fx.perTurn.length} later turns of ≤ ${STEP} (${fx.perTurn.join(' / ')}), all four land`, fx);
  const M = mutantCopies('usage-relearn-stepped-turn', REPO), src = read('src/usage-estimator.js'), from = '    if (this._turnLeft === undefined) this._turnLeft = step;';
  const EM = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, '    this._turnLeft = step;', "src/usage-estimator.js"), 'budget-an-ask')) : null;
  const rd = EM ? run(EM) : null;
  ok(!!rd && rd.inHandler > STEP * 2, `RED: a budget an ASK instead of a turn ⇒ the one handler folds ${rd && rd.inHandler} pairs (a slice an identity — the owner's 27 after a sweep: ≈ 0.3 s)`, rd);
}
console.log('§2 EQUALITY — the stepped fold IS the synchronous learnRates, bit for bit');
{
  // 32 synthetic seeds: anchors with absent counts, anomalous decreases (the taint and its bounce-back), uncorroborated jumps,
  // window rolls, scoped buckets, class-split costs — a deterministic costFn — at three slice sizes
  const synth = (seed) => {
    let s = seed * 7919 + 1; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    const n = 1500 + Math.floor(r() * 3500), out = []; let prev = null, u5 = 0.1, u7 = 0.1, uf = 0.05, t = NOW - 30 * DAY;
    for (let k = 0; k < n; k++) {
      t += 60e3 + Math.floor(r() * 600e3);
      const roll5 = r() < 0.05, roll7 = r() < 0.01;
      if (roll5) u5 = 0; if (roll7) { u7 = 0; uf = 0; }
      u5 = Math.min(0.999, Math.max(0, u5 + (r() < 0.04 ? -0.05 : r() * 0.03) + (r() < 0.02 ? 0.12 : 0)));
      u7 = Math.min(0.999, u7 + r() * 0.004); uf = Math.min(0.999, uf + r() * 0.003);
      const buckets = { fiveHour: { u: u5, resetsAt: Math.floor(t / 1000) + 3600 * (roll5 ? 5 : 3) }, sevenDay: { u: u7, resetsAt: Math.floor(t / 1000) + 86400 * 3 },
        scopedWeekly: r() < 0.7 ? [{ name: 'Fable', u: uf, resetsAt: Math.floor(t / 1000) + 86400 * 3, asOf: r() < 0.2 && prev ? prev.fetchedAt : t }] : [] };
      const rec = { fetchedAt: t, source: r() < 0.97 ? 'statusline' : 'cli-panel', accountId: 'sub-a', buckets, prevFetchedAt: prev ? prev.fetchedAt : null,
        costSince: prev ? { total: Math.round(r() * 300) / 100, byFamily: { fable: 0.1, opus: 0.2, sonnet: 0, haiku: 0, other: 0 }, byClass: r() < 0.5 ? { cw: 0.1, cr: 0.05, other: 0.1 } : undefined } : null, ...(r() < 0.01 ? { dark: ['H1'] } : {}) };
      out.push(rec); prev = rec;
    }
    const costFn = (a, b) => { const x = Math.sin(a / 1e7) * 0.5 + 0.6, y = (b - a) / 3.6e6; return { total: Math.round(x * y * 1e6) / 1e6, byFamily: { fable: x * 0.1, opus: x * y * 0.7, sonnet: 0, haiku: 0, other: 0 }, byClass: { cw: x * y * 0.2, cr: x * y * 0.1, other: x * y * 0.4 } }; };
    return { lines: out, costFn };
  };
  const priors = { fiveHour: 1 / 139, sevenDay: 1 / 1500, 'scoped:fable': 1 / 900 };
  let seeds = 0, eq = 0, bad = null;
  for (let seed = 1; seed <= 32; seed++) {
    const { lines, costFn } = synth(seed), sync = EST.learnRates(lines, { priors, costFn });
    for (const step of [1, 700, STEP]) {
      const g = EST._extractPairsSteps(lines, { costFn }, step); let r; while (!(r = g.next()).done);
      const stepped = EST._fitRates(r.value, priors);
      seeds++; if (same(stepped, sync)) eq++; else bad = bad || { seed, step };
    }
  }
  ok(eq === seeds && seeds === 96, `EQUALITY: 32 synthetic seeds × three slices (1 line, 700, ${STEP}) — ${eq} of ${seeds} folds equal the synchronous learnRates bit for bit (taints, bounce-backs, jumps, rolls, scoped, class splits)`, bad);
}
{
  // through the estimator, on real worlds: the stepped relearn's landed rates = learnRates over the same lines and costs
  let n = 0, eq = 0;
  for (const seed of [52, 53, 54]) {
    const w = world(REPO, { seed, rows: 3000, pairs: [4500, 300, 120, 2600], steps: [3, 30, 60, 5] }), S = stepper(w.est);
    for (const [key] of w.IDS) { w.est.ratesFor(key); while (S.q.length) S.turn(); }
    for (const [key] of w.IDS) {
      w.est.invalidate(key); w.est.ratesFor(key); while (S.q.length) S.turn();
      const sync = EST.learnRates(w.est.lines(key), { priors: w.est.priorsFor(key), costFn: w.est._costFn(w.est.accountIdsFor(key)) });
      n++; if (same(w.est._rateCache.get(key).rates, sync)) eq++;
    }
    rmWorld(w);
  }
  ok(eq === n && n === 12, `EQUALITY through the estimator: 3 worlds × 4 identities (up to 4 500 lines: stepped) — ${eq} of ${n} landed rates equal the synchronous learnRates over the same lines and the same costs`);
}

console.log('§3 ONE EPOCH — a fold is of one price table, one ledger, one set of lines');
{
  const scene = async (mover, EM = null) => {
    const w = world(REPO, { seed: 55, rows: 2000, pairs: [4500, 300, 120, 400], steps: [2, 30, 60, 20] });
    if (EM) { const e2 = new EM.UsageEstimator({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }); w.est = e2; }
    const S = stepper(w.est); w.est.ratesFor('email:a@x'); while (S.q.length) S.turn(); // the first learn landed
    w.est.invalidate('email:a@x'); w.est.ratesFor('email:a@x'); S.turn(); // the relearn's fold is in flight
    if (mover === 'pricing') w.uh.setPricing({ accounts: { 'sub-a': { discount: 0.25 } } });
    else if (mover === 'rebuild') w.uh._swapCache({ ...w.uh._evCache });
    else { const f = path.join(w.adir, 'anchors-' + w.UA.anchorSlug('email:a@x') + '.ndjson'); const ls = fs.readFileSync(f, 'utf8').trim().split('\n'); const last = JSON.parse(ls[ls.length - 1]); const rec = { ...last, fetchedAt: last.fetchedAt + 60e3, ts: last.ts + 60e3, prevFetchedAt: last.fetchedAt }; fs.appendFileSync(f, JSON.stringify(rec) + '\n'); if (mover !== 'lines-quiet') w.est.invalidate('email:a@x'); }
    const ab0 = w.est.foldsAbandoned || 0;
    while (S.q.length) S.turn();
    const abandoned = (w.est.foldsAbandoned || 0) - ab0, c = w.est._rateCache.get('email:a@x');
    for (let k = 0; k < 3 && w.uh.ledgerLoading(); k++) await tick();
    w.est.ratesFor('email:a@x'); while (S.q.length) S.turn(); // the next ask folds again, under the new epoch / lines
    for (let k = 0; k < 400 && w.uh.ledgerLoading(); k++) { await tick(); w.est.ratesFor('email:a@x'); while (S.q.length) S.turn(); }
    const landed = w.est._rateCache.get('email:a@x'), lines = w.est.lines('email:a@x');
    const sync = EST.learnRates(lines, { priors: w.est.priorsFor('email:a@x'), costFn: w.est._costFn(w.est.accountIdsFor('email:a@x')) });
    rmWorld(w);
    return { mover, abandoned, staleMeanwhile: !!(c && c.stale), equal: !!landed && !landed.stale && same(landed.rates, sync) };
  };
  const res = []; for (const m of ['pricing', 'rebuild', 'lines', 'lines-quiet']) res.push(await scene(m)); // lines-quiet: the anchor file grew, no invalidate — the judge sees it by the file itself (round 2, MUST 3)
  const M = mutantCopies('usage-relearn-stepped-epoch', REPO), src = read('src/usage-estimator.js'), from = '        if (f.chunks && f.moved()) {';
  const blind = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, '        if (false) {', "src/usage-estimator.js"), 'fold-blind')) : null;
  const red = []; if (blind) for (const m of ['pricing', 'lines-quiet']) red.push(await scene(m, blind));
  ok(verdictOf(res.every((x) => x.abandoned === 1 && x.equal)), `ONE EPOCH: a pricing edit / a rebuilt ledger / new anchor lines mid-fold ⇒ the fold ABANDONED at its next turn (${res.map((x) => x.abandoned).join(' / ')}), the next ask folded again, and the landed rates equal the synchronous fold of the NEW price table / ledger / lines`, res);
  ok(!!blind && verdictOf(red.every((x) => !x.equal)), `RED: a fold blind to its epoch and lines (the turn's judge removed) ⇒ it lands a fold over two price tables / the old line set as fresh (an append with an invalidate heals at the next ask: the landing is stale): ${red.map((x) => `${x.mover} equal=${x.equal}`).join(', ')}`, red);
}

console.log('§4 ONE FOLD — asks while it runs join it');
{
  const w = world(REPO, { seed: 56, rows: 2000, pairs: [6000, 300, 120, 400], steps: [2, 30, 60, 20] });
  const S = stepper(w.est); w.est.ratesFor('email:a@x'); while (S.q.length) S.turn(); const pairs = counting(w.est);
  w.est.invalidate('email:a@x'); const f0 = w.est.foldsStarted || 0, c0 = pairs();
  for (let k = 0; k < 5; k++) { w.est.ratesFor('email:a@x'); S.turn(); }
  while (S.q.length) S.turn();
  const started = (w.est.foldsStarted || 0) - f0, costed = pairs() - c0, n = w.est.lines('email:a@x').filter((l) => l.prevFetchedAt).length;
  {
    const M = mutantCopies('usage-relearn-stepped-join', REPO), src = read('src/usage-estimator.js'), from = '    if (run && !run.done && run.loading === loading) {';
    const EM = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, '    if (false) {', "src/usage-estimator.js"), 'no-join')) : null;
    const w2 = world(REPO, { seed: 56, rows: 2000, pairs: [6000, 300, 120, 400], steps: [2, 30, 60, 20] });
    const e2 = EM ? new EM.UsageEstimator({ anchorsDir: w2.adir, usageHistory: w2.uh, resolveIdentity: w2.est.resolveIdentity, lagS: 20 }) : null;
    let st2 = 0; if (e2) { const S2 = stepper(e2); e2.ratesFor('email:a@x'); while (S2.q.length) S2.turn(); e2.invalidate('email:a@x'); const g0 = e2.foldsStarted || 0; for (let k = 0; k < 5; k++) { e2.ratesFor('email:a@x'); S2.turn(); } while (S2.q.length) S2.turn(); st2 = (e2.foldsStarted || 0) - g0; }
    fs.rmSync(w2.data, { recursive: true, force: true });
    ok(!!EM && st2 >= 5, `RED: the join removed ⇒ five asks start ${st2} folds (each re-costing every pair)`, st2);
  }
  ok(started === 1 && costed <= n && w.est._folds.size === 0, `ONE FOLD: five asks while a relearn ran ⇒ ${started} fold, ${costed} pair costs for ${n} pairs (each once), the fold map empty after it landed`, { started, costed, n });
  rmWorld(w);
}

console.log('§5 THE CACHED RATES MEANWHILE — every estimate and pool verdict inside a fold is the cached rates\'');
{
  const AP = require('../src/account-pool-auto.js'), { overlayCache } = EST;
  const w = world(REPO, { seed: 57, rows: 2000, pairs: [6500, 2400, 120, 2200], steps: [2, 3, 60, 4] }), S = stepper(w.est);
  for (const [key] of w.IDS) { w.est.ratesFor(key); while (S.q.length) S.turn(); }
  const frozen = new Map(w.IDS.map(([key]) => [key, w.est._rateCache.get(key).rates]));
  const twin = new (w.est.constructor)({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 });
  twin.ratesFor = (key) => frozen.get(key) || null; twin._primePairs = () => { };
  const members = ['sub-a', 'sub-b', 'sub-c', 'sub-d'];
  const rawOf = (est, id) => { const key = est.resolveIdentity(id).identityKey, ls = est.lines(key), l = ls[ls.length - 1]; return { fetchedAt: l.fetchedAt, fiveHour: { utilization: l.buckets.fiveHour.u, resetsAt: l.buckets.fiveHour.resetsAt }, sevenDay: { utilization: l.buckets.sevenDay.u, resetsAt: l.buckets.sevenDay.resetsAt }, scopedWeekly: [] }; };
  for (const [key] of w.IDS) w.est.invalidate(key);
  let verdicts = 0, differ = 0, estimates = 0, estDiffer = 0, inside = 0;
  for (let k = 0; k < 4; k++) {
    for (const id of members) w.est.ratesFor(w.est.resolveIdentity(id).identityKey); // the folds start / continue
    inside += w.est._folds.size ? 1 : 0;
    const nowMs = NOW + k * 5000; w.est._estMemo.clear(); twin._estMemo.clear();
    for (const id of members) { estimates++; if (!same(w.est.estimateFor(id, null, nowMs), twin.estimateFor(id, null, nowMs))) estDiffer++; }
    for (const currentId of members) for (const proactive of [false, true]) {
      const args = { currentId, members, nowSec: Math.floor(nowMs / 1000), proactive, hot: proactive };
      const a = AP.decidePoolSwitch({ ...args, readCache: (id) => overlayCache(rawOf(w.est, id), w.est.estimateFor(id, null, nowMs)) });
      const b = AP.decidePoolSwitch({ ...args, readCache: (id) => overlayCache(rawOf(twin, id), twin.estimateFor(id, null, nowMs)) });
      verdicts++; if (!same(a, b)) differ++;
    }
    S.turn();
  }
  while (S.q.length) S.turn();
  ok(inside >= 3 && estDiffer === 0 && differ === 0, `THE CACHED RATES MEANWHILE: at ${inside} instants inside the folds, ${estimates} estimates and ${verdicts} pool verdicts (decidePoolSwitch, every member current, proactive and not) EQUAL those on the cached rates (0 / 0 differ)`, { inside, estDiffer, differ });
  rmWorld(w);
}
{
  // the FIRST learn of an identity with no rates and more than a slice of pairs: «still learning» — no rates, no estimate —
  // until its fold lands (never a synchronous fold)
  const w = world(REPO, { seed: 58, rows: 2000, pairs: [6000, 300, 120, 400], steps: [2, 30, 60, 20] });
  const S = stepper(w.est); w.est.primeOpts = { syncMaxRows: 1e9 }; w.est.primeIfCold(); // the memo primed (small ledger: at once)
  const pairs = counting(w.est); const c0 = pairs();
  const r0 = w.est.ratesFor('email:a@x'), inAsk = pairs() - c0, e0 = w.est.estimateFor('sub-a', null, NOW);
  while (S.q.length) S.turn();
  const r1 = w.est.ratesFor('email:a@x'), e1 = w.est.estimateFor('sub-a', null, NOW); // round 2: no memo cleared by hand — the landing's version does it
  ok(r0 === null && e0 === null && inAsk <= STEP && !!r1 && !!e1, `THE FIRST LEARN: an identity with no rates and ${w.est.lines('email:a@x').length} anchor lines ⇒ «still learning» (no rates, no estimate; the ask folded ${inAsk} pairs), and the rates and the estimate once its fold landed`, { inAsk, r1: !!r1, e1: !!e1 });
  rmWorld(w);
}

console.log('§6 THE ROADS');
{
  // THE ANCHOR LINES BY THEIR TAIL: an anchor sweep appends a record and invalidates every identity — the grown file is read by
  // its new bytes only (no whole-file read), a new array equal to a whole read's (an out-of-order record sorted as a whole read
  // sorts it); a rewrite (tmp + rename: a new inode) is read whole
  const w = world(REPO, { seed: 60, rows: 2000, pairs: [3000, 300, 120, 400], steps: [2, 30, 60, 20] }), key = 'email:a@x';
  const f = path.join(w.adir, 'anchors-' + w.UA.anchorSlug(key) + '.ndjson');
  const before = w.est.lines(key); const whole = () => new (w.est.constructor)({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }).lines(key);
  let reads = 0; const realRead = fs.readFileSync; fs.readFileSync = function (fp, ...a) { if (String(fp) === f) reads++; return realRead.call(this, fp, ...a); };
  let r = {};
  try {
    const ls = realRead(f, 'utf8').trim().split('\n'), last = JSON.parse(ls[ls.length - 1]);
    fs.appendFileSync(f, JSON.stringify({ ...last, fetchedAt: last.fetchedAt + 60e3, ts: last.ts + 60e3, prevFetchedAt: last.fetchedAt }) + '\n');
    w.est.invalidate(key); const a1 = w.est.lines(key); r.tail = reads; r.eq1 = same(a1, whole()) && a1 !== before && a1.length === before.length + 1;
    fs.appendFileSync(f, JSON.stringify({ ...last, fetchedAt: last.fetchedAt - 30e3, ts: last.ts - 30e3 }) + '\n'); // a record that sorts BEFORE the last
    reads = 0; const a2 = w.est.lines(key); r.tail2 = reads; r.eq2 = same(a2, whole());
    const text = realRead(f, 'utf8'); fs.writeFileSync(f + '.tmp', text.split('\n').slice(0, -3).join('\n') + '\n'); fs.renameSync(f + '.tmp', f); // a repair's rewrite
    reads = 0; const a3 = w.est.lines(key); r.rewrite = reads; r.eq3 = same(a3, whole());
  } finally { fs.readFileSync = realRead; }
  ok(r.tail === 0 && gateOf(r.eq1) && r.tail2 === 0 && gateOf(r.eq2) && r.rewrite === 1 && verdictOf(r.eq3), `THE ANCHOR LINES BY THEIR TAIL: a grown anchor file read by its new bytes only (${r.tail} whole reads), the array equal to a whole read's (also with a record that sorts before the last: ${r.eq2}); a repair's rewrite (a new inode) read whole (${r.rewrite})`, r);
  rmWorld(w);
}
{
  const callers = execFileSync('git', ['-C', REPO, 'grep', '-n', '\\.learnNow(', '--', 'src', 'server.js'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  ok(callers.length === 1 && verdictOf(/ledger-slot-backfill\.js/.test(callers[0])), `the synchronous learn (learnNow) has ONE caller — the boot migration (${callers.map((c) => c.split(':')[0]).join(', ')}); every other learner goes through ratesFor's slices`, callers);
}
console.log('§7 THE TAIL READ ONLY ON PROVEN BYTES (round 2, MUST 1)');
{
  const KEY = 'email:big', T0 = 1.7e12;
  const mk = (i, x = {}) => ({ fetchedAt: T0 + i * 60e3, ts: T0 + i * 60e3, prevFetchedAt: i ? T0 + (i - 1) * 60e3 : undefined, costSince: { total: 1 + (i % 7) * 0.1 }, buckets: { fiveHour: { u: (i % 300) / 300 }, sevenDay: { u: (i % 900) / 900 } }, ...x });
  const txt = (rs) => rs.map((r) => JSON.stringify(r)).join('\n') + '\n';
  const atomic = (fp, t) => { fs.writeFileSync(fp + '.tmp', t); fs.renameSync(fp + '.tmp', fp); }; // reading-repair's shape
  const base = []; for (let i = 0; i < 3000; i++) base.push(mk(i));
  const drop = base.filter((r, i) => i % 40 !== 3), rekey = (rs, slot) => rs.map((r) => ({ ...r, slot }));
  const SCENES = {
    'two rewrites, no read between, the second grows': ({ fp }) => { atomic(fp, txt(drop)); atomic(fp, txt(rekey(drop, 'sub-a-rekeyed').concat([mk(5000), mk(5001), mk(5002)]))); },
    'two rewrites, the second shrinks': ({ fp }) => { atomic(fp, txt(drop)); atomic(fp, txt(drop.filter((r, i) => i % 30 !== 5))); },
    'two rewrites with a read between': ({ fp, e }) => { atomic(fp, txt(drop)); e.invalidate(KEY); e.lines(KEY); atomic(fp, txt(rekey(drop, 'sub-a-rekeyed').concat([mk(5000)]))); },
    'two rewrites, other identities\' files between': ({ fp, dir }) => { atomic(fp, txt(drop)); for (let k = 0; k < 5; k++) atomic(path.join(dir, 'anchors-org_o' + k + '.ndjson'), txt(base.slice(0, 50))); atomic(fp, txt(rekey(drop, 'x').concat([mk(5000)]))); },
    'one rewrite that grows': ({ fp }) => { atomic(fp, txt(rekey(base, 'x'))); },
    'an in-place rewrite that grows (no rename: the inode kept)': ({ fp }) => { fs.writeFileSync(fp, txt(rekey(drop, 'x'))); },
    'a delete + re-create that grows': ({ fp }) => { fs.unlinkSync(fp); fs.writeFileSync(fp, txt(rekey(base, 'y'))); },
    'another file takes the inode': ({ fp, dir }) => { fs.unlinkSync(fp); const o = path.join(dir, 'other.ndjson'); fs.writeFileSync(o, txt(rekey(base, 'z'))); fs.renameSync(o, fp); },
  };
  const run = (UE) => {
    const out = [];
    for (const [name, fn] of Object.entries(SCENES)) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rls-tail-')), mkE = () => new UE({ anchorsDir: dir, usageHistory: null, resolveIdentity: () => null, lagS: 0 });
      const e = mkE(), fp = e._file(KEY); fs.writeFileSync(fp, txt(base)); e.lines(KEY);
      const ino0 = fs.statSync(fp).ino; fn({ fp, e, dir });
      const got = e.lines(KEY), fresh = mkE().lines(KEY);
      fs.appendFileSync(fp, txt([mk(99999)])); e.invalidate(KEY); // …and the next append, read by its tail
      const got2 = e.lines(KEY), fresh2 = mkE().lines(KEY);
      out.push({ name, sameIno: fs.statSync(fp).ino === ino0, equal: same(got, fresh), after: same(got2, fresh2), n: [got.length, fresh.length] });
      fs.rmSync(dir, { recursive: true, force: true });
    }
    return out;
  };
  const r = run(EST.UsageEstimator);
  ok(verdictOf(r.every((x) => x.equal && x.after)), `THE TAIL READ ONLY ON PROVEN BYTES: ${r.length} rewrite scenes (${r.filter((x) => x.sameIno).length} kept or got back the inode) — the cached lines equal a fresh read in each, and after the next append too: ${r.map((x) => `${x.name} ${x.equal && x.after ? '=' : '≠ ' + x.n.join('/')}`).join(' · ')}`, r);
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rls-tail-')), e = new EST.UsageEstimator({ anchorsDir: dir, usageHistory: null, resolveIdentity: () => null, lagS: 0 }), fp = e._file(KEY);
    fs.writeFileSync(fp, txt(base)); e.lines(KEY); const w0 = e.wholeReads || 0, t0 = e.tailReads || 0;
    for (let k = 0; k < 5; k++) { fs.appendFileSync(fp, txt([mk(3000 + k)])); e.invalidate(KEY); e.lines(KEY); }
    const fresh = new EST.UsageEstimator({ anchorsDir: dir, usageHistory: null, resolveIdentity: () => null, lagS: 0 }).lines(KEY);
    ok((e.wholeReads || 0) === w0 && (e.tailReads || 0) - t0 === 5 && verdictOf(same(e.lines(KEY), fresh)), `…a plain append is still read by its tail: 5 appends ⇒ ${(e.tailReads || 0) - t0} tail reads, ${(e.wholeReads || 0) - w0} whole reads, the lines a fresh read's`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const M = mutantCopies('usage-relearn-stepped-splice', REPO), src = read('src/usage-estimator.js');
  const a = "    if (c && c.wins && c.ino === st.ino && (c.btime || 0) === (st.birthtimeMs || 0) && st.size > c.size && c.endsNl) {", b = '        for (const [off, want] of c.wins) {';
  const EM = src.includes(a) && src.includes(b) ? require(M.write('src/usage-estimator.js', editAnchor(editAnchor(src, a, '    if (c && c.wins && c.ino === st.ino && st.size > c.size && c.endsNl) {', "src/usage-estimator.js"), b, '        for (const [off, want] of []) {', "src/usage-estimator.js"), 'splice')) : null;
  const R = EM ? run(EM.UsageEstimator) : null;
  ok(!!R && verdictOf(R.some((x) => !x.equal || !x.after)), `RED: the round-1 rule (the same inode + a larger size = appended) splices: ${R && R.filter((x) => !x.equal || !x.after).map((x) => x.name + ' ' + x.n.join('/')).join(' · ')}`, R);
}

console.log('§8 THE ESTIMATES GO WHEN NEWER RATES LAND (round 2, MUST 2)');
{
  // commit B's road for the same world at the same instant: one synchronous fold an identity (the slice at Infinity)
  const bRoad = (w) => { const e = new (w.est.constructor)({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }); e.relearnStepLines = Infinity; e.relearnNext = (fn) => fn(); e.relearnTurnView = (keys) => syncTurnView(e, keys); return e; };   // r11467 (3): its turn's view at once
  const members = ['sub-a', 'sub-b', 'sub-c', 'sub-d'];
  const restart = (UE) => {
    const w = world(REPO, { seed: 71, rows: 2000, pairs: [2100, 2100, 2100, 2100], steps: [3, 3, 3, 3] }); // each just over one slice: none lands in its own ask
    const est = UE ? new UE({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }) : w.est;
    const S = stepper(est); est.primeOpts = { syncMaxRows: 1e9 }; est.primeIfCold(); // a restart: the memo primed, no rates yet
    const p1 = members.map((id) => est.estimateFor(id, null, NOW)); // the first pass: «still learning»
    let turns = 0; while (S.q.length) { S.turn(); turns++; }
    const p2 = members.map((id) => est.estimateFor(id, null, NOW)); // the first pass after every identity landed (the same instant: an estimate depends on its now)
    const B = bRoad(w); B.primeOpts = { syncMaxRows: 1e9 }; B.primeIfCold(); const pb = members.map((id) => B.estimateFor(id, null, NOW));
    rmWorld(w);
    return { nullFirst: p1.filter((x) => x === null).length, equalB: p2.filter((x, i) => x && same(x, pb[i])).length, turns };
  };
  const behind = (UE) => {
    const w = world(REPO, { seed: 73, rows: 2000, pairs: [1750, 300, 120, 400], steps: [2, 30, 60, 20] });
    const est = UE ? new UE({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }) : w.est, S = stepper(est);
    est.primeOpts = { syncMaxRows: 1e9 }; est.primeIfCold(); // the first learn's prime at once (this scene is the relearn after a sweep)
    for (const [key] of w.IDS) { est.ratesFor(key); while (S.q.length) S.turn(); }
    // the ledger moves for sub-b (its rates will differ), then a sweep invalidates every identity; one handler asks the large one first
    const evs = []; for (let k = 0; k < 400; k++) evs.push(w.mkRow(NOW - 60e3 - 290 * 30 * 60e3 + k * 20 * 60e3, { acct: 'sub-b', i: 900000 }));
    for (let k = 0; k < 3; k++) evs.push(w.mkRow(NOW - 40e3 + k * 5e3, { acct: 'sub-b', i: 2000000 })); // …and spend since its last anchor: the estimate reads its rates
    w.append(evs);
    for (const [key] of w.IDS) est.invalidate(key);
    est.estimateFor('sub-a', null, NOW); const before = est.estimateFor('sub-b', null, NOW); // sub-b behind sub-a: built on its old rates
    while (S.q.length) S.turn();
    const after = est.estimateFor('sub-b', null, NOW);
    const B = bRoad(w); B.primeOpts = { syncMaxRows: 1e9 }; B.primeIfCold(); for (const [key] of w.IDS) B.ratesFor(key); const pb = B.estimateFor('sub-b', null, NOW);
    rmWorld(w);
    const u7 = (e) => e && e.sevenDay && e.sevenDay.utilization;
    return { moved: !same(before, pb), equalB: !!after && same(after, pb), seven: [u7(before), u7(after), u7(pb)] };
  };
  const a = restart(null), b = behind(null);
  ok(a.nullFirst === 4 && a.equalB === 4, `A RESTART: 4 identities of 2 100 lines — the first pass «still learning» (${a.nullFirst} of 4 null), the first pass after their landing (${a.turns} turns) = commit B's estimates (${a.equalB} of 4)`, a);
  ok(gateOf(b.moved) && verdictOf(b.equalB), `AFTER A SWEEP: a 300-line identity behind a 1 750-line one — built on its old rates inside the fold (7-day ${b.seven[0]}), the first pass after its landing = commit B's (${b.seven[1]} = ${b.seven[2]})`, b);
  const M = mutantCopies('usage-relearn-stepped-memo', REPO), src = read('src/usage-estimator.js'), from = " && (!m.ik || this._ratesVerOf(m.ik) === m.rv)) return ownEstimate(m.est, rawCache);";
  const EM = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, ') return ownEstimate(m.est, rawCache);', "src/usage-estimator.js"), 'memo-kept')) : null;
  const ra = EM ? restart(EM.UsageEstimator) : null, rb = EM ? behind(EM.UsageEstimator) : null;
  ok(!!ra && ra.equalB < 4 && !rb.equalB, `RED: the memo blind to the landing ⇒ a restart's estimates stay as built (${ra && ra.equalB} of 4 = B's), the sweep's stale one stays (${rb && rb.seven[1]} vs B's ${rb && rb.seven[2]})`, { ra, rb });
}

console.log('§9 A FOLD IS ABANDONED ONLY WHEN ITS OWN INPUTS MOVED (round 2, MUST 3)');
{
  // server.js: every remote usage batch that added rows invalidates EVERY identity (no anchor line moves)
  const push = async (w, est, n) => { const evs = []; for (let k = 0; k < 3; k++) evs.push(JSON.stringify({ rid: 'dev-' + (++n.k), ts: NOW - 30e3 + n.k, sid: 'sd', model: 'claude-opus-5-5', cwd: '/w', origin: 'main', i: 900, cw5: 0, cw1: 0, cr: 10, o: 40 })); const r = await w.uh.ingestRemoteEvents('H9', 'H9', evs.join('\n') + '\n'); if (r && r.appended) n.added += r.appended; for (const [key] of w.IDS) est.invalidate(key); };
  const scene = async (lines, UE = null, realAppend = false) => {
    const w = world(REPO, { seed: 77, rows: 2000, pairs: [lines, 300, 120, 400], steps: [1, 30, 60, 20] });
    const est = UE ? new UE({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }) : w.est, S = stepper(est), key = 'email:a@x';
    for (const [k] of w.IDS) { est.ratesFor(k); while (S.q.length) S.turn(); }
    const ab0 = est.foldsAbandoned || 0, n = { k: 0, added: 0 }; est.invalidate(key); est.ratesFor(key);
    let turns = 0, landedAt = null; const c0 = est._rateCache.get(key), max = Math.ceil(lines / STEP) * 3 + 30, t0 = Date.now();
    while (S.q.length && turns < max) {
      S.turn(); turns++;
      const cn = est._rateCache.get(key); if (cn && cn !== c0 && !cn.partial) { landedAt = turns; n.ms = Date.now() - t0; break; } // the rates LANDED (a new entry)
      if (turns === 2 && realAppend) { const f = path.join(w.adir, 'anchors-' + w.UA.anchorSlug(key) + '.ndjson'), ls = fs.readFileSync(f, 'utf8').trim().split('\n'), last = JSON.parse(ls[ls.length - 1]); fs.appendFileSync(f, JSON.stringify({ ...last, fetchedAt: last.fetchedAt + 60e3, ts: last.ts + 60e3, prevFetchedAt: last.fetchedAt }) + '\n'); est.invalidate(key); }
      await push(w, est, n); est.ratesFor(key); // a device's batch between EVERY two turns, and the next ask (the 8 s poll's)
    }
    const c = est._rateCache.get(key), abandoned = (est.foldsAbandoned || 0) - ab0;
    rmWorld(w);
    return { lines, abandoned, landed: landedAt !== null && !!c, turns: landedAt, ms: n.ms, pushes: n.k / 3, added: n.added };
  };
  const sizes = process.env.RLS_SIZES === 'full' ? [20000, 200000, 700000] : [8000];
  const rs = []; for (const n of sizes) rs.push(await scene(n));
  ok(verdictOf(rs.every((x) => x.abandoned === 0 && x.landed && x.added > 0)), `A DEVICE PUSHING between every two turns (each batch adds rows and invalidates every identity): ${rs.map((x) => `${x.lines} lines — ${x.pushes} pushes, ${x.abandoned} folds abandoned, the rates landed in ${x.turns} turns (${x.ms} ms of folding and pushing)`).join(' · ')}`, rs);
  const ra = await scene(8000, null, true);
  ok(ra.abandoned === 1 && verdictOf(ra.landed), `…a real anchor append mid-fold still abandons it once (${ra.abandoned}), and the refold lands`, ra);
  const M = mutantCopies('usage-relearn-stepped-livelock', REPO), src = read('src/usage-estimator.js'), from = '    f.moved = () => this._folds.get(identityKey) !== f || (!loading && epochNow() !== f.ep) || this._sigNow(identityKey) !== f.file;';
  const EM = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, '    f.moved = () => this._folds.get(identityKey) !== f || (!loading && epochNow() !== f.ep) || this._sigNow(identityKey) !== f.file || f.dirty;', "src/usage-estimator.js"), 'by-invalidate')) : null;
  const R = EM ? await scene(8000, EM.UsageEstimator) : null;
  ok(!!R && (R.abandoned > 5 || !R.landed), `RED: a fold abandoned by every invalidation (round 1's rule) ⇒ ${R && R.abandoned} folds thrown away, landed: ${R && R.landed} (in ${R && R.turns} turns)`, R);
}

console.log('§10 THE REAL SCHEDULER — the event loop makes a pass between every two of the fold\'s turns, counted (rounds 2 + 5)');
{
  // round 5: COUNTED, not timed (the round-2 row asserted timers and file reads that fired within the fold's wall time — flaky
  // on a loaded box). The fold's turns are counted (its _foldRun calls: one fold, one call a turn), and a setImmediate probe
  // that re-arms itself counts the loop's passes: on the default scheduler (setImmediate) each check phase runs the probe and
  // the fold's turn once each, so EVERY gap between two turns holds ≥ 1 pass — the timers and I/O completions due run there
  const scene = async (UE, { syncView = false } = {}) => {
    const w = world(REPO, { seed: 79, rows: 2000, pairs: [8000, 300, 120, 400], steps: [1, 30, 60, 20] });
    const est = UE ? new UE({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }) : w.est, key = 'email:a@x';
    if (syncView) est.relearnTurnView = (keys) => syncTurnView(est, keys);   // r11467 (3): the turn's view at once — no I/O of its own between the turns
    est.primeOpts = { syncMaxRows: 1e9 }; est.primeIfCold();
    let passes = 0, on = true; const probe = () => { if (!on) return; passes++; setImmediate(probe); }; setImmediate(probe);
    const at = []; const fr = est._foldRun.bind(est); est._foldRun = (f) => { at.push(passes); return fr(f); };
    est.ratesFor(key); let spins = 0;
    while (est._folds && est._folds.size && spins++ < 100000) await new Promise((r) => setImmediate(r));
    on = false; const landed = !!est._rateCache.get(key) && !(est._folds && est._folds.size);
    const gaps = at.slice(1).map((v, i) => v - at[i]);
    rmWorld(w);
    return { landed, turns: at.length, minGap: gaps.length ? Math.min(...gaps) : -1, gaps: gaps.join(',') };
  };
  const r = await scene(null), want = Math.ceil(8000 / STEP);
  ok(gateOf(r.landed) && r.turns >= want && r.minGap >= 1, `ON COUNTED TURNS (the default setImmediate scheduler): an 8 000-line fold landed in ${r.turns} turns (≥ ${want} = 8 000 ÷ ${STEP}); between every two of them the loop made ≥ ${r.minGap} pass (gaps ${r.gaps}) — no clock in the row`, r);
  const M = mutantCopies('usage-relearn-stepped-nexttick', REPO), src = read('src/usage-estimator.js'), from = '    const next = this.relearnNext || ((fn) => setImmediate(fn));';
  const EM = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, '    const next = this.relearnNext || ((fn) => process.nextTick(fn));', "src/usage-estimator.js"), 'nexttick')) : null;
  const R = EM ? await scene(EM.UsageEstimator, { syncView: true }) : null;   // the red: the turns chain on nextTick, their view handed at once
  ok(!!R && gateOf(R.landed) && R.minGap === 0, `RED: a process.nextTick scheduler ⇒ the fold's ${R && R.turns} turns run with no loop pass between them (gaps ${R && R.gaps})`, R);
}

console.log('§11 THE RATES MEANWHILE = commit B\'s at the instant before the move; the landed = B\'s after it (round 2, small 2)');
{
  const w = world(REPO, { seed: 81, rows: 2000, pairs: [6500, 300, 120, 400], steps: [2, 30, 60, 20] }), S = stepper(w.est), key = 'email:a@x';
  for (const [k] of w.IDS) { w.est.ratesFor(k); while (S.q.length) S.turn(); }
  const bNow = () => EST.learnRates(w.est.lines(key), { priors: w.est.priorsFor(key), costFn: w.est._costFn(w.est.accountIdsFor(key)) }); // commit B: a synchronous fold at the instant
  const bBefore = bNow();
  const evs = []; for (let k = 0; k < 300; k++) evs.push(w.mkRow(NOW - 60e3 - 6400 * 2 * 60e3 + k * 40 * 60e3, { acct: 'sub-a', i: 1200000 })); w.append(evs); // the ledger moves
  w.est.invalidate(key); const bAfter = bNow();
  const meanwhile = w.est.ratesFor(key); const inFold = w.est._folds.size > 0;
  while (S.q.length) S.turn();
  const landed = w.est.ratesFor(key);
  const gap = (x, y) => Math.abs(((x && x.sevenDay && x.sevenDay.impliedFullUsd) || 0) - ((y && y.sevenDay && y.sevenDay.impliedFullUsd) || 0));
  ok(gateOf(inFold) && gateOf(same(meanwhile, bBefore)) && !same(bBefore, bAfter) && verdictOf(same(landed, bAfter)), `inside the fold the served rates are B's at the instant BEFORE the ledger moved (a true earlier state; B's own answer then differs by $${gap(bBefore, bAfter).toFixed(2)} on the 7-day implied full spend), and the landed rates are B's after it`, { inFold });
  rmWorld(w);
}

console.log('§12 A FOLD THAT THROWS · AN ESTIMATOR LET GO · THE SMALLEST FIRST (round 2, small 3–5)');
{
  // 3 — a malformed record: said once by name, the last rates served, a backoff, the next try after it
  const w = world(REPO, { seed: 83, rows: 2000, pairs: [3000, 300, 120, 400], steps: [2, 30, 60, 20] }), S = stepper(w.est), key = 'email:a@x';
  for (const [k] of w.IDS) { w.est.ratesFor(k); while (S.q.length) S.turn(); }
  const good = w.est._rateCache.get(key).rates, f = path.join(w.adir, 'anchors-' + w.UA.anchorSlug(key) + '.ndjson'), ls = fs.readFileSync(f, 'utf8').trim().split('\n'), last = JSON.parse(ls[ls.length - 1]);
  fs.appendFileSync(f, JSON.stringify({ ...last, fetchedAt: last.fetchedAt + 60e3, ts: last.ts + 60e3, prevFetchedAt: last.fetchedAt, buckets: { ...last.buckets, scopedWeekly: 5 } }) + '\n'); // a poison record
  const warns = [], cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
  let started, inBackoff, after;
  try {
    w.est.invalidate(key); w.est.ratesFor(key); while (S.q.length) S.turn();
    started = w.est.foldsStarted; const served = [];
    for (let k = 0; k < 6; k++) { served.push(w.est.ratesFor(key)); while (S.q.length) S.turn(); }
    inBackoff = { folds: w.est.foldsStarted - started, served: served.every((x) => x === good) };
    w.est._foldFail.get(key).retryAt = 0; w.est.ratesFor(key); while (S.q.length) S.turn(); after = w.est.foldsStarted - started;
  } finally { console.warn = cw; }
  const said = warns.filter((l) => /the relearn of email:a@x failed \(.+\) — its last rates are served; it is tried again after 5 s, then doubling to ≤ 5 min/.test(l));
  ok(said.length === 1 && warns.length === 1 && inBackoff.folds === 0 && gateOf(inBackoff.served) && after === 1 && w.est._foldFail.get(key).n === 2, `A FOLD THAT THROWS (a malformed record): said ONCE by name («${(said[0] || '').slice(0, 110)}»); 6 asks inside the backoff start ${inBackoff.folds} folds and serve the last rates; the next try after it: ${after} fold (the second failure counted, not said)`, { warns, inBackoff, after });
  rmWorld(w);
}
{
  // 4 — an estimator let go (close()): its fold in flight ends, it folds and persists nothing more — rates.json keeps its
  // successor's learning; the product's one other estimator (the slot backfill's) closes itself when its pass ends
  const w = world(REPO, { seed: 85, rows: 2000, pairs: [6000, 300, 120, 400], steps: [2, 30, 60, 20] }), S = stepper(w.est), key = 'email:a@x';
  for (const [k] of w.IDS) { w.est.ratesFor(k); while (S.q.length) S.turn(); }
  w.est.flushRates(); w.est.invalidate(key); w.est.ratesFor(key); // the old estimator's fold in flight
  const inFlight = w.est._folds.size;
  const evs = []; for (let k = 0; k < 200; k++) evs.push(w.mkRow(NOW - 60e3 - 5000 * 2 * 60e3 + k * 50 * 60e3, { acct: 'sub-a', i: 800000 })); w.append(evs);
  w.est.close(); // let go
  const est2 = new (w.est.constructor)({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }); est2.primeOpts = { syncMaxRows: 1e9 }; est2.primeIfCold();
  const r2 = est2.learnNow(key); est2.flushRates();
  while (S.q.length) S.turn(); w.est.flushRates(); // whatever the closed one had queued
  const disk = JSON.parse(fs.readFileSync(path.join(w.adir, 'rates.json'), 'utf8'))[key];
  const after = { folds: w.est._folds.size, asks: w.est.ratesFor(key) === w.est._rateCache.get(key).rates, started: w.est.foldsStarted };
  w.est.invalidate(key); w.est.ratesFor(key); const noNew = w.est._folds.size === 0 && w.est.foldsStarted === after.started;
  const bf = read('src/ledger-slot-backfill.js'), closes = /\n {8}est\.flushRates\(\);[^\n]*\n {8}est\.close\(\);/.test(bf);   // the re-learn sits in its own function since line 828's follow (r4125)
  ok(inFlight === 1 && after.folds === 0 && gateOf(after.asks) && gateOf(noNew) && gateOf(same(disk.buckets, r2)) && verdictOf(closes), `AN ESTIMATOR LET GO: close() ends its fold in flight (${inFlight} → ${after.folds}), it serves what it has and folds nothing more (${noNew}); rates.json keeps its successor's learning (${same(disk.buckets, r2)}); the slot backfill closes its own after its flush (${closes})`, { inFlight, after, noNew, closes });
  rmWorld(w);
}
{
  // 5 — the smallest first: after a sweep the handler asks the largest first; the 120-line identity lands at the next turn
  const w = world(REPO, { seed: 87, rows: 2000, pairs: [6000, 3000, 120, 2000], steps: [2, 3, 60, 4] }), S = stepper(w.est);
  for (const [k] of w.IDS) { w.est.ratesFor(k); while (S.q.length) S.turn(); }
  for (const [k] of w.IDS) w.est.invalidate(k);
  for (const [k] of w.IDS) w.est.ratesFor(k); // the handler: 9 000, 4 000, 120, 2 500 lines
  let turn = 0, small = null; while (S.q.length) { S.turn(); turn++; if (small === null && !w.est._folds.has('org:c')) small = turn; }
  rmWorld(w);
  const fc = (() => { // RED: first-come — the queue's order kept
    const M = mutantCopies('usage-relearn-stepped-fifo', REPO), src = read('src/usage-estimator.js'), from = "      if (Q.length > 1) Q.sort(";
    const EM = src.includes(from) ? require(M.write('src/usage-estimator.js', editAnchor(src, from, "      if (false) Q.sort(", "src/usage-estimator.js"), 'fifo')) : null; if (!EM) return null;
    const w2 = world(REPO, { seed: 87, rows: 2000, pairs: [6000, 3000, 120, 2000], steps: [2, 3, 60, 4] }), e = new EM.UsageEstimator({ anchorsDir: w2.adir, usageHistory: w2.uh, resolveIdentity: w2.est.resolveIdentity, lagS: 20 }), S2 = stepper(e);
    for (const [k] of w2.IDS) { e.ratesFor(k); while (S2.q.length) S2.turn(); }
    for (const [k] of w2.IDS) e.invalidate(k); for (const [k] of w2.IDS) e.ratesFor(k);
    let t = 0, sm = null; while (S2.q.length) { S2.turn(); t++; if (sm === null && !e._folds.has('org:c')) sm = t; }
    rmWorld(w2); return sm;
  })();
  ok(small !== null && small <= 2 && fc !== null && fc > small + 2, `THE SMALLEST FIRST: asked after a 6 000- and a 3 000-line identity, the 120-line one lands at turn ${small} — the first turn with a budget (the handler's turn spent it); RED first-come: turn ${fc}`, { small, fc });
}
console.log('§13 THE RELEARN TURN READS THROUGH ITS VIEW (主开发 r11467 (3), r11549, r11552 (B)) — no anchors file read on the loop by a relearn turn or a sweep\'s step holding its view (an ask\'s open keeps the release\'s road: a named limit)');
{
  // the instrument: every SYNCHRONOUS read of an anchors file (fs.readFileSync / openSync / statSync, run-reads' stat) while COUNT.on
  const fsx = require('fs'), RRm = require(path.join(REPO, 'src/run-reads.js'));
  const COUNT = { on: false, n: 0, what: [] }, real = { readFileSync: fsx.readFileSync, openSync: fsx.openSync, statSync: fsx.statSync, stat: RRm.stat };
  const anchorFile = (p) => typeof p === 'string' && path.basename(p).startsWith('anchors-');
  const note = (fn, p) => { if (COUNT.on && anchorFile(p)) { COUNT.n++; COUNT.what.push(fn); } };
  fsx.readFileSync = function (p, ...a) { note('readFileSync', p); return real.readFileSync.call(this, p, ...a); };
  fsx.openSync = function (p, ...a) { note('openSync', p); return real.openSync.call(this, p, ...a); };
  fsx.statSync = function (p, ...a) { note('statSync', p); return real.statSync.call(this, p, ...a); };
  RRm.stat = function (p, ...a) { note('RR.stat', p); return real.stat.call(this, p, ...a); };
  const until = async (cond, ms) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 5)); } return true; };   // a FACT, its bound a safety net (null past it)
  const BUDGET = EST.COLD_READ_TURN_BYTES;
  try {
    // four identities — 6 000, 6 000, 10 500 and 300 lines of ~440 bytes — FIRST learned, then every file REWRITTEN in place (a repair:
    // the same bytes, a new inode), so each RE-fold reads its file whole. Asked in one handler they take the release's road (主开发
    // r11552 (B)): the first two open AT THE ASK inside the turn's cold-read budget (a limit, named in the kb), the other two are
    // queued — and the TURNS read through their view: a turn's view reads the third whole (about 4.4 MB, past the byte budget) and
    // holds the fourth's file as a stat only: that fold waits a turn and is read by a later turn's view
    const w = world(REPO, { seed: 131, rows: 3000, pairs: [6000, 6000, 10500, 300], steps: [1, 1, 1, 20] });
    const est = w.est, keys = w.IDS.map(([k]) => k), sizes = keys.map((k) => { try { return real.statSync(est._file(k)).size; } catch { return 0; } });
    // the ledger's load and the epoch's cost prime first (the prime reads the folder once per cost-memo epoch: the census row's own
    // two sites) and the first learns, outside the count — this section judges the relearn TURNS
    est.primeIfCold(); const primed = await until(() => !est._ledgerLoading(), 30000);
    for (const k of keys) est.ratesFor(k);
    const learnedFirst = await until(() => keys.every((k) => { const c = est._rateCache.get(k); return c && c.rates && !(est._folds && est._folds.get(k)); }), 30000);
    for (const k of keys) { const fp = est._file(k), b = real.readFileSync.call(fsx, fp); fsx.rmSync(fp); fsx.writeFileSync(fp, b); est.invalidate(k); }   // a rewrite: a new inode, the cache's proof gone
    // the turn's LINE budget raised (the seam): a turn reaches past the third fold — its 10 500 lines landed inside the turn — to the
    // fourth, whose file the view holds as a stat only (the 4 MiB of bytes spent on the third): the fourth waits, read by the next turn
    est.relearnStepLines = 50000;
    let turns = 0; const cold = [], lacked = new Map();
    const tb = est._turnBody.bind(est); est._turnBody = () => { turns++; cold[turns] = 0; return tb(); };
    const cs = est._coldSpent.bind(est); est._coldSpent = (b) => { cold[turns] = (cold[turns] || 0) + b; return cs(b); };
    const vl = est._viewLacks.bind(est); est._viewLacks = (k) => { const r = vl(k); if (r) lacked.set(k, (lacked.get(k) || 0) + 1); return r; };
    for (const k of keys) est.ratesFor(k);   // the handler: the release's road at the ask (not counted — a named limit)
    const atAskOpened = keys.filter((k) => est._folds && est._folds.get(k) && est._folds.get(k).steps), queued = keys.filter((k) => !atAskOpened.includes(k));
    const fourth = keys[3];
    COUNT.on = true;
    ok(primed === true && learnedFirst === true && atAskOpened.length >= 1 && queued.includes(fourth),
      `RE-FOLDS of rewritten files asked in one handler: ${atAskOpened.length} opened AT THE ASK inside the cold-read budget (the release's road, a named limit), ${queued.length} queued for the turns (${queued.join(', ')})`);
    const settled = await until(() => keys.every((k) => { const c = est._rateCache.get(k); return c && c.rates && !(est._folds && est._folds.get(k)); }), 30000);
    COUNT.on = false;
    const fourthLines = est.lines(fourth);
    const learned = EST.learnRates(fourthLines, { priors: est.priorsFor(fourth), costFn: est._costFn(est.accountIdsFor(fourth)) });
    const worst = Math.max(0, ...cold.filter((x) => typeof x === 'number'));
    ok(settled === true && COUNT.n === 0 && (est.viewMisses || 0) === 0 && (lacked.get(fourth) || 0) >= 1 && near(est._rateCache.get(fourth).rates, learned) && worst <= BUDGET + Math.max(...sizes),
      `THE RELEARN TURNS READ THROUGH THEIR VIEW: ${keys.length} identities (${sizes.map((s) => Math.round(s / 1024) + ' KB').join(', ')}) re-folded in ${turns} turns with NO synchronous read of an anchors file (${COUNT.n}: ${COUNT.what.slice(0, 4).join(' ') || 'none'}), the views missing nothing (${est.viewMisses || 0}); the fourth fold's file held by the view as a stat only waited ${lacked.get(fourth) || 0} turn(s) and was read by a later turn's view — its rates the synchronous learn's; the most a turn read cold ${Math.round(worst / 1024)} KB (the budget ${Math.round(BUDGET / 1024)} KB, at most one file past it)`,
      { settled, n: COUNT.n, what: COUNT.what.slice(0, 8), lacked: [...lacked], turns });
    // A SWEEP's STEP HOLDING ITS VIEW: an appended record (the identity stale), its relearn asked inside the step's view — nothing read on the loop
    const small = keys[3], fp = est._file(small);
    fsx.appendFileSync(fp, real.readFileSync.call(fsx, fp, 'utf8').trim().split('\n').pop() + '\n'); est.invalidate(small);
    const v = await est.viewFor(small);
    COUNT.on = true; COUNT.n = 0; COUNT.what = [];
    est.withView(v, () => est.ratesFor(small));
    const stepped = await until(() => !(est._folds && est._folds.get(small)), 30000);
    COUNT.on = false;
    ok(stepped === true && COUNT.n === 0, `A SWEEP's STEP holding its view: the stale identity's relearn asked inside it and its turns after — no synchronous read of an anchors file (${COUNT.n}: ${COUNT.what.slice(0, 4).join(' ') || 'none'})`, { stepped, what: COUNT.what.slice(0, 8) });
    rmWorld(w);
    // RED: the tip's road — the turn with no view — reads the anchors files on the loop
    const M = mutantCopies('usage-relearn-stepped-view', REPO), src = read('src/usage-estimator.js');
    const noView = editAnchor(src, "      this._turnView().then(body, ", "      return body(null);   // the tip's turn: no view\n      this._turnView().then(body, ", 'src/usage-estimator.js');   // r11615 S2 moved the line's end: the anchor is its head
    const EM = require(M.write('src/usage-estimator.js', noView, 'tip-road'));
    const w2 = world(REPO, { seed: 137, rows: 1500, pairs: [5000, 300, 120, 400], steps: [1, 30, 60, 20] });   // a 5 000-line re-fold: the turns after the ask run
    const e2 = new EM.UsageEstimator({ anchorsDir: w2.adir, usageHistory: w2.uh, resolveIdentity: w2.est.resolveIdentity, lagS: 20 });
    e2.primeIfCold(); await until(() => !e2._ledgerLoading(), 30000);   // the prime and the first learns outside the count, as above: the red counts the RE-folds' reads
    for (const [k] of w2.IDS) e2.ratesFor(k);
    await until(() => w2.IDS.every(([k]) => !(e2._folds && e2._folds.get(k))), 30000);
    for (const [k] of w2.IDS) { const fp = e2._file(k), b = real.readFileSync.call(fsx, fp); fsx.rmSync(fp); fsx.writeFileSync(fp, b); e2.invalidate(k); }
    for (const [k] of w2.IDS) e2.ratesFor(k);   // the handler, outside the count (the release's road on both)
    COUNT.on = true; COUNT.n = 0; COUNT.what = [];
    const redSettled = await until(() => w2.IDS.every(([k]) => !(e2._folds && e2._folds.get(k))), 30000);
    COUNT.on = false;
    ok(redSettled === true && COUNT.n > 0, `RED (the tip's road: the turn without its view): the same rewritten re-folds' TURNS make ${COUNT.n} synchronous reads of anchors files on the loop (${[...new Set(COUNT.what)].join(', ')})`, { n: COUNT.n });
    rmWorld(w2);
  } finally { fsx.readFileSync = real.readFileSync; fsx.openSync = real.openSync; fsx.statSync = real.statSync; RRm.stat = real.stat; COUNT.on = false; }
}
console.log('§14 THE VIEW\'s FOLLOW (主开发 r11615) — a learn from older bytes is never served as fresh (M1); a record is never read twice into the cache (M2); a stat only serves only an unchanged file (S1); a view that failed reads nothing (S2); a lone file past the budget is read whole (S4)');
{
  // the same instrument as §13: every SYNCHRONOUS read of an anchors file while COUNT.on
  const fsx = require('fs'), RRm = require(path.join(REPO, 'src/run-reads.js'));
  const COUNT = { on: false, n: 0, what: [] }, real = { readFileSync: fsx.readFileSync, openSync: fsx.openSync, statSync: fsx.statSync, stat: RRm.stat, pStat: fsx.promises.stat, pOpen: fsx.promises.open };
  const anchorFile = (p) => typeof p === 'string' && path.basename(p).startsWith('anchors-');
  const note = (fn, p) => { if (COUNT.on && anchorFile(p)) { COUNT.n++; COUNT.what.push(fn); } };
  fsx.readFileSync = function (p, ...a) { note('readFileSync', p); return real.readFileSync.call(this, p, ...a); };
  fsx.openSync = function (p, ...a) { note('openSync', p); return real.openSync.call(this, p, ...a); };
  fsx.statSync = function (p, ...a) { note('statSync', p); return real.statSync.call(this, p, ...a); };
  RRm.stat = function (p, ...a) { note('RR.stat', p); return real.stat.call(this, p, ...a); };
  const quiet = (fn) => { const was = COUNT.on; COUNT.on = false; try { return fn(); } finally { COUNT.on = was; } };   // the leg's own writes are not the product's reads
  const until = async (cond, ms) => { const t0 = Date.now(); while (!cond()) { if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 5)); } return true; };
  const BUDGET = EST.COLD_READ_TURN_BYTES;
  // one more anchor record at the file's end (a sweep's append: the next minute, paired with the last)
  const appendRec = (fp) => quiet(() => { const last = JSON.parse(real.readFileSync.call(fsx, fp, 'utf8').trim().split('\n').pop()); const rec = { ...last, ts: last.ts + 60e3, fetchedAt: last.fetchedAt + 60e3, prevFetchedAt: last.fetchedAt }; fsx.appendFileSync(fp, JSON.stringify(rec) + '\n'); return rec; });
  const rewrite = (fp) => quiet(() => { const b = real.readFileSync.call(fsx, fp); fsx.rmSync(fp); fsx.writeFileSync(fp, b); });   // a repair: the same bytes, a new inode
  const ended = (est, k) => !(est._folds && est._folds.get(k));
  const landings = (est, k) => { let n = 0; const rl = est._ratesLanded.bind(est); est._ratesLanded = (x) => { if (x === k) n++; return rl(x); }; return () => n; };   // the key's landings from now on
  const make = (EM, w) => { const e = new EM.UsageEstimator({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }); e.relearnIdleNext = (fn) => setImmediate(fn); return e; };
  const primed = async (est) => { est.primeIfCold(); return until(() => !est._ledgerLoading(), 30000); };
  const SHAPE = { rows: 600, pairs: [1200, 300, 600, 600], steps: [1, 20, 2, 2] };
  // M1 + S1, ONE SCENE: a first learn A (1 200 lines) opened at the ask and queued (a turn's lines: 300), and B — learned, its cached
  // file only GREW one record — queued unopened behind it. A's file repaired, so A is abandoned at its next chunk: the turn reaches
  // B while its view holds B as a stat only (the opened A ahead spent the view's lines). S1: B waits — no synchronous read — and
  // the next turn's view reads its tail by the proof. M1: a second record appended and B invalidated AFTER that view's read and
  // BEFORE its body: B's fold ends in that turn, its landing STALE; the next ask's re-fold lands fresh, every record once.
  const sceneAB = async (EM, seed) => {
    const w = world(REPO, { seed, ...SHAPE }), [A, B] = [w.IDS[0][0], w.IDS[1][0]];
    let est = null;
    try {
      est = make(EM, w); est.relearnStepLines = 300;
      const ok0 = await primed(est);
      est.ratesFor(B); const firstB = await until(() => ended(est, B) && !est._turnArmed && !!(est._rateCache.get(B) || {}).rates, 30000);
      const fpA = est._file(A), fpB = est._file(B), rec1 = appendRec(fpB); est.invalidate(B);
      est.ratesFor(A); est.ratesFor(B);   // the handler: A opens at the ask (a first learn), B waits behind it unopened
      const queuedB = !!(est._folds.get(B) && !est._folds.get(B).steps && est._folds.get(A) && est._folds.get(A).steps);
      rewrite(fpA); const landedB = landings(est, B);
      const lacked = new Map(), vl = est._viewLacks.bind(est); est._viewLacks = (k) => { const r = vl(k); if (r) lacked.set(k, (lacked.get(k) || 0) + 1); return r; };
      let rec2 = null, statOnlyB = false; const tv = est._turnView.bind(est);
      est._turnView = async () => { const v = await tv(); const e = v.files.get(fpB); if (e && e.st && !e.whole && !(e.parts && e.parts.length) && est._folds.get(B) && !est._folds.get(B).steps) statOnlyB = true; if (!rec2 && e && (e.whole || (e.parts && e.parts.length))) { rec2 = appendRec(fpB); est.invalidate(B); } return v; };   // M1: between the view's read and its body; E3: the scene (B unopened, held as a stat only)
      COUNT.on = true; COUNT.n = 0; COUNT.what = [];
      const settled = await until(() => ended(est, B) && landedB() >= 1, 30000);
      COUNT.on = false;
      const got = { ok0, firstB, queuedB, statOnlyB, settled, n: COUNT.n, what: [...new Set(COUNT.what)], lackedB: lacked.get(B) || 0, rec2: !!rec2, stale: !!(est._rateCache.get(B) || {}).stale, landedStale: est.landedStale || 0 };
      est._turnView = tv;
      est.ratesFor(B); got.again = await until(() => ended(est, B) && !(est._rateCache.get(B) || {}).stale, 30000);   // the next ask: the re-fold reads what the view did not hold
      const lines = est.lines(B), seen = (r) => r ? lines.filter((l) => l.fetchedAt === r.fetchedAt).length : -1;
      got.once = seen(rec1) === 1 && seen(rec2) === 1 && new Set(lines.map((l) => l.fetchedAt)).size === lines.length;
      got.sync = got.again === true && near(est._rateCache.get(B).rates, EST.learnRates(lines, { priors: est.priorsFor(B), costFn: est._costFn(est.accountIdsFor(B, [], lines)) }));
      return got;
    } finally { COUNT.on = false; if (est) est.close(); rmWorld(w); }
  };
  // S2: a turn whose view read throws (once) — an opened fold queued; the turn reads nothing on the loop and ends; the next ask arms one again
  const sceneS2 = async (EM, seed) => {
    const w = world(REPO, { seed, ...SHAPE }), A = w.IDS[0][0];
    let est = null;
    try {
      est = make(EM, w); est.relearnStepLines = 300;
      const ok0 = await primed(est);
      let threw = 0, pre = false, ab0 = 0; const tv = est._turnView.bind(est);
      // the view that throws is the first of a turn whose body would fold (its budget left: the handler's turn spent the first one's)
      est._turnView = () => { if (!threw && (est._turnLeft ?? 1) > 0) { threw++; const f = est._folds && est._folds.get(A); pre = !!(f && f.steps && !f.done); ab0 = est.foldsAbandoned || 0; return Promise.reject(new Error('the view read failed (the leg)')); } return tv(); };   // pre: the fold opened and queued when the view failed
      est.ratesFor(A);   // a first learn opened at the ask, queued (its lines past the turn's)
      COUNT.on = true; COUNT.n = 0; COUNT.what = [];
      await until(() => threw > 0, 30000); await tick(); await tick();
      const failed = { n: COUNT.n, what: [...new Set(COUNT.what)], armed: !!est._turnArmed, left: est._turnLeft, waiting: !!(est._folds.get(A) && !est._folds.get(A).done), counted: est.turnViewsFailed || 0, pre, abandoned: (est.foldsAbandoned || 0) - ab0 };
      COUNT.on = false;
      est.ratesFor(A);   // the next ask (joins the fold in flight): a turn armed again
      COUNT.on = true; COUNT.n = 0; COUNT.what = [];
      const landed = await until(() => ended(est, A) && !!(est._rateCache.get(A) || {}).rates, 30000);
      COUNT.on = false;
      return { ok0, failed, landed, after: COUNT.n };
    } finally { COUNT.on = false; if (est) est.close(); rmWorld(w); }
  };
  // M2: a record appended between the view's stat and its read (the leg's hook: right after the first stat of the file the view
  // takes — its handle's or the path's), then the view's lines kept and the next read: every record once
  const sceneM2 = async (EM, seed) => {
    const w = world(REPO, { seed, ...SHAPE }), B = w.IDS[1][0];
    let est = null;
    try {
      est = make(EM, w); const fp = est._file(B), n0 = quiet(() => real.readFileSync.call(fsx, fp, 'utf8').trim().split('\n').length);
      let rec = null; const after = () => { if (!rec) rec = appendRec(fp); };
      fsx.promises.stat = async function (p, ...a) { const s = await real.pStat.call(this, p, ...a); if (p === fp) after(); return s; };
      fsx.promises.open = async function (p, ...a) { const fh = await real.pOpen.call(this, p, ...a); if (p === fp) { const st0 = fh.stat.bind(fh); fh.stat = async (...x) => { const s = await st0(...x); after(); return s; }; } return fh; };
      let v = null; try { v = await est.viewFor(B); } finally { fsx.promises.stat = real.pStat; fsx.promises.open = real.pOpen; }
      est.withView(v, () => est.lines(B));   // the view's lines kept in the cache
      const lines = est.lines(B);   // the next read: the file's own (its tail, by the proof)
      return { rec: !!rec, n0, total: lines.length, twice: rec ? lines.filter((l) => l.fetchedAt === rec.fetchedAt).length : -1 };
    } finally { fsx.promises.stat = real.pStat; fsx.promises.open = real.pOpen; if (est) est.close(); rmWorld(w); }
  };
  // S4: a LONE file past the turn's cold budget (600 records padded to about 4.6 MB), a re-fold queued unopened behind a first learn:
  // the turn that reaches it reads it whole through its view and it lands — never starved
  const sceneS4 = async (EM, seed) => {
    const w = world(REPO, { seed, ...SHAPE }), H = w.IDS[2][0], A = w.IDS[3][0];
    let est = null;
    try {
      est = make(EM, w); const fpH = est._file(H);
      quiet(() => { const recs = real.readFileSync.call(fsx, fpH, 'utf8').trim().split('\n').map((l) => ({ ...JSON.parse(l), pad: 'x'.repeat(7600) })); fsx.writeFileSync(fpH, recs.map((r) => JSON.stringify(r)).join('\n') + '\n'); });
      const size = real.statSync.call(fsx, fpH).size;
      const ok0 = await primed(est);
      est.relearnStepLines = 50000; est.ratesFor(H); est.relearnStepLines = 300;   // H first learned at its ask (outside the count)
      const firstH = await until(() => ended(est, H) && !est._turnArmed && !!(est._rateCache.get(H) || {}).rates, 30000);
      rewrite(fpH); est.invalidate(H);
      est.ratesFor(A); est.ratesFor(H);   // A (a first learn) opens at the ask; H, a re-fold of a cold file, waits behind it unopened
      const queuedH = !!(est._folds.get(H) && !est._folds.get(H).steps), landedH = landings(est, H);
      let turns = 0; const cold = [];
      const tb = est._turnBody.bind(est); est._turnBody = () => { turns++; cold[turns] = 0; return tb(); };
      const cs = est._coldSpent.bind(est); est._coldSpent = (b) => { cold[turns] = (cold[turns] || 0) + b; return cs(b); };
      COUNT.on = true; COUNT.n = 0; COUNT.what = [];
      await until(() => (ended(est, H) && landedH() >= 1) || turns > 40, 30000);
      const landed = ended(est, H) && landedH() >= 1;
      COUNT.on = false;
      const lines = est.lines(H);
      return { ok0, firstH, queuedH, size, landed, turns, n: COUNT.n, worst: Math.max(0, ...cold.filter((x) => typeof x === 'number')),
        sync: landed && near(est._rateCache.get(H).rates, EST.learnRates(lines, { priors: est.priorsFor(H), costFn: est._costFn(est.accountIdsFor(H, [], lines)) })) };
    } finally { COUNT.on = false; if (est) est.close(); rmWorld(w); }
  };
  try {
    const M = mutantCopies('usage-relearn-stepped-follow', REPO), src = read('src/usage-estimator.js'), F = 'src/usage-estimator.js';
    const own = EST;
    const ab = await sceneAB(own, 141);
    ok(ab.ok0 === true && ab.firstB === true && ab.queuedB && ab.statOnlyB && ab.settled === true && ab.n === 0 && ab.lackedB >= 1,
      `S1 (r11615): a queued fold whose cached file only GREW, held by its turn's view as a stat only, waits (${ab.lackedB} turn(s)) — NO synchronous read of an anchors file in the turns (${ab.n}: ${ab.what.join(' ') || 'none'}); the next turn's view read its tail`, ab);
    ok(ab.rec2 && ab.stale && ab.landedStale >= 1 && ab.again === true && ab.once && ab.sync,
      `M1 (r11615): an invalidation that landed AFTER the view's read and before its body stays on the fold — its landing in that turn is STALE (${ab.landedStale} stale landing(s)); the next ask's re-fold lands fresh, every record once, its rates the synchronous learn's`, ab);
    const s2 = await sceneS2(own, 143);
    ok(s2.ok0 === true && s2.failed.pre && s2.failed.n === 0 && !s2.failed.armed && s2.failed.left === 300 && s2.failed.waiting && s2.failed.counted === 1 && s2.landed === true && s2.after === 0,
      `S2 (r11615): a turn whose view read THROWS reads nothing on the loop (${s2.failed.n}) and ends — disarmed, the next turn's budget set (${s2.failed.left}), its fold still queued, counted (${s2.failed.counted}); the next ask arms a turn again and the fold lands through the views (${s2.after} synchronous reads)`, s2);
    const m2 = await sceneM2(own, 147);
    ok(m2.rec && m2.twice === 1 && m2.total === m2.n0 + 1,
      `M2 (r11615): a record appended between the view's stat and its read — the view's bytes stop at its stat's size; the next read takes the record by the tail: every record ONCE (${m2.total} lines = ${m2.n0} + 1)`, m2);
    const s4 = await sceneS4(own, 149);
    ok(s4.ok0 === true && s4.firstH === true && s4.queuedH && s4.size > BUDGET && s4.landed === true && s4.n === 0 && s4.worst >= s4.size && s4.sync,
      `S4 (r11615): a LONE file past the turn's cold budget (${Math.round(s4.size / 1024)} KB, the budget ${Math.round(BUDGET / 1024)} KB) is read whole by the turn that reaches it (${Math.round(s4.worst / 1024)} KB in one turn) and lands — never starved; no synchronous read (${s4.n}); its rates the synchronous learn's`, s4);
    // THE REDS, each the 4f62351a5 line back in a copy of the source
    const red = (from, to, tag) => { const t = editAnchor(src, from, to, F); return t === src ? null : require(M.write(F, t, tag)); };
    const S1R = red("    if (!v.st || v.whole || (v.parts && v.parts.length)) return false;   // no file, or its bytes in hand\n    const c = this._lineCache.get(key);\n    return !(c && c.sig === sigOf(v.st));\n",
      "    return !!(v.st && !v.whole && !(v.parts && v.parts.length) && !this._readsNoFile(key));\n", 's1-tail-on-loop');
    const s1r = S1R ? await sceneAB(S1R, 151) : null;
    ok(!!s1r && s1r.queuedB && s1r.statOnlyB && s1r.settled === true && s1r.n > 0, `RED S1 (the tip's lacking check: a grown file's stat only passes — its scene read first: B queued, held as a stat only): the same turns read the anchors file on the loop (${s1r ? s1r.n : '—'}: ${s1r ? s1r.what.join(' ') : ''})`, s1r);
    const M1R = red('f.dirty = this._invAfterView(identityKey);', 'f.dirty = false;', 'm1-open-clears');
    const m1r = M1R ? await sceneAB(M1R, 153) : null;
    ok(!!m1r && m1r.rec2 && m1r.settled === true && !m1r.stale, `RED M1 (the open clears every mark): the landing after the invalidation is served FRESH (stale ${m1r ? m1r.stale : '—'})`, m1r);
    const S2R = red('() => { this._turnArmed = false; this._turnLeft = this.relearnStepLines || RELEARN_STEP_LINES; this.turnViewsFailed = (this.turnViewsFailed || 0) + 1; }',
      "() => body({ key: 'relearn-turn', turn: true, files: new Map() })", 's2-empty-view');
    // the red's premise: the fold opened and queued when the view failed, and not abandoned by a cost-memo epoch that moved meanwhile
    // (a ledger cache rebuilt in the background moves it: the fold's judge then ends it before its file's stat) — up to three worlds
    let s2r = null; for (const seed of [157, 163, 167]) { if (!S2R) break; s2r = await sceneS2(S2R, seed); if (s2r.failed.pre && s2r.failed.abandoned === 0) break; }
    ok(!!s2r && s2r.failed.pre && s2r.failed.abandoned === 0 && s2r.failed.n > 0, `RED S2 (the body over an empty view): the failed turn reads the anchors file on the loop (${s2r ? s2r.failed.n : '—'}: ${s2r ? s2r.failed.what.join(' ') : ''})`, s2r && s2r.failed);
    const M2R = (() => { const a = editAnchor(src, 'const st = await fh.stat(); e.st = st;', 'const st = await fsp.stat(fp); e.st = st;', F); const t = editAnchor(a, 'e.whole = (await at(0, st.size)).buf;', 'e.whole = await fsp.readFile(fp);', F); return t === src ? null : require(M.write(F, t, 'm2-two-awaits')); })();
    const m2r = M2R ? await sceneM2(M2R, 159) : null;
    ok(!!m2r && m2r.rec && m2r.twice === 2, `RED M2 (the stat and the whole bytes from two awaits): the appended record is held TWICE (${m2r ? m2r.twice : '—'})`, m2r);
    const S4R = red('if (!f.steps && left > 0 && bytes < COLD_READ_TURN_BYTES) {', 'if (!f.steps && left > 0 && bytes + (((await fsp.stat(fp).catch(() => null)) || { size: 0 }).size) <= COLD_READ_TURN_BYTES) {', 's4-no-lone');
    const s4r = S4R ? await sceneS4(S4R, 161) : null;
    ok(!!s4r && s4r.queuedH && s4r.landed === false, `RED S4 (a file read only while it fits the budget): the lone file past it is never read — starved after ${s4r ? s4r.turns : '—'} turns`, s4r && { landed: s4r.landed, turns: s4r.turns });
    // ── 主开发 r11678 (the second follow): E1 ABSENT IS THE ONE ANSWER «NO SUCH FILE»; E2 THE TORN ROAD ──
    // A SCENE: B learned, its file repaired (cold: its re-fold needs the view's bytes), queued unopened behind a first learn A. A
    // STAND-IN at B's view read (no real exhaustion is made): 'emfile' — its open fails with EMFILE until the leg lifts it; 'cut' —
    // the file is cut to a line boundary between the handle's stat and its read, once. Each turn's body is counted.
    const sceneSeam = async (EM, seed, how) => {
      const w = world(REPO, { seed, ...SHAPE }), [A, B] = [w.IDS[0][0], w.IDS[1][0]];
      let est = null;
      try {
        est = make(EM, w); est.relearnStepLines = 300;
        const ok0 = await primed(est);
        est.ratesFor(B); const firstB = await until(() => ended(est, B) && !est._turnArmed && !!(est._rateCache.get(B) || {}).rates, 30000);
        const fpB = est._file(B); rewrite(fpB); est.invalidate(B);
        est.ratesFor(A); est.ratesFor(B);   // A opens at the ask (a first learn); B, a cold re-fold, waits behind it unopened
        const queuedB = !!(est._folds.get(B) && !est._folds.get(B).steps && est._folds.get(A) && est._folds.get(A).steps);
        const landedB = landings(est, B); let persisted = 0; const pr = est._persistRates.bind(est); est._persistRates = (k, ...a) => { if (k === B) persisted++; return pr(k, ...a); };
        let turns = 0, hits = 0, hitTurn = 0, live = true, atHit = null, afterHit = null;
        const scene = () => ({ unopened: !!(est._folds.get(B) && !est._folds.get(B).steps), landed: landedB() });
        const tb = est._turnBody.bind(est); est._turnBody = () => { turns++; const r = tb(); if (hitTurn === turns) afterHit = { opened: !!(est._folds.get(B) && est._folds.get(B).steps), landed: landedB(), persisted }; return r; };
        fsx.promises.open = async function (p, ...a) {
          if (!(live && p === fpB)) return real.pOpen.call(this, p, ...a);
          if (how === 'emfile') { hits++; if (!atHit) { atHit = scene(); hitTurn = turns + 1; } throw Object.assign(new Error('EMFILE: too many open files (a stand-in)'), { code: 'EMFILE' }); }
          const fh = await real.pOpen.call(this, p, ...a), st0 = fh.stat.bind(fh);
          fh.stat = async (...x) => { const s = await st0(...x); if (live) { live = false; hits++; atHit = scene(); hitTurn = turns + 1; quiet(() => { const b = real.readFileSync.call(fsx, fpB); fsx.truncateSync(fpB, b.lastIndexOf(10, Math.floor(b.length / 2)) + 1); }); } return s; };
          return fh;
        };
        const torn0 = est.viewTorn || 0, failed0 = est.viewFailed || 0;
        COUNT.on = true; COUNT.n = 0; COUNT.what = [];
        await until(() => (how === 'emfile' ? hits >= 3 : hits >= 1 && afterHit !== null) || landedB() >= 1, 30000);
        const during = { hits, atHit, afterHit, landed: landedB(), persisted, n: COUNT.n, torn: (est.viewTorn || 0) - torn0, failed: (est.viewFailed || 0) - failed0, stale: !!(est._rateCache.get(B) || {}).stale };
        const landedRates = landedB() >= 1 ? (est._rateCache.get(B) || {}).rates : null;
        live = false;   // the stand-in lifted: the next turn's view reads the file
        const settled = await until(() => ended(est, B) && landedB() >= 1, 30000);
        COUNT.on = false;
        fsx.promises.open = real.pOpen;
        const lines = est.lines(B);
        return { ok0, firstB, queuedB, during, settled, n: COUNT.n,
          priorsOnly: !!landedRates && near(landedRates, EST.learnRates([], { priors: est.priorsFor(B) })),
          sync: settled === true && near(est._rateCache.get(B).rates, EST.learnRates(lines, { priors: est.priorsFor(B), costFn: est._costFn(est.accountIdsFor(B, [], lines)) })) };
      } finally { fsx.promises.open = real.pOpen; COUNT.on = false; if (est) est.close(); rmWorld(w); }
    };
    const e1 = await sceneSeam(own, 171, 'emfile');
    ok(e1.ok0 === true && e1.firstB === true && e1.queuedB && !!e1.during.atHit && e1.during.atHit.unopened && e1.during.hits >= 3 && e1.during.landed === 0 && e1.during.persisted === 0 && e1.during.failed >= 1 && e1.settled === true && e1.n === 0 && e1.sync,
      `E1 (r11678): B's view read meets EMFILE at its open (a stand-in, ${e1.during.hits} times): NO VIEW of that file (${e1.during.failed} counted) — the fold waits, nothing landed (${e1.during.landed}), the rates file not written for it (${e1.during.persisted}); the stand-in lifted, the next turn's view reads it and it lands with the synchronous learn's rates; no synchronous read (${e1.n})`, e1);
    const e2 = await sceneSeam(own, 173, 'cut');
    ok(e2.ok0 === true && e2.queuedB && !!e2.during.atHit && e2.during.atHit.unopened && e2.during.torn === 1 && !!e2.during.afterHit && !e2.during.afterHit.opened && e2.during.afterHit.landed === 0 && e2.settled === true && e2.n === 0 && e2.sync,
      `E2 (r11678): B's file cut between the handle's stat and its read — the read came back short: no entry, counted (${e2.during.torn}); B's fold waited that turn (opened ${e2.during.afterHit && e2.during.afterHit.opened}) and the next turn's view read the cut file; no synchronous read (${e2.n})`, e2);
    // THE REDS, each reading its scene first (B queued unopened when the stand-in met it), then the harm
    const E1R = red("    let fh = null, failed = false; if (!keeps) { try { fh = await fsp.open(fp, 'r'); } catch (err) { fh = null; failed = !(err && err.code === 'ENOENT'); } }\n",
      "    let fh = null, failed = false; try { fh = await fsp.open(fp, 'r'); } catch { fh = null; }\n", 'e1-open-absent');
    const e1r = E1R ? await sceneSeam(E1R, 179, 'emfile') : null;
    ok(!!e1r && e1r.queuedB && !!e1r.during.atHit && e1r.during.atHit.unopened && e1r.during.landed >= 1 && e1r.during.persisted >= 1 && !e1r.during.stale && e1r.priorsOnly,
      `RED E1 (22ad61e11's open: every failure read as absent) — its scene read first (B queued unopened when its open failed): the fold landed from the PRIORS ALONE as fresh (${e1r ? e1r.during.landed : '—'} landing, stale ${e1r ? e1r.during.stale : '—'}) and the rates file was written for it (${e1r ? e1r.during.persisted : '—'})`, e1r && e1r.during);
    const E2R = red("    if (failed) { e = null; this.viewFailed = (this.viewFailed || 0) + 1; } else if (torn) { e = null; this.viewTorn = (this.viewTorn || 0) + 1; }\n",
      "    if (failed) { e = null; this.viewFailed = (this.viewFailed || 0) + 1; }\n", 'e2-torn-kept');
    const e2r = E2R ? await sceneSeam(E2R, 181, 'cut') : null;
    ok(!!e2r && e2r.queuedB && !!e2r.during.atHit && e2r.during.atHit.unopened && !!e2r.during.afterHit && (e2r.during.afterHit.opened || e2r.during.afterHit.landed >= 1),
      `RED E2 (a short read kept as the view) — its scene read first (B queued unopened at the cut): the fold OPENED that turn from bytes short of its stat (opened ${e2r && e2r.during.afterHit ? e2r.during.afterHit.opened : '—'}, landed ${e2r && e2r.during.afterHit ? e2r.during.afterHit.landed : '—'})`, e2r && e2r.during);
  } finally { fsx.readFileSync = real.readFileSync; fsx.openSync = real.openSync; fsx.statSync = real.statSync; RRm.stat = real.stat; fsx.promises.stat = real.pStat; fsx.promises.open = real.pOpen; COUNT.on = false; }
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
