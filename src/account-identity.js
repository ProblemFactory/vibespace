'use strict';
/**
 * THE IDENTITY's OWN NOTION (row B-87fd, unit 2 — 主开发 r1477): ONE record per account row and ONE comparison, the one every
 * «same account?» door is to ask (the doors move onto it one by one, each removing its debt rows from the identity census).
 * PURE: imports nothing, reads nothing. A seat's or an organisation's id and a compared address live in memory only — never in a
 * journal line, a refusal text, a fixture or a kb sentence (r1477's standing word).
 * (One exception, .468: a question that is asked keeps its two sides' ADDRESSES on its own row in the accounts file, so that a person can
 * answer it, and for the day in which the answer can be taken back; the ids still nowhere: src/accounts.js reloginSidesOf.)
 *
 * identityRecordOf({ harness, declared, auth }) → { harness, seat, address, org, conflict } — or null when nothing is handed (no
 * record: sameAccount answers «unproven»), never a throw. STRINGS ONLY: any other value is no fact (round wvjd20mpa (3)).
 *   harness   the row's harness id ('claude' | 'codex' | 'antigravity' | …)
 *   declared  the address the person typed for the row (the record's backfill), or null
 *   auth      the row's folder facts as its harness's own reader keeps them — { email, seat, orgId }, any may be absent. The seat is
 *             the PERSON's id as the member's OWN login folder names it (claude: .claude.json oauthAccount's accountUuid; codex: the
 *             id_token's ChatGPT user), never from a home. A SEAT is that person IN its organisation (claude: organizationUuid;
 *             codex: the workspace) — the record keeps the pair APART (seat, org) and names no seat without an organisation: one
 *             person holds a seat in each
 *   seat, org kept as written (trimmed): an id's case is part of it (codex user ids are mixed case)
 *   address   the FOLDER's (trimmed, case-folded — the address ALONE is folded) — a READ fact. The declared one only CHECKS it: a
 *             typed address no folder confirms decides nothing (the person's word: a typo there would split one account, a
 *             colleague's address typed onto a signed-out row would merge two — gate 1 of this unit found the split by the laws)
 *   conflict  a declared address that differs from the folder's: the row is NOBODY's twin until the person resolves it (r1477 [1];
 *             the ONE press on the row — «use the folder's» / «keep the one I typed» — is the accounts page's unit)
 *
 * sameAccount(x, y) → 'same' | 'different' | 'unproven', in this order, never skipping a step:
 *   1. different harness ⇒ different (claude and codex are two accounts whatever their addresses)
 *   2. either row in conflict ⇒ unproven
 *   3. both carry a seat ⇒ same iff the SAME person in the SAME organisation (the pair compared part by part) — the seat decides alone
 *   4. both carry an address ⇒ different addresses ⇒ different; ONE address ⇒ same only when both rows name the SAME organisation
 *      (one address may hold a seat in two organisations); two named organisations that differ ⇒ different; an organisation one
 *      row does not name ⇒ unproven — r1477 [1]'s weighing: a false merge moves the owner's money, a missed one costs one turn
 *   5. anything else — an organisation alone (two seats of one Team look exactly like this), or nothing ⇒ unproven: never merged
 *
 * beforeAfterVerdict({ before, after, word, lost, known, not, shared }) → 'same' | 'different' | 'ask' — A DOOR THAT COMPARES ONE ROW BEFORE AND AFTER
 * a sign-in into its folder (the relogin's resolve, identity unit 3 — 主开发 r2533 / r2536). `before` / `after` are records (or null),
 * `word` the row's own word (its typed address, or a name that is an address), `lost` = the kept BEFORE is gone (a restart, its time):
 *   R1  NOTHING TO DISAGREE WITH ⇒ same (in place, nothing asked): AFTER names nothing read (no seat, no address), or BEFORE names
 *       nothing, the row has no word and nobody knows whose it is (R4) — a first sign-in is what names a row
 *   R2  BEFORE names something read ⇒ sameAccount: same ⇒ same; different ⇒ different (moved / a new row); unproven ⇒ ask (read
 *       facts that do not decide) — unless `known`, the same BEFORE completed by what was proved of the row's own sign-in, says same (completedBefore)
 *   R3  A WORD CHECKS A READ: BEFORE's only fact is the row's word ⇒ equal to AFTER's read address (case-folded) ⇒ same; else ⇒ ask —
 *       never a split on a word alone (a word can be a typo) — and never same where `known` says another account (one address, two organisations),
 *       nor where the person has answered «another account» on this row (`shared`): its word may fit two accounts, or be given the refused
 *       one's address later, and vouches for neither, for good; only a `known` that is the same account does. Nor does R1 on such a row: a
 *       new sign-in that does not say whose it is may be the refused one's, and where nobody knows whose the row is, it is not the first
 *       sign-in that names it
 *   R4  BEFORE names nothing AND THE HUB KNOWS WHOSE ROW IT IS (`known`, rememberedBefore below) ⇒ sameAccount(known, AFTER) same ⇒ same;
 *       else ask, never a split. The row whose new sign-in was moved out to its own row is the likeliest one: it stays signed out, the
 *       person presses again, and the browser is still on the other account
 *   R5  …OR WHOSE IT IS NOT: BEFORE names nothing, and AFTER is the account that the person answered «another account» about on this row
 *       (`not`, the record of the row that was made for it) ⇒ ask, whatever R1, R3 or R4 would say
 *   a LOST before with no word ⇒ ask (the row says the sign-in finished across a restart): unknown is not nothing. There `known` only
 *       gainsays (R3): the config beside a sign-in that no press vouches for may be the row's old one, and would always say «same»
 *
 * completedBefore({ before, own, login, folder, token, pressedAt }) → { record, why } — WHAT IS KNOWN IS USED (2.369.468): a person was
 * asked «is the new sign-in the same account as this row?» while the hub knew the address AND the organisation of both. Where the folder's
 * BEFORE names an address and nothing ties an organisation to it (R2 would say «unproven»), what was PROVED of this row's own sign-in
 * completes it, and the ONE comparison above judges the completed record.
 *   own        { login, at, email, orgId, seat? } — who that sign-in is, as it was proved (src/relogin-known.js: the sign-in itself completed
 *              through VibeSpace, or the vendor's own word for the very sign-in a ⟳ sent); `login` = that sign-in's mark, `at` = when
 *   login      the mark of the sign-in the row's tie names now (src/accounts.js `loginTie`), or null
 *   folder     { orgId, seat } as the folder's own config names them although nothing ties them to the sign-in beside it: it can only gainsay
 *   token      the folder held a long-lived token and no sign-in
 * THE VERDICT TABLE. A wrong «same» puts one account's sign-in on another account's row and moves the owner's money; a wrong «ask»
 * costs one press. So each row that is not certain ends in `record: null`, which asks as before:
 *   K1 'nothing'       nothing is proved, or it names an address alone (one address may stand in two organisations) or an organisation alone
 *                      (two people of one Team look like this)
 *   K2 'sign-in'       it was proved of ANOTHER sign-in than the row's tie names, or no tie is known: one that an earlier press left in the
 *                      folder and nobody judged, a /login inside one of the row's conversations, a row folded from two
 *   K3 'late'          its time is not known, or not before the press
 *   K4 'token'         the folder held a long-lived token: its figures are that token's account's, whoever that is
 *   K5 'word'          the person's typed address and the folder's differ (`conflict`): only the person ends that
 *   K6 'no-address'    BEFORE names no address (nothing to check it by), or it is LOST: R1, R3 and R4 stand
 *   K7 'address'       the folder names another address
 *   K8 'organisation'  the folder names another organisation, tied or not … 'person' … or another person in that organisation
 *   K9 null            the record: the folder's address with the organisation that was proved, and the person where either names one
 * (Until its second round this table heard the row's usage READING, its `orgEmail` / `orgUuid`, and asked who else COULD have lent it those:
 * a stranger's sign-in that nobody had judged, a lender gone since, a row folded before the update each went through, without a question.
 * A reading does not say whose sign-in its names are; what is proved is kept with the sign-in it was proved of.)
 * beforeAfterVerdict takes that record as `known`, asks it where R2 is «unproven», and hears ONLY its «same»: it never splits a row
 * (its «different» asks: a new row is the person's to make)
 *
 * rememberedBefore({ harness, known, login, word }) → { record, why } — THE FOLDER NAMES NOBODY, AND THE HUB KNOWS WHOSE ROW IT IS (R4's
 * `known`): what is known of the sign-in the row's tie names, proved or kept as that sign-in left the row (src/relogin-known.js knownOf).
 * An address alone is enough here, for it decides nothing by itself: another address asks, and the same one with no organisation asks
 *   E1 'nothing'   nothing is known, or it names no address      E2 'sign-in'  it is of another sign-in than the row's tie names
 *   E3 'word'      the person's word on the row says another address: only the person's word stands (R3)      E4 null  the record
 *
 * agreedRecord(records) → ONE record of what several witnesses say of ONE row (.469: the config beside a sign-in that ended, what was proved of it, the row's folder on a paired computer), or null where
 * none says anything. What one leaves out another completes; where two name different addresses or organisations it is a `conflict`: such a row is nobody's twin (step 2), for nobody can tell which of them is right
 */
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const addressOf = (v) => { const s = str(v); return s ? s.toLowerCase() : null; };

