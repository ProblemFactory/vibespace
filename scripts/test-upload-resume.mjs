#!/usr/bin/env node
// test-upload-resume — B-e0c3 (主开发 r8015 / r8019, lane bl-scratch — the owner's ask): AN UPLOAD SURVIVES A BREAK AND GOES ON FROM WHERE
// IT STOPPED — the hub's half. FAST, in-process: the REAL store (src/server/upload-resume.js) over a scratch folder, and its five routes
// driven through the REAL router (src/routes/files.js) with streamed bodies and the worker's real ops in-process. Each law with its RED:
//   ① a start mints a 128-bit id and two names of the hub's own; a piece appends only at the length held — ahead and behind refused
//      with that length, nothing written — RED (the offset unchecked): the bytes land where the hub's length is, not the page's
//   ② a piece cut in the middle keeps the bytes that reached the file, in order (r8019 (4), my choice); the next piece goes on from
//      them; the whole is the page's, byte for byte
//   ③ a piece longer than it said: refused, nothing of it kept
//   ④ one piece at a time: a second while one is written is refused busy with what is held — never two writes at one length
//   ⑤ a hub that restarts: a new store over the same folder holds the staging file's OWN length (an append cut by the crash
//      included); the same file picked again goes on from it; a changed file starts anew
//   ⑥ a record that cannot be read: never matched, counted in the bound (never guessed lower), removable by its id, said once —
//      RED (the not-read uncounted): the bound passed
//   ⑦ THE BOUND (scaled here): refused by name with the oldest and its age; the press («remove it and go on») frees it — RED (the
//      bound cut)
//   ⑧ THE FLOOR: refused before a start and before a piece, nothing written
//   ⑨ THE SWEEP (hub-tmp's own, by age): an upload 25 h past its last piece swept, one 1 h old kept; a piece moves the record's
//      time — RED (the purpose out of the sweep): the old upload stays
//   ⑩ the Cancel: both names gone at once
//   ⑪ the routes: a piece says its length before its first byte (411, 413 — nothing kept); a piece naming a path in its query or
//      headers writes only the hub's own staging name; the finish places the whole by the upload's own road (this machine: the
//      destination holds the page's bytes, the staging names gone)
//   ⑫ r8019 (3) a name made meanwhile: the finish refused as standing KEEPS the staged whole; the person's word finishes it — RED (an
//      end that forgets on a refusal): the whole gone
//   ⑬ another machine whose write breaks: the staged whole kept, the finish asked again writes it, no piece sent again
//   ⑭ nothing synchronous on the hub's loop: the store holds no Sync call
//   THE PAGE's HALF — src/lib/upload-resume.js sendResumable, bundled from its file, over the REAL routes above through a stand-in
//   network that can cut a piece in the middle of its body and lose an answer:
//   ⑮ a break: the hub kept what arrived, the answer lost — said «paused», waited out, the page asks what the hub holds and goes on
//      from it; the whole lands byte for byte — RED (a page that goes on from byte 0): a whole piece sent again
//   ⑯ the same file picked again (past the tries, then a new page): the start finds what is held, «going on from N% — already partly
//      sent»; the whole lands
//   ⑰ r8019 (3) a name made meanwhile, through the page: the person's word finishes it; their «no» removes the staging, nothing placed
//   ⑱ r8019 (1) the bound's press: the oldest removed by the person's own Cancel route, then the start again
//   ⑲ the waits: 1, 2, 4, 8, 16, 30 s, then every 30 s; a wait ends at the network's return, at the page shown again or at its
//      time, and leaves no listener behind; past TRIES the upload stops by name with what is held
//   ⑳ a Cancel in the middle of a piece: an AbortError, the staging removed at once
//   ㉒ 主开发 r8078 (11) NOTHING PLACED TWICE ON A CONVERSATION's KEPT FOLDER — the hub: what the kept road placed under an upload's
//      mark is answered (POST /api/upload/landed), and a re-send that did not ask is answered with the placed file (the belt) —
//      RED (the belt cut): «ra (1).bin»
//   ㉓ … the page: after a request whose answer was lost, the fallback asks what landed under its mark FIRST and says those files
//      «there» at the hub's own path, sending nothing again — RED (no ask, no belt — the release): «ra (1).bin»
//   ㉑ uploadFilesBatched hands a file of one piece or more to the road, ONE at a time in the batch's order, the others in chunks
//      of at most one piece (r8019 (6)); a Cancel ends the batch said as cancelled; a lost finish is «there»
//   主开发 r8361 (the FULL round's two musts and its nine), each with its RED:
//   ㉔ MUST 1: a file another machine's road cannot carry is refused AT THE START, before an id — a dialed machine past its one request,
//      one by ssh past REMOTE_WHOLE_MAX — RED (the start unjudged, the release): taken
//   ㉕ MUST 2: a finish asked again while the first still places is answered «busy»: the page waits and asks again — «there», never a
//      failure — RED (the release): «busy» thrown as a failure while the file lands
//   ㉖ (a) two finishes within one moment: one passes (store and routes, a kept folder: nothing numbered twice) — RED (the mark after an
//      await): both pass
//   ㉗ (b) the bound counts only what still stands — RED: an upload the sweep removed still counted and named
//   ㉘ (c) a Cancel while the whole is being placed is told the truth (store and page) — RED (deaf to the placing): «removed» / «Cancelled»
//      while the file stands
//   ㉙ (d) after a reload «there» is found under the earlier page's mark — RED (the resumed start without its mark)
//   ㉚ (e) the upload's own road holds no Sync call (the finish's file is a link in the staging folder)
//   ㉛ (f) this machine's destination judged at the start: a folder the hub may not write in refused — RED (the start unjudged): taken
//   ㉜ (g) a RED each for ③ the cut-back, ④ one piece at a time, ⑧ the floor at a start and at a piece, ⑪ the body's two bounds
//   ㉝ (i) «busy» for a piece: the page waits a moment before it sends again — RED (the release): sent again at once
//   主开发 r8391 (the short round's small commit):
//   ㉞ (1) the finish's end releases in a finally — RED: busy until the hub restarts · ㉟ (2) the placing mark with the busy mark — RED:
//      a Cancel in that moment «removed» while the file lands · ㊱ (3) the wait on «busy» runs out: «still being placed», its Retry asks
//      the finish only — RED: «paused», every byte again · ㊲ (4) a storage silent at the start's look said as that — RED: «may not write»
//      · ㊳ (5) a finish after the placing told «there» — RED: «not held here» · ㊴ (6) the start's carry bound IS the link sender's own
//      (one helper; the sender takes exactly it and refuses a byte more) · ㊵ (7) a Windows device road takes the link's bound — RED: 512 MiB
//   ㊵b (r8402 (3)) that look is bounded (3 s; 60 ms here): a machine that does not reply never holds the start
//   主开发 r8424: ㊶ the bound's press over the REAL routes and twenty real unfinished uploads — RED: the press without its removal ·
//   ㊷ the one offered has received nothing for longest, never one with a piece in the last minute — RED: the oldest by its start
//   主开发 r8788: ㊸ a piece in flight is a transfer in flight to the pod update's quiet rule (its own reader, the route's whole stack);
//      the finish passes the same counter, the start, the status and the removal do not — RED (the piece's route without it): not
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const MC = mutantCopies('upload-resume', REPO);
const ROOT = scratch('upload-resume');
fs.mkdirSync(ROOT, { recursive: true });
const J = JSON.stringify;
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const UR_REL = 'src/server/upload-resume.js', HT_REL = 'src/server/hub-tmp.js';
const UR = require(path.join(REPO, UR_REL));
const urCopy = (pairs, label) => require(MC.write(UR_REL, pairs.reduce((t, [a, b]) => anchored(t, a, b, label), src(UR_REL)), label));
const WHO = 'human:local';
const logs = [];
let seq = 0;
const store = (M = UR, o = {}) => {
  const d = o.dir || path.join(ROOT, `st-${++seq}`); fs.mkdirSync(d, { recursive: true });
  let free = o.free != null ? o.free : 1e12;
  const s = M.createResume({ dir: async () => ({ dir: d }), freeBytes: async () => free, floorBytes: o.floor != null ? o.floor : 1000, now: o.now || (() => Date.now()), pieceMax: o.pieceMax || 1024, bound: o.bound || { count: 20, bytes: 1e12 }, log: (l) => logs.push(l) });
  return { s, d, setFree: (n) => { free = n; } };
};
const bytesOf = (n, seed = 1) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) b[i] = (i * 31 + seed) & 255; return b; };
// a body sent in 256-byte chunks (`size`: another chunk); `cutAt`: the connection ends after that many bytes; `gate`: the rest waits for it
// 主开发 r8797 / r8884 (the suite's time): the page's stand-in network and the routes' whole pieces send 64 KiB chunks — its 8 MiB pieces
// in 256-byte chunks were 32 768 pushes each and most of the suite's 11 s alone (probe b0b5f0d41: ⑮ 1.9 s, ⑰ 1.2 s, ㉘ 1.0 s); the store's
// own legs keep 256 (their cuts and gates land inside the first chunks)
const body = (buf, { cutAt = null, gate = null, size = 256 } = {}) => {
  const chunks = []; for (let i = 0; i < buf.length; i += size) chunks.push(buf.subarray(i, i + size));
  let sent = 0, waited = !gate;
  const next = (r) => {
    if (cutAt != null && sent >= cutAt) { r.destroy(Object.assign(new Error('aborted'), { code: 'ECONNRESET' })); return; }
    const c = chunks.shift(); if (!c) { r.push(null); return; }
    const part = cutAt != null && sent + c.length > cutAt ? c.subarray(0, cutAt - sent) : c; sent += part.length; r.push(part);
  };
  // after its gate the body PUSHES its next chunk itself: a read() that returned without a push is never called again by the stream
  // (its first whole run, 7d4e1e691: ④ never ended — an unsettled top-level await, exit 13)
  return new Readable({ read() {
    if (!waited && sent > 0) { waited = true; gate.then(() => next(this)); return; }
    next(this);
  } });
};
const tryIt = async (p) => { try { return { ok: await p }; } catch (e) { return { err: { code: e.code, status: e.status, params: e.params || {}, msg: e.message } }; } };
const partOf = (d, id) => path.join(d, `${id}.part`), recOf = (d, id) => path.join(d, `${id}.json`);
const partBytes = (d, id) => { try { return fs.readFileSync(partOf(d, id)); } catch { return null; } };
const sendAll = async (s, id, buf, from = 0, step = 1024) => { let held = from; while (held < buf.length) { const n = Math.min(step, buf.length - held); held = (await s.piece(WHO, id, held, n, body(buf.subarray(held, held + n)))).held; } return held; };

