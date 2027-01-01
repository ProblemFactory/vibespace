'use strict';
/**
 * A HELPER'S PERMISSION ASK — the ORCH half (lane S1, B-6e95; the PURE model is
 * src/helper-ask.js, the cards are the normalizers' — src/message-manager.js
 * hangs the ask on the helper's Agent card, src/normalizers.js feeds the
 * helper's own view the same control records). Two jobs, both keyed on the
 * PARENT session's normalizer as the one truth:
 *
 *   · THE FOR-YOU INBOX: a helper's ask left unanswered for HELPER_ASK_INBOX_MS
 *     (60 s) is filed ONCE (origin `agent`, action `helper-ask` naming the
 *     request) — the studies' users looked there and read "nothing needs you"
 *     while a helper sat paused for 4–18 minutes. The item is resolved the
 *     moment the ask is settled (answered from either window, withdrawn by the
 *     CLI, or the helper ended), and a restart reconciles the store with the
 *     rebuilt cards (an item whose ask is gone is resolved, never left open).
 *   · WHICH SESSION ANSWERS: a helper's View Log window sends its OWN virtual
 *     id (`sub-<tool_use_id>`); the answer belongs on the PARENT's stdin (the
 *     CLI's request ids are process-wide — measured: the helper resumed 1.1 s
 *     after a control_response on the parent's stdin).
 *
 *   · A SESSION THAT IS GONE (verify r1): the kill path and the exit path call
 *     `forget(session)` — its timers die with it (a 60 s timer armed before a
 *     kill used to fire on the dead normalizer and file an item for a session
 *     nobody can answer in), every open helper-ask item of it is resolved (a
 *     helper that no longer exists waits for nobody), and a late sync is a
 *     no-op.
 *   · A STALE ANSWER (verify r1): `settledState(session, requestId)` = what
 *     the PARENT's normalizer already knows about the request — answered from
 *     the other window, withdrawn by the CLI (control_cancel_request), its
 *     — so the ws case writes NOTHING to stdin for it (measured before the fix:
 *     a second control_response for one request id, an allow after a
 *     withdrawal) and says so; an UNKNOWN request passes (a request older than
 *     the buffer is still the CLI's to answer), and so does a helper card's
 *     DERIVED `ended` (a guessed close — the CLI decides).
 *   · A QUESTION STANDS WITHOUT ITS CARD (B-54e3 unit 6): an ask held with no
 *     card (its helper's call is not in the list) is filed, answered and judged
 *     as one on a card (`helperAskAt`); and WHAT BECAME OF REQUEST X is kept
 *     after its card has gone (`ends`: the last KEPT_ENDS_MAX requests seen
 *     waiting and settled here, or answered through here) — a second reply to a
 *     settled question says settled, and writes nothing. A request nobody here
 *     ever saw still passes, and one that waits again has no kept end: a
 *     question never becomes unanswerable. NOTHING OF IT IS SAVED: over a
 *     restart the wrapper's own ring says what was answered (it keeps every
 *     answer it was handed), so an answer lost on its way leaves its question
 *     waiting, as it does for the agent.
 *
 * State lives in a WeakMap keyed by the live session object (timers are a
 * statement about this process; the store is the durable half). Installed once
 * by server.js; before install every call is a no-op (the suites that build a
 * normalizer alone never file).
 */
const H = require('../helper-ask.js');
const { setAsksObserver, redrawAsk } = require('../normalizers');
const { answerPermission } = require('./permission-answer'); // THE one permission answer (lane J r2) — written only after the table says so
const { takeBack, nthAct, modeSwitched, takesNow } = require('./input-road.js');   // an Allow that has not gone yet: a Deny on the same question takes its place (主开发 r15374)
const { answerFromRecord } = require('../agent-tool-rules.js'); // verify r6 F6: the answer's input + updates derived from the server's own record
const { PLAN_TOOLS } = require('../main-ask.js');
const OVER = require('./main-asks.js');   // when a question of before a start is over (`settledOf`)
const WHO = require('./who-asks.js');
const pressed = new Set();   // who hears of a person's press that went: (session, { requestId, approved, record })
const ACTS = require('./who-acts.js'), { noteAnswer, owes } = require('./mode-notes.js');   // the book of decisions: who answered, and what

let syncAtRead = new WeakSet();   // B-44f3: the sessions whose sync waits for For you's read (one waiter each; a new install starts empty)
let deps = null;               // { userTodos, sessionKeyFor, activeSessions, log, persistAskedAt, road, broadcast }
const perSession = new WeakMap(); // session → Map<requestId, {timer, filed}>
const forgotten = new WeakSet();  // sessions the kill / exit path ended — a late sync files nothing
const KEPT_ENDS_MAX = 100;        // B-54e3 unit 6: how many ends a conversation keeps, the oldest out first
const ends = new WeakMap();       // session → Map<requestId, {state, helper}>: what became of the requests that waited here (state: a settled one of THE TABLE)
const waited = new WeakMap();     // session → Map<requestId, is it a helper's>: the requests waiting at the last sync, main and helpers' — one that left has an end
const restored = new WeakMap();   // session → Map<requestId, it waits since>: the clocks a restart brought back, until the history that holds their questions is read
const onTheWay = new WeakMap();   // B-54e3 (主开发 r15349): session → Map<requestId, the state its answer gives>: answers no bridge has taken yet

