'use strict';
/**
 * PURE (imports nothing) — THE WORDS OF A HELD SIGN-IN's QUESTION, one spelling for the account's row and for «For you» (2.369.468). A person signed in again, the facts did not prove whose sign-in it is
 * (src/account-identity.js), and the row asks «the same account?». The question names BOTH SIDES, because nobody can answer it otherwise: the row's address as known and the new sign-in's; the
 * organisations' names only where the two addresses are one, since that alone is where they can differ. Never a seat's or an organisation's id.
 *   ask = { at, lost?, was: { address, org }, now: { address, org } }, the row's `reloginAsk` in the accounts list (src/accounts.js reloginSidesOf); one asked before 2.369.468 names no side.
 * Each function answers { key, params }: English words as the key (t() on the page, the English text in the tray's record).
 */
const i18nKey = (s) => s;   // a DECLARED human-visible string (scripts/i18n-extract.mjs)
const sidesOf = (ask) => { const q = ask || {}, was = q.was || {}, now = q.now || {}; return { was: was.address || null, now: now.address || null, wasOrg: was.org || null, nowOrg: now.org || null, lost: !!q.lost }; };

/** the question on the row */
function askWords(ask) {
  const { was, now, wasOrg, nowOrg, lost } = sidesOf(ask);
  if (was && now && was !== now) return { key: i18nKey('This row: {was}. New sign-in: {now}. The same account?'), params: { was, now } };
  if (was && now && wasOrg && nowOrg && wasOrg !== nowOrg) return { key: i18nKey('Both are {now}, in two organizations. This row: {was}. New sign-in: {org}. The same account?'), params: { now, was: wasOrg, org: nowOrg } };
  if (was && now && nowOrg) return { key: i18nKey('Both are {now}, but this row’s organization is not known (new sign-in: {org}). The same account?'), params: { now, org: nowOrg } };
  if (was && now) return { key: i18nKey('Both are {now}, but this row’s organization is not known. The same account?'), params: { now } };
  if (now) return { key: i18nKey('What this row was signed in as is not known. New sign-in: {now}. The same account?'), params: { now } };
  if (was) return { key: i18nKey('This row: {was}. The new sign-in names no address. The same account?'), params: { was } };
  return { key: lost ? i18nKey('This sign-in could not be compared with what this row had — is it the same account as this row?') : i18nKey('Is the new sign-in the same account as this row?'), params: {} };
}
/** …and in «For you», where the row is named */
function trayWords(ask, name) {
  const { was, now } = sidesOf(ask);
  if (was && now && was !== now) return { key: i18nKey('A new sign-in on “{name}” is {now}, and it was {was} before. The same account?'), params: { name, now, was } };
  if (was && now) return { key: i18nKey('A new sign-in on “{name}” is {now} again, but its organization may be another one. The same account?'), params: { name, now } };
  if (now) return { key: i18nKey('A new sign-in on “{name}” is {now}; what was signed in there before is not known. The same account?'), params: { name, now } };
  return { key: i18nKey('A new sign-in on “{name}”: is it the same account?'), params: { name } };
}
/** the row meanwhile (accounts.js _signInAnswer: it reads signed out, so nothing starts on it and no pool places anything on it) */
const UNUSED_WORDS = i18nKey('Not used until you answer.');
/** THE TWO ANSWERS, each named by what it does: on the row, in its ⋯ menu, on the tray's item (src/foryou-actions.js relogin-ask) */
const ANSWERS = Object.freeze([
  Object.freeze({ answer: 'same', label: i18nKey('The same account: keep this row'), title: i18nKey('The new sign-in goes into this row, which is used again') }),
  Object.freeze({ answer: 'another', label: i18nKey('Another account: make a new row'), title: i18nKey('The new sign-in gets a row of its own; this row stays signed out') }),
]);
/** what was answered, as the row says it for a day (accounts.js _reloginDoneOf); done = { answer, was, now, into?: { id, name } } */
function doneWords(done) {
  const { now } = sidesOf(done), into = (done && done.into && done.into.name) || '';
  if (done && done.answer === 'another') return now ? { key: i18nKey('Answered: another account. {now} is in the new row “{into}”.'), params: { now, into } } : { key: i18nKey('Answered: another account. The new sign-in is in the new row “{into}”.'), params: { into } };
  return now ? { key: i18nKey('Answered: the same account. {now} is in this row.'), params: { now } } : { key: i18nKey('Answered: the same account. The new sign-in is in this row.'), params: {} };
}
const TAKE_BACK = Object.freeze({ label: i18nKey('Take it back'), title: i18nKey('Ask again: the sign-in is set aside, and this row is not used until you answer') });
/** why an answer was not taken back, by the hub's code (accounts.js takingBackRelogin) */
const BACK_REFUSALS = Object.freeze({
  relogin_back_live: i18nKey('A conversation is running on “{name}” now. End it first, then take the answer back.'),
  relogin_back_used: i18nKey('“{name}” is in use by now: it is a default, a pool lists it, or it holds a long-lived token. The answer stays.'),
  relogin_back_moved: i18nKey('Another sign-in is on “{name}” by now, so the answer stays.'),
  relogin_back_failed: i18nKey('The sign-in could not be set aside again. Nothing was changed.'),
});
/** …and why an answer was not taken */
const ANSWER_REFUSALS = Object.freeze({
  relogin_ask_changed: i18nKey('The question on “{name}” is another one by now. Read it again.'),
  relogin_move_failed: i18nKey('The new sign-in could not be moved, so “{name}” still asks. Answer again.'),
});
const NOTHING_BACK = i18nKey('This answer can no longer be taken back.');
module.exports = { askWords, trayWords, doneWords, UNUSED_WORDS, ANSWERS, TAKE_BACK, BACK_REFUSALS, ANSWER_REFUSALS, NOTHING_BACK };
