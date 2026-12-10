'use strict';
/**
 * ROW B-456e U1 — THE HUB's OWN MARK, A STORED ID MADE TRUE BY A CLAIM (主开发 r9826 / r9829; the design read wf_33796400-7b0).
 *
 * THE FACT (lane bl-vault's read, r9810): the browser keeper's per-USER places (the short socket folder, the attach road's folder,
 * the home's driver root, every profile's Chrome folder, the launch mark) are told apart between two hubs of one user only by the
 * random profile ids and browser keys — and a hub started from a COPY of another's data folder shares every id and every record:
 * its boot re-owned, closed and ended the first hub's live browsers by the copied records' pids.
 *
 * THE MARK: an id minted ONCE into the data folder (`<data>/browser-env/hub-id.json`, with the real path it last ran at) — it moves
 * with the folder — made TRUE by a CLAIM in the home the keeper is HANDED (`<home>/.vibespace/hubs/<id>.json`: the claimant's real
 * path and its pid + start), never a home read inside the keeper (a suite's keeper never writes under a real home). ONE verdict at
 * the keeper's load, before any record is used:
 *   mine     no claim, or its holder gone and its path is MINE (a restart; the first start after the update)
 *   twice    its holder ALIVE at MY path: one data folder started twice — the second keeper holds its registry unread, by name
 *   copy     its holder ALIVE at ANOTHER path: a copy beside a live hub — this folder takes a NEW id before any record is read
 *   away     its holder gone (or the id file names another path) at ANOTHER path — the old place is read once, OFF the loop:
 *              no data folder there names this id ⇒ a MOVE (the claim retaken, the id kept)
 *              one does                        ⇒ THE DOUBT (nothing held is touched; the person answers: a move, or a copy)
 *              not read                        ⇒ held, read again
 * NO CLAIM IS NEVER A REFUSAL TO START A BROWSER: a keeper handed no home, or whose home cannot be written, works as the release did
 * (the reason said once) — only `twice` holds the registry, and only a holder PROVEN alive at this very path makes it.
 *
 * PURE but for the small reads/writes below (each a seam a suite hands in: `io`).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ID_FILE = 'hub-id.json';                          // under <data>/browser-env (the keeper's CONFIG_DIR)
const CLAIM_REL = path.join('.vibespace', 'hubs');      // under the HANDED home
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
/** «h» + 10 base32 (50 bits): no profile id (bp-), browser key (bk-), human key (hu-) or child key has this shape. */
const HUB_ID_RE = /^h[a-z2-7]{10}$/;
const SMALL_MAX = 4096;                                 // an id file or a claim larger than this is not ours
const OLD_PLACE_MS = 5000;                              // the old place's read, off the loop, bounded (a dead mount answers nothing)

function isHubId(v) { return typeof v === 'string' && HUB_ID_RE.test(v); }
/** A new id from 7 random bytes (56 bits read, 50 kept). */
function mintHubId(bytes = crypto.randomBytes(7)) {
  let val = 0n, out = '';
  for (const b of bytes) val = (val << 8n) | BigInt(b);
  for (let i = 0; i < 10; i++) out += B32[Number((val >> BigInt(5 * (9 - i) + 6)) & 31n)];
  return 'h' + out;
}
const idFileOf = (configDir) => path.join(String(configDir), ID_FILE);
const claimFileOf = (home, id) => path.join(String(home), CLAIM_REL, `${id}.json`);

/** One small JSON file, synchronously (the keeper's load is synchronous today: the registry read beside it) — the census row names
 *  why: two small local files at the load, at most 4 KB each. → {state: 'data', value} | {state: 'missing'} | {state: 'unreadable', why} */
