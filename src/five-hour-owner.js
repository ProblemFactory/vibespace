'use strict';
// src/five-hour-owner.js — WHOSE FIVE-HOUR WINDOW IS IT (the owner's five-hour report, 主开发 r8606 → r8681, the .430 hotfix). PURE.
// THE LAW (主开发 r8681): A FIVE-HOUR WINDOW IS KNOWN BY ITS RESET, AND IT BELONGS TO THE MEMBER ON WHICH THE CONVERSATION FIRST STATED
// IT AS THAT MEMBER's OWN. A conversation that states, on another member, a window it first stated elsewhere is CARRYING it: held,
// wherever it is, however many moves later; stated again on its own member it is that member's: written. A reset the conversation has
// never stated is a NEW window: the current member's, written at once. Nothing a carried statement says is remembered as a fact of the
// member it was carried onto, and a reply filed on a member the conversation left changes nothing it knows. Only where the conversation
// knows nothing of its own past (a start of the hub in the middle of it, a state that could not be read) does the move-and-snap rule
// decide (r8635), and what it holds stays held until a fact settles it.
// The engine (src/server/usage-pool-engine.js, the stream) asks it with the conversation's memory kept on the session; the statusline
// (data/bin/vibespace-usage) carries the block between the two marker lines BYTE FOR BYTE — it ships to hosts with no checkout and
// cannot require src/ — and keeps the memory in its slot state. test-reading-truth compares the two blocks and walks THE TABLE over it.
// ── the five-hour owner law (byte-identical in data/bin/vibespace-usage) ──
const FIVE_HOUR_MS = 18000 * 1000;
// THE SNAP (主开发 r8635): a five-hour reset «opens at the account's first request in the block and then snaps to the clock» (the corpus
// note in src/reading-lag.js); the note names no size, and the coarsest step its corpus shows is `resetsAt mod 1800`: thirty minutes
const FIVE_HOUR_RESET_SNAP_MS = 1800 * 1000;
const FIVE_HOUR_OWNERS_MAX = 16;
/** A conversation's memory: `complete` = every statement since its program began was seen here; `since` = when the memory began (ms);
 *  `owners` = [[reset (s), member key(, 1 = only seen there, held near)], …] — the member each window was FIRST stated on as its own */
function fiveHourMemory(complete, since) { return { complete: !!complete, since: Number(since) || 0, owners: [] }; }
/** THE JUDGE → { held, why, from, remember }. st = { key, r5 (s), movedAt (ms, or null: the conversation's last move onto `key`),
 *  moveHeld (the ledger could not be read), offAt (ms: a reply filed on `key` after the conversation LEFT it, else 0), now (ms) }.
 *  why — written: own · own-moved · new · unmoved · after-move; held: carried · near · off · unread · unknown. `remember`: the caller
 *  records the window as first stated on `key`; `mark`: as seen there, held near (rememberFiveHour) */
function judgeFiveHour(mem, st) {
  const r5 = Number(st.r5) > 0 ? Number(st.r5) : null;
  const start = r5 != null ? r5 * 1000 - FIVE_HOUR_MS : null;
  const owners = mem && Array.isArray(mem.owners) ? mem.owners : [];
  const near = r5 != null ? owners.filter((o) => Math.abs(Number(o[0]) - r5) * 1000 <= FIVE_HOUR_RESET_SNAP_MS) : [];
  // a window the conversation stated before is judged by where it FIRST stated it: its own there, carried anywhere else
  if (near.some((o) => Number(o[0]) === r5 && o[1] === st.key && !o[2])) return { held: false, why: 'own', from: null, remember: false };
  const others = near.filter((o) => o[1] !== st.key);
  if (others.length) {
    const same = others.find((o) => Number(o[0]) === r5 && !o[2]);
    if (same) return { held: true, why: 'carried', from: same[1], remember: false };
    // a window of ANOTHER member within one snap cannot be told from it: held, whoever's it is — the closed list's cost «two windows within one snap»
    // — and marked as seen here (`mark`: never a fact of whose it is, only that a window stood here near the other's)
    return { held: true, why: 'near', from: others[0][1], remember: false, mark: true };
  }
  // 主开发 r8710: this member's OWN window restated with its reset moved within one snap (no other member's window there): its own,
  // written, and remembered at its new value
  if (near.some((o) => o[1] === st.key && !o[2])) return { held: false, why: 'own-moved', from: null, remember: true };
  // a reply filed on a member the conversation LEFT (the request rule's second form): a window begun after that move, or within one
  // snap of it, was not heard there
  if (Number(st.offAt) > 0 && (start == null || start > Number(st.offAt) - FIVE_HOUR_RESET_SNAP_MS)) return { held: true, why: 'off', from: null, remember: false };
  // a reset never stated is a NEW window — the member's, at once — when the conversation's whole past was seen
  if (mem && mem.complete) return { held: false, why: 'new', from: null, remember: r5 != null };
  // it knows nothing of its own past: a window begun after its memory began was seen whole — new; else the move-and-snap rule
  if (start != null && start > (Number(mem && mem.since) || 0) + FIVE_HOUR_RESET_SNAP_MS) return { held: false, why: 'new', from: null, remember: true };
  if (st.moveHeld) return { held: true, why: 'unread', from: null, remember: false };
  if (st.movedAt == null) return { held: false, why: 'unmoved', from: null, remember: r5 != null };
  if (start != null ? start > Number(st.movedAt) + FIVE_HOUR_RESET_SNAP_MS : Number(st.now) - Number(st.movedAt) > FIVE_HOUR_MS + FIVE_HOUR_RESET_SNAP_MS) return { held: false, why: 'after-move', from: null, remember: r5 != null };
  return { held: true, why: 'unknown', from: null, remember: false };
}
/** Records `key` as the member the conversation first stated the window with reset `r5` on (`marked`: only seen there, held «near»
 *  — never a fact of whose it is); a window past its reset is forgotten */
function rememberFiveHour(mem, r5, key, now, marked = false) {
  if (!mem || !(Number(r5) > 0) || !key) return;
  const owners = (Array.isArray(mem.owners) ? mem.owners : []).filter((o) => Number(o[0]) * 1000 + FIVE_HOUR_RESET_SNAP_MS > Number(now));
  if (!owners.some((o) => Number(o[0]) === Number(r5) && o[1] === String(key))) owners.push(marked ? [Number(r5), String(key), 1] : [Number(r5), String(key)]);
  mem.owners = owners.slice(-FIVE_HOUR_OWNERS_MAX);
}
// ── end of the five-hour owner law ──
module.exports = { judgeFiveHour, rememberFiveHour, fiveHourMemory, FIVE_HOUR_MS, FIVE_HOUR_RESET_SNAP_MS };
