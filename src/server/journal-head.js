'use strict';
// B-54e3 THE KEPT HEAD (主开发 r14465 — the root of (c); r14491 its six points; r14502 GO; lane hub-loop-stalls). An ACP journal is a ring:
// the hub's ring of a conversation's stream (src/server/stdout/acp-events.js) loses its head past 1 200 000 characters, the wrapper's own
// buffer past 800 000. What the HUB's trim cuts is handed here and kept on disk, so a live opencode or ACP conversation can be answered
// from its ring alone at a hidden attach (stage B) and let go (C3), and still come back whole: its whole reader reads the head, then the ring.
//   - THE FILE — one more of the session's wrapper files: <BUFFERS_DIR>/<hub session id>.head and its rotated copy .head.1, so every door
//     that ends or sweeps a session reaches it by the ONE list (src/server/wrapper-files.js). Keyed by the hub SESSION, never the
//     conversation: a resume replays the whole conversation into the new session's journal (session/load), which a conversation's head
//     would draw twice.
//   - WHAT IS KEPT — the wrapper's RECORD lines alone, in the wrapper's own bytes (data/bin/acp-wrapper.js record(): {"ts":…,"type":"acp",…}).
//     The hub's ring also holds the wrapper's acks and other output; the ring a restart seeds is the wrapper's buffer, records alone — so
//     only records can meet at the seam.
//   - ITS WRITER — the one store writer, an append ring (32 MiB, then the rotated copy: at most about 64 MiB a session), rank 1, the file
//     0600. A failed append (no space, a refused folder, a dropped job): the session's keep has failed for this hub life — its hidden
//     attach loads whole and C3 holds it «cards-only-here», said once by its id.
//   - THE SEAM — the first trim of a session in a hub life reads the head's end (off the loop) and appends only what lies past the longest
//     suffix of the head that is a prefix of the cut (src/ring-read.js seamOverlap); every later trim of that life appends plainly (a join
//     there could drop a true repeat). The head is appended by its session's one queue alone, so the end read before the first append is
//     the end that append meets.
//   - THE READ — the whole reader of a store that keeps heads (src/acp-message-manager.js): the writer's landing for the file, the head read
//     in pages off the loop (the newest 32 MiB of it), then the ring — joined by the same seam rule while the ring has not been trimmed
//     since it was seeded at the start, plainly after.
const fs = require('fs');
const path = require('path');
const { StringDecoder } = require('string_decoder');
const RING = require('../ring-read.js');
const { readExact } = require('../read-exact.js');   // THE counted reader (test-positional-read-census)

