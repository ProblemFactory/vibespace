#!/usr/bin/env node
// test-remote-copy-writer — lane bl-loop-b, B-0248 step 2 unit 4 (主开发 r3320 / r3883): A REMOTE TRANSCRIPT's WHOLE COPY IS THE
// STORE WRITER's. src/hosts.js wrote a remote transcript's whole cached copy (up to the 64 MB fetch cap) by writeFileSync + rename
// ON THE LOOP after a mkdir of its folder; now _landCacheWhole hands the fetched buffer to the store writer by reference and the
// copy's record (.meta) follows it once it is on disk. FAST, in-process: a real HostManager over a scratch data folder, a dial
// host whose device data plane is a stand-in (the remote file's bytes in memory), the real store writer's thread.
//   ① a placed stall in every main-thread write under the data folder (scripts/fixtures/fs-stall.cjs): a ~1 MB whole refetch holds
//     nothing on the loop, the copy whole on disk and its record after it. RED: the instance's copy written at the call (the
//     release's mkdir + temp + rename on the loop) holds the loop a stall's length or more.
//   r4006 (主开发, the round wf_c13df757-2b2 on line 888) — THE CURE'S LAWS, each with its RED, over a writer of the suite's own
//   (the seam hm._writer; the stand-in thread scripts/fixtures/store-stand-writer.cjs where a write must fail or be held):
//   ② laws A + F: after a whole fetch the writer's own stats() hold NO row of the copy nor of its record. RED: _letCacheGo a no-op.
//   ③ law B: a whole write REFUSED (ECACHEWRITE), then a delta, then past the writer's real 1 s retry: the copy and its record
//     agree. RED: the landing before r4006 (the bytes kept, nothing forgotten) — its owed old copy lands over the delta.
//   ③b (line 888's follow, r4154 (1)) THE ONE PLACE LAW B IS NOT LITERAL: a write IN FLIGHT when the fetch's bound passes still renames,
//     then goes (forgotten: unlinked) — a delta written at once in between is lost with it, the next poll fetches whole, no wrong bytes
//     stay. RED: nothing forgotten — the late rename's bytes stay beside a record that names others. And as the product goes (r15482):
//     such a record names a landing, so the next poll's delta owes its mark first, waits behind both and reads the file whole at once.
//   ④ law D: a stop between a whole copy's landing and its record, then the remote past a small fetch cap: the next poll heals and
//     grows the slot, never «too large». RED: the old exact record kept (_landCacheNotExact a no-op).
//   ⑤ law E: a removed machine's owed copy, (a) queued and (b) in flight: no bytes in its folder after the removal. RED: the
//     removal forgets nothing (_letCacheGo a no-op); and (b) the removal waiting on ONE durable() answer (the writer seen without
//     pending()): the fetch's own forget answers it while the copy still flies — its landing makes the folder again. (c) (r4154 (3)) a row
//     whose only job in flight is the UNLINK after a forgotten landing: the removal does not wait for it. RED: the wait that asks
//     before it looks (its end settles no waiter: answered by the timer, here a placed 1.2 s).
//     (r5586) Every scene is judged where the removal LOOKS (its first stats() after hosts.json landed on the process's writer).
//     (B-382f) And its hold ends BY A FACT, once the removal is back or has asked its wait, never by a clock: whatever the load does to
//     hosts.json's landing, the order forms, so no scene is skipped. PLACEMENTS, kept as controls: (c) hosts.json held 1.5 s at will, the
//     unlink held by a clock (its order is gone at the look) and by the fact (it stands); (b) the write let go before the folder goes.
//   ⑥ the ssh rung (its whole `cat`) under ①'s placed stall: no main-thread write. RED: the release's write on that rung.
//   ⑦ the record only after its bytes, on both rungs: a copy whose write FAILS leaves no record. RED: the failure swallowed.
//   ⑧ a ~9 MB copy (above PIECE_BYTES, 4 MB) handed by reference in pieces, verifyByRef on: byte-equal on disk (no red control).
//   ⑨ B-574d (主开发 r15452): A DELTA (what an open conversation grew by) is written off the loop too: (a) no main-thread write under the
//     data folder. RED: the release's delta. (b) law D for a delta: a stop in the middle of one, past the cap — the record had lost its
//     exact claim on the disk before the first byte, the next poll heals and grows the slot, never «too large»; the ssh rung alone too.
//     REDs: no mark before the delta (each rung); the heal's stamp written at the call. (c) another file takes the copy's name while its
//     delta is written (of another length, of the same), or the copy is cut short while the mark lands: no landing, the whole file again.
//     REDs: the size asked before the write alone; the size without the file's number; the size not asked after the mark. (d) a record that
//     names a landing the old copy outlived: the delta takes that name off first, also when the first rung resolved it and failed. REDs:
//     the landing still named — a splice; the second rung asking the resolved record. (e) a delta of three steps: byte for byte, and
//     marked under half the cap too. RED: no mark. (f) a short write: the rest at its own place. RED: the write believed whole.
// (Its own suite, not a leg of test-codex-zst: that suite's time is its own — lane bl-loop-b, the unit's line.)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const home = scratchDir('remote-copy-writer');
const rec = (o) => JSON.stringify(o) + '\n';
const rollout = (tid, cwd, firstUser) => [
  rec({ timestamp: '2026-11-24T00:00:00.000Z', type: 'session_meta', payload: { id: tid, cwd, timestamp: '2026-11-24T00:00:00.000Z', cli_version: '0.153.4' } }),
  rec({ timestamp: '2026-11-24T00:00:01.000Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: firstUser }] } }),
  rec({ timestamp: '2026-11-24T00:00:02.000Z', type: 'turn_context', payload: { model: 'gpt-6-astra', cwd } }),
].join('');
// ── B-0248 step 2, unit 4 (lane bl-loop-b, 主开发 r3320 / r3883): A WHOLE REFETCH IS WRITTEN BY THE STORE WRITER ──────────────
// The release wrote a remote transcript's whole copy (up to the 64 MB fetch cap) by writeFileSync + rename ON THE LOOP, after a
// mkdir of its folder: on the tree's slow-storage road that held the loop for the rename's whole delay (the page
// bl-loop-b/b0248-page.md, row 7). A placed 300 ms stall in every main-thread write under the hub's data folder
// (scripts/fixtures/fs-stall.cjs; the writer's thread loads its own fs, never held): a ~1 MB whole fetch (a stall is per call, not per byte)
console.log('① B-0248 unit 4: a remote transcript\'s WHOLE refetch is the store writer\'s — the loop never waits for its write');
{
  const STALL = require(path.join(REPO, 'scripts/fixtures/fs-stall.cjs'));
  const STALL_MS = 300, TICK_MS = 10;   // three stalled calls in the red (its mkdir, write, rename): the suite's time
  const lateMeter = () => { let last = performance.now(), worst = 0; const t = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last - TICK_MS); last = n; }, TICK_MS); return { stop() { clearInterval(t); return Math.round(worst); } }; };
  const TIDW = '77777777-6666-4555-8444-333333333333';
  const filler = Array.from({ length: 500 }, (_, i) => rec({ timestamp: '2026-11-24T00:00:10.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `turn ${i} ` + 'w'.repeat(2000) }] } })).join('');
  const big = Buffer.from(rollout(TIDW, '/work/whole', 'a long remote thread') + filler);
  let nW = 0;
  const wholeScene = async (HMc, { release = false } = {}) => {
    const dataDir = path.join(home, 'hostdata-b0248-' + (++nW)); fs.mkdirSync(dataDir, { recursive: true });
    const hm = new HMc({ dataDir });
    hm._state.hosts.push({ id: 'hw', name: 'W', transport: 'dial' });
    hm._ssh = async () => { throw new Error('the legacy ssh rung must not be needed here'); };
    // the RED copy: this instance's whole copy written AT THE CALL, the release's mkdir + temp + rename on the loop
    if (release) hm._landCacheWhole = async (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', data); fs.renameSync(file + '.tmp', file); };
    const rp = `/home/u/.codex/sessions/2026/11/24/rollout-2026-11-24T00-00-00-${TIDW}.jsonl`;
    hm.deviceBounded = async () => ({
      runCmd: async () => ({ stdout: rp + '\n', stderr: '', code: 0 }),
      fsStat: async () => ({ stat: { size: big.length, mtimeMs: 1000 * 1000 } }),
      fsReadRange: async (p, off, len) => ({ data: big.subarray(off, off + len) }),
    });
    const S = STALL.install({ under: dataDir, ms: STALL_MS }), meter = lateMeter();
    let got = null, err = null, late = null;
    try { got = await hm.fetchTranscript('hw', 'codex', TIDW); } catch (e) { err = e && e.message; } finally { late = meter.stop(); S.restore(); }
    let same = false, meta = null; try { same = fs.readFileSync(got).equals(big); meta = JSON.parse(fs.readFileSync(got + '.meta', 'utf8')); } catch { }
    const st = S.calls.filter((c) => c.kind === 'write' && c.stalled);
    return { late, err, same, metaSize: meta && meta.size, stalled: st.length, fns: [...new Set(st.map((c) => c.fn))] };
  };
  const { HostManager: HMW } = require(path.join(REPO, 'src/hosts.js'));
  const A = await wholeScene(HMW);
  // judged by the fact (no write of the main thread met the stall): the lateness is printed only — a loaded machine makes a loop late by itself (r15492)
  ok(A.stalled === 0 && A.same && A.metaSize === big.length && !A.err, `① THE PLACED STALL (${STALL_MS} ms in every main-thread write under the data folder): a ${(big.length / 1048576).toFixed(1)} MB whole refetch, NO main-thread write stalled, the copy whole on disk and its record after it (the loop's worst lateness ${A.late} ms)`, A);
  const AX = await wholeScene(HMW, { release: true });
  ok(AX.late >= STALL_MS && AX.stalled > 0, `① RED control (the release's whole write: mkdir + temp + rename on the loop): the loop is held a stall's length or more (${AX.late} ms; ${AX.stalled} main-thread writes stalled: ${AX.fns.join(', ')}) (red)`, AX);
}

// ── r4006 (主开发, the round wf_c13df757-2b2 on line 888): THE CURE'S LAWS, each leg with its RED ──────────────────────────────────
// A writer of the suite's own through the seam hm._writer (src/hosts.js _W), the stand-in thread where a write must fail or be
// held. The remote file is a stand-in in memory (R: its path, bytes and mtime), served by the dial data plane (hm.deviceBounded)
// and, where a scene needs the ssh rung, by a stand-in hm._ssh answering the rung's four commands (its probe, `tail -c +N | head
// -c LEN`, `tail -c +N`, `cat`) — or nothing (an empty answer: the rung found no file, and serves what the slot holds).
process.setMaxListeners(64);   // every HostManager's conversation index hooks the process exit (src/conversation-index.js) — ~20 here
const SW = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const { HostManager: HMR } = require(path.join(REPO, 'src/hosts.js'));
const quiet = { log() { }, warn() { }, error() { } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 3000) => { const t0 = performance.now(); while (!f()) { if (performance.now() - t0 > ms) return false; await sleep(5); } return true; };
const TIDR = '88888888-7777-4666-8555-444444444444';
const lawHead = Buffer.from(rollout(TIDR, '/work/laws', 'a remote thread under the writer laws'));
const turns = (from, n, w) => Buffer.from(Array.from({ length: n }, (_, i) => rec({ timestamp: '2026-11-24T00:00:10.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `turn ${from + i} ` + 'r'.repeat(w) }] } })).join(''));
const remote = (bytes, mtimeS) => ({ path: `/home/u/.codex/sessions/2026/11/24/rollout-2026-11-24T00-00-00-${TIDR}.jsonl`, bytes, mtimeS });
const dialPlane = (R) => async () => ({
  runCmd: async () => ({ stdout: R.path + '\n', stderr: '', code: 0 }),
  fsStat: async () => ({ stat: { size: R.bytes.length, mtimeMs: R.mtimeS * 1000 } }),
  fsReadRange: async (p, off, len) => ({ data: R.bytes.subarray(off, off + len) }),
});
const sshStand = (R, up = () => true) => async (h, cmd) => {
  if (!up()) return Buffer.alloc(0);
  const b = R.bytes;
  let m;
  if (cmd.includes("stat -c '%s %Y'")) return Buffer.from(`${b.length} ${R.mtimeS}\n${R.path}\n`);
  // B-3972 (ii-a): the builder's form — `sh -c '<decode>; tail …' sh '<path>' '<N>' '<LEN>'` (the counts digits, riding as themselves)
  if ((m = /tail -c \+"\$2" "\$f" \| head -c "\$3"' sh '[^']*' '(\d+)' '(\d+)'$/.exec(cmd))) return b.subarray(Number(m[1]) - 1, Number(m[1]) - 1 + Number(m[2]));
  if ((m = /tail -c \+"\$2" "\$f"' sh '[^']*' '(\d+)'$/.exec(cmd))) return b.subarray(Number(m[1]) - 1);
  if (/; cat "\$f"' sh '[^']*'$/.test(cmd)) return b;
  throw new Error(`the stand-in ssh knows no such command (${cmd.slice(0, 60)})`);
};
let nR = 0, nS = 0;
const lawScene = (HMc, { transport = 'dial', R, writer = null, ssh = null }) => {
  const dataDir = path.join(home, 'hostdata-r4006-' + (++nR)); fs.mkdirSync(dataDir, { recursive: true });
  const hm = new HMc({ dataDir });
  hm._state.hosts.push({ id: 'hw', name: 'W', transport });
  if (writer) hm._writer = writer;
  if (transport === 'dial') hm.deviceBounded = dialPlane(R);
  hm._ssh = ssh || (async () => { throw new Error('the legacy ssh rung must not be needed here'); });
  const copy = path.join(dataDir, 'remote-jsonl', 'hw', 'codex', TIDR + '.jsonl');
  return { hm, dataDir, copy, meta: copy + '.meta', base: path.basename(copy) };
};
const standWriter = () => { const ctl = path.join(home, 'stand-r4006-' + (++nS)); const S = STAND.make(ctl); return { S, ctl, W: SW.create({ log: quiet, workerPath: S.path }) }; };
const readBytes = (f) => { try { return fs.readFileSync(f); } catch { return null; } };
const readMeta = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const rowOf = (W, f) => W.stats().find((r) => r.file === f) || null;
const rowsFor = (W, files) => W.stats().filter((r) => files.includes(r.file)).map((r) => ({ file: path.basename(r.file), dirty: r.dirty, inflight: r.inflight, writes: r.writes }));
const fetchR = (hm, opts) => hm.fetchTranscript('hw', 'codex', TIDR, opts).then((p) => ({ p, e: null }), (e) => ({ p: null, e }));
const answerOf = (r, copy) => (r.e ? String(r.e.code || r.e.message) : r.p === copy ? 'the copy' : String(r.p));

console.log('② r4006 laws A + F: once a whole copy and its record are on disk, the writer keeps NO entry of either (its own stats)');
{
  const R2b = Buffer.concat([lawHead, turns(0, 20, 400)]);
  const scene = async ({ keep = false } = {}) => {
    const W = SW.create({ log: quiet });
    try {
      const { hm, copy, meta } = lawScene(HMR, { R: remote(R2b, 2000), writer: W });
      if (keep) hm._letCacheGo = () => { };   // the RED: the file's entry never leaves the writer
      const r = await fetchR(hm);
      const b = readBytes(copy), m = readMeta(meta);
      return { answer: answerOf(r, copy), same: !!b && b.equals(R2b), metaSize: m && m.size, rows: rowsFor(W, [copy, meta]) };
    } finally { W.stop(); }
  };
  const A = await scene();
  ok(A.answer === 'the copy' && A.same && A.metaSize === R2b.length && A.rows.length === 0, `② LAWS A + F: a whole fetch landed (the copy byte-equal, its record ${R2b.length} bytes) and the writer's own stats() hold NO row of the copy nor of its record — the fetched bytes are reachable from nowhere in the writer`, A);
  const AX = await scene({ keep: true });
  ok(AX.same && AX.rows.length === 2, `② RED control (the entry kept: _letCacheGo a no-op): the writer still holds ${AX.rows.length} rows (the copy and its record) after the answer (red)`, AX);
}

console.log('③ r4006 law B: a whole write REFUSED (ECACHEWRITE) never lands later — past the writer\'s retry time, the copy and its record agree');
{
  // THE ROADS (src/hosts.js _fetchRemoteByFindOnce, the slab rung): fetch 1 — no record ⇒ WHOLE (R1 lands, its record exact);
  // fetch 2 — the remote ROTATED SMALLER (R2, its first two records): localSize > size ⇒ no delta (deltaSlab) ⇒ WHOLE, the old
  // record first written without its exact claim (law D), then the copy's write FAILING on the stand-in thread (ECACHEWRITE);
  // fetch 3 — the remote back at R1 and grown (R3): the old copy R1 is no longer than the record's size (_prefixIsOurs) ⇒ the
  // DELTA (_appendDeltaAt grows the copy at its own offset) and a record of R3's size. Then past the writer's first retry (store-pace
  // retryMs: 1 s, a REAL timer — a placed clock does not shorten it).
  // NOTE: on a dial host the slab rung's ECACHEWRITE is not the fetch's answer — its catch (not terminal: _isTerminalFetchError)
  // degrades it to the ssh rung, which here finds nothing (an empty probe answer) and serves the copy the slot holds. So the leg
  // reads ECACHEWRITE where it is said: at the instance's _landCacheWhole.
  const R1 = Buffer.concat([lawHead, turns(0, 6, 300)]);
  const R2 = lawHead.subarray(0, lawHead.indexOf(0x0a, lawHead.indexOf(0x0a) + 1) + 1);
  const R3 = Buffer.concat([R1, turns(6, 6, 300)]);
  const RETRY_WAIT_MS = 1500;
  // the unit's landing BEFORE r4006 (c93e9ea6d's shape): the producer keeps the bytes, nothing is forgotten
  const preCure = (hm) => async (file, bytes, id, what, hand) => {
    const W = hm._W();
    hand(W, () => bytes);
    if (!(await W.durable(file, { timeoutMs: 120000 }))) throw Object.assign(new Error(`${what} ${path.basename(file)} could not be written (the store writer did not land it)`), { code: 'ECACHEWRITE' });
  };
  const scene = async ({ red = false } = {}) => {
    const { S, W } = standWriter();
    try {
      const R = remote(R1, 3000);
      const { hm, copy, meta, base } = lawScene(HMR, { R, writer: W, ssh: sshStand(R, () => false) });
      if (red) hm._landCacheBytes = preCure(hm);
      const said = [], whole = hm._landCacheWhole;
      hm._landCacheWhole = async function (...a) { try { return await whole.apply(this, a); } catch (e) { said.push(String(e && e.code)); throw e; } };
      const f1 = await fetchR(hm);
      R.bytes = R2; R.mtimeS = 3001;
      S.failOn(base, true);
      const f2 = await fetchR(hm);
      const t2 = performance.now(), wrote = (rowOf(W, copy) || { writes: 0 }).writes;   // the copy's landed writes so far (the RED's entry; none in the law's leg)
      R.bytes = R3; R.mtimeS = 3002;
      const f3 = await fetchR(hm);
      const b3 = readBytes(copy);
      S.failOn(base, false);   // once the delta stands: a retry that came earlier (a machine under load) fails again and comes later
      // r15492: THE RED IS JUDGED BY A FACT, the landing of the refused copy's retry (its row's writes), under a stated ceiling — at a fixed
      // 1500 ms a loaded machine still had that write in flight, and the control read green. The law's leg has no landing to wait for:
      // its fact is that the writer holds no row of either file, read past the retry's time
      const late = red ? await until(() => { const r = rowOf(W, copy); return !!r && r.writes > wrote && !r.inflight; }, 30_000) : null;
      if (!red) await sleep(Math.max(0, t2 + RETRY_WAIT_MS - performance.now()));
      const b = readBytes(copy), m = readMeta(meta);
      return { f1: answerOf(f1, copy), f2: answerOf(f2, copy), said, f3: answerOf(f3, copy), late, afterDelta: b3 && b3.length, copySize: b && b.length, metaSize: m && m.size, sameAsR3: !!b && b.equals(R3), rows: rowsFor(W, [copy, meta]), sizes: { R1: R1.length, R2: R2.length, R3: R3.length } };
    } finally { W.stop(); }
  };
  // ③b (line 888's follow, r4154 (1)): THE ONE PLACE LAW B IS NOT LITERAL — a write IN FLIGHT when the fetch's bound passes still renames,
  // then goes (forgotten: unlinked). Its scenes run beside ③'s (the suite's time).
  // fetch 1 — WHOLE, R1 and its exact record; fetch 2 — the remote rotated (R2, WHOLE): its old record written without its exact claim
  // and naming the landing, then the copy's write HELD on the stand-in thread past THE FETCH's BOUND, PLACED (a view of the writer whose
  // durable() of the copy answers false once that write is in flight, as CACHE_LAND_MS does at 120 s): ECACHEWRITE said, the entry
  // forgotten while its write flies; fetch 3 — the remote back at R1 and grown (R3), two roads. No order here is a clock's (r15492): the
  // hold stands until the scene lifts it, by the fact each road needs
  // · AS THE PRODUCT GOES (`marked`, r15482): the old copy outlived the landing its record names, so the delta owes its mark first — a
  //   whole write on the writer's one thread, behind the held rename AND its unlink (the hold lifted once the mark is owed). The delta
  //   then goes into a file no longer at the path; the path asked after it says so, and R3 is read WHOLE inside fetch 3
  // · A DELTA WRITTEN AT ONCE under the write in flight (a stand-in mark that settles at once, for fetch 3 only — the scene this leg was
  //   made for): it goes into the old copy (the hold lifted once its bytes are in), its record waits on the writer's thread behind that
  //   write AND its unlink. So the late rename lands R2 over the delta, the unlink removes it, then the record of R3 lands: no copy,
  //   never R2's bytes under R3's record; fetch 4 fetches whole
  const sceneLate = async ({ red = false, marked = false } = {}) => {
    const { S, W } = standWriter();
    try {
      const R = remote(R1, 3000);
      const { hm, copy, meta, base } = lawScene(HMR, { R, writer: W, ssh: sshStand(R, () => false) });
      let bounded = false;
      const flying = () => { const r = rowOf(W, copy); return !!r && r.inflight; };
      hm._writer = new Proxy(W, { get: (t, k) => (k === 'durable' ? (f, o) => (bounded && f === copy ? until(flying, 30_000).then(() => false) : t.durable(f, o)) : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
      if (red) hm._letCacheGo = () => { };   // the RED: nothing forgotten — the late rename's bytes stay
      const said = Object.assign([], { wholes: 0 }), whole = hm._landCacheWhole;
      hm._landCacheWhole = async function (...a) { said.wholes++; try { return await whole.apply(this, a); } catch (e) { said.push(String(e && e.code)); throw e; } };
      const f1 = await fetchR(hm);
      R.bytes = R2; R.mtimeS = 3001;
      S.holdUntil(base); bounded = true;
      const f2 = await fetchR(hm);
      const held = flying();   // past the fetch's bound its write still flies
      bounded = false;
      R.bytes = R3; R.mtimeS = 3002;
      const mark = hm._landCacheNotExact, delta = hm._appendDeltaAt, wholes = said.wholes;
      // fetch 3 only: the mark as the product writes it, the hold lifted once it is owed; or a mark that settles at once, the hold lifted
      // once the delta's own write is over
      if (marked) hm._landCacheNotExact = function (...a) { const p = mark.apply(this, a); S.unhold(base); return p; };
      else { hm._landCacheNotExact = async () => null; hm._appendDeltaAt = async function (...a) { try { return await delta.apply(this, a); } finally { S.unhold(base); } }; }
      const f3 = await fetchR(hm);
      hm._landCacheNotExact = mark; hm._appendDeltaAt = delta;
      if (marked) { const b = readBytes(copy), m = readMeta(meta); return { f1: answerOf(f1, copy), f2: answerOf(f2, copy), held, said, f3: answerOf(f3, copy), wholeIn3: said.wholes - wholes, sameAsR3: !!b && b.equals(R3), metaSize: m && m.size, metaExact: !!m && m.sizeExact === true, landing: !!m && !!m.landing }; }
      const settled = await until(() => { const r = rowOf(W, copy); return !r || (!r.inflight && !r.dirty); }, 30_000);
      const b3 = readBytes(copy), m3 = readMeta(meta);
      const f4 = await fetchR(hm);
      const b = readBytes(copy), m = readMeta(meta);
      return { f1: answerOf(f1, copy), f2: answerOf(f2, copy), held, said, f3: answerOf(f3, copy), settled, afterLate: b3 && b3.length, afterLateIsR2: !!b3 && b3.equals(R2), recordAfterLate: m3 && m3.size, f4: answerOf(f4, copy), sameAsR3: !!b && b.equals(R3), metaSize: m && m.size, metaExact: !!m && m.sizeExact === true, sizes: { R1: R1.length, R2: R2.length, R3: R3.length } };
    } finally { W.stop(); }
  };
  const [B, BX, G, GX, GM] = await Promise.all([scene(), scene({ red: true }), sceneLate(), sceneLate({ red: true }), sceneLate({ marked: true })]);
  ok(B.f1 === 'the copy' && B.said.includes('ECACHEWRITE') && B.f3 === 'the copy' && B.afterDelta === R3.length && B.copySize === B.metaSize && B.sameAsR3 && B.rows.length === 0, `③ LAW B: fetch 2's whole write refused (ECACHEWRITE), fetch 3's delta grew the old copy to ${R3.length} bytes with its record — and ${RETRY_WAIT_MS} ms on (past the writer's 1 s retry) the copy still holds what its record says (${B.copySize} = ${B.metaSize}), byte-equal to the remote; the writer holds no row of either`, B);
  ok(BX.said.includes('ECACHEWRITE') && BX.late === true && BX.afterDelta === R3.length && BX.copySize === R2.length && BX.copySize !== BX.metaSize, `③ RED control (the landing before r4006: the bytes kept, nothing forgotten): the refused copy's retry landed AFTER the delta — the copy ${BX.copySize} bytes, its record ${BX.metaSize} (red)`, BX);
  ok(G.f1 === 'the copy' && G.said.includes('ECACHEWRITE') && G.held && G.settled && G.afterLate == null && G.recordAfterLate === R3.length && G.f4 === 'the copy' && G.sameAsR3 && G.metaSize === R3.length && G.metaExact, `③b THE WRITE IN FLIGHT PAST THE FETCH's BOUND: fetch 2 said ECACHEWRITE at the placed bound; its late rename landed and went (forgotten), the delta of fetch 3 with it — no copy beside the record of ${R3.length}, never R2's bytes; the next poll fetched whole (byte-equal, its record exact)`, G);
  ok(GX.said.includes('ECACHEWRITE') && GX.held && GX.settled && GX.afterLateIsR2 && GX.recordAfterLate === R3.length, `③b RED control (nothing forgotten): the late rename's ${GX.afterLate} bytes (R2) stayed beside a record of ${GX.recordAfterLate} (red)`, GX);
  ok(GM.f1 === 'the copy' && GM.said.includes('ECACHEWRITE') && GM.held && GM.f3 === 'the copy' && GM.wholeIn3 === 1 && GM.sameAsR3 && GM.metaSize === R3.length && GM.metaExact && !GM.landing, `③b AS THE PRODUCT GOES (r15482): the record names the landing the old copy outlived, so fetch 3's delta owes its mark first and waits behind the held rename and its unlink — no file at the path when it is written, R3 read WHOLE inside fetch 3: byte-equal, its record exact at ${R3.length}, no landing named`, GM);
}

console.log('④ r4006 law D: a stop between a whole copy\'s landing and its record never leaves the slot «too large» for good above the fetch cap');
{
  // THE ROADS: fetch 1 — WHOLE, R1 and an EXACT record (sizeExact); fetch 2 — the remote grown (R2), its delta refused as «the slot
  // moved» (the product's own seam _appendDeltaAt answering false ⇒ under the cap, a whole refetch): the old record written without
  // its exact claim (_landCacheNotExact), the copy R2 lands, and its FINAL record's write throws once (THE STOP) — the slab rung's
  // catch degrades to the ssh rung, which finds nothing (the stand-in is down) and serves the slot; fetch 3 — the remote grown past
  // a CAP of 6 KB (R3): the copy holds more than the record names. With no exact claim the over-stamp heal (healOverStamp: the bytes
  // past the record checked against the remote's own) re-stamps it and the delta grows it. With the old EXACT record
  // (_overStampedLegacySlot false, _prefixIsOurs false) the slab rung says «too large», degrades, and the ssh rung (up now) says
  // it again: the fetch's answer.
  const R1 = Buffer.concat([lawHead, turns(0, 1, 200)]);
  const R2 = Buffer.concat([R1, turns(1, 4, 1000)]);
  const R3 = Buffer.concat([R2, turns(5, 4, 1000)]);
  const CAP = 6 * 1024;
  const scene = async ({ oldRecord = false } = {}) => {
    const W = SW.create({ log: quiet });
    try {
      const R = remote(R1, 4000);
      let sshUp = false;
      const { hm, copy, meta } = lawScene(HMR, { R, writer: W, ssh: sshStand(R, () => sshUp) });
      if (oldRecord) hm._landCacheNotExact = async () => { };   // the RED: the old exact record stays while the new copy lands
      let armed = false, wholeLanded = false, stops = 0;
      const whole = hm._landCacheWhole, record = hm._landCacheMeta;
      hm._landCacheWhole = async function (...a) { await whole.apply(this, a); if (armed) wholeLanded = true; };
      hm._landCacheMeta = async function (...a) {
        if (armed && wholeLanded && stops === 0) { stops++; throw Object.assign(new Error('stopped'), { code: 'ECACHEWRITE' }); }   // THE STOP: the record after the copy never lands
        return record.apply(this, a);
      };
      const f1 = await fetchR(hm);
      const m1 = readMeta(meta);
      R.bytes = R2; R.mtimeS = 4001;
      armed = true; hm._appendDeltaAt = () => false;
      const f2 = await fetchR(hm);
      armed = false; delete hm._appendDeltaAt;
      const b2 = readBytes(copy), m2 = readMeta(meta);
      R.bytes = R3; R.mtimeS = 4002; sshUp = true;
      const f3 = await fetchR(hm, { maxBytes: CAP });
      const b = readBytes(copy), m = readMeta(meta);
      return {
        f1: answerOf(f1, copy), firstExact: !!m1 && m1.sizeExact === true && m1.size === R1.length, f2: answerOf(f2, copy), stops,
        atStop: { copy: b2 && b2.length, record: m2 && m2.size, exact: !!m2 && m2.sizeExact === true },
        f3: answerOf(f3, copy), tooLarge: !!f3.e && /too large/.test(String(f3.e.message)), same: !!b && b.equals(R3), metaSize: m && m.size, metaExact: !!m && m.sizeExact === true, healed: !!m && !!m.healedStampAt,
        sizes: { R1: R1.length, R2: R2.length, R3: R3.length, CAP },
      };
    } finally { W.stop(); }
  };
  const sizesOk = R3.length > CAP && R2.length - R1.length <= CAP && R3.length - R2.length <= CAP;
  const D = await scene();
  ok(sizesOk && D.firstExact && D.stops === 1 && D.atStop.copy === R2.length && D.atStop.record === R1.length && !D.atStop.exact && D.f3 === 'the copy' && D.same && D.metaSize === R3.length && D.metaExact, `④ LAW D: the stop left the new copy (${D.atStop.copy} bytes) beside a record of ${D.atStop.record} that claims NO exact size — the next poll, the remote ${R3.length} bytes past a ${CAP}-byte cap, healed and grew the slot (a path, the copy byte-equal, its record exact at ${D.metaSize}), never «too large»`, D);
  const DX = await scene({ oldRecord: true });
  ok(DX.stops === 1 && DX.atStop.copy === R2.length && DX.atStop.exact && DX.tooLarge, `④ RED control (the old EXACT record kept: _landCacheNotExact a no-op): the same poll ends «${String(DX.f3).slice(0, 60)}» (red)`, DX);
}

console.log('⑤ r4006 law E: a REMOVED machine\'s owed copy never lands its bytes in the machine\'s folder after the removal');
{
  // remove('hw') (src/hosts.js remove): hosts.json saved (the process's writer — its own thread, never held here), then, once it
  // landed, every writer row under remote-jsonl/hw/ forgotten (_letCacheGo) and the folder removed. Two shapes of «owed»:
  //  (a) QUEUED: the copy dirty behind other stores' writes on the stand-in thread (blocker 1 in flight and held, blocker 2 made
  //      and waiting for the whole-write lane — src/store-writer.js dueRows: a new store is not taken while that lane has a job
  //      waiting), so at the removal it is neither in flight nor waiting: forget drops it, it is never written;
  //  (b) IN FLIGHT: the copy's own write held on the stand-in thread at the removal: forget lets it land, then unlinks it again.
  // (b) the copy IN FLIGHT at the removal: the writer's thread makes a missing folder for the write it runs, so remove() forgets the
  // machine's entries FIRST and then waits (bounded) for every in-flight write of the folder to land before it removes the folder —
  // asking durable() again while the writer still owes the file a write (pending()): forget() answers every waiter at once, the
  // fetch's own forget (its finally) among them, so one answer is not a landing
  const R0 = Buffer.concat([lawHead, turns(0, 4, 300)]);
  const filesUnder = (dir) => { const out = []; const walk = (d) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const q = path.join(d, e.name); if (e.isDirectory()) walk(q); else out.push(path.relative(dir, q)); } }; walk(dir); return out; };
  // r5586 (lane bl-loop-b): WHERE THE REMOVAL LOOKS. remove() tears the machine's files down only once hosts.json LANDED on the
  // process's own store writer (a real fsync'd write: the kit's load can hold it for a second and more), and that teardown
  // runs in one chain of microtasks (its stats() read, the forget, the landing waits that return at once, the folder's rm): no
  // message of the writer's thread is read inside it. So each scene is judged where the removal LOOKS: its first stats() after
  // hosts.json landed notes each named row as the writer holds it then (in flight, dirty, owed), the durable() waits it asks for
  // them are counted, and hosts.json's landing is timed (only calls made after the scene arms the removal)
  const COPY_BASE = TIDR + '.jsonl';
  const watchRemoval = (hm, W, files) => {
    const seen = { at: null, asks: 0, saveMs: null }, inner = hm._writer;
    let armed = false, saved = false;
    hm._writer = new Proxy(inner, { get: (t, k) => {
      if (k === 'stats') return () => { const rows = t.stats(); if (armed && saved && !seen.at) seen.at = Object.fromEntries(files.map((f) => { const r = rowOf(W, f); return [path.basename(f), { inflight: !!r && !!r.inflight, dirty: !!r && !!r.dirty, owed: !!W.pending(f) }]; })); return rows; };
      if (k === 'durable') return (f, o) => { if (armed && files.includes(f)) seen.asks++; return t.durable(f, o); };
      const x = t[k]; return typeof x === 'function' ? x.bind(t) : x;
    } });
    const persisted = hm.persisted.bind(hm);
    hm.persisted = async () => { if (!armed) return persisted(); const a = performance.now(); try { return await persisted(); } finally { if (seen.saveMs === null) seen.saveMs = Math.round(performance.now() - a); saved = true; } };
    return { seen, arm: () => { armed = true; } };
  };
  // B-382f: A HELD WRITE IS LET GO BY A FACT, never by its clock. Held 500 ms, it met a loaded machine two ways: hosts.json took longer to
  // land, and the order was gone where the removal looked (a skip: the leg read nothing); or it was still there at the look, and the write
  // landed in the moment between that look and the folder's removal, so the folder went with the copy in it and never came back (the red of
  // f43ceef69-20261226005624-both). So it stands until the removal is BACK, or, where the removal waits for that very write (`asks`), until
  // it has asked. → `waited`: it was not back when the hold went; `inside`: the held write was still in flight then
  const CEIL_MS = 20000;   // no scene waits for it: the bound of one that fails
  const removeHeld = async (hm, S, held, watch, flying, { asks = false } = {}) => {
    let back = false;
    watch.arm();
    const going = hm.remove('hw').finally(() => { back = true; });
    if (asks) await until(() => back || watch.seen.asks > 0, CEIL_MS); else await going;
    const waited = !back, inside = flying();
    S.unhold(held);
    return { removed: await going, waited, inside };
  };
  // `early` = THE PLACEMENT of that red: the write is let go once the removal has its one answer, and the folder's removal comes after it landed
  const removedScene = async ({ shape, red = false, oneAnswer = false, early = false }) => {
    const { S, W, ctl } = standWriter();
    try {
      const R = remote(R0, 5000);
      const { hm, dataDir, copy, meta, base } = lawScene(HMR, { R, writer: W, ssh: async () => { throw new Error('the machine is removed'); } });
      // the RED: the release's removal — it neither forgets the machine's owed writes nor waits for one in flight (the writer seen
      // through a view whose stats() lists nothing: the removal finds no entry of the folder; every other call is the writer's own)
      if (red) { hm._letCacheGo = () => { }; const W0 = hm._writer; hm._writer = new Proxy(W0, { get: (t, k) => (k === 'stats' ? () => [] : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }); }
      // the RED of the wait itself (this cure's first gate): the removal reads ONE durable() answer as the landing — the writer seen
      // without pending(), so src/hosts.js _cacheLanded asks once; the fetch's own forget (its finally) answers that ask at once
      if (oneAnswer) { const W0 = hm._writer; hm._writer = new Proxy(W0, { get: (t, k) => (k === 'pending' ? undefined : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) }); }
      const said = [], bytesLand = hm._landCacheBytes;
      hm._landCacheBytes = async function (...a) { try { return await bytesLand.apply(this, a); } catch (e) { said.push(`${path.basename(a[0])}: ${(e && (e.code || e.message)) || e}`); throw e; } };
      const b1 = path.join(ctl, 'blocker-1.json'), b2 = path.join(ctl, 'blocker-2.json');
      const watch = watchRemoval(hm, W, shape === 'queued' ? [copy, b1] : [copy]);   // r5586: read where the removal looks
      const v = {};
      let fp;
      if (shape === 'queued') {
        S.holdUntil('blocker-1.json');
        W.dirty(b1, { name: 'blocker-1.write', urgent: true, produce: () => '{"b":1}' });
        v.b1 = await until(() => { const r = rowOf(W, b1); return !!r && r.inflight; });
        W.dirty(b2, { name: 'blocker-2.write', urgent: true, produce: () => '{"b":2}' });
        v.b2 = await until(() => { const r = rowOf(W, b2); return !!r && r.inflight; });
        fp = fetchR(hm);
        v.owed = await until(() => { const r = rowOf(W, copy); return !!r && r.dirty && !r.inflight; });
        Object.assign(v, await removeHeld(hm, S, 'blocker-1.json', watch, () => { const r = rowOf(W, b1); return !!r && r.inflight; }));   // inside: blocker 1 still held, so the copy was never taken
        v.ended = await until(() => { const r = rowOf(W, b2); return !!r && r.writes >= 1 && !r.inflight; }, CEIL_MS);
      } else {
        S.holdUntil(base);
        fp = fetchR(hm);
        v.flying = await until(() => { const r = rowOf(W, copy); return !!r && r.inflight; });
        if (early) hm._pinFile = async () => { await until(() => watch.seen.asks > 0, CEIL_MS); S.unhold(base); await until(() => !rowOf(W, copy), CEIL_MS); };   // the teardown's own first step, waited for before the folder goes
        Object.assign(v, await removeHeld(hm, S, base, watch, () => { const r = rowOf(W, copy); return !!r && r.inflight; }, { asks: !red && !oneAnswer }));   // inside: the copy's write still held; waited: the law waits for that write's landing
        v.ended = await until(() => { const r = rowOf(W, copy); return !r || (!r.inflight && r.writes >= 1); }, CEIL_MS);
      }
      const f = await Promise.race([fp, sleep(3000).then(() => ({ p: null, e: new Error('no answer in 3 s') }))]);
      await sleep(50);
      const folder = path.join(dataDir, 'remote-jsonl', 'hw');
      return { ...v, answer: answerOf(f, copy), said, folderBack: fs.existsSync(folder), files: filesUnder(folder), rows: rowsFor(W, [copy, meta]), at: watch.seen.at, asks: watch.seen.asks, saveMs: watch.seen.saveMs };
    } finally { W.stop(); }
  };
  // (c) r4154 (3): a copy's write handed to the writer (its own row, no fetch: no record follows it), forgotten IN FLIGHT by the suite
  // (as when a fetch's bound passes), lands, then its UNLINK is held as long; the removal comes while only that unlink flies: stats()
  // shows the row in flight, but nothing is owed — the removal does not wait
  // r5586: `holdU` the copy's write hold (the forget comes inside it); `slowSave` = THE PLACEMENT's plant (hosts.json through a stand-in
  // writer that holds it that long: the kit's load, made at will). B-382f: the unlink stands until the removal is back, the RED's until
  // it has asked; `clock` = held as before, as long as the write
  const unlinkScene = async ({ red = false, holdU = 600, slowSave = 0, clock = false } = {}) => {
    const { S, W } = standWriter();
    const save = slowSave ? standWriter() : null;
    try {
      const R = remote(R0, 5000), HOLD_U = holdU;
      const { hm, copy, base } = lawScene(HMR, { R, writer: W, ssh: async () => { throw new Error('the machine is removed'); } });
      if (save) { hm._storeWriter = save.W; save.S.hold('hosts.json', slowSave); }
      // the RED: the cure's first wait (it asks durable() before it looks at pending()), its bound placed at 1.2 s for the suite's time
      if (red) hm._cacheLanded = async function (W2, file, until0) { const u = Math.min(until0, Date.now() + 1200); for (let k = 0; k < 8 && Date.now() < u; k++) { try { await W2.durable(file, { timeoutMs: Math.max(1, u - Date.now()) }); } catch { return; } if (typeof W2.pending !== 'function' || !W2.pending(file)) return; } };
      const watch = watchRemoval(hm, W, [copy]);   // r5586: read where the removal looks
      if (clock) S.hold(base, HOLD_U); else S.holdSeq(base, [HOLD_U, 'until']);
      W.dirty(copy, { name: 'remote-jsonl.write', urgent: true, makeDir: true, produce: () => R0 });
      const up = () => { const r = rowOf(W, copy); return !!r && r.inflight; }, flying = await until(up);
      W.forget(copy);
      const unlinking = await until(() => { const r = rowOf(W, copy); return !!r && r.inflight && !W.pending(copy); }, HOLD_U + 3000);
      const t0 = performance.now(), { removed, waited, inside } = await removeHeld(hm, S, base, watch, up, { asks: red }), ms = Math.round(performance.now() - t0);   // inside: the unlink still flying, so the removal ran beside it
      // the unlink's OWN landing, a fact: its row leaves the writer, waited under a stated ceiling, red by name
      const landed = await until(() => !rowOf(W, copy), CEIL_MS);
      return { flying, unlinking, removed, ms, waited, inside, landed, at: watch.seen.at, asks: watch.seen.asks, saveMs: watch.seen.saveMs, plant: save ? save.S.applied('hosts.json') : null };
    } finally { W.stop(); if (save) save.W.stop(); }
  };
  const [Ea, EaX, Eb, EbX, EbY, EbP, Ec, EcX, Pc, Pf] = await Promise.all([removedScene({ shape: 'queued' }), removedScene({ shape: 'queued', red: true }), removedScene({ shape: 'flying' }), removedScene({ shape: 'flying', red: true }), removedScene({ shape: 'flying', oneAnswer: true }), removedScene({ shape: 'flying', oneAnswer: true, early: true }), unlinkScene(), unlinkScene({ red: true }), unlinkScene({ holdU: 200, slowSave: 1500, clock: true }), unlinkScene({ slowSave: 1500 })]);
  // r5586: EACH SCENE IS JUDGED WHERE ITS ORDER FORMED, at the removal's look (watchRemoval). B-382f: its hold stands until a fact ends it,
  // so no load runs a clock past it: one that did not form is RED
  const look = (e, f) => (e.at && e.at[f]) || { inflight: false, dirty: false, owed: false };
  const FORMED = {
    queued: (e) => { const c = look(e, COPY_BASE), b = look(e, 'blocker-1.json'); return c.dirty && !c.inflight && b.inflight; },   // the copy owed behind blocker 1, still held
    flying: (e) => { const c = look(e, COPY_BASE); return c.inflight && c.owed; },   // the copy's own write still flying
    unlink: (e) => { const c = look(e, COPY_BASE); return c.inflight && !c.owed; },   // only its unlink flying: nothing owed
  };
  const judged = (e, shape, label, setup, cond, name) => {
    if (!setup) return ok(false, `${label}: the scene's own setup did not hold (its placed holds never showed the rows they hold)`, e);
    if (FORMED[shape](e)) return ok(cond, name, e);
    return ok(false, `${label}: the scene did not form where the removal looks, though its hold still stood (hosts.json landed in ${e.saveMs} ms; ${JSON.stringify(e.at)})`, e);
  };
  judged(Ea, 'queued', '⑤ LAW E (a)', Ea.b1 && Ea.b2 && Ea.owed, Ea.removed === true && Ea.inside && Ea.ended && !Ea.folderBack && Ea.rows.length === 0, `⑤ LAW E (a), the copy QUEUED at the removal: forgotten, never written — remote-jsonl/hw does not exist after the writer's queue ran`);
  judged(EaX, 'queued', '⑤ RED control (a)', EaX.owed, EaX.inside && EaX.folderBack && EaX.files.length > 0, `⑤ RED control (a) (the release's removal: it forgets nothing and waits for nothing): the queued copy landed after the removal — the folder is back with ${EaX.files.join(', ')} (red)`);
  judged(Eb, 'flying', '⑤ LAW E (b)', Eb.flying, Eb.removed === true && Eb.waited && Eb.inside && Eb.ended && Eb.files.length === 0 && !Eb.folderBack && Eb.rows.length === 0, `⑤ LAW E (b), the copy IN FLIGHT at the removal: the removal waits for its landing (bounded), then the folder goes — remote-jsonl/hw does not exist`);
  judged(EbX, 'flying', '⑤ RED control (b)', EbX.flying, EbX.inside && EbX.files.length > 0, `⑤ RED control (b) (the release's removal: it forgets nothing and waits for nothing): the in-flight copy stays — ${EbX.files.join(', ')} (red)`);
  judged(EbY, 'flying', '⑤ RED control (b), one answer', EbY.flying, EbY.removed === true && EbY.inside && EbY.folderBack, `⑤ RED control (b) (the removal waiting on ONE durable() answer: the fetch's own forget answers it while the copy flies): the landing made remote-jsonl/hw again (red)`);
  // THE PLACEMENT of the red this control had on a loaded machine (B-382f): the same scene, its write let go before the folder goes
  ok(EbP.flying && FORMED.flying(EbP) && EbP.asks === 1 && EbP.removed === true && EbP.ended && !EbP.folderBack, `⑤ PLACEMENT (b), one answer, made at will: the copy still flew where the removal looked, and it landed before the folder went — so the folder went with it and is not back: a hold that ends by itself forms no scene for the control above`, EbP);
  judged(Ec, 'unlink', '⑤ LAW E (c)', Ec.flying && Ec.unlinking, Ec.removed === true && Ec.asks === 0 && Ec.inside && Ec.landed, `⑤ LAW E (c), only the UNLINK in flight at the removal: nothing owed — its teardown met the unlink in flight, asked no wait of it (${Ec.asks}), and the removal ENDED WITH THE UNLINK STILL FLYING (${Ec.ms} ms, ${Ec.saveMs} ms of them hosts.json's landing); the unlink then landed by itself`);
  judged(EcX, 'unlink', '⑤ RED control (c)', EcX.flying && EcX.unlinking, EcX.removed === true && EcX.asks >= 1 && EcX.waited, `⑤ RED control (c) (the wait that asks before it looks): its teardown met the unlink in flight and asked ${EcX.asks} wait(s) of it, so the removal was not back while the unlink flew (${EcX.ms} ms, to its placed bound) (red)`);
  // THE PLACEMENT, made at will and kept as a control (r5586): a952ac17a-20261128013515-both's red («the removal ENDED WITH THE UNLINK
  // STILL FLYING» false at 1325 ms, box zone, load 33 to 37) is hosts.json's landing on the process's writer outlasting the scene's
  // holds. Here hosts.json lands through a stand-in writer that holds it 1 500 ms. The copy's write and unlink held 200 ms each by a clock:
  // the removal's teardown reads the writer after the unlink is over, the product unchanged. B-382f: the unlink held by the fact, under the
  // same plant: the order stands at the look, and the law is read
  const held = (e) => Array.isArray(e.plant) && e.plant.includes('hold'), plantRead = held(Pc);
  if (plantRead && FORMED.unlink(Pc)) console.log(`  ⊘ SKIP ⑤ PLACEMENT (c): the plant did not take — the copy's unlink was still in flight after hosts.json's planted 1 500 ms (${JSON.stringify(Pc.at)})`);
  else ok(plantRead && Pc.flying && Pc.unlinking && Pc.removed === true && !FORMED.unlink(Pc) && !Pc.inside && Pc.asks === 0, `⑤ PLACEMENT (c), made at will: hosts.json held 1 500 ms on a stand-in writer (its applied: ${(Pc.plant || []).join(' ') || 'nothing'}), the copy's write and unlink 200 ms each — the removal's teardown read the writer after the unlink was over (hosts.json landed in ${Pc.saveMs} ms) and was back only then (${Pc.ms} ms), though it asked no wait (${Pc.asks}): the order a clock had placed is gone`, Pc);
  ok(held(Pf) && Pf.flying && Pf.unlinking && FORMED.unlink(Pf) && Pf.removed === true && Pf.asks === 0 && Pf.inside && Pf.landed, `⑤ PLACEMENT (c), the same plant with the unlink held by the fact: hosts.json landed in ${Pf.saveMs} ms, the teardown still met the unlink in flight, asked no wait (${Pf.asks}) and was back while it flew`, Pf);
}

console.log('⑥ B-0248 unit 4 on THE SSH RUNG: its whole `cat` copy is the store writer\'s too — no main-thread write under the placed stall');
{
  const STALL6 = require(path.join(REPO, 'scripts/fixtures/fs-stall.cjs'));
  const STALL6_MS = 200;   // three stalled calls in the red (its mkdir, write, rename)
  const big6 = Buffer.concat([lawHead, turns(0, 30, 2000)]);
  const sshScene = async ({ release = false } = {}) => {
    const R = remote(big6, 6000);
    const { hm, dataDir, copy, meta } = lawScene(HMR, { transport: 'ssh', R, ssh: sshStand(R) });   // the process's writer, as ①
    if (release) hm._landCacheWhole = async (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', data); fs.renameSync(file + '.tmp', file); };
    const S = STALL6.install({ under: dataDir, ms: STALL6_MS });
    let r;
    try { r = await fetchR(hm); } finally { S.restore(); }
    const b = readBytes(copy), m = readMeta(meta);
    const st = S.calls.filter((c) => c.kind === 'write' && c.stalled);
    return { answer: answerOf(r, copy), same: !!b && b.equals(big6), metaSize: m && m.size, stalled: st.length, fns: [...new Set(st.map((c) => c.fn))] };
  };
  const F = await sshScene();
  ok(F.answer === 'the copy' && F.same && F.metaSize === big6.length && F.stalled === 0, `⑥ THE SSH RUNG under the placed stall (${STALL6_MS} ms in every main-thread write under the data folder): a whole \`cat\` of ${big6.length} bytes, NO main-thread write stalled, the copy whole on disk and its record after it`, F);
  const FX = await sshScene({ release: true });
  ok(FX.stalled > 0, `⑥ RED control (the release's whole write on that rung: mkdir + temp + rename on the loop): ${FX.stalled} main-thread writes stalled (${FX.fns.join(', ')}) (red)`, FX);
}

console.log('⑦ B-0248 unit 4: THE RECORD ONLY AFTER ITS BYTES — a copy whose write FAILED leaves NO record (both rungs)');
{
  // the copy's write fails on the stand-in thread (EIO) at a FIRST fetch. The dial rung's ECACHEWRITE is degraded to the ssh rung
  // (here it finds nothing and there is no copy to serve ⇒ null — the NOTE of ③); the ssh rung's own throws out of the fetch.
  const R0 = Buffer.concat([lawHead, turns(0, 4, 300)]);
  const scene = async ({ transport, swallow = false }) => {
    const { S, W } = standWriter();
    try {
      const R = remote(R0, 7000);
      const { hm, copy, meta, base } = lawScene(HMR, { transport, R, writer: W, ssh: sshStand(R, () => transport === 'ssh') });
      const said = [], whole = hm._landCacheWhole;
      hm._landCacheWhole = async function (...a) { try { return await whole.apply(this, a); } catch (e) { said.push(String(e && e.code)); if (!swallow) throw e; } };   // the RED: the failure swallowed
      S.failOn(base, true);
      const r = await fetchR(hm);
      return { said, answer: answerOf(r, copy), copy: fs.existsSync(copy), record: fs.existsSync(meta), rows: rowsFor(W, [copy, meta]) };
    } finally { W.stop(); }
  };
  for (const transport of ['dial', 'ssh']) {
    const G = await scene({ transport });
    const want = transport === 'ssh' ? 'ECACHEWRITE' : 'null';
    ok(G.said.includes('ECACHEWRITE') && G.answer === want && !G.copy && !G.record && G.rows.length === 0, `⑦ THE RECORD ONLY AFTER ITS BYTES (${transport} rung): the copy's write failed (ECACHEWRITE), the fetch answers ${want}, and NO record exists`, G);
    const GX = await scene({ transport, swallow: true });
    ok(GX.said.includes('ECACHEWRITE') && GX.record, `⑦ RED control (${transport} rung, the failure swallowed): a record was written for a copy that is not on disk (red)`, GX);
  }
}

console.log('⑧ B-0248 unit 4: a copy ABOVE PIECE_BYTES (4 MB) goes by reference in PIECES, verifyByRef on — byte-equal on disk');
{
  const big8 = Buffer.concat([lawHead, turns(0, 4400, 2000)]);
  const W = SW.create({ log: quiet, verifyByRef: true });
  let dataDir8 = null;
  try {
    const sc = lawScene(HMR, { R: remote(big8, 8000), writer: W });
    dataDir8 = sc.dataDir;
    const r = await fetchR(sc.hm);
    const b = readBytes(sc.copy), m = readMeta(sc.meta);
    const H = { bytes: big8.length, pieces: Math.ceil(big8.length / SW.PIECE_BYTES), answer: answerOf(r, sc.copy), same: !!b && b.equals(big8), metaSize: m && m.size, rows: rowsFor(W, [sc.copy, sc.meta]) };
    ok(big8.length > 2 * SW.PIECE_BYTES && H.answer === 'the copy' && H.same && H.metaSize === big8.length && H.rows.length === 0, `⑧ THE PIECES ROAD: a ${(big8.length / 1048576).toFixed(1)} MB whole fetch (${H.pieces} pieces of ${SW.PIECE_BYTES / 1048576} MB, the handed buffer's sum checked) lands byte-equal with its record, the writer keeping no row (no red control: the byte-equal copy is the verdict)`, H);
  } finally { W.stop(); if (dataDir8) { try { fs.rmSync(dataDir8, { recursive: true, force: true }); } catch { } } }   // ~19 MB on the scratch folder's tmpfs: gone at once
}

console.log('⑨ B-574d (主开发 r15452): A DELTA is written off the loop too — a stop in its middle, and a copy that moved under it');
{
  // THE ROADS (src/hosts.js _fetchRemoteByFindOnce, the slab rung): fetch 1 — WHOLE, R1 and its EXACT record; fetch 2 — the remote grown
  // (R2): its delta (_appendDeltaAt). (a) no main-thread write under the data folder (the placed stall's own list of calls). (b) LAW D FOR
  // A DELTA, past a CAP of 6 KB: THE STOP is placed inside the delta's first write (half of it on disk, then the write ends in an error
  // and the ssh rung finds nothing: what a hub that ended there leaves); fetch 3 — the remote grown on (R3) — heals and grows the slot,
  // the heal's own stamp off the loop too. (c) under the cap, another file takes the copy's place while the delta is written.
  const STALL9 = require(path.join(REPO, 'scripts/fixtures/fs-stall.cjs'));
  const R1 = Buffer.concat([lawHead, turns(0, 1, 200)]);
  const R2 = Buffer.concat([R1, turns(1, 4, 1000)]);
  const R3 = Buffer.concat([R2, turns(5, 1, 1000)]);
  const CAP = 6 * 1024;
  // `act` meets the handle the delta is written through (an 'r+' open of the copy), as the product opened it
  const atDelta = (copy, act) => { const P = fs.promises, open = P.open; P.open = async function (f, flags, ...a) { const fh = await open.call(P, f, flags, ...a); if (f === copy && flags === 'r+') act(fh); return fh; }; return () => { P.open = open; }; };
  // the release's own delta: opened, measured and written in one turn of the loop
  const releaseDelta = (file, offset, buf) => { const fd = fs.openSync(file, 'r+'); try { if (fs.fstatSync(fd).size !== offset) return false; fs.writeSync(fd, buf, 0, buf.length, offset); return true; } finally { fs.closeSync(fd); } };
  // `act` gets the handle, the copy's path and `x`: `x.before` = the record ON DISK as it reads it (before its first byte), `x.steps` =
  // the lengths asked of the handle, `x.die()` = the ssh rung answers nothing more (a hub that ended there asks nothing either)
  const recordAt = (copy) => { const m = readMeta(copy + '.meta'); return m && { size: m.size, exact: m.sizeExact === true, landing: !!m.landing }; };
  // the handle's own lengths, step by step, and the record on the disk at the first
  const watchSteps = (fh, copy, x) => { const w = fh.write; fh.write = async (buf, off, len, pos) => { if (!x.steps.length) x.before = recordAt(copy); x.steps.push(len); return w.call(fh, buf, off, len, pos); }; };
  const scene = async ({ HM = HMR, transport = 'dial', grown = R2, setup = () => { }, delta = null, opts = undefined, next = false }) => {
    const W = SW.create({ log: quiet });
    try {
      const R = remote(R1, 9000), reads = [];
      let sshUp = transport === 'ssh', dead = false, marks = 0;
      const stand = sshStand(R, () => sshUp), x = { before: null, steps: [], die: () => { dead = transport === 'ssh'; } };
      const { hm, dataDir, copy, meta } = lawScene(HM, { transport, R, writer: W, ssh: async (h, cmd) => { if (dead) throw new Error('the hub ended here'); return stand(h, cmd); } });
      if (transport === 'dial') { const plane = hm.deviceBounded; hm.deviceBounded = async () => { const d = await plane(), rr = d.fsReadRange; return { ...d, fsReadRange: async (p, off, len) => { reads.push([off, len]); return rr(p, off, len); } }; }; }
      const f1 = await fetchR(hm), first = readMeta(meta);
      const mark = hm._landCacheNotExact; hm._landCacheNotExact = async function (...a) { marks++; return mark.apply(this, a); };
      setup(hm, copy);
      R.bytes = grown; R.mtimeS = 9001; reads.length = 0;
      const writes = async (f) => { const S = STALL9.install({ under: dataDir, ms: 5 }); try { return [await f(), S.calls.filter((c) => c.kind === 'write').map((c) => c.fn)]; } finally { S.restore(); } };
      const undo = delta ? atDelta(copy, (fh) => delta(fh, copy, x)) : () => { };
      let f2, w2; try { [f2, w2] = await writes(() => fetchR(hm, opts)); } finally { undo(); }
      const b2 = readBytes(copy), m2 = readMeta(meta);
      const out = { f1: answerOf(f1, copy), firstExact: !!first && first.sizeExact === true && first.size === R1.length, f2: answerOf(f2, copy), writes: w2, reads: reads.slice(), marks, before: x.before, steps: x.steps, size: b2 && b2.length, same: !!b2 && b2.equals(grown), record: m2 && m2.size, exact: !!m2 && m2.sizeExact === true };
      if (!next) return out;
      R.bytes = R3; R.mtimeS = 9002; sshUp = true; dead = false;
      const [f3, w3] = await writes(() => fetchR(hm, opts));
      const b3 = readBytes(copy), m3 = readMeta(meta);
      return { ...out, f3: answerOf(f3, copy), tooLarge: !!f3.e && /too large/.test(String(f3.e.message)), writes3: w3, same3: !!b3 && b3.equals(R3), record3: m3 && m3.size, exact3: !!m3 && m3.sizeExact === true, healed: !!m3 && typeof m3.healedStampAt === 'number' };
    } finally { W.stop(); }
  };
  // a delta is read from the seam on (src/hosts.js _sameAtSeam: the copy's own last bytes over again) and written from the copy's end on. This copy is
  // shorter than the seam, so that read is the whole file: that a delta was written is told by the steps and by the one record
  const SEAM = Number(/^const SEAM_BYTES = (\d+);/m.exec(fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8'))[1]), from9 = R1.length - Math.min(SEAM, R1.length);
  const DELTA = [from9, R2.length - from9], GREW = R2.length - R1.length;
  const A9 = await scene({});
  ok(A9.f1 === 'the copy' && A9.firstExact && A9.f2 === 'the copy' && A9.same && A9.record === R2.length && A9.exact && A9.writes.length === 0 && A9.marks === 0 && JSON.stringify(A9.reads) === JSON.stringify([DELTA]), `⑨ (a) A DELTA of ${GREW} bytes: read from the seam on (${DELTA[0]}), written behind the copy with NO main-thread write under the data folder, the copy byte-equal and its record after it (far under the cap: one record written, no mark before it)`, A9);
  const A9X = await scene({ setup: (hm) => { hm._appendDeltaAt = releaseDelta; } });
  ok(A9X.same && ['openSync', 'writeSync', 'closeSync'].every((f) => A9X.writes.includes(f)), `⑨ RED control (a) (the release's delta): the same copy, by ${A9X.writes.join(', ')} on the loop (red)`, A9X);

  // (b) THE STOP: half of the delta on disk, nothing after it — and the record as the disk held it BEFORE that half was written
  const stopHalf = (fh, copy, x) => { const w = fh.write; fh.write = async (buf, off, len, pos) => { x.before = recordAt(copy); await w.call(fh, buf, off, len >> 1, pos); x.die(); throw Object.assign(new Error('stopped'), { code: 'ESTOP' }); }; };
  const HALF = R1.length + ((R2.length - R1.length) >> 1);
  const sizes9 = R2.length <= CAP && R3.length > CAP && R2.length > CAP / 2 && R3.length - HALF <= CAP;
  const B9 = await scene({ delta: stopHalf, opts: { maxBytes: CAP }, next: true });
  ok(sizes9 && B9.firstExact && B9.size === HALF && B9.record === R1.length && !B9.exact && B9.marks === 1, `⑨ (b) LAW D FOR A DELTA, at the stop: ${HALF} bytes on disk beside a record of ${R1.length} that no longer claims an exact size (the remote past half the cap)`, { sizes9, R1: R1.length, R2: R2.length, R3: R3.length, CAP, B9 });
  ok(B9.before && B9.before.size === R1.length && !B9.before.exact, '⑨ (b) THE ORDER, read on the disk inside the write itself: the record had lost its exact claim before the delta\'s first byte', B9.before);
  ok(B9.f3 === 'the copy' && B9.same3 && B9.record3 === R3.length && B9.exact3 && B9.healed && B9.writes3.length === 0, '⑨ (b) …the next poll, the remote past the cap by then: the half is checked against the machine\'s own bytes, stamped, and the rest grows it — byte-equal, its record exact, NO main-thread write (the heal\'s stamp included)', B9);
  const B9X = await scene({ delta: stopHalf, opts: { maxBytes: CAP }, next: true, setup: (hm) => { hm._landCacheNotExact = async () => null; } });
  ok(B9X.size === HALF && B9X.exact && B9X.before && B9X.before.exact && B9X.tooLarge, `⑨ RED control (b) (no mark before the delta): the exact record of ${R1.length} stands beside ${HALF} bytes, and the same poll ends «${String(B9X.f3).slice(0, 60)}» (red)`, B9X);
  const B9S = await scene({ transport: 'ssh', delta: stopHalf, opts: { maxBytes: CAP }, next: true });
  ok(B9S.f1 === 'the copy' && B9S.f2 === 'the hub ended here' && B9S.marks === 1 && B9S.before && !B9S.before.exact && B9S.size === HALF && B9S.record === R1.length && !B9S.exact && B9S.f3 === 'the copy' && B9S.same3 && B9S.record3 === R3.length && B9S.exact3 && B9S.healed, '⑨ (b) THE SSH RUNG ALONE (its own delta, its own mark): the same stop, the same record on the disk before the first byte — and the next poll heals and grows the slot over ssh, byte-equal', B9S);
  const B9SX = await scene({ transport: 'ssh', delta: stopHalf, opts: { maxBytes: CAP }, next: true, setup: (hm) => { const real = hm._appendDeltaAt; hm._appendDeltaAt = function (f, off, buf) { return real.call(this, f, off, buf); }; } });
  ok(B9SX.marks === 0 && B9SX.size === HALF && B9SX.exact && B9SX.tooLarge, `⑨ RED control (b) (the ssh rung's delta without its own step before the bytes): the exact record stands, the same poll ends «${String(B9SX.f3).slice(0, 60)}» (red)`, B9SX);
  // the red copies of src/hosts.js, one named edit each
  const HSRC9 = fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8'), COPY9 = mutantCopies('remote-copy-heal', REPO);
  const red9 = (name, from, to) => COPY9.load('src/hosts.js', anchored(HSRC9, from, to, name), name).HostManager;
  const OLDHEAL = red9('heal-on-the-loop', '        await this._landCacheMeta(metaPath, JSON.stringify(meta), id);   // B-574d: through the store writer, answered once on disk (it was a write on the loop)\n', '        fs.writeFileSync(metaPath, JSON.stringify(meta));\n');
  const B9H = await scene({ HM: OLDHEAL, delta: stopHalf, opts: { maxBytes: CAP }, next: true });
  ok(B9H.same3 && B9H.writes3.includes('writeFileSync'), `⑨ RED control (b) (a copy whose heal stamps at the call): the same slot healed, by ${B9H.writes3.join(', ') || 'nothing'} on the loop (red)`, B9H);

  // (c) THE COPY MOVED UNDER THE WRITE: another file (one foreign record) takes the copy's name once the delta's bytes are written
  const FOREIGN = Buffer.concat([lawHead, turns(90, 1, 50)]);
  const swapFor = (bytes) => (fh, copy) => { const w = fh.write; fh.write = async (buf, off, len, pos) => { const r = await w.call(fh, buf, off, len, pos); fs.writeFileSync(copy + '.other', bytes); fs.renameSync(copy + '.other', copy); return r; }; };
  const swap = swapFor(FOREIGN);
  const C9 = await scene({ delta: swap });
  ok(C9.f2 === 'the copy' && C9.same && C9.record === R2.length && JSON.stringify(C9.reads) === JSON.stringify([DELTA, [0, R2.length]]), '⑨ (c) A COPY MOVED WHILE ITS DELTA WAS WRITTEN: the slot does not end where the delta ended — no landing, the whole file read again, byte-equal', C9);
  const C9X = await scene({ delta: swap, setup: (hm) => { const real = hm._appendDeltaAt; hm._appendDeltaAt = async function (...a) { await real.apply(this, a); return true; }; } });
  ok(C9X.size === FOREIGN.length && C9X.record === R2.length && !C9X.same, `⑨ RED control (c) (the size asked before the write alone, as when both were one turn): ${C9X.size} foreign bytes stand under a record of ${C9X.record} (red)`, C9X);
  // …and by a file of the SAME length: the path's own number is asked in the same stat (r15482)
  const TWIN = Buffer.from(R2); TWIN.fill('z', R1.length + 200, R1.length + 260);
  const C9T = await scene({ delta: swapFor(TWIN) });
  ok(C9T.f2 === 'the copy' && C9T.same && C9T.record === R2.length && JSON.stringify(C9T.reads) === JSON.stringify([DELTA, [0, R2.length]]), `⑨ (c) …BY A FILE OF THE SAME LENGTH (${TWIN.length} bytes): another file by its number — the whole file read again, byte-equal`, C9T);
  const C9TX = await scene({ HM: red9('the-size-alone', ' && at.ino === held.ino', ''), delta: swapFor(TWIN) });
  ok(C9TX.size === R2.length && C9TX.record === R2.length && C9TX.exact && !C9TX.same, `⑨ RED control (c) (a copy that asks the size alone): ${C9TX.size} bytes of another file stand under an exact record of ${C9TX.record} (red)`, C9TX);
  // …and INSIDE THE MARK's WAIT: the copy is cut short while the record's mark lands (one more turn than before) — the size is asked again
  const cutInMark = (hm, copy) => { const m = hm._landCacheNotExact; let cut = false; hm._landCacheNotExact = async function (...a) { const r = await m.apply(this, a); if (!cut) { cut = true; fs.truncateSync(copy, R1.length >> 1); } return r; }; };
  const C9M = await scene({ delta: watchSteps, setup: cutInMark, opts: { maxBytes: CAP } });
  ok(C9M.f2 === 'the copy' && C9M.steps.length === 0 && C9M.same && C9M.record === R2.length && JSON.stringify(C9M.reads) === JSON.stringify([DELTA, [0, R2.length]]), '⑨ (c) A COPY CUT SHORT WHILE THE MARK LANDED: the size is asked again after it, not one byte of the delta is written, the whole file read again, byte-equal', C9M);
  const C9MX = await scene({ HM: red9('asked-once', 'if (before) { await before(); if (!(await atOffset())) return false; }', 'if (before) await before();'), delta: watchSteps, setup: cutInMark, opts: { maxBytes: CAP } });
  ok(C9MX.steps.length === 1 && C9MX.size === R2.length && C9MX.exact && !C9MX.same, `⑨ RED control (c) (a copy that does not ask again): the delta is written past the cut's end — ${C9MX.size} bytes with a hole under an exact record (red)`, C9MX);

  // (e) A DELTA OF MORE THAN ONE STEP (4 MB): byte for byte, as ⑧ for a whole copy — and marked whatever the copy's size (its write has
  // turns of its own in the middle), though the copy is far under half the cap (64 MB)
  const LONG = Buffer.concat([R1, turns(1, 4400, 2000)]), STEP = 4 * 1024 * 1024, long = LONG.length - R1.length;
  const E9 = await scene({ grown: LONG, delta: watchSteps });
  ok(long > 2 * STEP && E9.f2 === 'the copy' && JSON.stringify(E9.steps) === JSON.stringify([STEP, STEP, long - 2 * STEP]) && E9.same && E9.record === LONG.length && E9.exact && E9.reads.length === 1, `⑨ (e) A DELTA OF ${(long / 1048576).toFixed(1)} MB in ${E9.steps.length} steps: byte-equal, its record exact`, E9);
  ok(E9.marks === 1 && E9.before && E9.before.size === R1.length && !E9.before.exact, '⑨ (e) …its record had lost its exact claim before the first step, under half the cap too', E9.before);
  const E9X = await scene({ HM: red9('long-delta-unmarked', '(size > maxBytes / 2 || len > DELTA_STEP)', '(size > maxBytes / 2)'), grown: LONG, delta: watchSteps });
  ok(E9X.marks === 0 && E9X.before && E9X.before.exact, `⑨ RED control (e) (a copy that asks the size alone): the first of ${E9X.steps.length} steps was written under an exact record of ${R1.length} (red)`, E9X.before);
  // (f) A SHORT WRITE: the handle takes half of what it was asked — the rest is asked again at its own place
  const shortOnce = (fh, copy, x) => { const w = fh.write; fh.write = async (buf, off, len, pos) => { x.steps.push(len); return w.call(fh, buf, off, x.steps.length === 1 ? len >> 1 : len, pos); }; };
  const F9 = await scene({ delta: shortOnce });
  ok(JSON.stringify(F9.steps) === JSON.stringify([GREW, GREW - (GREW >> 1)]) && F9.same && F9.exact && JSON.stringify(F9.reads) === JSON.stringify([DELTA]), `⑨ (f) A SHORT WRITE (${GREW >> 1} of ${GREW} bytes): the rest is written behind it, byte-equal, nothing read twice`, F9);
  const F9X = await scene({ HM: red9('short-write-believed', 'throw new Error(`short cache write at ${offset + off}`);\n        off += n;', 'throw new Error(`short cache write at ${offset + off}`);\n        off += Math.min(DELTA_STEP, buf.length - off);'), delta: shortOnce });
  ok(F9X.steps.length === 1 && JSON.stringify(F9X.reads) === JSON.stringify([DELTA, [0, R2.length]]), `⑨ RED control (f) (a copy that believes the write whole): the copy ends short and the whole file is read again (red)`, F9X);

  // (d) A RECORD THAT NAMES A LANDING THE OLD COPY OUTLIVED (r11050: a whole landing of another file that stopped after its mark): the
  // old file is back at the path and has grown, and its delta is stopped in the middle; then the other file is at the path again
  const OTHER = Buffer.concat([lawHead, turns(50, 6, 1000)]);
  // `rungs`: in the poll that is stopped the slab rung resolves that record and then FAILS at its read, so the ssh rung (its probe names the
  // same file by its number) writes the delta — the record on the disk still names the landing, and that rung owes the mark (r15482)
  const outlived = async ({ noMark = false, rungs = false, HM = HMR, noSeam = false } = {}) => {
    const W = SW.create({ log: quiet });
    try {
      const R = remote(R1, 9100); let ino = '5001', fail = false, up = false, dead = false, marks = 0;
      const stand = sshStand(R, () => up), x = { before: null, steps: [], die: () => { dead = rungs; } };
      const ssh = async (h, cmd) => { if (dead) throw new Error('the hub ended here'); const a = await stand(h, cmd); return up && cmd.includes("stat -c '%s %Y'") ? Buffer.concat([a, Buffer.from(`${ino} -1 ${R.mtimeS}\n`)]) : a; };
      const { hm, copy, meta } = lawScene(HM, { R, writer: W, ssh });
      if (noSeam) hm._sameAtSeam = () => true;   // beside a control's own edit: the seam would see the other file as well (row B-1309)
      const plane = hm.deviceBounded; hm.deviceBounded = async () => { const d = await plane(), rr = d.fsReadRange; return { ...d, fsStat: async () => { const s = await d.fsStat(); return { stat: { ...s.stat, ino } }; }, fsReadRange: async (...a) => { if (fail) throw new Error('the range was not read'); return rr(...a); } }; };
      const f1 = await fetchR(hm), first = readMeta(meta), st = fs.statSync(copy, { bigint: true });
      const { sizeExact, ...kept } = first;
      fs.writeFileSync(meta, JSON.stringify({ ...kept, landing: { ino: '5002', size: OTHER.length, copyIno: String(st.ino), copySize: Number(st.size), copyBorn: String(st.birthtimeNs) } }));
      const mark = hm._landCacheNotExact; hm._landCacheNotExact = async function (...a) { marks++; return noMark ? null : mark.apply(this, a); };
      R.bytes = R2; R.mtimeS = 9101; fail = up = rungs;
      const undo = atDelta(copy, (fh) => stopHalf(fh, copy, x)); let f2; try { f2 = await fetchR(hm); } finally { undo(); }
      const size = (readBytes(copy) || '').length, named = !!(readMeta(meta) || {}).landing, marked = marks;
      R.bytes = Buffer.concat([OTHER, turns(56, 1, 100)]); R.mtimeS = 9102; ino = '5002'; fail = up = dead = false;
      const f3 = await fetchR(hm), b = readBytes(copy);
      return { f1: answerOf(f1, copy), ino: first && first.ino, exact: sizeExact === true, f2: answerOf(f2, copy), marked, before: x.before, size, named, f3: answerOf(f3, copy), same: !!b && b.equals(R.bytes), length: b && b.length, want: R.bytes.length };
    } finally { W.stop(); }
  };
  const D9 = await outlived();
  ok(D9.f1 === 'the copy' && D9.ino === '5001' && D9.exact && D9.before && !D9.before.landing && D9.size === HALF && !D9.named && D9.f3 === 'the copy' && D9.same, `⑨ (d) A LANDING THE OLD COPY OUTLIVED: its record names no landing any more before a delta grows the old copy — stopped at ${D9.size} bytes, the other file at the path is read WHOLE, byte-equal`, D9);
  const D9X = await outlived({ noMark: true, noSeam: true });
  ok(D9X.size === HALF && D9X.named && D9X.length === D9X.want && !D9X.same, `⑨ RED control (d) (the landing still named): the grown copy is taken for the other file and that file's tail is written behind it — ${D9X.length} bytes, not the machine's (red)`, D9X);
  const D9R = await outlived({ rungs: true });
  ok(D9R.f2 === 'the hub ended here' && D9R.marked === 1 && D9R.before && !D9R.before.landing && D9R.size === HALF && !D9R.named && D9R.f3 === 'the copy' && D9R.same, `⑨ (d) ACROSS THE TWO RUNGS: the slab rung resolved the record and then failed — the ssh rung's delta still takes the landing's name off the disk first; stopped at ${D9R.size} bytes, the other file is read WHOLE, byte-equal`, D9R);
  const D9RX = await outlived({ rungs: true, noSeam: true, HM: red9('landing-by-the-rung', 'landingNamed = landingNamed || !!(meta && meta.landing);', 'landingNamed = !!(meta && meta.landing);') });
  ok(D9RX.marked === 0 && D9RX.before && D9RX.before.landing && D9RX.size === HALF && D9RX.named && D9RX.length === D9RX.want && !D9RX.same, `⑨ RED control (d) (a copy whose second rung asks the record the first one resolved): no mark, the landing still named on the disk — ${D9RX.length} bytes, not the machine's (red)`, D9RX);
}

report();
