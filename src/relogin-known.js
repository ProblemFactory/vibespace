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
 * accounts' file, a list or a line of the journal.
 *   a word = { login, at, email, orgId, org, seat }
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
/** what is proved of the sign-in `login` (its deadline) on row `key`, or null */
function provedOf(dataDir, key, login) {
  return (Number.isFinite(login) && wordsOf(dataDir, key).find((w) => w.login === login)) || null;
}
/** kept: an address AND an organisation, else nothing is (one address may stand in two organisations, two people in one). → whether it was written */
function noteProved(dataDir, key, { login, email, orgId, org = null, seat = null } = {}, at = Date.now()) {
  if (!dataDir || !key || !Number.isFinite(login) || !str(email) || !str(orgId)) return false;
  const w = { login, at, email: str(email), orgId: str(orgId), org: str(org), seat: str(seat) }, was = wordsOf(dataDir, key), had = was.find((x) => x.login === login);
  if (had && ['email', 'orgId', 'org', 'seat'].every((f) => had[f] === w[f])) return true;
  return cacheOf().writeSidecar(dirOf(dataDir), nameOf(key), [w, ...was.filter((x) => x.login !== login)].slice(0, KEPT));
}
module.exports = { noteProved, provedOf };
