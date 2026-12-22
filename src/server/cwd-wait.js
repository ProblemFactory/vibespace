'use strict';
// cwd-wait.js — A FOLDER THAT WAITS IS NOT GONE (B-864f; userW's incident of 2026-10-23: «Resume all» pressed after an
// update restart, BEFORE the vault was unlocked, judged every conversation whose folder sits on a pulled machine folder or
// a storage mount «Working directory is gone»). Every restart locks the vault (no auto-unlock); a storage mount's
// credentials and a machine's link token are sealed under it, so the mount point is a bare folder for as long as the vault
// stays locked — and for the seconds its mount takes after the unlock. src/ws-create.js asks `verdict(cwd)` for a LOCAL cwd
// BEFORE anything is recreated (a folder made under a mount point that waits is the very
// shadow that blocks the mount later — mounts.js shadowedBy). `verdict(cwd, { missing })`, for EVERY local cwd (a mount point
// left as a bare folder passes `test -d`):
//   { why: 'vault_locked', root, name } — the vault is locked and the mount on the path needs it (a storage row whose secret is
//     sealed under it; a machine's pulled folder — its link token is a vault entry): the create is refused by that code (the
//     page's window says it resumes once the vault is unlocked, and it does — src/lib/session-lifecycle.js);
//   { why: 'mount_starting', root, name } — that mount is being brought up (its connect / start in flight, or the unlock less
//     than HEAL_MS ago and its restore not failed): `whenBack(cwd)` waits for it, bounded, and the folder is probed again;
//   { why: 'mount_down', root, name } — the folder is under a recorded mount that is not up, MISSING OR STANDING (主开发 r8170 (2): a
//     standing one is the bare mount point's own): refused by that code — never «gone», never recreated, never started in;
//   null — no recorded mount down on the path: the folder's own verdict stands.
// The managers register where the server wires them (src/server/mounts-plugins-wiring.js: the vault + the storage mounts;
// src/server/dial-pairing.js: the hosts + the machine mounts) — before that, in a worker, and in a process with neither,
// nothing waits. No fs of its own: the managers' answers (shadowedBy / list) only — its one child is the folder probe (missingAt, r7317;
// dirAt, the same child on the same line, r14865).

const { execFile } = require('child_process');   // 主开发 r7317: the ONE folder probe of every start door (missingAt, below)
const HEAL_MS = 90e3;   // an unlock's restore: every storage mount re-mounted in turn, every machine re-dialed and its pulls healed
const BACK_MS = 45e3;   // the longest one create waits for its mount (a mount's own connect window is 10–25 s)
const STEP_MS = 500;
const VAULT_LOCKED = 'key-unreadable:vault_locked';   // = src/key-file.js VAULT_LOCKED: a storage row's key the locked vault holds
const reg = { vault: null, mounts: null, getHosts: null, getMachineMounts: null };

function register(o) { for (const k of Object.keys(reg)) if (o && o[k] !== undefined) reg[k] = o[k]; }
const under = (p, root) => !!root && (p === root || p.startsWith(String(root).replace(/\/+$/, '') + '/'));
const call = (fn, dflt) => { try { return fn(); } catch { return dflt; } };

function machineName(hostId) {
  const hosts = typeof reg.getHosts === 'function' ? call(() => reg.getHosts(), null) : null;
  const h = hosts ? call(() => hosts.get(hostId), null) : null;
  return String((h && (h.name || h.host)) || hostId || 'a machine');
}

/** The recorded mount whose mount point holds `cwd` and is not up now → { root, name, busy, failed, sealed } or null:
 *  busy = its connect / start is in flight; failed = its last restore ended in an error; sealed = it needs the vault. */
function downMountOf(cwd) {
  const p = String(cwd || '');
  if (!p) return null;
  const mounts = reg.mounts;
  const m = mounts && typeof mounts.shadowedBy === 'function' ? call(() => mounts.shadowedBy(p), null) : null;
  if (m && m.desired === 'mounted') {
    const row = call(() => mounts.waitFacts(m), null) || {};   // ONE row by id (the cure's should: never list() every 500 ms)
    const busy = !!(row.connecting || row.starting);
    return { root: call(() => mounts.pathOf(m), null), name: String(m.name || ''), busy, failed: !busy && !!row.error, sealed: row.keyCode === VAULT_LOCKED };
  }
  const mm = typeof reg.getMachineMounts === 'function' ? call(() => reg.getMachineMounts(), null) : null;
  for (const r of (mm && typeof mm.list === 'function' ? call(() => mm.list(), []) : [])) {
    if (r && r.dir === 'pull' && !r.live && under(p, r.mountpoint)) return { root: r.mountpoint, name: machineName(r.hostId), busy: false, failed: false, sealed: true };   // EVERY machine's link token is a vault entry (src/server/host-tokens.js: host-<id> for ssh and dial-<id> alike; the ssh road asks it at each connect) — the cure's own read refuted «ssh is not sealed»
  }
  return null;
}

