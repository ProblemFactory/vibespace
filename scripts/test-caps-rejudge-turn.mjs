#!/usr/bin/env node
// THE CAPS RE-JUDGE HOLDS NO WHOLE INDEX IN A TURN (lane hub-loop-stalls, 主开发 r10703; src/server/channels-engine.js
// rejudgeConvCaps — the boot's step «caps-rejudge <account>», a re-authorization's, a connect's, a disconnect's). Two walks of the
// WHOLE index sat in its turns: the size probe, a for-in over the index's rows with a break past the bound (the engine gathers every
// key of an object before a for-in's first — one walk of every account's rows, a step an account), and on the big road keysOf's
// build of the per-account keys inside the update (a void map's first build, or the rest of a build in flight finished there when a
// whole-map touch came between the wait and the update). Now the size is the index's own count (store.index.count(): O(1), kept by
// its one writer); a count not known takes the big road; and on the big road the keys are KEPT before an update reads them (built in
// their own slices), waited for again when voided meanwhile. Each leg on a small real stand-in (the engine's bound 500 rows — the
// same code the 4 000-row bound takes), each beside its RED (a mutant copy, the release's line planted back):
//   ① THE SIZE PROBE WALKS NOTHING: an index of 1 500 rows — the whole index's enumerations THROUGH rows() (a Proxy over the rows'
//      map: its ownKeys) in the CALLER's turn: none, and none through rows() in the whole re-judge. The instrument sees what is
//      enumerated through rows() only: the store's own key build takes its snapshot of the map's keys inside the store (at the load,
//      or at a void map with no build in flight), out of its sight and out of the caller's turn. RED the release's probe: one, in the
//      caller's turn. The loop's own trace (src/server/boot-trace.js, the step «caps-rejudge mail») PRINTS the longest hold it kept,
//      never judged (r10457: the law by counts).
//   ①b (主开发 r12123 F5) THE TWINS TAKE THE COUNT TOO: the row facts' re-sum after a void (rowResumStart: the first reader of the
//      row facts after a whole-map write — the digest, the rail's totals, an account card) and the first digest's warm-up
//      (digestWarmStart: start()'s) — each one's size the index's count, never the for-in probe. The whole index's enumerations through
//      rows() in the reader's turn: the road's own stated snapshot (Object.keys at its start), kept; RED the release's probe planted
//      back: one more.
//   ② THE KEYS ARE NEVER BUILT IN THE RE-JUDGE's TURN: the per-account keys being built in slices at the call (the load's, one key a
//      slice), and between the wait for them and the update that reads them a whole-map touch voids them and starts their build
//      again: keys placed inside the re-judge's own updates: none (it waited again), the verdicts a whole re-judge's. RED the
//      release's wait: the rest of the build placed in its update's turn.
//   ③ THE OUTCOME UNCHANGED (generated stores: two seeds; three accounts, the big and the tiny re-judged; verdicts stale, fresh and absent; under and over the
//      bound; the count known and not): the cure and the BASE's own function (主开发 r12123 F4: its bytes kept as a fixture,
//      scripts/fixtures/caps-rejudge-release.txt — rejudgeConvCaps as ec626eb45 holds it, blob 78723b4e1 of
//      src/server/channels-engine.js — planted into a copy of today's engine) over copies of each store: every row's verdict
//      byte-equal, the same count re-judged. AND THE ROADS the generated stores do not walk, each a case: rows that are not plain
//      (the map a list); an account with no row (placed); a stop asked mid-way; a write between two slices and between the wait and
//      the update (a birth, a removal, a row moved to another account) — each equal to the base's; and a re-judge called after the
//      stop mark: the ONE difference, said by name (the cure judges nothing; the base judged once — its do-while's first update).
//      RED a copy that skips the account's last key: the verdicts differ.
//   ④ A COUNT NOT KNOWN TAKES THE BIG ROAD: an index of 300 rows (under the bound) whose count() is gone — no verdict changed in the
//      caller's turn (the update after a macrotask), no whole enumeration through rows() (the instrument of ①: the store's own
//      snapshot for its key build is out of its sight); the verdicts the known count's. RED a copy that reads an unknown count as
//      small: judged in the caller's turn.
//   ⑤ THE COUNT HAS ONE WRITER — the index's own (src/channel-store.js: the load, its recount, a birth, a gone); the re-judge reads it
//      through count() and keeps no for-in over the rows.
//   ⑥ (主开发 r12088 W1) THE WAIT-AGAIN IS BOUNDED: the keys voided by a whole-map touch before EVERY update (ten touches): the
//      re-judge waits again at most REJUDGE_WAITS_MAX (3) times, then takes the release's road ONCE (keysOf in that update), counts
//      it (tookWhole) and ends, every verdict the whole re-judge's. RED a copy with no bound: it waits again as long as touches come.
//   ⑦ (主开发 r12123 F1) THE WAIT BEFORE THE UPDATE IS BOUNDED TOO: a whole-map touch at each build of the keys before it lands (at
//      its first slice, ten touches): each build waited for that did not land counts into the SAME bound (3), then the release's road
//      once, counted (tookWhole) — every verdict the whole re-judge's. RED a copy whose wait counts nothing: it waits as long as the
//      touches come.
//   ⑧ (主开发 r12123 F2) THE STORE CLOSED WITH A KEY BUILD IN FLIGHT: the build cleared at the close — «warming» false and a waiter
//      woken at once; a waiter looping on keysReady ends at once; a search on that closed store answered (keysOf, the release's
//      road). RED the release's close and branch: «warming» for good over a ready already resolved — the leg's own waiter (bounded
//      HERE, 1 000 rounds) spins in microtasks. AND THE STORE's OWN WAITER (a search: logFilesOf): at most 3 builds voided before
//      they land, then keysOf in its turn, counted (keysStats().waitsBound) and said; RED the release's waiter: as long as touches come.
//   ⑨ (主开发 r12123 F3) THE WHOLE ROAD SAYS ITSELF: one journal line when it is taken, the account by its id; a second bound inside
//      10 min says nothing more, one after 10 min says it again. RED a copy that says it at every bound.
// Run: node scripts/test-caps-rejudge-turn.mjs
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const BT = require(path.join(REPO, 'src/server/boot-trace.js'));
const M = mutantCopies('caps-rejudge-turn', REPO);
const { ok, report } = checker();
const info = (l) => console.log('  · ' + l);
const ROOT = scratch('caps-rejudge-turn');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const T = Date.UTC(2026, 10, 18, 12, 0, 0), H = 3600e3;
const BOUND = 500;
const mkEng = (EM, dataDir, walk, { log = quiet, now = () => T } = {}) => EM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => { }, now, log, liveSessions: () => [], censusTimer: () => ({ cancel() { } }), walk });
const rowShape = (i, at) => ({ title: `Thread ${i}`, kind: 'dm', lastAt: at - (i % 200) * H, unread: 0, readAt: at - 86400e3, listedAt: at - 86400e3, lane: { via: 'poll', lastPollAt: at - (i % 48) * 1800e3 - 40 * H, firstSeenByPoll: 1, firstSeenTotal: 1 } });
const VERDICT = (at) => ({ at, read: 'yes', sendAs: ['user'], why: null });
const copyOf = (tpl, name) => { const d = path.join(ROOT, name); fs.cpSync(tpl, d, { recursive: true }); return d; };
const turnEnd = () => new Promise((r) => setImmediate(r));
/** a stand-in store: `accounts` [{id, n, caps(i) → a verdict or null}], every account's credential changed at T */
async function standIn(name, accounts) {
  const D = path.join(ROOT, name);
  fs.mkdirSync(path.join(D, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(D, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: accounts.map((a) => ({ id: a.id, kind: 'fake-poll', label: a.id, enabled: true, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, lastAuthAt: T })) }));
  const e0 = mkEng(ENG, D, { syncRows: 1e9 });
  const ix = e0.store.index;
  await ix.update(() => { for (const a of accounts) for (let i = 0; i < a.n; i++) { const c = a.caps(i); Object.assign(ix.entry(a.id, `m-${i}`), rowShape(i, T), c ? { convCaps: c } : {}); } });
  ix.flush();
  try { await e0.store.close?.(); } catch { }
  try { e0.stop(); } catch { }
  return D;
}
const capsOf = (e) => JSON.stringify(Object.entries(e.store.index.live()).map(([k, en]) => [k, en.convCaps || null]));
const recOf = (e, id) => e.store.adapters.live().adapters.find((r) => r.id === id);
/** the rows' map seen through a Proxy: its whole enumerations (ownKeys) counted, `turn` = 'caller' while the call itself runs */
function enumerations(e) {
  const ix = e.store.index, real = ix.rows, C = { caller: 0, after: 0, turn: 'after' };
  ix.rows = () => new Proxy(real(), { ownKeys(t) { C[C.turn]++; return Reflect.ownKeys(t); } });
  return C;
}
/** the keys placed (keysStats().moves) inside each update the re-judge runs; `touchFirst`: ahead of its FIRST update a whole-map
 *  touch is queued (an update that reads live(): the per-account keys voided, their sliced build started again) — the moment
 *  between the wait for the keys and the update that reads them */
