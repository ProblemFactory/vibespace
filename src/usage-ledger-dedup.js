'use strict';
/**
 * THE LEDGER'S SHAPE + THE STREAMING DEDUP (lane ledger-dedup-law, B-7f9e). A fleet instance's monthly shard reached
 * 23.8 GiB, an estimated ≥ 95 % of it the same harvest window appended again at every harvest (its device cursor was never
 * committed). The readers deduplicate by rid at READ time, so the totals stayed right while the file grew without bound —
 * and a probe that read it whole took the container down. One module owns the two things that look at a shard as a FILE,
 * so the boot migration, the growth alarm (src/usage-history.js F4) and their suite share one spelling:
 *
 *   · shapeOf(file) — THE SAMPLED SHAPE: size, and the rows / unique-rid ratio over SAMPLES windows of SAMPLE_BYTES spread
 *     evenly across the file, counted as ONE union (a re-emitted window repeats its rids far apart: every sample of the
 *     23.8 GiB shard began at the same ts, while the rows inside one sample were unique — a per-window count reads ~1.0 on
 *     a file that is 20× its unique rows). Bounded: ≤ SAMPLES × SAMPLE_BYTES read, never the whole file; one reused buffer.
 *   · dedupSteps(file) — THE STREAMING DEDUP by rid, keeping the FIRST row (the ledger cache's read-time rule, so every
 *     reader's totals are unchanged): one read step per next(), the caller drives it (runStepped: slices of ≤ SLICE_MS on
 *     the loop — the boot law). It writes `<file>.dedup-tmp` and renames it in; a stale tmp (a restart mid-way) is
 *     discarded at the start, so the run resumes from the beginning of the shard it was on. Rows without a rid are kept.
 *     The rid map is bounded (MAX_IDS): past it the pass starts over as two passes over the halves of the shard's ts range
 *     (a re-emitted row keeps its own time, `mts` where the ledger moved it, else `ts`: every copy of a rid lies in the same half), halving again as needed. Appends that
 *     land during the pass are caught up, and the last catch-up + the rename are ONE synchronous step taken in the shard's
 *     lane (`turn`, ShardLanes below: every append of a serving hub goes through it, off the loop since B-574d), so no
 *     append is in flight there and none can land between the last read and the rename. Without `turn` nobody else appends.
 *     NEVER DESTROY: a removed copy whose bytes differ from the row kept for its rid (an ingest that baked another account
 *     into a later copy) goes to `<archiveDir>/usage-ledger-dedup-<shard>.ndjson` first; byte-identical copies carry nothing
 *     the kept row does not.
 *   · class ShardLanes — THE SHARDS' APPENDS OFF THE LOOP: one lane a shard, each append landed (written and synced) before it
 *     answers.
 * The suite drives it on a sparse fixture; the cold worker never loads it.
 */
const fs = require('fs');
const path = require('path');
const { readExactSync, readExact: readExactAsync } = require('./read-exact.js');   // r7700 / r7712: the hub's one counted reader — this file's reads moved onto it by the unit that touched it (record 3128's hole, lane hub-loop-stalls)
const { syncUnsupportedLands } = require('./fd-close.js');   // the tree's one word for a file system that does no sync
const { record, enabled } = require('./timed-sync.js');      // an append's time, under its row's name

const STEP_BYTES = 1024 * 1024;        // one read step (the warm's MiB)
const LINE_MAX = STEP_BYTES;           // no ledger row is near a MiB: bytes with no newline within it are no row (a sparse /
                                       // zero-filled region) — stepped over, never read whole (the allocation stays ≤ a step)
const SAMPLES = 16;                    // shapeOf: windows across the file…
const SAMPLE_BYTES = 1024 * 1024;      // …of a MiB each
const MAX_IDS = 5e6;                   // the rid map's bound (≈ 10⁵ unique rids a month in practice)
const SLICE_MS = 40;                   // runStepped: the most one loop turn spends (the boot law is 250 ms)
const CATCHUP_SYNC_MAX = 8 * STEP_BYTES; // the last catch-up (rows appended during the pass) is read in ONE step when ≤ this
const ARCHIVE_MAX_BYTES = 256 * 1024 * 1024; // differing copies archived per shard; past it a differing copy is KEPT in the shard (never destroyed, never unbounded)
const APPEND_SLOW_MS = 10e3;           // an append to a shard still waiting past this is said (the hold road's HOLD_SLOW_MS)
const TMP_SUFFIX = '.dedup-tmp';
const SHARD_RE = /^events-\d{4}-\d{2}\.ndjson$/;
const RID_HEAD = Buffer.from('{"rid":"');

/** The rid of one ledger line [a, b) of `buf` (no newline), or null (no rid / not JSON). The rows are JSON.stringify of an
 *  object whose first key is `rid` (both writers), so the fast path reads it without parsing; anything else is parsed. A WHOLE ROW ENDS
 *  WITH ITS BRACE: half a row (an append cut short, then given a line end by the next one) starts with the same bytes and holds no
 *  request — read by its first key it made the whole row sent again «a duplicate», in no reader's sum (B-574d). */
