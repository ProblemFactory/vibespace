'use strict';
/**
 * B-e0c3 (主开发 r8015 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD SURVIVES A BREAK AND GOES ON FROM WHERE IT STOPPED.
 * A file of one piece or more (PIECE_MAX, 8 MiB) goes up in PIECES the hub counts; a break (the network, a phone sent to the
 * background, a hub that restarts) costs at most the piece it cut, and the same file picked again after a reload goes on from what
 * is held. ORCH: the store of the unfinished uploads, in the hub's OWN temp folder (src/server/hub-tmp.js, purpose «resume»):
 *   <id>.part  the bytes held so far — its OWN length is what is held (a hub that restarts reads it there, never a number kept aside)
 *   <id>.json  the record: the destination judged at start (folder, conversation, kept road, host), the name, size, modified time,
 *              the sign-in, made-at — written once; its time is set at every piece, so the pair ages together and the hub-tmp sweep
 *              takes an upload nobody finished 24 h after its LAST piece (and never a name it did not make)
 *   <id>.place-<hex>  the finish's hard link of the whole: the upload route places it by today's own road (src/routes/files.js)
 * LAWS:
 *   · the id is minted here (128 bits) and names the only files a piece can touch; a piece's offset is CHECKED against the held
 *     length, never used as a seek; one piece at a time an upload (a second is refused, busy, with what is held)
 *   · a piece is at most PIECE_MAX bytes, said before its first byte (the route requires its Content-Length); it is STREAMED to the
 *     file (the stream's own buffers, one piece in flight an upload) — never held whole in memory
 *   · a piece CUT short keeps the bytes that arrived, in order (r8019 (4), my choice): they are the page's bytes at their own offsets,
 *     and the held length is the file's own — what a hub that ended in the middle of an append holds at its next start is what had
 *     reached the file; a piece LONGER than it said is cut back to the length before it, nothing of it kept
 *   · the disk's floor (the tree's one floor, src/app-manifest.js DISK_FLOOR_BYTES, 2 GiB — on this NEW road only) is asked before a
 *     start and before each piece; under it nothing is written, refused by name
 *   · THE BOUND (r8019 (1)): a sign-in holds at most BOUND.count unfinished uploads and BOUND.bytes in all (their declared sizes); a
 *     start past it is refused by name with the OLDEST (its name and age) — the person's press «remove it and go on» is cancel()
 *   · NOTHING SYNCHRONOUS (r8019 (5)): every file call is awaited; the uploads are found by an index built ONCE by an awaited read of
 *     the folder at the first ask (a shared promise); a record that cannot be read is «not read»: never matched (that file starts
 *     anew), counted in every sign-in's bound with the bytes its .part holds (never guessed lower), removable by its id, left to the
 *     sweep, and said once in the journal and in start's answer
 *   · THE DESTINATION IS JUDGED AT THE START as far as it can be (主开发 r8361 (f), MUST 1): the route hands a `judge` that refuses
 *     before an id is minted — another machine's road that cannot carry the file (the device link's one request; the whole the hub
 *     holds in memory for another machine's write, REMOTE_WHOLE_MAX), a pull folder not mounted, a folder this hub cannot write;
 *     the finish judges again by the upload's own road
 *   · the bound counts only what still stands (r8361 (b)): an upload the sweep removed leaves the count at the next start
 *   · ONE finish at a time (r8361 (a)): its mark is set before any await; a finish asked again while the first still places is
 *     answered busy (the page waits and asks again, MUST 2); a Cancel while it places waits for its end and says the truth —
 *     placed (the file stands) or not (the staging goes) (r8361 (c))
 */
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');

const PIECE_MAX = 8 * 1024 * 1024;
// 主开发 r8361 MUST 1: another machine reached by ssh takes the finish's whole in ONE write the hub holds in memory (src/remote-fs.js
// _sshWrite, its 30 s bound) — a file past this is refused AT THE START by name, never after every piece went up
const REMOTE_WHOLE_MAX = 512 * 1024 * 1024;
/** PURE (主开发 r8391 (6)): what ONE write request of a device link may carry for `path` — the link's own send point's arithmetic
 *  (src/agentd/client.js fsWrite: the line less the request's own frame, three quarters of it); `slack`: room kept for a path the
 *  device resolves (the start does not know it yet). A suite pins the two to each other */
