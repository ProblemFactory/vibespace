// THE CLIENT'S WORDS FOR THE CHANNEL ROUTES' CODES (a3 i18n, 2026-09-18).
//
// The design's rule — THE SERVER SENDS STRUCTURE, THE CLIENT SAYS THE WORDS —
// applied to the last place English still crossed the wire: a route failure.
// Every channel / outbox / integration route answers `{error, code, …}`; the
// `error` is the engine's English contract sentence (the agent CLI prints it
// verbatim) and the `code` is a closed set. A toast on a user's failed action
// used to print `error`. It now words the CODE here, in the device's
// language, and shows the sentence only where it is the vendor's or the
// validator's own detail (the field + rule of a refused value, a vendor's
// refusal) — text no dictionary could hold.
//
// DOM-free; `t` is the real translator so every literal below is a key the
// build's i18n scan finds.
import { t, tc } from './i18n.js';
import { dateOf } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
/** The device's translator — R3's tag words take an injected `t` (the
 *  freshnessText pattern) so the width census can word them in every language
 *  from one process; the literals stay `t('…')` for the extractor. */
const tDevice = t;
const tcDevice = tc;
import * as chanCaps from '../channel-caps.js';
// 2026-09-28: the reply placement's refusal words live beside its verdict (PURE, bundled)
import * as P from '../channel-policy.js';
import * as F from '../channel-filter.js';
import { wakeCount, DELIVERY_STATES } from './channel-groups-view.js';
import { noticeWords } from './notice-words.js';

// THE VALIDATOR'S REFUSALS IN WORDS (hotfix 2026-09-26 — the owner's toast
// "请求被拒绝: mode 'filtered' needs a filterId"): an assignment / filter /
// pattern refusal answers its CLOSED code (`why`, + the refused rule's kind as
// `rule`), and the toast words the code. A code only a stale client or a
// hand-built call can produce — a value no control of the dialog can pick —
// says exactly that; the English `error` is never the toast.
const staleValueText = () => t('This window sent a value the server does not accept — reload the page and try again');
/** A `validateAssignment` refusal (F.ASSIGN_REFUSALS) in words; null = no code. */
export function assignmentRefusalText(why) {
  switch (String(why || '')) {
    case 'filter-missing': return t('The filter is not saved yet — add its rules, then save again');
    case 'principal': return t('Pick an agent or a group to wake.');
    // the field's own words (verify round 3: the toast named "Wakes per day", a label the dialog no longer has)
    case 'wake-cap': return t('“At most … times a day” must be a number of 0 or more');
    case 'digest-cap-zero': return t('A digest is a paced wake — set “At most … times a day” to at least 1, or remove the notification');
    case 'digest': return t('The digest window must be a number of minutes');
    case 'not-an-object': case 'mode': case 'notify': case 'authority': case 'scope': return staleValueText();
    default: return null;
  }
}
/** The rule refusals a user can cause by TYPING (a value, a time, a member
 *  list, the rule count) — `filterProblemText` words each; every other
 *  validateFilter / validatePattern code is structural (a kind or a match no
 *  control offers) ⇒ the stale-client sentence. */
export const RULE_PROBLEM_CODES = Object.freeze(['value-required', 'members-required', 'time-format', 'tz-range', 'no-rules', 'kind-value', 'too-many-rules']);
/** A `bad-filter` / `bad-pattern` refusal in words; null = no code.
 *  `ruleLabel(kind, which)` is the editor's own label for a rule kind. */
export function ruleRefusalText(r, which, ruleLabel = (k) => k) {
  const why = String((r && r.why) || '');
  if (!why) return null;
  if (!RULE_PROBLEM_CODES.includes(why)) return staleValueText();
  const w = F.filterProblemText({ ok: false, code: why, kind: (r && r.rule) || null, error: '' }, { t, ruleLabel: (k) => ruleLabel(k, which) || k });
  return which === 'pattern' ? t('The rule is incomplete: {why}', { why: w }) : t('Filter is incomplete: {why}', { why: w });
}

/** The toast body for a failed channel/outbox/integration request. */
/** B-7aef (the B-8703 doors): a route refusal's DOOR, as data — `disabled` with its account's id ⇒ «Enable this account» (the
 *  channels panel's own one-press enable); anything else ⇒ null. The caller draws it (a toast's action / a door beside a note):
 *  channel-account-dialogs.js accountEnableDoor. An id only — never an address or a secret. */
