'use strict';
// A RECORD IS READ ONCE (E8, the unit behind «two places of the file are two cards»; 主开发 r16296 / r16307; row B-54e3). PURE: imports only
// the seam's rules of a record's calls and answers, and of a card named by its line (src/history-seam.js).
// A program that goes on with a conversation (seen behind a compaction) writes a stretch of the file a second time, record ids and all, so one
// record stands on several lines of its file. A reader that shows each line shows a person the same words twice. HERE IS THE ONE RULE:
//   · ITS ONE PLACE is the least line at or past the line the window's list begins at, where it stands there; else its first line (`placeOf`).
//     So a list never waits for anything it does not hold: it shows what it has, each record once.
//   · A RECORD THAT ANSWERS A CALL GOES WITH THE CALL: its one place is at or past the line its call is read at. A list may begin right behind a call; it
//     shows that call at its second place, and an answer read at the list's first line would leave it open for good.
//   · TWO LINES ARE ONE RECORD (`sameRecord`) where each has the id at its own top level, ids and types are equal and, for a person's or the
//     assistant's words, the message's content is. The parent, the usage block, the envelope and an attachment's body are not compared: between
//     the two places of real records they were seen to differ. Not equal: two records, both shown.
//   · A ROW WITH NO ID is never judged by where it stands: it goes with a stretch only where it is written as a row with no id behind the record's
//     one place is, before the next record with an id; so one new inside the copy is shown, unless it is written exactly as one there.
//   · A LINE PAST LONG_LINE (the bytes of its strings) is judged by nobody (the folds of the whole file do not parse it, src/transcript-folds.js): shown
//     wherever it stands.
// WHAT THE LIST LOSES WITH A PASSED PLACE IT IS TOLD (`listFacts`): an answer's words are closed by what follows them, and that may be what was passed over;
// and a list that begins inside a stretch, or between its two places, holds the part from above its begin behind what was written later (a rewind asks for the order
// things were said in). Which they are is told by more than their times (`fromAbove`).
// WHAT READS THE RECORDS FOR FACTS KEEPS BOTH PLACES, and takes the NEWEST BY THE RECORD's OWN TIME, never by its line: a second place carries its
// first time, so right behind a stretch the last line is not the newest word (`newestBy`, `inOwnTime`). ONLY WHERE SOMETHING WAS WRITTEN AGAIN: a record
// stands in the list twice, or one is older than the list's first (it is taken to have come from above it). Else the line decides: a machine's clock may be set back.
const { toolUseIdsOf, toolResultIdsOf, placeId } = require('./history-seam.js');

const LONG_LINE = 8 * 1048576;

/** a record's own id: at its top level, a string (a nested one is another record's) */
const idOf = (rec) => (rec && typeof rec === 'object' && typeof rec.uuid === 'string' && rec.uuid ? rec.uuid : null);

/** The one of a record's places (ascending) that is read by a list that begins at `begin`: the least at or past it, else the first */
function placeOf(places, begin = 0) {
  for (const p of places) if (p >= begin) return p;
  return places[0];
}

/** Two parsed values, equal (stops at the first difference; no recursion: what a tool answers may nest as deep as it likes) */
function equal(a, b) {
  const todo = [[a, b]];
  while (todo.length) {
    const [x, y] = todo.pop();
    if (x === y) continue;
    if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Array.isArray(x) !== Array.isArray(y)) return false;
    const keys = Object.keys(x);
    if (keys.length !== Object.keys(y).length) return false;
    for (const k of keys) { if (!Object.prototype.hasOwnProperty.call(y, k)) return false; todo.push([x[k], y[k]]); }
  }
  return true;
}
/** Are these two lines' records one record? */
function sameRecord(a, b) {
  if (!idOf(a) || idOf(a) !== idOf(b) || a.type !== b.type) return false;
  if (a.type !== 'user' && a.type !== 'assistant') return true;
  return equal(a.message && a.message.content, b.message && b.message.content);
}
/** Two rows with no id, written alike (the order of their fields with them) */
const sameRow = (a, b) => { try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; } };

