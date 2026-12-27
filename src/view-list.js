'use strict';
// A VIEW HISTORY COUNTS ITS OWN READ, FROM ITS OWN FIRST BYTE (E8 unit 11, 主开发 r16307; lane lg-vault-file, row B-54e3). PURE: values in, values out; whoever makes a mark hands the hash (src/session-store.js).
// A page asks for a position. The list it was drawn from, the live conversation's list and the store's entry of the file may begin at three places, so a position means a
// card only in the list its window drew. HERE IS THAT LIST, as the hub keeps it beside the window's stamp: the byte it begins at, and everything in it that the file does not hold:
//   · `recs`   the messages never delivered that the reader put among the records at the attach: { j, rec }, j = the record's index in the joined list;
//   · `laid`   every card the hub itself put in, in the order it stands: { j, key, c }, laid right before the record `j` (j = the number of records: at the end), its block with it;
//   · `n`      the records the answers went through, those of the window of it that went farthest. Up to there the kept cards are laid, exactly so, and nothing else: a place that was once counted never moves, and a list
//              grows only at its end (BUT FOR ONE: a message of the person's that still waits, unanswered, at the list's end stands below what is written before its answer); from there on the cards are derived anew, and what they lay is kept with the answer that counted them;
//   · `state`  what the deliverables' derivation knew there (their rows, the helpers started and not yet ended), so it goes on from `n` and is never walked again;
//   · `rev`    one more each time cards were given to it between two answers (late, below) or a later window's attach took it on (goneOn): an answer under way begins anew;
//   · `flushAt` the ends at which a rewind's row stood last: its notice was drawn there, though the row of the next answer might have taken it back; or the first rows written after a rewind in
//              the terminal, not proven yet: they were counted, and its notice comes behind them;
//   · `end`    the place in the file the whole lines of the farthest answer went to, and a hash of the bytes before it: a line taken out above it (the CLI removes a message in place) moves them;
//   · `ends`   how far the file was read when an answer counted so many cards: [cards, place], ascending. A window may hold an older count than the list has (`heldBy`).
// THE MARK NAMES THE LIST, NOT ITS PLACE ALONE: a hash of the file's numbers, the byte and what stands there, and all of the above as the attach laid it. It is made ONCE, never
// again as the list grows: two windows have one mark only where their own attaches laid the same cards, so equal marks are one list. Behind the hash it carries the byte and the
// length of the head that was compared, in plain numbers: after a restart of the hub they find the place again, and the hash made again says whether it is the list (src/transcript-service.js).
const HEAD_BYTES = 4096;               // what is compared at the list's first byte
const PART_MAX = 64 * 1048576;         // from there to the file's end: past it the window draws itself anew (twice the store's own bound of a tail)

/** a list as an attach begins it: `start` = the window's stamp, `head` = { head, len } of the file there (codex.js jsonlHeadAt), `owed` = its browser cards were not in hand */
function viewList({ id, conv, cwd = '', start, size = 0, head, end = null, recs = [], hide = false, owed = false }) {
  return { id, conv, cwd, start: { ...start }, size, head: { head: head.head, len: head.len }, end, recs, hide, owed, n: 0, laid: [], state: null, flushAt: new Set(), firsts: null, mark: null, rev: 0, ends: [] };
}

/** the undelivered messages among `records`, by their index: those of `extras` (a Set of record objects) */
const recsOf = (records, extras) => (extras && extras.size ? records.flatMap((rec, j) => (extras.has(rec) ? [{ j, rec }] : [])) : []);
/** the file's records with the kept ones put back at their own indexes: one that stood at the end stands there still, what the file gained behind it. `other` = the second
 *  places among them (src/read-once.js): the list that is handed on goes without those, and an index is a place in that one */
