'use strict';
/**
 * ONE ASK PER FILE PER SYNCHRONOUS RUN (B-403e, lane bl-accounts; 主开发 2026-11-18 from the production hub's witness: about
 * forty percent of five hours' main-loop holds were ONE function — the pool pass — asking the SAME files on the data mount
 * again and again inside one synchronous run).
 *
 * THE LAW: within one synchronous run (one pool pass, one stdout record, one session-list broadcast) each file under the
 * watched folders (the usage readings, the subscription folders, the pool links, the estimator's anchors) is asked of the
 * mount AT MOST ONCE, and every reader in that run shares the answer — an error included (a missing file and the mount's
 * own error alike are the run's answer). A run reads ONE CONSISTENT PICTURE of those files — said exactly, so nobody
 * «fixes» it later:
 *   - WHAT ONE RUN IS: the memo is made at the run's first ask and dropped by a microtask queued then. What runs before that
 *     microtask shares the answers. For a run begun in a macrotask — a timer, an I/O callback: where the pool pass, a record
 *     and a broadcast run — that is also a process.nextTick callback the run queued (ticks drain before microtasks) and a
 *     promise continuation that was ALREADY queued when the run began (it is ahead in the queue); the whole synchronous boot
 *     is one run. No input or output event can be handled in between. (A run begun inside a microtask ends at that
 *     checkpoint: its ticks run after it, as new asks.) An ask in a later timer or I/O callback, or after an await that yields
 *     to the event loop, is a new ask of the mount. test-pool-pass-reads pins it;
 *   - ANOTHER PROCESS'S WRITE in the middle of a run (the CLI refreshing its token, the statusline, the device agent, a
 *     worker thread) is seen by NONE of the run's later readers — before, some saw it and some did not; the next run sees it;
 *   - A READ AFTER A WRITE OF THIS PROCESS IN THE SAME RUN SEES THE WRITE, BY CONSTRUCTION: the memo is dropped WHOLE at
 *     any synchronous fs write this process makes under the watched folders, whoever makes it. Every path-writing Sync
 *     function of `fs` (WRITES — test-pool-pass-reads classes every Sync function of the RUNNING runtime as a read, a path
 *     write or a descriptor call, and an unclassed one is red) is wrapped ONCE PER PROCESS: the wrapper is found by a
 *     process-wide key (never by a mark on a function — the loop witness copies a wrapped function's own properties onto
 *     its own wrapper), and it drops the memo of EVERY copy of this module loaded in the process. A wrapper another module
 *     puts around it later (the loop witness re-installing) keeps it inside; one put on BEFORE the first watch and taken
 *     off after it (the boot trace's window) restores only while it is still the outermost, so the helper's wrappers stay
 *     (src/server/boot-trace.js; a child-process leg). THE HOLDERS BY DESIGN are three, each rowed with its undo by the
 *     suite's census of every site that assigns into fs: this helper (never undone), the loop witness (never undone) and
 *     the boot trace (its pass-through keeps the original inside the helper's chain for the hub's life); a fourth is red.
 *     No other module of the tree holds an fs write
 *     function from before the wrap (a census derived by search in the suite). A write through a DESCRIPTOR is seen too: a
 *     write-flagged open under a watched folder marks its descriptor until its closeSync, and every write through it drops
 *     the memo (FD_WRITES). This process writes nothing under the watched folders through a synchronous child (searched at
 *     the unit); its ASYNCHRONOUS writes (fs.promises, a callback) land on the thread pool — concurrent with the run, like
 *     another process's;
 *   - A LOOK-AGAIN READ — a check whose purpose is «look again before I write» (is the member still signed in before a
 *     billing link is written to it; is a row still not signed in before it is removed or handed to a sign-in) — calls
 *     forget(dir) first: it asks the mount itself, and its answer becomes the run's (src/accounts.js names each one; a folder
 *     it cannot NAME drops the whole run instead — dropRun());
 *   - A WRITE NO WRAPPER SEES (a worker's: the store writer's, which lands the usage readings) calls dropRun() at its
 *     hand-off and at its landing: every copy's memo goes;
 *   - NOT SEEN, and no writer does any of them today: a write to a PARENT of a watched folder (data/ itself renamed or
 *     removed); a second spelling of a folder watched before it existed (its realpath is taken only when it exists); a
 *     file: URL path, matched undecoded.
 *
 * NOTHING HAPPENS AT LOAD: requiring this module changes nothing — the FIRST watch() wraps the write functions. The harness
 * descriptor reaches this module, and the signed device agent's bundle and its worker threads load the descriptor: they
 * watch nothing, so their fs is byte-for-byte the runtime's (a leg in the suite). Class SHARED (fs/path only).
 *
 * A ROUND'S FILES ARE READ AHEAD, OFF THE LOOP (B-54e3, 主开发 r15710): a memo makes a file one ask, but that one ask still stood on
 * the loop, and on a disk that does not answer the hub stood with it. `lane()` below gives a round that begins of itself (a timer,
 * a kick) its answers from fs.promises, laid as the memo of the one synchronous run the round is; see READ AHEAD.
 *
 * Only paths under a watched folder are memoized; any other path is asked as it always was. `watch(dir)` is called by the
 * owners of those folders (accounts: subs + pool-links; the pool engine: the usage readings; the estimator: its anchors).
 * Gate: scripts/test-pool-pass-reads.mjs (the counting leg over a stand-in pool, today's asks as its RED control).
 */
