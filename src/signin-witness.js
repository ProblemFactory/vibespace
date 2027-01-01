'use strict';
/**
 * B-dc3f (1) — A DATA FOLDER THAT IS NOT THE ONE AT THE START (主开发 r1772 / r1784, shape A + the opt-in declaration C).
 *
 * The data folder is fixed at <root>/data and git TRACKS data/bin, so «the folder is missing» can only mean «this is not the
 * folder the sign-in was set in»: a mount point whose mount is not there yet, a link to nowhere, a moved or replaced folder.
 * Today each reads data/auth.json as missing: a new instance, every door open, and the first sign-in written lays a new
 * table where the real one will return. The evidence comes in TWO HALVES:
 *   · THE FOLDER's OWN ID, inside it — data/instance.json {v, id, createdAt}, written once (the first start that finds none),
 *     never rewritten, never removed by the hub, never carried by the config export (a whole folder copied keeps it);
 *   · THE WITNESS, outside it — signin-<digest(root)>.json in the person's CLI index place, on its PERSISTENT rungs only
 *     (the home rung, or the var-tmp rung when the home is a network mount; never the RAM rung, never a throwaway hub's own
 *     root): {v, root, dataDir, id, setAt} — a fact and the folder's path, never a credential, never an address.
 * THE HOLD (only when the sign-in file is truly missing): a data folder that is a link to nothing; a witness whose id the
 * folder does not hold (no id file, or another id); a witness that is THERE and cannot be read (主开发 r2152 (a): a missing one
 * is «none», every other read is a hold). A folder that MOVES with its id file is the same folder (never held). BOTH persistent
 * places are read at a start (r2152 (b)); every copy found is kept and refreshed where it can be written (r2269), and
 * the witness is written again at each start (r2152 (c)).
 * THE DECLARATION (opt-in, set nowhere by default): VIBESPACE_SIGNIN=required — no password set, no single sign-on ⇒ held.
 * The threat is a MISTAKE (a late mount, a moved path), never an attacker on the machine. PURE but for the start's reads
 * (`startFactsSync`, the same moment the shipped code reads data/auth.json) and the one writer (`writeWitness` /
 * `removeWitness`, through replaceShredding: atomic, 0600, never through a link).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const LI = require('./local-index.js');
const SR = require('./store-read.js');   // 主开发 r3336: the id file's one read, answered by the store-read law
const { replaceShredding, replaceShreddingAsync } = require('./secret-file.js');

const V = 1;
const INSTANCE_FILE = 'instance.json';
const ID_RE = /^vi-[0-9a-f]{12}$/;
const { DECLARE_ENV } = require('./signin-table.js');   // the declaration's name — ONE spelling, in the table's shared law
const KINDS = Object.freeze(['folder', 'link', 'declared', 'checking', 'home', 'unchecked']);
/** 主开发 r2869 (2): the act a person at the machine takes to decide NOW while the network home is read or does not answer — an
 *  empty file of this name put in the data folder: that start reads no network home and goes on; the start removes the file */
const START_NEW = 'signin-start-new';
/** the CLI index's own digest of a root (src/server/local-index.js digestOf): one witness per installed root */
const digestOf = (root) => crypto.createHash('sha256').update(String(root || '')).digest('hex').slice(0, 12);
const witnessFileOf = (root) => `signin-${digestOf(root)}.json`;
const isAbs = (p) => typeof p === 'string' && p.startsWith('/');

