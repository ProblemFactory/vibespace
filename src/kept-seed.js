'use strict';
/**
 * THE KEPT SEED's MAIN-THREAD HALF (主开发 r9606 laws a–g, the ten lines of 12-08 03:40Z, r10160, r10299): a long conversation's pass
 * state, kept on disk so a later shown open resumes from it instead of walking the whole file. The transcript worker MAKES a state and
 * RESUMES from one (src/adapters/codex.js); this module only names, writes, records and drops them:
 *  - (d) at rest like the hub's private stores: data/kept-seeds/, 0700 / 0600, written through the store writer (whole or not at all,
 *    off the main loop); a file's name is opaque (src/history-pass.js keptName: a hash of the file's identity, prefix and thread);
 *  - the main thread copies no byte of a state itself: the worker's buffer arrives transferred and is handed to the store writer by
 *    reference (its own pieces, 4 MiB a turn, are its law r1328) — and r10299 (4), r10389 (1): AFTER THE LANDING NOTHING THE HUB
 *    HOLDS REACHES A STATE's BYTES: keep() copies an item's scalars out and hands ONE view on (writeState: its closures — the producer
 *    and the landing's callback, both kept on the writer's slot after the landing — name only those scalars and that view, never the
 *    item or its list), and the producer gives the view up at its one call (memory: true — the owed() door never runs it);
 *  - (a) a cache: derived, never the only copy of anything; its loss, refusal or removal costs one unseeded open;
 *  - (e) ONE ceiling in bytes, the least recently used dropped first — by the hub's OWN record of use (the index), never a file's
 *    access time (r10160 e); no setting; a state unused for AGE_MS goes too (a file removed or replaced outside the hub never lives on);
 *  - (c) every act that takes a transcript out of a person's reach (the archive to its tomb, a removal, the Rescue) drops its kept
 *    state before it is said done (r10160, line 5 ruled) — and r10299 (3): NOTHING IS KEPT FOR IT AFTER: a state made from a pass that
 *    began before the drop (a walk still running, a held pass trimmed later, an item already queued) is never written, and while the
 *    conversation is out of reach (archived: the reach the user state says, `reachBy`) none is written or used. Lifted when it is back;
 *  - (f) a write that fails is said ONCE and none is tried again: the conversation works as with no kept state (r10160 f);
 *  - (g) r10299 (5): with the switch off NOTHING OF IT RUNS — `active` only once a switch road named the folder (dir()); the archive's
 *    drop asks it first; and nothing of it is synchronous on the loop: every file call here is a promise (the folder may sit on a
 *    network file system); the archive's door answer waits for ITS OWN drops' files to be gone, and r10389 (2) never past
 *    DROP_BOUND_MS (the store writer's own durable bound): past it the door says «not on disk», never «done» while the files may
 *    stand, and a drop past its bound holds no later answer; the Rescue's wait the same (dropWithin). Every wait it puts behind an
 *    answer is bounded (the line's list); none behind a start.
 */
const fs = require('fs');
const path = require('path');

let DIR = path.join(__dirname, '..', 'data', 'kept-seeds');
const CEILING = 256 * 1024 * 1024;   // law (e): 40 states of 1 GiB conversations at the measure's 6.67 MB, 20 of 2.6 GiB at its 12.79 MB
const AGE_MS = 30 * 24 * 3600 * 1000;   // r10299: a state the hub has not used in thirty days goes (its record of use, never a file time)
const INDEX = 'index.json';
const NAME = /^[0-9a-f]{64}$/;
const DROP_BOUND_MS = 60000;   // r10389 (2): the store writer's own durable bound (store-writer.js durableMs) — no answer waits on a drop longer
const LAST_DROP_MAX = 4096;    // r10389 (5): the drop marks kept a life, the oldest let go past it (an archived one stays out of reach by the user state)

