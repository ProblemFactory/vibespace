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
//     (src/adapters/acp.js _buildUserPreview, its key "_fromWebui":true wherever it stands) is shaped as a record; the ring a restart seeds is the
//     wrapper's buffer, which never held it (主开发 r15075 (c), round 395 M3). ONE FILTER (recordLinesOf) for the keep, the stop's hand and the identity — the
//     head, its end and the stream hold the wrapper's own records alone (the wrapper's own `user` record carries the person's message).
//   - ITS WRITER — the one store writer, an append ring (32 MiB, then the rotated copy: at most about 64 MiB a session), rank 1 and written
//     after every other store of that rank at the exit (`exitLast`, round 395 R6: an append store's bytes are counted 0, so the smaller-first
//     order put it first), the file 0600. A failed append (no space, a refused folder, a dropped job): the session's keep has failed for this
//     hub life — its hidden attach loads whole and C3 holds it «cards-only-here», said once by its id.
//   - THE RING's ONE BOUND (主开发 r15075) — acp-events' own trim (past 1 200 000), the one caller of keepCut, at a line's end alone (a record
//     still arriving is never torn between the ring and the head: r15075 (d)). The chat ring's trim (src/chat-ring.js: a person's send, a
//     permission answer, the continue after a limit) cuts a claude or codex ring; a ring of a store that keeps heads it only appends to
//     (`session._ringHeadKept`) — so no record leaves the ring unkept, and AT moves by every cut.
//   - THE RESTART SEAM (主开发 r14919, ONE FACT a life): AT — the characters at the start of this hub life's stream (the cuts still waiting
//     in the session's chain, then the ring's whole record lines) that the head already holds. It is found ONCE a life, at the session's
//     first use (its attach, its first trim, its first whole read): the head's end read off the loop (W, its last whole record lines: from
//     W_MAX back until it holds one, at most END_MAX — round 395 R1), then IN THE RING LINE (one a turn — M2) src/ring-read.js atFind — the
//     FIRST place the stream holds W's last line at a line end with W's bytes before it, its places bounded. A torn last line (a kill during
//     an append) is matched on the whole lines BEFORE it, and the next append starts on a fresh line (R2) — the fragment then stands as a line
//     of its own, which no later life takes for a record of W (it does not parse). AT is nought, and said by the
//     session's id, where W holds no whole line, is not in the stream or the places
//     passed their bound. BEFORE ITS FIRST USE by a whole read or a cut the head's end is compared with ALL of the stream up to AT — not equal
//     gives nought, said (主开发 r15103 (A)). A trim appends only what lies past AT, then AT drops by the cut; a whole read joins the head,
//     the held cuts and the ring's RAW text from AT's place in it (R3). Each record enters the head once; an idle life adds no byte. A head
//     that cannot be read for a cut fails the keep by its code (r15103 (1)): the cut is held, never appended over an end not known.
//   - THE STOP's HAND (r14919 (1) (2); round 395 R4 R5) — server.js's ORDERED stop (never the crash road: there the hole is the release's)
//     calls handAtStop() AFTER the rank-0 pass: every session that keeps a head queues the stream past AT (the waiting cuts, then the ring's
//     whole record lines) on its own queue, and the exit's last flush writes it at rank 1, after the other stores of the rank. ONE budget
//     of time for the whole walk (STOP_HAND_BUDGET_MS) — past it the rest hand nothing (said once with their count — their hole is the
//     release's); a session whose identity never answered reads W synchronously within it (W_MAX only); a read that fails, or a
//     last record longer than W_MAX (its place not known), hands nothing (said by the id) — the ring is never handed a second time. A failed keep or a head past its bound hands nothing (it is held whole).
//   - A HOLE OF OUR OWN MAKING (主开发 r15132, r15140): what a wrapper with no fence said between its last write and an attach is in no ring of
//     that hub life, but in the wrapper's own file. The attach leaves a mark, and neither a cut nor the stop's hand goes past it until what
//     was heard behind it is as long as that file can be (HOLE, mayEnter, noteHole below). Since r15182 the ACP wrapper answers the fence and
//     its attach closes the gap: the mark is an older wrapper's that still runs, and a fenced attach's whose gap was not closed
//   - THE END (round 395 R7): a session leaves the lives' map at its end — every road that drops it from the hub's live sessions calls
//     endLife — so the stop walks live conversations alone.
//   - THE READ — the whole reader of a store that keeps heads (src/acp-message-manager.js): the writer's landing for the file, the head read
//     in pages off the loop (the newest 32 MiB of it), the held cuts, then the ring from AT.
const fs = require('fs');
const path = require('path');
const { StringDecoder } = require('string_decoder');
const RING = require('../ring-read.js');
const { numberIn, overOf } = require('../said-journal.js');   // PURE words: which line of its wrapper's run a line is, and where the wrapper keeps what its ring let go (row B-333c)
const { readExact, readExactSync } = require('../read-exact.js');   // THE counted reader (test-positional-read-census)