export function routeErrorDoor(r) {
  if (!r || r.code !== 'disabled' || typeof r.account !== 'string' || !r.account) return null;
  return { door: 'enable-account', account: r.account, label: t('Enable this account') };
}
export function routeErrorText(r, { fallback = null, ruleLabel = (k) => k } = {}) {
  if (!r) return t('Could not reach the server');
  const code = String(r.code || '');
  const raw = r.error ? String(r.error) : '';
  switch (code) {
    // hub-loop-stalls commit 2 round 3 (law F's last third): a person's act kept in memory, not on disk yet — said in the
    // person's language, never dropped
    // B-574d (lane nl-journals): an Approve whose «running» mark could not reach the disk — nothing ran, the card still pending
    case 'api_not_recorded': return t('The Approve could not be recorded — the storage did not write it, so nothing ran; the card is still pending: approve it again once the storage answers');
    case 'not-durable': return t('Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.');
    case 'not-found': return t('No such conversation');
    // B-92fc follow (主开发 r3021 (4)): «Try again» on a removed account's leftovers — its five refusals, in the person's language
    case 'not-pending': return t('Nothing of that removed account is listed to try again');
    case 'records-held': return t('The accounts could not be read now — nothing was removed; try again once they read');
    case 'record-stands': return t('An account with this id exists again — the data is that account\'s; nothing was removed');
    case 'records-unwritten': return t('The accounts\' file has a change that is not on disk yet — nothing was removed; try again in a moment');
    case 'bad-id': return t('That is no account\'s id — nothing was removed');
    // lane bl-msg B-da74 cure: «Send the rest»'s four refusals, in the person's language (the engine's English `error` is the CLI's)
    case 'rest-not-sent': return t('Only a sent message has a rest to send');
    case 'rest-already': return t('The rest is on its way already');
    case 'rest-nothing-left': return t('Nothing of it is left to send');
    case 'rest-files-gone': return t('Its files are no longer kept — attach them again in a new reply');
    // r4 (design-integrations-per-account): the OAuth client is the ACCOUNT's — the remedy is its own dialog, never the Integrations window
    case 'needs-credentials': return t('No usable OAuth client — pick a preset or enter your own client (Edit or Re-authorize)');
    // the account model (2026-09-22): a key the integration no longer offers / an account that is gone
    case 'unknown-credential': return t('That credential is not one this instance offers — pick another');
    case 'no-such-adapter': return t('That account no longer exists');
    // r4 chunk 2's codes (the account dialogs): the sign-in before the account exists, re-authorize = rebind, duplicate, remove
    case 'invalid-client': return raw ? t('The OAuth client is not valid: {error}', { error: raw }) : t('The OAuth client is not valid');
    case 'own-retired': return t('The Integrations card\'s own client is retired — choose Custom and enter the client in this dialog');
    case 'no-flow': return t('No sign-in is in progress — press the sign-in button again');
    case 'flow-not-done': return t('The sign-in has not finished yet — approve access on the sign-in page (or paste the address back) first');
    case 'flow-failed': return t('The sign-in failed — sign in again');
    case 'flow-client-mismatch': return t('That sign-in ran under another OAuth client — sign in again under the one chosen now');
    case 'flow-kind-mismatch': return t('That sign-in was for another account type — sign in again');
    case 'client-change-needs-reauth': return t('Switching the OAuth client is a re-authorization — use Re-authorize with the new client');
    case 'account-referenced': return t('This account is still referenced — release its assignments, reach grants and pending proposals first');
    case 'legacy-copy-failed': return t('This account\'s old client could not be moved onto the account — edit it and enter the client again');
    case 'custom-undecryptable': return t('This account\'s own client secret cannot be decrypted — edit the account and enter it again');
    case 'builtin': return t('The built-in source cannot be removed or duplicated');
    // 2.369.195: an account borrowing a storage mount's own OAuth client (the server copies it)
    case 'mount-gone': return t('That storage mount no longer exists — pick another client');
    case 'mount-no-client': return t('That storage mount holds no custom OAuth client of its own — pick another client');
    case 'mount-client-vendor': return t('That storage mount’s client belongs to another provider — pick another client');
    case 'mount-client-unsupported': return t('This account type cannot use a storage mount’s client — pick a preset or enter your own client');
    case 'mount-secret-undecryptable': return t('That storage mount’s client secret cannot be decrypted — edit the mount and enter it again');
    case 'no-mounts': return t('Storage mounts are not available on this instance — pick a preset or enter your own client');
    case 'ambiguous-client': return t('The request named two OAuth clients — pick one and try again');
    case 'agent-forbidden': return t('Only you can do this, from the Channels panel — an agent may not');
    case 'unknown-option': return raw ? t('The request was refused: {error}', { error: raw }) : t('The request was refused');
    case 'auth-expired': return t('The login expired — re-authorize the channel');
    case 'vault-locked': return t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)');   // lane vault-e2e-password-fix-r2: the sign-in is sealed, not expired
    case 'auth-failed': return raw ? t('The consent flow failed: {error}', { error: raw }) : t('The consent flow failed');
    case 'not-supported': return t('This channel does not support that');
    case 'send-not-available': return t('Sending is not available here: {why}', { why: chanCaps.sendWhyText(r.why || 'unknown', { t }) });
    // 2026-09-27: the drafting agent took it back while the card was open
    case 'bad-state': return r.state === 'withdrawn' ? t('The agent withdrew this proposal — there is nothing to decide') : t('This proposal can no longer be decided');
    // r6 verify F6 (2026-09-28): the card's `shown` digest no longer matches the proposal — nothing was sent
    case 'changed-since-shown': return t('This proposal changed since the card was drawn — nothing was sent; read it again, then decide');
    // B-82c2 the second follow (r1403 (3)): a press from a page opened before an update — the ONE act that ends it, named
    case 'page-outdated': return t('This page was opened before an update and does not show who this message notifies — nothing was sent; copy any edit you typed, reload this page, then decide');
    // B-82c2 round wke4s5jp9: the press found a mention decision the card had not shown — stored, nothing sent; the card shows it now
    case 'mentions-changed': return t('Who this message notifies changed — nothing was sent; the card shows it now: read it, then approve again');
    case 'not-yours': return t('Only the agent that proposed it can withdraw it');
    case 'not-withdrawable': return t('This proposal can no longer be withdrawn');
    case 'reconcile-not-available': return t('This channel cannot be checked by the machine');
    case 'authority-capped': return t('Direct send is not offered here');
    // the account / pattern grains answer the validator's closed code (hotfix 2026-09-26); a route that does not keeps the sentence
    case 'bad-assignment': { const w = assignmentRefusalText(r.why); if (w) return w; return raw ? t('The request was refused: {error}', { error: raw }) : t('The request was refused'); }
    case 'bad-filter': case 'bad-pattern': { const w = ruleRefusalText(r, code === 'bad-pattern' ? 'pattern' : 'filter', ruleLabel); if (w) return w; return raw ? t('The request was refused: {error}', { error: raw }) : t('The request was refused'); }
    // lane channel-threads (spec §9): a reply INTO a thread where the channel does not offer it
    case 'bad-proposal': if (r.why === 'inThread') return t('Replying in a thread is not offered here');
      // 2026-09-28: the placement's SHAPE (a reply names its message; a plain message names none)
      if (r.why === 'replyTo') return t('A reply must name the message it answers');
      if (r.why === 'placement') return t('A plain message answers no message — choose a quote or the thread, or leave the message out');
      return raw ? t('The request was refused: {error}', { error: raw }) : t('The request was refused');
    // 2026-09-28: a placement the channel does not offer (the PURE policy's words — the card and this toast agree)
    case 'placement-not-offered': return P.placementRefusalText(r, { t });
    case 'bad-policy': case 'bad-grant': case 'bad-request':
      // lane reaction-approve-shown: an Approve that carried no `shown` digest — what is missing, never «reload»
      if (r.why === 'shown-required') return t('This card did not send the digest of what it shows — nothing was approved');
      // Slack «send directly» (r11897 S3 (c)): the policy door's refusal on a conversation KNOWN shared, in the person's language
      if (r.why === 'audience-group') return t('a group direct message: its members are not read one by one — the replies an agent drafts here always wait for your approval, whatever its setting');   // r11934 F3
      if (r.why === 'audience-shared') return t('This conversation includes people outside your workspace: “send directly” is not offered here — every message waits for your approval');
      return raw ? t('The request was refused: {error}', { error: raw }) : t('The request was refused');
    // lane channel-threads (2026-09-28, spec §2.7 / §9): threads + reactions, every refusal in words
    case 'bad-emoji': return t('That emoji is not one this channel allows');
    case 'already-reacted': return t('You already reacted with that');
    case 'reaction-cap': return t('This message has reached its reaction limit');
    case 'not-reactable': return t('This message cannot be reacted to');
    case 'reaction-not-mine': return r.why === 'list-not-whole'   // B-0f7e: the list did not end: absence from it is no proof
      ? t('Only the first reactions of this message can be read, and yours is not among them: remove it in the app itself') : t('Only a reaction you added can be removed');
    case 'reactions-scope-not-granted': return chanCaps.reactWhyText('reactions-scope-not-granted', { t, scopes: Array.isArray(r.scopes) && r.scopes.length ? r.scopes : null });
    case 'react-not-available': return t('Reactions are not offered here ({why})', { why: chanCaps.reactWhyText(r.why || 'unknown', { t }) });
    case 'topic-forbidden': return t('This group does not allow replies in threads');
    // naive-user pass (2026-09-28): a thread pane / refresh on a DISABLED account showed the engine's English sentence
    // ("Lark / 飞书 is disabled") on a zh / ja page — the code had no words, the default fell through to the raw sentence
    case 'disabled': return t('This account is disabled — enable it to load or send here');   // B-7aef: its door is routeErrorDoor's «Enable this account»
    case 'thread-not-loaded': return chanCaps.threadWhyText('thread-not-loaded', { t });
    // quote-vs-topic (owner 2026-09-28): a quoted reply is a quote — it has no thread to open or load
    case 'not-a-thread': return t('That message is not in a thread — a quoted reply is shown in the conversation itself');
    case 'places-unread': return t('The saved messages of this conversation could not be read just now, so its threads cannot be told — try again in a moment');   // B-54e3
    case 'thread-floor': return t('This thread was loaded a moment ago — try again in {s} s', { s: Number(r.retryAfterSec) || 1 });
    case 'reactions-floor': return t('These reactions were checked a moment ago');
    case 'policy-off': return chanCaps.reactWhyText('policy-off', { t });
    case 'older-floor': return t('Loading older messages is paused for a moment');
    // row B-5ab4's chain follow (主开发 r6836 (2)(3)): a page this computer could not read is said — never an end that is not the end;
    // a full disk is this computer's, by name
    case 'page-unreadable': return t('Older messages could not be read just now — scroll up again to try once more');
    case 'mark-unreadable': return t('This conversation could not be marked as read — its saved messages could not be read just now');   // B-54e3
    case 'saved-messages-unread': return r.read ? t('The saved messages of this conversation could not be read just now — try again in a moment') : r.proposal && r.proposal.state === 'unknown' ? t('The saved messages of this conversation could not be read just now, so nothing was checked — whether this was sent is still unknown; try again in {s} s', { s: Number(r.retryAfterSec) || 5 }) : t('The saved messages of this conversation could not be read just now, so nothing was sent — try again in {s} s', { s: Number(r.retryAfterSec) || 5 });   // B-54e3
    case 'disk-full': return t('This computer\'s disk is full — no message was deleted; fetching waits until there is room');
    case 'older-not-saved': if (r.why === 'log-rewritten') return t('Older messages came from the platform, but this conversation\'s saved copy was rewritten here while they were being saved (cleared or tidied) — nothing was kept; try again');
      if (r.why === 'log-short') return t('Older messages came from the platform, but this conversation\'s saved copy could not be read whole just now — nothing was kept; try again');   // r7390 (2): a read that came back short, its own words   // r7092 (b): the abandoned prepend's why, said
      return t('Older messages came from the platform but could not be saved on this computer — nothing was kept; try again');   // B-574d (r5834 (4)): a refused write, named as a write
    // R4 (2026-09-27): access and notification — two operations, access first
    case 'bad-access': case 'bad-watcher': { const w = assignmentRefusalText(r.why); if (w) return w; return raw ? t('The request was refused: {error}', { error: raw }) : t('The request was refused'); }
    case 'duplicate-principal': return t('{who} is listed twice — one row per agent or group', { who: principalText(r.principal) });
    // mirror-193: a whole-list write whose base (the lists it was drawn from) the grain has moved past — nothing written
    case 'grain-changed': return t('The list changed since this dialog opened — open it again to see it as it is now; nothing was saved');
    case 'policy-changed': return t('The sending policy changed while this dialog was open (another window, or the other door) — here it is as it is now; nothing was saved');
    case 'watcher-needs-access': if (r.why === 'groups-reading') return t('Whether {who} has access here is not known yet: a Task Group it may be in is still being read, or its folder is on a storage that does not answer. Nothing was saved — save it again once that is read', { who: principalText(r.principal) });   // row B-96a4
      if (r.why === 'not-running') return t('{who} is not running, so whether a Task Group gives it access here is not known. Nothing was saved — save it again while it runs, or give it access of its own (Grant access…)', { who: principalText(r.principal) });   // row B-88d0
      return t('{who} has no access here — grant access first (Grant access…), then notify', { who: principalText(r.principal) });
    case 'grants-unread': return t('Who may use what could not be read: nothing was saved.');   // row B-88b4 (a code of its own: connecting an account answers `store_unreadable`, and says that the sign-in is kept)
    case 'too-many-rows': return t('At most {n} rows per list', { n: Number(r.max) || 16 });
    case 'compose-not-available': return t('This account cannot start a new conversation — reply inside an existing one');
    case 'no-such-filter': return t('That filter no longer exists');
    case 'filter-in-use': return t('That filter is still used by an assignment');
    case 'failed': return raw ? t('The channel refused the send: {error}', { error: raw }) : t('The channel refused the send');
    case 'unknown': return t('The send left but its answer was lost — check the conversation on the platform');
    case 'unavailable': return t('Integrations are not available on this instance');
    case 'unknown-integration': return t('No such integration');
    case 'invalid-values': return raw ? t('Refused: {error}', { error: raw }) : t('Refused: a value is not valid');
    case 'no-such-preset': return t('The cluster provides no preset by that name');
    case 'no-cluster-default': return t('There is no cluster default for this row');
    case 'not-wired': return t('Nothing can test this row yet — its consumer is not wired in');
    case 'no-test-runner': return t('This row declares a test but nothing runs it');
    case 'store-unreadable': return t('The integrations store could not be read — every write is refused until it can be');
    // r3: a channels store file that could not be read AND could not be set aside
    // r13248 (lane hub-loop-stalls, the r13225 follow): a refusal WHILE THE CHANNELS' INDEX IS READ after the start carries `reading` —
    // said as what it is (nothing is held, no For-you item exists, it lifts by itself), never the held file's sentence
    case 'store-blocked': return r.reading ? t('Not done — the channels are starting: the list of conversations is still being read. Do it again once it is read.') : t('Paused: a channels file could not be read — this change is refused, and nothing is fetched or sent, until it reads again (see For you)');
    case 'store-appeared': return t('Not saved: a channels file appeared since VibeSpace started (a storage that came late) — it is kept as it is; this change was not made (see For you)');   // B-f276 1b (its read r2 S2): the missing law's refusal   // B-f276: the hold's own words (a held family pauses the channels)
    // r3: a send that starts a turn — the echo, and the owner's pace when sign-in is off
    case 'wake-count-mismatch': return t('This send wakes an agent (a billed turn) but the request did not confirm it — reload the window and send again');
    case 'rate-floor': return t('Not sent: this agent was woken less than 30 s ago (sign-in is off, so your sends are paced) — send again in a moment');
    case 'key-unreadable': return t('The secret key file could not be read');
    // r4 (lane R2 verify): a fetch the vendor refused — the owner's Refresh press during a 429 — says the code and the retry instant (the card's own words), never a bare "failed" that invites the next press
    case 'rate-limited': case 'transport': case 'backoff': {
      const what = chanCaps.errorCodeText(code === 'backoff' ? (r.lastCode || 'vendor-error') : code, { t });
      const s = Number(r.retryAfterSec) || 0;
      return s ? t('{code} — retrying in {s} s', { code: what, s }) : t('{code} — retrying at the next pass', { code: what });
    }
    // r5 (lane R2 verify — the refresh request set): the owner's Refresh press refused by the account's minute, the per-conversation floor (the agent's, never the owner's — worded for completeness), the request set's cap, an account that changed while the press waited, the engine stopping
    case 'vendor-budget': return r.share ? t('Agent refreshes have used their share of this account\'s vendor budget for this minute — try again in {s} s', { s: Number(r.retryAfterSec) || 60 }) : t('This account\'s vendor budget for this minute is spent — try again in {s} s', { s: Number(r.retryAfterSec) || 60 });
    case 'refresh-floor': return t('This conversation was refreshed a moment ago — refresh again in {s} s', { s: Number(r.retryAfterSec) || 1 });
    case 'refresh-queue-full': return t('Too many refreshes of this account are waiting — try again in a moment');
    case 'account-changed': return t('The account changed while the refresh waited — refresh again');
    case 'stopped': return t('The server is restarting — refresh again in a moment');
    case 'cold-pending': return t('The older mail of this account is still being read — try again in {s} s', { s: Number(r.retryAfterSec) || 5 });   // B-f37d C3: an archived thread being opened
    case 'archive-unreadable': return t('The older mail of this account cannot be read now — try again in {s} s', { s: Number(r.retryAfterSec) || 5 });   // B-f37d C3
    case 'cold-not-ready': case 'archive-not-ready': return t('The older mail of this account is still being read — try again in {s} s', { s: Number(r.retryAfterSec) || 5 });   // B-f37d C3 (r8418 (i)): the person's door, worded here
    case 'cold-reader-ended': return t('The older mail of this account cannot be read now — try again in {s} s', { s: Number(r.retryAfterSec) || 5 });
    case 'archive-over-ceiling': return t('Too much older mail is held in memory now — this account\'s older mail is not read');
    case 'cold-gone': return t('This account is being removed');
    case 'cold-held': return t('This account\'s older mail is held and not read');
    case 'cold-adoptable': return t('This account\'s older mail waits until older mail is switched on for it');
    case 'cold-lost': return t('Part of this account\'s older mail could not be found');
    case 'cold-torn': return t('Part of this account\'s older mail could not be read');
    case 'cold-listing-owed': return t('This account\'s older mail is being listed again');
    case 'row-not-landed': return t('This conversation is not on disk yet; nothing was sent or changed');   // r8434 (iii): a row a background road bore — never «this older thread»
    case 'cold-not-landed': return t('This older thread could not be opened now; nothing was sent or changed');
    default: return fallback || raw || t('Request failed');
  }
}

