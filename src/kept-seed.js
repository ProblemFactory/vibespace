'use strict';
/**
 * THE KEPT SEED's MAIN-THREAD HALF (主开发 r9606 laws a–g, the ten lines of 12-08 03:40Z, r10160, r10299): a long conversation's pass
 * state, kept on disk so a later shown open resumes from it instead of walking the whole file. The transcript worker MAKES a state and
 * RESUMES from one (src/adapters/codex.js); this module only names, writes, records and drops them.
 * NOTHING IS KEPT FOR NOW (主开发 r17893: what is kept on disk must be of use). Read on made-up conversations of 400 MB and 1 GB on a test machine: the worker takes 190 to 600 ms for the seed of a kept
 * state (it feeds the list's own records once more), an attach waits 250, so the first open after a start came up unseeded as before, and later by that wait. Until that seed is made beside the reading of
 * the list (`keeps` below) no folder is named, nothing is written and nothing is looked for. The laws of the store, as it is built and tested:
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
 *    state (r10160, line 5 ruled; r10553: started, never waited for) — and r10299 (3): NOTHING IS KEPT FOR IT AFTER: a state made from a pass that
 *    began before the drop (a walk still running, a held pass trimmed later, an item already queued) is never written, and while the
 *    conversation is out of reach (archived: the reach the user state says, `reachBy`) none is written or used. Lifted when it is back;
 *  - (f) a write that fails is said ONCE and none is tried again: the conversation works as with no kept state (r10160 f);
 *  - (g) r10299 (5): in a life that opened no long conversation NOTHING OF IT RUNS — `active` only once a walk or a seed named the folder (dir()); the archive's
 *    drop asks it first; and nothing of it is synchronous on the loop: every file call here is a promise (the folder may sit on a
 *    network file system). r10553: A PERSON's ANSWER NEVER STANDS BEHIND THE CLEANUP OF THIS CACHE — the archive's and the
 *    Rescue's drops are started by their door and waited for by nothing; what the wait stood for is two facts: NEVER SERVED AFTER
 *    (lookup: a row written before its conversation's last drop, or of a conversation out of reach, is never served) and GONE IN
 *    THE END (a file a drop left — failed, held, never run — is removed by the sweep at the index's next load). No wait of it
 *    stands behind an answer or a start.
 *  - r10619: NEVER SERVED AFTER across a restart too (a drop's rows leave the index ON DISK first, its files go after); GONE IN THE END
 *    covers a dead write's temp; a state is served only for THE VERY CONTENT IT WAS BUILT FROM (its file's birth, checked by the worker;
 *    a row with no birth lives one life); no state of a name is written while its old file's removal is in flight.
 *  - r10683: DEAD IS JUDGED BY THE LIFE, never by a process number (a container's hub comes back with the same one): the first load's
 *    sweep of temps settles before this life hands its first write of a state, so every temp it finds is dead; a drop's files go once
 *    ITS OWN write of the index has landed; a save by the hub's own editor drops the states of the conversation its file names.
 */
const fs = require('fs');
const path = require('path');

let DIR = path.join(__dirname, '..', 'data', 'kept-seeds');
const CEILING = 256 * 1024 * 1024;   // law (e): 40 states of 1 GiB conversations at the measure's 6.67 MB, 20 of 2.6 GiB at its 12.79 MB
const AGE_MS = 30 * 24 * 3600 * 1000;   // r10299: a state the hub has not used in thirty days goes (its record of use, never a file time)
const INDEX = 'index.json';
const NAME = /^[0-9a-f]{64}$/;
const LAST_DROP_MAX = 4096;    // r10389 (5): the drop marks kept a life, the oldest let go past it (an archived one stays out of reach by the user state)

