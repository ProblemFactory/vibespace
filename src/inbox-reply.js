'use strict';
/**
 * PURE (imports only PURE src/helper-ask.js — the ask's transition table, verify r3; src/inbox-reply-text.js — the
 * marker line + its parser, lane minimap-person-rows;
 * CJS so the server, the route and the browser bundle share ONE spelling) — a reply to a For-you inbox item (docs/design-user-inbox-reply.md §2).
 *
 * The owner's quoting rule: "注意回复inbox item的时候 发给agent的消息得带有对应的引用信息"
 * — a reply reaches the agent as a user message that OPENS with the item it
 * answers, so the agent knows exactly which ask this is:
 *
 *   [For you reply #ut-3f9a1c2b7d]
 *   > filed 12 min ago (2026-09-23 06:02 UTC) · urgency high
 *   > Approve the migration plan before I continue
 *   > detail:
 *   > Options: A) run now  B) wait for tonight's backup. I recommend B.
 *   > … (detail cut at 1500 of 1987 chars — `vibespace-ask show ut-3f9a1c2b7d` prints the whole item)
 *   > options: run now | wait for backup
 *
 *   wait for backup — and tell me when it is done.
 *
 * The marker line and every quote word are a PROTOCOL value (agent-facing,
 * English, never i18n'd). The reply text is text, not HTML: hostile strings
 * pass verbatim (the renderer escapes at paint time like any user message).
 *
 * `replyVerdict` is the ONE availability ladder: the server feeds it the real
 * session record's projection, the client the `active-sessions` payload's —
 * the codes and the sentences agree (the sentences are t() keys client-side).
 */

const { REPLY_MARKER_RE, lf, parseReply, cutLine } = require('./inbox-reply-text.js'); // THE marker + parser (PURE, imports nothing — the daemon-bundled turn preview reads it)
const DETAIL_QUOTE_CAP = 1500;   // chars of the item's detail quoted into the reply
const REPLY_MAX = 4000;          // chars of the user's own reply
const OPTIONS_MAX = 6;           // option chips per item
const OPTION_MAX_CHARS = 40;     // chars per option label
// Keys owned by a server producer (the spend guard / login watch / jobs): the
// answer surface is Manage Agents or the job panel, never a conversation.
const SERVER_KEYS = ['accounts', 'jobs', 'webui:oat-identity'];   // r4654: the long-lived token identity check's key (src/server/oat-identity.js INBOX_KEY) spells a conversation's shape but names none — nothing to reply to, so no reply is drawn

const i18nKey = (s) => s; // an English KEY the client renders with t() (lane ui-needs-a-button: the census reads it)
const REPLY_WHY = Object.freeze({
  no_session: 'Not from an agent session — nothing to reply to',
  job_item: 'Background Work item — answer it in the job panel',
  card_item: i18nKey('Answered on the conversation’s card — open the conversation to answer it'), // lane ui-needs-a-button: the door on its line (the For-you window)
  exit_ask: 'Answer it with Allow or Deny — a typed reply does not answer it',
  its_buttons: i18nKey('This one is not answered by a typed reply: use its buttons'), // row B-8c64: `exit_ask` of a card that asks for no yes or no («Open the conversation», «Open the terminal»)
  no_live_session: 'This conversation has ended — sending reopens it with this reply as its first message', // the send REOPENS it (REOPEN_CODES)
  not_chat: 'Terminal session — reply in its window',
  host_unreachable: 'Host unreachable — reconnect, then reply',
});
// The codes that mean "this item has no reply surface at all" — the client
// does not render the button (vs. a DISABLED one, which says why). `card_item`
// (lane S1 verify r2, M1): a helper's permission ask is answered on ITS CARD
// (a `control_response` on stdin) — a typed reply can never approve it, and it
// used to resolve the item while the helper still waited (the pointer gone, the
// user believing they had approved).
// `exit_ask` (lane-pairing verify-r4 F5): an agent's "run this command on <machine>?" is answered by Allow / Deny on
// the item itself — a typed reply resolved the item, and an item leaving 'open' settles the ask as NOT allowed
// (exit-proxy's one-state rule): "yes, allow it" typed as a reply DENIED the command (reproduced: 403 ask_denied,
// audit why item-done-by-reply) while the agent read the "yes" as a new message.
const REPLY_HIDDEN_CODES = Object.freeze(['no_session', 'job_item', 'card_item', 'exit_ask']);
// The codes a send ANSWERS BY REOPENING (lane inbox-reply-dead-session, userW inc-mvfuzlom-nwav 2026-10-19 — the box was
// disabled on an ended conversation): the route resumes the conversation and the reply is its first input
// (src/server/inbox-reopen.js); the box is typeable, says so, and its send reads "Reopen and send". A box is never
// disabled for any code — a send the verdict refuses is answered by name.
const REOPEN_CODES = Object.freeze(['no_live_session']);
// The action kinds answered by their own buttons on the item (Allow / Deny), never by a typed reply.
// …derived from THE For-you action registry (lane chat-needs-you-card, amendment 1): a row's `answer: 'buttons'`
const { ANSWER_ACTION_TYPES, CARD_ACTION_TYPES } = require('./foryou-actions.js');
const DOOR_ACTION_TYPES = Object.freeze(require('./foryou-actions.js').ROWS.filter((r) => r.answer === 'buttons' && r.kind === 'check').map((r) => r.type));   // …and those of them whose buttons open something: nothing is allowed or denied there
// The action kinds that are answered on a card, never by a typed reply.
// (CARD_ACTION_TYPES: a row's `answer: 'card'` — S1's helper ask, lane parked-ask-inbox's own ask; required above)
// lane S1 verify r3: what a typed reply DOES to a helper's ask is the ask's own transition table's
// `reply` row (src/helper-ask.js) — an open item means the ask is still `asked` (the item is released
// the moment it leaves), and the table says a reply from there REFUSES. This module decides nothing
// about an ask on its own.
const { askTransition, ASK_INITIAL } = require('./helper-ask.js');
const cardReplyRefused = () => askTransition(ASK_INITIAL, 'reply').effects.includes('refuse');
// lane peer-census (2026-09-29, the held LOW of the .197 integration): the quoted item is text an AGENT wrote (a
// For-you item, its detail, its option chips) and the quote is prefixed `> ` line by line — a frame opener left
// dangling at a line's end was completed by the next line's `>` (the line rule every other door already took).
// Every quoted line and every chip goes through THE belt: bound → hidden characters folded → the frame rule per line.
const { toAgentLines, toAgentText } = require('./peer-text.js');

