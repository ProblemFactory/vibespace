'use strict';
/**
 * THE VAULT'S FILE BYTES AT REST (lane lg-vault-file, B-0830; design q-058 §1) — `data/vault-files/<id>.vfile`, ONE file per
 * file entry, sealed under that entry's FILE KEY (a random 32 bytes minted here, sealed at once as the entry's VALUE by the
 * engine: src/server/vault-engine.js filePut — never a key file, never on disk in the clear). The bytes are NOT in
 * data/vault.json: the record is rewritten whole at every put (a 1 MB file there would be rewritten with every two-step code).
 *
 *   · the format: `VSVF1\n` · iv (12) · tag (16) · AES-256-GCM ciphertext, the file id as its additional data (a `.vfile`
 *     renamed onto another id does not open); the folder 0700, every file 0600, written `wx` + fsync + rename + a fsync of
 *     the folder (a crash leaves the old file or the new one, never half of one);
 *   · `open` is proven by the seal itself (AES-GCM under the entry's OWN key, the id its additional data) and the size the box
 *     carries — a file that is not the one sealed is `file_damaged`; NO digest of the bytes is kept anywhere (RULE 5′);
 *   · `shred` overwrites the bytes in place (random, same length, fsync) and unlinks — never through a link; `sweep(live,
 *     { dropped })` (a start's) shreds ONLY a `.vfile` the record names as DROPPED and its own stale temp files — a sealed file
 *     the record says nothing of (a put that died between the file and the record, or a record restored from an older copy)
 *     is KEPT and counted (主开发 r4625: nothing removes a person's file because a record is silent about it);
 *   · OFF THE MAIN LOOP (the cure of the acceptance read, 主开发 11-18: «nothing of a file holds the hub's main loop» — the data
 *     folder may sit on a network mount): every read, write, fsync, rename, shred and the sweep go through fs.promises, in the
 *     same order and with the same crash points as before; the caller awaits each. The boot sweep asks the engine whether an
 *     id is live AT the moment it would shred it (a put in flight is live by its id — no age rule);
 *   · ONE AT A TIME (round 3 — the cure's second read: 32 parallel puts on a slow mount took every thread of the fs threadpool,
 *     and every async fs call, dns lookup and crypto job of the hub waited — the FUSE-threadpool outage class, kb-design-lessons
 *     §19): the store's operations run in ONE queue, so a sealed file takes at most one threadpool thread. Round 4 (the third
 *     read: a hung one held the queue for ever — every put unanswered, its bytes and its key in memory): an operation that has not
 *     come back in OP_MS (30 s) is answered `files_stuck` and the store is STUCK until it settles — every operation meanwhile is
 *     refused at once (`files_stuck`, the fs never asked: one thread held at most, never one more), the bytes a late read brings
 *     are zeroed. The engine says `file_not_stored` / `file_unreadable`; the run door bounds its own wait too (FILE_READ_MS).
 */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const VF = require('../vault-file.js');
const SK = require('../ssh-key.js');   // B-0830 U3a (b): the ONE passphrase strip (ssh-keygen -p through its askpass helper)
const AE = require('../agent-env.js');   // the tree's service env for that child (主开发 r5838)
const DECRYPT_MS = 30e3;   // the strip's bound: a key of many KDF rounds takes seconds; its end leaves the entry as it was

const MAGIC = Buffer.from('VSVF1\n', 'latin1');
const TMP_RE = /^([0-9a-f]{10})\.vfile\.tmp-(\d+)-[0-9a-f]{8}$/;
const pidAlive = (pid) => { if (!Number.isInteger(pid) || pid <= 0) return false; try { process.kill(pid, 0); return true; } catch (e) { return !!(e && e.code === 'EPERM'); } };   // a signal 0: asks, sends nothing
const VFILE_RE = /^([0-9a-f]{10})\.vfile$/;
const err = (code, why) => Object.assign(new Error(why || code), { code });
const OP_MS = 30000;   // round 4: a sealed-file operation that has not come back by then is answered `files_stuck` (the queue moves on)
const SHRED_CHUNK = 64 * 1024;   // round 7: the shred's one buffer, refilled per chunk

