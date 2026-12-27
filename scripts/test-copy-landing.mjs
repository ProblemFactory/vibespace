#!/usr/bin/env node
// test-copy-landing.mjs — THE COPY's LANDING (lane lg-rewind, 主开发 r11050 / r11093): a paired machine's file REPLACED at its path is
// fetched WHOLE into this hub's copy (src/hosts.js _fetchRemoteByFindOnce). Before a whole copy is handed, the record withdraws its
// exact claim, keeps the identity of the bytes that stand and NAMES the landing (its file's identity and size, the standing copy's
// number, size and birth); every fetch first reads which bytes stand (_resolveLanding). THE LAW: no delta ever lands on bytes the record
// cannot name, and a copy that holds the new file's bytes is never refused for good as the old file's; within ONE fetch, what a rung
// knows of the copy is what the disk says of it now (the record the mark wrote, carried by the rung). This suite walks it AS DATA:
//   ⑴ THE TABLE on each rung alone: where a whole landing over a replacement stopped × what the next fetch meets (4 × 5 cells)
//   ⑵ THE CROSS-RUNG CELLS: one fetch uses both rungs — where the first rung stopped × where the second rung's own landing stopped ×
//      what the next fetch meets (3 × 4 × 5 cells); its red: the record the first rung's mark wrote NOT carried (174471a56)
//   ⑶ THE COPY's FACTS (r11093 S1): read whole (past 2^53) and not by the number alone (a number given again after a delete)
//   ⑷ NO DELTA BLIND (S2): a record that knows ANOTHER file was being landed sends an answer with no identity WHOLE
//   ⑸ ONE NUMBER, TWO FILES (row B-1309): the birth equal within the second, or not told, or no number either: seen at the seam, on each
//      rung alone; a file whose own end was written anew, and a copy shorter than the seam, the same; past the cap the seam is asked alone
//      first (the bytes counted), then whether the end alone differs (its own suite: test-copy-end), and a file of the same size whose seam
//      cannot be read leaves the copy as it stood, said by its code
//   ⑹ ANOTHER NUMBER, ONE CONTENT (row B-1309), past the cap: its first bytes and those at the copy's end are the copy's, so it goes on from
//      the copy; its middle is not compared; a finished file's archive is known by its name, its time and the length it states; and a read of
//      several of the agent's pieces under which another file is put at the path lands nothing
// In every cell a person reads the window with the line that the copy stands still (row B-1309, src/copy-stands.js) or without; the copy after the next fetch is the machine's
// file whole or the bytes that stood — never a splice. Each leg with its red. In process: a made-up machine in memory answers both
// rungs (the agent's stat and read; the ssh probe, tail and cat); no child process, no wait.
import './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, extra) => {
  if (typeof c !== 'boolean') throw new TypeError(`ok(cond, name): the condition of «${n}» is a ${typeof c}, not a boolean`);
  if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 1500)); }
};
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
// a red's product edit, its anchor judged BY NAME (any count but one is this suite's own red row)
const editAnchor = (text, from, to, file) => { const n = String(text).split(from).length - 1; if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant`); return String(text).replace(from, to); };

// ── a scratch HOME, set BEFORE the tree's modules (the claude store's paths) ──
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-copyland-'));
process.env.HOME = home;
const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
const STANDS = require(path.join(REPO, 'src/copy-stands.js'));   // the hub's note: a copy that is no longer its file's (row B-1309)
const HSRC = read('src/hosts.js');
let k = 0;
const sidOf = () => `66666666-0000-4000-8000-${String(++k).padStart(12, '0')}`;
const dirOf = (tag) => { const d = path.join(home, 'hostdata', `${tag}-${k}`); fs.mkdirSync(d, { recursive: true }); return d; };
const metaOf = (c) => JSON.parse(fs.readFileSync(c + '.meta', 'utf8'));
const line = (tag, i) => JSON.stringify({ type: 'user', uuid: `${tag}-${String(i).padStart(4, '0')}`, message: { role: 'user', content: `file ${tag}, line ${i} ${'.'.repeat(60)}` } }) + '\n';   // forty of them are longer than the seam (src/hosts.js SEAM_BYTES)
const body = (tag, n) => Buffer.from(Array.from({ length: n }, (_, i) => line(tag, i)).join(''));
const A = body('A', 40), B = body('B', 60), MORE = Buffer.from(line('B', 60) + line('B', 61)), C = body('C', 50);
const ID = { A: { ino: '5001', born: 1000 }, B: { ino: '5002', born: 1500 }, C: { ino: '5003', born: 1700 } };
const OLD = 'the old file\'s bytes', NEW = 'the new file\'s bytes', TAG = 'said to stand still', UNTAG = 'drawn as the file\'s';
const standsOf = (sid) => { const r = STANDS.standsRecord(`/remote-jsonl/hk/${sid}.jsonl`); return r ? (r.large ? 'large' : 'waits') : '-'; };
const refused = () => Object.assign(new Error('ssh: connect to host k.example port 22: Connection refused'), { code: 255 });

// ── THE MACHINE in memory, and a hub that reaches it by one rung or both ──
const machine = () => ({ path: '/home/u/.claude/projects/-w/k.jsonl', data: A, mtime: 1000, id: ID.A, away: false, log: [], rung: null, noId: false, noTail: false, noWhole: false, noHead: false, noSshId: false, lost: false, unread: false, fresh: false, restless: 0, reads: null, swap: null, padded: null, bytes: 0 });   // `unread`: its stat answers, its bytes are refused; `fresh`: its birth cannot be told yet (ssh); `restless`: its number is another one at each stat; `reads`: the agent's link is lost behind that many of them; `swap`: another file is put there behind the first piece of a longer read (`late`, where it is said, is run then); `padded`: an old agent, which counts no read and fills a short one with zeros: behind the first, `to` stands there
const hostOf = (HM, tag, m, { slab = true, ssh = true } = {}) => {
  const hm = new HM({ dataDir: dirOf(tag) });
  hm._state.hosts.push(slab ? { id: 'hk', name: 'K', transport: 'dial' } : { id: 'hk', name: 'K' });
  hm._ssh = async (h, cmd) => {
    if (!ssh || m.away) throw refused();
    if (/^cat |; cat "\$f"' sh /.test(cmd)) { m.log.push('whole'); m.rung = 'ssh'; m.bytes += m.data.length; return m.data; }
    const tl = /^tail -c \+(\d+) /.exec(cmd) || /tail -c \+"\$2" "\$f"(?: \| head -c "\$3")?' sh '[^']*' '(\d+)'(?: '(\d+)')?/.exec(cmd); if (tl) { m.log.push('delta'); m.rung = 'ssh'; if (m.lost) throw Object.assign(new Error('ssh: the connection was closed'), { killed: false, signal: null, sshEnd: 255 }); if (m.noTail) throw Object.assign(new Error('tail: the file could not be read'), { killed: false, signal: null, sshEnd: 1 }); if (m.noHead && tl[2]) throw Object.assign(new Error('head: illegal option -- c'), { killed: false, signal: null, sshEnd: 2 }); const at = Number(tl[1]) - 1, got = m.unread ? Buffer.alloc(0) : m.data.subarray(at, tl[2] ? at + Number(tl[2]) : m.data.length); m.bytes += got.length; return got; }
    return Buffer.from(`${m.data.length} ${m.mtime}\n${m.path}\n${m.noId || m.noSshId ? '' : `${m.id.ino} ${Math.floor(m.id.born)} ${Math.floor(m.id.born) + (m.fresh ? 0 : 100)}`}\n`);
  };
  if (slab) hm.deviceBounded = async () => { if (m.away) throw new Error('the machine does not answer'); return {
    runCmd: async () => ({ stdout: m.path + '\n', stderr: '', code: 0 }),
    fsStat: async () => ({ ok: true, stat: { size: m.data.length, mtimeMs: m.mtime * 1000, isDir: false, mode: 33188, link: false, ...(m.noId ? {} : { ino: m.restless ? String(7000 + m.restless++) : m.id.ino, born: m.id.born * 1000 }) } }),
    fsReadRange: async (q, off, len) => { m.log.push(off === 0 ? 'whole' : 'delta'); m.rung = 'slab'; if (m.unread) throw new Error(`EACCES: permission denied, open '${q}'`); if ((off === 0 && m.noWhole) || m.reads === 0) throw new Error('the read was cut'); if (m.reads) m.reads--;
      let got = m.data.subarray(off, off + len); if (m.swap && len > m.swap.piece) { const { piece, to, late } = m.swap; late?.(); Object.assign(m, to, { swap: null }); got = Buffer.concat([got.subarray(0, piece), m.data.subarray(off + piece, off + len)]); }
      if (m.padded) { got = Buffer.concat([got, Buffer.alloc(len - got.length)]); Object.assign(m, m.padded.to, { padded: {} }); }
      m.bytes += got.length; return { data: got, ...(m.padded ? {} : { counted: true }) }; },
  }; };
  return hm;
};
// ── WHERE A WHOLE LANDING STOPS, by rung (the store writer refusing, a hub stopped): before the mark · after the mark, before the
// bytes · after the bytes, before the final stamp · after the final stamp (no stop). `plan` arms ONE fetch; `undo` disarms ──
const PLACES = ['before the mark', 'after the mark, before the bytes', 'after the bytes, before the final stamp', 'after the final stamp'];
const plan = (hm, m, stops) => {   // stops: { slab: place, ssh: place }
  const mark0 = hm._landCacheNotExact, whole0 = hm._landCacheWhole, meta0 = hm._landCacheMeta;
  const halt = (w) => Object.assign(new Error(`stopped ${w}`), { code: 'ECACHEWRITE' });
  let inMark = false, landedBy = null;
  hm._landCacheNotExact = async function (...a) { if (stops[m.rung] === 'before the mark') throw halt('before the mark'); inMark = true; try { return await mark0.apply(this, a); } finally { inMark = false; } };
  hm._landCacheWhole = async function (...a) { if (stops[m.rung] === 'after the mark, before the bytes') throw halt('before the bytes'); const v = await whole0.apply(this, a); landedBy = m.rung; return v; };
  hm._landCacheMeta = async function (...a) { if (!inMark && landedBy === m.rung && stops[m.rung] === 'after the bytes, before the final stamp') { landedBy = null; throw halt('before the final stamp'); } return meta0.apply(this, a); };
  return () => { hm._landCacheNotExact = mark0; hm._landCacheWhole = whole0; hm._landCacheMeta = meta0; };
};
// ── THE NEXT FETCH meets one of five ──
const MEETS = ['the same new file, unchanged', 'the new file grown', 'replaced again', 'grown past the cap', 'the machine not answering'];
const meet = (m, meets) => {
  let cap = null;
  if (meets === 'the new file grown') { m.data = Buffer.concat([B, MORE]); m.mtime = 3000; }
  else if (meets === 'replaced again') { m.data = C; m.mtime = 4000; m.id = ID.C; }
  else if (meets === 'grown past the cap') { m.data = Buffer.concat([B, MORE]); m.mtime = 3000; cap = m.data.length - 1; }
  else if (meets === 'the machine not answering') m.away = true;
  return cap;
};
// ── ONE SCENE: A copied exact; A replaced by B; a fetch whose whole landing stops where `stops` says; the next fetch meets `meets` ──
const scene = async (HM, tag, reach, stops, meets, pre = null) => {
  const sid = sidOf(), m = machine(), hm = hostOf(HM, tag, m, reach);
  if (pre) pre(hm);
  const c0 = await hm.fetchTranscript('hk', 'claude', sid);
  m.data = B; m.mtime = 2000; m.id = ID.B;
  const undo = plan(hm, m, stops);
  try { await hm.fetchTranscript('hk', 'claude', sid); } catch { }
  undo(); hm._hostDownUntil?.clear();
  const standing = fs.readFileSync(c0), rec = metaOf(c0);
  const cap = meet(m, meets);
  m.log.length = 0;
  let threw = null; try { await hm.fetchTranscript('hk', 'claude', sid, cap ? { maxBytes: cap } : {}); } catch (e) { threw = (e && e.code) || 'threw'; }
  const log = [...m.log], after = fs.readFileSync(c0);
  const does = threw === 'ECOPYREPLACED' ? 'the replaced refusal' : threw ? `threw ${threw}` : log.includes('whole') ? 'whole' : log.includes('delta') ? (standing.length === m.data.length ? 'the seam read, the record named anew' : 'a delta') : meets === 'the machine not answering' ? 'the kept copy, unanswered' : rec.landing ? 'nothing fetched, the record named anew' : 'a hold';
  return { stands: standing.equals(B) ? NEW : standing.equals(A) ? OLD : 'neither', rec, does, log, reads: STANDS.conversation('hk', 'claude', sid) ? TAG : UNTAG,
    afterMachine: after.equals(m.data), afterStood: after.equals(standing), afterIs: after.equals(m.data) ? 'the machine\'s file' : after.equals(standing) ? 'as it stood' : 'NEITHER (a splice)' };
};
// what the next fetch does and what a person reads, by which bytes stand and how the record names them
const expectOf = (landed, finalStamp, meets) => {
  if (meets === 'the machine not answering') return { does: 'the kept copy, unanswered', reads: landed ? UNTAG : TAG };
  if (!landed) return meets === 'grown past the cap' ? { does: 'the replaced refusal', reads: TAG } : { does: 'whole', reads: UNTAG };
  if (meets === 'replaced again') return { does: 'whole', reads: UNTAG };
  if (meets === 'the same new file, unchanged') return { does: finalStamp ? 'a hold' : 'the seam read, the record named anew', reads: UNTAG };
  return { does: 'a delta', reads: UNTAG };
};
const bytesOk = (cellDoes, r) => (cellDoes === 'the replaced refusal' || cellDoes === 'the kept copy, unanswered' ? r.afterStood : r.afterMachine);
const RULE = (t) => t.every((c) => ((c.does !== 'a delta' && c.does !== 'the seam read, the record named anew') || c.stands === NEW) && (c.does !== 'the replaced refusal' || c.stands === OLD));

console.log('⑴ THE TABLE on each rung alone (r11050)');
{
  const RECORD = {
    'before the mark': 'the old file, exact',
    'after the mark, before the bytes': 'the old file\'s identity kept, not exact, the landing named with the copy\'s number, size and birth — they stand: the old bytes',
    'after the bytes, before the final stamp': 'the old file\'s identity kept, not exact, the landing named — the copy\'s facts moved: read as the landing (the new file, its size)',
    'after the final stamp': 'the new file, exact',
  };
  const TABLE = [];
  for (const stop of PLACES) for (const meets of MEETS) {
    const landed = stop === 'after the bytes, before the final stamp' || stop === 'after the final stamp';
    TABLE.push({ stop, meets, stands: landed ? NEW : OLD, record: RECORD[stop], ...expectOf(landed, stop === 'after the final stamp', meets) });
  }
  const named = new Set(TABLE.map((c) => `${c.stop} × ${c.meets}`));
  const missing = PLACES.flatMap((s) => MEETS.map((x) => `${s} × ${x}`)).filter((n) => !named.has(n));
  ok(missing.length === 0 && TABLE.length === 20, `⑴ the table is CLOSED: 4 places a whole landing stops × 5 things the next fetch meets = ${TABLE.length} cells, each walked below on both rungs (a cell with no leg is red by its name)`, missing);
  ok(RULE(TABLE), '⑴ THE RULE in the table: a delta only where the record names the bytes that stand; a refusal for good only where they are not the file\'s');
  const RECORD_OK = {
    'before the mark': (r) => r.sizeExact === true && r.ino === ID.A.ino && !r.landing,
    'after the mark, before the bytes': (r) => r.sizeExact !== true && r.ino === ID.A.ino && !!r.landing && r.landing.ino === ID.B.ino && r.landing.copySize === A.length,
    'after the bytes, before the final stamp': (r) => r.sizeExact !== true && r.ino === ID.A.ino && !!r.landing && r.landing.ino === ID.B.ino,
    'after the final stamp': (r) => r.sizeExact === true && r.ino === ID.B.ino && !r.landing,
  };
  for (const [rung, reach] of [['the slab rung', { slab: true, ssh: false }], ['the ssh rung', { slab: false, ssh: true }]]) {
    const at = reach.slab ? 'slab' : 'ssh';
    for (const cell of TABLE) {
      const r = await scene(HostManager, `one-${at}`, reach, { [at]: cell.stop }, cell.meets);
      ok(r.stands === cell.stands && RECORD_OK[cell.stop](r.rec) && r.does === cell.does && r.reads === cell.reads && bytesOk(cell.does, r),
        `⑴ (${rung}) ${cell.stop} × ${cell.meets}: stand ${r.stands}; the record: ${cell.record}; the next fetch: ${r.does}; a person reads ${r.reads}; the copy after: ${r.afterIs}`, { cell, got: { stands: r.stands, does: r.does, reads: r.reads, log: r.log, afterIs: r.afterIs, rec: r.rec } });
    }
  }
  // THE TWO REDS (r11050): the mark's earlier forms. Neither read the copy's end over again (row B-1309), which sees the splice as well
  const spliceMark = (hm) => {   // cc7ba21e9's mark: the identity dropped before the bytes land, no landing named, nothing read
    hm._landCacheNotExact = async function (metaPath, meta, id) { if (!meta || (meta.sizeExact !== true && meta.ino == null && meta.born == null)) return; const { sizeExact, ino, born, landing, ...rest } = meta; await this._landCacheMeta(metaPath, JSON.stringify(rest), id); };
    hm._resolveLanding = (x) => x; hm._sameAtSeam = () => true;
  };
  const keepMark = (hm) => {   // 4c9d6bb0e's mark: the old identity kept and the landing never read
    hm._landCacheNotExact = async function (metaPath, meta, id) { if (!meta || meta.sizeExact !== true) return; const { sizeExact, landing, ...rest } = meta; await this._landCacheMeta(metaPath, JSON.stringify(rest), id); };
    hm._resolveLanding = (x) => x;
  };
  for (const [rung, reach] of [['the slab rung', { slab: true, ssh: false }], ['the ssh rung', { slab: false, ssh: true }]]) {
    const at = reach.slab ? 'slab' : 'ssh';
    const s = await scene(HostManager, `splice-${at}`, reach, { [at]: 'after the mark, before the bytes' }, 'the new file grown', spliceMark);
    ok(verdictOf(s.stands === OLD && s.does === 'a delta' && s.afterIs === 'NEITHER (a splice)'), `RED ⑴ (${rung}, today's splice — cc7ba21e9's mark): the old bytes under a record that names no file, the new file grown — a DELTA lands the new file's tail on the old bytes, untagged`, s);
    const r = await scene(HostManager, `keep-${at}`, reach, { [at]: 'after the bytes, before the final stamp' }, 'grown past the cap', keepMark);
    ok(verdictOf(r.stands === NEW && r.does === 'the replaced refusal'), `RED ⑴ (${rung}, R2's own scene — the old identity over the landed bytes): the new file's bytes refused for good past the cap as the old file's`, r);
  }
}

