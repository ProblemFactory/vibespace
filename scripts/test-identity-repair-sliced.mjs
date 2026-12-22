#!/usr/bin/env node
// THE STANDING IDENTITY REPAIR OFF ONE TURN (lane hub-loop-stalls, 主开发 r10703 / r10705 / r10707; src/reading-repair.js
// prefetchAnchorRows + repairSidecarsByApiPhaseSliced, src/server/usage-pool-engine.js repairIdentityAnchors). The boot's repair
// parsed each anchors file in one turn and judged every account in one turn over every row; now the rows are read off the loop a
// row bound a turn, grouped by account once, and each account is judged and written in a turn of its own. Legs, each beside its RED:
//   ① A ROW BOUND A TURN (placed: one anchors file of 40 000 rows, a mismatch archive of 6 000): the JSON lines parsed in one loop
//      turn — counted by a lazy turn mark armed at each parse (nothing spins), a turn also ended at each settle of the product's
//      file I/O (主开发 r11505: a completion is its own callback; turnCounter) — at most the bound and the turn's own few reads; RED
//      the bound lifted (the whole file one chunk, every row one turn: the release's parse). The loop's own trace (src/server/
//      boot-trace.js, the step 'identity-repair') PRINTS each run's longest named hold, never judged (r10457: the law by counts).
//   ② THE OUTCOME UNCHANGED (generated stores: three seeds, eight accounts each — kept, restamped, confirmed, stamped, replaced,
//      emptied, stripped, thin — with readmitted readings and rows naming other accounts): the synchronous road (the release's one
//      turn, kept for the one-shot migration) and the sliced road over two copies of each store, the clock held: every file of
//      usage-cache and archive byte-equal, the same report (its time aside). RED a copy whose grouping walk keys an anchor row by its
//      stream's identity, not its account: the files differ.
//   ③ THE COMPARE AND THE WRITE ARE ONE TURN: a status line's own write lands on an account's cache file after the turn before its
//      own — that account's turn reads it as it now stands: the outcome is the synchronous road's over the store with that write in
//      it (the write never lost). RED a copy that read every account's files before its first turn: the newer bytes written over.
//   ④ NO HALF STATE: at the start of every account's turn each account's three files are all as before or all as after its repair,
//      and every weekly window the caches state stands in one cache. RED a copy whose cache write lands after the next turns: an
//      account half written between two turns.
//   ⑤ ONE REPAIR AT A TIME: a boot's run and a person's press started together — every turn of the press after the boot's last,
//      each answered with its own report. RED a copy without the queue: their turns interleave.
//   ⑥ ONE TIMER, NO SYNCHRONOUS READ BUT THE COMPARE's: in a sliced run the one timer armed is the run's own bound (r10901 F3) and
//      every synchronous read is one of an account's own three files (its usage-cache file, its window stamp, its apiwin sidecar).
//      RED the synchronous road: the anchors and the archive read synchronously.
//   ⑦ THE THREE CALLERS AWAIT THE REPORT (server.js: the boot's and the hourly; src/usage-routes.js: a person's press).
// The follow (主开发 r10901, lane hub-loop-stalls):
//   ⑧ NOT READ IS NEVER EMPTY (F2): an anchors file there and unreadable (the fault placed at the reader) ends the run «not read»
//      with no account judged and no file moved, said once by its kind — on both roads. RED a copy skipping the file (the release).
//   ⑨ ONE NAMED BOUND A RUN (F3): a turn that answers only after the bound — the run ends «not finished» at its bound, the next run
//      runs behind it, the late step writes nothing once released; two presses behind a run in flight share the one next run. RED a copy without the
//      word read before each account's turn: the late steps go on.
//   ⑩ THE CHUNKED READ GIVES THE WHOLE READ's ROWS (F5): a 7-byte chunk over wide characters, no last newline, an empty file, a line
//      that does not parse, a line longer than a chunk — byte-equal with the synchronous road.
//   ⑪ THE ROW BOUND IS THIS SUITE's NUMBER (F5): the lines parsed in one turn against ROWS_BOUND. RED a copy raising the constant.
//   ⑫ THE GROUPING WALK HAS ITS OWN BOUND (F5): two rows a turn — the turns owed, counted. RED a walk placing a list in one turn.
//   ⑬ PREFETCHED ROWS GOING STALE ARE READ AGAIN (F5): a file appended after the prefetch is read again. RED never stale.
//   ⑭ THE HORIZON BEFORE THE SORT (F4): rows older than the horizon dropped before the sort — byte-equal with the release's sort.
//   ⑮ A REFUSED READING STILL QUEUED FOR ITS ARCHIVE IS READ (B-574d, 主开发 r15081): the repair settles the archive's queue (src/archive-roll.js)
//      before it reads the file — the outcome of an archive that held them all. RED a copy without the wait: fewer readmitted.
//   ⑯ WHAT AN ACCOUNT's TURN MOVED IS ON DISK BEFORE THE NEXT TURN, NOTHING OF IT APPENDED ON THE LOOP (B-574d, 主开发 r15199 (3)): the moves
//      queued in the account's turn (src/archive-roll.js archiveMove), awaited after it. RED a copy without the wait; the synchronous road.
// Run: node scripts/test-identity-repair-sliced.mjs
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, placedWriter } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
const ROOT = scratch('identity-repair-sliced');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('identity-repair-sliced', REPO);
// B-574d (r15199 (3)): the moves' archive goes through a PLACED writer in every scene here — the clock is held in most of them, and no leg is
// about the writer's own pace: a batch lands when it is asked for (the process's real writer under the same road: test-oat-identity §9f)
let PW = null; placedWriter((p) => { PW = p; return new Promise(() => { }); });
const RRP = path.join(REPO, 'src/reading-repair.js');
const SRC = fs.readFileSync(RRP, 'utf8');
const RR = require(RRP);
const RL = require(path.join(REPO, 'src/reading-lag.js'));   // the sidecars' names (suites spell fixtures with them)
const BT = require(path.join(REPO, 'src/server/boot-trace.js'));
const copyWith = (pairs, tag) => { let t = SRC; for (const [a, b] of pairs) { const n = t.split(a).length - 1; ok(n === 1, `ANCHOR (src/reading-repair.js, ${tag}): ${JSON.stringify(a).slice(0, 100)} — found ${n} times, one meant`); t = t.replace(a, b); } return require(M.write('src/reading-repair.js', t, tag)); };
const quiet = async (fn) => { const o = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return await fn(); } finally { console.log = o; console.warn = w; } };
const NOW = 1795000000000, H = 3600, NOWS = NOW / 1000;
const ROWS_BOUND = 2000, RUN_BOUND = 120000;   // r10901 F5: the row bound and the run's bound, written HERE (a product constant raised is red)
// THE TURN INSTRUMENT (r10901 F5; 主开发 r11505): the JSON parses of each turn counted, a turn ended at EVERY RETURN TO THE LOOP ON THE
// PRODUCT's OWN ROAD — a check phase (a lazy setImmediate mark at a turn's first parse: the product's own wait between two batches) AND
// each settle of its file I/O (fs.promises open / readdir / stat, a FileHandle's read / stat / close): a completion is its own callback, in
// the poll phase. A check-phase mark alone counted a chunk's last short batch (its immediate's continuation) with the next chunk's first
// 2000 rows whenever the next read had finished before the loop's poll — on a loaded runner, 2000 + 247 (a 1 MiB chunk of ~4247 rows).
async function turnCounter() {
  const T = { n: 0, armed: false, on: false, per: new Map(), ioEnds: 0 };
  const probe = await fs.promises.open(RRP, 'r'), FHP = Object.getPrototypeOf(probe); await probe.close();
  const P = fs.promises, kept = [[FHP, 'read'], [FHP, 'stat'], [FHP, 'close'], [P, 'open'], [P, 'readdir'], [P, 'stat']].map(([o, k]) => [o, k, o[k]]);
  const parse0 = JSON.parse;
  const ends = (f) => async function (...a) { try { return await f.apply(this, a); } finally { if (T.on) { T.n++; T.ioEnds++; } } };   // its settle: a new turn
  JSON.parse = function (...a) { if (T.on) { if (!T.armed) { T.armed = true; setImmediate(() => { T.armed = false; T.n++; }); } T.per.set(T.n, (T.per.get(T.n) || 0) + 1); } return parse0.apply(this, a); };
  for (const [o, k, f] of kept) o[k] = ends(f);
  T.restore = () => { JSON.parse = parse0; for (const [o, k, f] of kept) o[k] = f; };
  T.max = () => Math.max(0, ...T.per.values());
  return T;
}
const clockHeld = async (fn) => { const d0 = Date.now; Date.now = () => NOW; try { return await fn(); } finally { Date.now = d0; } };   // the writers stamp the clock: both roads read the same one

