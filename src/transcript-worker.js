/**
 * transcript-worker.js — heavy JSONL transcript work OFF the main thread
 * (2.235.0, the userL "slow server read as mass session death" follow-up:
 * the event-loop spikes that degraded the whole instance were single-threaded
 * transcript work — 32MB tail parses on every attach/history load, GB-scale
 * line-index builds, full-file turn scans. CPU was never the bottleneck; the
 * ONE loop thread was).
 *
 * Same architecture as safe-fs.js: a worker executes the EXISTING sync
 * implementations (zero logic duplication — this file, run as a worker,
 * simply requires the adapter/session-store modules; their module-level
 * mtime+size caches live in the worker where the work happens), the main
 * thread awaits a compact reply. Ops return either small objects (gapInfo,
 * turns) or parsed record arrays (structured-clone deserialize on main is
 * several times cheaper than the file read + string build + JSON.parse it
 * replaces). If the pool is down, callers fall back to the sync inline path —
 * behavior identical, just without the isolation.
 */

'use strict';

const { parentPort, isMainThread } = require('worker_threads');
let _shipped = null; // B-299b A2: does this checkout ship the transcript worker's script (the device bundle does not)
const SHIPPED = () => (_shipped == null ? (_shipped = require('fs').existsSync(require('path').join(__dirname, 'transcript-worker.js'))) : _shipped);

// The existing sync implementations — required lazily inside runOp so that
// loading THIS module from the main thread (for the inline fallback + pool
// construction) doesn't create a require cycle with adapters/codex.js.
function _codex() { return require('./adapters/codex'); }

// lane resume-all-paced (L2): ONE tail kept for its pages (boundedParsedPage — always this worker: the `history` lane, safe-fs.js)
// — a snapshot named by a token, dropped at its last page or 30 s after its last ask (an abandoned read never stays). L3: the
// snapshot holds the tail's LINES, never its parsed records — each page parses its own lines (measured on a 32 MB tail: the lines
// 35 MB with the string, the records 71 MB — their strings keep slices of it; one worker after four tails: heap 82 MB, not 155).
// B-299b (主开发 r604): ONE snapshot per SLOT — '' (the history reads, as before) and 'helper' (the artifact door's helper transcripts,
// read one at a time by the registry): a helper's first page never replaces the snapshot a person's paged read is reading
// B-cd4b unit 2: 'warm' — the claude transcript warm's ENTRY in pages (`entry`, below), one warm at a time (src/session-store.js);
// B-80cb cure: 'warm2' — the second warm at once (src/session-store.js pumpWarm: each warm's lane has its own slot, so the two never
// share a snapshot even where the ops run in place, on a paired machine's agent)
// lane lg-recovery (主开发 r2374): 'subagent' — a finished agent's transcript for the sub-agent viewer (src/server/subagent-transcript.js,
// one read at a time), read WHOLE (`whole`: the viewer shows every line; the head + tail bound is the histories')
// E8 unit 11 (主开发 r16307): 'view' — a View History's own read of the part of the file above what the store holds (codex.js readJsonlPart), one at a time (readJsonlPartAsync)
const PAGE_SLOTS = new Set(['', 'helper', 'warm', 'warm2', 'subagent', 'view']);
const _pageSnaps = new Map();   // slot → snapshot
const shortOf = (payload) => (payload.short ? { short: true, reach: Number(payload.short.reach) || 0 } : {});   // the short tail (src/adapters/codex.js readJsonlTail)
const slotOf = (payload) => (payload && PAGE_SLOTS.has(payload.slot) ? payload.slot : '');
// B-f3f9: the merged history of ONE conversation, kept for its pages (codexHistoryMergedPage) — its own snapshot beside the lines'
let _mergedSnap = null;
function _dropMergedSnapLater(snap) { clearTimeout(snap.timer); snap.timer = setTimeout(() => { if (_mergedSnap === snap) _mergedSnap = null; }, 30000); if (snap.timer.unref) snap.timer.unref(); }
function _dropPageSnapLater(snap) { clearTimeout(snap.timer); snap.timer = setTimeout(() => { if (_pageSnaps.get(snap.slot) === snap) _pageSnaps.delete(snap.slot); }, 30000); if (snap.timer.unref) snap.timer.unref(); }

