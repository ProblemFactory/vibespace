'use strict';
/**
 * history-at.js: THE WORDS A PAGE SAYS ABOUT THE OLDER HISTORY, and how a card is found again in the file by its record's id.
 * PURE: no require, no I/O.
 *
 * ONE ROAD (2.369.462; 主开发 r17700 / r17789). Until 2.369.459 a page could page older messages by «record, then file line» (an ask with
 * `at=1`), while the setting history.rangeCards was on. Both are gone. What the hub's list holds is read from the list, by place; what lies
 * above it (the older part of a file loaded in part, what stands above a floor) is read by the file's lines, as the hub's range draws it
 * (src/routes/sessions.js, src/transcript-service.js). Nobody chooses.
 *  · WHAT IS LEFT OF THE ASK BY RECORD: where the file that stands is another than the one the hub's list was read from, no line of it is known to
 *    be the one that list begins at. The page then asks ONE page «before this record» (`before=<uuid>`: the topmost card it draws), the hub finds
 *    the record's line, and the page goes on by lines.
 *  · THE ANCHOR (r9141 (6)): the FIRST card of the window, from its top, that carries a uuid. Two kinds carry NONE: a hub-made card
 *    (`uuid: null` by construction) and a TOOL card (minted by its call's id, message-manager.js), whose record's line lies at or before the
 *    next card's that carries one. Never the stdout PLACEHOLDER uuid a live card wears until its record lands (…-000000000001).
 *  · AN ID THE HUB CANNOT PLACE (r9141 (7)): the id column answers no line (the record is gone from the file), two or more (found twice), or
 *    only a line it could not judge. It is said by name (`anchor: 'unplaced'`, its cause), never guessed.
 */
/** THE FIRST WORD: the page follows a card whose id changes (the `lines` op, src/server/card-lines.js). Said by every page of this bundle
 *  (src/lib/ws.js ATTACH_CAPS); a page that does not say it is an older one (src/server/old-page.js), and no card changes its id under it */
const HISTORY_AT = 'history-at';
/** THE SECOND WORD (E8 cut (ii), unit 11; 主开发 r16307): the page reads that the hub's list may begin at a FLOOR, a card past the conversation's first
 *  (src/server/history-floor.js). Said by every page since unit 12 (src/lib/ws.js ATTACH_CAPS; what a page that says it has to have: scripts/test-chat-floor-word.mjs). A page of a release before does not say
 *  it, and the conversation it opens is marked. A hole in what this word promises, found once it shipped, is cured by a NEW word, never under this one */
const HISTORY_FLOOR = 'history-floor';
/** THE THIRD, for the first such hole (主开发 r18227): the page marks what a rewind took back ABOVE a floor, on the older messages it has drawn. A page of 2.369.461 says the second word and knows nothing of that. The hub
 *  lets a floor stand under a page's list only where it says both (src/server/history-floor.js says); what it is told of one at an ask by position (`historyFloor=` of /api/session-messages, a live window's) goes by the second word alone */
const FLOOR_REWIND = 'history-floor-rewind';
/** THE FOURTH (主开发 r19488): with each ask by position this page says the name of the list its window was drawn from (src/history-seam.js listName). One that does not would lay the messages of another list where its own end */
const LIST_NAME = 'history-list-name';
const UUID_SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;   // transcript-folds.js's own shape
const isPlaceholder = (u) => /-0{11,}1?$/.test(String(u || ''));   // the stdout placeholder (message-manager.js keyOf excludes it too)

/** May a page ask for what stands before the record of this uuid? */
const anchorable = (u) => typeof u === 'string' && UUID_SHAPE.test(u) && !isPlaceholder(u);

/** The id column's answer (transcript-folds idLines through the folds op: {lines, long?, unjudged?}) → { line } | { unplaced: cause },
 *  cause 'none' (no line holds that record) · 'twice' (two lines or more) · 'unjudged' (a candidate it could not judge: past the long
 *  bound, or a line no string holds — kept so even beside one verified line: the long one may be the record's own) · 'unread' (the
 *  column was not read at all: no file, a paired machine) — never a guessed line. `own(line)` (row B-54e3: src/server/read-once-file.js, where the file's repeats are
 *  known): a record written twice has one place in the asking window's history, and that line is no guess */
function placeOf(ans, own = null) {
  if (!ans || typeof ans !== 'object' || ans.unavailable) return { unplaced: 'unread' };   // r9361: a read that did not happen is not «no line holds it»
  const all = ans && Array.isArray(ans.lines) ? ans.lines.filter((n) => Number.isInteger(n) && n >= 0) : [], mine = own && all.length > 1 ? all.filter((n) => own(n)) : [], lines = mine.length ? mine : all;
  const doubt = !!(ans && ((Array.isArray(ans.long) && ans.long.length) || (ans.unjudged && Array.isArray(ans.unjudged.lines) && ans.unjudged.lines.length)));
  if (doubt) return { unplaced: 'unjudged' };
  if (lines.length > 1) return { unplaced: 'twice', lines };
  if (lines.length === 1) return { line: lines[0] };
  return { unplaced: 'none' };
}

/** WHERE A WINDOW BEGINS IN A FILE ITS LIST WAS NOT READ FROM: by several of its records (`names`, as they stand, the topmost first), looked up one after the other (`of(name)` → placeOf's answer)
 *  till one stands on ONE line. A program that goes on may leave a record out of its copy, or write a stretch a second time, ids and all; which of two places is this window's is told by what
 *  follows there: each record before the one found stands at its nearest place above it. No record with one line: the LAST place, so nothing that stands above any of them is passed over
 *  (what comes twice is dropped by its name). → { line, missing? } | { unplaced: the topmost one's cause, gone? }: none of them stands on one line of this file (`gone`: each was looked for, and none is in it). `missing`: how many of the topmost it does not
 *  hold at all. A copy that begins later than the window (at the last compaction, say) is placed by a deeper one, and its first line is not where the conversation begins */
const NAMES = 24;
async function placeAmong(names, of) {
  const above = [];
  let why = null, line = null, missing = 0, top = true;   // `top`: every one so far is in no line of this file
  for (const name of names.slice(0, NAMES)) {
    const at = await of(name);
    if (Number.isInteger(at.line)) { line = at.line; break; }
    if (at.lines) above.push(at.lines); else why = why || at.unplaced;
    top = top && at.unplaced === 'none'; if (top) missing++;
  }
  if (line === null && !above.length) return { unplaced: why || 'none', ...(top ? { gone: true } : {}) };
  if (line === null) line = Infinity;
  for (const places of above.reverse()) { const over = places.filter((n) => n < line); if (over.length) line = Math.max(...over); }
  return missing ? { line, missing } : { line };
}

module.exports = { HISTORY_AT, HISTORY_FLOOR, FLOOR_REWIND, LIST_NAME, NAMES, anchorable, placeOf, placeAmong };
