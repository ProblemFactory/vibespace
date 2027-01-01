const harnessReg = require('./harnesses');
const { HARNESSES } = harnessReg;
const { MessageManager, PEER_RECORDED } = require('./message-manager');
const { heldBehind } = require('./rewind-cut.js'); // PURE (row B-16b9): whom the last compaction among a load's records left behind
const { factsOf } = require('./read-once.js'); // PURE (主开发 r16307): does this list hold records of a part above its begin
const { helperParentOf: helperParentFromTaskRecords } = require('./helper-ask.js'); // PURE (lane S1)
const { movedToBackground } = require('./conversation-facts.js'); // PURE: the observations of a conversation
const { cardBlock: browserCardBlock } = require('./browser-sessions.js'); // PURE (2026-09-27): the browser-session card's block
const AF = require('./artifacts.js'); // PURE (lane artifacts-model): the deliverable rows — the card's block, the reducer the rebuild re-derives with
const GC = require('./group-card.js'); // PURE (lane group-report-card): a group message's card — its key, its ring, its place in a rebuild

// REGISTRY, not a ternary (P4, design-backend-parity.md §4): the old
// `backend === 'codex' ? Codex : Claude` shape silently handed every FUTURE
// backend the claude normalizer — the gemini-as-claude fallthrough class. An
// unregistered backend fails LOUDLY at session start, where the gap is
// obvious, instead of mis-parsing an entire conversation. Since S1 the rows
// come from the harness descriptors (src/harnesses/<id>.js Normalizer).
const NORMALIZERS = Object.fromEntries(Object.values(HARNESSES).map((h) => [h.id, h.Normalizer
  || MessageManager])); // terminal-only harnesses (shell) get the inert claude shape — they have no chat mode

// opts (optional, harness-neutral): { threadId } — the READER's conversation
// id for the transcript it opened. The codex normalizer keys its per-message
// ledger meta (`cx:<thread>:<cumulative>`) by each record's own FILE (a merged
// read tags records with the rollout they came from — codex-session-store.
// tagRecordThread) and uses this id as the DEFAULT for provenance-less records
// (gap slabs carry no session_meta at all; the live buffer); the wrapper's
// wrapper_meta.threadId re-points that default on a mid-life thread/fork, and
// fork-ancestry / parent-provenance session_metas never do. Normalizers that
// have no use for it ignore the extra argument.
// a register()ed chat harness brings its own Normalizer on the descriptor (lane dc-ws-create)
const registeredNormalizer = (backend) => (harnessReg.has(backend) ? harnessReg.get(backend).Normalizer : null);
// B-e243 (lane lg-providers, 主开发 r12743 (p2)): THE DESCRIPTOR HANDS ITS READER IN — `refusalOf`, its measured reader of «the vendor
// refused this conversation's model» (src/harnesses/model-refusals.js); the normalizer marks its failed turn's message by it
// (src/model-refusal.js), and no core file asks the registry. A harness that declares none hands none (NOT MEASURED)
const handReader = (backend, opts) => {
  const h = HARNESSES[backend || 'claude'] || (harnessReg.has(backend) ? harnessReg.get(backend) : null);
  return h && typeof h.refusalOf === 'function' ? { ...(opts || {}), refusalOf: h.refusalOf } : opts;
};
function createMessageManager(backend, sessionId, opts) {
  const Ctor = NORMALIZERS[backend || 'claude'] || registeredNormalizer(backend);
  if (!Ctor) throw new Error(`no message normalizer registered for backend "${backend}" — add it to src/normalizers.js NORMALIZERS`);
  opts = handReader(backend, opts);
  return new Ctor(sessionId, opts);
}

/**
 * THE live-feed gate (2.369.16). Every live record reaches the session's
 * normalizer through here — never processLive() directly — so a rebuild in
 * progress can hold records back (session._rebuildQueue) and replay them in
 * order once the history is converted. Without the gate, a record arriving
 * mid-rebuild landed BEFORE the rest of the history.
 */
function feedLive(session, msg) {
  if (!session?._normalizer) return;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'live', msg }); return; }
  if (msg && msg.type === '_letters') { session._normalizer.letters?.(msg); return; }   // row B-f955 (src/claude-letters.js): letters of a text that is being written, no record
  const v0 = session._normalizer.pendingAsksVersion;
  const p0 = session._normalizer.permissionOpsVersion; // lane parked-ask-inbox: codex / ACP keep no pending level — a permission op is their change
  session._normalizer.processLive(msg);
  routeToHelperView(session, msg);
  if (session._normalizer.pendingAsksVersion !== v0) notifyAsks(session);
  else if (v0 === undefined && session._normalizer.permissionOpsVersion !== p0) notifyAsks(session);
}

// ── A HELPER'S PERMISSION ASK (lane S1, B-6e95) ────────────────────────────
// The CLI asks for a helper on the PARENT's stdout (no parent_tool_use_id, an
// `agent_id` naming the helper — measured on 2.1.281, src/helper-ask.js). The
// parent's normalizer hangs it on the helper's Agent card; the helper's OWN
// view (the sub-normalizer its View Log window reads) must see the same
// control records, or its tool card sits on "running" with no Allow button.
// Every control record passes through here (the live gate, the drain after a
// rebuild) — so the answer from EITHER window settles BOTH cards.
const isControlRecord = (msg) => !!msg && (msg.type === 'control_request' || msg.type === 'control_response' || msg.type === 'control_cancel_request');
function helperCallFor(session, msg) {
  const mm = session._normalizer;
  if (msg.type === 'control_request') {
    // a record that NAMES its Agent call (a future CLI's parent_tool_use_id — verify r2, M2) is routed by it
    if (typeof msg.parent_tool_use_id === 'string' && msg.parent_tool_use_id) return msg.parent_tool_use_id;
    const agentId = msg.request && msg.request.agent_id;
    if (!agentId) return null;
    return (mm && typeof mm.helperCallOf === 'function' ? mm.helperCallOf(agentId) : null) || helperParentFromTaskRecords(agentId, session._taskRecords);
  }
  const rid = msg.type === 'control_response' ? (msg.response && msg.response.request_id) : msg.request_id;
  const hit = mm && typeof mm.helperAskById === 'function' ? mm.helperAskById(rid) : null;
  if (hit) return (hit.card && hit.card.toolCallId) || null;
  // B-54e3 unit 6: one held with no card — by the call its own record names, else by the task records, as the request itself is above
  const held = mm && typeof mm.heldAskById === 'function' ? mm.heldAskById(rid) : null;
  return held ? held.parentToolUseId || helperParentFromTaskRecords(held.agentId, session._taskRecords) : null;
}
/** the helper a call started, by the session's task records (`task_started` names both ids) → its id, or null */
const helperIdOf = (session, call) => { const r = call != null && session._taskRecords ? session._taskRecords[call] : null; return (r && r.started && r.started.task_id) || null; };
function routeToHelperView(session, msg) {
  if (!isControlRecord(msg) || !session || !session._subNormalizers || !session._subNormalizers.size) return false;
  const ptuid = helperCallFor(session, msg);
  const sub = ptuid ? session._subNormalizers.get(ptuid) : null;
  if (!sub) return false;
  try { sub.processLive(msg); return true; } catch (e) { console.warn('[normalizer] helper view skipped a control record:', e.message); return false; }
}
/** A helper's view CREATED after its ask (a restart re-arms the file watcher, a
 *  viewer opens late) is handed the helper's unanswered asks from the parent's
 *  cards. Returns how many. */
function seedHelperView(session, parentToolUseId, sub) {
  const mm = session && session._normalizer;
  if (!mm || typeof mm.helperAskRecordsFor !== 'function' || !sub) return 0;
  let n = 0;
  for (const rec of mm.helperAskRecordsFor(parentToolUseId, helperIdOf(session, parentToolUseId))) { try { sub.processLive(rec); n++; } catch (e) { console.warn('[normalizer] helper view seed skipped:', e.message); } }
  return n;
}
/** THE HELPER'S OWN RESULT (verify r3 — the table's result-allow / result-deny
 *  rows): a sidechain `user` record carrying tool_result blocks never reaches the
 *  parent normalizer (the stdout consumer routes it to the helper's view alone,
 *  the rebuild's record list skips it), yet it is the ONE witness that the CLI
 *  settled an asked request without a record of ours (a deadline or a decision
 *  of the CLI's own — the brief's "expired") — or that the buffer lost ours. Held
 *  behind the rebuild gate like every live record. Returns how many asks moved. */
function noteHelperResults(session, msg) {
  const mm = session && session._normalizer;
  if (!mm || typeof mm.noteHelperResult !== 'function' || !msg || msg.type !== 'user') return 0;
  const c = msg.message && msg.message.content;
  if (!Array.isArray(c)) return 0;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'helper-result', msg }); return 0; }
  return applyHelperResults(session, mm, msg);
}
const resultText = (b) => (typeof b.content === 'string' ? b.content : Array.isArray(b.content) ? b.content.map((x) => (x && typeof x.text === 'string' ? x.text : '')).join('') : '');
/** verify r5: the call a helper's tool_result answers, as its own view knows it — {parentToolUseId, url} for a
 *  WebFetch call (the provenance re-ask's binding, message-manager.noteHelperResult), else null. */
function helperResultBind(session, parentToolUseId, toolUseId) {
  const sub = parentToolUseId && session && session._subNormalizers ? session._subNormalizers.get(parentToolUseId) : null;
  if (!sub) return null;
  const tid = String(toolUseId);
  const p = sub.pendingToolCalls && sub.pendingToolCalls.get(tid);
  const block = p && p.block;
  const m = block ? null : (Array.isArray(sub.messages) ? sub.messages.find((x) => x && x.toolCallId === tid) : null);
  const input = block ? block.input : (m && Array.isArray(m.content) && m.content[0] ? m.content[0].input : null);
  const name = block ? block.name : (m ? m.toolName : null);
  return name === 'WebFetch' && input && typeof input.url === 'string' ? { parentToolUseId, url: input.url, agentId: helperIdOf(session, parentToolUseId) } : null;
}
function applyHelperResults(session, mm, msg) {
  const c = msg.message && msg.message.content;
  if (!Array.isArray(c)) return 0;
  const v0 = mm.pendingAsksVersion;
  let n = 0;
  for (const b of c) {
    if (!b || b.type !== 'tool_result' || !b.tool_use_id) continue;
    try { if (mm.noteHelperResult(b.tool_use_id, resultText(b), !!b.is_error, true, helperResultBind(session, msg.parent_tool_use_id, b.tool_use_id))) n++; } catch (e) { console.warn('[normalizer] helper result skipped:', e.message); }
  }
  if (n && mm.pendingAsksVersion !== v0) notifyAsks(session);
  return n;
}
function seedHelperViews(session) {
  if (!session || !session._subNormalizers) return;
  for (const [ptuid, sub] of session._subNormalizers) seedHelperView(session, ptuid, sub);
}
/** The server's pending-asks observer (src/server/helper-asks.js — the For-you
 *  inbox): told whenever a normalizer's pending set changed. ONE slot. */
let asksObserver = null;
function setAsksObserver(fn) { asksObserver = typeof fn === 'function' ? fn : null; }
/** lane parked-ask-inbox: the MAIN asks' observer (src/server/main-asks.js) beside the helpers' slot. */
const moreAsksObservers = new Set();
function addAsksObserver(fn) { if (typeof fn === 'function') moreAsksObservers.add(fn); }
function notifyAsks(session) {
  if (!session) return;
  if (asksObserver) { try { asksObserver(session); } catch (e) { console.warn('[normalizer] pending-asks observer failed:', e.message); } }
  for (const fn of moreAsksObservers) { try { fn(session); } catch (e) { console.warn('[normalizer] pending-asks observer failed:', e.message); } }
}

/** Peer cards (Background Work notify, vibespace-msg, auto-resume notices)
 *  are the OTHER writer into a session normalizer — same gate (review-caught:
 *  a card injected mid-rebuild landed in the middle of old history).
 *  A card that carries a GROUP message (`card.group`, lane group-report-card) passes the group door first. */
// C1 (stage C, 主开发 r7047; memo 2's «budget» unit 1): VibeSpace's OWN notices (no msgId, no `recorded` — the transcript never carries
// them) live in ONE bounded ring on the session (src/notice-ring.js), the history loaded or not, and every rebuild places them BY THEIR
// OWN TIME; past the bound one counted line stands where the oldest were. The held list keeps only the `recorded` cards.
const NR = require('./notice-ring.js');
const { offerResolution } = require('./reset-credit.js');   // r7351 S1: the ring's copy of an offer resolved by the same rule
/** The card injectPeerCard answered goes to the ring — unless it is not a NEW card: a «Machines» notice that UPGRADED its running Bash
 *  card in place answers that card (the skeptic's must: ringed, a rebuild would draw it a second time). */
