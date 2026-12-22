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
//     The hub's ring also holds the wrapper's acks, other output and lines the HUB ITSELF made — its preview of a person's send
//     (src/adapters/acp.js _buildUserPreview, its key "_fromWebui":true wherever it stands) is shaped as a record; the ring a restart seeds is
//     the wrapper's buffer, which never held it, so the two would never meet at the seam and every card would draw twice (主开发 r15075 (c)).
//     ONE FILTER (recordLinesOf): the head holds the wrapper's own records alone (its own `user` record carries the person's message).
//   - THE RING's ONE BOUND (主开发 r15075) — acp-events' own trim, the one caller of keepCut, at a line's end alone (a record still arriving
//     is never torn between the ring and the head: r15075 (d)). The chat ring's trim (src/chat-ring.js: a person's send, a permission answer,
//     the continue after a limit) cuts a claude or codex ring; a ring of a store that keeps heads it only appends to
//     (`session._ringHeadKept`) — its cut was handed to nobody, and what it took stood in neither ring nor head.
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
const RING_BOUND = 1200000;             // the hub's ring of the stream (acp-events: past it the ring is cut) — the cuts a whole read keeps for its fold, at most this (round 360 A)
const RECORD_LINE = /^\{"ts":"[^"\n]*","type":"acp",/;
// 主开发 r15075 (c) (the restart seam's round 395 M3, round 397): THE HUB's OWN LINE shaped as a record — its preview of a send
// (src/adapters/acp.js _buildUserPreview), known by its mark AS A KEY wherever it stands: the field's unescaped text and its true value, then a
// comma or the closing brace. No order of the fields is relied on — an agent's send adds `origin` AFTER the mark (src/server/user-input.js),
// the continue after a limit its own fields; a string's quotes are escaped, so no text a person or an agent wrote matches it
const HUB_MARK = /"_fromWebui":true[,}]/;
/** the hub's own line: the mark is the LINE's OWN key — a line holding the mark's text (few do) is parsed, for a record can carry an object of
 *  an agent's with that very key, unescaped (a tool's raw input or output); one that holds it and does not parse is no record either. PURE */
const isHubLine = (t) => { if (!HUB_MARK.test(t)) return false; try { return JSON.parse(t)._fromWebui === true; } catch { return true; } };
/** a line (as recordLinesOf trims it) that is one of the WRAPPER's records — never a line the hub made. PURE */
const isRecordLine = (t) => RECORD_LINE.test(t) && !isHubLine(t);
const WARN = (l) => console.warn(l);   // the default journal of a keep (one name: test-architecture §72 reads keepOf's site by its parameter list)

// = server.js BUFFERS_DIR (the wrappers' buffers' folder) — ONLY in the hub's own process (src/handed-records.js's rule): a suite or a tool
// keeps and reads no head unless it names its own folder (`buffersDir`), so nothing outside its scratch is ever written for it
const HUB_MAIN = (() => { try { return !!require.main && require.main.filename === path.join(__dirname, '..', '..', 'server.js'); } catch { return false; } })();
const DEFAULT_DIR = HUB_MAIN ? path.join(__dirname, '..', '..', 'data', 'session-buffers') : null;
const headFileOf = (buffersDir, sid) => { const d = buffersDir || DEFAULT_DIR; return d && sid ? path.join(d, `${sid}.head`) : null; };

const lineOf = RING.lineOf;   // a ring line as the live parsers take it — the reader's parse takes it by the same rule (src/acp-message-manager.js)
/** THE ONE FILTER: the wrapper's RECORD lines of a ring text, in the wrapper's own bytes (acks, the hub's own lines — its preview of a send
 *  among them — and other output left out). → whole lines ('' when none). PURE */
function recordLinesOf(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const t = lineOf(raw);
    if (isRecordLine(t)) out.push(t);
  }
  return out.length ? out.join('\n') + '\n' : '';
}
/** A PLACE IN THE RING's RAW TEXT: the index in `ring` just past the record line at which its filtered stream (recordLinesOf) reaches `at`
 *  characters — so a read from there hands the ring's raw text (the hub's own lines still reach the reader: a person's message whose record
 *  the wrapper has not written yet, a permission answer's echo). `at` inside a record line gives that line's START: a record may repeat,
 *  none is lost; past the ring's records, the end of its whole lines. PURE */
