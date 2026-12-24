'use strict';
/**
 * THE BUILT-IN AGENTS ADAPTER (docs/design-communication-panel.zh.md §12.3;
 * P3). A facade over Channels v1 behind the same §4 contract every vendor
 * adapter obeys, so the outbox can send to it with the same verbs and the
 * P3 exit can run "propose → approve → send → receipt" against something
 * real without a vendor:
 *
 *   conversation = a LIVE agent session (the ids the ladder addresses)
 *   reach        = msg-acl (§12.3 — that question already has an answer
 *                  inside; a second one would be the twin). The engine asks
 *                  msg-acl for this adapter's rows through channel-acl's ONE
 *                  crosswalk, never this module.
 *   send         = deliverToConversation — THE delivery ladder, the one door
 *                  to an agent turn (fence 2); this module adds nothing
 *                  beside it. An approved outbox message to an agent is the
 *                  user's own message, so it rides the `peer-message` reason.
 *   policy       = direct by default (§12.3, decision 9: internal = direct).
 *   receive      = a NO-OP poll: its live traffic already arrives through the
 *                  chat windows, so `history()` is empty by construction.
 *
 * It is NOT removable from the adapter list and has no consent flow; the
 * engine seeds its record whenever the server hands it `liveSessions`.
 *
 * IDENTITY (§9.5): the receiving agent sees a peer-message card that names
 * the user AND says it came through VibeSpace — `marked` / `recipient-ui`,
 * in one verbatim sentence the approval card shows.
 */

const KIND = 'agents';
const { isPress } = require('../write-origin.js');   // lane owner-press-attended r2: the owner's send is attended only on its door's press

const caps = {
  receive: 'poll',
  directoryClass: 'kind',   // 主开发 r8849 (its reach is msg-acl: no directory lists it)
  glyph: 'robot',   // lane dc-channels-blocks: the touch row's library glyph (closed: chat | mail | robot)
  pushTransport: null, pushAckBudgetMs: null,
  // A no-op pass: discovery only (the roster of live sessions). Slow on
  // purpose — nothing is fetched, and the roster changes on a session
  // create/kill, not on a timer.
  pollInterval: { hot: 120, cold: 300, floor: 60 },
  scanSources: null, scanLatency: null,
  history: 'page', historyBySource: null,
  listConversations: true,
  sendAs: ['user'],
  identityMarking: 'marked',
  identityMarkingWhere: 'recipient-ui',
  identityMarkingText: 'The receiving agent sees this as a message posted through VibeSpace on your behalf — a peer-message card naming you as the sender and VibeSpace as the carrier.',
  tosRisk: 'none',
  // The ladder has no idempotency key: a delivery whose result is lost is an
  // UNKNOWN outcome, and the outbox never retries one by itself (§9.4).
  idempotency: 'none',
  threading: 'none',
  editSent: false, readReceipts: false,
  attachments: 'none',
  // lane channel-avatars: VibeSpace's own talk draws initials (an agent has no picture to fetch)
  avatars: null, avatarsWhy: 'VibeSpace agents have no profile pictures',
  // B-5ab4 step 3A U2: no walk — these messages are made here; the card says so in one line, no control drawn
  walkWhy: 'made-here',
  // lane channel-threads: an agent conversation is flat and carries no reactions — declared, so no control appears
  // 2026-09-28 (reply PLACEMENTS): the ladder delivers a message; it cannot answer a specific one — `chat` only
  threads: Object.freeze({ read: 'none', replyInto: false, listing: 'none', placements: Object.freeze(['chat']) }),
  reactions: Object.freeze({ read: 'none', add: false, remove: 'none', vocabulary: 'names', custom: 'none', perMessageMax: null }),
  revisions: Object.freeze({ recall: false, edit: false, how: 'none' }),   // lane channel-record-revisions: nothing is ever rechecked
};

