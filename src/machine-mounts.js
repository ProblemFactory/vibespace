// MachineMounts (B-f3e8) — ONE mount manager for both directions on any
// machine (machine = a host record, transport ssh|dial):
//   push: THIS instance's folder mounted ON the machine over the /dav bridge
//         (was src/host-mounts.js — tunnel-first via reverseForward, OS-aware
//         rclone/mount_webdav/net-use; scoped vsmt_ tokens)
//   pull: the machine's folder mounted INTO this workspace over the device
//         link (was src/device-mounts.js — serve-folder → tcp-forward →
//         rclone webdav, read-only)
// Records live in data/machine-mounts.json keyed by hostId + dir; a one-time
// constructor migration ingests the legacy host-mounts.json (→ dir:'push')
// and device-mounts.json (deviceId → hostId, dir:'pull'), then renames both
// to *.migrated. Every data path rides hosts.device(hostId) — the SAME
// manager works for ssh (daemon over ssh --stdio) and dial (daemon dialed in)
// machines, which is the whole point of the unification.
//
// Persistence semantics: push mounts live on the REMOTE (rclone there
// survives us; restore() re-owns tunnel ports so they heal after our
// restart); pull mounts' live chain (serve-folder + bridge + rclone) is
// in-memory — restore()/onMachineLinked() remount recorded pulls (auto-heal;
// a pull whose machine is offline stays recorded + pending).
'use strict';

const os = require('os');
const fs = require('fs');
const path = require('path');
const SR = require('./store-read.js'); // remainder of B-f276 (bl-jobs): a read that FAILED is no answer — held, never written over
const RC = require('./remote-command.js');   // B-3972: the one road a command takes to another machine's login shell
const HOLD = require('./store-read-hold.js');   // B-f276 family unit 2 commit 3: the kept copies' question (copiesOf)
let noSyncSaid = false;   // B-574d «mounts-and-forwards» (主开发 r4751, lane nl-mounts): machine-mounts.json's file system with no sync at all is said once a run
const sayNoSync = (log, w) => { if (!noSyncSaid) { noSyncSaid = true; log(w); } };
const { execFile } = require('child_process');   // (B-323e: its two probe children — ls, realpath — ride THE STARTER)
const PI = require('./proc-identity.js');   // B-323e: a probe child's end the hub may never hear, asked of /proc by its pid
const MD = require('./server/push-mount-door.js'); // B-7f0b (r1220): a push mount's tunnel ends at its OWN door (that mount's /dav, its own pass), never the hub's whole web port
const MW = require('./mount-error-words.js'); // B-af94: every refusal and row words BY CODE — the page words them in its language
const { refusedByName } = require('./device-acts.js'), AS_HUB = 'system:machine-mounts';   // row B-0577: whose act a mount's is — the person's who pressed, else the hub's
const DM = require('./device-mount'); // the pull chain (B-fcc7: read at each call — test-pull-refresh §15 drives the manager over a stub chain)
// cure 4 (the readers' should): a pull the person REMOVED while the mount it was asked for waited is refused to the caller
// that asked (mountPull / remount) with these words — whatever road the removal took (the boot's mark, the release, the
// mount landing, a throw on the way) — never a 200 with live:false for a record that is gone. The code names it in-process
// (logs, the suite); the routes answer the words (server.js takes no line)
const removedWhileMounting = () => MW.refusal('mount_removed');
const { rcloneMountArgs, shellWords, SSH_HOST_WEBDAV_ROW } = require('./mount-argv.js');   // THE mount argv (B-069b: the push mount's too)
const PP = require('./push-place.js');   // 主开发 r18809 B: what a push mount keeps on its machine, and the scripts that ask it there

const PAIR_GRACE_MS = 120000;   // B-844b r4: after a start, the mount that worked LAST (else the elder) keeps its folder while the machines redial; then a held record that can mount takes over from a holder that cannot
/** a push mount whose waiting files lie in a place of its own that the hub can ask about: the mount program's (a system's own mount keeps its files itself) */
const asksPlace = (rec) => rec.dir === 'push' && !!rec.place && rec.mode === 'rw' && /^rclone-/.test(String(rec.method));
const LET_GO_MS = 20000;   // B-844b r4: how long a heal waits for a pull REMOVED from its folder to let it go
const ASK_WAIT_MS = 15000;   // how long a person's press waits for that machine's word on the files that wait there
const UP_SAVED_MS = 600e3, KEPT_SAID_MS = 7 * 86400e3;   // 主开发 r19005: the time at which nothing waited on a push mount's machine is written down every ten minutes; a row says for a week what was kept here
const LEFT_EVERY_MS = 900e3, LEFT_AGE_MIN = 10;   // …and how often the hub itself looks for files that older mounts left there, none of the last minutes
const noWord = (r) => !String((r && r.stdout) || '').trim() && MachineMounts.prototype._notReached(r);   // a run that said nothing and was not reached
const START_MARK = 'vibespace: a start of this mount', NOT_AGAIN = new Set(['push_again_failed', 'push_again_silent', 'push_again_goes_on', 'push_still_used', 'push_not_known', 'push_port_taken', 'push_point_taken_again', 'push_address_changed']);
const PROBE_STUCK_MS = 60000;   // 主开发's small 2: a probe child still alive past this is said once (its folder not judged meanwhile)
/** B-323e (its reader's M2): a child of THE STARTER whose end this hub may NEVER hear — killed at its bound and asleep in the kernel
 *  (a dead mount), or started by a starter that then stopped answering; a fault ends the starter, never its children — so its pid and
 *  start time are kept and its end is asked of /proc when it is owed (as mounts.js _probeMountpoint's held mark, B-91aa — but see no
 *  /proc below): no such process, a zombie, or that pid now another process's (its start differs) ⇒ ended.
 *  THE ANCHOR IS THE STARTER'S REPLY, NEVER A CLOCK (主开发 r1284 (3)): kept at its «timeout» (onTimeout — the child it just killed is
 *  still there, so the process at that pid IS the child) or at the no answer itself; a child already ended when kept (no such process,
 *  a zombie) is gone for good. NO /proc (r1284 (4)): /proc's silence is no evidence — there the KERNEL is asked by signal 0 (a
 *  syscall, no child started) — and so for a pid /proc says nothing of: the child still there ⇒ held (until its late end or its end),
 *  none (or a pid not ours) ⇒ gone; a late end that can never come (its starter faulted) never holds a flight for good (its
 *  re-read's M1). mounts.js's held mark reads /proc's silence as gone — this file asks the kernel instead. LEFT: the kernel's
 *  witness has no identity — a pid another process of this user took holds the flight for that process's life (said in the kb) */
function heldChild(pid) {
  if (!pid) return { pid: 0, gone: () => true };
  const kernel = () => { try { process.kill(pid, 0); return false; } catch { return true; } };   // signal 0: a syscall, no child started
  if (!PI.hasProc()) return { pid, gone: kernel };   // no /proc: the kernel by signal 0
  const st0 = PI.statOf(pid);
  if (st0 === null || (st0 && st0[0] === 'Z')) return { pid, gone: () => true };
  const start = st0 ? st0[1] : null;
  return { pid, gone() { const st = PI.statOf(pid); if (st === undefined) return kernel(); return st === null || (!!st && (st[0] === 'Z' || (start != null && st[1] !== start))); } };   // a read that says nothing for it: the kernel (its re-read)
}
/** THE one `ls` child of this file (spawn-env-census: one probe site) — never node fs on a mount point. `names` asks `ls -A`
 *  for the folder's entries (B-fcc7: is a released pull's bare folder empty?). Bounded (8 s), ended by its handle.
 *  → { ok, empty } (empty: null unless `names`). */
function lsChild(mp, { names = false, ms = 8000 } = {}) {   // → ok: true / false (no answer in time, an error) / null (it could not start, or no answer from the starter); exited: the child's own end
  // B-323e (its mount half, lane bl-machines-b): THE STARTER runs it (src/server/child-starter.js — a fork of a few MB, never the hub's
  // 4.5–5 GB process; the pull sweep asks it every 90 s for each live pull). Its answers read as the release read its own child:
  // ended 0 = ok, ended else or killed at its bound = false, never started or NO ANSWER from the starter = null (no verdict: a slow
  // starter is never «the mount is down»); the names captured past the release's 4096 characters end the child (more names than that
  // = not empty). `exited` = the child's own end: at the answer, or — killed at its bound and still asleep — when it ends at last;
  // `held` = such a child, kept for its owner to ask /proc (heldChild) when its end may never be heard
  let exitedRes, held = null; const exited = new Promise((r) => { exitedRes = r; });
  const S = require('./server/child-starter').childStarter();
  return S.run('ls', names ? ['-A', mp] : [mp], { timeoutMs: ms, capture: names, maxBuffer: 4096, envAdd: { PATH: process.env.PATH || '' }, onTimeout: (pid) => { held = heldChild(pid); }, onLateExit: () => exitedRes() })
    .then((r) => {
      if (r && r.unknown && r.pid) return { ok: null, empty: null, exited, held: heldChild(r.pid) };   // started, then no answer: it may still run
      // (said: a no answer with no pid — the starter froze before its «started» line — is let go at once: its child, if any, is not known)
      if (!r || r.unknown || !r.started) { exitedRes(); return { ok: null, empty: null, exited }; }
      if (r.timedOut) return { ok: false, empty: null, exited, held: held || heldChild(r.pid) };   // its end comes through onLateExit, or of /proc
      exitedRes();
      if (r.overflow) return { ok: true, empty: names ? false : null, exited };
      return { ok: r.code === 0 && !r.error, empty: names && r.code === 0 && !r.error ? String(r.stdout || '').length === 0 : null, exited };   // a name of spaces is a name
    }, () => { exitedRes(); return { ok: null, empty: null, exited }; });
}

// B-02f6 remainder (1) (主开发 r1160 / r1178): the PROOF that a writer refused under a pull record whose real folder never resolved
// would reach a LIVE pull through that record's link — the record's real folder by THE STARTER's child, its answer kept per record
const PROOF_MS = 3000;          // the proof child's own bound (the starter answers `unknown` past it and its guard)
const PROOF_KEEP_MS = 10000;    // its answer is kept for the record this long — a pass as much as a refusal (a writer in a loop starts no child a write)
const PROOF_KIDS_MAX = 2;       // at most this many proof children IN FLIGHT (asked, not answered) — another ask meanwhile keeps its refusal, nothing kept
/** A folder's REAL path by THE STARTER (src/server/child-starter.js): a writer in a loop drives the proof's road, and the hub's main
 *  process starts no program on such a road (B-323e) — `realpath -m`, bounded PROOF_MS → { real (null: no answer), slow (the child
 *  TIMED OUT inside its bound — a starter fault's «unknown» is not slowness, r1274) }. Nothing here waits on the child's end after its answer. */
async function starterRealpath(p, { ms = PROOF_MS } = {}) {
  const lex = path.resolve(String(p || '/'));
  let r = null; try { r = await require('./server/child-starter').childStarter().run('realpath', ['-m', '--', lex], { timeoutMs: ms, capture: true, maxBuffer: 8192, envAdd: { PATH: process.env.PATH || '' } }); } catch { r = null; }
  const slow = !!(r && r.timedOut);   // ONLY a real timeout is slow (r1274): a starter fault's «unknown» and a throw are answers — no folder was slow
  const out = r && !slow && r.code === 0 ? String(r.stdout || '').replace(/\n$/, '') : '';
  return { real: out.startsWith('/') ? out : null, slow };
}
/** The proof's record as it stands — its FOLDER (all realpath reads): an edit of it is another question («never again» ends there) */
const proofSig = (rec) => rec.id + '\u0000' + path.resolve(String(rec.mountpoint || ''));

/** B-844b: a folder's REAL path — symlinks resolved — by a child `realpath -m` (never node fs on a path that may be a mount
 *  point), bounded (6 s); a host without GNU realpath (the child refuses) takes the path as written (resolved); a child that did
 *  not ANSWER in time (a wedged FUSE target) is no answer — null, so the next check asks again (r5: never cached as written). */
function realpathChild(p, { ms = 6000, onExit = null, onHeld = null } = {}) {   // r6: onExit — the child's own end (a stuck child is never doubled); onHeld — one whose end may never be heard (heldChild)
  // B-323e (its mount half): THE STARTER runs it, as lsChild; no answer from the starter = no answer (null, asked again)
  const lex = path.resolve(String(p || '/'));
  let gone = false; const exited = () => { if (!gone) { gone = true; try { onExit && onExit(); } catch { } } };
  const S = require('./server/child-starter').childStarter();
  const keep = (pid) => { try { onHeld && onHeld(heldChild(pid)); } catch { } };
  return S.run('realpath', ['-m', '--', lex], { timeoutMs: ms, capture: true, maxBuffer: 8192, envAdd: { PATH: process.env.PATH || '' }, onTimeout: (pid) => keep(pid), onLateExit: exited })
    .then((r) => {
      if (r && r.unknown && r.pid) { keep(r.pid); return null; }   // started, then no answer: it may still run
      if (!r || r.unknown) { exited(); return null; }
      if (!r.started) { exited(); return r.error === 'ENOENT' ? lex : null; }   // r7: no realpath on this host ⇒ as written (final); another error ⇒ no answer
      if (r.timedOut) return null;   // its end comes through onLateExit
      exited();
      if (r.overflow) return null;
      const out = String(r.stdout || '').replace(/\n$/, '');
      return r.code === 0 && out.startsWith('/') ? out : lex;
    }, () => { exited(); return null; });
}

// THE PIN is the hub's: ONE place, src/rclone-pin.js (主开发 r10320 — a second spelling here before), with the vendor's digests and this
// install's script (≥1.66 brings `rclone nfsmount`: macOS without macFUSE, 2.369.12)
const RCLONE_PIN_MOD = require('./rclone-pin.js');

const STORE_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);   // machine-mounts.json: {mounts: [...]}
const legacyKey = (r) => String((r && (r.id || r.mountpoint)) || '');   // r4985: a legacy record's key in the lift's judged list

/** the tunnels of this hub's that stand, each with the moment since when: a break ends it, and the next one begins anew */
class Since extends Map { add(id) { if (!this.has(id)) this.set(id, Date.now()); return this; } }
/** what a push mount brought or read, by the file (`_comesIn`): bounded, the oldest first; never one that keeps a changed file's own name */
const CAME_MOST = 20000, note = (came, file, c) => { came.delete(file); came.set(file, c); if (came.size > CAME_MOST) for (const [k, v] of came) if (!v || !v.from) { came.delete(k); break; } };