function withRecs(records, recs, other = null) {
  if (!recs.length) return records;
  const out = [];
  let k = 0, n = 0;
  for (const r of records) {
    if (!(other && other.has(r))) { for (; k < recs.length && recs[k].j === n; n++) out.push(recs[k++].rec); n++; }
    out.push(r);
  }
  for (; k < recs.length; k++) out.push(recs[k].rec);
  return out;
}

/** WHAT ONE CONVERSION OF THE LIST IS HANDED (src/normalizers.js convertWithCards `view`): copies, so one that fails leaves the list as it was. It says back `out` */
const draft = (L) => ({ n: L.n, laid: L.laid.map((x) => ({ ...x })), state: L.state ? structuredClone(L.state) : null, flushAt: L.flushAt, owed: L.owed, out: null });
/** …and it ended well: the list is now what that conversion made, of a file read to `end`; `total` = the cards it counts */
function commit(L, { out, end = null, total = null }) {
  const at = (end || L.end || {}).at;
  if (Number.isFinite(total) && Number.isFinite(at)) noteEnd(L, total, at);
  if (end && !(L.end && L.end.at > end.at)) L.end = end;   // another window of the list may have read farther meanwhile
  L.n = out.n; L.laid = out.laid; L.state = out.state; L.firsts = L.owed ? out.firsts : null;
  if (out.flushEnd) L.flushAt.add(out.n);
  return L;
}

/** One count twice (what the file gained drew no card): the nearer place, for a window with that count may have been answered then. The newest ENDS_MAX are kept */
const ENDS_MAX = 256;
function noteEnd(L, total, at) {
  const k = L.ends.findIndex(([n]) => n >= total);
  if (k >= 0 && L.ends[k][0] === total) L.ends[k][1] = Math.min(L.ends[k][1], at); else L.ends.splice(k < 0 ? L.ends.length : k, 0, [total, at]);
  if (L.ends.length > ENDS_MAX) L.ends.shift();
}
/** THE LIST AS THE ASKING WINDOW HAS IT, for whoever asks how far it goes (row B-54e3: src/history-seam.js loadOf). It goes on in the hub at every ask, another window's or a search's too, and the window
 *  shows what it counted at its own last page: a record written again behind that stands in the list and not in the window. `count` = the cards the window says it holds: the newest answer
 *  that counted no more. Nothing said, or no list: the list itself. No such answer known (the hub was started again): null, and the window's load says how far it went, where it does */
function heldBy(L, count) {
  const n = count === undefined || count === '' ? NaN : Number(count);
  if (!L || !L.ends || !Number.isInteger(n) || n < 0) return L || null;   // no `ends`: a list that was let go (session-store GONE)
  const e = L.ends.filter(([total]) => total <= n).pop();
  return e ? { end: { at: e[1] } } : null;
}

const drawn = (rec) => JSON.stringify(rec, (k, v) => (k === 'data' && typeof v === 'string' ? v.length : v));   // one never delivered, by its own id and all it says; of a picture's bytes their length alone: they may be tens of megabytes, and this is asked on the hub's loop (row B-3a40; a message's pictures never change under its id, an edit replaces its words)
/** THE MARK. `hash` = a string → its sixteen characters of [A-Za-z0-9_-]. `salt`: two lists may be laid alike and then grow apart (a helper's file read late): the later one says a number of its own too. (The `false` was a word of every list; it stays, or a window open over an update would hold a mark no hub makes) */
function markOf(L, hash, salt = null) {
  const s = L.start;
  return `${hash(JSON.stringify([String(s.dev), String(s.ino), s.byte, s.runCut || null, L.head.head, L.id, false, L.recs.map(({ j, rec }) => [j, hash(drawn(rec))]), L.laid.map(({ j, key }) => [j, key]), !!L.owed, !!L.hide, salt]))}.${s.byte}.${L.head.len}`;
}
/** the place a mark carries, or null: a page hands it, so its form is the whole of what is believed of it */
function placeIn(mark) {
  const m = /^[\w-]{16}\.(0|[1-9]\d{0,14})\.(0|[1-9]\d{0,3})$/.exec(typeof mark === 'string' ? mark : '');
  return m && Number(m[2]) <= HEAD_BYTES ? { byte: Number(m[1]), len: Number(m[2]) } : null;
}
/** Is the file still the one the list was read from: where it begins, and where its count went to? `at` = jsonlHeadAt's answer for the list's byte, its head's length and `end`, the list's as it was when that
 *  was asked: a later window's attach may take the list on while the answer is awaited, and the bytes before another end are other bytes */