function readSmallSync(file) {
  try {
    const st = fs.statSync(file);
    if (!st.isFile() || st.size > SMALL_MAX) return { state: 'unreadable', why: `not a small file (${st.size} bytes)` };
    return { state: 'data', value: JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch (e) { return e && e.code === 'ENOENT' ? { state: 'missing' } : { state: 'unreadable', why: String((e && e.message) || e).slice(0, 200) }; }
}
/** THE MARK's FILE written (the keeper's load, once a data folder's life; a copy and a proven move write it again): its folder, then
 *  the tree's ONE synced write (src/fd-close.js renameSynced: the temp written and synced, then renamed) — on disk before any record
 *  is stamped */
function writeIdFile(configDir, doc) {
  fs.mkdirSync(String(configDir), { recursive: true, mode: 0o700 });
  const f = idFileOf(configDir);
  require('./fd-close.js').renameSynced(`${f}.tmp-${crypto.randomBytes(4).toString('hex')}`, f, Buffer.from(JSON.stringify(doc)), { mode: 0o600, where: 'the hub mark' });
  return f;
}
/** THE CLAIM written in the HANDED home. Made with an exclusive create when there is none. An existing claim is RETAKEN only when its
 *  holder is gone or is this very process (read first: a live other holder wins → `claim_held`), and a retake is READ BACK (two retakes
 *  at the same moment: the one whose claim is not read back is told `claim_lost`, and its caller judges again). → the claim's file */
function writeClaim(home, id, doc, { alive = null } = {}) {
  const f = claimFileOf(home, id);
  fs.mkdirSync(path.dirname(f), { recursive: true, mode: 0o700 });
  try { fs.writeFileSync(f, JSON.stringify(doc), { flag: 'wx', mode: 0o600 }); return f; } catch (e) { if (!e || e.code !== 'EEXIST') throw e; }
  const cur = claimDocOf(readSmallSync(f));   // r10133 (d)
  if (cur && cur.pid !== doc.pid && typeof alive === 'function' && alive(cur.pid, cur.start) === true) throw Object.assign(new Error(`the claim is held by a live VibeSpace at ${cur.path}`), { code: 'claim_held', holder: cur });
  require('./fd-close.js').renameSynced(`${f}.tmp-${crypto.randomBytes(4).toString('hex')}`, f, Buffer.from(JSON.stringify(doc)), { mode: 0o600, where: 'the hub\'s claim' });
  const back = claimDocOf(readSmallSync(f));
  if (!back || back.pid !== doc.pid || String(back.start) !== String(doc.start)) throw Object.assign(new Error('the claim was retaken by another start at the same moment'), { code: 'claim_lost', holder: back });
  return f;
}
/** The id file's answer: `{id, path}` when it is ours, else null (with the read's state). */
function idDocOf(read) {
  const v = read && read.state === 'data' ? read.value : null;
  return v && typeof v === 'object' && isHubId(v.id) && typeof v.path === 'string' && v.path ? { id: v.id, path: v.path, ...(isHubId(v.prior) && v.prior !== v.id ? { prior: v.prior } : {}) } : null;   // 主开发 r10631: `prior` — the id a COPY shared with its original before it minted its own
}
/** The claim's answer: `{path, pid, start}` when it is a claim, else null. */
function claimDocOf(read) {
  const v = read && read.state === 'data' ? read.value : null;
  return v && typeof v === 'object' && typeof v.path === 'string' && v.path && Number.isInteger(v.pid) && v.pid > 0 ? { path: v.path, pid: v.pid, start: v.start == null ? null : v.start } : null;
}

/**
 * THE VERDICT (PURE). `here` = this data folder's real path · `idDoc` = the id file's answer (null: none yet) · `claim` = the claim's
 * answer (null: none; `false`: no home handed, or the claim could not be read — no claim is ever a refusal) · `holder` = is the
 * claim's holder alive: true (proven: that very process) | false (gone) | null (cannot be told: no process facts) · `self` = the
 * holder IS this process (a load again in the same process).
 * → {kind: 'new'|'mine'|'twice'|'copy'|'away', id, oldPath?, why}
 */
function hubVerdict({ here, idDoc = null, claim = null, holder = null, self = false } = {}) {
  if (!idDoc) return { kind: 'new', id: null, why: 'the first start of this data folder under the hub mark: a new id is minted' };
  const id = idDoc.id;
  if (claim && claim.path === here) {
    if (holder === true && !self) return { kind: 'twice', id, why: `this data folder is in use by VibeSpace pid ${claim.pid}` };
    return { kind: 'mine', id, why: self ? 'this process holds the claim' : holder === null ? 'its holder cannot be told alive at this very path (no process facts): never a refusal' : 'its holder is gone: a restart' };
  }
  if (claim && claim.path !== here) {
    if (holder === true) return { kind: 'copy', id, oldPath: claim.path, why: `the VibeSpace at ${claim.path} (pid ${claim.pid}) holds this id and runs` };
    return { kind: 'away', id, oldPath: claim.path, why: holder === null ? `the id was last claimed at ${claim.path}, by a process that cannot be told alive` : `the id was last claimed at ${claim.path}, by a process that is gone` };
  }
  // no claim answered (none yet, no home handed, or unread): the id file's own path is the witness
  if (idDoc.path !== here) return { kind: 'away', id, oldPath: idDoc.path, why: `this data folder last ran at ${idDoc.path}` };
  return { kind: 'mine', id, why: claim === false ? 'no claim (no home handed, or its claim unread): this data folder last ran here' : 'no claim yet: this data folder last ran here' };
}

/**
 * The OLD PLACE, read once, OFF the loop, bounded (`OLD_PLACE_MS`): does a data folder there still name this id?
 * → 'gone' (no id file there, or another id: the folder MOVED) | 'holds' (it names this id: a COPY or a leftover — the doubt) |
 *   'unread' (an error other than «not there», or no answer in the bound: held, read again)
 */
async function oldPlace(oldPath, id, { configRel = 'browser-env', boundMs = OLD_PLACE_MS, fsp = fs.promises, hereFile = null } = {}) {
  const file = path.join(String(oldPath), configRel, ID_FILE);
  let timer = null;
  const late = new Promise((res) => { timer = setTimeout(() => res({ answer: 'unread', why: `the old place did not answer within ${Math.round(boundMs / 1000)} s` }), boundMs); if (timer && timer.unref) timer.unref(); });
  const read = (async () => {
    try {
      const st = await fsp.stat(file);
      // r10133 (a): the SAME file reached by the old path (a link the move left, or the same folder by another path) is this folder
      // itself — a MOVE, never the doubt: judged by the file's device and inode, never by its path string
      if (hereFile) { let h = null; try { h = await fsp.stat(hereFile); } catch { h = null; } if (h && h.dev === st.dev && h.ino === st.ino) return { answer: 'gone', why: `${oldPath} reaches this data folder itself (a link its move left): a move` }; }
      if (!st.isFile() || st.size > SMALL_MAX) return { answer: 'unread', why: 'its id file is not a small file' };
      const doc = idDocOf({ state: 'data', value: JSON.parse(await fsp.readFile(file, 'utf8')) });
      return doc && doc.id === id ? { answer: 'holds', why: `the data folder at ${oldPath} still names this id` } : { answer: 'gone', why: `the data folder at ${oldPath} names another id` };
    } catch (e) {
      if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) return { answer: 'gone', why: `no data folder at ${oldPath} names this id` };
      return { answer: 'unread', why: `the old place could not be read: ${String((e && e.message) || e).slice(0, 160)}` };
    }
  })();
  try { return await Promise.race([read, late]); } finally { clearTimeout(timer); }
}

/**
 * THE PROOF OF ONE RECORD (law (1) and (2), PURE over the facts handed in): is this local record THIS hub's?
 *   rec     the record (its stamp `hub`, its `launch`, its pid + starttime, its Chrome `browser`)
 *   myId    this hub's id after the verdict · `kind` the verdict's kind (a copy / the doubt adopt nothing unstamped)
 *   facts   { procless: true when this machine has no process facts at all;
 *             alive(pid, start) → true | false | null;  configOf(pid) → AGENT_BROWSER_CONFIG | null (null: not read);
 *             outputOf(pid) → the path its stdout names (its TEXT: whose, never a proof) | null;
 *             namesHere(path) → the path's WORDS name this data folder (its configured or its real path);
 *             sameOutput(pid, out) → true | false | null (null: not read yet — read off the loop at the start): the file its stdout
 *               holds open IS the file at this folder's place now (device + inode); asked only for a link whose words name this folder;
 *             configHere(cfgPath) → true | false | null (null: not read yet): the config names THIS folder by real path }
 *   THE ATTACH ROAD (主开发 r10248 (1)): a recorded process is this folder's when it holds open THE FILE at this folder's own place NOW —
 *   the same file, never the same name (no kernel word stripped), judged by the link's words first (r10448 (3)).
 *   THE DRIVER ROAD (主开发 r10448 M2): the daemon holds no file of this folder open; it is this folder's when THE RECORDED PROCESS (its
 *   number AND start, read alive) has an environment naming THIS folder's config, by real path. No file time is a proof. THE LIMIT (kb):
 *   a folder moved while its daemons run, a copy then put in its old place, and an update: an UNSTAMPED driver record is told apart by
 *   neither hub (the copy adopts nothing unstamped; the moved one finds its daemon naming the old place) — both set it aside with its End.
 * → {own: true, stamp: bool, foreign?, why} | {own: false, whose: 'another'|'unproven'|'pending', lineage?: {config?|output?}, why}
 * A record whose processes are all gone carries nothing to prove: it is this hub's (stamped), as the release kept it.
 */
/** THE ONE DECISION OF «SETTLED» (row B-456e U1; U3 reads it too, 主开发 r10240 (1)): this data folder IS where its mark says — «mine» (or
 *  a «new» mark minted here). Every other kind is UNSETTLED: «away» and «the doubt» (the folder is not where the mark says and the person
 *  has not said which it is: a hub started from a copy carries the original's id until the answer), «copy» (beside a live original),
 *  «twice» (the same folder in use). PURE. */
function settledKind(kind) { return kind === 'mine' || kind === 'new'; }
/** 主开发 r10448 M1 — THE ID THAT IS ITS OWN ALONE: a hub WRITES and BELIEVES its id beside the launch mark only while that id is held by
 *  no other hub: «mine», «new», and a COPY by either road — judged at its load (it mints a fresh id at once) or by the person's answer
 *  (becomeCopy makes it «mine»). «doubt», «away» and «twice» write none and believe none: there the id is SHARED with another place.
 *  NOT the record's proof (settledKind decides that: a copy still adopts nothing unstamped). PURE. */
function ownIdKind(kind) { return kind === 'mine' || kind === 'new' || kind === 'copy'; }
/** 主开发 r10773 MUST 2 — THE ONE VERDICT, under a folder KNOWN a copy (judged a copy at its load, or by the person's answer; in every later
 *  life by the id it shared, kept as `prior`): what an earlier life or another hub left, UNSTAMPED or stamped with that shared id, is told
 *  by its own process facts, never by the stamp (both folders held it) — the load, the answer «a copy», the answer «mine» and the reads'
 *  close all ask THIS function. The attach road: the link names THIS folder ⇒ THE SAME FILE decides (its Chrome holds open the file at this
 *  folder's own place: a moved original's holds its file in the MOVED folder, so the same file tells the two apart — this folder's own);
 *  another folder named ⇒ that VibeSpace's; none ⇒ not proven. The driver road: a config path cannot tell a moved original from this
 *  folder's own earlier life (THE LIMIT, r10639) ⇒ «not proven», never adopted on words; another folder named ⇒ that VibeSpace's; none,
 *  or not read ⇒ not proven (the path read off the loop first: foreign 'path'). PURE. */
function copyFactsProof(r, facts, pidLive, browserLive) {
  const why = isHubId(r.hub) ? 'stamped with the id this folder shared before it became a copy' : 'unstamped, under a copy';
  if (facts.procless) return { own: false, whose: 'unproven', why: `${why}; no process facts on this machine: not proven` };
  if (r.launch === 'attach') {
    const b = r.browser && Number.isInteger(r.browser.pid) && browserLive === true ? { pid: r.browser.pid, start: r.browser.starttime } : pidLive === true ? { pid: r.pid, start: r.starttime } : null;
    const out = b ? facts.outputOf(b.pid) : null;
    if (out == null) return { own: false, whose: 'unproven', why: `${why}; its output could not be read: not read is never proven` };
    if (typeof facts.namesHere === 'function' && facts.namesHere(out)) {
      const same = facts.sameOutput(b.pid, out, b.start);
      if (same === null) return { own: true, stamp: false, foreign: 'path', why: `${why}; its output names this folder: the file it holds open is read off the loop at this start` };
      if (same === true) return { own: true, stamp: true, why: `${why}; its Chrome holds open THE FILE at this folder's own place (a moved original's holds its file in the moved folder): this folder's own` };
      return { own: false, whose: 'unproven', why: `${why}; its output names this folder, but the file it holds open is not the one here now: not proven` };
    }
    return dataFolderOfLineage({ output: out }) ? { own: false, whose: 'another', lineage: { output: out }, why: `${why}; its Chrome writes into ${out}` } : { own: false, whose: 'unproven', why: `${why}; its output names no VibeSpace's data folder` };
  }
  if (pidLive !== true) return { own: false, whose: 'unproven', why: `${why}; its daemon's start was not recorded or could not be read` };
  const cfg = facts.configOf(r.pid);
  if (!cfg) return { own: false, whose: 'unproven', why: `${why}; its daemon's environment names no config, or could not be read` };
  const here = facts.configHere(cfg);
  if (here === null) return { own: true, stamp: false, foreign: 'path', why: `${why}; its config's real path is read off the loop at this start` };
  if (here === true) return { own: false, whose: 'unproven', why: `${why}, and its daemon names THIS folder's config: this folder's own from a doubt, or a moved original's from before its move (the limit) — not proven` };
  return dataFolderOfLineage({ config: cfg }) ? { own: false, whose: 'another', lineage: { config: cfg }, why: `${why}; its daemon names ${cfg}` } : { own: false, whose: 'unproven', why: `${why}; its daemon's config names no VibeSpace's data folder` };
}
function proofOf(rec, { myId, kind, facts, priorId = null }) {
  const r = rec || {};
  const hasPid = Number.isInteger(r.pid) && r.pid > 0, hasBrowser = !!(r.browser && Number.isInteger(r.browser.pid));
  const pidLive = hasPid ? facts.alive(r.pid, r.starttime) : false;
  const browserLive = hasBrowser ? facts.alive(r.browser.pid, r.browser.starttime) : false;
  const settled = settledKind(kind);
  // NOTHING ALIVE TO PROVE: the record stays as it was read — never set aside (nothing of it runs), its stamp as it is; an unstamped one is
  // STAMPED only under «mine» (under a copy or an unsure old place a stamp would hand the launch mark's door a record this hub never
  // proved), and one stamped by another VibeSpace keeps that stamp, so no door acts on it by identity (ownRec)
  // r10133 MUST 2: while the verdict is NOT settled (away, the doubt), a dead record stamped with THIS id is foreign too, as the unstamped
  // one is — the shared id proves nothing until a move is proven (releasePending lifts it) or the person answers
  if (pidLive === false && browserLive === false) return { own: true, stamp: settled && !isHubId(r.hub), foreign: (isHubId(r.hub) && r.hub !== myId) || !settled ? kind : null, why: 'its processes are gone: nothing to prove' };
  const copy = kind === 'copy' || isHubId(priorId);   // 主开发 r10773: a folder KNOWN a copy — at its load, or by the answer (its prior id kept)
  if (copy && isHubId(r.hub) && r.hub !== myId && r.hub === priorId) return copyFactsProof(r, facts, pidLive, browserLive);   // the shared stamp: by its facts
  if (isHubId(r.hub) && r.hub !== myId) return { own: false, whose: 'another', why: `stamped with another VibeSpace (${r.hub})` };
  if (isHubId(r.hub) && kind !== 'away') return { own: true, stamp: false, why: 'stamped with this hub' };
  if (copy && !isHubId(r.hub)) return copyFactsProof(r, facts, pidLive, browserLive);   // 主开发 r10773: unstamped under a copy — the one verdict
  if (!settled) return kind === 'copy' ? { own: false, whose: 'unproven', why: 'a copy beside a live VibeSpace adopts nothing unstamped' } : { own: false, whose: 'pending', why: 'held while the old place is unsure (nothing is adopted until a move is proven or the person answers)' };
  if (facts.procless) return { own: true, stamp: true, why: 'no process facts on this machine: adopted as the release adopts it, once, and stamped (a limit, in the kb)' };
  if (pidLive === true || pidLive === null) {   // alive, or its identity unreadable (no start recorded): the process's own fact decides
    if (r.launch === 'attach') {
      const out = facts.outputOf(r.pid);
      if (out == null) return { own: false, whose: 'unproven', why: 'its output could not be read: not read is never proven' };
      // 主开发 r10448 (3): judged by the link's own WORDS first — only a link naming this folder is followed to its file, and that read is
      // made off the loop (the keeper's path reads, bounded): until it is read the record is this hub's to act on by NO identity
      const same = typeof facts.namesHere === 'function' && !facts.namesHere(out) ? false : facts.sameOutput(r.pid, out, r.starttime);
      if (same === null) return { own: true, stamp: false, foreign: 'path', why: 'its output names this data folder: the file it holds open is read off the loop at this start' };
      if (same === true) return { own: true, stamp: true, why: 'its Chrome holds open the file at this data folder\'s own place (the same file, 主开发 r10248 (1))' };
      // r10133 (c): ANOTHER VibeSpace only when its output is a file under a data folder's browser-env; anything else (a pipe, a socket,
      // /dev/null, a path under no data folder) names no VibeSpace: unproven
      if (typeof facts.namesHere === 'function' && facts.namesHere(out)) return { own: false, whose: 'unproven', why: 'its output names this data folder, but the file it holds open is not the one here now (removed, or put back): unproven' };   // r10248 (1): a name is never the proof
      return dataFolderOfLineage({ output: out }) ? { own: false, whose: 'another', lineage: { output: out }, why: `its Chrome writes into ${out}` } : { own: false, whose: 'unproven', why: 'its output names no VibeSpace\'s data folder' };
    }
    const cfg = facts.configOf(r.pid);
    if (cfg == null) return { own: false, whose: 'unproven', why: 'its daemon\'s environment could not be read: not read is never proven' };
    if (!cfg) return { own: false, whose: 'unproven', why: 'its daemon names no launch config: no fact names its VibeSpace' };
    // 主开发 r10448 M2: THE TIME CLAUSE IS GONE — a file's time is no proof of whose a browser is (the hub itself rewrites that config at the
    // first call of every run). THE RECORDED PROCESS — its number AND its start, read alive — whose own environment names THIS folder's
    // config, compared by real path: by its words when they name this folder (its configured path or its real path, resolved once), else by
    // the real path of the folder it names, read off the loop at this start (null until read: this hub's to act on by NO identity meanwhile)
    if (pidLive !== true) return { own: false, whose: 'unproven', why: 'its daemon\'s start was not recorded or could not be read: not read is never proven' };
    const here = facts.configHere(cfg);
    if (here === null) return { own: true, stamp: false, foreign: 'path', why: 'its daemon names a config by another path: its real path is read off the loop at this start' };
    if (here === true) return { own: true, stamp: true, why: 'its daemon — its number and its start — names THIS data folder\'s config (by real path, 主开发 r10448 M2)' };
    return dataFolderOfLineage({ config: cfg }) ? { own: false, whose: 'another', lineage: { config: cfg }, why: `its daemon names ${cfg}` } : { own: false, whose: 'unproven', why: 'its daemon\'s config names no VibeSpace\'s data folder' };   // r10133 (c)
  }
  // its daemon gone (or unknown) and its Chrome alive: a driver-road Chrome carries no fact of its hub (the driver scrubs its env)
  return { own: false, whose: 'unproven', why: pidLive === null || browserLive === null ? 'its process cannot be told: unproven' : 'its Chrome runs with its daemon gone: no fact names its VibeSpace' };
}
/** 主开发 r10773 MUST 2 — ONE VERDICT, the reads' close too: a record the proof left waiting for its path read (foreign 'path') when the
 *  reads are OVER (each answered, its bound passed, or a storage root refused) is «not proven» — said HERE, never by a line of a caller's
 *  own (r10631 S1: not read is never proven). Whoever asks (the load, the answers, the reads' close) asks this one function. PURE. */
function recordProof(rec, opts = {}) {
  const v = proofOf(rec, opts);
  return v.foreign === 'path' && opts.readsOver === true ? { own: false, whose: 'unproven', why: 'its own process facts could not be read at this start: not read is never proven' } : v;
}

/** The other data folder a lineage names: `<data>/browser-env/…` ⇒ `<data>`; else null. */
function dataFolderOfLineage(lineage) {
  const p = lineage && (lineage.config || lineage.output);
  if (typeof p !== 'string' || !p.startsWith('/')) return null;
  const i = p.lastIndexOf(`${path.sep}browser-env${path.sep}`);
  return i > 0 ? p.slice(0, i) : null;
}

/** The identity a held record keeps aside (no door reads it: the words and the person's End only) and the fields it takes. */
const HELD_FIELDS = Object.freeze(['pid', 'starttime', 'browser', 'cdpUrl', 'cdpBrowser', 'cdpPort', 'forward', 'egress', 'endAtBoot', 'displaySession', 'socketDir', 'envPairs']);
/** Set a record aside (PURE on the object): its identity moves to `held`, it reads stopped. → the record */
function holdRecord(rec, { why, whose, other = null, at = Date.now() } = {}) {
  const held = { why: String(why || ''), whose: whose || 'unproven', other: other || null, at, state: rec.state, endedAt: rec.endedAt };
  for (const k of HELD_FIELDS) if (rec[k] !== undefined) { held[k] = rec[k]; delete rec[k]; }
  rec.held = held;
  if (rec.state !== 'stopped' && rec.state !== 'failed') rec.state = 'stopped';
  rec.endedAt = rec.endedAt || at;
  return rec;
}

/** 主开发 r11005 / r11015 — THE STAGED ANSWER's LIFE, ONE CLOSED TABLE AS DATA. A reply of the doubt's door speaks only of what is on disk
 *  at the moment it is sent. Its states against its events; in every cell: what is ON DISK, what is IN FORCE, what each waiting press is
 *  TOLD, what the NEXT START does, and the legs (test-hub-mark) that walk it — a cell with no leg is red by name. The keeper's replies are
 *  read from `tell` (answerReply). States: no-question (the doubt does not stand in this life and no answer came into force in it: the
 *  folder read its own at its load, or its mark not read); none (nothing staged, no press reading: the doubt stands); reading (a press
 *  reads which browsers are this hub's own: nothing of it staged); staged (staged in memory: its commit is the same synchronous step);
 *  writing (its write handed to the writer, not landed); in-force (landed, its step ran); replaced (a newer answer staged over it); late
 *  (its bound passed, its write still owed). A «not taken yet» speaks of the press's OWN answer, never «nothing changed»: an earlier
 *  press's staged answer may be on disk, and a start completes it (r11015). PURE. */
const ANSWER_LIFE = Object.freeze({
  states: Object.freeze(['no-question', 'none', 'reading', 'staged', 'writing', 'in-force', 'replaced', 'late']),
  events: Object.freeze(['press', 'second-press', 'landing', 'bound', 'hard-stop', 'start']),
  cells: Object.freeze({
    'no-question|press': { disk: 'no staged answer; the folder read its own at its load (or its mark not read)', force: 'no question', tell: 'no_doubt, no answer named — «There is no question standing about this data folder»: never «already answered» for a question nobody answered', start: 'what that load reads', legs: ['l-no-question'] },
    'no-question|second-press': { disk: 'no staged answer', force: 'no question', tell: 'no_doubt, no answer named, as the first', start: 'what that load reads', legs: ['l-no-question'] },
    'no-question|landing': { disk: 'no staged answer', force: 'no question', tell: 'nothing waits: nothing is staged, so nothing rides a landing', start: 'what that load reads', legs: ['l-no-question'] },
    'no-question|bound': { disk: 'no staged answer', force: 'no question', tell: 'nothing waits: the reply came at once', start: 'what that load reads', legs: ['l-no-question'] },
    'no-question|hard-stop': { disk: 'no staged answer', force: 'no question', tell: 'nothing waits', start: 'what that load reads', legs: ['l-no-question'] },
    'no-question|start': { disk: 'the folder read settled (its own path again, its old place gone, or a copy by its load); a question of an earlier doubt may stand open in For you', force: 'no question', tell: 'nothing waits — THE START CLOSES THE DOUBT\'s OPEN QUESTION, said in its own word («the doubt ended without an answer»); the away keeps it (its old place not read yet)', start: 'the question closed, said', legs: ['n-doubt-ended'] },
    'none|press': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'reads, then stages (no word yet)', start: 'the doubt', legs: ['a-staged'] },
    'none|second-press': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'with nothing staged a press is a first press', start: 'the doubt', legs: ['a-staged'] },
    'none|landing': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing waits: nothing staged rides a landing', start: 'the doubt', legs: ['b-staging'] },
    'none|bound': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing waits (a press still reading is the reading state\'s)', start: 'the doubt', legs: ['b-staging'] },
    'none|hard-stop': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing waits', start: 'the doubt as it stood', legs: ['b-staging'] },
    'none|start': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing waits', start: 'the doubt as it stood', legs: ['b-staging'] },
    'reading|press': { disk: 'the doubt as it stood: nothing of this press staged', force: 'the doubt', tell: 'reads the held records\' paths off the loop, under its bound (no word yet)', start: 'the doubt', legs: ['m-reading'] },
    'reading|second-press': { disk: 'the doubt as it stood: nothing of either staged', force: 'the doubt', tell: 'waits its turn behind the first one\'s reads (one staging at a time), then reads itself under its own bound', start: 'the doubt', legs: ['m-reading'] },
    'reading|landing': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing of it rides a landing: nothing of it is staged', start: 'the doubt', legs: ['m-reading'] },
    'reading|bound': { disk: 'the doubt as it stood — or an earlier press\'s staged answer, if its write landed (its own cells)', force: 'the doubt', tell: 'answer_still_reading — «Not taken yet: this answer is not written — this VibeSpace is still reading …»: of this answer only, never «nothing changed»', start: 'what is on disk', legs: ['m-reading'] },
    'reading|hard-stop': { disk: 'the doubt as it stood: nothing of it staged', force: 'the doubt', tell: 'the press is cut: it was told nothing', start: 'the doubt as it stood', legs: ['m-reading'] },
    'reading|start': { disk: 'the doubt as it stood: nothing of it staged', force: 'the doubt', tell: 'nothing waits', start: 'the doubt as it stood', legs: ['m-reading'] },
    'staged|press': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'a press while one is staged is a second press', start: 'the doubt', legs: ['d-replace'] },
    'staged|second-press': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'the second REPLACES it (one staging at a time); the first waits for the newer one\'s own landing', start: 'the doubt', legs: ['d-replace'] },
    'staged|landing': { disk: 'cannot: the staging and its commit are one synchronous step', force: 'the doubt', tell: 'the landing is the writing state\'s', start: 'the doubt', legs: ['sync-stage'] },
    'staged|bound': { disk: 'cannot: the staging and its commit are one synchronous step', force: 'the doubt', tell: 'the bound is the writing state\'s', start: 'the doubt', legs: ['sync-stage'] },
    'staged|hard-stop': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'the press is cut: it was told nothing', start: 'the doubt as it stood', legs: ['b-staging'] },
    'staged|start': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing waits', start: 'the doubt as it stood', legs: ['b-staging'] },
    'writing|press': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'a press while one is written is a second press', start: 'the doubt', legs: ['d-replace'] },
    'writing|second-press': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'the second REPLACES it: the first now waits for the newer one\'s own landing (replaced)', start: 'the doubt, or the older answer whole if its write lands first', legs: ['d-replace', 'e-replaced-stop'] },
    'writing|landing': { disk: 'the staged answer', force: 'the answer whole: its step (the id file, the claim, the releases and the stamps); then its tail (what came out of a hold is asked, committed, every page told)', tell: 'ok — taken (after its tail)', start: 'the answer whole', legs: ['walk-answers', 'j-never-ends'] },
    'writing|bound': { disk: 'the doubt as it stood — or an earlier press\'s staged answer, if its write landed (the one a start then completes)', force: 'the doubt', tell: 'answer_not_written — «Not taken yet: this answer is not written yet …»: of this answer only, never «nothing changed»', start: 'the doubt as it stood, or the earlier staged answer whole', legs: ['a-staged', 'e-replaced-stop'] },
    'writing|hard-stop': { disk: 'the doubt as it stood — or an earlier press\'s staged answer, if its write landed', force: 'the doubt', tell: 'the press is cut: it was told nothing', start: 'the doubt as it stood, or the earlier staged answer whole', legs: ['b-staging', 'e-replaced-stop'] },
    'writing|start': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'nothing waits', start: 'the doubt as it stood', legs: ['b-staging'] },
    'in-force|press': { disk: 'the answer (its staging landed, its step ran)', force: 'the answer', tell: 'no_doubt, the answer in force named — «This question is already answered: «It moved here» (or «It is a copy») is written and in force»', start: 'the answer whole', legs: ['k-no-doubt'] },
    'in-force|second-press': { disk: 'the answer', force: 'the answer', tell: 'no_doubt, the answer in force named, as the first', start: 'the answer whole', legs: ['k-no-doubt'] },
    'in-force|landing': { disk: 'the answer applied (the staged answer off the registry)', force: 'the answer', tell: 'told already', start: 'the answer whole', legs: ['walk-answers'] },
    'in-force|bound': { disk: 'the answer', force: 'the answer', tell: 'told already (ok)', start: 'the answer whole', legs: ['walk-answers'] },
    'in-force|hard-stop': { disk: 'the staged answer, or the answer applied', force: 'the answer', tell: 'told already', start: 'the answer whole: a start completes the staged answer (its id file and claim first, its records before the proof), closes its question in For you; one it can neither complete nor drop is dropped, said', legs: ['b-landed', 'b-stepped', 'g-start-closes', 'h-drop'] },
    'in-force|start': { disk: 'the staged answer, or the answer applied', force: 'the answer', tell: 'nothing waits', start: 'the answer whole (the stamp says whose; whether a browser lives is the start\'s ordinary facts)', legs: ['b-landed', 'c-alive-by-facts', 'g-start-closes'] },
    'replaced|press': { disk: 'whichever write landed last', force: 'the doubt until the newest lands', tell: 'a third press replaces again: the newest counts', start: 'what is on disk', legs: ['d-replace'] },
    'replaced|second-press': { disk: 'whichever write landed last', force: 'the doubt until the newest lands', tell: 'replaces again: the newest counts', start: 'what is on disk', legs: ['d-replace'] },
    'replaced|landing': { disk: 'the older staged answer (its own write) — or, at the newer one\'s landing, the newer (one write may carry both)', force: 'the doubt — then, at the newer one\'s own landing, the newer answer', tell: 'LOOKS FIRST: the newer one in force (its staging on disk) is told at once; else NOTHING until the newer one\'s own landing — then answer_replaced «A newer answer replaced this one; it is written and in force», or ok when the newer one is the same answer', start: 'what is on disk (the older, whole, if only its write landed)', legs: ['e-replaced-stop', 'd-replace', 'i-same-answer', 'o-look-first'] },
    'replaced|bound': { disk: 'the older staged answer (its own write landed: that landing told its step it was replaced); the newer one not yet', force: 'the doubt', tell: 'answer_not_written, newer — «Not taken yet: a newer answer was given after this one and is not written yet …»: never «replaced» before the newer one is on disk, never «nothing changed»', start: 'the older answer whole, as the disk holds it', legs: ['e-replaced-stop'] },
    'replaced|hard-stop': { disk: 'whichever write landed last', force: 'the doubt', tell: 'the press is cut: it was told nothing, or «not taken yet»', start: 'what is on disk, whole', legs: ['e-replaced-stop'] },
    'replaced|start': { disk: 'whichever write landed last', force: 'the doubt', tell: 'nothing waits', start: 'what is on disk, whole', legs: ['e-replaced-stop'] },
    'late|press': { disk: 'the doubt as it stood (its write owed)', force: 'the doubt', tell: 'a press while its write is owed is a second press', start: 'the doubt', legs: ['d-replace'] },
    'late|second-press': { disk: 'the doubt as it stood (its write owed)', force: 'the doubt', tell: 'replaces it', start: 'the doubt', legs: ['d-replace'] },
    'late|landing': { disk: 'the staged answer', force: 'the answer whole, by itself — and its WHOLE TAIL: what came out of a hold asked, committed, every page told', tell: 'its press was told «not taken yet» already; the pages are told now', start: 'the answer whole', legs: ['f-late-tail'] },
    'late|bound': { disk: 'the doubt as it stood (its write owed)', force: 'the doubt', tell: 'cannot: its bound has passed', start: 'the doubt', legs: ['a-staged'] },
    'late|hard-stop': { disk: 'the doubt as it stood', force: 'the doubt', tell: 'told «not taken yet» already', start: 'the doubt as it stood', legs: ['b-staging'] },
    'late|start': { disk: 'the doubt as it stood, or the staged answer if it landed', force: 'the doubt, or the answer whole', tell: 'nothing waits', start: 'the doubt as it stood, or the answer whole', legs: ['b-staging', 'b-landed'] },
  }),
  /** the reply codes read by the keeper: a cell's word to a waiting press */
  tell: Object.freeze({ taken: 'ok', notWritten: 'answer_not_written', replaced: 'answer_replaced', answered: 'no_doubt', reading: 'answer_still_reading' }),
});

module.exports = { ANSWER_LIFE, settledKind, ownIdKind, ID_FILE, CLAIM_REL, HUB_ID_RE, SMALL_MAX, OLD_PLACE_MS, HELD_FIELDS, isHubId, mintHubId, idFileOf, claimFileOf, writeIdFile, writeClaim, readSmallSync, idDocOf, claimDocOf, hubVerdict, oldPlace, recordProof, dataFolderOfLineage, holdRecord };
