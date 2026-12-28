'use strict';
/**
 * THE QUEUE CHIP TABLE (lane touch-chip-cause r3) — one row per state a user bubble's queue chip can say. The harness
 * contract: a wrapper / normalizer stamps `queueState` (claude's wrapper queue, codex's and acp's queue strip, the
 * hand-over witness), chat-renderers `applyQueueChip` draws it — and every row says what the state MEANS for the
 * conversation's TURN:
 *
 *   inTurn: true  — the message waits inside the RUNNING turn, was handed or steered into it, or never ran: it is never
 *                   a turn's start where it was typed. A message that later opens a turn of its own opens it at its
 *                   DELIVERY (the next turn's first record), never at the bubble (the owner's ruling, acceptance r3:
 *                   «a message waiting in ANY chip state is inside the running turn»).
 *   inTurn: false — the message started a turn of its own.
 *
 *   place (lane midturn-order — the owner, 2026-11-07: «你能不能确保chatview里的顺序就是事件的实际顺序»): WHERE the bubble is
 *   drawn — the chat's order is the order of events AS THE AGENT LIVED THEM, never the order the words were typed:
 *     'tail'      — the agent has not read it yet: it lives BELOW every card drawn since (the queue's own place) until its
 *                   fate is said;
 *     'next-turn' — the turn ended before the agent read it (kept; read once a later request carried it) or it will never run
 *                   (removed): it stays below that
 *                   turn's records — a Stop's interrupt rows included — until the next turn's first card;
 *     'here'      — read where it entered the turn (steered), or it started a turn of its own (stopped): it takes its place.
 *   No chip state at all (a fate that says it ran as a turn of its own) is 'here' (`placeOf`). src/message-window.js
 *   `_placeByChip` is the one reader.
 *
 * The channel binder's turn model (src/channel-touch.js `opensTurn`) derives its mid-turn set from THIS table — never a
 * hand list; test-channel-touch's census pins every state the renderer draws and every state a normalizer stamps to a
 * row here. PURE: imports nothing (CommonJS — the server, the bundle and the suites share it).
 */
const QUEUE_CHIPS = Object.freeze({
  queued: Object.freeze({ inTurn: true, place: 'tail' }),        // waiting behind the running turn (clickable to steer where the harness allows)
  steered: Object.freeze({ inTurn: true, place: 'here' }),       // injected into the running turn (codex turn/steer; claude: it rode a tool result)
  removed: Object.freeze({ inTurn: true, place: 'next-turn' }),  // taken off the queue — it never ran
  handed: Object.freeze({ inTurn: true, place: 'tail' }),        // claude (lane claude-steer-inject): written to the running turn, read at its next tool call
  kept: Object.freeze({ inTurn: true, place: 'next-turn' }),     // claude: Stop came before the agent read it — it rides the NEXT message (its turn opens at that delivery)
  read: Object.freeze({ inTurn: true, place: 'next-turn' }),     // claude (B-fcd6, r5807's third law): a kept message the agent read with a later request — where kept drew it
  stopped: Object.freeze({ inTurn: false, place: 'here' }),      // codex (lane codex-interrupted-putback): it had STARTED its own turn when Stop cut it off
  unconfirmed: Object.freeze({ inTurn: true, place: 'here' }),   // claude (B-5a4d root, unit 1): its CLI died with no word on its fate (a remote or paired machine, a wrapper killed) — it may not have reached the agent
  resent: Object.freeze({ inTurn: true, place: 'here' }),        // claude (B-5a4d root unit 3): the person sent a «not delivered» message again — the new one is its own bubble below; this one stays where it stood until a rebuild
  dismissed: Object.freeze({ inTurn: true, place: 'here' }),     // claude (unit 3): the person removed a «not delivered» message — it stays, words selectable, until a rebuild draws it no more
  undelivered: Object.freeze({ inTurn: true, place: 'here' }),   // claude (B-5a4d's root): a dead wrapper had handed it and the CLI never took it — it never reached the agent; it starts no turn and claims nothing of the input box
});
/** Every chip state, in the table's order. */
const QUEUE_STATES = Object.freeze(Object.keys(QUEUE_CHIPS));
/** The states that mean «inside the running turn» — derived. */
const IN_TURN_STATES = Object.freeze(QUEUE_STATES.filter((s) => QUEUE_CHIPS[s].inTurn));
/** Where a bubble wearing `state` is drawn ('tail' | 'next-turn' | 'here' — the table's `place`); no state = 'here'. */
const placeOf = (state) => (state && QUEUE_CHIPS[state] ? QUEUE_CHIPS[state].place : 'here');
/** THE MOVE, SEEN FROM A WINDOW (lane midturn-order): a view holds the cards [start, end) of the list; ONE card moved from
 *  index `from` to index `to` (`to` counted after the move — src/message-window.js `_moveBefore`'s op, which carries the
 *  card itself). → `{kind, start, end, at}` — the window's bounds AFTER the move, and `at` = the card's place inside it:
 *    'in-place' — both inside: the view moves the element (`at` = to − start);
 *    'leave'    — it was inside and left: the view drops it, the window keeps the rest (r2 F4: never a re-read);
 *    'enter'    — it came in from outside: the view draws the card the op carries at `at`;
 *    'none'     — both on the same side outside: nothing the view holds changed place;
 *    'shift+1' / 'shift-1' — it crossed the whole window (later → earlier / earlier → later): the same cards, each one
 *                 index later / earlier.
 *  A move never moves the reader: no case re-reads the slab. */