const stillThere = (L, at, end = L.end) => !!at && String(at.ino) === String(L.start.ino) && String(at.dev) === String(L.start.dev) && at.size >= L.size && at.line === true && at.len === L.head.len && at.head === L.head.head && (!end || at.end === end.hash);

/** A list kept under this very mark, and one just laid by another attach of a file read as far or farther: are they one? Not where one has a card the other has not, or a rewind's notice
 *  drawn at an end only one of the two had (the kept one grew since its attach); nor where the kept one went farther (the file is shorter now). Where the new one went farther, or to another
 *  place, only if the file still holds before the kept one's end what stood there (`still`: asked, session-store keptListOf); and two that still wait for the browser's cards only where
 *  both end at one record: the cards take their places from there */
function oneList(kept, made, still = false) {
  const cards = (L) => L.laid.map((x) => [x.j, x.key]), ends = (L) => [...L.flushAt].sort((a, b) => a - b), same = (f) => JSON.stringify(f(kept)) === JSON.stringify(f(made));
  if (kept.n > made.n || !same(cards) || !same(ends) || (!!made.owed && kept.n !== made.n)) return false;
  return still || (kept.n === made.n && (!kept.end || !made.end || same((L) => [L.end.at, L.end.len, L.end.hash])));
}
/** …and they are: the window just drawn counted to the end of its own read, so the kept list has gone that far too, before anybody asks it. Else what lies between would be derived at the next ask,
 *  with a helper's file read since, and a card laid inside what that window had counted. The cards are the same at the same places, as the later window saw them (a file written again) */
function goneOn(kept, made) {
  if (made.n > kept.n) { kept.n = made.n; kept.laid = made.laid; kept.state = made.state; kept.rev++; }
  if (made.end) kept.end = made.end;
  for (const [total, at] of made.ends) noteEnd(kept, total, at);
  return kept;
}

/** THE BROWSER's CARDS THAT CAME LATE (src/ws-handler.js lateCardsTo), each { key, c, next }: `next` = the id of the card it was put in front of in the window (null: at the end), drawn from
 *  a list of `n` records. They take the same place here, in the step that sent them → false: that place cannot be told (between two cards of one record; the list went on meanwhile): the list is let go.
 *  Every answer's count goes up by them (`ends`): a window that has them says one more each, and must not be taken for one that was answered farther on */
function late(L, cards, n) {
  const before = L.laid.length;
  for (const { key, c, next } of cards) {
    if (L.laid.some((x) => x.key === key)) continue;   // another window of this very list was sent it before
    if (next === null) { if (L.n !== n) return false; L.laid.push({ j: L.n, key, c }); continue; }
    const at = L.laid.findIndex((x) => x.key === next), j = at < 0 ? (L.firsts ? L.firsts.get(next) : undefined) : L.laid[at].j;
    if (j === undefined) return false;
    const slot = at >= 0 ? at : L.laid.findIndex((x) => x.j > j);
    L.laid.splice(slot < 0 ? L.laid.length : slot, 0, { j, key, c });
  }
  for (const e of L.ends) e[0] += L.laid.length - before;
  L.owed = false; L.firsts = null; L.rev++;
  return true;
}

module.exports = {
  HEAD_BYTES,
  PART_MAX,
  viewList,
  recsOf,
  withRecs,
  draft,
  commit,
  markOf,
  placeIn,
  stillThere,
  oneList,
  goneOn,
  heldBy,
  late,
};