class MachineMounts {
  /** @param deps { hosts, mountTokens, publicUrl:()=>string|null, localPort:()=>number|null, rcloneBin:()=>string, broadcast, log } */
  constructor({ dataDir, hosts, mountTokens, publicUrl, localPort, rcloneBin, broadcast, log, storeWriter = null }) {
    this._storeWriter = storeWriter;   // B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): the store writer machine-mounts.json is written by (a suite's; else the process's)
    this.dataDir = dataDir;
    this.hosts = hosts;
    this.mountTokens = mountTokens;
    this.publicUrl = publicUrl || (() => null);
    this.localPort = localPort || (() => null);
    this.rcloneBin = rcloneBin || (() => 'rclone');
    this.broadcast = broadcast || (() => {});
    this.log = log || (() => {});
    this._ups = new Map(); if (mountTokens) mountTokens.over = (id, root) => this._comesIn(id, root);   // 主开发 r19005 (_comesIn)
    this._doors = new Map();   // B-7f0b: a push mount's id → the PROMISE of its own door (src/server/push-mount-door.js; r1317 (2): kept while it opens, so two re-owns share one)
    this._file = path.join(dataDir, 'machine-mounts.json');
    this._legacyHolds = new Map();   // B-f276 slice legacy-mounts-gap (主开发 r4985): a legacy store whose read FAILED → its hold (one a store)
    // 2b commit 3 (主开发 r3648 / r3790): the hold is the FAMILY HELPER's (src/store-read-hold.js) — torn bytes at a start HOLD while
    // they are copied aside off the loop (once a content), then the list starts empty (its time cut marked at the lift); a failed read
    // holds, read again off the loop (past the helper's bound, said); the one-time legacy ingest is the boot's road only — after a
    // torn boot it waits for the next start
    this._hold = HOLD.create({
      file: this._file, valid: STORE_SHAPE, code: 'mounts-unread', aside: (mark) => this._asideName(mark),
      words: (f) => this._heldWords(f), log: (m) => this.log(m), onLift: (value, info) => this._lifted(value, info),
    });
    // B-574d (r4796): a list made AGAIN in this process (a suite's restart on the same data folder) lands what the last one still owed
    // before it reads the file; a hub's start owes nothing (pending() is false: no wait)
    { const W = this._writer(); if (W.pending(this._file)) W.flushSync([this._file], { waitedBy: 'machine-mounts.json, a list made again in this process' }); }
    let read;
    try { read = { text: fs.readFileSync(this._file, 'utf-8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: STORE_SHAPE });
    if (this._hold.start(a0) !== 'held') this._loadAnswer(a0); else this._state = { mounts: [] };   // held: no mount listed until the lift
    // one-time hygiene: strip trailing slashes off legacy pull remotePaths —
    // slashed records predate the 2.168.0 intake normalization, never
    // dedup-match a re-added clean path (duplicate records on one mountpoint
    // cross-teardown each other), and fed the serve-folder double-slash 403
    let normed = false;
    for (const m of this._state.mounts || []) {
      if (m.dir === 'pull' && typeof m.remotePath === 'string' && /\/+$/.test(m.remotePath) && m.remotePath !== '/') {
        m.remotePath = m.remotePath.replace(/\/+$/, '') || '/';
        normed = true;
      }
    }
    if (normed) this._save({ now: true, boot: true, why: 'the start\'s hygiene' });   // B-574d (r4758): the start's save lands at once
    this._live = new Map(); // pull rec.id → { teardown, mountpoint }
    this._realMp = new Map(); // B-844b: pull rec.id → its mount point's REAL path (a child's realpath; as written until resolved)
    this._startedAt = Date.now();   // B-844b r4: the pair rank's grace (PAIR_GRACE_MS) runs from here
    this._held = new Map();   // B-844b / B-6c4f: pull rec.id → { kind, otherId, code, params, words } — a younger record on a folder another holds
    this._mounting = new Set(); // pull rec.id (single-flight)
    // Push tunnel ownership: rec.id whose reverse-forward listener was
    // established by THIS process. The boot re-own (restore→onMachineLinked)
    // is otherwise the ONLY attempt — ssh machines never dial in, the daemon
    // reaps a disowned listener after ~10min, and the machine-side rclone
    // STAYS in its mount table while pointing at the dead 127.0.0.1 port
    // (so the mount-table probe below can't see it) — review finding.
    this._pushTunnelOwned = new Since();
    this._pushRetryAt = new Map(); // push rec.id → next re-own attempt ts
    // Pull health sweep: a live pull whose LISTING hangs (its machine-side
    // serve-folder died with a daemon re-exec while the record still thinks
    // it's live — real Mac report) is torn down + remounted. Child-process ls
    // only (never node fs on a fuse mountpoint — §2.108.3 threadpool lesson).
    this._sweep = setInterval(() => this._healthSweep().catch(() => {}), 90000);
    if (this._sweep.unref) this._sweep.unref();
  }

  /** One-time ingest of the two pre-B-f3e8 stores. deviceId → hostId via the
   *  dial host record (hosts' dial-token migration runs FIRST in server.js,
   *  so the record is guaranteed). LOSSLESS is load-bearing (review-confirmed
   *  failure mode: rename-after-swallowed-save-error loses every record on an
   *  ENOSPC boot): each store is ingested per-file (one corrupt file can't
   *  take the other's data with it), the merged store is saved STRICTLY and
   *  re-parsed, and a legacy file is renamed .migrated only when it was
   *  actually ingested AND the save verified. */
  _migrateLegacy() {
    const hmF = path.join(this.dataDir, 'host-mounts.json');
    const dvF = path.join(this.dataDir, 'device-mounts.json');
    // B-f276 slice legacy-mounts-gap (主开发 r4985, lane lg-remote-hardening): each store read ONCE through store-read's answer — never
    // existsSync (false for a stat that FAILED too: an EACCES or an EIO was «nothing to do») and never one catch for a failed read and
    // torn bytes alike (both were -1, and the list was saved without that store's records: no later start ingested it again). MISSING:
    // nothing to do. DATA: ingested. TORN: kept in place, said with the words that name the kept file (a person's file to fix). A read that
    // FAILED: HELD and OWED (-2) — the family helper reads it again off the loop (its records join the list at its lift) and the list saved
    // below carries the owed mark, so a later start ingests it again; nothing of it is renamed until a start's verified save
    const ingest = (file, map) => {
      let read; try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }
      const la = SR.storeAnswer(read, { valid: STORE_SHAPE });   // a legacy store's answer
      if (la.state === 'missing') return null; // nothing to do
      if (la.state === 'unreadable') { this._legacyHeld(file, map, la); return -2; }   // HELD (said by the helper: held and read again)
      // r5127: torn bytes at a start are OWED too (the mark below) — a repaired file is read at the next start; no word advises deleting the list
      if (la.state !== 'data') { this.log(`legacy store ${file} did not parse (${la.why}) — kept in place under its own name (fix it or remove it: the next start reads it again, the list keeps it owed)`); return -1; }   // B-ae8c (r11934): a file by its whole path (masked at the two doors), never a name
      // its gate (test-hosts-held-census's lookup control): a record whose LOOKUP throws (the machines answering by a throw) is no crash
      // of the start — the store stays in place under its name and OWED (-3: read, its records not judged now); the next start tries again
      try { return this._ingestLegacy(file, la.value, map, { judged: this._judgedOf(file) }).length; }
      catch (e) { this.log(`${file}: its records could not be judged now (${(e && (e.code || e.name)) || 'an error'}) — kept in place, owed to the next start`); return -3; }   // r5127: the code or the error's name only (a message can carry a path)
    };
    const nPush = ingest(hmF, (m) => ({ ...m, dir: 'push' }));
    const nPull = ingest(dvF, (m) => ({
      id: m.id, dir: 'pull',
      // the B-f276 remainder (H10, its read S1): while hosts.json is HELD no device can be looked up — the key is derived as the
      // pairing minted it: a graduated ssh machine's device id is `grad-<its host id>`, a pure dial device's host is `host-dial-<id>`
      // (a wait wrote machine-mounts.json anyway and the one-time ingest never ran again: every pull mount was lost)
      hostId: (this.hosts.held?.() ? null : this.hosts.findByDeviceId?.(m.deviceId)?.id) || (/^grad-/.test(String(m.deviceId || '')) ? String(m.deviceId).slice(5) : 'host-dial-' + String(m.deviceId || '').replace(/[^\w-]/g, '')),
      remotePath: m.remotePath, mountpoint: m.mountpoint, createdAt: m.createdAt,
    }));
    if (nPush === -2 || nPull === -2) this._state.legacyOwed = true;   // OWED (r4985): the next start ingests it again (the mark _loadAnswer reads)
    if (nPush === -3 || nPull === -3) this._state.legacyOwed = true;   // a lookup that threw: owed too (its gate)
    if (nPush === -1 || nPull === -1) this._state.legacyOwed = true;   // r5127: torn bytes owed too — a repaired file is read at the next start
    if (nPush === null && nPull === null) return;
    try {
      // B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): the boot's one-time ingest keeps a SYNCED replace (src/fd-close.js
      // renameSynced: at the start, once, its read-back right after it) — a failed sync or close is a failed save HERE: the legacy stores
      // are never renamed away beside a store not on disk, and the ingest is marked OWED (r4796's also: a later save of the merged list
      // would otherwise leave them behind for good — the next start runs it again, its dedupe taking nothing twice)
      const json = JSON.stringify(this._state, null, 2);
      require('./fd-close.js').renameSynced(this._file + '.tmp', this._file, json, { mode: 0o600, where: 'machine-mounts.json', say: (w) => sayNoSync(this.log, w) });
      JSON.parse(fs.readFileSync(this._file, 'utf-8')); // verify before renaming legacy stores
      this._asked = json;
    } catch (e) { this._state.legacyOwed = true; this.log('migration save FAILED — legacy stores kept, will re-run next boot: ' + ((e && (e.code || e.name)) || 'error')); return; }
    try { if (nPush >= 0 && fs.existsSync(hmF)) fs.renameSync(hmF, hmF + '.migrated'); } catch { }
    try { if (nPull >= 0 && fs.existsSync(dvF)) fs.renameSync(dvF, dvF + '.migrated'); } catch { }
    // its read (MUST 2): a store ingested wholly at a start leaves no judged list behind (the file is renamed above)
    if (this._state.legacyHandled) { for (const [f, n] of [[hmF, nPush], [dvF, nPull]]) if (n !== null && n >= 0) delete this._state.legacyHandled[path.basename(f)]; if (!Object.keys(this._state.legacyHandled).length) delete this._state.legacyHandled; }
    const migrated = (nPush > 0 ? nPush : 0) + (nPull > 0 ? nPull : 0);
    if (migrated) this.log(`migrated ${migrated} legacy mount record(s) into machine-mounts.json`);
  }

  /** one legacy store's records into the list (`st` its whole value) → the records ADDED. r4039 (f): a record the list already holds (the
   *  SAME record: its id, mount point and birth — an owed ingest after a lift) is skipped in silence; one whose id or mount point a
   *  DIFFERENT record of the list holds (a person's newer mount, made while the store was held) is PASSED OVER — the live one wins — and
   *  said by its store and count, once a run (主开发 r4985 (b)): never dropped in silence. Its read: a PUSH mount point is a path on ITS
   *  machine — it meets only a push record of the same machine (a PULL mount point is a folder of this hub: any pull record there);
   *  `judged` — the records a lift already judged (added, passed over or the same): skipped in silence, so the person's acts since stand
   *  (a mount removed after the lift stays removed) */
  _ingestLegacy(file, st, map, { judged = null } = {}) {
    const same = (r, m) => m.id === r.id && (m.mountpoint || null) === (r.mountpoint || null) && (m.createdAt || null) === (r.createdAt || null);
    const added = [], passed = [];
    for (const r of (Array.isArray(st && st.mounts) ? st.mounts : []).map(map)) {
      if (judged && judged.has(legacyKey(r))) continue;
      const meets = this._state.mounts.filter((m) => m.id === r.id || (r.mountpoint && m.mountpoint === r.mountpoint && (r.dir === 'pull' ? m.dir === 'pull' : m.dir !== 'pull' && m.hostId === r.hostId)));
      if (!meets.length) added.push(r);
      else if (!meets.every((m) => same(r, m))) passed.push(r);
    }
    this._state.mounts.push(...added);
    // r5127 MUST 2: by its store and a COUNT — no mount point (a path on a paired machine or a hub folder), no host, no account
    if (passed.length) this.log(`${file}: ${passed.length} legacy mount record(s) passed over — a mount the list already holds has the same id or mount point (that newer one is kept)`);
    return added;
  }
  /** the records of `file` a lift already judged (its read, MUST 2) — a Set of their keys, or null */
  _judgedOf(file) { const j = this._state.legacyHandled && this._state.legacyHandled[path.basename(file)]; return Array.isArray(j) ? new Set(j) : null; }
  /** HELD (主开发 r4985): a legacy store whose read FAILED — the family helper's hold over it, read again off the loop on its ladder. Its
   *  journal line says it is held and read again (never the advice to delete a store); the family's notice names it while it holds */
  _legacyHeld(file, map, a) {
    let h = this._legacyHolds.get(file);
    if (!h) {
      const base = path.basename(file);
      h = HOLD.create({ file, valid: STORE_SHAPE, code: 'legacy_mounts_unread', aside: (mark) => file + '.corrupt-' + mark,
        words: (f) => `${base} (an older list of this hub's mounts with its machines) could not be read (${f && f.code}) — VibeSpace reads it again by itself; its mounts join the list when it reads, and nothing of it is renamed or removed until then`,
        log: (m) => this.log(m), onLift: (value, info) => this._legacyLifted(file, map, value, info) });
      this._legacyHolds.set(file, h);
    }
    if (!h.held()) h.start(a);
  }
  /** the legacy hold LIFTED: `value` the records read (null: torn bytes, a copy kept aside as `setAside`, or the file gone). Its records
   *  join the list NOW (from the helper's value: no synchronous read of the data folder on the loop) and are saved, their machines healed
   *  if linked; the file keeps its name and the mark stays — the next start ingests it again (the same records: no second copy) and
   *  renames it after its verified save (主开发 r4985 (c): nothing of a legacy store renamed or removed while any part of it is unread) */
  _legacyLifted(file, map, value, { setAside = null } = {}) {
    // its read (SHOULD 3): torn at a read again, the list already keeps the store OWED — fixing the file is enough; never «delete the list»
    if (!value) { this.log(setAside ? `legacy store unreadable — kept in place under its own name (fix it or remove it: the next start reads it again, the list keeps it owed): ${file}: torn bytes (a copy kept aside as ${setAside})` : `${file} is gone — nothing of it to ingest`); return; }
    // r5127 MUST 1: an EARLIER lift's judgment (the store held a second time, across a start) is handed to this ingest, and the list saved is
    // the UNION of the earlier names and this lift's — a mount removed after a lift stays removed on every road, nothing said twice
    const earlier = this._judgedOf(file);
    let added;
    try {
      added = this._ingestLegacy(file, value, map, { judged: earlier });
      // its read (MUST 2): what this lift JUDGED is saved with the mark — the next start skips it (a mount the person removes since stays removed)
      this._state.legacyHandled = { ...(this._state.legacyHandled || {}), [path.basename(file)]: [...new Set([...(earlier || []), ...(Array.isArray(value.mounts) ? value.mounts : []).map(map).map(legacyKey)])] };
    } catch (e) { this.log(`${file}: its records could not be judged at the lift (${(e && (e.code || e.name)) || 'an error'}) — kept in place, owed to the next start`); return; }   // r5127: the store stays owed (the mark saved at its start)
    this._state.legacyOwed = true;
    this._save();
    this.log(`${file} read again: ${added.length} legacy mount record(s) listed now — the file keeps its name until a start saves the list`);
    if (!added.length) return;
    this._notify();
    // its read (SHOULD 1): ONLY the records it added are healed — a person's live mounts on that machine are never torn down for it
    for (const hostId of new Set(added.map((r) => r.hostId))) { try { if (this._online(hostId)) this.onMachineLinked(hostId, new Set(added.map((r) => r.id))); } catch { } }
  }

  /** remainder of B-f276 (bl-jobs, the store-read law over machine-mounts.json — every mount of a paired machine, each push
   *  record's vsmt_ tokenId): data → loaded · missing → empty, then the one-time legacy ingest (as before) · torn bytes → backed
   *  up (a copy), then empty and the ingest, as before · a read that FAILED (EIO, EACCES, a timeout on network storage) →
   *  HELD: no mount is listed, NOTHING is written over the file (_save refuses; the legacy ingest — which saves — never runs),
   *  the orphan-token sweep revokes nothing (every push token would read as an orphan), a person's mount / unmount / remount is
   *  refused by name, and the file is read again off the loop; read, the boot's restore runs then */
  _loadAnswer(a, { atLift = false } = {}) {   // data | missing — the start's answer, or a lift's (torn bytes kept: missing + setAside)
    this._state = a.state === 'data' ? a.value : { mounts: [] };
    if (!Array.isArray(this._state.mounts)) this._state.mounts = [];
    this._asked = a.state === 'data' ? JSON.stringify(this._state, null, 2) : null;   // B-574d (r4796 (b)): the bytes read — a save that would write them again writes nothing
    // B-f276 family unit 2 (主开发 r3081): TORN BYTES NEVER LIFT AS AN EMPTY LIST BY THEMSELVES — the orphan token sweep (restore's
    // first step) would revoke every machine's reverse-mount token over it. The lift is MARKED, and the mark saved at once: a token
    // minted before it is UNKNOWN to the sweep, which revokes none of them until the list reads (the copy put back: no mark) or a
    // person decides (a machine removed revokes its own — onMachineUnpaired)
    const tornCopy = a.state === 'missing' && a.setAside ? a.setAside : null;   // 2b: torn bytes lift through the helper (kept aside, then empty)
    // r3982 (3): a lift with no mounts read (torn bytes kept, a gone file) mid-life OWES the one-time legacy ingest to the next start —
    // marked in the list it saves (the torn lift saves: the next start reads data, and without the mark the ingest never ran again)
    if (a.state !== 'data' && atLift) this._state.legacyOwed = true;
    if (tornCopy) { this._state.tornAt = Date.now(); this._tornCopy = tornCopy; this._save({ now: true, boot: !atLift, why: 'a lift from torn bytes (once a torn file)' }); }   // B-574d S-mounts: at the start it lands at once (boot); mid-life it rides the writer
    // the one-time legacy ingest reads the data folder SYNCHRONOUSLY — the boot's road only; at a read again (mid-life, the main loop
    // running) it waits for the next start (its read: never a synchronous read of the data folder on the loop)
    if (a.state !== 'data' && !atLift) this._migrateLegacy();
    else if (a.state === 'data' && !atLift && this._state.legacyOwed) { delete this._state.legacyOwed; this.log('machine-mounts.json: the one-time ingest of the legacy mount stores owed by a mid-life lift runs at this start'); this._migrateLegacy(); this._save({ now: true, boot: true, why: 'the owed ingest paid' }); }   // r4039 (f): the mark goes once it is paid (saved even when no legacy store was there)
    else if (a.state !== 'data') this.log('machine-mounts.json read again with no mounts — the one-time ingest of the legacy mount stores is not run mid-life (a legacy store still there is ingested at the next start: the lift marks it owed)');
  }
  _asideName(mark = Date.now()) { return this._file + '.corrupt-' + mark; }   // ONE set-aside name: the helper's keep and the copies' prefix (the census counts the names)
  /** 2b: the hold is the helper's — every guard of this file asks it by its old name: { code, at } while held, else null */
  get _unread() { const f = this._hold ? this._hold.held() : null; return f ? { code: f.code, at: f.since } : null; }
  /** a read again now (the held store's own road — the notice's press reads it through the helper) → true when it lifted */
  readAgain() { return this._hold ? this._hold.again() : Promise.resolve(false); }
  /** the hold LIFTED (the helper's onLift): `value` the records READ, or null (torn bytes kept aside as `setAside` — the time cut is
   *  marked — or the file gone): no legacy ingest mid-life; the boot's restore, which met an empty list while held, runs now */
  _lifted(value, { setAside = null } = {}) {
    this._loadAnswer(value ? { state: 'data', value } : { state: 'missing', setAside }, { atLift: true });
    this._notify();
    for (const f of listReadListeners) { try { f(); } catch { } }   // 主开发 r8170 (7), its read: a run held for this list is judged now
    this.restore().catch(() => { });
  }
  /** the words a person reads while machine-mounts.json is held (the mounts list, a refused change) */
  unreadWords() { return this._hold ? this._hold.words() : null; }
  /** the held words from the hold's facts (`f`: its code, and `waiting` while a read is past the helper's bound) */
  _heldWords(f) { return `machine-mounts.json in VibeSpace's data folder could not be read (${f.code}); ${f.waiting ? 'a read of it is still waiting for the storage to answer, and its answer is used the moment it comes' : 'VibeSpace reads it again every few minutes'}. No mount is lost: nothing is written over it, and changes to mounts wait until it reads.`; }
  _refuseIfUnread(what) {
    if (this._unread) throw Object.assign(new Error(`${what}: ${this.unreadWords()}`), { code: 'mounts-unread', status: 503 });
  }
  _save({ now = false, why = 'a mount change', boot = false } = {}) {
    if (!this._hold.writable('a machine-mounts.json write')) return;   // (said once a hold, by the helper)
    // B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts): machine-mounts.json goes through THE STORE WRITER (src/store-writer.js:
    // its thread writes the temp, SYNCS it and renames it — a power loss never leaves the list empty or torn), the bytes made AT the
    // write; ONE road for the file, so a later state always lands last. NO WRITE WHEN NOTHING CHANGED (r4796 (b)): the bytes the writer
    // was last handed are never asked again, even while a write is owed. THE CALLER NAMES THE SIDE (r4827): a person's own act from
    // the routes (server.js passes `now`: a push or pull mount added, a mount removed, a mount again) AWAITS its landing before it
    // answers — B-574d S-mounts (主开发 r12116 / r12117): _landed, the hub's loop never held for it; the start's one-time saves before
    // the listen (`boot`: the hygiene, the owed ingest paid — r4758, a torn lift at the start) land at once; a lift from torn bytes
    // mid-life (the hold's read again, a timer) rides the writer; every caller no person pressed (a pull's landing — see
    // _stampLanding —) rides the writer off the loop; a machine's REMOVAL (r5156) lands once its records are gone. A failed landing is the writer's own line (its first failure and every
    // tenth) and stays owed; nothing is thrown (as the release: a mount's change never failed its act on the file)
    try {
      const W = this._writer(), json = JSON.stringify(this._state, null, 2);
      if (json === this._asked && !(now && W.pending(this._file))) return;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)
      W.dirty(this._file, { name: 'machine-mounts.write', mode: 0o600, produce: () => {
        const j = JSON.stringify(this._state, null, 2); this._asked = j; return j;
      } });
      // B-574d S-mounts: a person's act awaits its landing in _landed (below — a removal's ONE bound is taken there, r5225); THE BOOT's
      // saves (before the listen) still land at once
      if (boot) W.flushSync([this._file], { waitedBy: `machine-mounts.json: ${why}` });
    } catch (e) { this.log(`machine-mounts.json: its write could not be asked (${(e && (e.code || e.name)) || 'an error'})`); }
  }
  /** B-574d S-mounts (lane nl-mounts, 主开发 r12116 / r12117): a person's act on a paired machine's storage AWAITS machine-mounts.json's
   *  landing — the hub's loop is never held for it (the release's flushSync was the census's serving row). THE BOUND is today's (R1):
   *  the writer's own synchronous bound, or a machine removal's ONE bound shared with port-forwards.json's (r5225: a removal's bound
   *  starts at its FIRST landing — taken here, from THIS store's own writer, when the bound is still empty — and is reused by the
   *  second; never before an awaited teardown). A landing that fails or meets the bound is the writer's own line and stays owed —
   *  nothing thrown, as the release (a mount's change never failed its act on the file). → Promise<boolean> */
  _landed({ bound = null, press = false } = {}) {   // `press`: a page waits for it, and only as long as the drive answers (src/store-writer.js); a pull keeps its whole bound, for it goes up behind its record
    try {
      if (!this._hold.writable('a machine-mounts.json write')) return Promise.resolve(false);
      const W = this._writer();
      if (typeof W.durable !== 'function') return Promise.resolve(true);   // a suite's writer that writes in place
      const dl = bound ? (bound.deadline != null ? bound.deadline : (bound.deadline = W.flushDeadline())) : W.flushDeadline();
      const ms = dl - W.flushDeadline(0);
      if (!(ms > 0)) return Promise.resolve(false);   // the bound already spent (a removal's teardown or its first landing took it): nothing waited, the write stays owed on the writer
      return Promise.resolve(W.durable(this._file, { timeoutMs: ms, press })).catch(() => false);
    } catch { return Promise.resolve(false); }
  }
  _writer() { return this._storeWriter || require('./store-writer.js').storeWriter(); }
  /** B-574d (r4796 M2): a pull's landing stamp (`lastLiveAt`) has ONE reader, the pair rank (_recheckPairs: «the record live LAST
   *  keeps its folder after a restart»), and it ranks only records on ONE folder (or nested). The stamp is SAVED only when it can
   *  change that order — another pull on its folder whose stamp is not below this record's last one — so a pull that lands again and
   *  again (every dial-in tears a live pull down and up, the 90 s sweep remounts one whose program died) writes NOTHING while it alone
   *  holds its folder or already ranks live-last; its stamp in memory rides the next save */
  _stampLanding(rec) { const prev = Number(rec.lastLiveAt) || 0; rec.lastLiveAt = Date.now(); if (this._stampRanks(rec, prev)) this._save(); }
  /** → true when a landing's stamp can move the pair rank (another pull on its folder, or nested, whose stamp is not below `prev`) */
  _stampRanks(rec, prev) {
    const real = this._realMp.get(rec.id) || path.resolve(String(rec.mountpoint || ''));
    return this._state.mounts.some((o) => {
      if (o === rec || o.dir !== 'pull') return false;
      const ro = this._realMp.get(o.id) || path.resolve(String(o.mountpoint || ''));
      const nests = ro === real || (ro !== '/' && real.startsWith(ro + '/')) || (real !== '/' && ro.startsWith(real + '/'));
      return nests && (Number(o.lastLiveAt) || 0) >= prev;
    });
  }
  _notify() { this.broadcast({ type: 'machine-mounts-updated', mounts: this.list() }); }

  _online(hostId) {
    try {
      const h = this.hosts.get(hostId);
      return h.transport === 'dial' ? !!this.hosts.dialOnline?.(h.deviceId) : true; // ssh: reachability is probed at use
    } catch { return false; }
  }

  /** r3982 (1): did a run on the machine NOT reach it — by the run's OWN result (`_run` resolves, it never throws for a machine that does
   *  not reply): the device road's «device unreachable», an ssh refusal or ssh's own failure (255); for a command that cannot fail once it
   *  runs (`… || true`), any other code too */
  _notReached(r, { cannotFail = false } = {}) {
    if (!r || typeof r !== 'object') return true;
    if (r.refusal || r.code === 255 || r.ended === 'no-code' || r.code == null || /^device unreachable: /.test(String(r.stderr || ''))) return true;   // r4039 (d): a run killed, timed out or with no code never reached its end there
    return cannotFail ? r.code !== 0 : false;
  }
  /** r3813: is the mount's machine in the machines list (a held list counts as listed — unknown, never «not listed») */
  _hostListed(hostId) { try { this.hosts.get(hostId); return true; } catch (e) { return !(e && e.code === 'host_not_found'); } }
  /** the MOVE (part one): a mount's machine is NOT LISTED but a kept copy of hosts.json's torn bytes may name it — never «removed».
   *  → true (a kept copy names it), false (not listed, and no copy names it: removed), null — UNKNOWN (part one's words follow, r3792):
   *  the copies not read yet (a later run's first moments), a copy that cannot be read or is over the bound, or more copies than the
   *  look reads — the page says it neutrally (neither «removed» nor «may still name»), and is told once the copies are read */
  _hostInCopy(hostId) {
    const h = this.hosts;
    if (!h || typeof h.namedByCopy !== 'function') return false;
    let listed = true; try { this.hosts.get(hostId); } catch (e) { listed = !(e && e.code === 'host_not_found'); }   // held ⇒ «listed»: unknown, and the page shows no machine as removed while held
    if (listed) return false;
    if (typeof h.removedByPerson === 'function' && h.removedByPerson(hostId)) return false;   // r3982 (2): a PERSON's removal is «removed» at once — asked before the copies (more than the look reads must not make it unknown)
    let named = false; try { named = !!h.namedByCopy(hostId); } catch { return null; }
    // the copies not read: an unread answer names every id but a person's removal (that one is «removed» at once). This run's own tear
    // says «may still name»; otherwise the page waits for the read, said neutrally — an ordinary boot's first seconds would otherwise
    // say «the damaged list may name it» of a list nothing damaged, or «removed» of a machine a copy names
    if (typeof h.copiesRead === 'function' && !h.copiesRead()) { if (!named) return false; if (typeof h.tornCopy === 'function' && h.tornCopy()) return true; this._tellWhenCopiesRead(); return null; }
    if (named) return true;
    if (typeof h.copiesWhole === 'function' && !h.copiesWhole()) return null;   // more copies than the look reads: an older one may name it
    return false;
  }
  /** part one's words follow (r3792): the page is TOLD when the kept copies become read — an unknown row then takes its own section.
   *  One read asked at a time, at most once a minute (a copy that cannot be read is asked again by the copies' own minute) */
  _tellWhenCopiesRead() {
    const h = this.hosts, at = Date.now();
    if (typeof h.copiesWarm !== 'function' || (this._copiesTellAt && at - this._copiesTellAt < 60000)) return;
    this._copiesTellAt = at;
    Promise.resolve().then(() => h.copiesWarm()).catch(() => { }).then(() => { try { if (h.copiesRead()) this._notify(); } catch { /* a stand-in without a broadcast */ } });
  }
  list() {
    return this._state.mounts.map((m) => ({ ...(m.dir === 'pull'
      ? this._pullRow(m)
      : { id: m.id, dir: 'push', hostId: m.hostId, folder: m.folder, mountpoint: m.mountpoint, mode: m.mode, os: m.os, method: m.method, via: m.tunnelPort ? 'tunnel' : 'public', mountedAt: m.mountedAt, remoteMounted: !this._pushDown?.has(m.id), ...(m.unconfirmed ? { unconfirmed: true } : {}), ...(m.place ? { keeps: true } : {}), ...(m.kept && Date.now() - m.kept.at < KEPT_SAID_MS ? { kept: m.kept.n } : {}), ...((l) => (l ? { left: l } : {}))(this._leftOf(m)), ...((s) => (s ? { said: { code: s.code, params: s.params || {} } } : {}))((this._pushSaid && this._pushSaid.get(m.id)) || (m.unconfirmed ? { code: 'push_unconfirmed', params: {} } : null) || (m.method === 'net-use' && !MachineMounts.isDrive(m.mountpoint) ? { code: 'push_drive_unknown', params: {} } : null)) }), ...((v) => (v === true ? { hostInCopy: true } : v === null ? { hostUnknown: true } : {}))(this._hostInCopy(m.hostId)) }));
  }

  /** B-af94: a pull row's words said from a coded error keep its code (a code is shown only while ITS words are the row's) */
  _sayCode(id, e) { if (e && MW.known(e.code)) (this._pullErrorCodes = this._pullErrorCodes || new Map()).set(id, { words: String(e.message), code: e.code, params: e.params || {} }); }

  /** A pull's row: its words AND their code + params when the hub knows them (the page words those — zh, ja — and shows the
   *  English only for a code it does not know). A code is given only while ITS words are the row's. */
  _pullRow(m) {
    const error = (this._pullErrors && this._pullErrors.get(m.id)) || null, pc = error && this._pullErrorCodes && this._pullErrorCodes.get(m.id);
    // r5/r6 (reads 4 #8, 5 #2): a HOLDER says it shares its folder — EVERY waiting row, which way it nests, and whether its machine is gone
    const shares = [...this._held].filter(([, h]) => h.otherId === m.id).map(([id, h]) => { const o = this._state.mounts.find((x) => x.id === id) || {}; let name = null; try { name = this.hosts.get(o.hostId).name || o.hostId; } catch (e) { name = e && e.code === 'hosts-unread' ? String(o.hostId || '') : null; } return { machine: name == null ? '' : String(name), removed: name == null, remotePath: String(o.remotePath || ''), kind: h.kind }; });
    // 主开发 09:24Z: a pull row's words with no code recorded beside them are found BY THEIR WORDS, as a cloud row's are (codeOfWords)
    const byWords = !(pc && pc.words === error) && error ? MW.codeOfWords(error) : null;
    // 主开发 r16131 (b): what a MOUNTED row's person must know, by code — its machine's agent is older (the folder is open there) · its mount program was refused
    const live = this._live.get(m.id), says = live ? [...(live.fenced === false ? ['folder_open_older'] : []), ...(live.refused && live.refused() ? ['folder_refused'] : [])] : [];
    return { id: m.id, dir: 'pull', hostId: m.hostId, remotePath: m.remotePath, mountpoint: m.mountpoint, live: this._live.has(m.id), online: this._online(m.hostId), createdAt: m.createdAt, error, ...(shares.length ? { shares } : {}), ...(says.length ? { says } : {}),
      ...(pc && pc.words === error ? { errorCode: pc.code, errorParams: pc.params || {} } : byWords ? { errorCode: byWords.code, errorParams: byWords.params } : {}) };
  }

  // ═══ PUSH direction (this instance's folder → the machine) ═══

  /** How the remote reaches OUR /dav: device-agent tunnel first (NAT-proof —
   *  bytes ride the device link; the ONLY path for dial machines),
   *  agentd.publicUrl second. wantPort pins a previous tunnel port. */
  async _davBase(hostId, { wantPort = 0, publicUrlFallback = null, by = null } = {}) {
    const lp = this.localPort();
    const dial = (() => { try { return this.hosts.get(hostId).transport === 'dial'; } catch { return false; } })();
    if ((dial || this.hosts.dataPlaneOn?.()) && lp) {
      let door = null;
      try {
        const dm = await this.hosts.deviceBounded(hostId, 10000, { by });
        const net = require('net');
        // B-7f0b (r1220): the tunnel ends at a door of this mount's own — /dav for its own pass, nothing else (no sign-in page)
        door = await MD.open({ tokens: this.mountTokens, log: this.log });
        const { port } = await dm.reverseForward({ port: wantPort || 0, connectLocal: () => net.connect(door.port, '127.0.0.1') });
        return { base: `http://127.0.0.1:${port}`, tunnelPort: port, door };
      } catch (e) { if (door) await door.close(); if (e && e.code === 'mount_door_unavailable') throw MW.refusal('mount_door_unavailable'); /* r1317 (5): words a page can show */ if (refusedByName(e)) throw e; /* row B-0577 */ if (dial) throw MW.refusal('device_unreachable'); /* ssh → public fallback below */ }
    }
    const pub = this.publicUrl() || publicUrlFallback;
    if (pub) return { base: String(pub).replace(/\/$/, ''), tunnelPort: null };
    // the B-f276 remainder (its census's audit, 主开发 01:20Z (1)): a HELD machines list is why no tunnel came — said by name, never «no path»
    if (this.hosts && typeof this.hosts.held === 'function' && this.hosts.held()) throw Object.assign(new Error(`reaching this instance from a machine: ${this.hosts.unreadWords()}`), { code: 'hosts-unread', status: 503 });
    throw MW.refusal('no_dav_path');
  }

  /** 主开发 r18809 B: does the port that a mount's tunnel has on its machine still stand for it (ours, or free to be again)? false: another program listens there now.
   *  Asked by owning it once more, toward the mount's own door */
  async _portStands(rec, by) {
    const net = require('net'), there = () => { if (!this._stillMounted(rec.id)) throw MW.refusal('unknown_mount'); };
    try {
      const dm = await this.hosts.deviceBounded(rec.hostId, 10000, { by }); there(); const door = await this._doorOf(rec); there();
      await dm.reverseForward({ port: rec.tunnelPort, connectLocal: () => net.connect(door.port, '127.0.0.1') }); return true;
    } catch (e) { if (refusedByName(e) || (e && e.code === 'unknown_mount')) throw e; return !/\bEADDRINUSE\b/.test(String((e && e.message) || '')); }
  }

  // ── run-on-machine helpers (device link first; ssh fallback for ssh hosts) ──
  async _run(hostId, cmd, args, { input, env, secret, sshMs = 60000, by = null } = {}) {   // sshMs: how long the hub waits for the run over ssh · by: whose press this is (row B-0577), else the hub's own act
    // B-1754 THE RUN'S DOOR: a run handed a SECRET carries it in its INPUT, never in its words — the hub's ssh client would
    // hold it in its own argv, the machine's program in its, the device road's act line in its words. Refused by name
    // before any process starts or any device is asked; the refusal says no part of the secret
    if (secret && [cmd, ...(args || [])].some((a) => String(a).includes(String(secret)))) throw Object.assign(new Error(`a run of ${cmd} carries the secret it was handed in its words — refused before it started (B-1754: a secret rides the run's input)`), { code: 'secret_in_words' });
    const h = this.hosts.get(hostId);
    if (h.transport === 'dial' || this.hosts.dataPlaneOn?.()) {
      let linked = false;
      try {
        const dm = await this.hosts.deviceBounded(hostId, 10000, { by });
        linked = true;
        const r = await dm.runCmd(cmd, args, { stdin: input, ...(env ? { env } : {}), timeoutMs: 60000, by: by || AS_HUB }); // lane device-act-audit (B-1754: an env is never in the act line)
        return { code: r.code, stdout: r.stdout, stderr: r.stderr, ...(r.timedOut ? { ended: 'no-code' } : {}) };   // r5954 (c): a run the device killed at its cap ended with no code of its own
      } catch (e) {
        if (refusedByName(e)) throw e;   // row B-0577: judged by that machine's Hub automation list and not let through ⇒ answered, no failed link
        // B-1754 follow (r5828 (2)): a run handing an env never falls to ssh (ssh would drop it) — its device failure is said as
        // itself: the link did not answer (nothing ran: device_silent), the request WENT OUT and its answer never came (a lost
        // link, a timeout — it may have run there: device_silent, asked), or a refusal before the send or the device's own error
        // reply (the ask's gate, the device's allow flags, an op not sent — nothing ran: that error, as it is)
        if (env) {
          const silent = (asked) => Object.assign(new Error(`a run of ${cmd}: its machine's device link ${asked ? 'dropped after the run was asked (it may have run there)' : 'did not answer'} — not run over ssh (ssh would drop its env)`), { code: 'device_silent', asked });
          if (!linked || (e && e.stage === 'connect')) throw silent(false);
          if (MachineMounts.mayHaveRun(e)) throw silent(true);
          throw e;
        }
        if (h.transport === 'dial') return { code: 1, stdout: '', stderr: 'device unreachable: ' + e.message }; // no ssh to fall to
      }
    }
    // B-1754: an ENV the run hands its machine (a secret's road to a program that reads it nowhere but its words) rides the
    // device road alone — ssh would drop it (a remote command's env needs the server's AcceptEnv): refused, never run without it
    if (env) throw Object.assign(new Error(`a run of ${cmd} hands its machine an env, which only the device road carries — not run over ssh (ssh would drop it)`), { code: 'env_needs_device' });
    // B-3972 (主开发 r11648): the program and EVERY argument ride ENCODED as the arguments of one fixed script (src/remote-command.js
    // ARGV_SCRIPT: each decoded, then `exec "$@"`) — the release quoted them for sh alone, so under a fish login a name holding a
    // backslash before a quote closed its quote early and the rest ran. A command past the builder's bound is refused by name
    const sshArgs = [...this.hosts.sshArgs(h, { multiplex: true }), '--', RC.remoteCommand(RC.ARGV_SCRIPT, [cmd, ...args])];
    await require('./server/hub-act-ask.js').askFirst(this.hosts, hostId, { op: 'run-cmd', cmd, args, by: by || AS_HUB });   // row B-0577: over ssh too that machine's list is asked first
    const { feedStdin, sshRefusal } = require('./hosts.js'); // THE ONE STDIN FEED (lane hub-dies-dead-ssh-host): a dead machine's EPIPE is an answer, never the hub's death
    return await new Promise((resolve) => {
      const child = execFile('ssh', sshArgs, { env: this.hosts.sshEnv(), timeout: sshMs, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
        const refusal = err && sshRefusal(h, err, stderr, fed);
        const late = err && err.killed && typeof err.code !== 'string' ? `did not finish within ${sshMs / 1000} seconds` : null;   // r15599: ended at the bound with nothing said — never the start of the ssh command
        if (err) resolve({ code: err.code || 1, stdout: (stdout || '').toString(), stderr: (stderr || late || err.message).toString(), ...(refusal ? { refusal: refusal.code } : {}), ...(err.killed || err.signal || typeof err.code !== 'number' ? { ended: 'no-code' } : {}) });   // r4039 (d): killed, timed out, or no exit code of its own
        else resolve({ code: 0, stdout: (stdout || '').toString(), stderr: '' });
      });
      const fed = feedStdin(child, input);
    });
  }

  /** B-1754's follow (r5954 (d)): the push mount's two checks of its own folder — the loop guard and the probe — asked by the
   *  mount and by a re-mount BEFORE its undo; each refusal is thrown by name, nothing touched */
  async _pushFolderChecks(hostId, abs) {
    // LOOP GUARD (2.215.1, userW's real attempt): pushing a folder that IS a
    // pull-mount mirror routes every IO through the device chain TWICE
    // (machine → tunnel → /dav → instance FUSE → tunnel → machine) — rclone's
    // daemon never comes up ("Daemon timed out"). Refuse with the real story.
    const pull = this._state.mounts.find((m) => m.dir === 'pull' && m.mountpoint && (abs === m.mountpoint || abs.startsWith(m.mountpoint + '/')));
    if (pull) {
      const mName = (() => { try { return this.hosts.get(pull.hostId)?.name || pull.hostId; } catch { return pull.hostId; } })();
      throw MW.refusal(pull.hostId === hostId ? 'push_loop_own' : 'push_loop_other', { machine: String(mName), remotePath: String(pull.remotePath || '') });
    }
    // Existence/health probe via a CHILD process — NEVER node fs on a
    // possibly-FUSE-backed path (2.108.3 class; real incident: the old
    // fs.existsSync here BLOCKED THE EVENT LOOP on a wedged storage mount —
    // the whole server froze and the proxy answered 502 with zero logs).
    const shqL = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
    const probe = await new Promise((resolve) => {
      execFile('sh', ['-c', `[ -e ${shqL(abs)} ] || exit 3; ls ${shqL(abs)} >/dev/null 2>&1 || exit 4`], { timeout: 6000 }, (err) => {
        if (!err) return resolve('ok');
        if (err.killed || err.signal) return resolve('hung');
        resolve(err.code === 3 ? 'missing' : err.code === 4 ? 'unreadable' : 'hung');
      });
    });
    if (probe === 'missing') throw MW.refusal('folder_missing', { path: abs });
    if (probe !== 'ok') throw MW.refusal(probe === 'hung' ? 'folder_hung' : 'folder_unreadable', { path: abs });
  }
  /** B-1754 follow (r5828): a Windows push mount's ONE road is the device link (net use takes the pass from cmd's env) → null when
   *  it answers, else the refusal that says why not: a machine reached by ssh alone (pair it — its door on the page), or a PAIRED
   *  one whose link did not answer just now (try again: pairing it again would do nothing) */
  async _windowsRoadRefusal(hostId, by = null) {
    const hw = this.hosts.get(hostId);   // a held list throws hosts-unread by name: the push / its re-mount is refused, nothing undone
    if (!(hw && (hw.transport === 'dial' || hw.deviceId))) return MW.refusal('push_windows_needs_device');
    try { await this.hosts.deviceBounded(hostId, 10000, { by }); return null; } catch { return MW.refusal('push_device_silent'); }
  }
  /** B-1754 follow: a push row's own words by code (a refused re-mount, an unconfirmed net use) — memory only, cleared by the next
   *  re-mount or the unmount */
  _said() { return this._pushSaid || (this._pushSaid = new Map()); }
  /** B-1754 follow: the refusals a re-mount's new mount would say before it touches anything (the machine's kind; Windows' road)
   *  — asked BEFORE the undo → the refusal | null */
  async _remountRefusal(rec, by = null) {
    try { await this._pushFolderChecks(rec.hostId, rec.folder); } catch (e) { return e; }   // r5954 (d): what costs nothing to ask there
    let osNow;
    try { osNow = await this.detectOS(rec.hostId, by); } catch (e) { return e; }
    if (osNow === 'windows' || rec.os === 'windows' || rec.method === 'net-use') return this._windowsRoadRefusal(rec.hostId, by);
    return null;
  }

  async detectOS(hostId, by = null) {
    // B-1754 follow (r5828 (6)): «Windows» only when uname ANSWERED that it is not there (a shell's not-found: 127 / cmd's 9009 /
    // the words; the device's spawn ENOENT); a run that did not answer (ssh's 255, a timeout, an unreachable device) is UNKNOWN —
    // asked once more, then refused by name (it used to send a Linux machine to the Windows road)
    for (let i = 0; i < 2; i++) {
      const r = await this._run(hostId, 'uname', ['-s'], { by });
      const u = (r.stdout || '').trim();
      if (r.code === 0 && u) return u === 'Darwin' ? 'macos' : (u === 'Linux' ? 'linux' : 'unix');
      if (MachineMounts.unameAbsent(r)) return 'windows';
    }
    throw MW.refusal('os_unknown');
  }
  /** PURE: did the machine ANSWER that `uname` is not there (a Windows machine: cmd, PowerShell, in any language), as opposed
   *  to not answering at all (ssh's own 255 or its refusal, a run with no exit code of its own, an unreachable device)? */
  static unameAbsent(r) {
    if (!r || r.code === 0 || r.code === 255 || r.refusal || r.ended === 'no-code') return false;
    if (/device unreachable|not responding|Connection (?:refused|reset|closed|timed out)|Could not resolve|No route to host|Host key verification failed/i.test(String(r.stderr || ''))) return false;
    return true;   // its shell ran and answered — and has no uname
  }
  /** B-dfaf PURE: the drive letter net use's answer names («Drive Z: is now connected to …», in any language: a letter and its
   *  colon as a word of their own — never a URL's scheme) → 'Z:' | null. Its cure round (主开发 r6092 (f)): an answer naming TWO
   *  letters names none (never the first one guessed); a lower-case letter or a full-width colon is no drive here — each unknown, said */
  static driveOf(out) { const ls = new Set([...String(out || '').matchAll(/(?:^|[^A-Za-z0-9])([A-Z]):(?![\w\\/])/gm)].map((m) => m[1])); return ls.size === 1 ? [...ls][0] + ':' : null; }
  /** B-dfaf PURE: is this mount point a drive letter (a Windows push mount's own) */
  static isDrive(mp) { return /^[A-Z]:$/.test(String(mp || '')); }
  /** (主开发 r12394 M2 (ii)) how long a machine's removal waits for that machine's pushes and pulls in flight (a suite sets it lower) */
  static ACTS_WAIT_MS = 15000;
  static AGAIN_WAIT_MS = 60000;   // 主开发 r18809 B: how long an Unmount waits for the end of a mounting again of the same mount
  static QUIET_MS = 600e3;   // 主开发 r19047: how long a mount's tunnel has stood, with nothing refused, before its silence says that nothing waited (`_word`): the program's longest pause between two tries is half of it
  static QUEUE_MS = 30e3;   // …the longest pause between two uploads of one queue
  static FRESH_MS = 200e3;   // …and how long that machine's own word is fresh: two of the hub's rounds, and what they take
  static KEPT_TOLD_MS = 3000;   // 主开发 r19005: one notice for the files that come in together
  /** (主开发 r12412 (d)) how long a push's or a pull's PRESS waits for its act before it is answered «it goes on» (a suite sets it lower) */
  static PRESS_DEADLINE_MS = 150000;
  /** (主开发 r12412 (d)) ONE ACT IN FLIGHT a machine, a folder and a direction: its key */
  static actKey(dir, hostId, folder) { return `${dir} ${hostId} ${folder}`; }
  /** B-dfaf's cure round (主开发 r6092, THE LAW) PURE: the address a Windows push mount mapped, kept WHOLE on its record — its scheme,
   *  host, port and path; never a sign-in (a URL's user or password part is not kept) → 'http://127.0.0.1:50001/dav' | null */
  static davAddrOf(url) {
    try { const u = new URL(String(url)); return /^https?:$/.test(u.protocol) ? `${u.protocol}//${u.host}${u.pathname.replace(/\/+$/, '')}` : null; } catch { return null; }
  }
  /** PURE: ONE word of a Windows answer read as a web folder's address, in the two forms Windows prints for one — the URL form
   *  (http(s)://host[:port]/path) and the backslash form with its port after an at sign (\\host[@SSL]@port\[DavWWWRoot\]path)
   *  → { scheme, host (lower case), port, path } | null: any other word (a backslash form with no port among them) is no address
   *  this hub knows */
  static webFolderOf(word) {
    const w = String(word || '');
    let m = /^(https?):\/\/([A-Za-z0-9.-]+)(?::(\d{1,5}))?(\/[^\s\\?#]*)?$/i.exec(w);
    if (m) { const s = m[1].toLowerCase(); return { scheme: s, host: m[2].toLowerCase(), port: m[3] ? Number(m[3]) : s === 'https' ? 443 : 80, path: (m[4] || '').replace(/\/+$/, '') || '/' }; }
    m = /^\\\\([A-Za-z0-9.-]+)(@SSL)?@(\d{1,5})((?:\\[^\\\s]+)*)\\?$/i.exec(w);
    if (!m) return null;
    const parts = m[4].split('\\').filter(Boolean);
    if (parts.length && /^DavWWWRoot$/i.test(parts[0])) parts.shift();
    return { scheme: m[2] ? 'https' : 'http', host: m[1].toLowerCase(), port: Number(m[3]), path: '/' + parts.join('/') };
  }
  /** PURE (THE LAW, r6092): does a Windows answer (`net use Z:`'s) name EXACTLY the address `addr` this mount mapped — a whole word
   *  of its own, in either form, the same scheme, port and path, the host without regard to case — compared WHOLE (the address ends
   *  its line: a remote name with more after a space is another's), and no other address beside it (any word in an address's shape
   *  that is not this one makes the answer another's) → true | false */
  static namesAddress(out, addr) {
    const a = MachineMounts.webFolderOf(addr);
    if (!a) return false;
    const same = (b) => !!b && b.scheme === a.scheme && b.host === a.host && b.port === a.port && b.path === a.path;
    const shaped = (w) => /^(?:\\\\|[A-Za-z][A-Za-z0-9+.-]*:\/\/)/.test(w);
    let seen = 0;
    for (const line of String(out || '').split(/\r\n|\r|\n/)) {
      const ws = line.trim().split(/\s+/).filter(Boolean);
      for (let i = 0; i < ws.length; i++) {
        if (!shaped(ws[i])) continue;
        if (i !== ws.length - 1 || !same(MachineMounts.webFolderOf(ws[i]))) return false;
        seen++;
      }
    }
    return seen > 0;
  }
  /** PURE (r6092 (a)): is a failed `net use Z:` the machine's own «not found» — net's NERR_UseNotFound, named by its number in every
   *  language («NET HELPMSG 2250») — the ONE answer that means nothing is left on that letter; any other failure is not known */
  static freeLetterAnswer(q) { return !!q && q.code !== 0 && /\bNET\s+HELPMSG\s+2250\b/i.test(`${q.stdout || ''}\n${q.stderr || ''}`); }
  /** PURE: a device request that WENT OUT and whose answer never came (a lost link, a timeout) — it may have run there */
  static mayHaveRun(e) { return !!e && !e.stage && (e.code === 'link_lost' || e.code === 'request-timeout'); }   // r5954 (b): both by their codes
  async _remoteHome(hostId, by = null, osKind = '') {
    const r = await this._run(hostId, 'sh', ['-c', 'echo "$HOME"'], { by }); if (osKind !== 'windows' && noWord(r)) throw MW.refusal('push_device_silent');   // 主开发 r19005: no answer is no word about that machine: not «/root», nor about its program or its kind, below (a Windows machine has no shell to ask, and its road needs no home)
    return (r.stdout || '').trim() || '/root';
  }
  async _hasBin(hostId, name, by = null) {
    const r = await this._run(hostId, 'sh', ['-c', `command -v ${name} >/dev/null 2>&1 && echo yes || echo no`], { by }); if (noWord(r)) throw MW.refusal('push_device_silent');
    return (r.stdout || '').includes('yes');
  }

  /** Ensure rclone on the machine: prefer ~/.vibespace/bin/rclone, else the
   *  system one, else fetch the pinned build (unzip → busybox → python3
   *  fallbacks — unzip is absent on bare Debian, real report). */
  async _ensureRclone(hostId, osKind, { force = false, by = null } = {}) {
    const home = await this._remoteHome(hostId, by, osKind);
    const remoteBin = `${home}/.vibespace/bin/rclone`;
    if (!force) {
      const has = await this._run(hostId, 'sh', ['-c', `[ -x "${remoteBin}" ] && "${remoteBin}" version >/dev/null 2>&1 && echo yes || echo no`], { by });
      if (noWord(has)) throw MW.refusal('push_device_silent');
      if ((has.stdout || '').includes('yes')) return remoteBin;
      if (await this._hasBin(hostId, 'rclone', by)) return 'rclone';
    }
    const kind = await this._run(hostId, 'uname', ['-m'], { by }), arch = String(kind.stdout || '').trim(); if (noWord(kind)) throw MW.refusal('push_device_silent');
    const rcArch = RCLONE_PIN_MOD.machineArch(arch), rcOs = RCLONE_PIN_MOD.osOf(osKind === 'macos');
    // 主开发 r10398 (2): a machine kind with no row is refused by name, nothing fetched (it used to take the amd64 zip — fetched, matched,
    // renamed in, and then it could not run; every later connect fetched again)
    if (!rcArch) throw MW.refusal('rclone_install_host_failed', { detail: `this machine's kind «${arch || '?'}» has no download of the pinned program — nothing fetched` });
    // 主开发 r10320: the zip PROVEN before it is run (its digest from the one place — none carried: refused by name, nothing fetched),
    // unpacked beside the program and moved into place by ONE rename, on every branch (unzip, busybox, python3)
    const file = RCLONE_PIN_MOD.zipName(rcOs, rcArch), want = RCLONE_PIN_MOD.sumOf(file);
    if (!want) throw MW.refusal('rclone_install_host_failed', { detail: `no published digest is carried for ${file} — nothing fetched` });
    const install = RCLONE_PIN_MOD.machineInstallScript({ home, url: RCLONE_PIN_MOD.urlOf(file), want });
    // The ~20MB download exceeds the daemon's 30s run-cmd clamp on slow
    // uplinks (B-ee6d, review finding) — the device path streams it via
    // runStream; ssh keeps the plain _run (no daemon clamp there). The stream and the ssh run wait the install's own bound (MACHINE_INSTALL_MAX_MS).
    // r15586's follow: the device's stream carries stdout ALONE (src/agentd/agentd.js startStreamChild), and the script says its refusals on stderr:
    // on that road the two are one, or the person reads a bare exit number and an ssh machine is asked again. OK is a line of its own
    const script = `exec 2>&1; ${install}`, landed = (s) => /^OK$/m.test(s);
    let out = '';
    const h = this.hosts.get(hostId);
    if (h.transport === 'dial' || this.hosts.dataPlaneOn?.()) {
      try {
        const dm = await this.hosts.deviceBounded(hostId, 10000, { by });
        const chunks = [];
        const r = await dm.runStream('sh', ['-c', script], { onData: (b) => chunks.push(b), timeoutMs: RCLONE_PIN_MOD.MACHINE_INSTALL_MAX_MS, by: by || AS_HUB });
        out = Buffer.concat(chunks).toString('utf8');
        if (r.code !== 0 && !landed(out)) { const e = new Error([r.timedOut ? `did not finish within ${RCLONE_PIN_MOD.MACHINE_INSTALL_MAX_MS / 1000} seconds` : r.code == null ? r.error || 'no exit code' : 'exit ' + r.code, out.slice(-200).trim()].filter(Boolean).join(': ')); e.exitCode = r.code; throw e; }
      } catch (e) {
        if (refusedByName(e)) throw e;   // row B-0577
        const own = RCLONE_PIN_MOD.machineVerdict(e.exitCode, out);   // the script's own sentence, plain (no exit number before it)
        if (h.transport === 'dial') throw MW.refusal('rclone_install_device_failed', { detail: own || String(e.message || e).slice(0, 200) });
        // r10398 (4): the machine's own verdict on the download is final — a mismatch, no tool to check one, or (r15229 (2)) a new program that
        // does not run there, seen on this road is not fetched again over ssh for the same answer
        // r10520 (2): only the SCRIPT's own verdict — its own exit number AND its own sentence (a tool's exit that shares a number is not)
        if (own) throw MW.refusal('rclone_install_host_failed', { detail: own });
        out = ''; // ssh fallback below
      }
    }
    if (!landed(out)) {
      const fetch = await this._run(hostId, 'sh', ['-c', install], { sshMs: RCLONE_PIN_MOD.MACHINE_INSTALL_MAX_MS, by });
      out = (fetch.stdout || '') + (fetch.stderr || '');
      if (!landed(out)) throw MW.refusal('rclone_install_host_failed', { detail: RCLONE_PIN_MOD.machineVerdict(fetch.code, out) || out.slice(0, 200) });
    }
    return remoteBin;
  }

  /** Mount THIS VibeSpace's <folder> on the machine as <mountpoint>. */
  // Overall deadline for a mount operation (2.214.1, userW's HTTP 502): the
  // chain crosses the device link many times — an await that stalls in an
  // unforeseen way (half-open dial stream, wedged daemon) used to hang the
  // HTTP handler FOREVER, so the proxy answered 502 and the server logged
  // NOTHING (the forensic blindness that motivated this). Race a hard cap so
  // the dialog always gets a real, actionable error.
  _withDeadline(p, ms, label, onDeadline = null) {
    return Promise.race([p, new Promise((_, rej) => {
      const t = setTimeout(() => { try { onDeadline?.(); } catch { } rej(MW.refusal(label === 'push mount' ? 'push_goes_on' : 'pull_goes_on', { s: Math.round(ms / 1000) })); }, ms);   // 主开发 r12412 (d): the press is answered, the act GOES ON — said so (never «retry» while it may still finish)
      t.unref?.();
    })]);
  }

  /** THE SECOND FOLLOW (主开发 r12394 M2 (i)): a push refused WHERE ITS RECORD IS MADE has already mounted on the machine — undone through the
   *  removal's own undo (_unmountPush: the machine-side unmount, the pass revoked, the device's listener of its tunnel port released; the
   *  tunnel port marked this push's for that one judge), its door (not kept yet) closed here. → the error the push throws: the refusal
   *  itself when its machine side was reached (nothing of the push stands anywhere); else push_may_remain naming where (the machine not
   *  listed any more, not reached, or a Windows drive this hub could not prove its own) — never «no mount is added» over a live mount */
  async _undoUnrecordedPush(rec, door, refused, by = null) {
    if (rec.tunnelPort) this._pushTunnelOwned.add(rec.id);
    let side = 'not-reached';
    try { side = await this._unmountPush(rec, by, { leaving: true }); } catch { side = 'not-reached'; } finally { this._pushTunnelOwned.delete(rec.id); }
    if (door) { try { await door.close(); } catch { } }
    if (side == null) return refused;
    return MW.refusal('push_may_remain', { mountpoint: String(rec.mountpoint || rec.davAddr || rec.folder || '') });
  }

  /** B-ae8c (主开发 r15183): the log handed to a pull's chain — src/device-mount.js holds no record, so its lines name no folder and begin
   *  with this mount's id */
  _logOf(rec) { return (line) => this.log(`${rec.id}: ${line}`); }
  /** (主开发 r12394, the table) a push that fails BEFORE its record releases the device's listener of its OWN tunnel port (best-effort: a
   *  machine not reached keeps it until its link ends — no connection through it reaches anything: its door is closed) */
  async _releaseTunnel(hostId, port) { if (!port) return; try { const dm = await this.hosts.deviceBounded(hostId); await dm.reverseUnforward(port); } catch { } }
  /** 主开发 r12418 (a): A FAILURE AFTER THE PRESS WAS ANSWERED REACHES THE PERSON — the act's own end, when its press was already answered «it
   *  goes on» (act.answered, set at the deadline) and it failed with NO record standing (a push before its record; a pull before its record
   *  was made or found): told ONCE through the server's notice road to the pages (server-notice: what was being done, the failure's own
   *  words — by its code when it has one; the folder and the machine as they are). A success needs nothing more than its row. → act */
  _lateTold(act, direction, hostId, folder, run) {
    Promise.resolve(run).catch((e) => {
      if (!act.answered || act.recordId) return;
      if (act.again) {   // 主开发 r18809 B: a mount that is mounted again keeps its row: said there too, in the same words. One that ended meanwhile (a person unmounted it, its machine was removed) is no failure
        if ((e && e.code === 'unknown_mount') || !this._stillMounted(act.again)) return;
        const r = e && MW.known(e.code) ? e : MW.refusal('push_again_failed', { detail: String((e && e.message) || e).slice(0, 240) }), params = r.params || {};
        this.log(`push mount ${act.again} on ${hostId}: mounting again failed after its press was answered: ${r.code}`);
        this._said().set(act.again, { code: r.code, params }); this._notify();
        try { this.broadcast({ type: 'server-notice', key: `machine-mount-late:again:${act.again}:${Date.now()}`, level: 2, text: r.message, i18n: { key: MW.WORDS[r.code], params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, { quote: String(v) }])) } }); } catch { }
        return;
      }
      let machine = String(hostId); try { const h = this.hosts.get(hostId); if (h && h.name) machine = String(h.name); } catch { }
      // r12696 s2: a failure whose own words say the mount MAY REMAIN on the machine (push_may_remain) is never also told «nothing was added»
      const detail = String((e && e.message) || e || 'failed').slice(0, 300), code = direction === 'push' ? (e && e.code === 'push_may_remain' ? 'push_failed_late_remains' : 'push_failed_late') : 'pull_failed_late';
      const text = MW.wordsFor(code, { folder, machine, detail });
      // r12696 s3 (the house law): the journal names the machine by its id and the failure by its code — no folder path, no message where no code stands
      this.log(`${direction} mount on ${hostId}: failed after its press was answered — ${e && MW.known(e.code) ? e.code : 'a failure with no code (its words went to the pages)'}`);
      try { this.broadcast({ type: 'server-notice', key: `machine-mount-late:${direction}:${hostId}:${Date.now()}`, level: 2, text, i18n: { key: MW.WORDS[code], params: { folder: { quote: folder }, machine: { quote: machine }, detail: e && MW.known(e.code) && MW.WORDS[e.code] ? { key: MW.WORDS[e.code], params: e.params || {} } : { quote: detail } } } }); } catch { }
    });
    return run;
  }
  /** 主开发 r12412 (d): is an act of this key (a machine, a folder, a direction) still running — past its press's deadline too? */
  _actRunning(key) { return !!(this._pressActs && this._pressActs.has(key)); }
  /** …kept until the ACT itself settles (never the press's deadline: an act that goes on still holds its key) */
  _actHold(key, p, kind = 'act') {
    const all = this._pressActs || (this._pressActs = new Map()), kinds = this._pressKinds || (this._pressKinds = new Map());
    all.set(key, p); kinds.set(key, kind);   // r12770 (e): WHAT holds the key (a re-mount, or a push / pull of its own) — the second press is told which
    Promise.resolve(p).then(() => { }, () => { }).then(() => { if (all.get(key) === p) { all.delete(key); kinds.delete(key); } });
    return p;
  }
  /** r12770 (e): 'remount' while a re-mount holds that key (from before its undo to its act's end), 'act' for a push / pull of its own, else null */
  _actKindOf(key) { return this._actRunning(key) ? ((this._pressKinds && this._pressKinds.get(key)) || 'act') : null; }
  /** THE SECOND FOLLOW (主开发 r12394 M2 (ii)): a push's or a pull's act IN FLIGHT for a machine, kept until it settles — the machine's removal
   *  waits for them (bounded, _actsSettled) BEFORE it lists the records it unmounts and before it answers */
  _inFlight(hostId, p) {
    if (!hostId) return p;
    const all = this._acts || (this._acts = new Map());
    let set = all.get(hostId); if (!set) all.set(hostId, (set = new Set()));
    const done = Promise.resolve(p).then(() => { }, () => { }).then(() => { set.delete(done); if (!set.size && all.get(hostId) === set) all.delete(hostId); });
    set.add(done);
    return p;
  }
  /** → true when every act in flight for that machine settled within MachineMounts.ACTS_WAIT_MS; false past it (the removal goes on: an
   *  act that reaches its record afterwards meets the machine's removal and says what may remain) */
  async _actsSettled(hostId) {
    const set = this._acts && this._acts.get(hostId);
    if (!set || !set.size) return true;
    let t = null; const bound = new Promise((r) => { t = setTimeout(() => r(false), MachineMounts.ACTS_WAIT_MS); t.unref?.(); });
    try { return await Promise.race([Promise.all([...set]).then(() => true), bound]); } finally { clearTimeout(t); }
  }