function placedInUpdates(e, touchFirst = false) {
  const ix = e.store.index, real = ix.update, P = { max: 0, sum: 0, placed: false };
  ix.update = (fn, ...rest) => {
    if (touchFirst && !P.placed) { P.placed = true; real(() => { ix.live(); }); }
    return real((...a) => { const m0 = ix.keysStats().moves; try { return fn(...a); } finally { const d = ix.keysStats().moves - m0; P.sum += d; if (d > P.max) P.max = d; } }, ...rest);
  };
  return P;
}
const SRC = engineSource(REPO);
const PROBE_NOW = "      const cnt = typeof store.index.count === 'function' ? store.index.count() : NaN;\n      const big = !(Number.isFinite(cnt) && cnt <= WALK.syncRows);\n";
const PROBE_RELEASE = "      let big = 0; for (const k in store.index.rows()) if (++big > WALK.syncRows) break;\n      big = big > WALK.syncRows;\n";
const WAIT_NOW = '        if (big && kept && !keys) sliceable = await keysHeld();\n';
const WAIT_RELEASE = '        if (big && !keys && i === 0 && store.index.keysStats().warming) await store.index.keysReady();\n';
/** a red copy, built from the CURE's own lines planted back to the release's: on a tree without the cure (today's bytes, the red
 *  reading of r10703 / r12087) its anchor is not there — the copy is not built, said, and each leg that needs it reads red by name */
