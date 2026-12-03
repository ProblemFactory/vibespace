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
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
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
// a body sent in 256-byte chunks; `cutAt`: the connection ends after that many bytes; `gate`: the rest waits for it
const body = (buf, { cutAt = null, gate = null } = {}) => {
  const chunks = []; for (let i = 0; i < buf.length; i += 256) chunks.push(buf.subarray(i, i + 256));
  let sent = 0, waited = !gate;
  return new Readable({ read() {
    if (cutAt != null && sent >= cutAt) { this.destroy(Object.assign(new Error('aborted'), { code: 'ECONNRESET' })); return; }
    if (!waited && sent > 0) { waited = true; gate.then(() => this.read(0)); return; }
    const c = chunks.shift(); if (!c) { this.push(null); return; }
    const part = cutAt != null && sent + c.length > cutAt ? c.subarray(0, cutAt - sent) : c; sent += part.length; this.push(part);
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
    const G = store(M, { bound: { count: 2, bytes: 5000 }, now: () => clock });
    clock = 1000; const x = await G.s.start(WHO, { destDir: '/d', name: 'x.bin', size: 1000, mtime: 1 });
    clock = 2000; await G.s.start(WHO, { destDir: '/d', name: 'y.bin', size: 1000, mtime: 1 });
    clock = 61000; const z = await tryIt(G.s.start(WHO, { destDir: '/d', name: 'z.bin', size: 1000, mtime: 1 }));
    const press = z.err ? await tryIt(G.s.cancel(WHO, z.err.params.oldest.id)) : null;
    const z2 = await tryIt(G.s.start(WHO, { destDir: '/d', name: 'z.bin', size: 1000, mtime: 1 }));
    const H = store(M, { bound: { count: 20, bytes: 5000 } }); await H.s.start(WHO, { destDir: '/d', name: 'p.bin', size: 3000, mtime: 1 });
    const big = await tryIt(H.s.start(WHO, { destDir: '/d', name: 'q.bin', size: 2500, mtime: 1 }));
    return { x, z, press, z2, big };
  };
  const NO_BOUND = urCopy([['    if (count + 1 > bound.count || bytes + want.size > bound.bytes) {', '    if (false) {']], 'the bound cut');
  const b7 = await boundRun(UR), b7r = await boundRun(NO_BOUND);
  const o7 = b7.z.err && b7.z.err.params.oldest;
  ok(b7.z.err && b7.z.err.code === 'upload_resume_bound' && b7.z.err.status === 409 && o7 && o7.id === b7.x.id && o7.name === 'x.bin' && o7.ageMs === 60000 && b7.press && b7.press.ok && b7.z2.ok && b7.big.err && b7.big.err.code === 'upload_resume_bound' && !!b7r.z.ok,
    `⑦ a third unfinished upload past a bound of two: refused by name with the oldest («${o7 && o7.name}», ${o7 && o7.ageMs} ms old); its press removes it and the start goes on; 3000 + 2500 bytes past 5000 refused too — RED (the bound cut): taken`);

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
  const routePiece = (id, offset, buf, extra = {}) => call(H.piece, { query: { id, offset: String(offset), ...(extra.query || {}) }, headers: { 'content-length': String(buf.length), ...(extra.headers || {}) }, stream: body(buf) });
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
  const FORGETS = urCopy([['if (placed) await forget(id);', 'await forget(id);']], 'an end that forgets on a refusal');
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
  const body2 = (bytes, cut) => body(bytes, cut != null ? { cutAt: cut } : {});
  const fileOfBytes = (name, bytes, mtime = 7) => ({ name, size: bytes.length, lastModified: mtime, slice: (a, z) => ({ bytes: bytes.subarray(a, z) }) });
  const instant = (log) => async (n) => { log.push(n); };
  const states = (log) => (s) => log.push(`${s.kind}${s.reload ? '+reload' : ''}@${s.held}`);
  const sendOf = (M, file, net, o = {}) => { const st = [], waits = [], bytes = []; return M.sendResumable(file, { destDir: DEST, name: file.name, onState: states(st), onBytes: (s, how) => bytes.push([s, how || '']), ...o }, { call: net.call, wait: instant(waits) }).then((d) => ({ d, st, waits, bytes, net }), (e) => ({ e: { code: e.code, name: e.name, params: e.params, there: e.there }, st, waits, bytes, net })); };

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
  const r20 = await sendOf(PG, fileOfBytes('c20.bin', bytesOf(PG.PIECE + 10, 20)), net20, { signal: ctl20.signal });
  await new Promise((r) => setTimeout(r, 0));
  const leftover20 = fs.readdirSync(resumeDir()).filter((n) => /\.(json|part)$/.test(n)).length;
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