let active = false;        // (g) a switch road named the folder in this life: only then does any of it run
let index = null;          // name → { conv, prefix, bytes, byte, size, hash, usedAt, writtenAt } — the hub's own record of use
let loading = null;
let broken = null;         // (f) the first failed write: none tried again
const said = new Set();
const sayOnce = (k, msg) => { if (said.has(k)) return; said.add(k); console.warn(`[kept-seed] ${msg}`); };
const lastDrop = new Map();   // conv → when its states were last dropped: a state made from a pass begun before it is never written
const writing = new Map();    // name → { conv, release } — a write handed, not landed: a drop forgets it and lets its buffer go
let held = 0;                 // the bytes the producers here still name (a seam: 0 once every handed write took its buffer)
let dropBound = DROP_BOUND_MS;
let outOfReach = () => false; // (c) the user state's word: archived (or unknown) ⇒ out of reach (routes/persistence.js reachBy)
let writerForTest = null, ceilingBytes = CEILING;
const W = () => writerForTest || require('./store-writer').storeWriter();
const byRefOf = (b) => (writerForTest && writerForTest.byRef ? writerForTest.byRef([b]) : require('./store-writer').byRef([b]));
const fileOf = (name) => path.join(DIR, name);
const outNow = (conv) => { try { return !!conv && outOfReach(String(conv)) !== false; } catch { return true; } };
/** a state of `conv` made from a pass begun at `since` may not be written: out of reach now, or begun before its last drop */
const refused = (conv, since) => outNow(conv) || (lastDrop.has(conv) && !(Number(since) > lastDrop.get(conv)));
/** a conversation's drop, marked now (the newest last; past LAST_DROP_MAX the oldest mark goes) */
function noteDrop(conv) { lastDrop.delete(conv); lastDrop.set(conv, Date.now()); if (lastDrop.size > LAST_DROP_MAX) lastDrop.delete(lastDrop.keys().next().value); }

/** the index's text → its entries (an entry of another shape is not one) */
function parseIndex(t) {
  const o = JSON.parse(t), out = {};
  for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) if (NAME.test(k) && v && typeof v === 'object' && Number.isFinite(v.bytes) && Number.isFinite(v.usedAt)) out[k] = v;
  return out;
}
/** the folder (the worker reads a state there by its name) — asked only on the switch's roads: from here on it runs (g) */
const dir = () => { active = true; return DIR; };
/** whether a switch road has named the folder in this life (the archive's drop asks this first: off, nothing runs) */
const isActive = () => active;
/** the user state's reach (routes/persistence.js): conv → true when out of a person's reach (archived, or the list unknown) */
function reachBy(fn) { outOfReach = typeof fn === 'function' ? fn : () => false; }
/** the index, read once, off the loop; a folder that is not there is an empty index (no folder is made by a read). Its first read
 *  sweeps, off the loop: rows out of reach or past AGE_MS, and — only when the index was READ (or is not there) — files it does not
 *  name (a kill between a state's landing and its index's write). An index that could not be read is UNKNOWN: no file is swept on it */
function load() {
  if (index) return Promise.resolve(index);
  if (!loading) {
    active = true;
    loading = fs.promises.readFile(path.join(DIR, INDEX), 'utf8').then((t) => ({ ix: parseIndex(t), known: true }), (e) => ({ ix: {}, known: !!(e && e.code === 'ENOENT') })).catch(() => ({ ix: {}, known: false }))
      .then(({ ix, known }) => { if (!index) index = ix; try { require('./store-reads').note(path.join(DIR, INDEX)); } catch { } sweep(known); return index; });   // a drop made meanwhile stands
  }
  return loading;
}
function sweep(known) {
  const now = Date.now(); let n = 0;
  for (const [name, v] of Object.entries(index)) if (outNow(v.conv) || now - v.usedAt > AGE_MS) { remove(name); n++; }
  if (n) writeIndex();
  if (!known) return;   // the index unread: its keep list unknown — every file stays
  fs.promises.readdir(DIR).then((names) => {
    for (const name of names) if (NAME.test(name) && !index[name] && !writing.has(name)) fs.promises.unlink(fileOf(name)).catch(() => { });
  }, () => { });
}
/** what is kept under a name: { byte (the state's checkpoint byte), size, hash } | null — read from the index as it stands */
function lookup(name) {
  if (!index) { load(); return null; }
  const v = index[name];
  return v && !outNow(v.conv) ? { byte: v.byte, size: v.size, hash: v.hash } : null;
}
/** the same once the index is read (the first attach after a start is seeded too) */
const lookupAsync = (name) => load().then(() => lookup(name));
function writeIndex() {
  if (broken || !index) return;
  const file = path.join(DIR, INDEX), snap = JSON.stringify(index);
  try { W().dirty(file, { name: 'kept-seed-index.write', produce: () => snap, mode: 0o600, makeDir: true, debounceMs: 1000, onWritten: (ok, err) => { if (!ok) fail(err); } }); }
  catch (e) { fail(e); }
}
function fail(err) {
  if (!broken) broken = err || new Error('a kept seed write failed');
  sayOnce('write', `a kept state could not be written (${(err && (err.code || err.message)) || 'unknown'}) — none is written again until the hub restarts; conversations open as with no kept state`);
}
/** a state was used for a seed: the record of use, the ceiling's order (r10160 e) */
function use(name) {
  if (!index || !index[name]) return;
  index[name].usedAt = Date.now();
  writeIndex();
}
/** the worker's made states (their buffers transferred here): each written through the store writer, by reference; its index row
 *  recorded at its LANDING (a row never names a file not yet there). r10389 (1): an item's scalars are copied out here and ONE view
 *  of its buffer handed to writeState — nothing that outlives this call names the item or this list */
