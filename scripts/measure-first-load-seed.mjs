#!/usr/bin/env node
// E8 (b) (lane bl-chat-a, 主开发 r12261 (3): «the share that ends unseeded is measured with stand-in transcripts on the kit, by a named
// run you ask me for»; r12326 (2): the same file opened again and again, and a density axis) — A MEASURING SCRIPT: it PRINTS TABLES and
// judges nothing. No ci.mjs row and no tier (test-architecture §43 counts scripts/test-*.mjs; this is a measure-*.mjs like the others
// beside it). THE ATTACH's SEED AT THE FIRST LOAD's TWO BOUNDS (today's 32 MiB; the held setting history.smallFirstLoad's 4 MiB, wired
// as the hub wires it, with history.rangeCards on), on stand-in transcripts (typed prompts and replies, a tool call and its result now
// and then) written FRESH — a file of their own, so no pass is held and no seed state is kept for it. Each open loads its resident
// through the store's own road (SessionMessages, src/session-store.js) and asks the attach's own seed as the attach asks it
// (src/transcript-service.js attachSeed: its wait of SEED_BOUND_MS, the real transcript worker's pass). THE CELLS (--cells=…, no
// argument: repeat,density — the kit runs a measure with none):
//  · repeat (r12326 (2)(a)): ONE file at 33 and at 64 MiB under each bound, opened eight times in a row in this one process, each open
//    after the walk the one before started has ENDED — one life of the worker's held passes: what a person meets opening the same
//    conversation again before the hub restarts. Per open: seeded or why not, and its wait.
//  · density (r12326 (2)(b)): the first open (and the walk's own rate: the file's bytes over the time from the ask to the walk's end —
//    the line index's build and the pass over every whole line) at the present density and at three thinner ones, each with records
//    twice as large as the one before (the same file sizes, half as many records a MiB).
//  · first: the table of 12-15 (the first open, then a second at once during its walk), present density only.
//  · restart (主开发 r12347 / r12356, D4: the root's road, an open after a restart from the kept state): with the held setting on and the
//    ROOT built (the small first load only where a seed is at hand, decided at the warm for the opener's prefix; an open whose seed did
//    not come turned back), one file at 16, 33 and 64 MiB is opened as the attach opens it (its walk started, the warm told its prefix and
//    that it is shown, the seed asked, the open answered): a cold open, a second in the same life, then THE RESTART — the kept states
//    written land on disk, the transcript pool is closed and built again (every pass it held gone), the kept states' index is read again
//    from disk — then an open with the file as it stood, and opens after the file grew by 2, 6 and 14 MiB. Per open: the bound it took
//    (4 or 32 MiB), seeded or why not, its wait, whether it was turned back. One process: a state written in it is its own life's (a
//    state whose file has no birth time is served in its writer's life only, src/kept-seed.js r10619 (3)) — said, never hidden.
// A resident that starts at the file's first byte needs no seed (said «whole»). Each run waits for its walk to end before the next
// starts (no walk queued behind another). VS_NO_REAL_CLI=1; HOME, the kept seed states and every file in its own scratch folder under
// os.tmpdir(), removed at exit (one stand-in file at a time); it reads only the files it makes. Run it ALONE on an idle machine: its
// times are that machine's, said in the header.
// Run: node scripts/measure-first-load-seed.mjs [--cells=restart|repeat,density|first] [--sizes=8,16,33,64] [--runs=5] [--opens=8]   (no argument: restart)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, dflt) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : dflt; };
const CELLS = String(arg('cells', 'restart')).split(',').map((s) => s.trim()).filter(Boolean);   // r12347 / r12356 (D4): the restart cell is the run's own; repeat, density and first stay asked by name
const SIZES = String(arg('sizes', '8,16,33,64')).split(',').map(Number).filter((n) => n > 0);
const REPEAT_SIZES = [33, 64];
const RUNS = Math.max(1, Number(arg('runs', '5')) || 5);
const OPENS = Math.max(2, Number(arg('opens', '8')) || 8);
const SCALES = [1, 2, 4, 8];   // the density axis: each record this many times as large as the present stand-in's (half the records a MiB each step)
process.env.VS_NO_REAL_CLI = '1';
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-measure-first-load-'));
process.env.HOME = HOME;   // before any module of the tree is read: the transcript's path is under this HOME
const bye = () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch { } };
process.on('exit', bye);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { bye(); process.exit(130); });

