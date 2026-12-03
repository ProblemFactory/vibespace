'use strict';
// B-f37d C1a (lane bl-scratch, 主开发 r6756 / r7013 / r7144): THE BORN-COLD ARCHIVE's INDEX — PURE: no require, no clock, no random,
// no process; plain typed arrays only. DARK: nothing in the product calls it (C1b's reader will build it, the main thread will read it).
//
// THE LAYOUT (the C0 memo's F3; measure m4: 29 B a cold thread): ord = a dense number in segment order.
//   H Float64 the print · A Float64 lastAt · O Uint32 the row line's offset in its FILE (its length: the next ord's offset in the
//   same segment, or that segment's end) · K Uint32 ords by print · T Uint32 ords by lastAt descending · F Uint8 (bit 0 SHADOWED:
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
const bytesOf = (ix) => (ix ? ix.H.byteLength + ix.A.byteLength + ix.O.byteLength + ix.K.byteLength + ix.T.byteLength + ix.F.byteLength : 0);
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
  return Object.freeze({ ...ix, K, T });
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
  for (const ord of lookup(ix, print)) if (!(ix.F[ord] & SHADOWED)) { ix.F[ord] |= SHADOWED; moved++; }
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

/** THE PAGE's CANDIDATES after a cursor ({lastAt, key} | null): live ords by T — every ord at the cursor's own time (its key decides,
 *  once the lines are read: memory holds no key), then the next `n` ords older than it, widened to every ord at the time of the
 *  last one (a tie at the page's edge is settled by the key too). The caller reads them in ONE batch and orders them by pageOrder. */
function pageCandidates(ix, before, n) {
  const { A, T } = ix, out = [];
  let i = 0;
  if (before) {
    const at = Number(before.lastAt);
    i = seek(ix, at);   // C4a: the cursor's place by a binary search (the walk from the top visited every newer entry)
    for (; i < ix.n && A[T[i]] === at; i++) if (live(ix, T[i])) out.push(T[i]);
  }
  let taken = 0, edge = null;
  for (; i < ix.n; i++) {
    const ord = T[i];
    if (!live(ix, ord)) continue;
    if (taken >= n && A[ord] !== edge) break;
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

module.exports = { SHADOWED, DEAD, plainAlloc, sharedAlloc, bytesOf, BYTES_PER_THREAD, fromSegments, segmentOf, empty, lineAt, lookup, counts, shadow, seek, pageCandidates, floorCount, merge, lookupWithTail, dropTail };
