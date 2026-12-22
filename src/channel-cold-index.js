'use strict';
// B-f37d C1a (lane bl-scratch, 主开发 r6756 / r7013 / r7144): THE BORN-COLD ARCHIVE's INDEX — PURE: no require, no clock, no random,
// no process; plain typed arrays only. The archive's reader thread builds and merges it (src/channel-cold-worker.js), the main thread reads it.
//
// THE LAYOUT (the C0 memo's F3; measure m4: 29 B a cold thread): ord = a dense number in segment order.
//   H Float64 the print · A Float64 lastAt · O Uint32 the row line's offset in its FILE (its length: the next ord's offset in the
//   same segment, or that segment's end) · K Uint32 ords by print · T Uint32 ords by lastAt descending · L (C5 unit B: the LIVE places
//   of T as a hierarchical bitmap, 32 a word, each word's summary bit one level up — the next live place in a few words, a shadowed or
//   dead run never walked; about 0.13 B a thread) · F Uint8 (bit 0 SHADOWED:
//   the key is hot; bit 1 DEAD: a higher segment holds the key) — and the segment table (its number, first ord, rows, its rows end).
// THE RULES (F5): a key in the hot index wins over every cold copy (SHADOWED, set from the hot keys); among cold copies the HIGHEST
// segment number wins, the lower is DEAD; a dead or shadowed ord is in no count. Equal prints inside ONE segment are two keys under
// one print (a collision): both live, both returned by lookup — the caller reads each until an id matches (the print finds, the
// id read proves).
// A MERGE never writes into the arrays it was handed: a landed segment makes NEW arrays (C1b takes the new generation by one
// assignment); the old index stays whole for every reader of it.
// THE ALLOCATOR (C1b's first commit, 主开发 r7298 (5) yes — additive): fromSegments and merge take `alloc(Ctor, n)`, plain arrays by
// default (this suite's), SHARED ones in C1b's reader thread (`sharedAlloc`: the main thread reads the reader's generation without a
// copy). A generation's buffers are SIZED ONCE (r7298 (4)): a fixed SharedArrayBuffer of exactly n elements, never a growable one.

const SHADOWED = 1, DEAD = 2;
const plainAlloc = (C, n) => new C(n);
const sharedAlloc = (C, n) => new C(new SharedArrayBuffer(n * C.BYTES_PER_ELEMENT));
/** The bytes a generation's arrays hold (H A O K T F: 29 a thread — the memo's m4). */
const bytesOf = (ix) => (ix ? ix.H.byteLength + ix.A.byteLength + ix.O.byteLength + ix.K.byteLength + ix.T.byteLength + ix.F.byteLength + (ix.L ? ix.L.reduce((s, w) => s + w.byteLength, 0) : 0) : 0);
/** C5 unit B: the live bitmap's own bytes for n threads (its words at every level) — what bytesOf adds to the 29 B a thread */
/** C5's follow (主开发 r9483): THE BYTES n threads' arrays carry WITH their live bitmap — what the one ceiling is asked of */
const bytesFor = (n) => n * BYTES_PER_THREAD + liveBytes(n);
function liveBytes(n) { let b = 0, len = Math.ceil(n / 32); if (n > 0) for (;;) { b += len * 4; if (len <= 1) break; len = Math.ceil(len / 32); } return b; }
const BYTES_PER_THREAD = 29;

/** Build from parsed segments ({head, threads} of src/channel-cold-format.js parse, each with its file offsets) — or from the
 *  pure test's own rows. segs: [{ seg, rows, rowsAt, ends: [offset…, end] (the row lines' offsets in the file, rows + 1),
 *  prints: [], lastAts: [] }]. */
