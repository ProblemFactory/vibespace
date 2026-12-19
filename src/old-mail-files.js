'use strict';
/**
 * r9873 U3b (lane lg-providers; 主开发 r10434 (i) and (ii), lines 1 and 2): THE OLDER MAILS' RUN's FILES in an account's own folder under
 * the channels folder — its STATE (old-mail.json: src/old-mail-run.js's shape, as large as its exceptions) and its OWNER's generations
 * (old-mail.owner.<g>: a process and its start), NAMED BY THE ACCOUNT's ID (the channel store's own segment of it), never its address.
 * Inside the account's folder, so a purge of the account takes them. The scheme assumes ONE MACHINE a data folder and HARD LINKS (src/old-mail-run.js
 * ownerVerdict says why; without links the driver's read-back after a take NARROWS the race of two takers, it does not close it). Every write goes through the hub's ONE store writer (handed in:
 * src/store-writer.js — its thread makes the account's folder); every read is async (L4). The driver (src/server/old-mail-engine.js)
 * is handed these doors; the engine's removal drops them.
 */
const fs = require('fs');
const path = require('path');
const OMR = require('./old-mail-run.js');

/** `dir` = the channels folder; `writer()` = the store writer (the hub's ONE: src/store-writer.js — a suite hands its own); `segOf(id)` =
 *  the channel store's own segment of an account id (its safeSeg — the account's folder, the one a purge takes) */