/** `road` ({activeSessions, reattachLocalPty, ptyQuietSince}) = the bridge an answer goes by (src/server/input-road.js); `broadcast(session, id,
 *  frame)` = every window of a conversation. Without them (a suite) an answer is written at once and nobody is told of one not taken. */
function install({ userTodos = null, sessionKeyFor = null, activeSessions = null, log = console, persistAskedAt = null, road = null, broadcast = null } = {}) {
  deps = { userTodos, sessionKeyFor, activeSessions, log, persistAskedAt, road, broadcast };
  syncAtRead = new WeakSet();
  setAsksObserver((session) => sync(session));
  return { sync, sessionForAnswer, reconcileAll, forget, settledState, answerFrame };
}

const helperAsksOf = (session) => {
  const mm = session && session._normalizer;
  if (!mm || typeof mm.pendingAsks !== 'function') return [];
  try { return mm.pendingAsks().filter((a) => a.kind === 'helper'); } catch { return []; }
};
/** a helper's ask by its request id, wherever it stands — on its call's card, or held with none (B-54e3 unit 6) → {ask, card | null} | null */
function helperAskAt(mm, requestId) {
  const hit = mm && requestId != null && typeof mm.helperAskById === 'function' ? mm.helperAskById(requestId) : null;
  if (hit) return hit;
  const held = mm && requestId != null && typeof mm.heldAskById === 'function' ? mm.heldAskById(requestId) : null;
  return held ? { ask: held, card: null } : null;
}

// ── WHAT BECAME OF REQUEST X (B-54e3 unit 6) ──
/** the session meta's clocks: as a restart brought them back, and from the first sync on as THIS hub wrote them — {requestId: it waits since} */
const savedOf = (session) => (session._helperAskedAt && typeof session._helperAskedAt === 'object' ? session._helperAskedAt : {});
function endsOf(session) { let m = ends.get(session); if (!m) ends.set(session, m = new Map()); return m; }
function keepEnd(session, rid, state, helper) {
  if (state == null || H.isWaiting(state)) return;
  const m = endsOf(session);
  m.delete(rid);
  m.set(rid, { state, helper });
  while (m.size > KEPT_ENDS_MAX) m.delete(m.keys().next().value);
}
const waitedOf = (session) => waited.get(session) || new Map(Object.keys(savedOf(session)).map((rid) => [rid, true]));
/** at every sync: a request that left the waiting list keeps its end — the state its card (or its held ask) has now, nothing when that is
 *  not known; one that waits (again) has none. A rebuild in flight shows an answered ask waiting until its queue is drained: nothing is
 *  taken back then. */
function noteEnds(session) {
  const now = new Map(H.chipAsksOf(session).map((a) => [String(a.requestId), a.kind === 'helper']));
  for (const [rid, helper] of waitedOf(session)) if (!now.has(rid)) keepEnd(session, rid, stateHere(session, rid), helper);
  if (!session._rebuildQueue) for (const rid of now.keys()) endsOf(session).delete(rid);
  for (const rid of notReadYet(session, now).keys()) now.set(rid, true);   // its clock says it waits, its history is not read yet: it still does
  waited.set(session, now);
}
/** an answer was WRITTEN through this door: its end is kept at once — its echo may wait behind a rebuild. Only for a request known here (its
 *  card or held ask, or seen waiting): an id nobody saw may begin again with another process. Never throws. */
function keepAnswered(session, requestId, known, approved) {
  try {
    const rid = String(requestId), w = waitedOf(session);
    if (known == null && !w.has(rid)) return;
    const after = stateHere(session, rid);
    const state = after != null && !H.isWaiting(after) ? after : H.askTransition(H.ASK_INITIAL, approved ? 'press-allow' : 'press-deny').state;
    keepEnd(session, rid, state, !!helperAskAt(session._normalizer, rid) || w.get(rid) === true);
    if (known == null && !session._rebuildQueue) sync(session);   // a question whose history is not read yet: its answer moves no card, so nothing else closes its item
  } catch (e) { deps?.log?.warn?.(`[helper-ask] the answer's end not kept — ${e && e.message}`); }
}
/** AFTER A RESTART, BEFORE THE HISTORY IS READ (its manager was never handed the saved map: rebuildHistory does that): the waiting requests
 *  the RESTORED map names are not known here yet, so nothing is said of them — a live ask's sync neither closes their items nor drops their
 *  clocks. Only the restored ones (taken at the first sync, before it writes): a conversation born in this hub never rebuilds, so «never
 *  handed the map» alone held every clock this process wrote, and an answered question's item stood open. One answered meanwhile, from an
 *  open page, has its end: it is not unread. */
function notReadYet(session, live) {
  const mm = session._normalizer;
  if (!mm) return new Map();
  if (!restored.has(session)) restored.set(session, new Map(Object.entries(savedOf(session))));
  if (mm._askedAt !== undefined) { const was = restored.get(session); OVER.settledOf(session, was, live, { helper: true }); OVER.lookAgain(session, was, sync); }   // (drawn: but one that went out of a ring that was cut is not over by that, row B-5418)
  return new Map([...restored.get(session)].filter(([rid]) => !live.has(rid) && !endsOf(session).has(rid)));
}