const fs = require('fs');
const path = require('path');
const AGE = require('./kept-age.js');

const roots = new Set();
const flats = new Set();   // the roots whose files no link leads to and none of whose entries is a link (READ AHEAD: what a write there can make old is told by the path)
let run = null;   // Map «kind\0path» → {val, at} | {err, at} — the current synchronous run's answers; `at`: when the read that gave it began (begunAt)
const asked = new Map();   // «kind\0path» → when this process last asked it: what a lane's FIRST round reads ahead (READ AHEAD)
const ASKED_MOST = 4096;
let recorder = null;   // the lane whose round is running: its asks are what its next round reads ahead
const forThis = new WeakSet();   // the answers read ahead for a round that is somebody's press (`anew`): a look again in that round has been made by them

function watch(dir, { flat = false } = {}) {
  if (!dir) return;
  arm();
  const add = (r) => { roots.add(r); if (flat) flats.add(r); };
  try { add(path.resolve(String(dir))); } catch { }
  try { add(fs.realpathSync(String(dir))); } catch { }   // a data folder reached through a symlink is the same folder
}
/** `p` is under a folder this copy watches (the same test every ask makes — the suite derives the routed folders with it) */
function watched(p) {
  if (typeof p !== 'string' || !p || !roots.size) return false;
  const r = path.resolve(p);
  for (const root of roots) if (r === root || r.startsWith(root + path.sep)) return true;
  return false;
}
function scope() {
  if (!run) { run = new Map(); queueMicrotask(() => { run = null; }); }
  return run;
}
function noteAsk(k) {
  const t = Date.now();
  if (asked.size >= ASKED_MOST && !asked.has(k)) asked.clear();   // a bound, never met by one hub's files: a lane's first round then asks on the loop
  asked.set(k, t);
  if (recorder) recorder.set(k, t);
}
/** A LOOK ON WHAT THE HUB KNOWS (src/known-picture.js): while one runs — inside one synchronous run — every question of this module is its to answer,
 *  watched folder or not: the disk is not asked, and nothing is laid into the run's answers. → who answered before */
let by = null;
const answeredBy = (f) => { const was = by; by = f; return was; };
const onPicture = () => !!by;
/** WHICH FILES `fn` ASKS, from memory alone: every question of it is written down (it runs as a look does: no disk, no effect) → the keys for a lane's round of
 *  somebody's press (`ahead`'s `keys`). `got`: what that round has read so far; a question of that is answered, for a reader asks its second file only where the first
 *  one answered (a sign-in that reads as signed out hides that account's readings). What is not read yet is thrown as not known. While it runs `naming()` says so (an object of its
 *  own a naming, else null): what a reader builds of answers that may not all be there is kept by nobody */