const built = (fn, what) => { try { return fn(); } catch (e) { console.log(`  · the red copy ${what} is not built — ${String((e && e.message) || e).split('\n')[0].slice(0, 160)}`); return null; } };
// 主开发 r12123 F4: ③'s oracle is THE BASE's OWN FUNCTION — rejudgeConvCaps as ec626eb45 holds it (blob 78723b4e1 of
// src/server/channels-engine.js), its bytes kept verbatim in scripts/fixtures/caps-rejudge-release.txt, planted into a copy of
// today's engine in place of the cure's (from its head to the next function's doc comment)
const BASE_FN = fs.readFileSync(path.join(REPO, 'scripts/fixtures/caps-rejudge-release.txt'), 'utf8');
const FN_FROM = '  async function rejudgeConvCaps(', FN_TO = '  /** §25: the agent-facing record';
const BASE = built(() => {
  const a = SRC.indexOf(FN_FROM), b = SRC.indexOf(FN_TO);
  if (a < 0 || b < a || SRC.indexOf(FN_FROM, a + 1) >= 0 || !BASE_FN.startsWith(FN_FROM)) throw new Error('the re-judge function is not found once in the engine, or the fixture does not open with it');
  return M.load('src/server/channels-engine.js', SRC.slice(0, a) + BASE_FN + SRC.slice(b), 'base-rejudge');
}, 'BASE');
// 主开发 r12123 F5: the twins' probes, each planted back in its own copy
const RESUM_NOW = "    const cnt = typeof store.index.count === 'function' ? store.index.count() : NaN;\n    if (Number.isFinite(cnt) && cnt <= WALK.syncRows) return false;\n";
const RESUM_RELEASE = "    let n = 0; for (const k in store.index.rows()) if (++n > WALK.syncRows) break;   // a small index: the reader re-sums whole, as before\n    if (n <= WALK.syncRows) return false;\n";
const WARM_NOW = "    const cnt = typeof store.index.count === 'function' ? store.index.count() : NaN;\n    if (Number.isFinite(cnt) && cnt <= syncRows) return Promise.resolve(false);";
const WARM_RELEASE = "    let n = 0; for (const k in store.index.rows()) if (++n > syncRows) break;\n    if (n <= syncRows) return Promise.resolve(false);";
const TWINS_RELEASE = built(() => M.load('src/server/channels-engine.js', anchored(anchored(SRC, RESUM_NOW, RESUM_RELEASE, "the re-sum's release probe"), WARM_NOW, WARM_RELEASE, "the warm-up's release probe"), 'twins-release'), 'TWINS_RELEASE');   // one copy, both probes back: each leg reads its own
// 主开发 r12123 F1 / F3: the wait counting nothing; the whole road said at every bound
const NO_HELD_BOUND = built(() => M.load('src/server/channels-engine.js', anchored(SRC, '            if (!stopped && !keptNow()) { waits++; rejudgeStats.waitedAgain++; if (waits >= REJUDGE_WAITS_MAX) return true; }\n', '', 'the wait counting nothing'), 'no-held-bound'), 'NO_HELD_BOUND');
const SAYS_EVERY = built(() => M.load('src/server/channels-engine.js', anchored(SRC, 'if (last === undefined || t - last >= REJUDGE_WHOLE_SAY_MS) {', 'if (true) {', 'said at every bound'), 'says-every'), 'SAYS_EVERY');
// 主开发 r12123 F2: the store's release close and not-done branch; the store's release waiter (a search)
const STORE_SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const STORE = require(path.join(REPO, 'src/channel-store.js'));
const CLOSE_CLEAR = '    if (acctWarm) { const job = acctWarm; acctWarm = null; job.resolve(); }\n';
const BRANCH_NOW = 'else { if (acctWarm === job) acctWarm = null; job.resolve(); } }, (e) => {', BRANCH_RELEASE = 'else job.resolve(); }, (e) => {';
const WAITER_NOW = '    for (let waits = 0; !byAcct; waits++) {\n      acctWarmStart();\n      if (!acctWarm) { keysOf(adapterId); break; }\n      if (waits >= KEYS_WAITS_MAX) { acctStats.waitsBound++; keysBoundSay(adapterId, waits); keysOf(adapterId); break; }\n      await keysReady();\n    }\n';
const WAITER_RELEASE = '    while (!byAcct) { acctWarmStart(); if (!acctWarm) { keysOf(adapterId); break; } await keysReady(); }\n';
const STORE_CLOSE_RELEASE = built(() => M.load('src/channel-store.js', anchored(anchored(STORE_SRC, CLOSE_CLEAR, '', 'the close clearing nothing'), BRANCH_NOW, BRANCH_RELEASE, "the release's not-done branch"), 'store-close-release'), 'STORE_CLOSE_RELEASE');
const STORE_WAITER_RELEASE = built(() => M.load('src/channel-store.js', anchored(STORE_SRC, WAITER_NOW, WAITER_RELEASE, "the release's waiter"), 'store-waiter-release'), 'STORE_WAITER_RELEASE');
const RELEASE_PROBE = built(() => M.load('src/server/channels-engine.js', anchored(SRC, PROBE_NOW, PROBE_RELEASE, "the release's size probe"), 'release-probe'), 'RELEASE_PROBE');
const RELEASE_WAIT = built(() => M.load('src/server/channels-engine.js', anchored(SRC, WAIT_NOW, WAIT_RELEASE, "the release's wait for the keys"), 'release-wait'), 'RELEASE_WAIT');
const NO_BOUND = built(() => M.load('src/server/channels-engine.js', anchored(SRC, '              if (waits < REJUDGE_WAITS_MAX) { again = true; return; }\n', '              { again = true; return; }\n', 'the wait-again with no bound'), 'no-bound'), 'NO_BOUND');
const UNKNOWN_SMALL = built(() => M.load('src/server/channels-engine.js', anchored(SRC, "      const cnt = typeof store.index.count === 'function' ? store.index.count() : NaN;\n      const big", "      const cnt = typeof store.index.count === 'function' ? store.index.count() : 0;\n      const big", 'an unknown count read as small'), 'unknown-small'), 'UNKNOWN_SMALL');
const SKIP_LAST = built(() => M.load('src/server/channels-engine.js', anchored(SRC, "            const ks = store.index.keysOf(rec.id);\n", "            const ks = store.index.keysOf(rec.id).slice(0, -1);\n", "the account's last key skipped"), 'skip-last'), 'SKIP_LAST');