function rawPlaceOf(ring, at) {
  const s = String(ring || '');
  if (!(at > 0)) return 0;
  let count = 0;
  for (let p = 0; p < s.length;) {
    const e = s.indexOf('\n', p);
    if (e < 0) return p;   // a part of a line at the end: not a whole line yet
    const t = lineOf(s.slice(p, e));
    if (isRecordLine(t)) {
      count += t.length + 1;
      if (count === at) return e + 1;
      if (count > at) return p;
    }
    p = e + 1;
  }
  return s.length;
}

/** Does a store keep heads, and what do its two words say for THIS session (its keep may have failed in this hub life). PURE */
const keepsHead = (store) => !!store && store.keepsHead === true;
const heldWhole = (s) => !!(s && (s._headFailed || s._headPassed));   // a failed keep (M4) or a head past its read bound (S1, round 354)
const ringReadable = (store, s) => !!store && store.ringReader === true && !(keepsHead(store) && heldWhole(s));
const onlyHere = (store, s) => !!store && (store.cardsOnlyHere === true || (keepsHead(store) && heldWhole(s)));

/** A FAILED KEEP (round 354 M4): the session's keep has failed for this hub life — its unwritten cuts and every later one stay IN MEMORY
 *  (session._headHeld, bounded by QUEUE_MAX: past it the oldest goes, said once by the session's id), the whole read joins them after the
 *  head; the session reads no ring alone and is held «cards-only-here». Said once by its id, never its words. */
function failed(session, sid, err, log, { fromFlight = false } = {}) {   // fromFlight: the job in flight failed (its batch is not on disk — round 360 s2)
  if (session._headFailed) return;
  session._headFailed = (err && err.code) || 'EWRITE';
  const K = session._headKeep;
  session._headHeld = K ? K.unwritten(fromFlight) : [];
  try { log(`[journal-head] ${sid}: its kept head could not be read or written (${session._headFailed}) — held whole («cards-only-here») for this hub life, its later cuts kept in memory`); } catch { }
}
/** a cut kept in memory after a failed keep (M4), the oldest let go past QUEUE_MAX — said once */
function holdCut(session, sid, text, log) {
  const H = session._headHeld || (session._headHeld = []);
  H.push(text);
  boundHeld(session, sid, log);
}
/** THE HELD CUTS' ONE BOUND (QUEUE_MAX, the oldest let go — said once by the session's id): every road that adds to them asks it, the
 *  in-flight batch of a keep that failed meanwhile too (round 371 (5): it goes in front of the held list, and is trimmed as every held cut is) */
function boundHeld(session, sid, log) {
  const H = session._headHeld || [];
  let n = H.reduce((m, t) => m + t.length, 0);
  while (n > QUEUE_MAX && H.length > 1) { n -= H.shift().length; if (!session._headHeldCut) { session._headHeldCut = true; try { log(`[journal-head] ${sid}: the cuts kept in memory passed their bound — the oldest goes`); } catch { } } }
}

/** The session's one queue on the store writer (made at its first cut). The file 0600; NO folder mode asked (round 354 S4: a store's
 *  dirMode sets a folder that stood to that mode at every write and refuses a file system's root — the buffers' folder is shared and keeps
 *  its own mode; a missing folder is made by the writer's makeDir alone, 0700). */