function moveVerdict({ from, to, start, end }) {
  const inFrom = from >= start && from < end, inTo = to >= start && to < end;
  if (inFrom && inTo) return { kind: 'in-place', start, end, at: to - start };
  if (inFrom) return to >= end ? { kind: 'leave', start, end: end - 1 } : { kind: 'leave', start: start + 1, end };
  if (inTo) return from < start ? { kind: 'enter', start: start - 1, end, at: to - (start - 1) } : { kind: 'enter', start, end: end + 1, at: to - start };
  if (from >= end && to < start) return { kind: 'shift+1', start: start + 1, end: end + 1 };
  if (from < start && to >= end) return { kind: 'shift-1', start: start - 1, end: end - 1 };
  return { kind: 'none', start, end };
}
/** Where an index of the list lands after ONE card moved from → to (the minimap's markers follow their cards, r2 F3). */
const movedIndex = (i, from, to) => (i === from ? to : to < from ? (i >= to && i < from ? i + 1 : i) : (i > from && i <= to ? i - 1 : i));
/** THE ONE GATE OF A STEER (B-f3d9 U3's follow, 主开发 r10778): may the person steer this queue row? Asked by the bubble's chip
 *  (src/lib/chat-view.js `_queueChipSteer`) AND by the strip (src/lib/chat-input.js: the ⚡, Enter on a focused row, the «Steer all»
 *  count). It reads the row's OWN facts only, as its wrapper lists it: the wrapper's `steerable` word (false ⇒ no: claude's command, a
 *  frame VibeSpace typed) and its `kind` — present and not 'user' ⇒ no (a peer's frame, a notification's frame: a peer's words are not
 *  the person's to steer; a 'system' row VibeSpace typed). A row that carries no kind is a person's line (an older wrapper's). */
const queueRowSteerable = (row) => !!row && row.steerable !== false && !(typeof row.kind === 'string' && row.kind !== '' && row.kind !== 'user');

/** A ROW THAT WAITS WITH ITS WRAPPER (row B-b79a; codex: `held: 'mode'`): it came in under another permission mode, model, effort or style than the program's own queue would run it under, so it
 *  waits for a start of its own. The wrapper begins it by itself, behind the program's rows; it is taken out and its words are changed as any row's are, but it is not moved, not started by hand
 *  and not steered (`steerable: false`), and nothing is moved behind it. It is in no queue of the program's: it ends with its wrapper, which gives the words back. */
const queueRowOwn = (row) => !!row && typeof row.held === 'string' && row.held !== '';
/** …AND ONE OF A PROGRAM THAT KEEPS NO QUEUE (OpenCode, Antigravity: `waits`, src/waits-as-typed.js `listed`): every row there waits with the wrapper, and every door of the strip stays, for each carries what it was sent
 *  under (`asSent`, `mode`: it runs under another thing than stands now; `narrowed`: with its own model and effort, in a narrower mode picked since) */
const waitsWithWrapper = (row) => queueRowOwn(row) || (!!row && typeof row.waits === 'boolean');
/** ONE THAT IS NO LONGER ITS WRAPPER'S TO TAKE BACK (r18753, `sent`): a jump's message that has gone over the link to another machine, listed until the program there names it. No «Remove», no grip, and nothing is moved behind it */
const queueRowSent = (row) => !!row && row.sent === true;
/** the rows the program itself holds: they outlive the wrapper, and a resume begins them */
const programRowsOf = (queue) => (Array.isArray(queue) ? queue : []).filter((r) => !waitsWithWrapper(r));

module.exports = { QUEUE_CHIPS, QUEUE_STATES, IN_TURN_STATES, placeOf, moveVerdict, movedIndex, queueRowSteerable, queueRowOwn, queueRowSent, waitsWithWrapper, programRowsOf };
