#!/usr/bin/env node
// test-codex-unpack-doors — B-574d (lane bl-accounts, 主开发 r15547 / r15562): A COMPRESSED CODEX CONVERSATION's PLAIN COPY, by its one maker
// and its one door (src/zst-plain.js), over small made-up conversations under a home of this suite's own. No agent program is started,
// no machine is asked: a paired machine is a stand-in that answers as its agent does. The full-size legs (the loop's hold, a record past
// the bound) are test-codex-unpack-full.
// (§1) THE FRAMES: a record of several frames is whole wherever a piece of the file ends — also when its last frame ends exactly at a
//      piece's end. How many frames ONE stream of node's takes is the node's (24.12 one, 24.22 all): PRINTED, never asserted.
// (§2) A CUT LAST FRAME gives the text it covers, a BROKEN frame what stood before the break. RED (the stream fed on before its text was
//      handed over): text that was unpacked already is lost.
// (§3) THE MAKER: too large is refused with nothing left behind, and asked again it unpacks nothing. A record rewritten meanwhile, or
//      grown shorter, is not kept; one that takes too long ends by name. The oldest copies go past the bytes and past the count, the one
//      just made never; an older state's copy and an unfinished old one go; an EMPTY copy is none. REDS: each rule cut.
// (§4) THE DOOR: two asks are one unpacking; a copy that is gone is asked for again; the record that changed is asked once more; a worker
//      that dies gives every waiter a named refusal and the next ask unpacks; the copies of an ask in hand are spared; an ask that does
//      not wait names the record; no worker, no unpacking on the hub's thread. REDS beside them.
// (§5) THE CONVERSATION's READER (r15844): one file refused for good beside others is a part missing, said in its place,
//      and the history still pages: a parent, two of them, its own record beside a parent (r16138); all refused, or a cause that passes: not loaded, by name. Another
//      conversation is read while a record is unpacked. REDS beside them.
// (§6) A PAIRED MACHINE: its agent unpacks in place; one that cannot (by name, or an older agent's EMPTY page) is not believed, the hub
//      reads its own copy; «cannot» is remembered of a compressed record alone, a small plain one passes. No copy: its Node's version and
//      its name are said, or that it could not be read, with a next try. The history ask and the read-only view, over the hub's socket.
// (§7) THE PAGE: the sentence, no time in it, no press, no re-ask. RED: the re-ask that goes on.
// Run: node scripts/test-codex-unpack-doors.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker, gateOf, verdictOf } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const keep = setInterval(() => { }, 1000);   // the loop held for the whole suite: a reader's restarting worker holds none (src/safe-fs.js), and an ask that waits for it would end the process unsaid

const TMP = scratchDir('vs-codex-unpack-doors');
const HOME = path.join(TMP, 'home'), DAY = path.join(HOME, '.codex', 'sessions', '2026', '12', '22');
fs.mkdirSync(DAY, { recursive: true });
fs.mkdirSync(path.join(TMP, 't'), { mode: 0o700 });
process.env.HOME = HOME; process.env.CODEX_HOME = path.join(HOME, '.codex'); process.env.TMPDIR = path.join(TMP, 't');
const ZP = require(path.join(REPO, 'src/zst-plain.js'));
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const ST = require(path.join(REPO, 'src/codex-session-store.js'));
const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
const M = mutantCopies('unpack-doors', REPO);
const ZP_REL = 'src/zst-plain.js', ZP_SRC = read(ZP_REL);

const pack = (text, level = 3) => zlib.zstdCompressSync(Buffer.from(text), { params: { [zlib.constants.ZSTD_c_compressionLevel]: level } });
const line = (o) => JSON.stringify(o) + '\n';
let seed = 11;
const next = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };
const talk = (n) => { const out = []; for (let i = 0; i < n; i++) out.push(next().toString(36)); return out.join(' '); };
const meta = (tid) => line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id: tid, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3' } });
const said = (text, role = 'user') => line({ timestamp: '2026-12-22T00:01:00.000Z', type: 'response_item', payload: { type: 'message', role, content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }] } });
let _n = 0;
const tidOf = () => `0fa22000-0000-4000-8000-${String(++_n).padStart(12, '0')}`;
const fileOf = (bytes, tid = tidOf()) => { const fp = path.join(DAY, `rollout-2026-12-22T00-00-00-${tid}.jsonl.zst`); fs.writeFileSync(fp, bytes); return fp; };
const dirNow = () => { try { return fs.readdirSync(ZP.zstCacheDir()).sort(); } catch { return []; } };
const empty = () => { for (const f of dirNow()) fs.rmSync(path.join(ZP.zstCacheDir(), f), { force: true }); };
/** how many records are in hand now: what the door hands every unpacking (their copies are not tidied away) */
const inHand = async (Z) => { let n = null; await Z.plainReady('/made-up/none', async (f, known, keep) => { n = keep.length; return { plain: f }; }); return n; };
const caught = async (fn) => { try { return { r: await fn() }; } catch (e) { return { e }; } };
const LIM = { max: 64 * 1048576, count: 24, bytes: 1048576 * 1024, ms: 30000, inPiece: 65536, outPiece: 262144 };
/** the walk over `bytes` with pieces of `inPiece` → its text and how it ended (`slow`: ms each piece of text is held by its taker) */
async function walk(Z, bytes, { inPiece = 65536, outPiece = 262144, slow = 0 } = {}) {
  const fp = path.join(TMP, 'walk.zst'); fs.writeFileSync(fp, bytes);
  const fh = await fs.promises.open(fp, 'r'), out = [];
  try { const w = await Z.eachPlainPiece(fh, bytes.length, async (p) => { if (slow) await sleep(slow); out.push(Buffer.from(p)); }, { ...LIM, inPiece, outPiece }); return { ...w, text: Buffer.concat(out).toString() }; } finally { await fh.close(); }
}

console.log('\n— §1 a record of several frames is whole wherever a piece ends');
{
  const t1 = meta('a') + said('the first question'), t2 = said('the answer to it', 'assistant'), t3 = said('and the last word');
  const f1 = pack(t1), f2 = pack(t2), f3 = pack(t3), all = Buffer.concat([f1, f2, f3]), whole = t1 + t2 + t3;
  const wrong = [];
  // …and with a small room for the text too: a stream that has no room left at a frame's end goes on into the next frame by itself
  for (const outPiece of [4096, 64]) for (let piece = 1; piece <= all.length + 1; piece++) { const r = await walk(ZP, all, { inPiece: piece, outPiece }); if (r.text !== whole || r.broken) wrong.push({ outPiece, piece, got: r.text.length, broken: r.broken }); }
  ok(wrong.length === 0, `three frames, every size of a piece from 1 byte to the whole file, two rooms for the text (${2 * (all.length + 1)} walks): always the whole text`, wrong.slice(0, 4));
  const ends = [['one frame, the piece its size', f1, f1.length, t1], ['two frames, the piece the first one\'s size', Buffer.concat([f1, f2]), f1.length, t1 + t2], ['three frames, the file one piece', all, all.length, whole], ['the last frame alone in the last piece', Buffer.concat([f1, f2]), f1.length + f2.length, t1 + t2]];
  const exact = [];
  for (const [name, bytes, piece, want] of ends) exact.push([name, (await walk(ZP, bytes, { inPiece: piece })).text === want]);
  ok(exact.every(([, good]) => good), 'a last frame that ends exactly at a piece\'s end is whole, and nothing is waited for behind it', exact);
  // node's own pipeline over the same file: on a node whose stream ends where a frame ends inside a piece, the rest is gone without a word
  const piped = (bytes, piece) => new Promise((res) => {
    const fp = path.join(TMP, 'pipe.zst'), out = [], z = zlib.createZstdDecompress(), done = () => res(Buffer.concat(out).toString());
    fs.writeFileSync(fp, bytes); z.on('data', (d) => out.push(d)).on('end', done).on('error', done);
    fs.createReadStream(fp, { highWaterMark: piece }).pipe(z);
  });
  const p64 = await piped(all, 65536), pEnd = await piped(Buffer.concat([f1, f2]), f1.length);
  console.log(`  · node ${process.version}, its own pipeline: the file in one piece gives ${p64.length} of ${whole.length} characters (${p64 === whole ? 'every frame' : 'the FIRST frame alone, and nothing is said'}), a piece that ends with the first of two frames gives ${pEnd.length} of ${(t1 + t2).length} — the runtime's fact, printed, never asserted`);
  // a frame that is no text (skippable) between two others; bytes that are no frame at the end
  const skip = Buffer.concat([Buffer.from([0x50, 0x2a, 0x4d, 0x18, 5, 0, 0, 0]), Buffer.from('aside')]);
  const r = await walk(ZP, Buffer.concat([f1, skip, f2, Buffer.from('not a frame')]));
  ok(r.text === t1 + t2 && r.broken === null, 'a skippable frame is stepped over, bytes that are no frame end the walk', { got: r.text.length, broken: r.broken });
}

