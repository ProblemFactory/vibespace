'use strict';
// B-f37d C1b (lane bl-scratch, 主开发 r6756 / r7257 / r7298): THE COLD ARCHIVE's READER — ONE worker thread, the only reader of an
// account's archive (data/channels/<account>/cold/: manifest.json and seg-<6 digits>.vsc, every name from the manifest — the
// folder is never listed). Made by src/channel-cold-store.js at the first need after its start() (who calls that: the head there).
// THE MAIN THREAD READS NOTHING OF THE ARCHIVE (kb-design-lessons §19): every byte is read here, by fs.promises (this thread's own: src/own-thread-fs.js), a file opened,
// read and closed inside ONE call (no descriptor kept between calls); the main thread gets parsed answers and the arrays.
// THE ONE-WRITER LAW (r7298 (1)): this thread builds a generation's H A O K T F in SharedArrayBuffers (C1a's index with the shared
// allocator) and posts them; after the post it never writes them again. F is the main thread's alone from then on: a merge here
// READS the old generation's F while the main thread may write it, so nothing built here depends on F being current — the main
// thread's swap shadows again (the store's laws (a) and (d)).
// ITS BOUND IS PROGRESS (主开发 r8142 (2)): a walk says when it STARTS and after each segment (`progress`), so the store bounds a step, never
// the wait in this thread's queue. A SEGMENT IS READ AT THE MANIFEST's SIZE (r8142 (6)): a file of another size is torn «size» before
// anything is allocated for it.
// ITS ORDER: a keyed read (rows, manifest) starts at once, that is as soon as the one ask that stands has come back; builds, merges, scans and the newest's walk run one at a time and yield
// between segments, so a keyed read is never behind a whole build. A forget drops what is queued for that folder and answers once
// nothing of it is in flight (no descriptor open).
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
require('./own-thread-fs.js').install();   // row B-e5ba: each of its asks stands in THIS thread, never in one of the file threads the whole hub shares
const path = require('path');
const crypto = require('crypto');
const { answerMemory } = require('./worker-memory.js');
const { readExact } = require('./read-exact.js');   // the short-read law's one counted reader (r7700): every range of the archive
const F = require('./channel-cold-format.js');
const X = require('./channel-cold-index.js');

const MANIFEST = 'manifest.json';
const segName = (n) => `seg-${String(n).padStart(6, '0')}.vsc`;
const sum = (b) => crypto.createHash('sha1').update(b).digest('hex');
// a test's hold AFTER a merge built its arrays and BEFORE it posts them (the store's suite: a shadow set in that window) — 0 in the product
const HOLD_MS = Math.max(0, Math.min(5000, Number(workerData && workerData.holdMs) || 0));
// C5 unit A1: a test's own slowness — each sorting slice's turn held this long (the scale gate judges the ORDER of answers, never a clock)
const SLICE_MS = Math.max(0, Math.min(1000, Number(workerData && workerData.sliceMs) || 0));
const sliceTurn = (m) => () => { beat(m); return SLICE_MS ? new Promise((z) => setTimeout(z, SLICE_MS)) : turn(); };
const turn = () => new Promise((r) => setImmediate(r));

const forgotAt = new Map();   // folder → the id of its forget: an op asked before it is answered «forgotten», never run
const inflight = new Map();   // folder → Set of promises of its ops running now
let openNow = 0;               // descriptors this thread holds now (each call closes its own)
let closeFailed = 0;           // closes that failed: each descriptor still counted open — the forget's answer says both
const forgotten = (m) => forgotAt.has(m.dir) && m.id < forgotAt.get(m.dir);

/** one file's range, or the whole file AT A SIZE THE CALLER KNOWS (`size`: the manifest's bytes) or its own (the manifest): opened,
 *  read, closed — a file of another size is a named refusal BEFORE anything is allocated, a short read too (the file is not what it says) */
