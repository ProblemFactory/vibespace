/**
 * WebDAV bridge — serve a directory of THIS VibeSpace instance over standard
 * WebDAV so another VibeSpace (or any WebDAV client: rclone, Finder, phone
 * file managers) can mount it. Collaboration P1 "VibeSpace互挂".
 *
 * Security model: authorization lives in SCOPED MOUNT TOKENS, not the
 * protocol — each token carries {root directory, ro|rw} enforced server-side
 * on every request:
 *   - the request path is resolved UNDER the token's root (chroot semantics;
 *     traversal and symlink escapes rejected via realpath containment)
 *   - ro tokens get 403 on every write method
 *   - tokens are random 256-bit values, stored HASHED (sha256) — a leaked
 *     data/mount-tokens.json cannot be replayed; revoke = delete
 * Auth: `Authorization: Bearer vsmt_…` (rclone webdav bearer_token). The /dav
 * route bypasses cookie auth — the token IS the credential.
 *
 * Implemented verbs (the subset rclone + common clients need): OPTIONS,
 * PROPFIND (Depth 0/1), HEAD, GET (with Range), PUT, MKCOL, DELETE, MOVE,
 * COPY, plus ADVISORY (fake) LOCK/UNLOCK + accept-and-ignore PROPPATCH —
 * DAV class 2, required for macOS Finder to mount read-write.
 */

const fs = require('fs');
const fsp = require('fs').promises;
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const FC = require('./fd-close.js');   // B-ddf3 unit 3 (r4634): a sync the file system does not do lands, said once (syncUnsupportedLands)
const DOOR = require('./mount-door'); // B-afc4: the blocked-path door — asked BEFORE a user-path read
const SR = require('./store-read.js');
const { fileReader } = require('./server/file-reply.js');
const { readExact } = require('./read-exact.js');   // the hub's one counted reader
const { beside } = require('./kept-beside.js');   // the one rule for the name of a version that is kept
const HOLD = require('./store-read-hold.js');   // B-f276 family unit 1: mount-tokens.json under the store-read law

const TOKEN_PREFIX = 'vsmt_';
const TOKENS_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.tokens === undefined || Array.isArray(v.tokens));
const LINK_PREFIX = 'vibespace-mount:v1:';
// 主开发 r12428: a folder link's root, read by ONE child off the loop — exit 3: not there, 4: not a folder, else its real path (symlinks resolved)
const ROOT_SH = '[ -e "$1" ] || exit 3; [ -d "$1" ] || exit 4; cd -P -- "$1" && pwd -P';