function fromSegments(segs, alloc = plainAlloc) {
  const list = segs.slice().sort((a, b) => a.seg - b.seg);
  for (let i = 1; i < list.length; i++) if (list[i].seg === list[i - 1].seg) throw new Error(`cold index: segment ${list[i].seg} twice`);
  const n = list.reduce((s, g) => s + g.rows, 0);
  const H = alloc(Float64Array, n), A = alloc(Float64Array, n), O = alloc(Uint32Array, n), F = alloc(Uint8Array, n);
  const table = [];
  let ord = 0;
  for (const g of list) {
    if (g.prints.length !== g.rows || g.lastAts.length !== g.rows || g.ends.length !== g.rows + 1) throw new Error(`cold index: segment ${g.seg}'s columns do not match its rows`);
    table.push({ seg: g.seg, first: ord, rows: g.rows, end: g.ends[g.rows] });
    for (let i = 0; i < g.rows; i++, ord++) { H[ord] = g.prints[i]; A[ord] = g.lastAts[i]; O[ord] = g.ends[i]; }
  }
  return derive({ H, A, O, F, table, n }, alloc);
}

// K (ords by print, ties by ord) and T (ords by lastAt descending, ties by ord); then the dead rule over K
function derive(ix, alloc = plainAlloc) {
  const { H, A, F, n } = ix;
  const K = alloc(Uint32Array, n), T = alloc(Uint32Array, n);
  for (let i = 0; i < n; i++) { K[i] = i; T[i] = i; }
  K.sort((a, b) => (H[a] - H[b]) || (a - b));
  T.sort((a, b) => (A[b] - A[a]) || (a - b));
  const segOf = segOfFn(ix.table);
  for (let i = 0; i < n;) {   // a run of equal prints: every ord below the highest SEGMENT of the run is dead
    let j = i + 1; while (j < n && H[K[j]] === H[K[i]]) j++;
    if (j - i > 1) { let top = -1; for (let k = i; k < j; k++) top = Math.max(top, segOf(K[k]).seg); for (let k = i; k < j; k++) if (segOf(K[k]).seg !== top) F[K[k]] |= DEAD; }
    i = j;
  }
  // C5 unit C (主开发 r9321): THE GENERATION's COUNTS AND ITS SEGMENTS' TIMES, computed HERE (the reader's) from the bits it was handed —
  // the main thread never walks a generation: its swap and ready start from these and move them by each shadow's own answer
  let dead = 0, shadowed = 0, liveN = 0;
  for (let i = 0; i < n; i++) { const f = F[i]; if (f & DEAD) dead++; else if (f & SHADOWED) shadowed++; else liveN++; }
  const segT = ix.table.map((g) => { let mx = -Infinity, mn = Infinity; for (let o = g.first; o < g.first + g.rows; o++) { const a = A[o]; if (a > mx) mx = a; if (a < mn) mn = a; } return { seg: g.seg, first: g.first, rows: g.rows, maxAt: mx, minAt: mn }; });
  return Object.freeze({ ...ix, K, T, L: liveBits(ix.F, T, n, alloc), meter: { hops: 0 }, kept0: { rows: n, dead, shadowed, live: liveN }, segT });
}
/** C5 unit B (主开发 r9321): THE LIVE BITMAP of T's places — level 0: bit p set while T[p]'s ord is live; level k+1: bit w set while
 *  level k's word w holds any bit; up to a level of one word. Built whole here (the reader's, with the generation), from the bits this
 *  generation was handed; after the post the MAIN thread alone clears bits (a shadow, a dead mark), as it alone writes F */
function liveBits(F, T, n, alloc = plainAlloc) {
  const L = [];
  if (n <= 0) return L;
  let len = Math.ceil(n / 32), w0 = alloc(Uint32Array, len);
  for (let p = 0; p < n; p++) if (!(F[T[p]] & (DEAD | SHADOWED))) w0[p >>> 5] |= (1 << (p & 31));
  L.push(w0);
  while (len > 1) {
    const below = L[L.length - 1], up = alloc(Uint32Array, Math.ceil(len / 32));
    for (let w = 0; w < len; w++) if (below[w]) up[w >>> 5] |= (1 << (w & 31));
    L.push(up); len = up.length;
  }
  return L;
}

const segOfFn = (table) => (ord) => { let lo = 0, hi = table.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (table[mid].first <= ord) lo = mid; else hi = mid - 1; } return table[lo]; };

