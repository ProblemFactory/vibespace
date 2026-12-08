'use strict';
/**
 * THE KEPT SEED's MAIN-THREAD HALF (主开发 r9606 laws a–g, the ten lines of 12-08 03:40Z, r10160): a long conversation's pass state,
 * kept on disk so a later shown open resumes from it instead of walking the whole file. The transcript worker MAKES a state and
 * RESUMES from one (src/adapters/codex.js); this module only names, writes, records and drops them:
 *  - (d) at rest like the hub's private stores: data/kept-seeds/, 0700 / 0600, written through the store writer (whole or not at all,
 *    off the main loop); a file's name is opaque (src/history-pass.js keptName: a hash of the file's identity, prefix and thread);
 *  - the main thread copies no byte of a state itself: the worker's buffer arrives transferred and is handed to the store writer by
 *    reference (its own pieces, 4 MiB a turn, are its law r1328);
 *  - (a) a cache: derived, never the only copy of anything; its loss, refusal or removal costs one unseeded open;
 *  - (e) ONE ceiling in bytes, the least recently used dropped first — by the hub's OWN record of use (the index), never a file's
 *    access time (r10160 e); no setting;
 *  - (c) every act that takes a transcript out of a person's reach (the archive to its tomb, a removal, the Rescue) drops its kept
 *    state before it is said done (r10160, line 5 ruled): drop(conv);
 *  - (f) a write that fails is said ONCE and none is tried again: the conversation works as with no kept state (r10160 f);
 *  - (g) with the switch off nothing is kept and the folder is never made: keep() is reached only from the switch's roads, and this
 *    module makes no folder but through a write (r10160 g).
 */
const fs = require('fs');
const path = require('path');

let DIR = path.join(__dirname, '..', 'data', 'kept-seeds');
const CEILING = 256 * 1024 * 1024;   // law (e): 40 states of 1 GiB conversations at the measure's 6.67 MB, 20 of 2.6 GiB at its 12.79 MB
const INDEX = 'index.json';
const NAME = /^[0-9a-f]{64}$/;

let index = null;          // name → { conv, prefix, bytes, byte, size, hash, usedAt, writtenAt } — the hub's own record of use
let loading = null;
let broken = null;         // (f) the first failed write: none tried again
const said = new Set();
const sayOnce = (k, msg) => { if (said.has(k)) return; said.add(k); console.warn(`[kept-seed] ${msg}`); };
let writerForTest = null, ceilingBytes = CEILING;
const W = () => writerForTest || require('./store-writer').storeWriter();
const byRefOf = (b) => (writerForTest && writerForTest.byRef ? writerForTest.byRef([b]) : require('./store-writer').byRef([b]));
const fileOf = (name) => path.join(DIR, name);