const HEAD_ROTATE = 32 * 1024 * 1024;   // the live file's bound: past it the writer's thread moves it to .head.1 (one rotated copy kept)
const READ_MAX = 32 * 1024 * 1024;      // a whole read takes at most the newest 32 MiB of the head (the tail bound a codex or claude load keeps)
const W_MAX = 16 * 1024;                // W: the head's end read once a life for its identity (its last whole lines) — the stop's read, and the first window off the loop
const END_MAX = 4 * 1024 * 1024;        // round 395 R1: the identity's read off the loop reads back until W holds one whole record line, at most this (the base's end bound)
const STOP_HAND_BUDGET_MS = 250;        // r14919 (1), round 395 R4: the stop's hand, ONE budget of time for its WHOLE walk (the boot law's quarter second)
const QUEUE_MAX = 64 * 1024 * 1024;     // unwritten cuts held at most; past it the keep has failed (a storage that never answers)
const PAGE = 1024 * 1024;               // a read's page (one decode a turn)
const RING_BOUND = 1200000;             // the hub's ring of the stream (acp-events: past it the ring is cut) — the cuts a whole read keeps for its fold, at most this (round 360 A)
const WRAPPER_FILE = 800000;            // the wrapper's own file holds at most this many characters of its records (data/bin/acp-wrapper.js MAX_BUFFER, 800 000 in every release of it — a string's length, as every count here; the suite holds the two equal). A journaled wrapper's file holds more until its next whole rewrite, up to src/said-journal.js REWRITE_AFTER: no margin for them (kb «THE HOLE AT AN ATTACH», NO MARGIN)
const HOLES_MAX = 16;                   // the marks a session keeps at most (r15140 (3)); past it the two oldest become one (noteHole)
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
  while (n > QUEUE_MAX && H.length > 1) { const gone = H.shift().length; n -= gone; if (session._headAt > 0) session._headAt = Math.max(0, session._headAt - gone); if (!session._headHeldCut) { session._headHeldCut = true; try { log(`[journal-head] ${sid}: the cuts kept in memory passed their bound — the oldest goes`); } catch { } } }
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
  const opts = { name: 'journal-head.write', produce, onWritten, mode: 0o600, makeDir: true, rotateAt: HEAD_ROTATE, allowEmpty: false, exitLast: true };   // round 395 R6: written after every other store of its rank at the exit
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
    waiting: () => queued,   // the text not on disk yet (characters)
    flying: () => inFlight > 0,   // a batch handed to the writer and not answered yet: on no disk a read can count on, and in no list
  };
  KEEPS.set(file, K);
  return K;
}
const KEEPS = new Map();   // file → its session's queue (this process's heads)
/** what this process still owes a head is on disk → false: it did not land within the writer's bound (row B-333c: src/server/own-lines-store.js reads it at the window's end) */
const landed = (file) => { const K = KEEPS.get(file); return K ? Promise.resolve(K.landed()).then((ok) => ok !== false) : Promise.resolve(true); };
/** both names of a head removed, off the loop (an append or a rotation that landed after the end door) */
function removeBoth(file) { for (const f of [file, `${file}.1`]) fs.rm(f, { force: true }, () => { }); }
/** THE END OF A HEAD (src/server/wrapper-files.js removeWrapperFiles / the age sweep): the keep ended (no later push asks the writer again),
 *  its queue dropped and the store writer forgets its file before the file goes; a job in flight lands and both names go again. A head this
 *  process never kept: nothing asked of the writer */
function forgetFile(file) { LIVES.delete(file); const K = KEEPS.get(file); if (K) K.forget(); }
/** THE END OF A LIFE (round 395 R7) — EVERY road that drops a session from the hub's live sessions calls it (src/server/session-stdout.js:
 *  the gone master and the teardown; src/ws-handler.js: the kill; src/server/boot-restore.js: an unadopted survivor and a listing that
 *  leaves): its entry leaves the lives' map, so the stop walks live conversations alone. Its keep's queue still lands (the writer owes it);
 *  its files stay until the end door removes them; its marks go with it (r15140 (3)). THE SESSION IS MARKED ENDED HERE (主开发 r15342), whether
 *  this hub life kept a head for it or not: forgetFile knows a session by its keep alone, so one that ended before its ring's first trim got
 *  no mark, and an output that came after the end and brought the ring to its bound made a new head file of an ended conversation, its words
 *  at rest until the age sweep. Never throws. */
function endLife(session) { try { if (!session) return; session._headEnded = true; for (const [f, L] of LIVES) if (L.session === session) LIVES.delete(f); session._headHoles = null; session._headHoleGap = 0; } catch { } }

/** THE STOP's HAND (主开发 r14919 (1) (2); round 395 R4 R5) — called by server.js's ORDERED stop AFTER the rank-0 pass (never before or
 *  beside it; never on the crash road — after a crash the hole is the release's, said by the next life's identity): every session whose
 *  head this hub life has used queues the stream past AT — the cuts still waiting, then the ring's WHOLE record lines — on its own queue
 *  (the exit's last flush writes it, at rank 1, after the rank's other stores). ONE budget of time for the WHOLE walk (`budgetMs`), asked
 *  before every session: past it the rest hand nothing, said once with their count (their hole is the release's). A session whose
 *  identity never answered reads W synchronously within it (W_MAX); a read that failed, or a last record longer than W_MAX (its place not
 *  known), hands nothing, said by the session's id — never the ring a second time. A failed
 *  keep or a head past its read bound hands nothing (it is held whole). AT is left relative to the ring alone (the waiting cuts are
 *  taken). → { handed, skipped, unread } (counts) */