function keepOf(session, sid, { buffersDir, writer = null, log = WARN } = {}) {
  if (session._headKeep) return session._headKeep;
  const file = headFileOf(buffersDir, sid);
  if (!file) return null;
  const W = () => writer || require('../store-writer.js').storeWriter();
  const q = [];
  let queued = 0, inFlight = 0, written = 0;
  const produce = () => { if (!q.length || K.ended) return null; inFlight = q.length; return { append: q.join('') }; };
  const onWritten = (ok, err) => {
    const n = inFlight; inFlight = 0;
    if (K.ended) { removeBoth(file); return; }   // M3: a job in flight at the end landed — both names go again (the writer does not unlink an append's)
    if (ok) {
      const done = q.splice(0, n); for (const t of done) { queued -= t.length; written += t.length; }
      // S1 (round 354): THE HEAD PAST ITS READ BOUND (its first rotation lands past READ_MAX written): held as a failed keep is — a loaded
      // view keeps every card, as at the release
      if (written > READ_MAX && !session._headPassed) { session._headPassed = true; try { log(`[journal-head] ${sid}: its kept head passed its read bound (${READ_MAX} bytes) — held whole («cards-only-here») for this hub life`); } catch { } }   // this life's own bytes already past it (a whole read judges the file's size too)
      return;
    }
    if (session._headFailed) { const lost = q.splice(0, n); session._headHeld = lost.concat(session._headHeld || []); boundHeld(session, sid, log); return; }   // s2: the in-flight batch of a keep that failed meanwhile, held now (in order) — within the held list's own bound (round 371 (5))
    failed(session, sid, err, log, { fromFlight: true });
  };
  const opts = { name: 'journal-head.write', produce, onWritten, mode: 0o600, makeDir: true, rotateAt: HEAD_ROTATE, allowEmpty: false };
  const K = session._headKeep = {
    file, ended: false,
    push(text) {
      if (!text || K.ended || KEEPS.get(file) !== K) return;   // M3: a keep the end door forgot asks nothing again
      if (session._headFailed) { holdCut(session, sid, text, log); return; }
      if (queued + text.length > QUEUE_MAX) { failed(session, sid, Object.assign(new Error('the unwritten cuts passed their bound'), { code: 'EQUEUE' }), log); holdCut(session, sid, text, log); return; }
      q.push(text); queued += text.length;
      try { W().dirty(file, { name: 'journal-head.write', ...opts }); } catch (e) { failed(session, sid, e, log); }   // the hand-off by its row's name (src/timed-sync.js; test-architecture §72)
    },
    unwritten(withFlight = false) { const out = withFlight ? q.slice() : q.slice(inFlight); if (withFlight) inFlight = 0; q.length = withFlight ? 0 : inFlight; queued = q.reduce((n, t) => n + t.length, 0); return out; },   // s2: a batch still in flight stays with its job — it lands on disk, or fails and is held then
    forget() {
      K.ended = true; session._headEnded = true;
      q.length = 0; queued = 0;
      try { W().forget(file); } catch { }
      KEEPS.delete(file); if (session._headKeep === K) session._headKeep = null;
    },
    landed: () => { try { return W().durable(file); } catch { return Promise.resolve(false); } },
    flying: () => inFlight > 0,   // a batch handed to the writer and not answered yet: on no disk a read can count on, and in no list
  };
  KEEPS.set(file, K);
  return K;
}
const KEEPS = new Map();   // file → its session's queue (this process's heads)
/** both names of a head removed, off the loop (an append or a rotation that landed after the end door) */
function removeBoth(file) { for (const f of [file, `${file}.1`]) fs.rm(f, { force: true }, () => { }); }
/** THE END OF A HEAD (src/server/wrapper-files.js removeWrapperFiles / the age sweep): the keep ended (no later push asks the writer again),
 *  its queue dropped and the store writer forgets its file before the file goes; a job in flight lands and both names go again. A head this
 *  process never kept: nothing asked of the writer */
function forgetFile(file) { const K = KEEPS.get(file); if (K) K.forget(); }

/** a handle closed once, the number forgotten in the statement that closes it; a failed close said by the SESSION's id, never a file's
 *  name (test-fd-close-census; test-journal-names) */
async function closeOnce(fh, sid) { if (!fh) return; await fh.close().catch((e) => { try { console.warn(`[journal-head] ${sid}: a head file's close failed (${(e && e.code) || (e && e.name) || 'Error'})`); } catch { } }); }
/** The last bytes of the head — the live file, or its rotated copy when the live one is empty — from its first whole line, and whether its
 *  last byte ends a line (round 354 S2: a hub killed during an append leaves a torn last line). ONLY «NO SUCH FILE» IS NO HEAD here too
 *  (主开发 r15103 (1)): any other failure throws by its code — taken for none, the first trim appended the whole overlap a second time, for
 *  good. Off the loop. → { text, torn } */