// ── THE FACT OF A FILE: which of its lines are a second place (made by src/transcript-folds.js repeats; row B-54e3). It serves the walks ABOVE the loaded list: the list knows its own ──
/** [a later line, its record's first line, …] by the later one → the same as runs [later, first, how many so in a row, …]: a stretch is one run where nothing in it is parted */
function runsOf(pairs) {
  const out = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const n = out.length;
    if (n && pairs[i] === out[n - 3] + out[n - 1] && pairs[i + 1] === out[n - 2] + out[n - 1]) out[n - 1]++; else out.push(pairs[i], pairs[i + 1], 1);
  }
  return out;
}
/** the first line of the record that stands at `line`: the line itself where it is told of no other */
function firstOf(runs, line) {
  let lo = 0, hi = runs.length / 3;
  while (lo < hi) { const m = (lo + hi) >>> 1; if (runs[3 * m] <= line) lo = m + 1; else hi = m; }
  const k = 3 * (lo - 1);
  return k >= 0 && line < runs[k] + runs[k + 2] ? runs[k + 1] + line - runs[k] : line;
}
/** THE ONE PLACE OF A LINE's RECORD (`placeOf`) for a window whose list was loaded from the lines [begin, end) and begins at the line `now` since (it let its head go: a floor) → { at(line): that place · own(line): is it this very line · above(line): does
 *  it lie above the list · stands(line, from): is its record written, in what the load read, at the line `from` or farther down · first(line): is this its record's first line, whatever the list holds · told(line): was that line judged, or written since (`to`: the line the runs were told to), and so taken for a first one }. With no list: every
 *  record at its first line, all of them `above`.
 *  THE END COUNTS TOO: a stretch written after the load stands past it, and that list does not hold it: a page above would leave out what no list shows. SO DOES WHAT IT LET GO: the load gave each record its
 *  one place in the list, and one whose place was let go is held no more, though it be written again below: that place was never drawn. It has its first line */
function placesFor(runs, { begin = Infinity, end = Infinity, now = begin, to = Infinity } = {}) {
  const held = new Map();   // a first line above the list → the least line of the list its record stands at
  for (let k = 0; k < runs.length && runs[k] < end; k += 3) for (let i = Math.max(0, begin - runs[k]); i < runs[k + 2] && runs[k] + i < end; i++) { const f = runs[k + 1] + i; if (f < begin && !held.has(f)) held.set(f, runs[k] + i); }
  if (now > begin) for (const [f, line] of held) if (line < now) held.delete(f);
  const at = (line) => { const f = firstOf(runs, line); return held.get(f) ?? f; };
  const stands = (line, from) => { const f = firstOf(runs, line), within = (l) => l >= from && l < end; if (within(f)) return true; for (let k = 0; k < runs.length && runs[k] < end; k += 3) if (f >= runs[k + 1] && f < runs[k + 1] + runs[k + 2] && within(runs[k] + f - runs[k + 1])) return true; return false; };
  return { at, own: (line) => at(line) === line, above: (line) => at(line) < now, stands, first: (line) => firstOf(runs, line) === line, told: (line) => line < to };
}

/** THE LINES A PAGE READS: `count` of them up from the line `at` (`down`: down from it, no further than `end`), a stretch of second places on that way passed over first, so a page is not
 *  made of what it leaves out. NEVER ITS EDGE: the EDGE lines of a stretch before a line that is its record's place are read, for such a record may answer a call made in the
 *  stretch (callsKept); upward, a page that ends no more than EDGE lines above such a line is read whole. A stretch past SKIP_MAX is read like any other: the page says how far it came, and the next goes on there. An empty answer: nothing is left that way */
const SKIP_MAX = 20000, EDGE = 64, FAR = 2048;
function pageLines({ own }, at, count, { down = false, end = Infinity } = {}) {
  /** the first of the lines from `l` on (`step`: which way, no further than `n` of them or `stop`) that is its record's place */
  const over = (l, step, n, stop) => { while (n-- > 0 && l !== stop && !own(step < 0 ? l - 1 : l)) l += step; return l; };
  if (down) { const x = over(at, 1, SKIP_MAX, end), from = x === end ? end : Math.max(at, x - EDGE); return { from, to: Math.min(end, from + count) }; }
  const to = over(at, 1, EDGE, Infinity) - at < EDGE ? at : over(at, -1, SKIP_MAX, 0);
  return { from: Math.max(0, to - count), to };
}
/** THE CALLS OF A PAGE WHOSE CARD STAYS THOUGH THEIR RECORD HAS ITS PLACE ELSEWHERE, by their ids: the list holds the call, and its answer has its place above the list, on this page. The list then
 *  has the call alone, so it is shown at both places: never a word less. A call whose place is above the list goes: it is drawn there with its answer, wherever in the file that is
 *  (src/transcript-service.js slabResults). AN ANSWER IS READ BEHIND ITS CALL (otherPlaces): of one that the load read there too the list has the answer with the call, though it let the answer's first place go */