function handAtStop({ budgetMs = STOP_HAND_BUDGET_MS, log = WARN, now = Date.now } = {}) {
  const until = now() + budgetMs;
  let handed = 0, skipped = 0, unread = 0;
  for (const [file, L] of LIVES) {
    const session = L.session, sid = L.sid;
    try {
      if (!session || session._headEnded || session._headFailed || session._headPassed) continue;
      if (now() >= until) { skipped++; continue; }   // R4: the whole walk's one budget — memory work and reads alike
      if (session._headAt === undefined) {
        const end = headEndSync(file, W_MAX, sid);
        if (end && ((end.failed && !end.exists) || end.more)) { unread++; try { log(`[journal-head] ${sid}: its kept head's end ${end.more ? `holds no whole record in its last ${W_MAX} bytes` : 'could not be read'} at the stop — nothing handed (what its ring held past the head is not kept)`); } catch { } continue; }   // never the ring again over an end not known
        setIdentity(session, sid, end, L.log || log);   // a torn end: matched on the whole lines before it (R2)
      }
      const P = session._headPend || [], pieces = piecesOf(session);
      const upTo = mayEnter(pieces, session._headHoleGap);   // r15132: never past a hole of our own making — the rest stands in the wrapper's own file for the next life
      const pend = P.slice(0, upTo).join(''), stream = pieces.slice(0, upTo).join('');
      const at = session._headAt || 0;
      P.splice(0, upTo);   // the chain's waiting steps find nothing of it (the process ends with this exit)
      if (at >= stream.length) { session._headAt = Math.max(0, at - pend.length); continue; }   // R4: relative to what stays — the ring alone, as a rule
      const K = keepOf(session, sid, { buffersDir: L.buffersDir, log: L.log || log, writer: L.writer || null });
      if (!K) continue;
      session._headAt = stream.length - pend.length;   // R4: the head now holds the ring's records up to there (the waiting cuts handed with them)
      K.push((session._headFresh ? '\n' : '') + stream.slice(at)); session._headFresh = false;
      handed++;
    } catch { /* one session's hand: the next */ }
  }
  if (skipped) { try { log(`[journal-head] the stop's hand of the kept heads passed its budget (${budgetMs} ms) — ${skipped} session(s) hand nothing (what their rings held past their heads is not kept)`); } catch { } }
  return { handed, skipped, unread };
}

/** a handle closed once, the number forgotten in the statement that closes it; a failed close said by the SESSION's id, never a file's
 *  name (test-fd-close-census; test-journal-names) */
async function closeOnce(fh, sid) { if (!fh) return; await fh.close().catch((e) => { try { console.warn(`[journal-head] ${sid}: a head file's close failed (${(e && e.code) || (e && e.name) || 'Error'})`); } catch { } }); }
/** The last bytes of the head — the live file, or its rotated copy when the live one is empty — from its first whole line, and whether its
 *  last byte ends a line (round 354 S2: a hub killed during an append leaves a torn last line). Off the loop. → { text, torn, exists }
 *  (`exists`: a file of bytes was found; `failed`: one was there and could not be read) */
const endOf = (buf, got, n, size, live) => {
  const text = buf.toString('utf8', 0, got);
  const whole = n < size ? text.slice(text.indexOf('\n') + 1) : text;
  return { text: whole, torn: live ? got > 0 && buf[got - 1] !== 10 : false, exists: true };
};
/** THE IDENTITY's READ (round 395 R1): from `max` back — four times the window each round — until the end holds one whole RECORD line (W),
 *  at most `upTo` (END_MAX); a live file holding none (a fresh copy after a rotation: a torn part, or the hub's own lines alone) asks the
 *  rotated copy's end, its own torn mark kept. A file that could not be read ENDS the look, as the stop's own read does (`failed`: its code) —
 *  the rotated copy's end is not the head's when the live file stands unread. Off the loop. → { text, torn, exists, w, failed } (`w`: W, wOf's)
 *  | { exists: false, failed, empty } */
async function headEnd(file, max = W_MAX, sid = null, { upTo = END_MAX } = {}) {
  let failedRead = null, empty = false, first = null;
  for (const f of [file, `${file}.1`]) {
    let fh = null;
    try {
      fh = await fs.promises.open(f, 'r');
      const { size } = await fh.stat();
      if (!(size > 0)) { empty = true; continue; }
      let end = null;
      for (let n = Math.min(size, max); ; n = Math.min(size, upTo, n * 4)) {
        const buf = Buffer.alloc(n);
        const got = await readExact(fh, buf, 0, n, size - n);
        end = endOf(buf, got, n, size, f === file); end.w = wOf(end);
        if (end.w || n >= size || n >= upTo) break;
      }
      if (!first) first = end;   // the first file of bytes: its torn mark is the head's
      if (end.w) return { ...end, torn: first.torn };
    } catch (e) { if (!(e && e.code === 'ENOENT')) { failedRead = (e && e.code) || 'EHEADREAD'; break; } } finally { const h = fh; fh = null; await closeOnce(h, sid); }   // none: the next
  }
  if (first) return { ...first, failed: failedRead };   // bytes, but no whole record line within the bound: said by the identity
  return { text: '', torn: false, exists: false, failed: failedRead, empty };
}
/** THE STOP's READ of the head's end (r14919 (1)): headEnd's twin, synchronous — on the exit's road only, at most W_MAX bytes of each of the
 *  session's own two head files in the buffers' folder (the hub's data, never a mount); its close said by the session's id when it fails.
 *  It never reads further back: a window with no whole record line and bytes before it answers `more` (a last record longer than the window
 *  — the head's end is there, and not known), and a file that could not be read ends the look (`failed`) */
function headEndSync(file, max = W_MAX, sid = null) {
  let failedRead = false, empty = false, first = null;
  for (const f of [file, `${file}.1`]) {
    let fd = null;
    try {
      fd = fs.openSync(f, 'r');
      const { size } = fs.fstatSync(fd);
      if (!(size > 0)) { empty = true; continue; }
      const n = Math.min(size, max), buf = Buffer.alloc(n);
      const got = readExactSync(fd, buf, 0, n, size - n);
      const end = endOf(buf, got, n, size, f === file); end.w = wOf(end);
      if (!first) first = end;
      if (end.w) return { ...end, torn: first.torn };
      if (n < size) return { ...first, more: true };
    } catch (e) { if (!(e && e.code === 'ENOENT')) { failedRead = true; first = null; break; } } finally {
      const d = fd; fd = null;
      if (d !== null) { try { fs.closeSync(d); } catch (e) { try { console.warn(`[journal-head] ${sid}: a head file's close failed at the stop (${(e && e.code) || (e && e.name) || 'Error'})`); } catch { } } }
    }
  }
  if (first) return first;
  return { text: '', torn: false, exists: false, failed: failedRead, empty };
}

