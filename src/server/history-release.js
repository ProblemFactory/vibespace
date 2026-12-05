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

// THE BUDGET, READ LIVE AT EACH PASS (主开发 r8975 (7)): the Settings row «chat.historyRelease» (on by default, off = today's hub — the
// person's switch, read through the server's own setting reader); the environment name VIBESPACE_HISTORY_BUDGET, when set, WINS (the
// suites' seam and a service's rollback — said in the row's note), read once at load, a value not read SAID once
const ENV_BUDGET_TEXT = process.env.VIBESPACE_HISTORY_BUDGET;
const ENV_SET = ENV_BUDGET_TEXT != null && String(ENV_BUDGET_TEXT).trim() !== '';
const envBudget = SHOWN.budgetOf(ENV_BUDGET_TEXT);
let budgetSet = null;   // a leg's in-process seam (setBudget): wins over both
let floorMs = SHOWN.floorOf(process.env.VIBESPACE_HISTORY_FLOOR_MS);
let now = () => Date.now();
let journal = (line) => { try { console.warn(line); } catch { } };
{ const said = SHOWN.budgetWords(ENV_BUDGET_TEXT); if (said) journal(`[history-release] ${said}`); }

let deps = null;   // { activeSessions, createSessionMessages, harnessOf, rebuildHistory, serverSetting, hosts } — wired once by src/ws-handler.js
let inPass = null, stopped = false;
const st = { passes: 0, letGo: 0, charsLetGo: 0, refused: 0, lastStop: null, lastAt: 0 };

/** The budget IN FORCE now: a leg's seam, else the environment name when set, else the Settings row (off ⇒ 0) → characters, 0 = off */
function budgetNow() {
  if (budgetSet != null) return budgetSet;
  if (ENV_SET) return envBudget;
  let on = true;
  try { on = !(deps && typeof deps.serverSetting === 'function' && deps.serverSetting('chat.historyRelease') === false); } catch { on = true; }
  return on ? SHOWN.HISTORY_BUDGET_DEFAULT : 0;
}
const isOn = () => budgetNow() > 0;

/** The ws-handler hands what the act needs (its sessions' map, the reader factory, the harness registry, the rebuild, the setting
 *  reader, the machines) — once. */
function wire(d) { deps = d && typeof d === 'object' ? d : null; }
const ringOk = (s) => { try { return !!deps && deps.harnessOf(s.backend || 'claude').store?.ringReader === true; } catch { return false; } };
/** r8975 (4): its history can be read back NOW — a conversation on this machine, or on a paired machine whose link is online this
 *  moment (hosts.linkState: never probes); offline or unknown ⇒ held (a copy here is not judged: held either way, the safe side) */
const readable = (s) => { if (!s || !s.host) return true; try { return !!deps && !!deps.hosts && typeof deps.hosts.linkState === 'function' && deps.hosts.linkState(s.host) === 'online'; } catch { return false; } };
/** a conversation's weight: lane lg-rewind's census of that one (its manager's fed characters and its helper views') — never a second count */
const weightOf = (s) => { try { return Number(HW.historyCensus([s]).chars) || 0; } catch { return 0; } };
const residentNow = (sessions) => { try { return Number(HW.historyCensus(sessions.values()).chars) || 0; } catch { return 0; } };
const idOf = (sessions, s) => { for (const [id, x] of sessions) if (x === s) return id; return null; };
const loadBusy = () => { try { const q = LL.stats(); return (q.waiting || 0) > 0 || (q.inMaking || 0) > 0; } catch { return false; } };
const barOf = (s) => SHOWN.letGoBar(s, now(), { floorMs, ringOk: ringOk(s), readable: readable(s), weight: weightOf(s) });

/** r8975 (5): THE FRAME ONLY WHERE IT IS NEWS — the page sockets whose client entry is the one they had before the act (an entry an
 *  attach REPLACED while the rebuild ran was answered under the new epoch: no frame), pages only (a headless sink hears nothing) */
