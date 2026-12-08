'use strict';
/**
 * THE KEPT SEED's MAIN-THREAD HALF (主开发 r9606 laws a–g, the ten lines of 12-08 03:40Z, r10160, r10299): a long conversation's pass
 * state, kept on disk so a later shown open resumes from it instead of walking the whole file. The transcript worker MAKES a state and
 * RESUMES from one (src/adapters/codex.js); this module only names, writes, records and drops them:
 *  - (d) at rest like the hub's private stores: data/kept-seeds/, 0700 / 0600, written through the store writer (whole or not at all,
 *    off the main loop); a file's name is opaque (src/history-pass.js keptName: a hash of the file's identity, prefix and thread);
 *  - the main thread copies no byte of a state itself: the worker's buffer arrives transferred and is handed to the store writer by
 *    reference (its own pieces, 4 MiB a turn, are its law r1328) — and r10299 (4): ONCE A WRITE IS HANDED THE HUB HOLDS NONE OF ITS
 *    BYTES: the producer gives its buffer up at its one call (memory: true — the owed() door never runs it), so after the landing
 *    nothing here, in the writer's slot or in its pieces names the buffer;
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
 *    network file system), the archive's answer waits for its files to be gone (routes/persistence.js), never the loop.
 */
const fs = require('fs');
const path = require('path');

let DIR = path.join(__dirname, '..', 'data', 'kept-seeds');
const CEILING = 256 * 1024 * 1024;   // law (e): 40 states of 1 GiB conversations at the measure's 6.67 MB, 20 of 2.6 GiB at its 12.79 MB
const AGE_MS = 30 * 24 * 3600 * 1000;   // r10299: a state the hub has not used in thirty days goes (its record of use, never a file time)
const INDEX = 'index.json';
const NAME = /^[0-9a-f]{64}$/;

let active = false;        // (g) a switch road named the folder in this life: only then does any of it run
let index = null;          // name → { conv, prefix, bytes, byte, size, hash, usedAt, writtenAt } — the hub's own record of use
let loading = null;
let broken = null;         // (f) the first failed write: none tried again
const said = new Set();
const sayOnce = (k, msg) => { if (said.has(k)) return; said.add(k); console.warn(`[kept-seed] ${msg}`); };
const lastDrop = new Map();   // conv → when its states were last dropped: a state made from a pass begun before it is never written
const writing = new Map();    // name → { conv, release } — a write handed, not landed: a drop forgets it and lets its buffer go
let held = 0;                 // the bytes the producers here still name (a seam: 0 once every handed write took its buffer)
const pending = new Set();    // the archive drops in flight: the user state's answers wait for them (whenDropped)
let outOfReach = () => false; // (c) the user state's word: archived (or unknown) ⇒ out of reach (routes/persistence.js reachBy)
let writerForTest = null, ceilingBytes = CEILING;
const W = () => writerForTest || require('./store-writer').storeWriter();
const byRefOf = (b) => (writerForTest && writerForTest.byRef ? writerForTest.byRef([b]) : require('./store-writer').byRef([b]));
const fileOf = (name) => path.join(DIR, name);
const outNow = (conv) => { try { return !!conv && outOfReach(String(conv)) !== false; } catch { return true; } };
/** a state of `conv` made from a pass begun at `since` may not be written: out of reach now, or begun before its last drop */
const refused = (conv, since) => outNow(conv) || (lastDrop.has(conv) && !(Number(since) > lastDrop.get(conv)));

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
 *  recorded at its LANDING (a row never names a file not yet there) */
function keep(items) {
  if (!Array.isArray(items) || !items.length) return;
  if (broken) { sayOnce('broken', 'a kept state was made after a failed write: not written'); return; }
  load().then(() => {
    for (const it of items) {
      if (!it || !NAME.test(String(it.name)) || !(it.ab instanceof ArrayBuffer)) continue;
      if (refused(it.conv || null, it.since)) continue;   // r10299 (3): out of reach, or made from bytes read before its drop
      const name = it.name, file = fileOf(name);
      let b = Buffer.from(it.ab);   // a view of the transferred buffer: nothing copied here
      held += b.length;
      const release = () => { if (b) { held -= b.length; b = null; } };
      const prev = writing.get(name); if (prev) prev.release();
      writing.set(name, { conv: it.conv || null, release });
      try {
        require('./store-reads').note(file);
        W().dirty(file, { name: 'kept-seed.write', memory: true, mode: 0o600, makeDir: true,
          produce: () => { const x = b; release(); return x ? byRefOf(x) : null; },   // r10299 (4): the buffer given up at its one call
          onWritten: (ok, err) => {
            if (writing.get(name) && writing.get(name).release === release) writing.delete(name);
            release();
            if (!ok) { fail(err); return; }
            if (refused(it.conv || null, it.since)) { remove(name); return; }   // dropped while it flew: gone again
            const now = Date.now();
            index[name] = { conv: it.conv || null, prefix: it.prefix || null, bytes: it.ab.byteLength, byte: it.byte, size: it.size, hash: it.hash, usedAt: (index[name] && index[name].usedAt) || now, writtenAt: now };
            ceiling();
            writeIndex();
          } });
      } catch (e) { writing.delete(name); release(); fail(e); continue; }
    }
  });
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
  if (!conv) return 0;
  lastDrop.set(conv, Date.now());
  await load();
  const names = namesOf(conv);
  await Promise.all(names.map(remove));
  if (names.length) writeIndex();
  return names.length;
}
/** (c) THE ARCHIVE's DROP (routes/persistence.js writeUserState): nothing when no switch road ran in this life (g); else its rows go
 *  at once (in memory), the writer forgets them, the files go OFF the loop — the promise the archive's answer waits for */
function dropArchived(conv) {
  if (!conv || !active) return null;
  lastDrop.set(conv, Date.now());
  const go = () => { const names = namesOf(conv); return Promise.all(names.map(remove)).then(() => { if (names.length) writeIndex(); return names.length; }); };
  const p = (index ? go() : load().then(go)).catch(() => 0), q = p.finally(() => { pending.delete(q); });
  pending.add(q);
  return p;
}
/** `fn` once every archive drop in flight has its files gone — at once (in this call) when none is: the user state's answers ride it */
function whenDropped(fn) { if (!pending.size) { fn(); return; } Promise.all([...pending]).then(() => fn(), () => fn()); }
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
module.exports = { dir, isActive, reachBy, load, lookup, lookupAsync, use, keep, drop, dropArchived, whenDropped, dropName, dropIfSame, nameOf, CEILING, AGE_MS,
  _setDirForTest: (d) => { DIR = d; index = null; loading = null; broken = null; active = false; said.clear(); lastDrop.clear(); pending.clear(); for (const w of writing.values()) w.release(); writing.clear(); },
  _setWriterForTest: (w) => { writerForTest = w || null; }, _setCeilingForTest: (n) => { ceilingBytes = n == null ? CEILING : n; },
  _heldForTest: () => held, _stateForTest: () => ({ index, broken, said: [...said], active, lastDrop: new Map(lastDrop), writing: [...writing.keys()] }) };