async function readRange(file, offset = 0, length = null, size = null) {
  const fh = await fs.promises.open(file, 'r'); openNow++;
  try {
    let len = length;
    if (len == null) {
      const st = await fh.stat();
      if (!st.isFile()) throw Object.assign(new Error('not a file'), { code: 'ENOTFILE' });   // no answer, never a verdict on the bytes
      if (size != null && st.size !== size) throw Object.assign(new Error(`its size (${st.size} bytes) is not the manifest's (${size})`), { code: 'ESIZE' });
      len = size != null ? size : st.size;
    }
    const buf = Buffer.alloc(len);
    const at = await readExact(fh, buf, 0, len, offset);   // the counted reader (r7712's debt row moved: this file is touched by B-f37d C4b)
    if (at !== len) throw Object.assign(new Error(`a short read (${at} of ${len} bytes)`), { code: 'ESHORT' });
    return buf;
  } finally {
    // a failed close is its own fact: counted, and its descriptor still counted open (the forget's answer says both) — never swallowed
    try { await fh.close(); openNow--; } catch { closeFailed++; }
  }
}
const bytesOf = (buf) => new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
/** C4b: ONE range read on a descriptor the caller holds (a short read is a named refusal: the file is not what was built) */
async function readOn(fh, offset, len) {
  const buf = Buffer.alloc(len);
  const at = await readExact(fh, buf, 0, len, offset);   // the counted reader (r7700)
  if (at !== len) throw Object.assign(new Error(`a short read (${at} of ${len} bytes)`), { code: 'ESHORT' });
  return buf;
}
/** B-f37d C4b (C4a's round, its should on a page's tear): a file NOT FOUND is a verdict on that file only while its FOLDER stands — the
 *  archive's folder itself absent (a mount up late, a disk not there yet) is no verdict on any segment: ENOFOLDER, nothing marked,
 *  asked again at the next read */
async function notFound(dir, e) {
  if (!e || e.code !== 'ENOENT') return e;
  try { await fs.promises.stat(dir); return e; } catch (e2) { return e2 && e2.code === 'ENOENT' ? Object.assign(new Error('the archive\'s folder is not there'), { code: 'ENOFOLDER' }) : e; }
}

/** a segment read and judged WHOLE (C1a's parse: size, head, sums, offsets, every line and its print). A missing file or a refusal
 *  is TORN (its reason); any other failure of the read (EIO, EACCES…) is NO ANSWER — thrown, nothing marked. */
async function judged(dir, m, s) {
  let buf;
  try { buf = await readRange(path.join(dir, segName(s.seg)), 0, null, s.bytes); } catch (e0) { const e = await notFound(dir, e0); if (e && (e.code === 'ENOENT' || e.code === 'ESHORT' || e.code === 'ESIZE')) return { torn: { seg: s.seg, reason: e.code === 'ENOENT' ? 'missing' : 'size' } }; throw e; }   // C4b: ENOFOLDER is thrown — no answer, nothing marked
  try {
    const parsed = F.parse(bytesOf(buf), { acct: m.acct, owner: m.owner, seg: s.seg, rows: s.rows, bytes: s.bytes }, { sum });
    return { parsed, g: X.segmentOf(parsed, F.printOf), read: buf.length };
  } catch (e) { if (e && e.reason) return { torn: { seg: s.seg, reason: e.reason }, read: buf.length }; throw e; }
}

/** C5 unit B (ii): the lines of ords of one generation as text (null where a line cannot be read) — one open a segment; with `yieldSegs`
 *  a turn between segments. C5's follow (主开发 r9483): each line that could not be read says WHY (`codes`: its open's or its read's code —
 *  ENOENT / ESHORT a segment not what was built), as the rows road does → {texts, codes} */
