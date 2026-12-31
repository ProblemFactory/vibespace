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

/** dtach's clear-screen burst: an attaching client is sent it in front of the next line (src/server/stdout/acp-events.js, its own copy) — behind
 *  the word that ends the client before it (the cursor shown again, with no line end after it: B-54e3), where a bridge was attached again */
const DTACH_CLEAR_PREAMBLE = /^(?:\x1b\[H|\x1b\[[0-3]?J|\x1b\[\?25h)+/;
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

/** THE IDENTITY OF A KEPT HEAD's END (B-54e3 the restart seam, 主开发 r14919): where in `stream` (a hub life's record lines from its
 *  start — the cuts still waiting, then the ring's whole lines) the head's end `w` (the head's last WHOLE lines) ends: the FIRST place
 *  where w's last line ends at a line end of the stream, with w's bytes before it compared as far as both reach (a stream that starts
 *  inside w counts). Each such place in order is checked byte for byte; twins (lines stamped to the millisecond) take the FIRST place,
 *  so a repeated window can repeat records, never drop one. NEVER A MATCH IT DID NOT MAKE (r14919 (4)): a `w` that is not whole lines
 *  (no line end, or its end not one) answers 0, and a part of a line is never matched (a place counts only at a line start).
 *  BOUNDED (round 395 M2, as tailSince is): at most `max` places (MAX_CANDIDATES) are compared; past them AT is nought and `passed` says so.
 *  → { at, passed } — AT, the characters of `stream` the head already holds (0: none — the stream is wholly newer, w is not whole lines,
 *  or the places checked passed their bound) */
function atFind(stream, w, { max = MAX_CANDIDATES } = {}) {
  const s = String(stream || ''), h = String(w || '');
  if (!h.endsWith('\n')) return { at: 0, passed: false };
  const lastStart = h.lastIndexOf('\n', h.length - 2) + 1;
  const last = h.slice(lastStart);
  if (last.length < 2) return { at: 0, passed: false };   // an empty last line is no record
  const before = h.slice(0, lastStart);
  let checked = 0;
  for (let p = s.indexOf(last); p >= 0; p = s.indexOf(last, p + 1)) {
    if (p > 0 && s.charCodeAt(p - 1) !== 10) continue;   // a line start only
    if (checked >= max) return { at: 0, passed: true };
    checked++;
    const reach = Math.min(before.length, p);
    if (s.slice(p - reach, p) === before.slice(before.length - reach)) return { at: p + last.length, passed: false };
  }
  return { at: 0, passed: false };
}
/** → AT alone (atFind's) */
const atOf = (stream, w, opts) => atFind(stream, w, opts).at;

/** WHICH LINE OF ITS WRAPPER's RUN A RECORD IS (row B-333c; the form, for good: src/said-journal.js createNumbers) → { run, n } | null: an older wrapper's, the hub's own, no record. PURE */
const NUMBER = /^([a-z0-9]{8})\.([1-9]\d{0,14})$/;
const numberOf = (rec) => { const m = rec && typeof rec.n === 'string' ? NUMBER.exec(rec.n) : null; return m ? { run: m[1], n: Number(m[2]) } : null; };
/** A RUN's LINES, EACH ONCE AND NONE MISSING. A read joins the hub's kept head and its ring; a hub that was killed had lines in memory alone, one that attached again without a fence never heard some, and a head whose end was not
 *  found in the ring holds a stretch the ring has too. The numbers say all three: a line that came already goes, and what is missing is asked for (`more(gaps)` → a Map '<run>.<n>' → its record: the wrapper's own files, src/server/journal-head.js).
 *  WHERE IT IS LAID: right behind the line that has the number before it. What stands between that one and the next numbered line is the hub's own (a message as it was sent, an answer to a question), and a gap is seen, as a rule, at the
 *  agent's own record of the NEXT message: laid in front of that record, the end of the last answer stood under the new message. Only what is older by its time than the first line laid stays above it.
 *  A LINE THAT CAME BEHIND A HIGHER ONE and fills a gap seen before it (a head with a hole that has the missing stretch further down) is in hand: it is used where the files bring none.
 *  `whole` false: the read began inside the run (its bound), and nothing before its first line is missing: older ones stand there, and it says how many. `clock`: the read's own slices.
 *  WHERE LINES DID NOT COME A PERSON IS TOLD: `word(n, past, near)` → the record that says so, laid where they would stand, one for a stretch of them (null: none). `past`: they stand in a file, past what one read takes (`more(…).past`, their names);
 *  `near`: the record above that place, or the one below it → { records, lost } (`lost`: how many did not come) */
const timeOf = (r) => { const t = r && r.ts; return typeof t === 'number' ? t : Date.parse(t); };
async function inOrder(list, { more = null, whole = true, clock = null, word = null } = {}) {
  let out = null, behind = 0, lost = 0; const lastOf = new Map(), gaps = [], inHand = new Map(), turnDue = async () => { if (clock && clock.due()) await clock.turn(); };   // lastOf: run → its highest number met · behind: the place behind the last numbered line
  for (let i = 0; i < list.length; i++) {
    const it = numberOf(list[i]);
    if (it) {
      const last = lastOf.has(it.run) ? lastOf.get(it.run) : !lastOf.size && !whole ? it.n - 1 : 0, at = out ? out.length : i;
      if (it.n <= last) { if (!out) out = list.slice(0, i); if (gaps.length && !inHand.has(list[i].n)) inHand.set(list[i].n, list[i]); await turnDue(); continue; }
      if (it.n > last + 1) gaps.push({ run: it.run, from: last + 1, to: it.n - 1, behind, at });
      lastOf.set(it.run, it.n); behind = at + 1;
    }
    if (out) out.push(list[i]);
    await turnDue();
  }
  const has = out || list, first = whole || !word ? null : list.map(numberOf).find(Boolean);
  const above = first && first.n > 1 ? word(first.n - 1, true, list[0]) : null, topped = (rs) => (above ? [above, ...rs] : rs);   // (the read began inside the run: its first number says how many stand above it, in a file that one opening does not read so far)
  if (!gaps.length) return { records: topped(has), lost };
  const files = more ? await more(gaps) : new Map(), of = (g, n) => files.get(`${g.run}.${n}`) || inHand.get(`${g.run}.${n}`) || null, full = [];
  let from = 0, away = 0, past = false;   // away: the lines of one stretch that did not come
  const said = () => { const r = away && word ? word(away, past, full[full.length - 1] || has[from] || null) : null; away = 0; if (r) full.push(r); };
  const none = (g, n) => { const stands = !!(files.past && files.past.has(`${g.run}.${n}`)); if (away && stands !== past) said(); past = stands; away++; lost++; };
  for (const g of gaps) {
    for (; from < g.behind; from++) { full.push(has[from]); await turnDue(); }
    let n = g.from; while (n <= g.to && !of(g, n)) { none(g, n++); await turnDue(); }
    said();
    const began = n <= g.to ? timeOf(of(g, n)) : NaN;
    for (; from < g.at && timeOf(has[from]) < began; from++) full.push(has[from]);
    for (; n <= g.to; n++) { const r = of(g, n); if (r) { said(); full.push(r); } else none(g, n); await turnDue(); }
    said();
  }
  for (; from < has.length; from++) { full.push(has[from]); await turnDue(); }
  return { records: topped(full), lost };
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

module.exports = { numberOf, inOrder, inLine, turn, tailSince, wholeLines, lineOf, readWithTail, atOf, atFind, MAX_CANDIDATES, TAIL_ROUNDS };   // the restart seam (主开发 r14919): atOf replaced the kept head's suffix seam (seamOverlap) — one fact a life, never a guess at each trim; atFind bounded as tailSince (round 395 M2)