// ── R4 (2026-09-27): ACCESS and NOTIFICATION in words — the card line
// "访问: A (可发), 组·工作 (起草) · 通知: A 每批唤醒", the dialogs' rows, the toasts.
/** A principal as a row names it: an agent by its name, a Task Group as
 *  "Group · <title>". */
export function principalText(p) {
  if (!p) return '';
  if (p.kind === 'everyone') return t('All agents');   // lane everyone-principal: every conversation, now and later
  const name = p.name || p.id || '';
  return p.kind === 'group' ? t('Group · {name}', { name }) : String(name);
}
/** Whom a notification names, with the one clause a person needs beside it: it gets nothing now, however it is told (row B-ea06: the hub's word, `viaGone`). ONE form, wherever
 *  such a name is drawn: a conversation's row, its window's chip, an account's card, the dialog's «Also notified here…». The dialog's own row says why. */
export function notifiedName(w) {
  const name = principalText(w && w.principal);
  return w && w.viaGone === true ? t('{name} (gets nothing now)', { name }) : name;
}
/** …and how each of these is told, in one line (how one is told that gets nothing now is left out: 主开发 r17513) */
export const notifiedListText = (watchers) => watchers.map((w) => (w && w.viaGone === true ? notifiedName(w) : `${notifiedName(w)} ${watcherHowText(w)}`)).join(', ');
/** An access row's authority in words. */
export function accessAuthorityText(a) {
  return a === 'send' ? t('may send') : t('drafts');
}
/** How a watcher is notified, in words. */
export function watcherHowText(w) {
  if (!w) return '';
  // lane channel-agent-watch W5: a next-turn row is told on its next turn (free) — never a wake
  const how = w.delivery === 'next-turn' ? t('on its next turn (free)') : w.notify === 'digest' ? t('digest every {m} min', { m: w.digestMinutes }) : t('wake per batch');
  return w.mode === 'filtered' ? `${how} ${t('on a filter')}` : how;
}
/** The name a mention-only filter waits for (`{rules:[{kind:'mention', value}]}` — the Notify dialog's "Only
 *  when … is mentioned"), else null. */