function ringNotice(session, card, msg, at = null) {
  if (!session || !msg || msg.originKind !== 'peer-message') return false;
  const kept = { ...card }; delete kept.belongsTo; delete kept.at;
  // `at` — a notice queued while a rebuild ran keeps the instant it ARRIVED (r7351 S2), never the drain's
  const { ring, droppedNow, refused, size } = NR.addNotice(session._noticeCards, { card: kept, at: Number(at) || Number(msg.ts) || Date.now(), msg });
  session._noticeCards = ring;
  if (refused) { console.log(`[normalizer] a VibeSpace notice of ${session.backendSessionId || session.claudeSessionId || session.id || '?'} is larger than its ring's whole bound (${size} bytes stored > ${NR.RING_BYTES}): not kept — it stays in this view until the next rebuild, then the counted line covers it (refused: ${refused})`); return false; }
  // the journal: at the first drop, then once each hundred (a storm never floods it)
  if (droppedNow && (ring.dropped === droppedNow || Math.floor(ring.dropped / 100) > Math.floor((ring.dropped - droppedNow) / 100))) console.log(`[normalizer] VibeSpace notices of ${session.backendSessionId || session.claudeSessionId || session.id || '?'}: the bound (${NR.RING_BYTES} bytes) dropped the oldest — ${ring.dropped} not kept so far (an open credit offer is never dropped); the chat says it in one line`);
  return true;
}
/** (b) r7067: A RING CARD NEVER MOVES A TURN NUMBER — an own notice is injected as `ownNotice`: it takes the number of the turn it
 *  fell in (live, and where a rebuild places it), never one of its own, so every turn carries the transcript's own number whether
 *  the notice is drawn or not (memo 3's identity law: a disk range numbers turns by records alone). The minimap keeps its row. */
const asOwn = (card) => ({ ...card, ownNotice: true });
function feedPeerCard(session, card) {
  if (GC.isGroupCard(card)) return feedGroupCard(session, card);
  return feedPeerCardNow(session, card);
}
function feedPeerCardNow(session, card) {
  if (!session?._normalizer?.injectPeerCard) return false;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'peer', card, at: Date.now() }); return true; }   // r7351 S2: its arrival, for the ring
  // verify r5 (S2): a server-injected card (no msgId — a takeover / auto-resume / jobs notice, a stash drain; never in the
  // transcript) fed BEFORE the first attach lived only in the normalizer the attach rebuild discards — held here, bounded,
  // and replayed after the rebuild (a harness-delivered message carries a msgId and its JSONL record; the transcript renders it)
  const own = NR.isOwnNotice(card);
  if (!session._historyLoaded && card && !card.msgId && !own) {   // C1: only a `recorded` card is held now — an own notice has the ring
    card = { ...card, cameAt: Date.now() };   // 主开发 r16354: drawn now, and at each rebuild that finds no record of it: one card, one moment
    holdPeerCard(session, card);
  }
  const msg = session._normalizer.injectPeerCard(own ? asOwn(card) : card);
  if (own) ringNotice(session, card, msg);
  return true;
}
/** …held for the next draw, the newest of them */
function holdPeerCard(session, card) {
  const held = session._heldPeerCards || (session._heldPeerCards = []);
  held.push(card);
  if (held.length > HELD_PEER_CARDS_CAP) {
    // verify r6: the bound drops the OLDEST and says so (once at the first drop, then every 32nd — a storm never floods the journal)
    const n = held.length - HELD_PEER_CARDS_CAP; held.splice(0, n);
    held.dropped = (held.dropped || 0) + n;
    if (held.dropped === n || held.dropped % HELD_PEER_CARDS_CAP === 0) console.log(`[normalizer] held peer cards for ${session.backendSessionId || session.claudeSessionId || session.id || '?'}: the bound (${HELD_PEER_CARDS_CAP}) dropped the oldest ${n} (${held.dropped} dropped so far before the first attach)`);
  }
}
/** A DRAW THAT IS NOBODY's (src/server/short-load.js; round 917). Another agent's message that came while it was made stands in its queue alone: the program writes its record once it takes the message, and nobody says
 *  it again. It is held for the next draw, as one that came before the first. Whatever else the queue has is said again: by the program's output, the rings, the stores, the kept rows */
function holdQueued(session) {
  const alone = (e) => e.kind === 'peer' && !!e.card && !e.card.msgId && !NR.isOwnNotice(e.card), queue = session._rebuildQueue || [];
  for (const e of queue) if (alone(e)) holdPeerCard(session, { ...e.card, cameAt: e.at });
  session._rebuildQueue = queue.filter((e) => !alone(e));
}
const HELD_PEER_CARDS_CAP = 32;
/** Row B-422c: the normalizer a person sees was REBUILT — the history loaded, or the transcript reader refused it (the rebuild ran
 *  over the live buffer; `_historyNotLoaded`): a card is placed in it live. Its next rebuild places it again from its own source
 *  (the ring, the trace markers, the proposals' source) — and the held peer cards are kept for it (rebuildHistory). */
const rebuiltView = (session) => !!(session && (session._historyLoaded || session._historyNotLoaded));

// ── THE GROUP-CARD DOOR (lane group-report-card; the owner, 2026-09-28: "怎么在那个对话里看不到你发了消息？") ──────
// Every card that carries a group message passes here — a next-turn report's (groups-engine commitReports, emitted
// at the injection through the ladder's `emitPeerCard`) and a wake's (the ladder's own cardOk after a successful
// post, `group` in its opts). ONE rule each:
//   THE KEY    (group id, record instant) — a message carded once in this conversation is never carded again: a
//              re-report after a restart whose marker write was lost, a wake over a range a report already showed.
//   THE RING   `session._groupCards` (src/group-card.js), persisted in the session meta through the hook the wiring
//              sets (`setGroupCardPersist` — channels-wiring owns the meta store): a report card — the first attach's
//              rebuild places it BY TIME between the transcript's records (`convertWithCards`, the browser cards'
//              seam), under the message whose turn carried it; a wake's card keeps `recordedHead` — the CLI RECORDED
//              that post, so the rebuild draws the transcript's own record AS the group card (`upgradeWakeCards`:
//              in place, its id and position kept), never a second card beside it.
//   THE PLACE  live: a report card is written at once with a STABLE id (`GC.cardId` — the live op and every rebuild
//              name the same card); during a rebuild it rides the queue; before the first attach nothing is written
//              (that attach's rebuild places it from the ring). A wake's card takes the ordinary peer path (held /
//              queued / injected), `group` riding into `peerGroup`.
let groupCardPersist = null;
function setGroupCardPersist(fn) { groupCardPersist = typeof fn === 'function' ? fn : null; }
function feedGroupCard(session, card) {
  if (!session) return false;
  const c = GC.normalizeCard(card, { now: Date.now() });
  if (!c) return false;
  const key = GC.cardKey(c.group);
  const ring = Array.isArray(session._groupCards) ? session._groupCards : (session._groupCards = []);
  if (GC.ringHas(ring, key)) return false;   // carded before in this conversation — never twice
  const ladder = typeof c.recorded === 'string';
  const stored = { fromName: c.fromName, text: c.text, group: c.group, shownAt: c.shownAt, ...(c.handOver ? { handOver: c.handOver } : {}), ...(ladder ? { recordedHead: GC.recordedHeadOf(c.recorded) } : {}) };
  GC.ringAdd(ring, { k: key, at: c.shownAt, card: stored });
  if (groupCardPersist) { try { groupCardPersist(session); } catch (e) { console.warn('[normalizer] group card ring not persisted:', e && e.message); } }
  if (ladder) return feedPeerCardNow(session, { ...card, fromName: c.fromName, group: c.group });
  const mm = session._normalizer;
  if (!mm) return true;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'gcard', card: stored }); return true; }
  if (!rebuiltView(session)) return true;   // the first attach's rebuild places it from the ring
  return !!placeGroupCard(mm, stored, { emit: true });
}
/** A card placer's push (lane midturn-order, THE DELIVERY ORDER): through the normalizer's own `_place` — above the
 *  person's messages the agent has not read yet (src/message-window.js) — never a bare push below them. */
const placeIn = (mm, msg) => { if (typeof mm._place === 'function') mm._place(msg); else mm.messages.push(msg); };
const floatCount = (mm) => (Array.isArray(mm._afloat) ? mm._afloat.length : 0);
/** THE ONE writer of a report card into a normalizer (any harness: every normalizer keeps `messages`, `messageIndex`,
 *  `turnIndex`, `_emit` — the browser card's shape). The same user-role peer card `injectPeerCard` makes, with the
 *  card's stable id and `peerGroup`; idempotent by that id. `emit` = a live op; a history conversion emits nothing. */
function placeGroupCard(mm, card, { emit = false } = {}) {
  if (!mm || !Array.isArray(mm.messages) || !mm.messageIndex) return null;
  const c = GC.normalizeCard(card);
  if (!c) return null;
  const id = GC.cardId(mm.sessionId, c.group);
  if (!id || mm.messageIndex.has(id)) return null;
  mm.turnIndex = (Number(mm.turnIndex) || 0) + 1;   // a peer card is its own turn marker (injectPeerCard's rule)
  const msg = { id, role: 'user', status: 'complete', content: [{ type: 'text', text: c.text }], ts: c.shownAt || Date.now(), srcLine: null, uuid: null, turnIndex: mm.turnIndex,
    toolCallId: null, toolName: null, toolStatus: null, permission: null, usage: null, taskInfo: null, meta: null, noticeKind: null,
    originKind: 'peer-message', peerFrom: c.fromName || null, peerVia: 'peer', peerGroup: c.group, ...(c.cleared ? { peerCleared: true } : {}) };   // a PEER's words — never a VibeSpace notice; a CLEARED one is worded by the renderer
  placeIn(mm, msg);
  mm.messageIndex.set(id, msg);
  leavePages(mm, id, emit);
  if (emit && typeof mm._emit === 'function') mm._emit({ op: 'create', message: msg });
  return msg;
}

/** "CLEAR CONTENT…" REACHES A GROUP CARD (the .197 integration): the groups door's clear hands the keys of the records
 *  it cleared; the session's ring loses their words (PURE GC.redactRing), the ring is persisted through the same hook,
 *  and a report card already drawn is re-worded IN PLACE (an `edit` op: the renderer draws `peerCleared` in the
 *  device's words). Returns how many entries changed. */
function redactGroupCards(session, keys, text) {
  if (!session || !Array.isArray(session._groupCards)) return 0;
  const changed = GC.redactRing(session._groupCards, keys, text);
  if (changed.length && groupCardPersist) { try { groupCardPersist(session); } catch (e) { console.warn('[normalizer] group card ring not persisted:', e && e.message); } }
  clearGroupCards(session._normalizer, keys, text);
  if (session._rebuildQueue) session._rebuildQueue.push({ kind: 'gclear', keys, text });   // a rebuild that runs places the ring's copies it took before this clear
  return changed.length;
}
/** …on every card that shows such a record, found by the record's key: the list's, and an older page's (the next page draws the new words, a page
 *  already drawn takes the edit by the id). The ring holds the newest cards alone, and an older one still stands. A wake's card is the transcript's own */
function clearGroupCards(mm, keys, text) {
  if (!mm || !mm.messageIndex) return;
  const words = String(text == null ? '' : text), content = [{ type: 'text', text: words }];
  for (const k of (Array.isArray(keys) ? keys : [keys]).filter(Boolean)) {
    const id = `${mm.sessionId || 'view'}:gm:${k}`, msg = mm.messageIndex.get(id), due = mm.olderDues ? mm.olderDues.get(id) : null;
    if (!(due && !due.c.cleared) && !(msg && !msg.peerCleared)) continue;
    if (due) mm.olderDues.retell(due, { ...due.c, ...(due.c.type === KEPT_CARD ? { card: { ...due.c.card, content, peerCleared: true } } : { text: words }), cleared: true });
    if (msg) { msg.content = content; msg.peerCleared = true; }
    if (typeof mm._emit === 'function') mm._emit({ op: 'edit', id, fields: { content, peerCleared: true, status: 'complete' } });
  }
}

// ── BROWSER SESSION CARDS (2026-09-27, the owner: "在聊天界面…看到 session 的开始和结束") ──
// A VibeSpace card per session start and end, DERIVED FROM THE TRACE MARKERS (src/server/browser-trace.js — the one
// record): live, the recorder's `onSession` hook feeds the card into the running conversation's normalizer
// (`feedBrowserCard`, gated like every live writer); a REBUILD (first attach after a restart) and a view-only history
// ask the markers again (`setBrowserCardSource`, the wiring's reader) and place each card BY TIME between the records
// (`convertWithCards` → the normalizer's `beforeRecord` hook). Never agent text, never a turn: a system message
// (`noticeKind: 'browser-session'`) whose id is the session's own (`{view id}:bs:{session id}:start|end`) — the live op and
// every rebuild name the SAME card, so a card fed while the rebuild ran is never drawn twice.
let browserCardSource = null, browserCardHome = null, browserCardWhole = null, lateTurn = Promise.resolve();
function setBrowserCardSource(fn, { home = null, whole = null } = {}) { browserCardSource = typeof fn === 'function' ? fn : null; browserCardHome = typeof home === 'function' ? home : null; browserCardWhole = typeof whole === 'function' ? whole : null; }
/** Are the markers in hand (`home`, the wiring's word: the browser record's first read runs off the loop at a start)? null = yes, nothing to
 *  wait for; else a BOUNDED promise. Every road that places the cards by time awaits it BEFORE it asks for them. Past the bound the history
 *  is drawn without them, and they are OWED to it (`browserCardsOwed`). */