function create({ dataDir, opMs = OP_MS, log = console, randomId = () => crypto.randomBytes(5).toString('hex') }) {
  if (!dataDir) throw new TypeError('vault-files: dataDir is required');
  // round 7 (test-fd-close-census): a close that fails is SAID, never swallowed — the operation's own answer stands
  const said = (what) => (e) => { try { (log && (log.warn || log.log) || (() => {})).call(log, `vault-files: ${what}: ${(e && e.code) || e}`); } catch { /* a logger that throws changes no answer */ } };
  const DIR = path.join(dataDir, VF.FILE_DIR);
  const fileOf = (id) => { if (!VF.ID_RE.test(String(id))) throw err('bad_file_id'); return path.join(DIR, `${id}${VF.FILE_SUFFIX}`); };
  /** A new file id — 10 hex from 5 random bytes (crypto.randomBytes) — drawn again while `taken(id)` says it is in use (主开发 r4628:
   *  an id named by an entry, on the record's list of DROPPED files, or a put's in flight is NEVER used again — so a record
   *  restored from an older copy, whose list is stale, can never name a file that is live under it); and its file key (32 random
   *  bytes — the caller seals the key as the entry's value, then zeroes it). */
  const mintId = (taken = () => false) => { for (let i = 0; i < 64; i++) { const id = String(randomId()); if (VF.ID_RE.test(id) && !taken(id)) return id; } throw err('file_id_unavailable', 'no free file id could be drawn'); };
  const mintKey = () => crypto.randomBytes(32);
  async function ensureDir() {
    await fsp.mkdir(DIR, { recursive: true, mode: 0o700 });
    const st = await fsp.lstat(DIR);
    if (!st.isDirectory() || st.isSymbolicLink()) throw err('file_store_unsafe', `${VF.FILE_DIR} is not a folder`);
    if ((st.mode & 0o077) !== 0) await fsp.chmod(DIR, 0o700);
  }
  /** Seal `bytes` under `key` as the file of `id` → (a promise of) the bytes' sha256 (hex — the caller compares it with the
   *  sender's, in memory; it is never written). Rejects (nothing left behind) on
   *  any failure. The order is the crash proof: the temp file written and synced, renamed, the folder synced. */
  async function write(id, key, bytes) {
    const file = fileOf(id);
    // 主开发 r5308 (should): the folder's own check failing (mkdir / lstat) is the look's family — said as file_not_stored, never an errno code
    try { await ensureDir(); } catch (e) { if (e && e.code === 'file_store_unsafe') throw e; throw err('file_look_failed', `the folder of the sealed files could not be looked at (${(e && e.code) || 'error'}) — nothing was written`); }
    // 主开发 r4625 (the MUST): a sealed file the record says nothing of is KEPT — an id whose file is already on disk is never written over
    // 主开发 r5114 (THE MUST): the placement is EXCLUSIVE — only «not there» (ENOENT) is absent; any other answer of the look REFUSES (a
    // kept file at the counter is never written over by the rename below; the store's one queue puts no writer between the look and it)
    let there = true;
    try { await fsp.lstat(file); } catch (e) { if (!(e && e.code === 'ENOENT')) throw err('file_look_failed', `the place of a sealed file could not be looked at (${(e && e.code) || 'error'}) — nothing was written`); there = false; }
    if (there) throw err('file_id_taken', 'a sealed file of that id is already kept');
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', key, iv);
    c.setAAD(Buffer.from(String(id), 'latin1'));
    const ct = Buffer.concat([c.update(bytes), c.final()]);
    const out = Buffer.concat([MAGIC, iv, c.getAuthTag(), ct]);
    const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    const fh = await fsp.open(tmp, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | (fs.constants.O_NOFOLLOW || 0), 0o600);
    try { await fh.writeFile(out); try { await fh.sync(); } catch { /* best effort */ } } catch (e) { await fh.close().catch(said('a failed temp file could not be closed')); await fsp.unlink(tmp).catch(() => {}); throw e; }
    try { await fh.close(); } catch (e) { await fsp.unlink(tmp).catch(() => {}); throw e; }   // 主开发 r5308 (should): a close that throws leaves no temp behind
    try { await fsp.rename(tmp, file); } catch (e) { await fsp.unlink(tmp).catch(() => {}); throw e; }
    try { const d = await fsp.open(DIR, 'r'); try { await d.sync(); } finally { await d.close(); } } catch (e) { said('the folder sync (best effort) failed')(e); }
    return crypto.createHash('sha256').update(bytes).digest('hex');
  }
  /** The bytes of `id` opened with `key`, checked against the box's facts → (a promise of) a Buffer (the caller's copy to zero). */
  async function read(id, key, facts = {}) {
    const file = fileOf(id);
    let blob;
    let sized = true;
    try {
      const fh = await fsp.open(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
      try {
        // round 7 (read 6): the sealed file's size is the box's (magic + iv + tag + the bytes) — one of another size is refused BEFORE a
        // byte is read (a replaced or damaged file was read and decrypted whole on the loop, then refused)
        if (facts.size != null) sized = (await fh.stat()).size === MAGIC.length + 28 + Number(facts.size);
        if (sized) blob = await fh.readFile();
      } finally { await fh.close(); }
    } catch (e) { throw err(e && e.code === 'ENOENT' ? 'file_missing' : 'file_unreadable', `the sealed file could not be read (${(e && e.code) || 'error'})`); }
    if (!sized) throw err('file_damaged', 'the sealed file is not the one the entry names');
    if (blob.length < MAGIC.length + 28 || !blob.subarray(0, MAGIC.length).equals(MAGIC)) throw err('file_damaged', 'the sealed file is not one this vault wrote');
    const iv = blob.subarray(MAGIC.length, MAGIC.length + 12), tag = blob.subarray(MAGIC.length + 12, MAGIC.length + 28), ct = blob.subarray(MAGIC.length + 28);
    // 主开发 r4625 (2): THE BYTES ARE ZEROED WHERE THEY ARE DECRYPTED — one buffer of the file's own size made for them (Buffer.alloc:
    // never a slice of the shared pool, whose whole slab a message to the run's worker would copy); the update and final pieces zeroed
    let out, a = null, b = null;
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
      d.setAAD(Buffer.from(String(id), 'latin1')); d.setAuthTag(tag);
      a = d.update(ct); b = d.final();
      out = Buffer.alloc(a.length + b.length); a.copy(out, 0); b.copy(out, a.length);
    } catch { throw err('file_damaged', 'the sealed file does not open with its key'); } finally { if (a) a.fill(0); if (b) b.fill(0); }
    if (facts.size != null && out.length !== Number(facts.size)) { out.fill(0); throw err('file_damaged', 'the sealed file is not the one the entry names'); }   // the GCM tag under the entry's own key (the id its AAD) proved the bytes; the size is the box's
    return out;
  }
  /** Overwrite the file's bytes in place and unlink it (never through a link). → (a promise of) true when a file was there and is
   *  gone, 'absent' when the file system said by its name that it is not there (ENOENT), false when a look failed otherwise
   *  (主开发 r4774 A 1: only true and 'absent' let an id leave the record's dropped list — a failed look prunes nothing) */
  async function shredPath(file) {
    let st;
    try { st = await fsp.lstat(file); } catch (e) { return e && e.code === 'ENOENT' ? 'absent' : false; }
    if (st.isFile() && st.size > 0) {
      try {
        const fh = await fsp.open(file, fs.constants.O_WRONLY | (fs.constants.O_NOFOLLOW || 0));
        try {
          // round 7 (read 6): ONE 64 KiB buffer refilled per chunk — never one allocation the size of the file (a 1 GiB orphan was one
          // 1 GiB randomBytes on the loop; at 2 GiB it threw and the file was unlinked unwritten)
          const buf = Buffer.allocUnsafe(Math.min(SHRED_CHUNK, st.size));
          for (let at = 0; at < st.size; at += buf.length) { const n = Math.min(buf.length, st.size - at); crypto.randomFillSync(buf, 0, n); await fh.write(buf, 0, n, at); }
          try { await fh.sync(); } catch { /* best effort */ }
        } finally { await fh.close(); }
      } catch (e) { said('a file being shredded could not be overwritten (it is unlinked below)')(e); }
    }
    try { await fsp.unlink(file); } catch (e) { return e && e.code === 'ENOENT' ? 'absent' : false; }
    return true;
  }
  /** → (a promise of) true when the sealed file of `id` was there and is gone, 'absent' when it is not there by name, else false. */
  const shred = (id) => (VF.ID_RE.test(String(id)) ? shredPath(fileOf(id)) : Promise.resolve(false));
  /** Is the sealed file of `id` on disk? → 'yes' | 'no' (ENOENT: the file system says so by its name) | 'unknown' (any other failure) */
  const has = async (id) => { try { await fsp.lstat(fileOf(id)); return 'yes'; } catch (e) { return e && e.code === 'ENOENT' ? 'no' : 'unknown'; } };
  /** THE START's SWEEP (主开发 r4625, the MUST: NOTHING REMOVES A PERSON's FILE AT A START BECAUSE A RECORD IS SILENT ABOUT IT) — it
   *  shreds only (i) its own unfinished TEMP files past their age and (ii) a sealed file the record NAMES as dropped (`dropped`:
   *  a Set of ids or a function id → bool — a re-put and a drop write that name down in the same record write that stops naming
   *  the file, before its shred). A sealed file no entry names and no list drops is KEPT and counted. `live` = a Set of ids or
   *  a function id → bool, asked at the moment a file would go (the sweep runs beside puts): TRUE for a put in flight too; a temp
   *  file of another LIVE process newer than a minute is its put in flight (the vault.json sweep's rule, sweepStaleVaultTmp).
   *  → (a promise of) { shredded, kept, owed, done, top }: `kept` the sealed files no list drops, `owed` the dropped ones whose
   *  shred failed (the next start takes them — never counted as unnamed), `done` the dropped ids shredded, `top` the highest
   *  file id met on disk (主开发 r4774 A 3: a broken or missing counter mints past it) */
  async function sweep(live, { at = Date.now(), dropped = () => false } = {}) {
    const isLive = typeof live === 'function' ? live : (id) => !!(live && live.has(id));
    const isDropped = typeof dropped === 'function' ? dropped : (id) => !!(dropped && dropped.has(id));
    let names;
    try { names = await listQ(); } catch { return { shredded: 0, kept: 0, owed: 0, done: [], top: -1 }; }
    let shredded = 0, kept = 0, owed = 0, top = -1;
    const done = [];
    for (const name of names) {   // round 4: each file is its OWN queued operation (a long sweep on a slow mount never holds the queue whole)
      const m = VFILE_RE.exec(name), tm = !m && TMP_RE.exec(name);
      if (!m && !tm) continue;
      if (m) top = Math.max(top, parseInt(m[1], 16));
      if (m && isLive(m[1])) continue;
      if (m && !isDropped(m[1])) { kept++; continue; }
      let gone = false;
      try { gone = await sweepOneQ(name, m, tm, isLive, isDropped, at); } catch { /* stuck or gone: the next start sweeps */ }
      if (gone === true) { shredded++; if (m) done.push(m[1]); } else if (gone === 'absent' && m) done.push(m[1]);
      else if (m && !isLive(m[1])) { if (isDropped(m[1])) owed++; else kept++; }
    }
    return { shredded, kept, owed, done, top };
  }
  /** One name of the sweep: asked again at its own turn (an entry may have been written, or the record gone, meanwhile), then shredded. */
  async function sweepOne(name, m, tm, isLive, isDropped, at) {
    let st = null; try { st = await fsp.lstat(path.join(DIR, name)); } catch (e) { return e && e.code === 'ENOENT' ? 'absent' : false; }   // r5114: the walk's own «not there» is absent, never owed
    if (tm) { if (isLive(tm[1])) return false; const pid = Number(tm[2]); if (pid !== process.pid && pidAlive(pid) && at - st.mtimeMs < 60_000) return false; }
    if (m && (isLive(m[1]) || !isDropped(m[1]))) return false;
    return shredPath(path.join(DIR, name));
  }
  /** THE KEPT FILES (U1c, 主开发 r4774 B): the sealed files no entry names and no list drops — the ones the start's sweep KEEPS
   *  (r4625) — each with its id (the hub's own, never on the wire), its size and its date. One listing, then one look per file,
   *  each its own queued turn. → (a promise of) [{ id, size, at }] ([] when the folder is not there), or null when the folder
   *  could not be listed (the line then says nothing rather than a wrong count) */
  async function keptList(live, { dropped = () => false } = {}) {
    const isLive = typeof live === 'function' ? live : (id) => !!(live && live.has(id));
    const isDropped = typeof dropped === 'function' ? dropped : (id) => !!(dropped && dropped.has(id));
    let names;
    try { names = await listQ(); } catch (e) { return e && e.code === 'ENOENT' ? [] : null; }
    const out = [];
    for (const name of names) {
      const m = VFILE_RE.exec(name);
      if (!m || isLive(m[1]) || isDropped(m[1])) continue;
      let st = null;
      try { st = await lookQ(name); } catch { st = null; }   // gone meanwhile, or not answering: not listed (the next listing says it)
      if (st && st.isFile()) out.push({ id: m[1], size: st.size, at: Math.round(st.mtimeMs) });
    }
    return out;
  }
  /** ONE kept file removed by the OWNER's act (U1c): asked again at its OWN turn — `keep(id)` true (the record in force names it
   *  now, a put holds it, the vault locked meanwhile) or the list now dropping it ⇒ left as it is — then shredded.
   *  → 'gone' | 'kept' | false (the shred failed: it stays, and stays counted) */
  async function shredKept(id, keep, isDropped = () => false) {
    if (!VF.ID_RE.test(String(id))) return false;
    if (keep(id) || isDropped(id)) return 'kept';
    const g = await shredPath(fileOf(id));
    return g === true || g === 'absent' ? 'gone' : false;
  }
  // ONE AT A TIME (round 3): each public operation waits for the one before it; the sweep's own shreds run inside its turn.
  // BOUNDED (round 4): past opMs it is answered files_stuck and the store refuses everything until that operation settles
  let tail = Promise.resolve(), stuck = null;
  const stuckErr = () => err('files_stuck', "the vault's sealed files are not answering (an operation on data/vault-files has not come back in 30 s) — this operation was not done; try again once the folder answers");
  const one = (fn) => (...a) => {
    if (stuck) return Promise.reject(stuckErr());
    const p = tail.then(() => {
      if (stuck) throw stuckErr();
      return new Promise((resolve, reject) => {
        let over = false;
        const op = Promise.resolve().then(() => fn(...a));
        const t = setTimeout(() => { if (over) return; over = true; stuck = op; reject(stuckErr()); }, opMs);
        const settle = () => { clearTimeout(t); if (stuck === op) stuck = null; };
        op.then((v) => { settle(); if (!over) { over = true; resolve(v); } else if (Buffer.isBuffer(v)) v.fill(0); }, (e) => { settle(); if (!over) { over = true; reject(e); } });
      });
    });
    tail = p.then(() => {}, () => {});
    return p;
  };
  const listQ = one(() => fsp.readdir(DIR)), sweepOneQ = one(sweepOne), lookQ = one((name) => fsp.lstat(path.join(DIR, name)));
  // ── B-0830 U3a (b), 主开发 r5838 (1): THE DECRYPT'S MEMORY PLACE — the plain copy of a key never touches the data folder (it
  //    may be a network drive, where an overwrite reaches no old block). It stands on a MEMORY file system: the place, and the
  //    law, of the run door's own materialized files ($XDG_RUNTIME_DIR). Where the hub has none, the decrypt refuses by name with
  //    its why. The door's own folder is ONE exact path (this data folder's: two hubs on one machine never share it); the start
  //    sweep removes that path and nothing else. On a memory file system a removed file's pages are freed — «removed from
  //    memory», never «shredded».
  const MEM_MAGIC = new Set([0x01021994 /* tmpfs */, 0x858458f6 /* ramfs */]);
  let placeName = null;
  const placeNameOf = async () => { if (!placeName) { let real = dataDir; try { real = await fsp.realpath(dataDir); } catch { } placeName = 'vs-vault-decrypt-' + crypto.createHash('sha256').update(String(real)).digest('hex').slice(0, 12); } return placeName; };   // the data folder's own name (a path's digest — no secret)
  /** → { ok, root, dir } — the door's own folder (not made) | { ok: false, code: 'decrypt_no_memory_place', why } */
  async function decryptPlace({ root = process.env.XDG_RUNTIME_DIR || null } = {}) {
    if (!root || !path.isAbsolute(String(root))) return { ok: false, code: 'decrypt_no_memory_place', why: 'the hub has no runtime folder ($XDG_RUNTIME_DIR is not set)' };
    let st = null;
    try { st = await fsp.statfs(root); } catch (e) { return { ok: false, code: 'decrypt_no_memory_place', why: `its runtime folder cannot be read (${(e && e.code) || 'error'})` }; }
    if (!MEM_MAGIC.has(Number(st.type))) return { ok: false, code: 'decrypt_no_memory_place', why: 'its runtime folder is not a memory file system' };
    return { ok: true, root: String(root), dir: path.join(String(root), await placeNameOf()) };
  }
  /** B-0830 U3b (主开发 r6077 (b)): CAN THIS HUB DECRYPT AT ALL — a memory place, and ssh-keygen on the service PATH (the one the
   *  strip's child gets, src/agent-env.js serviceEnv)? An agent's ask is refused here, AT THE ASK, with the recipe — never a
   *  card the person cannot answer. → { ok: true } | { ok: false, code: decrypt_no_memory_place | decrypt_no_tool, why? } */
  // r6252 (7): a READY answer is kept for the hub's life (per runtime folder) — a conversation that keeps asking never walks the PATH
  // folders again; a not-ready one is asked again at the next ask (a tool installed meanwhile counts)
  const readyRoots = new Set();
  async function decryptReady({ root = process.env.XDG_RUNTIME_DIR || null, pathDirs = null } = {}) {   // pathDirs: a leg's own folders (else the service PATH)
    if (!pathDirs && readyRoots.has(String(root))) { const kept = await decryptPlace({ root }); if (kept.ok) return { ok: true, cached: true }; readyRoots.delete(String(root)); return kept; }   // r6282 (3): a kept answer still asks the one cheap fact — the memory place stands (its statfs); a hub that lost it files no card
    const pl = await decryptPlace({ root });
    if (!pl.ok) return pl;
    const dirs = (Array.isArray(pathDirs) ? pathDirs : String(AE.serviceEnv(process.env).PATH || '').split(path.delimiter)).filter((d) => d && path.isAbsolute(d));
    for (const d of dirs) { try { await fsp.access(path.join(d, 'ssh-keygen'), fs.constants.X_OK); if (!pathDirs) readyRoots.add(String(root)); return { ok: true }; } catch { } }
    return { ok: false, code: 'decrypt_no_tool' };
  }
  /** ONE act's folder inside the door's own (0700 both) → its path; the caller removes it on every road (removeAct). */
  async function actDir(place) {
    await fsp.mkdir(place.dir, { recursive: true, mode: 0o700 });
    const lst = await fsp.lstat(place.dir);   // r6082 (c): judged — a folder, never a link — BEFORE its mode is set (a chmod follows a link)
    if (!lst.isDirectory() || lst.isSymbolicLink()) throw err('file_store_unsafe', 'the decrypt place is not a folder');
    await fsp.chmod(place.dir, 0o700);
    return fsp.mkdtemp(path.join(place.dir, 'act-'));
  }
  const removeAct = async (dir) => { if (dir) { try { await fsp.rm(dir, { recursive: true, force: true }); } catch (e) { log.warn?.(`[vault-files] a decrypt's folder could not be removed: ${(e && e.code) || e}`); } } };
  /** THE START SWEEP of the door's own folder — its exact path only (a dead process's act). → whether it was there. */
  async function sweepDecrypt(o = {}) {
    const place = await decryptPlace(o);
    if (!place.ok) return false;
    try { await fsp.lstat(place.dir); } catch { return false; }
    await fsp.rm(place.dir, { recursive: true, force: true });
    return true;
  }
  /** THE STRIP (B-0830 U3a (b)): an encrypted OpenSSH key's bytes + the owner's passphrase → the same key with no passphrase.
   *  A 0600 copy in ONE act's 0700 folder in the memory place; ssh-keygen -p -N '' through src/ssh-key.js stripPassphrase (the
   *  passphrase in the child's environment only — the tree's service env, never argv — and a bound); the result read back and
   *  judged (an OpenSSH key, no passphrase, the SAME public half); the act's folder removed on every road, the copies zeroed.
   *  → { ok, plain: Buffer (the caller zeroes it) } | { ok: false, code, why? } */
  async function decrypt(bytes, passphrase, { timeoutMs = DECRYPT_MS, place: given = null } = {}) {
    const place = given || await decryptPlace();
    if (!place.ok) return place;
    const pub = VF.opensshPublicOf(bytes);
    if (!pub) return { ok: false, code: 'decrypt_unsupported' };
    let dir = null, out = null;
    try {
      dir = await actDir(place);
      const kf = path.join(dir, 'key');
      const fh = await fsp.open(kf, 'wx', 0o600);
      try { await fh.writeFile(bytes); } finally { await fh.close(); }
      try { await SK.stripPassphrase(dir, kf, passphrase, { env: AE.serviceEnv(process.env), timeout: timeoutMs, offLoop: true }); } catch (e) {
        const c = String((e && e.code) || '');
        return { ok: false, code: c === 'key-bad-passphrase' ? 'wrong_passphrase' : c === 'key-no-ssh-keygen' ? 'decrypt_no_tool' : c === 'key-unlock-unavailable' ? 'decrypt_helper_blocked' : c === 'key-unsupported' ? 'decrypt_unsupported' : /timed out/i.test(String(e && e.message)) ? 'decrypt_timeout' : 'decrypt_failed' };
      }
      out = await fsp.readFile(kf);
      const back = VF.opensshPublicOf(out);
      if (!back || back.publicBlob !== pub.publicBlob || VF.encryptedOf(out)) { out.fill(0); out = null; return { ok: false, code: 'decrypt_failed' }; }
      const plain = out; out = null;
      return { ok: true, plain };
    } catch (e) { return { ok: false, code: 'decrypt_failed', why: String((e && e.code) || 'error') }; }
    finally { if (out) out.fill(0); await removeAct(dir); }
  }
  return { dir: DIR, mintId, mintKey, write: one(write), read: one(read), shred: one(shred), has: one(has), sweep, keptList, shredKept: one(shredKept), decryptPlace, decryptReady, actDir, removeAct, sweepDecrypt, decrypt };
}

