'use strict';
/**
 * THE RESCUE's WORKER (主开发 r10041 line 7 / r10125, lane bl-scratch): a person's Rescue of a transcript never holds the hub's loop.
 * The release made its backup with ONE synchronous copy of the whole file (hundreds of MB: every person's hub frozen for it), and its
 * existence check, stats, rename and chmod on the loop too. Here, on a pool of ONE worker of its own (src/transcript-service.js
 * rescuePool — never the transcript pool, whose memory of a file's deadline (B-422c / B-23e5) would read a long copy's bound as that
 * file's hang and refuse the person's history reads of it), three ops:
 *   ownOpen  — the hub's OWN opens of the file, told apart by the kernel's record of each open (/proc/self/fdinfo «flags»: read only,
 *              or for writing); where it cannot tell (no /proc, a record it cannot read, none found though fuser named the hub) it says
 *              so — the caller then counts the hub as a holder (r10125 (i))
 *   backup   — the leftovers of a rescue that never ended (a hub ended in the middle) removed BY THEIR NAMES first (r10125 (ii)); then
 *              the copy, in pieces, to a staged name, synced, then given its name (never over a name that stands); past its bound by
 *              size, or a fault (a full disk: ENOSPC), the stage removed and the fault thrown with its code (r10125 (iv))
 *   swap     — THE WHOLE-BYTES LAW (r7308) at the swap itself: the file still the size (and the file) the rescue began with; the temp
 *              synced (B-ddf3), renamed over the transcript, its mode, its new size
 * 主开发 r10792 P1 — NOTHING OF A RESCUE AGAINST THE TRANSCRIPT's FOLDER RUNS ON THE HUB's SHARED FILE POOL: on a dead folder a call there
 * holds one of the hub's shared threads for as long as the folder does not answer, whatever a race said. So three ops more, each this
 * thread's own blocking calls (a dead folder holds THIS thread, which the pool ends at its deadline and counts until it exits):
 *   look     — the file's size and identity (the rescue's first look; the late look, L3), its temp's too
 *   rewrite  — the rewrite itself (the line carry of src/line-bound.js, the same stub words) into the rescue's OWN temp (R1: its name
 *              is its own, opened `wx`: no late step of an ended rescue can open or cut the temp of the next one)
 *   remove   — every removal, each name said: removed, already gone, or its fault
 * L1 — A STEP THAT RETURNS AFTER ITS BOUND GOES NO FURTHER: the hub hands each step one shared word («this rescue was ended»), set at
 * the step's bound before the pool ends this thread; the swap reads it as the LAST thing before its rename (the backup before its name,
 * the rewrite at each piece) — by the code, never by how a runtime happens to stop a thread
 * The hub's checkout ships this file; the device agent's bundle does not (src/hub-pool.js: the pool is built only where it stands).
 */
const fs = require('fs');
const path = require('path');
const { isMainThread, parentPort } = require('worker_threads');
const { lineCarry, LINE_BOUND } = require('./line-bound.js');   // 主开发 r10792 P1: the rescue's line road (the one carry, its one number)

const PIECE = 4 * 1024 * 1024;
const PACE_MAX_MS = 1000;   // a suite's pace between pieces (its seam), never more — no hub a person runs passes one
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const coded = (message, code, extra = {}) => Object.assign(new Error(message), { code }, extra);
const pause = (ms) => { if (ms > 0) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(PACE_MAX_MS, ms)); } catch { } } };
const HOLD_MAX_MS = 5000;   // a suite's held sync (its seam: a disk that answers late), never more
/** 主开发 r10792 L1: the shared word — set by the hub at a step's bound (`ended`: a SharedArrayBuffer of one Int32) */
const endedNow = (sab) => { try { return !!sab && Atomics.load(new Int32Array(sab), 0) === 1; } catch { return false; } };
const endedHere = (stage) => coded('this rescue was ended at its bound — this step goes no further', 'RESCUE_ENDED', { stage });

/** the names a rescue of `fp` that never ended leaves beside it: its temp, and a backup still STAGED. A finished backup
 *  (`<name>.pre-rescue-<ms>`) is the person's and is never one of them */
