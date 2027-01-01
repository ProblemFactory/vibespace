/**
 * safe-fs-worker.js — the fs executor that runs inside each SafeFs worker_thread.
 *
 * WHY THIS EXISTS / WHY EVERY OP IS SYNCHRONOUS:
 *   libuv's thread pool is PROCESS-GLOBAL and shared by the main thread AND all
 *   worker_threads. So async fs (fs.promises / streams) in a worker would draw
 *   from the SAME pool as main — a hung mount would starve everyone anyway, and
 *   the isolation would be a lie. The isolation comes from SYNC fs running on
 *   the worker's OWN dedicated event-loop THREAD: a statSync on a wedged mount
 *   blocks THIS worker's thread only, leaving main's event loop and the shared
 *   thread pool completely free. SafeFs (main) enforces a per-call deadline and
 *   terminate()s a wedged worker, spawning a replacement. Therefore: NEVER
 *   introduce async fs / streams here — that would silently re-share main's pool.
 *
 * runOp() stays pure and exported for the suites (a RED control plants the release's in-main road with it). SafeFs never
 * runs it on the main thread (B-3b03): with no live worker a call is refused by name.
 */

'use strict';

const fs = require('fs');
const { readExactSync } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const FC = require('./fd-close.js');   // B-ddf3 unit 3 (r4634): a sync the file system does not do lands, said once (syncUnsupportedLands)
const path = require('path');
const { StringDecoder } = require('string_decoder');
const { threadId } = require('worker_threads');

// Own thread-pool sizing (documentational — we use SYNC fs so the pool is
// barely touched; the real isolation is sync-on-worker-thread, see the header).
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '8';

// Quote-aware CSV field split — MIRRORS splitCsvLine in src/routes/files.js
// (kept in lockstep so csvRange returns byte-identical rows). If you change one,
// change the other.

function splitCsvLine(line, sep) {
  const out = [];
  let cur = '', inQ = false, wasQuoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = false;
      } else cur += ch;
    } else if (ch === '"' && cur === '') {
      inQ = true; wasQuoted = true;
    } else if (ch === sep) {
      out.push(wasQuoted ? cur : cur.trim()); cur = ''; wasQuoted = false;
    } else cur += ch;
  }
  out.push(wasQuoted ? cur : cur.trim());
  return out;
}

// lane file-preview-mount (userW inc-mvq4hn9x): a document preview's WHOLE file, bounded — a regular file over `capBytes`
// is refused by name (status 413, its size) before a byte is read. r2: the READ is the bound, not the stat — a FIFO, a
// special file or a file that grows reads at most cap + 1 bytes, and the (cap + 1)th byte says «too big» (its size
// unknown: «over N MB»). The read runs on this worker's thread: on the main thread the mount guard refuses a sync read of
// a storage mount (src/server/sync-fs-witness.js) and an async one waits in the shared pool.
function readCapped(p, capBytes) {
  const capMb = Math.round(capBytes / 1048576);
  const tooBig = (size) => Object.assign(new Error(size != null ? `file too large to preview (${(size / 1048576).toFixed(1)} MB > ${capMb} MB)` : `file too large to preview (over ${capMb} MB)`), { status: 413, size });
  const fd = fs.openSync(p, 'r');
  try {
    const st = fs.fstatSync(fd);
    if (capBytes && st.isFile() && st.size > capBytes) throw tooBig(st.size);
    const want = capBytes ? capBytes + 1 : Infinity;
    const chunks = [];
    let got = 0;
    while (got < want) {
      const room = Math.min(want - got, 1 << 20);
      const b = Buffer.allocUnsafe(room);
      const n = readExactSync(fd, b, 0, room, null);   // r7700: the counted reader — a count under the room is the file's end
      if (!n) break;
      chunks.push(n === room ? b : b.subarray(0, n));
      got += n;
      if (n < room) break;
    }
    if (capBytes && got > capBytes) throw tooBig(undefined);
    return chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, got);
  } finally { fs.closeSync(fd); }
}

// ── Op implementations. Each returns { result } and optionally { transfer }
// (a list of ArrayBuffers to hand off zero-copy). All paths are ALREADY resolved
// by the main process (path.resolve/safePath) — the worker never re-derives or
// validates paths; it just executes. ──
// THE STAGED COPY (#22; B-ddf3 unit 3, lane bl-vault, r4361): a copy into `<dest>.vs-partial-<tag>`, EVERY file of it synced, then renamed
// over `dest` — the one road of copy() and of move()'s cross-device fallback (a crash mid-copy never leaves a truncated dest at the final
// name, and a power loss never leaves a name over bytes not on disk); a failed copy or sync removes the partial and throws by name
// THE PARTIAL's NAME IS ITS CALL's OWN (主开发 r5732, the round w8d746f98's should): `<dest>.vs-partial-<tag>` — the route hands its tag
// (its progress poll watches that name), any other caller gets one made here (pid, thread, time, a count). Two copies of one name at once
// never put each other's partial in place, and nothing that stands is removed first (a person's own `<name>.vs-partial` stays theirs)
let partSeq = 0;
const tagOf = (tag) => (typeof tag === 'string' && /^[A-Za-z0-9-]{1,48}$/.test(tag) ? tag : `${process.pid}-${threadId}-${Date.now().toString(36)}-${++partSeq}`);
// row B-420a (主开发 r9362 (a)): A LARGE FILE IS WRITTEN IN PIECES — a regular file over PIECE_AT (64 MiB) is copied into its stage in
// PIECE (8 MiB) pieces, the Cancel's mark read between pieces; a smaller one keeps its one copy (fs.cpSync: its speed, a clone where the
// disk makes one). A suite reaches both numbers through the call's `piece` ({at, size, holdMs}: a hold after each piece, ≤ 1 s) — the
// routes never hand it
const PIECE_AT = 64 * 1024 * 1024, PIECE = 8 * 1024 * 1024;
const pieceOf = (o) => { const p = o && o.piece; return p && Number(p.at) > 0 && Number(p.size) > 0 ? { at: Number(p.at), size: Math.floor(Number(p.size)), holdMs: Math.min(1000, Math.max(0, Number(p.holdMs) || 0)) } : { at: PIECE_AT, size: PIECE, holdMs: 0 }; };
/** ONE FILE into its stage (`d`, the paste's own): in pieces when it is large and a Cancel can be carried (`o.cancel`), else in one copy.
 *  `l` is the caller's own lstat of `s`. A Cancel between pieces throws the CANCELLED stop with how much of THIS file had landed (`bytes`
 *  of `size`); the stage is removed by its owner's catch (the paste's record, never a name's looks) */