/** DERIVED PUBLIC FACTS of a FILE (B-0830 U3a, the owner's D2 of 2026-11-03, design q-058 §2): header reads only — PURE
 *  src/vault-file.js opensshParse (ONE parse, bounded by its public section's own end) + node:crypto, never an unseal, never a child. An OpenSSH key (encrypted or not: the format
 *  keeps its public half in clear) ⇒ its public line, its SHA256 fingerprint (= ssh-keygen -l) and its type; a certificate ⇒ the
 *  FIRST certificate's subject, issuer, notAfter (ISO) and its SHA-256 fingerprint; a classic PEM / PKCS#8 private key ⇒
 *  { derivable: false } (its public half is not in its header). Anything else ⇒ null. Every value passes the pin
 *  (VF.derivedLeakOf: none is or holds a line of the file, nor 16 characters of an OpenSSH key's private section). The two
 *  fingerprints are digests of PUBLIC parts only (RULE 5′'s row of this file). */
function derivedOf(bytes) {
  const buf = Buffer.isBuffer(bytes) ? bytes : null;
  if (!buf) return null;
  const kind = VF.kindOf(buf);
  const head = buf.subarray(0, 64 * 1024).toString('latin1');
  if (kind === 'ssh-key') {
    const p = VF.opensshParse(buf);   // r5987 (a): ONE parse, handed to the pin, its decoded body zeroed on every road
    try {
      if (!p) return { derivable: false };
      const d = { keyType: p.keyType, publicKey: `${p.keyType} ${p.publicBlob}`, fingerprint: 'SHA256:' + crypto.createHash('sha256').update(Buffer.from(p.publicBlob, 'base64')).digest('base64').replace(/=+$/, '') };
      return VF.derivedLeakOf(d, buf, p) === null ? d : { derivable: false };
    } finally { if (p) p.body.fill(0); }
  }
  if (kind !== 'pem') return null;   // r5987: a generic file (a JSON that holds a key inside) derives nothing and says nothing of it
  let d = { derivable: false };   // r5885: EVERY PEM file stored from now carries its facts or «not derivable», so a PEM row with none is one stored before
  if (/^\s*-----BEGIN CERTIFICATE-----/.test(head)) {
    try {
      const c = new crypto.X509Certificate(buf);
      const at = new Date(c.validTo);
      const line = (x) => String(x || '').split('\n').join(', ').slice(0, 300);
      d = { subject: line(c.subject), issuer: line(c.issuer), notAfter: Number.isFinite(at.getTime()) ? at.toISOString() : null, fingerprint: 'SHA256:' + String(c.fingerprint256 || '') };
    } catch { d = { derivable: false }; }
  }
  return VF.derivedLeakOf(d, buf, null) === null ? d : { derivable: false };
}

module.exports = { create, MAGIC, derivedOf };   // derivedOf: B-0830 U3a (the engine's filePut asks it)
