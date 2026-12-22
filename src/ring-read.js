'use strict';
// B-54e3 (主开发 r14493, round 352): THE RING-ONLY READS' ONE PLACE. Every reader asked for a conversation's OUTPUT RING ALONE (stage B's
// hidden attach, C3's act) — codex's (src/codex-session-store.js) and the ACP reader's (src/acp-message-manager.js, antigravity's base) —
// reads through here:
//   - ONE LINE FOR THE WHOLE HUB: one ring read at a time, literally — the next begins only after the previous one ended and a turn of
//     the loop passed (a start's hidden attaches arrive together; two lines would run two readers' slices in one turn);
//   - THE TAIL: what the stream wrote while a read yielded is joined after it, found by ONE exact rule (tailSince); a ring cut past what
//     was read is read again whole. Each read and each join keeps its slices (the caller's parse and merge); the last check is made in
//     the turn the read answers, so nothing written between that check and the answer is missed.
// PURE but for the line's own promise (no file, no clock, no timer of its own).

/** a turn of the loop (setImmediate) — between two reads of the line, and where a caller wants one */
const turn = () => new Promise((res) => setImmediate(res));
let line = Promise.resolve();
/** run `job` (→ a promise) in THE ring line: after every job asked before it has ended, and a turn after that */
function inLine(job) {
  const p = line.then(turn).then(job);
  line = p.catch(() => { });
  return p;
}

/** the whole lines of a ring text (a part of a line at its end left out: it is still being written) */
const wholeLines = (text) => { const s = String(text || ''); return s.slice(0, s.lastIndexOf('\n') + 1); };

/** dtach's clear-screen burst: an attaching client is sent it in front of the next line (src/server/stdout/acp-events.js, its own copy) */
const DTACH_CLEAR_PREAMBLE = /^(?:\x1b\[H|\x1b\[[0-3]?J)+/;
/** A RING LINE AS THE LIVE PARSERS TAKE IT: the carriage returns, the surrounding space and that burst taken off. After a hub's start the ring
 *  is seeded, then the burst arrives glued to the next line — a reader that parses the ring's raw text without this loses that line (主开发
 *  r15075 (c)'s follow). PURE */
const lineOf = (raw) => raw.replace(/\r/g, '').trim().replace(DTACH_CLEAR_PREAMBLE, '').trim();

const MAX_CANDIDATES = 64;   // places checked byte for byte after a cut at the ring's head; past them the ring is read again whole
/** THE TAIL (主开发 r14491 (1), r14493 (3)): what the ring holds NOW past `seen` — the text a read already holds, read from this ring.
 *  THE EXACT BOUNDARY: the first place, going forward in `seen`, from which the rest of `seen` is a prefix of `now`. The ring only grows
 *  at its end and loses its head (at a whole line for an ACP ring, anywhere in a line for codex's), so that place is where the head was
 *  cut: no cut — one compare; a cut — the ring's first WHOLE line (after its first newline) found at a line start of `seen`, each such
 *  place in order checked byte for byte. Both wrappers stamp each line to the millisecond, so a twin line is rare — and a twin can
 *  never move the boundary past a record (the old rule, the LAST place of the snapshot's last line, could).
 *  → the tail ('' — nothing came) | null — the ring was cut past `seen` (or past the places checked): read it again whole */
function tailSince(seen, now) {
  const a = String(seen || ''), b = String(now || '');
  if (b.startsWith(a)) return b.slice(a.length);
  const q = b.indexOf('\n') + 1, e = q > 0 ? b.indexOf('\n', q) : -1;
  if (q <= 0 || e < 0) return null;
  const anchor = b.slice(q, e + 1);
  let checked = 0;
  for (let p = a.indexOf(anchor); p >= 0 && checked < MAX_CANDIDATES; p = a.indexOf(anchor, p + 1)) {
    if (p > 0 && a.charCodeAt(p - 1) !== 10) continue;
    const k = p - q;
    if (k < 0) continue;
    checked++;
    if (b.startsWith(a.slice(k))) return b.slice(a.length - k);
  }
  return null;
}

/** THE SEAM OF A KEPT HEAD (B-54e3 the kept head, 主开发 r14502): how much of `cut` (whole record lines) the end of `head` (the kept head's
 *  last lines, its position 0 a line start) already holds — the LONGEST suffix of the head that equals a prefix of the cut: the cut's first
 *  line found at a line start of the head, each such place in order checked byte for byte, at most MAX_CANDIDATES places. A restart seeds
 *  the ring from the wrapper's buffer, which can begin before the head's end; the first trim of a hub life leaves this much out.
 *  → the characters of `cut` the head already holds (0: none) */
function seamOverlap(head, cut) {
  const h = String(head || ''), c = String(cut || '');
  const e = c.indexOf('\n');
  if (!h || e < 0) return 0;
  const first = c.slice(0, e + 1);
  let checked = 0;
  for (let p = h.indexOf(first); p >= 0 && checked < MAX_CANDIDATES; p = h.indexOf(first, p + 1)) {
    if (p > 0 && h.charCodeAt(p - 1) !== 10) continue;
    checked++;
    const rest = h.length - p;
    if (rest <= c.length && c.startsWith(p === 0 ? h : h.slice(p))) return rest;
  }
  return 0;
}

const TAIL_ROUNDS = 8;   // joins (or whole re-reads) at most; a stream that writes faster than a join yields is read again at the next ask
/** ONE ring-only read, its tail joined: `ringOf()` → the ring text now; `read(text)` → (a promise of) the records of those whole lines,
 *  parsed (and merged) in slices; `join(out, text)` → out with a tail's whole lines added, in slices. Asked in the line by the caller. */
async function readWithTail(ringOf, read, join, { rounds = TAIL_ROUNDS } = {}) {
  let seen = wholeLines(ringOf()), out = await read(seen);
  for (let i = 0; i < rounds; i++) {
    const now = String(ringOf() || ''), tail = tailSince(seen, now);
    if (tail === '') return out;
    if (tail === null) { seen = wholeLines(now); out = await read(seen); continue; }   // cut past what was read: the ring again, in slices
    const t = wholeLines(tail);
    if (!t) return out;   // only a part of a line came: its whole line is fed live (into the rebuild's hold, which starts in this turn)
    out = await join(out, t);
    seen += t;
  }
  return out;
}

module.exports = { inLine, turn, tailSince, wholeLines, lineOf, readWithTail, seamOverlap, MAX_CANDIDATES, TAIL_ROUNDS };
