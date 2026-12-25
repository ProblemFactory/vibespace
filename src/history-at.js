'use strict';
/**
 * history-at.js — E7 STEP ONE «ONE POSITION ON THE WIRE» (memo 3 §E7; 主开发 r9141 / r9254; lane bl-chat-a). PURE: no require, no I/O.
 *
 * A page that says the caps word HISTORY_AT never pages OLDER by an index into the hub's card list: its first older page names the
 * window's first card BY ID (the record uuid a claude card carries) and every later one BY FILE LINE (the line the hub answered), on
 * the one gap route, for EVERY conversation; the hub answers E4's RANGE CARDS (the whole conversion's cards, ids equal to a full load's).
 *  · ONE ROLLBACK (r9141 (4)): the road is open only while three facts hold — the setting history.rangeCards (E4's), a harness whose
 *    cards carry their record's uuid (CARD_UUID: claude's alone today; codex, the ACP harnesses and antigravity keep the index road,
 *    never a guessed line — r9141 (5)), a transcript on this machine (a paired machine's keeps the index road). The hub says it on
 *    EVERY attach answer (`historyAt`) and the route checks the same facts on every ask (refused by name: `history-at-off`).
 *  · THE ANCHOR (r9141 (6)): the FIRST card of the window, from its top, that carries a uuid. Two kinds carry NONE: a hub-made card
 *    (`uuid: null` by construction) and a TOOL card (minted by its call's id, message-manager.js) — record-made, so its record's line
 *    lies at or before the next card's that carries one, and the range up to and INCLUDING the anchor's line holds it; never the stdout
 *    PLACEHOLDER uuid a live card wears until its record lands (…-000000000001).
 *  · AN ID THE HUB CANNOT PLACE (r9141 (7)): the id column answers no line (the file rewritten or compacted meanwhile), two or more
 *    (found twice), or only a line it could not judge — said by name (`anchor-unplaced`, its cause), and that ONE ask goes by index.
 */
const HISTORY_AT = 'history-at';
/** THE SECOND WORD (E8 cut (ii), unit 11; 主开发 r16307): the page reads that the hub's list may begin at a FLOOR, a card past the conversation's first
 *  (src/server/history-floor.js). Said by every page since unit 12 (src/lib/ws.js ATTACH_CAPS; what a page that says it has to have: scripts/test-chat-floor-word.mjs). A page of a release before does not say
 *  it, and the conversation it opens is marked. A hole in what this word promises, found once it shipped, is cured by a NEW word, never under this one */
const HISTORY_FLOOR = 'history-floor';
const UUID_SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;   // transcript-folds.js's own shape
const isPlaceholder = (u) => /-0{11,}1?$/.test(String(u || ''));   // the stdout placeholder (message-manager.js keyOf excludes it too)

/** THE ONE READING of the setting history.rangeCards for this road — the SAME as the route's own E4 `rangeOn` (src/routes/sessions.js;
 *  test-history-at holds the two equal): unset = the schema's default, OFF in the release .436 (主开发 r9345) — a person turns it on.
 *  → boolean */
const rangeCardsOn = (value) => value === true;

/** Why the road is CLOSED for a conversation, or null when it is open. `word`: the page said HISTORY_AT; `rangeCards`: the setting's
 *  value (read by rangeCardsOn); `cardUuid`: the harness's normalizer stamps its record's uuid on a card; `host`: a paired
 *  machine's conversation → null | 'no-word' | 'setting' | 'harness' | 'paired-machine' */
function closedWhy({ word = false, rangeCards, cardUuid = false, host = null } = {}) {
  if (!word) return 'no-word';
  if (!rangeCardsOn(rangeCards)) return 'setting';
  if (cardUuid !== true) return 'harness';
  if (host) return 'paired-machine';
  return null;
}

/** May a page anchor an older page on this uuid? */
const anchorable = (u) => typeof u === 'string' && UUID_SHAPE.test(u) && !isPlaceholder(u);

/** The anchor of a window: the first card (display order) whose uuid is anchorable → the uuid | null (none: that ask goes by index) */
function anchorOf(cards) {
  for (const c of cards || []) if (c && anchorable(c.uuid)) return c.uuid;
  return null;
}

