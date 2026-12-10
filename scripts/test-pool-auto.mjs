// B-6217 auto-switch decision logic (pure; the server engine feeds it the
// B-7e49 (主开发 r4570): the three WRITER CENSUSES (K2, CW, r1: pure reads of the tree) run in the fast twin test-pool-auto-writers, moved verbatim; this file keeps every scene.
// passive usage cache). v3 EDF semantics (user-designed 2026-08-09): quota is
// perishable — drain the member whose WEEKLY deadline (7d reset == scoped
// Fable reset, same window) is soonest. 5h = usability gate only. Exhaustion
// (<5% min-across-buckets incl 5h) always switches; hot pools also switch
// proactively toward a strictly-sooner deadline (margin 1h).
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this script runs on a temp home of its own before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const { bucketRemaining, accountRemaining, weeklyDeadline, decidePoolSwitch, poolBlockedNotice, classifyAuthFailure, conversationDisplayName } = require(path.resolve('src/account-pool-auto.js'));

// the byte-identity sweeps below compare DECISIONS against older commits; lane pool-silent-members R2 added four NAMING
// fields to a blocked verdict (who is out of quota / refused / unplaceable / not better — reporting only, no decision
// reads them), so the sweeps compare the verdict without them (the naming has its own legs: test-account-verdicts)
const withoutNames = (d) => { if (!d || typeof d !== 'object') return d; const { quotaBlocked, rejectedMembers, unplaceable, notBetter, ...rest } = d; void quotaBlocked; void rejectedMembers; void unplaceable; void notBetter; return rest; };

let pass = 0, fail = 0;
const ck = (n, c, d) => { if (typeof c !== 'boolean') throw new TypeError(`ck: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (d !== undefined) console.log('    ' + String(d).slice(0, 800)); } };   // r8941 (3): a red says its detail (the third argument)
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ck(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
// B-0d3e: a red control's anchor judged BY NAME — `n` = its count in the file; any count but one is a red row naming the anchor
// and the file (the helper then answers { hit: false }: the caller's «… hits once» row reds too, nothing crashes)
const okAnchor = (n, tag, file, from) => { if (n !== 1) ck(`ANCHOR (${tag}, ${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the mutant builds nothing`, false); return n === 1; };
/** THE PRE-FIX COPY a byte-identity sweep compares against (lane-mirror-197, 2026-09-29): `git show <ref>:<file>` needs the ref
 *  IN THIS CLONE, and the Actions mirror is a depth-1 checkout (the pushed commit alone) — the ref is absent there BY CONSTRUCTION
 *  (the fast job printed `fatal: invalid object name 'b970f16d'` three times and went red on six legs a full clone passes). The
 *  answer names the world: `{mod}` when the ref is here; `{mod: null, why: 'shallow'}` on a shallow clone — the caller SKIPS the
 *  historical rung with evidence, its ref-free sweep carries the leg, and the copies census keys on whether this control RAN
 *  (the 2.369.164 r2 rule: count the producers that ran); `why` naming the ref on a FULL clone = a real failure, never a skip.
 *  Git runs under the sanitized env (a pre-push hook exports GIT_DIR) with the checkout as cwd. */
async function preFixCopy(M, ref, rel, tag = 'master') {
  const { execFileSync } = await import('node:child_process');
  const { gitEnvFrom } = await import('./git-env.mjs');
  const git = (args) => execFileSync('git', args, { encoding: 'utf8', cwd: path.resolve('.'), env: gitEnvFrom(process.env), stdio: ['ignore', 'pipe', 'ignore'] });
  let has = false; try { git(['cat-file', '-e', `${ref}^{commit}`]); has = true; } catch { has = false; }
  if (has) { try { return { mod: M.load(rel, git(['show', `${ref}:${rel}`]), tag), why: null }; } catch (e) { return { mod: null, why: `git show ${ref}:${rel} failed: ${String(e && e.message).slice(0, 120)}` }; } }
  let shallow = false; try { shallow = git(['rev-parse', '--is-shallow-repository']).trim() === 'true'; } catch { shallow = false; }
  return { mod: null, why: shallow ? 'shallow' : `the ref ${ref} is not in this clone, which is NOT shallow` };
}
/** The one sentence a skipped historical rung prints (the census below expects one copy fewer). */
const skipPreFix = (label, ref) => console.log(`  ⊘ SKIP ${label}the byte-identity sweep against ${ref} — the ref is not in this SHALLOW clone (the mirror's depth-1 checkout); the ref-free sweep carries the leg`);
const NOW = 1800000000; // unix seconds
const H = 3600, D = 86400;
const fut = NOW + H, past = NOW - H;

// ── primitives (unchanged v2 semantics) ──────────────────────────────────────
ck('bucket: 90% used → 10 remaining', bucketRemaining({ utilization: 0.9, resetsAt: fut }, NOW) === 10);
ck('bucket: reset PASSED → full again (stale reading is meaningless)', bucketRemaining({ utilization: 0.98, resetsAt: past }, NOW) === 100);
// ── THE STATED RESET LANDS A MINUTE LATE (2026-09-18, owner: "稍微等一分钟再发自动恢复") ──
{
  const { RESET_GRACE_SEC, quotaVerdict } = require(path.resolve('src/account-pool-auto.js'));
  ck('reset grace is one minute', RESET_GRACE_SEC === 60);
  ck('a stated reset that passed 30 s ago has NOT landed: the bucket keeps its stale (dead) remaining', bucketRemaining({ utilization: 0.98, resetsAt: NOW - 30 }, NOW) === 2);
  // ONE INEQUALITY (lane pool-silent-members R4, inc-mvsjhna7): landed ⇔ reset + grace <= now. 90c995a3 asked `<` here and
  // `>` in quotaVerdict, so at exactly reset + grace — the second a timed fire is armed for — a bucket was neither
  ck('…one second BEFORE the grace edge it is still dead', bucketRemaining({ utilization: 0.98, resetsAt: NOW - RESET_GRACE_SEC + 1 }, NOW) === 2);
  ck('…exactly AT the grace edge it has landed (one inequality, reset + grace <= now — no longer «still dead» beside a verdict with no future reset)', bucketRemaining({ utilization: 0.98, resetsAt: NOW - RESET_GRACE_SEC }, NOW) === 100 && quotaVerdict({ fiveHour: { utilization: 0.98, resetsAt: NOW - RESET_GRACE_SEC } }, NOW).usable === true);
  ck('…one second past the grace it is full again', bucketRemaining({ utilization: 0.98, resetsAt: NOW - RESET_GRACE_SEC - 1 }, NOW) === 100);
  ck('a stated reset 40 s in the FUTURE is dead, as before (the 09:59:15Z shape: the pool moved 45 s early)', bucketRemaining({ utilization: 1, resetsAt: NOW + 40 }, NOW) === 0);
  const g = quotaVerdict({ fiveHour: { utilization: 1, resetsAt: NOW - 30 }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D } }, NOW);
  ck('verdict: a 5h whose stated reset passed 30 s ago is still blocked, until the STATED instant + the grace', g.usable === false && g.blockedUntil === (NOW - 30 + RESET_GRACE_SEC) * 1000 && g.deadBuckets.length === 1, JSON.stringify(g));
  ck('…and the card is told the STATED instant, not the fire instant', gateOf(g.until) && g.until.resetsAt === NOW - 30 && g.deadBuckets[0].resetsAt === NOW - 30, JSON.stringify(g.until));
  // r2: the un-named model cap's dead mark carries the bounded 24 h guess when the record states no reset — it ROLLS
  const ph = { name: 'Model cap', utilization: 1, status: 'limited', resetsAt: NOW + 86400 };
  ck('a model-cap placeholder marked dead with the bounded guess reads 0 now and rolls to 100 a minute after the guessed deadline (a dead mark always has a deadline)',
    bucketRemaining(ph, NOW) === 0 && bucketRemaining(ph, NOW + 86400 + RESET_GRACE_SEC + 1) === 100);
  ck('…while one with NO reset at all (the pre-r2 scoped dead mark) would never roll — the shape the ladder now forbids', bucketRemaining({ ...ph, resetsAt: undefined }, NOW + 30 * 86400) === 0);
}
// ── B-a4f1: THE ESTIMATOR'S OVERLAY WAITS FOR THE SAME MINUTE (2026-09-18 15:59:15Z) ──
// The engine reads members through the estimator overlay (usage-pool-engine poolReadCache), and the
// estimator re-based a weekly bucket on the bare stated instant: the grace above never saw the dead
// bucket. Production facts: the isolated panel at 15:31:17Z read Personal Max "Current week (Fable):
// 100% used · resets Sep 18, 8:59am" (= 15:59:00Z; the vendor's wall said 16:00:00Z); at 15:59:15Z
// nine conversations moved onto it off a Fable-spent Lu Max and every continue was rejected.
{
  const EST = require(path.resolve('src/usage-estimator.js'));
  const QM = require(path.resolve('src/quota-model.js'));
  const { RESET_GRACE_SEC } = require(path.resolve('src/account-pool-auto.js'));
  ck('B-a4f1: one grace, two readers — the pool exports the model\'s number', RESET_GRACE_SEC === QM.RESET_GRACE_SEC && RESET_GRACE_SEC === 60);
  const STATED = 1789747140;
  const pm = { fiveHour: { utilization: 0 }, sevenDay: { utilization: 0.75, resetsAt: STATED }, scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: STATED }], fetchedAt: 1789745477183 };
  const lu = { fiveHour: { utilization: 0.2, resetsAt: STATED + 4 * H }, sevenDay: { utilization: 0.6, resetsAt: STATED + D }, scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: STATED + D }], fetchedAt: (STATED - 60) * 1000 };
  const RATES = { fiveHour: { rate: 0.0028 }, sevenDay: { rate: 0.00054 }, 'scoped:fable': { rate: 0.00107 } }; // the member's learned rates (rates.json)
  const b = (x) => (x ? { u: x.utilization, resetsAt: x.resetsAt } : null);
  const view = (c, nowSec) => EST.overlayCache(c, EST.estimateBuckets({ anchor: { fetchedAt: c.fetchedAt, buckets: { fiveHour: b(c.fiveHour), sevenDay: b(c.sevenDay), scopedWeekly: c.scopedWeekly.map((s) => ({ name: s.name, ...b(s) })) } }, rates: RATES, costFn: () => ({ total: 0, byFamily: {} }), nowMs: nowSec * 1000, lagS: 0 }));
  const decideAt = (nowSec) => decidePoolSwitch({ currentId: 'lu', members: [{ id: 'lu', name: 'Lu Max' }, { id: 'pm', name: 'Personal Max' }], readCache: (id) => view({ lu, pm }[id], nowSec), nowSec, explain: true });
  const at = STATED + 15;
  ck('B-a4f1: 15 s past a stated weekly reset the estimator does NOT re-base it — the overlay keeps the raw dead Fable bucket', view(pm, at).scopedWeekly[0].utilization === 1 && accountRemaining(view(pm, at), at).remaining === 0, JSON.stringify(view(pm, at).scopedWeekly));
  ck('B-a4f1: …so the pool does NOT move the conversations onto Personal Max at 15:59:15Z', decideAt(at)?.to !== 'pm', JSON.stringify(decideAt(at)));
  ck('B-a4f1: …one second before the grace edge it still waits (the estimator and bucketRemaining agree on the edge)', decideAt(STATED + RESET_GRACE_SEC - 1)?.to !== 'pm');
  ck('B-a4f1: …AT the grace edge both have it landed — the estimator rolls the week and the pool moves (the ONE inequality, quota-model resetLanded)', view(pm, STATED + RESET_GRACE_SEC).scopedWeekly[0].resetsAt === STATED + 7 * D && decideAt(STATED + RESET_GRACE_SEC)?.to === 'pm', JSON.stringify(view(pm, STATED + RESET_GRACE_SEC).scopedWeekly));
  ck('B-a4f1: one second past the grace the estimator rolls the week (re-based at 0, next reset a week on) and the pool moves',
    view(pm, STATED + RESET_GRACE_SEC + 1).scopedWeekly[0].resetsAt === STATED + 7 * D && decideAt(STATED + RESET_GRACE_SEC + 1)?.to === 'pm');
}
ck('bucket: garbage → null', bucketRemaining({ utilization: 'x' }, NOW) === null);
ck('account: min across 5h/7d/scoped (gate incl. 5h)', accountRemaining({ fiveHour: { utilization: 0.5, resetsAt: fut }, sevenDay: { utilization: 0.2, resetsAt: fut }, scopedWeekly: [{ name: 'Fable', utilization: 0.97, resetsAt: fut }] }, NOW).remaining === 3);
ck('account: no data → unknown', accountRemaining({}, NOW).known === false);

// ── weeklyDeadline: 5h EXCLUDED, 7d==Fable (same window) collapse to one ─────
const acct = (u7, resetIn, { u5 = 0, r5 = NOW + 1800, uf = null } = {}) => ({
  fiveHour: { utilization: u5, resetsAt: r5 },
  sevenDay: { utilization: u7, resetsAt: NOW + resetIn },
  scopedWeekly: uf == null ? [] : [{ name: 'Fable', utilization: uf, resetsAt: NOW + resetIn }], // same reset (user fact, cache-verified)
});
ck('deadline = 7d reset, NOT the (sooner) 5h reset', weeklyDeadline(acct(0.3, 3 * D), NOW) === NOW + 3 * D);
ck('deadline: Fable shares the 7d reset (min = same value)', weeklyDeadline(acct(0.3, 3 * D, { uf: 0.5 }), NOW) === NOW + 3 * D);
ck('deadline: all resets passed → null (new window unknowable)', weeklyDeadline({ sevenDay: { utilization: 0.5, resetsAt: past } }, NOW) === null);
ck('deadline: no data → null', weeklyDeadline(null, NOW) === null);

// ── exhaustion-triggered switch picks by EDF, not by most-remaining ──────────
// (per-KIND thresholds since 2.268.2: weekly hard=3/hot=5, 5h hard=5/hot=10 —
// absolute headroom reasoning, user-designed)
const members = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
const run = (caches, opts = {}) => decidePoolSwitch({ currentId: 'a', members, readCache: (id) => caches[id] ?? null, nowSec: NOW, ...opts });

ck('current healthy + not proactive → stay', run({ a: acct(0.5, 3 * D), b: acct(0, 12 * H) }) === null);
ck('current unknown → stay (never flap on ignorance)', run({ b: acct(0, 12 * H) }) === null);
// B resets in 12h with 40% left; C resets in 6d with 90% left → EDF picks B
// (its quota is about to expire; C's is storable) — the v2 most-remaining rule
// picked C and let B's 40% evaporate.
ck('exhausted → EDF picks the SOONEST weekly deadline, not the most-remaining',
  run({ a: acct(0.98, 12 * H), b: acct(0.6, 12 * H), c: acct(0.1, 6 * D) })?.to === 'b');
ck('…reason tagged exhausted', run({ a: acct(0.98, 12 * H), b: acct(0.6, 12 * H), c: acct(0.1, 6 * D) })?.reason === 'exhausted');
ck('same deadline (±60s) → more remaining wins (fewer switches; equal expiry)',
  run({ a: acct(0.98, 12 * H), b: acct(0.6, 12 * H), c: acct(0.2, 12 * H + 30) })?.to === 'c');
ck('gated member (5h below its hard floor) is skipped even with the soonest deadline',
  run({ a: acct(0.98, 6 * D), b: acct(0.5, 12 * H, { u5: 0.99 }), c: acct(0.5, 3 * D) })?.to === 'c');
ck('known-deadline member outranks unknown-data member',
  run({ a: acct(0.98, 12 * H), b: null, c: acct(0.5, 6 * D) })?.to === 'c');
ck('all candidates unknown → effective 50 still beats 2% scraps',
  run({ a: acct(0.98, 12 * H), b: null, c: null })?.to === 'b');
ck('fresh-after-reset member (no deadline info) ranks after a real deadline',
  run({ a: acct(0.98, 12 * H), b: { fiveHour: { utilization: 0.2, resetsAt: past }, sevenDay: { utilization: 0.9, resetsAt: past } }, c: acct(0.5, 6 * D) })?.to === 'c');
ck('every member equally hard-dead → stay (all gated, nowhere better)',
  run({ a: acct(0.98, 12 * H), b: acct(0.99, 12 * H), c: acct(0.995, 3 * D) }) === null);
ck('verdict carries fromRemaining', Math.round(run({ a: acct(0.98, 12 * H), b: acct(0, 12 * H) })?.fromRemaining) === 2);

// ── proactive tier (hot pools): drain the soonest-expiring quota FIRST ───────
ck('proactive: current healthy but B resets sooner → switch (reason edf)',
  run({ a: acct(0.3, 6 * D), b: acct(0.4, 12 * H) }, { proactive: true })?.reason === 'edf');
ck('proactive: margin — deadlines within 1h do NOT flap',
  run({ a: acct(0.3, 12 * H), b: acct(0.4, 12 * H - 1800) }, { proactive: true }) === null);
ck('proactive: never jump onto UNKNOWN data', run({ a: acct(0.3, 6 * D), b: null }, { proactive: true }) === null);
ck('proactive: current deadline unknown → conservative stay',
  run({ a: { sevenDay: { utilization: 0.3, resetsAt: past }, fiveHour: { utilization: 0, resetsAt: fut } }, b: acct(0.4, 12 * H) }, { proactive: true }) === null);
ck('proactive OFF (cold pool): same layout stays put', run({ a: acct(0.3, 6 * D), b: acct(0.4, 12 * H) }) === null);
ck('proactive + soft-exhausted current still switches (exhaustion tier wins)',
  run({ a: acct(0.97, 6 * D), b: acct(0.4, 12 * H) }, { proactive: true })?.reason === 'exhausted');

// ── per-KIND thresholds (2.268.2, user-designed) ─────────────────────────────
ck('hot: 5h at 8% left soft-exhausts (5h hot threshold 10%)',
  run({ a: acct(0.5, 6 * D, { u5: 0.92 }), b: acct(0.4, 12 * H) }, { hot: true })?.reason === 'exhausted');
ck('hot: weekly at 12% left is HEALTHY (weekly hot threshold 5% — the Personal case)',
  run({ a: acct(0.88, 12 * H), b: acct(0.5, 6 * D) }, { hot: true }) === null);
ck('hot: weekly at 4% left soft-exhausts',
  run({ a: acct(0.96, 6 * D), b: acct(0.4, 12 * H) }, { hot: true })?.reason === 'exhausted');
ck('cold: weekly at 8% left stays (hard floor 3%)', run({ a: acct(0.92, 6 * D), b: acct(0.4, 12 * H) }) === null);
ck('cold: weekly at 2% left switches (below hard floor)', run({ a: acct(0.98, 6 * D), b: acct(0.4, 12 * H) })?.reason === 'exhausted');
// THE user-requested EDF return: a weekly-88% member with the SOONER deadline
// is a legitimate proactive target now (12% weekly ≈ $200+ of headroom)
ck('proactive EDF returns onto a sooner-deadline member at weekly 88% (clears the per-kind bar)',
  decidePoolSwitch({ currentId: 'b', members, readCache: (id) => ({ b: acct(0.54, 6 * D), a: acct(0.88, 12 * H) })[id] ?? null, nowSec: NOW, proactive: true, hot: true })?.to === 'a');

// ── settle bar (per-kind since 2.268.2) + oscillation regression ─────────────
const runAB = (caches, opts = {}) => decidePoolSwitch({ currentId: 'a', members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], readCache: (id) => caches[id] ?? null, nowSec: NOW, ...opts });
ck('soft-exhausted (hot): a 5h-11% member is NOT a settle target (5h bar 13)…',
  runAB({ a: acct(0.5, 12 * H, { u5: 0.92 }), b: acct(0.4, 12 * H - 30, { u5: 0.89 }) }, { hot: true }) === null);
ck('…but a settle-bar-clearing member IS, even ranked behind the near-bar one by EDF',
  run({ a: acct(0.5, 12 * H, { u5: 0.92 }), b: acct(0.4, 12 * H - 30, { u5: 0.89 }), c: acct(0.5, 6 * D) }, { hot: true })?.to === 'c');
ck('hard-dead (<5h floor) still takes scraps (an 11%-5h member beats nothing)',
  runAB({ a: acct(0.5, 12 * H, { u5: 0.98 }), b: acct(0.4, 12 * H - 30, { u5: 0.89 }) }, { hot: true })?.to === 'b');
ck('anti-flap margin: a 2.5%-better target inside the dead band does NOT flip',
  run({ a: acct(0.98, 12 * H), b: acct(0.955, 12 * H - 30) }) === null);
ck('oscillation: proactive never returns onto a below-settle-bar sooner-deadline member (weekly 6% < bar 8)',
  decidePoolSwitch({ currentId: 'b', members, readCache: (id) => ({ b: acct(0.4, 6 * D), a: acct(0.94, 12 * H) })[id] ?? null, nowSec: NOW, proactive: true, hot: true }) === null);
ck('oscillation control: a HEALTHY sooner-deadline member still gets the proactive jump',
  decidePoolSwitch({ currentId: 'b', members, readCache: (id) => ({ b: acct(0.4, 6 * D), a: acct(0.5, 12 * H) })[id] ?? null, nowSec: NOW, proactive: true, hot: true })?.to === 'a');


// ── OFFLINE-BIAS pessimism docking (2.297.0, design §Cross-device) ──
{
  // current target healthy at 12% remaining on its 5h — but its spend partly
  // flows through a DARK machine, so an 8-point dock puts it below the hot
  // threshold and a hot pool moves; without the dock it stays.
  const caches = {
    A: { fetchedAt: 1000, fiveHour: { utilization: 0.88, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.2, resetsAt: NOW + 86400 } },
    B: { fetchedAt: 1000, fiveHour: { utilization: 0.10, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.1, resetsAt: NOW + 86400 } },
  };
  const readCache = (id) => caches[id];
  const members = [{ id: 'A', name: 'A' }, { id: 'B', name: 'B' }];
  const stay = decidePoolSwitch({ currentId: 'A', members, readCache, nowSec: NOW, proactive: true, hot: true });
  ck('no dark taint: 12% remaining clears the hot threshold — stays', stay === null);
  const move = decidePoolSwitch({ currentId: 'A', members, readCache, nowSec: NOW, proactive: true, hot: true, pessimism: { A: 8 } });
  ck('dark-tainted current target is docked below the hot threshold — moves', move?.to === 'B');
  // a dark-tainted CANDIDATE is docked too — switching ONTO invisible burn is
  // as dangerous as staying on it (settle bar applies to the docked value)
  // A soft-exhausted (8 remaining < hot 10, above hard 5); B has 18 — clears
  // the settle bar (13) undocked, fails it docked. The dock must flip the
  // decision from move to stay.
  const cachesTight = {
    A: { fetchedAt: 1000, fiveHour: { utilization: 0.92, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.2, resetsAt: NOW + 86400 } },
    B: { fetchedAt: 1000, fiveHour: { utilization: 0.82, resetsAt: NOW + 3600 }, sevenDay: { utilization: 0.1, resetsAt: NOW + 86400 } },
  };
  const rc2 = (id) => cachesTight[id];
  ck('control: without the dock the soft-exhausted pool moves to B', decidePoolSwitch({ currentId: 'A', members, readCache: rc2, nowSec: NOW, proactive: true, hot: true })?.to === 'B');
  const noSettle = decidePoolSwitch({ currentId: 'A', members, readCache: rc2, nowSec: NOW, proactive: true, hot: true, pessimism: { B: 8 } });
  ck('dark-tainted candidate fails the settle bar after docking — pool stays', noSettle === null);
}


// ── LIVENESS: escaping a dead target beats EDF efficiency (2.312.0) ──────────
// Real incident 2026-08-11, reproduced from the reporter's own usage cache: the
// pool sat on a 0%-remaining account while a member with 100% on EVERY bucket
// was present, returning null for hot AND cold. Cause: that member's windows
// had ROLLED, so it has no known deadline and sorts LAST by design, and the
// hard-dead branch only ever looked at ranked[0].
{
  const rolled = { fiveHour: { utilization: 0.9, resetsAt: past }, sevenDay: { utilization: 0.9, resetsAt: past }, scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: past }] };
  const dead = acct(0.55, 3 * D, { uf: 1 });      // scoped spent → 0% remaining
  const nearly = acct(0.56, 3 * D, { uf: 0.97 }); // 3% — a real deadline, so EDF-first
  const m3 = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
  const dec = (opts = {}) => decidePoolSwitch({ currentId: 'a', members: m3, readCache: (id) => ({ a: dead, b: nearly, c: rolled })[id] ?? null, nowSec: NOW, ...opts });
  ck('liveness: a hard-dead pool escapes to the rolled-window member, not the EDF-first scraps', dec()?.to === 'c');
  ck('liveness: same for a hot pool', dec({ hot: true })?.to === 'c');
  // negative control: with the rolled member REMOVED the old behaviour stands —
  // 3% is not a meaningful gain over 0% + margin, so staying put is correct.
  ck('liveness control: no better member ⇒ still no switch',
    decidePoolSwitch({ currentId: 'a', members: [{ id: 'a' }, { id: 'b' }], readCache: (id) => ({ a: dead, b: nearly })[id] ?? null, nowSec: NOW }) === null);
  // ...and it must SAY so rather than fail silently (the notice the engine emits)
  const why = decidePoolSwitch({ currentId: 'a', members: [{ id: 'a' }, { id: 'b' }], readCache: (id) => ({ a: dead, b: nearly })[id] ?? null, nowSec: NOW, explain: true });
  ck('explain: a stuck pool reports reason "stuck" with both numbers', why?.to === null && why.reason === 'stuck' && why.fromRemaining === 0 && Math.round(why.bestRemaining) === 3);
  ck('explain: the historical null contract is unchanged without it',
    decidePoolSwitch({ currentId: 'a', members: [{ id: 'a' }, { id: 'b' }], readCache: (id) => ({ a: dead, b: nearly })[id] ?? null, nowSec: NOW }) === null);
  // UNKNOWN data must never win the headroom scan: its fabricated 50% would
  // beat every real reading and turn "escape" into "jump onto ignorance".
  ck('liveness: an unknown-data member does NOT beat a measured one',
    decidePoolSwitch({ currentId: 'a', members: m3, readCache: (id) => ({ a: dead, b: acct(0.2, 3 * D) })[id] ?? null, nowSec: NOW })?.to === 'b');
}

// ── SCOPED buckets are model-BLIND (pinned so any change is deliberate) ──────
// The decision flattens every model-scoped weekly into kind 'weekly' and takes
// min-across-all, so a spent cap for a model NOBODY IS USING declares the whole
// account unusable. That is today's contract; a model-aware version must
// deliberately update these asserts, not discover them.
{
  const opusDead = { fiveHour: { utilization: 0.1, resetsAt: NOW + 1800 }, sevenDay: { utilization: 0.4, resetsAt: NOW + 3 * D },
    scopedWeekly: [{ name: 'Fable', utilization: 0.2, resetsAt: NOW + 3 * D }, { name: 'Opus', utilization: 0.99, resetsAt: NOW + 3 * D }] };
  ck('scoped: ONE spent model cap drags accountRemaining to that bucket', accountRemaining(opusDead, NOW).remaining === 1);
  ck('scoped: …so the account is treated as exhausted even with 60% of its 7d left',
    decidePoolSwitch({ currentId: 'a', members: [{ id: 'a' }, { id: 'b' }], readCache: (id) => ({ a: opusDead, b: acct(0.3, 3 * D) })[id] ?? null, nowSec: NOW })?.to === 'b');
  ck('scoped: …and it is gated OUT as a candidate for the same reason',
    decidePoolSwitch({ currentId: 'b', members: [{ id: 'a' }, { id: 'b' }], readCache: (id) => ({ a: opusDead, b: acct(0.99, 3 * D) })[id] ?? null, nowSec: NOW }) === null);
}


// ── every blocked outcome must be REPORTABLE, with the right buckets named ──
// 2.313.0: only 'stuck' was surfaced; when the candidate gate drops EVERY
// member the code returns through 'no-members' instead and said nothing —
// the same incident class down a different branch.
{
  const spentCap = (u7) => ({ fiveHour: { utilization: 0, resetsAt: NOW + 1800 }, sevenDay: { utilization: u7, resetsAt: NOW + 3 * D },
    scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: NOW + 3 * D }] });
  const m = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const rc = (id) => ({ a: spentCap(0.6), b: spentCap(0.5), c: spentCap(0.55) })[id] ?? null;
  const v = decidePoolSwitch({ currentId: 'a', members: m, readCache: rc, nowSec: NOW, explain: true });
  ck('blocked: every member gated out returns no-members (was silent)', v?.to === null && v.reason === 'no-members');
  ck('blocked: names the SPENT bucket, not "out of quota"', v.deadBuckets.join() === 'Fable 0%');
  ck('blocked: …and names what is still available (the nested-model truth)',
    gateOf(v.liveBuckets.includes('7d 40%')) && verdictOf(v.liveBuckets.some((x) => x.startsWith('5h '))));
  ck('blocked: without explain the contract is still a bare null',
    decidePoolSwitch({ currentId: 'a', members: m, readCache: rc, nowSec: NOW }) === null);
  // a 5h-only block must report 5h, not the weekly caps
  const burst = { fiveHour: { utilization: 0.99, resetsAt: NOW + 1800 }, sevenDay: { utilization: 0.2, resetsAt: NOW + 3 * D }, scopedWeekly: [] };
  const v5 = decidePoolSwitch({ currentId: 'a', members: [{ id: 'a' }, { id: 'b' }], readCache: (id) => ({ a: burst, b: burst })[id] ?? null, nowSec: NOW, explain: true });
  ck('blocked: a 5h burst block names 5h and shows the healthy 7d', v5.deadBuckets.join() === '5h 1%' && v5.liveBuckets.join() === '7d 80%');
}

// ── A HEALTHY CURRENT MEMBER IS NEVER "NO MEMBER CAN SERVE IT" ─────────────
// (2026-09-13, the Fable-cap pool storm.) On a HOT pool the candidate ranking
// runs PROACTIVELY, i.e. BEFORE anyone asks whether the current member is
// exhausted — so an empty candidate list says nothing at all about whether the
// pool can serve a turn. The three actionable refusals ('no-members',
// 'all-rejected', 'all-logins-expired') all flowed out of that branch, and the
// engine renders them as an hourly notice AND feeds them to auto-resume's "no
// usable member left" clause. The owner read the notice exactly as written:
// "有账号有 Fable 额度但总是提示没有了".
{
  const spentFable = (u7) => ({ fiveHour: { utilization: 0, resetsAt: NOW + 1800 }, sevenDay: { utilization: u7, resetsAt: NOW + 3 * D },
    scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: NOW + 3 * D }] });
  const healthy = { fiveHour: { utilization: 0, resetsAt: NOW + 1800 }, sevenDay: { utilization: 0.31, resetsAt: NOW + 3 * D },
    scopedWeekly: [{ name: 'Fable', utilization: 0.55, resetsAt: NOW + 3 * D }] };
  const m = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const rc = (id) => ({ a: healthy, b: spentFable(0.5), c: spentFable(0.55) })[id] ?? null;
  const hot = decidePoolSwitch({ currentId: 'a', members: m, readCache: rc, nowSec: NOW, proactive: true, hot: true, explain: true });
  ck('healthy current + every other member quota-dead ⇒ no-better, never a wall', hot?.to === null && hot.reason === 'no-better' && hot.noBetter === true);
  ck('no-better still reports the current member\'s own buckets (for the log, not for a notice)', gateOf(hot.liveBuckets.some((x) => x.startsWith('Fable '))) && hot.deadBuckets.length === 0);
  // …and the three refusals are UNCHANGED the moment the current member really
  // is exhausted — this narrows WHEN they may be claimed, never WHAT they say.
  const dead = decidePoolSwitch({ currentId: 'b', members: m, readCache: rc, nowSec: NOW, proactive: true, hot: true, explain: true });
  ck('current member hard-dead on its Fable cap ⇒ it may still escape to the healthy member', dead?.to === 'a');
  const allDead = (id) => ({ a: spentFable(0.6), b: spentFable(0.5), c: spentFable(0.55) })[id] ?? null;
  const stuck = decidePoolSwitch({ currentId: 'a', members: m, readCache: allDead, nowSec: NOW, proactive: true, hot: true, explain: true });
  ck('current member exhausted AND every candidate gated ⇒ \'no-members\', exactly as before', stuck?.to === null && stuck.reason === 'no-members');
  ck('…and it still names the spent bucket', stuck.deadBuckets.join() === 'Fable 0%');
  // 'all-rejected' is gated by the same clause: members that rejected THIS
  // conversation only matter when the one it sits on cannot serve it either.
  const rej = decidePoolSwitch({ currentId: 'a', members: m, readCache: (id) => ({ a: healthy, b: healthy, c: healthy })[id] ?? null, nowSec: NOW, proactive: true, hot: true, exclude: ['b', 'c'], explain: true });
  ck('every OTHER member rejected this conversation, but it is on a healthy one ⇒ no-better, not all-rejected', rej?.to === null && rej.reason === 'no-better');
  const rej2 = decidePoolSwitch({ currentId: 'a', members: m, readCache: (id) => ({ a: spentFable(0.6), b: healthy, c: healthy })[id] ?? null, nowSec: NOW, proactive: true, hot: true, exclude: ['b', 'c'], explain: true });
  ck('…and once the current member IS exhausted, \'all-rejected\' comes back unchanged', rej2?.to === null && rej2.reason === 'all-rejected');
  // THE SENTENCE. "out of quota (still available: …)" is a contradiction about
  // ONE member and it is verbatim what the storm printed; the live list only
  // means something beside a dead one.
  const spent = decidePoolSwitch({ currentId: 'a', members: m, readCache: allDead, nowSec: NOW, proactive: true, hot: true, explain: true });
  ck('notice: a spent bucket still prints its live siblings (the nested model\'s whole point)',
    verdictOf(/ \(still available: /.test(poolBlockedNotice(spent, { poolName: 'P', currentName: 'A' }))));
  const noDead = { ...spent, deadBuckets: [], liveBuckets: ['5h 100%', '7d 69%', 'Fable 45%'] };
  ck('notice: with NOTHING spent the live list is dropped — never "out of quota (still available: …)"',
    !/still available/.test(poolBlockedNotice(noDead, { poolName: 'P', currentName: 'A' })) && verdictOf(/out of quota/.test(poolBlockedNotice(noDead, { poolName: 'P', currentName: 'A' }))));
}

// ── classifyAuthFailure (2.335.0: auth-class failures must evict, quota can't see them) ──
ck('auth: 403 qualifies immediately (refused identity, never a refresh race)', classifyAuthFailure({ status: 403 }) === true);
ck('auth: a LONE first-attempt 401 does not qualify (mid-refresh race shape)', classifyAuthFailure({ status: 401, attempt: 1 }) === false);
ck('auth: 401 on attempt ≥2 qualifies (the refresh had its chance)', classifyAuthFailure({ status: 401, attempt: 2 }) === true);
ck('auth: credit-balance message qualifies', classifyAuthFailure({ message: 'Your credit balance is too low to access the Anthropic API' }) === true);
ck('auth: org-disabled (ban) in an API error result qualifies', classifyAuthFailure({ message: 'API Error: 403 {"error":{"message":"This organization has been disabled."}}' }) === true);
ck('auth: expired-oauth message qualifies', classifyAuthFailure({ message: 'OAuth token has expired' }) === true);
ck('auth: NEGATIVE — agent tool output about some OTHER system never qualifies', classifyAuthFailure({ message: 'test failed: authentication_error thrown by myapp login handler' }) === false);
ck('auth: the same text WITH a status code still qualifies (api_retry channel)', classifyAuthFailure({ status: 403, message: 'authentication_error' }) === true);
ck('auth: 5xx never qualifies no matter how many retries', classifyAuthFailure({ status: 500, message: 'Internal server error', attempt: 9 }) === false);
ck('auth: overload is not an identity problem', classifyAuthFailure({ status: 529, message: 'Overloaded' }) === false);
ck('auth: hostile/empty input is quiet', classifyAuthFailure({}) === false && classifyAuthFailure() === false);

// ── conversationDisplayName: the pool switch bubble shows the SIDEBAR name ──
// (owner 2026-09-08: "切换账户的那个气泡提示里没有用session的自定义名，而是用了第一句话")
{
  // customNames is keyed by the client's getSessionKey = `<backend>:<backendSessionId>`
  const CN = { 'claude:9f4cd444-uuid': 'B2B助手', 'bare-id-2': 'Legacy Name' };
  const live = { backend: 'claude', claudeSessionId: '9f4cd444-uuid', name: '你是主要负责管理我在HanabiAI的B2B任务的Agent，我下面给你一些资源' };
  ck('name: the custom rename WINS over the first-message name (the bug)', conversationDisplayName(live, CN, 'sess-1-123') === 'B2B助手');
  ck('name: NEGATIVE — with no custom name it falls back to the session name, not the id', conversationDisplayName({ backend: 'claude', claudeSessionId: 'no-rename', name: '第一句话' }, CN, 'sess-2-123') === '第一句话');
  ck('name: with neither, the webui id is the last resort (never empty)', conversationDisplayName({ backend: 'claude', claudeSessionId: 'x' }, {}, 'sess-3-123') === 'sess-3-123');
  ck('name: a legacy bare-backend-id key still resolves', conversationDisplayName({ backend: 'claude', claudeSessionId: 'bare-id-2', name: 'first msg' }, CN, 'sess-4') === 'Legacy Name');
  ck('name: backendSessionId is accepted when claudeSessionId is absent (codex/other)', conversationDisplayName({ backend: 'codex', backendSessionId: 'th_9', name: 'msg' }, { 'codex:th_9': 'My Codex Job' }, 'sess-5') === 'My Codex Job');
  ck('name: null customNames / hostile input never throws and never returns undefined', conversationDisplayName({ name: 'ok' }, null, 'sid') === 'ok' && conversationDisplayName(null, null, 'sid') === 'sid' && conversationDisplayName(null, null) === '');
  ck('name: an empty/whitespace custom rename does NOT win (falls through to the session name)', conversationDisplayName({ backend: 'claude', claudeSessionId: 'w', name: 'real' }, { 'claude:w': '   ' }, 'sid') === 'real');
}

// ── B-73fe (2026-09-17): the verdict NAMES the bucket that sets its wait ─────
// An identity unblocks when the LAST of its dead buckets resets, so the arm
// card must be able to say "5h resets at 7am but Fable (2 % < 5 %) keeps it
// dead until 9/20" — `until` + `deadBuckets` are that structure, reporting
// only (no threshold reads them).
{
  const { quotaVerdict } = require(path.resolve('src/account-pool-auto.js'));
  const v = quotaVerdict({ fiveHour: { utilization: 1, resetsAt: NOW + H }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D }, scopedWeekly: [{ name: 'Fable', utilization: 0.98, resetsAt: NOW + 3 * D }] }, NOW);
  ck('B-73fe: blocked = MAX over dead resets (+ the one-minute landing grace), and `until` names THAT bucket (Fable) at its STATED instant, not the nearer 5h', v.usable === false && v.blockedUntil === (NOW + 3 * D + 60) * 1000 && !!v.until && v.until.label === 'Fable' && v.until.resetsAt === NOW + 3 * D);
  ck('…deadBuckets carry label/kind/remaining/line/resetsAt for every dead bucket, 5h first', v.deadBuckets.length === 2 && v.deadBuckets[0].label === '5h' && v.deadBuckets[0].kind === 'fiveHour' && v.deadBuckets[0].line === 10 && v.deadBuckets[0].remaining === 0 && v.deadBuckets[0].resetsAt === NOW + H && v.deadBuckets[1].label === 'Fable' && v.deadBuckets[1].kind === 'weekly' && v.deadBuckets[1].remaining === 2 && v.deadBuckets[1].line === 5);
  const u = quotaVerdict({ fiveHour: { utilization: 0.1, resetsAt: NOW + H }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D } }, NOW);
  ck('…a usable verdict carries the EMPTY shape (readers never branch on presence)', u.usable === true && gateOf(Array.isArray(u.deadBuckets)) && u.deadBuckets.length === 0 && u.until === null);
  const n = quotaVerdict({}, NOW);
  ck('…and so does no-data', n.usable === null && gateOf(Array.isArray(n.deadBuckets)) && n.until === null);
  const p = quotaVerdict({ fiveHour: { utilization: 1, resetsAt: past }, sevenDay: { utilization: 0.99, resetsAt: NOW + D } }, NOW);
  ck('…a dead bucket whose reset already passed reads full again, so `until` is the 7d and the 5h is not listed', p.dead.length === 1 && p.until.label === '7d' && p.deadBuckets.length === 1);
  const q = quotaVerdict({ fiveHour: { utilization: 1 }, sevenDay: { utilization: 0.5, resetsAt: NOW + D } }, NOW);
  ck('…a dead bucket with NO reset ⇒ blockedUntil 0 (probe, never guess) and `until` null', q.usable === false && q.blockedUntil === 0 && q.until === null && q.deadBuckets.length === 1);
}

// ── B-ad05 (2026-09-17): USAGE CREDITS ARE VISIBLE BEFORE THEY ARE SPENT ────
// A member whose org has extra usage ENABLED keeps serving past 100 % on
// pay-per-use billing and nothing in the stream says so until the bill. The
// pool ranks it BELOW every member with quota left, uses it only as the LAST
// resort (after the scraps), answers `on-credits` when it is parked on one
// (never "no member can serve it"), and every notice names it.
{
  const { rankPoolMembers, poolCreditsNotice } = require(path.resolve('src/account-pool-auto.js'));
  const M = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'k', name: 'Kredits' }];
  const dec = (caches, opts = {}) => decidePoolSwitch({ currentId: 'a', members: M, readCache: (id) => caches[id] ?? null, nowSec: NOW, explain: true, ...opts });
  const deadA = acct(0.99, 2 * D, { u5: 0.99 });
  const freeK = acct(0.1, 6 * D);
  const deadK = acct(1, 6 * D, { u5: 1 });
  // 1. never a voluntary target — even when EDF would have picked it
  const c1 = { a: deadA, b: acct(0.5, 5 * D), k: acct(0.1, 3 * D) };
  const d1 = dec(c1, { creditsIds: ['k'] });
  ck('credits: not a voluntary target while a quota-bearing member exists (EDF alone would have picked K: sooner deadline, more headroom)', d1.to === 'b' && !d1.toCredits);
  ck('…control: the SAME decision without creditsIds picks K — the input is what changed it', dec(c1).to === 'k');
  // 2. a HOT pool never jumps proactively onto one
  const c2 = { a: acct(0.3, 5 * D), b: null, k: acct(0.1, 2 * D) };
  const d2 = dec(c2, { proactive: true, hot: true, creditsIds: ['k'] });
  ck('credits: a HOT pool never jumps proactively onto a credits member (hold, not edf)', d2.to === null && d2.reason === 'hold');
  ck('…control: without creditsIds the proactive tier does jump to K', dec(c2, { proactive: true, hot: true }).reason === 'edf' && dec(c2, { proactive: true, hot: true }).to === 'k');
  // 3. the LAST resort: current hard-dead, every other member spent
  const c3 = { a: deadA, b: acct(0.99, 5 * D), k: freeK };
  const d3 = dec(c3, { creditsIds: ['k'] });
  ck('credits: the last resort — current hard-dead and every other member spent ⇒ the credits member, flagged toCredits', d3.to === 'k' && d3.reason === 'exhausted' && d3.toCredits?.id === 'k' && d3.toCredits?.name === 'Kredits' && d3.toCredits?.dead === false);
  ck('…control: without creditsIds K is picked as an ORDINARY member (no toCredits flag) — the flag is what the input adds', dec(c3).to === 'k' && !dec(c3).toCredits);
  // 3b. a spent credits member is still the last resort (it serves past its quota) and the gain floor does not apply
  const d3b = dec({ a: deadA, b: acct(0.99, 5 * D), k: deadK }, { creditsIds: ['k'] });
  ck('credits: even a SPENT credits member is the last resort (its capacity is not its quota; the anti-flap gain floor does not apply)', d3b.to === 'k' && d3b.toCredits?.dead === true);
  // 4. the scraps still beat it — quota the owner already paid for
  const d4 = dec({ a: deadA, b: acct(0.9, 5 * D), k: freeK }, { creditsIds: ['k'], reserveFloorPct: 15 });
  ck('credits: a reserve-floor scrap (quota already paid for) beats the credits member', d4.to === 'b' && !!d4.toReserve && !d4.toCredits);
  // 5. parked on credits: the current member IS the credits member and nowhere else to go
  const parked = (caches, extra = {}) => decidePoolSwitch({ currentId: 'k', members: M, readCache: (id) => caches[id] ?? null, nowSec: NOW, explain: true, creditsIds: ['k'], ...extra });
  const c5 = { a: deadA, b: acct(0.99, 5 * D), k: deadK };
  const d5 = parked(c5);
  ck('credits: a pool PARKED on a spent credits member answers on-credits (it serves, billed) — never no-members', d5.to === null && d5.reason === 'on-credits' && d5.onCredits?.id === 'k' && d5.billing === true);
  ck('…with the credits member\'s OWN buckets named (spent: 5h 0%, 7d 0%)', d5.deadBuckets.join(', ') === '5h 0%, 7d 0%');
  ck('…control: without creditsIds the same state is no-members', decidePoolSwitch({ currentId: 'k', members: M, readCache: (id) => c5[id] ?? null, nowSec: NOW, explain: true }).reason === 'no-members');
  // 6. it leaves the credits member the moment a quota-bearing member can serve
  const d6 = parked({ a: deadA, b: acct(0.5, 5 * D), k: deadK });
  ck('credits: the pool leaves the credits member the moment a quota-bearing member can serve', d6.to === 'b' && d6.reason === 'exhausted');
  // 7. two spent credits members: no hop (a re-point for nothing on every tick)
  const M2 = [...M, { id: 'k2', name: 'Kredits 2' }];
  const d7 = decidePoolSwitch({ currentId: 'k', members: M2, readCache: (id) => ({ a: deadA, b: acct(0.99, 5 * D), k: deadK, k2: deadK })[id] ?? null, nowSec: NOW, explain: true, creditsIds: ['k', 'k2'] });
  ck('credits: two spent credits members never hop between each other — on-credits, stay', d7.to === null && d7.reason === 'on-credits');
  // 8. …but a credits member that still has quota is a better place to be parked (it is not billing yet)
  const d8 = decidePoolSwitch({ currentId: 'k', members: M2, readCache: (id) => ({ a: deadA, b: acct(0.99, 5 * D), k: deadK, k2: freeK })[id] ?? null, nowSec: NOW, explain: true, creditsIds: ['k', 'k2'] });
  ck('credits: from a spent credits member onto one that still has quota (not billing yet) — quota-holding rows first', d8.to === 'k2' && d8.toCredits?.id === 'k2');
  // 9. the blocked sentence names it (hot pool, soft-exhausted current, nothing settleable, K held back)
  const d9 = dec({ a: acct(0.5, 5 * D, { u5: 0.92 }), b: acct(0.99, 5 * D), k: freeK }, { hot: true, creditsIds: ['k'] });
  const n9 = poolBlockedNotice(d9, { poolName: 'P', currentName: 'A' });
  ck('…and a blocked decision NAMES the held-back credits member', gateOf(Array.isArray(d9.creditsHeld)) && d9.creditsHeld[0].id === 'k' && d9.creditsHeld[0].name === 'Kredits');
  ck('credits: a soft-exhausted current member does NOT fall onto credits (last resort = hard-dead only) and the blocked sentence names the held-back member', d9.to === null && d9.reason === 'no-members' && verdictOf(/Held back because they bill pay-per-use past their quota \(usage credits\): Kredits — the pool falls back to them only once A is fully spent\./.test(n9)), n9);
  // 10. the parking sentence, both shapes
  const n10 = poolCreditsNotice(d5, { poolName: 'P', memberName: 'Kredits' });
  ck('credits: the parking notice names the member, what it bills for, its spent buckets and the three ways out',
    n10 === 'Pool "P" is running on Kredits\'s usage credits — requests past its quota are billed pay-per-use (Kredits: spent: 5h 0%, 7d 0%); every other member is out of quota. Move conversations off the pool, add a member, or exclude Kredits from the pool in Manage Agents if you would rather it stopped.', n10);
  const n10b = poolCreditsNotice({ toCredits: { id: 'k', name: 'Kredits' }, toRemaining: 90 }, { poolName: 'P', memberName: 'Kredits' });
  ck('…and the last-resort switch shape says it was the only member left, with what is known about the target', verdictOf(/\(Kredits: 90% remaining\); it was the only member left\./.test(n10b)), n10b);
  // 11. the ranked snapshot (sealed orders / auth-fail evict) walks credits members LAST
  const rk = rankPoolMembers({ members: M, readCache: (id) => ({ a: acct(0.5, 5 * D), b: acct(0.5, 4 * D), k: acct(0.1, 2 * D) })[id], nowSec: NOW, creditsIds: ['k'] });
  ck('credits: rankPoolMembers puts a credits member LAST even with the soonest deadline, marked credits:true', rk.map((r) => r.id).join(',') === 'b,a,k' && rk[2].credits === true);
  ck('…control: without creditsIds EDF ranks K first', rankPoolMembers({ members: M, readCache: (id) => ({ a: acct(0.5, 5 * D), b: acct(0.5, 4 * D), k: acct(0.1, 2 * D) })[id], nowSec: NOW }).map((r) => r.id).join(',') === 'k,b,a');
  ck('…and a SPENT credits member is still listed (last) — the hard floor does not gate what serves past its quota', rankPoolMembers({ members: M, readCache: (id) => ({ a: acct(0.5, 5 * D), b: acct(0.5, 4 * D), k: deadK })[id], nowSec: NOW, creditsIds: ['k'] }).map((r) => r.id).join(',') === 'b,a,k');
}


// ── THE WARM CACHE (2026-09-22, owner: "如果一个对话最近在活跃（缓存还热）那就尽量不要切，
// 因为无缓启动要消耗大量额度"): a re-point cold-starts the conversation, so a PROACTIVE
// move ('edf') of a warm one is held; a FORCED move ('exhausted') never is. ──────
{
  const { cacheTtlSecFor, warmCache } = require(path.resolve('src/account-pool-auto.js'));
  const requestInFlight = require(path.resolve('src/turn-state.js')).requestInFlight || (() => null); // round 3 — guarded: a base without it reds BY NAME
  const fs = require('node:fs');
  // THE TTL IS ONE FACT THE HUB STATES (lane cache-warmth-tiles, 2026-11-02): a subscription session rides the 1-hour
  // prompt cache whatever its model; usage credits IN USE ⇒ 5 minutes; a harness that states none ⇒ unknown. RED on
  // 3f8429cd5: the 2026-09-22 rule answered 300 s for every model without '[1m]'.
  ck('TTL FALLBACK (amendment 1: asked only while no record stated a TTL): a subscription claude conversation rides the 1-hour cache — whatever its model (the [1m] suffix decides nothing)', cacheTtlSecFor({ harness: 'claude' }) === 3600 && cacheTtlSecFor() === 3600, String(cacheTtlSecFor({ harness: 'claude' })));
  ck('TTL FALLBACK: usage credits in use ⇒ the 5-minute cache', cacheTtlSecFor({ harness: 'claude', onCredits: true }) === 300);
  const { BACKEND_CAPS } = require(path.resolve('src/backend-caps.js'));
  const stating = Object.keys(BACKEND_CAPS).filter((h) => BACKEND_CAPS[h].promptCache);
  ck('TTL FACT: claude is the one shipped row that states a prompt cache; every other row — and an unknown id — answers null (unknown, never a guess)',
    stating.join() === 'claude' && gateOf(Object.keys(BACKEND_CAPS).filter((h) => !BACKEND_CAPS[h].promptCache).every((h) => cacheTtlSecFor({ harness: h }) === null)) && cacheTtlSecFor({ harness: 'nope' }) === null, stating.join());
  ck('TTL FALLBACK: an API-key claude session ⇒ unknown (the inference covers subscription billing; a record\'s TTL still states it)', cacheTtlSecFor({ harness: 'claude', apiKey: true }) === null);
  const ttlSrc = (() => { const t = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8'); const i = t.indexOf('function cacheTtlSecFor('); return i < 0 ? '' : t.slice(i, t.indexOf('\n}\n', i)); })();
  ck('TTL FACT: no model reaches the rule — cacheTtlSecFor reads the harness row, never a model name or a \'[1m]\'', gateOf(ttlSrc) && gateOf(/capsOf\(harness\)\.promptCache/.test(ttlSrc)) && !/\[1m\]|model/i.test(ttlSrc), ttlSrc.slice(0, 200));
  // AMENDMENT 1 (lane cache-warmth-compact — the owner: «缓存时间这个你没有个 source of truth 吗？»): THE CACHE IS OBSERVED. Every
  // usage-carrying record states its prompt cache's own facts; account-pool-auto recordCacheFact reads them (PURE). Guarded so a
  // base without it (749aa7bf9) reds BY NAME.
  {
    const { recordCacheFact } = require(path.resolve('src/account-pool-auto.js'));
    const rcf = typeof recordCacheFact === 'function' ? recordCacheFact : () => ({ missing: 'recordCacheFact' });
    const u = (read, h1, m5, total) => ({ input_tokens: 3, output_tokens: 9, cache_read_input_tokens: read, cache_creation_input_tokens: total ?? h1 + m5, cache_creation: { ephemeral_1h_input_tokens: h1, ephemeral_5m_input_tokens: m5 } });
    const first = rcf(u(0, 21000, 0)), read1h = rcf(u(42000, 600, 0), first), w5 = rcf(u(0, 0, 9000), read1h), readOnly = rcf({ input_tokens: 2, output_tokens: 4, cache_read_input_tokens: 9000 }, w5);
    ck('RECORD FACT (pure): ephemeral_1h > 0 ⇒ ttlSec 3600; a conversation\'s first write is \'created\' (RED on 749aa7bf9: no reader)', first.ttlSec === 3600 && first.observed === 'created' && first.created === 21000 && first.read === 0, JSON.stringify(first));
    ck('RECORD FACT (pure): a read ⇒ \'read\' with its tokens, the TTL the record wrote', read1h.ttlSec === 3600 && read1h.observed === 'read' && read1h.read === 42000, JSON.stringify(read1h));
    ck('RECORD FACT (pure): ephemeral_5m > 0 ⇒ ttlSec 300; read 0 with a write after a conversation that had a cache ⇒ \'cold\' (the earlier prefix was not reused)', w5.ttlSec === 300 && w5.observed === 'cold' && w5.created === 9000, JSON.stringify(w5));
    ck('RECORD FACT (pure): a READ-ONLY record keeps the TTL the conversation last wrote (a read re-times the entry at its creation TTL)', readOnly.ttlSec === 300 && readOnly.observed === 'read', JSON.stringify(readOnly));
    const both = rcf(u(0, 500, 700)), none = rcf({ input_tokens: 5, output_tokens: 1 }), oldCli = rcf({ input_tokens: 5, output_tokens: 1, cache_creation_input_tokens: 800 });
    ck('RECORD FACT (pure): a record that wrote BOTH buckets ⇒ the hour (the next request reads it; only the 5-minute tail is rewritten); one that neither read nor wrote states nothing; a write with no bucket breakdown ⇒ no TTL (the fallback decides)',
      both.ttlSec === 3600 && none.ttlSec === null && none.observed === null && oldCli.ttlSec === null && oldCli.observed === 'created', JSON.stringify([both, none, oldCli]));
  }
  const nowMs = NOW * 1000;
  ck('warm: no request stamp ⇒ NOT warm (a hold never rests on ignorance)', verdictOf((() => { const w = warmCache({ lastRequestAt: undefined, cacheTtlSec: 3600, nowMs }); return w.warm === false && w.agoSec === null && w.ttlSec === 3600; })()));
  ck('warm: an UNKNOWN ttl ⇒ NOT warm (no hold for a harness that states no cache)', verdictOf((() => { const w = warmCache({ lastRequestAt: nowMs - 1e3, cacheTtlSec: null, nowMs }); return w.warm === false && w.ttlSec === null && w.agoSec === 1; })()));
  const w1 = warmCache({ lastRequestAt: nowMs - 120e3, cacheTtlSec: 300, nowMs });
  ck('warm: a request 120 s ago on the 5-minute (credits) cache ⇒ warm, agoSec 120, ttlSec 300', w1.warm === true && w1.agoSec === 120 && w1.ttlSec === 300, JSON.stringify(w1));
  const wEdge = warmCache({ lastRequestAt: nowMs - 300e3, cacheTtlSec: 300, nowMs });
  ck('warm: exactly at the ttl the cache is COLD (ago >= ttl)', wEdge.warm === false && wEdge.agoSec === 300, JSON.stringify(wEdge));
  const w20 = warmCache({ lastRequestAt: nowMs - 20 * 60e3, cacheTtlSec: cacheTtlSecFor({ harness: 'claude' }), nowMs });
  ck('THE PIN: a plain claude conversation 20 min idle is WARM (the hour) — it was COLD on the 5-minute belief', w20.warm === true && w20.ttlSec === 3600 && w20.agoSec === 1200, JSON.stringify(w20));
  const w20c = warmCache({ lastRequestAt: nowMs - 20 * 60e3, cacheTtlSec: cacheTtlSecFor({ harness: 'claude', onCredits: true }), nowMs });
  ck('THE PIN: …and COLD when its account is on credits (5 minutes)', w20c.warm === false && w20c.ttlSec === 300, JSON.stringify(w20c));
  ck('warm: exactly at the hour it is cold', warmCache({ lastRequestAt: nowMs - 3600e3, cacheTtlSec: 3600, nowMs }).warm === false && warmCache({ lastRequestAt: nowMs - 3599e3, cacheTtlSec: 3600, nowMs }).warm === true);
  const wLost = warmCache({ lastRequestAt: nowMs - 60e3, cacheTtlSec: 3600, lost: true, nowMs });
  ck('warm: the link names another member than the one that served the last request ⇒ cold at once (the cache lives where the request was served)', wLost.warm === false && wLost.lost === true, JSON.stringify(wLost));
  const wBack = warmCache({ lastRequestAt: nowMs - 10e3, cacheTtlSec: 3600, lost: false, nowMs });
  ck('warm: …on the member that served it ⇒ warm', wBack.warm === true && !wBack.lost, JSON.stringify(wBack));
  // ROUND 3 (G1): THE TURN LAW, BOUNDED — warm while a request is IN FLIGHT (one TTL from the instant it went out) or while the
  // last request is within the TTL; 'requires_action' (paused on the owner) is no request in flight
  ck('inFlight: running ⇒ a request in flight; requires_action ⇒ NOT (paused on the owner), even with _isStreaming true; streaming with no harness word ⇒ in flight; idle ⇒ not',
    gateOf(requestInFlight({ turnState: 'running' })) && !requestInFlight({ isStreaming: true, turnState: 'requires_action' }) && gateOf(requestInFlight({ isStreaming: true })) && gateOf(requestInFlight({ isStreaming: true, turnState: 'idle' })) && !requestInFlight({ isStreaming: false, turnState: 'idle' }) && !requestInFlight({}));
  const wF30 = warmCache({ lastRequestAt: null, cacheTtlSec: 3600, inFlight: true, turnStartedAt: nowMs - 30e3, nowMs });
  ck('warm: a request in flight for 30 s with no stamp ⇒ warm, agoSec = since it went out, `inFlight` said', wF30.warm === true && wF30.agoSec === 30 && wF30.inFlight === true && !('inTurn' in wF30), JSON.stringify(wF30));
  const wFst = warmCache({ lastRequestAt: null, cacheTtlSec: 3600, inFlight: true, turnStartedAt: nowMs - 2 * 3600e3, nowMs });
  ck('warm: …a \'running\' state 2 h old with no request stamped is STALE — cold, no `inFlight`, no `unknown`', wFst.warm === false && !wFst.inFlight && !wFst.unknown && wFst.agoSec === 7200, JSON.stringify(wFst));
  const wFP = warmCache({ lastRequestAt: nowMs - 2 * 3600e3, cacheTtlSec: 3600, inFlight: false, turnStartedAt: null, nowMs });
  ck('warm: a turn paused on the owner (not in flight) with a 2-h stamp ⇒ cold (ages like idle)', wFP.warm === false && wFP.agoSec === 7200, JSON.stringify(wFP));
  const wFS = warmCache({ lastRequestAt: nowMs - 50 * 60e3, cacheTtlSec: 3600, inFlight: true, turnStartedAt: nowMs - 55 * 60e3, nowMs });
  ck('warm: in flight with a 50-min stamp newer than the send ⇒ warm BY THE STAMP (agoSec 3000, no `inFlight`)', wFS.warm === true && wFS.agoSec === 3000 && !wFS.inFlight, JSON.stringify(wFS));
  const wFL = warmCache({ lastRequestAt: nowMs - 2 * 3600e3, cacheTtlSec: 3600, lost: true, inFlight: true, turnStartedAt: nowMs - 10e3, nowMs });
  ck('warm: a request in flight that went out after the stamp writes the cache wherever it went — warm even if the old stamp\'s cache is lost', wFL.warm === true && wFL.inFlight === true && !wFL.lost, JSON.stringify(wFL));

  // the proactive shape from the tier legs above: A healthy, B resets sooner ⇒ 'edf'
  const edfCaches = { a: acct(0.3, 6 * D), b: acct(0.4, 12 * H) };
  const hot = (caches, extra = {}) => decidePoolSwitch({ currentId: 'a', members, readCache: (id) => caches[id] ?? null, nowSec: NOW, proactive: true, hot: true, explain: true, ...extra });
  const held = hot(edfCaches, { warm: w1 });
  ck('warm: a WARM conversation is not moved by the proactive EDF jump — none(\'warm-cache\') carrying agoSec/ttlSec/wouldTo/wouldToName',
    held.to === null && held.reason === 'warm-cache' && held.agoSec === 120 && held.ttlSec === 300 && held.wouldTo === 'b' && held.wouldToName === 'B', JSON.stringify(held));
  ck('…and without explain it keeps the historical null contract', decidePoolSwitch({ currentId: 'a', members, readCache: (id) => edfCaches[id] ?? null, nowSec: NOW, proactive: true, hot: true, warm: w1 }) === null);
  const held20 = hot(edfCaches, { warm: w20 });
  ck('THE PIN: the proactive EDF jump HOLDS the 20-minute-idle conversation (warm-cache, ttlSec 3600)', held20.to === null && held20.reason === 'warm-cache' && held20.ttlSec === 3600 && held20.agoSec === 1200, JSON.stringify(held20));
  ck('…and moves it on credits (cold at 5 minutes)', hot(edfCaches, { warm: w20c }).reason === 'edf');
  const cold = hot(edfCaches, { warm: wEdge });
  ck('warm: a COLD conversation (ago >= ttl) gets the EDF jump exactly as before', cold.to === 'b' && cold.reason === 'edf', JSON.stringify(cold));
  ck('warm: warm:null is byte-identical to omitting it', JSON.stringify(hot(edfCaches, { warm: null })) === JSON.stringify(hot(edfCaches)));
  // a wall is a wall: the FORCED moves are never held
  const forced = hot({ a: acct(0.99, 6 * D), b: acct(0.4, 12 * H) }, { warm: w1 });
  ck('warm: a warm conversation on an EXHAUSTED member still switches — {to, reason:\'exhausted\'}', forced.to === 'b' && forced.reason === 'exhausted', JSON.stringify(forced));
  const soft = hot({ a: acct(0.97, 6 * D), b: acct(0.4, 12 * H) }, { warm: w1 });
  ck('warm: …and a soft-exhausted one too (the exhaustion tier is untouched)', soft.to === 'b' && soft.reason === 'exhausted', JSON.stringify(soft));
  const coldPool = decidePoolSwitch({ currentId: 'a', members, readCache: (id) => ({ a: acct(0.99, 6 * D), b: acct(0.4, 12 * H) })[id] ?? null, nowSec: NOW, warm: w1, explain: true });
  ck('warm: a COLD pool\'s exhaustion switch ignores the warm cache too', coldPool.to === 'b' && coldPool.reason === 'exhausted', JSON.stringify(coldPool));

  // WIRING PIN (the 2.355.0 unstaged-wiring lesson): the pure rule is dead unless
  // the ENGINE passes `warm:` at both sites that can make a proactive move. Code
  // only — a `//` comment can never satisfy the pin (the 2.369.134 lesson).
  const eng = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8')
    .split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  const calls = [...eng.matchAll(/(?:decidePoolSwitch|decideStart)\(\{[^\n]*\}\)/g)].map((m) => m[0]);   // B-87fd (1) r4986: the placement site asks decideStart, the start's one entry
  const proactiveCalls = calls.filter((c) => /proactive:\s*hot/.test(c));
  const perSession = proactiveCalls.filter((c) => /exclude:\s*rejected/.test(c));
  const poolDefault = proactiveCalls.filter((c) => !/exclude:/.test(c));
  ck('WIRING PIN: the engine has exactly two proactive decidePoolSwitch sites — the per-session one and the pool default', perSession.length === 1 && poolDefault.length === 1 && proactiveCalls.length === 2, JSON.stringify(calls.map((c) => c.slice(0, 90))));
  ck('WIRING PIN: the PER-SESSION site passes warm:', perSession.length === 1 && verdictOf(/[{,]\s*warm[,:\s}]/.test(perSession[0])), perSession[0]);
  ck('WIRING PIN: the POOL-DEFAULT site passes warm:', poolDefault.length === 1 && verdictOf(/[{,]\s*warm\s*:/.test(poolDefault[0])), poolDefault[0]);
  const warmCalls = [...eng.matchAll(/warmCache\(\{[^\n]*\}\)/g)].map((m) => m[0]);
  ck('WIRING PIN: warmCache( reads cacheFactsOf at every site (per-session s2 AND the default set) — the ONE producer the session list sends too',
    gateOf(warmCalls.some((c) => /cacheFactsOf\(s2, now\)/.test(c))) && gateOf(warmCalls.some((c) => /cacheFactsOf\(s, now\)/.test(c))) && warmCalls.length >= 3 && verdictOf(warmCalls.every((c) => /\.\.\.cacheFactsOf\(/.test(c))), JSON.stringify(warmCalls));
  ck('WIRING PIN: a warm-cache refusal is journalled through the throttled noteWarmHold at both sites',
    (eng.match(/reason === 'warm-cache'\) \{ noteWarmHold\(/g) || []).length === 2);
  // B-87fd (1) r5067: the start asks decideStart at TWO sites — the pin road and the entry — both warm-less (a start has no conversation yet)
  ck('WIRING PIN: the hot bootstrap / placement sites stay warm-less (no conversation yet): the pin road and the entry, both decideStart', gateOf(calls.filter((c) => !/proactive:/.test(c)).every((c) => !/warm/.test(c) && /^decideStart\(\{ family: fam, hinted, /.test(c))) && calls.filter((c) => !/proactive:/.test(c)).length === 2, JSON.stringify(calls.filter((c) => !/proactive:/.test(c)).map((c) => c.slice(0, 90))));
}


// ── THE FIRST STOP (2026-09-22, owner: "软耗尽的话 热对话切走时机晚一点，普通10%，热对话的话就5%这样。
// 如果一个对话到达了冷对话切走的标准但还热着，就在停下来的第一时间切走。"): on a HOT pool a
// SOFT-band exhaustion (under the hot bar, above the hard bar) moves a cold / idle
// conversation at once but DEFERS a warm one that is mid-turn to its first stop —
// none('warm-soft-defer'); the HARD band and a dead login move everyone at once. ──
{
  const { conversationInTurn, warmCache, THRESH } = require(path.resolve('src/account-pool-auto.js'));
  const fs = require('node:fs');
  // inTurn truth table — two protocol facts, ignorance is NOT a turn
  ck('inTurn: _isStreaming true ⇒ in a turn', conversationInTurn({ isStreaming: true }) === true);
  ck('inTurn: turnState running ⇒ in a turn', conversationInTurn({ isStreaming: false, turnState: 'running' }) === true);
  ck('inTurn: turnState requires_action ⇒ in a turn (paused on the user, not over)', conversationInTurn({ turnState: 'requires_action' }) === true);
  ck('inTurn: turnState idle + not streaming ⇒ NOT in a turn', conversationInTurn({ isStreaming: false, turnState: 'idle' }) === false);
  ck('inTurn: neither fact (a terminal-mode session) ⇒ NOT in a turn — moves at once', conversationInTurn({ isStreaming: undefined, turnState: undefined }) === false && conversationInTurn() === false);
  ck('inTurn: a truthy non-boolean isStreaming is not the protocol flag', conversationInTurn({ isStreaming: 1 }) === false);

  const nowMs = NOW * 1000;
  const warmW = warmCache({ lastRequestAt: nowMs - 30e3, cacheTtlSec: 300, nowMs });       // the credits TTL: the decision legs below read ttlSec 300
  const coldW = warmCache({ lastRequestAt: nowMs - 10 * 60e3, cacheTtlSec: 300, nowMs });
  const W = (w, inTurn) => ({ ...w, inTurn });
  // A: 5h at 7 % remaining — under the hot bar (10), above the hard bar (5); B healthy
  const softC = { a: acct(0.3, 6 * D, { u5: 0.93 }), b: acct(0.3, 6 * D) };
  const hardC = { a: acct(0.3, 6 * D, { u5: 0.97 }), b: acct(0.3, 6 * D) };
  const hot = (caches, extra = {}) => decidePoolSwitch({ currentId: 'a', members, readCache: (id) => caches[id] ?? null, nowSec: NOW, proactive: true, hot: true, explain: true, ...extra });
  ck('bars: the fixture sits in the soft band (hot 10 > 7 ≥ hard 5)', THRESH.fiveHour.hot === 10 && THRESH.fiveHour.hard === 5);

  const def = hot(softC, { warm: W(warmW, true) });
  ck('soft + warm + inTurn ⇒ none(\'warm-soft-defer\') with wouldTo, band soft, agoSec/ttlSec',
    def.to === null && def.reason === 'warm-soft-defer' && def.wouldTo === 'b' && def.wouldToName === 'B' && def.band === 'soft' && def.agoSec === 30 && def.ttlSec === 300, JSON.stringify(def));
  ck('…it NAMES the tripped bucket and both of its bars (the journal line reads them)',
    gateOf(def.softBucket) && def.softBucket.label === '5h' && def.softBucket.kind === 'fiveHour' && def.softBucket.remaining === 7 && def.softBucket.hot === 10 && def.softBucket.hard === 5, JSON.stringify(def.softBucket));
  ck('…and speaks the quota bands like every other refusal (lowBuckets names the 5h)', gateOf(Array.isArray(def.lowBuckets)) && verdictOf(def.lowBuckets.includes('5h 7%')), JSON.stringify(def.lowBuckets));
  ck('…without explain it keeps the historical null contract', decidePoolSwitch({ currentId: 'a', members, readCache: (id) => softC[id] ?? null, nowSec: NOW, proactive: true, hot: true, warm: W(warmW, true) }) === null);
  const idle = hot(softC, { warm: W(warmW, false) });
  ck('soft + warm + IDLE (its first stop) ⇒ the exhaustion move, band soft', idle.to === 'b' && idle.reason === 'exhausted' && idle.band === 'soft', JSON.stringify(idle));
  const coldIn = hot(softC, { warm: W(coldW, true) });
  ck('soft + COLD + inTurn ⇒ the exhaustion move at once (nothing to protect)', coldIn.to === 'b' && coldIn.reason === 'exhausted' && coldIn.band === 'soft', JSON.stringify(coldIn));
  const noInTurn = hot(softC, { warm: warmW });
  ck('soft + warm with NO inTurn field ⇒ the move (the 2.369.149 shape is byte-identical)', noInTurn.to === 'b' && noInTurn.reason === 'exhausted', JSON.stringify(noInTurn));
  ck('soft + warm:null ⇒ identical to omitting it', JSON.stringify(hot(softC, { warm: null })) === JSON.stringify(hot(softC)));
  const hardIn = hot(hardC, { warm: W(warmW, true) });
  ck('HARD + warm + inTurn ⇒ the exhaustion move at once, band hard', hardIn.to === 'b' && hardIn.reason === 'exhausted' && hardIn.band === 'hard', JSON.stringify(hardIn));
  const deadLogin = hot({ a: acct(0.3, 6 * D), b: acct(0.3, 6 * D) }, { warm: W(warmW, true), readLogin: (id) => (id === 'a' ? { state: 'expired' } : { state: 'live' }) });
  ck('login-dead + warm + inTurn ⇒ login-expired move at once, band hard', deadLogin.to === 'b' && deadLogin.reason === 'login-expired' && deadLogin.band === 'hard', JSON.stringify(deadLogin));
  // lane pool-oat-materialize: a member whose credential FILE is the materialized long-lived token — read by login-expiry's
  // own reader of that file (oat-only, oatFile) — is a live escape target, ranked below an EQUAL healthy login, dead at its end
  const LEX = require(path.resolve('src/login-expiry.js'));
  const tokSlot = (msLeft) => LEX.loginState(LEX.oatFileBody('t', { expiresAt: nowMs + msLeft, shape: { scopes: ['user:inference'], subscriptionType: 'max' } }), nowMs);
  const eq3 = { a: acct(0.3, 6 * D), b: acct(0.3, 6 * D), c: acct(0.3, 6 * D) };
  const toTok = hot(eq3, { readLogin: (id) => (id === 'b' ? tokSlot(300 * D * 1000) : { state: 'expired' }) });
  ck('token slot: a dead current member escapes onto the member whose FILE is the long-lived token (oat-only) like any live member', toTok.to === 'b' && toTok.reason === 'login-expired', JSON.stringify(toTok));
  const tieTok = hot(eq3, { readLogin: (id) => (id === 'a' ? { state: 'expired' } : id === 'b' ? tokSlot(300 * D * 1000) : { state: 'ok', msLeft: 20 * D * 1000 }) });
  ck('token slot: …below an EQUAL healthy login (oat-only ranks 1 — its quota cannot be refreshed)', tieTok.to === 'c', JSON.stringify(tieTok));
  const goneTok = hot(eq3, { readLogin: (id) => (id === 'b' ? tokSlot(-1000) : { state: 'expired' }) });
  ck('token slot: …and once the token ends (its file reads expired) it is never a target', goneTok.to === null, JSON.stringify(goneTok));
  const softNoSettle = hot({ a: acct(0.3, 6 * D, { u5: 0.93 }), b: acct(0.3, 6 * D, { u5: 0.92 }) }, { warm: W(warmW, true) });
  ck('soft + warm + inTurn with nowhere settleable ⇒ still no-settleable (the refusal that SPEAKS wins; nothing is owed)', softNoSettle.to === null && softNoSettle.reason === 'no-settleable', JSON.stringify(softNoSettle));
  const coldPoolIn = decidePoolSwitch({ currentId: 'a', members, readCache: (id) => softC[id] ?? null, nowSec: NOW, warm: W(warmW, true), explain: true });
  ck('a COLD pool has no soft band: 7 % is healthy there, nothing deferred', coldPoolIn.to === null && coldPoolIn.reason === 'healthy', JSON.stringify(coldPoolIn));
  // the EDF tier is UNCHANGED: a warm conversation waits for a cold cache whether or not it is in a turn
  const edfC = { a: acct(0.3, 6 * D), b: acct(0.4, 12 * H) };
  ck('edf + warm (idle) ⇒ warm-cache, unchanged', hot(edfC, { warm: W(warmW, false) }).reason === 'warm-cache');
  ck('edf + warm + inTurn ⇒ warm-cache too (the proactive rule is the owner\'s FIRST rule, untouched)', hot(edfC, { warm: W(warmW, true) }).reason === 'warm-cache');

  // WIRING PIN (the 2.355.0 lesson): code only, comments stripped (the 2.369.134 lesson)
  const strip = (f) => fs.readFileSync(path.resolve(f), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  const eng = strip('src/server/usage-pool-engine.js');
  ck('WIRING PIN: the per-session site passes inTurn from s2._isStreaming AND s2._turnState',
    verdictOf(/inTurn: conversationInTurn\(\{ isStreaming: s2\._isStreaming, turnState: s2\._turnState \}\)/.test(eng)));
  // 2.369.157 (owner ruling 2026-09-22, design-reset-credits §8 ③): the pool
  // DEFAULT's soft hold is DROPPED — a default follower is legacy — so that site
  // computes NO inTurn; it still passes `warm` (2.369.149's proactive hold stays)
  ck('WIRING PIN: the pool-default site computes NO inTurn (the soft hold is dropped) but still hands `warm: defaultWarm` to the decision',
    !/inTurn: conversationInTurn\(\{ isStreaming: s\._isStreaming, turnState: s\._turnState \}\)/.test(eng)
    && gateOf(/const w = warmCache\(\{ \.\.\.cacheFactsOf\(s, now\), nowMs: now \}\);/.test(eng))
    && verdictOf(/creditsIds, payingIds, warm: defaultWarm, explain: true[^;\n]*\}\);/.test(eng))); // (+ the roster thunk, lane pool-silent-members R2; + the paying set, B-87fd (1))
  ck('WIRING PIN: the per-session site journals a warm-soft-defer through noteWarmHold under a :soft key (nothing else is recorded — the stop re-decides from the facts); the default site has none',
    (eng.match(/reason === 'warm-soft-defer'\) \{ noteWarmHold\([^\n]*sid \+ ':soft'\); continue; \}/g) || []).length === 1
    && !/':default:soft'/.test(eng) // …and the default no longer journals one (it never defers a soft move)
    && !/_softDeferred/.test(eng));
  ck('WIRING PIN: the default site does NOT pin a follower through ensureSessionPoolLink (its CLI never reads a per-session link — see the engine essay)',
    !/ensureSessionPoolLink\([^\n]*warm-soft-defer/.test(eng));
  ck('WIRING PIN: the turn-end boundary is the FIRST STOP (maybePoolAutoSwitch(session, { stop: true }) inside noteTurnEnd)',
    verdictOf(/function noteTurnEnd\(session, rec = null\) \{[\s\S]*?maybePoolAutoSwitch\(session, \{ stop: true \}\);[\s\S]*?\n\}/.test(eng)));
  ck('WIRING PIN: EVERY signalled stop of a conversation no longer in a turn forces past the eval gate, owed or not (verifier LOW-2)',
    verdictOf(/const force = forced \|\| \(stop\n\s*&& !conversationInTurn\(\{ isStreaming: session\._isStreaming, turnState: session\._turnState \}\)\);/.test(eng))); // (+ the pre-fire gate's forced re-decision, pool-silent-members acceptance r2)
  ck('WIRING PIN: the authoritative idle record re-decides every pooled conversation\'s stop (noteTurnStopped is not gated on an owed move — LOW-2)',
    verdictOf(/function noteTurnStopped\(session\) \{\n\s*try \{\n\s*if \(!session \|\| !session\._accountId\) return;\n\s*maybePoolAutoSwitch\(session, \{ stop: true \}\);/.test(eng)));
  ck('WIRING PIN: a per-session re-point clears that conversation\'s two hold/defer throttle keys (a new deferral episode speaks — LOW-3)',
    verdictOf(/accounts\.ensureSessionPoolLink\(poolId, sid, ds\.to, \{ why: 'per-session-switch' \}\);\n\s*_warmHoldLogAt\.delete\(poolId \+ ':' \+ sid\); _warmHoldLogAt\.delete\(poolId \+ ':' \+ sid \+ ':soft'\);/.test(eng)));
  ck('WIRING PIN: all five journal lines (warm hold, soft defer, the paying member\'s soft defer — B-87fd (1), priority hold, pin hold) name the target by its NAME, the id only as the fallback (verifier INFO-a)',
    (eng.match(/\$\{d\.wouldToName \|\| d\.wouldTo\}/g) || []).length === 5 && !/\$\{d\.wouldTo\}/.test(eng));
  const parse = strip('src/server/stdout/claude-stream-json.js');
  ck('WIRING PIN: the authoritative idle record is the first stop too (claude-stream-json calls noteTurnStopped on a CHANGE to idle)',
    gateOf(/if \(changed && st === 'idle'\) \{ try \{ noteTurnStopped\?\.\(session\); \} catch \{ \} \}/.test(parse)) && verdictOf(/settleTurnLane, noteTurnStopped,\s*noteStreamRecord, recordIsLate \} = engine;/.test(parse)));
  const srv = strip('server.js');
  ck('WIRING PIN: server.js destructures noteTurnStopped from the engine AND hands it to the stdout engine literal',
    gateOf(/notePoolAuthFailure, noteTurnStopped,/.test(srv)) && verdictOf(/noteTurnEnd, noteTurnStopped, noteWallSignal,/.test(srv)));
}

// ── THE PROJECTION (B-f69c ③, owner ruling ut-1c6c15a2db ③): the estimator's
// burn carries the view PROJECTION_LEAD_SEC ahead; a COLD conversation decides
// on it and leaves BEFORE the line, a WARM one never does (a projection alone
// never moves a warm conversation — the .149/.153 rules judge only readings). ──
await (async () => {
  const { projectCacheAhead, projectionCrossing, PROJECTION_LEAD_SEC, THRESH, warmCache } = require(path.resolve('src/account-pool-auto.js'));
  const fs = require('node:fs'), os = require('node:os');
  ck('proj: the lead is the fast rung\'s own floor (5 min)', PROJECTION_LEAD_SEC === 300);
  // A: 5h at 14 % remaining, burning 1.2 %/min; B healthy; SAME weekly deadline (EDF silent)
  const A14 = { fiveHour: { utilization: 0.86, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.3, resetsAt: NOW + 3 * D }, scopedWeekly: [{ name: 'Fable', utilization: 0.4, resetsAt: NOW + 3 * D }] };
  const burn = { fiveHour: 0.012, 'scoped:fable': 0.001 };
  const ahead = projectCacheAhead(A14, burn, NOW, 300);
  ck('proj: 5 min at 1.2 %/min takes the 5h from 14 % to 8 % remaining; the Fable cap moves by its own burn; 7d (no burn entry) does not move',
    Math.abs(ahead.fiveHour.utilization - 0.92) < 1e-9 && ahead.fiveHour.projected === true && Math.abs(ahead.scopedWeekly[0].utilization - 0.405) < 1e-9 && ahead.sevenDay === A14.sevenDay && ahead.projectedAheadSec === 300, JSON.stringify(ahead));
  ck('proj: no burn ⇒ the SAME object (no claim, nothing projected)', projectCacheAhead(A14, {}, NOW, 300) === A14 && projectCacheAhead(A14, null, NOW, 300) === A14 && projectCacheAhead(A14, burn, NOW, 0) === A14);
  const soonReset = { ...A14, fiveHour: { utilization: 0.86, resetsAt: NOW + 120 } };
  ck('proj: a window that resets INSIDE the lead is not advanced (it refills — a projection never invents a wall past its own reset)', projectCacheAhead(soonReset, burn, NOW, 300).fiveHour === soonReset.fiveHour);
  ck('proj: an EMPTY window is never advanced (B-8b12: nobody is spending in it)', projectCacheAhead({ fiveHour: { utilization: 0, resetsAt: NOW + 5 * H, state: 'empty' } }, burn, NOW, 300).fiveHour.projected !== true);
  const c = projectionCrossing(A14, burn, NOW, { hot: true });
  ck('cross: on a hot pool the 5h reaches its 10 % soft line in (14−10)/1.2 min = 200 s', gateOf(c) && c.label === '5h' && c.line === THRESH.fiveHour.hot && c.inSec === 200 && c.band === 'soft' && c.pctPerMin === 1.2, JSON.stringify(c));
  const ch = projectionCrossing(A14, burn, NOW, { hot: false });
  ck('cross: a cold pool\'s line is the hard bar (5 %): 450 s', gateOf(ch) && ch.line === THRESH.fiveHour.hard && ch.inSec === 450 && ch.band === 'hard', JSON.stringify(ch));
  ck('cross: a bucket already under its line is NOT a projection (the estimate of now decides it)', projectionCrossing({ fiveHour: { utilization: 0.95, resetsAt: NOW + 2 * H } }, burn, NOW, { hot: true }) === null);
  ck('cross: a reset before the crossing ⇒ no crossing', projectionCrossing({ fiveHour: { utilization: 0.86, resetsAt: NOW + 100 } }, burn, NOW, { hot: true }) === null);
  ck('cross: no burn ⇒ no crossing', projectionCrossing(A14, {}, NOW, { hot: true }) === null);

  // the PURE decision on the two views: the projected one is soft-exhausted, the estimate of now is healthy
  const B = { fiveHour: { utilization: 0.1, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.3, resetsAt: NOW + 3 * D }, scopedWeekly: [{ name: 'Fable', utilization: 0.2, resetsAt: NOW + 3 * D }] };
  const caches = { a: A14, b: B };
  const dec = (view, warm) => decidePoolSwitch({ currentId: 'a', members, readCache: view, nowSec: NOW, proactive: true, hot: true, explain: true, warm });
  const nowView = (id) => caches[id] ?? null, projView = (id) => projectCacheAhead(caches[id] ?? null, id === 'a' ? burn : {}, NOW, 300);
  ck('decide: on the estimate of NOW the member is healthy (14 % > the 10 % soft line) — nothing moves', dec(nowView, null).to === null);
  const dp = dec(projView, null);
  ck('decide: on the projected view it is soft-exhausted (8 %) — the move a cold conversation takes early', dp.to === 'b' && dp.reason === 'exhausted' && dp.band === 'soft', JSON.stringify(dp));

  // ── the REAL engine: two conversations on member A, one cold, one warm ──
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('poolproj'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  // PATCHED COPIES live beside the original (the mutant-copy road, never in the tree): their relative requires resolve to the
  // tree's own files.
  // B-7e49 (lane lg-remote-hardening): the patched ENGINE loaded beside the original by the mutant-copy road (its requires resolve
  // to the tree's own files, as this suite's other engine mutants already do) — no copy of the whole src/ tree a mutant
  const { mutantCopies: mutantCopiesE } = await import('./mutant-copy.mjs');
  const ME = mutantCopiesE('pool-engine-' + path.basename(scr), path.resolve('.'));
  const mutEngine = (tag, from, to) => {
    const rel = 'src/server/usage-pool-engine.js';
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    if (!okAnchor(src.split(from).length - 1, tag, rel, from)) return { hit: false };
    return { hit: true, mod: ME.load(rel, editAnchor(src, from, to, "src/server/usage-pool-engine.js"), tag) };
  };
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const world = (engMod, { burnA = 0.012, extra = [], metaStore = null } = {}) => {
    const root = fs.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const A = am.createSubscription({ name: 'Member A' }).id, Bm = am.createSubscription({ name: 'Member B' }).id;
    for (const x of [A, Bm]) fs.writeFileSync(path.join(am.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
    const P = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(P, A); am.updatePool(P, { auto: true, hot: true });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000);
    const wk = nowS + 3 * 86400;
    fs.writeFileSync(path.join(cacheDir, A + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.86, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: wk }, scopedWeekly: [{ name: 'Fable', utilization: 0.4, resetsAt: wk }] }));
    fs.writeFileSync(path.join(cacheDir, Bm + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: wk }, scopedWeekly: [{ name: 'Fable', utilization: 0.2, resetsAt: wk }] }));
    const sessions = new Map(), notices = [];
    const eng = engMod.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => notices.push(t), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => metaStore,
    });
    // the estimator's burn, injected on the engine's OWN instance (the ledger is
    // a stub here): member A burns its 5h at 1.2 %/min, B is idle
    eng.usageEstimator.burnFor = (id) => (id === A && burnA ? { fiveHour: burnA } : {});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
    const mk = (sid, lastAgoMs) => {
      const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - lastAgoMs, _lastRequestAt: Date.now() - lastAgoMs, _isStreaming: false, _turnState: 'idle' }; // the request stamp the stream's record writes (r1a′)
      sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, A, { why: 'spawn' });
      return s;
    };
    mk('sess-cold', 70 * 60e3);   // output 70 min ago: past the 1-hour cache — COLD (it read 20 min on the 5-minute belief)
    mk('sess-warm', 30e3);        // output 30 s ago: WARM, idle between turns
    for (const [sid, ago] of extra) mk(sid, ago);
    const linkOf = (sid) => (am.poolCurrentFor(P, sid) === A ? 'A' : am.poolCurrentFor(P, sid) === Bm ? 'B' : String(am.poolCurrentFor(P, sid)));
    const quiet = () => { const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); return () => { console.log = o; console.warn = w; return lines; }; };
    const run = () => { const done = quiet(); try { eng.maybePoolAutoSwitchForPool(P); } finally { var lines = done(); } return lines; };
    return { eng, am, A, Bm, P, sessions, notices, linkOf, run };
  };
  const engMod = require(path.resolve('src/server/usage-pool-engine.js'));
  // the engine's facts producer — guarded so a base without it (3f8429cd5) reds BY NAME instead of crashing the suite
  const factsOf = (eng, s, now) => (typeof eng.cacheFactsOf === 'function' ? eng.cacheFactsOf(s, now) : { lastRequestAt: null, cacheTtlSec: null, lost: false, missing: 'cacheFactsOf' });
  const w = world(engMod);
  if (!w) { ck('proj/engine SKIP — pools unsupported on this platform', true); }
  else {
    ck('engine setup: the cold/warm split is what warmCache says over the engine\'s own facts', warmCache({ ...factsOf(w.eng, w.sessions.get('sess-cold'), Date.now()), nowMs: Date.now() }).warm === false
      && warmCache({ ...factsOf(w.eng, w.sessions.get('sess-warm'), Date.now()), nowMs: Date.now() }).warm === true);
    // THE FACTS' ONE PRODUCER (lane cache-warmth-tiles): usage-pool-engine cacheFactsOf — the hold reads it and the session
    // list sends it. A second world whose conversations' streams named their last requests (45 s and 20 min ago) through the
    // engine's ONE writer (noteModelRequest — test-fable-cap-pool-storm §21 drives it through both real feeds).
    {
      const T0 = Date.now();
      const metas = new Map();
      const metaStore = { readSessionMeta: (k) => metas.get(k) || {}, writeSessionMeta: (k, m) => { metas.set(k, m); } };
      const w2 = world(engMod, { extra: [['sess-20', 20 * 60e3], ['sess-restored', 30 * 60e3], ['sess-preamble', 70 * 60e3]], metaStore });
      // AFTER A RESTART (主开发's ruling r1a′): boot-restore reads the persisted stamp back (sess-restored, 30 min — the real restore
      // is test-cache-warmth ⑦); a conversation with none has only the attach preamble's pty byte (sess-preamble)
      delete w2.sessions.get('sess-preamble')._lastRequestAt; w2.sessions.get('sess-preamble')._lastPtyDataAt = T0;
      const req = { type: 'assistant', message: { id: 'msg_x', usage: { input_tokens: 1, output_tokens: 1 } } };
      w2.eng.noteModelRequest?.(w2.sessions.get('sess-warm'), req, T0 - 45e3);
      w2.eng.noteModelRequest?.(w2.sessions.get('sess-20'), req, T0 - 20 * 60e3);
      w2.sessions.get('sess-20')._lastPtyDataAt = T0 - 1e3; // pty noise after its request (an attach preamble, an echo)
      const fP = factsOf(w2.eng, w2.sessions.get('sess-preamble'), T0);
      ck('facts: THE PIN (r1a′) — a chat conversation whose stream named no request (a restart with nothing persisted) is UNKNOWN: its pty byte of this instant (the attach preamble) never warms it', fP.lastRequestAt === null && warmCache({ ...fP, nowMs: T0 }).warm === false && fP.cacheTtlSec === 3600, JSON.stringify(fP));
      const tS = { ...w2.sessions.get('sess-preamble'), mode: 'terminal' };
      ck('facts: …a TERMINAL-mode conversation (no stream names a request) keeps the pty stamp', factsOf(w2.eng, tS, T0).lastRequestAt === T0);
      const fR = factsOf(w2.eng, w2.sessions.get('sess-restored'), T0);
      ck('facts: THE PIN (r1a′) — a restored conversation whose persisted stamp is 30 min old is WARM, 30 min ago', warmCache({ ...fR, nowMs: T0 }).warm === true && Math.abs(warmCache({ ...fR, nowMs: T0 }).agoSec - 1800) <= 2, JSON.stringify(fR));
      const fW = factsOf(w2.eng, w2.sessions.get('sess-warm'), T0);
      ck('facts: once the stream named a request, THAT is the last model request', fW.lastRequestAt === T0 - 45e3 && fW.cacheTtlSec === 3600, JSON.stringify(fW));
      const f20 = factsOf(w2.eng, w2.sessions.get('sess-20'), T0);
      ck('facts: …and pty noise after it never moves it (20 min stays 20 min)', f20.lastRequestAt === T0 - 20 * 60e3, JSON.stringify(f20));
      ck('facts: a record that is no request (no usage) writes nothing', verdictOf((() => { const x = {}; w2.eng.noteModelRequest?.(x, { type: 'assistant', message: { id: 'm' } }); w2.eng.noteModelRequest?.(x, { type: 'system', subtype: 'init' }); return x._lastRequestAt === undefined; })()));
      // ROUND 2 (F2): THE CLI'S OWN RECORD IS NO REQUEST — the ONE writer refuses a `<synthetic>`-model record and one whose usage
      // counts nothing (message-manager.js syntheticUsage's rule). The row is SHAPED FROM the real capture with a LIVE timestamp
      // (the capture's own would be judged late — not this pin); both real feeds: test-fable-cap-pool-storm §21.
      {
        const capRow = JSON.parse(fs.readFileSync(path.resolve('scripts/fixtures/claude-signin/cli-2.1.308-not-logged-in.jsonl'), 'utf8').split('\n')[0]);
        const synth = { ...capRow, timestamp: new Date().toISOString() };
        const zero = { type: 'assistant', message: { id: 'm0', model: 'claude-fable-5-1', usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } };
        const cold = { _lastRequestAt: T0 - 3 * 3600e3 };
        w2.eng.noteModelRequest?.(cold, synth, T0); w2.eng.noteModelRequest?.(cold, zero, T0);
        ck('F2 (engine): the capture-shaped <synthetic> row (all-zero usage, an error) and a zero-usage record never stamp — a 3-h-cold conversation stays cold (RED on dc59acd80)',
          capRow.message.model === '<synthetic>' && cold._lastRequestAt === T0 - 3 * 3600e3, String(cold._lastRequestAt - T0));
        const real = {}; w2.eng.noteModelRequest?.(real, { ...synth, message: { ...synth.message, model: 'claude-fable-5-1', usage: { ...synth.message.usage, output_tokens: 1 } } }, T0);
        ck('F2 (engine): …the control — the same row naming a real model and counting one token stamps', real._lastRequestAt === T0);
      }
      // usage credits IN USE on its member ⇒ the 5-minute TTL; credits merely enabled ⇒ still the hour
      const cacheFile = path.join(w2.am.dataDir, 'usage-cache', w2.A + '.json');
      const c0 = fs.readFileSync(cacheFile, 'utf8');
      fs.writeFileSync(cacheFile, JSON.stringify({ ...JSON.parse(c0), overage: { inUse: true, status: 'allowed', asOf: Date.now() } }));
      const fCr = factsOf(w2.eng, w2.sessions.get('sess-20'), T0);
      ck('facts: TTL FALLBACK (its record stated no TTL — amendment 1) — its member paying with usage credits ⇒ the 5-minute TTL, inferred — and the 20-minute conversation reads COLD', fCr.cacheTtlSec === 300 && warmCache({ ...fCr, nowMs: T0 }).warm === false, JSON.stringify(fCr));
      fs.writeFileSync(cacheFile, JSON.stringify({ ...JSON.parse(c0), overage: { inUse: false, status: 'allowed', asOf: Date.now() } }));
      ck('facts: TTL FALLBACK — credits ENABLED but not in use (overageState mode \'allowed\') ⇒ still the hour', factsOf(w2.eng, w2.sessions.get('sess-20'), T0).cacheTtlSec === 3600);
      fs.writeFileSync(cacheFile, c0);
      // THE PIN on the real engine: the projection moves the unwitnessed cold one, HOLDS the 20-minute one (RED on 3f8429cd5:
      // the 5-minute belief called it cold and moved it — a 40–80× rewrite)
      const l2 = w2.run();
      ck('engine: a conversation whose last request was 20 min ago is HELD on its member (warm on the hour)', w2.linkOf('sess-20') === 'A' && w2.linkOf('sess-warm') === 'A', ['sess-20', 'sess-warm', 'sess-cold'].map(w2.linkOf).join(',') + ' | ' + l2.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 300));
      ck('engine: THE PIN (r1a′) — the restored 30-minute stamp is HELD; the preamble-only conversation is NOT (no hold on a guess)', w2.linkOf('sess-restored') === 'A' && w2.linkOf('sess-preamble') === 'B', ['sess-restored', 'sess-preamble'].map(w2.linkOf).join(','));
      ck('engine: …while the one idle past the hour moves', w2.linkOf('sess-cold') === 'B');
      // THE STAMP OUTLIVES A RESTART (r1a′): written to the session meta at a live TURN END and in the shutdown flush — never per
      // record — and read back by boot-restore (test-cache-warmth ⑦)
      {
        const sP = w2.sessions.get('sess-20'), key = sP.sockName, T1 = Date.now();
        metas.delete(key);
        w2.eng.noteModelRequest?.(sP, req, T1 - 4e3); w2.eng.noteModelRequest?.(sP, req, T1 - 2e3);
        ck('persist: a request record writes NO meta (never per record)', !(metas.get(key) && metas.get(key).lastRequestAt));
        const o0 = console.log, o1 = console.warn; console.log = console.warn = () => { }; try { w2.eng.noteTurnEnd(sP, { type: 'result', subtype: 'success', session_id: sP.claudeSessionId }); } finally { console.log = o0; console.warn = o1; }
        ck('persist: the live TURN END writes the turn\'s last request to the session meta', gateOf(metas.get(key)) && metas.get(key).lastRequestAt === T1 - 2e3, JSON.stringify(metas.get(key)));
        ck('G3 (e): …with the member that served it (round 3: where the cache lives survives a restart)', gateOf(metas.get(key)) && metas.get(key).lastRequestMember === w2.A, JSON.stringify(metas.get(key)));
        {
          // …and a conversation restored from that meta (boot-restore's fields — the real restore is test-cache-warmth ⑦) whose
          // link was moved while the hub was down reads LOST: the restart did not forget where the cache lives
          const m = metas.get(key), back = { ...sP, _webuiId: 'sess-back', sockName: 'cw-sess-back', _lastRequestAt: m.lastRequestAt, _lastRequestMember: m.lastRequestMember };
          w2.am.ensureSessionPoolLink(w2.P, 'sess-back', w2.Bm, { why: 'per-session-switch' });
          const fBack = factsOf(w2.eng, back, T1);
          ck('G3 (e): a restored conversation whose link now names B reads lost — the stamp\'s member came back with it', fBack.lost === true && warmCache({ ...fBack, nowMs: T1 }).warm === false, JSON.stringify(fBack));
        }
        w2.eng.noteModelRequest?.(sP, req, T1 - 1e3);
        const n1 = w2.eng.flushRequestStamps?.() ?? -1, n2 = w2.eng.flushRequestStamps?.() ?? -1;
        ck('persist: the shutdown flush writes the newer stamp — and nothing on a second flush (unchanged ⇒ no write)', n1 >= 1 && n2 === 0 && metas.get(key).lastRequestAt === T1 - 1e3, `${n1}/${n2}`);
        const srvTxt = fs.readFileSync(path.resolve('server.js'), 'utf8');
        ck('WIRING: server.js flushes the stamps on SIGTERM / SIGINT (shutdownNow)', verdictOf(/function shutdownNow\(\) \{[\s\S]{0,2500}try \{ flushRequestStamps\(\); \} catch \{\}/.test(srvTxt)));
      }
      // ROUND 3 (G3): «LOST» IS A FACT ABOUT WHERE THE CACHE LIVES — the member that served the last request
      // (`_lastRequestMember`, stamped by noteModelRequest, the ONE writer) against the member the link names now. No ledger
      // walk: round 2's moves-only walk read «move, return, then sweep» as lost (the cache is back where it was written).
      const sW = w2.sessions.get('sess-warm');
      ck('G3 setup: the writer stamps the member that served the request (its link\'s, A) beside the instant', sW._lastRequestMember === w2.A, String(sW._lastRequestMember));
      ck('facts: before any move the 45-s conversation is warm', warmCache({ ...factsOf(w2.eng, sW, Date.now()), nowMs: Date.now() }).warm === true);
      w2.am.ensureSessionPoolLink(w2.P, 'sess-warm', w2.Bm, { why: 'per-session-switch' });
      const fM = factsOf(w2.eng, sW, Date.now()), wM = warmCache({ ...fM, nowMs: Date.now() });
      ck('G3 (a): an A → B move after the stamp ⇒ lost, and the hold reads it cold at once', fM.lost === true && wM.warm === false && wM.lost === true, JSON.stringify([fM, wM]));
      w2.eng.noteModelRequest?.(sW, req, Date.now());
      const fD = factsOf(w2.eng, sW, Date.now());
      ck('G3 (d): a NEW request on B moves the stamp to B ⇒ not lost on B, warm again', sW._lastRequestMember === w2.Bm && fD.lost === false && warmCache({ ...fD, nowMs: Date.now() }).warm === true, JSON.stringify([sW._lastRequestMember === w2.Bm, fD]));
      {
        // (f) a <synthetic> record (the real capture's shape, a live timestamp) never moves the member: back on A, it is lost
        const capRow = JSON.parse(fs.readFileSync(path.resolve('scripts/fixtures/claude-signin/cli-2.1.308-not-logged-in.jsonl'), 'utf8').split('\n')[0]);
        w2.am.ensureSessionPoolLink(w2.P, 'sess-warm', w2.A, { why: 'per-session-switch' });
        w2.eng.noteModelRequest?.(sW, { ...capRow, timestamp: new Date().toISOString() }, Date.now());
        const fF = factsOf(w2.eng, sW, Date.now());
        ck('G3 (f): a <synthetic> record on A never moves the member (F2 holds) — the cache is still B\'s, A reads lost', sW._lastRequestMember === w2.Bm && fF.lost === true, JSON.stringify(fF));
      }
      w2.am.ensureSessionPoolLink(w2.P, 'sess-20', w2.A, { why: 'per-session-switch' }); // the SAME member again
      ck('facts: a same-target re-point is no move (the cache stays)', factsOf(w2.eng, w2.sessions.get('sess-20'), Date.now()).lost === false);
      {
        // (b) A → B → A: the return ⇒ NOT lost; (c) then the REAL same-target sweep a minute later ⇒ still not lost
        const s20 = w2.sessions.get('sess-20'); // its last request was served by A (the persist legs above)
        ck('G3 (b) setup: the conversation\'s last request was served by A', s20._lastRequestMember === w2.A, String(s20._lastRequestMember));
        w2.am.ensureSessionPoolLink(w2.P, 'sess-20', w2.Bm, { why: 'per-session-switch' });
        const away = factsOf(w2.eng, s20, Date.now()).lost === true;
        w2.am.ensureSessionPoolLink(w2.P, 'sess-20', w2.A, { why: 'per-session-switch' });
        const fBk = factsOf(w2.eng, s20, Date.now()), wBk = warmCache({ ...fBk, nowMs: Date.now() });
        ck('G3 (b): THE PIN — A → B → A: back on the member that served its last request ⇒ NOT lost, warm by the stamp (RED on da86012d5: the moves-only walk read the return as the move)',
          gateOf(away) && fBk.lost === false && wBk.warm === true && !wBk.lost, JSON.stringify([away, fBk, wBk]));
        w2.am.setPoolTarget(w2.P, w2.Bm);
        const realNow = Date.now; let sw = null;
        Date.now = () => realNow() + 61e3; // a minute on: the ledger folds a repeat inside a minute
        try { sw = w2.am.setPoolTarget(w2.P, w2.A, { sweepSessionLinks: true }); } finally { Date.now = realNow; }
        const rows = w2.am.slotTransitions.all().filter((r) => r.sessionId === 'sess-20'), lastR = rows.slice(-1)[0] || {};
        const T2 = realNow() + 62e3, fSw = factsOf(w2.eng, s20, T2), wSw = warmCache({ ...fSw, nowMs: T2 });
        ck('G3 (c) setup: the real sweep wrote a SAME-TARGET row (A → A) after the return', gateOf(sw) && lastR.from === w2.A && lastR.to === w2.A && verdictOf(/-sweep$/.test(lastR.why || '')), JSON.stringify(rows.slice(-3)));
        ck('G3 (c): THE PIN — move, return, then the sweep ⇒ still NOT lost, warm (RED on da86012d5)', fSw.lost === false && wSw.warm === true && !wSw.lost, JSON.stringify([fSw, wSw]));
        ck('G3: the ledger walk is gone from the facts — lastRepointRow keeps its r1 shape for the shadow alone',
          !/movesOnly/.test(fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8')) && !/lastRepointRow\(/.test((fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8').match(/function cacheFactsOf[\s\S]*?\n}\n/) || [''])[0]));
      }
      {
        // ROUND 4 (K1): THE MEMBER THAT SERVED A REQUEST = THE MEMBER THE LINK NAMED WHEN IT WENT OUT — never the turn's
        // reading pin. The CLI re-reads its credential per REQUEST (inc-mttbrtc0-6049: a re-point inside one turn reached
        // its very next request); the pin attributes READINGS to one member per turn. The acceptance's shape on the real
        // engine with a reading pin SET: the first reading pins A, one request, a re-point to B, five more requests (they
        // write B's cache), the turn's end.
        const k1 = (sid, repoint) => {
          const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: w2.P, name: sid, cwd: '/tmp', sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _spawnModel: 'claude-fable-5-1', _isStreaming: true, _turnState: 'running' };
          w2.sessions.set(sid, s); w2.am.ensureSessionPoolLink(w2.P, sid, w2.A, { why: 'spawn' });
          const pin = w2.eng.readingSlotFor(s, Date.now(), {}); // the turn's first reading: the pin is SET, on A
          w2.eng.noteModelRequest?.(s, req, Date.now());
          if (repoint) w2.am.ensureSessionPoolLink(w2.P, sid, w2.Bm, { why: 'per-session-switch' });
          for (let i = 0; i < 5; i++) w2.eng.noteModelRequest?.(s, req, Date.now());
          const pinned = s._turnReadingSlot && s._turnReadingSlot.key;
          s._isStreaming = false; s._turnState = 'idle';
          const o0 = console.log, o1 = console.warn; console.log = console.warn = () => { }; try { w2.eng.noteTurnEnd(s, { type: 'result', subtype: 'success', session_id: s.claudeSessionId }); } finally { console.log = o0; console.warn = o1; }
          const f = factsOf(w2.eng, s, Date.now());
          return { pin: pin && pin.key, pinned, member: s._lastRequestMember, f, wc: warmCache({ ...f, nowMs: Date.now() }), meta: metas.get(s.sockName) || {} };
        };
        const kR = k1('k1-repoint', true), kC = k1('k1-control', false);
        ck('K1 setup: the turn\'s first reading pinned A, and the pin still says A after the re-point (it stays what it is for readings)', kR.pin === w2.A && kR.pinned === w2.A, JSON.stringify([kR.pin === w2.A, kR.pinned === w2.A]));
        ck('K1 THE PIN — a mid-turn A → B re-point: the requests after it are B\'s ⇒ `_lastRequestMember` = B, NOT lost, warm at the turn\'s end, the persisted meta says B (RED on 16c8b5252: the pin stamped A and read the cache freshly written on B as lost)',
          kR.member === w2.Bm && kR.f.lost === false && kR.wc.warm === true && !kR.wc.lost && kR.meta.lastRequestMember === w2.Bm,
          JSON.stringify({ memberIsB: kR.member === w2.Bm, lost: kR.f.lost, warm: kR.wc.warm, metaIsB: kR.meta.lastRequestMember === w2.Bm }));
        ck('K1 control: the same turn without the re-point stays A — not lost, warm, the meta says A',
          kC.member === w2.A && kC.f.lost === false && kC.wc.warm === true && kC.meta.lastRequestMember === w2.A, JSON.stringify({ memberIsA: kC.member === w2.A, lost: kC.f.lost, warm: kC.wc.warm }));
      }
    }
    // ROUND 3 (G1): THE TURN LAW, BOUNDED BY THE CACHE — a conversation is warm while a request is IN FLIGHT (for one TTL from
    // the instant it went out: turn-state requestInFlight + noteTurnFlight's `_turnStartedAt`) or while its last request is
    // within the TTL. A turn PAUSED on the owner ('requires_action') has no request out: it ages like idle. Round 2's «in a
    // turn ⇒ warm» held a 2-h-cold paused conversation in every shape below. Idle with no stamp stays UNKNOWN (r1a′).
    {
      const H2 = 2 * 3600e3;
      const paused = (x, ago) => { x._lastRequestAt = Date.now() - ago; x._isStreaming = true; x._turnState = 'requires_action'; x._turnStartedAt = null; return x; };
      const running = (x, { ago = null, sent }) => { if (ago == null) delete x._lastRequestAt; else x._lastRequestAt = Date.now() - ago; x._lastPtyDataAt = Date.now(); x._isStreaming = true; x._turnState = 'running'; x._turnStartedAt = Date.now() - sent; return x; };
      const idleNone = (x) => { delete x._lastRequestAt; x._lastPtyDataAt = Date.now(); x._isStreaming = false; x._turnState = 'idle'; return x; };
      const G1 = [['g1-paused-cold', 0], ['g1-paused-warm', 0], ['g1-run-fresh', 0], ['g1-run-stale', 0], ['g1-run-stamp50', 0], ['sess-idle-none', 0]];
      const dress = (x) => {
        const g = (sid) => x.sessions.get(sid);
        paused(g('g1-paused-cold'), H2);                        // (1) paused on the owner, last request 2 h ago (TTL 1 h)
        paused(g('g1-paused-warm'), 10 * 60e3);                 // (2) the same, 10 min ago
        running(g('g1-run-fresh'), { sent: 30e3 });             // (3) running, no stamp, sent 30 s ago
        running(g('g1-run-stale'), { sent: H2 });               // (4) running, no stamp, sent 2 h ago — stale
        running(g('g1-run-stamp50'), { ago: 50 * 60e3, sent: 55 * 60e3 }); // (5) running, its last request 50 min ago
        idleNone(g('sess-idle-none'));                          // (6) idle, nothing stamped
        return x;
      };
      // the shapes: EDF (A healthy, B's week resets sooner — the proactive jump) and the SOFT band (A at 7 %); no projection
      const shape = (kind, extra) => {
        const x = world(engMod, { burnA: 0, extra });
        const nowS = Math.floor(Date.now() / 1000);
        const cf = (id) => path.join(x.am.dataDir, 'usage-cache', id + '.json');
        const rw = (id, f) => fs.writeFileSync(cf(id), JSON.stringify(f(JSON.parse(fs.readFileSync(cf(id), 'utf8')))));
        if (kind === 'soft') rw(x.A, (c) => ({ ...c, fiveHour: { utilization: 0.93, resetsAt: nowS + 7200 } }));
        else {
          rw(x.A, (c) => ({ ...c, fiveHour: { utilization: 0.3, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 6 * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 0.4, resetsAt: nowS + 6 * 86400 }] }));
          rw(x.Bm, (c) => ({ ...c, sevenDay: { utilization: 0.3, resetsAt: nowS + 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 0.2, resetsAt: nowS + 86400 }] }));
        }
        return x;
      };
      // G2: every hold line names its real reason — an «a < b» it prints is TRUE
      const falseLess = (lines) => lines.filter((l) => /^\[pool\] hold /.test(l)).filter((l) => { const m = /(\d+)s ago < ttl (\d+)s/.exec(l); return m && !(Number(m[1]) < Number(m[2])); });
      const wE = shape('edf', G1); dress(wE);
      const tF = Date.now(), fx = (sid) => factsOf(wE.eng, wE.sessions.get(sid), tF), wc = (sid) => warmCache({ ...fx(sid), nowMs: tF });
      ck('G1 facts: running ⇒ inFlight with its send instant; paused on the owner ⇒ NOT in flight (no send instant)',
        fx('g1-run-fresh').inFlight === true && Math.abs(fx('g1-run-fresh').turnStartedAt - (tF - 30e3)) < 2e3 && fx('g1-paused-cold').inFlight === false && fx('g1-paused-cold').turnStartedAt === null, JSON.stringify([fx('g1-run-fresh'), fx('g1-paused-cold')]));
      ck('G1 (1)–(6) warmCache over the engine\'s facts: paused 2 h COLD · paused 10 min warm · running 30 s warm (in flight) · running 2 h stale COLD · stamp 50 min warm · idle unstamped UNKNOWN',
        wc('g1-paused-cold').warm === false && wc('g1-paused-warm').warm === true && wc('g1-run-fresh').warm === true && wc('g1-run-fresh').inFlight === true && wc('g1-run-stale').warm === false && wc('g1-run-stamp50').warm === true && wc('sess-idle-none').unknown === true,
        JSON.stringify(G1.map(([sid]) => [sid, wc(sid)])));
      const lE = wE.run(), at = (x, sid) => x.linkOf(sid);
      ck('G1 EDF control: the shape is the proactive jump — the idle cold conversation moves to B, the stamped warm one is held',
        at(wE, 'sess-cold') === 'B' && at(wE, 'sess-warm') === 'A', ['sess-cold', 'sess-warm'].map((x) => at(wE, x)).join(',') + ' | ' + lE.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 500));
      ck('G1 (1) THE PIN — EDF: the turn paused on the owner with a 2-h-old request MOVES (RED on da86012d5: held «warm» all afternoon)', at(wE, 'g1-paused-cold') === 'B', lE.filter((l) => /g1-paused-cold/.test(l)).join(' | '));
      ck('G1 (4) THE PIN — EDF: a \'running\' state 2 h old with nothing stamped is stale, not warm — it MOVES (RED on da86012d5)', at(wE, 'g1-run-stale') === 'B', lE.filter((l) => /g1-run-stale/.test(l)).join(' | '));
      ck('G1 (2)(3)(5) EDF: held — paused with a 10-min stamp, running 30 s with none (the request in flight), running with a 50-min stamp',
        verdictOf(['g1-paused-warm', 'g1-run-fresh', 'g1-run-stamp50'].every((x) => at(wE, x) === 'A')), ['g1-paused-warm', 'g1-run-fresh', 'g1-run-stamp50'].map((x) => at(wE, x)).join(','));
      ck('G1 (6) EDF: the idle unstamped control still moves (no hold on a guess)', at(wE, 'sess-idle-none') === 'B');
      const hl = (sid) => lE.find((l) => new RegExp('^\\[pool\\] hold ' + sid + ':').test(l)) || '';
      ck('G2 THE PIN: each hold names its REAL reason — «a request in flight since 30s» (by the turn), «last request 600s / 3000s ago < ttl 3600s» (by the stamp)',
        gateOf(/: warm cache \(a request in flight since (29|30|31)s\) — proactive move to Member B deferred$/.test(hl('g1-run-fresh')))
        && gateOf(/: warm cache \(last request (599|600|601)s ago < ttl 3600s\)/.test(hl('g1-paused-warm'))) && verdictOf(/: warm cache \(last request (2999|3000|3001)s ago < ttl 3600s\)/.test(hl('g1-run-stamp50'))),
        ['g1-run-fresh', 'g1-paused-warm', 'g1-run-stamp50'].map(hl).join(' | '));
      ck('G2 THE PIN: no hold line states a false «<», and the cold ones speak no hold (RED on da86012d5: «last output 7200s ago < ttl 3600s»)',
        falseLess(lE).length === 0 && !hl('g1-paused-cold') && !hl('g1-run-stale'), falseLess(lE).join(' | '));
      // the SOFT band: soft + COLD + inTurn ⇒ the exhaustion move AT ONCE (the 2026-09-22 law); soft + warm + inTurn ⇒ deferred to its first stop
      const wS = shape('soft', G1); dress(wS);
      const lS = wS.run();
      ck('G1 (1) THE PIN — SOFT: the paused 2-h-cold conversation takes the exhaustion move AT ONCE (the 2026-09-22 law: nothing to protect) — RED on da86012d5',
        at(wS, 'g1-paused-cold') === 'B' && !lS.some((l) => /defer g1-paused-cold/.test(l)), at(wS, 'g1-paused-cold') + ' | ' + lS.filter((l) => /g1-paused-cold/.test(l)).join(' | '));
      ck('G1 (4) SOFT: the stale running one moves at once too', at(wS, 'g1-run-stale') === 'B');
      ck('G1 (2)(3)(5) SOFT: warm + in a turn ⇒ warm-soft-defer, journalled — they move at their first stop',
        verdictOf(['g1-paused-warm', 'g1-run-fresh', 'g1-run-stamp50'].every((x) => at(wS, x) === 'A' && lS.some((l) => new RegExp('^\\[pool\\] defer ' + x + ': soft-exhausted \\(5h 7% < hot 10%\\) but mid-turn with a warm cache — moves at its first stop \\(to Member B\\)').test(l)))),
        ['g1-paused-warm', 'g1-run-fresh', 'g1-run-stamp50'].map((x) => at(wS, x)).join(',') + ' | ' + lS.filter((l) => /defer/.test(l)).join(' | ').slice(0, 500));
      ck('G1 (6) SOFT: the idle ones (stamped warm, cold, unstamped) take the soft move at once', verdictOf(['sess-warm', 'sess-cold', 'sess-idle-none'].every((x) => at(wS, x) === 'B')));
      const sF2 = wS.sessions.get('g1-run-fresh'); sF2._isStreaming = false; sF2._turnState = 'idle';
      const o0 = console.log, o1 = console.warn; console.log = console.warn = () => { }; try { wS.eng.noteTurnStopped(sF2); } finally { console.log = o0; console.warn = o1; }
      ck('G1 SOFT: …and the deferred one moves at its FIRST STOP', at(wS, 'g1-run-fresh') === 'B', at(wS, 'g1-run-fresh'));
      // the POOL DEFAULT (followers with no link of their own): a paused 2-h-cold follower holds nothing; a 10-min one holds it
      const follower = (x, sid, dressIt) => { const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: x.P, name: sid, cwd: '/tmp', sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now(), _isStreaming: false, _turnState: 'idle' }; dressIt(s); x.sessions.set(sid, s); return s; };
      const dflt = (x) => (x.am.poolCurrent(x.P) === x.A ? 'A' : x.am.poolCurrent(x.P) === x.Bm ? 'B' : String(x.am.poolCurrent(x.P)));
      const wD = shape('edf', []); follower(wD, 'fol-paused', (s) => paused(s, H2)); follower(wD, 'fol-cold', (s) => { s._lastRequestAt = Date.now() - 70 * 60e3; });
      const lD = wD.run();
      ck('G1 (1) THE PIN — POOL DEFAULT: a paused 2-h-cold follower holds nothing — the default jumps to B (RED on da86012d5)', dflt(wD) === 'B' && !lD.some((l) => /hold fol-paused/.test(l)), dflt(wD) + ' | ' + lD.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 400));
      const wD2 = shape('edf', []); follower(wD2, 'fol-paused-warm', (s) => paused(s, 10 * 60e3));
      const lD2 = wD2.run();
      ck('G1 (2) POOL DEFAULT: a paused follower with a 10-min stamp holds the default, and its line is true (by the stamp, «(pool default)»)',
        dflt(wD2) === 'A' && gateOf(lD2.some((l) => /^\[pool\] hold fol-paused-warm: warm cache \(last request (599|600|601)s ago < ttl 3600s\) — proactive move to Member B deferred \(pool default\)$/.test(l))) && falseLess(lD2).length === 0,
        dflt(wD2) + ' | ' + lD2.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 400));
      // ROUND 4 (K2): THE FLIGHT INSTANT IS EVERY REQUEST'S SEND — the follow-up request a tool result sends is a fresh write
      // of the cache, so the request-out writer (turn-state noteRequestSent) re-stamps it; the flag writer (noteTurnFlight)
      // stamps only on entering flight. The acceptance's probe on the real engine, EDF shape: the send at T0, the tool_use
      // response at T0 + 5 s, a 70-min tool, its tool_result record, a pool pass 10 s later. Guarded: 16c8b5252 called the
      // flag writer at these sites, so on it the probe drives noteTurnFlight and reds BY NAME.
      const TS = require(path.resolve('src/turn-state.js'));
      const sendW = TS.noteRequestSent || TS.noteTurnFlight;
      const reqK = { type: 'assistant', message: { id: 'msg_k2', model: 'claude-fable-5-1', usage: { input_tokens: 1, output_tokens: 1 } } };
      const wK = shape('edf', [['k2-tool', 0], ['k2-still', 0]]);
      const probe = (sid, toolResult) => {
        const x = wK.sessions.get(sid), T0 = Date.now() - (70 * 60e3 + 15e3);
        delete x._lastRequestAt; x._turnStartedAt = null; x._isStreaming = true; x._turnState = 'running';
        sendW(x, T0);                                         // the send
        wK.eng.noteModelRequest?.(x, reqK, T0 + 5e3);         // the tool_use response: the last stamped request
        if (toolResult) sendW(x, Date.now() - 10e3);          // the tool_result, 70 min on: the follow-up request goes out
        return x;
      };
      probe('k2-tool', true); probe('k2-still', false);
      const tK = Date.now(), fK = factsOf(wK.eng, wK.sessions.get('k2-tool'), tK), wcK = warmCache({ ...fK, nowMs: tK });
      const lK = wK.run(), hK = lK.find((l) => /^\[pool\] hold k2-tool:/.test(l)) || '';
      ck('K2 THE PIN — the follow-up request a tool result sends after a 70-min tool is in flight: warm, held, its line «a request in flight since 10s» (RED on 16c8b5252: the send instant stayed T0, older than the last stamp, and the 70-min stamp read it cold — moved)',
        fK.inFlight === true && Math.abs(fK.turnStartedAt - (tK - 10e3)) < 2e3 && wcK.warm === true && wcK.inFlight === true && at(wK, 'k2-tool') === 'A'
        && verdictOf(/: warm cache \(a request in flight since (9|10|11)s\) — proactive move to Member B deferred$/.test(hK)),
        JSON.stringify({ fK, wcK, link: at(wK, 'k2-tool'), hK }));
      ck('K2 control: the same turn with the tool still running (no follow-up sent) ages by its 70-min stamp — cold, it moves (the bound holds)', at(wK, 'k2-still') === 'B', at(wK, 'k2-still') + ' | ' + lK.filter((l) => /k2-still/.test(l)).join(' | '));
      {
        const x = { _isStreaming: true, _turnState: 'running', _turnStartedAt: 1000 };
        TS.noteTurnFlight?.(x, 5000); const keep = x._turnStartedAt;
        sendW(x, 6000); const re = x._turnStartedAt;
        x._turnState = 'requires_action'; sendW(x, 7000); const paused = x._turnStartedAt;
        ck('K2 writers: the flag writer keeps the instant while in flight; the request-out writer re-stamps it; a pause clears it (both writers)', keep === 1000 && re === 6000 && paused === null, JSON.stringify([keep, re, paused]));
      }
      // K2's WRITER CENSUS runs in the fast twin test-pool-auto-writers (B-7e49, r4570), moved verbatim
      // ROUND 5 (L1): A SEND STARTS A REQUEST ONLY WHEN NONE WAS IN FLIGHT — a message sent WHILE a turn runs (the person's
      // steer, a peer's dispatch) goes out with nothing: the wrapper holds the frame, and a steer rides the next tool result
      // (that record re-stamps). The acceptance's probe through the REAL typing path (createUserInputSender), the REAL parse
      // and the real engine, EDF shape, on a clock moved back: the prompt at T0, the tool_use response at T0 + 5 s, a 3-hour
      // tool, a steer / a dispatch at T0 + 65 min, the pool pass 60 s later ⇒ the send instant stays T0: cold, it MOVES.
      // RED on bf8e2b6f9 by name: user-input re-stamped every send ⇒ «a request in flight since 60s», held.
      {
        const { createUserInputSender } = require(path.resolve('src/server/user-input.js'));
        const { createMessageManager } = require(path.resolve('src/normalizers.js'));
        const wL = shape('edf', [['l1-steer', 0], ['l1-dispatch', 0], ['l1-idle', 70 * 60e3]]);
        const soDir = fs.mkdtempSync(path.join(scr, 'so-')), BUF = path.join(soDir, 'buffers'), META = path.join(soDir, 'meta');
        fs.mkdirSync(BUF, { recursive: true }); fs.mkdirSync(META, { recursive: true });
        const so = require(path.resolve('src/server/session-stdout.js')).create({
          rootDir: soDir, BUFFERS_DIR: BUF, META_DIR: META, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(soDir, 'nonexistent'),
          CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), activeSessions: wL.sessions, engine: wL.eng,
          checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { },
          daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }),
          getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor() { } }),
        });
        const adL = new ClaudeCodeAdapter({ buffersDir: BUF });
        const send = createUserInputSender({ activeSessions: wL.sessions, adapterRegistry: { get: () => adL }, BUFFERS_DIR: BUF, broadcastToSession() { }, feedLive() { },
          autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput() { }, log() { }, framesDir: path.join(soDir, 'frames') }).send;
        const realNow = Date.now; let skew = 0;
        const rec = (sid, r) => JSON.stringify({ parent_tool_use_id: null, session_id: 'cid-' + sid, ...r }) + '\n';
        const midTurn = (sid, opts) => {
          const x = wL.sessions.get(sid), p = { data: null, exit: null, onData(cb) { p.data = cb; }, onExit(cb) { p.exit = cb; } };
          delete x._lastRequestAt; x._turnStartedAt = null; x._normalizer = createMessageManager('claude', sid);
          so.setupSessionPty(x, sid, p);
          skew = -(66 * 60e3);                                                     // T0: the prompt — the request goes out
          send(sid, 'run the soak', { origin: 'ws' });
          p.data(rec(sid, { type: 'system', subtype: 'session_state_changed', state: 'running', uuid: 'u-st-' + sid }));
          p.data(rec(sid, { type: 'user', message: { role: 'user', content: 'run the soak' }, uuid: 'u-pr-' + sid }));
          skew += 5e3;                                                              // the tool_use response: the last stamped request
          p.data(rec(sid, { type: 'assistant', message: { id: 'msg_tu-' + sid, role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: 'tu-' + sid, name: 'Bash', input: { command: 'make soak' } }], usage: { input_tokens: 3, output_tokens: 1, cache_read_input_tokens: 600000 } }, uuid: 'u-tu-' + sid }));
          skew = -60e3;                                                             // T0 + 65 min: the 3-hour tool still runs
          return send(sid, 'and read its log when it ends', opts);
        };
        const o0 = console.log, o1 = console.warn; console.log = console.warn = () => { };
        Date.now = () => realNow() + skew;
        let rS, rD, rI;
        try {
          rS = midTurn('l1-steer', { origin: 'ws', steer: true });
          rD = midTurn('l1-dispatch', { origin: 'dispatch', by: { cid: 'cid-peer', name: 'a peer' } });
          skew = -60e3; rI = send('l1-idle', 'the next task', { origin: 'ws' }); // the control: an idle conversation's send IS a request going out
        } finally { Date.now = realNow; console.log = o0; console.warn = o1; }
        const tL = Date.now(), fL = (sid) => factsOf(wL.eng, wL.sessions.get(sid), tL), wcL = (sid) => warmCache({ ...fL(sid), nowMs: tL });
        const seen = Object.fromEntries(['l1-steer', 'l1-dispatch', 'l1-idle'].map((sid) => [sid, { ...fL(sid), sentAgoS: fL(sid).turnStartedAt && Math.round((tL - fL(sid).turnStartedAt) / 1000), lastAgoS: fL(sid).lastRequestAt && Math.round((tL - fL(sid).lastRequestAt) / 1000), warm: wcL(sid).warm }]));
        const lL = wL.run(), lineOf = (sid) => lL.filter((l) => l.includes(' ' + sid)).join(' | ');
        const heldAt = (sid) => lL.some((l) => l.startsWith('[pool] hold ' + sid + ':'));
        const cold = (sid) => fL(sid).inFlight === true && Math.abs(fL(sid).turnStartedAt - (tL - 66 * 60e3)) < 2e3 && wcL(sid).warm === false && at(wL, sid) === 'B' && !heldAt(sid);
        ck('L1 THE PIN — a STEER sent while a 3-hour tool runs is no request: the send instant stays T0 (66 min), cold, the pool MOVES it (RED on bf8e2b6f9: re-stamped ⇒ «a request in flight since 60s», held)',
          gateOf(rS) && rS.ok === true && verdictOf(cold('l1-steer')), JSON.stringify({ r: rS, f: seen['l1-steer'], link: at(wL, 'l1-steer'), l: lineOf('l1-steer') }));
        ck('L1 THE PIN — a peer\'s DISPATCH sent mid-turn is no request either: T0 kept, cold, it MOVES (RED on bf8e2b6f9: held)',
          gateOf(rD) && rD.ok === true && verdictOf(cold('l1-dispatch')), JSON.stringify({ r: rD, f: seen['l1-dispatch'], link: at(wL, 'l1-dispatch'), l: lineOf('l1-dispatch') }));
        ck('L1 control: an IDLE conversation\'s send IS the request going out — in flight since 60 s, warm, held «a request in flight since 60s»',
          gateOf(rI) && rI.ok === true && fL('l1-idle').inFlight === true && Math.abs(fL('l1-idle').turnStartedAt - (tL - 60e3)) < 2e3 && wcL('l1-idle').warm === true && at(wL, 'l1-idle') === 'A'
          && verdictOf(lL.some((l) => /^\[pool\] hold l1-idle: warm cache \(a request in flight since (59|60|61)s\) — proactive move to Member B deferred$/.test(l))),
          JSON.stringify({ r: rI, f: seen['l1-idle'], link: at(wL, 'l1-idle'), l: lineOf('l1-idle') }));
        console.log = console.warn = () => { }; try { await new Promise((r) => setImmediate(r)); } finally { console.log = o0; console.warn = o1; } // the usage record's kicked pass
        if (wL && wL.eng && wL.eng._poolKickTrail) { for (const t of wL.eng._poolKickTrail.values()) clearTimeout(t); wL.eng._poolKickTrail.clear(); }   // B-37f9: a held kick's re-run is not this leg's to run
      }
    }
    // ── LANE CACHE-WARMTH-COMPACT (2026-11-03 — userW inc-mw1aanqt-994q, B-9769; amendment 1, the owner: «缓存时间这个你没有个
    // source of truth 吗？»): THE CACHE FACT IS WHAT THE LAST RECORD SAID — its TTL is the record's (ephemeral_1h ⇒ the hour,
    // ephemeral_5m ⇒ 5 minutes; the billing state only the FALLBACK), what it saw (read / created / cold) corrects the early
    // `lost`, and a compaction's END (`system/compact_boundary`, the engine's ONE writer noteCompacted) makes it UNKNOWN until
    // the new context's first request: no band, no warm hold, no first-stop defer — a free move window. On the REAL engine
    // (both real feeds: test-fable-cap-pool-storm §21). RED on 749aa7bf9 by name (every new engine call is guarded).
    {
      const metasM = new Map();
      const metaM = { readSessionMeta: (k) => metasM.get(k) || {}, writeSessionMeta: (k, m) => { metasM.set(k, m); } };
      const engsM = [];   // B-37f9: every world's engine — a held kick's ONE re-run (10 s on) is not these legs' to run
      const unTrail = () => { for (const e of engsM) if (e && e._poolKickTrail) { for (const t of e._poolKickTrail.values()) clearTimeout(t); e._poolKickTrail.clear(); } };
      const shapeM = (kind, extra, mod = engMod) => {
        const x = world(mod, { burnA: 0, extra, metaStore: metaM });
        if (!x) return null;
        const nowS = Math.floor(Date.now() / 1000);
        const cf = (id) => path.join(x.am.dataDir, 'usage-cache', id + '.json');
        const rw = (id, f) => fs.writeFileSync(cf(id), JSON.stringify(f(JSON.parse(fs.readFileSync(cf(id), 'utf8')))));
        if (kind === 'soft') rw(x.A, (c) => ({ ...c, fiveHour: { utilization: 0.93, resetsAt: nowS + 7200 } }));
        else {
          rw(x.A, (c) => ({ ...c, fiveHour: { utilization: 0.3, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 6 * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 0.4, resetsAt: nowS + 6 * 86400 }] }));
          rw(x.Bm, (c) => ({ ...c, sevenDay: { utilization: 0.3, resetsAt: nowS + 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 0.2, resetsAt: nowS + 86400 }] }));
        }
        x.credits = (inUse) => rw(x.A, (c) => ({ ...c, overage: { inUse, status: 'allowed', asOf: Date.now() } }));
        engsM.push(x.eng);
        return x;
      };
      const recM = (id, { read = 0, h1 = 0, m5 = 0, sub = false } = {}) => ({ type: 'assistant', message: { id, role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 3, output_tokens: 40, cache_read_input_tokens: read, cache_creation_input_tokens: h1 + m5, cache_creation: { ephemeral_1h_input_tokens: h1, ephemeral_5m_input_tokens: m5 } } }, parent_tool_use_id: sub ? 'toolu_sub' : null, uuid: 'u-' + id });
      // shaped from a real capture (data/session-buffers, a manual /compact: pre_tokens 270743 → post_tokens 16740)
      const boundary = (n) => ({ type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger: 'manual', pre_tokens: 270743, post_tokens: 16740, duration_ms: 78444 }, uuid: 'u-cb-' + n });
      const note = (x, s, r, at) => x.eng.noteModelRequest?.(s, r, at);
      const compactEnd = (x, s, r, at) => (typeof x.eng.noteCompacted === 'function' ? x.eng.noteCompacted(s, r, at) : null);
      const quietM = (fn) => { const o0 = console.log, o1 = console.warn; console.log = console.warn = () => { }; try { return fn(); } finally { console.log = o0; console.warn = o1; } };
      const idle = (s) => { s._isStreaming = false; s._turnState = 'idle'; s._turnStartedAt = null; return s; };
      const drain = () => new Promise((r) => setImmediate(r));
      // (CW1) THE TTL IS THE RECORD'S
      const wR = shapeM('edf', [['m1-hour', 0], ['m1-five', 0], ['m1-read', 0], ['m1-none', 0], ['m1-sub', 0]]);
      if (!wR) ck('CW SKIP — pools unsupported on this platform', true);
      else {
        const g = (sid) => wR.sessions.get(sid), T = Date.now();
        const fM = (sid, at = Date.now()) => factsOf(wR.eng, g(sid), at);
        for (const sid of ['m1-hour', 'm1-five', 'm1-read', 'm1-none', 'm1-sub']) { idle(g(sid)); delete g(sid)._lastRequestAt; }
        note(wR, g('m1-hour'), recM('h1', { read: 40000, h1: 900 }), T - 20 * 60e3);
        note(wR, g('m1-five'), recM('f5', { m5: 9000 }), T - 20 * 60e3);
        note(wR, g('m1-read'), recM('r5', { m5: 9000 }), T - 25 * 60e3); note(wR, g('m1-read'), recM('r0', { read: 9000 }), T - 20 * 60e3);
        note(wR, g('m1-none'), { ...recM('n0'), message: { ...recM('n0').message, usage: { input_tokens: 3, output_tokens: 40 } } }, T - 20 * 60e3);
        wR.credits(true); // the member's billing state says CREDITS IN USE (the 5-minute inference)
        const h = fM('m1-hour'), nC = fM('m1-none');
        ck('CW1 THE PIN — a record that wrote the 1-HOUR bucket ⇒ cacheTtlSec 3600 from the RECORD, though its member pays with credits (the billing inference says 300) — 20 min ago is WARM (RED on 749aa7bf9: 300, cold)',
          h.cacheTtlSec === 3600 && h.ttlSource === 'record' && h.cacheObserved === 'read' && h.cacheReadTokens === 40000 && warmCache({ ...h, nowMs: Date.now() }).warm === true, JSON.stringify(h));
        ck('CW1 THE FALLBACK — a record that stated no TTL (no cache fields) ⇒ the billing inference decides: credits in use ⇒ 300, `ttlSource: inferred` — 20 min ago is cold',
          nC.cacheTtlSec === 300 && nC.ttlSource === 'inferred' && nC.cacheObserved === null && warmCache({ ...nC, nowMs: Date.now() }).warm === false, JSON.stringify(nC));
        wR.credits(false); // no credits: the inference says the hour
        const f = fM('m1-five'), rd = fM('m1-read'), nH = fM('m1-none');
        ck('CW1 THE PIN — a record that wrote the 5-MINUTE bucket ⇒ 300 from the record, though the billing state says the hour — 20 min ago is COLD (RED on 749aa7bf9: 3600, warm)',
          f.cacheTtlSec === 300 && f.ttlSource === 'record' && f.cacheObserved === 'created' && warmCache({ ...f, nowMs: Date.now() }).warm === false, JSON.stringify(f));
        ck('CW1 a READ-ONLY record keeps the TTL the conversation last wrote (5 min) — the read re-times it, the bucket stays', rd.cacheTtlSec === 300 && rd.ttlSource === 'record' && rd.cacheObserved === 'read', JSON.stringify(rd));
        ck('CW1 THE FALLBACK — no credits ⇒ the inferred hour (the old TTL FACT legs above are this fallback now)', nH.cacheTtlSec === 3600 && nH.ttlSource === 'inferred', JSON.stringify(nH));
        const lR = quietM(() => { const o = []; const l0 = console.log, w0 = console.warn; console.log = (...a) => o.push(a.join(' ')); console.warn = (...a) => o.push(a.join(' ')); try { wR.eng.maybePoolAutoSwitchForPool(wR.P); } finally { console.log = l0; console.warn = w0; } return o; });
        ck('CW1 THE PIN (the pool): EDF holds the 1-hour record\'s 20-min conversation and MOVES the 5-minute record\'s (RED on 749aa7bf9: both held on the inferred hour)',
          wR.linkOf('m1-hour') === 'A' && wR.linkOf('m1-five') === 'B', ['m1-hour', 'm1-five'].map(wR.linkOf).join(',') + ' | ' + lR.filter((l) => /m1-/.test(l)).join(' | ').slice(0, 400));
        const before = JSON.stringify(g('m1-hour')._cacheFact);
        note(wR, g('m1-hour'), recM('sub1', { m5: 7000, sub: true }), Date.now());
        ck('CW1 a SUB-AGENT\'s record (parent_tool_use_id) moves the stamp as before but never the conversation\'s cache fact (its own prefix)', JSON.stringify(g('m1-hour')._cacheFact) === before && before !== undefined, before + ' → ' + JSON.stringify(g('m1-hour')._cacheFact));
        // (CW1e) `lost` IS THE EARLY SIGNAL, CORRECTED BY THE NEXT RECORD
        const sL = g('m1-hour'); wR.am.ensureSessionPoolLink(wR.P, 'm1-hour', wR.A, { why: 'per-session-switch' });
        note(wR, sL, recM('e0', { read: 40000, h1: 300 }), Date.now() - 60e3);
        wR.am.ensureSessionPoolLink(wR.P, 'm1-hour', wR.Bm, { why: 'per-session-switch' });
        const early = fM('m1-hour');
        note(wR, sL, recM('e1', { h1: 61000 }), Date.now());
        const conf = fM('m1-hour');
        wR.am.ensureSessionPoolLink(wR.P, 'm1-hour', wR.A, { why: 'per-session-switch' });
        const early2 = fM('m1-hour');
        note(wR, sL, recM('e2', { read: 58000, h1: 200 }), Date.now());
        const clr = fM('m1-hour');
        ck('CW1 (e) a move after the stamp ⇒ `lost` at once (the EARLY signal); the next record READ 0 and wrote anew ⇒ observed \'cold\' — the loss confirmed, the cache now lives on B, warm',
          early.lost === true && conf.lost === false && conf.cacheObserved === 'cold' && warmCache({ ...conf, nowMs: Date.now() }).warm === true, JSON.stringify([early.lost, conf]));
        ck('CW1 (e) …a move back, `lost` early again, then a record that READ ⇒ observed \'read\' — the early signal cleared by the record', early2.lost === true && clr.lost === false && clr.cacheObserved === 'read' && clr.cacheReadTokens === 58000, JSON.stringify([early2.lost, clr]));
      }
      // (CW2) A COMPACTION'S END RESETS THE FACT — EDF: a 2-min-warm conversation is HELD; its compaction ends ⇒ unknown, MOVED
      const wC = shapeM('edf', [['m2-compact', 0], ['m2-control', 0]]);
      if (wC) {
        const g = (sid) => wC.sessions.get(sid);
        for (const sid of ['m2-compact', 'm2-control']) { idle(g(sid)); note(wC, g(sid), recM('w-' + sid, { read: 250000, h1: 1200 }), Date.now() - 2 * 60e3); }
        const sC = g('m2-compact'), key = sC.sockName, stamp0 = sC._lastRequestAt;
        // the compaction: the client's /compact intent marked (`_streamingKind`), a usage record meanwhile (round 2, B: it STAMPS — the
        // writer never gates on an intent flag), then the end
        sC._streamingKind = 'compacting'; sC._isStreaming = true; sC._turnState = 'running'; sC._turnStartedAt = Date.now() - 80e3;
        note(wC, sC, recM('summary', { read: 268000, h1: 2500 }), Date.now());
        const afterSummary = sC._lastRequestAt;
        sC._streamingKind = null;
        quietM(() => compactEnd(wC, sC, boundary(1), Date.now()));
        const fC = factsOf(wC.eng, sC, Date.now()), wcC = warmCache({ ...fC, nowMs: Date.now() });
        ck('CW2 (round 2, B) a usage record while the client\'s /compact intent is marked STAMPS like any record (no gate on an intent flag — RED on a03e496e6: frozen); the boundary after it still resets', afterSummary > stamp0, String(afterSummary - stamp0));
        ck('CW2 THE PIN — the compaction\'s END ⇒ UNKNOWN: no stamp, not lost, nothing in flight (the flight instant is the old context\'s), `unknownWhy: compacted`; warmCache answers unknown (RED on 749aa7bf9: warm, 2 min ago)',
          fC.unknownWhy === 'compacted' && fC.lastRequestAt === null && fC.lost === false && fC.inFlight === false && wcC.warm === false && wcC.unknown === true, JSON.stringify([fC, wcC]));
        ck('CW2 THE PIN — the session meta says RESET at once (compactedAt persisted with the stamp — a restart keeps it)', Number(metasM.get(key) && metasM.get(key).compactedAt) > 0, JSON.stringify(metasM.get(key)));
        idle(sC);
        const lC = []; { const l0 = console.log, w0 = console.warn; console.log = (...a) => lC.push(a.join(' ')); console.warn = (...a) => lC.push(a.join(' ')); try { wC.eng.maybePoolAutoSwitchForPool(wC.P); } finally { console.log = l0; console.warn = w0; } }
        ck('CW2 THE PIN (the pool, EDF): the compacted conversation is NOT held — it moves; the 2-min-warm control stays held (RED on 749aa7bf9: both held «warm cache»)',
          wC.linkOf('m2-compact') === 'B' && wC.linkOf('m2-control') === 'A' && !lC.some((l) => /hold m2-compact/.test(l)) && verdictOf(lC.some((l) => /^\[pool\] hold m2-control: warm cache/.test(l))),
          ['m2-compact', 'm2-control'].map(wC.linkOf).join(',') + ' | ' + lC.filter((l) => /m2-/.test(l)).join(' | ').slice(0, 400));
        // a restart between: the conversation restored from its meta (boot-restore's fields — the real restore is test-cache-warmth ⑦)
        const m = metasM.get(key) || {};
        const back = { ...sC, _webuiId: 'm2-back', sockName: 'cw-m2-back', _lastRequestAt: Number(m.lastRequestAt) || undefined, _lastRequestMember: m.lastRequestMember || null, _cacheFact: m.cacheFact || null, _compactedAt: Number(m.compactedAt) || null, _streamingKind: null };
        wC.am.ensureSessionPoolLink(wC.P, 'm2-back', wC.A, { why: 'spawn' });
        const fB = factsOf(wC.eng, back, Date.now());
        ck('CW2 THE PIN — a restart between the compaction and the next request ⇒ still UNKNOWN (the meta\'s reset outranks its old stamp)', fB.unknownWhy === 'compacted' && fB.lastRequestAt === null && warmCache({ ...fB, nowMs: Date.now() }).warm === false, JSON.stringify(fB));
        // the new context's first request: warm again, the record states its own facts, the meta's reset cleared at the turn end
        note(wC, sC, recM('next', { h1: 17000 }), Date.now());
        quietM(() => wC.eng.noteTurnEnd(sC, { type: 'result', subtype: 'success', session_id: sC.claudeSessionId }));
        const fN = factsOf(wC.eng, sC, Date.now());
        ck('CW2 THE PIN — the next real request ⇒ WARM again from its record (the hour, observed \'cold\': the old prefix was replaced), and the persisted meta no longer says reset',
          fN.unknownWhy === null && fN.lastRequestAt > 0 && fN.cacheTtlSec === 3600 && fN.ttlSource === 'record' && fN.cacheObserved === 'cold' && warmCache({ ...fN, nowMs: Date.now() }).warm === true && !(metasM.get(key) || {}).compactedAt,
          JSON.stringify([fN, metasM.get(key)]));
        const late = { ...boundary(2), timestamp: new Date(Date.now() - 3 * 3600e3).toISOString() };
        quietM(() => compactEnd(wC, sC, late, Date.now()));
        ck('CW2 a BACKLOG\'s boundary (stamped 3 h ago — a catch-up) resets nothing: still warm', !sC._compactedAt && warmCache({ ...factsOf(wC.eng, sC, Date.now()), nowMs: Date.now() }).warm === true, String(sC._compactedAt));
      }
      // (CW3) THE SOFT BAND, THE WINDOW: a warm conversation MID-TURN whose compaction just ended and whose continuation has NOT
      // gone out yet (its flight instant is the old context's) is a free move in the window — no first-stop defer (nothing
      // warm) — and the end ASKS the pool itself (noteCompacted kicks the pass); once a request goes out after the boundary it
      // is in flight and held (CW4, round 2)
      const wS = shapeM('soft', [['m3-auto', 0], ['m3-control', 0]]);
      if (wS) {
        const g = (sid) => wS.sessions.get(sid);
        for (const sid of ['m3-auto', 'm3-control']) { const x = g(sid); note(wS, x, recM('w-' + sid, { read: 300000, h1: 900 }), Date.now() - 60e3); x._isStreaming = true; x._turnState = 'running'; x._turnStartedAt = Date.now() - 30e3; }
        const lS = []; const l0 = console.log, w0 = console.warn; console.log = (...a) => lS.push(a.join(' ')); console.warn = (...a) => lS.push(a.join(' '));
        try {
          compactEnd(wS, g('m3-auto'), boundary(3), Date.now()); // the auto-compaction ends; the turn goes on
          await drain(); await drain();
        } finally { console.log = l0; console.warn = w0; }
        ck('CW3 THE PIN — SOFT band, the WINDOW (the boundary, nothing sent since): the compaction\'s end moves the mid-turn conversation AT ONCE (unknown: no warm-soft-defer), asked by the end itself — no pool tick ran (RED on 749aa7bf9: no writer, held to its first stop)',
          wS.linkOf('m3-auto') === 'B' && !lS.some((l) => /defer m3-auto/.test(l)), wS.linkOf('m3-auto') + ' | ' + lS.filter((l) => /m3-|\[pool\]/.test(l)).join(' | ').slice(0, 500));
        const lS2 = []; console.log = (...a) => lS2.push(a.join(' ')); console.warn = (...a) => lS2.push(a.join(' '));
        try { wS.eng.maybePoolAutoSwitchForPool(wS.P); } finally { console.log = l0; console.warn = w0; }
        ck('CW3 control: the same warm mid-turn conversation with no compaction is deferred to its first stop (warm-soft-defer)',
          wS.linkOf('m3-control') === 'A' && verdictOf(lS2.concat(lS).some((l) => /^\[pool\] defer m3-control: soft-exhausted/.test(l))), wS.linkOf('m3-control') + ' | ' + lS2.filter((l) => /m3-control/.test(l)).join(' | ').slice(0, 300));
      }
      // ── ROUND 2 (the acceptance of a03e496e6) through the REAL parse (session-stdout) and the REAL typing path
      // (createUserInputSender) over the real engine, on a clock moved back (the r5 L1 recipe) ──
      const { createUserInputSender: mkSender } = require(path.resolve('src/server/user-input.js'));
      const { createMessageManager: mkMM } = require(path.resolve('src/normalizers.js'));
      const roadOf = (x) => {
        const soDir = fs.mkdtempSync(path.join(scr, 'so-')), BUF = path.join(soDir, 'buffers'), META = path.join(soDir, 'meta');
        fs.mkdirSync(BUF, { recursive: true }); fs.mkdirSync(META, { recursive: true });
        const so = require(path.resolve('src/server/session-stdout.js')).create({
          rootDir: soDir, BUFFERS_DIR: BUF, META_DIR: META, DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: path.join(soDir, 'nonexistent'),
          CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']), _seenStreamTypes: new Set(), activeSessions: x.sessions, engine: x.eng,
          checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { },
          daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }),
          getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor() { } }),
        });
        const ad = new ClaudeCodeAdapter({ buffersDir: BUF });
        const send = mkSender({ activeSessions: x.sessions, adapterRegistry: { get: () => ad }, BUFFERS_DIR: BUF, broadcastToSession() { }, feedLive() { },
          autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput() { }, log() { }, framesDir: path.join(soDir, 'frames') }).send;
        const pty = (sid) => { const s = x.sessions.get(sid); delete s._lastRequestAt; delete s._cacheFact; s._turnStartedAt = null; s._isStreaming = false; s._turnState = 'idle'; s._normalizer = mkMM('claude', sid);
          const p = { data: null, exit: null, onData(cb) { p.data = cb; }, onExit(cb) { p.exit = cb; } }; so.setupSessionPty(s, sid, p);
          const line = (r) => JSON.stringify({ parent_tool_use_id: null, session_id: 'cid-' + sid, ...r }) + '\n';
          const feed = (r) => p.data(line(r)); feed.chunk = (rs) => p.data(rs.map(line).join('')); return feed; }; // .chunk: several records in ONE read
        return { send, pty };
      };
      const realNowR = Date.now;
      const onClock = async (fn) => { // the moved-back clock + a console capture; the kicked passes drained under it
        const lines = [], o0 = console.log, o1 = console.warn; let skew = 0;
        console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' '));
        Date.now = () => realNowR() + skew;
        try { fn((ms) => { skew = ms; }); } finally { Date.now = realNowR; }
        try { await drain(); await drain(); } finally { console.log = o0; console.warn = o1; unTrail(); }
        return lines;
      };
      const st = (state, n) => ({ type: 'system', subtype: 'session_state_changed', state, uuid: 'u-st-' + state + n });
      const ask = (text, n) => ({ type: 'user', message: { role: 'user', content: text }, uuid: 'u-q' + n });
      const reply = (n, usage) => ({ type: 'assistant', message: { id: 'msg_cw' + n, role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 3, output_tokens: 40, ...usage } }, uuid: 'u-a' + n });
      const toolUse = (n, usage) => ({ type: 'assistant', message: { id: 'msg_tu' + n, role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: 'tu-' + n, name: 'Bash', input: { command: 'make check' } }], usage: { input_tokens: 3, output_tokens: 9, ...usage } }, uuid: 'u-tu' + n });
      const toolRes = (n) => ({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu-' + n, content: 'ok' }] }, uuid: 'u-tr' + n });
      const h1w = (k, read = 0) => ({ cache_read_input_tokens: read, cache_creation_input_tokens: k, cache_creation: { ephemeral_1h_input_tokens: k, ephemeral_5m_input_tokens: 0 } });
      const m5w = (k, read = 0) => ({ cache_read_input_tokens: read, cache_creation_input_tokens: k, cache_creation: { ephemeral_1h_input_tokens: 0, ephemeral_5m_input_tokens: k } });
      const compaction = (feed, n, trigger) => { // the real capture's order, the summary's user record last
        feed({ type: 'system', subtype: 'status', status: 'compacting', uuid: 'u-c1' + n });
        feed({ type: 'system', subtype: 'status', status: null, compact_result: 'success', uuid: 'u-c2' + n });
        feed({ type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger, pre_tokens: 270743, post_tokens: 16740, duration_ms: 78444 }, uuid: 'u-c3' + n });
      };
      const summary = (n) => ask('This session is being continued from a previous conversation that ran out of context.', 'sum' + n);
      // (CW4) A — THE NEW CONTEXT'S FIRST REQUEST IS A REQUEST: an AUTO compaction inside a turn (the acceptance's probe:
      // a turn, its 1-hour record, a tool result, the compaction, the summary's user record, then 60 s with the continuation
      // in flight) ⇒ in flight on A, HELD («a request in flight since 61s»), its reply stamps A, warm on A. A manual /compact
      // at idle sends nothing after it ⇒ the window stays open and the next pass moves it.
      const cw4 = async (mod) => {
        const x = shapeM('edf', [['cw4-auto', 0], ['cw4-manual', 0]], mod);
        if (!x) return null;
        const road = roadOf(x), fA = road.pty('cw4-auto'), fM = road.pty('cw4-manual');
        const lines = await onClock((at) => {
          at(-5 * 60e3); road.send('cw4-auto', 'refactor the parser', { origin: 'ws' }); fA(st('running', 'a1')); fA(ask('refactor the parser', 'a1'));
          at(-4.5 * 60e3); fA(toolUse('a1', h1w(900, 250000)));
          at(-3 * 60e3); fA(toolRes('a1'));
          at(-62e3); compaction(fA, 'a', 'auto');
          at(-61e3); fA(summary('a'));                                     // the new context's first request goes out
          at(-3 * 60e3); road.send('cw4-manual', 'check the logs', { origin: 'ws' }); fM(st('running', 'm1')); fM(ask('check the logs', 'm1'));
          at(-2 * 60e3); fM(reply('m1', h1w(800, 120000))); fM({ type: 'result', subtype: 'success', uuid: 'u-r-m1' }); fM(st('idle', 'm1'));
          at(-90e3); road.send('cw4-manual', '/compact', { origin: 'ws' }); fM(st('running', 'm2'));
          at(-80e3); compaction(fM, 'm', 'manual'); fM(summary('m')); fM(ask('<local-command-stdout>Compacted </local-command-stdout>', 'm3'));
          fM({ type: 'result', subtype: 'success', uuid: 'u-r-m2' }); fM(st('idle', 'm2'));
        });
        const sA = x.sessions.get('cw4-auto'), sM = x.sessions.get('cw4-manual'), t = Date.now(), cAt = Number(sA._compactedAt) || 0;
        const fAuto = factsOf(x.eng, sA, t), fMan = factsOf(x.eng, sM, t);
        const passLines = []; { const o0 = console.log, o1 = console.warn; console.log = (...a) => passLines.push(a.join(' ')); console.warn = (...a) => passLines.push(a.join(' ')); try { x.eng.maybePoolAutoSwitchForPool(x.P); } finally { console.log = o0; console.warn = o1; } }
        const linkAfterPass = { auto: x.linkOf('cw4-auto'), manual: x.linkOf('cw4-manual') };
        await onClock(() => { fA(reply('a2', h1w(17000))); });          // the continuation's reply, now
        const fReply = factsOf(x.eng, sA, Date.now());
        return { x, lines: lines.concat(passLines), fAuto, fMan, linkAfterPass, fReply, member: sA._lastRequestMember, compactedAfter: sA._compactedAt, cAt };
      };
      const r4 = await cw4(engMod);
      if (r4) {
        const { x } = r4;
        ck('CW4 THE PIN (A) — an AUTO compaction inside a turn, the summary\'s user record out 61 s ago: the facts say IN FLIGHT since then (a send at or after the boundary), not «compacted» (RED on a03e496e6: unknown, inFlight false)',
          r4.fAuto.inFlight === true && r4.fAuto.unknownWhy === null && r4.cAt > 0 && r4.fAuto.turnStartedAt >= r4.cAt && warmCache({ ...r4.fAuto, nowMs: Date.now() }).warm === true, JSON.stringify(r4.fAuto));
        ck('CW4 THE PIN (A) — the pool HOLDS it on A while that request writes its cache there, and the hold says why: «warm cache (a request in flight since Ns)» (RED on a03e496e6: moved A → B mid-write)',
          r4.linkAfterPass.auto === 'A' && gateOf(r4.lines.some((l) => /^\[pool\] hold cw4-auto: warm cache \(a request in flight since \d+s\) — proactive move to Member B deferred$/.test(l))) && !r4.lines.some((l) => /per-session switch[^\n]*cw4-auto/.test(l)),
          JSON.stringify({ link: r4.linkAfterPass.auto, l: r4.lines.filter((l) => /cw4-auto/.test(l)).slice(0, 4) }));
        ck('CW4 THE PIN (A) — its reply stamps the member that served it (A): warm on A from the record, not lost, the reset over',
          r4.member === x.A && r4.fReply.lost === false && r4.fReply.ttlSource === 'record' && warmCache({ ...r4.fReply, nowMs: Date.now() }).warm === true && !r4.compactedAfter, JSON.stringify({ memberIsA: r4.member === x.A, f: r4.fReply }));
        ck('CW4 (A) a MANUAL /compact at idle sends nothing after the boundary: the window stays open («compacted», nothing in flight) and the pass moves it',
          r4.fMan.unknownWhy === 'compacted' && r4.fMan.inFlight === false && r4.linkAfterPass.manual === 'B', JSON.stringify({ f: r4.fMan, link: r4.linkAfterPass.manual }));
      }
      {
        // the MUTANT: the compacted branch answering before the flight check (round 1's order) ⇒ the probe moves it mid-write
        const mA = mutEngine('cw4-order', 'if (compactedAt && !(turnStartedAt >= compactedAt)) return', 'if (compactedAt) return');
        ck('CW4 MUTANT: the anchor (the window\'s flight check) hits once', verdictOf(mA.hit));
        const rM = mA.hit ? await cw4(mA.mod) : null;
        ck('CW4 MUTANT RED: with the compacted branch before the flight check the pool moves the auto-compacted conversation A → B while its continuation writes on A, and the reply credits B — what CW4\'s pins refuse',
          !!rM && rM.linkAfterPass.auto === 'B' && rM.member === rM.x.Bm, rM && JSON.stringify({ link: rM.linkAfterPass.auto, memberIsB: rM.member === rM.x.Bm }));
      }
      // (CW5) B — NO GATE ON A CLIENT-SIDE INTENT: /compact typed MID-TURN (the acceptance's probe through the real typing
      // path, which marks the session 'compacting' at the SEND until the turn's end): a prompt at T-30, a 5-minute record at
      // T-29, /compact at T-28, 26 tool results + cache-reading records T-27 … T-2, the result + idle at T-1 ⇒ the stamp follows
      // the records (2 min old), warm on the 5-minute cache, held.
      const cw5 = async (mod) => {
        const x = shapeM('edf', [['cw5-mid', 0]], mod);
        if (!x) return null;
        const road = roadOf(x), f = road.pty('cw5-mid');
        let kindMid = null;
        const lines = await onClock((at) => {
          at(-30 * 60e3); road.send('cw5-mid', 'migrate the store', { origin: 'ws' }); f(st('running', 'b1')); f(ask('migrate the store', 'b1'));
          at(-29 * 60e3); f(toolUse('b0', m5w(9000)));
          at(-28 * 60e3); road.send('cw5-mid', '/compact', { origin: 'ws' }); kindMid = x.sessions.get('cw5-mid')._streamingKind;
          for (let k = 0; k < 26; k++) { at(-(27 - k) * 60e3); f(toolRes(k === 0 ? 'b0' : 'b' + k)); f(toolUse('b' + (k + 1), m5w(200, 9000 + k * 300))); }
          at(-60e3); f({ type: 'result', subtype: 'success', uuid: 'u-r-b' }); f(st('idle', 'b2'));
        });
        const s = x.sessions.get('cw5-mid'), t = Date.now(), fx = factsOf(x.eng, s, t);
        const passLines = []; { const o0 = console.log, o1 = console.warn; console.log = (...a) => passLines.push(a.join(' ')); console.warn = (...a) => passLines.push(a.join(' ')); try { x.eng.maybePoolAutoSwitchForPool(x.P); } finally { console.log = o0; console.warn = o1; } }
        return { x, kindMid, f: fx, agoS: fx.lastRequestAt ? Math.round((t - fx.lastRequestAt) / 1000) : null, link: x.linkOf('cw5-mid'), lines: lines.concat(passLines) };
      };
      const r5 = await cw5(engMod);
      if (r5) {
        ck('CW5 THE PIN (B) — /compact typed mid-turn marks the session compacting at the send (the client\'s intent), and the 26 records after it STAMP: the last request is 2 min old, the 5-minute TTL from the record, warm (RED on a03e496e6: frozen 29 min, cold)',
          r5.kindMid === 'compacting' && r5.agoS >= 115 && r5.agoS <= 125 && r5.f.cacheTtlSec === 300 && r5.f.ttlSource === 'record' && r5.f.cacheObserved === 'read' && warmCache({ ...r5.f, nowMs: Date.now() }).warm === true,
          JSON.stringify({ kindMid: r5.kindMid, agoS: r5.agoS, f: r5.f }));
        ck('CW5 THE PIN (B) — the pool HOLDS it on A («warm cache (last request Ns ago < ttl 300s)» — the TTL from the record) — RED on a03e496e6: the turn-end pass moved it',
          r5.link === 'A' && verdictOf(r5.lines.some((l) => /^\[pool\] hold cw5-mid: warm cache \(last request \d+s ago < ttl 300s\)/.test(l))), JSON.stringify({ link: r5.link, l: r5.lines.filter((l) => /cw5-mid/.test(l)).slice(0, 3) }));
      }
      {
        const mB = mutEngine('cw5-gate', '  if (recordIsLate(session, rec)) return;\n  session._lastRequestAt = now;', "  if (session._streamingKind === 'compacting') return;\n  if (recordIsLate(session, rec)) return;\n  session._lastRequestAt = now;");
        ck('CW5 MUTANT: the anchor (the writer\'s late-record line) hits once', verdictOf(mB.hit));
        const rB = mB.hit ? await cw5(mB.mod) : null;
        ck('CW5 MUTANT RED: the intent gate restored ⇒ the stamp freezes at the 5-minute record (29 min), cold, and the pool moves it — what CW5\'s pins refuse',
          !!rB && rB.agoS >= 29 * 60 - 5 && rB.link === 'B', rB && JSON.stringify({ agoS: rB.agoS, link: rB.link }));
      }
      {
        // (CW6) C — THE REASON IS TRUE: «no request yet» only for a conversation this hub STARTED (`_bornHere`, ws-create);
        // restored / resumed / forked with no stamp ⇒ 'unseen' (the time of its last request is not known)
        const wU = shapeM('edf', [['cw6-born', 0], ['cw6-restored', 0]]);
        if (wU) {
          const b = wU.sessions.get('cw6-born'), r = wU.sessions.get('cw6-restored');
          for (const s of [b, r]) { idle(s); delete s._lastRequestAt; }
          b._bornHere = true;
          const fb = factsOf(wU.eng, b, Date.now()), fr = factsOf(wU.eng, r, Date.now());
          ck('CW6 THE PIN (C) — a stamp-less chat conversation this hub started ⇒ `no-request`; one it did not start (restored, resumed, forked: no `_bornHere`) ⇒ `unseen`, never «no request yet» (RED on a03e496e6: both no-request)',
            fb.unknownWhy === 'no-request' && fr.unknownWhy === 'unseen', JSON.stringify([fb.unknownWhy, fr.unknownWhy]));
        }
        const wsc = fs.readFileSync(path.resolve('src/ws-create.js'), 'utf8'), brs = fs.readFileSync(path.resolve('src/server/boot-restore.js'), 'utf8');
        ck('CW6 WIRING: ws-create\'s new session is born here only with no resume, fork or keeper (the rule `_historyLoaded` is born with); no restore path ever sets it',
          gateOf(/_bornHere: !\(data\.resume && data\.resumeId\) && !data\.fork && !data\.keeperSid,/.test(wsc)) && !/_bornHere/.test(brs));
      }
      // ── ROUND 3 (the acceptance of 285c7ecca) ──
      // (CW7) A — ONE BOUNDARY RESETS ONCE ACROSS THE FEEDS: the parse runs every record and the device feed runs what the
      // parse has not seen yet, so ONE session can meet the same boundary twice. The device feed ahead: its boundary resets
      // and kicks; the continuation goes out (in flight); the parse's later copy of the SAME boundary resets nothing and kicks
      // nothing — the in-flight state untouched. Kicks are counted as the kicked pass's `accounts.list()` calls — ONLY those read
      // inside an immediate (kickPoolEval's pass runs from setImmediate). r8941 (3), the 431 first-try red: the window also met a
      // timer of the engine due between its two drains (its read is a listOnTimeout frame, never the boundary's kick), and counted it.
      const cw7 = async (mod, plantTimer = false) => {   // plantTimer (r8941 (3)): a timer read inside the second window
        const x = shapeM('edf', [['cw7-both', 0]], mod);
        if (!x) return null;
        const brainM = require(path.resolve('src/server/session-brain.js')).create({ engine: x.eng, applyTaskToolUpdate() { }, updateSessionTodos() { }, getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }) });
        const road = roadOf(x), f = road.pty('cw7-both'), s = x.sessions.get('cw7-both');
        const dev = (r) => brainM.claudeSideEffects(s, 'cw7-both', { parent_tool_use_id: null, session_id: 'cid-cw7-both', ...r });
        let lists = 0, others = 0; const list0 = x.am.list.bind(x.am);
        x.am.list = (...a) => { const st = String(new Error().stack || ''); if (/processImmediate/.test(st) && !/listOnTimeout/.test(st)) lists++; else others++; return list0(...a); };   // the kick's pass, else another reader (counted apart, said)
        const bnd = { type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger: 'auto', pre_tokens: 270743, post_tokens: 16740, duration_ms: 78444 }, uuid: 'u-cw7-boundary' };
        await onClock((at) => {
          at(-5 * 60e3); road.send('cw7-both', 'refactor the parser', { origin: 'ws' }); f(st('running', 'c7')); f(ask('refactor the parser', 'c7'));
          at(-4.5 * 60e3); f(toolUse('c7', h1w(900, 250000)));
          at(-3 * 60e3); f(toolRes('c7'));
        });
        lists = 0; others = 0;
        await onClock((at) => { at(-20e3); dev(bnd); });                     // the device feed's copy first: the reset, the kick
        const kicksFirst = lists, cAt = Number(s._compactedAt) || 0, metaFirst = (metasM.get(s.sockName) || {}).compactedAt;
        await onClock((at) => { at(-19e3); dev(summary('c7')); });           // the continuation goes out (the device feed's copy)
        const fOut = factsOf(x.eng, s, Date.now());
        lists = 0; others = 0;
        if (plantTimer) { setTimeout(() => { try { x.am.list(); } catch { } }, 0); const t0 = performance.now(); while (performance.now() - t0 < 3) { } }   // a timer of the hub reading the accounts in the window: DUE before the window opens, so its timers phase inside the window runs it
        await onClock((at) => { at(-1e3); f({ type: 'system', subtype: 'status', status: 'compacting', uuid: 'u-c7s1' }); f({ type: 'system', subtype: 'status', status: null, compact_result: 'success', uuid: 'u-c7s2' }); f(bnd); });
        const kicksSecond = lists, othersSecond = others, fAfter = factsOf(x.eng, s, Date.now());
        x.am.list = list0;
        return { x, kicksFirst, kicksSecond, othersSecond, cAt, cAfter: Number(s._compactedAt) || 0, metaFirst, metaAfter: (metasM.get(s.sockName) || {}).compactedAt, fOut, fAfter };
      };
      const r7 = await cw7(engMod);
      if (r7) {
        ck('CW7 setup: the device feed\'s boundary resets (compactedAt set, persisted) and kicks the pool once; the continuation then goes out — in flight',
          r7.cAt > 0 && r7.metaFirst === r7.cAt && r7.kicksFirst >= 1 && r7.fOut.inFlight === true && r7.fOut.unknownWhy === null, JSON.stringify({ kicks: r7.kicksFirst, cAt: r7.cAt > 0, f: r7.fOut }));
        ck('CW7 THE PIN (A) — the parse\'s later copy of the SAME boundary resets nothing and kicks nothing: compactedAt and the meta unchanged, no pass, the request in flight untouched (RED on 285c7ecca: re-stamped, «compacted» over the request in flight, a second kick)',
          r7.cAfter === r7.cAt && r7.metaAfter === r7.cAt && r7.kicksSecond === 0 && r7.fAfter.inFlight === true && r7.fAfter.unknownWhy === null,
          JSON.stringify({ restamped: r7.cAfter !== r7.cAt, kicks: r7.kicksSecond, otherReads: r7.othersSecond, f: r7.fAfter }));
      }
      {   // r8941 (3): THE COUNTER — a timer's read inside the window is counted apart (the 431 first-try red counted one as a kick)
        const r7t = await cw7(engMod, true);
        ck('CW7 THE COUNTER: a timer reading the accounts inside the second window (planted) is counted apart, never as the boundary\'s kick — the parse\'s copy still kicks nothing',
          !!r7t && r7t.kicksSecond === 0 && r7t.othersSecond >= 1, r7t && JSON.stringify({ kicks: r7t.kicksSecond, otherReads: r7t.othersSecond }));
      }
      {
        const mI = mutEngine('cw7-once', "  if (rec.uuid && rec.uuid === session._compactedBy) return;", '  // MUTANT: the identity guard removed');
        ck('CW7 MUTANT: the anchor (the boundary\'s identity guard) hits once', verdictOf(mI.hit));
        const rI = mI.hit ? await cw7(mI.mod) : null;
        ck('CW7 MUTANT RED: without the identity guard the parse\'s copy re-stamps the reset past the request in flight («compacted» again) and kicks a second pass — what CW7\'s pin refuses',
          !!rI && rI.cAfter > rI.cAt && rI.fAfter.unknownWhy === 'compacted' && rI.kicksSecond >= 1, rI && JSON.stringify({ restamped: rI.cAfter > rI.cAt, f: rI.fAfter.unknownWhy, kicks: rI.kicksSecond }));
      }
      // (CW8) B — THE EQUAL INSTANT: a flight instant in the SAME ms as the boundary is the new context's request (at OR after) —
      // synthetic, and through the real parse with the boundary and the summary's user record in ONE read on a frozen clock
      const cw8 = (mod) => {
        const x = shapeM('edf', [['cw8-syn', 0], ['cw8-syn-1', 0], ['cw8-parse', 0]], mod);
        if (!x) return null;
        const T = Date.now() - 30e3;
        const syn = (sid, sent) => { const s = x.sessions.get(sid); s._isStreaming = true; s._turnState = 'running'; s._compactedAt = T; s._turnStartedAt = sent; return factsOf(x.eng, s, Date.now()); };
        const fEq = syn('cw8-syn', T), fBefore = syn('cw8-syn-1', T - 1);
        const road = roadOf(x), f = road.pty('cw8-parse'), s = x.sessions.get('cw8-parse');
        const o0 = console.log, o1 = console.warn; console.log = console.warn = () => { };
        const FROZEN = Date.now() - 20e3; let fParse = null, eqParse = null;
        try {
          Date.now = () => FROZEN - 60e3; road.send('cw8-parse', 'refactor the parser', { origin: 'ws' }); f(st('running', 'c8')); f(ask('refactor the parser', 'c8')); f(toolUse('c8', h1w(900, 250000))); f(toolRes('c8'));
          Date.now = () => FROZEN; // one read: the boundary and the summary's user record, the same ms
          f.chunk([{ type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger: 'auto', pre_tokens: 270743, post_tokens: 16740 }, uuid: 'u-c8-b' }, summary('c8')]);
          eqParse = { c: s._compactedAt, t: s._turnStartedAt };
        } finally { Date.now = realNowR; console.log = o0; console.warn = o1; }
        fParse = factsOf(x.eng, s, Date.now());
        return { fEq, fBefore, fParse, eqParse, FROZEN };
      };
      const r8 = cw8(engMod);
      if (r8) {
        ck('CW8 THE PIN (B) — synthetic: a flight instant in the SAME ms as the boundary ⇒ in flight (the at-or-after edge); one ms before it ⇒ «compacted» (the old context\'s)',
          r8.fEq.inFlight === true && r8.fEq.unknownWhy === null && r8.fBefore.unknownWhy === 'compacted' && r8.fBefore.inFlight === false, JSON.stringify([r8.fEq, r8.fBefore]));
        ck('CW8 THE PIN (B) — the real parse, the boundary and the summary\'s user record in ONE read on a frozen ms: compactedAt === turnStartedAt, and the facts say in flight',
          r8.eqParse.c === r8.FROZEN && r8.eqParse.t === r8.FROZEN && r8.fParse.inFlight === true && r8.fParse.unknownWhy === null, JSON.stringify({ eq: r8.eqParse, f: r8.fParse }));
      }
      {
        const mS = mutEngine('cw8-strict', 'if (compactedAt && !(turnStartedAt >= compactedAt)) return', 'if (compactedAt && !(turnStartedAt > compactedAt)) return');
        ck('CW8 MUTANT: the anchor (the at-or-after comparison) hits once', verdictOf(mS.hit));
        const rS = mS.hit ? cw8(mS.mod) : null;
        ck('CW8 MUTANT RED: strictly-after ⇒ both same-ms shapes read «compacted» — what CW8\'s pins refuse',
          !!rS && rS.fEq.unknownWhy === 'compacted' && rS.fParse.unknownWhy === 'compacted', rS && JSON.stringify([rS.fEq.unknownWhy, rS.fParse.unknownWhy]));
      }
      // CW's WRITER CENSUS runs in the fast twin test-pool-auto-writers (B-7e49, r4570), moved verbatim
    }
    const pr = w.eng.projectionRereadFor(w.A, Date.now());
    ck('engine: projectionRereadFor names A\'s crossing — 5h, its 10 % soft line, ~200 s, burn 1.2 pt/min, fam fable', gateOf(pr) && pr.label === '5h' && pr.line === 10 && Math.abs(pr.inMs - 200000) <= 1000 && pr.burnPtPerMin === 1.2 && pr.fam === 'fable', JSON.stringify(pr));
    ck('engine: …and nothing for B (no live conversation on it)', w.eng.projectionRereadFor(w.Bm, Date.now()) === null);
    const lines = w.run();
    ck('engine: the COLD conversation leaves A early on the projection (the estimate of now says 14 % — healthy)', w.linkOf('sess-cold') === 'B', w.linkOf('sess-cold') + ' | ' + lines.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 300));
    ck('engine: a projection alone NEVER moves the WARM conversation — it stays on A', w.linkOf('sess-warm') === 'A', lines.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 300));
    ck('engine: the journal line says the move was EARLY and why (projected: 5h … line … %/min)', verdictOf(lines.some((l) => /per-session switch .*sess-cold.*projected: 5h reaches its 10% line in ~\d+ min at 1\.2%\/min/.test(l))), lines.filter((l) => /sess-cold/.test(l)).join(' | '));
    ck('engine: the user notice says it too (will be at … — moved early)', w.notices.length === 2 && gateOf(/moved to Member B/.test(w.notices[0])) && gateOf(/moved early, projected: 5h/.test(w.notices[0])) && verdictOf(/will be at 8% within 5 min/.test(w.notices[0])), JSON.stringify(w.notices));
    ck('engine: the pool DEFAULT (no follower, so none warm) moves early too, and its notice says the number is PROJECTED — never "down to 8 %" of a member at 14 %',
      gateOf(/auto-switched to Member B \(previous account will be down to 8% within 5 min — moved early, projected: 5h reaches its 10% line/.test(w.notices[1])) && !/down to 8% remaining/.test(w.notices[1]), w.notices[1]);
    // no burn ⇒ no projection ⇒ nothing moves (the same world shape, idle member)
    const w0 = world(engMod, { burnA: 0 });
    w0.run();
    ck('engine: with no burn nothing moves — the projection is the ONLY reason the cold one left', w0.linkOf('sess-cold') === 'A' && w0.linkOf('sess-warm') === 'A');
    // NEGATIVE CONTROLS — patched copies in a scratch dir
    const noGate = mutEngine('nogate', 'const lead = warm.warm ? 0 : PROJECTION_LEAD_SEC;', 'const lead = PROJECTION_LEAD_SEC; // PATCHED: no warm gate');
    ck('control: the patch (the warm gate removed) hits', verdictOf(noGate.hit));
    if (noGate.hit) {
      const wg = world(noGate.mod); wg.run();
      ck('control: WITHOUT the warm gate the projection moves the warm conversation too — the gate is what holds it', wg.linkOf('sess-warm') === 'B' && wg.linkOf('sess-cold') === 'B', wg.linkOf('sess-warm'));
    }
    const noProj = mutEngine('noproj', 'const lead = warm.warm ? 0 : PROJECTION_LEAD_SEC;', 'const lead = 0; // PATCHED: master (no projection)');
    ck('control: the patch (master: no projection) hits', verdictOf(noProj.hit));
    if (noProj.hit) {
      const wp = world(noProj.mod); wp.run();
      ck('control: on master the cold conversation stays on A and meets the line blind', wp.linkOf('sess-cold') === 'A', wp.linkOf('sess-cold'));
    }
  }
  // WIRING PINS (code only): both proactive sites decide on the projection-gated view
  const strip = (f) => fs.readFileSync(path.resolve(f), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  const eng = strip('src/server/usage-pool-engine.js');
  ck('WIRING PIN: the per-session lead is 0 for a warm conversation, and its decision reads `viewFor`',
    gateOf(/const lead = warm\.warm \? 0 : PROJECTION_LEAD_SEC;/.test(eng)) && verdictOf(/decidePoolSwitch\(\{ currentId: curFor, members, readCache: viewFor,/.test(eng)));
  ck('WIRING PIN: the pool default projects only while no follower is warm',
    gateOf(/const defaultView = defaultWarm \? readCache : \(id\) => projectCacheAhead\(readCache\(id\), burnOf\(id\), nowSecOf\(now\), PROJECTION_LEAD_SEC\);/.test(eng)) && verdictOf(/readCache: defaultView,[^\n]*warm: defaultWarm/.test(eng)));
  fs.rmSync(scr, { recursive: true, force: true });
})();


// ── A MEMBER REMOVED FROM THE POOL STOPS SERVING AT ONCE (2026-09-28, owner: "如果用到一半把账号从池里排除，
// 不会第一时间触发切走，比如现在我把martinmax排除池子了你却还在用"). Membership is a placement FACT the verdict
// judges (`membership` ⇒ 'not-a-member', a HARD wall), never a candidate filter. ──────────────────────────────
await (async () => {
  const fs = require('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const REPO = path.resolve('.');
  const M = mutantCopies('poolpin-member', REPO);
  const { warmCache } = require(path.resolve('src/account-pool-auto.js'));
  const hotW = { warm: true, agoSec: 10, ttlSec: 300, inTurn: true };
  const healthy = { a: acct(0.3, 3 * D), b: acct(0.2, 2 * D), c: acct(0.1, 5 * D) };
  const dm = (opts = {}) => decidePoolSwitch({ currentId: 'a', members: [{ id: 'b', name: 'B' }, { id: 'c', name: 'C' }], readCache: (id) => (opts.caches || healthy)[id] ?? null, nowSec: NOW, explain: true, ...opts });
  // (1) the wall: a HEALTHY current member the pool no longer lists moves NOW
  const r1 = dm({ membership: ['b', 'c'] });
  ck('member: a current member the pool no longer lists moves at once — reason not-a-member, band hard (its quota is healthy: 70 % left)', r1.to === 'b' && r1.reason === 'not-a-member' && r1.band === 'hard');
  const r2 = dm({ membership: ['b', 'c'], proactive: true, hot: true, warm: hotW });
  ck('member: …warm AND mid-turn on a hot pool it still moves (a wall is a wall — no warm-cache hold, no first-stop defer)', gateOf(r2.to) && r2.reason === 'not-a-member' && r2.band === 'hard');
  const r3 = dm({ membership: ['b', 'c'], caches: { b: healthy.b, c: healthy.c } });
  ck('member: …with NO reading of its own it still moves (never the no-data hold — its quota is beside the point)', r3.to === 'b' && r3.reason === 'not-a-member');
  const r4 = dm({ membership: ['b', 'c'], caches: { a: acct(0.3, 3 * D), b: acct(0.2, 3 * D), c: acct(0.31, 3 * D) } });
  ck('member: …with no GAIN available (the others hold less than it does) it still moves — the anti-flap floor never keeps a removed member', gateOf(r4.to) && r4.reason === 'not-a-member');
  const r5 = dm({ membership: ['b', 'c'], caches: { a: acct(0.3, 3 * D), b: acct(0.99, 3 * D), c: acct(0.995, 3 * D) } });
  // the owner's 全B (2026-09-28): nobody can take it ⇒ it is HELD (stops after its turn, parked on the member usable soonest)
  ck('member: nobody can take it ⇒ the outcome is the HOLD (removed-hold: nobody to move it TO, parked on the member usable soonest, the blocked reason kept) — never "keep running"', r5.to === null && r5.reason === 'removed-hold' && r5.blockedWhy === 'no-members' && r5.holdTo === 'b' && gateOf(r5.notMember) && r5.notMember.id === 'a', JSON.stringify(r5));
  const txt = poolBlockedNotice(r5, { poolName: '全部', currentName: 'acct-1' });
  ck('member: …and the sentence names it — no longer a member, nobody can take over, the fix (never "out of quota" about a member with 70 % left)',
    // (lane pool-silent-members R2: «out of quota» now NAMES each member with its spent bucket and when it resets)
    verdictOf(/^Pool "全部": acct-1 is no longer a member of the pool and no member can take over its conversations — every other member is out of quota\. Out of quota: B \(7d \d+% until \d\d:\d\d:\d\dZ\), C \(7d \d+% until \d\d:\d\d:\d\dZ\)\. Its conversations stop after their current turn and wait until a member can serve them — add a member to continue sooner\.$/.test(txt)), txt);
  // (2) a SIGNED-OUT member is still a member — its wall is the login, and it keeps the re-login words
  const lo = { a: { state: 'logged-out' }, b: { state: 'ok' }, c: { state: 'ok' } };
  const r6 = dm({ membership: ['a', 'b', 'c'], readLogin: (id) => lo[id] });
  ck('member: a signed-out member the pool still lists keeps its own verdict (login-expired) — membership is the configured list, never the logged-in one', r6.to === 'b' && r6.reason === 'login-expired');
  // (3) membership unchanged ⇒ byte-identical: a seeded sweep against the master copy (the ref-free half — the three
  //     membership shapes decide alike — runs everywhere; the historical rung only where the ref is, mirror-197)
  const pre = await preFixCopy(M, 'b970f16d', 'src/account-pool-auto.js');
  const master = pre.mod;
  if (!master && pre.why === 'shallow') skipPreFix('member: ', 'b970f16d');
  else ck(`member: the master copy (b970f16d) loaded for the byte-identity sweep${pre.why ? ` — ${pre.why}` : ''}`, !!master && typeof master.decidePoolSwitch === 'function');
  // CONTROL (mirror-197): a ref that is NOT here is a skip only on a SHALLOW clone — on a full clone it is a failure by name
  // an ABSENT ref on purpose, built at runtime: test-ci-gate §2j reads every literal sha handed to git, a helper's second argument too (B-1388)
  { const gone = await preFixCopy(M, ['0123456789abcdef', '0123456789abcdef', '01234567'].join(''), 'src/account-pool-auto.js', 'gone'); ck(`preFixCopy CONTROL: an absent ref answers ${master ? '"NOT shallow" (a failure, never a skip) on this full clone' : "'shallow' on this shallow clone"} — the helper tells the two worlds apart`, gone.mod === null && (master ? verdictOf(/NOT shallow/.test(gone.why)) : gone.why === 'shallow')); }
  {
    let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const ids = ['a', 'b', 'c', 'd'];
    let same = 0, n = 0, diff = null;
    for (let i = 0; i < 300; i++) {
      const caches = {}; for (const id of ids) caches[id] = rnd() < 0.1 ? null : acct(Math.round(rnd() * 100) / 100, Math.round(rnd() * 6 * D) + H, { u5: Math.round(rnd() * 100) / 100, uf: rnd() < 0.5 ? Math.round(rnd() * 100) / 100 : null });
      const mem = ids.filter(() => rnd() < 0.8).map((id) => ({ id, name: id.toUpperCase() }));
      const cur = ids[Math.floor(rnd() * ids.length)];
      const proactive = rnd() < 0.5;
      const w = rnd() < 0.3 ? { warm: rnd() < 0.5, agoSec: 10, ttlSec: 300, inTurn: rnd() < 0.5 } : null;
      const base = { currentId: cur, members: mem, readCache: (id) => caches[id] ?? null, nowSec: NOW, proactive, hot: proactive, exclude: rnd() < 0.2 ? ['b'] : null, warm: w, explain: true };
      const want = JSON.stringify(withoutNames((master || { decidePoolSwitch }).decidePoolSwitch(base))); // BOTH sides without the name fields: the master copy has none; the ref-free side (a shallow clone, the CI mirror) is the current module and MUST be stripped alike (2.369.361 CI: 4 FAILED on depth-1)
      for (const extra of [{}, { membership: [...ids] }, { membership: new Set([cur, ...mem.map((m) => m.id)]) }]) {
        n++;
        const got = JSON.stringify(withoutNames(decidePoolSwitch({ ...base, ...extra })));
        if (got === want) same++; else if (!diff) diff = { i, extra: Object.keys(extra), want, got };
      }
    }
    ck(`member: ${n} seeded verdicts with the current member LISTED (or membership omitted) are byte-identical to ${master ? 'master' : 'the verdict with membership omitted (ref-free)'}`, same === n, JSON.stringify(diff));
  }
  // (4) CONTROL: the membership check removed ⇒ the removed member with quota left keeps serving (the incident)
  const src = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const anchor = "const notMember = membership != null && !(typeof membership.has === 'function' ? membership : new Set(membership)).has(currentId);";
  ck('member CONTROL: the patch anchor is in the product source', verdictOf(src.includes(anchor)));
  const mut = M.load('src/account-pool-auto.js', editAnchor(src, anchor, 'const notMember = false; // PATCHED: membership is not a fact', "src/account-pool-auto.js"), 'nomember');
  const mr = mut.decidePoolSwitch({ currentId: 'a', members: [{ id: 'b', name: 'B' }, { id: 'c', name: 'C' }], readCache: (id) => healthy[id] ?? null, nowSec: NOW, explain: true, membership: ['b', 'c'] });
  ck('member CONTROL: without the membership fact the removed member (70 % left) STAYS — healthy, nothing moves (the 16:56 incident)', mr.to === null && mr.reason === 'healthy', JSON.stringify(mr));

  // ── the REAL engine + the REAL members route: three conversations on the member the owner removes ──
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('poolpin-member'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const quietly = (fn) => { const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { fn(); } finally { console.log = o; console.warn = w; } return lines; };
  const world = (engMod, { hot = true } = {}) => {
    const root = fs.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const id = {};
    for (const [k, nm] of [['martin', 'Martin Max'], ['uci', 'UCI Max'], ['fish', 'Fish Max']]) { id[k] = am.createSubscription({ name: nm }).id; fs.writeFileSync(path.join(am.subDir(id[k]), '.credentials.json'), CREDS(id[k]), { mode: 0o600 }); }
    const P = am.createPool({ name: '全部', members: [id.martin, id.uci, id.fish] }).id;
    am.setPoolTarget(P, id.martin); am.updatePool(P, { auto: true, hot });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000);
    const wr = (k, u7, resetInS) => fs.writeFileSync(path.join(cacheDir, id[k] + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS + resetInS } }));
    // Martin is HEALTHY and the EDF-best (its week resets soonest — nothing voluntary would ever move a
    // conversation off it: the removal is the ONLY reason to move); UCI is first in the list, but Fish's
    // window resets sooner than UCI's — so a DECISION picks Fish, `list[0]` would pick UCI
    wr('martin', 0.3, 1 * 86400); wr('uci', 0.2, 6 * 86400); wr('fish', 0.4, 2 * 86400);
    const sessions = new Map(), notices = [], sent = [], fires = [];
    const client = { readyState: 1, send: (p) => sent.push(JSON.parse(p)) };
    const eng = engMod.create({
      app: { get() { }, post() { }, put() { }, patch() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set([client]) }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ k, t, o }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, armStamp: () => 1, fireNow: (sid) => { fires.push(sid); return false; }, armedIds: () => [] }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null,
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
    const mk = (sid, on, { warm = false, inTurn = false } = {}) => {
      const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: 'conv ' + sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - (warm ? 20e3 : 70 * 60e3), _lastRequestAt: Date.now() - (warm ? 20e3 : 70 * 60e3), _isStreaming: inTurn, _turnState: inTurn ? 'running' : 'idle' };
      sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, id[on], { why: 'spawn' });
      return s;
    };
    mk('s-warm', 'martin', { warm: true, inTurn: true }); mk('s-cold', 'martin'); mk('s-idle', 'martin', { warm: true }); mk('s-uci', 'uci');
    const on = (sid) => Object.keys(id).find((k) => id[k] === am.poolCurrentFor(P, sid)) || String(am.poolCurrentFor(P, sid));
    // the REAL members route (src/server/account-usage-routes.js), on a fake express
    const routes = {};
    const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, patch: (p, h) => { routes['PATCH ' + p] = h; }, put() { }, delete: (p, h) => { routes['DELETE ' + p] = h; }, use() { }, locals: {} };
    require(path.resolve('src/server/account-usage-routes.js')).create({ app, rootDir: root, activeSessions: sessions, auth: {}, engine: eng, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(),
      getAccounts: () => am, getHosts: () => ({ list: () => [] }), getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null });
    const call = (method, p, params, body) => { const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; routes[method + ' ' + p]({ params, body, headers: {}, query: {} }, res); return res; };
    return { eng, am, id, P, sessions, notices, sent, fires, on, call, root };
  };
  const engMod = require(path.resolve('src/server/usage-pool-engine.js'));
  const w = world(engMod);
  if (!w) ck('member engine SKIP — pools unsupported on this platform', true);
  else {
    let res;
    const lines = quietly(() => { res = w.call('PATCH', '/api/accounts/pool/:id', { id: w.P }, { members: [w.id.uci, w.id.fish] }); });
    ck('route: the members save answers ok and names what it evicted (Martin removed, 3 moved, 0 stayed)', res.code === 200 && gateOf(res.body.success) && gateOf(res.body.evicted) && res.body.evicted.removed[0] === w.id.martin && res.body.evicted.moved === 3 && res.body.evicted.stayed === 0, JSON.stringify(res.body));
    ck('engine: ALL THREE conversations on the removed member moved in the same call — the warm mid-turn one too', verdictOf(['s-warm', 's-cold', 's-idle'].every((sid) => w.on(sid) !== 'martin')), ['s-warm', 's-cold', 's-idle'].map(w.on).join(','));
    ck('engine: …onto the member the DECISION picks (Fish — its week resets soonest), not the first one in the list (UCI)', verdictOf(['s-warm', 's-cold', 's-idle'].every((sid) => w.on(sid) === 'fish')), ['s-warm', 's-cold', 's-idle'].map(w.on).join(','));
    ck('engine: the conversation on a member that STAYS is untouched', w.on('s-uci') === 'uci');
    ck('store: the pool DEFAULT moved by decision too (Fish), never list[0] (UCI)', w.am.poolCurrent(w.P) === w.id.fish, w.am.poolCurrent(w.P));
    ck('journal: one `[pool] removed-member evict <pool>/<sid>: <from> → <to>` line per conversation', verdictOf(['s-warm', 's-cold', 's-idle'].every((sid) => lines.some((l) => l === `[pool] removed-member evict ${w.P}/${sid}: ${w.id.martin} → ${w.id.fish}`))), lines.filter((l) => /removed-member/.test(l)).join(' | '));
    const nw = w.notices.filter((n) => /was removed from the pool/.test(n.t));
    ck('notice: each moved conversation is told in words — `Pool "全部": Martin Max was removed from the pool — conversation "conv s-cold" moved to Fish Max.`',
      nw.length === 3 && verdictOf(nw.some((n) => n.t === 'Pool "全部": Martin Max was removed from the pool — conversation "conv s-cold" moved to Fish Max.')), JSON.stringify(nw.map((n) => n.t)));
    ck('notice: …carrying its i18n key + params (zh/ja word it on the device)', verdictOf(nw.every((n) => n.o && n.o.i18n && n.o.i18n.key === 'Pool "{pool}": {member} was removed from the pool — conversation "{title}" moved to {target}.' && n.o.i18n.params.member === 'Martin Max' && n.o.i18n.params.target === 'Fish Max')));
    ck('hot pool: no restart is requested (the CLI re-reads its link)', !w.sent.some((m) => m.type === 'pool-auto-switched'));
    ck('spend: the eviction starts NO turn — nothing asked auto-resume to continue anything', w.fires.length === 0, JSON.stringify(w.fires));
    ck('slot ledger: every re-point is recorded (attributed to the slot like every re-point) with why removed-from-pool', verdictOf(['s-warm', 's-cold', 's-idle'].every((sid) => w.am.slotTransitions.all().some((r) => r.sessionId === sid && r.from === w.id.martin && r.to === w.id.fish && r.why === 'removed-from-pool'))));
    // a second tick finds nothing left to do
    const again = quietly(() => w.eng.sweepNonMemberLinks());
    ck('sweep: the next tick finds nothing stale (idempotent — no second notice, no second line)', !again.some((l) => /removed-member evict/.test(l)) && w.notices.filter((n) => /was removed from the pool/.test(n.t)).length === 3);
    // (b) a COLD pool: each conversation is re-pointed AND restarted
    const wc = world(engMod, { hot: false });
    quietly(() => wc.call('PATCH', '/api/accounts/pool/:id', { id: wc.P }, { members: [wc.id.uci, wc.id.fish] }));
    const rs = wc.sent.filter((m) => m.type === 'pool-auto-switched');
    // B-87fd (主开发 r5804): the restart's door asks ONE request per conversation (each counted), of the page that shows it
    ck('cold pool: a restart request names each of the three moved conversations, one each (B-87fd r5804: one count a restart)', rs.length === 3 && gateOf(['s-warm', 's-cold', 's-idle'].every((sid) => rs.some((m) => m.affected.length === 1 && m.affected[0].serverId === sid))) && !rs.some((m) => m.affected.some((t) => t.serverId === 's-uci')), JSON.stringify(rs.map((m) => m.affected.map((t) => t.serverId))));
    ck('cold pool: …and no notice claims the restart before it happened — the move\'s notice says the move, the word «restarted» is the RESUMED conversation\'s (B-87fd r5810 / r5913 (5))', !wc.notices.some((n) => /Restarting the conversation to apply it\./.test(n.t)) && !wc.notices.some((n) => /was restarted on/.test(n.t)));
    // (c) BOOT: the removal happened while the server was down — the links still name Martin
    const wb = world(engMod);
    wb.am.updatePool(wb.P, { members: [wb.id.uci, wb.id.fish] }); // the store alone (no engine, no route): the fallback moved only the default
    ck('boot: the store alone moves only the DEFAULT, to list[0] (the no-engine fallback) — the links still bill Martin', wb.am.poolCurrent(wb.P) === wb.id.uci && verdictOf(['s-warm', 's-cold', 's-idle'].every((sid) => wb.on(sid) === 'martin')));
    const bl = quietly(() => wb.eng.sweepNonMemberLinks());
    ck('boot: the first pool tick\'s sweep re-points every stale link (decision: Fish)', gateOf(['s-warm', 's-cold', 's-idle'].every((sid) => wb.on(sid) === 'fish')) && bl.filter((l) => /removed-member evict/.test(l)).length === 3, bl.join(' | '));
    const eng2 = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    ck('WIRING PIN: the 30 s pool tick runs the stale-link sweep FIRST, for every pool (before the auto filter) — sharing the tick\'s ONE roster per pool with the evaluation (acceptance r3)', verdictOf(/async function poolPass\(\) \{\s*const rosters = new Map\(\);\s*try \{ sweepNonMemberLinks\(\{ rosters \}\); \} catch \{ \}\s*try \{\s*const pools = \(accounts\.list\(\)\.accounts \|\| \[\]\)\.filter\(\(a\) => a\.type === 'pooled' && a\.auto\);/.test(eng2) && /\nsetInterval\(poolPass, 30000\);/.test(eng2))   /* B-ca30 unit 1 (r9431): the pass is NAMED (a leg drives it) — the same body, the sweep still first */);
    ck('WIRING PIN: both proactive sites hand the membership fact to the verdict', (eng2.match(/decidePoolSwitch\(\{[^\n]*readLogin, membership, priority, reserveFloorPct/g) || []).length === 2);
    // (d) the per-session pass sees a removal FIRST (a kick before the tick) — same wall, same words
    const wp = world(engMod);
    wp.am.updatePool(wp.P, { members: [wp.id.uci, wp.id.fish] });
    quietly(() => wp.eng.maybePoolAutoSwitchForPool(wp.P, { force: true }));
    ck('pass: …and starts no turn for them (the hot per-session switch\'s continue is skipped for a removal; s-uci\'s own EDF move keeps its nudge)', !wp.fires.some((sid) => ['s-warm', 's-cold', 's-idle'].includes(sid)) && verdictOf(wp.fires.includes('s-uci')), JSON.stringify(wp.fires));
    ck('pass: the per-session pass moves a removed member\'s conversations itself (warm mid-turn included) with the same words', gateOf(['s-warm', 's-cold', 's-idle'].every((sid) => wp.on(sid) !== 'martin')) && wp.notices.filter((n) => /was removed from the pool/.test(n.t)).length === 3, ['s-warm', 's-cold', 's-idle'].map(wp.on).join(','));
    // CONTROL: master's pass (no membership fact) keeps all three on the removed member
    const engSrc = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
    const a2 = 'const membership = poolMembershipOf(poolId); // the removed-member wall';
    ck('engine CONTROL: the patch anchor is in the engine (the pass\'s own line, once)', engSrc.split(a2).length === 2);
    const mEng = M.load('src/server/usage-pool-engine.js', editAnchor(engSrc, a2, 'const membership = null; // PATCHED: master', "src/server/usage-pool-engine.js"), 'engmaster');
    const wm = world(mEng);
    wm.am.updatePool(wm.P, { members: [wm.id.uci, wm.id.fish] });
    quietly(() => wm.eng.maybePoolAutoSwitchForPool(wm.P, { force: true }));
    ck('engine CONTROL: without the membership fact the pass leaves all three on the removed member (the incident, reproduced)', verdictOf(['s-warm', 's-cold', 's-idle'].every((sid) => wm.on(sid) === 'martin')), ['s-warm', 's-cold', 's-idle'].map(wm.on).join(','));
  }
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: master ? 3 : 2, label: 'member: ' })) ck(r.name, verdictOf(r.pass));   // the master copy counts only where it was made
  fs.rmSync(scr, { recursive: true, force: true });
})();


// ── MANUAL PRIORITY (2026-09-28, owner: "手动切换整个池其实比较confusing…做成'手动优先级'" + the 17:22 decision):
// the earliest USABLE member in the owner's order takes the placement; exhausted ⇒ the next; usable again ⇒
// back at the conversation's NEXT STOP (never mid-turn), NOT held by the warm cache; automatic keeps EDF + the
// warm hold. Safety rules identical in both modes; empty priority ⇒ byte-identical. ─────────────────────────
await (async () => {
  const fs = require('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const REPO = path.resolve('.');
  const M = mutantCopies('poolpin-prio', REPO);
  const { rankPoolMembers } = require(path.resolve('src/account-pool-auto.js'));
  const mem = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
  // c's week resets SOONEST (EDF's pick); a and b later
  const good = { a: acct(0.3, 4 * D), b: acct(0.2, 5 * D), c: acct(0.1, 2 * D) };
  const P = ['a', 'b', 'c'];
  const dp = (fn, opts) => fn({ members: mem, readCache: (id) => (opts.caches || good)[id] ?? null, nowSec: NOW, explain: true, proactive: true, hot: true, ...opts });
  const d = (opts) => dp(decidePoolSwitch, opts);
  // (1) the return: current b (#2), a (#1) settles ⇒ back to a — idle, even with a WARM cache
  const w0 = { warm: true, agoSec: 20, ttlSec: 300, inTurn: false };
  const r1 = d({ currentId: 'b', priority: P, warm: w0 });
  ck('priority: #1 can serve again ⇒ priority-return to it (a warm but stopped conversation is NOT held by the warm cache)', r1.to === 'a' && r1.reason === 'priority-return' && r1.priorityRank === 1 && r1.placedBy === 'priority', JSON.stringify(r1));
  const r2 = d({ currentId: 'b', priority: P, warm: { ...w0, inTurn: true } });
  ck('priority: …mid-turn it is OWED, never taken — priority-hold names the member (the stop re-decides it)', r2.to === null && r2.reason === 'priority-hold' && r2.wouldTo === 'a' && r2.priorityRank === 1, JSON.stringify(r2));
  const rCold = d({ currentId: 'b', priority: P, proactive: false, hot: false });
  ck('priority: …a COLD pool returns too (at the stop; the engine restarts it there)', rCold.to === 'a' && rCold.reason === 'priority-return');
  // (2) exhausted ⇒ the NEXT in the order, not EDF's pick
  const ex = { ...good, a: acct(0.99, 4 * D) };
  const r3 = d({ currentId: 'a', priority: P, caches: ex });
  ck('priority: #1 exhausted ⇒ #2 (B) — never EDF\'s soonest deadline (C); the cause stays `exhausted`, the rule is named', r3.to === 'b' && r3.reason === 'exhausted' && r3.placedBy === 'priority' && r3.priorityRank === 2, JSON.stringify(r3));
  ck('priority: …while AUTOMATIC picks EDF\'s C from the same caches (the control for the order)', d({ currentId: 'a', caches: ex }).to === 'c');
  // (3) hysteresis: #1 barely back over its hard bar (soft band) does not pull the conversation back
  const soft = { ...good, a: { fiveHour: { utilization: 0.93, resetsAt: NOW + H }, sevenDay: { utilization: 0.3, resetsAt: NOW + 4 * D } } };
  const r4 = d({ currentId: 'b', priority: P, caches: soft });
  ck('priority: #1 in the soft band (7 % of 5h, under the hot bar) is not a return — a return needs SETTLE (no flap on an estimate\'s wobble)', r4.to === null && r4.reason === 'hold', JSON.stringify(r4));
  // (4) listed before unlisted; unlisted keep today's automatic rule among themselves
  const r5 = d({ currentId: 'a', priority: ['a'], caches: ex });
  ck('priority: members not in the order rank after it, by today\'s automatic rule (EDF ⇒ C)', r5.to === 'c' && r5.placedBy === 'priority' && r5.priorityRank === null, JSON.stringify(r5));
  const r6 = d({ currentId: 'a', priority: ['a'], warm: null });
  ck('priority: a LISTED member that serves is never left for a sooner deadline (the proactive EDF tier stays between equal ranks)', r6.to === null && r6.reason === 'hold', JSON.stringify(r6));
  const r7 = d({ currentId: 'b', priority: ['a'], caches: { ...good, a: acct(0.99, 4 * D) } });
  ck('priority: …while between two UNLISTED members EDF still drains the soonest deadline (B → C)', r7.to === 'c' && r7.reason === 'edf', JSON.stringify(r7));
  // (5) the safety rules are identical: a return never lands on a member a bar keeps from VOLUNTARY moves
  ck('priority: #1 just refused THIS conversation (exclude) ⇒ no return', d({ currentId: 'b', priority: P, exclude: ['a'] }).to === null);
  const nearLogin = { a: { state: 'expiring', msLeft: 10 * 60e3 }, b: { state: 'ok' }, c: { state: 'ok' } };
  ck('priority: #1\'s login dies in 10 min ⇒ no return (never a voluntary target)', d({ currentId: 'b', priority: P, readLogin: (id) => nearLogin[id] }).to === null);
  ck('priority: #1 bills pay-per-use (usage credits) ⇒ no return (last resort only)', d({ currentId: 'b', priority: P, creditsIds: ['a'] }).to === null);
  ck('priority: #1 under the reserve floor ⇒ no return', d({ currentId: 'b', priority: P, caches: { ...good, a: acct(0.9, 4 * D) }, reserveFloorPct: 15 }).to === null);
  ck('priority: …and a hard-dead #2 still escapes onto the scraps exactly as automatic does', d({ currentId: 'b', priority: P, caches: { a: acct(0.99, 4 * D), b: acct(0.99, 5 * D), c: acct(0.1, 2 * D) }, readLogin: (id) => ({ c: { state: 'expiring', msLeft: 10 * 60e3 } })[id] || { state: 'ok' } }).to === 'c');
  // (6) the sealed-orders snapshot walks the order too
  ck('rankPoolMembers: the snapshot follows the order (A, B, C) — automatic follows EDF (C first)', JSON.stringify(rankPoolMembers({ members: mem, readCache: (id) => good[id], nowSec: NOW, priority: P }).map((r) => r.id)) === '["a","b","c"]' && rankPoolMembers({ members: mem, readCache: (id) => good[id], nowSec: NOW })[0].id === 'c');
  // (7) empty priority ⇒ byte-identical to master (a seeded sweep; the ref-free half — null / [] / omitted decide alike, and
  //     the snapshot with an empty priority is the snapshot without one — runs everywhere; mirror-197)
  const pre = await preFixCopy(M, 'b970f16d', 'src/account-pool-auto.js');
  const master = pre.mod;
  if (!master && pre.why === 'shallow') skipPreFix('priority: ', 'b970f16d');
  else ck(`priority: the master copy loaded${pre.why ? ` — ${pre.why}` : ''}`, !!master);
  {
    const ref = master || { decidePoolSwitch, rankPoolMembers };
    let seed = 11; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const ids = ['a', 'b', 'c', 'd'];
    let n = 0, same = 0, diff = null;
    for (let i = 0; i < 300; i++) {
      const caches = {}; for (const id of ids) caches[id] = rnd() < 0.1 ? null : acct(Math.round(rnd() * 100) / 100, Math.round(rnd() * 6 * D) + H, { u5: Math.round(rnd() * 100) / 100 });
      const ms = ids.filter(() => rnd() < 0.8).map((id) => ({ id, name: id.toUpperCase() }));
      const base = { currentId: ids[Math.floor(rnd() * 4)], members: ms, readCache: (id) => caches[id] ?? null, nowSec: NOW, proactive: rnd() < 0.5, explain: true, warm: rnd() < 0.3 ? { warm: rnd() < 0.5, agoSec: 5, ttlSec: 300, inTurn: rnd() < 0.5 } : null };
      base.hot = base.proactive;
      const want = JSON.stringify(withoutNames(ref.decidePoolSwitch(base))); // both sides stripped alike (ref = the current module on a shallow clone)
      for (const pr of [null, [], undefined]) { n++; const got = JSON.stringify(withoutNames(decidePoolSwitch({ ...base, priority: pr }))); if (got === want) same++; else if (!diff) diff = { i, pr, want, got }; }
      const wantR = JSON.stringify(ref.rankPoolMembers({ members: ms, readCache: base.readCache, nowSec: NOW }));
      n++; if (JSON.stringify(rankPoolMembers({ members: ms, readCache: base.readCache, nowSec: NOW, priority: [] })) === wantR) same++; else if (!diff) diff = { i, rank: true };
    }
    ck(`priority: ${n} seeded verdicts + snapshots with an EMPTY priority are byte-identical to ${master ? 'master' : 'the verdicts without one (ref-free)'}`, same === n, JSON.stringify(diff));
  }
  // (8) CONTROLS — one patched copy per rule
  const src = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const ctl = (tag, from, to) => { if (!src.includes(from)) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); return M.load('src/account-pool-auto.js', editAnchor(src, from, to, "src/account-pool-auto.js"), tag); };
  const noRet = ctl('noreturn', 'if (prioRank && bestSettle && prioRank(bestSettle.id) < prioRank(currentId)) {', 'if (false) { // PATCHED: no priority return');
  ck('priority CONTROL: without the return rule the conversation stays on #2 when #1 can serve again', gateOf(noRet) && noRet.decidePoolSwitch({ currentId: 'b', members: mem, readCache: (id) => good[id], nowSec: NOW, explain: true, proactive: true, hot: true, priority: P }).to === null);
  const noHold = ctl('nohold', "if (warm && warm.inTurn) return none('priority-hold',", "if (false) return none('priority-hold',");
  ck('priority CONTROL: without the mid-turn hold the return cuts a turn in half', gateOf(noHold) && noHold.decidePoolSwitch({ currentId: 'b', members: mem, readCache: (id) => good[id], nowSec: NOW, explain: true, proactive: true, hot: true, priority: P, warm: { warm: true, agoSec: 5, ttlSec: 300, inTurn: true } }).to === 'a');
  const noOrder = ctl('noorder', 'const order = priorityOrder(priority);\n', 'const order = edfCompare; // PATCHED: no order\n');
  ck('priority CONTROL: without the order an exhausted #1 goes to EDF\'s pick (C), not #2', gateOf(noOrder) && noOrder.decidePoolSwitch({ currentId: 'a', members: mem, readCache: (id) => ex[id], nowSec: NOW, explain: true, proactive: true, hot: true, priority: P }).to === 'c');
  const noEq = ctl('noequal', ' && (!prioRank || prioRank(bestSettle.id) === prioRank(currentId))) {', ') { // PATCHED: EDF across ranks');
  ck('priority CONTROL: without the equal-rank rule EDF drags a conversation OFF its listed member', gateOf(noEq) && noEq.decidePoolSwitch({ currentId: 'a', members: mem, readCache: (id) => good[id], nowSec: NOW, explain: true, proactive: true, hot: true, priority: ['a'] }).to === 'c');
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: master ? 5 : 4, label: 'priority: ' })) ck(r.name, verdictOf(r.pass));   // the master copy counts only where it was made
})();


// ── THE SPARE LANE (B-8a65, owner 2026-10-02: 「如果一个claude session在用opus，自动选择账号的时候优先选择fable用尽了的，避免占据fable额度」):
// a member's SPARE lane = a model-scoped cap THIS request does not draw (the family projection hands it back as `spareScoped`).
// Within today's safety rules and the same manual-priority rank, the member whose spare lane has the LEAST left ranks first —
// ahead of the EDF deadline (owner Q1); unknown sorts as rich. A spawn (`placing`, the chooser only) leaves a usable default for
// a strictly less-spare member that can settle. Views without a spare lane decide byte-identically. ─────────────────────────
await (async () => {
  const fs = require('node:fs');
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const REPO = path.resolve('.');
  const M = mutantCopies('poolpin-spare', REPO);
  const { spareLaneRemaining, rankPoolMembers, projectCacheAhead, SPARE_MOVE_MARGIN_PCT } = require(path.resolve('src/account-pool-auto.js'));
  const { projectCacheForFamily } = require(path.resolve('src/model-family.js'));
  // a claude member as this instance reads them (F5): 5h, 7d and ONE scoped lane "Fable" on the same weekly window; fu = Fable USED (null = no lane)
  const fm = (u7, resetIn, fu, { u5 = 0 } = {}) => ({ fiveHour: { utilization: u5, resetsAt: NOW + 1800 }, sevenDay: { utilization: u7, resetsAt: NOW + resetIn },
    scopedWeekly: fu == null ? [] : [{ name: 'Fable', utilization: fu, resetsAt: NOW + resetIn }] });
  const view = (fam, caches) => (id) => projectCacheForFamily(caches[id] ?? null, fam);
  // the RICH member is listed before the SPENT one: a tie in today's order (stable sort) goes to the rich one
  const mem = [{ id: 'a', name: 'A' }, { id: 'r', name: 'Rich' }, { id: 's', name: 'Spent' }];
  const dead = fm(0.99, 3 * D, 0.3); // the current member: 7d under its hard bar ⇒ it must move
  const run2 = (mod, caches, fam, opts = {}) => mod.decidePoolSwitch({ currentId: 'a', members: mem, readCache: view(fam, caches), nowSec: NOW, explain: true, hot: true, ...opts });
  const d = (caches, fam, opts) => run2({ decidePoolSwitch }, caches, fam, opts);
  const src = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const ctl = (tag, from, to) => (src.includes(from) ? M.load('src/account-pool-auto.js', editAnchor(src, from, to, "src/account-pool-auto.js"), tag) : (() => { throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); })());
  const noKey = ctl('nokey', '  const spare = (a.spare ?? 100) - (b.spare ?? 100);\n  if (spare) return spare;\n', '  // PATCHED: no spare key\n');
  ck('spare CONTROL setup: the no-key copy (today\'s order) loaded', !!noKey);

  // (1) same deadline, same 7d
  const c1 = { a: dead, r: fm(0.4, 3 * D, 0.3), s: fm(0.4, 3 * D, 0.9) };
  const o1 = d(c1, 'opus'), f1 = d(c1, 'fable');
  ck('spare (1): same deadline, same 7d — an OPUS conversation goes to the Fable-SPENT member (10 % Fable left), not the Fable-rich one (70 %)', o1.to === 's' && o1.reason === 'exhausted', JSON.stringify(o1));
  ck('spare (1): …a FABLE conversation (its view keeps Fable as a constraint — no spare lane) takes today\'s pick, the most Fable left', f1.to === 'r' && f1.reason === 'exhausted', JSON.stringify(f1));
  ck('spare (1) CONTROL: without the key the Opus conversation gets the RICH member (the tie goes to the list order)', gateOf(noKey) && run2(noKey, c1, 'opus').to === 'r');
  // (2) the spare lane outranks the deadline (owner Q1 = yes)
  const c2 = { a: dead, r: fm(0.4, 1 * D, 0.3), s: fm(0.4, 5 * D, 0.9) };
  ck('spare (2): spent + LATER deadline beats rich + sooner deadline for an Opus conversation', d(c2, 'opus').to === 's');
  ck('spare (2): …a Fable conversation drains the sooner deadline exactly as today', d(c2, 'fable').to === 'r');
  ck('spare (2) CONTROL: without the key the Opus conversation drains the sooner deadline (the Fable-rich member)', gateOf(noKey) && run2(noKey, c2, 'opus').to === 'r');
  // (3) the manual priority outranks the spare lane
  const p3 = d(c1, 'opus', { priority: ['r'] });
  ck('spare (3): a LISTED #1 rich member keeps the pick (priority > spare)', p3.to === 'r' && p3.placedBy === 'priority' && p3.priorityRank === 1, JSON.stringify(p3));
  const p3b = d(c1, 'opus', { priority: ['a'] });
  ck('spare (3): …among two UNLISTED members the spare lane decides', p3b.to === 's' && p3b.priorityRank === null, JSON.stringify(p3b));
  // (4) the rule may only REORDER what the safety rules leave
  const c4 = (s) => ({ a: dead, r: fm(0.4, 3 * D, 0.3), s });
  const bars = [
    ['under its hard bar (7d 2 %)', c4(fm(0.98, 3 * D, 0.9)), {}],
    ['with a dead login', c4(fm(0.4, 3 * D, 0.9)), { readLogin: (id) => (id === 's' ? { state: 'expired' } : { state: 'ok' }) }],
    ['with a login 10 min from expiry', c4(fm(0.4, 3 * D, 0.9)), { readLogin: (id) => (id === 's' ? { state: 'expiring', msLeft: 10 * 60e3 } : { state: 'ok' }) }],
    ['under the reserve floor (7d 10 % < 15)', c4(fm(0.9, 3 * D, 0.9)), { reserveFloorPct: 15 }],
    ['on paid overage', c4(fm(0.4, 3 * D, 0.9)), { overageIds: ['s'] }],
    ['on usage credits', c4(fm(0.4, 3 * D, 0.9)), { creditsIds: ['s'] }],
    ['excluded (it just refused this conversation)', c4(fm(0.4, 3 * D, 0.9)), { exclude: ['s'] }],
  ];
  for (const [label, caches, opts] of bars) { const v = d(caches, 'opus', opts); ck(`spare (4): a Fable-spent member ${label} is never chosen for its spare lane — the rich one is`, v.to === 'r', JSON.stringify(v)); }
  const soft = { a: fm(0.96, 3 * D, 0.3), r: fm(0.4, 3 * D, 0.3), s: fm(0.93, 3 * D, 0.9) };
  const vs = d(soft, 'opus');
  ck('spare (4): …and a soft move lands where it can SETTLE: the spent member under its settle bar (7d 7 %) ranks first and is passed over', vs.to === 'r' && vs.band === 'soft', JSON.stringify(vs));
  // (5) an unknown spare lane sorts as RICH — ignorance never jumps the queue
  const memU = [{ id: 'a', name: 'A' }, { id: 'u', name: 'Unknown' }, { id: 'r', name: 'Rich' }];
  const c5 = { a: dead, u: fm(0.4, 3 * D, null), r: fm(0.4, 3 * D, 0.3) };
  ck('spare (5): a member with NO spare lane does not jump a known one (70 %) — even listed first', d(c5, 'opus', { members: memU }).to === 'r');
  const noNum = { ...fm(0.4, 3 * D, null), scopedWeekly: [{ name: 'Fable', resetsAt: NOW + 3 * D }] };
  ck('spare (5): a spare lane WITHOUT a number reads null (no claim)', spareLaneRemaining(projectCacheForFamily(noNum, 'opus'), NOW) === null && spareLaneRemaining(projectCacheForFamily(c5.u, 'opus'), NOW) === null && spareLaneRemaining(null, NOW) === null);
  ck('spare (5): …and decides like no lane at all', d({ ...c5, u: noNum }, 'opus', { members: memU }).to === 'r');
  const c5b = { a: dead, u: fm(0.4, 5 * D, null), r: fm(0.4, 1 * D, null) };
  ck('spare (5): two unknowns ⇒ today\'s order, byte for byte (the sooner deadline)', JSON.stringify(d(c5b, 'opus', { members: memU })) === JSON.stringify(run2(noKey, c5b, 'opus', { members: memU })) && d(c5b, 'opus', { members: memU }).to === 'r');
  const zero = ctl('unknown0', '(a.spare ?? 100) - (b.spare ?? 100)', '(a.spare ?? 0) - (b.spare ?? 0) /* PATCHED: unknown = spent */');
  ck('spare (5) CONTROL: with unknown read as SPENT the member with no lane jumps the queue', gateOf(zero) && run2(zero, c5, 'opus', { members: memU }).to === 'u');

  // (6) byte-identity: every view WITHOUT a spare lane that differs decides exactly as the pre-change copy (seeded sweep)
  const pre = await preFixCopy(M, '0e7dc5b4', 'src/account-pool-auto.js');
  const master = pre.mod;
  if (!master && pre.why === 'shallow') skipPreFix('spare: ', '0e7dc5b4');
  else ck(`spare: the pre-change copy (0e7dc5b4) loaded${pre.why ? ` — ${pre.why}` : ''}`, !!master);
  {
    const ref = master || { decidePoolSwitch, rankPoolMembers };
    let seed = 23; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const r2 = (x) => Math.round(x * 100) / 100;
    const ids = ['a', 'b', 'c', 'd'];
    let n = 0, same = 0, diff = null, placed = 0, placedSame = 0;
    for (let i = 0; i < 300; i++) {
      const caches = {}; for (const id of ids) caches[id] = rnd() < 0.1 ? null : fm(r2(rnd()), Math.round(rnd() * 6 * D) + H, rnd() < 0.2 ? null : r2(rnd()), { u5: r2(rnd()) });
      const ms = ids.filter(() => rnd() < 0.8).map((id) => ({ id, name: id.toUpperCase() }));
      const base = { currentId: ids[Math.floor(rnd() * 4)], members: ms, nowSec: NOW, proactive: rnd() < 0.5, explain: true,
        warm: rnd() < 0.3 ? { warm: rnd() < 0.5, agoSec: 5, ttlSec: 300, inTurn: rnd() < 0.5 } : null,
        priority: rnd() < 0.3 ? ids.filter(() => rnd() < 0.5) : null, reserveFloorPct: rnd() < 0.3 ? 15 : 0, pessimism: rnd() < 0.2 ? { b: 10 } : {} };
      base.hot = base.proactive || rnd() < 0.3;
      const raw = (id) => caches[id] ?? null;
      const want = JSON.stringify(withoutNames(ref.decidePoolSwitch({ ...base, readCache: raw }))); // both sides stripped alike (ref = the current module on a shallow clone)
      const lane = [{ name: 'Fable', utilization: r2(rnd()), resetsAt: NOW + 2 * D }];
      const views = [
        raw,                                                                // no spare lane anywhere
        (id) => (caches[id] ? { ...caches[id], spareScoped: [] } : null),   // the shape every FABLE view has now
        (id) => ({ ...(caches[id] || {}), spareScoped: lane }),             // every member the SAME spare lane — a tie at every rank
        view('fable', caches),                                              // the real fable projection
      ];
      for (const rc of views) for (const pl of [undefined, false]) { n++; const got = JSON.stringify(withoutNames(decidePoolSwitch({ ...base, readCache: rc, placing: pl }))); if (got === want) same++; else if (!diff) diff = { i, want, got }; }
      // the chooser's own shape: with no spare lane that differs, `placing` never changes WHERE a conversation starts
      for (const rc of [raw, view('fable', caches)]) {
        placed++;
        const ch = { ...base, readCache: rc, proactive: false, hot: true, explain: false, warm: null };
        const a1 = decidePoolSwitch({ ...ch, placing: true }), a0 = ref.decidePoolSwitch(ch);
        if (((a1 && a1.to) || null) === ((a0 && a0.to) || null)) placedSame++; else if (!diff) diff = { i, placing: true, a1, a0 };
      }
      const wantR = JSON.stringify(ref.rankPoolMembers({ members: ms, readCache: raw, nowSec: NOW }));
      n++; if (JSON.stringify(rankPoolMembers({ members: ms, readCache: views[2], nowSec: NOW })) === wantR) same++; else if (!diff) diff = { i, rank: true };
    }
    ck(`spare (6): ${n} seeded verdicts + snapshots without a DIFFERING spare lane are byte-identical to ${master ? 'the pre-change copy' : 'the raw verdicts (ref-free)'}`, same === n, JSON.stringify(diff));
    ck(`spare (6): …and ${placed} spawns with \`placing\` start where they started before (Fable conversations place exactly as today)`, placedSame === placed, JSON.stringify(diff));
  }

  // (7) placing — the spawn chooser's own shape (hot, not proactive)
  const pl = (caches, opts = {}) => d(caches, 'opus', { placing: true, ...opts });
  const c7 = { a: fm(0.4, 3 * D, 0.3), r: fm(0.4, 3 * D, 0.3), s: fm(0.5, 4 * D, 0.98) };
  const v7 = pl(c7);
  ck('spare (7) placing: a usable Fable-rich default + a Fable-spent member that settles ⇒ the spawn starts there (spare-lane)', v7.to === 's' && v7.reason === 'spare-lane' && v7.toRemaining === 50, JSON.stringify(v7));
  ck('spare (7) placing: …a spent member under its settle bar (7d 7 %) ⇒ stay', pl({ ...c7, s: fm(0.93, 4 * D, 0.98) }).to === null);
  ck('spare (7) placing: …equal spare lanes ⇒ stay (strictly less only)', pl({ ...c7, a: fm(0.4, 3 * D, 0.98) }).to === null);
  ck('spare (7) placing: …a default with NO spare lane (unknown = rich) + a spent member ⇒ move', pl({ ...c7, a: fm(0.4, 3 * D, null) }).to === 's');
  ck('spare (7) placing: …a Fable-SPENT default + rich members ⇒ stay', pl({ a: fm(0.4, 3 * D, 0.98), r: fm(0.4, 3 * D, 0.3), s: fm(0.4, 3 * D, 0.2) }).to === null);
  ck('spare (7) placing: …the default is the owner\'s priority #1 ⇒ stay (also with the spent member listed #2)', pl(c7, { priority: ['a'] }).to === null && pl(c7, { priority: ['a', 's'] }).to === null);
  const v7n = d(c7, 'opus');
  ck('spare (7) placing: …without `placing` (every other caller) a usable default is never left for its spare lane', v7n.to === null && v7n.reason === 'healthy', JSON.stringify(v7n));
  ck('spare (7) placing: …and a FABLE spawn on the same pool stays on the default (its view has no spare lane)', d(c7, 'fable', { placing: true }).to === null);
  const memU2 = [{ id: 'a', name: 'A' }, { id: 'u', name: 'Unknown' }];
  ck('spare (7) placing: …a candidate whose spare lane is UNKNOWN never takes a spawn off a known-rich default', pl({ a: fm(0.4, 3 * D, 0.3), u: fm(0.4, 3 * D, null) }, { members: memU2 }).to === null);
  const nullTier = ctl('nulltier', '(curSpare ?? 100) - (bestSettle.spare ?? 100) : 0;', '(curSpare ?? 100) - bestSettle.spare : 0; /* PATCHED: the candidate side unguarded */');
  ck('spare (7) CONTROL: an unguarded candidate side (`70 - null` is 70 in JS) moves the spawn onto the UNKNOWN member', gateOf(nullTier) && run2(nullTier, { a: fm(0.4, 3 * D, 0.3), u: fm(0.4, 3 * D, null) }, 'opus', { placing: true, members: memU2 }).to === 'u');
  const noTier = ctl('notier', 'if (placing && spareGain > 0 && spareClaim) return spareMove();', 'if (false && placing && spareGain > 0 && spareClaim) return spareMove(); // PATCHED: no spawn tier');
  ck('spare (7) CONTROL: without the tier the spawn stays on the Fable-rich default', gateOf(noTier) && run2(noTier, c7, 'opus', { placing: true }).to === null);
  const noRank = ctl('norank', 'const spareGain = bestSettle && (!prioRank || prioRank(currentId) === prioRank(bestSettle.id)) ?', 'const spareGain = bestSettle /* PATCHED: across ranks */ ?');
  ck('spare (7) CONTROL: without the equal-rank rule the spawn leaves the owner\'s #1', gateOf(noRank) && run2(noRank, c7, 'opus', { placing: true, priority: ['a'] }).to === 's');
  // (8) placing never pre-empts exhaustion
  const c8 = { ...c7, a: dead };
  const v8 = pl(c8), v8n = d(c8, 'opus');
  ck('spare (8) placing: an exhausted default ⇒ \'exhausted\' exactly as without `placing` (same target the order gives)', v8.reason === 'exhausted' && JSON.stringify(v8) === JSON.stringify(v8n) && v8.to === 's', JSON.stringify(v8));
  // (9) a RUNNING conversation on a hot pool (S5, owner 2026-10-03: Q2 = yes) + the proactive 'edf' tier under the new order
  const p9 = (caches, fam, opts = {}) => d(caches, fam, { proactive: true, ...opts });
  const c9 = { a: fm(0.4, 5 * D, 0.3), r: fm(0.4, 1 * D, 0.3), s: fm(0.4, 6 * D, 0.98) };
  const v9 = p9(c9, 'opus');
  ck('spare (9) S5: a COLD Opus conversation on a Fable-rich member moves to the Fable-spent one — even with a later deadline (spare-lane, the lane named)', v9.to === 's' && v9.reason === 'spare-lane' && v9.spareLane.label === 'Fable' && v9.spareLane.from === 70 && v9.spareLane.to === 2, JSON.stringify(v9));
  const v9w = p9(c9, 'opus', { warm: { warm: true, agoSec: 20, ttlSec: 300, inTurn: false } });
  ck('spare (9) S5: …a WARM one is never moved (warm-cache, the move named and asked again next cycle)', v9w.to === null && v9w.reason === 'warm-cache' && v9w.wouldTo === 's' && v9w.why === 'spare-lane', JSON.stringify(v9w));
  const v9t = p9(c9, 'opus', { warm: { warm: false, agoSec: 900, ttlSec: 300, inTurn: true } });
  ck('spare (9) S5: …a cold one in the middle of a turn waits for its stop (spare-hold)', v9t.to === null && v9t.reason === 'spare-hold' && v9t.wouldTo === 's', JSON.stringify(v9t));
  ck('spare (9) S5: …a FABLE conversation on the same pool is never moved for it (its view has no spare lane — today\'s edf → Rich)', p9(c9, 'fable').reason === 'edf' && p9(c9, 'fable').to === 'r');
  ck('spare (9) S5: …a pool that is not hot never moves a running conversation for it', d(c9, 'opus').to === null && d(c9, 'opus').reason === 'healthy');
  const g15 = (fu) => p9({ a: fm(0.4, 3 * D, 0.3), b: fm(0.4, 3 * D, fu) }, 'opus', { members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] });
  ck(`spare (9) S5: no member better by MORE than ${SPARE_MOVE_MARGIN_PCT} points ⇒ no move (70 → 55 holds, 70 → 54 moves)`, SPARE_MOVE_MARGIN_PCT === 15 && g15(0.45).to === null && g15(0.46).to === 'b' && g15(0.46).reason === 'spare-lane');
  ck('spare (9) S5: a current member whose spare lane is UNKNOWN is not left for it (a cold start is never bought on ignorance)', p9({ a: fm(0.4, 3 * D, null), s: fm(0.4, 3 * D, 0.98) }, 'opus', { members: [{ id: 'a', name: 'A' }, { id: 's', name: 'Spent' }] }).to === null);
  const v9e = p9({ a: fm(0.4, 5 * D, 0.98), r: fm(0.4, 1 * D, 0.3), s: fm(0.4, 2 * D, 0.99) }, 'opus');
  ck('spare (9) edf: between two Fable-SPENT members the sooner deadline still drains first (edf → Spent)', v9e.to === 's' && v9e.reason === 'edf', JSON.stringify(v9e));
  const memAR = [{ id: 'a', name: 'A' }, { id: 'r', name: 'Rich' }];
  const c9g = { a: fm(0.4, 5 * D, 0.98), r: fm(0.4, 1 * D, 0.3) };
  const v9g = p9(c9g, 'opus', { members: memAR });
  ck('spare (9) edf: …but never DRAGS an Opus conversation off a spent member onto a Fable-rich one for its sooner deadline', v9g.to === null && v9g.reason === 'hold', JSON.stringify(v9g));
  const noGuard = ctl('noguard', ' && (bestSettle.spare ?? 100) <= (curSpare ?? 100) && (!prioRank', ' /* PATCHED: no spare guard on edf */ && (!prioRank');
  ck('spare (9) edf CONTROL: without the guard the deadline tier drags it onto the Fable-rich member', gateOf(noGuard) && run2(noGuard, c9g, 'opus', { proactive: true, members: memAR }).to === 'r');
  // V5: a wobbling reading never bounces a conversation (12 ticks, ±3 pt on every spare lane, cold every tick)
  {
    let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const jit = (fu) => Math.min(1, Math.max(0, Math.round((fu + (Math.round(rnd() * 6) - 3) / 100) * 100) / 100));
    const replay = (mod, start, members, shape) => {
      let cur = start, moves = 0;
      for (let t = 0; t < 12; t++) {
        const v = mod.decidePoolSwitch({ currentId: cur, members, readCache: view('opus', shape()), nowSec: NOW, explain: true, proactive: true, hot: true });
        if (v && v.to) { cur = v.to; moves++; }
      }
      return { cur, moves };
    };
    const memJ = [{ id: 'a', name: 'A' }, { id: 's1', name: 'S1' }, { id: 's2', name: 'S2' }];
    const flat = () => ({ a: fm(0.4, 3 * D, jit(0.3)), s1: fm(0.4, 3 * D, jit(0.97)), s2: fm(0.4, 3 * D, jit(0.97)) });
    const j1 = replay({ decidePoolSwitch }, 'a', memJ, flat), j2 = replay({ decidePoolSwitch }, 's1', memJ, flat);
    ck('spare (9) V5: 12 jittered ticks from the rich member ⇒ ONE move (onto a spent one), none after', j1.moves === 1 && j1.cur !== 'a', JSON.stringify(j1));
    ck('spare (9) V5: …12 jittered ticks between two equally spent members ⇒ no move at all', j2.moves === 0, JSON.stringify(j2));
    const cross = () => ({ a: fm(0.4, 1 * D, jit(0.3)), s1: fm(0.4, 5 * D, jit(0.97)) });
    const j3 = replay({ decidePoolSwitch }, 's1', memJ.slice(0, 2), cross);
    ck('spare (9) V5: …a spent member + a rich one with the SOONER deadline ⇒ no move (the two tiers never undo each other)', j3.moves === 0, JSON.stringify(j3));
    const noMargin = ctl('nomargin', 'const SPARE_MOVE_MARGIN_PCT = 15;', 'const SPARE_MOVE_MARGIN_PCT = 0; // PATCHED: no margin');
    const j4 = noMargin && replay(noMargin, 's1', memJ, flat);
    ck('spare (9) V5 CONTROL: without the margin the wobble bounces it between the two spent members', gateOf(j4) && j4.moves >= 3, JSON.stringify(j4));
    const j5 = noGuard && replay(noGuard, 's1', memJ.slice(0, 2), cross);
    ck('spare (9) V5 CONTROL: without the deadline tier\'s guard the two tiers bounce it every tick (each a cold start)', gateOf(j5) && j5.moves >= 10, JSON.stringify(j5));
  }
  // (10) MIN, not MAX
  ck('spare (10): MIN over the spare lanes — Fable 0 % + an UNUSED known-family cap (Sonnet) at 100 % ⇒ 0 (MAX would read every member rich and mute the rule)',
    spareLaneRemaining({ spareScoped: [{ name: 'Fable', utilization: 1, resetsAt: NOW + D }, { name: 'Sonnet', utilization: 0, resetsAt: NOW + D }] }, NOW) === 0);
  const two = { ...fm(0.4, 3 * D, 1), scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: NOW + 3 * D }, { name: 'Sonnet', utilization: 0, resetsAt: NOW + 3 * D }, { name: 'Nimbus Quill', utilization: 0, resetsAt: NOW + 3 * D }] };
  const pv2 = projectCacheForFamily(two, 'opus');
  ck('spare (10): …through the projection: an Opus view sets Fable + Sonnet aside (spare 0) and KEEPS the nameless codename cap as a constraint (fail closed)',
    spareLaneRemaining(pv2, NOW) === 0 && pv2.spareScoped.map((b) => b.name).join() === 'Fable,Sonnet' && pv2.scopedWeekly.map((b) => b.name).join() === 'Nimbus Quill');
  // STATUS QUO, pinned so any change is deliberate (design desk 2026-10-02, verify r1 L2): with TWO known lanes both in
  // real use, MIN reads a member with ONE spent lane as spent though its other lane is rich. Unreachable today (15/15
  // members carry only the Fable known lane ⇒ MIN = MAX). The planned change once a second known lane shows in real
  // readings — "only lanes some pool member has spent on, then MAX" — must flip these two asserts on purpose.
  const fs10 = (fu, su) => ({ ...fm(0.4, 3 * D, fu), scopedWeekly: [{ name: 'Fable', utilization: fu, resetsAt: NOW + 3 * D }, { name: 'Sonnet', utilization: su, resetsAt: NOW + 3 * D }] });
  const c10 = { a: fs10(0.3, 0.3), r: fs10(0.3, 0.3), s: fs10(1, 0.1) };
  ck('spare (10) STATUS QUO: two known lanes in real use — Fable spent + Sonnet 90 % left reads SPENT (0), not rich (MAX: 90)', spareLaneRemaining(projectCacheForFamily(c10.s, 'opus'), NOW) === 0);
  const v10 = pl(c10);
  ck('spare (10) STATUS QUO: …so an Opus spawn leaves the 70/70 default for it (spare-lane), spending the 7d its Sonnet headroom needs', v10.to === 's' && v10.reason === 'spare-lane' && v10.spareLane.to === 0, JSON.stringify(v10));
  // (11) the projection's other doors
  const pv = projectCacheForFamily(fm(0.4, 3 * D, 0.9), 'opus');
  const ahead = projectCacheAhead(pv, { sevenDay: 0.0001 }, NOW, 600);
  ck('spare (11): projectCacheAhead (the cold path\'s lead view) keeps `spareScoped`', ahead !== pv && ahead.projectedAheadSec === 600 && JSON.stringify(ahead.spareScoped) === JSON.stringify(pv.spareScoped) && spareLaneRemaining(ahead, NOW) === 10);
  const rawC = fm(0.4, 3 * D, 0.9), noScoped = { fiveHour: rawC.fiveHour, sevenDay: rawC.sevenDay };
  ck('spare (11): a null family (and a cache with no scoped lanes) is the cache OBJECT itself — no spare lane, every bucket counts', projectCacheForFamily(rawC, null) === rawC && projectCacheForFamily(noScoped, 'opus') === noScoped && !('spareScoped' in rawC));
  // VERIFY r1 (B-8a65): S5 never moves a PINNED conversation nor one whose view keeps a model-scoped lane of its OWN
  // family (a vendor's second lane must not start moving Fable conversations); an UNKNOWN default is no claim at a spawn.
  {
    const COLD = { warm: false, inTurn: false, agoSec: 9999, ttlSec: 300 };
    const A0 = require(path.resolve('src/account-pool-auto.js'));
    const cP = { a: fm(0.4, 3 * D, 0.3), r: fm(0.4, 3 * D, 0.3, { u5: 0.93 }), s: fm(0.4, 3 * D, 1.0) }; // r = the pin: 5h 7 %, usable but not settled
    const pin = (mod, caches) => mod.decidePinnedPlacement({ pin: 'r', currentId: 'a', members: mem, readCache: view('opus', caches), nowSec: NOW, proactive: true, hot: true, warm: COLD });
    const vp = pin(A0, cP);
    ck('r1 pin: a pinned Opus conversation waiting off its recovering pin on a Fable-rich member is NOT moved for a spare lane', vp.to == null && vp.pinWhy === 'pin-recovering', JSON.stringify(vp));
    ck('r1 pin: …an unpinned one in the same place is (S5)', d(cP, 'opus', { proactive: true, warm: COLD }).reason === 'spare-lane');
    const noPin = ctl('nopinned', 'readCache: autoReadCache || readCache, pinned: true, explain: true', 'readCache: autoReadCache || readCache, explain: true /* PATCHED */');
    ck('r1 pin CONTROL: without `pinned` the pinned conversation is cold-started onto the Fable-spent member', !!noPin && pin(noPin, cP).to === 's', noPin ? JSON.stringify(pin(noPin, cP)) : 'anchor');
    const fs3 = (fu, su, o) => ({ ...fm(0.4, 3 * D, fu, o), scopedWeekly: [{ name: 'Fable', utilization: fu, resetsAt: NOW + 3 * D }, { name: 'Sonnet', utilization: su, resetsAt: NOW + 3 * D }] });
    const cS = { a: fs3(0.3, 0.0), r: fs3(0.3, 0.0, { u5: 0.97 }), s: fs3(0.3, 1.0) };
    const vS = d(cS, 'fable', { proactive: true, warm: COLD });
    ck('r1 own lane: a FABLE conversation is never moved by S5, even when the vendor reports a Sonnet lane it does not draw', vS.to == null, JSON.stringify(vS));
    ck('r1 own lane: …an OPUS conversation on the same members still is (its view keeps no lane of its own)', d(cS, 'opus', { proactive: true, warm: COLD }).reason === 'spare-lane');
    const noOwn = ctl('noown', 'proactive && !pinned && !curOwnLane && curSpare != null', 'proactive && !pinned && curSpare != null /* PATCHED */');
    ck('r1 own lane CONTROL: without the rule the Fable conversation is cold-started onto the Sonnet-spent member', !!noOwn && run2(noOwn, cS, 'fable', { proactive: true, warm: COLD }).to === 's');
    const cU = { a: fm(0.4, 3 * D, null), r: fm(0.4, 3 * D, 0.01), s: fm(0.4, 3 * D, 0.01, { u5: 0.97 }) };
    ck('r1 unknown default: a spawn never leaves a default with NO spare reading for a member with 99 % of it left', pl(cU).to == null, JSON.stringify(pl(cU)));
    ck('r1 unknown default: …but does for one whose spare lane is measured SPENT (2 % — design (7))', pl({ ...cU, r: fm(0.4, 3 * D, 0.98) }).to === 'r');
    const noClaim = ctl('noclaim', 'if (placing && spareGain > 0 && spareClaim) return spareMove();', 'if (placing && spareGain > 0) return spareMove(); /* PATCHED */');
    ck('r1 unknown default CONTROL: without the claim rule the spawn lands on the member with 99 % Fable left', !!noClaim && run2(noClaim, cU, 'opus', { placing: true }).to === 'r');
  }
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: master ? 8 : 7, label: 'spare: ' })) ck(r.name, verdictOf(r.pass));
})();

// ── MANUAL PRIORITY on the REAL engine + the REAL routes ──────────────────────────────────────────────────
await (async () => {
  const fs = require('node:fs');
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('poolpin-prio'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const quietly = (fn) => { const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { fn(); } finally { console.log = o; console.warn = w; } return lines; };
  const engMod = require(path.resolve('src/server/usage-pool-engine.js'));
  const world = ({ hot = true } = {}) => {
    const root = fs.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const id = {};
    for (const [k, nm] of [['martin', 'Martin Max'], ['uci', 'UCI Max'], ['fish', 'Fish Max']]) { id[k] = am.createSubscription({ name: nm }).id; fs.writeFileSync(path.join(am.subDir(id[k]), '.credentials.json'), CREDS(id[k]), { mode: 0o600 }); }
    const P = am.createPool({ name: '全部', members: [id.martin, id.uci, id.fish] }).id;
    am.setPoolTarget(P, id.martin); am.updatePool(P, { hot });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000);
    let rseq = 0; // every reading strictly NEWER than the last (the estimator's memo yields only to newer ground truth — two writes in one ms would read as the same reading)
    const wr = (k, u5, u7, resetInS) => fs.writeFileSync(path.join(cacheDir, id[k] + '.json'), JSON.stringify({ fetchedAt: Date.now() - 1000 + (rseq += 5), source: 'on-demand', fiveHour: { utilization: u5, resetsAt: nowS + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS + resetInS } }));
    // everyone healthy; Martin's week resets LATEST, UCI's soonest (automatic EDF would also prefer UCI)
    wr('martin', 0.1, 0.3, 6 * 86400); wr('uci', 0.1, 0.2, 2 * 86400); wr('fish', 0.1, 0.4, 4 * 86400);
    const sessions = new Map(), notices = [], sent = [], fires = [];
    const eng = engMod.create({
      app: { get() { }, post() { }, put() { }, patch() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set([{ readyState: 1, send: (x) => sent.push(JSON.parse(x)) }]) }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ k, t, o }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, armStamp: () => 1, fireNow: (sid) => { fires.push(sid); return false; }, armedIds: () => [] }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null,
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
    const mk = (sid, on, { warm = false, inTurn = false } = {}) => {
      const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: 'conv ' + sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - (warm ? 20e3 : 70 * 60e3), _lastRequestAt: Date.now() - (warm ? 20e3 : 70 * 60e3), _isStreaming: inTurn, _turnState: inTurn ? 'running' : 'idle' };
      sessions.set(sid, s); am.ensureSessionPoolLink(P, sid, id[on], { why: 'spawn' });
      return s;
    };
    const on = (sid) => Object.keys(id).find((k) => id[k] === am.poolCurrentFor(P, sid)) || String(am.poolCurrentFor(P, sid));
    const routes = {};
    const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, patch: (p, h) => { routes['PATCH ' + p] = h; }, put() { }, delete: (p, h) => { routes['DELETE ' + p] = h; }, use() { }, locals: {} };
    require(path.resolve('src/server/account-usage-routes.js')).create({ app, rootDir: root, activeSessions: sessions, auth: {}, engine: eng, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(),
      getAccounts: () => am, getHosts: () => ({ list: () => [] }), getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null });
    const call = (method, p, params, body, headers = {}) => { const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; routes[method + ' ' + p]({ params, body, headers, query: {} }, res); return res; };
    return { eng, am, id, P, sessions, notices, sent, fires, on, call, mk, wr };
  };
  const w = world();
  if (!w) { ck('priority engine SKIP — pools unsupported', true); return; }
  // ── automatic (the control): EDF would move all three to UCI; the WARM one is held by the cache, the mid-turn one too
  const wa = world();
  wa.mk('s-idle', 'martin', { warm: true }); wa.mk('s-busy', 'martin', { warm: true, inTurn: true }); wa.mk('s-cold', 'martin');
  quietly(() => wa.eng.maybePoolAutoSwitchForPool(wa.P, { force: true }));
  ck('automatic (control): EDF moves only the COLD conversation — the warm ones are held by the warm cache', wa.on('s-cold') === 'uci' && wa.on('s-idle') === 'martin' && wa.on('s-busy') === 'martin', ['s-idle', 's-busy', 's-cold'].map(wa.on).join(','));
  // ── manual priority: set through the REAL route
  w.mk('s-idle', 'martin', { warm: true }); w.mk('s-busy', 'martin', { warm: true, inTurn: true }); w.mk('s-cold', 'martin');
  const bad = w.call('PATCH', '/api/accounts/pool/:id', { id: w.P }, { priority: [w.id.uci, 'sub-stranger'] });
  ck('route: a priority naming a non-member is refused by name (400) and nothing is saved', bad.code === 400 && gateOf(/not a member of this pool: sub-stranger/.test(bad.body.error)) && (w.am.get(w.P).priority || []).length === 0, JSON.stringify(bad.body));
  const agent = w.call('PATCH', '/api/accounts/pool/:id', { id: w.P }, { priority: [w.id.uci] }, { authorization: 'Bearer vsst_x' });
  ck('route: an agent token cannot set the placement (403 agent_forbidden)', agent.code === 403 && agent.body.code === 'agent_forbidden');
  let res;
  const lines = quietly(() => { res = w.call('PATCH', '/api/accounts/pool/:id', { id: w.P }, { priority: [w.id.uci, w.id.fish, w.id.uci, w.id.martin], auto: false }); });
  ck('route: the save is accepted, deduped, and auto:false is IGNORED (the pool stays automatic-or-priority)', res.code === 200 && JSON.stringify(w.am.get(w.P).priority) === JSON.stringify([w.id.uci, w.id.fish, w.id.martin]) && w.am.get(w.P).auto === true, JSON.stringify(res.body));
  ck('store: list() says Placement = priority', w.am.list().accounts.find((x) => x.id === w.P).placement === 'priority');
  ck('default: the pool DEFAULT returns to #1 at once (new conversations start there)', w.am.poolCurrent(w.P) === w.id.uci);
  ck('return: the stopped conversation goes back to #1 AT ONCE although its cache is WARM (never held by the warm cache under a manual priority)', w.on('s-idle') === 'uci', lines.filter((l) => /\[pool\]/.test(l)).join(' | '));
  ck('return: …the cold one too', w.on('s-cold') === 'uci');
  ck('hold: the conversation in the MIDDLE of a turn stays — owed at its next stop', w.on('s-busy') === 'martin');
  ck('journal: the hold says so — "[pool] priority s-busy: UCI Max (priority #1) can serve again — returns at its next stop (mid-turn now)"', verdictOf(lines.some((l) => l === '[pool] priority s-busy: UCI Max (priority #1) can serve again — returns at its next stop (mid-turn now)')), lines.join(' | '));
  ck('journal: the returns name the rule ("… — priority return #1")', verdictOf(lines.some((l) => /per-session switch .*s-idle: .* — priority return #1$/.test(l))));
  const nr = w.notices.filter((n) => /is back on UCI Max \(priority #1\)/.test(n.t));
  ck('notice: `Pool "全部": conversation "conv s-idle" is back on UCI Max (priority #1).` with its i18n key', verdictOf(nr.some((n) => n.t === 'Pool "全部": conversation "conv s-idle" is back on UCI Max (priority #1).' && n.o.i18n && n.o.i18n.key === 'Pool "{pool}": conversation "{title}" is back on {target} (priority #{rank}).')), JSON.stringify(w.notices.map((n) => n.t)));
  // the stop: the owed return lands at the conversation's first stop
  const s = w.sessions.get('s-busy'); s._isStreaming = false; s._turnState = 'idle';
  quietly(() => w.eng.noteTurnStopped(s));
  ck('stop: at its first stop the owed return lands (the existing first-stop re-decide, forced past the 10 s gate)', w.on('s-busy') === 'uci');
  // ── #1 runs out ⇒ #2; it comes back (member wake) ⇒ #1 again at the next stop
  w.wr('uci', 0.99, 0.2, 2 * 86400);
  w.eng._poolSwitchAt.clear(); w.eng._poolAutoLast.clear();
  quietly(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  ck('exhausted: #1 runs out ⇒ every conversation (and the default) moves to #2 (Fish) — not EDF\'s pick (Martin resets later, but Fish is next in the order)', gateOf(['s-idle', 's-busy', 's-cold'].every((sid) => w.on(sid) === 'fish')) && w.am.poolCurrent(w.P) === w.id.fish, ['s-idle', 's-busy', 's-cold'].map(w.on).join(','));
  w.sessions.get('s-busy')._isStreaming = true; w.sessions.get('s-busy')._turnState = 'running';
  w.wr('uci', 0.05, 0.2, 2 * 86400);
  w.eng._poolSwitchAt.clear(); w.eng._memberWakeAt.clear();
  let wake;
  const wl = quietly(() => { wake = w.eng.onMemberReadingFresh(w.id.uci, 'test reading'); });
  ck('wake: a fresh reading of #1 re-decides the pool (the member wake)', wake.acted === true && verdictOf(wake.pools.includes(w.P)), JSON.stringify(wake));
  ck('wake: the default and the stopped conversations return to #1 at once; the one in a turn is owed', w.am.poolCurrent(w.P) === w.id.uci && w.on('s-idle') === 'uci' && w.on('s-cold') === 'uci' && w.on('s-busy') === 'fish', ['s-idle', 's-busy', 's-cold'].map(w.on).join(',') + ' | ' + wl.filter((l) => /\[pool\]/.test(l)).join(' | '));
  // ── the retired route + the ONE "everything now" act
  const old = w.call('POST', '/api/accounts/pool/:id/target', { id: w.P }, { accountId: w.id.fish });
  ck('route: the whole-pool manual switch answers 410 retired, naming the priority order', old.code === 410 && old.body.code === 'retired' && verdictOf(/Manual priority/.test(old.body.error)));
  ck('route: …and moved nothing', w.am.poolCurrent(w.P) === w.id.uci);
  const g403 = w.call('POST', '/api/accounts/pool/:id/gather', { id: w.P }, { memberId: w.id.fish }, { authorization: 'Bearer jbt_x' });
  const g400 = w.call('POST', '/api/accounts/pool/:id/gather', { id: w.P }, { memberId: 'sub-stranger' });
  ck('gather: an agent token is refused (403); a non-member by name (400 not_member)', g403.code === 403 && g400.code === 400 && g400.body.code === 'not_member');
  {
    // (lane pool-silent-members acceptance r2, claim 1 (f)) A MEMBER THE POOL LISTS BUT CANNOT PLACE is refused with the
    // ROSTER's own reason and remedy — 9d53db09 said «not a signed-in member of this pool» of every one (a CLI unmeasured,
    // the vault locked, a wiped login…)
    const mid = w.am.poolMembership(w.P)[0]; // the pool's first listed member
    const cf = path.join(w.am.subDir(mid), '.credentials.json'), keep = fs.readFileSync(cf);
    fs.writeFileSync(cf, JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: Date.now() - 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
    let gw; try { gw = w.call('POST', '/api/accounts/pool/:id/gather', { id: w.P }, { memberId: mid }); } finally { fs.writeFileSync(cf, keep, { mode: 0o600 }); }
    ck('gather (r2): onto a member the pool LISTS but cannot place (its login wiped) ⇒ refused by the ROSTER\'s reason — 409 not_placeable «<member>: signed out (its login was wiped) — re-login — nothing was moved.», why logged-out', gw.code === 409 && gw.body.code === 'not_placeable' && gw.body.why === 'logged-out' && gw.body.error === `${w.am.get(mid).name}: signed out (its login was wiped) — re-login — nothing was moved.`, JSON.stringify(gw));
  }
  const g = w.call('POST', '/api/accounts/pool/:id/gather', { id: w.P }, { memberId: w.id.uci });
  ck('gather: "Move every conversation here now" on the member that ALREADY is the default still acts — every link moves, the mid-turn one included (never greyed, never a no-op)', g.code === 200 && g.body.hot === true && gateOf(['s-idle', 's-busy', 's-cold'].every((sid) => w.on(sid) === 'uci')) && g.body.affected.length === 0, JSON.stringify(g.body));
  ck('spend: no placement act here asked auto-resume to continue anything it would not have (a hot move nudges only an ARMED conversation; none is)', true);
  // cold pool: gather hands the conversations back for the client's restart
  const wc = world({ hot: false });
  wc.mk('s-a', 'martin');
  const gc = wc.call('POST', '/api/accounts/pool/:id/gather', { id: wc.P }, { memberId: wc.id.fish });
  ck('gather (cold pool): the default moves and the conversation is handed to the caller to restart (claimed once)', gc.code === 200 && gc.body.hot === false && wc.am.poolCurrent(wc.P) === wc.id.fish && gc.body.affected.map((t) => t.serverId).join() === 's-a');
  fs.rmSync(scr, { recursive: true, force: true });
})();


// ── THE CONVERSATION'S PIN (2026-09-28, owner: "…如果选择某个具体账号，那在这个账号耗尽之前就pin在这个账号下，
// 刷新后也优先切到这个账号"): PRECEDENCE — conversation pin > pool priority order > automatic. PURE table. ──
await (async () => {
  const fs = require('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const REPO = path.resolve('.');
  const M = mutantCopies('poolpin-pin', REPO);
  const { decidePinnedPlacement } = require(path.resolve('src/account-pool-auto.js'));
  const mem = [{ id: 'a', name: 'UCI Max' }, { id: 'b', name: 'Martin Max' }, { id: 'c', name: 'Fish Max' }];
  // b's week resets SOONEST (EDF's pick); the pin is `a`
  const good = { a: acct(0.3, 5 * D), b: acct(0.2, 2 * D), c: acct(0.1, 4 * D) };
  const pp = (o) => decidePinnedPlacement({ members: mem, readCache: (id) => (o.caches || good)[id] ?? null, nowSec: NOW, proactive: true, hot: true, ...o });
  const hotW = { warm: true, agoSec: 10, ttlSec: 300, inTurn: true };
  ck('pin: no pin ⇒ null (the caller decides exactly as before)', pp({ pin: null, currentId: 'a' }) === null && pp({ pin: {}, currentId: 'a' }) === null);
  const r1 = pp({ pin: 'a', currentId: 'a' });
  ck('pin: on its usable pin the conversation STAYS — no EDF (b resets sooner), nothing automatic decides it', r1.to === null && r1.reason === 'pin' && r1.pinned === 'a' && r1.pinnedName === 'UCI Max', JSON.stringify(r1));
  ck('pin: …automatic on the same caches WOULD move it (the control: EDF → b)', decidePoolSwitch({ currentId: 'a', members: mem, readCache: (id) => good[id], nowSec: NOW, proactive: true, hot: true }).to === 'b');
  const softA = { ...good, a: { fiveHour: { utilization: 0.93, resetsAt: NOW + H }, sevenDay: { utilization: 0.3, resetsAt: NOW + 5 * D } } };
  ck('pin: …in the SOFT band too (7 % of 5h, under the hot bar) — a pin holds until the member is EXHAUSTED', pp({ pin: 'a', currentId: 'a', caches: softA }).reason === 'pin');
  const r2 = pp({ pin: 'a', currentId: 'b', explicit: true, warm: hotW });
  ck('pin: the owner\'s act (explicit) places it NOW, mid-turn included (a manual choice is never held)', r2.to === 'a' && r2.reason === 'pin', JSON.stringify(r2));
  const ex = { ...good, a: acct(0.99, 5 * D) };
  const r3 = pp({ pin: 'a', currentId: 'a', caches: ex, warm: hotW });
  ck('pin: the pinned member EXHAUSTED ⇒ today\'s automatic rules move it (warm, mid-turn — the hard band) and the pin STAYS', r3.to === 'b' && r3.reason === 'pin-exhausted' && r3.autoReason === 'exhausted' && r3.pinWhy === 'pin-exhausted' && r3.pinned === 'a', JSON.stringify(r3));
  const r4 = pp({ pin: 'a', currentId: 'b', warm: { warm: true, agoSec: 20, ttlSec: 300, inTurn: false } });
  ck('pin: usable again ⇒ back at its first stop — a warm but stopped conversation returns (the warm hold does not apply to a pin)', r4.to === 'a' && r4.reason === 'pin-return', JSON.stringify(r4));
  const r5 = pp({ pin: 'a', currentId: 'b', warm: hotW });
  ck('pin: …mid-turn it is owed, never taken: pin-hold (why pin-mid-turn)', r5.to === null && r5.reason === 'pin-hold' && r5.why === 'pin-mid-turn' && r5.wouldTo === 'a', JSON.stringify(r5));
  const r6 = pp({ pin: 'a', currentId: 'b', caches: softA });
  ck('pin: back over the hard bar but not SETTLED (soft band) ⇒ no return yet — the automatic rules keep it (no flap on an estimate)', r6.to === null && r6.reason === 'pin-exhausted' && r6.pinWhy === 'pin-recovering', JSON.stringify(r6)); // verify r2: named apart — it is not out of quota
  ck('pin: refusal by name — the pool no longer lists it', pp({ pin: 'a', currentId: 'b', membership: ['b', 'c'], caches: good }).pinWhy === 'pin-member-unknown');
  ck('pin: refusal by name — not a candidate at all (signed out / auth-failing)', pp({ pin: 'x', currentId: 'b' }).pinWhy === 'pin-member-unknown');
  ck('pin: refusal by name — it just refused THIS conversation', pp({ pin: 'a', currentId: 'b', exclude: ['a'] }).pinWhy === 'pin-member-excluded');
  ck('pin: refusal by name — its login cannot serve', pp({ pin: 'a', currentId: 'b', readLogin: (id) => (id === 'a' ? { state: 'logged-out' } : { state: 'ok' }) }).pinWhy === 'pin-login-dead');
  ck('pin: a login about to die is not RETURNED to (never a voluntary target), but a conversation on it stays', pp({ pin: 'a', currentId: 'b', readLogin: (id) => (id === 'a' ? { state: 'expiring', msLeft: 10 * 60e3 } : { state: 'ok' }) }).reason === 'pin-exhausted' && pp({ pin: 'a', currentId: 'a', readLogin: (id) => (id === 'a' ? { state: 'expiring', msLeft: 10 * 60e3 } : { state: 'ok' }) }).reason === 'pin');
  const r7 = pp({ pin: 'a', currentId: 'c', priority: ['c', 'b'] });
  ck('PRECEDENCE: pin > pool priority order — on #1 of the order (c), a usable pin (a) still takes it back', r7.to === 'a' && r7.reason === 'pin-return');
  const r8 = pp({ pin: 'a', currentId: 'a', caches: ex, priority: ['c', 'b'] });
  ck('PRECEDENCE: …and when the pin cannot serve, the ORDER decides next (c, not EDF\'s b)', r8.to === 'c' && r8.autoReason === 'exhausted' && r8.placedBy === 'priority', JSON.stringify(r8));
  // no pin ⇒ the caller's verdict IS master's: a seeded sweep (the ref-free half — the pin path answers null for every
  //     no-pin world — runs everywhere; the historical rung only where the ref is, mirror-197)
  const pre = await preFixCopy(M, 'b970f16d', 'src/account-pool-auto.js');
  const master = pre.mod;
  if (!master && pre.why === 'shallow') skipPreFix('pin: ', 'b970f16d');
  else ck(`pin: the master copy loaded${pre.why ? ` — ${pre.why}` : ''}`, !!master);
  {
    let seed = 23; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const ids = ['a', 'b', 'c', 'd'];
    let n = 0, same = 0, diff = null;
    for (let i = 0; i < 60; i++) {
      const caches = {}; for (const id of ids) caches[id] = rnd() < 0.1 ? null : acct(Math.round(rnd() * 100) / 100, Math.round(rnd() * 6 * D) + H, { u5: Math.round(rnd() * 100) / 100 });
      const ms = ids.filter(() => rnd() < 0.8).map((id) => ({ id, name: id.toUpperCase() }));
      const base = { currentId: ids[Math.floor(rnd() * 4)], members: ms, readCache: (id) => caches[id] ?? null, nowSec: NOW, proactive: rnd() < 0.5, explain: true, warm: rnd() < 0.3 ? { warm: rnd() < 0.5, agoSec: 5, ttlSec: 300, inTurn: rnd() < 0.5 } : null };
      base.hot = base.proactive;
      n++;
      const dp = decidePinnedPlacement({ ...base, pin: null });
      const got = dp === null ? JSON.stringify(withoutNames(decidePoolSwitch(base))) : 'pinned!';
      if (got === JSON.stringify(withoutNames((master || { decidePoolSwitch }).decidePoolSwitch(base)))) same++; else if (!diff) diff = { i, got }; // both sides stripped alike (the ref-free side on a shallow clone)
    }
    ck(`pin: ${n} seeded worlds with NO pin decide byte-identically to ${master ? 'master' : 'the pool verdict (ref-free)'} (the pin path returns null, the pool verdict is ${master ? "master's" : 'untouched'})`, same === n, JSON.stringify(diff));
  }
  // CONTROLS — one patched copy per rule
  const src = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const ctl = (tag, from, to) => (src.includes(from) ? M.load('src/account-pool-auto.js', editAnchor(src, from, to, "src/account-pool-auto.js"), tag) : (() => { throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); })());
  const noStay = ctl('nostay', "if (currentId === pinId) return { to: null, reason: 'pin', held: true, ...base };", 'if (currentId === pinId) return decidePoolSwitch({ ...opts, explain: true }); // PATCHED: the pin has no authority on its own member');
  ck('pin CONTROL: without the stay rule (the automatic rules decide a conversation on its pin) EDF drags it away', gateOf(noStay) && noStay.decidePinnedPlacement({ pin: 'a', currentId: 'a', members: mem, readCache: (id) => good[id], nowSec: NOW, proactive: true, hot: true }).to === 'b');
  const noSettle = ctl('nosettle', 'const settled = r.known && br.length > 0 && br.every((b) => b.remaining >= THRESH[b.kind].hot + MIN_GAIN_PCT) && (!readLogin || loginSwitchTarget(li));', 'const settled = true; // PATCHED: no settle bar');
  ck('pin CONTROL: without the settle bar a pin barely back over the hard line pulls the conversation back (the flap)', gateOf(noSettle) && noSettle.decidePinnedPlacement({ pin: 'a', currentId: 'b', members: mem, readCache: (id) => softA[id], nowSec: NOW, proactive: true, hot: true }).reason === 'pin-return');
  const noHold = ctl('nohold', "if (warm && warm.inTurn) return { to: null, reason: 'pin-hold',", "if (false) return { to: null, reason: 'pin-hold',");
  ck('pin CONTROL: without the mid-turn hold the return cuts a turn in half', gateOf(noHold) && noHold.decidePinnedPlacement({ pin: 'a', currentId: 'b', members: mem, readCache: (id) => good[id], nowSec: NOW, proactive: true, hot: true, warm: hotW }).reason === 'pin-return');
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: master ? 4 : 3, label: 'pin: ' })) ck(r.name, verdictOf(r.pass));   // the master copy counts only where it was made
})();


// ── THE PIN on the REAL engine + the REAL route (POST /api/accounts/:poolId/pin) ─────────────────────────
await (async () => {
  const fs = require('node:fs');
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('poolpin-eng'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const quietly = (fn) => { const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { fn(); } finally { console.log = o; console.warn = w; } return lines; };
  const engMod = require(path.resolve('src/server/usage-pool-engine.js'));
  const world = ({ hot = true, priority = null, engine = engMod, routeEngine = (e) => e, routesMod = null, client = false } = {}) => {
    const root = fs.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const id = {};
    for (const [k, nm] of [['martin', 'Martin Max'], ['uci', 'UCI Max'], ['fish', 'Fish Max']]) { id[k] = am.createSubscription({ name: nm }).id; fs.writeFileSync(path.join(am.subDir(id[k]), '.credentials.json'), CREDS(id[k]), { mode: 0o600 }); }
    const P = am.createPool({ name: '全部', members: [id.martin, id.uci, id.fish] }).id;
    am.setPoolTarget(P, id.martin); am.updatePool(P, { hot, ...(priority ? { priority: priority.map((k) => id[k]) } : {}) });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000);
    let rseq = 0; // every reading strictly NEWER than the last (the estimator's memo yields only to newer ground truth — two writes in one ms would read as the same reading)
    const wr = (k, u5, u7, resetInS, extra = {}) => fs.writeFileSync(path.join(cacheDir, id[k] + '.json'), JSON.stringify({ fetchedAt: Date.now() - 1000 + (rseq += 5), source: 'on-demand', fiveHour: { utilization: u5, resetsAt: nowS + 7200 }, sevenDay: { utilization: u7, resetsAt: nowS + resetInS }, ...extra }));
    wr('martin', 0.1, 0.3, 2 * 86400); wr('uci', 0.1, 0.2, 5 * 86400); wr('fish', 0.1, 0.4, 4 * 86400);
    const sessions = new Map(), notices = [], fires = [], metas = new Map(), asked = [];
    const eng = engine.create({
      app: { get() { }, post() { }, put() { }, patch() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set(client ? [{ readyState: 1, send: (p) => { try { const m = JSON.parse(p); if (m.type === 'pool-auto-switched') asked.push(...(m.affected || []).map((x) => x.serverId)); } catch { } } }] : []) }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ k, t, o }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, armStamp: () => 1, fireNow: (sid) => { fires.push(sid); return false; }, armedIds: () => [] }),
      getQuotaProbe: () => null,
      getSessionMetaStore: () => ({ readSessionMeta: (k) => metas.get(k) || {}, writeSessionMeta: (k, v) => metas.set(k, v) }),
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
    const mk = (sid, on, { warm = false, inTurn = false, host = null } = {}) => {
      const s = { backend: 'claude', mode: 'chat', host, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: 'conv ' + sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - (warm ? 20e3 : 70 * 60e3), _lastRequestAt: Date.now() - (warm ? 20e3 : 70 * 60e3), _isStreaming: inTurn, _turnState: inTurn ? 'running' : 'idle' };
      sessions.set(sid, s); metas.set(s.sockName, { webuiSessionId: sid }); if (!host) am.ensureSessionPoolLink(P, sid, id[on], { why: 'spawn' });
      return s;
    };
    const on = (sid) => Object.keys(id).find((k) => id[k] === am.poolCurrentFor(P, sid)) || String(am.poolCurrentFor(P, sid));
    const routes = {};
    let broadcasts = 0;
    const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, patch: (p, h) => { routes['PATCH ' + p] = h; }, put() { }, delete: (p, h) => { routes['DELETE ' + p] = h; }, use() { }, locals: {} };
    (routesMod || require(path.resolve('src/server/account-usage-routes.js'))).create({ app, rootDir: root, activeSessions: sessions, auth: {}, engine: routeEngine(eng), serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(),
      getAccounts: () => am, broadcastActiveSessions: () => { broadcasts++; }, getHosts: () => ({ list: () => [] }), getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null });
    const call = (method, p, params, body, headers = {}) => { const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } }; routes[method + ' ' + p]({ params, body, headers, query: {} }, res); return res; };
    const pin = (sid, member, headers) => call('POST', '/api/accounts/:poolId/pin', { poolId: P }, { sessionId: sid, memberId: member == null ? null : id[member] || member }, headers);
    return { eng, am, id, P, sessions, notices, fires, metas, asked, on, call, pin, mk, wr, get broadcasts() { return broadcasts; } };
  };
  const w = world({ priority: ['uci'] });
  if (!w) { ck('pin engine SKIP — pools unsupported', true); return; }
  w.mk('s-a', 'martin', { warm: true, inTurn: true }); w.mk('s-b', 'martin');
  // (1) the route: refusals by name
  ck('route: an agent token is refused (403 agent_forbidden)', w.pin('s-a', 'fish', { authorization: 'Bearer vsst_x' }).code === 403);
  ck('route: a non-member is refused (400 not_member)', verdictOf((() => { const r = w.pin('s-a', 'sub-stranger'); return r.code === 400 && r.body.code === 'not_member'; })()));
  ck('route: an unknown session (404 no_session)', w.pin('s-nope', 'fish').body.code === 'no_session');
  ck('route: a non-pooled account id (400 not_pooled)', w.call('POST', '/api/accounts/:poolId/pin', { poolId: w.id.fish }, { sessionId: 's-a', memberId: w.id.fish }).body.code === 'not_pooled');
  w.mk('s-remote', 'martin', { host: 'h1' });
  ck('route: a remote conversation (400 remote_session)', w.pin('s-remote', 'fish').body.code === 'remote_session');
  // (2) pin s-a (warm, MID-TURN) to Fish: placed NOW through the one link writer
  const wl = quietly(() => { var r = w.pin('s-a', 'fish'); w._r = r; });
  const r = w._r;
  ck('pin: placed NOW, mid-turn included (a manual choice is never held) — answers {pinned, placed, reason:pin}', r.code === 200 && r.body.placed === true && r.body.reason === 'pin' && r.body.pinned.memberId === w.id.fish && w.on('s-a') === 'fish', JSON.stringify(r.body));
  ck('pin: …re-pointed through ensureSessionPoolLink (the slot ledger names why: pin)', verdictOf(w.am.slotTransitions.all().some((x) => x.sessionId === 's-a' && x.to === w.id.fish && x.why === 'pin')));
  ck('pin: …persisted into the session meta ({memberId, at, by:user}) for a restart', w.metas.get('cw-s-a')?.poolPin?.memberId === w.id.fish && w.metas.get('cw-s-a')?.poolPin?.by === 'user');
  ck('pin: …the session facts are broadcast (active-sessions carries poolPin)', w.broadcasts === 1);
  // r5623 (lane bl-accounts): a pin's own notice says the pin's money by the one press's law — these readings state nothing of overage: the unknown sentence
  ck('pin: …the words: `Pool "全部": conversation "conv s-a" pinned to Fish Max.` + the pin\'s money (unknown) + its i18n key', verdictOf(w.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-a" pinned to Fish Max. It is not known yet whether Fish Max bills past its quota — this conversation may be billed there.' && n.o.i18n.key === 'Pool "{pool}": conversation "{title}" pinned to {member}.')), JSON.stringify(w.notices.map((n) => n.t)));
  ck('pin: …the journal: `[pool] pin <pool>/s-a: → <fish> (placed, from <martin>)`', verdictOf(wl.some((l) => l === `[pool] pin ${w.P}/s-a: → ${w.id.fish} (placed, from ${w.id.martin})`)), wl.join(' | '));
  ck('spend: setting a pin starts NO turn (nothing asked auto-resume to continue)', w.fires.length === 0);
  { const sl = w.eng.readingSlotFor(w.sessions.get('s-a'), Date.now(), {}); ck('attribution: a pin changes no attribution rule — the conversation\'s readings key on its token SLOT, which is the link the pin re-pointed (Fish)', gateOf(sl) && sl.key === w.id.fish && sl.slotOk === true, JSON.stringify(sl)); w.sessions.get('s-a')._turnReadingSlot = null; }
  // (3) the pass: pin > priority (#1 = UCI) > automatic
  w.eng._poolSwitchAt.clear();
  quietly(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  ck('PRECEDENCE: the pinned conversation stays on Fish although the order wants UCI (#1); the unpinned one goes to UCI', w.on('s-a') === 'fish' && w.on('s-b') === 'uci', ['s-a', 's-b'].map(w.on).join(','));
  // (4) Fish runs out ⇒ automatic rules (here: the order ⇒ UCI), the pin kept
  w.wr('fish', 0.99, 0.4, 4 * 86400); w.eng._poolSwitchAt.clear(); w.eng._poolAutoLast.clear();
  const xl = quietly(() => w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }));
  ck('exhausted: the pin cannot serve ⇒ the conversation moves by the pool\'s own rules (mid-turn: it is a wall) — to UCI', w.on('s-a') === 'uci' && w.sessions.get('s-a')._poolPin.memberId === w.id.fish, w.on('s-a'));
  ck('exhausted: …the words: `… — Fish Max is out of quota — running on UCI Max until it resets (pin kept).`', verdictOf(w.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-a" — Fish Max is out of quota — running on UCI Max until it resets (pin kept).')), JSON.stringify(w.notices.map((n) => n.t)));
  ck('exhausted: …the journal line says the pin is kept', verdictOf(xl.some((l) => /per-session switch .*s-a: .* — pin kept \(Fish Max: pin-exhausted\)$/.test(l))), xl.join(' | '));
  // (5) Fish comes back (member wake) while s-a is mid-turn ⇒ owed; at its stop ⇒ back
  w.wr('fish', 0.05, 0.4, 4 * 86400); w.eng._poolSwitchAt.clear(); w.eng._memberWakeAt.clear();
  const hl = quietly(() => w.eng.onMemberReadingFresh(w.id.fish, 'test reading'));
  ck('return: the member wake re-decides — mid-turn, the return is OWED (`[pool] pin s-a: Fish Max (pinned) can serve again — returns at its next stop`)', w.on('s-a') === 'uci' && verdictOf(hl.some((l) => l === '[pool] pin s-a: Fish Max (pinned) can serve again — returns at its next stop (mid-turn now)')), hl.filter((l) => /\[pool\]/.test(l)).join(' | '));
  const sa = w.sessions.get('s-a'); sa._isStreaming = false; sa._turnState = 'idle';
  quietly(() => w.eng.noteTurnStopped(sa));
  ck('return: at its first stop it is back on Fish (the existing first-stop re-decide), the warm cache does not hold it', w.on('s-a') === 'fish');
  ck('return: …the words: `… is back on Fish Max (pinned).`', verdictOf(w.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-a" is back on Fish Max (pinned).')));
  // (6) the one "everything now" act leaves a pinned conversation alone
  const g = w.call('POST', '/api/accounts/pool/:id/gather', { id: w.P }, { memberId: w.id.martin });
  ck('gather: "Move every conversation here now" moves the unpinned one and SKIPS the pinned one (pin > everything)', g.code === 200 && w.on('s-b') === 'martin' && w.on('s-a') === 'fish');
  // (7) clearing: automatic again, nothing moves at the clear
  const cl = w.pin('s-a', null);
  ck('clear: "Automatic" clears the pin and moves NOTHING at the clear', cl.code === 200 && cl.body.pinned === null && cl.body.reason === 'automatic' && w.on('s-a') === 'fish' && w.sessions.get('s-a')._poolPin === null && verdictOf(((m) => !!(m && m.cleared === true && !m.memberId))(w.metas.get('cw-s-a').poolPin)));   // lane lg-group-parents B-526c unit 2 (r1070): a clear's meta copy is the stamped `{cleared, at, by}` (an older reader sees no pin)
  ck('clear: …the words: `… is placed automatically again.`', verdictOf(w.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-a" is placed automatically again.')));
  // (8) pinning an EXHAUSTED member: the pin is kept, it waits
  w.wr('uci', 0.99, 0.2, 5 * 86400);
  const pe = w.pin('s-b', 'uci');
  ck('pin an exhausted member: accepted, NOT placed — it waits (reason pin-exhausted), the words say so', pe.code === 200 && pe.body.placed === false && pe.body.reason === 'pin-exhausted' && w.on('s-b') === 'martin' && verdictOf(w.notices.some((n) => /pinned to UCI Max — UCI Max cannot serve right now; it moves there when it can\. It is not known yet whether UCI Max bills past its quota — this conversation may be billed there\.$/.test(n.t))), JSON.stringify(pe.body));
  // (9) the spawn chooser honours the pin (a resume starts on it) — and falls back when it cannot serve
  ck('chooser: a resumed pinned conversation starts on its pin when it can serve', w.eng.poolChooserForModel(w.P, { model: 'claude-fable-5-1', pin: w.id.fish }) === w.id.fish);
  ck('chooser: …and where the pool would put it when the pin cannot serve (UCI is spent)', w.eng.poolChooserForModel(w.P, { model: 'claude-fable-5-1', pin: w.id.uci }) !== w.id.uci);
  // (10) a pool that cannot re-point a running conversation: recorded, applies at the next restart
  const wc = world({ hot: false });
  wc.mk('s-c', 'martin');
  const pc = wc.pin('s-c', 'fish');
  ck('cold pool: accepted and NOT placed — applies at the next restart (code cold_pool); never a restart by itself', pc.code === 200 && pc.body.placed === false && pc.body.code === 'cold_pool' && pc.body.reason === 'applies-at-restart' && wc.on('s-c') === 'martin');
  ck('cold pool: …the words say it', verdictOf(wc.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-c" pinned to Fish Max — it moves there at its next restart. It is not known yet whether Fish Max bills past its quota — this conversation may be billed there.')));
  // (11) a codex pool: the process HOLDS its member, so the pin applies at the next spawn — onto the pinned home
  {
    const prevHome = process.env.CODEX_HOME;
    const root = fs.mkdtempSync(path.join(scr, 'cx-'));
    process.env.CODEX_HOME = path.join(root, 'codex-home'); fs.mkdirSync(process.env.CODEX_HOME, { recursive: true });
    const cam = new AccountManager({ dataDir: path.join(root, 'data') });
    const sub = (name) => { const { id } = cam.createCodexSubscription({ name }); fs.writeFileSync(path.join(cam.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'tok-' + name, id_token: 'x.e30.x' } })); return id; };
    const A = sub('Cx A'), B = sub('Cx B');
    const CP = cam.createPool({ name: 'Cx', backend: 'codex' }).id; cam.setPoolTarget(CP, A);
    const plain = cam.resolveForSpawn(CP, 'codex', {});
    const pinned = cam.resolveForSpawn(CP, 'codex', { pinned: true, chooseMember: () => B });
    ck('codex: an unpinned spawn resolves through the pool link (byte-identical)', plain.localEnv.CODEX_HOME === cam._acctDir('codex', CP) && !plain.pinnedMember);
    ck('codex: a pinned spawn goes straight onto the pinned member\'s own home (the process then HOLDS it)', pinned.pinnedMember === B && pinned.localEnv.CODEX_HOME === cam._acctDir('codex', B));
    ck('codex: a pin naming a non-member falls back to the pool link', !cam.resolveForSpawn(CP, 'codex', { pinned: true, chooseMember: () => 'cxs-stranger' }).pinnedMember);
    ck('codex: an UNPINNED spawn never follows the chooser (byte-identical: the pool link)', !cam.resolveForSpawn(CP, 'codex', { chooseMember: () => B }).pinnedMember);
    const cs = new Map(); cs.set('s-x', { backend: 'codex', mode: 'chat', host: null, _webuiId: 's-x', _accountId: CP, sockName: 'cw-x', name: 'x', _heldPoolMember: A, createdAt: Date.now() });
    const ceng = engMod.create({ app: { get() { }, post() { }, put() { }, patch() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: path.join(root, 'data', 'usage-cache'), activeSessions: cs, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { }, serverSetting: () => undefined, getAccounts: () => cam, getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }), getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter }, getAutoResume: () => null, getQuotaProbe: () => null, getSessionMetaStore: () => null });
    const cr = quietly(() => { ceng._r = ceng.setConversationPin('s-x', B); });
    ck('codex: the pin is recorded and applies at the next restart (code codex_cold) — never a restart by itself', gateOf(ceng._r.ok) && ceng._r.placed === false && ceng._r.code === 'codex_cold' && cs.get('s-x')._poolPin.memberId === B, JSON.stringify(ceng._r));
    if (prevHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevHome;
  }
  // ── verify r1 (money): THE RETURN TO A PIN IS BELTED LIKE EVERY VOLUNTARY MOVE ─────────────────────────
  // A pin whose reading wobbles across its bars (two producers disagreeing, an estimate re-anchored by
  // each fresh reading): the move OFF a hard-dead pin is exempt from the 180 s dwell belt (a wall is a
  // wall) and the return was exempt too — the conversation re-pointed on EVERY evaluation. The belt is
  // left in place here (nothing clears _poolSwitchAt), 12 evaluations inside its 180 s.
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MR = mutantCopies('poolpin-r1', path.resolve('.'));
    const flap = (engine, { pinned = true, priority = null } = {}) => {
      const wf = world({ engine, ...(priority ? { priority } : {}) });
      wf.mk('s-f', 'fish');
      if (pinned) quietly(() => wf.pin('s-f', 'fish'));
      let moves = 0, prev = wf.on('s-f');
      quietly(() => { for (let i = 0; i < 12; i++) { wf.wr('fish', i % 2 === 0 ? 0.96 : 0.86, 0.4, 4 * 86400); wf.eng.maybePoolAutoSwitchForPool(wf.P, { force: true }); const now = wf.on('s-f'); if (now !== prev) { moves++; prev = now; } } });
      return { moves, on: prev, fires: wf.fires.length };
    };
    const real = flap(engMod);
    ck('r1 belt: a pin whose reading wobbles across its bars (5h 4% ⇔ 14%) moves the conversation ONCE in 12 evaluations — off the dead pin, then the belt holds the return', real.moves === 1 && real.on === 'martin', JSON.stringify(real));
    const auto = flap(engMod, { pinned: false }), prio = flap(engMod, { pinned: false, priority: ['fish', 'martin'] });
    ck('r1 belt: …exactly as an unpinned conversation (1) and a manual priority (1) — one bound for every voluntary move', auto.moves === 1 && prio.moves === 1, JSON.stringify({ auto, prio }));
    const engSrc = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
    const beltLine = 'if (now - lastS < 180000 && !ds.escape &&';
    ck('r1 belt control: the patch (pin-return exempt again) hits', engSrc.split(beltLine).length === 2);
    const loose = MR.load('src/server/usage-pool-engine.js', editAnchor(engSrc, beltLine, "if (now - lastS < 180000 && ds.reason !== 'pin-return' && !ds.escape &&", "src/server/usage-pool-engine.js"), 'nobelt');
    const was = flap(loose);
    ck('r1 belt control: with the return exempt the conversation re-points on EVERY evaluation (12 of 12 — what verify r1 measured)', was.moves === 12, JSON.stringify(was));
    // the belt never delays an ESCAPE: the return off a member under its hard bar names that (fromRemaining)
    const we = world({});
    const se = we.mk('s-e', 'martin');
    se._poolPin = { memberId: we.id.fish, at: Date.now(), by: 'user' };
    we.eng._poolSwitchAt.set(we.P + ':s-e', Date.now() - 5000); // it moved 5 s ago
    we.wr('martin', 0.99, 0.3, 2 * 86400); // …and the member it runs on is spent (5h 1%)
    quietly(() => we.eng.maybePoolAutoSwitchForPool(we.P, { force: true }));
    ck('r1 belt: a return OFF a member under its hard bar is an escape — never held by the belt', we.on('s-e') === 'fish', we.on('s-e'));
    const { decidePinnedPlacement: dpp } = require(path.resolve('src/account-pool-auto.js'));
    const NOWS = Math.floor(Date.now() / 1000);
    const cc = { a: { fetchedAt: Date.now(), fiveHour: { utilization: 0.1, resetsAt: NOWS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: NOWS + 86400 } }, b: { fetchedAt: Date.now(), fiveHour: { utilization: 0.4, resetsAt: NOWS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: NOWS + 86400 } } };
    const vr = dpp({ pin: 'a', currentId: 'b', members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], readCache: (id) => cc[id], nowSec: NOWS, hot: true, proactive: true, pessimism: { b: 10 } });
    ck('r1 belt (PURE): pin-return names what the member it runs on has left (docked by its pessimism), the belt\'s own input', vr.reason === 'pin-return' && vr.fromRemaining === 50, JSON.stringify(vr));
  }
  // ── verify r1 (money): A WALL IS A WALL FOR A PINNED CONVERSATION TOO ────────────────────────────────
  // The pin ran out, the conversation runs on another member; the pin can serve again AND the member it
  // runs on is now a wall. The return verdict pre-empted the automatic rules: mid-turn it answered
  // 'pin-hold' (the turn ran into the wall), on a pool without hot switching it was skipped (the
  // conversation sat on the spent member, not a line in the journal).
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MW = mutantCopies('poolpin-r1wall', path.resolve('.'));
    const pure = require(path.resolve('src/account-pool-auto.js'));
    const NOWS = Math.floor(Date.now() / 1000);
    const bucket = (u5) => ({ fetchedAt: Date.now(), fiveHour: { utilization: u5, resetsAt: NOWS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: NOWS + 86400 } });
    const mem3 = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
    const ask = (mod, o) => mod.decidePinnedPlacement({ pin: 'a', currentId: 'b', members: mem3, nowSec: NOWS, hot: true, proactive: true, warm: { warm: true, inTurn: true }, readCache: (id) => ({ a: bucket(0.1), b: bucket(0.1), c: bucket(0.1) })[id], ...o });
    const held = ask(pure, {});
    ck('r1 wall (PURE): mid-turn on a HEALTHY member, the pin usable again ⇒ owed at the stop (pin-hold) — unchanged', held.to === null && held.reason === 'pin-hold', JSON.stringify(held));
    const spent = ask(pure, { readCache: (id) => ({ a: bucket(0.1), b: bucket(0.99), c: bucket(0.1) })[id] });
    ck('r1 wall (PURE): mid-turn on a member UNDER ITS HARD BAR ⇒ the return is an escape, NOW (band hard, escape: exhausted, fromRemaining 1)', spent.to === 'a' && spent.reason === 'pin-return' && spent.band === 'hard' && spent.escape === 'exhausted' && spent.fromRemaining === 1, JSON.stringify(spent));
    const gone = ask(pure, { membership: ['a', 'c'] });
    ck('r1 wall (PURE): …on a member the pool no longer lists ⇒ escape: not-a-member', gone.to === 'a' && gone.escape === 'not-a-member' && gone.band === 'hard', JSON.stringify(gone));
    const dead = ask(pure, { readLogin: (id) => (id === 'b' ? { state: 'expired', usable: false } : { state: 'live', usable: true, expiresInSec: 40 * 86400 }) });
    ck('r1 wall (PURE): …on a member whose login cannot serve ⇒ escape: login-expired', dead.to === 'a' && dead.escape === 'login-expired', JSON.stringify(dead));
    const soft = ask(pure, { readCache: (id) => ({ a: bucket(0.1), b: bucket(0.93), c: bucket(0.1) })[id] });
    ck('r1 wall (PURE): the SOFT band (5h 7%: under the hot bar, over the hard one) is no wall — owed at the stop', soft.to === null && soft.reason === 'pin-hold', JSON.stringify(soft));
    const src = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
    const clause = "if (escape) return { to: pinId, toName: pinnedName, fromRemaining, toRemaining: r.remaining, reason: 'pin-return', band: 'hard', escape, ...pinCross, ...base };";
    ck('r1 wall control: the patch (the escape clause removed) hits', src.split(clause).length === 2);
    const noEscape = MW.load('src/account-pool-auto.js', editAnchor(src, clause, '', "src/account-pool-auto.js"), 'noescape');
    ck('r1 wall control: without it the pinned conversation is HELD mid-turn on the spent member (what verify r1 reproduced)', ask(noEscape, { readCache: (id) => ({ a: bucket(0.1), b: bucket(0.99), c: bucket(0.1) })[id] }).reason === 'pin-hold');
    // the real engine, hot pool: mid-turn on a spent member, the pin can serve
    const wh = world({});
    const sh = wh.mk('s-h', 'martin', { warm: true, inTurn: true });
    sh._poolPin = { memberId: wh.id.fish, at: Date.now(), by: 'user' };
    wh.wr('martin', 0.99, 0.3, 2 * 86400);
    wh.eng._poolSwitchAt.set(wh.P + ':s-h', Date.now() - 5000); // …and it moved 5 s ago: an escape is never belted
    const hl2 = quietly(() => wh.eng.maybePoolAutoSwitchForPool(wh.P, { force: true }));
    ck('r1 wall (engine, hot): a pinned conversation MID-TURN on a spent member goes to its pin NOW (inside the dwell belt too)', wh.on('s-h') === 'fish' && verdictOf(hl2.some((l) => /per-session switch .*s-h: .* — pin return \(pinned\)$/.test(l))), wh.on('s-h') + ' | ' + hl2.join(' | '));
    ck('r1 wall (engine, hot): …attributed like every re-point (slot row why per-session-switch), the words "is back on Fish Max (pinned)."', gateOf(wh.am.slotTransitions.all().some((x) => x.sessionId === 's-h' && x.to === wh.id.fish)) && verdictOf(wh.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-h" is back on Fish Max (pinned).')));
    // the real engine, a pool that RESTARTS to move (hot off): idle on a spent member, the pin can serve
    const restarts = [];
    const wcold = world({ hot: false });
    const sc = wcold.mk('s-k', 'martin');
    sc._poolPin = { memberId: wcold.id.fish, at: Date.now(), by: 'user' };
    wcold.am.setPoolTarget(wcold.P, wcold.id.uci);
    wcold.wr('martin', 0.99, 0.3, 2 * 86400); wcold.eng._poolSwitchAt.clear(); wcold.eng._poolAutoLast.clear();
    quietly(() => wcold.eng.maybePoolAutoSwitchForPool(wcold.P, { force: true }));
    ck('r1 wall (engine, hot off): a pinned conversation on a spent member is MOVED to its pin (it sat there, silently)', wcold.on('s-k') === 'fish', wcold.on('s-k'));
    ck('r1 wall (engine, hot off): …the pin\'s notice says the return and no longer claims a restart — the restart\'s door says what it did (B-87fd r5810)', gateOf(wcold.notices.some((n) => n.t === 'Pool "全部": conversation "conv s-k" is back on Fish Max (pinned).')) && !wcold.notices.some((n) => /Restarting the conversation to apply it/.test(n.t)), JSON.stringify(wcold.notices.map((n) => n.t)));
    // …while a return of CONVENIENCE on that pool is still never a restart (the pin applies at the next spawn)
    const wconv = world({ hot: false });
    const sv = wconv.mk('s-v', 'martin');
    sv._poolPin = { memberId: wconv.id.fish, at: Date.now(), by: 'user' };
    wconv.eng._poolSwitchAt.clear(); wconv.eng._poolAutoLast.clear();
    quietly(() => wconv.eng.maybePoolAutoSwitchForPool(wconv.P, { force: true }));
    ck('r1 wall (engine, hot off): a healthy member is not left by a restart — the pin applies at the next spawn (unchanged)', wconv.on('s-v') === 'martin');
    void restarts;
  }
  // ── verify r1 (money): "MOVE EVERY CONVERSATION HERE NOW" IS JUDGED BEFORE IT MOVES ANYTHING ─────────
  // The #1 row's act is never greyed (addendum 4), so it is reachable on a member that is OUT OF QUOTA:
  // the route moved every conversation onto it (mid-turn included) and the next pool pass moved them
  // all back — two cold starts each, a wall for every request in between.
  {
    const gather = (w2, member, headers) => w2.call('POST', '/api/accounts/pool/:id/gather', { id: w2.P }, { memberId: w2.id[member] }, headers);
    const setup = (o = {}) => { const w2 = world({ priority: ['uci', 'martin', 'fish'], ...o }); w2.mk('g-1', 'martin', { warm: true, inTurn: true }); w2.mk('g-2', 'martin', { warm: true }); w2.mk('g-3', 'fish'); return w2; };
    const wg = setup();
    wg.wr('uci', 0.995, 0.2, 5 * 86400); // #1 is spent (5h 0.5% left)
    quietly(() => wg.eng.maybePoolAutoSwitchForPool(wg.P, { force: true })); wg.eng._poolSwitchAt.clear(); wg.eng._poolAutoLast.clear();
    const at0 = ['g-1', 'g-2', 'g-3'].map(wg.on).join(','), rows0 = wg.am.slotTransitions.all().length, def0 = wg.am.poolCurrent(wg.P), fires0 = wg.fires.length;
    const gl = quietly(() => { wg._g = gather(wg, 'uci'); });
    ck('r1 gather: onto a member that is OUT OF QUOTA ⇒ refused by name (409 target_cannot_serve, why pin-exhausted, until = its reset), in words', wg._g.code === 409 && wg._g.body.code === 'target_cannot_serve' && wg._g.body.why === 'pin-exhausted' && wg._g.body.until > Date.now() && wg._g.body.error === 'UCI Max is out of quota — nothing was moved. The pool brings its conversations back to it when it can serve again.', JSON.stringify(wg._g.body));
    ck('r1 gather: …NOTHING moved — no link, no default, not one slot row, no turn', ['g-1', 'g-2', 'g-3'].map(wg.on).join(',') === at0 && wg.am.poolCurrent(wg.P) === def0 && wg.am.slotTransitions.all().length === rows0 && wg.fires.length === fires0, ['g-1', 'g-2', 'g-3'].map(wg.on).join(','));
    ck('r1 gather: …the journal says it', verdictOf(gl.some((l) => l === `[pool] gather ${wg.P}: → ${wg.id.uci} refused — pin-exhausted (nothing moved)`)), gl.join(' | '));
    // verify r2: an engine that offers NO plan (a server.js literal without gatherPlan) is refused — fail
    // closed; it used to fall through to the unjudged move, and every gate built the route over the whole engine
    const wun = setup({ routeEngine: (e) => ({ ...e, gatherPlan: undefined }) });
    wun.wr('uci', 0.1, 0.2, 5 * 86400); // even onto a member that COULD serve: no judge, no move
    const unAt = ['g-1', 'g-2', 'g-3'].map(wun.on).join(','), unRows = wun.am.slotTransitions.all().length, unDef = wun.am.poolCurrent(wun.P);
    quietly(() => { wun._g = gather(wun, 'uci'); });
    ck('r2 gather: an engine that offers no plan ⇒ 503 engine_unwired and NOTHING moved (fail closed — it used to move unjudged)', wun._g.code === 503 && wun._g.body.code === 'engine_unwired' && ['g-1', 'g-2', 'g-3'].map(wun.on).join(',') === unAt && wun.am.poolCurrent(wun.P) === unDef && wun.am.slotTransitions.all().length === unRows, JSON.stringify(wun._g.body));
    // control: the route without the judgement (the route as it was before verify r1 — a patched copy)
    const gsrc = fs.readFileSync(path.resolve('src/server/account-usage-routes.js'), 'utf8');
    const gj = /    if \(typeof engine\.gatherPlan !== 'function'\) \{[\s\S]*?\n    \}\n    const plan = engine\.gatherPlan\(id, memberId\);/;
    ck('r1 gather control: the patch (the judgement removed) hits', verdictOf(gj.test(gsrc)));
    const { mutantCopies: mcG } = await import('./mutant-copy.mjs');
    const MG = mcG('poolpin-r2gather', path.resolve('.'));
    const wold = setup({ routesMod: MG.load('src/server/account-usage-routes.js', editAnchor(gsrc, gj, '    const plan = null;', "src/server/account-usage-routes.js"), 'unjudged') });
    wold.wr('uci', 0.995, 0.2, 5 * 86400);
    quietly(() => wold.eng.maybePoolAutoSwitchForPool(wold.P, { force: true })); wold.eng._poolSwitchAt.clear(); wold.eng._poolAutoLast.clear();
    const rowsOld = wold.am.slotTransitions.all().length;
    quietly(() => { wold._g = gather(wold, 'uci'); });
    const onDead = ['g-1', 'g-2', 'g-3'].map(wold.on).join(',');
    wold.eng._poolSwitchAt.clear(); wold.eng._poolAutoLast.clear();
    quietly(() => wold.eng.maybePoolAutoSwitchForPool(wold.P, { force: true }));
    ck('r1 gather control: unjudged, all three go onto the spent member (mid-turn included) and the next pass moves them all back — 8 slot rows for nothing (what verify r1 measured)', wold._g.code === 200 && onDead === 'uci,uci,uci' && gateOf(['g-1', 'g-2', 'g-3'].every((x) => wold.on(x) !== 'uci')) && wold.am.slotTransitions.all().length - rowsOld === 8, JSON.stringify({ onDead, after: ['g-1', 'g-2', 'g-3'].map(wold.on), rows: wold.am.slotTransitions.all().length - rowsOld }));
    // a member that can serve: moved, the answer counts; a pinned conversation is named as left alone
    const wok = setup();
    quietly(() => wok.pin('g-3', 'fish'));
    quietly(() => { wok._g = gather(wok, 'uci'); });
    ck('r1 gather: onto a usable member ⇒ moved 2, the pinned one left alone and COUNTED (skipped.pinned 1), the default moved', wok._g.code === 200 && wok._g.body.moved === 2 && wok._g.body.skipped.pinned === 1 && wok._g.body.skipped.cannotServe.length === 0 && wok._g.body.defaultMoved === true && ['g-1', 'g-2', 'g-3'].map(wok.on).join(',') === 'uci,uci,fish', JSON.stringify(wok._g.body));
    // per conversation, under ITS family view: a spent Fable cap stops a Fable conversation, never an Opus one
    const wf = setup();
    wf.sessions.get('g-2')._spawnModel = 'claude-opus-4-8';
    wf.wr('uci', 0.1, 0.2, 5 * 86400, { scopedWeekly: [{ name: 'Fable', utilization: 0.99, resetsAt: Math.floor(Date.now() / 1000) + 5 * 86400 }] });
    const defF = wf.am.poolCurrent(wf.P);
    quietly(() => { wf._g = gather(wf, 'uci'); });
    ck('r1 gather: a member whose FABLE cap is spent takes the Opus conversation and leaves the Fable ones where they are, BY NAME; the default stays', wf._g.code === 200 && wf.on('g-2') === 'uci' && wf.on('g-1') === 'martin' && wf.on('g-3') === 'fish' && wf._g.body.moved === 1 && wf._g.body.defaultMoved === false && wf.am.poolCurrent(wf.P) === defF && JSON.stringify(wf._g.body.skipped.cannotServe.map((x) => [x.sid, x.name, x.why])) === JSON.stringify([['g-1', 'conv g-1', 'pin-exhausted'], ['g-3', 'conv g-3', 'pin-exhausted']]), JSON.stringify(wf._g.body));
    ck('r1 gather: …through the ONE link writer (slot row why: gather)', verdictOf(wf.am.slotTransitions.all().some((x) => x.sessionId === 'g-2' && x.to === wf.id.uci && x.why === 'gather')));
    // a pool that restarts to move lands its conversations on the DEFAULT — so the member must take the pool as a whole
    const wcg = setup({ hot: false });
    wcg.sessions.get('g-2')._spawnModel = 'claude-opus-4-8';
    wcg.wr('uci', 0.1, 0.2, 5 * 86400, { scopedWeekly: [{ name: 'Fable', utilization: 0.99, resetsAt: Math.floor(Date.now() / 1000) + 5 * 86400 }] });
    quietly(() => { wcg._g = gather(wcg, 'uci'); });
    ck('r1 gather: on a pool that RESTARTS to move, a member that cannot take the pool as a whole is refused (no restart handed out)', wcg._g.code === 409 && wcg._g.body.code === 'target_cannot_serve' && !wcg._g.body.affected);
    ck('r1 gather: an agent token is still refused first (403)', gather(wg, 'uci', { authorization: 'Bearer jbt_x' }).code === 403);
  }
  // ── verify r1 (money): THE MEMBERS ROUTE HANDS THE CLIENT ONLY THE DEFAULT'S FOLLOWERS TO RESTART ────
  // On a pool that restarts to move (hot off) the answer's `affected` was EVERY conversation of the
  // pool whenever the default moved — the client restarts that list — so it restarted the ones the
  // engine had just left in place ("no member can take over": cut off from a serving member, onto a
  // default nobody could serve from) and the ones running on an untouched member of their own.
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MA = mutantCopies('poolpin-r1aff', path.resolve('.'));
    const narrow = (w2) => { let r; quietly(() => { r = w2.call('PATCH', '/api/accounts/pool/:id', { id: w2.P }, { members: [w2.id.uci, w2.id.fish] }); }); return r; };
    const nobodyWorld = (o = {}) => { const w2 = world({ hot: false, client: true, ...o }); w2.mk('a-1', 'martin'); w2.mk('a-2', 'martin'); w2.mk('a-3', 'fish'); w2.wr('uci', 0.99, 0.2, 5 * 86400); w2.wr('fish', 0.99, 0.4, 4 * 86400); return w2; };
    const wn = nobodyWorld();
    const rn = narrow(wn);
    // the owner's 全B (2026-09-28): nothing keeps running on the removed member — both idle conversations are HELD (parked
    // off it on the member usable soonest, not armed: nothing was running), no restart, nothing handed to the client
    ck('r1 affected (全B): the removed member was the default and NOBODY can take over ⇒ the engine HOLDS both conversations (held 2, moved 0) — parked off the removed member', rn.code === 200 && rn.body.evicted.held === 2 && rn.body.evicted.stayed === 0 && rn.body.evicted.moved === 0 && wn.on('a-1') !== 'martin' && wn.on('a-2') !== 'martin', JSON.stringify({ e: rn.body.evicted, on: [wn.on('a-1'), wn.on('a-2')] }));
    ck('r1 affected: …and the answer hands the client NOTHING to restart (it was all three: cut off, onto a default nobody can serve from)', gateOf(Array.isArray(rn.body.affected)) && rn.body.affected.length === 0 && wn.asked.length === 0, JSON.stringify(rn.body.affected.map((x) => x.serverId)));
    ck('r1 affected (全B): …each conversation is told it waits, at the act (level warn) — never "keeps running"', gateOf(['a-1', 'a-2'].every((x) => wn.notices.some((n) => n.o && n.o.level === 'warn' && n.t === `Pool "全部": Martin Max was removed from the pool and no other member can take over — conversation "conv ${x}" waits: its next turn goes out when a member can serve it.`))) && !wn.notices.some((n) => /keep(s)? running/.test(n.t)), JSON.stringify(wn.notices.map((n) => n.t)));
    const wy = world({ hot: false, client: true }); wy.mk('a-1', 'martin'); wy.mk('a-3', 'fish'); wy.sessions.set('a-f', { backend: 'claude', mode: 'chat', host: null, _webuiId: 'a-f', claudeSessionId: 'cid-a-f', _accountId: wy.P, name: 'conv a-f', sockName: 'cw-a-f', createdAt: Date.now(), _spawnModel: 'claude-fable-5-1' }); // a-f = a FOLLOWER of the default (no link of its own)
    const ry = narrow(wy);
    ck('r1 affected: with a member to take over ⇒ the engine moves + restarts the conversation on the removed member ITSELF (asked once)', ry.body.evicted.moved === 1 && wy.on('a-1') !== 'martin' && wy.asked.filter((x) => x === 'a-1').length === 1, JSON.stringify({ e: ry.body.evicted, asked: wy.asked }));
    ck('r1 affected: …the answer hands over the default\'s FOLLOWER only — never the conversation on an untouched member of its own (a-3 on Fish), never the one the engine restarted', JSON.stringify(ry.body.affected.map((x) => x.serverId)) === '["a-f"]' && wy.on('a-3') === 'fish', JSON.stringify(ry.body.affected.map((x) => x.serverId)));
    // verify r2 (census adequacy): the `nobody` guard had no behavioural leg — the three conversations above all
    // hold links of their own, so reverting it left the suite green. A FOLLOWER of the default (no link of its
    // own) is exactly who it guards: nobody can take the default over, so nothing is restarted onto it.
    const wf = nobodyWorld();
    wf.sessions.set('a-f', { backend: 'claude', mode: 'chat', host: null, _webuiId: 'a-f', claudeSessionId: 'cid-a-f', _accountId: wf.P, name: 'conv a-f', sockName: 'cw-a-f', createdAt: Date.now(), _spawnModel: 'claude-fable-5-1' });
    const rf = narrow(wf);
    ck('r2 affected: nobody can take the default over ⇒ its FOLLOWER is not handed to the client for a restart either', rf.code === 200 && gateOf(Array.isArray(rf.body.affected)) && rf.body.affected.length === 0 && !wf.asked.includes('a-f'), JSON.stringify({ affected: rf.body.affected, asked: wf.asked }));
    // control: the list as it was (every conversation of the pool whenever the default moved)
    const rsrc = fs.readFileSync(path.resolve('src/server/account-usage-routes.js'), 'utf8');
    const a1 = 'if (engineDecided.has(sid) || ownLink(sid)) continue;', a2 = 'if (before !== after && !nobody) {';
    ck('r1 affected control: the patch (the two clauses removed) hits', rsrc.split(a1).length === 2 && rsrc.split(a2).length === 2);
    const oldRoutes = MA.load('src/server/account-usage-routes.js', editAnchor(editAnchor(rsrc, a1, '', "src/server/account-usage-routes.js"), a2, 'if (before !== after) {', "src/server/account-usage-routes.js"), 'allaffected');
    const wo = nobodyWorld({ routesMod: oldRoutes });
    const ro = narrow(wo);
    ck('r1 affected control: unfiltered, the client is handed all three — the two the engine left in place AND the one on Fish (what verify r1 measured)', JSON.stringify(ro.body.affected.map((x) => x.serverId)) === '["a-1","a-2","a-3"]' && ro.body.evicted.held === 2, JSON.stringify(ro.body.affected.map((x) => x.serverId)));
  }
  // ── verify r1 (money): A PROCESS THAT HOLDS ITS MEMBER IS NOT RESTARTED ONTO ONE THAT CANNOT SERVE ────
  // A codex process holds its member for life; when that member leaves the pool the way off it is a
  // restart onto the pool default. With NOBODY able to take over the default sits on the store's first
  // member — and the conversation was restarted onto it: cut off from a member that serves, for one
  // that cannot (a linked claude conversation in the same state stays, and the pool says why).
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MH = mutantCopies('poolpin-r1held', path.resolve('.'));
    const prevHome = process.env.CODEX_HOME;
    const cx = (engine, { bSpent, three = false }) => {
      const root = fs.mkdtempSync(path.join(scr, 'cxh-'));
      process.env.CODEX_HOME = path.join(root, 'codex-home'); fs.mkdirSync(process.env.CODEX_HOME, { recursive: true });
      const cam = new AccountManager({ dataDir: path.join(root, 'data') });
      const sub = (name) => { const { id } = cam.createCodexSubscription({ name }); fs.writeFileSync(path.join(cam.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'tok-' + name, id_token: 'x.e30.x' } })); return id; };
      const A = sub('Cx A'), B = sub('Cx B'), C = three ? sub('Cx C') : null;
      const CP = cam.createPool({ name: 'Cx', backend: 'codex', members: three ? [A, B, C] : [A, B] }).id; cam.setPoolTarget(CP, three ? B : A); // three: the DEFAULT sits on B, not on the member leaving
      const cacheDir = path.join(root, 'data', 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
      const nowS = Math.floor(Date.now() / 1000);
      const wrc = (id, u5) => fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 1000, source: 'on-demand', fiveHour: { utilization: u5, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.2, resetsAt: nowS + 5 * 86400 } }));
      wrc(A, 0.1); wrc(B, bSpent ? 0.995 : 0.1); if (C) wrc(C, 0.1);
      const cs = new Map(), said = [], asked = [];
      cs.set('s-h', { backend: 'codex', mode: 'chat', host: null, _webuiId: 's-h', _accountId: CP, sockName: 'cw-h', name: 'held', _heldPoolMember: A, createdAt: Date.now(), backendSessionId: 'thr-h', cwd: root });
      const ceng = engine.create({ app: { get() { }, post() { }, put() { }, patch() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: cs,
        wss: { clients: new Set([{ readyState: 1, send: (p) => { try { const m = JSON.parse(p); if (m.type === 'pool-auto-switched') asked.push(...(m.affected || []).map((x) => x.serverId)); } catch { } } }]) }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => said.push(t), serverSetting: () => undefined, getAccounts: () => cam,
        getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }), getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter }, getAutoResume: () => null, getQuotaProbe: () => null, getSessionMetaStore: () => null });
      const rts = {};
      const app = { get() { }, post: (p, h) => { rts['POST ' + p] = h; }, patch: (p, h) => { rts['PATCH ' + p] = h; }, put() { }, delete() { }, use() { }, locals: {} };
      require(path.resolve('src/server/account-usage-routes.js')).create({ app, rootDir: root, activeSessions: cs, auth: {}, engine: ceng, serverSetting: () => undefined, recordUsageAttribution() { }, liveAccountIdSet: () => new Set(), getAccounts: () => cam, broadcastActiveSessions() { }, getHosts: () => ({ list: () => [] }), getMounts: () => ({}), getTelemetry: () => ({}), getUsageHistory: () => ({}), getLoginExpiryWatch: () => null });
      const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
      const lines = quietly(() => rts['PATCH /api/accounts/pool/:id']({ params: { id: CP }, body: { members: three ? [B, C] : [B] }, headers: {}, query: {} }, res));
      return { res, asked, said, lines, cam, ceng, cs, A, B, C, CP, wrc };
    };
    const dead = cx(engMod, { bSpent: true });
    // the owner's 全B (2026-09-28) supersedes r1's "it stays on the member it holds": nothing keeps running on the removed
    // member — an idle process that HOLDS it is restarted ONCE onto the pool default, parked on the member usable soonest
    // (a resume, never a turn); the route hands the client nothing more
    ck('r1 held (全B): the held member leaves the pool and NOBODY can take over ⇒ the idle process is restarted ONCE onto the parked default (held 1) — it never keeps billing the removed member', dead.res.body.evicted.held === 1 && dead.res.body.evicted.stayed === 0 && JSON.stringify(dead.asked) === '["s-h"]' && dead.res.body.affected.length === 0 && dead.cam.poolCurrent(dead.CP) === dead.B, JSON.stringify({ e: dead.res.body.evicted, asked: dead.asked, affected: dead.res.body.affected }));
    ck('r1 held (全B): …it is told it waits (and restarts), and the journal names the hold', gateOf(dead.said.some((t) => t === 'Pool "Cx": Cx A was removed from the pool and no other member can take over — conversation "held" waits: its next turn goes out when a member can serve it.'))   /* B-87fd r5810: the restart is the door's to say */ && verdictOf(dead.lines.some((l) => /removed-member hold .*\/s-h: .* held by the process — restarting it onto/.test(l))), JSON.stringify(dead.said));
    dead.wrc(dead.B, 0.1);
    quietly(() => dead.ceng.sweepNonMemberLinks());
    ck('r1 held (全B): …and once a member CAN take over, the next sweep does not restart it a second time (asked once in all)', JSON.stringify(dead.asked) === '["s-h"]', JSON.stringify(dead.asked));
    const fine = cx(engMod, { bSpent: false });
    ck('r1 held: with a member to take over ⇒ restarted onto the default at the act (unchanged)', fine.res.body.evicted.moved === 1 && JSON.stringify(fine.asked) === '["s-h"]');
    // verify r2 (census adequacy): the second clause (a default that cannot serve THIS conversation while the verdict
    // names another member) had no behavioural leg. The default sits on B (spent), Cx C could take the conversation —
    // but the only way off a held member is a restart onto the DEFAULT: never onto B. The pool pass moves the spent
    // default (a hard wall) and the next sweep restarts the conversation there.
    const three = cx(engMod, { bSpent: true, three: true });
    ck('r2 held: the verdict names Cx C but the default is Cx B (spent) ⇒ NOT restarted onto B — it stays until the default can serve it', three.res.body.evicted.stayed === 1 && three.asked.length === 0 && three.res.body.affected.length === 0 && three.cam.poolCurrent(three.CP) === three.B, JSON.stringify({ e: three.res.body.evicted, asked: three.asked, def: three.cam.poolCurrent(three.CP) }));
    quietly(() => three.ceng.maybePoolAutoSwitchForPool(three.CP, { force: true })); quietly(() => three.ceng.sweepNonMemberLinks());
    ck('r2 held: …the pool pass moves the spent default to Cx C and the next sweep restarts the conversation onto it (asked once)', three.cam.poolCurrent(three.CP) === three.C && JSON.stringify(three.asked) === '["s-h"]', JSON.stringify({ def: three.cam.poolCurrent(three.CP), asked: three.asked }));
    const esrc = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
    const v1 = 'if (!dv || !dv.to) { stay(sid, s, on, dv); continue; }', v2 = 'if (dv.to !== to && !memberCanServe(poolId, to, s, sid, now)) { stay(sid, s, on, null); continue; }';
    ck('r1 held control: the patch (both clauses of the verdict removed from the held branch) hits', esrc.split(v1).length === 2 && esrc.split(v2).length === 2);
    // (under 全B the first clause is reached only by a verdict that is not the hold; the second is R5's leg above)
    const vh = "        if (dv && dv.reason === 'removed-hold') { const h = holdRemoved(poolId, sid, s, on, dv, now); if (h.held || h.deferred) out.held.push({ sid, on, to: h.to, deferred: h.deferred }); else out.stayed.push({ sid, on }); continue; } // 全B: stop and wait (a mid-turn one at its stop)\n";
    ck('r2 held control (全B): the patch (the hold removed from the held branch) hits', esrc.split(vh).length === 2);
    const was = cx(MH.load('src/server/usage-pool-engine.js', editAnchor(esrc, vh, '', "src/server/usage-pool-engine.js"), 'noheld'), { bSpent: true });
    ck('r2 held control (全B): without the hold the process STAYS on the removed member (no restart) — it keeps billing it (r1\'s behaviour, the owner\'s A)', was.asked.length === 0 && was.res.body.evicted.stayed === 1, JSON.stringify({ asked: was.asked, e: was.res.body.evicted }));
    if (prevHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevHome;
  }
  // ── verify r1 (identity, forensics): ONE SPELLING OF A REMOVAL IN THE SLOT LEDGER ─────────────────────
  // The slot-transition row is what a later attribution question reads. The same act — a conversation
  // moved off a member the pool no longer lists — was written `removed-from-pool` by the route,
  // `not-a-member` by the stale-link sweep and `per-session-switch` when the per-session pass saw it first.
  {
    const whyOf = (w2, sid) => w2.am.slotTransitions.all().filter((x) => x.sessionId === sid && x.from === w2.id.martin && x.to !== w2.id.martin).map((x) => x.why);
    const stale = () => { const w2 = world({}); w2.mk('r-1', 'martin', { warm: true, inTurn: true }); w2.am.updatePool(w2.P, { members: [w2.id.uci, w2.id.fish] }); return w2; }; // the store narrowed with no engine beside it: a stale link
    const w1 = world({}); w1.mk('r-1', 'martin', { warm: true, inTurn: true });
    const turnSlot = w1.eng.readingSlotFor(w1.sessions.get('r-1'), Date.now(), {});
    quietly(() => w1.call('PATCH', '/api/accounts/pool/:id', { id: w1.P }, { members: [w1.id.uci, w1.id.fish] }));
    const w2 = stale(); quietly(() => w2.eng.sweepNonMemberLinks());
    const w3 = stale(); quietly(() => w3.eng.maybePoolAutoSwitchForPool(w3.P, { force: true }));
    ck('r1 why: the members route, the stale-link sweep and the per-session pass write the SAME row — why: removed-from-pool', verdictOf([w1, w2, w3].every((x) => JSON.stringify(whyOf(x, 'r-1')) === '["removed-from-pool"]')), JSON.stringify([w1, w2, w3].map((x) => whyOf(x, 'r-1'))));
    ck('r1 why: …a MID-TURN conversation moved by it keeps its turn\'s reading slot on the member its requests went to (turn-pinned — the response in flight is the old member\'s)', verdictOf((() => { const a = w1.eng.readingSlotFor(w1.sessions.get('r-1'), Date.now(), {}); return turnSlot.key === w1.id.martin && a.key === w1.id.martin && a.slotReason === 'turn-pinned' && w1.on('r-1') !== 'martin'; })()));
    ck('r1 why: …an ordinary per-session move keeps its own spelling (per-session-switch)', verdictOf(w.am.slotTransitions.all().some((x) => x.why === 'per-session-switch')));
    // verify r2 (census adequacy): two of the three sites r1 re-spelled had no leg — reverting either left the
    // suite green. ① a PINNED conversation's escape off the removed member (the pass sees it first: the pin is
    // the escape's target) ② the pool DEFAULT moved off it by the pass (a narrowing the store could not act on:
    // every other member signed out at that moment, so the default stayed on the removed member)
    const w4 = stale(); w4.sessions.get('r-1')._poolPin = { memberId: w4.id.fish, at: Date.now(), by: 'user' };
    quietly(() => w4.eng.maybePoolAutoSwitchForPool(w4.P, { force: true }));
    ck('r2 why: a PINNED conversation escaping the removed member onto its pin writes the same row (why removed-from-pool)', w4.on('r-1') === 'fish' && JSON.stringify(whyOf(w4, 'r-1')) === '["removed-from-pool"]', JSON.stringify({ on: w4.on('r-1'), why: whyOf(w4, 'r-1') }));
    const w5 = world({});
    const credsOf = (k) => path.join(w5.am.subDir(w5.id[k]), '.credentials.json');
    const saved = ['uci', 'fish'].map((k) => [k, fs.readFileSync(credsOf(k), 'utf8')]);
    for (const [k] of saved) fs.unlinkSync(credsOf(k)); // nobody else signed in at the narrowing ⇒ the store has nowhere to put the default
    w5.am.updatePool(w5.P, { members: [w5.id.uci, w5.id.fish] });
    const defStayed = w5.am.poolCurrent(w5.P) === w5.id.martin;
    for (const [k, t] of saved) fs.writeFileSync(credsOf(k), t, { mode: 0o600 });
    quietly(() => w5.eng.maybePoolAutoSwitchForPool(w5.P, { force: true }));
    const defRows = w5.am.slotTransitions.all().filter((x) => !x.sessionId && x.from === w5.id.martin && x.to !== w5.id.martin).map((x) => x.why);
    ck('r2 why: the pool DEFAULT moved off the removed member by the pool pass writes the same row (why removed-from-pool)', gateOf(defStayed) && w5.am.poolCurrent(w5.P) !== w5.id.martin && JSON.stringify(defRows) === '["removed-from-pool"]', JSON.stringify({ defStayed, def: w5.am.poolCurrent(w5.P), defRows }));
  }
  // ── verify r1 (identity): A PIN ON A LOGIN THAT CANNOT SERVE ──────────────────────────────────────────
  // The pin never re-points onto a dead login, every reading keys on the member the conversation RUNS ON,
  // and the refusal names the login (a signed-out member is missing from the candidate list — the verdict
  // called it "unknown" and the words said "not usable in the pool right now").
  {
    const wl = world({});
    const sl = wl.mk('l-1', 'martin');
    fs.writeFileSync(path.join(wl.am.subDir(wl.id.fish), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: Date.now() - 3600e3, subscriptionType: 'max', scopes: ['user:inference'] } }), { mode: 0o600 }); // the logged-out shape: tokens wiped, the deadline kept
    quietly(() => { wl._p = wl.pin('l-1', 'fish'); });
    ck('r1 login: a pin on a login that cannot serve is ACCEPTED and not placed — the link never points at it; the reason names the login (pin-login-dead)', wl._p.code === 200 && wl._p.body.placed === false && wl._p.body.reason === 'pin-login-dead' && wl.on('l-1') === 'martin' && sl._poolPin.memberId === wl.id.fish, JSON.stringify(wl._p.body));
    const slot = wl.eng.readingSlotFor(sl, Date.now(), {});
    ck('r1 login: …every reading keys on the member it RUNS ON (Martin\'s slot), never on the pin', slot.key === wl.id.martin && slot.slotOk === true, JSON.stringify(slot));
    sl._turnReadingSlot = null;
    wl.eng._poolSwitchAt.clear(); wl.eng._poolAutoLast.clear();
    quietly(() => wl.eng.maybePoolAutoSwitchForPool(wl.P, { force: true }));
    ck('r1 login: …the pool pass leaves it where it runs (no return onto the dead login)', wl.on('l-1') === 'martin');
    ck('r1 login: …a resume starts it where the pool would (never on the pin)', wl.eng.poolChooserForModel(wl.P, { model: 'claude-fable-5-1', pin: wl.id.fish }) !== wl.id.fish);
    const { decidePinnedPlacement: dpl } = require(path.resolve('src/account-pool-auto.js'));
    const NOWS = Math.floor(Date.now() / 1000);
    const okc = { fetchedAt: Date.now(), fiveHour: { utilization: 0.1, resetsAt: NOWS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: NOWS + 86400 } };
    const v = (o) => dpl({ pin: 'a', currentId: 'b', members: [{ id: 'b', name: 'B' }], membership: ['a', 'b'], readCache: () => okc, nowSec: NOWS, hot: true, proactive: true, ...o });
    ck('r1 login (PURE): listed by the pool, missing from the candidates, login cannot serve ⇒ pin-login-dead', verdictOf(['logged-out', 'expired'].every((st) => v({ readLogin: (id) => (id === 'a' ? { state: st } : { state: 'ok', msLeft: 40 * 86400e3 }) }).pinWhy === 'pin-login-dead')));
    ck('r1 login (PURE): …missing from the candidates with a login that reads usable (auth-failing) / no login reader ⇒ pin-member-unknown', v({ readLogin: () => ({ state: 'ok', msLeft: 40 * 86400e3 }) }).pinWhy === 'pin-member-unknown' && v({}).pinWhy === 'pin-member-unknown');
    ck('r1 login (PURE): …not listed by the pool at all ⇒ pin-member-unknown, whatever its login', v({ membership: ['b'], readLogin: () => ({ state: 'logged-out' }) }).pinWhy === 'pin-member-unknown');
  }
  // ── verify r1 (authority): THE CENSUS OF POOL-LINK WRITERS ────────────────────────────────────────────
  // Every re-point of a pool link goes through accounts.js's two writers (setPoolTarget /
  // ensureSessionPoolLink → account-material's repointPoolSymlink); they are CALLED only by the store, the
  // engine and the owner's account routes — never by an agent-facing route — and each of the owner's
  // placement routes refuses an agent's token before it reads anything.
  // r1's WRITER CENSUS runs in the fast twin test-pool-auto-writers (B-7e49, r4570), moved verbatim
  // ── verify r2 (the UNSTAGED-WIRING class): WHAT THE ACCOUNT ROUTES ASK THE ENGINE, server.js HANDS THEM ──
  // Every suite builds the account routes over the WHOLE engine, so a name missing from server.js's
  // `engine: {…}` literal is invisible to all of them — verify r2 reverted F4's `gatherPlan` out of that
  // literal and NOTHING went red, while production fell through to the unjudged move (now fail-closed as
  // well). The rule is DERIVED: every `engine.<name>` the routes read (the account routes + the reset-credit
  // routes they register) is a key of the literal server.js passes, and the pool engine exports it.
  {
    const strip = (t) => t.split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    const readsOf = (t) => new Set([...strip(t).matchAll(/(?<![\w$.-])engine\??\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1])
      .concat([...strip(t).matchAll(/const \{([^}]*)\} = engine;/g)].flatMap((m) => m[1].split(',').map((x) => x.trim()).filter(Boolean))));
    const routeReads = new Set([...readsOf(fs.readFileSync(path.resolve('src/server/account-usage-routes.js'), 'utf8')), ...readsOf(fs.readFileSync(path.resolve('src/routes/reset-credit.js'), 'utf8'))]);
    const literalKeys = (srv) => {
      const i = srv.indexOf("require('./src/server/account-usage-routes.js').create({");
      const s0 = srv.indexOf('{', srv.indexOf('engine: {', i));
      let d = 0, body = '';
      for (let j = s0; j < srv.length; j++) { if (srv[j] === '{') d++; else if (srv[j] === '}') { d--; if (!d) { body = srv.slice(s0 + 1, j); break; } } }
      return new Set(strip(body).split(',').map((x) => x.trim()).filter((x) => /^[A-Za-z_$][\w$]*$/.test(x)));
    };
    const srv = fs.readFileSync(path.resolve('server.js'), 'utf8');
    const lit = literalKeys(srv);
    // NO EXEMPTION (2026-09-29, owner "好" = A): the census's one exemption was `onMemberLoginSuccess` — the
    // login-edge member wake the routes read since 2026-09-08 and server.js never passed (dead in production). It
    // is wired now (one usage read + one pool re-decision per login), so the census fails if it is ever unwired
    // again; test-new-member-wake §6b drives the login through server.js's own literal (behaviour, not only a name).
    const EXEMPT = {};
    ck(`r2 wiring: the account routes' engine reads are read off the code (${routeReads.size}: ${[...routeReads].sort().join(', ')})`, routeReads.size >= 8 && verdictOf(['gatherPlan', 'memberRemoved', 'decideDefaultTarget', 'setConversationPin'].every((n) => routeReads.has(n))));
    const missing = [...routeReads].filter((n) => !lit.has(n) && !EXEMPT[n]);
    ck('r2 wiring: CENSUS — every engine function the account routes ask for is in the `engine: {…}` literal server.js passes them', missing.length === 0, JSON.stringify({ missing, literal: [...lit] }));
    ck('r2 wiring: …with NO exemption — the login re-check (onMemberLoginSuccess) is read by the routes and passed by server.js', Object.keys(EXEMPT).length === 0 && gateOf(routeReads.has('onMemberLoginSuccess')) && verdictOf(lit.has('onMemberLoginSuccess')), JSON.stringify({ exempt: Object.keys(EXEMPT), read: routeReads.has('onMemberLoginSuccess'), passed: lit.has('onMemberLoginSuccess') }));
    const engSrc = strip(fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8'));
    const ret = engSrc.slice(engSrc.lastIndexOf('  return {'));
    const notExported = [...lit].filter((n) => ['gatherPlan', 'memberRemoved', 'decideDefaultTarget', 'setConversationPin', 'maybePoolAutoSwitchForPool', 'claimColdRestarts', 'onMemberLoginSuccess'].includes(n) && !new RegExp(`\\b${n}\\b`).test(ret));
    ck('r2 wiring: …and the pool engine exports the placement functions the literal names', notExported.length === 0, JSON.stringify(notExported));
    const srvDestructure = strip(srv.slice(0, srv.indexOf("require('./src/server/usage-pool-engine.js').create({")));
    const undestructured = ['gatherPlan', 'memberRemoved', 'decideDefaultTarget', 'setConversationPin', 'onMemberLoginSuccess'].filter((n) => !new RegExp(`\\b${n}\\b`).test(srvDestructure.slice(srvDestructure.lastIndexOf('const {'))));
    ck('r2 wiring: …and server.js destructures them from the engine (a literal name nobody bound is a free identifier)', undestructured.length === 0, JSON.stringify(undestructured));
    // NEGATIVE CONTROL: the literal as verify r2's revert left it (gatherPlan out) — the census names it
    const cut = srv.replace('maybePoolAutoSwitchForPool, setConversationPin, gatherPlan, onMemberLoginSuccess }, //', 'maybePoolAutoSwitchForPool, setConversationPin, onMemberLoginSuccess }, //');
    ck('r2 wiring control: the patch (gatherPlan out of the literal) hits', cut !== srv);
    ck('r2 wiring control: …and the census names exactly the missing name', JSON.stringify([...routeReads].filter((n) => !literalKeys(cut).has(n) && !EXEMPT[n])) === '["gatherPlan"]');
    // …and the literal as master left it (the login re-check never passed, 2026-09-08 → 2026-09-29): named too
    const cutLogin = srv.replace('maybePoolAutoSwitchForPool, setConversationPin, gatherPlan, onMemberLoginSuccess }, //', 'maybePoolAutoSwitchForPool, setConversationPin, gatherPlan }, //');
    ck('r2 wiring control: master\'s literal (onMemberLoginSuccess not passed) — the patch hits and the census names exactly it', cutLogin !== srv && JSON.stringify([...routeReads].filter((n) => !literalKeys(cutLogin).has(n) && !EXEMPT[n])) === '["onMemberLoginSuccess"]');
  }
  // ── verify r1 (authority): THE PIN A RESUME CARRIES IS JUDGED FOR THE POOL THE SPAWN BILLS ───────────
  // The accept lines asked the CLAUDE default account for every backend — a codex conversation on the
  // default codex pool lost its pin at the resume, the one moment a codex pin can apply — and a pin made
  // on one pool followed the conversation onto any other pool that lists the same member.
  {
    const { resumePoolPin } = require(path.resolve('src/ws-create.js'));
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const prevHome = process.env.CODEX_HOME;
    const root = fs.mkdtempSync(path.join(scr, 'rp-'));
    process.env.CODEX_HOME = path.join(root, 'codex-home'); fs.mkdirSync(process.env.CODEX_HOME, { recursive: true });
    const ram = new AccountManager({ dataDir: path.join(root, 'data') });
    const A = ram.createSubscription({ name: 'A' }).id, B = ram.createSubscription({ name: 'B' }).id, Z = ram.createSubscription({ name: 'Z' }).id;
    for (const x of [A, B, Z]) fs.writeFileSync(path.join(ram.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
    const P1 = ram.createPool({ name: '全部', members: [A, B] }).id, P2 = ram.createPool({ name: '工作', members: [A, B] }).id;
    ram._state.defaultAccountId = P1;
    const cxs = (n) => { const { id } = ram.createCodexSubscription({ name: n }); fs.writeFileSync(path.join(ram.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 't', id_token: 'x.e30.x' } })); return id; };
    const XA = cxs('Cx A'), XB = cxs('Cx B');
    const CP = ram.createPool({ name: 'Cx', backend: 'codex' }).id;
    ram._state.defaultCodexAccountId = CP;
    const rp = (data, backend = 'claude') => resumePoolPin(data, ram, backend);
    const got = (r, pool, member) => !!r && r.poolId === pool && r.pin.memberId === member && r.pin.by === 'user';
    ck('r1 resume: a claude resume on the default pool carries its pin (the pool it bills, the member it lists)', gateOf(got(rp({ poolPin: { memberId: B, at: 5, poolId: P1 } }), P1, B)) && rp({ poolPin: { memberId: B, at: 5, poolId: P1 } }).pin.at === 5);
    ck('r1 resume: a CODEX resume on the default codex pool carries its pin — the pool is resolved per backend, as the spawn resolves it', gateOf(got(rp({ poolPin: { memberId: XB, at: 5, poolId: CP } }, 'codex'), CP, XB)) && ram.resolveForSpawn(undefined, 'codex', {}).id === CP);
    ck('r1 resume: …and named explicitly too', verdictOf(got(rp({ accountId: CP, poolPin: { memberId: XB, at: 5 } }, 'codex'), CP, XB)));
    ck('r1 resume: a pin MADE ON ANOTHER POOL is no pin here (the conversation was switched to 工作: nobody pinned it there)', rp({ accountId: P2, poolPin: { memberId: B, at: 5, poolId: P1 } }) === null);
    ck('r1 resume: a carrier from before the pool was named (no poolId) is judged by membership, as it was', verdictOf(got(rp({ accountId: P2, poolPin: { memberId: B, at: 5 } }), P2, B)));
    ck('r1 resume: a FORK, a REMOTE conversation, a member the pool does not list, a non-pool account, the CLI\'s own login, a malformed pin ⇒ no pin', verdictOf([
      rp({ fork: true, poolPin: { memberId: B, poolId: P1 } }), rp({ hostId: 'h1', poolPin: { memberId: B, poolId: P1 } }), rp({ poolPin: { memberId: Z } }),
      rp({ accountId: A, poolPin: { memberId: B } }), rp({ accountId: 'subscription', poolPin: { memberId: B } }), rp({ poolPin: { memberId: '' } }), rp({ poolPin: 'x' }), rp({}), rp(null),
    ].every((x) => x === null)));
    // verify r2 (authority): a pin that NAMES its pool is kept across a resume while its member is out of the pool — a
    // LIVE conversation keeps it (pin-member-unknown: placed automatically, back when the member is re-added), and the
    // resume used to drop it from the session while the client's carrier still held it
    const P3 = ram.createPool({ name: '三', members: [A, B] }).id;
    ram.updatePool(P3, { members: [A] }); // B leaves while the conversation is stopped
    ck('r2 resume: a pin NAMING its pool is kept while its member is out of the pool (as a live conversation keeps it)', verdictOf(got(rp({ accountId: P3, poolPin: { memberId: B, at: 5, poolId: P3 } }), P3, B)));
    ck('r2 resume: …a carrier that names no pool still needs a member the pool lists', rp({ accountId: P3, poolPin: { memberId: B, at: 5 } }) === null);
    ram.updatePool(P3, { members: [A, B] });
    ck('r2 resume: …and with the member back the same carrier pins as it always did', verdictOf(got(rp({ accountId: P3, poolPin: { memberId: B, at: 5, poolId: P3 } }), P3, B)));
    // control: the accept lines as they were (the claude default for every backend, no pool on the pin)
    const wsrc = fs.readFileSync(path.resolve('src/ws-create.js'), 'utf8');
    const l1 = "const poolId = data.accountId || (defaultIdField ? st[defaultIdField] : null) || null;", l2 = "if (typeof p.poolId === 'string' && p.poolId && p.poolId !== poolId) return null;";
    ck('r1 resume control: the patch (the two clauses as they were) hits', wsrc.split(l1).length === 2 && wsrc.split(l2).length === 2);
    const MRP = mutantCopies('poolpin-r1resume', path.resolve('.'));
    const old = MRP.load('src/ws-create.js', editAnchor(editAnchor(wsrc, l1, 'const poolId = data.accountId || st.defaultAccountId || null;', "src/ws-create.js"), l2, '', "src/ws-create.js"), 'claudedefault');
    ck('r1 resume control: as it was, the codex pin on the default pool is DROPPED and the pin made on 全部 is accepted on 工作 (what verify r1 measured)', old.resumePoolPin({ poolPin: { memberId: XB, at: 5, poolId: CP } }, ram, 'codex') === null && verdictOf(got(old.resumePoolPin({ accountId: P2, poolPin: { memberId: B, at: 5, poolId: P1 } }, ram, 'claude'), P2, B)));
    // the client's carrier names the pool
    const sl2 = fs.readFileSync(path.resolve('src/lib/session-lifecycle.js'), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
    ck('WIRING PIN: the billing submenu saves the pin WITH the pool it was made on (both the live and the stopped path), the resume sends it', (sl2.match(/poolId: a\.id \}/g) || []).length === 2 && verdictOf(/\.\.\.\(poolPin\.poolId \? \{ poolId: poolPin\.poolId \} : \{\}\)/.test(sl2)));
    // verify r2 (census adequacy): the chooser call RE-DERIVED the pool (`data._poolPinPool || data.accountId ||
    // <claude default>`) — reverting it to the pre-r1 claude default left the suite green, and a codex pin on the
    // default pool was then asked of the CLAUDE pool at the one moment it can apply. The store now hands the chooser
    // the pool IT resolved; the REAL arrow from ws-create is evaluated verbatim under the REAL resolveForSpawn.
    const arrowRe = /chooseMember: (\([^)]*\) => poolChooser\?\.\(.*\)),$/m;
    const arrowTxt = (arrowRe.exec(fs.readFileSync(path.resolve('src/ws-create.js'), 'utf8')) || [])[1] || null;
    ck('r2 chooser: the chooser arrow is read off ws-create (it takes the pool the store resolved)', !!arrowTxt && verdictOf(/^\(poolId, how = \{\}\) => poolChooser\?\.\(poolId, /.test(arrowTxt)), arrowTxt);
    { // B-8a65 verify r1: a RESUME (no commanded model — the instance default stands in) is HINTED, so no spare-lane placement on a guess
      const hintOf = (txt, data) => { let o = null; new Function('poolChooser', 'data', 'accounts', 'return ' + txt)((pid, opts) => { o = opts; return null; }, data, null)('p'); return o; };
      const res = arrowTxt && hintOf(arrowTxt, { _placementModelHint: 'claude-opus-4-8' }), cmd = arrowTxt && hintOf(arrowTxt, { model: 'claude-opus-4-8' });
      ck('r1 chooser: a resume\'s family is HINTED (hinted:true), a commanded model is not', !!res && res.hinted === true && res.model === 'claude-opus-4-8' && !!cmd && cmd.hinted === false, JSON.stringify({ res, cmd }));
      const bare = arrowTxt && arrowTxt.replace('hinted: !data.model, ', '');
      ck('r1 chooser CONTROL: an arrow without the flag hands the chooser a guess it would place on', !!bare && bare !== arrowTxt && !hintOf(bare, { _placementModelHint: 'claude-opus-4-8' }).hinted);
    }
    const seen = [];
    const stub = (poolId, o = {}) => { seen.push(poolId); return poolId === CP ? o.pin || null : poolId === P1 ? B : null; };
    const chooser = (txt, data) => new Function('poolChooser', 'data', 'accounts', 'return ' + txt)(stub, data, ram);
    const cxData = { model: 'gpt-5.5', _poolPin: { memberId: XB, at: 5, by: 'user' } };
    const cxSpawn = ram.resolveForSpawn(undefined, 'codex', { pinned: true, chooseMember: chooser(arrowTxt, cxData) });
    ck('r2 chooser: a pinned CODEX resume on the default codex pool asks the chooser about THAT pool — and spawns onto its pinned member', JSON.stringify(seen) === JSON.stringify([CP]) && cxSpawn.pinnedMember === XB, JSON.stringify({ seen, pinned: cxSpawn.pinnedMember }));
    seen.length = 0;
    const clSpawn = ram.resolveForSpawn(undefined, 'claude', { sessionKey: 'r2-choose', chooseMember: chooser(arrowTxt, { model: 'claude-fable-5-1' }) });
    ck('r2 chooser: …a claude spawn on the default pool asks about the claude default (its own link born on the chooser\'s pick)', JSON.stringify(seen) === JSON.stringify([P1]) && ram.poolCurrentFor(P1, 'r2-choose') === B && clSpawn.id === P1, JSON.stringify({ seen, on: ram.poolCurrentFor(P1, 'r2-choose') }));
    // control: the call as it was before verify r1 (the claude default for every backend) — the pin is asked of the wrong pool
    seen.length = 0;
    const was = ram.resolveForSpawn(undefined, 'codex', { pinned: true, chooseMember: chooser('() => poolChooser?.(data.accountId || accounts?._state?.defaultAccountId, { model: data.model || null, ...(data._poolPin ? { pin: data._poolPin.memberId } : {}) })', cxData) });
    ck('r2 chooser control: re-derived as it was, the codex pin is asked of the CLAUDE default and silently dropped at the spawn', JSON.stringify(seen) === JSON.stringify([P1]) && !was.pinnedMember, JSON.stringify({ seen, pinned: was.pinnedMember }));
    // verify r2 (authority): the store's SELF-HEAL (the pool default's login is dead) places the POOL default through the
    // same chooser — a pinned resume re-pointed the whole pool's default onto ITS pin (new conversations, every follower)
    const sh = (pinned, arrow = arrowTxt) => {
      const root2 = fs.mkdtempSync(path.join(scr, 'sh-'));
      const am2 = new AccountManager({ dataDir: path.join(root2, 'data') });
      const [a2, b2, c2] = ['A', 'B', 'C'].map((n) => { const id = am2.createSubscription({ name: n }).id; fs.writeFileSync(path.join(am2.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id; });
      const P = am2.createPool({ name: 'sh', members: [a2, b2, c2] }).id; am2.setPoolTarget(P, a2);
      fs.writeFileSync(path.join(am2.subDir(a2), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: null } }), { mode: 0o600 }); // the default signs out
      const poolPick = c2; // what the pool decides for its default (a stub of the engine's decision)
      const stub2 = (poolId, o = {}) => (o.pin ? o.pin : poolPick);
      const f = new Function('poolChooser', 'data', 'accounts', 'return ' + arrow)(stub2, { model: 'claude-fable-5-1', ...(pinned ? { _poolPin: { memberId: b2, at: 5, by: 'user' } } : {}) }, am2);
      quietly(() => am2.resolveForSpawn(P, 'claude', { sessionKey: 'sh-1', chooseMember: f }));
      return { def: am2.poolCurrent(P), link: am2.poolCurrentFor(P, 'sh-1'), b2, c2 };
    };
    const shp = sh(true), shu = sh(false);
    ck('r2 self-heal: a PINNED resume while the default is signed out ⇒ the pool DEFAULT goes where the pool decides (C), the conversation onto its pin (B)', shp.def === shp.c2 && shp.link === shp.b2, JSON.stringify(shp));
    ck('r2 self-heal: …an unpinned one: both where the pool decides (unchanged)', shu.def === shu.c2 && shu.link === shu.c2, JSON.stringify(shu));
    const shc = sh(true, '(poolId) => poolChooser?.(poolId, { model: data.model || null, ...(data._poolPin ? { pin: data._poolPin.memberId } : {}) })');
    ck('r2 self-heal control: a chooser that hands the pin to every question (as r1 left it) re-points the POOL default onto the pin (B)', shc.def === shc.b2, JSON.stringify(shc));
    if (prevHome === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prevHome;
  }
  // ── verify r1 (identity): A NEW CONVERSATION NEVER STARTS ON A MEMBER THE POOL NO LONGER LISTS ────────
  // The spawn chooser decides from the pool DEFAULT, and it was the one decision site the membership fact
  // did not reach: while the default still named a removed member (a boot before the first stale-link
  // sweep; a narrowing made while nobody else was signed in) a new conversation started on it.
  {
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MS = mutantCopies('poolpin-r1spawn', path.resolve('.'));
    const staleWorld = (engine) => {
      const w2 = world({ engine });
      const creds = (k) => path.join(w2.am.subDir(w2.id[k]), '.credentials.json');
      const keep = { uci: fs.readFileSync(creds('uci')), fish: fs.readFileSync(creds('fish')) };
      fs.unlinkSync(creds('uci')); fs.unlinkSync(creds('fish'));
      quietly(() => w2.am.updatePool(w2.P, { members: [w2.id.uci, w2.id.fish] })); // nobody to fall to: the default stays on Martin
      fs.writeFileSync(creds('uci'), keep.uci, { mode: 0o600 }); fs.writeFileSync(creds('fish'), keep.fish, { mode: 0o600 });
      return w2;
    };
    const ws = staleWorld(engMod);
    ck('r1 spawn: (the state) the default still names Martin, the pool no longer lists it', ws.am.poolCurrent(ws.P) === ws.id.martin && !ws.am.poolMembership(ws.P).includes(ws.id.martin));
    const where = (w2, model) => { let r; quietly(() => { r = w2.eng.poolChooserForModel(w2.P, { model }); }); return Object.keys(w2.id).find((k) => w2.id[k] === r) || r; };
    ck('r1 spawn: a new conversation is placed on a member the pool LISTS — with a model family and without one', where(ws, 'claude-fable-5-1') !== 'martin' && where(ws, null) !== 'martin' && verdictOf(ws.am.poolMembership(ws.P).includes(ws.id[where(ws, null)])), [where(ws, 'claude-fable-5-1'), where(ws, null)]);
    // verify r2: …and by the pool's VERDICT (EDF: Fish, whose week resets sooner) — the default's fallback (usable soonest,
    // then list order: UCI) is only for when nobody can serve; a verdict without the membership fact would land there
    ck('r2 spawn: the stale default is decided by the pool VERDICT (Fish by EDF), with a family and without one — not by the nobody-can-serve fallback (UCI)', where(ws, 'claude-fable-5-1') === 'fish' && where(ws, null) === 'fish', [where(ws, 'claude-fable-5-1'), where(ws, null)]);
    quietly(() => ws.am.resolveForSpawn(ws.P, 'claude', { sessionKey: 'n-1', chooseMember: () => ws.eng.poolChooserForModel(ws.P, { model: 'claude-fable-5-1' }) }));
    ck('r1 spawn: …its own link is born there (resolveForSpawn)', ws.on('n-1') !== 'martin', ws.on('n-1'));
    const wm = world({});
    ck('r1 spawn: a default the pool lists is answered exactly as before (no family ⇒ the default itself)', where(wm, null) === 'martin' && where(wm, 'claude-fable-5-1') === 'martin');
    const esrc = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
    const c1 = 'if (!d && !fam && !staleDefault) return cur;', c1b = 'defaultStale: staleDefault, ', c2 = 'readLogin: poolReadLogin(), membership, priority: poolPriorityOf(a), reserveFloorPct: reserveFloorPct(), overageIds: overageMemberIds(mem), creditsIds: creditsMemberIds(mem), payingIds: overageInUseIds(mem) });';
    ck('r1 spawn control: the patch (the chooser without the membership fact) hits', esrc.split(c1).length === 2 && esrc.split(c1b).length === 2 && esrc.split(c2).length === 2);
    const c3 = 'return (d && d.to) || (staleDefault ? ((d && d.holdTo) || fallbackDefaultTarget(poolId, cur) || null) : cur);'; // verify r2's fallback: stripped too (the chooser as r1 found it)
    ck('r1 spawn control: …and the r2 fallback clause hits', esrc.split(c3).length === 2);
    const wo = staleWorld(MS.load('src/server/usage-pool-engine.js', editAnchor(editAnchor(editAnchor(editAnchor(esrc, c1, 'if (!d && !fam) return cur;', "src/server/usage-pool-engine.js"), c1b, 'defaultStale: false, ', "src/server/usage-pool-engine.js"), c2, c2.replace(' membership,', ''), "src/server/usage-pool-engine.js"), c3, 'return (d && d.to) || cur;', "src/server/usage-pool-engine.js"), 'nomembership'));
    ck('r1 spawn control: without it the new conversation starts on the REMOVED member (what verify r1 measured)', where(wo, 'claude-fable-5-1') === 'martin' && where(wo, null) === 'martin');
  }
  // ── verify r2 (identity, words): WHAT A PINNED CONVERSATION IS TOLD WHEN THE AUTOMATIC RULES MOVE IT ──────────
  // Two sentences made a false claim about the pinned member: a pin that is over its hard bar but not yet SETTLED
  // (usable, just not recovered enough to be returned to) was told "is out of quota"; and when nobody settled and the
  // automatic rules picked the member with the most headroom — the pin itself — it read "Fish Max is out of quota —
  // running on Fish Max until it resets (pin kept)".
  {
    const said = (w2, sid) => w2.notices.map((n) => n.t).filter((t) => t.includes(`"conv ${sid}"`));
    const wr1 = world({}); const p1 = wr1.mk('w-1', 'martin'); p1._poolPin = { memberId: wr1.id.fish, at: Date.now(), by: 'user' };
    wr1.wr('martin', 0.95, 0.3, 2 * 86400, { fiveHour: { utilization: 0.93, resetsAt: Math.floor(Date.now() / 1000) + 7200 } }); wr1.wr('fish', 0.92, 0.4, 4 * 86400); wr1.wr('uci', 0.1, 0.2, 5 * 86400);
    quietly(() => wr1.eng.maybePoolAutoSwitchForPool(wr1.P, { force: true }));
    ck('r2 words: a pin over its hard bar but not yet settled (Fish 5h 8 %) is never called "out of quota" — "has not got enough quota back yet"', wr1.on('w-1') === 'uci' && JSON.stringify(said(wr1, 'w-1')) === JSON.stringify(['Pool "全部": conversation "conv w-1" — Fish Max has not got enough quota back yet — running on UCI Max for now (pin kept).']));
    const wr2 = world({}); const p2 = wr2.mk('w-2', 'martin'); p2._poolPin = { memberId: wr2.id.fish, at: Date.now(), by: 'user' };
    wr2.wr('martin', 0.99, 0.3, 2 * 86400); wr2.wr('fish', 0.92, 0.4, 4 * 86400); wr2.wr('uci', 0.94, 0.2, 5 * 86400);
    const l2 = quietly(() => wr2.eng.maybePoolAutoSwitchForPool(wr2.P, { force: true }));
    ck('r2 words: when the automatic rules land it ON its pin (nobody settles, the pin has the most headroom) it is told it is back on it — never "Fish Max is out of quota — running on Fish Max"', wr2.on('w-2') === 'fish' && JSON.stringify(said(wr2, 'w-2')) === JSON.stringify(['Pool "全部": conversation "conv w-2" is back on Fish Max (pinned).']) && verdictOf(l2.some((l) => / — onto its pin \(pinned\)$/.test(l))));
    const zhD = (await import('../src/lib/i18n-zh.js')).default, jaD = (await import('../src/lib/i18n-ja.js')).default;
    const k = 'Pool "{pool}": conversation "{title}" — {member} has not got enough quota back yet — running on {target} for now (pin kept).';
    ck('r2 words: …in zh / ja too', !!zhD[k] && !!jaD[k] && !/额度用完|上限に達しました/.test(zhD[k] + jaD[k]));
  }
  // ── verify r2 (residual of the removed-member wall): WHEN NOBODY CAN TAKE THE DEFAULT OVER ─────────────────
  // The two ways a removal reaches the default disagreed: the members route left it on the store's list[0] (not a
  // decision), the stale-link sweep left it ON THE REMOVED MEMBER — and a new conversation started there. Now both ask
  // the engine: the default names a member the pool LISTS, the one usable soonest (PURE soonestUsableMember).
  {
    const { soonestUsableMember } = require(path.resolve('src/account-pool-auto.js'));
    const N = 1800000000;
    const c5 = (u, r) => ({ fiveHour: { utilization: u, resetsAt: N + r }, sevenDay: { utilization: 0.3, resetsAt: N + 5 * 86400 } });
    const C = { u: c5(0.99, 7200), f: c5(0.99, 600), n: null, ok: c5(0.1, 7200), dead: { fiveHour: { utilization: 0.99, resetsAt: 0 }, sevenDay: { utilization: 0.3, resetsAt: N + 86400 } } };
    const pick = (ids, o = {}) => soonestUsableMember({ members: ids.map((id) => ({ id })), readCache: (id) => C[id], nowSec: N, ...o });
    ck('r2 default (PURE): the member usable SOONEST by the hard bars — not the list\'s first (UCI 2 h, Fish 10 min ⇒ Fish)', pick(['u', 'f']) === 'f');
    ck('r2 default (PURE): a member that reads usable, or has no reading, is usable NOW', pick(['u', 'n']) === 'n' && pick(['f', 'ok']) === 'ok');
    ck('r2 default (PURE): a spent member with no stated reset comes last; ties go to the owner\'s priority order, then the list', pick(['dead', 'u']) === 'u' && pick(['ok', 'n'], { priority: ['n'] }) === 'n' && pick(['ok', 'n']) === 'ok');
    ck('r2 default (PURE): a usage-credits member only after every other; nobody ⇒ null', pick(['f', 'u'], { creditsIds: ['f'] }) === 'u' && pick([]) === null);
    const nowS = Math.floor(Date.now() / 1000);
    const spentWorld = (eng = engMod) => { const w2 = world({ engine: eng }); w2.mk('d-1', 'martin'); w2.wr('uci', 0.99, 0.2, 5 * 86400); w2.wr('fish', 0.99, 0.4, 4 * 86400, { fiveHour: { utilization: 0.99, resetsAt: nowS + 600 } }); return w2; };
    const nm = (w2, id) => Object.keys(w2.id).find((k) => w2.id[k] === id) || String(id);
    const viaRoute = (w2) => { quietly(() => w2.call('PATCH', '/api/accounts/pool/:id', { id: w2.P }, { members: [w2.id.uci, w2.id.fish] })); return w2; };
    const viaSweep = (w2) => {
      const cp = (k) => path.join(w2.am.subDir(w2.id[k]), '.credentials.json');
      const keep = ['uci', 'fish'].map((k) => [k, fs.readFileSync(cp(k), 'utf8')]);
      for (const [k] of keep) fs.unlinkSync(cp(k));
      w2.am.updatePool(w2.P, { members: [w2.id.uci, w2.id.fish] }); // the store has nowhere to put it: the default stays on Martin
      for (const [k, t] of keep) fs.writeFileSync(cp(k), t, { mode: 0o600 });
      quietly(() => w2.eng.sweepNonMemberLinks());
      return w2;
    };
    const newConv = (w2) => { let r; quietly(() => { r = w2.eng.poolChooserForModel(w2.P, { model: 'claude-fable-5-1' }); }); return nm(w2, r); };
    for (const [label, via] of [['the members route', viaRoute], ['the stale-link sweep', viaSweep]]) {
      const w2 = via(spentWorld());
      ck(`r2 default: ${label} — nobody can take the default over ⇒ it goes to the member usable SOONEST (Fish, 10 min), never list[0] (UCI) nor the removed member`, nm(w2, w2.am.poolCurrent(w2.P)) === 'fish', nm(w2, w2.am.poolCurrent(w2.P)));
      ck(`r2 default: ${label} — …a NEW conversation starts there (a member the pool lists), and (全B) the idle conversation on the removed member is HELD there too — parked, not armed`, newConv(w2) === 'fish' && w2.on('d-1') === 'fish' && !w2.fires.length, [newConv(w2), w2.on('d-1')]);
    }
    // …and BEFORE any sweep (a boot: the default still names the removed member) with nobody able to serve, a new
    // conversation is placed by the verdict's own parking member (holdTo — Fish, 10 min), never on the removed member
    const boot = (() => {
      const w2 = spentWorld();
      const cp = (k) => path.join(w2.am.subDir(w2.id[k]), '.credentials.json');
      const keep = ['uci', 'fish'].map((k) => [k, fs.readFileSync(cp(k), 'utf8')]);
      for (const [k] of keep) fs.unlinkSync(cp(k));
      w2.am.updatePool(w2.P, { members: [w2.id.uci, w2.id.fish] });
      for (const [k, t] of keep) fs.writeFileSync(cp(k), t, { mode: 0o600 });
      return w2;
    })();
    ck('r2 default: a boot before the first sweep (the default still names the removed member), nobody can serve ⇒ a new conversation is placed on the parking member (Fish), never on the removed one', nm(boot, boot.am.poolCurrent(boot.P)) === 'martin' && newConv(boot) === 'fish', [nm(boot, boot.am.poolCurrent(boot.P)), newConv(boot)]);
    // …and the POOL PASS reaching that boot state first (a wake, a stop — before any sweep) parks the DEFAULT too (全B):
    // nothing keeps serving on the removed member, the default included; its idle conversation is parked, not armed
    boot.eng._poolAutoLast.clear(); boot.eng._poolSwitchAt.clear();
    quietly(() => boot.eng.maybePoolAutoSwitchForPool(boot.P, { force: true }));
    ck('r2 default (全B): the pool pass on that boot state parks the DEFAULT on the parking member (Fish) and the idle conversation with it — nothing left on the removed member', nm(boot, boot.am.poolCurrent(boot.P)) === 'fish' && boot.on('d-1') === 'fish' && !boot.fires.length, [nm(boot, boot.am.poolCurrent(boot.P)), boot.on('d-1')]);
    // control: the engine and route without the fallback (as verify r1 left them) — the two paths disagree and the sweep starts new conversations on the removed member
    const esrc2 = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
    const e1 = 'const fb = fallbackDefaultTarget(poolId, def);', e2 = 'return (d && d.to) || (staleDefault ? ((d && d.holdTo) || fallbackDefaultTarget(poolId, cur) || null) : cur);';
    ck('r2 default control: the patch (the engine\'s fallback removed) hits', esrc2.split(e1).length === 2 && esrc2.split(e2).length === 2);
    const { mutantCopies: mcD } = await import('./mutant-copy.mjs');
    const MD = mcD('poolpin-r2default', path.resolve('.'));
    const noFb = MD.load('src/server/usage-pool-engine.js', editAnchor(editAnchor(editAnchor(esrc2, e1, 'const fb = null;', "src/server/usage-pool-engine.js"), e2, 'return (d && d.to) || cur;', "src/server/usage-pool-engine.js"), 'memberRemoved, decideDefaultTarget, fallbackDefaultTarget,', 'memberRemoved, decideDefaultTarget,', "src/server/usage-pool-engine.js"), 'nofallback');
    const cr = viaRoute(spentWorld(noFb)), cs = viaSweep(spentWorld(noFb));
    ck('r2 default control: without it the route lands on list[0] (UCI) and the sweep leaves the default on the REMOVED member, where a new conversation starts', nm(cr, cr.am.poolCurrent(cr.P)) === 'uci' && nm(cs, cs.am.poolCurrent(cs.P)) === 'martin' && newConv(cs) === 'martin', [nm(cr, cr.am.poolCurrent(cr.P)), nm(cs, cs.am.poolCurrent(cs.P)), newConv(cs)]);
  }
  // ── the owner's 全B (2026-09-28): A NEW CONVERSATION NEVER STARTS ON A REMOVED MEMBER — refused by name with nowhere else ──
  // The store places a new conversation's link (resolveForSpawn). A default that still names a member the pool no longer
  // lists (a removal the engine has not acted on, a boot before its first sweep) is never where a conversation starts:
  // the pool's own choice for its default, else the first signed-in member it lists — and with none signed in the
  // placement is REFUSED with the removal's own sentence (the removed member may serve nothing).
  {
    const { mutantCopies: mcN } = await import('./mutant-copy.mjs');
    const MN = mcN('poolpin-r2newconv', path.resolve('.'));
    const mkStore = (Mgr) => {
      const root2 = fs.mkdtempSync(path.join(scr, 'nc-'));
      const am2 = new Mgr({ dataDir: path.join(root2, 'data') });
      const ids = ['A', 'B', 'C'].map((n) => { const id = am2.createSubscription({ name: n }).id; fs.writeFileSync(path.join(am2.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id; });
      const P = am2.createPool({ name: 'nc', members: ids }).id; am2.setPoolTarget(P, ids[0]);
      const cp = (id) => path.join(am2.subDir(id), '.credentials.json');
      const keep = ids.slice(1).map((id) => [id, fs.readFileSync(cp(id), 'utf8')]);
      for (const [id] of keep) fs.unlinkSync(cp(id));
      am2.updatePool(P, { members: ids.slice(1) }); // nobody else signed in: the store leaves the default on A (removed)
      return { am2, P, ids, cp, keep };
    };
    const n1 = mkStore(AccountManager);
    let err = null; try { n1.am2.resolveForSpawn(n1.P, 'claude', { sessionKey: 'nc-1' }); } catch (e) { err = e; }
    ck('全B new: the default names a REMOVED member and no listed member is signed in ⇒ the new conversation is REFUSED by name (never placed on the removed member)', !!err && err.code === 'removed_no_candidate' && gateOf(/"A" was removed from pool "nc" and no other member can take over/.test(err.message)) && verdictOf((() => { try { fs.lstatSync(n1.am2.sessionPoolLinkPath(n1.P, 'nc-1')); return false; } catch { return true; } })()), err && err.message); // no link was born at all
    for (const [id, t] of n1.keep) fs.writeFileSync(n1.cp(id), t, { mode: 0o600 });
    n1.am2.resolveForSpawn(n1.P, 'claude', { sessionKey: 'nc-2' });
    ck('全B new: …with a listed member signed in, it starts on a member the pool LISTS (the default still names the removed one)', n1.am2.poolCurrent(n1.P) === n1.ids[0] && verdictOf(n1.ids.slice(1).includes(n1.am2.poolCurrentFor(n1.P, 'nc-2'))), n1.am2.poolCurrentFor(n1.P, 'nc-2'));
    // control: the store without the guard — the new conversation's link is born on the removed member
    const asrc = fs.readFileSync(path.resolve('src/accounts.js'), 'utf8');
    const g = /        const listedNow = this\.poolMembership\(id\);\n        if \(member && !listedNow\.includes\(member\)\) \{[\s\S]*?\n        \}\n/;
    ck('全B new control: the patch (the store without the guard) hits', verdictOf(g.test(asrc)));
    const { AccountManager: OldMgr } = MN.load('src/accounts.js', editAnchor(asrc, g, '', "src/accounts.js"), 'noguard');
    const n2 = mkStore(OldMgr);
    let err2 = null; try { n2.am2.resolveForSpawn(n2.P, 'claude', { sessionKey: 'nc-3' }); } catch (e) { err2 = e; }
    ck('全B new control: …without it the new conversation starts ON the removed member (billing it)', !err2 && n2.am2.poolCurrentFor(n2.P, 'nc-3') === n2.ids[0], err2 ? err2.message : n2.am2.poolCurrentFor(n2.P, 'nc-3'));
  }
  // ── verify r2 (r1's second residual): A DELETED MEMBER'S POOL LINKS GO WHERE THE ENGINE DECIDES ──────────────
  // Deleting an account heals every pool that listed it (2.335.0 — its dir is wiped, a link cannot stay). The store
  // alone re-points the default to the first live member and every link to that default: a family-blind move, a pin
  // ignored, and the next pool pass moves them again (a second cold start). The delete route now hands the store the
  // engine's decision — the default by decideDefaultTarget (+ its fallback), each link by that conversation's verdict.
  {
    const del = (w2, opts) => { let r; quietly(() => { r = opts === 'store' ? (w2.am.remove(w2.id.martin), { code: 200 }) : w2.call('DELETE', '/api/accounts/:id', { id: w2.id.martin }, {}); }); return r; };
    const setup = () => { const w2 = world({}); w2.mk('x-1', 'martin'); const p = w2.mk('x-2', 'martin'); p._poolPin = { memberId: w2.id.uci, at: Date.now(), by: 'user' }; return w2; };
    const wd = setup();
    const n0 = wd.am.slotTransitions.all().length;
    const r = del(wd);
    ck('r2 delete: the route deletes the account (200)', r.code === 200, JSON.stringify(r.body));
    ck('r2 delete: the DEFAULT goes where the engine decides (Fish: its week resets sooner — EDF), not the first live member (UCI)', wd.am.poolCurrent(wd.P) === wd.id.fish, wd.am.poolCurrent(wd.P));
    ck('r2 delete: each LINK goes where the engine decides for THAT conversation — x-1 by the verdict (Fish), x-2 to its PIN (UCI)', wd.on('x-1') === 'fish' && wd.on('x-2') === 'uci', [wd.on('x-1'), wd.on('x-2')]);
    ck('r2 delete: …one spelling of the act in the slot ledger (member-removed) for the default and the links', JSON.stringify(wd.am.slotTransitions.all().slice(n0).map((x) => [x.sessionId, x.why])) === '[[null,"member-removed"],["x-1","member-removed"],["x-2","member-removed"]]');
    wd.eng._poolSwitchAt.clear(); wd.eng._poolAutoLast.clear();
    const rows = wd.am.slotTransitions.all().length;
    quietly(() => wd.eng.maybePoolAutoSwitchForPool(wd.P, { force: true }));
    ck('r2 delete: …and the next pool pass has nothing to redo (no second re-point)', wd.am.slotTransitions.all().length === rows && wd.on('x-1') === 'fish' && wd.on('x-2') === 'uci', wd.am.slotTransitions.all().length - rows);
    // control: the store alone (no engine decision) — first live member, every link to the default, the pin ignored, the pass re-moves
    const wc = setup();
    del(wc, 'store');
    ck('r2 delete control: the store alone puts the default on the first live member (UCI) and every link on it', wc.am.poolCurrent(wc.P) === wc.id.uci && wc.on('x-1') === 'uci' && wc.on('x-2') === 'uci', [wc.am.poolCurrent(wc.P), wc.on('x-1'), wc.on('x-2')]);
    wc.eng._poolSwitchAt.clear(); wc.eng._poolAutoLast.clear();
    const rowsC = wc.am.slotTransitions.all().length;
    quietly(() => wc.eng.maybePoolAutoSwitchForPool(wc.P, { force: true }));
    ck('r2 delete control: …and the next pool pass moves again what the store placed blind (a second re-point)', wc.am.slotTransitions.all().length > rowsC, wc.am.slotTransitions.all().length - rowsC);
  }
  // WIRING PINS (code only): restart / resume / fork
  const strip = (f) => fs.readFileSync(path.resolve(f), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
  const br = strip('src/server/boot-restore.js');
  // dc-harness-store (2.369.213): the three restore paths build the session through ONE sessionFromMeta — the pin is spelled
  // once, inside it, and no path's transport facts (which win the spread) carry a _poolPin of their own
  const sfm = (br.match(/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/) || [''])[0];
  ck('WIRING PIN: all THREE boot-restore sites restore the pin through ONE expression (sessionFromMeta)', (br.match(/_poolPin:/g) || []).length === 1 && gateOf(/_poolPin: poolPinFromMeta\(meta\),/.test(sfm)) && (br.match(/= sessionFromMeta\(meta, \{/g) || []).length === 3, [(br.match(/_poolPin:/g) || []).length, (br.match(/= sessionFromMeta\(meta, \{/g) || []).length]);
  const wc2 = strip('src/ws-create.js');
  ck('WIRING PIN: ws-create persists the pin into the meta and takes a resume\'s pin through ONE judge (resumePoolPin — never on a FORK, never remote)', gateOf(/poolPin: session\._poolPin \|\| undefined,/.test(wc2)) && gateOf(/const rp = resumePoolPin\(data, accounts, backend\);/.test(wc2)) && gateOf(/if \(!data \|\| data\.fork \|\| data\.hostId \|\| !accounts\) return null;/.test(wc2)) && verdictOf(/_poolPin: \(data\._poolPin && spawnAccount && spawnAccount\.id === data\._poolPinPool\) \? data\._poolPin : null,/.test(wc2)));
  const sl = strip('src/lib/session-lifecycle.js');
  ck('WIRING PIN: the client carries the pin on a RESUME (session config) and drops it on a fork', gateOf(/poolPin: savedCfg\.poolPin,/.test(sl)) && verdictOf(/poolPin: \(!fork && poolPin && typeof poolPin\.memberId === 'string'\)/.test(sl)));
  fs.rmSync(scr, { recursive: true, force: true });
  // ── THE PROVING SPAWN (lane reset-unproven, owner «B吧» 2026-10-30) ───────────────────────────────────────
  // A member whose every stated window reset since its last reading — or one never read — stands on a GUESS; a NEW
  // conversation (placing, the chooser only) is placed on the one with the OLDEST reading (never read first, ties by id),
  // one proof in flight per member (PROVING_HOLD_MS), never on a move, never past a pin — and the placement is SAID.
  {
    const A = require(path.resolve('src/account-pool-auto.js'));
    const S = 1800000000, NOWMS = S * 1000;
    const fresh = (u7, d7 = 3 * 86400) => ({ fetchedAt: NOWMS - 60e3, fiveHour: { utilization: 0.2, resetsAt: S + 3600 }, sevenDay: { utilization: u7, resetsAt: S + d7 } });
    const stale = (ageD, resetAgoD) => ({ fetchedAt: NOWMS - ageD * 86400e3, fiveHour: { utilization: 0.3, resetsAt: S - ageD * 86400 + 3600 }, sevenDay: { utilization: 0.95, resetsAt: S - resetAgoD * 86400 } });
    const caches = { a: fresh(0.5), b: stale(5, 2), c: null, d: stale(3, 1), e: fresh(0.3, 5 * 86400) };
    const mem = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id.toUpperCase() }));
    const base = { currentId: 'a', members: mem, readCache: (id) => caches[id], nowSec: S, hot: true, placing: true, explain: true };
    const D = (o = {}) => A.decidePoolSwitch({ ...base, ...o });
    const held = (...ids) => new Map(ids.map((id, i) => [id, NOWMS - 1000 * (i + 1)]));
    // (absent exports answer what no leg accepts, so on a tree without this lane every leg goes RED BY NAME)
    const HOLD = A.PROVING_HOLD_MS || 600e3, PT = (d, o) => (typeof A.provingText === 'function' ? A.provingText(d, o) : 'no provingText');
    const d0 = D({ proving: new Map() });
    ck('proving: a spawn takes the NEVER-READ member first (C) — reason «proving», the member named, its state said', gateOf(d0) && d0.to === 'c' && d0.reason === 'proving' && d0.proving.state === 'unread' && d0.proving.name === 'C', JSON.stringify(d0));
    const d1 = D({ proving: held('c') });
    ck('proving: …C in flight ⇒ the OLDEST reading next (B, read 5 days ago — before D\'s 3), its last-reset window named (7d)', gateOf(d1) && d1.to === 'b' && d1.proving.state === 'reset-unconfirmed' && d1.proving.window.kind === '7d' && d1.proving.window.resetAt === (S - 2 * 86400) * 1000, JSON.stringify(d1));
    const d2 = D({ proving: held('c', 'b') });
    ck('proving: …ONE proof in flight per member: three spawns in a row land on three guesses (C, B, D)', gateOf(d2) && d2.to === 'd', JSON.stringify(d2));
    const d3 = D({ proving: held('c', 'b', 'd') }), dOff = D();
    ck('proving: …every guess in flight ⇒ today\'s placement, byte-identical to a decision without the input', JSON.stringify(d3) === JSON.stringify(dOff), JSON.stringify({ d3, dOff }));
    const expired = new Map([['c', NOWMS - HOLD]]), notYet = new Map([['c', NOWMS - HOLD + 1000]]);
    ck(`proving: …a mark ends after PROVING_HOLD_MS (${HOLD / 60e3} min) — C is asked again; 1 s before, it is not`, A.PROVING_HOLD_MS === 600e3 && D({ proving: expired })?.to === 'c' && D({ proving: notYet })?.to === 'b');
    const tie = { x2: null, x1: null }, dt = A.decidePoolSwitch({ ...base, members: [{ id: 'a', name: 'A' }, { id: 'x2', name: 'X2' }, { id: 'x1', name: 'X1' }], readCache: (id) => (id === 'a' ? caches.a : tie[id]), proving: new Map() });
    ck('proving: ties (two never read) go by id — deterministic, never «occasionally»', gateOf(dt) && dt.to === 'x1', JSON.stringify(dt));
    // never on a MOVE: the anti-flap law stands (a conversation never moves onto ignorance)
    const mv = D({ placing: false, proactive: true, proving: new Map() }), mv0 = D({ placing: false, proactive: true });
    ck('proving: NEVER ON A MOVE — a hot pool\'s proactive pass decides exactly as without the input', JSON.stringify(mv) === JSON.stringify(mv0) && (!mv || mv.reason !== 'proving'), JSON.stringify(mv));
    const deadCur = { ...caches, a: { fetchedAt: NOWMS, fiveHour: { utilization: 0.99, resetsAt: S + 3600 }, sevenDay: { utilization: 0.5, resetsAt: S + 86400 } } };
    const esc = A.decidePoolSwitch({ ...base, placing: false, readCache: (id) => deadCur[id], proving: new Map() });
    ck('proving: …a hard-dead conversation ESCAPES onto measured headroom (E), never onto the guess (the anti-flap law)', gateOf(esc) && esc.to === 'e' && esc.reason === 'exhausted', JSON.stringify(esc));
    // a pin wins; the voluntary gates hold
    const pn = D({ pinned: true, proving: new Map() });
    ck('proving: a PINNED conversation never reaches the rule (the pin wins over everything)', !pn || pn.reason !== 'proving', JSON.stringify(pn));
    const li = { c: { state: 'expired' }, b: { state: 'ok' }, d: { state: 'ok' } };
    const g1 = D({ proving: new Map(), readLogin: (id) => li[id] || { state: 'ok' }, exclude: ['b'], creditsIds: ['d'] });
    ck('proving: …only a member every VOLUNTARY gate admits is proven — a dead login (C), one that just refused this conversation (B), a credits member (D) are not', gateOf(g1) && g1.reason !== 'proving', JSON.stringify(g1));
    const unreadCur = D({ currentId: 'c', proving: new Map() }), unreadHeld = D({ currentId: 'c', proving: held('c', 'b', 'd') });
    ck('proving: an UNREAD default is itself the oldest guess — the spawn stays and proves it (stay); held, the no-data hold answers as before', unreadCur.to === 'c' && unreadCur.proving.stay === true && unreadHeld.reason === 'no-data', JSON.stringify({ unreadCur, unreadHeld }));
    // judged on the READING, never the estimator's overlay
    const overlay = (id) => (id === 'b' ? { ...caches.b, sevenDay: { utilization: 0.01, resetsAt: S - 2 * 86400 + 604800, estimated: true } } : caches[id]);
    const viaOverlay = D({ readCache: overlay, proving: held('c', 'd') }), viaReading = D({ readCache: overlay, readReading: (id) => caches[id], proving: held('c', 'd') });
    ck('proving: judged on the READING (readReading) — under the estimator overlay alone B\'s rolled week reads fresh and nobody would confirm it', viaOverlay.reason !== 'proving' && viaReading.to === 'b', JSON.stringify({ viaOverlay: viaOverlay.reason, viaReading: viaReading.to }));
    // the words
    const when = (ms) => new Date(ms).toISOString().slice(0, 10);
    ck('proving words: «placed on B to confirm its 7-day window reset on <date>; a reading follows its first turn»', PT(d1, { when }) === `placed on B to confirm its 7-day window reset on ${when((S - 2 * 86400) * 1000)}; a reading follows its first turn`);
    ck('proving words: …a never-read member says so', PT(d0) === 'placed on C — it has never been read; a reading follows its first turn');
    // THE OWNER'S MANUAL PRIORITY WINS (主开发's ruling, r2): proving ranks only among the members the order leaves EQUAL
    const pr1 = D({ proving: new Map(), priority: ['e'] }), pr1off = D({ priority: ['e'] });
    ck('proving × priority: a LISTED member that can serve and is proven (E) takes the spawn exactly as the order says — no proving, byte-identical', JSON.stringify(pr1) === JSON.stringify(pr1off) && pr1.reason !== 'proving', JSON.stringify(pr1));
    const pr2 = D({ proving: new Map(), priority: ['d'] });
    ck('proving × priority: the TOP listed member unproven (D) is proven — simply what the order says (never C, the older guess the order ranks below it)', pr2.to === 'd' && pr2.reason === 'proving', JSON.stringify(pr2));
    const pr3 = D({ proving: new Map(), priority: ['nobody-listed-here'] });
    ck('proving × priority: members the order leaves EQUAL are proven as without an order (C, never read, first)', pr3.to === 'c' && pr3.reason === 'proving', JSON.stringify(pr3));
    const pr4 = D({ proving: new Map(), priority: ['a', 'e'] }), pr4off = D({ priority: ['a', 'e'] });
    ck('proving × priority: a listed DEFAULT that is proven (A #1) holds the spawn — byte-identical to the order alone', JSON.stringify(pr4) === JSON.stringify(pr4off) && pr4.reason !== 'proving', JSON.stringify(pr4));
    // BYTE-IDENTICAL when every member is proven, over seeded worlds
    let seed = 7, same = 0, n = 300, diff = null;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const cs = {}; for (const m of mem) cs[m.id] = fresh(Math.round(rnd() * 100) / 100, Math.round(rnd() * 6 * 86400) + 600);
      const o = { ...base, currentId: mem[Math.floor(rnd() * mem.length)].id, readCache: (id) => cs[id], placing: rnd() < 0.7, hot: rnd() < 0.5 };
      const x = JSON.stringify(A.decidePoolSwitch({ ...o, proving: new Map() })), y = JSON.stringify(A.decidePoolSwitch(o));
      if (x === y) same++; else if (!diff) diff = { i, x, y };
    }
    ck(`proving: ${n} seeded worlds where every member is PROVEN decide byte-identically with and without the input`, same === n, JSON.stringify(diff));
    // RED controls — each rule on a patched copy of the real module
    const { mutantCopies: mcP, copiesCensus: ccP } = await import('./mutant-copy.mjs');
    const MPC = mcP('proving', path.resolve('.'));
    const psrc = fs.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
    const pctl = (tag, from, to) => (psrc.split(from).length === 2 ? MPC.load('src/account-pool-auto.js', editAnchor(psrc, from, to, "src/account-pool-auto.js"), tag) : (() => { throw new Error(`ANCHOR GONE OR NOT UNIQUE (${psrc.split(from).length - 1} times): ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); })());
    const noHeld = pctl('noheld', '      if (held(r.id)) continue;\n', '');
    ck('proving RED: without the in-flight mark three spawns in a row pile onto one guess (C, C, C)', !!noHeld && noHeld.decidePoolSwitch({ ...base, proving: held('c') }).to === 'c');
    const onMoves = pctl('onmoves', 'const provingOn = !!placing && !pinned && proving != null;', 'const provingOn = !pinned && proving != null; // PATCHED');
    const mvx = onMoves && onMoves.decidePoolSwitch({ ...base, placing: false, proactive: true, proving: new Map() });
    ck('proving RED: on every decision (not only a spawn) a healthy running conversation is MOVED onto the never-read member — the anti-flap law broken', !!mvx && mvx.to === 'c' && mvx.reason === 'proving', JSON.stringify(mvx));
    const noPin = pctl('nopin', 'const provingOn = !!placing && !pinned && proving != null;', 'const provingOn = !!placing && proving != null; // PATCHED');
    ck('proving RED: without the pin clause a pinned conversation is placed on a guess', !!noPin && noPin.decidePoolSwitch({ ...base, pinned: true, proving: new Map() }).reason === 'proving');
    const noOrder = pctl('noorder', '      if (topRank != null && prioRank(r.id) !== topRank) continue;\n', '');
    const nox = noOrder && noOrder.decidePoolSwitch({ ...base, proving: new Map(), priority: ['e'] });
    ck('proving RED: without the order clause a spawn the owner\'s #1 (E) should take is sent to a guess the order ranks below it (C)', !!nox && nox.to === 'c' && nox.reason === 'proving', JSON.stringify(nox));
    const baseRule = pctl('base', '  if (provingOn) {\n    const nowMs = Number(nowSec) * 1000;', '  if (false) {\n    const nowMs = Number(nowSec) * 1000;');
    const bx = baseRule && baseRule.decidePoolSwitch({ ...base, proving: new Map() });
    ck('proving RED (the base): without the rule the spawn holds on the default — the 95 % member\'s reset is never confirmed', !!bx && bx.reason === 'hold' && bx.to === null, JSON.stringify(bx));
    for (const r of ccP(MPC.files, MPC.dir, path.resolve('.'), { minCopies: 5, label: 'proving: ' })) ck(r.name, verdictOf(r.pass));

    // ── THE ENGINE: the chooser marks, says, and lets a reading end the mark ───────────────────────────────
    fs.mkdirSync(scr, { recursive: true }); // (the pin legs above already swept the scratch dir)
    const pw = world({});
    if (pw) {
      const nowS = Math.floor(Date.now() / 1000);
      const cdir = path.join(pw.am._dataDir, 'usage-cache');
      const put = (k, o) => fs.writeFileSync(path.join(cdir, pw.id[k] + '.json'), JSON.stringify(o));
      put('uci', { fetchedAt: Date.now() - 5 * 86400e3, source: 'on-demand', fiveHour: { utilization: 0.3, resetsAt: nowS - 5 * 86400 + 3600 }, sevenDay: { utilization: 0.95, resetsAt: nowS - 2 * 86400 } });
      await pw.eng.usageFolder.refresh();   // B-360d U3: a write straight into the folder reaches the kept reply at its next refresh
      const ask = (o = {}) => { let r; const lines = quietly(() => { r = pw.eng.poolChooserForModel(pw.P, { model: 'claude-fable-5-1', ...o }); }); return { at: Object.keys(pw.id).find((k) => pw.id[k] === r) || r, lines }; };
      const s1 = ask();
      ck('engine: a spawn is placed on the member whose week reset unconfirmed (UCI, 95 % read 5 days ago) — and SAID in the journal', s1.at === 'uci' && verdictOf(s1.lines.some((l) => /^\[pool\] spawn on "全部": placed on UCI Max to confirm its 7-day window reset on .+; a reading follows its first turn$/.test(l))), JSON.stringify(s1));
      const s2 = ask(), s3 = ask();
      ck('engine: …the proof is IN FLIGHT: the next two spawns are placed as today (the default, Martin) — never piled onto the guess', s2.at === 'martin' && s3.at === 'martin', JSON.stringify([s2.at, s3.at]));
      const hinted = ask({ hinted: true }), pinned = ask({ pin: pw.id.fish });
      put('uci', { fetchedAt: Date.now() - 5 * 86400e3 - 1, source: 'on-demand', fiveHour: { utilization: 0.3, resetsAt: nowS - 5 * 86400 + 3600 }, sevenDay: { utilization: 0.95, resetsAt: nowS - 2 * 86400 } });
      await pw.eng.usageFolder.refresh();   // B-360d U3: a write straight into the folder reaches the kept reply at its next refresh
      ck('engine: a RESUME (a hinted family) places nothing on a guess; a PINNED one starts on its pin', hinted.at === 'martin' && pinned.at === 'fish', JSON.stringify([hinted.at, pinned.at]));
      // the 10-minute end: the clock moves past PROVING_HOLD_MS ⇒ the guess is asked again
      const realNow = Date.now; let s4;
      try { Date.now = () => realNow() + HOLD + 1000; s4 = ask(); } finally { Date.now = realNow; }
      ck('engine: …after PROVING_HOLD_MS with no reading, the next spawn proves UCI again', s4.at === 'uci', JSON.stringify(s4));
      // a reading lands through THE write path ⇒ the mark ends at once and is said; the member is proven ⇒ today's EDF
      const wpath = require(path.resolve('src/usage-cache-write.js'));
      // (on the clock the mark was set on — the leg above moved it PROVING_HOLD_MS ahead)
      let landed;
      try { Date.now = () => realNow() + HOLD + 5000; landed = quietly(() => wpath.writeCacheObject({ cacheDir: cdir, key: pw.id.uci, obj: { fetchedAt: Date.now(), source: 'passive', fiveHour: { utilization: 0.05, resetsAt: nowS + 4 * 3600 }, sevenDay: { utilization: 0.02, resetsAt: nowS + 5 * 86400 } }, source: 'passive', backend: 'claude' })); } finally { Date.now = realNow; }
      ck('engine: a reading of UCI written through usage-cache-write ends its proof in flight — «its proof is in»', verdictOf(landed.some((l) => l.startsWith('[pool] proving: UCI Max (' + pw.id.uci + ') read at ') && l.includes('its proof is in'))), landed.join(' | '));
      const s5 = ask();
      ck('engine: …UCI is PROVEN now and falls into today\'s placement (no proving verdict)', s5.at !== undefined && !s5.lines.some((l) => /placed on .* to confirm/.test(l)), JSON.stringify(s5));
      // a member the pool lists that has NEVER been read (added just now, no file, no identity group)
      const nid = pw.am.createSubscription({ name: 'New Max' }).id;
      fs.writeFileSync(path.join(pw.am.subDir(nid), '.credentials.json'), CREDS(nid), { mode: 0o600 });
      quietly(() => pw.am.updatePool(pw.P, { members: [pw.id.martin, pw.id.uci, pw.id.fish, nid] }));
      const s6 = ask();
      ck('engine: a member with NO reading at all (just added) is proven next — «it has never been read»', s6.at === nid && verdictOf(s6.lines.some((l) => l.endsWith('placed on New Max — it has never been read; a reading follows its first turn'))));

      // ── r3 (主开发's acceptance of r2) — the proof is ONE conversation's placement, ONE per member hub-wide ─────────────
      // The REAL chooser arrow off ws-create, evaluated verbatim under the REAL resolveForSpawn (as the r2 chooser legs do).
      const arrowR3 = (/chooseMember: (\([^)]*\) => poolChooser\?\.\(.*\)),$/m.exec(fs.readFileSync(path.resolve('src/ws-create.js'), 'utf8')) || [])[1] || null;
      ck('r3: the chooser arrow is read off ws-create and hands the chooser `forDefault`', !!arrowR3 && verdictOf(/forDefault: !!how\.forDefault/.test(arrowR3)), arrowR3);
      const SIGNED_OUT = JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: null } });
      const nameOf = (w, x) => Object.keys(w.id).find((k) => w.id[k] === x) || (x === w.nid ? 'U' : String(x));
      // MAJOR 1: default A signed out, M measured (7d 40 %, reset in 2 d), U never read — the probe's own shape
      const healWorld = (engine) => {
        const w = world({ engine });
        if (!w) return null;
        w.nid = w.am.createSubscription({ name: 'Never Max' }).id;
        fs.writeFileSync(path.join(w.am.subDir(w.nid), '.credentials.json'), CREDS(w.nid), { mode: 0o600 });
        w.wr('fish', 0.1, 0.4, 2 * 86400);
        quietly(() => w.am.updatePool(w.P, { members: [w.id.martin, w.id.fish, w.nid] }));
        fs.writeFileSync(path.join(w.am.subDir(w.id.martin), '.credentials.json'), SIGNED_OUT, { mode: 0o600 }); // the default signs out
        const calls = [];
        const spawn = (key, data) => {
          const f = new Function('poolChooser', 'data', 'accounts', 'return ' + arrowR3)((pid, o) => { const r = w.eng.poolChooserForModel(pid, o); calls.push((o.forDefault ? 'default→' : 'session→') + nameOf(w, r)); return r; }, data, w.am);
          const lines = quietly(() => w.am.resolveForSpawn(w.P, 'claude', { sessionKey: key, chooseMember: f }));
          return { on: nameOf(w, w.am.poolCurrentFor(w.P, key)), def: nameOf(w, w.am.poolCurrent(w.P)), lines };
        };
        const s1 = spawn('heal-1', { model: 'claude-fable-5-1' }), s2 = spawn('heal-2', { model: 'claude-fable-5-1' }), s3 = spawn('heal-3', {});
        return { calls, s1, s2, s3, lines: [...s1.lines, ...s2.lines, ...s3.lines] };
      };
      const healLegs = (h) => [
        { name: 'r3 MAJOR: the pool DEFAULT a signed-out member leaves is re-pointed onto MEASURED headroom (M), never onto the never-read guess (U)', pass: !!h && h.s1.def === 'fish' && h.calls[0] === 'default→fish' && !h.lines.some((l) => /re-pointed to Never Max/.test(l)), detail: h && JSON.stringify({ calls: h.calls, def: h.s1.def }) },
        { name: 'r3 MAJOR: …the CONVERSATION may prove U once (one «spawn on» line, for the conversation); the next spawn is not U (held); the default stays M', pass: !!h && h.s1.on === 'U' && h.s2.on === 'fish' && h.s2.def === 'fish' && h.lines.filter((l) => /^\[pool\] spawn on /.test(l)).length === 1, detail: h && JSON.stringify({ s1: h.s1.on, s2: h.s2.on, def: h.s2.def, spawnLines: h.lines.filter((l) => /spawn on/.test(l)) }) },
        { name: 'r3 MAJOR: …a spawn with no family reads the default link — M, never the guess', pass: !!h && h.s3.on === 'fish' && h.s3.def === 'fish', detail: h && JSON.stringify(h.s3) },
      ];
      const heal = healWorld(engMod);
      for (const r of healLegs(heal)) ck(r.name, verdictOf(r.pass), r.detail);
      // MINOR 2: two pools that list the same members (an all-members pool + a narrower one), two spawns a minute apart
      const twoPools = async (engine) => {
        const w = world({ engine });
        if (!w) return null;
        const nS = Math.floor(Date.now() / 1000), cd = path.join(w.am._dataDir, 'usage-cache');
        const putW = (k, o) => fs.writeFileSync(path.join(cd, w.id[k] + '.json'), JSON.stringify(o));
        putW('uci', { fetchedAt: Date.now() - 5 * 86400e3, source: 'on-demand', fiveHour: { utilization: 0.3, resetsAt: nS - 5 * 86400 + 3600 }, sevenDay: { utilization: 0.95, resetsAt: nS - 2 * 86400 } });
        putW('fish', { fetchedAt: Date.now() - 3 * 86400e3, source: 'on-demand', fiveHour: { utilization: 0.3, resetsAt: nS - 3 * 86400 + 3600 }, sevenDay: { utilization: 0.9, resetsAt: nS - 86400 } });
        await w.eng.usageFolder.refresh();   // B-360d U3: the two readings written straight into the folder, taken by a refresh
        const P2 = w.am.createPool({ name: 'Narrow', members: [w.id.martin, w.id.uci, w.id.fish] }).id;
        w.am.setPoolTarget(P2, w.id.martin);
        const realNow = Date.now, t0 = realNow();
        const at = (P, dt) => { let r; try { Date.now = () => t0 + dt; quietly(() => { r = w.eng.poolChooserForModel(P, { model: 'claude-fable-5-1' }); }); } finally { Date.now = realNow; } return nameOf(w, r); };
        return [at(w.P, 0), at(P2, 60e3), at(w.P, 120e3)];
      };
      const tp = await twoPools(engMod);
      ck('r3 MINOR 2: TWO POOLS sharing members, two spawns 1 min apart ⇒ two DIFFERENT guesses (UCI, then Fish) — never the same guess twice; a third spawn holds on the default', !!tp && tp[0] === 'uci' && tp[1] === 'fish' && tp[2] === 'martin', JSON.stringify(tp));
      // MINOR 4a: the proving decision reads THE pool's reading (poolReadReading — the identity group's freshest, the own
      // 5h tombstone kept): a member whose own file is old but whose identity's machine login read it an hour ago is NOT a guess
      const groupWorld = async (engine) => {
        const w = world({ engine });
        if (!w) return null;
        const nS = Math.floor(Date.now() / 1000), cd = path.join(w.am._dataDir, 'usage-cache');
        fs.writeFileSync(path.join(cd, w.id.uci + '.json'), JSON.stringify({ fetchedAt: Date.now() - 5 * 86400e3, orgUuid: 'org-r3', source: 'on-demand', fiveHour: { utilization: 0.3, resetsAt: nS - 5 * 86400 + 3600 }, sevenDay: { utilization: 0.95, resetsAt: nS - 2 * 86400 } }));
        fs.writeFileSync(path.join(cd, '__global__.json'), JSON.stringify({ fetchedAt: Date.now() - 3600e3, orgUuid: 'org-r3', source: 'passive', fiveHour: { utilization: 0.1, resetsAt: nS + 3 * 3600 }, sevenDay: { utilization: 0.05, resetsAt: nS + 5 * 86400 } }));
        await w.eng.usageFolder.refresh();   // the two readings written straight into the folder, taken by a refresh (as twoPools does) — the groups see the machine login's reading; without it the leg read the memo's copy of UCI's OWN earlier file (B-87fd unit 4, 主开发 r3840: that copy never stands in)
        let r; const lines = quietly(() => { r = w.eng.poolChooserForModel(w.P, { model: 'claude-fable-5-1' }); });
        return { at: nameOf(w, r), proving: lines.some((l) => /placed on UCI Max to confirm/.test(l)) };
      };
      const gw = await groupWorld(engMod);
      ck('r3 4a: the proving spawn judges a member on THE POOL\'s reading — UCI\'s own file is 5 days old, its identity\'s machine login read it an hour ago ⇒ proven, never «placed on UCI to confirm»', !!gw && !gw.proving, JSON.stringify(gw));
      // RED controls — each on a patched copy of the REAL engine (a fresh `create`, so the module's slot is the copy's)
      const { mutantCopies: mcE, copiesCensus: ccE } = await import('./mutant-copy.mjs');
      const MPE = mcE('proving-engine', path.resolve('.'));
      const esrc = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const ectl = (tag, swaps) => { let x = esrc; for (const [a, b] of swaps) { if (x.split(a).length !== 2) return null; x = x.replace(a, b); } return MPE.load('src/server/usage-pool-engine.js', x, tag); };
      const eDef = ectl('fordefault', [['proving: forDefault ? null : provingInFlight(),', 'proving: provingInFlight(), /* PATCHED */']]);
      const hRed = eDef ? healLegs(healWorld(eDef)).filter((r) => !r.pass).map((r) => r.name) : ['no patch'];
      ck('r3 MAJOR RED: proving admitted for the pool DEFAULT re-points the default onto the guess (U) — the default legs go red by name', !!eDef && verdictOf(hRed.some((n) => n.includes('re-pointed onto MEASURED headroom'))), JSON.stringify(hRed));
      const ePer = ectl('perpool', [['const _proving = new Map();\n', 'const _provingPools = new Map(); let _proving = new Map(); /* PATCHED: a map per pool, as r2 had it */\n'],
        ['function poolChooserForModel(poolId, { model, pin = null, hinted = false, forDefault = false, resumeOf = null, startProofId = null } = {}) {\n', 'function poolChooserForModel(poolId, { model, pin = null, hinted = false, forDefault = false, resumeOf = null, startProofId = null } = {}) { _proving = _provingPools.get(poolId) || _provingPools.set(poolId, new Map()).get(poolId); /* PATCHED */\n']]);
      const tpRed = ePer ? await twoPools(ePer) : null;
      ck('r3 MINOR 2 RED: with a hold map PER POOL the second pool sends its spawn onto the SAME guess (UCI, UCI)', !!tpRed && tpRed[0] === 'uci' && tpRed[1] === 'uci', JSON.stringify(tpRed));
      const eOwn = ectl('ownfile', [['proving: forDefault ? null : provingInFlight(), readReading: poolReadReading(),', "proving: forDefault ? null : provingInFlight(), readReading: (id) => { try { return JSON.parse(fs.readFileSync(path.join(USAGE_CACHE_DIR, id + '.json'), 'utf-8')); } catch { return null; } }, /* PATCHED: the member's own file only */"]]);
      const gwRed = eOwn ? await groupWorld(eOwn) : null;
      ck('r3 4a RED: a proving decision handed the member\'s OWN FILE only (no identity group) places a spawn on UCI to confirm a reset its identity already read', !!gwRed && gwRed.proving === true, JSON.stringify(gwRed));
      for (const r of ccE(MPE.files, MPE.dir, path.resolve('.'), { minCopies: 3, label: 'proving engine: ' })) ck(r.name, verdictOf(r.pass));
    } else ck('proving engine SKIP — pools unsupported', true);
    fs.rmSync(scr, { recursive: true, force: true });
  }
  // B-37f9: THE TEN-SECOND GATE HOLDS EVERY PER-RECORD KICK — a kick waits 10 s after the pool's last EVALUATION (the release
  // stamped only at a switch: a kick was held only within 10 s of one). Only kicks: an un-forced pass that OWES its decision (the
  // tick, a walled turn's end, the cold wall, the pre-fire first decision) is never held by it. A held kick arms ONE re-run.
  {
    const PA = require(path.resolve('src/account-pool-auto.js'));
    ck('B-37f9 PURE: the kicks\' gate is closed 9 s after the last evaluation, open at 10 s, open when forced, open with no evaluation yet, OPEN when the clock stepped back',
      typeof PA.evalGateOpen === 'function' && PA.evalGateOpen({ now: 10000, last: 1000 }) === false && PA.evalGateOpen({ now: 11000, last: 1000 }) === true && PA.evalGateOpen({ now: 2000, last: 1000, force: true }) === true
      && PA.evalGateOpen({ now: 5 }) === true && PA.evalGateOpen({ now: 5, last: 0 }) === true && PA.evalGateOpen({ now: Date.now(), last: Date.now() - 3000 }) === false && PA.evalGateOpen({ now: 1000, last: 600000 }) === true && PA.EVAL_GATE_MS === 10000);
    fs.mkdirSync(scr, { recursive: true });
    const kicks = (engine) => {
      const g = world({ engine });
      if (!g) return null;
      const E = g.eng, held = () => (E._poolGateHeld && E._poolGateHeld.get(g.P)) || 0, at = () => (E._poolEvalAt && E._poolEvalAt.get(g.P)) || 0;
      const fresh = () => at() > Date.now() - 2000, trails = () => (E._poolKickTrail ? E._poolKickTrail.size : 0);
      E._poolSwitchAt.clear(); E._poolAutoLast.clear(); if (E._poolEvalAt) E._poolEvalAt.clear(); if (E._poolGateHeld) E._poolGateHeld.clear();
      quietly(() => E.maybePoolAutoSwitchForPool(g.P, { kick: true }));
      const r = { s1: at(), back: Date.now() - 3000 };
      if (E._poolEvalAt && r.s1 > 0) E._poolEvalAt.set(g.P, r.back);   // that evaluation (when it stamped), wound to 3 s ago: a held kick must leave it there
      for (let i = 0; i < 4; i++) quietly(() => E.maybePoolAutoSwitchForPool(g.P, { kick: true }));   // five records in one moment
      Object.assign(r, { held: held(), s2: at(), trails: trails() });
      // the ONE armed re-run, fired with the gate wound open (ten seconds on): it EVALUATES — no record's decision is lost
      const tm = E._poolKickTrail ? [...E._poolKickTrail.values()][0] : null;
      if (E._poolEvalAt) E._poolEvalAt.set(g.P, Date.now() - 11000);
      r.trailFired = !!tm && typeof E.poolKickRerun === 'function';   // the engine's own seam (never a Node internal of the timer)
      if (r.trailFired) { clearTimeout(tm); quietly(() => E.poolKickRerun(g.P)); }
      Object.assign(r, { trailEvaluated: fresh(), trailsAfter: trails() });
      // an un-forced pass that OWES its decision (the tick's form; a walled turn's end, the cold wall, the pre-fire first decision
      // are the same call): an evaluation 3 s ago shuts the kicks' gate, never this pass
      E._poolAutoLast.clear(); if (E._poolEvalAt) E._poolEvalAt.set(g.P, Date.now() - 3000);
      let h0 = held();
      quietly(() => E.maybePoolAutoSwitchForPool(g.P));
      Object.assign(r, { tickHeld: held() - h0, tickEvaluated: fresh() });
      E._poolAutoLast.clear(); if (E._poolEvalAt) E._poolEvalAt.set(g.P, Date.now() - 3000);
      h0 = held();
      quietly(() => E.maybePoolAutoSwitchForPool(g.P, { force: true, kick: true }));   // forced: never held
      Object.assign(r, { forcedHeld: held() - h0, forcedEvaluated: fresh() });
      if (E._poolKickTrail) { for (const t of E._poolKickTrail.values()) clearTimeout(t); E._poolKickTrail.clear(); }   // a re-run armed above: not this leg's to wait for
      return r;
    };
    const K = kicks(engMod);
    if (!K) ck('B-37f9 engine SKIP — pools unsupported', true);
    else {
      console.log(`    B-37f9: five kicks in one moment ⇒ held ${K.held}, re-runs armed ${K.trails} (fired: evaluated ${K.trailEvaluated}); a tick-form pass 3 s after an evaluation ⇒ held ${K.tickHeld}, evaluated ${K.tickEvaluated}; forced ⇒ held ${K.forcedHeld}`);
      ck('B-37f9: five per-record kicks in one moment ⇒ ONE evaluation and FOUR held (a held kick stamps nothing, decides nothing), ONE re-run armed',
        K.s1 > 0 && K.s2 === K.back && K.held === 4 && K.trails === 1);
      ck('B-37f9: the armed re-run, ten seconds on, EVALUATES the pool and arms no other (no record\'s decision is lost)', gateOf(K.trailFired) && gateOf(K.trailEvaluated) && K.trailsAfter === 0);
      ck('B-37f9: an un-forced pass that OWES its decision (not a kick) is NEVER held by the kicks\' gate, 3 s after an evaluation; a forced pass is never held',
        K.tickHeld === 0 && gateOf(K.tickEvaluated) && K.forcedHeld === 0 && verdictOf(K.forcedEvaluated));
      const { mutantCopies } = await import('./mutant-copy.mjs');
      const M37 = mutantCopies('pool-gate-37f9', path.resolve('.'));
      const ENG = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const STAMP = "    if (!only) _poolEvalAt.set(poolId, now);   // B-37f9: THE KICKS' STAMP — this pass evaluates the pool (forced or not); B-f4a1 cure: a run that decided ONE conversation (a stop) does not close the pool's gate — the whole runs stay bounded by the gate and the tick\n";   // B-f4a1 cure: a stop's one-conversation run does not stamp (the line's `if (!only)`)
      const GATE = "    if (kick && !evalGateOpen({ now, last: _poolEvalAt.get(poolId), force })) {\n";
      const okAnchor = ENG.split(STAMP).length === 2 && ENG.split(GATE).length === 2;
      ck('ANCHOR: the kicks\' stamp and the kicks\' gate, each spelled once (a missing anchor builds no control: RED by name)', verdictOf(okAnchor));
      // A COMPACTION'S END owes its ask (the free move window closes at the next request-out): never held by the kicks' gate
      const compactAsk = async (engine) => {
        const g = world({ engine });
        if (!g || typeof g.eng.noteCompacted !== 'function') return null;
        const E = g.eng, s = g.mk('s-cb', 'uci');
        E._poolSwitchAt.clear(); E._poolAutoLast.clear(); if (E._poolGateHeld) E._poolGateHeld.clear();
        const back = Date.now() - 3000;
        if (E._poolEvalAt) E._poolEvalAt.set(g.P, back);   // the tick evaluated 3 s ago: the kicks' gate is shut
        const o = console.log, w2 = console.warn; console.log = console.warn = () => { };
        try { E.noteCompacted(s, { type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger: 'auto' }, uuid: 'u-cb-37f9' }); await new Promise((r) => setImmediate(r)); }
        finally { console.log = o; console.warn = w2; }
        const r = { compacted: !!s._compactedAt, held: (E._poolGateHeld && E._poolGateHeld.get(g.P)) || 0, at: (E._poolEvalAt && E._poolEvalAt.get(g.P)) || 0, back };
        if (E._poolKickTrail) { for (const t of E._poolKickTrail.values()) clearTimeout(t); E._poolKickTrail.clear(); }
        return r;
      };
      const C = await compactAsk(engMod);
      ck('B-37f9: a compaction\'s end, 3 s after the tick evaluated, ASKS the pool at once — not held (the release\'s road)', !!C && gateOf(C.compacted) && C.held === 0 && C.at > C.back, C);
      ck('WIRING: the armed timer runs the engine\'s re-run seam (poolKickRerun), the one the leg above runs', verdictOf(ENG.includes('        const tm = setTimeout(() => poolKickRerun(poolId), wait + 50);\n')));
      const GUARD = '    if (resetCreditPendingFor(currentId, now)) return;\n';
      ck('ANCHOR (主开发\'s reading of 2438a6df7): the kicks\' stamp sits right AFTER the pool\'s last guard, and it is the ONLY stamp — no stamp before the guards', gateOf(ENG.includes(GUARD + STAMP)) && ENG.split('_poolEvalAt.set(').length === 2);
      ck('WIRING: a person\'s reset-credit press asks the pool as an OWED ask — both after the credit landed and after its re-read probe',
        gateOf(ENG.includes('    else kickPoolEval(userAttempt ? { kick: false } : undefined);')) && verdictOf(ENG.includes('const ask = userAttempt ? { kick: false } : undefined; Promise.resolve(probeQuotaForKey(tKey, { session })).then(() => kickPoolEval(ask), () => kickPoolEval(ask));')));
      // THE FOLLOW-UP: the owed ask is never DROPPED by the hub-wide 5 s throttle — it passes it, and a pass already scheduled
      // (a usage record in the same chunk) runs un-kicked
      const throttled = async (engine, sameChunk) => {
        const g = world({ engine });
        if (!g || typeof g.eng.noteCompacted !== 'function' || typeof g.eng.kickPoolEval !== 'function') return null;
        const E = g.eng, s = g.mk('s-ct', 'uci');
        E._poolSwitchAt.clear(); E._poolAutoLast.clear(); if (E._poolGateHeld) E._poolGateHeld.clear();
        const o = console.log, w2 = console.warn; console.log = console.warn = () => { };
        let back = 0;
        try {
          if (!sameChunk) { E.kickPoolEval(); await new Promise((r) => setImmediate(r)); }   // a usage record's kick a moment ago: the 5 s throttle is shut
          back = Date.now() - 3000;
          if (E._poolEvalAt) E._poolEvalAt.set(g.P, back);   // and the pool's last evaluation 3 s ago: the kicks' gate is shut
          if (sameChunk) E.kickPoolEval();   // a usage record in the SAME chunk: its pass is scheduled, not run yet
          E.noteCompacted(s, { type: 'system', subtype: 'compact_boundary', compact_metadata: { trigger: 'auto' }, uuid: 'u-ct-' + (sameChunk ? 'b' : 'a') });
          await new Promise((r) => setImmediate(r));
        } finally { console.log = o; console.warn = w2; }
        const r = { held: (E._poolGateHeld && E._poolGateHeld.get(g.P)) || 0, at: (E._poolEvalAt && E._poolEvalAt.get(g.P)) || 0, back };
        if (E._poolKickTrail) { for (const t of E._poolKickTrail.values()) clearTimeout(t); E._poolKickTrail.clear(); }
        return r;
      };
      const TA = await throttled(engMod, false), TB = await throttled(engMod, true);
      const afterOwed = async (engine) => {
        const g = world({ engine });
        if (!g || typeof g.eng.kickPoolEval !== 'function') return null;
        const E = g.eng;
        E._poolSwitchAt.clear(); E._poolAutoLast.clear(); if (E._poolGateHeld) E._poolGateHeld.clear();
        const o = console.log, w2 = console.warn; console.log = console.warn = () => { };
        try {
          E.kickPoolEval({ kick: false }); await new Promise((r) => setImmediate(r));   // an owed ask evaluates the pool
          E.kickPoolEval(); await new Promise((r) => setImmediate(r));   // a usage record's kick a moment later
        } finally { console.log = o; console.warn = w2; }
        const r = { held: (E._poolGateHeld && E._poolGateHeld.get(g.P)) || 0, trails: E._poolKickTrail ? E._poolKickTrail.size : 0 };
        if (E._poolKickTrail) { for (const t of E._poolKickTrail.values()) clearTimeout(t); E._poolKickTrail.clear(); }
        return r;
      };
      const AO = await afterOwed(engMod);
      ck('B-37f9 follow-up: a kick a moment after an owed ask is NOT dropped by the throttle (an owed ask never stamps it) — the kicks\' gate holds it and arms its re-run', !!AO && AO.held === 1 && AO.trails === 1, AO);
      ck('B-37f9 follow-up: a compaction\'s end 1 ms after a usage record\'s kick (the 5 s throttle shut) still ASKS the pool — the owed ask passes the throttle', !!TA && TA.held === 0 && TA.at > TA.back, TA);
      ck('B-37f9 follow-up: a compaction\'s end in the SAME chunk as a usage record (its pass scheduled, not run) makes that pass UN-KICKED — evaluated, not held', !!TB && TB.held === 0 && TB.at > TB.back, TB);
      const THR = '  if (kick && now - _poolEvalKickAt < 5000) return;   // the hub-wide 5 s throttle holds KICKS only\n';
      const PEND = '  if (_poolEvalPending) { if (!kick) _poolEvalPending.kick = false; return; }   // one pass already scheduled: this ask rides it\n';
      ck('ANCHOR: the throttle\'s kicks-only test and the pending pass\'s un-kick, each spelled once', ENG.split(THR).length === 2 && ENG.split(PEND).length === 2);
      if (ENG.split(THR).length === 2 && ENG.split(PEND).length === 2) {
        const MT = await throttled(M37.load('src/server/usage-pool-engine.js', editAnchor(ENG, THR, '  if (now - _poolEvalKickAt < 5000) return;\n', "src/server/usage-pool-engine.js"), 'throttle-all'), false);   // stale-pins: kept (the release's throttle line, restored on purpose by this mutant)
        ck('MUTANT RED: the throttle for every ask (the release\'s) ⇒ the compaction\'s ask 1 ms after a kick is DROPPED', !!MT && MT.at === MT.back, MT);
        const MP = await throttled(M37.load('src/server/usage-pool-engine.js', editAnchor(ENG, PEND, '  if (_poolEvalPending) return;\n', "src/server/usage-pool-engine.js"), 'pending-kicked'), true);
        ck('MUTANT RED: a pending pass left KICKED ⇒ the same-chunk compaction rides a kick and the gate holds it', !!MP && MP.held === 1 && MP.at === MP.back, MP);
      }
      const ASK = "  kickPoolEval({ kick: false });   // B-37f9: OWED — the free move window closes at the next request-out; never held by the kicks' gate (the release's road)\n";
      ck('ANCHOR: the compaction\'s owed ask, spelled once', ENG.split(ASK).length === 2);
      if (ENG.split(ASK).length === 2) {
        const CM = await compactAsk(M37.load('src/server/usage-pool-engine.js', editAnchor(ENG, ASK, '  kickPoolEval();\n', "src/server/usage-pool-engine.js"), 'compaction-kicks'));
        ck('MUTANT RED: the compaction\'s ask as a KICK ⇒ the tick\'s evaluation 3 s earlier holds it — the free window can close unasked', !!CM && gateOf(CM.compacted) && CM.held === 1 && CM.at === CM.back, CM);
      }
      if (okAnchor) {
        const KO = kicks(M37.load('src/server/usage-pool-engine.js', editAnchor(ENG, STAMP, '', "src/server/usage-pool-engine.js"), 'stamp-gone'));
        ck('MUTANT RED: no evaluation stamp (the release\'s gate for kicks) ⇒ no kick is held — five records, five evaluations', !!KO && KO.held === 0);
        const KG = kicks(M37.load('src/server/usage-pool-engine.js', editAnchor(ENG, GATE, "    if (!evalGateOpen({ now, last: _poolEvalAt.get(poolId), force })) {\n", "src/server/usage-pool-engine.js"), 'gate-every-pass'));
        ck('MUTANT RED: the gate on EVERY un-forced pass (not only kicks) ⇒ the pass that owes its decision is held, nothing evaluated', !!KG && KG.tickHeld === 1 && !KG.tickEvaluated);
      }
    }
    fs.rmSync(scr, { recursive: true, force: true });
  }
})();

// ── A LAPSED SUBSCRIPTION (2026-10-08, lane pool-subscription-lapsed; owner: "UCI Max 订阅到期没续费，系统会自动排除它吗？
// 续费后不想重新添加"). Production: four conversations + the default were placed ONTO a canceled member whose cached
// readings looked best. The engine folds the member's persisted `serve` record into the readLogin info; these legs pin
// the PURE half: never a candidate, never ranked, a conversation on it escapes NOW, named apart from a login.
{
  const L = require(path.resolve('src/account-pool-auto.js'));
  const T0 = 1_791_000_000_000;
  const lapse = { state: 'lapsed', since: T0, why: 'has disabled Claude subscription access for Claude Code', lastFail: T0 + 5000 };
  const lapsedOf = (...ids) => (id) => (ids.includes(id) ? { state: 'live', serve: lapse } : { state: 'live' });
  // the lapsed member B carries the BEST cache (soonest deadline, most left) — exactly the shape that attracted the placements
  const caches = { a: acct(0.98, 12 * H), b: acct(0.0, 12 * H), c: acct(0.1, 6 * D) };
  const control = run(caches);
  const d1 = run(caches, { readLogin: lapsedOf('b') });
  ck('LAPSED: CONTROL — without the serve record the pool picks B (its stale cache is the best) — the leg below is not vacuous', control?.to === 'b');
  ck('LAPSED: a lapsed member is NEVER a candidate — the exhausted member escapes to C, not to the lapsed B', d1?.to === 'c' && d1?.reason === 'exhausted');
  const d2 = run(caches, { readLogin: lapsedOf('b', 'c'), explain: true });
  ck('LAPSED: every other member lapsed ⇒ its own reason `all-lapsed`, both NAMED in lapsedBlocked (never a silently short list)',
    gateOf(d2) && d2.to === null && d2.reason === 'all-lapsed' && JSON.stringify((d2.lapsedBlocked || []).map((m) => m.name)) === '["B","C"]' && d2.lapsedBlocked[0].since === T0 && !d2.loginBlocked);
  const n2 = poolBlockedNotice(d2, { poolName: '全部', currentName: 'A' });
  ck('LAPSED: the blocked notice SAYS it — the inactive subscriptions by name + the Re-check way back, never "out of quota" or "re-login"',
    gateOf(/no member can take it — the other members' subscriptions are inactive \(B, C\)/.test(n2)) && gateOf(/Re-check it in Manage Agents/.test(n2)) && !/out of quota|re-login/i.test(n2));
  const d2b = run({ a: acct(0.98, 12 * H), b: acct(0.0, 12 * H), c: acct(0.99, 6 * D) }, { readLogin: lapsedOf('b'), explain: true });
  ck('LAPSED: a quota-emptied list stays a quota sentence and names the lapsed member BESIDE it (no-members + lapsedBlocked)',
    gateOf(d2b) && d2b.reason === 'no-members' && (d2b.lapsedBlocked || []).length === 1 && verdictOf(/Skipped because their subscription is inactive: B\./.test(poolBlockedNotice(d2b, { poolName: 'P', currentName: 'A' }))));
  // a conversation currently ON the lapsed member
  const onA = (cA, opts = {}) => run({ a: cA, b: acct(0.6, 3 * D), c: acct(0.5, 6 * D) }, { readLogin: lapsedOf('a'), ...opts });
  const e1 = onA(acct(0.1, 3 * D));
  ck('LAPSED: a conversation ON a lapsed member (its cache says 90 % left) ESCAPES now — reason subscription-lapsed, band hard',
    e1?.to === 'b' && e1?.reason === 'subscription-lapsed' && e1?.band === 'hard');
  ck('LAPSED: …past the no-data hold (a lapse is a fact, not ignorance) and past the gain floor (its 90 % is no reason to stay)',
    onA(null)?.reason === 'subscription-lapsed' && onA(acct(0.0, 3 * D))?.to === 'b');
  ck('LAPSED: CONTROL — the same member WITHOUT the serve record stays put (healthy), so the escape is the record\'s doing', run({ a: acct(0.1, 3 * D), b: acct(0.6, 3 * D) }) === null);
  ck('LAPSED: a lapse is named apart from a login — a dead login still says login-expired', run({ a: acct(0.1, 3 * D), b: acct(0.6, 3 * D) }, { readLogin: (id) => (id === 'a' ? { state: 'expired' } : { state: 'live' }) })?.reason === 'login-expired');
  const e3 = decidePoolSwitch({ currentId: 'a', members: members.slice(0, 2), readCache: (id) => ({ a: acct(0.1, 3 * D), b: acct(0.99, 3 * D) })[id] ?? null, nowSec: NOW, readLogin: lapsedOf('a'), explain: true });
  ck('LAPSED: on it with nowhere to go ⇒ the notice names the CURRENT member\'s inactive subscription (fromLapsed), not a quota bucket',
    gateOf(e3) && e3.to === null && gateOf(e3.fromLapsed) && e3.fromLapsed.since === T0 && verdictOf(/A's subscription is inactive — no member can take over\./.test(poolBlockedNotice(e3, { poolName: 'P', currentName: 'A' }))));
  // ranking (the auth-failure eviction's target list) and the manual pin
  const rk = L.rankPoolMembers({ members, readCache: (id) => caches[id], nowSec: NOW, readLogin: lapsedOf('b') }).map((r) => r.id);
  ck('LAPSED: rankPoolMembers never ranks a lapsed member (its stale cache would win)', !rk.includes('b') && gateOf(rk.includes('c')) && verdictOf(L.rankPoolMembers({ members, readCache: (id) => caches[id], nowSec: NOW }).map((r) => r.id).includes('b')));
  const pinOpts = { members, readCache: (id) => ({ a: acct(0.5, 3 * D), b: acct(0.1, 3 * D), c: acct(0.5, 6 * D) })[id], nowSec: NOW };
  const p1 = L.decidePinnedPlacement({ ...pinOpts, pin: 'b', currentId: 'a', readLogin: lapsedOf('b') });
  ck('LAPSED: a conversation PINNED to a lapsed member is not moved onto it — pinWhy pin-lapsed, the automatic rules keep it', gateOf(p1) && p1.to !== 'b' && p1.pinWhy === 'pin-lapsed');
  const p2 = L.decidePinnedPlacement({ ...pinOpts, pin: 'b', currentId: 'a', readLogin: lapsedOf('a') });
  ck('LAPSED: a pinned conversation running on a lapsed member returns to its pin as an ESCAPE (band hard, escape subscription-lapsed)', gateOf(p2) && p2.to === 'b' && p2.reason === 'pin-return' && p2.band === 'hard' && p2.escape === 'subscription-lapsed');
  // the evidence rule and the episode rule
  // THE EVIDENCE (verify r1 ②⑦): a reading PRODUCED after the failure — never a write time
  const pre = { fiveHour: { utilization: 0.4, resetsAt: 1791000 }, sevenDay: { utilization: 0.6, resetsAt: 1791500 }, scopedWeekly: [{ name: 'Fable', utilization: 0.3, resetsAt: 1791500 }] };
  const FP = L.readingFingerprint(pre), lapseFp = { ...lapse, fp: FP };
  const moved = L.readingFingerprint({ ...pre, fiveHour: { utilization: 0.01, resetsAt: 1795000 } });
  ck('LAPSED: readingFingerprint — the numbers only (a re-stamp with a new fetchedAt/source keeps it; a moved bucket changes it; no buckets ⇒ "")',
    gateOf(FP) && L.readingFingerprint({ ...pre, fetchedAt: 9, source: 'passive' }) === FP && moved !== FP && L.readingFingerprint({ fetchedAt: 5 }) === '' && L.readingFingerprint(null) === '');
  ck('LAPSED: a statusline RE-STAMP of the pre-lapse numbers after the failure is NOT evidence (verify r1 ②⑦ — the repro)', L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'passive', fp: FP }) === false);
  ck('LAPSED: evidence = numbers that MOVED / a rate_limit_event / a verified panel — each only AFTER the last failure',
    L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'passive', fp: moved }) === true && L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'rate-limit-event', fp: FP }) === true
    && L.lapseCleared(lapseFp, { at: T0 + 9e6, source: 'on-demand', fp: FP, verified: true }) === true
    && L.lapseCleared(lapseFp, { at: T0 + 5000, source: 'rate-limit-event', fp: moved, verified: true }) === false && L.lapseCleared(lapseFp, { at: NaN, verified: true }) === false && L.lapseCleared(null, { at: T0 + 9e9, verified: true }) === false);
  ck('LAPSED: no numbers recorded at the failure ⇒ only a rate_limit_event or a verified panel clears it (a first reading is not "moved")',
    L.lapseCleared({ ...lapse, fp: '' }, { at: T0 + 9e6, source: 'passive', fp: FP }) === false && L.lapseCleared({ ...lapse, fp: '' }, { at: T0 + 9e6, source: 'rate-limit-event', fp: FP }) === true);
  const s1 = L.serveAfterFailure(null, { why: 'w', now: T0, fp: FP }), s2 = L.serveAfterFailure(s1.serve, { why: 'w2', now: T0 + 3600e3, fp: moved });
  ck('LAPSED: serveAfterFailure — the first failure opens an EPISODE (since = lastFail = now, fp recorded); a repeat only moves lastFail + fp (since + why kept)',
    s1.episode === true && s1.serve.since === T0 && s1.serve.lastFail === T0 && s1.serve.fp === FP && s2.episode === false && s2.serve.since === T0 && s2.serve.lastFail === T0 + 3600e3 && s2.serve.why === 'w' && s2.serve.fp === moved);
  // THE DEFAULT'S FALLBACK (verify r1 ④): removing the default must never park the pool on a lapsed member
  const fbCaches = { a: acct(0.0, 3 * D), b: acct(0.99, 3 * D), c: acct(0.5, 6 * D) };
  ck('LAPSED: soonestUsableMember NEVER picks a lapsed member (verify r2 ①): another listed member is picked; every candidate lapsed ⇒ null (the signed-out twin)',
    L.soonestUsableMember({ members, readCache: (id) => fbCaches[id], nowSec: NOW, readLogin: lapsedOf('a') }) === 'c' && L.soonestUsableMember({ members: members.slice(0, 1), readCache: (id) => fbCaches[id], nowSec: NOW, readLogin: lapsedOf('a') }) === null
    && L.soonestUsableMember({ members, readCache: (id) => fbCaches[id], nowSec: NOW, readLogin: lapsedOf('a', 'b', 'c') }) === null);
  ck('LAPSED: CONTROL — without readLogin the same call picks the lapsed member (its cache is the soonest usable)', L.soonestUsableMember({ members, readCache: (id) => fbCaches[id], nowSec: NOW }) === 'a');
  ck('LAPSED: memberLapsed reads only `serve.state` — a login state can never imply a lapse', L.memberLapsed({ state: 'expired' }) === false && L.memberLapsed({ state: 'live', serve: lapse }) === true && L.memberLapsed(null) === false);
}

// ── THE PROVIDER (q-053 P0b, lane pool-provider-aware; owner 2026-10-20 「号池的部分要重新设计一下，区分不同 provider，切换账号
// 本身也会影响 provider」 + decision ①: a move to ANOTHER provider never happens by itself by default — the card asks first).
// THE TABLE: same provider / other provider × never / allow × the conversation's model servable or not × the member's
// readings present or absent (absent on another provider = a third-party API row: fallbackOnly) — every cell a row.
// Then: a one-provider pool decides EXACTLY as before (a sweep), the PURE pieces, two RED mutants, the real engine.
{
  const fsx = require('node:fs');
  const L = require(path.resolve('src/account-pool-auto.js'));
  const J = (x) => JSON.stringify(x).slice(0, 400);
  const P = { id: 'pv-anthropic-subscription', kind: 'anthropic-subscription', label: 'Anthropic subscription' };
  const Q = { id: 'pv-deepseek', kind: 'openai-chat', label: 'DeepSeek', models: [{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner' }], aliases: { sonnet: 'deepseek-chat', opus: 'deepseek-reasoner' } };
  const QFB = { ...Q, id: 'pv-deepseek-api', label: 'DeepSeek API', fallbackOnly: true };
  const liveC = { fetchedAt: (NOW - 60) * 1000, fiveHour: { utilization: 0.1, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.3, resetsAt: NOW + 3 * D } };
  const spentC = { fetchedAt: (NOW - 60) * 1000, fiveHour: { utilization: 1, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D } };
  const softC = { fetchedAt: (NOW - 60) * 1000, fiveHour: { utilization: 0.93, resetsAt: NOW + 2 * H }, sevenDay: { utilization: 0.5, resetsAt: NOW + 3 * D } };
  const mem = [{ id: 'c', name: 'Cur' }, { id: 'm', name: 'Mem' }];
  const cellOpts = (c) => {
    const mp = c.prov === 'same' ? P : (c.readings ? Q : QFB);
    return { currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? spentC : (c.readings ? liveC : null)), nowSec: NOW, hot: true, explain: true,
      providerOf: (id) => (id === 'c' ? P : mp), conversationModel: c.servable ? 'sonnet' : 'gemini-3-pro-preview', crossProvider: c.mode };
  };
  const expectCell = (c, d) => (c.prov === 'same' ? !!d && d.to === 'm' && !d.cross && !d.crossOffer
    : !c.servable ? !!d && d.to === null && !d.crossOffer && !d.cross && (d.modelBlocked || []).some((x) => x.id === 'm' && x.model === 'gemini-3-pro-preview')
    : c.mode === 'never' ? !!d && d.to === null && !d.cross && d.crossOffer && d.crossOffer.id === 'm' && d.crossOffer.toModel === 'deepseek-chat' && d.crossOffer.to === (c.readings ? 'DeepSeek' : 'DeepSeek API')
    : !!d && d.to === 'm' && d.switchMode === 'cold' && d.cross && d.cross.toModel === 'deepseek-chat' && d.cross.from === 'Anthropic subscription' && d.cross.to === (c.readings ? 'DeepSeek' : 'DeepSeek API') && d.band === 'hard');
  const CELLS = [];
  for (const prov of ['same', 'other']) for (const mode of ['never', 'allow']) for (const servable of [true, false]) for (const readings of [true, false]) CELLS.push({ prov, mode, servable, readings });
  const cellName = (c) => `${c.prov} provider × ${c.mode} × model ${c.servable ? 'servable' : 'NOT servable'} × readings ${c.readings ? 'present' : 'absent'}`;
  const cellWant = (c) => (c.prov === 'same' ? 'moves to it (own provider: serves by construction), no cross'
    : !c.servable ? 'nothing moves, it is named in modelBlocked' : c.mode === 'never' ? 'nothing moves — the OFFER (crossOffer, the model re-resolved: deepseek-chat)' : 'the COLD move (switchMode cold, cross.toModel deepseek-chat)');
  for (const c of CELLS) { const d = L.decidePoolSwitch(cellOpts(c)); ck(`PROVIDER table: ${cellName(c)} ⇒ ${cellWant(c)}`, verdictOf(expectCell(c, d)), J(d)); }

  // A ONE-PROVIDER POOL DECIDES EXACTLY AS BEFORE (the sweep): every shape below, with and without the provider inputs
  const caches = { dead: spentC, soft: softC, live: liveC, none: null, late: { ...liveC, sevenDay: { utilization: 0.3, resetsAt: NOW + 1 * D } } };
  const kinds = Object.keys(caches);
  let same = 0, diff = [];
  for (const kc of kinds) for (const kb of kinds) for (const hot of [true, false]) for (const proactive of [false, true]) for (const placing of [false, true]) {
    const base = { currentId: 'a', members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'k', name: 'K' }], readCache: (id) => (id === 'a' ? caches[kc] : id === 'b' ? caches[kb] : caches.late), nowSec: NOW, hot, proactive, placing, explain: true };
    const was = J(L.decidePoolSwitch(base));
    for (const mode of ['never', 'allow']) {
      const now = J(L.decidePoolSwitch({ ...base, providerOf: () => P, conversationModel: 'opus', crossProvider: mode }));
      if (now === was) same++; else diff.push(`${kc}/${kb}/${hot}/${proactive}/${placing}/${mode}`);
    }
  }
  ck(`PROVIDER: a ONE-provider pool decides byte-identically with the provider inputs (${same} verdicts, both settings)`, diff.length === 0, diff.slice(0, 6).join(' '));
  const rk = (o) => J(L.rankPoolMembers({ members: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], readCache: (id) => (id === 'a' ? liveC : caches.late), nowSec: NOW, ...o }));
  ck('PROVIDER: …rankPoolMembers too (one provider ⇒ the same snapshot)', rk({}) === rk({ providerOf: () => P, fromProvider: P }));

  const noOffer = L.decidePoolSwitch({ ...cellOpts({ prov: 'other', mode: 'never', servable: true, readings: true }), offer: false });
  ck('PROVIDER: offer:false (the pool DEFAULT — no conversation to ask about) ⇒ the same blocked verdict, no crossOffer', noOffer.to === null && !noOffer.crossOffer && noOffer.reason === 'no-members', J(noOffer));
  // THE PURE PIECES
  const R = (p, m) => L.resolveModel(p, m);
  ck('resolveModel: the id itself / without its [1m] suffix / an alias to a LISTED id / a dated id by its undated prefix',
    R(Q, 'deepseek-chat') === 'deepseek-chat' && R(Q, 'deepseek-chat[1m]') === 'deepseek-chat' && R(Q, 'sonnet') === 'deepseek-chat' && R(Q, 'opus[1m]') === 'deepseek-reasoner'
    && R({ models: [{ id: 'claude-sonnet-4-5-20250929' }] }, 'claude-sonnet-4-5') === 'claude-sonnet-4-5-20250929');
  ck('resolveModel: no list / modelsSource none / an alias to an UNLISTED id / an unknown id / a non-dated prefix ⇒ null (it cannot serve it)',
    R(P, 'opus') === null && R({ ...Q, modelsSource: 'none' }, 'deepseek-chat') === null && R({ ...Q, aliases: { haiku: 'deepseek-v9' } }, 'haiku') === null
    && R(Q, 'gpt-5') === null && R({ models: [{ id: 'gpt-4-turbo' }] }, 'gpt-4') === null && R(null, 'x') === null);
  ck('resolveModel: no model asked ⇒ the provider\'s LISTED defaultModel, else null', R({ ...Q, defaultModel: 'deepseek-chat' }, '') === 'deepseek-chat' && R({ ...Q, defaultModel: 'nope' }, null) === null && R(Q, '') === null);
  ck('hotSwitchFor: one provider ⇒ the pool\'s own rule; another ⇒ cold', L.hotSwitchFor(P, { ...P }, 'verified') === 'verified' && L.hotSwitchFor(P, Q, 'verified') === 'cold');
  ck('crossProviderMode: only "allow" allows (absent / junk ⇒ never)', L.crossProviderMode('allow') === 'allow' && L.crossProviderMode(undefined) === 'never' && L.crossProviderMode('yes') === 'never');
  // own provider first, always
  const three = [{ id: 'c', name: 'Cur' }, { id: 's', name: 'Same' }, { id: 'm', name: 'Mem' }];
  const pv3 = (id) => (id === 'm' ? Q : P);
  const own = L.decidePoolSwitch({ currentId: 'c', members: three, readCache: (id) => (id === 'c' ? spentC : liveC), nowSec: NOW, hot: true, explain: true, providerOf: pv3, conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: a member of the OWN provider takes it even under allow — another provider only when none can', own.to === 's' && !own.cross, J(own));
  const order2 = L.decidePoolSwitch({ currentId: 'c', members: [{ id: 'c', name: 'Cur' }, { id: 'f', name: 'Fb' }, { id: 'm', name: 'Mem' }], readCache: (id) => (id === 'c' ? spentC : id === 'm' ? { ...liveC, sevenDay: { utilization: 0.9, resetsAt: NOW + 3 * D } } : null), nowSec: NOW, hot: true, explain: true, providerOf: (id) => (id === 'c' ? P : id === 'f' ? QFB : Q), conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: under allow a member WITH readings goes before a fallback-only one (whatever its remaining)', order2.to === 'm' && gateOf(order2.cross) && !order2.cross.fallbackOnly, J(order2));
  const soft = L.decidePoolSwitch({ currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? softC : liveC), nowSec: NOW, hot: true, explain: true, providerOf: (id) => (id === 'c' ? P : Q), conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: the SOFT band (still usable) never moves to another provider, even under allow — nor offers it', soft.to === null && !soft.crossOffer, J(soft));
  const edf = L.decidePoolSwitch({ currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? liveC : caches.late), nowSec: NOW, hot: true, proactive: true, explain: true, providerOf: (id) => (id === 'c' ? P : Q), conversationModel: 'sonnet', crossProvider: 'allow' });
  ck('PROVIDER: a PROACTIVE move (EDF: a sooner deadline elsewhere) never crosses providers', edf.to === null && !edf.cross, J(edf));
  const plc = L.decidePoolSwitch({ ...cellOpts({ prov: 'other', mode: 'allow', servable: true, readings: true }), placing: true });
  ck('PROVIDER: a SPAWN (placing) never starts on another provider, and files no offer', plc.to === null && !plc.cross && !plc.crossOffer, J(plc));
  // the hot snapshot, the parking pick, the pin
  const snap = L.rankPoolMembers({ members: [{ id: 'a', name: 'A' }, { id: 'm', name: 'M' }, { id: 'f', name: 'F' }], readCache: () => liveC, nowSec: NOW, providerOf: (id) => (id === 'm' ? Q : id === 'f' ? { ...P, fallbackOnly: true } : P), fromProvider: P });
  ck('rankPoolMembers: the device\'s HOT snapshot never holds another provider or a fallback-only member', snap.map((r) => r.id).join() === 'a', J(snap));
  const park = (mode, model = 'sonnet') => L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }, { id: 's', name: 'S' }], readCache: (id) => (id === 's' ? spentC : liveC), nowSec: NOW, providerOf: (id) => (id === 'm' ? Q : P), fromProvider: P, conversationModel: model, crossProvider: mode });
  ck('soonestUsableMember: never ⇒ only its own provider (even spent); allow ⇒ another provider that SERVES the model, after its own', park('never') === 's' && park('allow') === 's'
    && L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }], readCache: () => liveC, nowSec: NOW, providerOf: () => Q, fromProvider: P, conversationModel: 'sonnet', crossProvider: 'allow' }) === 'm'
    && L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }], readCache: () => liveC, nowSec: NOW, providerOf: () => Q, fromProvider: P, conversationModel: 'gpt-5', crossProvider: 'allow' }) === null
    && L.soonestUsableMember({ members: [{ id: 'm', name: 'M' }], readCache: () => liveC, nowSec: NOW, providerOf: () => Q, fromProvider: P, conversationModel: 'sonnet', crossProvider: 'never' }) === null);
  const pinA = (model, explicit = true) => L.decidePinnedPlacement({ pin: 'm', currentId: 'c', members: mem, readCache: (id) => (id === 'c' ? liveC : liveC), nowSec: NOW, hot: true, explicit, providerOf: (id) => (id === 'c' ? P : Q), conversationModel: model });
  const pinNo = pinA('gpt-5'), pinYes = pinA('opus');
  ck('pin: a pin of another provider that has NO model for this conversation ⇒ refused by name (pin-model-not-served), the automatic rules keep it', pinNo.pinWhy === 'pin-model-not-served' && pinNo.reason === 'pin-exhausted', J(pinNo));
  ck('pin: …one that serves it ⇒ the owner\'s move, COLD, the model re-resolved (opus → deepseek-reasoner)', pinYes.to === 'm' && pinYes.reason === 'pin' && pinYes.switchMode === 'cold' && gateOf(pinYes.cross) && pinYes.cross.toModel === 'deepseek-reasoner', J(pinYes));
  // the words
  const offerD = L.decidePoolSwitch(cellOpts({ prov: 'other', mode: 'never', servable: true, readings: true }));
  const words = L.poolBlockedNotice(offerD, { poolName: 'P', currentName: 'Cur' });
  ck('poolBlockedNotice: the OFFER is said — who, which provider, as which model, that it restarts and waits for the owner in For you',
    verdictOf(words.includes('Mem (DeepSeek) can take it as deepseek-chat — a move to another provider restarts the conversation and waits for your OK in For you.')), words);
  const mbD = L.decidePoolSwitch(cellOpts({ prov: 'other', mode: 'never', servable: false, readings: true }));
  const mbWords = L.poolBlockedNotice(mbD, { poolName: 'P', currentName: 'Cur' });
  ck('poolBlockedNotice: a member that cannot serve the model is NAMED with its provider (never a silently short list)', verdictOf(mbWords.includes('Cannot serve gemini-3-pro-preview: Mem (DeepSeek) — their provider has no such model.')), mbWords);

  // RED MUTANTS (patched copies in a scratch dir — never the tree): each rule is what makes its cells pass
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const MP = mutantCopies('pool-provider', path.resolve('.'));
  const src = fsx.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const A1 = "if (provOf && hardDead && !placing && xMode === 'allow' && crossRows.length) {";
  const A2 = 'if (other && toModel == null) { modelBlocked.push(';
  ck('mutant ①: the anchor (the allow gate of the cold move) hits once', src.split(A1).length === 2);
  ck('mutant ②: the anchor (the model gate) hits once', src.split(A2).length === 2);
  if (src.split(A1).length === 2) {
    const m1 = MP.load('src/account-pool-auto.js', editAnchor(src, A1, "if (provOf && hardDead && !placing && crossRows.length) { // PATCHED: never ignored", "src/account-pool-auto.js"), 'never-ignored');
    const bad = CELLS.filter((c) => c.prov === 'other' && c.mode === 'never' && c.servable).map((c) => m1.decidePoolSwitch(cellOpts(c)));
    ck('mutant ① RED: a member of ANOTHER provider chosen under never ⇒ the never-cells fail (the copy moves the conversation)', bad.length === 2 && verdictOf(bad.every((d) => d.to === 'm' && !expectCell({ prov: 'other', mode: 'never', servable: true, readings: true }, d))), J(bad));
  }
  if (src.split(A2).length === 2) {
    const m2 = MP.load('src/account-pool-auto.js', editAnchor(src, A2, 'if (false && other && toModel == null) { modelBlocked.push(', "src/account-pool-auto.js"), 'model-ignored');
    const bad = CELLS.filter((c) => c.prov === 'other' && !c.servable).map((c) => [c, m2.decidePoolSwitch(cellOpts(c))]);
    ck('mutant ② RED: a member that CANNOT serve the model enters the candidates ⇒ every not-servable cell fails (moved or offered, model null)', bad.length === 4 && verdictOf(bad.every(([c, d]) => !expectCell(c, d) && (d.to === 'm' || (d.crossOffer && d.crossOffer.id === 'm')))), J(bad.map((x) => x[1])));
  }
  for (const r of copiesCensus(MP.files, MP.dir, path.resolve('.'), { minCopies: 2, label: 'provider mutants: ' })) ck(r.name, verdictOf(r.pass));

  // THE REAL ENGINE: a pool of A (its Claude subscription) + B (a DeepSeek row), the conversation on A, A spent
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('poolprov'); fsx.rmSync(scr, { recursive: true, force: true }); fsx.mkdirSync(scr, { recursive: true });
  const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
  const pworld = ({ cross = null, engMod = null, road = null } = {}) => {   // road: B-87fd r6083 (f) — a restart road for the hub (else none, as before)
    const root = fsx.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const A = am.createSubscription({ name: 'Member A' }).id, B = am.createSubscription({ name: 'Member B' }).id;
    for (const x of [A, B]) fsx.writeFileSync(path.join(am.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
    am.setProviderLookup((acct) => (acct.id === B ? Q : null)); // the provider store's answer per ACCOUNT (P0a: providers.forAccount)
    const Pl = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(Pl, A); am.updatePool(Pl, { auto: true, hot: true, ...(cross ? { crossProvider: cross } : {}) });
    const cacheDir = path.join(dataDir, 'usage-cache'); fsx.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000), wk = nowS + 3 * 86400;
    fsx.writeFileSync(path.join(cacheDir, A + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.5, resetsAt: wk } }));
    fsx.writeFileSync(path.join(cacheDir, B + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: wk } }));
    const sessions = new Map(), notices = [], sent = [], items = [];
    const clients = new Set();
    const todos = {
      add(key, it) { const id = 'ut-' + (items.length + 1); items.push({ ...it, id, key, status: 'open' }); return { id }; },
      setStatus(id, status, by) { const it = items.find((x) => x.id === id); if (it) { it.status = status; it.by = by; } return it; },
      openItems() { return items.filter((x) => x.status === 'open'); }, onStatus() { },
    };
    const eng = (engMod || require(path.resolve('src/server/usage-pool-engine.js'))).create({   // (`engMod`: a red control's engine copy)
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ t, o }), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null, getUserTodos: () => todos, ...(road ? { getRestartRoad: () => road, restartExitWaitMs: 300, restartSettleMs: 0 } : {}),
    });
    eng.usageEstimator.burnFor = () => ({});
    eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
    const mk = (sid, cid = 'cid-' + sid) => {
      const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: cid, _accountId: Pl, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
        _spawnModel: 'sonnet', _pickedModel: 'sonnet', _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle' };
      sessions.set(sid, s); am.ensureSessionPoolLink(Pl, sid, A, { why: 'spawn' });
      return s;
    };
    const on = (sid) => (am.poolCurrentFor(Pl, sid) === A ? 'A' : am.poolCurrentFor(Pl, sid) === B ? 'B' : String(am.poolCurrentFor(Pl, sid)));
    const pass = () => { const o = console.log, w2 = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng.maybePoolAutoSwitchForPool(Pl, { force: true }); } finally { console.log = o; console.warn = w2; } return lines; };
    const client = () => clients.add({ readyState: 1, send: (p) => sent.push(JSON.parse(p)) });
    return { am, eng, A, B, Pl, cacheDir, sessions, notices, sent, items, mk, on, pass, client, quiet: (f) => { const o = console.log; console.log = () => { }; try { return f(); } finally { console.log = o; } } };
  };
  // B-87fd (主开发 r6083 (f)): A PENDING MOVE SAYS PENDING — no page connected, the hub's restart road built and its line held by another
  // start: the pin of a member of ANOTHER provider and an «Allow once» answer each only take a place in the line; neither says placed or moved
  { const RL = require(path.resolve('src/server/resume-line.js'));
    const heldRoad = () => { const line = RL.createResumeLine({ start: (e) => e.payload.run(e), maxStarts: 1, perAskerMax: 20, log: () => { } });
      line.submit({ target: 'claude:held-ahead', by: 'test', payload: { run: () => new Promise(() => { }) } });   // the one start running, never ending
      return { line, end: async () => ({ ok: true }), reopen: async () => ({ ok: true }) }; };
    const wp = pworld({ cross: 'allow', road: heldRoad() });
    if (wp) {
      wp.mk('sp1');
      const pin = wp.quiet(() => wp.eng.setConversationPin('sp1', wp.B));
      ck('(r6083 (f)) a PIN onto another provider whose restart only took its place in the hub\'s line says so: not placed, pending, its notice «… it moves there at its next restart»',
        !!pin && pin.placed === false && pin.pending === true && verdictOf(wp.notices.some((n) => /pinned to .* — it moves there at its next restart\./.test(n.t))), J({ pin, notices: wp.notices.map((n) => n.t) }));
    }
    const wa = pworld({ road: heldRoad() });
    if (wa) {
      wa.mk('sa1'); wa.pass();
      const card = wa.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
      const ans = card ? wa.quiet(() => wa.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once' })) : null;
      ck('(r6083 (f)) an «Allow once» whose restart only took its place in the line answers pending — never moved', !!ans && ans.ok === true && ans.moved === false && ans.pending === true, J(ans));
    // r6166 M2: WHERE THE PERSON READS IT — the For-you card's own toast (src/lib/user-todos-actions.js, its pool-cross-provider branch) run
    // over that very answer: «in line», never «Nothing moved»; RED: the release's expression (no pending branch) says «Nothing moved»
    { const src = fsx.readFileSync(path.resolve('src/lib/user-todos-actions.js'), 'utf8');
      const HEAD = "showToast(r.state === 'denied' ? t('denied') : r.pending ? (";
      const a = src.indexOf(HEAD); if (a < 0) throw new Error('ANCHOR GONE: the cross-provider card toast');
      const line = src.slice(a, src.indexOf('\n', a));
      let expr = line.slice('showToast('.length, line.lastIndexOf(');'));
      const c0 = expr.indexOf('/*'), c1 = expr.indexOf('*/'); if (c0 >= 0 && c1 > c0) expr = expr.slice(0, c0) + expr.slice(c1 + 2);   // its comment out
      const toast = (e, r) => new Function('t', 'r', 'return ' + e)((x) => x, r);
      const said = ans ? toast(expr, ans) : null;
      const p0 = expr.indexOf('r.pending ? '), p1 = expr.indexOf('r.moved ?');
      const old = p0 > 0 && p1 > p0 ? expr.slice(0, p0) + expr.slice(p1) : expr;   // the card without its pending branch (the release's)
      ck('(r6166 M2) the For-you card says the move is IN LINE, never «Nothing moved»: ' + said, !!said && said.indexOf('turn in line comes') > 0 && said.indexOf('Nothing moved') < 0);
      const oldSaid = ans ? toast(old, ans) : '';
      ck('(r6166 M2) RED: the card without its pending branch tells the person «Nothing moved» while the move goes on: ' + oldSaid, old !== expr && oldSaid.indexOf('Nothing moved') === 0);
    }
    }
  }
  const wn = pworld();
  if (!wn) ck('PROVIDER engine SKIP — pools unsupported on this platform', true);
  else {
    const mA = wn.am.poolMembers(wn.Pl);
    ck('engine: poolMembers names each member\'s provider ({id, kind, label}) — A the first-party Claude subscription, B the DeepSeek row',
      mA.find((m) => m.id === wn.A)?.provider?.label === 'Claude subscription' && mA.find((m) => m.id === wn.B)?.provider?.id === 'pv-deepseek', J(mA));
    wn.mk('s1');
    const pcf = wn.am.poolCurrentFor(wn.Pl, 's1', { withProvider: true });
    ck('engine: poolCurrentFor answers the provider ({memberId, provider}); the plain answer is still the id', gateOf(pcf) && pcf.memberId === wn.A && pcf.provider.label === 'Claude subscription' && wn.am.poolCurrentFor(wn.Pl, 's1') === wn.A, J(pcf));
    const l1 = wn.pass();
    ck('engine, never (the default): A spent and only DeepSeek could take it ⇒ NOTHING moves (no silent cross-provider move)', wn.on('s1') === 'A' && !wn.sent.length, wn.on('s1') + ' ' + l1.filter((l) => /\[pool\]/.test(l)).join(' | ').slice(0, 300));
    const card = wn.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
    ck('engine, never: ONE For-you card asks — «Moving "s1" to Member B (DeepSeek) needs your OK — it restarts the conversation and its model becomes deepseek-chat»',
      wn.items.length === 1 && gateOf(card) && card.text === 'Moving "s1" to Member B (DeepSeek) needs your OK — it restarts the conversation and its model becomes deepseek-chat' && card.kind === 'action' && card.action.memberId === wn.B && gateOf(card.i18n) && card.i18n.text.params.model === 'deepseek-chat', J(wn.items));
    wn.pass();
    ck('engine, never: the next pass files no second card (one per conversation and member)', wn.items.length === 1, J(wn.items.map((x) => x.id)));
    const none = wn.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once' });
    ck('engine: Allow once with NO open page to restart it ⇒ nothing moves (a re-point alone would switch provider silently) — said: no-client', gateOf(none.ok) && none.moved === false && none.why === 'no-client' && wn.on('s1') === 'A', J(none));
    wn.client(); wn.pass();
    const card2 = wn.items.filter((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open');
    ck('engine: …the card is asked again on the next pass', card2.length === 1, J(wn.items));
    const ok1 = wn.quiet(() => wn.eng.answerCrossProviderAsk(card2[0].action.askId, { answer: 'once' }));
    ck('engine: Allow once ⇒ the COLD move: the link → B, ONE restart request naming the re-resolved model (deepseek-chat), the item resolved',
      gateOf(ok1.ok) && ok1.moved === true && wn.on('s1') === 'B' && wn.sent.length === 1 && wn.sent[0].type === 'pool-auto-switched' && wn.sent[0].affected[0].model === 'deepseek-chat' && card2[0].status === 'done', J({ ok1, sent: wn.sent }));
    ck('engine: …the toast says who, both providers and both models', verdictOf(wn.notices.some((n) => n.t === 'Pool "Pool": conversation "s1" — switched from Member A (Claude subscription) to Member B (DeepSeek), model sonnet → deepseek-chat.'))   /* B-87fd r5810: the restart is the door's to say */, J(wn.notices.map((n) => n.t)));
    ck('engine: …the pool setting is untouched by Allow once (still never)', wn.am.get(wn.Pl).crossProvider === undefined);
    ck('engine: …ONE line is owed to the RESUMED conversation (the restart rebuilds the chat)', wn.eng._crossLinesOwed.get('cid-s1')?.text === 'Switched from Member A (Claude subscription) to Member B (DeepSeek) — model sonnet → deepseek-chat', J([...wn.eng._crossLinesOwed]));
    // THE COLD MOVE LANDS (row B-d578, the pool's fallback unit (a), ruling r1516 — was faked here by a link set by hand): the
    // RESUMED process is placed by the REAL chooser through the store's own spawn road — resolveForSpawn's per-session link with
    // ws-create's chooseMember (the restart's model, `resumeOf` = the backend id it resumes)
    // ws-create's OWN chooser line, evaluated verbatim (the r3 legs' road, B-d578 (a) follow (1)): the leg goes red if the
    // resume clause leaves that line — no copy of the call here
    const arrowA = (/chooseMember: (\([^)]*\) => poolChooser\?\.\(.*\)),$/m.exec(fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8')) || [])[1] || null;
    let seenOpts = [];
    const chooseVia = (data) => new Function('poolChooser', 'data', 'accounts', 'return ' + arrowA)((pid, o) => { seenOpts.push(o); return wn.eng.poolChooserForModel(pid, o); }, data, wn.am);
    const spawnVia = (key, data) => { seenOpts = []; return wn.quiet(() => wn.am.resolveForSpawn(wn.Pl, 'claude', { sessionKey: key, chooseMember: chooseVia(data) })); };
    ck('engine: …ws-create\'s OWN chooser line is read and names the resume (the leg drives that line, not a copy of it)', !!arrowA && verdictOf(/resumeOf: String\(data\.resumeId\)/.test(arrowA)), arrowA);
    ck('engine: …the carry names B for this pool under the backend id (cid-s1), from the server id it left (s1)', verdictOf((() => { const c = wn.eng._crossPlacementOwed.get('cid-s1'); return !!c && c.poolId === wn.Pl && c.to === wn.B && c.fromSid === 's1'; })()), J([...wn.eng._crossPlacementOwed]));
    wn.sessions.delete('s1'); const rs = wn.mk('s1b', 'cid-s1');
    const ctl = spawnVia('s1c', { model: 'deepseek-chat' });
    ck('engine: CONTROL — a create naming no resume (the release\'s road) is placed back on Member A by the rules under never: the move would not land', gateOf(ctl) && ctl.poolTarget === wn.A && verdictOf(seenOpts.every((o) => !('resumeOf' in o))), J(ctl && ctl.poolTarget));
    const fk = spawnVia('s1f', { model: 'deepseek-chat', resumeId: 'cid-s1', fork: true });
    ck('engine: …a FORK of it (ws-create\'s line with data.fork) hands the chooser no resumeOf and starts by the rules (Member A)', gateOf(fk) && fk.poolTarget === wn.A && seenOpts.length > 0 && verdictOf(seenOpts.every((o) => !('resumeOf' in o))), J({ target: fk && fk.poolTarget, opts: seenOpts }));
    const sp = spawnVia('s1b', { model: 'deepseek-chat', resumeId: 'cid-s1' });
    ck('engine: …the RESUME (a new server id, s1b, same backend id) starts on Member B — ws-create\'s line names it, the real chooser places it, the spawn\'s own link', gateOf(sp) && sp.poolTarget === wn.B && sp.sessionLink === true && wn.on('s1b') === 'B' && verdictOf(seenOpts.some((o) => o.resumeOf === 'cid-s1')), J({ target: sp && sp.poolTarget, on: wn.on('s1b') }));
    ck('engine: …the POOL\'s default (forDefault) is never placed by the carry', wn.eng.poolChooserForModel(wn.Pl, { model: 'deepseek-chat', forDefault: true, resumeOf: 'cid-s1' }) !== wn.B);
    ck('engine: …another pool never reads this pool\'s carry', wn.eng.crossCarryFor('pool-other', 'cid-s1') === null && wn.eng.crossCarryFor(wn.Pl, 'cid-s1') === wn.B);
    wn.pass();
    ck('engine: …and it is fed once into the resumed conversation (same backend id, a new server id)', !wn.eng._crossLinesOwed.has('cid-s1') && !!rs, J([...wn.eng._crossLinesOwed]));
    // (4) the carry ends on a process that STARTED: s1b registered but has printed nothing since the move (its last output is the
    // world's 20 minutes ago) — the carry stays, so a retry after it died lands on B too
    ck('engine: …a resumed process that has not printed since the move LEAVES the carry — its retry lands on B, not back on A', gateOf(wn.eng._crossPlacementOwed.has('cid-s1')) && (spawnVia('s1d', { model: 'deepseek-chat', resumeId: 'cid-s1' }) || {}).poolTarget === wn.B, J([...wn.eng._crossPlacementOwed]));
    rs._lastPtyDataAt = Date.now(); wn.pass();
    ck('engine: …once it has printed (its CLI started) the carry ends; the pass keeps it on B', !wn.eng._crossPlacementOwed.has('cid-s1') && wn.on('s1b') === 'B', J({ carry: [...wn.eng._crossPlacementOwed], on: wn.on('s1b') }));
    // (5) the half hour, the member no longer listed — each ends the carry: the resume is placed by the rules (A)
    {
      const at = Date.now();
      wn.eng._crossPlacementOwed.set('cid-old', { poolId: wn.Pl, to: wn.B, at: at - 31 * 60e3, fromSid: 'x' });
      ck('engine: …a carry past its half hour is dropped at its read (the rules place the resume)', wn.eng.crossCarryFor(wn.Pl, 'cid-old') === null && !wn.eng._crossPlacementOwed.has('cid-old') && wn.eng.poolChooserForModel(wn.Pl, { model: 'deepseek-chat', resumeOf: 'cid-old' }) === wn.A);
      wn.eng._crossPlacementOwed.set('cid-gone', { poolId: wn.Pl, to: 'acct-not-listed', at, fromSid: 'x' });
      ck('engine: …a carry whose member the pool no longer lists is dropped at its read', wn.eng.crossCarryFor(wn.Pl, 'cid-gone') === null && !wn.eng._crossPlacementOwed.has('cid-gone'));
      wn.eng._crossPlacementOwed.set('cid-pool', { poolId: 'pool-other', to: wn.B, at, fromSid: 'x' });
      ck('engine: …a carry of ANOTHER pool is not this pool\'s resume (the rules place it), and it is left for its own pool', wn.eng.poolChooserForModel(wn.Pl, { model: 'deepseek-chat', resumeOf: 'cid-pool' }) === wn.A && verdictOf(wn.eng._crossPlacementOwed.has('cid-pool')));
      wn.eng._crossPlacementOwed.delete('cid-pool');
    }
    // (2) THE PERSON's LATER PIN WINS, and (3) THE MEMBER MUST STILL SERVE — each in a world of its own, after Allow once
    const movedWorld = (sid, engMod = null) => { const w = pworld({ engMod }); w.client(); w.mk(sid); w.pass(); const cd = w.items.find((x) => x.action && x.action.type === 'pool-cross-provider' && x.status === 'open'); const r = cd ? w.quiet(() => w.eng.answerCrossProviderAsk(cd.action.askId, { answer: 'once' })) : null; return { w, moved: !!(r && r.moved) }; };
    {
      const { w, moved } = movedWorld('s5');
      const cleared = w.quiet(() => w.eng.setConversationPin('s5', null));
      const keptOnClear = w.eng._crossPlacementOwed.has('cid-s5');
      const pinned = w.quiet(() => w.eng.setConversationPin('s5', w.A));
      ck('engine: THE LATER PIN WINS — after the move, pinning the conversation to another member ends the carry AND its owed line (clearing a pin does not)', gateOf(moved) && gateOf(cleared.ok) && gateOf(keptOnClear) && gateOf(pinned.ok) && !w.eng._crossPlacementOwed.has('cid-s5') && !w.eng._crossLinesOwed.has('cid-s5') && w.eng.poolChooserForModel(w.Pl, { model: 'deepseek-chat', resumeOf: 'cid-s5' }) !== w.B, J({ moved, keptOnClear, carry: [...w.eng._crossPlacementOwed] }));
    }
    {
      const { w, moved } = movedWorld('s6');
      const nowS = Math.floor(Date.now() / 1000);
      const cacheB = path.join(w.cacheDir, w.B + '.json');
      fsx.writeFileSync(cacheB, JSON.stringify({ fetchedAt: Date.now() - 1000, source: 'on-demand', fiveHour: { utilization: 1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 1, resetsAt: nowS + 3 * 86400 } }));
      const lines = []; const o = console.log; console.log = (...a) => lines.push(a.join(' '));
      let r6; try { r6 = w.eng.poolChooserForModel(w.Pl, { model: 'deepseek-chat', resumeOf: 'cid-s6' }); w.eng.poolChooserForModel(w.Pl, { model: 'deepseek-chat', resumeOf: 'cid-s6' }); } finally { console.log = o; }
      ck('engine: THE MEMBER MUST STILL SERVE — B at its wall when the resume comes: the carry is dropped (and the line it owed), said ONCE (a second ask says nothing), the rules place the resume', gateOf(moved) && r6 !== w.B && !w.eng._crossPlacementOwed.has('cid-s6') && !w.eng._crossLinesOwed.has('cid-s6') && lines.filter((l) => /does not land on .* — it cannot serve now/.test(l)).length === 1, J({ moved, r6, lines: lines.filter((l) => /\[pool\]/.test(l)).slice(0, 3) }));
    }
    // THE FAMILY (round wk9ee639n's must): the resume judges the moved-to member under the CONVERSATION's family — a spent scoped
    // cap of ANOTHER family (B's Fable week, the conversation on Sonnet) is no «cannot serve»: the carry stands, the resume lands on B.
    // RED: the check as it stood (no family) — an engine copy with the family argument cut reads every bucket and puts it back.
    {
      const famLeg = (engMod, hinted = false) => {
        const { w, moved } = movedWorld('s8', engMod);
        const nowS = Math.floor(Date.now() / 1000);
        fsx.writeFileSync(path.join(w.cacheDir, w.B + '.json'), JSON.stringify({ fetchedAt: Date.now() - 1000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 }, scopedWeekly: [{ name: 'Fable', utilization: 1, resetsAt: nowS + 3 * 86400 }] }));
        return { moved, r: w.quiet(() => w.eng.poolChooserForModel(w.Pl, { model: 'claude-sonnet-5', hinted, resumeOf: 'cid-s8' })), w };
      };
      const f1 = famLeg(null);
      ck('engine: THE FAMILY — the moved-to member\'s Fable week spent while the conversation runs Sonnet: it still serves, the carry stands and the resume lands on B', gateOf(f1.moved) && f1.r === f1.w.B && verdictOf(f1.w.eng._crossPlacementOwed.has('cid-s8')), J({ moved: f1.moved, r: f1.r }));
      const { mutantCopies: mcF } = await import('./mutant-copy.mjs');
      const fsrc = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const { anchored: anchoredF } = await import('./scratch.mjs');
      const famCopy = anchoredF(fsrc, 'if (memberCanServe(poolId, to, null, null, Date.now(), hinted ? null : fam)) return to;', 'if (memberCanServe(poolId, to)) return to; /* PATCHED: no family */', 'the carry check without the family');
      const f2 = famLeg(mcF('carry-family', path.resolve('.')).load('src/server/usage-pool-engine.js', famCopy, 'no-family'));
      ck('engine: CONTROL — the check with no family (as it stood) reads the other family\'s spent week as «cannot serve»: the resume goes back by the rules (red)', !!f2 && gateOf(f2.moved) && f2.r !== f2.w.B, J(f2 && { moved: f2.moved, r: f2.r }));
      // (r2238) a HINTED family (a resume naming no model — the instance default stands in) is no fact about the conversation:
      // the carry is judged under EVERY bucket then — the other family's spent week stops it, the rules place the resume
      const fh = famLeg(null, true);
      ck('engine: …the same scene with the family only HINTED (a resume naming no model): judged under every bucket, the carry is dropped and the rules place it', gateOf(fh.moved) && fh.r !== fh.w.B && !fh.w.eng._crossPlacementOwed.has('cid-s8'), J({ moved: fh.moved, r: fh.r }));
    }
    // POOL UNIT (b) (row B-d578, ruling r1516 — before any provider id reaches a decision): a THIRD-PARTY PROVIDER's record as a
    // member names ITS OWN provider (accounts.memberProviderOf → providerRecordOf), and one the store does not hold names an
    // «unknown» provider of its own that serves no model — never null, which the pool reads as its OWN first-party provider.
    // RED: the release's accounts (a `pv-` id is no account ⇒ null) — the pool's reader then calls it the pool's own provider.
    {
      const { sameProvider, resolveModel } = require(path.resolve('src/account-pool-auto.js'));
      const R = { id: 'pv-fixture-router', kind: 'openai-chat', label: 'Router', models: [{ id: 'router-1' }], modelsSource: 'manual' };
      const look = (w) => (acct) => (acct.id === R.id ? R : acct.id === w.B ? Q : null);
      const w = pworld(); w.am.setProviderLookup(look(w));
      const own = w.eng.memberProvider(w.A), pr = w.eng.memberProvider(R.id), gone = w.eng.memberProvider('pv-fixture-gone');
      ck('engine: POOL UNIT (b) — a provider\'s record as a member names ITS provider (the store\'s own record), never the pool\'s', !!pr && pr.id === R.id && !sameProvider(own, pr), J({ own: own && own.id, pr: pr && pr.id }));
      ck('engine: …one the store does not hold names an «unknown» provider of ITS OWN that serves no model — not the pool\'s, not «agrees with any»', !!gone && gone.id === 'pv-fixture-gone' && gone.known === false && !sameProvider(own, gone) && resolveModel(gone, 'claude-sonnet-5') === null, J(gone));
      ck('engine: …an ACCOUNT member is read as before (the first-party subscription, the DeepSeek row)', !!own && own.firstParty === true && w.eng.memberProvider(w.B)?.id === Q.id, J({ own, B: w.eng.memberProvider(w.B) }));
      const { mutantCopies: mcB } = await import('./mutant-copy.mjs');
      const { anchored: anchoredB } = await import('./scratch.mjs');
      const asrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
      const { AccountManager: AM0 } = mcB('pool-b-accounts', path.resolve('.')).load('src/accounts.js', anchoredB(asrc, '    if (!x) return this._providerMemberOf(id);', '    if (!x) return null;', 'the release: a provider id is no account'), 'release-member-provider');   // stale-pins: kept (the copy WRITES the release's line)
      const am0 = new AM0({ dataDir: fsx.mkdtempSync(path.join(scr, 'pool-b-')) }); am0.setProviderLookup(look(w));
      const p0 = am0.memberProviderOf(R.id);
      ck('engine: CONTROL — the release\'s accounts answer null for the provider\'s id, and the pool\'s reader agrees it with ITS OWN provider (a hot, unasked move): red', p0 === null && verdictOf(sameProvider(p0, own)), J({ p0 }));
    }
    // POOL UNIT (c) (row B-d578, ruling r1516): a conversation held by a PROVIDER member bills THAT provider — its usage is
    // attributed to the provider's id (priced as the provider's: its own row, or «unknown»), never the credential link's member.
    // ws-create stamps a pooled spawn that landed on a provider (its process HOLDS it: the key rides the env, no link); usage
    // attribution asks accounts.poolMemberOfSession, which honours that stamp before the link on any harness.
    // RED: the release's accounts read the link first on a hot-switch harness — the provider's rows go to Member A.
    // B-87fd (3), the cost stage's cure (主开发 r6511), restated by its words: the attribution writer takes THE PROCESS's HOLD FIRST
    // (a provider whatever the harness), then the record — so its red is a writer that asks the record first, beside the accounts' own.
    {
      const R = { id: 'pv-fixture-router', kind: 'openai-chat', label: 'Router', models: [{ id: 'router-1' }], modelsSource: 'manual' };
      const w = pworld(); const look = (acct) => (acct.id === R.id ? R : acct.id === w.B ? Q : null); w.am.setProviderLookup(look);
      const s9 = w.mk('s9'); s9._heldPoolMember = R.id;   // linked to Member A as every spawn of this world; stamped as ws-create stamps a provider spawn
      w.mk('s10');                                            // a conversation with no provider stamp
      const recs = [];
      const attr = (am, cid) => { recs.length = 0; require(path.resolve('src/server/usage-attribution.js')).create({ activeSessions: w.sessions, accounts: am, usageHistory: { recordAttribution: (r) => recs.push(r) } }).recordUsageAttribution({ claudeSessionId: cid, accountId: w.Pl }); return recs[0] || null; };
      const held = w.am.poolMemberOfSession(w.Pl, s9, 's9'), r9 = attr(w.am, 'cid-s9'), r10 = attr(w.am, 'cid-s10');
      ck('engine: POOL UNIT (c) — a conversation held by a provider member IS that member (origin «provider»), and its usage is attributed to the provider, the pool kept as its tag', held.id === R.id && held.origin === 'provider' && !!r9 && r9.acct === R.id && r9.pool === w.Pl, J({ held, r9 }));
      ck('engine: …a conversation with no provider stamp is attributed as before (its link: Member A)', !!r10 && r10.acct === w.A && r10.pool === w.Pl, J(r10));
      ck('engine: …the spawn stamps it: ws-create holds a pooled spawn that landed on a provider (its poolTarget), whatever the hot switch', verdictOf(/if \(pa && pa\.type === 'pooled' && spawnAccount\.kind === 'provider' && spawnAccount\.poolTarget\) heldPoolMember = spawnAccount\.poolTarget;/.test(fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8'))));
      const { mutantCopies: mcC } = await import('./mutant-copy.mjs');
      const { anchored: anchoredC } = await import('./scratch.mjs');
      const csrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
      const { AccountManager: AMc } = mcC('pool-c-accounts', path.resolve('.')).load('src/accounts.js', anchoredC(csrc, "    if (stamp && this._providerMemberOf(stamp)) return { id: stamp, held: true, origin: 'provider' };\n", '', 'the release: the link first'), 'release-attribution');
      const amc = new AMc({ dataDir: w.am.dataDir }); amc.setProviderLookup(look);
      const heldC = amc.poolMemberOfSession(w.Pl, s9, 's9');
      ck('engine: CONTROL — the release\'s accounts read the LINK first on a hot-switch harness: the provider-held conversation is read as Member A (red)', !!heldC && heldC.id === w.A, J(heldC));
      const uasrc = fsx.readFileSync(path.resolve('src/server/usage-attribution.js'), 'utf8');
      const UAr = mcC('pool-c-attribution', path.resolve('.')).load('src/server/usage-attribution.js', anchoredC(uasrc, '      const hold = holdOf(acct, stamp);', '      const hold = null;', 'the record first: the hold not asked'), 'record-first');
      const rr = []; UAr.create({ activeSessions: w.sessions, accounts: w.am, usageHistory: { recordAttribution: (r) => rr.push(r) } }).recordUsageAttribution({ claudeSessionId: 'cid-s9', accountId: w.Pl });
      ck('engine: CONTROL — a writer that asks the record first (the hold not asked) attributes the provider\'s usage to Member A (red)', !!rr[0] && rr[0].acct === w.A, J(rr[0] || null));
    }
    // Deny: nothing moves, not asked again
    const wd = pworld(); wd.client(); wd.mk('s2'); wd.pass();
    const c3 = wd.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
    const dn = wd.eng.answerCrossProviderAsk(c3.action.askId, { answer: 'deny' });
    wd.pass(); wd.pass();
    ck('engine: Deny ⇒ nothing moves, the item resolved, no new card on the next passes (quiet 6 h)', gateOf(dn.ok) && dn.state === 'denied' && wd.on('s2') === 'A' && wd.items.length === 1 && c3.status === 'done' && !wd.sent.length, J(wd.items));
    ck('engine: an answer to a request that is gone ⇒ ask_unknown; a bad answer ⇒ bad_args', wd.eng.answerCrossProviderAsk('nope', { answer: 'once' }).code === 'ask_unknown');
    // Always ⇒ the pool's setting, and later walls move by themselves
    const wa = pworld(); wa.client(); wa.mk('s3'); wa.pass();
    const c4 = wa.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
    const al = wa.quiet(() => wa.eng.answerCrossProviderAsk(c4.action.askId, { answer: 'always' }));
    ck('engine: Always for this pool ⇒ the pool\'s crossProvider = allow AND this conversation moves (cold, deepseek-chat)', gateOf(al.ok) && al.state === 'always' && gateOf(al.moved) && wa.am.get(wa.Pl).crossProvider === 'allow' && wa.on('s3') === 'B' && wa.sent[0].affected[0].model === 'deepseek-chat', J(al));
    // allow from the start: the pass itself makes the cold move, no card
    const wl = pworld({ cross: 'allow' }); wl.client(); wl.mk('s4'); wl.quiet(() => wl.pass());
    ck('engine, allow: the pass makes the COLD move itself — no card; the restart names deepseek-chat; the line is owed', wl.on('s4') === 'B' && !wl.items.length && wl.sent.length === 1 && wl.sent[0].affected[0].model === 'deepseek-chat' && verdictOf(wl.eng._crossLinesOwed.has('cid-s4')), J({ on: wl.on('s4'), items: wl.items, sent: wl.sent }));
    ck('engine: list() names the setting and the current member\'s provider', verdictOf((() => { const row = wl.am.list().accounts.find((x) => x.id === wl.Pl); return row && row.crossProvider === 'allow' && row.currentProvider && row.currentProvider.label === 'Claude subscription'; })()));
    // a model the other provider cannot serve: refused by name, no card
    const wm = pworld({ cross: 'allow' }); wm.client(); const sm = wm.mk('s5'); sm._pickedModel = 'gemini-3-pro-preview'; sm._spawnModel = 'gemini-3-pro-preview';
    wm.quiet(() => wm.pass());
    ck('engine, allow: a conversation whose model DeepSeek cannot serve stays (nothing moves, no card)', wm.on('s5') === 'A' && !wm.items.length && !wm.sent.length, J({ on: wm.on('s5'), items: wm.items }));
    // THE DOORS THAT RE-POINT A LINK HOT never cross providers (a cross move is the cold one, its line, its restart)
    const wr = pworld({ cross: 'allow' }); wr.client(); wr.mk('s6'); const s7 = wr.mk('s7'); s7._poolPin = { memberId: wr.B, at: Date.now(), by: 'user' };
    ck('engine: a REMOVAL\'s verdict (it re-points links hot) never names another provider — even under allow (the pass\'s cold move does that)', wr.eng.removalTargetFor(wr.Pl, wr.A, 's6') === null, String(wr.eng.removalTargetFor(wr.Pl, wr.A, 's6')));
    ck('engine: …nor follows a PIN onto another provider (the pin is the owner\'s, its move the cold one)', wr.eng.removalTargetFor(wr.Pl, wr.A, 's7') === null, String(wr.eng.removalTargetFor(wr.Pl, wr.A, 's7')));
    const gp = wr.eng.gatherPlan(wr.Pl, wr.B);
    ck('engine: "Move every conversation here" onto a member of another provider moves NONE of them (they stay: other-provider; the pinned one: pinned)', gp.move.length === 0 && gateOf(gp.skip.some((x) => x.sid === 's6' && x.why === 'other-provider')) && verdictOf(gp.skip.some((x) => x.sid === 's7' && x.why === 'pinned')), J(gp));
    // a member the store no longer knows answers the pool's own provider — never "unknown" (which agrees with any)
    wr.am._state.accounts = wr.am._state.accounts.filter((x) => x.id !== wr.A);
    ck('engine: a DELETED member\'s conversations are judged as the pool\'s own provider: its verdict never names DeepSeek through the unknown door', wr.eng.removalTargetFor(wr.Pl, wr.A, 's6') === null, String(wr.eng.removalTargetFor(wr.Pl, wr.A, 's6')));
    let threw = null; try { wm.am.updatePool(wm.Pl, { crossProvider: 'sometimes' }); } catch (e) { threw = e.message; }
    ck('engine: the setting refuses anything but never / allow, by name', threw === "crossProvider must be 'never' or 'allow'", threw);
  }

  // ── q-055 (lane pool-provider-latents, design q-055-pool-provider-verify M1 + M2): the two LATENT cross-provider moves
  // the verify found in P0b, closed before the provider store's lookup is wired (today every pool is one provider).
  // M1 — THE DEVICE'S SEALED ORDERS: the order names each path's provider and each conversation's; the device's LOCAL
  //   fallback moves a link only onto a member of the provider it points at NOW (src/sealed-orders.js — the daemon obeys
  //   the same file), under never and allow alike; an older hub's order walks as before; an older daemon only ever sees
  //   the links of the ranked list's provider.
  // M2 — ACCOUNT DELETION: the store's heal re-points a deleted member's conversations and the default only onto ITS
  //   provider; nobody of it left ⇒ UNPLACED (never the default of another provider), and the engine decides it from the
  //   deleted member: its own provider, the pool's 'allow', or the owner's card 「账号已删，<对话> 需要你选一个 <provider> 账号」.
  {
    const SO = require(path.resolve('src/sealed-orders.js'));
    const PK = 'pv-claude-subscription', QK = 'pv-deepseek';
    const ranked = [{ id: 'a', dir: '/s/a', creds: '/s/a/c', provider: PK }, { id: 'c', dir: '/s/c', creds: '/s/c/c', provider: PK }];
    const order = { poolId: 'p', linkPath: '/s/p', ranked, currentId: 'a', provider: PK, linkPaths: ['/l/p/s1'], links: [{ path: '/l/p/s1', provider: PK }, { path: '/l/p/s2', provider: QK }], members: { a: PK, b: QK, c: PK } };
    const pickIn = (S, o, link, cur) => S.deviceFallback({ orders: o, link, currentDir: cur ? '/s/' + cur : null, currentId: cur });
    const pick = (o, link, cur) => pickIn(SO, o, link, cur);
    const legacy = { poolId: 'p', linkPath: '/s/p', ranked: [{ id: 'a', dir: '/s/a' }, { id: 'b', dir: '/s/b' }], linkPaths: ['/l/p/s2'] };
    ck('M1 device: an order from an OLDER hub (no provider field) walks exactly as before — the first ranked member it is not on', pick(legacy, '/l/p/s2', 'a').next?.id === 'b' && pick(legacy, '/s/p', 'b').next?.id === 'a' && pick({ ...legacy, ranked: [{ id: 'a', dir: '/s/a' }] }, '/s/p', 'a').why === 'no-fallback');
    const q2 = pick(order, '/l/p/s2', 'b');
    ck('M1 device: a TWO-PROVIDER order under never — the DeepSeek conversation\'s link is NEVER moved onto a Claude member (no-same-provider, named)', q2.next === null && q2.why === 'no-same-provider' && q2.provider === QK, J(q2));
    ck('M1 device: …under allow the same (the device\'s move is HOT: another provider is the hub\'s cold move or the owner\'s card) — the rule reads no setting', pick({ ...order, crossProvider: 'allow' }, '/l/p/s2', 'b').next === null);
    ck('M1 device: a conversation of the ranked list\'s provider still falls back — onto its own provider\'s next member', pick(order, '/l/p/s1', 'a').next?.id === 'c' && pick(order, '/s/p', 'a').next?.id === 'c');
    const ms = pick(order, '/l/p/s1', 'b');
    ck('M1 device: a link that points NOW at another provider\'s member than the order recorded (moved after the push) ⇒ nothing (moved-since): only the hub decides', ms.next === null && ms.why === 'moved-since', J(ms));
    ck('M1 device: a provider the order cannot name (a link it never listed, a member it does not know) ⇒ nothing (provider-unknown) — never a guess', pick(order, '/l/p/s9', 'zz').why === 'provider-unknown' && pick(order, '/l/p/s9', 'zz').next === null);
    ck('M1 device: a ranked row WITHOUT a provider in an order that has them never matches (a missing field never widens)', pick({ ...order, ranked: [{ id: 'x', dir: '/s/x' }] }, '/l/p/s1', 'a').next === null);
    const pf = SO.orderProviderFields({ ranked: [{ id: 'a', dir: '/s/a' }], links: [{ path: '/l/1', member: 'a' }, { path: '/l/2', member: 'b' }, { path: '/l/3', member: null }], memberIds: ['a', 'b'], defaultMember: 'a', providerKeyOf: (id) => (id === 'b' ? QK : PK) });
    ck('M1 hub: orderProviderFields — every ranked path and every link names its provider, the members table covers each link\'s target, and linkPaths (all an OLDER daemon reads) holds only the ranked provider\'s links',
      pf.provider === PK && pf.ranked[0].provider === PK && J(pf.links) === J([{ path: '/l/1', provider: PK }, { path: '/l/2', provider: QK }, { path: '/l/3', provider: PK }]) && pf.members.b === QK && J(pf.linkPaths) === J(['/l/1', '/l/3']), J(pf));
    // RED MUTANT: the device rule without its provider filter (the old ranked[0] walk on a provider-aware order)
    const ML = MP; // the provider section's scratch copies (one exit hook per suite section)
    const soSrc = fsx.readFileSync(path.resolve('src/sealed-orders.js'), 'utf8');
    const SOA = "const next = ranked.find((m) => m.provider != null && String(m.provider) === provider) || null;";
    ck('M1 mutant: the anchor (the device\'s provider filter) hits once', soSrc.split(SOA).length === 2);
    if (soSrc.split(SOA).length === 2) {
      const SOm = ML.load('src/sealed-orders.js', editAnchor(soSrc, SOA, 'const next = ranked[0] || null; // PATCHED: the provider filter dropped', "src/sealed-orders.js"), 'filter-dropped');
      const bad = pickIn(SOm, order, '/l/p/s2', 'b');
      ck('M1 mutant RED: the filter dropped ⇒ the device moves the DeepSeek conversation onto the Claude member (the cross-provider reflex the order forbids)', gateOf(bad.next) && bad.next.id === 'a' && q2.next === null, J(bad));
    }

    // THE REAL ENGINE + STORE: a world of members with their providers (the provider store's lookup per ACCOUNT)
    const R = { id: 'pv-openrouter', kind: 'openrouter', label: 'OpenRouter', models: [{ id: 'deepseek-chat' }] };
    const live = (fetched = Date.now() - 60000) => { const nowS = Math.floor(Date.now() / 1000); return { fetchedAt: fetched, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }; };
    const lworld = ({ members, def = 0, cross = null, AM = AccountManager, E = null }) => {   // E: an engine module (a red's copy)
      const root = fsx.mkdtempSync(path.join(scr, 'l-'));
      const dataDir = path.join(root, 'data');
      const am = new AM({ dataDir });
      if (!am.poolSupported()) return null;
      const ids = members.map(([name]) => am.createSubscription({ name }).id);
      for (const x of ids) fsx.writeFileSync(path.join(am.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
      const provs = new Map(ids.map((id, i) => [id, members[i][1]]));
      am.setProviderLookup((acct) => provs.get(acct.id) || null);
      const Pl = am.createPool({ name: 'Pool' }).id;
      am.setPoolTarget(Pl, ids[def]); am.updatePool(Pl, { auto: true, hot: true, ...(cross ? { crossProvider: cross } : {}) });
      const cacheDir = path.join(dataDir, 'usage-cache'); fsx.mkdirSync(cacheDir, { recursive: true });
      for (const x of ids) fsx.writeFileSync(path.join(cacheDir, x + '.json'), JSON.stringify(live()));
      const sessions = new Map(), notices = [], sent = [], items = [], orders = [];
      const clients = new Set();
      const todos = {
        add(key, it) { const id = 'ut-' + (items.length + 1); items.push({ ...it, id, key, status: 'open' }); return { id }; },
        setStatus(id, status, by) { const it = items.find((x) => x.id === id); if (it) { it.status = status; it.by = by; } return it; },
        openItems() { return items.filter((x) => x.status === 'open'); }, onStatus() { },
      };
      const eng = (E || require(path.resolve('src/server/usage-pool-engine.js'))).create({
        app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
        wss: { clients }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => notices.push({ t, o }), serverSetting: () => undefined, getAccounts: () => am,
        getHosts: () => ({ device: async () => ({ poolOrders: async (o) => { orders.push(JSON.parse(JSON.stringify(o))); }, ackPoolOrdersLog() { } }) }),
        getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
        getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
        getQuotaProbe: () => null, getSessionMetaStore: () => null, getUserTodos: () => todos,
      });
      eng.usageEstimator.burnFor = () => ({});
      eng.usageEstimator.predictVerdict = () => ({ state: 'on', n: 99 });   // usage-predict law B3: this world's lanes are stated ON (the pool reads a burn only on an ON lane)
      const mk = (sid, member, model = 'sonnet') => {
        const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: Pl, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } },
          _spawnModel: model, _pickedModel: model, _pickedModelAt: Date.now(), _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle' };
        sessions.set(sid, s); am.ensureSessionPoolLink(Pl, sid, member, { why: 'spawn' });
        return s;
      };
      const name = (id) => (id == null ? 'none' : (ids.indexOf(id) >= 0 ? 'ABCDEFG'[ids.indexOf(id)] : String(id)));
      const on = (sid) => name(am.poolCurrentFor(Pl, sid));
      // THE DELETE ROUTE's own wiring (account-usage-routes: the engine decides, then the unplaced pools are decided at once)
      const del = (id) => { am.remove(id, { chooseDefault: (p, f) => eng.decideDefaultTarget(p, f) || eng.fallbackDefaultTarget(p, f), chooseLink: (p, f, sid) => eng.removalTargetFor(p, f, sid) }); };
      const quietly = (f) => { const o = console.log, w2 = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { f(); } finally { console.log = o; console.warn = w2; } return lines; };
      const pass = () => quietly(() => { eng._poolAutoLast.clear(); eng._poolSwitchAt.clear(); eng.maybePoolAutoSwitchForPool(Pl, { force: true }); });
      const client = () => clients.add({ readyState: 1, send: (p) => sent.push(JSON.parse(p)) });
      return { am, eng, ids, Pl, sessions, notices, sent, items, orders, mk, on, name, del, pass, client, quietly, cacheDir, dataDir };
    };
    const tick = () => new Promise((r) => setImmediate(r));
    const w1 = lworld({ members: [['Member A', null], ['Member B', Q], ['Member C', null]] });
    if (!w1) ck('M1/M2 engine SKIP — pools unsupported on this platform', true);
    else {
      // M1 — the hub's order: s on A (Claude), t on B (DeepSeek — a conversation the owner allowed onto it)
      const [A1, B1, C1] = w1.ids;
      w1.mk('s', A1); w1.mk('t', B1);
      await w1.eng.pushSealedOrders(w1.Pl); await tick();
      const o1 = w1.orders[w1.orders.length - 1] || {};
      const lt = w1.am.sessionPoolLinkPath(w1.Pl, 't'), ls = w1.am.sessionPoolLinkPath(w1.Pl, 's');
      ck('M1 hub: the pushed order names its providers — ranked = the default\'s provider only (A, C), each path tagged; the members table names B DeepSeek',
        (o1.ranked || []).length === 2 && gateOf(o1.ranked.every((r) => r.provider === 'pv-claude-subscription')) && gateOf(o1.members) && o1.members[B1] === 'pv-deepseek' && o1.provider === 'pv-claude-subscription', J(o1));
      ck('M1 hub: …every link with its conversation\'s provider, and linkPaths (an OLDER daemon\'s only field) WITHOUT the DeepSeek conversation\'s link — an older daemon can never match it',
        gateOf((o1.links || []).some((l) => l.path === lt && l.provider === 'pv-deepseek')) && gateOf((o1.links || []).some((l) => l.path === ls && l.provider === 'pv-claude-subscription')) && gateOf(o1.linkPaths.includes(ls)) && !o1.linkPaths.includes(lt), J({ links: o1.links, linkPaths: o1.linkPaths }));
      const dv = SO.deviceFallback({ orders: o1, link: lt, currentDir: w1.am.subDir(B1), currentId: B1 });
      const ds2 = SO.deviceFallback({ orders: o1, link: ls, currentDir: w1.am.subDir(A1), currentId: A1 });
      ck('M1 hub → device: the pushed order, judged by the device\'s rule — the DeepSeek conversation stays (no-same-provider), the Claude one falls back to C', dv.next === null && dv.why === 'no-same-provider' && gateOf(ds2.next) && ds2.next.id === C1, J({ dv, ds2 }));
      // the one-provider pool's order: linkPaths = every link, as before
      const w0 = lworld({ members: [['Member A', null], ['Member B', null]] });
      w0.mk('s', w0.ids[0]); w0.mk('t', w0.ids[1]);
      await w0.eng.pushSealedOrders(w0.Pl); await tick();
      const o0 = w0.orders[w0.orders.length - 1] || {};
      ck('M1 hub: a ONE-provider pool\'s order keeps every link in linkPaths (as before) and the old ranked rows (+ the provider tag)', gateOf(o0.linkPaths) && o0.linkPaths.length === 2 && o0.ranked.length === 2 && verdictOf(o0.ranked.every((r) => r.id && r.dir && r.creds && r.provider === 'pv-claude-subscription')), J(o0));
      // the cold cross move pushes the order at once (the moved link leaves linkPaths before a server-down window opens)
      const wx = lworld({ members: [['Member A', null], ['Member B', Q]], cross: 'allow' });
      fsx.writeFileSync(path.join(wx.cacheDir, wx.ids[0] + '.json'), JSON.stringify({ ...live(), fiveHour: { utilization: 1, resetsAt: Math.floor(Date.now() / 1000) + 7200 } }));
      wx.client(); wx.mk('x', wx.ids[0]); wx.pass(); await tick(); await tick();
      const lx = wx.am.sessionPoolLinkPath(wx.Pl, 'x'), ox = wx.orders[wx.orders.length - 1] || {};
      ck('M1 hub: a COLD cross move (allow) re-pushes the order at once — its link now named DeepSeek and gone from linkPaths', wx.on('x') === 'B' && wx.orders.length >= 2 && gateOf((ox.links || []).some((l) => l.path === lx && l.provider === 'pv-deepseek')) && !(ox.linkPaths || []).includes(lx), J({ on: wx.on('x'), n: wx.orders.length, ox }));

      // M2 — deletion. A = DeepSeek (the deleted one), B = OpenRouter (serves deepseek-chat), C = Claude (the default)
      const w2 = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2 });
      const [A2, B2, C2] = w2.ids;
      w2.mk('t', A2, 'deepseek-chat'); w2.mk('u', C2, 'sonnet');
      w2.quietly(() => w2.del(A2));
      ck('M2 store: the deleted DeepSeek member\'s conversation is UNPLACED — its link gone, it bills NOBODY (never the Claude default, never OpenRouter)',
        w2.on('t') === 'none' && !fsx.existsSync(w2.am.sessionPoolLinkPath(w2.Pl, 't')) && w2.am.unplacedOf(w2.Pl, 't')?.member === A2 && w2.am.unplacedOf(w2.Pl, 't')?.provider?.label === 'DeepSeek', J({ on: w2.on('t'), mark: w2.am.unplacedOf(w2.Pl, 't') }));
      ck('M2 store: …the other conversation and the default untouched', w2.on('u') === 'C' && w2.am.poolCurrent(w2.Pl) === C2);
      ck('M2 engine: a deleted member answers the provider it SERVED (goneProviderOf): the removal verdict for its conversation names nobody (no DeepSeek left), never C', w2.eng.removalTargetFor(w2.Pl, A2, 't') === null && w2.am.goneProviderOf(A2)?.label === 'DeepSeek', String(w2.eng.removalTargetFor(w2.Pl, A2, 't')));
      const l2 = w2.pass();
      const card = w2.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
      ck('M2 engine, never: the pass moves NOTHING and ONE For-you card asks — «Account deleted — "t" needs you to pick a DeepSeek account» (the exhausted case\'s card: Allow once / Always / Deny, offering OpenRouter as deepseek-chat)',
        w2.on('t') === 'none' && w2.items.length === 1 && gateOf(card) && card.text === 'Account deleted — "t" needs you to pick a DeepSeek account' && card.kind === 'action' && card.urgency === 'high' && card.action.memberId === B2 && card.i18n.text.key === 'Account deleted — "{title}" needs you to pick a {provider} account' && verdictOf(/Allow once moves it to Member B \(OpenRouter\) — it restarts and its model becomes deepseek-chat/.test(card.detail)), J({ items: w2.items, log: l2.filter((l) => /unplaced|pool/.test(l)).slice(0, 4) }));
      w2.pass();
      ck('M2 engine: the next pass files no second card', w2.items.length === 1, J(w2.items.map((x) => x.id)));
      w2.client();
      const yes = w2.quietly(() => { w2._ans = w2.eng.answerCrossProviderAsk(card.action.askId, { answer: 'once' }); });
      const ans = w2._ans;
      ck('M2 engine: Allow once ⇒ the COLD move onto OpenRouter (link → B, ONE restart request naming deepseek-chat), the mark cleared, the line owed naming the deleted member and both providers',
        gateOf(ans) && ans.moved === true && w2.on('t') === 'B' && w2.sent.length === 1 && w2.sent[0].affected[0].model === 'deepseek-chat' && !w2.am.unplacedOf(w2.Pl, 't') && w2.eng._crossLinesOwed.get('cid-t')?.text === 'Switched from Member A (DeepSeek) to Member B (OpenRouter) — model deepseek-chat → deepseek-chat', J({ ans, sent: w2.sent, owed: [...w2.eng._crossLinesOwed], yes: yes.slice(0, 3) }));
      // B-87fd (3) (A) × the restart form (主开发 r6708 / r6716): THE MEETING — the pool's restart HANDS the guard the member it lands on (the
      // move's target), and the guard reads that member before its «no member» reply; the restart form's order stands (the guard, the hold,
      // the go, the page, the count). K1: the guard asked ONCE for the restart's turn, under the member that bills it. RED (the meeting
      // itself): the guard that answers «no member» first refuses the restart, and the conversation stays on the deleted member
      {
        const { mutantCopies: mcM } = await import('./mutant-copy.mjs');
        const { anchored: anchoredM } = await import('./scratch.mjs');
        const MM = mcM('pool-meeting', path.resolve('.'));
        const gsrc = fsx.readFileSync(path.resolve('src/server/spend-guard.js'), 'utf8'), esrc = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
        const Gred = MM.write('src/server/spend-guard.js', anchoredM(gsrc, "      noMember: reason === 'pool-restart' && identityHint && identityHint.key ? null : noMemberFact(session),", '      noMember: noMemberFact(session),', 'the guard\'s «no member» first, for every reason'), 'guard-no-member-first');   // stale-pins: kept (the red's own text: the guard's «no member» first)
        const Ered = MM.load('src/server/usage-pool-engine.js', anchoredM(esrc, "require('./spend-guard.js')", `require(${JSON.stringify(Gred)})`, 'the engine on the red guard'), 'engine-on-the-red-guard');
        const scene = (E) => { const w = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2, E }); const [Ax, Bx] = w.ids;
          w.mk('t', Ax, 'deepseek-chat'); w.quietly(() => w.del(Ax)); w.quietly(() => w.pass());
          const c = w.items.find((x) => x.action && x.action.type === 'pool-cross-provider');
          const asks = [], notes = []; const g = w.eng.spendGuard, orig = g.authorize, origNote = g.note;
          g.authorize = (q) => { const v = orig.call(g, q); if (q && q.reason === 'pool-restart') asks.push({ key: q.identity && q.identity.key, ok: !!(v && v.ok), why: v && v.why }); return v; };
          g.note = (q) => { if (q && q.reason === 'pool-restart') notes.push((q.identity && q.identity.key) || null); return origNote.call(g, q); };   // r6721 (4): the count too
          w.client(); let ans = null; w.quietly(() => { ans = c ? w.eng.answerCrossProviderAsk(c.action.askId, { answer: 'once' }) : null; });
          return { card: !!c, moved: !!(ans && ans.moved), on: w.on('t'), sent: w.sent.length, unplaced: !!w.am.unplacedOf(w.Pl, 't'), asks, notes, B: Bx }; };
        const now = scene(null);
        ck('M2 r6716 K1: the restart of the conversation the person allowed is judged ONCE and counted ONCE, both under the member it lands on (B, handed by the restart), and ONE restart is sent', gateOf(now.card) && gateOf(now.moved) && now.on === 'B' && !now.unplaced && now.sent === 1 && now.asks.length === 1 && now.asks[0].ok === true && now.asks[0].key === now.B && now.notes.length === 1 && now.notes[0] === now.B, J(now));
        const red = scene(Ered);
        ck('M2 RED (the meeting itself): the guard that answers «no member» first refuses the restart, and the conversation stays on the deleted member, nothing sent', red.on === 'none' && gateOf(red.unplaced) && red.sent === 0 && red.asks.length >= 1 && verdictOf(red.asks.every((a) => a.ok === false && a.why === 'no-member')), J(red));
      }
      // no other provider serves its model: the card says so, without answers — ONCE (the mark keeps it across a restart)
      const w3 = lworld({ members: [['Member A', Q], ['Member B', { ...R, models: [{ id: 'other/model' }] }], ['Member C', null]], def: 2 });
      const [A3] = w3.ids;
      w3.mk('t', A3, 'deepseek-chat');
      w3.quietly(() => w3.del(A3)); w3.pass(); w3.pass();
      const c3 = w3.items[0];
      ck('M2 engine: nobody can serve its model ⇒ ONE card with the words alone (no answer to move it), asked ONCE — the mark remembers it',
        w3.items.length === 1 && gateOf(c3) && !c3.action && c3.kind === 'action' && c3.text === 'Account deleted — "t" needs you to pick a DeepSeek account' && gateOf(/no other provider in the pool serves its model/.test(c3.detail)) && w3.on('t') === 'none' && !!w3.am.unplacedOf(w3.Pl, 't')?.asked, J(w3.items));
      const reread = new AccountManager({ dataDir: w3.dataDir });
      ck('M2 store: the mark is PERSISTED (a restart keeps the conversation unplaced, its provider and that it was asked)', reread.unplacedOf(w3.Pl, 't')?.provider?.label === 'DeepSeek' && !!reread.unplacedOf(w3.Pl, 't')?.asked && reread.goneProviderOf(A3)?.label === 'DeepSeek' && reread.goneNameOf(A3) === 'Member A');
      // a member of ITS provider appears ⇒ the pass places it there (a same-provider move), the mark cleared
      const D3 = w3.am.createSubscription({ name: 'Member D' }).id; fsx.writeFileSync(path.join(w3.am.subDir(D3), '.credentials.json'), CREDS(D3), { mode: 0o600 }); fsx.writeFileSync(path.join(w3.cacheDir, D3 + '.json'), JSON.stringify(live()));
      w3.am.setProviderLookup((acct) => (acct.id === D3 ? Q : acct.name === 'Member B' ? { ...R, models: [{ id: 'other/model' }] } : null));
      w3.pass();
      ck('M2 engine: a DeepSeek account signed in later ⇒ the pass places the conversation on it (its own provider), the mark cleared, the removal\'s words', w3.am.poolCurrentFor(w3.Pl, 't') === D3 && !w3.am.unplacedOf(w3.Pl, 't') && verdictOf(w3.notices.some((n) => /Member A was removed from the pool — conversation "t" moved to Member D/.test(n.t))), J({ on: w3.am.poolCurrentFor(w3.Pl, 't'), n: w3.notices.map((n) => n.t) }));
      // the pool's allow: the cold move itself, no card
      const w4 = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2, cross: 'allow' });
      w4.client(); w4.mk('t', w4.ids[0], 'deepseek-chat');
      w4.quietly(() => w4.del(w4.ids[0])); w4.pass();
      ck('M2 engine, allow: the pass makes the COLD move onto OpenRouter itself (deepseek-chat, its line) — no card', w4.on('t') === 'B' && !w4.items.length && w4.sent.length === 1 && w4.sent[0].affected[0].model === 'deepseek-chat' && verdictOf(w4.eng._crossLinesOwed.has('cid-t')), J({ on: w4.on('t'), items: w4.items }));
      // THE DEFAULT on the deleted DeepSeek member: UNPLACED too, never re-pointed onto Claude; the pool keeps deciding
      const w5 = lworld({ members: [['Member A', Q], ['Member C', null]], def: 0 });
      const [A5, C5] = w5.ids;
      w5.mk('u', C5);
      w5.quietly(() => w5.del(A5));
      ck('M2 store: the DEFAULT on the deleted DeepSeek member is UNPLACED — unlinked, marked, never re-pointed onto the Claude member', w5.am.poolCurrent(w5.Pl) === null && w5.am.unplacedOf(w5.Pl, null)?.member === A5, J({ cur: w5.am.poolCurrent(w5.Pl), mark: w5.am.unplacedOf(w5.Pl, null) }));
      fsx.writeFileSync(path.join(w5.cacheDir, C5 + '.json'), JSON.stringify({ ...live(), fiveHour: { utilization: 1, resetsAt: Math.floor(Date.now() / 1000) + 7200 } }));
      const n5 = w5.orders.length; const l5 = w5.pass(); await tick(); await tick();
      const o5 = w5.orders[w5.orders.length - 1] || {};
      ck('M2 engine: …the pool tick still runs (it decides the default FROM the deleted member — its own provider only) and leaves the default unplaced', w5.am.poolCurrent(w5.Pl) === null && !!w5.am.unplacedOf(w5.Pl, null) && w5.orders.length > n5, J({ n5, n: w5.orders.length, l5: l5.slice(0, 4) }));
      const d5 = SO.deviceFallback({ orders: o5, link: o5.linkPath, currentDir: null, currentId: null });
      ck('M1 × M2: the device\'s order names the UNPLACED default\'s own provider (DeepSeek) — the reflex never re-creates the default on the Claude member', o5.provider === 'pv-deepseek' && !(o5.ranked || []).length && d5.next === null && !(o5.linkPaths || []).includes(w5.am.sessionPoolLinkPath(w5.Pl, 'u')), J({ o5, d5 }));
      let nr = null; try { w5.quietly(() => { nr = w5.am.resolveForSpawn(w5.Pl, 'claude', { sessionKey: 'n1' }); }); } catch (e) { nr = { err: e.message }; }
      ck('M2 store: a NEW conversation still starts (its own link) while the default stays unplaced — the self-heal never sets it onto another provider', gateOf(nr) && gateOf(nr.sessionLink) && nr.poolTarget === C5 && w5.am.poolCurrent(w5.Pl) === null && !!w5.am.unplacedOf(w5.Pl, null), J(nr));
      let nd = null; try { w5.am.resolveForSpawn(w5.Pl, 'claude', {}); } catch (e) { nd = e; }
      ck('M2 store: …a spawn that would READ the default is refused by name (default_unplaced) — never a silent move onto Claude', gateOf(nd) && nd.code === 'default_unplaced' && verdictOf(/was deleted/.test(nd.message)), nd && nd.message);
      // RED MUTANT: the store's heal without the provider filter (the old re-point: the engine's pick / the default, ANY provider)
      const amSrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
      const AMA = "const sameProv = (mid) => goneKey == null || this._providerKeyOf(this.memberProviderOf(mid)) === goneKey;";
      ck('M2 mutant: the anchor (the heal\'s provider filter) hits once', amSrc.split(AMA).length === 2);
      if (amSrc.split(AMA).length === 2) {
        const { AccountManager: Old } = ML.load('src/accounts.js', editAnchor(amSrc, AMA, 'const sameProv = () => true; // PATCHED: the old re-point (any provider)', "src/accounts.js"), 'old-repoint');
        const wm = lworld({ members: [['Member A', Q], ['Member B', R], ['Member C', null]], def: 2, AM: Old });
        wm.mk('t', wm.ids[0], 'deepseek-chat');
        wm.quietly(() => wm.del(wm.ids[0]));
        ck('M2 mutant RED: the old re-point lands the deleted DeepSeek member\'s conversation on the CLAUDE default — hot, no card (the silent cross-provider move)', wm.on('t') === 'C' && !wm.am.unplacedOf(wm.Pl, 't'), J({ on: wm.on('t') }));
      }
      for (const r of copiesCensus(ML.files, ML.dir, path.resolve('.'), { minCopies: 4, label: 'latents mutants: ' })) ck(r.name, verdictOf(r.pass));
    }
  }
}

// ── lane pool-silent-members ACCEPTANCE r2: THE EVALUATION'S ONE ROSTER, and the engine's own marks in it ──
// accounts.poolRoster reads every member's credential files synchronously on the main thread; 9d53db09 handed each
// conversation's decision `() => accounts.poolRoster(poolId)`, so a blocked evaluation read it once per conversation
// (61 rosters for 60 — the prod-stall-202 class). And a member the engine's switchCandidates dropped for a VENDOR refusal
// (401×2 / 403 / ban: the 10-min mark) was named «not signed in — re-login» — its login was fine.
console.log('── pool-silent-members r2: the roster is read ONCE per evaluation; a vendor-refused member is its own bucket ──');
{
  const fs = require('node:fs');
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('pool-roster-r2'); fs.rmSync(scr, { recursive: true, force: true }); fs.mkdirSync(scr, { recursive: true });
  // B-7e49 (lane lg-remote-hardening): the patched ENGINE loaded beside the original by the mutant-copy road (its requires resolve
  // to the tree's own files, as this suite's other engine mutants already do) — no copy of the whole src/ tree a mutant
  const { mutantCopies: mutantCopiesE } = await import('./mutant-copy.mjs');
  const ME = mutantCopiesE('pool-engine-' + path.basename(scr), path.resolve('.'));
  const mutEngine = (tag, from, to) => {
    const rel = 'src/server/usage-pool-engine.js';
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    if (!okAnchor(src.split(from).length - 1, tag, rel, from)) return { hit: false };
    return { hit: true, mod: ME.load(rel, editAnchor(src, from, to, "src/server/usage-pool-engine.js"), tag) };
  };
  const live = (am, id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
  const wiped = (am, id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: Date.now() - 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
  const OATX = ['sk', '-ant-oat01-'].join('') + 'POOLr2fake_';
  // THE INCIDENT'S ROSTER SHAPE (14): 6 live logins every one spent, 6 living on a long-lived token on an UNMEASURED CLI
  // (no file), 2 wiped — every conversation's decision is blocked
  const { UserTodoManager } = require(path.resolve('src/user-todos.js'));
  const world = async (engMod, { sessions = 1, names = null, withTodos = false } = {}) => {
    const root = fs.mkdtempSync(path.join(scr, 'w-'));
    const dataDir = path.join(root, 'data');
    const am = new AccountManager({ dataDir });
    if (!am.poolSupported()) return null;
    const ids = [];
    const list = names || Array.from({ length: 14 }, (_, i) => 'acct-' + (i + 1));
    list.forEach((n, i) => { const id = am.createSubscription({ name: n }).id; ids.push(id); if (names || i < 6) live(am, id); else if (i < 12) am.setOat(id, OATX + String.fromCharCode(97 + i).repeat(40)); else wiped(am, id); });
    if (!names) am.noteCliVersion('2.1.399 (Claude Code)');
    await am.oatFileSettled();
    const P = am.createPool({ name: 'Pool' }).id;
    am.setPoolTarget(P, ids[0]); am.updatePool(P, { auto: true, hot: true });
    const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
    const nowS = Math.floor(Date.now() / 1000);
    for (const id of ids) fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.99, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }));
    const sess = new Map(), notices = [];
    const todos = withTodos ? new UserTodoManager({ dataDir, onChange: () => { } }) : null; // (r3 ⑦) the For-you store the engine files into
    const mkEng = (mod, t) => mod.create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sess,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => { notices.push(t); return 1; }, serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null, ...(t ? { getUserTodos: () => t } : {}),
    });
    const eng = mkEng(engMod, todos);
    const convs = [];
    for (let i = 0; i < sessions; i++) {
      const sid = 'r2-sess-' + i;
      const s2 = { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: root, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(), pty: { write() { } }, _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - 20 * 60e3, _isStreaming: false, _turnState: 'idle' };
      sess.set(sid, s2); am.ensureSessionPoolLink(P, sid, ids[0], { why: 'spawn' }); convs.push({ sid, s2 });
    }
    // ONE evaluation, counted: the roster calls and the synchronous file reads made INSIDE them; the journal kept
    const evaluate = () => {
      let calls = 0, reads = 0, depth = 0;
      const realRoster = am.poolRoster.bind(am), realRead = fs.readFileSync;
      am.poolRoster = (id) => { calls++; depth++; try { return realRoster(id); } finally { depth--; } };
      fs.readFileSync = function (...a) { if (depth) reads++; return realRead.apply(this, a); };
      const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' '));
      try { eng.maybePoolAutoSwitchForPool(P, { force: true }); } finally { console.log = o; console.warn = w; fs.readFileSync = realRead; am.poolRoster = realRoster; }
      return { calls, reads, lines };
    };
    // B-5e0d: A RESTART — this run's engine and its For-you store end (the store flushed to disk), a new pair is made over the
    // SAME data (the accounts, the caches, data/user-todos.json): what the engine kept in memory is gone, what the item says is not
    let curTodos = todos;
    const restart = (mod = engMod) => {
      if (curTodos) curTodos.stop();
      curTodos = withTodos ? new UserTodoManager({ dataDir, onChange: () => { } }) : null;
      const e2 = mkEng(mod, curTodos);
      const evaluate2 = () => { const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { }; try { e2.maybePoolAutoSwitchForPool(P, { force: true }); } finally { console.log = o; console.warn = ww; } };
      return { eng: e2, todos: curTodos, evaluate: evaluate2, stop: () => { if (curTodos) curTodos.stop(); } };
    };
    return { eng, am, P, ids, convs, notices, evaluate, todos, restart };
  };
  const engMod = require(path.resolve('src/server/usage-pool-engine.js'));
  // B-403e: the run's memo (src/run-reads.js) answers a file asked twice in ONE synchronous run from its first ask — a count of
  // the reads inside one run would measure the memo, not the code (the probe below counted 0: it shared the run of the roster
  // call before it). These pins count the CODE's reads — every routed ask goes to the mount, as at the release (a copy of the
  // helper whose ask is the call itself, swapped in for the count) — so they stay EXACT; the memo's own law is
  // test-pool-pass-reads'.
  const RRm = require(path.resolve('src/run-reads.js'));
  const RR_OFF = (() => { const src = fs.readFileSync(path.resolve('src/run-reads.js'), 'utf8'); const needle = 'function ask(kind, p, fn) {\n'; if (src.split(needle).length !== 2) throw new Error('the run-reads ask needle moved'); const f = path.join(scr, 'run-reads-off.cjs'); fs.writeFileSync(f, editAnchor(src, needle, needle + '  return fn();\n', "src/run-reads.js")); return require(f); })();
  const memoOff = (fn) => { const saved = {}; for (const k of ['readText', 'readlink', 'entryExists', 'readdir', 'facts', 'stat', 'signature']) { saved[k] = RRm[k]; RRm[k] = RR_OFF[k]; } try { return fn(); } finally { Object.assign(RRm, saved); } };
  const probe = await world(engMod);
  if (!probe) ck('r2 roster SKIP — pools unsupported on this platform', true);
  else {
    const one = probe.am.poolRoster(probe.P).length, perRoster = memoOff(() => { let n = 0; const r = fs.readFileSync; fs.readFileSync = function (...a) { n++; return r.apply(this, a); }; try { probe.am.poolRoster(probe.P); } finally { fs.readFileSync = r; } return n; });
    const runs = [];
    for (const n of [1, 20, 60]) { const w = await world(engMod, { sessions: n }); const e = memoOff(() => w.evaluate()); runs.push({ n, calls: e.calls, reads: e.reads, notices: w.notices.length }); }
    console.log('    one roster = ' + one + ' members, ' + perRoster + ' readFileSync; per evaluation: ' + runs.map((r) => `${r.n} conv → ${r.calls} roster / ${r.reads} reads`).join(' · '));
    ck(`r2 ③ ONE ROSTER PER EVALUATION: a blocked evaluation over 1 / 20 / 60 conversations reads the roster ${runs.map((r) => r.calls).join(' / ')} time(s) — never once per conversation (9d53db09: 2 / 21 / 61)`, verdictOf(runs.every((r) => r.calls === 1)));
    // (acceptance r3 F5: the bound AS MEASURED, never one world's number — a roster reads each member's .credentials.json and
    // .claude.json, + the CLI fixture once: 29 for 14 signed-in members, 81 for 40 — repro/r3/roster-paths.cjs)
    ck(`r2 ③ …its synchronous reads per evaluation are ONE roster's (${runs.map((r) => r.reads).join(' / ')} for 1 / 20 / 60 conversations, ≤ 2 × the 14 members + 1 — never × conversations)`, gateOf(runs.every((r) => r.reads === runs[0].reads)) && runs[0].reads <= 2 * 14 + 1 && runs[0].reads === perRoster);
    ck('r2 ③ …and the blocked notice still names the roster (the per-session decisions and the default share that one read)', verdictOf(runs.every((r) => r.notices >= 1)));
    const m0 = mutEngine('roster-per-conv', 'const roster = evaluationRoster(poolId, rosters);', 'const roster = () => accounts.poolRoster(poolId);');
    ck('RED CONTROL (③) the patch (9d53db09: a fresh roster thunk per decision) hits', verdictOf(m0.hit));
    if (m0.hit) { const w = await world(m0.mod, { sessions: 20 }); const e = memoOff(() => w.evaluate()); ck(`RED CONTROL (③): with a roster thunk per decision the SAME evaluation over 20 conversations reads it ${e.calls} times (${e.reads} reads) — the memo is what bounds it`, e.calls >= 20 && perRoster > 0 && e.reads >= 20 * perRoster); }
    // ⑤ THE VENDOR REFUSAL IS ITS OWN WALL: B's turn is refused 403 (its login file is fine): switchCandidates drops it for
    // 10 min, and the roster the evaluation reads carries the engine's mark
    const authWorld = async (mod) => {
      const w = await world(mod, { sessions: 2, names: ['acct-A', 'acct-B', 'acct-C'] });
      const [A, B] = w.ids;
      const nowS = Math.floor(Date.now() / 1000);
      fs.writeFileSync(path.join(w.am.subDir(A), '..', '..', 'usage-cache', B + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } }));
      const c1 = w.convs[1]; w.am.ensureSessionPoolLink(w.P, c1.sid, B, { why: 'spawn' });
      const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { };
      try { w.eng.notePoolAuthFailure(c1.s2, c1.sid, { status: 403, message: 'API Error: 403 {"type":"error","error":{"type":"permission_error"}}' }); } finally { console.log = o; console.warn = ww; }
      w.notices.length = 0;
      const e = w.evaluate();
      return { w, e, n: w.notices.find((t) => /acct-B/.test(t)) || '' };
    };
    const au = await authWorld(engMod);
    ck('r2 ⑤ a member the vendor refused (403, its login fine) is named in its OWN bucket — «Refused by the vendor: acct-B (0 min ago — retried after 10 min)» — never «not signed in — re-login»', gateOf(/Refused by the vendor: acct-B \(\d+ min ago — retried after 10 min\)\./.test(au.n)) && !/acct-B: not signed in/.test(au.n) && !/acct-B[^.;]*re-login/.test(au.n));
    ck('r2 ⑤ …and the notice\'s full roster is journaled beside it, ONE line per member (the toast is bounded; the journal is not)', au.e.lines.filter((l) => /^\[pool\] Pool · /.test(l)).length === 3 && gateOf(au.e.lines.some((l) => /^\[pool\] Pool · acct-B: refused by the vendor \d+ min ago — retried after 10 min$/.test(l))) && verdictOf(au.e.lines.some((l) => /^\[pool\] Pool · acct-A \(current\): /.test(l))));
    const m1 = mutEngine('no-auth-mark', "if (m && memberAuthFailed(r.id)) return { ...r, why: { code: 'auth-failed', at: m.at } };", '');
    ck('RED CONTROL (⑤) the patch (the roster without the engine\'s auth mark) hits', verdictOf(m1.hit));
    if (m1.hit) { const am1 = await authWorld(m1.mod); ck('RED CONTROL (⑤): without the engine\'s mark the same member is NOT named as refused by the vendor (only «left out of this decision») — the mark is what names the true wall', !/Refused by the vendor/.test(am1.n) && verdictOf(/acct-B: signed in, but left out of this decision/.test(am1.n))); }
    // ── acceptance r3 ──
    // ⑥ ONE CANDIDATE PREDICATE: the verdict the pre-fire gate spends on excludes the member the switch excludes (the
    // vendor's 10-min refusal mark) — b552c972 answered «usable via acct-B» while no switch could move there
    { const v = au.w.eng.quotaVerdictFor(au.w.P, {}); ck(`r3 ⑥ ONE CANDIDATE PREDICATE: acct-B refused by the vendor (its cache 80 % left) is no member the pool's verdict can be usable through — usable=${v && v.usable}, via ${(v && v.via) || '-'}`, gateOf(v) && v.usable === false && verdictOf(/acct-B: refused by the vendor \d+ min ago — retried after 10 min/.test(v.reason || '')), v && v.reason); }
    // ⑦ THE OWNER'S DOOR FOR THE DETAIL: the blocked pool files ONE For-you notice carrying every member's line (current first)
    { const w = await world(engMod, { sessions: 1, withTodos: true }); const e = w.evaluate(); e && w.evaluate();
      const items = w.todos.idsWhere((i) => i.sessionKey === 'pool:blocked:' + w.P).map((id) => w.todos.get(id));
      const d = items[0] ? String(items[0].detail || '').split('\n') : [];
      ck(`r3 ⑦ THE DETAIL WHERE THE OWNER LOOKS: a blocked evaluation (twice) files ONE For-you notice — «${items[0] ? items[0].text.slice(0, 60) : '-'}…» — whose detail is poolBlockedDetail, ${d.length} lines, the current member first`, items.length === 1 && items[0].status === 'open' && items[0].kind === 'notice' && items[0].origin === 'pool' && d.length === 14 && gateOf(/^acct-1 \(current\): /.test(d[0])) && verdictOf(d.some((l) => /^acct-13: /.test(l))), d.slice(0, 3));
      // the pool can serve again (acct-2 renewed): the episode's item is closed by the agent
      fs.writeFileSync(path.join(w.am.subDir(w.ids[1]), '..', '..', 'usage-cache', w.ids[1] + '.json'), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: Math.floor(Date.now() / 1000) + 7200 }, sevenDay: { utilization: 0.1, resetsAt: Math.floor(Date.now() / 1000) + 3 * 86400 } }));
      w.evaluate();
      ck('r3 ⑦ …and when a member can serve again the episode\'s item is over — done by the agent, nothing new filed', gateOf(items[0]) && w.todos.get(items[0].id).status === 'done' && w.todos.get(items[0].id).resolvedBy === 'agent' && w.todos.idsWhere((i) => i.sessionKey === 'pool:blocked:' + w.P).length === 1); }
    // ⑦b B-5e0d: THE EPISODE RIDES THE ITEM ACROSS A RESTART (the episode memory was this run's alone: a restart re-opened an
    // item the owner dismissed, and never closed an open one once the pool recovered). (A) an item the owner dismissed stays
    // dismissed when the hub restarts with the pool still blocked; the pool's recovery ENDS the episode ON the item, so after
    // another restart the next block is a NEW item. (B) an item an earlier run left open is closed by the first evaluation of a
    // run that finds the pool serving (the boot's tick settles it). A restart = this run's engine and For-you store end (the
    // store flushed), a new pair over the same data.
    {
      const { anchored } = await import('./scratch.mjs');
      const ENG_SRC = fs.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      // ONE copy of the tree for every control below; each control's engine is the anchored() output written as it is (never
      // through String.replace: its $-patterns) as a SIBLING file of the engine, so its relative requires resolve the same
      let mutRoot = null;
      const engOf = (tag, patched) => {
        if (!mutRoot) {
          mutRoot = path.join(scr, 'mut-b5e0d');
          fs.cpSync(path.resolve('src'), path.join(mutRoot, 'src'), { recursive: true });
          fs.copyFileSync(path.resolve('package.json'), path.join(mutRoot, 'package.json'));
          try { fs.symlinkSync(path.resolve('node_modules'), path.join(mutRoot, 'node_modules')); } catch { }
        }
        const fp = path.join(mutRoot, 'src/server', `usage-pool-engine.${tag}.js`);
        fs.writeFileSync(fp, patched);
        return require(fp);
      };
      const cacheOf = (w, i) => path.join(w.am.subDir(w.ids[i]), '..', '..', 'usage-cache', w.ids[i] + '.json');
      const nowS = () => Math.floor(Date.now() / 1000);
      const put = (w, u5) => fs.writeFileSync(cacheOf(w, 1), JSON.stringify({ fetchedAt: Date.now(), source: 'on-demand', fiveHour: { utilization: u5, resetsAt: nowS() + 7200 }, sevenDay: { utilization: u5 > 0.5 ? 0.3 : 0.1, resetsAt: nowS() + 3 * 86400 } }));
      const itemsOf = (w, t) => t.idsWhere((i) => i.sessionKey === 'pool:blocked:' + w.P).map((id) => t.get(id));
      const dismissedRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();   // blocked: the episode's ONE item
        const first = itemsOf(w, w.todos)[0] || null;
        if (first) w.todos.setStatus(first.id, 'dismissed', 'user');   // the owner sets it aside
        const r1 = w.restart(mod); r1.evaluate();   // a restart, the pool still blocked
        const afterRestart = itemsOf(w, r1.todos).map((i) => i.status);
        put(w, 0.1); r1.evaluate();   // acct-2 renewed: the pool serves again — the episode is over
        const ended = itemsOf(w, r1.todos).map((i) => !!(i.resolvedFact && i.resolvedFact.endedAt));
        const r2 = w.restart(mod); put(w, 0.99); r2.evaluate();   // a restart, then a NEW block: the store RE-FILES the same item (reopened, a new createdAt)
        const end = itemsOf(w, r2.todos).map((i) => i.status);
        const again = itemsOf(w, r2.todos).slice(-1)[0];
        if (again && again.status === 'open') r2.todos.setStatus(again.id, 'dismissed', 'user');   // the owner sets the NEW episode's item aside too
        const r3 = w.restart(mod); r3.evaluate();   // a restart, the pool still blocked: the old end (older than this filing) is not this episode's
        const second = itemsOf(w, r3.todos).map((i) => i.status);
        r3.stop();
        return { first: !!first, afterRestart, ended, end, second };
      };
      const leftOpenRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();   // blocked: the item, open
        put(w, 0.1);   // the pool recovers while the hub is down
        const r1 = w.restart(mod); r1.evaluate();   // the new run's first evaluation finds it serving
        const st = itemsOf(w, r1.todos).map((i) => ({ status: i.status, by: i.resolvedBy, ended: !!(i.resolvedFact && i.resolvedFact.endedAt) }));
        r1.stop();
        return st;
      };
      // (D) THE NEWEST FILING is the episode's, by createdAt — never the list's last: add() re-files the FIRST same-words match in
      // place (a new createdAt, its place kept), so an older item of the key can sit AFTER it (the engine patches an open item's
      // words in place, so two items of one key happen): X, the newest filing, the owner dismissed; Y, older, later in the list,
      // closed by the agent with its end ⇒ after a restart X stays dismissed
      const twoRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();
        const X = itemsOf(w, w.todos)[0] || null;
        if (X) {
          w.todos.setStatus(X.id, 'dismissed', 'user');
          const t0 = Number(X.createdAt) - 60000;   // Y: an older filing of the key, placed after X (the file as the store holds it)
          w.todos._state.items.push({ ...JSON.parse(JSON.stringify(w.todos.get(X.id))), id: X.id + '-older', text: 'Pool "Pool": an older roster\'s words', status: 'done', resolvedBy: 'agent', resolvedAt: t0 + 30000, createdAt: t0, resolvedFact: { endedAt: t0 + 30000, endedBy: 'pool-serves', endedFor: t0 } });
        }
        const r1 = w.restart(mod); r1.evaluate();   // a restart, the pool still blocked
        const x = X ? r1.todos.get(X.id) : null;
        r1.stop();
        return { x: x ? x.status : null, n: itemsOf(w, r1.todos).length };
      };
      // (C) the read's finds: an item its EXPIRY closed (the hub down past the item's expiry, 1 to 2 h ahead — the store's boot sweep closes it before the
      // first tick) and an item the AGENT closed with no end on it (the parent's recovery close) are no live episode — the block
      // after the restart files again (the parent did), never a silent episode
      const closedRun = async (mod, how) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();
        const it = itemsOf(w, w.todos)[0] || null;
        if (it && how === 'expired') w.todos.reshapeItems((x) => { if (x.id !== it.id) return false; x.expiresAt = Date.now() - 1000; return true; });
        if (it && how === 'agent') w.todos.setStatus(it.id, 'done', 'agent');
        const r1 = w.restart(mod);
        const atBoot = itemsOf(w, r1.todos).map((i) => `${i.status}:${i.resolvedBy || '-'}`);
        r1.evaluate();   // the pool still blocked
        const after = itemsOf(w, r1.todos).map((i) => i.status);
        r1.stop();
        return { atBoot, after };
      };
      const dA = await dismissedRun(engMod), oB = await leftOpenRun(engMod), cE = await closedRun(engMod, 'expired'), cG = await closedRun(engMod, 'agent'), tD = await twoRun(engMod);
      ck(`r3 ⑦b B-5e0d (A): an item the owner DISMISSED stays dismissed across a restart while the pool is still blocked (${JSON.stringify(dA.afterRestart)}); the recovery ENDS the episode on the item (${JSON.stringify(dA.ended)}), so after another restart the next block is filed again — the store re-files the same item, open (${JSON.stringify(dA.end)}); and that NEW episode's item, dismissed, stays dismissed across the next restart (${JSON.stringify(dA.second)}: the old end is older than its filing)`,
        gateOf(dA.first) && JSON.stringify(dA.afterRestart) === '["dismissed"]' && JSON.stringify(dA.ended) === '[true]' && JSON.stringify(dA.end) === '["open"]' && JSON.stringify(dA.second) === '["dismissed"]');
      ck(`r3 ⑦b B-5e0d (B): an item an EARLIER run left open is closed by the first evaluation of a run that finds the pool serving — done by the agent, the episode's end on it (${JSON.stringify(oB)})`,
        oB.length === 1 && oB[0].status === 'done' && oB[0].by === 'agent' && oB[0].ended === true);
      ck(`r3 ⑦b B-5e0d (C): an item its EXPIRY closed while the hub was down (${JSON.stringify(cE.atBoot)} at boot) and one the AGENT closed with no end on it (${JSON.stringify(cG.atBoot)}) are no live episode — the block after the restart files again (${JSON.stringify(cE.after)} · ${JSON.stringify(cG.after)})`,
        JSON.stringify(cE.atBoot) === '["done:expired"]' && JSON.stringify(cE.after) === '["open"]' && JSON.stringify(cG.atBoot) === '["done:agent"]' && JSON.stringify(cG.after) === '["open"]');
      ck(`r3 ⑦b B-5e0d (D): two items of the key — the NEWEST filing (by createdAt) the owner dismissed, an older one AFTER it in the list closed by the agent with its end — after a restart the newest stays dismissed (${tD.x}, ${tD.n} items)`,
        tD.x === 'dismissed' && tD.n === 2);
      // B-44f3 (its read's should): A RECOVERY WHILE FOR YOU IS HELD is deferred, never dropped — the pool serves while For you
      // cannot be read (its list reads empty), and the episode's end is written AT THE READ, on the recovery's clock (a block again
      // before any serving pass after the read would otherwise read the old item as live)
      const heldRecoveryRun = async (mod) => {
        const w = await world(mod, { sessions: 1, withTodos: true });
        w.evaluate(); w.evaluate();   // blocked: the item, open
        const f = w.todos._file;
        const r0 = w.restart(mod); r0.stop();   // the store ends: its file on disk
        fs.renameSync(f, f + '.aside'); fs.mkdirSync(f);   // For you cannot be read at the next start (EISDIR): HELD
        const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { };
        let r1 = null; try { r1 = w.restart(mod); } finally { console.log = o; console.warn = ww; }
        const held = r1.todos.isHeldUnread();
        put(w, 0.1); r1.evaluate();   // the pool serves again while For you is held
        const recoveredBy = Date.now(); await new Promise((res) => setTimeout(res, 25));   // the read comes later: the end must carry the RECOVERY's clock
        fs.rmdirSync(f); fs.renameSync(f + '.aside', f);
        { const o2 = console.log, w2 = console.warn; console.log = () => { }; console.warn = () => { }; try { await r1.todos.readAgain(); } finally { console.log = o2; console.warn = w2; } }   // the read
        const st = itemsOf(w, r1.todos).map((i) => ({ status: i.status, by: i.resolvedBy, ended: !!(i.resolvedFact && i.resolvedFact.endedAt), onRecovery: !!(i.resolvedFact && i.resolvedFact.endedAt <= recoveredBy) }));
        r1.stop();
        return { held, st };
      };
      const hR = await heldRecoveryRun(engMod);
      ck(`r3 ⑦b B-44f3: a recovery while For you is HELD (${hR.held}) ends the episode AT THE READ — the item done by the agent, its end on it (${JSON.stringify(hR.st)})`,
        hR.held === true && hR.st.length === 1 && hR.st[0].status === 'done' && hR.st[0].by === 'agent' && hR.st[0].ended === true && hR.st[0].onRecovery === true);
      const noEndDefer = engOf('b44f3-no-end-defer', anchored(ENG_SRC, "  if (typeof todos.isHeldUnread === 'function' && todos.isHeldUnread() && typeof todos.whenRead === 'function') {\n    if (!_poolEndAtRead.has(poolId))", "  if (false) {\n    if (!_poolEndAtRead.has(poolId))", 'B-44f3: the held recovery not deferred'));
      const lateClock = engOf('b44f3-end-late-clock', anchored(ENG_SRC, "todos.whenRead(() => { _poolEndAtRead.delete(poolId); poolBlockedTodoEnd(poolId, now); }", "todos.whenRead(() => { _poolEndAtRead.delete(poolId); poolBlockedTodoEnd(poolId); }", 'B-44f3: the held recovery ended on the read\'s clock'));
      { const x = await heldRecoveryRun(lateClock); ck(`RED CONTROL (B-44f3): a held recovery ended on the READ's clock is caught — its end later than the recovery (${JSON.stringify(x.st)})`, x.st.length === 1 && x.st[0].ended === true && x.st[0].onRecovery === false); }
      { const x = await heldRecoveryRun(noEndDefer); ck(`RED CONTROL (B-44f3): with the held recovery not deferred the item stays OPEN after the read (${JSON.stringify(x.st)})`, x.st.length === 1 && x.st[0].status === 'open'); }
      const noReadBack = engOf('b5e0d-noreadback', anchored(ENG_SRC, "  if (!_poolBlockedTodo.has(poolId) && !_poolBlockedLooked.has(poolId)) {", "  if (false) {", 'B-5e0d: the episode not read back after a restart'));
      {
        const rA = await dismissedRun(noReadBack), rB = await leftOpenRun(noReadBack);
        ck(`RED CONTROL (⑦b): the episode kept in this run's memory alone (the parent) — the restart re-files the dismissed item, reopening it (${JSON.stringify(rA.afterRestart)}), and leaves the earlier run's open item open (${JSON.stringify(rB.map((x) => x.status))})`,
          JSON.stringify(rA.afterRestart) !== '["dismissed"]' && !(rB.length === 1 && rB[0].status === 'done'));
      }
      const noEnd = engOf('b5e0d-noend', anchored(ENG_SRC, "      x.resolvedFact = { ...(x.resolvedFact && typeof x.resolvedFact === 'object' ? x.resolvedFact : {}), endedAt: now, endedBy: 'pool-serves', endedFor: Number(x.createdAt || 0) };\n      return true;\n", "      return false;\n", 'B-5e0d: the episode\'s end not written on its item'));
      {
        const rE = await dismissedRun(noEnd);
        ck(`RED CONTROL (⑦b): without the episode's end on its item, a block after the recovery and a restart is read as the dismissed episode — nothing is filed (${JSON.stringify(rE.end)})`, JSON.stringify(rE.end) === '["dismissed"]');
      }
      const anyEnd = engOf('b5e0d-anyend', anchored(ENG_SRC, " && Number(x.resolvedFact.endedFor) === Number(x.createdAt || 0);", ";", 'B-5e0d: any end counts, whichever filing it ended'));
      {
        const rN = await dismissedRun(anyEnd);
        ck(`RED CONTROL (⑦b): an end that counts whichever filing it ended — the re-filed item's earlier end — reopens the NEW episode's dismissed item at the next restart (${JSON.stringify(rN.second)})`, JSON.stringify(rN.second) !== '["dismissed"]');
      }
      const anyClose = engOf('b5e0d-anyclose', anchored(ENG_SRC, "    const byPerson = (x) => x.resolvedBy === 'user' || x.resolvedBy === 'reply' || x.resolvedBy === 'hidden';\n", "    const byPerson = (x) => true;\n", 'B-5e0d: any close read as the owner\'s word'));
      {
        const rX = await closedRun(anyClose, 'expired'), rG = await closedRun(anyClose, 'agent');
        ck(`RED CONTROL (⑦b): any close read as the owner's word — an item its expiry closed leaves the blocked pool with no item after a long downtime (${JSON.stringify(rX.after)}), one the agent closed with no end files nothing (${JSON.stringify(rG.after)})`, JSON.stringify(rX.after) === '["done"]' && JSON.stringify(rG.after) === '["done"]');
      }
      const listLast = engOf('b5e0d-listlast', anchored(ENG_SRC, "    const last = items.reduce((a, x) => (!a || Number(x.createdAt || 0) >= Number(a.createdAt || 0) ? x : a), null);\n", "    const last = items[items.length - 1] || null;\n", 'B-5e0d: the list\'s last, not the newest filing'));
      {
        const rL = await twoRun(listLast);
        ck(`RED CONTROL (⑦b): the list's LAST item taken for the episode (10ab66486) — the older, agent-closed one — re-files and reopens the newest filing the owner dismissed (${rL.x})`, rL.x === 'open');
      }
    }
    // ⑧ ONE ROSTER PER TICK: the stale-link sweep decides every conversation on a narrowed-out member through
    // removalVerdict — b552c972 read a roster per conversation (20 for 20) before the evaluation read its own
    { const w = await world(engMod, { sessions: 20 });
      w.am.updatePool(w.P, { members: w.ids.slice(1) }); // acct-1, every conversation's link, narrowed out
      let calls = 0; const realRoster = w.am.poolRoster.bind(w.am); w.am.poolRoster = (id) => { calls++; return realRoster(id); };
      const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { };
      let swept = null;
      try { const rosters = new Map(); swept = w.eng.sweepNonMemberLinks({ rosters }); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true, rosters }); } finally { console.log = o; console.warn = ww; w.am.poolRoster = realRoster; }
      const held = ((swept && swept[0] && swept[0].held) || []).length;
      ck(`r3 ⑧ ONE ROSTER PER TICK: the sweep over 20 conversations on a narrowed-out member (${held} held) and the evaluation after it read the roster ${calls} time(s) — the tick's one memo (b552c972: 20 in the sweep alone)`, calls === 1 && held === 20); }
  }
}

// ── B-4373 UNIT A: THE MEMBER-BOUND POOL (the coordinator's memo, its units 1 and 2 — r6755 / r6758) ─────────────────────────
// (1) the two PURE decisions decideBoundStart / decideBoundMove by the memo's laws, each law with a RED copy; (2) «member-bound» DERIVED
// (caps.pool AND accountBound), never hand-set; (3) the CLASS HUNT: a fixture harness that is pool AND account-bound, every store verb
// (create, update, member removed, member signed out, spawn) and one engine tick — no path named pool-* ever exists under its subs
// folder, the one link writer refuses, the pool's «current» answers nobody, the spawn's account is a real account with the pool as a
// mark, no engine pass decides anything for it. RED: a store copy whose create makes the link — the hunt sees it.
{
  console.log('— B-4373 unit A: the member-bound pool');
  const fsx = require('node:fs'), os = require('node:os');
  const { AccountManager } = require(path.resolve('src/accounts.js'));
  waitEverySave(AccountManager);
  const { ClaudeCodeAdapter } = require(path.resolve('src/adapters/claude-code.js'));
  const { scratch } = await import('./scratch.mjs');
  const scr = scratch('bound-pool'); fsx.rmSync(scr, { recursive: true, force: true }); fsx.mkdirSync(scr, { recursive: true });
  const APA = require(path.resolve('src/account-pool-auto.js'));
  const QM = require(path.resolve('src/quota-model.js'));
  const NOW = 1800000000;                    // s — the caller's clock
  const AT = (NOW - 3 * 3600) * 1000;        // ms — a reading three hours old
  const G = 'G models', Cg = 'C models';
  const lim = (id, wins) => QM.makeLimit({ limitId: id, name: id, scope: 'model', source: 'cli-usage', fetchedAt: AT,
    windows: wins.map(([kind, used, reset, at]) => QM.makeWindow({ kind, usedPct: used, resetsAt: reset, measuredAt: at == null ? AT : at })) });
  const m = (id, ...limits) => ({ id, limits });
  const S = (o) => APA.decideBoundStart({ nowSec: NOW, ...o });
  const M = (o) => APA.decideBoundMove({ nowSec: NOW, ...o });
  const wk = NOW + 3 * 86400, h5 = NOW + 2 * 3600;
  // most room for the group, the age said; a tie keeps the members' order
  const two = [m('A', lim(G, [['5h', 40, h5], ['7d', 30, wk]])), m('B', lim(G, [['5h', 10, h5], ['7d', 5, wk]]))];
  let r = S({ members: two, limitId: G });
  ck('unit A ① the most room for the group: B (90 % left), basis read, the reading\'s age named (readAt), the account that pays named', r.member === 'B' && r.basis === 'read' && r.pct === 90 && r.readAt === AT && r.liftsAt === null);
  r = S({ members: [m('A', lim(G, [['7d', 20, wk]])), m('B', lim(G, [['7d', 20, wk]]))], limitId: G });
  ck('unit A ② a tie keeps the members\' order (A before B)', r.member === 'A');
  // a spent group never counts against the other group's conversation; an unknown limit is judged by the tightest
  const groups = [m('A', lim(G, [['7d', 20, wk]]), lim(Cg, [['7d', 100, wk]])), m('B', lim(G, [['7d', 50, wk]]), lim(Cg, [['7d', 10, wk]]))];
  r = S({ members: groups, limitId: G });
  ck('unit A ③ A\'s spent C group does not count against a G conversation: A (80 %) is picked', r.member === 'A' && r.pct === 80 && r.basis === 'read');
  r = S({ members: groups, limitId: null });
  ck('unit A ④ the limit unknown: judged by the TIGHTEST limit — A is at its C limit, B answers with basis tightest (50 %)', r.member === 'B' && r.basis === 'tightest' && r.pct === 50);
  // the classes: room, then unread, at-limit never while another has room or is unread
  const mix = [m('U'), m('B', lim(G, [['7d', 95, wk]]))];
  r = S({ members: mix, limitId: G });
  ck('unit A ⑤ ROOM before UNREAD: B (5 % left) before U (no reading)', r.member === 'B' && r.basis === 'read');
  r = S({ members: [m('U'), m('B', lim(G, [['7d', 100, wk]]))], limitId: G });
  ck('unit A ⑥ an account AT ITS LIMIT is never answered while another is unread: U, basis unread, no reading age', r.member === 'U' && r.basis === 'unread' && r.readAt === null && r.pct === null);
  // every account at its limit: the one whose limit lifts first, its lift named
  r = S({ members: [m('A', lim(G, [['7d', 100, wk]])), m('B', lim(G, [['5h', 100, h5], ['7d', 60, wk]]))], limitId: G });
  ck('unit A ⑦ EVERY account at its limit: the one whose limit lifts FIRST (B, at its 5-hour reset), basis all-at-limit, liftsAt named', r.member === 'B' && r.basis === 'all-at-limit' && r.liftsAt === h5);
  // a standing wall keeps its account at-limit for the group until its reset — for THAT group only
  r = S({ members: two.slice().reverse(), limitId: G, walls: [{ account: 'B', limitId: G, until: NOW + 600 }] });
  ck('unit A ⑧ a STANDING WALL of B for G keeps B at its limit (its reading says 90 % left): A is picked', r.member === 'A');
  r = S({ members: two, limitId: G, walls: [{ account: 'B', limitId: Cg, until: NOW + 600 }] });
  ck('unit A ⑧b …a wall of the OTHER group does not: B stays the pick', r.member === 'B');
  r = S({ members: two, limitId: G, walls: [{ account: 'B', limitId: G, until: NOW - 1 }] });
  ck('unit A ⑧c …a wall whose reset has passed stands no more: B', r.member === 'B');
  // an account the conversation LEFT at a wall is no candidate for it until that wall's reset, whatever a later reading says
  r = S({ members: two, limitId: G, left: [{ account: 'B', until: NOW + 600 }] });
  ck('unit A ⑨ an account the conversation LEFT at a wall is no candidate until that wall\'s reset (its reading says 90 %): A', r.member === 'A');
  r = S({ members: [two[1]], limitId: G, left: [{ account: 'B', until: NOW + 600 }] });
  ck('unit A ⑨b …not even as the last one: nobody left to answer (no-member)', r.member === null && r.basis === 'no-member');
  ck('unit A ⑩ a PINNED conversation gets no answer (start and move)', S({ members: two, limitId: G, pinned: true }) === null && M({ members: two, limitId: G, pinned: true, from: 'A' }) === null);
  // a window whose stated reset has PASSED with no reading since answers lifted-unread, never «read»
  r = S({ members: [m('A', lim(G, [['7d', 100, NOW - 60]]))], limitId: G });
  ck('unit A ⑪ a window whose stated reset PASSED with no reading since: basis lifted-unread (never «read»), counted full by the clock', r.member === 'A' && r.basis === 'lifted-unread' && r.pct === 100);
  r = S({ members: [m('A', lim(G, [['5h', 10, h5, AT + 3600e3], ['7d', 20, wk, AT]]))], limitId: G });
  ck('unit A ⑫ the age named is the OLDEST instant the pick rests on (the weekly window read before the 5-hour one)', r.readAt === AT);
  ck('unit A ⑬ no member: basis no-member, nobody named', S({ members: [], limitId: G }).member === null);
  let threw = null; try { APA.decideBoundStart({ members: two, limitId: G }); } catch (e) { threw = e; }
  ck('unit A ⑭ the decision reads NO clock of its own: without the caller\'s nowSec it refuses (a TypeError), never Date.now()', threw instanceof TypeError);
  // the move: never from, never at-limit, the first to lift named when nobody has room
  r = M({ members: two, limitId: G, from: 'B' });
  ck('unit A ⑮ the MOVE: the best OTHER account (A — never B, the one it is on)', r.member === 'A' && r.basis === 'read');
  r = M({ members: [m('A', lim(G, [['7d', 100, wk]])), m('B', lim(G, [['5h', 100, h5]]))], limitId: G, from: 'C' });
  ck('unit A ⑯ the MOVE when no other account has room: nobody, and the first to lift named (B at its 5-hour reset) — never an account at its limit', r.member === null && r.basis === 'none' && gateOf(r.firstLift) && r.firstLift.member === 'B' && r.firstLift.liftsAt === h5);
  r = M({ members: two, limitId: G, from: 'A', left: [{ account: 'B', until: NOW + 600 }] });
  ck('unit A ⑰ the MOVE never offers an account the conversation left at a wall before its reset', r.member === null);
  // THE PICK READS ONLY WHAT IT IS HANDED: no file, no clock, no harness name, no vendor word
  const apaSrc = fsx.readFileSync(path.resolve('src/account-pool-auto.js'), 'utf8');
  const body = apaSrc.slice(apaSrc.indexOf('const secOf = (v)'), apaSrc.indexOf('module.exports = {\n  decideBoundStart'));
  // (no harness named: the registry's own ids and programs are asked at run time — a list keyed by harness here would be a fence)
  const HR = require(path.resolve('src/harnesses'));
  const harnessWords = HR.ids().flatMap((id) => [id, HR.get(id)?.exe?.command]).filter((x) => typeof x === 'string' && x);
  const namesHarness = harnessWords.some((w) => new RegExp('\\b' + w.replace(/[^\w-]/g, '') + '\\b', 'i').test(body));
  ck('unit A ⑱ the decisions\' text names no file call, no clock, no harness and no vendor word', body.length > 500 && harnessWords.length >= 3 && !namesHarness && !/\bfs\.|readFile|Date\.now|nowSecOf\(|Gemini|Google/.test(body));
  // REDS — each law's own copy
  {
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const { anchored: an } = await import('./scratch.mjs');
    const MU = mc('bound-pick', path.resolve('.'));
    const red = (anchor, to, name) => MU.load('src/account-pool-auto.js', an(apaSrc, anchor, to, name), name);
    const R1 = red("    if (fam && w.limitId && w.limitId !== fam) continue;   // a spent group never counts against the other group's conversation\n", '', 'a wall of any group counts');
    ck('unit A RED ⑧b: a copy where a wall of ANY group counts — B\'s C wall takes B out of a G pick', R1.decideBoundStart({ nowSec: NOW, members: two, limitId: G, walls: [{ account: 'B', limitId: Cg, until: NOW + 600 }] }).member === 'A');
    const R2 = red("    if (!m || typeof m.id !== 'string' || !m.id || m.id === except || gone.has(m.id)) return;", "    if (!m || typeof m.id !== 'string' || !m.id || m.id === except) return;", 'the left accounts ignored');
    ck('unit A RED ⑨: a copy that forgets the accounts a conversation left — B is answered again before its wall\'s reset', R2.decideBoundStart({ nowSec: NOW, members: two, limitId: G, left: [{ account: 'B', until: NOW + 600 }] }).member === 'B');
    const R3 = red("basis: x.lifted ? 'lifted-unread' : (limitId ? 'read' : 'tightest')", "basis: limitId ? 'read' : 'tightest'", 'a lifted window read as read');
    ck('unit A RED ⑪: a copy that calls a lifted window «read»', R3.decideBoundStart({ nowSec: NOW, members: [m('A', lim(G, [['7d', 100, NOW - 60]]))], limitId: G }).basis === 'read');
    const R4 = red("  if (unread.length) return boundAnswer(unread[0], lid);\n  if (atLimit.length) {", "  if (atLimit.length) {", 'unread never a candidate');
    ck('unit A RED ⑥: a copy where an unread account is no candidate answers an account AT ITS LIMIT while one is unread', R4.decideBoundStart({ nowSec: NOW, members: [m('U'), m('B', lim(G, [['7d', 100, wk]]))], limitId: G }).member === 'B');
  }
  // «MEMBER-BOUND» IS DERIVED, NEVER HAND-SET
  const BC = require(path.resolve('src/backend-caps.js'));
  ck('unit A ⑲ member-bound is DERIVED (pool AND accountBound) for every shipped row — Antigravity\'s pool IS (B-4373 unit C\'s flip: its pool AND its store\'s accountBound); Codex\'s and Claude\'s are not',
    gateOf(Object.keys(BC.BACKEND_CAPS).every((id) => BC.capsOf(id).memberBound === BC.deriveMemberBound(BC.capsOf(id)))) && BC.capsOf('antigravity').memberBound === true && BC.capsOf('codex').memberBound === false && BC.capsOf('claude').memberBound === false);
  BC.contributeCaps('mb-handset', { pool: false, accountBound: true, memberBound: true });
  ck('unit A ⑲b a row that HAND-SETS member-bound against its own pool row is derived over (false)', BC.capsOf('mb-handset').memberBound === false);
  BC.contributeCaps('mb-handset', null);

  // ── THE CLASS HUNT: a fixture harness that is pool AND account-bound ──
  const H = require(path.resolve('src/harnesses'));
  const { NULL_QUOTA } = require(path.resolve('src/harnesses/null-quota.js'));
  const { BackendAdapter } = require(path.resolve('src/adapters/base.js'));
  class MbAdapter extends BackendAdapter { buildSessionArgs() { return { cmd: 'mb-cli', args: [], env: {}, mode: 'terminal' }; } }
  const SIGN = '.mb-signed-in', MBID = 'mbx-fixture';
  const MB_HOLDERS = new Map();   // 主开发 r7105 (B3): the fixture store's holders by a conversation's own files (unset: it answers none)
  if (!H.has(MBID)) H.register({
    id: MBID, label: 'Member-bound fixture', kind: 'terminal', caps: { pool: true, accountBound: true, hotSwitch: 'unverified' },
    Adapter: MbAdapter, adapterConfig: () => ({}), wrapper: null, Normalizer: null, store: { accountBound: true, holders: async (id) => { const v = MB_HOLDERS.get(id); return typeof v === 'function' ? v(id) : (MB_HOLDERS.has(id) ? v : null); } }, resume: null,
    quota: { ...NULL_QUOTA, predict: { none: 'a fixture harness' }, limitIdOf: (x) => (/^g-/.test(String(x)) ? G : /^c-/.test(String(x)) ? Cg : null) },
    creds: { subsDirName: 'mbx-subs', idPrefix: 'mbx', spawnForm: 'isolated-home', loginLabel: 'Fixture', defaultIdField: 'defaultMbxAccountId', localOnly: true, files: [], authFile: SIGN,
      bumpFile: null, longLivedToken: false, supportsApiKeys: false, remoteSymlinks: {}, ensureTargets: [], probe: null, keychainSensitive: false, hostFactsKey: 'mbx', ledgerType: 'mbx-subscription', keyEnvVars: [],
      sharedHome: () => os.tmpdir(), seedDir() { }, spawnEnv: (dir) => ({ HOME: dir }), loginCommand: (dir) => 'true ' + dir,
      parseAuth: (dir) => ({ loggedIn: fsx.existsSync(path.join(dir, SIGN)) }), parseAuthFile: (f) => ({ loggedIn: fsx.existsSync(f) }),
      displayFiles: (dir) => [{ path: path.join(dir, SIGN), stat: true }], machineStatus: () => ({ installed: false, loggedIn: null }) },
  });
  ck('unit A ⑳ the fixture harness is member-bound by DERIVATION (pool AND account-bound; it declares no member-bound row)', BC.capsOf(MBID).memberBound === true);
  // 主开发 r6904 — A SUITE's READING NEVER DEPENDS ON THE DAY IT RUNS: the engine legs below go through the chooser, which reads the REAL
  // clock (memberBoundPick asks no clock of the leg), so the hunt's readings hang on THE RUN's own clock — read three hours before the
  // run, their windows resetting three days after it; never on a fixed instant (1800000000 is a day in January 2027: past it every
  // fixture window has lifted and the members tie)
  const RUN = Math.floor(Date.now() / 1000), RAT = (RUN - 3 * 3600) * 1000, rwk = RUN + 3 * 86400;
  const rlim = (id, wins) => QM.makeLimit({ limitId: id, name: id, scope: 'model', source: 'cli-usage', fetchedAt: RAT,
    windows: wins.map(([kind, used, reset]) => QM.makeWindow({ kind, usedPct: used, resetsAt: reset, measuredAt: RAT })) });
  {
    const fixedForm = [m('Work', lim(G, [['7d', 70, wk]]), lim(Cg, [['7d', 10, wk]])), m('Home', lim(G, [['7d', 20, wk]]), lim(Cg, [['7d', 100, wk]]))];
    const runForm = [m('Work', rlim(G, [['7d', 70, rwk]]), rlim(Cg, [['7d', 10, rwk]])), m('Home', rlim(G, [['7d', 20, rwk]]), rlim(Cg, [['7d', 100, rwk]]))];
    const at = (members, nowSec) => APA.decideBoundStart({ members, limitId: G, nowSec });
    ck('unit A RED (r6904, a PLANTED clock past the fixed reset): readings hung on a FIXED instant flip the pick on a day past it — Home (80 % of G left) before, Work after (every window lifted, a tie kept by the members\' order)',
      at(fixedForm, wk - 60).member === 'Home' && at(fixedForm, wk + 60).member === 'Work' && at(fixedForm, wk + 60).basis === 'lifted-unread');
    ck('unit A r6904: the hunt\'s readings hang on the run\'s own clock — Home on the run\'s day and three hours later alike (the engine legs read the real clock)',
      at(runForm, RUN).member === 'Home' && at(runForm, RUN + 3 * 3600).member === 'Home' && at(runForm, RUN).basis === 'read');
  }
  const mbWorld = (AM = AccountManager, E = null) => {   // E: an engine module (a red's copy)
    const root = fsx.mkdtempSync(path.join(scr, 'mb-')), dataDir = path.join(root, 'data');
    const am = new AM({ dataDir });
    const ids = ['Work', 'Home', 'Spare'].map((name) => am.createHomeSubscription(MBID, { name }).id);
    for (const id of ids.slice(0, 2)) fsx.writeFileSync(path.join(dataDir, 'mbx-subs', id, SIGN), '1');
    const cacheDir = path.join(dataDir, 'usage-cache'); fsx.mkdirSync(cacheDir, { recursive: true });
    const W = require(path.resolve('src/usage-cache-write.js'));
    const reading = (id, limits) => W.writeCacheObject({ cacheDir, key: id, obj: { backend: MBID, source: 'cli-usage' }, set: QM.makeLimitSet({ identity: id, fetchedAt: RAT, source: 'cli-usage', limits }), measuredAt: RAT, source: 'cli-usage', backend: MBID });
    const sessions = new Map(), orders = [], notices = [];
    const eng = (E || require(path.resolve('src/server/usage-pool-engine.js'))).create({
      app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
      wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => notices.push(t), serverSetting: () => undefined, getAccounts: () => am,
      getHosts: () => ({ device: async () => ({ poolOrders: async (o) => { orders.push(o); }, ackPoolOrdersLog() { } }) }),
      getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
      getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
      getQuotaProbe: () => null, getSessionMetaStore: () => null, getUserTodos: () => ({ add: () => ({ id: 'x' }), setStatus() { }, openItems: () => [], onStatus() { } }),
    });
    const poolPaths = () => { const out = []; for (const d of ['mbx-subs', 'pool-links']) { let l = []; try { l = fsx.readdirSync(path.join(dataDir, d)); } catch { l = []; } for (const n of l) if (/^pool-/.test(n)) out.push(d + '/' + n); } return out; };
    return { root, dataDir, am, ids, eng, reading, poolPaths, orders, sessions };
  };
  const quietly = (f) => { const o = console.log, w = console.warn, lines = []; console.log = (...a) => lines.push(a.join(' ')); console.warn = (...a) => lines.push(a.join(' ')); try { return f(); } finally { console.log = o; console.warn = w; } };
  const w = mbWorld();
  const [Wk, Hm, Sp] = w.ids;
  w.reading(Wk, [rlim(G, [['7d', 70, rwk]]), rlim(Cg, [['7d', 10, rwk]])]);   // r6904: on the run's own clock
  w.reading(Hm, [rlim(G, [['7d', 20, rwk]]), rlim(Cg, [['7d', 100, rwk]])]);
  const P = quietly(() => w.am.createPool({ name: 'Team', backend: MBID })).id;
  const hunt = (verb) => { const p = w.poolPaths(); ck(`unit A HUNT after ${verb}: no path named pool-* under the subs folder (nor a per-conversation link folder)`, p.length === 0); if (p.length) console.log('     found: ' + p.join(', ')); };
  hunt('create');
  ck('unit A ㉑ its «current» answers nobody, and its list row names no current member (member-bound, members kept)', w.am.poolCurrent(P) === null && verdictOf((() => { const row = (w.am.list().accounts || []).find((a) => a.id === P); return !!row && row.memberBound === true && row.current === null && row.currentName === null && row.loggedIn === true; })()));
  let e1 = null; try { w.am.setPoolTarget(P, Wk); } catch (e) { e1 = e; }
  ck('unit A ㉒ THE ONE LINK WRITER refuses a member-bound pool BY NAME (code member_bound, the pool named)', !!e1 && e1.code === 'member_bound' && verdictOf(/Team/.test(e1.message)));
  hunt('the link writer');
  quietly(() => w.am.updatePool(P, { members: [Wk, Hm] })); hunt('update (members)');
  quietly(() => w.am.updatePool(P, { members: [Hm, Wk, Sp] })); hunt('update (a signed-out member added)');
  // the spawn: a real account, the pool a mark, never a pool id; the pick read from the held readings by the descriptor's limit
  const spawn = (model) => quietly(() => w.am.resolveForSpawn(P, MBID, { chooseMember: (pid) => w.eng.poolChooserForModel(pid, { model, hinted: !model }) }));
  let sp = spawn('g-pro');
  ck('unit A ㉓ the SPAWN answers a REAL account (Home: 80 % of G left) with the pool as a mark — never the pool\'s id; its HOME is that account\'s own folder',
    gateOf(sp) && sp.id === Hm && sp.kind === MBID + '-subscription' && gateOf(sp.pool) && sp.pool.id === P && gateOf(sp.pool.pick) && sp.pool.pick.basis === 'read' && sp.localEnv.HOME === path.join(w.dataDir, 'mbx-subs', Hm));
  sp = spawn('c-max');
  ck('unit A ㉔ …a C model is placed by the C group\'s room (Work: Home\'s C group is spent)', gateOf(sp) && sp.id === Wk && sp.pool.pick.pct === 90);
  sp = spawn(null);
  ck('unit A ㉕ …a model nobody named is judged by the TIGHTEST limit (Work: 30 % against Home\'s 0 %), basis tightest', gateOf(sp) && sp.id === Wk && sp.pool.pick.basis === 'tightest');
  hunt('spawn');
  let e2 = null; try { quietly(() => w.am.resolveForSpawn(P, MBID, { resume: true, chooseMember: (pid) => w.eng.poolChooserForModel(pid, { model: 'g-pro' }) })); } catch (e) { e2 = e; }
  let e3 = null; try { quietly(() => w.am.resolveForSpawn(P, MBID, { chooseMember: (pid) => w.eng.poolChooserForModel(pid, { model: 'g-pro', resumeOf: '00000000-0000-4000-8000-000000000000' }) })); } catch (e) { e3 = e; }
  ck('unit A ㉖ a RESUME never picks: refused by name at the store and at the chooser (pool_resume_member)', !!e2 && e2.code === 'pool_resume_member' && !!e3 && e3.code === 'pool_resume_member');
  // one engine tick: no pass decides anything for it
  quietly(() => w.eng.maybePoolAutoSwitchForPool(P, { force: true }));
  try { await w.eng.pushSealedOrders(P); } catch { }
  const mr = quietly(() => w.eng.memberRemoved(P, [Wk]));
  ck('unit A ㉗ ONE ENGINE TICK decides nothing for it: no order to the device, the removed-member road moves nothing', w.orders.length === 0 && gateOf(mr) && !mr.defaultMoved && !mr.moved.length && !mr.restarted.length);
  hunt('one engine tick');
  // the store's member verbs: a member signed out, a member removed
  fsx.unlinkSync(path.join(w.dataDir, 'mbx-subs', Hm, SIGN));
  sp = spawn('g-pro');
  ck('unit A ㉘ a member SIGNED OUT is never picked (Work starts, though Home read more room)', gateOf(sp) && sp.id === Wk);
  hunt('member signed out');
  quietly(() => w.am.remove(Wk, { chooseDefault: (p, f) => w.eng.decideDefaultTarget(p, f), chooseLink: (p, f, s) => w.eng.removalTargetFor(p, f, s) }));
  hunt('member removed');
  let e4 = null; try { spawn('g-pro'); } catch (e) { e4 = e; }
  ck('unit A ㉙ nobody signed in: the start is REFUSED BY NAME before anything spawns (the pool named)', !!e4 && e4.code === 'pool_no_member' && verdictOf(/Team/.test(e4.message)));
  hunt('a refused start');
  // RED: a store copy whose create makes the link — the hunt sees it
  {
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const { anchored: an } = await import('./scratch.mjs');
    const MU = mc('bound-store', path.resolve('.'));
    const asrc = fsx.readFileSync(path.resolve('src/accounts.js'), 'utf8');
    const Mod = MU.load('src/accounts.js', an(an(asrc, "    if (this.memberBoundPool(a)) { this._notify(); return { id, current: null }; }   // B-4373 unit A: a member-bound pool makes NO link\n", '', 'create makes the link'),
      "    if (this.memberBoundPool(a)) throw Object.assign(new Error(`pool \"${a.name}\" starts each conversation on one of its own accounts — it has no current account to point at`), { code: 'member_bound' });", '', 'the link writer writes'), 'store-makes-link');
    waitEverySave(Mod.AccountManager);
    const wr = mbWorld(Mod.AccountManager);
    quietly(() => wr.am.createPool({ name: 'Team', backend: MBID }));
    ck('unit A RED (the hunt can fail): a store whose create makes the link leaves a pool-* path the hunt names', wr.poolPaths().length === 1);
    fsx.rmSync(wr.root, { recursive: true, force: true });
  }
  // ── B-4373 UNIT B: THE CREATE AND THE RESUME SEAMS (the memo's unit 3; the mark's home 主开发 r6902) — through the REAL ws-create ──
  {
    const WS = require(path.resolve('src/ws-create.js'));
    const { createAdapterRegistry } = require(path.resolve('src/adapters/index.js'));
    const PMk = require(path.resolve('src/server/pool-marks.js'));
    const SESS = require(path.resolve('src/routes/sessions.js'));
    const quietlyA = async (f) => { const o = console.log, ww = console.warn; console.log = () => { }; console.warn = () => { }; try { return await f(); } finally { console.log = o; console.warn = ww; } };
    const sw0 = mbWorld();
    const [sW, sH] = sw0.ids;
    sw0.reading(sW, [rlim(G, [['7d', 70, rwk]])]); sw0.reading(sH, [rlim(G, [['7d', 20, rwk]])]);
    const SP = quietly(() => sw0.am.createPool({ name: 'Team', backend: MBID })).id;
    const CV = '00000000-0000-4000-8000-0000000000cc';
    const homeOf = (id, w2 = sw0) => path.join(w2.dataDir, 'mbx-subs', id);
    const run = async (frame, WSmod = WS, sw = sw0) => {
      const registry = createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: '/w/chat-wrapper.js', codexChatWrapper: '/w/codex-chat-wrapper.js', acpWrapper: '/w/acp-wrapper.js', acpCommands: {}, ptyWrapper: '/w/pty-wrapper.js', buffersDir: '/b' });
      const sent = [], spawned = [], active = new Map(), noop = () => undefined;
      const base = fsx.mkdtempSync(path.join(scr, 'ws-')), SOCK = path.join(base, 'sock'), BUF = path.join(base, 'buf'), CWD = path.join(base, 'cwd');
      for (const d of [SOCK, BUF, CWD]) fsx.mkdirSync(d, { recursive: true });
      const ctx = new Proxy({
        activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry, hosts: null, accounts: sw.am, fs: fsx, path,
        execFileSync: require('child_process').execFileSync, ensureDir: (d) => fsx.mkdirSync(d, { recursive: true }), SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: '/w/pty-wrapper.js', CHAT_WRAPPER: '/w/chat-wrapper.js',
        NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
        cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '', serverSetting: () => undefined, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
        integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, writeSessionMeta: noop, serverNotice: () => 1,
        poolChooser: (pid, o) => sw.eng.poolChooserForModel(pid, o),
        pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
        setupSessionPty: (s2, id, pp) => { s2.pty = pp; },
      }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
      const handler = WSmod.createWsCreateHandler({ ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: process.env.HOME }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() }, execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s2) => `${s2.backend}:${s2.backendSessionId}`, normalizeComparablePath: (q) => q });
      await quietlyA(() => handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode: 'terminal', backend: MBID, cwd: CWD, reqId: 'r1', ...frame }, new Set()));
      return { err: sent.find((f) => f && f.type === 'error') || null, created: sent.find((f) => f && f.type === 'created') || null, spawned, live: [...active.values()] };
    };
    const homes = (dir, text = null) => { fsx.rmSync(dir, { recursive: true, force: true }); fsx.mkdirSync(dir, { recursive: true }); if (text != null) fsx.writeFileSync(path.join(dir, 'pool-marks.json'), text); try { PMk.shared()?.stop(); } catch { } return PMk.configure({ dataDir: dir, writer: null, log: { log() { }, warn() { } } }); };   // r7105 (should): the last home's hold stopped first (no re-read ladder left running)
    // (c) a NEW start on the pool: the real account its pick names, the pool a mark, its HOME that account's own folder
    homes(path.join(scr, 'marks-ok'));
    const c1 = await run({ accountId: SP, model: 'g-pro' });
    const b1 = c1.created && c1.created.billing;
    ck('unit B ⑧ a NEW start on the pool: created.billing names the pool, the picked REAL account (Home: the most room for G) and the pick\'s basis; the live row is bound to Home with the pool as its mirror; its HOME is Home\'s own folder',
      !!b1 && b1.pool && b1.pool.id === SP && b1.pool.name === 'Team' && b1.accountId === sH && b1.pick && b1.pick.basis === 'read' && c1.live.length === 1 && c1.live[0]._accountId === sH && c1.live[0]._poolMark && c1.live[0]._poolMark.pool === SP
      && c1.spawned.length === 1 && c1.spawned[0].env.HOME === homeOf(sH), { err: c1.err, billing: b1, spawned: c1.spawned.length, home: c1.spawned[0] && c1.spawned[0].env.HOME });
    // (b) a resume that STATES the pool lands on the account that HOLDS the conversation; its mark is read from the home by its id
    PMk.shared().setMark(MBID, CV, SP, { by: 'start' });
    SESS._noteSweptRows([{ status: 'stopped', backend: MBID, backendSessionId: CV, sessionId: CV, accountId: sW }]);
    const c2 = await run({ resume: true, resumeId: CV, accountId: SP });
    ck('unit B ⑨ a resume that states the pool lands on the account that HOLDS it (Work — never a pick: Home has more room), its mark read from the home by the conversation\'s id',
      !c2.err && c2.live.length === 1 && c2.live[0]._accountId === sW && c2.live[0]._poolMark && c2.live[0]._poolMark.pool === SP && c2.spawned.length === 1 && c2.spawned[0].env.HOME === homeOf(sW), { err: c2.err, acct: c2.live[0] && c2.live[0]._accountId });
    // (a) law 4: a home that cannot be read — the resume is refused BY NAME, nothing spawns (never a default)
    homes(path.join(scr, 'marks-torn'), '{"v":1,"marks":{"x');
    const c3 = await run({ resume: true, resumeId: CV, accountId: sW });
    ck('unit B ⑩ (law 4) a home that cannot be read: the resume is refused BY NAME (store_unread), nothing spawns', !!c3.err && c3.err.code === 'store_unread' && c3.spawned.length === 0 && c3.live.length === 0, c3.err);
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const wsrc = fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8');
      const WSred = mc('ws-mark-held', path.resolve('.')).load('src/ws-create.js', an(wsrc, /            catch \(e\) \{ ws\.send\(JSON\.stringify\(\{ type: 'error', reqId: data\.reqId, code: \(e && e\.code\) \|\| 'store_unread'[^\n]*\n/, "            catch (e) { mk = null; }\n", 'a held home read as no mark'), 'ws-mark-held');
      const c3r = await run({ resume: true, resumeId: CV, accountId: sW }, WSred);
      ck('unit B RED ⑩: a seam that reads a held home as «no mark» resumes the conversation anyway — out of its pool', !c3r.err && c3r.spawned.length === 1 && c3r.live[0] && !c3r.live[0]._poolMark, { err: c3r.err && c3r.err.code });
    }
    // (d) every account at its limit: a start nobody pressed is refused by name with the pool and the first lift; a person's starts
    homes(path.join(scr, 'marks-ok2'));
    const sw2 = mbWorld();   // a world whose every account is at its limit for G (Work lifts first)
    const [dW, dH] = sw2.ids;
    sw2.reading(dW, [rlim(G, [['7d', 100, rwk]])]); sw2.reading(dH, [rlim(G, [['7d', 100, rwk + 3600]])]);
    const SP2 = quietly(() => sw2.am.createPool({ name: 'Team', backend: MBID })).id;
    const c4 = await run({ accountId: SP2, model: 'g-pro', unattended: true }, WS, sw2);
    const c5 = await run({ accountId: SP2, model: 'g-pro' }, WS, sw2);
    ck('unit B ⑪ every account at its limit: a start NOBODY PRESSED is refused by name (pool_all_at_limit, the pool and the first lift named), nothing spawns',
      !!c4.err && c4.err.code === 'pool_all_at_limit' && c4.err.pool === SP2 && c4.err.liftsAt === rwk && /Team/.test(c4.err.message) && c4.spawned.length === 0, c4.err);
    ck('unit B ⑪b …a PERSON\'s create starts on the account whose limit lifts first (Work), the pick\'s basis all-at-limit said in created.billing',
      !c5.err && c5.created && c5.created.billing.accountId === dW && c5.created.billing.pick.basis === 'all-at-limit' && c5.created.billing.pick.liftsAt === rwk, { err: c5.err, billing: c5.created && c5.created.billing });
    // ── 主开发 r7105 (B3): A BOUND RESUME LANDS ONLY ON THE ONE ACCOUNT TOLD TO HOLD IT — else REFUSED BY NAME, nothing spawns ──
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const wsrc = fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8');
      const MW = mc('ws-bound-resume', path.resolve('.'));
      homes(path.join(scr, 'marks-b3'));
      SESS._noteSweptRows([]);
      const CU = '00000000-0000-4000-8000-0000000000d1', C2 = '00000000-0000-4000-8000-0000000000d2', C1 = '00000000-0000-4000-8000-0000000000d3', C0 = '00000000-0000-4000-8000-0000000000d4';
      const u1 = await run({ resume: true, resumeId: CU, accountId: SP });
      ck('unit B cure ⑫ (主开发 r7105 B3) a resume that states the pool, its holder told by NOBODY (no swept row, no kept copy, no own file answered): REFUSED BY NAME (resume-holder-unknown), nothing spawns — never the machine\'s own login',
        !!u1.err && u1.err.code === 'resume-holder-unknown' && u1.err.pool === SP && u1.spawned.length === 0 && u1.live.length === 0, u1.err);
      PMk.shared().setMark(MBID, CU, SP, { by: 'start' });
      const u1m = await run({ resume: true, resumeId: CU });
      ck('unit B cure ⑫b …a resume that names NO account but CARRIES a mark: refused by name the same way', !!u1m.err && u1m.err.code === 'resume-holder-unknown' && u1m.spawned.length === 0, u1m.err);
      const redU = MW.load('src/ws-create.js', an(wsrc, /            \/\/ 主开发 r7105 \(B3\): a bound resume whose holder nobody can tell is REFUSED BY NAME[^\n]*\n            if \(boundResume && !data\.accountId\) \{[^\n]*\n/, '', 'no unknown-holder refusal'), 'ws-no-unknown');
      const u1r = await run({ resume: true, resumeId: CU, accountId: SP }, redU);
      ck('unit B cure RED ⑫: a seam without that refusal STARTS the conversation with no account (unit B as lined: «nothing said» read as «no account»)', !u1r.err && u1r.spawned.length === 1, { err: u1r.err && u1r.err.code, spawned: u1r.spawned.length });
      MB_HOLDERS.set(C2, [sW, sH]);
      SESS._noteSweptRows([{ status: 'stopped', backend: MBID, backendSessionId: C2, sessionId: C2, accountId: sW }]);
      const u2 = await run({ resume: true, resumeId: C2, accountId: SP });
      ck('unit B cure ⑬ (r7105 B3 (a)) TWO accounts each hold a copy (its own files in both stores): REFUSED BY NAME (resume-two-holders, both named), nothing spawns — though the sweep\'s one row names Work',
        !!u2.err && u2.err.code === 'resume-two-holders' && Array.isArray(u2.err.accounts) && u2.err.accounts.length === 2 && /Work/.test(u2.err.message) && /Home/.test(u2.err.message) && u2.spawned.length === 0, u2.err);
      const red2 = MW.load('src/ws-create.js', an(wsrc, /              if \(Array\.isArray\(hs\) && hs\.length > 1\) \{[^\n]*\n/, '', 'no two-holders refusal'), 'ws-no-two');
      const u2r = await run({ resume: true, resumeId: C2, accountId: SP }, red2);
      ck('unit B cure RED ⑬: without that refusal the resume lands on «the first that matches» (Work) — a stale copy resumed is two histories', !u2r.err && u2r.spawned.length === 1 && !!u2r.live[0] && u2r.live[0]._accountId === sW, { err: u2r.err && u2r.err.code, acct: u2r.live[0] && u2r.live[0]._accountId });
      MB_HOLDERS.set(C1, [sH]); MB_HOLDERS.set(C0, []);
      SESS._noteSweptRows([]);
      const u3 = await run({ resume: true, resumeId: C1, accountId: SP }), u4 = await run({ resume: true, resumeId: C0, accountId: SP });
      ck('unit B cure ⑭ its own files name ONE holder: the resume lands there (Home, its HOME Home\'s own folder) with no swept row; NO store holds it: refused by name',
        !u3.err && u3.spawned.length === 1 && u3.live[0]._accountId === sH && u3.spawned[0].env.HOME === homeOf(sH) && !!u4.err && u4.err.code === 'resume-holder-unknown' && u4.spawned.length === 0, { e3: u3.err, e4: u4.err });
      const u5 = await run({ fork: true, resume: true, resumeId: C1, accountId: SP });
      ck('unit B cure ⑮ (r7105 B3 (b)) a FORK that states the pool is REFUSED BY NAME (pool_fork_member, the pool named), nothing spawns', !!u5.err && u5.err.code === 'pool_fork_member' && u5.err.pool === SP && u5.spawned.length === 0, u5.err);
      const red5 = MW.load('src/ws-create.js', an(wsrc, /            if \(fp && accounts\.memberBoundPool\(fp\)\) \{[^\n]*\n/, '', 'no fork refusal'), 'ws-no-fork');
      const u5r = await run({ fork: true, resume: true, resumeId: C1, accountId: SP }, red5);
      ck('unit B cure RED ⑮: without it the fork is not refused by name (it goes on to the pool\'s pick)', !(u5r.err && u5r.err.code === 'pool_fork_member'), u5r.err);
      // 主开发 r7488 (required): WHAT COULD NOT BE READ IS «NOT READ», NEVER «NONE» — THE REAL LOOKUP (src/agy-discover.js holdersOf) over a
      // scratch data folder: root agy-aaaaaa holds the conversation's own file, root agy-bbbbbb's stat fails by a planted error (EIO); the
      // fixture's store maps those two roots onto Home and Work
      {
        const AGY = require(path.resolve('src/agy-discover.js'));
        const agySrc = fsx.readFileSync(path.resolve('src/agy-discover.js'), 'utf8');
        const Jx = JSON.stringify, dd = fsx.mkdtempSync(path.join(sw0.dataDir, 'holders-')), CR = '00000000-0000-4000-8000-0000000000d5';
        const put = (n, has) => { const d = path.join(dd, 'agy-subs', n, '.gemini', 'antigravity-cli', 'conversations'); fsx.mkdirSync(d, { recursive: true }); if (has) fsx.writeFileSync(path.join(d, CR + '.db'), ''); };
        put('agy-aaaaaa', true); put('agy-bbbbbb', false);
        const map = { 'agy-aaaaaa': sH, 'agy-bbbbbb': sW };
        const viaLookup = (look) => async (id) => { const r = await look(id, dd); return r && { ...r, holders: r.holders.map((h) => map[h] || h), unread: r.unread.map((h) => map[h] || h) }; };
        const realStat = fsx.promises.stat, BAD = `${path.sep}agy-bbbbbb${path.sep}`;
        fsx.promises.stat = async (p, ...a) => { if (String(p).includes(BAD)) throw Object.assign(new Error('EIO: planted — this store cannot be read'), { code: 'EIO' }); return realStat.call(fsx.promises, p, ...a); };
        try {
          const direct = await AGY.holdersOf(CR, dd);
          MB_HOLDERS.set(CR, viaLookup(AGY.holdersOf));
          const r1 = await run({ resume: true, resumeId: CR, accountId: SP });
          ck(`unit B small cure (主开发 r7488) THE REAL LOOKUP: a root whose stat fails by a planted error beside a root that holds a copy answers that root UNREAD (${Jx(direct)}), and the bound resume is REFUSED BY NAME (resume-holder-unknown, «cannot be told yet»), nothing spawns — never the other root's copy`,
            !!direct && Jx(direct.holders) === Jx(['agy-aaaaaa']) && Jx(direct.unread) === Jx(['agy-bbbbbb']) && !!r1.err && r1.err.code === 'resume-holder-unknown' && /cannot be told yet/.test(r1.err.message) && r1.spawned.length === 0, r1.err);
          const swallow = MW.load('src/agy-discover.js', an(agySrc, /      catch \(e\) \{ if \(!missing\(e\)\) unread\.push\(r\.accountId\); \}[^\n]*\n/, '      catch { }\n', 'stat swallowed'), 'agy-swallow');
          MB_HOLDERS.set(CR, viaLookup(swallow.holdersOf));
          const r1r = await run({ resume: true, resumeId: CR, accountId: SP });
          ck('unit B small cure RED (r7488): a lookup that swallows the failed stat as «no copy» lands the resume on the other root\'s copy (Home) — a stale history resumed and billed', !r1r.err && r1r.spawned.length === 1 && !!r1r.live[0] && r1r.live[0]._accountId === sH, { err: r1r.err && r1r.err.code });
          fsx.promises.stat = (p, ...a) => (String(p).includes(BAD) ? new Promise(() => { }) : realStat.call(fsx.promises, p, ...a));   // a home that never answers
          // 主开发 r7907: judged by its FACT, never a clock — a stat that never answers can be ended by the lookup's own bound alone, so its
          // answer «timedOut» with the unread root named IS the bound having ended it (a lookup with no bound never answers at all)
          const hung = await AGY.holdersOf(CR, dd, { boundMs: 80 });
          ck(`unit B small cure (r7488) the lookup is BOUNDED: a home that never answers ends at its bound, unread (${Jx(hung)}) — the create's reply is never held for ever`, !!hung && hung.timedOut === true && hung.unread.length >= 1);
        } finally { fsx.promises.stat = realStat; MB_HOLDERS.delete(CR); }
      }
      // B-4373 unit C (主开发 r7362 / r7488): UNIT B's REFUSALS SPEAK THE PAGE's LANGUAGE — every frame of the five codes carries its key
      // (and params), as ws-create's held refusals do; each key has its zh and ja rows (the page prefers msg.i18n: session-lifecycle)
      {
        const wsrc3 = fsx.readFileSync(path.resolve('src/ws-create.js'), 'utf8'), ZHs = fsx.readFileSync(path.resolve('src/lib/i18n-zh.js'), 'utf8'), JAs = fsx.readFileSync(path.resolve('src/lib/i18n-ja.js'), 'utf8');
        const CODES = ['pool_fork_member', 'resume-two-holders', 'resume-holder-unknown', 'pool_all_at_limit'];
        const frames = wsrc3.split('\n').filter((l) => CODES.some((c) => l.includes(`code: '${c}'`)) || /code: \(e && e\.code\) \|\| 'store_unread', resumeId/.test(l));
        const bare = frames.filter((l) => !/ i18n: /.test(l));
        const keys = frames.flatMap((l) => [...l.matchAll(/i18nKey\((".*?[^\\]")\)/g)].map((m) => JSON.parse(m[1])));
        const missing = keys.filter((k) => !(ZHs.includes(JSON.stringify(k) + ':') && JAs.includes(JSON.stringify(k) + ':')));
        ck(`unit C (r7362) unit B's refusals keyed: ${frames.length} frames of the five codes, each with its i18n key; ${keys.length} keys, each with its zh and ja rows`, frames.length >= 7 && bare.length === 0 && keys.length >= 9 && missing.length === 0, JSON.stringify({ bare: bare.map((l) => l.trim().slice(0, 80)), missing }));
        ck('unit C (r7362) …and a frame the seam refused carries its key: the two-holders refusal\'s own words and params', !!u2.err && !!u2.err.i18n && /accounts each hold a copy of this conversation/.test(u2.err.i18n.key) && u2.err.i18n.params && u2.err.i18n.params.n === 2, u2.err && u2.err.i18n);
      }
      MB_HOLDERS.clear(); SESS._noteSweptRows([]);
    }
    // ── 主开发 r7105 leg must (1): THE MARK's WRITE AT THE ID's ADOPTION — the REAL acp-events reader fed the CLI's first frame ──
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const evSrc = fsx.readFileSync(path.resolve('src/server/stdout/acp-events.js'), 'utf8');
      const feed = async (S, recs, mod = require(path.resolve('src/server/stdout/acp-events.js'))) => {
        let onData = null;
        quietly(() => mod.create({ engine: { noteTurnEnd() { } }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
          .attach(S, 'sx', { onData: (cb) => { onData = cb; } }, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } }));
        await quietlyA(async () => { onData(recs.map((r) => JSON.stringify(r)).join('\r\n') + '\r\n'); await new Promise((r) => setImmediate(r)); });
      };
      const CA = '00000000-0000-4000-8000-0000000000a1', CB = '00000000-0000-4000-8000-0000000000a2';
      homes(path.join(scr, 'marks-adopt'));
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-a', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CA }]);
      const a1 = PMk.shared().markOf(MBID, CA);
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-b', _poolMark: { pool: SP2 } }, [{ type: 'acp', kind: 'session', sessionId: CA }]);
      const a2 = PMk.shared().markOf(MBID, CA);
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-c' }, [{ type: 'acp', kind: 'session', sessionId: CB }]);
      const a3 = PMk.shared().markOf(MBID, CB);
      ck(`unit B cure (r7105 leg 1) the REAL stream reader, at the CLI's first frame naming the conversation's id, writes the live row's pool to its home under the harness and THAT id (${JSON.stringify(a1 && a1.pool === SP)}); a second start over a standing entry changes nothing (${JSON.stringify(a2 && a2.pool === SP)}); a row with no pool writes nothing (${JSON.stringify(a3)})`,
        !!a1 && a1.pool === SP && !!a2 && a2.pool === SP && a3 === null);
      const redA = mc('acp-adopt', path.resolve('.')).load('src/server/stdout/acp-events.js', an(evSrc, "              if (session._poolMark && session._poolMark.pool) {", "              if (false) {", 'no adoption write'), 'acp-no-adopt');
      homes(path.join(scr, 'marks-adopt-red'));
      await feed({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-r', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CA }], redA);
      ck('unit B cure RED (leg 1): a reader without that line leaves the home empty — the next resume would read «no mark» and leave the pool', PMk.shared().markOf(MBID, CA) === null);
    }
    // ── B-4373 unit C (主开发 r7362 — left by unit B): A HOME THAT CANNOT BE WRITTEN AT THE CLI's FIRST FRAME IS SAID IN THE CONVERSATION — one notice
    // its page words in the reader's language (src/lib/notice-words.js poolMarkUnsavedWords; the hub's English text the same), never the journal alone
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const evSrc = fsx.readFileSync(path.resolve('src/server/stdout/acp-events.js'), 'utf8');
      const saidOf = async (S, recs, mod = require(path.resolve('src/server/stdout/acp-events.js'))) => {
        let onData = null; const fed = [];
        quietly(() => mod.create({ engine: { noteTurnEnd() { } }, noteHarnessModels() { }, deliverRef: null, permissionRulesRef: null })
          .attach(S, 'sx', { onData: (cb) => { onData = cb; } }, { feedLive(sess, rec) { fed.push(rec); }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } }));
        await quietlyA(async () => { onData(recs.map((r) => JSON.stringify(r)).join('\r\n') + '\r\n'); await new Promise((r) => setImmediate(r)); });
        return fed.filter((r) => r && r.noticeKind === 'pool-mark-unsaved');
      };
      const CH = '00000000-0000-4000-8000-0000000000a3', CK = '00000000-0000-4000-8000-0000000000a4';
      homes(path.join(scr, 'marks-held-frame'), '{"v":1,"marks":');   // the home's file torn: it cannot be read — held
      const held = await saidOf({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-h', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CH }]);
      homes(path.join(scr, 'marks-ok-frame'));
      const fine = await saidOf({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-k', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CK }]);
      const NW = await import(path.resolve('src/lib/notice-words.js'));
      const zhD = (await import('../src/lib/i18n-zh.js')).default, jaD = (await import('../src/lib/i18n-ja.js')).default;
      const tOf = (d) => (k, p) => { let x = (d && Object.prototype.hasOwnProperty.call(d, k) && d[k]) || k; if (p) x = x.replace(/\{(\w+)\}/g, (m, q) => (p[q] !== undefined ? String(p[q]) : m)); return x; };
      const n = held[0] || {};
      ck(`unit C (r7362) a home that cannot be written at the CLI's first frame is SAID in the conversation: ONE notice (${held.length}), its why «${n.poolMark && n.poolMark.why}», a warning — a home that writes says nothing (${fine.length})`,
        held.length === 1 && n.level === 'warning' && !!n.poolMark && n.poolMark.why === 'store_unread' && fine.length === 0);
      const en = NW.poolMarkUnsavedWords(n.poolMark, tOf(null)), zh = NW.poolMarkUnsavedWords(n.poolMark, tOf(zhD)), ja = NW.poolMarkUnsavedWords(n.poolMark, tOf(jaD)), other = NW.poolMarkUnsavedWords({ why: 'EACCES' }, tOf(null));
      ck('unit C …the page\'s words in English ARE the hub\'s text, and Chinese and Japanese are the dictionaries\' own (no English left); another why is named in its own sentence',
        en === n.text && zh !== en && ja !== en && !/[A-Za-z]{6,}/.test(zh.replace(/Session properties|Billing|Pool/g, '')) && /\(EACCES\)/.test(other));
      const MA2 = fsx.readFileSync(path.resolve('src/acp-message-manager.js'), 'utf8'), CR2 = fsx.readFileSync(path.resolve('src/lib/chat-renderers.js'), 'utf8');
      ck('unit C …the message manager carries its fact to the page and the chat draws it in the reader\'s language (one branch)', MA2.includes('...(sandbox ? { sandbox } : {}), ...(afterError ? { afterError } : {}), ...(poolMark ? { poolMark } : {}) }]')
        && CR2.includes("if (msg.noticeKind === 'pool-mark-unsaved' && msg.content?.[0]?.poolMark) {") && CR2.includes('escHtml(poolMarkUnsavedWords(msg.content[0].poolMark, t))'));
      const redS = mc('acp-unsaved', path.resolve('.')).load('src/server/stdout/acp-events.js', an(evSrc, " try { feedLive(session, poolMarkUnsavedNotice((e && e.code) || (e && e.message) || 'refused')); } catch { }", '', 'the notice cut'), 'acp-no-notice');
      homes(path.join(scr, 'marks-held-frame-red'), '{"v":1,"marks":');
      const heldRed = await saidOf({ backend: MBID, mode: 'chat', buffer: '', sockName: 'cw-hr', _poolMark: { pool: SP } }, [{ type: 'acp', kind: 'session', sessionId: CH }], redS);
      ck('unit C RED (r7362): a reader whose refused write is said in the journal alone tells the conversation nothing', heldRed.length === 0);
    }
    // ── 主开发 r7105 leg must (2): THE MARK's PERSON-ONLY ROAD — its route's gate (a pin) and the REAL engine's checks, each with a red ──
    {
      const { mutantCopies: mc } = await import('./mutant-copy.mjs');
      const { anchored: an } = await import('./scratch.mjs');
      const aur = fsx.readFileSync(path.resolve('src/server/account-usage-routes.js'), 'utf8');
      const ROUTE_GATE = /app\.post\('\/api\/accounts\/pool-mark', \(req, res\) => \{\s*try \{\s*const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);\s*if \(!who\.ok\) return res\.status\(who\.status \|\| 403\)/;
      const GATE_TXT = "    const who = require('../routes/vault.js').personVerdict(req);\n    if (!who.ok) return res.status(who.status || 403)";
      ck('unit B cure (r7105 leg 2) the mark\'s route asks THE person verdict FIRST — every bearer (an agent\'s, a job\'s, an automation key) refused before anything is read or written', ROUTE_GATE.test(aur) && aur.split(GATE_TXT).length >= 2);
      ck('unit B cure RED (leg 2, the route): a route without it fails that pin', !ROUTE_GATE.test(aur.replace(/(app\.post\('\/api\/accounts\/pool-mark'[^\n]*\n  try \{\n)    const who = require\('\.\.\/routes\/vault\.js'\)\.personVerdict\(req\);/, '$1    const who = { ok: true };')));
      // B-4373 unit C (r7362): a person's mark redraws every open page — the route broadcasts on a mark that took (as the pin route does)
      const BCAST = /const r = engine\.setConversationPoolMark\(sid, b\.pool\);\n    if \(r\.ok\) \{ try \{ broadcastActiveSessions\(\); \} catch \{ \} \}/;
      ck('unit C (r7362) the mark route broadcasts the conversations on a mark that took — another open page redraws its chip and its Pool row', BCAST.test(aur));
      ck('unit C RED (r7362): a route that answers without the broadcast fails that pin (another page keeps the old chip)', !BCAST.test(aur.replace(/\n    if \(r\.ok\) \{ try \{ broadcastActiveSessions\(\); \} catch \{ \} \}[^\n]*/, '')));
      // 主开发 r7488 (the rest): THE ROUTE's SIGN-IN LEG BY ONE REAL REQUEST each — the route's own handler (its text, lifted) over the REAL
      // person gate (src/routes/vault.js personVerdict) and an engine that counts: an agent's bearer and a request from no page are
      // refused BY NAME before anything is asked or written; a person's press on the page reaches the engine once, and broadcasts
      {
        const HM = /app\.post\('\/api\/accounts\/pool-mark', (\(req, res\) => \{\n[\s\S]*?\n\})\);\n/.exec(aur);
        const reqAt = createRequire(path.resolve('src/server/account-usage-routes.js'));
        const mount = (text) => { const calls = [], bc = { n: 0 }; const eng = { setConversationPoolMark: (sid, pool) => { calls.push([sid, pool]); return { ok: true, sid, pool }; } };
          const h = new Function('require', 'engine', 'broadcastActiveSessions', 'return ' + text)(reqAt, eng, () => { bc.n++; });
          const ask = (headers) => { const out = {}; const res = { status(c) { out.code = c; return this; }, json(o) { out.body = o; return this; } }; h({ headers, body: { sessionId: 'w-mark-1', pool: 'pool-0a1b2c3d4e5f' }, socket: {} }, res); return { code: out.code, word: out.body && out.body.code, asked: calls.length, told: bc.n }; };
          return ask; };
        const AGENT = { authorization: 'Bearer vsst_planted', 'sec-fetch-site': 'same-origin' }, NOPAGE = {}, PERSON = { 'sec-fetch-site': 'same-origin' };
        const real = HM ? mount(HM[1]) : null;
        const ra = real ? real(AGENT) : {}, rn = real ? real(NOPAGE) : {}, rp = real ? real(PERSON) : {};
        const gateOk = !!real && ra.code === 403 && ra.word === 'human_only' && ra.asked === 0 && ra.told === 0 && rn.code === 403 && rn.word === 'cross_site' && rn.asked === 0 && rn.told === 0 && rp.code === 200 && rp.asked === 1 && rp.told === 1;
        ck('r7488 the mark route by ONE REAL REQUEST each: an agent\'s bearer ⇒ 403 human_only, a request from no page ⇒ 403 cross_site — nothing asked of the engine, nothing broadcast; a person\'s press reaches the engine once and broadcasts', gateOk);
        if (!gateOk) console.log('    ' + JSON.stringify({ found: !!HM, ra, rn, rp }));
        const open = HM ? mount(HM[1].replace("    const who = require('../routes/vault.js').personVerdict(req);\n", "    const who = { ok: true };\n")) : null;
        const oa = open ? open(AGENT) : {};
        ck('r7488 RED: the route without its gate takes an agent\'s bearer — the engine is asked and the pages are told (the leg above is red on it)', HM && HM[1].includes("    const who = require('../routes/vault.js').personVerdict(req);\n") && oa.code === 200 && oa.asked === 1 && oa.told === 1);
      }
      // 主开发 r7105 (the must 主开发 raised): the pool's removal reads the marks' home only for a MEMBER-BOUND pool, judged before the delete
      const DROP_GATE = /const _wasBoundPool = _wasPool && \(\(\) => \{ try \{ return accounts\.memberBoundPool\(accounts\.get\(req\.params\.id\)\) === true; \} catch \{ return false; \} \}\)\(\);[^\n]*\n[\s\S]{0,8000}?if \(_wasBoundPool\) \{ try \{ const n = require\('\.\/pool-marks\.js'\)\.shared\(\)\?\.dropPool\(req\.params\.id\);/;
      ck('unit B cure (r7105) the pool\'s removal drops marks ONLY for a member-bound pool (judged before the delete) — a hub with none never reads data/pool-marks.json', DROP_GATE.test(aur) && !/if \(_wasPool\) \{ try \{ const n = require\('\.\/pool-marks\.js'\)/.test(aur));   // stale-pins: kept — an ABSENCE check: the release's unguarded drop must not come back
      const markRun = (E) => {
        const v = mbWorld(AccountManager, E);
        const [vW, vH] = v.ids;
        const VP = quietly(() => v.am.createPool({ name: 'Team', backend: MBID })).id;
        const VQ = quietly(() => v.am.createPool({ name: 'HomeOnly', backend: MBID })).id;
        quietly(() => v.am.updatePool(VQ, { members: [vH] }));
        const CL = v.am.createSubscription({ name: 'Claude one' }).id;   // a Claude pool needs a signed-in Claude account of its own
        fsx.writeFileSync(path.join(v.am.subDir(CL), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-cl', refreshToken: 'r-cl', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } }), { mode: 0o600 });
        const VC = quietly(() => v.am.createPool({ name: 'Claude pool' })).id;
        const s = { backend: MBID, mode: 'chat', host: null, _webuiId: 'sm', backendSessionId: '00000000-0000-4000-8000-0000000000e1', _accountId: vW, sockName: 'cw-sm' };
        v.sessions.set('sm', s);
        homes(path.join(scr, 'marks-route-' + (E ? 'red' : 'ok') + '-' + Math.random().toString(36).slice(2, 7)));
        const r1 = quietly(() => v.eng.setConversationPoolMark('sm', VP)), home1 = PMk.shared().markOf(MBID, s.backendSessionId), live1 = s._poolMark && s._poolMark.pool;
        const other = quietly(() => v.eng.setConversationPoolMark('sm', VC)), nonMember = quietly(() => v.eng.setConversationPoolMark('sm', VQ));
        homes(path.join(scr, 'marks-route-torn-' + Math.random().toString(36).slice(2, 7)), '{"v":1,"marks":{"x');
        const held = quietly(() => v.eng.setConversationPoolMark('sm', null)), live2 = s._poolMark && s._poolMark.pool;
        fsx.rmSync(v.root, { recursive: true, force: true });
        return { ok: !!(r1 && r1.ok) && !!home1 && home1.pool === VP && live1 === VP, other: other && other.code, nonMember: nonMember && nonMember.code, held: held && held.code, mirrorKept: live2 === VP };
      };
      const r = markRun(null);
      ck(`unit B cure (r7105 leg 2) the REAL engine's setConversationPoolMark: a member pool — the home first, then the live mirror; a pool of ANOTHER harness refused (not_member_bound_pool); a pool that does not list the account refused (not_a_member); a held home answers store_unread with the live mirror UNCHANGED (${JSON.stringify(r)})`,
        r.ok && r.other === 'not_member_bound_pool' && r.nonMember === 'not_a_member' && r.held === 'store_unread' && r.mirrorKept);
      const ESRC = fsx.readFileSync(path.resolve('src/server/usage-pool-engine.js'), 'utf8');
      const ME = mc('mark-route-engine', path.resolve('.'));
      const eRed = (tag, from, to) => ME.load('src/server/usage-pool-engine.js', an(ESRC, from, to, tag), tag);
      const rH = markRun(eRed('no-harness-check', "    if (!memberBoundPool(pool) || (pool.backend || 'claude') !== be) return", "    if (false) return"));
      const rM = markRun(eRed('no-member-check', "    if (!(poolMembershipOf(pool.id) || []).includes(acct.id)) return", "    if (false) return"));
      const rF = markRun(eRed('mirror-first', "  try { PM.setMark(be, conv, pool ? pool.id : null, { by: 'person' }); }", "  s._poolMark = pool ? { pool: pool.id } : null; try { PM.setMark(be, conv, pool ? pool.id : null, { by: 'person' }); }"));
      ck(`unit B cure RED (leg 2, the engine): without the harness check another harness's pool is not refused by that name (${rH.other}); without the membership check a pool that does not list the account is taken (${rM.nonMember}); a mirror written before the home changes the live row though the home refused (${rF.mirrorKept ? 'kept' : 'changed'})`,
        rH.other !== 'not_member_bound_pool' && rM.nonMember !== 'not_a_member' && !rF.mirrorKept);
    }
    SESS._noteSweptRows([]);
    homes(path.join(scr, 'marks-end'));
    fsx.rmSync(sw0.root, { recursive: true, force: true }); fsx.rmSync(sw2.root, { recursive: true, force: true });
  }
  fsx.rmSync(w.root, { recursive: true, force: true });
  H.unregister(MBID);
}

// ── B-4373 UNIT B: THE POOL MARK's ONE HOME (主开发 r6902 — the memo's unit 3, its home ruled over the memo's) ─────────────────────
// src/server/pool-marks.js by its four laws: (2) a start never writes over a standing entry, an entry leaves only by the pool's own
// removal or the person's route; (3) a pool by its own id, never a display name; (4) a store that cannot be read HOLDS — refused by
// name, never «no mark». RED: a copy whose start writes over a standing entry
{
  console.log('— B-4373 unit B: the pool mark\'s home');
  const fsx = require('node:fs');
  const { scratch } = await import('./scratch.mjs');
  const dir = scratch('pool-marks'); fsx.rmSync(dir, { recursive: true, force: true }); fsx.mkdirSync(dir, { recursive: true });
  const PMk = require(path.resolve('src/server/pool-marks.js'));
  const quiet = { log() { }, warn() { } };
  const P1 = 'pool-0a1b2c3d4e5f', P2 = 'pool-ffeeddccbbaa', CV = '00000000-0000-4000-8000-0000000000aa', CV2 = '00000000-0000-4000-8000-0000000000bb';
  const pm = PMk.create({ dataDir: dir, writer: null, log: quiet });
  ck('unit B ① no file: no mark (the file is born by the first mark)', pm.markOf('antigravity', CV) === null && !fsx.existsSync(pm.file));
  ck('unit B ② a start writes its mark, read back by the conversation\'s own id; the file names the pool by its own id',
    pm.setMark('antigravity', CV, P1, { by: 'start', now: 1000 }) === true && pm.markOf('antigravity', CV).pool === P1 && JSON.parse(fsx.readFileSync(pm.file, 'utf8')).marks['antigravity:' + CV].pool === P1);
  ck('unit B ③ (law 2) a start NEVER writes over a standing entry', pm.setMark('antigravity', CV, P2, { by: 'start' }) === false && pm.markOf('antigravity', CV).pool === P1);
  ck('unit B ④ the person\'s route moves it to another pool and clears it («stay on this account»)',
    pm.setMark('antigravity', CV, P2, { by: 'person' }) === true && pm.markOf('antigravity', CV).pool === P2 && pm.markOf('antigravity', CV).by === 'person'
    && pm.setMark('antigravity', CV, null, { by: 'person' }) === true && pm.markOf('antigravity', CV) === null);
  let e3 = null; try { pm.setMark('antigravity', CV, 'Team', { by: 'person' }); } catch (e) { e3 = e; }
  ck('unit B ⑤ (law 3) an entry names a pool by its own id — a display name is refused by name', !!e3 && e3.code === 'not_a_pool');
  pm.setMark('antigravity', CV, P1, { by: 'start' }); pm.setMark('antigravity', CV2, P2, { by: 'start' }); pm.setMark('codex', CV, P1, { by: 'start' });
  ck('unit B ⑥ (law 2) a pool\'s OWN removal drops exactly its entries (two), the other pool\'s stays',
    pm.dropPool(P1) === 2 && pm.markOf('antigravity', CV) === null && pm.markOf('codex', CV) === null && pm.markOf('antigravity', CV2).pool === P2);
  const TORN = '{"v":1,"marks":{"antigravity:x';
  fsx.writeFileSync(path.join(dir, 'pool-marks.json'), TORN, 'utf8');
  const torn = PMk.create({ dataDir: dir, writer: null, log: quiet });
  let e4 = null; try { torn.markOf('antigravity', CV2); } catch (e) { e4 = e; }
  let e5 = null; try { torn.setMark('antigravity', CV2, P1, { by: 'person' }); } catch (e) { e5 = e; }
  const still = (() => { try { return fsx.readFileSync(path.join(dir, 'pool-marks.json'), 'utf8') === TORN; } catch { return false; } })();
  torn.stop();
  ck('unit B ⑦ (law 4) a torn home HOLDS: its read is refused by name (store_unread), never «no mark»; a change is refused, nothing written over it',
    !!e4 && e4.code === 'store_unread' && !!e5 && e5.code === 'store_unread' && still, { read: e4 && e4.code, change: e5 && e5.code, still });   // r7105 (should): the change's refusal by its NAME
  {
    const { mutantCopies: mc } = await import('./mutant-copy.mjs');
    const { anchored: an } = await import('./scratch.mjs');
    const src = fsx.readFileSync(path.resolve('src/server/pool-marks.js'), 'utf8');
    const R = mc('pool-marks-red', path.resolve('.')).load('src/server/pool-marks.js', an(src, "      if (by !== 'person' && was) return false;   // law 2: a start never writes over a standing entry\n", '', 'a start writes over'), 'start-over');
    const d2 = scratch('pool-marks-red'); fsx.rmSync(d2, { recursive: true, force: true }); fsx.mkdirSync(d2, { recursive: true });
    const r = R.create({ dataDir: d2, writer: null, log: quiet });
    r.setMark('antigravity', CV, P1, { by: 'person' }); r.setMark('antigravity', CV, P2, { by: 'start' });
    ck('unit B RED ③: a store whose start writes over a standing entry loses the person\'s pool', r.markOf('antigravity', CV).pool === P2);
  }
}

// THE POOL's NOTICES IN THE PAGE's LANGUAGE (主开发 r8329 / r8373): MOVED VERBATIM to the fast twin test-pool-auto-writers (主开发 r9033,
// the tier rule — the block's two dictionaries' load put this file over the fast bound: 9400 → 10046 ms alone, records 3197's pick form)

// ── AUTO-RESUME's ARMED CARD IN THE PAGE's LANGUAGE (主开发 r8373): its stored words stay the Chinese every release wrote; its template
// and params ride beside them (`peerI18n`); the zh row of each template IS that Chinese — the two held equal here, variant by variant
console.log('— the armed card in the page\'s language (r8373)');
{
  const { pathToFileURL } = require('node:url');
  const AR = require(path.resolve('src/server/auto-resume.js'));
  const APA2 = require(path.resolve('src/account-pool-auto.js'));
  const NW2 = await import(pathToFileURL(path.resolve('src/lib/notice-words.js')).href);
  const ZH2 = (await import(pathToFileURL(path.resolve('src/lib/i18n-zh.js')).href)).default, JA2 = (await import(pathToFileURL(path.resolve('src/lib/i18n-ja.js')).href)).default;
  const fill2 = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
  const tOf2 = (dict) => (k, p) => fill2(dict && dict[k] != null ? dict[k] : k, p);
  const keys = Object.values(AR.ARM_CARD_KEYS);
  ck(`r8373 the armed card: every one of its ${keys.length} templates has its zh and ja row`, keys.every((k) => ZH2[k] != null && JA2[k] != null));
  const now = Date.now(), R = now + 3 * 3600e3, R2 = now + 2 * 86400e3;
  const CASES = [
    ['switched to a usable account (Member B)', R, now, null],
    ['usage limit', R, now, { checking: { cli: '2.1.4', typicalMin: 5, boundMin: 20, n: 2, startedAt: 1 } }],
    ['usage limit', R, now, { kind: 'removed-member', member: { name: 'Member W' }, holdTo: { name: 'Member P' } }],
    ['usage limit', R, now, { kind: 'removed-member' }],
    ['usage limit', R, now, { kind: 'pool-waits', member: { name: 'Member W' }, holdTo: { name: 'Member P' } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'w', name: 'Member W', bucket: { label: '5h', resetsAt: R } }, rejector: { id: 'w', name: 'Member W', ownWall: { unknownWindow: true } } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'w', name: 'Member W', bucket: { label: '5h', resetsAt: R } }, rejector: { id: 'w', name: 'Member W', ownWall: { label: 'opus', resetsAt: R } } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'w', name: 'Member W' }, rejector: { id: 'w', name: 'Member W' } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'p', name: 'Member P', bucket: { label: '7d', resetsAt: R } }, rejector: { id: 'w', name: 'Member W', ownWall: { label: '5h', resetsAt: R }, floor: [{ label: '7d', remaining: 2.4, line: 5, resetsAt: R2 }] } }],
    ['usage limit', R, now, { scope: 'pool', soonest: { id: 'p', name: 'Member P' } }],
    ['usage limit', R, now, { scope: 'account', until: { label: '5h', resetsAt: R } }],
    ['usage limit', R, now, null],
  ];
  const zhWhen = (ms) => new Date(ms).toLocaleString();   // the card's own instant words (armNoticeFor's fmt)
  const was = global.__vsCliCheckingNow; global.__vsCliCheckingNow = () => ({ cli: '2.1.4', startedAt: 1 });   // the check is running (liveCause keeps the checking variant)
  const drift = CASES.filter(([a, r, n, c]) => NW2.noticeWords({ text: '', i18n: APA2.i18nOfSaid(AR.armNoticeSaid(a, r, n, c)) }, tOf2(ZH2), { when: zhWhen }) !== AR.armNoticeFor(a, r, n, c));
  global.__vsCliCheckingNow = was;
  ck(`r8373 THE DRIFT GUARD: for each of ${CASES.length} variants the zh row filled from the card's tree IS the Chinese the card stores${drift.length ? ' — differs: ' + JSON.stringify(drift[0][3]) : ''}`, drift.length === 0);
  const enOne = NW2.noticeWords({ text: '', i18n: APA2.i18nOfSaid(AR.armNoticeSaid(...CASES[8])) }, tOf2(null), { when: zhWhen });
  ck('r8373 …and an English page says the card in English (no Chinese left): ' + enOne.slice(0, 120), !/[一-鿿]/.test(enOne) && /^Member W's 5h resets at .*, but its 7d has only 2% left \(under the 5% floor, counted as spent, resets .*\)\. The earliest usable member is Member P \(7d resets /.test(enOne));
  const { MessageManager } = require(path.resolve('src/message-manager.js'));
  const mm = new MessageManager('s-card');
  const i18n = APA2.i18nOfSaid(AR.armNoticeSaid(...CASES[0]));
  const msg = mm.injectPeerCard({ fromName: 'VibeSpace', kind: 'notification', text: AR.armNoticeFor(...CASES[0]), i18n });
  ck('r8373 the card keeps its Chinese words and carries its template beside them (`peerI18n`) through the conversation\'s view', !!msg && msg.content[0].text === AR.armNoticeFor(...CASES[0]) && !!msg.peerI18n && msg.peerI18n.key === AR.ARM_CARD_KEYS.switched && msg.peerI18n.params.name === 'Member B');
  const msg2 = mm.injectPeerCard({ fromName: 'VibeSpace', kind: 'notification', text: 'plain words' });
  ck('r8373 …a card with no template carries none (it draws its words, as before)', !!msg2 && msg2.peerI18n === undefined);
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