let names = null;
function wouldAsk(fn, got = null) {
  const keys = new Set(), outer = names, was = answeredBy((kind, p) => {
    const k = kind + '\0' + path.resolve(String(p)), a = got && got.get(k); keys.add(k);
    if (!a) throw Object.assign(new Error('asked by name alone'), { code: 'EUNKNOWN' });
    if ('err' in a) throw a.err; return a.val;
  });
  names = {}; try { fn(); } catch { } finally { names = outer; answeredBy(was); }
  return [...keys];
}
const naming = () => names;
function ask(kind, p, fn) {
  if (by) return by(kind, p, fn);   // `fn`: this module's own road to the disk, for a decision that meets a question no keeper answers (known-picture.js decided)
  if (!watched(p)) return fn();
  const m = scope(), k = kind + '\0' + path.resolve(p);
  noteAsk(k);
  const hit = m.get(k);
  if (hit) { if ('err' in hit) throw hit.err; return hit.val; }
  const at = AGE.stamp(); let val;
  try { val = fn(); } catch (err) { m.set(k, { err, at }); throw err; }
  m.set(k, { val, at });
  return val;
}
/** WHEN THE READ BEGAN that gave this run its answer of `p` (a stamp, src/kept-age.js), or null: this run asked nothing of it, or a
 *  write of this process dropped it since, or a look on what is known runs (it read nothing). A round's files are read ahead of it (READ AHEAD, below), so an answer may be up to its bound
 *  older than the moment it is used — who keeps such an answer beyond the run keeps it with this start (the links' keeper) */
const begunAt = (kind, p) => { const a = !by && run && typeof p === 'string' && p ? run.get(kind + '\0' + path.resolve(p)) : null; return (a && a.at) || null; };

/** a file's text (utf-8) */
const readText = (p) => ask('text', p, () => fs.readFileSync(p, 'utf-8'));
/** a link's target. `spare` (row B-f8f8): what its asker keeps of it → { val } | { err } | null, see spares */
const readlink = (p, spare = null) => { if (spare) spares('link', p, spare); return ask('link', p, () => fs.readlinkSync(p)); };
/** A ROUND THAT IS THE FIRST TO ASK A FILE (READ AHEAD): it reads ahead what the rounds before it asked, so the link of a conversation that began since stood on
 *  the loop. What its asker keeps of it is laid as the run's answer, and the next round reads it ahead. Never outside a round, and not where this process wrote or a
 *  look-again was asked in the run (`again`): there the disk answers, as ever. No time of a read rides on such an answer (begunAt: null) */
function spares(kind, p, spare) {
  if (!recorder || by || !watched(p)) return;
  const m = scope(), k = kind + '\0' + path.resolve(p);
  const kept = m.again || m.has(k) ? null : spare();
  if (kept) m.set(k, 'err' in kept ? { err: kept.err, at: null } : { val: kept.val, at: null });
}
const lookAgain = () => { if (recorder) scope().again = true; };
/** an entry exists at `p` — answered by the SAME ask as its readlink (an entry that is not a link answers EINVAL: it exists —
 *  readlink(2) on Linux and macOS, the only platforms pools run on: poolSupported); any other failure is «no», as the lstat
 *  it replaces answered */
function entryExists(p) {
  try { readlink(p); return true; } catch (e) { return !!(e && e.code === 'EINVAL'); }
}
/** a file's stat (the shared Stats object: its readers read fields, never change it) — for a reader that wants only the
 *  signature (the estimator's anchor files: a read follows only when the signature moved) */
const stat = (p) => ask('stat', p, () => fs.statSync(p));
/** a folder's names (a copy: a caller may sort it) */
const readdir = (p) => ask('dir', p, () => fs.readdirSync(p)).slice();
/** a file's text AND its stat in ONE ask (one open; the stat and the read through its descriptor) — the credential file's
 *  readers want both (its facts, its mtime:size signature, its write time) */
function facts(p) {
  const f = ask('facts', p, () => {
    let fd;
    // a failure that is not «no such file» carries the file's stat when there is one, so a reader that told «unreadable,
    // written at T» from «missing» (src/login-state.js) — or kept a signature while the stat answered (the engine's
    // memberLoginState) — still can: the same answers as its own stat-then-read
    try { fd = fs.openSync(p, 'r'); } catch (e) { if (e && e.code !== 'ENOENT') { try { const st = fs.statSync(p); e.mtimeMs = st.mtimeMs; e.size = st.size; } catch { } } throw e; }
    try {
      let st;
      try { st = fs.fstatSync(fd); } catch (e) { try { const s2 = fs.statSync(p); e.mtimeMs = s2.mtimeMs; e.size = s2.size; } catch { } throw e; }
      try { return { text: fs.readFileSync(fd, 'utf-8'), mtimeMs: st.mtimeMs, size: st.size }; } catch (e) { e.mtimeMs = st.mtimeMs; e.size = st.size; throw e; }
    } finally { try { fs.closeSync(fd); } catch { } }
  });
  return { ...f };
}
/** a file's SIGNATURE ({mtimeMs, size}) — the answer of this run's content ask of it (facts) when there is one, so no new ask,
 *  else ONE stat, the run's answer from then on: never more than the release's lone stat (memberLoginState's cross-run
 *  signature). A content ask that failed with the file's stat attached answers with that stat; one without it throws its error */