async function headEnd(file, max = END_MAX, sid = null) {
  for (const f of [file, `${file}.1`]) {
    let fh = null;
    try {
      fh = await fs.promises.open(f, 'r');
      const { size } = await fh.stat();
      if (!(size > 0)) continue;
      const n = Math.min(size, max), buf = Buffer.alloc(n);
      const got = await readExact(fh, buf, 0, n, size - n);
      const text = buf.toString('utf8', 0, got);
      const whole = n < size ? text.slice(text.indexOf('\n') + 1) : text;
      return f === file ? { text: whole, torn: got > 0 && buf[got - 1] !== 10 } : { text: whole, torn: false };
    } catch (e) { if (!(e && e.code === 'ENOENT')) throw Object.assign(new Error('the end of the kept head could not be read'), { code: (e && e.code) || 'EHEADREAD' }); } finally { const h = fh; fh = null; await closeOnce(h, sid); }
  }
  return { text: '', torn: false };
}

/** THE END A SEAM IS ASKED OF (round 360 s4; 主开发 r15103 (2)), the first trim's and the whole read's alike: a head's end without A TORN LAST
 *  LINE — a hub killed inside an append leaves one, no ring holds it, and with it at the end no seam is found (the whole overlap twice). A
 *  line that lacks only its line break is whole: it is a record. PURE */
function wholeEnd(text) {
  const t = text && !text.endsWith('\n') ? text + '\n' : text, at = t.lastIndexOf('\n', t.length - 2) + 1;   // where the last line starts
  try { JSON.parse(t.slice(at)); return t; } catch { return t.slice(0, at); }
}

/** A trim of the hub's ring of a session whose store keeps heads: its cut part's record lines kept. The first of a hub life joins at the
 *  seam (and starts on a fresh line after a torn one); every later one appends plainly; all in the session's own order. The cut COUNT moves
 *  here, synchronously, before the ring is cut (round 354 M1: a whole read reading the head meanwhile reads it again). A head's end that could
 *  not be read (主开发 r15103 (1)) FAILS THE KEEP by its code: the cut is held in memory, as a failed keep's is (M4), nothing is appended over an
 *  end not known, and the held cuts are not joined yet — a whole read asks their seam. Never throws. */
function keepCut(session, sid, cutText, opts = {}) {
  try {
    if (!session || session._headEnded) return;   // M3: an ended session keeps nothing
    session._headCuts = (session._headCuts || 0) + 1;
    if (session._wholeReads > 0) {   // M2: a whole read between its snapshot and its rebuild — round 360 A: at most RING_BOUND characters, the oldest let go
      const L = session._cutsWhileRead || (session._cutsWhileRead = []);
      L.push(String(cutText || ''));
      let n = L.reduce((m, t) => m + t.length, 0);
      while (n > RING_BOUND && L.length > 1) n -= L.shift().length;
    }
    const text = recordLinesOf(cutText);
    if (!text) return;   // a cut of no record (acks alone): the seam is still ahead
    if (session._headFailed) { holdCut(session, sid, text, opts.log || WARN); return; }   // M4
    const K = keepOf(session, sid, opts);
    if (!K) return;
    const first = session._headJoined !== true;
    session._headJoined = true;
    const unread = (e) => { failed(session, sid, e, opts.log || WARN); session._headJoined = false; holdCut(session, sid, text, opts.log || WARN); };
    const step = first ? () => headEnd(K.file, END_MAX, sid).then((end) => K.push((end.torn ? '\n' : '') + text.slice(RING.seamOverlap(wholeEnd(end.text), text))), unread) : () => K.push(text);   // s4 (round 360): the seam against the end's whole lines, then the fresh line
    session._headChain = (session._headChain || Promise.resolve()).then(step, step);
  } catch { }
}