async function linesOf(dir, g, ords, yieldSegs) {
  const texts = new Array(ords.length).fill(null), codes = new Array(ords.length).fill(null), bySeg = new Map();
  ords.forEach((o, k) => { const r = X.lineAt(g, o); let a = bySeg.get(r.seg); if (!a) bySeg.set(r.seg, (a = [])); a.push([k, r]); });
  for (const [seg, ks] of bySeg) {
    let fh;
    try { fh = await fs.promises.open(path.join(dir, segName(seg)), 'r'); openNow++; } catch (e0) { const e = await notFound(dir, e0); for (const [k] of ks) codes[k] = (e && e.code) || 'error'; continue; }
    try { for (const [k, r] of ks) { try { texts[k] = (await readOn(fh, r.offset, r.length)).toString('utf8'); } catch (e) { codes[k] = (e && e.code) || 'error'; } } }
    finally { try { await fh.close(); openNow--; } catch { closeFailed++; } }
    if (yieldSegs) await turn();
  }
  return { texts, codes };
}
const RUNS = new Map();   // C5 unit B (ii): `${dir}|${stamp}|${at}` → a long run's order {ids, ords, bytes}, kept by insertion
let runBytes = 0;
const BUILDING = new Map();   // C5's follow (主开发 r9483): `${dir}|${stamp}|${at}` → the ONE build of that run now (two asks share it)
/** C5's second follow (主开发 r9640 (1)): A RUN's UNREADABLE LINES HANDED AS A COUNT AND AT MOST ONE PAGE OF THEM — one a segment first
 *  (each segment's own verdict: its read's code, or a text that does not parse), then the rest up to the page's count; the count itself
 *  stays exact (badCount). A read that lasts without tearing never posts the whole run's list to the main thread on every page. */
function boundBad(g, bad, count) {
  const out = [], picked = new Set(), segs = new Set();
  for (const b of bad) { if (out.length >= count) break; const s = X.lineAt(g, b.ord).seg; if (!segs.has(s)) { segs.add(s); picked.add(b.ord); out.push(b); } }
  for (const b of bad) { if (out.length >= count) break; if (!picked.has(b.ord)) { picked.add(b.ord); out.push(b); } }
  return out;
}
/** a long run's ORDER BY KEY, built from its live ords' lines ONE SEGMENT AT A TIME (never every text at once: the peak is the run's ids
 *  and one segment's lines) — a line that cannot be read or proves no id is NOT dropped: it comes back in `bad` with its code, and an
 *  order with such lines is never kept (the next page tries them again: a passing read error never leaves a short order behind) */