function browserCardsReady() { try { return browserCardHome ? browserCardHome() || null : null; } catch (e) { console.warn('[normalizer] browser session cards not waited for:', (e && e.code) || 'an error'); return null; } }
/** What a history drawn NOW will miss: the whole read's promise (`whole`, the wiring's word) while the markers are not in hand, else null.
 *  Asked after the bounded wait and before the cards. */
function browserCardsOwed() { try { return browserCardWhole ? browserCardWhole() || null : null; } catch (e) { console.warn('[normalizer] browser session cards not owed:', (e && e.code) || 'an error'); return null; } }
/** THE CARDS THAT CAME LATE (主开发 r15331): the read is home — a history drawn without its cards is given them, each at the place its time
 *  gives it, as a rebuild would (placeBrowserCard `late`), one history a loop turn. `who()` = the history to give them to, null when it is
 *  that no more (a rebuild since has asked for itself; a view's window closed). It is ASKED, never handed over: a disk that does not answer
 *  keeps no history that nobody shows (主开发 r15360). `placed` (E8 unit 11) is told which stand in it now and in front of what, in the step that sent them: a window's
 *  own list keeps them (src/view-list.js late); null where a message of a person's is still afloat below them, for then no card says a place that stays */
function browserCardsLate(who, q, owed, placed = null) {
  if (!owed) return;
  lateTurn = Promise.all([lateTurn, owed]).then(() => new Promise((r) => setImmediate(r))).then(() => {
    const mm = who();
    if (!mm) return;
    const put = browserSessionCards(q).map((c) => [c, placeBrowserCard(mm, c, { emit: true, late: true })]).filter(([, m]) => m);
    if (!placed) return;
    const of = new Map(put.map(([c, m]) => [m, c])), said = [];
    mm.messages.forEach((m, k) => { if (of.has(m)) said.unshift({ key: m.id, c: of.get(m), next: k + 1 < mm.messages.length ? mm.messages[k + 1].id : null }); });   // from the end up: the one below each is known before it
    placed(floatCount(mm) ? null : said);
  }).catch((e) => console.warn('[normalizer] late browser session cards not placed:', (e && e.code) || 'an error'));
}
/** THE HELPERS' CARDS THAT ARE STILL BEING READ (row B-512b, 主开发 r19448): a history is drawn and sent without waiting for them, and each
 *  start's row says «being read» (the normalizer's `cardsLate`, said before the records are converted). TWO ROADS give the card to that row.
 *  (1) A LIVE CONVERSATION's LIST is the hub's own, so it is given each card as it is read (here, at the end of its rebuild; the descriptor's
 *  `lateCards`), and every window of it by the list's ops: through the conversation's late road (`_acpLate`: a helper's steps and the files it
 *  wrote with them), or its own feed where it has none. `who()` = the list, null when it is that no more: asked, never handed over. */
const cardsUnread = (e) => console.warn('[normalizer] the helpers\' cards still being read were not asked for:', (e && e.code) || 'an error');
const cardStoreOf = (session) => harnessReg.harnessOf(session.backend || 'claude').store || {};
function helperCardsLate(session, who) {
  try {
    const give = cardStoreOf(session).lateCards;
    if (typeof give !== 'function' || !who()) return;
    give(session, { awaited: () => who()?.cardsAwaited?.() || null, route: typeof session._acpLate === 'function' ? session._acpLate : (recs) => { for (const r of recs) feedLive(session, r); } });
  } catch (e) { cardsUnread(e); }
}
/** (2) EVERY OTHER LIST IS A WINDOW's ALONE (a View History's, an older page's over HTTP, the first page of the window that made the chat, which never
 *  attaches): it is kept nowhere here, so the window asks for the cards its rows wait for, by their calls (`cards-ask`), again on a new socket.
 *  A list of those rows alone is made here, and each card's edit of it is handed to `say`, `open()` = is the asker still there. The edit names the
 *  call: the window's own row bears another id. Never throws. */
async function helperCardsAsked(session, calls, say, open = () => true) {
  try {
    const { cardsFor, lateCards } = cardStoreOf(session);
    if (typeof cardsFor !== 'function' || typeof lateCards !== 'function') return;
    const recs = await cardsFor(session, calls);
    if (!recs.length || !open()) return;
    const mm = createMessageManager(session.backend || 'claude', 'cards');
    mm.cardsLate = true; mm.convertHistory(recs); mm.onOp(say);
    const route = (list) => {
      const steps = list.filter((r) => r.kind === 'sub');   // of a conversation that runs: where a card opens them, and into a timeline that is open
      if (steps.length && typeof session._acpLate === 'function') session._acpLate(steps);
      for (const r of list) if (r.kind !== 'sub') mm.processLive(r);
      // …and what a helper wrote that has ended is read now, in the background's share (nothing is drawn of it here): the next opening of such a window finds it read
      const ended = list.filter((r) => r.kind === 'subagent' && r.status && r.status !== 'running');
      if (ended.length && artifactHelperPrefetch) Promise.resolve(artifactHelperPrefetch(session, ended, { above: 'whole' })).catch(() => { });
    };
    lateCards(session, { awaited: () => (open() ? mm.cardsAwaited() : null), route, list: false });
  } catch (e) { cardsUnread(e); }
}
// lane browser-propose step 3: the conversation's PROPOSAL cards (the keeper's claim records carrying a proposal, as
// SW.proposalCardBlock blocks) — the SAME seam: a rebuild and a view-only history place them by time with the session cards
let proposalCardSource = null;
function setProposalCardSource(fn) { proposalCardSource = typeof fn === 'function' ? fn : null; }
// A LOST WRITE'S WARNING (lane cli-2-1-319-records r2): the transcript cannot carry its own loss, so src/server/writes-lost.js keeps the record and a
// rebuild / a view-only history replays it BY TIME through the handler the live record took. One line, by the record's uuid, on every road.
let writesLostSource = null;
function setWritesLostSource(fn) { writesLostSource = typeof fn === 'function' ? fn : null; }
const isWritesLostCard = (c) => !!(c && c.type === 'writes_lost' && c.record && c.record.subtype === 'session_writes_lost');
// THE LINE BETWEEN TWO CONVERSATIONS OF ONE CHAT (row B-8656, src/server/cleared-line.js): the hub's own record too, by the same road, but not by its time: it stands first of all in the conversation that begins behind it
let clearedSource = null;
function setClearedSource(fn) { clearedSource = typeof fn === 'function' ? fn : null; }
const isClearedCard = (c) => !!(c && c.type === 'cleared' && c.record && c.record.subtype === 'vs_cleared');
const isOwnRecord = (c) => isWritesLostCard(c) || isClearedCard(c);
const placeOwnRecord = (mm, c) => { if (typeof mm.replay === 'function') mm.replay(c.record, { at: Number(c.at) || 0 }); };
function browserSessionCards(q) {
  if (browserCardSource) { try { const r = browserCardSource(q || {}); if (Array.isArray(r)) return r; } catch (e) { console.warn('[normalizer] browser session cards not read:', e && e.message); } }
  return [];
}
/** The cards of a conversation (`{session}` live, `{conversationId}` for a view-only history) — never throws. */
function browserCardsFor(q) {
  const out = browserSessionCards(q).slice();
  if (writesLostSource) { try { const r = writesLostSource(q || {}); if (Array.isArray(r)) out.push(...r.filter(isWritesLostCard)); } catch (e) { console.warn('[normalizer] lost-write warnings not read:', e && e.message); } }
  if (clearedSource) { try { const r = clearedSource(q || {}); if (Array.isArray(r)) out.push(...r.filter(isClearedCard)); } catch (e) { console.warn('[normalizer] the line of a cleared chat not read:', (e && e.code) || 'an error'); } }
  if (proposalCardSource) { try { const r = proposalCardSource(q || {}); if (Array.isArray(r)) out.push(...r.filter(isProposalBlock)); } catch (e) { console.warn('[normalizer] browser proposal cards not read:', e && e.message); } }
  return out;
}
// ── BROWSER PROPOSAL CARDS (lane browser-propose step 3, the owner 2026-09-30: the agent proposes, the user approves
// with one click) — ONE VibeSpace card per proposal at the claim's position, keyed by the claim id
// (`{view id}:bp:{claim id}`: the live op and every rebuild name the SAME card), PATCHED IN PLACE on every change (an
// `edit` op carrying the new block — never a status, so the client patches the element it has instead of swapping it;
// feedback: a card re-created per update blinks). The block is SW.proposalCardBlock's (structure, never markup).
const isProposalBlock = (c) => !!(c && c.type === 'browser_proposal' && /^(?:bl|sr|pk)-[0-9a-f]{8}$/.test(String(c.id || ''))); // lane passkey-ui: + `pk-…` (a passkey card, the watch's own; int258: rebuilt from browser-propose cardSource ← the watch's passkeyCards) // lane site-reset: + `sr-…` (a site-reset proposal, the same card)
function placeProposalCard(mm, block, { emit = false } = {}) {
  if (!mm || !Array.isArray(mm.messages) || !mm.messageIndex || !isProposalBlock(block)) return null;
  const id = `${mm.sessionId || 'view'}:bp:${block.id}`;
  if (mm.messageIndex.has(id) || leftToPages(mm, block, { live: emit })) return null;
  const msg = { id, role: 'system', status: 'complete', content: [{ ...block }], ts: Number(block.at) || Date.now(), srcLine: null, uuid: null, turnIndex: mm.turnIndex || 0,
    toolCallId: null, toolName: null, toolStatus: null, permission: null, usage: null, taskInfo: null, meta: null, noticeKind: 'browser-proposal' };
  placeIn(mm, msg);
  mm.messageIndex.set(id, msg);
  if (emit && typeof mm._emit === 'function') mm._emit({ op: 'create', message: msg });
  return msg;
}
/** The card already drawn gets the new block IN PLACE (an `edit` op with `content` only); false = not drawn (or unchanged). */
function patchProposalCard(mm, block) {
  if (!mm || !mm.messageIndex || !isProposalBlock(block)) return false;
  const msg = mm.messageIndex.get(`${mm.sessionId || 'view'}:bp:${block.id}`);
  if (!msg) return false;
  if (JSON.stringify(msg.content && msg.content[0]) === JSON.stringify(block)) return false;
  msg.content = [{ ...block }];
  if (typeof mm._emit === 'function') mm._emit({ op: 'edit', id: msg.id, fields: { content: msg.content } });
  return true;
}
/** The live card (the runner's every change): through the same gate as every live writer — held in the rebuild's queue
 *  while one runs; before the first attach nothing is written (that attach's rebuild places it from the source).
 *  `place` false (row B-8656): the card of a conversation that this window has left — the one drawn is kept in step, and none is drawn anew */
function feedProposalCard(session, block, { place = true } = {}) {
  const mm = session && session._normalizer;
  if (!mm || !isProposalBlock(block)) return false;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'pcard', card: block, place }); return true; }
  if (!rebuiltView(session)) return false;
  return patchProposalCard(mm, block) || (place && !!placeProposalCard(mm, block, { emit: true }));
}
// ── DELIVERABLE CARDS (lane artifacts-model) — ONE card per deliverable row (src/artifacts.js cardBlock), placed where
// AF.cardPlacement says (lane artifacts-settle-position: a live birth at the tail; a rebuild's card at its own instant
// inside the loaded slab, or nowhere when the slab starts after it — the chip is its home), keyed by the row key (`{view id}:af:{hash of the key}`: the live op and every rebuild name the
// SAME card), PATCHED IN PLACE on every later write / edit (an `edit` op with `content` only — the live-card rule).
const isArtifactBlock = (c) => !!(c && c.type === 'artifact' && typeof c.key === 'string' && c.key);
function artifactKeyHash(s) { let h = 5381; for (const ch of String(s)) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(36) + '-' + String(s).length.toString(36); }
const artifactCardId = (mm, key) => `${mm.sessionId || 'view'}:af:${artifactKeyHash(key)}`;
/** `rebuilt` = a REBUILD places it (settle, a queued card): by its time against the slab `rebuildHistory` stamped on the
 *  normalizer (`artifactSlab`); a mid-list card is placed silently (a live `create` op is appended at the client's tail).
 *  `late` (settleLearned): one the list should have had, learned while it stands: at its own moment among the cards as they are now, and told with its place, as a browser session's card that came late (placeBrowserCard) */