/** The head of a session, its newest READ_MAX, read in PAGES off the loop — each page whole lines, handed back as a list (round 354 M5 (c):
 *  never one string of the whole head). It waits for NOTHING (round 373 (a)): its caller has awaited the session's chain and the writer's
 *  landing and judged the landing's answer (wholeText, the one road) — no second road reads a landing and throws its answer away.
 *  ONLY «NO SUCH FILE» IS NO HEAD (主开发 r15075 (a)): any other failure of either file (an input-output error, a file it may not open)
 *  fails the read by its own code — the reader answers the ring and says «not loaded», the page asks again; never a history without its
 *  older part that says it is loaded.
 *  → [page text…], oldest first */
async function readHead(session, sid, { buffersDir } = {}) {
  const file = headFileOf(buffersDir, sid);
  if (!file) return [];
  const files = [];
  let left = READ_MAX;
  for (const f of [file, `${file}.1`]) {   // the newest first: the live file, then the rotated copy's end
    if (!(left > 0)) break;
    let fh = null;
    try {
      fh = await fs.promises.open(f, 'r');
      const { size } = await fh.stat();
      if (!(size > 0)) continue;
      if (size > left && session && !session._headPassed) session._headPassed = true;   // S1 (round 354): the head passed its read bound — held as a failed keep is
      const n = Math.min(size, left), dec = new StringDecoder('utf8'), pages = [], buf = Buffer.alloc(Math.min(PAGE, n));
      let carry = '', first = n < size;
      for (let at = size - n; at < size;) {
        const got = await readExact(fh, buf, 0, Math.min(buf.length, size - at), at);
        if (!got) break;
        let text = carry + dec.write(buf.subarray(0, got)); at += got;
        if (first) { text = text.slice(text.indexOf('\n') + 1); first = false; }
        const cut = text.lastIndexOf('\n') + 1;
        if (cut > 0) pages.push(text.slice(0, cut));
        carry = text.slice(cut);
        await RING.turn();
      }
      const rest = carry + dec.end();
      if (rest) pages.push(rest.endsWith('\n') ? rest : rest + '\n');
      files.unshift(pages); left -= n;
    } catch (e) { if (!(e && e.code === 'ENOENT')) throw Object.assign(new Error('the kept head could not be read'), { code: (e && e.code) || 'EHEADREAD' }); } finally { const h = fh; fh = null; await closeOnce(h, sid); }
  }
  return files.flat();
}

/** THE READER's WORDS from the hub's wiring (src/server/mounts-plugins-wiring.js createSessionMessages): a WHOLE reader of a store that
 *  keeps heads gets `wholeRead` (this file's wholeText for its session) — never a ring-only one, never another store's, and never one of a
 *  session whose history is LOADED (round 354 M5 (a): its re-attach and its status answer from its own manager; they read no head). PURE */
function readerWords(store, session, sid, { buffersDir = null, ringOnly = false } = {}) {
  if (!keepsHead(store) || ringOnly === true || !session || !sid || session._historyLoaded === true) return {};
  return { wholeRead: () => wholeText(session, sid, { buffersDir }) };
}

/** THE WHOLE TEXT a whole reader parses (round 354 M1, M4, M5): the head's pages, the cuts held in memory after a failed keep, then the
 *  ring. The cut count is taken FIRST (round 371), then the head's chain and the writer's landing awaited (a landing that answers false fails
 *  the read: EHEADNOTLANDED), then the head's pages read — all of it BEFORE THE ONE RING LINE (src/ring-read.js inLine: one read at a time for
 *  the hub), so no disk is awaited inside it (主开发 r15075 (b)). In the line the count is compared, and IN THE SAME TURN the ring and the held
 *  cuts are taken, if no cut moved since the round began — else the round runs again, at most RING.TAIL_ROUNDS times; past them the read
 *  FAILS by name (never a short text). Joined at the seam (asked of the trailing parts) while the ring was not trimmed since its seed,
 *  plainly after.
 *  → { parts: [text…] (each whole lines, the head's pages then the held cuts), ring (the text of the ring to parse), snapshot (the ring as
 *  taken — the reader folds what the stream writes after it, M2) } */