  /** a LATER mount of this hub at the same point of that machine (two folders of one name; nothing of ours is mounted over what stands): what stands there is that one's, by the same name → the word «own» */
  _sharesPoint(rec) { return this._state.mounts.some((m) => m !== rec && m.dir === 'push' && m.hostId === rec.hostId && String(m.mountpoint) === String(rec.mountpoint) && (m.mountedAt || 0) > (rec.mountedAt || 0)) ? ['own'] : []; }
  /** 主开发 r19005: a mounting again that failed because that machine's link was lost on the way, wherever that was: its old mount may be down by then, so neither «nothing was changed» nor a word
   *  about that machine's program is true → what is so. Any other failure is its own words */
  _againLost(hostId, e) {
    const code = e && e.code; return !NOT_AGAIN.has(code) && !refusedByName(e) && code !== 'unknown_mount' && code !== 'push_goes_on' && (!this._online(hostId) || ['push_device_silent', 'device_silent', 'device_unreachable', 'os_unknown'].includes(code)) ? MW.refusal('push_again_silent') : e;
  }
  /** 主开发 r18809 B: a mount that is mounted again in its place, before anything new is opened there → { before: what waits there, base, tunnelPort, door }.
   *  Its old program ends first: two of them never share one cache folder. One that goes on, or of which that machine says nothing, is left alone, said.
   *  Its address is part of the name under which its files wait: with files there (or no word on them) it is mounted on its own address or not at all, and an address that
   *  this hub no longer has is said while the old mount still stands. With nothing waiting it takes the road that any new mount takes. */
  async _againBase(rec, { publicUrlFallback, by }) {
    const { hostId } = rec, own = String(rec.davUrl).replace(/\/dav$/, ''), clear = (a) => a.sure && !a.files, conf = rec.tunnelPort ? null : String(this.publicUrl() || own).replace(/\/$/, '');
    // another address is this hub's first one now: the mount's own may lead here as well, and that machine is asked (主开发 r19005: «no longer reached» is said only where it is so)
    const lost = !!conf && conf !== own && /^no$/m.test(String((await this._run(hostId, 'sh', ['-c', PP.LEADS, 'sh', rec.place, String(rec.davUrl)], { by })).stdout || '')), moved = () => MW.refusal('push_address_changed', { address: own });
    if (lost && !clear(PP.read(await this._run(hostId, 'sh', ['-c', PP.ASK, 'sh', rec.place], { by })))) throw moved();
    const asked = Date.now(), before = PP.read(await this._run(hostId, 'sh', ['-c', PP.DOWN, 'sh', String(rec.mountpoint), rec.place, ...this._sharesPoint(rec)], { by })); this._hears(rec, before, asked);
    if (before.runs !== 'no') throw MW.refusal(before.runs === 'yes' ? 'push_still_used' : 'push_not_known', { mountpoint: String(rec.mountpoint) });
    const keeps = !clear(before), stands = !!rec.tunnelPort && await this._portStands(rec, by), taken = () => MW.refusal('push_port_taken', { port: String(rec.tunnelPort) });
    if (keeps && conf) { if (lost) throw moved(); return { before, base: own, tunnelPort: null, door: null }; }
    if (keeps && !stands) throw taken();
    const at = await this._davBase(hostId, { publicUrlFallback, by, wantPort: stands ? rec.tunnelPort : 0 });
    if (keeps && at.tunnelPort !== rec.tunnelPort) { if (at.door) await at.door.close(); await this._releaseTunnel(hostId, at.tunnelPort); throw at.tunnelPort ? taken() : MW.refusal('push_again_silent'); }
    return { before, ...at };
  }