function placeArtifactCard(mm, block, { emit = false, rebuilt = false, marks = undefined, late = false } = {}) {
  if (!mm || !Array.isArray(mm.messages) || !mm.messageIndex || !isArtifactBlock(block)) return null;
  const id = artifactCardId(mm, block.key);
  if (mm.messageIndex.has(id)) return null;
  const where = rebuilt ? AF.cardPlacement(block, mm.artifactSlab || {}) : 'tail';
  if (where === 'none') { if (Number(block.firstAt) > 0) leftToPages(mm, block); return null; }   // one with no moment has no page either: the chip is its home
  leavePages(mm, id, emit);   // written again now: its card is a birth at the tail (today's rule), and no older page's any more
  const msg = { id, role: 'system', status: 'complete', content: [{ ...block }], ts: Number(block.firstAt) || Date.now(), srcLine: null, uuid: null, turnIndex: mm.turnIndex || 0,
    toolCallId: null, toolName: null, toolStatus: null, permission: null, usage: null, taskInfo: null, meta: null, noticeKind: 'artifact' };
  const slot = where === 'at' || late ? Math.min(AF.timeSlot(mm.messages, msg.ts), mm.messages.length - floatCount(mm)) : mm.messages.length;
  const next = late ? mm.messages[slot] : null;
  if (next) { const prev = mm.messages[slot - 1]; msg.turnIndex = prev ? prev.turnIndex : Math.max(0, (next.turnIndex || 0) - (next.role === 'user' ? 1 : 0)); }   // its turn is the one it stands in
  if (rebuilt && typeof mm.tookBack === 'function' && mm.tookBack(msg.ts, slot, marks)) msg.rewound = 'rollback';   // r15689: laid after the conversion, so no cut met it
  if (slot < mm.messages.length - floatCount(mm)) mm.messages.splice(slot, 0, msg);
  else placeIn(mm, msg);
  mm.messageIndex.set(id, msg);
  if (next) { if (emit && typeof mm._emit === 'function') mm._emit({ op: 'create', message: msg, before: next.id, at: mm.posOf(slot), late: true }); return msg; }
  // emitted when it took the LAST PLACED place (the base's «appended at the tail» — r2 m10: with a person's unread message
  // afloat below, that place is above the block, and the create op carries {before, at})
  const at = typeof mm._indexNearEnd === 'function' ? mm._indexNearEnd(msg) : mm.messages.indexOf(msg);
  if (emit && at === mm.messages.length - 1 - floatCount(mm) && typeof mm._emit === 'function') mm._emit({ op: 'create', message: msg });
  return msg;
}
/** The card already drawn gets the row's new block IN PLACE; false = not drawn (or unchanged). `emit` false = a history pass. `pages`: one an older
 *  page lays says it too (a service's address; a write bears its card at the list's end instead) */
function patchArtifactCard(mm, block, { emit = true, pages = false } = {}) {
  if (!mm || !mm.messageIndex || !isArtifactBlock(block)) return false;
  const msg = mm.messageIndex.get(artifactCardId(mm, block.key));
  if (!msg) { if (pages) retellDue(mm, artifactCardId(mm, block.key), block); return false; }
  const { autoOpen, ...next } = block; // the open is a birth's — a patch never re-opens
  if (JSON.stringify(msg.content && msg.content[0]) === JSON.stringify(next)) return false;
  msg.content = [next];
  if (emit && typeof mm._emit === 'function') mm._emit({ op: 'edit', id: msg.id, fields: { content: msg.content } });
  return true;
}
/** The live card (src/server/artifact-registry.js): held in the rebuild's queue while one runs, else placed / patched
 *  in the live normalizer like every live record (feedLive has no history gate). NO `_historyLoaded` gate (lane
 *  artifacts-e2e): a chat created in the UI is never attached by its creator (2.368.4), so the flag stays false until
 *  another attach — the real-Opus e2e lost the first deliverable's card, the chip and the auto-open on exactly that
 *  path; a later first attach rebuilds and derives the same card id from the transcript. */
function feedArtifactCard(session, block) {
  const mm = session && session._normalizer;
  if (!mm || !isArtifactBlock(block)) return false;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'acard', card: block }); return true; }
  return patchArtifactCard(mm, block) || !!placeArtifactCard(mm, block, { emit: true });
}
/** The rebuild's / history read's derivation: the harness hook over every record, folded AFTER the record (the hook
 *  has no afterRecord — the PREVIOUS record folds before the next one), its cards placed/patched silently. */
// B-299b (the row's member after A6, 主开发 r604 / r648): a record bringing more than DERIVE_PACED ops folds them PACED — a loop turn once
// DERIVE_TURN_MS of work ran (the live door's rule). MEASURED: past the rows' 500 cap each new row costs ~1 ms (one Task end with
// 3 000 helper writes held the rebuild's loop 2.5–2.8 s in one fold). The conversion awaits that fold before it feeds the next record
// (message-window convertHistoryAsync), so the rows and the cards are the unpaced fold's, in the same order and the same places.
const DERIVE_PACED = 64, DERIVE_TURN_MS = 20;
/** `from` (E8 unit 11): what an earlier derivation of this very list knew where it ended ({ rows, runs, seen }); it goes on from there. `laid(block)` = who places a card made here */
function artifactDeriver(mm, { artifactsOf, cwd = '', host = '', helper = null, quoted = undefined, above = false, keeps = false }, { from = null, laid = (b) => placeArtifactCard(mm, b) } = {}) {
  let rows = from ? from.rows : {};
  let prev = null;
  const hstate = from ? { runs: from.runs, seen: from.seen } : { runs: new Map(), seen: new Set() }; // lane artifacts-handover: the helper door's state for THIS derivation
  const who = helper ? { backend: helper.backend, cwd, host, claudeSessionId: helper.sessionId } : null;
  let read = null;
  const fold = (raw) => {
    let ops = [];
    try { ops = artifactsOf(raw) || []; } catch { ops = []; }
    if (raw && (raw.parent_tool_use_id || raw.isSidechain)) ops = []; // a helper's own record: the helper door folds it at the Task's end
    if (helper && artifactHelperSource && raw) { try { ops = ops.concat(artifactHelperSource(who, raw, hstate, read) || []); } catch { } }
    ops = AF.quotedOps(ops, quoted); // r10: a tray answer's quote is the agent's only when it quotes the conversation's ask (no source: nobody's)
    if (ops.length <= DERIVE_PACED) { try { for (const o of ops) applyOp(raw, o); } catch (e) { throw foldError(e, raw); } return null; }
    return (async () => { try { let t0 = Date.now(); for (const o of ops) { if (Date.now() - t0 >= DERIVE_TURN_MS) { await new Promise((r) => setImmediate(r)); t0 = Date.now(); } applyOp(raw, o); } } catch (e) { throw foldError(e, raw); } })();
  };
  // a fold that throws names the record it was folding (the conversion's journal line says it — 主开发 r751)
  const foldError = (e, raw) => { if (e && typeof e === 'object' && !e.record) { try { e.record = raw; } catch { } } return e; };
  function applyOp(raw, o) {
    const r = AF.apply(rows, { host, cwd, ...o, at: recordAt(raw), by: AF.opAuthor(o) }); // the person's own page link stays theirs (lane artifacts-by-intent)
    if (r.skipped || !r.row) return;
    rows = r.rows;
    if (mm && AF.cardWorthy(r.row)) { const b = AF.cardBlock(r.row); if (!patchArtifactCard(mm, b, { emit: false })) laid(b); }   // no `mm`: rows alone (artifactsAbove)
  }
  const prefetch = async (records) => {
    if (!who || !artifactHelperPrefetch) return;
    const runs = new Map(hstate.runs);   // the helpers started before these records; the walk adds the ones they start, and the next answer goes on from both
    try { read = await artifactHelperPrefetch(who, records, { runs, ...(above ? { above } : {}), ...(keeps ? { keeps } : {}) }); if (read) hstate.runs = runs; } catch { read = null; }
  };
  // `before` answers the previous record's fold — a promise when it is paced (the conversion awaits it); `end` is awaited
  return { prefetch, behind: () => (read && read.behind) || null, alone: () => !(read && read.ops && read.ops.size), before: (raw) => { const p = prev ? fold(prev) : null; prev = raw; return p; }, end: async () => { if (prev) await fold(prev); prev = null; return rows; }, state: () => ({ rows, runs: hstate.runs, seen: hstate.seen }) };
}
/** THE ROWS OF A WHOLE FILE, as the reader's walk folded them (主开发 r18345 c; src/walk-made.js), finished here → the rows | null. What a tray answer quotes and what a helper wrote is folded as a rebuild folds it, by itself, for it stands among the
 *  walk's own by its time and not behind them: the two parts are joined (AF.join: who made a file first, who changed it last, the counts added) */
async function artifactsAbove(session, { rows, asks, whole = false }) {
  const mm = session && session._normalizer, o = mm ? artifactsOptsOf(session, mm.sessionId) : null;
  if (!o) return null;
  if (!asks.length) return rows;
  const derive = artifactDeriver(null, { ...o, above: whole ? 'whole' : true, artifactsOf: (x) => x.quotes || [] });
  await derive.prefetch(asks);
  let from = Date.now();
  for (const x of asks) { await derive.before(x); if (Date.now() - from < DERIVE_TURN_MS) continue; await new Promise((r) => setImmediate(r)); from = Date.now(); }   // a turn of the loop once that much of one went
  return AF.join(rows, await derive.end(), { sum: true });
}
// lane artifacts-registries: the pages / designs rows a rebuild reads from THEIR stores (src/server/artifact-registry.js
// storeRowsOf, set by its configure) — the third merge input beside the transcript's derivation and the persisted rows
let artifactStoreSource = null;
function setArtifactStoreSource(fn) { artifactStoreSource = typeof fn === 'function' ? fn : null; }
// lane artifacts-services: the conversation's SERVICE rows (the jobs engine's, derived at every read — never merged into
// the persisted rows); a rebuild draws their cards beside the others
let artifactServiceSource = null;
function setArtifactServiceSource(fn) { artifactServiceSource = typeof fn === 'function' ? fn : null; }
// lane artifacts-handover: THE HELPER DOOR (src/server/artifact-registry.js helperOps, set by its configure) — a record
// that ends a Task / workflow agent brings the helper transcript's writes as this conversation's rows (via: subagent);
// B-299b: `prefetch` reads every helper the records name OFF the loop before the derivation — the fold reads none
// `learn` (row B-512b): of a harness whose histories do not wait for those reads, the live list learns the files behind its answer
let artifactHelperSource = null, artifactHelperPrefetch = null, artifactHelperLearn = null;
function setArtifactHelperSource(fn, prefetch = null, learn = null) { artifactHelperSource = typeof fn === 'function' ? fn : null; artifactHelperPrefetch = typeof prefetch === 'function' ? prefetch : null; artifactHelperLearn = typeof learn === 'function' ? learn : null; }
// lane artifacts-by-intent r6: THE REBUILD'S STAMP PERSISTED (src/server/artifact-registry.js persistSoon, set by its
// configure) — a merge that stamped a row `shown` the persisted rows lacked writes the rows at once, like any op would
let artifactPersistSink = null;
function setArtifactPersistSink(fn) { artifactPersistSink = typeof fn === 'function' ? fn : null; }
// lane artifacts-by-intent r10: WHOSE ITEM A TRAY ANSWER QUOTES (src/server/artifact-registry.js askIdOf, set by its
// configure) — `(session, sessionId) → (itemId) → bool`: the rebuild keeps a quote's links only when it quotes an ask
let artifactQuoteSource = null;
function setArtifactQuoteSource(fn) { artifactQuoteSource = typeof fn === 'function' ? fn : null; }
function artifactServiceRows(session) { if (!artifactServiceSource) return {}; try { return artifactServiceSource(session) || {}; } catch { return {}; } }
function artifactStoreRows(session, sessionId) {
  if (!artifactStoreSource) return {};
  try { return artifactStoreSource(session, sessionId) || {}; } catch (e) { console.warn('[normalizer] registry rows not read:', e && e.message); return {}; }
}
/** After the derivation merged with the persisted rows: every deliverable's card says the merged counts (a user's save
 *  lives only in the persisted rows) — patched, or (a card the slab's derivation did not draw) placed at its own instant
 *  inside the loaded slab, NEVER appended for a write older than the slab (lane artifacts-settle-position). */
function settleArtifactCards(mm, rows) {
  let marks;   // where the rewinds' messages stand: read once for all the cards of this settle
  for (const row of Object.values(rows || {})) {
    if (!AF.cardWorthy(row)) continue;
    const b = AF.cardBlock(row);
    if (!patchArtifactCard(mm, b, { emit: false })) placeArtifactCard(mm, b, { rebuilt: true, marks: marks || (marks = typeof mm.pressMarks === 'function' ? mm.pressMarks() : []) });
  }
}
/** …and of the rows that moved (`now`: as such a row is by then) because the records above the list were read (artifactsAbove), a list that stands, a turn of the loop once DERIVE_TURN_MS went; `goes`: is it still that list: a drawn card says its row's new counts where it is; one from before the list goes to its older page. ONE WHOSE MOMENT
 *  IS IN THE LIST (a helper's file, read behind the load) is laid there and told as a card of the past: each page draws it at its place, or counts it. Laid without a word it would move every place the pages know */
