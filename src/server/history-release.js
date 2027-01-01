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
 *    the budget, when a load waits at the load line or one is in the making, at the hub's stop, and when nothing is left that it may
 *    let go (主开发 r9049 (1): the held part never stops it). Single-flight.
 *  · THE JOURNAL: one line a release — the conversation by its id ONLY (never its title), the kind, the total after; a pass that ends
 *    still over the budget says so by figures only, once until the figure moves by a ring or an hour passes (r9049 (1)).
 *  · ONE SEAM each, read once at load (the load line's form): VIBESPACE_HISTORY_BUDGET (characters; 0 / off = today: nothing let go —
 *    the rollback; a value not read is SAID once) and VIBESPACE_HISTORY_FLOOR_MS (a suite's: the floor in ms, ≥ 1000). In-process:
 *    setBudget / setFloor / setNow for the legs.
 */
const SHOWN = require('../shown-clock.js');
const TF = require('./turn-facts.js');   // PURE: does a turn run there, or may one (not known is not at rest)
const HW = require('../history-weight.js');
const HC = require('../history-census.js');
const { costBegins, costSince } = require('../cost-segments.js');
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
const st = { passes: 0, letGo: 0, charsLetGo: 0, refused: 0, lastStop: null, lastAt: 0, overLines: 0 };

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
const ringOk = (s) => { try { return !!deps && require('./journal-head.js').ringReadable(deps.harnessOf(s.backend || 'claude').store, s); } catch { return false; } };   // B-54e3 the kept head: a store's word, judged per session (a failed keep reads no ring)
/** B-54e3 (主开发 r14394 M2): its store declares that its output ring carries the owed queue record through every cut (claude's chat-ring) */
const queueKept = (s) => { try { return !!deps && deps.harnessOf(s.backend || 'claude').store?.ringKeepsQueue === true; } catch { return false; } };
/** B-54e3 (主开发 r14465 (c)): its store says the older cards of a conversation in the live map are only in the hub's memory (opencode, every ACP store) */
const onlyHere = (s) => { try { return !!deps && require('./journal-head.js').onlyHere(deps.harnessOf(s.backend || 'claude').store, s); } catch { return false; } };   // B-54e3: the store's word, or this session's failed keep
/** r8975 (4): its history can be read back NOW — a conversation on this machine, or on a paired machine whose link is online this
 *  moment (hosts.linkState: never probes); offline or unknown ⇒ held (a copy here is not judged: held either way, the safe side) — and not
 *  one whose copy stands still (B-1309 step A): what ran since that copy was made is in the history alone, and no read brings it back */
const readable = (s) => { if (!s || !s.host) return true; try { return !!deps && !!deps.hosts && typeof deps.hosts.linkState === 'function' && deps.hosts.linkState(s.host) === 'online' && !require('../copy-stands.js').conversation(s.host, s.backend, require('../session-store').getHistorySessionId(s)); } catch { return false; } };
/** a conversation's weight: lane lg-rewind's census of that one (its manager's fed characters and its helper views') — never a second count */
const weightOf = (s) => { try { return Number(HW.historyCensus([s]).chars) || 0; } catch { return 0; } };
const residentNow = (sessions) => { try { return Number(HW.historyCensus(sessions.values()).chars) || 0; } catch { return 0; } };
const yieldTurn = () => new Promise((r) => setImmediate(r));
const idOf = (sessions, s) => { for (const [id, x] of sessions) if (x === s) return id; return null; };
const loadBusy = () => { try { const q = LL.stats(); return (q.waiting || 0) > 0 || (q.inMaking || 0) > 0; } catch { return false; } };
const barOf = (s) => SHOWN.letGoBar(s, now(), { floorMs, ringOk: ringOk(s), readable: readable(s), weight: weightOf(s), ringKeepsQueue: queueKept(s), cardsOnlyHere: onlyHere(s) });

/** r8975 (5) + 主开发 r9049 (2): THE FRAME ONLY WHERE IT IS NEWS — judged by THE ATTACH's OWN STAMP, never by the entry being the same
 *  object: a page socket's newest attach number of this conversation (ws-handler keeps it at the attach's arrival, ws.__attachLatest;
 *  a page's ids rise). A socket whose stamp MOVED during the act attached again and was answered under the new epoch: no frame. Any
 *  other replacement of its entry (a helper view's attach on the same socket, a resize) keeps the stamp: the frame. Pages only (a
 *  headless sink hears nothing). `stamps` = attachStamps(session, sid), taken right before the act */
const stampOf = (ws, sid) => { try { const m = ws && ws.__attachLatest; return m && typeof m.get === 'function' && m.has(sid) ? m.get(sid) : null; } catch { return null; } };
function attachStamps(session, sid) {
  const out = new Map();
  if (session && session.clients && typeof session.clients.keys === 'function') for (const ws of session.clients.keys()) out.set(ws, stampOf(ws, sid));
  return out;
}
function newsTargets(stamps, clientsNow, sid) {
  const out = [];
  if (!clientsNow || typeof clientsNow.keys !== 'function' || !stamps || typeof stamps.has !== 'function') return out;
  for (const ws of clientsNow.keys()) if (ws && ws._headless !== true && stamps.has(ws) && stamps.get(ws) === stampOf(ws, sid)) out.push(ws);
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
  const first = kind === 'grown' && session._historyNotLoaded !== 'not_shown';   // r9049: a manager never drawn since the hub started
  return { done: true, kind, first, after: await fromRing(session, sid, sm) };
}
/** …the act itself, in the turn it is called: the list anew from the ring that `sm` read (null: it could not be read; its file tells all at the next attach), and its pages told → its weight after */
async function fromRing(session, sid, sm) {
  const stamps = attachStamps(session, sid);   // r9049 (2): each page's attach stamp, right before the act
  session._copyMark = null;   // the mark of the paired machine's copy it was drawn from goes with it (B-1309 step A3): what is drawn next has its own
  session._historyLoaded = false;   // in the SAME turn the rebuild swaps its new manager in (rebuildHistory's synchronous head)
  session._loadedAt = 0;
  if (!sm) session._normEpoch = Math.max(Date.now(), (Number(session._normEpoch) || 0) + 1);   // (no rebuild moves it: a page would take the word for one it has heard)
  const done = sm && deps.rebuildHistory(session, sid, sm.raw(), { helperResults: typeof sm.helperResults === 'function' ? sm.helperResults() : null, notLoaded: 'not_shown', notLoadedInfo: null });
  try { await done; } catch (e) { journal(`[history-release] ${sid}: the ring rebuild failed (${e && e.message}) — its pages re-attach and load it`); }
  const after = weightOf(session);   // (the ring stamp is the rebuild's own: normalizers rebuildHistory's not_shown exit, r9049 (3))
  const frame = JSON.stringify({ type: 'history-let-go', sessionId: sid, epoch: session._normEpoch || null });
  for (const ws of newsTargets(stamps, session.clients, sid)) { try { if (ws.readyState === 1) ws.send(frame); } catch { } }
  return after;
}
/** A CHAT THAT NOBODY HAS OPENED SINCE THIS HUB BEGAN, drawn from its output ring as a hidden window draws it (row B-5418): its list is what says which questions wait, and a start has none. Its first page reads it whole, as ever → whether it was drawn */
async function drawUnopened(session, sid) {
  const may = () => !!deps && !stopped && deps.activeSessions.get(sid) === session && !!session._normalizer && !session._historyLoaded && !session._historyNotLoaded && !session._rebuildPromise && ringOk(session);
  if (!may()) return false;
  const sm = deps.createSessionMessages(session, sid, { ringOnly: true }); try { await sm.rawAsync(); } catch { return false; }
  if (!may()) return false;
  try { await deps.rebuildHistory(session, sid, sm.raw(), { helperResults: typeof sm.helperResults === 'function' ? sm.helperResults() : null, notLoaded: 'not_shown', notLoadedInfo: null }); } catch { return false; }
  return deps.activeSessions.get(sid) === session;
}
/** A LIST THAT IS IN PART ANOTHER CONVERSATION'S (row B-8656: a chat was cleared, and the hub takes that step some time after, behind words the new one has said: src/server/window-standing.js `drawnAnew`): the same act, whoever looks at it and
 *  whatever runs. Nothing of the policy is asked, for what stands is not to be read as this one's. Its cost is counted anew from its own results (src/cost-segments.js) → that sum, to be kept, or null: not done */
async function drawAnew(session, sid) {
  const here = () => !!deps && !stopped && deps.activeSessions.get(sid) === session && !!session._normalizer; let sm = null, said = [];
  for (let j = 0; j < 8 && here(); j++) {
    if (session._rebuildPromise) { try { await session._rebuildPromise; } catch { } }   // (one in the making is of the list that goes)
    const ring = ringOk(session) ? deps.createSessionMessages(session, sid, { ringOnly: true }) : null;
    try { if (ring) await ring.rawAsync(); said = ring ? ring.raw() : []; sm = ring; } catch { sm = null; said = []; }
    if (!session._rebuildPromise) break;
  }
  if (!here() || session._rebuildPromise) return null;
  const was = session._normalizer, sum = typeof was.costState === 'function' ? costSince(said) || costBegins(was.costState()) : null;
  if (sum) was.seedCost(sum);   // (the rebuild carries it on)
  await fromRing(session, sid, sm); return sum && session._normalizer.costState();
}

/** THE PASS: the plan (releaseOrder, on RESIDENT characters), then one act at a time, the facts read again before each; the total
 *  RECOUNTED from the census after each act (r8975 (2)); it stops at the budget, at a load waiting or in the making, at the hub's stop,
 *  and when nothing is left that it may let go (主开发 r9049 (1): what is held never stops it — the pass ends «over» and says so).
 *  Its pace: one act, then the loop's turn (the act awaits its ring read and its rebuild). Single-flight. → its summary */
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
    // B-54e3 unit 1 (主开发 r13917): a chat conversation never shown nor drawn since the hub started — its moment, the first pass that sees it
    SHOWN.noteUnseen(s, now());
  }
  const plan = SHOWN.releaseOrder(sessions.values(), now(), { budget, floorMs, weightOf, ringOk, readable, ringKeepsQueue: queueKept, cardsOnlyHere: onlyHere });
  let resident = plan.loadedChars, stop = plan.stop, n = 0;
  if (!stop) {
    for (const s of plan.order) {
      await yieldTurn();   // THE PACE (主开发 r9049 (1)): one act, then the loop's turn — an act over a small ring resolves without one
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
      journal(`[history-release] ${sid}: let go (${r.kind === 'grown' ? (r.first ? 'drawn from its ring: it had grown past one ring since the hub started, never drawn' : 'drawn from its ring again: it had grown past one ring') : 'its whole history'}) — drawn from its output ring until a page shows it; resident histories now ${resident} characters of the budget ${budget}`);
    }
    if (!stop) stop = resident <= budget ? 'under' : 'over';
  }
  if (stop === 'over') sayOver(sessions, budget, resident, n);
  else if (stop === 'under') overSaid = null;   // within the budget again: the next over is news
  st.passes++; st.lastStop = stop; st.lastAt = now();
  return { stop, letGo: n, resident: Math.max(0, resident), budget, held: plan.heldChars };
}