function signature(p) {
  if (!by && run && watched(p)) {
    const f = run.get('facts\0' + path.resolve(p));
    if (f) {
      noteAsk('stat\0' + path.resolve(p));   // the question asked is the signature: the next round reads that ahead, not the whole file for it
      if (!('err' in f)) return { mtimeMs: f.val.mtimeMs, size: f.val.size };
      if (f.err && Number.isFinite(f.err.mtimeMs)) return { mtimeMs: f.err.mtimeMs, size: f.err.size };
      throw f.err;
    }
  }
  const st = stat(p);
  return { mtimeMs: st.mtimeMs, size: st.size };
}
/** A LOOK-AGAIN READ: forget what this run knows of `p` and of everything under it — the next ask of it asks the mount, and
 *  that answer is the run's from then on */
function forget(p) {
  if (typeof p !== 'string' || !p) return;
  if (by && by.again) by.again(path.resolve(p));   // a decision on what is known looks again at the disk too
  lookAgain();
  if (!run) return;
  const r = path.resolve(p);
  for (const [k, a] of [...run]) { if (forThis.has(a)) continue; const kp = k.slice(k.indexOf('\0') + 1); if (kp === r || kp.startsWith(r + path.sep)) run.delete(k); }   // (read for this very round, `anew`: it is that look)
}