/** the index's text → its entries (an entry of another shape is not one) */
function parseIndex(t) {
  const o = JSON.parse(t), out = {};
  for (const [k, v] of Object.entries(o && typeof o === 'object' ? o : {})) if (NAME.test(k) && v && typeof v === 'object' && Number.isFinite(v.bytes) && Number.isFinite(v.usedAt)) out[k] = v;
  return out;
}
/** the folder (the worker reads a state there by its name) */
const dir = () => DIR;
/** the index, read once, off the loop; a folder that is not there is an empty index (no folder is made by a read) */
function load() {
  if (index) return Promise.resolve(index);
  if (!loading) {
    loading = fs.promises.readFile(path.join(DIR, INDEX), 'utf8').then(parseIndex).catch(() => ({}))
      .then((o) => { if (!index) index = o; try { require('./store-reads').note(path.join(DIR, INDEX)); } catch { } return index; });   // a drop made meanwhile stands
  }
  return loading;
}
/** what is kept under a name: { byte (the state's checkpoint byte), size, hash } | null — read from the index as it stands */
function lookup(name) {
  if (!index) { load(); return null; }
  const v = index[name];
  return v ? { byte: v.byte, size: v.size, hash: v.hash } : null;
}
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
/** the worker's made states (their buffers transferred here): each written through the store writer, by reference */
function keep(items) {
  if (!Array.isArray(items) || !items.length) return;
  if (broken) { sayOnce('broken', 'a kept state was made after a failed write: not written'); return; }
  load().then(() => {
    for (const it of items) {
      if (!it || !NAME.test(String(it.name)) || !(it.ab instanceof ArrayBuffer)) continue;
      const file = fileOf(it.name), buf = Buffer.from(it.ab);   // a view of the transferred buffer: nothing copied here
      try {
        require('./store-reads').note(file);
        W().dirty(file, { name: 'kept-seed.write', produce: () => byRefOf(buf), mode: 0o600, makeDir: true,
          onWritten: (ok, err) => { if (!ok) { fail(err); if (index) { delete index[it.name]; writeIndex(); } } } });
      } catch (e) { fail(e); continue; }
      const now = Date.now();
      index[it.name] = { conv: it.conv || null, prefix: it.prefix || null, bytes: it.ab.byteLength, byte: it.byte, size: it.size, hash: it.hash, usedAt: (index[it.name] && index[it.name].usedAt) || now, writtenAt: now };
    }
    ceiling();
    writeIndex();
  });
}
/** (e) the least recently used first, until the kept bytes fit */
function ceiling() {
  let all = 0; for (const v of Object.values(index)) all += v.bytes;
  const order = Object.entries(index).sort((a, b) => a[1].usedAt - b[1].usedAt);
  for (const [name, v] of order) { if (all <= ceilingBytes) break; all -= v.bytes; remove(name); }
}
/** one state removed: the writer forgets what it owes, then the file goes (off the loop) */
function remove(name) {
  if (index) delete index[name];
  const file = fileOf(name);
  try { W().forget(file); } catch { }
  return fs.promises.unlink(file).catch(() => { });
}
/** (c) every state of a conversation, dropped — awaited by the act that takes its transcript out of a person's reach */
async function drop(conv) {
  if (!conv) return 0;
  await load();
  const names = Object.keys(index).filter((n) => index[n].conv === conv);
  await Promise.all(names.map(remove));
  if (names.length) writeIndex();
  return names.length;
}
/** (c) THE SAME, AT ONCE: an archive's write (routes/persistence.js writeUserState) removes the archived conversation's kept files
 *  before it is handed on — every door of it answers after that write, so none says «archived» while the words stay here. The hub's
 *  own files: a missing index is none (no folder is made) */
function dropNow(conv) {
  if (!conv) return 0;
  if (!index) { try { index = parseIndex(fs.readFileSync(path.join(DIR, INDEX), 'utf8')); } catch { index = {}; } }
  const names = Object.keys(index).filter((n) => index[n].conv === conv);
  for (const n of names) { delete index[n]; try { W().forget(fileOf(n)); } catch { } try { fs.unlinkSync(fileOf(n)); } catch { } }
  if (names.length) writeIndex();
  return names.length;
}
/** a state's name, as the worker names it (one formula: src/history-pass.js keptName) */
const nameOf = (dev, ino, prefix, threadId) => require('./history-pass.js').keptName(dev, ino, prefix, threadId);
/** a state the worker found bad or not confirmed: dropped, said once a reason */
async function dropName(name, why) {
  if (!NAME.test(String(name))) return;
  await load();
  sayOnce(`bad:${why}`, `a kept state was dropped: ${why}`);
  await remove(name);
  writeIndex();
}
module.exports = { dir, load, lookup, use, keep, drop, dropNow, dropName, nameOf, CEILING,
  _setDirForTest: (d) => { DIR = d; index = null; loading = null; broken = null; said.clear(); },
  _setWriterForTest: (w) => { writerForTest = w || null; }, _setCeilingForTest: (n) => { ceilingBytes = n == null ? CEILING : n; }, _stateForTest: () => ({ index, broken, said: [...said] }) };