  async mountPush(hostId, opts = {}) {
    this._refuseIfUnread('adding a push mount');   // remainder of B-f276: a held machine-mounts.json takes no change
    const folderAbs = path.resolve(String(opts.folder || os.homedir()).replace(/^~(?=$|\/)/, os.homedir())), key = MachineMounts.actKey('push', hostId, folderAbs);   // the folder as the act resolves it
    if (this._actKindOf(key) === 'remount') throw MW.refusal('push_remount_running');   // r12770 (e): a re-mount of this folder runs (its undo, then its push) — told so, never «a push»
    if (this._actRunning(key)) throw MW.refusal('push_running');   // 主开发 r12412 (d): a second press while the first still runs — told so by name, nothing started
    return this._pushAct(hostId, opts, key, folderAbs);
  }
  /** 主开发 r12696 M-R: THE PUSH's ACT under its key — mountPush asks the key first; a re-mount holds the key ITSELF from before its undo
   *  (one act of that key: no press slips between the undo and the push) and asks the act alone */
  async _pushAct(hostId, opts, key, folderAbs, kind = 'act') {
    // B-ae8c (主开发 r15183): THE JOURNAL NAMES A MOUNT BY ITS RECORD's ID, never by a folder a person chose; a failure by its code
    console.log(`[machine-mounts] push mount request → ${hostId}: ${opts.folder && opts.folder !== '~' ? 'a folder' : 'the home folder'}, mode=${opts.mode || 'ro'}`);
    const t0 = Date.now(), act = { recordId: null, answered: false, again: opts.again ? opts.again.id : null };   // r12418 (a): its record once made; its press answered at the deadline
    try {
      const r = await this._withDeadline(this._lateTold(act, 'push', hostId, folderAbs, this._actHold(key, this._inFlight(hostId, this._mountPushInner(hostId, opts, act)), kind)), MachineMounts.PRESS_DEADLINE_MS, 'push mount', () => { act.answered = true; });   // (r12394 M2 (ii)) the machine's removal waits for it; (r12412 (d)) one act a machine, folder and direction
      console.log(`[machine-mounts] push mount ${r.id} OK in ${Date.now() - t0}ms → ${hostId} (${r.method}, ${r.via})`);
      return r;
    } catch (e) {
      if (e && e.code === 'push_goes_on') { console.log(`[machine-mounts] push mount still running after ${Date.now() - t0}ms — the press is answered, the act goes on`); throw e; }   // r12412 (d): no failure yet
      console.warn(`[machine-mounts] push mount FAILED after ${Date.now() - t0}ms → ${hostId}: ${(e && (e.code || e.name)) || 'error'}`);
      global.__vsEvent?.('machine-mount-push-failed', { detail: DM.failureCode(e) });   // 主开发 r16811: a code of a closed set, as the pull's below
      throw e;
    }
  }

  /** `again`: a record that has its place on that machine is mounted AGAIN (主开发 r18809 B): the record, its mount point, its address and its place stay, the pass is a
   *  fresh one, and the program takes up what waited there. The record names the pass that lies in its place, at every moment: from the write there on it is the new one.
   *  Failed: the record stays, with its place and what waits in it. */
  async _mountPushInner(hostId, { folder, mode = 'ro', mountpoint, publicUrlFallback, now = false, by = null, again = null } = {}, act = null) {
    if (this._removingHosts?.has(hostId)) throw MW.refusal('machine_being_removed');   // B-574d S-mounts follow (主开发 r12289 S1): that machine's removal runs — a record added now would outlive it
    // expand ~ BEFORE resolving — a literal '~' resolved against cwd made the
    // token mint fail with a bare 'root does not exist' (real report)
    const expanded = String(folder || os.homedir()).replace(/^~(?=$|\/)/, os.homedir());
    const abs = path.resolve(expanded);
    await this._pushFolderChecks(hostId, abs);   // B-1754's follow (r5954 (d)): the loop guard and the folder probe — a re-mount asks them before its undo
    const rootRead = await this.mountTokens.readRoot(abs);   // 主开发 r12428: the pass's root read OFF THE LOOP, bounded, before anything is opened (r12434: the reader always stands — a suite's stand-in carries one)
    const { before, base, tunnelPort, door } = again ? await this._againBase(again, { publicUrlFallback, by }).catch((e) => { throw this._againLost(hostId, e); }) : await this._davBase(hostId, { publicUrlFallback, by });
    console.log(`[machine-mounts] push: dav base ready (${tunnelPort ? 'tunnel:' + tunnelPort : 'public'})`);
    let share;
    try { share = this.mountTokens.mint({ name: 'host:' + hostId, kind: 'reverse-mount', owner: hostId, root: abs, mode: mode === 'rw' ? 'rw' : 'ro', real: rootRead.real }); }
    catch (e) { if (door) await door.close(); await this._releaseTunnel(hostId, tunnelPort); throw e; }   // (r12394, the table) the device's listener of its tunnel port goes too
    const shareToken = share.raw, shareTokenId = share.rec.id;
    let place = null, there = null;   // 主开发 r18809 B: its place on that machine, once it is made, and its mount point
    let made = false, undone = false, landed = true;   // (r12394 M3 / M2 (i)) the record made; the push undone at its record; (r12412 (c)) its landing's answer
    if (door) door.setTokenId(shareTokenId);   // B-7f0b: the door serves THIS mount's pass and no other
    try {
    const davUrl = base + '/dav';
    // B-1754 (the fresh read's S3): a program's own words on its failure may echo what it was handed — every failure text
    // built below is cut free of the pass first (its output never reaches a message, an event or the page with it)
    const scrub = (s) => String(s || '').split(shareToken).join('…');
    const osKind = await this.detectOS(hostId, by);
    const home = await this._remoteHome(hostId, by, osKind);
    // '~/x' typed into the dialog must mean the MACHINE's home (inc-mtl78uhs,
    // userW: argv-form mkdir made a literal '~' directory, rclone was quoted
    // so the shell never expanded it either)
    // …and a trailing slash must go: the machine's mount table prints the
    // path bare, so the liveness probe (`mount | grep ' on <mp> '`) would flip
    // a healthy '…/x/' mount to "GONE" forever
    let mp = (mountpoint
      ? String(mountpoint).replace(/^~(?=\/|$)/, home).replace(/^\$HOME(?=\/|$)/, home)
      : `${home}/vibespace-remote/${path.basename(abs) || 'root'}`).replace(/(.)\/+$/, '$1');
    there = mp;
    const id = again ? again.id : 'mm-' + require('crypto').randomBytes(4).toString('hex'), t0 = Date.now();
    let method, pushSaid = null, drive = null;   // B-1754 follow: the row's own words when its state is not the mount's plain «up» (push_unconfirmed); B-dfaf: Windows' drive letter

    if (osKind === 'windows') {
      // native WebClient redirector — no FUSE. drive letter or UNC-style path. B-1754 (3): net use takes the password in its
      // arguments or typed at a prompt (its manual, quoted in the spawn census's REMOTE_ARGV_ROWS) — so the run hands the pass
      // in the ENV of cmd, which puts it (%VS_PASS%, its own documented substitution) into net use's words on the machine:
      // never the hub's words, never cmd's. Only the device road carries an env: a machine reached by ssh alone is refused,
      // with its way on (pair it with the device agent)
      // (the fresh read's M1, r5828 (2)): a graduated hub tries the device first for EVERY machine — the road is asked FIRST and
      // its refusal is said as it is: an ssh-only machine (pair it), a paired one whose link did not answer (try again); a link
      // that dropped AFTER net use was asked may have mapped the drive: the pass is KEPT and the row says so (never a revoke
      // under a mapped drive)
      { const pre = await this._windowsRoadRefusal(hostId, by); if (pre) throw pre; }
      let r = null;
      // B-dfaf's cure round (its fresh read's S4): while net use is out and its row not yet written, an Unmount of a row with the SAME
      // address on that machine cannot tell whose drive a letter is — it is counted (_netUseFlight) and said there (drive-shared)
      const flight = this._netUseFlight || (this._netUseFlight = new Map()), fk = `${hostId} ${MachineMounts.davAddrOf(davUrl)}`;
      flight.set(fk, (flight.get(fk) || 0) + 1);
      try {
      try { r = await this._run(hostId, 'cmd', ['/c', `net use * ${davUrl.replace(/^https?:/, m => m)} /user:vibespace %VS_PASS% /persistent:no`], { env: { VS_PASS: shareToken }, secret: shareToken, by }); }
      catch (e) {
        if (e && e.code === 'device_silent' && e.asked) pushSaid = { code: 'push_unconfirmed', params: {} };
        else if (e && (e.code === 'device_silent' || e.code === 'env_needs_device')) throw (await this._windowsRoadRefusal(hostId, by)) || MW.refusal('push_device_silent');
        else throw e;
      }
      } finally { const n = (flight.get(fk) || 1) - 1; if (n > 0) flight.set(fk, n); else flight.delete(fk); }   // its row is written with no wait after this
      if (r && r.ended === 'no-code') pushSaid = { code: 'push_unconfirmed', params: {} };   // its read's S3: the device killed net use at its cap — it may have mapped the drive: kept, said
      else if (r && r.code !== 0) throw MW.refusal('net_use_failed', { detail: scrub(r.stderr || r.stdout).slice(0, 200) });
      // B-dfaf: net use * picks the letter — the letter ITS answer names is the mount point (shown on the row, unmounted by);
      // an answer naming none leaves the letter unknown, said on the row (push_drive_unknown), never a made-up path
      drive = r && r.code === 0 ? MachineMounts.driveOf(r.stdout) : null;
      method = 'net-use';
    } else {
      // MOUNT LADDER (2.369.12, inc-mtl78uhs — userW's Mac HAS macFUSE, yet
      // `rclone mount --daemon` died in 2s with the child's real reason lost:
      // --daemon detaches the child's stderr, so the dialog only ever showed
      // "Daemon timed out … exit 1"). Three fixes in one place: ① the daemon
      // child logs to the SAME file we tail (--log-file) so the dialog shows
      // the real cause; ② macOS tries `rclone nfsmount` first (rclone ≥1.66:
      // built-in NFS server + the OS's native NFS client — no kext, no macFUSE
      // approval dance), then FUSE `rclone mount` when macFUSE is present,
      // then native mount_webdav; every rung's failure is kept and shown.
      // Linux keeps the single rclone path.
      let rclone = await this._ensureRclone(hostId, osKind, { by });
      await this._run(hostId, 'mkdir', ['-p', mp], { by });
      if (!again) { const real = String((await this._run(hostId, 'sh', ['-c', 'cd -P -- "$1" && pwd -P', 'sh', mp], { by })).stdout || '').replace(/\n$/, ''); if (/^\/[^\n]*$/.test(real)) mp = there = real; }   // 主开发 r19005: as that machine's own table of mounts will name it (a link on the way)
      // 主开发 r19271: THE PROGRAM DOES NOT REFUSE A POINT THAT IS TAKEN: it ended well over somebody else's mount, the row said «up», and what a person saved there went into that one's folder. Asked first, of that machine's own table
      { const stood = /^(taken|left) /m.exec(String((await this._run(hostId, 'sh', ['-c', PP.TAKEN, 'sh', mp, ...(again ? [again.place] : [])], { by })).stdout || '')); if (stood) throw MW.refusal(stood[1] === 'left' ? 'push_still_used' : again ? 'push_point_taken_again' : 'push_point_taken', { mountpoint: mp }); }
      // 主开发 r18809 B: its place there (src/push-place.js), with the pass in it — null where the program knows no command to read it with: started as before
      const placed = async () => {
        const at = again ? again.place : PP.placeOf(home, id), knows = at && await this._run(hostId, 'sh', ['-c', PP.KNOWS, 'sh', rclone], { by }); if (at) silent(knows);
        if (!knows || !/^yes$/m.test(String(knows.stdout || ''))) return null;   // the pass is handed only to a machine that can use it so
        const r = await this._run(hostId, 'sh', ['-c', PP.KEEP, 'sh', at], { input: shareToken + '\n', secret: shareToken, by }); silent(r);
        return r.code === 0 && /^kept$/m.test(String(r.stdout || '')) ? at : null;
      }, silent = (r) => { if (again && this._notReached(r)) throw MW.refusal('push_again_silent'); };   // the link is gone: that machine said nothing of its program
      place = await placed();
      if (again && !place) { rclone = await this._ensureRclone(hostId, osKind, { force: true, by }); place = await placed(); if (!place) throw new Error('its place on that machine could not be written'); }   // another program is there now: ours, or nothing
      if (again) {
        const oldPass = again.tokenId, oldDoor = this._doors && this._doors.get(id); again.tokenId = shareTokenId; this._upsOf(again).bad = Date.now(); this._save({ why: 'a push mount given a fresh pass' });   // (a new program there: its silence of before says nothing)
        try { this.mountTokens.revoke?.(oldPass); } catch { }
        if (oldDoor) await Promise.resolve(oldDoor).then((d) => d.setTokenId(shareTokenId)).catch(() => { });
      }
      // B-1754: the share pass rides the run's INPUT (passIn) and the machine's own sh reads it (READ_PASS) — into rclone's
      // OWN environment here, into the URL mount_webdav takes below; no word the hub hands holds it (not its ssh client's
      // argv, not the machine's sh line, not a device road's act line: that one names the input's size). A run with no pass
      // on its input ends at once, said (exit 3), never a mount that signs in with nothing
      const READ_PASS = `IFS= read -r VS_PASS; [ -n "$VS_PASS" ] || { echo 'no share pass on the input' >&2; exit 3; };`;
      const passIn = { input: shareToken + '\n', secret: shareToken, by };
      const logf = `${home}/.vibespace/host-mount-${id}.log`, mark = `echo '${START_MARK}' >> ${shellWords([logf])} 2>/dev/null;`;   // 主开发 r19005: a mount keeps its log for its whole life, so each start says where its own lines begin
      // THE KIND «rclone», not «other» (主开发 r19284): of «other» the program believes no time, so it knew a file by its length alone, and one changed here to the same length was read old there for an hour and more
      const env = `${mark} RCLONE_CONFIG_VSDAV_TYPE=webdav RCLONE_CONFIG_VSDAV_URL='${davUrl}' RCLONE_CONFIG_VSDAV_VENDOR=rclone RCLONE_CONFIG_VSDAV_BEARER_TOKEN="$VS_PASS"`;
      // FULL fd redirect (</dev/null >/dev/null 2>>log) is MANDATORY: without
      // it the --daemon rclone inherits the ssh channel's stdio and the
      // ControlMaster connection never frees, deadlocking the next
      // multiplexed ssh (transport hygiene, caught by the reverse-mount e2e).
      // setsid is LINUX-ONLY (macOS has none — the installer hit the same
      // trap, 2.152.1): prefix it only where it exists; rclone --daemon
      // self-detaches either way.
      const setsid = '$(command -v setsid >/dev/null 2>&1 && echo setsid)';
      // THE argv is src/mount-argv.js's (B-069b, lane mount-argv-vsdav-twin): SSH_HOST_WEBDAV_ROW carries --daemon +
      // --log-file, the vfs / dir-cache cells and the macOS --volname (Finder's name, after the folder); this line
      // composes only the env, the setsid prefix, the quoted words (shellWords) and the fd redirect.
      const rcloneLine = (via) => {
        const argv = rcloneMountArgs({ row: SSH_HOST_WEBDAV_ROW, via, remote: 'vsdav:', mountpoint: mp, readOnly: mode !== 'rw', logFile: logf, hostOs: osKind, folderName: path.basename(abs) });
        return { sub: argv[0], line: `${READ_PASS} ${env} ${setsid} ${shellWords([rclone, ...argv])} </dev/null >/dev/null 2>>${shellWords([logf])}` };
      };
      const failed = async (sub, r) => {
        // the daemon child now writes to logf too — pull its tail so the
        // dialog shows the REAL reason, not an empty message
        const tail = await this._run(hostId, 'sh', ['-c', `tail -c 4000 '${logf}' 2>/dev/null | awk '$0 == m { s = ""; next } { s = s $0 "\\n" } END { printf "%s", s }' "m=$1" | tail -c 500`, 'sh', START_MARK], { by }).catch(() => ({ stdout: '' }));
        const detail = scrub((r.stderr || r.stdout || '').trim() || (tail.stdout || '').trim() || `no output — see ${logf} on the machine`);
        return new Error(`rclone ${sub} failed: ` + detail.slice(0, 400));
      };
      const runRclone = async (via) => {
        if (place) return runPlaced(via);
        const { sub, line } = rcloneLine(via);
        const r = await this._run(hostId, 'sh', ['-c', line], passIn);
        if (r.code !== 0) throw await failed(sub, r);
      };
      // …in its place there: the same words and its own cache folder, and the command that reads the pass where the pass would stand
      const runPlaced = async (via) => {
        const argv = rcloneMountArgs({ row: SSH_HOST_WEBDAV_ROW, via, remote: 'vsdav:', mountpoint: mp, readOnly: mode !== 'rw', logFile: logf, hostOs: osKind, folderName: path.basename(abs), cacheDir: PP.cacheOf(place) });
        const placeEnv = `RCLONE_CONFIG_VSDAV_TYPE=webdav RCLONE_CONFIG_VSDAV_URL='${davUrl}' RCLONE_CONFIG_VSDAV_VENDOR=rclone RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND="cat $1/pass"`;   // $1: its place
        const r = await this._run(hostId, 'sh', ['-c', `${mark} ${placeEnv} ${setsid} ${shellWords([rclone, ...argv])} </dev/null >/dev/null 2>>${shellWords([logf])}`, 'sh', place], { by });
        if (r.code !== 0) { silent(r); throw await failed(argv[0], r); }
      };
      const rungs = [];
      if (osKind === 'macos') {
        let nfsOk = (await this._run(hostId, 'sh', ['-c', `"${rclone}" nfsmount --help >/dev/null 2>&1 && echo yes || echo no`], { by })).stdout.includes('yes');
        if (!nfsOk && rclone !== 'rclone') {
          // an OWNED pre-1.66 install (the old v1.65.2 pin) — re-install at the
          // current pin so the FUSE-less rung exists; a system rclone is not ours to touch
          try { await this._ensureRclone(hostId, osKind, { force: true, by }); nfsOk = (await this._run(hostId, 'sh', ['-c', `"${rclone}" nfsmount --help >/dev/null 2>&1 && echo yes || echo no`], { by })).stdout.includes('yes'); } catch { }
        }
        const fuse = await this._run(hostId, 'sh', ['-c', 'if [ -d /Library/Filesystems/macfuse.fs ] || [ -d /Library/Filesystems/osxfuse.fs ]; then echo yes; else echo no; fi'], { by });
        if (nfsOk) rungs.push({ method: 'rclone-nfs', run: () => runRclone('nfs') });
        if ((fuse.stdout || '').includes('yes')) rungs.push({ method: 'rclone-webdav', run: () => runRclone('fuse') });
        if (!before || (before.sure && !before.files)) rungs.push({ method: 'mount_webdav', run: async () => {   // the Mac's own takes up nothing that waits in the program's folder
          // macOS built-in WebDAV: keychain-free credentialed URL — B-1754: put together ON THE MAC from the run's input
          // (READ_PASS): the hub's words carry the URL's two halves, never the pass. mount_webdav's manual gives the sign-in no
          // road but the URL, and it hands its words on to the helper that keeps the mount: that program's own words hold
          // the pass while the mount is up (B-1754 (3): a named row of the spawn census, said on the mount's card)
          const at = davUrl.indexOf('://') + 3;
          const r = await this._run(hostId, 'sh', ['-c', `${READ_PASS} exec mount_webdav -S "$1$VS_PASS$2" "$3"`, 'sh', davUrl.slice(0, at) + 'vibespace:', '@' + davUrl.slice(at), mp], passIn);
          if (r.code !== 0) throw new Error('mount_webdav failed: ' + scrub(r.stderr || r.stdout).slice(0, 200));
        } });
      } else {
        rungs.push({ method: 'rclone-webdav', run: () => runRclone('fuse') });
      }
      // …and behind every start, for one may have come in between: mounted is what stands there as OURS, with our program over it; else the try failed, with its own words (its first process's end says nothing).
      // A machine that gives no word on it: the row is made, and the minute's look says whether it stands. One that cannot be asked any more gives none either (removed from the list while the program started):
      // the program was started, so that is no failed try; the record's own step below refuses it and says what may remain there, and where (r12394 M2). A refusal by name (its list set to Never meanwhile) is an answer, and is thrown as it is
      const stands = async (m) => { const r = await this._run(hostId, 'sh', ['-c', PP.UP, 'sh', mp, ...(m === 'mount_webdav' ? ['', 'dav'] : place ? [place, ...(mode === 'rw' ? ['rw'] : [])] : [])], { by }).catch((e) => { if (refusedByName(e)) throw e; return null; }); if (r && /^not /m.test(String(r.stdout || ''))) throw m === 'mount_webdav' ? new Error('mount_webdav failed: what stands at the mount point is not this mount') : await failed(SSH_HOST_WEBDAV_ROW.subs[m === 'rclone-nfs' ? 'nfs' : 'fuse'], {}); };
      const errs = [];
      for (const rung of rungs) {
        if (place && errs.length) {   // 主开发 r18809 B: what the try before may have left ends first, or no other one is made beside it
          const { runs } = PP.read(await this._run(hostId, 'sh', ['-c', PP.DOWN, 'sh', mp, place, 'own'], { by }));   // own: the try that failed may have failed over somebody else's mount (主开发 r19005)
          if (runs !== 'no') { errs.push(`[${rung.method}] not tried: the program of the try before may still run there`); break; }
        }
        try { await rung.run(); await stands(rung.method); method = rung.method; break; }
        catch (e) { if (e && e.code === 'push_again_silent') throw e; if (refusedByName(e)) throw e; errs.push(`[${rung.method}] ${String(e.message || e)}`); console.warn(`[machine-mounts] push rung ${rung.method} failed on ${hostId}: ${(e && (e.code || e.name)) || 'error'}`); }
      }
      if (!method) throw (errs.length ? new Error(errs.join('\n')) : MW.refusal('no_mount_method'));   // B-af94: the rungs' list is the tools' own text
    }
    // B-574d S-mounts follow (主开发 r12293 S1): …and again where its record is made — the push waited on the machine about ten times since its
    // entry; a removal begun (or finished) meanwhile would leave this record outliving its machine. THE SECOND FOLLOW (主开发 r12394 M2 (i)):
    // refused here, the push has ALREADY mounted on the machine — it UNDOES ITS OWN MACHINE SIDE FIRST, the would-be record through the one
    // undo the removal itself uses (_unmountPush: the machine-side unmount, the pass, the tunnel port; its door closed beside it), then
    // throws: «no mount is added» only when that undo reached the machine, else the words say truly that a mount may remain, and where
    // (push_may_remain). The removal waits for this act (M2 (ii), _actsSettled), so the undo runs while the machine is known and linked
    // B-dfaf's cure round (r6092): a Windows mount keeps the WHOLE address it mapped (davAddr — scheme, host, port, path; no pass), its Unmount's one judge
    const rec = { id, dir: 'push', hostId, folder: abs, mountpoint: method === 'net-use' ? drive : mp, ...(method === 'net-use' ? { davAddr: MachineMounts.davAddrOf(davUrl) } : {}), mode, os: osKind, method, tokenId: shareTokenId, tunnelPort, ...(place ? { place, davUrl, upAt: again ? again.upAt || again.mountedAt : t0, ...(again && again.held ? { held: again.held } : {}) } : {}), mountedAt: Date.now(), ...(pushSaid ? { unconfirmed: true } : {}) };   // r5954 (a): the mark on the record, across a restart
    { let refused = null;
      if (this._removingHosts?.has(hostId)) refused = MW.refusal('machine_being_removed');   // (r12293 S1) the push's record
      else if (again && (!this._stillMounted(id) || this._endAsked?.has(id))) refused = MW.refusal('unknown_mount');   // unmounted by a person while it was mounted again: that has the last word
      else try { this.hosts.get(hostId); } catch (e0) { refused = e0; }   // (r12293 S1) …and still known: a machine removed meanwhile throws its own words
      if (refused) { undone = true; throw await this._undoUnrecordedPush(rec, door, refused, by); } }   // (r12394 M2 (i)) its machine side undone first
    if (tunnelPort) this._pushTunnelOwned.add(id);
    if (again) {   // the same record: its old door ends now that the new one stands
      const oldDoor = this._doors && this._doors.get(id); Object.assign(again, rec); this._doors?.delete(id); this._pushDown?.delete(id); this._pushRetryAt.delete(id);
      if (oldDoor) Promise.resolve(oldDoor).then((d) => d.close()).catch(() => { });
    } else this._state.mounts.push(rec);
    made = true; if (act) act.recordId = id;   // (r12394 M3) the record is made: from here the failure road takes nothing back
    if (door) (this._doors || (this._doors = new Map())).set(id, Promise.resolve(door));
    this._save({ now, why: again ? 'a push mount mounted again' : 'a push mount added' }); if (now) landed = await this._landed({ press: true }); this._notify();   // B-574d S-mounts: awaited (the loop never held)
    return { id, mountpoint: rec.mountpoint, os: osKind, method, via: tunnelPort ? 'tunnel' : 'public', ...(before && before.files ? { takenUp: before.files } : {}), ...(landed === false ? { notOnDisk: true } : {}), ...(pushSaid ? { unconfirmed: true, said: { code: pushSaid.code, params: pushSaid.params } } : method === 'net-use' && !drive ? { said: { code: 'push_drive_unknown', params: {} } } : {}) };   // r5954 THE MUST: a success names no failure (never `error`) — the page reads it as the success it is
    } catch (e) {
      // THE SECOND FOLLOW (主开发 r12394 M3): AFTER ITS RECORD IS MADE the failure road takes nothing back — a landing that missed its bound
      // (not-durable) leaves the record in memory, its machine-side mount, its pass and its door ALIVE (the record lands when the storage
      // can, as its words say); the pages are told the record that stands
      if (made) { this._notify(); throw e; }
      // a FAILED push must not leak its freshly-minted credential — every
      // failed attempt used to leave an indistinguishable orphan token row
      // (real report: 6 stacked duplicates after the Mac's bad day)
      if (undone) throw e;   // (r12394 M2 (i)) a push refused at its record was undone whole by _undoUnrecordedPush
      const gone = !again || !this._stillMounted(again.id);   // 主开发 r18809 B: made for this push alone, or its record went meanwhile (its machine was removed)
      if (gone || again.tokenId !== shareTokenId) try { this.mountTokens.revoke?.(shareTokenId); } catch { }
      if (door) { try { await door.close(); } catch { } }   // B-7f0b: a failed push leaves no door
      if (place && gone) await this._run(hostId, 'sh', ['-c', PP.LEAVE, 'sh', there, place, 'own'], { by }).catch(() => { });   // …nor its place there; whatever else is mounted at that point is not touched (主开发 r19005)
      if (!gone && tunnelPort === again.tunnelPort) this._pushTunnelOwned.delete(again.id);   // the record's own port goes back to the record's own door, by the sweep
      else await this._releaseTunnel(hostId, tunnelPort);   // (r12394, the table) …nor the device's listener of its own tunnel port
      throw again ? this._againLost(hostId, e) : e;
    }
  }

  /** B-7f0b (r1220): a push mount's own door (opened once, bound to the mount's own pass) — a re-own at boot or by the health
   *  sweep re-points the device's tunnel at it: an existing mount moves off the hub's whole port at its next re-attach */
  /** r1382 (1): is this record still a mount (an unmount may land while a re-own's door is opening)? */
  _stillMounted(id) { return !!(this._state && this._state.mounts.some((m) => m.id === id)); }

  _doorOf(rec) {
    const doors = this._doors || (this._doors = new Map());
    let d = doors.get(rec.id);
    if (!d) {
      // r1317 (4): a record with no pass id gets a door that serves no pass (401 to every request) — said once, never in silence
      if (!rec.tokenId && !(this._noPassSaid || (this._noPassSaid = new Set())).has(rec.id)) {
        this._noPassSaid.add(rec.id);
        this.log(`push mount ${rec.id} on ${rec.hostId}: its record names no pass, so its door answers every request 401 — remove it and push the folder again`);
      }
      // r1317 (2): the PENDING open is kept, so a second re-own at once (the link's heal and the health sweep) shares it
      d = MD.open({ tokens: this.mountTokens, tokenId: rec.tokenId, log: this.log });
      doors.set(rec.id, d);
      d.catch(() => { if (doors.get(rec.id) === d) doors.delete(rec.id); });   // a door that could not open is asked anew next time
    }
    return d;
  }