// ── BY CONSTRUCTION: any synchronous write under a watched folder drops the run's memo whole ──
// THE PATH WRITES of fs's Sync functions, with their path positions (a write through a descriptor names no path: its
// write-flagged open marks the descriptor — FD_WRITES below). The suite's ratchet classes every Sync function of the
// running runtime against these tables.
const WRITES = Object.freeze({
  writeFileSync: [0], appendFileSync: [0], renameSync: [0, 1], copyFileSync: [1], cpSync: [1], symlinkSync: [1], linkSync: [1],
  unlinkSync: [0], rmSync: [0], rmdirSync: [0], mkdirSync: [0], mkdtempSync: [0], mkdtempDisposableSync: [0], truncateSync: [0],
  utimesSync: [0], lutimesSync: [0], chmodSync: [0], chownSync: [0], lchownSync: [0], openSync: [0],
});
const C = fs.constants || {};
const WRITE_BITS = (C.O_WRONLY || 0) | (C.O_RDWR || 0) | (C.O_CREAT || 0) | (C.O_TRUNC || 0) | (C.O_APPEND || 0);
const openWrites = (flags) => (flags == null ? false : typeof flags === 'number' ? (flags & WRITE_BITS) !== 0 : /[wa+]/.test(String(flags)));
const pathOf = (p) => (typeof p === 'string' ? p : Buffer.isBuffer(p) ? p.toString() : p instanceof URL ? p.pathname : null);
// THE DESCRIPTOR WRITES: a write-flagged open under a watched folder keeps its descriptor (process-wide) until its closeSync;
// a write through it — these, and a writeFileSync / appendFileSync handed it — drops the memo as a path write does
const FD_WRITES = Object.freeze(['writeSync', 'writevSync', 'ftruncateSync', 'futimesSync', 'fchmodSync', 'fchownSync']);
/** THIS copy, as the process-wide wrappers see it */
const self = { touches: (p) => watched(p), clear: () => { if (run) run.clear(); if (by && by.wrote) by.wrote(); } };
self.wrote = (paths, read = true) => { lookAgain(); if (read) wroteUnderRead(paths); };   // READ AHEAD: what a write of this process makes old in the read that is out now
// ONE wrapper per write function per PROCESS, found by a process-wide key; a write any copy watches drops EVERY copy's memo.
// Installed by the first watch() of any copy — never by a require.
const KEY = Symbol.for('vibespace.run-reads.writes');
let armed = false;
function arm() {
  if (armed) return;
  armed = true;
  const G = globalThis[KEY] || (globalThis[KEY] = { copies: new Set(), installed: new Map(), fds: new Set(), fdPaths: new Map() });
  G.copies.add(self);
  const clearAll = (paths) => { for (const c of G.copies) { try { c.clear(); } catch { } try { if (c.wrote) c.wrote(paths); } catch { } } };
  const fdPath = (fd) => { const p = G.fdPaths && G.fdPaths.get(fd); return p ? [p] : null; };
  const touched = (p) => { for (const c of G.copies) { try { if (c.touches(p)) return true; } catch { } } return false; };
  const install = (name, make) => {
    if (G.installed.has(name)) return 0;
    const orig = fs[name];
    if (typeof orig !== 'function') return 0;
    const w = make(orig);
    for (const k of Reflect.ownKeys(orig)) if (!Object.prototype.hasOwnProperty.call(w, k)) { try { Object.defineProperty(w, k, Object.getOwnPropertyDescriptor(orig, k)); } catch { } }
    fs[name] = w;
    G.installed.set(name, w);
    return 1;
  };
  let n = 0;
  for (const name of Object.keys(WRITES)) {
    n += install(name, (orig) => function (...a) {
      let hit = false, paths = null;
      if (name !== 'openSync' || openWrites(a[1])) {
        if ((name === 'writeFileSync' || name === 'appendFileSync') && typeof a[0] === 'number') { hit = G.fds.has(a[0]); if (hit) paths = fdPath(a[0]); }
        else { for (const i of WRITES[name]) { const p = pathOf(a[i]); if (p && touched(p)) { hit = true; break; } } if (hit) paths = WRITES[name].map((i) => pathOf(a[i])).filter(Boolean); }
      }
      if (hit) clearAll(paths);
      const out = orig.apply(this, a);
      if (hit && name === 'openSync' && typeof out === 'number') { G.fds.add(out); if (G.fdPaths) G.fdPaths.set(out, paths[0]); }
      return out;
    });
  }
  for (const name of FD_WRITES) n += install(name, (orig) => function (...a) { if (G.fds.has(a[0])) clearAll(fdPath(a[0])); return orig.apply(this, a); });
  n += install('closeSync', (orig) => function (...a) { G.fds.delete(a[0]); if (G.fdPaths) G.fdPaths.delete(a[0]); return orig.apply(this, a); });
  if (n) { try { require('module').syncBuiltinESMExports(); } catch { } }   // an ESM `import { writeFileSync } from 'fs'` sees the wrapper too
}
/** A WRITE NO WRAPPER SEES (a worker's, at its hand-off and at its landing; one of this process's own through fs.promises, at its
 *  landing): every copy's memo goes. `paths`: where it wrote, so that a round's read that is out asks only those again (READ AHEAD); none: anywhere.
 *  `read: false` — a hand-off after which the file still shows the older text, and whoever reads that gets the text in hand for it (the usage readings: their
 *  holder's `told`): a round's read that is out stays whole, and only the landing makes it ask again (主开发 r18975) */
function dropRun(paths = null, { read = true } = {}) {
  const G = globalThis[KEY];
  if (G) for (const c of G.copies) { try { c.clear(); } catch { } try { if (c.wrote) c.wrote(paths, read); } catch { } }
  self.clear();
  self.wrote(paths, read);
}