function leftoverNames(fp, names) {
  const base = path.basename(fp), stage = new RegExp(`^${esc(base)}\\.pre-rescue-\\d+\\.stage$`), own = new RegExp(`^${esc(base)}\\.rescue-tmp-\\d+$`);
  return names.filter((n) => n === `${base}.rescue-tmp` || own.test(n) || stage.test(n));   // r10792 R1: a rescue's temp has a name of its own (and a hub before it: the one shared name)
}

function ownOpen({ fp }) {
  let st = null;
  try { st = fs.statSync(fp); } catch (e) { return { result: { known: false, why: `the file could not be read (${e.code || e.message})`, read: 0, write: 0 } }; }
  let fds = null;
  try { fds = fs.readdirSync('/proc/self/fd'); } catch (e) { return { result: { known: false, why: 'this machine keeps no record of its open files (/proc)', read: 0, write: 0 } }; }
  let read = 0, write = 0, unread = 0;
  for (const fd of fds) {
    let s = null; try { s = fs.statSync(`/proc/self/fd/${fd}`); } catch { continue; }   // closed meanwhile (this listing's own descriptor too)
    if (s.dev !== st.dev || s.ino !== st.ino) continue;
    let flags = null;
    try { const m = /^flags:\s*([0-7]+)\s*$/m.exec(fs.readFileSync(`/proc/self/fdinfo/${fd}`, 'utf8')); flags = m ? parseInt(m[1], 8) : null; } catch { flags = null; }
    if (flags == null) unread++;
    else if ((flags & 3) === 0) read++;   // O_RDONLY
    else write++;                          // O_WRONLY / O_RDWR
  }
  if (unread) return { result: { known: false, why: 'the record of one of its opens could not be read', read, write } };
  if (!read && !write) return { result: { known: false, why: 'none of its opens was found (it may have just ended)', read, write } };
  return { result: { known: true, read, write } };
}

function backup({ fp, to, boundMs, piece = PIECE, paceMs = 0, ended = null }) {
  const dir = path.dirname(fp);
  let names = [];
  try { names = fs.readdirSync(dir); } catch { names = []; }
  const cleared = [], kept = [];   // a leftover that cannot be removed is said, never a refusal: this rescue's own names are its own
  for (const n of leftoverNames(fp, names)) { try { fs.unlinkSync(path.join(dir, n)); cleared.push(n); } catch (e) { if (e.code !== 'ENOENT') kept.push(`${n}: ${e.code || e.message}`); } }
  const stage = `${to}.stage`, t0 = Date.now(), size = Math.max(64 * 1024, Math.min(PIECE, Number(piece) || PIECE));
  let src = null, out = null, copied = 0, at = null;
  const closeFaults = [];   // a close that failed is SAID (the hub logs it with the rescue): never swallowed
  try {
    src = fs.openSync(fp, 'r');
    const s0 = fs.fstatSync(src);
    at = { size: s0.size, dev: s0.dev, ino: s0.ino };
    out = fs.openSync(stage, 'wx', 0o600);
    const buf = Buffer.allocUnsafe(size);
    for (;;) {
      const n = fs.readSync(src, buf, 0, size, copied);
      if (n === 0) break;
      let w = 0;
      while (w < n) w += fs.writeSync(out, buf, w, n - w, copied + w);
      copied += n;
      pause(paceMs);
      if (Date.now() - t0 >= boundMs) throw coded(`its backup was not copied within its bound (${copied} of ${at.size} bytes in ${Math.round(boundMs / 1000)} s)`, 'RESCUE_BOUND', { stage: 'copy' });
    }
    // 主开发 r10557 R2: THE BACKUP IS WHOLE BY ITS COUNT — a copy that ended short of the size it read at its start is a failed backup
    if (copied < at.size) throw coded(`its backup was copied short (${copied} of ${at.size} bytes)`, 'RESCUE_SHORT', { stage: 'copy' });
    try { fs.fsyncSync(out); } catch (e) { e.stage = 'sync'; throw e; }   // B-ddf3: its bytes on disk before its name points at them
    fs.closeSync(out); out = null;
    if (endedNow(ended)) throw endedHere('name');   // r10792 L1: a copy that answers after its bound never names its stage
    try { fs.linkSync(stage, to); fs.unlinkSync(stage); }   // its name, never over one that stands (link(2) refuses a name that stands)
    catch (e) {
      if (!['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EMLINK'].includes(e.code)) throw e;
      if (fs.existsSync(to)) throw coded(`its backup's name stands already (${path.basename(to)})`, 'EEXIST', { stage: 'name' });   // a disk with no hard links: the test, then rename(2)
      fs.renameSync(stage, to);
    }
    return { result: { at, copied, cleared, kept, ms: Date.now() - t0, closeFaults } };
  } catch (e) {
    if (out != null) { try { fs.closeSync(out); } catch (ce) { closeFaults.push(`its staged backup: ${ce.code || ce.message}`); } }
    try { fs.unlinkSync(stage); } catch { }
    if (!e.stage) e.stage = 'copy';
    e.copied = copied; e.cleared = cleared; e.closeFaults = closeFaults;
    throw e;
  } finally { if (src != null) { try { fs.closeSync(src); } catch (ce) { closeFaults.push(`the transcript: ${ce.code || ce.message}`); } } }
}