  async _unmountPush(rec, by = null, { leaving = false } = {}) {   // leaving: its machine is being removed, or no record of it was made: its pass, its door and its link end whatever that machine lets through
    // best-effort on the machine (it may be offline) — the token is revoked
    // and the record dropped REGARDLESS, so a dead machine can't hold a live
    // credential hostage. r3813: → null when the machine's side was reached, else why not ('not-listed' | 'not-reached') — said
    const listed = this._hostListed(rec.hostId);
    let side = listed ? null : 'not-listed';
    if (listed) try {
      if (rec.method === 'rclone-webdav' || rec.method === 'rclone-nfs' || rec.method === 'mount_webdav') {
        // B-3972 (r11648): the mount point rides as an ARGUMENT of a fixed script — the release put it inside raw single quotes of the
        // script, so a quote in a pushed folder's name (the mount point is «vibespace-remote/<its name>») ran the rest there, under sh itself
        const r = rec.place ? await this._run(rec.hostId, 'sh', ['-c', PP.LEAVE, 'sh', String(rec.mountpoint), rec.place, ...this._sharesPoint(rec)], { by })   // 主开发 r18809 B: its place goes with it where nothing waits in it
          : await this._run(rec.hostId, 'sh', ['-c', PP.FREE, 'sh', String(rec.mountpoint), ...this._sharesPoint(rec)], { by });
        if (rec.place && rec.mode === 'rw') { const a = PP.read(r); const l = this._leaves || (this._leaves = new Map()); if (a.gone) l.delete(rec.id); else l.set(rec.id, { files: a.files, sure: a.sure, runs: a.runs, folder: `${PP.cacheOf(rec.place)}/vfs` }); }
        if (this._notReached(r, { cannotFail: true })) side = 'not-reached';   // r3982 (1): the run RESOLVES on a machine that does not reply — its own result says so
      } else if (rec.method === 'net-use') {
        // B-dfaf: only a drive letter this hub was told can be removed (a release-made record holds a posix path that names
        // no drive): unknown ⇒ nothing run there, said (drive-unknown) — the pass is revoked below either way
        // ITS CURE ROUND (主开发 r6092, THE LAW): a letter dropped meanwhile (logoff, reboot: /persistent:no) may be another mapping's
        // now — net use is asked what that letter holds, and the drive is removed ONLY when its answer names the EXACT address this
        // mount mapped (davAddr: scheme, host, port, path — namesAddress); everything else is another's, left and said, never a
        // live drive removed: a newer row of this hub on that letter (drive-newer), another row of this hub with the same address
        // whose letter may be this one (a release-made row of the public road too: no address kept, the same /dav), or one mapping it now (drive-shared), another address or a form this hub does not know
        // (drive-other), this mount's tunnel port not held by this hub now (drive-port), a failed ask that is not the machine's own
        // «not found» (drive-not-said), a delete reached that failed (drive-left)
        const drive = MachineMounts.isDrive(rec.mountpoint) ? rec.mountpoint : null;
        const sib = (x) => x !== rec && x.hostId === rec.hostId && x.dir === 'push' && x.method === 'net-use';
        if (!drive || !rec.davAddr) side = 'drive-unknown';
        else if (this._state.mounts.some((x) => sib(x) && x.mountpoint === drive && (x.mountedAt || 0) > (rec.mountedAt || 0))) side = 'drive-newer';
        else if (this._state.mounts.some((x) => sib(x) && !MachineMounts.isDrive(x.mountpoint) && (x.davAddr ? x.davAddr === rec.davAddr : !x.tunnelPort && !rec.tunnelPort)) || (this._netUseFlight && this._netUseFlight.get(`${rec.hostId} ${rec.davAddr}`))) side = 'drive-shared';
        else {
          const q = await this._run(rec.hostId, 'cmd', ['/c', `net use ${drive}`], { by });
          if (this._notReached(q)) side = 'not-reached';
          else if (q.code !== 0) side = MachineMounts.freeLetterAnswer(q) ? null : 'drive-not-said';   // (a): only its own «not found» means nothing is left there
          else if (!MachineMounts.namesAddress(q.stdout, rec.davAddr)) side = 'drive-other';
          else if (rec.tunnelPort && !this._pushTunnelOwned.has(rec.id)) side = 'drive-port';   // its fresh read's S2: a tunnel port this hub does not hold now may be another's — its address proves nothing
          else { const r = await this._run(rec.hostId, 'cmd', ['/c', `net use ${drive} /delete /y`], { by }); side = this._notReached(r) ? 'not-reached' : r.code !== 0 ? 'drive-left' : null; }   // (b): a delete reached that failed is said
        }
      }
    } catch (e) { if (refusedByName(e) && !leaving) throw e; side = 'not-reached'; }   // row B-0577: not let through is no machine that did not answer: said by that name, the mount, its record and its link stay
    try { this.mountTokens.revoke?.(rec.tokenId); } catch { }
    { const opening = this._doors && this._doors.get(rec.id); if (opening) { this._doors.delete(rec.id); try { await (await opening).close(); } catch { } } }   // B-7f0b: its door goes with it (its connections too)
    if (rec.tunnelPort) { // release the device-side listener (best-effort)
      try { const dm = await this.hosts.deviceBounded(rec.hostId, undefined, { by }); await dm.reverseUnforward(rec.tunnelPort); } catch { }
    }
    return side;
  }

  // ═══ PULL direction (the machine's folder → this workspace) ═══

  async mountPull(hostId, opts = {}) {
    this._refuseIfUnread('adding a mount');   // remainder of B-f276: a held machine-mounts.json takes no change
    const key = MachineMounts.actKey('pull', hostId, String(opts.remotePath || '').replace(/(.)\/+$/, '$1'));   // the remote folder as asked (a '~' spelling and its absolute one: two keys until the act reads the home — named)
    if (this._actKindOf(key) === 'remount') throw MW.refusal('pull_remount_running');   // r12770 (e): a re-mount of this folder runs — told so, never «a mount»
    if (this._actRunning(key)) throw MW.refusal('pull_running');   // 主开发 r12412 (d): a second press while the first still runs — told so by name, nothing started
    console.log(`[machine-mounts] pull mount request → ${hostId}: ${opts.remotePath && opts.remotePath !== '~' ? 'a folder' : 'its home folder'}`);
    const t0 = Date.now(), act = { recordId: null, answered: false };   // r12418 (a): its record once made or found; its press answered at the deadline
    try {
      const r = await this._withDeadline(this._lateTold(act, 'pull', hostId, String(opts.remotePath || ''), this._actHold(key, this._inFlight(hostId, this._mountPullInner(hostId, opts, act)))), MachineMounts.PRESS_DEADLINE_MS, 'pull mount', () => { act.answered = true; });   // (r12394 M2 (ii)) the machine's removal waits for it; (r12412 (d)) one act a machine, folder and direction
      console.log(`[machine-mounts] pull mount ${r.id} OK in ${Date.now() - t0}ms → ${hostId}`);
      return r;
    } catch (e) {
      if (e && (e.code === 'mount_removed' || e.code === 'mount_point_in_use' || e.code === 'mount_point_nested' || e.code === 'mount_point_releasing' || e.code === 'mount_point_unchecked' || e.code === 'mount_point_add_unchecked')) { console.log(`[machine-mounts] pull mount request ended after ${Date.now() - t0}ms → ${hostId}: ${e.code}`); throw e; }   // the person's own removal, a folder refused by name: no failure event
      if (e && e.code === 'pull_running') throw e;   // row B-0577: another try of that folder runs already, and its row shows how it ends: no failure of this press's
      if (e && e.code === 'pull_goes_on') { console.log(`[machine-mounts] pull mount still being added after ${Date.now() - t0}ms — the press is answered, the act goes on`); throw e; }   // r12412 (d): no failure yet
      console.warn(`[machine-mounts] pull mount FAILED after ${Date.now() - t0}ms → ${hostId}: ${(e && (e.code || e.name)) || 'error'}`);
      global.__vsEvent?.('machine-mount-pull-failed', { detail: DM.failureCode(e) });   // 主开发 r16721: a code of a closed set, never the failure's words (a machine's name, an address)
      throw e;
    }
  }

  async _mountPullInner(hostId, { remotePath, mountpoint, now = false, by = null } = {}, act = null) {
    if (this._removingHosts?.has(hostId)) throw MW.refusal('machine_being_removed');   // B-574d S-mounts follow (主开发 r12289 S1): that machine's removal runs — a record added now would outlive it
    const h = this.hosts.get(hostId); // throws for unknown machine
    // '~' paths are what the dialog's own autocomplete suggests — expand them
    // against the MACHINE's home (review finding: suggest-then-reject)
    let rp = String(remotePath || '');
    if (rp === '~' || rp.startsWith('~/')) {
      const dm = await this.hosts.deviceBounded(hostId, 8000, { by });
      const home = String((await dm.runCmd('sh', ['-c', 'echo "$HOME"'], { timeoutMs: 8000, by: by || AS_HUB })).stdout || '').trim();
      if (!home.startsWith('/')) throw MW.refusal('home_unresolved');
      rp = home + rp.slice(1);
      remotePath = rp;
    }
    if (!remotePath || !String(remotePath).startsWith('/')) throw MW.refusal('remote_path_relative');
    // Strip a trailing slash (real userW bug): the daemon's serve-folder
    // confines requests with `root + path.sep`, so a root ending in '/' makes
    // the prefix a DOUBLE slash that no real subpath matches → every file 403s
    // ("couldn't list files: 403"). mountPush avoids this via path.resolve;
    // do the same here so the served + stored path is clean.
    remotePath = String(remotePath).replace(/\/+$/, '') || '/';
    const slug = String(h.name || hostId).replace(/[^\w-]/g, '-').slice(0, 40);
    // THE MACHINE RENAME (主开发 r11346 U2): the default folder is made from the machine's NAME at its add and STORED — never moved by a
    // rename. So an Add with NO mount point first finds the machine's existing pull of that remote folder (by its id and the folder):
    // a renamed machine's same folder is that record, never a second mount of it at a new path
    const kept = !mountpoint ? this._state.mounts.find((m) => m.dir === 'pull' && m.hostId === hostId && m.remotePath === remotePath) : null;
    const mp = mountpoint || (kept && kept.mountpoint) || path.join(os.homedir(), 'vibespace-machines', `${slug}-${path.basename(remotePath) || 'root'}`);
    let rec = this._state.mounts.find((m) => m.dir === 'pull' && m.hostId === hostId && m.remotePath === remotePath && path.resolve(m.mountpoint) === path.resolve(mp));   // r4 (read 3 #5): a slash spelling is that record
    let askedReal = null;
    if (!rec) {
      // B-844b / B-6c4f: ONE folder holds one machine's folder — the same folder (by its REAL path: a symlink, `..`, a slash
      // spelling are one folder), or one nested inside another pull's in either direction, is refused by name: one record's
      // release (a lazy unmount) would end the other's mount, or take everything beneath it
      const [realR, learnedAdd] = await Promise.all([(this._realpath || realpathChild)(mp), this._resolveReals()]), real = realR || path.resolve(mp);
      if (learnedAdd && learnedAdd.length) await this._recheckPairs().catch(() => { });   // r8 (read 7 #3): a sibling's path learned here — its pair is checked now
      // r7 (read 6 #2): an add whose folder did not ANSWER is refused (nothing recorded) — its pair could never be checked later
      if (!realR) throw MW.refusal('mount_point_add_unchecked', { mountpoint: mp });   // r8 (read 7 #1): nothing recorded — nothing is tried again
      rec = this._state.mounts.find((m) => m.dir === 'pull' && m.hostId === hostId && m.remotePath === remotePath && (this._realMp.get(m.id) || path.resolve(m.mountpoint)) === real);   // its read: asked twice meanwhile (r4: or by another spelling) — that record, never «in use» by itself
      if (!rec) { const c = this._folderConflict(real, null); if (c) throw this._conflictError(c); }
      askedReal = realR;
    }
    if (!rec) {
      rec = { id: 'mm-' + require('crypto').randomBytes(4).toString('hex'), dir: 'pull', hostId, remotePath, mountpoint: mp, createdAt: Date.now() };
      if (this._removingHosts?.has(hostId)) throw MW.refusal('machine_being_removed');   // (r12289 S1) …and again where its record is made: a removal begun while its folder was read
      this.hosts.get(hostId);   // (r12293 S1) …and still known: a machine removed meanwhile throws its own words
      if (askedReal) this._realMp.set(rec.id, askedReal);   // r6 (read 5 #1): only a REAL answer is kept — no answer is asked again (never the path as written); (r12394) after the guards: a refused pull leaves no entry
      this._state.mounts.push(rec);
      this._save({ now, why: 'a pull mount added' });
      if (now) (this._landingOwed || (this._landingOwed = new Set())).add(rec.id);   // B-574d S-mounts (R3): no road brings it up before its record landed (_up)
    }
    // B-574d S-mounts: the press AWAITS the landing (the loop never held) — a press that found the record (asked twice) waits for it
    // too; the pull goes up only after it, and never for a record removed meanwhile
    if (act) act.recordId = rec.id;   // r12418 (a): its record stands (made or found) — a later failure is that row's to show
    let landed = true;   // (主开发 r12412 (c)) a landing that answered false is SAID (notOnDisk: the page's own sentence), never a silent «done»
    if (now) { try { landed = await this._landed(); } finally { this._landingOwed?.delete(rec.id); } if (!this._state.mounts.some((m) => m.id === rec.id)) throw removedWhileMounting(); }
    await this._upAsked(rec, by);
    this._notify();
    return { ...rec, live: this._live.has(rec.id), ...(landed === false ? { notOnDisk: true } : {}) };
  }

  /** cure 4: the mount a caller ASKED for (mountPull / remount) — a removal meanwhile is said as itself, even when the road
   *  threw first (the link closing, a hung release: their words would be stale for a record that is gone) */
  async _upAsked(rec, by = null) {
    const gone = () => !this._state.mounts.some((m) => m.id === rec.id);
    try { await this._up(rec, by); } catch (e) { if (gone()) throw removedWhileMounting(); throw e; }
    if (!gone() && !this._live.has(rec.id) && (this._mounting.has(rec.id) || this._landingOwed?.has(rec.id))) throw MW.refusal('pull_running');   // row B-0577: another try of this folder came first and still runs: said so, never answered as mounted
    if (gone()) throw removedWhileMounting();
  }

  async _up(rec, by = null) {   // by: whose press this is (row B-0577); a heal, a machine's link and the sweep press nothing
    if (this._live.has(rec.id) || this._mounting.has(rec.id) || this._landingOwed?.has(rec.id)) return;   // up or being made: nothing to wait for (a second press never queues); B-574d S-mounts: a record whose press awaits its landing is brought up by that press
    // B-844b r4 (its read 3 #1a): the FIRST mount of this hub — a machine dialling in before restore's check — runs the pair check
    // first (one shared check): which record holds a folder is never decided by which machine redialled first
    if (!this._pairsOnce) this._pairsOnce = this._recheckPairs().catch(() => { });
    await this._pairsOnce;
    // r6 (read 5 #1): a record whose OWN real path is unknown (its realpath child did not answer — a wedged target) is never mounted:
    // two spellings of one folder must never both mount; the next check asks again
    if (!this._realMp.has(rec.id)) {
      const learned = (await this._resolveReals()) || [];   // r8: its «could not be checked» words go in _resolveReals once learned
      if (learned.length) await this._recheckPairs().catch(() => { });   // r7/r8: a path learned NOW (its own or a sibling's) — the pair check runs again before anything
    }
    if (!this._realMp.has(rec.id) && this._held.has(rec.id)) { const h = this._held.get(rec.id); this._pullRetryAt?.delete(rec.id); throw Object.assign(new Error(h.words), { code: h.code, params: h.params }); }   // r8 (read 7 #6): a held row keeps its words
    if (!this._realMp.has(rec.id)) {   // r7 (read 6 #6): said on the row (the dot), the next check asks again once its child has ended
      const params = { mountpoint: String(rec.mountpoint || '') }, words = MW.wordsFor('mount_point_unchecked', params);
      (this._pullErrorCodes = this._pullErrorCodes || new Map()).set(rec.id, { words, code: 'mount_point_unchecked', params });
      if ((this._pullErrors = this._pullErrors || new Map()).get(rec.id) !== words) { this._pullErrors.set(rec.id, words); this._notify(); }
      this._pullRetryAt?.delete(rec.id);
      throw MW.refusal('mount_point_unchecked', params);
    }
    // the cure (the readers' 3): a boot release of THIS record's folder still running is WAITED for — never raced. Keyed by
    // the MOUNT POINT, resolved (cure-2 read #3): a pull removed and added again on the same folder meanwhile has a new id
    // and waits too — never mounted before the boot's step releases that folder under it
    const mine = this._markKey(rec);   // B-844b: keyed by the REAL path; read 2: a mark on a folder NESTED with this one is waited for too
    const rels = this._releasing ? [...this._releasing].filter(([k]) => k === mine || (k !== '/' && mine.startsWith(k + '/')) || (mine !== '/' && k.startsWith(mine + '/'))).map(([, v]) => v) : [];
    for (const rel of rels) { try { await rel; } catch { } }
    const held = this._held.get(rec.id);
    if (held) { this._pullRetryAt?.delete(rec.id); throw Object.assign(new Error(held.words), { code: held.code, params: held.params }); }   // r6: never tried — no failed-try mark   // B-844b / B-6c4f: a second record on a folder another holds — never mounted, never released
    // cure 2 (主开发's «as if a must»): the wait can last minutes — a pull the person REMOVED meanwhile is never mounted
    // (an rclone and a live entry with no row and no door)
    if (!this._state.mounts.some((m) => m.id === rec.id)) return;
    if (this._live.has(rec.id) || this._mounting.has(rec.id)) return;
    let lc = this._liveConflict(rec);   // its read: two machines dialling in before the boot's pair check — never both mounted on one folder
    if (lc && lc.removed) {   // B-844b r4 (read 3 #2): a pull REMOVED from this folder is still being let go — waited for (bounded), never refused by a row that is gone
      await this._letGo(lc.other.id);
      if (!this._state.mounts.some((m) => m.id === rec.id) || this._live.has(rec.id) || this._mounting.has(rec.id)) return;
      const heldNow = this._held.get(rec.id);   // r5: a re-rank during the wait may have held it
      if (heldNow) throw Object.assign(new Error(heldNow.words), { code: heldNow.code, params: heldNow.params });
      lc = this._liveConflict(rec);
    }
    if (lc) {
      this._pullRetryAt?.delete(rec.id);   // read 3 #6: refused for another record's mount — the next sweep asks again (no 5-min wait)
      if (lc.removed) throw MW.refusal('mount_point_releasing', { mountpoint: String(rec.mountpoint || '') });
      const w = this._conflictWords(lc, { held: true }); throw Object.assign(new Error(w.words), { code: w.code, params: w.params });
    }
    this._mounting.add(rec.id);
    this._bare?.delete(rec.id);   // B-fcc7 (主开发's small 6): a folder being mounted keeps no old «empty» verdict
    let failed = null;
    try {
      // B-fcc7 (adversarial r1 #2): release what the LAST chain left FIRST, before the machine is asked anything — a heal that
      // fails (an ssh machine unreachable: _online() is always true for ssh; a folder server refused) never leaves the old FUSE
      // entry for the next try five minutes on
      await DM.releaseStale(rec.mountpoint, { log: this._logOf(rec), held: heldChild });   // B-323e: a stuck unmount child's end, asked of /proc
      if (this._pullErrors && this._pullErrors.delete(rec.id)) this._notify();   // cure 2: the folder IS released now — its words go, whatever the mount does next
      const device = await this.hosts.deviceBounded(rec.hostId, 10000, { by }); // ssh: daemon over --stdio; dial: the dialed-in link
      // normalize a stored trailing slash so an EXISTING record (minted before
      // the mountPull fix) works without a daemon update (the serve-folder
      // confinement double-slash 403 — userW's real bug)
      const remotePath = String(rec.remotePath || '').replace(/\/+$/, '') || '/';
      let entry = null;
      const h = await DM.deviceFolderMount({
        device, machineId: rec.hostId, remotePath, mountpoint: rec.mountpoint, by,
        rcloneBin: this.rcloneBin(), log: this._logOf(rec), preCleaned: true, heldChild,   // B-323e: the witness of a child whose end may never be heard
        canRelease: () => !this._otherHolds(rec),   // B-844b: a pull removed and added again on this folder — the new record's mount stays
        // B-fcc7: its rclone exited — the mount point is already released (lazy unmount); the row says so at once, the
        // sweep's pending branch remounts while the machine is linked (only THIS chain's entry: a newer one is left alone).
        // r1 #5: a chain that died YOUNG keeps the sweep's 5-min backoff (no remount every sweep, each one a folder server
        // asked of the device)
        onRefused: () => { if (entry && this._live.get(rec.id) === entry) this._notify(); },   // 主开发 r16131 (b): the row says it at once
        onGone: (gone = {}) => {
          if (!entry || this._live.get(rec.id) !== entry) return;
          this._live.delete(rec.id);
          if (Date.now() - entry.at < 60000) { (this._pullRetryAt = this._pullRetryAt || new Map()).set(rec.id, Date.now() + 5 * 60000); (this._pullFailedAt = this._pullFailedAt || new Map()).set(rec.id, Date.now() + 5 * 60000); }   // r8 (read 7 #5): a young death is a failed try for the rank too
          this._notify();
          Promise.resolve(gone.released).catch(() => { }).then(() => this._probeBare(rec)).catch(() => { });   // B-fcc7: once its lazy unmount ended
        },
      });
      // r1 #4: the machine's link closed while this mount was being made (onMachineUnlinked saw no live chain) — let it go now
      if (!this._online(rec.hostId)) { try { await h.teardown(); } catch { } throw MW.refusal('machine_went_offline'); }
      if (!this._state.mounts.some((m) => m.id === rec.id)) { try { await h.teardown(); } catch { } return; }   // cure 2: removed while it was being mounted (B-844b: canRelease keeps a folder another record now holds)
      entry = { teardown: h.teardown, released: h.released, mountpoint: rec.mountpoint, at: Date.now(), fenced: h.fenced, refused: h.refused };
      this._live.set(rec.id, entry);
      this._stampLanding(rec);   // B-844b (read 2): the record live LAST holds its folder after a restart (the rank in _recheckPairs); B-574d (r4796 M2): saved only when it can move that rank
      this._bare?.delete(rec.id);   // B-fcc7: mounted — its bare folder's verdict goes (shadowedBy)
      for (const f of pullLiveListeners) { try { f(rec.mountpoint); } catch { } }   // B-fcc7 (read 6): who skipped the folder while it was away writes now
      if (this._pullErrors && this._pullErrors.delete(rec.id)) this._notify();
      this._pullFailedAt?.delete(rec.id);   // r6/r7: landed — no failed try pending
      this.log(`pull mount ${rec.id} up: a folder of ${rec.hostId}`);
    } catch (e) {
      // the cure (the readers' 1): a release that HUNG is SAID where the row is read (list().error), once, and the record
      // leaves the mounting set (the finally) so the next check may try again — never a silent forever-«mounting»
      // cure-2 read #6: said only while the record exists — a pull removed during its release gets no words back
      if (e && e.code === 'unmount_hung' && this._state.mounts.some((m) => m.id === rec.id)) { const said = this._pullErrors || (this._pullErrors = new Map()); this._sayCode(rec.id, e); if (said.get(rec.id) !== e.message) { said.set(rec.id, e.message); this._notify(); } }
      // B-fcc7 (its reads 2–3): a mount refused because its folder is NOT EMPTY (rclone's «directory is not empty», fusermount's
      // «mountpoint is not empty») — a file a writer left in the bare folder while the machine was away: the row says why (that
      // failure's own evidence); the folder is probed again (shadowedBy shows a non-empty one, so its files can be moved out)
      if (e && /(directory|mountpoint) is not empty/i.test(String(e.message || '')) && this._state.mounts.some((m) => m.id === rec.id)) {
        const said = this._pullErrors || (this._pullErrors = new Map()), words = MW.wordsFor('mount_not_empty');
        (this._pullErrorCodes = this._pullErrorCodes || new Map()).set(rec.id, { words, code: 'mount_not_empty', params: {} });   // 主开发's small 5: worded on the page
        if (said.get(rec.id) !== words) { said.set(rec.id, words); this._notify(); }
      }
      // row B-0577: that machine's Hub automation list did not let the hub mount it with nobody pressing: the row says so and what a person can do (its Remount is that person's act)
      if (refusedByName(e) && this._state.mounts.some((m) => m.id === rec.id)) { const words = MW.wordsFor('mount_not_let'), said = this._pullErrors || (this._pullErrors = new Map()); this._sayCode(rec.id, { code: 'mount_not_let', message: words }); if (said.get(rec.id) !== words) { said.set(rec.id, words); this._notify(); } }
      failed = e || true;
      (this._pullFailedAt = this._pullFailedAt || new Map()).set(rec.id, Date.now() + 5 * 60000);   // r6/r7 (reads 5 #4, 6 #4): a failed try on any road — the RANK's own mark (the sweep's backoff stays the sweep's)
      throw e;
    } finally {
      this._mounting.delete(rec.id);
      // B-fcc7: a failed mount released its folder (deviceFolderMount's failure path) — probed now, the mounting mark gone
      // first (read 4: inside the catch the mark still stood and the probe skipped itself)
      if (failed && this._state.mounts.some((m) => m.id === rec.id)) Promise.resolve(failed.released).catch(() => { }).then(() => this._probeBare(rec)).catch(() => { });   // once the failure's own lazy unmount ended
    }
  }

