'use strict';
/**
 * codex-merge.js — WHAT THE SEVERAL TELLINGS OF ONE CODEX CONVERSATION COME TO (moved here whole from src/codex-session-store.js, row B-333c) ⇒ kb-file-structure «src/codex-merge.js».
 *
 * A conversation of Codex's is told by its files (a fork's parent, each file that a take-back began, its own), and, while a window runs it, by our wrapper's lines beside them. `mergeCodexRecords` gives one list in the order of time, in which each thing stands once:
 *   · whose file a record is from goes with it, and where a file was left for a later one it ends (`tagRecordThread`, `cutPlace`, `cutRecordsAtOrdinal`);
 *   · a record told twice is known by its fingerprint within its turn; the person's message by its id, or by its words, one copy of ours for one of the program's (`userTwinKeys`); what the agent said by what it says (`agentsCopies`).
 * This file is PURE: no file, no clock but the slices' own. Who reads the files: src/codex-session-store.js, src/transcript-worker.js, src/codex-record-source.js.
 */
const { turnOfItem, opensTurn, saidOf, cutOff, saidTooEarly, TOLD_TWICE } = require('./codex-turns.js');   // PURE (B-437e unit 3a): the turn a record names; what the agent said in it (r17797)

/** Keep only the records below a parent-numbered boundary. Records without a
 *  top-level `ordinal` (pre-0.153 rollouts, wrapper buffer copies) are kept —
 *  the boundary can only speak about records that carry one. */
function cutRecordsAtOrdinal(records, untilOrdinal) {
  if (!Number.isInteger(untilOrdinal)) return records;
  return (records || []).filter((r) => !Number.isInteger(r?.ordinal) || r.ordinal < untilOrdinal);
}

/** B-437e unit 1 B1 — CUT BEFORE TAIL: where an EARLIER file ends for a history that went on from inside it. `cut` = { untilOrdinal,
 *  endOffset } — the first ordinal that is no longer part of it, and (Codex 0.177.3) that record's byte place. The place is taken where
 *  it fits: a line begins there and carries that ordinal (or a later one). Anything else — the file's end, no place given (an older
 *  Codex), a file written over — is looked for from the file's end backwards, a slab at a time, to the last record below the bound; a
 *  record with no ordinal ends nothing. No record below the bound: the first one that carries an ordinal is the end. ONE RULE FOR EVERY ROAD: a generator that asks for
 *  bytes ({ at, len } → a Buffer), driven by cutPlaceSync (a worker, the synchronous road) and by the sliced read's own handle. */
const CUT_SLAB = 1 << 20, CUT_HEAD = 512, CUT_LINE_MAX = 32 * 1048576;
function* cutPlace(size, { untilOrdinal = null, endOffset = null } = {}) {
  const bound = Number.isInteger(untilOrdinal) ? untilOrdinal : null;
  /** the ordinal of the line that begins at `at` — its head alone where the record starts as Codex writes it, else the whole line */
  function* ordinalAt(at) {
    const head = (yield { at, len: Math.min(CUT_HEAD, size - at) }).toString('latin1');
    const m = /^\{"timestamp":"[^"\\]*","ordinal":(\d+)[,}]/.exec(head);
    if (m) return Number(m[1]);
    for (let len = CUT_HEAD * 8; ; len = Math.min(len * 8, CUT_LINE_MAX)) {
      const buf = yield { at, len: Math.min(len, size - at) }, nl = buf.indexOf(10);
      if (nl === -1 && len < size - at && len < CUT_LINE_MAX) continue;
      try { const r = JSON.parse(buf.toString('utf8', 0, nl === -1 ? buf.length : nl)); return Number.isInteger(r && r.ordinal) ? r.ordinal : null; } catch { return null; }
    }
  }
  if (Number.isInteger(endOffset) && endOffset >= 0 && endOffset < size) {
    const begins = endOffset === 0 || (yield { at: endOffset - 1, len: 1 })[0] === 10;
    if (begins) { const o = yield* ordinalAt(endOffset); if (o !== null && (bound === null || o >= bound)) return endOffset; }
  }
  if (bound === null) return size;
  let end = size;
  for (let hi = size; hi > 0;) {   // the lines that begin in [lo, hi), the last one first
    const lo = Math.max(0, hi - CUT_SLAB), from = Math.max(0, lo - 1), buf = yield { at: from, len: hi - from };
    for (let i = buf.length - 1; i >= -1; i--) {
      i = i < 0 ? -1 : buf.lastIndexOf(10, i);
      if (i === -1 && from > 0) break;      // no line begins before this in the slab
      const at = from + i + 1;
      if (at < hi && at >= lo && at < size) { const o = yield* ordinalAt(at); if (o !== null) { if (o < bound) return end; end = at; } }
      if (i === -1) break;
    }
    hi = lo;
  }
  return end;
}

/** Per-record FILE provenance for a merged read. CodexSessionMessages
 *  concatenates several rollouts (fork ancestry + the thread's own file), so a
 *  record's ledger thread id is a fact about the FILE it came from — never
 *  about the reader's session: the usage walker keys `cx:<file uuid>:<cum>`
 *  per FILE, and a reader-wide id keyed every parent-half token_count of a
 *  merged fork read `cx:<child>:…` (0/30 parent messages matched the parent's
 *  ledger; two collided with real child events — round-3 verifier, real
 *  rollouts). The tag is NON-ENUMERABLE: it never reaches JSON.stringify
 *  (fingerprints, wire payloads, caches) and survives the sort copy below.
 *  Buffer (live) records are deliberately left untagged — they follow the
 *  normalizer's in-stream default (wrapper_meta.threadId = the file the
 *  wrapper writes), see codex-message-manager._adoptThreadId. */