function keep(items) {
  if (!Array.isArray(items) || !items.length) return;
  if (broken) { sayOnce('broken', 'a kept state was made after a failed write: not written'); return; }
  load().then(() => {
    for (const it of items) {
      if (!it || !NAME.test(String(it.name)) || !(it.ab instanceof ArrayBuffer)) continue;
      if (refused(it.conv || null, it.since)) continue;   // r10299 (3): out of reach, or made from bytes read before its drop
      const meta = { name: it.name, conv: it.conv || null, prefix: it.prefix || null, bytes: it.ab.byteLength, byte: it.byte, size: it.size, hash: it.hash, since: it.since };
      writeState(meta, Buffer.from(it.ab));   // a view of the transferred buffer: nothing copied here
    }
  });
}
/** ONE state's write: its closures (kept on the writer's slot after the landing) name `meta` (scalars) and the view `b`, which the
 *  producer gives up at its one call — after the landing nothing here reaches the state's bytes (r10389 (1)) */
function writeState(meta, view) {
  const name = meta.name, file = fileOf(name);
  let b = view;
  held += b.length;
  const release = () => { if (b) { held -= b.length; b = null; } };
  const prev = writing.get(name); if (prev) prev.release();
  writing.set(name, { conv: meta.conv, release });
  try {
    require('./store-reads').note(file);
    W().dirty(file, { name: 'kept-seed.write', memory: true, mode: 0o600, makeDir: true,
      produce: () => { const x = b; release(); return x ? byRefOf(x) : null; },   // r10299 (4): the buffer given up at its one call
      onWritten: (ok, err) => {
        if (writing.get(name) && writing.get(name).release === release) writing.delete(name);
        release();
        if (!ok) { fail(err); return; }
        if (refused(meta.conv, meta.since)) { remove(name); return; }   // dropped while it flew: gone again
        const now = Date.now();
        index[name] = { conv: meta.conv, prefix: meta.prefix, bytes: meta.bytes, byte: meta.byte, size: meta.size, hash: meta.hash, usedAt: (index[name] && index[name].usedAt) || now, writtenAt: now };
        ceiling();
        writeIndex();
      } });
  } catch (e) { writing.delete(name); release(); fail(e); }
}
/** (e) past AGE_MS unused, then the least recently used first, until the kept bytes fit */
function ceiling() {
  const now = Date.now(); let all = 0;
  for (const [name, v] of Object.entries(index)) { if (now - v.usedAt > AGE_MS) remove(name); else all += v.bytes; }
  const order = Object.entries(index).sort((a, b) => a[1].usedAt - b[1].usedAt);
  for (const [name, v] of order) { if (all <= ceilingBytes) break; all -= v.bytes; remove(name); }
}
/** one state removed: its row now, the writer forgets what it owes (a write handed lets its buffer go), then the file goes (off the loop) */
function remove(name) {
  if (index) delete index[name];
  const w = writing.get(name); if (w) { w.release(); writing.delete(name); }
  const file = fileOf(name);
  try { W().forget(file); } catch { }
  return fs.promises.unlink(file).catch(() => { });
}
const namesOf = (conv) => [...new Set([...Object.keys(index || {}).filter((n) => index[n].conv === conv), ...[...writing].filter(([, w]) => w.conv === conv).map(([n]) => n)])];
/** (c) every state of a conversation, dropped — awaited by the act that takes its transcript out of a person's reach (the Rescue);
 *  from now on no state made from a pass begun before it is written */
async function drop(conv) {
  if (!conv || !active) return 0;   // r10389 (3): no switch road ran in this life — nothing of it runs (an earlier life's files: the kb's residual)
  noteDrop(conv);
  await load();
  const names = namesOf(conv);
  await Promise.all(names.map(remove));
  if (names.length) writeIndex();
  return names.length;
}
/** (c) THE ARCHIVE's DROP (routes/persistence.js writeUserState): nothing when no switch road ran in this life (g); else its rows go
 *  at once (in memory), the writer forgets them, the files go OFF the loop — the promise, with its `entry` (r10389 (2): settled when
 *  the files are gone, EXPIRED at the drop's bound) the archive's door answer waits on through whenDropped */