let keeps = false;         // NOTHING IS KEPT FOR NOW (the head says why): the hub's roads ask dir() and lookupAsync alone, and get none; a suite that names a folder of its own opens them
let active = false;        // (g) a walk or a seed named the folder in this life: only then does any of it run
let index = null;          // name → { conv, prefix, bytes, byte, size, hash, usedAt, writtenAt } — the hub's own record of use
let loading = null;
let broken = null;         // (f) the first failed write: none tried again
const said = new Set();
const sayOnce = (k, msg) => { if (said.has(k)) return; said.add(k); console.warn(`[kept-seed] ${msg}`); };
const lastDrop = new Map();   // conv → when its states were last dropped: a state made from a pass begun before it is never written
const writing = new Map();    // name → { conv, release } — a write handed, not landed: a drop forgets it and lets its buffer go
let held = 0;                 // the bytes the producers here still name (a seam: 0 once every handed write took its buffer)
let outOfReach = () => false; // (c) the user state's word: archived (or unknown) ⇒ out of reach (routes/persistence.js reachBy)
// r10619 (4): a name whose old file's removal is queued or in flight → that removal's promise: no new state of the name is written
// meanwhile (a late unlink would take the new file); r10619 (1): the removals a drop queued behind the index without their rows
const removing = new Map(), afterIndex = new Map();
// r10619 (3): THIS life of the hub — a row whose file had no birth time is served only in the life that wrote it (it cannot be
// watched across a life this hub did not run in); a row with one is checked against the file's birth by the worker at every resume
const LIFE0 = `${process.pid}:${Math.round(require('perf_hooks').performance.timeOrigin)}`;
let LIFE = LIFE0;
const unwatched = (v) => !(Number(v.born) > 0) && v.life !== LIFE;
const TEMP = /^([0-9a-f]{64})\.tmp-(\d+)(-w)?$/;   // the store writer's temp of a state (src/store-writer-worker.js: <file>.tmp-<pid>[-w])
let writerForTest = null, ceilingBytes = CEILING;
let swept = false;    // r10683 THE MUST: this life's first load has swept the temps (load() answers only after it): no write of a state before
let indexGen = 0;     // r10683 R2: each write of the index handed, numbered — a drop's files wait for a landing that carries ITS change
const bornAgain = new Map();   // r10683 SMALL: a name refused «not this file» in this life → how many times (the birth that moves with every write)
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
/** the folder (the worker reads a state there by its name) — asked by a walk or a seed: from here on it runs (g). null while nothing is kept */
const dir = () => { if (!keeps) return null; active = true; return DIR; };
/** whether a walk or a seed has named the folder in this life (the archive's drop asks this first: if none has, nothing runs) */
const isActive = () => active;
/** the user state's reach (routes/persistence.js): conv → true when out of a person's reach (archived, or the list unknown) */
function reachBy(fn) { outOfReach = typeof fn === 'function' ? fn : () => false; }
/** the index, read once, off the loop; a folder that is not there is an empty index (no folder is made by a read). Its first read
 *  sweeps, off the loop: rows out of reach or past AGE_MS, and — only when the index was READ (or is not there) — files it does not
 *  name (a kill between a state's landing and its index's write). An index that could not be read is UNKNOWN: no file is swept on it */
function load() {
  if (index && swept) return Promise.resolve(index);
  if (!loading) {
    active = true;
    loading = fs.promises.readFile(path.join(DIR, INDEX), 'utf8').then((t) => ({ ix: parseIndex(t), known: true }), (e) => ({ ix: {}, known: !!(e && e.code === 'ENOENT') })).catch(() => ({ ix: {}, known: false }))
      .then(({ ix, known }) => { if (!index) index = ix; try { require('./store-reads').note(path.join(DIR, INDEX)); } catch { } return sweepTemps().then(() => { swept = true; sweep(known); return index; }); });   // a drop made meanwhile stands; r10683: the temps swept BEFORE the load answers
  }
  return loading;
}
function sweep(known) {
  const now = Date.now(); let n = 0;
  for (const [name, v] of Object.entries(index)) if (outNow(v.conv) || now - v.usedAt > AGE_MS || unwatched(v)) { remove(name); n++; }
  if (n) writeIndex();
  if (!known) return;   // the index unread: its keep list unknown — every file stays
  fs.promises.readdir(DIR).then((names) => {
    for (const name of names) if (NAME.test(name) && !index[name] && !writing.has(name)) fs.promises.unlink(fileOf(name)).catch(() => { });
  }, () => { });
}
/** r10619 (2) GONE IN THE END covers the temp of a write that died (the store writer's `<name>.tmp-<pid>[-w]`: it removes one only when
 *  the SAME name is written again, which never comes for a conversation dropped, rescued or aged out). r10683 THE MUST — DEAD IS JUDGED
 *  BY THE LIFE, NEVER BY A NUMBER: a container starts its hub as the first child of its init in a new number space, over a data folder
 *  that persists, so the hub comes back with THE SAME process number in every life (read from the image's entry, not measured). The
 *  clock-free form: this sweep runs at the life's first load and load() answers only once its unlinks have settled; a state is written
 *  only by keep(), inside load()'s answer — so no write of THIS life is handed before the sweep's listing, and every temp it lists,
 *  whatever its number, is a write of an earlier life or of another process that died. `writing` is asked too (a belt: empty then).
 *  → its promise (never rejects) */