/** B-edbe: the PARKED record whose folder holds `cwd` (the manager's parkedAt: an array walk, no fs) — or null. */
function parkedOf(cwd) {
  const p = String(cwd || ''), mounts = reg.mounts;
  return p && mounts && typeof mounts.parkedAt === 'function' ? call(() => mounts.parkedAt(p), null) : null;
}

/** B-f276 family unit 2, the reader table (r3230): a mounts list HELD (its read failed) holds an EMPTY memory because it is unread —
 *  «no mount on the path» is then unknown: the words of the list that cannot be read, or null */
function heldListOf() {
  const m = reg.mounts;
  if (m && typeof m.unreadWords === 'function' && call(() => m.unreadWords(), null)) return 'VibeSpace cannot read its list of storage mounts right now';
  const mm = typeof reg.getMachineMounts === 'function' ? call(() => reg.getMachineMounts(), null) : null;
  if (mm && typeof mm.unreadWords === 'function' && call(() => mm.unreadWords(), null)) return 'VibeSpace cannot read its list of machine folders right now';
  return null;
}

/** Why a local `cwd` waits, or cannot start, because of the mount it sits on (see the head) — or null. A MISSING folder while a mounts
 *  list is held is `mount_down` by that list's words: never «gone», never recreated (it may sit on a mount point that is not up).
 *  B-edbe (主开发 r7242 (a)): a PARKED mount (resting between its own tries, or trying) is refused WHETHER ITS FOLDER STANDS OR NOT —
 *  its own folder stays a bare directory after the internal unmount (the `test -d` passes), and a try's mount is not back before
 *  the sweep says so: `mount_down` with the parked mark (its next try), worded by the door's own sentence. */
function verdict(cwd, { missing = true, now = Date.now() } = {}) {
  const pk = parkedOf(cwd);
  if (pk) return { why: 'mount_down', root: pk.mp || null, name: String(pk.name || ''), parked: { at: Number(pk.nextAt) || 0, trying: !!pk.trying, stopped: pk.stopped || null } };
  const d = downMountOf(cwd);
  if (!d) { const held = missing ? heldListOf() : null; return held ? { why: 'mount_down', root: null, name: held, held: true } : null; }
  const f = reg.vault && typeof reg.vault.facts === 'function' ? call(() => reg.vault.facts(), null) : null;
  const at = { root: d.root, name: d.name };
  if (f && f.state === 'locked' && d.sealed) return { why: 'vault_locked', ...at };
  if (d.busy || (f && f.state === 'unlocked' && !d.failed && Number(f.unlockedSince) > 0 && now - Number(f.unlockedSince) < HEAL_MS)) return { why: 'mount_starting', ...at };
  return { why: 'mount_down', ...at };   // 主开发 r8170 (2): a folder under a storage that is DOWN is refused whether it stands or not — a standing
  // one is the bare mount point's own (an internal teardown waiting out its back-off, a refused sign-in): what starts there writes where the
  // mount will hide it. The probing road (a conversation, a shell, a vault run, a desktop application) and the job's road answer alike.
}

/** Wait (bounded) while `cwd`'s mount is being brought up: true once the mount point is up, false when it stops waiting
 *  (the bound, the heal window over, the vault locked again) — the caller probes the folder and asks `verdict` again. */
async function whenBack(cwd, { ms = BACK_MS, now = () => Date.now(), sleep = (t) => new Promise((r) => setTimeout(r, t)) } = {}) {
  const until = now() + ms;
  for (;;) {
    if (!downMountOf(cwd)) return true;
    const w = verdict(cwd, { now: now() });
    if (!w || w.why !== 'mount_starting' || now() >= until) return false;
    await sleep(STEP_MS);
  }
}

