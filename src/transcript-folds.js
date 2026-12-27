'use strict';
// src/transcript-folds.js — E3 «THE WORKER's FOLDS, MADE FIT» (lane lg-store-writes, 主开发 r7082 / r7106; memo-3 §3 E3 and the second
// skeptic's findings 1–6). A transcript's FOLDS, kept in the memory of ONE worker (the transcript pool's lane `fold` or `fold2`, named
// by the file: laneOf, below; src/adapters/codex.js passes it as the pool's `laneFor`), extended by the file's appended bytes and
// never written to any file:
//  · THE LINE INDEX — each line's first byte, by a raw newline scan (no parse), in a Float64Array grown by doubling; a reader gets
//    an exact-length view (indexed, `.length` = `totalLines`, as the release's array was)
//  · THE TURN FOLD — the release's own scan (codex.js scanJsonlUserTurns: its needle, then its judges on those lines alone), kept
//    with the lines that passed the record test before provenance (`cand`): a new `sent` signature re-judges those lines alone
//  · THE CUTS — the rows that rewind or compact a conversation (claude last-prompt, compaction, tombstone; codex thread_rolled_back),
//    found by raw needles, their own facts by line (what a cut strikes stays the normalizer's rule, cutOf / applyRewound: E4's); beside them the rewinds made in Claude Code's own
//    terminal, which no row names (backsOf, row B-1c52)
//  · THE ID COLUMN (E4, 主开发 r8146 / r8154; its first reader E4's ranges, then E6's find): every `"uuid":"<36>"` a line's bytes
//    carry, as (u32 hash, line), by a raw byte scan — no decode, no parse; a lookup VERIFIES each candidate by its line's TOP-LEVEL uuid
//  · THE SECOND PLACES (row B-54e3, 主开发 r16307; repeats): the lines whose record stands further up already, each with its first line — told from the id
//    column, both lines read and compared; it only grows
//  · THE LINES A MOMENT STANDS BEFORE (E8 cut (ii), momentsAt: the older pages' own cards) — found by halving, a few lines read a moment
// EVERY PASS IS PAGES (law 1): under a page (`paged`: 64 MiB of bytes or 1 s of work in a fold lane's worker; 4 MiB or 50 ms in place
// on a device agent) a fold that needs more advances, keeps its cursor and throws FOLD_MORE; the op answers the internal marker
// `__foldMore`, and the driver (codex.js foldedCall) asks again. Without a page (a synchronous caller) a fold runs to its end, as the
// release did. A page always moves (one chunk at least), so a pass ends.
// THE LONG LINE (r7106 (C)): under a page a fold never decodes or parses a line past LONG_LINE. A long line that carries a fold's
// needle is handed back (`long`) and judged ONCE on the release's own road (the general pool's parse of that one line: codex.js
// foldLineJudged), its answer kept here by line (a turn's under its rows' signature); a line no road can judge (past the runtime's
// longest string) is kept as such and said by the code word UNJUDGED in the answer that reaches the map's reader.
// ONE CACHE (law 2): least recently used, bounded by COUNTED bytes (the typed arrays exactly, the small objects by an estimate); and
// at each op's end a fold worker's own check of its heap with them (law 5: BOUND). The most recently used file is never evicted: a
// file whose folds alone pass the budget is kept ALONE and said (`over`), never refused.
const fs = require('fs');
const { isMainThread } = require('worker_threads');
const { sameRecord, runsOf } = require('./read-once.js');   // PURE: when two lines are one record, for the loaded list and for a file alike
const { chainRow, rowOfChain, saysNoLeaf } = require('./rewind-cut.js');   // PURE: a rewind made in the terminal, by what the file's rows hang on (backsOf)

const MiB = 1048576;
const PAGE = Object.freeze({ bytes: 64 * MiB, ms: 1000 });        // a fold op in a fold lane's worker
const DEVICE_PAGE = Object.freeze({ bytes: 4 * MiB, ms: 50 });    // …in place, on a device agent's own loop (law 4: ≤ 16 MiB a turn)
const CHUNK = 4 * MiB;              // one read: the reused buffer
const LONG_LINE = 8 * MiB;          // under a page, a line past this is never decoded or parsed by a fold (r7106 (C))
const DEVICE_LONG = 16 * MiB;       // r7410 (2): in place on a device a long line past this is not parsed on the agent's loop (UNJUDGED, said)
const BUDGET = 40 * MiB;            // the folds' counted bytes in a fold worker…
const DEVICE_BUDGET = 32 * MiB;     // …and in place (a device agent's process; a hub's main thread: the suites' synchronous calls)
const BOUND = 64 * MiB;             // a fold worker's stated bound: its heap plus the folds' counted bytes, checked at each op's end
const HEAD = 4096;                  // the identity's head probe
const FOLD_OPS = new Set(['gapInfo', 'lineRange', 'userTurns', 'folds']);   // the ops that run in the file's fold lane, paged
const MORE = 'fold_more';
const UNJUDGED = 'line-unjudged';   // the code word: a line no road could judge (the map's reader is told)
const CUT_NEEDLES = ['"type":"last-prompt"', '"subtype":"compact_boundary"', '"type":"tombstone"', '"thread_rolled_back"'];
const BACK_LINES = 256;   // how far above its proof the first row written after a rewind is looked for (it stands among the rows since the last answer: a dozen)
const NEAR_ROWS = 64;   // a result hangs on its call, one of the last rows above it; farther up it is looked for by the column of the ids

// 主开发 r9142 / r9225: THE LINE BOUND — a transcript record longer than this is NEVER handed to a parse (the walk, the slab, the turn map's
// long-line judge in src/adapters/codex.js, and the id column's verify here): its length off the line index, its bytes never read
const { holdsRecorded } = require('./group-card.js');   // PURE: is this the record of that posted text
const LINE_BOUND = require('./line-bound.js').LINE_BOUND;   // row B-54e3 (主开发 r9237 (a) / r9255): the one number lives in the leaf, every road reads it there
const _seam = { chunk: CHUNK, long: LONG_LINE, line: LINE_BOUND, devLong: DEVICE_LONG };
/** tests only: the read's chunk and the long line's bound, handed small (no 64 MiB in the fast tier); null restores */
function _setForTest({ chunk, long, line, clockShift, devLong } = {}) {
  if (devLong === null) _seam.devLong = DEVICE_LONG; else if (devLong > 0) _seam.devLong = devLong;   // r10772 R4: the device's long-line bound, handed small
  if (Number.isFinite(clockShift)) _clockShift = clockShift;
  if (line === null) _seam.line = LINE_BOUND; else if (line > 0) _seam.line = line;   // the line bound (a leg hands it small)
  if (chunk === null) _seam.chunk = CHUNK; else if (chunk > 0) _seam.chunk = chunk | 0;
  if (long === null) _seam.long = LONG_LINE; else if (long > 0) _seam.long = long | 0;
}

let _page = null;   // the running op's page: { bytes, ms, t0, used } (+ the tests' seams: chunk, long, holdMs)
let _clockShift = 0;   // tests only (_setForTest clockShift): a minute passed, never waited (the walk of r10682)
const clock = () => performance.now() + _clockShift;
const pageSpent = () => !!_page && _page.used > 0 && (_page.used >= _page.bytes || clock() - _page.t0 >= _page.ms);
// a PLACED stall, tests only (codex.js _setPageForTest — a page's `holdMs`): each read of a chunk waits that long inside the worker, so a
// pass's whole time is placed by the leg, never made by load (a production page carries none)
let _holdWord = null;
const spend = (n) => { if (!_page) return; _page.used += n; if (_page.holdMs > 0) Atomics.wait(_holdWord || (_holdWord = new Int32Array(new SharedArrayBuffer(4))), 0, 0, _page.holdMs); };
const chunkSize = () => (_page && _page.chunk > 0 ? _page.chunk : _seam.chunk);
const longBound = () => (_page && _page.long > 0 ? _page.long : _seam.long);
const more = (pos, size, long = null) => Object.assign(new Error('the fold needs another page'), { code: MORE, pos, size, long });
// 主开发 r7299 (1): A SHORT READ IS NEVER TAKEN FOR THE WHOLE — every read by position checks its count; a short one (the file shrank or
// was rewritten while it was read) is «not read»: thrown by name, never a table, a line or a «no needle» made of what came back
const SHORT = 'ESHORTREAD';
const short = (what, pos, want, got) => Object.assign(new Error(`a short read of the transcript (${what}: ${got} of ${want} bytes at ${pos}) — not read; it changed while it was read`), { code: SHORT });
const tooLong = (e) => !!e && (e.code === 'ERR_STRING_TOO_LONG' || e instanceof RangeError);