function sweepTemps() {
  return fs.promises.readdir(DIR).then((names) => Promise.all(names.filter((n) => { const t = TEMP.exec(n); return !!t && !writing.has(t[1]); })
    .map((n) => fs.promises.unlink(fileOf(n)).catch(() => { }))), () => { }).then(() => { }, () => { });
}
/** what is kept under a name: { byte (the state's checkpoint byte), size, hash } | null — read from the index as it stands */
function lookup(name) {
  if (!index) { load(); return null; }
  const v = index[name];
  if (!v || outNow(v.conv)) return null;
  if (unwatched(v)) return null;   // r10619 (3): no birth to check, written in another life (the sweep takes it at the load)
  // a BELT (r10619 (4)): the drop takes the rows out at once (and off the disk first, r10619 (1)) and keep() refuses a state made
  // from a pass begun before it — no order reaches the next line alone
  if (v.conv && lastDrop.has(v.conv) && !(Number(v.writtenAt) > lastDrop.get(v.conv))) return null;   // r10553: NEVER SERVED AFTER its conversation's drop
  return { byte: v.byte, size: v.size, hash: v.hash };
}
/** the same once the index is read (the first attach after a start is seeded too) */
const lookupAsync = (name) => (keeps ? load().then(() => lookup(name)) : Promise.resolve(null));
/** the index's write, handed (debounced unless `now`). r10683 R2: the writer keeps ONE slot a file — a later hand replaces its producer
 *  and its landing's callback, and a write already in flight lands with the NEWEST callback — so the text is made when the write
 *  starts (the index as it stands then) and the write records the number of the last change it carries (`wrote`): its landing lets go
 *  only the drops that number covers. An older write in flight carries none of a later drop: its landing lets none of its files go */
function writeIndex({ now = false } = {}) {
  if (broken || !index) { drainAfterIndex(Infinity); return; }   // r10619 (1): no index to write — a drop's files go at once (a file gone is never served)
  const file = path.join(DIR, INDEX);
  indexGen++;
  let wrote = 0;
  try { W().dirty(file, { name: 'kept-seed-index.write', produce: () => { wrote = indexGen; return JSON.stringify(index || {}); }, mode: 0o600, makeDir: true, debounceMs: now ? 0 : 1000, onWritten: (ok, err) => { if (!ok && err && err.code === 'EDROPPED') return; if (!ok) { fail(err); drainAfterIndex(Infinity); return; } drainAfterIndex(wrote); } }); }   // r12547 F1: a write the writer dropped is owed again — the next one makes the whole index from memory; the drops wait for ITS landing (never «broken»)
  catch (e) { fail(e); drainAfterIndex(Infinity); }
}
/** r10619 (1) / r10683 R2: an index that carries a drop's change has landed (or none can be written: Infinity) — the files of every drop
 *  it covers go now; a drop it does not cover waits for its own */