class MountTokens {
  constructor({ dataDir, log, markQuietMs = 5000, markMaxMs = 60000 }) {
    this._file = path.join(dataDir, 'mount-tokens.json');
    // 主开发 r6559 (1): the last-used mark's save — a quiet 5 s after a use, never more than 60 s after the first unsaved one (under constant
    // use it still lands); `_gen` counts every save that LANDED, so the mark's own road never renames an older snapshot over a newer one
    this._markQuietMs = markQuietMs; this._markMaxMs = markMaxMs; this._markSince = 0; this._markP = null; this._markAgain = false; this._gen = 0;
    this._state = { tokens: [] };
    this._say = log || ((s) => console.warn('[mount-tokens] ' + s));   // B-574d (lane lg-store-writes, 主开发 r5680): a failed write is said
    this._failSaid = new Set();
    // B-f276 family unit 1 (lane bl-jobs, 主开发 r2930): THE STORE-READ LAW (src/store-read-hold.js). The release read ANY failure as
    // «no tokens» and the next mint wrote over the file — every folder link and every push mount's token gone. HELD: no token
    // resolves (a folder link is refused until the file reads), nothing is minted or revoked by name, nothing is written over it,
    // and it is read again off the loop; torn bytes are kept aside once per content, then the list starts empty
    this._hold = HOLD.create({
      file: this._file, valid: TOKENS_SHAPE, code: 'tokens_unread', aside: (mark) => this._file + '.corrupt-' + mark,
      words: (h) => `mount-tokens.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. No token is lost: nothing is written over it, folder links to this computer are refused and new ones wait until it reads.`,
      log: log || ((s) => console.warn('[mount-tokens] ' + s)),
      onLift: (v) => { this._state = v || { tokens: [] }; if (!Array.isArray(this._state.tokens)) this._state.tokens = []; },
    });
    let read; try { read = { text: fs.readFileSync(this._file, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: TOKENS_SHAPE });
    if (this._hold.start(a) === 'data') this._state = a.value;
    if (!Array.isArray(this._state.tokens)) this._state.tokens = [];
  }
  /** the words a person reads while mount-tokens.json is held (the tokens list, a refused change) — null when it reads */
  unreadWords() { return this._hold.words(); }
  /** a lift from torn bytes in this run: the copy's base name (every machine's push mount needs its push again — the Bridge tokens
   *  section says so and where the old bytes are) — null when none */
  tornCopy() { const t = this._hold.torn(); return t ? t.copy : null; }
  /** a caller's guard over the tokens (the hub's rename guard): throws the refusal by name while held */
  refuseIfHeld(what) { this._hold.refuse(what); }

  _save() {
    if (!this._hold.writable('a token change')) return;   // held: nothing is written over the file
    // B-574d (lane lg-store-writes, 主开发 r5680): THE SYNCED REPLACE (src/fd-close.js renameSynced) — the temp is synced once before
    // its rename, so a power loss never leaves mount-tokens.json empty or torn (every folder link and every push mount's token gone).
    // A write that fails is SAID (once a cause) and thrown: the act that asked puts memory back as the disk still has it
    try { FC.renameSynced(this._file + '.tmp', this._file, JSON.stringify(this._state, null, 2), { mode: 0o600, where: 'the folder links (mount-tokens.json)', say: (l) => this._say(l) }); }
    catch (e) {
      const code = (e && e.code) || 'a write error';
      if (!this._failSaid.has(code)) { this._failSaid.add(code); this._say(`a change of the folder links could not be written to mount-tokens.json (${code}) — the file keeps its last state`); }
      throw e;
    }
    this._gen++;   // 主开发 r6559 (1): a save LANDED — a last-used mark's snapshot taken before it never goes over it
  }

  static _hash(raw) { return crypto.createHash('sha256').update(raw).digest('hex'); }
  /** 主开发 r12428: how long a folder link's root may take to answer its read (readRoot) before it is refused folder_hung (a suite sets it lower) */
  static ROOT_READ_MS = 6000;
  /** …and the belt over the starter's own answer (its child's bound plus its guard, 2 s + 2 s): past it, no answer */
  static ROOT_READ_GUARD_MS = 5000;

  /** Mint a scoped token. Returns the RAW token — shown once, stored hashed.
   *  kind: 'share' (a user-created share link, default) | 'reverse-mount'
   *  (minted by a machine push-mount). owner: for reverse-mount, the hostId
   *  it belongs to — so orphan GC + UI classification key off STRUCTURED
   *  fields, never a name-prefix hack (user directive). */
  /** 主开发 r12428 (lane nl-mounts): A FOLDER LINK's ROOT IS READ OFF THE HUB's LOOP. The release read it at every mint with fs.realpathSync and
   *  fs.statSync ON THE LOOP — a folder on a hung mount (a folder a person shares, a pushed folder) held the whole hub there. Now: the
   *  blocked-path door first (a mount the liveness sweep blocked: its own sentence, nothing read), then ONE child the starter runs (sh: it
   *  exists, it is a folder, its real path by cd -P / pwd -P), bounded (ROOT_READ_MS) and raced by its own timer (a starter that never
   *  answers is no answer either). → { real }; missing / not a folder ⇒ the release's own words; NO ANSWER (its bound, a starter that could
   *  not say) ⇒ folder_hung by name — never the hub held. `_rootRead` (p, ms, hooks) → a starter answer: a suite's stand-in. r12696 s5: a stand-in that answers timedOut must call
   *  hooks.onLateExit (or hooks.onLost) once its child is gone — else that folder stays refused (folder_hung) for the life of its MountTokens. */
  async readRoot(root, { ms = MountTokens.ROOT_READ_MS } = {}) {
    this._hold.refuse('making a folder link');
    if (typeof root !== 'string' || !root || root.includes('\0') || !path.isAbsolute(root)) throw new Error('root must be an absolute path');   // r12434: its input checked BEFORE the child (a child that cannot start is never told «not responding»)
    const b = DOOR.blocked(root); if (b) throw DOOR.refusal(b);
    // 主开发 r12696 s5 / r12770: ONE ROOT READ IN FLIGHT A FOLDER — a second ask of that folder's root JOINS the read in flight and takes its
    // answer (two pushes of one folder to two machines, a push and a share link at one moment: one child, both answered); it is refused
    // folder_hung only once that read has TIMED OUT and its child is not yet gone — on a hung storage the children are bounded by construction
    // (r12771, named) an asker that JOINS with a SHORTER bound (its own `ms`) than the read in flight would mark a healthy read timed out at
    // its belt: no product caller hands a bound (the push and the share route both take ROOT_READ_MS), so nothing meets it today — a later
    // caller with its own bound reads this first
    const MWR = require('./mount-error-words.js'), reading = this._rootReading || (this._rootReading = new Map());
    let e = reading.get(root);
    if (e && e.timedOut) throw MWR.refusal('folder_hung', { path: root });   // that read timed out, its child not yet gone: the folder does not answer
    if (!e) {
      // the read ENDS when its child is gone: an answer that did not time out, or — timed out — the starter's own word that the child ended at
      // last (onLateExit; the starter's loss, onLost). A child stuck past its kill keeps that folder refused: one a folder at most
      let freeRead = null; const gone = new Promise((r) => { freeRead = r; });
      const hooks = { onLateExit: () => freeRead(), onLost: () => freeRead() };
      const read = this._rootRead || ((p, t, h) => require('./server/child-starter').childStarter().run('sh', ['-c', ROOT_SH, 'sh', p], { timeoutMs: t, capture: true, maxBuffer: 8192, envAdd: { PATH: process.env.PATH || '' }, onLateExit: h.onLateExit, onLost: h.onLost }));
      e = { timedOut: false, run: Promise.resolve().then(() => read(root, ms, hooks)) };
      reading.set(root, e);
      const mine = e;
      mine.run.then((a) => { if (a && a.timedOut) mine.timedOut = true; else freeRead(); }, () => freeRead());
      gone.then(() => { if (reading.get(root) === mine) reading.delete(root); });
    }
    let timer = null;
    const bound = new Promise((res) => { timer = setTimeout(() => res({ timedOut: true }), ms + MountTokens.ROOT_READ_GUARD_MS); timer.unref?.(); });   // the starter answers at its child's bound + its guard; this is the belt over it
    const r = await Promise.race([e.run.catch((x) => ({ threw: x })), bound]).finally(() => clearTimeout(timer));
    // r12770 (c): the «could not be read» answers carry a CODE (the page says them in zh and ja too)
    if (r && r.threw) throw MWR.refusal('root_unread', { detail: String((r.threw && r.threw.message) || r.threw).slice(0, 160) });   // r12434: its own words — never «not responding»
    if (r && r.unknown) throw MWR.refusal('root_unread_unknown');   // the starter's «unknown»: no verdict on the folder
    if (!r || r.timedOut) { e.timedOut = true; throw MWR.refusal('folder_hung', { path: root }); }   // NO ANSWER within its bound: the folder did not reply — a later ask is refused until its child is gone
    // r12696 s4: exit 3 = not there, exit 4 = not a folder, a real path = read; anything else (a child that could not be started, a folder
    // the hub cannot enter) says it could not be read — never «does not exist»
    if (r.code === 3) throw new Error('root does not exist');
    if (r.code === 4) throw new Error('root must be a directory');
    const real = String(r.stdout || '').replace(/\n$/, '');
    if (r.code === 0 && real.startsWith('/')) return { real };
    throw MWR.refusal('root_unread', { detail: r.error ? String((r.error && r.error.message) || r.error).slice(0, 160) : r.code == null ? 'its read could not be started' : `its read ended with code ${r.code}` });
  }

  mint({ name, root, mode, kind, owner, real }) {
    this._hold.refuse('making a folder link');
    if (!root || !path.isAbsolute(root)) throw new Error('root must be an absolute path');
    // 主开发 r12428: its root's facts were read OFF THE LOOP first (readRoot: its real path, a folder) — this act never reads the folder itself
    if (typeof real !== 'string' || !path.isAbsolute(real)) throw new Error('a folder link is made only from its root as read first (readRoot) — nothing was made');
    const raw = TOKEN_PREFIX + crypto.randomBytes(24).toString('hex');
    const rec = {
      id: 'mtk-' + crypto.randomBytes(4).toString('hex'),
      name: String(name || 'unnamed').slice(0, 60),
      kind: kind === 'reverse-mount' ? 'reverse-mount' : 'share',
      owner: owner ? String(owner) : null,
      tokenHash: MountTokens._hash(raw),
      root: real,
      mode: mode === 'rw' ? 'rw' : 'ro',
      createdAt: Date.now(),
      lastUsedAt: null,
    };
    this._state.tokens.push(rec);
    try { this._save(); } catch (e) { this._state.tokens.pop(); throw e; }   // B-574d: a token that is not on disk is not minted (memory as the disk has it)
    return { raw, rec };
  }

  revoke(id) {
    this._hold.refuse('revoking a folder link');
    const was = this._state.tokens;
    this._state.tokens = was.filter(t => t.id !== id);
    if (this._state.tokens.length === was.length) throw new Error('token not found');
    try { this._save(); } catch (e) { this._state.tokens = was; throw e; }   // B-574d: a revoke not on disk is not done — never revoked in memory alone, back after a restart
  }

  /** 主开发 r6559 (2): MANY revokes, ONE save (the boot's orphan sweep, src/machine-mounts.js gcOrphanTokens): the ids found are dropped
   *  together and written once; a save that fails puts them all back (none revoked in memory alone) and throws → the count revoked */
  revokeMany(ids) {
    this._hold.refuse('revoking folder links');
    const want = new Set(ids || []), was = this._state.tokens, next = was.filter((t) => !want.has(t.id));
    if (next.length === was.length) return 0;
    this._state.tokens = next;
    try { this._save(); } catch (err) { this._state.tokens = was; throw err; }   // all put back
    return was.length - next.length;
  }

  list() {
    return this._state.tokens.map(t => ({
      id: t.id, name: t.name, kind: this._kindOf(t), owner: t.owner || this._ownerOf(t),
      root: t.root, mode: t.mode, createdAt: t.createdAt, lastUsedAt: t.lastUsedAt,
    }));
  }

  /** Structured kind, back-filling pre-2.162.2 records from the old
   *  'host:<hostId>' name convention (one migration, no data rewrite needed —
   *  derived on read). */
  _kindOf(t) {
    if (t.kind) return t.kind;
    return /^host:/.test(String(t.name || '')) ? 'reverse-mount' : 'share';
  }
  _ownerOf(t) {
    if (t.owner) return t.owner;
    const m = /^host:(.+)$/.exec(String(t.name || ''));
    return m ? m[1] : null;
  }

  /** True when this raw token was minted BY this instance (no lastUsedAt
   *  bump) — the self-mount guard asks this: mounting your own /dav back
   *  onto yourself is a fuse→HTTP→self loop that deadlocks the threadpool. */
  has(raw) {
    if (!raw || !String(raw).startsWith(TOKEN_PREFIX)) return false;
    this._hold.refuse('connecting a VibeSpace folder link');   // held: whether it is OURS is unknown — never a self-mount by default
    const h = MountTokens._hash(String(raw));
    return this._state.tokens.some(x => x.tokenHash === h);
  }

  /** Resolve a Bearer value to its token record (or null). */
  resolve(raw) {
    if (!raw || !raw.startsWith(TOKEN_PREFIX)) return null;
    const h = MountTokens._hash(raw);
    if (this._hold.held()) return null;   // held: no token is known — refused, never resolved against an empty list
    const t = this._state.tokens.find(x => x.tokenHash === h);
    if (t) { t.lastUsedAt = Date.now(); this._saveSoon(); }
    return t || null;
  }

  /** lastUsedAt is telemetry, never a person's act (主开发 r6559 (1)): its save waits a quiet `markQuietMs` after a use, but never more
   *  than `markMaxMs` after the first unsaved use (the release's pure debounce never saved under constant use), and it goes OFF THE LOOP */
  _saveSoon() {
    const now = Date.now();
    if (!this._markSince) this._markSince = now;
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => { this._saveTimer = null; this._saveMark(); }, Math.max(0, Math.min(this._markQuietMs, this._markSince + this._markMaxMs - now)));
    this._saveTimer.unref?.();
  }