const pad = (n) => String(n).padStart(2, '0');
function utcStamp(ms) {
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return 'unknown time';
  // page-time: the quote a reply hands the AGENT (its UTC clock) — never a time drawn on the page
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}
function relAgo(ms, now) {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (!Number.isFinite(s)) return 'at an unknown time';
  if (s < 60) return 'under a minute ago';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}
const quote = (s) => toAgentLines(s).map((l) => '> ' + l);
const chip = (s) => toAgentText(s, { kind: 'line', max: OPTION_MAX_CHARS * 4 });

/** The user's reply text → `{ok:true, text}` (CRLF → LF, trimmed) or
 *  `{ok:false, code:'empty'|'too_long', why}`. */
function checkReplyText(raw) {
  const text = typeof raw === 'string' ? lf(raw).trim() : '';
  if (!text) return { ok: false, code: 'empty', why: 'The reply is empty' };
  if (text.length > REPLY_MAX) return { ok: false, code: 'too_long', why: `The reply is ${text.length} characters — the limit is ${REPLY_MAX}` };
  return { ok: true, text };
}

/** An item's option chips: `null` (none) or an array of ≤6 trimmed, distinct,
 *  non-empty labels of ≤40 chars. Anything else THROWS by name — a producer's
 *  mistake is refused where it is made, never silently trimmed away. */
function normalizeOptions(x) {
  if (x == null) return null;
  if (!Array.isArray(x)) throw new Error('options must be an array of labels');
  if (!x.length) return null;
  if (x.length > OPTIONS_MAX) throw new Error(`options: at most ${OPTIONS_MAX} labels (got ${x.length})`);
  const out = [];
  x.forEach((v, i) => {
    if (typeof v !== 'string') throw new Error(`options[${i}] must be a string`);
    const t = v.trim();
    if (!t) throw new Error(`options[${i}] is empty`);
    if (t.length > OPTION_MAX_CHARS) throw new Error(`options[${i}] is ${t.length} chars — at most ${OPTION_MAX_CHARS}`);
    if (/[|\r\n]/.test(t)) throw new Error(`options[${i}] may not contain "|" or a line break`);
    if (out.includes(t)) throw new Error(`options[${i}] duplicates "${t}"`);
    out.push(t);
  });
  return out;
}

/** The message the agent receives. `item` = a store item; `replyText` = the
 *  user's words (checked by checkReplyText first — this composes, it does not
 *  refuse: a non-string/blank reply composes as an empty body). */
function composeReply(item, replyText, { now = Date.now() } = {}) {
  const it = item || {};
  const lines = [`[For you reply #${it.id}]`];
  const at = Number(it.createdAt);
  lines.push(`> filed ${relAgo(at, now)} (${utcStamp(at)}) · urgency ${it.urgency || 'normal'}`);
  lines.push(...quote(String(it.text || '')));
  if (typeof it.detail === 'string' && it.detail) {
    const d = lf(it.detail);
    lines.push('> detail:');
    lines.push(...quote(d.length > DETAIL_QUOTE_CAP ? d.slice(0, DETAIL_QUOTE_CAP) : d));
    if (d.length > DETAIL_QUOTE_CAP) lines.push('> ' + cutLine(DETAIL_QUOTE_CAP, d.length, it.id));
  }
  if (Array.isArray(it.options) && it.options.length) lines.push('> options: ' + it.options.map(chip).join(' | '));
  const body = typeof replyText === 'string' ? lf(replyText).trim() : '';
  return lines.join('\n') + '\n\n' + body;
}