function identityRecordOf(arg) {
  if (!arg || typeof arg !== 'object') return null;
  const { harness = null, declared = null, auth = null } = arg;
  const facts = auth && typeof auth === 'object' ? auth : {};
  const folderAddress = addressOf(facts.email);
  const typed = addressOf(declared);
  const org = str(facts.orgId);
  return {
    harness: str(harness),
    seat: org ? str(facts.seat) : null,
    address: folderAddress,
    org,
    conflict: !!(typed && folderAddress && typed !== folderAddress),
  };
}

function sameAccount(x, y) {
  if (!x || !y) return 'unproven';
  if (x.harness !== y.harness) return 'different';
  if (x.conflict || y.conflict) return 'unproven';
  if (x.seat && y.seat) return x.seat === y.seat && x.org === y.org ? 'same' : 'different';
  if (x.address && y.address) {
    if (x.address !== y.address) return 'different';
    if (x.org && y.org) return x.org === y.org ? 'same' : 'different';
    return 'unproven';
  }
  return 'unproven';
}

function completedBefore({ before = null, own = null, login = null, folder = null, token = false, pressedAt = 0 } = {}) {
  const no = (why) => ({ record: null, why });
  const o = own && typeof own === 'object' ? own : {}, f = folder && typeof folder === 'object' ? folder : {};
  const address = addressOf(o.email), org = str(o.orgId), heard = str(f.orgId);
  if (!address || !org) return no('nothing');
  if (!Number.isFinite(login) || o.login !== login) return no('sign-in');
  if (!(Number.isFinite(o.at) && o.at > 0 && Number.isFinite(pressedAt) && o.at < pressedAt)) return no('late');
  if (token) return no('token');
  if (before && before.conflict) return no('word');
  if (!before || !before.address) return no('no-address');
  if (before.address !== address) return no('address');
  if ((before.org && before.org !== org) || (heard && heard !== org)) return no('organisation');
  const seat = before.seat || str(o.seat), there = heard ? str(f.seat) : null;   // a person's id stands beside its organisation alone
  if (seat && there && seat !== there) return no('person');
  return { record: { ...before, org, seat: seat || there }, why: null };
}

