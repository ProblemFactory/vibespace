'use strict';
/**
 * PURE (imports nothing) — THE WORDS OF A HELD SIGN-IN's QUESTION, one spelling for the account's row and for «For you» (2.369.468). A person signed in again, the facts did not prove whose sign-in it is
 * (src/account-identity.js), and the row asks «the same account?». The question names BOTH SIDES, because nobody can answer it otherwise: who the row was as known, and the new sign-in's address; the
 * organisations' names only where the two addresses are one, since that alone is where they can differ. Never a seat's or an organisation's id.
 *   ask = { at, lost?, typed?, was: { address, org }, now: { address, org } }, the row's `reloginAsk` in the accounts list (src/accounts.js reloginSidesOf); one asked before 2.369.468 names no side.
 * THE REASON TO ASK IS SAID (`caseOf`), and nothing else is claimed. Where the row's own word (`typed`: its typed address, or a name that is one) says another address than its sign-ins, THAT is the reason:
 * a question that hid it said «both are …, but this row's organization is not known», false, and the honest reply to it put another person's sign-in on the row. What is known on both sides and equal is
 * said as such; «not known» is said of what is not known alone. The tray says what the row says, with the row named: whoever answers there sees no row.
 * Each function answers { key, params }: English words as the key (t() on the page, the English text in the tray's record).
 */
const i18nKey = (s) => s;   // a DECLARED human-visible string (scripts/i18n-extract.mjs)
const sidesOf = (ask) => { const q = ask || {}, was = q.was || {}, now = q.now || {}; return { was: was.address || null, now: now.address || null, wasOrg: was.org || null, nowOrg: now.org || null, typed: q.typed || null, lost: !!q.lost }; };