console.log('\n— §2 a cut last frame, a broken frame');
{
  const t1 = meta('b') + said('kept whole'); const rows = []; for (let n = 0; n < 300000; n += rows.at(-1).length) rows.push(said(talk(60), 'assistant'));
  // the second frame as a program writes one that adds a record at a time: flushed after each, so its text comes in small steps
  const packed = async (list) => { const z = zlib.createZstdCompress(), out = []; z.on('data', (d) => out.push(d)); for (const x of list) { z.write(x); await new Promise((r) => z.flush(r)); } z.end(); await new Promise((r) => z.once('end', r)); return Buffer.concat(out); };
  const t2 = rows.join(''), f1 = pack(t1), f2 = await packed(rows), whole = t1 + t2;
  const cut = Buffer.concat([f1, f2.subarray(0, Math.floor(f2.length * 0.6))]);
  const c = await walk(ZP, cut);
  ok(whole.startsWith(c.text) && c.text.length > t1.length + 100000 && c.text.length < whole.length && c.broken === null, `a last frame that is cut gives the text it covers (${c.text.length} of ${whole.length} characters), as the reader before it did`, { broken: c.broken });
  // broken: from a place in it on, nothing but 0xff (a block's head no unpacker takes). What the pieces before that place hold is known
  // from the file's own whole pieces, cut there. Three places, so where the reader stood when the break came is not luck
  const PIECE = 1024, badAt = (share) => { const at = f1.length + Math.floor(f2.length * share), b = Buffer.concat([f1, f2]); b.fill(0xff, at); return { at, b }; };
  const FEED = "      while (z.readableLength > 0 && !z.destroyed) await Promise.race([new Promise((res) => { taken = res; }), closed]);   // what it gave is handed on before it is fed again: a break in the next piece drops what still waits in the stream\n";
  const Zred = M.load(ZP_REL, anchored(ZP_SRC, FEED, '', 'fed on before its text was handed over'), 'fed-on');
  const got = [];
  for (const share of [0.4, 0.55, 0.7]) {
    const { at, b } = badAt(share), before = await walk(ZP, b.subarray(0, Math.floor(at / PIECE) * PIECE), { inPiece: PIECE });
    const g = await walk(ZP, b, { inPiece: PIECE }), red = await walk(Zred, b, { inPiece: PIECE, slow: 5 });
    got.push({ share, known: before.text.length, green: g.text.length, red: red.text.length, broken: g.broken, prefix: whole.startsWith(before.text) && whole.startsWith(g.text) && whole.startsWith(red.text) });
  }
  ok(got.every((x) => x.prefix && x.known > 80000 && x.green >= x.known && !!x.broken), 'a broken frame gives what stood before the break and says that it is broken (three places of a break)', got);
  ok(got.some((x) => x.red < x.known) && got.every((x) => x.red <= x.green), `RED (fed on at once): text that was unpacked already is lost at the break (${got.map((x) => x.known - x.red).join(', ')} characters)`, got);
  const bad = badAt(0.7).b;
  // …through the maker: the broken one is kept with what it holds; one with no text at all is refused by name and leaves nothing
  empty();
  const warn = console.warn, words = []; console.warn = (...a) => words.push(a.join(' '));
  let kept, none;
  try { kept = await ZP.landPlain(fileOf(bad)); none = await caught(() => ZP.landPlain(fileOf(Buffer.concat([f1.subarray(0, 6), Buffer.alloc(40, 0xff)])))); } finally { console.warn = warn; }
  ok(whole.startsWith(fs.readFileSync(kept.plain, 'utf8')) && fs.statSync(kept.plain).size > 100000 && words.filter((w) => /^\[zst\] a compressed record is broken \(/.test(w)).length === 1 && !!none.e && none.e.code === 'EZSTBAD' && dirNow().length === 1, 'the maker keeps a broken record\'s text and says so once in the journal; a record with no text is refused by name (EZSTBAD), nothing of it left in the folder', { words, none: none.e && none.e.code, dir: dirNow() });
}

console.log('\n— §3 the maker: too large, rewritten meanwhile, the folder\'s bounds');
{
  empty();
  let big = ''; while (big.length < 400000) big += said(talk(60));
  const fp = fileOf(pack(big)), SMALL = { limits: { max: 100000 } };
  /** how many unfinished copies were opened while `fn` ran */
  const parts = async (fn) => { const P = fs.promises, was = P.open; let n = 0; P.open = function (p, f, ...a) { if (f === 'wx') n++; return was.call(this, p, f, ...a); }; try { return { ...(await caught(fn)), n }; } finally { P.open = was; } };
  const a = await parts(() => ZP.landPlain(fp, SMALL)), b = await parts(() => ZP.landPlain(fp, { ...SMALL, known: a.r && a.r.state }));
  ok(!!a.r && a.r.refused === 'EZSTBIG' && !!a.r.state && a.n === 1 && dirNow().length === 0, 'a record past the bound is refused, its unfinished copy gone', { a: a.r, dir: dirNow() });
  ok(!!b.r && b.r.refused === 'EZSTBIG' && b.n === 0, 'asked again in the same state of the file: the same answer, nothing unpacked');
  const Zk = M.load(ZP_REL, anchored(ZP_SRC, "    if (known && known === state) return { refused: 'EZSTBIG', state };\n", '', 'what is known not used'), 'no-known');
  const bR = await parts(() => Zk.landPlain(fp, { ...SMALL, known: a.r && a.r.state }));
  ok(bR.n === 1, 'RED (what is known not used): it is unpacked again to say the same', bR.n);
  fs.appendFileSync(fp, pack(said('one more')));
  const c = await parts(() => ZP.landPlain(fp, { known: a.r && a.r.state }));
  ok(!!c.r && !!c.r.plain && c.n === 1, 'the file added to: another state, so it is looked at again (and here it is under the bound)', c.r || String(c.e));

  // REWRITTEN MEANWHILE, the same size: the copy would hold two records in one
  empty();
  const one = pack(said('the old words')), two = ['new', 'odd', 'red', 'dim', 'wet', 'few'].map((w) => pack(said(`the ${w} words`))).find((b2) => b2.length === one.length);   // the same size, packed
  const rewrites = async (Z) => {
    const f = fileOf(one), P = fs.promises, was = P.open;
    P.open = async function (p, fl, ...x) { const h = await was.call(this, p, fl, ...x); if (fl === 'wx') { fs.writeFileSync(f, two); fs.utimesSync(f, new Date(), new Date(Date.now() + 5000)); } return h; };
    try { return await caught(() => Z.landPlain(f)); } finally { P.open = was; }
  };
  const mv = await rewrites(ZP);
  const Zm = M.load(ZP_REL, anchored(ZP_SRC, "    if (stateOf(now) !== state) throw", '    if (false) throw', 'the second look at the file cut'), 'no-second-look');
  const mvR = await rewrites(Zm);
  ok(!!two && !!mv.e && mv.e.code === 'EZSTMOVED' && !!mvR.r && !!mvR.r.plain, 'a record rewritten while it is unpacked is not kept (EZSTMOVED); RED (no second look): the copy is kept under the old record\'s name', { green: mv.e ? mv.e.code : mv.r, red: mvR.r || String(mvR.e) });

  // THE FOLDER: bytes, count, the one just made never
  const fill = async (Z, limits, n) => {
    empty();
    const made = [];
    for (let i = 0; i < n; i++) { const r = await Z.landPlain(fileOf(pack(said('x'.repeat(4000) + i))), { limits }); made.push(path.basename(r.plain)); fs.utimesSync(r.plain, new Date(), new Date(Date.now() - (n - i) * 60000)); }
    const left = dirNow(); return { made, left: made.map((f) => left.includes(f)) };
  };
  const byBytes = await fill(ZP, { bytes: 9500 }, 4), byCount = await fill(ZP, { count: 2 }, 4), alone = await fill(ZP, { bytes: 10, count: 1 }, 3);
  ok(String(byBytes.left) === 'false,false,true,true', 'past the bytes the oldest copies go first (four of some 4 KB, 9500 bytes allowed: the last two stay)', byBytes.left);
  ok(String(byCount.left) === 'false,false,true,true', 'past the count the oldest go first', byCount.left);
  ok(String(alone.left) === 'false,false,true', 'the one just made stays, whatever the bounds say', alone.left);
  const Zb = M.load(ZP_REL, anchored(ZP_SRC, '    if (count <= L.count && bytes <= L.bytes) break;\n', '    if (count <= L.count) break;\n', 'the bytes not counted'), 'no-bytes');
  const bbR = await fill(Zb, { bytes: 9500 }, 4);
  ok(String(bbR.left) === 'true,true,true,true', 'RED (the bytes not counted, as before): all four stay', bbR.left);

  // THE TIDY's OTHER RULES: an older state's copy of the same record goes; an unfinished copy goes once nobody can still be writing it
  const tidy = async (Z) => {
    empty();
    const f = fileOf(pack(said('first'))), a1 = (await Z.landPlain(f)).plain, dir = ZP.zstCacheDir();
    const old = path.join(dir, `${'a'.repeat(16)}-1-1.jsonl.tmp-1-0-old`), young = path.join(dir, `${'a'.repeat(16)}-1-1.jsonl.tmp-1-0-young`);
    fs.writeFileSync(old, 'x'); fs.utimesSync(old, new Date(), new Date(Date.now() - 24 * 3600000)); fs.writeFileSync(young, 'x');
    fs.appendFileSync(f, pack(said('second')));
    const a2 = (await Z.landPlain(f)).plain;
    return { older: a1 !== a2 && fs.existsSync(a1), made: fs.existsSync(a2), old: fs.existsSync(old), young: fs.existsSync(young) };
  };
  const td = await tidy(ZP);
  const Zt = M.load(ZP_REL, anchored(anchored(ZP_SRC, "    if (f.startsWith(key + '-')) { await drop(f); continue; }\n", '', 'an older state\'s copy kept'), "{ if (now - st.mtimeMs > TMP_OLD_MS) await drop(f); continue; }", '{ continue; }', 'unfinished copies kept'), 'no-tidy'), tdR = await tidy(Zt);
  ok(JSON.stringify(td) === '{"older":false,"made":true,"old":false,"young":true}', 'an older state\'s copy of the same record goes, an unfinished one a day old goes, a fresh one (somebody may be writing it) stays', td);
  ok(tdR.older && tdR.old && tdR.made, 'RED (the two rules cut): both stay', tdR);

  // A STANDING COPY HAS SOMETHING IN IT: an empty file under its name is not the record's text
  const hollow = async (Z) => { empty(); const f = fileOf(pack(said('whole'))), a1 = (await Z.landPlain(f)).plain; fs.writeFileSync(a1, ''); const look = await caught(async () => Z.plainJsonlPath(f)); return { look: look.e ? look.e.code : 'stands', size: fs.statSync((await Z.landPlain(f)).plain).size }; };
  const hw = await hollow(ZP);
  const Zh = M.load(ZP_REL, anchored(ZP_SRC, 'const stands = (st) => st.isFile() && st.size > 0;', 'const stands = (st) => st.isFile();', 'an empty copy stands'), 'hollow'), hwR = await hollow(Zh);
  ok(hw.look === 'EZSTNOTREADY' && hw.size === said('whole').length && hwR.look === 'stands' && hwR.size === 0, 'an empty file under a copy\'s name is no copy: the look asks the door, the copy is made again; RED (a file is enough): an empty conversation', { green: hw, red: hwR });

  // ITS TIME IS OVER, IT GREW SHORTER: by name, nothing left behind
  empty();
  const long = await caught(() => ZP.landPlain(fileOf(pack(said('long'))), { limits: { ms: -1 } })), nLong = dirNow().length;
  const Zs = M.load(ZP_REL, anchored(ZP_SRC, '      if (Date.now() > until) throw slow(fp, L.ms);\n', '', 'its own time not looked at'), 'no-time'), longR = await caught(() => Zs.landPlain(fileOf(pack(said('long'))), { limits: { ms: -1 } }));
  ok(!!long.e && long.e.code === 'EZSTSLOW' && ZP.zstCauseOf(long.e) === 'busy' && nLong === 0 && !!longR.r && !!longR.r.plain, 'an unpacking past its own time ends by name (the page: the reader is busy, asked again), nothing of it left; RED (its time not looked at): it goes on', { long: long.e && long.e.code, left: nLong, red: longR.r || String(longR.e) });
  const shorter = async (Z) => {
    empty();
    const f = fileOf(pack(big)), P = fs.promises, was = P.open;
    P.open = async function (p, fl, ...x) { const h = await was.call(this, p, fl, ...x); if (fl === 'wx') fs.truncateSync(f, Math.floor(fs.statSync(f).size / 2)); return h; };
    try { return await caught(() => Z.landPlain(f)); } finally { P.open = was; }
  };
  const sh = await shorter(ZP), nShort = dirNow().length;
  const Zr = M.load(ZP_REL, anchored(ZP_SRC, "    if (e && e.code === 'ESHORTREAD') throw named('EZSTMOVED',", "    if (false) throw named('EZSTMOVED',", 'a short read not named'), 'short-unnamed'), shR = await shorter(Zr);
  ok(!!sh.e && sh.e.code === 'EZSTMOVED' && nShort === 0 && !!shR.e && shR.e.code === 'ESHORTREAD', 'a record that grew shorter while it was unpacked is «moved» (the door asks once more), nothing of it left; RED: the bare short read', { green: sh.e && sh.e.code, left: nShort, red: shR.e && shR.e.code });
}

console.log('\n— §4 the door: one unpacking for all, a copy gone, a worker that dies');
/** a stand-in pool: its one read op looks for the copies of its file or files and reads them; `unpack` is the maker's, counted */
const poolOf = (Z, { inPlace = false, onRead = null, unpack = null } = {}) => {
  const n = { unpack: 0, read: 0 };
  const pool = { inPlace, n, call: async (op, p) => {
    if (op === 'unpack') { n.unpack++; return unpack ? unpack(p, n) : Z.landPlain(p.fp, { known: p.known || null, keep: p.keep || null }); }
    n.read++;
    const outs = (p.files || [p]).filter((f) => !f.refused).map((f) => Z.plainJsonlPath(f.fp));
    if (onRead) onRead(outs[0], n);
    return outs.map((out) => fs.readFileSync(out, 'utf8')).join('');
  } };
  return Z.withDoor(pool);
};
{
  empty();
  const t = said('asked by two'), two = async (Z) => { empty(); const p = poolOf(Z), f = fileOf(pack(t)); const r = await Promise.all([p.call('read', { fp: f }), p.call('read', { fp: f }), p.unpack(f)]); return { n: p.n.unpack, same: r[0] === t && r[1] === t && !!r[2].plain }; };
  const g = await two(ZP);
  const Zj = M.load(ZP_REL, anchored(ZP_SRC, '  const out = _making.get(fp);\n  if (out) return out;\n', '', 'the asks not joined'), 'no-join'), r = await two(Zj);
  ok(g.n === 1 && g.same && r.n > 1, `three asks of one record at once are one unpacking; RED (the asks not joined): ${r.n}`, g);

  // A COPY THAT IS GONE between the look and the open (its folder was tidied for another record)
  const gone = async (Z) => { empty(); const f = fileOf(pack(t)); await Z.landPlain(f); const p = poolOf(Z, { onRead: (out, n) => { if (n.read === 1) fs.rmSync(out, { force: true }); } }); return { ...(await caught(() => p.call('read', { fp: f }))), n: p.n.unpack }; };
  const gg = await gone(ZP);
  const Zg = M.load(ZP_REL, anchored(ZP_SRC, "  if (e.code !== 'ENOENT') return null;\n", '  return null;\n', 'a copy that is gone not asked for'), 'no-gone'), gr = await gone(Zg);
  ok(gg.r === t && gg.n === 1 && !!gr.e && gr.e.code === 'ENOENT', 'a reader whose copy is gone asks the door again and reads the new one; RED: it fails', { green: gg.n, red: gr.e && gr.e.code });

  // THE RECORD CHANGED under the unpacking: asked once more, the new state read
  const grown = pack(t + said('and more'));
  const movedOnce = async (Z) => {
    empty();
    const f = fileOf(pack(t)), p = poolOf(Z, { unpack: async (q, n) => { if (n.unpack === 1) { fs.writeFileSync(f, grown); throw Object.assign(new Error('written to meanwhile'), { code: 'EZSTMOVED' }); } return Z.landPlain(q.fp, { known: q.known || null }); } });
    const r = await caught(() => p.call('read', { fp: f }));
    return { whole: r.r === t + said('and more'), n: p.n.unpack, e: (r.e && r.e.code) || null };
  };
  const mo = await movedOnce(ZP);
  const moR = await movedOnce(M.load(ZP_REL, anchored(ZP_SRC, "        if (x && x.code === 'EZSTMOVED') { e = named('EZSTNOTREADY', x.message, { params: { fp } }); continue; }\n", '', 'a moved record not asked for again'), 'moved-ends'));
  ok(mo.whole && mo.n === 2 && moR.e === 'EZSTMOVED' && moR.n === 1, 'a record written to while it was unpacked is asked once more and read as it stands now; RED (not asked again): the read fails', { mo, moR });

  // TOO LARGE asked by two and again: refused by name, the door hands what it knows
  const tooLarge = async (Z) => {
    empty();
    const known = [], f = fileOf(pack(t)), p = poolOf(Z, { unpack: async (q) => { known.push(q.known || null); return Z.landPlain(q.fp, { known: q.known || null, limits: { max: 10 } }); } });
    const codes = []; for (let i = 0; i < 2; i++) { const r = await caught(() => p.call('read', { fp: f })); codes.push((r.e && r.e.code) || null); }
    return { codes: String(codes), known: known.map((k) => !!k).join() };
  };
  const tl = await tooLarge(ZP), tlR = await tooLarge(M.load(ZP_REL, anchored(ZP_SRC, '    if (r && r.refused && r.state) {', '    if (false) {', 'a refusal not remembered'), 'forgets'));
  ok(tl.codes === 'EZSTBIG,EZSTBIG' && tl.known === 'false,true' && tlR.known === 'false,false', 'a record too large is refused by name, and the second ask carries the state it was refused in; RED (a refusal not remembered): it carries nothing', { tl, tlR });

  // A FAILURE IS NOBODY's ANSWER BUT ITS OWN ASKERS': the next ask starts an unpacking of its own
  const failsOnce = async (Z) => { empty(); const f = fileOf(pack(t)), p = poolOf(Z, { unpack: async (q, n) => { if (n.unpack === 1) throw Object.assign(new Error('made-up: the disk is full'), { code: 'ENOSPC' }); return Z.landPlain(q.fp); } }), a = await caught(() => p.call('read', { fp: f })), b = await caught(() => p.call('read', { fp: f })); return { first: a.e && a.e.code, unpacking: !!(a.e && a.e.unpacking), second: b.r === t, n: p.n.unpack }; };
  const fo = await failsOnce(ZP), foR = await failsOnce(M.load(ZP_REL, anchored(ZP_SRC, '.finally(() => { if (_making.get(fp) === job) _making.delete(fp); });', ';', 'the ended unpacking kept'), 'kept-failure'));
  ok(fo.first === 'ENOSPC' && fo.unpacking && fo.second && fo.n === 2 && !foR.second && foR.n === 1, 'an unpacking that failed is told to who waited for it, and the next ask unpacks; RED (the ended one kept): the same failure for ever', { fo, foR });

  // A WORKER THAT DIES, for real: the hub's own pool class over the hub's own worker, which ends itself at its first unpacking
  empty();
  const mark = path.join(TMP, 'died'), dies = path.join(TMP, 'dies.cjs');
  fs.writeFileSync(dies, `const fs = require('fs'), { parentPort } = require('worker_threads');\nparentPort.on('message', (m) => { if (m && m.op === 'unpack' && !fs.existsSync(${JSON.stringify(mark)})) { fs.writeFileSync(${JSON.stringify(mark)}, '1'); process.exit(7); } });\nrequire(${JSON.stringify(path.join(REPO, 'src/transcript-worker.js'))});\n`);
  const real = new SafeFs({ workerPath: dies, name: 'transcript-unpack-leg', poolSize: 1, pathKeys: ['fp'], timeouts: { default: 20000 } });
  const f4 = fileOf(pack(meta('c') + t));
  CX._setTranscriptPoolForTest(real);
  try {
    const w = await Promise.all([caught(() => CX.scanJsonlUserTurnsAsync(f4, 'codex')), caught(() => CX.scanJsonlUserTurnsAsync(f4, 'codex'))]);
    ok(w.every((x) => !!x.e && x.e.code === 'transcript_reader_restarting' && x.e.status === 503) && fs.existsSync(mark) && dirNow().every((x) => !x.endsWith('.jsonl')), 'the worker dies while it unpacks: both waiters get the reader\'s refusal by name (transcript_reader_restarting), no copy stands', w.map((x) => (x.e ? `${x.e.code} ${x.e.message}` : x.r)));
    let again = null; for (let i = 0; i < 60 && !(again && again.r); i++) { again = await caught(() => CX.scanJsonlUserTurnsAsync(f4, 'codex')); if (!again.r) await sleep(50); }
    ok(!!(again && again.r) && dirNow().filter((x) => x.endsWith('.jsonl')).length === 1, 'the next ask unpacks it (nothing of the failure is kept)', again && String(again.e || 'read'));
  } finally { CX._setTranscriptPoolForTest(null); real.close(); }

  // AN ASKER WITH A TIME OF ITS OWN leaves at it, by name; the unpacking goes on
  const ownTime = async (Z) => {
    empty();
    let go; const gate = new Promise((r3) => { go = r3; }), f = fileOf(pack(t)), p = poolOf(Z, { unpack: async (q) => { await gate; return Z.landPlain(q.fp); } });
    const ask = caught(() => p.call('read', { fp: f }, { waitMs: 30 })), first = await Promise.race([ask, sleep(1000).then(() => ({ waits: true }))]);
    go(); await ask;
    const then = await caught(() => p.call('read', { fp: f }));
    return { waits: !!first.waits, code: (first.e && first.e.code) || null, status: (first.e && first.e.status) || null, then: then.r === t, n: p.n.unpack };
  };
  const ot = await ownTime(ZP), otR = await ownTime(M.load(ZP_REL, anchored(ZP_SRC, 'r = await within(plainReady(fp, send), opts && opts.waitMs, stillUnpacking);', 'r = await plainReady(fp, send);', 'the asker\'s time not looked at'), 'no-own-time'));
  ok(!ot.waits && ot.code === 'unpack_busy' && ot.status === 503 && ot.then && ot.n === 1, 'an asker with a time of its own is told «still being unpacked» at it, the unpacking goes on and serves the next ask', ot);
  ok(otR.waits, 'RED (its time not looked at): it waits as long as the unpacking takes', otR);

  // THE COPIES OF AN ASK IN HAND ARE SPARED: a history of three files where the folder has room for one
  const three = async (Z) => {
    empty();
    const words = ['one', 'two', 'three'].map((w) => said(w)), files = words.map((w) => ({ fp: fileOf(pack(w)) }));
    const p = poolOf(Z, { unpack: (q) => Z.landPlain(q.fp, { keep: q.keep || null, limits: { count: 1 } }) }), r = await caught(() => p.call('read', { files })), held = dirNow().length;
    await p.unpack(fileOf(pack(said('another'))));
    return { whole: r.r === words.join(''), e: (r.e && r.e.code) || null, n: p.n.unpack, held, after: dirNow().length };
  };
  const th = await three(ZP);
  const Zi = M.load(ZP_REL, anchored(ZP_SRC, '    if (!r.held && await drop(r.f))', '    if (await drop(r.f))', 'the copies in hand not spared'), 'not-spared'), thR = await three(Zi);
  ok(th.whole && th.n === 4 && th.held === 3 && th.after === 1, 'a history whose copies together pass the folder\'s bound is read whole: they stay while the ask is at them, and go at the next landing', th);
  ok(!thR.whole && thR.e === 'EZSTNOTREADY', 'RED (not spared): each copy pushes out the one before it, and the ask ends as «not unpacked yet» without end', thR);

  // …AND LET GO OF WHEN IT DIES IN ITS MIDDLE: the first of two files has its copy, the second one's unpacking fails
  const dying = async (Z) => {
    empty();
    const files = ['one', 'two'].map((w) => ({ fp: fileOf(pack(said(w))) })), p = poolOf(Z, { unpack: async (q, n) => { if (n.unpack === 2) throw Object.assign(new Error('made-up: the disk is full'), { code: 'ENOSPC' }); return Z.landPlain(q.fp); } });
    const r = await caught(() => p.call('read', { files }));
    return { e: (r.e && r.e.code) || null, n: p.n.unpack, held: await inHand(Z) };
  };
  const dy = await dying(ZP), dyR = await dying(M.load(ZP_REL, anchored(ZP_SRC, '    try { return await tries(op, payload, opts, first); } finally { letGo(); }', '    const r = await tries(op, payload, opts, first); letGo(); return r;', 'let go of at a good end alone'), 'dies-held'));
  ok(dy.e === 'ENOSPC' && dy.n === 2 && dy.held === 0, 'an ask over two files whose second unpacking fails ends by that name, and nothing stays in hand', dy);
  ok(dyR.e === 'ENOSPC' && dyR.held === 2, `RED (let go of at a good end alone): ${dyR.held} records in hand for as long as the hub runs, never tidied away`, dyR);

  // NO WAIT AT THE DOOR for a caller in a line of its own: the error names the record; the caller asks the door itself
  empty();
  const p6 = poolOf(ZP), f6 = fileOf(pack(t)), nw = await caught(() => p6.call('read', { fp: f6 }, { door: false })), before = p6.n.unpack;
  await p6.unpack(f6);
  ok(!!nw.e && nw.e.needs === f6 && before === 0 && (await p6.call('read', { fp: f6 }, { door: false })) === t, 'an ask that does not wait names the record it needs, and reads once its copy stands', { needs: nw.e && nw.e.needs, unpacked: before });

  // NO WORKER: a hub that has the reader's worker never unpacks on its own thread
  const TW_REL = 'src/transcript-worker.js', f7 = fileOf(pack(t)), here = async (T) => { empty(); const r = await caught(async () => T.runOp('unpack', { fp: f7 })); return { code: (r.e && r.e.code) || null, status: (r.e && r.e.status) || null, n: dirNow().length }; };
  const nb = await here(require(path.join(REPO, TW_REL)));
  const nbR = await here(M.load(TW_REL, anchored(read(TW_REL), "      if (isMainThread && SHIPPED()) throw Object.assign(new Error('a compressed record is unpacked in the transcript reader\\'s worker only'), { status: 503, code: 'no-worker' });\n", '', 'the belt cut'), 'no-belt'));
  ok(nb.code === 'no-worker' && nb.status === 503 && nb.n === 0 && nbR.code === null && nbR.n === 1, 'asked on the hub\'s own thread it refuses by name (no-worker) and makes nothing; RED (the belt cut): it unpacks there', { nb, nbR });
}

console.log('\n— §5 the conversation\'s reader: a part refused for good, a cause that passes, the read line');
const ST_REL = 'src/codex-session-store.js', ST_SRC = read(ST_REL);
const sessionOf = (tid, more = {}, S = ST) => new S.CodexSessionMessages({ backend: 'codex', backendSessionId: tid, cwd: '/work/made-up', buffer: '', ...more }, 'made-up', { buffersDir: TMP });
{
  empty();
  const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js'));
  const tid = tidOf(), parent = tidOf(), kid = tidOf(), late = tidOf(), plain = tidOf(), gone = tidOf();
  fileOf(pack(meta(tid) + said('mine')), tid); fileOf(pack(meta(parent) + said('the parent')), parent); fileOf(pack(meta(late) + said('the slow one')), late); fileOf(pack(meta(gone) + said('never stays')), gone);
  // a fork by Codex's own hand: its first record names the parent and where it was cut
  fileOf(pack(line({ timestamp: '2026-12-22T00:00:00.000Z', type: 'session_meta', payload: { id: kid, cwd: '/work/made-up', timestamp: '2026-12-22T00:00:00.000Z', cli_version: '0.177.3', forked_from_id: parent, forked_from_ordinal_exclusive: 2 } }) + said('the fork speaks') + said('and is answered', 'assistant')), kid);
  fs.writeFileSync(path.join(DAY, `rollout-2026-12-22T00-00-00-${plain}.jsonl`), meta(plain) + said('a plain one'));
  await CX.refreshCodexRolloutIndex();
  // the hub's own worker reads; only an unpacking named here is answered in its place (a real size is test-codex-unpack-full's)
  const real = new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), name: 'transcript-unpack-reader', poolSize: 2, pathKeys: ['fp'], timeouts: { default: 20000 } }), raw = real.call;
  const BIG = () => Promise.resolve({ refused: 'EZSTBIG', state: 'made-up' }), inPlaceOf = new Map([[parent, BIG]]);
  real.call = function (op, p, o) { const own = () => raw.call(this, op, p, o); if (op === 'unpack') for (const [id, f] of inPlaceOf) if (p.fp.includes(id)) return f(own, p); return own(); };
  CX._setTranscriptPoolForTest(real);
  try {
    // THE WHOLE OF IT REFUSED: not loaded, its cause and its figure
    const alone = async (S) => { const a = sessionOf(parent, {}, S), r = await a.rawAsync(); return { n: r.length, code: a.notLoaded, cause: a.notLoadedReaderCause || null, detail: a.notLoadedDetail || null, at: a.notLoadedRetryAt }; };
    const a = await alone(ST), aR = await alone(M.load(ST_REL, anchored(ST_SRC, 'this.notLoaded = NOT_LOADED; this._sayCause(r);', 'this.notLoaded = NOT_LOADED;', 'the cause not said'), 'no-cause'));
    ok(JSON.stringify(a) === '{"n":0,"code":"transcript_reader_restarting","cause":"too-large","detail":{"maxMb":256},"at":null}' && aR.cause === null, 'a record too large: nothing read, its cause and its figure said, no next try; RED (the cause not said): a history «not loaded» and nobody knows why', { a, aR });

    // A PART REFUSED (主开发 r15844): the conversation is loaded, its older pages come, the part is named
    const partOf = async (S) => {
      const b = sessionOf(tid, { forkedFrom: [parent] }, S), rb = await b.rawAsync(), txt = JSON.stringify(rb);
      const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (s, id) => new S.CodexSessionMessages(s, id, { buffersDir: TMP }) }), pg = await svc.page({ backend: 'codex', sessionId: kid, cwd: '/work/made-up' }, { offset: 0, limit: 50 });
      return { mine: txt.includes('mine') && !txt.includes('the parent'), hole: rb.filter((r) => r.subtype === 'vs_earlier_not_here' && r.why === 'unread').length === 1 && rb[0].subtype === 'vs_earlier_not_here', notLoaded: b.notLoaded || null, cause: b.notLoadedReaderCause || null, parts: (b.refusedParts || []).map((x) => `${x.fp.includes(parent)} ${x.readerCause}`).join(), page: JSON.stringify(pg.messages).includes('the fork speaks'), total: pg.total, pageNotLoaded: pg.notLoaded || null };
    };
    const b = await partOf(ST);
    ok(b.mine && b.hole && b.notLoaded === null && b.cause === null && b.parts === 'true too-large', 'a fork whose parent is refused for good IS loaded: its own part is there, the parent\'s is said once, in its place, nothing is asked again, the parent is named beside it (refusedParts)', b);
    ok(b.page && b.total >= 2 && b.pageNotLoaded === null, '…and an older page of it is handed out as on the release, with no «not loaded» on it (the page throws such a one away)', b);
    const PARTS = 'const parts = gave > 0 ? reads.filter((r) => r.stays) : [];', MARKS = M.load(ST_REL, anchored(ST_SRC, PARTS, 'const parts = [];', 'one refused file marks the whole history'), 'marks-all'), bR = await partOf(MARKS);
    ok(bR.mine && bR.notLoaded === 'transcript_reader_restarting' && bR.page && bR.pageNotLoaded === 'transcript_reader_restarting', 'RED (one refused file marks the whole history): the same records, and the page is told that they are not loaded', bR);
    const c = sessionOf(tid), rc = await c.rawAsync();
    ok(JSON.stringify(rc).includes('mine') && !c.notLoaded && c.refusedParts.length === 0, 'a record that can be shown is, with nothing said', { n: rc.length, nl: c.notLoaded });
    // …the parent AND its own record refused: nothing is there, so the history is not loaded
    empty(); inPlaceOf.set(tid, BIG);   // its copy made for the reads above goes first: a record that stands unpacked is read, and nobody asks for it
    const e = sessionOf(tid, { forkedFrom: [parent] }), re = await e.rawAsync(); inPlaceOf.delete(tid);
    ok(re.length === 0 && e.notLoaded === 'transcript_reader_restarting' && e.notLoadedReaderCause === 'too-large' && e.refusedParts.length === 0, 'every file of it refused: not loaded, by its cause', { n: re.length, cause: e.notLoadedReaderCause, parts: e.refusedParts });

    // THE CONVERSATION's OWN RECORD refused beside a parent that was read (主开发 r16138): the parent's part is shown, as on the release, its own is named
    const holesOf = (rs) => rs.map((r, i) => (r.subtype === 'vs_earlier_not_here' && r.why === 'unread' ? i : null)).filter((i) => i !== null).map((i) => (i === rs.length - 1 ? 'last' : i)).join();   // where the word for a missing part stands among the records
    empty(); inPlaceOf.delete(parent); for (const id of [tid, kid]) inPlaceOf.set(id, BIG);
    const ownOf = async (S) => {
      const s = sessionOf(tid, { forkedFrom: [parent] }, S), got = await s.rawAsync(), txt = JSON.stringify(got);
      const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x, id) => new S.CodexSessionMessages(x, id, { buffersDir: TMP }) }), pg = await svc.page({ backend: 'codex', sessionId: kid, cwd: '/work/made-up' }, { offset: 0, limit: 50 });
      return { parent: txt.includes('the parent') && !txt.includes('mine'), hole: holesOf(got), notLoaded: s.notLoaded || null, parts: (s.refusedParts || []).map((x) => `${x.fp.includes(tid)} ${x.readerCause}`).join(), page: JSON.stringify(pg.messages).includes('the parent'), pageNotLoaded: pg.notLoaded || null };
    };
    const ow = await ownOf(ST), owR = await ownOf(MARKS);
    for (const id of [tid, kid]) inPlaceOf.delete(id);
    ok(ow.parent && ow.hole === 'last' && ow.notLoaded === null && ow.parts === 'true too-large' && ow.page && ow.pageNotLoaded === null, 'its own record refused for good, a parent read: loaded, the parent\'s part is there and pages, its own is the part named, and its word stands behind the parent\'s', ow);
    ok(owR.parent && owR.notLoaded === 'transcript_reader_restarting' && owR.pageNotLoaded === 'transcript_reader_restarting', 'RED (one refused file marks the whole history): the page is told that the parent\'s part is not loaded', owR);
    // TWO PARTS REFUSED: each is named, the rest is loaded
    empty(); for (const id of [parent, late]) inPlaceOf.set(id, BIG);
    const twoOf = async (S) => { const s = sessionOf(tid, { forkedFrom: [parent, late] }, S), got = await s.rawAsync(), txt = JSON.stringify(got); return { holes: holesOf(got), mine: txt.includes('mine') && !txt.includes('the parent') && !txt.includes('the slow one'), notLoaded: s.notLoaded || null, parts: [parent, late].map((id) => (s.refusedParts || []).filter((x) => x.fp.includes(id) && x.readerCause === 'too-large').length).join() }; };
    const tw = await twoOf(ST), twR = await twoOf(M.load(ST_REL, anchored(ST_SRC, PARTS, 'const parts = gave > 0 ? reads.filter((r) => r.stays).slice(0, 1) : [];', 'the first refused part alone'), 'first-alone'));
    inPlaceOf.delete(late);
    ok(tw.mine && tw.holes === '0,1' && tw.notLoaded === null && tw.parts === '1,1' && twR.notLoaded === 'transcript_reader_restarting' && twR.parts === '1,0', 'two parents refused for good: loaded, both named, a word for each before its own records; RED (the first refused part alone): the second one marks the whole history', { tw, twR });

    // A CAUSE THAT PASSES: the history is not loaded, the part that came is there, and the page asks again
    inPlaceOf.set(parent, () => Promise.reject(Object.assign(new Error('made-up: past its time'), { code: 'EZSTSLOW' })));
    const w = sessionOf(tid, { forkedFrom: [parent] }), t0 = Date.now(), rw = await w.rawAsync(); inPlaceOf.set(parent, BIG);
    ok(JSON.stringify(rw).includes('mine') && w.notLoaded === 'transcript_reader_restarting' && w.notLoadedReaderCause === 'busy' && w.notLoadedRetryAt >= t0 + 2000 && w.refusedParts.length === 0, 'a parent still being unpacked past its time is «not loaded» with a next try: it may come', { cause: w.notLoadedReaderCause, inMs: w.notLoadedRetryAt && w.notLoadedRetryAt - t0 });
    // of several files' causes the one that passes is named
    const named = (S) => { const d = sessionOf(tid, {}, S); d._resetNotLoaded(); for (const x of [{ readerCause: 'too-large', readerDetail: { maxMb: 256 } }, { readerCause: 'busy' }, { readerCause: 'too-large', readerDetail: { maxMb: 256 } }]) d._sayCause(x); return { cause: d.notLoadedReaderCause, detail: d.notLoadedDetail }; };
    const nd = named(ST), ndR = named(M.load(ST_REL, anchored(ST_SRC, '.includes(c) ? 1 : 3;', '.includes(c) ? 1 : 1;', 'no cause before another'), 'no-rank'));
    ok(nd.cause === 'busy' && nd.detail === null && ndR.cause === 'too-large', 'of several files the cause that passes is the one named, so the page asks again; RED (no cause before another): the first one named stands, and it never does', { nd, ndR });

    // THE READ LINE: while one conversation's record is unpacked, another's read has its turn
    const inLine = async (S) => {
      empty();
      let go, asked = 0; const gate = new Promise((r) => { go = r; });
      inPlaceOf.set(late, (own) => { asked++; return gate.then(own); });
      const x = sessionOf(late, {}, S), X = x.rawAsync();
      for (let i = 0; !asked && i < 2000; i++) await sleep(5);   // ten seconds at the most: never asked, it goes on and is named below (asked 0)
      const y = sessionOf(plain, {}, S), Y = y.rawAsync(), line2 = S.readsWaiting();
      const free = line2.person === 0, n = free ? (await Y).length : null;   // the line free: it is answered while the other one still waits
      go(); const both = [(await X).length, (await Y).length]; inPlaceOf.delete(late);
      return { waiting: line2.person, answeredMeanwhile: n, both, notLoaded: x.notLoaded || null, asked };
    };
    const li = await inLine(ST), liR = await inLine(M.load(ST_REL, anchored(ST_SRC, '{ onFail: noteMergedFallback, door: false });', '{ onFail: noteMergedFallback });', 'the door asked inside the line'), 'in-the-line'));
    ok(li.waiting === 0 && li.answeredMeanwhile === 2 && String(li.both) === '2,2' && li.notLoaded === null && li.asked === 1, 'another conversation is read and answered while a record is still being unpacked; the one that waited is read after it', li);
    ok(liR.waiting === 1 && liR.answeredMeanwhile === null && String(liR.both) === '2,2', 'RED (the door asked inside the read line): the other conversation waits for the whole unpacking', liR);

    // A COPY THAT NEVER STAYS (another program tidies the folder): asked for three times, then said
    const noStay = async (S) => { empty(); let n = 0; inPlaceOf.set(gone, async (own, p) => { if (++n > 9) return { refused: 'EZSTBIG', state: 'made-up' }; const r = await own(); fs.rmSync(r.plain, { force: true }); return r; }); const s = sessionOf(gone, {}, S); await s.rawAsync(); inPlaceOf.delete(gone); return { n, held: await inHand(ZP), cause: s.notLoadedReaderCause, next: s.notLoadedRetryAt > Date.now() }; };
    const ns = await noStay(ST), nsR = await noStay(M.load(ST_REL, anchored(ST_SRC, 'await C.unpackForRead(fp, asked.get(fp));', 'await C.unpackForRead(fp, 1);', 'the asks not counted'), 'no-count'));
    ok(ns.n === 3 && ns.cause === 'busy' && ns.next && nsR.n === 10, 'a copy that is gone again each time is asked for three times, then the reader is «busy» with a next try; RED (the asks not counted): without end (stopped here at the tenth)', { ns, nsR });
    const nsH = await noStay(M.load(ST_REL, anchored(ST_SRC, '  } finally { for (const letGo of held) letGo(); }\n', '  } finally { }\n', 'let go of nowhere'), 'read-held'));
    ok(ns.held === 0 && nsR.held === 0 && nsH.held === 1, `…and that read has let its record go however it ended; RED (let go of nowhere): ${nsH.held} in hand for as long as the hub runs`, { ns, nsR, nsH });

    // THE SEARCH INDEX's OWN THREAD: raw() only looks, so the copies are made there first
    empty();
    const u = sessionOf(tid), v = sessionOf(tid); u.raw(); await v.unpackHere(); const got = v.raw();
    ok(u.notLoaded === 'transcript_reader_restarting' && !v.notLoaded && JSON.stringify(got).includes('mine') && dirNow().filter((x) => x.endsWith('.jsonl')).length === 1, 'the copies made first (unpackHere), its direct read has the conversation; without them it says «not loaded», never an empty one', { without: u.notLoaded, n: got.length, dir: dirNow() });
  } finally { CX._setTranscriptPoolForTest(null); real.close(); }
}