function rememberedBefore({ harness = null, known = null, login = null, word = null } = {}) {
  const k = known && typeof known === 'object' ? known : {}, address = addressOf(k.email), org = str(k.orgId), w = addressOf(word);
  if (!address) return { record: null, why: 'nothing' };
  if (!Number.isFinite(login) || k.login !== login) return { record: null, why: 'sign-in' };
  if (w && w !== address) return { record: null, why: 'word' };
  return { record: { harness: str(harness), seat: org ? str(k.seat) : null, address, org, conflict: false }, why: null };
}

function agreedRecord(records) {
  const apart = (x, y) => !!x && !!y && x !== y;
  return (Array.isArray(records) ? records : []).filter((r) => r && typeof r === 'object' && (r.address || r.org)).reduce((a, r) => (!a ? { ...r } : {
    ...a, address: a.address || r.address, org: a.org || r.org, seat: a.org ? a.seat || (a.org === r.org ? r.seat : null) : r.seat,
    conflict: !!(a.conflict || r.conflict || a.harness !== r.harness || apart(a.address, r.address) || apart(a.org, r.org) || (a.org === r.org && apart(a.seat, r.seat))) }), null);
}

function beforeAfterVerdict({ before = null, after = null, word = null, lost = false, known = null, not = null, shared = false } = {}) {
  const readNames = (r) => !!(r && typeof r === 'object' && (r.seat || r.address));
  if (!readNames(after)) return shared ? 'ask' : 'same';
  if (readNames(before)) { const v = sameAccount(before, after); return v !== 'unproven' ? v : known && !lost && sameAccount(known, after) === 'same' ? 'same' : 'ask'; }
  if (not && sameAccount(not, after) === 'same') return 'ask';
  const w = addressOf(word), k = known ? sameAccount(known, after) : null;
  if (w) return after.address && w === after.address && (!shared || (k === 'same' && !lost)) && k !== 'different' ? 'same' : 'ask';
  if (k) return k === 'same' && !lost ? 'same' : 'ask';
  return lost || shared ? 'ask' : 'same';
}

module.exports = { identityRecordOf, sameAccount, completedBefore, rememberedBefore, agreedRecord, beforeAfterVerdict };