export function mentionOnlyName(filter) {
  const rules = filter && Array.isArray(filter.rules) ? filter.rules : [];
  // EVERY leading @ (verify round 3): the validator strips one, so `@@x` typed was stored as `@x` and an unchanged
  // save then wrote `x` — a filter that matched nothing began to wake on every @x. The validator strips them all now
  // (`validateRule`); the same rule here keeps a stored value on its round trip
  return rules.length === 1 && rules[0] && rules[0].kind === 'mention' && String(rules[0].value || '').trim() ? String(rules[0].value).trim().replace(/^@+/, '') : null;
}
/**
 * THE NOTIFY DIALOG'S ANSWERS ⇄ THE WATCHER, ONE TO ONE (verify round 2, 2026-09-27). PURE — the dialog
 * (channel-filter-editor.js `watcherRow`) opens on `notifyAnswers(stored)` and saves `watcherOfAnswers(answers)`,
 * and test-channel-filter ⑫ walks the whole watcher space through both: every stored watcher comes back as
 * itself, so nothing the wire can hold is out of the dialog's reach.
 *
 *   ② what: 'all' | 'rule' | 'mention' (+ `mention`, the name)      ↔ mode + filter
 *   ③ how:  'now' | 'digest' (+ `digestMinutes`)                    ↔ notify + digestMinutes
 *      cap: the daily cap — ITS OWN ANSWER, never a third `how`      ↔ dailyWakeCap
 *
 * The cap bounds a digest exactly as it bounds a wake (the engine reads `dailyWakeCap` for both). Drawn as a
 * third exclusive answer beside "right away" and "a digest" it could not be set on a digest at all — the owner's
 * own saved notification (a digest every 1440 minutes, at most 1000 a day) opened with its cap in a disabled field.
 */
export function notifyAnswers(w) {
  const filtered = !!(w && w.mode === 'filtered');
  const mention = filtered ? mentionOnlyName(w.filter) : null;
  const num = (v, dflt) => (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : dflt);
  return {
    what: !filtered ? 'all' : mention ? 'mention' : 'rule',
    mention: mention || '',
    how: w && w.notify === 'digest' ? 'digest' : 'now',
    digestMinutes: num(w && w.digestMinutes, F.DEFAULT_DIGEST_MINUTES),
    cap: num(w && w.dailyWakeCap, F.DEFAULT_DAILY_WAKE_CAP),
  };
}
/** The watcher (the wire's shape) the answers say. `principal` = who; `ruleFilter` = the rule editor's filter
 *  (used when `what` is 'rule'); `stored` = the watcher the dialog opened on (what no question asks — the digest
 *  window of a wake, `receiptWake` — rides through as stored). */
export function watcherOfAnswers(a, { principal = null, ruleFilter = null, stored = null } = {}) {
  const x = a || {};
  const filter = x.what === 'rule' ? (ruleFilter || { match: 'any', rules: [] })
    : x.what === 'mention' ? { match: 'any', rules: [{ kind: 'mention', value: String(x.mention || '').trim().replace(/^@+/, '') }] }
      : null;
  const digest = x.how === 'digest';
  const num = (v, dflt) => (v !== undefined && v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : dflt);
  // WHAT NO QUESTION ASKS RIDES THROUGH FOR THE SAME PRINCIPAL ONLY (verify round 3): a row re-pointed from A to B
  // carried A's `receiptWake: true` (an older UI's flag no control shows) onto B — billed receipt wakes B never
  // opted into. A wake's stored digest window is the same kind of baggage.
  const same = samePrincipal(principal, stored && stored.principal);
  return {
    principal,
    mode: filter ? 'filtered' : 'all',
    notify: digest ? 'digest' : 'wake',
    digestMinutes: digest ? num(x.digestMinutes, F.DEFAULT_DIGEST_MINUTES) : num(same ? stored.digestMinutes : undefined, F.DEFAULT_DIGEST_MINUTES),
    dailyWakeCap: num(x.cap, F.DEFAULT_DAILY_WAKE_CAP),
    receiptWake: !!(same && stored.receiptWake),
    ...(filter ? { filter } : {}),
  };
}
/** The same principal = the same kind and id (a name is a label). */
export function samePrincipal(a, b) {
  return !!(a && b && a.kind === b.kind && String(a.id || '') !== '' && String(a.id || '') === String(b.id || ''));
}
/**
 * THE NOTIFY DIALOG'S PREVIEW (channel-polish, 2026-09-27 — the owner: "那个通知配置项目本身就有点
 * confusing"): ONE sentence that says back what a notification will do, rebuilt on every change —
 * "工作 will be woken right away for every message in this account, at most 20 times a day." PURE over
 * the watcher's own fields (the wire's shape) + `scope` (conversation | account | pattern); `tr` injected
 * so a suite words it in every language from one process.
 */