let RENAMED = false;   // 主开发 r9783 (2): the ITEM of this move taken by ONE rename (its path): nothing was written — the row's words after a late Cancel
let PIECED = false;   // the ITEM of this op written in pieces, its path (runOp says it in the answer of copy and move: the row's words after a late Cancel); an inner file of a folder is not the item
// 主开发 r12427: THE STAGE NEVER CARRIES EITHER BIT — Node's copy gives the source's WHOLE mode at once (libuv's copyfile sets it on the
// new file), so a regular file whose source carries the set-user or set-group bit is written by the loop below whatever its size, its mode
// without them; the stage's sync walk gives them back only where the file stands owned as its source (stagePart)
const BITS = 0o6000;
const noLonger = (s) => Object.assign(new Error(`${path.basename(s)} is no longer a regular file`), { code: 'ENOENT', path: s });   // r12956 (a) / r13007 (B): «it was no longer there» (WHY.ENOENT), the existing words — a link or a special kind at the name at the open
function copyOneCarried(s, d, o, l) {
  if (o && typeof o.afterRead === 'function') o.afterRead(s);   // r12955: a suite's seam between the walk's read and the copy (a suite calls stageCopy itself; no road hands it)
  const pc = pieceOf(o), pieced = !!(o && o.cancel && l && l.isFile() && l.size > pc.at), bits = !!(l && l.isFile() && (l.mode & BITS));
  if (!pieced && !bits) { fs.cpSync(s, d); return null; }   // Node's one-item copy: no map entry (the sync walk allows no bit)
  let rfd = null, wfd = null, pos = 0, fault = null, f = null;
  try {
    try { rfd = fs.openSync(s, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0) | (fs.constants.O_NONBLOCK || 0)); }   // r12956 (a): no-follow (a link swapped in is refused by the open) and non-blocking (a pipe swapped in never holds the worker)
    catch (oe) { if (oe && oe.code === 'ELOOP') throw noLonger(s); throw oe; }
    // 主开发 r13007 (B): EVERYTHING FROM THE ONE OPEN DESCRIPTOR — its kind (a regular file, else «it was no longer there»), its mode (written
    // without the two bits), its two bits and owner pair (the map entry the sync walk gives from) and its size (the loop's bound): a name
    // swapped for another regular file after the walk's read lands as ITSELF, as a copy started a moment later would land it
    f = fs.fstatSync(rfd);
    if (!f.isFile()) throw noLonger(s);
    const buf = Buffer.allocUnsafe(pieced ? pc.size : Math.max(1, Math.min(pc.size, f.size))), mode = f.mode & 0o7777 & ~BITS;
    wfd = fs.openSync(d, 'wx', mode);   // the stage's own new file: never one that stood
    fs.fchmodSync(wfd, mode);   // 主开发 r9453 (a): the source's EXACT mode (the open's is cut by the hub's mask), as cpSync gives a smaller file — the two bits never (r12427)
    if (pieced) PIECED = s;   // the row's words: an item written in pieces (a small file carrying a bit is written whole)
    while (pos < f.size) {
      if (pos > 0 && cancelAsked(o)) throw Object.assign(CANCELLED(), { inFile: true, bytes: pos, fileSize: f.size, params: { inFile: true, bytes: pos, size: f.size } });   // its parts cross the thread as parts
      const n = readExactSync(rfd, buf, 0, Math.min(buf.length, f.size - pos), pos);   // r7700: the counted reader
      if (n <= 0) break;
      for (let off = 0; off < n;) off += fs.writeSync(wfd, buf, off, n - off, pos + off);
      pos += n;
      if (pc.holdMs) { try { Atomics.wait(PACE_CELL, 0, 0, pc.holdMs); } catch { } }   // a suite's hold, after each piece (its seam only)
    }
    if (pos !== f.size) throw Object.assign(new Error(`${path.basename(s)} changed while it was copied: ${pos} of ${f.size} bytes read`), { code: 'EIO', path: s });   // a file that grew after the open lands at the descriptor's size; one that shrank fails here
  } catch (e) { fault = e; }
  if (wfd != null) { try { fs.closeSync(wfd); } catch (ce) { if (!fault) fault = ce; } wfd = null; }   // a failed close of the written file fails the copy
  if (rfd != null) { try { fs.closeSync(rfd); } catch (ce) { console.warn(`[safe-fs] a copied file's source could not be closed (${(ce && ce.code) || (ce && ce.name) || 'failed'})`); } rfd = null; }   // 主开发 r13028: the house form — the code, else the error's name (never its message)
  if (fault) throw fault;
  return { bits: f.mode & BITS, uid: f.uid, gid: f.gid };   // r13007 (B): what the descriptor said, for the sync walk's map
}
// 主开发 r12885: THE WALK DECIDES EVERY KIND FROM ITS ONE lstat — a folder is made, a REGULAR FILE copied (Node's copy is handed regular
// files only: what a Node version does with any other kind never decides what a person's copy holds — on Node 24 its one-item copy refuses
// a link to a folder, ERR_FS_EISDIR, and a dangling link, ENOENT), a LINK copied by the walk itself (readlink, then symlink: its
// target as written, r12900; a dangling link the same, its target
// never read), anything else (a pipe, a socket, a device) refused by a code of ours, ESPECIAL, by the item's own source path (r12889: the
// line a person meets names the item and its cause). 主开发 r12900: A LINK IS COPIED AS WRITTEN, on every road of this machine (the walk,
// the plain road, the merge with Replace; a move with Replace already wrote it so) — as the paired machine's copy writes it: a copied
// tree is a tree of its own (an inner link points inside the copy, a moved tree's inner links never at a folder that is gone); the
// release line writes a relative target resolved into the SOURCE tree until the train ships
const copyLink = (s, d) => { fs.symlinkSync(fs.readlinkSync(s), d); };
const kindNotCopied = (s, l) => Object.assign(new Error(`${path.basename(s)} is ${l.isFIFO() ? 'a pipe' : l.isSocket() ? 'a socket' : 'a device'}, which cannot be copied`), { code: 'ESPECIAL', path: s });
function stagePart(src, dest, tag, o = {}) {   // the copy into `<dest>.vs-partial-<tag>`, every file of it synced; → the partial's path (renamed by the caller)
  const part = `${dest}.vs-partial-${tagOf(tag)}`;
  try {
    const bitsAt = new Map();   // 主开发 r12427 / r12871 (1): a staged file whose source carries a bit → what the copy's OWN read said (its two bits, its owner pair)
    {   // a file alone is one step of the same walk; with no Cancel the same walk too (r12427: never Node's recursive copy, which gives a bit)
      // 主开发 r7823 (1): A PLAIN COPY HOLDS ITS CANCEL TOO — a folder copied to a new name is staged FILE BY FILE, the Cancel's mark read
      // between files (r7516 (1)); a Cancel ends the stage and its partial is taken back below — nothing landed, so nothing is said
      // landed; a folder made here gets its source's mode back once its files are in
      const modes = [];
      for (const stack = [[src, part]]; stack.length;) {
        const [s, d] = stack.pop(), l = fs.lstatSync(s);
        if (l.isDirectory()) { fs.mkdirSync(d, { mode: 0o700 }); modes.push([d, l.mode & 0o7777]); for (const n of fs.readdirSync(s)) stack.push([path.join(s, n), path.join(d, n)]); continue; }
        if (cancelAsked(o)) throw CANCELLED();
        if (o.cancel && !o.paced) testPace(s);   // a merge paced this file already (its own walk); the walk with no Cancel was never paced
        if (l.isSymbolicLink()) { copyLink(s, d); continue; }   // r12885: a link copied by the walk itself, never by Node's one-item copy
        if (!l.isFile()) { if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, l); }   // r12885: a pipe, a socket, a device — refused by a code of ours, by its source path; 主开发 r13111 (A): on a COPY one INSIDE the folder is left out and counted (said at the copy's end), its own source or a move's refused
        { const got = copyOneCarried(s, d, o, l); if (got && got.bits) bitsAt.set(d, got); }   // row B-420a: a large file in pieces, the mark read between them; r13007 (B): the map entry from the OPEN DESCRIPTOR's own stat
      }
      for (const [d, m] of modes.reverse()) fs.chmodSync(d, m);
    }
    // B-ddf3 (lane bl-vault, r4361): every file of the partial synced ONCE at the end of the copy (a file, or each file of a tree), here on
    // the pool's own thread (never the hub's loop); a failed sync is a failed copy, said by name (the partial removed below)
    for (const stack = [part]; stack.length;) {
      const p = stack.pop(), lst = fs.lstatSync(p);
      if (lst.isDirectory()) { for (const n of fs.readdirSync(p)) stack.push(path.join(p, n)); continue; }
      if (!lst.isFile()) continue;
      // 主开发 r12178 F2 / r12205 (B), r12427: NO SET-USER OR SET-GROUP BIT ON A FILE THAT DOES NOT STAND OWNED AS ITS SOURCE, AND NONE ON
      // THE STAGE AT ALL — the copy wrote every file without them (copyOneCarried); here, in this one walk of the stage (its sync, never a
      // walk of its own), a staged FILE whose source carried either bit WHEN THE COPY READ IT (r12871 (1): that one read, never the source's path
      // looked at again — a source changed meanwhile neither gives new bits to the old bytes nor takes them away) gets those bits only where it stands owned as its source
      // (uid AND gid equal: POSIX cp -p, «If the user ID or the group ID cannot be duplicated, the file permission bits S_ISUID and S_ISGID
      // shall be cleared»), as the release's copy kept them; a folder keeps its mode (its source's, the release's the same)
      { const b = bitsAt.get(p), allowed = b && lst.uid === b.uid && lst.gid === b.gid ? b.bits : 0; if ((lst.mode & BITS) !== allowed) fs.chmodSync(p, (lst.mode & 0o7777 & ~BITS) | allowed); }   // r12427 / r12871 (1) / r12955 (1): EXACTLY the bits the one read allows — given where owned as its entry's owner pair, else NONE (taken away too: a file Node's copy gave a bit the read never saw); a refusal fails the copy
      let fd = null, fault = null;
      try { fd = fs.openSync(p, 'r'); } catch (oe) { fault = oe; }   // the open its own try: only the sync's answer may read «no sync» (r4634)
      if (fd != null) { try { fs.fsyncSync(fd); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a copy across devices', (l) => console.warn(`[safe-fs] ${l}`))) fault = se; } }
      if (fd != null) { try { fs.closeSync(fd); } catch (ce) { if (!fault) fault = ce; } }
      if (fault) throw Object.assign(new Error(`${path.basename(dest)} could not be put on disk (${(fault && fault.code) || 'failed'}) — not saved, nothing was replaced`), { code: (fault && fault.code) || 'EIO', path: path.join(src, path.relative(part, p)) });   // r7975 (1): the file it failed at, by its SOURCE path (a coded stop names it, never the partial)
    }
    return part;
  } catch (e) { try { fs.rmSync(part, { recursive: true, force: true }); } catch {} throw e; }
}
// B-1db4 (主开发 r6556): `keep` — a copy that must NOT replace (an upload or a paste without the person's word) takes a FILE's final
// name by link(2), which refuses a name made while the bytes were copied (EEXIST) where rename(2) would replace it; the part then goes
// (one that cannot is a leftover, never a failure: the file landed). A folder, or a disk with no hard links (NO_HARD_LINK), keeps the
// rename — its window, said in the kb (Node gives no RENAME_NOREPLACE)
function stageCopy(src, dest, tag, keep = false, o = {}) {
  const part = stagePart(src, dest, tag, o);
  try {
    if (keep && fs.lstatSync(part).isFile()) {
      let linked = false;
      try { fs.linkSync(part, dest); linked = true; }
      catch (e) { if (e.code === 'EEXIST') throw Object.assign(new Error(`EEXIST: dest exists: ${dest}`), { code: 'EEXIST' }); if (!NO_HARD_LINK.has(e.code)) throw e; }
      if (linked) { try { fs.unlinkSync(part); } catch { } return; }
    }
    fs.renameSync(part, dest);
  } catch (e) { try { fs.rmSync(part, { recursive: true, force: true }); } catch {} throw e; }
}
// B-ddf3, the overwrite road (lane bl-vault, 主开发 r5680): copy({overwrite}) keeps the release's MERGE — what only the destination holds
// stays — but EACH FILE lands whole through its own synced partial (stageCopy), so a crash or a power loss mid-copy leaves every file
// either the old one or the new one, never torn or empty, and a failed sync is a failed copy said by name (the old file standing). It
// walks the source on the pool's worker thread (never the hub's loop); a link is copied by the walk itself and a pipe, a socket or a device refused (r12885).
// A SYMBOLIC LINK AT THE DESTINATION IS NEVER FOLLOWED (主开发 r5732, the round w8d746f98's MUST): where the merge expects a FOLDER and
// finds a link or a file — at the top or anywhere deeper — or puts a file where a folder stands, it REFUSES BY NAME before anything is
// replaced (`mergeRefusal`: the whole walk read first); the folder made or found is read again by lstat before anything goes into it
// 主开发 r7975 (3): A REFUSAL AND A STOP CARRY THEIR PARTS — the name, the kind, the count, the folder, the file and the why ride the error as
// fields (posted across the thread with it), never parsed back out of one English line over a person's own names (a folder «a: b», a file
// named like a reason): `refused` marks the kind refusal before anything landed, `standsWhy` the kind's own words, `params` the parts
const kindOf = (what) => (what.startsWith('a folder') ? 'folder' : what.startsWith('a file') ? 'file' : 'link');
const STANDS_WHY = Object.freeze({ folder: 'a folder stands in its place', file: 'a file stands in its place', link: 'a link stands in its place' });
const refusal = (d, dest, what) => { const name = path.relative(path.dirname(dest), d) || path.basename(d), kind = kindOf(what); return Object.assign(new Error(`${name} is ${what} — nothing was replaced`), { code: what.startsWith('a folder') ? 'EISDIR' : 'ENOTDIR', refused: true, standsWhy: STANDS_WHY[kind], params: { name, kind } }); };
const metAt = (what) => Object.assign(new Error(`it is ${what}`), { standsWhy: STANDS_WHY[kindOf(what)] });   // a kind met midway: its words by field
// fresh read 3 (S4): a kind met in the MIDDLE of a walk (a case-folding disk, a destination changed since the walk was read) — after files
// landed it is a stop with its count, never «nothing was replaced»
const metMidway = (landed, total, shown, d, dest, what) => (landed ? stopped(landed, total, shown, path.relative(dest, d) || path.basename(d), metAt(what)) : refusal(d, dest, what));
const standsAs = (l) => (l.isSymbolicLink() ? 'a link, not a folder (a copy never writes through a link)' : 'a file, not a folder');
function mergeRefusal(src, dest, stood = null, leaveOut = false) {   // stood: the files that stand where the copy writes (r6651 (6): its count said)
  for (const stack = [[src, dest]]; stack.length;) {
    const [s, d] = stack.pop(), sl = fs.lstatSync(s);
    if (leaveOut && s !== src && !sl.isDirectory() && !sl.isFile() && !sl.isSymbolicLink()) continue;   // 主开发 r13480 (1): an item a COPY leaves out (r13111 (A)) never refuses it here (the flag from a copy alone, never a move)
    let dl = null;
    try { dl = fs.lstatSync(d); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (!dl) continue;   // nothing stands there: nothing below it to read
    if (sl.isDirectory()) {
      if (!dl.isDirectory()) return refusal(d, dest, standsAs(dl));
      for (const n of fs.readdirSync(s)) stack.push([path.join(s, n), path.join(d, n)]);
    } else if (dl.isDirectory()) return refusal(d, dest, 'a folder, not a file');
    else if (stood) stood.add(d);
  }
  return null;
}
// 主开发 r6651 (6), handed from lane bl-vault, and round 3's second follow (r7340 F1): a stop after files landed says HOW MANY landed of how
// many — now the ONE sentence of every road (plainStop, below), never «nothing was replaced»
// B-e0df round 3 (r6076 (2), one word one thing): the MOVE's merge and the LANDING (moveMerge, below) COUNTED — a stop in the middle (a
// full disk, a sync that fails) says what had landed as the folder roads between machines say it: «landed N of M in <dest>: <name>: <why>»
// (the refusal before anything stays as it was); THIS machine's copy with Replace says its own count (r6651 (6), above)
const filesIn = (root, found = null) => { let n = 0; for (const st = [root]; st.length;) { const p = st.pop(), l = fs.lstatSync(p); if (l.isDirectory()) { for (const x of fs.readdirSync(p)) st.push(path.join(p, x)); } else { n++; if (found && !l.isFile() && !l.isSymbolicLink()) { found.specials = (found.specials || 0) + 1; if (!found.at) found.at = [p, l]; } } } return n; };   // r12956 (d): `found` keeps the first pipe, socket or device met
const stopped = (landed, total, dest, rel, e) => Object.assign(new Error(`landed ${landed} of ${total} in ${dest}: ${rel}: ${(e && e.message) || e}`), { code: (e && e.code) || 'EIO', landed, total });
// round 3's second follow (主开发 r7340 F1 / r7516 (2)): THIS machine's copy and move with Replace say their stop in ONE sentence, nothing
// landed included — «landed N of M in <the folder pasted into>: <file>: <why>» — the why from the error's CODE in plain words (these very
// phrases are the page's keys: src/routes/files.js mergeStopped codes the sentence, the page words it in three languages), never the
// call's own words, a source path or a partial's name
const WHY = Object.freeze({ EACCES: 'permission denied', EPERM: 'permission denied', ENOSPC: 'the disk is full', EDQUOT: 'the disk is full', EROFS: 'the disk is read-only', EIO: 'the disk could not read or write it', ENOENT: 'it was no longer there', ENAMETOOLONG: 'its name is too long for that disk', EMFILE: 'too many files were open', ENFILE: 'too many files were open', ESPECIAL: 'it is a socket, a pipe or a device, which cannot be copied' });   // ESPECIAL: the walk's own refusal (主开发 r12885 / r12889)
// a refusal met mid-walk keeps its kind — by its FIELD (r7975 (3): a file's own name never decides the why)
const whyOf = (e) => { if (e && e.cancelled) return 'cancelled'; if (e && e.standsWhy) return e.standsWhy; return WHY[e && e.code] || 'it could not be copied'; };
const plainStop = (landed, total, dest, rel, e) => { const why = whyOf(e); return Object.assign(new Error(`landed ${landed} of ${total} in ${dest}: ${rel}: ${why}`), { code: (e && e.code) || 'EIO', landed, total, params: { landed, total, dest, file: rel, why, ...(e && e.inFile ? { bytes: e.bytes, size: e.fileSize } : {}) }, ...(e && e.cancelled ? { cancelled: true } : {}) }); };   // row B-420a: a Cancel inside a large file says how much of it had landed
// r7516 (1): the Cancel's MARK read BETWEEN files — nothing that landed before the press is removed or moved back
const cancelAsked = (o) => !!(o && o.cancel && fs.existsSync(o.cancel));
// 主开发 r7889: A TEST's PACE (scripts/test-paste-merge-chrome ④/⑤) — with VIBESPACE_TEST_MERGE_PACE_MS in the hub's environment each file
// of a merge or of a staged copy waits that long (at most 1 s) on THIS worker thread, so a Cancel lands while the copy runs on any machine;
// unset (every hub a person runs), nothing waits
const PACE_MS = Math.max(0, Math.min(1000, Number(process.env.VIBESPACE_TEST_MERGE_PACE_MS) || 0)), PACE_CELL = new Int32Array(new SharedArrayBuffer(4));
// 主开发 r7989 (ii): A TEST's HOLD ON ONE NAMED FILE (scripts/test-paste-merge-chrome ⑥) — VIBESPACE_TEST_MERGE_HOLD_FILE='<name>:<ms>' in the
// hub's environment holds the write of the file of THAT name that long (at most 3 s), AFTER the Cancel's last look before it: a Cancel pressed
// while ONE file is written in one piece lands in the very window the copy cannot stop. Unset (every hub a person runs), nothing waits
const HOLD = (() => { const m = /^([^:/]+):(\d+)$/.exec(String(process.env.VIBESPACE_TEST_MERGE_HOLD_FILE || '')); return m ? { name: m[1], ms: Math.min(3000, Number(m[2])) } : null; })();
const testPace = (s = null) => { if (PACE_MS) { try { Atomics.wait(PACE_CELL, 0, 0, PACE_MS); } catch { } } if (HOLD && s && path.basename(String(s)) === HOLD.name) { try { Atomics.wait(PACE_CELL, 0, 0, HOLD.ms); } catch { } } };
// 主开发 r7823 (2): a stop BEFORE the first file (the source's count, the refusal's look over both trees) says the one coded sentence
// too — «nothing landed in <the folder pasted into>: <file>: <why>» — never the system's own words with the source's full path
const nothingLanded = (shown, rel, e) => { const why = whyOf(e); return Object.assign(new Error(`nothing landed in ${shown}: ${rel}: ${why}`), { code: (e && e.code) || 'EIO', params: { landed: 0, total: null, dest: shown, file: rel, why } }); };
const before = (fn, src, shown) => {
  try { return fn(); } catch (e) {
    if (!e || !e.code || e.cancelled || e.refused || e.code === 'EEXIST') throw e;   // a refusal keeps its own coded words (by its mark, r7975 (1)); a name made meanwhile is the question's own road
    const r = e.path ? path.relative(src, String(e.path)) : '';
    throw nothingLanded(shown, r && !r.startsWith('..') ? r : path.basename(String(e.path || src)), e);
  }
};
// r7823 (2): this machine's MOVE words a kind met midway as the copy does — the plain sentence (its «why» a kind that stands in its place)
const metMidwayPlain = (landed, total, shown, d, dest, what) => (landed ? plainStop(landed, total, shown, path.relative(dest, d) || path.basename(d), metAt(what)) : refusal(d, dest, what));
const CANCELLED = () => Object.assign(new Error('cancelled'), { code: 'ECANCELED', cancelled: true });
// r12885: the merge's link — made beside its name, then ONE rename puts it there (a file or a link standing at the name replaced, never
// written through); a refusal takes the made link back. 主开发 r13014 A4: a regular file standing where the source has a link is REPLACED
// (what Replace asks), where the release's call answered that the name stands
const linkAtName = (s, d, tag) => { const p = `${d}.vs-partial-${tagOf(tag)}`; copyLink(s, p); try { fs.renameSync(p, d); } catch (e) { try { fs.rmSync(p, { force: true }); } catch { } throw e; } };
function mergeOver(src, dest, tag, o = {}) {
  const stood = new Set(), no = before(() => mergeRefusal(src, dest, stood, !!o.leaveOut), src, o.shown || dest);
  if (no) throw no;
  const total = before(() => { const found = {}, n = filesIn(src, found); if (found.at && (!o.leaveOut || found.at[0] === src)) throw kindNotCopied(found.at[0], found.at[1]); return n - (o.leaveOut ? found.specials || 0 : 0); }, src, o.shown || dest);   // r7340 F1: the count says «of how many»; r12956 (d): a pipe, a socket or a device in the source ends the merge as nothing landed, by its path, BEFORE any file is replaced (the count's own walk: no second one)
  let landed = 0, rel = path.basename(src), one = false;   // one: a FILE pasted (no folder merged) — said from the folder it lands in, by its name there
  try {
    for (const stack = [[src, dest]]; stack.length;) {
      const [s, d] = stack.pop(), lst = fs.lstatSync(s);
      if (s === src) one = !lst.isDirectory();   // the walk's own first look (the source itself): no other
      rel = path.relative(src, s) || (one ? path.basename(dest) : path.basename(s));
      if (lst.isDirectory()) {
        try { fs.mkdirSync(d, { recursive: d === dest }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
        const dl = fs.lstatSync(d);
        if (!dl.isDirectory()) throw refusal(d, dest, standsAs(dl));   // read again: never into a link
        for (const n of fs.readdirSync(s)) stack.push([path.join(s, n), path.join(d, n)]);
        continue;
      }
      if (cancelAsked(o)) throw CANCELLED();   // r7516 (1): between files
      testPace(s);
      if (lst.isSymbolicLink()) linkAtName(s, d, tag);   // r12885: a link copied by the walk itself, put at its name by one rename (never written through)
      else if (!lst.isFile()) { if (o.leaveOut && s !== src) { o.leaveOut.n++; continue; } throw kindNotCopied(s, lst); }   // r12885: a pipe, a socket, a device — refused by a code of ours; r13111 (A): one inside the folder left out and counted
      else if (o.cancel) stageCopy(s, d, tag, false, { cancel: o.cancel, piece: o.piece, paced: true });   // row B-420a: its own stage carries the Cancel, in pieces when large
      else stageCopy(s, d, tag);
      landed++;
    }
  } catch (e) { if (!landed && !e.cancelled && e && e.refused) throw e; throw plainStop(landed, total, one ? path.dirname(o.shown || dest) : (o.shown || dest), rel, e); }   // a KIND REFUSAL before anything landed keeps its own words (by its mark — r7975 (1): a first file's sync fault «could not be put on disk» is a coded stop now, never passed raw)
}
// B-e0df round 3 (r6076 (2): «this machine's MOVE with Overwrite merges»): a FOLDER moved onto a folder that stands is ONE counted merge —
// what only the destination holds STAYS (the release replaced the whole folder): the whole walk read first (mergeRefusal: a kind conflict
// refused by name before anything moved); on one disk each file RENAMED into place (a link at its name replaced by the rename itself,
// never written through), a folder that stands nowhere renamed in whole (its modes and times kept); across disks each file staged and
// synced beside its name (stagePart) then renamed, its source file removed after; a link copied as a link; any other kind refused by
// name. Counted: a stop says «landed N of M …» and the rest of the source STAYS; the source's emptied folders go only after every file
// landed (r5902: a move removes its source only after every file landed). A folder the merge made gets its source's mode back.
function moveMerge(src, dest, tag, o = {}) {
  const stop = o.plain ? (l, t, d, r, e) => plainStop(l, t, d, r, e) : stopped;   // r7516 (2): this machine's move says the plain sentence
  // r6340 law (A) — the LANDING of a copy from another machine on this machine uses this one merge too, with the stage's options:
  // `open` (a folder of the copy its owner may not read, write or enter opened IN THE STAGE, its own mode recorded for the folder made
  // from it), `skipTop` (an earlier stage `.vs-partial-*` at the copy's top skipped, said in `o.notes`), `syncFirst` (each staged file
  // synced before its rename: tar wrote it unsynced), `cancel` (a mark the hub writes on a Cancel: the merge stops at the next file)
  const was = new Map();
  if (o.open) for (const st = [src]; st.length;) { const p = st.pop(), l = fs.lstatSync(p); if (!l.isDirectory()) continue; if ((l.mode & 0o700) !== 0o700) { was.set(path.relative(src, p), l.mode & 0o7777); fs.chmodSync(p, (l.mode & 0o7777) | 0o700); } for (const x of fs.readdirSync(p)) if (!(o.skipTop && p === src && x.startsWith('.vs-partial-'))) st.push(path.join(p, x)); }
  if (o.skipTop) for (const x of fs.readdirSync(src)) if (x.startsWith('.vs-partial-')) (o.notes || []).push({ code: 'stage_skipped', name: x });
  const skip = (s, n) => o.skipTop && s === src && n.startsWith('.vs-partial-');
  const look = (fn) => (o.plain ? before(fn, src, o.shown || dest) : fn());   // r7823 (2): this machine's move — a stop before the first file coded too
  const mid = o.plain ? metMidwayPlain : metMidway;
  const no = look(() => (o.refusal ? o.refusal(src, dest, skip) : mergeRefusal(src, dest)));   // the form's mergeRefusal takes r6651 (6)'s count third, never a skip
  if (no) throw no;
  // fresh read 3 (S6): the source stands INSIDE the destination at `up`, and holds `up` again — the walk would land files inside the very
  // folder it removes after: refused by name before anything moved
  { const up = path.relative(dest, src); if (up && !up.startsWith('..') && !path.isAbsolute(up)) { let again = false; try { fs.lstatSync(path.join(src, up)); again = true; } catch { } if (again) throw Object.assign(new Error(`the folder being moved stands inside ${o.shown || dest} and holds ${up} again: the merge would land files inside the folder it removes — nothing was moved`), { code: 'EINVAL' }); } }
  const t = tagOf(tag), same = sameDisk(src, dest), made = [];
  // 主开发 r13480, THE MUST (law (C)): a PERSON's own move with Replace across disks (not the landing's kept source; on one disk a rename
  // carries the item itself) looks for a pipe, a socket or a device in its count's walk and REFUSES by the coded sentence that names it
  // BEFORE anything moves — its walk would put the files before it at their names and take them from the source: the source split
  const total = look(() => { if (o.skipTop) return fs.readdirSync(src).filter((x) => !skip(src, x)).reduce((k, x) => k + filesIn(path.join(src, x)), 0); const found = {}, n = filesIn(src, found); if (found.at && o.plain && !o.keepSource && !same) throw kindNotCopied(found.at[0], found.at[1]); return n; });
  let landed = 0;
  const synced = (f) => { let fd = null, fault = null; try { fd = fs.openSync(f, 'r'); } catch (oe) { if (oe && oe.code === 'EACCES') { const m = fs.statSync(f).mode & 0o7777; fs.chmodSync(f, m | 0o400); try { fd = fs.openSync(f, 'r'); } catch (e2) { fault = e2; } finally { fs.chmodSync(f, m); } } else fault = oe; } if (fd != null) { try { fs.fsyncSync(fd); } catch (se) { if (!FC.syncUnsupportedLands(se, 'a folder merged from another machine', (l) => console.warn(`[safe-fs] ${l}`))) fault = se; } try { fs.closeSync(fd); } catch (ce) { if (!fault) fault = ce; } } if (fault) throw fault; };
  const walk = (s, d) => {
    for (const n of fs.readdirSync(s)) {
      if (skip(s, n)) continue;
      if (o.cancel && fs.existsSync(o.cancel)) throw (o.plain ? plainStop : stopped)(landed, total, o.shown || dest, path.relative(src, path.join(s, n)), o.plain ? CANCELLED() : new Error('cancelled'));
      const sp = path.join(s, n), dp = path.join(d, n), rel = path.relative(src, sp), sl = fs.lstatSync(sp);
      let dl = null; try { dl = fs.lstatSync(dp); } catch (e) { if (e.code !== 'ENOENT') throw stop(landed, total, o.shown || dest, rel, e); }   // r7147: the shown path, as every stop of the walk
      if (sl.isDirectory()) {
        if (dl && !dl.isDirectory()) throw mid(landed, total, o.shown || dest, dp, dest, standsAs(dl));   // read again: never into a link
        if (!dl && same && !o.syncFirst && !o.open) { const k = filesIn(sp); try { fs.renameSync(sp, dp); landed += k; continue; } catch (e) { if (e.code !== 'EXDEV') throw stop(landed, total, o.shown || dest, rel, e); } }
        if (!dl) { let mine = true; try { fs.mkdirSync(dp); } catch (e) { let now = null; try { now = fs.lstatSync(dp); } catch { } if (!(e.code === 'EEXIST' && now && now.isDirectory() && !now.isSymbolicLink())) throw stop(landed, total, o.shown || dest, rel, e); mine = false; } if (mine) made.push([dp, was.has(rel) ? was.get(rel) : sl.mode & 0o7777]); }   // S4: a folder another hand made meanwhile is found, as mergeOver finds it
        walk(sp, dp);
        continue;
      }
      if (dl && dl.isDirectory()) throw mid(landed, total, o.shown || dest, dp, dest, 'a folder, not a file');
      try {
        let moved = false;
        if (o.syncFirst && sl.isFile()) synced(sp);
        if (same) { try { fs.renameSync(sp, dp); moved = true; } catch (e) { if (e.code !== 'EXDEV') throw e; } }
        if (!moved) {
          if (sl.isFile()) { const part = stagePart(sp, dp, t); try { fs.renameSync(part, dp); } catch (e) { try { fs.rmSync(part, { force: true }); } catch {} throw e; } }
          else if (sl.isSymbolicLink()) { const part = `${dp}.vs-partial-${t}`; fs.symlinkSync(fs.readlinkSync(sp), part); try { fs.renameSync(part, dp); } catch (e) { try { fs.rmSync(part, { force: true }); } catch {} throw e; } }
          else throw kindNotCopied(sp, sl);   // r12956 (c): ONE SENTENCE FOR ONE KIND — a pipe, a socket or a device not moved across disks, the walk's own refusal
          fs.rmSync(sp, { force: true });
        }
      } catch (e) { throw stop(landed, total, o.shown || dest, rel, e); }
      landed++;
    }
  };
  try { walk(src, dest); } finally { for (const [q, m] of made.reverse()) { try { fs.chmodSync(q, m); } catch { } } }
  // every file landed: the source's EMPTIED folders go, deepest first, each by rmdir (fresh read 3, S7) — a file written into the source
  // while it moved (each listing a snapshot) never landed and is never removed: kept, said
  const kept = [];
  if (!o.keepSource) { const drop = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); let l = null; try { l = fs.lstatSync(p); } catch { continue; } if (l.isDirectory() && !l.isSymbolicLink()) drop(p); else kept.push(path.relative(src, p)); } try { fs.rmdirSync(d); } catch (e) { if (e.code !== 'ENOTEMPTY' && e.code !== 'EEXIST') throw e; } }; drop(src); }
  return { landed, total, kept };
}
// r6340 law (A): a stage removed whole, its read-only folders opened first (a copy may hold one) — on every road of the landing
const rmStage = (d) => { try { fs.rmSync(d, { recursive: true, force: true }); return; } catch { } for (const st = [d]; st.length;) { const p = st.pop(); let l = null; try { l = fs.lstatSync(p); } catch { continue; } if (!l.isDirectory()) continue; try { fs.chmodSync(p, (l.mode & 0o7777) | 0o700); } catch { } let xs = []; try { xs = fs.readdirSync(p); } catch { } for (const x of xs) st.push(path.join(p, x)); } try { fs.rmSync(d, { recursive: true, force: true }); } catch { } };
// the landing's refusals in the merge's own words on every machine (the other machine's script says them the same way, round 2)
const landingRefusal = (shown) => (src, dest, skip) => {
  for (const stack = [[src, dest]]; stack.length;) {
    const [s, d] = stack.pop(), sl = fs.lstatSync(s);
    let dl = null; try { dl = fs.lstatSync(d); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (!dl) continue;
    const rel = path.relative(src, s);
    if (sl.isDirectory()) { if (!dl.isDirectory()) return stopped(0, filesIn(src), shown, rel || '.', new Error(`a ${dl.isSymbolicLink() ? 'link' : 'file'} stands there where the copy has a folder`)); for (const n of fs.readdirSync(s)) if (!skip(s, n)) stack.push([path.join(s, n), path.join(d, n)]); }
    else if (dl.isDirectory()) return stopped(0, filesIn(src), shown, rel, new Error('a folder stands there where the copy has a file'));
  }
  return null;
};
// move({overwrite}) onto a FILE or a LINK that stands (a folder onto a folder merges: moveMerge above, which refuses a kind conflict): the
// destination is never removed FIRST (the release's rmSync before the move lost it to a crash or a failed copy mid-way): a file over a file
// is ONE rename (it replaces at once); a LINK at the name with a folder coming (B-1db4 r6726 (1): dangling or not, never merged into) is
// kept aside (a rename in its own folder) until the folder has landed, removed after, put back on a failure; across devices the copy is
// staged and SYNCED beside the destination first (it stands meanwhile), and the source goes only after the rename. r5732: two DISKS are
// compared FIRST (`sameDisk`), so across them nothing is set aside before the staged copy is synced (a rename's EXDEV stays the fallback,
// for two mounts of one disk); a put-back that fails says where the old one is; a set-aside the move could not remove after its
// replacement landed is SAID (r6651 (7)), the move done. A stop between the two renames leaves the old one beside it as `<name>.vs-old-<tag>`
const sameDisk = (src, dest) => { try { return fs.lstatSync(src).dev === fs.statSync(path.dirname(dest)).dev; } catch { return true; } };
// 主开发 r12956 (b): a MOVE's stage says the walk's refusal of a pipe, a socket or a device in the coded sentence (the item by its path inside the
// folder), as the copy's; every other failure of the stage keeps the move's own words (主开发 r7975 (1))
const specialSaid = (fn, src, shown) => { try { return fn(); } catch (e) { if (e && e.code === 'ESPECIAL') { const r = e.path ? path.relative(src, String(e.path)) : ''; throw nothingLanded(shown, r && !r.startsWith('..') ? r : path.basename(String(e.path || src)), e); } throw e; } };
function moveOver(src, dest, tag, shown = null) {
  const dir = fs.lstatSync(dest).isDirectory() || fs.lstatSync(src).isDirectory(), t = tagOf(tag);
  let kept = null;   // r6651 (7): a set-aside the move could not remove after its replacement landed — returned, told to the person
  const swap = (from) => {
    if (!dir) { fs.renameSync(from, dest); return; }
    const aside = `${dest}.vs-old-${t}`;
    fs.renameSync(dest, aside);
    try { fs.renameSync(from, dest); } catch (e) {
      try { fs.renameSync(aside, dest); } catch (pe) { throw Object.assign(new Error(`${path.basename(dest)} could not be replaced (${e.code || 'failed'}), and the one that stood could not be put back (${pe.code || 'failed'}): it is kept beside it as ${path.basename(aside)}`), { code: pe.code && pe.code !== 'EXDEV' ? pe.code : 'EIO' }); }   // never EXDEV: no road goes on without the destination
      throw e;
    }
    try { fs.rmSync(aside, { recursive: true, force: true }); } catch (re) { kept = { aside, why: re.code || 'failed' }; console.warn(`[safe-fs] ${path.basename(dest)} was replaced; the one it replaced could not be removed (${re.code || 'failed'}) and is kept beside it as ${path.basename(aside)}`); }
  };
  if (sameDisk(src, dest)) { try { swap(src); RENAMED = src; return kept; } catch (e) { if (e.code !== 'EXDEV') throw e; } }   // 主开发 r12178 F4: a move with Replace on one disk is ONE rename of the item — said as one
  const part = specialSaid(() => stagePart(src, dest, t), src, shown || path.dirname(dest));   // r12956 (b): a special item said in the coded sentence
  try { swap(part); } catch (e) { try { fs.rmSync(part, { recursive: true, force: true }); } catch {} throw e; }
  fs.rmSync(src, { recursive: true, force: true });
  return kept;
}

// B-32f1: the codes of a disk that makes no hard link (FAT / exFAT, some network and FUSE mounts, protected links): its rename is the test then rename(2)
const NO_HARD_LINK = new Set(['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EMLINK', 'EACCES', 'EXDEV']);
// a path with nothing to read at it, one this account may not read, and one whose disk is gone or faulty and says so at once: all are answers (contextRow); every other code is a read that was not made
const NOT_THERE = new Set(['ENOENT', 'ENOTDIR', 'ELOOP', 'ENAMETOOLONG', 'EINVAL']), FORBIDDEN = new Set(['EACCES', 'EPERM']), FAULTY = new Set(['ENOTCONN', 'ESTALE', 'EIO']);
const OPS = {
  // the folder field's three (dirSlice / pathStat / dirIndex): src/dir-ops.js — the device agent's fs worker runs the same three
  ...require('./dir-ops.js').OPS,
  // Directory listing for GET /api/files — one round-trip: readdir + per-entry
  // stat, mirroring the route's original output exactly.
  listDir({ path: dirPath }) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const items = entries.map(e => {
      let stat = null;
      try { stat = fs.statSync(path.join(dirPath, e.name)); } catch {}
      return {
        name: e.name,
        isDirectory: e.isDirectory() || (e.isSymbolicLink() && !!stat?.isDirectory()),
        size: stat?.size || 0,
        modified: stat?.mtimeMs || 0,
        created: stat?.birthtimeMs || 0,
      };
    });
    return { result: { items } };
  },

  // Directory names for GET /api/dir-complete — resolves symlink-dirs like the
  // original (statSync only on symlinks; regular entries use the Dirent type).
  readdirNames({ path: dirPath }) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const out = [];
    for (const e of entries) {
      let isDir = e.isDirectory();
      if (!isDir && e.isSymbolicLink()) {
        try { isDir = fs.statSync(path.join(dirPath, e.name)).isDirectory(); } catch { isDir = false; }
      }
      out.push({ name: e.name, isDirectory: isDir });
    }
    return { result: { entries: out } };
  },

  // GET /api/home-folders (lane door-day-one-landing): the home's folders, each with a BOUNDED count of the regular files it
  // holds — the New Session dialog's folder chips (src/day-one.js folderChips orders them). Hidden names and dependency /
  // cache folders are skipped; a folder that is a MOUNT POINT (named in /proc/self/mountinfo, or on another device) is named,
  // never walked (a hung mount never answers a stat); the walk stops at `cap` entries per folder (`more`) and `depth` levels;
  // symlinked folders inside are not followed (lstat-free: a Dirent's own type).
  folderCensus({ path: dirPath, cap = 2000, depth = 4, max = 24 }) {
    let mps = null;
    try {
      mps = new Set();
      for (const ln of fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n')) {
        const f = ln.split(' ');
        if (f.length > 4) mps.add(f[4].replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))));
      }
    } catch { mps = null; }
    const top = fs.statSync(dirPath);
    const SKIP = new Set(['node_modules', '__pycache__', 'snap']);
    const out = [];
    const entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entries) {
      if (out.length >= max) break;
      if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
      if (!e.isDirectory() && !e.isSymbolicLink()) continue;
      const p = path.join(dirPath, e.name);
      if (mps && mps.has(p)) { out.push({ name: e.name, path: p, files: null, mount: true }); continue; }
      let st = null;
      try { st = fs.statSync(p); } catch { continue; }   // a dangling link
      if (!st.isDirectory()) continue;
      if (st.dev !== top.dev) { out.push({ name: e.name, path: p, files: null, mount: true }); continue; }
      let files = 0, seen = 0, more = false;
      const walk = (d, level) => {
        let list;
        try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
        for (const x of list) {
          if (++seen > cap) { more = true; return; }
          if (x.name.startsWith('.')) continue;
          if (x.isFile()) files++;
          else if (x.isDirectory() && level < depth && !SKIP.has(x.name)) { walk(path.join(d, x.name), level + 1); if (more) return; }
        }
      };
      walk(p, 1);
      out.push({ name: e.name, path: p, files, more });
    }
    return { result: { folders: out } };
  },

  // stat (+ optional dir entryCount) for GET /api/file/stat, and the fail-fast
  // guards on raw/download/excel. mode is returned raw; the route formats it.
  stat({ path: p, entryCount }) {
    const st = fs.statSync(p);
    const r = {
      isDirectory: st.isDirectory(),
      isFile: st.isFile(),
      size: st.size,
      mtimeMs: st.mtimeMs,
      birthtimeMs: st.birthtimeMs,
      mode: st.mode,
      uid: st.uid,
      gid: st.gid,
      dev: st.dev,   // slice 1b (主开发 r11393): the storage a path stands on — the accounts' storage fact compares two
    };
    if (entryCount && st.isDirectory()) {
      try { r.entryCount = fs.readdirSync(p).length; } catch {}
    }
    return { result: r };
  },

  // GET /api/file/info: stat + binary sniff (first 8KB null-byte scan).
  fileInfo({ path: p }) {
    const st = fs.statSync(p);
    let isBinary = false;
    try {
      const fd = fs.openSync(p, 'r');
      const buf = Buffer.alloc(8192);
      const bytesRead = readExactSync(fd, buf, 0, 8192, 0);   // r7700: the first 8 KB or the file's end — never a shorter sniff taken for it
      fs.closeSync(fd);
      for (let i = 0; i < bytesRead; i++) { if (buf[i] === 0) { isBinary = true; break; } }
    } catch {}
    return { result: { size: st.size, modified: st.mtimeMs, isBinary, isDirectory: st.isDirectory() } };
  },

  // GET /api/file/content: size-capped utf-8 read. Throws with .size when too
  // large so the route can echo the original {error, size} shape.
  readText({ path: p, maxSize }) {
    const st = fs.statSync(p);
    if (maxSize && st.size > maxSize) {
      const e = new Error('File too large (>10MB). Use hex viewer.');
      e.size = st.size;
      throw e;
    }
    const content = fs.readFileSync(p, 'utf-8');
    return { result: { content, size: st.size } };
  },

  // GET /api/file/binary: raw byte range → transferred ArrayBuffer (zero-copy).
  readChunk({ path: p, offset, length }) {
    const fd = fs.openSync(p, 'r');
    let bytesRead = 0, size = 0;
    const buf = Buffer.alloc(length);
    try {
      bytesRead = readExactSync(fd, buf, 0, length, offset);   // r7700: the range asked or the file's end — a count under it is the end, never a short piece
      size = fs.fstatSync(fd).size;
    } finally { fs.closeSync(fd); }
    // Slice to actual bytes, then hand off the underlying ArrayBuffer.
    const slice = buf.subarray(0, bytesRead);
    const ab = slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
    return { result: { buffer: ab, bytesRead, size }, transfer: [ab] };
  },

  // GET /api/file/docx (lane file-preview-mount): the whole file up to capBytes (readCapped) → a transferred ArrayBuffer;
  // the route parses the BUFFER (mammoth's {buffer}), never a path
  readFile({ path: p, capBytes }) {
    const buf = readCapped(p, capBytes);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return { result: { buffer: ab, size: buf.length }, transfer: [ab] };
  },

  // GET /api/file/excel (lane file-preview-mount, userW inc-mvq4hn9x): the workbook read (readCapped) AND parsed here —
  // the lib's XLSX.readFile(path) did its own readFileSync on the main thread (refused on a storage mount) and the parse
  // of a 20 MB workbook is seconds of CPU. SafeFs runs this op in its PARSE lane (src/safe-fs.js LANES), never in the IO
  // pool. r2: the parse is bounded in every dimension — the lib parses only the first maxRows + 1 rows (sheetRows: the
  // row past the cap says «cut») and the first maxSheets sheets; the answer keeps maxCols columns and maxCell characters
  // of a cell's text. Every cut is NAMED: `truncated {rows, sheets, cols, cells}`, each sheet's own `cut`, the `limits`
  // the viewer says. r3: a cut is a fact about the cells PARSED, never the extent the file declares (`<dimension>` /
  // `!fullref`, and an unclipped `!ref` IS the declared one — a 3-row sheet may declare A1:C1048576, three columns
  // A1:AMJ3): the table ends at the last NON-EMPTY parsed cell within the caps; `cut.rows` = the non-empty rows the parse
  // met past the cap (it reads ONE row past it — the memory bound — so 1 = «the rows go on»; how far is never read),
  // `cut.cols` = the non-empty columns past maxCols among the rows shown, `cut.cells` = the texts shortened. A declared
  // extent past the shown one rides as `declared {rows, cols}` — information, never a cut.
  // The lib loads on this worker's first workbook (lazy), never in a worker that previews none.
  xlsxSheets({ path: p, capBytes, maxRows = 5000, maxSheets = 50, maxCols = 256, maxCell = 2000 }) {
    // THE LIBRARY IS THE HUB'S (主开发's merged .399 read: inlined, it grew the device bundle 31 %): build:agentd keeps it EXTERNAL,
    // so a paired machine never carries it — a workbook is parsed on the hub; asked on a device, this op refuses by name
    let XLSX;
    try { XLSX = require('xlsx'); } catch { throw Object.assign(new Error('a workbook is parsed on the hub, never on a paired machine (this machine carries no spreadsheet library)'), { code: 'xlsx_hub_only' }); }
    const wb = XLSX.read(readCapped(p, capBytes), { type: 'buffer', sheetRows: maxRows + 1, sheets: Array.from({ length: maxSheets }, (_, i) => i) });
    const truncated = { rows: 0, sheets: Math.max(0, wb.SheetNames.length - maxSheets), cols: 0, cells: 0 };
    const sheets = wb.SheetNames.slice(0, maxSheets).map((name) => {
      const ws = wb.Sheets[name], cut = { rows: 0, cols: 0, cells: 0 };
      let data = [], declared;
      if (ws && ws['!ref']) {
        const s = XLSX.utils.decode_range(ws['!ref']).s, D = XLSX.utils.decode_range(ws['!fullref'] || ws['!ref']);
        const capR = maxRows - 1, capC = s.c + maxCols - 1;   // sheetRows counts from the sheet's own row 1
        const far = { rows: new Set(), cols: new Set() };
        let er = -1, ec = -1;
        for (const k of Object.keys(ws)) {
          if (k[0] === '!' || ws[k] == null || ws[k].v == null || ws[k].v === '') continue;
          const a = XLSX.utils.decode_cell(k);
          if (a.r < s.r || a.c < s.c) continue;
          if (a.r > capR) { far.rows.add(a.r); continue; }
          if (a.r > er) er = a.r;
          if (a.c > capC) far.cols.add(a.c);
          else if (a.c > ec) ec = a.c;
        }
        cut.rows = far.rows.size;
        cut.cols = far.cols.size;
        const e = { r: er, c: Math.max(ec, s.c) };
        if (er >= s.r) data = XLSX.utils.sheet_to_json(ws, { header: 1, range: { s, e } }).map((row) => row.map((v) => {
          if (typeof v !== 'string' || v.length <= maxCell) return v;
          cut.cells++;
          return v.slice(0, maxCell) + '…';
        }));
        const shown = { rows: data.length ? e.r - s.r + 1 : 0, cols: data.length ? e.c - s.c + 1 : 0 };
        if (D.e.r - D.s.r + 1 > shown.rows || D.e.c - D.s.c + 1 > shown.cols) declared = { rows: D.e.r - D.s.r + 1, cols: D.e.c - D.s.c + 1 };
      }
      truncated.rows += cut.rows; truncated.cols += cut.cols; truncated.cells += cut.cells;
      return declared ? { name, data, cut, declared } : { name, data, cut };
    });
    return { result: { sheets, truncated, limits: { rows: maxRows, sheets: maxSheets, cols: maxCols, cell: maxCell } } };
  },

  writeFile({ path: p, content }) {
    fs.writeFileSync(p, content == null ? '' : content);
    return { result: { success: true } };
  },

  // A NEW EMPTY FILE, AND ONLY WHERE NOTHING STANDS (the Files window's New File): the open itself refuses a name that is there — a file,
  // a folder, a link to nothing — so there is no moment between a look and the write. The save above replaces; this one never does
  newFile({ path: p }) {
    try { fs.closeSync(fs.openSync(p, 'wx')); }
    catch (e) { if (e.code === 'EEXIST') throw Object.assign(new Error(`«${path.basename(p)}» is there already: nothing was made and nothing was changed — pick another name`), { code: 'file_stands' }); throw e; }
    return { result: { success: true } };
  },

  mkdir({ path: p }) {
    fs.mkdirSync(p, { recursive: true });
    return { result: { success: true } };
  },

  rename({ oldPath, newPath }) {
    fs.renameSync(oldPath, newPath);
    return { result: { success: true } };
  },

  // B-32f1 (主开发 r6518, lane nl-mounts): A PERSON's RENAME (POST /api/rename's local road) NEVER TAKES A NAME WHERE ANOTHER ENTRY
  // STANDS — refused by name (rename_target_stands, the other machine's road's own word since B-6821), judged HERE where it runs. The
  // same entry under another name (a change of case on a case-blind disk) is the one exception: one device, one inode, read as
  // BIGINTS (its fresh read's MUST: an NTFS id over 2^53 — a cifs mount — loses its low bits as a Number), never told by the names.
  // A FILE: a hard link to the new name — link(2) itself refuses a name that stands, so no window — then the old name's unlink. A
  // FOLDER, a symbolic link (macOS link(2) would follow it: a second name of its TARGET), or a disk with no hard links: the test,
  // then rename(2). THE WINDOW LEFT: an entry made at that name between the two is replaced only where rename(2) replaces (a file
  // over a file, a folder over an EMPTY folder; a full folder or a file in a folder's way fails it). Not closed FROM NODE: it gives no
  // renameat2(RENAME_NOREPLACE) (Linux) nor renamex_np(RENAME_EXCL) (macOS); a child process (GNU mv -n) would close it at the cost
  // of a start per rename; the same entry's case change goes by the test then rename(2) too. TWO NAMES OF ONE INODE ARE TWO ENTRIES
  // (r6556): a hard-link sibling, or both names left by a stop between the link and the unlink — rename(2) does nothing there, so the
  // old name still in its folder's LISTING after the act is the «stands» refusal (read by the listing, never by nlink: not every FUSE
  // disk tells it truly; a case change leaves the old spelling out of the listing). Neither spelling's change taken — the old name
  // listed, the new one not, one folder — is a case-blind disk that KEPT the old case (Linux's rename(2) does nothing when both
  // names find one inode: a vfat or cifs mount under a Linux hub): said as that (rename_case_kept), with its way on — never «stands»,
  // which would point at the item itself. A listing that cannot be read after the act: done (the release's answer; its fresh
  // read's S: never «failed» after a rename that landed). Its own path: done, nothing to change (the release's answer). The generic `rename` above stays the replacing one (a temp file renamed over its target: the shared folder's mirror)
  renameEntry({ oldPath, newPath }) {
    const stands = () => Object.assign(new Error(`«${path.basename(newPath)}» already stands there: nothing was renamed — pick another name, or move or rename the one that stands there first`), { code: 'rename_target_stands' });
    const caseKept = () => Object.assign(new Error(`«${path.basename(oldPath)}» keeps its old case on this disk: nothing was renamed — rename it to another name first, then to the new one`), { code: 'rename_case_kept' });
    const idOf = (p) => { try { return fs.lstatSync(p, { bigint: true }); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
    const same = (a, b) => !!a && !!b && a.dev === b.dev && a.ino === b.ino;
    const src = fs.lstatSync(oldPath, { bigint: true });
    const dst = idOf(newPath);
    if (dst) {
      if (!same(dst, src)) throw stands();
      if (path.resolve(oldPath) === path.resolve(newPath)) return { result: { success: true } };   // its own name: nothing to change (the release's answer)
      fs.renameSync(oldPath, newPath);   // the same entry: its name's case changed on a case-blind disk
      let names;
      try { names = fs.readdirSync(path.dirname(oldPath)); } catch { return { result: { success: true } }; }   // unread after the act: done (the release's answer)
      if (names.includes(path.basename(oldPath))) {   // r6556: the old name still listed — rename(2) did nothing
        const caseOnly = path.dirname(path.resolve(oldPath)) === path.dirname(path.resolve(newPath)) && path.basename(oldPath).toLowerCase() === path.basename(newPath).toLowerCase();
        if (caseOnly && !names.includes(path.basename(newPath))) throw caseKept();   // a change of case alone, the new spelling not listed either: the disk kept the case (its second read's S: never for another name)
        throw stands();   // a SECOND entry of one inode (a hard-link sibling): refused, both names stand
      }
      return { result: { success: true } };
    }
    if (src.isFile()) {
      let linked = false;
      try { fs.linkSync(oldPath, newPath); linked = true; }
      catch (e) {
        if (e.code === 'EEXIST') { if (!same(idOf(newPath), src)) throw stands(); linked = true; }   // its read's S: an answer lost and asked again (NFS) — the name is our own link: it landed
        else if (!NO_HARD_LINK.has(e.code)) throw e;
      }
      if (linked) {
        try { fs.unlinkSync(oldPath); }
        catch (e) {
          if (e.code === 'ENOENT') return { result: { success: true } };   // the old name is gone already (an answer lost and asked again; another hand): the rename landed — the new name, its only name, kept
          // its fresh read's MUST: the new name is taken back ONLY while the old name is still this same file — never the file's only name
          if (same(idOf(oldPath), src)) {
            try { fs.unlinkSync(newPath); }
            catch (e2) { throw Object.assign(new Error(`«${path.basename(oldPath)}» could not be removed (${e.code || 'failed'}) and its second name «${path.basename(newPath)}» could not be taken back (${e2.code || 'failed'}): the file now has both names`), { code: e.code }); }
          }
          throw e;
        }
        return { result: { success: true } };
      }
    }
    fs.renameSync(oldPath, newPath);
    return { result: { success: true } };
  },

  // DELETE /api/file — auto file/dir (matches the route's statSync branch).
  remove({ path: p }) {
    const st = fs.statSync(p);
    if (st.isDirectory()) fs.rmSync(p, { recursive: true });
    else fs.unlinkSync(p);
    return { result: { success: true } };
  },

  // Unconditional remove (skip-existing archive dest cleanup); force so a
  // missing target is a no-op.
  unlink({ path: p, recursive }) {
    fs.rmSync(p, { recursive: !!recursive, force: true });
    return { result: { success: true } };
  },

  // Staged copy (restart audit #22): cpSync used to write the FINAL name
  // directly, so a crash mid-tree left a truncated dest that looked complete.
  // Copy into a `.vs-partial` sibling and rename on success — a crash leaves
  // only the clearly-marked partial. Suffix mirrors PARTIAL_SUFFIX in
  // src/routes/files.js (the du progress poll watches both names). The
  // overwrite path keeps the merge semantics — dest already exists there, and the full re-copy IS the heal for an earlier interrupted
  // attempt (each file rewritten whole) — each file now landed through its own synced partial (mergeOver, B-ddf3's overwrite road)
  copy({ src, dest, overwrite, tag, cancel = null, shown = null, piece = null }) {
    // 主开发 r13111 (A): A COPY NEVER REFUSES FOR WHAT IT CAN LEAVE OUT AND SAY — a pipe, a socket or a device INSIDE the copied folder is left
    // out and counted (`leaveOut`), the copy completes, its answer carries the count (the route says it to the person) and the journal one
    // line by its code and the count, no name; the copy's own source such a kind is refused (B), and a MOVE refuses as built (C)
    const lo = { n: 0 }, done = () => { if (lo.n) console.warn(`[safe-fs] ESPECIAL: a copy left out ${lo.n} item(s) of a kind it does not copy`); return { result: { success: true, ...(lo.n ? { leftOut: lo.n } : {}) } }; };
    if (overwrite && piece) { mergeOver(src, dest, tag, { cancel, shown, piece, leaveOut: lo }); return done(); }   // row B-420a: a suite's piece seam
    if (overwrite) { mergeOver(src, dest, tag, { cancel, shown, leaveOut: lo }); return done(); }
    // B-1db4's round (r6657 1): a dangling link stands too — lstat, never a test that follows the link
    let held = true;
    try { fs.lstatSync(dest); } catch (e) { if (e && e.code === 'ENOENT') held = false; else throw e; }
    if (held) { const e = new Error(`EEXIST: dest exists: ${dest}`); e.code = 'EEXIST'; throw e; }
    // r7975 (1): a copy to a new name stops in the ONE coded sentence too — its stage taken back, so «nothing landed in <the folder pasted
    // into>: <the source's own file>: <why>», never the call's own words with the source's full path (an unreadable folder met in its walk)
    if (piece) { before(() => stageCopy(src, dest, tag, true, { cancel, piece, leaveOut: lo }), src, shown || path.dirname(dest)); return done(); }   // row B-420a: a suite's piece seam
    before(() => stageCopy(src, dest, tag, true, { cancel, leaveOut: lo }), src, shown || path.dirname(dest));   // staged through `.vs-partial-<tag>`, synced, then its name taken by link(2): never over a name made meanwhile (B-1db4); r7823 (1): the Cancel's mark between files
    return done();
  },

  move({ src, dest, overwrite, tag, cancel = null, shown = null, piece = null }) {
    // B-1db4's last round (r6726 1): a name a DANGLING link holds stands too — lstat, so the person's «Overwrite» goes through the
    // move-over road (the link set aside, the item in its place), never a plain rename that fails in raw words for a folder
    let held = false;
    if (overwrite) { try { fs.lstatSync(dest); held = true; } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } }
    // B-e0df round 3 (主开发 r6076 (2), r6340 law (A), r6997): BY KIND after the held test — a FOLDER onto a FOLDER is ONE counted merge
    // (moveMerge: nothing set aside, what only the destination holds stays); a file onto a folder or a folder onto a file refused by name
    // before anything moves (the merge's own refusal, as the copy road refuses it); a LINK at the name, dangling or not, is replaced and never
    // merged into, and a file onto a file is one rename — both the move-over road below
    if (held && !fs.lstatSync(dest).isSymbolicLink() && (fs.lstatSync(src).isDirectory() || fs.lstatSync(dest).isDirectory())) { const r = moveMerge(src, dest, tag, { cancel, shown, plain: true }); return { result: { success: true, ...(r.kept.length ? { notes: [{ code: 'source_kept', name: path.basename(src), dest }] } : {}) } }; }
    if (held) { const kept = moveOver(src, dest, tag, shown); return { result: { success: true, ...(kept ? { asideKept: kept.aside, asideWhy: kept.why } : {}) } }; }   // B-ddf3: the destination kept until its replacement landed · r6651 (7): a set-aside left, said · the 427 form: B-1db4's held test and B-e0df's set-aside in ONE line
    try { fs.renameSync(src, dest); RENAMED = src; }
    catch (e) {
      if (e.code !== 'EXDEV') throw e;
      // EXDEV fallback = copy+rm, staged like copy() (stageCopy: through `.vs-partial`, every file synced before the rename) so a crash
      // mid-copy never leaves a truncated dest at the final name (#22). Source is only removed after the synced rename landed.
      if (cancel) { specialSaid(() => stageCopy(src, dest, tag, !overwrite, { cancel, piece }), src, shown || path.dirname(dest)); fs.rmSync(src, { recursive: true, force: true }); return { result: { success: true } }; }   // row B-420a: the Cancel carried — its stage removed, the source never touched
      specialSaid(() => stageCopy(src, dest, tag, !overwrite), src, shown || path.dirname(dest));   // B-1db4: without the word, never over a name made during the copy; r12956 (b): a special item said in the coded sentence
      fs.rmSync(src, { recursive: true, force: true });
    }
    return { result: { success: true } };
  },

  // B-1db4: which of these paths stand — a link too (lstat, never followed) — the upload's check: ONE worker call for a batch
  standing({ paths = [] }) {
    // a name that cannot be read (EACCES, ENAMETOOLONG…) is not «standing»: its own copy judges it (and refuses a name that stands) —
    // its read: one unreadable name must not stop the whole batch
    return { result: { stands: paths.map((p) => { try { fs.lstatSync(p); return true; } catch { return false; } }) } };
  },

  exists({ path: p }) {
    return { result: { exists: fs.existsSync(p) } };
  },

  // r6340 law (A): a landing's stage removed whole, its read-only folders opened first (a failure road before the merge began)
  removeStage({ stage }) { rmStage(stage); return { result: { removed: !fs.existsSync(stage) } }; },

  // r6340 law (A): the landing on THIS machine of a folder copied from another machine — ONE merge, the worker's (never a walk in the hub's
  // own pool): the folder's older stages said (never removed), the copy's root a real folder or refused, the counted merge with the
  // stage's options, the stage removed whole on every road
  landStage({ stage, base, dest, shown = dest, tag, cancel = null }) {
    const skipped = [], said = () => skipped.map((x) => ({ ...x, dest: shown }));   // the folder's older stages: said by the hub before the extract (fresh read 3, S5)
    try {
      const from = path.join(stage, base), fl = fs.lstatSync(from);
      if (fl.isSymbolicLink() || !fl.isDirectory()) throw Object.assign(new Error(`the copy of ${base} is a link or a file: it is not merged into the folder ${shown}`), { landed: 0, total: 0 });
      const r = moveMerge(from, dest, tag, { open: true, skipTop: true, syncFirst: true, cancel, shown, notes: skipped, refusal: landingRefusal(shown), keepSource: true });   // S5 (a): the stage goes whole below (a skipped stage's read-only folder never fails a landing that landed every file)
      return { result: { landed: r.landed, total: r.total, notes: said() } };
    } catch (e) { e.notes = said(); throw e; } finally { rmStage(stage); }
  },

  // lane hub-fuse-sync-guard: the Task Group context table's reads of a row on a STORAGE mount, off the main thread —
  // the SAME walk and read as src/task-groups.js _listContextFiles / _readText (scripts/test-sync-fs-census.mjs ④ runs
  // both over one folder and compares)
  // (`shut`: contextRow's list of the folders below that refuse, by name; with it the refusal of the folder itself is the call's own)
  contextFiles({ path: dir, cap = 100, shut = null }) {
    const out = [], refused = (e, rel) => { if (shut && !NOT_THERE.has(e && e.code) && shut.length < cap && !shut.includes(rel)) shut.push(rel); };
    const walk = (d, rel, depth) => {
      if (out.length >= cap || depth > 4) return;
      let entries = [];
      try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { if (shut && !rel) throw e; refused(e, rel); return; }
      for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        if (out.length >= cap) return;
        if (e.name === '.vibespace' || e.name === '.git' || e.name === 'node_modules') continue;
        const p = path.join(d, e.name);
        const r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) walk(p, r, depth + 1);
        else {
          let st; try { st = fs.statSync(p); } catch (e) { refused(e, rel); continue; }
          out.push({ path: r, size: st.size, mtime: st.mtimeMs });
        }
      }
    };
    walk(dir, '', 0);
    return { result: out };
  },
  /** ONE ROW OF A CONTEXT TABLE IN ONE CALL (主开发 r18331, src/task-groups.js _readSig) → { kind, no, down, size, mtimeMs, files, shut, texts }: what stands at the path, a folder's files, and the texts the row is told with, for each of
   *  `tells` ({ tell, keys }; none, or 只说明 alone = what stands there and no more). Past `room` bytes no more is read (a file counts with its line, a binary one with that alone): the table steps down there. `texts` = Map(file → its text), `known` = Map(file → [size, mtime, is it text]), what the hub holds
   *  already and is not sent again. That nothing is there is an answer, and so is that it may not be read (`no`), or that its disk answers with a fault (`down`). `shut` = what lies below and could not be read: a folder, whatever the fault, or a file whose text the row is told
   *  with and that may not be opened, or whose disk answers with a fault. What has no text for another reason (a link to a folder, a socket) steps its row down, as ever. Any other fault of the path itself is the call's own, and nothing was read */
  contextRow({ path: at, cap = 100, tells = [], room = Infinity, textCap = 0, known = new Map() }) {
    const r = { kind: 'missing', no: false, down: false, size: 0, mtimeMs: 0, files: null, shut: [], texts: new Map() }, want = tells.filter((t) => t.tell !== 'note');
    const refusal = (e) => { if (NOT_THERE.has(e && e.code)) r.kind = 'missing'; else if (FORBIDDEN.has(e && e.code)) r.no = true; else if (FAULTY.has(e && e.code)) r.down = true; else throw e; return { result: r }; };
    try { const st = fs.statSync(at); r.kind = st.isDirectory() ? 'dir' : st.isFile() ? 'file' : 'missing'; r.size = st.size; r.mtimeMs = st.mtimeMs; } catch (e) { return refusal(e); }
    if (r.kind === 'missing' || !want.length) return { result: r };
    if (r.kind === 'dir') { try { r.files = OPS.contextFiles({ path: at, cap, shut: r.shut }).result; } catch (e) { return refusal(e); } }
    const text = (rel, size, mtime) => {
      if (r.texts.has(rel)) return r.texts.get(rel);
      const k = known.get(rel), p = rel ? path.join(at, rel) : at, none = { text: '', size: 0, binary: false, big: false, missing: true }; let t = null;
      if (k && k[0] === size && k[1] === mtime) try { fs.accessSync(p, fs.constants.R_OK); t = { same: true, size, binary: !k[2] }; } catch { /* a permission moves neither its size nor its time: asked for below, which says why */ }
      if (!t) try { t = fs.statSync(p).isFile() ? OPS.textHead({ path: p, cap: textCap }).result : none; } catch (e) { t = none; const no = FORBIDDEN.has(e && e.code); if (no || FAULTY.has(e && e.code)) { t = { ...none, missing: no, reading: !no, no }; if (rel) r.shut.push(rel); else r[no ? 'no' : 'down'] = true; } }   // (a pipe is not opened: that waits for a writer)
      t.mtime = mtime; r.texts.set(rel, t); return t;
    };
    const read = (files) => { let used = 0; for (const f of files) { const t = text(f.path, f.size, f.mtime); if (t.big || (t.missing && !t.no) || t.reading) return; used += f.path.length + 8 + (t.binary || t.no ? 0 : t.size); if (used > room) return; } };
    for (const { tell, keys = [] } of want) {
      if (tell === 'names' || (r.files && r.files.length >= cap)) continue;
      if (r.kind === 'file') { read([{ path: '', size: r.size, mtime: r.mtimeMs }]); continue; }
      if (tell === 'contents') read(r.files);
      read(keys.map((k) => r.files.find((f) => !f.path.includes('/') && f.path.toLowerCase() === k)).filter(Boolean));
    }
    return { result: r };
  },
  textHead({ path: p, cap }) {
    const st = fs.statSync(p);
    const size = st.size;
    if (size > cap) return { result: { text: '', size, binary: false, big: true } };
    const fd = fs.openSync(p, 'r');
    try {
      const b = Buffer.alloc(size);
      // r7308 (主开发 r7297 / r7308 / r7322, lane card-door-in-chat — THE SHORT-READ LAW; this file is lane bl-scratch's, this ONE read
      // touched): read to the size asked at its start; a zero count before it is «not read» — `reading`, never a cut file quoted to an
      // agent as the whole beside its full size (src/task-groups.js _readText answers the same, held equal by test-sync-fs-census ④)
      const n = readExactSync(fd, b, 0, size, 0);   // r7700: the hub's one counted reader
      if (n < size) return { result: { text: '', size, binary: false, big: false, reading: true } };
      const buf = b;
      if (buf.subarray(0, 8192).includes(0)) return { result: { text: '', size, binary: true, big: false } };
      return { result: { text: buf.toString('utf-8'), size, binary: false, big: false } };
    } finally { try { fs.closeSync(fd); } catch { } }
  },

  // the frame host's preview folder (lane frame-host-preview): a file's REAL path — a symlink out of the folder is judged
  // by where it lands, never by its name
  // B-23e5's remainder (b): two dead children's kinds with NO follow — a symlink entry answers from its folder's own storage (its
  // target is never touched); a path with nothing there is no link
  lstatKinds({ paths = [] }) {
    return { result: { links: paths.map((p) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } }) } };   // the loop posts `result` (the read: a bare object posted nothing)
  },
  realpath({ path: p }) {
    return { result: { path: fs.realpathSync(p) } };
  },
  // B-54e3 U1c: where a link says it leads, and the names of a folder — neither follows a link. `realpath` says «not there» of a link that stands and
  // names a folder that is gone; `readdirNames` asks every link's target. No link: ENOENT; a real folder or a file where a link is due: EINVAL
  readlink({ path: p }) { return { result: { to: fs.readlinkSync(p) } }; },
  names({ path: p }) { return { result: { names: fs.readdirSync(p) } }; },

  access({ path: p, w = false }) {
    fs.accessSync(p, w ? fs.constants.W_OK : fs.constants.F_OK);   // B-e0c3 (主开发 r8361 (f)): `w` — may this hub write there (an upload's start)
    return { result: { success: true } };
  },

  // GET /api/file/csv — SYNC port of the route's streaming line scan (offset/
  // limit/sep threaded through). StringDecoder handles multi-byte chars across
  // read-chunk boundaries (the original relied on a utf-8 stream). Returns the
  // exact shape the route emitted from its 'end'/'close' handlers.
  csvRange({ path: fp, offset = 0, limit = 100, sep = ',' }) {
    const st = fs.statSync(fp);
    const fd = fs.openSync(fp, 'r');
    const CHUNK = 1 << 16;
    const buf = Buffer.alloc(CHUNK);
    const dec = new StringDecoder('utf8');
    let partial = '', lineNum = 0, headerRow = null;
    const rows = [];
    let totalLines = 0, done = false, bytesConsumed = 0, pos = 0;
    try {
      while (true) {
        const bytesRead = readExactSync(fd, buf, 0, CHUNK, pos);   // r7700: the cursor moves by the count
        if (bytesRead === 0) break;
        pos += bytesRead;
        const lines = (partial + dec.write(buf.subarray(0, bytesRead))).split('\n');
        partial = lines.pop();
        for (const line of lines) {
          bytesConsumed += Buffer.byteLength(line) + 1;
          const trimmed = line.replace(/\r$/, '');
          if (!trimmed) continue;
          if (lineNum === 0) headerRow = splitCsvLine(trimmed, sep);
          else if (lineNum > offset && rows.length < limit) rows.push(splitCsvLine(trimmed, sep));
          lineNum++;
          totalLines = lineNum;
          if (rows.length >= limit && lineNum > offset + limit + 10000) { done = true; break; }
        }
        if (done) break;
      }
    } finally { fs.closeSync(fd); }
    if (done) {
      const bytesPerLine = Math.max(1, bytesConsumed) / Math.max(1, totalLines);
      const estimatedTotal = Math.round(st.size / bytesPerLine);
      return { result: { header: headerRow, rows, offset, total: estimatedTotal, fileSize: st.size, estimated: true } };
    }
    partial += dec.end();
    if (partial.trim()) { totalLines++; if (lineNum > offset && rows.length < limit) rows.push(splitCsvLine(partial, sep)); }
    return { result: { header: headerRow, rows, offset, total: totalLines, fileSize: st.size } };
  },

  // TEST-ONLY: wedge this worker's thread for `ms` to prove the deadline →
  // terminate → respawn path. Gated so it is unreachable in production
  // (no route calls it, and it refuses to run without the test env flag).
  __sleep({ ms = 60000 }) {
    if (process.env.VIBESPACE_SAFEFS_TEST !== '1') throw new Error('__sleep disabled');
    const sab = new SharedArrayBuffer(4);
    const ia = new Int32Array(sab);
    // Atomics.wait blocks THIS thread; worker.terminate() interrupts it.
    try { Atomics.wait(ia, 0, 0, ms); } catch {}
    return { result: { slept: ms } };
  },
};