  /** Manual remount (the pull row's ↻ — e.g. after a failed heal). */
  async remount(id, { now = false, by = null } = {}) {
    this._refuseIfUnread('mounting again');   // remainder of B-f276: a held machine-mounts.json takes no change
    const rec = this._state.mounts.find((m) => m.id === id);
    if (!rec) throw MW.refusal('unknown_mount');
    if (!this._online(rec.hostId)) throw this.hosts.held?.() ? Object.assign(new Error(`mounting again: ${this.hosts.unreadWords()}`), { code: 'hosts-unread', status: 503 }) : MW.refusal(this._hostListed(rec.hostId) ? 'machine_offline_start' : 'machine_not_listed');   // r3813: a machine not listed is never told «start its daemon»   // the B-f276 remainder (H21): held, not offline — beside B-af94's coded refusal (the move onto 921c0de17)
    if (rec.dir === 'push') {
      // B-1754's cure round (r5954 (e), its gate's finding): the real road to two rows is two presses at once — both undos found
      // the record before either removed it. A re-mount of a row already being re-mounted JOINS it: one undo, one mount, one pass
      const inFlight = this._remounting || (this._remounting = new Map());
      if (inFlight.has(id)) return inFlight.get(id);
      if (this._ends && this._ends.has(id)) throw MW.refusal('unmount_running');   // 主开发 r18809 B: nothing is mounted again under its own Unmount
      // 主开发 r12696 M-R (1) / (2): THE DEADLINE UNIT's LAW ON THIS CALLER — a push of that machine and folder in flight refuses the re-mount
      // BEFORE anything is undone (push_running: the row, its pass and the machine's mount as they are); and the re-mount IS one act of
      // that key: it holds the key from before its undo until its push settles (the push's own hold takes it over), so no press slips between
      const folderAbs = path.resolve(String(rec.folder || os.homedir()).replace(/^~(?=$|\/)/, os.homedir())), rkey = MachineMounts.actKey('push', rec.hostId, folderAbs);
      if (this._actKindOf(rkey) === 'remount') throw MW.refusal('push_remount_running');   // r12770 (e): another row's re-mount of that folder
      if (this._actRunning(rkey)) throw MW.refusal('push_running');   // the push's own key, asked by the re-mount (its name apart from the push's own check)
      { const on = this._againOn || (this._againOn = new Map()); if (rec.place) on.set(rkey, id); else on.delete(rkey); }   // 主开发 r18809 B: which mount that act mounts again (_againOf)
      const p = (async () => {
      // a push mount manually umounted ON the machine (or torn by a reboot):
      // the raw token is unrecoverable (hashed at rest), so re-creating with
      // the SAME params is the remount — old record/token dropped first
      const { hostId, folder, mode, mountpoint } = rec;
      // B-1754 follow (r5828 (1); its read's M2): every refusal the new mount says before it touches anything (the machine's kind,
      // Windows' road) is asked BEFORE anything is undone — the row, its pass and whatever is on the machine stay as they are, the
      // refusal's words on the row; one that only comes after the undo says so (push_remount_lost), never «nothing was changed»
      const said = (e) => { if (this._state.mounts.some((x) => x.id === id) && MW.known(e && e.code) && e.code !== 'unknown_mount') { this._said().set(id, { code: e.code, params: e.params || {} }); this._notify(); } return e; };   // only a row still there, only words the table has
      { const pre = await this._remountRefusal(rec, by); if (pre) throw said(pre); }
      this._said().delete(id);
      if (rec.place) { const w = this._revokeHeldWords(rec); if (w) throw Object.assign(new Error(`mounting again: ${w}`), { code: 'tokens_unread', status: 503 }); }   // no fresh pass could be made: asked before its old mount is taken down
      if (rec.place) {   // 主开发 r18809 B: nothing is undone — the record, its address and its place stay, and what waits there is taken up
        try { return await this._pushAct(hostId, { folder, mode, mountpoint, now, by, again: rec, publicUrlFallback: rec.tunnelPort ? null : String(rec.davUrl).replace(/\/dav$/, '') }, rkey, folderAbs, 'remount'); }
        catch (e) {
          if (e && e.code === 'push_goes_on') throw MW.refusal('push_again_goes_on', { s: (e.params && e.params.s) || Math.round(MachineMounts.PRESS_DEADLINE_MS / 1000) });
          if (e && MW.known(e.code)) throw said(e);
          throw said(MW.refusal('push_again_failed', { detail: String((e && e.message) || e).slice(0, 240) }));
        }
      }
      let undo = null;
      try { undo = await this.unmount(id, { now, by }); } catch (e) { throw said(e); }   // r5954 (e): a REFUSED undo stops the re-mount — never two rows, two passes
      this._pushDown?.delete(id);
      try { const res = await this._pushAct(hostId, { folder, mode, mountpoint: rec.method === 'net-use' ? undefined : mountpoint, now, by }, rkey, folderAbs, 'remount'); return { ...res, ...(undo && undo.machineSide ? { undoSide: undo.machineSide, ...(undo.drive ? { undoDrive: undo.drive } : {}) } : {}) }; }   // B-dfaf: the old drive's fate is said
      catch (e) {
        // r12696 M-R (3): the push answered «it goes on» after the undo — said as THAT, never «stopped»: the old mount was removed, the new
        // one still runs (its row appears if it mounts; its failure is told by the late notice). Every other failure here names the loss
        // r12770 (d): both answers carry what the undo left on the machine (the old drive's fate), as the success answer does
        const left = undo && undo.machineSide ? { undoSide: undo.machineSide, ...(undo.drive ? { undoDrive: undo.drive } : {}) } : {};
        if (e && e.code === 'push_goes_on') throw MW.refusal('push_remount_goes_on', { s: (e.params && e.params.s) || Math.round(MachineMounts.PRESS_DEADLINE_MS / 1000), ...left });
        throw MW.refusal('push_remount_lost', { detail: String(MW.wordsFor(e && e.code, (e && e.params) || {}) || (e && e.message) || e).slice(0, 240), ...(e && MW.known(e.code) ? { detailCode: e.code, detailParams: e.params || {} } : {}), ...left }); }   // r5954 (d): EVERY failure after the undo names the loss
      })().finally(() => inFlight.delete(id));
      inFlight.set(id, p);
      this._actHold(rkey, p, 'remount');   // r12696 M-R (2): held from before the undo (the push's own hold takes it over when it starts)
      return p;
    }
    // r12696 M-R (4): THE PULL's re-mount, the same law — a pull of that machine and remote folder in flight refuses it BEFORE its row is
    // torn down (pull_running), and the re-mount holds that key until its mount settles
    const pkey = MachineMounts.actKey('pull', rec.hostId, String(rec.remotePath || '').replace(/(.)\/+$/, '$1'));
    if (this._actKindOf(pkey) === 'remount') throw MW.refusal('pull_remount_running');   // r12770 (e)
    if (this._actRunning(pkey)) throw MW.refusal('pull_running');
    if (this._ends && this._ends.has(id)) throw MW.refusal('unmount_running');
    const pp = (async () => {
      const live = this._live.get(id);
      if (live) await this._letDown(id, live);
      await this._upAsked(rec, by);
      this._notify();
      return { ...rec, live: this._live.has(id) };
    })();
    this._actHold(pkey, pp, 'remount');   // held until its mount settles (a pull of that folder meanwhile: pull_remount_running)
    return pp;
  }

  /** WHAT WAITS ON A MACHINE (主开发 r18809 B 8): asked before an Unmount, before a mount made without a place is mounted again, and before a paired machine is
   *  removed (`id`: a mount's, or a machine's: all its mounts together, and the folder that holds them all) → { files, sure, folder, up }. `sure` only where that machine said a number: one that does not answer, and a mount of
   *  that system's own, whose files the system keeps, are not known, and never «none». */
  async notUploaded(id, { by = null } = {}) {
    const one = this._state.mounts.find((m) => m.id === id), of = one ? [one] : this._state.mounts.filter((m) => m.hostId === id), all = { files: 0, sure: true, folder: null, up: true };
    if (!one && !of.length && !this._hostListed(id)) throw MW.refusal('unknown_mount');
    const written = of.filter((r) => r.dir !== 'pull' && r.mode === 'rw'), ours = written.filter((r) => /^rclone-/.test(String(r.method)) && this._online(r.hostId)), old = ours.find((r) => !r.place);   // nothing is written through the others
    all.sure = ours.length === written.length;
    // all of them together, each under the one bound; the machine's one shared folder is counted once
    for (const [r, a] of await Promise.all(ours.filter((x) => x.place || x === old).map(async (x) => [x, await this._askWaits(x, by)]))) {
      if (a.files && (!r.place || this._pushDown?.has(r.id))) all.up = false;   // up: every mount that holds some stands, and all that waits there is its own (with no place the one folder may hold what an older mount left), so its own program uploads them
      all.files += a.files; all.sure = all.sure && a.sure; if (a.files) all.folder = all.folder ? PP.above(all.folder, a.folder) : a.folder;
    }
    return all;
  }
  async _askWaits(rec, by, ...old) {
    let t, no = false; const asked = Date.now(), late = new Promise((r) => { t = setTimeout(() => r(null), ASK_WAIT_MS); t.unref?.(); });
    const r = await Promise.race([this._run(rec.hostId, 'sh', rec.place ? ['-c', PP.ASK, 'sh', rec.place] : ['-c', PP.OLD, 'sh', ...(old.length ? old : ['all'])], { by }).catch((e) => { no = refusedByName(e); return null; }), late]).finally(() => clearTimeout(t));
    const a = PP.read(r); if (rec.place) this._hears(rec, { ...a, no }, asked); return { files: a.files, sure: a.sure, said: a.said, folder: rec.place ? `${PP.cacheOf(rec.place)}/vfs` : a.folder, places: a.places, at: a.at };
  }
  /** Files on a machine that no mount uploads any more: those that mounts made before the place left (whose they were cannot be told), and those in the places of mounts that
   *  ended. Counted and named on that machine's first row, never moved */
  async _lookLeft(hostId) {
    const all = this._leftOn || (this._leftOn = new Map()), was = all.get(hostId), of = this._state.mounts.filter((m) => m.dir === 'push' && m.hostId === hostId && m.method !== 'net-use');
    if (!of.length || (was && Date.now() - was.at < LEFT_EVERY_MS)) return;
    all.set(hostId, { ...(was || { files: 0, places: 0 }), at: Date.now() });
    const a = await this._askWaits({ hostId }, null, String(LEFT_AGE_MIN), ...this._state.mounts.filter((m) => m.place).map((m) => m.id)); if (!a.said) return;   // every place of this hub: two machines may share one home
    if (!a.sure) { a.files = (was && was.files) || 0; a.folder = was && was.folder; }   // a record there that nobody can read: what was known stays said, and the places are counted by themselves
    all.set(hostId, { at: Date.now(), files: a.files, folder: a.folder, places: a.places, placesAt: a.at });
    if (a.files !== ((was && was.files) || 0) || a.places !== ((was && was.places) || 0)) this._notify();
  }
  /** …as that row says them, or null. `up`: a mount made without a place is up there, and what waits for it is among them: its own program uploads that */
  _leftOf(m) {
    const l = this._leftOn && this._leftOn.get(m.hostId); if (!l || (!l.files && !l.places)) return null;
    const of = this._state.mounts.filter((x) => x.dir === 'push' && x.hostId === m.hostId && x.method !== 'net-use'); if (of[0] !== m) return null;
    const up = !!l.files && of.some((x) => !x.place && x.mode === 'rw' && /^rclone-/.test(String(x.method)) && !this._pushDown?.has(x.id));
    return { files: l.files, folder: l.folder, ...(up ? { up } : {}), ...(l.places ? { places: l.places, placesAt: l.placesAt } : {}) };
  }

  /** WHAT WAITED ON A MACHINE COMES IN (主开发 r19005 / r19008 / r19047, lane bl-storage): asked by the WebDAV door for each request with a push mount's pass that brings, moves or reads a file
   *  (src/webdav.js keepHere) → null for any other pass. `since`: the last moment at which NOTHING waited in the place (the word, below). Whatever comes in now was saved there after
   *  that moment; a file changed HERE after it may be news to the one that comes in: that one is kept beside it. It rests on no event: a
   *  link, a tunnel, a mount or this hub may go and come back as they like, meanwhile nobody gives that word and the moment stands. `own`: the one here is no news to that mount: it came in through
   *  it since then, or (`seen`) it read this very version whole, for as long as the word is fresh and that file does not wait: somebody there opened what was written here, and saves on top of it.
   *  A mount with no place, and a system's own (its files wait where the hub cannot look), stay as they were */
  _comesIn(tokenId, root = null) {
    const rec = this._state.mounts.find((m) => m.dir === 'push' && m.tokenId === tokenId); if (!rec || !asksPlace(rec)) return null;
    const u = this._upsOf(rec); if (root) u.root = root;   // where that pass leads by its real path: the names of every file here begin with it, and the folder in the record may be a link
    const { came } = u, word = this._word(rec, u), waited = (file) => this._heldSince(rec, file);
    return { since: (file) => waited(file) ?? word.at, kept: () => this._keptHere(rec), landed: (file, ctimeMs) => { note(came, file, ctimeMs); if (u.mute && waited(file) !== undefined) this._holds(rec, rec.held.filter(([n]) => this._full(rec, n) !== file)); },   // (nobody will say that it waits no more)
      own: (file) => { const c = came.get(file); return c && c.seen ? (word.fresh && waited(file) === undefined ? c.seen : undefined) : c; },
      seen: (file, ctimeMs) => { const c = came.get(file); if (c !== ctimeMs && !(c && c.from)) note(came, file, { seen: ctimeMs, at: ctimeMs }); },
      moved: (file, from, ctimeMs) => { note(came, file, { from, at: ctimeMs }); }, from: (file) => (came.get(file) || {}).from,   // one that was changed here and renamed from there: no own of this mount's, and what it was called
      /** a folder got a new name from there: what is known of the files in it goes with it */
      carries: (from, to) => { const its = (p) => (p.startsWith(from + path.sep) ? to + p.slice(from.length) : p); for (const [file, c] of [...came]) if (its(file) !== file) { came.delete(file); note(came, its(file), c && c.from ? { ...c, from: its(c.from) } : c); }
        if (rec.held) this._holds(rec, rec.held.map(([n, at]) => { const p = this._full(rec, n), q = p === from ? to : its(p); return q === p ? [n, at] : [path.relative(this._full(rec, ''), q), at]; })); },
      /** an upload began: since when they come one behind the other (a queue there leaves a moment between two), and when one last failed */
      began: (res) => { if (!this._busy(u)) u.busy = Date.now(); u.on++; res.once('close', () => { u.on--; u.last = Date.now(); if (!res.writableFinished || res.statusCode >= 300) u.bad = Date.now(); }); } };
  }
  _upsOf(rec) { let u = this._ups.get(rec.id); if (!u) this._ups.set(rec.id, (u = { came: new Map(), root: null, on: 0, busy: 0, last: 0, bad: 0, saved: 0, mute: false, some: false })); return u; }
  _busy(u) { return u.on > 0 || Date.now() - u.last < MachineMounts.QUEUE_MS; }
  _full(rec, name) { return path.join((this._ups.get(rec.id) || {}).root || String(rec.folder), name); }
  _holds(rec, held) { if (held.length) rec.held = held; else delete rec.held; }
  /** THE WORD: until when nothing that was saved on that machine still waited → { at, fresh }. That machine says it (`_hears`). WHERE ITS LIST LETS THE HUB ASK NOTHING (`mute`: what every instance in a
   *  cluster begins with; 主开发 r19047) the hub goes by what it sees itself: the program there tries a failed upload again within five minutes (vfs/writeback at v1.76.1), several files at a time. So where
   *  this mount's tunnel stood for ten minutes without a break, none was refused or cut off in them, and no queue of them was under way at their end, nothing that was saved before them waits. Asked at a request of
   *  that very mount, for its program must live: a dead one tries nothing, and its silence says nothing */
  _word(rec, u) {
    const now = Date.now(), said = Number(rec.upAt) || rec.mountedAt, up = rec.tunnelPort ? this._pushTunnelOwned.get?.(rec.id) : 0;
    if (u.mute) {
      const from = (this._busy(u) ? u.busy : now) - MachineMounts.QUIET_MS, calm = !!up && up <= from && u.bad <= from;
      if (calm && from - said > MachineMounts.QUIET_MS / 60) this._wordIs(rec, u, from, (rec.held || []).map(([n]) => n));   // (one that a person's press found waiting keeps its moment until it comes in)
      if (calm) return { at: Math.max(from, said > now ? 0 : said), fresh: true };
    }
    return { at: said > now ? 0 : said, fresh: !u.mute && !u.some && now >= said && now - said < MachineMounts.FRESH_MS && up !== undefined && up <= said };   // (a clock that was set back since: that moment says nothing any more; a tunnel that broke since: nor does it speak of now)
  }
  /** …that machine's own, whoever asked: the hub's round, a link that came back, a person's press. `at`: the moment before it was asked. Where files wait and each is named, the word is good for all the others,
   *  and these keep the one they had: a program there that holds a log open must not make every other file one that waits */
  _hears(rec, a, at) {
    const { id } = rec; if (!asksPlace(rec) || !this._stillMounted(id)) return; const u = this._upsOf(rec);
    if (a.no) u.mute = true; else if (a.sure) u.mute = false;
    if (a.sure || a.said) u.some = !a.sure || !!a.files && !a.names;   // some: files wait, or may, and nobody knows which
    if (a.sure && !u.some) this._wordIs(rec, u, at, a.names || []);
  }
  _wordIs(rec, u, at, names = []) {
    const was = Number(rec.upAt) || rec.mountedAt, full = (n) => this._full(rec, n), held = names.map((n) => [n, this._heldSince(rec, full(n)) ?? was]), waits = new Set(names.map(full));
    rec.upAt = at; this._holds(rec, held);
    for (const [file, c] of u.came) if ((c.at || c) <= at && !waits.has(file) && !c.from) u.came.delete(file);   // (one that was changed here and lies under another name now stays that)
    if (at - u.saved >= UP_SAVED_MS) { u.saved = at; this._save({ why: 'the time at which nothing waited on a machine' }); }
  }
  /** a file that waits there, by that machine's last word → since when, else undefined */
  _heldSince(rec, file) { const h = rec.held && rec.held.find(([n]) => this._full(rec, n) === file); return h ? h[1] : undefined; }
  /** that word asked by the hub itself, one question a mount at a time */
  _nothingWaits(rec) { const u = this._upsOf(rec); return u.asks || (u.asks = this._askWaits(rec, null).finally(() => { u.asks = null; })); }
  /** …one was kept: counted on the row, and told once for all that come in together */
  _keptHere(rec) {
    const fresh = rec.kept && Date.now() - rec.kept.at < KEPT_SAID_MS; rec.kept = { n: (fresh ? rec.kept.n : 0) + 1, at: Date.now() }; this._save({ why: 'files kept here beside those that came in' });
    if (this._keptTell) return;
    this._keptTell = setTimeout(() => {
      this._keptTell = null; this._notify(); const code = 'push_kept_here'; let told = false;
      for (const m of this._state.mounts) if (m.kept && m.kept.told !== m.kept.n) {
        m.kept.told = m.kept.n; told = true; const params = { n: m.kept.n, folder: m.folder };
        try { this.broadcast({ type: 'server-notice', key: `machine-mount-kept:${m.id}:${m.kept.at}`, level: 1, text: MW.wordsFor(code, params), i18n: { key: MW.WORDS[code], params: { n: m.kept.n, folder: { quote: m.folder } } } }); } catch { }
      }
      if (told) this._save({ why: 'files kept here were told' });   // a new start of this hub does not tell them once more
    }, MachineMounts.KEPT_TOLD_MS); this._keptTell.unref?.();
  }

  // ═══ shared lifecycle ═══

  /** 主开发 r18809 B: the act that mounts this record again in its place, for as long as it runs (past its press's deadline too), or null */
  _againOf(rec) {
    const key = rec && rec.place ? MachineMounts.actKey('push', rec.hostId, path.resolve(String(rec.folder))) : null;
    return key && this._againOn && this._againOn.get(key) === rec.id && this._actKindOf(key) === 'remount' ? this._pressActs.get(key) : null;
  }
  /** …which ends BEFORE an Unmount of the same mount begins (asked so, it undoes at its record what it made there): two scripts never work in one place. One that does not
   *  end in a minute is said, and nothing is unmounted */
  async _againEnds(id) {
    const on = () => this._againOf(this._state.mounts.find((m) => m.id === id)), asked = this._endAsked || (this._endAsked = new Set()); let t, late = false;
    if (!on()) return;
    const bound = new Promise((r) => { t = setTimeout(() => { late = true; r(); }, MachineMounts.AGAIN_WAIT_MS); t.unref?.(); });
    asked.add(id);
    try { while (!late && on()) await Promise.race([on().catch(() => { }), bound]); } finally { clearTimeout(t); asked.delete(id); }
    if (on()) throw MW.refusal('push_again_running');
  }

  /** One end of a mount at a time: a second press joins the first, and a machine's removal waits for it */
  async unmount(id, opts = {}) {
    const ends = this._ends || (this._ends = new Map());
    if (ends.has(id)) { if (!opts.leaving) return ends.get(id); await ends.get(id).catch(() => { }); }
    const p = this._unmountInner(id, opts).finally(() => { if (ends.get(id) === p) ends.delete(id); }); ends.set(id, p);
    return p;
  }
  async _unmountInner(id, { now = false, by = null, leaving = false } = {}) {
    this._refuseIfUnread('removing a mount');   // remainder of B-f276: a held machine-mounts.json takes no change
    if (!leaving) await this._againEnds(id);   // 主开发 r18809 B
    const rec = this._state.mounts.find((m) => m.id === id);
    if (!rec) throw MW.refusal('unknown_mount');
    let side = null;   // r3813: a push mount's own machine side NOT reached — 'not-listed' (its machine is not in the list) or 'not-reached' (it did not answer)
    // the B-f276 remainder's cure (主开发 23:20Z, its audit H5): a PUSH mount's unmount runs ON its machine — while hosts.json is HELD
    // that machine cannot be reached, and the remote unmount was swallowed while the token was revoked and the record dropped (a dead
    // mount left on the machine, nothing said): refused by name, nothing changed
    if (rec.dir !== 'pull' && this.hosts.held?.()) throw Object.assign(new Error(`removing a mount on a machine: ${this.hosts.unreadWords()}`), { code: 'hosts-unread', status: 503 });
    // B-f276 family unit 1 (round wom600meg's MUST): a push mount's removal REVOKES its token — while mount-tokens.json is HELD that
    // revoke cannot be made (it refuses by name), and the release's swallow would drop the record while the token opens the folder
    // again at the lift: refused by name BEFORE anything moves (the record and the token both kept)
    { const w = this._revokeHeldWords(rec); if (w) throw Object.assign(new Error(`removing a mount on a machine: ${w}`), { code: 'tokens_unread', status: 503 }); }
    if (rec.dir === 'pull') {
      const live = this._live.get(id);
      if (live) await this._letDown(id, live);
      this._pullErrors?.delete(id);   // cure 2: its words go with its record
      this._pullErrorCodes?.delete(id);   // B-af94: and their code
      this._bare?.delete(id);
      this._held.delete(id);
      this._proofKept?.delete(id); this._proofNever?.delete(id);   // B-02f6 remainder (r1214): «never again» ends with the record
    } else {
      side = await this._unmountPush(rec, by, { leaving });
      this._pushTunnelOwned.delete(id);
      this._pushRetryAt.delete(id);
      this._pushDown?.delete(id); this._ups?.delete(id);
    }
    { const i = this._state.mounts.findIndex((m) => m.id === id); if (i >= 0) this._state.mounts.splice(i, 1); }   // where it stands NOW: another mount may have ended while that machine was asked
    if (rec.dir === 'push' && !rec.place) { const l = this._leftOn && this._leftOn.get(rec.hostId); if (l) l.at = 0; }   // 主开发 r18809 B: what it leaves there is looked for soon
    this._pushSaid?.delete(id);   // B-1754 follow: its row's own words go with it (its real path stays known: a chain of it still ending must see a record added again on that folder)
    let landed = true;   // (主开发 r12412 (c)) a landing that answered false is SAID (notOnDisk), never a silent «Unmounted»
    this._save({ now, why: 'a mount removed' }); if (now) landed = await this._landed({ press: true }); this._notify();   // B-574d S-mounts: awaited (the loop never held)
    if (rec.dir === 'pull') this._recheckPairs().catch(() => { });   // B-844b / B-6c4f: the record it held back may be free now
    // r3813: a push mount's machine side that could not be reached is SAID (its token is revoked, so the stale mount there opens nothing)
    const left = this._leaves && this._leaves.get(id); this._leaves?.delete(id);   // 主开发 r18809 B: files that stay on that machine, not uploaded
    const nod = { ...(landed === false ? { notOnDisk: true } : {}), ...(left ? { left } : {}) };   // the page's api() says the release's not-on-disk sentence for it (src/lib/utils.js sayNotOnDisk)
    if (side && /^drive-/.test(side) && MachineMounts.isDrive(rec.mountpoint)) return { ok: true, machineSide: side, drive: rec.mountpoint, ...nod };   // B-dfaf's cure round: the letter its words name
    return { ok: true, ...(side ? { machineSide: side } : {}), ...nod };
  }