function ridAt(buf, a, b) {
  while (a < b && buf[a] === 0) a++; // a zero-filled gap (a sparse or crash-truncated file) glued to the row's start
  if (buf[b - 1] === 125 && b - a > RID_HEAD.length && buf.compare(RID_HEAD, 0, RID_HEAD.length, a, a + RID_HEAD.length) === 0) {
    const s = a + RID_HEAD.length, line = buf.subarray(s, b);
    const q = line.indexOf(34); // the closing quote
    if (q > 0) { const bs = line.indexOf(92); if (bs < 0 || bs > q) return buf.toString('utf8', s, s + q); }
  }
  if (buf.subarray(a, b).indexOf('"rid"') < 0) return null;
  try { const r = JSON.parse(buf.toString('utf8', a, b)); return r && typeof r.rid === 'string' && r.rid ? r.rid : null; } catch { return null; }
}
const TS_KEY = Buffer.from('"ts":'), OWN_KEY = Buffer.from('"mts":');
/** The row's own time of one ledger line (row B-4276: `mts`, a paired machine's, where the ledger moved the row; else `ts`), NaN when unreadable: the `"ts":<number>` key near the row's head (both writers put it
 *  among the first keys), else the row parsed. */
function tsAt(buf, a, b) {
  while (a < b && buf[a] === 0) a++;
  const head = buf.subarray(a, Math.min(b, a + 512)), m = head.indexOf(OWN_KEY), k = m >= 0 ? m : head.indexOf(TS_KEY);
  if (k >= 0) {
    let n = 0, i = k + (m >= 0 ? OWN_KEY : TS_KEY).length, digits = 0;
    for (; i < head.length && head[i] >= 48 && head[i] <= 57; i++, digits++) n = n * 10 + (head[i] - 48);
    if (digits && (i >= head.length || head[i] === 44 || head[i] === 125)) return n; // an integer ms value, then , or }
  }
  try { const r = JSON.parse(buf.toString('utf8', a, b)); return Number(r && (r.mts ?? r.ts)); } catch { return NaN; }
}
/** FNV-1a of a line's bytes — a removed copy is compared with the kept row by length + this. */
function lineHash(buf, a, b) {
  let h = 0x811c9dc5;
  for (let i = a; i < b; i++) { h ^= buf[i]; h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
/** The host a row came from: `h:<host>:…` rids are a remote machine's, every other row is this machine's (`local`). */
function hostOfRid(rid) {
  if (typeof rid !== 'string' || !rid.startsWith('h:')) return 'local';
  const c = rid.indexOf(':', 2);
  return c > 2 ? rid.slice(2, c) : rid.slice(2);
}
const shapeRow = (out, seen, perHost, rid) => { out.rows++; seen.add(rid); const h = hostOfRid(rid); perHost.set(h, (perHost.get(h) || 0) + 1); };
const shapeEnd = (out, seen, perHost) => {
  out.unique = seen.size;
  out.ratio = out.unique ? out.rows / out.unique : null;
  out.hosts = [...perHost.entries()].map(([host, rows]) => ({ host, rows })).sort((x, y) => y.rows - x.rows);
  return out;
};

/**
 * THE SAMPLED SHAPE of one shard → { file, size, ino, mtimeMs, rows, unique, ratio, hosts: [{host, rows}], sampled,
 * windows } — `ratio` = rows / unique over the union of the windows (null when they held no row: a sparse or empty file);
 * `windows` = where each window starts, evenly from the head (0) to the tail (size − a window). A file of at most
 * SAMPLES × SAMPLE_BYTES is counted whole (exactly). Throws when the file cannot be stat'ed, or (r7308) when a read of it answers short (ESHORTREAD: «not read»; both callers catch it). A sample of windows sees
 * a repeat only when both copies fall in it — a re-sent window far from its first copy reads ≈ 1× here, so the ingest
 * judges by its index's exact count once it has read the shard (usage-history `_shapeVerdict`, lane ledger-dedup-law r2).
 */
function shapeOf(file, { samples = SAMPLES, sampleBytes = SAMPLE_BYTES } = {}) {
  const st = fs.statSync(file);
  const out = { file, size: st.size, ino: st.ino, mtimeMs: st.mtimeMs, rows: 0, unique: 0, ratio: null, hosts: [], sampled: 0, windows: [] }; // windows: where each sample starts (the head, the middle, the tail)
  const seen = new Set(), perHost = new Map();
  if (!st.size) return out;
  if (st.size <= samples * sampleBytes) {
    eachLine(file, 0, st.size, (buf, a, b) => { const rid = ridAt(buf, a, b); if (rid) shapeRow(out, seen, perHost, rid); });
    out.sampled = st.size; out.windows.push(0);
    return shapeEnd(out, seen, perHost);
  }
  const buf = Buffer.alloc(sampleBytes);
  const fd = fs.openSync(file, 'r');
  try {
    for (let k = 0; k < samples; k++) {
      const at = Math.floor(k * (st.size - sampleBytes) / (samples - 1));
      const got = readExactSync(fd, buf, 0, sampleBytes, at);   // the count is the window: only what came is used (a file shrunk under it samples less)
      if (got <= 0) continue;
      out.sampled += got; out.windows.push(at);
      // a window that does not start the file starts mid-row: its first (cut) line is skipped, and so is its last
      let a = 0;
      if (at > 0) { const nl = buf.subarray(0, got).indexOf(10); if (nl < 0) continue; a = nl + 1; }
      const end = buf.subarray(0, got).lastIndexOf(10);
      for (let p = a; p < end;) {
        const nl = buf.indexOf(10, p);
        if (nl < 0 || nl > end) break;
        if (nl > p) { const rid = ridAt(buf, p, nl); if (rid) shapeRow(out, seen, perHost, rid); }
        p = nl + 1;
      }
    }
  } finally { fs.closeSync(fd); }
  return shapeEnd(out, seen, perHost);
}
/** THE SHORT-READ LAW (主开发 r7297 / r7308 / r7322, lane card-door-in-chat): exactly `want` bytes of `fd` at `pos` into `buf`, or a
 *  throw. The read goes on to the length asked AT ITS START (a file growing under it is read no further); a zero count before
 *  it is «not read» (ESHORTREAD, naming the file), never a shorter whole: no row is judged, copied or renamed from an unread
 *  part of a buffer. → `want`. */
function readExact(fd, buf, want, pos, file) {
  const got = readExactSync(fd, buf, 0, want, pos);   // the counted reader loops to the ask or the first zero count; the count judged here
  if (got < want) throw Object.assign(new Error(`${path.basename(String(file))}: ${got} of ${want} bytes read at ${pos} — not read`), { code: 'ESHORTREAD', path: file });
  return got;
}
/** Every whole line of [from, to) of a file, read in `step`-byte slices (one reused buffer; a line longer than a slice is
 *  read whole on its own) → the place after the last whole line. `fn(buf, a, b, offset)` sees the line [a, b) of `buf`.
 *  `limit`: stop after the slice that took the read past `from + limit` (a stepped caller's step). */
function eachLine(file, from, to, fn, { step = STEP_BYTES, limit = Infinity } = {}) {
  if (to <= from) return from;
  const fd = fs.openSync(file, 'r');
  let buf = Buffer.alloc(Math.max(1, Math.min(step, to - from)));
  try {
    let pos = from;
    while (pos < to) {
      const want = Math.min(buf.length, to - pos);
      const got = readExact(fd, buf, want, pos, file);   // r7308: a short count is «not read» (it threw), never a hole stepped over
      const last = buf.subarray(0, got).lastIndexOf(10);
      if (last < 0) {
        if (pos + got >= to) break; // an unfinished last line
        if (buf.length < LINE_MAX) { buf = Buffer.alloc(Math.min(LINE_MAX, buf.length * 2)); continue; } // a line longer than the slice
        pos += got; if (pos - from >= limit) break; continue; // a MiB with no newline is no row: stepped over
      }
      for (let p = 0; p <= last;) { const nl = buf.indexOf(10, p); if (nl > p) fn(buf, p, nl, pos + p); p = nl + 1; }
      pos += last + 1;
      if (pos - from >= limit) break;
      if (buf.length > step) buf = Buffer.alloc(step);
    }
    return pos;
  } finally { fs.closeSync(fd); }
}

/** r8 (lane ledger-dedup-law): eachLine on the ASYNC road (fs.promises — libuv's pool, never the main thread: a hold's
 *  read-back and its drain) — every whole line from `from` to the end of the file, read in `step`-byte slices (a line
 *  longer than a slice is read whole, up to LINE_MAX; bytes with no newline past it are no line) → {end, lineEnd, eof}:
 *  `lineEnd` = the place after the last whole line, `end` = where a next read starts (the file's end once `eof` — a torn
 *  tail included; else `lineEnd`; r12: `tail(buf, a, b, offset)` is handed a torn tail WHOLE, at the end — its kind is the caller's grammar's; r11 answered its first 64 bytes, and the set's reader judged a record by two of them). `limit`: stop at the first line end past `from + limit` (a drain's slice). A file that
 *  does not exist → {end: from, lineEnd: from, eof: true, missing: true}. `fn(buf, a, b, offset)` as eachLine's. */
async function eachLineAsync(file, from, fn, { step = STEP_BYTES, limit = Infinity, io = null, tail = null } = {}) {
  const on = io || ((f, p) => p); // r9 (ledger-dedup-law): the caller's wrapper of each file call (usage-history `_holdIO`: bounded and said)
  // r10: an error names the FILE it read — FileHandle.read's errors carry no `path` (a read-back that failed mid-read was
  // said by its hold's key, no file of it)
  const named = (e) => { if (e && typeof e === 'object' && !e.path) { try { e.path = file; } catch { } } return e; };
  let fh;
  try { fh = await on(file, fs.promises.open(file, 'r')); } catch (e) { if (e && e.code === 'ENOENT') return { end: from, lineEnd: from, eof: true, missing: true }; throw named(e); }
  let failing = null;   // r611: the error this read is throwing — a failed close rides it, never replaces it
  try {
    let buf = Buffer.alloc(step), pos = from, lineEnd = from, carry = 0; // buf[0, carry) = an unfinished line read at `pos`
    for (;;) {
      if (carry === buf.length) {
        if (buf.length >= LINE_MAX) { pos += carry; carry = 0; } // a MiB with no newline is no row: stepped over
        else { const b2 = Buffer.alloc(Math.min(LINE_MAX, buf.length * 2)); buf.copy(b2, 0, 0, carry); buf = b2; }
      }
      const { bytesRead } = await on(file, fh.read(buf, carry, buf.length - carry, pos + carry));
      if (bytesRead <= 0) { if (carry && tail) tail(buf, 0, carry, pos); return { end: pos + carry, lineEnd, eof: true }; } // r12: a torn tail handed whole (r11: its first 64 bytes)
      const n = carry + bytesRead, last = buf.subarray(0, n).lastIndexOf(10);
      if (last < 0) { carry = n; continue; }
      for (let p = 0; p <= last;) { const nl = buf.indexOf(10, p); if (nl > p) fn(buf, p, nl, pos + p); p = nl + 1; }
      lineEnd = pos + last + 1;
      carry = n - (last + 1);
      if (carry) buf.copy(buf, 0, last + 1, n);
      pos = lineEnd;
      if (lineEnd - from >= limit) return { end: lineEnd, lineEnd, eof: false };
      if (buf.length > step && carry < step) { const b2 = Buffer.alloc(step); buf.copy(b2, 0, 0, carry); buf = b2; }
    }
  } catch (e) { failing = named(e); throw failing; } finally {
    // r10: the close is a file call of the road too — bounded and said like the open and the read. r611 (ONE OWNER, ONE CLOSE): a
    // failed close is a fault that is SAID — it throws (named), or rides the error already thrown as its closeError; never swallowed
    try { await on(file, fh.close()); } catch (ce) { if (!failing) throw named(ce); failing.closeError = named(ce); }
  }
}

/** A tmp file written in batches of ≥ `step` bytes → { keep(buf, a, b), flush(), bytes, fd, close() }.
 *  ONE OWNER, ONE CLOSE (主开发 r611, 2026-11-20 — the double close the coordinator's readers placed): the writer FORGETS its
 *  number in the statement that closes it, so a close asked again closes nothing. A number freed here is the next open's ANYWHERE
 *  in the process, so a second close of it closes ANOTHER thread's file (the store writer's thread lost the entry script it was
 *  reading on such a number and Node aborted — test-ledger-readers-census, 2026-11-20). A failed close THROWS (named): it is said,
 *  never swallowed. `fd` reads null once closed; a write after the close throws by name. */
function writerOf(file, step) {
  let fd = fs.openSync(file, 'w');
  const parts = []; let n = 0;
  const open = () => { if (fd === null) throw Object.assign(new Error(`${path.basename(file)}: written after its close`), { path: file }); return fd; };
  const w = {
    bytes: 0, get fd() { return fd; },
    keep(buf, a, b) { const piece = Buffer.allocUnsafe(b - a + 1); buf.copy(piece, 0, a, b); piece[b - a] = 10; parts.push(piece); n += piece.length; if (n >= step) w.flush(); },
    raw(b) { w.flush(); fs.writeSync(open(), b); w.bytes += b.length; },
    flush() { if (!parts.length) return; const b = Buffer.concat(parts, n); fs.writeSync(open(), b); w.bytes += b.length; parts.length = 0; n = 0; },
    close() { if (fd === null) return; const mine = fd; fd = null; try { fs.closeSync(mine); } catch (e) { if (e && typeof e === 'object' && !e.path) e.path = file; throw e; } },
  };
  return w;
}
/** `from`'s bytes appended to `to` (a rename when `to` does not exist yet), a step at a time — WHOLE OR NOT AT ALL (主开发 r7436 (1)):
 *  a read that answers short after a step was written cuts `to` back to its size before this copy, then throws. */
function appendFile(to, from, step) {
  if (!fs.existsSync(to)) { fs.renameSync(from, to); return; }   // the temp's bytes ARE the archive now (its caller's removal of `from` finds nothing)
  const src = fs.openSync(from, 'r'), buf = Buffer.alloc(step);
  try {   // r611: each descriptor has one owner and one close — the source's is closed even when the destination never opens
    const dst = fs.openSync(to, 'a');
    try {
      const at = fs.fstatSync(dst).size;   // r7436 (1): where this copy began — a copy cut short is cut back to it (never a partial or torn block the next run appends again)
      let cut = null;
      try { const size = fs.fstatSync(src).size; for (let pos = 0; pos < size;) { const n = readExact(src, buf, Math.min(buf.length, size - pos), pos, from); fs.writeSync(dst, buf, 0, n); pos += n; } }   // r7308: the archive's copies are appended WHOLE (to the size read at the start) or it throws before its tmp is removed
      catch (e) { cut = e; try { fs.ftruncateSync(dst, at); } catch (te) { e.cutBackFailed = (te && te.code) || String(te); } }
      fs.fsyncSync(dst);   // ONE sync: the copy whole, or the archive as it was before it
      if (cut) throw cut;
    } finally { fs.closeSync(dst); }
  } finally { fs.closeSync(src); }
}
/** One ts range of a split pass holds the row? A row whose ts cannot be read belongs to the first range. */
function inRange(range, buf, a, b, first) {
  const ts = tsAt(buf, a, b);
  return Number.isFinite(ts) ? ts >= range[0] && ts < range[1] : first;
}
/** The next split: every range in two at its middle — the middle of the ts the pass SAW inside it (`span` = [min, max]
 *  over the rows read), so rows clustered in an hour split as surely as rows spread over the month. */
function halves(ranges, span) {
  const out = [];
  for (const [lo, hi] of ranges) {
    const a = Math.max(lo, span[0]), b = Math.min(hi, span[1] + 1);
    if (!(b - a > 1)) { out.push([lo, hi]); continue; } // one instant: no ts split can separate it
    const mid = Math.floor((a + b) / 2); out.push([lo, mid], [mid, hi]);
  }
  return out;
}

/**
 * THE STREAMING DEDUP of one shard — a generator: each next() reads one step (or, at the end, does the catch-up's last
 * read + the rename in ONE step). Its value when done = { shard, before, after, rows, kept, removed, archived, passes,
 * renamed, why? } — `renamed: false` when nothing was repeated (the tmp is discarded, the shard stays as it is) or when the
 * shard changed under the pass in a way an append does not explain (`why` names it; nothing is touched).
 * `turn` (B-574d): () → {ready, done} — the shard's lane, asked for before the last step (that yield carries `wait`, the promise its
 * driver waits for) and given back when the pass ends, however it ends.
 */
function* dedupSteps(file, { step = STEP_BYTES, maxIds = MAX_IDS, archiveDir = null, now = () => Date.now(), turn = null } = {}) {
  const tmp = file + TMP_SUFFIX;
  const shard = path.basename(file);
  const archFile = archiveDir ? path.join(archiveDir, `usage-ledger-dedup-${shard.replace(/\.ndjson$/, '')}.ndjson`) : null;
  const archTmp = archFile ? archFile + '.part' : null;
  for (const f of [tmp, archTmp]) if (f) { try { fs.unlinkSync(f); } catch { } } // a restart mid-way: the tmp is discarded, the run starts over
  const st0 = fs.statSync(file);
  const res = { shard, before: st0.size, after: st0.size, rows: 0, kept: 0, removed: 0, archived: 0, passes: 0, renamed: false };
  let ranges = null; // null = ONE pass over every row; else [[lo, hi), …] — passes over parts of the shard's ts range
  let span = null;   // [min, max] ts of the shard's rows — read by one pass of its own at the first split
  let mine = null;   // the shard's lane, held from the last catch-up to the end
  for (;;) {
    const w = writerOf(tmp, step);
    let arch = null, failing = null;   // failing: the error this step is throwing (a failed close rides it, never replaces it)
    const archive = (buf, a, b) => { // → true when the copy is kept in the archive (then it may leave the shard)
      if (!archTmp || (arch && arch.bytes + (b - a) > ARCHIVE_MAX_BYTES)) return false;
      if (!arch) { fs.mkdirSync(archiveDir, { recursive: true }); arch = writerOf(archTmp, step); }
      arch.keep(buf, a, b); arch.flush(); res.archived++;
      return true;
    };
    let end = st0.size, seen = null, split = false;
    res.rows = 0; res.kept = 0; res.removed = 0; res.archived = 0; res.keptDiffering = 0; res.skipped = 0;
    // one row: kept when its rid is new to the pass (or it has none), dropped as a repeat otherwise — archived first when
    // its bytes differ from the row kept for that rid
    const take = (buf, a, b) => {
      while (a < b && buf[a] === 0) a++;
      if (a >= b) return;
      res.rows++;
      const rid = ridAt(buf, a, b);
      if (!rid) { res.kept++; w.keep(buf, a, b); return; }
      const sig = lineHash(buf, a, b) * 65536 + ((b - a) & 0xffff);
      const had = seen.get(rid);
      if (had === undefined) { seen.set(rid, sig); res.kept++; w.keep(buf, a, b); if (seen.size > maxIds) split = true; return; }
      if (had !== sig && !archive(buf, a, b)) { res.kept++; res.keptDiffering++; w.keep(buf, a, b); return; } // differs from the kept row and no archive room: it stays
      res.removed++;
    };
    try {
      const passes = ranges || [null];
      for (let k = 0; k < passes.length && !split; k++) {
        const range = passes[k];
        seen = new Map(); res.passes++;
        const fd = fs.openSync(file, 'r');
        let buf = Buffer.alloc(step);
        try {
          for (let pos = 0; pos < end && !split;) {
            const got = readExact(fd, buf, Math.min(buf.length, end - pos), pos, file);   // r7308: a short count throws — only a FULL slice with no newline is a hole
            const last = buf.subarray(0, got).lastIndexOf(10);
            if (last < 0) {
              if (pos + got >= end) { end = pos; break; }
              if (buf.length < LINE_MAX) { buf = Buffer.alloc(Math.min(LINE_MAX, buf.length * 2)); continue; } // a row longer than a step
              pos += got; res.skipped = (res.skipped || 0) + got; yield { phase: 'pass', shard, pos, size: end, pass: res.passes }; continue; // no row: a sparse / zero-filled MiB, stepped over (not copied)
            }
            for (let p = 0; p <= last && !split;) {
              const nl = buf.indexOf(10, p);
              if (nl > p && (!range || inRange(range, buf, p, nl, k === 0))) take(buf, p, nl);
              p = nl + 1;
            }
            pos += last + 1;
            if (pos >= end) end = pos;
            if (buf.length > step) buf = Buffer.alloc(step);
            yield { phase: 'pass', shard, pos, size: end, pass: res.passes };
          }
        } finally { fs.closeSync(fd); }
      }
      if (split) {
        // past MAX_IDS distinct rids: start over as passes over halves of the ts range (a rid's copies share its own time)
        w.close(); if (arch) arch.close();
        for (const f of [tmp, archTmp]) if (f) { try { fs.unlinkSync(f); } catch { } }
        const before = ranges ? ranges.length : 1;
        if (!span) { // the shard's ts range, read once (a step at a time) — the halves are cut inside it
          span = [Infinity, -Infinity];
          const fd = fs.openSync(file, 'r'); let buf = Buffer.alloc(step);
          try {
            for (let pos = 0; pos < end;) {
              const got = readExact(fd, buf, Math.min(buf.length, end - pos), pos, file);   // r7308
              const last = buf.subarray(0, got).lastIndexOf(10);
              if (last < 0) { if (pos + got >= end) break; if (buf.length < LINE_MAX) { buf = Buffer.alloc(Math.min(LINE_MAX, buf.length * 2)); continue; } pos += got; continue; }
              for (let q = 0; q <= last;) { const nl = buf.indexOf(10, q); if (nl > q) { const ts = tsAt(buf, q, nl); if (ts < span[0]) span[0] = ts; if (ts > span[1]) span[1] = ts; } q = nl + 1; }
              pos += last + 1;
              if (buf.length > step) buf = Buffer.alloc(step);
              yield { phase: 'span', shard, pos, size: end };
            }
          } finally { fs.closeSync(fd); }
        }
        ranges = halves(ranges || [[-Infinity, Infinity]], span);
        if (ranges.length === before || ranges.length > 1024) throw new Error(`${shard}: more than ${maxIds} distinct rids that no ts split separates — not deduplicated`);
        continue;
      }
      // THE CATCH-UP: rows the hub appended while the pass ran. One pass ⇒ judged by its map; split passes ⇒ copied as
      // they are (the remote rows among them were deduplicated at write time — lane ledger-dedup-law F1)
      const tail = (buf, a, b) => { if (!ranges) take(buf, a, b); else { while (a < b && buf[a] === 0) a++; if (a < b) { res.rows++; res.kept++; w.keep(buf, a, b); } } };
      for (;;) {
        let st;
        try { st = fs.statSync(file); } catch (e) { return Object.assign(res, { why: `the shard went away during the pass (${e.code || e.message})` }); }
        if (st.ino !== st0.ino || st.size < end) return Object.assign(res, { why: st.ino !== st0.ino ? 'the shard was replaced during the pass' : 'the shard shrank during the pass' });
        if (st.size - end > CATCHUP_SYNC_MAX) { end = eachLine(file, end, end + CATCHUP_SYNC_MAX, tail, { step }); yield { phase: 'catch-up', shard, pos: end, size: st.size }; continue; }
        if (turn && !mine) { mine = turn(); yield { phase: 'turn', shard, pos: end, size: st.size, wait: mine.ready }; continue; }   // the appends in flight land first: what they added is caught up
        // THE LAST STEP — synchronous from this read to the rename (no append can land in between)
        end = eachLine(file, end, st.size, tail, { step });
        w.flush();
        if (!res.removed && !res.skipped) return Object.assign(res, { after: st.size }); // nothing repeated (and no hole): the shard stays as it is
        if (end < st.size) { // an unfinished last row (its newline not written yet) rides over verbatim
          const rest = Buffer.alloc(st.size - end); const fd = fs.openSync(file, 'r'); try { readExact(fd, rest, rest.length, end, file); } finally { fs.closeSync(fd); }   // r7308: never zeros renamed in for a row's bytes
          w.raw(rest);
        }
        fs.fsyncSync(w.fd);
        w.close();   // r797 (2): the writer is closed BEFORE the archive append — a close that now throws ends the run with the archive untouched (else the next run appended the same copies again)
        if (arch) { arch.flush(); fs.fsyncSync(arch.fd); arch.close(); arch = null; appendFile(archFile, archTmp, step); try { fs.unlinkSync(archTmp); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } } // the differing copies are kept BEFORE the rewrite
        try { fs.chmodSync(tmp, st.mode & 0o777); } catch { }
        fs.renameSync(tmp, file);
        return Object.assign(res, { after: w.bytes, renamed: true, at: now() });
      }
    } catch (e) { failing = e; throw e; } finally {
      if (mine) mine.done();
      // r611 ONE OWNER, ONE CLOSE: each writer still open is closed here ONCE (the rename road and the split road closed theirs
      // in the body; a closed writer's close is nothing now — it was the second close of the SAME number, the placed fault)
      let closeError = null;
      for (const x of [w, arch]) if (x) { try { x.close(); } catch (ce) { closeError = closeError || ce; } }
      if (!res.renamed && !split) for (const f of [tmp, archTmp]) if (f) { try { fs.unlinkSync(f); } catch { } }
      if (closeError) { if (failing) failing.closeError = closeError; else throw closeError; }   // a failed close is SAID
    }
  }
}

/** Drive a generator in slices of ≤ sliceMs per loop turn (`next` = the turn) → Promise of its return value. The slice is
 *  timed on the real clock; a step that throws rejects the promise (the caller names it). A step that yields `wait` (a promise
 *  that never rejects) is followed by the next one once it resolved: nothing spins meanwhile. */
function runStepped(gen, { sliceMs = SLICE_MS, next = (fn) => setImmediate(fn), onStep = null } = {}) {
  return new Promise((resolve, reject) => {
    let steps = 0, maxMs = 0;
    const tick = () => {
      const t0 = performance.now();
      try {
        for (;;) {
          const t1 = performance.now();
          const r = gen.next();
          const d = performance.now() - t1; if (d > maxMs) maxMs = d;
          steps++;
          if (r.done) { const v = r.value; if (v && typeof v === 'object') Object.defineProperty(v, 'drive', { value: { steps, maxStepMs: Math.round(maxMs * 10) / 10 }, enumerable: false }); return resolve(v); }
          if (onStep) { try { onStep(r.value); } catch { } }
          if (r.value && r.value.wait) { r.value.wait.then(() => next(tick)); return; }
          if (performance.now() - t0 >= sliceMs) break;
        }
      } catch (e) { return reject(e); }
      next(tick);
    };
    next(tick);
  });
}
/** Drive a generator to its end in the calling turn (a suite; a tool on a stopped instance). */
function runNow(gen) { let r; do { r = gen.next(); } while (!r.done); return r.value; }

/** Record 3128's hole (lane hub-loop-stalls, 主开发 r8892 (4)): shapeOf OFF THE LOOP — the same windows and the same verdict
 *  (shapeEnd), read through fs.promises (libuv's pool, never the main thread): one open, the windows, one close. The hub's ingest
 *  reads a shard's shape here; the synchronous shapeOf stays for its one synchronous caller (the 2026-10 dedup migration at a start). */
async function shapeOfAsync(file, { samples = SAMPLES, sampleBytes = SAMPLE_BYTES } = {}) {
  const fh = await fs.promises.open(file, 'r');
  let failing = null;   // r611 (ONE OWNER, ONE CLOSE): a failed close rides the error already thrown, or is thrown itself — never swallowed
  try {
    const st = await fh.stat();
    const out = { file, size: st.size, ino: st.ino, mtimeMs: st.mtimeMs, rows: 0, unique: 0, ratio: null, hosts: [], sampled: 0, windows: [] };
    const seen = new Set(), perHost = new Map();
    if (!st.size) return out;
    const whole = st.size <= samples * sampleBytes;
    const buf = Buffer.alloc(whole ? st.size : sampleBytes);
    for (let k = 0; k < (whole ? 1 : samples); k++) {
      const at = whole ? 0 : Math.floor(k * (st.size - sampleBytes) / (samples - 1));
      const got = await readExactAsync(fh, buf, 0, buf.length, at);   // shapeOf's window, off the loop: only what came is used
      if (got <= 0) continue;
      out.sampled += got; out.windows.push(at);
      // a window that does not start the file starts mid-row: its first (cut) line is skipped, and so is its last (shapeOf's rule)
      let a = 0;
      if (at > 0) { const nl = buf.subarray(0, got).indexOf(10); if (nl < 0) continue; a = nl + 1; }
      const end = buf.subarray(0, got).lastIndexOf(10);
      for (let p = a; p < end;) {
        const nl = buf.indexOf(10, p);
        if (nl < 0 || nl > end) break;
        if (nl > p) { const rid = ridAt(buf, p, nl); if (rid) shapeRow(out, seen, perHost, rid); }
        p = nl + 1;
      }
      if (whole && end >= 0 && end < got - 1) { /* a torn last line of the whole file: no row */ }
    }
    return shapeEnd(out, seen, perHost);
  } catch (e) { failing = e; throw e; } finally {
    try { await fh.close(); } catch (ce) { if (!failing) throw ce; failing.closeError = ce; }
  }
}

/**
 * THE SHARDS' APPENDS, OFF THE LOOP (B-574d, lane bl-accounts, 主开发 r15199 (3)): ONE LANE A SHARD (the key is its basename) — the walk's
 * slices, a paired machine's rows, a drained hold's and the dedup's last step enter it in call order and run one after another, so what a
 * synchronous append gave for nothing still holds: two writers' rows never mix, and no append lands between a dedup's last read and its
 * rename. A run that fails is its own asker's failure, never the next one's.
 */
class ShardLanes {
  constructor() { this._lanes = new Map(); this._before = new Map(); this._cut = new Map(); this._begun = new Map(); }
  /** `fn` after everything the shard's lane already holds → its promise */
  run(shard, fn) {
    const k = path.basename(shard), l = this._lanes.get(k) || { n: 0, since: 0, tail: Promise.resolve() };
    this._lanes.set(k, l); l.n++;
    const p = l.tail.then(() => { l.since = performance.now(); return fn(); }), off = () => { l.since = 0; if (--l.n === 0 && this._lanes.get(k) === l) this._lanes.delete(k); };
    l.tail = p.then(off, off);
    return p;
  }
  /** how many runs the shard's lane holds (the one running and those waiting) */
  depth(shard) { const l = this._lanes.get(path.basename(shard)); return l ? l.n : 0; }
  /** how long the run at the lane's head has run, in ms (0: none runs) — a deep lane on a disk that answers is no slow disk (round 429) */
  headMs(shard) { const l = this._lanes.get(path.basename(shard)); return l && l.since ? performance.now() - l.since : 0; }
  /** the lane held by a caller that works in steps of its own: `ready` = its turn has come, `done()` gives the lane back */
  turn(shard) {
    let come, go; const ready = new Promise((r) => { come = r; }), over = new Promise((r) => { go = r; });
    this.run(shard, () => { come(); return over; });
    return { ready, done: () => go() };
  }
  /** a shard's size before the append in flight on it (a reader reads no further: half a batch is no batch), or undefined */
  before(shard) { return this._before.get(path.basename(shard)); }
  /** what a look off the loop measures against: the appends in flight now (shard name → its size before one) and how many each shard has begun */
  standing() { return { before: new Map(this._before), begun: new Map(this._begun) }; }
  /** the shards an append BEGAN on since `was` (a standing()): a size read meanwhile may be half of a batch */
  begunSince(was) { return [...this._begun].filter(([k, n]) => n !== was.begun.get(k)).map(([k]) => k); }
  /**
   * ONE APPEND, LANDED: written AND synced before it answers — called inside the shard's lane → {ino, size} of the shard after it.
   *  · bytes a FAILED append left (a full disk in the middle of a row) never take these rows into their last line: this append begins with
   *    a line end when the shard grew under the failed one (an empty line is skipped by every reader);
   *  · THE SHARD REPLACED UNDER IT (a repair reads a shard and renames its rewrite in, in one step of its own) sent these rows to the file
   *    that is gone: told by the name's inode while this one is still open, and THROWN (`ledger-file-replaced`) — the caller reads the new
   *    file for what it already holds, and appends the rest;
   *  · a stat that fails after the append says nothing about where the shard ends: {size: null, error} — the rows landed;
   *  · one that waits past APPEND_SLOW_MS is SAID while it waits, once (nothing on the loop is held by it, so nothing else would say it).
   */
  async append(shard, { name, text }) {
    const t0 = performance.now();
    const slow = setTimeout(() => console.warn(`[usage] an append to ${path.basename(shard)} has waited ${Math.round(APPEND_SLOW_MS / 1000)} s — the disk of the data folder is not answering; the rows wait for it, the hub goes on`), APPEND_SLOW_MS); slow.unref?.();
    try { return await this._write(shard, text); } finally { clearTimeout(slow); if (enabled()) record(name, performance.now() - t0); }
  }
  async _write(shard, text) {
    const k = path.basename(shard), fh = await fs.promises.open(shard, 'a');
    let failing = null;   // r611 (ONE OWNER, ONE CLOSE): a failed close rides the error already thrown, or is thrown itself — never swallowed
    try {
      const st = await fh.stat(), cut = this._cut.get(k);   // the mark of a FAILED append: the size before the FIRST one (round 429: a second failure never moves it past the half row) and `owed`, a sync
      this._before.set(k, st.size); this._begun.set(k, (this._begun.get(k) || 0) + 1); if (cut) cut.owed = true; else this._cut.set(k, { at: st.size, owed: true });
      await fh.appendFile(cut && cut.at !== st.size && !text.startsWith('\n') ? '\n' + text : text);
      try { await fh.datasync(); } catch (e) { if (!syncUnsupportedLands(e, 'the usage ledger', (w) => console.warn(`[usage] ${w}`))) throw e; }
      this._cut.delete(k);
      let at = null;
      try { at = await fs.promises.stat(shard); } catch (e) { if (!e || e.code !== 'ENOENT') return { ino: st.ino, size: null, error: e }; }
      if (!at || at.ino !== st.ino) throw Object.assign(new Error(`${k} was replaced while rows were appended to it`), { code: 'ledger-file-replaced' });
      return { ino: at.ino, size: at.size };
    } catch (e) { failing = e; throw e; } finally {
      try { await fh.close(); } catch (ce) { if (!failing) throw ce; failing.closeError = ce; } finally { this._before.delete(k); }
    }
  }
  /**
   * ROWS A FAILED APPEND LEFT IN THE SHARD are read there like any other, so a batch sent again meets them as DUPLICATES and appends nothing —
   * and nothing had synced them (round 429). While the mark of a failed append is owed a sync, the shard is synced ONCE before «it is there
   * already» is answered (inside its lane): the machines' one append asks this for a month with nothing to append, the walk before its cursors
   * pass; the hold road asks the index of such a shard nothing (`owes`). One that fails is thrown, and the batch stays unanswered.
   */
  async settle(shard) {
    const cut = this._cut.get(path.basename(shard)); if (!cut || !cut.owed) return;
    const fh = await fs.promises.open(shard, 'a');
    let failing = null;
    try {
      try { await fh.datasync(); } catch (e) { if (!syncUnsupportedLands(e, 'the usage ledger', (w) => console.warn(`[usage] ${w}`))) throw e; }
      cut.owed = false;
    } catch (e) { failing = e; throw e; } finally { try { await fh.close(); } catch (ce) { if (!failing) throw ce; failing.closeError = ce; } }
  }
  /** a sync is owed to the shard (a failed append's rows) */
  owes(shard) { const cut = this._cut.get(path.basename(shard)); return !!(cut && cut.owed); }
}

module.exports = { ShardLanes, shapeOf, shapeOfAsync, dedupSteps, runStepped, runNow, ridAt, eachLine, eachLineAsync, hostOfRid, STEP_BYTES, LINE_MAX, SAMPLES, SAMPLE_BYTES, MAX_IDS, SLICE_MS, TMP_SUFFIX, SHARD_RE };