const HEAD_ROTATE = 32 * 1024 * 1024;   // the live file's bound: past it the writer's thread moves it to .head.1 (one rotated copy kept)
const READ_MAX = 32 * 1024 * 1024;      // a whole read takes at most the newest 32 MiB of the head (the tail bound a codex or claude load keeps)
const END_MAX = 4 * 1024 * 1024;        // the head's end read at a hub life's first trim (a seeded ring holds at most the wrapper's 800 000 characters)
const QUEUE_MAX = 64 * 1024 * 1024;     // unwritten cuts held at most; past it the keep has failed (a storage that never answers)
const PAGE = 1024 * 1024;               // a read's page (one decode a turn)
// the dtach attach's clear-screen preamble that can lead the wrapper's first line (src/server/stdout/acp-events.js, its twin)
const DTACH_CLEAR_PREAMBLE = /^(?:\x1b\[H|\x1b\[[0-3]?J)+/;
const RECORD_LINE = /^\{"ts":"[^"\n]*","type":"acp",/;

// = server.js BUFFERS_DIR (the wrappers' buffers' folder) — ONLY in the hub's own process (src/handed-records.js's rule): a suite or a tool
// keeps and reads no head unless it names its own folder (`buffersDir`), so nothing outside its scratch is ever written for it
const HUB_MAIN = (() => { try { return !!require.main && require.main.filename === path.join(__dirname, '..', '..', 'server.js'); } catch { return false; } })();
const DEFAULT_DIR = HUB_MAIN ? path.join(__dirname, '..', '..', 'data', 'session-buffers') : null;
const headFileOf = (buffersDir, sid) => { const d = buffersDir || DEFAULT_DIR; return d && sid ? path.join(d, `${sid}.head`) : null; };

/** The wrapper's RECORD lines of a ring text, in the wrapper's own bytes (the carriage returns, the surrounding space and the dtach preamble
 *  taken off as the live parser takes them off; acks, notices of the hub and other output left out). → whole lines ('' when none). PURE */
function recordLinesOf(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const t = raw.replace(/\r/g, '').trim().replace(DTACH_CLEAR_PREAMBLE, '').trim();
    if (RECORD_LINE.test(t)) out.push(t);
  }
  return out.length ? out.join('\n') + '\n' : '';
}

/** Does a store keep heads, and what do its two words say for THIS session (its keep may have failed in this hub life). PURE */
const keepsHead = (store) => !!store && store.keepsHead === true;
const ringReadable = (store, s) => !!store && store.ringReader === true && !(keepsHead(store) && s && s._headFailed);
const onlyHere = (store, s) => !!store && (store.cardsOnlyHere === true || (keepsHead(store) && !!(s && s._headFailed)));

function failed(session, sid, err, log) {
  if (session._headFailed) return;
  session._headFailed = (err && err.code) || 'EWRITE';
  if (session._headKeep) session._headKeep.drop();
  try { log(`[journal-head] ${sid}: its kept head could not be written (${session._headFailed}) — held whole («cards-only-here») for this hub life`); } catch { }
}

/** The session's one queue on the store writer (made at its first cut). */
function keepOf(session, sid, { buffersDir, writer = null, log = (l) => console.warn(l) } = {}) {
  if (session._headKeep) return session._headKeep;
  const file = headFileOf(buffersDir, sid);
  if (!file) return null;
  const W = () => writer || require('../store-writer.js').storeWriter();
  const q = [];
  let queued = 0, inFlight = 0;
  const produce = () => { if (!q.length) return null; inFlight = q.length; return { append: q.join('') }; };
  const onWritten = (ok, err) => {
    if (ok) { const done = q.splice(0, inFlight); for (const t of done) queued -= t.length; inFlight = 0; return; }
    inFlight = 0;
    failed(session, sid, err, log);
  };
  const opts = { name: 'journal-head.write', produce, onWritten, mode: 0o600, dirMode: 0o700, makeDir: true, rotateAt: HEAD_ROTATE, allowEmpty: false };
  const K = session._headKeep = {
    file,
    push(text) {
      if (!text || session._headFailed) return;
      if (queued + text.length > QUEUE_MAX) { failed(session, sid, Object.assign(new Error('the unwritten cuts passed their bound'), { code: 'EQUEUE' }), log); return; }
      q.push(text); queued += text.length;
      try { W().dirty(file, opts); } catch (e) { failed(session, sid, e, log); }
    },
    drop() { q.length = 0; queued = 0; inFlight = 0; },
    forget() { K.drop(); try { W().forget(file); } catch { } KEEPS.delete(file); if (session._headKeep === K) session._headKeep = null; },
    landed: () => { try { return W().durable(file); } catch { return Promise.resolve(false); } },
  };
  KEEPS.set(file, K);
  return K;
}
const KEEPS = new Map();   // file → its session's queue (this process's heads)
/** THE END OF A HEAD (src/server/wrapper-files.js removeWrapperFiles / the age sweep): its queue dropped and the store writer forgets its
 *  file before the file goes — no append still pending writes it back. A head this process never kept: nothing asked of the writer */
function forgetFile(file) { const K = KEEPS.get(file); if (K) K.forget(); }

/** The last bytes of the head — the live file, or its rotated copy when the live one is empty — from its first whole line. Off the loop.
 *  → '' when none. */
/** a handle closed once, the number forgotten in the statement that closes it; a failed close said (test-fd-close-census) */
async function closeOnce(fh, f) { if (!fh) return; await fh.close().catch((e) => { try { console.warn(`[journal-head] ${path.basename(f)}: its close failed (${(e && e.code) || e})`); } catch { } }); }
async function headEnd(file, max = END_MAX) {
  for (const f of [file, `${file}.1`]) {
    let fh = null;
    try {
      fh = await fs.promises.open(f, 'r');
      const { size } = await fh.stat();
      if (!(size > 0)) continue;
      const n = Math.min(size, max), buf = Buffer.alloc(n);
      const got = await readExact(fh, buf, 0, n, size - n);
      const text = buf.toString('utf8', 0, got);
      return n < size ? text.slice(text.indexOf('\n') + 1) : text;
    } catch { /* no such file, or unreadable: the next (a head not read is joined as none — every record appended) */ } finally { const h = fh; fh = null; await closeOnce(h, f); }
  }
  return '';
}

/** A trim of the hub's ring of a session whose store keeps heads: its cut part's record lines kept. The first of a hub life joins at the
 *  seam; every later one appends plainly; all in the session's own order. Never throws. */
function keepCut(session, sid, cutText, opts = {}) {
  try {
    if (!session || session._headFailed) return;
    const text = recordLinesOf(cutText);
    if (!text) return;   // a cut of no record (acks alone): the seam is still ahead
    const K = keepOf(session, sid, opts);
    if (!K) return;
    const first = session._headJoined !== true;
    session._headJoined = true;
    const step = first ? () => headEnd(K.file).then((end) => K.push(text.slice(RING.seamOverlap(end, text))), () => K.push(text)) : () => K.push(text);
    session._headChain = (session._headChain || Promise.resolve()).then(step, step);
  } catch { }
}

/** The head of a session, its newest READ_MAX, read in pages off the loop after the writer's landing for its file. → text of whole lines */
async function readHead(session, sid, { buffersDir } = {}) {
  const file = headFileOf(buffersDir, sid);
  if (!file) return '';
  try { if (session && session._headChain) await session._headChain; } catch { }
  try { if (session && session._headKeep) await session._headKeep.landed(); } catch { }
  const parts = [];
  let left = READ_MAX;
  for (const f of [file, `${file}.1`]) {   // the newest first: the live file, then the rotated copy's end
    if (!(left > 0)) break;
    let fh = null;
    try {
      fh = await fs.promises.open(f, 'r');
      const { size } = await fh.stat();
      if (!(size > 0)) continue;
      const n = Math.min(size, left), dec = new StringDecoder('utf8'), chunks = [], buf = Buffer.alloc(Math.min(PAGE, n));
      for (let at = size - n; at < size;) {
        const got = await readExact(fh, buf, 0, Math.min(buf.length, size - at), at);
        if (!got) break;
        chunks.push(dec.write(buf.subarray(0, got))); at += got;
        await RING.turn();
      }
      chunks.push(dec.end());
      let text = chunks.join('');
      if (n < size) text = text.slice(text.indexOf('\n') + 1);
      parts.unshift(text); left -= n;
    } catch { /* none, or unreadable: the rest of the head as read */ } finally { const h = fh; fh = null; await closeOnce(h, f); }
  }
  return parts.join('');
}

/** THE READER's WORDS from the hub's wiring (src/server/mounts-plugins-wiring.js createSessionMessages): a WHOLE reader of a store that
 *  keeps heads gets `wholeRead` (this file's wholeText for its session); a ring-only one, or any other store's, nothing. PURE */
function readerWords(store, session, sid, { buffersDir = null, ringOnly = false } = {}) {
  if (!keepsHead(store) || ringOnly === true || !session || !sid) return {};
  return { wholeRead: () => wholeText(session, sid, { buffersDir }) };
}

/** THE WHOLE TEXT a whole reader parses: the head, then the ring — joined at the seam while the ring has not been trimmed since it was
 *  seeded at this hub life's start, plainly after. */
async function wholeText(session, sid, { buffersDir } = {}) {
  const head = await readHead(session, sid, { buffersDir });
  const ring = String((session && session.buffer) || '');
  if (!head) return ring;
  if (session && session._headJoined === true) return head + ring;
  const recs = recordLinesOf(ring);
  return head + recs.slice(RING.seamOverlap(head, recs));
}

module.exports = { headFileOf, recordLinesOf, keepsHead, ringReadable, onlyHere, keepCut, keepOf, forgetFile, headEnd, readHead, wholeText, readerWords, HEAD_ROTATE, READ_MAX, END_MAX, QUEUE_MAX };
