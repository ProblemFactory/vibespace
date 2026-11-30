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
/** A press that carries `shown` is judged against the item as it stands: true when absent (the app's own card) or equal. */
function shownHolds(item, shown) {
  return shown === undefined || shown === null || String(shown) === askShownDigest(item);
}

module.exports = { askShownFields, askShownDigest, isPagePlainAsk, askPageView, shownHolds };