const RECORD_THREAD_KEY = '__threadId';
function tagOne(record, tid) {   // B-f3f9: one record's tag, as tagRecordThread sets it
  if (record && typeof record === 'object') Object.defineProperty(record, RECORD_THREAD_KEY, { value: tid, enumerable: false, configurable: true, writable: true });
}
function tagRecordThread(records, threadId) {
  if (!threadId) return records;
  const tid = String(threadId);
  for (const r of records || []) {
    if (r && typeof r === 'object') Object.defineProperty(r, RECORD_THREAD_KEY, { value: tid, enumerable: false, configurable: true, writable: true });
  }
  return records;
}
function recordThreadOf(record) {
  return record && typeof record === 'object' && typeof record[RECORD_THREAD_KEY] === 'string' && record[RECORD_THREAD_KEY] ? record[RECORD_THREAD_KEY] : null;
}

/** sortRecords' two steps, apart (lane resume-all-paced, L2: the merge's generator decorates in steps — the copy and the
 *  Date.parse of 68 000 records were 66–133 ms of ONE loop turn — and only the numeric sort runs whole) */
function decorateForSort(record, idx) {
  const copy = { ...record, __idx: idx, __ts: Date.parse(record.timestamp || '') || 0 };
  const tid = recordThreadOf(record);
  if (tid) Object.defineProperty(copy, RECORD_THREAD_KEY, { value: tid, enumerable: false, configurable: true, writable: true }); // the spread drops non-enumerables
  return copy;
}
const sortCompare = (a, b) => (a.__ts - b.__ts) || (a.__idx - b.__idx);
function sortRecords(records) {
  return records.map(decorateForSort).sort(sortCompare);
}

/** The webui id a user record is FINGERPRINTED by, in every spelling a producer
 *  uses. ONE spelling, so the fingerprint and the twin rule can never disagree
 *  about which copies are id-keyed.
 *  `webui_queue_id` IS one of them (round 2, 2026-09-07): it is the app-server's
 *  clientUserMessageId for the submission whose bubble we wrote — for an
 *  INHERITED queue item that value is literally the webui msgId the wrapper we
 *  replaced minted, so the two spellings name the same submission and belong in
 *  the same namespace. Keying it on CONTENT instead (round 1) silently deleted a
 *  steered message: two inherited items with the SAME text in one turn hashed
 *  identically and the second was dropped on rebuild — two bubbles live, one
 *  after a reload, in the exact scenario this code exists to fix. */
function userRecordIdentity(payload) {
  return payload.webui_msg_id || payload.webuiMsgId || payload.client_msg_id || payload.clientMsgId
    || payload.webui_queue_id || payload.webuiQueueId || '';
}

/** Codex's OWN id for a user message — `msg_…`, minted per SUBMISSION.
 *  A user record that carries none of our markers is codex's copy, and its
 *  identity is this id, never its text: MEASURED on the local rollout corpus
 *  (89 files), the turn-scoped CONTENT key deleted 133 real user messages on
 *  reload — every collision a different `id` AND a different `create_time`,
 *  i.e. 133 distinct submissions, zero genuine duplicates. Cross-file dedup
 *  (a native fork replays its parent's records) survives because a fork REUSES
 *  the parent's ids (measured: 4/4 and 9/9 shared on real fork chains).
 *  Pre-0.15x rollouts wrote no id (144/572 records, all in files ≤2026-05, none
 *  mixed) — those fall back to the content key, i.e. their behaviour is
 *  byte-identical to before. */
function codexRecordIdentity(payload) {
  return typeof payload.id === 'string' && payload.id ? payload.id : '';
}

function recordFingerprint(record, turnId) {
  if (!record || typeof record !== 'object') return null;
  if (record.type === 'session_meta') return `session_meta:${record.payload?.id || ''}`;
  if (record.type === 'turn_context') return `turn_context:${record.payload?.turn_id || record.payload?.turnId || ''}`;
  if (record.type === 'wrapper_meta') return `wrapper_meta:${record.payload?.threadId || ''}:${record.payload?.activeTurnId || ''}`;
  if (record.type === 'server_request') return `server_request:${record.payload?.id}`;
  if (record.type === 'server_request_resolved') return `server_request_resolved:${record.payload?.id}:${record.payload?.decision || ''}`;
  const payload = record.payload || {};
  if (record.type === 'response_item') {
    if (payload.type === 'message' && payload.role === 'user') {
      const webuiMsgId = userRecordIdentity(payload);
      if (webuiMsgId) return `${turnId}:response_item:user:${webuiMsgId}`;
      // Codex's own copy: keyed by the id IT minted for this submission (see
      // codexRecordIdentity). Separate namespace — a `msg_…` and a webui id
      // are different id spaces, and the ours↔codex twin is retired by the
      // CLAIM below, never by a shared key.
      const codexId = codexRecordIdentity(payload);
      if (codexId) return `${turnId}:response_item:user#codex:${codexId}`;
      // NEITHER side has an id: a pre-0.15x rollout record, or a copy of OURS
      // whose webui id arrived empty (the wrapper writes `webui_msg_id:
      // msg.msgId || ''`). Content is the only fact left — but the two
      // PRODUCERS stay in separate namespaces, so `seen` can only ever collapse
      // copies of ONE producer's record. That is what makes "a record dropped
      // as a duplicate has already had its twin effect applied" true, and with
      // it the round-2 claim leak (a claim short-circuited by `seen` and never
      // retired, which later deleted an unrelated message) structurally
      // impossible. The ours↔codex pair is retired by the CLAIM, as everywhere.
      return `${turnId}:response_item:user#${userRecordIsOurs(payload) ? 'ours' : 'codex'}:${userContentKey(payload) || ''}`;
    }
    const key = payload.call_id || payload.callId || payload.role || payload.type || 'item';
    // Strip volatile fields — the SAME item serializes differently on each
    // side: the wrapper's buffer copy carries item_id, the rollout JSONL copy
    // carries id + internal_chat_message_metadata_passthrough instead. Any of
    // them surviving into the fingerprint made buffer/JSONL twins never dedup
    // (assistant text rendered twice in a row on every attach). webui_peer is
    // the wrapper's peer-message marker (buffer copy only; codex's rollout
    // copy of the same user message has just the text) — same twin rule, or
    // every delivered peer message rendered twice after a restart.
    // thread_id/turn_id ride ONLY the wrapper's copy (B-7473 item context) —
    // stripped for exactly the same reason. The webui user markers are listed
    // here for a record that carries one WITHOUT being a `message`/user pair
    // (the branch above owns every user message and always returns): a marker
    // must never be the difference between our copy and codex's, wherever it
    // rides.
    const { item_id, itemId, id, internal_chat_message_metadata_passthrough, webui_peer, webui_queue_id, webuiQueueId, webui_queue_via, webui_after_commit, webuiAfterCommit,
      webui_no_commit, webuiNoCommit, webui_msg_id, webuiMsgId, client_msg_id, clientMsgId, thread_id, turn_id, ...stablePayload } = payload;
    return `${turnId}:response_item:${payload.type}:${key}:${JSON.stringify(stablePayload)}`;
  }
  if (record.type === 'event_msg') {
    const key = payload.turn_id || payload.turnId || payload.call_id || payload.callId || payload.item_id || payload.itemId || payload.type || 'event';
    const { item_id, itemId, id, internal_chat_message_metadata_passthrough, thread_id, turn_id, ...stablePayload } = payload;
    return `${turnId}:event_msg:${payload.type}:${key}:${JSON.stringify(stablePayload)}${payload.type === 'wrapper_says' ? ':' + record.timestamp : ''}`;   // B-a134: the same sentence said twice in one turn is two
  }
  return null;
}