console.log('\n— §6 a paired machine');
{
  // ITS AGENT: no worker beside it, so the ops run in its own process and the door unpacks there
  empty();
  const { runOp } = require(path.join(REPO, 'src/transcript-worker.js'));
  const t = meta('d') + said('on the other machine') + said('and its answer', 'assistant'), f = fileOf(pack(t));
  const agent = ZP.withDoor({ inPlace: true, call: async (op, p) => (await runOp(op, p)).result });
  const turns = await caught(() => agent.call('userTurns', { fp: f, backend: 'codex' }));
  ok(!!turns.r && JSON.stringify(turns.r).includes('on the other machine') && dirNow().length === 1, 'its agent unpacks in its own process and reads (the same maker, no worker)', turns.r || String(turns.e));

  // THE HUB, over what such a machine answers
  const { createTranscriptService } = require(path.join(REPO, 'src/transcript-service.js')), TS_REL = 'src/transcript-service.js', TS_SRC = read(TS_REL);
  const tsRed = (from, to, why, tag) => M.load(TS_REL, anchored(TS_SRC, from, to, why), tag).createTranscriptService;
  const PAGE = { messages: [], total: 0 }, NAMED = { ...PAGE, notLoaded: 'transcript_reader_restarting', readerCause: 'cannot-unpack', readerDetail: { node: 'v20.11.0' } };
  const TOO_BIG = 'remote transcript too large (70.0 MB > 64 MB cap)';
  /** the machine's two answers a hub asks: its agent's, and the bytes of its record (`copy`; `packed`: kept compressed there) */
  const hostsOver = ({ node, answer, copy = true, packed = true, copyWords = 'made-up: no copy', known = null }) => {   // `known`: what the machine's record says of its Node (its last hello)
    const tid = tidOf(), asked = [];
    const file = path.join(DAY, `rollout-2026-12-22T00-00-00-${tid}.jsonl${packed ? '.zst' : ''}`), text = meta(tid) + said('kept on the machine');
    return { tid, asked, hosts: { nameOf: () => 'the lab box', linkState: () => 'online', ...(known ? { get: () => ({ deviceRuntime: { node: known() } }) } : {}),
      fetchTranscript: async () => { if (!copy) throw new Error(copyWords); if (!fs.existsSync(file)) { fs.writeFileSync(file, packed ? pack(text) : text); await CX.refreshCodexRolloutIndex(); } },
      deviceBounded: async () => ({ connect: async () => ({ info: { capabilities: ['transcript-op', 'gap-snap'], nodeVersion: node } }), transcriptOp: async (m) => { asked.push(m); return typeof answer === 'function' ? answer(m) : answer; } }) } };
  };
  const readerMaker = (s, id) => new ST.CodexSessionMessages(s, id, { buffersDir: TMP });
  const over = (make, o) => {
    const { tid, asked, hosts } = hostsOver(o), svc = make({ activeSessions: new Map(), hosts, createSessionMessages: readerMaker }), ref = { backend: 'codex', sessionId: tid, cwd: '/work/made-up', host: 'h-made-up' };
    return { asked, page: () => svc.page(ref, { offset: 0, limit: 50 }), gap: () => svc.gapInfo(ref), say: async (failed) => { const sm = { raw: () => [] }; await svc.sayThere(sm, ref, failed); return sm.notLoadedReaderCause || null; } };
  };
  const holds = (r) => JSON.stringify(r.messages || []).includes('kept on the machine');
  // SAID BY NAME: believed, and remembered
  const byName = async (make) => { const x = over(make, { node: 'v20.11.0', answer: NAMED }), a = await x.page(), b = await x.page(); return { both: holds(a) && holds(b), said: a.notLoaded || null, asked: x.asked.length }; };
  const nm = await byName(createTranscriptService), nmR = await byName(tsRed('  _cannotThere.delete(k); _cannotThere.set(k, { node, at: Date.now() });\n', '', 'not remembered', 'no-memory'));
  ok(nm.both && nm.said === null && nm.asked === 1 && nmR.asked === 2, 'a machine whose Node cannot unpack says so by name: the hub reads its own copy and shows the history, and does not ask that machine for it again; RED (not remembered): asked at every read', { nm, nmR });
  // …UNTIL ITS NODE IS ANOTHER ONE: its agent's next hello says so, and that machine is asked again; the same Node, spelled without its v, changes nothing
  const upgraded = async (make) => {
    let now = 'v20.11.0'; const x = over(make, { node: 'v20.11.0', known: () => now, answer: () => (now === '24.12.0' ? { messages: [{ id: 'm1', role: 'user', text: 'answered by the machine' }], total: 1 } : NAMED) });
    const a = await x.page(); now = '20.11.0'; const b = await x.page(), before = x.asked.length; now = '24.12.0'; const c = await x.page(); return { first: holds(a) && holds(b), before, asked: x.asked.length, there: JSON.stringify(c.messages).includes('answered by the machine') };
  };
  const up = await upgraded(createTranscriptService), upR = await upgraded(tsRed('if (cannotThereOf(r) && !otherNode(r)) return undefined;', 'if (cannotThereOf(r)) return undefined;', 'its Node not looked at', 'same-node'));
  ok(up.first && up.before === 1 && up.asked === 2 && up.there && upR.asked === 1 && !upR.there, 'once that machine runs a newer Node it is asked again at the next read, and answers; RED (its Node not looked at): the hub reads its copy till the ten minutes are over', { up, upR });
  // …AND WHERE ITS COPY WAS TOO LARGE TO FETCH, whose word is asked with no page before it (the socket's two roads below)
  const grown = async (make) => { let now = 'v20.11.0'; const x = over(make, { node: 'v20.11.0', known: () => now, answer: () => (now === '24.12.0' ? { gap: { fromLine: 1, toLine: 900 }, hasFile: true } : NAMED) }), a = await x.say(TOO_BIG); now = '24.12.0'; return `${a} ${await x.say(TOO_BIG)}`; };
  const gr = await grown(createTranscriptService), grR = await grown(tsRed('let c = otherNode(r) ? null : cannotThereOf(r), a = null;', 'let c = cannotThereOf(r), a = null;', 'the word of the Node before', 'grown'));
  ok(gr === 'cannot-unpack unreadable' && grR === 'cannot-unpack cannot-unpack', 'a record too large to fetch: once that machine runs a newer Node it is no longer said to be unable to unpack; RED (the word of the Node before): named by a version it no longer runs', { gr, grR });
  // TWO AGENTS OF ONE MACHINE ON TWO NODES: its record names one of them, the other answers. That is no other Node: the note holds, and that machine is not asked at every read
  const twoNodes = async (make) => { const x = over(make, { node: 'v20.11.0', known: () => 'v24.12.0', answer: NAMED }), rs = [await x.page(), await x.page(), await x.page()]; return { all: rs.every(holds), asked: x.asked.length }; };
  const two = await twoNodes(createTranscriptService), twoR = await twoNodes(tsRed('was = c && (c.record || c.node)', 'was = c && c.node', 'judged by the Node that answered', 'two-nodes'));
  ok(two.all && two.asked === 1 && twoR.asked === 3, 'a machine whose record names another Node than the agent that answered: asked once, its note holds; RED (judged by the Node that answered): asked again at every read', { two, twoR });
  // AN OLDER AGENT's EMPTY PAGE: never believed of such a Node; remembered once the hub's own copy says that the record is compressed
  const old = over(createTranscriptService, { node: 'v20.11.0', answer: PAGE }), o1 = await old.page(), o2 = await old.page(), o3 = await old.page();
  const oldR = over(tsRed('      if (packed || nothing) return undefined;\n', '      if (packed) return undefined;\n', 'the empty page believed', 'believes'), { node: 'v20.11.0', answer: PAGE }), oR = await oldR.page();
  ok([o1, o2, o3].every(holds) && old.asked.length === 2 && !holds(oR) && oR.total === 0, 'an OLDER agent there answers an empty page: not believed, the hub reads its own copy, and once that copy says «compressed» the machine is not asked again; RED (the page believed): an empty conversation', { green: o1.total, asked: old.asked, red: oR.total });
  // A SMALL PLAIN CONVERSATION THERE (主开发 r15844): «the file is there, no gap» is its ordinary answer, and its machine goes on answering
  const plainThere = async (make) => { const x = over(make, { node: 'v20.11.0', packed: false, answer: (m) => (m === 'gapInfo' ? { gap: null, hasFile: true } : { messages: [{ id: 'm1', role: 'user', text: 'answered by the machine' }], total: 1 }) }), g = await x.gap(), p = await x.page(), g2 = await x.gap(); return { gap: g.gap, there: /h-made-up$/.test(String(g.fp)) && /h-made-up$/.test(String(g2.fp)), page: JSON.stringify(p.messages).includes('answered by the machine'), asked: String(x.asked) }; };
  const pt = await plainThere(createTranscriptService), ptR = await plainThere(tsRed('      const packed = await kept();\n', '      const packed = true;\n', 'every «no gap» is a compressed record', 'all-compressed'));
  ok(pt.gap === null && pt.there && pt.page && pt.asked === 'gapInfo,page,gapInfo' && !ptR.there && !ptR.page && ptR.asked === 'gapInfo', 'a small plain conversation on a machine with an older Node is read by that machine, each time; RED (every «no gap» taken for a compressed record): its reads go to the hub\'s copy for ten minutes', { pt, ptR });
  // A NODE THAT CAN: its empty page is an empty conversation
  const canNode = async (make) => { const x = over(make, { node: 'v24.12.0', answer: PAGE }), r = await x.page(); return { total: r.total, holds: holds(r), asked: x.asked.length }; };
  const good = await canNode(createTranscriptService), goodR = await canNode(tsRed("NODE_WORD.test(node) && !require('./zst-plain.js').nodeUnpacks(node)) {", 'NODE_WORD.test(node)) {', 'no Node believed', 'no-node'));
  ok(good.total === 0 && !good.holds && good.asked === 1 && goodR.holds, 'an empty page of a machine whose Node can unpack is believed (an empty conversation is one); RED (no Node believed): the hub fetches its copy for it', { good, goodR });
  // NO COPY COMES: the machine's word is said, with its version and its name
  const noCopy = async (make, o) => { const r = await over(make, { copy: false, ...o }).page(); return { holds: holds(r), code: r.notLoaded || null, cause: r.readerCause || null, detail: r.readerDetail || null, at: r.retryAt || null }; };
  const SAY = '    if (copyFailed) await sayThere(sm, r, copyFailed);   // B-574d\n', silent = tsRed(SAY, '', 'nothing said', 'silent');
  const no = await noCopy(createTranscriptService, { node: 'v20.11.0', answer: NAMED }), noR = await noCopy(silent, { node: 'v20.11.0', answer: NAMED });
  ok(!no.holds && no.code === 'transcript_reader_restarting' && no.cause === 'cannot-unpack' && JSON.stringify(no.detail) === '{"node":"v20.11.0","machine":"the lab box"}' && no.at === null && noR.code === null, 'no copy comes: the answer names the machine and its Node\'s version, no next try; RED (nothing said): an empty conversation', { no, noR });
  // …THE COPY WAS TOO LARGE TO FETCH (主开发 r15844): a machine that can unpack it says nothing final, so it «could not be read», asked again in a
  // minute — and one that cannot is named by its Node (a plain record that long has older lines to seek: its «no gap» is a compressed one's)
  const seeks = (gap) => (m) => (m === 'gapInfo' ? { gap, hasFile: true } : undefined), GAP = { fromLine: 1, toLine: 900 }, now0 = Date.now();
  const tb = await noCopy(createTranscriptService, { node: 'v24.12.0', copyWords: TOO_BIG, answer: seeks(GAP) });
  const tbR = await noCopy(tsRed("    return size ? { readerCause: 'unreadable', readerDetail: null, retryAt: Date.now() + 60000 } : null;\n", '    return null;\n', 'no word for a copy too large', 'no-word'), { node: 'v24.12.0', copyWords: TOO_BIG, answer: seeks(GAP) });
  const tb20 = await noCopy(createTranscriptService, { node: 'v20.11.0', copyWords: TOO_BIG, answer: seeks(null) });
  ok(tb.code === 'transcript_reader_restarting' && tb.cause === 'unreadable' && tb.at >= now0 + 50000 && tb.at <= Date.now() + 60000 && tbR.code === null, 'a compressed record too large to fetch, on a machine that can unpack it: «could not be read», asked again in a minute; RED (no word for it): the page says that the conversation is empty', { tb, tbR });
  ok(tb20.cause === 'cannot-unpack' && JSON.stringify(tb20.detail) === '{"node":"v20.11.0","machine":"the lab box"}', '…and on one whose Node cannot: that machine and its Node, by name', tb20);
  // …and the seek family's «gap»: a refusal of the machine's reader is said, never «no gap»; its free text goes nowhere
  const bigThere = { node: 'v24.12.0', answer: { gap: null, hasFile: true, refused: 'transcript_reader_restarting', readerCause: 'too-large', readerDetail: { maxMb: 256, extra: '<b>x</b>' } } };
  const gi = await over(createTranscriptService, bigThere).gap(), giR = await over(tsRed('    if (viaDev && viaDev.refused) return {', '    if (false) return {', 'the refusal not looked at', 'gap-unsaid'), bigThere).gap();
  ok(!!gi.refused && gi.refused.readerCause === 'too-large' && JSON.stringify(gi.refused.readerDetail) === '{"maxMb":256}' && gi.refused.retryAt === null && !giR.refused && giR.gap === null, 'a machine\'s record too large: its gap answer is that refusal, its detail the figure alone; RED (not looked at): «no gap», the start of the conversation', { cause: gi.refused && gi.refused.readerCause, detail: gi.refused && gi.refused.readerDetail, red: giR });
  const canOf = (Z) => JSON.stringify(Object.fromEntries(['v20.11.0', 'v22.14.0', 'v22.15.0', 'v23.7.0', 'v23.8.0', 'v24.0.0', '', 'junk'].map((v) => [v, Z.nodeUnpacks(v)]))), CAN = JSON.stringify({ 'v20.11.0': false, 'v22.14.0': false, 'v22.15.0': true, 'v23.7.0': false, 'v23.8.0': true, 'v24.0.0': true, '': false, junk: false });
  const Zn = M.load(ZP_REL, anchored(ZP_SRC, 'return major === 22 ? minor >= 15 : major === 23 ? minor >= 8 : major > 23;', 'return major >= 22;', 'the minor not looked at'), 'major-only');
  ok(canOf(ZP) === CAN && ZP.nodeUnpacks(process.version) === (typeof zlib.createZstdDecompress === 'function') && canOf(Zn) !== CAN, 'which Node can: 22.15 and 23.8 on; this one\'s row agrees with its own zlib; RED (the major alone): 22.14 would do', { can: canOf(ZP), red: canOf(Zn) });

  // THE SOCKET's TWO ROADS, through the hub's own handler over a stand-in socket: a view opened read-only, and its ask «can it be read now?»
  const WS_REL = 'src/ws-handler.js', WS_SRC = read(WS_REL), sessions = new Map();
  const socketOver = async (WSH) => {
    const { tid, hosts } = hostsOver({ node: 'v24.12.0', copy: false, copyWords: TOO_BIG, answer: seeks(GAP) }), on = {}, h = {}, frames = [];
    const wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
    const ctx = new Proxy({ activeSessions: sessions, hosts, WS_OPEN: 1, BUFFERS_DIR: path.join(TMP, 'buffers'), SOCKETS_DIR: TMP, fs, path, telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { }, broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { },
      readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages: readerMaker }, { has: () => true, get: (o, k) => (k in o ? o[k] : undefined) });
    WSH.registerWsHandler(wss, ctx);
    const sock = { readyState: 1, bufferedAmount: 0, send: (x) => frames.push(JSON.parse(x)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } }; wss.clients.add(sock); on.connection(sock);
    const ask = async (o, types) => { frames.length = 0; h.message(JSON.stringify({ sessionId: 'view-made-up', viewOnly: true, backend: 'codex', backendSessionId: tid, cwd: '/work/made-up', host: 'h-made-up', ...o })); for (let i = 0; i < 2000; i++) { const f = frames.find((x) => types.includes(x.type)); if (f) return f; await sleep(5); } return { type: 'none', seen: frames.map((x) => x.type) }; };
    const err = console.error; console.error = () => { };   // the handler says the failed fetch in the journal
    try {
      const v = await ask({ type: 'attach', attachId: 1 }, ['attached', 'error']), q = await ask({ type: 'history-ask' }, ['history-ready', 'history-not-loaded']);
      const of = (f) => ({ type: f.type, code: f.historyNotLoaded || null, cause: (f.historyNotLoadedInfo && f.historyNotLoadedInfo.readerCause) || null, next: !!(f.historyNotLoadedInfo && f.historyNotLoadedInfo.retryAt > Date.now()) });
      return { view: of(v), ask: of(q) };
    } finally { console.error = err; sock.readyState = 3; try { h.close && h.close(); } catch { } }
  };
  const so = await socketOver(require(path.join(REPO, WS_REL)));
  const soR = await socketOver(M.load(WS_REL, anchored(anchored(WS_SRC, '            if (copyFailed) await compressedSaid(sm, data, copyFailed);', '            ;', 'the view says nothing'), '          if (viewHid && copyFailed) await compressedSaid(sm, data, copyFailed);', '          ;', 'the ask says nothing'), 'socket-silent'));
  ok(JSON.stringify(so) === '{"view":{"type":"attached","code":"transcript_reader_restarting","cause":"unreadable","next":true},"ask":{"type":"history-not-loaded","code":"transcript_reader_restarting","cause":"unreadable","next":true}}', 'the socket\'s two roads say it too: a view opened read-only and its later ask both answer «could not be read», with a next try', so);
  ok(soR.view.type === 'attached' && soR.view.code === null && soR.ask.type === 'history-ready', 'RED (the two calls cut): an empty view, and an ask that calls it ready', soR);
}