async function buildRun(m, g, key) {
  const lo = X.seek(g, m.at), hi = X.seekBelow(g, m.at), bySeg = new Map();
  for (let p = lo; p < hi; p++) { const o = g.T[p]; if (g.F[o] & (X.DEAD | X.SHADOWED)) continue; const s = X.lineAt(g, o).seg; let a = bySeg.get(s); if (!a) bySeg.set(s, (a = [])); a.push(o); }
  const pairs = [], bad = [];
  for (const os of bySeg.values()) {
    const got = await linesOf(m.dir, g, os, false);
    for (let k = 0; k < os.length; k++) {
      const text = got.texts[k];
      let id = null;
      try { const l = text == null ? null : JSON.parse(text); id = l && typeof l.id === 'string' ? l.id : null; } catch { id = null; }
      if (id != null) pairs.push([id, os[k]]); else bad.push({ ord: os[k], text, code: got.codes[k] });
    }
    await turn();
  }
  pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
  const run = { ids: pairs.map((p) => p[0]), ords: Uint32Array.from(pairs.map((p) => p[1])), bytes: 0 };
  for (const id of run.ids) run.bytes += 2 * id.length + 24 + 8;   // its string and its slot in the ids array (r9483 should)
  run.bytes += run.ords.byteLength;
  if (!bad.length && run.bytes <= m.keepBytes && !forgotten(m)) {   // r9640: a build its account's forget overtook keeps nothing
    const old = RUNS.get(key);
    if (old) { RUNS.delete(key); runBytes -= old.bytes; }   // never counted twice
    RUNS.set(key, run); runBytes += run.bytes;
    for (const [k0, r0] of RUNS) { if (RUNS.size <= m.keep && runBytes <= m.keepBytes) break; RUNS.delete(k0); runBytes -= r0.bytes; }
  }
  return { run, bad };
}
/** a walk's step (r8142 (2)): it started, or read one more segment — the store's bound for this call starts again */
const beat = (m) => { try { parentPort.postMessage({ id: m.id, progress: true }); } catch { } };
const OPS = {
  /** the manifest: {missing} | {json} | {unparsed} — judged by the store */
  async manifest(m) {
    // C4b: a manifest missing with its FOLDER absent says so (noFolder) — the store makes no new manifest over a folder that is not there
    let buf; try { buf = await readRange(path.join(m.dir, MANIFEST)); } catch (e0) { const e = await notFound(m.dir, e0); if (e && e.code === 'ENOENT') return { missing: true }; if (e && e.code === 'ENOFOLDER') return { missing: true, noFolder: true }; throw e; }
    try { return { json: JSON.parse(buf.toString('utf8')) }; } catch { return { unparsed: true }; }
  },
  /** B-5ab4 (主开发 r13975): every account folder's cold manifest under the channels folder `m.dir` (a removed account's archive stays
   *  under its id): [{name, json} | {name, unparsed}] — a folder with no manifest is left out; judged by the store, never here */
  async orphans(m) {
    // 主开发 r14105 W1: «NOT READ» IS ITS OWN ANSWER — a listing that failed for any cause but «no such folder», or a manifest that stands
    // and could not be read, answers `failed` (its code): never an empty list read as «nothing found»
    let names = [];
    try { names = await fs.promises.readdir(m.dir); } catch (e) { return e && e.code === 'ENOENT' ? { list: [] } : { list: [], failed: (e && e.code) || 'listing-failed' }; }
    const list = [];
    let failed = null;
    for (const name of names) {
      let buf; try { buf = await readRange(path.join(m.dir, name, 'cold', MANIFEST)); } catch (e) { if (!(e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'))) failed = failed || (e && e.code) || 'manifest-read-failed'; continue; }
      try { list.push({ name, json: JSON.parse(buf.toString('utf8')) }); } catch { list.push({ name, unparsed: true }); }
    }
    return failed ? { list, failed } : { list };
  },
  /** the generation from every listed segment; a torn one named and left out (its number stays used) */
  async build(m) {
    const good = [], torn = [];
    let read = 0;   // the bytes this build read (r8142 (6): a segment not at its listed size is never read)
    for (const s of m.segs) {
      if (forgotten(m)) return { forgotten: true };
      const r = await judged(m.dir, m, s);
      read += r.read || 0;
      if (r.torn) torn.push(r.torn); else good.push(r.g);
      beat(m);
      await turn();   // a keyed read goes ahead of the rest of the build
    }
    if (forgotten(m)) return { forgotten: true };
    // C5 unit A1 (主开发 r9321): the build's sorts IN SLICES — a keyed read goes ahead between two (each slice a progress beat)
    return { gen: await X.fromSegmentsAsync(good, X.sharedAlloc, sliceTurn(m)), torn, read };
  },
  /** ONE landed segment into a NEW generation (C1a's merge never writes the arrays it is handed: m.gen stays whole) */
  async merge(m) {
    const r = await judged(m.dir, m, m.seg);
    if (forgotten(m)) return { forgotten: true };
    if (r.torn) return { torn: r.torn };
    beat(m);
    // C5 unit A1 (主开发 r9321): THE MERGE IN SLICES — the new run merged into the old K and T in one linear pass, a turn given back each
    // slice (a keyed read posted during the merge is answered before it ends); the store is told the sorting began (its onStep)
    parentPort.postMessage({ id: m.id, step: 'merge-sorting' });
    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));
    parentPort.postMessage({ id: m.id, step: 'merge-sorted' });   // the sort ended (a suite reads the order of the thread's own messages)
    if (HOLD_MS) { parentPort.postMessage({ id: m.id, step: 'merge-built' }); await new Promise((z) => setTimeout(z, HOLD_MS)); }
    return { gen };
  },
  /** keyed: each range's line, as text (the store proves each id against its print). B-f37d C4b (ten lines' line 6): ONE OPEN A
   *  SEGMENT — the ranges grouped by their segment, each file opened once and its ranges read on that one descriptor, in the call's
   *  order (a page of sixty lines in two segments: two opens, never sixty) */
  async rows(m) {
    const out = new Array(m.reads.length).fill(null), codes = m.each ? new Array(m.reads.length).fill(null) : null;
    const bySeg = new Map();
    m.reads.forEach((x, k) => { let a = bySeg.get(x.seg); if (!a) bySeg.set(x.seg, (a = [])); a.push(k); });
    for (const [seg, ks] of bySeg) {
      let fh;
      // C4a (主开发 r8567): with `each` a list page's lines are each their own answer — a range that cannot be read is null with its
      // code; C4b: ENOFOLDER (the archive's folder not there) tears nothing
      try { fh = await fs.promises.open(path.join(m.dir, segName(seg)), 'r'); openNow++; } catch (e0) { const e = await notFound(m.dir, e0); if (!m.each) throw e; for (const k of ks) codes[k] = (e && e.code) || 'error'; continue; }
      try {
        for (const k of ks) {
          const x = m.reads[k];
          try { out[k] = (await readOn(fh, x.offset, x.length)).toString('utf8'); } catch (e) { if (!m.each) throw e; codes[k] = (e && e.code) || 'error'; }
        }
      } finally { try { await fh.close(); openNow--; } catch { closeFailed++; } }
    }
    return m.each ? { lines: out, codes } : { lines: out };
  },
  /** C3: a BATCH's lines (a listing page, a feed's births) — the keyed read's work, in the walks' line (a person's read goes ahead) */
  async batch(m) { return OPS.rows(m); },
  /** the names blocks: every row whose names entry holds the query (lower-cased) — each segment proven whole first */
  async scan(m) {
    const hits = [], torn = [], q = String(m.query || '').toLowerCase();
    for (const s of m.segs) {
      if (forgotten(m)) return { forgotten: true };
      const r = await judged(m.dir, m, s);
      if (r.torn) torn.push(r.torn); else r.parsed.threads.forEach((l, i) => { if (F.namesEntry(l).includes(q)) hits.push({ seg: s.seg, i }); });
      beat(m);
      await turn();
    }
    return { hits, torn };
  },
  /** B-f37d C4b (主开发 r8892 / r8898): ONE SEGMENT OF A SEARCH — read and judged WHOLE (as the build judges it), every line whose names
   *  entry holds EVERY letter-or-digit run of the query handed back (the list's own cheap half: for a cold row the entry IS nameCould's
   *  sources — the title, the participants, the id); the list decides → {hits: [{i, line}], read} | {torn} */
  async scanSeg(m) {
    if (forgotten(m)) return { forgotten: true };
    const r = await judged(m.dir, m, m.seg);
    if (forgotten(m)) return { forgotten: true };
    if (r.torn) return { torn: r.torn, read: r.read || 0 };
    const runs = Array.isArray(m.runs) ? m.runs.map(String) : [], hits = [];
    r.parsed.threads.forEach((l, i) => { const e = F.namesEntry(l); if (runs.every((x) => e.includes(x))) hits.push({ i, line: l }); });
    return { hits, read: r.read };
  },
  /** C5 unit B (ii) (主开发 r9406): ONE PAGE OF A LONG RUN of one time in KEY order — the run's order (its live ords sorted by id) built
   *  here once a generation (its lines read, one open a segment, a turn between segments) and KEPT here (m.keep runs / m.keepBytes, the
   *  oldest dropped first; a run alone past the bytes is not kept: ordered again for the next page); the page's m.count lines after
   *  m.after read and handed over with the page's last key and whether more follow → {items: [{ord, text}], lastKey, more, kept} */
  async runPage(m) {
    const g = m.gen, key = `${m.dir}|${m.stamp}|${m.at}`;
    let run = RUNS.get(key), bad = null;
    if (!run) {
      let p = BUILDING.get(key);
      if (!p) { p = buildRun(m, g, key); BUILDING.set(key, p); p.then(() => BUILDING.delete(key), () => BUILDING.delete(key)); }
      const b = await p;
      run = b.run; bad = b.bad;
    }
    const pre = `${m.acct}/`;
    let from = 0;
    if (m.after != null) {
      const a = String(m.after);
      if (a.startsWith(pre)) { const id = a.slice(pre.length); let lo = 0, hi = run.ids.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (run.ids[mid] <= id) lo = mid + 1; else hi = mid; } from = lo; }
      else from = a < pre ? 0 : run.ids.length;   // a key of another account: this whole block after it, or before it
    }
    const to = Math.min(run.ids.length, from + m.count), take = Array.from(run.ords.subarray(from, to));
    const got = await linesOf(m.dir, g, take, false);
    return { items: take.map((ord, k) => ({ ord, text: got.texts[k], code: got.codes[k] })), ...(bad && bad.length ? { bad: boundBad(g, bad, m.count), badCount: bad.length } : {}), lastKey: to > from ? pre + run.ids[to - 1] : (m.after == null ? null : String(m.after)), more: to < run.ids.length, kept: { runs: RUNS.size, bytes: runBytes } };
  },
  /** C5's follow (主开发 r9483 required 7): an ord's id in the order KEPT for its run (null: not kept, or not in it) */
  async runKey(m) { const run = RUNS.get(`${m.dir}|${m.stamp}|${m.at}`); if (!run) return { runId: null }; const k = run.ords.indexOf(m.ord); return { runId: k >= 0 ? run.ids[k] : null }; },   // never «id»: the answer's own field (an answer spreads over its call's id)
  /** the newest time of the archive — from the rows, proven by the whole parse (主开发 r7266: a head's times are never trusted alone) */
  async newest(m) {
    let at = 0; const torn = [];
    for (const s of m.segs) {
      if (forgotten(m)) return { forgotten: true };
      const r = await judged(m.dir, m, s);
      if (r.torn) torn.push(r.torn); else for (const l of r.parsed.threads) if (l.lastAt > at) at = l.lastAt;
      beat(m);
      await turn();
    }
    return { at: at || null, torn };
  },
};
const KEYED = new Set(['manifest', 'rows', 'runPage', 'runKey']);