// ── READ AHEAD: a round's files off the loop (B-54e3, 主开发 r15710) ──
// THE LAW: a round that begins of itself (a timer, a kick, a turn's end) asks its files OFF the loop, right before it decides,
// and decides in ONE synchronous run on those answers. It is the same run it always was: the same readers, one consistent
// picture, no turn of the loop between the first look and the last act.
//   - WHAT IS READ AHEAD: what the lane's rounds before asked (each ask while a round of it runs is noted), kept for KEEP_MS and
//     at least three rounds since it was last asked; the lane's first round takes what this process asked in that time. A file no
//     round asked before (a new member, a new conversation's link) is asked on the loop, once, as before: the round after has it.
//   - NEVER AN OLD ANSWER FOR A NEW ONE: each round reads everything again, so a decision's facts are as old as the read took. A
//     write of THIS process during the read drops what it can make old (`stale`), which is read again, at most twice more; what
//     then still has no answer is asked in the run itself. A write by a worker or another process during the read is seen by
//     some of it, as it was by a synchronous run.
//   - ONE READ AT A TIME for all rounds, of AT_ONCE calls at most: a disk that does not answer costs that many threads of
//     the pool (the hub's holds 32: server.js), whatever waits. What somebody pressed (a lane with `places`: a start, row B-04b2) stands in no round's line: so many of
//     it read at once, beside the rounds and beside each other, of AT_ONCE calls each.
//   - A BOUND: past `waitMs` the round is LEFT OUT (`ran: false`), said once by the lane's word and once when the files answer
//     again. Nothing is decided on half a picture, and no round waits longer than its bound behind another. What it had read goes with
//     it (a sign-in file's text is kept no longer than its round), also while a call that never came back is still out.
const KEEP_MS = 10 * 60e3;
const ROUND_WAIT_MS = 10e3;
const AT_ONCE = 4;
const NAMED_MOST = 8;   // how often a round's own naming may bring a file it did not name before
const readings = new Set();   // the reads that are out now: { got: Map «key → answer», now: Set of the keys being read, torn: those of them a write met }
/** so many at once, the others in the order they came. → (work) → its end */
function places(n) {
  let free = n; const waits = [];
  return async (work) => { if (free > 0) { free--; await null; } else await new Promise((r) => waits.push(r)); try { return await work(); } finally { const next = waits.shift(); if (next) next(); else free++; } };
}
const line = places(1);   // the rounds': one read after another

/** each question's asynchronous form — the same answer and the same error as its synchronous one above */
const OFF = {
  text: (p, fsp) => fsp.readFile(p, 'utf-8'),
  link: (p, fsp) => fsp.readlink(p),
  stat: (p, fsp) => fsp.stat(p),
  dir: (p, fsp) => fsp.readdir(p),
  facts: async (p, fsp) => {
    let fh;
    try { fh = await fsp.open(p, 'r'); } catch (e) { if (e && e.code !== 'ENOENT') { try { const st = await fsp.stat(p); e.mtimeMs = st.mtimeMs; e.size = st.size; } catch { } } throw e; }
    try {
      let st;
      try { st = await fh.stat(); } catch (e) { try { const s2 = await fsp.stat(p); e.mtimeMs = s2.mtimeMs; e.size = s2.size; } catch { } throw e; }
      try { return { text: await fh.readFile('utf-8'), mtimeMs: st.mtimeMs, size: st.size }; } catch (e) { e.mtimeMs = st.mtimeMs; e.size = st.size; throw e; }
    } finally { try { await fh.close(); } catch (e) { sayClose(e); } }
  },
};
let closeSaid = false;
/** a file read whole and then not closed cleanly: its answer stands (nothing was written through it), the failure said once a life */
function sayClose(e) { if (closeSaid) return; closeSaid = true; console.warn('[read-ahead] a file read for a round was not closed cleanly:', (e && e.code) || 'error'); }
const keyPath = (k) => k.slice(k.indexOf('\0') + 1);
/** a path's place in a flat folder («» = the folder itself), null outside them */
function flatPlace(r) {
  for (const root of flats) { const under = root + path.sep; if (r === root) return ''; if (r.startsWith(under)) return r.slice(under.length); }
  return null;
}
/** can a write at `paths` (null = not known where) make the answer of `k` old? In a flat folder: the file itself, what is under
 *  it, the folder's own names. Outside: a link may lead from any of those folders into another, so every answer outside is old. */
function stale(k, paths) {
  if (!paths) return true;
  const a = flatPlace(keyPath(k));
  for (const p of paths) {
    const w = flatPlace(path.resolve(p));
    if (w === null || a === null) { if (w === a) return true; continue; }
    const up = path.dirname(w);
    if (w === '' || a === w || a.startsWith(w + path.sep) || a === (up === '.' ? '' : up)) return true;
  }
  return false;
}
function wroteUnderRead(paths) {
  for (const rd of readings) {
    for (const k of [...rd.got.keys()]) if (stale(k, paths)) rd.got.delete(k);
    for (const k of rd.now) if (stale(k, paths)) rd.torn.add(k);   // the write is applied after this call: what a call under way sees is not known
  }
}
/** read `want` off the loop, then `land(answers)` in the SAME synchronous stretch as the last answer; null past the bound. `want`: the keys, or a function that names
 *  them anew on what is read so far (wouldAsk), until it names nothing new; `inLine`: whose place it takes */