const LIES = (session, rid) => require('./team-approvals.js').current().forTray(session, rid);
const idOf = (session) => (session && session._webuiId) || null;
function keyOf(session) {
  if (!deps || typeof deps.sessionKeyFor !== 'function') return null;
  try { return deps.sessionKeyFor(session, idOf(session)); } catch { return null; }
}

function fileItem(session, ask) {
  const { userTodos, log } = deps || {};
  const key = keyOf(session);
  if (!userTodos || !key) return false;
  try {
    const asked = (helperAskAt(session._normalizer, ask.requestId) || {}).ask || {};   // the waiting list's row names the question; what it asks for is on the question itself (its card's, or held with none)
    const it = WHO.named(H.inboxItemFor({ ...ask, input: asked.input, description: asked.description }, { label: ask.label || '', sessionId: idOf(session) }), session, idOf(session), { of: true });   // (its first line names the helper, which the person never opened)
    // lane ui-needs-a-button (reader follow-up #1): an item the PERSON hid for this request («Stop reminding (the conversation stays
    // paused)») IS its filing — a re-file would reopen it (the store reopens a closed copy), and a restart forgets `e.filed`
    const mine = (x) => x && x.action && it.action && x.action.type === it.action.type && String(x.action.requestId) === String(it.action.requestId);
    if (typeof userTodos.hiddenFor === 'function' && (userTodos.hiddenFor(key) || []).some(mine)) return true;
    // B-54e3 unit 6: …and so does an OPEN one: an ask filed with no card («A helper …») has its helper's name once a card adopts it, and
    // the store is idempotent by its words — after a restart the same request would be filed twice (main-asks' rule)
    const open = typeof userTodos.forSession === 'function' ? userTodos.forSession(key) || [] : [];
    if (open.some(mine)) return true;
    // …and one with these very words that stands for a question of a history not read yet is not taken from it: it stands for both, and this
    // one has it when that one ends (resolveItems' twin)
    const unread = notReadYet(session, new Map());
    if (open.some((x) => x && x.text === it.text && x.action && unread.has(String(x.action.requestId)))) return true;
    userTodos.add(key, { ...it, origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', sessionName: session.name || session.webuiName || null });
    log?.log?.(`[helper-ask] ${idOf(session)}: ${ask.label || 'a helper'} waits for approval (${ask.toolName}) — filed in For you`);
    return true;
  } catch (e) { log?.warn?.(`[helper-ask] inbox item not filed — ${e && e.message}`); return false; }
}

/** Resolve every OPEN helper-ask item of this session whose request no longer
 *  waits. `live` = a Map requestId → the waiting ask (or a Set of ids — the
 *  forget path passes an empty one).
 *  ONE ITEM, MANY REQUESTS (verify r2, measured): the store is idempotent BY
 *  TEXT per session, so two waiting asks with the same words — one helper's
 *  PARALLEL tool calls (two WebFetch in one turn), two helpers with one
 *  description — share ONE item, re-pointed at the newest request. When that
 *  request settled, the item was resolved while its twin still waited (the
 *  pointer gone, the helper blocked — round 1's M1 class). An item whose own
 *  request is gone is now RE-POINTED at a live twin with the same words and
 *  stays open; it is resolved only when no request with its words waits.
 *  B-54e3 unit 6: a twin adopted since has a name in its words now, the item
 *  they shared has none — the twin, once its minute is over, is filed by its own
 *  words, then that item is resolved; one that has an item of its own already
 *  takes no other's. A request a history not read yet may still hold (`unread`) closes nothing. */
function resolveItems(session, live, st = null, now = Date.now()) {
  const { userTodos, log } = deps || {};
  const key = keyOf(session);
  if (!userTodos || !key || typeof userTodos.forSession !== 'function') return 0;
  const waiting = live instanceof Map ? live : new Map([...(live || [])].map((rid) => [String(rid), null]));
  const unread = forgotten.has(session) ? new Map() : notReadYet(session, waiting);
  const textOf = (ask) => { try { return H.inboxItemFor(ask, { label: ask.label || '' }).text; } catch { return null; } };
  let n = 0;
  const items = () => (userTodos.forSession(key) || []).filter((y) => y && y.action && y.action.type === 'helper-ask');
  for (const it of items()) {
    const a = it.action;
    if (waiting.has(String(a.requestId)) || unread.has(String(a.requestId))) continue;
    const own = (x) => items().some((y) => String(y.action.requestId) === String(x.requestId));
    const due = (x) => !!(st && (st.get(String(x.requestId)) || {}).filed) || H.inboxDueAt(x.at || now) <= now;
    const twin = [...waiting.values()].find((x) => x && !own(x) && (textOf(x) === it.text || (due(x) && textOf({ ...x, label: '' }) === it.text)));
    if (twin && fileItem(session, twin)) {
      if (st) { const e = st.get(String(twin.requestId)) || { timer: null, filed: false, at: twin.at || now }; if (e.timer) { clearTimeout(e.timer); e.timer = null; } e.filed = true; st.set(String(twin.requestId), e); }
      if (textOf(twin) === it.text) continue;
    }
    try { userTodos.setStatus(it.id, 'done', 'agent'); n++; } catch (e) { log?.warn?.(`[helper-ask] inbox item ${it.id} not resolved — ${e && e.message}`); }
  }
  return n;
}

/** THE ONE RECONCILIATION: the parent's pending helper asks vs the timers and
 *  the store. Called by the normalizer gate whenever the pending set changed,
 *  after a rebuild, and at attach. Never throws. */
function sync(session, now = Date.now()) {
  if (!deps || !session || forgotten.has(session)) return;
  try {
    noteEnds(session);   // B-54e3 unit 6
    const asks = helperAsksOf(session);
    const live = new Map(asks.map((a) => [String(a.requestId), a]));
    const st = perSession.get(session) || new Map();
    perSession.set(session, st);
    for (const [rid, e] of st) {
      if (live.has(rid)) continue;
      if (e.timer) clearTimeout(e.timer);
      st.delete(rid);
    }
    // RESOLVE BEFORE FILING (verify r2): the store caps a session at 20 open
    // items, so an ask past the cap waits for room — resolving the settled ones
    // first gives it that room in THIS sync, not one answer late
    resolveItems(session, live, st, now);
    for (const [rid, a] of live) {
      const e = st.get(rid) || { timer: null, filed: false, at: a.at || now };
      st.set(rid, e);
      if (e.filed) continue;
      const at = LIES(session, rid); if (at && at.with !== 'person') { if (e.timer) { clearTimeout(e.timer); e.timer = null; } continue; }   // (row B-5418: whoever leads its team has it, src/server/team-approvals.js)
      const fire = () => {
        if (e.timer) { clearTimeout(e.timer); e.timer = null; }
        // a session that is gone waits for nobody (the kill / exit path forgets it; this is the belt to that brace)
        if (forgotten.has(session) || (deps.activeSessions && idOf(session) && deps.activeSessions.get(idOf(session)) !== session)) return;
        // still waiting? (the ask may have been settled while the timer ran — the store is told only about a live ask)
        const still = helperAsksOf(session).find((x) => String(x.requestId) === rid);
        if (still && !e.filed && (LIES(session, rid) || { with: 'person' }).with === 'person' && H.askTransition(H.ASK_INITIAL, 'timer').effects.includes('file-item')) e.filed = fileItem(session, still); // the table's timer row on `asked`
        // B-44f3 (the first read's nit): For you held unread refused the filing — the ask is filed at its read (a sync then), never left
        // unfiled until some later change of the asks
        if (still && !e.filed) { const ut = deps && deps.userTodos; if (ut && typeof ut.isHeldUnread === 'function' && ut.isHeldUnread() && typeof ut.whenRead === 'function' && !syncAtRead.has(session)) { syncAtRead.add(session); ut.whenRead(() => { syncAtRead.delete(session); sync(session); }, "a helper's ask"); } }   // ONE waiter a session (a long hold never grows the list)
      };
      // a sync is also a TICK: an ask already due is filed now (the timer is the idle path)
      const wait = at && at.moved ? 0 : Math.max(0, H.inboxDueAt(e.at) - now);
      if (wait === 0) fire();
      else if (!e.timer) { e.timer = setTimeout(fire, wait); if (e.timer.unref) e.timer.unref(); }
    }
    persistAskedAt(session, st);
  } catch (e) { deps.log?.warn?.(`[helper-ask] sync failed — ${e && e.message}`); }
}

/** THE 60 s CLOCK SURVIVES A RESTART (verify r3; round 1's F8): each waiting
 *  ask's first-seen instant rides the session meta (`helperAskedAt`, beside
 *  `taskRecords`) — a rebuild stamps the ask with it, so an ask already 60 s
 *  old at boot is filed by the first sync instead of waiting another minute.
 *  Written only when the map changed. */
function persistAskedAt(session, st) {
  if (!deps || typeof deps.persistAskedAt !== 'function') return;
  const map = Object.fromEntries(notReadYet(session, st));   // B-54e3 unit 6: a clock whose history is not read yet stays
  for (const [rid, e] of st) if (e && Number.isFinite(e.at) && e.at > 0) map[rid] = e.at;
  // verify r4: the "changed?" key is ORDER-INSENSITIVE — the live map is inserted in arrival order,
  // the rebuilt one in the pending list's order (by `at`, then card index), so two asks that
  // arrived in one tick swapped places after a restart and every boot wrote an unchanged map
  const keyOf = (m) => JSON.stringify(Object.keys(m || {}).sort().map((k) => [k, m[k]]));
  const key = keyOf(map);
  // the last persisted map is the meta's (a restored session) or the last write's — a session that
  // never had a helper ask writes nothing at attach (every session syncs after its rebuild)
  const prevKey = session._helperAskedAtKey != null ? session._helperAskedAtKey : keyOf(session._helperAskedAt && typeof session._helperAskedAt === 'object' ? session._helperAskedAt : {});
  if (prevKey === key) { session._helperAskedAtKey = key; return; }
  session._helperAskedAtKey = key;
  session._helperAskedAt = map;
  try { deps.persistAskedAt(session, map); } catch (e) { deps.log?.warn?.(`[helper-ask] askedAt not persisted — ${e && e.message}`); }
}

/** After a restart: every live session reconciles once its cards exist (an
 *  item filed before the restart whose ask has since settled is resolved). */
function reconcileAll() {
  if (!deps || !deps.activeSessions) return;
  for (const [, s] of deps.activeSessions) if (s && s._historyLoaded) sync(s);
}

/** THE SESSION IS GONE (the kill path, the exit path): its timers are cleared,
 *  every open helper-ask item of it is resolved, and a late sync is a no-op.
 *  Returns how many items were resolved. Never throws. */
function forget(session) {
  if (!session) return 0;
  forgotten.add(session);
  const st = perSession.get(session);
  if (st) { for (const e of st.values()) if (e && e.timer) clearTimeout(e.timer); perSession.delete(session); }
  if (!deps) return 0;
  // the table's parent-end row on `asked`: the effect is resolve-item (never a write)
  if (!H.askTransition(H.ASK_INITIAL, 'parent-end').effects.includes('resolve-item')) return 0;
  try { return resolveItems(session, new Set()); } catch (e) { deps.log?.warn?.(`[helper-ask] forget failed — ${e && e.message}`); return 0; }
}

/** What this session already knows about `requestId`, in THE TABLE's vocabulary
 *  (src/helper-ask.js ASK_STATES): a helper's ask by `askState` (its own record,
 *  else `ended` when its helper card carries a REAL terminal status — verify r3:
 *  r1 let a derived end pass "for the CLI to decide", but a helper that is over
 *  by task_notification / a killed patch / its Agent result holds no request, and
 *  the level set's soft close is `level-drop`, not `ended`), a main card by its
 *  resolution (`asked` while it waits; a census word that is no table state —
 *  `stopped` — by its result event: `allowed`); null when the request is UNKNOWN here
 *  (then the CLI decides — an answer for a request older than the buffer must
 *  still reach it). Never throws.
 *  B-54e3 unit 6: what the cards (and the asks held with none) say, `stateHere`,
 *  comes first; a request they do not know, or still show waiting while a rebuild
 *  holds its answer's echo back, is judged by its kept end. */
const mainCardState = (w) => (H.ASK_STATES.includes(w) ? w : Object.prototype.hasOwnProperty.call(H.RESULT_EVENT_OF, w) ? H.askTransition(H.ASK_INITIAL, H.RESULT_EVENT_OF[w]).state : null);
function settledState(session, requestId) {
  if (!session || requestId == null) return null;
  const here = stateHere(session, requestId), given = onTheWay.get(session)?.get(String(requestId)) || null;   // B-54e3: an answer waits for a bridge — the question is answered for everybody, its card still open
  if (here != null && !(H.isWaiting(here) && (session._rebuildQueue || given))) return here;
  if (given) return given;
  const kept = endsOf(session).get(String(requestId));
  return kept ? kept.state : here;
}
function stateHere(session, requestId) {
  const mm = session._normalizer;
  if (!mm) return null;
  const rid = String(requestId);
  try {
    const hit = helperAskAt(mm, rid);
    if (hit) return H.askState(hit.ask, hit.card);
    const list = Array.isArray(mm.messages) ? mm.messages : [];
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i] && list[i].permission;
      // a main card's own resolution in the table's vocabulary (claude / codex / ACP all write allowed|denied); a CENSUS word
      // that is no table state reads through the census's own result event (RESULT_EVENT_OF, the mapping message-manager uses —
      // lane cli-2-1-314-records r2: `stopped`, allowed and then cut off while it ran, is `allowed` here: the CLI has its answer,
      // a second press writes nothing); a harness word the table does not know is NOT ours to judge (null: the CLI decides — never a throw here)
      if (p && p.requestId != null && String(p.requestId) === rid) return !p.resolved ? H.ASK_INITIAL : mainCardState(String(p.resolved));
    }
  } catch { }
  return null;
}

