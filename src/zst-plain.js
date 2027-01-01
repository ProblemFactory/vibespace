/**
 * zst-plain.js — A COMPRESSED CODEX CONVERSATION's PLAIN COPY (B-574d, 主开发 r15547 / r15562).
 *
 * Codex 0.153 and newer may keep a conversation's record compressed (rollout-*.jsonl.zst). Every reader of the hub and of a paired
 * machine's agent seeks in PLAIN text, so such a record is unpacked once into a per-user temp folder and read there.
 *
 * THE LAW: NOTHING OF THE UNPACKING IS ON A LOOP THAT SERVES PEOPLE. The release unpacked it inside the first reader's own synchronous
 * step, the whole file in memory and in one call: a resume held the hub's loop 654 ms for a record of 255 MB. Now:
 *  · `plainJsonlPath(fp)` ONLY LOOKS: the standing copy's path, or a refusal by name (EZSTNOTREADY). It never unpacks.
 *  · `landPlain(fp)` is THE ONE MAKER, for both places: node's own streaming unpacker, piece by piece, its work on node's own threads.
 *    The hub runs it inside the transcript reader's worker (its op `unpack`, in a lane of its own), an agent in its own process.
 *  · `plainReady(fp, send)` is THE ONE DOOR in front of it: two asks of one file are one unpacking, a file refused for good is kept in
 *    a bounded map by the file's own state (its size, its times, its inode), so it is not unpacked again to say the same.
 *  · `withDoor(pool)` puts the door round a transcript pool's `call`: an op that found no copy waits for the door and is asked again.
 *
 * THE FRAMES. A record that was added to holds several frames, one behind the other. HOW MANY OF THEM ONE STREAM TAKES IS NODE's, NOT OURS
 * (the runtime fact of src/discovery-facts.js zstdDecompressFrames): v22.15.0 and v24.12.0 END it at a frame's end when it still has room for
 * output and go on when it has none (lib/zlib.js processCallback); v24.22.1 goes on into the next frame by itself, over a skippable one too
 * (src/node_zlib.cc ZstdDecompressContext::DoThreadPoolWork). On the first a plain pipeline drops the rest of the file without a word,
 * depending on where a piece ends. So the walk over the frames is OURS, by the bytes the stream says it took (`bytesWritten`), one piece
 * handed at a time: the next only after the one before was taken whole.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { threadId } = require('worker_threads');
const SOCK = require('./sock-path.js');   // B-3767 unit 2: THE folder verdict (ensureSocketDir)
const { readExactSync, readExact, readWhole } = require('./read-exact.js');
const { ZSTD_SUPPORTED, ZSTD_CUT_OK, isZstPath, isZstBuffer, isSkippableFrame } = require('./discovery-facts');

const MB = 1024 * 1024;
const ZST_MAX_PLAIN = 256 * MB;    // a record that unpacks to more is refused by name (the page: «too large to show here»)
const ZST_CACHE_MAX = 24;          // copies kept
const ZST_CACHE_BYTES = 1024 * MB; // …and their bytes together (r15547 (4)): the oldest go first, the one just made never
const LAND_MS = 90000;             // one unpacking's own time, under the pool's deadline for it (UNPACK_MS): it ends by name, its worker alive
const UNPACK_MS = 120000;
const IN_PIECE = 64 * 1024, OUT_PIECE = 256 * 1024;   // what is in memory at once: a piece in, a piece out, and the frame's own window
const TMP_OLD_MS = 10 * 60000;     // an unfinished copy nobody can still be writing (a worker ended at its deadline)
const REFUSED_MAX = 256;
const DOOR_TRIES = 3;
const LIMITS = Object.freeze({ max: ZST_MAX_PLAIN, count: ZST_CACHE_MAX, bytes: ZST_CACHE_BYTES, ms: LAND_MS, inPiece: IN_PIECE, outPiece: OUT_PIECE });

const named = (code, message, more = null) => Object.assign(new Error(message), { code }, more);

// B-3767 unit 2 (主开发 11:40Z): the cache folder is judged before use — sock-path's ensureSocketDir (made 0700; a folder, not a link,
// this uid's, no group/other bits). A folder another user planted is refused BY NAME with the way out (a coded error, as the
// reader's other refusals are), never written through; a refusal is not kept, so a removed folder is used at the next read
/** where the plain copies lie: this user's own folder under the temporary one */
function plainDir() { let uid = ''; try { uid = String(os.userInfo().uid); } catch { uid = 'u'; } const dir = path.join(os.tmpdir(), `vibespace-zst-${uid}`); return dir; }
let _zstCacheDir = null;
function zstCacheDir() {
  if (_zstCacheDir) return _zstCacheDir;
  const dir = plainDir();
  const v = SOCK.ensureSocketDir(dir);
  if (!v.ok) throw named('EZSTCACHE', `the compressed-transcript cache ${dir} is refused: ${String(v.why).split(' — a socket')[0]} (the way out: start the hub again with TMPDIR set to a private folder — or have the folder's owner remove it (in a shared, sticky temp folder only its owner or root can))`);
  return (_zstCacheDir = dir);
}
/** compressed, by its name or by its first four bytes (a copy of a remote record keeps its bytes under a plain name) */
function fileIsZst(fp) {
  if (isZstPath(fp)) return true;
  let fd;
  try {
    fd = fs.openSync(fp, 'r');
    const b = Buffer.alloc(4);
    const n = readExactSync(fd, b, 0, 4, 0);   // r7700: the hub's one counted reader — four bytes or the file's end
    return n === 4 && isZstBuffer(b);
  } catch { return false; } finally { if (fd !== undefined) { try { fs.closeSync(fd); } catch (e) { console.warn(`[zst] a record's first bytes were read, its file did not close (${e.code || e.name})`); } } }
}
/** THE COPY's NAME, by the record's path, time and size (src/transcript-folds.js knows a file's lane by its first part) */
const copyKey = (fp) => crypto.createHash('sha1').update(fp).digest('hex').slice(0, 16);
const copyName = (fp, st) => `${copyKey(fp)}-${Math.round(st.mtimeMs)}-${st.size}.jsonl`;
const stateOf = (st) => `${st.ino}:${st.size}:${Math.round(st.mtimeMs)}`;
/** a copy that stands: a file with something in it (no copy is made of a record with no text; an empty one is another program's, or a torn disk's) */
const stands = (st) => st.isFile() && st.size > 0;
/** row B-333c: A RECORD GOES, AND ITS PLAIN COPIES BEFORE IT, of whatever time and size (a deleted conversation's words stood in them whole) → how many. A folder that is not there has none */
async function dropPlain(fp) {
  const dir = plainDir(), key = `${copyKey(fp)}-`; let names = [], n = 0;
  try { names = await fs.promises.readdir(dir); } catch (e) { if (e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')) return 0; throw e; }
  for (const x of names) if (x.startsWith(key)) { await fs.promises.rm(path.join(dir, x), { force: true }); n++; }
  return n;
}
/** can a Node of this version unpack such a record? (its zlib has zstd since 22.15 and 23.8) — asked of a paired machine's version; this one's
 *  own answer is ZSTD_SUPPORTED, read from its zlib */
function nodeUnpacks(version) {
  const m = /^v?(\d+)\.(\d+)\./.exec(String(version || ''));
  if (!m) return false;
  const major = Number(m[1]), minor = Number(m[2]);
  return major === 22 ? minor >= 15 : major === 23 ? minor >= 8 : major > 23;
}
const unsupported = (fp) => named('EZSTUNSUPPORTED', `compressed rollout needs node ≥22.15 (zstd), this is ${process.version}: ${path.basename(fp)}`);

/** Plain-text twin of a (possibly compressed) transcript path: a plain file is itself, a compressed one its standing copy. IT ONLY LOOKS.
 *  Throws coded errors: EZSTUNSUPPORTED (this node cannot unpack), EZSTNOTREADY (`params.fp`: ask the door), EZSTCACHE. */
function plainJsonlPath(fp) {
  if (!fp || !fileIsZst(fp)) return fp;
  if (!ZSTD_SUPPORTED) throw unsupported(fp);
  const out = path.join(zstCacheDir(), copyName(fp, fs.statSync(fp)));
  try { if (stands(fs.statSync(out))) return out; } catch { }
  throw named('EZSTNOTREADY', `the compressed record is not unpacked yet: ${path.basename(fp)}`, { params: { fp } });
}

/** ONE STRETCH: the stream from `at` until node ends it (a frame's end) or the file ends → { used, broken } — `used`: the bytes it took,
 *  `broken`: the unpacker's own refusal (what came before it is already handed to `take`). Our own faults (a read, a write, a bound) throw */
async function stretch(src, at, size, take, L) {
  const z = zlib.createZstdDecompress({ finishFlush: ZSTD_CUT_OK, chunkSize: L.outPiece });
  const closed = new Promise((res) => z.once('close', res));
  z.on('error', () => { });   // heard by the loop below; one that comes after it has nobody else to go to
  let fed = 0, fault = null, broken = null, taken = null;
  const feed = async () => {
    while (at + fed < size) {
      const n = Math.min(L.inPiece, size - at - fed), piece = Buffer.allocUnsafe(n);
      await readWhole(src, piece, 0, n, at + fed, 'a compressed record');   // a short one: the file changed under the read
      fed += n;
      await Promise.race([new Promise((res) => z.write(piece, res)), closed]);   // the piece is taken, or the stream is gone (a broken frame ends it without a word to the write)
      if (z.destroyed || z.bytesWritten < fed) return;   // the frame ended inside this piece: the stream has ended there, the rest is the next stretch's
      while (z.readableLength > 0 && !z.destroyed) await Promise.race([new Promise((res) => { taken = res; }), closed]);   // what it gave is handed on before it is fed again: a break in the next piece drops what still waits in the stream
    }
    z.end();
  };
  const fedAll = feed().catch((e) => { fault = fault || e; z.destroy(e); });
  try { for await (const piece of z) { try { await take(piece); } catch (e) { fault = fault || e; throw e; } if (taken) { const go = taken; taken = null; go(); } } }
  catch (e) { if (!fault) broken = (e && e.code) || 'unknown'; }
  z.destroy();
  await fedAll;
  if (fault) throw fault;
  return { used: z.bytesWritten, broken };
}
/** THE WALK over a compressed record's frames, each piece of plain text handed to `take` → { broken }. A skippable frame is
 *  stepped over, bytes that are no frame end the walk (as zstdDecompressFrames), a frame that is cut gives the text it covers, a broken
 *  one what came before the break — and ends the walk */
async function eachPlainPiece(src, size, take, L = LIMITS) {
  const head = Buffer.alloc(8);
  let at = 0;
  while (at < size) {
    head.fill(0);
    const n = await readExact(src, head, 0, 8, at);
    if (n === 8 && isSkippableFrame(head, 0)) { at += 8 + head.readUInt32LE(4); continue; }
    if (n < 4 || !isZstBuffer(head)) break;
    const r = await stretch(src, at, size, take, L);
    if (r.broken || !(r.used > 0)) return { broken: r.broken || 'no-progress' };
    at += r.used;
  }
  return { broken: null };
}
async function writeAll(fh, buf) {
  for (let off = 0; off < buf.length;) { const { bytesWritten } = await fh.write(buf, off, buf.length - off); off += bytesWritten; }
}
const standsAt = async (p) => { try { return stands(await fs.promises.stat(p)); } catch { return false; } };

/** THE ONE MAKER: `fp`'s plain copy, made or found standing → { plain } | { refused: 'EZSTBIG' | 'EZSTUNSUPPORTED', state }. `known`: the
 *  state (stateOf) it was refused for good in — the same file now: the same answer, nothing unpacked. Everything else throws, coded:
 *  EZSTBAD (no plain text in it), EZSTSLOW (past its time), EZSTMOVED (written to meanwhile), the storage's own errors */
async function landPlain(fp, { known = null, keep = null, limits = null } = {}) {
  const L = limits ? { ...LIMITS, ...limits } : LIMITS;
  if (!ZSTD_SUPPORTED) return { refused: 'EZSTUNSUPPORTED', state: null };
  const dir = zstCacheDir(), until = Date.now() + L.ms;
  const src = await fs.promises.open(fp, 'r');
  let tmp = null, dst = null, state = null;
  try {
    const st = await src.stat(), name = copyName(fp, st), out = path.join(dir, name);
    state = stateOf(st);
    if (await standsAt(out)) return { plain: out };
    if (known && known === state) return { refused: 'EZSTBIG', state };
    const part = `${out}.tmp-${process.pid}-${threadId}-${crypto.randomBytes(6).toString('hex')}`;   // a name nobody else has: the workers of one hub share its pid, and the hubs of two containers over one folder may too
    dst = await fs.promises.open(part, 'wx', 0o600); tmp = part;
    let total = 0;
    const walked = await eachPlainPiece(src, st.size, async (piece) => {
      total += piece.length;
      if (total > L.max) throw named('EZSTBIG', `the compressed record unpacks to more than ${Math.round(L.max / MB)} MB: ${path.basename(fp)}`);
      if (Date.now() > until) throw slow(fp, L.ms);
      await writeAll(dst, piece);
    }, L);
    if (!total) throw named('EZSTBAD', `the compressed record holds no readable text (${walked.broken || 'no frame'}): ${path.basename(fp)}`);
    const closing = dst; dst = null; await closing.close();
    const now = await fs.promises.stat(fp);
    if (stateOf(now) !== state) throw named('EZSTMOVED', `the compressed record was written to while it was unpacked: ${path.basename(fp)}`);
    await fs.promises.rename(part, out); tmp = null;
    if (walked.broken) console.warn(`[zst] a compressed record is broken (${walked.broken}) — the ${total} bytes of text before the break are shown`);
    await prune(dir, name, copyKey(fp), L, new Set(keep || [])).catch((e) => console.warn(`[zst] the folder of the unpacked copies was not tidied (${e.code || e.name})`));
    return { plain: out };
  } catch (e) {
    if (e && e.code === 'EZSTBIG') return { refused: 'EZSTBIG', state };
    if (e && e.code === 'ESHORTREAD') throw named('EZSTMOVED', `the compressed record grew shorter while it was unpacked: ${path.basename(fp)}`);   // it changed under the read: the door asks once more
    throw e;
  } finally {
    if (dst) await dst.close().catch((e) => console.warn(`[zst] the unfinished copy did not close (${e.code || e.name})`));
    if (tmp) await fs.promises.unlink(tmp).catch((e) => console.warn(`[zst] the unfinished copy was not removed (${e.code || e.name})`));
    await src.close().catch((e) => console.warn(`[zst] the compressed record did not close (${e.code || e.name})`));
  }
}
/** What goes from the folder after a copy landed: an older state's copy of the SAME record, an unfinished copy nobody writes any more, then
 *  the oldest past the count or the bytes — never the one just made, never one of a record whose reader is still at it (`keep`: the copies'
 *  keys): a history whose files together pass the bounds is read whole, the folder is over them until the next landing. A reader that
 *  finds its copy gone all the same (another process tidied) asks the door again */
async function prune(dir, made, key, L, keep) {
  const drop = async (f) => { try { await fs.promises.unlink(path.join(dir, f)); return true; } catch { return false; } };   // gone already, or not ours to take: the next landing asks again
  const rows = [], now = Date.now();
  for (const f of await fs.promises.readdir(dir)) {
    if (f === made) continue;
    let st; try { st = await fs.promises.stat(path.join(dir, f)); } catch { continue; }
    if (f.includes('.jsonl.tmp-')) { if (now - st.mtimeMs > TMP_OLD_MS) await drop(f); continue; }
    if (!f.endsWith('.jsonl')) continue;
    if (f.startsWith(key + '-')) { await drop(f); continue; }
    rows.push({ f, at: st.mtimeMs, size: st.size, held: keep.has(f.slice(0, f.indexOf('-'))) });
  }
  let count = rows.length + 1, bytes = rows.reduce((n, r) => n + r.size, 0) + (await fs.promises.stat(path.join(dir, made)).then((s) => s.size, () => 0));
  rows.sort((a, b) => a.at - b.at);
  for (const r of rows) {
    if (count <= L.count && bytes <= L.bytes) break;
    if (!r.held && await drop(r.f)) { count--; bytes -= r.size; }
  }
}

// ── THE DOOR ──
const _making = new Map();    // fp → the unpacking under way: every asker of that file waits on the one
const _refused = new Map();   // fp → { state, code }: refused for good in that state of the file (≤ REFUSED_MAX, the oldest go)
const _inHand = new Map();    // fp → how many asks are at it now: their copies are not tidied away under them
/** the records an ask is at, until the answer is read → the function that lets them go */
function hold(fps) {
  const mine = [...new Set((fps || []).filter(Boolean))];
  for (const fp of mine) _inHand.set(fp, (_inHand.get(fp) || 0) + 1);
  return () => { for (const fp of mine.splice(0)) { const n = _inHand.get(fp) - 1; if (n > 0) _inHand.set(fp, n); else _inHand.delete(fp); } };
}
/** `fp`'s copy stands, or a refusal → { plain } | { refused }. `send(fp, known, keep)` runs landPlain where it may run (a worker's op; an agent's
 *  own process); its failure — a worker that died, a deadline, a full disk — reaches every asker, and nothing is remembered of it */
function plainReady(fp, send) {
  const out = _making.get(fp);
  if (out) return out;
  const was = _refused.get(fp) || null;
  const job = Promise.resolve(send(fp, was && was.state, [..._inHand.keys()].map(copyKey))).then((r) => {
    _refused.delete(fp);
    if (r && r.refused && r.state) { _refused.set(fp, { state: r.state, code: r.refused }); if (_refused.size > REFUSED_MAX) _refused.delete(_refused.keys().next().value); }
    if (!r || (!r.plain && !r.refused)) throw named('EZSTBAD', `the unpacking of ${path.basename(fp)} answered nothing`);
    return r;
  }).finally(() => { if (_making.get(fp) === job) _making.delete(fp); });
  _making.set(fp, job);
  return job;
}

/** THE CAUSE a page names (src/lib/reader-words.js), for an error of this road — null: none of ours. `too-large` and `cannot-unpack` are
 *  FINAL: nothing changes by asking again */
function zstCauseOf(e) {
  const c = e && e.code;
  if (c === 'EZSTBIG') return 'too-large';
  if (c === 'EZSTUNSUPPORTED') return 'cannot-unpack';
  if (c === 'EZSTNOTREADY' || c === 'EZSTMOVED' || c === 'EZSTSLOW') return 'busy';
  if (c === 'EZSTBAD' || c === 'EZSTCACHE' || (e && e.unpacking && c !== 'ENOENT' && e.status !== 503)) return 'unreadable';   // a full disk, a denied file; a record that is gone and a reader that is down keep their own words
  return null;
}
const FINAL_CAUSES = Object.freeze(['too-large', 'cannot-unpack']);
/** …and the codes that are the FILE's for good: as it stands, no later ask of this hub shows it (a broken one with no text in it too) */
const STAYS = Object.freeze(['EZSTBIG', 'EZSTUNSUPPORTED', 'EZSTBAD']);
const refusedFor = (code, fp) => (code === 'EZSTUNSUPPORTED' ? unsupported(fp) : named('EZSTBIG', `the compressed record unpacks to more than ${Math.round(ZST_MAX_PLAIN / MB)} MB: ${path.basename(fp)}`));

/** the records an op's payload names beside its own: a history's `files`, or the files before a taken-back conversation's present one (`pieces.files`) */
const othersOf = (p) => [...((p && p.files) || []), ...((p && p.pieces && p.pieces.files) || [])];
/** …and all of them */
const filesOf = (p) => [p && p.fp, ...othersOf(p).map((f) => f && f.fp)].filter(Boolean);
/** the op's payload with the one refused for good MARKED (`refused`: its code), so that the others are still read: a hole, said in its place. The
 *  present file of a conversation taken back has its mark beside its earlier ones. null: the op names no other record — it refuses by that name */
function markRefused(p, fp, code) {
  const mark = (list) => list.map((f) => (f && f.fp === fp ? { ...f, refused: code } : f));
  if (p && Array.isArray(p.files)) return { ...p, files: mark(p.files) };
  if (!othersOf(p).length) return null;
  return { ...p, pieces: { ...p.pieces, files: mark(p.pieces.files), ...(fp === p.fp ? { refused: code } : {}) } };
}
/** which record an op's error asks the door for: the look's own word, or a copy that was gone when it was opened (its folder was pruned
 *  between the look and the open: the copy's name says whose it is) — null: the error is something else */
function askedFor(e, payload) {
  if (!e) return null;
  if (e.code === 'EZSTNOTREADY') return (e.params && e.params.fp) || (payload && payload.fp) || null;
  if (e.code !== 'ENOENT') return null;
  const m = /vibespace-zst-[^/\\]*[/\\]([0-9a-f]{16})-\d+-\d+\.jsonl/.exec(String(e.message || ''));
  if (!m) return null;
  return filesOf(payload).find((fp) => copyKey(fp) === m[1]) || null;
}
const DOOR = Symbol('the door stands round this pool');
/** THE DOOR ROUND A TRANSCRIPT POOL: an op that needs a copy not made yet waits here for it and is asked again, whoever asked it. A record
 *  refused for good: the op refuses by that name — or, where an op names several files (othersOf), it is asked with that one marked
 *  (markRefused), so the others are still read. Every file of the ask is held in hand meanwhile. A pool that runs in place (an agent)
 *  unpacks in its own process. `door: false` (a caller inside a line of its own): nothing is waited for here — the error names the record
 *  (`needs`), the caller leaves its line, asks `unpack`, and comes back */
function withDoor(pool) {
  if (!pool || typeof pool.call !== 'function' || pool[DOOR]) return pool;
  const call = pool.call;
  const send = pool.inPlace
    ? (fp, known, keep) => within(landPlain(fp, { known, keep }), UNPACK_MS, () => slow(fp, UNPACK_MS))
    : (fp, known, keep) => call.call(pool, 'unpack', { fp, known, keep }, { lane: 'unpack', timeoutMs: UNPACK_MS });
  const again = async (op, payload, opts, first) => {
    const letGo = hold(filesOf(payload));
    try { return await tries(op, payload, opts, first); } finally { letGo(); }
  };
  const tries = async (op, payload, opts, first) => {
    let e = first, p = payload;
    for (let n = 0, most = DOOR_TRIES + othersOf(p).length; n < most; n++) {
      const fp = askedFor(e, p);
      if (!fp) throw e;
      let r;
      try { r = await within(plainReady(fp, send), opts && opts.waitMs, stillUnpacking); } catch (x) {   // an asker with a time of its own (a search) leaves at it; the unpacking goes on for its next ask
        if (x && x.code === 'EZSTMOVED') { e = named('EZSTNOTREADY', x.message, { params: { fp } }); continue; }
        if (x && typeof x === 'object') x.unpacking = true;
        if (!(x && x.code === 'EZSTBAD' && othersOf(p).length)) throw x;
        r = { refused: x.code };   // no text in it: the others are still read
      }
      if (opts && opts.signal && opts.signal.aborted) throw Object.assign(new Error('the request was closed before its turn'), { status: 499, code: 'request_gone' });
      if (r.refused) {
        const marked = markRefused(p, fp, r.refused);
        if (!marked) throw refusedFor(r.refused, fp);
        p = marked;
        if (opts && typeof opts.onMarked === 'function') opts.onMarked(p);   // an ask answered in pages (src/adapters/codex.js foldedCall) asks its next one with these marks
      }
      try { return await call.call(pool, op, p, opts); } catch (x) { e = x; }
    }
    throw e;
  };
  pool.call = (op, payload, opts) => {
    const a = call.call(pool, op, payload, opts);
    if (!a || typeof a.then !== 'function') return a;
    if (!opts || opts.door !== false) return a.then(undefined, (e) => again(op, payload, opts, e));
    return a.then(undefined, (e) => { const fp = askedFor(e, payload); if (fp) e.needs = fp; throw e; });
  };
  pool.unpack = (fp) => plainReady(fp, send);   // the door itself, for a reader that asks no op (a resume's look at the end of a record)
  pool[DOOR] = true;
  return pool;
}
/** past `ms` the asker is told `late()`; what it waited on goes on (no `ms`: it waits to the end) */
function within(p, ms, late) {
  if (!(ms > 0)) return p;
  let t = null;
  return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(late()), ms); })]).finally(() => clearTimeout(t));
}
const slow = (fp, ms) => named('EZSTSLOW', `the compressed record was not unpacked within ${Math.round(ms / 1000)} s: ${path.basename(fp)}`);
const stillUnpacking = () => Object.assign(new Error('the compressed record is still being unpacked — try again in a moment'), { status: 503, code: 'unpack_busy' });
/** fileIsZst for a loop, by the first bytes (a file that cannot be opened throws) */
async function isZstFile(fp) {
  const fh = await fs.promises.open(fp, 'r'), b = Buffer.alloc(4);
  let n = 0;
  try { n = await readExact(fh, b, 0, 4, 0); } finally { await fh.close().catch((e) => console.warn(`[zst] a record's first bytes were read, its file did not close (${e.code || e.name})`)); }
  return n === 4 && isZstBuffer(b);
}
/** plainJsonlPath FOR A LOOP: every file call awaited, and a copy that does not stand is asked of `unpack(fp)` (a pool's `unpack`) and waited
 *  for, `ms` at most → the plain path; what cannot be shown is thrown by name */