/** W (round 395 R1 R2 M3): the whole RECORD lines of a head's end, by the one filter — a torn last line left out, and so is A FRAGMENT AN
 *  EARLIER KILL LEFT: the next append ended its line, and past the record's first keys it is shaped as one, but it does not parse and no
 *  ring ever held it ('' when none). A last line that lacks only its line break parses: it is a whole record (主开发 r15103 (2)). PURE */
function wOf(end) {
  if (!end || !end.exists) return '';
  let w = '';
  for (const l of recordLinesOf(end.text).split('\n')) if (l && parses(l)) w += l + '\n';
  return w;
}
const parses = (l) => { try { JSON.parse(l); return true; } catch { return false; } };
/** THIS HUB LIFE's STREAM, whole record lines in order: the cuts held in memory (a keep that failed), the cuts waiting, the ring. PURE */
const streamOf = (s) => (s._headHeld || []).join('') + (s._headPend || []).join('') + recordLinesOf(RING.wholeLines(s.buffer));

/** A HOLE OF OUR OWN MAKING (主开发 r15132). A wrapper that says no fence writes its file on a timer of a second, and dtach drops what it says
 *  while no hub is attached: what is said between its last write before an attach and that attach is in no ring of this hub life — and it stands
 *  in the wrapper's own file for the next one. Handed past it, the head would lack those lines while the next life's ring holds them: the compare
 *  of (A) says no, and that whole ring goes behind the head, twice for good. So the attach leaves a mark (the ring's end then, kept as a raw
 *  place in the ring), and THE ONE RULE for a cut and for the stop: NOTHING PAST A MARK ENTERS THE HEAD until what the hub heard behind it is as
 *  long as the wrapper's file can be (WRAPPER_FILE, counted as the wrapper counts it: a string's length over its records alone — the filter's).
 *  From then on that file begins behind the hole; before that all of it is in the file, and is left to the next life. No margin over it, though
 *  the file can begin further back (a second's lines; of a journaled wrapper up to REWRITE_AFTER): what lies between has left the file and would not be handed — lost for certain, where twice is the worst
 *  without one (docs/kb-file-structure.md, «the hole at an attach»). */
const HOLE = '';   // the mark among the waiting cuts: an empty piece — every join and every length passes it over
/** a ring text's record lines in pieces, a HOLE between two of them at each of `holes` (raw places, each a line's start). PURE */
function inPieces(text, holes) {
  const out = [];
  let from = 0;
  const put = (to) => { const t = recordLinesOf(RING.wholeLines(text.slice(from, to))); if (t) out.push(t); from = to; };   // whole lines only: a part still being written is no record yet
  for (const h of holes || []) { put(h); out.push(HOLE); }
  put(text.length);
  return out;
}
/** the stream past the held cuts, in pieces: the waiting cuts, then the ring. PURE */
const piecesOf = (s) => (s._headPend || []).concat(inPieces(String(s.buffer || ''), s._headHoles));
/** HOW MANY OF THE PIECES MAY ENTER THE HEAD: all, or those before the first hole with less behind it than the wrapper's file can hold.
 *  `gap`: what is not counted behind the FIRST hole — two marks made one (noteHole). PURE */
function mayEnter(pieces, gap = 0) {
  const first = pieces.indexOf(HOLE);
  let n = pieces.length;
  for (let i = pieces.length - 1, live = 0; i >= 0; i--) { if (pieces[i] !== HOLE) live += pieces[i].length; else if (live - (i === first ? gap : 0) < WRAPPER_FILE) n = i; }
  return n;
}
/** AN ATTACH TO A WRAPPER THAT SPOKE BEFORE IT and says no fence (src/server/session-stdout.js setupSessionPty, the one place a stream is
 *  wired — a restore's, and a bridge's that died in this life; never a wrapper this hub started): the mark, at the ring's end once the
 *  catch-up's text is in it and before the pty's first byte. A fenced attach whose gate opened WITHOUT its gap closed (no answer in time, too
 *  many bytes before it, a file that could not be read — r15182) leaves it at the same place, before the bytes it held. A half line at that end gets its line end: its rest was said to nobody, and the
 *  next record would stand glued to it. AT MOST HOLES_MAX MARKS (主开发 r15140 (3)): past it the two oldest become one — it stands at the
 *  EARLIER place (nothing past that hole enters) and counts from the LATER one (`_headHoleGap`: the text between the two is not counted), so
 *  neither hole enters the head by the bound. */
function noteHole(session) {
  if (!session || session._ringHeadKept !== true) return;
  if (session.buffer && !session.buffer.endsWith('\n')) session.buffer += '\n';
  const at = String(session.buffer || '').length, H = session._headHoles || (session._headHoles = []), P = session._headPend || [];
  if (H[H.length - 1] !== at) H.push(at);
  if (P.filter((t) => t === HOLE).length + H.length <= HOLES_MAX) return;
  const all = piecesOf(session), a = all.indexOf(HOLE), b = all.indexOf(HOLE, a + 1);
  session._headHoleGap = all.slice(a, b).join('').length;   // from the first mark's place to the later one: what an earlier merge left uncounted lies within it
  if (b < P.length) P.splice(b, 1); else H.splice(a < P.length ? 0 : 1, 1);
}
/** DOES THE HEAD's END HOLD ALL OF `want` (whole record lines of the stream)? `pages`: the head's newest text, oldest first. Both walked
 *  from the end, line by line, each byte for byte; a head's line that is no record or does not parse (a fragment an earlier kill left) is
 *  passed over. PURE */
