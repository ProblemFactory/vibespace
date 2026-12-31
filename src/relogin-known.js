'use strict';
/**
 * WHO A ROW's OWN SIGN-IN IS, AS IT WAS PROVED (2.369.468) — the file `.signin-<row>` beside the row's usage reading: ONE writer, ONE reader, here. A person who signs in again on a row is asked «the same
 * account?» only where nobody knows; this is what the hub knows. Two proofs, each of ONE sign-in, and each kept with that sign-in's own mark, its deadline (src/accounts.js `loginTie`: a refresh keeps it,
 * a new sign-in brings another):
 *   the sign-in itself      when it is completed through VibeSpace its two files were written together, so its config names the address, the organisation and the person
 *   the vendor's own word   a person's ⟳ that sent THIS sign-in's token was told that token's organisation (src/usage-routes.js); one that sent another's (the machine's login, another row's) says that one's
 * WHY NOT THE READING's `orgEmail` / `orgUuid`: they say neither when they were read nor whose sign-in was sent. They stay in the file while its figures are renewed, for months; they may be another
 * sign-in's of the same address, gone since, or a stranger's, put into the folder and judged by nobody. Two attackers put another account's sign-in on a row with them, without a question.
 * A few sign-ins are kept (an answer taken back makes the row the earlier one's again); the row's tie says which of them counts. The ids stand where the reading's own stand, in this folder, never in the
 * accounts' file, a list or a line of the journal; the file is its owner's alone to read, and it is emptied when its row goes (`forget`).
 * …AND WHO A ROW WAS WHOSE SIGN-IN LEFT IT (`noteLeft`): another account's new sign-in was moved out, so the row's folder names nobody, and the next press took whatever came. Of a row signed in before this
 * version nothing is proved: what its folder named at that press is kept as `left`. It is never a proof (`provedOf` does not know it): it is only what a new sign-in is compared with, where the folder names nobody.
 *   a word = { login, at, email, orgId, org, seat, left? }
 */
const path = require('path');
const KEPT = 4;
const nameOf = (key) => '.signin-' + String(key).replace(/[^\w.-]/g, '_');
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const cacheOf = () => require('./usage-cache-write.js');   // required at the use, as window-stamp.js does (no cycle at load)

const dirOf = (dataDir) => path.join(dataDir, 'usage-cache');

function wordsOf(dataDir, key) {
  try { const j = cacheOf().readSidecar(path.join(dirOf(dataDir), nameOf(key))); return Array.isArray(j) ? j.filter((w) => w && typeof w === 'object' && Number.isFinite(w.login)) : []; } catch { return []; }
}
const put = (dataDir, key, words) => cacheOf().writeSidecar(dirOf(dataDir), nameOf(key), words.slice(0, KEPT));
/** what is known of the sign-in `login` (its deadline) on row `key`, proved or `left`, or null */
function knownOf(dataDir, key, login) {
  return (Number.isFinite(login) && wordsOf(dataDir, key).find((w) => w.login === login)) || null;
}
/** …and what is PROVED of it */
function provedOf(dataDir, key, login) { const w = knownOf(dataDir, key, login); return w && !w.left ? w : null; }
/** kept: an address AND an organisation, else nothing is (one address may stand in two organisations, two people in one). → whether it was written */
function noteProved(dataDir, key, { login, email, orgId, org = null, seat = null } = {}, at = Date.now()) {
  if (!dataDir || !key || !Number.isFinite(login) || !str(email) || !str(orgId)) return false;
  const w = { login, at, email: str(email), orgId: str(orgId), org: str(org), seat: str(seat) }, was = wordsOf(dataDir, key), had = was.find((x) => x.login === login);
  if (had && !had.left && ['email', 'orgId', 'org', 'seat'].every((f) => had[f] === w[f])) return true;
  return put(dataDir, key, [w, ...was.filter((x) => x.login !== login)]);
}
/** who the row was, by what its folder named as its own sign-in left it: an address, with its organisation where that is known. Never over a proof; and one told again without its organisation keeps the one
 *  that was known of that same sign-in (a question names an organisation by its name alone, never by its id) */
function noteLeft(dataDir, key, { login, email, orgId = null, org = null, seat = null } = {}, at = Date.now()) {
  if (!dataDir || !key || !Number.isFinite(login) || !str(email)) return false;
  const was = wordsOf(dataDir, key), had = was.find((x) => x.login === login); if (had && !had.left) return false;
  const of = !str(orgId) && had && had.orgId && String(had.email).toLowerCase() === str(email).toLowerCase() ? had : { orgId: str(orgId), org: str(org), seat: str(orgId) ? str(seat) : null };
  return put(dataDir, key, [{ login, at, email: str(email), orgId: of.orgId, org: of.org, seat: of.seat, left: true }, ...was.filter((x) => x.login !== login)]);
}
/** what was proved of `login` is contradicted: nothing is proved of it any more */
function disprove(dataDir, key, login) { const was = wordsOf(dataDir, key), rest = was.filter((x) => x.login !== login); return rest.length < was.length && put(dataDir, key, rest); }
/** a sign-in went from one row's folder into another's (a fold): its proof goes with it, and with nothing else */
function carryProof(dataDir, from, into, login) { const w = provedOf(dataDir, from, login); return !!w && noteProved(dataDir, into, w, w.at); }
/** the row is gone: its file names nobody any more */
function forget(dataDir, key) { return wordsOf(dataDir, key).length > 0 && put(dataDir, key, []); }
module.exports = { noteProved, noteLeft, provedOf, knownOf, disprove, carryProof, forget };