function callsKept(records, { at, own, above, stands }) {
  const kept = new Set(), made = new Map();   // a call of the list's → its line there
  for (const rec of records) {
    const line = rec.__line;
    if (!own(line)) { if (!above(line)) for (const id of toolUseIdsOf(rec)) made.set(id, at(line)); } else if (above(line)) for (const id of toolResultIdsOf(rec)) if (made.has(id) && !stands(line, made.get(id))) kept.add(id);
  }
  return kept;
}
/** A PAGE's OWN RECORDS READ APART. One conversion of every line of a page lets a record go into a card another one began: words into the last answer's card, pictures into the last card of
 *  pictures, a message sent in the middle of a turn into none, where a card with the same words stands close by. Where one of the two has its place elsewhere, what is shown here would be lost
 *  with a card that goes, or be written over by one that is shown at another place. So the page's own records are converted once more by themselves, and compared: `all` = the cards of every
 *  line, `alone` = those of its own records → { words: what a card of the page says by its own records, where the two differ; extra: the cards that stand only there }, each by its place
 *  (`slots`: its line, its kind, the how-manieth of them). A call goes by `callsKept`, and a rewind's notice by the whole page: what was taken back is told by the cards it was said behind */
const slots = (cards, { own }) => {
  const seen = new Map(), out = new Map();
  for (const c of cards) {
    if (!c || !Number.isFinite(c.srcLine) || !own(c.srcLine) || c.role === 'tool' || c.noticeKind === 'rewound') continue;
    const kind = `${c.srcLine} ${c.role} ${c.noticeKind || ''} ${c.imageAttachment ? 'pictures' : (Array.isArray(c.content) && c.content[0] && c.content[0].type) || ''}`, n = seen.get(kind) || 0;
    seen.set(kind, n + 1); out.set(`${kind} ${n}`, c);
  }
  return out;
};
function readApart(all, alone, once) {
  const had = slots(all, once), words = new Map(), extra = new Map();
  for (const [at, c] of slots(alone, once)) { const one = had.get(at); if (!one) extra.set(at, c); else if (!equal(one.content, c.content) || !equal(one.meta, c.meta)) words.set(at, c); }
  return { words, extra };
}
/** Do the lines read about a page say of its own answers what the page says (`cards`: the whole file's conversion drew it, `near`: those lines alone)? An answer's card stands open until something is
 *  drawn behind it, over any number of lines that draw nothing: what is written there goes into it. Not the same: read farther down */
function sameWords(cards, near, once) {
  const read = slots(near, once);
  for (const [at, c] of slots(cards, once)) if (c.role === 'assistant' && read.has(at) && !equal(read.get(at).content, c.content)) return false;
  return true;
}
/** Do those lines draw a message, or words, on one of the page's own lines where the page has none? Then the whole file's conversion wrote what stands there into a card farther up: a message sent in the
 *  middle of a turn is no card where one of the twelve cards before it has its words, and an answer's words go into the last answer's card, both over any number of lines that draw nothing. Only beside
 *  that card is it seen whether it has its place elsewhere: the lines above are read on */
function intoAbove(cards, near, once, { fromLine, toLine }) {
  const had = slots(cards, once);
  for (const [at, c] of slots(near, once)) if ((c.role === 'user' || c.role === 'assistant') && c.srcLine >= fromLine && c.srcLine < toLine && !had.has(at)) return true;
  return false;
}
/** WHERE THE LINES READ DO NOT REACH the card the whole file's conversion wrote into (FAR lines, or their bound in bytes), nobody knows here whether that card stands anywhere: a message or words that
 *  they draw on a line of the page where the page has none come in, and the page's last card, an answer that says other words than they do, has its own beside it. Such a one may stand twice. `apart` = readApart's, of the same lines → its `extra` with them */
