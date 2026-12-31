'use strict';
/**
 * PURE (imports nothing) — THE WORDS OF A HELD SIGN-IN's QUESTION, one spelling for the account's row and for «For you» (2.369.468). A person signed in again, the facts did not prove whose sign-in it is
 * (src/account-identity.js), and the row asks «the same account?». The question names BOTH SIDES, because nobody can answer it otherwise: who the row was as known, and the new sign-in's address; the
 * organisations' names only where the two addresses are one, since that alone is where they can differ. Never a seat's or an organisation's id.
 *   ask = { at, lost?, typed?, was: { address, org }, now: { address, org } }, the row's `reloginAsk` in the accounts list (src/accounts.js reloginSidesOf); one asked before 2.369.468 named none, and is given them at the start (_sidesOfOldAsks).
 * THE REASON TO ASK IS SAID (`caseOf`), and nothing else is claimed. Where the row's own word (`typed`: its typed address, or a name that is one) says another address than its sign-ins, THAT is the reason:
 * a question that hid it said «both are …, but this row's organization is not known», false, and the honest reply to it put another person's sign-in on the row. What is known on both sides and equal is
 * said as such; «not known» is said of what is not known alone. The tray says what the row says, behind the row's name.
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
  if (one && wasOrg) return ['org-gone', { now, was: wasOrg }];
  if (one) return ['org-none', { now }];
  if (now) return ['was-none', { now }];
  if (was) return ['now-none', { was }];
  return ['none', {}];
}
// SHORT, AND BOTH SIDES NAMED: the row's own line stands above it and says its address, so where the two addresses are one the question does not say it again; the answers say «yes» and «no» and what each does
const ROW_WORDS = Object.freeze({
  'word-one': i18nKey('Both sign-ins are {now}; this row says {typed}. Same account?'),
  'word-two': i18nKey('Was {was}, now {now}; this row says {typed}. Same account?'),
  two: i18nKey('Was {was}, now {now}. Same account?'),
  orgs: i18nKey('Same address, two organizations: was {was}, now {org}. Same account?'),
  unproved: i18nKey('Same address and organization, yet not proven. Same account?'),
  'org-new': i18nKey('Same address, now in {org}; its earlier organization is not known. Same account?'),
  'org-gone': i18nKey('Same address, was in {was}; the new sign-in names no organization. Same account?'),
  'org-none': i18nKey('Same address; its earlier organization is not known. Same account?'),
  'was-none': i18nKey('Now {now}; the earlier account is not known. Same account?'),
  'now-none': i18nKey('Was {was}; the new sign-in names no address. Same account?'),
  none: i18nKey('Is the new sign-in the same account as this row?'),
});
/** …and in the tray, behind the row's name; where the sentence names no address, that one stands beside the name (trayWords) */
const TRAY_WORDS = Object.freeze({
  'word-one': i18nKey('“{name}”: both sign-ins are {now}; the row says {typed}. Same account?'),
  'word-two': i18nKey('“{name}”: was {was}, now {now}; the row says {typed}. Same account?'),
  two: i18nKey('“{name}”: was {was}, now {now}. Same account?'),
  orgs: i18nKey('“{name}”: same address, two organizations: was {was}, now {org}. Same account?'),
  unproved: i18nKey('“{name}”: same address and organization, yet not proven. Same account?'),
  'org-new': i18nKey('“{name}”: same address, now in {org}; its earlier organization is not known. Same account?'),
  'org-gone': i18nKey('“{name}”: same address, was in {was}; the new sign-in names no organization. Same account?'),
  'org-none': i18nKey('“{name}”: same address; its earlier organization is not known. Same account?'),
  'was-none': i18nKey('“{name}”: now {now}; the earlier account is not known. Same account?'),
  'now-none': i18nKey('“{name}”: was {was}; the new sign-in names no address. Same account?'),
  none: i18nKey('“{name}” has a new sign-in. Same account?'),
});
const NO_ADDRESS = new Set(['orgs', 'unproved', 'org-new', 'org-gone', 'org-none']);
/** the question on the row */
function askWords(ask) {
  const [c, params] = caseOf(ask);
  return { key: c === 'none' && ask && ask.lost ? i18nKey('This sign-in could not be compared with what this row had — is it the same account as this row?') : ROW_WORDS[c], params };
}
/** …and in «For you», where the row is named: whoever answers there sees no row, so an address that the sentence leaves out stands beside the name (`row` = the name alone, for what is said of the item) */
function trayWords(ask, name) {
  const [c, params] = caseOf(ask), row = String(name || ''), beside = NO_ADDRESS.has(c) && params.now && !row.toLowerCase().includes(params.now);
  return { key: TRAY_WORDS[c], params: { ...params, name: beside ? `${row} · ${params.now}` : row, row } };
}
/** THE QUESTION READ BY ITS TWO SIDES, where they say by themselves why it is asked: two addresses, or one address in two organizations → { was, now } | null: the sentence says it (one address twice, a side that is not known,
 *  another address on the row) */
function sidesWords(ask) {
  const [c, p] = caseOf(ask);
  return c === 'two' ? { was: p.was, now: p.now } : c === 'orgs' ? { was: `${p.now} (${p.was})`, now: `${p.now} (${p.org})` } : null;
}
/** the row meanwhile (accounts.js _signInAnswer: it reads signed out, so nothing starts on it and no pool places anything on it) */
const UNUSED_WORDS = i18nKey('Paused until you answer.');
/** THE TWO ANSWERS, each named by what it does: on the tray's item, under its question (src/foryou-actions.js relogin-ask); `short`: under the two sides, on the row; `menu`: in the row's ⋯ menu, where no question stands above them */
const ANSWERS = Object.freeze([
  Object.freeze({ answer: 'same', label: i18nKey('Yes, keep this row'), short: i18nKey('The same account'), menu: i18nKey('The same account: keep this row'), title: i18nKey('The new sign-in goes into this row, which is used again') }),
  Object.freeze({ answer: 'another', label: i18nKey('No, make a new row'), short: i18nKey('Another account'), menu: i18nKey('Another account: make a new row'), title: i18nKey('The new sign-in gets a row of its own; this row stays signed out') }),
]);
/** what was answered, as the row says it for a day (accounts.js _reloginDoneOf); done = { answer, was, now, into?: { id, name } } */
function doneWords(done) {
  const into = (done && done.into && done.into.name) || '';
  return done && done.answer === 'another' ? { key: i18nKey('Taken as another account, now “{into}”'), params: { into } } : { key: i18nKey('Taken as the same account'), params: {} };
}
const TAKE_BACK = Object.freeze({ label: i18nKey('Undo'), title: i18nKey('Ask again: the sign-in is set aside, and this row is not used until you answer') });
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
module.exports = { askWords, sidesWords, trayWords, doneWords, UNUSED_WORDS, ANSWERS, TAKE_BACK, TAKE_BACK_MADE, TAKE_BACK_SURE, BACK_REFUSALS, ANSWER_REFUSALS, NOTHING_BACK };