/** 主开发 r7317 — THE START DOOR: EVERY door that starts a process in a person's folder asks this ONE verdict (a conversation and a
 *  shell: src/ws-create.js; a job's run: src/jobs.js; a vault run: src/server/vault-run-door.js; a desktop app this machine launches:
 *  src/server/desktop-app-keeper.js → src/desktop-serve.js) — a running process is never touched (asked at a START only); a paired
 *  machine's own storage stays outside (its folders are that machine's; its starts are its own). scripts/test-start-door-census.mjs
 *  pins the sites and reds a fifth start with a folder that does not ask.
 *  `missingAt(cwd)`: the ONE folder probe — a child bounded at 4 s, never node fs (a wedged mount point holds a sync stat / a pool slot);
 *  a probe that fails is «not missing» (it never blocks a start by itself). r8170 (8): ONE probe child at a time (the asks queue behind it;
 *  one past its bound is said, read «not read», and while it lives no probe starts; one its own timeout ended cools the line for
 *  PROBE_COOL_MS — no child, «not read», said once); the service environment.
 *  `ask(cwd)`: `verdict` — every door that may wait for a child; the probe only where its answer moves the verdict (a list not read).
 *  `askNow(cwd)`: a job's start, synchronous (its road has no await): no probe — a storage that is down on the path refuses WHETHER ITS
 *  FOLDER STANDS OR NOT (a standing folder there is the bare mount point's own: a run in it writes where the mount will hide it); a
 *  mounts list NOT READ is named for any folder (r8170 (7): the job's gate holds an automatic start for the read, refuses a press). */
const PROBE_MS = 4000, PROBE_BOUND_MS = 4500, PROBE_COOL_MS = 30000;
let slowAt = 0;   // its second read: the last probe its OWN timeout ended (a path that blocks until killed) — for PROBE_COOL_MS no probe starts
let wedged = null;   // 主开发 r8170 (8): the ONE probe that outlived its bound (a path wedged in the kernel) — { step, at } — until its child ends
let probeLine = Promise.resolve();   // its read (SHOULD 3): ONE probe child at a time — the asks queue (each bounded, so the line moves)
/** B-ae8c: what a probe's warnings and its wedged record name — the ASKING STEP (`opts.label`: a start and a vault run by the
 *  conversation's id …), never the folder a person chose; a caller that names none is said by the probe's own door. */
const stepOf = (opts, dflt) => (opts && typeof opts.label === 'string' && opts.label ? opts.label : dflt);
function missingAt(cwd, opts = {}) {
  const p = probeLine.then(() => probeOnce(cwd, opts));
  probeLine = p.catch(() => false);
  return p;
}
function probeOnce(cwd, opts = {}) {
  return probeChild('test', ['-d', String(cwd)], stepOf(opts, 'a folder (missingAt)'), opts).then((r) => r.code === 1);   // exit 1 = no folder there; «not read» is never missing
}
/** THE ONE PROBE CHILD (r8170 (8)), shared by missingAt and dirAt (主开发 r14865, unit three): → { code, out } — the child's exit
 *  (0 with its stdout), or code null for «not read» (a probe wedged or cooling, one its own timeout ended, one that could not start). */
function probeChild(file, args, step, { bound = PROBE_BOUND_MS, timeout = PROBE_MS, warn = (m) => console.warn(m) } = {}) {
  const notRead = { code: null, out: '' };
  if (wedged) return Promise.resolve(notRead);
  if (slowAt && Date.now() - slowAt < PROBE_COOL_MS) return Promise.resolve(notRead);   // a path that blocked until its probe was killed: «not read», no child (the queue never holds a create for N × 4 s)   // one wedged probe at a time: «not read» (a probe failure never blocks a start by itself)
  return new Promise((resolve) => {
    let done = false, t = null;
    const end = (v) => { if (done) return; done = true; clearTimeout(t); resolve(v); };
    let child = null;
    try {
      child = execFile(file, args, { timeout, env: require('../agent-env.js').serviceEnv(process.env) }, (err, stdout) => {
        if (wedged && wedged.child === child) wedged = null;   // the wedged probe ended at last
        if (err && err.killed && !done) { slowAt = Date.now(); try { warn(`[cwd-wait] the folder probe of ${step} was ended by its own ${timeout} ms timeout — read as «not read»; for ${PROBE_COOL_MS / 1000} s no probe starts`); } catch { } }
        end(!err ? { code: 0, out: String(stdout || '') } : (!err.killed && Number.isInteger(err.code)) ? { code: err.code, out: '' } : notRead);
      });
    } catch { end(notRead); return; }
    t = setTimeout(() => {
      if (done) return;
      wedged = { child, step, at: Date.now() };
      try { warn(`[cwd-wait] the folder probe of ${step} did not end within ${bound} ms (a path wedged in the kernel?) — read as «not read»; no other probe starts until it ends`); } catch { }
      end(notRead);
    }, bound);
    if (t && t.unref) t.unref();
  });
}
/** 主开发 r14865 (lane hub-loop-stalls, unit three) — A FOLDER'S PROOF on the same one probe line: is `p` a directory on THIS
 *  machine now, and its real path. → { state: 'dir', real } | { state: 'gone' } | { state: 'not-dir' } | { state: 'not-read' }
 *  (wedged, cooling, killed, or a directory the probe could not enter). Never node fs: one bounded child, the service env, the
 *  path as an argument (never in the script's text). `opts.label` (round 388): what the probe's own warnings and its wedged record
 *  name — the asking step's label, never the folder's path. */