/** 主开发 r9049 (1): what may NOT be let go now, of what is in memory (the plan's held part: shown, running, asking, attaching, recent,
 *  an older page, unreadable, a harness without a ring, a ring-drawn history within one ring) → characters | null */
const heldNow = (sessions, budget) => { try { return SHOWN.releaseOrder(typeof sessions.values === 'function' ? sessions.values() : sessions, now(), { budget: budget > 0 ? budget : 1, floorMs, weightOf, ringOk, readable, ringKeepsQueue: queueKept, cardsOnlyHere: onlyHere }).heldChars; } catch { return null; } };
// A PASS THAT ENDS STILL OVER THE BUDGET SAYS SO (r9049 (1)): the journal, by figures only (never an id), and not again until the
// figure moved by a ring (shown-clock RING_MARGIN) or an hour passed; a pass that ends within the budget makes the next over news
let overSaid = null;   // { resident, at } of the last over line
const OVER_AGAIN_MS = 60 * 60 * 1000;
function sayOver(sessions, budget, resident, n) {
  const t = now();
  if (overSaid && Math.abs(resident - overSaid.resident) < SHOWN.RING_MARGIN && t - overSaid.at < OVER_AGAIN_MS) return false;
  overSaid = { resident, at: t }; st.overLines++;
  journal(`[history-release] still over the budget after a pass: ${resident} characters in memory of the budget ${budget}; ${heldNow(sessions, budget)} of them cannot be let go now (${n} let go in this pass)`);
  return true;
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
 *  sessions with the floor IN FORCE, the resident figure the pass judges (r8979 (a)), the budget in force (0 = off) and what of it
 *  cannot be let go now (r9049 (1): `held`, the plan's own held part; null when off) */
function offPart(sessions) {
  const list = [...(sessions || [])];   // walked twice from one moment: the part and the held figure
  const p = SHOWN.offScreenPart(list, now(), HW.historyCensus, { floorMs });
  const b = budgetNow();
  return p ? { ...p, budget: b, held: b > 0 ? heldNow(list, b) : null } : null;
}
/** THE CENSUS ROW the memory sampler reads (server.js `histories`): lane lg-rewind's row with its ceiling the budget IN FORCE (r8975
 *  (3)) — enforced by this file's act; off ⇒ no ceiling stated at all (never 256 M when nothing enforces it) */
function census(sessions) {
  const row = HW.historyCensus(sessions);
  const b = budgetNow();
  row.window = readLast;   // E8 cut (ii) unit 1: the last walk's answer, with its own moment
  return b > 0 ? { ...row, ceiling: b, proposed: false } : { ...row, ceiling: null, proposed: false, enforced: null };
}

// ── E8 CUT (ii) UNIT 1, THE READING (主开发 r15227 / r15240, row B-54e3) — FIGURES ONLY, NOTHING ACTS ON THEM: the walk is the PURE
// src/history-census.js's; here stand what it asks of one conversation, the loop's turns between its slices, and its last answer.
/** does the manager's own reading say a turn runs → true | false (it read the turn's end) | null (it read neither since it was made: the
 *  judge's ruling B — never the session's running word, which a helper keeps standing, nor its turn-live flag) */
function turnOf(mm) {
  if (mm && mm._turnLive === false && mm._turnNo === 0) return null;   // an ACP agent's manager is made with «false» and counts the turns' starts and ends: none was read
  const v = mm && (typeof mm._turnRunning === 'boolean' ? mm._turnRunning : mm._turnLive);   // codex's word, else claude's and the ACP agents'
  return typeof v === 'boolean' ? v : null;
}
const runWord = (s) => TF.mayRun(s) || s._turnState === 'running';   // letGoBar's own «running»
/** letGoBar with the running word set aside: may the release let it go but for that word? */
const barStill = (s) => SHOWN.letGoBar(Object.create(s, { _isStreaming: { value: false }, _turnUnread: { value: false }, _turnState: { value: 'idle' } }), now(), { floorMs, ringOk: ringOk(s), readable: readable(s), weight: weightOf(s), ringKeepsQueue: queueKept(s), cardsOnlyHere: onlyHere(s) });
/** what holds a conversation now → one word of HC.HOLDS, the first that is true */
function holdOf(s, live) {
  if (SHOWN.shownNow(s)) return 'shown';
  if (SHOWN.askingNow(s)) return 'asking';   // before the turn: a permission or a question stands inside a turn that runs until it is answered
  if (live) return 'running';
  const since = SHOWN.offSince(s);
  if (since == null || now() - since < floorMs) return 'recent';
  if (barOf(s) === null) return 'free';
  return runWord(s) && barStill(s) === null ? 'flag' : 'other';
}
const yes = (fn) => { try { return !!fn(); } catch { return false; } };
/** what the walk asks of ONE conversation (src/history-census.js walk): states and sizes, no name, no id */
function factsOf(s) {
  // a turn runs = the conversation's running word stands and its manager read no end of it (a rollout whose last turn died says no end: the word is down there)
  const mm = s._normalizer, turn = turnOf(mm), said = runWord(s), live = said && turn !== false;
  let label = 'unknown', tail = 0, parsed = 0;
  try { label = String(deps.harnessOf(s.backend || 'claude').label || '') || 'unknown'; } catch { }
  try {
    const SS = require('../session-store.js');
    for (const id of new Set([s.claudeSessionId, s.backendSessionId])) { const n = id ? SS.jsonlTailBytes(String(id)) : 0; if (n > 0) { tail = n; break; } }   // the tails' cache keeps it under one of its two ids
    parsed = SS.ringParsedChars(s);
  } catch { }
  return { hold: holdOf(s, live), live, flagged: said && turn === false, unsaid: said && turn === null, label, lines: !!mm.constructor && mm.constructor.CARD_UUID === true, paired: !!s.host,
    oldPage: yes(() => require('./old-page.js').holds(s)), wordlessAt: (() => { try { return require('./history-floor.js').wordlessSince(s, now()); } catch { return null; } })(), rewind: yes(() => require('./rewind-requests.js').rewindOut(s)), afloat: Array.isArray(mm._afloat) && mm._afloat.length > 0,
    away: !SHOWN.shownNow(s), tail, parsed, kept: [...(mm.olderDues || new Map()).values()].filter((d) => d.c.type === require('../normalizers.js').KEPT_CARD).map((d) => d.c.card) };
}
/** what is known of the file line of a card that says none (src/server/card-lines.js, the one reader of the ids; src/card-homes.js): 'beside' (its record's is known, the card stands elsewhere) | 'lost' (the file has its
 *  record, and no line can come any more: a cut stops at it, src/server/history-floor.js keeper) | 'hub' (no record's) | 'typed' (its line comes with the re-key alone) | 'file' */
function homeOf(m) {
  const CL = require('./card-lines.js'), CH = require('../card-homes.js');
  if (CH.fileLine(m) !== null) return 'beside';
  const row = CH.rowOf(m), stops = row === CH.UNKNOWN || (row.home === 'file' && row.kind !== 'rewound');
  if (stops && !CL.mayLearn(m)) return 'lost';
  return CL.kindOf(m) !== 'file' ? 'hub' : CL.keyPartOf(m.id).startsWith('h:') ? 'typed' : 'file';
}
let readLast = null, readBusy = null, readFailed = false;
/** ONE WALK over the live conversations' cards (a walk still going is joined, never doubled), the loop's turn after each slice; the hub's
 *  stop ends it and keeps the answer before; so does a walk that fails, said once. → its figures (`census` carries them) */
function reading(sessions, opts = {}) {
  if (readBusy) return readBusy;
  readBusy = (async () => {
    const it = HC.walk([...(sessions || [])], { facts: factsOf, weigh: HW.recordWeight, home: homeOf, clock: () => performance.now(), at: now(), ...opts });
    let step = it.next();
    while (!step.done) { await yieldTurn(); if (stopped) return readLast; step = it.next(); }
    return (readLast = step.value);
  })().catch((e) => { if (!readFailed) { readFailed = true; journal(`[history-release] the reading over the cards failed (said once): ${(e && e.code) || 'an error'}`); } return readLast; }).finally(() => { readBusy = null; });
  return readBusy;
}
const stats = () => ({ ...st, budget: budgetNow(), floorMs, running: !!inPass, stopped, overSaid });
const setBudget = (n) => { budgetSet = n == null ? null : (Number.isFinite(n) && n >= 0 ? n : SHOWN.HISTORY_BUDGET_DEFAULT); return budgetNow(); };
const setFloor = (ms) => { floorMs = Number.isInteger(ms) && ms >= 0 ? ms : SHOWN.OFF_SCREEN_FLOOR_MS; return floorMs; };
const setNow = (fn) => { now = typeof fn === 'function' ? fn : () => Date.now(); };
const setJournal = (fn) => { journal = typeof fn === 'function' ? fn : (line) => { try { console.warn(line); } catch { } }; };
const resetStop = () => { stopped = false; overSaid = null; };   // a leg's: the module is one per process

/** 主开发 r12372 M-A (lane hub-loop-stalls, the heap word): the release's OWN bar for one conversation NOW — src/shown-clock.js letGoBar with
 *  this module's ringOk / readable / weight — barOf above, the pass's own (null: it may be let go; 'harness': its agent keeps no ring; 'shown' …).
 *  The heap item names an act only where that act lets weight go. `envHolds()`: the service's environment holds the release off (its budget variable set, 0). */
const envHolds = () => ENV_SET && !(envBudget > 0);
/** 主开发 r12379 (1): is a conversation held by NOTHING BUT A PAGE — the SAME judge read once more with the page set aside (no page shows it,
 *  none attaches, no older page, its showing ended long ago): «may be let go» then, or a reason no window changes (running, asking, a
 *  harness with no ring, …). letGoBar answers its FIRST reason, a page before running or asking: this reading is what «close» may count. */
function freeAt(s, at, { ringOk: rk = false, readable: rd = true, weight = 0, ringKeepsQueue: kq = false, cardsOnlyHere: oh = false } = {}) {
  if (!s || typeof s !== 'object') return false;
  const v = Object.create(s, { _shown: { value: { by: new Set(), endAt: 1 } }, clients: { value: new Map() } });   // a VIEW over the conversation (its own fields untouched)
  return SHOWN.letGoBar(v, at, { floorMs: 0, ringOk: rk, readable: rd !== false, weight, ringKeepsQueue: kq, cardsOnlyHere: oh }) === null;
}
const freeOf = (s) => { try { return freeAt(s, now(), { ringOk: ringOk(s), readable: readable(s), weight: weightOf(s), ringKeepsQueue: queueKept(s), cardsOnlyHere: onlyHere(s) }); } catch { return false; } };
module.exports = { wire, tick, pass, stop, loadBusy, releaseHistory, drawAnew, drawUnopened, offPart, census, newsTargets, attachStamps, budgetNow, isOn, stats, setBudget, setFloor, setNow, setJournal, resetStop, barOf, envHolds, freeAt, freeOf,
  reading, factsOf, homeOf };   // E8 cut (ii) unit 1: the reading over the cards