console.log('⑵ THE CROSS-RUNG CELLS (r11093): one fetch uses both rungs');
{
  // the first rung (the slab) fails at a place and the fetch falls to the second (ssh), whose own landing then stops at a place of its
  // own. The ruling's «after its bytes» and «after its final stamp failed» are ONE place here (the only write after the bytes is the
  // final stamp, and it failed); «before its mark» (its mark refused) is walked beside them
  const FIRST = ['before the mark', 'after the mark, before the bytes', 'after the bytes, before the final stamp'];
  const CROSS = [];
  for (const first of FIRST) for (const second of PLACES) for (const meets of MEETS) {
    const landed = first === 'after the bytes, before the final stamp' || second === 'after the bytes, before the final stamp' || second === 'after the final stamp';
    CROSS.push({ first, second, meets, stands: landed ? NEW : OLD, ...expectOf(landed, second === 'after the final stamp', meets) });
  }
  const named = new Set(CROSS.map((c) => `${c.first} | ${c.second} | ${c.meets}`));
  const missing = FIRST.flatMap((f) => PLACES.flatMap((s) => MEETS.map((x) => `${f} | ${s} | ${x}`))).filter((n) => !named.has(n));
  ok(missing.length === 0 && CROSS.length === 60, `⑵ the cross-rung table is CLOSED: 3 places the first rung falls × 4 places the second rung's landing stops × 5 next fetches = ${CROSS.length} cells, each walked (a cell with no leg is red by its name)`, missing);
  ok(RULE(CROSS), '⑵ THE RULE across the rungs: a delta only where the record names the bytes that stand; a refusal for good only where they are not the file\'s');
  for (const cell of CROSS) {
    const r = await scene(HostManager, 'cross', { slab: true, ssh: true }, { slab: cell.first, ssh: cell.second }, cell.meets);
    ok(r.stands === cell.stands && r.does === cell.does && r.reads === cell.reads && bytesOk(cell.does, r),
      `⑵ the slab rung ${cell.first}, then the ssh rung ${cell.second} × ${cell.meets}: stand ${r.stands}; the next fetch: ${r.does}; a person reads ${r.reads}; the copy after: ${r.afterIs}`, { cell, got: { stands: r.stands, does: r.does, reads: r.reads, log: r.log, afterIs: r.afterIs, rec: r.rec } });
  }
  // ITS RED: 174471a56 — the record the first rung's mark wrote NOT carried into the second rung (it marks from the record before it)
  const NotCarried = mutantCopies('copy-landing-not-carried', REPO).load('src/hosts.js', [
    ['          meta = (await this._landCacheNotExact(metaPath, meta, id, { ...(fid || {}), size: whole.data.length, copy: copyNow, other: said.replaced === true })) || meta;', '          await this._landCacheNotExact(metaPath, meta, id, { ...(fid || {}), size: whole.data.length, copy: copyNow, other: said.replaced === true });'],
    ['      meta = (await this._landCacheNotExact(metaPath, meta, id, { ...(fidSsh || {}), size: buf.length, copy: copyNowSsh, other: said.replaced === true })) || meta;', '      await this._landCacheNotExact(metaPath, meta, id, { ...(fidSsh || {}), size: buf.length, copy: copyNowSsh, other: said.replaced === true });'],
  ].reduce((t, [a, b]) => editAnchor(t, a, b, 'src/hosts.js'), HSRC), 'not-carried').HostManager;
  const red = await scene(NotCarried, 'cross-red', { slab: true, ssh: true }, { slab: 'after the bytes, before the final stamp', ssh: 'after the mark, before the bytes' }, 'grown past the cap');
  ok(verdictOf(red.stands === NEW && red.does === 'the replaced refusal' && red.reads === TAG), 'RED ⑵ (174471a56 — the first rung\'s mark not carried): the second rung marks the OLD identity over the copy that already holds the new bytes; its landing stops; past the cap the new file\'s own bytes are refused for good, «replaced»', red);
}