/** the id file's SHAPE (store-read's `valid`): an object whose id is an instance id */
const instanceValid = (o) => !!o && typeof o === 'object' && !Array.isArray(o) && ID_RE.test(o.id);
/** where the id file's torn bytes are kept aside (the store-read hold's `aside`): instance.json.corrupt-<mark>, beside it */
const idAsideOf = (file, mark) => `${file}.corrupt-${mark}`;
/** data/instance.json's text → {id, createdAt} | null (a damaged or foreign file is no id) */
function instanceOf(text) {
  let o = null;
  try { o = JSON.parse(String(text)); } catch { return null; }
  return o && typeof o === 'object' && !Array.isArray(o) && ID_RE.test(o.id) ? idOf(o) : null;
}
/** a new folder's id; `first`: this folder was new with a version that asks a browser for a code at its first opening (src/first-open.js): said here for good, so a lost record of the code opens nothing */
function newInstance({ randomBytes = crypto.randomBytes, now = Date.now, first = false } = {}) { return { v: V, id: 'vi-' + randomBytes(6).toString('hex'), createdAt: now(), ...(first ? { first: 1 } : {}) }; }
/** the id as its readers hold it */
const idOf = (o) => ({ id: o.id, createdAt: Number(o.createdAt) || null, ...(o.first ? { first: true } : {}) });
/** the witness's text → its doc when it is THIS root's and THIS folder's, else null (another root's file is no witness here) */
function witnessOf(text, { root, dataDir } = {}) {
  let o = null;
  try { o = JSON.parse(String(text)); } catch { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== V || !ID_RE.test(o.id)) return null;
  if (o.root !== root || o.dataDir !== dataDir) return null;
  return { v: V, root: o.root, dataDir: o.dataDir, id: o.id, setAt: Number(o.setAt) || null };
}
/** the witness's doc: FOUR facts (and its version) — nothing else is ever written */
const witnessDoc = ({ root, dataDir, id, now = Date.now }) => ({ v: V, root, dataDir, id, setAt: now() });

/**
 * THE WITNESS's PLACE (law 4): the person's CLI index ladder (LI.indexPlaceOf — the one the CLI uses), its PERSISTENT rungs
 * only. A throwaway or test hub (`throwaway` = THE ONE TEST's answer, src/server/throwaway-root.js) takes its own-root rung there — inside its data
 * folder — so it keeps no witness and reads none of the person's place. → {dir, via, why} | {dir: null, why}
 */
function placeOf({ root, home = '', uid = null, mountinfo = '', xdgRuntimeDir = '', varTmp = undefined, throwaway = false, lstat = null, readlink = null, facts = null } = {}) {   // varTmp: the ladder's own default
  if (throwaway) return { dir: null, why: `a ${throwaway} hub keeps no sign-in witness and reads none of the person's place` };
  const p = LI.indexPlaceOf({ home, uid, mountinfo, xdgRuntimeDir, varTmp, own: null, lstat, readlink, facts });
  if (!p.dir) return { dir: null, why: p.why };
  if (p.via !== 'home' && p.via !== 'var-tmp') return { dir: null, why: `the only place left is ${p.dir} (${p.via}): it does not outlive a restart, so no witness is kept` };
  return { dir: p.dir, via: p.via, why: p.why };
}

/**
 * THE PLACES READ at a start (主开发 r2152 (b)): the ladder's two persistent rungs, each asked on its own, so a witness written in
 * one is found from the other (a home mount late at this start, a rung refused then allowed). The ladder's own judgement of each:
 * a rung that lands on a network mount or loops is never read; for a READ a folder open to others is still the person's own
 * (a symlink someone made, another uid's folder: never read). A throwaway hub reads none. → [dir]
 */
function readPlacesOf({ home = '', uid = null, mountinfo = '', varTmp = undefined, throwaway = false, lstat = null, readlink = null, facts = null } = {}) {
  if (throwaway) return [];
  const readFacts = typeof facts === 'function' ? (p) => { const f = facts(p); return f && f.exists && Number.isInteger(f.mode) ? { ...f, mode: f.mode & ~0o077 } : f; } : facts;
  const ask = (h) => LI.indexPlaceOf({ home: h, uid, mountinfo, xdgRuntimeDir: '', varTmp, own: null, lstat, readlink, facts: readFacts });
  const out = [], h = ask(home), v = ask('');
  if (h.dir && h.via === 'home') out.push(h.dir);
  if (v.dir && v.via === 'var-tmp') out.push(v.dir);
  return out;
}
/** ONE witness file read (主开发 r2152 (a)): nothing there ⇒ null («none»); THERE and unreadable (a read error, a text that is
 *  not this root's folder's witness) ⇒ {file, unread} — it holds, never «none»; else {file, doc} */
function witnessAt(file, { root, dataDir }) {
  let text;
  try { text = fs.readFileSync(file, 'utf-8'); } catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? null : { file, unread: `it cannot be read (${(e && e.code) || 'an error'})` }; }
  const doc = witnessOf(text, { root, dataDir });
  return doc ? { file, doc } : { file, unread: 'its text is not this folder\'s witness' };
}