function readAhead(want, waitMs, fsp, land, inLine = line) {
  return new Promise((resolve, reject) => {
    let over = false, timer = null, rd = null;
    timer = setTimeout(() => { over = true; if (rd) rd.got.clear(); resolve(null); }, waitMs);
    if (timer && timer.unref) timer.unref();
    inLine(async () => {
      if (over) return;
      rd = { got: new Map(), now: new Set(), torn: new Set() }; readings.add(rd); const met = new Set();
      try {
        for (let named = 0, again = 0; ;) {
          const todo = (typeof want === 'function' ? want(rd.got) : want).filter((k) => !rd.got.has(k));
          if (!todo.length) break;
          if (todo.some((k) => !met.has(k))) { if (++named > NAMED_MOST) break; } else if (++again > 2) break;
          for (const k of todo) met.add(k);
          await Promise.all(Array.from({ length: Math.min(AT_ONCE, todo.length) }, async () => {
            while (todo.length && !over) {
              const k = todo.shift();
              rd.now.add(k);
              const at = AGE.stamp(); let a;
              try { a = { val: await OFF[k.slice(0, k.indexOf('\0'))](keyPath(k), fsp), at }; } catch (err) { a = { err, at }; }
              rd.now.delete(k);
              if (!rd.torn.delete(k) && !over) rd.got.set(k, a);
            }
          }));
          if (over) return;
        }
      } finally { readings.delete(rd); }
      over = true; clearTimeout(timer);
      resolve({ value: land(rd.got) });
    }).catch((e) => { over = true; clearTimeout(timer); reject(e); });   // what the round threw; the line goes on
  });
}
/** is a read ahead out now? The beat over the pools' links comes a second later then (src/server/pool-links-beat.js) */
const readingAhead = () => readings.size > 0;
/** A LANE of rounds that read ahead (rounds that ask about the same files share one). `ahead(fn)` answers { ran: true, value: fn's
 *  answer } or { ran: false }; what `fn` throws is thrown. `roundWord` is the code's own word for the round in the journal — never a person's word.
 *  `texts` = the round names its files itself: exactly those texts are read ahead, nothing the lane or the process asked before (U1b). `keys`: the same, of any kind, or a function that names them on what is read so far (wouldAsk).
 *  `anew`: the round is somebody's press, and its files are read for it: a look again inside it (`forget`) is answered by that read, not by the disk on the loop. `waitMs`: this round's own bound. The lane's `places`: so many of
 *  its rounds read at once, in no other round's line */
function lane(roundWord, { waitMs = ROUND_WAIT_MS, log = (m) => console.warn(m), fsp = fs.promises, places: own = 0 } = {}) {
  const inLine = own ? places(own) : line;
  const mine = new Map();   // «kind\0path» → when a round of this lane last asked it
  const rounds = [];        // when its last three rounds ran
  let missed = 0;
  async function ahead(fn, { texts = null, keys = null, anew = false, waitMs: most = waitMs } = {}) {
    const kept = Date.now() - KEEP_MS, old = Math.min(kept, rounds.length < 3 ? -Infinity : rounds[0]);
    for (const [k, at] of mine) if (at < old) mine.delete(k);
    const want = keys || (texts ? texts.map((p) => 'text\0' + path.resolve(p)) : null) || (rounds.length ? [...mine.keys()] : [...asked].filter(([, at]) => at >= kept).map(([k]) => k));
    const r = await readAhead(want, most, fsp, (got) => {
      if (missed) { log(`[read-ahead] ${roundWord}: its files answer again (rounds left out: ${missed})`); missed = 0; }
      const m = scope();
      for (const [k, a] of got) if (anew || !m.has(k)) { if (anew) forThis.add(a); m.set(k, a); }
      const was = recorder; recorder = mine;
      rounds.push(Date.now()); if (rounds.length > 3) rounds.shift();
      try { return fn(); } finally { recorder = was; }
    }, inLine);
    if (r) return { ran: true, value: r.value };
    if (++missed === 1) log(`[read-ahead] ${roundWord}: its files did not answer within ${Math.round(most / 1000)} s — this round is left out, nothing was decided; said again when a round has its files`);
    return { ran: false };
  }
  return { ahead, asks: () => [...mine.keys()] };
}

module.exports = { watch, watched, wouldAsk, naming, readText, readlink, entryExists, readdir, facts, stat, signature, begunAt, readingAhead, answeredBy, onPicture, forget, dropRun, lane, WRITES, FD_WRITES };