console.log('⑶ THE COPY\'s FACTS (r11093 S1): read whole, and never by the number alone');
{
  const R = (meta, c) => HostManager.prototype._resolveLanding.call(null, meta, c);
  const rec = { size: A.length, ino: ID.A.ino, born: ID.A.born, v: 2, landing: { ino: ID.B.ino, born: ID.B.born, size: B.length, copyIno: '7', copySize: A.length, copyBorn: '1111' } };
  const reused = R(rec, { ino: '7', size: B.length, born: '2222' });        // the old copy's number given again to the landed copy
  const reusedSameSize = R({ ...rec, landing: { ...rec.landing, size: A.length } }, { ino: '7', size: A.length, born: '2222' });   // even at one size: its birth
  const stood = R(rec, { ino: '7', size: A.length, born: '1111' });          // every fact the mark wrote still holds: the old bytes
  const wide = R({ ...rec, landing: { ...rec.landing, copyIno: '9007199254740993' } }, { ino: '9007199254740992', size: A.length, born: '1111' });   // past 2^53: two numbers, not one
  ok(reused.ino === ID.B.ino && reused.size === B.length && reusedSameSize.ino === ID.B.ino && stood.ino === ID.A.ino && stood.landingOther === ID.B.ino && wide.ino === ID.B.ino,
    '⑶ a landed copy is never read as the old one by its number alone — a number given again (its size or its birth moved) reads as the landing; every fact still holding reads as the old bytes; two numbers past 2^53 stay two',
    { reused, reusedSameSize, stood, wide });
  // RED: 174471a56's reading — the number alone, as a rounded figure
  const numberAlone = (meta, c) => { const { landing, ...rest } = meta; if (c == null || (landing.copyIno != null && String(Number(c.ino)) === String(Number(landing.copyIno)))) return rest; return { ...rest, ino: landing.ino, size: landing.size }; };
  ok(verdictOf(numberAlone(rec, { ino: '7', size: B.length, born: '2222' }).ino === ID.A.ino && numberAlone({ ...rec, landing: { ...rec.landing, copyIno: '9007199254740993' } }, { ino: '9007199254740992' }).ino === ID.A.ino),
    'RED ⑶ (the number alone, as a rounded figure): the landed copy under a number given again reads as the old bytes, and two numbers past 2^53 read as one');
}

console.log('⑷ NO DELTA BLIND (r11093 S2): a record that knows another file was being landed sends an answer with no identity whole');
{
  const NoBlind = mutantCopies('copy-landing-blind', REPO).load('src/hosts.js', editAnchor(HSRC, '    const blindDelta = (fid) => !fid && !!(meta && meta.landingOther);', '    const blindDelta = () => false;', 'src/hosts.js'), 'blind').HostManager;
  const blind = async (HM, tag, reach, at) => {
    const pre = (hm) => { if (HM === NoBlind) hm._sameAtSeam = () => true; };   // beside the control's own edit: the seam would see it as well (row B-1309)
    const sid = sidOf(), m = machine(), hm = hostOf(HM, tag, m, reach);
    pre(hm);
    const c0 = await hm.fetchTranscript('hk', 'claude', sid);
    m.data = B; m.mtime = 2000; m.id = ID.B;
    const undo = plan(hm, m, { [at]: 'after the mark, before the bytes' });
    try { await hm.fetchTranscript('hk', 'claude', sid); } catch { }
    undo(); hm._hostDownUntil?.clear();
    m.data = Buffer.concat([B, MORE]); m.mtime = 3000; m.noId = true; m.log.length = 0;   // the next answer carries no identity
    try { await hm.fetchTranscript('hk', 'claude', sid); } catch { }
    const after = fs.readFileSync(c0);
    return { log: [...m.log], machine: after.equals(m.data), splice: after.equals(Buffer.concat([A, m.data.subarray(A.length)])) };
  };
  for (const [rung, reach, at] of [['the slab rung', { slab: true, ssh: false }, 'slab'], ['the ssh rung', { slab: false, ssh: true }, 'ssh']]) {
    const g = await blind(HostManager, `blind-${at}`, reach, at);
    ok(g.log.includes('whole') && !g.log.includes('delta') && g.machine, `⑷ (${rung}): the old bytes stand under a record that names a landing of ANOTHER file; the next answer carries no identity — the fetch goes WHOLE, never a delta blind`, g);
    const r = await blind(NoBlind, `blind-red-${at}`, reach, at);
    ok(verdictOf(r.log.includes('delta') && r.splice), `RED ⑷ (${rung}, the record's knowledge dropped): the answer with no identity adds the new file's tail to the old bytes`, r);
  }
}