export function notifySentence(w, tr = t, { scope = 'conversation' } = {}) {
  if (!w || !w.principal || !(w.principal.id || w.principal.name)) return tr('Pick who gets woken.');
  const all = w.principal.kind === 'everyone';
  const who = all ? tr('All agents') : (w.principal.name || w.principal.id);
  const mention = w.mode === 'filtered' ? mentionOnlyName(w.filter) : null;
  const what = w.mode !== 'filtered' ? tr('every message') : mention ? tr('the messages mentioning {name}', { name: mention }) : tr('the messages matching its rule');
  const where = scope === 'account' ? tr('in this account') : scope === 'pattern' ? tr('in the conversations matching the rule') : tr('in this conversation');
  // THE CAP THE ENGINE READS (verify round 3): a digest stored with cap 0 by an older build is read as 1 by
  // `F.digestCap` (it delivers once per window) — the preview said "will not be woken" while it billed
  const cap = F.digestCap(w);
  if (cap <= 0) return tr('{who} will not be woken here — at most 0 times a day.', { who });
  // ALL AGENTS (lane everyone-principal): a FAN-OUT — every running conversation, a billed turn for each, the cap
  // counted per conversation (the engine's ledger per conversation) — said in the sentence, never folded into one
  if (w.notify === 'digest') {
    const line = all
      ? tr('Every running conversation will get one digest every {n} minutes of {what} {where} — a billed turn for each, at most {cap} times a day each.', { n: Number(w.digestMinutes) || F.DEFAULT_DIGEST_MINUTES, what, where, cap })
      : tr('{who} will get one digest every {n} minutes of {what} {where}, woken at most {cap} times a day.', { who, n: Number(w.digestMinutes) || F.DEFAULT_DIGEST_MINUTES, what, where, cap });
    return Number(w.dailyWakeCap) === 0 ? line + ' ' + tr('(A digest cannot be capped at 0 — it is read as 1. Set at least 1 to save.)') : line;
  }
  if (all) return tr('Every running conversation will be woken right away for {what} {where} — a billed turn for each, at most {cap} times a day each.', { what, where, cap });
  return tr('{who} will be woken right away for {what} {where}, at most {cap} times a day.', { who, what, where, cap });
}
/** The two facts of a grain (or of a conversation, each principal once) on
 *  ONE line: "Access: A (may send), Group · 工作 (drafts) · Notify: A wake per
 *  batch" — "Notify: nobody" when access stands alone. */
export function grainSummaryText({ access: access0 = [], watchers: watchers0 = [] } = {}) {
  // ALL AGENTS first (lane everyone-principal — the cards show the All chip first)
  const allFirst = (list) => [...list.filter((x) => x && x.principal && x.principal.kind === 'everyone'), ...list.filter((x) => !(x && x.principal && x.principal.kind === 'everyone'))];
  const access = allFirst(access0), watchers = allFirst(watchers0);
  const acc = access.map((a) => t('{name} ({authority})', { name: principalText(a.principal), authority: accessAuthorityText(a.authority) })).join(', ');
  const parts = [];
  if (access.length) parts.push(t('Access: {list}', { list: acc }));
  parts.push(watchers.length ? t('Notify: {list}', { list: notifiedListText(watchers) }) : t('Notify: nobody'));
  return parts.join(' · ');
}
/** A number the dialog held to its bound, said where it was typed. */
export function clampNoteText(n, which = 'max') {
  return which === 'min' ? t('kept at the minimum, {n}', { n }) : t('kept at the maximum, {n}', { n });
}

/** A principal's kind (agent session / Task Group) in words. */
export function principalKindText(kind) {
  return kind === 'group' ? t('group') : kind === 'agent' ? t('agent') : kind === 'everyone' ? t('all agents') : String(kind || '');
}

/** A sending policy mode in words (never the raw enum). Contexted: `review`
 *  is also the code-review status elsewhere in the product (§16 tc rule). */
export function policyModeText(mode) {
  return mode === 'direct' ? tc('policy', 'direct') : mode === 'review' ? tc('policy', 'review') : String(mode || '');
}

/** A Task Group row's display name: the store's `title` (the field it has),
 *  never `name` (the field it does not — the id showed instead, a1 §2.4 A5). */
export function groupTitle(g) {
  return (g && (g.title || g.name)) || (g && g.id) || '';
}

// ── AGENT GROUPS (design §22, g3): the words for the groups routes' codes,
// the four notify modes and the wake echo. The engine's `error` sentence is
// the agent CLI's contract (vibespace-msg prints it); the panel words the CODE.

/** The toast body for a failed `/api/channel-groups*` request. */
export function groupErrorText(r) {
  if (!r) return t('Could not reach the server');
  switch (String(r.code || '')) {
    case 'not-found': return t('No such group');
    case 'unreachable': return t('That agent session is not live (or no longer reachable)');
    case 'ambiguous': return t('Several sessions share that name — pick one by its conversation id');
    case 'too-few-members': return t('A group needs at least two agents');
    case 'too-many-members': return t('A group holds at most 32 members');
    case 'bad-name': return t('A group needs a name (1–80 characters)');
    case 'bad-member': return t('That is not an agent conversation');
    case 'not-member': return t('That agent is not a member of this group');
    case 'not-allowed': return t('Only the group\'s creator or you can do that');
    case 'held': return t('It is on hold: what goes to everybody does not end that');   // r19835 (src/server/team-said.js write)
    case 'archived': return t('This group is archived — its log is kept, nothing new can be posted');
    case 'pair-group': return t('A direct conversation takes no third member — create a group instead');
    case 'bad-notify': return t('Unknown notification mode');
    case 'self': return t('An agent cannot do that to itself');
    case 'unavailable': return t('Agent groups are not available on this instance');
    case 'store-blocked': return t('A channels store file could not be read — it is held, nothing was set aside or written over; changes are refused until it reads again (see For you)');   // B-f276 1c (r1143 (5)): held, never set aside
    case 'store-appeared': return t('A channels store file appeared since VibeSpace started — it is kept as it is; this change was not made (see For you)');   // B-f276 1b (its read r2 S2)
    // r3: a 409 that carries the fresh view has already repainted the preview
    case 'wake-count-mismatch': return r.group ? t('The group changed since the preview (a member was renamed, joined, left or changed its notify mode) — the preview is updated; review it and send again.') : t('The group changed since the preview — this would wake {n} agent(s) now. Review and send again.', { n: Number(r.wakes) || 0 });
    // B-ff04: an @ is resolved to a member when it is SENT — one that names nobody (or two) is refused before anything is written
    case 'unknown-mention': return t('"@{token}" is not a member of this group — pick one from the @ list (a literal @word goes in backticks)', { token: String(r.token || '') });
    case 'ambiguous-mention': return t('"@{token}" names several members — pick the one you mean from the @ list', { token: String(r.token || '') });
    case 'bad-request': return r.error ? t('The request was refused: {error}', { error: String(r.error) }) : t('The request was refused');
    default: return (r.error && String(r.error)) || t('Request failed');
  }
}