function endHolds(pages, want) {
  let p = want.length;   // what of `want` is still to be met
  for (let i = pages.length - 1; i >= 0 && p > 0; i--) {
    const t = pages[i];
    for (let e = t.endsWith('\n') ? t.length - 1 : t.length; e >= 0 && p > 0;) {
      const from = e > 0 ? t.lastIndexOf('\n', e - 1) + 1 : 0, l = lineOf(t.slice(from, e)), at = p - 1 - l.length;
      e = from - 1;
      if (!l) continue;
      if (at >= 0 && (at === 0 || want.charCodeAt(at - 1) === 10) && want.startsWith(l, at)) p = at;
      else if (isRecordLine(l) && parses(l)) return false;
    }
  }
  return p === 0;
}
/** AT IS SURE BEFORE ITS FIRST USE (主开发 r15103 (A)): W tells the place by the head's last 16 KiB alone — a head with a hole or a turn before
 *  them would be taken for one that holds the whole ring up to there, and what it lacks drawn nowhere and kept nowhere. So the first whole
 *  read or the first cut of a life compares the head's end (`pages`) with ALL of the stream up to AT: not equal ⇒ AT nought, said by the
 *  session's id — twice drawn is better than lost. Once a life; never at the attach or the stop. In the ring line. */
function judgeAt(session, sid, pages, log) {
  if (!session || session._headAt === undefined || session._headIdent === 'sure') return;
  session._headIdent = 'sure';
  const at = session._headAt, stream = at > 0 ? streamOf(session) : '';
  if (!(at > 0) || (stream.length >= at && endHolds(pages, stream.slice(0, at)))) return;
  session._headAt = 0;
  try { log(`[journal-head] ${sid}: its kept head does not hold all of this life's stream up to its own end — joined from the stream's start (some may repeat, none is lost)`); } catch { }
}

/** THE IDENTITY (r14919; round 395): AT for this hub life from the head's end `end` and the stream now (the waiting cuts, then the ring's
 *  whole record lines) — W and the stream by the ONE filter (the hub's own lines never in either, M3). A TORN last line (a kill during an
 *  append) is matched on the whole lines BEFORE it, and the next append starts on a fresh line (R2). NEVER A MATCH IT DID NOT MAKE
 *  (r14919 (4)): no whole record line in W, W not found in the stream, or its places past their bound (M2) ⇒ AT nought, said by the
 *  session's id (every record of the stream is appended: some may repeat, none is lost). A head never kept (no file): AT nought, nothing
 *  said. An end that could not be read never comes here (identify: AT stays open). */
function setIdentity(session, sid, end, log) {
  const say = (why) => { try { log(`[journal-head] ${sid}: ${why} — this hub life's records joined from the stream's start (some may repeat, none is lost)`); } catch { } };
  session._headAt = 0;
  if (!end || !end.exists) { if (end && end.empty) say('its kept head is empty'); return; }
  if (end.torn) session._headFresh = true;   // R2: the next append starts on a fresh line
  const w = typeof end.w === 'string' ? end.w : wOf(end);
  if (!w) { say(end.torn ? 'its kept head holds no whole line before its torn last one' : 'its kept head holds no whole line'); return; }
  const f = RING.atFind(streamOf(session), w);
  if (!f.at) say(f.passed ? `its kept head's end met more than ${RING.MAX_CANDIDATES} places of this life's stream (the places compared passed their bound)` : 'its kept head\'s end is not in this life\'s stream');
  else if (end.torn) { try { log(`[journal-head] ${sid}: its kept head ends on a torn line — matched on the whole lines before it; the next append starts on a fresh line`); } catch { } }
  session._headAt = f.at;
}
/** the identity's read, ONCE a hub life, as the FIRST step of the session's chain (every cut and every whole read waits behind it): the
 *  head's end read off the loop, then the identity's pass over the ring IN THE RING LINE (round 395 M2: one a turn for the hub) */
function lifeOf(session, sid, { buffersDir = null, log = WARN, writer = null } = {}) {
  if (!session || session._headIdent) return;
  const file = headFileOf(buffersDir, sid);
  if (!file) return;
  session._headIdent = true;
  LIVES.set(file, { session, sid, buffersDir, log, writer });   // the writer handed at the first use (a suite's own; the hub's: none — the store writer)
  const step = () => identify(session, sid, file, log).catch(() => { });   // left open, said there
  session._headChain = (session._headChain || Promise.resolve()).then(step, step);
}
/** THE IDENTITY's ONE PASS: the head's end read, then AT decided in the ring line (one that stands already is never decided again). A READ THAT
 *  FAILED LEAVES AT OPEN (one passing error at the attach fixed AT at nought for the life, and the whole overlap was appended a second time):
 *  said once by the session's id, thrown by its code — the next cut or whole read asks again. */
async function identify(session, sid, file, log) {
  const end = await headEnd(file, W_MAX, sid).catch((e) => ({ exists: false, failed: (e && e.code) || 'EHEADREAD' }));
  await RING.inLine(async () => {
    if (session._headAt !== undefined) return;
    if (!end.failed) { setIdentity(session, sid, end, log); return; }
    if (session._headIdent !== 'open') { session._headIdent = 'open'; try { log(`[journal-head] ${sid}: the end of its kept head could not be read (${end.failed}) — asked again at its next cut or whole read`); } catch { } }
  });
  if (session._headAt === undefined) throw Object.assign(new Error('the end of the kept head could not be read'), { code: end.failed || 'EHEADREAD' });
}
/** AT, KNOWN AND SURE, FOR A CUT: asked again when the attach left it open, then compared with the head's end read back as far as AT goes (the
 *  bytes of the stream up to it and one page) — one read more, once a life. Throws by the code of a read that failed: the cut's keep fails by
 *  it (主开发 r15103 (1)). */