/** FNV-1a 32 of a string → a file's fold lane: ONE worker a file (law 2) */
function hash32(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
// r7410 (7): A FILE's LANE IS KEYED BY ITS PLAIN IDENTITY — a .zst rollout and its plain copy in the compressed-transcript cache
// (`<the .zst path's sha1, 16 hex>-<mtime>-<size>.jsonl` in vibespace-zst-<uid>) are ONE lane, known by their names alone (no stat, no
// read, no decompression on the hub's loop); any other path by its resolved spelling. The store keys a fold by the RESOLVED path too
// (create's keyOf; r7846 (d)), so two spellings of one path are one lane and one fold. WHAT DOES NOT HOLD, said: a rollout that is
// zstd by its bytes alone (no .zst name) and its cache copy may land in two lanes — it is known only by the name it does not have;
// every caller asks by the rollout's own name today
const ZST_CACHED = /^([0-9a-f]{16})-\d+-\d+\.jsonl$/;
function laneKeyOf(fp) {
  if (!fp) return '';
  const P = require('path'), s = String(fp);
  if (/\.zst$/i.test(s)) return 'zst:' + require('crypto').createHash('sha1').update(s).digest('hex').slice(0, 16);
  const abs = P.resolve(s), m = ZST_CACHED.exec(P.basename(abs));
  if (m && P.basename(P.dirname(abs)).startsWith('vibespace-zst-')) return 'zst:' + m[1];
  return abs;
}
const laneOf = (fp) => ((hash32(laneKeyOf(fp)) & 1) ? 'fold2' : 'fold');

/** a parsed record → its cut's own facts, or null (the kinds a rewind or a compaction writes; what it strikes is the normalizer's) */
function cutFacts(rec) {
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return null;
  const side = !!(rec.isSidechain || rec.parent_tool_use_id), ts = typeof rec.timestamp === 'string' ? rec.timestamp : null;
  if (rec.type === 'last-prompt') {
    return { kind: 'last-prompt', rewound: rec.rewound === true, explicit: rec.explicit === true, cutUuid: typeof rec.cutUuid === 'string' ? rec.cutUuid : null,
      hasLeaf: Object.prototype.hasOwnProperty.call(rec, 'leafUuid'), leafUuid: typeof rec.leafUuid === 'string' ? rec.leafUuid : null, side, ts };
  }
  if (rec.type === 'system' && rec.subtype === 'compact_boundary') return { kind: 'compact', uuid: typeof rec.uuid === 'string' ? rec.uuid : null, side, ts };
  if (rec.type === 'tombstone') {
    const m = rec.message && typeof rec.message === 'object' ? rec.message : {};
    return { kind: 'tombstone', uuid: typeof m.uuid === 'string' ? m.uuid : null, messageId: (m.message && typeof m.message.id === 'string' ? m.message.id : typeof m.id === 'string' ? m.id : null), side, ts };
  }
  if (rec.type === 'event_msg' && rec.payload && rec.payload.type === 'thread_rolled_back') return { kind: 'rollback', numTurns: Number(rec.payload.num_turns) || 0, side, ts };
  return null;
}

// the first index ≥ lo whose value is > v (a sorted run of line starts or of `line` fields)
function upper(arr, v, lo, hi, key) { while (lo < hi) { const m = (lo + hi) >>> 1; if ((key ? arr[m][key] : arr[m]) <= v) lo = m + 1; else hi = m; } return lo; }
function insertByLine(list, item) { const i = upper(list, item.line - 0.5, 0, list.length, 'line'); if (list[i] && list[i].line === item.line) list[i] = item; else list.splice(i, 0, item); }

/** THE FOLD STORE — one a module copy of the reader (codex.js `create()`s its own: a suite's mutant copy judges with its own) */
// r7410 THE MUST + LAW 5: with no cap of the lane's own, the runtime collects when it chooses, so a heap reading counts what it has not
// collected yet (measured at 2b56959fe: a claude fold worker read 56.0 MiB beside 10.5 MiB of folds; the codex worker after the same kind
// of pass, 15.6 MiB). The bound judges the LIVE heap: a reading past it is taken again after ONE full collection of this worker, and only
// what is still live may evict folds. The runtime's own collector, fetched once a worker (never on the hub's main thread, never on a
// device's own loop), as src/usage-cold-worker.js fetches its own: a worker whose context already has gc uses it and touches no flag;
// else the flag is set, the collector fetched, and the flag switched OFF in the same synchronous step — switched off, not restored
// (r7846 (d): it was off when this worker's context was made, or gc would be there)
let _collector = null;
function workerCollector() {
  if (isMainThread) return null;
  if (_collector === null) {
    _collector = false;
    if (typeof globalThis.gc === 'function') _collector = globalThis.gc;
    else { try { const v8 = require('v8'); v8.setFlagsFromString('--expose-gc'); try { _collector = require('vm').runInNewContext('gc'); } finally { v8.setFlagsFromString('--no-expose-gc'); } } catch { _collector = false; } }
  }
  return _collector || null;
}

function create({ budget = null, bound = BOUND, heapOf = null, collectOf = null } = {}) {   // heapOf / bound / collectOf: tests only (a heap read, a bound, a collection handed)
  const sets = new Map();   // the resolved path → its folds, least recently used first
  const keyOf = (fp) => require('path').resolve(String(fp));   // r7846 (d): two spellings of one path are one fold, as one lane
  let bytes = 0, buf = null;
  const stats = { builds: 0, rebuilt: 0, extends: 0, evicted: 0, bytesRead: 0, pages: 0, longHanded: 0, longJudged: 0, maxParsed: 0, over: 0 };
  const theBudget = () => (budget != null ? budget : isMainThread ? DEVICE_BUDGET : BUDGET);
  const chunkBuf = () => (buf && buf.length === chunkSize() ? buf : (buf = Buffer.allocUnsafe(chunkSize())));

  const countOf = (s) => HEAD + 512 + (s.off ? s.off.byteLength : 0)
    + (s.turns ? s.turns.list.length * 200 + s.turns.cands.byteLength + s.turns.longs.size * 48 + (s.turns.pend.length + s.turns.unjudged.size + s.turns.later.size) * 64 : 0)
    + (s.cuts ? (s.cuts.rows.length + (s.cuts.backs ? s.cuts.backs.rows.length : 0)) * 160 + (s.cuts.pend.length + s.cuts.unjudged.size + s.cuts.later.size) * 64 + [...s.cuts.forks.values()].reduce((n, x) => n + 256 + 32 * x.out.length, 0) + (s.cuts.reads ? 240 * s.cuts.reads.size : 0) : 0)
    + (s.ids ? s.ids.hash.byteLength + s.ids.line.byteLength + 64 : 0)   // E4: the id column's two arrays, exactly
    + (s.res ? s.res.hash.byteLength + s.res.line.byteLength + 64 + (s.res.pre ? s.res.pre.hash.byteLength + s.res.pre.line.byteLength + 64 : 0) : 0)   // the result column's two arrays, exactly (主开发 r10571), and the stretch before it while scanned (r10747)
    + (s.rep ? s.rep.pairs.byteLength + (s.rep.todo ? s.rep.todo.length * 160 : 0) + 64 : 0);   // the second places: two numbers each
  function account(s) { if (s.dead) return; const b = countOf(s); bytes += b - s.counted; s.counted = b; }
  function touch(s) { sets.delete(s.fp); sets.set(s.fp, s); s.at = clock(); }
  // a fold whose pass is not done (its index, its walk, a long line out on its road) — never evicted while it was asked in the last
  // minute: two passes paging in turn in one lane must never undo each other (a livelock); an abandoned pass leaves after its minute
  // 主开发 r10682 (THE MUST): at the ceiling the least recently used file goes and no op throws, WHATEVER folds it holds (test-slab-results
  // §8 walks every combination). The result column keeps no pending list and is no pass of its file: it holds the file only while a
  // scan of it is IN FLIGHT between its pages (`busy`) — a column at rest (its ask answered, or at the file's end) never does
  const inPass = (s) => !s.done || [s.turns, s.cuts, s.ids].some((f) => !!f && (f.to < (s.entry ? s.entry.totalLines : Infinity) || f.pend.length > 0 || f.ri >= 0)) || (!!s.res && s.res.busy === true) || (!!s.cuts && s.cuts.reads !== null) || (!!s.rep && s.rep.todo !== null);
  const held = (s) => inPass(s) && clock() - (s.at || 0) < 60000;
  function drop(s) { if (s.dead) return; sets.delete(s.fp); bytes -= s.counted; s.counted = 0; s.dead = true; }
  /** LAW 2: least recently used first, while the counted bytes pass the budget — never the most recently used */
  function trim(limit = theBudget()) {
    const mru = [...sets.values()].pop();
    for (const s of [...sets.values()]) { if (bytes <= limit) break; if (s === mru || held(s)) continue; drop(s); stats.evicted++; }
    if (mru) { const was = mru.over; mru.over = bytes > limit; if (mru.over && !was) stats.over++; }
  }
  /** LAW 5: at each op's end — in a fold worker its own heap with the folds' bytes under BOUND (a parent heap flag replaces the
   *  worker's resourceLimits; this check binds under every start) */
  // r7410 (7): the heap is read only after an op that GREW the folds — a large read that built none (a slab) leaves the heap high with
  // its own garbage, and must never throw away every other file's folds
  const readHeap = heapOf || (isMainThread ? null : () => require('v8').getHeapStatistics().used_heap_size);
  const collect = collectOf || (isMainThread ? null : () => { const g = workerCollector(); if (g) g(); });
  /** the heap as the bound judges it: the reading, or — past the bound — the reading after one full collection (what is LIVE) */
  function liveHeap() {
    let heap = Number(readHeap()) || 0;
    if (heap + bytes > bound && collect) { collect(); heap = Number(readHeap()) || 0; }
    return heap;
  }
  function atOpEnd(grew = true) {
    trim();
    if (!grew || !readHeap) return;
    let heap = 0; try { heap = liveHeap(); } catch { return; }
    if (heap + bytes > bound) trim(Math.max(0, bound - heap));
  }

  function readFully(fd, b, pos, len, off = 0) { let got = 0; while (got < len) { const n = fs.readSync(fd, b, off + got, len - got, pos + got); if (n <= 0) break; got += n; } return got; }
  function fresh(fp, st, fd) {
    const n = Math.min(HEAD, st.size), head = Buffer.alloc(n); if (n) readFully(fd, head, 0, n);
    const s = { fp, dev: st.dev, ino: st.ino, head, mtimeMs: st.mtimeMs, off: new Float64Array(4096), n: 1, scanTo: 0, target: st.size, done: false, size: 0,
      entry: null, turns: null, cuts: null, ids: null /* E4: the id column, built at its first lookup (idScan) */, counted: 0, over: false, dead: false, at: clock() };
    s.off[0] = 0;   // the release's [0]
    sets.set(fp, s); stats.builds++; account(s);
    return s;
  }
  function sameFile(s, st, fd) {
    if (st.dev !== s.dev || st.ino !== s.ino || st.mtimeMs < s.mtimeMs || st.size < s.head.length) return false;
    if (!s.head.length) return true;
    const b = Buffer.alloc(s.head.length); readFully(fd, b, 0, b.length);
    return b.equals(s.head);
  }
  function push(s, v) {
    if (s.n === s.off.length) { const g = new Float64Array(s.off.length * 2); g.set(s.off); s.off = g; account(s); }
    s.off[s.n++] = v;
  }
  function scan(s, fd) {
    const b = chunkBuf();
    while (s.scanTo < s.target) {
      if (pageSpent()) throw more(s.scanTo, s.target);
      const n = fs.readSync(fd, b, 0, Math.min(b.length, s.target - s.scanTo), s.scanTo);
      if (n <= 0) { const at = s.scanTo, want = s.target - s.scanTo; drop(s); stats.rebuilt++; throw short('the index', at, want, 0); }   // r7299 (1): the file ended before its stat said — not read (the next ask begins it again)
      const v = n === b.length ? b : b.subarray(0, n);
      let lastNl = -1;
      for (let i = v.indexOf(10); i !== -1; i = v.indexOf(10, i + 1)) { push(s, s.scanTo + i + 1); lastNl = i; }
      spend(n); stats.bytesRead += n;
      // r7410 (1): a page that ends here ends AT ITS LAST NEWLINE (the rest of the chunk is read again by the next page), and remembers the
      // byte before its cursor — the next page asks it again with the file's identity
      if (s.scanTo + n < s.target && pageSpent() && lastNl >= 0) { s.scanTo += lastNl + 1; s.tail = 0x0a; continue; }
      s.scanTo += n; s.tail = v[n - 1];
    }
  }
  /** r7410 (1): between two pages of one pass — the same file (dev, ino, its head) AND the byte before the cursor is still the one the
   *  last page stopped at (a newline where a newline was read) */
  function sameMidPass(s, st, fd) {
    if (!sameFile(s, st, fd) || st.size < s.scanTo) return false;
    if (!(s.scanTo > 0) || s.tail == null) return true;
    const one = Buffer.alloc(1);
    return readFully(fd, one, s.scanTo - 1, 1) === 1 && one[0] === s.tail;
  }

  /** THE LINE INDEX (the release's getJsonlLineIndex, codex.js): `{ mtimeMs, size, offsets, totalLines }` — or FOLD_MORE under a page */
  function index(fp) {
    fp = keyOf(fp);
    const st = fs.statSync(fp);
    let s = sets.get(fp);
    if (s) touch(s);
    if (s && s.done && s.size === st.size && s.mtimeMs === st.mtimeMs && s.dev === st.dev && s.ino === st.ino) return s.entry;
    const fd = fs.openSync(fp, 'r');
    try {
      if (s && !(s.done ? sameFile(s, st, fd) : sameMidPass(s, st, fd))) { drop(s); s = null; stats.rebuilt++; }
      if (s && s.done) {
        // APPEND ⇒ EXTEND: the same file, grown, its old end a newline (the release's rule, plus dev, ino and the head); else rebuild
        const nl = Buffer.alloc(1);
        if (st.size > s.size && s.size > 0 && readFully(fd, nl, s.size - 1, 1) === 1 && nl[0] === 0x0a) { push(s, s.size); s.scanTo = s.size; s.tail = 0x0a; s.done = false; s.entry = null; stats.extends++; }
        else { drop(s); s = null; stats.rebuilt++; }
      }
      if (!s) s = fresh(fp, st, fd);
      s.target = st.size; s.mtimeMs = st.mtimeMs;
      scan(s, fd);
      let n = s.n;
      while (n > 1 && s.off[n - 1] >= st.size) n--;   // a start at or past the end begins no line (the release's pop)
      s.n = n; s.done = true; s.size = st.size;
      s.entry = { mtimeMs: st.mtimeMs, size: st.size, offsets: s.off.subarray(0, n), totalLines: n };
      account(s);
      return s.entry;
    } finally { fs.closeSync(fd); }
  }

  // ONE line's bytes ≤ the long bound (or any line without a page), decoded alone (never a chunk's split character) → its text, or
  // UNJUDGED past the runtime's longest string
  function lineText(fd, ent, k, b0, base) {
    const a = ent.offsets[k], e = k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size, len = e - a;
    if (_page && len > stats.maxParsed) stats.maxParsed = len;
    try {
      if (b0 && a - base >= 0 && e - base <= b0.length) return b0.toString('utf8', a - base, e - base);
      const lb = Buffer.allocUnsafe(len); const got = readFully(fd, lb, a, len); spend(got); stats.bytesRead += got;
      if (got < len) throw short('a line', a, len, got);   // r7299 (1)
      return lb.toString('utf8', 0, got);
    } catch (err) { if (tooLong(err)) return null; throw err; }
  }
  /** a long line's needle look — r7410 (2): under a page it PAGES (`pr` keeps its cursor: a page spent mid-line answers FOLD_MORE and the
   *  next page goes on from there), so the look never holds a device agent's loop past its page */
  function hasNeedle(fd, a, len, needles, pr = null) {
    const b = chunkBuf(), keep = Math.max(...needles.map((x) => x.length)) - 1;
    for (let p = pr && pr.p > a ? pr.p : a; p < a + len;) {
      if (pr && p > a && pageSpent()) { pr.p = p; throw more(p, a + len); }
      const want = Math.min(b.length, a + len - p), n = readFully(fd, b, p, want); if (n < want) throw short('a long line', p, want, n);   // r7299 (1): never «no needle»
      const v = n === b.length ? b : b.subarray(0, n);
      spend(n); stats.bytesRead += n;
      if (needles.some((x) => v.indexOf(x) !== -1)) return true;
      if (p + n >= a + len) return false;
      p += Math.max(1, n - keep);
    }
    return false;
  }
  /** THE LINE WALK of a fold from `f.to`: windows of whole lines; the lines whose bytes carry a needle decoded and handed to `handle`
   *  (k, text | null when no string can hold it); under a page a line past the long bound that carries one is handed back (f.pend) */
  function walk(s, ent, f, needles, handle, kind) {
    const offs = ent.offsets, total = ent.totalLines, size = ent.size;
    const endOf = (k) => (k + 1 < total ? offs[k + 1] : size);
    const fd = fs.openSync(s.fp, 'r');
    try {
      while (f.to < total) {
        if (pageSpent()) throw more(offs[f.to], size, f.pend.length ? f.pend.slice() : null);
        const b = chunkBuf(), a = offs[f.to];
        let j = f.to; while (j < total && endOf(j) - a <= b.length) j++;
        if (j === f.to) {   // one line longer than the buffer
          const len = endOf(j) - a;
          if (_page && len > longBound()) { const pr = f.probe && f.probe.line === j ? f.probe : (f.probe = { line: j, p: a }); const has = hasNeedle(fd, a, len, needles, pr); f.probe = null; if (has) { f.pend.push({ line: j, start: a, end: a + len, kind }); stats.longHanded++; } }
          else if (hasNeedle(fd, a, len, needles)) handle(j, lineText(fd, ent, j, null, 0));
          f.to = j + 1; continue;
        }
        const L = endOf(j - 1) - a, got = readFully(fd, b, a, L); spend(got); stats.bytesRead += got;
        if (got < L) throw short('a window of lines', a, L, got);   // r7299 (1): its lines are not walked
        const v = got === b.length ? b : b.subarray(0, got);
        const lines = new Set();
        for (const x of needles) for (let p = v.indexOf(x); p !== -1; p = v.indexOf(x, p + 1)) lines.add(upper(offs, a + p, f.to, j) - 1);
        for (const k of [...lines].sort((x, y) => x - y)) {
          if (_page && endOf(k) - offs[k] > longBound()) { f.pend.push({ line: k, start: offs[k], end: endOf(k), kind }); stats.longHanded++; continue; }
          handle(k, lineText(fd, ent, k, v, a));
        }
        f.to = j;
      }
    } finally { fs.closeSync(fd); }
  }
  /** without a page (a synchronous caller) the lines handed back are judged here, on this thread — the release's own road */
  function drainInline(s, ent, f, handle) {
    if (_page || !f.pend.length) return;
    const fd = fs.openSync(s.fp, 'r');
    try { for (const p of f.pend.splice(0)) { if (p.line < ent.totalLines) handle(p.line, lineText(fd, ent, p.line, null, 0)); } } finally { fs.closeSync(fd); }
  }

  /** THE TURN FOLD (the release's scanJsonlUserTurns): `{ backend, sig, needle, also, cand, judge }` (`also`: a second needle, of lines the same judge knows; row B-5418) → the turns in line order (a fresh
   *  array; `.unjudged` = { code, lines } when a line no road could judge) — or FOLD_MORE under a page */
  function turns(fp, { backend = 'claude', sig = '', needle = '"role":"user"', also = null, cand, judge } = {}) {
    fp = keyOf(fp);
    const ent = index(fp), s = sets.get(fp);
    let t = s.turns;
    if (!t || t.backend !== backend || t.needle !== needle || t.also !== also) t = s.turns = { backend, needle, also, sig, to: 0, list: [], cands: new Uint32Array(256), nc: 0, longs: new Map(), pend: [], unjudged: new Set(), later: new Map(), retried: new Set(), call: null, ri: -1, relist: null };
    againAtNewCall(t, ent);
    const handle = (k, text) => {
      if (text === null) { t.unjudged.add(k); return; }
      const raw = text.trim();
      if (!raw || (raw.indexOf(needle) === -1 && !(also && raw.includes(also)))) return;
      let rec; try { rec = JSON.parse(raw); } catch { return; }
      if (!cand(rec)) return;
      if (t.ri < 0) { if (t.nc === t.cands.length) { const g = new Uint32Array(t.cands.length * 2); g.set(t.cands); t.cands = g; } t.cands[t.nc++] = k; }
      const turn = judge(rec, k);
      if (turn) (t.ri >= 0 ? t.relist : t.list).push(turn);
    };
    if (t.sig !== sig) {
      // A NEW `sent` SIGNATURE: the candidate lines alone are judged again (the release rescanned the whole file); a long candidate
      // is asked again on its road
      t.sig = sig; t.ri = 0; t.relist = [];
      for (const [line, a] of t.longs) if (a.cand) { t.longs.delete(line); if (line < ent.totalLines) t.pend.push({ line, start: ent.offsets[line], end: line + 1 < ent.totalLines ? ent.offsets[line + 1] : ent.size, kind: 'turn' }); }
    }
    if (t.ri >= 0) {
      const fd = fs.openSync(fp, 'r');
      try {
        while (t.ri < t.nc) {
          if (pageSpent()) throw more(ent.size, ent.size, t.pend.length ? t.pend.slice() : null);
          const k = t.cands[t.ri++];
          if (k >= ent.totalLines) continue;
          const a = ent.offsets[k], e = k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size;
          if (_page && e - a > longBound()) { t.pend.push({ line: k, start: a, end: e, kind: 'turn' }); stats.longHanded++; continue; }   // never parsed past the bound here
          handle(k, lineText(fd, ent, k, null, 0));
        }
      } finally { fs.closeSync(fd); }
      t.list = t.relist.sort((x, y) => x.line - y.line); t.relist = null; t.ri = -1;
    }
    walk(s, ent, t, [needle, also].filter(Boolean).map((x) => Buffer.from(x)), handle, 'turn');
    drainInline(s, ent, t, (k, text) => { const before = t.list.length; handle(k, text); if (t.list.length > before) insertByLine(t.list, t.list.pop()); });
    account(s);
    if (t.pend.length) throw more(ent.size, ent.size, t.pend.slice());   // under a page: the long lines go to their road first
    const out = t.list.slice();
    if (t.unjudged.size) out.unjudged = { code: UNJUDGED, lines: [...t.unjudged].sort((x, y) => x - y) };
    return out;
  }

  /** THE REWINDS MADE IN CLAUDE CODE's OWN TERMINAL (row B-1c52), each as the row our own rewind would have written: { …a last-prompt row's facts, line = the first row's written after the press, behind = its id }.
   *  THE TWIN of src/rewind-cut.js Chain, whose words say the rule: that one is told every row; here a few lines are read about each row of zeros, by the id column (test-terminal-rewind holds the two against
   *  each other). A FILE WITH NO SUCH ROW COSTS NOTHING MORE than its cuts. WHAT A REWIND TOOK BACK is read whole, once (`forks`, kept): did a second program write into it? That look goes page by page. A line
   *  past the long bound is none of a chain: about such a one a rewind is not found here */
  function backsOf(s, ent, c) {
    const rows = c.rows.filter((r) => !r.side), events = rows.map((r, i) => ({ ...r, next: rows[i + 1] })).filter((r) => r.rewound || saysNoLeaf({ ...r, type: r.kind })), key = `${ent.totalLines}:${c.rows.length}`;
    if (events.every((r) => r.rewound)) return [];
    if (c.backs && c.backs.key === key) return c.backs.rows;
    const ids = idScan(s, ent), out = [], gone = [], proven = new Set(), zeros = new Set(events.filter((r) => !r.rewound).map((r) => r.line)), marks = new Set(), read = c.reads || new Map(), offs = ent.offsets, fd = fs.openSync(s.fp, 'r');
    c.reads = null;
    /** a line as a row of the chain ({ …, line, ts }), or { side }: a helper's; null: no row of it. `keep`: read once an ask */
    const at = (k, keep = true) => {
      if (read.has(k)) return read.get(k);
      const len = (k + 1 < ent.totalLines ? offs[k + 1] : ent.size) - offs[k]; let rec = null;
      if (len <= longBound() && len <= _seam.line) { const t = lineText(fd, ent, k, null, 0); try { rec = t === null ? null : JSON.parse(t.trim()); } catch { } }
      const r = chainRow(rec), x = r ? { ...r, line: k, ts: typeof rec.timestamp === 'string' ? rec.timestamp : null } : rec && (rec.isSidechain || rec.parent_tool_use_id) ? { side: true } : null;
      if (keep) read.set(k, x);
      return x;
    };
    /** the lines above `to` whose record has this id, ascending */
    const linesOf = (uuid, to) => { const h = hash32(uuid), all = []; for (let i = 0, n = upper(ids.line, to - 1, 0, ids.n); i < n; i++) if (ids.hash[i] === h && (at(ids.line[i]) || {}).uuid === uuid) all.push(ids.line[i]); return all; };
    const last = (list) => (list.length ? list[list.length - 1] : -1), over = (l) => gone.find(([from, to]) => l >= from && l < to), placeOf = (uuid, to) => { const all = linesOf(uuid, to), stand = all.filter((l) => !over(l)); return last(stand.length ? stand : all); }, again = (r) => linesOf(r.uuid, r.line).length > 0;   // (`again`: a row written a second time)
    /** is line `l` the last row above `to` of those that stand: was all between the two taken back? */
    const standsLast = (l, to) => { for (let k = l + 1; k < to; k++) { const g = over(k); if (g) { k = g[1] - 1; continue; } if ((at(k) || {}).uuid) return false; } return true; };
    /** the first message of the person's behind line `l` and above `to`, of those that stand */
    const behind = (l, to) => { for (let k = l + 1; k < to; k++) { const g = over(k); if (g) { k = g[1] - 1; continue; } const r = at(k); if (r && r.said) return r; } return null; };
    /** the rows between two lines that hang on another than the last one → [line, the line it hangs on, is it an answer], but for the results of calls made side by side */
    const forksIn = (from, to) => {
      const key = `${from}:${to}`, x = c.forks.get(key) || { k: from + 1, prev: from < 0 ? null : at(from).uuid, said: -1, near: [], out: [] };
      c.forks.set(key, x);
      for (let n = 0; x.k < to; n++) {
        if (n && pageSpent()) { c.reads = read; account(s); throw more(offs[x.k], ent.size); }
        const g = over(x.k); if (g) { x.k = g[1]; x.prev = null; continue; }   // what an earlier rewind took back is not read again
        const r = at(x.k++, false);
        if (!r || !r.uuid) continue;
        if (r.parent !== null && r.parent !== x.prev) {
          const beside = x.near.findLast(([u]) => u === r.parent), l = beside ? beside[1] : placeOf(r.parent, r.line);
          if (l >= 0 && (!r.answer || l < from || x.said > l) && !again(r)) x.out.push([r.line, l, r.answer]);
        }
        x.prev = r.uuid; x.near.push([r.uuid, r.line]); if (x.near.length > NEAR_ROWS) x.near.shift();
        if (r.said) x.said = r.line;
      }
      x.near = [];
      return x.out;
    };
    /** did two programs write between the two? (src/rewind-cut.js Chain `marks`) A mark that is known already is enough: what no rewind took back is not read again for each press over it either */
    const twoWrote = (from, to) => {
      for (const k of marks) if (k > from && k < to && !over(k)) return true;
      const here = forksIn(from, to).filter(([k, l, answer]) => !proven.has(k) && !over(k) && (answer ? !!behind(l, k) : !standsLast(l, k))); for (const [k] of here) marks.add(k);
      return here.length > 0;
    };
    /** is the row behind this rewind of ours the program's word that it was not made (src/message-manager.js _namesThePendingCut)? Only a helper's rows stand between the two */
    const healed = (e, from) => { const n = e.next; if (!n || n.kind !== 'last-prompt' || !n.explicit || n.rewound || !n.leafUuid || n.line - e.line > BACK_LINES) return false; for (let k = e.line + 1; k < n.line; k++) if (!(at(k) || {}).side) return false; return last(linesOf(n.leafUuid, e.line)) >= from; };
    try {
      for (const e of events) {
        if (e.rewound) {   // a rewind of ours: what it took back is no part of the chain. Not where it was not made, nor of its twin
          const all = e.cutUuid || e.leafUuid ? linesOf(e.cutUuid || e.leafUuid, e.line) : [], from = e.cutUuid ? all.find((l) => !over(l)) ?? last(all) : e.leafUuid ? (all.length ? placeOf(e.leafUuid, e.line) + 1 : -1) : e.hasLeaf ? 0 : -1;
          if (from >= 0 && !over(from) && behind(from - 1, e.line) && !healed(e, from)) gone.push([from, e.line]);
          continue;
        }
        // the proof of a rewind: the rows since the last answer or the last proof, and the one above them, read as the chain reads them
        const near = []; let w = null, i = 0;
        for (let k = e.line - 1, last = false; k >= 0 && e.line - k <= BACK_LINES; k--) { if (zeros.has(k)) { last = true; continue; } const r = at(k); if (r && r.uuid) near.unshift(r); if (r && (r.answer || (last && r.uuid))) break; }
        /** may near[n] be the first row after the press → the wait it begins, or null */
        const waits = (n) => {
          const r = near[n], next = !r.parent || r.parent === near[n - 1].uuid;
          if (r.answer || over(r.line) || (next && !r.first)) return null;
          const l = next ? -1 : placeOf(r.parent, r.line), first = !next && l < 0 ? null : behind(l, r.line);
          if ((next ? !first : l < 0 || standsLast(l, r.line)) || again(r)) return null;
          return { r, l, kept: next ? null : r.parent, first: first && (next || (first.parent === r.parent && (!r.first || first.turn < 2))) ? first : null };
        };
        for (i = near.length - 1; i > 0 && !w; i--) w = waits(i);   // (the newest one)
        if (!w || !w.first) continue;
        let two = false;   // one on nothing that waited till then: the other program's own press
        if (w.kept !== null) for (let n = near.indexOf(w.r) - 1; n > 0; n--) { const x = waits(n); if (x && x.r.parent === null) { two = x.r.line > w.l; break; } }
        if (two || twoWrote(w.l, w.r.line)) { if (w.kept === null) marks.add(w.r.line); continue; }   // (one on an older row is among the forks as it is)
        proven.add(w.r.line);
        const { type, behind: row, ...f } = rowOfChain({ target: w.first.uuid, kept: w.kept, row: w.r.uuid });
        out.push({ line: w.r.line, kind: type, rewound: true, explicit: false, cutUuid: f.cutUuid, hasLeaf: true, leafUuid: f.leafUuid, side: false, ts: w.r.ts, behind: row });
        gone.push([w.l + 1, w.r.line]);
      }
    } finally { fs.closeSync(fd); }
    c.backs = { key, rows: out }; account(s);
    return out;
  }
  /** THE CUTS (new): every row of the cut kinds, its own facts by line, in line order — or FOLD_MORE under a page */
  function cuts(fp) {
    fp = keyOf(fp);
    const ent = index(fp), s = sets.get(fp);
    const c = s.cuts || (s.cuts = { to: 0, rows: [], backs: null, forks: new Map(), reads: null, pend: [], unjudged: new Set(), later: new Map(), retried: new Set(), call: null });
    againAtNewCall(c, ent);
    const handle = (k, text) => {
      if (text === null) { c.unjudged.add(k); return; }
      let rec; try { rec = JSON.parse(text.trim()); } catch { return; }
      const f = cutFacts(rec); if (f) insertByLine(c.rows, { line: k, ...f });
    };
    walk(s, ent, c, CUT_NEEDLES.map((x) => Buffer.from(x)), handle, 'cut');
    drainInline(s, ent, c, handle);
    account(s);
    if (c.pend.length) throw more(ent.size, ent.size, c.pend.slice());
    const out = [...c.rows, ...backsOf(s, ent, c)].sort((x, y) => x.line - y.line);
    if (c.unjudged.size) out.unjudged = { code: UNJUDGED, lines: [...c.unjudged].sort((x, y) => x - y) };
    return out;
  }

  /** r7846 (a): A DEADLINE THAT ONLY PASSES THROUGH costs no turn for the fold's life — a long line whose judge met its deadline is said
   *  UNJUDGED in that call's answer and asked ONCE more at the next call (the driver stamps each call; its own pages never re-ask); a
   *  second deadline leaves it unjudged, said */
  function againAtNewCall(f, ent) {
    if (!_page || _page.call == null || f.call === _page.call) return;
    f.call = _page.call;
    for (const [line, p] of f.later) { f.unjudged.delete(line); f.retried.add(line); if (line < ent.totalLines) f.pend.push(p); }
    f.later.clear();
  }
  /** the long lines' answers from their road (the driver's `put`): kept by line, never parsed again (a turn's under its signature) */
  function put(fp, answers) {
    const s = sets.get(keyOf(fp));
    if (!s || !Array.isArray(answers)) return;
    for (const a of answers) {
      if (!a || typeof a.line !== 'number') continue;
      const f = a.kind === 'cut' ? s.cuts : s.turns;
      if (!f) continue;
      const i = f.pend.findIndex((p) => p.line === a.line);
      if (i < 0) continue;
      const p = f.pend.splice(i, 1)[0];
      stats.longJudged++;
      if (a.unjudged) { f.unjudged.add(a.line); if (a.why === 'deadline' && !f.retried.has(a.line)) f.later.set(a.line, p); continue; }   // r7846 (a): a deadline's line asked once more at the next call
      if (a.kind === 'cut') { if (a.cut) insertByLine(f.rows, { line: a.line, ...a.cut }); continue; }
      if (a.cand && a.sig !== f.sig) { f.pend.push(p); continue; }   // judged under other rows: asked again
      f.longs.set(a.line, { cand: !!a.cand });
      if (a.turn) insertByLine(f.ri >= 0 && f.relist ? f.relist : f.list, a.turn);   // during a re-judge: into the list being made
    }
    account(s);
  }

  /** THE ID COLUMN (E4, 主开发 r8146 / r8154; the plan check's find 32). Every `"uuid":"<36>"` a line's bytes carry — the record's own
   *  and any nested one (a tool's result, a tombstone's inner message) — kept as (u32 hash, line) in two typed arrays, line-ascending,
   *  grown by doubling and counted exactly. It is built by a RAW byte scan from `c.to` (windows of whole lines; a line longer than a
   *  window scanned in windows that overlap by the needle and a uuid, paged with its cursor) — no decode, no parse — and extended by
   *  appended lines as the index is. The column is a SUPERSET: `idLines` answers only lines whose own top-level uuid is the one asked */
  const ID_NEEDLE = Buffer.from('"uuid":"');
  const UUID_SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;
  function idScan(s, ent) {
    const c = s.ids || (s.ids = { to: 0, n: 0, hash: new Uint32Array(4096), line: new Uint32Array(4096), probe: null, pend: [] });
    if (c.to >= ent.totalLines) return c;
    const offs = ent.offsets, total = ent.totalLines, size = ent.size, keep = ID_NEEDLE.length + 36;
    const endOf = (k) => (k + 1 < total ? offs[k + 1] : size);
    const add = (h, k) => {
      if (c.n === c.hash.length) { const h2 = new Uint32Array(c.hash.length * 2), l2 = new Uint32Array(c.line.length * 2); h2.set(c.hash); l2.set(c.line); c.hash = h2; c.line = l2; account(s); }
      c.hash[c.n] = h; c.line[c.n++] = k;
    };
    const take = (v, q, k) => { const u = v.toString('latin1', q + ID_NEEDLE.length, q + keep); if (UUID_SHAPE.test(u)) add(hash32(u), k); };
    const fd = fs.openSync(s.fp, 'r');
    try {
      while (c.to < total) {
        if (pageSpent()) throw more(offs[c.to], size);
        const b = chunkBuf(), a = offs[c.to];
        let j = c.to; while (j < total && endOf(j) - a <= b.length) j++;
        if (j === c.to) {   // one line longer than a window: its bytes in windows; a hit is taken in the window where it STARTS before the overlap
          const len = endOf(j) - a;
          for (let p = c.probe && c.probe.line === j ? c.probe.p : a; ;) {
            if (p > a && pageSpent()) { c.probe = { line: j, p }; throw more(p, a + len); }
            const want = Math.min(b.length, a + len - p), got = readFully(fd, b, p, want);
            if (got < want) throw short('a long line', p, want, got);
            const v = got === b.length ? b : b.subarray(0, got), last = p + got >= a + len;
            spend(got); stats.bytesRead += got;
            for (let q = v.indexOf(ID_NEEDLE); q !== -1; q = v.indexOf(ID_NEEDLE, q + 1)) { if (q + keep > v.length) break; if (!last && q >= got - keep) break; take(v, q, j); }
            if (last) break;
            p += Math.max(1, got - keep);
          }
          c.probe = null; c.to = j + 1; continue;
        }
        const L = endOf(j - 1) - a, got = readFully(fd, b, a, L); spend(got); stats.bytesRead += got;
        if (got < L) throw short('a window of lines (the id column)', a, L, got);   // r7299 (1): its lines are not read
        const v = got === b.length ? b : b.subarray(0, got);
        for (let q = v.indexOf(ID_NEEDLE); q !== -1; q = v.indexOf(ID_NEEDLE, q + 1)) if (q + keep <= v.length) take(v, q, upper(offs, a + q, c.to, j) - 1);
        c.to = j;
      }
    } finally { fs.closeSync(fd); }
    account(s);
    return c;
  }
  /** a uuid → the lines whose RECORD carries it as its OWN top-level uuid, ascending (a hash collision and a nested uuid are never an
   *  answer) — or FOLD_MORE under a page while the column is built. A candidate line past the long bound under a page is not parsed
   *  here: it is handed back in `long` ({line, start, end}) for the release's own road (codex foldLineJudged, kind 'id'); a line no
   *  string can hold is said by the code word UNJUDGED with its line — never guessed */
  function idLines(fp, uuid) {
    fp = keyOf(fp);
    const want = String(uuid || '');
    const ent = index(fp), s = sets.get(fp);
    const c = idScan(s, ent);
    const h = hash32(want), out = [], unjudged = [], long = [], seen = new Set();
    const fd = fs.openSync(s.fp, 'r');
    try {
      for (let i = 0; i < c.n; i++) {
        if (c.hash[i] !== h) continue;
        const k = c.line[i]; if (seen.has(k) || k >= ent.totalLines) continue; seen.add(k);
        const len = (k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size) - ent.offsets[k];
        if (len > _seam.line) { unjudged.push(k); continue; }   // r9225 (2): past the LINE BOUND — never read, never parsed (said by the code word)
        if (_page && len > longBound()) { long.push({ line: k, start: ent.offsets[k], end: ent.offsets[k] + len }); continue; }
        const text = lineText(fd, ent, k, null, 0);
        if (text === null) { unjudged.push(k); continue; }
        let rec; try { rec = JSON.parse(text.trim()); } catch { continue; }
        if (rec && typeof rec === 'object' && !Array.isArray(rec) && rec.uuid === want) out.push(k);
      }
    } finally { fs.closeSync(fd); }
    out.sort((x, y) => x - y);
    if (long.length) out.long = long.sort((x, y) => x.line - y.line);
    if (unjudged.length) out.unjudged = { code: UNJUDGED, lines: unjudged.sort((x, y) => x - y) };
    return out;
  }

  /** THE SECOND PLACES (row B-54e3, 主开发 r16307: a record is read once). A program that goes on with a conversation writes a stretch of its file again, record ids and all.
   *  → { to, byte, runs, fid, size }: `runs` = [the later line, its record's first line, how many so in a row, …] by the later line; `to` = the line up to which it is told, never one
   *  still being written, `byte` = where that line begins (a reader's check that the file is this one still). HOW: an id that stands on two lines or more (the id column), each of those lines read and compared by the list's own rule (sameRecord), never by the id
   *  alone; and behind such a line the rows with no id, where the same bytes stand behind the first one, before the next record with an id. A line past the long bound is
   *  judged by nobody, as in the loaded list. IT ONLY GROWS: the lines behind `to` are judged against all above them, and what was told to a line is what the whole file tells,
   *  cut there. FOLD_MORE under a page: its ids' groups are kept, and gone on with */
  function repeats(fp) {
    fp = keyOf(fp);
    const ent = index(fp), s = sets.get(fp), c = idScan(s, ent), offs = ent.offsets, end = s.tail === 0x0a ? ent.totalLines : ent.totalLines - 1;
    const R = s.rep || (s.rep = { to: 0, pairs: new Uint32Array(0), found: [], todo: null, gi: 0, end: 0 });
    const laterAt = (k) => { let lo = 0, hi = R.pairs.length >> 1; while (lo < hi) { const m = (lo + hi) >>> 1; if (R.pairs[2 * m] < k) lo = m + 1; else hi = m; } return 2 * lo < R.pairs.length && R.pairs[2 * lo] === k ? R.pairs[2 * lo + 1] : -1; };   // a line told already → its first one, or -1
    if (!R.todo && R.to < end) { R.todo = twiceIn(c, R.to, end); R.gi = 0; R.end = end; R.found = []; account(s); }
    if (R.todo) {
      const fd = fs.openSync(s.fp, 'r');
      const words = (k) => { const len = (k + 1 < ent.totalLines ? offs[k + 1] : ent.size) - offs[k]; return len > longBound() || len > _seam.line ? null : lineText(fd, ent, k, null, 0); };   // the bound of a line holds with a page and without: one answer
      const hasId = (k) => { const i = upper(c.line, k, 0, c.n); return i > 0 && c.line[i - 1] === k; };
      /** the rows with no id right behind a line, those of a line `from` on: [their line, their words] */
      const rowsBehind = (k, from = 0) => { const out = []; for (let j = k + 1; j < R.end && !hasId(j); j++) { if (j < from) continue; const t = words(j); if (t && t.trim()) out.push([j, t.trim()]); } return out; };
      const tell = (later, first, from = 0) => { if (from === 0) R.found.push([later, first]); const rows = rowsBehind(later, from); if (rows.length) { const there = rowsBehind(first); for (const [j, t] of rows) { const x = there.find((y) => y[1] === t); if (x) R.found.push([j, x[0]]); } } };
      try {
        for (; R.gi < R.todo.length; R.gi++) {
          if (pageSpent()) throw more(offs[R.to], ent.size);
          const lines = R.todo[R.gi], one = new Map();   // an id → its lines that are a first place, each with its record
          for (const k of lines) {
            if (k < R.to && laterAt(k) >= 0) continue;
            const t = words(k); let rec = null; if (t !== null) try { rec = JSON.parse(t.trim()); } catch { }
            if (!rec || typeof rec !== 'object' || typeof rec.uuid !== 'string') continue;   // the id column holds the nested ones too
            const firsts = one.get(rec.uuid) || [], at = k < R.to ? undefined : firsts.find((x) => sameRecord(x.rec, rec));
            if (at) tell(k, at.k); else { firsts.push({ k, rec }); one.set(rec.uuid, firsts); }
          }
        }
        // rows with no id written since behind the last line that was told: they go with it
        const i = upper(c.line, R.to - 1, 0, c.n), edge = R.to > 0 && i > 0 ? c.line[i - 1] : -1, first = edge >= 0 ? laterAt(edge) : -1;
        if (first >= 0) tell(edge, first, R.to);
      } finally { fs.closeSync(fd); }
      const found = R.found.sort((a, b) => a[0] - b[0]).filter((x, i, l) => !i || x[0] !== l[i - 1][0]);   // two lines that share two ids (one of them nested) are found once for each
      const all = new Uint32Array(R.pairs.length + 2 * found.length); all.set(R.pairs); found.forEach((x, i) => { all[R.pairs.length + 2 * i] = x[0]; all[R.pairs.length + 2 * i + 1] = x[1]; });
      R.pairs = all; R.to = R.end; R.todo = null; R.found = [];
      account(s);
    }
    return { to: R.to, byte: R.to < ent.totalLines ? offs[R.to] : ent.size, runs: runsOf(R.pairs), fid: { dev: s.dev, ino: s.ino }, size: ent.size };
  }

  /** THE RESULT COLUMN (主开发 r10436 / r10571 / r10682, lane lg-rewind): E1's slab draws a call whose result lies past its last line with
   *  that result, as the whole conversion draws it. Every `"tool_use_id":"<id>"` a line's bytes carry is kept as (u32 hash of the id,
   *  line) in two typed arrays — 8 bytes an entry, NO TEXT: the column is no resident history — line-ascending, grown by doubling and
   *  counted exactly in this worker's budget FROM ITS MAKING, built by the id column's own raw byte scan (windows of whole lines; a line
   *  longer than a window in overlapping windows, paged with its cursor), and DROPPED with the file's state (a file replaced or cut — its
   *  device, inode, first bytes, an earlier time, a shorter size — is another file: index(fp)). r10682 R4: the column is the SEGMENT
   *  of lines from the ask's own line (`from`), and its scan STOPS WHERE THE ASK IS ANSWERED (every asked id confirmed by its read-back):
   *  an ask inside the segment goes on where it stopped; an ask outside it begins it again at its own line; only a call nothing answers
   *  is followed to the file's end */
  const RES_NEEDLE = Buffer.from('"tool_use_id":"');
  const RES_ID_MAX = 128;   // a tool id's longest form kept (toolu_…, call_…); one longer is no id this column keeps
  /** ONE STEP of the column's scan from its cursor: one window of whole lines, or one line longer than a window (its windows overlap),
   *  never past `end` (the stretch before the column stops at its first line). r10747 (1): a page's FIRST step is taken whatever the
   *  candidates' read-backs spent of the page — every page moves the scan (a page never spent on reads alone, asked again for ever) */
  function resStep(s, ent, c, fd, first = false, end = ent.totalLines) {
    const offs = ent.offsets, total = ent.totalLines, size = ent.size, lap = RES_NEEDLE.length + RES_ID_MAX + 1;   // lap: the windows' overlap — an id begun in it is taken in the next window
    const endOf = (k) => (k + 1 < total ? offs[k + 1] : size);
    const add = (h, k) => {
      if (c.n === c.hash.length) { const h2 = new Uint32Array(c.hash.length * 2), l2 = new Uint32Array(c.line.length * 2); h2.set(c.hash); l2.set(c.line); c.hash = h2; c.line = l2; account(s); }
      c.hash[c.n] = h; c.line[c.n++] = k;
    };
    const take = (v, q, k) => { const a = q + RES_NEEDLE.length, e = v.indexOf(0x22, a); if (e > a && e - a <= RES_ID_MAX) add(hash32(v.toString('latin1', a, e)), k); };
    if (!first && pageSpent()) throw more(offs[c.to], size);
    const b = chunkBuf(), a = offs[c.to];
    let j = c.to; while (j < end && endOf(j) - a <= b.length) j++;
    if (j === c.to) {   // one line longer than a window: its bytes in windows; a hit is taken in the window where it STARTS before the overlap
      const len = endOf(j) - a;
      for (let p = c.probe && c.probe.line === j ? c.probe.p : a; ;) {
        if (p > a && pageSpent()) { c.probe = { line: j, p }; throw more(p, a + len); }
        const want = Math.min(b.length, a + len - p), got = readFully(fd, b, p, want);
        if (got < want) throw short('a long line (the result column)', p, want, got);
        const v = got === b.length ? b : b.subarray(0, got), last = p + got >= a + len;
        spend(got); stats.bytesRead += got;
        for (let q = v.indexOf(RES_NEEDLE); q !== -1; q = v.indexOf(RES_NEEDLE, q + 1)) { if (!last && q >= got - lap) break; take(v, q, j); }
        if (last) break;
        p += Math.max(1, got - lap);
      }
      c.probe = null; c.to = j + 1; return;
    }
    const L = endOf(j - 1) - a, got = readFully(fd, b, a, L); spend(got); stats.bytesRead += got;
    if (got < L) throw short('a window of lines (the result column)', a, L, got);
    const v = got === b.length ? b : b.subarray(0, got);   // whole lines: an id is whole inside its own line
    for (let q = v.indexOf(RES_NEEDLE); q !== -1; q = v.indexOf(RES_NEEDLE, q + 1)) take(v, q, upper(offs, a + q, c.to, j) - 1);
    c.to = j;
  }
  /** r10747 (2): the stretch scanned before the column, joined to it once it reaches the column's first line (line-ascending: the
   *  stretch's entries first) — the part already scanned is kept */
  function resJoin(s, c) {
    const p = c.pre, n = p.n + c.n; let cap = 1024; while (cap < n) cap *= 2;
    const h = new Uint32Array(cap), l = new Uint32Array(cap);
    h.set(p.hash.subarray(0, p.n)); h.set(c.hash.subarray(0, c.n), p.n); l.set(p.line.subarray(0, p.n)); l.set(c.line.subarray(0, c.n), p.n);
    c.hash = h; c.line = l; c.n = n; c.from = p.from; c.pre = null; account(s);
  }
  /** a record ANSWERS a call: a tool_result block of that very id, in a record that is no sidechain's (a helper's own conversation) */
  const answers = (rec, id) => !!rec && typeof rec === 'object' && !Array.isArray(rec) && !rec.isSidechain && !rec.parent_tool_use_id && !!rec.message
    && Array.isArray(rec.message.content) && rec.message.content.some((x) => !!x && x.type === 'tool_result' && x.tool_use_id === id);
  /** tool ids → each one's FIRST line at or after `from` whose record ANSWERS it — every candidate READ BACK (主开发 r10571 (b)): a line
   *  the column names by a shared mark, a nested mention, a sidechain's answer is «not found there» and the next candidate is read; never
   *  another call's result. r10682 R2: a candidate whose read comes back SHORT (the file changed under it) is NOT READ — said (`short`),
   *  never «running». → { found: [{ id, line, rec }], open: [ids no line answers: the scan reached the end], unread: [{ id, lines }]
   *  (only candidates past the line bound: never read — the whole conversion draws such a line «not read» too), short: [ids], scannedTo }
   *  — or FOLD_MORE under a page while the scan goes on (the next ask goes on where this one stopped) */
  function resLines(fp, ids, from = 0) {
    fp = keyOf(fp);
    const want = [...new Set((Array.isArray(ids) ? ids : []).map(String).filter((x) => x.length > 0 && x.length <= RES_ID_MAX))];
    const ent = index(fp), s = sets.get(fp), start = Math.max(0, Math.min(Number(from) || 0, ent.totalLines));
    const col = (at) => ({ from: at, to: at, n: 0, hash: new Uint32Array(1024), line: new Uint32Array(1024), probe: null });
    let c = s.res;
    // r10747 (2): an ask past the column's end (a newer page) begins it again at its own line; an ask BEFORE its first line scans only the
    // stretch before it (`pre`: from that ask's line up to the column's first) and joins it — a call nothing answers is followed to the
    // file's end once, never once an older page
    if (!c || start > c.to) { c = s.res = col(start); account(s); }   // its first size counted when made
    else if (start < c.from && !(c.pre && c.pre.from <= start)) { c.pre = col(start); account(s); }
    const byHash = new Map();
    for (const id of want) { const h = hash32(id); if (!byHash.has(h)) byHash.set(h, []); byHash.get(h).push(id); }
    const found = new Map(), shortIds = new Set(), past = new Map(want.map((id) => [id, []])), tried = new Map(want.map((id) => [id, new Set()]));
    const endOf = (k) => (k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size);
    const fd = fs.openSync(s.fp, 'r');
    let paging = false;   // a page spent mid-scan: the scan is IN FLIGHT (held between its pages: inPass); any other end leaves it at rest
    let first = true;   // r10747 (1): this page's first step is taken whatever the read-backs spent
    try {
      for (const seen = new Map(); ;) {
        for (const g of c.pre ? [c.pre, c] : [c]) {
          let ci = seen.get(g) || 0;
          for (; ci < g.n; ci++) {
            const hit = byHash.get(g.hash[ci]); if (!hit) continue;
            const k = g.line[ci]; if (k < start || k >= ent.totalLines) continue;
            for (const id of hit) {
              if (found.has(id) || shortIds.has(id) || tried.get(id).has(k)) continue;
              tried.get(id).add(k);
              if (endOf(k) - ent.offsets[k] > (isMainThread ? Math.min(_seam.line, _seam.devLong) : _seam.line)) { past.get(id).push(k); continue; }   // past the LINE BOUND (in place on a machine, its long-line bound too: r10772 R4) — never read, never parsed
              let text;
              try { text = lineText(fd, ent, k, null, 0); } catch (e) { if (e && e.code === SHORT) { shortIds.add(id); continue; } throw e; }   // r10682 R2: not read, said
              if (text === null) { past.get(id).push(k); continue; }
              let rec; try { rec = JSON.parse(text.trim()); } catch { continue; }
              if (answers(rec, id)) found.set(id, { id, line: k, rec });   // read back: this very id's result
            }
          }
          seen.set(g, ci);
        }
        if (want.every((id) => found.has(id) || shortIds.has(id))) break;   // r10682 R4: answered
        if (c.pre && start < c.from) {   // r10747 (2): the stretch before the column first, up to its first line, then joined
          if (c.pre.to < c.from) { resStep(s, ent, c.pre, fd, first, c.from); first = false; continue; }
          resJoin(s, c); seen.set(c, c.n); continue;
        }
        if (c.to >= ent.totalLines) break;   // the file's end: a call nothing answers is open
        resStep(s, ent, c, fd, first); first = false;
      }
    } catch (e) { paging = !!e && e.code === MORE; throw e; } finally { c.busy = paging; fs.closeSync(fd); }
    account(s);
    const open = [], unread = [];
    for (const id of want) { if (found.has(id) || shortIds.has(id)) continue; const p2 = past.get(id); if (p2.length) unread.push({ id, lines: p2 }); else open.push(id); }
    return { found: want.filter((id) => found.has(id)).map((id) => found.get(id)), open, unread, short: [...shortIds], scannedTo: c.to };
  }

  /** E7 STEP THREE (主开发 r10702: law 2, and the coordinator's law 1): THE KEYS OF THE APPENDED LINES, READ BACK — for the cards a conversation holds
   *  with no line, each asked by its OWN key (`keys`: [{k:'u', v: uuid} | {k:'t', v: a tool_use id} | {k:'m', v: a message id, b: the
   *  card's block {type, len, head}}]), the lines from `from` to the end are walked for those keys' raw needles only (no column: the
   *  walk answers and forgets — nothing kept with the file's size), and each candidate line is PARSED and kept only when its record
   *  carries that very key: u → its own top-level uuid; t → a tool_use block of its message with that id; m → its message's id AND a
   *  content block of the same type, length and head (no order of records is assumed: a message whose blocks two records could hold
   *  is found twice). ONE RECORD WRITTEN AGAIN (src/read-once.js sameRecord: a program that goes on with a conversation writes a stretch of it once more) is one record: its first line from the walk's start on, which is
   *  where a list that begins there draws it. → { lines: {i: line} for a key ONE record holds, bytes: {i: the byte that line begins at}, twice: [i], long: [i] (a candidate past the long bound under a
   *  page: not parsed here, no line), unjudged: [i] (past the line bound), total, fid } — or FOLD_MORE under a page (its cursor kept by
   *  the ask's own signature until the ask ends) */
  function keysAt(fp, { from = 0, fromByte = null, ino = null, keys = [] } = {}) {
    fp = keyOf(fp);
    const ks = (Array.isArray(keys) ? keys : []).slice(0, KEYS_MAX).map((x) => ({ k: x && x.k, v: String((x && x.v) || '').slice(0, KEY_MAX), b: x && x.b && typeof x.b === 'object' ? x.b : null }))
      .filter((x) => x.v && NEEDLE[x.k]);
    const ent = index(fp), s = sets.get(fp), total = ent.totalLines, offs = ent.offsets, size = ent.size;
    // THE FILE'S MARK (law 1): a stamp's inode that is not this file's — the file under the hub's resident moved (an adopted fork, a
    // replaced file) — places NOTHING; `fromByte` = the stamp's byte (its first kept line), else `from` (a line)
    if (ino != null && String(ino) !== String(s.ino)) return { moved: true, total, fid: { dev: s.dev, ino: s.ino } };
    const byLine = Number.isFinite(fromByte) && fromByte >= 0 ? upper(offs, fromByte - 0.5, 0, total) : (Number.isInteger(from) ? from : 0);
    const start = Math.max(0, Math.min(byLine, total));
    const sig = JSON.stringify([start, ks]);
    // 主开发 r10970 B3: ONE CURSOR A QUESTION (its signature), never one a file — two asks of one file never reset each other's place at a
    // page; the oldest of KEYS_PASSES unfinished asks is let go (an ask its driver gave up). A cursor whose ask threw stays until it is
    // evicted so (bounded at four a file)
    const KP = s.keysPass instanceof Map ? s.keysPass : (s.keysPass = new Map());
    let P = KP.get(sig);
    if (!P) { if (KP.size >= KEYS_PASSES) KP.delete(KP.keys().next().value); P = { to: start, cand: new Map() }; KP.set(sig, P); }
    const needles = ks.map((x) => Buffer.from(NEEDLE[x.k](x.v)));
    const endOf = (k) => (k + 1 < total ? offs[k + 1] : size);
    const note = (i, k) => { const l = P.cand.get(i) || []; if (!l.includes(k)) l.push(k); P.cand.set(i, l); };
    const fd = fs.openSync(s.fp, 'r');
    try {
      while (ks.length && P.to < total) {   // the raw needles' walk: windows of whole lines from the cursor
        if (pageSpent()) throw more(offs[P.to], size);
        const b = chunkBuf(), a = offs[P.to];
        let j = P.to; while (j < total && endOf(j) - a <= b.length) j++;
        if (j === P.to) {   // one line longer than a window: its bytes in windows (a page spent mid-line goes on from its cursor)
          const len = endOf(j) - a, keep = Math.max(...needles.map((x) => x.length)) - 1;
          for (let p = P.probe && P.probe.line === j ? P.probe.p : a; ;) {
            if (p > a && pageSpent()) { P.probe = { line: j, p }; throw more(p, a + len); }
            const want = Math.min(b.length, a + len - p), got = readFully(fd, b, p, want);
            if (got < want) throw short('a long line', p, want, got);
            const v = got === b.length ? b : b.subarray(0, got);
            spend(got); stats.bytesRead += got;
            for (let i = 0; i < needles.length; i++) if (v.indexOf(needles[i]) !== -1) note(i, j);
            if (p + got >= a + len) break;
            p = p + Math.max(1, got - keep);   // keysAt's own step (the windows overlap by its longest needle)
          }
          P.probe = null; P.to = j + 1; continue;
        }
        const L = endOf(j - 1) - a, got = readFully(fd, b, a, L); spend(got); stats.bytesRead += got;
        if (got < L) throw short('a window of lines (the keys)', a, L, got);
        const v = got === b.length ? b : b.subarray(0, got);
        for (let i = 0; i < needles.length; i++) for (let q = v.indexOf(needles[i]); q !== -1; q = v.indexOf(needles[i], q + 1)) note(i, upper(offs, a + q, P.to, j) - 1);
        P.to = j;
      }
      const out = { lines: {}, bytes: {}, twice: [], long: [], unjudged: [], total, fid: { dev: s.dev, ino: s.ino } };
      const recs = new Map();   // each candidate line parsed ONCE for every key it may carry (this ask's own, dropped with it)
      const recOf = (k) => {
        if (recs.has(k)) return recs.get(k);
        const len = endOf(k) - offs[k];
        let r;
        if (len > _seam.line) r = UNJ;
        else if (_page && len > longBound()) r = LONG;
        else { const text = lineText(fd, ent, k, null, 0); if (text === null) r = UNJ; else { try { r = JSON.parse(text.trim()); } catch { r = null; } } }
        recs.set(k, r);
        return r;
      };
      for (let i = 0; i < ks.length; i++) {
        const x = ks[i], held = [];
        let long = false, unj = false;
        for (const k of (P.cand.get(i) || []).sort((p, q) => p - q)) {
          const rec = recOf(k);
          if (rec === UNJ) { unj = true; continue; }
          if (rec === LONG) { long = true; continue; }
          if (carriesKey(rec, x)) held.push(k);
        }
        // a change's pointer (l) is written again with each of its steps: its card is drawn at the first. So is a record that stands on several of these lines
        const again = held.length > 1 && held.every((k) => sameRecord(recOf(held[0]), recOf(k)));
        if ((held.length === 1 || again || (held.length && x.k === 'l')) && !long && !unj) { out.lines[i] = held[0]; out.bytes[i] = offs[held[0]]; }
        else if (held.length > 1) out.twice.push(i);
        else if (long) out.long.push(i);
        else if (unj) out.unjudged.push(i);
      }
      KP.delete(sig);   // the ask ended: nothing of it kept
      return out;
    } finally { fs.closeSync(fd); }
  }

  /** THE LINES THAT BEGIN AT THESE BYTES (主开发 r18268: a load says its cards' lines, src/server/card-lines.js loadLines). A load knows the byte each record it read begins at, and not how many lines stand above its part;
   *  the line index says both, and no line is read for it. `ino`, `dev`: the file that was read; `end` { at, len }: a place in it, whose last `len` bytes are handed back beside the answer (`end`), for the asker to hold
   *  against what it read there. ANOTHER FILE, or ONE byte that begins no line now (cut short, written anew) → { moved: true }: no line of any of them, never a wrong one. A file that grew behind them answers.
   *  → { lines: [a line for each byte, in their order], end, total, fid } — or FOLD_MORE under a page */
  function linesAt(fp, { ino = null, dev = null, end = null, bytes = [] } = {}) {
    fp = keyOf(fp);
    const ent = index(fp), s = sets.get(fp), offs = ent.offsets, total = ent.totalLines, said = { total, fid: { dev: s.dev, ino: s.ino } };
    if ((ino != null && String(ino) !== String(s.ino)) || (dev != null && String(dev) !== String(s.dev)) || (end && !(end.at <= ent.size))) return { moved: true, ...said };
    const lines = new Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) { const k = upper(offs, bytes[i], 0, total) - 1; if (k < 0 || offs[k] !== bytes[i]) return { moved: true, ...said }; lines[i] = k; }
    let text = null;
    if (end) {
      const b = Buffer.alloc(Math.min(END_MAX, end.at, Math.max(0, end.len))), fd = fs.openSync(s.fp, 'r');
      try { const got = readFully(fd, b, end.at - b.length, b.length); spend(got); stats.bytesRead += got; if (got < b.length) return { moved: true, ...said }; text = b.toString('latin1'); } finally { fs.closeSync(fd); }
    }
    return { lines, end: text, ...said };
  }

  /** E8 cut (ii), the other half of unit 10 (主开发 r16001 (a)): WHERE A CARD OF NO RECORD STANDS AMONG THE LINES [0, end) — for each moment (ms) the
   *  line whose record it stands before: that line's time is at or past the moment and the time above it is not; `end` when no line's is (it
   *  stands below them all). A line that says no time (or is longer than a page parses) has the time of the nearest one above it that says one.
   *  FOUND BY HALVING, so a file of any length costs a few lines a moment, and TOTAL: one answer a moment for this file and this `end`, whoever
   *  asks — in a file whose times go back too, where several lines would do, it is always the same one. The times read are kept between the ask's
   *  pages (a fact of the file, so two asks help each other), as keysAt keeps its cursor, and forgotten when an ask ends. → { lines: [a line a moment] }, or FOLD_MORE under a page */
  function momentsAt(fp, { moments = [], end = null } = {}) {
    fp = keyOf(fp);
    const ent = index(fp), s = sets.get(fp), to = Number.isInteger(end) ? Math.max(0, Math.min(end, ent.totalLines)) : ent.totalLines;
    const own = s.momentsPass || (s.momentsPass = new Map()), fd = fs.openSync(s.fp, 'r');
    const said = (k) => {
      if (own.has(k)) return own.get(k);
      if (pageSpent()) throw more(ent.offsets[k], ent.size);
      const len = (k + 1 < ent.totalLines ? ent.offsets[k + 1] : ent.size) - ent.offsets[k];
      const text = len > _seam.line || len > longBound() ? null : lineText(fd, ent, k, null, 0);   // the bound of a line holds with a page and without: one answer
      let at = 0;
      if (text && text.includes('"timestamp"')) { try { at = Date.parse(JSON.parse(text.trim()).timestamp) || 0; } catch { at = 0; } }
      own.set(k, at);
      return at;
    };
    const timeAt = (k) => { let j = k; while (j >= 0 && !said(j)) j--; const at = j < 0 ? -1 : said(j); while (++j <= k) own.set(j, at); return at; };   // -1: no line above says one
    try {
      const lines = (Array.isArray(moments) ? moments : []).map((at) => { let lo = 0, hi = to; while (lo < hi) { const m = (lo + hi) >>> 1; if (timeAt(m) < at) lo = m + 1; else hi = m; } return lo; });
      s.momentsPass = null;
      return { lines };
    } finally { fs.closeSync(fd); }
  }

  function status(fp) {
    fp = keyOf(fp);
    let heap = null; if (readHeap) { try { heap = liveHeap(); } catch { } }   // a fold worker's own heap as law 5 judges it (r7410: the LIVE heap)
    const s = sets.get(fp);
    if (!s) return { known: false, bytes, budget: theBudget(), heap, stats: { ...stats } };
    return { known: true, indexed: { to: s.scanTo, size: s.size, lines: s.done ? s.n : null, done: s.done },
      turns: s.turns ? { to: s.turns.to, count: s.turns.list.length, pending: s.turns.pend.length, unjudged: s.turns.unjudged.size } : null,
      cuts: s.cuts ? { to: s.cuts.to, count: s.cuts.rows.length, pending: s.cuts.pend.length, unjudged: s.cuts.unjudged.size } : null,
      ids: s.ids ? { to: s.ids.to, count: s.ids.n } : null, rep: s.rep ? { to: s.rep.to, count: s.rep.pairs.length >> 1, bytes: s.rep.pairs.byteLength } : null, res: s.res ? { from: s.res.from, to: s.res.to, count: s.res.n, ...(s.res.pre ? { pre: { from: s.res.pre.from, to: s.res.pre.to, count: s.res.pre.n } } : {}), bytes: s.res.hash.byteLength + s.res.line.byteLength + 64 + (s.res.pre ? s.res.pre.hash.byteLength + s.res.pre.line.byteLength + 64 : 0) } : null, counted: s.counted, over: s.over, bytes, budget: theBudget(), heap, stats: { ...stats } };
  }

  return { index, turns, cuts, idLines, repeats, resLines, keysAt, linesAt, momentsAt, put, status, atOpEnd, stats, has: (fp) => sets.has(keyOf(fp)), bytes: () => bytes, files: () => [...sets.keys()], clear: () => { for (const s of [...sets.values()]) drop(s); } };
}