/** THE SERVER'S OWN RECORD of a pending request (verify r6 F6): `{input, suggestions, options, kind, toolName}`
 *  from the normalizer that raised the card — a helper's ask on its parent card (or still held as an orphan), a
 *  main card, or a card in one of the session's helper views — else null (unknown here: the CLI decides). The
 *  input is the request's OWN (`control_request.request.input`, never the tool_use record), so what the answer
 *  runs is what the CLI asked about. Never throws. */
function recordOf(session, requestId) {
  if (!session || requestId == null) return null;
  const rid = String(requestId);
  const shape = (p) => ({ input: p.input, suggestions: p.suggestions, options: p.options, kind: p.kind, toolName: p.toolName, method: p.method, questions: p.questions });   // (the last two: what a program of another kind asks by, and its question: whoever keeps what was refused knows the step by them, src/team-approval.js matterOf)
  const inCards = (mm) => {
    const list = mm && Array.isArray(mm.messages) ? mm.messages : [];
    for (let i = list.length - 1; i >= 0; i--) { const p = list[i] && list[i].permission; if (p && p.requestId != null && String(p.requestId) === rid) return p; }
    return null;
  };
  try {
    const mm = session._normalizer;
    const hit = helperAskAt(mm, rid);
    if (hit) return shape(hit.ask);
    const p = inCards(mm);
    if (p) return shape(p);
    if (session._subNormalizers) for (const sub of session._subNormalizers.values()) { const q = inCards(sub); if (q) return shape(q); }
    // an ask that arrived before its tool card (message-manager's stash): no button draws it yet, but a crafted
    // frame could still name it — the request's own record answers it all the same
    if (mm && mm._askStash) for (const raw of mm._askStash.values()) {
      if (raw && raw.request_id != null && String(raw.request_id) === rid && raw.request) return shape({ input: raw.request.input || {}, suggestions: raw.request.permission_suggestions || [], toolName: raw.request.tool_name, kind: raw.request.tool_name === 'AskUserQuestion' ? 'user_input' : undefined });
    }
  } catch { }
  return null;
}