/** Where an ord's line stands: {seg, offset, length} — one read of that range proves its id. */
function lineAt(ix, ord) {
  const g = segOfFn(ix.table)(ord), next = ord + 1 < g.first + g.rows ? ix.O[ord + 1] : g.end;
  return { seg: g.seg, offset: ix.O[ord], length: next - ix.O[ord] };
}

/** Every NOT-DEAD ord under a print (a binary search in K): none = surely not archived, zero reads. */
function lookup(ix, print) {
  const { H, K, F, n } = ix;
  let lo = 0, hi = n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (H[K[mid]] < print) lo = mid + 1; else hi = mid; }
  const out = [];
  for (let i = lo; i < n && H[K[i]] === print; i++) if (!(F[K[i]] & DEAD)) out.push(K[i]);
  return out;
}

const live = (ix, ord) => !(ix.F[ord] & (DEAD | SHADOWED));
const ctz = (v) => 31 - Math.clz32(v & -v);
/** C5 unit B: the first LIVE place of T at or after i (n: none) — a climb through the bitmap's levels to the first word holding a
 *  live bit, and a descent: each word read counted on the generation's meter (the scale gate's seam: words read a page) */
function nextLive(ix, i) {
  const L = ix.L, n = ix.n, m = ix.meter;
  if (!L) { while (i < n && !live(ix, ix.T[i])) { i++; if (m) m.hops++; } return i; }   // a generation of before unit B: the walk
  if (i >= n || !L.length) return n;
  let p = i, k = 0;
  for (; k < L.length; k++) {
    const w = p >>> 5;
    if (w >= L[k].length) return n;
    if (m) m.hops++;
    const word = L[k][w] & (~0 << (p & 31));
    if (word) { p = (w << 5) + ctz(word); break; }
    p = w + 1;
  }
  if (k === L.length) return n;
  for (k -= 1; k >= 0; k--) { if (m) m.hops++; p = (p << 5) + ctz(L[k][p]); }
  return p < n ? p : n;
}
/** C5 unit C's follow (主开发 r9765 (a)): the LAST live place at or before p (a climb and a descent of the bitmap, backward), -1 none */
function prevLive(ix, p) {
  const L = ix.L;
  if (!L || !L.length) { while (p >= 0 && !live(ix, ix.T[p])) p--; return p; }
  if (p < 0) return -1;
  let k = 0;
  for (; k < L.length; k++) {
    const w = p >>> 5, b = p & 31, word = L[k][w] & (b === 31 ? ~0 : ((1 << (b + 1)) - 1));
    if (word) { p = (w << 5) + (31 - Math.clz32(word)); break; }
    if (w === 0) return -1;
    p = w - 1;
  }
  if (k === L.length) return -1;
  for (k -= 1; k >= 0; k--) p = (p << 5) + (31 - Math.clz32(L[k][p]));
  return p;
}
/** the last LIVE place of the run at time `at` (a stale bit cleared on the way), -1 when none is left */
function lastLiveAt(ix, at) {
  const lo = seek(ix, at);
  let p = prevLive(ix, seekBelow(ix, at) - 1);
  while (p >= lo && !live(ix, ix.T[p])) { clearPlace(ix, p); p = prevLive(ix, p - 1); }
  return p >= lo ? p : -1;
}
/** C5 unit B: an ord's own place in T — a BINARY search on T's order (lastAt descending, a tie by ord ascending) → its place | -1 */
function posOf(ix, ord) {
  const { A, T } = ix, a = A[ord];
  let lo = 0, hi = ix.n;
  while (lo < hi) { const mid = (lo + hi) >> 1, o = T[mid], b = A[o]; if (b > a || (b === a && o < ord)) lo = mid + 1; else hi = mid; }
  return lo < ix.n && T[lo] === ord ? lo : -1;
}
/** C5 unit B: a place that stopped being live — its bit cleared, and each summary bit above whose word became empty */
function clearPlace(ix, p) {
  const L = ix.L;
  if (!L || p < 0) return;
  for (let k = 0; k < L.length; k++) { const w = p >>> 5; L[k][w] &= ~(1 << (p & 31)); if (L[k][w]) return; p = w; }
}
/** C5 unit B: a DEAD mark set by the main thread (a segment a page found torn) — its place leaves the bitmap too */
function dead(ix, ord) { if (ix.F[ord] & DEAD) return 0; const was = live(ix, ord); ix.F[ord] |= DEAD; if (was) clearPlace(ix, posOf(ix, ord)); return was ? 1 : 2; }   // C5 unit C: 1 a live ord, 2 a shadowed one, 0 none
/** The counts F10 keeps: rows, dead, shadowed, and the live (in the list's sums). */
function counts(ix) {
  let dead = 0, shadowed = 0, liveN = 0;
  for (let i = 0; i < ix.n; i++) { const f = ix.F[i]; if (f & DEAD) dead++; else if (f & SHADOWED) shadowed++; else liveN++; }
  return { rows: ix.n, dead, shadowed, live: liveN };
}

