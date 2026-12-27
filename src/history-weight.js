'use strict';
// THE WEIGHT OF A LOADED HISTORY (主开发 r7044 / r7049; memo-2 stage C item C2, the measuring half of the «budget» design in
// int359/board/incident-heap). PURE: imports nothing, no clock, no fs. A hub keeps a conversation's history in its main heap
// for the conversation's life once it is loaded; the budget that will let histories go is chosen from a reading, and this
// file makes the reading: how many characters each message manager was FED.
//
// WHAT THE NUMBER IS — and is not:
//  · the characters of the string leaves of every record a manager was handed at the message window's two feed sites
//    (src/message-window.js: a history's conversion, the live feed) — not heap bytes (the heap a fed character costs is the
//    memo's open measure, §5 line 1) and not the characters the cards still hold;
//  · it counts records the normalizer then ignores, and not the cards placed outside those two sites (VibeSpace's own peer,
//    browser, group and artifact cards, the task replays, a throwaway reader's synchronous convertHistory);
//  · it is kept TRUE by construction: a rebuild swaps in a fresh manager (src/normalizers.js rebuildHistory), which counts its
//    own conversion from 0 — the old count goes with the old manager, an ended conversation's with its session. Between
//    rebuilds the live feed only adds (an edit or a streamed record adds what it was handed; a rewind's cut subtracts
//    nothing; a record that left none of its text in a card is taken off again: src/message-window.js _notHeld), so the live
//    part can stand above what is held, never below what was fed and is held. No per-card weight is kept;
//  · BUT FOR A LIST WHOSE OLDEST CARDS LEFT IT (src/server/history-trim.js): behind the last cut what neither it nor the pile beside it holds is
//    weighed once and taken off (`leftChars`, fedOf), and what is fed from then on counts on top.

// THE WALK's depth bound: a record is depth 0; a container at this depth is not entered (counted in `cut`). A claude tool
// result's text is a string 6 deep (record → message → content[] → tool_result → content[] → {text}); 8 leaves room, and the
// census suite judges the bound cut nothing over the fixture transcripts.
const WEIGHT_DEPTH = 8;
// r7407 (1): THE WALK's NODE bound — the depth bounds the nesting only: ONE record of a million small entries was walked whole on
// the loop. Past WEIGHT_NODES_MAX values visited the walk STOPS: every container it leaves unfinished adds 1 to `cut` (as the
// depth's cut does) and the record weighs what was walked. A record of the fixture transcripts visits a few tens of values.
const WEIGHT_NODES_MAX = 100000;
// PROPOSED, NOT CHOSEN (主开发 r7049): the design's proposed hub-wide budget of loaded history (memo-2-designs.json «budget»,
// the owner's decision [0]). The owner chooses the number from this row's first reading; until a release of histories by a
// budget lands (lane bl-chat-a's chain) the row prints it as «proposed: …; not enforced: measuring only».
const HISTORY_LOADED_PROPOSED_CHARS = 256 * 1048576;
const LARGEST_N = 3;

/** ONE record → the characters of its string leaves (a string record: its own length). Keys, numbers, booleans and null
 *  weigh 0; a typed array or a Buffer is not walked (it is not text). Arrays and objects are entered down to WEIGHT_DEPTH; a
 *  container at that depth — or one left unfinished past WEIGHT_NODES_MAX values (r7407) — adds 1 to `out.cut` when an `out` is handed, and `out.nodes` counts the values visited (the walk's
 *  work, counted, never timed). The work goes with the record's NODES: a string's
 *  length is read, never walked. Never throws on a plain parsed record. */
function recordWeight(record, out = null) {
  let cut = 0, nodes = 0;
  const walk = (v, d) => {
    nodes++;
    if (typeof v === 'string') return v.length;
    if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return 0;
    if (d >= WEIGHT_DEPTH) { cut++; return 0; }
    let n = 0;
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { if (nodes >= WEIGHT_NODES_MAX) { cut++; break; } n += walk(v[i], d + 1); } }
    else { for (const k in v) if (Object.prototype.hasOwnProperty.call(v, k)) { if (nodes >= WEIGHT_NODES_MAX) { cut++; break; } n += walk(v[k], d + 1); } }
    return n;
  };
  const n = walk(record, 0);
  if (out) { out.cut = (out.cut || 0) + cut; out.nodes = (out.nodes || 0) + nodes; }
  return n;
}

/** what a list was fed, less what left it (`leftChars`: src/server/history-trim.js says it behind the last cut of a trim; a list never cut has none) */
const fedOf = (mm) => (mm && Number.isFinite(mm.fedChars) && mm.fedChars > 0 ? Math.max(0, mm.fedChars - (mm.leftChars > 0 ? mm.leftChars : 0)) : 0);

/** THE ROW over the live conversations (an iterable of session objects — the hub hands activeSessions.values()): each
 *  conversation's weight = its manager's count + its helper views' managers' (`_subNormalizers`); `loaded` = the ones whose
 *  history is loaded (`_historyLoaded`). The largest LARGEST_N weights are COUNTS ONLY — no conversation's name or id is
 *  read into the row. O(conversations), no allocation past the row. */
function historyCensus(sessions) {
  let conversations = 0, loaded = 0, chars = 0, loadedChars = 0;
  const largest = [];
  for (const s of sessions || []) {
    if (!s || typeof s !== 'object') continue;
    conversations++;
    let n = fedOf(s._normalizer);
    const subs = s._subNormalizers;
    if (subs && typeof subs.values === 'function') for (const m of subs.values()) n += fedOf(m);
    chars += n;
    if (s._historyLoaded) { loaded++; loadedChars += n; }
    if (n > 0 && (largest.length < LARGEST_N || n > largest[largest.length - 1])) {
      let i = largest.length;
      while (i > 0 && largest[i - 1] < n) i--;
      largest.splice(i, 0, n);
      if (largest.length > LARGEST_N) largest.pop();
    }
  }
  return { name: 'loaded histories', unit: 'characters fed', basis: 'characters fed less what a cut let go, not heap bytes', conversations, loaded, chars, loadedChars, largest,
    ceiling: HISTORY_LOADED_PROPOSED_CHARS, proposed: false, enforced: { by: ['src/server/history-release.js#releaseHistory'], when: 'past the budget, by the memory census tick: the least recently shown history off every page for ten minutes is drawn from its output ring until shown (C3, lane bl-chat-a, 主开发 r8894: VIBESPACE_HISTORY_BUDGET sets it; 0 = off)' } };
}

module.exports = { recordWeight, historyCensus, WEIGHT_DEPTH, WEIGHT_NODES_MAX, HISTORY_LOADED_PROPOSED_CHARS, LARGEST_N };