function acrossEdges(cards, near, once, { fromLine, toLine }, { words = new Map(), extra = new Map() } = {}) {
  const had = slots(cards, once), out = new Map(extra), last = cards[cards.length - 1];   // last: what is written below the page goes into a card nothing was drawn behind
  for (const [at, c] of slots(near, once)) {
    if ((c.role !== 'user' && c.role !== 'assistant') || !(c.srcLine >= fromLine && c.srcLine < toLine)) continue;
    if (!had.has(at)) { if (!out.has(at)) out.set(at, words.get(at) || c); } else if (c.role === 'assistant' && had.get(at) === last && !words.has(at) && !equal(had.get(at).content, c.content)) out.set(`${at} own`, c);
  }
  return out;
}
/** …and THE PAGE'S LAST CARD WHERE IT HAS ITS PLACE ELSEWHERE, an answer that says other words than those lines: they were written into it from farther down than was read, and the page they stand on
 *  leaves them to the card they went on with. It stays, for nobody knows here whether that one says them. → its id, or null. NAMED (kb-file-structure): where no second place stands within FAR lines a page is
 *  not read about, and neither rule is asked */
function stays(cards, near, once) {
  const last = cards[cards.length - 1]; if (!last || last.role !== 'assistant' || once.own(last.srcLine)) return null;
  const read = near.filter((c) => c.role === 'assistant' && c.srcLine === last.srcLine).pop();
  return read && equal(read.content, last.content) ? null : last.id;
}
/** A PAGE's CARDS, EACH RECORD AT ITS ONE PLACE. `cards` = those of its every line, as the file's own rows left them; `calls` = callsKept, `words` / `extra` = readApart, `kept` = stays. A card goes by ITS line.
 *  One that stands only by the page's own records comes in at its line's place, is taken back with the card before it, and is named by its line, so it meets no other card's name on another
 *  page; from the line `held` on (the asking list's own part) it keeps its record's name, by which the page tells what it holds already */
function onePlace(cards, once, { calls, words = new Map(), extra = new Map(), kept = null, held = Infinity } = {}) {
  const list = cards.slice(), at = new Map([...slots(cards, once)].map(([k, c]) => [c, k])), taken = new Set(at.values()), names = new Set(cards.map((c) => c && c.id));
  for (const [k, c] of extra) {
    if (taken.has(k)) continue;
    let i = list.findIndex((x) => x && Number.isFinite(x.srcLine) && x.srcLine > c.srcLine); if (i < 0) i = list.length;
    const before = list[i - 1] || null;
    list.splice(i, 0, { ...c, id: c.srcLine < held || names.has(c.id) ? placeId(c.id, c.srcLine) : c.id, ...(before && Number.isFinite(before.turnIndex) ? { turnIndex: before.turnIndex } : {}), ...(before && before.rewound === 'rollback' ? { rewound: 'rollback' } : {}) });
  }
  return list.flatMap((c) => {
    if (!c || !Number.isFinite(c.srcLine)) return [c];
    if (!once.own(c.srcLine)) return c.role === 'tool' ? (calls.has(c.toolCallId) ? [c] : []) : kept !== null && c.id === kept ? [{ ...c, id: placeId(c.id, c.srcLine) }] : [];
    const said = words.get(at.get(c)); return [said ? { ...c, content: said.content, meta: said.meta } : c];
  });
}

/** a record's calls, into `at`: a call's id → the lines it is made at, ascending */
function noteCalls(at, rec, i) {
  if (rec && rec.type === 'assistant') for (const id of toolUseIdsOf(rec)) { const v = at.get(id); if (v) v.push(i); else at.set(id, [i]); }
}
/** THE OTHER PLACES of `records` for a list that begins at the index `begin`: a Set of the records it passes over (none: null). `repeated` = the
 *  places (ascending indexes into `records`) of each id that stands there more than once; `longAt(i)` = is that line past the bound.
 *  A caller that asks again and again brings what it keeps: `same`, `row` = the two compares, `callsAt(id)` = the lines a call is made at */