// B-12e0 (主开发 r7937): THE VIEWER's WHOLE READ IN BYTE PAGES. The sub-agent viewer's read (`whole`) was ONE string of the file: a
// transcript of about 385 MiB or more with ONE character past U+00FF decodes two-byte as a whole, past the history lane's hard heap cap
// in that one step — and that cap ends the WHOLE PROCESS (SIGABRT, «Reached heap limit»), never the worker (the probe's table, 2.369.430).
// THE LAW: NO STEP OF THE VIEWER's READ HOLDS MORE THAN A PAGE OF TEXT. The file is read from its END backward, a page at a time; each page
// begins at its first line start (the bytes before it are the next page's), decoded and parsed ALONE — so whatever ends the read early
// holds the NEWEST part. A LINE LONGER THAN A PAGE is its own case: its start is found by its raw bytes (never decoded on the way), and it
// is read ALONE as one step when it is at most WHOLE_LONG — the history lane's own bounded tail, what that worker already holds in one
// step — else it is never decoded: counted and said (`skipped`, the viewer says it). So: A PAGE, OR ONE LINE UP TO THE LONG-LINE BOUND.
// The search for a long line's start goes on ACROSS calls (主开发 r8284, the round's should): at most WHOLE_SCAN pages of raw bytes a
// call (`W.longHi` holds the line's end meanwhile), so a line of gigabytes never holds one op past its deadline. Between pages the file
// must be the same one (dev, ino) and not shorter, and every read by position must come back whole (主开发 r7299 (1)): else the snapshot
// is gone (asked once more).
const WHOLE_PAGE = 4 * 1048576, WHOLE_LONG = 32 * 1048576;
// its reads by position go through the hub's ONE counted reader (src/read-exact.js, the short-read law, 主开发 r7700 / r7712): each answers
// the count it read, and a count short of its ask is this read's «not read whole» — the file is not the snapshot's (null, asked once more)
const { readExactSync } = require('./read-exact.js');
/** the snapshot of one whole read: the file's identity and size at its first page (the read is of that instant; an append is not read) */
function wholeOpen(fp) {
  const fs = require('fs'), real = _codex().plainJsonlPath(fp), fd = fs.openSync(real, 'r');
  try { const st = fs.fstatSync(fd); return { real, size: st.size, dev: st.dev, ino: st.ino, hi: st.size }; } finally { fs.closeSync(fd); }
}
/** ONE page of a whole read, newest first: the complete lines in [the page's first line start, hi), or the long line ending at hi —
 *  → { records, skipped } and `W.hi` moved to where the next (older) page ends; null = the file is not the snapshot's (gone) */
function wholePage(W, payload, dropSub) {
  const fs = require('fs');
  const page = payload.wholePage > 0 ? Math.floor(payload.wholePage) : WHOLE_PAGE, long = payload.wholeLong > 0 ? Math.floor(payload.wholeLong) : WHOLE_LONG;   // tests hand them small (codex.js _setWholePagesForTest)
  const fd = fs.openSync(W.real, 'r');
  try {
    const st = fs.fstatSync(fd);
    if (st.dev !== W.dev || st.ino !== W.ino || st.size < W.size) return null;
    const records = [];
    const take = (text) => { for (const line of text.split('\n')) { const m = parseTailLine(line, dropSub); if (m !== undefined) records.push(m); } };
    const buf = Buffer.allocUnsafe(Math.min(page + 1, Math.max(1, W.hi)));
    if (W.longHi == null) {
      const hi = W.hi, lo = Math.max(0, hi - page), from = lo > 0 ? lo - 1 : 0;   // one byte before the page: is `lo` itself a line start?
      if (readExactSync(fd, buf, 0, hi - from, from) !== hi - from) return null;
      let first = 0;   // the page's first line start (an index into buf)
      if (lo > 0) { const nl = buf.subarray(0, hi - from).indexOf(10); first = nl < 0 ? hi - from : nl + 1; }
      if (first < hi - from) { take(buf.toString('utf-8', first, hi - from)); W.hi = from + first; return { records, skipped: null }; }
      // THE LONG LINE: no line starts inside this page — the line that ends at `hi` began before it; its start is searched for below
      W.longHi = hi; W.hi = from;
    }
    // ITS START, by the raw bytes of the pages before (one page of bytes held at a time, nothing decoded), at most WHOLE_SCAN pages a call
    const scan = Math.ceil(long / page) + 1;
    let start = -1;
    for (let k = 0, pos = W.hi; start < 0; k++) {
      if (pos <= 0) { start = 0; break; }
      if (k >= scan) { W.hi = pos; return { records, skipped: null }; }   // still inside the line: the next call goes on from here
      const a = Math.max(0, pos - page), n = pos - a;
      if (readExactSync(fd, buf, 0, n, a) !== n) return null;
      const nl = buf.subarray(0, n).lastIndexOf(10);
      if (nl >= 0) start = a + nl + 1; else pos = a;
    }
    const hi = W.longHi; W.longHi = null; W.hi = start;
    if (hi - start > long) return { records, skipped: { n: 1, bytes: hi - start } };   // never decoded: said
    const one = Buffer.allocUnsafe(hi - start);
    if (readExactSync(fd, one, 0, one.length, start) !== one.length) return null;
    take(one.toString('utf-8'));
    return { records, skipped: null };
  } finally { fs.closeSync(fd); }
}