async function settleLearned(mm, rows, now = (row) => row, goes = () => true) {
  let marks = null, from = Date.now();   // where the rewinds' messages stand: read once for all the cards of one turn
  for (const was of rows) {
    if (Date.now() - from >= DERIVE_TURN_MS) { await new Promise((r) => setImmediate(r)); if (!goes()) return; marks = null; from = Date.now(); }
    const row = now(was);
    if (!row || !AF.cardWorthy(row)) continue;
    const b = AF.cardBlock(row);
    if (!patchArtifactCard(mm, b)) placeArtifactCard(mm, b, { rebuilt: true, late: true, emit: true, marks: marks || (marks = typeof mm.pressMarks === 'function' ? mm.pressMarks() : []) });
  }
}
/** THE ONE writer of a browser-session card into a normalizer (any harness: every normalizer keeps `messages`,
 *  `messageIndex`, `turnIndex`, `_emit`). Idempotent by id. `emit` = a live op; a history conversion emits nothing.
 *  `late` = a card of the PAST (its record was read after this history was drawn, or its act waited for that read): it takes the place its
 *  time gives it — never below what came after it; its op says the place, and `late`: the page draws it there, or only counts it. A slab
 *  with no stamped record cannot say a place: the end, as a rebuild (AF.cardPlacement's rule). */
function placeBrowserCard(mm, card, { emit = false, late = false } = {}) {
  if (!mm || !Array.isArray(mm.messages) || !mm.messageIndex) return null;
  const block = browserCardBlock(card);
  if (!block) return null;
  const id = `${mm.sessionId || 'view'}:bs:${block.session}:${block.phase}`;
  if (mm.messageIndex.has(id) || leftToPages(mm, card, { live: emit && !late })) return null;
  const msg = { id, role: 'system', status: 'complete', content: [block], ts: block.at || Date.now(), srcLine: null, uuid: null, turnIndex: mm.turnIndex || 0,
    toolCallId: null, toolName: null, toolStatus: null, permission: null, usage: null, taskInfo: null, meta: null, noticeKind: 'browser-session' };
  const list = mm.messages, slot = late && !(mm.artifactSlab && !mm.artifactSlab.slabFirstAt) ? Math.min(AF.timeSlot(list, msg.ts), list.length - floatCount(mm)) : list.length;
  const next = list[slot] || null;   // the card it goes before
  if (next) {
    const prev = list[slot - 1];   // its turn is the one it stands in, so the turn map reads as before
    msg.turnIndex = prev ? prev.turnIndex : Math.max(0, (next.turnIndex || 0) - (next.role === 'user' ? 1 : 0));
    list.splice(slot, 0, msg);
  } else placeIn(mm, msg);
  mm.messageIndex.set(id, msg);
  if (emit && typeof mm._emit === 'function') mm._emit({ op: 'create', message: msg, ...(next ? { before: next.id, at: mm.posOf(slot), late: true } : {}) });
  return msg;
}
/** A record's own instant, read by the field its harness WRITES (lane agy-harness-fixes): the transcripts' ISO
 *  `timestamp`, else the ACP / agy wrappers' `ts` (ISO or ms — acp-message-manager's toTs reads the same field). Before,
 *  only `timestamp` was read ⇒ every ACP/agy record said 0 ⇒ an unstamped slab ⇒ every rebuilt deliverable card at the
 *  tail. A record with neither (a stdout-ring record) never moves a card. */
function recordAt(raw) {
  if (!raw) return 0;
  const v = typeof raw.timestamp === 'string' ? raw.timestamp : raw.ts;
  const t = typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN;
  return Number.isFinite(t) && t > 0 ? t : 0;
}
/** The loaded slab's instants (lane artifacts-settle-position): its first and last STAMPED record — a big conversation
 *  loads a tail-only slab, so a row written before `slabFirstAt` has no place in it. 0 = no stamped record. */
function slabOf(records, inside = false) {
  const list = Array.isArray(records) ? records : [];
  let slabFirstAt = 0, slabLastAt = 0;
  for (let i = 0; i < list.length && !slabFirstAt; i++) slabFirstAt = recordAt(list[i]);
  for (let i = list.length - 1; i >= 0 && !slabLastAt; i--) slabLastAt = recordAt(list[i]);
  if (inside && slabLastAt < slabFirstAt) for (const r of list) slabLastAt = Math.max(slabLastAt, recordAt(r));
  return { slabFirstAt, slabLastAt };
}
/** convertHistoryAsync with the browser cards placed BY TIME: a card goes before the first record stamped after it;
 *  the rest (after every stamped record) at the end. */
// lane group-report-card: the list may also hold GROUP cards (the ring's report cards) — each placed at its own
// instant (`GC.placeAt`: the injection + the slack, so the turn's user record comes first) through its own writer.
const cardPlaceAt = (c) => (GC.isGroupCard(c) ? GC.placeAt(c) : isClearedCard(c) ? 1 : isArtifactBlock(c) ? (Number(c.firstAt) || 0) + 1 : (Number(c && c.at) || 0));   // a deliverable stands behind the record of its very moment (AF.timeSlot)
/** its own moment: a group's card is LAID a little later (GC.placeAt) */
const cameAt = (c) => (GC.isGroupCard(c) ? Number(c.shownAt) || 0 : isArtifactBlock(c) ? Number(c.firstAt) || 0 : cardPlaceAt(c));
// C1: the ring's notices and its one counted line ride the same seam (`vs-notice` / `vs-notices-dropped` markers, rebuildHistory)
const isNoticeDue = (c) => !!c && (c.type === 'vs-notice' || c.type === 'vs-notices-dropped');
function placeNoticeDue(mm, c) {
  if (c.type === 'vs-notices-dropped') {
    if (typeof mm._create !== 'function') return null;
    if (typeof mm._leaveRecord === 'function') mm._leaveRecord();   // placed between two records: part of neither
    return mm._create({ role: 'system', status: 'complete', ts: Number(c.at) || Date.now(), noticeKind: 'notices-dropped', content: [{ type: 'system_info', text: NR.droppedText(c.n), noticesDropped: c.n }] });
  }
  const e = c.entry, was = e.msg;
  const m = mm.injectPeerCard(asOwn({ ...e.card, belongsTo: null, resetCredit: (was && was.resetCredit) || e.card.resetCredit || null, at: Number(e.at) || 1 }));
  if (m) {
    // r7351: a notice a REWIND marked keeps its mark (the cut's kind) — the conversion marks only what its own rows reach
    if (was && was.rewound && !m.rewound) m.rewound = was.rewound;
    e.msg = m;   // re-pointed: a later fact (a credit used) edits the card this view shows now
  }
  return m;
}
/** r7351 S1: A CREDIT OFFER ANSWERED WHILE A REBUILD IS IN FLIGHT STAYS ANSWERED. A later fact about accounts `keys` (a credit used, a
 *  reading) resolves the open offers of the view (the manager's own list), AND of the session's ring — whose entry may point at a card
 *  of the manager the rebuild just replaced (its new one holds no offer yet): the ring's copy is resolved too, so the rebuild places it
 *  answered. A ring card the view still shows but its manager no longer lists gets its edit op. → how many cards it resolved */
function resolveOffersOf(session, keys, ev) {
  const mm = session && session._normalizer;
  let n = 0;
  try { if (mm && typeof mm.resolveResetCreditOffers === 'function') n += mm.resolveResetCreditOffers(keys, ev) || 0; } catch { }
  const list = session && session._noticeCards && Array.isArray(session._noticeCards.list) ? session._noticeCards.list : [];
  const ks = new Set((Array.isArray(keys) ? keys : [keys]).filter(Boolean).map(String));
  for (const e of list) {
    const m = e && e.msg, rc = m && m.resetCredit;
    if (!rc || rc.resolved || !ks.has(String(rc.accountKey || ''))) continue;
    const res = offerResolution(rc, m.ts, ev);
    if (!res) continue;
    m.resetCredit = { ...rc, resolved: res };
    n++;
    try { if (mm && mm.messageIndex && mm.messageIndex.get(m.id) === m && typeof mm._emit === 'function') mm._emit({ op: 'edit', id: m.id, fields: { resetCredit: m.resetCredit } }); } catch { }
  }
  return n;
}
/** The ring's markers for a rebuild: the counted line first (at the time of the newest notice the bound dropped — where the dropped
 *  ones were, after an open offer kept from before them), then each notice at its own time. */
function noticeDues(session) {
  const ring = session && session._noticeCards;
  const list = NR.byTime(ring);
  const out = [];
  // the counted line goes IN the list where the dropped ones were (NR.lineIndex): the seam's sort is by time and keeps this order
  // for equal times, so notices of one millisecond stand on the right side of it
  const k = ring && ring.dropped > 0 ? NR.lineIndex(ring, list) : -1;
  const line = k < 0 ? null : { type: 'vs-notices-dropped', n: ring.dropped, at: Number(ring.droppedAt) || (list.length ? Number(list[0].at) || 0 : 0) };
  list.forEach((entry, i) => { if (i === k) out.push(line); out.push({ type: 'vs-notice', entry, at: Number(entry.at) || 0 }); });
  if (line && k === list.length) out.push(line);
  return out;
}
// ── WHAT STANDS ABOVE A LOAD's FIRST RECORD IS THE OLDER PAGES' (E8 cut (ii), the other half of unit 10; 主开发 r16001) ⇒ kb-file-structure «src/card-homes.js» ──
// A load of a file's newest part has no place for a card of the time before it, and heaped them all above its first record. Now they are KEPT
// ASIDE on the manager (`olderDues`: the card's id → {c, at, came}, memory only) and each older page lays the ones of its own lines
// (src/server/card-lines.js ownCards). ONLY where the older pages can bring them, judged by the seam that judges an older read
// (src/history-seam.js seamOfAsk: a live conversation of this machine that knows the byte its load begins at); every other load has no
// `olderDues` and keeps the heap. WHAT STILL WAITS for a person stays in the list whatever its age: a proposal that is open, that runs, or that
// failed (its buttons are live), a passkey asked for, an offer with its button.
/** The cards kept for the older pages. `rev` MOVES WITH EACH THAT JOINS OR SAYS SOMETHING NEW (主开发 r16333), and the card wears it: so the search index
 *  knows which it has not been sent (their number alone says nothing of a card that changed) */
class Dues extends Map {
  constructor(from = null) { super(); this.rev = 0; if (from) { for (const [id, due] of from) super.set(id, due); this.rev = from.rev; } }   // `from`: a pile made anew of another, its count going on
  set(id, due) { due.rev = ++this.rev; return super.set(id, due); }
  retell(due, c) { due.c = c; due.rev = ++this.rev; }
}
const KEPT_CARD = 'kept-card';   // a due of no store: the card itself (`card`), which nothing gives back. It left the list by a floor (src/server/history-floor.js), which knows between which lines it stood (`after`, `pos`, `told`) and its place in the list (`seat`)
const dueWaits = (c) => (isProposalBlock(c) ? ['open', 'approved', 'failed'].includes(c.state) : c.type === 'vs-notice' && NR.isWaiting(c.entry));
const dueId = (mm, c) => (GC.isGroupCard(c) ? GC.cardId(mm.sessionId, c.group) : isArtifactBlock(c) ? artifactCardId(mm, c.key)
  : `${mm.sessionId}:${isProposalBlock(c) ? `bp:${c.id}` : isOwnRecord(c) ? `u:${c.record.uuid}` : c.type === 'vs-notice' ? `n:${c.entry.seq}` : c.type === 'vs-notices-dropped' ? 'n:dropped' : `bs:${c.session}:${c.phase}`}`);
/** is this card an older page's? Kept aside then (true). `live` = it is told now: one no page knows is born now and stands at the list's end, whatever
 *  a clock that was set back says of its time; a proposal a page may have drawn already is told there that it changed */
function leftToPages(mm, c, { live = false } = {}) {
  if (!mm.olderDues || cardPlaceAt(c) > mm.artifactSlab.slabFirstAt) return false;
  const id = dueId(mm, c);
  if (dueWaits(c)) { leavePages(mm, id, live); return false; }
  if (mm.olderDues.has(id)) { retellDue(mm, id, c, live && isProposalBlock(c)); return true; }
  if (live) return false;
  mm.olderDues.set(id, { id, c, at: cardPlaceAt(c), came: cameAt(c) });
  noteAside(mm.sessionId);
  return true;
}
/** a card kept for the pages stands in the list from now on: no page lays it any more, and one that drew it is told (`tell`), before the list's is born */
function leavePages(mm, id, tell) { if (mm.olderDues && mm.olderDues.delete(id) && tell) mm._emit({ op: 'edit', id, fields: { movedOn: true } }); }
/** an older page's card that says something new: the next page draws it, and one that drew it already is told (`tell`) */
function retellDue(mm, id, c, tell = true) {
  const due = mm.olderDues ? mm.olderDues.get(id) : null, { autoOpen, ...next } = c, itself = due && due.c.type === KEPT_CARD;   // a card kept as it is goes on saying where it stood: its store may name no moment
  if (!due || JSON.stringify(itself ? due.c.card.content[0] : due.c) === JSON.stringify(next)) return;
  mm.olderDues.retell(due, itself ? { ...due.c, card: { ...due.c.card, content: [next] } } : next);
  if (tell) mm._emit({ op: 'edit', id, fields: { content: [{ ...next }] } });
}
/** THE LOADS OF THIS HUB'S RUN THAT KEPT CARDS ASIDE, by their session's id, newest last: a window stays open when its session ends or takes another
 *  conversation, and an older page it asks then can lay none of them: that is said (src/server/card-lines.js ownCards). By the session alone: its
 *  conversation's id may change under the same list (a fork gets its own at its first record) */