/** WHICH QUESTION IT IS → [the case, its params]. One reading for the row and for the tray */
function caseOf(ask) {
  const { was, now, wasOrg, nowOrg, typed } = sidesOf(ask), one = !!was && was === now;
  const apart = one && !!wasOrg && !!nowOrg && wasOrg !== nowOrg;
  if (typed && now && was) return one && !apart ? ['word-one', { typed, now }] : ['word-two', { typed, was: apart ? `${was} (${wasOrg})` : was, now: apart ? `${now} (${nowOrg})` : now }];
  if (was && now && !one) return ['two', { was, now }];
  if (apart) return ['orgs', { now, was: wasOrg, org: nowOrg }];
  if (one && wasOrg && nowOrg) return ['unproved', { now, org: nowOrg }];
  if (one && nowOrg) return ['org-new', { now, org: nowOrg }];
  if (one) return ['org-none', { now }];
  if (now) return ['was-none', { now }];
  if (was) return ['now-none', { was }];
  return ['none', {}];
}
const ROW_WORDS = Object.freeze({
  'word-one': i18nKey('This row says {typed}, but its last sign-in and the new one are both {now}. The same account?'),
  'word-two': i18nKey('This row says {typed}, but its last sign-in was {was}. New sign-in: {now}. The same account?'),
  two: i18nKey('This row: {was}. New sign-in: {now}. The same account?'),
  orgs: i18nKey('Both are {now}, in two organizations. This row: {was}. New sign-in: {org}. The same account?'),
  unproved: i18nKey('Both are {now} in {org}, but VibeSpace could not make sure that they are one account. The same account?'),
  'org-new': i18nKey('Both are {now}, but this row’s organization is not known (new sign-in: {org}). The same account?'),
  'org-none': i18nKey('Both are {now}, but this row’s organization is not known. The same account?'),
  'was-none': i18nKey('What this row was signed in as is not known. New sign-in: {now}. The same account?'),
  'now-none': i18nKey('This row: {was}. The new sign-in names no address. The same account?'),
  none: i18nKey('Is the new sign-in the same account as this row?'),
});
const TRAY_WORDS = Object.freeze({
  'word-one': i18nKey('A new sign-in on “{name}” is {now}, as its last one was, but the row says {typed}. The same account?'),
  'word-two': i18nKey('A new sign-in on “{name}” is {now}. Its last one was {was}, and the row says {typed}. The same account?'),
  two: i18nKey('A new sign-in on “{name}” is {now}, and it was {was} before. The same account?'),
  orgs: i18nKey('A new sign-in on “{name}” is {now} in the organization {org}. Before, it was the same address in {was}. The same account?'),
  unproved: i18nKey('A new sign-in on “{name}” is {now} in {org}, as before, but VibeSpace could not make sure that it is one account. The same account?'),
  'org-new': i18nKey('A new sign-in on “{name}” is {now} again, in {org}. Which organization the row had before is not known. The same account?'),
  'org-none': i18nKey('A new sign-in on “{name}” is {now} again, but its organization may be another one. The same account?'),
  'was-none': i18nKey('A new sign-in on “{name}” is {now}; what was signed in there before is not known. The same account?'),
  'now-none': i18nKey('A new sign-in on “{name}” names no address; it was {was} before. The same account?'),
  none: i18nKey('A new sign-in on “{name}”: is it the same account?'),
});
/** the question on the row */
function askWords(ask) {
  const [c, params] = caseOf(ask);
  return { key: c === 'none' && ask && ask.lost ? i18nKey('This sign-in could not be compared with what this row had — is it the same account as this row?') : ROW_WORDS[c], params };
}
/** …and in «For you», where the row is named */
function trayWords(ask, name) { const [c, params] = caseOf(ask); return { key: TRAY_WORDS[c], params: { name, ...params } }; }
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
/** …after «another account», where a row was made: that row goes, and the press says so (its title; once done, a line) */
const TAKE_BACK_MADE = Object.freeze({ title: i18nKey('Ask again: the new row “{into}” is removed, its sign-in is set aside, and this row is not used until you answer'), done: i18nKey('The row “{into}” is removed. Its sign-in waits for your answer.') });
/** …and where the person has given that row a name, a note or an address since: asked first, for they go with it */
const TAKE_BACK_SURE = Object.freeze({ title: i18nKey('Take the answer back?'), asks: i18nKey('This removes the row “{into}”, with the name, the note and the address you gave it. Its sign-in is kept, and the question is asked again.'), yes: i18nKey('Remove it and ask again') });
/** why an answer was not taken back, by the hub's code (accounts.js takingBackRelogin) */
const BACK_REFUSALS = Object.freeze({
  relogin_back_live: i18nKey('A conversation is running on “{name}” now. End it first, then take the answer back.'),
  relogin_back_used: i18nKey('“{name}” is in use by now: it is a default, a pool lists it, or it holds a long-lived token. The answer stays.'),
  relogin_back_named: TAKE_BACK_SURE.asks,
  relogin_back_moved: i18nKey('The sign-in on “{name}” is not shown to be the one you answered about, so the answer stays.'),
  relogin_back_changed: i18nKey('What was answered on “{name}” is another answer by now. Read it again.'),
  relogin_back_newer: i18nKey('“{name}” has been signed in again since, so the answer stays.'),
  relogin_back_failed: i18nKey('The sign-in could not be set aside again. Nothing was changed.'),
});
/** …and why an answer was not taken */
const ANSWER_REFUSALS = Object.freeze({
  relogin_ask_changed: i18nKey('The question on “{name}” is another one by now. Read it again.'),
  relogin_move_failed: i18nKey('The new sign-in could not be moved, so “{name}” still asks. Answer again.'),
});
const NOTHING_BACK = i18nKey('This answer can no longer be taken back.');
module.exports = { askWords, trayWords, doneWords, UNUSED_WORDS, ANSWERS, TAKE_BACK, TAKE_BACK_MADE, TAKE_BACK_SURE, BACK_REFUSALS, ANSWER_REFUSALS, NOTHING_BACK };
