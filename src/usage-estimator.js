// Quota dead-reckoning ESTIMATOR (B-fcff v2, 2.263.0) — the prediction layer
// on top of the 2.261.0 anchor data foundation. Between ground-truth readings
// (anchors) it estimates each bucket's CURRENT utilization as
//   est_u = anchor_u + rate × ledger_cost_since_anchor
// with per-identity per-bucket rates LEARNED from the accumulated anchor pairs
// and re-derived automatically as data grows (weighted least squares through
// the origin: rate = Σ Δu / Σ cost — integer-% quantization noise averages
// out as total Δu accumulates; single-pair rates are ±3× noise, NEVER use
// them directly). Zero API calls anywhere (§ban-safety): inputs are the local
// anchor files + the local usage-history ledger only.
//
// PRIORS: a source's own (its adapter's, src/harnesses/<source>-predict.js — lane usage-predict pick 3). Claude's are the
// measured Max quotas (2026-08-09, odometer method over full windows, 5 anchors self-consistent to ±3%); codex and
// Antigravity declare none and learn first. Blended as a
// pseudo-pair with Δu-weight PRIOR_WEIGHT_DU so real observations dominate
// once an identity has ~15%+ of observed utilization movement. Caveat: these
// are Max-20x numbers — a Pro account starts ~4-10× off and self-corrects as
// its own pairs accumulate (the limit banner remains the hard backstop).
//
// Rates learn the EFFECTIVE local rate: an identity consuming on other
// devices too (the org-account ~1/7 case) learns a proportionally HIGHER
// rate per local dollar — external share is absorbed automatically as long
// as it stays roughly stable. Pod-exclusive accounts converge to 1/full.
const fs = require('fs');
const RR = require('./run-reads.js'); // B-403e: one ask per file of the mount per synchronous run
const path = require('path');
const { resetLanded, withOwnAbsence, undatedLanes, laneOfBucket } = require('./quota-model.js');
const UP = require('./usage-predict.js');   // whether a source's projection may be drawn / read by the pool (usage-predict)
const { evictIdle, cacheRow, ESTIMATOR_LINES_MAX_BYTES, ESTIMATOR_LINES_IDLE_MS, ESTIMATOR_LIVE_MAX_BYTES } = require('./cache-bounds.js'); // PURE (B-9428)

// Δu-equivalent weight of the prior pseudo-observation.
const PRIOR_WEIGHT_DU = 0.15;
// A SOURCE'S PRIOR IS ITS ADAPTER'S (lane usage-predict pick 3, the owner's «预测系统做成通用的adapter»): the measured full-quota
// sizes and the 5h token-class priors are Claude's facts (src/harnesses/claude-predict.js); codex and Antigravity declare none
// (learn first). An identity's prior = its source's (src/usage-predict.js priorsForIdentity); nothing here assumes a source.
const { SEED_FAMILIES } = require('./model-family.js');   // the ONE model-family vocabulary (B-a612): the scoped buckets' words
const WEEK_SEC = 7 * 86400;

function normU(u) {
  const n = Number(u);
  if (!Number.isFinite(n)) return null;
  if (n > 1.5) return Math.min(n / 100, 1.5); // integer-% reading
  return Math.max(0, n);
}
function scopedKey(name) { return 'scoped:' + String(name || '').trim().toLowerCase(); }
// Which ledger model family a scoped bucket's cost comes from ('Fable' → the
// fable-family column; unknown scope names fall back to total cost).
function scopedFamily(name) {
  const n = String(name || '').toLowerCase();
  for (const fam of SEED_FAMILIES) if (n.includes(fam)) return fam;
  return null;
}
function costForKey(key, costSince) {
  if (!costSince) return null;
  if (key === 'fiveHour' || key === 'sevenDay') return Number(costSince.total) || 0;
  const fam = scopedFamily(key.slice('scoped:'.length));
  if (fam && costSince.byFamily && Number.isFinite(Number(costSince.byFamily[fam]))) return Number(costSince.byFamily[fam]) || 0;
  return Number(costSince.total) || 0;
}

// Per-bucket (Δu, cost) observations from an identity's anchor lines. Each
// line's costSince covers [prevFetchedAt, fetchedAt] — the base anchor is
// matched BY fetchedAt (identity files can interleave sources; positional
// adjacency is not guaranteed). Guards: a reset crossing inside the pair
// (resetsAt moved >120s) voids the bucket's pair; a utilization DECREASE
// beyond quantization jitter (>0.02) without a reset change is an anomaly
// (skip); small negatives clamp to 0 with the cost still counted (the spend
// really happened — dropping it would bias rates high).
// opts.costFn(fromMs, toMs) → {total, byFamily}: when provided, each pair's
// cost is RECOMPUTED from the live ledger instead of the frozen costSince —
// the sweep records costSince against a ledger scan that LAGS fast burns
// (worst case: a $205 workflow run whose transcripts weren't even scanned),
// so frozen pairs systematically under-count cost and teach HOT rates
// (calib-caught: a 3-4× overestimating 5h rate). The ledger is append-only
// and eventually complete; recomputing at learn time self-heals every
// stale-cost pair retroactively.
// THE PAIRS, A SLICE AT A TIME (lane usage-relearn-stepped): extractPairs is one ordered pass over the lines — its only state
// is the pairs so far and the taint sets — so it is ONE generator that yields after every `step` lines; the synchronous
// extractPairs drives it to its end. A stepped relearn (UsageEstimator._relearn) drives the same generator a slice a turn:
// the same lines in the same order, the same additions — the same bits.
function extractPairs(lines, opts = {}) { const g = _extractPairsSteps(lines, opts); for (;;) { const r = g.next(); if (r.done) return r.value; } }
function* _extractPairsSteps(lines, opts = {}, step = Infinity) {
  const byFetched = new Map();
  for (const l of lines || []) if (l && l.fetchedAt) byFetched.set(l.fetchedAt, l);
  // v1-era interleaved records (pre-2.263.0 per-cache-file sweep): an identity
  // file MIXING distinct accountId values was double-anchored, each record's
  // costSince missing the sibling account's spend — such pairs contribute full
  // Δu against fractional cost and bias the rate HIGH. Grouped records on
  // multi-id identities carry `accountIds`; unmarked lines in a mixed-id file
  // are the legacy signature and are excluded from learning.
  const distinctIds = new Set();
  for (const l of lines || []) if (l && l.fetchedAt) distinctIds.add(l.accountId ?? '__global__');
  const out = {};
  const add = (key, du, cost, cls = null) => { (out[key] = out[key] || []).push(cls ? { du, cost, cw: cls.cw, cr: cls.cr, ot: cls.ot } : { du, cost }); };
  // BOUNCE-BACK taint (2.267.0, real poison caught in the Personal Max calib
  // stream): a stale sibling cache file briefly promoted to freshest anchors a
  // WEEK-OLD reading — the u-DECREASE pair into it is already voided by the
  // anomaly guard below, but the RECOVERY pair out of it (stale→fresh, e.g.
  // fable 19%→51% over $1.68) read as a huge du for near-zero cost and taught
  // a ~30%-hot rate (= the user-visible systematic overestimate). An anomalous
  // reading poisons BOTH its incoming and outgoing pair: record the anomalous
  // anchor's fetchedAt per bucket and skip any pair BASED on it. Lines append
  // chronologically, so the decrease pair is always seen before the bounce.
  const tainted = {}; // key → Set<fetchedAt of the anomalous anchor>
  let inSlice = 0;
  for (const l of lines || []) {
    if (++inSlice > step) { inSlice = 1; yield; } // a slice ends here: the loop is handed back (the state above is the fold's)
    if (!l || !l.prevFetchedAt || !l.costSince) continue;
    if (distinctIds.size > 1 && !Array.isArray(l.accountIds)) continue; // legacy under-counted pair
    const base = byFetched.get(l.prevFetchedAt);
    if (!base || !base.buckets || !l.buckets) continue;
    // OFFLINE-GAP exclusion (2.297.0, design §Cross-device): either side
    // recorded while a tainted source was ACTIVE-DARK ⇒ the pair's Δu is real
    // but its cost is missing that machine's spend — learning from it teaches
    // a falsely HOT rate (the exact multi-device bias this stack exists to
    // absorb, now excluded instead of averaged in).
    if ((Array.isArray(l.dark) && l.dark.length) || (Array.isArray(base.dark) && base.dark.length)) continue;
    // ① SOURCE LINEAGE (2.340.0 audit): endpoints from different reading
    // channels (statusline vs cli-panel vs get_usage vs banner) carry an
    // unknown inter-source offset — the Δu of a cross-source pair includes
    // that step and teaches phantom rates. Pairs must be same-source.
    if ((base.source || 'unknown') !== (l.source || 'unknown')) continue;
    const spanSec = (l.fetchedAt - base.fetchedAt) / 1000;
    let liveCost = null; // lazily recomputed once per pair when costFn given
    const pairBucket = (key, b0, b1) => {
      if (!b0 || !b1) return;
      if (tainted[key]?.has(base.fetchedAt)) return; // recovery from an anomalous base
      const u0 = normU(b0.u), u1 = normU(b1.u);
      if (u0 == null || u1 == null) return;
      // AT-CAP readings are CENSORED data: a bucket clipped at 100% (the
      // limit-banner mark writes exactly 1, and a real exhausted ⟳ reads
      // 100 too) says nothing about how much spend got it there — the
      // incident's 9%→100%-over-$50 pair taught full≈$139 vs true $500.
      if (u0 >= 0.995 || u1 >= 0.995) return;
      const r0 = Number(b0.resetsAt) || 0, r1 = Number(b1.resetsAt) || 0;
      if (r0 && r1 && Math.abs(r0 - r1) > 120) return; // window rolled inside the pair
      // resetsAt can be 0/absent (partial cache writes) — the crossing guard
      // above is then disarmed, so bound pairs by the WINDOW LENGTH instead: a
      // 5h-bucket pair spanning >5h has definitionally crossed a reset.
      if (spanSec > (key === 'fiveHour' ? 5 * 3600 : WEEK_SEC)) return;
      // Scoped readings only refresh via ⟳ (asOf = scopedFetchedAt) — two
      // anchors carrying the SAME stale reading have zero information (du=0
      // with real cost would bias the rate low).
      if (key.startsWith('scoped:') && b0.asOf && b1.asOf && b0.asOf === b1.asOf) return;
      let du = u1 - u0;
      if (du < -0.02) { (tainted[key] = tainted[key] || new Set()).add(l.fetchedAt); return; } // anomalous decrease without a reset change — and the NEXT pair off this anchor is the bounce-back
      if (du < 0) du = 0;
      if (opts.costFn && liveCost === null) { try { liveCost = opts.costFn(base.fetchedAt, l.fetchedAt) || null; } catch { liveCost = null; } }
      // ① UNCORROBORATED JUMP (2.340.0 audit: 11-13pt steps inside 1-minute
      // windows with near-zero cost — cache-file/source discontinuities and
      // unattributed burn, both poison): a big Δu whose ledger cost is under
      // 20% of what the measured Max-20x priors say that movement costs is
      // not rate information. Taint like the anomalous decrease so the
      // recovery pair off this anchor is skipped too.
      // judged by the IDENTITY's own prior (its source's adapter); a source with none (learn first) has no scale to judge by
      const full = opts.priors ? (Number(opts.priors[key]) || Number(opts.priors.sevenDay) || 0) : 0;
      if (du >= 0.05 && full > 0) {
        const corroborating = costForKey(key, (liveCost && liveCost.total > 0) ? liveCost : l.costSince);
        if (corroborating != null && corroborating < du * full * 0.2) {
          (tainted[key] = tainted[key] || new Set()).add(l.fetchedAt);
          return;
        }
      }
      // A ZERO live total with a non-zero recorded snapshot means the ledger
      // no longer covers this window (retention/pruning) — the frozen
      // snapshot is then the better source, not zero.
      const src = (liveCost && liveCost.total > 0) ? liveCost : l.costSince;
      const cost = costForKey(key, src);
      if (cost == null) return;
      // token-class split rides only where the source carries it (the live
      // recompute always does since B-536b — historical pairs get classes
      // RETROACTIVELY; a frozen pre-B-536b snapshot yields null = the pair
      // still feeds the blended fallback, never the regression)
      const bc = src.byClass;
      const cls = key === 'fiveHour' && bc && Number.isFinite(Number(bc.cw)) && Number.isFinite(Number(bc.cr))
        ? { cw: Number(bc.cw) || 0, cr: Number(bc.cr) || 0, ot: Math.max(0, cost - (Number(bc.cw) || 0) - (Number(bc.cr) || 0)) } : null;
      add(key, du, cost, cls);
    };
    pairBucket('fiveHour', base.buckets.fiveHour, l.buckets.fiveHour);
    pairBucket('sevenDay', base.buckets.sevenDay, l.buckets.sevenDay);
    for (const s1 of l.buckets.scopedWeekly || []) {
      const s0 = (base.buckets.scopedWeekly || []).find((x) => scopedKey(x.name) === scopedKey(s1.name));
      if (s0) pairBucket(scopedKey(s1.name), s0, s1);
    }
  }
  return out;
}

// rate (utilization fraction per API-equivalent $) per bucket key. Prior is a
// pseudo-pair {du: PRIOR_WEIGHT_DU, cost: PRIOR_WEIGHT_DU × priorFullUsd}.
// Without a prior, a bucket needs real signal (≥$1 cost AND ≥0.5% movement)
// before we dare emit a rate at all.
function learnRates(lines, { priors = null, costFn = null } = {}) { return _fitRates(extractPairs(lines, { costFn, priors }), priors); }
/** The fit over the extracted pairs (per bucket: the sums; the 5h token-class normal equations) — a fold in the pairs' order,
 *  run whole at the end of a relearn (≈ 10 ns a pair: under a millisecond for the owner's largest identity). */
function _fitRates(pairs, priors = null) {
  const keys = new Set([...Object.keys(pairs), ...Object.keys(priors || {}).filter(UP.isLaneKey)]);   // a prior's own members (classes5h) are no lanes
  const cls5 = priors && priors.classes5h;   // the 5h token-class priors, where the source's adapter states them (Claude)
  const out = {};
  for (const key of keys) {
    let sumDu = 0, sumCost = 0, n = 0;
    for (const p of pairs[key] || []) { sumDu += p.du; sumCost += p.cost; n++; }
    const prior = priors ? Number(priors[key]) || null : null;
    let rate = null;
    if (prior) rate = (sumDu + PRIOR_WEIGHT_DU) / (sumCost + PRIOR_WEIGHT_DU * prior);
    else if (sumCost >= 1 && sumDu >= 0.005) rate = sumDu / sumCost;
    if (!rate || !Number.isFinite(rate) || rate <= 0) continue;
    out[key] = {
      rate,
      impliedFullUsd: Math.round(10 / rate) / 10,
      nPairs: n,
      obsDu: Math.round(sumDu * 10000) / 10000,
      obsCostUsd: Math.round(sumCost * 100) / 100,
      priorFullUsd: prior,
    };
    // 5h TOKEN-CLASS regression (B-536b, user-approved): du = a·cw$ + b·other$
    // — the 5h bucket weights cache-write tokens far below our pricing, so
    // one blended $-rate swings ±2.5× with the hour's mix. Ordinary least
    // squares on class-split pairs + the two pure-class prior pseudo-pairs;
    // the blended rate above stays as DISPLAY/back-compat + the fallback for
    // degenerate data (all pairs same mix ⇒ near-singular normal equations).
    if (key === 'fiveHour' && prior && cls5) {
      const cls = (pairs[key] || []).filter((p) => Number.isFinite(p.cw) && Number.isFinite(p.cr));
      if (cls.length >= 3) {
        const obs = [
          ...cls.map((p) => [p.cw, p.cr, p.ot, p.du]),
          [PRIOR_WEIGHT_DU * cls5.cw, 0, 0, PRIOR_WEIGHT_DU],
          [0, PRIOR_WEIGHT_DU * cls5.cr, 0, PRIOR_WEIGHT_DU],
          [0, 0, PRIOR_WEIGHT_DU * cls5.fresh, PRIOR_WEIGHT_DU],
        ];
        // 3-var normal equations, Cramer solve
        const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Bv = [0, 0, 0];
        for (const [x0, x1, x2, y] of obs) {
          const x = [x0, x1, x2];
          for (let i = 0; i < 3; i++) { Bv[i] += x[i] * y; for (let j = 0; j < 3; j++) A[i][j] += x[i] * x[j]; }
        }
        const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
        const D = det3(A);
        if (Number.isFinite(D) && Math.abs(D) > 1e-9) {
          const rep = (m, col, v) => m.map((row, i) => row.map((x, j) => (j === col ? v[i] : x)));
          const [a, b, c2] = [0, 1, 2].map((col) => det3(rep(A, col, Bv)) / D);
          // positivity + per-class sanity bounds — a negative/absurd
          // coefficient = ill-conditioned mix, keep blended. cr legitimately
          // fits huge implied fulls (reads are nearly free), wider bound.
          const okA = Number.isFinite(a) && a > 1 / 20000 && a < 1 / 40;
          const okB = Number.isFinite(b) && b > 1 / 100000 && b < 1 / 100;
          const okC = Number.isFinite(c2) && c2 > 1 / 20000 && c2 < 1 / 40;
          if (okA && okB && okC) {
            out[key].rateCw = a;
            out[key].rateCr = b;
            out[key].rateFresh = c2;
            out[key].impliedFullCwUsd = Math.round(10 / a) / 10;
            out[key].impliedFullCrUsd = Math.round(10 / b) / 10;
            out[key].impliedFullFreshUsd = Math.round(10 / c2) / 10;
            out[key].nClassPairs = cls.length;
          }
        }
      }
    }
  }
  return out;
}