/** A hot key's print: SHADOWED on every ord under it (the only write the main thread makes — F is its own); → how many LIVE ords it
 *  shadowed now (the live count moves by that much in the turn of its cause). */
function shadow(ix, print) {
  let moved = 0;
  for (const ord of lookup(ix, print)) if (!(ix.F[ord] & SHADOWED)) { const was = live(ix, ord); ix.F[ord] |= SHADOWED; moved++; if (was) clearPlace(ix, posOf(ix, ord)); }   // C5 unit B: its place leaves the bitmap
  return moved;
}

/** B-f37d C4a (lane hub-loop-stalls, 主开发 r8567 / r8585): the first place in T whose time is at or below `at` — a BINARY search
 *  (T is by lastAt descending): log n entries visited, never a walk from the top (a NaN time is no place: 0, as the walk answered) */
function seek(ix, at) {
  const { A, T } = ix;
  let lo = 0, hi = ix.n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (A[T[mid]] > at) lo = mid + 1; else hi = mid; }
  return lo;
}

/** C5 unit B (ii): the first place of T whose time is BELOW `at` — with seek, the run of one time as [seek, seekBelow) (two binary
 *  searches, never a walk) */
function seekBelow(ix, at) { const { A, T } = ix; let lo = 0, hi = ix.n; while (lo < hi) { const mid = (lo + hi) >> 1; if (A[T[mid]] >= at) lo = mid + 1; else hi = mid; } return lo; }
/** THE PAGE's CANDIDATES after a cursor ({lastAt, key} | null): live ords by T — every ord at the cursor's own time (its key decides,
 *  once the lines are read: memory holds no key), then the next `n` ords older than it, widened to every ord at the time of the
 *  last one (a tie at the page's edge is settled by the key too). The caller reads them in ONE batch and orders them by pageOrder.
 *  C5 unit B (主开发 r9321): the live places come by the LIVE BITMAP — a shadowed or dead run is jumped, never walked (a place found
 *  not live after all is cleared and jumped: the bound never rests on every mark having reached the bitmap).
 *  C5 unit B (ii) (主开发 r9406): a time whose run is longer than `cap` is NEVER listed (every place at that time counts — shadowed and
 *  dead ones too: a run of 401 places with 300 shadowed takes the reader's road, slower, never wrong) — the FIRST such run a call meets
 *  past the cursor's own tie (the cursor's own time, or the first time after it) is NAMED (`out.run = {at}`: its order is the reader's,
 *  a page at a time; ords of the cursor's own tie stand ABOVE it, the candidates go on BELOW it).
 *  ITS FOLLOW (主开发 r9483 musts 1 and 2): `out.stop = {at, run}` — THE FIRST LIVE TIME THIS CALL DID NOT LIST (a later long run, or the
 *  thread past the n-th and its tie; null: the archive ends there): a caller's cut — nothing at or below it was tried — whatever the
 *  call met there. So a call lists at most n + 2 × cap ords (the cursor's tie and the edge's tie, each at most cap) */
