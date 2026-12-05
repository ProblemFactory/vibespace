'use strict';
/**
 * server/history-release.js — C3 OF STAGE C (主开发 r8894 GO; memo 3 §4 «policy kept, the act behind one seam»; memo 2's C3): A HUB OVER
 * ITS BUDGET LETS GO OF LOADED HISTORIES. THE POLICY is PURE src/shown-clock.js (letGoBar, releaseOrder: least recently shown first,
 * the whole floor off every page of every client, never a running turn, a waiting question, a rebuild, a non-ring harness or an older
 * page); THIS file is THE ACT, its ONE caller, and the pass.
 *
 *  · THE ACT (releaseHistory): stage B's own hidden-attach road, exactly — the conversation is rebuilt from its OUTPUT RING ALONE (the
 *    ring reader's door, then normalizers rebuildHistory with notLoaded «not_shown»), so its history goes back to the state a window
 *    not on screen has after a start: not loaded, its cause not_shown, a new epoch, the op ring reset. The notices ring (C1), the held
 *    and group cards, the task records, the cost fold and the deliverables ride that rebuild as they ride every rebuild. NOTHING ON
 *    DISK is touched. Each page attached to it (every one said LET_GO_CAP) is sent «history-let-go»: it re-attaches by its own road —
 *    hidden, answered from the ring; at its showing it loads the history whole (the load line, «Loading its saved history…», the
 *    newest message). At E8 this ONE function becomes «trim to the floor, same epoch, scroll place kept»; its callers do not change.
 *  · WHAT THE ACT DOES NOT TOUCH (主开发 r8894 (4)): the words typed and not sent live in the page's box and the hub's «drafts» store
 *    (src/lib/utils.js saveDraft, keyed chat:<id>); an upload in flight lives in the page's box (chat-input's upload line) and the
 *    upload route; neither is in the message manager the act rebuilds, and the page's re-attach keeps its box (chat-view _reattach).
 *  · THE PASS (tick): started by the memory census's minute tick (src/server/memory-enforce.js — never awaited there: that tick drops,
 *    never reads), in ITS OWN turn (never inside the turn that carries a person's typed words — a send sets the running flag in the
 *    same turn it is handled, and the act reads the facts again right before it starts). ONE release at a time, awaited; it stops at
 *    the budget, when a load waits at the load line or one is in the making, and at the policy's stops. Single-flight.
 *  · THE JOURNAL: one line a release — the conversation by its id ONLY (never its title), the characters let go, the total after.
 *  · ONE SEAM each, read once at load (the load line's form): VIBESPACE_HISTORY_BUDGET (characters; 0 / off = today: nothing let go —
 *    the rollback; a value not read is SAID once) and VIBESPACE_HISTORY_FLOOR_MS (a suite's: the floor in ms, ≥ 1000). In-process:
 *    setBudget / setFloor / setNow for the legs.
 */
const SHOWN = require('../shown-clock.js');
const HW = require('../history-weight.js');
const LL = require('./load-line.js');

let budget = SHOWN.budgetOf(process.env.VIBESPACE_HISTORY_BUDGET);
let floorMs = SHOWN.floorOf(process.env.VIBESPACE_HISTORY_FLOOR_MS);
let now = () => Date.now();
let journal = (line) => { try { console.warn(line); } catch { } };
{ const said = SHOWN.budgetWords(process.env.VIBESPACE_HISTORY_BUDGET); if (said) journal(`[history-release] ${said}`); }

let deps = null;   // { activeSessions, createSessionMessages, harnessOf, rebuildHistory } — wired once by src/ws-handler.js
let inPass = null;
const st = { passes: 0, letGo: 0, charsLetGo: 0, refused: 0, lastStop: null, lastAt: 0 };

/** The ws-handler hands what the act needs (its sessions' map, the reader factory, the harness registry, the rebuild) — once. */
function wire(d) { deps = d && typeof d === 'object' ? d : null; }
const ringOk = (s) => { try { return !!deps && deps.harnessOf(s.backend || 'claude').store?.ringReader === true; } catch { return false; } };
/** a conversation's weight: lane lg-rewind's census of that one (its manager's fed characters and its helper views') — never a second count */
const weightOf = (s) => { try { return Number(HW.historyCensus([s]).chars) || 0; } catch { return 0; } };
const idOf = (sessions, s) => { for (const [id, x] of sessions) if (x === s) return id; return null; };
const loadBusy = () => { try { const q = LL.stats(); return (q.waiting || 0) > 0 || (q.inMaking || 0) > 0; } catch { return false; } };

/** THE ACT on ONE conversation (its live id `sid`): read the facts, read the ring, read the facts AGAIN in the turn the rebuild starts,
 *  then rebuild from the ring as not loaded and tell its pages. → { done: true, chars, after } | { done: false, why } */