// ── a generated store: eight accounts, one of each kind, under a seed ──
const rnd = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const at = (h) => NOW - Math.round(h * H * 1000);
function store(tag, seed, { accounts = 8 } = {}) {
  const r = rnd(seed), dataDir = path.join(ROOT, tag, 'data');
  const anchors = path.join(dataDir, 'usage-anchors'), cache = path.join(dataDir, 'usage-cache'), archive = path.join(dataDir, 'archive');
  for (const p of [anchors, cache, archive]) fs.mkdirSync(p, { recursive: true });
  const ids = Array.from({ length: accounts }, (_, i) => `sub-${String(seed % 10000).padStart(4, '0')}${String(i).padStart(8, '0')}`);
  const W = ids.map((_, i) => NOWS + (26 + i * 17 + Math.floor(r() * 5)) * H);   // each account's weekly reset, on the hour, apart
  const rec = (acct, ident, h, u, resetsAt, source, scoped = resetsAt) => ({ ts: at(h), fetchedAt: at(h), source, accountId: acct, identityKey: ident,
    buckets: { fiveHour: { u: 0.2, resetsAt: NOWS + H }, sevenDay: { u, resetsAt }, scopedWeekly: [{ name: 'Fable', u: 0.05 + r() / 10, resetsAt: scoped, asOf: at(h) }] }, prevFetchedAt: null, elapsedSec: null, costSince: null });
  const mm = [], ann = new Map();
  const put = (ident, row) => { if (!ann.has(ident)) ann.set(ident, []); ann.get(ident).push(row); };
  const mmRow = (key, h, ev, slotOk = true, matched = []) => ({ at: at(h), store: 'usage-cache', key, sid: 'sess-x', what: 'rate-limit-event:' + ev.kind, reason: 'window mismatch', matched,
    ownWindow: { sevenDay: W[0], fiveHour: null, scoped: { fable: W[0] }, at: at(12), source: 'on-demand' }, entry: { ev, slot: { key, slotOk, slotReason: null, at: at(h) } } });
  const ev7 = (u, resetsAt) => ({ kind: 'sevenDay', rawType: 'seven_day', scopedName: null, status: 'allowed', utilization: u, resetsAt, overage: {} });
  const cacheOf = (u7, w, fableW, extra = {}) => ({ fetchedAt: at(1), source: 'rate-limit-event', fiveHour: { utilization: 0.2, resetsAt: NOWS + H }, sevenDay: { utilization: u7, resetsAt: w }, scopedWeekly: [{ name: 'Fable', utilization: 0.3, resetsAt: fableW }], ...extra });
  const json = (f, o) => fs.writeFileSync(f, JSON.stringify(o));
  ids.forEach((id, i) => {
    const kind = i % 8, w = W[i], other = W[(i + 1) % ids.length], ident = 'org_' + id.slice(4);
    const n = kind === 7 ? 2 : 4 + Math.floor(r() * 4);
    for (let j = 0; j <= n; j++) put(ident, rec(id, ident, 40 - j * 3, 0.1 + j * 0.03, w, j ? 'rate-limit-event' : 'on-demand', kind === 5 ? other : w));
    if (r() < 0.5) put('org_noise', rec('sub-notinroster' + i, 'org_noise', 30, 0.5, other, 'rate-limit-event'));   // a row of an account no roster holds
    // the stamp
    const stamp = kind === 1 ? { sevenDay: other, fiveHour: null, scoped: { fable: other }, at: at(12), source: 'on-demand' }
      : kind === 2 ? { sevenDay: w, fiveHour: null, scoped: { fable: w }, at: at(2), source: 'on-demand' }
      : kind === 3 ? null : { sevenDay: w, fiveHour: null, scoped: { fable: w }, at: at(1), source: 'api', verifiedAt: at(1) };
    if (stamp) json(path.join(cache, RL.windowSidecarName(id)), stamp);
    if (r() < 0.6) json(path.join(cache, RL.apiWindowSidecarName(id)), { sevenDay: r() < 0.5 ? w : other, scoped: {}, at: at(3), sessionId: null, source: 'live', n: 3, of: 3, ring: [] });
    // the cache file
    if (kind === 4 || kind === 5) json(path.join(cache, id + '.json'), cacheOf(0.5, other, other, { fetchedAt: at(10), orgUuid: 'org-' + i }));
    else if (kind === 6) json(path.join(cache, id + '.json'), { ...cacheOf(0.3, w, w), scopedWeekly: [{ name: 'Fable', utilization: 0.3, resetsAt: w }, { name: 'Opus', utilization: 0.9, resetsAt: other }] });
    else if (r() < 0.85) json(path.join(cache, id + '.json'), cacheOf(0.3, w, w, { orgUuid: 'org-' + i }));
    // the guard's archive: own readings refused (readmitted), one unvalidated, one rejected, one naming another account
    if (kind === 1 || kind === 4 || kind === 6) {
      mm.push(mmRow(id, 6, ev7(0.22, w)), mmRow(id, 4, ev7(0.24, w)), mmRow(id, 3, ev7(0.9, w), false), mmRow(id, 2, ev7(0.26, w)));
      mm.push(mmRow(id, 5, { ...ev7(null, w), status: 'rejected' }), mmRow(id, 1.5, ev7(0.3, w), true, [ids[(i + 1) % ids.length]]));
    }
  });
  for (const [ident, rows] of ann) fs.writeFileSync(path.join(anchors, `anchors-${ident}.ndjson`), rows.map((x) => JSON.stringify(x)).join('\n') + '\n');
  fs.writeFileSync(path.join(archive, 'readings-window-mismatch.ndjson'), mm.map((x) => JSON.stringify(x)).join('\n') + '\n');
  return { dataDir, cache, archive, anchors, ids, W, accounts: ids.map((id, i) => ({ id, name: 'Account ' + i, type: 'subscription', backend: 'claude' })) };
}
const copyStore = (S, tag) => { const to = path.join(ROOT, tag, 'data'); fs.rmSync(path.join(ROOT, tag), { recursive: true, force: true }); fs.cpSync(S.dataDir, to, { recursive: true }); return { ...S, dataDir: to, cache: path.join(to, 'usage-cache'), archive: path.join(to, 'archive'), anchors: path.join(to, 'usage-anchors') }; };
const filesOf = (S) => { const out = {}; for (const d of ['usage-cache', 'archive']) { const p = path.join(S.dataDir, d); for (const f of fs.readdirSync(p).sort()) out[d + '/' + f] = fs.readFileSync(path.join(p, f), 'utf8'); } return out; };
const diffOf = (a, b) => { const ks = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort(); return ks.filter((k) => a[k] !== b[k]); };
const repNoMs = (rep) => JSON.stringify({ ...rep, ms: 0 });
const until = async (cond, bound = 10000) => { for (let n = 0; !cond() && n < bound / 10; n++) await new Promise((r) => setTimeout(r, 10)); return cond(); };   // a wait on a FACT (r10901 F5), its bound only a safety net
const syncRoad = (S, mod = RR) => clockHeld(() => quiet(() => mod.repairSidecarsByApiPhase({ dataDir: S.dataDir, accounts: S.accounts, id: 'identity-repair:boot', now: NOW })));
const slicedRoad = (S, extra = {}, mod = RR) => clockHeld(() => quiet(() => mod.repairSidecarsByApiPhaseSliced({ dataDir: S.dataDir, accounts: S.accounts, id: 'identity-repair:boot', now: NOW, ...extra })));