const ASIDE = new Set(), ASIDE_MAX = 512;
function noteAside(sid) { ASIDE.delete(sid); ASIDE.add(sid); if (ASIDE.size > ASIDE_MAX) ASIDE.delete(ASIDE.values().next().value); }
const keptAside = (sid) => ASIDE.has(String(sid || ''));
/** THE CARDS of these dues, each made new by its own maker on a manager of their own: copies for one reply, never the hub's, and they say so
 *  (`aside: 'pages'`: `movedOn` takes away such a copy alone, never a copy of the list's own card on a page). → [{ card, pos, at, came, own?, after?, seat? }] (`own`: a card kept as it is, and where it stood) */
function drawDues(mm, dues, backend = 'claude') {
  const made = createMessageManager(backend, mm.sessionId);
  return dues.flatMap(({ id, c, at, came, pos, after, seat }) => {
    if (c.type === KEPT_CARD) return [{ card: { ...c.card, aside: 'pages' }, own: true, pos, at, came, after, seat }];
    const n = made.messages.length;
    if (isArtifactBlock(c)) placeArtifactCard(made, c); else placeAnyCard(made, c.entry ? { ...c, entry: { ...c.entry } } : c);   // a notice's maker re-points its entry at the card it made: a copy's
    const card = made.messages[n];
    return card ? [{ card: Object.assign(card, { id, aside: 'pages' }), pos, at, came }] : [];
  });
}
/** WHAT THE STORES SAY OF THESE CARDS OF THE LIST (a floor lets them leave: src/server/history-floor.js): each one's due, from the lists a rebuild hands its
 *  conversion (rebuildHistory) and the deliverables' rows, and only where its maker draws it again. A store has a bound: one it let go has none here.
 *  A notice's card wears no id of its store's (its ring's entry points at it) and the counted line none at all. → Map(card → { key (what the older pages'
 *  dues go by), id (the card's own), c, at, came }) */
function duesFor(session, cards) {
  const mm = session._normalizer, out = new Map();
  if (!cards.length) return out;
  const byId = new Map(cards.map((m) => [m.id, m])), line = cards.find((m) => m.noticeKind === 'notices-dropped');
  const rows = [...Object.values(session._artifacts || {}), ...Object.values(artifactServiceRows(session))].filter(AF.cardWorthy).map(AF.cardBlock);
  const held = (m) => (m && byId.get(m.id) === m ? m : null);   // a notice's entry may still point at its card of a list before this one, whose name (a count of that list's own) another card wears now
  for (const c of [...browserCardsFor({ session }), ...GC.ringCards(session._groupCards), ...noticeDues(session), ...rows]) {
    if (!(GC.isGroupCard(c) || isNoticeDue(c) || isProposalBlock(c) || isOwnRecord(c) || (isArtifactBlock(c) && Number(c.firstAt) > 0) || browserCardBlock(c))) continue;   // a deliverable with no moment has no page (placeArtifactCard)
    const key = dueId(mm, c), card = c.type === 'vs-notice' ? held(c.entry.msg) : c.type === 'vs-notices-dropped' ? line : byId.get(key);
    if (card && !out.has(card)) out.set(card, { key, id: card.id, c, at: cardPlaceAt(c), came: cameAt(c) });
  }
  const drawn = new Set(drawDues(mm, [...out.values()], session.backend || 'claude').map((d) => d.card.id));
  for (const card of [...out.keys()]) if (!drawn.has(card.id)) out.delete(card);
  return out;
}
const placeAnyCard = (mm, c) => (leftToPages(mm, c) ? null : GC.isGroupCard(c) ? placeGroupCard(mm, c) : isNoticeDue(c) ? placeNoticeDue(mm, c) : isProposalBlock(c) ? placeProposalCard(mm, c) : isOwnRecord(c) ? placeOwnRecord(mm, c) : placeBrowserCard(mm, c));
/** …in the order in which they are laid: the line of a chat that was cleared first, then each by its time */
const cardsInOrder = (cards) => cards.slice().sort((a, b) => Number(isClearedCard(b)) - Number(isClearedCard(a)) || cardPlaceAt(a) - cardPlaceAt(b));
// lane artifacts-model: `opts.artifacts` = {artifactsOf, cwd, host} (src/server/artifact-registry.js deriveOpts) derives
// the conversation's deliverable rows from the SAME records and places their cards; the rows land on `mm.derivedArtifacts`.
// E8 unit 11 (主开发 r16307): `opts.view` = a window's own list as it is kept (src/view-list.js draft). Before its record `n` the kept cards are laid where they stood, and nothing is derived
// there again; from `n` on as ever, and what is laid is said back (`view.out`), so the next answer lays it at the same place.
async function convertWithCards(mm, records, cards, opts = {}) {
  const { artifacts = null, view = null, of = null, ...rest } = opts || {};   // `of`: whose records these are (rebuildHistory)
  let i = 0;   // the record about to be fed
  const laid = [], lay = (c) => { const n = mm.messages.length, m = isArtifactBlock(c) ? placeArtifactCard(mm, c) : placeAnyCard(mm, c); if (view && mm.messages.length > n) laid.push({ j: i, key: dueId(mm, c), c }); return m; };
  const derive = artifacts && typeof artifacts.artifactsOf === 'function' ? artifactDeriver(mm, artifacts, { from: view ? view.state : null, laid: lay }) : null;
  const due = cardsInOrder((cards || []).filter((c) => GC.isGroupCard(c) || isNoticeDue(c) || isProposalBlock(c) || (isOwnRecord(c) && !(of && isClearedCard(c) && c.record.of !== of)) || browserCardBlock(c)));
  // the line of a chat that was cleared, in a list that begins farther down in its file and leaves no card to its older pages (a View History, a paired machine's chat): what those bring stands above it, so it says that the conversation began at a clear, and not that it does here
  if (!mm.olderDues && (require('./session-store').residentStartOf(records) || {}).byte > 0) due.forEach((c, k) => { if (isClearedCard(c)) due[k] = { ...c, record: { ...c.record, begun: true } }; });
  const cuts = typeof mm.readPresses === 'function' ? mm.readPresses(records) : [];
  if (!due.length && !derive && !view) return mm.convertHistoryAsync(records, rest);
  const kept = view ? view.laid : [], firsts = view && view.owed ? new Map() : null;
  if (view) {
    const now = new Map(due.map((c) => [dueId(mm, c), c]));   // a kept card says what its store says of it now; one the store let go stands as it was laid
    for (const x of kept) if (now.has(x.key)) x.c = now.get(x.key);
    const stood = new Set(kept.map((x) => x.key));
    for (let k = due.length - 1; k >= 0; k--) if (stood.has(dueId(mm, due[k])) || (view.owed && !isProposalBlock(due[k]) && !isOwnRecord(due[k]))) due.splice(k, 1);   // owed: the browser's own are sent to the window when they are read (browserCardsLate)
  }
  const freeCut = (raw) => { if (cuts.length && cuts[0].record === raw) cuts.shift(); };   // the press of this rewind's row has come
  let from = 0;   // the list's length once the cards before this record were laid: the record's own first card stands there
  const first = () => { const m = firsts && mm.messages[from]; if (m && !firsts.has(m.id)) firsts.set(m.id, i - 1); };
  /** in a kept list, before the record `i` → is it one the list went through already */
  const again = (raw) => {
    first();
    if (view.flushAt.has(i) && mm._pendingRowCut) mm._flushRowCut(false);   // the list ended here once, on a rewind's row: its notice was drawn, and stands
    if (view.flushAt.has(i) && mm._backAt) mm._backAt.stays = true;   // …or between the first row written after a rewind in the terminal and its proof: what was counted keeps its place, the notice comes behind it
    while (kept.length && kept[0].j <= i) lay(kept.shift().c);
    if (i >= view.n) return false;
    freeCut(raw);
    return true;
  };
  // 主开发 r15689: A CARD AND A REWIND, IN THE ORDER THEY CAME. The CLI's row of a rewind says no time, its press does (rewind-cut.js pressesAmong): every
  // card that came before the press is laid before the row is read, so its cut takes them; the rest stand behind it, and wait for it: a machine whose
  // clock is ahead has records of a later time above its row (r15835). No press known: as before
  const placeDue = (raw) => {
    const press = typeof mm.rewindMoment === 'function' ? mm.rewindMoment(raw) : null, at = recordAt(raw);
    freeCut(raw);
    if (press) { for (const c of due.filter((x) => cameAt(x) <= press.at)) { due.splice(due.indexOf(c), 1); lay(c); } return; }
    while (due.length && (isClearedCard(due[0]) || (at && cardPlaceAt(due[0]) <= at && !(cuts.length && cameAt(due[0]) > cuts[0].at)))) lay(due.shift());   // (the line of a chat that was cleared, before any record: the program's first ones behind a clear say no time)
  };
  const fed = () => { from = mm.messages.length; i++; }, placed = (raw) => { placeDue(raw); fed(); };
  const beforeRecord = (raw) => { if (view && again(raw)) { fed(); return null; } let p = null; try { p = derive ? derive.before(raw) : null; } catch (e) { fed(); throw e; } if (p) return p.then(() => placed(raw), (e) => { placed(raw); throw e; }); placed(raw); return null; }; // a paced fold first, the due cards after it (a fold that failed too)
  if (derive) await derive.prefetch(view && view.n ? records.slice(view.n) : records);
  await mm.convertHistoryAsync(records, { ...rest, beforeRecord, goesOn: !!view });
  if (view) { first(); while (kept.length) lay(kept.shift().c); }
  if (derive) { mm.derivedArtifacts = await derive.end(); const asks = derive.behind(); mm.helperFilesOwed = asks && { asks, own: derive.alone() ? mm.derivedArtifacts : {} }; }   // `own`: the list's own rows, where no helper's file was folded into them: the two are parts, and their counts are added
  while (due.length) lay(due.shift());
  if (view) {
    for (const x of laid) if (isArtifactBlock(x.c)) { const m = mm.messageIndex.get(x.key); if (m) x.c = m.content[0]; }   // …as the records behind it left it
    const end = records[records.length - 1];
    view.out = { n: records.length, laid, state: derive ? derive.state() : null, firsts, flushEnd: (!!end && end.type === 'last-prompt' && end.rewound === true) || !!mm._backAt };
  }
  return mm.messages;
}
/** The live card (the recorder's `onSession`; `late`: its act waited for the record's first read): through the same gate as every live writer — held in the rebuild's
 *  queue while one runs; before the first attach nothing is written (that attach's rebuild derives it from the marker). */
function feedBrowserCard(session, card, { late = false } = {}) {
  const mm = session && session._normalizer;
  if (!mm || !browserCardBlock(card)) return false;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'bcard', card, late }); return true; }
  if (!rebuiltView(session)) return false;
  return !!placeBrowserCard(mm, card, { emit: true, late });
}
/** verify r6 (S2, MEDIUM — the replay vs the transcript's own record): a card the delivery ladder emitted after a
 *  SUCCESSFUL post carries `recorded` = the exact text the CLI's transcript now holds (a JSONL user record with
 *  origin.kind 'peer' — the CLI wraps it: "Another Claude session sent a message:\n…"); message-manager.injectPeerCard's
 *  contract is that such a card is in-memory only and A REBUILD RENDERS THE RECORD INSTEAD. So a held (or queued) card
 *  is replayed only when no not-yet-consumed peer-message the rebuild rendered CONTAINS its recorded text — each
 *  rendered record answers for ONE card (a same-body repeat, delivered twice and recorded twice, keeps its two cards:
 *  the 2.362.2 lesson). A display-only card (no `recorded`: the takeover card, an auto-resume notice, a stash drain)
 *  is always replayed — the transcript never carries it. */
