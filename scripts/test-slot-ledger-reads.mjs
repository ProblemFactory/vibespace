#!/usr/bin/env node
// test-slot-ledger-reads — B-360d remainder (主开发 r1231 / r2850, lane chrome-157): THE SLOT LEDGER IS READ FROM MEMORY.
// The hub writes data/slot-transitions.jsonl through one SlotTransitions instance (src/accounts.js) and reads it through another
// (src/server/usage-pool-engine.js); the reader asked the file a synchronous stat at every call to learn of the writer's appends
// — ONE stat a stream record on a pooled conversation (measured on the test machine: on a share holding each ask 60 ms a
// 200-record turn held the loop 12 s). Now every instance of one FILE shares one state: a write of the hub lands in the kept rows
// in its own step, a read answers from memory, and a backstop look (off the loop, at most one out, no timer) catches a writer
// outside the hub. Each leg has its red copy (scripts/mutant-copy.mjs):
//   ① a record's reads make NO synchronous file call (red: a stat a call), and neither does a record (B-574d, 主开发 r15071 / r15081:
//      its line is queued for the store writer's thread; red: the release's folder and append on the loop)
//   ② THE MONEY LAW: a move the writer recorded is in the reader's NEXT read, nothing between (red: the write not landed in the kept
//      rows), whatever the storage does with its line: a write that failed keeps the move and writes it again, once (red: the release's
//      append drops it, and the next reading is filed on the member before); a whole read takes a queued line once (reds: twice, not at
//      all); a move after a torn line starts on its own (red: glued)
//   ③ a trim, whole and failed half-way, is read back as the files hold it (red: the trim that drops nothing); never while a line is
//      queued (red)
//   ④ THE BACKSTOP: an outside append is seen within the bound plus one look, never by a stat a call (red: no backstop); a look that
//      falls while the hub's own line is on its way judges nothing (red)
//   ⑤ the engine: a reading is filed on the member its request went out on — a move after the request (its `movedAt`), and the
//      next request on the new member — with 0 file asks a record (red: the engine and the writer on a ledger whose writes do not
//      land in the kept rows)
//   ⑥ the look off the loop: a look that never answers holds no read and starts no second look (red: a look a bound)
//   ⑦ two ledgers side by side never wake each other; two spellings of one path are one file (red: one state for the process)
//   ⑨ the backstop measures the live file in bytes before decoding (red: the size after decoding)
//   ⑩ the rows handed out are read-only, a write replaces them (red: handed out writable, written in place)
// Run: node scripts/test-slot-ledger-reads.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';
import { anchored, placedWriter as placed } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { markTimedOut } from './lib/timed-out.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const { ok, report } = checker();   // ok(cond, name, detail): the condition first, a boolean (scripts/lib/check.mjs)
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-slotledger-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
let dirN = 0; const dir = (tag) => { const d = path.join(ROOT, `${tag}-${++dirN}`); fs.mkdirSync(d, { recursive: true }); return d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ticks = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
const waitFor = async (cond, ms, what) => { const t = Date.now() + ms; while (!cond() && Date.now() < t) await sleep(5); return cond() ? true : markTimedOut(false, ms, what); };

const SRC = read('src/slot-transitions.js');
const M = mutantCopies('slotledger', REPO);
let copyN = 0;
const copyOf = (src = SRC, tag = 'same') => M.load('src/slot-transitions.js', src, `${tag}-${++copyN}`, src === SRC ? { same: true } : {});
// the line that hands a move's text to the file's queue: a copy that writes it on the loop, as the release did, is the red of ① and ②
const APPEND = "    try { st.q.append((st.clean ? '' : '\\n') + line, { keep: true, act: true, landed: ({ first, n, bytes }) => { if (first) this._landed(n, bytes); } }); st.clean = true; }";
const DAQ = require(path.join(REPO, 'src/device-audit.js'));
// each move's line is QUEUED (B-574d, 主开发 r15071 / r15081): what is queued for this folder's ledger is written first — a rewriter's own first step
const settle = (d) => { if (!DAQ.settleNow(d)) throw new Error('a line of this ledger is still owed'); };
// the files as a FRESH reader holds them (its own module: its own state), nothing queued
const fresh = (d) => { settle(d); return new (copyOf()).SlotTransitions({ dataDir: d }).all(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const SYNC = ['statSync', 'lstatSync', 'readFileSync', 'readdirSync', 'existsSync', 'openSync', 'fstatSync', 'accessSync', 'realpathSync', 'readlinkSync'];
const WRITES = ['mkdirSync', 'appendFileSync', 'writeFileSync', 'writeSync', 'renameSync'];
const syncCalls = (fn, names = SYNC) => { const orig = {}; let n = 0; for (const k of names) { orig[k] = fs[k]; fs[k] = function (...a) { n++; return orig[k].apply(this, a); }; } try { return { v: fn(), n }; } finally { for (const k of names) fs[k] = orig[k]; } };
const seamed = (mod, more = {}) => { const s = { T: 1e12, looks: 0, last: null, stall: false }; mod._ledgerTestSeam({ ...more, now: () => s.T, stat: (f) => { s.looks++; s.last = s.stall ? new Promise(() => { }) : fs.promises.stat(f); return s.last; } }); return s; };
const row = (sessionId, from, to, when) => ({ sessionId, poolId: 'p', from, to, at: when });
const fileOf = (d) => path.join(d, 'slot-transitions.jsonl');

console.log('① a record\'s reads make no synchronous file call, and neither does the record itself');
const askScene = (mod) => {
  seamed(mod);
  const D = dir('ask'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  const move = (i) => W.record(row('s1', i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', 1000 + i * 1000));
  for (let i = 0; i < 5; i++) move(i);
  R.all();   // the first read reads the file
  const { n } = syncCalls(() => { for (let i = 0; i < 200; i++) R.all(); });
  const w = syncCalls(() => { for (let i = 5; i < 55; i++) move(i); }, [...SYNC, ...WRITES]);
  return { n, writes: w.n, rows: R.all().length, eqFile: same(R.all(), fresh(D)) };
};
{
  const cure = askScene(copyOf());
  const red = askScene(copyOf(anchored(SRC, '    if (st.rows) { this._lookMaybe(); return st.rows; }', '    try { fs.statSync(this.file); } catch { }\n    if (st.rows) { this._lookMaybe(); return st.rows; }', 'a stat a call'), 'stat-a-call'));
  const redW = askScene(copyOf(anchored(SRC, APPEND, '    try { fs.mkdirSync(this.dataDir, { recursive: true }); fs.appendFileSync(this.file, line); }', 'the release\'s append on the loop'), 'release-append'));
  ok(cure.n === 0 && cure.rows === 55, `two hundred reads after the first make ${cure.n} synchronous file calls (the reader instance, the writer another)`, cure);
  ok(cure.writes === 0 && cure.eqFile, `fifty moves recorded make ${cure.writes} synchronous file calls (B-574d: each line is queued), and the file holds every one`, cure);
  ok(red.n === 200, `RED — the copy that stats at every read makes ${red.n}: the judge reads it red`, red);
  ok(redW.writes >= 100, `RED — the release's record (a folder made and an append, each move) makes ${redW.writes} over the same fifty`, redW);
}

console.log('② THE MONEY LAW: the writer\'s move is in the reader\'s next read, whatever the storage does with its line');
const moneyScene = (mod) => {
  seamed(mod);
  const D = dir('money'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); W.record(row(null, null, 'a', 1500));
  R.all();
  W.record(row('s1', 'a', 'b', 2000));   // a move
  const next = syncCalls(() => R.all());
  const moved = { n: next.n, last: next.v[next.v.length - 1], eqFile: same(next.v, fresh(D)) };
  // a write behind the newest (a caller's own `at`): the read's order, as a read of the file gives it
  W.record(row(null, 'a', 'c', 1700));
  const back = { eqFile: same(R.all(), fresh(D)) };
  return { moved, back };
};
/** A STORAGE THAT TAKES 25 BYTES OF A MOVE'S LINE, THEN FAILS (the release's own append on the loop fails the same way): what the reader
 *  answers meanwhile, and what the file holds once the storage takes lines again */
const refusedScene = (mod) => placed(async (P) => {
  seamed(mod);
  const D = dir('refused'), F = fileOf(D), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); P.step(F); R.all();
  const ap = fs.appendFileSync;
  fs.appendFileSync = function (f, data, ...x) { if (String(f) === F) { ap.call(this, f, String(data).slice(0, 25)); throw Object.assign(new Error('EIO'), { code: 'EIO' }); } return ap.call(this, f, data, ...x); };
  let got; try { got = W.record(row('s1', 'a', 'b', 2000)); } finally { fs.appendFileSync = ap; }
  const handed = P.of(F) ? { rank: P.of(F).rank, act: P.of(F).urgent === true } : null, n = P.asks;
  const tried = P.step(F, { land: 25, answer: false });
  const meanwhile = { row: !!got, on: R.slotAt('s1', 2500, { poolId: 'p' }).id, failed: W.failedFor('s1', 'p') };
  if (tried) await waitFor(() => P.asks > n, 5000, 'the file\'s end is read and the writer asked again');
  W.record(row('s1', 'b', 'c', 3000));
  const kept = R.all().map((r) => r.to).join();
  return { handed, meanwhile, kept, file: fresh(D).map((r) => r.to).join(), eqFile: same(R.all(), fresh(D)), lines: fs.readFileSync(F, 'utf8').split('\n').filter((l) => /"to":"b"/.test(l)).length };
});
/** A LINE ON DISK WHOSE ANSWER IS STILL ON ITS WAY, read by a reader with no rows kept; then one only queued */
const owedScene = (mod) => placed(async (P) => {
  seamed(mod);
  const D = dir('owed'), F = fileOf(D), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); P.step(F);
  W.record(row('s1', 'a', 'b', 2000)); const out = P.write(F);
  R._cache = null; const both = R.all().map((r) => r.to).join();      // on disk and queued: once
  W.record(row('s1', 'b', 'c', 3000));
  R._cache = null; const queued = R.all().map((r) => r.to).join();    // queued only: read all the same
  out.answer(true); P.step(F);
  R._cache = null;
  return { both, queued, after: R.all().map((r) => r.to).join(), owed: R._st.q.pending().length };
});
/** A LEDGER WITH NO FILE YET (B-54e3): read, then its first moves land: what the landing asks of the file on the loop */
const firstScene = (mod) => placed(async (P) => {
  seamed(mod);
  const D = dir('first'), F = fileOf(D), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  const none = R.all().length; let reads = 0; const rf = fs.readFileSync;
  fs.readFileSync = function (f, ...x) { if (String(f) === F) reads++; return rf.call(this, f, ...x); };
  try { W.record(row('s1', null, 'a', 1000)); P.step(F); W.record(row('s1', 'a', 'b', 2000)); P.step(F); } finally { fs.readFileSync = rf; }
  return { none, reads, lines: R._st.lines, owed: R._st.q.pending().length, eqFile: same(R.all(), fresh(D)) };
});
/** THE HELD LEDGER READS ITSELF AGAIN off the loop while one line stands on disk with its answer on its way and another is only queued */
const heldScene = (mod) => placed(async (P) => {
  seamed(mod, { rungs: [5] });
  const D = dir('held'), F = fileOf(D), W = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); P.step(F);
  W.record(row('s1', 'a', 'b', 2000)); const out = P.write(F); W.record(row('s1', 'b', 'c', 3000));
  const rf = fs.readFileSync; let held = null;
  fs.readFileSync = function (f, ...x) { if (String(f) === F) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return rf.call(this, f, ...x); };
  W._cache = null; try { W.all(); } catch (e) { held = e.code; } finally { fs.readFileSync = rf; }
  await waitFor(() => !W.held(), 5000, 'the held ledger reads itself again');
  const got = W.held() ? 'held' : W.all().map((r) => r.to).join();
  out.answer(true); P.step(F);
  return { held, got };
});
/** A FILE WHOSE LAST LINE IS TORN (a power cut's) when it is read: the next move's line starts on a line of its own */
const tornScene = (mod) => {
  seamed(mod);
  const D = dir('torn'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  fs.writeFileSync(fileOf(D), JSON.stringify(row('s1', null, 'a', 1000)) + '\n' + JSON.stringify(row('s1', 'a', 'x', 1500)).slice(0, 25));
  R.all(); W.record(row('s1', 'a', 'b', 2000));
  return { kept: R.all().map((r) => r.to).join(), file: fresh(D).map((r) => r.to).join() };
};
{
  const cure = moneyScene(copyOf());
  const noLand = moneyScene(copyOf(anchored(SRC, '        st.rows = Object.freeze(next);\n', '', 'the write not landed'), 'no-land'));
  const judgeMove = (x) => x.moved.n === 0 && !!x.moved.last && x.moved.last.to === 'b' && x.moved.eqFile && x.back.eqFile;
  ok(judgeMove(cure), 'the writer\'s move is in the reader\'s NEXT read with nothing between (no file call), and a write behind the newest sits where a read of the file puts it', cure.moved);
  ok(!judgeMove(noLand) && !!noLand.moved.last && noLand.moved.last.to !== 'b', 'RED — the copy whose write does not land in the kept rows: the reader\'s next read misses the move', noLand.moved);

  const refused = await refusedScene(copyOf());
  const release = await refusedScene(copyOf(anchored(SRC, APPEND, '    try { fs.appendFileSync(this.file, line); }', 'the release\'s append on the loop'), 'release-append'));
  const judgeRefused = (x) => x.meanwhile.row && x.meanwhile.on === 'b' && x.meanwhile.failed === null && x.kept === 'a,b,c' && x.file === 'a,b,c' && x.eqFile && x.lines === 1;
  ok(judgeRefused(refused), 'a storage that takes 25 bytes of a move\'s line and fails: the conversation is on its new member all the while, and once the storage takes lines again the file holds that move once, in its place', refused);
  ok(!!refused.handed && refused.handed.rank === 0 && refused.handed.act, 'the line is handed on as an act (the writer\'s next write) at rank 0 (a stop writes it before anything that can be made again)', refused.handed);
  ok(!judgeRefused(release) && release.meanwhile.on === 'a' && !/b/.test(release.file), 'RED — the release\'s append on the loop: the same storage drops the move for good, and the reader files on the member before', release);

  const owed = await owedScene(copyOf());
  const twice = await owedScene(copyOf(anchored(SRC, 'if (!line || (live && queued.has(line))) continue;', 'if (!line) continue;', 'a queued line on disk is read there too'), 'read-twice'));
  const missed = await owedScene(copyOf(anchored(anchored(SRC, 'if (!line || (live && queued.has(line))) continue;', 'if (!line) continue;', 'a whole read that knows no queue (its file)'), '    if (failed) { this._hold(failed); throw heldError(st.held); }\n    for (const line of owed) rowIn(line, rows);\n', '    if (failed) { this._hold(failed); throw heldError(st.held); }\n', 'a whole read that knows no queue'), 'no-queue'));
  const judgeOwed = (x) => x.both === 'a,b' && x.queued === 'a,b,c' && x.after === 'a,b,c' && x.owed === 0;
  ok(judgeOwed(owed), 'a whole read while lines are queued: one that stands on disk with its answer still on its way is read once, one that is only queued is read too', owed);
  ok(!judgeOwed(twice) && twice.both === 'a,b,b', 'RED — the copy that reads a queued line from the file as well holds the move twice', twice);
  ok(!judgeOwed(missed) && missed.queued === 'a,b', 'RED — the copy whose whole read knows no queue misses the newest move', missed);

  const first = await firstScene(copyOf()), firstRed = await firstScene(copyOf(anchored(SRC, '    if (bytes < 0 && !failed) lines = 0;', '', 'no file: its lines not known'), 'lines-not-known'));
  ok(first.none === 0 && first.reads === 0 && first.lines === 2 && first.owed === 0 && first.eqFile, 'a ledger read before it had a file: its first two moves land and the loop reads the file not once; its line count is known', first);
  ok(firstRed.reads === 1 && firstRed.lines === 2, 'RED — its lines left unknown: the first landing reads the file whole on the loop', firstRed);
  const again = await heldScene(copyOf());
  const againRed = await heldScene(copyOf(anchored(anchored(SRC, 'if (!line || queued.has(line)) continue; lines++;', 'if (!line) continue; lines++;', 'the read again knows no queue (its file)'), '      for (const line of owed) rowIn(line, rows);\n      rows.sort', '      rows.sort', 'the read again knows no queue'), 'again-no-queue'));
  ok(again.held === 'ELEDGERHELD' && again.got === 'a,b,c', 'a ledger held by a failed read reads itself again off the loop with the queued lines in it, each once', again);
  ok(againRed.got === 'a,b', 'RED — the copy whose read again knows no queue comes back without the newest move', againRed);

  const torn = tornScene(copyOf());
  const glued = tornScene(copyOf(anchored(SRC, "st.q.append((st.clean ? '' : '\\n') + line,", 'st.q.append(line,', 'no line end first'), 'glued'));
  ok(torn.kept === 'a,b' && torn.file === 'a,b', 'a file whose last line is torn: the next move starts on a line of its own, and the file holds it as the reader does', torn);
  ok(glued.kept === 'a,b' && glued.file === 'a', 'RED — the copy that writes no line end first glues the move onto the torn half: the file does not hold it', glued);
}

console.log('③ a trim, whole and failed half-way, is read back as the files hold it');
const trimScene = (mod) => {
  seamed(mod);
  const D = dir('trim'), W = new mod.SlotTransitions({ dataDir: D, max: 6 }), R = new mod.SlotTransitions({ dataDir: D, max: 6 });
  R.all();
  for (let i = 0; i < 7; i++) W.record(row('s1', i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', 1000 + i * 1000));   // the 7th line trims, once it is on disk (fresh: every queued line written)
  const whole = { n: R.all().length, eqFile: same(R.all(), fresh(D)), shards: fs.readdirSync(path.join(D, 'archive')).length };
  for (let i = 7; i < 9; i++) W.record(row('s1', i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', 1000 + i * 1000));
  settle(D); R.all();
  const rn = fs.renameSync; let threw = 0;
  fs.renameSync = function (a, b) { if (String(b) === fileOf(D) && !threw) { threw++; throw Object.assign(new Error('EIO'), { code: 'EIO' }); } return rn.call(this, a, b); };
  try { W.record(row('s1', 'a', 'b', 1000 + 9 * 1000)); settle(D); } finally { fs.renameSync = rn; }   // it lands, and its trim appends the archive, then fails to rewrite the live file
  const file = fresh(D), got = R.all();
  return { whole, failed: { threw, eqFile: same(got, file), got: got.length, file: file.length } };
};
{
  const cure = trimScene(copyOf());
  const red = trimScene(copyOf(anchored(SRC, '    this._st.rows = null; this._st.gen++;   // a trim', '    // (no drop)   // a trim', 'the trim that drops nothing'), 'trim-keeps'));
  const judge = (x) => x.whole.n === 7 && x.whole.eqFile && x.whole.shards === 1 && x.failed.threw === 1 && x.failed.eqFile;
  ok(!!(judge(cure)), `a whole trim (seven rows, one shard) and a trim that failed half-way (${cure.failed.file} rows in the files, the archive's half twice) are each read back as the files hold them`, cure);
  ok(!!(!judge(red) && !red.failed.eqFile), `RED — the copy whose trim drops nothing: after the failed trim the reader holds ${red.failed.got} rows, the files ${red.failed.file}`, red);
}
/** THE TRIM AND THE QUEUE: seven lines land while an eighth is queued — the file is not replaced under a line still owed; its own landing trims */
const trimQueuedScene = (mod) => placed(async (P) => {
  seamed(mod);
  const D = dir('trimq'), F = fileOf(D), W = new mod.SlotTransitions({ dataDir: D, max: 6 }), move = (i) => W.record(row('s1', i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', 1000 + i * 1000));
  const shards = () => { try { return fs.readdirSync(path.join(D, 'archive')).length; } catch { return 0; } };
  W.all(); for (let i = 0; i < 7; i++) move(i);
  const out = P.write(F); move(7); out.answer(true);
  const early = shards(); P.step(F);
  return { early, late: shards(), live: fs.readFileSync(F, 'utf8').split('\n').filter(Boolean).length, rows: W.all().length, eqFile: same(W.all(), fresh(D)) };
});
{
  const cure = await trimQueuedScene(copyOf());
  const red = await trimQueuedScene(copyOf(anchored(SRC, 'if (st.held || st.q.pending().length) return;', 'if (st.held) return;', 'a trim that knows no queue'), 'trim-queued'));
  ok(cure.early === 0 && cure.late === 1 && cure.live === 4 && cure.rows === 8 && cure.eqFile, 'seven lines land past the bound while an eighth is queued: nothing is trimmed until that one is on disk too; then the trim, every row in the files once', cure);
  ok(red.early === 1, 'RED — the copy whose trim knows no queue replaces the file while a line is owed to it', red);
}

console.log('④ THE BACKSTOP: an outside append is seen within the bound plus one look, never by a stat a call');
const backScene = async (mod) => {
  const s = seamed(mod);
  const D = dir('back'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); W.record(row('s1', 'a', 'b', 2000)); settle(D);
  const T0 = s.T; R.all();
  fs.appendFileSync(fileOf(D), JSON.stringify(row('s9', 'x', 'y', 2500)) + '\n');   // a writer OUTSIDE the hub
  s.T = T0 + mod.LOOK_EVERY_MS / 2; const early = syncCalls(() => R.all());
  const beforeBound = { n: early.n, looks: s.looks, seen: early.v.some((r) => r.to === 'y') };
  s.T = T0 + mod.LOOK_EVERY_MS; const onBound = syncCalls(() => R.all());
  await ticks();   // the look starts in a microtask, off the read
  const atBound = { n: onBound.n, looks: s.looks, seen: onBound.v.some((r) => r.to === 'y') };
  if (s.last) { await s.last.catch(() => { }); await ticks(); }
  const after = R.all();
  return { beforeBound, atBound, afterLook: { seen: after.some((r) => r.to === 'y'), eqFile: same(after, fresh(D)) } };
};
{
  const cure = await backScene(copyOf());
  const red = await backScene(copyOf(anchored(SRC, '    if (st.rows) { this._lookMaybe(); return st.rows; }', '    if (st.rows) return st.rows;', 'no backstop'), 'no-backstop'));
  const judge = (x) => x.beforeBound.n === 0 && x.beforeBound.looks === 0 && !x.beforeBound.seen && x.atBound.n === 0 && x.atBound.looks === 1 && !x.atBound.seen && x.afterLook.seen && x.afterLook.eqFile;
  ok(!!(judge(cure)), 'an outside append: unseen and unasked before the bound; at the bound the read answers its rows NOW (no file call) and ONE look starts off the loop; after that look the next read holds the files\' rows', cure);
  ok(!!(!judge(red) && !red.afterLook.seen), 'RED — the copy with no backstop never sees the outside append', red.afterLook);
}
/** THE LOOK AND THE QUEUE: a line of the hub's own stands on disk while its answer is on its way — the file is longer than the ledger knows */
const lookOwedScene = (mod) => placed(async (P) => {
  const s = seamed(mod), D = dir('lookq'), F = fileOf(D), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); P.step(F); const T0 = s.T; R.all();
  W.record(row('s1', 'a', 'b', 2000)); const out = P.write(F);
  s.T = T0 + mod.LOOK_EVERY_MS; R.all(); await ticks(); if (s.last) { await s.last.catch(() => { }); await ticks(); }
  const during = syncCalls(() => R.all());
  out.answer(true);
  // …and once it is on disk and known, a look finds the size it expects
  s.T = T0 + 3 * mod.LOOK_EVERY_MS; R.all(); await ticks(); await s.last.catch(() => { }); await ticks();
  const later = syncCalls(() => R.all());
  return { looks: s.looks, during: during.n, later: later.n, rows: later.v.map((r) => r.to).join() };
});
{
  const cure = await lookOwedScene(copyOf());
  const red = await lookOwedScene(copyOf(anchored(SRC, 'if (st.gen !== gen || !st.rows || st.q.pending().length) return;', 'if (st.gen !== gen || !st.rows) return;', 'a look that knows no queue'), 'look-queued'));
  ok(cure.looks === 2 && cure.during === 0 && cure.later === 0 && cure.rows === 'a,b', 'a look that falls while a line of the hub\'s own is on its way judges nothing; after the landing the next look finds the size the ledger expects: no read of the files either time', cure);
  ok(red.during > 0, `RED — the copy whose look knows no queue takes the hub's own line for an outside writer's: the files are read whole on the loop (${red.during} file calls)`, red);
}

console.log('⑤ the engine: a reading is filed on the member its request went out on, with 0 file asks a record');
const engineScene = async (ledgerPath, tag) => {
  const accSrc = read('src/accounts.js'), engSrc = read('src/server/usage-pool-engine.js');
  const AM = ledgerPath ? M.load('src/accounts.js', anchored(accSrc, "const { SlotTransitions } = require('./slot-transitions.js');", `const { SlotTransitions } = require(${JSON.stringify(ledgerPath)});`, 'the writer on the copy'), 'acc-' + tag).AccountManager
    : require(path.join(REPO, 'src/accounts.js')).AccountManager;
  const ENG = ledgerPath ? M.load('src/server/usage-pool-engine.js', anchored(engSrc, "const { SlotTransitions } = require('../slot-transitions.js');", `const { SlotTransitions } = require(${JSON.stringify(ledgerPath)});`, 'the reader on the copy'), 'eng-' + tag)
    : require(path.join(REPO, 'src/server/usage-pool-engine.js'));
  const root = dir('eng-' + tag), dataDir = path.join(root, 'data');
  const am = new AM({ dataDir });
  const login = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r', expiresAt: Date.now() + 36e5, subscriptionType: 'max' } }));
  const A = am.createSubscription({ name: 'Member A' }).id; login(A);
  const B = am.createSubscription({ name: 'Member B' }).id; login(B);
  const P = am.createPool({ name: 'Pool' }).id;
  am.setPoolTarget(P, A);
  const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  const sessions = new Map();
  const eng = ENG.create({
    app: { get() { }, post() { }, put() { }, delete() { }, patch() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
    wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice() { },
    serverSetting: () => undefined, getAccounts: () => am, getHosts: () => null, getUsageHistory: () => null,
    recordUsageAttribution() { }, adapterRegistry: { get() { return null; } }, getAutoResume: () => null, getQuotaProbe: () => null,
  });
  const s = { backend: 'claude', mode: 'chat', host: null, _webuiId: 'w-ledger-' + tag, claudeSessionId: 'c-ledger-' + tag, _accountId: P, pty: { write() { } }, name: 'w-ledger-' + tag };
  sessions.set(s._webuiId, s); am.ensureSessionPoolLink(P, s._webuiId, B);
  await sleep(3); s._lastRequestOutAt = Date.now(); await sleep(3);
  const onB = eng.readingSlotFor(s, Date.now());   // the common road: the request went out on B, nothing moved
  const asks = syncCalls(() => { for (let i = 0; i < 50; i++) eng.readingSlotFor(s, Date.now()); });
  am.ensureSessionPoolLink(P, s._webuiId, A); await sleep(3);   // the pool moves the conversation AFTER its request went out
  const afterMove = eng.readingSlotFor(s, Date.now());
  const movedAsks = syncCalls(() => { for (let i = 0; i < 50; i++) eng.readingSlotFor(s, Date.now()); });
  s._lastRequestOutAt = Date.now(); await sleep(3);   // the next request goes out on the new member
  const next = eng.readingSlotFor(s, Date.now());
  return { A, B, onB: onB && onB.key, asks: asks.n, afterMove: afterMove && afterMove.key, movedAt: !!(afterMove && afterMove.movedAt), movedAsks: movedAsks.n, next: next && next.key };
};
{
  const cure = await engineScene(null, 'real');
  const noLandPath = M.write('src/slot-transitions.js', anchored(SRC, '        st.rows = Object.freeze(next);\n', '', 'the write not landed'), 'eng-no-land');
  const red = await engineScene(noLandPath, 'noland');
  const judge = (x) => x.onB === x.B && x.asks === 0 && x.afterMove === x.B && x.movedAt && x.movedAsks === 0 && x.next === x.A;
  ok(!!(judge(cure)), `the engine files a record on the member its request went out on: B before the move (${cure.asks} file asks over 50 records), still B after a move to A that came after the request (movedAt; ${cure.movedAsks} asks), A for the next request`, cure);
  ok(!!(!judge(red) && red.afterMove !== red.B), 'RED — the writer and the engine on a ledger whose writes do not land in the kept rows: the record after the move is filed on the wrong member', red);
}

console.log('⑥ the look off the loop: a look that never answers holds no read and starts no second look');
const stallScene = async (mod) => {
  const s = seamed(mod); s.stall = true;
  const D = dir('stall'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); settle(D);
  const T0 = s.T; R.all();
  let n = 0, rows = 0;
  for (let k = 1; k <= 3; k++) { s.T = T0 + k * mod.LOOK_EVERY_MS; const r = syncCalls(() => { let v; for (let i = 0; i < 50; i++) v = R.all(); return v; }); n += r.n; rows = r.v.length; await ticks(); }
  W.record(row('s1', 'a', 'b', 2000));   // the hub's own write still lands while the look is out
  return { looks: s.looks, n, rows, hubWrite: R.all().some((r) => r.to === 'b') };
};
{
  const cure = await stallScene(copyOf());
  const red = await stallScene(copyOf(anchored(SRC, 'if (st.lookOut || t - st.lookAt < LOOK_EVERY_MS) return;', 'if (t - st.lookAt < LOOK_EVERY_MS) return;', 'a look a bound'), 'look-a-bound'));
  const judge = (x) => x.looks === 1 && x.n === 0 && x.rows === 1 && x.hubWrite;
  ok(!!(judge(cure)), `a look that never answers: three bounds crossed, 150 reads answer at once with no file call, ${cure.looks} look out; the hub's own write still lands`, cure);
  ok(!!(!judge(red) && red.looks === 3), `RED — the copy that starts a look at every bound puts ${red.looks} out on the stalled share`, red);
}

console.log('⑦ two ledgers side by side never wake each other; two spellings of one path are one file');
const sideScene = (mod) => {
  seamed(mod);
  const Da = dir('side-a'), Db = dir('side-b');
  const Wa = new mod.SlotTransitions({ dataDir: Da }), Rb = new mod.SlotTransitions({ dataDir: Db });
  const Ra = new mod.SlotTransitions({ dataDir: path.relative(process.cwd(), Da) });   // another spelling of the same folder
  Wa.record(row('s1', null, 'a', 1000)); Rb.all(); Ra.all();
  Wa.record(row('s1', 'a', 'b', 2000));
  const a = syncCalls(() => Ra.all()), b = syncCalls(() => Rb.all());
  return { aSees: a.v.some((r) => r.to === 'b'), aCalls: a.n, bRows: b.v.length, bCalls: b.n, bEqFile: same(b.v, fresh(Db)) };
};
{
  const cure = sideScene(copyOf());
  const red = sideScene(copyOf(anchored(SRC, '  const k = path.resolve(file);', "  const k = 'one';", 'one state for the process'), 'one-state'));
  const judge = (x) => x.aSees && x.aCalls === 0 && x.bRows === 0 && x.bEqFile;
  ok(!!(judge(cure)), 'a write in ledger A is in A\'s reader (another spelling of A\'s folder: the same file, no file call), and ledger B\'s reader holds only B\'s file', cure);
  ok(!!(!judge(red) && red.bRows > 0), 'RED — the copy with one state for the process: B\'s reader holds rows B\'s file does not', red);
}

console.log('⑨ the backstop measures the live file in BYTES, before decoding');
const byteScene = async (mod) => {
  const s = seamed(mod);
  const D = dir('bytes'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  W.record(row('s1', null, 'a', 1000)); settle(D);
  fs.appendFileSync(fileOf(D), Buffer.from([0xff, 0xfe, 0x0a]));   // a line that is no valid text, left by a hand
  W.record(row('s1', 'a', 'b', 2000)); settle(D);
  const T0 = s.T; R.all();
  let calls = 0;
  for (let k = 1; k <= 3; k++) { s.T = T0 + k * mod.LOOK_EVERY_MS; calls += syncCalls(() => R.all()).n; await ticks(); if (s.last) { await s.last.catch(() => { }); await ticks(); } }   // the look starts in a microtask: tick before reading it
  const after = syncCalls(() => R.all());
  return { looks: s.looks, calls: calls + after.n, rows: after.v.length, eqFile: same(after.v, fresh(D)) };
};
{
  const cure = await byteScene(copyOf());
  const red = await byteScene(copyOf(anchored(SRC, '      if (live) { bytes = buf.length;', "      if (live) { bytes = Buffer.byteLength(buf.toString('utf-8'));", 'the size after decoding'), 'decoded-size'));
  const judge = (x) => x.looks >= 2 && x.calls === 0 && x.rows === 2 && x.eqFile;
  ok(!!(judge(cure)), `a live file holding a byte that is no valid text: ${cure.looks} looks find its size unchanged and keep the rows — ${cure.calls} file calls over the reads that follow`, cure);
  ok(!!(!judge(red) && red.calls > 0), `RED — the copy that measures the text AFTER decoding: every look finds the sizes differ and the reads read the files again (${red.calls} file calls)`, red);
}

console.log('⑩ the rows handed out are READ-ONLY: a caller\'s own sort, push or edit cannot change what the next reader gets');
const roScene = (mod) => {
  seamed(mod);
  const D = dir('ro'), W = new mod.SlotTransitions({ dataDir: D }), R = new mod.SlotTransitions({ dataDir: D });
  for (let i = 0; i < 4; i++) W.record(row('s1', i % 2 ? 'a' : 'b', i % 2 ? 'b' : 'a', 1000 + i * 1000));
  const mine = R.all(), tries = {};
  try { mine.sort((a, b) => b.at - a.at); tries.sort = 'done'; } catch { tries.sort = 'refused'; }
  try { mine.push(row('s9', 'x', 'y', 9999)); tries.push = 'done'; } catch { tries.push = 'refused'; }
  try { mine[0].to = 'zz'; tries.edit = 'done'; } catch { tries.edit = 'refused'; }
  const held = R.all(), heldLen = held.length;
  W.record(row('s1', 'a', 'c', 9000));   // a later write: a NEW array; the one a caller holds stays as it was
  const next = R.all();
  return { tries, nextEqFile: same(next, fresh(D)), heldKept: held.length === heldLen, nextHasC: next.some((r) => r.to === 'c') };
};
{
  const cure = roScene(copyOf());
  const red = roScene(copyOf(anchored(anchored(SRC, '    for (const r of rows) Object.freeze(r);\n    st.rows = Object.freeze(rows);', '    st.rows = rows;', 'handed out unfrozen'), '        st.rows = Object.freeze(next);\n', '        st.rows.push(back); st.rows.sort((a, b) => a.at - b.at);\n', 'pushed in place'), 'shared-writable'));
  const judge = (x) => x.tries.sort === 'refused' && x.tries.push === 'refused' && x.tries.edit === 'refused' && x.nextEqFile && x.heldKept && x.nextHasC;
  ok(!!(judge(cure)), `a caller's sort, push and edit of the handed-out rows are refused (${JSON.stringify(cure.tries)}); the next reader gets the files' rows; an array held across a later write keeps its own content`, cure);
  ok(!!(!judge(red) && !red.nextEqFile), 'RED — the copy that hands out the kept array writable and writes into it in place: a caller\'s sort reaches the next reader', red);
}

console.log('⑧ pins: the census still counts the ledger\'s reader sites; the kb says the law');
{
  const kb = read('docs/kb-file-structure.md');
  ok(!!(/fs\.promises\.stat\(this\.file\)/.test(SRC) && !/fs\.statSync\(this\.file\)/.test(SRC)), 'the backstop\'s look is a counted reader site (fs.promises.stat named, not hidden behind an alias)', 'src/slot-transitions.js');
  ok(!!(/THE LEDGER IS READ FROM MEMORY/.test(kb) && /test-slot-ledger-reads/.test(kb)), 'kb-file-structure says the ledger is read from memory, the money law and the backstop');
}

report();