try {
  console.log('① A ROW BOUND A TURN — a placed store: one anchors file of 40 000 rows, a mismatch archive of 6 000');
  {
    const S = store('bound', 7, { accounts: 4 });
    const big = [], one = 'sub-boundbound01';
    for (let i = 0; i < 40000; i++) big.push(JSON.stringify({ ts: at(300 - i / 200), fetchedAt: at(300 - i / 200), source: 'rate-limit-event', accountId: S.ids[i % 4] || one, identityKey: 'org_big', buckets: { fiveHour: { u: 0.2, resetsAt: NOWS + H }, sevenDay: { u: (i % 97) / 100, resetsAt: S.W[i % 4] }, scopedWeekly: [] } }));
    fs.writeFileSync(path.join(S.anchors, 'anchors-org_big.ndjson'), big.join('\n') + '\n');
    const mmPath = path.join(S.archive, 'readings-window-mismatch.ndjson');
    const extraMm = []; for (let i = 0; i < 6000; i++) extraMm.push(JSON.stringify({ at: at(i / 50), store: 'usage-cache', key: S.ids[i % 4], what: 'rate-limit-event:fiveHour', reason: 'window mismatch', matched: [], entry: { ev: { kind: 'fiveHour', status: 'allowed', utilization: 0.1, resetsAt: NOWS + H }, slot: { key: S.ids[i % 4], slotOk: true } } }));
    fs.appendFileSync(mmPath, extraMm.join('\n') + '\n');
    const bytes = fs.statSync(path.join(S.anchors, 'anchors-org_big.ndjson')).size;
    // the instruments: a lazy turn mark at each JSON parse; the loop's own trace, its step named 'identity-repair'
    const TURN = await turnCounter();
    const one1 = BT.start({ dataDir: null, env: {}, windowMs: 600000 });
    const run = async (S1, opts) => {
      TURN.per = new Map(); TURN.ioEnds = 0; TURN.on = true; const t0 = performance.now();
      try { await clockHeld(() => quiet(async () => { await RR.prefetchAnchorRows(S1.anchors, opts); return RR.repairSidecarsByApiPhaseSliced({ dataDir: S1.dataDir, accounts: S1.accounts, id: 'identity-repair:boot', now: NOW, ...opts }); })); }
      finally { TURN.on = false; }
      const holds = (one1.report().holds || []).filter((h) => h.name === 'identity-repair' && h.at >= t0);
      return { maxParses: TURN.max(), turns: TURN.per.size, ioEnds: TURN.ioEnds, hold: holds.length ? Math.max(...holds.map((h) => h.ms)) : 0 };
    };
    const step = (name, fn) => one1.step(name, fn);
    const cure = await run(copyStore(S, 'bound-cure'), { step });
    const red = await run(copyStore(S, 'bound-red'), { step, rowsATurn: Infinity, chunkBytes: bytes + 1 });
    // the boundary is READ (主开发 r11505): every chunk read of the big file ended a turn; and a scripted pair — a short batch in an
    // immediate's continuation, then a FileHandle read, then a full batch — is two turns, never one
    const pair = async () => { TURN.per = new Map(); TURN.on = true; try { await new Promise((r) => setImmediate(r)); for (let i = 0; i < 300; i++) JSON.parse('1'); const fh = await fs.promises.open(RRP, 'r'); try { await fh.read(Buffer.alloc(64), 0, 64, 0); } finally { await fh.close(); } for (let i = 0; i < 2000; i++) JSON.parse('1'); } finally { TURN.on = false; } return [...TURN.per.values()]; };
    const pairTurns = await pair();
    TURN.restore();
    ok(cure.ioEnds >= Math.ceil(bytes / RR.ANCHOR_CHUNK_BYTES) && pairTurns.includes(300) && pairTurns.includes(2000) && Math.max(...pairTurns) === 2000,
      `the instrument ends a turn at each settle of the product's file I/O as well as at each check phase: ${cure.ioEnds} I/O ends over the cure's run (the big file is ${Math.ceil(bytes / RR.ANCHOR_CHUNK_BYTES)} chunk reads); a short batch, a FileHandle read, then a full batch count as two turns (${pairTurns.join(' + ')})`, { ioEnds: cure.ioEnds, pairTurns });
    ok(cure.maxParses <= RR.ANCHOR_ROWS_A_TURN + 32 && cure.turns >= 46000 / RR.ANCHOR_ROWS_A_TURN, `THE BOUND: at most ${cure.maxParses} lines parsed in one turn (the bound ${RR.ANCHOR_ROWS_A_TURN}, and the turn's own reads of an account's three files), over ${cure.turns} turns — the file ${bytes} bytes`, cure);
    ok(red.maxParses >= 40000, `RED (the bound lifted: the file one chunk, every row one turn — the release's parse): ${red.maxParses} lines parsed in ONE turn`, red);
    console.log(`  · the loop's own trace, PRINTED, never judged (r10457: the law is judged by the lines a turn): the longest hold named 'identity-repair' — the cure ${cure.hold} ms, the release's parse ${red.hold} ms (the trace keeps a hold from 100 ms)`);
    // 主开发 r10729: A PERSON's PRESS WAITS for the repair in flight, then runs its own — at this placed size, how long (printed)
    {
      const P = copyStore(S, 'bound-press');
      const rowsOf = (dir) => fs.readdirSync(dir).reduce((n, f) => n + fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).length, 0);   // counted, never assumed
      const t0 = performance.now(); let first = null;
      await clockHeld(() => quiet(async () => {
        await RR.prefetchAnchorRows(P.anchors);
        const boot = RR.repairSidecarsByApiPhaseSliced({ dataDir: P.dataDir, accounts: P.accounts, id: 'identity-repair:boot', now: NOW });
        const press = RR.repairSidecarsByApiPhaseSliced({ dataDir: P.dataDir, accounts: P.accounts, id: 'identity-repair:manual', now: NOW, step: (name, fn) => { if (first === null) first = performance.now(); return fn(); } });
        const [, rp] = await Promise.all([boot, press]);
        ok(rp && rp.id === 'identity-repair:manual' && rp.identities.length === P.ids.length, 'a press started with the boot\'s repair is answered by its own repair, after the boot\'s');
      }));
      console.log(`  · A PERSON's PRESS at this placed size (${rowsOf(P.anchors)} anchor rows, ${rowsOf(P.archive)} archive rows, ${P.ids.length} accounts): it waited ${Math.round((first ?? t0) - t0)} ms for the repair in flight, and was answered ${Math.round(performance.now() - t0)} ms after it was asked — printed, never judged`);
    }
  }

  console.log('② THE OUTCOME UNCHANGED — the synchronous road and the sliced road over generated stores');
  {
    for (const seed of [11, 23, 37]) {
      const S = store('diff-' + seed, seed);
      const A = copyStore(S, 'diff-' + seed + '-sync'), B = copyStore(S, 'diff-' + seed + '-sliced');
      const ra = await syncRoad(A), rb = await slicedRoad(B, { rowsATurn: 3 });   // a tiny bound: many turns, every account its own
      const d = diffOf(filesOf(A), filesOf(B));
      const counts = ra.counts;
      ok(d.length === 0 && repNoMs(ra) === repNoMs(rb), `seed ${seed}: every file of usage-cache and archive byte-equal and the same report — ${JSON.stringify(counts)}`, { differ: d, a: repNoMs(ra).slice(0, 300), b: repNoMs(rb).slice(0, 300) });
      if (seed === 11) ok(counts.restamped > 0 && counts.confirmed > 0 && counts.stamped > 0 && counts.replaced + counts.emptied > 0 && counts.stripped > 0 && counts.readmitted > 0 && counts.noEvidence > 0, 'the generated store reaches every kind of verdict (restamped, confirmed, stamped, replaced or emptied, stripped, readmitted, no evidence)', counts);
    }
    const S = store('diff-red', 11);
    const BAD = copyWith([["  for (const f of files) await walk(f.rows, (r) => r.accountId || '__global__', byKey);", "  for (const f of files) await walk(f.rows, (r) => r.identityKey || r.accountId || '__global__', byKey);"]], 'grouped-by-stream');
    const A = copyStore(S, 'diff-red-sync'), B = copyStore(S, 'diff-red-bad');
    await syncRoad(A); await slicedRoad(B, { rowsATurn: 3 }, BAD);
    ok(diffOf(filesOf(A), filesOf(B)).length > 0, 'RED (a copy whose grouping walk keys an anchor row by its stream\'s identity): the files differ — the differential sees a grouping that is not the judgement\'s');
  }

  console.log('③ THE COMPARE AND THE WRITE ARE ONE TURN — a status line\'s write lands between two turns');
  {
    const S = store('cmp', 11);
    const target = S.ids[4];   // its cache holds another account's window (the repair would rebuild it)
    const own = { fetchedAt: at(0.5), source: 'statusline', fiveHour: { utilization: 0.3, resetsAt: NOWS + H }, sevenDay: { utilization: 0.4, resetsAt: S.W[4] }, scopedWeekly: [{ name: 'Fable', utilization: 0.2, resetsAt: S.W[4] }], orgUuid: 'org-4' };
    const write = (S1) => fs.writeFileSync(path.join(S1.cache, target + '.json'), JSON.stringify(own));   // as data/bin/vibespace-usage writes it, outside the hub
    const Y = copyStore(S, 'cmp-sync'); write(Y); await syncRoad(Y);
    const between = (S1) => ({ step: (name, fn, key) => { if (key === target) write(S1); return fn(); } });   // after the turn before the account's own
    const X = copyStore(S, 'cmp-sliced'); await slicedRoad(X, between(X));
    const d = diffOf(filesOf(Y), filesOf(X)), stood = JSON.parse(fs.readFileSync(path.join(X.cache, target + '.json'), 'utf8'));
    ok(d.length === 0 && stood.source === 'statusline' && stood.sevenDay.resetsAt === S.W[4], `the account's turn judged the bytes as they now stand: the outcome is the synchronous road's over the store with that write in it, the status line's reading kept (${stood.source})`, { differ: d });
    const PRE = copyWith([["  for (const key of R.ids) {\n    await next();\n", "  const preRead = new Map(R.ids.map((k) => [k, { apiwin: _readCacheJson(path.join(R.cacheDir, apiWindowSidecarName(k))), cur: _readCacheJson(_usageWrite.cacheFileFor(R.cacheDir, k)), sc: windowStamp.readWindowStamp(R.cacheDir, k) }]));\n  for (const key of R.ids) {\n    await next();\n"],
      ["      try { R.account(key, byKey.get(key) || [], mmByKey.get(key) || [], FILES_NOW, archived); }", "      try { const p = preRead.get(key); R.account(key, byKey.get(key) || [], mmByKey.get(key) || [], { apiwin: () => p.apiwin, cur: () => p.cur, sc: () => p.sc }, archived); }"]], 'read-before-the-turns');
    const Z = copyStore(S, 'cmp-red'); await slicedRoad(Z, between(Z), PRE);
    const lost = JSON.parse(fs.readFileSync(path.join(Z.cache, target + '.json'), 'utf8'));
    ok(diffOf(filesOf(Y), filesOf(Z)).length > 0 && lost.source !== 'statusline', `RED (a copy that read every account's files before its first turn): the newer bytes written over — the status line's reading lost (${lost.source})`);
  }

  console.log('④ NO HALF STATE — at every turn\'s start each account is all before or all after its repair');
  {
    const S = store('half', 23);
    const AFTER = copyStore(S, 'half-after'); await syncRoad(AFTER);
    const three = (S1, id) => [path.join(S1.cache, id + '.json'), path.join(S1.cache, RL.windowSidecarName(id)), path.join(S1.cache, RL.apiWindowSidecarName(id))].map((f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } });
    const before = Object.fromEntries(S.ids.map((id) => [id, three(S, id)])), after = Object.fromEntries(S.ids.map((id) => [id, three(AFTER, id)]));
    const scan = (S1, mod) => {
      const halves = [], doubles = [];
      const look = () => {
        for (const id of S1.ids) { const now = three(S1, id); const b = now.every((x, i) => x === before[id][i]), a = now.every((x, i) => x === after[id][i]); if (!a && !b) halves.push(id); }
        const seen = new Map(); for (const id of S1.ids) { try { const w = JSON.parse(fs.readFileSync(path.join(S1.cache, id + '.json'), 'utf8')).sevenDay?.resetsAt; if (w) seen.set(w, (seen.get(w) || 0) + 1); } catch { } }
        for (const [w, n] of seen) if (n > 1) doubles.push(w);
      };
      return { opts: { step: (name, fn, key) => { if (key) look(); return fn(); } }, halves, doubles, mod };
    };
    const X = copyStore(S, 'half-cure'), sx = scan(X); await slicedRoad(X, sx.opts);
    const startDoubles = sx.doubles.length;
    ok(sx.halves.length === 0, `at every account's turn start, every account's three files are all as before or all as after (${S.ids.length} accounts, ${S.ids.length} looks)`, { halves: sx.halves });
    console.log(`  · the windows the caches state, at every look: ${startDoubles} stated by two caches at once (the store's own foreign snapshots before their turn; none is made by a turn)`);
    const SPLIT = copyWith([["    if (next) { delete next.ownWindow; _writeCacheAtomic(cacheDir, key, next, ownTomb, { sevenDay: api, scopedAll: api }); }",
      "    if (next) { delete next.ownWindow; const n2 = next; global.__lateOwed = (global.__lateOwed || 0) + 1; setTimeout(() => { try { _writeCacheAtomic(cacheDir, key, n2, ownTomb, { sevenDay: api, scopedAll: api }); } finally { global.__lateLanded = (global.__lateLanded || 0) + 1; } }, 200); }"]], 'cache-write-later');
    const Z = copyStore(S, 'half-red'), sz = scan(Z); await slicedRoad(Z, sz.opts, SPLIT);
    ok(sz.halves.length > 0, `RED (a copy whose cache write lands after the next turns): an account half written between two turns (${[...new Set(sz.halves)].length} account(s))`);
    await until(() => (global.__lateLanded || 0) === (global.__lateOwed || 0));   // r10901 F5: the red copy's late writes have LANDED (a fact, never a sleep) before the next leg
  }

  console.log('⑤ ONE REPAIR AT A TIME — a boot\'s run and a person\'s press started together');
  {
    const S = store('queue', 37);
    const run2 = async (mod) => {
      const X = copyStore(S, 'queue-' + (mod === RR ? 'cure' : 'red')), order = [];
      const tag = (who) => ({ step: (name, fn) => { order.push(who); return fn(); }, rowsATurn: 2 });
      const [a, b] = await clockHeld(() => quiet(() => Promise.all([mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:boot', now: NOW, ...tag('boot') }),
        mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:manual', now: NOW, ...tag('press') })])));
      const lastBoot = order.lastIndexOf('boot'), firstPress = order.indexOf('press');
      return { a, b, order, interleaved: firstPress >= 0 && firstPress < lastBoot };
    };
    const cure = await run2(RR);
    ok(!cure.interleaved && cure.a.id === 'identity-repair:boot' && cure.b.id === 'identity-repair:manual' && cure.b.identities.length === S.ids.length, `the press's every turn after the boot's last (${cure.order.length} turns); each answered with its own report — the press never refused`, { order: cure.order.join(' ').slice(0, 300) });
    const NOQ = copyWith([["function repairSidecarsByApiPhaseSliced(opts = {}) {\n", "function repairSidecarsByApiPhaseSliced(opts = {}) {\n  return _boundedRun(opts);   // RED: no queue\n"]], 'no-queue');
    const red = await run2(NOQ);
    ok(red.interleaved, 'RED (a copy without the queue): the boot\'s and the press\'s turns interleave');
  }

  console.log('⑥ ONE TIMER (THE RUN\'s BOUND), NO SYNCHRONOUS READ BUT THE COMPARE\'s');
  {
    const S = store('reads', 11);
    const watch = async (fn, S1) => {
      const reads = [], timers = [];
      const own = new Set(S1.ids.flatMap((id) => [path.join(S1.cache, id + '.json'), path.join(S1.cache, RL.windowSidecarName(id)), path.join(S1.cache, RL.apiWindowSidecarName(id))]));
      const saved = {};
      const fds = new Map();   // a descriptor this run opened → its path (a readSync names the file it reads, never a bare number)
      for (const k of ['readFileSync', 'readdirSync', 'statSync', 'lstatSync', 'existsSync', 'readSync']) { saved[k] = fs[k]; fs[k] = function (p, ...a) { reads.push(`${k} ${typeof p === 'string' ? p : fds.has(p) ? fds.get(p) : '#' + p}`); return saved[k].call(fs, p, ...a); }; }
      saved.openSync = fs.openSync; fs.openSync = function (p, fl, ...a) { if (!fl || fl === 'r' || fl === 'rs') reads.push(`openSync ${p}`); const fd = saved.openSync.call(fs, p, fl, ...a); if (typeof p === 'string') fds.set(fd, p); return fd; };
      const st0 = global.setTimeout, si0 = global.setInterval;
      global.setTimeout = function (...a) { timers.push('setTimeout ' + a[1]); return st0.apply(this, a); }; global.setInterval = function (...a) { timers.push('setInterval'); return si0.apply(this, a); };
      try { await fn(); } finally { Object.assign(fs, saved); global.setTimeout = st0; global.setInterval = si0; }
      const foreign = reads.filter((x) => !own.has(x.slice(x.indexOf(' ') + 1)));
      return { reads, foreign, timers };
    };
    const X = copyStore(S, 'reads-cure');
    const cure = await watch(() => slicedRoad(X), X);
    ok(cure.foreign.length === 0 && cure.timers.join() === 'setTimeout ' + RUN_BOUND && cure.reads.length > 0, `a sliced run: ${cure.reads.length} synchronous reads, every one an account's own three files; its ONE timer the run's own bound (r10901 F3: ${cure.timers.join(', ')})`, { foreign: cure.foreign.slice(0, 6), timers: cure.timers });
    const Y = copyStore(S, 'reads-sync');
    const red = await watch(() => syncRoad(Y), Y);
    ok(red.foreign.some((x) => x.includes('usage-anchors')) && red.foreign.some((x) => x.includes('readings-window-mismatch')), `RED (the synchronous road): the anchors and the archive read synchronously (${red.foreign.length} reads outside the accounts' files)`);
  }

  console.log('⑦ THE THREE CALLERS AWAIT THE REPORT');
  {
    const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), routes = fs.readFileSync(path.join(REPO, 'src/usage-routes.js'), 'utf8'), eng = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
    ok(srv.includes("const rep = await repairIdentityAnchors('boot',") && srv.includes("const rep = await repairIdentityAnchors('hourly',") && routes.includes("const rep = await repairIdentityAnchors('manual',")
      && /async function repairIdentityAnchors\(/.test(eng) && eng.includes('await repairSidecarsByApiPhaseSliced('), 'the boot\'s and the hourly (server.js) and a person\'s press (src/usage-routes.js) await the report of the one sliced road (src/server/usage-pool-engine.js)');
  }

  console.log('⑧ NOT READ IS NEVER EMPTY (r10901 F2) — evidence there and unreadable ends the run, no account judged; both roads');
  {
    const S = store('notread', 11);
    const base = fs.readdirSync(S.anchors).filter((f) => f.endsWith('.ndjson')).sort()[0];
    const EACCES = () => Object.assign(new Error('EACCES: a placed refusal'), { code: 'EACCES' });
    let target = null;
    const faulted = async (X, fn) => {   // the fault planted AT THE READER: that one anchors file of the copy refuses to open (both roads' readers)
      target = path.join(X.anchors, base);
      const o = fs.promises.open, r = fs.readFileSync, lines = [];
      fs.promises.open = async function (f, ...a) { if (String(f) === target) throw EACCES(); return o.call(this, f, ...a); };
      fs.readFileSync = function (f, ...a) { if (String(f) === target) throw EACCES(); return r.call(this, f, ...a); };
      const w = console.warn; console.warn = (...a) => lines.push(a.join(' '));
      try { return { rep: await fn(), lines }; } finally { fs.promises.open = o; fs.readFileSync = r; console.warn = w; }
    };
    const runOf = (mod, road) => async (X) => clockHeld(() => (road === 'sync' ? mod.repairSidecarsByApiPhase : mod.repairSidecarsByApiPhaseSliced)({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:boot', now: NOW }));
    for (const road of ['sliced', 'sync']) {
      await runOf(RR, road)(copyStore(S, 'notread-clean-' + road));   // a run that reads its evidence: the «said once» starts over
      const X = copyStore(S, 'notread-' + road), before = filesOf(X);
      const a = await faulted(X, () => runOf(RR, road)(X)), b = await faulted(X, () => runOf(RR, road)(X));
      const said = [...a.lines, ...b.lines].filter((l) => /could not read its anchor files/.test(l));
      ok(a.rep.notRead === 'anchor files' && Object.values(a.rep.counts || {}).every((v) => !v) && diffOf(before, filesOf(X)).length === 0 && said.length === 1 && !said[0].includes(base),
        `the ${road} road: an anchors file THERE and unreadable — the run ends «not read» (anchor files), no account judged, no file moved; said ONCE over two runs, by its kind (never the file's name)`, { notRead: a.rep.notRead, counts: a.rep.counts, moved: diffOf(before, filesOf(X)), said });
    }
    const SKIP = copyWith([["    let got = null; try { got = await _readNdjsonOff(fp, read); } catch (e) { absentOrNotRead(e, fp, 'anchor files'); continue; }", "    let got = null; try { got = await _readNdjsonOff(fp, read); } catch (e) { MR.absentOr(e, fp); continue; }"]], 'unreadable-skipped');
    const Z = copyStore(S, 'notread-red'), zr = await faulted(Z, () => runOf(SKIP, 'sliced')(Z));
    ok(!zr.rep.notRead, `RED (a copy skipping the unreadable file, the release's road): the run judges on thinner evidence (notRead ${zr.rep.notRead || 'none'})`);
  }

  console.log('⑨ ONE NAMED BOUND A RUN (r10901 F3) — a turn that answers only after the bound: the run ends «not finished», the chain goes on, the late step writes nothing');
  {
    const S = store('bound', 23);
    const scene = async (mod, tag) => {
      const X = copyStore(S, 'bound-' + tag);
      // the run's bound timer is unref'd (the hub's own loop keeps it alive): while its turn is held nothing else would keep THIS process
      // alive and node would end the suite before the bound fires — the scene keeps its own loop alive until it returns
      const keep = setInterval(() => { }, 50);
      try {
        let gate = null, lateSteps = 0, released = false;
        // ONE read turn and ONE grouping turn (no wait in either: a turn's bound placed past the store's rows), so the run's FIRST wait is
        // the one before its first account's turn — it answers only when released: a turn that answers after the bound, whatever the box's
        // load (the hold is reached by the code's own order, not by a time)
        const holdFirst = () => new Promise((r) => { if (!gate) gate = r; else setImmediate(r); });
        const first = clockHeld(() => quiet(() => mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:hourly', now: NOW, boundMs: 300,
          rowsATurn: 1e9, chunkBytes: 1 << 26, step: (name, fn, key) => { if (released && key) lateSteps++; return fn(); }, next: holdFirst })));
        const r1 = await first;
        const r2 = await clockHeld(() => quiet(() => mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:manual', now: NOW })));
        const atR2 = filesOf(X);
        const held = await until(() => !!gate);   // the late run has reached its first account's turn and waits there (a fact)
        released = true; if (gate) gate();
        // after the release each account's turn is ONE immediate and nothing else (its rows were read before the hold; the turn is synchronous):
        // the red's first late turn lands in the release's own tick, and forty immediates pass every account's turn (eight accounts)
        for (let k = 0; k < 40; k++) await new Promise((r) => setImmediate(r));
        return { r1, r2, held, lateSteps, moved: diffOf(atR2, filesOf(X)) };
      } finally { clearInterval(keep); }
    };
    const cure = await scene(RR, 'cure');
    ok(cure.r1 && cure.r1.notFinished === true && cure.r2 && !cure.r2.notFinished && cure.r2.id === 'identity-repair:manual',
      `a run whose account's turn did not answer ended «not finished» at its bound (300 ms placed), and the next run ran to its end behind it — the chain goes on`, { r1: cure.r1 && { notFinished: cure.r1.notFinished }, r2: cure.r2 && { notFinished: cure.r2.notFinished, id: cure.r2.id } });
    ok(cure.held && cure.lateSteps === 0 && cure.moved.length === 0, `a step of the ended run that answers LATE (held at its first turn's wait, released after the next run ended) writes nothing: ${cure.lateSteps} account turn(s) after its bound, ${cure.moved.length} file(s) moved`, { held: cure.held, lateSteps: cure.lateSteps, moved: cure.moved });
    const NOWORD = copyWith([["    if (state.over) return { ...R.report, ms: Date.now() - t0, notFinished: true };   // r10901 F3: past the bound — this late step writes nothing\n", ""]], 'late-step-writes');
    const red = await scene(NOWORD, 'red');
    ok(red.held && red.lateSteps > 0, `RED (a copy that does not read the word before each account's turn): the ended run's late steps go on — ${red.lateSteps} account turn(s) after its bound`, { held: red.held, lateSteps: red.lateSteps, moved: red.moved.length });
    // WAITING PRESSES SHARE ONE NEXT RUN: two presses behind a run in flight get the same run
    {
      const X = copyStore(S, 'bound-join'); let gate = null, same = false;
      const holdNext = () => new Promise((r) => { if (!gate) gate = r; else setImmediate(r); });
      const [r0, ra, rb] = await clockHeld(() => quiet(async () => {   // ONE held clock and ONE quiet scope over the three (a nested pair would restore the other's)
        const p0 = RR.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:hourly', now: NOW, next: holdNext });
        await until(() => !!gate);   // the first run is in flight (held at its first account's turn)
        const pa = RR.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:manual-a', now: NOW }), pb = RR.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:manual-b', now: NOW });
        same = pa === pb;
        if (gate) gate();
        return Promise.all([p0, pa, pb]);
      }));
      ok(same && ra === rb && ra.id === 'identity-repair:manual-b' && r0.id === 'identity-repair:hourly', `two presses behind a run in flight JOIN the one next run (one promise, one report — the latest press's roster: ${ra && ra.id})`, { same, a: ra && ra.id, b: rb && rb.id });
    }
  }

  console.log('⑩ THE CHUNKED READ GIVES THE WHOLE READ\'s ROWS (r10901 F5) — a chunk of a few bytes over every edge shape');
  {
    const S = store('edges', 37);
    const f = path.join(S.anchors, fs.readdirSync(S.anchors).filter((x) => x.endsWith('.ndjson')).sort()[0]);
    const rows = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const wide = (r, i) => ({ ...r, note: 'é中𝄞'.repeat(1 + (i % 3)) });   // characters of two, three and four bytes, met at every edge by a 7-byte chunk
    const longRow = { ...rows[0], note: 'x'.repeat(300) };   // a line longer than a chunk
    fs.writeFileSync(f, [...rows.map(wide).map((x) => JSON.stringify(x)), 'not json at all', JSON.stringify(longRow)].join('\n'));   // a line that does not parse, NO last newline
    fs.writeFileSync(path.join(S.anchors, 'anchors-org_empty.ndjson'), '');   // an empty file
    const A = copyStore(S, 'edges-sync'), B = copyStore(S, 'edges-sliced');
    const ra = await syncRoad(A), rb = await slicedRoad(B, { chunkBytes: 7, rowsATurn: 3 });
    const d = diffOf(filesOf(A), filesOf(B));
    ok(d.length === 0 && repNoMs(ra) === repNoMs(rb), `a 7-byte chunk, three rows a turn: every file byte-equal with the whole read's road and the same report (wide characters across edges, no last newline, an empty file, a line that does not parse, a line longer than a chunk)`, { differ: d });
  }

  console.log('⑪ THE ROW BOUND IS THE SUITE\'s NUMBER (r10901 F5)');
  {
    const S = store('rowsbound', 41, { accounts: 2 });
    const big = []; for (let i = 0; i < 5000; i++) big.push(JSON.stringify({ ts: at(30 - i / 400), fetchedAt: at(30 - i / 400), source: 'rate-limit-event', accountId: S.ids[i % 2], identityKey: 'org_rb', buckets: { fiveHour: { u: 0.2, resetsAt: NOWS + H }, sevenDay: { u: (i % 50) / 100, resetsAt: S.W[i % 2] } } }));
    fs.writeFileSync(path.join(S.anchors, 'anchors-org_rb.ndjson'), big.join('\n') + '\n');
    const most = async (mod, tag) => {
      const X = copyStore(S, 'rowsbound-' + tag), T = await turnCounter();   // the one instrument (r11505)
      T.on = true; try { await clockHeld(() => quiet(() => mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:boot', now: NOW }))); } finally { T.on = false; T.restore(); }
      return T.max();
    };
    const cure = await most(RR, 'cure');
    ok(RR.ANCHOR_ROWS_A_TURN === ROWS_BOUND && cure <= ROWS_BOUND + 32, `at most ${cure} lines parsed in one turn — the bound written in this suite (${ROWS_BOUND}), and the turn's own reads of an account's three files`, { cure, constant: RR.ANCHOR_ROWS_A_TURN });
    const RAISED = copyWith([["const ANCHOR_ROWS_A_TURN = 2000;\n", "const ANCHOR_ROWS_A_TURN = 50000;\n"]], 'row-bound-raised');
    const red = await most(RAISED, 'red');
    ok(red > ROWS_BOUND + 32, `RED (a copy that raises the product's constant): ${red} lines parsed in one turn`);
  }

  console.log('⑫ THE GROUPING WALK HAS ITS OWN BOUND (r10901 F5)');
  {
    const S = store('walkbound', 43);
    const quietSteps = async (mod, tag) => {   // the turns that parse nothing and name no account: the walk's, and a read's last batch when it found no line left
      const X = copyStore(S, 'walkbound-' + tag), parse0 = JSON.parse; let parses = 0, steps = 0;
      JSON.parse = function (...a) { parses++; return parse0.apply(this, a); };
      try {
        await clockHeld(() => quiet(() => mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:boot', now: NOW, rowsATurn: 2,
          step: (name, fn, key) => { const p0 = parses; const r = fn(); if (!key && parses === p0) steps++; return r; } })));
      } finally { JSON.parse = parse0; }
      return steps;
    };
    const rowsOf = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter((l) => { if (!l) return false; try { return !!JSON.parse(l); } catch { return false; } }).length; } catch { return 0; } };
    const lists = [...fs.readdirSync(S.anchors).filter((f) => /^anchors-.*\.ndjson$/.test(f)).map((f) => rowsOf(path.join(S.anchors, f))), rowsOf(path.join(S.archive, 'readings-window-mismatch.ndjson'))].filter((n) => n > 0);
    const owed = lists.reduce((t, n) => t + Math.ceil(n / 2) - 1, 0);   // a list of n rows, two a turn: ceil(n/2) turns where the whole list would take one
    const cure = await quietSteps(RR, 'cure');
    const WHOLE = copyWith([["const end = Math.min(list.length, i + rowsATurn);", "const end = list.length;"]], 'walk-unbounded');
    const red = await quietSteps(WHOLE, 'red');
    ok(owed > 0 && cure - red === owed, `the walk places its rows two a turn (rowsATurn 2) over ${lists.length} lists: ${cure - red} turns more than a walk placing each list in one turn — ceil(n/2) − 1 a list, ${owed} owed`, { cure, red, owed, lists });
    ok(red < cure, `RED (a copy whose walk places a whole list in one turn): ${red} quiet turns where the bound takes ${cure}`);
  }

  console.log('⑬ PREFETCHED ROWS GOING STALE ARE READ AGAIN (r10901 F5)');
  {
    const S = store('stale', 47);
    const parsesAfterAppend = async (mod, tag, append) => {
      const X = copyStore(S, 'stale-' + tag), parse0 = JSON.parse; let parses = 0;
      await quiet(() => mod.prefetchAnchorRows(X.anchors));
      if (append) { const f = path.join(X.anchors, fs.readdirSync(X.anchors).sort()[0]); const last = fs.readFileSync(f, 'utf8').trim().split('\n').pop(); fs.appendFileSync(f, last + '\n'); }
      const lines = new Set(); for (const f of fs.readdirSync(X.anchors)) for (const l of fs.readFileSync(path.join(X.anchors, f), 'utf8').split('\n')) if (l) lines.add(l);
      JSON.parse = function (...a) { if (typeof a[0] === 'string' && lines.has(a[0])) parses++; return parse0.apply(this, a); };   // the anchors' own lines only
      try { await clockHeld(() => quiet(() => mod.repairSidecarsByApiPhaseSliced({ dataDir: X.dataDir, accounts: X.accounts, id: 'identity-repair:boot', now: NOW }))); } finally { JSON.parse = parse0; }
      return parses;
    };
    const kept = await parsesAfterAppend(RR, 'kept', false), cure = await parsesAfterAppend(RR, 'cure', true);
    ok(kept === 0 && cure > 0, `the prefetch taken whole while its files stand (${kept} anchor rows parsed again); a file appended after the prefetch is read again (${cure} parsed)`, { kept, cure });
    const BLIND = copyWith([["if (st.size !== f.size || st.mtimeMs !== f.mtimeMs) { same = false; break; }", "void st;"]], 'prefetch-never-stale');
    const red = await parsesAfterAppend(BLIND, 'red', true);
    ok(red === 0, `RED (a copy that never finds the prefetch stale): the appended file is not read again (${red} parsed)`);
  }

  console.log('⑭ THE HORIZON BEFORE THE SORT (r10901 F4) — the outcome the release\'s, row for row');
  {
    const S = store('horizon', 53);
    for (const f of fs.readdirSync(S.anchors)) {   // the same rows, half of them aged past the horizon (twenty days and more)
      const fp = path.join(S.anchors, f), rows = fs.readFileSync(fp, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
      const aged = rows.map((r, i) => (i % 2 ? r : { ...r, ts: r.ts - 20 * 86400e3, fetchedAt: r.fetchedAt - 20 * 86400e3 }));
      fs.writeFileSync(fp, aged.map((x) => JSON.stringify(x)).join('\n') + '\n');
    }
    const SORT_ALL = copyWith([["  const mine = recent.sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));\n  let prev = lastOld;\n",
      "  const mine = (anchorRows || []).filter((r) => r && (r.accountId || '__global__') === key).sort((a, b) => (a.fetchedAt || 0) - (b.fetchedAt || 0));\n  let prev = null;   // the release's sort of every row\n"]], 'sort-every-row');
    const A = copyStore(S, 'horizon-release'), B = copyStore(S, 'horizon-cure');
    const ra = await slicedRoad(A, {}, SORT_ALL), rb = await slicedRoad(B);
    ok(diffOf(filesOf(A), filesOf(B)).length === 0 && repNoMs(ra) === repNoMs(rb), `rows older than the horizon dropped BEFORE the sort (the newest of them kept as the first change's comparison): every file byte-equal with the release's sort of every row, the same report`, { differ: diffOf(filesOf(A), filesOf(B)) });
  }

  console.log('⑮ A REFUSED READING STILL QUEUED FOR ITS ARCHIVE IS READ (B-574d) — every one refused before the repair is on disk before it reads');
  {
    const S = store('queued', 11), AR = require(path.join(REPO, 'src/archive-roll.js'));
    const mmOf = (S1) => path.join(S1.archive, 'readings-window-mismatch.ndjson');
    // the store writer's contract, its landing placed: a queued line reaches the file only when somebody waits for it
    const waited = () => { const w = { o: null, file: null, asks: 0, landed: 0, dirty(f, o) { w.file = f; w.o = o; }, async durable() { w.asks++; await new Promise((r) => setImmediate(r)); const b = w.o.produce(); if (b && typeof b.append === 'string') { fs.appendFileSync(w.file, b.append); w.landed += b.append.split('\n').length - 1; w.o.onWritten(true); } return true; } }; return w; };
    const queue = (S1, w) => { const ls = fs.readFileSync(mmOf(S1), 'utf8').split('\n').filter(Boolean); fs.writeFileSync(mmOf(S1), ls[0] + '\n'); for (const l of ls.slice(1)) AR.archiveReading(mmOf(S1), JSON.parse(l), { writer: w }); return ls.length - 1; };
    const A = copyStore(S, 'queued-disk'), B = copyStore(S, 'queued-cure'), C = copyStore(S, 'queued-red');
    const ra = await syncRoad(A);
    const wb = waited(), n = queue(B, wb), rb = await slicedRoad(B);
    ok(n > 1 && wb.asks === 1 && wb.landed === n && diffOf(filesOf(A), filesOf(B)).length === 0 && repNoMs(ra) === repNoMs(rb), `${n} refused readings queued and not on disk when the repair starts: it waits for them once, and every file and its report are the ones of an archive that held them all (${rb.counts.readmitted} readmitted)`, { n, asks: wb.asks, landed: wb.landed, differ: diffOf(filesOf(A), filesOf(B)) });
    const BLIND = copyWith([["  await require('./archive-roll.js').settled(path.join(R.archiveDir, 'readings-window-mismatch.ndjson'));\n", '']], 'no-settle');
    const wc = waited(); queue(C, wc); const rc = await slicedRoad(C, {}, BLIND);
    ok(wc.asks === 0 && rc.counts.readmitted < ra.counts.readmitted, `RED (a copy that reads without the wait): the queued readings are no evidence (${rc.counts.readmitted} readmitted, ${ra.counts.readmitted} owed)`, { asks: wc.asks, red: rc.counts, sync: ra.counts });
  }

  console.log('⑯ WHAT AN ACCOUNT\'S TURN MOVED IS ON DISK BEFORE THE NEXT TURN, NOTHING OF IT APPENDED ON THE LOOP (B-574d, r15199 (3))');
  {
    const S = store('moves', 11), DAQ = require(path.join(REPO, 'src/device-audit.js'));
    const run = async (tag, road) => {
      const X = copyStore(S, 'moves-' + tag), f = path.join(X.archive, 'readings-foreign-usage-cache.ndjson'), owed = [];
      const own = { appendFileSync: fs.appendFileSync, mkdirSync: fs.mkdirSync }; let onLoop = 0;
      for (const k of Object.keys(own)) fs[k] = function (p, ...a) { if (String(p) === f || String(p) === X.archive) onLoop++; return own[k].call(this, p, ...a); };
      try { await road(X, { step: (name, fn, key) => { if (key) owed.push(PW.of(f) ? DAQ.journal({ file: f }).pending().length : 0); return fn(); } }); } finally { Object.assign(fs, own); }
      const o = PW.of(f);
      return { owed, onLoop, urgent: !!(o && o.urgent), rows: fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).length : 0, left: o ? DAQ.journal({ file: f }).pending().length : 0 };
    };
    const cure = await run('cure', (X, o) => slicedRoad(X, o)), sync = await run('sync', (X) => syncRoad(X));
    ok(cure.rows > 1 && cure.rows === sync.rows && cure.owed.length === S.ids.length && cure.owed.every((n) => n === 0) && cure.left === 0 && cure.onLoop === 0 && cure.urgent,
      `at every account's turn start nothing moved before it is still owed (${cure.owed.join(',')}); ${cure.rows} rows archived as on the synchronous road, each the writer's next write; appended on the loop: ${cure.onLoop}`, { cure, sync });
    const NOWAIT = copyWith([["    if (archived.length) await _movesLanded(R, !!failed);\n", '']], 'moves-not-awaited');
    const red = await run('red', (X, o) => slicedRoad(X, o, NOWAIT));
    ok(red.owed.some((n) => n > 0) && red.left > 0, `RED (a copy that does not wait for them): the next account's turn runs while they are only in memory (${red.owed.join(',')}; ${red.left} left at the run's end)`, red);
    ok(sync.onLoop > 0, `CONTROL (the synchronous road): its append is made on the loop, and this leg sees it (${sync.onLoop})`, sync);
  }
} catch (e) {
  fail++; console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