/** What a line says of whoever it calls and its team holds, before it is sent (channel-groups-view.js holdsPreview), or '' */
export function holdsText({ past = [], ends = [] } = {}) {
  const names = (l) => l.join(t(', ')); return [ends.length ? t('Ends the hold of {names}', { names: names(ends) }) : '', past.length ? t('On hold, so they read it with their next turn: {names}', { names: names(past) }) : ''].filter(Boolean).join(' · ');
}
/** A member's notify mode in words (the dropdown's options). */
export function notifyModeText(mode) {
  switch (mode) {
    case 'next-turn': return t('Next turn — a report, never woken');
    case 'mention': return t('Only when @mentioned — wakes (billed); nothing else is queued');
    case 'always': return t('Every message — wakes (billed)');
    case 'mute': return t('Mute — nothing');
    default: return String(mode || '');
  }
}

/** The echo every group verb answers with: how many agents were WOKEN (each a
 *  billed turn — said at 0 too), how many wakes the spend guard refused (not
 *  billed; the message rides their next report), how many read it next turn. */
export function wakeEchoText(r) {
  const w = wakeCount(r);
  const parts = [];
  if (w.woke || (!w.into && !w.queued && !w.riding && !w.starting)) parts.push(w.woke ? t('woke {n} agent(s) = {n} billed turn(s)', { n: w.woke }) : t('woke nobody — no billed turn'));
  // lane queued-is-not-woke: a hand-in to a running turn is billed; a queued one waits, its unit reserved — never «no billed turn»
  if (w.into) parts.push(t('{n} handed into a running turn = {n} billed turn(s)', { n: w.into }));
  if (w.queued) parts.push(t('{n} waiting behind a running turn — billed when a turn carries it', { n: w.queued }));
  if (w.riding) parts.push(t('{n} on its way already with another message — no turn started for it', { n: w.riding }));
  if (w.starting) parts.push(t('{n} being started — the message goes to them as soon as they run', { n: w.starting }));   // row B-5418
  if (w.refused) parts.push(t('{n} wake(s) not sent (not billed — they get it next turn)', { n: w.refused }));
  if (w.lost) parts.push(t('{n} wake(s) not sent (not billed — the message does not reach them)', { n: w.lost }));
  if (w.paced) parts.push(t('{n} wake(s) held by the wake pace — sent when the window ends', { n: w.paced }));
  if (w.asked) parts.push(t('{n} wake(s) kept — sent once VibeSpace knows which conversation runs in that terminal now', { n: w.asked }));
  if (w.account) parts.push(t('{n} wake(s) kept — sent once a turn nobody typed can start on the agent\'s account', { n: w.account }));
  if (w.late) parts.push(t('{n} wake(s) held — sent once the group\'s messages can be read', { n: w.late }));
  if (w.onHold) parts.push(t('{n} on hold, passed over: they read it with their next turn', { n: w.onHold }));   // a word to all does not end a hold (src/server/groups-engine.js passesHeld)
  if (w.later) parts.push(t('{n} will read it on their next turn', { n: w.later }));
  return parts.join(' · ');
}

// ── lane group-pending (2026-10-01): WHERE A MESSAGE STANDS WITH ITS RECIPIENTS, in words ──
// The owner: a message to a next-turn member was drawn exactly like a delivered one. The STATE comes from the ONE
// rule (PURE channel-groups `deliveryOf`: waiting | handed | muted | left per recipient); these two word it under
// the message. `t` injected like the tag words, so a suite words every language from one process.