// Estimate each bucket's utilization NOW from the last anchor + ledger cost.
// costFn(fromMs, toMs) → {total, byFamily} (the caller binds account ids).
// Window-roll semantics: a 7d/scoped reset that PASSED since the anchor means
// a new window began at the old resetsAt — re-base from utilization 0 at that
// moment and advance resetsAt in 7-day steps (the weekly window is a fixed
// cadence). The 5h window is NOT fixed-cadence (it opens with the first
// request after idle), so a passed 5h reset yields null (unknown — consumers
// treat it as full-again, exactly like the raw cache path).
function estimateBuckets({ anchor, rates, costFn, nowMs, lagS = 20 }) {
  if (!anchor || !anchor.buckets || !rates || !costFn) return null;
  const costMemo = new Map();
  const cost = (fromMs) => {
    if (!costMemo.has(fromMs)) { try { costMemo.set(fromMs, costFn(fromMs, nowMs) || { total: 0, byFamily: {} }); } catch { costMemo.set(fromMs, { total: 0, byFamily: {} }); } }
    return costMemo.get(fromMs);
  };
  let sinceCostUsd = 0, sinceRequests = null;
  // ③ LEDGER TAIL (2.340.0 audit): the transcript scan is throttled (~15s)
  // and writes lag the requests, so at predict time the last ~LAG seconds of
  // burn are not in the ledger yet — during a fast burst that's a standing
  // under-estimate. Extrapolate the missing tail at the trailing 120s burn
  // rate; idle accounts have a zero trail and are untouched.
  let trailMemo = null;
  const trail = () => {
    if (trailMemo === null) { try { trailMemo = costFn(nowMs - 120000, nowMs) || { total: 0 }; } catch { trailMemo = { total: 0 }; } }
    return trailMemo;
  };
  const estBucket = (key, b, { weekly }) => {
    const r = rates[key];
    if (!b || !r) return null;
    // A PERSON'S RESET CLAIM (lane account-reset-door r2): a claimed bucket starts AT THE CLAIM — 0 % plus the burn since
    // it, with no reset instant (the vendor named none; claimRebase) — never the pre-claim anchor's number
    const claimedAt = Number(b.claimedAt) || 0;
    let baseU = claimedAt ? 0 : normU(b.u);
    if (baseU == null) return null;
    let resetSec = claimedAt ? 0 : (Number(b.resetsAt) || 0);
    // Scoped readings arrive only via ⟳ — the anchor may carry a reading
    // OLDER than its own fetchedAt (preserve-merged). Cost accrues from when
    // the READING was true, not from the anchor write (else fable spend since
    // the last ⟳ silently vanishes from the estimate).
    let fromMs = claimedAt || ((b.asOf && b.asOf < anchor.fetchedAt) ? b.asOf : anchor.fetchedAt);
    // resetsAt-less reading (defensive statusline fallbacks write resetsAt:0):
    // window state unknowable — dead-reckon only within ONE window length of
    // the base, then abstain (verifier repro: a 3-day-old anchor + $600 of
    // ledger cost otherwise rendered a 120% FIVE-HOUR arc and false-tripped
    // the pool's min-across-buckets gate).
    if (!resetSec && nowMs - fromMs > (weekly ? WEEK_SEC : 5 * 3600) * 1000) return null;
    if (resetSec && resetSec * 1000 <= nowMs) {
      if (!weekly) return null; // 5h roll — window start unknowable
      // NOT LANDED YET (B-a4f1): a stated reset is minute-precise, so for
      // RESET_GRACE_SEC after it the window may still be the old one. Abstain:
      // the overlay keeps the raw bucket and `bucketRemaining` applies the same
      // grace to it. Re-basing here handed the pool a 0 % Fable bucket 15 s after
      // a panel's "8:59am" (true reset 16:00:00Z) — 2026-09-18 15:59:15Z, nine
      // conversations moved onto Personal Max and the vendor rejected them.
      if (!resetLanded(resetSec, nowMs / 1000)) return null; // THE one inequality (quota-model resetLanded, lane pool-silent-members R4)
      // new weekly window(s): re-base at the last reset boundary whose grace
      // has passed — a LATER boundary still inside its landing minute stays
      // this window's (stated) reset, and `bucketRemaining` applies the grace
      // to it (verify r1: an anchor a week old crossed the first boundary and
      // rolled the next one on its bare stated instant)
      while (resetLanded(resetSec, nowMs / 1000)) { fromMs = resetSec * 1000; resetSec += WEEK_SEC; }
      baseU = 0;
    }
    let c = costForKey(key, cost(fromMs));
    if (c == null) return null;
    if (lagS > 0) {
      const trailC = costForKey(key, trail());
      if (trailC != null && trailC > 0) c += (trailC / 120) * lagS;
    }
    { const cAll = cost(fromMs); if ((cAll.total || 0) >= sinceCostUsd) { sinceCostUsd = cAll.total || 0; if (Number.isFinite(Number(cAll.requests))) sinceRequests = Number(cAll.requests); } }   // the requests of the same window (usage-predict P2's plain line)
    // 5h class-aware prediction (B-536b): when the regression produced class
    // rates AND the cost source carries the split, predict per component —
    // the blended rate stays the fallback (pre-B-536b snapshots, degenerate
    // regressions).
    let du;
    const bc = cost(fromMs).byClass;
    if (key === 'fiveHour' && r.rateCw != null && r.rateCr != null && r.rateFresh != null
        && bc && Number.isFinite(Number(bc.cw)) && Number.isFinite(Number(bc.cr))) {
      const cw = Number(bc.cw) || 0, cr = Number(bc.cr) || 0;
      du = r.rateCw * cw + r.rateCr * cr + r.rateFresh * Math.max(0, c - cw - cr);
    } else {
      du = r.rate * c;
    }
    const u = Math.min(1.2, baseU + du);
    return { utilization: Math.round(u * 10000) / 10000, resetsAt: resetSec || undefined, estimated: true, ...(claimedAt ? { claimedAt } : {}) };
  };
  const out = { estimated: true, anchorAt: anchor.fetchedAt, asOf: nowMs };
  const b = anchor.buckets;
  out.fiveHour = estBucket('fiveHour', b.fiveHour, { weekly: false });
  out.sevenDay = estBucket('sevenDay', b.sevenDay, { weekly: true });
  out.scopedWeekly = [];
  for (const s of b.scopedWeekly || []) {
    const e = estBucket(scopedKey(s.name), s, { weekly: true });
    if (e) out.scopedWeekly.push({ name: s.name, ...e });
  }
  if (!out.fiveHour && !out.sevenDay && !out.scopedWeekly.length) return null;
  out.sinceCostUsd = Math.round(sinceCostUsd * 100) / 100;
  out.sinceRequests = sinceRequests;   // usage-predict P2: how much was used HERE since the reading (the ledger's own count)
  return out;
}

// THE BURN (B-f69c ③, 2026-09-23): how fast each bucket is moving RIGHT NOW,
// in utilization (0..1) per MINUTE — the learned rate × the ledger cost of the
// trailing window (the live odometer included, through the caller's costFn).
// It is what turns an estimate of NOW into a projection of LATER: the pool's
// early move and the auto-cli fast rung both ask "does this bucket cross its
// line before the next reading lands", and only the burn can answer that. The
// 5h bucket uses the class-aware coefficients when the regression produced
// them (the same rule estimateBuckets predicts with); a bucket with no rate or
// no cost in the window has NO burn entry (absent = no claim, never 0 by
// default — a projection must not rest on a number nobody measured).
// B3: THE RELEARN SPREAD — ratesFor's 10-minute TTL, spread ±25 % per identity by a hash of its key (the same identity keeps
// its own TTL): the identities first learned together at a boot fall due across ~5 minutes, never all in one pass
const RELEARN_STEP_LINES = 2000; // a loop turn's relearn budget (the asks + the scheduler share it): ≈ 16 ms at the owner's shape (8 µs a pair, the lane bench)
const RELEARN_CHUNK_LINES = 250; // the grain a fold is costed in inside a turn
// THE TAIL READ'S PROOF (round 2, MUST 1): a grown anchor file is read by its tail only when the bytes already cached are
// still there — the same file (inode + birth time: a tmp + rename, a delete + re-create, another file taking the inode all
// change it) and every proof window read back equal (the cached region's first and last 64 bytes and 8 spread across it, +
// each tail's first and last: an in-place rewrite shifts or changes them). Anything else is read whole.
const PROOF_WIN = 64, PROOF_SAMPLES = 8, PROOF_MAX = 24;
/** A file's signature: what a reader may trust for «unchanged» without its bytes (round 3, small 2: ctime moves with every
 *  write and cannot be set back — a same-size rewrite with the mtime restored is not «unchanged»). */
const sigOf = (st) => st ? `${st.ino}:${st.size}:${st.mtimeMs}:${st.ctimeMs}:${st.birthtimeMs || 0}` : 'absent';
/** B-6604: a read that failed for a cause other than «no such file» — never an empty read. */
const notReadError = (code) => Object.assign(new Error(`not read (${code})`), { code, notRead: true });
/** B-f8f8: the code of kept readings whose one read has not landed yet (or was dropped): asked off the loop, «not known» meanwhile. */
const UNREAD = 'UNREAD';
/** A view's bytes at [pos, pos+len) copied into buf at off → how many (a short count at the end of the file, as a read gives),
 *  or -1 when the view does not hold them (the B-360d U1 view: the whole file, or its parts). */
function viewCopy(v, buf, off, len, pos) {
  const size = v.st ? v.st.size : 0;
  if (pos >= size) return 0;
  const want = Math.min(len, size - pos);
  if (v.whole) { const n = v.whole.copy(buf, off, pos, pos + want); return n; }
  for (const p of v.parts) if (p.off <= pos && pos + want <= p.off + p.buf.length) return p.buf.copy(buf, off, pos - p.off, pos - p.off + want);
  return -1;
}
/** What the account walk and the estimate need of an identity's lines (round 3 — kept per identity, tiny, whether or not the
 *  cache keeps the lines): its named account ids, the last record by fetchedAt, the newest ts and the newest __global__ ts. */
function linesMeta(lines, predictSince = -Infinity) {
  const named = new Set(); let lastGlobalTs = 0, lastTs = 0; const predict = [];
  for (const l of lines) {
    if (l.calib) for (const p of UP.pairsOf(l, predictSince)) predict.push(p);   // the instance's own record of projected vs read (usage-predict)
    const ts = l.ts || l.fetchedAt || 0;
    if (ts > lastTs) lastTs = ts;
    if (l.accountId === undefined || l.accountId === null || l.accountId === '__global__') { if (ts > lastGlobalTs) lastGlobalTs = ts; }
    else named.add(l.accountId);
  }
  return { named: [...named], lastGlobalTs, lastTs, last: lines.length ? lines[lines.length - 1] : null, n: lines.length, predict };
}
// round 6 follow-up: a turn that spent nothing while folds are owed looks again after this (one unref'd timer: never a spin — a hub
// with no auto pool and no fresh reading may not ask for minutes: the auto pools' tick asks every 30 s, the anchor sweep only on a new reading)
const RELEARN_IDLE_RETRY_MS = 1000;
/** THE TURN'S ORDER (round 5 + 6): first learns, then the fold that holds the one slot for uncached lines (it inherits the priority
 *  of the first learns that wait for its slot), then the re-folds — each class the smallest left first (an unread fold last). ONE
 *  comparator: the turn sorts by it and the reason lines count the folds ahead by it. */
const foldOrder = (holder) => (x, y) => ((x.first ? 0 : x === holder ? 1 : 2) - (y.first ? 0 : y === holder ? 1 : 2)) || ((x.steps ? x.nLines - x.chunks * RELEARN_CHUNK_LINES : Infinity) - (y.steps ? y.nLines - y.chunks * RELEARN_CHUNK_LINES : Infinity));
const BASIS_HOLD_MAX_MS = 60000; // round 4b: a member's first learn holds its pool's basis raw at most this long (a throw: not at all)
const COLD_READ_TURN_BYTES = 4 * 1024 * 1024; // round 3: cold anchor files read whole in one loop turn stop opening past this (≈ 35 ms of parse; the turn's FIRST cold read is never deferred, whatever its size)
const FOLD_RETRY_MS = 5000, FOLD_RETRY_MAX_MS = 5 * 60e3; // a fold that THROWS (a malformed record): said once, tried again after 5 s doubling ≤ 5 min
/** `n` + 2 windows of [from, to) — its first and last PROOF_WIN bytes and n spread between — from `buf` (= the bytes of [from, to)). */
function proofWindows(buf, from, to, n) {
  const out = []; if (to <= from) return out;
  const at = (o) => { const a = Math.max(from, Math.min(o, to - PROOF_WIN)), b = Math.min(to, a + PROOF_WIN); out.push([a, Buffer.from(buf.subarray(a - from, b - from))]); };
  at(from); for (let k = 1; k <= n; k++) at(from + Math.floor(((to - from) * k) / (n + 1))); at(to - PROOF_WIN);
  return out;
}
function rateTtlMs(identityKey) {
  let h = 2166136261; const k = String(identityKey || '');
  for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return Math.round(600000 * (0.75 + 0.5 * (h / 4294967296)));
}
const BURN_WINDOW_MS = 10 * 60e3;
const VIEW_READ_MS = 10e3;   // B-f8f8: a call of a view's read that does not answer is a read that failed after this long (its window, then asked anew) — never one everybody joins for good
/** `p`, or a failure by the storage's own word once VIEW_READ_MS is over */
function answered(p, ms) { let t = null; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(noAnswer()), ms); })]).finally(() => clearTimeout(t)); }
const noAnswer = () => Object.assign(new Error('the storage did not answer'), { code: 'ETIMEDOUT' });
function burnRates({ rates, costFn, nowMs, windowMs = BURN_WINDOW_MS }) {
  if (!rates || !costFn || !(windowMs > 0)) return {};
  let c = null;
  try { c = costFn(nowMs - windowMs, nowMs) || null; } catch { c = null; }
  if (!c || !(Number(c.total) > 0)) return {};
  const min = windowMs / 60e3;
  const out = {};
  for (const key of Object.keys(rates)) {
    const r = rates[key];
    if (!r || !(r.rate > 0)) continue;
    const cost = costForKey(key, c);
    if (cost == null || !(cost > 0)) continue;
    let du;
    const bc = c.byClass;
    if (key === 'fiveHour' && r.rateCw != null && r.rateCr != null && r.rateFresh != null && bc && Number.isFinite(Number(bc.cw)) && Number.isFinite(Number(bc.cr))) {
      const cw = Number(bc.cw) || 0, cr = Number(bc.cr) || 0;
      du = r.rateCw * cw + r.rateCr * cr + r.rateFresh * Math.max(0, cost - cw - cr);
    } else du = r.rate * cost;
    if (du > 0) out[key] = du / min;
  }
  return out;
}

// AN ESTIMATE OVER A CLAIMED LANE STARTS AT THE CLAIM (lane account-reset-door r2, ROOT 1): the reading door hands the
// estimator the CLAIM'S VIEW (src/usage-reset-claim.js viewOf — a claimed bucket carries `claimedAt`), while the anchor it
// dead-reckons from was recorded from the pre-claim reading (sweepUsageAnchors persists readings, never a claim). Each
// claimed bucket of the anchor is re-based at the claim: 0 % at `claimedAt`, the ledger's cost since — so every reader of
// the estimate (the chooser, the verdict, the switch pass, /api/usage's rings) sees the claim, not the anchor's 97 %.
function claimRebase(anchor, view) {
  if (!anchor || !anchor.buckets || !view || typeof view !== 'object' || !view.resetClaims) return anchor;
  const at = (x) => (x && typeof x === 'object' && Number(x.claimedAt) > 0 ? Number(x.claimedAt) : 0);
  const b = { ...anchor.buckets };
  let moved = false;
  if (at(view.fiveHour)) { b.fiveHour = { u: 0, resetsAt: 0, claimedAt: at(view.fiveHour) }; moved = true; }
  if (at(view.sevenDay)) { b.sevenDay = { u: 0, resetsAt: 0, claimedAt: at(view.sevenDay) }; moved = true; }
  const claimed = (Array.isArray(view.scopedWeekly) ? view.scopedWeekly : []).filter((s) => s && s.name && at(s));
  if (claimed.length) {
    const list = (Array.isArray(b.scopedWeekly) ? b.scopedWeekly : []).filter((s) => s && !claimed.some((c) => scopedKey(c.name) === scopedKey(s.name)));
    for (const c of claimed) list.push({ name: c.name, u: 0, resetsAt: 0, claimedAt: at(c) });
    b.scopedWeekly = list; moved = true;
  }
  return moved ? { ...anchor, buckets: b } : anchor;
}

// Merge an estimate over a raw cache entry → a cache-SHAPED view the pool
// decision logic consumes unchanged. Estimated buckets replace their raw
// counterparts; buckets the estimator abstained on keep the raw reading.
function overlayCache(rawCache, est) {
  if (!est) return rawCache;
  const out = { ...(rawCache || {}) };
  // AN ESTIMATE MAY NOT OVERWRITE "THIS WINDOW HAS NOT STARTED" (B-8b12). The
  // raw bucket's `empty` is a measurement taken NOW; every anchor an estimate
  // is built from is older, and extrapolating cost into a window the vendor
  // says nobody has opened would hand the pool a fabricated utilization AND a
  // sliding reset dressed up as a deadline. The estimator abstains here rather
  // than the raw reading losing.
  const emptyRaw = (b) => b && typeof b === 'object' && b.state === 'empty';
  if (est.fiveHour && !emptyRaw(out.fiveHour)) out.fiveHour = est.fiveHour;
  if (est.sevenDay && !emptyRaw(out.sevenDay)) out.sevenDay = est.sevenDay;
  if (est.scopedWeekly?.length) {
    const raw = Array.isArray(out.scopedWeekly) ? [...out.scopedWeekly] : [];
    for (const e of est.scopedWeekly) {
      const i = raw.findIndex((x) => scopedKey(x?.name) === scopedKey(e.name));
      if (i >= 0) { if (!emptyRaw(raw[i])) raw[i] = e; } else raw.push(e);
    }
    out.scopedWeekly = raw;
  }
  out.estimated = true;
  // …and a bucket the member's OWN reading tombstoned is never overlaid back (lane no-5h-window r5): the view is a
  // reader of the member's buckets like any other (quotaModel.withOwnAbsence, the one accessor)
  return withOwnAbsence(out, rawCache);
}

// «NO 5h LIMIT» IS THE MEMBER'S OWN (lane no-5h-window r5, acceptance r4 #1). An anchor is the IDENTITY's: the sweep
// records the identity group's freshest file, which may be a SIBLING's still holding a 5h window — so the estimate is
// a READER of the member's buckets like any other, and a bucket the member's own reading tombstoned is never estimated
// back (quotaModel.withOwnAbsence). Null when nothing estimated is left (the no-estimate road: the reading stands).
function ownEstimate(est, rawCache) {
  const out = withOwnAbsence(est, rawCache);
  return out !== est && !out.sevenDay && !(out.scopedWeekly && out.scopedWeekly.length) ? null : out;
}

// Predicted utilizations at a NEW anchor's time, from the PREVIOUS anchor +
// its recorded costSince — the calibration half of the design (predicted vs
// actual logged into the anchor record itself, offline-analyzable forever).
// Reset-crossed buckets are skipped (prediction across a roll is a different
// model — don't pollute the calibration record with it).
function predictCalib(prevAnchor, newBuckets, rates, costSince, spanSec = 0) {
  if (!prevAnchor?.buckets || !newBuckets || !rates || !costSince) return null;
  const out = {};
  const one = (key, b0, b1) => {
    const r = rates[key];
    if (!r || !b0 || !b1) return;
    const u0 = normU(b0.u), act = normU(b1.u);
    if (u0 == null || act == null) return;
    // Honesty guards (2.267.0 — the calib stream carried p100/a0 rows across
    // 5h rolls and p5/a100 banner marks, drowning the real error signal it
    // exists to expose): mirror extractPairs — at-cap readings carry no
    // prediction information; a one-sided/absent resetsAt disarms the
    // roll-crossing guard (skip those pairs outright — calib prefers
    // precision over coverage); a span exceeding the window length has
    // definitionally crossed a reset.
    if (u0 >= 0.995 || act >= 0.995) return;
    const r0 = Number(b0.resetsAt) || 0, r1 = Number(b1.resetsAt) || 0;
    if (!r0 || !r1) return;
    if (Math.abs(r0 - r1) > 120) return;
    if (spanSec && spanSec > (key === 'fiveHour' ? 5 * 3600 : WEEK_SEC)) return;
    const c = costForKey(key, costSince);
    if (c == null) return;
    const pred = Math.min(1.2, u0 + r.rate * c);
    // DELTA-RELATIVE is the honest accuracy measure (owner-corrected,
    // 2.368.13): absolute |pred−act| shrinks with refresh cadence alone —
    // refresh every minute and any model looks perfect. What the model
    // actually claims is the MOVEMENT (rate × cost), so record predicted vs
    // actual Δu and their ratio; rel is null when the window barely moved
    // (|actΔ| < 2pt ⇒ the ratio is noise division, not signal).
    const predDu = Math.round((pred - u0) * 10000) / 10000;
    const actDu = Math.round((act - u0) * 10000) / 10000;
    out[key] = {
      pred: Math.round(pred * 10000) / 10000, act, err: Math.round((pred - act) * 10000) / 10000,
      u0: Math.round(u0 * 10000) / 10000, predDu, actDu,
      rel: Math.abs(actDu) >= 0.02 ? Math.round((predDu / actDu) * 1000) / 1000 : null,
    };
  };
  one('fiveHour', prevAnchor.buckets.fiveHour, newBuckets.fiveHour);
  one('sevenDay', prevAnchor.buckets.sevenDay, newBuckets.sevenDay);
  for (const s1 of newBuckets.scopedWeekly || []) {
    const s0 = (prevAnchor.buckets.scopedWeekly || []).find((x) => scopedKey(x.name) === scopedKey(s1.name));
    if (s0) one(scopedKey(s1.name), s0, s1);
  }
  return Object.keys(out).length ? out : null;
}