/** A turn_context the WRAPPER synthesized, as opposed to codex's own rollout
 *  copy: ours has always carried `modelPinned` (2.369.32) and now says so
 *  outright. The distinction decides which copy wins the fold below. */
function isWrapperTurnContext(record) {
  const p = record?.payload || {};
  return p.wrapper === true || p.modelPinned !== undefined;
}

/** The wrapper's own copy of a settings record (r2 review). codex's rollout
 *  copy of `thread_settings_applied` carries NINE thread_settings keys
 *  (model_provider_id, approvals_reviewer, collaboration_mode,
 *  permission_profile…) where ours carries five, so the two can never share a
 *  fingerprint — without the marker a rebuilt history holds an unattributable
 *  twin of codex's own record. */
function isWrapperSettingsRecord(record) {
  return record?.payload?.wrapper === true;
}

/** The VALUES a settings record states, as one string — the twin key for the
 *  fold below. Deliberately only the fields both spellings carry. */
function settingsSignature(record) {
  const s = record?.payload?.thread_settings || record?.payload?.threadSettings || {};
  return [s.model || '', s.approval_policy || s.approvalPolicy || '', s.reasoning_effort || s.reasoningEffort || '', s.personality || ''].join('|');
}

// ── THE ID-KEYED USER TWIN (2026-09-07, measured on the owner's own session) ──
// One typed message reaches a rebuild TWICE: the wrapper's buffer copy (written
// as the text passed through it, carrying `webui_msg_id`) and codex's rollout
// copy (written when the app-server COMMITS the message into a turn, carrying
// its own `msg_…` id and nothing of ours). The fingerprint keys the first on
// that webui id and the second on its content, so nothing dedups them — all
// three typed messages in the owner's session rendered TWICE after a reload,
// and the queued path can put the two copies in DIFFERENT turns (ours at send
// time, codex's in the turn that drained it), where even a content key would
// not have collided.
// They cannot simply be keyed on content: two DIFFERENT sends of the same text
// are two messages. So an id-keyed copy of OURS CLAIMS its content, and the
// next codex-side copy of that content CONSUMES the claim and is dropped —
// n copies in, n bubbles out, in order.
// FORWARD ONLY for a claim of OURS: it covers copies that come AFTER it. Ours
// is written first on every path that TYPES or STEERS the text (send/steer time
// < commit time). Letting a late claim swallow an EARLIER codex record would
// DELETE an old message from history whenever the same text was typed again
// after the buffer had rotated away — so a twin that ties on the millisecond
// renders twice instead. A duplicate is a nuisance; a deletion is data loss.
// THE ONE COPY OF OURS THAT IS WRITTEN LAST (round 2) is the bubble for an
// inherited queue item the app-server DRAINED itself: its only trigger is the
// `item/completed` twin, which the app-server emits AFTER it has persisted its
// own record, so no forward claim of ours can ever retire that pair. The
// wrapper marks that record `webui_queue_via:'drained'` — a FACT about how it
// was produced, not a guess about timing — and such a record yields to an
// unconsumed codex copy of the same content IN THE SAME TURN (a submission's
// two copies are always in the turn that committed it) by dropping ITSELF.
// Nothing earlier is ever deleted, and a steered/typed record never yields.
// `webui_no_commit` has NO producer since round 4 (see userTwinKeys) but stays
// on this list: wrappers are long-lived (dtach survives an update — the
// 2.361.1 skew class), and a marker only one producer ever wrote must never
// be the difference between two copies of one message. Retire it when no
// buffer written by a round-3 wrapper can still be replayed.
const WEBUI_USER_MARKERS = ['webui_msg_id', 'webuiMsgId', 'client_msg_id', 'clientMsgId', 'webui_queue_id', 'webuiQueueId', 'webui_queue_via', 'webui_after_commit', 'webuiAfterCommit', 'webui_no_commit', 'webuiNoCommit', 'webui_origin', 'webui_peer'];
// The event the wrapper writes when it learns that a user record it ALREADY
// wrote will never reach the app-server — see USER_RETRACTION_EVENT below.
const USER_RETRACTION_EVENT = 'webui_user_retracted';