function newsTargets(beforeEntries, clientsNow) {
  const out = [];
  if (!clientsNow || typeof clientsNow.entries !== 'function') return out;
  for (const [ws, e] of clientsNow.entries()) if (ws && ws._headless !== true && beforeEntries.get(ws) === e) out.push(ws);
  return out;
}

/** THE ACT on ONE conversation (its live id `sid`): read the facts, read the ring, read the facts AGAIN in the turn the rebuild starts,
 *  then rebuild from the ring as not loaded and tell its pages. A history LOADED whole or one drawn from its ring that has GROWN past
 *  one ring: the same act. → { done: true, kind, chars, after } | { done: false, why } */
async function releaseHistory(session, sid) {
  if (!deps) return { done: false, why: 'unwired' };
  const bar = () => (stopped ? 'stopping' : deps.activeSessions.get(sid) !== session ? 'ended' : barOf(session));
  let why = bar();
  if (why) return { done: false, why };
  const sm = deps.createSessionMessages(session, sid, { ringOnly: true });   // STAGE B's reader of the output ring alone: no transcript read
  try { await sm.rawAsync(); } catch { return { done: false, why: 'ring-read' }; }
  why = bar();   // 主开发 r8894 (4) / r8979 (c): AGAIN, right before the act — a page may have shown it, a person may have sent, a rebuild may have started
  if (why) return { done: false, why };
  const kind = SHOWN.residentKind(session, weightOf(session)) || 'loaded';
  const beforeEntries = new Map(session.clients && typeof session.clients.entries === 'function' ? session.clients.entries() : []);
  session._historyLoaded = false;   // in the SAME turn the rebuild swaps its new manager in (rebuildHistory's synchronous head)
  session._loadedAt = 0;
  const done = deps.rebuildHistory(session, sid, sm.raw(), { helperResults: typeof sm.helperResults === 'function' ? sm.helperResults() : null, notLoaded: 'not_shown', notLoadedInfo: null });
  try { await done; } catch (e) { journal(`[history-release] ${sid}: the ring rebuild failed (${e && e.message}) — its pages re-attach and load it`); }
  const after = weightOf(session);
  session._ringChars = after; session._ringAt = now();   // r8979: the weight at its draw — it is a candidate again past one ring more
  const frame = JSON.stringify({ type: 'history-let-go', sessionId: sid, epoch: session._normEpoch || null });
  for (const ws of newsTargets(beforeEntries, session.clients)) { try { if (ws.readyState === 1) ws.send(frame); } catch { } }
  return { done: true, kind, after };
}

/** THE PASS: the plan (releaseOrder, on RESIDENT characters), then one act at a time, the facts read again before each; the total
 *  RECOUNTED from the census after each act (r8975 (2)); it stops at the budget, at a load waiting or in the making, at the hub's stop
 *  and at the plan's stops. Single-flight: a tick while it runs starts nothing. → its summary */