try {
  // ═══ ① the size probe ═══
  console.log('① THE SIZE PROBE WALKS NOTHING — an index of 1 500 rows, the engine\'s bound 500');
  const TPL1 = await standIn('tpl-1', [{ id: 'mail', n: 1500, caps: () => VERDICT(T - H) }]);
  const trace = BT.start({ dataDir: null, env: {}, windowMs: 600000 });
  async function probeLeg(EM, tag) {
    const e = mkEng(EM, copyOf(TPL1, `p-${tag}`), { syncRows: BOUND, sliceMs: 0 });
    const C = enumerations(e);
    const t0 = performance.now();
    let p = null;
    trace.step('caps-rejudge mail', () => { C.turn = 'caller'; try { p = e.rejudgeConvCaps(recOf(e, 'mail'), 'boot'); } finally { C.turn = 'after'; } });
    const callerMs = performance.now() - t0;
    const n = await p;
    const holds = (trace.report().holds || []).filter((h) => h.name === 'caps-rejudge mail' && h.at >= t0);
    const out = { n, caller: C.caller, after: C.after, callerMs: Math.round(callerMs * 10) / 10, hold: holds.length ? Math.max(...holds.map((h) => h.ms)) : 0, caps: capsOf(e) };
    e.stop();
    return out;
  }
  const cure1 = await probeLeg(ENG, 'cure'), red1 = RELEASE_PROBE ? await probeLeg(RELEASE_PROBE, 'red') : { caller: null, after: null, hold: null, caps: null };
  ok(cure1.caller === 0 && cure1.after === 0 && cure1.n === 1500, `THE COUNT, NOT A WALK: no enumeration of the whole index through rows() in the caller's turn (${cure1.caller}) nor after it (${cure1.after}) — the instrument sees rows() only (the store's own key build snapshots the map's keys inside the store, out of its sight); all ${cure1.n} verdicts re-judged`, cure1.n);
  ok(red1.caller === 1, `RED (the release's probe planted back): ${red1.caller} enumeration of the whole index in the caller's turn`, { caller: red1.caller, after: red1.after });
  ok(cure1.caps === red1.caps, 'the verdicts the same either way');
  info(`the loop's own trace, PRINTED, never judged (r10457: the law is judged by the counts): the longest hold named 'caps-rejudge mail' — the cure ${cure1.hold} ms, the release's probe ${red1.hold} ms (the trace keeps a hold from 100 ms); the caller's turn by its own clock ${cure1.callerMs} / ${red1.callerMs} ms`);

  // ═══ ①b the twins (主开发 r12123 F5) ═══
  console.log('①b THE TWINS TAKE THE COUNT TOO — the row facts\' re-sum after a void, the first digest\'s warm-up (1 500 rows, the bound 500)');
  async function resumLeg(EM, tag) {
    const e = mkEng(EM, copyOf(TPL1, `rs-${tag}`), { syncRows: BOUND, sliceMs: 0 });
    e.digest({ scope: 'totals' });   // the row facts' first sums (whole, as ever)
    await e.store.index.update(() => { e.store.index.live(); });   // a whole-map write: the sums voided
    const C = enumerations(e), s0 = e.rowResumStats().started;
    C.turn = 'caller'; try { e.digest({ scope: 'totals' }); } finally { C.turn = 'after'; }   // the first reader after the void: the re-sum starts in its turn
    const out = { caller: C.caller, started: e.rowResumStats().started - s0 };
    e.stop();
    return out;
  }
  async function warmLeg(EM, tag) {
    const e = mkEng(EM, copyOf(TPL1, `wu-${tag}`), { syncRows: BOUND, sliceMs: 0 });
    const C = enumerations(e);
    let p = null;
    C.turn = 'caller'; try { p = e.digestWarm(); } finally { C.turn = 'after'; }   // start()'s call
    const out = { caller: C.caller, road: !!p && e.digestWarm() === p };   // the warm-up's road: a second call answers the same job
    if (p && typeof p.catch === 'function') p.catch(() => { });
    e.stop();
    return out;
  }
  const rsCure = await resumLeg(ENG, 'cure'), rsRed = TWINS_RELEASE ? await resumLeg(TWINS_RELEASE, 'red') : { caller: null, started: null };
  ok(rsCure.started === 1 && rsRed.started === 1 && rsRed.caller === rsCure.caller + 1, `THE RE-SUM's SIZE IS THE COUNT: the re-sum started in the reader's turn (${rsCure.started}); the whole index enumerated through rows() there ${rsCure.caller} time(s) — the road's own stated snapshot, kept — and RED (the release's probe planted back) ${rsRed.caller}: the probe's walk gone`, { cure: rsCure, red: rsRed });
  const wuCure = await warmLeg(ENG, 'cure'), wuRed = TWINS_RELEASE ? await warmLeg(TWINS_RELEASE, 'red') : { caller: null, road: null };
  ok(wuCure.road && wuRed.road && wuRed.caller === wuCure.caller + 1, `THE WARM-UP's SIZE IS THE COUNT: the warm-up's road taken (${wuCure.road}); the whole index enumerated through rows() in start()'s call ${wuCure.caller} time(s) — the road's own stated snapshot, kept — and RED (the release's probe planted back) ${wuRed.caller}: the probe's walk gone`, { cure: wuCure, red: wuRed });

  // ═══ ② the keys never built in the re-judge's turn ═══
  console.log('② THE KEYS ARE NEVER BUILT IN THE RE-JUDGE\'S TURN — voided by a whole-map touch between the wait for them and the update');
  async function keysLeg(EM, tag) {
    const e = mkEng(EM, copyOf(TPL1, `k-${tag}`), { syncRows: BOUND, sliceMs: 0 });
    const ix = e.store.index;
    const warmAtCall = ix.keysStats().warming;
    const P = placedInUpdates(e, true);
    const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg');
    const out = { n, warmAtCall, placed: P.placed, max: P.max, sum: P.sum, waitedAgain: e.rejudgeStats().waitedAgain, caps: capsOf(e) };
    e.stop();
    return out;
  }
  const whole2 = await (async () => { const e = mkEng(ENG, copyOf(TPL1, 'k-whole'), { syncRows: 1e9 }); const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg'); const c = capsOf(e); e.stop(); return { n, caps: c }; })();
  const cure2 = await keysLeg(ENG, 'cure'), red2 = RELEASE_WAIT ? await keysLeg(RELEASE_WAIT, 'red') : { placed: false, max: null, sum: null };
  ok(cure2.warmAtCall && cure2.placed && cure2.max === 0 && cure2.waitedAgain >= 1 && cure2.caps === whole2.caps && cure2.n === whole2.n, `THE KEYS KEPT FIRST: the keys in their sliced build at the call, voided between the wait and the update — ${cure2.max} keys placed in any update of the re-judge (it waited again ${cure2.waitedAgain} time(s)); the verdicts a whole re-judge's (${cure2.n})`, { max: cure2.max, sum: cure2.sum, waitedAgain: cure2.waitedAgain, n: cure2.n, whole: whole2.n });
  ok(red2.placed && red2.max >= 1000, `RED (the release's wait planted back): ${red2.max} keys placed in ONE update of the re-judge — the rest of the build in its turn`, { max: red2.max, sum: red2.sum });

  // ═══ ③ the outcome unchanged ═══
  console.log('③ THE OUTCOME UNCHANGED — generated stores, the cure and the release over copies of each');
  let rnd = 0x9e3779b9;
  const rand = () => { rnd ^= rnd << 13; rnd >>>= 0; rnd ^= rnd >>> 17; rnd ^= rnd << 5; rnd >>>= 0; return rnd / 0x100000000; };
  const capsGen = () => (i) => { const r = rand(); return r < 0.5 ? VERDICT(T - H) : r < 0.7 ? VERDICT(T + 1) : r < 0.8 ? { ...VERDICT(T - 2 * H), files: { send: true, why: null, requiredScopes: [] } } : null; };
  let same = 0, cases = 0, diffRed = 0;
  for (const seed of [1, 2]) {
    rnd = 0x9e3779b9 ^ (seed * 0x85ebca6b);
    const accounts = [{ id: 'mail', n: 200 + Math.floor(rand() * 900), caps: capsGen() }, { id: 'chat', n: 100 + Math.floor(rand() * 400), caps: capsGen() }, { id: 'team', n: Math.floor(rand() * 60), caps: capsGen() }];
    for (const a of accounts) a.caps = ((f, last) => (i) => (i === last ? VERDICT(T - H) : f(i)))(a.caps, a.n - 1);   // each account's last row stale: the red's skipped key always shows
    const TPL = await standIn(`tpl-3-${seed}`, accounts);
    for (const bound of [BOUND, 1e9]) for (const unknown of [false, true]) for (const who of ['mail', 'team']) {
      const run = async (EM, tag) => { const e = mkEng(EM, copyOf(TPL, `o-${seed}-${bound}-${unknown}-${who}-${tag}`), { syncRows: bound, sliceMs: 5 }); if (unknown) e.store.index.count = undefined; const n = await e.rejudgeConvCaps(recOf(e, who), 'the leg'); const c = capsOf(e); e.stop(); return { n, c }; };
      const a = await run(ENG, 'cure'), b = BASE ? await run(BASE, 'base') : { n: null, c: null };
      cases++; if (a.n === b.n && a.c === b.c) same++;
      if (seed === 1 && bound === BOUND && !unknown && who === 'mail' && SKIP_LAST) { const r = await run(SKIP_LAST, 'red'); if (r.c !== a.c) diffRed++; }
    }
  }
  ok(same === cases, `THE SAME VERDICTS AS THE BASE's OWN FUNCTION: ${same} of ${cases} cases (two seeds × the bound and none × the count known and not × the big account and the tiny one, of three) — every row byte-equal, the same count re-judged`, { same, cases });
  // 主开发 r12123 F4: THE ROADS the generated stores do not walk — each a case, the cure against the base's own function. A small
  // stand-in (mail 60 rows, a third fresh; chat 50 stale; «empty» an account with no row), the bound 20, one key a slice
  const ROADS = (who, i) => (who === 'mail' ? (i % 3 ? VERDICT(T - H) : VERDICT(T + 1)) : VERDICT(T - H));
  const TPLR = await standIn('tpl-3-roads', [{ id: 'mail', n: 60, caps: (i) => ROADS('mail', i) }, { id: 'chat', n: 50, caps: (i) => ROADS('chat', i) }, { id: 'empty', n: 0, caps: () => null }]);
  const TPLL = path.join(ROOT, 'tpl-3-list');   // rows that are not plain: the map a LIST (a hand-made document), as the store loads one
  fs.mkdirSync(path.join(TPLL, 'channels'), { recursive: true });
  fs.copyFileSync(path.join(TPLR, 'channels', 'adapters.json'), path.join(TPLL, 'channels', 'adapters.json'));
  fs.writeFileSync(path.join(TPLL, 'channels', 'index.json'), JSON.stringify({ v: 1, conversations: [...Array.from({ length: 60 }, (_, i) => ({ adapterId: 'mail', id: `m-${i}`, ...rowShape(i, T), convCaps: ROADS('mail', i) })), ...Array.from({ length: 50 }, (_, i) => ({ adapterId: 'chat', id: `m-${i}`, ...rowShape(i, T), convCaps: ROADS('chat', i) }))] }));
  const WRITES = {
    birth: (ix) => { Object.assign(ix.entry('mail', 'born-1'), rowShape(1, T), { convCaps: VERDICT(T - H) }); },
    removal: (ix) => { const k = 'mail/m-50'; if (ix.rows()[k]) { ix.touch(k); delete ix.rows()[k]; } },   // the product's removal (a touch, then the key gone)
    move: (ix) => { const k = 'mail/m-55', en = ix.rows()[k]; if (en) { en.adapterId = 'chat'; ix.touch(k); } },   // a row moved to another account
  };
  const road = async (EM, tag, { tpl = TPLR, who = 'mail', between = null, beforeUpdate = null, stopAt = null, afterStop = false } = {}) => {
    let e = null, placed = false;
    e = mkEng(EM, copyOf(tpl, `rd-${tag}`), { syncRows: 20, sliceMs: 0, onSlice: async (i, what) => {
      if (what !== 'rejudge' || placed) return;
      if (between && i >= 10) { placed = true; await e.store.index.update(() => between(e.store.index)); }   // between two slices
      if (stopAt != null && i >= stopAt) { placed = true; e.stop(); }   // a stop asked mid-way
    } });
    if (beforeUpdate) { const ix = e.store.index, real = ix.update; ix.update = (fn, ...rest) => { if (!placed) { placed = true; real(() => beforeUpdate(ix)); } return real(fn, ...rest); }; }   // between the wait and the update
    if (afterStop) e.stop();
    const n = await e.rejudgeConvCaps(recOf(e, who), 'the leg');
    const c = capsOf(e);
    if (!afterStop && stopAt == null) e.stop();
    return { n, c };
  };
  const roads = [['rows not plain', { tpl: TPLL }], ['an account with no row', { who: 'empty' }], ['a stop asked mid-way', { stopAt: 30 }]];
  for (const [w, f] of Object.entries(WRITES)) { roads.push([`a ${w} between two slices`, { between: f }]); roads.push([`a ${w} between the wait and the update`, { beforeUpdate: f }]); }
  const roadsOut = [];
  for (const [name, opt] of roads) {
    const tag = name.replace(/[^a-z]+/g, '-');
    const a = await road(ENG, `${tag}-cure`, opt), b = BASE ? await road(BASE, `${tag}-base`, opt) : { n: null, c: null };
    roadsOut.push({ name, same: a.n === b.n && a.c === b.c, n: a.n, nBase: b.n });
  }
  const roadsSame = roadsOut.filter((r) => r.same);
  ok(roadsSame.length === roads.length, `THE ROADS, EACH THE BASE's (主开发 r12123 F4): ${roadsSame.length} of ${roads.length} equal — ${roadsOut.map((r) => `${r.name} ${r.same ? `= (${r.n} re-judged)` : `DIFFERS (${r.n} / the base ${r.nBase})`}`).join(' · ')}`, roadsOut);
  const as = await road(ENG, 'after-stop-cure', { who: 'chat', afterStop: true }), bs = BASE ? await road(BASE, 'after-stop-base', { who: 'chat', afterStop: true }) : { n: null };
  ok(as.n === 0 && bs.n >= 1, `A RE-JUDGE CALLED AFTER THE STOP MARK — THE ONE DIFFERENCE, SAID BY NAME: the cure judges nothing (${as.n}); the base judged once, its do-while's first update before the mark is read (${bs.n} verdict(s))`, { cure: as.n, base: bs.n });
  ok(diffRed === 1, 'RED (a copy that skips the account\'s last key): the verdicts differ');

  // ═══ ④ a count not known ═══
  console.log('④ A COUNT NOT KNOWN TAKES THE BIG ROAD — an index of 300 rows under the bound, its count() gone');
  const TPL4 = await standIn('tpl-4', [{ id: 'mail', n: 300, caps: () => VERDICT(T - H) }]);
  async function unknownLeg(EM, tag) {
    const e = mkEng(EM, copyOf(TPL4, `u-${tag}`), { syncRows: BOUND, sliceMs: 0 });
    e.store.index.count = undefined;
    const C = enumerations(e);
    const before = capsOf(e);
    let atTurnEnd = null;
    setImmediate(() => { atTurnEnd = capsOf(e); });
    C.turn = 'caller'; const p = e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg'); C.turn = 'after';
    const n = await p; await turnEnd();
    const out = { n, changedInCallerTurn: atTurnEnd !== before, caller: C.caller, after: C.after, caps: capsOf(e) };
    e.stop();
    return out;
  }
  const known4 = await (async () => { const e = mkEng(ENG, copyOf(TPL4, 'u-known'), { syncRows: BOUND, sliceMs: 0 }); const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg'); const c = capsOf(e); e.stop(); return { n, caps: c }; })();
  const cure4 = await unknownLeg(ENG, 'cure'), red4 = UNKNOWN_SMALL ? await unknownLeg(UNKNOWN_SMALL, 'red') : { changedInCallerTurn: false };
  ok(!cure4.changedInCallerTurn && cure4.caller === 0 && cure4.after === 0 && cure4.n === 300 && cure4.caps === known4.caps, `THE BIG ROAD: no verdict changed in the caller's turn, no enumeration of the whole index; all ${cure4.n} re-judged after it, as with the count known`, { changed: cure4.changedInCallerTurn, caller: cure4.caller, n: cure4.n });
  ok(red4.changedInCallerTurn, 'RED (an unknown count read as small): the account judged in the caller\'s turn');

  // ═══ ⑤ the count's one writer ═══
  console.log('⑤ THE COUNT HAS ONE WRITER — the index\'s own');
  const store = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
  const writes = store.split('\n').filter((l) => /\browCount\s*(=[^=]|\+\+|--|\+=|-=)/.test(l)).length;
  const engine = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const fnText = engine.slice(engine.indexOf('async function rejudgeConvCaps('), engine.indexOf('/** §25: the agent-facing record'));
  ok(writes === 4 && /count: notReadingOr\('the count of conversations', \(\) => rowCount\)/.test(store),   // r12339: count() refuses by name while the index is read in steps (its answer the kept count, as before)
     `src/channel-store.js keeps the count and is its one writer: ${writes} writes (the load, its recount, a birth, a gone) and count() answers it`, writes);
  ok(!/\browCount\b/.test(engine) && fnText.includes('store.index.count()') && !/for \(const \w+ in store\.index\.rows\(\)\)/.test(fnText), 'the engine keeps no count of its own; the re-judge reads count() and keeps no for-in over the rows');
  const twinText = (head) => { const a = engine.indexOf(head); return a < 0 ? '' : engine.slice(a, engine.indexOf('\n  }\n', a)); };
  const twins = ['  function rowResumStart() {', '  function digestWarmStart({'].map(twinText);
  ok(twins.every((t) => t && t.includes('store.index.count()') && !/for \(const \w+ in store\.index\.rows\(\)\)/.test(t)), 'the twins (主开发 r12123 F5): rowResumStart and digestWarmStart read count() and keep no for-in over the rows', twins.map((t) => t.length));
  // ═══ ⑥ the wait-again bounded (r12088 W1) ═══
  console.log('⑥ THE WAIT-AGAIN IS BOUNDED — the keys voided before every update, ten touches');
  async function boundLeg(EM, tag) {
    const e = mkEng(EM, copyOf(TPL1, `b-${tag}`), { syncRows: BOUND, sliceMs: 0 });
    const ix = e.store.index, real = ix.update; let touches = 0;
    ix.update = (fn, ...rest) => { if (touches < 10) { touches++; real(() => { ix.live(); }); } return real(fn, ...rest); };   // a whole-map touch queued ahead of each update
    const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg');
    const st = e.rejudgeStats(), out = { n, touches, waitedAgain: st.waitedAgain, tookWhole: st.tookWhole, caps: capsOf(e) };
    e.stop();
    return out;
  }
  const whole6 = await (async () => { const e = mkEng(ENG, copyOf(TPL1, 'b-whole'), { syncRows: 1e9 }); const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg'); const c = capsOf(e); e.stop(); return { n, caps: c }; })();
  const cure6 = await boundLeg(ENG, 'cure'), red6 = NO_BOUND ? await boundLeg(NO_BOUND, 'red') : { waitedAgain: null, tookWhole: null, touches: null };
  ok(cure6.waitedAgain === 3 && cure6.tookWhole === 1 && cure6.n === whole6.n && cure6.caps === whole6.caps, `BOUNDED: waited again ${cure6.waitedAgain} times (the bound 3), then the release's road once, counted (tookWhole ${cure6.tookWhole}); all ${cure6.n} verdicts the whole re-judge's`, { waitedAgain: cure6.waitedAgain, tookWhole: cure6.tookWhole, n: cure6.n });
  ok(red6.waitedAgain > 3 && red6.tookWhole === 0, `RED (no bound): it waited again ${red6.waitedAgain} times — as long as the touches came (${red6.touches})`, { waitedAgain: red6.waitedAgain, touches: red6.touches });

  // ═══ ⑦ the wait before the update bounded too (主开发 r12123 F1) ═══
  console.log('⑦ THE WAIT BEFORE THE UPDATE IS BOUNDED TOO — a whole-map touch at each build of the keys before it lands, ten touches');
  async function heldLeg(EM, tag) {
    let e = null, touches = 0;
    e = mkEng(EM, copyOf(TPLR, `hb-${tag}`), { syncRows: 20, sliceMs: 0, onSlice: async (i, what) => {
      if (what !== 'account-keys' || touches >= 10) return;
      touches++; await e.store.index.update(() => { e.store.index.live(); });   // at the build's slice: voided before it lands, the next one started
    } });
    const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg');
    const st = e.rejudgeStats(), out = { n, touches, waitedAgain: st.waitedAgain, tookWhole: st.tookWhole, caps: capsOf(e) };
    e.stop();
    return out;
  }
  const whole7 = await (async () => { const e = mkEng(ENG, copyOf(TPLR, 'hb-whole'), { syncRows: 1e9 }); const n = await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg'); const c = capsOf(e); e.stop(); return { n, caps: c }; })();
  const cure7 = await heldLeg(ENG, 'cure'), red7 = NO_HELD_BOUND ? await heldLeg(NO_HELD_BOUND, 'red') : { touches: null, tookWhole: null };
  ok(cure7.waitedAgain === 3 && cure7.tookWhole === 1 && cure7.touches <= 4 && cure7.n === whole7.n && cure7.caps === whole7.caps, `BOUNDED BEFORE THE UPDATE: ${cure7.touches} builds of the keys voided before they landed, ${cure7.waitedAgain} counted into the bound (3), then the release's road once, counted (tookWhole ${cure7.tookWhole}); all ${cure7.n} verdicts the whole re-judge's`, { ...cure7, caps: undefined });
  ok(red7.touches === 10 && red7.tookWhole === 0, `RED (a wait counting nothing): it waited through all ${red7.touches} touches — as long as they came (tookWhole ${red7.tookWhole})`, { touches: red7.touches, tookWhole: red7.tookWhole });

  // ═══ ⑧ the store closed with a key build in flight; the store's own waiter bounded (主开发 r12123 F2) ═══
  console.log('⑧ THE STORE CLOSED WITH A KEY BUILD IN FLIGHT — the build cleared, its waiters woken; the store\'s own waiter (a search) bounded');
  async function closeScene(mod, tag, { search = false } = {}) {
    const dir = path.join(ROOT, `sc-${tag}`); fs.mkdirSync(path.join(dir, 'msgs', 'k0'), { recursive: true });
    const st = mod.createChannelStore({ dir, log: quiet, walk: { syncRows: 64, sliceMs: 0 } });
    await st.index.update(() => { for (let i = 0; i < 300; i++) st.index.entry(`k${i % 2}`, `c${i}`); });
    st.index.keysOf('k0'); await st.index.keysReady();
    await st.index.update(() => { st.index.live(); });   // a whole act: the keys voided, their sliced build started
    const warmBefore = st.index.keysStats().warming;
    let woke = false; st.index.keysReady().then(() => { woke = true; });
    st.close();
    await Promise.resolve(); await Promise.resolve();
    const atClose = { warming: st.index.keysStats().warming, woke };
    for (let k = 0; k < 3; k++) await turnEnd();   // the build's walk looks again at its next slice
    let rounds = 0; for (; rounds < 1000 && st.index.keysStats().warming; rounds++) await st.index.keysReady();   // a waiter as the engine's — bounded HERE by the leg, never in a copy
    const out = { warmBefore, atClose, after: st.index.keysStats().warming, rounds };
    if (search) { const s0 = st.searchStats().searches; const r = await st.search('k0', 'nothing'); out.searched = st.searchStats().searches - s0; out.answered = !!r && Array.isArray(r.results); }   // the cure only: the release's waiter would spin here for good
    return out;
  }
  const cl = await closeScene(STORE, 'cure', { search: true }), clRed = STORE_CLOSE_RELEASE ? await closeScene(STORE_CLOSE_RELEASE, 'red') : { warmBefore: null, atClose: {}, after: null, rounds: null };
  ok(cl.warmBefore && !cl.atClose.warming && cl.atClose.woke && !cl.after && cl.rounds === 0 && cl.searched === 1 && cl.answered, `THE CLOSE CLEARS THE BUILD IN FLIGHT: warming before the close ${cl.warmBefore}, at it ${cl.atClose.warming}; its waiter woken at once (${cl.atClose.woke}); a waiter looping on keysReady ran ${cl.rounds} rounds; a search on the closed store answered (${cl.answered}, keysOf — the release's road)`, cl);
  ok(clRed.warmBefore && clRed.atClose.warming && clRed.after && clRed.rounds === 1000, `RED (the release's close and branch): warming for good after the close (${clRed.after}) over a ready already resolved — the leg's waiter spun ${clRed.rounds} rounds in microtasks (stopped by the leg's own bound)`, clRed);
  async function waiterScene(mod, tag) {
    const dir = path.join(ROOT, `sw-${tag}`); fs.mkdirSync(path.join(dir, 'msgs', 'k0'), { recursive: true });
    const said = []; let st = null, touches = 0, s0 = null;
    st = mod.createChannelStore({ dir, log: { log() { }, info() { }, warn: (m) => said.push(String(m)), error() { } }, walk: { syncRows: 64, sliceMs: 0, onSlice: async (i, what) => {
      if (what !== 'account-keys' || s0 === null || touches >= 10) return;
      for (let k = 0; k < 5000 && st.searchStats().searches === s0; k++) await turnEnd();   // the build held at its slice until the search waits on it
      touches++; await st.index.update(() => { st.index.live(); });   // voided before it lands; the next one started
    } } });
    await st.index.update(() => { for (let i = 0; i < 300; i++) st.index.entry(`k${i % 2}`, `c${i}`); });
    st.index.keysOf('k0'); await st.index.keysReady();
    s0 = st.searchStats().searches;
    await st.index.update(() => { st.index.live(); });   // the keys voided: a search now waits for their sliced build
    const r = await st.search('k0', 'nothing');
    const out = { touches, waitsBound: st.index.keysStats().waitsBound, lines: said.filter((l) => l.includes("[channels] k0: a search's per-account keys were voided")).length, answered: !!r && Array.isArray(r.results) };
    st.close();
    return out;
  }
  const sw = await waiterScene(STORE, 'cure'), swRed = STORE_WAITER_RELEASE ? await waiterScene(STORE_WAITER_RELEASE, 'red') : { touches: null, waitsBound: null };
  ok(sw.waitsBound === 1 && sw.touches <= 4 && sw.lines === 1 && sw.answered, `THE STORE's OWN WAITER IS BOUNDED (a search, logFilesOf): ${sw.touches} builds voided before they landed, then keysOf in its turn — counted (waitsBound ${sw.waitsBound}) and said once, the account by its id (${sw.lines} line); the search answered`, sw);
  ok(swRed.touches === 10 && swRed.waitsBound === 0, `RED (the release's waiter): it waited through all ${swRed.touches} touches — as long as they came`, swRed);

  // ═══ ⑨ the whole road says itself (主开发 r12123 F3) ═══
  console.log('⑨ THE WHOLE ROAD SAYS ITSELF — one journal line, the account by its id; said again only after 10 min');
  async function sayLeg(EM, tag) {
    const said = []; let e = null, touches = 0, clock = T;
    e = mkEng(EM, copyOf(TPLR, `sy-${tag}`), { syncRows: 20, sliceMs: 0, onSlice: async (i, what) => {
      if (what !== 'account-keys' || touches <= 0) return;
      touches--; await e.store.index.update(() => { e.store.index.live(); });
    } }, { log: { log() { }, info() { }, warn: (m) => said.push(String(m)), error() { } }, now: () => clock });
    const WORDS = '[channels] mail: the per-account keys were voided';
    const counts = [];
    for (const step of [0, 60 * 1000, 10 * 60 * 1000]) {   // the second bound a minute after the first; the third ten minutes after that
      clock += step; touches = 10;
      await e.store.index.update(() => { e.store.index.live(); });   // the keys voided: their sliced build starts, voided at each slice
      await e.rejudgeConvCaps(recOf(e, 'mail'), 'the leg');
      counts.push(said.filter((l) => l.includes(WORDS)).length);
    }
    const out = { counts: counts.join(','), tookWhole: e.rejudgeStats().tookWhole, line: (said.find((l) => l.includes(WORDS)) || '').slice(0, 220) };
    e.stop();
    return out;
  }
  const sy = await sayLeg(ENG, 'cure'), syRed = SAYS_EVERY ? await sayLeg(SAYS_EVERY, 'red') : { counts: null };
  ok(sy.tookWhole === 3 && sy.counts === '1,1,2' && sy.line.startsWith('[channels] mail: '), `SAID WHEN TAKEN, THEN AFTER A WHILE: three bounds taken (${sy.tookWhole}), the lines after each ${sy.counts} — «${sy.line}»`, sy);
  ok(syRed.counts === '1,2,3', `RED (said at every bound): the lines after each ${syRed.counts}`, syRed);
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