  /** B-844b / B-6c4f: the record whose folder is `real` or nests with it (in either direction), but `exceptId` → { kind, other } | null.
   *  By the REAL paths (`_realMp`, resolved by a child); a path not resolved yet is compared as written. */
  _folderConflict(real, exceptId) {
    for (const m of this._state.mounts) {
      if (m.dir !== 'pull' || m.id === exceptId) continue;
      const ro = this._realMp.get(m.id) || path.resolve(m.mountpoint);
      if (ro === real) return { kind: 'same', other: m };
      if (ro !== '/' && real.startsWith(ro + '/')) return { kind: 'inside', other: m };
      if (real !== '/' && ro.startsWith(real + '/')) return { kind: 'over', other: m };
    }
    return null;
  }
  /** The refusal's words, named after the OTHER record (its machine, its folder, its mount point) and a code the client words. */
  _conflictWords({ kind, other }, { held = false } = {}) {
    let name = null; try { name = this.hosts.get(other.hostId).name || other.hostId; } catch (e) { name = e && e.code === 'hosts-unread' ? String(other.hostId || '') : null; }   // the machines list HELD: named by its id — never «a removed machine» (the restack's census)
    const params = { machine: name == null ? '' : String(name), removed: name == null, remotePath: String(other.remotePath || ''), mountpoint: String(other.mountpoint || ''), held };
    if (kind === 'same') return { code: 'mount_point_in_use', params, words: MW.wordsFor('mount_point_in_use', params) };   // B-af94: src/mount-error-words.js composes them (the page: the same in its language)
    params.kind = kind;
    return { code: 'mount_point_nested', params, words: MW.wordsFor('mount_point_nested', params) };
  }
  /** B-844b: every pull record's real path resolved (children, in parallel — never one wedged mount point after another) */
  async _resolveReals() {
    const kids = (this._realKids = this._realKids || new Set());   // r6 (read 5 #5): ONE child per record at a time — one stuck in the kernel is never doubled
    const kidHeld = (this._realKidHeld = this._realKidHeld || new Map()), kidTok = (this._realKidTok = this._realKidTok || new Map());
    for (const [id, h] of kidHeld) if (h.gone()) { kids.delete(id); kidHeld.delete(id); kidTok.delete(id); }   // B-323e: an end this hub could not hear, asked of /proc
    const todo = this._state.mounts.filter((m) => m.dir === 'pull' && !this._realMp.has(m.id) && !kids.has(m.id));
    todo.forEach((m) => kids.add(m.id));
    const reals = await Promise.all(todo.map((m) => { const tok = {}; kidTok.set(m.id, tok);
      return (this._realpath || realpathChild)(m.mountpoint, { onExit: () => { if (kidTok.get(m.id) !== tok) return; kidTok.delete(m.id); kidHeld.delete(m.id); kids.delete(m.id); }, onHeld: (h) => { if (kidTok.get(m.id) === tok) kidHeld.set(m.id, h); } }); }));
    const learned = [];
    todo.forEach((m, i) => { if (reals[i]) { this._realMp.set(m.id, reals[i]); learned.push(m.id); } });   // r5: a child that did not answer is asked again at the next check
    // r8 (read 7 #3): a path learned on ANY road — its «could not be checked» words go here (a pair it forms is the callers' re-check)
    for (const id of learned) { const said = this._pullErrorCodes && this._pullErrorCodes.get(id); if (said && said.code === 'mount_point_unchecked' && this._pullErrors && this._pullErrors.get(id) === said.words) { this._pullErrors.delete(id); this._notify(); } }
    return learned;
  }
  /** B-844b (its read): a record OTHER than `rec` that is live or being mounted on `rec`'s folder, or one nested with it → { kind, other } | null */
  _liveConflict(rec) {
    const real = this._markKey(rec);
    const byId = new Map(this._state.mounts.filter((m) => m.dir === 'pull').map((m) => [m.id, m]));
    for (const id of new Set([...this._live.keys(), ...this._mounting])) {   // read 2: a REMOVED record still mounting holds its folder too
      if (id === rec.id) continue;
      const m = byId.get(id) || { id, dir: 'pull', hostId: null, remotePath: '', mountpoint: (this._live.get(id) || {}).mountpoint || '' };
      if (!byId.has(id) && !this._realMp.has(id) && !m.mountpoint) continue;
      const ro = this._realMp.get(id) || path.resolve(String(m.mountpoint || '/'));
      const removed = !byId.has(id);   // B-844b r4: a record no longer on file (its chain still lets go)
      if (ro === real) return { kind: 'same', other: m, removed };
      if (ro !== '/' && real.startsWith(ro + '/')) return { kind: 'inside', other: m, removed };
      if (real !== '/' && ro.startsWith(real + '/')) return { kind: 'over', other: m, removed };
    }
    return null;
  }
  /** B-844b r4: wait (bounded, LET_GO_MS) until a removed record's chain has let its folder go — no longer being mounted, no live entry */
  _letGo(id, ms = this._letGoMs != null ? this._letGoMs : LET_GO_MS) {
    return new Promise((resolve) => {
      const t0 = Date.now();
      const tick = () => { if (!(this._mounting.has(id) || this._live.has(id)) || Date.now() - t0 >= ms) return resolve(); setTimeout(tick, 100); };   // bounded (LET_GO_MS): a ref'd timer — the wait is part of a heal someone awaits
      tick();
    });
  }
  /** A live pull is let go, for good or to be mounted anew: its unmount goes first, so its folder is bare from the start, while the record counts as live until the teardown ended, maybe half a minute later (no sweep mounts it
   *  in between). Who writes a TASK.md there, or asks for one, is told meanwhile that it is not mounted (leavingAt, pullShadowOf's writer: 主开发 r18456) */
  async _letDown(id, live) { const off = (this._leaving ||= new Map()); off.set(id, live); try { await live.teardown(); } catch { } if (this._live.get(id) === live) this._live.delete(id); if (off.get(id) === live) off.delete(id); }   // (by the mount and not by its record: one made anew meanwhile stands)
  /** the pull that is being let go and whose folder holds p, as shadowedBy says one that is not mounted, or null */
  leavingAt(p) {
    const m = this._leaving && this._leaving.size && p.startsWith('/') ? this._state.mounts.find((x) => x.dir === 'pull' && this._leaving.has(x.id) && this._leaving.get(x.id) === this._live.get(x.id) && this._pullFolders(x).some((f) => f !== '/' && (p === f || p.startsWith(`${f}/`)))) : null;
    return m ? { id: m.id, hostId: m.hostId, machine: String(m.hostId || ''), name: String(m.hostId || ''), mountpoint: m.mountpoint, offline: false } : null;
  }
  _conflictError(c) { const w = this._conflictWords(c); return Object.assign(new Error(w.words), { code: w.code, params: w.params }); }
  /** B-844b: does a record OTHER than `rec` now hold `rec`'s folder (live or being mounted)? — then `rec`'s chain never releases it */
  _otherHolds(rec) {
    const real = this._realMp.get(rec.id) || path.resolve(rec.mountpoint);
    const nests = (ro) => ro === real || (ro !== '/' && real.startsWith(ro + '/')) || (real !== '/' && ro.startsWith(real + '/'));   // read 2: nested too
    return this._state.mounts.some((m) => m.dir === 'pull' && m.id !== rec.id && (this._live.has(m.id) || this._mounting.has(m.id)) && nests(this._realMp.get(m.id) || path.resolve(m.mountpoint)));
  }
  /** B-844b (its read): may the boot release this record's folder? A free record, yes; a HELD one only while its holder is neither
   *  live nor being mounted (then the folder holds only the last hub's leftover — a dead FUSE entry of either). */
  _releasableHeld(m) {
    const h = this._held.get(m.id);
    return !h || !(this._live.has(h.otherId) || this._mounting.has(h.otherId));
  }
  /** The boot mark's key: the folder's REAL path (B-844b), as written until it is resolved */
  _markKey(rec) { return this._realMp.get(rec.id) || path.resolve(String(rec.mountpoint || '')); }
  /** B-844b / B-6c4f: EXISTING records on one folder (or nested): ONE of each pair is HELD — never mounted, never released (its
   *  release would end the other's mount) — its row says why, by the other's name: «… remove one of the two rows»; a removal frees
   *  it. The HOLDER is ranked (reads 2–5): live, then being mounted; then INSIDE the grace after a start (PAIR_GRACE_MS) the one live
   *  LAST (`lastLiveAt`), the current holder, the elder — the link decides nothing there; AFTER it the one that CAN MOUNT NOW (a dial
   *  link up, an ssh machine — no link to read — either way with no failed try pending), the current holder, the one live last,
   *  the elder; a record whose machine was removed never holds (the orphan an edited ssh machine leaves behind never blocks its new row). Real paths first (children, in parallel). Said once in the journal per pair. */
  async _recheckPairs() {
    // the B-f276 remainder meets line 244 (the stores chain's restack, its census): while the MACHINES LIST is held (hosts.json unread)
    // every record would read «gone» (its machine removed) and every pair hold would be dropped — the pairs are judged once the list
    // reads (keyed: one wait); the current holds stand meanwhile. Another meaning than a PAIR-held record (`_held`)
    if (this.hosts && typeof this.hosts.held === 'function' && this.hosts.held()) {
      if (typeof this.hosts.whenRead === 'function') this.hosts.whenRead(() => { this._recheckPairs().catch(() => { }); }, 'the pull mounts\' pair check', 'mounts:pairs');
      return this._held;
    }
    await this._resolveReals();
    const pulls = this._state.mounts.filter((m) => m.dir === 'pull');
    const gone = (m) => { try { this.hosts.get(m.hostId); return false; } catch { return true; } };
    // r5 (read 4 #2): CAN IT MOUNT NOW — a dial machine whose link is up; an ssh machine (no link to read: «online» is always true)
    // unless its last try failed (a retry still pending) — a held ssh record takes over from a holder that is down
    const failedTry = (m) => (this._pullFailedAt && this._pullFailedAt.get(m.id)) > Date.now();   // r6/r7: set by a failed try on any road (its own map)
    const dialUp = (m) => { try { const h = this.hosts.get(m.hostId); return this._realMp.has(m.id) && (h.transport === 'dial' ? !!this.hosts.dialOnline?.(h.deviceId) : true) && !failedTry(m); } catch { return false; } };   // r7 (read 6 #1): a record whose real path is unknown cannot mount now
    const rank = (m) => (this._live.has(m.id) ? 0 : this._mounting.has(m.id) ? 1 : gone(m) ? 4 : 2);
    // r4 (read 3 #1): inside the grace after a start the record live LAST keeps its folder whichever machine redials first; after it,
    // a record whose dial link is UP takes the folder over from a holder whose link is down (a dead holder never empties it for good)
    const settled = Date.now() - (this._startedAt || 0) >= (this._pairGraceMs != null ? this._pairGraceMs : PAIR_GRACE_MS);
    const last = (m) => Number(m.lastLiveAt) || 0, up = (m) => (dialUp(m) ? 1 : 0);
    // r5 (read 4 #1): INSIDE the grace the link decides NOTHING (records from before have no lastLiveAt — a tie there went to the
    // machine that redialled first): the one live last, then the elder; AFTER it, the one that can mount now first
    // r6 (read 5 #3): then the CURRENT holder stays while neither can mount (each failed try's mark lasts 5 min, so two dead machines
    // may still trade the folder at that pace — each change said once in the journal)
    const cur = (m) => (this._held.has(m.id) ? 0 : 1);
    const order = [...pulls].sort((a, b) => rank(a) - rank(b) || (settled ? (up(b) - up(a)) || (cur(b) - cur(a)) || (last(b) - last(a)) : (last(b) - last(a)) || (cur(b) - cur(a))) || (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0) || String(a.id).localeCompare(String(b.id)));
    const next = new Map();
    for (let i = 0; i < order.length; i++) {
      const m = order[i]; if (rank(m) <= 1) continue;   // a live record (or one being mounted) holds its folder by being so
      const real = this._realMp.get(m.id) || path.resolve(m.mountpoint);
      for (let j = 0; j < i; j++) {
        const o = order[j];
        if (next.has(o.id) || rank(o) === 4) continue;   // one already held — or a removed machine's — holds nothing
        const ro = this._realMp.get(o.id) || path.resolve(o.mountpoint);
        const kind = ro === real ? 'same' : (ro !== '/' && real.startsWith(ro + '/')) ? 'inside' : (real !== '/' && ro.startsWith(real + '/')) ? 'over' : null;
        if (kind) { next.set(m.id, { kind, otherId: o.id, ...this._conflictWords({ kind, other: o }, { held: true }) }); break; }
      }
    }
    let changed = false;
    for (const [id, h] of next) {
      const was = this._held.get(id);
      if (!was || was.words !== h.words) { changed = true; this.log(`pull mount ${id}: held — ${h.code}, by pull mount ${h.otherId}`); }
      (this._pullErrors = this._pullErrors || new Map()).set(id, h.words);
      (this._pullErrorCodes = this._pullErrorCodes || new Map()).set(id, { words: h.words, code: h.code, params: h.params });
    }
    for (const id of [...this._held.keys()]) if (!next.has(id)) { changed = true; if (this._pullErrors && this._pullErrors.get(id) === this._held.get(id).words) this._pullErrors.delete(id); this._pullRetryAt?.delete(id); }   // freed: the next sweep tries it (no 5-min wait)
    this._held = next;
    if (changed) this._notify();
    return next;
  }

  /** A machine (re)linked — dial-in, or its daemon re-exec'd. Heal pulls
   *  (stale chain teardown first: a re-dial means the daemon RE-EXECED, so
   *  its serve-folder DIED and the live rclone points at a dead port — real
   *  Mac report) and re-own push tunnel ports (the fresh daemon has no
   *  listeners; the machine-side rclone still points at the recorded port).
   *  Fire-and-forget. */
  onMachineLinked(hostId, only = null) {   // `only`: the record ids to heal (the legacy lift's), else every record of the machine
    if (!hostId) return;
    // B-844b r4 (read 3 #1b): a link is a re-rank — a held record of this machine may take its folder over from a holder that is down
    if (this._held.size) { this._recheckPairs().catch(() => { }).then(() => this._healLinked(hostId, only)); return; }
    this._healLinked(hostId, only);
  }
  _healLinked(hostId, only = null) {
    for (const rec of this._state.mounts.filter((m) => m.hostId === hostId && (!only || only.has(m.id)))) {
      if (rec.dir === 'push' && rec.tunnelPort) this._pushTunnelOwned.delete(rec.id);   // B-dfaf's follow (its fresh read's S2): a link that replaced a seat sent no «disconnected» — the mark is set again only by this heal's own re-own
      if (rec.dir === 'pull') {
        if (this._held.has(rec.id)) continue;   // B-844b (read 2): a held record is not healed (said once, by its row)
        const stale = this._live.get(rec.id);
        const heal = async () => {
          if (stale) await this._letDown(rec.id, stale);
          await this._up(rec);
        };
        heal().then(() => this._notify())
          .catch((e) => this.log(`pull mount ${rec.id}: its heal failed — ${(e && (e.code || e.name)) || 'error'}`));
      } else if (rec.tunnelPort && !this._againOf(rec)) {   // 主开发 r18809 B: one that is being mounted again has its tunnel from that act
        const lp = this.localPort();
        if (!lp) continue;
        const net = require('net');
        this.hosts.deviceBounded(hostId, 8000)
          .then((dm) => this._doorOf(rec).then((door) => (this._stillMounted(rec.id)   // r1382 (1): removed while its door opened ⇒ no forward toward a closed door
            ? dm.reverseForward({ port: rec.tunnelPort, connectLocal: () => net.connect(door.port, '127.0.0.1') }).then(() => true)   // B-7f0b: re-pointed at its own door
            : false)))
          .then((owned) => { if (!owned) return; this._pushTunnelOwned.add(rec.id); this._pushRetryAt.delete(rec.id); })
          .then(() => asksPlace(rec) && this._askWaits(rec, null).catch(() => { }))   // …and asked at once whether anything waits there (主开发 r19008)
          .catch((e) => {
            // clear ownership + backoff so the health sweep retries promptly —
            // a single failed re-own must not strand the tunnel (review finding)
            this._pushTunnelOwned.delete(rec.id);
            this._pushRetryAt.delete(rec.id);
            this.log(`push tunnel re-own failed (:${rec.tunnelPort}) on ${rec.hostId}: ${(e && (e.code || e.name)) || 'error'}`);
          });
      }
    }
  }

  /** B-fcc7 (the remainder — a reader in the file window met an EMPTY FOLDER where an offline machine's files belong): the
   *  pull record whose mount point holds p while its folder is NOT mounted (released: the machine offline or its rclone
   *  gone; being mounted again; waiting for its heal). The mount point is then a bare local folder: an empty one that
   *  reads as «the files are gone», and a write there is stranded under the next mount. A walk of the records — no fs,
   *  nothing waits. Shadowed ONLY when its bare folder was probed EMPTY (`_probeBare`: a child `ls -A`, at each release and
   *  in the sweep — the reads' findings): a folder holding files of its own (a person's own folder picked as a mount point,
   *  a file a writer left there while the machine was away) shows them, so nothing is hidden and they can be moved out; a
   *  folder not probed yet is shown as before. Never shadowed either: a path under ANY live pull's folder (two records on
   *  one folder, a nested one — what shows there is a machine's own); a removed machine's record (no words would be true).
   *  The innermost record answers. `writer`: the question of a request that ADDS to the folder (a write, a copy's or a move's
   *  destination, the TASK.md writer) — ANY folder not live, whatever its probe (read 4: «unknown» must not mean «write»). → { id, hostId, machine, name (= machine: the shape the TASK.md writer reads), mountpoint, offline, hostsHeld?, hostsHeldWords?, pairHeld?, held? ({ code, params, words }: B-02f6, a WRITER under a pair-held folder) } | null — `hostsHeld`: the MACHINES LIST is held (its words ride out; never «offline»; not a pair-held record) */
  /** B-2ca0 follow-up (主开发 19:42Z): a pull record's folder AS WRITTEN and by its REAL path (`_realMp`, a child's realpath) — the
   *  path a door asks with may be either (WebDAV's target comes from the real-pathed root: a record written through a link was
   *  never matched there, and a PUT landed in the bare folder under an unmounted pull) */
  _pullFolders(m) {
    const w = path.resolve(m.mountpoint), r = this._realMp.get(m.id);
    return r && r !== w ? [w, r] : [w];
  }
  shadowedBy(p, { writer = false } = {}) {
    const rp = typeof p === 'string' ? p : '';
    if (!rp.startsWith('/')) return null;
    let best = null;
    for (const m0 of this._state.mounts) {
      if (m0.dir !== 'pull' || typeof m0.mountpoint !== 'string' || !m0.mountpoint) continue;
      const mp = this._pullFolders(m0).find((x) => x !== '/' && (rp === x || rp.startsWith(x + '/')));   // a whole path segment (…/mac is not …/macbook)
      if (!mp) continue;
      if (this._live.has(m0.id)) return null;
      // B-02f6 remainder (2): a record HELD on ONE folder with its holder (by any spelling — a link, its real path) answers AS ITS
      // HOLDER: the row that holds the folder is the one its state and its name come from, never the row whose spelling the path used
      let m = m0;
      const tie = this._held.get(m0.id) || null;
      if (tie && tie.kind === 'same') { const o = this._state.mounts.find((x) => x.id === tie.otherId && x.dir === 'pull'); if (o) { if (this._live.has(o.id)) return null; let known = false; try { this.hosts.get(o.hostId); known = true; } catch (e) { known = !!(e && e.code === 'hosts-unread'); } if (known) m = o; } }   // the read's catch: a holder whose machine is gone (its records kept, the pair not checked again yet) never answers — the held row's own hold does
      // the B-f276 remainder meets B-fcc7: the MACHINES LIST held (hosts.json unread — `hostsHeld`, never «removed») — the record still
      // shadows its bare folder (named by its id), so a write there is refused by the hold's name. Another meaning, kept apart: a
      // PAIR-held record (`this._held`: two records on one folder — bl-machines-a) answers a WRITER only (B-02f6, below)
      let h = null; try { h = this.hosts.get(m.hostId); } catch (e) { h = e && e.code === 'hosts-unread' ? { id: m.hostId, name: m.hostId, hostsHeld: true } : null; }
      // B-02f6: a PAIR-held record (never mounted — its pair holds the place) answers a WRITER under its folder with its hold: the bare
      // folder there is THIS hub's disk, so a file written there never reached the machine and nothing said so. A READER lists the bare
      // folder; under the holder's live mount point the holder answers (null above); on one folder the holder answers (the tie, above)
      const pair = m === m0 ? this._held.get(m.id) || null : null;   // the tie's holder answers by its own state (its own hold, if any, is its own row's)
      if (!h || (pair && !writer) || (!pair && !writer && this._bare?.get(m.id) !== 'empty')) continue;   // a READER: probed empty only (a folder with files of its own shows them); a WRITER: any folder not live (what it adds is hidden under the next mount, or blocks it)
      if (!best || mp.length > best.mp.length) best = { m, mp, h, pair };   // the innermost answers; on ONE folder the tie above already made the holder answer
    }
    if (!best) return null;
    // B-02f6 (its read, a MUST): the path as asked may reach a LIVE pull through the LINK the held record was written with (its
    // holder's folder never matched that spelling) — mapped onto the held record's REAL folder, a path under any live pull's folder
    // (as written or real) is the machine's own: nothing refused
    if (best.pair) {
      const w = path.resolve(best.m.mountpoint), r = this._realMp.get(best.m.id), asReal = r && r !== w && best.mp === w ? r + rp.slice(w.length) : rp;
      if (this._state.mounts.some((o) => o.dir === 'pull' && this._live.has(o.id) && this._pullFolders(o).some((x) => x !== '/' && (asReal === x || asReal.startsWith(x + '/'))))) return null;
    }
    const machine = String(best.h.name || best.m.hostId || '');
    // round wojcq4hn4 (its MUST): a HELD machines list is unknown BY NAME — the mark and the hold's words ride out (the files route answers
    // the hold, hosts-unread 503), never «offline»: the online check swallowed the hold and said false for a machine that may be connected
    if (best.h.hostsHeld) return { id: best.m.id, hostId: best.m.hostId, machine, name: machine, mountpoint: best.mp, hostsHeld: true, hostsHeldWords: (this.hosts && typeof this.hosts.unreadWords === 'function' && this.hosts.unreadWords()) || '', offline: false };
    if (best.pair) return { id: best.m.id, hostId: best.m.hostId, machine, name: machine, mountpoint: path.resolve(best.m.mountpoint), pairHeld: true, held: { code: best.pair.code, params: best.pair.params || {}, words: best.pair.words } };
    return { id: best.m.id, hostId: best.m.hostId, machine, name: machine, mountpoint: best.mp, offline: !this._online(best.m.hostId) };
  }
  /** B-02f6 remainder (1): a WRITER that shadowedBy refuses under a pull record whose REAL folder never resolved (the pair check
   *  compares it as written, so it is not even held) — the asked path mapped onto that record's real folder, learned by THE
   *  STARTER's child: under a LIVE pull's folder the write is the machine's, nothing refused. The answer is the RECORD's, kept
   *  PROOF_KEEP_MS (a pass as much as a refusal; a child that did not answer = refused); at most PROOF_KIDS_MAX children in flight.
   *  A write that passes never asks it. → shadowedBy's answer, or null */
  async shadowedByReal(p, { writer = false } = {}) {
    const s = this.shadowedBy(p, { writer });
    if (!s || !writer || s.pairHeld) return s;   // a pair-held record maps its link itself (shadowedBy, B-02f6)
    const rec = this._state.mounts.find((x) => x.id === s.id && x.dir === 'pull'), rp = typeof p === 'string' ? p : '';
    if (!rec) return s;
    const w = path.resolve(rec.mountpoint);
    if (!(rp === w || rp.startsWith(w + '/'))) return s;
    // r1214 (1): once the pair check's own child has LEARNED the real folder, that answer maps the path — no proof child at all
    const real = this._realMp.has(rec.id) ? this._realMp.get(rec.id) : await this._proofReal(rec);
    // r1274 (2): refused because its link could not be checked in time («never again») — the refusal says it heals by itself and what
    // a person can do (the not-mounted words would send them to Remount, which cannot help)
    if (!real && !s.offline && !s.hostsHeld && this._proofNever && this._proofNever.get(rec.id) === proofSig(rec)) return { ...s, unchecked: true };
    if (!real) return s;
    const liveAt = (q) => this._state.mounts.some((o) => o.dir === 'pull' && this._live.has(o.id) && this._pullFolders(o).some((x) => x !== '/' && (q === x || q.startsWith(x + '/'))));
    if (real !== w && liveAt(real + rp.slice(w.length))) return null;
    // r2684 (B-02f6, its first gap): a LINK INSIDE the folder of the record may lead into a LIVE pull, and a write through it is that
    // machine's. One more look, asked only when the folder the write lands in lies below the folder of the record and the mapping
    // above refused: that folder by its own real path (THE STARTER's child, as the proof of the record; kept per folder, _proofDir)
    const dir = path.dirname(rp);
    if (dir === w || !dir.startsWith(w + '/')) return s;
    const inner = await this._proofDir(rec, dir);
    if (inner.real && liveAt(inner.real + '/' + path.basename(rp))) return null;
    // r2856 (1): a folder look that did not answer in time is said as the record's own («could not be checked», it heals by itself)
    return inner.unchecked && !s.offline && !s.hostsHeld ? { ...s, unchecked: true } : s;
  }
  /** The record's real folder for the proof (主开发 r1214). A child that did NOT answer inside its bound (timed out, or the starter's
   *  «unknown») is NEVER asked again for that record as it stands — the writer is refused as the release refused (its words), and at
   *  most one proof child a record can outlive its bound; «never again» ends when the record's FOLDER is edited (another proofSig) or
   *  the record is removed (unmount clears it; an add after that is a new record), or when the pair check learns its real folder
   *  (shadowedByReal maps with it). No proof while the pair check's OWN child for the record is alive (`_realKids`: never doubled).
   *  Every other answer is kept PROOF_KEEP_MS on the monotonic clock, a pass as much as a refusal; PROOF_KIDS_MAX counts the asks IN
   *  FLIGHT, keyed by the record as it stands. An answer that lands after its record was removed or edited is dropped — no mark
   *  depends on the order of two events; nothing waits for a child's end after its answer. */
  _proofReal(rec) {
    const kept = (this._proofKept = this._proofKept || new Map()), fly = (this._proofFly = this._proofFly || new Map()), never = (this._proofNever = this._proofNever || new Map());
    const sig = proofSig(rec), now = () => performance.now();
    if (never.get(rec.id) === sig) return Promise.resolve(null);
    const had = kept.get(rec.id);
    if (had && had.sig === sig && now() - had.at < (this._proofKeepMs != null ? this._proofKeepMs : PROOF_KEEP_MS)) return Promise.resolve(had.real);
    if (fly.has(sig)) return fly.get(sig);
    if (this._realKids && this._realKids.has(rec.id)) return Promise.resolve(null);   // the pair check's own child for it still alive
    if (fly.size >= PROOF_KIDS_MAX) return Promise.resolve(null);   // the bound: this ask keeps its refusal, nothing kept
    const ask = Promise.resolve().then(() => (this._proofRealpath || starterRealpath)(rec.mountpoint)).catch(() => ({ real: null, slow: false })).then((v) => {
      const o = v && typeof v === 'object' ? v : { real: v || null, slow: false };
      fly.delete(sig);
      const cur = this._state.mounts.find((x) => x.id === rec.id && x.dir === 'pull');
      if (!cur || proofSig(cur) !== sig) return null;   // removed or edited while it was asked: its answer is no one's
      if (o.slow) { never.set(rec.id, sig); kept.delete(rec.id); return null; }
      kept.set(rec.id, { at: now(), real: o.real || null, sig });
      if (kept.size > 256) kept.delete(kept.keys().next().value);
      return o.real || null;
    });
    fly.set(sig, ask);
    return ask;
  }
  /** r2684 (B-02f6, its first gap): the REAL path of the folder a write lands in, when that folder lies below the folder of its record
   *  (a link inside the bare outer folder may lead into a live pull). r2856: by the pair check's own road, `realpathChild` (THE
   *  STARTER's `realpath -m`, bounded PROOF_MS): a child that did not answer in time and may still sleep on a pull that hangs is HELD
   *  (its pid and start, `heldChild`) and counted until its end is seen, as the pair check's own child is — so the folder looks out,
   *  running and held, never pass PROOF_KIDS_MAX together (the record proof's in-flight asks counted with them). Its answer is kept
   *  PROOF_KEEP_MS for that folder as asked, a timeout too: refused for that time with the «could not be checked» words, then asked
   *  again. Never asked once the record's own proof is «never again». → { real (null: no folder), unchecked (it did not answer) } */
  _proofDir(rec, dir) {
    const kept = (this._proofDirKept = this._proofDirKept || new Map()), held = (this._proofDirHeld = this._proofDirHeld || new Set()), fly = (this._proofFly = this._proofFly || new Map());
    const rsig = proofSig(rec), sig = rsig + '\u0000' + dir, now = () => performance.now();
    if (this._proofNever && this._proofNever.get(rec.id) === rsig) return Promise.resolve({ real: null, unchecked: true });
    const had = kept.get(sig);
    if (had && now() - had.at < (this._proofKeepMs != null ? this._proofKeepMs : PROOF_KEEP_MS)) return Promise.resolve(had);
    if (fly.has(sig)) return fly.get(sig);
    for (const h of held) { let gone = true; try { gone = h.gone(); } catch { } if (gone) held.delete(h); }
    if (fly.size + held.size >= PROOF_KIDS_MAX) return Promise.resolve({ real: null, unchecked: false });   // the bound: this ask keeps its refusal, nothing kept
    let mark = null;
    const ask = Promise.resolve().then(() => (this._proofDirRealpath || realpathChild)(dir, { ms: PROOF_MS, onHeld: (h) => { mark = h; } })).catch(() => null).then((v) => {
      fly.delete(sig);
      if (mark) held.add(mark);   // it did not answer: counted until its end is seen
      const cur = this._state.mounts.find((x) => x.id === rec.id && x.dir === 'pull');
      if (!cur || proofSig(cur) !== rsig) return { real: null, unchecked: false };   // removed or edited while it was asked: no one's
      const ans = { at: now(), real: typeof v === 'string' && v.startsWith('/') ? v : null, unchecked: !!mark };
      kept.set(sig, ans);
      if (kept.size > 256) kept.delete(kept.keys().next().value);
      return ans;
    });
    fly.set(sig, ask);
    return ask;
  }
  /** B-fcc7 (read 5): a file under a pull folder that is not live was removed or moved out — probe that folder again now (its
   *  «not empty» verdict and words go once it is empty), never waiting for the sweep. */
  touched(p) {
    const rp = typeof p === 'string' ? p : '';
    let best = null;
    for (const m of this._state.mounts) {
      if (m.dir !== 'pull' || typeof m.mountpoint !== 'string' || !m.mountpoint || this._live.has(m.id)) continue;
      const mp = this._pullFolders(m).find((x) => x !== '/' && (rp === x || rp.startsWith(x + '/')));   // B-2ca0 follow-up: by its real path too
      if (mp && (!best || mp.length > best.mp.length)) best = { m, mp };
    }
    if (best) this._probeBare(best.m).catch(() => { });
  }
  /** B-fcc7: is this pull's BARE folder empty? A child `ls -A` (never node fs: a folder whose release hung may still be a dead
   *  FUSE entry), skipped while it is live, being mounted, or its unmount is stuck. → 'empty' | 'not-empty', or the verdict
   *  dropped (not readable, timed out: shown as before). */
  async _probeBare(rec) {
    this._bare = this._bare || new Map(); this._probing = this._probing || new Set();
    const pending = !!rec && !!this._releasing && this._releasing.has(this._markKey(rec));   // the boot's release of it still runs
    // B-323e (its reader's M2): a probe child whose end this hub may never hear (asleep in the kernel, its starter then replaced) is
    // asked of /proc — ended ⇒ its single flight ends here and the folder is asked again
    if (rec && this._probing.has(rec.id) && this._probingHeld?.get(rec.id)?.gone()) { this._probing.delete(rec.id); this._probingAt?.delete(rec.id); this._probeSaid?.delete(rec.id); this._probingHeld.delete(rec.id); this._probingTok?.delete(rec.id); this._reprobe?.delete(rec.id); }
    if (rec && this._probing.has(rec.id)) {
      (this._reprobe = this._reprobe || new Set()).add(rec.id);   // asked while one runs: again once that child exits (read 6: a multi-select delete)
      // 主开发's small 2: a probe child that never ends (an `ls` asleep in the kernel) — bounded: its folder is not judged meanwhile
      // (the verdict dropped: shown as before) and the journal says so ONCE
      const at = this._probingAt && this._probingAt.get(rec.id);
      if (at && Date.now() - at > PROBE_STUCK_MS && !(this._probeSaid = this._probeSaid || new Set()).has(rec.id)) {
        this._probeSaid.add(rec.id); this._bare.delete(rec.id);
        this.log(`pull mount ${rec.id}: its folder's check (ls -A) has not ended in ${Math.round(PROBE_STUCK_MS / 1000)} s — the folder is not judged until it ends`);
      }
      return this._bare.get(rec.id) || null;
    }
    if (!rec || rec.dir !== 'pull' || this._live.has(rec.id) || this._mounting.has(rec.id) || pending || this._held.has(rec.id) || DM.unmountStuckOf?.(rec.mountpoint)) return this._bare.get(rec && rec.id) || null;   // read 2: a held record is never probed (its folder may be its holder's live mount)
    this._probing.add(rec.id);   // one probe child per folder while it LIVES (a wedged `ls` is not stacked by every sweep)
    (this._probingAt = this._probingAt || new Map()).set(rec.id, Date.now());
    const tok = {}; (this._probingTok = this._probingTok || new Map()).set(rec.id, tok);
    const r = await lsChild(rec.mountpoint, { names: true, ms: this._probeMs || 8000 });
    if (r.held && this._probingTok.get(rec.id) === tok) (this._probingHeld = this._probingHeld || new Map()).set(rec.id, r.held);
    Promise.resolve(r.exited).then(() => { if (this._probingTok.get(rec.id) !== tok) return; this._probingTok.delete(rec.id); this._probingHeld?.delete(rec.id); this._probing.delete(rec.id); this._probingAt.delete(rec.id); this._probeSaid?.delete(rec.id); if (this._reprobe?.delete(rec.id)) this._probeBare(rec).catch(() => { }); });
    if (this._live.has(rec.id) || this._mounting.has(rec.id) || !this._state.mounts.some((m) => m.id === rec.id)) return null;   // it moved meanwhile
    if (r.ok === null) return this._bare.get(rec.id) || null;   // ls could not start: the verdict stands
    if (r.ok) this._bare.set(rec.id, r.empty ? 'empty' : 'not-empty'); else this._bare.delete(rec.id);
    if (r.ok && r.empty && this._pullErrors && /not empty/.test(this._pullErrors.get(rec.id) || '')) { this._pullErrors.delete(rec.id); this._notify(); }   // its files were moved out: the «not empty» words go
    return this._bare.get(rec.id) || null;
  }