/** one line of a bounded tail → its record, or undefined (blank, unparsable, or a subagent's record when `dropSub`) — boundedParsed's
 *  rule, shared by its pages (JSON.parse never answers undefined; a line `null` is a record unless `dropSub`, as it always was) */
function parseTailLine(line, dropSub) {
  const trimmed = line.trim();
  if (!trimmed) return undefined;
  let msg;
  try { msg = JSON.parse(trimmed); } catch { return undefined; }
  // EXACT parity with session-store isSubagentMessage — a superset
  // here would drop records the sync fallback keeps (cache divergence)
  if (dropSub && (msg === null || msg.parent_tool_use_id || msg.isSidechain)) return undefined;
  return msg;
}

function runOp(op, payload = {}) {
  // E3 (lane lg-store-writes, 主开发 r7082 / r7106): a FOLD op asked with its page (codex.js foldedCall) runs as ONE page — its internal
  // «more» is an answer the driver asks again, never an error (src/transcript-folds.js paged)
  if (payload && payload.page && !payload.__paged && require('./transcript-folds.js').FOLD_OPS.has(op)) return _codex().pagedOp(payload, (p) => runOp(op, p));   // r7410 (7): the fold ops only — never another op whose payload happens to carry a `page`
  if (payload && payload.page && !payload.__paged && op === 'convert') return _codex().pagedOp(payload, (p) => runOp(op, p));   // E4 stage 1: the convert op pages the same way
  if (payload && payload.page && !payload.__paged && op === 'search') return _codex().pagedOp(payload, (p) => runOp(op, p));   // E5 unit 1: the search op's line index is built in the same pages
  switch (op) {
    case 'boundedParsedPage': {
      // a big tail's records handed back in PAGES (lane resume-all-paced, L2 — measured: ONE structured clone of 68 000 records was
      // ~100 ms of the MAIN loop at its deserialize): page 0 reads the bounded tail and names the snapshot (its lines); every page
      // parses ITS lines from that snapshot (the file may grow meanwhile — the attach reads one instant, as the sync path does).
      // `start`/`count`/`total`/`next` count LINES; a page ends at `count` lines or `maxBytes` of their text, whichever first (at
      // least one line), and says where the next begins (`next`); a blank or unparsable line yields no record (parseTailLine).
      // THE HEAP BOUND (L3 cure): `capMb` — this worker checks its own heap after the tail's read and after each page, and refuses
      // past it by name (`heap_bound`), the snapshot dropped; a parent --max-old-space-size replaces the worker's resourceLimits,
      // this check binds under every start of the hub (usage-cold-worker.js's rule)
      const capBytes = (Number(payload.capMb) || 0) * 1048576, slot = slotOf(payload);
      const overCap = (where) => {
        if (!capBytes) return;
        const used = require('v8').getHeapStatistics().used_heap_size;
        if (used <= capBytes) return;
        const held = _pageSnaps.get(slot); if (held) { clearTimeout(held.timer); _pageSnaps.delete(slot); }
        throw Object.assign(new Error(`this history needs more memory than the history worker's ${payload.capMb} MB bound (${Math.round(used / 1048576)} MB ${where})`), { code: 'heap_bound' });
      };
      let snap = _pageSnaps.get(slot);
      if (!payload.token) {
        const token = `${process.pid}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
        if (payload.entry) {
          // B-cd4b unit 2: THE WARM'S ONE-SHOT REPLY, IN PAGES — readJsonlTail's OWN full entry (the function `jsonlTail` runs: one
          // parse, no copy) kept as the snapshot; its messages and their line starts handed back a page at a time, page 0 with the
          // entry's other facts (the span, the probes, partial, incr) — the main thread yields between pages (measured: ONE clone of a
          // 100 MB conversation's entry held the hub's loop ~1 s at its deserialize)
          const t = payload.part ? _codex().readJsonlPart(payload.fp, { ...payload.part, dropSubagent: !!payload.dropSubagent })   // E8 unit 11: a part by its bytes, in the same pages
            : _codex().readJsonlTail(payload.fp, null, { dropSubagent: !!payload.dropSubagent, ...shortOf(payload) });
          snap = { token, fp: payload.fp, slot, entry: t.entry, mode: t.mode, bytes: t.bytes, lines: null, timer: null };
        } else {
          if (payload.whole) snap = { token, fp: payload.fp, slot, whole: wholeOpen(payload.fp), timer: null };   // B-12e0: the sub-agent viewer's read, the file entire, in byte pages (below)
          else {
            const content = _codex().readJsonlBounded(payload.fp, { tailOnly: payload.tailOnly !== false, cut: payload.cut });   // cut: an earlier file of a codex history ends there (B-437e unit 1 B1)
            snap = { token, fp: payload.fp, slot, lines: content.split('\n'), timer: null };
          }
        }
        _pageSnaps.set(slot, snap);
        overCap(snap.whole ? 'before its first page' : 'after the tail was read');
      } else if (!snap || snap.token !== payload.token) {
        return { result: { gone: true } };
      }
      if (snap.whole) {   // B-12e0: ONE page of the whole read, newest first; `next` counts the bytes read from the END (the reader's own loop)
        const W = snap.whole, drop = () => { clearTimeout(snap.timer); if (_pageSnaps.get(slot) === snap) _pageSnaps.delete(slot); };
        if (Number(payload.start) !== W.size - W.hi) { drop(); return { result: { gone: true } }; }   // not this read's next page
        const got = wholePage(W, payload, !!payload.dropSubagent);
        if (!got) { drop(); return { result: { gone: true } }; }
        overCap('after a page');
        if (W.hi <= 0) drop(); else _dropPageSnapLater(snap);
        return { result: { token: snap.token, total: W.size, next: W.size - W.hi, records: got.records, ...(got.skipped ? { skipped: got.skipped } : {}) } };
      }
      if (snap.entry) {   // the entry's pages: `count` records or `maxBytes` of their lines' bytes (from the line starts), at least one
        const E = snap.entry, start = Math.max(0, payload.start | 0), count = Math.max(1, payload.count | 0), total = E.messages.length;
        const maxBytes = Math.max(0, Number(payload.maxBytes) || 0), lineBytes = (k) => (k < E.starts.length ? (k + 1 < E.starts.length ? E.starts[k + 1] : E.spanEnd) - E.starts[k] : 0);
        let i = start, bytes = 0;
        for (; i < Math.min(total, start + count); i++) { if (maxBytes && i > start && bytes >= maxBytes) break; bytes += lineBytes(i); }
        const out = { token: snap.token, total, next: i, records: E.messages.slice(start, i), starts: E.starts.slice(Math.min(start, E.starts.length), Math.min(i, E.starts.length)) };
        if (start === 0) { const { messages, starts, ...facts } = E; out.facts = facts; out.mode = snap.mode; out.bytes = snap.bytes; }
        overCap('after a page');
        if (i >= total) { clearTimeout(snap.timer); if (_pageSnaps.get(slot) === snap) _pageSnaps.delete(slot); } else _dropPageSnapLater(snap);
        return { result: out };
      }
      const start = Math.max(0, payload.start | 0), count = Math.max(1, payload.count | 0), total = snap.lines.length;
      const maxBytes = Math.max(0, Number(payload.maxBytes) || 0);
      const records = [];
      let i = start, bytes = 0;
      for (; i < Math.min(total, start + count); i++) {
        if (maxBytes && i > start && bytes >= maxBytes) break;
        const line = snap.lines[i]; bytes += line.length;
        const msg = parseTailLine(line, !!payload.dropSubagent); if (msg !== undefined) records.push(msg);
      }
      overCap('after a page');
      if (i >= total) { clearTimeout(snap.timer); if (_pageSnaps.get(slot) === snap) _pageSnaps.delete(slot); } else _dropPageSnapLater(snap);
      return { result: { token: snap.token, total, next: i, records } };
    }
    case 'codexHistoryMergedPage': {
      // B-f3f9 (the codex attach's merge off the main thread — card-door-in-chat's storm measure: with the parse in this worker, the
      // records still crossed and the merges ran on the main thread, so the hub's peak memory before a collection grew with its heap
      // limit). Three kinds of call on ONE snapshot (_mergedSnap, dropped at the last page or 30 s after the last ask):
      //  · THE HISTORY (no token): codex-session-store's _ensureParsed steps HERE — each file of the fork ancestry, then the thread's
      //    own (every one: no cap), read (the bounded tail), parsed (parseTailLine), cut at its fork ordinal, tagged with its thread and
      //    merged in order. A compressed file the door refused (marked `refused`, src/zst-plain.js markRefused) is passed over and NAMED in the
      //    answer; one refused for good among others that were read (too large, a node that cannot unpack, no text in it) is ONE HOLE, said in
      //    its place (B-437e unit 1 B2). `historyCount`: how many records the others gave. What each of one conversation's files gives is decided
      //    here, by their real bytes (codexHeld; `plan`: that answer alone), and `gap` = the notice this history owes (`later`: a present file
      //    that is not here, B3); any other failure throws (the caller reads the old road). → { token, historyCount, refused: [{ fp, code }] }
      //  · THE LIVE BUFFER (token + `liveBuffer`, the first page): merged LAST, the buffer the caller read AFTER the history was
      //    merged (as late as the old road read it); then pages.
      //  · A PAGE (token, start, count): a slice of the FINAL records — ≤ `count` records and ≤ `maxBytes` of their JSON (at least
      //    one) — and per record the thread it came from (the tag is non-enumerable: a structured clone drops it — `tids` + `tix`).
      // THE HEAP BOUND (`capMb`): after each file, the history, the merge and each page — refused by name (`heap_bound`), dropped.
      const S = require('./codex-session-store');
      const capBytes = (Number(payload.capMb) || 0) * 1048576;
      const overCap = (where) => {
        if (!capBytes) return;
        const used = require('v8').getHeapStatistics().used_heap_size;
        if (used <= capBytes) return;
        if (_mergedSnap) { clearTimeout(_mergedSnap.timer); _mergedSnap = null; }
        throw Object.assign(new Error(`this history needs more memory than the history worker's ${payload.capMb} MB bound (${Math.round(used / 1048576)} MB ${where})`), { code: 'heap_bound' });
      };
      if (payload.plan) return { result: _codex().codexHeld(Array.isArray(payload.files) ? payload.files : []) };
      if (!payload.token) {
        if (_mergedSnap) { clearTimeout(_mergedSnap.timer); _mergedSnap = null; }   // one conversation at a time: an older read's pages are gone
        let history = [];
        const files = Array.isArray(payload.files) ? payload.files : [], held = _codex().codexHeld(files), holes = [], refused = [], { STAYS } = require('./zst-plain.js');
        for (const [i, f] of files.entries()) {
          const give = held.gives[i];
          if (!give) continue;
          if (give.hole) { const code = f.refused || 'EZSTUNSUPPORTED'; refused.push({ fp: f.fp, code }); if (STAYS.includes(code)) holes.push({ fp: f.fp, after: S.lastTimeOf(history) }); continue; }
          let content = _codex().readJsonlBounded(f.fp, { tailOnly: true, cut: { ...f, ...give } });   // B-437e unit 1 B1: an earlier file's end is found FIRST, then its bounded tail is read before it
          const recs = [];
          for (const line of content.split('\n')) { const msg = parseTailLine(line, false); if (msg !== undefined) recs.push(msg); }
          content = null;
          const one = S.tagRecordThread(S.cutRecordsAtOrdinal(recs, f.untilOrdinal), f.threadId || null);
          if (one.length) { history = S.mergeCodexRecords(history, one); if (f.stands) holes.push({ record: f.stands, after: S.lastTimeOf(history) }); }   // B-1309 step A: a copy that stands still says so behind what it gave
          overCap('after a file');
        }
        if (!history.length) holes.length = 0;   // a hole is one among others that were read
        if (payload.gap && payload.gap.later) holes.push({ fp: payload.gap.later, after: S.lastTimeOf(history) });
        const snap = _mergedSnap = { token: `${process.pid}:${Date.now()}:${Math.random().toString(36).slice(2)}`, history, holes, gap: S.gapSaid(payload.gap, held), records: null, timer: null };
        _dropMergedSnapLater(snap);
        overCap('after the history');
        return { result: { token: snap.token, historyCount: history.length, refused } };
      }
      const snap = _mergedSnap;
      if (!snap || snap.token !== payload.token) return { result: { gone: true } };
      if (!snap.records) {
        if (typeof payload.liveBuffer !== 'string') return { result: { gone: true } };   // a page before the live merge: never answered from half a read
        snap.records = S.withGap(S.withHoles(S.mergeCodexRecords(snap.history, S.parseBufferRecords(payload.liveBuffer)), snap.holes), snap.gap);
        snap.history = null;
        overCap('after the merge');
      }
      const start = Math.max(0, payload.start | 0), count = Math.max(1, payload.count | 0), total = snap.records.length;
      const maxBytes = Math.max(0, Number(payload.maxBytes) || 0);
      const records = [], tids = [], tix = [];
      let i = start, bytes = 0;
      for (; i < Math.min(total, start + count); i++) {
        if (maxBytes && i > start && bytes >= maxBytes) break;
        const r = snap.records[i];
        if (maxBytes) { try { bytes += JSON.stringify(r).length; } catch { bytes += 1; } }
        records.push(r);
        const t = S.recordThreadOf(r);
        if (!t) { tix.push(-1); continue; }
        let k = tids.indexOf(t); if (k < 0) { k = tids.length; tids.push(t); }
        tix.push(k);
      }
      overCap('after a page');
      if (i >= total) { clearTimeout(snap.timer); if (_mergedSnap === snap) _mergedSnap = null; } else _dropMergedSnapLater(snap);
      return { result: { token: snap.token, total, next: i, records, tids, tix } };
    }
    case '__hold': {
      // TESTS ONLY (safe-fs-worker.js's __sleep, held by the test instead of a clock): this worker waits on payload.sab until the
      // test releases it (Atomics.notify) or payload.ms passes (≤ 30 s) — a PLACED stall, never a timing guess (test-codex-attach-off-loop ⑤ (d))
      Atomics.wait(new Int32Array(payload.sab), 0, 0, Math.min(Number(payload.ms) || 5000, 30000));
      return { result: true };
    }
    case 'gapInfo': {
      // Builds/extends the worker-side line index as a side effect.
      return { result: _codex().jsonlGapInfo(payload.fp, payload.ceil || null, { always: payload.always === true, pieces: payload.pieces, runs: payload.runs !== false, told: payload.told }) };   // pieces: a codex conversation's earlier files (B-437e unit 1 B2) · E1 (主开发 r7081): the load's stamp, the ceiling of older reads
    }
    case 'lineRange': {
      return { result: _codex().readJsonlLineRange(payload.fp, payload.startLine, payload.endLine, payload.about || null) };
    }
    case 'userTurns': {
      return { result: _codex().scanJsonlUserTurns(payload.fp, payload.backend, payload.sent || null, { talk: payload.talk === true }) };
    }
    case 'boundedParsed': {
      // readJsonlBounded + line split + JSON.parse, all off-loop. Returns raw
      // parsed records; the caller applies its own filtering (session-store
      // filters subagent records) so the semantics stay in ONE place... except
      // filtering here would ship less across the thread boundary — the caller
      // passes dropSubagent to keep the wire payload minimal.
      const { readJsonlBounded } = _codex();
      // B-12e0: a WHOLE read is never one string (that road ended the process) — only boundedParsedPage reads it, in byte pages
      if (payload.whole) throw Object.assign(new Error('a whole transcript is read only in pages (boundedParsedPage), never as one string'), { code: 'whole_in_pages' });
      const content = readJsonlBounded(payload.fp, { tailOnly: payload.tailOnly !== false, cut: payload.cut });
      const records = [];
      const dropSub = !!payload.dropSubagent;
      for (const line of content.split('\n')) { const msg = parseTailLine(line, dropSub); if (msg !== undefined) records.push(msg); }
      return { result: records };
    }
    case 'ready': _codex(); return { result: true };   // B-54e3 unit 4: this worker is up, its modules loaded — no file touched (a background look's bound is counted from here)
    case 'viewHead': return { result: _codex().jsonlHeadAt(payload.fp, payload.byte, payload.len, payload.end) };   // E8 unit 11: what stands where a window's list begins, and before its counted end
    case 'probe': { // 主开发 r2344 (1): the storage retry's short look at a file whose record says «the storage» — its first bytes read
      // (fileIsZst: an open, 4 bytes, a close); that it answers is all it says (the caller's short bound is the verdict)
      return { result: { answered: true, zst: _codex().fileIsZst(payload.fp) } };
    }
    case 'unpack': { // B-574d (主开发 r15547): a compressed record's plain copy, made HERE and nowhere else on the hub (src/zst-plain.js
      // landPlain; asked by the transcript pool's door alone, in the lane 'unpack'). ASYNC: node's own threads unpack, piece by piece. On
      // the MAIN thread only where no such worker ships (a paired machine's agent) — `taskLines`' rule: never on the hub's loop
      if (isMainThread && SHIPPED()) throw Object.assign(new Error('a compressed record is unpacked in the transcript reader\'s worker only'), { status: 503, code: 'no-worker' });
      return require('./zst-plain.js').landPlain(payload.fp, { known: payload.known || null, keep: payload.keep || null }).then((result) => ({ result }));
    }
    case 'jsonlTail': {
      // perf chunk C: the async warm's cold read — readJsonlTail's FULL path
      // (no previous entry here: the cache lives on the main thread), so the
      // entry that crosses back carries its byte span and the next change to
      // the file is folded in as an append on the main thread. Same function
      // as the sync reader — zero duplication.
      return { result: _codex().readJsonlTail(payload.fp, null, { dropSubagent: !!payload.dropSubagent, ...shortOf(payload) }) };
    }
    case 'tailFacts': {
      // B-54e3 unit 7 (主开发 r15241): a loaded conversation's status asks what its transcript gained. THE SAME reader as every other tail
      // (readJsonlTail, its append rule), over stand-ins for the records the hub holds (their facts stay there; their number, their lines'
      // offsets and what the span says of its file cross); what it read is made thin HERE (src/tail-facts.js), so no whole record reaches
      // the hub's heap. MORE GAINED THAN ONE ANSWER MAY CARRY (APPEND_MAX, asked of a stat before a byte is read) ⇒ null: the tail is read
      // by the warm, whose answer crosses in pages
      const TF = require('./tail-facts.js'), stat = require('fs').statSync(payload.fp);
      if (stat.size - payload.prev.spanEnd > TF.APPEND_MAX) return { result: null };
      const n = payload.starts.length, prev = { ...payload.prev, starts: Array.from(payload.starts), messages: new Array(n + (payload.prev.partial ? 1 : 0)).fill(null) };
      const r = _codex().readJsonlTail(payload.fp, prev, { dropSubagent: true, appendOnly: true, stat });
      if (!r) return { result: null };
      if (r.mode === 'hit') return { result: { mode: 'hit' } };
      const { messages, starts, ...facts } = r.entry;
      let kept = 0;
      while (kept < messages.length && messages[kept] === null) kept++;   // a parsed record is never null: the stand-ins that stayed
      const t = TF.thin(messages.slice(kept), { partial: facts.partial === 1 });
      return { result: { mode: r.mode, drop: n - kept, kept, facts, messages: t.list, starts: starts.slice(kept), thinBytes: t.bytes, bytes: r.bytes } };
    }
    case 'codexThreadMetas': {
      // S3 discovery hot path: the ~/.codex/sessions walk + per-rollout head
      // reads (dir-mtime + file-mtime cached) — the facts half of
      // listCodexThreads, run where the reads happen. Same function as the
      // inline fallback (codex-session-store requires adapters/codex — lazy
      // require for the same cycle reason as _codex()).
      return { result: require('./codex-session-store').collectCodexThreadMetas(payload && Array.isArray(payload.homes) ? { homes: payload.homes } : payload && typeof payload.titles === 'string' ? { titles: payload.titles } : {}) };
    }
    case 'codexOpenThreads': {
      // the /proc (or lsof) open-rollout scan → thread ids (uncached here;
      // the main thread keeps the 10s cache). B-f64b: on the MAIN thread (the pool down, no worker alive — SafeFs runs the
      // op inline) it answers null = not known: never the whole process walk on the loop (locate's rule below)
      if (isMainThread) return { result: null };
      const { listOpenCodexRolloutPaths, codexThreadIdOf } = require('./discovery-facts');
      const { CODEX_SESSIONS_DIR } = _codex();
      const ids = new Set();
      for (const p of listOpenCodexRolloutPaths({ sessionsDir: CODEX_SESSIONS_DIR })) { const t = codexThreadIdOf(p); if (t) ids.add(t); }
      return { result: [...ids] };
    }
    case 'codexRolloutHolders': {
      // B-7e2d (主开发 r11456): the open-rollout walk WITH each rollout's holder, its ancestors and its thread's kind — the witness of
      // a conversation's OWN thread (codex-session-store ownThreadOf). Off the loop as the open-rollout walk is: on the MAIN thread
      // (the pool down) it answers null = not known, never the whole process walk on the loop; null too with no process file system
      if (isMainThread) return { result: null };
      const { listOpenCodexRolloutHolders } = require('./discovery-facts');
      const { CODEX_SESSIONS_DIR } = _codex();
      return { result: listOpenCodexRolloutHolders({ sessionsDir: CODEX_SESSIONS_DIR }) };
    }
    case 'locate': {
      // lane layout-stopped-window r2: does a conversation have a transcript HERE — its harness descriptor's own
      // `store.locate(id, cwd)` (claude: the path rule, then the projects scan; codex: the rollout walk), run where a walk may
      // take its time (boot-restore's dead-socket retire asks it). On the main thread (the pool down) it answers null =
      // unknown: never a sync walk on the loop.
      // lane dead-socket-keeps-chat-meta: a null from locate is «no transcript» ONLY where the descriptor says its locate is
      // proof (`store.locateIsProof` — claude, codex: the conversation IS a file locate finds); agy's sqlite store and an ACP
      // agent's answer null for EVERY id (no file to locate) — that is «unknown», and the kept stopped meta stays (2.369.365
      // deleted the owner's kind of session — a local agy chat — once this answered `false` for it)
      if (isMainThread) return { result: null };
      const h = require('./harnesses').list().find((x) => x && x.id === payload.backend);
      if (!(h && h.store && typeof h.store.locate === 'function')) return { result: null };
      if (payload.path === true) return { result: { fp: h.store.locate(payload.id, payload.cwd || '') || null } };   // r15241 (B-54e3 unit 3): the place itself, asked by an older page whose memory names none that stands (src/transcript-service.js searchPlace)
      return { result: h.store.locate(payload.id, payload.cwd || '') ? true : h.store.locateIsProof === true ? false : null };
    }
    case 'goesOnFrom': return { result: require('./harnesses').get(payload.backend).store.goesOnFrom(payload.fp) };   // the rule of `earlierFiles` (below) for ONE file, a paired machine's copy (its fetch, src/hosts.js _fetchFilesBefore)
    case 'earlierFiles': {
      // B-437e unit 1 B2 under r15241: THE FILES BEFORE A TAKEN-BACK CONVERSATION's PRESENT ONE (the descriptor's `earlierFiles`), their heads
      // read here, never on the hub's loop (src/transcript-service.js earlierOf). Its first call is the present file's stat, as every
      // reader's of an older page: a place with no file goes on to the next one
      require('fs').statSync(payload.fp);
      const { store } = require('./harnesses').get(payload.backend);
      return store.earlierFiles(payload.id, payload.fp, payload.known || []).then((result) => ({ result }));
    }
    case 'picture': { // lane chat-attachments-persist (the cut): a picture read from the record it came in — its span in the file
      // (src/transcript-picture.js; this thread's index of the file is kept and EXTENDED, never rebuilt, while it only grows).
      // ASYNC (fs.promises): the inline fallback (SafeFs awaits it) never holds the hub's loop
      // the place's file through the harness's own locate (a walk may take its time HERE, never on the hub's loop)
      if (isMainThread) return { result: { unavailable: true } };
      require('./own-thread-fs.js').install();   // row B-e5ba: its reads stand in THIS thread, never in one of the file threads the whole hub shares
      const TP = require('./transcript-picture.js'), q = payload || {};
      const h = require('./harnesses').list().find((x) => x && x.id === q.backend);   // transcript-service named it (its norm)
      const locate = h && h.store && typeof h.store.locate === 'function' ? (id, cwd) => h.store.locate(id, cwd) : null;
      if (q.present && h && h.store && typeof h.store.noteFetched === 'function') h.store.noteFetched(q.tx, q.present);   // B-437e unit 1 B2: the hub knows a later file of this conversation
      return TP.placeFile({ backend: q.backend, tx: q.tx, cwd: q.cwd, agent: q.agent }, { locate })
        .then((fp) => (fp ? TP.findAmong(fp, { backend: q.backend, key: q.key, n: q.n }, q.agent ? null : h && h.store, q.tx) : { unknown: true }))
        .then((result) => ({ result }));
    }
    case 'cardWhole': return require('./card-whole.js').wholeOf(payload || {}).then((result) => ({ result }));   // row B-333c: a card that a conversation's record keeps in part
    case 'pictureHeld': return { result: require('./transcript-picture.js').reader().held() };
    case 'taskLines': { // B-299b A2: a claude transcript's task-tool lines past a byte offset, parsed to their facts (session-store
      // taskLinesSince — the warm's task scan). On the main thread (the pool down) it answers null: never a read on the loop
      // …except where no such worker ships (the device agent's bundle — its read's MUST-2): the device reads its own transcript
      // in place, on its own loop, as the release did there (the hub's checkout always has this script)
      if (isMainThread && SHIPPED()) return { result: null };
      return { result: require('./session-store').taskLinesSince(payload.fp, payload.offset || 0) };
    }
    case 'folds': { // E3 (主开发 r7106): the transcript's folds — the turns before a range (turnsIn), its cut rows (cutsIn), what this worker holds (status)
      return { result: _codex().transcriptFolds(payload.fp, payload.backend, payload.q || {}, payload.sent || null) };
    }
    case 'convert': { // E4 stage 1 (主开发 r8154): the converter's own pass, resident in the lane 'convert' — a page of it, a range, its status
      return { result: _codex().transcriptConvert(payload.fp, payload.backend, payload.q || {}, payload.page || null) };
    }
    case 'search': { // E5 unit 1 (lane bl-chat-c, 主开发 r9257 / r9267): ONE STEP of a search ask in the lane 'search' — the line index walked
      // newest first, each candidate judged on its cards' text (codex.js transcriptSearch → src/transcript-search.js); holds nothing
      // between steps (the ask's state rides each step). INERT: no route asks it yet
      return { result: _codex().transcriptSearch(payload.fp, payload.backend, payload.q || {}) };
    }
    case 'foldLine': { // E3 (r7106 (C)): ONE long line judged on the release's own road (the general pool's parse; in place on a device)
      return { result: _codex().foldLineJudged(payload) };
    }
    case '__sleep': { // test hook (deadline/restart path)
      const until = Date.now() + (payload.ms || 1000);
      while (Date.now() < until) { /* burn */ }
      return { result: true };
    }
    default:
      throw Object.assign(new Error('unknown transcript op: ' + op), { code: 'EBADOP' });
  }
}

if (!isMainThread && parentPort) {
  const { answerMemory, setCounted } = require('./worker-memory.js');
  setCounted(() => { const C = require.cache[require.resolve('./adapters/codex')] ? _codex() : null; return C && typeof C.convertCounted === 'function' ? C.convertCounted() : null; });   // E4: the convert lane's passes, counted (none loaded: none)
  parentPort.on('message', (msg) => {
    if (answerMemory(msg, parentPort)) return; // the memory census (src/worker-memory.js)
    const { id, op, payload } = msg || {};
    const fail = (e) => parentPort.postMessage({ id, ok: false, error: { message: e.message, code: e.code, ...(e.params ? { params: e.params } : {}) } });   // params: which record is not unpacked yet (src/zst-plain.js plainJsonlPath)
    try {
      const out = runOp(op, payload);
      if (out && typeof out.then === 'function') out.then(({ result }) => parentPort.postMessage({ id, ok: true, result }), fail);   // an async op (picture)
      else parentPort.postMessage({ id, ok: true, result: out.result });
    } catch (e) { fail(e); }
  });
}

module.exports = { runOp };