function linkCarryMost(path, by, lineMax, slack = 0) {
  const room = lineMax - Buffer.byteLength(JSON.stringify({ op: 'fs-op', action: 'write', path, data64: '', by, save: true, id: 2 ** 31 }) + '\n') - slack;
  return Math.max(0, Math.floor(room / 4) * 3);
}
const BOUND = Object.freeze({ count: 20, bytes: 50 * 1024 ** 3 });
const ID_RE = /^[0-9a-f]{32}$/;
const FILE_RE = /^([0-9a-f]{32})\.(json|part)$/;
const NAME_MAX = 4096, FIELD_MAX = 4096;
// 主开发 r8424 (4): the bound's press offers the upload that has received NOTHING for longest — by its last piece (the .part's own time),
// and never one that received a piece within this (it may be running right now in another tab)
const IDLE_MIN_MS = 60 * 1000;

const refusal = (status, code, error, params = {}) => Object.assign(new Error(error), { status, code, params });
const str = (v, max = FIELD_MAX) => { const s = v == null ? '' : String(v); if (s.length > max || s.includes('\0')) throw refusal(400, 'upload_resume_bad', 'this upload\'s start is not one the hub takes'); return s; };
const flag = (v) => v === true || v === '1' || v === 1;

/** PURE: a start's fields → the record's shape (refused by name when a field is not one the hub takes) */
function startShape(who, b) {
  const name = str(b && b.name, NAME_MAX), size = Number(b && b.size), mtime = Number(b && b.mtime);
  if (!name || name.split('/').some((seg) => seg === '..' || seg === '.') || name.startsWith('/')) throw refusal(400, 'upload_resume_bad', 'this upload\'s name is not one the hub takes', { name });
  if (!Number.isSafeInteger(size) || size < 1) throw refusal(400, 'upload_resume_bad', 'this upload\'s size is not one the hub takes', { size: b && b.size });
  if (!Number.isFinite(mtime) || mtime < 0) throw refusal(400, 'upload_resume_bad', 'this upload\'s modified time is not one the hub takes');
  return { v: 1, who: str(who, 512), host: str(b.host, 512), destDir: str(b.destDir), sessionId: str(b.sessionId, 512), uploadDirSet: flag(b.uploadDirSet), preservePaths: flag(b.preservePaths), overwrite: flag(b.overwrite), name, size, mtime, mark: str(b.mark, 64) };   // mark: the page's upload mark (r8078's eleventh condition), never part of «the same file»
}
/** PURE: a record read back — its shape, or null (not read) */
function recordShape(o) {
  if (!o || o.v !== 1) return null;
  try { const r = startShape(o.who, o); return Number.isFinite(Number(o.madeAt)) ? { ...r, who: String(o.who), madeAt: Number(o.madeAt) } : null; } catch { return null; }
}
/** PURE: the same upload — the same sign-in, destination, name, size and modified time (r8015 (4); no hash: «cannot hold», said) */
const keyOf = (r) => JSON.stringify([r.who, r.host, r.destDir, r.sessionId, r.uploadDirSet, r.preservePaths, r.name, r.size, r.mtime]);

/** ORCH: the store. `dir()` → {dir} | {dir: null, why} (src/server/hub-tmp.js hubTmpDir); `freeBytes(dir)` → the bytes free there;
 *  `floorBytes` the floor; `F` fs.promises; `createWriteStream`, `now`, `log` handed in for the suite */
