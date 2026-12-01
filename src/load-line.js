'use strict';
/**
 * load-line.js — THE LOAD LINE's PURE VERDICT (主开发 r6974, the hotfix of the heap incident on 2.369.425; the design round's memo,
 * section «the load line»). On one instance with very many live conversations the hub died of its memory bound about a minute after
 * every start: a page that reconnects attaches every window of its layout within seconds, the hub read their tails two at a time and
 * converted one at a time, and the tails read and not yet converted piled up in the main heap.
 *
 * THE BOUND: at most `bound` conversations hub-wide between «history read asked» (an attach's first whole-tail read of a conversation
 * whose history is not loaded) and «rebuild settled». Two by default — the number of read lanes: one converting, one read ahead.
 * A SLOT BELONGS TO A CONVERSATION, never to a socket: a second asker of a conversation in the making takes no second slot and starts
 * no second read; it waits for the first load's settle (then its history is loaded and it passes) or, when the loader left before
 * loading, it takes the slot over (the slot stays the conversation's). A PERSON's load goes before a bulk resume's (two classes, first
 * come first served in each). A slot is never held silently: past SLOT_DEADLINE_MS the line lets go of it (the load itself goes on) and
 * the journal names the conversation, the wait and the time.
 *
 * PURE: no file call, no clock read (`now` is handed in), no timer. The queue that holds the waiters is src/server/load-line.js.
 */

const BOUND_DEFAULT = 2;   // two read lanes (src/session-store.js WARM_LANES): one tail converting, one read ahead
// THE SLOT DEADLINE, from the longest await a slot can hold by the tree's own bounds: the remote fetch's ssh road (src/hosts.js
// _fetchRemoteByFindOnce — a 15 s probe, then up to two 120 s transfer reads) with the read and the rebuild beside it; well under
// the page's own 15-minute hold (src/lib/chat-view.js). To be restated from the storm scene's measured longest load.
const SLOT_DEADLINE_MS = 300000;

/** The bound from its one seam (VIBESPACE_LOAD_LINE): a positive integer is the bound; «off» is no bound — the release's road, and
 *  every leg's red control; nothing (or anything else) is the default. → a number ≥ 1, or Infinity */
function boundOf(text) {
  const s = text == null ? '' : String(text).trim().toLowerCase();
  if (s === 'off' || s === 'none') return Infinity;
  if (/^[1-9]\d{0,5}$/.test(s)) return Number(s);
  return BOUND_DEFAULT;
}

/** r7039 (2): the seam as read at the hub's start → null when it is not set, «off» / «none», or a positive whole number; otherwise ONE
 *  warning naming the value read and the bound in force — a rollback typed «0», «false» or «disabled» never leaves the line on in silence. */
function seamWords(text) {
  if (text == null) return null;
  const raw = String(text), s = raw.trim().toLowerCase();
  if (s === 'off' || s === 'none' || /^[1-9]\d{0,5}$/.test(s)) return null;
  return `[load-line] VIBESPACE_LOAD_LINE=${JSON.stringify(raw.slice(0, 40))} is neither «off» nor a positive whole number — the line keeps its bound of ${BOUND_DEFAULT} (to turn it off: VIBESPACE_LOAD_LINE=off)`;
}

/** What an attach's ask meets at the line.
 *  `loaded` — the conversation's history is loaded (a re-attach): it never passes through the line;
 *  `held` — the conversation already holds a slot (another asker is loading it): it JOINS — no second slot, no second read;
 *  `inMaking` — the slots counted now (a slot the line let go of at its deadline counts no more).
 *  → 'pass' | 'join' | 'take' | 'wait' */
function admitVerdict({ bound = BOUND_DEFAULT, inMaking = 0, held = false, loaded = false } = {}) {
  if (!(bound >= 1)) bound = BOUND_DEFAULT;
  if (bound === Infinity) return 'pass';   // the release's road: the line does nothing at all
  if (loaded) return 'pass';
  if (held) return 'join';
  return inMaking < bound ? 'take' : 'wait';
}

/** The waiter a free slot goes to: the earliest PERSON's, else the earliest bulk resume's. `waiting` = [{ bulk, seq }] in any order;
 *  → its index, or -1 when none waits */
function nextWaiter(waiting) {
  let best = -1;
  const list = Array.isArray(waiting) ? waiting : [];
  for (let i = 0; i < list.length; i++) {
    const w = list[i];
    if (!w) continue;
    if (best < 0) { best = i; continue; }
    const b = list[best];
    const wp = !w.bulk, bp = !b.bulk;
    if (wp !== bp) { if (wp) best = i; continue; }
    if ((Number(w.seq) || 0) < (Number(b.seq) || 0)) best = i;
  }
  return best;
}

/** Has a slot taken at `since` passed its deadline at `now`? */
const overdue = (since, now, deadlineMs = SLOT_DEADLINE_MS) => Number.isFinite(since) && Number.isFinite(now) && now - since >= deadlineMs;

/** The journal's line when the line lets go of a slot: the conversation, the wait before the slot, the time it held it. */
function letGoWords({ key, waitedMs = 0, heldMs = 0, deadlineMs = SLOT_DEADLINE_MS, waiting = 0 } = {}) {
  const s = (ms) => `${Math.round((Number(ms) || 0) / 100) / 10} s`;
  return `[load-line] ${String(key)}: its history load held a slot ${s(heldMs)} (it waited ${s(waitedMs)} for it) — past the ${s(deadlineMs)} bound the line lets go of the slot; the load itself goes on (${Number(waiting) || 0} waiting)`;
}

module.exports = { BOUND_DEFAULT, SLOT_DEADLINE_MS, boundOf, seamWords, admitVerdict, nextWaiter, overdue, letGoWords };