/**
 * THE NETWORK HOME (主开发 r2780 (2) H1, r2869): the home rung's folder when the ladder refused it because it LANDS ON A NETWORK
 * MOUNT — where the home outlives a restart, so does the witness: its copy there is read and written ONLY through a worker thread
 * (the hub's SafeFs pool, a deadline an ask), never on the loop. Judged by the mount table before any lstat (landedPathOf): nothing
 * under the mount is touched here. A throwaway hub has none. → dir | null
 */
function netHomeOf({ home = '', uid = null, mountinfo = '', varTmp = undefined, throwaway = false, lstat = null, readlink = null, facts = null } = {}) {
  if (throwaway || !String(home).startsWith('/')) return null;
  const p = LI.indexPlaceOf({ home, uid, mountinfo, xdgRuntimeDir: '', varTmp, own: null, lstat, readlink, facts });
  const t = (p.tried || []).find((x) => x.via === 'home');
  return t && LI.landedPathOf(t.dir, { lstat, readlink, mountinfo }).blocked ? t.dir : null;
}
/** THE NETWORK HOME's ANSWER (PURE), from the witness worker's read (src/signin-witness-worker.js netRead) — {result} or {error}.
 *  EVERY entry it makes is MARKED `net: true` (round wom600meg's must): no synchronous writer or remover ever takes it.
 *  nothing there ⇒ answered, none; a copy the worker judged unreadable (not a plain file, over the size bound: r3030 (c)), an fs
 *  error the read itself answered (EACCES, EPERM…) or a text that is not this folder's witness ⇒ answered, unread (it holds);
 *  a network road that went quiet (ESTALE, EIO, a timed-out or unreachable host: r3030 (d)), a deadline, a refused or a dead
 *  pool ⇒ NOT answered (asked again, like silence) */
const NET_SILENT = new Set(['ESTALE', 'EIO', 'ETIMEDOUT', 'EHOSTDOWN', 'EHOSTUNREACH', 'ENETDOWN', 'ENETUNREACH', 'ENOTCONN', 'ECONNRESET', 'ECONNREFUSED']);
function netAnswerOf({ result = null, error = null } = {}, { root, dataDir } = {}) {
  if (error) {
    const code = String((error && error.code) || '');
    if (code === 'ENOENT' || code === 'ENOTDIR') return { answered: true, found: null };
    if (/^E[A-Z]+$/.test(code) && !error.status && !NET_SILENT.has(code)) return { answered: true, found: { file: error.file || null, net: true, unread: `it cannot be read (${code})` } };
    return { answered: false, why: String((error && error.message) || error).slice(0, 200) };
  }
  if (!result || typeof result !== 'object') return { answered: false, why: 'no answer from the witness worker' };
  if (result.machineUnknown) {   // 主开发 r3351: this machine's own id could not be read — its copy cannot be named: NO answer (asked again), never «none»
    const u = result.machineUnknown;
    return { answered: false, machine: String(u.file || ''), why: `this machine's own id (${u.file}) could not be read (${u.code}), so its sign-in witness on the home folder cannot be named` };
  }
  if (result.none) return { answered: true, found: null };
  if (result.code) {   // the worker's read failed on a NAMED copy: a quiet network road is silence; a refusal the read answered holds it
    const code = String(result.code);
    if (NET_SILENT.has(code) || !/^E[A-Z]+$/.test(code)) return { answered: false, why: `${code} reading ${result.file}` };
    return { answered: true, found: { file: result.file, net: true, unread: `it cannot be read (${code})` } };
  }
  if (result.unread) return { answered: true, found: { file: result.file, net: true, unread: String(result.unread) } };
  const doc = witnessOf(result.text, { root, dataDir });
  return { answered: true, found: doc ? { file: result.file, net: true, doc, shape: result.shape || null } : { file: result.file, net: true, unread: 'its text is not this folder\'s witness' } };
}

/**
 * THE VERDICT (PURE). `auth` = 'present' | 'missing' (truly: nothing at the path) | 'held' (the shipped hold);
 * `dataLink` = 'dangling' | null; `instance` = {id} | null; `found` = the witness files read ([{file, doc} | {file, unread}],
 * both places) — or, for a PURE ask, `witness` = this root's doc | null.
 * → {hold: null | {kind, why, files, unread?}}: `files` = every witness file there, so the act that leaves a hold names them
 * ALL (主开发 r2152: a link hold with a witness is left by deleting the witness too). Only a truly missing sign-in file can be
 * held here: a file that is there decides by itself.
 */