const DIR_SCRIPT = 'if [ -d "$1" ]; then cd -P -- "$1" 2>/dev/null && pwd -P || exit 4; elif [ -e "$1" ]; then exit 3; else exit 1; fi';
function dirAt(p, opts = {}) {
  const label = stepOf(opts, 'a folder (dirAt)');
  const run = probeLine.then(() => probeChild('sh', ['-c', DIR_SCRIPT, 'dir-at', String(p)], label, opts));
  probeLine = run.catch(() => null);
  return run.then((r) => {
    if (r.code === 0) { const real = String(r.out).replace(/\n+$/, ''); return real.startsWith('/') ? { state: 'dir', real } : { state: 'not-read' }; }
    if (r.code === 1) return { state: 'gone' };
    if (r.code === 3) return { state: 'not-dir' };
    return { state: 'not-read' };
  }, () => ({ state: 'not-read' }));
}
const probeWedged = () => (wedged ? { step: wedged.step, at: wedged.at } : null);
async function ask(cwd, { now, label } = {}) {
  if (!cwd) return null;
  const p = String(cwd), w0 = verdict(p, now ? { missing: false, now } : { missing: false });
  if (w0 || !heldListOf()) return w0;   // r8170 (8), its read: a storage's verdict needs no probe (2) — the probe is asked only while a list is not read
  let missing = false;
  try { missing = await missingAt(p, { label }); } catch { }
  return verdict(p, now ? { missing, now } : { missing });
}
function askNow(cwd, { now } = {}) {
  if (!cwd) return null;
  const p = String(cwd);
  // r8170 (2): a down storage on the path refuses whether its folder stands or not; (7) a mounts list NOT READ is never «fine» — the
  // verdict names it (held) for any folder: the job's gate waits for the read (an automatic start) or refuses by name (a press)
  return verdict(p, now ? { missing: true, now } : { missing: true });
}

/** The refusal's words (the hub's own log and an older page; the page words it itself, src/lib/session-lifecycle.js). `doorWords(w, cwd,
 *  tail)` — THE ONE SENTENCE of every door, its own tail naming what was not started (r7317 (1): one verdict, no copy). */
const doorWords = (w, cwd, tail = null) => (!w ? ''
  : w.why === 'vault_locked' ? `the vault is locked — the folder ${cwd} is on ${w.name}, which opens after the owner unlocks the vault with the second password (${tail || 'nothing was started; the conversation resumes once it is unlocked'})`
  : w.why === 'mount_starting' ? `the folder ${cwd} is on ${w.name}, which is being connected right now (${tail || 'nothing was started'})`
  : w.parked ? `${require('../mount-door.js').parkedSentence(w.name, { nextAt: w.parked.at, trying: w.parked.trying, stopped: w.parked.stopped })} (${tail || `nothing was started in ${cwd}`})`   // B-edbe: the door's own sentence
  : w.held ? `the folder ${cwd} may be on a mount: ${w.name} — ${tail || 'nothing was started'} and nothing was made there (an empty folder would hide the mount); resume once it reads`   // r3360: «may be»
  : `the folder ${cwd} is on ${w.name}, which is not mounted right now — ${tail || 'nothing was started'} and nothing was made there (an empty folder would hide the mount); resume once it is back`);
const lockedWords = (cwd, w) => doorWords({ ...(w || {}), why: 'vault_locked' }, cwd);
const downWords = (cwd, w) => doorWords({ ...(w || {}), why: 'mount_down' }, cwd);

module.exports = { register, verdict, whenBack, missingAt, dirAt, probeWedged, ask, askNow, doorWords, lockedWords, downWords, HEAL_MS, BACK_MS, PROBE_MS, PROBE_BOUND_MS, PROBE_COOL_MS };