function otherPlaces(records, repeated, { begin = 0, longAt = () => false, same = sameRecord, row = sameRow, callsAt = null } = {}) {
  const out = new Set(), answers = [];
  /** one record's places, those from the line `from` on asked first: the first asked is where it is read */
  const read = (places, from) => {
    const kept = [], here = places.filter((p) => p >= begin);
    for (const p of [...here.filter((x) => x >= from), ...here.filter((x) => x < from)]) {
      if (longAt(p)) continue;
      const one = kept.find((q) => same(records[q], records[p]));
      if (one === undefined) { kept.push(p); continue; }
      out.add(records[p]);
      const behind = rowsBehind(records, one);
      if (behind.length) for (const r of rowsBehind(records, p)) if (behind.some((x) => row(x, r))) out.add(r);
    }
  };
  for (const places of repeated) { if (toolResultIdsOf(records[places[0]]).length) answers.push(places); else read(places, begin); }
  if (answers.length) {
    let lines = callsAt;   // of every record's calls: a call may stand here once, at its second place (the first lies above the list)
    if (!lines) { const at = new Map(); records.forEach((r, i) => noteCalls(at, r, i)); lines = (id) => at.get(id) || []; }
    const readAt = (id) => lines(id).find((i) => i >= begin && !out.has(records[i])) || 0;
    for (const places of answers) read(places, Math.max(begin, ...toolResultIdsOf(records[places[0]]).map(readAt)));
  }
  return out.size ? out : null;
}
/** the rows with no id between the record at `i` and the next record with one */
function rowsBehind(records, i) {
  let j = i + 1;
  while (j < records.length && !idOf(records[j])) j++;
  return records.slice(i + 1, j);
}

/** Is this record's line past the bound, by its strings alone (their bytes; it stops once over)? Asked where the file's offsets leave it open: between
 *  two records lines may stand that no reader keeps (a helper's), so what lies between two starts is not one line's length */
function isLong(rec) {
  let bytes = 0;
  const todo = [rec];
  while (todo.length && bytes <= LONG_LINE) {
    const v = todo.pop();
    if (typeof v === 'string') bytes += Buffer.byteLength(v);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) todo.push(v[k]);
  }
  return bytes > LONG_LINE;
}

const timeOf = (rec) => (rec && typeof rec.timestamp === 'string' ? rec.timestamp : null);

/** WHAT A LIST THAT PASSES PLACES OVER SAYS OF ITSELF, on the array it hands on (`kept` = `records` less `other`) and nowhere else: a page of it, or a copy, says nothing.
 *  `shut` = the card before the newest of them (src/message-manager.js _passedOver) · `behind` = a record → what was passed over right before it: { tip: the last of those records, turn: the last of them that is a part of a turn }, by their ids, and `rows`: those records; `end` = the
 *  same of what was passed over behind the last record (nothing: null) · `again` = the ids of those passed over behind the last compaction: the program holds them there (src/rewind-cut.js heldBehind) · `above` = the ids of those said before the list's first one (`fromAbove`; none: null).
 *  `whole` = the list begins at the file's first byte: nothing lies above it, whatever a clock that was set back says · `apart` = the first answer of each row that the
 *  output ring alone has, laid behind a record of the file (src/session-store.js): it is another message than the answer above it, which is closed, or its words would be written over */
const FACTS = Symbol('read-once');
function listFacts(records, other, { whole = false, apart = null } = {}) {
  const kept = [], behind = new Map();
  let gap = null, again = [];
  for (const r of records) {
    const id = idOf(r);
    if (ofCompaction(r) && r.type === 'system' && !other.has(r)) again = [];   // (not at its second place: whom it left behind is asked of the one that is read)
    if (other.has(r)) {
      if (!id) continue;   // a row with no id goes with the record it stands behind
      again.push(id);
      gap = gap || { tip: null, turn: null, rows: [] };
      gap.tip = id; gap.rows.push(r);
      if (r.type === 'user' || r.type === 'assistant') gap.turn = id;
      continue;
    }
    kept.push(r);
    if (gap) { behind.set(r, gap); gap = null; }
  }
  Object.defineProperty(kept, FACTS, { value: { shut: null, behind, end: gap, again, above: whole ? null : fromAbove(records, other), apart } });
  return kept;
}
/** a compaction's own two lines: its boundary, and the summary the program goes on with */
const ofCompaction = (r) => !!r && ((r.type === 'system' && r.subtype === 'compact_boundary') || (r.type === 'user' && r.isCompactSummary === true));
/** THOSE SAID ABOVE THE LIST THAT STAND IN IT, their ids: the list begins inside a stretch, or between its two places, and what was said before its first record stands
 *  behind what was written later. Older than that first one by their own times, AND by more than a time (主开发 r16544: at a list's begin a few records may stand a little out
 *  of theirs, and a machine's clock may be set back). Either tells it: a compaction, the one writer of a stretch that was seen, stands before them (one that is itself older
 *  than the list's first tells of the clock alone), and no message said later than it stands between, for all it writes again was said before it; or they stand in one row with the second place of a
 *  record that is read further up, here, and one of them has no place below */
