'use strict';
// B-f37d C1b (lane bl-scratch, 主开发 r6756 / r7257 / r7298): THE COLD ARCHIVE's READER — ONE worker thread, the only reader of an
// account's archive (data/channels/<account>/cold/: manifest.json and seg-<6 digits>.vsc, every name from the manifest — the
// folder is never listed). DARK: src/channel-cold-store.js starts it at its start() and nothing in the product calls that yet.
// THE MAIN THREAD READS NOTHING OF THE ARCHIVE (kb-design-lessons §19): every byte is read here, by fs.promises, a file opened,
// read and closed inside ONE call (no descriptor kept between calls); the main thread gets parsed answers and the arrays.
// THE ONE-WRITER LAW (r7298 (1)): this thread builds a generation's H A O K T F in SharedArrayBuffers (C1a's index with the shared
// allocator) and posts them; after the post it never writes them again. F is the main thread's alone from then on: a merge here
// READS the old generation's F while the main thread may write it, so nothing built here depends on F being current — the main
// thread's swap shadows again (the store's laws (a) and (d)).
// ITS ORDER: a keyed read (rows, manifest) starts at once; builds, merges, scans and the newest's walk run one at a time and yield
// between segments, so a keyed read is never behind a whole build. A forget drops what is queued for that folder and answers once
// nothing of it is in flight (no descriptor open).
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { answerMemory } = require('./worker-memory.js');
const F = require('./channel-cold-format.js');
const X = require('./channel-cold-index.js');

const MANIFEST = 'manifest.json';
const segName = (n) => `seg-${String(n).padStart(6, '0')}.vsc`;
const sum = (b) => crypto.createHash('sha1').update(b).digest('hex');
// a test's hold AFTER a merge built its arrays and BEFORE it posts them (the store's suite: a shadow set in that window) — 0 in the product
const HOLD_MS = Math.max(0, Math.min(5000, Number(workerData && workerData.holdMs) || 0));
const turn = () => new Promise((r) => setImmediate(r));

const forgotAt = new Map();   // folder → the id of its forget: an op asked before it is answered «forgotten», never run
const inflight = new Map();   // folder → Set of promises of its ops running now
let openNow = 0;               // descriptors this thread holds now (each call closes its own)
const forgotten = (m) => forgotAt.has(m.dir) && m.id < forgotAt.get(m.dir);

/** one file's range, or the whole file: opened, read, closed — a short read is a named refusal (the file is not what it says) */
async function readRange(file, offset = 0, length = null) {
  const fh = await fs.promises.open(file, 'r'); openNow++;
  try {
    const len = length == null ? (await fh.stat()).size : length;
    const buf = Buffer.alloc(len);
    let at = 0;
    while (at < len) { const { bytesRead } = await fh.read(buf, at, len - at, offset + at); if (!bytesRead) break; at += bytesRead; }
    if (at !== len) throw Object.assign(new Error(`a short read (${at} of ${len} bytes)`), { code: 'ESHORT' });
    return buf;
  } finally { openNow--; await fh.close().catch(() => { }); }
}
const bytesOf = (buf) => new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);

/** a segment read and judged WHOLE (C1a's parse: size, head, sums, offsets, every line and its print). A missing file or a refusal
 *  is TORN (its reason); any other failure of the read (EIO, EACCES…) is NO ANSWER — thrown, nothing marked. */
async function judged(dir, m, s) {
  let buf;
  try { buf = await readRange(path.join(dir, segName(s.seg))); } catch (e) { if (e && (e.code === 'ENOENT' || e.code === 'ESHORT')) return { torn: { seg: s.seg, reason: e.code === 'ENOENT' ? 'missing' : 'size' } }; throw e; }
  try {
    const parsed = F.parse(bytesOf(buf), { acct: m.acct, owner: m.owner, seg: s.seg, rows: s.rows, bytes: s.bytes }, { sum });
    return { parsed, g: X.segmentOf(parsed, F.printOf) };
  } catch (e) { if (e && e.reason) return { torn: { seg: s.seg, reason: e.reason } }; throw e; }
}

const OPS = {
  /** the manifest: {missing} | {json} | {unparsed} — judged by the store */
  async manifest(m) {
    let buf; try { buf = await readRange(path.join(m.dir, MANIFEST)); } catch (e) { if (e && e.code === 'ENOENT') return { missing: true }; throw e; }
    try { return { json: JSON.parse(buf.toString('utf8')) }; } catch { return { unparsed: true }; }
  },
  /** the generation from every listed segment; a torn one named and left out (its number stays used) */
  async build(m) {
    const good = [], torn = [];
    for (const s of m.segs) {
      if (forgotten(m)) return { forgotten: true };
      const r = await judged(m.dir, m, s);
      if (r.torn) torn.push(r.torn); else good.push(r.g);
      await turn();   // a keyed read goes ahead of the rest of the build
    }
    if (forgotten(m)) return { forgotten: true };
    return { gen: X.fromSegments(good, X.sharedAlloc), torn };
  },
  /** ONE landed segment into a NEW generation (C1a's merge never writes the arrays it is handed: m.gen stays whole) */
  async merge(m) {
    const r = await judged(m.dir, m, m.seg);
    if (forgotten(m)) return { forgotten: true };
    if (r.torn) return { torn: r.torn };
    const gen = X.merge(m.gen, r.g, X.sharedAlloc);
    if (HOLD_MS) { parentPort.postMessage({ id: m.id, step: 'merge-built' }); await new Promise((z) => setTimeout(z, HOLD_MS)); }
    return { gen };
  },
  /** keyed: each range's line, as text (the store proves each id against its print) */
  async rows(m) {
    const out = [];
    for (const x of m.reads) { const b = await readRange(path.join(m.dir, segName(x.seg)), x.offset, x.length); out.push(b.toString('utf8')); }
    return { lines: out };
  },
  /** the names blocks: every row whose names entry holds the query (lower-cased) — each segment proven whole first */
  async scan(m) {
    const hits = [], torn = [], q = String(m.query || '').toLowerCase();
    for (const s of m.segs) {
      if (forgotten(m)) return { forgotten: true };
      const r = await judged(m.dir, m, s);
      if (r.torn) torn.push(r.torn); else r.parsed.threads.forEach((l, i) => { if (F.namesEntry(l).includes(q)) hits.push({ seg: s.seg, i }); });
      await turn();
    }
    return { hits, torn };
  },
  /** the newest time of the archive — from the rows, proven by the whole parse (主开发 r7266: a head's times are never trusted alone) */
  async newest(m) {
    let at = 0; const torn = [];
    for (const s of m.segs) {
      if (forgotten(m)) return { forgotten: true };
      const r = await judged(m.dir, m, s);
      if (r.torn) torn.push(r.torn); else for (const l of r.parsed.threads) if (l.lastAt > at) at = l.lastAt;
      await turn();
    }
    return { at: at || null, torn };
  },
};
const KEYED = new Set(['manifest', 'rows']);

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
    const set = inflight.get(m.dir);
    Promise.allSettled(set ? [...set] : []).then(() => answer(m.id, { forgotten: true, open: openNow }));
    return;
  }
  if (!OPS[m.op]) { answer(m.id, { error: `no op ${m.op}`, code: 'EOP' }); return; }
  if (KEYED.has(m.op)) { run(m).then((r) => answer(m.id, r), (e) => failed(m.id, e)); return; }
  chain = chain.then(() => run(m).then((r) => answer(m.id, r), (e) => failed(m.id, e)));
});