function verdictOf({ auth = 'present', dataLink = null, instance = null, idUnread = null, witness = null, found = null, dataDir = '' } = {}) {
  // 主开发 r2780 (2) H2: a sign-in file that is THERE and says «off» (no password record) is judged too — a folder that is not
  // the one the witness saw never opens the instance by saying «off»; a file that holds a password decides by itself
  if (auth !== 'missing' && auth !== 'off') return { hold: null };
  const all = Array.isArray(found) ? found : (witness ? [{ file: null, doc: witness }] : []);
  const files = all.map((w) => w.file).filter(Boolean);
  if (auth === 'missing' && dataLink === 'dangling') return { hold: { kind: 'link', why: `the data folder ${dataDir} is a link to a place that is not there`, files } };
  const off = auth === 'off' ? '; its own sign-in file says sign-in is off' : '';
  // 主开发 r3336: THE FOLDER's OWN ID FILE UNREAD (any failed read but ENOENT, or torn bytes not yet kept aside) with a witness of ANY id
  // anywhere ⇒ HELD by that name — never «holds no id», whose act (deleting the witness) would open it; with no witness the id decides nothing
  if (idUnread && all.length) return { hold: { kind: 'folder', idUnread: true, idFile: idUnread.file, why: `the data folder's own id file ${idUnread.file} cannot be read (${idUnread.code}), so it cannot be known whether the data folder ${dataDir} is the one its sign-in was set in${off}`, files } };
  const unread = all.find((w) => w.unread);
  if (unread) return { hold: { kind: 'folder', unread: true, ...(unread.net ? { net: true } : {}), why: `the sign-in witness ${unread.file} is there but ${unread.unread}, so it cannot be known whether the data folder ${dataDir} is the one its sign-in was set in${off}`, files } };
  const other = all.find((w) => w.doc && (!instance || instance.id !== w.doc.id));
  if (other) {
    return { hold: { kind: 'folder', why: `the data folder ${dataDir} is not the one this instance's sign-in was set in (${instance ? `it holds the id ${instance.id}, the sign-in was set in ${other.doc.id}` : `it holds no id; the sign-in was set in ${other.doc.id}`})${off}`, files } };
  }
  return { hold: null };
}
/** 主开发 r2780 (2) H2: does a copy found name ANOTHER folder (or none can be read, or this folder held no id at the start)? —
 *  then no START writes or removes a witness copy (a person's act in the product still does) */
const foreignAt = (found, startId) => (found || []).some((w) => !w.doc || !startId || w.doc.id !== startId);
/** THE DECLARATION (opt-in): `VIBESPACE_SIGNIN=required` and no password, no env password, no single sign-on ⇒ held */
const declaredOf = (env) => !!env && String(env[DECLARE_ENV] || '').trim().toLowerCase() === 'required';
/** THE DECLARATION's CELL — ONE implementation; the plain form (src/auth.js: declared = its env) and the piped form (src/interface/signin.js:
 *  declared = its start line's `declared`) both call it, nothing of it is written twice (主开发 r3629 must 5; r2152 (d)):
 *    declared (the declaration stands), set (a password hash in the table), userSet (the page turned the sign-in off earlier), offered
 *    (the start offers a password: the env's / the line's, or a generated one), sso (single sign-on on)
 *  → keepOff: the page's «off» stands, the start's road writes nothing · clearUserSet: under the declaration with no password the «off»
 *    GIVES WAY to the offered password, so the held words' act («set VIBESPACE_PASSWORD and restart») lifts the hold · hold: {why, kind}
 *    after the road, when declared with no password and no single sign-on · turnOff: the page's turn-off refused by name under it */
function declaredCell({ declared = false, set = false, userSet = false, offered = false, sso = false } = {}) {
  const noPw = !!declared && !set;
  return {
    keepOff: !!userSet && !noPw,
    clearUserSet: noPw && !!userSet && !!offered,
    hold: noPw && !sso ? { why: `${DECLARE_ENV}=required is set and no password is set`, kind: 'declared' } : null,
    turnOff: declared ? { code: 'signin-required', why: `${DECLARE_ENV}=required is set for this VibeSpace: its sign-in cannot be turned off here — remove that setting and restart first` } : null,
  };
}