/** Does this user payload come from US? Any webui marker at all — so only a
 *  record with none can be codex's own. */
function userRecordIsOurs(payload) {
  return WEBUI_USER_MARKERS.some((k) => payload[k] !== undefined);
}

/** A content block as the TWIN compares it. An `input_image` is compared on
 *  {type, image_url} ONLY: codex stamps its own `detail` onto the block it
 *  persists (34 of the 40 image blocks in the local rollout corpus carry it,
 *  including 2026-08 files; every `input_text` block is exactly {type,text}),
 *  and a field only ONE producer writes must never be the difference between
 *  two copies of one message — the rule userContentKey follows for the record,
 *  applied inside the content array. */
function normalizeUserContentBlock(block) {
  if (!block || typeof block !== 'object') return block;
  if (block.type === 'input_image') return { type: 'input_image', image_url: block.image_url };
  if (typeof block.text === 'string') return { type: block.type, text: block.text };   // r17797: by the fields known, so that one the program adds tomorrow makes no stranger
  return block;
}

/** The content of a user message, with every marker and volatile field of both
 *  producers removed — ONE definition, shared by the fingerprint's id-less
 *  fallback and the twin claim, so the two can never disagree about what "the
 *  same text" is. Null when the payload cannot be serialized. */
function userContentKey(payload) {
  const bare = { type: payload.type, role: payload.role, content: payload.content };
  if (Array.isArray(bare.content)) bare.content = bare.content.map(normalizeUserContentBlock);
  try { return 'user:' + JSON.stringify(bare); } catch { return null; }
}

/** {ours, late, contentKey} for a user message response_item, else null.
 *  `ours` = the record carries ANY webui marker, so only a record with none can
 *  be codex's own — keying "codex's copy" on the presence of ITS fields
 *  (`internal_chat_…passthrough`, a `msg_` id) instead would be a guess: 147 of
 *  629 user records in the local rollout corpus carry neither.
 *  EVERY copy of ours claims (round 2). Round 1 claimed only the id-keyed ones
 *  because a content-keyed copy of ours collided with codex's copy on the
 *  fingerprint itself; now that codex's copy is keyed by ITS id, the claim is
 *  the ONLY thing that retires the pair, for a peer copy and a falsy-webui-id
 *  copy exactly as much as for a typed one. */
function userTwinKeys(record) {
  if (!record || record.type !== 'response_item') return null;
  const payload = record.payload || {};
  if (payload.type !== 'message' || payload.role !== 'user') return null;
  const contentKey = userContentKey(payload);
  if (contentKey === null) return null;
  const ours = userRecordIsOurs(payload);
  // A copy of ours that was written AFTER the app-server persisted its own is
  // the one a forward claim can never retire — it says so with
  // `webui_after_commit`. COMPAT RUNG: a PEER copy is late-capable whether or
  // not it says so, because every wrapper shipped before that marker wrote the
  // idle-path record (post-`turn/start`, i.e. after the commit) unmarked, and
  // those buffers live on inside running sessions. Yielding costs such a record
  // nothing when it really was first: it only ever yields to a codex copy
  // ALREADY emitted in the same turn, which cannot exist yet. Retire the rung
  // when no pre-marker buffers survive.
  const marked = payload.webui_after_commit === true || payload.webuiAfterCommit === true;
  // A SUBMISSION THAT NEVER REACHED THE APP-SERVER has no twin to retire the
  // pair against, so its claim must be withdrawn (round 3): our copy is written
  // BEFORE the submission is accepted, and a wrapper-served slash command
  // (/compact, /review, /model, /effort) is answered by the wrapper itself —
  // the text never becomes a user message. A leaked claim would delete an
  // unrelated codex-only record of the same text later, which is round-2
  // finding ④ through a second back door.
  // THERE IS NO WRITE-TIME DECLARATION FOR THIS (round 4). Round 3 had one — a
  // `webui_no_commit` marker on the record — and it was INERT: a typed message
  // has TWO copies of ours, the wrapper's and the SERVER's preview
  // (CodexAdapter._buildUserPreview, written first and therefore the copy this
  // function is asked about), and only the wrapper can know that a text is one
  // of its own slash commands. Every case now speaks through the retraction
  // event below, which names the submission by ID — a fact both copies carry.
  return {
    ours,
    claims: ours,
    late: ours && (marked || payload.webui_peer !== undefined),
    contentKey,
  };
}

/** The submission id a `webui_user_retracted` event names, or ''. The wrapper
 *  emits it when a user record it already wrote will never be committed by the
 *  app-server AS WRITTEN — learned after the fact (the RPC threw, the queued
 *  item was removed by Stop / by the user before it ran, or its text was
 *  REWRITTEN by the `edit` verb while it waited: that submission does run, but
 *  the words codex commits are no longer the words the record claims, so the
 *  claim can never be retired) or known at once (a
 *  wrapper-served slash command). It names the
 *  record by IDENTITY, never by content: the text can be megabytes of data URL,
 *  and re-deriving a content key inside the wrapper would be a second copy of
 *  userContentKey's algorithm, free to drift from this one. */
function retractionIdOf(record) {
  if (!record || record.type !== 'event_msg') return '';
  const payload = record.payload || {};
  if (payload.type !== USER_RETRACTION_EVENT) return '';
  return String(payload.msg_id || payload.msgId || '');
}