function fromAbove(records, other) {
  const passed = new Set([...other].map(idOf)), one = new Map(), older = [], rows = new Set();   // one: a passed record's id → its one place
  let first = null, shorter = null, row = 0, last = -1;   // shorter: the time of the compaction whose stretch may still go on
  // row: older ones with none that is not between them, nor a compaction; last: the last of the row that has no place below
  records.forEach((r, i) => {
    const id = idOf(r), t = timeOf(r);
    if (other.has(r)) { if (id && last >= one.get(id)) rows.add(row); return; }
    if (passed.has(id) && !one.has(id)) one.set(id, i);
    if (!t) return;
    if (first === null) first = t;
    if (t >= first || ofCompaction(r)) {
      row++; last = -1;
      if (ofCompaction(r)) { if (t >= first) shorter = t; } else if (shorter && t > shorter && (r.type === 'user' || r.type === 'assistant')) shorter = null;
      return;
    }
    if (!id) return;
    older.push({ id, row, shorter: !!shorter });
    if (!passed.has(id)) last = i;
  });
  const out = new Set(older.filter((o) => o.shorter || rows.has(o.row)).map((o) => o.id));
  return out.size ? out : null;
}
const factsOf = (records) => (Array.isArray(records) && records[FACTS]) || null;

/** THE CLOCK OF A LIST, record by record: `at(rec)` = its own time; one that says none (the output ring's, not written yet) has the greatest said before
 *  it: it is newer than all of them. `above` = one was older than the first that says a time: it is taken to have come from above the list */
function clock() {
  let first = '', top = '';
  return {
    above: false,
    at(rec) {
      const x = timeOf(rec);
      if (!x) return top;
      if (!first) first = x; else if (x < first) this.above = true;
      if (x > top) top = x;
      return x;
    },
  };
}

/** THE NEWEST OF EACH KIND: `kinds` = { name: does this record count } → `at` = { name: its index, -1: none } by its own time (equal times by the line, the
 *  later one), `last` = the same by its line; which of the two holds is newestBy's word. Through the whole list (no record says that none behind it is
 *  newer), a portion at a time: `look(n)` → true once none is left.
 *  `mayBe(name, i)` = may record i be the newest once records left the front of this list and others came behind it, whatever they say: no later one of its kind is as
 *  new. One that says no time is newer than all before it, and what will stand before this list is not known: only a later one that says none is as new. At least the last one of a kind; more where the times fall */
const UNSAID = '\uffff';   // above every time a record says
function newestWalk(records, kinds, { end = records.length } = {}) {
  const names = Object.keys(kinds), of = (v) => Object.fromEntries(names.map((n) => [n, v()])), at = of(() => -1), last = of(() => -1), best = of(() => ''), held = of(() => []), time = clock();
  let i = 0;
  return {
    at, last, time,
    mayBe: (name, k) => held[name].some((h) => h.i === k),
    look(count = Infinity) {
      for (let k = 0; k < count && i < end; k++, i++) {
        const rec = records[i], t = time.at(rec), own = timeOf(rec) || UNSAID;
        for (const n of names) {
          if (!kinds[n](rec)) continue;
          last[n] = i;
          if (t >= best[n]) { at[n] = i; best[n] = t; }
          const h = held[n]; while (h.length && h[h.length - 1].own <= own) h.pop(); h.push({ i, own });
        }
      }
      return i >= end;
    },
  };
}
/** `again` = a record stands in this list's file twice (the caller's index knows) */
function newestBy(records, kinds, { again = false } = {}) {
  const w = newestWalk(records, kinds);
  w.look();
  return again || w.time.above ? w.at : w.last;
}

/** The records in the order of their own times (equal times by the line) where something was written again; the same list where nothing was */
function inOwnTime(records, { again = false } = {}) {
  const time = clock(), at = records.map((r) => time.at(r));
  if (!(again || time.above) || !at.some((t, i) => i > 0 && t < at[i - 1])) return records;
  return records.map((r, i) => i).sort((a, b) => (at[a] < at[b] ? -1 : at[a] > at[b] ? 1 : a - b)).map((i) => records[i]);
}

module.exports = { runsOf, firstOf, placesFor, pageLines, callsKept, readApart, sameWords, intoAbove, acrossEdges, stays, onePlace, SKIP_MAX, EDGE, FAR, LONG_LINE, placeOf, sameRecord, sameRow, noteCalls, otherPlaces, isLong, listFacts, factsOf, newestWalk, newestBy, inOwnTime };
