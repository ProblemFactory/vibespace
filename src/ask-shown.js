'use strict';
// WHAT A FOR-YOU PLAIN ASK's CARD SHOWS (row B-3dc8 U1 — 主开发 r6400 items 9 to 11). PURE but for two PURE modules
// (src/ask-options.js — the chips, src/inbox-origin.js — the ask's own mark).
//   · THE DIGEST (item 9), on the app cards' precedent (src/app-card.js shownDigest: FNV-1a over the canonical fields, both
//     ways, and the length): id, text, detail, options, status, createdAt. The one-card page's read answers it as `shown` and
//     its two presses carry it back (OPTIONAL on both routes — the app's own card keeps its road): a reply to an item answered
//     elsewhere is SENT by the release's reply route (it never refuses on status), so the status in the digest is what stops
//     it; `createdAt` because a resolved item filed again with the same words reopens under the SAME id as a new question.
//   · THE CHIPS (item 10): the app's own, askOptions(item, its detail) — the explicit options, else the detail's.
//   · THE PAGE's KIND (item 11): the page draws a PLAIN ASK only — an agent's own ask (via 'ask') with no action, keys, card,
//     facts, open target, job, notice kind or cleared content; anything else is the door («open it in VibeSpace»).
const { askOptions } = require('./ask-options.js');
const { isAsk } = require('./inbox-origin.js');