function drainAfterIndex(upTo) { if (!afterIndex.size) return; for (const [n, a] of [...afterIndex]) if (a.gen <= upTo) { afterIndex.delete(n); a.go(); } }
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
      if (removing.has(it.name)) continue;   // r10619 (4): its old file's removal is queued or in flight — the next making writes it
      const meta = { name: it.name, conv: it.conv || null, prefix: it.prefix || null, bytes: it.ab.byteLength, byte: it.byte, size: it.size, hash: it.hash, since: it.since, born: Number(it.born) > 0 ? Number(it.born) : 0 };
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
    W().dirty(file, { name: 'kept-seed.write', memory: true, noCopy: true, mode: 0o600, makeDir: true,   // noCopy: r12547 F1 — the buffer given up at its one call
      produce: () => { const x = b; release(); return x ? byRefOf(x) : null; },   // r10299 (4): the buffer given up at its one call
      onWritten: (ok, err) => {
        if (writing.get(name) && writing.get(name).release === release) writing.delete(name);
        release();
        // r12547 F1 (r12590 (2)): dropped by the writer — its buffer was given up at the making, so this state is NOT KEPT (no index row; a
        // file it may have left is swept at the next load); never «broken». Said once a state, by the conversation's code id, no path
        if (!ok && err && err.code === 'EDROPPED') { sayOnce('dropped:' + name, `the kept state of ${meta.conv || 'a conversation'} was not kept (${err.road || 'its write was dropped'}) — its next open walks its whole transcript once, as with no kept state`); return; }
        if (!ok) { fail(err); return; }
        if (refused(meta.conv, meta.since)) { remove(name); return; }   // dropped while it flew: gone again
        const now = Date.now();
        index[name] = { conv: meta.conv, prefix: meta.prefix, bytes: meta.bytes, byte: meta.byte, size: meta.size, hash: meta.hash, usedAt: (index[name] && index[name].usedAt) || now, writtenAt: now, born: meta.born, life: LIFE };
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
/** one state removed: its row now, the writer forgets what it owes (a write handed lets its buffer go), then the file goes (off the loop)
 *  — `later` (a drop's, r10619 (1)): the file goes once the index without its row has landed */
function remove(name, { later = false } = {}) {
  if (index) delete index[name];
  const w = writing.get(name); if (w) { w.release(); writing.delete(name); }
  const file = fileOf(name);
  try { W().forget(file); } catch { }
  if (!later) return unlinkFile(name);
  let go; const p = new Promise((res) => { go = res; }).then(() => unlinkFile(name));
  removing.set(name, p); afterIndex.set(name, { go, gen: indexGen + 1 });   // r10683 R2: the drop's own write is the next one handed
  return p;
}
/** a state's file unlinked (off the loop); while it is in flight no new state of the name is written (r10619 (4)) */
function unlinkFile(name) {
  const p = fs.promises.unlink(fileOf(name)).catch(() => { }).then(() => { if (removing.get(name) === p) removing.delete(name); });
  removing.set(name, p);
  return p;
}
/** r10619 (1): NEVER SERVED AFTER, ACROSS A RESTART TOO — a drop's rows leave the index ON DISK when the drop begins (its write handed
 *  at once); its files go once THAT write of the index has landed (r10683 R2: an older write in flight lets none go), so a hub that
 *  restarts meanwhile reads an index without them (and its first load's sweep takes the files). A life whose index write never lands
 *  keeps the names refused (`removing`: no state of them is written) → the files' removal (the count of states dropped) */
function dropNames(names) {
  if (!names.length) return Promise.resolve(0);
  const ps = names.map((n) => remove(n, { later: true }));
  writeIndex({ now: true });
  return Promise.all(ps).then(() => names.length);
}
const namesOf = (conv) => [...new Set([...Object.keys(index || {}).filter((n) => index[n].conv === conv), ...[...writing].filter(([, w]) => w.conv === conv).map(([n]) => n)])];
/** (c) every state of a conversation, dropped — awaited by the act that takes its transcript out of a person's reach (the Rescue);
 *  from now on no state made from a pass begun before it is written */
async function drop(conv) {
  if (!conv || !active) return 0;   // r10389 (3): no walk or seed ran in this life — nothing of it runs (an earlier life's files: the kb's residual)
  noteDrop(conv);
  await load();
  return dropNames(namesOf(conv));
}
/** (c) THE ARCHIVE's DROP (routes/persistence.js writeUserState): nothing when no walk or seed ran in this life (g); else its rows go
 *  at once (in memory: never served after), the writer forgets them, the files go OFF the loop — STARTED, waited for by nothing
 *  (r10553); a file it leaves goes at the next load's sweep → the promise (suites) */
function dropArchived(conv) {
  if (!conv || !active) return null;
  noteDrop(conv);
  const go = () => dropNames(namesOf(conv));
  return (index ? go() : load().then(go)).catch(() => 0);
}
/** r10683 R1: A SAVE BY THE HUB's OWN EDITOR (src/routes/files.js /api/file/write, either road) of a file — handed BEFORE the write.
 *  A transcript is named by its conversation (the CLI's `<id>.jsonl`; a codex rollout ends in its thread's id, the hub's copy of a paired
 *  machine's keeps it): every conversation id the file's name carries has its states dropped as a drop drops them — out of the index at
 *  once (on disk first, the files after), and a state made from a pass begun before the save is never written. The name decides, never
 *  the road of the save (in place or by rename). A name that carries no id drops nothing; another file that carries one costs one
 *  unseeded open. Nothing when no walk or seed ran in this life (g). → the drops' promise | null */
const CONV_IN_NAME = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
function savedOver(file) {
  if (!active || typeof file !== 'string' || !file) return null;
  const ids = [...new Set(path.basename(file).match(CONV_IN_NAME) || [])];
  if (!ids.length) return null;
  return Promise.all(ids.map((c) => dropArchived(c))).then((n) => n.reduce((a, b) => a + (Number(b) || 0), 0), () => 0);
}
/** a state's name, as the worker names it (one formula: src/history-pass.js keptName) */
const nameOf = (dev, ino, prefix, threadId) => require('./history-pass.js').keptName(dev, ino, prefix, threadId);
/** a state the worker found bad: dropped, said once a reason */
async function dropName(name, why) {
  if (!NAME.test(String(name))) return;
  await load();
  sayOnce(`bad:${why}`, `a kept state was dropped: ${why}`);
  if (why === 'not-this-file') {   // r10683 SMALL: the same name (the same numbers) born again twice in a life — the birth moves with every write
    const k = (bornAgain.get(name) || 0) + 1; bornAgain.delete(name); bornAgain.set(name, k); if (bornAgain.size > LAST_DROP_MAX) bornAgain.delete(bornAgain.keys().next().value);
    if (k >= 2) sayOnce('born-moves', 'a kept state\'s file reports a new birth at every write (no birth call on this kernel, or a storage that reports a change time as birth): every resume is refused and the state written again — the kept seed gives nothing on this machine');
  }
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
module.exports = { dir, isActive, reachBy, load, lookup, lookupAsync, use, keep, drop, dropArchived, savedOver, LAST_DROP_MAX, dropName, dropIfSame, nameOf, CEILING, AGE_MS,
  _setDirForTest: (d, { keep = true } = {}) => { keeps = keep; DIR = d; index = null; loading = null; broken = null; active = false; swept = false; bornAgain.clear(); said.clear(); lastDrop.clear(); for (const w of writing.values()) w.release(); writing.clear(); removing.clear(); afterIndex.clear(); },
  _setLifeForTest: (x) => { LIFE = x == null ? LIFE0 : String(x); },   // r10619 (3): another life of the hub, the same process
  _setWriterForTest: (w) => { writerForTest = w || null; }, _setCeilingForTest: (n) => { ceilingBytes = n == null ? CEILING : n; },
  _stateForTest: () => ({ index, broken, said: [...said], active, lastDrop: new Map(lastDrop), writing: [...writing.keys()], removing: [...removing.keys()], afterIndex: [...afterIndex.keys()] }) };