/**
 * THE START's FACTS — read once, beside the shipped read of data/auth.json: the folder (a link to nothing?), its id file, the
 * witness's place and the witness. `throwaway` = THE ONE TEST's answer (src/server/throwaway-root.js, asked by server.js at the
 * boot): UNSAID ⇒ throwaway (no witness read or written) — the person's place is touched only for a hub said to be installed.
 */
function startFactsSync({ dataDir, root = path.dirname(dataDir), home = os.homedir(), uid = typeof process.getuid === 'function' ? process.getuid() : null, env = process.env, mountinfo = null, xdgRuntimeDir = env.XDG_RUNTIME_DIR || '', varTmp = undefined, throwaway = 'unsaid' } = {}) {
  let dataLink = null;
  try { if (fs.lstatSync(dataDir).isSymbolicLink()) { try { fs.statSync(dataDir); } catch (e) { if (e && e.code === 'ENOENT') dataLink = 'dangling'; } } } catch { }
  // 主开发 r3336: THE ID FILE UNDER THE STORE-READ LAW — its ONE read answered by src/store-read.js: data | missing (ENOENT) | unreadable
  // (any other failed read) | corrupt (torn bytes). Only «data» is an id; «missing» is no id; the other two are NO ANSWER (src/auth.js holds it)
  let instance = null, read;
  try { read = { text: fs.readFileSync(path.join(dataDir, INSTANCE_FILE), 'utf-8') }; } catch (e) { read = { error: e || Object.assign(new Error('an error'), { code: 'an error' }) }; }
  const instanceAnswer = SR.storeAnswer(read, { valid: instanceValid });
  if (instanceAnswer.state === 'data') instance = idOf(instanceAnswer.value);
  const tw = throwaway;
  const mi = mountinfo != null ? mountinfo : (() => { try { return fs.readFileSync('/proc/self/mountinfo', 'utf-8'); } catch { return ''; } })();
  const lstat = (p) => { try { return { symlink: fs.lstatSync(p).isSymbolicLink() }; } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; } };
  const facts = (p) => { try { const st = fs.lstatSync(p); return { exists: true, symlink: st.isSymbolicLink(), dir: st.isDirectory(), uid: st.uid, mode: st.mode & 0o7777 }; } catch { return { exists: false }; } };
  const ask = { root, home, uid, mountinfo: mi, xdgRuntimeDir, varTmp, throwaway: tw, lstat, readlink: (p) => fs.readlinkSync(p), facts };
  const place = placeOf(ask);
  const file = place.dir ? path.join(place.dir, witnessFileOf(root)) : null;   // where the one writer writes
  // r2152 (b): both read; r2436 (3): each copy says whether its folder takes a WRITE (the rung law, unmasked) — a folder the read
  // allows and the write refuses keeps its copy as it is (read, and named by the act), never rewritten nor warned about at each start
  const found = readPlacesOf(ask).map((d) => witnessAt(path.join(d, witnessFileOf(root)), { root, dataDir })).filter(Boolean)
    .map((w) => ({ ...w, writable: LI.rungFolderOf(facts(path.dirname(w.file)), { uid, dir: path.dirname(w.file) }).ok }));
  const own = found.find((w) => w.file === file && w.doc) || found.find((w) => w.doc);
  // 主开发 r2780 (2) H1: the network home (its copy is the worker's to read) and the person's start-new file (r2869 (2))
  const netHome = netHomeOf(ask);   // its copy is named and touched by the witness worker alone (src/signin-witness-worker.js)
  const startNew = facts(path.join(dataDir, START_NEW)).exists === true;
  return { root, dataDir, dataLink, instance, instanceAnswer, idUnread: null, throwaway: tw, place, file, witness: own ? own.doc : null, found, declared: declaredOf(env), uid, netHome, startNew };
}