// ── AN ANSWER THAT WAITS FOR A BRIDGE (B-54e3, 主开发 r15349; src/server/input-road.js) ──
/** Which call this id asks about now: a harness whose ids begin again with its process gives an old id to another call. null = not known here. */
function callOf(session, requestId) {
  const mm = session._normalizer, rid = String(requestId);
  try {
    const hit = helperAskAt(mm, rid);
    if (hit) return hit.ask.toolUseId || null;
    const list = mm && Array.isArray(mm.messages) ? mm.messages : [];
    for (let i = list.length - 1; i >= 0; i--) { const m = list[i]; if (m && m.permission && m.permission.requestId != null && String(m.permission.requestId) === rid) return m.toolCallId || m.id || null; }
  } catch { }
  return null;
}
function noteOnTheWay(session, requestId, approved) {
  if (!onTheWay.has(session)) onTheWay.set(session, new Map());
  onTheWay.get(session).set(String(requestId), H.askTransition(H.ASK_INITIAL, approved ? 'press-allow' : 'press-deny').state);
}
/** The road's words about ONE answer. Until one comes nothing here moves: the card, its For-you item and the record stand as the question left
 *  them, and only a second press is refused (settledState; a Deny over a waiting Allow takes its place). `still` is asked just before it goes. Not taken ⇒ the cards are drawn again and
 *  every window of the conversation is told why, by the road a refused press has; the takeover's own deny (`serverDeny`) is nobody's press:
 *  its card opens and nothing is said. */