/** The hand-over clock as the message head draws its time: the device's local HH:MM (24 h — channel-window's `stamp`). */
const hhmmLocal = (ms) => { const d = new Date(Number(ms) || 0); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** One recipient's sentence (the pair line, and each line of a group line's title). A handed row with its hand-over
 *  clock (`at` = the engine's `reportedAt`) says WHEN; a legacy row without one says "Read by beta" alone. */
export function deliveryRowText(row, { t = tDevice, time = hhmmLocal } = {}) {
  if (!row) return '';
  const name = String(row.name || '');
  switch (row.state) {
    // lane pair-group-fate: a stopped addressee still waits (a resume delivers it); an ended one is said, never "waiting"
    case 'waiting': if (row.start) return row.start.state === 'starting' ? t('Starting {name}…', { name }) : noticeWords({ i18n: row.start.say, text: '' }, t);   // row B-5418: what the person wrote starts it, or did not (src/server/room-starts.js)
      return row.stopped ? t('{name} is stopped — delivered when it resumes', { name }) : t('Waiting for {name}\'s next turn', { name });
    // lane queued-is-not-woke (law 1): its wake waits in the addressee's queue behind a RUNNING turn — never «read» before a turn carries it
    case 'queued': return Number.isFinite(row.since) ? t('Waiting for {name}\'s current turn (running since {time})', { name, time: time(row.since) }) : t('Waiting for {name}\'s current turn', { name });
    case 'undeliverable': return row.why === 'dropped' && row.maybe ? t('Not known whether {name} read it: it was lost sight of on the way. It is not sent again by itself', { name }) : row.why === 'dropped' ? t('Not delivered — the copy for {name} was dropped before a turn read it; send it again', { name }) : row.why === 'gone' ? t('Not delivered — {name}\'s conversation is gone', { name }) : Number.isFinite(row.at) ? t('Not delivered — {name}\'s conversation was archived {when}', { name, when: dateOf(row.at, { words: true }) }) : t('Not delivered — {name}\'s conversation was archived', { name });
    case 'handed': if (row.answer) return row.answer === 'aside' ? t('{name} answered it in its own chat', { name }) : row.answer === 'terminal' ? t('{name} read it, and ran in a terminal then: what it said last stays there', { name }) : row.answer === 'stopped' ? t('{name} read it, and was stopped before it answered', { name }) : row.answer === 'failed' ? t('{name} read it, and its turn failed before it answered', { name }) : t('{name} read it, and ended its turn without a word on it', { name });   // row B-5418: a member of a team owes the person an answer (src/room-owed.js)
      return Number.isFinite(row.at) ? t('Read by {name} · {time}', { name, time: time(row.at) }) : t('Read by {name}', { name });
    case 'muted': return t('{name} is muted and will not read it', { name });
    case 'left': return t('{name} left', { name });
    // B-0ec4: its sender took this recipient's copy back; `maybe` = its program ended first, so whether it read it is not known
    case 'taken-back': return row.maybe ? t('Taken back by {by} · {time} — {name} may have read it', { by: String(row.by || ''), name, time: time(row.at) }) : t('Taken back by {by} before {name} read it · {time}', { by: String(row.by || ''), name, time: time(row.at) });
    default: return '';
  }
}
/** The line under a message: `{text, tone, title}` or null when nobody is a recipient. ONE recipient ⇒ its
 *  sentence; several ⇒ the counts ("1 waiting · 1 read"), every sentence in the title. `tone`: `waiting` while
 *  anyone still waits (a hollow dot), `handed` when it reached everyone it could (a filled dot), `none` when only
 *  muted / departed / taken-back copies are left (nobody will read it). */
/** B-eba8: an awaited message's own clause on its line (PURE awaitState's words) — '' when it awaits nothing. */
export function awaitLineText(st, { t = tDevice, time = hhmmLocal } = {}) {
  if (!st || !st.state) return '';
  switch (st.state) {
    case 'awaiting': return t('Awaiting a reply (it wakes the sender once)');
    case 'woke': return t('The reply woke the sender · {time}', { time: time(st.at) });
    case 'held':
      if (st.paced) return t('Reply held by the wake pace — sent when the window ends');
      if (st.asked) return t('Reply kept — sent once VibeSpace knows which conversation runs in the sender\'s terminal now');
      if (st.account) return t('Reply kept — sent once a turn nobody typed can start on the sender\'s account');
      if (st.late) return t('Reply held — sent once the group\'s messages can be read');
      if (st.fell === 'paced-out') return t('Reply waiting — the wake could not land within its hour');
      if (st.fell === 'mode-changed') return t('Reply waiting — the sender\'s notify mode no longer asks for a wake');
      if (st.fell === 'left') return t('Reply will not reach the sender — it left the group');
      if (st.fell === 'may-have-landed') return t('Reply waiting — the wake may have reached the sender');
      if (st.fell === 'not-running') return t('Reply waiting — the sender\'s conversation was not running');
      if (st.fell === 'not-reachable') return t('Reply waiting — the wake did not reach the sender');
      if (st.fell === 'no-mid-session') return t('Reply waiting — the sender is running, but takes no message mid-session');
      if (st.fell === 'terminal') return t('Reply waiting — the sender is running in a terminal, where it takes no message mid-session');
      if (st.fell === 'predates') return t('Reply waiting — the sender\'s process predates live messages; a restart of the session reaches it at once');
      if (st.fell === 'moving') return t('Reply waiting — the sender is being moved to another account; it receives it once it runs there');   // r11718 U2 (L1)
      if (st.fell === 'log-unread') return t('Reply waiting — the group\'s messages could not be read');
      if (st.fell === 'archived') return t('Reply waiting — the group was archived meanwhile');
      if (st.fell === 'spend-cap') return t('Reply waiting — the spend ceiling refused the wake');
      return t('Reply waiting — the sender\'s wake cap reached');
    case 'expired': return t('Await expired');
    default: return '';
  }
}
export function deliveryLineText(rows, { t = tDevice, tc = tcDevice, time = hhmmLocal } = {}) {
  const list = Array.isArray(rows) ? rows.filter((r) => r && DELIVERY_STATES.includes(r.state)) : [];
  if (!list.length) return null;
  const has = (state) => list.some((r) => r.state === state);
  const tone = has('waiting') || has('queued') || list.some((r) => r.answer && r.answer !== 'aside') ? 'waiting' : has('handed') ? 'handed' : 'none';
  if (list.length === 1) { const s = deliveryRowText(list[0], { t, time }); return { text: s, tone, title: s }; }
  // the counts are contextual keys (`delivery::…`): "{n} waiting" is also the stash strip's "{n} 条在等" — same
  // spelling, another meaning (§16: tc, never a re-add)
  // (row B-5418: whoever is started by the message, or owes an answer to it, is said by name, two at most; the counts are the others')
  const named = list.filter((r) => r.start || r.answer).slice(0, 2), n = (state) => list.filter((r) => r.state === state && !named.includes(r)).length, parts = named.map((r) => deliveryRowText(r, { t, time }));
  if (n('waiting')) parts.push(tc('delivery', '{n} waiting', { n: n('waiting') }));
  if (n('queued')) parts.push(tc('delivery', '{n} waiting for a current turn', { n: n('queued') }));
  if (n('handed')) parts.push(tc('delivery', '{n} read', { n: n('handed') }));
  if (n('muted')) parts.push(tc('delivery', '{n} muted', { n: n('muted') }));
  if (n('left')) parts.push(tc('delivery', '{n} left', { n: n('left') }));
  if (n('undeliverable')) parts.push(tc('delivery', '{n} not delivered', { n: n('undeliverable') }));
  if (n('taken-back')) parts.push(tc('delivery', '{n} taken back', { n: n('taken-back') }));   // B-0ec4
  return { text: parts.join(' · '), tone, title: list.map((r) => deliveryRowText(r, { t, time })).join('\n') };
}

// ── R3 (2026-09-26, design §23): THE FIRST SCREEN'S TAG and A PICTURE'S REFUSAL ──

/** The placeholder the agent's name travels through `t()` in (a template may
 *  put the name first or last — zh "{agent} 读过", en "→ {agent}"). */
const WHO = '\u0001';
function around(text, who) {
  const i = text.indexOf(WHO);
  return i < 0 ? { before: text, who: '', after: '' } : { before: text.slice(0, i), who: String(who || ''), after: text.slice(i + WHO.length) };
}

/** An instant's age in the TAG's compact words (the tag's width budget lives in
 *  its words — test-channels-e2e ⑰): just now / Nm ago / Nh ago. */
/** A wake's `why` in the device's language (owner decision A, 2026-09-28): the place rules' three contract strings
 *  (src/channel-filter.js PLACE_WHYS — "quoted your message" = a quote of one of your messages, the condition that
 *  still wakes now that a quote chain is never a thread); any other rule's `why` carries its own value and is shown
 *  as the rule wrote it. */
export function wakeWhyText(why) {
  switch (String(why || '')) {
    case 'quoted your message': return t('quoted your message');
    case 'a reply to a message of yours': return t('a reply to a message of yours');
    case 'in a thread you are in': return t('in a thread you are in');
    case 'where this message stands (in the chat or in a thread) could not be read': return t('where this message stands (in the chat or in a thread) could not be read');   // B-54e3: F.WHY_UNPLACED
    // lane reply-to-sent: the rule's three shapes (src/channel-filter.js SENT_WHYS — {when} / {subject} filled by the matcher)
    case 'a reply to a message this agent sent': return t('a reply to a message this agent sent');
    default: {
      const s = String(why || '');
      let m = /^quotes your message of (.+)$/.exec(s);
      if (m) return t('quotes your message of {when}', { when: m[1] });
      m = /^replies in the thread of your message of (.+)$/.exec(s);
      if (m) return t('replies in the thread of your message of {when}', { when: m[1] });
      m = /^in the thread of your mail "(.*)"$/.exec(s);
      if (m) return t('in the thread of your mail "{subject}"', { subject: m[1] });
      m = /^judged an answer to your message of (.+); the user also wrote in between$/.exec(s);   // lane reply-infer-owner-between: F.INFER_WHY_BETWEEN (BEFORE the plain one — its (.+) would swallow the tail)
      if (m) return t('judged an answer to your message of {when}; the user also wrote in between', { when: m[1] });
      m = /^judged an answer to your message of (.+)$/.exec(s);   // lane dm-reply-infers: the judged road (F.INFER_WHY)
      if (m) return t('judged an answer to your message of {when}', { when: m[1] });
      return s;
    }
  }
}
export function agoText(at, now = Date.now(), opts = {}) { return agoWords(at, now, opts); }
function agoWords(at, now = Date.now(), { t = tDevice } = {}) {
  const s = Math.max(0, Math.round((now - Number(at || 0)) / 1000));
  if (s < 60) return t('just now');
  if (s < 3600) return t('{m}m ago', { m: Math.floor(s / 60) });
  return t('{h}h ago', { h: Math.floor(s / 3600) });
}

/**
 * THE ONE TAG a first-screen row wears (`statusTag`'s structure, src/lib/
 * channel-focus.js) in the device's words: `{before, who, after, tone, icon,
 * title}`. `who` is the agent's name — a DATA part (drawn in its own
 * `.chan-tag-who` span, the part that yields when the tag is tight) — and
 * the words around it are chrome. `tone`: `attn` = it needs YOU (accent
 * outline), `warn` = something did not get through (amber), `neutral` = a fact.
 */
export function statusTagParts(tag, { now = Date.now(), t = tDevice } = {}) {
  if (!tag) return null;
  // never a raw id (r-verify): a principal / a reader that arrived without a display name is worded by its kind
  const who = tag.kind === 'everyone' ? t('All agents') : tag.name || (tag.kind === 'group' ? t('a Task Group') : t('an agent'));
  const agoText = (at) => agoWords(at, now, { t });
  switch (tag.code) {
    case 'awaiting': return { ...around(t('{n} to approve', { n: tag.n || 1 }), ''), tone: 'attn', icon: 'check', title: t('An agent\'s draft here waits for your approval — open the conversation to approve, edit or reject it') };
    case 'unknown': return { ...around(t('send unknown'), ''), tone: 'warn', icon: 'alert', title: t('A send from here lost its answer — open the conversation to check whether it landed') };
    case 'assigned': {
      const grain = tag.grain === 'account' ? t('Handed to {agent} with the whole account', { agent: who }) : tag.grain === 'pattern' ? t('Handed to {agent} by a rule that matches it', { agent: who }) : t('Handed to {agent}', { agent: who });
      return { ...around(t('→ {agent}', { agent: WHO }), who), tone: tag.held ? 'warn' : 'neutral', icon: tag.held ? 'alert' : null, title: tag.held ? `${grain} · ${t('last wake held')}` : grain };
    }
    case 'read': return { ...around(t('{agent} read {ago}', { agent: WHO, ago: agoText(tag.at) }), who), tone: 'neutral', icon: null, title: tag.part ? t('{agent} was given messages of this conversation {ago}', { agent: who, ago: agoText(tag.at) }) : t('{agent} read this conversation {ago}', { agent: who, ago: agoText(tag.at) }) };   // B-574d's read mark: a search hit, a thread, an attachment, a watch
    case 'new-since-read': return { ...around(t('New since {agent}', { agent: WHO }), who), tone: 'attn', icon: null, title: t('New messages arrived after {agent} read this conversation ({ago})', { agent: who, ago: agoText(tag.at) }) };
    case 'held': return { ...around(t('last wake held'), ''), tone: 'warn', icon: 'alert', title: t('A wake for this conversation is held — its messages wait for the agent\'s next turn') };
    // lane lark-search-poll (owner decision 1): a single chat with unread messages — "单聊 · N 条新消息" (the tag's WIDTH
    // BUDGET lives in its words — test-channels-e2e ⑰: en "DM · N new", ja "個別 · 新着 N 件")
    case 'at-you': return { ...around(t('@ me · {n}', { n: tag.n || 1 }), ''), tone: 'attn', icon: null, title: t('Somebody named you with @ here — {n} unread in the last 24 hours', { n: tag.n || 1 }) };
    case 'direct': return { ...around(t('DM · {n} new', { n: tag.n || 1 }), ''), tone: 'attn', icon: null, title: t('Somebody wrote to you in a single chat — {n} unread', { n: tag.n || 1 }) };
    case 'replied': return { ...around(t('replied {ago}', { ago: agoText(tag.at) }), ''), tone: 'neutral', icon: null, title: t('You wrote in this conversation {ago}', { ago: agoText(tag.at) }) };
    // lane decision-attention (D2): the LLM plugin judged that this row needs the owner — "needs you · 0.82 · asks you,
    // deadline or money": the probability and the clauses OUR rubric names (judgeClauseWord), never a word of the vendor's
    case 'judged': {
      const why = (Array.isArray(tag.clauses) ? tag.clauses : []).map((c) => judgeClauseWord(c, { t })).filter(Boolean);
      const p = typeof tag.p === 'number' && Number.isFinite(tag.p) ? tag.p.toFixed(2) : '';
      const head = tag.source === 'you' ? t('needs you ✓') : !p ? t('needs you') : t('needs you · {p}', { p });   // ✓ = the person said so (the tag's width budget: test-channels-e2e ⑰)
      return { ...around([head, why.slice(0, 2).join(t(', '))].filter(Boolean).join(' · '), ''), tone: 'attn', icon: null,
        title: tag.source === 'you' || !p ? t('You marked this conversation as needing you') : t('The LLM plugin judged that this needs you now (p = {p}): {why}', { p, why: why.length ? why.join(t(', ')) : t('no single reason stood out') }) };
    }
    default: return null;
  }
}

/** lane decision-attention: a rubric clause (src/decision-model.js RUBRIC v1) in the device's words — '' for a name the
 *  rubric never wrote (nothing a vendor says reaches the UI). */
export function judgeClauseWord(name, { t = tDevice } = {}) {
  switch (name) {
    case 'to_me': return t('said to you');
    case 'asks_me': return t('asks you');
    case 'decision': return t('wants your decision');
    case 'deadline_money': return t('deadline or money');
    case 'waiting': return t('someone is waiting');
    case 'escalation': return t('escalation or incident');
    case 'matters': return t('what you care about');
    default: return '';
  }
}

/** The first screen's two switch labels (the header). */
export function viewSwitchText({ focus = 0, all = 0 } = {}, { t = tDevice } = {}) {
  return { focus: t('{n} need attention', { n: focus }), all: t('All {n}', { n: all }) };
}

/** A picture's refusal as the CHIP's one word (R3 §23): why the thumbnail is
 *  a chip. The whole sentence (`routeErrorText`) rides the chip's title. */
export function attachmentReasonText(code, { t = tDevice } = {}) {
  switch (String(code || '')) {
    case 'vendor-budget': return t('budget spent');
    case 'backoff': case 'rate-limited': return t('rate limited');
    case 'not-supported': return t('not cached');
    case 'disabled': return t('account disabled');
    case 'no-preview': return t('no preview');
    case 'unreachable': return t('server unreachable');
    case 'recalled': return t('recalled by the sender');   // B-fbac
    case 'saved-messages-unread': return t('its message could not be read just now');   // B-54e3
    default: return chanCaps.errorCodeText(code || 'vendor-error', { t });
  }
}

/** A group's SYSTEM record in the reader's words (create / invite / leave / kick / rename / archive) — `by` / `member` are the
 *  names the caller resolved; null for a kind this table does not word (the caller shows the record's own text). The group
 *  window and the Channels panel's preview both read it (lane ui-language). */
/** A group row's last line as the Channels list draws it: a SYSTEM line (its structure rides as `lastRaw` — groups-engine, copied
 *  onto the row by channel-groups-view groupListRows) in the reader's words; a message as written. PURE over the row. */
export function groupLastLine(r) {
  const raw = r && r.lastRaw, name = (which) => (raw.you === which ? t('You') : raw[which]);   // (`you`, row B-5418: the person, as the group's own window has it)
  return (raw && groupSysWords(raw, name('by'), name('member'))) || (r && r.lastText) || '';
}
export function groupSysWords(raw, by, member) {
  raw = raw || {};
  switch (raw.kind) {
    case 'create': return t('{by} created the group', { by });
    case 'invite': return t('{by} added {member}', { by, member });
    case 'leave': return raw.archived ? t('{member} left — the group is archived', { member }) : t('{member} left', { member });
    case 'kick': return raw.archived ? t('{by} removed {member} — the group is archived', { by, member }) : t('{by} removed {member}', { by, member });
    case 'rename': return raw.from ? t('{by} renamed the group (was "{from}")', { by, from: raw.from }) : t('{by} renamed the group', { by });
    case 'archive': return t('{by} archived the group — the log is kept', { by });
    case 'person': return !raw.in ? t('{by} left the group', { by }) : raw.own ? t('{by} joined the group', { by }) : t('{by} brought you into the group', { by });   // row B-5418
    default: return null;
  }
}