/** BOTH COPIES OF WHAT THE AGENT SAID, AND OF A LINE TOLD TWICE (r17797, the owner's word: each of the agent's messages stood twice). The program
 *  writes its record, the wrapper its own; the merge keeps ONE of them, in the place of the first, bearing both ids. They find each other within
 *  one turn (the one a record names, or the one it stands in),
 *  · by an id both bear, first: the words are then the wrapper's where the two differ (the program takes a citation out of what it shows);
 *  · else by the words, a copy of one with the NEAREST copy of the other: n and n give n. TWO IDS OF THE PROGRAM's OWN THAT DIFFER ARE TWO
 *    MESSAGES, the same words or not, and so are two items of one wrapper's stream. An id the app-server made up for an item that has none (a
 *    uuid, `item-3`) says nothing against a pair.
 *  Two copies of ONE side with nothing to tell them apart stay one, as ever (a fork's file repeats its parent's); two thoughts under one
 *  heading are told apart by what the program sealed with each. An id that stood for two texts on one side joins no two texts */
const MADE_UP_ID = /^(?:item-\d+|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
const NEAR_MS = 5000;   // two lines of one thing, written by two processes
const DELTAS = new Set(['agent_message_delta', 'agent_reasoning_delta', 'agent_reasoning_section_break']);
function agentsCopies() {
  // WHERE A COPY IS LOOKED FOR (r17805: an agent in a night's loop says one sentence some thousand times). `said`: text → what is kept with it, by
  // kind and PLACE (a turn): `ids`, by each id it bears; `sorts`, in the order of time, by its SORT: what it has of a side, an id of the
  // program's, an item of a stream, a seal, a phase, a turn. The rule of the words says the same of all of one sort, so a find looks at the
  // last of each, the nearest, and never along a list (mergeCounts().looked counts)
  const said = new Map(), byId = new Map(), bySeal = new Map(), notices = new Map(), under = new Map();   // under: side + id → the text it stood for (null: two)
  let kept = 0;
  const named = (p) => p.item_id || p.itemId || '', idsOf = (p) => [named(p), p.id].filter((x) => typeof x === 'string' && x);
  const ownOf = (p) => idsOf({ item_id: MADE_UP_ID.test(named(p)) ? '' : named(p), id: p.id });   // the program's own: what its file bears, and what is not made up
  const live = (p) => (p.thread_id ? named(p) : '');   // an item of a wrapper's stream
  const sides = (p) => { const ours = !!(named(p) || p.thread_id || p.turn_id); return { ours, theirs: !ours || !!p.id || !!p.internal_chat_message_metadata_passthrough }; };
  const others = (e, s) => (s.ours && !e.ours) || (s.theirs && !e.theirs);
  const at = (map, key) => map.get(key) || (map.set(key, []), map.get(key));
  const placesOf = (turn, pos) => (turn && turn !== pos ? [turn, pos] : [pos]);
  const oneText = (id) => under.get('ours ' + id) !== null && under.get('theirs ' + id) !== null;
  const find = (list, test) => { for (let i = (list || []).length - 1; i >= 0; i--) { _mergeCounts.looked++; if (test(list[i])) return list[i]; } return null; };   // the nearest first
  const justNow = (list, ts, test) => find((list || []).slice(-8), (e) => ts - e.ts <= NEAR_MS && test(e));
  const lastOf = ({ sort, all }) => { while (all.length && all[all.length - 1].sort !== sort) { all.pop(); _mergeCounts.looked++; } _mergeCounts.looked++; return all[all.length - 1]; };   // what is of another sort by now stands in that one's list
  /** `e` under all it can be asked by; again after each change */
  const file = (e) => {
    let here = said.get(e.text); if (!here) said.set(e.text, here = { ids: new Map(), sorts: new Map() });
    e.sort = [e.ours, e.theirs, !!e.live, e.own.length > 0, !!e.seal, e.phase, e.turn].join();
    const once = (mark, put) => { if (!e.marks.has(mark)) { e.marks.add(mark); put(); } };
    for (const x of placesOf(e.turn, e.pos)) {
      const place = `${e.kind} ${x}`;
      for (const id of e.ids) once(`${place} ${id}`, () => { at(byId, `${place} ${id}`).push(e); at(here.ids, `${place} ${id}`).push(e); });
      once(`${place} ${e.sort}`, () => { const all = at(here.sorts, place), l = all.find((y) => y.sort === e.sort); if (l) l.all.push(e); else all.push({ sort: e.sort, all: [e] }); });
    }
    if (e.seal) once('seal', () => at(bySeal, e.seal).push(e));
  };
  /** the kept record becomes the two copies' one (`record` is sortRecords' own shallow copy, its payload is not: a new one) */
  const fold = (e, p, s) => {
    const mine = e.ours ? e.record.payload : p, its = e.ours ? p : e.record.payload;
    if (others(e, s)) e.record.payload = { ...mine, ...(mine.phase || its.phase ? { phase: mine.phase || its.phase } : {}), ...(its.id ? { id: its.id } : {}), ...(cutOff(its) ? { webui_cut_off: true } : {}),
      ...(its.internal_chat_message_metadata_passthrough ? { internal_chat_message_metadata_passthrough: its.internal_chat_message_metadata_passthrough } : {}) };
    e.ours = e.ours || s.ours; e.theirs = e.theirs || s.theirs; e.live = e.live || live(p); e.seal = e.seal || p.encrypted_content; e.turn = e.turn || turnOfItem(p); e.phase = e.phase || p.phase || '';
    e.ids = [...new Set([...e.ids, ...idsOf(p)])]; e.own = [...new Set([...e.own, ...ownOf(p)])];
    file(e);
  };
  return {
    /** before the walk: which ids stand for one text */
    note(record) {
      const p = record && record.type === 'response_item' ? record.payload : null, s = p && saidOf(p);
      if (s) for (const id of idsOf(p)) { const key = (named(p) ? 'ours ' : 'theirs ') + id, was = under.get(key); under.set(key, was === undefined || was === s.text ? s.text : null); }
    },
    /** null: not such a record; true: its other copy is kept; false: it stands, the first of its copies; { before }: a piece whose place is before that record */
    holds(record, pos) {
      const p = record.payload || {}, ts = record.__ts;
      if (record.type === 'event_msg' && DELTAS.has(p.type)) {
        // two processes, two clocks. A piece that comes after the program's whole, the stream's still to come, would begin a second card. (Behind
        // the stream's own whole it is the next message's: one clock wrote both)
        const id = named(p), place = `${p.type === 'agent_message_delta' ? 'message' : 'reasoning'} ${pos}`, here = said.get(under.get('ours ' + id)), ends = (e) => !e.ours && e.text.includes(p.delta || '');
        if (justNow(byId.get(`${place} ${id}`), ts, ends) || (here && (here.sorts.get(place) || []).some((l) => justNow(l.all, ts, ends)))) return true;   // the second: a file without ids
        const stop = justNow(notices.get(`turn_aborted at ${pos}`), ts, () => true);   // …and one behind the stop of its turn is of what that stop closes
        return stop ? { before: stop.record } : false;   // two pieces alike are two
      }
      if (record.type === 'event_msg' && TOLD_TWICE.has(p.type)) {
        if (saidTooEarly(p)) return true;
        const id = named(p), turn = p.turn_id || '', ours = !!(id || p.source), stop = p.type === 'turn_aborted', near = (x) => Math.abs(x.ts - ts) <= NEAR_MS;
        const all = at(notices, p.type), here = at(notices, `${p.type} at ${stop && turn ? turn : pos}`), lacks = (x) => x.ours !== ours && !x.paired;
        const e = stop ? find(here, (x) => x.turn === turn)
          : (id && (justNow(all, ts, (x) => x.id === id) || find(here, (x) => x.id === id))) || justNow(all, ts, lacks) || find(here, lacks)
          || find(here, (x) => !id && x.ours === ours && (near(x) || recordThreadOf(x.record) !== recordThreadOf(record)));   // a fork's file repeats its parent's
        if (!e) { const x = { record, id, turn, ours, ts, paired: false }; all.push(x); here.push(x); return false; }
        if (e.ours !== ours) { e.paired = true; e.id = e.id || id; }
        e.record.payload = { ...p, ...e.record.payload };   // each says something of its own: whether a jump stopped the turn, why it ended
        return true;
      }
      const words = record.type === 'response_item' ? saidOf(p) : null;
      if (!words) return null;
      const { kind, text, phase } = words, s = sides(p), ids = idsOf(p), own = ownOf(p), item = live(p), seal = p.encrypted_content, turn = turnOfItem(p), places = placesOf(turn, pos).map((x) => `${kind} ${x}`), here = said.get(text);
      const byIds = (map, of) => places.flatMap((x) => of.flatMap((i) => (map.get(`${x} ${i}`) || []).slice(-8)));   // the last few: a service may give one id to every thought
      const sameTurn = (e) => !(e.turn && turn && e.turn !== turn);   // …of two that share a place
      const two = (e) => (e.own.length > 0 && own.length > 0 && !e.own.some((i) => own.includes(i))) || !!(e.live && item && e.live !== item) || !!(e.seal && seal && e.seal !== seal);   // told apart by what each bears
      const sameWords = (e) => sameTurn(e) && !two(e) && (!e.phase || !phase || e.phase === phase);   // an id a service gives to every item joins none of what differs in these
      let e = here && (find(byIds(here.ids, ids), sameWords) || (seal && find(bySeal.get(seal), (x) => x.text === text && x.kind === kind && placesOf(x.turn, x.pos).some((y) => places.includes(`${kind} ${y}`)) && sameWords(x))));
      if (here && !e) {
        const fit = places.flatMap((x) => here.sorts.get(x) || []).map(lastOf).filter((x) => x && sameWords(x)).sort((a, b) => b.n - a.n);
        e = fit.find((x) => others(x, s)) || fit[0];
      }
      e = e || find(byIds(byId, ids.filter(oneText)), sameWords);   // one id, and the program's text may differ from the wrapper's
      if (e) { fold(e, p, s); return true; }
      file({ record, n: ++kept, kind, text, phase, turn, pos, ts, ids, own, live: item, seal, marks: new Set(), ...s });
      return false;
    },
  };
}

/** THE MERGE, STEPPED (lane resume-all-paced, L2 — measured on a 120 MB rollout: one merge of a 32 MB tail is 163–343 ms of the
 *  hub's loop, and an attach ran two): mergeCodexRecords' ONE body as a generator that yields every 1 024 records — the sync
 *  mergeCodexRecords drives it to the end at once, mergeCodexRecordsAsync in slices with the loop free between them. The same
 *  records either way (it is the same code). */
// B-f3f9: how many merges ran on the MAIN thread (the attach's proof counts them; a worker's copy of this module counts its own,
// never read from here)
const ON_MAIN_THREAD = (() => { try { return require('worker_threads').isMainThread; } catch { return true; } })();
const _mergeCounts = { main: 0, looked: 0 };   // looked: how many kept records the finds of agentsCopies looked at (r17805)
function mergeCounts() { return { ..._mergeCounts }; }
function mergeCodexRecords(historyRecords, liveRecords) {
  if (ON_MAIN_THREAD) _mergeCounts.main++;
  const g = mergeCodexRecordsSteps(historyRecords, liveRecords);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}
async function mergeCodexRecordsAsync(historyRecords, liveRecords, { sliceMs = 20 } = {}) {
  if (ON_MAIN_THREAD) _mergeCounts.main++;
  const g = mergeCodexRecordsSteps(historyRecords, liveRecords);
  let t0 = performance.now(), r = g.next();
  while (!r.done) {
    if (performance.now() - t0 >= sliceMs) { await new Promise((res) => setImmediate(res)); t0 = performance.now(); }
    r = g.next();
  }
  return r.value;
}
/** B-437e unit 3a: what the PROGRAM's own copy of somebody's words says of its turn → { turnId, began } (began null: that turn's begin was not
 *  read), or null for any other record. `begun` (turn → were its first words read) is kept as they come, in the program's own order */
function wordsOfTurn(record, begun) {
  const p = record.type === 'response_item' && record.payload && record.payload.type === 'message' ? record.payload : null;
  if (!p || userRecordIsOurs(p) || !opensTurn(p)) return null;
  const turnId = turnOfItem(p), first = begun.get(turnId);
  if (first === false) begun.set(turnId, true);
  return { turnId, began: first === undefined ? null : !first };
}
/** THE WALK ITSELF, one record behind the other in the order of time: the same for a list that is merged whole (below) and for a file that is read a piece at a time (src/codex-record-source.js). `merged`: where what stands goes, and the caller may take it out from there between two turns;
 *  `seen`: the fingerprints met so far; `turn`: in which turn it begins. `note(record)`: before the walk comes to it; `take(record)` (one of `decorateForSort`): it has its place, or its other copy has */
function mergeWalk({ merged = [], seen = new Set(), turn = 'prelude' } = {}) {
  const keptTurnContexts = new Map(); // fingerprint → the copy that made it into `merged`
  // The most recent thread_settings_applied that made it into `merged`, and the
  // values it stated. ADJACENCY is the whole point: a conversation that goes
  // high → ultra → high states the same signature twice on purpose, and folding
  // the third record into the FIRST would make the rebuilt status report
  // 'ultra' at the end. Only a repeat with nothing of its own kind in between
  // is a twin of the same event.
  let lastSettings = null; // { record, sig, turnId }
  // content key → the copies of OURS no codex twin has consumed yet, the oldest first. B-437e unit 3a: OUR copy is the one that stays, so what
  // the program's copy says of its turn goes over to it — a take-back is by turn. `said`: the turn the wrapper named for a copy of ours, by its
  // id (`user_turn`): A CLAIM WHOSE TURN IS KNOWN IS FOR A COPY OF THAT TURN ALONE, so a message taken back, whose twin is in no file any more,
  // never swallows the same words sent again, and one that still waits keeps its claim
  const userClaims = new Map(), said = new Map(), begun = new Map();   // begun: turn → were the words it began with read; a turn whose begin was not read is not here
  const turnOfClaim = (c) => (said.get(c.id) || {}).turnId;
  const claimAt = (key, turnId = '') => { const l = userClaims.get(key) || [], own = turnId ? l.findIndex((c) => turnOfClaim(c) === turnId) : -1; return own >= 0 ? own : l.findIndex((c) => !turnId || !turnOfClaim(c)); };
  const consume = (key, at, twin = null) => {
    const c = userClaims.get(key).splice(at, 1)[0]; if (!twin || !twin.turnId) return;
    const word = said.get(c.id), began = word && word.began !== null ? word.began : twin.began;   // the wrapper saw it go in; else the program's own order: the first words of a turn whose begin was read
    c.record.payload = { ...c.record.payload, internal_chat_message_metadata_passthrough: { turn_id: twin.turnId, ...(began === null ? {} : { webui_began: began }) } };   // `record` is sortRecords' own shallow copy
  };
  const codexUserOut = new Map(); // `<turn>\u0000<content key>` → codex copies emitted in THIS turn no late twin of ours has consumed
  const oursByIdentity = new Map(); // submission id → the content key the copy of OURS carrying that id claimed under (what a retraction names)
  const agents = agentsCopies();   // r17797
  let currentTurnId = turn;
  const note = (record) => {
    agents.note(record);
    const p = record && record.type === 'event_msg' ? record.payload : null;
    if (p && p.type === 'user_turn' && p.msg_id && p.turn_id) said.set(String(p.msg_id), { turnId: String(p.turn_id), began: typeof p.began === 'boolean' ? p.began : null });
  };
  const take = (record) => {
    if (record.type === 'turn_context') {
      currentTurnId = record.payload?.turn_id || record.payload?.turnId || currentTurnId;
    }
    const settingsSig = record.type === 'event_msg' && record.payload?.type === 'thread_settings_applied'
      ? settingsSignature(record) : null;
    if (settingsSig !== null) {
      const twin = lastSettings && lastSettings.sig === settingsSig && lastSettings.turnId === currentTurnId ? lastSettings.record : null;
      if (twin) {
        // Same event, two authors. codex's own copy is the record; ours only
        // ever stood in for it (the live buffer has no rollout). Keep the
        // FIRST copy's position (it is the same moment either way) and take
        // codex's payload when it is the one that arrived second — never
        // mutate in place, `twin` is sortRecords' own shallow copy.
        if (isWrapperSettingsRecord(twin) && !isWrapperSettingsRecord(record)) twin.payload = { ...record.payload };
        return;
      }
    }
    const twice = agents.holds(record, currentTurnId);
    if (twice && twice.before) { delete record.__idx; delete record.__ts; merged.splice(merged.lastIndexOf(twice.before), 0, record); return; }   // the stop closes the thought it is a piece of
    if (twice) return;   // what the agent said, a stop, a compaction, a review: the other copy is kept
    const fp = twice === false ? null : recordFingerprint(record, currentTurnId);   // false: judged there
    // The SAME record from two sources — already decided (emitted, or dropped
    // as a twin, which also marks the fingerprint). It must not touch the claim
    // ledgers a second time… UNLESS its identity was INFERRED FROM CONTENT: a
    // pre-0.15x record carries no id of its own, so "duplicate" is a guess and
    // this may be a second submission of the same text whose twin claim would
    // otherwise leak — and a leaked claim DELETES an unrelated message later,
    // while retiring one duplicate too many only ever renders one extra bubble.
    // A deletion is data loss; a duplicate is a nuisance (round-2 finding).
    if (fp && seen.has(fp)) {
      // TURN_CONTEXT TWINS (2.369.62, the effort incident): the wrapper
      // synthesizes one the moment `turn/started` arrives (live visibility) and
      // codex writes its own when the turn really begins — same turn id, same
      // fingerprint, and OURS is always the earlier of the two, so first-wins
      // silently suppressed codex's authoritative copy for the whole life of
      // the conversation (a turn codex recorded as 'ultra' stayed 'xhigh'
      // forever). A repeat is a REFRESH of one turn, never a second turn:
      // position from the first copy, per-turn VALUES from the better one —
      // codex's own always wins, a later wrapper copy only overrides an earlier
      // wrapper copy (that is the wrapper's own late correction).
      const kept = record.type === 'turn_context' ? keptTurnContexts.get(fp) : null;
      if (kept && kept.payload && record.payload && isWrapperTurnContext(kept)) {
        // never mutate the parsed record in place — a cached rollout parse is
        // shared between reads; `kept` is sortRecords' own shallow copy
        const folded = { ...kept.payload };
        if (record.payload.effort) folded.effort = record.payload.effort;
        if (record.payload.model) folded.model = record.payload.model;
        if (!isWrapperTurnContext(record)) delete folded.effort_next; // codex's copy settles it: nothing pending in a rebuilt history
        kept.payload = folded;
      }
      const dup = userTwinKeys(record);
      if (dup && !dup.ours && !codexRecordIdentity(record.payload || {})) {
        const at = claimAt(dup.contentKey);
        if (at >= 0) consume(dup.contentKey, at);
      }
      return;
    }
    // A RETRACTION (round 3): the wrapper writes our copy BEFORE the submission
    // is accepted, so it can only learn afterwards that the app-server will
    // never commit it AS WRITTEN — an RPC that threw, an item Stop or the user
    // removed from the queue before it ran, an item whose text the `edit` verb
    // replaced while it waited. The claim standing for that record is
    // withdrawn here, in stream order (the retraction is always written after
    // the record it names, so the mapping exists by now unless the buffer has
    // rotated the record away, where there is no claim to withdraw either).
    // The RECORD stays: the user typed it, and the bubble is the truth. Only
    // the claim goes — a claim no twin will ever consume is the thing that
    // deletes an unrelated message later.
    const retractedId = retractionIdOf(record);
    if (retractedId) {
      const key = oursByIdentity.get(retractedId);
      const at = key ? userClaims.get(key).findIndex((c) => c.id === retractedId) : -1;
      if (at >= 0) userClaims.get(key).splice(at, 1);
    }
    if (record.type === 'event_msg' && record.payload && record.payload.type === 'task_started' && record.payload.turn_id && !begun.has(record.payload.turn_id)) begun.set(record.payload.turn_id, false);
    const words = wordsOfTurn(record, begun);
    const twin = userTwinKeys(record);
    if (twin) {
      const turnKey = `${currentTurnId}\u0000${twin.contentKey}`;
      if (twin.ours) {
        const emitted = twin.late ? (codexUserOut.get(turnKey) || 0) : 0;
        if (emitted > 0) {   // we are the LATE copy and codex's is already on screen — yield, never delete
          codexUserOut.set(turnKey, emitted - 1);
          if (fp) seen.add(fp);
          return;
        }
        if (twin.claims) {
          const identity = userRecordIdentity(record.payload || {});
          userClaims.set(twin.contentKey, [...(userClaims.get(twin.contentKey) || []), { record, id: identity }]);
          if (identity) oursByIdentity.set(identity, twin.contentKey);
        }
      } else {
        const at = claimAt(twin.contentKey, words ? words.turnId : '');
        if (at >= 0) {   // codex's copy of a bubble we already have
          consume(twin.contentKey, at, words);
          if (fp) seen.add(fp);
          return;
        }
        codexUserOut.set(turnKey, (codexUserOut.get(turnKey) || 0) + 1);
      }
    }
    if (fp) seen.add(fp);
    if (fp && record.type === 'turn_context') keptTurnContexts.set(fp, record);
    // remembered only once the record really made it into `merged` — a pointer
    // at a record the fingerprint dedup dropped would fold codex's copy into
    // something no reader ever sees
    if (settingsSig !== null) lastSettings = { record, sig: settingsSig, turnId: currentTurnId };
    delete record.__idx;
    delete record.__ts;
    merged.push(record);
  };
  return { note, take, merged, get turn() { return currentTurnId; } };
}
function* mergeCodexRecordsSteps(historyRecords, liveRecords) {
  const walk = mergeWalk(); let step = 0;
  // sortRecords, stepped: the decoration yields every 1 024 records, the numeric sort runs whole (the same order)
  const all = [...(historyRecords || []), ...(liveRecords || [])], sorted = new Array(all.length);
  for (let idx = 0; idx < all.length; idx++) {
    sorted[idx] = decorateForSort(all[idx], idx);
    walk.note(all[idx]);
    if ((idx & 1023) === 1023) yield;
  }
  sorted.sort(sortCompare);
  yield;
  for (const record of sorted) {
    if ((++step & 1023) === 0) yield;
    walk.take(record);
  }
  return walk.merged;
}

module.exports = {
  cutPlace, cutRecordsAtOrdinal, tagOne, tagRecordThread, recordThreadOf, RECORD_THREAD_KEY,
  recordFingerprint, userTwinKeys, userRecordIdentity, codexRecordIdentity, userContentKey, retractionIdOf, USER_RETRACTION_EVENT,
  mergeCodexRecords, mergeCodexRecordsAsync, mergeCounts, mergeWalk, decorateForSort,
};