async function placeForCut(session, sid, file, { buffersDir, log }) {
  if (session._headAt === undefined) await identify(session, sid, file, log);
  if (session._headIdent === 'sure') return;
  if (!(session._headAt > 0)) { session._headIdent = 'sure'; return; }
  const pages = await readHead(session, sid, { buffersDir, max: Buffer.byteLength(streamOf(session).slice(0, session._headAt)) + PAGE });
  await RING.inLine(async () => judgeAt(session, sid, pages, log));
}
/** THE ATTACH (src/server/stdout/acp-events.js, a store that keeps heads): the identity read starts at the session's first attach of a hub
 *  life, so a stop rarely finds it unread */
function noteLife(session, sid, opts = {}) { try { lifeOf(session, sid, opts); } catch { } }
const LIVES = new Map();   // file → { session, sid, … }: every session whose head this hub life has begun to use (the stop's hand walks them)
/** a cut's record lines past AT (AT then drops by the cut, never below nought); the first after a torn line on a fresh line */
function applyCut(session, K, text) {
  const at = session._headAt || 0;
  if (at >= text.length) { session._headAt = at - text.length; return; }   // wholly inside the head
  session._headAt = 0;
  const add = text.slice(at);
  K.push((session._headFresh ? '\n' : '') + add); session._headFresh = false;
}

/** THE HEAD's ONE DOOR for a cut of the hub's ring of a session whose store keeps heads (its one caller: the ring's one bound,
 *  src/server/stdout/acp-events.js): its cut part's record lines kept PAST AT (the restart seam, r14919) —
 *  waiting in order behind the life's identity read, each cut applied in the session's own chain (and the first after a torn line on a
 *  fresh line). The cut COUNT moves here, synchronously, before the ring is cut (round 354 M1: a whole read reading the head meanwhile reads
 *  it again). A head that could not be read for it (its end, or the compare of (A)) FAILS THE KEEP by its code (主开发 r15103 (1)): this cut and
 *  every later one are held in memory, whole; AT stays as it is — open, or found and not sure — and counts from the held cuts' start, where the
 *  whole read asks it. Never throws — a cut it could not take is said by the session's id (round 397). */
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
    const cut = String(cutText || ''), marks = session._headHoles || [], holes = marks.filter((h) => h <= cut.length);
    if (marks.length) session._headHoles = marks.filter((h) => h > cut.length).map((h) => h - cut.length);   // the marks count from the ring's start: they move with the cut
    const pieces = inPieces(cut, holes);   // whole record lines only, a HOLE where an attach stands in the cut (r15132)
    const any = pieces.some((t) => t !== HOLE);
    if (!any && !holes.length) return;   // a cut of no record (acks alone): the seam is still ahead
    const log = opts.log || WARN, K = any && !session._headFailed ? keepOf(session, sid, opts) : null;
    if (any && !session._headFailed && !K) return;
    const P = session._headPend || (session._headPend = []);
    P.push(...pieces);   // waits in order: the identity reads it as the stream's start; the stop's hand takes it if the chain never ran
    const hold = () => { for (const t of P.splice(0)) if (t !== HOLE) holdCut(session, sid, t, log); };   // M4: all that waits, in order
    // THE ONE BOUND OF THE WAITING TEXT (QUEUE_MAX; r15140 (4)): what waits here is counted with what waits on the queue — past it the keep has
    // failed, said once by the session's id, and the held cuts' own bound lets the oldest go (said once too)
    if (K && P.reduce((n, t) => n + t.length, K.waiting()) > QUEUE_MAX) failed(session, sid, Object.assign(new Error('the waiting cuts passed their bound'), { code: 'EQUEUE' }), log);
    if (session._headFailed) { hold(); return; }
    if (!any) return;
    lifeOf(session, sid, opts);   // the life's identity, the chain's first step (once)
    // what may enter the head now (r15132): with a hole among the waiting cuts what lies behind it is counted — a pass over the ring, IN THE RING
    // LINE; what may not stays the stream's start, and the next cut or the stop asks again
    const take = () => {
      if (session._headFailed) { hold(); return; }
      for (let n = P.includes(HOLE) ? Math.min(mayEnter(piecesOf(session), session._headHoleGap), P.length) : P.length; n > 0; n--) {
        const t = P.shift();
        if (t === HOLE) session._headHoleGap = 0; else applyCut(session, K, t);   // the mark goes with what follows it (a mark made of two is the first)
      }
    };
    const taken = () => (P.includes(HOLE) && !session._headFailed ? RING.inLine(async () => take()) : take());
    const step = () => (session._headFailed || session._headIdent === 'sure' ? taken() : placeForCut(session, sid, K.file, { buffersDir: opts.buffersDir, log }).catch((e) => failed(session, sid, e, log)).then(taken));
    session._headChain = (session._headChain || Promise.resolve()).then(step, step);
  } catch (e) { try { (opts.log || WARN)(`[journal-head] ${sid}: a cut of its ring could not be handed to its kept head (${(e && e.code) || (e && e.name) || 'Error'}) — what that cut held is not kept`); } catch { } }   // round 397: never a silent lost cut; r14954: the error by its code, else its name — never its message (the journal's law)
}