/** `parseReply` (the inverse of composeReply) lives in src/inbox-reply-text.js — re-exported below. */

/** Can this item be replied to RIGHT NOW? `session` = a projection
 *  `{live, mode, remoteState, linkHolds}` of the item's session (null/undefined = not in
 *  the live list). → `{ok:true}` | `{ok:false, code, why}`. Mid-turn is NOT a
 *  refusal: the frame is written and the session's own send mode queues it. */
function replyVerdict({ item, session } = {}) {
  const it = item || {};
  const no = (code) => ({ ok: false, code, why: REPLY_WHY[code === 'exit_ask' && DOOR_ACTION_TYPES.includes(it.action.type) ? 'its_buttons' : code] });
  // lane vault-job-approval: an item answered by ITS OWN buttons says so first — a job's approval card carries its jobId (the Clear
  // content cascade) and is answered here, by Allow / Deny, never «in the job panel» (the rung's line itself is §6c's needle)
  if (it.action && typeof it.action === 'object' && ANSWER_ACTION_TYPES.includes(it.action.type)) return no('exit_ask');
  if (it.jobId) return no('job_item');
  if (it.action && typeof it.action === 'object' && CARD_ACTION_TYPES.includes(it.action.type) && cardReplyRefused()) return no('card_item');
  const key = typeof it.sessionKey === 'string' ? it.sessionKey : '';
  if (!key || SERVER_KEYS.includes(key) || !key.includes(':')) return no('no_session');
  if (!session || session.live === false) return no('no_live_session');
  if (session.mode !== 'chat') return no('not_chat');
  if (session.remoteState && !(session.remoteState === 'agent-held' && session.linkHolds)) return no('host_unreachable');   // row B-0577: held back by that machine's list, its agent is started by this very reply — where its wrapper keeps the line till the way stands (`linkHolds`); one started before that word would lose it
  return { ok: true };
}

/** WHAT AN ITEM KEEPS OF WHAT WAS ANSWERED (row B-5418): every reply went into the conversation, so a second one (another device, or
 *  words that went out after the question was over) never takes the first out of the record. The last one stands where it always did;
 *  those before it lie in `before`, the earliest first, the last REPLIES_BEFORE of them. */
const REPLIES_BEFORE = 4;
function keptReply(prev, { text = '', pictures = 0, at } = {}) {
  const one = { text: String(text == null ? '' : text).slice(0, REPLY_MAX), at };
  if (pictures > 0) one.pictures = pictures;
  if (!prev || typeof prev !== 'object') return one;
  const { before, ...last } = prev;
  return { ...one, before: [...(Array.isArray(before) ? before : []), last].slice(-REPLIES_BEFORE) };
}

/** THE REPLY BOX, both surfaces (the tray row's box and the For-you window's — lane inbox-reply-dead-session): what a
 *  DRAWN box shows for `rs` = the verdict's projection ({show, enabled, why, code} — user-todos-layout replyButtonState)
 *  and `failure` = this item's last refused send ({code, why} — the route's words) or null. A box is NEVER disabled —
 *  the CLAUDE.md law «no greyed-out controls with a hint»: it is typeable and its send pressable (only a send in flight
 *  holds it); the fact the verdict knows is SAID in its note, and a send the verdict refuses is answered by name.
 *  → {reopen, note: null | {key, why?}, send, sendTitle} — every string an English t() key. */
function replyBoxView(rs, failure = null) {
  const r = rs && typeof rs === 'object' ? rs : {};
  const reopen = !r.enabled && REOPEN_CODES.includes(r.code);
  const f = failure && typeof failure === 'object' && typeof failure.why === 'string' && failure.why ? failure : null;
  // B-3dc8 r6552 (8): a reply whose fate is unknown (the route's mayHaveSent) is never «could not reply» — the app's own sentence stays under the box
  const note = f ? { key: f.code === 'resume_failed' ? 'Could not reopen the conversation: {why}' : f.code === 'may_have_sent' ? 'It may have been sent — look at the conversation before sending again.' : 'Could not reply: {why}', why: f.why }
    : !r.enabled && r.why ? { key: String(r.why) } : null;
  return {
    reopen, note,
    send: reopen ? 'Reopen and send' : 'Reply',
    sendTitle: reopen ? 'Reopen the conversation and send this reply (Enter) · newline (Shift+Enter)' : 'Send reply (Enter) · newline (Shift+Enter)',
  };
}

module.exports = {
  REPLIES_BEFORE, keptReply, REPLY_MARKER_RE, DETAIL_QUOTE_CAP, REPLY_MAX, OPTIONS_MAX, OPTION_MAX_CHARS, SERVER_KEYS,
  REPLY_WHY, REPLY_HIDDEN_CODES, REOPEN_CODES, CARD_ACTION_TYPES, ANSWER_ACTION_TYPES,
  checkReplyText, normalizeOptions, composeReply, parseReply, cutLine, replyVerdict, replyBoxView,
};
