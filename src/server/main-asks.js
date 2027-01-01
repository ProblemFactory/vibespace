'use strict';
/**
 * A MAIN CONVERSATION'S OWN ASK — the ORCH half (lane parked-ask-inbox; the
 * PURE half is src/main-ask.js). The twin of src/server/helper-asks.js for the
 * asks a conversation's OWN turn is parked on (a permission card, a question,
 * the plan approval — any harness), keyed on the session's normalizer as the
 * one truth (`mm.pendingAsks()`, else helper-ask.js pendingAsksOf over its
 * cards — codex / ACP keep no pending level):
 *
 *   · an ask open for MAIN_ASK_INBOX_MS (60 s) files ONE For-you item (origin
 *     `agent`, kind `action`, urgency `high`, action `main-ask` naming the
 *     request — user-todos ACTION_IDENTITY makes it one item PER ASK). No
 *     "visible ⇒ skip": a focused window on the active desktop still files
 *     (the owner may have walked away) — the item is the record.
 *   · resolved by the product the moment the ask leaves the pending list
 *     (answered from any window, withdrawn, the turn ended) and when the
 *     session is gone (`forget`, the kill / exit path).
 *   · THE CLOCK LIVES IN THE RECORD: each waiting ask's first-seen instant
 *     rides the session meta (`mainAskedAt`, written on change) — a restart's
 *     rebuilt card files at 60 s from the ASK's instant, under the same key
 *     (an open item for the request is the filing: never a second item).
 *
 * Installed once by server.js; before install every call is a no-op.
 */
const M = require('../main-ask.js');
const { pendingAsksOf, HELPER_ASK_ACTION } = require('../helper-ask.js');
const { addAsksObserver } = require('../normalizers');
const { inTurn } = require('./turn-facts.js');
const WHO = require('./who-asks.js');

let deps = null;                   // { userTodos, sessionKeyFor, activeSessions, log, readAskedAt, persistAskedAt }
const perSession = new WeakMap();  // session → Map<requestId, {timer, filed, at}>
const persistedKey = new WeakMap(); // session → the last persisted map's key (write only on change)
const forgotten = new WeakSet();   // sessions the kill / exit path ended — a late sync files nothing
const restored = new WeakMap();    // session → Map<requestId, it waits since>: as the record had them at this hub's first look

function install({ userTodos = null, sessionKeyFor = null, activeSessions = null, log = console, readAskedAt = null, persistAskedAt = null } = {}) {
  deps = { userTodos, sessionKeyFor, activeSessions, log, readAskedAt, persistAskedAt };
  addAsksObserver((session) => sync(session));
  return { sync, forget, reconcileAll };
}

const LIES = (session, rid) => require('./team-approvals.js').current().forTray(session, rid);
const idOf = (session) => (session && session._webuiId) || null;
function keyOf(session) {
  if (!deps || typeof deps.sessionKeyFor !== 'function') return null;
  try { return deps.sessionKeyFor(session, idOf(session)); } catch { return null; }
}
const nameOf = (session) => String((session && (session.name || session.webuiName)) || '').trim();

/** The session's waiting MAIN asks (helpers' are helper-asks.js's), normalized by the PURE table. */
function mainAsksOf(session) {
  const mm = session && session._normalizer;
  if (!mm) return [];
  try {
    const list = typeof mm.pendingAsks === 'function' ? mm.pendingAsks() : pendingAsksOf(mm.messages);
    const out = [];
    for (const a of list) {
      if (!a || a.kind === 'helper') continue;
      const card = mm.messageIndex && typeof mm.messageIndex.get === 'function' ? mm.messageIndex.get(a.msgId) : null;
      const ask = M.mainAskOf(card && card.permission ? card.permission : { requestId: a.requestId, toolName: a.toolName }, a);
      if (ask) out.push(ask);
    }
    return out;
  } catch { return []; }
}

const openItemsOf = (key) => {
  const { userTodos } = deps || {};
  if (!userTodos || !key || typeof userTodos.forSession !== 'function') return [];
  try { return (userTodos.forSession(key) || []).filter((it) => it && it.action && it.action.type === M.MAIN_ASK_ACTION); } catch { return []; }
};