function endsOfAnswer({ id, session }, data, { serverDeny, sent }) {
  const rid = String(data.requestId), call = callOf(session, rid);
  const over = () => { onTheWay.get(session)?.delete(rid); };
  const notTaken = (code, state, words) => {
    over();
    redrawAsk(session, rid);
    if (serverDeny || !deps || typeof deps.broadcast !== 'function') return;
    for (const sessionId of new Set([id, data.sessionId || id])) deps.broadcast(session, id, { type: 'error', scope: 'action', code, sessionId, requestId: data.requestId, settled: state, error: words, message: words });
  };
  return {
    still: () => { const st = stateHere(session, rid), now = callOf(session, rid); return (st == null || H.isWaiting(st)) && (!call || !now || now === call); },
    sent: () => { over(); sent(); },
    taken: (why) => { over(); if (why !== 'replaced') redrawAsk(session, rid); },   // an Allow that had not gone, off: by a Stop ⇒ its question is open again and the person's to answer until the turn ends; by a Deny ⇒ that one speaks for the card
    gone: () => { const st = stateHere(session, rid), v = H.answerVerdict(st == null || H.isWaiting(st) ? 'unknown' : st); notTaken(v.code, v.state, v.words); },   // still waiting = its id asks about another call now
    lost: (why) => { if (why === 'process-ended') { const v = H.answerVerdict('parent-ended'); notTaken(v.code, v.state, v.words); } else notTaken('permission-undelivered', 'undelivered', H.answerRefusalWords('undelivered')); },
  };
}

/** THE ws `permission-response` case, as one lookup (verify r3): which live
 *  session answers (sessionForAnswer — a helper View Log's frame reaches the
 *  parent), what that session knows (settledState), and what the TABLE says a
 *  press does from that state (answerVerdict: write from `asked` / unknown,
 *  refuse by code otherwise). Only then answerPermission writes the ONE frame.
 *  Returns `{ok:true, state, payload}` (`held:true` = it waits for a bridge, B-54e3: `endsOfAnswer`) or `{ok:false, code, state, words, why}` —
 *  the ws case sends the refusal to the window that pressed the button (its card
 *  flipped itself optimistically; silence would be a lie). The SAME lookup
 *  answers the browser takeover's stale sweep (src/server/mounts-plugins-wiring.js
 *  — `serverDeny: true` keeps the sweep's own `denyMessage`, browser_paused, the
 *  card's words after a restart); a CLIENT frame never spells the deny's text
 *  (stripped, as before). `wentLater` = told when an answer that waited (`held`) has gone, its card settled: the
 *  sweep's mark on the card belongs to a deny the program was given, never to one that may still be lost. */