/** The ids of an id column that stand on two lines or more, one of them in [from, to): each id's lines, ascending (PURE). The new ones are sorted by their hash, and those above
 *  asked for the hashes met: no table of every id the file holds */
function twiceIn(c, from, to) {
  const lo = upper(c.line, from - 1, 0, c.n), hi = upper(c.line, to - 1, 0, c.n), keys = new BigUint64Array(hi - lo), HASH = 32n;
  for (let i = lo; i < hi; i++) keys[i - lo] = (BigInt(c.hash[i]) << HASH) | BigInt(c.line[i]);
  keys.sort();
  const hashes = new Uint32Array(keys.length), lines = new Uint32Array(keys.length); for (let i = 0; i < keys.length; i++) { hashes[i] = Number(keys[i] >> HASH); lines[i] = Number(keys[i] & 0xffffffffn); }
  const above = new Map();   // a hash of the new ones → the lines above that carry it
  for (let i = 0; i < lo; i++) { const h = c.hash[i], at = upper(hashes, h, 0, hashes.length) - 1; if (at >= 0 && hashes[at] === h) { const l = above.get(h); if (l) l.push(c.line[i]); else above.set(h, [c.line[i]]); } }
  const out = [];
  for (let i = 0; i < hashes.length;) {
    let j = i; while (j < hashes.length && hashes[j] === hashes[i]) j++;
    const all = [...new Set([...(above.get(hashes[i]) || []), ...lines.subarray(i, j)])];   // a line that carries its id twice (a nested one) is one line
    if (all.length > 1) out.push(all);
    i = j;
  }
  return out;
}
/** E7 step three (keysAt's read-back, PURE): does this RECORD carry the card's own key — u: its top-level uuid; t: a tool_use block of its
 *  message with that id; m: its message's id and a content block of the card's type with the same text length and head (`b`) */