function createResume({ dir: dirOf, freeBytes, floorBytes, now = () => Date.now(), pieceMax = PIECE_MAX, bound = BOUND, idleMinMs = IDLE_MIN_MS, F = fs.promises, createWriteStream = fs.createWriteStream, log = () => { } }) {
  let index = null, loading = null;
  const notRead = new Map();   // id → { bytes, at } — a record that could not be read
  const busy = new Set();
  const placing = new Map();   // id → the promise of its finish's end ({placed, answer})
  const placed = new Map();   // id → {who, answer, at}: placed a moment ago — a Cancel that arrives just after is told the truth (r8361 (c))
  const PLACED_MAX = 200, PLACED_MS = 10 * 60 * 1000;
  const folder = async () => { const r = await dirOf(); if (!r || !r.dir) throw refusal(500, 'hub_tmp_refused', `resume: ${(r && r.why) || 'no folder of its own'}`); return r.dir; };
  const partOf = (d, id) => path.join(d, `${id}.part`), recOf = (d, id) => path.join(d, `${id}.json`);
  const heldOf = async (d, id) => { try { return (await F.stat(partOf(d, id))).size; } catch { return null; } };
  async function load() {
    if (index) return index;
    if (!loading) {
      loading = (async () => {
        const d = await folder(), m = new Map();
        let names = []; try { names = await F.readdir(d); } catch { names = []; }
        const ids = [...new Set(names.map((n) => FILE_RE.exec(n)).filter(Boolean).map((x) => x[1]))];
        for (const id of ids) {
          let rec = null, held = null, at = 0;
          try { rec = recordShape(JSON.parse(await F.readFile(recOf(d, id), 'utf8'))); } catch { rec = null; }
          try { const st = await F.stat(partOf(d, id)); held = st.size; at = st.mtimeMs; } catch { held = null; }
          if (rec && held != null && held <= rec.size) m.set(id, { id, rec });
          else notRead.set(id, { bytes: held || 0, at });
        }
        if (notRead.size) log(`[upload-resume] ${notRead.size} unfinished upload(s) could not be read — each starts anew when its file is picked again; their leftovers go with the 24 h sweep`);
        index = m;
        return m;
      })().finally(() => { loading = null; });
    }
    return loading;
  }
  const entryOf = async (who, id) => {
    if (!ID_RE.test(String(id || ''))) throw refusal(404, 'upload_resume_unknown', 'this upload is not held here — start it again');
    const m = await load(), e = m.get(id);
    if (!e || e.rec.who !== who) throw refusal(404, 'upload_resume_unknown', 'this upload is not held here — start it again');
    return e;
  };
  async function forget(id) {
    const d = await folder();
    await F.unlink(partOf(d, id)).catch(() => { });
    await F.unlink(recOf(d, id)).catch(() => { });
    if (index) index.delete(id);
    notRead.delete(id);
  }

  /** a start: the same upload held ⇒ its id and what is held; else the bound, the floor, a new id → {id, held, size, resumed, notRead} */
  async function start(who, b, judge = null) {
    const want = startShape(who, b || {});
    if (judge) await judge(want);   // r8361 (f) / MUST 1: the destination judged before anything is held — its refusal by name
    const m = await load(), d = await folder(), k = keyOf(want);
    for (const e of m.values()) {
      if (keyOf(e.rec) !== k) continue;
      const held = await heldOf(d, e.id);
      if (held != null && held <= e.rec.size) return { id: e.id, held, size: e.rec.size, resumed: true, notRead: notRead.size, mark: e.rec.mark || '' };   // r8361 (d): the earlier page's mark — what it placed is found under it
    }
    // r8361 (b): an upload the sweep removed (its .part gone) leaves the index here, so the bound counts only what still stands
    for (const e of [...m.values()]) if (e.rec.who === want.who && await heldOf(d, e.id) == null) m.delete(e.id);
    for (const [nid] of [...notRead]) { const gone = (await heldOf(d, nid)) == null && !(await F.stat(recOf(d, nid)).then(() => true, () => false)); if (gone) notRead.delete(nid); }
    const mine = [...m.values()].filter((e) => e.rec.who === want.who);
    const count = mine.length + notRead.size, bytes = mine.reduce((s, e) => s + e.rec.size, 0) + [...notRead.values()].reduce((s, x) => s + x.bytes, 0);
    if (count + 1 > bound.count || bytes + want.size > bound.bytes) {
      // r8424 (4): the one offered is the one idle longest by its LAST piece, never one that received a piece within idleMinMs
      const idle = [];
      for (const e of mine) { let at = null; try { at = (await F.stat(partOf(d, e.id))).mtimeMs; } catch { at = null; } if (at != null && now() - at >= idleMinMs) idle.push({ id: e.id, name: e.rec.name, at }); }
      for (const [nid, x] of notRead) if (now() - x.at >= idleMinMs) idle.push({ id: nid, name: null, at: x.at });
      const o = idle.sort((a, z) => a.at - z.at)[0] || null;
      throw refusal(409, 'upload_resume_bound', `this sign-in already holds ${count} unfinished upload(s) — remove one and go on`, { count, bytes, maxCount: bound.count, maxBytes: bound.bytes, oldest: o ? { id: o.id, name: o.name, idleMs: Math.max(0, now() - o.at) } : null });
    }
    const free = await freeBytes(d);
    if (free - want.size < floorBytes) throw refusal(507, 'upload_disk_floor', 'not enough room is left on the hub\'s disk for this file', { free, floor: floorBytes, need: want.size });
    const id = crypto.randomBytes(16).toString('hex');
    const rec = { ...want, madeAt: now() };
    await F.writeFile(partOf(d, id), '', { flag: 'wx', mode: 0o600 });
    await F.writeFile(recOf(d, id), JSON.stringify(rec), { flag: 'wx', mode: 0o600 });
    m.set(id, { id, rec });
    return { id, held: 0, size: rec.size, resumed: false, notRead: notRead.size };
  }

  /** a piece: `length` bytes of `body` (a readable stream) appended at `offset` — only when offset is what is held → {held, size} */
  async function piece(who, id, offset, length, body) {
    const e = await entryOf(who, id), d = await folder();
    if (!Number.isSafeInteger(length) || length < 1 || length > pieceMax) throw refusal(413, 'upload_piece_size', `a piece is at most ${pieceMax} bytes, said before its first byte`, { max: pieceMax });
    if (busy.has(id)) throw refusal(409, 'upload_resume_busy', 'a piece of this upload is being written — go on from what is held', { held: await heldOf(d, id) });
    busy.add(id);
    try {
      const held = await heldOf(d, id);
      if (held == null) { if (index) index.delete(id); throw refusal(404, 'upload_resume_unknown', 'this upload is not held here — start it again'); }
      if (offset !== held) throw refusal(409, 'upload_resume_offset', 'the hub holds another length of this file — go on from it', { held, size: e.rec.size });
      if (held + length > e.rec.size) throw refusal(400, 'upload_piece_past_end', 'this piece goes past the file\'s size', { held, size: e.rec.size });
      const free = await freeBytes(d);
      if (free - length < floorBytes) throw refusal(507, 'upload_disk_floor', 'not enough room is left on the hub\'s disk for this file', { free, floor: floorBytes, need: length, held });
      let got = 0, over = false;
      const counter = new Transform({ transform(chunk, enc, cb) { got += chunk.length; if (got > length) { over = true; cb(refusal(400, 'upload_piece_size', 'the piece was longer than it said', { max: pieceMax })); return; } cb(null, chunk); } });
      let cut = null;
      try { await pipeline(body, counter, createWriteStream(partOf(d, id), { flags: 'a' })); } catch (err) { cut = err; }
      if (over) { await F.truncate(partOf(d, id), held).catch(() => { }); throw refusal(400, 'upload_piece_size', 'the piece was longer than it said — nothing of it is kept', { held }); }
      const t = new Date(now()); await F.utimes(recOf(d, id), t, t).catch(() => { });   // the pair ages together: the sweep counts from the LAST piece
      const heldNow = await heldOf(d, id);
      if (cut || got < length) throw refusal(400, 'upload_piece_cut', 'the piece was cut short — what arrived is kept; go on from it', { held: heldNow == null ? held : heldNow, size: e.rec.size });
      return { held: heldNow, size: e.rec.size };
    } finally { busy.delete(id); }
  }

  /** what is held → {held, size} */
  async function status(who, id) {
    const e = await entryOf(who, id), d = await folder(), held = await heldOf(d, id);
    if (held == null) { if (index) index.delete(id); throw refusal(404, 'upload_resume_unknown', 'this upload is not held here — start it again'); }
    return { held, size: e.rec.size };
  }

  /** the whole is here: a hard link of it for the route to place by today's road; `end(placed)` removes the link, and the upload
   *  too once placed — any refusal keeps the staged whole (the person's word may finish it, r8019 (3)) → {rec, link, size, end} */
  async function finishBegin(who, id) {
    // r8391 (5): a finish of an upload placed a moment ago (a second page's, or one whose answer was lost) is told so, with what was
    // placed — never «not held here, start it again»
    const was = ID_RE.test(String(id || '')) ? placed.get(id) : null;
    if (was && was.who === who && now() - was.at <= PLACED_MS && !(index && index.has(id))) throw refusal(409, 'upload_resume_placed', 'this upload was placed a moment ago', { files: was.answer && Array.isArray(was.answer.files) ? was.answer.files : [] });
    const e = await entryOf(who, id);
    // r8361 (a): the mark is set in the same turn as its check — before any await — so two finishes never both pass; r8391 (2): the
    // PLACING mark with it, so a Cancel in any moment after waits for this finish's end
    if (busy.has(id)) throw refusal(409, 'upload_resume_busy', placing.has(id) ? 'this upload is being placed — ask again in a moment' : 'a piece of this upload is being written — go on from what is held', { placing: placing.has(id) });
    busy.add(id);
    let settle = null;
    placing.set(id, new Promise((r) => { settle = r; }));
    const release = (isPlaced, answer) => { busy.delete(id); placing.delete(id); settle({ placed: !!isPlaced, answer }); };
    let link = null;
    try {
      const d = await folder(), held = await heldOf(d, id);
      if (held !== e.rec.size) throw refusal(409, 'upload_resume_short', 'not every byte of this file is here yet — go on from what is held', { held, size: e.rec.size });
      link = path.join(d, `${id}.place-${crypto.randomBytes(4).toString('hex')}`);
      await F.link(partOf(d, id), link);
    } catch (err) { release(false, null); throw err; }
    let ended = false;
    return { rec: e.rec, link, size: e.rec.size, end: async (isPlaced, answer = null) => {
      if (ended) return; ended = true;
      try {
        await F.unlink(link).catch(() => { });
        if (isPlaced) { placed.set(id, { who: e.rec.who, answer, at: now() }); while (placed.size > PLACED_MAX) placed.delete(placed.keys().next().value); await forget(id); }
      } finally { release(isPlaced, answer); }   // r8391 (1): released whatever the forget does — never a finish without its reply
    } };
  }

  /** the person's Cancel (and the bound's «remove it and go on»): both files go at once — a not-read upload too, by its id */
  async function cancel(who, id) {
    if (!ID_RE.test(String(id || ''))) throw refusal(404, 'upload_resume_unknown', 'this upload is not held here');
    await load();
    if (notRead.has(id)) { await forget(id); return { removed: true }; }
    const was = placed.get(id);
    if (was && was.who === who && now() - was.at <= PLACED_MS) return { removed: false, placed: true, answer: was.answer };   // placed a moment ago
    await entryOf(who, id);
    // r8361 (c): a Cancel while the whole is being PLACED waits for that end and says the truth — it landed (nothing is removed:
    // the file stands where it was placed), or it did not (the staging goes, as for any Cancel)
    const p = placing.get(id);
    if (p) { const out = await p; if (out.placed) return { removed: false, placed: true, answer: out.answer }; }
    await forget(id);
    return { removed: true };
  }

  return { start, piece, status, finishBegin, cancel, _notRead: () => notRead.size };
}

module.exports = { PIECE_MAX, BOUND, IDLE_MIN_MS, REMOTE_WHOLE_MAX, linkCarryMost, createResume, startShape, recordShape, keyOf };