function answerFrame(data, { activeSessions = deps && deps.activeSessions, adapterRegistry, feedLive } = {}, { serverDeny = false, wentLater = null } = {}) {
  const target = sessionForAnswer(data, activeSessions);
  if (target && !data.approved) takeBack(target.session, 'replaced', data.requestId);   // nothing was given yet: the Deny takes its place. The other way round the first press wins (settledState)
  const state = target ? settledState(target.session, data.requestId) : 'unrouted';
  const v = H.answerVerdict(state);
  if (!v.write) return { ok: false, code: v.code, state: v.state, words: v.words, why: v.words };
  // verify r6 F6: WHAT the answer runs comes from THIS server's record of the request (answerFromRecord) — the
  // client's frame says only which answer (allow / deny / always / an ACP option / a question's answers)
  const shaped = serverDeny ? { ok: true, data: { ...data } } : answerFromRecord(recordOf(target.session, data.requestId), { ...data, denyMessage: undefined });
  const record = pressed.size ? recordOf(target.session, data.requestId) : null;   // …and what was asked, for whoever hears of the press (`onPressed`)
  if (!shaped.ok) { redrawAsk(target.session, data.requestId); const words = `This answer was not sent: ${shaped.why}. Nothing was sent.`; return { ok: false, code: 'permission-mismatch', state: v.state, words, why: words }; }
  let held = false;
  const ownPlan = !serverDeny && ownPlanAsk(target.session, data.requestId);   // read at the press, while its card stands
  const turnsTo = serverDeny ? null : switchOn(shaped.data), at = Date.now();   // 主开发 r15793: the mode this card's own update switches the run to, where the answer accepts it. `at` = when the person answered: a mode pressed before that and confirmed after it is the older act (r15807)
  const nth = nthAct();   // …and its place among the person's acts, by no clock (row B-b79a)
  const who = serverDeny ? ACTS.hub('browser-paused') : ACTS.kept(), via = ACTS.door(), rec = recordOf(target.session, data.requestId);   // whose answer it is, and what was asked: for the book of decisions, which hears of it when it WENT, and the card may be gone by then
  const went = () => {   // B-54e3 unit 6: a second reply says settled from here on, its card there or not
    keepAnswered(target.session, data.requestId, state, !!shaped.data.approved);
    noteAnswer(target.session, target.id, { approved: shaped.data.approved === true, tool: rec && rec.toolName, input: rec && rec.input, updates: shaped.data.permissionUpdates, folder: data.folder === true }, { who, via, ask: data.requestId });
    if (ownPlan) target.session._planWho = who;
    if (ownPlan) target.session._planAllowed = shaped.data.approved === true ? at : false;   // 主开发 r15159: the person's word on the plan, noted when it WENT (r15727): one that waits may be taken off by a Stop or never arrive, and a «plan» left after that was left by the CLI alone
    if (turnsTo) target.session._modeAccepted = { mode: turnsTo, at, who };   // …and the program's bare word naming THAT mode is the run's mode (claude-stream-json): a person's act stands behind it. An answer taken off or lost notes nothing
    if (ownPlan || turnsTo) owes(target.session, target.id);
    if (turnsTo) modeSwitched(target.session, nth, turnsTo);   // …and another mode picked before it that still waits is not sent after it, but for a narrower one (row B-b79a)
    if (held) wentLater?.();
    if (!serverDeny) for (const fn of pressed) { try { fn(target.session, { requestId: String(data.requestId), approved: shaped.data.approved === true, record }); } catch (e) { deps?.log?.warn?.(`[helper-ask] whoever hears of a press failed — ${e && e.message}`); } }
  };
  const told = endsOfAnswer(target, data, { serverDeny, sent: went });
  const res = answerPermission(target.session, shaped.data, { adapterRegistry, feedLive, road: deps && deps.road, sessionId: target.id, told });
  if (!res || !res.ok) { redrawAsk(target.session, data.requestId); const words = `This answer did not reach the agent: ${(res && res.why) || 'no running session holds this request'}. Nothing was sent.`; return { ok: false, code: 'permission-unrouted', state: 'unrouted', words, why: words }; }
  held = !!res.held;
  if (held) noteOnTheWay(target.session, data.requestId, !!shaped.data.approved);
  return { ok: true, state: v.state, payload: res.payload, ...(held ? { held } : {}) };
}

/** The mode an accepted card switches the run to: the last `setMode` of the updates the answer carries (this server's record of what the card offered,
 *  answerFromRecord — never the client's list), else null: a Deny and a plain Allow carry none */
const switchOn = (d) => (d.approved === true && Array.isArray(d.permissionUpdates) ? d.permissionUpdates.filter((u) => u && u.type === 'setMode' && typeof u.mode === 'string' && u.mode).map((u) => u.mode).pop() || null : null);

/** 主开发 r15159: is this request the MAIN conversation's own plan (a card of its chat, never a helper's)? A person's allow of it — this road
 *  alone, never a rule's or the bypass door's answer — is what lets the mode the CLI goes on in replace a saved «plan» (claude-stream-json) */
function ownPlanAsk(session, requestId) {
  const rid = String(requestId), list = session._normalizer && Array.isArray(session._normalizer.messages) ? session._normalizer.messages : [];
  return list.some((m) => m && m.permission && m.permission.requestId != null && String(m.permission.requestId) === rid && PLAN_TOOLS.includes(m.permission.toolName));
}

/** Does this live session know the request — a helper's ask on its parent
 *  card, an ORPHAN ask (no card adopted it yet), one whose end is kept (its
 *  card has gone: a late reply from a View Log hears «settled»), a main card, or
 *  a card in one of its helper views (verify r2)? The view-id rung of `sessionForAnswer`
 *  routes only a request the session knows. */
const knowsHelperAsk = (session, rid) => !!helperAskAt(session._normalizer, rid) || !!endsOf(session).get(rid)?.helper;   // a helper's ids are the CLI's own random ones; a main ask's may begin again with a process
function knowsRequest(session, requestId) {
  if (!session || requestId == null) return false;
  const rid = String(requestId);
  const hasCard = (mm) => !!mm && Array.isArray(mm.messages) && mm.messages.some((m) => m && m.permission && m.permission.requestId != null && String(m.permission.requestId) === rid);
  try {
    const mm = session._normalizer;
    if (knowsHelperAsk(session, rid) || hasCard(mm)) return true;
    if (session._subNormalizers) for (const sub of session._subNormalizers.values()) if (hasCard(sub)) return true;
  } catch { }
  return false;
}