function swap({ fp, tmp, at, ended = null, holdSyncMs = 0 }) {
  const closeFaults = [];
  // r10792: a step that goes no further removes its OWN temp (the rescue's name: never another's) — its fault said with it
  const drop = (e) => { try { fs.unlinkSync(tmp); e.tmpGone = true; } catch (ue) { e.tmpGone = ue.code === 'ENOENT'; } e.closeFaults = closeFaults; return e; };
  let h = null;
  try { h = fs.openSync(tmp, 'r+'); fs.fsyncSync(h); } catch (e) { e.stage = 'sync'; throw drop(e); } finally { if (h != null) { try { fs.closeSync(h); } catch (ce) { closeFaults.push(`the rewritten transcript: ${ce.code || ce.message}`); } } }
  if (holdSyncMs > 0) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(HOLD_MAX_MS, holdSyncMs)); } catch { } }   // a suite's seam: the sync answering late
  // 主开发 r10557 R1: THE LAST LOOK IS THE LAST THING BEFORE THE RENAME — after the temp's sync (lines a writer appends during a long sync on a
  // network folder would be replaced and in no backup): the file still the size it began with, and still that file
  let st = null;
  try { st = fs.statSync(fp); } catch (e) { throw drop(coded(`the file is gone (${e.code || e.message})`, 'RESCUE_MOVED', { stage: 'law', sizeNow: -1 })); }
  if (st.size !== at.size || st.ino !== at.ino || st.dev !== at.dev) throw drop(coded(st.ino !== at.ino || st.dev !== at.dev ? 'the file was replaced meanwhile' : `the file is ${st.size} bytes now`, 'RESCUE_MOVED', { stage: 'law', sizeNow: st.size }));
  // 主开发 r10792 L1: THE SHARED WORD, READ AS THE LAST THING BEFORE THE RENAME — a sync or a look that answered after the step's bound (the
  // hub set the word there, before the pool ended this thread) never goes on to the rename. What is left is the rename call itself, in
  // flight when the folder dies: it lands when the folder answers (said on the card, L2)
  if (endedNow(ended)) throw drop(endedHere('word'));
  try { fs.renameSync(tmp, fp); } catch (e) { e.stage = 'rename'; throw drop(e); }
  try { fs.chmodSync(fp, 0o600); } catch { }
  let after = -1; try { after = fs.statSync(fp).size; } catch { after = -1; }
  return { result: { sizeAfter: after, closeFaults } };
}

/** 主开发 r10792 P1: THE FIRST LOOK and THE LATE LOOK (L3) — the file's size and identity, its temp's too (null: not there) */
function look({ fp, tmp = null }) {
  const id = (p) => { try { const s = fs.statSync(p); return { size: s.size, dev: s.dev, ino: s.ino }; } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw e; } };
  return { result: { at: id(fp), tmp: tmp ? id(tmp) : null } };
}