console.log('⑸ ONE NUMBER, TWO FILES (row B-1309): what a stat says does not prove the file, so a delta is read from the seam on');
{
  // the disk gave the number out again: the birth is told and equal within the second (the hub compares whole seconds), or told by neither; and a stat that says no number either
  const NoSeam = mutantCopies('copy-landing-no-seam', REPO).load('src/hosts.js', editAnchor(HSRC, 'return read.subarray(0, held.length).equals(held);', 'return true;', 'src/hosts.js'), 'no-seam').HostManager;
  const SEAM = Number(/^const SEAM_BYTES = (\d+);/m.exec(HSRC)[1]);
  const twoFiles = async (HM, tag, reach, births, next, cap = false, { noTail = false, noWhole = false, old = A } = {}) => {   // `old` copied; `next` stands at the path at a later time; past `cap` nothing is fetched whole
    const sid = sidOf(), m = machine(), hm = hostOf(HM, tag, m, reach), opts = cap ? { maxBytes: next.length - 1 } : {}, noId = !births;
    m.noId = noId; births = births || [0, 0];
    m.id = { ino: '7777', born: births[0] }; m.data = old;
    const c = await hm.fetchTranscript('hk', 'claude', sid), rec = metaOf(c);
    const first = fs.readFileSync(c).equals(old) && rec.ino === (noId ? undefined : '7777') && (Number(rec.born) || 0) === Math.floor(births[0]);
    m.id = { ino: '7777', born: births[1] }; m.data = next; m.mtime = 2000; m.noTail = noTail; m.noWhole = noWhole; m.log.length = 0;
    let threw = null; try { await hm.fetchTranscript('hk', 'claude', sid, opts); } catch (e) { threw = (e && e.code) || 'threw'; }
    const asks = m.log.join(), note = standsOf(sid);
    m.log.length = 0; if (!threw) await hm.fetchTranscript('hk', 'claude', sid, opts);   // the next look, nothing changed since
    const got = fs.readFileSync(c);
    return `${!first ? 'NOT THE SCENE' : got.equals(next) ? 'the machine\'s file' : got.equals(old) ? OLD : got.equals(Buffer.concat([old, next.subarray(old.length)])) ? 'MIXED' : 'neither'}|${asks}|${threw || '-'}|${note}|${m.log.length}`;
  };
  const CUT = Buffer.concat([body('A', 38), ...Array.from({ length: 6 }, (_, i) => Buffer.from(line('N', i)))]), SHORT = body('A', 8);
  const Together = mutantCopies('copy-landing-together', REPO).load('src/hosts.js', editAnchor(HSRC, 'const seamFirst = async (at) => {', 'const seamFirst = async (at) => { return false;', 'src/hosts.js'), 'together').HostManager;
  // A copied; the file under its number is `next`, and two lines longer at each of the three looks after the first, past the cap: what each look answers, and the bytes asked of the machine
  const looks = async (HM, tag, reach, next, maxBytes, noHead = false) => {
    const sid = sidOf(), m = machine(), hm = hostOf(HM, tag, m, reach), codes = [];
    m.id = { ino: '7777', born: 1000.1 };
    const c = await hm.fetchTranscript('hk', 'claude', sid);
    let grown = 0; m.bytes = 0; m.noHead = noHead;
    for (let i = 0; i < 4; i++) {
      m.data = i ? Buffer.concat([m.data, Buffer.from(line('M', 2 * i) + line('M', 2 * i + 1))]) : next; m.mtime = 2000 + i;
      const held = fs.statSync(c).size; grown += m.data.length - held;
      try { await hm.fetchTranscript('hk', 'claude', sid, { maxBytes }); codes.push('-'); } catch (e) { codes.push((e && e.code) || 'threw'); }
    }
    const got = fs.readFileSync(c);
    return { codes: codes.join(), bytes: m.bytes, grown, stood: got.equals(A), whole: got.equals(m.data), note: standsOf(sid) };
  };
  const SAME = body('B', 40), alike = Buffer.from(A); alike.write('Z', alike.indexOf('file A') + 5);
  const NEXT = [['longer', B, false], ['of the same size', SAME, false], ['longer, past the cap', B, true], ['of the same size, past the cap', SAME, true]];
  ok(A.length > SEAM && SAME.length === A.length && B.length > A.length && !SAME.equals(A) && CUT.length > A.length && !CUT.subarray(0, A.length).equals(A) && SHORT.length < SEAM, '⑸ fixture: the copy is longer than the seam; one new file is as long as the old one, one longer; one is the old one with its last two lines taken out and six written; one copy is shorter than the seam');
  for (const [rung, reach, at] of [['the slab rung', { slab: true, ssh: false }, 'slab'], ['the ssh rung', { slab: false, ssh: true }, 'ssh']]) {
    const zero = at === 'slab' ? 'whole' : 'delta';   // a read from byte 0 on, which the agent's stand-in calls «whole»
    for (const [by, births] of [['its birth equal within the second', [1000.1, 1000.9]], ['no birth told on either side', [0, 0]], ['neither a number nor a birth told', null]]) {
      const g = [], r = [];
      for (const [, next, cap] of NEXT) { g.push(await twoFiles(HostManager, `seam-${at}`, reach, births, next, cap)); r.push(await twoFiles(NoSeam, `seam-red-${at}`, reach, births, next, cap)); }
      ok(g[0] === 'the machine\'s file|delta,whole|-|-|0' && g[1] === g[0], `⑸ (${rung}, ${by}) another file at the path, longer or of the same size: the bytes at the seam are not the copy's, so it is fetched WHOLE, once`, g);
      ok(g[2] === `${OLD}|delta,${zero}|ECOPYREPLACED|large|0` && g[3] === g[2], `⑸ (${rung}, ${by}) past the cap: its first bytes are asked for too, and are not the copy's: the refusal says that the file was replaced or rewritten, and the copy stands as it was`, g);
      ok(verdictOf(r[0] === 'MIXED|delta|-|-|0' && r[2] === 'MIXED|delta,delta|-|-|0' && r[1] === `${OLD}|delta|-|-|0` && r[3] === r[1]), `RED ⑸ (${rung}, ${by}, the seam not compared): the new file's end behind the old one's bytes, or the old bytes kept for the new file, and nothing says so`, r);
    }
    const touched = await twoFiles(HostManager, `touched-${at}`, reach, [1000.1, 1000.1], Buffer.from(A)), touchedCap = await twoFiles(HostManager, `touched-cap-${at}`, reach, [1000.1, 1000.1], Buffer.from(A), true), end = await twoFiles(HostManager, `alike-${at}`, reach, [1000.1, 1000.9], alike);
    ok(touched === 'the machine\'s file|delta|-|-|0' && touchedCap === touched, `⑸ (${rung}) the same file under a new time, under the cap and past it: its seam is read and nothing else, and the next look asks nothing`, { touched, touchedCap });
    // THE FILE'S OWN END WRITTEN ANEW IN PLACE: its last records taken out and the program gone on, the same number and birth. And a copy SHORTER than the seam: all of it is the seam
    const asks = (l) => l.split(',').map((x, i) => (i === 0 && at === 'slab' ? 'whole' : x)).join();   // a copy shorter than the seam is read from byte 0 on, which the agent's stand-in calls «whole»
    const cut = [await twoFiles(HostManager, `cut-${at}`, reach, [1000.1, 1000.1], CUT), await twoFiles(HostManager, `cut-cap-${at}`, reach, [1000.1, 1000.1], CUT, true)];
    const short = [await twoFiles(HostManager, `short-${at}`, reach, [1000.1, 1000.1], B, false, { old: SHORT }), await twoFiles(HostManager, `short-cap-${at}`, reach, [1000.1, 1000.1], B, true, { old: SHORT })];
    const cutR = await twoFiles(NoSeam, `cut-red-${at}`, reach, [1000.1, 1000.1], CUT), shortR = await twoFiles(NoSeam, `short-red-${at}`, reach, [1000.1, 1000.1], B, false, { old: SHORT });
    ok(cut[0] === 'the machine\'s file|delta,whole|-|-|0' && cut[1] === `the machine's file|delta,${zero},${zero},delta|-|-|0`, `⑸ (${rung}) the file's own end written anew in place, the same number and birth: fetched whole; past the cap its end alone (test-copy-end)`, cut);
    ok(short[0] === `the machine's file|${asks('delta,whole')}|-|-|0` && short[1] === `${OLD}|${asks('delta')}|ECOPYREPLACED|large|0`, `⑸ (${rung}) a copy shorter than the seam, another file under its number: every byte of the copy is compared; whole, or past the cap refused`, short);
    ok(verdictOf(cutR === 'MIXED|delta|-|-|0' && shortR === `MIXED|${asks('delta')}|-|-|0`), `RED ⑸ (${rung}, the seam not compared): the two are joined to the old copy`, { cutR, shortR });
    // PAST THE CAP, LOOK AFTER LOOK: the file grows between the looks, and none of that growth is asked for behind other bytes
    const REPLACED = 'ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED', KEPT = body('A', 38).length, TWO = 2 * line('M', 0).length;   // KEPT: the lines of the copy that CUT still has
    {
      const g = await looks(HostManager, `looks-${at}`, reach, B, B.length - 1), r = await looks(Together, `looks-red-${at}`, reach, B, B.length - 1);
      ok(g.codes === REPLACED && g.note === 'large' && g.stood && g.bytes === 8 * SEAM, `⑸ (${rung}, another file) past the cap, four looks: refused each time, the copy as it stood, and ${g.bytes} bytes asked of the machine in all (the seam and the first bytes, four times)`, g);
      ok(verdictOf(r.codes === g.codes && r.bytes === 8 * SEAM + r.grown), `RED ⑸ (${rung}, another file, the seam read in one with the growth): ${r.bytes} bytes for the same four refusals, more at each look`, r);
      const e = await looks(HostManager, `looks-${at}`, reach, CUT, CUT.length - 1);
      ok(e.codes === '-,-,-,-' && e.note === '-' && e.whole && e.bytes === 2 * SEAM + A.length + (SEAM + CUT.length - KEPT) + 3 * (2 * SEAM + TWO), `⑸ (${rung}, its own end written anew) past the cap, four looks: the first one brings the end alone, the others the growth behind the seam, and the copy is the file`, e);
    }
    const far = await looks(HostManager, `far-${at}`, reach, B, 1024), farR = await looks(Together, `far-red-${at}`, reach, B, 1024);
    ok(B.length - A.length > 1024 && far.codes === 'ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED' && far.note === 'large' && far.bytes === 4 * SEAM, `⑸ (${rung}) the growth itself past the cap: the file is still said as replaced or rewritten`, far);
    ok(verdictOf(farR.note !== 'large' && farR.bytes === 0), `RED ⑸ (${rung}, the growth's size weighed first): «too large», or the old copy handed back, and no word that the file is another one`, farR);
    const on = await looks(HostManager, `on-${at}`, reach, Buffer.concat([A, MORE]), A.length - 1);
    ok(on.codes === '-,-,-,-' && on.note === '-' && on.whole && on.bytes === 8 * SEAM + on.grown, `⑸ (${rung}) past the cap, the copy's own file going on: each look asks the seam alone and then the growth behind it, and the copy is the file`, on);
    if (at === 'ssh') {
      // a machine whose `head` knows no `-c`: the seam cannot be read alone, so it is read with the growth and compared there
      const Strict = mutantCopies('copy-landing-strict', REPO).load('src/hosts.js', editAnchor(HSRC, 'catch (e) {   // not read ALONE', 'catch (e) { throw e;   // not read ALONE', 'src/hosts.js'), 'strict').HostManager;
      const Bare = mutantCopies('copy-landing-bare', REPO).load('src/hosts.js', editAnchor(HSRC, 'await endAnew(atEndSsh).catch((e) => { if (!Number.isInteger(e && e.sshEnd) || e.sshEnd === 255) throw e; return false; })', 'await endAnew(atEndSsh)', 'src/hosts.js'), 'bare').HostManager, bare = await looks(Bare, 'plain-head-bare', reach, B, B.length - 1, true);
      const heard = [], warn1 = console.warn; console.warn = (...x) => { heard.push(x.map(String).join(' ')); };
      let plain; try { plain = await looks(HostManager, 'plain-head', reach, Buffer.concat([A, MORE]), A.length - 1, true); } finally { console.warn = warn1; }
      const other = await looks(HostManager, 'plain-head-other', reach, B, B.length - 1, true), strict = await looks(Strict, 'plain-head-red', reach, Buffer.concat([A, MORE]), A.length - 1, true);
      ok(plain.codes === '-,-,-,-' && plain.whole && plain.bytes === 4 * SEAM + plain.grown && other.codes === 'ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED' && other.stood && other.note === 'large' && heard.length === 1 && heard[0].includes('(ssh ended 2)') && !heard[0].includes('illegal'), '⑸ (the ssh rung) past the cap, a machine whose `head` knows no `-c`: the copy goes on, said once in the journal, and another file is refused all the same', { plain, other, heard });
      ok(verdictOf(bare.codes === 'threw,threw,threw,threw' && bare.note !== 'large'), 'RED ⑸ (its end asked for all the same, step B): that machine reads as one that does not answer, and nothing says that the file is another one', bare);
      ok(verdictOf(strict.codes === 'threw,threw,threw,threw' && strict.stood), 'RED ⑸ (the seam read alone or not at all): that machine\'s copies past the cap never grow again', strict);
      // past the cap, the same size, and the seam not read: nothing was to be appended, so the copy is handed back as it stands, unstamped (the next look asks again)
      const Fails = mutantCopies('copy-landing-seam-fails', REPO).load('src/hosts.js', editAnchor(HSRC, 'if (size > maxBytes && size === localSizeSsh && !met && !this._isTerminalFetchError(eDelta)) {', 'if (false) {', 'src/hosts.js'), 'seam-fails').HostManager;
      const lines = [], warn0 = console.warn; console.warn = (...x) => { lines.push(x.map(String).join(' ')); };
      let u, r; try { u = await twoFiles(HostManager, 'unread-ssh', reach, [1000.1, 1000.1], Buffer.from(A), true, { noTail: true }); } finally { console.warn = warn0; }
      r = await twoFiles(Fails, 'unread-red', reach, [1000.1, 1000.1], Buffer.from(A), true, { noTail: true });
      ok(lines.length === 1 && lines[0].includes('(ssh ended 1)') && !lines[0].includes('tail:'), '⑸ (the ssh rung) …and the journal says so in one line for the two looks, by how the read ended and never by its words', lines);
      ok(u === 'the machine\'s file|delta|-|-|1', '⑸ (the ssh rung) past the cap, the same size and the seam not read: the fetch hands back the copy as it stands, and the next look asks again', u);
      ok(verdictOf(/^the machine's file\|delta\|threw\|/.test(r)), 'RED ⑸ (a look that must be answered): the fetch of a whole copy fails', r);
    }
    ok(end === `${OLD}|delta|-|-|0` && A.length - A.indexOf('file A') - 5 > SEAM, `⑸ THE LIMIT (${rung}): a file of the same number and size whose end is the copy's over all of the seam is taken for it`, end);
  }
  // THE AGENT'S ROAD SEES OTHER BYTES AND ITS WHOLE READ IS THEN CUT: the ssh rung goes whole at once, never by a delta over bytes the first rung has seen are not the file's
  const both = { slab: true, ssh: true }, Forgets = mutantCopies('copy-landing-forgets', REPO).load('src/hosts.js', editAnchor(HSRC, 'const otherAtSeam = (size) => { observed.replaced = true; said.replaced = true;', 'const otherAtSeam = (size) => { said.replaced = true;', 'src/hosts.js'), 'forgets').HostManager;
  const across = await twoFiles(HostManager, 'across', both, [1000.1, 1000.1], B, false, { noWhole: true }), acrossR = await twoFiles(Forgets, 'across-red', both, [1000.1, 1000.1], B, false, { noWhole: true });
  ok(across === 'the machine\'s file|delta,whole,whole|-|-|0', '⑸ (both rungs) the agent\'s road sees other bytes at the seam and its whole read is cut: the ssh rung fetches the file whole, and asks no delta', across);
  ok(verdictOf(acrossR === 'the machine\'s file|delta,whole,delta,whole|-|-|0'), 'RED ⑸ (both rungs, what the first rung saw not handed on): the second asks a delta over bytes already seen as another file\'s', acrossR);
}

console.log('⑹ THE SAME CONTENT UNDER ANOTHER NUMBER (row B-1309), past the cap: a file copied back, restored or written out anew goes on from the copy; and a finished file\'s archive');
{
  const without = (name, from, to) => mutantCopies(`copy-landing-${name}`, REPO).load('src/hosts.js', editAnchor(HSRC, from, to, 'src/hosts.js'), name).HostManager;
  const SEAM = Number(/^const SEAM_BYTES = (\d+);/m.exec(HSRC)[1]), L = body('A', 100), END = Buffer.from(line('A', 100) + line('A', 101)), LONG = Buffer.concat([L, END]);
  const at = (buf, words) => { const b = Buffer.from(buf), i = b.indexOf(words); if (i < 0) throw new Error(`the scene has no «${words}»`); b.write('Z', i + 5); return b; };   // one letter of one line is another
  const HEAD = at(LONG, 'file A, line 0 '), MIDDLE = at(LONG, 'file A, line 50 '), TAIL = at(LONG, 'file A, line 99 '), SAMELONG = TAIL.subarray(0, L.length), CUTOFF = L.subarray(0, L.length - 10), K99 = body('A', 99).length;   // K99: the copy's lines before its last one
  ok(L.length > 3 * SEAM && at(L, 'file A, line 50 ').subarray(0, SEAM).equals(L.subarray(0, SEAM)) && MIDDLE.subarray(L.length - SEAM).equals(LONG.subarray(L.length - SEAM)) && !MIDDLE.equals(LONG), '⑹ fixture: the copy is longer than the two pieces asked for, so its middle is in neither');
  // `old` copied; then `next` stands there under another number. Two looks, what each answers and how many bytes it asked of the machine · the copy's word · its record's number
  const again = async (HM, tag, reach, next, { old = L, cap = 1024, id = ID.B, mtime = 2000, was = null, far = null, before = null, between = null } = {}) => {
    const sid = sidOf(), m = machine(), hm = hostOf(HM, tag, m, reach), looks = [];
    Object.assign(m, { data: old }, was || {}); const c = await hm.fetchTranscript('hk', 'claude', sid);
    if (before) { await before(hm, m, sid, c); hm._hostDownUntil?.clear(); }
    Object.assign(m, { data: next, id, mtime }, far || {});
    const stood = fs.readFileSync(c);
    for (let i = 0; i < 2; i++) {
      m.bytes = 0; let said = '-'; try { await hm.fetchTranscript('hk', 'claude', sid, cap ? { maxBytes: cap } : {}); } catch (e) { said = (e && e.code) || 'threw'; }
      looks.push(`${said} ${m.bytes}`); if (between) between(m, c, hm); hm._hostDownUntil?.clear();
    }
    const got = fs.readFileSync(c), rec = metaOf(c);
    return [got.equals(m.data) ? 'the file' : got.equals(stood) ? 'as it stood' : got.equals(Buffer.concat([stood, m.data.subarray(stood.length)])) ? 'its end behind the old bytes' : 'neither', ...looks, standsOf(sid), String(rec.ino) + (rec.landing || rec.landingOther ? ' and a landing' : '')].join('|');
  };
  const REFUSED = (n) => `as it stood|ECOPYREPLACED ${n}|ECOPYREPLACED ${n}|large|5001`, GOES = (n, ino = '5002') => `the file|- ${n}|- 0|-|${ino}`;
  const Refuses = without('refuses', 'const sameAnew = async (remotePath, size, localSize, fid, readAt) => {', 'const sameAnew = async (remotePath, size, localSize, fid, readAt) => { return false;');
  const HeadUnread = without('head-unread', '!(await beginsAlike(localSize, readAt)) || ', ''), EndUnread = without('end-unread', ' || !(await standsThere(seam, localSize - seam.length, readAt))) return false;', ') return false;');
  const Untaken = without('untaken', '      try { await this._landCacheMeta(metaPath, JSON.stringify(meta), id); } catch { }   // not written: this look', '      // this look');
  const AnySize = without('any-size', '=> size > maxBytes && localSize > 0 && size - localSize <= maxBytes', '=> localSize > 0 && size - localSize <= maxBytes'), Shorter = without('shorter', 'if (!(localSize <= size && goesOnFrom(remotePath, size, localSize))) return false;', 'if (!goesOnFrom(remotePath, size, localSize)) return false;'), AnyGrowth = without('any-growth', ' && size - localSize <= maxBytes && !isZstPath(remotePath)', ' && !isZstPath(remotePath)');
  const AnyBytes = without('any-bytes', 'heldStampedBytes(localSize) && cacheUsable(remotePath, size);', 'cacheUsable(remotePath, size);'), AnyPath = without('any-path', 'heldStampedBytes(localSize) && cacheUsable(remotePath, size);', 'heldStampedBytes(localSize);'), Packed = without('packed', 'size - localSize <= maxBytes && !isZstPath(remotePath) && ', 'size - localSize <= maxBytes && ');
  const TwinUnknown = without('twin-unknown', 'const twinHolds = async (remotePath, size, mtime, localSize, readAt) => size > maxBytes', 'const twinHolds = async (remotePath, size, mtime, localSize, readAt) => false && size > maxBytes');
  const TwinExact = without('twin-exact', ' && exactMeta() && meta.size === localSize', ' && meta.size === localSize');
  const TwinLength = without('twin-length', ' && zstPlainLength(await readAt(0, 18)) === localSize;', ';'), TwinTime = without('twin-time', 'meta.size === localSize && meta.mtime === mtime\n', 'meta.size === localSize\n');
  const EVERY_ZERO = without('every-zero', 'more.subarray(-4096).includes(0x00)', 'more.includes(0x00)');
  const ZEROS = { slab: without('zeros-slab', '          else if (hollow(more)) { if (size > maxBytes) throw notYetFull(); grewSlab = false; }\n', ''), ssh: without('zeros-ssh', '          if (hollow(more)) throw notYetFull();   // under', '          // under') };
  const Unwritten = without('unwritten', 'try { await this._landCacheMeta(metaPath, JSON.stringify(meta), id); } catch { }   // not written: this look', 'await this._landCacheMeta(metaPath, JSON.stringify(meta), id);   // not written: this look'), AnyCopy = without('any-copy', ' && cacheBytesOk(meta.remotePath) && zstPlainLength(', ' && zstPlainLength(');
  // an archive's head as RFC 8878 writes it: its descriptor, a window's byte where it is no single piece, a dictionary's number, the length in 1, 2, 4 or 8 bytes; then what stands for its content
  const archive = (descriptor, n) => {
    const w = descriptor >> 6 ? 1 << (descriptor >> 6) : (descriptor >> 5) & 1, len = Buffer.alloc(w);
    if (w === 1) len[0] = n; else if (w === 2) len.writeUInt16LE(n - 256); else if (w === 4) len.writeUInt32LE(n); else if (w === 8) len.writeBigUInt64LE(BigInt(n));
    return Buffer.concat([Buffer.from([0x28, 0xb5, 0x2f, 0xfd, descriptor]), Buffer.alloc((descriptor >> 5) & 1 ? 0 : 1, 0x58), Buffer.alloc([0, 1, 2, 4][descriptor & 3], 7), len, Buffer.alloc(2000, 0xee)]);
  };
  const ZST = { far: { path: machine().path + '.zst' }, mtime: 1000 };   // the archive has the file's own time
  for (const [rung, reach, tag] of [['the slab rung', { slab: true, ssh: false }, 'slab'], ['the ssh rung', { slab: false, ssh: true }, 'ssh']]) {
    const run = (HM, next, o) => again(HM, `anew-${tag}`, reach, next, o);
    const grown = await run(HostManager, LONG), touched = await run(HostManager, L), kept = await run(HostManager, L, { mtime: 1000 }), red = [await run(Refuses, LONG), await run(Refuses, L), await run(Refuses, L, { mtime: 1000 })];
    ok(grown === GOES(4 * SEAM + END.length) && touched === GOES(3 * SEAM) && kept === GOES(2 * SEAM), `⑹ (${rung}) the same content under another number, grown, or as long under a new time, or under its old one: its first ${SEAM} bytes and those at the copy's end are asked for, and it goes on from the copy; the record takes the number, so the next look asks nothing`, { grown, touched, kept });
    ok(verdictOf(red[0] === GOES(2 * SEAM + L.length + END.length) && red.slice(1).every((r) => r === GOES(2 * SEAM + L.length))), `RED ⑹ (${rung}, the two pieces not asked for): the copy's last mebibyte is, and a new copy is written for nothing (test-copy-end's road, which finds no end that differs)`, red);
    const untaken = await run(Untaken, L, { mtime: 1000 });
    ok(verdictOf(untaken === `the file|- ${2 * SEAM}|- ${2 * SEAM}|-|5001`), `RED ⑹ (${rung}, the number not taken into the record): every look asks for the two pieces again`, untaken);
    const head = await run(HostManager, HEAD), tail = await run(HostManager, TAIL), headR = await run(HeadUnread, HEAD), tailR = await run(EndUnread, TAIL);
    ok(head === REFUSED(SEAM) && tail === GOES(3 * SEAM + L.length + LONG.length - K99), `⑹ (${rung}) one letter of another in its first bytes: another file, refused as before, the copy as it stood; in those at the copy's end: that end is fetched alone (test-copy-end)`, { head, tail });
    ok(verdictOf(headR.startsWith('its end behind the old bytes|- ')), `RED ⑹ (${rung}, its beginning not compared): its end is written behind the old bytes`, headR);
    const same = await run(HostManager, SAMELONG, { mtime: 1000 }), sameR = await run(EndUnread, SAMELONG, { mtime: 1000 });
    ok(tailR === tail && same === GOES(3 * SEAM + L.length + L.length - K99), `⑹ (${rung}) …grown, the seam's own rule would find it a step later at the same price; as long and as old as the copy, it is found here alone`, { tail, tailR, same });
    ok(verdictOf(sameR === `as it stood|- ${SEAM}|- 0|-|5002`), `RED ⑹ (${rung}, its end not compared): the record takes the number, and the old copy is the file's from then on`, sameR);
    const middle = await run(HostManager, MIDDLE);
    ok(middle === `its end behind the old bytes|- ${4 * SEAM + END.length}|- 0|-|5002`, `⑹ THE LIMIT (${rung}): a file whose middle alone is another is taken for the same one; that middle is not compared`, middle);
    const less = await run(HostManager, CUTOFF), lessR = await run(Shorter, CUTOFF);
    const LESS = 2 * SEAM + 2 * CUTOFF.length - K99;   // its first bytes, its last mebibyte, what stands behind the last whole line both share
    ok(less === GOES(LESS), `⑹ (${rung}) a file shorter than the copy is never the same content under another number: its end is fetched alone (test-copy-end)`, less);
    ok(verdictOf(lessR === GOES(LESS + SEAM - 10)), `RED ⑹ (${rung}, its length not weighed): the piece at the copy's end is asked for as well, and is not there to be read`, lessR);
    const under = await run(HostManager, LONG, { cap: null }), underR = await run(AnySize, LONG, { cap: null });
    ok(under === GOES(LONG.length), `⑹ (${rung}) under the cap another number is fetched whole, as before`, under);
    ok(verdictOf(underR === GOES(3 * SEAM + END.length)), `RED ⑹ (${rung}, the cap not weighed): the two pieces decide where the whole file could be had`, underR);
    const words = [], back = await run(HostManager, LONG, { id: ID.C, before: async (hm, m, sid) => { Object.assign(m, { data: B, id: ID.B, mtime: 1500 }); try { await hm.fetchTranscript('hk', 'claude', sid, { maxBytes: 1024 }); } catch { } words.push(standsOf(sid)); } });
    ok(words[0] === 'large' && back === GOES(4 * SEAM + END.length, '5003'), `⑹ (${rung}) another file stood there and the first one is put back: the line under its window goes`, { words, back });
    // its length set first, its bytes filled in afterwards: the copy's end stands there, what comes behind it does not yet
    const FILLING = Buffer.concat([L, Buffer.alloc(END.length)]), filled = { between: (m) => { Object.assign(m, { data: LONG, mtime: 2600 }); } }, filling = await run(HostManager, FILLING, filled), fillingR = await run(ZEROS[tag], FILLING, filled);
    ok(filling === `the file|${tag === 'ssh' ? 'EHOLLOW' : '-'} ${4 * SEAM + END.length}|- ${2 * SEAM + END.length}|-|5002`, `⑹ (${rung}) a growth that holds zero bytes is not written whole yet: nothing of it is landed, and the next look has the file`, filling);
    ok(verdictOf(/^neither\|- \d+\|(-|threw) 0\|/.test(fillingR)), `RED ⑹ (${rung}, the zeros landed): the copy holds them for good, and past the cap no look brings the file any more`, fillingR);
    const HOLED = Buffer.concat([L, Buffer.alloc(60), body('A', 140).subarray(L.length)]), holed = await run(HostManager, HOLED, { cap: 8192 }), holedR = await run(EVERY_ZERO, HOLED, { cap: 8192 });
    ok(holed === GOES(4 * SEAM + HOLED.length - L.length) && verdictOf(holedR.startsWith('as it stood|')), `⑹ (${rung}) zero bytes that lines were written behind are the file's own: the copy goes on (its RED, a zero byte anywhere: it never grows again)`, { holed, holedR });
    const fillingUnder = await run(HostManager, FILLING, { ...filled, id: ID.A, cap: null });
    ok(fillingUnder === `the file|- ${SEAM + END.length + FILLING.length}|- ${LONG.length}|-|5001`, `⑹ (${rung}) …under the cap it is read whole, and whole again once it is filled`, fillingUnder);
    const refuses = { before: async (hm) => { const w = hm._landCacheMeta; let n = 0; hm._landCacheMeta = async function (...x) { if (!n++) throw Object.assign(new Error('the disk said no'), { code: 'EIO' }); return w.apply(this, x); }; } }, unwritten = await run(HostManager, LONG, refuses), unwrittenR = await run(Unwritten, LONG, refuses);
    ok(unwritten === GOES(4 * SEAM + END.length) && verdictOf(unwrittenR === `the file|- ${2 * SEAM}|- ${4 * SEAM + END.length}|-|5002`), `⑹ (${rung}) the number could not be written into the record: the look goes on all the same (its RED: it brings nothing, and all is asked again at the next one)`, { unwritten, unwrittenR });
    const foreign = await run(HostManager, LONG, { before: async (hm, m, sid, c) => { fs.appendFileSync(c, line('N', 1)); } });
    ok(foreign === REFUSED(0), `⑹ (${rung}) a copy that grew by another hand than this hub's: refused as before, nothing asked for`, foreign);
    // WHERE NOTHING COULD BE LAID BEHIND THE COPY, nothing is asked and the window is told: grown by more than the cap; a copy with bytes of another hand, though they are the file's; another path; a packed file
    const FAR = body('A', 110), PACKED = archive(0x80, L.length), packed = { old: PACKED, was: { path: ZST.far.path } }, byHand = { before: async (hm, m, sid, c) => { fs.appendFileSync(c, line('A', 100)); } }, moved = { far: { path: machine().path.replace('/-w/', '/-other/') } };
    const no = [await run(HostManager, FAR), await run(HostManager, LONG, byHand), await run(HostManager, LONG, moved), await run(HostManager, PACKED, packed)], noR = [await run(AnyGrowth, FAR), await run(AnyBytes, LONG, byHand), await run(AnyPath, LONG, moved), await run(Packed, PACKED, packed)];
    ok(FAR.length - L.length > 1024 && no.slice(0, 3).every((r) => r === REFUSED(0)) && no[3] === REFUSED(0).replace('as it stood', 'the file'), `⑹ (${rung}) grown by more than the cap; with bytes in the copy that are not this hub's; at another path; a packed file: nothing could be laid behind the copy, so nothing is asked, and the number decides`, no);
    ok(verdictOf(noR.every((r) => /^(as it stood|the file)\|(-|threw) [1-9]\d*\|(-|threw) \d+\|-\|5002$/.test(r))), `RED ⑹ (${rung}, each of the four not weighed): taken for the same one, then it is too large to fetch, and nothing under the window says that the copy stands still`, noR);
    const FEW = body('A', 8), FEWER = Buffer.concat([FEW, Buffer.from(line('A', 8) + line('A', 9))]), few = await run(HostManager, FEWER, { old: FEW }), fewOther = await run(HostManager, at(FEWER, 'file A, line 7 '), { old: FEW });
    ok(FEW.length < SEAM && FEWER.length > 1024 && few === GOES(3 * FEW.length + FEWER.length) && fewOther === REFUSED(FEW.length), `⑹ (${rung}) a copy shorter than one piece is compared whole`, { few, fewOther });
    // its landing under the cap was cut before its bytes; it is past the cap when the hub looks again
    const cut = await run(HostManager, Buffer.concat([LONG, END]), { before: async (hm, m, sid) => { Object.assign(m, { data: LONG, id: ID.B, mtime: 1500 }); const undo = plan(hm, m, { slab: PLACES[1], ssh: PLACES[1] }); try { await hm.fetchTranscript('hk', 'claude', sid); } catch { } undo(); words.push(standsOf(sid)); } });
    ok(words[1] === 'waits' && cut === GOES(4 * SEAM + 2 * END.length), `⑹ (${rung}) a record that names its landing, cut before the bytes: it goes on from the copy, and the record names none`, { words, cut });
    const closed = await run(HostManager, LONG, { far: { unread: true } }), closedR = await run(tag === 'slab' ? without('closed-slab', "if (e && !e.code && /^(?:EACCES|EPERM)\\b/.test(String(e.message))) return Buffer.alloc(0); throw e;", 'throw e;') : without('closed-ssh', "if (e && e.code === 'ESEAMSHORT') return (headWord = false); throw e;", 'throw e;'), LONG, { far: { unread: true } });
    ok(closed === REFUSED(0) && verdictOf(closedR === 'as it stood|- 0|- 0|-|5001'), `⑹ (${rung}) its stat answers and its bytes are refused: the machine did answer, so its number decides (its RED: no answer, look after look, and nothing under the window says that the copy stands still)`, { closed, closedR });
    // THE ARCHIVE
    const twins = []; for (const d of [0x40, 0x60, 0x80, 0xc0, 0x81, 0xe2, 0x83]) twins.push(await run(HostManager, archive(d, L.length), ZST));
    const ONE = Buffer.from(line('A', 0)); twins.push(await run(HostManager, archive(0x20, ONE.length), { ...ZST, old: ONE }));
    ok(ONE.length < 256 && twins.every((t) => t === 'as it stood|- 18|- 18|-|5001'), `⑹ (${rung}) the file packed by its program, past the cap: the archive's own head says how long the file was, in each of its ${twins.length} written forms; the copy holds all of it, stays, and nothing is said`, twins);
    const longer = await run(HostManager, archive(0x80, L.length + 1), ZST), unsaid = await run(HostManager, archive(0x00, 0), ZST), later = await run(HostManager, archive(0x80, L.length), { ...ZST, mtime: 2000 }), small = await run(HostManager, archive(0x80, L.length), { ...ZST, cap: null });
    ok(longer === REFUSED(18) && unsaid === REFUSED(18) && later === REFUSED(0) && small === GOES(archive(0x80, L.length).length), `⑹ (${rung}) an archive of a longer file, one that says no length, one of another time: refused as before; one under the cap is fetched whole`, { longer, unsaid, later, small });
    const open = { ...ZST, before: async (hm, m, sid, c) => { const r = metaOf(c); delete r.sizeExact; fs.writeFileSync(c + '.meta', JSON.stringify(r)); } }, inexact = await run(HostManager, archive(0x80, L.length), open), inexactR = await run(TwinExact, archive(0x80, L.length), open);
    ok(inexact === REFUSED(0) && verdictOf(inexactR === 'as it stood|- 18|- 18|-|5001'), `⑹ (${rung}) a record that does not vouch for the copy's length: the archive is not asked, and the number decides (its RED: taken for all of the file)`, { inexact, inexactR });
    const marked = { ...ZST, id: ID.C, before: async (hm, m, sid) => { Object.assign(m, { data: B, id: ID.B, mtime: 1500 }); try { await hm.fetchTranscript('hk', 'claude', sid, { maxBytes: 1024 }); } catch { } words.push(standsOf(sid)); } }, unmarks = await run(HostManager, archive(0x80, L.length), marked), unmarksR = await run(TwinUnknown, archive(0x80, L.length), marked);
    ok(words.slice(-2).join() === 'large,large' && unmarks === 'as it stood|- 18|- 18|-|5001' && verdictOf(unmarksR === REFUSED(0)), `⑹ (${rung}) a copy that stood still under another file, whose own file is then found packed: the line under its window goes (its RED: it stays for good)`, { unmarks, unmarksR });
    const spoilt = { ...ZST, before: async (hm, m, sid, c) => { const b = fs.readFileSync(c); b.fill(0, b.length - 10); fs.writeFileSync(c, b); } }, bad = await run(HostManager, archive(0x80, L.length), spoilt), badR = await run(AnyCopy, archive(0x80, L.length), spoilt);
    ok(bad === REFUSED(0) && verdictOf(badR === 'as it stood|- 18|- 18|-|5001'), `⑹ (${rung}) a copy of that length whose bytes are not a conversation's: the archive is not asked (its RED: such a copy is taken for all of the file)`, { bad, badR });
    const PACKS = zlib.zstdCompressSync(L), packs = await run(HostManager, PACKS, { ...ZST, cap: 100 });
    ok(PACKS.length > 100 && packs === 'as it stood|- 18|- 18|-|5001', `⑹ (${rung}) an archive a real packer made (node's own, in one piece, which states the length); what Codex' own writes was not read`, { packs, bytes: PACKS.length });
    const twinR = [await run(TwinUnknown, archive(0x80, L.length), ZST), await run(TwinLength, archive(0x80, L.length + 1), ZST), await run(TwinTime, archive(0x80, L.length), { ...ZST, mtime: 2000 })];
    ok(verdictOf(twinR[0] === REFUSED(0) && twinR[1].startsWith('as it stood|- 0|') && twinR[2].startsWith('as it stood|- 18|')), `RED ⑹ (${rung}): the archive not known for what it is: refused for good; its length, or its time, not asked: a copy that lacks the file's last lines is taken for all of it`, twinR);
  }
  // the agent's link is lost under the question, and the ssh rung asks it; its own stat may say no number (what the first rung saw is handed on)
  const both = { slab: true, ssh: true }, Unhanded = without('unhanded', 'if (!observed.replaced && (observed.other || otherFile(fidSsh)) && ', 'if (!observed.replaced && otherFile(fidSsh) && ');
  const over = await again(HostManager, 'anew-both', both, LONG, { far: { noWhole: true } }), mute = await again(HostManager, 'anew-both', both, LONG, { far: { noWhole: true, noSshId: true } }), other = await again(HostManager, 'anew-both', both, HEAD, { far: { noWhole: true, noSshId: true } }), otherR = await again(Unhanded, 'anew-both', both, HEAD, { far: { noWhole: true, noSshId: true } });
  ok(over === GOES(4 * SEAM + END.length) && mute === over && other === REFUSED(SEAM), '⑹ (both rungs) the agent\'s link lost under the question: the ssh rung asks it, also where its stat says no number; another file is refused there', { over, mute, other });
  ok(verdictOf(otherR.startsWith('its end behind the old bytes|- ')), 'RED ⑹ (both rungs, the number the first one saw not handed on): the second compares the seam alone', otherR);
  // …lost right behind the agent's yes, on a machine whose `head` knows no `-c`: what that rung has settled is not asked again. Lost under the archive's question: the number it saw is handed on all the same
  const Again = without('again', 'if (observed.other && await sameAnew(remotePath, size, localSize, fid, readSlab)) observed.other = null;', 'if (observed.other) await sameAnew(remotePath, size, localSize, fid, readSlab);'), Late = without('late', 'if (otherFile(fid)) observed.other = fid;   // handed', '// handed');
  const settled = { far: { reads: 2, noHead: true }, between: (m) => { m.reads = null; } }, once = await again(HostManager, 'anew-both', both, LONG, settled), twice = await again(Again, 'anew-both', both, LONG, settled);
  ok(once === GOES(3 * SEAM + END.length) && verdictOf(twice.startsWith('the file|ECOPYREPLACED ')), '⑹ (both rungs) the link is lost right behind the first rung\'s yes: the second goes on from it (its RED: asked again, and the window says «replaced» of a file just found to be the same)', { once, twice });
  const cutTwin = { mtime: 1000, far: { path: ZST.far.path, noWhole: true, noSshId: true } }, handed = await again(HostManager, 'anew-both', both, archive(0x80, L.length + 1), cutTwin), handedR = await again(Late, 'anew-both', both, archive(0x80, L.length + 1), cutTwin);
  ok(handed === REFUSED(18) && verdictOf(handedR === 'as it stood|threw 18|threw 18|-|5001'), '⑹ (both rungs) the link is lost under the archive\'s question, and it is a longer file\'s: the second rung knows of the other number (its RED: too large, and no word that the copy stands still)', { handed, handedR });
  // ANOTHER FILE PUT THERE UNDER A READ OF SEVERAL PIECES (the agent opens the path anew for each): such a read can hold bytes of both. Its piece is 6000 bytes here
  const pieces = (name, from, to) => mutantCopies(`copy-landing-${name}`, REPO).load('src/hosts.js', editAnchor(from ? editAnchor(HSRC, from, to, 'src/hosts.js') : HSRC, 'const AGENT_PIECE = 4 * 1024 * 1024;', 'const AGENT_PIECE = 6000;', 'src/hosts.js'), name).HostManager;
  ok(/^const AGENT_PIECE = 4 \* 1024 \* 1024;/m.test(HSRC) && /const WCHUNK = 4 \* 1024 \* 1024, /.test(read('src/agentd/agentd.js')), '⑹ the hub\'s word for the agent\'s piece is the agent\'s own (src/agentd/agentd.js WCHUNK)');
  const Pieces = pieces('pieces'), Torn = pieces('torn', 'await oneFileUnder(delta.data.length);', ''), TornWhole = pieces('torn-whole', 'await oneFileUnder(whole.data.length);', '');
  const X = body('A', 140), GREW = X.length - L.length, Y = at(at(X, 'file A, line 105 '), 'file A, line 130 '), V = at(at(X, 'file A, line 20 '), 'file A, line 90 ');
  const under = { id: ID.A, cap: 8192, far: { swap: { piece: 6000, to: { data: Y, id: ID.B, mtime: 2500 } } } }, seen = [], underWhole = { id: ID.B, cap: null, far: { swap: { piece: 6000, to: { data: V, id: ID.C, mtime: 2500 } } }, between: (m, c) => { const b = fs.readFileSync(c); seen.push(b.equals(L) ? 'the old one' : b.equals(V) ? 'the new one' : b.equals(X) ? 'the one between' : 'bytes of two'); } };
  const slab = { slab: true, ssh: false }, tornG = [await again(Pieces, 'torn', slab, X, under), await again(Pieces, 'torn', both, X, under)], tornR = await again(Torn, 'torn', slab, X, under);
  ok(GREW > 5000 && GREW < 8192 && X.length > 8192 && tornG[0] === `the file|- ${2 * SEAM + GREW}|- ${4 * SEAM + GREW}|-|5002` && tornG[1] === `the file|- ${6 * SEAM + 2 * GREW}|- 0|-|5002`, '⑹ past the cap, another file put there under a growth of two pieces: nothing of it is landed; the ssh rung, or the next look, goes on from the copy and has the file', tornG);
  ok(verdictOf(tornR === `neither|- ${2 * SEAM + GREW}|- ${3 * SEAM}|-|5002`), 'RED ⑹ (the number not asked behind the read): bytes of both are landed, the next look finds the new file\'s own end there, and nothing ever says so', tornR);
  const wholeG = [await again(Pieces, 'torn', slab, X, underWhole), await again(Pieces, 'torn', both, X, underWhole)], wholeSeen = seen.splice(0), wholeR = await again(TornWhole, 'torn', slab, X, underWhole);
  ok(wholeG[0] === `the file|- ${X.length}|- ${X.length}|-|5003` && wholeG[1] === `the file|- ${2 * X.length}|- 0|-|5003` && wholeSeen.join() === 'the old one,the new one,the new one,the new one', '⑹ …and under a whole read of several pieces: the old copy stands until one file is had whole', { wholeG, wholeSeen });
  ok(verdictOf(seen[0] === 'bytes of two'), 'RED ⑹ (the number not asked behind the whole read): the copy holds bytes of two files', { wholeR, seen });
  // …and where that read took long: the machine answered the second question, so nobody takes it for silent (a minute in which none of its conversations would be asked for)
  const clock = Date.now; let skew = 0; Date.now = () => clock() + skew;
  const slow = async (HM, next = X, how = under, swap = under.far.swap) => { const silent = []; await again(HM, 'torn', slab, next, { ...how, far: { swap: { ...swap, late: () => { skew += 11000; } } }, between: (m, c, hm) => { silent.push(hm.saidNothing('hk')); } }); return silent.join(); };
  const UNTOLD = ['const r = await word; answered = Date.now(); return r;', 'return word;'];
  const hollow = [Buffer.concat([L, Buffer.alloc(END.length)]), { id: ID.A }, { piece: SEAM, to: {} }];
  let quick, quickR, full, fullR; try { full = await slow(HostManager, ...hollow); fullR = await slow(without('silent-delta', ...UNTOLD), ...hollow); quick = await slow(Pieces); quickR = await slow(pieces('silent', ...UNTOLD)); } finally { Date.now = clock; }
  ok(quick === 'false,false' && verdictOf(quickR === 'true,false'), '⑹ another file put there under a read of eleven seconds: the machine did answer (its RED: it is taken for silent for a minute)', { quick, quickR });
  ok(full === 'false,false' && verdictOf(fullR === 'true,false'), '⑹ …and a growth that ends in zero bytes, eleven seconds under way: the machine did answer (its RED: it is taken for silent for a minute)', { full, fullR });
  // …an old agent counts no read and fills a short one with zeros: it is believed only where the file is what it was
  const shrinks = { mtime: 2000, far: { padded: { to: { data: CUTOFF, mtime: 2600 } } } }, shrunk = await again(HostManager, 'padded', slab, L, shrinks), shrunkR = await again(without('padded', '          await unmovedAfter(r); return r.data;\n        };', '          return r.data;\n        };'), 'padded', slab, L, shrinks);
  const ITS_END = 2 * SEAM + 2 * CUTOFF.length - K99;
  ok(shrunk === `the file|- ${SEAM}|- ${ITS_END}|-|5002` && verdictOf(shrunkR === `as it stood|- ${3 * SEAM + 2 * L.length - K99}|- 0|-|5001`), '⑹ an agent that fills a short read with zeros, on a file that shrank under the question: no answer, and the next look sees what stands there (its RED: it asks on, to the very end, only the zeros in what it brought stop it, and what stands there waits for five minutes)', { shrunk, shrunkR });
  // …a record that names a landing which was cut, and the link lost behind the yes: it names none from then on
  const marks = [], cutLate = (HM) => again(HM, 'cut-late', slab, Buffer.concat([LONG, END]), { far: { reads: 2 }, between: (m, c) => { const r = metaOf(c); marks.push('landingOther' in r || 'landingSeen' in r); m.reads = null; }, before: async (hm, m, sid) => { Object.assign(m, { data: LONG, id: ID.B, mtime: 1500 }); const undo = plan(hm, m, { slab: PLACES[1] }); try { await hm.fetchTranscript('hk', 'claude', sid); } catch { } undo(); } });
  const lateCut = await cutLate(HostManager), lateSeen = marks.splice(0).join(), lateCutR = await cutLate(without('cut-late', 'landingOther: undefined, landingSeen: undefined, ...landedNow(), ...idAfter(fid, true) };\n      try', 'landingSeen: undefined, ...landedNow(), ...idAfter(fid, true) };\n      try'));
  ok(lateCut === `the file|- ${2 * SEAM}|- ${2 * SEAM + 2 * END.length}|-|5002` && lateSeen === 'false,false' && verdictOf(marks.join() === 'true,false'), '⑹ a cut landing named in the record, and the link lost right behind the yes: the record names it no more (its RED: it says that the copy waits for another file)', { lateCut, lateSeen, lateCutR, marks });
  // …where the numbers of that file system are not stable, the read is one file's all the same: at rest its size and its time say so, also where the number is another one once and stays (a number kept for a while there)
  const looksOf = (r) => r.split('|').slice(0, 3).join('|'), restless = { cap: null, far: { restless: 1 } }, calm = looksOf(await again(Pieces, 'torn', slab, X, restless));
  const sees = async (HM, far) => { const stood = []; await again(HM, 'torn', slab, X, { cap: null, far, between: (m, c) => { const b = fs.readFileSync(c); stood.push(b.equals(L) ? 'the old one' : b.equals(X) ? 'the file' : b.equals(V) ? 'the new one' : 'bytes of two'); } }); return stood.join(); };
  const renumbered = () => ({ swap: { piece: 6000, to: { id: { ...ID.B, ino: '9999' } } } }), kept = [await sees(Pieces, renumbered()), await sees(pieces('not-at-rest', 'if (rests || (now &&', 'if ((now &&'), renumbered())];
  ok(calm === `the file|- ${X.length}|- ${X.length}` && kept[0] === 'the file,the file' && verdictOf(kept[1] === 'the old one,the file'), '⑹ a file that has another number at each look, or another one from some look on: a long read of it is landed (its RED, the size and the time not asked: thrown away)', { calm, kept });
  // …also while its turn is still being written: it grows under every read, and each look has what stood there as it began
  const grows = (HM) => { const stood = [], LINE = Buffer.from('{"line":"one more"}\n'); let far = X; const grown = () => ({ piece: 6000, to: { data: far = Buffer.concat([far, LINE]), mtime: 2500 } });
    return again(HM, 'torn', slab, X, { cap: null, far: { restless: 1, swap: grown() }, between: (m, c) => { stood.push(fs.readFileSync(c).length); m.swap = grown(); } }).then(() => stood.map((n) => n - X.length).join()); };
  const grew = await grows(Pieces), grewR = await grows(pieces('restless', '(!numbered(fid, now) || numbered(now, (await look()).id))', '!numbered(fid, now)'));
  ok(grew === '0,20' && verdictOf(grewR === `${L.length - X.length},${L.length - X.length}`), '⑹ …and one that is written to under every read: each look lands what stood there as it began (its RED: nothing of it for as long as the turn writes)', { grew, grewR });
  // …and there too another file that is put in its place under the read is known by its birth
  const newer = () => ({ restless: 1, swap: { piece: 6000, to: { data: V, id: ID.C, mtime: 2500 } } }), births = [await sees(Pieces, newer()), await sees(pieces('any-birth', ' && !born && ', ' && '), newer())];
  ok(births[0] === 'the old one,the new one' && verdictOf(births[1].startsWith('bytes of two')), '⑹ …while another file put there under the read is told by its birth, where the machine says one (its RED: bytes of both are landed)', births);
  // …and a birth the first look could not tell (ssh: the file changed since) is no birth of the old one: told later, it is not another file
  const young = { far: { fresh: true }, between: (m) => { m.fresh = false; } }, told = await again(HostManager, 'anew-young', { slab: false, ssh: true }, LONG, young), toldR = await again(without('young', '...landedNow(), ...idAfter(fid, true) };\n      try', '...landedNow(), ...idAfter(fid, false) };\n      try'), 'anew-young', { slab: false, ssh: true }, LONG, young);
  ok(told === GOES(4 * SEAM + END.length) && verdictOf(toldR === `the file|- ${4 * SEAM + END.length}|- ${2 * SEAM}|-|5002`), '⑹ (the ssh rung) a number told without a birth: the record keeps no birth of the file before, so the next look asks nothing (its RED: asked again)', { told, toldR });
  // the ssh rung's own ways not to read them
  const ssh = { slab: false, ssh: true }, Decides = without('decides', 'if (!Number.isInteger(e && e.sshEnd) || e.sshEnd === 255) {\n', 'if (false) {\n'), Waits = without('waits', 'if (!Number.isInteger(e && e.sshEnd) || e.sshEnd === 255) {\n', 'if (true) {\n');
  const said = [], warn2 = console.warn; console.warn = (...x) => { said.push(x.map(String).join(' ')); };
  const lostLink = { far: { lost: true }, between: (m) => { m.lost = false; } }; let lost; try { lost = await again(HostManager, 'anew-lost', ssh, LONG, lostLink); } finally { console.warn = warn2; }
  ok(said.length === 1 && said[0].includes('(ssh ended 255)') && !said[0].includes('connection'), '⑹ (the ssh rung) …and the journal says so in one line, by how the run ended and never by its words', said);
  const kept2 = [], holds = (HM) => again(HM, 'anew-kept', ssh, LONG, { id: ID.C, far: { lost: true }, between: (m, c) => { kept2.push(standsOf(path.basename(c, '.jsonl'))); m.lost = false; }, before: async (hm, m, sid) => { Object.assign(m, { data: B, id: ID.B, mtime: 1500 }); try { await hm.fetchTranscript('hk', 'claude', sid, { maxBytes: 1024 }); } catch { } } });
  console.warn = () => { }; let holdsR; try { await holds(HostManager); holdsR = [kept2.splice(0).join(), (await holds(without('kept-word', "        said.unanswered = true; return cachePath;\n      }\n      if (observed.other", "        return cachePath;\n      }\n      if (observed.other")), kept2.join())]; } finally { console.warn = warn2; }
  ok(holdsR[0] === 'large,-' && verdictOf(holdsR[1] === '-,-'), '⑹ (the ssh rung) the link breaks under the question of a copy that stood still: the line under its window stays until the question is answered (its RED: gone with no answer)', holdsR);
  const lostR = await again(Decides, 'anew-lost', ssh, LONG, { far: { lost: true } }), plain = await again(HostManager, 'anew-plain', ssh, LONG, { far: { noHead: true } }), plainR = await again(Waits, 'anew-plain', ssh, LONG, { far: { noHead: true } });
  ok(lost === `the file|- 0|- ${4 * SEAM + END.length}|-|5002` && plain === REFUSED(0), '⑹ (the ssh rung) the link breaks under the question: no answer, the copy as it stands, and the next look asks; a machine whose `head` knows no `-c`: not compared, so its number decides', { lost, plain });
  ok(verdictOf(lostR === REFUSED(0) && plainR === 'as it stood|- 0|- 0|-|5001'), 'RED ⑹ (each taken for the other): a broken link says «replaced»; that machine\'s other file is never said to be one', { lostR, plainR });
}

try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