const END_MAX = 4096;   // linesAt: the bytes of a file's end that are handed back
const KEYS_MAX = 256;
const KEY_MAX = 200;   // characters of a key
const KEYS_PASSES = 4;   // keysAt's unfinished asks kept a file (each its own cursor: 主开发 r10970 B3)
const UNJ = Symbol('unjudged'), LONG = Symbol('long');   // keysAt's two marks of a candidate line it could not parse here
function blockText(bl) { return bl && typeof bl === 'object' ? (typeof bl.text === 'string' ? bl.text : typeof bl.thinking === 'string' ? bl.thinking : null) : null; }
/** what a line that may carry the key has in it, as the CLI writes it. The last three are of cards that stand where the stream told them and wear no record's id (src/server/card-lines.js besideOf): a message of another
 *  agent by the id the CLI gave it (p) or by its own words (w: src/group-card.js recordedKeyOf), a published change by its address (l) */
const NEEDLE = Object.freeze({ u: (v) => `"uuid":"${v}"`, t: (v) => `"id":"${v}"`, m: (v) => `"id":"${v}"`, p: (v) => `"msg_id":"${v}"`, w: (v) => JSON.stringify(v).slice(1, -1), l: (v) => `"prUrl":${JSON.stringify(v).slice(0, -1)}` });
/** the words of a record that another agent's message is: the message's own, or those of one a running turn took in */
function peerWords(rec) {
  const said = rec.attachment && typeof rec.attachment === 'object' ? rec.attachment.prompt : rec.message && rec.message.content;
  return typeof said === 'string' ? said : Array.isArray(said) ? said.map((bl) => (bl && typeof bl.text === 'string' ? bl.text : '')).join('\n') : '';
}
function carriesKey(rec, x) {
  if (!rec || typeof rec !== 'object' || Array.isArray(rec) || !x) return false;
  if (x.k === 'u') return rec.uuid === x.v;
  if (x.k === 'l') return rec.type === 'pr-link' && typeof rec.prUrl === 'string' && rec.prUrl.slice(0, KEY_MAX) === x.v;
  if (x.k === 'p' || x.k === 'w') {
    const from = rec.origin || (rec.attachment && rec.attachment.origin);
    return !!from && from.kind === 'peer' && (x.k === 'p' ? from.msg_id === x.v : holdsRecorded(peerWords(rec), x));
  }
  const m = rec.message && typeof rec.message === 'object' ? rec.message : null, content = m && Array.isArray(m.content) ? m.content : [];
  if (x.k === 't') return content.some((bl) => bl && bl.type === 'tool_use' && bl.id === x.v);
  if (x.k !== 'm' || !m || m.id !== x.v) return false;
  const b = x.b;
  if (!b) return false;   // a message's card is placed only by its block (several records share a message id)
  return content.some((bl) => { const t = blockText(bl); return !!bl && bl.type === b.type && t !== null && t.length === b.len && t.slice(0, String(b.head || '').length) === String(b.head || ''); });
}