function pageCandidates(ix, before, n, cap = Infinity) {
  const { A, T } = ix, out = [];
  const next = (i) => { let j = nextLive(ix, i); while (j < ix.n && !live(ix, T[j])) { clearPlace(ix, j); j = nextLive(ix, j + 1); } return j; };
  let i = 0, tie = 0;
  if (before) {
    const at = Number(before.lastAt);
    i = seek(ix, at);   // C4a: the cursor's place by a binary search (the walk from the top visited every newer entry)
    if (seekBelow(ix, at) - i > cap) {   // C5 unit B (ii): the cursor at a long run's time — named (unless past every key), passed here
      if (String(before.key) !== '\uffff') { const j = next(i); if (j < ix.n && A[T[j]] === at) out.run = { at }; }
      i = seekBelow(ix, at);
    }
    for (i = next(i); i < ix.n && A[T[i]] === at; i = next(i + 1)) out.push(T[i]);
    tie = out.length;
  } else i = next(0);
  let taken = 0, edge = null;
  out.stop = null;
  for (; i < ix.n; i = next(i + 1)) {
    const ord = T[i];
    if (A[ord] !== edge && seekBelow(ix, A[ord]) - seek(ix, A[ord]) > cap) {   // C5 unit B (ii): a long run is never listed
      if (out.length > tie || out.run) { out.stop = { at: A[ord], run: true }; break; }   // r9483: the call ends before it — and SAYS so
      out.run = { at: A[ord] }; i = seekBelow(ix, A[ord]) - 1; continue;   // the first thing met past the cursor's tie: named, the candidates go on below it
    }
    if (taken >= n && A[ord] !== edge) { out.stop = { at: A[ord], run: false }; break; }   // r9483: the first thread not listed
    out.push(ord); taken++; edge = A[ord];
  }
  return out;
}

/** The floor count: how many LIVE ords are strictly older than a time (what lies below a page). */
function floorCount(ix, at) {
  let c = 0;
  for (let i = ix.n - 1; i >= 0 && ix.A[ix.T[i]] < at; i--) if (live(ix, ix.T[i])) c++;
  return c;
}

/** MERGE one landed segment: NEW arrays, the old index untouched (C1b takes the generation by one assignment). A segment number at or
 *  below one already held is refused (a segment is written once, numbers only rise). F's bits are carried; the dead rule derived again. */
function merge(ix, g, alloc = plainAlloc) {
  if (ix.table.length && g.seg <= ix.table[ix.table.length - 1].seg) throw new Error(`cold index: segment ${g.seg} is not above ${ix.table[ix.table.length - 1].seg}`);
  if (g.prints.length !== g.rows || g.lastAts.length !== g.rows || g.ends.length !== g.rows + 1) throw new Error(`cold index: segment ${g.seg}'s columns do not match its rows`);
  const n = ix.n + g.rows;
  const H = alloc(Float64Array, n), A = alloc(Float64Array, n), O = alloc(Uint32Array, n), F = alloc(Uint8Array, n);
  H.set(ix.H); A.set(ix.A); O.set(ix.O); for (let i = 0; i < ix.n; i++) F[i] = ix.F[i] & SHADOWED;   // DEAD is derived again
  for (let i = 0; i < g.rows; i++) { H[ix.n + i] = g.prints[i]; A[ix.n + i] = g.lastAts[i]; O[ix.n + i] = g.ends[i]; }
  return derive({ H, A, O, F, table: [...ix.table, { seg: g.seg, first: ix.n, rows: g.rows, end: g.ends[g.rows] }], n }, alloc);
}