// lane peer-card-sender (B-9fd6): a record whose card was re-drawn from a framed group report is matched by the words the
// CLI RECORDED (message-manager PEER_RECORDED), never by its card text
const peerTextOf = (m) => { if (m && typeof m[PEER_RECORDED] === 'string') return m[PEER_RECORDED]; const c = m && m.content; return Array.isArray(c) ? c.map((b) => (b && typeof b.text === 'string' ? b.text : '')).join('\n') : String(c || ''); };
/** lane group-report-card: a WAKE's card after a restart. The CLI recorded the ladder's post (a peer user record the
 *  rebuild just rendered as a name-less "Message from another session" card holding the whole agent-facing report);
 *  the ring kept the card's facts and `recordedHead`. The record that holds that text is UPGRADED IN PLACE into the
 *  group card it was live — the sender → the group, the message that woke it — keeping its id and its position; each
 *  record answers ONE card; a card whose record is not in the transcript draws nothing (never a second card). */
function upgradeWakeCards(mm, ring) {
  const wakes = GC.ringWakeCards(ring);
  if (!wakes.length || !mm || !Array.isArray(mm.messages)) return 0;
  // a record already drawn from its OWN framed report (B-9fd6, the fallback) is upgraded too: the ring's card is the one it was live
  const pool = mm.messages.filter((m) => m && m.originKind === 'peer-message' && (!m.peerGroup || typeof m[PEER_RECORDED] === 'string'));
  let n = 0;
  for (const c of wakes) {
    const i = pool.findIndex((m) => m && peerTextOf(m).includes(c.recordedHead));
    if (i < 0) continue;
    const m = pool[i];
    pool[i] = null;
    m.peerGroup = c.group; m.peerFrom = c.fromName || null; m.peerVia = 'peer'; m.content = [{ type: 'text', text: c.text }];
    n++;
  }
  return n;
}
function replayContext(mm) {
  const pool = mm && Array.isArray(mm.messages) ? mm.messages.filter((m) => m && m.originKind === 'peer-message') : [];
  return { pool, used: new Set(), skipped: 0 };
}
function replayCard(mm, card, ctx) {
  const rec = card && typeof card.recorded === 'string' ? card.recorded.trim() : '';
  if (rec && ctx) {
    const i = ctx.pool.findIndex((m, idx) => !ctx.used.has(idx) && peerTextOf(m).includes(rec));
    if (i >= 0) { ctx.used.add(i); ctx.skipped++; return false; }
  }
  mm.injectPeerCard(card);
  return true;
}

/**
 * lane J r2 (the browser takeover's STALE sweep): the pending permission cards
 * of a live session, newest first — `{requestId, toolName, input, kind}` of
 * every unanswered card in the last `scan` messages (a CLI only asks inside its
 * current turn, so the pending ones are recent). Harness-neutral: every
 * normalizer keeps `messages` with the same `permission` shape.
 */
/** The HELPERS' pending asks of a session in the same shape as `pendingPermissions` (the takeover's
 *  stale sweep — lane S1 verify r4, L3): `{requestId, toolName, input, kind:null, resolved:null,
 *  helperCall}` where `helperCall` = the parent's Agent call the helper runs under (its card's
 *  toolCallId — the key `session._browserHelpers` binds a child browser handle to). */
function pendingHelperApprovals(session) {
  const mm = session && session._normalizer;
  if (!mm || typeof mm.pendingAsks !== 'function' || typeof mm.helperAskById !== 'function') return [];
  const out = [];
  try {
    for (const a of mm.pendingAsks()) {
      if (a.kind !== 'helper') continue;
      const hit = mm.helperAskById(a.requestId), ask = hit ? hit.ask : a.ask;   // B-54e3 unit 6: one held with no card rides its row, its helper's call known by the task records
      if (ask) out.push({ requestId: a.requestId, toolName: a.toolName || null, input: ask.input || {}, kind: null, resolved: null, helperCall: a.parentToolUseId || helperParentFromTaskRecords(a.agentId, session._taskRecords) || null });
    }
  } catch { }
  return out;
}
function pendingPermissions(session, { scan = 600 } = {}) {
  const list = session && session._normalizer && Array.isArray(session._normalizer.messages) ? session._normalizer.messages : [];
  const out = [];
  for (let i = list.length - 1, n = 0; i >= 0 && n < scan; i--, n++) {
    const p = list[i] && list[i].permission;
    if (p && p.requestId !== undefined && p.requestId !== null && !p.resolved) out.push({ requestId: p.requestId, toolName: p.toolName || null, input: p.input || {}, kind: p.kind || null, resolved: p.resolved || null });
  }
  return out;
}
function applyPermissionStale(mm, requestId, staleBy) {
  const list = mm && Array.isArray(mm.messages) ? mm.messages : [];
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (!m || !m.permission || m.permission.requestId !== requestId) continue;
    if (m.permission.staleBy && m.permission.staleBy.moment === staleBy.moment) return true; // the harness's own record already said it (claude's deny text)
    m.permission.staleBy = { ...staleBy };
    if (typeof mm._emit === 'function') mm._emit({ op: 'edit', id: m.id, fields: { permission: m.permission } });
    return true;
  }
  return false;
}
/** Mark one card stale (`staleBy` = {code:'browser_paused', moment, at}) — the
 *  same gate as every other writer: a rebuild in progress queues it. For a
 *  harness whose deny carries no message (codex, ACP) this is what makes the
 *  card say why; for claude the deny text already did (and survives a rebuild). */
function notePermissionStale(session, requestId, staleBy) {
  if (!session?._normalizer || requestId === undefined || requestId === null || !staleBy) return false;
  if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'perm-stale', requestId, staleBy }); return true; }
  return applyPermissionStale(session._normalizer, requestId, staleBy);
}

/** THE CARDS OF A QUESTION, DRAWN AGAIN AS THEY STAND (B-54e3, 主开发 r15349 (2)): a page flips its card at the press, before the hub has said
 *  anything; an answer that was not taken settles nothing, so the one thing that brings the buttons back in every window is the card's own
 *  edit, sent again. Every card of that id — a main one, a helper's on its call's card, the helper views' — through the same gate as every
 *  writer (a rebuild in progress queues it). A helper's ask counts how often (`redrawn`): the page keeps a row whose state did not change.
 *  → how many cards were sent (0 while queued). Never throws. */
function applyAskRedraw(mm, requestId) {
  const rid = String(requestId);
  let n = 0;
  for (const m of mm && Array.isArray(mm.messages) && typeof mm._emit === 'function' ? mm.messages : []) {
    const main = m && m.permission && String(m.permission.requestId) === rid, ask = m && Array.isArray(m.helperAsks) ? m.helperAsks.find((a) => a && String(a.requestId) === rid) : null;
    if (ask) ask.redrawn = (ask.redrawn || 0) + 1;
    if (main || ask) { mm._emit({ op: 'edit', id: m.id, fields: { ...(main ? { permission: m.permission } : {}), ...(ask ? { helperAsks: m.helperAsks } : {}) } }); n++; }
  }
  return n;
}
/** …in the conversation's own window (`mm`) and in every helper's. */
function redrawInViews(session, mm, requestId) {
  let n = applyAskRedraw(mm, requestId);
  for (const sub of session._subNormalizers?.values() || []) n += applyAskRedraw(sub, requestId);
  return n;
}
function redrawAsk(session, requestId) {
  try {
    if (!session?._normalizer || requestId == null) return 0;
    if (session._rebuildQueue) { session._rebuildQueue.push({ kind: 'ask-redraw', requestId }); return 0; }
    return redrawInViews(session, session._normalizer, requestId);
  } catch (err) { console.warn(`[normalizer] a question's card was not drawn again: ${(err && (err.code || err.name)) || 'error'}`); return 0; }
}

function drainQueue(session, mm, ctx = null) {
  // Records that arrive DURING the drain queue behind (the queue stays armed
  // until it is empty) — no interleaving window.
  while (session._rebuildQueue?.length) {
    const e = session._rebuildQueue.shift();
    try {
      if (e.kind === 'peer') { if (mm.injectPeerCard) { if (NR.isOwnNotice(e.card)) ringNotice(session, e.card, mm.injectPeerCard(asOwn({ ...e.card, cameAt: e.at })), e.at); else replayCard(mm, { ...e.card, cameAt: e.at }, ctx); } }   // C1: an own notice fed while the rebuild ran is ringed — at its ARRIVAL (r7351 S2)
      else if (e.kind === 'bcard') placeBrowserCard(mm, e.card, { emit: true, late: e.late }); // a card the rebuild's markers already held is the same id — never twice
      else if (e.kind === 'gclear') clearGroupCards(mm, e.keys, e.text);
      else if (e.kind === 'gcard') placeGroupCard(mm, e.card, { emit: true }); // lane group-report-card: the ring's card is the same id — never twice
      else if (e.kind === 'acard') { if (!patchArtifactCard(mm, e.card)) placeArtifactCard(mm, e.card, { emit: true, rebuilt: true }); } // lane artifacts-model: the rebuild's card is the same id — patched, never twice
      else if (e.kind === 'pcard') { if (!patchProposalCard(mm, e.card) && e.place !== false) placeProposalCard(mm, e.card, { emit: true }); } // lane browser-propose: the rebuild's card is the same id — patched, never twice
      else if (e.kind === 'perm-stale') applyPermissionStale(mm, e.requestId, e.staleBy);
      else if (e.kind === 'ask-redraw') redrawInViews(session, mm, e.requestId);
      else if (e.kind === 'helper-result') applyHelperResults(session, mm, e.msg);
      else if (e.msg && e.msg.type === '_letters') mm.letters?.(e.msg);
      else { mm.processLive(e.msg); if (session._normalizer === mm) routeToHelperView(session, e.msg); }
    } catch (err) { console.error('[normalizer] queued record skipped after rebuild:', err.message); }
  }
}

// FIFO: rebuilds run ONE AT A TIME. Fair round-robin slicing of N concurrent
// rebuilds makes every session's 'attached' land near the total time (19
// windows × 10-56MB = minutes for ALL of them, past the client's re-attach
// ladder); serialized, the first windows open in seconds while the loop
// stays responsive throughout (acks, kills, other sessions' traffic).
let rebuildChain = Promise.resolve();

/**
 * Single-flight, time-sliced first-attach rebuild. Swaps in a fresh
 * normalizer (carrying every op subscriber), converts `records` in slices
 * that yield to the event loop, then replays the records that arrived
 * meanwhile. Concurrent attaches await the same promise instead of
 * rebuilding twice. `_historyLoaded` is set AFTER success (2.89.2 rule).
 */
/** The persisted task records (session-meta `taskRecords`) in the order the live
 *  stream produced them: started → progress → notification, per task, each as
 *  `{ record, at }` — `at` = the stdout consumer's `cur.at`, the instant the
 *  server saw the task's NEWEST record live (lane Q verify, 2026-09-26: the
 *  replay stamps `taskInfo.aliveAt` with it, never with the rebuild's clock, so a
 *  run that stalled days ago is not proven alive again by every restart).
 *  `facts` = the conversation's observations: a call that began in the foreground and was moved to the background later says so nowhere in its kept
 *  start, and its result, which came at the move, would read as its end (row B-3e92). They heard the move. */