const require = createRequire(import.meta.url);
const SS = require(path.join(REPO, 'src/session-store.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const TS = require(path.join(REPO, 'src/transcript-service.js'));
const KS = require(path.join(REPO, 'src/kept-seed.js'));
const KEPT = path.join(HOME, 'kept-seeds');
fs.mkdirSync(KEPT, { recursive: true });
KS._setDirForTest(KEPT);   // the seed states this run keeps stay in its scratch folder (never the checkout's data/)
const ON = (k) => (k === 'history.smallFirstLoad' || k === 'history.rangeCards' ? true : undefined);
const BOUNDS = [{ name: `${CX.JSONL_TAIL_BYTES / 1048576} MiB (today)`, setting: () => undefined }, { name: `${CX.SMALL_TAIL_BYTES / 1048576} MiB (the held setting on)`, setting: ON }];

const CWD = path.join(HOME, 'work');
fs.mkdirSync(CWD, { recursive: true });
const T0 = Date.UTC(2026, 11, 14, 6);
const ts = (n) => new Date(T0 + n * 1000).toISOString();
let tag = 0;
const uuidOf = (t, i) => `e8b00000-0000-4000-${t}-${String(i).padStart(12, '0')}`;

/** one conversation's file of `mib` MiB: turns of a typed prompt and its reply; every fifth turn a tool call and its result — each
 *  record's text `scale` times the present stand-in's (the density axis) */
function writeFile(sid, mib, scale = 1) {
  const fp = SS.knownPathOf(sid, CWD);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  const fd = fs.openSync(fp, 'w');
  const ask = 'x'.repeat(200 * scale), long = 'x'.repeat(900 * scale);
  let bytes = 0, n = 0, records = 0;
  const put = (rec) => { const line = JSON.stringify(rec) + '\n'; fs.writeSync(fd, line); bytes += Buffer.byteLength(line); records++; };
  while (bytes < mib * 1048576) {
    const i = n++;
    put({ type: 'user', uuid: uuidOf('8001', i), timestamp: ts(4 * i), sessionId: sid, message: { role: 'user', content: `turn ${i}: ${ask}` } });
    if (i % 5 === 4) {
      put({ type: 'assistant', uuid: uuidOf('8003', i), timestamp: ts(4 * i + 1), sessionId: sid, message: { id: `msg_c${i}`, role: 'assistant', content: [{ type: 'tool_use', id: `toolu_m${i}`, name: 'Bash', input: { command: `echo ${i}` } }] } });
      put({ type: 'user', uuid: uuidOf('8004', i), timestamp: ts(4 * i + 2), sessionId: sid, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_m${i}`, content: long }] } });
    }
    put({ type: 'assistant', uuid: uuidOf('8002', i), timestamp: ts(4 * i + 3), sessionId: sid, message: { id: `msg_m${i}`, role: 'assistant', content: [{ type: 'text', text: `reply ${i}: ${long}` }] } });
  }
  fs.closeSync(fd);
  const size = fs.statSync(fp).size;
  return { fp, size, turns: n, records, perMiB: records / (size / 1048576) };
}

/** the attach's seed, asked as src/ws-handler.js asks it → { why, ms } */
async function askSeed(sid, fp, stamp) {
  const t = performance.now();
  let a = null;
  try { a = await TS.attachSeed({ backend: 'claude', conv: sid, cwd: CWD, host: null, prefix: sid, seen: true, rangeOn: true, stamp, fp }); } catch (e) { a = { why: `threw: ${(e && e.message) || e}` }; }
  return { why: (a && a.why) || 'no answer', ms: performance.now() - t };
}
/** the walk the asks started, ended (at most 120 s) — the next open never queues behind it */
async function walkEnded(sid, fp) {
  const w = TS._walksForTest.WALKING.get(TS._walksForTest.walkKey(fp, sid, sid));
  if (!w || !w.done) return 'none';
  let t = null;
  const out = await Promise.race([w.done.then(() => 'ended', () => 'ended'), new Promise((res) => { t = setTimeout(() => res('still walking at 120 s'), 120000); })]);
  clearTimeout(t);
  return out;
}
/** ONE open: the resident through the store, the attach's seed, then (`thenAgain`) a second ask at once; then the walk's end → the facts */
async function openOnce(sid, file, { clear = false, thenAgain = false } = {}) {
  if (clear) SS.jsonlCacheClear();
  const sm = new SS.SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
  const stamp = SS.residentStartOf(sm.raw());
  if (!stamp || !(stamp.byte > 0)) return { why: 'whole', again: 'whole', from: 0, ms: NaN, walkMs: NaN, walk: 'none' };
  const t0 = performance.now();
  const a1 = await askSeed(sid, file.fp, stamp);
  const a2 = thenAgain ? await askSeed(sid, file.fp, stamp) : null;
  const walk = await walkEnded(sid, file.fp);
  const walkMs = a1.why === 'beyond-reach' ? NaN : performance.now() - t0;   // the ask's own time when the walk had ended inside it
  return { why: a1.why, again: a2 ? a2.why : null, from: stamp.byte / 1048576, ms: a1.ms, walkMs, walk };
}

const med = (xs) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const mx = (xs) => { const s = xs.filter(Number.isFinite); return s.length ? Math.max(...s) : NaN; };
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—');
const tally = (xs) => { const c = {}; for (const x of xs) c[x] = (c[x] || 0) + 1; return Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ') || '—'; };
const seededOf = (xs) => `${xs.filter((x) => x === 'seeded').length} of ${xs.length}`;
const notOf = (xs) => tally(xs.filter((x) => x !== 'seeded'));
const wire = (B) => CX.wireFirstLoad({ serverSetting: B.setting });
const drop = (file) => { try { fs.rmSync(file.fp, { force: true }); } catch { } };

console.log(`# the attach's seed at the first load's two bounds — ${os.cpus()[0] ? os.cpus()[0].model : 'a cpu'} ×${os.cpus().length}, node ${process.version}, load ${os.loadavg().map((x) => x.toFixed(2)).join(' ')}, ${new Date().toISOString()}`);
console.log(`# cells ${CELLS.join(', ')}; every file fresh (no pass held, no seed state kept at its first open)`);

if (CELLS.includes('first')) {
  console.log(`\n## first — ${RUNS} runs a cell: a first open after a start, then a second open at once (during its walk)`);
  console.log('| file | first load | resident from (median) | first open: seeded of runs | first open: why not | its wait, median / max | second open: seeded of runs | second open: why not | walk ended |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const mib of SIZES) for (const B of BOUNDS) {
    wire(B);
    const first = [], second = [], waits = [], froms = [], ends = [];
    let says = '';
    for (let r = 0; r < RUNS; r++) {
      const sid = uuidOf('a000', ++tag), file = writeFile(sid, mib);
      says = `${(file.size / 1048576).toFixed(1)} MiB, ${file.turns} turns`;
      const o = await openOnce(sid, file, { clear: true, thenAgain: true });
      first.push(o.why); second.push(o.again); froms.push(o.from); ends.push(o.walk); if (o.why !== 'whole') waits.push(o.ms);
      drop(file);
    }
    console.log(`| ${mib} MiB (${says}) | ${B.name} | byte ${f1(med(froms))} MiB | ${seededOf(first)} | ${notOf(first)} | ${f1(med(waits))} / ${f1(mx(waits))} ms | ${seededOf(second)} | ${notOf(second)} | ${tally(ends)} |`);
  }
}

if (CELLS.includes('repeat')) {
  console.log(`\n## repeat — one file a row, opened ${OPENS} times in a row in this process, each open after the walk the one before started has ended (one life of the worker's held passes); each cell: the open's answer and its wait`);
  console.log(`| file | first load | ${Array.from({ length: OPENS }, (_, i) => `open ${i + 1}`).join(' | ')} |`);
  console.log(`|---|---|${'---|'.repeat(OPENS)}`);
  for (const mib of REPEAT_SIZES) for (const B of BOUNDS) {
    wire(B);
    const sid = uuidOf('b000', ++tag), file = writeFile(sid, mib);
    const cells = [];
    for (let k = 0; k < OPENS; k++) {
      const o = await openOnce(sid, file, { clear: k === 0 });
      cells.push(o.why === 'whole' ? 'whole' : `${o.why} ${f1(o.ms)} ms${o.walk === 'still walking at 120 s' ? ' (walk still on at 120 s)' : ''}`);
    }
    console.log(`| ${mib} MiB (${(file.size / 1048576).toFixed(1)} MiB, ${file.turns} turns) | ${B.name} | ${cells.join(' | ')} |`);
    drop(file);
  }
}

if (CELLS.includes('density')) {
  console.log(`\n## density — the first open after a start, ${RUNS} runs a cell, at the present density and three thinner ones (records ×2 each step, the same file sizes); the walk's own rate: the file's bytes over the time from the ask to the walk's end (the line index built and every whole line passed)`);
  console.log('| records a MiB (×size) | file | first load | resident from (median) | first open: seeded of runs | first open: why not | its wait, median / max | the walk, median ms | the walk\'s rate, median MB/s |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const scale of SCALES) for (const mib of SIZES) for (const B of BOUNDS) {
    wire(B);
    const first = [], waits = [], froms = [], walks = [], rates = [];
    let says = '', perMiB = NaN;
    for (let r = 0; r < RUNS; r++) {
      const sid = uuidOf('c000', ++tag), file = writeFile(sid, mib, scale);
      says = `${(file.size / 1048576).toFixed(1)} MiB, ${file.turns} turns`; perMiB = file.perMiB;
      const o = await openOnce(sid, file, { clear: true });
      first.push(o.why); froms.push(o.from);
      if (o.why !== 'whole') { waits.push(o.ms); if (Number.isFinite(o.walkMs) && o.walk !== 'still walking at 120 s') { walks.push(o.walkMs); rates.push((file.size / 1e6) / (o.walkMs / 1000)); } }
      drop(file);
    }
    console.log(`| ${perMiB.toFixed(0)} (×${scale}) | ${mib} MiB (${says}) | ${B.name} | byte ${f1(med(froms))} MiB | ${seededOf(first)} | ${notOf(first)} | ${f1(med(waits))} / ${f1(mx(waits))} ms | ${f1(med(walks))} | ${f1(med(rates))} |`);
  }
}
if (CELLS.includes('restart')) {
  const RESTART_SIZES = [16, 33, 64], GROW = [2, 4, 8];   // the file grown by 2, then 4 more, then 8 more MiB: +2, +6, +14
  console.log(`\n## restart — the held setting on, the root's road: one file a row opened as the attach opens it; a cold open, a second in the same life, THE RESTART (kept states on disk, the pool closed and built again, the index read again), then opens as the file grows; each cell: the bound taken, the seed's answer and its wait, «turned back» where the answer read the open again under today's bound`);
  console.log('| file | open 1 (cold) | open 2 (same life) | kept states after open 2 | open 3 (after the restart) | open 4 (+2 MiB) | open 5 (+6 MiB) | open 6 (+14 MiB) |');
  console.log('|---|---|---|---|---|---|---|---|');
  CX.wireFirstLoad({ serverSetting: ON });
  /** append `mib` MiB of turns to a stand-in file, its numbering going on */
  const grow = (file, sid, mib) => {
    const fd = fs.openSync(file.fp, 'a'), long = 'x'.repeat(900), ask = 'x'.repeat(200);
    let bytes = 0;
    const put = (rec) => { const line = JSON.stringify(rec) + '\n'; fs.writeSync(fd, line); bytes += Buffer.byteLength(line); };
    while (bytes < mib * 1048576) {
      const i = file.turns++;
      put({ type: 'user', uuid: uuidOf('8001', i), timestamp: ts(4 * i), sessionId: sid, message: { role: 'user', content: `turn ${i}: ${ask}` } });
      put({ type: 'assistant', uuid: uuidOf('8002', i), timestamp: ts(4 * i + 3), sessionId: sid, message: { id: `msg_m${i}`, role: 'assistant', content: [{ type: 'text', text: `reply ${i}: ${long}` }] } });
    }
    fs.closeSync(fd);
  };
  /** ONE open as src/ws-handler.js makes it: its walk started (attachWalk), the warm told the prefix and that it is shown, the seed
   *  asked for the resident's stamp, the open answered (answerSmallOpen); then its walk's end → the cell's words */
  const attachOpen = async (sid, file) => {
    const prefix = 'r-live', args = { backend: 'claude', conv: sid, cwd: CWD, host: null, prefix, seen: true, rangeOn: true };
    SS.jsonlCacheClear();   // a cold open: its history let go
    try { await TS.attachWalk({ ...args, fp: file.fp }); } catch { }
    const sm = new SS.SessionMessages({ claudeSessionId: sid, cwd: CWD, buffer: '', backend: 'claude', mode: 'chat' });
    await sm.rawAsync({ prefix, seen: true });
    const small = sm.firstLoadSmall(), stamp = SS.residentStartOf(sm.raw());
    const t = performance.now();
    let ask = null; try { ask = await TS.attachSeed({ ...args, stamp }); } catch (e) { ask = { why: `threw: ${(e && e.message) || e}` }; }
    const ms = performance.now() - t, why = (ask && ask.seed) ? 'seeded' : (ask && ask.why) || 'no answer';
    const ans = await TS.answerSmallOpen({ sm, ask, args });
    const walkW = TS._walksForTest.WALKING.get(TS._walksForTest.walkKey(file.fp, prefix, sid));   // the attach's walk (its own key)
    if (walkW && walkW.done) await Promise.race([walkW.done.catch(() => { }), new Promise((r) => setTimeout(r, 60000))]);
    return `${small ? '4' : '32'} MiB ${!stamp || !(stamp.byte > 0) ? 'whole' : `${why} ${f1(ms)} ms`}${ans ? ' — turned back' : ''}`;
  };
  const keptNow = () => { try { const names = fs.readdirSync(KEPT).filter((n) => /^[0-9a-f]{64}$/.test(n)); return { n: names.length, bytes: names.reduce((x, n) => x + fs.statSync(path.join(KEPT, n)).size, 0) }; } catch { return { n: 0, bytes: 0 }; } };
  for (const mib of RESTART_SIZES) {
    const sid = uuidOf('d000', ++tag), file = writeFile(sid, mib);
    const cells = [];
    cells.push(await attachOpen(sid, file));
    cells.push(await attachOpen(sid, file));
    // the kept states written land on disk (the store writer is off the loop): waited for, bounded
    let kept = keptNow();
    for (let k = 0; k < 100 && kept.n === 0; k++) { await new Promise((r) => setTimeout(r, 100)); kept = keptNow(); }
    cells.push(`${kept.n} (${f1(kept.bytes / 1048576)} MiB)`);
    // THE RESTART: every pass the pool held is gone with it; the kept states' index read again from disk
    try { const pool = CX.transcriptPool(); if (pool && typeof pool.close === 'function') await pool.close(); } catch { }
    CX._setTranscriptPoolForTest(null);
    KS._setDirForTest(KEPT);
    TS._walksForTest.reset();
    cells.push(await attachOpen(sid, file));
    for (const g of GROW) { grow(file, sid, g); cells.push(await attachOpen(sid, file)); }
    console.log(`| ${mib} MiB (${(file.size / 1048576).toFixed(1)} MiB at the start) | ${cells.join(' | ')} |`);
    drop(file);
  }
}
CX.wireFirstLoad({});
console.log('\n# how read: «whole» — the resident starts at the file\'s first byte, no seed is needed; «seeded» — the attach\'s seed came inside');
console.log('# its wait, its older pages are the range\'s cards; any other word — the resident opens unseeded and its older pages are E1\'s slab.');
console.log(`# the seed counts of this process: ${JSON.stringify(TS._walksForTest.WALK_COUNT.seed)}`);
process.exit(0);