try {
  console.log('① the start, the offset law');
  const OFFSET_LINE = "      if (offset !== held) throw refusal(409, 'upload_resume_offset', 'the hub holds another length of this file — go on from it', { held, size: e.rec.size });\n";
  const NO_OFFSET = urCopy([[OFFSET_LINE, '']], 'the offset unchecked');
  const one = async (M) => {
    const A = store(M), b = bytesOf(3000), st = await A.s.start(WHO, { destDir: '/d', name: 'a.bin', size: 3000, mtime: 1 });
    const names = fs.readdirSync(A.d).sort();
    const p1 = await tryIt(A.s.piece(WHO, st.id, 0, 1024, body(b.subarray(0, 1024))));
    const ahead = await tryIt(A.s.piece(WHO, st.id, 2048, 952, body(b.subarray(2048))));
    const behind = await tryIt(A.s.piece(WHO, st.id, 0, 1024, body(b.subarray(0, 1024))));
    const got = partBytes(A.d, st.id);
    return { st, names, p1, ahead, behind, len: got ? got.length : -1, prefix: !!got && Buffer.compare(got, b.subarray(0, got.length)) === 0 };
  };
  const o1 = await one(UR), o1r = await one(NO_OFFSET);
  ok(/^[0-9a-f]{32}$/.test(o1.st.id) && o1.st.held === 0 && J(o1.names) === J([`${o1.st.id}.json`, `${o1.st.id}.part`]) && o1.p1.ok && o1.p1.ok.held === 1024
    && o1.ahead.err && o1.ahead.err.code === 'upload_resume_offset' && o1.ahead.err.params.held === 1024 && o1.behind.err && o1.behind.err.code === 'upload_resume_offset' && o1.len === 1024 && o1.prefix
    && !!o1r.ahead.ok && !o1r.prefix,
    `① a start: id ${o1.st.id.length} hex, held ${o1.st.held}, the names ${J(o1.names.map((n) => n.replace(o1.st.id, '<id>')))}; a piece at 0 → held ${o1.p1.ok && o1.p1.ok.held}; one AHEAD (2048) and one BEHIND (0) refused with the length held (${o1.ahead.err && o1.ahead.err.params.held}), nothing written (${o1.len} bytes, the page's own) — RED (the offset unchecked): the piece ahead taken, the file no longer the page's bytes (${!o1r.prefix})`);

  console.log('② a piece cut in the middle');
  const B = store(), b2 = bytesOf(3000, 7), s2 = await B.s.start(WHO, { destDir: '/d', name: 'b.bin', size: 3000, mtime: 2 });
  const cut = await tryIt(B.s.piece(WHO, s2.id, 0, 1024, body(b2.subarray(0, 1024), { cutAt: 600 })));
  const afterCut = partBytes(B.d, s2.id);
  const heldCut = cut.err && cut.err.params ? cut.err.params.held : -1;
  const whole2 = await sendAll(B.s, s2.id, b2, heldCut);
  ok(cut.err && cut.err.code === 'upload_piece_cut' && heldCut >= 0 && heldCut <= 600 && afterCut.length === heldCut && Buffer.compare(afterCut, b2.subarray(0, heldCut)) === 0 && whole2 === 3000 && Buffer.compare(partBytes(B.d, s2.id), b2) === 0,
    `② a piece cut after 600 of its 1024 bytes: refused by name (${cut.err && cut.err.code}); what reached the file is kept, in order (${heldCut} bytes, the page's own); the next pieces go on from there — the whole ${whole2} bytes the page's, byte for byte`);

  console.log('③ a piece longer than it said');
  const C = store(), b3 = bytesOf(2000, 3), s3 = await C.s.start(WHO, { destDir: '/d', name: 'c.bin', size: 2000, mtime: 3 });
  await C.s.piece(WHO, s3.id, 0, 500, body(b3.subarray(0, 500)));
  const longer = await tryIt(C.s.piece(WHO, s3.id, 500, 300, body(b3.subarray(500, 1300))));
  ok(longer.err && longer.err.code === 'upload_piece_size' && partBytes(C.d, s3.id).length === 500,
    `③ a piece that said 300 bytes and sent 800: refused (${longer.err && longer.err.code}), nothing of it kept (${partBytes(C.d, s3.id).length} bytes)`);

  console.log('④ one piece at a time');
  const D = store(), b4 = bytesOf(2048, 5), s4 = await D.s.start(WHO, { destDir: '/d', name: 'd.bin', size: 2048, mtime: 4 });
  let release = null; const gate = new Promise((r) => { release = r; });
  const first = D.s.piece(WHO, s4.id, 0, 1024, body(b4.subarray(0, 1024), { gate }));
  let second = null; for (let i = 0; i < 200 && !(second && second.err && second.err.code === 'upload_resume_busy'); i++) { await new Promise((r) => setImmediate(r)); second = await tryIt(D.s.piece(WHO, s4.id, 0, 1024, body(b4.subarray(0, 1024)))); if (second.ok) break; }
  release(); const f4 = await tryIt(first);
  ok(second && second.err && second.err.code === 'upload_resume_busy' && f4.ok && f4.ok.held === 1024 && Buffer.compare(partBytes(D.d, s4.id), b4.subarray(0, 1024)) === 0,
    `④ a second piece while the first is written: refused (${second && (second.err ? second.err.code : 'TAKEN')}) with what is held; the first ends at ${f4.ok && f4.ok.held} — one write at one length`);

  console.log('⑤ a hub that restarts');
  const E = store(), b5 = bytesOf(3000, 9), s5 = await E.s.start(WHO, { destDir: '/d', name: 'e.bin', size: 3000, mtime: 5 });
  await sendAll(E.s, s5.id, b5.subarray(0, 1024));
  fs.appendFileSync(partOf(E.d, s5.id), b5.subarray(1024, 1124));   // the bytes an append had put down when the hub ended
  const E2 = store(UR, { dir: E.d });
  const st5 = await E2.s.status(WHO, s5.id), again = await E2.s.start(WHO, { destDir: '/d', name: 'e.bin', size: 3000, mtime: 5 }), changed = await E2.s.start(WHO, { destDir: '/d', name: 'e.bin', size: 3000, mtime: 6 });
  const whole5 = await sendAll(E2.s, again.id, b5, again.held);
  ok(st5.held === 1124 && again.resumed === true && again.id === s5.id && again.held === 1124 && changed.resumed === false && changed.id !== s5.id && whole5 === 3000 && Buffer.compare(partBytes(E.d, s5.id), b5) === 0,
    `⑤ a new store over the same folder (the hub restarted, an append cut by it): held = the staging file's own length (${st5.held}); the same file picked again goes on from it (resumed ${again.resumed}, ${again.held}); a changed modified time starts anew (a new id); the whole the page's`);

  console.log('⑥ a record that cannot be read');
  const notReadRun = async (M) => {
    const F = store(M, { bound: { count: 2, bytes: 1e12 } }), bad = 'f'.repeat(32);
    fs.writeFileSync(recOf(F.d, bad), '{ not a record'); fs.writeFileSync(partOf(F.d, bad), bytesOf(50));
    const hourAgo = new Date(Date.now() - 3600e3); fs.utimesSync(partOf(F.d, bad), hourAgo, hourAgo);   // the oldest by a fact, never by the same millisecond
    const F2 = store(M, { dir: F.d, bound: { count: 2, bytes: 1e12 } });
    const a = await F2.s.start(WHO, { destDir: '/d', name: 'x.bin', size: 100, mtime: 1 });
    const b = await tryIt(F2.s.start(WHO, { destDir: '/d', name: 'y.bin', size: 100, mtime: 1 }));
    const press = b.err && b.err.params.oldest ? await tryIt(F2.s.cancel(WHO, b.err.params.oldest.id)) : null;
    const b2x = await tryIt(F2.s.start(WHO, { destDir: '/d', name: 'y.bin', size: 100, mtime: 1 }));
    return { a, b, press, b2x, gone: !fs.existsSync(recOf(F.d, bad)) && !fs.existsSync(partOf(F.d, bad)), oldest: b.err && b.err.params.oldest };
  };
  const NOT_COUNTED = urCopy([['    const count = mine.length + notRead.size,', '    const count = mine.length,']], 'the not-read uncounted');
  const n6 = await notReadRun(UR), n6r = await notReadRun(NOT_COUNTED);
  ok(n6.a.notRead === 1 && n6.b.err && n6.b.err.code === 'upload_resume_bound' && n6.oldest && n6.oldest.id === 'f'.repeat(32) && n6.press && n6.press.ok && n6.gone && n6.b2x.ok && logs.some((l) => /could not be read/.test(l)) && !!n6r.b.ok,
    `⑥ a record that does not parse: said (notRead ${n6.a.notRead}, the journal's line), counted — the second start refused at the bound (${n6.b.err && n6.b.err.code}), its oldest the unread one; its press removes it (both names gone ${n6.gone}) and the start goes on — RED (the not-read uncounted): the bound passed (${!!n6r.b.ok})`);

  console.log('⑦ the bound');
  let clock = 1000;
  const boundRun = async (M) => {
    const G = store(M, { bound: { count: 2, bytes: 5000 }, now: () => clock }), T7 = Date.now();
    clock = T7; const x = await G.s.start(WHO, { destDir: '/d', name: 'x.bin', size: 1000, mtime: 1 });
    const y = await G.s.start(WHO, { destDir: '/d', name: 'y.bin', size: 1000, mtime: 1 });
    fs.utimesSync(partOf(G.d, x.id), (T7 - 600000) / 1000, (T7 - 600000) / 1000); fs.utimesSync(partOf(G.d, y.id), (T7 - 120000) / 1000, (T7 - 120000) / 1000);   // their last pieces: ten and two minutes ago
    const z = await tryIt(G.s.start(WHO, { destDir: '/d', name: 'z.bin', size: 1000, mtime: 1 }));
    const press = z.err ? await tryIt(G.s.cancel(WHO, z.err.params.oldest.id)) : null;
    const z2 = await tryIt(G.s.start(WHO, { destDir: '/d', name: 'z.bin', size: 1000, mtime: 1 }));
    const H = store(M, { bound: { count: 20, bytes: 5000 } }); await H.s.start(WHO, { destDir: '/d', name: 'p.bin', size: 3000, mtime: 1 });
    const big = await tryIt(H.s.start(WHO, { destDir: '/d', name: 'q.bin', size: 2500, mtime: 1 }));
    return { x, z, press, z2, big };
  };
  const NO_BOUND = urCopy([['    if (count + 1 > bound.count || bytes + want.size > bound.bytes) {', '    if (false) {']], 'the bound cut');
  const b7 = await boundRun(UR), b7r = await boundRun(NO_BOUND);
  const o7 = b7.z.err && b7.z.err.params.oldest;
  ok(b7.z.err && b7.z.err.code === 'upload_resume_bound' && b7.z.err.status === 409 && o7 && o7.id === b7.x.id && o7.name === 'x.bin' && Math.abs(o7.idleMs - 600000) < 1000 && b7.press && b7.press.ok && b7.z2.ok && b7.big.err && b7.big.err.code === 'upload_resume_bound' && !!b7r.z.ok,
    `⑦ a third unfinished upload past a bound of two: refused by name with the oldest («${o7 && o7.name}», nothing received for ${o7 && Math.round(o7.idleMs / 1000)} s); its press removes it and the start goes on; 3000 + 2500 bytes past 5000 refused too — RED (the bound cut): taken`);

  console.log('⑧ the floor');
  const H8 = store(UR, { floor: 1000, free: 1500 });
  const tooBig = await tryIt(H8.s.start(WHO, { destDir: '/d', name: 'f.bin', size: 600, mtime: 1 }));
  const fits = await H8.s.start(WHO, { destDir: '/d', name: 'g.bin', size: 400, mtime: 1 });
  H8.setFree(1100);
  const floorPiece = await tryIt(H8.s.piece(WHO, fits.id, 0, 200, body(bytesOf(200))));
  ok(tooBig.err && tooBig.err.code === 'upload_disk_floor' && tooBig.err.status === 507 && floorPiece.err && floorPiece.err.code === 'upload_disk_floor' && partBytes(H8.d, fits.id).length === 0 && fs.readdirSync(H8.d).length === 2,
    `⑧ 1500 bytes free above a floor of 1000: a 600-byte start refused (${tooBig.err && tooBig.err.code} ${tooBig.err && tooBig.err.status}), nothing made; then 1100 free: a 200-byte piece refused, nothing written`);

  console.log('⑨ the sweep');
  const HT = require(path.join(REPO, HT_REL));
  const sweepRun = async (H) => {
    const tmpRoot = path.join(ROOT, `tmp-${++seq}`), dataDir = path.join(ROOT, `data-${seq}`); fs.mkdirSync(tmpRoot, { recursive: true }); fs.mkdirSync(dataDir, { recursive: true });
    const r = await HT.hubTmpDir('resume', { dataDir, tmpRoot });
    const S = store(UR, { dir: r.dir });
    const old = await S.s.start(WHO, { destDir: '/d', name: 'old.bin', size: 100, mtime: 1 }), fresh = await S.s.start(WHO, { destDir: '/d', name: 'fresh.bin', size: 100, mtime: 1 });
    const now = Date.now(), at = (ms) => new Date(now - ms);
    for (const n of [`${old.id}.json`, `${old.id}.part`]) fs.utimesSync(path.join(r.dir, n), at(25 * 3600e3), at(25 * 3600e3));
    for (const n of [`${fresh.id}.json`, `${fresh.id}.part`]) fs.utimesSync(path.join(r.dir, n), at(3600e3), at(3600e3));
    const outside = path.join(tmpRoot, 'not-ours.txt'); fs.writeFileSync(outside, 'x'); fs.utimesSync(outside, at(48 * 3600e3), at(48 * 3600e3));
    const before = fs.statSync(path.join(r.dir, `${fresh.id}.json`)).mtimeMs;
    await S.s.piece(WHO, fresh.id, 0, 10, body(bytesOf(10)));
    const moved = fs.statSync(path.join(r.dir, `${fresh.id}.json`)).mtimeMs > before + 3000e3;
    const out = await H.sweepHubTmp({ dataDir, tmpRoot, now });
    const left = fs.readdirSync(r.dir).sort();
    return { moved, oldGone: !left.some((n) => n.startsWith(old.id)), freshKept: left.filter((n) => n.startsWith(fresh.id)).length === 2, outsideKept: fs.existsSync(outside), removed: out.removed.length };
  };
  const NO_SWEEP = require(MC.write(HT_REL, anchored(src(HT_REL), "'plugin-uploads', 'cancel', 'resume']", "'plugin-uploads', 'cancel']", 'the purpose out of the sweep'), 'nosweep'));   // stale-pins: kept — the release's purposes are this RED copy's replacement, never an anchor
  const w9 = await sweepRun(HT), w9r = await sweepRun(NO_SWEEP);
  ok(w9.moved && w9.oldGone && w9.freshKept && w9.outsideKept && w9.removed === 2 && !w9r.oldGone,
    `⑨ the hub's own sweep: a piece moves the record's time (${w9.moved}); an upload 25 h past its last piece swept (${w9.removed} names), one 1 h old kept, a file outside the hub's folder untouched — RED (the purpose out of the sweep): the old upload stays`);

  console.log('⑩ the Cancel');
  const K = store(), s10 = await K.s.start(WHO, { destDir: '/d', name: 'k.bin', size: 100, mtime: 1 });
  await K.s.piece(WHO, s10.id, 0, 50, body(bytesOf(50)));
  const c10 = await K.s.cancel(WHO, s10.id), st10 = await tryIt(K.s.status(WHO, s10.id));
  ok(c10.removed === true && fs.readdirSync(K.d).length === 0 && st10.err && st10.err.code === 'upload_resume_unknown',
    `⑩ the person's Cancel: both names gone at once (${fs.readdirSync(K.d).length} left), the upload no longer held (${st10.err && st10.err.code})`);

  console.log('⑪ the routes');
  // the store's folder under the suite's own temp root (never the machine's): os.tmpdir() reads TMPDIR at each call
  const TMP = path.join(ROOT, 'route-tmp'); fs.mkdirSync(TMP, { recursive: true }); process.env.TMPDIR = TMP;
  const RT = require(path.join(REPO, 'src/routes/files.js'));
  const W = require(path.join(REPO, 'src/safe-fs-worker.js'));
  const pool = { call: async (op, x) => W.runOp(op, x).result };
  const handle = (p, m) => { const r = RT.stack.find((l) => l.route && l.route.path === p && l.route.methods[m]); if (!r) throw new Error(`no route ${m} ${p}`); return r.route.stack[r.route.stack.length - 1].handle; };
  const H = { start: handle('/api/upload/resume/start', 'post'), piece: handle('/api/upload/resume/piece', 'put'), status: handle('/api/upload/resume/status', 'get'), finish: handle('/api/upload/resume/finish', 'post'), cancel: handle('/api/upload/resume', 'delete') };
  const answer = () => ({ code: 200, body: null, headersSent: false, status(c) { this.code = c; return this; }, json(o) { this.body = o; this.headersSent = true; return this; } });
  const reqOf = ({ query = {}, b = {}, headers = {}, stream = null, remote = null } = {}) => { const r = stream || {}; return Object.assign(r, { query, body: b, headers, socket: {}, get(h) { return this.headers[String(h).toLowerCase()]; }, app: { locals: { safeFs: pool, getRemoteFs: () => remote } } }); };
  const call = async (fn, o) => { const res = answer(); try { await fn(reqOf(o), res); } catch (e) { res.threw = e.message; } return res; };
  const resumeDir = () => { const roots = fs.readdirSync(TMP).filter((n) => n.startsWith('vibespace-')); return roots.length ? path.join(TMP, roots[0], 'resume') : null; };
  const routePiece = (id, offset, buf, extra = {}) => call(H.piece, { query: { id, offset: String(offset), ...(extra.query || {}) }, headers: { 'content-length': String(buf.length), ...(extra.headers || {}) }, stream: body(buf, { size: 65536 }) });
  const routeSendAll = async (id, buf) => { let held = 0; while (held < buf.length) { const n = Math.min(UR.PIECE_MAX, buf.length - held); const r = await routePiece(id, held, buf.subarray(held, held + n)); if (r.code !== 200) return r; held = r.body.held; } return { code: 200, body: { held } }; };
  const DEST = path.join(ROOT, 'dest'); fs.mkdirSync(DEST, { recursive: true });
  const b11 = bytesOf(10 * 1024 * 1024 + 77, 11);   // two pieces and a little
  const st11 = await call(H.start, { b: { destDir: DEST, name: 'big.bin', size: b11.length, mtime: 11 } });
  const id11 = st11.body && st11.body.id;
  const noLen = await call(H.piece, { query: { id: id11, offset: '0' }, headers: {}, stream: body(bytesOf(10)) });
  const tooLong = await call(H.piece, { query: { id: id11, offset: '0' }, headers: { 'content-length': String(UR.PIECE_MAX + 1) }, stream: body(bytesOf(10)) });
  const EVIL = path.join(ROOT, 'evil.bin');
  const named = await routePiece(id11, 0, b11.subarray(0, 4096), { query: { path: EVIL, destDir: ROOT }, headers: { 'x-path': EVIL } });
  const onlyOwn = fs.readdirSync(resumeDir()).sort();
  const rest = await (async () => { let held = named.body ? named.body.held : 0; while (held < b11.length) { const n = Math.min(UR.PIECE_MAX, b11.length - held); const r = await routePiece(id11, held, b11.subarray(held, held + n)); if (r.code !== 200) return r; held = r.body.held; } return { held }; })();
  const fin = await call(H.finish, { query: { id: id11 } });
  const landedBytes = fs.existsSync(path.join(DEST, 'big.bin')) ? fs.readFileSync(path.join(DEST, 'big.bin')) : null;
  ok(st11.code === 200 && noLen.code === 411 && tooLong.code === 413 && tooLong.body.code === 'upload_piece_size' && named.code === 200 && named.body.held === 4096 && !fs.existsSync(EVIL) && J(onlyOwn) === J([`${id11}.json`, `${id11}.part`])
    && rest.held === b11.length && fin.code === 200 && fin.body.success === true && landedBytes && Buffer.compare(landedBytes, b11) === 0 && fs.readdirSync(resumeDir()).length === 0,
    `⑪ the routes: no length said → ${noLen.code}, a length past ${UR.PIECE_MAX} → ${tooLong.code} (nothing kept); a piece naming a path in its query and headers wrote only <id>.part (${J(onlyOwn.map((n) => n.replace(id11, '<id>')))}); ${b11.length} bytes in three pieces, the finish placed them by the upload's own road (${fin.code}, byte for byte ${!!landedBytes && Buffer.compare(landedBytes, b11) === 0}), the staging names gone`);

  console.log('⑫ a name made meanwhile');
  const b12 = bytesOf(3000, 12), st12 = await call(H.start, { b: { destDir: DEST, name: 'made.bin', size: 3000, mtime: 12 } }), id12 = st12.body.id;
  await routeSendAll(id12, b12);
  fs.writeFileSync(path.join(DEST, 'made.bin'), 'made meanwhile\n');
  const f12 = await call(H.finish, { query: { id: id12 } });
  const kept12 = await call(H.status, { query: { id: id12 } });
  const standing12 = fs.readFileSync(path.join(DEST, 'made.bin'), 'utf8');
  const f12b = await call(H.finish, { query: { id: id12 }, b: { overwrite: '1' } });
  const replaced = fs.readFileSync(path.join(DEST, 'made.bin'));
  const FORGETS = urCopy([['      if (isPlaced) { placed.set(id,', '      if (true) { placed.set(id,']], 'an end that forgets on a refusal');
  const R12 = store(FORGETS), s12r = await R12.s.start(WHO, { destDir: '/d', name: 'r.bin', size: 10, mtime: 1 });
  await R12.s.piece(WHO, s12r.id, 0, 10, body(bytesOf(10)));
  const e12r = await R12.s.finishBegin(WHO, s12r.id); await e12r.end(false);
  const gone12r = await tryIt(R12.s.status(WHO, s12r.id));
  ok(f12.code === 409 && f12.body.code === 'upload_target_stands' && kept12.code === 200 && kept12.body.held === 3000 && standing12 === 'made meanwhile\n' && f12b.code === 200 && Buffer.compare(replaced, b12) === 0 && gone12r.err && gone12r.err.code === 'upload_resume_unknown',
    `⑫ a name made while the file went up: the finish refused as standing (${f12.code} ${f12.body.code}), the name's bytes untouched, the staged whole KEPT (held ${kept12.body && kept12.body.held}); the person's word finishes it (${f12b.code}) — RED (an end that forgets on a refusal): the whole gone (${gone12r.err && gone12r.err.code})`);

  console.log('⑬ another machine whose write breaks');
  let writes = 0; const written = new Map();
  const machine = { standsMany: async (h, ps) => ps.map(() => false), stat: async () => null, home: async () => '/home/userL', mkdir: async () => { }, write: async (h, p, buf) => { if (!writes++) throw Object.assign(new Error('the machine did not answer'), { code: 'EIO' }); written.set(p, Buffer.from(buf)); } };
  const b13 = bytesOf(5000, 13), st13 = await call(H.start, { query: { host: 'm2' }, b: { destDir: '/home/userL/in', name: 'far.bin', size: 5000, mtime: 13 }, remote: machine }), id13 = st13.body.id;
  const pieces13 = await routeSendAll(id13, b13);
  const f13 = await call(H.finish, { query: { id: id13 }, remote: machine });
  const kept13 = await call(H.status, { query: { id: id13 }, remote: machine });
  const f13b = await call(H.finish, { query: { id: id13 }, remote: machine });
  const far = written.get('/home/userL/in/far.bin');
  ok(pieces13.code === 200 && f13.code !== 200 && kept13.body && kept13.body.held === 5000 && f13b.code === 200 && far && Buffer.compare(far, b13) === 0 && writes === 2,
    `⑬ another machine whose first write broke: the finish refused (${f13.code}), the staged whole kept (held ${kept13.body && kept13.body.held}); asked again it writes the whole there (${f13b.code}, byte for byte ${!!far && Buffer.compare(far, b13) === 0}) — no piece sent again`);

  // ── THE PAGE's HALF ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const esbuild = require('esbuild');
  const STUB = { name: 'build-version', setup(bd) { bd.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); bd.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  let pageSeq = 0;
  const bundle = async (text = null) => {
    const out = path.join(ROOT, `page-${++pageSeq}.mjs`);
    const stdin = text == null ? { contents: "export { sendResumable, backoffOf, waitBack, TRIES, PIECE, RESUME_FROM, BACKOFF_MS } from './src/lib/upload-resume.js';", resolveDir: REPO, loader: 'js' }
      : { contents: text, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'upload-resume.copy.js', loader: 'js' };
    await esbuild.build({ stdin, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [STUB] });
    return import(pathToFileURL(out).href);
  };
  globalThis.localStorage = { getItem: () => 'en', setItem() { }, removeItem() { } };
  const PG = await bundle();
  // the stand-in network between the page and the REAL routes: `cutPiece` (the n-th PUT) carries half its body, then no answer;
  // `down` (from the n-th call on) nothing answers; every byte the page hands it is counted
  const routeOfUrl = (method, url) => { const u = new URL(url, 'http://hub'), p = u.pathname; const h = method === 'POST' && p === '/api/upload/resume/start' ? H.start : method === 'PUT' && p === '/api/upload/resume/piece' ? H.piece : method === 'GET' && p === '/api/upload/resume/status' ? H.status : method === 'POST' && p === '/api/upload/resume/finish' ? H.finish : method === 'DELETE' && p === '/api/upload/resume' ? H.cancel : null; return { h, query: Object.fromEntries(u.searchParams) }; };
  const network = ({ cutPiece = 0, down = 0, onCall = null } = {}) => {
    const n = { calls: [], sent: 0, puts: 0 };
    n.call = async (method, url, { json = null, body = null, onBytes = null, signal = null } = {}) => {
      if (signal && signal.aborted) throw Object.assign(new Error('cancelled'), { name: 'AbortError' });
      n.calls.push(`${method} ${new URL(url, 'http://hub').pathname.replace('/api/upload/resume', '')}`);
      if (onCall) { const a = await onCall(method, url, n); if (a) return a; }
      if (down && n.calls.length >= down) throw Object.assign(new TypeError('no answer'), { code: 'upload_no_answer' });
      const { h, query } = routeOfUrl(method, url);
      let stream = null, headers = {};
      if (body) {
        const bytes = body.bytes; n.puts++;
        const cut = cutPiece && n.puts === cutPiece ? Math.floor(bytes.length / 2) : null;
        n.sent += cut != null ? cut : bytes.length;
        if (onBytes) { onBytes(Math.floor(bytes.length / 2), bytes.length); if (cut == null) onBytes(bytes.length, bytes.length); }
        if (signal && signal.aborted) throw Object.assign(new Error('cancelled'), { name: 'AbortError' });
        headers = { 'content-length': String(bytes.length) }; stream = body2(bytes, cut);
        if (cut != null) { await call(h, { query, headers, stream }); throw Object.assign(new TypeError('no answer'), { code: 'upload_no_answer' }); }   // the hub kept what arrived; its answer lost
      }
      const res = await call(h, { query, b: json || {}, headers, stream });
      return { ok: res.code >= 200 && res.code < 300, status: res.code, json: async () => res.body };
    };
    return n;
  };
  const body2 = (bytes, cut) => body(bytes, cut != null ? { cutAt: cut, size: 65536 } : { size: 65536 });
  const fileOfBytes = (name, bytes, mtime = 7) => ({ name, size: bytes.length, lastModified: mtime, slice: (a, z) => ({ bytes: bytes.subarray(a, z) }) });
  const instant = (log) => async (n) => { log.push(n); };
  const states = (log) => (s) => log.push(`${s.kind}${s.reload ? '+reload' : ''}@${s.held}`);
  const sendOf = (M, file, net, o = {}) => { const st = [], waits = [], bytes = []; return M.sendResumable(file, { destDir: DEST, name: file.name, onState: states(st), onBytes: (s, how) => bytes.push([s, how || '']), ...o }, { call: net.call, wait: instant(waits) }).then((d) => ({ d, st, waits, bytes, net }), (e) => ({ e: { code: e.code, name: e.name, params: e.params, there: e.there, mark: e.mark }, st, waits, bytes, net })); };

  console.log('⑮ a break, waited out, goes on from what the hub holds');
  const big15 = bytesOf(2 * PG.PIECE + 4096, 15);
  const r15 = await sendOf(PG, fileOfBytes('p15.bin', big15), network({ cutPiece: 2 }));
  const placed15 = fs.existsSync(path.join(DEST, 'p15.bin')) ? fs.readFileSync(path.join(DEST, 'p15.bin')) : null;
  const FROM_ZERO = await bundle(anchored(src('src/lib/upload-resume.js'), "          held = Number(d.held); onBytes(base + held, 'from'); onState({ kind: 'going-on', held, size });", "          held = 0; onState({ kind: 'going-on', held, size });", 'a page that goes on from byte 0'));
  const r15r = await sendOf(FROM_ZERO, fileOfBytes('p15r.bin', big15), network({ cutPiece: 2 }));
  ok(r15.d && r15.d.success === true && placed15 && Buffer.compare(placed15, big15) === 0 && r15.st.some((s) => s.startsWith('paused@')) && r15.st.some((s) => s.startsWith('going-on@')) && J(r15.waits) === J([1])
    && r15.net.sent < big15.length + PG.PIECE / 2 + 1 && r15r.net.sent >= r15.net.sent + PG.PIECE / 2,
    `⑮ ${big15.length} bytes, the second piece cut in the middle and its answer lost: ${J(r15.st)}; the page asked what the hub holds and went on from it — ${r15.net.sent} bytes sent in all; the whole placed byte for byte — RED (a page that goes on from byte 0): ${r15r.net.sent} bytes sent`);

  console.log('⑯ the same file picked again');
  const big16 = bytesOf(PG.PIECE + 2048, 16), file16 = fileOfBytes('p16.bin', big16, 16);
  const first16 = await sendOf(PG, file16, network({ down: 3 }));   // the start and the first piece go through, then nothing answers
  const again16 = await sendOf(PG, file16, network());
  const placed16 = fs.existsSync(path.join(DEST, 'p16.bin')) ? fs.readFileSync(path.join(DEST, 'p16.bin')) : null;
  ok(first16.e && first16.e.code === 'upload_resume_paused' && first16.e.params.held === PG.PIECE && first16.waits.length === PG.TRIES && again16.d && again16.d.success === true && again16.st[0] === `going-on+reload@${PG.PIECE}` && again16.bytes[0][1] === 'from' && placed16 && Buffer.compare(placed16, big16) === 0,
    `⑯ the network gone after the first piece: ${first16.waits.length} tries, then stopped by name (${first16.e && first16.e.code}, ${first16.e && first16.e.params.held} held); the same file again: «${again16.st[0]}», the line going on from what is held; the whole placed`);

  console.log('⑰ a name made meanwhile, through the page');
  const b17 = bytesOf(PG.PIECE, 17);
  const made = (name) => ({ onCall: async (method, url) => { if (method === 'POST' && url.includes('/finish')) fs.writeFileSync(path.join(DEST, name), 'made meanwhile\n'); return null; } });
  const yes17 = await sendOf(PG, fileOfBytes('m17.bin', b17), network(made('m17.bin')), { ask: { stands: async () => true } });
  const no17 = await sendOf(PG, fileOfBytes('n17.bin', b17), network(made('n17.bin')), { ask: { stands: async () => false } });
  await new Promise((r) => setImmediate(r));
  ok(yes17.d && yes17.d.success === true && Buffer.compare(fs.readFileSync(path.join(DEST, 'm17.bin')), b17) === 0 && no17.e && no17.e.code === 'upload_target_stands' && fs.readFileSync(path.join(DEST, 'n17.bin'), 'utf8') === 'made meanwhile\n' && no17.net.calls.includes('DELETE '),
    `⑰ the name made while the file went up: the person's word finishes it (placed); their «no» keeps the name and removes the staging (${no17.net.calls.slice(-1)[0]})`);

  console.log('⑱ the bound\'s press');
  let bounded = 0;
  const net18 = network({ onCall: async (method, url) => (method === 'POST' && url.includes('/start') && !bounded++ ? { ok: false, status: 409, json: async () => ({ error: 'bound', code: 'upload_resume_bound', params: { count: 20, oldest: { id: 'a'.repeat(32), name: 'old.bin', ageMs: 3600e3 } } }) } : null) });
  const asked18 = [];
  const r18 = await sendOf(PG, fileOfBytes('b18.bin', bytesOf(PG.PIECE, 18)), net18, { ask: { bound: async (p) => { asked18.push(p.oldest.name); return true; } } });
  ok(r18.d && r18.d.success === true && J(asked18) === J(['old.bin']) && J(net18.calls.slice(0, 3)) === J(['POST /start', 'DELETE ', 'POST /start']),
    `⑱ the bound's refusal asked the person («${asked18[0]}»); their press removed the oldest by their own Cancel route and the start went on (${J(net18.calls.slice(0, 3))})`);

  console.log('⑲ the waits');
  const steps = Array.from({ length: 8 }, (_, i) => PG.backoffOf(i + 1));
  const waitRun = async (end) => {
    const L = { win: new Map(), doc: new Map() }, timers = [];
    const on = (m) => ({ addEventListener: (k, f) => m.set(k, f), removeEventListener: (k) => m.delete(k) });
    const win = on(L.win), doc = { ...on(L.doc), visibilityState: 'hidden' };
    let done = false; const p = PG.waitBack(3, null, { win, doc, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearTimeout: () => { } }).then(() => { done = true; });
    if (end === 'online') L.win.get('online')(); else if (end === 'visible') { doc.visibilityState = 'visible'; L.doc.get('visibilitychange')(); } else timers[0][0]();
    await p;
    return { done, ms: timers[0] && timers[0][1], left: L.win.size + L.doc.size };
  };
  const w1 = await waitRun('online'), w2 = await waitRun('visible'), w3 = await waitRun('time');
  ok(J(steps) === J([1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000]) && PG.TRIES === 20 && [w1, w2, w3].every((w) => w.done && w.left === 0) && w1.ms === 4000,
    `⑲ the back-off ${J(steps.map((x) => x / 1000))} s, at most ${PG.TRIES} tries; a wait ends at the network's return, at the page shown again, or at its time (${w1.ms} ms for the third), leaving no listener`);

  console.log('⑳ a Cancel in the middle of a piece');
  const ctl20 = new AbortController();
  const net20 = network({ onCall: async (method) => { if (method === 'PUT') ctl20.abort(); return null; } });
  const names20 = () => fs.readdirSync(resumeDir()).filter((n) => /\.(json|part)$/.test(n)).length, before20 = names20();   // this upload's own names only
  const r20 = await sendOf(PG, fileOfBytes('c20.bin', bytesOf(PG.PIECE + 10, 20)), net20, { signal: ctl20.signal });
  // 主开发 r8778: the Cancel's removal is the page's fire-and-forget DELETE — the leg waits on THAT fact (its names gone), bounded by turns
  // of the loop, never one tick (its read at 3f3eea1d0: «2 names left» in the box zone alone, the removal not yet done)
  for (let i = 0; i < 5000 && names20() > before20; i++) await new Promise((r) => setImmediate(r));
  const leftover20 = names20() - before20;
  ok(r20.e && r20.e.name === 'AbortError' && net20.calls.includes('DELETE ') && leftover20 === 0 && !fs.existsSync(path.join(DEST, 'c20.bin')),
    `⑳ the person's Cancel during a piece: an AbortError, the staging removed at once (${leftover20} names left), nothing placed`);

  console.log('㉑ the batched sender takes the road');
  const U2 = src('src/lib/utils.js');
  const fnText2 = (text, head) => { const a = text.indexOf(head), z = text.indexOf('\n}\n', a); return text.slice(a, z + 2).replace(/^export (async )?function/, (m, x) => `${x || ''}function`); };
  const BATCHED = [(U2.match(/^const _uploadName = .*$/m) || [''])[0], fnText2(U2, 'export async function uploadFilesBatched(')].join('\n');
  const batchRun = async ({ cancelAt = null, lostFinish = false } = {}) => {
    const posts = [], sends = [], ctl = new AbortController();
    const resume = { from: PG.RESUME_FROM, piece: PG.PIECE, send: async (f, o) => { sends.push([f.name, o.base]); if (cancelAt === f.name) { ctl.abort(); throw Object.assign(new Error('cancelled'), { name: 'AbortError' }); } if (lostFinish) throw Object.assign(new Error('lost'), { code: 'upload_resume_unknown', there: true }); return { success: true, files: [{ name: f.name, path: `/d/${f.name}`, size: f.size }] }; } };
    const fetchStub = async (url, o) => { const names = JSON.parse(o.body.get('fileNames')); posts.push(names); return { ok: true, status: 200, json: async () => ({ success: true, files: names.map((n) => ({ name: n, path: `/d/${n}` })) }) }; };
    const ctx = vm.createContext({ fetch: fetchStub, FormData, performance, metric: () => { }, console });
    vm.runInContext(BATCHED + '\nglobalThis.__up = uploadFilesBatched;', ctx);
    const files = [{ name: 'a.txt', size: 3 * 1024 * 1024 }, { name: 'b.txt', size: 3 * 1024 * 1024 }, { name: 'c.txt', size: 3 * 1024 * 1024 }, { name: 'big1.bin', size: PG.PIECE + 1 }, { name: 'd.txt', size: 10 }, { name: 'big2.bin', size: 2 * PG.PIECE }];
    const r = await ctx.__up(files, { destDir: '/d', resume, signal: ctl.signal });
    return { posts, sends, r: JSON.parse(JSON.stringify(r)) };
  };
  const b21 = await batchRun(), c21 = await batchRun({ cancelAt: 'big1.bin' }), l21 = await batchRun({ lostFinish: true });
  ok(J(b21.posts) === J([['a.txt', 'b.txt'], ['c.txt'], ['d.txt']]) && J(b21.sends.map((s) => s[0])) === J(['big1.bin', 'big2.bin']) && b21.sends[0][1] === 9 * 1024 * 1024 && b21.r.uploaded.length === 6
    && c21.r.cancelled === true && J(c21.posts) === J([['a.txt', 'b.txt'], ['c.txt']]) && c21.sends.length === 1
    && J(l21.r.there.map((x) => x.name)) === J(['big1.bin', 'big2.bin']),
    `㉑ six files (three of 3 MB, one of a piece and a byte, one small, one of two pieces): chunks ${J(b21.posts)} — never past one piece — and the road for ${J(b21.sends.map((s) => s[0]))} one at a time in order (the first's line from ${b21.sends[0][1]} bytes); a Cancel ends the batch said as cancelled; a lost finish is «there»`);

  console.log('㉒ nothing placed twice on a kept folder — the hub');
  const keptScene = (tag) => { const att = path.join(ROOT, `attach-${tag}`), conv = `conv-${tag}`, cwd = path.join(ROOT, `tmpcwd-${tag}`); fs.mkdirSync(path.join(att, conv), { recursive: true }); fs.mkdirSync(cwd, { recursive: true }); fs.writeFileSync(path.join(att, conv, 'conversation.json'), J({ v: 1, conv, backend: null, tx: null })); return { att, conv, cwd, locals: { safeFs: pool, getRemoteFs: () => null, chatAttachmentsRoot: att, chatTempRoots: [path.resolve(ROOT)] }, keptFiles: () => { try { return fs.readdirSync(path.join(att, conv, 'files')).sort(); } catch { return []; } } }; };
  const tempsOf = (files) => files.map(([n, bytes], i) => { const p2 = path.join(TMP, `multer-${++seq}-${i}`); fs.writeFileSync(p2, bytes); return { path: p2, originalname: n, size: bytes.length }; });
  const keptReq = (K, files, body) => ({ files: tempsOf(files), body: { destDir: K.cwd, sessionId: K.conv, fileNames: J(files.map((f) => f[0])), ...body }, query: {}, headers: {}, socket: {}, get() { return undefined; }, app: { locals: K.locals } });
  const MARK = 'a1b2c3d4-e5f6-4071-8899-aabbccddeeff';
  const routerKeptOf = (R) => ({ upload: R.stack.find((l) => l.route && l.route.path === '/api/upload' && l.route.methods.post).route.stack.slice(-1)[0].handle, landed: R.stack.find((l) => l.route && l.route.path === '/api/upload/landed' && l.route.methods.post).route.stack[0].handle });
  const BELT = "        if (was && await sfs(req).call('exists', { path: was.path }).catch(() => false)) { await fs.promises.unlink(file.path).catch(() => { }); results.push({ ...was }); continue; }\n";
  const NO_BELT = routerKeptOf(require(MC.write('src/routes/files.js', anchored(src('src/routes/files.js'), BELT, '', 'the belt cut'), 'nobelt')));
  const LIVE_KEPT = routerKeptOf(RT);
  const beltRun = async (Rk, tag) => {
    const K = keptScene(tag), r1 = answer(), r2 = answer(), asked = answer();
    await Rk.upload(keptReq(K, [['ra.bin', Buffer.from('A\n')], ['rb.bin', Buffer.from('B\n')]], { uploadMark: MARK }), r1);
    Rk.landed({ body: { uploadMark: MARK }, query: {}, headers: {} }, asked);
    await Rk.upload(keptReq(K, [['ra.bin', Buffer.from('A\n')]], { uploadMark: MARK }), r2);   // a re-send that did not ask
    return { r1, r2, asked, files: K.keptFiles() };
  };
  const k22 = await beltRun(LIVE_KEPT, 'k22'), k22r = await beltRun(NO_BELT, 'k22r');
  const landed22 = (k22.asked.body && k22.asked.body.landed) || [];
  ok(k22.r1.code === 200 && k22.r1.body.keptWithConversation === true && J(landed22.map((f) => f.name)) === J(['ra.bin', 'rb.bin']) && landed22.every((f) => f.path && f.path.includes(`${path.sep}files${path.sep}`))
    && k22.r2.code === 200 && k22.r2.body.files[0].path === landed22[0].path && J(k22.files) === J(['ra.bin', 'rb.bin']) && k22r.files.includes('ra (1).bin'),
    `㉒ two files on a conversation's kept folder under one mark: asked, the hub answers both with their kept paths; a re-send that did not ask gets the placed file back (${J(k22.files)}) — RED (the belt cut): ${J(k22r.files)}`);

  console.log('㉓ … the page asks first');
  const pageKept = async (Rk, tag, ask) => {
    const K = keptScene(tag), posts = [];
    const fetchStub = async (url, o) => {
      const fields = Object.fromEntries([...o.body.entries()].filter(([k]) => k !== 'files').map(([k, v]) => [k, String(v)]));
      const files = await Promise.all(o.body.getAll('files').map(async (f) => [f.name, Buffer.from(await f.arrayBuffer())]));
      posts.push(files.map((f) => f[0]));
      const res = answer(); await Rk.upload({ ...keptReq(K, files, {}), body: { ...fields } }, res);
      if (posts.length === 1) throw new TypeError('Failed to fetch');   // the hub placed both; the answer lost on the way back
      return { ok: res.code >= 200 && res.code < 300, status: res.code, json: async () => res.body };
    };
    const askLanded = async (mark) => { const a = answer(); Rk.landed({ body: { uploadMark: mark }, query: {}, headers: {} }, a); return new Map(((a.body && a.body.landed) || []).map((f) => [f.name, f])); };
    const ctx = vm.createContext({ fetch: fetchStub, FormData, performance, metric: () => { }, console });
    vm.runInContext(BATCHED + '\nglobalThis.__up = uploadFilesBatched;', ctx);
    const r = await ctx.__up([new File([Buffer.from('A\n')], 'ra.bin'), new File([Buffer.from('B\n')], 'rb.bin')], { destDir: K.cwd, sessionId: K.conv, mark: MARK.replace(/a/g, 'c'), ...(ask ? { askLanded } : {}) });
    return { r: JSON.parse(J(r)), posts, files: K.keptFiles() };
  };
  const p23 = await pageKept(LIVE_KEPT, 'p23', true), p23r = await pageKept(NO_BELT, 'p23r', false);
  ok(J(p23.posts) === J([['ra.bin', 'rb.bin']]) && J(p23.r.there.map((f) => f.name)) === J(['ra.bin', 'rb.bin']) && p23.r.there.every((f) => f.landed && f.path.includes(`${path.sep}files${path.sep}`)) && J(p23.files) === J(['ra.bin', 'rb.bin'])
    && p23r.files.includes('ra (1).bin'),
    `㉓ the answer to a kept upload lost: the page asked what landed under its mark first — «there» at the hub's paths, nothing sent again (${p23.posts.length} request), the folder ${J(p23.files)} — RED (no ask, no belt: the release): ${J(p23r.files)}`);

  // ── 主开发 r8361: the round's two musts and its nine (a)–(i), each law with its RED ───────────────────────────────────────────────
  const handleIn = (RTx, p, m) => RTx.stack.find((l) => l.route && l.route.path === p && l.route.methods[m]).route.stack.slice(-1)[0].handle;
  const FILES_TEXT = src('src/routes/files.js');
  const RT_NJ = require(MC.write('src/routes/files.js', anchored(FILES_TEXT, ", resumeJudge(req))); } catch (e) { resumeRefused(res, e); }", ")); } catch (e) { resumeRefused(res, e); }", 'the start unjudged — the release'), 'nojudge'));
  const NJ = { start: handleIn(RT_NJ, '/api/upload/resume/start', 'post'), cancel: handleIn(RT_NJ, '/api/upload/resume', 'delete') };
  const stagingCount = () => fs.readdirSync(resumeDir()).filter((n) => /\.(json|part)$/.test(n)).length;

  console.log('㉔ MUST 1: a file another machine\'s road cannot carry is refused AT THE START, before an id');
  const roadOf = (transport) => ({ ...machine, hosts: { get: () => ({ transport }) } });
  const c24 = stagingCount();
  const dial24 = await call(H.start, { query: { host: 'm3' }, b: { destDir: '/home/userL/in', name: 'video.mp4', size: 120 * 1024 * 1024, mtime: 24 }, remote: roadOf('dial') });
  const ssh24 = await call(H.start, { query: { host: 'm4' }, b: { destDir: '/home/userL/in', name: 'disk.img', size: UR.REMOTE_WHOLE_MAX + 1, mtime: 24 }, remote: roadOf('ssh') });
  const after24 = stagingCount();
  const fit24 = await call(H.start, { query: { host: 'm3' }, b: { destDir: '/home/userL/in', name: 'clip.mp4', size: 20 * 1024 * 1024, mtime: 24 }, remote: roadOf('dial') });
  const dial24r = await call(NJ.start, { query: { host: 'm3' }, b: { destDir: '/home/userL/in', name: 'video-r.mp4', size: 120 * 1024 * 1024, mtime: 24 }, remote: roadOf('dial') });
  if (fit24.body && fit24.body.id) await call(H.cancel, { query: { id: fit24.body.id } });
  if (dial24r.body && dial24r.body.id) await call(NJ.cancel, { query: { id: dial24r.body.id } });
  ok(dial24.code === 400 && dial24.body.code === 'control-line-too-large' && /MiB$/.test(String(dial24.body.params && dial24.body.params.cap)) && ssh24.code === 400 && ssh24.body.code === 'upload_remote_whole' && after24 === c24
    && fit24.code === 200 && !!fit24.body.id && dial24r.code === 200 && !!dial24r.body.id,
    `㉔ a dialed machine (no ssh road): 120 MiB refused at the start (${dial24.code} ${dial24.body && dial24.body.code}, its cap ${dial24.body && dial24.body.params && dial24.body.params.cap}); a machine by ssh: past ${UR.REMOTE_WHOLE_MAX} bytes refused (${ssh24.body && ssh24.body.code}) — no id, no staging name (${after24 - c24} made); 20 MiB to the dialed machine taken — RED (the start unjudged: the release): 120 MiB taken (${dial24r.code}), every piece would go up before the refusal`);

  console.log('㉕ MUST 2: a finish asked again while the first still places is answered busy — the page waits and asks again');
  const big25 = bytesOf(PG.PIECE + 100, 25), MARK25 = 'abcdef0123456789abcdef0123456789';
  const net25 = () => { let fins = 0; return network({ onCall: async (method, url) => {
    if (method !== 'POST' || !new URL(url, 'http://hub').pathname.endsWith('/finish')) return null;
    fins++;
    if (fins === 1) { const { h, query } = routeOfUrl(method, url); await call(h, { query, b: {} }); throw Object.assign(new TypeError('no answer'), { code: 'upload_no_answer' }); }   // it placed; its answer lost (the phone sent away)
    if (fins === 2) return { ok: false, status: 409, json: async () => ({ error: 'this upload is being placed — ask again in a moment', code: 'upload_resume_busy', params: { placing: true } }) };   // asked again while it still placed
    return null;   // the placing ended: the real route
  } }); };
  const r25 = await sendOf(PG, fileOfBytes('m25.bin', big25), net25(), { mark: MARK25 });
  const RELEASE25 = await bundle(anchored(src('src/lib/upload-resume.js'), "      if (d.code === 'upload_resume_busy') { lost = true; onBytes(base + size, 'from'); await placingWait(); continue; }", "      if (false) { }", 'the release: busy thrown'));
  const r25r = await sendOf(RELEASE25, fileOfBytes('m25r.bin', big25), net25(), { mark: MARK25 });
  ok(r25.e && r25.e.there === true && r25.e.code === 'upload_resume_placed' && r25.e.mark === MARK25 && J(r25.waits) === J([1, 1]) && fs.existsSync(path.join(DEST, 'm25.bin'))
    && r25r.e && r25r.e.code === 'upload_resume_busy' && !r25r.e.there,
    `㉕ the first finish placed the file and its answer was lost; asked again it met «busy» (still placing): the page waited (${J(r25.waits)}) and asked again — «there» (${r25.e && r25.e.code}, under its mark), never a failure — RED (the release): «${r25r.e && r25r.e.code}» said as a failure while the file landed`);

  console.log('㉖ (a) two finishes within one moment: one passes');
  const S26 = store(), a26 = await S26.s.start(WHO, { destDir: '/d', name: 'two.bin', size: 10, mtime: 26 }); await S26.s.piece(WHO, a26.id, 0, 10, body(bytesOf(10)));
  const both26 = await Promise.all([tryIt(S26.s.finishBegin(WHO, a26.id)), tryIt(S26.s.finishBegin(WHO, a26.id))]);
  for (const x of both26) if (x.ok) await x.ok.end(false);
  const LATE_MARK = urCopy([["    busy.add(id);\n    let settle = null;\n", "    let settle = null;\n"], ["      const d = await folder(), held = await heldOf(d, id);\n", "      const d = await folder(), held = await heldOf(d, id);\n      busy.add(id);\n"]], 'the mark set after an await — the round\'s read');
  const S26r = store(LATE_MARK), a26r = await S26r.s.start(WHO, { destDir: '/d', name: 'two.bin', size: 10, mtime: 26 }); await S26r.s.piece(WHO, a26r.id, 0, 10, body(bytesOf(10)));
  const both26r = await Promise.all([tryIt(S26r.s.finishBegin(WHO, a26r.id)), tryIt(S26r.s.finishBegin(WHO, a26r.id))]);
  for (const x of both26r) if (x.ok) await x.ok.end(false);
  // …through the routes on a conversation's kept folder: one file, nothing numbered twice
  const K26 = keptScene('k26'), kreq = (o) => Object.assign(reqOf(o), { app: { locals: K26.locals } });   // the request IS its body stream for a piece: set on it, never spread
  const kcall = async (fn, o) => { const res = answer(); try { await fn(kreq(o), res); } catch (e) { res.threw = e.message; } return res; };
  const b26 = bytesOf(3000, 26), st26 = await kcall(H.start, { b: { destDir: K26.cwd, sessionId: K26.conv, name: 'kept.bin', size: 3000, mtime: 26 } });
  if (st26.body && st26.body.id) { let held = 0; while (held < b26.length) { const n = Math.min(UR.PIECE_MAX, b26.length - held); const r = await kcall(H.piece, { query: { id: st26.body.id, offset: String(held) }, headers: { 'content-length': String(n) }, stream: body(b26.subarray(held, held + n)) }); if (r.code !== 200) break; held = r.body.held; } }
  const fins26 = await Promise.all([kcall(H.finish, { query: { id: st26.body && st26.body.id } }), kcall(H.finish, { query: { id: st26.body && st26.body.id } })]);
  ok(both26.filter((x) => x.ok).length === 1 && both26.some((x) => x.err && x.err.code === 'upload_resume_busy') && both26r.filter((x) => x.ok).length === 2
    && J(fins26.map((r) => r.code).sort()) === J([200, 409]) && J(K26.keptFiles()) === J(['kept.bin']),
    `㉖ two finishes in one moment: one passes, the other «busy» (${J(both26.map((x) => (x.ok ? 'placed' : x.err.code)))}); through the routes on a kept folder: ${J(fins26.map((r) => r.code))}, the folder ${J(K26.keptFiles())} — nothing numbered twice — RED (the mark set after an await): ${both26r.filter((x) => x.ok).length} finishes passed`);

  console.log('㉗ (b) the bound counts only what still stands');
  const S27 = store(UR, { bound: { count: 2, bytes: 1e12 } }), u1 = await S27.s.start(WHO, { destDir: '/d', name: 'u1.bin', size: 10, mtime: 1 }); await S27.s.start(WHO, { destDir: '/d', name: 'u2.bin', size: 10, mtime: 2 });
  fs.rmSync(path.join(S27.d, `${u1.id}.part`)); fs.rmSync(path.join(S27.d, `${u1.id}.json`));   // the sweep took the first (hub-tmp's own, by age)
  const third27 = await tryIt(S27.s.start(WHO, { destDir: '/d', name: 'u3.bin', size: 10, mtime: 3 }));
  const NO_PRUNE = urCopy([["    for (const e of [...m.values()]) if (e.rec.who === want.who && await heldOf(d, e.id) == null) m.delete(e.id);\n", '']], 'the swept kept in the count');
  const S27r = store(NO_PRUNE, { bound: { count: 2, bytes: 1e12 } }), u1r = await S27r.s.start(WHO, { destDir: '/d', name: 'u1.bin', size: 10, mtime: 1 }); await S27r.s.start(WHO, { destDir: '/d', name: 'u2.bin', size: 10, mtime: 2 });
  fs.rmSync(path.join(S27r.d, `${u1r.id}.part`)); fs.rmSync(path.join(S27r.d, `${u1r.id}.json`));
  const third27r = await tryIt(S27r.s.start(WHO, { destDir: '/d', name: 'u3.bin', size: 10, mtime: 3 }));
  ok(third27.ok && third27.ok.id && third27r.err && third27r.err.code === 'upload_resume_bound' && third27r.err.params.count === 2,
    `㉗ a bound of two, the first upload swept: a third start is taken — RED (the swept kept in the count): refused, counting an upload that no longer exists (${third27r.err && third27r.err.params.count})`);

  console.log('㉘ (c) a Cancel while the whole is being placed is told the truth');
  const S28 = store(), a28 = await S28.s.start(WHO, { destDir: '/d', name: 'c.bin', size: 10, mtime: 28 }); await S28.s.piece(WHO, a28.id, 0, 10, body(bytesOf(10)));
  const f28 = await S28.s.finishBegin(WHO, a28.id), cancel28 = S28.s.cancel(WHO, a28.id);
  await new Promise((r) => setImmediate(r));
  await f28.end(true, { success: true, files: [{ name: 'c.bin', path: '/d/c.bin', size: 10 }] });
  const c28 = await cancel28, again28 = await tryIt(S28.s.cancel(WHO, a28.id));
  const b28 = await S28.s.start(WHO, { destDir: '/d', name: 'n.bin', size: 10, mtime: 29 }); await S28.s.piece(WHO, b28.id, 0, 10, body(bytesOf(10)));
  const g28 = await S28.s.finishBegin(WHO, b28.id), cancelB = S28.s.cancel(WHO, b28.id);
  await new Promise((r) => setImmediate(r)); await g28.end(false);
  const cb28 = await cancelB, leftB = fs.readdirSync(S28.d).filter((n) => n.startsWith(b28.id)).length;
  const DEAF = urCopy([["    const p = placing.get(id);\n    if (p) { const out = await p; if (out.placed) return { removed: false, placed: true, answer: out.answer }; }\n", '']], 'a Cancel deaf to the placing — the release');
  const S28r = store(DEAF), a28r = await S28r.s.start(WHO, { destDir: '/d', name: 'c.bin', size: 10, mtime: 28 }); await S28r.s.piece(WHO, a28r.id, 0, 10, body(bytesOf(10)));
  const f28r = await S28r.s.finishBegin(WHO, a28r.id), cancel28r = S28r.s.cancel(WHO, a28r.id);
  await new Promise((r) => setImmediate(r)); await f28r.end(true, { success: true, files: [] });
  const c28r = await cancel28r;
  // …through the page: its Cancel pressed while the finish placed — the file stands, the page says so
  const ctl28 = new AbortController();
  const net28 = network({ onCall: async (method, url) => { if (method === 'POST' && new URL(url, 'http://hub').pathname.endsWith('/finish')) { const { h, query } = routeOfUrl(method, url); await call(h, { query, b: {} }); ctl28.abort(); throw Object.assign(new Error('cancelled'), { name: 'AbortError' }); } return null; } });
  const r28 = await sendOf(PG, fileOfBytes('late28.bin', bytesOf(PG.PIECE + 50, 28)), net28, { signal: ctl28.signal });
  const ctl28r = new AbortController();
  const net28r = network({ onCall: async (method, url) => { if (method === 'POST' && new URL(url, 'http://hub').pathname.endsWith('/finish')) { const { h, query } = routeOfUrl(method, url); await call(h, { query, b: {} }); ctl28r.abort(); throw Object.assign(new Error('cancelled'), { name: 'AbortError' }); } return null; } });
  const PAGE_DEAF = await bundle(anchored(src('src/lib/upload-resume.js'), "    if (e && e.name === 'AbortError' && id && finishing) {", "    if (false) {", 'the release: a late Cancel said as a Cancel'));
  const r28r = await sendOf(PAGE_DEAF, fileOfBytes('late28r.bin', bytesOf(PG.PIECE + 50, 28)), net28r, { signal: ctl28r.signal });
  ok(c28.placed === true && c28.removed === false && c28.answer && c28.answer.success === true && again28.ok && again28.ok.placed === true && cb28.removed === true && leftB === 0 && c28r.removed === true
    && r28.d && r28.d.success === true && r28.d.cancelLate === true && fs.existsSync(path.join(DEST, 'late28.bin')) && r28r.e && r28r.e.name === 'AbortError' && fs.existsSync(path.join(DEST, 'late28r.bin')),
    `㉘ a Cancel while it placed waited for that end: placed — «${c28.placed ? 'it landed' : '?'}» (and a moment after, still told so); not placed — the staging went (${leftB} names left); the page: its answer, as an upload that landed (cancelLate) — RED (deaf, the release): the store said «removed» (${c28r.removed}) and the page «${r28r.e && r28r.e.name}» while the file stands`);

  console.log('㉙ (d) after a reload, «there» is found under the earlier page\'s mark');
  const MARK29A = '11112222333344445555666677778888', MARK29B = '99990000aaaabbbbccccddddeeeeffff';
  const S29 = store(), a29 = await S29.s.start(WHO, { destDir: '/d', name: 'r.bin', size: 10, mtime: 29, mark: MARK29A }); await S29.s.piece(WHO, a29.id, 0, 5, body(bytesOf(5)));
  const again29 = await S29.s.start(WHO, { destDir: '/d', name: 'r.bin', size: 10, mtime: 29, mark: MARK29B });
  const NO_MARK = urCopy([[", resumed: true, notRead: notRead.size, mark: e.rec.mark || '' };", ", resumed: true, notRead: notRead.size };"]], 'the resumed start without its mark');   // stale-pins: kept — the RED restores the start before r8361 (d)
  const S29r = store(NO_MARK), a29r = await S29r.s.start(WHO, { destDir: '/d', name: 'r.bin', size: 10, mtime: 29, mark: MARK29A }); await S29r.s.piece(WHO, a29r.id, 0, 5, body(bytesOf(5)));
  const again29r = await S29r.s.start(WHO, { destDir: '/d', name: 'r.bin', size: 10, mtime: 29, mark: MARK29B });
  const big29 = bytesOf(PG.PIECE + 300, 29), file29 = fileOfBytes('re29.bin', big29, 29);
  await sendOf(PG, file29, network({ down: 3 }), { mark: MARK29A });   // the first page: a piece, then nothing (a reload)
  let fins29 = 0;
  const r29 = await sendOf(PG, file29, network({ onCall: async (method, url) => { if (method !== 'POST' || !new URL(url, 'http://hub').pathname.endsWith('/finish')) return null; if (++fins29 === 1) { const { h, query } = routeOfUrl(method, url); await call(h, { query, b: {} }); throw Object.assign(new TypeError('no answer'), { code: 'upload_no_answer' }); } return null; } }), { mark: MARK29B });
  const U29 = src('src/lib/utils.js');
  ok(again29.resumed === true && again29.mark === MARK29A && again29r.resumed === true && !again29r.mark && r29.e && r29.e.there === true && r29.e.mark === MARK29A && U29.includes("const markOfIt = (e && e.mark) || mark;") && U29.includes('await askLanded(markOfIt, host)'),
    `㉙ the same file after a reload: the start hands back the earlier page's mark (${again29.mark === MARK29A ? 'its own' : again29.mark}); a lost finish then says «there» under it, and the batched sender asks what landed under THAT mark — RED (the resumed start without it): ${again29r.mark || 'no mark'}`);

  console.log('㉚ (e) no synchronous unlink against the staging folder');
  const placeText = (FILES_TEXT.match(/\nconst uploadPlace = async \(req, res\) => \{[\s\S]*?\n\};\n/) || [''])[0];
  const placeSyncs = (placeText.replace(/\/\/[^\n]*/g, '').match(/\b\w+Sync\s*\(/g) || []);
  ok(placeText.length > 1000 && placeSyncs.length === 0, `㉚ the upload's own road (uploadPlace, the finish's placing) holds no Sync call (${placeSyncs.length}: ${J(placeSyncs)}) — the finish's file is a link in the staging folder, removed off the loop`);

  console.log('㉛ (f) this machine\'s destination judged at the start');
  const RO31 = path.join(ROOT, 'ro31'); fs.mkdirSync(RO31, { recursive: true }); fs.chmodSync(RO31, 0o500);
  const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
  const c31 = stagingCount();
  const ro31 = await call(H.start, { b: { destDir: path.join(RO31, 'sub'), name: 'x.bin', size: 9 * 1024 * 1024, mtime: 31 } });
  const after31 = stagingCount();
  const deep31 = await call(H.start, { b: { destDir: path.join(ROOT, 'new31', 'deep'), name: 'y.bin', size: 9 * 1024 * 1024, mtime: 31 } });
  const ro31r = await call(NJ.start, { b: { destDir: path.join(RO31, 'sub'), name: 'x2.bin', size: 9 * 1024 * 1024, mtime: 31 } });
  fs.chmodSync(RO31, 0o700);
  if (deep31.body && deep31.body.id) await call(H.cancel, { query: { id: deep31.body.id } });
  if (ro31r.body && ro31r.body.id) await call(NJ.cancel, { query: { id: ro31r.body.id } });
  ok(!asRoot && ro31.code === 400 && ro31.body.code === 'upload_dest_unwritable' && ro31.body.params.dir === RO31 && after31 === c31 && deep31.code === 200 && ro31r.code === 200,
    `㉛ a folder this hub may not write in: refused at the start (${ro31.code} ${ro31.body && ro31.body.code}, at «${ro31.body && ro31.body.params && path.basename(String(ro31.body.params.dir))}», no staging name); a folder not made yet under one it may write: taken (${deep31.code}) — RED (the start unjudged): taken (${ro31r.code}), every piece would go up first${asRoot ? ' — NOT FORMED: run as root, a mode refuses nothing' : ''}`);

  console.log('㉜ (g) a RED for each law a green alone held: one piece at a time, the cut-back, the floor at a start and at a piece, the body\'s two bounds');
  const ONE_AT = urCopy([["    if (busy.has(id)) throw refusal(409, 'upload_resume_busy', 'a piece of this upload is being written — go on from what is held', { held: await heldOf(d, id) });\n", '']], 'two pieces at once');
  const D32 = store(ONE_AT), b32 = bytesOf(2048, 32), s32 = await D32.s.start(WHO, { destDir: '/d', name: 'd.bin', size: 2048, mtime: 32 });
  let rel32 = null; const gate32 = new Promise((r) => { rel32 = r; });
  const first32 = D32.s.piece(WHO, s32.id, 0, 1024, body(b32.subarray(0, 1024), { gate: gate32 }));
  await new Promise((r) => setImmediate(r));
  const second32 = await tryIt(D32.s.piece(WHO, s32.id, 0, 1024, body(b32.subarray(0, 1024))));
  rel32(); await tryIt(first32);
  const NO_CUTBACK = urCopy([["if (over) { await F.truncate(partOf(d, id), held).catch(() => { }); throw", "if (over) { throw"]], 'the longer body kept');
  const C32 = store(NO_CUTBACK), c32 = await C32.s.start(WHO, { destDir: '/d', name: 'c.bin', size: 2000, mtime: 32 }); await C32.s.piece(WHO, c32.id, 0, 500, body(bytesOf(500)));
  let relC = null; const gateC = new Promise((r) => { relC = r; });
  const pC = tryIt(C32.s.piece(WHO, c32.id, 500, 300, body(bytesOf(800), { gate: gateC })));   // a piece that says 300 and sends 800: its first 256 land, then the rest
  for (let i = 0; i < 5000 && (partBytes(C32.d, c32.id) || []).length < 756; i++) await new Promise((r) => setImmediate(r));   // the fact: the first chunk is in the file
  relC(); await pC;
  const NO_START_FLOOR = urCopy([["    if (free - want.size < floorBytes) throw refusal(507, 'upload_disk_floor', 'not enough room is left on the hub\\'s disk for this file', { free, floor: floorBytes, need: want.size });\n", '']], 'no floor at a start');
  const F32 = store(NO_START_FLOOR, { floor: 1000, free: 1500 }), startUnder = await tryIt(F32.s.start(WHO, { destDir: '/d', name: 'f.bin', size: 600, mtime: 1 }));
  const NO_PIECE_FLOOR = urCopy([["      if (free - length < floorBytes) throw refusal(507, 'upload_disk_floor', 'not enough room is left on the hub\\'s disk for this file', { free, floor: floorBytes, need: length, held });\n", '']], 'no floor at a piece');
  const G32 = store(NO_PIECE_FLOOR, { floor: 1000, free: 1500 }), g32 = await G32.s.start(WHO, { destDir: '/d', name: 'g.bin', size: 400, mtime: 1 }); G32.setFree(1100);
  const pieceUnder = await tryIt(G32.s.piece(WHO, g32.id, 0, 200, body(bytesOf(200))));
  const NO_MAX = urCopy([["    if (!Number.isSafeInteger(length) || length < 1 || length > pieceMax) throw refusal(413,", "    if (!Number.isSafeInteger(length) || length < 1) throw refusal(413,"]], 'no piece bound');
  const M32 = store(NO_MAX), m32 = await M32.s.start(WHO, { destDir: '/d', name: 'm.bin', size: 2000, mtime: 1 }), overMax = await tryIt(M32.s.piece(WHO, m32.id, 0, 1025, body(bytesOf(1025))));
  const RT_NOLEN = require(MC.write('src/routes/files.js', anchored(FILES_TEXT, "  if (said == null || !/^\\d+$/.test(String(said))) return res.status(411)", "  if (false) return res.status(411)", 'no length asked'), 'nolen'));
  const NL = { start: handleIn(RT_NOLEN, '/api/upload/resume/start', 'post'), piece: handleIn(RT_NOLEN, '/api/upload/resume/piece', 'put'), cancel: handleIn(RT_NOLEN, '/api/upload/resume', 'delete') };
  const st32 = await call(NL.start, { b: { destDir: DEST, name: 'nl.bin', size: 9 * 1024 * 1024, mtime: 32 } });
  const noLen32 = await call(NL.piece, { query: { id: st32.body && st32.body.id, offset: '0' }, headers: {}, stream: body(bytesOf(10)) });
  if (st32.body && st32.body.id) await call(NL.cancel, { query: { id: st32.body.id } });
  ok(second32.ok && partBytes(C32.d, c32.id).length > 500 && startUnder.ok && pieceUnder.ok && overMax.ok && noLen32.code !== 411,
    `㉜ each in a copy, each goes wrong: two pieces at once both taken (④), the longer body kept (${partBytes(C32.d, c32.id).length} bytes, ③), a start under the floor taken and a piece under it written (⑧), a piece past its bound taken (⑪'s 413), a piece that says no length not refused as such (${noLen32.code}, ⑪'s 411)`);

  console.log('㉝ (i) «busy» for a piece: the page waits a moment before it sends again');
  const busyOnce = () => { let puts = 0; return network({ onCall: async (method) => { if (method === 'PUT' && ++puts === 1) return { ok: false, status: 409, json: async () => ({ error: 'a piece of this upload is being written — go on from what is held', code: 'upload_resume_busy', params: { held: 0 } }) }; return null; } }); };
  const r33 = await sendOf(PG, fileOfBytes('b33.bin', bytesOf(PG.PIECE + 10, 33)), busyOnce());
  const NO_WAIT = await bundle(anchored(src('src/lib/upload-resume.js'), "held = d.params.held; await deps.wait(1, signal); stop(); continue; }   // r8361 (i)", "held = d.params.held; continue; }   // r8361 (i)", 'the release: sent again at once'));
  const r33r = await sendOf(NO_WAIT, fileOfBytes('b33r.bin', bytesOf(PG.PIECE + 10, 33)), busyOnce());
  ok(r33.d && r33.d.success === true && J(r33.waits) === J([1]) && r33r.d && J(r33r.waits) === J([]),
    `㉝ a piece answered «busy» (another page writes it): waited ${J(r33.waits)} before sending again, the whole placed — RED (the release): sent again at once (${J(r33r.waits)})`);

  // ── 主开发 r8391 (the short round's small commit): seven, each with its leg and, where it can have one, its RED ───────────────────
  console.log('㉞ (1) the finish\'s end releases in a finally');
  const endScene = async (M) => {
    const d = path.join(ROOT, `st-${++seq}`); fs.mkdirSync(d, { recursive: true }); let gone = false;
    const s = M.createResume({ dir: async () => (gone ? { dir: null, why: 'the folder went away' } : { dir: d }), freeBytes: async () => 1e12, floorBytes: 0, pieceMax: 1024 });
    const a = await s.start(WHO, { destDir: '/d', name: 'e.bin', size: 10, mtime: 34 }); await s.piece(WHO, a.id, 0, 10, body(bytesOf(10)));
    const f = await s.finishBegin(WHO, a.id); gone = true;
    const ended = await tryIt(f.end(true, { success: true, files: [] }));   // the forget meets a folder that went away
    gone = false;
    const again = await tryIt(s.piece(WHO, a.id, 0, 1, body(bytesOf(1))));
    return { ended, again };
  };
  const e34 = await endScene(UR), e34r = await endScene(urCopy([["      } finally { release(isPlaced, answer); }   // r8391 (1)", "      release(isPlaced, answer); } finally { }   // r8391 (1)"]], 'the release after the await — the round\'s read'));
  ok(e34.ended.err && !(e34.again.err && e34.again.err.code === 'upload_resume_busy') && e34r.again.err && e34r.again.err.code === 'upload_resume_busy',
    `㉞ an end whose forget threw (${e34.ended.err && e34.ended.err.code}): the upload is free again (a later piece: ${e34.again.err ? e34.again.err.code : 'taken'}) — RED (the release after the await): «${e34r.again.err && e34r.again.err.code}» until the hub restarts`);

  console.log('㉟ (2) the placing mark is set with the busy mark');
  const raceScene = async (M) => {
    const S = store(M), a = await S.s.start(WHO, { destDir: '/d', name: 'r.bin', size: 10, mtime: 35 }); await S.s.piece(WHO, a.id, 0, 10, body(bytesOf(10)));
    const fb = S.s.finishBegin(WHO, a.id), cn = S.s.cancel(WHO, a.id);   // the Cancel in the same moment as the finish
    const f = await tryIt(fb); await new Promise((r) => setImmediate(r));
    if (f.ok) await tryIt(f.ok.end(true, { success: true, files: [{ name: 'r.bin', path: '/d/r.bin', size: 10 }] }));
    return await tryIt(cn);
  };
  const c35 = await raceScene(UR), c35r = await raceScene(urCopy([["    let settle = null;\n    placing.set(id, new Promise((r) => { settle = r; }));\n", "    let settle = () => { };\n"]], 'the placing mark after the link'));
  ok(c35.ok && c35.ok.placed === true && c35r.ok && c35r.ok.removed === true,
    `㉟ a Cancel in the moment the finish began: it waited for the placing and was told «${c35.ok && c35.ok.placed ? 'placed' : '?'}» — RED (the placing mark after the link): «removed» while the file landed`);

  console.log('㊱ (3) the wait on «busy» runs out: still being placed, its Retry asks the finish again');
  const busyAlways = () => network({ onCall: async (method, url) => (method === 'POST' && new URL(url, 'http://hub').pathname.endsWith('/finish') ? { ok: false, status: 409, json: async () => ({ error: 'this upload is being placed — ask again in a moment', code: 'upload_resume_busy', params: { placing: true } }) } : null) });
  const r36 = await sendOf(PG, fileOfBytes('w36.bin', bytesOf(PG.PIECE + 20, 36)), busyAlways());
  const id36 = r36.e && r36.e.params && r36.e.params.id;
  const net36 = network(), retry36 = id36 ? await sendOf(PG, fileOfBytes('w36.bin', bytesOf(PG.PIECE + 20, 36)), net36, { finishId: id36 }) : null;
  const OLD_WORDS = await bundle(anchored(src('src/lib/upload-resume.js'), "    if (++placeTries > TRIES) throw Object.assign(new Error('still being written: its result has not come back — Retry asks for it'), { code: 'upload_resume_placing', params: { id, name, size }, answered: false });", "    if (++placeTries > TRIES) throw Object.assign(new Error('paused: no connection — Retry goes on'), { code: 'upload_resume_paused', params: { held: size, size }, answered: false });", 'the cure\'s first words'));   // stale-pins: kept — the RED restores the first cure's form
  const r36r = await sendOf(OLD_WORDS, fileOfBytes('w36r.bin', bytesOf(PG.PIECE + 20, 36)), busyAlways());
  ok(r36.e && r36.e.code === 'upload_resume_placing' && !!id36 && r36.waits.length === PG.TRIES && retry36 && retry36.d && retry36.d.success === true && J(net36.calls) === J(['POST /finish']) && net36.sent === 0 && fs.existsSync(path.join(DEST, 'w36.bin')) && r36r.e && r36r.e.code === 'upload_resume_paused',
    `㊱ «busy» past ${r36.waits.length} waits: said as still being placed (${r36.e && r36.e.code}, its id kept); its Retry asked the finish only (${J(retry36 && retry36.net.calls)}, ${net36.sent} bytes sent) and the file stands — RED (the cure's first words): «${r36r.e && r36r.e.code}» — paused, «upload it again», every byte again`);

  console.log('㊲ (4) a storage that does not answer at the start\'s check is said as that');
  const deafPool = { call: async (op, x) => { if (op === 'exists') throw Object.assign(new Error('the storage did not answer in 5 s'), { code: 'ETIMEDOUT' }); return W.runOp(op, x).result; } };
  const dreq = (fn, b) => kcallOf({ safeFs: deafPool, getRemoteFs: () => null })(fn, { b });
  const kcallOf = (locals) => async (fn, o) => { const res = answer(); try { await fn(Object.assign(reqOf(o), { app: { locals } }), res); } catch (e) { res.threw = e.message; } return res; };
  const s37 = await dreq(H.start, { destDir: path.join(ROOT, 'deaf37'), name: 'z.bin', size: 9 * 1024 * 1024, mtime: 37 });
  const RT_DEAF = require(MC.write('src/routes/files.js', anchored(FILES_TEXT, "let stands = false; try { const r = await sfs(req).call('exists', { path: at }); stands = !!(r && r.exists); } catch (e) { throw said(e, at); }", "const stands = await sfs(req).call('exists', { path: at }).then((r) => !!(r && r.exists), () => false);", 'the cure\'s first read: silence as «not there»'), 'deaf'));   // stale-pins: kept — the RED restores the first cure's form
  const s37r = await dreq(handleIn(RT_DEAF, '/api/upload/resume/start', 'post'), { destDir: path.join(ROOT, 'deaf37'), name: 'z2.bin', size: 9 * 1024 * 1024, mtime: 37 });
  ok(s37.code === 503 && s37.body && s37.body.code === 'upload_dest_unread' && s37.body.params.why === 'ETIMEDOUT' && !/did not answer in 5 s/.test(String(s37.body.error)) && s37r.body && s37r.body.code === 'upload_dest_unwritable',
    `㊲ the storage silent at the start's look: said by its code (${s37.code} ${s37.body && s37.body.code}, why ${s37.body && s37.body.params && s37.body.params.why}) — the page words it, no errno line reaches a toast (主开发 r8402 (2)) — RED (silence read as «not there»): «${s37r.body && s37r.body.code}»`);

  console.log('㊳ (5) a finish after the upload was placed is told «there»');
  const S38 = store(), a38 = await S38.s.start(WHO, { destDir: '/d', name: 'p.bin', size: 10, mtime: 38 }); await S38.s.piece(WHO, a38.id, 0, 10, body(bytesOf(10)));
  const f38 = await S38.s.finishBegin(WHO, a38.id); await f38.end(true, { success: true, files: [{ name: 'p.bin', path: '/d/p.bin', size: 10 }] });
  const late38 = await tryIt(S38.s.finishBegin(WHO, a38.id));
  const NO_PLACED = urCopy([["    if (was && was.who === who && now() - was.at <= PLACED_MS && !(index && index.has(id))) throw refusal(409, 'upload_resume_placed',", "    if (false) throw refusal(409, 'upload_resume_placed',"]], 'the finish blind to a placing a moment ago');
  const S38r = store(NO_PLACED), a38r = await S38r.s.start(WHO, { destDir: '/d', name: 'p.bin', size: 10, mtime: 38 }); await S38r.s.piece(WHO, a38r.id, 0, 10, body(bytesOf(10)));
  const f38r = await S38r.s.finishBegin(WHO, a38r.id); await f38r.end(true, { success: true, files: [] });
  const late38r = await tryIt(S38r.s.finishBegin(WHO, a38r.id));
  const placedNet = () => network({ onCall: async (method, url) => (method === 'POST' && new URL(url, 'http://hub').pathname.endsWith('/finish') ? { ok: false, status: 409, json: async () => ({ error: 'this upload was placed a moment ago', code: 'upload_resume_placed', params: { files: [{ name: 'q.bin', path: '/srv/x/q.bin', size: 1 }] } }) } : null) });
  const p38 = await sendOf(PG, fileOfBytes('q.bin', bytesOf(PG.PIECE + 30, 38)), placedNet());
  ok(late38.err && late38.err.code === 'upload_resume_placed' && late38.err.params.files[0].path === '/d/p.bin' && late38r.err && late38r.err.code === 'upload_resume_unknown' && p38.e && p38.e.there === true && p38.e.code === 'upload_resume_placed',
    `㊳ a second page's finish after the first placed the file: «${late38.err && late38.err.code}» with where it stands; the page says «there» — RED (blind to it): «${late38r.err && late38r.err.code}» — «not held here, start it again»`);

  console.log('㊴ (6) the start\'s carry bound IS the link sender\'s own for the same path');
  const AC = require(path.join(REPO, 'src/agentd/answer-caps.js')), { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
  const P39 = '/home/userL/in/clip.mp4', BY39 = 'human:local', most39 = UR.linkCarryMost(P39, BY39, AC.LINE_MAX);
  const sender = { _machineName: () => 'm3', _request: async () => 'SENT' };
  const fits39 = await tryIt(DeviceManager.prototype.fsWrite.call(sender, P39, Buffer.alloc(most39), { by: BY39, save: true }));
  const over39 = await tryIt(DeviceManager.prototype.fsWrite.call(sender, P39, Buffer.alloc(most39 + 1), { by: BY39, save: true }));
  ok(most39 > 40 * 1024 * 1024 && fits39.ok === 'SENT' && over39.err && over39.err.code === 'control-line-too-large' && FILES_TEXT.includes('UR.linkCarryMost(`${rec.destDir}/${rec.name}`, resumeWho(req), AC.LINE_MAX, RESUME_PATH_SLACK)'),
    `㊴ for one path the start's arithmetic gives ${most39} bytes: the link's own send point takes exactly that (${fits39.ok || fits39.err && fits39.err.code}) and refuses one byte more (${over39.err && over39.err.code}); the start reads it through the one helper — an edit of either alone reds here`);

  console.log('㊵ (7) a machine whose file road is the device link without being dialed takes the link\'s bound');
  const winRoad = { ...machine, hosts: { get: () => ({ transport: 'ssh' }) }, _win: async () => ({ fsWrite: async () => ({}) }) };
  const w40 = await call(H.start, { query: { host: 'w1' }, b: { destDir: 'C:/Users/userW/in', name: 'video.mp4', size: 120 * 1024 * 1024, mtime: 40 }, remote: winRoad });
  const RT_DIALONLY = require(MC.write('src/routes/files.js', anchored(FILES_TEXT, "    if (!viaLink && typeof R.fs._win === 'function') {", "    if (false) {", 'the dialed machine alone'), 'dialonly'));
  const w40r = await call(handleIn(RT_DIALONLY, '/api/upload/resume/start', 'post'), { query: { host: 'w1' }, b: { destDir: 'C:/Users/userW/in', name: 'video-r.mp4', size: 120 * 1024 * 1024, mtime: 40 }, remote: winRoad });
  if (w40r.body && w40r.body.id) await call(handleIn(RT_DIALONLY, '/api/upload/resume', 'delete'), { query: { id: w40r.body.id } });
  ok(w40.code === 400 && w40.body.code === 'control-line-too-large' && w40r.code === 200,
    `㊵ a Windows machine (its device link its only file road, not dialed): 120 MiB refused at the start (${w40.body && w40.body.code}) — RED (the dialed machine alone): taken (${w40r.code}) under the 512 MiB rule, refused only at the finish`);

  console.log('㊵b (r8402 (3)) the look at a Windows device road is bounded: a machine that does not reply never holds the start');
  const mute = { ...machine, hosts: { get: () => ({ transport: 'ssh' }) }, _win: () => new Promise(() => { }) };
  const t41 = Date.now();
  const m41 = await kcallOf({ safeFs: pool, getRemoteFs: () => mute, resumeWinLookMs: 60 })(H.start, { query: { host: 'w2' }, b: { destDir: 'C:/Users/userW/in', name: 'video-m.mp4', size: 120 * 1024 * 1024, mtime: 41 } });
  const took41 = Date.now() - t41;
  if (m41.body && m41.body.id) await call(H.cancel, { query: { id: m41.body.id } });
  ok(m41.code === 200 && FILES_TEXT.includes('const RESUME_PATH_SLACK = 1024, RESUME_WIN_LOOK_MS = 3000;'),
    `㊵b a machine whose device never answers the look: the start answered in ${took41} ms (its bound here 60 ms; the hub's own 3 s), taken under the 512 MiB rule — the finish refuses as today if the link cannot carry it (no RED: without the bound this leg would hang the suite)`);

  console.log('㊶ (r8424 (1)) the bound\'s press over the REAL routes: the removal takes and the start goes on');
  for (const n of fs.readdirSync(resumeDir()).filter((x) => /^[0-9a-f]{32}\.json$/.test(x))) await call(H.cancel, { query: { id: n.slice(0, 32) } });   // the earlier legs' unfinished uploads go first: they count toward this sign-in's bound
  const heldUp = async (n, tag) => { const ids = []; for (let i = 0; i < n; i++) { const r = await call(H.start, { b: { destDir: DEST, name: `held-${tag}-${i}.bin`, size: 1024, mtime: 4100 + i } }); if (r.body && r.body.id) ids.push(r.body.id); } const t0 = (Date.now() - 10 * 60 * 1000) / 1000; ids.forEach((id, i) => fs.utimesSync(path.join(resumeDir(), `${id}.part`), t0 + i, t0 + i)); return ids; };   // idle ten minutes, the first the longest
  const pressRun = async (M, tag) => { const ids = await heldUp(UR.BOUND.count, tag), asked = []; const r = await sendOf(M, fileOfBytes(`b41-${tag}.bin`, bytesOf(PG.PIECE + 40, 41)), network(), { ask: { bound: async (p) => { asked.push(p.oldest && p.oldest.name); return asked.length === 1; } } }); for (const id of ids) await call(H.cancel, { query: { id } }); return { r, asked }; };
  const g41 = await pressRun(PG, 'live');
  const NO_REMOVE = await bundle(anchored(src('src/lib/upload-resume.js'), "        try { await deps.call('DELETE', `/api/upload/resume?id=${encodeURIComponent(d.params.oldest.id)}`, { signal }); } catch (e) { if (!noAnswer(e)) throw e; }\n", '', 'the press without its removal'));
  const g41r = await pressRun(NO_REMOVE, 'red');
  ok(g41.r.d && g41.r.d.success === true && J(g41.asked) === J(['held-live-0.bin']) && g41r.r.e && g41r.r.e.code === 'upload_resume_bound' && g41r.asked.length === 2,
    `㊶ twenty real unfinished uploads, the real routes: the start refused, the person asked once («${g41.asked[0]}»), the press removed it and the file went up whole — RED (the press without its removal): asked again (${g41r.asked.length}), the upload refused`);

  console.log('㊷ (r8424 (4)) the one offered has received nothing for longest — never one that received a piece within a minute');
  const idleRun = async (M) => {
    const G = store(M, { bound: { count: 2, bytes: 1e9 } }), T = Date.now();
    const a = await G.s.start(WHO, { destDir: '/d', name: 'a.bin', size: 1000, mtime: 1 }); const b = await G.s.start(WHO, { destDir: '/d', name: 'b.bin', size: 1000, mtime: 2 });
    fs.utimesSync(partOf(G.d, a.id), (T - 10000) / 1000, (T - 10000) / 1000); fs.utimesSync(partOf(G.d, b.id), (T - 120000) / 1000, (T - 120000) / 1000);   // a (made first) got a piece ten seconds ago; b idle two minutes
    const z = await tryIt(G.s.start(WHO, { destDir: '/d', name: 'z.bin', size: 1000, mtime: 3 }));
    fs.utimesSync(partOf(G.d, b.id), (T - 5000) / 1000, (T - 5000) / 1000);   // now both are moving
    const z2 = await tryIt(G.s.start(WHO, { destDir: '/d', name: 'z.bin', size: 1000, mtime: 3 }));
    return { o: z.err && z.err.params.oldest, o2: z2.err && z2.err.params.oldest, refused2: !!(z2.err && z2.err.code === 'upload_resume_bound') };
  };
  const i42 = await idleRun(UR), i42r = await idleRun(urCopy([['if (at != null && now() - at >= idleMinMs) idle.push({ id: e.id, name: e.rec.name, at }); }', 'if (at != null) idle.push({ id: e.id, name: e.rec.name, at: e.rec.madeAt }); }']], 'the oldest by its start — the release'));
  ok(i42.o && i42.o.name === 'b.bin' && Math.abs(i42.o.idleMs - 120000) < 1000 && i42.refused2 && i42.o2 === null && i42r.o && i42r.o.name === 'a.bin',
    `㊷ «${i42.o && i42.o.name}» offered (nothing received for ${i42.o && Math.round(i42.o.idleMs / 1000)} s), never «a.bin», which got a piece ten seconds ago; both moving: refused with none offered — RED (the oldest by its start, the release): «${i42r.o && i42r.o.name}», an upload running right now`);

  console.log('㊸ (主开发 r8788) a piece in flight is a transfer in flight to the pod update\'s quiet rule');
  // the quiet rule's own reader (router.transfersRunning, read by src/server/pod-update-quiet-facts.js) while a piece's body waits at
  // its gate, through the route's WHOLE stack (the counter first); an answer that ends emits «finish», as a response does
  const stackOf = (RTx, p, m) => RTx.stack.find((l) => l.route && l.route.path === p && l.route.methods[m]).route.stack.map((l) => l.handle);
  const wireRes = () => Object.assign(new EventEmitter(), answer(), { json(o) { this.body = o; this.headersSent = true; this.emit('finish'); return this; } });
  const through = (hs, req, res) => new Promise((done) => { res.once('finish', done); let i = 0; const next = () => { const h = hs[i++]; if (!h) return; try { const r = h(req, res, next); if (r && r.catch) r.catch((e) => { res.threw = e.message; done(); }); } catch (e) { res.threw = e.message; done(); } }; next(); });
  const firstOf = (RTx) => ['/api/upload/resume/start post', '/api/upload/resume/piece put', '/api/upload/resume/status get', '/api/upload/resume/finish post', '/api/upload/resume delete'].map((k) => { const [p, m] = k.split(' '), s = stackOf(RTx, p, m); return s.length > 1 ? s[0].name : ''; });
  const flight = async (RTx, tag) => {
    const st = await call(handleIn(RTx, '/api/upload/resume/start', 'post'), { b: { destDir: DEST, name: `q43-${tag}.bin`, size: 2048, mtime: 43 } }), id = st.body && st.body.id;
    let open; const gate = new Promise((r) => { open = r; }), buf = bytesOf(2048, 43), res = wireRes(), before = RTx.transfersRunning();
    const ended = through(stackOf(RTx, '/api/upload/resume/piece', 'put'), reqOf({ query: { id, offset: '0' }, headers: { 'content-length': String(buf.length) }, stream: body(buf, { gate }) }), res);
    const landed = () => { try { return fs.statSync(partOf(resumeDir(), id)).size; } catch { return 0; } };
    for (let i = 0; i < 5000 && landed() < 256 && !res.headersSent; i++) await new Promise((r) => setImmediate(r));   // the fact: the piece's first chunk is in, the rest waits at its gate
    const at = landed(), during = RTx.transfersRunning();
    open(); await ended;
    const after = RTx.transfersRunning();
    if (id) await call(handleIn(RTx, '/api/upload/resume', 'delete'), { query: { id } });
    return { id: !!id, at, before, during, after, code: res.code, held: res.body && res.body.held, first: firstOf(RTx) };
  };
  const q43 = await flight(RT, 'live');
  const RT_NOQUIET = require(MC.write('src/routes/files.js', anchored(FILES_TEXT, "router.put('/api/upload/resume/piece', countWire, async (req, res) => {", "router.put('/api/upload/resume/piece', async (req, res) => {", 'the piece without the counter'), 'noquiet'));   // stale-pins: kept — the RED's replacement, the piece's route as it stood before r8788
  const q43r = await flight(RT_NOQUIET, 'red');
  ok(q43.id && q43.at >= 256 && q43.before === false && q43.during === true && q43.after === false && q43.code === 200 && q43.held === 2048
    && J(q43.first) === J(['', 'countWire', '', 'countWire', '']) && q43r.id && q43r.at >= 256 && q43r.during === false && q43r.held === 2048,
    `㊸ a piece with ${q43.at} of its 2048 bytes in, the rest on its way: the quiet rule's own reader says a transfer in flight (${q43.during}; before ${q43.before}, once answered ${q43.after}); the counter first on the piece and the finish, never on the start, the status or the removal (${J(q43.first)}) — RED (the piece's route without the counter): ${q43r.at} bytes in, the reader says ${q43r.during}`);

  console.log('⑭ nothing synchronous');
  const URS = src(UR_REL).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  const syncs = URS.match(/\b\w+Sync\s*\(/g) || [];
  ok(syncs.length === 0, `⑭ the store's code holds no Sync call (${syncs.length}): every file call awaited, the index built by an awaited read`);
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e}`);
} finally {
  delete globalThis.localStorage;
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
}
report();