/** The head of a session, its newest READ_MAX, read in PAGES off the loop — each page whole lines, handed back as a list (round 354 M5 (c):
 *  never one string of the whole head). It waits for NOTHING (round 373 (a)): its caller has awaited the session's chain and the writer's
 *  landing and judged the landing's answer (wholeText, the one road) — no second road reads a landing and throws its answer away.
 *  ONLY «NO SUCH FILE» IS NO HEAD (主开发 r15075 (a)): any other failure of either file (an input-output error, a file it may not open)
 *  fails the read by its own code — the reader answers the ring and says «not loaded», the page asks again; never a history without its
 *  older part that says it is loaded.
 *  `max`: a cut's compare reads less (placeForCut) — it judges no read bound.
 *  → [page text…], oldest first */
async function readHead(session, sid, { buffersDir, max = READ_MAX } = {}) {
  const file = headFileOf(buffersDir, sid);
  if (!file) return [];
  const files = [];
  let left = Math.min(max, READ_MAX);
  for (const f of [file, `${file}.1`]) {   // the newest first: the live file, then the rotated copy's end
    if (!(left > 0)) break;
    let fh = null;
    try {
      fh = await fs.promises.open(f, 'r');
      const { size } = await fh.stat();
      if (!(size > 0)) continue;
      if (max >= READ_MAX && size > left && session && !session._headPassed) session._headPassed = true;   // S1 (round 354): the head passed its read bound — held as a failed keep is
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
function readerWords(store, session, sid, { buffersDir = null, ringOnly = false, active = () => false } = {}) {
  if (keepsHead(store) && !sid && buffersDir && session && session.backendSessionId) return { ownRead: (parse) => require('./own-lines-store.js').readRuns(buffersDir, session.backend, session.backendSessionId, { active, parse }), ...(store.recordBeside ? { ownJoin: (...a) => require('../record-source.js').joinOf(store.recordBeside)(...a) } : {}) };   // row B-333c: a conversation that has no window: the lines kept as its windows went
  if (!keepsHead(store) || ringOnly === true || !session || !sid || session._historyLoaded === true) return {};
  return { wholeRead: () => wholeText(session, sid, { buffersDir }) };
}

/** THE LINES A WHOLE READ DOES NOT HAVE, BY THEIR NUMBERS (row B-333c; src/ring-read.js inOrder: `gaps` = [{ run, from, to }]), out of the wrapper's own files: its ring's, then what the ring let go. In that order, for a line leaves the one for
 *  the other, and read the other way round it could be in neither; no further than the last one asked for, and each file from the page that holds the first of them. The newest READ_MAX of them at most. A file that is not there holds none;
 *  ONE THAT CANNOT BE READ COSTS ITS OWN LINES AND NO OTHERS (a cold reader, 2026-12-29: a gap of one line took a history with it whose head and ring were read well). `why`, handed in, is told what kept a line away: `past` (it stands
 *  there, past what one read takes), `code` → a Map '<run>.<n>' → its record, and `past` on it: the names of the first */
async function missing(session, sid, gaps, { buffersDir, wanted = () => true, why = {} } = {}) {
  const out = new Map(), dir = buffersDir || DEFAULT_DIR;
  if (!dir || !gaps.length) return out;
  const one = gaps.every((g) => g.run === gaps[0].run) ? { run: gaps[0].run, n: Math.min(...gaps.map((g) => g.from)) } : null, owed = gaps.reduce((k, g) => k + g.to - g.from + 1, 0), past = new Set();
  const { buf } = await require('./wrapper-files.js').resolveWrapperFilesAsync(dir, sid, session && session.socketPath), over = overOf(buf);
  const asked = ({ run, n }) => gaps.some((g) => g.run === run && n >= g.from && n <= g.to);
  let left = READ_MAX;
  for (const file of [buf, over, `${over}.1`]) {
    if (out.size + past.size >= owed || !wanted()) break;
    const lines = [];
    try { await eachLine(file, sid, (line) => { const it = numberIn(line); if (it && asked(it)) lines.push([`${it.run}.${it.n}`, line]); }, { from: one, wanted }); } catch (e) { why.code = e.code; }
    let parsed = 0;
    for (let i = lines.length - 1; i >= 0; i--) {
      const [name, line] = lines[i];
      if (out.has(name)) continue;
      if (left <= 0) { past.add(name); continue; }
      left -= line.length; parsed += line.length;
      try { out.set(name, JSON.parse(line)); } catch { /* a part of a line: it stands whole behind it, or is lost */ }
      if (parsed > PAGE) { parsed = 0; await RING.turn(); }
    }
  }
  why.past = past.size;
  return Object.assign(out, { past });
}
/** WHERE IN A FILE OF NUMBERED LINES TO BEGIN, for those from `from` = { run, n } on: a page back from its end at a time, until the first line that ends there has a lower number (or is an older run's). In these files a stretch may stand twice, its last copy whole
 *  (src/said-journal.js createNumbers): what is behind that line has every one asked for. A line longer than the look says nothing, and the next page back is asked */
const LOOK = 64 * 1024;
async function beginOf(fh, size, from) {
  const buf = Buffer.alloc(Math.min(LOOK, size));
  for (let at = size - PAGE; at > 0; at -= PAGE) {
    const got = await readExact(fh, buf, 0, buf.length, at), nl = buf.subarray(0, got).indexOf(10), it = nl > 0 ? numberIn(buf.toString('utf8', 0, nl)) : null;
    if (it && (it.run !== from.run || it.n < from.n)) return at + nl + 1;
  }
  return 0;
}
/** the lines of a file, a page of it a turn (`from`: those of one run from a number on; whole lines before them may come too); no such file: none */
async function eachLine(file, sid, on, { from = null, wanted = () => true } = {}) {
  let fh = null;
  try {
    fh = await fs.promises.open(file, 'r');
    const { size } = await fh.stat(), buf = Buffer.alloc(Math.min(PAGE, Math.max(1, size))), dec = new StringDecoder('utf8');
    let carry = '';
    for (let at = from ? await beginOf(fh, size, from) : 0; at < size && wanted();) {
      const got = await readExact(fh, buf, 0, Math.min(buf.length, size - at), at);
      if (!got) break;
      at += got;
      const parts = (carry + dec.write(buf.subarray(0, got))).split('\n');
      carry = parts.pop();
      for (const line of parts) if (line) on(line);
      await RING.turn();
    }
    if (carry) on(carry);
  } catch (e) { if (!(e && e.code === 'ENOENT')) throw Object.assign(new Error('the lines an agent said could not be read'), { code: (e && e.code) || 'EHEADREAD' }); } finally { const h = fh; fh = null; await closeOnce(h, sid); }
}
const saidLost = new WeakSet();
/** …and those that did not come: the journal is told once, by the session's id, and why */
function lostSaid(session, sid, n, log = WARN, why = {}) {
  if (!session || saidLost.has(session)) return;
  saidLost.add(session);
  const past = Math.min(why.past || 0, n), gone = n - past, said = [gone > 0 && `${gone} line(s) its agent said ${why.code ? `could not be read (${why.code})` : 'are in none of its files'}`, past > 0 && `${past} older one(s) stand in its files, past what one opening reads`].filter(Boolean);
  try { log(`[journal-head] ${sid}: ${said.join('; ')}: that part of its history is missing`); } catch { }
}

/** THE WHOLE TEXT a whole reader parses (round 354 M1, M4, M5): the head's pages, the cuts held in memory after a failed keep, then the
 *  ring. The cut count is taken FIRST (round 371), then the head's chain and the writer's landing awaited (a landing that answers false fails
 *  the read: EHEADNOTLANDED), then the head's pages read — all of it BEFORE THE ONE RING LINE (src/ring-read.js inLine: one read at a time for
 *  the hub), so no disk is awaited inside it (主开发 r15075 (b)). In the line the count is compared, and IN THE SAME TURN the ring and the held
 *  cuts are taken, if no cut moved since the round began — else the round runs again, at most RING.TAIL_ROUNDS times; past them the read
 *  FAILS by name (never a short text). The ring is joined from AT (the restart seam, r14919): what the head already holds of it is not drawn
 *  twice.
 *  → { parts: [text…] (each whole lines, the head's pages then the held cuts), ring (the text of the ring to parse), snapshot (the ring as
 *  taken — the reader folds what the stream writes after it, M2) } */
async function wholeText(session, sid, { buffersDir } = {}) {
  lifeOf(session, sid, { buffersDir });   // r14919: a whole read before any trim is the life's first use — its identity, the chain's first step
  const log = (LIVES.get(headFileOf(buffersDir, sid)) || {}).log || WARN;   // the journal its life was begun with
  for (let round = 0; round < RING.TAIL_ROUNDS; round++) {
    // round 371 MUST 1: THE COUNT BEFORE THE AWAITS — read at the top of the round, before the chain and the landing: a cut the stream makes
    // in the gap before the ring line (it has left the ring and is not landed) moves it, and the round runs again (its awaits cover that cut)
    const cuts0 = (session && session._headCuts) || 0;
    // round 360 s1: the session's chain and the writer's landing awaited OUTSIDE the hub's one ring line (a slow data disk never holds
    // another conversation's ring read)
    try { if (session && session._headChain) await session._headChain; } catch { }
    // AT left open by the attach (its read of the head's end failed): asked again here; not read this time either — the read fails by that
    // code, as the head's own read does (the page asks again), and AT stays open: never the ring joined over an end not known
    if (session && session._headAt === undefined && headFileOf(buffersDir, sid)) {
      await identify(session, sid, headFileOf(buffersDir, sid), log);
    }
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
      const snapshot = RING.wholeLines(session && session.buffer), held = session ? (session._headHeld || []).concat(session._headPend || []) : [];
      // r14919: THE RING FROM AT — the chain awaited above applied every waiting cut but one that may not enter the head yet (r15132: behind a
      // hole of our own making — joined here, from memory), so AT counts from the ring's start (exact: no seam is asked, the trailing pages are
      // never searched), or from the held cuts' where the keep failed before it was used (主开发 r15103 (1)).
      // A ring whose identity is nought is joined whole. (A): at the life's first use the pages are compared with all of the stream up to AT.
      // Round 395 R3: from AT's PLACE in the ring's RAW text — what lies past it reaches the reader as the ring shows it (the hub's own
      // lines, a permission answer's echo)
      judgeAt(session, sid, pages, log);
      let at = (session && session._headAt) || 0; const past = [];
      for (const t of held) { if (at >= t.length) at -= t.length; else { past.push(t.slice(at)); at = 0; } }
      const why = {};
      return { parts: pages.concat(past), ring: snapshot.slice(rawPlaceOf(snapshot, at)), snapshot, whole: !(session && session._headPassed), more: (gaps, wanted) => missing(session, sid, gaps, { buffersDir, wanted, why }), lost: (n) => lostSaid(session, sid, n, log, why), unread: () => why.code || null };
    });
    if (got) return got;
  }
  throw Object.assign(new Error(`the kept head moved under each of ${RING.TAIL_ROUNDS} reads`), { code: 'EHEADMOVED' });
}

module.exports = { landed, streamOf, missing, RING_BOUND, headFileOf, recordLinesOf, rawPlaceOf, isRecordLine, keepsHead, ringReadable, onlyHere, keepCut, keepOf, forgetFile, endLife, headEnd, headEndSync, readHead, wholeText, readerWords, noteLife, noteHole, handAtStop, setIdentity, HEAD_ROTATE, READ_MAX, W_MAX, END_MAX, STOP_HAND_BUDGET_MS, QUEUE_MAX, WRAPPER_FILE, HOLES_MAX };
