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
//   ① THE SIZE PROBE WALKS NOTHING: an index of 1 500 rows — the whole index's enumerations (a Proxy over the rows' map: its
//      ownKeys) in the CALLER's turn: none, and none in the whole re-judge. RED the release's probe: one, in the caller's turn. The
//      loop's own trace (src/server/boot-trace.js, the step «caps-rejudge mail») PRINTS the longest hold it kept, never judged
//      (r10457: the law by counts).
//   ② THE KEYS ARE NEVER BUILT IN THE RE-JUDGE's TURN: the per-account keys being built in slices at the call (the load's, one key a
//      slice), and between the wait for them and the update that reads them a whole-map touch voids them and starts their build
//      again: keys placed inside the re-judge's own updates: none (it waited again), the verdicts a whole re-judge's. RED the
//      release's wait: the rest of the build placed in its update's turn.
//   ③ THE OUTCOME UNCHANGED (generated stores: two seeds; three accounts, the big and the tiny re-judged; verdicts stale, fresh and absent; under and over the
//      bound; the count known and not): the cure and the release (both lines planted back) over copies of each store: every row's
//      verdict byte-equal, the same count re-judged. RED a copy that skips the account's last key: the verdicts differ.
//   ④ A COUNT NOT KNOWN TAKES THE BIG ROAD: an index of 300 rows (under the bound) whose count() is gone — no verdict changed in the
//      caller's turn (the update after a macrotask), no whole enumeration; the verdicts the known count's. RED a copy that reads an
//      unknown count as small: judged in the caller's turn.
//   ⑤ THE COUNT HAS ONE WRITER — the index's own (src/channel-store.js: the load, its recount, a birth, a gone); the re-judge reads it
//      through count() and keeps no for-in over the rows.
//   ⑥ (主开发 r12088 W1) THE WAIT-AGAIN IS BOUNDED: the keys voided by a whole-map touch before EVERY update (ten touches): the
//      re-judge waits again at most REJUDGE_WAITS_MAX (3) times, then takes the release's road ONCE (keysOf in that update), counts
//      it (tookWhole) and ends, every verdict the whole re-judge's. RED a copy with no bound: it waits again as long as touches come.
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
const mkEng = (EM, dataDir, walk) => EM.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => { }, now: () => T, log: quiet, liveSessions: () => [], censusTimer: () => ({ cancel() { } }), walk });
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
const RELEASE = built(() => M.load('src/server/channels-engine.js', anchored(anchored(SRC, PROBE_NOW, PROBE_RELEASE, "the release's size probe"), WAIT_NOW, WAIT_RELEASE, "the release's wait for the keys"), 'release-rejudge'), 'RELEASE');
const RELEASE_PROBE = built(() => M.load('src/server/channels-engine.js', anchored(SRC, PROBE_NOW, PROBE_RELEASE, "the release's size probe"), 'release-probe'), 'RELEASE_PROBE');
const RELEASE_WAIT = built(() => M.load('src/server/channels-engine.js', anchored(SRC, WAIT_NOW, WAIT_RELEASE, "the release's wait for the keys"), 'release-wait'), 'RELEASE_WAIT');
const NO_BOUND = built(() => M.load('src/server/channels-engine.js', anchored(SRC, '              if (waits < REJUDGE_WAITS_MAX) { again = true; return; }\n', '              { again = true; return; }\n', 'the wait-again with no bound'), 'no-bound'), 'NO_BOUND');
const UNKNOWN_SMALL = built(() => M.load('src/server/channels-engine.js', anchored(SRC, "store.index.count() : NaN;", "store.index.count() : 0;", 'an unknown count read as small'), 'unknown-small'), 'UNKNOWN_SMALL');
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
  ok(cure1.caller === 0 && cure1.after === 0 && cure1.n === 1500, `THE COUNT, NOT A WALK: no enumeration of the whole index in the caller's turn (${cure1.caller}) nor after it (${cure1.after}); all ${cure1.n} verdicts re-judged`, cure1.n);
  ok(red1.caller === 1, `RED (the release's probe planted back): ${red1.caller} enumeration of the whole index in the caller's turn`, { caller: red1.caller, after: red1.after });
  ok(cure1.caps === red1.caps, 'the verdicts the same either way');
  info(`the loop's own trace, PRINTED, never judged (r10457: the law is judged by the counts): the longest hold named 'caps-rejudge mail' — the cure ${cure1.hold} ms, the release's probe ${red1.hold} ms (the trace keeps a hold from 100 ms); the caller's turn by its own clock ${cure1.callerMs} / ${red1.callerMs} ms`);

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
      const a = await run(ENG, 'cure'), b = RELEASE ? await run(RELEASE, 'rel') : { n: null, c: null };
      cases++; if (a.n === b.n && a.c === b.c) same++;
      if (seed === 1 && bound === BOUND && !unknown && who === 'mail' && SKIP_LAST) { const r = await run(SKIP_LAST, 'red'); if (r.c !== a.c) diffRed++; }
    }
  }
  ok(same === cases, `THE SAME VERDICTS: ${same} of ${cases} cases (two seeds × the bound and none × the count known and not × the big account and the tiny one, of three) — every row byte-equal, the same count re-judged`, { same, cases });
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
  ok(writes === 4 && /count: \(\) => rowCount/.test(store), `src/channel-store.js keeps the count and is its one writer: ${writes} writes (the load, its recount, a birth, a gone) and count() answers it`, writes);
  ok(!/\browCount\b/.test(engine) && fnText.includes('store.index.count()') && !/for \(const \w+ in store\.index\.rows\(\)\)/.test(fnText), 'the engine keeps no count of its own; the re-judge reads count() and keeps no for-in over the rows');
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
} catch (e) {
  ok(false, 'the suite threw: ' + ((e && e.stack) || e));
}
report();
