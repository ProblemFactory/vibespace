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
 * The hub's checkout ships this file; the device agent's bundle does not (src/hub-pool.js: the pool is built only where it stands).
 */
const fs = require('fs');
const path = require('path');
const { isMainThread, parentPort } = require('worker_threads');

const PIECE = 4 * 1024 * 1024;
const PACE_MAX_MS = 1000;   // a suite's pace between pieces (its seam), never more — no hub a person runs passes one
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const coded = (message, code, extra = {}) => Object.assign(new Error(message), { code }, extra);
const pause = (ms) => { if (ms > 0) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(PACE_MAX_MS, ms)); } catch { } } };

/** the names a rescue of `fp` that never ended leaves beside it: its temp, and a backup still STAGED. A finished backup
 *  (`<name>.pre-rescue-<ms>`) is the person's and is never one of them */
function leftoverNames(fp, names) {
  const base = path.basename(fp), stage = new RegExp(`^${esc(base)}\\.pre-rescue-\\d+\\.stage$`);
  return names.filter((n) => n === `${base}.rescue-tmp` || stage.test(n));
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

function backup({ fp, to, boundMs, piece = PIECE, paceMs = 0 }) {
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

function swap({ fp, tmp, at }) {
  let h = null; const closeFaults = [];
  try { h = fs.openSync(tmp, 'r+'); fs.fsyncSync(h); } catch (e) { e.stage = 'sync'; e.closeFaults = closeFaults; throw e; } finally { if (h != null) { try { fs.closeSync(h); } catch (ce) { closeFaults.push(`the rewritten transcript: ${ce.code || ce.message}`); } } }
  // 主开发 r10557 R1: THE LAST LOOK IS THE LAST THING BEFORE THE RENAME — after the temp's sync (lines a writer appends during a long sync on a
  // network folder would be replaced and in no backup): the file still the size it began with, and still that file
  let st = null;
  try { st = fs.statSync(fp); } catch (e) { throw coded(`the file is gone (${e.code || e.message})`, 'RESCUE_MOVED', { stage: 'law', sizeNow: -1 }); }
  if (st.size !== at.size || st.ino !== at.ino || st.dev !== at.dev) throw coded(st.ino !== at.ino || st.dev !== at.dev ? 'the file was replaced meanwhile' : `the file is ${st.size} bytes now`, 'RESCUE_MOVED', { stage: 'law', sizeNow: st.size });
  try { fs.renameSync(tmp, fp); } catch (e) { e.stage = 'rename'; throw e; }
  try { fs.chmodSync(fp, 0o600); } catch { }
  let after = -1; try { after = fs.statSync(fp).size; } catch { after = -1; }
  return { result: { sizeAfter: after, closeFaults } };
}

const OPS = { ownOpen, backup, swap };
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
    catch (e) { parentPort.postMessage({ id, ok: false, error: { message: e.message, code: e.code, params: { stage: e.stage || null, sizeNow: e.sizeNow == null ? null : e.sizeNow, copied: e.copied || 0, cleared: e.cleared || [], closeFaults: Array.isArray(e.closeFaults) ? e.closeFaults : [] } } }); }   // the fault's parts cross the thread as parts (src/safe-fs.js reads `params`)
  });
}

module.exports = { runOp, leftoverNames, PIECE };