function create(record = {}, deps = {}) {
  const liveSessions = typeof deps.liveSessions === 'function' ? deps.liveSessions : () => [];
  const deliver = deps.deliver && typeof deps.deliver.deliverToConversation === 'function' ? deps.deliver : null;
  const clock = typeof deps.now === 'function' ? deps.now : () => Date.now();
  const roster = () => { try { return (liveSessions() || []).filter((s) => s && s.cid); } catch { return []; } };
  // B-4f57: a roster that could not be READ is no listing — never «everyone left». It THROWS (a retryable transport error, as
  // webhook.js's held list does), so the walk's discover and the roster pass both skip it: neither unlists a row by its silence
  const rosterRead = () => { try { return { rows: (liveSessions() || []).filter((s) => s && s.cid), ok: true }; } catch { return { rows: [], ok: false }; } };

  return {
    auth: {
      async state() { return { state: 'connected', expiresAt: null, scopes: ['local'], why: null, user: 'you' }; },
    },
    async listConversations() {
      const r = rosterRead();
      if (!r.ok) { const { ChannelError } = require('./index.js'); throw new ChannelError('transport', 'the live roster could not be read', { retryable: true, detail: { why: 'roster-read-failed', named: true } }); }
      const conversations = r.rows.map((s) => ({
        id: s.cid, vendorId: s.cid, title: s.name || s.cid, kind: 'dm', participants: s.name || s.cid, lastAt: null,
      }));
      return { conversations, cursor: null, complete: true };
    },
    /** `read:'no'` — the transcript lives in the chat window, not in this
     *  panel; sendable while the session is live, and only then. */
    async convCaps(convId) {
      const live = roster().some((s) => s.cid === convId);
      return live
        ? { read: 'no', sendAs: caps.sendAs.slice(), why: null, at: clock() }
        : { read: 'no', sendAs: [], why: 'not-a-member', at: clock() };
    },
    async history() { return { records: [], anchor: null, reachedAnchor: true, complete: true }; },
    /** The ONE send: the ladder. A refusal is a typed, retryable transport
     *  failure with the ladder's own reason; a throw inside the ladder
     *  surfaces as the registry's `vendor-error {threw}` and lands the
     *  proposal in `unknown`. */
    async send(convId, { text, idemKey, as, byUser = false, pressed = null } = {}) {
      if (!deliver) return { ok: false, code: 'transport', retryable: false, detail: { reason: 'no delivery ladder wired' } };
      const framed = `Message from the user (via VibeSpace Channels, approved in the Outbox):\n${String(text || '')}`;
      // lane owner-press-attended: `byUser` (the engine's PURE P.userDecidedSend — the user composed it or pressed
      // Approve on it, both cookie-only routes) is an ATTENDED turn; a draft sent by POLICY for an agent is peer-message.
      // r2: AND only with the door's PRESS (`pressed`, write-origin isPress) — a retry nobody pressed, or a request with no
      // page, sends as peer-message
      const paid = byUser === true && isPress(pressed) ? { spendReason: 'owner-channel-send' } : { spendReason: 'peer-message' };
      const r = await deliver.deliverToConversation(convId, framed, { kind: 'peer', ...paid, heldMeans: 'press', fromName: 'You · via Channels', cardText: String(text || '') });   // B-b189: refused, the proposal fails and nothing keeps its words for the conversation: it is sent anew
      if (r && r.ok) return { ok: true, vendorMessageId: `agents-${idemKey || clock()}`, at: clock(), sentAs: as || 'user', lane: r.lane || null };
      return { ok: false, code: 'transport', retryable: true, detail: { reason: (r && r.reason) || 'undelivered', refused: (r && r.refused) || null } };
    },
    async reconcile() { return { unknown: true }; },
  };
}

/** `policyDefault` (§12.3 / decision 9): internal = direct. The engine reads
 *  the MODULE's declaration, never the kind. */
/** THE DECLARED EGRESS (§3.1): this adapter constructs no request of its own — the ladder does the delivering. */
const EGRESS = Object.freeze([]);
/** `sendStartsTurn` (r3): a send here is a WAKE — a billed turn through the
 *  ladder — so the engine asks the owner's consent echo and (auth off) the
 *  owner's pace before it (src/server/channels-engine.js wakeGate). The
 *  engine reads the MODULE's declaration, never the kind. */
/** lane webhook-l1-server: the DECLARED facts the engine reads (never a `builtin` branch): not removable, no consent flow,
 *  reach answered by msg-acl (the roster's own rule), not listed on the first screen, seeded by the engine. `builtin` stays
 *  on the RECORD as the client's word for "the internal watcher" (a projection, never a branch on the server). */
/** B-4f57 (主开发 r6599 / r6601, lane bl-ci): `rosterListing` — this account's listing IS the hub's live roster (listConversations
 *  above: no vendor is asked), so the roster's own change lists it at once (the engine's rosterPass: births, returns, departures
 *  through the ONE writer admitListed). A DECLARED fact the engine reads, never a kind. */
module.exports = { kind: KIND, caps, create, builtin: true, label: 'Agents', policyDefault: 'direct', sendStartsTurn: true, EGRESS, removable: false, consent: null, reach: 'msg-acl', listed: false, seed: true, rosterListing: true };