function runOp(op, payload) {
  const fn = OPS[op];
  if (!fn) throw new Error('unknown fs op: ' + op);
  if (op === 'copy' || op === 'move') { PIECED = false; RENAMED = false; const r = fn(payload || {}); const said = { ...(PIECED && PIECED === payload.src ? { pieces: true } : {}), ...(RENAMED && RENAMED === payload.src ? { renamed: true } : {}) }; return r && r.result && Object.keys(said).length ? { ...r, result: { ...r.result, ...said } } : r; }   // row B-420a (b); r9578: the item itself, never a folder by an inner file
  return fn(payload || {});
}

// ── Worker message loop (only when actually running as a worker thread) ──
let parentPort = null;
try { ({ parentPort } = require('worker_threads')); } catch {}
const { answerMemory } = require('./worker-memory.js');
if (parentPort) {
  parentPort.on('message', (msg) => {
    if (answerMemory(msg, parentPort)) return; // the memory census (src/worker-memory.js)
    const { id, op, payload } = msg || {};
    try {
      const { result, transfer } = runOp(op, payload);
      parentPort.postMessage({ id, ok: true, result }, transfer || []);
    } catch (e) {
      parentPort.postMessage({
        id, ok: false,
        error: { message: e.message, code: e.code, size: e.size, status: e.status, notes: Array.isArray(e.notes) ? e.notes : undefined, params: e.params && typeof e.params === 'object' ? e.params : undefined },   // B-e0df law (A): what a landing said rides its failure · r7975 (3): the stop's parts, as parts
      });
    }
  });
}

module.exports = { runOp, splitCsvLine };