function taskReplayRecords(taskRecords, facts = null) {
  const out = [];
  for (const cur of Object.values(taskRecords || {})) {
    if (!cur || typeof cur !== 'object') continue;
    const at = Number.isFinite(cur.at) ? cur.at : 0;
    const moved = cur.started && cur.started.is_backgrounded === false && movedToBackground(facts, cur.started.task_id);
    for (const record of [moved ? { ...cur.started, is_backgrounded: true } : cur.started, cur.progress, cur.notification]) if (record) out.push({ record, at });
  }
  return out;
}
/** A conversation's derivation options: its DESCRIPTOR's hook (lane artifacts-model; null = the harness never produces). */
function artifactDeriveOpts({ backend, cwd, host, sessionId = null } = {}) {
  let of = null;
  try { of = harnessReg.harnessOf(backend || 'claude').artifactsOf; } catch { of = null; }
  return typeof of === 'function' ? { artifactsOf: of, cwd: cwd || '', host: host || '', helper: { backend: backend || 'claude', sessionId } } : null;
}
const artifactsOptsOf = (session, sessionId, more = {}) => { const o = artifactDeriveOpts({ backend: session.backend, cwd: session.cwd, host: session.host, sessionId: session.claudeSessionId || session.backendSessionId || null }); return o && { ...o, ...more, ...(artifactQuoteSource ? { quoted: artifactQuoteSource(session, sessionId || session.sockName) } : {}) }; }; // r10: + whose item a tray answer quotes · `keeps` (row B-512b): of the list that goes on
function rebuildHistory(session, sessionId, records, { budgetMs, onProgress, replay = null, helperResults = null, fromStart = false, notLoaded = null, notLoadedInfo = null, of = null, may = null } = {}) {
  if (session._rebuildPromise) return session._rebuildPromise;
  const opHandlers = [...(session._normalizer?.listeners || [])], conv = of || session.claudeSessionId || session.backendSessionId || (session._nobody && session._nobody.named) || null;   // whose records these are (`of`: the reader's own word, whose file it read): cleared before they are drawn, the line of the next one is not first here, it comes behind them (the queue)
  // 2.369.402: the conversation's cost fold rides the rebuild — the old normalizer's (the kept fact the boot resumed + every
  // result since) seeds the new one, whose replay passes over the results it already counted (src/cost-segments.js)
  const carriedCost = typeof session._normalizer?.costState === 'function' ? session._normalizer.costState() : null;
  const mm = createMessageManager(session.backend || 'claude', sessionId, { threadId: session.backendSessionId || session.claudeSessionId || null }); // the rendered conversation's id = the codex ledger-key DEFAULT (file-tagged records key by their own file; wrapper_meta re-points it; null before a fresh thread is adopted)
  mm.recordsFromStart = fromStart === true; // B-437e files tier (r1247): the caller's word that `records` reach the transcript's start
  mm.cardsLate = true;   // row B-512b: a helper's card that is still being read comes to this list later (helperCardsLate, below)
  session._residentStart = require('./session-store').residentStartOf(records);   // E1 (主开发 r7081 (1), ONE line): the load's stamp, re-taken at every rebuild
  { const read = !notLoaded && !session.host && mm.constructor.CARD_UUID === true && session._residentStart ? require('./session-store').recordStartsOf(records) : null; if (read) mm._load = { at: read.at, byte: null, cards: new Map(), end: read.end }; }   // 主开发 r18268: where each card's record begins, while it is converted
  mm.heldStart = notLoaded ? require('./session-store').heldStartOf(records) : null;   // …and of a history not loaded, where the kept copy begins that is shown meanwhile: the name of this list (src/ws-handler.js `inList`), no stamp of it
  session._historyFloor = null;   // …and a floor ends where its list does (src/server/history-floor.js)
  for (const h of opHandlers) mm.onOp(h);
  if (carriedCost && typeof mm.seedCost === 'function') mm.seedCost(carriedCost, { seek: true });
  if (typeof mm.takePresses === 'function') mm.takePresses(session._normalizer);   // r15689: when each rewind was pressed, from one manager to the next
  if (typeof mm.setHelperAskedAt === 'function') mm.setHelperAskedAt(session._helperAskedAt || null); // verify r3: a rebuilt ask keeps its real arrival (the 60 s inbox clock survives the restart)
  // what says that the older pages can bring a card older than this load (leftToPages); a message never delivered, drawn above the first record, is no record of the file
  const seam = require('./history-seam.js').seamOfAsk({ sid: sessionId, host: session.host, conv: session.claudeSessionId || session.backendSessionId, active: session }), paged = seam.by === 'live' && !!seam.stamp && seam.stamp.byte > 0 && mm.constructor.CARD_UUID === true;
  const inFile = paged ? records.filter((r) => !(r && (r.undelivered || r.unconfirmed))) : records;
  const written = session._normalizer?.lettersSoFar?.() || null;   // row B-f955: a text that is being written stands in no record yet: the new list goes on with it
  session._normalizer = mm;
  session._normEpoch = Math.max(Date.now(), (Number(session._normEpoch) || 0) + 1);   // r8028: it MOVES at every rebuild — two in one millisecond never share one (a resume by seq would keep the first's slab)
  mm.artifactSlab = slabOf(inFile, !!(factsOf(records) || {}).above); // lane artifacts-settle-position: a rebuild's deliverable card lands inside THIS slab or nowhere (or on its older page: leftToPages)
  if (paged && mm.artifactSlab.slabFirstAt) mm.olderDues = new Dues();
  // …and the op ring dies with the epoch (perf lane chunk D): its frames carry
  // the OLD normalizer's ids; a client resuming by seq names the old epoch and
  // takes the full attach. seq itself stays monotonic (a reset never reuses one).
  if (session._opRing) session._opRing.reset();
  session._rebuildQueue = written ? [{ kind: 'live', msg: written }] : [];
  session._rebuildProgress = { done: 0, total: records?.length || 0 };
  const run = async () => {
    try {
      const cardsHome = browserCardsReady(); if (cardsHome) await cardsHome;
      const cardsOwed = browserCardsOwed();   // past the bound: drawn without them, given them when the record is home (below)
      // 2026-09-27: the browser-session cards, read from the trace markers NOW and placed by time between the records
      // lane group-report-card: + the group messages this conversation was handed with a turn (the ring's report cards)
      mm._handOvers = GC.ringHandOvers(session._groupCards);   // row B-74e3: the presses whose group messages the ring lays here, read as the ring is: their frame in the file is no card of its own then
      await convertWithCards(mm, records, [...browserCardsFor({ session }), ...GC.ringCards(session._groupCards), ...noticeDues(session)], { artifacts: artifactsOptsOf(session, sessionId, { keeps: true }), of: conv, ...(budgetMs ? { budgetMs } : {}), onSlice: (done) => { session._rebuildProgress = { done, total: records?.length || 0 }; try { onProgress?.(session._rebuildProgress); } catch { } } });
      const files = mm.helperFilesOwed; mm.helperFilesOwed = null;   // (taken off before a list may be let go: it would hold those records)
      if (may && !notLoaded && may(session, mm)) { holdQueued(session); return; }   // 主开发 r18345: read from its newest part alone, and that part may not be its list (src/server/short-load.js): NOT loaded, and nothing below is spent on it. Its attach reads the conversation whole
      // lane artifacts-model: the re-derived deliverable rows ∪ the persisted ones (the user's saves) — every card says the merge
      // lane artifacts-registries: ∪ the pages / designs rows from their own stores (a page published twice = one row)
      // lane artifacts-by-intent r6: ∪ the asks the For-you store keeps (the same store-rows seam); a stamp the merge gained is persisted
      // …and a list read from its newest part alone knows less of a file than the kept row does (that it was written, its size): joined first (src/server/short-load.js)
      try { if (session._residentStart && session._residentStart.short === true) mm.derivedArtifacts = AF.join(mm.derivedArtifacts || {}, session._artifacts || {}); const was = session._artifacts || {}; session._artifacts = AF.merge(AF.merge(mm.derivedArtifacts || {}, session._artifacts || {}), artifactStoreRows(session, sessionId)); if (artifactPersistSink && AF.stampsGained(was, session._artifacts)) artifactPersistSink(session); settleArtifactCards(mm, session._artifacts); settleArtifactCards(mm, artifactServiceRows(session)); } catch (err) { console.error('[normalizer] deliverable rows not merged:', err.message); }
      { const last = typeof mm.compactAway === 'function' ? heldBehind(records, mm.messages, (factsOf(records) || {}).again) : null; if (last) mm.compactAway(last); }   // …and which of the messages a compaction left behind (row B-16b9), before one that came meanwhile is fed
      // the persisted task records (2.369.140) — silent, after the history, before the live queue; `since`: heard after these records' ring was read
      // (a shown attach waits a moment between the two), so an end that came in between is not passed by
      const ringAt = require('./session-store').ringReadOf(records);
      for (const { record, at } of taskReplayRecords(replay || session._taskRecords, session._convFacts)) { try { mm.replay(record, { at, since: ringAt > 0 && at >= ringAt }); } catch (err) { console.error('[normalizer] task record replay skipped:', err.message); } }
      if (typeof mm.settleWaits === 'function') mm.settleWaits((session._convFacts || {}).bgStarted);   // B-939e: the wrapper heard every line
      // verify r3: the helpers' tool_results (session-store helperResults — the record list skips every sidechain
      // record) settle an asked ask by the table's result rows; after the task replay so a record wins over a derived end
      for (const r of (Array.isArray(helperResults) ? helperResults : [])) { try { if (typeof mm.noteHelperResult === 'function') mm.noteHelperResult(r.toolUseId, r.text, r.isError, false, helperResultBind(session, r.parentToolUseId, r.toolUseId)); } catch (err) { console.error('[normalizer] helper result replay skipped:', err.message); } }
      // verify r5 (S2): the cards fed before this first attach (feedPeerCard held them) — after the history, before the live queue;
      // verify r6: a card whose delivery the transcript RECORDED is answered by the rendered record (replayCard), never twice
      const ctx = replayContext(mm);
      for (const card of session._heldPeerCards || []) { try { replayCard(mm, card, ctx); } catch (err) { console.error('[normalizer] held card replay skipped:', err.message); } }
      if (!notLoaded) session._heldPeerCards = null;   // row B-422c: a history the reader refused is rebuilt again — its held cards with it
      drainQueue(session, mm, ctx);
      if (ctx.skipped) console.log(`[normalizer] ${sessionId}: ${ctx.skipped} delivered card(s) rendered from the transcript's own record, not replayed`);
      // lane group-report-card: a group WAKE's transcript record is drawn as the group card it was live (after the held
      // cards' replay, which matched the record by its original text)
      try { upgradeWakeCards(mm, session._groupCards); } catch (err) { console.error('[normalizer] group wake cards skipped:', err.message); }
      if (!notLoaded) session._historyLoaded = true;   // row B-422c: a history the transcript reader refused stays unloaded — the next attach reads it again
      if (!notLoaded) session._loadedAt = Date.now();   // C3 (主开发 r8894 (4)): when it loaded — a history no page ever showed is off screen since then (shown-clock offSince)
      session._historyNotLoaded = notLoaded || null;   // …and THIS rebuild says so — never an attach that joined it with its own reader's answer
      session._historyNotLoadedInfo = notLoaded ? (notLoadedInfo || null) : null;   // r1243: which door refused, when the page asks again
      // C3 follow (主开发 r9049 (3)): THE RING STAMP's ONE WRITER — every draw from the output ring (not_shown: a hidden attach, C3's act,
      // a heal) stamps the weight it was drawn at (lane lg-rewind's count: the manager and its helper views) and when; a whole load clears
      // it, so a stale one never counts (shown-clock residentKind: a candidate again past one ring of growth)
      if (notLoaded === 'not_shown') { session._ringChars = require('./history-weight.js').historyCensus([session]).chars; session._ringAt = Date.now(); } else if (!notLoaded) { session._ringChars = null; session._ringAt = 0; }
      // lane S1: the rebuilt cards carry the helpers' unanswered asks — every
      // helper view that already exists is handed them, and the inbox re-syncs
      // verify r4: the rebuilt pending set is what the attach payload hands the clients — sealed, so
      // the first live edit after the restart emits a pending-asks op only for a CHANGE
      if (typeof mm.sealPendingAsks === 'function') { try { mm.sealPendingAsks(); } catch { } }
      if (session._normalizer === mm) { seedHelperViews(session); notifyAsks(session); }
      browserCardsLate(() => (session._normalizer === mm ? mm : null), { session }, cardsOwed);
      { const drawn = session._normEpoch, left = session._letGoAt || null, stands = () => session._normEpoch === drawn && (session._letGoAt || null) === left;   // …of this very conversation: a chat that is cleared goes on with its list, and what was written before it is the one's before (row B-8656)
        helperCardsLate(session, () => (stands() ? session._normalizer : null)); if (files && artifactHelperLearn) artifactHelperLearn(session, files.asks, stands, files.own); }
    } finally {
      if (mm._load) mm._load.at = null;   // converted: the table of the records goes, the cards' stays till their lines are known (src/server/card-lines.js loadLines)
      // Even a FAILED rebuild must not lose the records held meanwhile
      // (review-caught): drain into whatever normalizer we have.
      try { drainQueue(session, mm); } catch { }
      session._rebuildQueue = null;
      session._rebuildPromise = null;
      session._rebuildProgress = null;
    }
  };
  const turn = rebuildChain.then(run, run);
  rebuildChain = turn.catch(() => {});
  session._rebuildPromise = turn;
  return turn;
}

module.exports = { recordAt, placeAnyCard, cardPlaceAt, cardsInOrder, createMessageManager, NORMALIZERS, feedLive, feedPeerCard, rebuildHistory, taskReplayRecords, pendingPermissions, pendingHelperApprovals, notePermissionStale, redrawAsk, routeToHelperView, seedHelperView, setAsksObserver, addAsksObserver, noteHelperResults, HELD_PEER_CARDS_CAP,
  setBrowserCardSource, browserCardsReady, browserCardsOwed, browserCardsLate, browserCardsFor, placeBrowserCard, convertWithCards, feedBrowserCard, helperCardsLate, helperCardsAsked,
  setProposalCardSource, placeProposalCard, patchProposalCard, feedProposalCard, setWritesLostSource, setClearedSource,
  drawDues, keptAside, placeArtifactCard, patchArtifactCard, feedArtifactCard, artifactCardId, artifactDeriveOpts, setArtifactStoreSource, setArtifactHelperSource, artifactStoreRows, setArtifactServiceSource, setArtifactPersistSink, setArtifactQuoteSource, // lane artifacts-model: the deliverable card // lane browser-propose: the proposal card
  setGroupCardPersist, feedGroupCard, placeGroupCard, upgradeWakeCards, redactGroupCards, resolveOffersOf };
Object.assign(module.exports, { Dues, duesFor, dueWaits, noteAside, KEPT_CARD });   // the step that sets a floor (src/server/history-floor.js)
Object.assign(module.exports, { recordAt, artifactsAbove, settleLearned });   // the deliverables of what stands above a list (src/walk-made.js, src/server/artifact-registry.js learnAbove)