function createOldMailFiles({ dir, writer = () => require('./store-writer.js').storeWriter(), segOf = (id) => require('./channel-store.js').safeSeg(id) } = {}) {
  const W = () => writer();
  const stateFile = (id) => path.join(dir, segOf(id), OMR.STATE_FILE);
  const ownerFile = (id, g) => path.join(dir, segOf(id), `${OMR.OWNER_PREFIX}${g}`);
  const held = new Map();   // file → the state the writer owes or wrote (this process's own truth); null = dropped
  /** ONE READ of the run's state → {value} | {missing: true} | {error: {code}} — stateRead judges it. The state this process handed
   *  the writer is its own truth (a write owed answers as written); the first read is the file's. */
  async function oldMailRead(id) {
    const file = stateFile(id);
    if (held.has(file)) { const v = held.get(file); return v === null ? { missing: true } : { value: JSON.parse(JSON.stringify(v)) }; }
    let text;
    try { text = await fs.promises.readFile(file, 'utf-8'); } catch (e) { return e && e.code === 'ENOENT' ? { missing: true } : { error: { code: (e && e.code) || 'EIO' } }; }
    try { return { value: JSON.parse(text) }; } catch { return { error: { code: 'torn' } }; }
  }
  /** the state handed to the writer WHOLE (0600, atomic). `land` true: an EXCEPTION — → the writer's durable promise (true: on disk;
   *  the run asks nothing more until it is); false: owed (a kept mail's cursor) — → true at once.
   *  U3c unit B (主开发 r11120 B3, T5): A LANDING THAT FAILED IS NOT LANDED — this instance answered «written» from its own memory
   *  before the disk had answered; where the disk answers no, the state it was handed is FORGOTTEN (the writer then owes nothing: its
   *  bytes are «equal to the disk»), so the next read is the DISK's and an end is never said from a write that did not land. A later
   *  state handed meanwhile is kept (only the one that failed is forgotten). */
  function oldMailWrite(id, state, { land = true } = {}) {   // r11014 T2: a write not told it is a kept mail's cursor is awaited (owed only by name)
    const file = stateFile(id);
    const mine = JSON.parse(JSON.stringify(state));
    held.set(file, mine);
    W().dirty(file, { name: 'channels-old-mail.write', produce: () => { const v = held.get(file); return v ? JSON.stringify(v, null, 1) : null; }, mode: 0o600, makeDir: true, ...(land === true ? { rank: 0 } : {}) });
    if (land !== true) return Promise.resolve(true);
    return Promise.resolve(W().durable(file)).then((ok) => { if (ok !== true && held.get(file) === mine) held.delete(file); return ok === true; }, () => { if (held.get(file) === mine) held.delete(file); return false; });
  }
  /** the owner's generations, read → [{g, pid, start, bootId} | {g, unreadable: true}] (the account's folder missing: none) */
  async function oldMailOwners(id) {
    const folder = path.join(dir, segOf(id));
    let names;
    try { names = await fs.promises.readdir(folder); } catch (e) { return e && e.code === 'ENOENT' ? [] : [{ g: Number.MAX_SAFE_INTEGER, unreadable: true }]; }
    const out = [];
    for (const n of names) {
      if (!n.startsWith(OMR.OWNER_PREFIX)) continue;
      const g = Number(n.slice(OMR.OWNER_PREFIX.length));
      if (!Number.isSafeInteger(g) || g < 1) continue;
      try { const v = JSON.parse(await fs.promises.readFile(path.join(folder, n), 'utf-8')); out.push(v && typeof v === 'object' ? { g, pid: v.pid, start: v.start, bootId: v.bootId } : { g, unreadable: true }); } catch (e) { if (!e || e.code !== 'ENOENT') out.push({ g, unreadable: true }); }
    }
    return out;
  }
  /** TAKE generation `g` of the run's owner: an EXCLUSIVE create through the writer — one taker wins; another's write meets the file
   *  (EEXIST, never retried, never written over). → true: this process holds generation g | 'exists': another taker's file is there |
   *  'failed': the write failed for another reason (r11014 T1: each said by its own name, never «another hub» for a failed write) */
  async function oldMailTake(id, g, mark) {
    const file = ownerFile(id, g);
    const bytes = JSON.stringify({ pid: mark.pid, start: mark.start, bootId: mark.bootId });
    W().dirty(file, { name: 'channels-old-mail-owner.write', produce: () => bytes, mode: 0o600, makeDir: true, exclusive: true, urgent: true, rank: 0 });
    if (await W().durable(file)) return true;
    const why = W().whyNotDurable(file);
    return why && why.code === 'EEXIST' ? 'exists' : 'failed';
  }
  /** the generations standing in the account's folder → a Set of numbers (null: the folder could not be listed) */
  async function gensOf(id) {
    let names;
    try { names = await fs.promises.readdir(path.join(dir, segOf(id))); } catch { return null; }
    const out = new Set();
    for (const n of names) { if (!n.startsWith(OMR.OWNER_PREFIX)) continue; const g = Number(n.slice(OMR.OWNER_PREFIX.length)); if (Number.isSafeInteger(g) && g >= 1) out.add(g); }
    return out;
  }
  /** is this process's generation `g` no longer the run's? — one listing of the account's folder, before EVERY ask → false (still ours) |
   *  'later' (another process took a later generation) | 'gone' (its own mark is gone) | 'unreadable' (the folder cannot be listed: the
   *  run holds by that name, r11014 T1). A generation is never looked up by g + 1 alone: the marks below a taken one are removed (r10956
   *  S4), so g + 1 may be gone while g + 2 stands. */
  async function oldMailOwnerAfter(id, g) {
    const gens = await gensOf(id);
    if (gens === null) return 'unreadable';
    if ([...gens].some((x) => x > g)) return 'later';
    return gens.has(g) ? false : 'gone';
  }
  /** r10956 S4 — THE MARKS DO NOT GROW FOR GOOD: after a take, every generation below the one taken goes (their processes are gone or
   *  were judged so; the newest alone decides) → the count removed */
  async function oldMailPrune(id, g) {
    const gens = await gensOf(id);
    let n = 0;
    for (const x of gens || []) {
      if (x >= g) continue;
      const file = ownerFile(id, x);
      try { W().forget(file); } catch { }
      try { await fs.promises.unlink(file); n++; } catch { }
    }
    return n;
  }
  /** the account REMOVED (line 2): its run's state and every owner mark dropped — owed writes forgotten first, then the files unlinked */
  async function oldMailDrop(id) {
    held.set(stateFile(id), null);
    const folder = path.join(dir, segOf(id));
    let names = [];
    try { names = await fs.promises.readdir(folder); } catch { }
    for (const n of [OMR.STATE_FILE, ...names.filter((x) => x.startsWith(OMR.OWNER_PREFIX))]) {
      try { W().forget(path.join(folder, n)); } catch { }
      try { await fs.promises.unlink(path.join(folder, n)); } catch { }
    }
    return true;
  }
  /** 主开发 r14105 W6: the ONE mark a step took, removed — its account was dropped while the exclusive create was in flight (the drop's
   *  own listing could not see a mark not yet on disk) → whether it was there */
  async function oldMailUntake(id, g) {
    const file = ownerFile(id, g);
    try { W().forget(file); } catch { }
    try { await fs.promises.unlink(file); return true; } catch { return false; }
  }
  return { oldMailRead, oldMailWrite, oldMailOwners, oldMailTake, oldMailOwnerAfter, oldMailPrune, oldMailDrop, oldMailUntake };
}

module.exports = { createOldMailFiles };