async function releaseHistory(session, sid) {
  if (!deps) return { done: false, why: 'unwired' };
  const bar = () => (deps.activeSessions.get(sid) !== session ? 'ended' : SHOWN.letGoBar(session, now(), { floorMs, ringOk: ringOk(session) }));
  let why = bar();
  if (why) return { done: false, why };
  const sm = deps.createSessionMessages(session, sid, { ringOnly: true });   // STAGE B's reader of the output ring alone: no transcript read
  try { await sm.rawAsync(); } catch { return { done: false, why: 'ring-read' }; }
  why = bar();   // 主开发 r8894 (4): AGAIN, right before the act — a page may have shown it, a person may have sent, a rebuild may have started
  if (why) return { done: false, why };
  const before = weightOf(session);
  session._historyLoaded = false;   // in the SAME turn the rebuild swaps its new manager in (rebuildHistory's synchronous head)
  session._loadedAt = 0;
  const done = deps.rebuildHistory(session, sid, sm.raw(), { helperResults: typeof sm.helperResults === 'function' ? sm.helperResults() : null, notLoaded: 'not_shown', notLoadedInfo: null });
  try { await done; } catch (e) { journal(`[history-release] ${sid}: the ring rebuild failed (${e && e.message}) — its pages re-attach and load it`); }
  const after = weightOf(session);
  const frame = JSON.stringify({ type: 'history-let-go', sessionId: sid, epoch: session._normEpoch || null });
  if (session.clients && typeof session.clients.keys === 'function') for (const ws of session.clients.keys()) { try { if (ws && ws._headless !== true && ws.readyState === 1) ws.send(frame); } catch { } }   // pages only: a headless sink hears nothing
  return { done: true, chars: Math.max(0, before - after), after };
}

/** THE PASS: the plan (releaseOrder), then one act at a time, the facts read again before each; it stops at the budget, at a load waiting
 *  or in the making, and at the plan's stops. Single-flight: a tick while it runs starts nothing. → its summary */
async function pass() {
  if (!deps) return { stop: 'unwired' };
  const sessions = deps.activeSessions;
  // a loaded history with no load moment and no showing's end (a conversation BORN here — ws-create marks it loaded at its birth):
  // its moment is the first pass that sees it, so the floor counts from then (later, never earlier, than its birth)
  for (const s of sessions.values()) if (s && s._historyLoaded === true && !(Number(s._loadedAt) > 0) && !(s._shown && Number(s._shown.endAt) > 0)) s._loadedAt = now();
  const plan = SHOWN.releaseOrder(sessions.values(), now(), { budget, floorMs, weightOf, ringOk });
  let loaded = plan.loadedChars, stop = plan.stop, n = 0;
  if (!stop) {
    for (const s of plan.order) {
      if (loaded <= budget) { stop = 'under'; break; }
      if (loadBusy()) { stop = 'load-line'; break; }
      const sid = idOf(sessions, s);
      if (!sid) continue;
      const r = await releaseHistory(s, sid);
      if (!r.done) { st.refused++; continue; }
      n++; st.letGo++; st.charsLetGo += r.chars;
      loaded -= r.chars;
      journal(`[history-release] ${sid}: let go — ${r.chars} characters fed (drawn from its output ring until a page shows it); loaded histories now about ${Math.max(0, loaded)} of the budget ${budget}`);
    }
    if (!stop) stop = loaded <= budget ? 'under' : 'spent';
  }
  st.passes++; st.lastStop = stop; st.lastAt = now();
  return { stop, letGo: n, loaded: Math.max(0, loaded), budget, held: plan.heldChars };
}

/** The memory census's minute tick calls this (it never awaits it): one pass at a time. → the running pass (a promise) | null */
function tick() {
  if (!deps || !(budget > 0) || inPass) return inPass;
  inPass = pass().catch((e) => { journal(`[history-release] the pass failed: ${e && e.message}`); return { stop: 'failed' }; }).finally(() => { inPass = null; });
  return inPass;
}

/** THE SYSTEM WINDOW's two rows from ONE moment (GET /api/sysinfo `historiesOff`, C2's form): the off-screen part over the live
 *  sessions with the floor IN FORCE, and the budget in force (0 = off) — the page words its row from these, never a constant of its own */
function offPart(sessions) {
  const p = SHOWN.offScreenPart(sessions, now(), HW.historyCensus, { floorMs });
  return p ? { ...p, budget } : null;
}
const stats = () => ({ ...st, budget, floorMs, running: !!inPass });
const setBudget = (n) => { budget = Number.isFinite(n) && n >= 0 ? n : SHOWN.HISTORY_BUDGET_DEFAULT; return budget; };
const setFloor = (ms) => { floorMs = Number.isInteger(ms) && ms >= 0 ? ms : SHOWN.OFF_SCREEN_FLOOR_MS; return floorMs; };
const setNow = (fn) => { now = typeof fn === 'function' ? fn : () => Date.now(); };
const setJournal = (fn) => { journal = typeof fn === 'function' ? fn : (line) => { try { console.warn(line); } catch { } }; };

module.exports = { wire, tick, pass, releaseHistory, offPart, stats, setBudget, setFloor, setNow, setJournal };