// Stateful wrapper the server owns: anchor-file reading (mtime-cached), rate
// memoization with explicit invalidation on new anchors, a 30s estimate memo
// (the taskbar polls /api/usage every 8s), and a rates.json snapshot for
// offline inspection. All reads are read-only — NEVER instantiate anything
// that scans/advances ledger cursors here.
class UsageEstimator {
  constructor({ anchorsDir, usageHistory, resolveIdentity, priorsFor, lagS }) {
    this.dir = anchorsDir;
    RR.watch(anchorsDir);   // B-403e: an anchor file's stat is asked once per synchronous run (each estimate asks it)
    // May be the object OR a () => object thunk — server.js constructs this
    // estimator far above usageHistory's declaration (TDZ), so it passes a
    // lazy ref; everything here only dereferences at call time.
    this._usageHistory = usageHistory;
    this.resolveIdentity = resolveIdentity; // (accountId|null) → {identityKey} | null
    this.priorsFor = priorsFor || UP.priorsForIdentity;   // the identity's source's prior (pick 3) — none for codex / Antigravity
    this.lagS = lagS == null ? 20 : lagS; // ledger-tail extrapolation seconds (0 = off, exact-math tests)
    this._lineCache = new Map();  // identityKey → {mtimeMs, size, lines} — LRU by file bytes (B-9428, cache-bounds.js)
    this._rateCache = new Map();  // identityKey → {rates, at}
    this._estMemo = new Map();    // accountId|'__global__' → {at, est}
    // LIVE odometer ring (event-driven estimation, user-designed 2026-08-09
    // after exhaustion #2): every usage record seen on a session's stdout is
    // noted HERE the moment it streams — before the transcript flushes and
    // long before the ledger scan absorbs it. estimateFor adds ring entries
    // the ledger hasn't caught up to yet (rid-deduped against the ledger's
    // own rid set, so nothing double-counts once the scan lands).
    this._liveRing = []; // {rid, acct, fam, usd, ts}, in the order of `ts`
  }
  noteLive({ rid, accountId, model, usd, cwUsd = 0, crUsd = 0, ts = Date.now() }) {
    if (!rid || !Number.isFinite(usd) || usd <= 0) return;
    if (!this._liveRids) this._liveRids = new Map(); // rid → ring entry
    // A streamed message is emitted SEVERAL times with GROWING usage (partial
    // → final; measured up to 3 emissions per msg.id) — the LAST emission is
    // the complete request, so a re-note of a known rid updates the entry to
    // the max instead of being dropped (first-wins under-counted the live
    // part). File-tail feeders re-reading ranges stay idempotent either way.
    const prev = this._liveRids.get(rid);
    if (prev) { if (usd > prev.usd) { prev.usd = usd; prev.cwUsd = Math.max(prev.cwUsd || 0, cwUsd || 0); prev.crUsd = Math.max(prev.crUsd || 0, crUsd || 0); this._estDrop(prev.acct); } return; }
    const m = String(model || '').toLowerCase();
    const fam = m.includes('fable') ? 'fable' : m.includes('opus') ? 'opus' : m.includes('sonnet') ? 'sonnet' : m.includes('haiku') ? 'haiku' : 'other';
    const entry = { rid, acct: accountId || '__global__', fam, usd, cwUsd: Number(cwUsd) || 0, crUsd: Number(crUsd) || 0, ts: Number.isFinite(ts) ? ts : Date.now() };
    this._liveRids.set(rid, entry);
    // its place by its own instant: a workflow helper's record is read from a file, maybe long after its request (B-54e3)
    const ring = this._liveRing;
    let lo = 0, hi = ring.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ring[m].ts <= entry.ts) lo = m + 1; else hi = m; }
    ring.splice(lo, 0, entry);
    if (ring.length > 3000) { // the 2 000 that CAME last stay (the map's order), whatever their instants: a late one is not lost for being old
      this._liveRids = new Map([...this._liveRids].slice(-2000));
      ring.splice(0, ring.length, ...ring.filter((e) => this._liveRids.has(e.rid)));
    }
    // freshest signal there is — estimates must not serve a pre-burn memo
    this._estDrop(entry.acct);
  }
  /** usage-cpu U3: a streamed record moves only the estimates whose cost READ its account — a memo entry keeps the account
   *  ids its cost read (`ids`); every other member's memo stands its 30 s (the whole memo was cleared per record, so with
   *  many conversations streaming every pool pass re-estimated every member: 10.6 s held). An entry with no cost (no rates,
   *  no anchor) read no row of the ring. */
  _estDrop(acct) { for (const [k, m] of this._estMemo) if (m.ids && m.ids.includes(acct)) this._estMemo.delete(k); }
  // Un-ledgered live cost for a set of account ids within [fromMs, nowMs] —
  // entries whose rid the ledger ALREADY holds are skipped (scan caught up).
  _liveDelta(accountIds, fromMs, nowMs) {
    if (!this._liveRing.length) return null;
    const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory;
    // B-9428: the ledger answers by id (its hot ids + the cold rows' hashes) — no resident Set of every id ever
    const knows = typeof uh?.ledgerKnowsId === 'function' ? (id) => uh.ledgerKnowsId(id) : null;
    const known = knows ? null : uh?._evCache?.rids || null;
    // THE 2.267.3 est-2× root cause: STDOUT stream records carry NO requestId,
    // so ring entries are keyed by msg.id ('msg_…') while ledger events are
    // keyed by requestId ('req_…') — `known.has(rid)` could NEVER exclude a
    // scanned entry, and every request counted TWICE while a conversation was
    // active (user saw est 27% vs ⟳ 9%). The ledger now bakes `mid`
    // (message.id) alongside rid; exclusion checks BOTH id spaces.
    const knownMids = knows ? null : uh?._evCache?.mids || null;
    const want = new Set(accountIds);
    // No age-out: ledger-dedup is the ONLY exit — an age cutoff made
    // un-scanned cost vanish from the estimate after N minutes (a dip
    // exactly when the scan lags worst); the ring cap bounds memory instead.
    const out = { total: 0, byFamily: { fable: 0, opus: 0, sonnet: 0, haiku: 0, other: 0 }, byClass: { cw: 0, cr: 0, other: 0 } };
    // THE RING BY RANGE (hotfix usage-ledger-walk ③ — the full ring, up to 3 000 entries, was scanned on every costFn call:
    // per anchor pair in a relearn, per bucket per member per conversation in a pool evaluation, and the ring only fills
    // with uptime): the ring stands in ts order (noteLive), so the entries in [from, now] are ONE block — found by binary
    // search, walked in ring order (the same entries, the same sums); an interval outside the ring's span is answered at once.
    const ring = this._liveRing;
    if (!(ring[ring.length - 1].ts >= fromMs) || !(ring[0].ts <= nowMs)) return null;
    let lo = 0, hi = ring.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (ring[m].ts < fromMs) lo = m + 1; else hi = m; }
    for (let i = lo; i < ring.length; i++) {
      const e = ring[i];
      if (e.ts > nowMs) break;
      if (!want.has(e.acct)) continue;
      if (knows && knows(e.rid)) continue;
      if (known && known.has(e.rid)) continue;
      if (knownMids && knownMids.has(e.rid)) continue;
      out.total += e.usd; out.byFamily[e.fam] += e.usd;
      const cw = Number(e.cwUsd) || 0, cr = Number(e.crUsd) || 0;
      out.byClass.cw += cw; out.byClass.cr += cr; out.byClass.other += Math.max(0, e.usd - cw - cr);
    }
    return out.total > 0 ? out : null;
  }
  _file(key) { return path.join(this.dir, 'anchors-' + String(key).replace(/[^\w.@-]/g, '_').slice(0, 80) + '.ndjson'); }
  lines(identityKey) {
    const fp = this._file(identityKey);
    let st; try { st = this._stat(fp, identityKey); } catch (e) {
      if (!(e && e.code === 'ENOENT')) { const sig = `error:${(e && e.code) || 'error'}`, held = this._notReadHeld(fp, sig); if (held) throw notReadError(held.code); this._notRead(identityKey, fp, e, sig); }   // B-6604: only «no such file» is absent
      this._lastRead = { key: identityKey, sig: 'absent' }; if (this._meta) this._meta.delete(identityKey); return [];
    }
    const c = this._lineCache.get(identityKey);
    if (c && c.sig === sigOf(st)) { this._lineCache.delete(identityKey); this._lineCache.set(identityKey, c); c.usedAt = Date.now(); this._readDone(identityKey, st, c.lines, c.wins, c.endsNl); return c.lines; }
    { const held = this._notReadHeld(fp, sigOf(st)); if (held) throw notReadError(held.code); }   // B-6604: inside a not-read window, no read (its one stat only)
    if (this._keptLacks(identityKey)) throw this._keptAsk(identityKey, fp);   // B-f8f8: lines the cache let go are read again off the loop
    const parse = (l) => { try { return JSON.parse(l); } catch { return null; } }, byAt = (a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0);
    let lines = null, wins = null;
    // APPENDED (lane usage-relearn-stepped — an anchor sweep appends one record and a relearn re-parsed the whole file: 11 286
    // lines on the loop for one record): only the new bytes are parsed — a NEW array (a fold in flight keeps the lines it began
    // with), sorted again only if a new line sorts before the last (the stable sort of the whole file's order: the same array a
    // full read gives). ROUND 2 (MUST 1 — two tmp + rename rewrites hand the inode back on ext4; an in-place truncate-and-grow
    // keeps it): ONLY ON PROVEN BYTES — the same inode AND birth time, and every proof window of the cached bytes read back
    // equal (PROOF_WIN bytes at the head, the end and spread between). Anything else — a rewrite, a shrink, a window that
    // differs — is read whole.
    if (c && c.wins && c.ino === st.ino && (c.btime || 0) === (st.birthtimeMs || 0) && st.size > c.size && c.endsNl) {
      let fd = null;
      try {
        fd = this._openRead(fp);
        let proven = true;
        for (const [off, want] of c.wins) { const got = Buffer.alloc(want.length); if (fd.read(got, 0, want.length, off) !== want.length || !got.equals(want)) { proven = false; break; } }
        if (!proven) this.tailRefused = (this.tailRefused || 0) + 1;
        else {
          const len = st.size - c.size, buf = Buffer.alloc(len); let got = 0;
          while (got < len) { const n = fd.read(buf, got, len - got, c.size + got); if (!n) break; got += n; }
          const text = buf.toString('utf-8', 0, got);
          if (got === len && text.endsWith('\n')) {
            const add = text.split('\n').filter(Boolean).map(parse).filter(Boolean), last = c.lines.length ? (c.lines[c.lines.length - 1].fetchedAt || 0) : -Infinity;
            lines = c.lines.concat(add);
            let inOrder = true; for (let k = 0, prev = last; k < add.length; k++) { const t = add[k].fetchedAt || 0; if (t < prev) { inOrder = false; break; } prev = t; }
            if (!inOrder) lines.sort(byAt);
            const tw = proofWindows(buf, c.size, st.size, 2), base = c.wins.slice(0, PROOF_SAMPLES + 2), tails = c.wins.slice(PROOF_SAMPLES + 2).concat(tw);
            wins = base.concat(tails.slice(Math.max(0, tails.length - (PROOF_MAX - base.length))));
            this.tailReads = (this.tailReads || 0) + 1;
          }
        }
      } catch { lines = null; } finally { if (fd !== null) fd.close(); }
    }
    let endsNl = true;
    if (!lines) {
      lines = []; wins = [];
      let buf = null;
      try { buf = this._readAll(fp); } catch (e) {
        if (e && e.code === 'ENOENT') { this._lastRead = { key: identityKey, sig: 'absent' }; if (this._meta) this._meta.delete(identityKey); return []; }   // gone since its stat: absent, nothing kept
        this._notRead(identityKey, fp, e, sigOf(st));   // B-6604: NOT READ IS NEVER EMPTY — nothing enters the cache, nothing lands (throws)
      }
      try { const text = buf.toString('utf-8'); endsNl = !text.length || text.endsWith('\n'); lines = text.split('\n').filter(Boolean).map(parse).filter(Boolean); wins = proofWindows(buf, 0, buf.length, PROOF_SAMPLES); } catch { wins = null; }
      lines.sort(byAt);
      this.wholeReads = (this.wholeReads || 0) + 1;
      if (!this.wholeReadsOf) this.wholeReadsOf = new Map(); this.wholeReadsOf.set(identityKey, (this.wholeReadsOf.get(identityKey) || 0) + 1);
    }
    if (this._notReadMarks) this._notReadMarks.delete(fp);   // B-6604: read — its not-read mark goes
    this._cachePut(identityKey, st, lines, wins, endsNl);
    return lines;
  }
  /** The lines of an identity and the stat they are of → the line cache (as it admits them) and the meta. */
  _cachePut(identityKey, st, lines, wins, endsNl) {
    this._lineCache.delete(identityKey);
    this._lineCache.set(identityKey, { mtimeMs: st.mtimeMs, size: st.size, ino: st.ino, btime: st.birthtimeMs || 0, sig: sigOf(st), endsNl, lines, wins, usedAt: Date.now() });
    // r2 (verify #3/#11): every identity asked for in the last 30 min stays (a sweep reads each one — a byte
    // LRU under the live set re-parsed every file on the loop every sweep); the floor applies to idle ones
    const r = evictIdle(this._lineCache, { floorBytes: ESTIMATOR_LINES_MAX_BYTES, maxEntries: 256, idleMs: ESTIMATOR_LINES_IDLE_MS, liveMaxBytes: ESTIMATOR_LIVE_MAX_BYTES, ...(this.linesLiveMaxBytes ? { liveMaxBytes: this.linesLiveMaxBytes } : {}) /* a suite's scaled cap (round 3) */, now: Date.now(), sizeOf: (e) => e.size, usedAt: (e) => e.usedAt });
    this._lineBytes = r.bytes; this._lineLive = r.live; this._lineLiveEvicted = (this._lineLiveEvicted || 0) + r.liveEvicted;
    this._readDone(identityKey, st, lines, wins, endsNl);
  }
  /** After every read of an identity's lines: the read's own stat (a fold's proof of what it read — round 3: «moved» is a
   *  statement about the file since the fold began, never «the cache has no entry») and the identity's meta (kept whether or
   *  not the cache admitted the lines: the account walk and the estimate's anchor read it, not the file). */
  _readDone(key, st, lines, wins = null, endsNl = true) {
    const sig = sigOf(st); this._lastRead = { key, sig };
    if (!this._meta) this._meta = new Map();
    const m = this._meta.get(key); if (!m || m.sig !== sig) { this._meta.set(key, { sig, ino: st.ino, btime: st.birthtimeMs || 0, size: st.size, endsNl, wins, ...linesMeta(lines, UP.keepSince(Date.now())) }); if (this._predictMemo) this._predictMemo.clear(); }
  }
  /** The identity's meta now: by its file's signature (one stat), else one read of its lines. */
  _metaOf(key) {
    let st = null; try { st = this._stat(this._file(key), key); } catch { }
    const m = this._meta && this._meta.get(key);
    if (m && m.sig === sigOf(st)) return m;
    if (!st) return null;
    if (this._notReadHeld(this._file(key), sigOf(st))) return null;   // B-6604: inside its not-read window: no meta, no read (its one stat only)
    // a grown file whose meta's proof holds (the same inode and birth time, every proof window read back equal — lines()'s rule):
    // its appended records extend the meta — an anchor sweep's one record costs a tail read, never the file
    if (m && m.wins && m.ino === st.ino && (m.btime || 0) === (st.birthtimeMs || 0) && st.size > m.size && m.endsNl) { const r = this._metaTail(key, m, st); if (r) return r; }
    // round 4 (small 1): a whole read for the meta only inside the turn's cold-read budget (an estimate poll or a pool eval after a
    // rewrite never reads every identity whole in one call) — past it: no meta this turn (the pool's basis reads that as not ready)
    if ((this._coldBytes || 0) >= COLD_READ_TURN_BYTES) return null;
    const w0 = this.wholeReads || 0; try { this.lines(key); } catch { return null; }   // B-6604: not read — no meta this turn, never an empty one
    if ((this.wholeReads || 0) !== w0) this._coldSpent(st.size);
    return (this._meta && this._meta.get(key)) || null;
  }
  _metaTail(key, m, st) {
    let fd = null;
    try {
      fd = this._openRead(this._file(key));
      for (const [off, want] of m.wins) { const got = Buffer.alloc(want.length); if (fd.read(got, 0, want.length, off) !== want.length || !got.equals(want)) return null; }
      const len = st.size - m.size, buf = Buffer.alloc(len); let got = 0;
      while (got < len) { const n = fd.read(buf, got, len - got, m.size + got); if (!n) break; got += n; }
      const text = buf.toString('utf-8', 0, got); if (got !== len || !text.endsWith('\n')) return null;
      const add = []; for (const l of text.split('\n')) { if (!l) continue; try { add.push(JSON.parse(l)); } catch { } }
      const tw = proofWindows(buf, m.size, st.size, 2), base = m.wins.slice(0, PROOF_SAMPLES + 2), tails = m.wins.slice(PROOF_SAMPLES + 2).concat(tw);
      const nm = this._metaGrown(key, m, add, st, base.concat(tails.slice(Math.max(0, tails.length - (PROOF_MAX - base.length)))));
      this.metaTailReads = (this.metaTailReads || 0) + 1;
      return nm;
    } catch { return null; } finally { if (fd !== null) fd.close(); }
  }
  /** An identity's meta and the records behind it (its file's tail as read back, or — B-f8f8 — the hub's own line as it was queued). */
  _metaGrown(key, m, add, st, wins) {
    const named = new Set(m.named); let { lastTs, lastGlobalTs, last } = m;
    for (const l of add) { const ts = l.ts || l.fetchedAt || 0; if (ts > lastTs) lastTs = ts; if (l.accountId === undefined || l.accountId === null || l.accountId === '__global__') { if (ts > lastGlobalTs) lastGlobalTs = ts; } else named.add(l.accountId); if (!last || (l.fetchedAt || 0) >= (last.fetchedAt || 0)) last = l; }
    // law B1 (the look of 2026-11-15): a meta GROWN by its tail keeps the pairs it had and adds the tail's — one pair set,
    // whatever road read the file (it lost them: the verdict fell to learning, an OFF lane of 80 read ON with 40)
    const since = UP.keepSince(Date.now()), predict = (m.predict || []).filter((p) => p.t >= since);
    for (const l of add) if (l && l.calib) for (const p of UP.pairsOf(l, since)) predict.push(p);
    const nm = { sig: sigOf(st), ino: st.ino, btime: st.birthtimeMs || 0, size: st.size, endsNl: true, wins, named: [...named], lastTs, lastGlobalTs, last, n: m.n + add.length, predict };
    if (this._predictMemo) this._predictMemo.clear();
    this._meta.set(key, nm);
    return nm;
  }
  /** The census row (anchor-file bytes; the parsed lines cost ~1.6× that, measured on the owner's snapshot). */
  /** B-360d (A) (主开发 r1358): the memory census's tick — the idle trim with no newcomer (a cache drop; the live set is the put's). */
  lineCacheTrim(now = Date.now()) {
    const t0 = performance.now(), before = this._lineBytes || 0;
    const r = evictIdle(this._lineCache, { floorBytes: ESTIMATOR_LINES_MAX_BYTES, maxEntries: 256, idleMs: ESTIMATOR_LINES_IDLE_MS, liveMaxBytes: Infinity, now, sizeOf: (e) => e.size, usedAt: (e) => e.usedAt });
    this._lineBytes = r.bytes; this._lineLive = r.live;
    return { evicted: r.evicted, freedBytes: Math.max(0, before - r.bytes), ms: performance.now() - t0, entries: this._lineCache.size };
  }
  /** B-360d (A): TWO ROWS, each against its own ceiling — idle identities (the 32 MB floor) and the live ones (the put's 128 MB). */
  lineCacheCensus(now = Date.now()) {
    let idleB = 0, idleN = 0, liveB = 0, liveN = 0;
    for (const e of this._lineCache.values()) { const b = e.size || 0; if (now - (e.usedAt || 0) < ESTIMATOR_LINES_IDLE_MS) { liveB += b; liveN++; } else { idleB += b; idleN++; } }
    const liveMax = this.linesLiveMaxBytes || ESTIMATOR_LIVE_MAX_BYTES;
    return [
      cacheRow('estimator anchor lines (idle)', { bytes: idleB, count: idleN, unit: 'identities', ceiling: ESTIMATOR_LINES_MAX_BYTES, enforced: { by: ['src/usage-estimator.js#lines', 'src/usage-estimator.js#lineCacheTrim'], when: 'at every read of an identity, and at the memory census tick (a minute): idle identities go oldest-first past the floor' }, basis: `anchor-file bytes of identities not read for ${ESTIMATOR_LINES_IDLE_MS / 60e3} min` }),
      cacheRow('estimator anchor lines (live)', { bytes: liveB, count: liveN, unit: 'identities', ceiling: liveMax, enforced: { by: ['src/usage-estimator.js#lines'], when: 'at every read: past the ceiling a newcomer is served and not kept, then the oldest-touched go' }, basis: `anchor-file bytes of identities read in the last ${ESTIMATOR_LINES_IDLE_MS / 60e3} min${this._lineLiveEvicted ? ', ' + this._lineLiveEvicted + ' live evicted past it' : ''}` }),
    ];
  }
  // Every account id this identity has EVER anchored under — ledger events
  // for removed/re-added subs live under their old ids. '__global__' is the
  // ONE reassignable id (a machine /login switch hands it to a DIFFERENT
  // identity): historical anchor lines must not union it in forever, or
  // identity X's odometer counts identity Y's post-switch machine-login spend
  // — it joins only via `extra` (the CURRENT identity-group mapping).
  accountIdsFor(identityKey, extra = [], lines = null) {
    const ids = new Set(extra.filter(Boolean));
    // ② of the 2.340.0 calibration batch: an org-merged identity (machine
    // login + named sub) was EXCLUDING '__global__' the moment any named id
    // existed — every global-login session's spend vanished from the
    // identity's cost while its utilization still moved = systematic
    // under-estimate (the burst-interval -20..-45% audit). If the identity
    // was EVER anchored through the global login, it IS the machine org:
    // include the pseudo-account always.
    // ROUND 3: from the identity's meta (its file's signature) or the fold's own lines — a file the line cache does not admit
    // is never read whole again for its ids
    const m = lines ? linesMeta(lines) : (this._metaOf(identityKey) || { named: [], lastGlobalTs: 0, lastTs: 0 });
    for (const id of m.named) ids.add(id);
    const { lastGlobalTs, lastTs } = m;
    // RECENCY GATE (the 2.263 reassignment concern, kept): a machine login
    // moved to another org stops producing __global__ anchors here — after
    // 14 days of stream time without one, stop unioning (the ≤14d overlap
    // over-counts for THIS identity = conservative, safe direction).
    // WHOSE machine login it is, the identity's own prefix says (`codex:__global__`): a line with no account is that program's. Codex's was given Claude's
    // `__global__`, so what Claude's CLI login spent moved the estimate of Codex's (found beside 主开发 r19564)
    if (!ids.size || (lastGlobalTs && lastTs - lastGlobalTs < 14 * 86400e3)) ids.add(require('./backend-caps.js').globalUsageKeyOf(String(identityKey).split(':')[0]));
    return [...ids];
  }
  ratesFor(identityKey) {
    if (!this._seeded) this._seedRates();
    // TTL 10min (not only invalidate-on-anchor): the LEDGER keeps backfilling
    // between anchors (late-scanned workflow transcripts), and learn-time
    // live-cost recomputation should see it without waiting for a new anchor.
    const c = this._rateCache.get(identityKey);
    const loading = this._ledgerLoading();
    if (c && (loading || (!c.partial && !c.stale && Date.now() - c.at < rateTtlMs(identityKey)) || this._rowsComing())) return c.rates; // B-9a2a: no relearn while the hub's own rows are on their way in, it would be learned again · B3: the TTL SPREAD per identity (a whole population never relearns in one pass)
    // A RELEARN HOLDS THE LOOP A SLICE A TURN (lane usage-relearn-stepped — the owner's bench: one identity of 11 286 pairs held
    // the loop 106 ms, a tick 0.69 s): ONE fold an identity, RELEARN_STEP_LINES lines a turn; the rates it has are served
    // meanwhile (none yet ⇒ «still learning»: null — no estimate, no burn claim, no calib); a fold that ends inside its first
    // slice (most identities) answers at once. THE BOUND (round 2, MUST 4 — measured): before its first slice a fold walks its
    // identity's lines whole once (the fetched map, the distinct ids; accountIdsFor) and a cold file is read whole — 6.7–8.5 ms
    // at 11 286 lines (the owner's largest), 37–62 ms at 200 000, 256–333 ms at 700 000; past the live cap (128 MB of anchor
    // files) a handler asking every identity re-reads the evicted ones whole (1.3 s at 27 × 20 000 lines). Commit B: more in
    // every cell.
    const f = this._relearn(identityKey, !!loading);
    if (f && f.rates) return f.rates;
    return c ? c.rates : null;
  }
  /** THE SYNCHRONOUS LEARN — the boot migration's road only (ledger-slot-backfill re-learns and writes before the hub serves). */
  learnNow(identityKey) {
    const f = this._folds && this._folds.get(identityKey); if (f) this._foldEnd(f, false);
    const at = Date.now(), lines = this.lines(identityKey), rates = learnRates(lines, { priors: this.priorsFor(identityKey), costFn: this._costFn(this.accountIdsFor(identityKey, [], lines)) });
    this._rateCache.set(identityKey, { rates, at }); this._ratesLanded(identityKey);
    const unread = this._persistRates(identityKey, rates, lines.length);
    if (unread && unread.notRead) throw unread;   // B-6604 follow (主开发 r11852 F1): the boot's relearn never records itself done with nothing written — a persist whose read of the rates file did not land is a throw here (not read, its code): the pass is not recorded and runs again at the next start
    return rates;
  }
  /** ONE FOLD AN IDENTITY, ONE BUDGET A TURN: a fold costs its pairs RELEARN_CHUNK_LINES at a time, drawn from the loop turn's
   *  budget (RELEARN_STEP_LINES lines — shared by every ask in the turn and the one fold scheduler, so a GET that finds every
   *  identity stale after an anchor sweep's invalidation still holds the loop one slice, never a slice an identity); judged
   *  before every chunk after its first (the memo's epoch and the identity's lines — a move abandons it, the next ask starts a
   *  new one: never a fold over two ledgers or two line sets); the fit at the end, the rates swapped in. `loading` = the boot
   *  warm or a prime is on: the anchors' frozen costSince only (lane ledger-dedup-law r2 — NO LEARNED RATE FROM A PARTIAL
   *  LEDGER), never persisted, learned again live after. */
  _relearn(identityKey, loading) {
    if (!this._folds) { this._folds = new Map(); this._relearnQueue = []; }
    if (this._closed) return null;
    const run = this._folds.get(identityKey);
    if (run && !run.done && run.loading === loading) { if (this._relearnQueue.length) this._armTurn(); return run; } // a second ask joins the fold in flight (and arms a turn if none is: round 6 — a turn that spent nothing arms none)
    if (run) this._foldEnd(run, false);
    const ff = this._foldFail && this._foldFail.get(identityKey);
    if (ff && Date.now() < ff.retryAt && ff.sig === this._sigNow(identityKey)) return null; // a fold that threw: its last rates served until the backoff ends (small 3) — or until its file changes (round 3, small 4: the repair is tried at once)
    const { costMemoEpoch } = require('./usage-anchors.js');
    const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory;
    const epochNow = () => { try { return costMemoEpoch(uh); } catch { return null; } };
    // THE FOLD'S OWN INPUTS (round 2, MUST 3): the memo's epoch and THE IDENTITY'S LINES — the anchor file as the fold read it.
    // An invalidation that leaves both abandons nothing: it marks the fold `dirty`, its landing stale at once.
    // A FOLD OWNS WHAT IT FOLDS (round 3, the MUST — past the line cache's 128 MB live cap the cache refuses a newcomer, and
    // round 2's fold took «no cache entry» for «moved»: never landed, read whole at every ask): the fold holds the lines it read
    // and the signature of the file it read them from, for its own life. ONE fold at a time holds lines the cache did NOT admit
    // (the cap's only overdraft: one identity's lines) — a cold identity asked while another such fold runs is queued UNREAD
    // and opens when it ends.
    const f = { key: identityKey, loading, ep: loading ? null : epochNow(), file: null, at: Date.now(), done: false, dirty: false, rates: null, chunks: 0, nLines: 0, steps: null };
    // AN IDENTITY WITH NO RATES GOES BEFORE ONE THAT HAS (round 5 — a cold boot under a row a second: every row invalidated every
    // identity, the landed small ones re-folded first and the large never-learned ones starved): `first` = no rates to serve
    f.first = !((this._rateCache.get(identityKey) || {}).rates);
    f.moved = () => this._folds.get(identityKey) !== f || (!loading && epochNow() !== f.ep) || this._sigNow(identityKey) !== f.file;
    f.open = () => {
      const w0 = this.wholeReads || 0;
      const lines = this.lines(identityKey), lr = this._lastRead && this._lastRead.key === identityKey ? this._lastRead : null;
      f.file = lr ? lr.sig : this._sigNow(identityKey); f.nLines = lines.length; f.at = Date.now(); f.lines = lines; f.dirty = this._invAfterView(identityKey); // an open clears only an invalidation that is in the bytes it reads (round 4, small 2): outside a view every one before the open is; through a view, one that landed after the view's read stays on the fold and its landing is stale (r11615 M1)
      f.own = !this._lineCache.has(identityKey); if (f.own) this._ownFold = f; // its lines are the fold's alone (the cache refused them)
      f.lastAt = 0; for (const l of lines) if ((l.fetchedAt || 0) > f.lastAt) f.lastAt = l.fetchedAt || 0;
      f.ids = this.accountIdsFor(identityKey, [], lines);
      try { f.seq0 = !loading && uh && typeof uh.arrivalSeq === 'function' ? uh.arrivalSeq() : null; } catch { f.seq0 = null; }
      // learn-time LIVE cost recomputation (see extractPairs) — the frozen costSince snapshots under-count fast burns whose ledger
      // events land after the sweep; the live ledger heals them retroactively (while loading: the frozen ones only)
      f.steps = _extractPairsSteps(lines, { costFn: loading ? null : this._costFn(f.ids), priors: this.priorsFor(f.key) }, RELEARN_CHUNK_LINES);
      if ((this.wholeReads || 0) !== w0) { let sz = 0; try { sz = this._stat(this._file(identityKey)).size; } catch { } this._coldSpent(sz); } // this turn's cold reads (a budget of COLD_READ_TURN_BYTES)
    };
    f.late = () => { // round 3 (small 1): a row of its accounts that ARRIVED mid-fold with a ts inside its anchors' span (the hub's own session rows bring no invalidation) — the landing is a mix of two ledger states: stale at once
      if (f.loading || f.seq0 == null || !uh || typeof uh.arrivalsFor !== 'function') return false;
      let r = null; try { r = uh.arrivalsFor(f.seq0, f.ids, null, f.lastAt); } catch { r = null; }
      return r === null || r.length > 0;
    };
    // …and a cold-read budget a turn (round 3 — the owner's shape × 8: a turn may not open every queued cold identity at once)
    const own = this._ownFold && !this._ownFold.done && this._ownFold !== f ? this._ownFold : null;
    // 主开发 r11552 ((B), by the count of the middle's moved legs): THE ASK KEEPS THE RELEASE's ROAD — its open, synchronous, inside the
    // turn's cold-read budget (COLD_READ_TURN_BYTES): a limit named in the kb beside basisRaw's and the backoff check's reads
    const cachedNow = this._readsNoFile(identityKey); // unchanged (no read) or provably grown (its tail) — never cold (round 4, small 3); a REWRITE is cold (round 5)
    const firstsWaiting = !f.first && this._firstsQueued();
    if (!firstsWaiting && !this._keptLacks(identityKey) && (cachedNow || (!own && (this._coldBytes || 0) < COLD_READ_TURN_BYTES))) { try { f.open(); } catch (e) { this._foldThrew(identityKey, e); return null; } } // B-6604: an open whose read failed ends as a throw (its last rates served, marked stale; a backoff) · a cached identity (no read), or a cold read inside the turn's budget: open now — a re-fold never while a first learn waits
    this._folds.set(identityKey, f);
    this.foldsStarted = (this.foldsStarted || 0) + 1;
    if (firstsWaiting || !this._foldRun(f)) { this._relearnQueue.push(f); } // a re-fold waits in the queue while a first learn does
    this._armTurn(); // the turn's budget is reset at the next turn (and the queue folded there)
    return f;
  }
  /** The fold's chunks while the turn's budget lasts → true when it ended (landed or abandoned). */
  _foldRun(f) {
    const step = this.relearnStepLines || RELEARN_STEP_LINES;
    if (this._turnLeft === undefined) this._turnLeft = step;
    try {
      for (;;) {
        if (f.done) return true;
        if (this._view && this._view.failed && this._view.failed.has(this._file(f.key))) return false;   // r11678 E1: its file could not be read this turn (not absent): it waits, nothing lands
        if (!f.steps) { const own = this._ownFold && !this._ownFold.done && this._ownFold !== f; if (own || this._viewLacks(f.key) || this._keptLacks(f.key) || (!this._readsNoFile(f.key) && (this._coldBytes || 0) >= COLD_READ_TURN_BYTES) || (!f.first && this._firstsQueued(f))) return false; f.open(); } // queued unread: opens when the fold that holds uncached lines ended, inside the turn's cold-read budget, a re-fold after the first learns
        if (f.chunks && this._ownJudge(f)) return true; // the cache let its lines go mid-fold: yielded (another holds the slot)
        if (f.chunks && f.moved()) { if (this._sigNow(f.key) !== f.file) { if (!this._movedN) this._movedN = new Map(); this._movedN.set(f.key, (this._movedN.get(f.key) || 0) + 1); } this._foldEnd(f, false); this.foldsAbandoned = (this.foldsAbandoned || 0) + 1; return true; } // abandoned: the next ask folds again (a moved file counted: the basis line's reason — round 6)
        if (this._turnLeft <= 0) return false;
        f.chunks++; this._turnLeft -= RELEARN_CHUNK_LINES;
        const r = f.steps.next();
        if (!r.done) continue;
        const rates = _fitRates(r.value, this.priorsFor(f.key));
        f.rates = rates; this._foldEnd(f, true);
        if (f.loading) this._rateCache.set(f.key, { rates, at: Date.now(), partial: true });
        else { const stale = f.dirty || f.late(); this._rateCache.set(f.key, { rates, at: f.at, t: performance.now(), ...(stale ? { stale: true } : {}) }); if (!this._rowsComing()) this._persistRates(f.key, rates, f.nLines); if (stale) this.landedStale = (this.landedStale || 0) + 1; }
        if (this._movedN) this._movedN.delete(f.key);
        this._ratesLanded(f.key); // round 2 (MUST 2): every estimate built on this identity's earlier rates — or on none — goes
        if (this._foldFail) this._foldFail.delete(f.key);
        return true;
      }
    } catch (e) { this._foldEnd(f, false); this._foldThrew(f.key, e); return true; }
  }
  _foldEnd(f, landed) { f.done = true; if (this._folds && this._folds.get(f.key) === f) this._folds.delete(f.key); if (!landed) f.rates = null; if (this._ownFold === f) { this._ownFold = null; if (this._relearnQueue && this._relearnQueue.length) this._armTurn(); } }
  /** THE TURN'S COLD-READ BUDGET (round 3; round 4 — the meta's whole reads count too): `bytes` read whole this turn; the
   *  count resets at the next turn whether or not a relearn is queued. */
  _coldSpent(bytes) {
    this._coldBytes = (this._coldBytes || 0) + bytes;
    if (!this._coldResetArmed) { this._coldResetArmed = true; (this.relearnNext || ((fn) => setImmediate(fn)))(() => { this._coldResetArmed = false; this._coldBytes = 0; }); }
  }
  /** A FOLD'S OWNERSHIP (round 4 at every chunk; round 6 also at every turn's start): a fold whose lines the cache let go
   *  (evictIdle's live block) holds them alone now — it takes the one slot if free, else it YIELDS (ended, its lines let go,
   *  refolded at its next ask): ONE fold at a time holds lines the cache does not. → true when it yielded. */
  _ownJudge(f) {
    if (f.done || !f.steps || f.own || this._lineCache.get(f.key)?.lines === f.lines) return false;
    if (this._ownFold && !this._ownFold.done && this._ownFold !== f) { this._foldEnd(f, false); this.foldsYielded = (this.foldsYielded || 0) + 1; return true; }
    f.own = true; this._ownFold = f; return false;
  }
  /** What a fold that has not moved waits for — from the state, never a guess (round 6). */
  _waitWhy(f) {
    if (!f) return 'no fold of it under way';
    const ahead = this._aheadOf(f), first = (n) => `${n} fold${n === 1 ? '' : 's'} ahead of it`; // follow-up: the state AND why it stalls
    if (f.steps) return `its fold is still running (${f.chunks} of ${Math.max(1, Math.ceil(f.nLines / RELEARN_CHUNK_LINES))} chunks)${ahead ? ` — each turn's budget goes first to the ${first(ahead)}` : ''}`;
    const own = this._ownFold && !this._ownFold.done && this._ownFold !== f ? this._ownFold : null;
    if (own) return `it waits behind ${own.key}'s fold (the one fold that holds lines outside the cache)`;
    if (!f.first && this._firstsQueued(f)) return 'it waits for the first learns queued before it';
    if (this._view && this._view.failed && this._view.failed.has(this._file(f.key))) return 'its file could not be read this turn (not absent): it waits';   // r11678 E1
    if (this._viewLacks(f.key)) return "it waits for the next turn's read of its file (off the loop)";   // r11467 (3)
    if ((this._coldBytes || 0) >= COLD_READ_TURN_BYTES && !this._readsNoFile(f.key)) return "it waits for a turn's cold-read budget";
    return ahead ? `it is queued behind ${ahead} fold${ahead === 1 ? '' : 's'} that spend each turn's budget first` : 'it is queued: it opens at the next turn';
  }
  /** How many queued folds the turn runs before `f` (the turn's own order). */
  _aheadOf(f) { // the ledger-boot-load follow-up (5): the turn's own STABLE sort over the queue — a fold tied with `f` that was queued before it is ahead too
    const holder = this._ownFold && !this._ownFold.done ? this._ownFold : null;
    const Q = (this._relearnQueue || []).filter((q) => !q.done); if (!Q.includes(f)) Q.push(f);
    return Q.sort(foldOrder(holder)).indexOf(f);
  }
  /** An idle turn (round 6 follow-up): ONE retry armed — RELEARN_IDLE_RETRY_MS on an unref'd timer (`relearnIdleNext`, a test's
   *  seam) — so owed folds never wait for an ask that may not come; the next ask or a fold's end arms a turn sooner. */
  _idleRetry() {
    if (this._idleRetryArmed) return; this._idleRetryArmed = true;
    (this.relearnIdleNext || ((fn) => { const t = setTimeout(fn, RELEARN_IDLE_RETRY_MS); t.unref?.(); }))(() => { this._idleRetryArmed = false; if (!this._closed && this._relearnQueue && this._relearnQueue.length) this._armTurn(); });
  }
  /** A turn that spent nothing while `n` folds are owed (round 6): counted, said once a process — never a silent stall. */
  _turnIdle(head, n) {
    this.turnsIdle = (this.turnsIdle || 0) + 1;
    if (this._idleSaid) return; this._idleSaid = true;
    try { console.warn(`[usage] a relearn turn spent nothing with ${n} folds owed — its head ${head.key}: ${this._waitWhy(head)}`); } catch { }
  }
  /** A first learn still queued (another than `but`) — a re-fold waits behind it (round 5). */
  _firstsQueued(but = null) { return !!(this._relearnQueue && this._relearnQueue.some((q) => q.first && !q.done && q !== but)); }
  /** Opening `key` reads no file whole: the cache holds it unchanged, or it only grew (its tail, under the proof) — a rewrite is a
   *  cold read, bound by the turn's budget (round 5, small: the 4 MB stop did not bind a cached identity's open after a rewrite). */
  _readsNoFile(key) {
    const e = this._lineCache.get(key); if (!e) return false;
    let st = null; try { st = this._stat(this._file(key), key); } catch { return false; }
    if (this._keeps(this._file(key))) return e.sig === sigOf(st);   // B-f8f8: kept lines are current or they are not here — no tail to read
    return e.sig === sigOf(st) || (e.ino === st.ino && (e.btime || 0) === (st.birthtimeMs || 0) && st.size > e.size && e.endsNl);
  }
  // ── NOT READ IS NEVER EMPTY (row B-6604, 主开发 r11680 / r11681, lane hub-loop-stalls) ──
  // A read of an anchors file or of the rates file that failed for a cause other than «no such file» THROWS a not-read error and
  // keeps a mark (its code, the file's signature at the failure, the next try's time — 5 s doubling to 5 min, the fold backoff's
  // own numbers): inside that window every ask of the file costs its one stat and no read, whoever asks (no stat either where the
  // STAT failed — no signature to move: _stat, r11852 F3); a signature that moved reads again at once. Nothing enters the cache, nothing lands, nothing is written; the last rates stay, marked stale. Said
  // ONCE a process a file: the identity's key (the rates file by that name), the code beside it — never a label, never a path.
  _notRead(identityKey, fp, e, sig) {
    if (e && e.code === UNREAD) throw e;   // B-f8f8: its first read is on its way off the loop — no failure, no mark, nothing said
    if (!this._notReadMarks) this._notReadMarks = new Map();
    const was = this._notReadMarks.get(fp), n = was && was.fresh ? was.n : (was ? was.n : 0) + 1, code = String((e && e.code) || 'error').slice(0, 40);
    // 主开发 r11886 (2): a FRESH mark (a failed stat's, opened by _stat) is taken over with its window unchanged — its length AND its end
    // (retryAt): the takeover never restarts the window from the reader's ask
    const retryAt = was && was.fresh ? was.retryAt : Date.now() + Math.min(FOLD_RETRY_MAX_MS, FOLD_RETRY_MS * 2 ** (n - 1)), wait = Math.max(0, retryAt - Date.now());
    this._notReadMarks.set(fp, { code, sig, retryAt, n });
    this.notReadN = (this.notReadN || 0) + 1;
    if (identityKey) { const c = this._rateCache.get(identityKey); if (c) c.stale = true; }   // the last rates stay, marked stale
    if (!this._notReadSaid) this._notReadSaid = new Set();
    if (!this._notReadSaid.has(fp)) { this._notReadSaid.add(fp); try { console.warn(`[usage] ${identityKey ? `the anchors of ${identityKey}` : 'the rates file'} could not be read (${code}) — nothing is learned or written from it${identityKey ? '; its last rates are served' : ''}; read again after ${Math.round(wait / 1000)} s, then doubling to ≤ ${FOLD_RETRY_MAX_MS / 60e3} min${this._keeps(fp) ? '' : ' (or at once when the file changes)'}`); } catch { } }
    throw notReadError(code);
  }
  /** The not-read mark of `fp` while its window stands and its signature is `sig` → the mark | null (read it). */
  _notReadHeld(fp, sig) { const m = this._notReadMarks && this._notReadMarks.get(fp); return m && !m.fresh && m.sig === sig && Date.now() < m.retryAt ? m : null; }   // a `fresh` mark (a failed stat's, opened by _stat) is not held yet: its reader says it (_notRead)
  /** B-6604: the rates file for the seed or a persist → its bytes | null («no such file»); any other failure throws not read. */
  _readRates(fp) {
    if (this._view && this._view.failed && this._view.failed.has(fp)) {   // its view's read failed: not read — no stat, no read on the loop for it
      const code = (this._view.codes && this._view.codes.get(fp)) || 'error', m = this._notReadMarks && this._notReadMarks.get(fp);
      if (m && Date.now() < m.retryAt) throw notReadError(m.code);   // its window stands: no new mark
      this._notRead(null, fp, { code }, `error:${code}`);
    }
    let st = null, err = null; try { st = this._stat(fp); } catch (e) { if (e && e.code === 'ENOENT') return null; err = e; }
    const sig = st ? sigOf(st) : `error:${(err && err.code) || 'error'}`, held = this._notReadHeld(fp, sig);
    if (held) throw notReadError(held.code);
    if (err) this._notRead(null, fp, err, sig);
    let b = null; try { b = this._readAll(fp); } catch (e) { if (e && e.code === 'ENOENT') return null; this._notRead(null, fp, e, sig); }
    if (this._notReadMarks) this._notReadMarks.delete(fp);
    return b;
  }
  // ── THE VIEW (B-360d part 3 U1, 主开发 r1459: the 60-s sweep's step reads no file on the loop, a stat included) ──
  // viewFor(key) reads OFF the loop what this estimator's synchronous readers will ask of ONE identity's anchors file — its stat
  // and the bytes its line cache and its meta prove they need (their proof windows and the appended tail; the whole file when
  // either has no entry or cannot prove an append) — and rates.json while it is unread; withView(view, fn) serves those reads
  // from it while fn runs. Without a view, and for any other file, every read is the file's, as before. A byte a view does
  // not hold is read from the file and COUNTED (viewMisses): the sweep's legs hold it at 0.
  _stat(fp, key = null) {
    const v = this._view && this._view.files.get(fp); if (v) { if (!v.st) throw Object.assign(new Error(`ENOENT: no such file (the view): ${fp}`), { code: 'ENOENT' }); return v.st; }
    if (this._keeps(fp)) {   // B-f8f8: the hub's own lines are known here — no look at the file, its times included
      const K = this._kept.get(fp); if (!K) throw this._keptAsk(key, fp);
      if (!K.st) throw Object.assign(new Error(`ENOENT: no such file (kept): ${fp}`), { code: 'ENOENT' });
      return K.st;
    }
    // B-6604 follow (主开发 r11852 F3): WHERE THE STAT ITSELF FAILED THERE IS NO SIGNATURE TO MOVE — a failed stat (not «no such
    // file») opens its window HERE, whoever asked; inside it the synchronous road does not stat either (one touch a window, whoever
    // asks: the seed, a persist, the lines, the meta, the fold's open and backoff) — it answers as that stat did. The reader that
    // meets it says it and marks the rates stale (_notRead takes the mark over, its window unchanged — its length and its end: `fresh`, r11886 (2)). A mark of a failed
    // READ (its stat answered) keeps its one stat: a moved signature still reads at once
    const m = this._notReadMarks && this._notReadMarks.get(fp); if (m && m.sig.startsWith('error:') && Date.now() < m.retryAt) throw notReadError(m.code);
    try { return RR.stat(fp); } catch (e) {
      if (!(e && e.code === 'ENOENT')) {
        if (!this._notReadMarks) this._notReadMarks = new Map();
        const n = (m ? m.n : 0) + 1, code = String((e && e.code) || 'error').slice(0, 40);
        this._notReadMarks.set(fp, { code, sig: `error:${code}`, retryAt: Date.now() + Math.min(FOLD_RETRY_MAX_MS, FOLD_RETRY_MS * 2 ** (n - 1)), n, fresh: true });
      }
      throw e;
    }
  }
  _readAll(fp) {
    const v = this._view && this._view.files.get(fp);
    if (v) { if (!v.st) throw Object.assign(new Error(`ENOENT: no such file (the view): ${fp}`), { code: 'ENOENT' }); if (v.whole) return v.whole; this.viewMisses = (this.viewMisses || 0) + 1; }
    if (this._keeps(fp)) throw notReadError(UNREAD);
    return fs.readFileSync(fp);
  }
  _openRead(fp) {
    const v = this._view && this._view.files.get(fp);
    let fd = null;
    const real = () => { if (fd === null) { if (this._keeps(fp)) throw notReadError(UNREAD); fd = fs.openSync(fp, 'r'); } return fd; };
    if (!v) real();
    return {
      read: (buf, off, len, pos) => {
        if (v) { const n = viewCopy(v, buf, off, len, pos); if (n !== -1) return n; this.viewMisses = (this.viewMisses || 0) + 1; }
        return fs.readSync(real(), buf, off, len, pos);
      },
      close: () => { if (fd !== null) { try { fs.closeSync(fd); } catch { } fd = null; } },
    };
  }
  async viewFor(identityKey) {
    const fsp = fs.promises, files = new Map(), ratesFailed = new Set(), codes = new Map(), fp = this._file(identityKey), inv = this._invOf(identityKey);   // r11615 M1: the invalidations counted when its read began
    const keeps = this._keeps(fp), kept = keeps ? await this._keptView(identityKey, fp, inv).catch((err) => {   // B-f8f8: a read that failed is no view of the file, and marked as every not-read is (its next try's time)
      const code = String((err && err.code) || 'error'); ratesFailed.add(fp); codes.set(fp, code); this.viewFailed = (this.viewFailed || 0) + 1;
      if (!(err && err.notRead)) { try { this._notRead(identityKey, fp, { code }, `error:${code}`); } catch { /* the mark is what is wanted here */ } }
      return null;
    }) : null;
    if (kept) files.set(fp, kept);
    // r11615 M2: A VIEW's BYTES AND ITS STAT ARE OF ONE MOMENT — one handle and its own stat (a rename between cannot pair one file's
    // stat with another's bytes), then never a byte past that size and never fewer: a read that comes back short (a rewrite between)
    // is no view of that file — no entry (a turn's fold waits for the next turn's view; a sweep's step reads it as with no view)
    // r11678 E1: ABSENT IS THE ONE ANSWER «NO SUCH FILE» — any other failure of the open, of the handle's stat or of a read is NO
    // VIEW of that file (no entry, counted): a turn's fold waits, a sweep's step reads it as with no view; nothing lands from it
    let fh = null, failed = false; if (!keeps) { try { fh = await fsp.open(fp, 'r'); } catch (err) { fh = null; failed = !(err && err.code === 'ENOENT'); } }
    let e = { st: null, whole: null, parts: [], inv }, torn = false;
    if (fh) {
      try {
        const st = await fh.stat(); e.st = st;
        const at = async (off, len) => { const b = Buffer.alloc(len); let got = 0; while (got < len) { const r = await fh.read(b, got, len - got, off + got); if (!r.bytesRead) break; got += r.bytesRead; } if (got < len) torn = true; return { off, buf: b.subarray(0, got) }; };
        const sig = sigOf(st), c = this._lineCache.get(identityKey), m = this._meta && this._meta.get(identityKey);
        const proves = (x) => !!(x && x.wins && x.ino === st.ino && (x.btime || 0) === (st.birthtimeMs || 0) && st.size > x.size && x.endsNl);
        const need = [c, m].filter((x) => !(x && x.sig === sig));
        if (need.some((x) => !proves(x))) e.whole = (await at(0, st.size)).buf;   // the whole file AS OF ITS STAT: the stat's size, no more
        else if (need.length) {   // the parts road: every proof window and the tail lie inside the stat's size already
          for (const x of need) for (const [off, want] of x.wins) if (!torn) e.parts.push(await at(off, want.length));
          const from = Math.min(...need.map((x) => x.size));
          if (!torn) e.parts.push(await at(from, st.size - from));
        }
      } catch { failed = true; } finally { await fh.close(); }
    }
    if (failed) { e = null; this.viewFailed = (this.viewFailed || 0) + 1; } else if (torn) { e = null; this.viewTorn = (this.viewTorn || 0) + 1; }
    if (e && !keeps) files.set(fp, e);
    if (!this._seeded || !this._ratesAll) {
      const rf = path.join(this.dir, 'rates.json');
      const rm = this._notReadMarks && this._notReadMarks.get(rf);   // B-6604: inside its not-read window the view reads it not either
      let rst = null, whole = null, bad = !!(rm && Date.now() < rm.retryAt); if (bad) codes.set(rf, rm.code);
      if (!bad) { const ms = this.viewReadMs || VIEW_READ_MS; try { rst = await answered(fsp.stat(rf), ms); whole = await answered(fsp.readFile(rf), ms); } catch (err) { rst = null; whole = null; bad = !(err && err.code === 'ENOENT'); if (bad) codes.set(rf, String((err && err.code) || 'error')); } }
      if (bad) ratesFailed.add(rf); else files.set(rf, { st: rst, whole, parts: [] });   // B-6604: the rates file not read is no view of it
    }
    return { key: identityKey, files, failed: ratesFailed, codes };
  }
  // ── THE KEPT READINGS (row B-f8f8 step 1, 主开发 r18183 (2) / r18220 (5), lane hub-loop-stalls) ──
  // Every decision of a pool asks the estimate of each member, and the estimate asked that member's file of past readings on the loop: one
  // look at its times, and 13 calls more to read a line back that THE HUB ITSELF HAD JUST WRITTEN (the open, ten looks that the bytes known
  // are still the bytes, the tail, the close). One module writes these files (src/usage-anchors.js, through its one queue), and a repair of
  // this process says when it rewrote one (noteAnchorsRewritten): no other program does. So `keepWith(store)` makes this estimator their
  // KEEPER: each file is read whole ONCE, off the loop; a line of the hub's enters the kept lines and the meta IN THE STEP THAT QUEUES IT;
  // and nothing that decides looks at the file again, its times included (`_stat` answers from `_kept`, a made-up stat that moves with every
  // line — every rule that compares signatures stands as it was).
  //   NOT KNOWN: a file whose read has not landed, or was dropped, answers «not read» (UNREAD): no meta, no estimate, the raw reading decides
  //   (the pool reads its members raw meanwhile: basisRaw), and the read is on its way. A read that fails keeps B-6604's mark and its times.
  //   WHAT DROPS THEM (r18220 (5)): the kept lines are the file's and the queue's together. A write that failed leaves its line in the queue:
  //   it is a true reading and stays. A line the queue GIVES UP (its bound, on a storage that does not answer) is on no disk and never will
  //   be: `gone` drops what is kept of that file, and it is read again, off the loop. A REWRITE drops it too. A stop ends the memory with the
  //   process, and the next start reads the disk: the next sweep records the reading anew, its cost since the last line that landed.
  keepWith(store) {
    this._store = store; this._kept = new Map(); this._keptReads = new Map(); this._keptEpoch = 0;
    store.keeper = this._keeper = {
      queued: (key, line) => this._keptQueued(key, line),
      gone: (key) => this._keptDrop(this._file(key)),
      rewritten: (file) => this._keptDrop(file ? path.resolve(String(file)) : null),
    };
  }
  /** Is this file one whose lines are kept here? (never the rates file: this estimator's own) */
  _keeps(fp) { return !!this._store && fp !== path.join(this.dir, 'rates.json'); }
  /** what is kept of a file (of all: null) goes: its next ask reads it again, off the loop — a read under way begins anew (its epoch) */
  _keptDrop(fp) {
    this._keptEpoch++; this.basisGen = (this.basisGen || 0) + 1;
    for (const f of fp ? [fp] : [...this._kept.keys()]) this._kept.delete(f);
  }
  /** the stat of the kept lines: it is no file's, and it moves with every line */
  _keptStat(size, was = null) { const n = this._keptN = (this._keptN || 0) + 1; return { ino: was ? was.ino : `kept${n}`, size, mtimeMs: n, ctimeMs: n, birthtimeMs: 0 }; }
  /** A line of the hub's, in the step that queued it: the kept lines and the meta grow by it. */
  _keptQueued(key, line) {
    const fp = this._file(key), out = this._keptReads.get(fp), K = this._kept.get(fp);
    if (out) out.since.push(line);   // a read under way may not have seen it
    if (!K) return;                  // not read yet: the read brings what is queued with it
    const from = sigOf(K.st), st = this._keptStat((K.st ? K.st.size : 0) + Buffer.byteLength(line), K.st), rec = JSON.parse(line);
    this._kept.set(fp, { st });
    if (from === 'absent') { this._cachePut(key, st, [rec], null, true); return; }
    const c = this._lineCache.get(key), m = this._meta && this._meta.get(key);
    if (m && m.sig === from) this._metaGrown(key, m, [rec], st, m.wins);
    if (c && c.sig === from) {
      const last = c.lines.length ? (c.lines[c.lines.length - 1].fetchedAt || 0) : -Infinity, lines = c.lines.concat([rec]);   // a NEW array: a fold in flight keeps the one it began with
      if ((rec.fetchedAt || 0) < last) lines.sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));
      this._lineCache.set(key, { ...c, size: st.size, mtimeMs: st.mtimeMs, sig: sigOf(st), lines });
    }
  }
  /** The file's lines are not here: the read is asked (one at a time a file, none inside a failed one's window) → the «not read» to throw. */
  _keptAsk(key, fp) {
    const m = this._notReadMarks && this._notReadMarks.get(fp);
    if (m && Date.now() < m.retryAt) return notReadError(m.code);
    if (key && !this._closed && !(this._keptAsked || (this._keptAsked = new Set())).has(fp)) {
      this._keptAsked.add(fp);
      this.viewFor(key).then((view) => {
        const e = view.files.get(fp); if (!e) return;   // not read: marked (viewFor)
        if (e.whole) this._coldSpent(e.whole.length);
        this.withView(view, () => { try { this.lines(key); } catch { } });   // the lines (as the cache admits them) and the meta, from the bytes in hand
        this.basisGen = (this.basisGen || 0) + 1;   // a member read raw until now is known: the pools' basis is decided again at its next read
      }).catch(() => { }).finally(() => { this._keptAsked.delete(fp); });
    }
    return notReadError(UNREAD);
  }
  /** Lines this estimator must not open now: kept files' whose lines are not here (let go by the cache, or never read) — a turn reads them. */
  _keptLacks(key) {
    const fp = this._file(key);
    if (!this._keeps(fp) || (this._view && this._view.files.has(fp))) return false;   // its view speaks (_viewLacks)
    const K = this._kept.get(fp); if (!K) return true;
    const c = this._lineCache.get(key);
    return !!K.st && !(c && c.sig === sigOf(K.st));
  }
  /** What a view holds of a kept file: its stat alone where the lines and the meta stand, else its bytes too, read off the loop. */
  async _keptView(key, fp, inv) {
    const held = this._notReadMarks && this._notReadMarks.get(fp); if (held && Date.now() < held.retryAt) throw notReadError(held.code);   // inside its window: no read, whoever asks
    const K = this._kept.get(fp), sig = K && sigOf(K.st), c = this._lineCache.get(key), m = this._meta && this._meta.get(key);
    if (K && (!K.st || (c && c.sig === sig && m && m.sig === sig))) return { st: K.st, whole: null, parts: [], inv };
    let out = this._keptReads.get(fp);
    if (!out) { out = { since: [], p: null }; this._keptReads.set(fp, out); out.p = this._keptBytes(key, fp, out).finally(() => { if (this._keptReads.get(fp) === out) this._keptReads.delete(fp); }); }
    return { ...(await out.p), parts: [], inv };
  }
  /** …ONE LOOK OUT A FILE (主开发 r18912): the bound ends the wait, never the call. While a read stands past it the file is not asked again: its next asker hears so at once, and no thread more stands there */
  _readOnce(fp) {
    const out = this._readsOut || (this._readsOut = new Set()); if (out.has(fp)) return Promise.reject(noAnswer());
    out.add(fp); const p = fs.promises.readFile(fp), home = () => { out.delete(fp); }; p.then(home, home); return answered(p, this.viewReadMs || VIEW_READ_MS);
  }
  /** THE ONE READ of a kept file, off the loop: its bytes, and behind them the lines the queue owes it that they do not hold (queued before
   *  the read, or while it was out: a line that landed meanwhile stands in the bytes or it does not, told by the line itself). */
  async _keptBytes(key, fp, out) {
    for (;;) {
      const epoch = this._keptEpoch, before = this._store.owedLines(key); out.since = [];
      let buf = null; try { buf = await this._readOnce(fp); } catch (e) { if (!(e && e.code === 'ENOENT')) throw e; }
      if (epoch !== this._keptEpoch) continue;   // dropped under the read (a rewrite, a line given up): read again
      if (this._notReadMarks) this._notReadMarks.delete(fp);
      const owed = [...before, ...out.since], had = new Set();
      if (owed.length && buf) { let at = buf.length; for (let n = owed.length + 2; n > 0 && at > 0; n--) at = buf.lastIndexOf(10, at - 1); for (const l of buf.toString('utf-8', Math.max(0, at)).split('\n')) had.add(l); }
      const missing = owed.filter((l) => !had.has(l.replace(/\n$/, ''))).join('');
      const whole = buf || missing ? Buffer.concat([buf || Buffer.alloc(0), Buffer.from((missing && buf && buf.length && buf[buf.length - 1] !== 10 ? '\n' : '') + missing)]) : null;
      if (!this._kept.has(fp)) this._kept.set(fp, { st: whole ? this._keptStat(whole.length) : null });
      const K = this._kept.get(fp);
      return { st: K.st, whole };
    }
  }
  withView(view, fn) { const was = this._view; this._view = view || null; try { return fn(); } finally { this._view = was; } }
  /** The identity's anchor file's signature now (one stat). */
  _sigNow(key) { let st = null; try { st = this._stat(this._file(key), key); } catch (e) { if (this._keeps(this._file(key)) && e && e.notRead) return 'unread'; } return sigOf(st); }   // B-f8f8: «not read yet» is never «no such file» (the pools' basis passes over an identity with none)
  /** An identity without its meta: are its lines on their way (never read, or read and not taken in yet)? Which accounts it has is not known until then */
  _metaOwed(key) { return this._keeps(this._file(key)) && this._sigNow(key) !== 'absent'; }
  /** The rates of `key` landed: its version moves — an estimate memoized on an older version (or on none) is never served again. */
  _ratesLanded(key) { if (!this._ratesVer) this._ratesVer = new Map(); this._ratesVer.set(key, (this._ratesVer.get(key) || 0) + 1); this.basisGen = (this.basisGen || 0) + 1; } // basisGen (lane account-reset-door K1): the pools' basis is decided again at its next read
  _ratesVerOf(key) { return (this._ratesVer && this._ratesVer.get(key)) || 0; }
  /** A fold that THREW (round 2, small 3 — a malformed record was restarted by every ask, silently): said once by name, the
   *  identity's last rates served, tried again after a backoff (5 s doubling ≤ 5 min); a fold that lands clears it. */
  _foldThrew(key, e) {
    this.basisGen = (this.basisGen || 0) + 1; // K1: a member whose fold threw is read raw alone — the pools' basis is decided again
    if (!this._foldFail) this._foldFail = new Map();
    const n = ((this._foldFail.get(key) || {}).n || 0) + 1, wait = Math.min(FOLD_RETRY_MAX_MS, FOLD_RETRY_MS * 2 ** (n - 1));
    this._foldFail.set(key, { n, retryAt: Date.now() + wait, why: String((e && e.message) || e).slice(0, 160), sig: this._sigNow(key) });
    this.foldsFailed = (this.foldsFailed || 0) + 1;
    if (n === 1 && !(e && e.notRead)) { try { console.warn(`[usage] the relearn of ${key} failed (${String((e && e.message) || e).slice(0, 160)}) — its last rates are served; it is tried again after ${Math.round(wait / 1000)} s, then doubling to ≤ ${FOLD_RETRY_MAX_MS / 60e3} min`); } catch { } try { global.__vsEvent?.('usage-relearn-failed', require('./account-pool-auto.js').journalWordOf(String(key).slice(0, 80))); } catch { } }
  }
  /** A RESTART DOES NOT FORGET (round 4 — rates.json was written as a snapshot for offline inspection and never read back: on
   *  master the first ask learned at once, so nothing needed it; stepped, an identity would read «still learning» for its first
   *  relearn): ONCE (and again after reloadRates), every identity's last learned rates are seeded into the rate cache, STALE — the
   *  first ask serves them while its relearn folds the new ones. */
  _seedRates() {
    let buf = null; try { buf = this._readRates(path.join(this.dir, 'rates.json')); } catch (e) { if (e && e.notRead) return; throw e; }   // B-6604: not read — not seeded; asked again after its window
    this._seeded = true;
    let all = null; try { all = JSON.parse(buf.toString('utf-8')); } catch { return; }   // absent, or read and does not parse (a damaged file): nothing seeded, as today
    let n = 0;
    for (const [k, v] of Object.entries(all || {})) { if (!v || !v.buckets || this._rateCache.has(k)) continue; this._rateCache.set(k, { rates: v.buckets, at: 0, stale: true, seeded: true }); n++; }
    this.ratesSeeded = (this.ratesSeeded || 0) + n;
  }
  /** THE POOL'S BASIS (round 4 — NO DECISION ON A MIXED BASIS): true while any of these accounts' identities cannot be estimated
   *  yet — anchors on disk but no rates (not even seeded), or no meta this turn — so a decision that compares them reads them ALL
   *  raw, never one estimated beside one raw. The ledger's own load and prime are the gate's (estimates are null for all then). */
  basisRaw(accountIds) {
    if (this._ledgerLoading()) return false;
    if (!this._learnSince) this._learnSince = new Map();
    const now = Date.now(), notReady = [];
    for (const id of accountIds || []) {
      let ik = null; try { ik = this.resolveIdentity(id)?.identityKey; } catch { } if (!ik) continue;
      if (this._sigNow(ik) === 'absent') continue; // no anchors: never estimated — raw on every basis
      const rates = this.ratesFor(ik), meta = rates ? this._metaOf(ik) : null;
      if (rates && meta) { this._learnSince.delete(ik); if (this._aloneSaid && this._aloneSaid.get(ik) !== 'estimate') this._sayBack(ik); continue; }
      // BOUNDED (round 4b — 主开发 06:00Z): a member holds its pool raw only while its first learn is UNDER WAY and young; one
      // whose fold threw, or still not ready after BASIS_HOLD_MAX_MS (its file keeps changing / no read of it any turn), is read
      // raw ALONE — the pool estimates its other members, as the release does — and said once by name
      if (!this._learnSince.has(ik)) this._learnSince.set(ik, now);
      const age = now - this._learnSince.get(ik), failed = this._foldFail && this._foldFail.get(ik);
      // round 6: the reason read from the state, never a guess (round 5 said «its file keeps changing» of files nobody touched)
      const moves = this._movedN ? this._movedN.get(ik) || 0 : 0, fold = this._folds && this._folds.get(ik);
      const why = failed ? `its fold threw (${failed.why})` : age >= (this.basisHoldMaxMs || BASIS_HOLD_MAX_MS) ? (rates ? ((this._coldBytes || 0) >= COLD_READ_TURN_BYTES ? "the turn's cold-read budget was spent when it was asked" : 'its file could not be read') : moves ? `its file changed ${moves} times since its first learn began` : this._waitWhy(fold && !fold.done ? fold : null)) : null;
      if (why) { this._sayAlone(ik, why, age, rates ? 'meta' : 'rates'); continue; }
      notReady.push(ik);
    }
    if (notReady.length && !this._basisSaid) { this._basisSaid = true; try { console.log(`[usage] the pool reads its members raw while ${notReady.length} identit${notReady.length > 1 ? 'ies are' : 'y is'} on a first learn — never one estimated beside one raw (≤ ${Math.round((this.basisHoldMaxMs || BASIS_HOLD_MAX_MS) / 1000)} s each)`); } catch { } }
    this.basisRawAsks = (this.basisRawAsks || 0) + (notReady.length ? 1 : 0);
    return notReady.length > 0;
  }
  /** A member read raw alone (round 4b): said once by name, with why — and said again when it recovers (round 5: the journal
   *  never ends on the bad news). `estimate` = its rates and meta are there but its estimate failed (the release reads it raw too). */
  _sayAlone(ik, why, age, kind = 'rates') {
    if (!this._aloneSaid) this._aloneSaid = new Map(); // ik → what it lacks: 'rates' | 'meta' (no read of its file) | 'estimate'
    if (this._aloneSaid.has(ik)) return; this._aloneSaid.set(ik, kind);
    try { console.warn(kind === 'estimate' ? `[usage] ${ik} is read raw: its estimate failed (${why}) — the pool estimates its other members` : kind === 'meta' ? `[usage] ${ik} has no read of its file after ${Math.round(age / 1000)} s (${why}) — the pool estimates its members without waiting for it` : `[usage] ${ik} has no rates after ${Math.round(age / 1000)} s (${why}) — the pool estimates its other members and reads it raw`); } catch { }
    try { global.__vsEvent?.('usage-basis-alone', require('./account-pool-auto.js').journalWordOf(String(ik).slice(0, 80))); } catch { }
  }
  _sayBack(ik) {
    const kind = this._aloneSaid && this._aloneSaid.get(ik); if (!kind) return; this._aloneSaid.delete(ik);
    try { console.log(kind === 'rates' ? `[usage] ${ik} has rates again — estimated with its pool` : `[usage] ${ik} is estimated again (${kind === 'meta' ? 'its file read' : 'its estimate no longer fails'}) — with its pool`); } catch { }
  }
  /** Let go (round 2, small 4 — a dropped estimator's fold went on and wrote rates.json after its successor): every fold in
   *  flight ends, the queue empties, nothing more is folded or persisted by this estimator (the slot backfill closes its own).
   *  One NOT closed keeps folding until its queue drains, and its copy's text is what the store writer writes last. */
  close() { this._closed = true; if (this._store && this._store.keeper === this._keeper) this._store.keeper = null; if (this._folds) for (const f of [...this._folds.values()]) this._foldEnd(f, false); if (this._relearnQueue) this._relearnQueue.length = 0; }
  /** ONE scheduler: a turn spends what the asks left of its budget on the queue's oldest folds, then resets it for the next. */
  _armTurn() {
    if (this._turnArmed) return; this._turnArmed = true;
    const next = this.relearnNext || ((fn) => setImmediate(fn));
    next(() => {
      // 主开发 r11467 (3) / r11549: THE RELEARN TURN READS NO ANCHORS FILE ON THE LOOP — its view (the sweep's step's form, viewFor) is
      // read OFF the loop first, and the turn's body reads through it; `relearnTurnView` (a suite's stepper) hands a view at once.
      // r11678 E4, the words made true: one STAT of an anchors file can still happen in the turn, for a fold opened at an ask while
      // its view was being read (older than the view; a stat, no byte)
      const body = (view) => this.withView(view, () => this._turnBody());
      if (typeof this.relearnTurnView === 'function') return body(this.relearnTurnView(this._turnKeys()));
      this._turnView().then(body, () => { this._turnArmed = false; this._turnLeft = this.relearnStepLines || RELEARN_STEP_LINES; this.turnViewsFailed = (this.turnViewsFailed || 0) + 1; });   // r11615 S2: a view that failed reads nothing on the loop — the turn ends (disarmed, the next turn's budget set) and the next ask arms one again
    });
  }
  /** The distinct identities of the queued folds (the turn's view reads their files). */
  _turnKeys() { return [...new Set((this._relearnQueue || []).filter((f) => !f.done).map((f) => f.key))]; }
  /** THE TURN's VIEW, read off the loop (r11467 (3)): every queued fold's anchors file — an OPENED fold's stat only (its lines are
   *  in hand), an UNOPENED fold's bytes as viewFor reads them (whole, or the proven tail) in the turn's own order while the turn's
   *  lines can reach it (the opened folds ahead spend them first) and the bytes read stay under the turn's cold-read budget, the rest
   *  their stat only (they wait for a later turn's view: _viewLacks — a waiting fold's file is not read again each turn) — and
   *  rates.json while it is unread. A view is a snapshot, as the sweep's: a change after it is read is seen by the next turn. */
  async _turnView() {
    const fsp = fs.promises, files = new Map(), failed = new Set(), codes = new Map(), holder = this._ownFold && !this._ownFold.done ? this._ownFold : null;
    const Q = (this._relearnQueue || []).filter((f) => !f.done).sort(foldOrder(holder));
    let bytes = 0, left = this._turnLeft ?? (this.relearnStepLines || RELEARN_STEP_LINES);   // the next turn's line budget
    for (const f of Q) {
      const fp = this._file(f.key);
      if (files.has(fp)) continue;
      if (f.steps) left -= Math.max(0, f.nLines - f.chunks * RELEARN_CHUNK_LINES);   // an opened fold ahead spends the turn's lines first
      if (!f.steps && left > 0 && bytes < COLD_READ_TURN_BYTES) {   // an unopened fold the turn can reach: its bytes
        let v = null; try { v = await this.viewFor(f.key); } catch { v = null; }
        const e = v && v.files.get(fp);
        for (const x of (v && v.failed) || []) failed.add(x);   // B-6604: the rates file its read could not read
        for (const [k, c] of (v && v.codes) || []) codes.set(k, c);
        if (e) { for (const [k, x] of v.files) if (!files.has(k)) files.set(k, x); if (e.whole) bytes += e.whole.length; continue; }
      }
      const inv = this._invOf(f.key); let st = null;
      if (this._keeps(fp)) { const K = this._kept.get(fp); if (K) files.set(fp, { st: K.st, whole: null, parts: [], inv }); continue; }   // B-f8f8: what is kept of it says whether it moved; none kept: it waits for a turn that reads it
      try { st = await fsp.stat(fp); } catch (err) { if (!(err && err.code === 'ENOENT')) { failed.add(fp); this.viewFailed = (this.viewFailed || 0) + 1; continue; } st = null; }   // r11678 E1: absent only on «no such file»; another failure: no view of that file, its fold waits (opened or not)
      files.set(fp, { st, whole: null, parts: [], inv });
    }
    if (!this._seeded || !this._ratesAll) {
      const rf = path.join(this.dir, 'rates.json');
      const rm = this._notReadMarks && this._notReadMarks.get(rf); if (rm && Date.now() < rm.retryAt && !files.has(rf)) { failed.add(rf); codes.set(rf, rm.code); }   // B-6604: inside its not-read window, not read
      if (!files.has(rf) && !failed.has(rf)) { let rst = null, whole = null, bad = false; const ms = this.viewReadMs || VIEW_READ_MS; try { rst = await answered(fsp.stat(rf), ms); whole = await answered(fsp.readFile(rf), ms); } catch (err) { rst = null; whole = null; bad = !(err && err.code === 'ENOENT'); if (bad) codes.set(rf, String((err && err.code) || 'error')); } if (bad) failed.add(rf); else files.set(rf, { st: rst, whole, parts: [] }); }   // B-6604
    }
    return { key: 'relearn-turn', turn: true, files, failed, codes };
  }
  /** A fold the turn's view holds only the stat of, whose open would read ANY byte of its file: it waits for the next turn, whose
   *  view reads it (r11549 (b)) — never a synchronous read in a relearn turn. A stat only serves an UNCHANGED cached file; one that
   *  only grew waits too, its tail read by the next turn's view under the proof (r11615 S1). Outside a turn's view: false (as before). */
  _viewLacks(key) {
    if (!this._view || !this._view.turn) return false;
    const v = this._view.files.get(this._file(key));
    if (!v) return true;   // a fold queued while the view was read (or its read came back torn): the next turn's view reads its file
    if (!v.st || v.whole || (v.parts && v.parts.length)) return false;   // no file, or its bytes in hand
    const c = this._lineCache.get(key);
    return !(c && c.sig === sigOf(v.st));
  }
  /** r11615 M1: the invalidations of `key` counted so far (invalidate raises it; a view records it when its read begins). */
  _invOf(key) { return (this._invN && this._invN.get(key)) || 0; }
  /** r11615 M1: an invalidation of `key` landed after the read of the view the open reads through began → its landing is stale. */
  _invAfterView(key) {
    const v = this._view && this._view.files.get(this._file(key));
    return !!(v && v.inv !== undefined && v.inv !== this._invOf(key));
  }
  _turnBody() {
    {
      this._turnArmed = false; this._coldBytes = 0; // a new turn: its cold-read budget
      const Q = this._relearnQueue || [], n0 = Q.length, left0 = this._turnLeft ?? (this.relearnStepLines || RELEARN_STEP_LINES);
      // THE HOLDER OF THE ONE SLOT ALWAYS RUNS (round 6 — a restart with a partial seed: a seeded identity's re-fold opened at boot
      // and took the slot for uncached lines, round 5's order put the first learns ahead of it, the head could not open, the turn
      // stopped there and the holder was never reached: 7 identities never learned). The order: the first learns (round 5), then
      // the slot's holder — it inherits the priority of the first learns that wait for its slot, ahead of every re-fold —, then
      // the re-folds, each class the smallest left first (round 2, small 5); a fold that cannot open is passed over, never a
      // wall, and a fold that ended (the slot freed) lets the turn look again from the head
      for (const f of Q) this._ownJudge(f); // every queued fold's ownership judged at the turn's start (the holder runs first: one behind it must not keep lines the cache let go)
      const holder = this._ownFold && !this._ownFold.done ? this._ownFold : null;
      if (Q.length > 1) Q.sort(foldOrder(holder));
      for (let ended = true; ended && Q.length && (this._turnLeft ?? 1) > 0;) { ended = false; for (let i = 0; i < Q.length && (this._turnLeft ?? 1) > 0; i++) if (this._foldRun(Q[i])) { Q.splice(i--, 1); ended = true; } }
      for (let k = Q.length - 1; k >= 0; k--) if (Q[k].done) Q.splice(k, 1);
      // A TURN THAT SPENDS NOTHING WHILE FOLDS ARE OWED is a defect (round 6): said once — the head and what it waits for — and
      // no next turn armed for it (a turn that cannot move would spin the loop): the next ask or a fold's end arms one
      const idle = Q.length > 0 && Q.length === n0 && left0 > 0 && (this._turnLeft ?? left0) === left0;
      if (idle) this._turnIdle(Q[0], Q.length);
      this._turnLeft = this.relearnStepLines || RELEARN_STEP_LINES; // the next turn's budget
      if (Q.length && !idle) this._armTurn(); else if (Q.length) this._idleRetry(); // follow-up: an idle turn looks again after 1 s (never a spin)
    }
  }
  /** THE FIRST LEARN IS ONE SWEEP (hotfix usage-ledger-walk ③): once per cost-memo epoch (a boot, a pricing edit, a
   *  rewritten ledger — usage-anchors costMemoEpoch) every identity's anchor pairs are costed by ONE ledger walk
   *  (usage-anchors primeCosts) before the first live relearn asks them one by one; afterwards a relearn reads the memo
   *  and walks only an interval a row entered (a new pair, a late row). */
  /** A first-learn line, said once per memo epoch and kind («slow» per phase, «dropped», «stopped»); a repeat is counted and
   *  told on the next line that is said (B r4 — a stalling loop once repeated them at every new prime). */
  _sayPrime(ep, m, say) {
    const kind = /is slow \(reading/.test(m) ? 'slow (the anchor files)' : /is slow/.test(m) ? 'slow' : /made no step/.test(m) ? 'dropped' : /stopped/.test(m) ? 'stopped' : 'said';
    const S = this._primeSaid || (this._primeSaid = { ep: undefined, kinds: new Set(), held: new Map() });
    if (S.ep !== ep) { S.ep = ep; S.kinds = new Set(); }
    if (S.kinds.has(kind)) { S.held.set(kind, (S.held.get(kind) || 0) + 1); return; }
    S.kinds.add(kind);
    let tail = '';
    if (S.held.size) { tail = ` (not said again since: ${[...S.held].map(([k, n]) => `${k} ×${n}`).join(', ')})`; S.held.clear(); }
    try { say(m + tail); } catch { }
  }
  /** The pool engine's gate asks this before it reads the ledger's signal (A2): a cold memo starts priming — and holds. */
  primeIfCold() { try { this._primePairs(); } catch { } }
  _primePairs() {
    const { costMemoEpoch, primeCostsStepped } = require('./usage-anchors.js');
    const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory;
    let ep = null; try { ep = costMemoEpoch(uh); } catch { ep = null; }
    if (ep == null || ep === this._primedEpoch || (this._priming && !this._priming.done && this._priming.epoch === ep)) return;
    const keeps = !!this._store;   // B-f8f8: kept files — the folder's identities and each one's lines are read off the loop (its own store's list, a view a step), never on the small road
    let files = keeps ? null : []; if (!keeps) { try { files = fs.readdirSync(this.dir).filter((f) => /^anchors-.*\.ndjson$/.test(f)); } catch { } }
    const pr = { epoch: ep, done: false, at: Date.now() };
    this._priming = pr;
    // a landing marks the epoch learned; so does a THROW (failed — master's road for this epoch, as A5); a stall or a moved epoch
    // leaves it UNLEARNED: the next ask starts a new stepped prime (the first learn never runs on the synchronous road)
    const land = (r) => { if (pr.done) return; pr.done = true; pr.result = r || null; if (this._priming === pr) { if (!(r && r.abandoned && !r.failed)) this._primedEpoch = ep; this._estMemo.clear(); } };
    const opts0 = this.primeOpts || {};
    const opts = { ...opts0, say: (m) => this._sayPrime(ep, m, opts0.say || ((x) => console.warn(x))) }; // the prime's lines, once an epoch
    const groupOf = (f) => { // one identity: its anchor file's pairs (a step's work — B3: never all files on the first ask)
      let key = null;
      try { const data = fs.readFileSync(path.join(this.dir, f), 'utf-8'); const nl = data.lastIndexOf('\n', data.length - 2); key = JSON.parse(data.slice(nl + 1)).identityKey || null; } catch { key = null; }
      return !key || this._file(key) !== path.join(this.dir, f) ? null : groupFor(key);
    };
    const groupFor = (key) => {
      const lines = this.lines(key), at = new Set(lines.map((l) => l.fetchedAt)), intervals = [];
      for (const l of lines) if (l && l.prevFetchedAt && l.costSince && at.has(l.prevFetchedAt) && l.fetchedAt > l.prevFetchedAt) intervals.push([l.prevFetchedAt, l.fetchedAt]);
      return intervals.length ? { ids: this.accountIdsFor(key), intervals } : null;
    };
    const finish = (groups, release) => { // the prime's own watchdog windows (round 3's «one bound» went: a slow file phase must not shorten the prime's)
      let p; try { p = primeCostsStepped(uh, groups, opts); } catch { p = null; }
      if (p && typeof p.then === 'function') p.then((r) => { land(r); release(); }, () => { land(null); release(); }); else { land(p); release(); } // r4: land first, release after (no gap between the hold and the verdict)
    };
    let small = !keeps; if (small) try { small = !(uh && typeof uh._evCountUpTo === 'function') || uh._evCountUpTo(Infinity) <= (opts.syncMaxRows ?? 50000); } catch { small = true; }
    // a throw in a file step (an anchor file not read — B-6604 — or the epoch's own read) ENDS this priming: master's road for this
    // epoch, said once an epoch, naming the step (A5 / B r3) — the small path's and the stepped path's one answer (r11852 F2: the small
    // path left its prime pending for good, every later ask of the epoch returning early, nothing said)
    const stopped = (e, where) => {
      const why = String((e && e.message) || e || 'unknown').slice(0, 160);
      try { opts.say(`[usage] the first cost sweep stopped (${where} threw: ${why}) — the costs of this price table / ledger are walked interval by interval, as before the sweep existed`); } catch { }
      try { global.__vsEvent?.('usage-prime-failed', where); } catch { }
      land({ abandoned: true, failed: why });
    };
    if (small) {
      const groups = []; let k = 0;
      try { while (k < files.length) { const g = groupOf(files[k++]); if (g) groups.push(g); } } catch (e) { stopped(e, `reading anchor file ${k} of ${files.length}`); return; }
      finish(groups, () => { }); return;
    }
    // THE FIRST ASK HOLDS ONLY (B3): ITS OWN hold (every reader answers «still learning» — A2; r4: a prime's hold is its own), then one
    // identity's file a step, then the stepped prime (holding its own too); a watchdog per window: slow ⇒ said, it goes on; no step
    // in a whole window ⇒ dropped, the epoch unlearned (the next ask primes again, stepped)
    const hold = typeof uh._holdForPrime === 'function' ? uh._holdForPrime() : null;
    let released = false;
    const release = () => { if (released) return; released = true; if (hold) { try { uh._releasePrime(hold); } catch { } } };
    // SAID ONCE AN EPOCH (B r4): a loop that keeps stalling drops and restarts primes for ever — each kind of line («slow»,
    // «dropped», «stopped») is said once per memo epoch; the repeats are counted and told on the next line that IS said
    const winMs = opts.holdMaxMs || 30000, sayP = opts.say; // opts.say IS the once-an-epoch wrapper
    let fsteps = 0, fseen = 0, fslow = false, bound = null;
    const watch = () => { // THE FIRST LEARN NEVER RUNS ON THE SYNCHRONOUS ROAD: a slow file phase goes on; one with no step in a window is dropped (unlearned)
      if (pr.done) return;
      if (fsteps === fseen) { try { sayP(`[usage] the first cost sweep made no step for ${winMs} ms — it is dropped; the next ask starts a new one (stepped)`); } catch { } try { global.__vsEvent?.('usage-prime-dropped', 'the anchor files'); } catch { } land({ abandoned: true, stalled: true }); release(); return; } // r4: land first, release after
      fseen = fsteps;
      if (!fslow) { fslow = true; try { sayP(`[usage] the first cost sweep is slow (reading the anchor files: ${fsteps} of ${files ? files.length : '?'} in ${winMs} ms — the loop is busy) — estimates wait for it; it goes on`); } catch { } }
      bound = setTimeout(watch, winMs); if (bound && typeof bound.unref === 'function') bound.unref();
    };
    bound = setTimeout(watch, winMs);
    if (bound && typeof bound.unref === 'function') bound.unref();
    const next = opts.next || ((fn) => setImmediate(fn));
    const groups = []; let k = 0;
    const step = () => {
      if (pr.done || this._priming !== pr) { release(); return; }
      fsteps++;
      try {
        if (costMemoEpoch(uh) !== ep) { clearTimeout(bound); land({ abandoned: true, moved: true }); release(); return; } // B r3: the memo's epoch moved during the file steps — this priming ends; the next ask primes the new epoch (a throw: the guard below)
        if (keeps && !files) { this._store.identities().then((ids) => { files = ids; next(step); }).catch(thrown); return; }
        if (keeps && k < files.length) { const key = files[k++]; this.viewFor(key).then((view) => { const g = this.withView(view, () => groupFor(key)); if (g) groups.push(g); next(step); }).catch(thrown); return; }
        if (k < files.length) { const g = groupOf(files[k++]); if (g) groups.push(g); next(step); return; }
        clearTimeout(bound);
        finish(groups, release);
      } catch (e) { thrown(e); }
    };
    const thrown = (e) => { // A5 / B r3: a throw in a file step (an anchor file, the epoch's own read) ends this priming — master's road, said once an epoch, naming the step
      clearTimeout(bound);
      stopped(e, k > 0 ? `reading anchor file ${k} of ${files.length}` : "the memo epoch's read"); release();
    };
    try { next(step); } catch { clearTimeout(bound); land(null); release(); }
  }
  invalidate(identityKey) {
    const c = this._rateCache.get(identityKey); if (c) c.stale = true; // served while the relearn folds (usage-relearn-stepped)
    const f = this._folds && this._folds.get(identityKey); if (f) f.dirty = true; // round 2 (MUST 3): it goes on; what it lands is stale at once
    if (!this._invN) this._invN = new Map(); this._invN.set(identityKey, this._invOf(identityKey) + 1); // r11615 M1: counted — a view records the count its read began at
    for (const [k, m] of this._estMemo) if (m.ik === identityKey) this._estMemo.delete(k); // usage-cpu U3: that identity's estimates only. The line cache stays: lines() reads a grown file by its tail and a rewritten one whole (its stat says which)
  }
  /** The ledger this estimator reads is still loading past its takeover bound (the boot's stepped warm) → {bytesLeft, at},
   *  else null (lane ledger-dedup-law r2): a cost read now is part of the ledger. */
  _ledgerLoading() {
    let loading = null;
    try { const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory; loading = uh && typeof uh.ledgerLoading === 'function' ? uh.ledgerLoading() : null; } catch { loading = null; }
    if (loading) return loading;
    // THE FIRST LEARN IS ONE SWEEP, STEPPED (hotfix usage-ledger-walk ②, 主开发's ruling): a whole ledger whose cost memo is
    // new (a boot, a pricing edit, a rewritten ledger) primes every identity's anchor pairs off the request path first —
    // until it lands this estimator answers as while the ledger loads (no estimate, the reading stands; rates from the
    // frozen costSince, never persisted). A small span primes at once and says nothing.
    try { this._primePairs(); } catch { }
    try { const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory; return uh && typeof uh.ledgerLoading === 'function' ? uh.ledgerLoading() : null; } catch { return null; } // the ONE signal (A2): the ledger's own, its priming hold included
  }

  /** ROWS OF THE HUB'S OWN ON THEIR WAY INTO ITS LEDGER (B-9a2a: `rowsUnderWay`): a figure asked now is answered from what is loaded; nothing learned now is WRITTEN, and what is KEPT
   *  goes when they are in (owedRead): the pool's decision, which waited for them, reads no figure of before. */
  _rowsComing() { try { const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory; return !!(uh && typeof uh.rowsUnderWay === 'function' && uh.rowsUnderWay()); } catch { return false; } }

  /** THE LEDGER READ ROWS OF THE HUB'S OWN IT WAS OWED SINCE `from` (performance.now's clock; B-9a2a, usage-history onOwedRead), whoever brought them: every estimate kept until now
   *  was made without them and goes, and a rate learned since then is learned again. One learned before keeps its time, as ever (a new anchor and a machine's batch end it: invalidate). */
  owedRead(from) {
    this._estMemo.clear();
    for (const c of this._rateCache.values()) if (c.t >= from) c.stale = true;
  }

  // B3 ON THE STORE WRITER (usage-ledger-walk B, rebased onto hub-loop-stalls commit 2 — ONE writer of rates.json): a relearn of
  // every identity costs the loop no read and no write of this file per identity — the copy is read once (the first persist
  // after a (re)load), each persist merges into it and marks the file dirty, the writer builds the text when its write is due
  // (once, whatever the persists since) and writes it on its own thread. B r2's law is commit 2's road: every caller that
  // archives and drops this file runs inside the boot's migrations, between server.js's settleRates and reloadRates.
  _persistRates(identityKey, rates, nAnchors) {
    if (this._closed) return; // usage-relearn-stepped round 2 (small 4): an estimator let go writes nothing more
    // r3748 should (r3145 unit 2): while the person's prices are HELD a fit is learned from costs at VibeSpace's defaults — it stays in
    // memory (the quota estimate's minutes, re-learned on its TTL after the lift) and is never written to rates.json
    // r4125: asked as HELD — a torn read's moment too (the helper's verdict is still to come; the fit stays in memory and is written at a
    // later persist, once the prices read: the person's, or the defaults after the helper's confirmed lift)
    { const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory; if (uh && typeof uh.pricesHeld === 'function' && uh.pricesHeld()) return; }
    // lane hub-loop-stalls commit 2: through THE STORE WRITER (its own thread; on the owner's hub this write held the loop
    // twice ≥ 1 s in six hours). The file is read at the first persist after a (re)load and kept here; each persist merges
    // into that copy and the writer takes its latest text. A lost last write costs a re-learn of that identity's rates from
    // its anchors (idempotent). THE ORDER AROUND THE BOOT'S MIGRATIONS (round 2, smaller 2 — four of them archive and drop
    // this file, one re-learns into it): server.js settles it BEFORE them (settleRates: what this process learned is on disk,
    // nothing of it in flight) and reloads AFTER (reloadRates: the copy is dropped and re-read at the next persist) — a
    // copy read before a migration never writes back what it dropped.
    try {
      const fp = path.join(this.dir, 'rates.json');
      if (!this._ratesAll) {
        let buf = null; try { buf = this._readRates(fp); } catch (e) { if (e && e.notRead) return e; throw e; }   // B-6604 (主开发 r11681): A FILE IS NEVER WRITTEN BEFORE ITS OWN READ HAS LANDED — the landed rates stay in memory, the next landing reads again; the not-read is handed back (learnNow throws it: r11852 F1)
        let all = {}; if (buf) { try { all = JSON.parse(buf.toString('utf-8')) || {}; } catch { all = {}; } }   // read and does not parse: read as empty, as today (a damaged file, not a failed read)
        this._ratesAll = all; fs.mkdirSync(this.dir, { recursive: true });
      }
      this._ratesAll[identityKey] = { computedAt: Date.now(), nAnchors, buckets: rates };
      require('./store-writer.js').storeWriter().dirty(fp, { name: 'usage-rates.write', produce: () => JSON.stringify(this._ratesAll, null, 1) });
    } catch { }
  }
  /** A SPLIT NAME's RATES RETIRED (B-87fd identity unit 4, 主开发 r3022 (1)(c)): its rates.json entry dropped and ON DISK before
   *  the sweep archives the name's anchors file, and every rate, kept line and meta of it forgotten. Idempotent.
   *  - A FOLD OF THAT NAME in flight or queued is ENDED FIRST (r3311 (3)): a fold that landed during the durable wait would write
   *    the dropped entry back (_persistRates) — and an entry back after the wait is a retire not happened (THROWN: the next pass);
   *  - a rates file that DOES NOT PARSE is read as empty, as its other writer reads it (_persistRates: each name learns again from
   *    its anchors), said ONCE in the journal (r3311 (3): one behaviour);
   *  - a rates file it could not read (anything but «not there») or a write not made durable THROWS: the retire has not happened */
  async retireRates(key) {
    const fp = path.join(this.dir, 'rates.json');
    const endFolds = () => {
      const f = this._folds && this._folds.get(key); if (f) this._foldEnd(f, false);
      if (this._relearnQueue) for (let i = this._relearnQueue.length - 1; i >= 0; i--) if (this._relearnQueue[i] && this._relearnQueue[i].key === key) { this._foldEnd(this._relearnQueue[i], false); this._relearnQueue.splice(i, 1); }
    };
    endFolds();
    if (!this._ratesAll) {
      let text = null;
      try { text = await fs.promises.readFile(fp, 'utf-8'); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
      let all = {};
      if (text) { try { all = JSON.parse(text); } catch { all = {}; if (!this._ratesUnparsedSaid) { this._ratesUnparsedSaid = true; console.warn('[usage-estimator] rates.json does not parse: read as empty, as its other writer reads it (each usage history learns its rates again from its readings)'); } } }
      if (!this._ratesAll) this._ratesAll = all && typeof all === 'object' ? all : {};   // a copy loaded meanwhile wins
    }
    endFolds();
    for (const m of [this._rateCache, this._lineCache, this._meta, this._foldFail]) { try { if (m && typeof m.delete === 'function') m.delete(key); } catch { } }
    if (!Object.prototype.hasOwnProperty.call(this._ratesAll, key)) return true;
    delete this._ratesAll[key];
    const sw = require('./store-writer.js').storeWriter();
    sw.dirty(fp, { name: 'usage-rates.write', produce: () => JSON.stringify(this._ratesAll, null, 1) });
    if (!(await sw.whenDurable([fp]))) throw new Error('the rates file was not written');
    if (Object.prototype.hasOwnProperty.call(this._ratesAll, key)) throw new Error('a fold wrote the entry back during the wait');   // not happened: the next pass
    return true;
  }
  /** the rates written NOW, on this thread — a one-shot repair (src/ledger-slot-backfill.js) records itself only after the
   *  rates it re-learned are on disk (a kill inside it re-learns them at the retry) */
  flushRates() { try { require('./store-writer.js').storeWriter().flushSync([path.join(this.dir, 'rates.json')]); } catch { } }
  /** BEFORE the boot's migrations: this process's learned rates on disk now and no write of them in flight (a write that
   *  landed after a migration's unlink would put the dropped rates back) */
  settleRates() { this.flushRates(); }
  /** AFTER the boot's migrations: the copy read before them is dropped (the next persist re-reads what they left), the rates
   *  learned from the anchors before them re-learned at the next ask */
  reloadRates() { this._seeded = false; this._ratesAll = null; this._rateCache.clear(); this._lineCache.clear(); this._estMemo.clear(); if (this._store) this._keptDrop(null); }
  _costFn(accountIds) {
    const { costBetweenMulti } = require('./usage-anchors.js');
    const uh = typeof this._usageHistory === 'function' ? this._usageHistory() : this._usageHistory;
    return (fromMs, toMs) => {
      const c = costBetweenMulti(uh, accountIds, fromMs, toMs);
      // + streamed-but-not-yet-ledgered records (the live odometer): closes
      // the transcript-flush + scan-lag blind window during fast burns.
      const live = this._liveDelta(accountIds, fromMs, toMs);
      if (live) {
        c.total += live.total;
        for (const k of Object.keys(live.byFamily)) c.byFamily[k] = (c.byFamily[k] || 0) + live.byFamily[k];
        if (live.byClass) {
          c.byClass = c.byClass || { cw: 0, cr: 0, other: 0 };
          c.byClass.cw += live.byClass.cw;
          c.byClass.cr = (c.byClass.cr || 0) + live.byClass.cr;
          c.byClass.other += live.byClass.other;
        }
      }
      return c;
    };
  }
  /** The per-bucket burn (utilization per minute) of one account NOW — the
   *  identity's learned rates over the trailing window's ledger + live cost
   *  (burnRates). {} = no rate or no recent spend: no claim. */
  burnFor(accountId, nowMs = Date.now(), { windowMs = BURN_WINDOW_MS } = {}) {
    if (this._ledgerLoading()) return {}; // lane ledger-dedup-law r2: the trailing window's cost would be part of the ledger — no claim
    try {
      const ident = this.resolveIdentity(accountId);
      if (!ident?.identityKey) return {};
      const rates = this.ratesFor(ident.identityKey);
      if (rates && !this._metaOf(ident.identityKey) && this._metaOwed(ident.identityKey)) return {};   // B-f8f8: as estimateFor — no claim from part of its accounts
      const accountIds = this.accountIdsFor(ident.identityKey, [accountId || '__global__']);
      return burnRates({ rates, costFn: this._costFn(accountIds), nowMs, windowMs });
    } catch { return {}; }
  }
  // Estimated bucket view for one account NOW (memo 30s). rawCache is only a
  // freshness reference: when the cache reading is NEWER than the last anchor
  // (sweep lag ≤60s), the cache itself is the better base — build a pseudo-
  // anchor from it rather than estimating from the stale anchor.
  estimateFor(accountId, rawCache, nowMs = Date.now()) {
    // the memo is the reading's AND its claim's (lane account-reset-door r2): a claim's view and a bare reading never share
    // an entry, so no reader's answer depends on which reader ran first in the last 30 s
    const claimSig = rawCache && rawCache.resetClaims ? JSON.stringify(rawCache.resetClaims) : '';
    const memoKey = (accountId || '__global__') + (claimSig ? '|' + claimSig : '');
    const m = this._estMemo.get(memoKey);
    // Memo is stale the moment FRESHER ground truth exists (rawCache newer
    // than what the memo was computed against) — a frozen estimate vs an
    // advancing reading (a) trips estDisplayPair's est<reading roll rule into
    // a false "window reset" collapse, and (b) MASKS a limit-banner mark
    // (utilization 1, fetchedAt now) so the pool's immediate switch reads
    // 85%-ish instead of dead and stays put (adversarial-review major).
    // round 2 (MUST 2): …and the moment the identity's rates LANDED after it was built (on older rates, or on none)
    // the chain's cure (small): the entry is its IDENTITY's — an account that now resolves to another identity (a switch: the scan's
    // invalidate names only the groups it walked, so the old one's entry lived its 30 s) is refused at once
    let ikNow = null; if (m) { try { ikNow = this.resolveIdentity(accountId)?.identityKey || null; } catch { } }
    if (m && nowMs - m.at < 30000 && (m.ik || null) === ikNow && !(rawCache?.fetchedAt > (m.baseFetchedAt || 0)) && (!m.ik || this._ratesVerOf(m.ik) === m.rv)) return ownEstimate(m.est, rawCache);
    // lane ledger-dedup-law r2: no estimate from a partial ledger — the cost since the anchor would be part of it (the
    // newest month loads last); null = the reading stands (every caller's no-estimate road), nothing memoized
    if (this._ledgerLoading()) return null;
    let est = null, baseFetchedAt = 0, ik = null, rv = 0, rates0 = null, ids = null;
    try {
      const ident = this.resolveIdentity(accountId);
      if (ident?.identityKey) {
        ik = ident.identityKey; rv = this._ratesVerOf(ik);
        let anchor = null;
        // round 3: the rates FIRST — an identity still learning has no estimate whatever its anchor (estimateBuckets needs both), so its
        // file is never read for one; then the last record from the meta (no whole read of a file the cache refused)
        rates0 = this.ratesFor(ident.identityKey);
        const meta = rates0 ? this._metaOf(ident.identityKey) : null;
        if (rates0 && !meta && this._metaOwed(ident.identityKey)) return null;   // B-f8f8: its past readings are on their way — an estimate now would count the cost of the accounts it can name alone; the raw reading decides, nothing is memoized
        if (meta && meta.last) anchor = meta.last;
        if (rawCache?.fetchedAt && (!anchor || rawCache.fetchedAt > anchor.fetchedAt)) {
          anchor = {
            fetchedAt: rawCache.fetchedAt,
            buckets: {
              fiveHour: rawCache.fiveHour ? { u: rawCache.fiveHour.utilization, resetsAt: rawCache.fiveHour.resetsAt } : null,
              sevenDay: rawCache.sevenDay ? { u: rawCache.sevenDay.utilization, resetsAt: rawCache.sevenDay.resetsAt } : null,
              // the reading's clock: the newer of the entry's own stamp and the file's (usage-anchors' rule, r2)
              scopedWeekly: (rawCache.scopedWeekly || []).map((s) => ({ name: s.name, u: s.utilization, resetsAt: s.resetsAt, asOf: Math.max(Number(s.asOf) || 0, Number(rawCache.scopedFetchedAt) || 0) || undefined })),
            },
          };
        }
        if (anchor) {
          baseFetchedAt = anchor.fetchedAt; rv = this._ratesVerOf(ik); // a fold that landed inside this ask: its version
          anchor = { ...anchor, buckets: datedOnly(anchor.buckets, rawCache) };
          anchor = claimRebase(anchor, rawCache);   // lane account-reset-door: the claim's view of the anchor (baseFetchedAt stays the pre-claim anchor's)
          if (rates0) {
            const accountIds = ids = this.accountIdsFor(ident.identityKey, [accountId || '__global__']); est = estimateBuckets({ anchor, rates: rates0, costFn: this._costFn(accountIds), nowMs, lagS: this.lagS });
            const rc = this._rateCache.get(ik); if (est && rc && rc.seeded && rc.rates === rates0) est.ratesSeeded = true; // round 5: built on the last run's rates (rates.json) until its relearn lands — marked
            if (est && this._aloneSaid && this._aloneSaid.has(ik)) this._sayBack(ik);
          }
        }
      }
    } catch (e) { est = null; if (ik && rates0) this._sayAlone(ik, String((e && e.message) || e).slice(0, 120), 0, 'estimate'); } // round 5: a failed estimate is named (read raw, as the release does)
    this._estMemo.set(memoKey, { at: nowMs, est, baseFetchedAt, ik, rv, ids });
    return ownEstimate(est, rawCache); // read through the member's own «no 5h limit» on EVERY return (the memo is the identity's)
  }
  /** THE VERDICT OF ONE SOURCE'S LANE ON THIS INSTANCE (usage-predict; the hold of the look of 2026-11-15): the WALK over the
   *  fixed boundaries (src/usage-predict.js walkVerdict) of that source's recorded pairs — every identity of it whose lines
   *  were read, the pairs kept back to `keepSince`. It moves only at a boundary; held per boundary, dropped when a file moves.
   *  A source the estimator does not learn reads OFF (the said limit). */
  predictVerdict(source, lane, nowMs = Date.now()) {
    if (!UP.knownSource(source)) return { state: 'off', n: 0, why: 'unknown-source' };
    if (!this._predictMemo) this._predictMemo = new Map();
    const key = source + '|' + lane, boundary = UP.boundaryAt(nowMs), m = this._predictMemo.get(key);
    if (m && m.boundary === boundary) return m.v;
    const since = UP.keepSince(nowMs), pairs = [];
    for (const [ik, meta] of (this._meta || new Map())) {
      if (UP.sourceOf(ik) !== source || !Array.isArray(meta.predict)) continue;
      for (const p of meta.predict) if (p.lane === lane && p.t >= since) pairs.push(p);
    }
    pairs.sort((x, y) => x.t - y.t);
    if (!this._walkCache) this._walkCache = new Map();
    if (!this._walkCache.has(key)) this._walkCache.set(key, new Map());
    const v = UP.walkVerdict(pairs, nowMs, UP.PREDICT, this._walkCache.get(key));
    this._predictMemo.set(key, { boundary, v });
    return v;
  }
  /** The source of the identity an account reads by (claude / codex / antigravity). */
  sourceFor(accountId) { try { const ident = this.resolveIdentity(accountId); return UP.sourceOf(ident && ident.identityKey); } catch { return 'claude'; } }
  /** Each lane of `est` and its state on this instance: { fiveHour, sevenDay, 'scoped:<name>' } → { state, n }. */
  predictStatesFor(accountId, est, nowMs = Date.now()) {
    const src = this.sourceFor(accountId), out = {};
    if (!est) return out;
    for (const k of ['fiveHour', 'sevenDay']) if (est[k]) { const v = this.predictVerdict(src, k, nowMs); out[k] = { state: v.state, n: v.n }; }
    for (const s of est.scopedWeekly || []) { const k = scopedKey(s && s.name); const v = this.predictVerdict(src, k, nowMs); out[k] = { state: v.state, n: v.n }; }
    return out;
  }
  /** THE POOL'S BURN (law B3 of the look, 2026-11-15): `burnFor` held to the lanes whose verdict is ON — the projection's lead
   *  (when a member crosses its switch line) is the learned rate too, so a lane the verdict found worse than the reading moves
   *  nothing in the pool. Every pool read of the estimator goes through a gate (test-usage-predict ⑧'s census). */
  poolBurnFor(accountId, nowMs = Date.now(), opts = undefined) {
    const burn = this.burnFor(accountId, nowMs, opts) || {};
    const src = this.sourceFor(accountId), out = {};
    for (const [lane, v] of Object.entries(burn)) if (this.predictVerdict(src, lane, nowMs).state === 'on') out[lane] = v;
    return out;
  }
  /** THE POOL'S ESTIMATE (usage-predict P5): the estimate kept to the lanes whose verdict is ON — a provisional, learning or
   *  off lane is read as the raw reading. The pool is never moved by a guess this instance has not checked. */
  poolEstimateFor(accountId, rawCache, nowMs = Date.now()) {
    const est = this.estimateFor(accountId, rawCache, nowMs);
    if (!est) return null;
    const src = this.sourceFor(accountId);
    return UP.gateEstimate(est, (lane) => this.predictVerdict(src, lane, nowMs).state, (st) => st === 'on');
  }
}

// ── Estimator telemetry hygiene (B-a5c0) ─────────────────────────────────────
// A metric that reports on every tick is not a metric: the old absolute-error
// stream wrote 118k rows in two days, nearly all 0 and none of them naming an
// account — the real errors drowned in the zeros (the "gauge that can never
// fall" class). THE calibration metric is therefore emitted from exactly ONE
// place — `sweepAnchorGroup` below — and only when a NEW ground-truth reading
// arrived to compare against (the reading was accepted as an anchor), once
// per moved bucket, carrying WHICH account and WHICH bucket it measured.
const CALIB_METRIC = 'usage-est-rel-err-pct';
function calibMetricRows(calib, { account } = {}) {
  const rows = [];
  for (const [bucket, c] of Object.entries(calib || {})) {
    if (!c || c.rel == null || !Number(c.actDu)) continue; // barely-moved window ⇒ noise division, not accuracy (2.368.13)
    rows.push({ name: CALIB_METRIC, value: Math.abs(c.predDu - c.actDu) / Math.abs(c.actDu) * 100, detail: `account=${account || '__global__'} bucket=${bucket}` });
  }
  return rows;
}

// ONE identity group's step of the engine's 60 s anchor sweep (moved out of
// usage-pool-engine so the "no new reading ⇒ nothing" rule is a TESTED
// behaviour, not a comment). Every dependency is injected; the engine passes
// its real anchors store, estimator, ledger cost and dark-host reader.
//   anchors   — { lastAnchor(key), maybeRecord(rec) → true iff a NEW anchor was recorded; rec.landed() once its line is on disk }
//   estimator — { accountIdsFor, ratesFor, invalidate }
//   costBetween(ids, fromMs, toMs), darkHosts(allIds) → [host], metric(name, value, detail)
// Returns { fresh, recorded, metrics } (the rows it emitted).
/** ONE GROUP'S «IS THERE A NEW READING» — the step's own rule, asked by the engine's sweep too (B-360d U1: a group with a
 *  fresh reading has its estimator view read off the loop first) → { fresh, cache, prev } */
/** the windows of a reading (or of an anchor) that `reading` does not mark «not known since when» (主开发 r18190): no spend is added to such a
 *  figure, nor to the one it stands over — it is shown as it was told */
function datedOnly(buckets, reading) {
  const lanes = buckets ? undatedLanes(reading) : [];
  return !lanes.length ? buckets : { ...buckets, fiveHour: lanes.includes('plan:5h') ? null : buckets.fiveHour, sevenDay: lanes.includes('plan:7d') ? null : buckets.sevenDay,
    scopedWeekly: (buckets.scopedWeekly || []).filter((s) => s && !lanes.includes(laneOfBucket(reading, 'scoped', s.name))) };
}
function anchorGroupFresh({ identityKey, group, anchors }) {
  // «no 5h limit» is the identity's to keep (lane no-5h-window r5): its freshest file may be a SIBLING still holding a
  // 5h window, and an anchor carrying it is estimated back onto the member whose own file tombstoned it — `tomb5h` is
  // the group's file that stands «no 5h limit» (usageIdentityGroups); none ⇒ the freshest file as it is
  const cache = withOwnAbsence(group?.cache, group?.tomb5h);
  const prev = anchors.lastAnchor(identityKey);
  // NEW ground truth = a reading newer than the last anchor. Anything else is
  // the same snapshot re-seen (statusline rewrites it every 8 s) or an older
  // sibling cache — there is nothing to compare against, so no cost walk, no
  // calibration, no metric.
  // …and one whose newest figure nobody can date is no truth to compare with, nor one to count on from (主开发 r18190); beside newer ones such a
  // window is left out of the record
  const fresh = !!cache?.fetchedAt && (!prev || Number(cache.fetchedAt) > (Number(prev.fetchedAt) || 0)) && !Object.values(cache.undatedAt || {}).includes(cache.fetchedAt);
  return { fresh, cache: datedOnly(cache, cache), prev };
}
function sweepAnchorGroup({ identityKey, group, anchors, estimator, costBetween, darkHosts, metric, pricesHeld = () => false }) {
  const { fresh, cache, prev } = anchorGroupFresh({ identityKey, group, anchors });
  if (!fresh) return { fresh: false, recorded: false, metrics: [] };
  // B-f276's family (主开发 r3145 unit 2 + r3181 (1), lane bl-ci): the person's prices HELD — an anchor stores its cost since the last
  // reading in DOLLARS, and that cost would be priced at the defaults and kept for good: NO new anchor (the clock's sweep is what this
  // stops; the anchors it has stand; the next sweep after the lift records the reading against the person's prices)
  if (pricesHeld()) return { fresh: true, recorded: false, held: true, metrics: [] };
  const allIds = estimator.accountIdsFor(identityKey, group.accountIds);
  const costSince = prev ? costBetween(allIds, prev.fetchedAt, cache.fetchedAt) : null;
  // calibration: what the CURRENT rates would have predicted for this new
  // reading — recorded into the anchor for offline analysis + Diagnostics.
  // Same-source only (B-b3cd metric hygiene): a cross-source pair carries the
  // unknown inter-source offset, not prediction error — the exact rule
  // extractPairs already enforces for LEARNING (2.340.0).
  let calib = null;
  if (prev && costSince && (prev.source || 'unknown') === (cache.source || 'unknown')) {
    try {
      const newBuckets = {
        fiveHour: cache.fiveHour ? { u: cache.fiveHour.utilization, resetsAt: cache.fiveHour.resetsAt } : null,
        sevenDay: cache.sevenDay ? { u: cache.sevenDay.utilization, resetsAt: cache.sevenDay.resetsAt } : null,
        scopedWeekly: (cache.scopedWeekly || []).map((s) => ({ name: s.name, u: s.utilization, resetsAt: s.resetsAt })),
      };
      calib = predictCalib(prev, newBuckets, estimator.ratesFor(identityKey), costSince, (cache.fetchedAt - prev.fetchedAt) / 1000);
    } catch { calib = null; }
  }
  // pairs recorded while ANY tainted source was dark must not teach rates
  // (Δu real, cost missing ⇒ a falsely HOT rate) — mark the record so
  // extractPairs voids pairs touching it (both sides of the gap).
  let dark = [];
  try { dark = darkHosts ? darkHosts(allIds) || [] : []; } catch { dark = []; }
  // B-574d (主开发 r15081): THE RELEARN IS ASKED WHEN THE LINE IS ON DISK — the estimator learns from the FILE. Asked at the queue it would
  // fold the old bytes as if the new pair were in them; a write that failed asks nothing (the line is written again, then it is asked)
  const recorded = !!anchors.maybeRecord({ identityKey, accountId: group.accountId, cache, costSince, calib, accountIds: allIds, dark, landed: () => estimator.invalidate(identityKey) });
  if (!recorded) return { fresh: true, recorded: false, metrics: [] };
  const metrics = calibMetricRows(calib, { account: group.accountId || identityKey });
  for (const m of metrics) { try { metric?.(m.name, m.value, m.detail); } catch { } }
  return { fresh: true, recorded: true, metrics };
}

// The auto-cli scheduler's drift read (server.js, B-a5c0): est vs the last
// raw reading, per bucket. A raw bucket whose `resetsAt` is already PAST is
// no control — its window rolled, the estimator re-based it at 0 and the
// comparison is "old window vs new window", the 100-point "drift" the log
// used to print. `drift` is the max over CONTROLLED buckets only (null when
// none had a control — the log says so instead of a number). The SCHEDULER'S
// inputs are unchanged: `triggerDrift`/`moved` still count a rolled bucket,
// because a reading from a closed window IS stale and refreshing it is the
// right act (the backlog's own finding: the trigger was correct, only the
// number was wrong) — this keeps the vendor-facing spawn cadence identical.
function cliRefreshDrift(est, raw, nowMs = Date.now()) {
  const nowSec = nowMs / 1000;
  let drift = null, triggerDrift = 0, moved = false, rolled = 0;
  const cmp = (e, r) => {
    if (!e || !r || typeof e.utilization !== 'number' || typeof r.utilization !== 'number') return;
    const d = Math.abs(e.utilization - r.utilization) * 100;
    triggerDrift = Math.max(triggerDrift, d); if (d > 0.2) moved = true;
    const rs = Number(r.resetsAt) || 0;
    if (rs && rs <= nowSec) { rolled++; return; } // stale raw ⇒ no control
    drift = Math.max(drift == null ? 0 : drift, d);
  };
  cmp(est?.fiveHour, raw?.fiveHour); cmp(est?.sevenDay, raw?.sevenDay);
  for (const s of est?.scopedWeekly || []) cmp(s, (raw?.scopedWeekly || []).find((x) => x.name === s.name));
  return { drift, triggerDrift, moved, rolled };
}

// THE WHOLE-LEDGER GATE (lane ledger-dedup-law r2 — no money decision from a partial ledger). While the boot's stepped warm has
// more of the ledger left than a reader may take over, every sync reader answers from the rows loaded so far
// (costBetweenMulti says `partial`). The pool engine's two money writers stand behind this gate: its anchor sweep (it
// records costSince + the calibration into the anchor files, and re-learns rates) WAITS — `run(fn)`: now when the ledger is
// whole, else once when the warm ends (an ask meanwhile joins that one run; the first sweep at 20 s simply waits); its
// automatic pool decision is SKIPPED — `holds()`: true while loading, said once ("ledger still loading"), and `onWhole`
// hears the warm's end so every auto pool is decided again. Never throws.
// B-9a2a: the hub's readers answer from what is loaded while its own new rows are read back off the loop (some ms, usage-history
// `rowsUnderWay`) — a figure that is only shown may lack them for that long; the two writers wait here, as they do for the warm, for as long as it takes.
// A DECISION THAT WAITED IS MADE AS IT WAS ASKED FOR: `holds(poolId, how)` keeps the ask ({ force, kick, only }: heldAsks) and `onWhole(asks, all)` hands them back; `all`: the ledger was
// LOADING meanwhile, so every automatic pool is due. An asker that needs the decision in its own call (an automatic continue) waits first: `rowsIn()`.
/** PURE (its own small map). The pool decisions that met the gate, each pool's asks as ONE: a forced one stays forced, one that owes its decision makes it no kick (the kicks' own gate
 *  still judges the rest), and a conversation's stop (`only`) stays that conversation's — but where its pool is decided WHOLE in the same round (asked for, or `all`), that one pass decides
 *  it too, and is forced where the stop was. → { put(id, { force, kick, only }), take(all) → [[id, how]…], the forced first } */
function heldAsks() {
  let whole = new Map(), stops = new Map();
  return {
    put(id, { force = false, kick = false, only = null } = {}) {
      if (only) { const s = stops.get(only); stops.set(only, { id, force: force || !!(s && s.force) }); return; }
      const w = whole.get(id); whole.set(id, { force: force || !!(w && w.force), kick: kick && (!w || w.kick) });
    },
    take(all = false) {
      const alone = [];
      for (const [only, s] of stops) { const w = whole.get(s.id); if (all || w) whole.set(s.id, { force: s.force || !!(w && w.force), kick: false }); else alone.push([s.id, { only }]); }
      const out = [...[...whole].sort((a, b) => b[1].force - a[1].force), ...alone];
      whole = new Map(); stops = new Map();
      return out;
    },
  };
}
function wholeLedgerGate({ ledger, log = () => {}, onWhole = () => {}, prime = null } = {}) {
  const queued = [], asks = heldAsks();
  let waiting = null, said = false, held = false, failSaid = false; // follow-up: a failing first load said once with its cause, and its heal
  // `prime` (hotfix usage-ledger-walk A2): a cold cost memo starts its first learn BEFORE the signal is read — the gate then
  // holds through it like through the warm (one signal: the ledger's ledgerLoading, its priming hold included)
  const loading = () => { try { if (typeof prime === 'function') prime(); } catch { } try { return ledger && typeof ledger.ledgerLoading === 'function' ? ledger.ledgerLoading() || (typeof ledger.rowsUnderWay === 'function' ? ledger.rowsUnderWay() : null) : null; } catch { return null; } };
  const wait = (l) => {
    if (!said && !(l && l.underWay && !l.late)) { said = true; log(l && l.priming ? 'the usage costs are priming (the first learn after a boot, a pricing edit or a rewritten ledger) — the anchor sweep and the automatic pool decisions wait for it' : `ledger still loading${l && l.bytesLeft == null ? '' : ` (${Math.ceil(((l && l.bytesLeft) || 0) / 1048576)} MiB left)`} — the anchor sweep and the automatic pool decisions wait for the whole ledger`); }
    if (l && l.failed && !failSaid) { failSaid = true; log(`the usage ledger's first load is failing (${l.failed}; ${l.fails} ${l.fails === 1 ? 'try' : 'tries'}) — the automatic pool decisions stay skipped and the anchor sweep waits until it lands; next try at ${new Date(l.nextTryAt || Date.now()).toISOString().slice(11, 19)}Z`); }
    if (waiting) return;
    waiting = Promise.resolve(typeof ledger.whenWarm === 'function' ? ledger.whenWarm() : null).catch(() => { }).then(() => {
      waiting = null;
      const again = loading();
      if (again) { wait(again); return; }
      said = false;
      if (failSaid) { failSaid = false; log('the usage ledger\'s first load landed after its failures — the automatic pool decisions and the anchor sweep resume'); }
      for (const fn of queued.splice(0)) { try { fn(); } catch { } }
      const all = held, was = asks.take(all); held = false;
      if (all || was.length) { try { onWhole(was, all); } catch { } }
    });
  };
  return {
    loading,
    holds(id = null, how = {}) { const l = loading(); if (!l) return false; if (id) asks.put(id, how); if (!id || !l.underWay || l.late) held = true; wait(l); return true; },
    /** → null: decide now · a promise: the hub's own rows are on their way, a moment at the most (a ledger that is loading is not waited for here: the decision is held, as ever) */
    rowsIn() { const l = loading(); return l && l.underWay && !l.late && typeof ledger.rowsRead === 'function' ? ledger.rowsRead() : null; },
    run(fn) { const l = loading(); if (!l) { const v = fn(); return v && typeof v.then === 'function' ? v : 'ran'; } if (!queued.includes(fn)) queued.push(fn); wait(l); return 'waiting'; },
  };
}

module.exports = {
  claimRebase,
  PRIOR_WEIGHT_DU,
  normU, scopedKey, scopedFamily, costForKey,
  extractPairs, learnRates, estimateBuckets, overlayCache, predictCalib,
  CALIB_METRIC, calibMetricRows, sweepAnchorGroup, anchorGroupFresh, cliRefreshDrift, wholeLedgerGate, heldAsks,
  burnRates, BURN_WINDOW_MS, rateTtlMs, RELEARN_STEP_LINES, COLD_READ_TURN_BYTES /* r11467 (3): a suite's budget leg */, _extractPairsSteps, _fitRates, // the stepped fold's two halves (a suite drives them against learnRates)
  UsageEstimator,
};