/** 主开发 r10792 P1: EVERY REMOVAL of a rescue — each name said: removed, already gone, or its fault */
function remove({ names = [] }) {
  const removed = [], gone = [], faults = [];
  for (const p of names) { try { fs.unlinkSync(p); removed.push(path.basename(p)); } catch (e) { if (e.code === 'ENOENT') gone.push(path.basename(p)); else faults.push(`${path.basename(p)}: ${e.code || e.message}`); } }
  return { result: { removed, gone, faults } };
}

/** 主开发 r10792 P1: THE REWRITE on this thread — the transcript read in pieces through the one line carry (src/line-bound.js), each line
 *  written back byte for byte or, past the threshold, stubbed (the same words as the hub's release road), into the rescue's OWN temp
 *  (`wx`: a name that stands is never opened). The shared word is read at every piece (L1). A fault removes its own temp and is thrown
 *  with its side (read / write); nothing to replace removes the temp and the backup it was handed. `fault`: a suite's seam (a read or
 *  a write that fails past N bytes) */
const READ_PIECE = 64 * 1024;
function rewrite({ fp, tmp, at, backupName = '', backup: backupPath = null, maxLineBytes = 1024 * 1024, lineBound = null, ended = null, fault = null, paceMs = 0 }) {
  let src = null, out = null, made = false, pos = 0, written = 0;
  const closeFaults = [];
  let lines = 0, replaced = 0, skipped = 0;
  const notRead = { records: 0, bytes: 0 };
  const carry = lineCarry({ bound: lineBound == null ? LINE_BOUND : lineBound });
  const NL = Buffer.from('\n'), day = new Date().toISOString().slice(0, 10);
  const put = (b) => {
    const buf = Buffer.isBuffer(b) ? b : Buffer.from(b);
    if (fault && fault.side === 'write' && written + buf.length > fault.at) throw coded(`${fault.code || 'ENOSPC'}: the disk refused this write (the suite's seam)`, fault.code || 'ENOSPC', { stage: 'write' });
    let w = 0;
    try { while (w < buf.length) w += fs.writeSync(out, buf, w, buf.length - w); } catch (e) { e.stage = 'write'; throw e; }
    written += buf.length;
  };
  const one = (f) => {
    lines++;
    if (f.over) { notRead.records++; notRead.bytes += f.bytes; return; }   // past the line bound: removed whole, never read
    if (f.line.length <= maxLineBytes) { put(Buffer.concat([f.line, NL])); return; }
    const line = f.line.toString('utf8');
    // r9291 (1): THE THRESHOLD KEEPS THE RELEASE's MEANING — readline counted CHARACTERS (a line of at most three times the bytes, within it in
    // characters, is written back byte for byte)
    if (f.line.length <= 3 * maxLineBytes && line.length <= maxLineBytes) { put(Buffer.concat([f.line, NL])); return; }
    let stubbed = null;
    try {
      const d = JSON.parse(line);
      if (d && d.message && d.message.content !== undefined) {
        d.message.content = [{ type: 'text', text: `[rescued ${day}: an oversized ${Math.round(line.length / 1048576)}MB record was removed from this message — it broke resume and the history view. Full original preserved next to the transcript as ${backupName}]` }];
        stubbed = JSON.stringify(d);
        JSON.parse(stubbed); // the ONLY rewritten bytes — must be valid
      }
    } catch { /* unparseable monster — drop below */ }
    if (stubbed) { replaced++; put(stubbed + '\n'); }
    else { skipped++; } // oversized AND unparseable/shape-unknown: dropping is safer than keeping poison
  };
  try {
    try { src = fs.openSync(fp, 'r'); } catch (e) { e.stage = 'read'; throw e; }
    const s0 = fs.fstatSync(src);
    if (at && (s0.dev !== at.dev || s0.ino !== at.ino)) throw coded('the file was replaced meanwhile', 'RESCUE_MOVED', { stage: 'law', sizeNow: s0.size });
    try { out = fs.openSync(tmp, 'wx', 0o600); made = true; } catch (e) { e.stage = 'write'; throw e; }
    const t0 = fs.fstatSync(out), tmpId = { dev: t0.dev, ino: t0.ino };
    for (;;) {
      if (endedNow(ended)) throw endedHere('rewrite');
      if (fault && fault.side === 'read' && pos >= fault.at) throw coded(`${fault.code || 'EIO'}: i/o error, read (the suite's seam)`, fault.code || 'EIO', { stage: 'read' });
      const buf = Buffer.allocUnsafe(READ_PIECE);   // a piece of its own: the carry may hand back a slice of it
      let n = 0;
      try { n = fs.readSync(src, buf, 0, READ_PIECE, pos); } catch (e) { e.stage = 'read'; throw e; }
      if (n === 0) break;
      const facts = carry.push(n === READ_PIECE ? buf : buf.subarray(0, n), pos);
      pos += n;
      for (const f of facts) one(f);
      pause(paceMs);
    }
    for (const f of carry.end()) one(f);   // the last line with no line end: the file's end ends it (the rescue refuses a written file)
    const shut = out; out = null;   // its number given up BEFORE its close: never closed twice (the fault road reads `out`)
    try { fs.closeSync(shut); } catch (ce) { closeFaults.push(`the rewritten transcript: ${ce.code || ce.message}`); }
    // r7308 THE WHOLE-BYTES LAW: the bytes it carried are the size the rescue began with, or nothing is replaced
    if (at && pos !== at.size) throw coded(`read ${pos} of ${at.size} bytes`, 'RESCUE_SHORT_READ', { stage: 'law' });
    if (!replaced && !skipped && !notRead.records) {   // nothing to replace: its temp and the backup it was handed go (the release's road)
      try { fs.unlinkSync(tmp); } catch { }
      made = false;
      // r10990 W2: the word read BEFORE the backup goes — a rewrite that answers after its bound keeps the backup its late word names
      const late = endedNow(ended);
      if (backupPath && !late) { try { fs.unlinkSync(backupPath); } catch { } }
      return { result: { nothing: true, lines, replaced, skipped, notRead, bytesRead: pos, closeFaults, ...(late ? { backupKept: true } : {}) } };
    }
    return { result: { lines, replaced, skipped, notRead, bytesRead: pos, tmpId, closeFaults } };
  } catch (e) {
    if (out != null) { try { fs.closeSync(out); } catch (ce) { closeFaults.push(`the rewritten transcript: ${ce.code || ce.message}`); } }
    if (made) { try { fs.unlinkSync(tmp); } catch { } }
    if (!e.stage) e.stage = 'read';
    e.bytesRead = pos; e.closeFaults = closeFaults;
    throw e;
  } finally { if (src != null) { try { fs.closeSync(src); } catch (ce) { closeFaults.push(`the transcript: ${ce.code || ce.message}`); } } }
}

const OPS = { ownOpen, backup, swap, look, remove, rewrite };
function runOp(op, payload = {}) {
  const f = OPS[op];
  if (!f) throw coded('unknown rescue op: ' + op, 'EBADOP');
  return f(payload || {});
}

if (!isMainThread && parentPort) {
  const { answerMemory } = require('./worker-memory.js');
  parentPort.on('message', (msg) => {
    if (answerMemory(msg, parentPort)) return; // the memory census (src/worker-memory.js)
    const { id, op, payload } = msg || {};
    try { parentPort.postMessage({ id, ok: true, result: runOp(op, payload).result }); }
    catch (e) { parentPort.postMessage({ id, ok: false, error: { message: e.message, code: e.code, params: { stage: e.stage || null, sizeNow: e.sizeNow == null ? null : e.sizeNow, copied: e.copied || 0, cleared: e.cleared || [], closeFaults: Array.isArray(e.closeFaults) ? e.closeFaults : [], bytesRead: e.bytesRead == null ? null : e.bytesRead, tmpGone: e.tmpGone == null ? null : !!e.tmpGone } } }); }   // the fault's parts cross the thread as parts (src/safe-fs.js reads `params`)
  });
}

module.exports = { runOp, leftoverNames, PIECE };