  /** THE LAST-USED MARK's SAVE (主开发 r6559 (1)): its bytes written to its OWN temp and synced OFF THE LOOP (fs.promises), its mode set on
   *  the descriptor; then the RENAME on the loop (a step with no sync) only if no save landed meanwhile — a person's mint or revoke writes
   *  the whole store synchronously, and an older snapshot never goes over it (not the shared door's asynchronous form: its rename cannot
   *  be withheld). A failure is said once a cause and never thrown out of the timer; the temp is removed; the file keeps its last state */
  _saveMark() {
    if (this._markP) { this._markAgain = true; return this._markP; }
    if (!this._hold.writable('the folder links\' last-used marks')) { this._markSince = 0; return Promise.resolve(false); }
    const gen = this._gen, bytes = JSON.stringify(this._state, null, 2), tmp = this._file + '.tmp-mark', fsp = fs.promises;
    this._markSince = 0;
    const where = 'the folder links\' last-used marks (mount-tokens.json)';
    this._markP = (async () => {
      let fh = null, failed = null, landed = false;
      try {
        fh = await fsp.open(tmp, 'w', 0o600);
        try { await fh.chmod(0o600); } catch (e) { if (!FC.modeRefusedLands(e, where, (l) => this._say(l))) throw e; }   // r6600: a refused mode change never fails the save
        await fh.writeFile(bytes);
        try { await fh.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, where, (l) => this._say(l))) throw e; }
      } catch (e) { failed = e; }
      try { if (fh) await fh.close(); } catch (e) { if (!failed) failed = e; }
      if (!failed && this._gen === gen && this._hold.writable('the folder links\' last-used marks')) { try { fs.renameSync(tmp, this._file); this._gen++; landed = true; } catch (e) { failed = e; } }
      if (!landed) { try { await fsp.unlink(tmp); } catch { /* gone already */ } }
      if (failed) { const code = 'mark:' + ((failed && failed.code) || 'a write error'); if (!this._failSaid.has(code)) { this._failSaid.add(code); this._say(`the folder links' last-used marks could not be written to mount-tokens.json (${code.slice(5)}) — the file keeps its last state; the marks stay in memory`); } }
      return landed;
    })().catch(() => false).finally(() => { this._markP = null; if (this._markAgain) { this._markAgain = false; this._saveSoon(); } });
    return this._markP;
  }

  buildLink({ url, raw, rec }) {
    const payload = { url: String(url).replace(/\/+$/, ''), token: raw, name: rec.name, mode: rec.mode };
    return LINK_PREFIX + Buffer.from(JSON.stringify(payload)).toString('base64url');
  }

  static parseLink(link) {
    if (!link || !String(link).startsWith(LINK_PREFIX)) return null;
    try { return JSON.parse(Buffer.from(String(link).slice(LINK_PREFIX.length), 'base64url').toString('utf-8')); }
    catch { return null; }
  }
}