/** C5 unit A1 (主开发 r9321): THE READER's SORTS IN SLICES — a generation built (fromSegmentsAsync) or merged (mergeAsync) gives the turn
 *  back every SORT_SLICE moves, so a keyed read posted meanwhile (a person's page) is answered between two slices, never behind the whole
 *  step. A merge never sorts the whole: the new segment's run (at most 2 048) sorted alone, then merged into the old K and T in ONE linear
 *  pass; a build sorts by runs of RUN0 (natively) merged pairwise. `meter` (the scale gate's seam): {maxStep: the most compare-moves
 *  between two turns — at most SORT_SLICE: every step counts one move an element, and a native run (at most RUN0, counted by its length)
 *  is begun only when it fits in what is left of the slice, else the turn is given first (`fit`) —, turns}. Outside the count: the copies
 *  and zero-fills of whole arrays (a generation's allocations, a merge's copy of the old H, A and O, a sliced sort's scratch and its last
 *  copy) — memcpy-sized, on the reader thread. The results equal the synchronous forms'. Unit A1's follow (主开发 r10203): a merge's new
 *  run is sorted by the same sliced sort, a build's segment copied one move a row, the dead rule's walks and the live bitmap's upper
 *  levels one move an element — A1 stated SORT_SLICE + RUN0 and passed it where a whole step followed a remainder. */