async function wholeText(session, sid, { buffersDir } = {}) {
  for (let round = 0; round < RING.TAIL_ROUNDS; round++) {
    // round 371 MUST 1: THE COUNT BEFORE THE AWAITS — read at the top of the round, before the chain and the landing: a cut the stream makes
    // in the gap before the ring line (it has left the ring and is not landed) moves it, and the round runs again (its awaits cover that cut)
    const cuts0 = (session && session._headCuts) || 0;
    // round 360 s1: the session's chain and the writer's landing awaited OUTSIDE the hub's one ring line (a slow data disk never holds
    // another conversation's ring read)
    try { if (session && session._headChain) await session._headChain; } catch { }
    // round 371 (3): A LANDING THAT DOES NOT LAND is never read as landed — the writer answering false at its bound (a slow data disk) while
    // the keep stands: the read fails by its own code, the reader says «not loaded» and the page's re-ask reads again (a failed keep's cuts
    // are held in memory and joined: no landing is owed for them — but for a batch STILL IN FLIGHT when it failed: neither on disk nor held,
    // it fails the read the same way; answered, it is on disk or held)
    let landed = true;
    try { if (session && session._headKeep) landed = (await session._headKeep.landed()) !== false; } catch { landed = false; }
    if (!landed && !(session && session._headFailed && !(session._headKeep && session._headKeep.flying()))) throw Object.assign(new Error('the kept head\'s cuts did not land within the writer\'s bound'), { code: 'EHEADNOTLANDED' });
    // 主开发 r15075 (b): the head's pages (up to 32 MiB) read before the line too
    const pages = await readHead(session, sid, { buffersDir });
    const got = await RING.inLine(async () => {
      if (((session && session._headCuts) || 0) !== cuts0) return null;   // rounds 354 M1, 371 MUST 1: a cut came while the chain, the landing, the pages or the line were awaited: the round again
      // THE CHECK's TURN — no await since the count was read again
      // the ring's WHOLE LINES alone: a record half arrived now comes whole with the tail the reader folds after this snapshot (src/acp-message-manager.js
      // _foldTail) — taken as it stood, neither half parsed and the record was in no history (主开发 r15075, the follow's own read)
      const snapshot = RING.wholeLines(session && session.buffer), held = session && session._headHeld ? session._headHeld.slice() : [];
      const parts = pages.concat(held);
      if (!parts.length || (session && session._headJoined === true)) return { parts, ring: snapshot, snapshot };
      // round 360 B: the seam asked of the TRAILING parts joined until they hold the ring's length, bounded as the first trim's own read
      // of the head's end (END_MAX) — never one string of the whole head
      // r15103: asked of WHOLE LINES alone, as the first trim asks it (2), and of the held cuts before the ring when that trim could not read
      // the head's end (1: the keep failed there, its cuts held and not joined)
      const recs = recordLinesOf(snapshot), stream = held.join('') + recs, whole = pages.slice(0, -1).concat(wholeEnd(pages[pages.length - 1] || ''));
      let tail = '';
      for (let i = whole.length - 1; i >= 0 && tail.length < Math.min(stream.length, END_MAX); i--) tail = whole[i] + tail;
      let n = RING.seamOverlap(tail, stream); const rest = [];
      for (const t of held) { if (n >= t.length) n -= t.length; else { rest.push(t.slice(n)); n = 0; } }
      return { parts: pages.concat(rest), ring: snapshot.slice(rawPlaceOf(snapshot, n)), snapshot };   // r15075 (c): from the seam's place in the ring's RAW text (the hub's own lines past it reach the reader)
    });
    if (got) return got;
  }
  throw Object.assign(new Error(`the kept head moved under each of ${RING.TAIL_ROUNDS} reads`), { code: 'EHEADMOVED' });
}

module.exports = { RING_BOUND, headFileOf, recordLinesOf, keepsHead, ringReadable, onlyHere, keepCut, keepOf, forgetFile, headEnd, readHead, wholeText, readerWords, HEAD_ROTATE, READ_MAX, END_MAX, QUEUE_MAX };