function fnv32(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** The fields a plain ask's card shows, in a fixed order (strings or null; the options as strings). */
function askShownFields(item) {
  const i = item || {};
  const s = (v) => (v === undefined || v === null ? null : String(v));
  return ['q1', s(i.id), s(i.text), s(i.detail), Array.isArray(i.options) ? i.options.map(String) : null, s(i.status), s(i.createdAt)];
}
/** The digest of what the card shows — the same for the read that drew it and the press that carries it back. */
function askShownDigest(item) {
  const canon = JSON.stringify(askShownFields(item));
  return `q1:${fnv32(canon, 0x811c9dc5)}${fnv32(canon.split('').reverse().join(''), 0x9747b28c)}:${canon.length}`;
}
/** Is `item` a plain ask the one-card page draws (true), or the door's (false)? */
function isPagePlainAsk(item) {
  const i = item || {};
  if (!isAsk(i)) return false;
  if (i.action || i.card || i.facts || i.open || i.jobId || i.clearedAt || i.kind === 'notice') return false;
  if (i.i18n && (i.i18n.text || i.i18n.detail)) return false;
  return true;
}
// B-3dc8 U3 (主开发 r6400 items 19–23, lane bl-vault): THE VAULT's CARDS the page draws — their rule lives with the types' owner
// (src/foryou-actions.js vaultCardOf: the paste request of a value — the one vault page row; its answers Save / Refuse)
const { vaultCardOf, pageCardOf, endOf } = require('./foryou-actions.js');
const { cardLinesOf } = require('./vault-paste.js');   // r6520 / r6531 B: the lines a card draws — never «… below» where nothing is below
/** What the one-card page's read answers beside the item: its digest, its chips (a plain ask's only), its kind, and (a vault card)
 *  the ids its press sends, the answers it offers and (`vaultState`, the owner's read) whether the vault is locked — a state, never a
 *  value (r6531 D); every item not a plain ask, its lines as the page draws them; a CLOSED item, the END its record met (r6520,
 *  r6531 A: its row's ruled word, src/foryou-actions.js endOf) — never a value (the use law: these items hold none). */
function askPageView(item, { vaultState = null } = {}) {
  const plain = isPagePlainAsk(item), card = plain ? null : vaultCardOf(item), a = (item && item.action) || {};
  const live = !!card && card.answers.length > 0, closed = !!item && item.status !== 'open', e = closed ? endOf(item) : null;
  const end = closed ? (e && e.by && !e.unknown ? String(e.by) : String((item && item.resolvedBy) || '')) : null;
  let locked = null; if (live && typeof vaultState === 'function') { try { locked = vaultState() === 'locked'; } catch { locked = null; } }
  return {
    shown: askShownDigest(item), chips: plain ? askOptions(item, item && item.detail) : [], page: plain ? 'ask' : card ? 'vault' : pageCardOf(a.type) === 'request' ? 'request' : 'door',   // r6663: the item's card NAMED by its own row
    ...(card ? { vault: { id: String(a.requestId || ''), ...card, ...(locked === null ? {} : { locked }) } } : {}),
    ...(plain ? {} : { lines: cardLinesOf(item, { answerable: live, end }) }),
    ...(closed ? { end } : {}),
  };
}
// THE TRAY's FORM (主开发 r10866, lane card-door-in-chat — A PRESS SAYS WHAT IT SAW): every press of the tray, the For-you window,
// the chat's needs card and the vault window that ends, answers or acts on an item carries the digest of the copy its row was DRAWN
// from (the hub stamps `rowShown` on every item of the snapshot, from the WHOLE item; the row keeps it at its paint), and the door
// judges it before any act. It reaches wider than the page's form: what a re-file of an open item can move (src/user-todos.js add)
// and a row draws. A field of the store's items that a row's draw reads (ROW_SHOWN_DRAWS) is in ROW_SHOWN_FIELDS or has its
// ROW_SHOWN_OUTSIDE row saying why; a row nothing reads is dead (test-inbox-reply §12: the census, its planted read red). The bounds of r10866: a re-ask of the same words, an urgency or an end time that moved never refuses a press.
// the files a row's draw reads an item in (the census's list — test-inbox-reply §12)
const ROW_SHOWN_DRAWS = Object.freeze(['src/lib/user-todos-row.js', 'src/lib/user-todos-panel.js', 'src/lib/user-todos-actions.js', 'src/lib/user-todos-layout.js', 'src/lib/inbox-window.js',
  'src/lib/inbox-window-layout.js', 'src/lib/chat-needs-card.js', 'src/lib/vault-window.js', 'src/foryou-actions.js', 'src/ask-options.js', 'src/attention-model.js']);
const ROW_SHOWN_FIELDS = Object.freeze(['id', 'status', 'createdAt', 'text', 'detail', 'i18n', 'options', 'action', 'card', 'facts', 'artifacts', 'kind', 'open', 'clearedAt', 'about', 'cwd', 'hostId']);
const ROW_SHOWN_OUTSIDE = Object.freeze({
  reasks: 'the same words asked again: the question did not move (r10866 bound)',
  reaskedAt: 'when the same words were asked again (r10866 bound)',
  urgency: 'where the row stands in the tray, not what it says (r10866 bound)',
  expiresAt: 'its end time; an item that ended is its status (r10866 bound)',
  judged: 'the judge\'s rank: the order of the rows, not their words',
  sessionKey: 'the conversation it belongs to: an item never moves to another under its id (the store files by it)',
  sessionName: 'the conversation\'s name frozen at file time: a re-file never moves it',   // ui-words: not a head — the census's reason a field is outside the digest
  origin: 'its producer: kept on a re-file (the store sets it only when absent)',
  jobId: 'its job: a re-file matches by it, never moves it',
  resolvedAt: 'when it ended: the status says whether it is open',
  resolvedBy: 'how it ended: the status says whether it is open (a re-stamp of an ended item asks nothing new)',
  resolvedFact: 'the end its producer recorded: the status says whether it is open',
  reply: 'the reply that answered it: written only with its end (the status)',
  detailTruncated: 'the snapshot\'s preview mark, not the item\'s: the digest is of the WHOLE item',
  by: 'who filed it: set at its filing, a re-file never moves it',
  plugin: 'which plugin filed it: set at its filing, a re-file never moves it',
  endedBy: 'its producer\'s end of an episode the person already resolved (markEnded): the person\'s word stands — the status says whether it is open',
  endedAt: 'when its producer ended that episode (markEnded): the status says whether it is open',
});
function fnv32back(str, seed) {
  let h = seed >>> 0;
  for (let i = str.length - 1; i >= 0; i--) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** The fields a tray row draws, in a fixed order (each as the item holds it, null when absent). */
function rowShownFields(item) {
  const i = item || {};
  return ['r1', ...ROW_SHOWN_FIELDS.map((k) => (i[k] === undefined ? null : i[k]))];
}
const digestOfCanon = (canon) => `r1:${fnv32(canon, 0x811c9dc5)}${fnv32back(canon, 0x9747b28c)}:${canon.length}`;
/** The digest of what a tray row draws — the hub's stamp on the snapshot, the press's carried word, the door's judge. */
function rowShownDigest(item) { return digestOfCanon(JSON.stringify(rowShownFields(item))); }
/** The store's stamp at every snapshot (a sweep reads it every few seconds): the canonical words are built natively each time and
 *  the hash runs again only for an item whose words moved since (per stored object — the store changes its items in place). */
function rowShownMemo() {
  const memo = new WeakMap();
  return (item) => {
    if (!item || typeof item !== 'object') return rowShownDigest(item);
    const canon = JSON.stringify(rowShownFields(item)), m = memo.get(item);
    if (m && m.canon === canon) return m.digest;
    const digest = digestOfCanon(canon);
    memo.set(item, { canon, digest });
    return digest;
  };
}
/** A press that carries `shown` is judged against the item as it stands: true when absent (the app's own card before the tray's
 *  form, a script) or equal — the page's form (`q1:`) by askShownDigest, the tray's (`r1:`) by rowShownDigest. */
function shownHolds(item, shown) {
  if (shown === undefined || shown === null) return true;
  const s = String(shown);
  return s.startsWith('r1:') ? s === rowShownDigest(item) : s === askShownDigest(item);
}
/** A batch press's carried words (`{id: digest}`) → a Map of the string ones, or null (none carried: today's batch). */
function shownMapOf(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const m = new Map();
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string' && v) m.set(k, v);
  return m.size ? m : null;
}

module.exports = { askShownFields, askShownDigest, isPagePlainAsk, askPageView, shownHolds, ROW_SHOWN_FIELDS, ROW_SHOWN_OUTSIDE, ROW_SHOWN_DRAWS, rowShownFields, rowShownDigest, rowShownMemo, shownMapOf };
