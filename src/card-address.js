'use strict';
// THE ONE-CARD PAGE's ADDRESS (row B-3dc8, P1 — 主开发 r6379 / r6400 item 1): `/card.html#KIND/ID`, the KIND from ONE closed list and
// the ID one plain token. PURE, imports nothing. ONE pattern, written once: the sign-in page's return rule reads it from here (the
// server writes its source into the page's script, src/login-page.js), and the static page public/card.html carries the same
// pattern as a literal that scripts/test-one-card.mjs holds equal to this source. The fragment never reaches a server, a log or a
// Referer; nothing else of an address is read.
//   · U1: `foryou` (a For-you item; the vault's cards are For-you items too). U1b: `outbox` (an outbox draft, p-… ids). U2 adds `request`.
//   · P2 U2b: `frontend` (a frontend's pairing request, fr-… ids — the ONE place its key is pinned).
const CARD_KINDS = Object.freeze(['foryou', 'outbox', 'request', 'frontend']);   // B-3dc8 U2: a reach (rq-) or wake (wr-) request; P2 U2b: a pairing request
const CARD_ID_RE = /^[A-Za-z0-9_-]{1,80}$/;
const CARD_PAGE = '/card.html';
const CARD_HASH_RE = new RegExp(`^#(${CARD_KINDS.join('|')})/([A-Za-z0-9_-]{1,80})$`);

/** A card's own address path (`/card.html#foryou/ut-…`), or null when the kind is not in the list or the id is not one token. */
function cardPath(kind, id) {
  return CARD_KINDS.includes(kind) && CARD_ID_RE.test(String(id == null ? '' : id)) ? `${CARD_PAGE}#${kind}/${id}` : null;
}

/** The sign-in page's return target for `hash` (location.hash): the card's path when the hash is a card's, else null — never a
 *  URL taken from the address (the path is fixed; only a fragment of the card's own shape rides along). */
function cardReturnOf(hash) {
  return typeof hash === 'string' && CARD_HASH_RE.test(hash) ? CARD_PAGE + hash : null;
}

/** THE DOOR's ADDRESS (item 12): the instance's own address record + the card's path — `{url, relative}`; with no address
 *  known (`base` empty, or not an http(s) address — an origin, or one carrying a path: r6423's should), the relative path and
 *  `relative: true` — and one carrying a sign-in part (`user:word@host`) is no base for a link: the relative path (r6440 (3)).
 *  NEVER built from a request's Host: the caller hands the instance's own record (the published pages' `publicUrl`). → null
 *  when the card has no address. */
function cardUrlOf(base, kind, id) {
  const p = cardPath(kind, id);
  if (!p) return null;
  const b = String(base == null ? '' : base).trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s/?#@]+(?:\/[^\s?#]*)?$/i.test(b) ? { url: b + p, relative: false } : { url: p, relative: true };   // r6440 (3): a sign-in part (user@) never rides a link
}

/** An http(s) address with no query and no sign-in part, its scheme and host in lower case and a default port dropped — '' for
 *  anything else (the verdict's one comparison form). */
function absForm(u) {
  const x = /^(https?):\/\/([^\s/?#@]+)(\/[^\s?#]*)?$/i.exec(String(u == null ? '' : u));
  if (!x) return '';
  const scheme = x[1].toLowerCase();
  return `${scheme}://${x[2].toLowerCase().replace(scheme === 'https' ? /:443$/ : /:80$/, '')}${x[3] || ''}`;
}

/** THE PAGE's OWN CARD (主开发 r12613 B, the owner's word r12616): is `href` — a link's address as written — THIS hub's own card
 *  address? → { kind, id } or null. Own = the card page's path alone (`/card.html#foryou/ut-…`, the form a hub with no public
 *  address prints), or an absolute address whose part before the fragment is the page's own `origin` or the instance's own public
 *  address `base` (cardUrlOf's base: it may carry a path) followed by the card page — scheme and host in any case, a default port
 *  dropped — and in every case the fragment a card's by CARD_HASH_RE. Another instance's card, a query, a malformed fragment, any
 *  other page → null: an outside link, as before. PURE. */
function ownCardOf(href, { origin = '', base = '' } = {}) {
  const s = String(href == null ? '' : href).trim();
  const h = s.indexOf('#');
  const m = h >= 0 ? CARD_HASH_RE.exec(s.slice(h)) : null;
  if (!m) return null;
  const head = s.slice(0, h);
  const own = head === CARD_PAGE || (!!absForm(head) && [origin, base].some((b) => {
    const p = String(b == null ? '' : b).trim().replace(/\/+$/, '');
    return !!p && absForm(p + CARD_PAGE) === absForm(head);
  }));
  return own ? { kind: m[1], id: m[2] } : null;
}

/** WHAT A PRESS ON THE PAGE's OWN CARD DOES (r12613 B; 主开发 r12617 (b)), by kind and whether the page HOLDS the item open:
 *  `foryou` — the For-you window at the item (a For-you item; a reach or wake request is a For-you item too, answered on it);
 *  `outbox` — the Outbox at the draft; `page` — the one-card page, as before: an id the page does not hold (answered, cleared: the
 *  card says what became of it) and EVERY frontend pairing request (its key is compared and pinned on the card page by design). PURE. */
const CARD_IN_PLACE = Object.freeze({ foryou: 'foryou', request: 'foryou', outbox: 'outbox' });
function cardPressPlan(kind, held) {
  return held && Object.prototype.hasOwnProperty.call(CARD_IN_PLACE, kind) ? CARD_IN_PLACE[kind] : 'page';
}

module.exports = { CARD_KINDS, CARD_ID_RE, CARD_PAGE, CARD_HASH_RE, CARD_IN_PLACE, cardPath, cardReturnOf, cardUrlOf, ownCardOf, cardPressPlan };