async function plainPathAsync(fp, unpack, ms = 0) {
  if (!isZstPath(fp) && !(await isZstFile(fp))) return fp;
  if (!ZSTD_SUPPORTED) throw unsupported(fp);
  const out = path.join(zstCacheDir(), copyName(fp, await fs.promises.stat(fp)));
  if (await standsAt(out)) return out;
  const r = await within(unpack(fp), ms, stillUnpacking);
  if (r.refused) throw refusedFor(r.refused, fp);
  return r.plain;
}
/** a reader that runs on a thread of its own (the search index's) waits for the copy there, then reads → true, or the refusal thrown */
async function unpackedHere(fp) {
  if (!fp || !fileIsZst(fp)) return true;
  const r = await plainReady(fp, (f, known, keep) => landPlain(f, { known, keep }));
  if (r.refused) throw refusedFor(r.refused, fp);
  return true;
}

module.exports = {
  dropPlain,
  ZST_MAX_PLAIN, ZST_CACHE_MAX, ZST_CACHE_BYTES, UNPACK_MS, FINAL_CAUSES, STAYS,
  zstCacheDir, fileIsZst, isZstFile, plainJsonlPath, landPlain, eachPlainPiece, plainReady, hold, withDoor, plainPathAsync, unpackedHere, zstCauseOf, nodeUnpacks, refusedFor,
};