console.log('\n— §7 the page');
{
  const RW = await import(pathToFileURL(path.join(REPO, 'src/lib/reader-words.js')).href), RQ = await import(pathToFileURL(path.join(REPO, 'src/lib/history-reask.js')).href);
  const BIG = { readerCause: 'too-large', readerDetail: { maxMb: 256 } }, THERE = { readerCause: 'cannot-unpack', readerDetail: { node: 'v20.11.0', machine: 'the lab box' } }, HERE = { readerCause: 'cannot-unpack', readerDetail: { node: 'v20.11.0' } };
  const W = { big: "This conversation's record is compressed and too large to show here (more than 256 MB unpacked). It is still on the machine.", there: "This conversation's record is compressed, and Node 20.11.0 on the lab box cannot unpack it. Node 22.15 or newer can.", here: "This conversation's record is compressed, and Node 20.11.0 on the machine VibeSpace runs on cannot unpack it. Node 22.15 or newer can." };
  ok([[BIG, W.big], [THERE, W.there], [HERE, W.here]].every(([i, w]) => RW.readerLineWords(i, '12:00:00') === w && RW.readerAskWords(i, '12:00:00') === w && RW.readerFinal(i)), 'the three sentences, whole, the same in the line and in a toast, with no time in them', [BIG, THERE, HERE].map((i) => RW.readerLineWords(i, '12:00:00')));
  ok(!RW.readerFinal({ ...BIG, notKnownYet: true }) && !RW.readerFinal({ readerCause: 'too-large' }) && RW.readerKindOf({ readerCause: 'too-large' }) === null && !RW.readerFinal({ readerCause: 'busy' }) && RW.readerKindOf({ ...BIG, storageHung: true }) === 'storage', 'a cause without its figure is the general one and is asked again; one beside a history not known yet too; the storage\'s word stands before it');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const keys = ["This conversation's record is compressed and too large to show here (more than {size} MB unpacked). It is still on the machine.", "This conversation's record is compressed, and Node {version} on {machine} cannot unpack it. Node 22.15 or newer can.", "This conversation's record is compressed, and Node {version} on the machine VibeSpace runs on cannot unpack it. Node 22.15 or newer can."];
  ok(keys.every((k) => gateOf(zh.includes(JSON.stringify(k))) && verdictOf(ja.includes(JSON.stringify(k)))), 'the three sentences stand in both other languages');
  // THE LINE ITSELF: the page's own two functions, their class cut out of chat-view.js, over a stand-in page
  const CV = read('src/lib/chat-view.js');
  const fnOf = (head) => { const at = CV.indexOf(`\n  ${head}`); if (at < 0) throw new Error(`no ${head} in chat-view.js`); return CV.slice(at + 1, CV.indexOf('\n  }\n', at) + 4); };
  const say = fnOf('_sayHistoryNotLoaded(code'), reask = fnOf('_reaskEvent(ev');
  const pageOf = (RQm, sayText) => {
    const Page = new Function('reaskNext', 'COPY_STANDS', 'readerKindOf', 'isAgentOld', 'readerFinal', 'readerLineWords', 't', 'setTimeout', 'clearTimeout', `return class {\n${sayText}\n${reask}\n};`)(RQm.reaskNext, RQm.COPY_STANDS, RW.readerKindOf, () => false, RW.readerFinal, RW.readerLineWords, (s) => s, (fn, ms) => { timers.push(ms); return timers.length; }, () => { });
    const timers = [], drawn = [], p = Object.assign(new Page(), { _readOnly: false, _historyLineSay: (words, o = {}) => drawn.push({ words, press: !!o.press }), _clockOf: () => '12:00:00', _askHistory: () => drawn.push({ asked: true }) });
    return { p, timers, drawn };
  };
  const g = pageOf(RQ, say); g.p._sayHistoryNotLoaded('transcript_reader_restarting', { info: BIG });
  ok(g.drawn.length === 1 && g.drawn[0].words === W.big && g.drawn[0].press === false && g.timers.length === 0, 'the line says it once: no press beside it, no timer set', { drawn: g.drawn, timers: g.timers });
  const FINAL = say.indexOf('    if (readerFinal(info)) {'), END = say.indexOf('\n    }\n', FINAL) + 7;
  const r = pageOf(RQ, say.slice(0, FINAL) + say.slice(END)); r.p._sayHistoryNotLoaded('transcript_reader_restarting', { info: BIG });
  ok(FINAL > 0 && END > FINAL && r.timers.length === 1 && r.drawn[0].press === true, 'RED (the final cause treated as any other): a press stands beside it and the page asks again for ever', { drawn: r.drawn, timers: r.timers });
  const f = RQ.reaskNext({ code: 'x', tries: 4, due: 99 }, { type: 'final', code: 'c' }), rd = RQ.reaskNext(f.state, { type: 'ready', now: 5 });
  ok(f.act === 'cancel' && f.state.due === 0 && f.state.tries === 0 && rd.act === 'reload', 'a final cause ends the re-ask; a history that is read after all still draws itself', { f, rd: rd.act });
}

clearInterval(keep);
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
report();