/** Which LIVE session answers this `permission-response` — `{id, session}` or
 *  null. The frame's own session when it is live; else the parent of the
 *  helper view that sent it (by request id, then by the view's own id).
 *  THE VIEW-ID RUNG ROUTES ONLY A REQUEST THAT SESSION KNOWS (verify r2): a
 *  helper's Agent call id (`sub-<tool_use_id>`) is the CONVERSATION's, so after
 *  a Terminate + Resume (or beside a fork) a stale View Log window's answer for
 *  the DEAD process's request matched the NEW process by its view id and was
 *  forwarded into it — inert on 2.1.281 (a response to an unknown request id
 *  without `toolUseID` is dropped), but a request the new process never issued
 *  is never its to receive. Refused by name (permission-unrouted) instead. */
function sessionForAnswer(data, activeSessions = deps && deps.activeSessions) {
  if (!data || !activeSessions) return null;
  const direct = activeSessions.get?.(data.sessionId);
  if (direct) return { id: data.sessionId, session: direct };
  const list = [];
  for (const [id, s] of activeSessions) {
    if (!s) continue;
    const requestIds = new Set();
    if (data.requestId != null && knowsHelperAsk(s, String(data.requestId))) requestIds.add(String(data.requestId));
    const subIds = new Set();
    if (s._subNormalizers) for (const k of s._subNormalizers.keys()) subIds.add('sub-' + k);
    list.push({ id, requestIds, subIds });
  }
  const id = H.answerSessionFor(data, list);
  if (!id) return null;
  const session = activeSessions.get(id);
  if (data.requestId != null && !knowsRequest(session, data.requestId)) return null;
  return { id, session };
}

/** The bypass door's answer (lane bypass-no-prompts, src/server/bypass-auto-allow.js): an ask NO card ever held — the
 *  session's mode is bypassPermissions — so there is no table state to consult; the frame is still THE one answer. One that
 *  waits for a bridge stands among the answers on their way (B-54e3): a rebuild may draw its card meanwhile, an Allow
 *  pressed there would be a second answer beside it, and a Deny takes its place (主开发 r15374). */
function answerUnasked(session, data, { adapterRegistry, feedLive, sessionId = idOf(session), told = {} } = {}) {
  const over = (then) => (why) => { onTheWay.get(session)?.delete(String(data.requestId)); then?.(why); };
  const res = answerPermission(session, data, { adapterRegistry, feedLive, road: deps && deps.road, sessionId, told: { ...told, sent: over(told.sent), gone: over(told.gone), lost: over(told.lost), taken: over(told.taken) } });
  if (res && res.held) noteOnTheWay(session, data.requestId, !!data.approved);
  return res;
}

/** WHOEVER LEADS ITS TEAM ANSWERS (row B-5418; who may, and what is written down before: src/server/team-approvals.js). Not the person's road: nothing that hears a person's yes hears this one (a plan that is over, a mode that was accepted, the order of the person's acts), and no «always» and no mode goes
 *  along. It answers THE REQUEST THAT WAS JUDGED (`record`), not what may stand there by now. And it is never «on its way»: where no bridge takes it this moment it is none, for an answer that waits would keep the person's own press out (`settledState`) and what was judged would be old
 *  → { ok: true } | { ok: false, code: 'settled' | 'not_sent', why } */
function answerByLead(session, { requestId, approved, answers = null, denyMessage = null, record, under = [] }, { adapterRegistry, feedLive } = {}) {
  const no = (code, why) => ({ ok: false, code, why }), id = idOf(session), state = settledState(session, requestId), v = H.answerVerdict(state); if (!v.write) return no('settled', v.words);
  const shaped = answerFromRecord(record, { requestId, approved, ...(answers ? { toolInput: { answers } } : {}), ...(approved ? {} : { denyMessage }) }); if (!shaped.ok) return no('not_sent', shaped.why);
  const road = deps && deps.road; if (road && !takesNow(session, id, road)) return no('not_sent', 'its program takes nothing in at this moment');
  const who = ACTS.kept(), via = ACTS.door(), went = () => { keepAnswered(session, requestId, state, approved); noteAnswer(session, id, { approved: approved === true, tool: record && record.toolName, input: record && record.input }, { who, via, ask: requestId, under }); };   // (the book of decisions: whoever leads answered, by which right)
  let held = false; const res = answerPermission(session, { ...shaped.data, permissionUpdates: undefined }, { adapterRegistry, feedLive, road, sessionId: id, told: { sent: went, still: () => false } }); held = !!(res && res.held);   // (`still`: one that waits after all is never sent)
  return !res || !res.ok || held ? no('not_sent', (res && res.why) || 'its program takes nothing in at this moment') : { ok: true };
}
/** …and whoever wants to know what the person answered, as it goes → off */
const onPressed = (fn) => { pressed.add(fn); return () => pressed.delete(fn); };

module.exports = { install, sync, sessionForAnswer, knowsRequest, reconcileAll, forget, settledState, answerFrame, recordOf, answerUnasked, answerByLead, onPressed };