const SORT_SLICE = 16384, RUN0 = 1024;
const sliceOf = (turn, meter) => {
  const s = { moves: 0,
    async flush() { if (meter) { if (s.moves > meter.maxStep) meter.maxStep = s.moves; meter.turns++; } s.moves = 0; await turn(); },
    async fit(c) { if (s.moves && s.moves + c > SORT_SLICE) await s.flush(); },   // a whole step of c moves begun only where it fits
    end() { if (meter && s.moves > meter.maxStep) meter.maxStep = s.moves; } };
  return s;
};
async function sortSliced(a, cmp, s) {
  const n = a.length;
  for (let i = 0; i < n; i += RUN0) { const j = Math.min(n, i + RUN0); await s.fit(j - i); a.subarray(i, j).sort(cmp); s.moves += j - i; if (s.moves >= SORT_SLICE) await s.flush(); }
  if (n <= RUN0) return;
  let src = a, dst = new Uint32Array(n);
  for (let w = RUN0; w < n; w *= 2) {
    for (let lo = 0; lo < n; lo += 2 * w) {
      const mid = Math.min(n, lo + w), hi = Math.min(n, lo + 2 * w);
      let i = lo, j = mid, k = lo;
      while (k < hi) {
        if (j >= hi || (i < mid && cmp(src[i], src[j]) <= 0)) dst[k++] = src[i++]; else dst[k++] = src[j++];
        if (++s.moves >= SORT_SLICE) await s.flush();
      }
    }
    const x = src; src = dst; dst = x;
  }
  if (src !== a) a.set(src);
}
/** two sorted runs into `out`, linear, the turn given back at each slice */
async function mergeRuns(a, b, out, cmp, s) {
  let i = 0, j = 0, k = 0;
  while (k < out.length) {
    if (j >= b.length || (i < a.length && cmp(a[i], b[j]) <= 0)) out[k++] = a[i++]; else out[k++] = b[j++];
    if (++s.moves >= SORT_SLICE) await s.flush();
  }
}
/** derive's work in slices (K and T sorted here unless handed: a merge hands them merged) */
async function deriveSliced(ix, alloc, s, sorted = null) {
  const { H, A, F, n } = ix;
  const byPrint = (a, b) => (H[a] - H[b]) || (a - b), byTime = (a, b) => (A[b] - A[a]) || (a - b);
  let K, T;
  if (sorted) { K = sorted.K; T = sorted.T; } else {
    K = alloc(Uint32Array, n); T = alloc(Uint32Array, n);
    for (let i = 0; i < n; i++) { K[i] = i; T[i] = i; if (++s.moves >= SORT_SLICE) await s.flush(); }
    await sortSliced(K, byPrint, s); await sortSliced(T, byTime, s);
  }
  const segOf = segOfFn(ix.table);
  for (let i = 0; i < n;) {   // the dead rule, as derive's — one move an element of each walk (r10203: a print's copies never one whole step)
    let j = i + 1; while (j < n && H[K[j]] === H[K[i]]) { j++; if (++s.moves >= SORT_SLICE) await s.flush(); }
    if (j - i > 1) {
      let top = -1;
      for (let k = i; k < j; k++) { top = Math.max(top, segOf(K[k]).seg); if (++s.moves >= SORT_SLICE) await s.flush(); }
      for (let k = i; k < j; k++) { if (segOf(K[k]).seg !== top) F[K[k]] |= DEAD; if (++s.moves >= SORT_SLICE) await s.flush(); }
    }
    i = j; if (++s.moves >= SORT_SLICE) await s.flush();
  }
  let dead = 0, shadowed = 0, liveN = 0;
  for (let i = 0; i < n; i++) { const f = F[i]; if (f & DEAD) dead++; else if (f & SHADOWED) shadowed++; else liveN++; if (++s.moves >= SORT_SLICE) await s.flush(); }
  const segT = sorted && sorted.segT ? sorted.segT : [];
  for (let q = segT.length; q < ix.table.length; q++) {
    const g = ix.table[q]; let mx = -Infinity, mn = Infinity;
    for (let o = g.first; o < g.first + g.rows; o++) { const a = A[o]; if (a > mx) mx = a; if (a < mn) mn = a; if (++s.moves >= SORT_SLICE) await s.flush(); }
    segT.push({ seg: g.seg, first: g.first, rows: g.rows, maxAt: mx, minAt: mn });
  }
  const L = [];
  if (n > 0) {
    let len = Math.ceil(n / 32), w0 = alloc(Uint32Array, len);
    for (let p = 0; p < n; p++) { if (!(F[T[p]] & (DEAD | SHADOWED))) w0[p >>> 5] |= (1 << (p & 31)); if (++s.moves >= SORT_SLICE) await s.flush(); }
    L.push(w0);
    while (len > 1) {   // r10203 (2): each upper level one move a word, the turn given inside it (a level is n/32 words: it grows with the threads)
      const below = L[L.length - 1], up = alloc(Uint32Array, Math.ceil(len / 32));
      for (let w = 0; w < len; w++) { if (below[w]) up[w >>> 5] |= (1 << (w & 31)); if (++s.moves >= SORT_SLICE) await s.flush(); }
      L.push(up); len = up.length;
    }
  }
  s.end();
  return Object.freeze({ ...ix, K, T, L, meter: { hops: 0 }, kept0: { rows: n, dead, shadowed, live: liveN }, segT });
}
/** fromSegments in slices (the reader's build) */
async function fromSegmentsAsync(segs, alloc = plainAlloc, turn = () => Promise.resolve(), meter = null) {
  const s = sliceOf(turn, meter);
  const list = segs.slice().sort((a, b) => a.seg - b.seg);
  for (let i = 1; i < list.length; i++) if (list[i].seg === list[i - 1].seg) throw new Error(`cold index: segment ${list[i].seg} twice`);
  const n = list.reduce((m, g) => m + g.rows, 0);
  const H = alloc(Float64Array, n), A = alloc(Float64Array, n), O = alloc(Uint32Array, n), F = alloc(Uint8Array, n);
  const table = [];
  let ord = 0;
  for (const g of list) {
    if (g.prints.length !== g.rows || g.lastAts.length !== g.rows || g.ends.length !== g.rows + 1) throw new Error(`cold index: segment ${g.seg}'s columns do not match its rows`);
    table.push({ seg: g.seg, first: ord, rows: g.rows, end: g.ends[g.rows] });
    for (let i = 0; i < g.rows; i++, ord++) { H[ord] = g.prints[i]; A[ord] = g.lastAts[i]; O[ord] = g.ends[i]; if (++s.moves >= SORT_SLICE) await s.flush(); }   // r10203: one move a row
  }
  return deriveSliced({ H, A, O, F, table, n }, alloc, s);
}
/** merge in slices (the reader's merge): the old K and T kept sorted, the new segment's run merged into each in one linear pass */
async function mergeAsync(ix, g, alloc = plainAlloc, turn = () => Promise.resolve(), meter = null) {
  if (ix.table.length && g.seg <= ix.table[ix.table.length - 1].seg) throw new Error(`cold index: segment ${g.seg} is not above ${ix.table[ix.table.length - 1].seg}`);
  if (g.prints.length !== g.rows || g.lastAts.length !== g.rows || g.ends.length !== g.rows + 1) throw new Error(`cold index: segment ${g.seg}'s columns do not match its rows`);
  const s = sliceOf(turn, meter), n0 = ix.n, n = n0 + g.rows;
  const H = alloc(Float64Array, n), A = alloc(Float64Array, n), O = alloc(Uint32Array, n), F = alloc(Uint8Array, n);
  H.set(ix.H); A.set(ix.A); O.set(ix.O);
  for (let i = 0; i < n0; i++) { F[i] = ix.F[i] & SHADOWED; if (++s.moves >= SORT_SLICE) await s.flush(); }   // DEAD is derived again
  for (let i = 0; i < g.rows; i++) { H[n0 + i] = g.prints[i]; A[n0 + i] = g.lastAts[i]; O[n0 + i] = g.ends[i]; if (++s.moves >= SORT_SLICE) await s.flush(); }
  const byPrint = (a, b) => (H[a] - H[b]) || (a - b), byTime = (a, b) => (A[b] - A[a]) || (a - b);
  const kn = new Uint32Array(g.rows), tn = new Uint32Array(g.rows);
  for (let i = 0; i < g.rows; i++) { kn[i] = n0 + i; tn[i] = n0 + i; if (++s.moves >= SORT_SLICE) await s.flush(); }
  await sortSliced(kn, byPrint, s); await sortSliced(tn, byTime, s);   // r10203 (1): the new run sorted in slices too — never a whole sort after a remainder
  const K = alloc(Uint32Array, n), T = alloc(Uint32Array, n);
  await mergeRuns(ix.K, kn, K, byPrint, s); await mergeRuns(ix.T, tn, T, byTime, s);
  const table = [...ix.table, { seg: g.seg, first: n0, rows: g.rows, end: g.ends[g.rows] }];
  return deriveSliced({ H, A, O, F, table, n }, alloc, s, { K, T, segT: ix.segT ? ix.segT.slice() : null });
}