function dropArchived(conv) {
  if (!conv || !active) return null;
  noteDrop(conv);
  const go = () => { const names = namesOf(conv); return Promise.all(names.map(remove)).then(() => { if (names.length) writeIndex(); return names.length; }); };
  const p = (index ? go() : load().then(go)).catch(() => 0);
  p.entry = entryOf(p);
  return p;
}
/** a drop in flight as a door sees it: done (its files gone) or expired (its bound passed first) — its waiters told once */
function entryOf(p) {
  const e = { done: false, expired: false, waiters: [] }, tell = () => { const ws = e.waiters.splice(0); for (const w of ws) { try { w(); } catch { } } };
  const t = setTimeout(() => { if (e.done) return; e.expired = true; tell(); }, dropBound); if (t && t.unref) t.unref();
  p.then(() => { clearTimeout(t); if (e.expired) return; e.done = true; tell(); });
  return e;
}
/** r10389 (2): `fn(gone)` — true once every drop in `drops` (the entries ITS OWN write started) has its files gone; FALSE the moment
 *  one passes its bound (the door's «not on disk»: never «done» while the files may stand); at once, in this call, when none is in
 *  flight, and — the exit's flush answering inside itself — false at once while one is (`exiting`). Another write's drop never holds it */
function whenDropped(drops, fn, { exiting = false } = {}) {
  const live = (Array.isArray(drops) ? drops : []).filter(Boolean);
  const verdict = () => (live.some((e) => e.expired) ? false : live.every((e) => e.done) ? true : null);
  let v = verdict();
  if (v === null && exiting) v = false;
  if (v !== null) { fn(v); return; }
  let said = false;
  const go = () => { if (said) return; const x = verdict(); if (x === null) return; said = true; fn(x); };
  for (const e of live) if (!e.done && !e.expired) e.waiters.push(go);
}
/** the Rescue's drop, waited for no longer than the bound → true when its files are gone, false past the bound (they go when the
 *  storage answers); with the switch off in this life: true at once, nothing run (r10389 (2), (3)) */
function dropWithin(conv) {
  if (!conv || !active) return Promise.resolve(true);
  return new Promise((res) => {
    const t = setTimeout(() => res(false), dropBound); if (t && t.unref) t.unref();
    drop(conv).then(() => { clearTimeout(t); res(true); }, () => { clearTimeout(t); res(true); });
  });
}
/** a state's name, as the worker names it (one formula: src/history-pass.js keptName) */
const nameOf = (dev, ino, prefix, threadId) => require('./history-pass.js').keptName(dev, ino, prefix, threadId);
/** a state the worker found bad: dropped, said once a reason */
async function dropName(name, why) {
  if (!NAME.test(String(name))) return;
  await load();
  sayOnce(`bad:${why}`, `a kept state was dropped: ${why}`);
  await remove(name);
  writeIndex();
}
/** r10299 (1): a state the walk did not confirm — dropped only when the index still names THAT state (its checkpoint and digest): a
 *  state kept since from the file's own bytes stays */
async function dropIfSame(name, marks, why) {
  if (!NAME.test(String(name)) || !marks || writing.has(name)) return;   // a new state of it in flight replaces it
  await load();
  const v = index[name];
  if (v && (v.byte !== marks.byte || v.hash !== marks.hash)) return;
  await dropName(name, why);
}
module.exports = { dir, isActive, reachBy, load, lookup, lookupAsync, use, keep, drop, dropArchived, whenDropped, dropWithin, DROP_BOUND_MS, LAST_DROP_MAX, dropName, dropIfSame, nameOf, CEILING, AGE_MS,
  _setDirForTest: (d) => { DIR = d; index = null; loading = null; broken = null; active = false; said.clear(); lastDrop.clear(); for (const w of writing.values()) w.release(); writing.clear(); },
  _setDropBoundForTest: (n) => { dropBound = n == null ? DROP_BOUND_MS : n; },
  _setWriterForTest: (w) => { writerForTest = w || null; }, _setCeilingForTest: (n) => { ceilingBytes = n == null ? CEILING : n; },
  _heldForTest: () => held, _stateForTest: () => ({ index, broken, said: [...said], active, lastDrop: new Map(lastDrop), writing: [...writing.keys()] }) };