let chain = Promise.resolve();
function run(m) {
  const one = (async () => {
    if (forgotten(m)) return { forgotten: true };
    const set = inflight.get(m.dir) || new Set(); inflight.set(m.dir, set);
    const p = OPS[m.op](m);
    set.add(p);
    try { return await p; } finally { set.delete(p); if (!set.size) inflight.delete(m.dir); }
  })();
  return one;
}
const answer = (id, r) => { try { parentPort.postMessage({ id, ...r }); } catch (e) { parentPort.postMessage({ id, error: `the answer could not be posted (${e && e.message})`, code: 'EPOST' }); } };
const failed = (id, e) => answer(id, { error: String((e && e.message) || e).slice(0, 200), code: (e && e.code) || 'EREAD' });

parentPort.on('message', (msg) => {
  if (answerMemory(msg, parentPort)) return;
  const m = msg || {};
  if (m.op === 'forget') {
    forgotAt.set(m.dir, m.id);
    for (const k of [...RUNS.keys()]) if (k.startsWith(`${m.dir}|`)) { runBytes -= RUNS.get(k).bytes; RUNS.delete(k); }   // C5's follow (r9483): a forgotten account's run orders leave with it
    const building = [...BUILDING.keys()].filter((k) => k.startsWith(`${m.dir}|`)).length;   // r9765 (e): builds this forget overtakes, said
    const set = inflight.get(m.dir);
    Promise.allSettled(set ? [...set] : []).then(() => answer(m.id, { forgotten: true, open: openNow, closeFailed, buildsInFlight: building }));
    return;
  }
  if (!OPS[m.op]) { answer(m.id, { error: `no op ${m.op}`, code: 'EOP' }); return; }
  if (KEYED.has(m.op)) { run(m).then((r) => answer(m.id, r), (e) => failed(m.id, e)); return; }
  chain = chain.then(() => { beat(m); return run(m).then((r) => answer(m.id, r), (e) => failed(m.id, e)); });   // r8142 (2): its bound starts NOW, not at its post
});
parentPort.postMessage({ ev: 'up' });   // r8359 (2): this thread is up — the store's bounds start from here, never from its own start