/** data/instance.json, written ONCE (a start that finds none and is not held) → the id */
function ensureInstance(dataDir, current, { first = false } = {}) {
  if (current && current.id) return current;
  const doc = newInstance({ first });
  replaceShredding(path.join(dataDir, INSTANCE_FILE), JSON.stringify(doc));
  return idOf(doc);
}
/** THE ONE WRITER's two acts: the witness written (its 0700 folder made) or removed. Throws; the caller says it once. */
function writeWitness({ place, file, root, dataDir, id, uid = null }) {
  if (!place || !place.dir || !file || !id) return false;
  fs.mkdirSync(place.dir, { recursive: true, mode: 0o700 });
  const st = fs.lstatSync(place.dir);
  const law = LI.rungFolderOf({ exists: true, symlink: st.isSymbolicLink(), dir: st.isDirectory(), uid: st.uid, mode: st.mode & 0o7777 }, { uid, dir: place.dir });
  if (!law.ok) throw new Error(law.why);
  replaceShredding(file, JSON.stringify(witnessDoc({ root, dataDir, id })));
  return true;
}
/** THE ONE WRITER's CHOICE (PURE — the plain form's `_syncWitness` rule, said once here for the piped form's interface): a password set
 *  ⇒ written at the ladder's place and at every LOCAL copy whose folder takes a write; none ⇒ every local copy removed — but at a
 *  START whose folder held another id or none, every copy is kept (`foreignAt`). A network copy is never the local writer's */
function writePlan({ set = false, place = null, file = null, found = [], atStart = false, startId = null } = {}) {
  const local = (found || []).filter((w) => !w.net);
  if (set) return { write: [...new Set([...(place && place.dir && file ? [file] : []), ...local.filter((w) => w.writable !== false).map((w) => w.file)])], remove: [], kept: false };
  if (atStart && foreignAt(found, startId)) return { write: [], remove: [], kept: local.length > 0 };
  return { write: [], remove: local.map((w) => w.file), kept: false };
}
/** THE ONE WRITER's ACTS OFF THE LOOP (主开发 r3433: the piped form's interface makes no synchronous disk call once it listens) — the
 *  same doc and the same rung law as `ensureInstance` / `writeWitness` / `removeWitness`, through the async replace. The id is minted
 *  ONLY where nothing is there (ENOENT): a file that is THERE and could not be read is never written over (主开发 r3336's law) → the id, or null */
async function ensureInstanceAsync(dataDir, current, { first = false } = {}) {
  if (current && current.id) return current;
  const file = path.join(dataDir, INSTANCE_FILE);
  try { await fs.promises.lstat(file); return null; } catch (e) { if (!e || e.code !== 'ENOENT') return null; }
  const doc = newInstance({ first });
  await replaceShreddingAsync(file, JSON.stringify(doc));
  return idOf(doc);
}
async function writeWitnessAsync({ place, file, root, dataDir, id, uid = null }) {
  if (!place || !place.dir || !file || !id) return false;
  await fs.promises.mkdir(place.dir, { recursive: true, mode: 0o700 });
  const st = await fs.promises.lstat(place.dir);
  const law = LI.rungFolderOf({ exists: true, symlink: st.isSymbolicLink(), dir: st.isDirectory(), uid: st.uid, mode: st.mode & 0o7777 }, { uid, dir: place.dir });
  if (!law.ok) throw new Error(law.why);
  await replaceShreddingAsync(file, JSON.stringify(witnessDoc({ root, dataDir, id })));
  return true;
}
async function removeWitnessAsync({ file }) {
  if (!file) return false;
  try { await fs.promises.unlink(file); return true; } catch (e) { if (e && e.code === 'ENOENT') return false; throw e; }
}
function removeWitness({ file }) {
  if (!file) return false;
  try { fs.unlinkSync(file); return true; } catch (e) { if (e && e.code === 'ENOENT') return false; throw e; }
}

module.exports = { declaredCell, writePlan, ensureInstanceAsync, writeWitnessAsync, removeWitnessAsync, V, INSTANCE_FILE, ID_RE, instanceValid, idAsideOf, DECLARE_ENV, KINDS, START_NEW, netHomeOf, netAnswerOf, digestOf, witnessFileOf, instanceOf, newInstance, idOf, witnessOf, witnessDoc, placeOf, readPlacesOf, witnessAt, verdictOf, foreignAt, declaredOf, startFactsSync, ensureInstance, writeWitness, removeWitness };