/** THE TAIL: what landed since the arrays' generation (the landing buffer's prints and the segments not yet merged) — looked at before
 *  K. tail: [{print, seg, ...}]; dropped by segment number once a generation holds that segment. */
const lookupWithTail = (ix, tail, print) => ({ tail: tail.filter((t) => t.print === print), ords: lookup(ix, print) });
const dropTail = (tail, seg) => tail.filter((t) => t.seg !== seg);

/** A parsed segment ({head, threads}) as the index takes it: its prints, lastAts and the row lines' offsets in the file. */
function segmentOf(parsed, printOf) {
  const h = parsed.head, enc = new TextEncoder();
  const ends = [h.rowsAt]; let at = h.rowsAt;
  for (const l of parsed.threads) { at += enc.encode(JSON.stringify(l) + '\n').length; ends.push(at); }
  return { seg: h.seg, rows: h.rows, prints: parsed.threads.map((l) => printOf(h.acct, l.id)), lastAts: parsed.threads.map((l) => l.lastAt), ends };
}

const empty = (alloc) => fromSegments([], alloc);

module.exports = { SHADOWED, DEAD, plainAlloc, sharedAlloc, bytesOf, bytesFor, BYTES_PER_THREAD, fromSegments, segmentOf, empty, lineAt, lookup, counts, shadow, seek, pageCandidates, floorCount, merge, lookupWithTail, dropTail,
  liveBytes, nextLive, posOf, dead, seekBelow, prevLive, lastLiveAt,   // + C5 unit B's (the live bitmap; the long run) and unit C's follow (the live place)
  fromSegmentsAsync, mergeAsync, SORT_SLICE, RUN0 };   // + C5 unit A1's (the reader's sorts in slices)