async function pass() {
  if (!deps) return { stop: 'unwired' };
  const budget = budgetNow();
  if (!(budget > 0)) return { stop: 'off' };   // r8979 (b): with the switch off nothing of this runs — not even a stamp
  const sessions = deps.activeSessions;
  for (const s of sessions.values()) {
    if (!s || typeof s !== 'object') continue;
    // a loaded history with no load moment and no showing's end (a conversation BORN here — ws-create marks it loaded at its birth):
    // its moment is the first pass that sees it, so the floor counts from then (later, never earlier, than its birth)
    if (s._historyLoaded === true && !(Number(s._loadedAt) > 0) && !(s._shown && Number(s._shown.endAt) > 0)) s._loadedAt = now();
    // a history drawn from its ring by a hidden attach (stage B) that no act stamped: its weight at the first sight is its draw's
    if (s._historyLoaded !== true && s._historyNotLoaded === 'not_shown' && !Number.isFinite(s._ringChars)) { s._ringChars = weightOf(s); s._ringAt = now(); }
  }
  const plan = SHOWN.releaseOrder(sessions.values(), now(), { budget, floorMs, weightOf, ringOk, readable });
  let resident = plan.loadedChars, stop = plan.stop, n = 0;
  if (!stop) {
    for (const s of plan.order) {
      if (stopped) { stop = 'stopping'; break; }
      if (resident <= budget) { stop = 'under'; break; }
      if (loadBusy()) { stop = 'load-line'; break; }
      const sid = idOf(sessions, s);
      if (!sid) continue;
      const was = resident;
      const r = await releaseHistory(s, sid);
      if (!r.done) { st.refused++; continue; }
      resident = residentNow(sessions);   // r8975 (2): RECOUNTED from the census — the figure the System row says
      n++; st.letGo++; st.charsLetGo += Math.max(0, was - resident);
      journal(`[history-release] ${sid}: let go (${r.kind === 'grown' ? 'drawn from its ring again: it had grown past one ring' : 'its whole history'}) — drawn from its output ring until a page shows it; resident histories now ${resident} characters of the budget ${budget}`);
    }
    if (!stop) stop = resident <= budget ? 'under' : 'spent';
  }
  st.passes++; st.lastStop = stop; st.lastAt = now();
  return { stop, letGo: n, resident: Math.max(0, resident), budget, held: plan.heldChars };
}

/** The memory census's minute tick calls this (it never awaits it): one pass at a time; off ⇒ nothing. → the running pass | null */
function tick() {
  if (!deps || stopped || inPass || !isOn()) return inPass;
  inPass = pass().catch((e) => { journal(`[history-release] the pass failed: ${e && e.message}`); return { stop: 'failed' }; }).finally(() => { inPass = null; });
  return inPass;
}
/** r8975 (6): the hub's stop — the pass stops before its next act (server.js's stop line) */
function stop() { stopped = true; }

/** THE SYSTEM WINDOW's two rows from ONE moment (GET /api/sysinfo `historiesOff`, C2's form): the off-screen part over the live
 *  sessions with the floor IN FORCE, the resident figure the pass judges (r8979 (a)) and the budget in force (0 = off) */
function offPart(sessions) {
  const p = SHOWN.offScreenPart(sessions, now(), HW.historyCensus, { floorMs });
  return p ? { ...p, budget: budgetNow() } : null;
}
/** THE CENSUS ROW the memory sampler reads (server.js `histories`): lane lg-rewind's row with its ceiling the budget IN FORCE (r8975
 *  (3)) — enforced by this file's act; off ⇒ no ceiling stated at all (never 256 M when nothing enforces it) */
function census(sessions) {
  const row = HW.historyCensus(sessions);
  const b = budgetNow();
  return b > 0 ? { ...row, ceiling: b, proposed: false } : { ...row, ceiling: null, proposed: false, enforced: null };
}
const stats = () => ({ ...st, budget: budgetNow(), floorMs, running: !!inPass, stopped });
const setBudget = (n) => { budgetSet = n == null ? null : (Number.isFinite(n) && n >= 0 ? n : SHOWN.HISTORY_BUDGET_DEFAULT); return budgetNow(); };
const setFloor = (ms) => { floorMs = Number.isInteger(ms) && ms >= 0 ? ms : SHOWN.OFF_SCREEN_FLOOR_MS; return floorMs; };
const setNow = (fn) => { now = typeof fn === 'function' ? fn : () => Date.now(); };
const setJournal = (fn) => { journal = typeof fn === 'function' ? fn : (line) => { try { console.warn(line); } catch { } }; };
const resetStop = () => { stopped = false; };   // a leg's: the module is one per process

module.exports = { wire, tick, pass, stop, releaseHistory, offPart, census, newsTargets, budgetNow, isOn, stats, setBudget, setFloor, setNow, setJournal, resetStop };