  /** B-fcc7: the machine's link closed (its dial-in ended; the sweep's belt for a missed close). Each LIVE pull of it is
   *  torn down at once — the lazy unmount, in a child — so a reader of the mount point meets an empty folder and the row
   *  says the machine is offline (list(): live false, online false), never a zombie FUSE entry whose every read fails
   *  «Transport endpoint is not connected». The record stays; the re-dial heals it (onMachineLinked). Fire-and-forget. */
  onMachineUnlinked(hostId) {
    if (!hostId) return 0;
    // B-dfaf's follow (主开发 r6198 (1)): a push tunnel this hub held on that machine is not held once its link is gone — the mark goes
    // now, so the Unmount's port guard (drive-port) holds from the first moment; the link's next start owns it again (_healLinked)
    for (const rec of this._state.mounts) if (rec.dir === 'push' && rec.hostId === hostId) this._pushTunnelOwned.delete(rec.id);
    let n = 0;
    for (const rec of this._state.mounts.filter((m) => m.dir === 'pull' && m.hostId === hostId)) {
      const live = this._live.get(rec.id);
      if (!live) continue;
      this._live.delete(rec.id); n++;
      this.log(`pull mount ${rec.id}: its machine went offline — unmounted until it is back`);
      let td; try { td = Promise.resolve(live.teardown()).catch(() => { }); } catch { td = Promise.resolve(); }   // its sync part starts the lazy unmount (released())
      // B-fcc7 (read 5): probed once its LAZY UNMOUNT ended — never after the whole teardown, whose unserveFolder rides the dead link
      Promise.resolve((typeof live.released === 'function' && live.released()) || td).catch(() => { }).then(() => this._probeBare(rec)).catch(() => { });
    }
    if (n) this._notify();
    return n;
  }

  /** Orphan-token GC: 'host:*' tokens whose id no PUSH RECORD references are
   *  unmanageable garbage (leaked by pre-2.162.1 failed pushes) — revoke them.
   *  Records are the source of truth; a token without one can't be re-owned,
   *  displayed meaningfully, or torn down through the app. */
  gcOrphanTokens() {
    if (this._unread) return 0;   // remainder of B-f276: a held store knows no record — every push token would read as an orphan
    // 主开发 r4985 (lane lg-remote-hardening): a LEGACY store held — its push records are not in the list yet, so their tokens would read
    // as orphans; the sweep revokes nothing until it reads (said once)
    { const lh = (this._legacyHolds ? [...this._legacyHolds.values()] : []).find((h) => h.held()); if (lh) { if (!this._legacySweepSaid) { this._legacySweepSaid = true; this.log(`the orphan reverse-mount token sweep waits — ${lh.file} could not be read, and a token its records name would read as an orphan; nothing is revoked until it reads`); } return 0; } }
    let n = 0;
    try {
      const referenced = new Set(this._state.mounts.filter((m) => m.dir === 'push').map((m) => m.tokenId));
      const tornAt = Number(this._state.tornAt) || 0;   // B-f276 family unit 2 (r3081): the list came from torn bytes at this time
      let unknown = 0;
      const orphans = [];
      for (const t of this.mountTokens.list?.() || []) {
        // structured kind (not a name-prefix hack): only reverse-mount tokens
        // with no backing push record are orphans; user 'share' tokens are
        // never touched
        if (t.kind === 'reverse-mount' && !referenced.has(t.id)) {
          if (tornAt && !(Number(t.createdAt) > tornAt)) { unknown++; continue; }   // minted before the torn lift: its record is UNKNOWN — kept
          if (this._copies().names(t.id)) { unknown++; continue; }   // 主开发 r3115 (2): A REMOVER NEVER REMOVES WHAT A KEPT COPY OF TORN BYTES STILL NAMES — the restart-proof half (the mark above is this run's fast road)
          orphans.push(t.id);   // 主开发 r6559 (2): collected — ONE save for the whole sweep below, never one synced write an orphan
        }
      }
      if (orphans.length) {
        if (typeof this.mountTokens.revokeMany === 'function') { try { n = this.mountTokens.revokeMany(orphans); } catch { n = 0; } }   // a save that fails revokes none (put back), as one revoke's did
        else for (const id of orphans) { try { this.mountTokens.revoke?.(id); n++; } catch { } }   // a tokens' store without the batch (a suite's stand-in)
      }
      if (n) this.log(`revoked ${n} orphan reverse-mount token(s) (no matching mount record)`);
      if (unknown && !this._tornSaid) { this._tornSaid = true; this.log(`${unknown} reverse-mount token(s) minted before machine-mounts.json's torn bytes are KEPT — the list that would name them is unknown; removing a machine revokes its own`); }
    } catch { }
    return n;
  }

  /** Boot: heal every recorded mount whose machine is reachable. */
  /** the kept copies of this store's torn bytes (src/store-read-hold.js copiesOf) — their prefix is this store's own set-aside name */
  _copies() { return this.__copies || (this.__copies = HOLD.copiesOf({ file: this._file, prefix: path.basename(this._asideName()).replace(/\d+$/, ''), log: (m) => this.log(m) })); }
  async restore() {
    try { await Promise.race([this._copies().refresh(), new Promise((r) => { const t = setTimeout(r, 20000); t.unref?.(); })]); } catch { }   // B-f276 family unit 2 commit 3: the sweep below answers from memory — read first (off the loop); BOUNDED (a folder that hangs: the sweep keeps every id it cannot judge)
    this.gcOrphanTokens();
    if (this._pairsOnce) await this._pairsOnce;   // r4: a dial-in's heal ran one already — waited for, then
    this._pairsOnce = this._recheckPairs().catch(() => { });   // B-844b / B-6c4f: the real paths and the held records FIRST — a held record's folder is another's (r5: restore's own check, fresh)
    await this._pairsOnce;
    const byHost = new Set(this._state.mounts.map((m) => m.hostId));
    const linked = [], offline = [];
    for (const hostId of byHost) {
      if (this._online(hostId)) linked.push(hostId);
      // B-fcc7: an offline machine's recorded pull may still be mounted by the LAST hub's rclone (detached, it outlived
      // that hub; its bridge died with it) — released now, not at the next mount: the reader meets an empty folder
      else offline.push(...this._state.mounts.filter((m) => m.dir === 'pull' && m.hostId === hostId && !this._live.has(m.id) && !this._mounting.has(m.id) && this._releasableHeld(m)));
    }
    // the cure (the readers' 3): the releases run ONE AFTER ANOTHER (never every one at once) and every one is MARKED at once,
    // BEFORE any linked machine heals (cure-3 read #2) — a heal of the same folder, a dial-in meanwhile, waits in _up for the
    // step on its folder instead of racing it. The mark is the MOUNT POINT's (cure-2 read #3). A record removed while it
    // waited still has its folder released (the last hub's FUSE entry has nobody else to let it go); its words are set only
    // while the record exists (#6). Children and async /proc reads only; the boot's caller does not wait on restore
    this._releasing = this._releasing || new Map();
    let prev = Promise.resolve();
    for (const rec of offline) {
      const key = this._markKey(rec);   // B-844b: the REAL path
      const p = prev.then(() => DM.releaseStale(rec.mountpoint, { log: this._logOf(rec), held: heldChild })).then(() => { if (!this._held.has(rec.id) && this._pullErrors && this._pullErrors.delete(rec.id)) this._notify(); }).catch((e) => {   // read 2: a held record's words stay
        if (e && e.code === 'unmount_hung' && !this._held.has(rec.id) && this._state.mounts.some((m) => m.id === rec.id)) { this._sayCode(rec.id, e); (this._pullErrors = this._pullErrors || new Map()).set(rec.id, e.message); this._notify(); }
      });
      this._releasing.set(key, p);
      p.then(() => { if (this._releasing.get(key) === p) this._releasing.delete(key); });
      prev = p;
    }
    for (const hostId of linked) { try { this.onMachineLinked(hostId); } catch { } }
    await prev;
    // B-fcc7: every pull not live has its bare folder probed now (shadowedBy) — a hub restart knows nothing of before
    for (const rec of this._state.mounts.filter((m) => m.dir === 'pull' && !this._live.has(m.id) && !this._mounting.has(m.id))) await this._probeBare(rec).catch(() => { });
  }

  /** The machine is being removed/unpaired — drop its mounts (records + live
   *  chains + tokens). Remote-side unmounts are best-effort. */
  /** B-f276 family unit 1: the words while a removal of `rec` cannot revoke its token (mount-tokens.json held) — null when it can */
  _revokeHeldWords(rec) {
    if (!rec || rec.dir === 'pull' || !rec.tokenId || !this.mountTokens || typeof this.mountTokens.unreadWords !== 'function') return null;
    return this.mountTokens.unreadWords() || null;
  }
  /** …the same question for a machine about to be removed: one of its push mounts would keep its token (the un-pairing asks it
   *  BEFORE any side effect — its own unmounts run inside a swallow) → the words, or null */
  revokeHeldFor(hostId) {
    for (const rec of this._state.mounts) if (rec.hostId === hostId) { const w = this._revokeHeldWords(rec); if (w) return w; }
    // B-f276 family unit 2 (r3081): after a torn lift the machine's tokens may have no record here — its removal revokes them by owner
    if (this._state.tornAt && this.mountTokens && typeof this.mountTokens.unreadWords === 'function' && this.mountTokens.unreadWords()) return this.mountTokens.unreadWords();
    return null;
  }
  /** B-f276 family unit 2 (r3081): the torn lift of this run — the copy's base name (the Machines section says where it is) or null */
  tornCopy() { return this._tornCopy || null; }

  /** A machine was removed — its mount records go (each unmount rides the writer). r5156 (主开发): a machine's REMOVAL is a PERSON's act —
   *  its one caller (unpairDialDevice, src/server/dial-pairing.js — reached only through removeHost) passes `now`: once its records are
   *  gone, ONE synchronous landing puts machine-mounts.json on disk (a hub killed right after never comes back with that machine's
   *  mounts), as port-forwards.json since r5036. `bound` ({} from the caller): the removal's ONE bound, STARTED by its first landing
   *  (r5225: after this awaited teardown, never before it) and shared with port-forwards.json's. A landing that fails or meets the bound is the writer's own line and stays owed (earlier writes of
   *  its records may land on the writer's own turns while a push's remote unmount is awaited: one LANDING asked, not one write) */
  async onMachineUnpaired(hostId, opts = {}) {
    // B-574d S-mounts follow (主开发 r12289 S1): WHILE a machine's removal runs (its teardowns, its awaited landing) a push or a pull for
    // that machine is refused by name (machine_being_removed) — a record added meanwhile is one the removal's list never held
    const removing = this._removingHosts || (this._removingHosts = new Map());
    if (hostId) removing.set(hostId, (removing.get(hostId) || 0) + 1);
    try { return await this._unpairRun(hostId, opts); }
    finally { if (hostId) { const n = (removing.get(hostId) || 1) - 1; if (n > 0) removing.set(hostId, n); else removing.delete(hostId); } }
  }
  async _unpairRun(hostId, { now = false, bound = null, by = null } = {}) {
    if (!hostId) return [];
    // THE SECOND FOLLOW (主开发 r12394 M2 (ii)): that machine's pushes and pulls IN FLIGHT end first (bounded: ACTS_WAIT_MS) — a push refused at
    // its record undoes its machine side while the machine is still known and linked; past the bound the removal goes on, said once
    if (!(await this._actsSettled(hostId))) this.log(`removing machine ${hostId}: a mount act for it still runs after ${MachineMounts.ACTS_WAIT_MS / 1000} s — the removal goes on; that act's own answer says what may remain on the machine`);
    const sides = [];   // B-dfaf's cure round (its fresh read's S3): each mount's machine side that was not plain ({ side, drive? }) — the Unpair says them
    for (const rec of [...this._state.mounts.filter((m) => m.hostId === hostId)]) {
      try { const r = await this.unmount(rec.id, { by, leaving: true }); if (r && r.machineSide) sides.push({ side: r.machineSide, ...(r.drive ? { drive: r.drive } : {}) }); else if (r && r.left) sides.push({ side: 'files-left', left: r.left }); } catch { }
    }
    if (now) { this._save({ now: true, why: 'a machine removed' }); await this._landed({ bound }); }   // B-574d S-mounts: awaited (the loop never held) — r5156: ONE landing for all its records (a person's removal), its bound shared
    // B-f276 family unit 2 (r3081): a PERSON removed this machine — its reverse-mount tokens with no record here (minted before a torn
    // lift: unknown to the sweep) are revoked now, by their owner (the un-pairing asked revokeHeldFor first: the token store reads)
    if (this._state.tornAt) {
      const referenced = new Set(this._state.mounts.filter((m) => m.dir === 'push').map((m) => m.tokenId));
      for (const t of this.mountTokens?.list?.() || []) if (t.kind === 'reverse-mount' && t.owner === hostId && !referenced.has(t.id)) { try { this.mountTokens.revoke(t.id); } catch (e) { this.log(`a token of the removed machine ${hostId} was not revoked: ${(e && (e.code || e.name)) || 'error'}`); } }
    }
    return sides;
  }

  async _healthSweep() {
    // Recorded-but-not-live pulls retry here too (review finding: ssh machines
    // have no dial-in event, so a failed boot heal previously stayed 'Pending'
    // forever). 5min backoff per record so an unreachable machine isn't
    // hammered every sweep.
    this._pullRetryAt = this._pullRetryAt || new Map();
    if (this._held.size) await this._recheckPairs().catch(() => { });   // B-844b r4: a holder gone down (or removed) frees its held record here too
    for (const rec of this._state.mounts.filter((m) => m.dir === 'pull' && !this._live.has(m.id) && !this._mounting.has(m.id) && !this._held.has(m.id))) {
      if (!this._online(rec.hostId)) continue;
      const at = this._pullRetryAt.get(rec.id) || 0;
      if (Date.now() < at) continue;
      this._pullRetryAt.set(rec.id, Date.now() + 5 * 60000);
      this._up(rec).then(() => { this._pullRetryAt.delete(rec.id); this._notify(); }).catch(() => {});
    }
    // B-fcc7: every pull not live has its bare folder probed again (a file a writer left there since; a folder emptied) —
    // after the heals above, never one whose boot release is pending (_probeBare skips it)
    for (const rec of this._state.mounts.filter((m) => m.dir === 'pull' && !this._live.has(m.id) && !this._mounting.has(m.id))) await this._probeBare(rec).catch(() => { });
    // PUSH honesty (real report: user umounted on the Mac, the row stayed
    // green "on machine" and offered no way back): while the machine is
    // linked, ask it whether the mountpoint is still in its mount table —
    // a vanished mount flips the row to "not mounted there" + a remount ↻.
    this._pushDown = this._pushDown || new Set(); const words = [];
    for (const rec of this._state.mounts.filter((m) => m.dir === 'push')) {
      if (!this._online(rec.hostId)) { if (!this.hosts.held?.()) this._pushTunnelOwned.delete(rec.id); continue; }   // B-dfaf's follow (r6198 (1)): the belt for a missed link close — an offline machine holds no tunnel of this hub (a HELD machines list is no «offline»: its fresh read's S1)
      // B-dfaf (its read's S3): `mount | grep` is no Windows probe — no verdict, never «gone on machine»; ITS CURE ROUND: nor is the tunnel's
      // sh + curl probe one (it read every Windows tunnel dead and churned its ownership) — but a Windows tunnel NOT held is owned again here
      // too, as every push tunnel is (a re-own that failed at the link's start is retried, never left until the next link)
      const win = rec.method === 'net-use';
      if (this._againOf(rec)) continue;   // 主开发 r18809 B: being mounted again: down and without its tunnel for as long as that act needs
      if (asksPlace(rec)) words.push(this._nothingWaits(rec).catch(() => { }));   // up or not, over ssh too, whatever that machine answers below: its word on the place alone, and no other mount waits for it
      let dm = null;
      try { dm = await this.hosts.deviceBounded(rec.hostId); } catch { this._upsOf(rec).bad = Date.now(); continue; }   // not reached: what its program tries meanwhile this hub does not hear (over ssh nothing else says so)
      let mounted = null;
      if (!win) try {
        // the machine's own table of mounts, and whose mount stands there (主开发 r19005: somebody else's at that point is not this one)
        const at = /^rclone-/.test(String(rec.method)) ? rec.place : null;   // …over its place, where the program is ours: a Mac's own mount has none that could be seen (r19316)
        const r = await dm.runCmd('sh', ['-c', PP.STANDS, 'sh', String(rec.mountpoint), ...(at ? [at] : [])], { timeoutMs: 8000, by: 'system:machine-mounts' });
        mounted = r.code === 0 && (!!at || !this._sharesPoint(rec).length);
      } catch { mounted = null; }
      if (mounted === null && !win) continue; // probe itself failed — no verdict
      const was = this._pushDown.has(rec.id);
      if (win) { /* a Windows row: no verdict */ } else if (!mounted && !was) { this._pushDown.add(rec.id); this.log(`push mount ${rec.id} is GONE on ${rec.hostId} (umounted there?)`); this._notify(); }
      else if (mounted && was) { this._pushDown.delete(rec.id); this._notify(); }
      // Tunnel liveness (review finding): the mount-table probe above is
      // structurally blind to a dead reverse-forward — the machine-side
      // rclone stays mounted while every IO fails against the unbound
      // 127.0.0.1:tunnelPort. Verify end-to-end from the machine (a request
      // through the tunnel reaches our /dav only when a server owns the
      // listener; a disowned/reaped one refuses or resets) and re-own with
      // the same 5-min backoff the pull branch uses — ssh machines have no
      // dial-in event, so the boot attempt was otherwise the only one.
      if (rec.tunnelPort) {
        if (!win && this._pushTunnelOwned.has(rec.id)) {
          try {
            // no curl on the machine ⇒ exit 0 (no verdict) — never churn re-owns
            const r = await dm.runCmd('sh', ['-c', `command -v curl >/dev/null 2>&1 || exit 0; curl -s -o /dev/null --max-time 5 http://127.0.0.1:${Number(rec.tunnelPort)}/`], { timeoutMs: 10000, by: 'system:machine-mounts' });
            if (r.code !== 0) { this._pushTunnelOwned.delete(rec.id); this.log(`push tunnel :${rec.tunnelPort} dead on ${rec.hostId} — will re-own`); }
          } catch { }
        }
        const lp = this.localPort();
        if (!this._pushTunnelOwned.has(rec.id) && lp) {
          const at = this._pushRetryAt.get(rec.id) || 0;
          if (Date.now() >= at) {
            this._pushRetryAt.set(rec.id, Date.now() + 5 * 60000);
            const net = require('net');
            try {
              const door = await this._doorOf(rec);
              if (this._stillMounted(rec.id)) {   // r1382 (1): removed while its door opened ⇒ no forward toward a closed door
                await dm.reverseForward({ port: rec.tunnelPort, connectLocal: () => net.connect(door.port, '127.0.0.1') });   // B-7f0b: re-pointed at its own door
                this._pushTunnelOwned.add(rec.id);
                this._pushRetryAt.delete(rec.id);
                this.log(`push tunnel re-owned (:${rec.tunnelPort}) on ${rec.hostId}`);
              }
            } catch (e) { this.log(`push tunnel re-own failed (:${rec.tunnelPort}) on ${rec.hostId}: ${(e && (e.code || e.name)) || 'error'}`); }
          }
        }
      }
      if (mounted && (!rec.tunnelPort || this._pushTunnelOwned.has(rec.id))) {   // up, tunnel and all
        const s = this._said().get(rec.id); if (s && NOT_AGAIN.has(s.code)) { this._said().delete(rec.id); this._notify(); }   // «not mounted again» is not so any more
      }
    }
    for (const hostId of new Set(this._state.mounts.filter((m) => m.dir === 'push').map((m) => m.hostId))) if (this._online(hostId)) void this._lookLeft(hostId).catch(() => { });
    for (const [id, h] of [...this._live]) {
      const rec = this._state.mounts.find((m) => m.id === id);
      if (!rec) continue;
      if (!this._online(rec.hostId)) { this.onMachineUnlinked(rec.hostId); continue; } // B-fcc7: the belt for a missed link close
      const lr = await lsChild(h.mountpoint);
      if (lr.ok === null) continue;   // ls could not start: no verdict (the old read threw out of the sweep — never a teardown)
      const responsive = lr.ok;
      if (!responsive) {
        this.log(`pull mount ${rec.id} hung — remounting`);
        await this._letDown(id, h);
        this._up(rec).then(() => this._notify()).catch(() => {});
      }
    }
    await Promise.all(words);
  }
}

// B-fcc7 (the remainder): THE pull manager a reader with no handle on it asks (src/routes/files.js). src/server/dial-pairing.js
// registers the hub's one manager — the one wiring that already holds its getter (server.js takes no line); before that, and in
// a process with none, nothing is shadowed.
let _pullDoor = null;
const pullLiveListeners = new Set();   // B-fcc7 (read 6): told when a pull comes up (src/server/task-groups-wiring.js: the TASK.md writer)
function onPullLive(f) { if (typeof f === 'function') pullLiveListeners.add(f); return () => pullLiveListeners.delete(f); }
const listReadListeners = new Set();   // 主开发 r8170 (7), its read: told when machine-mounts.json reads again after a hold (src/server/mounts-plugins-wiring.js: the jobs held for it)
function onListRead(f) { if (typeof f === 'function') listReadListeners.add(f); return () => listReadListeners.delete(f); }
function registerPullDoor(get) { _pullDoor = typeof get === 'function' ? get : null; }
/** The pull record whose folder holds p while it is not mounted (MachineMounts#shadowedBy), or null — never a throw. */
function pullShadowOf(p, { writer = false } = {}) {
  if (!_pullDoor || !p) return null;
  try { const mm = _pullDoor(); return mm && typeof mm.shadowedBy === 'function' ? mm.shadowedBy(String(p), { writer }) || (writer && typeof mm.leavingAt === 'function' && mm.leavingAt(String(p))) || null : null; } catch { return null; }
}

/** B-02f6 remainder (1): the WRITERS' door — shadowedBy's answer, with the proof (MachineMounts#shadowedByReal) where a write would
 *  be refused under a record whose real folder never resolved. ASYNC: every caller awaits it (a guard nobody awaits passes
 *  everything — test-pull-refresh's census); never a throw. */
async function pullShadowOfReal(p, { writer = false } = {}) {
  if (!_pullDoor || !p) return null;
  try { const mm = _pullDoor(); if (!mm) return null; if (typeof mm.shadowedByReal === 'function') return (await mm.shadowedByReal(String(p), { writer })) || null; return typeof mm.shadowedBy === 'function' ? mm.shadowedBy(String(p), { writer }) || null : null; } catch { return null; }
}

/** The row's state as a refusal's body — { error (the English for an agent), code, params } the client words (fsErrorText): the
 *  files route's and WebDAV's one spelling. */
function pullShadowBody(s) {
  const params = { machine: s.machine };
  // the B-f276 remainder (round wojcq4hn4's MUST): the MACHINES LIST held is said as the HOLD, by its name — never «offline» (the files
  // route and WebDAV alike: one spelling); another meaning than a PAIR-held record (`_held`, B-02f6 below)
  if (s.hostsHeld) return { error: `“${s.machine}”’s folder: ${s.hostsHeldWords || 'the paired machines cannot be read right now'}`, code: 'hosts-unread', params };
  // B-02f6: a writer under a PAIR-held folder — the row's hold, by its code (the page words it: src/mount-error-words.js)
  if (s.pairHeld) { const why = String((s.held && s.held.words) || ''); return { error: `“${s.machine}”’s folder ${s.mountpoint} is not mounted — ${why}`, code: 'machine_folder_held', params: { machine: s.machine, mountpoint: s.mountpoint, heldCode: (s.held && s.held.code) || null, heldParams: (s.held && s.held.params) || {} } }; }
  // B-02f6 remainder's follow (r1274): its link could not be checked in time — it heals by itself (the pair check asks again), or a person
  // removes the row and adds it again
  if (s.unchecked) return { error: `“${s.machine}”’s folder ${s.mountpoint}: where its link leads could not be checked in time, so nothing is written here — VibeSpace checks it again by itself, or remove the row and add it again to have it checked now`, code: 'machine_folder_unchecked', params: { machine: s.machine, mountpoint: s.mountpoint } };
  return s.offline
    ? { error: `“${s.machine}” is offline — this folder shows its files only while the machine is connected`, code: 'machine_offline', params }
    : { error: `“${s.machine}”’s folder is not mounted right now — this folder is where it appears; it is tried again by itself, or press Remount now on its row`, code: 'machine_folder_down', params };
}
/** A file under a pull folder was removed or moved out (MachineMounts#touched) — never a throw. */
function pullTouched(p) { if (!_pullDoor || !p) return; try { const mm = _pullDoor(); if (mm && typeof mm.touched === 'function') mm.touched(String(p)); } catch { } }

module.exports = { MachineMounts, registerPullDoor, pullShadowOf, pullShadowOfReal, pullTouched, onPullLive, onListRead, pullShadowBody, starterRealpath, PROOF_MS, PROOF_KEEP_MS, PROOF_KIDS_MAX };