/** ONE PAGE of a fold op (transcript-worker.js runOp's head, via codex.js pagedOp): `run()` under the payload's page; FOLD_MORE ⇒
 *  the internal marker `__foldMore` (the driver asks again); a turn list carrying UNJUDGED crosses as `__turns` (a structured clone
 *  drops an array's own field). Never an error: «fold_more» reaches no page, no agent and no older caller (r7106 (1)). */
function paged(store, payload, run) {
  const p = payload.page || PAGE, prev = _page, before = store.bytes();
  _page = { bytes: Math.max(1, Number(p.bytes) || PAGE.bytes), ms: Math.max(1, Number(p.ms) || PAGE.ms), t0: clock(), used: 0,
    chunk: Number(p.chunk) > 0 ? Number(p.chunk) : 0, long: Number(p.long) > 0 ? Number(p.long) : 0, holdMs: Number(p.holdMs) > 0 ? Math.min(Number(p.holdMs), 30000) : 0,
    call: payload.call != null ? payload.call : null };   // r7846 (a): the driver's call this page belongs to
  try {
    const out = run();
    const r = out && out.result;
    if (Array.isArray(r) && r.unjudged) return { result: { __turns: r.slice(), unjudged: r.unjudged } };
    return out;
  } catch (e) {
    if (e && e.code === MORE) { store.stats.pages++; return { result: { __foldMore: { pos: e.pos, size: e.size, long: e.long || null, ...(Number.isFinite(e.walked) ? { walked: e.walked } : {}) } } }; }
    throw e;
  } finally { _page = prev; store.atOpEnd(store.bytes() > before); }
}

/** a fold's turn list → a range [from, to): the number of the turns before it (its base) and the turns in it */
function turnsIn(list, from = 0, to = Infinity) {
  const lo = upper(list, from - 0.5, 0, list.length, 'line'), hi = upper(list, to - 0.5, lo, list.length, 'line');
  return { base: lo, turns: list.slice(lo, hi), ...(list.unjudged ? { unjudged: list.unjudged } : {}) };
}

module.exports = { create, paged, turnsIn, twiceIn, cutFacts, laneOf, laneKeyOf, hash32, PAGE, DEVICE_PAGE, CHUNK, LONG_LINE, LINE_BOUND, DEVICE_LONG, BUDGET, DEVICE_BUDGET, BOUND, FOLD_OPS, MORE, SHORT, UNJUDGED, CUT_NEEDLES, more, _setForTest };   // `more`: E4's convert op ends its page with the same word
