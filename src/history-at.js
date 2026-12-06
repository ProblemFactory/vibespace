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
const UUID_SHAPE = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}$/;   // transcript-folds.js's own shape
const isPlaceholder = (u) => /-0{11,}1?$/.test(String(u || ''));   // the stdout placeholder (message-manager.js keyOf excludes it too)

/** Why the road is CLOSED for a conversation, or null when it is open. `word`: the page said HISTORY_AT; `rangeCards`: the setting's
 *  value (undefined = its default, on); `cardUuid`: the harness's normalizer stamps its record's uuid on a card; `host`: a paired
 *  machine's conversation → null | 'no-word' | 'setting' | 'harness' | 'paired-machine' */
function closedWhy({ word = false, rangeCards, cardUuid = false, host = null } = {}) {
  if (!word) return 'no-word';
  if (rangeCards === false) return 'setting';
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
 *  bound, or a line no string holds) — never a guessed line */
function placeOf(ans) {
  const lines = ans && Array.isArray(ans.lines) ? ans.lines.filter((n) => Number.isInteger(n) && n >= 0) : [];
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

module.exports = { HISTORY_AT, closedWhy, anchorable, anchorOf, placeOf, olderLines };