const hiddenItemsOf = (key) => {
  const { userTodos } = deps || {};
  if (!userTodos || !key || typeof userTodos.hiddenFor !== 'function') return [];
  try { return (userTodos.hiddenFor(key) || []).filter((it) => it && it.action && it.action.type === M.MAIN_ASK_ACTION); } catch { return []; }
};

/** is there one of this very request that the person hid? Codex counts its requests from the start of each of its programs, so the same number comes again: one that was filed before this request began is of another (`since`: when it began, 0 = not known) */
const hiddenOne = (key, rid, since) => hiddenItemsOf(key).some((it) => String(it.action.requestId) === String(rid) && (Number(it.createdAt) || 0) >= since);
/** does this request stand in For you, or did the person hide it there (src/server/team-approvals.js: then it is theirs) */
function inTray(session, rid) { const key = keyOf(session), e = (perSession.get(session) || new Map()).get(String(rid)); return openItemsOf(key).some((it) => String(it.action.requestId) === String(rid)) || hiddenOne(key, rid, (e && e.at) || 0); }

function fileItem(session, ask, since = 0) {
  const { userTodos, log } = deps || {};
  const key = keyOf(session);
  if (!userTodos || !key) return false;
  // KEYED BY THE ASK: an open item for this request IS the filing (a restart's rebuilt card re-arms the same key)
  if (openItemsOf(key).some((it) => String(it.action.requestId) === ask.requestId)) return true;
  // lane ui-needs-a-button (reader follow-up #1): …and so is an item the PERSON hid for this request («Stop reminding (the conversation
  // stays paused)») — a re-file would reopen it (the store reopens a closed copy), and a restart forgets `e.filed`
  if (hiddenOne(key, ask.requestId, since)) return true;
  try {
    const it = WHO.named(M.inboxItemFor(ask, { name: nameOf(session), sessionId: idOf(session) }), session, idOf(session));
    userTodos.add(key, { ...it, origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', sessionName: nameOf(session) || null });
    log?.log?.(`[main-ask] ${idOf(session)}: ${ask.row} ask ${ask.requestId} (${ask.tool}) unanswered for ${M.MAIN_ASK_INBOX_MS / 1000} s — filed in For you`);
    return true;
  } catch (e) { log?.warn?.(`[main-ask] inbox item not filed — ${e && e.message}`); return false; }
}

/** BEHIND A START, BEFORE ITS LIST IS DRAWN (the twin of helper-asks' notReadYet): the questions that the record names are not known here yet, so nothing is said of them. A live one that comes meanwhile neither closes their items nor drops their clocks
 *  → Map(request id → it waits since) */
function notReadYet(session, live) {
  if (!restored.has(session)) restored.set(session, new Map(Object.entries(readSaved(session))));
  const was = restored.get(session), drawn = session._historyLoaded === true || session._historyNotLoaded === 'not_shown';   // (whole, or from its ring)
  if (drawn) { settledOf(session, was, live); lookAgain(session, was, sync); }
  return new Map([...was].filter(([rid]) => !live.has(rid)));
}
/** A RING THAT WAS CUT says nothing of a question that went out of it: a wrapper keeps the last half million characters, and behind one helper that waits for a yes the others go on. Neither its asking nor its end stands there, its program waits still, and «not in the list» is no answer.
 *  Its wrapper's own file may say so (`_nowKept`, read at the start: ./conv-now.js): a question that stands open there waits, whatever the ring has. Else it is over where the ring has a word of it that the list has taken up, or where nothing is left that could stand still for it: no turn, and no helper at work,
 *  by the list of them or, where that went out of the ring too, by that file. Whoever asks for a helper's says `helper` */
const ringSays = (session, rid) => { const q = String(rid).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp(`"(?:request_id|requestId|id)":(?:"${q}"|${q})(?=[,}])`).test(String(session.buffer || '')); };
function settledOf(session, was, live, { helper = false } = {}) {
  const mm = session._normalizer, kept = session._nowKept || {}, helpers = (mm && typeof mm.helpersNow === 'function' ? mm.helpersNow() : null) ?? kept.helpers, mayWait = inTurn(session) || (helper && helpers > 0), open = new Set([...(kept.asks || []), ...(kept.left || [])].map(String));
  for (const rid of [...was.keys()]) if (live.has(rid) || (!open.has(rid) && (!mayWait || ringSays(session, rid)))) was.delete(rid);
}
/** …and the end of a turn is no change of that list: it is looked at again while one of those stands */
const LOOK_MS = 20000, looks = new WeakMap();
function lookAgain(session, was, run) {
  let by = looks.get(session); if (!by) looks.set(session, by = new Map()); if (!was.size || by.has(run)) return;
  const t = setTimeout(() => { by.delete(run); if (deps && !forgotten.has(session) && (!deps.activeSessions || deps.activeSessions.get(idOf(session)) === session)) run(session); }, LOOK_MS); t.unref?.(); by.set(run, t);
}
/** Every OPEN main-ask item of the session whose request no longer waits is resolved `done` (by `agent`). */
function resolveItems(session, live, unread = new Map()) {
  const { userTodos, log } = deps || {};
  let n = 0;
  for (const it of openItemsOf(keyOf(session))) {
    if (live.has(String(it.action.requestId)) || unread.has(String(it.action.requestId))) continue;
    try { userTodos.setStatus(it.id, 'done', 'agent'); n++; } catch (e) { log?.warn?.(`[main-ask] inbox item ${it.id} not resolved — ${e && e.message}`); }
  }
  return n;
}

/** THE ONE RECONCILIATION (the normalizers' pending-asks observer, the rebuild's end, a timer): the session's
 *  waiting main asks vs the timers and the store. A sync is also a TICK (an ask already due is filed now). Never throws. */
function sync(session, now = Date.now()) {
  if (!deps || !session || forgotten.has(session)) return;
  try {
    const live = new Map(mainAsksOf(session).map((a) => [a.requestId, a]));
    const firstLook = !perSession.has(session);
    const st = perSession.get(session) || new Map();
    perSession.set(session, st);
    for (const [rid, e] of st) {
      if (live.has(rid)) continue;
      if (e.timer) clearTimeout(e.timer);
      st.delete(rid);
    }
    const unread = notReadYet(session, live);
    resolveItems(session, live, unread); // resolve before filing: the store caps a session's open items
    let saved = null;
    for (const [rid, a] of live) {
      let e = st.get(rid);
      if (!e) {
        if (saved === null) saved = readSaved(session);
        e = { timer: null, filed: false, at: M.firstSeenAt(saved[rid], a.at, now, firstLook) };
        st.set(rid, e);
      }
      if (e.filed) continue;
      const at = LIES(session, rid); if (at && at.with !== 'person') { if (e.timer) { clearTimeout(e.timer); e.timer = null; } continue; }   // (row B-5418: whoever leads its team has it. It is filed as soon as it is the person's)
      const fire = () => {
        if (e.timer) { clearTimeout(e.timer); e.timer = null; }
        // a session that is gone waits for nobody (the kill / exit path forgets it; this is the belt)
        if (forgotten.has(session) || (deps.activeSessions && idOf(session) && deps.activeSessions.get(idOf(session)) !== session)) return;
        const still = mainAsksOf(session).find((x) => x.requestId === rid);
        if (still && !e.filed && (LIES(session, rid) || { with: 'person' }).with === 'person') e.filed = fileItem(session, still, e.at);
      };
      const wait = at && at.moved ? 0 : Math.max(0, M.inboxDueAt(e.at) - now);   // (`moved`: it has waited for a lead already)
      if (wait === 0) fire();
      else if (!e.timer) { e.timer = setTimeout(fire, wait); if (e.timer.unref) e.timer.unref(); }
    }
    persistAskedAt(session, st, unread);
  } catch (e) { deps.log?.warn?.(`[main-ask] sync failed — ${e && e.message}`); }
}

function readSaved(session) {
  if (!deps || typeof deps.readAskedAt !== 'function') return {};
  try { const m = deps.readAskedAt(session); return m && typeof m === 'object' ? m : {}; } catch { return {}; }
}

/** The waiting asks' first-seen instants → session meta `mainAskedAt`, written only when the map changed
 *  (order-insensitive — helper-asks' verify r4). */
function persistAskedAt(session, st, unread = new Map()) {
  if (!deps || typeof deps.persistAskedAt !== 'function') return;
  const map = Object.fromEntries(unread);
  for (const [rid, e] of st) if (e && Number.isFinite(e.at) && e.at > 0) map[rid] = e.at;
  const key = JSON.stringify(Object.keys(map).sort().map((k) => [k, map[k]]));
  if (!persistedKey.has(session)) { const prev = readSaved(session); persistedKey.set(session, JSON.stringify(Object.keys(prev).sort().map((k) => [k, prev[k]]))); }
  if (persistedKey.get(session) === key) return;
  persistedKey.set(session, key);
  try { deps.persistAskedAt(session, map); } catch (e) { deps.log?.warn?.(`[main-ask] askedAt not persisted — ${e && e.message}`); }
}

/** After a restart: every live session whose history is loaded reconciles once. */
function reconcileAll() {
  if (!deps || !deps.activeSessions) return;
  for (const [, s] of deps.activeSessions) if (s && s._historyLoaded) sync(s);
}

/** THE SESSION IS GONE (kill / exit): timers cleared, every open main-ask item resolved, a late sync a no-op. */
function forget(session) {
  if (!session) return 0;
  forgotten.add(session);
  // B-9ff2's remainder (r1257 (a), r1296 (2)): a main card's late Allow still waiting says the agent never said whether it ran — the
  // conversation is gone (the View History road of a stopped conversation says the same after a reload: src/ws-handler.js)
  try { const mm = session._normalizer; if (mm && typeof mm.endLateAllows === 'function') mm.endLateAllows(true); } catch { }
  const st = perSession.get(session);
  if (st) { for (const e of st.values()) if (e && e.timer) clearTimeout(e.timer); perSession.delete(session); }
  if (!deps) return 0;
  try { return resolveItems(session, new Map()); } catch (e) { deps.log?.warn?.(`[main-ask] forget failed — ${e && e.message}`); return 0; }
}

/** does its record name a question that waited as the last hub went? */
const waited = (session) => Object.keys(readSaved(session)).length > 0;
/** A QUESTION WHOSE PROGRAM IS GONE: its conversation ended while no hub ran, so no window came back and nobody's end was heard. Asked once all roads back are closed (`gone(window id)`), for a helper's question too → how many were closed */
function sweep(gone) {
  const ut = deps && deps.userTodos; if (!ut || typeof ut.openItems !== 'function' || (typeof ut.isHeldUnread === 'function' && ut.isHeldUnread())) return 0; let n = 0;
  for (const it of ut.openItems()) { const a = it && it.action; if (!a || ![M.MAIN_ASK_ACTION, HELPER_ASK_ACTION].includes(a.type) || !a.sessionId || !gone(String(a.sessionId))) continue; try { ut.setStatus(it.id, 'done', 'agent'); n++; } catch (e) { deps.log?.warn?.(`[main-ask] the item ${it.id} of an ended conversation was not closed (${(e && (e.code || e.name)) || 'an error'})`); } }
  return n;
}

/** ONE THAT LAY WITH A LEAD IS THE PERSON'S, in a conversation whose history nobody has read since a start of VibeSpace: its card is not known here, so the item is made of the request itself (src/server/team-approvals.js has it) */
function fileUnread(session, permission) { const ask = M.mainAskOf(permission, { requestId: String(permission.requestId), toolName: permission.toolName, kind: permission.kind === 'user_input' ? 'question' : 'main', at: Date.now() }); return !!ask && !!deps && fileItem(session, ask); }

module.exports = { install, sync, forget, reconcileAll, mainAsksOf, waited, sweep, settledOf, lookAgain, LOOK_MS, fileUnread, inTray };