/** The id column's answer (transcript-folds idLines through the folds op: {lines, long?, unjudged?}) → { line } | { unplaced: cause },
 *  cause 'none' (no line holds that record) · 'twice' (two lines or more) · 'unjudged' (a candidate it could not judge: past the long
 *  bound, or a line no string holds — kept so even beside one verified line: the long one may be the record's own) · 'unread' (the
 *  column was not read at all: no file, a paired machine) — never a guessed line. `own(line)` (row B-54e3: src/server/read-once-file.js, where the file's repeats are
 *  known): a record written twice has one place in the asking window's history, and that line is no guess */
function placeOf(ans, own = null) {
  if (!ans || typeof ans !== 'object' || ans.unavailable) return { unplaced: 'unread' };   // r9361: a read that did not happen is not «no line holds it»
  const all = ans && Array.isArray(ans.lines) ? ans.lines.filter((n) => Number.isInteger(n) && n >= 0) : [], mine = own && all.length > 1 ? all.filter((n) => own(n)) : [], lines = mine.length ? mine : all;
  const doubt = !!(ans && ((Array.isArray(ans.long) && ans.long.length) || (ans.unjudged && Array.isArray(ans.unjudged.lines) && ans.unjudged.lines.length)));
  if (lines.length > 1) return { unplaced: 'twice' };
  if (doubt) return { unplaced: 'unjudged' };
  if (lines.length === 1) return { line: lines[0] };
  return { unplaced: 'none' };
}

/** The lines an OLDER page of the road reads: the first names its anchor's line and INCLUDES it (a record drawn as several cards whose
 *  first card lies above the window comes back whole; the page drops what it holds by id), a later one ends at the line the last page
 *  began at; `count` lines at most, never below 0 → { fromLine, toLine } */
function olderLines({ anchorLine = null, endLine = null, count = 2000 } = {}) {
  const n = Math.max(1, Math.min(Number(count) || 2000, 8000));
  const to = Number.isInteger(anchorLine) ? anchorLine + 1 : Math.max(0, Number(endLine) || 0);
  return { fromLine: Math.max(0, to - n), toLine: to };
}

/** 主开发 r9361, THE MUST — NOT READ IS NEVER EMPTY AND NEVER THE END: the road a FIRST older page the hub sent back by name takes
 *  (range-not-ready, an id it could not place, a window with no anchor). `windowStart`: the window's first card's place in the hub's
 *  list; `first`: the place that list begins at (E8 cut (ii), 主开发 r16897 (2b): a floor's, or 0): it has NO DEFAULT, an asker that does not say it is thrown at;
 *  `olderFrom`: the line of the file the older part begins at FOR THIS WINDOW (src/lib/chat-floor.js _olderFrom), null when not known →
 *  'index' — the hub's own list holds cards above the window: an index page reads them;
 *  'line'  — the window starts at the hub's first card, or before it: the LINE road from there (`endLine` = that line), where the
 *            hub answers the range or E1's slab with its cards note by name — the release's road for that part of the file;
 *  'say'   — no road can read (that line not known, or a later page already at it): the retry row with its cause, by name
 *            — never nothing. `later`: a page after the first (it asked by line); `cursor`: the line it asked from */
function backRoad({ windowStart = 0, first, olderFrom = null, later = false, cursor = null } = {}) {
  if (!Number.isInteger(first)) throw new TypeError('backRoad: the place the hub\'s list begins at was not said');
  // 主开发 r9421 (a): a LATER page never goes by index — the road's pages drawn above the window would be drawn twice; it takes the line
  // road only from BELOW where it stands (at the hub's first card every line from the resident's start down is in the window)
  if (Number(windowStart) > first) return later ? 'say' : 'index';
  if (Number.isInteger(olderFrom) && olderFrom > 0 && (cursor == null || cursor > olderFrom)) return 'line';
  return 'say';
}

/** 主开发 r9421 (a) / r9479 (3): the retry row's code word for a page the hub sent back — «try again in a moment» only where it can come
 *  true: a range still being drawn (`late`, past the hub's wait); a range the hub will NOT draw for this file (`over-budget`, past the
 *  convert's bound) is its own cause (`over-budget`: the row names the road that works, the jump, and offers no Retry); any other why
 *  gets the plain sentence (null). Every other code is its own. */
const rowCode = (code, why = null) => (code !== 'range-not-ready' ? code : why === 'late' ? code : why === 'over-budget' ? 'over-budget' : null);

module.exports = { HISTORY_AT, HISTORY_FLOOR, rangeCardsOn, closedWhy, anchorable, anchorOf, placeOf, olderLines, backRoad, rowCode };