// ── WebDAV request handling ──

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function hrefFor(base, rel, isDir) {
  const parts = rel.split('/').filter(Boolean).map(encodeURIComponent);
  let h = base + (parts.length ? '/' + parts.join('/') : '');
  if (isDir && !h.endsWith('/')) h += '/';
  return h;
}

function propfindEntry(href, name, st) {   // `st` null: a folder of which nobody can say more than its name
  const isDir = !st || st.isDirectory();
  return `<D:response>
<D:href>${esc(href)}</D:href>
<D:propstat><D:prop>
<D:displayname>${esc(name)}</D:displayname>
<D:resourcetype>${isDir ? '<D:collection/>' : ''}</D:resourcetype>
${isDir ? '' : `<D:getcontentlength>${st.size}</D:getcontentlength>`}
${st ? `<D:getlastmodified>${new Date(st.mtimeMs).toUTCString()}</D:getlastmodified>` : ''}
</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat>
</D:response>`;
}

/**
 * Register the /dav route on an Express app. Must be registered BEFORE any
 * body parser (PUT bodies stream straight to disk).
 */
/** A /dav request's pass: a Bearer mount token (rclone), or Basic with the token as the password or the user (macOS Finder /
 *  Windows Explorer speak only Basic). → the raw token, or null. ONE reader: the /dav route and the push mount's own door. */
function bearerOf(req) {
  const auth = (req && req.headers && req.headers.authorization) || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim() || null;
  if (!auth.startsWith('Basic ')) return null;
  try {
    const dec = Buffer.from(auth.slice(6).trim(), 'base64').toString('utf8');
    const i = dec.indexOf(':');
    const user = i >= 0 ? dec.slice(0, i) : dec, pass = i >= 0 ? dec.slice(i + 1) : '';
    return pass.startsWith('vsmt_') ? pass : (user.startsWith('vsmt_') ? user : null);
  } catch { return null; }
}

