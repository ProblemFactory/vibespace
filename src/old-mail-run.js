'use strict';
/**
 * r9873 U2 (lane lg-providers): THE OLDER MAILS' RUN — PURE. No file, no vendor call, no clock of its own: every answer is the caller's
 * placed order. This first part is U1's hand-off (主开发 r10010 (1)): THE LANDING's FORM in ONE place — the reserved name a mail with no
 * body row keeps its formatted part under in the cache, and what the run hands the store for one mail. The engine's read looks the
 * part up by this name, the run lands through keptBodyLanding, the suites call both (never a literal).
 */
const KEPT_BODY_PREFIX = 'body:';
/** the RESERVED name of a mail's kept formatted part (no vendor id has this form: Gmail's parts are part:<n>, a picture inline:<k>) */
function keptBodyName(vendorId) { return `${KEPT_BODY_PREFIX}${String(vendorId)}`; }
/** is this cache id a reserved part (never a vendor's attachment)? */
function isKeptBodyName(id) { return typeof id === 'string' && id.startsWith(KEPT_BODY_PREFIX) && id.length > KEPT_BODY_PREFIX.length; }
/** THE LANDING of one mail's formatted part → {att, msg, data, mime, textFrom} | null. r10010 (2) NO FACT, NO GUESS: a part is landed only
 *  with the plain-or-html fact the run read from the vendor's own parts; without one there is nothing to land. */
function keptBodyLanding(rec, html, fact) {
  if (!rec || rec.vendorId == null || String(rec.vendorId) === '' || (fact !== 'plain' && fact !== 'html')) return null;
  const data = Buffer.isBuffer(html) ? html : Buffer.from(String(html == null ? '' : html), 'utf8');
  return { att: keptBodyName(rec.vendorId), msg: String(rec.vendorId), data, mime: 'text/html', textFrom: fact };
}
module.exports = { KEPT_BODY_PREFIX, keptBodyName, isKeptBodyName, keptBodyLanding };