// B-ddf3 unit 3 (lane bl-vault, r4361): A DAV UPLOAD LANDS SYNCED — the temp synced ONCE at its end through the thread pool, then renamed
// over its name; a failed sync is a failed upload, said by name (a 500 whose text body names it), the temp removed. Its own function at
// the module's level: its rename is judged in its own scope (the MOVE verb's rename in the route stays a move)
// r4634: a file system that does not do a sync at all lands, said once (src/fd-close.js syncUnsupportedLands). ONE ANSWER (small c): the
// stream's own error (a close that fails after its finish) may have answered already — then nothing more is sent, and nothing renamed
async function landUpload(tmp, target, existed, res, streamFailed = () => null, over = null) {
  let h = null, fault = null, kept = null, unkept = false;
  try { h = await fsp.open(tmp, 'r+'); } catch (oe) { fault = oe; }
  if (h) { try { await h.sync(); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a WebDAV upload', (l) => console.warn(`[webdav] ${l}`))) fault = se; } }
  if (h) { const c = await h.close().then(() => null, (x) => x); if (!fault && c) fault = c; }
  if (!fault && streamFailed()) fault = streamFailed();   // the stream's own write or close failed meanwhile: a failed upload
  if (!fault && over) await keepHere(tmp, target, over).then((k) => { kept = k; }, (e) => { fault = e; unkept = true; });
  if (fault) { await fsp.unlink(tmp).catch(() => {}); if (res.headersSent) return; return res.status(500).type('text/plain').send(unkept ? `${path.basename(target)} was changed here after that machine was last heard, and it could not be kept beside the one that came in (${(fault && fault.code) || 'failed'}) — not saved, and the one here is as it was` : `${path.basename(target)} could not be put on disk (${(fault && fault.code) || 'failed'}) — not saved`); }
  const was = over && await fsp.stat(tmp).catch(() => null);
  return fsp.rename(tmp, target).catch(async (e) => { if (kept) await kept.back().catch(() => {}); throw e; }).then(async () => { if (kept) over.kept(); await cameIn(target, over, was); }).then(() => { if (!res.headersSent) res.status(existed ? 204 : 201).end(); },
    async () => { await fsp.unlink(tmp).catch(() => {}); if (!res.headersSent) res.status(500).end(); });
}

/** 主开发 r19005 (lane bl-storage, row B-b8a3): WHAT WAITED ON A MACHINE COMES IN OVER A FILE THAT WAS CHANGED HERE MEANWHILE. The program there lets its own file win over a changed one
 *  (vfs/vfscache/item.go at v1.76.1, _checkObject: local modifications take precedence), and the time it sends with it is that machine's clock, which is not taken up here: so all this hub can ask is whether the one HERE was changed after
 *  that machine last said that nothing waits there (`over.since`, MachineMounts._comesIn). It was: it stays, beside the one that comes in, under a name that its own program still opens. A hard
 *  link where the drive knows them, so that the name is never without a file; else a rename. The same bytes are not kept twice. → null, or { back } (what undoes it, for a landing that then
 *  fails). A throw is a refused upload: what waited goes on waiting there */
async function keepHere(tmp, target, over) {
  const here = await changedHere(target, over); if (!here) return null;
  if ((await fsp.stat(tmp)).size === here.size && await sameBytes(tmp, target).catch(() => false) && (await changedHere(target, over))?.ctimeMs === here.ctimeMs) return null;   // (nor was it written on while the two were read)
  return beside(target, async (to) => {
    try { await fsp.link(target, to); return { back: () => fsp.unlink(to) }; } catch (e) { if (e.code === 'EEXIST') return null; }
    await fsp.rename(target, to); return { back: () => fsp.rename(to, target) };
  });
}
/** the file at that name, where it was changed here after that moment and is news to this very mount (`own`: neither came in through it since, nor was read by it) → its stat, or null. An empty one holds nothing to keep */
async function changedHere(p, over) {
  const s = await fsp.stat(p).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
  return s && s.isFile() && s.size && Math.max(s.mtimeMs, s.ctimeMs) > over.since(p) && s.ctimeMs !== over.own(p) ? s : null;
}
/** what a mount's own upload, or its rename, put at a name is no change made here: while it is that very file (`was`: its stat before it took the name), and nobody here wrote on it since */
const cameIn = (target, over, was = null) => (over ? fsp.stat(target).then((st) => { if (!was || (st.size === was.size && st.mtimeMs === was.mtimeMs)) over.landed(target, st.ctimeMs); }, () => {}) : null);
async function sameBytes(a, b) {
  const x = await fsp.open(a, 'r'), y = await fsp.open(b, 'r').catch(async (e) => { await x.close(); throw e; });
  try {
    const p = Buffer.allocUnsafe(1 << 18), q = Buffer.allocUnsafe(1 << 18);
    for (let at = 0; ;) {
      const n = await readExact(x, p, 0, p.length, at), m = await readExact(y, q, 0, q.length, at);
      if (n !== m || !p.subarray(0, n).equals(q.subarray(0, m))) return false;
      if (n < p.length) return true;
      at += n;
    }
  } finally { await Promise.all([x.close(), y.close()]); }
}

/** A FAILED UPLOAD IS NO WORD TO DELETE THE FILE HERE (row B-7d92, 主开发 r19016, lane bl-storage). The mount program (rclone, backend/webdav `updateSimple`, read at v1.76.1) sends a DELETE of the
 *  name one second after any upload that did not end well, to take away what it may have left. Here it leaves nothing: an upload lands in a temp file and takes the name only when it is whole. So
 *  that DELETE took away the file that stood here before, and a whole folder where one of that name was made here (its upload is answered 409). Now a name is remembered with its pass while an
 *  upload of it is under way and for two minutes after one failed (`on` how many run, `at` when one failed), and a DELETE of it is refused, not falsely granted: the program does not look at the
 *  answer, and a person who means it is told. Asked for in the turn in which the request came, before anything is waited for: nothing would tell the end of a connection that has ended by then */
const SPOILT_MS = 2 * 60e3, FIRST_MINUTES = 5, spoilt = new Map(), first = () => process.uptime() < FIRST_MINUTES * 60;
function uploadOf(key, res) {
  const u = spoilt.get(key) || { on: 0, at: 0 }; spoilt.delete(key); spoilt.set(key, u); u.on++; if (spoilt.size > 2000) { let old = null; for (const [k, v] of spoilt) { if (v.on) continue; old ??= k; if (!v.at) { old = k; break; } } spoilt.delete(old); }   // one that landed goes before one that failed
  res.once?.('close', () => { u.on--; u.at = res.writableFinished && res.statusCode < 300 ? 0 : Date.now(); if (!u.on && !u.at && !first() && spoilt.get(key) === u) spoilt.delete(key); });   // it closes however the request ends. One that landed in the first minutes is kept, for it is newer than any temp file that the stop left beside the name (主开发 r19169)
}
/** …known by the mark; and in the first minutes of this hub, which knows nothing of an upload that its own stop cut off, by the temp file that it left beside the name (one of the last ten minutes:
 *  the hub may have been away for some of them) → '' | 'on' (one is under way) | 'failed' */
async function isSpoilt(key, target) {
  const u = spoilt.get(key), dir = path.dirname(target), own = `${path.basename(target)}.vsdav-`; if (u) return u.on > 0 ? 'on' : Date.now() - u.at < SPOILT_MS ? 'failed' : ''; if (!first()) return '';
  for (const n of await fsp.readdir(dir).catch(() => [])) if (n.startsWith(own) && Date.now() - (await fsp.stat(path.join(dir, n)).then((s) => s.mtimeMs, () => 0)) < 10 * 60e3) return 'failed';
  return '';
}
// U7 (主开发 r8259 (B)): THE DAV DOOR SEEN by the pod update's quiet rule — memory only. A request that CARRIES OR CHANGES a file (a
// file's read, a write, a copy, a move, a new folder, a removal) counts as a transfer in flight until its answer ends, and stamps
// activity; a listing or a probe (PROPFIND, OPTIONS, HEAD, the locks, PROPPATCH) stamps nothing — a mount that only asks whether the
// pod is there never holds it back (the coordinator's choice, said in kb-features)
const DAV_CARRIES = new Set(['GET', 'PUT', 'COPY', 'MOVE', 'MKCOL', 'DELETE']);
let davInFlight = 0, davActAt = 0;
const davState = () => ({ inFlight: davInFlight, actAt: davActAt });
function registerWebdav(app, { tokens }) {
  const WRITE_METHODS = new Set(['PUT', 'MKCOL', 'DELETE', 'MOVE', 'COPY', 'PROPPATCH', 'LOCK']);

  // lane hub-fuse-sync-guard: the share is any folder a person picked — a storage mount too — and a mounted client asks
  // continuously: every read and write below is ASYNC fs (a slow mount holds this request, never the server's loop)
  // …and only «there is none» is «no»: a disk that gave no answer fails the request (500). Taken for «no», a move that must not overwrite went over the file that stands there
  const none = (e) => !!e && (e.code === 'ENOENT' || e.code === 'ENOTDIR'), exists = (p) => fsp.access(p).then(() => true, (e) => { if (none(e)) return false; throw e; });
  const answered = (e) => none(e) || (!!e && ['ELOOP', 'EACCES', 'EPERM', 'ENAMETOOLONG', 'EINVAL'].includes(e.code));   // …the disk did answer, and nothing here is for this request (a link that leads to itself, a folder that is closed to VibeSpace, a name that this disk cannot have)
  app.use('/dav', async (req, res) => {
    // ── auth: Bearer mount token (rclone) OR Basic with the token as the
    // password (macOS Finder / Windows Explorer WebDAV clients only speak
    // Basic — Cmd+K → https://…/dav, any username, password = vsmt_…). Same
    // scoped-token model, different framing. ──
    const tok = tokens.resolve(bearerOf(req));
    if (!tok) {
      // Basic first: Finder needs a Basic challenge to show its login prompt.
      res.set('WWW-Authenticate', 'Basic realm="vibespace-dav", Bearer realm="vibespace-dav"');
      return res.status(401).end();
    }
    if (tok.mode === 'ro' && WRITE_METHODS.has(req.method)) return res.status(403).end();
    if (DAV_CARRIES.has(req.method)) {   // U7 (r8259 (B)): a request that carries or changes a file, while it runs and when it ends
      davActAt = Date.now();
      if (res && typeof res.once === 'function') {   // in flight only where the answer can tell its end (a caller's stand-in answer object cannot)
        davInFlight++;
        let ended = false; const end = () => { if (!ended) { ended = true; davInFlight--; davActAt = Date.now(); } };
        res.once('close', end); res.once('finish', end);
      }
    }

    // ── path resolution under the token's root (chroot) ──
    const rel = decodeURIComponent(req.path).replace(/\/+$/, '');
    const target = path.resolve(tok.root, '.' + (rel || '/'));
    if (target !== tok.root && !target.startsWith(tok.root + path.sep)) return res.status(403).end();
    const over = tokens.over?.(tok.id, tok.root);   // 主开发 r19005 / r19047: a push mount's pass, and what is known of its machine as this request begins, however long it takes; its uploads are counted from here, refused ones too
    if (over && req.method === 'PUT') over.began(res);
    if (req.method === 'PUT') uploadOf(`${tok.id}\0${target}`, res);   // B-7d92 (主开发 r19027): before the first question that may refuse it: a drive that comes and goes refuses the upload and is back for the DELETE
    if (DOOR.blocked(target)) return res.status(503).type('text/plain').send(DOOR.sentenceFor(target));   // B-afc4: answered, never read
    // B-fcc7 (主开发's small 1): what a WebDAV request ADDS — a PUT, a MKCOL here, a COPY's or a MOVE's destination below — into a
    // machine's pull folder that is not mounted is stranded under the next mount: refused with the row's state (the files route's words)
    // B-02f6 remainder: the writers' door (ASYNC — every caller awaits it): a write refused under a record whose real folder never
    // resolved waits for the proof (the record's real folder by the starter, kept per record)
    const pullRefusal = async (p) => { let s = null; try { s = await require('./machine-mounts.js').pullShadowOfReal(p, { writer: true }); } catch { s = null; } return s ? require('./machine-mounts.js').pullShadowBody(s).error : null; };
    if (req.method === 'PUT' || req.method === 'MKCOL') { const w = await pullRefusal(target); if (w) return res.status(503).type('text/plain').send(w); }
    // symlink escape: the closest EXISTING ancestor's realpath must stay inside
    const containedReal = async (p) => {
      let probe = p;
      for (;;) {
        try {
          const real = await fsp.realpath(probe);
          return real === tok.root || real.startsWith(tok.root + path.sep);
        } catch (e) { if (!answered(e)) return null; const up = path.dirname(probe); if (up === probe) return false; probe = up; }   // (not there yet: its folder decides; no answer: nobody knows, and the request says so)
      }
    };
    const unread = () => res.status(503).type('text/plain').send('the storage of this folder does not answer');
    const inside = await containedReal(target); if (!inside) return inside === null ? unread() : res.status(403).end();

    const davBase = '/dav';
    const relFromRoot = path.relative(tok.root, target);

    try {
      switch (req.method) {
        case 'OPTIONS': {
          // DAV class 2 (locking) is REQUIRED for macOS Finder to mount
          // read-write — with class 1 only, Finder silently mounts the volume
          // READ-ONLY no matter what the token allows (real report: userW's
          // Mac couldn't write into an rw share). Locks below are advisory
          // fakes (single-writer semantics don't matter for this bridge —
          // same approach as nginx dav_ext / many minimal servers).
          res.set({ DAV: '1, 2', Allow: 'OPTIONS, PROPFIND, PROPPATCH, HEAD, GET, PUT, MKCOL, DELETE, MOVE, COPY, LOCK, UNLOCK', 'MS-Author-Via': 'DAV' });
          return res.status(200).end();
        }
        case 'LOCK': {
          const lockToken = 'opaquelocktoken:' + crypto.randomUUID();
          const timeout = /Second-\d+/.exec(req.headers.timeout || '')?.[0] || 'Second-3600';
          res.set('Lock-Token', `<${lockToken}>`);
          res.type('application/xml');
          return res.status(200).send(`<?xml version="1.0" encoding="utf-8"?>\n<D:prop xmlns:D="DAV:"><D:lockdiscovery><D:activelock><D:locktype><D:write/></D:locktype><D:lockscope><D:exclusive/></D:lockscope><D:depth>infinity</D:depth><D:timeout>${timeout}</D:timeout><D:locktoken><D:href>${lockToken}</D:href></D:locktoken><D:lockroot><D:href>${req.baseUrl}${req.path}</D:href></D:lockroot></D:activelock></D:lockdiscovery></D:prop>`);
        }
        case 'UNLOCK':
          return res.status(204).end();
        case 'PROPPATCH': {
          // Accept-and-ignore (Finder sets mod times / Finder-info props on
          // every copy; failing this makes it roll back the whole write).
          res.type('application/xml');
          return res.status(207).send(`<?xml version="1.0" encoding="utf-8"?>\n<D:multistatus xmlns:D="DAV:"><D:response><D:href>${req.baseUrl}${req.path}</D:href><D:propstat><D:prop/><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response></D:multistatus>`);
        }
        case 'PROPFIND': {
          let st;
          try { st = await fsp.stat(target); } catch (e) { if (!answered(e)) throw e; return res.status(404).end(); }
          const depth = req.headers.depth === '0' ? 0 : 1;
          const out = [propfindEntry(hrefFor(davBase, relFromRoot, st.isDirectory()), path.basename(target) || '/', st)];
          if (depth === 1 && st.isDirectory()) {
            // AN ENTRY WHOSE OWN LOOK GIVES A FAULT TAKES NONE OF ITS NEIGHBOURS ALONG (a storage inside this folder that is gone, 主开发 r19569): one that this folder itself calls a folder, as every place of a mount is, stands in the
            // listing by its name, without size and times, and says 503 when it is opened; a link is left out, as one that leads nowhere is; a plain file ends the listing: left out, the client takes it for deleted
            const kinds = await fsp.readdir(target, { withFileTypes: true }).catch(async (e) => { if (answered(e)) throw e; return (await fsp.readdir(target)).map((name) => ({ name })); });   // (a disk that tells no kinds has each entry looked at for them, and one that is gone fails them all)
            for (const it of kinds) {
              const name = it.name, href = (dir) => hrefFor(davBase, path.join(relFromRoot, name), dir);
              try {
                const cst = await fsp.stat(path.join(target, name));
                out.push(propfindEntry(href(cst.isDirectory()), name, cst));
              } catch (e) {
                if (answered(e)) continue;
                if (it.isDirectory ? it.isDirectory() : e.code === 'ENOTCONN') out.push(propfindEntry(href(true), name, null));   // (no kind known: only a mount whose program ended says this)
                else if (!it.isSymbolicLink || !it.isSymbolicLink()) throw e;
              }
            }
          }
          res.status(207).set('Content-Type', 'application/xml; charset=utf-8');
          return res.end(`<?xml version="1.0" encoding="utf-8"?>\n<D:multistatus xmlns:D="DAV:">${out.join('\n')}</D:multistatus>`);
        }
        case 'HEAD':
        case 'GET': {
          let st;
          try { st = await fsp.stat(target); } catch (e) { if (!answered(e)) throw e; return res.status(404).end(); }
          if (st.isDirectory()) return res.status(403).end(); // clients list via PROPFIND
          res.set({ 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Last-Modified': new Date(st.mtimeMs).toUTCString() });
          const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
          let start = 0, end = st.size - 1;
          if (range && (range[1] || range[2])) {
            if (range[1]) { start = parseInt(range[1]); if (range[2]) end = Math.min(parseInt(range[2]), st.size - 1); }
            else { start = Math.max(0, st.size - parseInt(range[2])); } // suffix range
            if (start > end || start >= st.size) { res.set('Content-Range', `bytes */${st.size}`); return res.status(416).end(); }
            res.status(206).set('Content-Range', `bytes ${start}-${end}/${st.size}`);
          } else res.status(200);
          res.set('Content-Length', String(end - start + 1));
          if (req.method === 'HEAD') return res.end();
          if (st.size === 0) return res.end();   // an EMPTY file has no byte to read: a reader asked for bytes 0 to -1 throws, and the file answered 500
          const stream = fileReader(target, res, { start, end });   // closed with its reply (a mount that ends a read in the middle left the file open here); a file that does not open is answered by a status
          stream.once('end', () => { if (stream.bytesRead !== end - start + 1) res.destroy(); });   // shorter than its stat said by now: the length promised is not there, and the one who asked would wait for it on a connection that stays open
          if (over && start === 0 && end === st.size - 1) stream.once('end', () => { if (stream.bytesRead === end + 1) over.seen(target, st.ctimeMs); });   // 主开发 r19047: read whole by that program: this version is no news to it
          return stream.pipe(res);
        }
        case 'PUT': {
          let st = null;
          try { st = await fsp.stat(target); } catch { /* new file */ }
          if (st?.isDirectory()) return res.status(409).end();
          if (!(await exists(path.dirname(target)))) return res.status(409).end(); // WebDAV: parent must exist
          if (req.destroyed) return;   // gone while the folder was being asked: its `aborted` is past, and nothing would end the file made here
          const tmp = target + '.vsdav-' + crypto.randomBytes(4).toString('hex');
          let wFailed = null;   // the stream's own failure (r4634 small c): one answer, and nothing renamed after it
          const w = fs.createWriteStream(tmp, { mode: 0o644 });
          w.on('error', (e) => { wFailed = wFailed || e || new Error('write failed'); fsp.unlink(tmp).catch(() => {}); if (!res.headersSent) res.status(500).end(); });
          req.pipe(w);
          w.on('finish', () => { w.landing = landUpload(tmp, target, !!st, res, () => wFailed, over); });   // B-ddf3 unit 3: synced, then renamed (landUpload, above); its own promise kept on the stream (its end is a fact a reader can wait for)
          req.on('aborted', () => { try { w.destroy(); } catch {} fsp.unlink(tmp).catch(() => {}); });
          return;
        }
        case 'MKCOL': {
          if (await exists(target)) return res.status(405).end();
          if (!(await exists(path.dirname(target)))) return res.status(409).end();
          await fsp.mkdir(target);
          return res.status(201).end();
        }
        case 'DELETE': {
          if (!(await exists(target))) return res.status(404).end();
          const sp = await isSpoilt(`${tok.id}\0${target}`, target), name = path.basename(target);   // B-7d92
          if (sp) return res.status(409).type('text/plain').send(sp === 'on' ? `${name} is still being uploaded, so it was not deleted. Try again when that has ended.` : `The last upload of ${name} failed, so it was not deleted. Try again in two minutes.`);
          const from = over?.from(target);   // 主开发 r19005: an editor there that keeps its old text under another name while it saves, and then takes that away: the text was changed here, so it stays, by its own name
          if (from && (await fsp.stat(target)).isFile()) { await beside(from, (to) => fsp.rename(target, to).then(() => true)); over.kept(); return res.status(204).end(); }
          await fsp.rm(target, { recursive: true, force: true });
          return res.status(204).end();
        }
        case 'MOVE':
        case 'COPY': {
          const destHdr = req.headers.destination || '';
          let destPath;
          try { destPath = decodeURIComponent(new URL(destHdr, 'http://x').pathname); } catch { return res.status(400).end(); }
          if (!destPath.startsWith(davBase + '/') && destPath !== davBase) return res.status(502).end();
          const destRel = destPath.slice(davBase.length).replace(/\/+$/, '');
          const dest = path.resolve(tok.root, '.' + (destRel || '/'));
          if (dest !== tok.root && !dest.startsWith(tok.root + path.sep)) return res.status(403).end();
          { const w = await pullRefusal(dest); if (w) return res.status(503).type('text/plain').send(w); }   // B-fcc7: a destination in a pull folder that is not mounted
          const destInside = await containedReal(dest); if (!destInside) return destInside === null ? unread() : res.status(403).end();
          if (!(await exists(target))) return res.status(404).end();
          const overwrite = (req.headers.overwrite || 'T').toUpperCase() !== 'F';
          const existed = await exists(dest);
          if (existed && !overwrite) return res.status(412).end();
          const moves = req.method === 'MOVE', its = over && moves ? over.from(target) || await changedHere(target, over) && target : null, was = over && moves ? await fsp.stat(target) : null;
          if (existed) await fsp.rm(dest, { recursive: true, force: true });
          if (moves) { await fsp.rename(target, dest); over?.carries(target, dest); }
          else await fsp.cp(target, dest, { recursive: true });
          if (its) over.moved(dest, its, (await fsp.stat(dest)).ctimeMs); else await cameIn(dest, over, was);   // a file that was changed here is that also under its new name
          return res.status(existed ? 204 : 201).end();
        }
        case 'LOCK':
        case 'UNLOCK':
          return res.status(501).end();
        default:
          return res.status(405).end();
      }
    } catch (e) {
      if (!res.headersSent) res.status(500).json({ error: e.message });
    }
  });
}

module.exports = { MountTokens, registerWebdav, LINK_PREFIX, bearerOf, davState };
