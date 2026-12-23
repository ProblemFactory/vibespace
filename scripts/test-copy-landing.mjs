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
//      first (the bytes counted), and a file of the same size whose seam cannot be read leaves the copy as it stood, said by its code
// In every cell a person reads the window with the line that the copy stands still (row B-1309, src/copy-stands.js) or without; the copy after the next fetch is the machine's
// file whole or the bytes that stood — never a splice. Each leg with its red. In process: a made-up machine in memory answers both
// rungs (the agent's stat and read; the ssh probe, tail and cat); no child process, no wait.
import './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
const machine = () => ({ path: '/home/u/.claude/projects/-w/k.jsonl', data: A, mtime: 1000, id: ID.A, away: false, log: [], rung: null, noId: false, noTail: false, noWhole: false, noHead: false, bytes: 0 });
const hostOf = (HM, tag, m, { slab = true, ssh = true } = {}) => {
  const hm = new HM({ dataDir: dirOf(tag) });
  hm._state.hosts.push(slab ? { id: 'hk', name: 'K', transport: 'dial' } : { id: 'hk', name: 'K' });
  hm._ssh = async (h, cmd) => {
    if (!ssh || m.away) throw refused();
    if (/^cat |; cat "\$f"' sh /.test(cmd)) { m.log.push('whole'); m.rung = 'ssh'; m.bytes += m.data.length; return m.data; }
    const tl = /^tail -c \+(\d+) /.exec(cmd) || /tail -c \+"\$2" "\$f"(?: \| head -c "\$3")?' sh '[^']*' '(\d+)'(?: '(\d+)')?/.exec(cmd); if (tl) { m.log.push('delta'); m.rung = 'ssh'; if (m.noTail) throw Object.assign(new Error('tail: the file could not be read'), { killed: false, signal: null, sshEnd: 1 }); if (m.noHead && tl[2]) throw Object.assign(new Error('head: illegal option -- c'), { killed: false, signal: null, sshEnd: 2 }); const at = Number(tl[1]) - 1, got = m.data.subarray(at, tl[2] ? at + Number(tl[2]) : m.data.length); m.bytes += got.length; return got; }
    return Buffer.from(`${m.data.length} ${m.mtime}\n${m.path}\n${m.noId ? '' : `${m.id.ino} ${Math.floor(m.id.born)} ${Math.floor(m.id.born) + 100}`}\n`);
  };
  if (slab) hm.deviceBounded = async () => { if (m.away) throw new Error('the machine does not answer'); return {
    runCmd: async () => ({ stdout: m.path + '\n', stderr: '', code: 0 }),
    fsStat: async () => ({ ok: true, stat: { size: m.data.length, mtimeMs: m.mtime * 1000, isDir: false, mode: 33188, link: false, ...(m.noId ? {} : { ino: m.id.ino, born: m.id.born * 1000 }) } }),
    fsReadRange: async (q, off, len) => { m.log.push(off === 0 ? 'whole' : 'delta'); m.rung = 'slab'; if (off === 0 && m.noWhole) throw new Error('the read was cut'); const got = m.data.subarray(off, off + len); m.bytes += got.length; return { data: got, counted: true }; },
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
  const Together = mutantCopies('copy-landing-together', REPO).load('src/hosts.js', editAnchor(HSRC, 'const seamFirst = async (size, localSize, readAt) => {', 'const seamFirst = async (size, localSize, readAt) => { return;', 'src/hosts.js'), 'together').HostManager;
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
    for (const [by, births] of [['its birth equal within the second', [1000.1, 1000.9]], ['no birth told on either side', [0, 0]], ['neither a number nor a birth told', null]]) {
      const g = [], r = [];
      for (const [, next, cap] of NEXT) { g.push(await twoFiles(HostManager, `seam-${at}`, reach, births, next, cap)); r.push(await twoFiles(NoSeam, `seam-red-${at}`, reach, births, next, cap)); }
      ok(g[0] === 'the machine\'s file|delta,whole|-|-|0' && g[1] === g[0], `⑸ (${rung}, ${by}) another file at the path, longer or of the same size: the bytes at the seam are not the copy's, so it is fetched WHOLE, once`, g);
      ok(g[2] === `${OLD}|delta|ECOPYREPLACED|large|0` && g[3] === g[2], `⑸ (${rung}, ${by}) past the cap: the refusal says that the file was replaced or rewritten, and the copy stands as it was`, g);
      ok(verdictOf(r[0] === 'MIXED|delta|-|-|0' && r[2] === 'MIXED|delta,delta|-|-|0' && r[1] === `${OLD}|delta|-|-|0` && r[3] === r[1]), `RED ⑸ (${rung}, ${by}, the seam not compared): the new file's end behind the old one's bytes, or the old bytes kept for the new file, and nothing says so`, r);
    }
    const touched = await twoFiles(HostManager, `touched-${at}`, reach, [1000.1, 1000.1], Buffer.from(A)), touchedCap = await twoFiles(HostManager, `touched-cap-${at}`, reach, [1000.1, 1000.1], Buffer.from(A), true), end = await twoFiles(HostManager, `alike-${at}`, reach, [1000.1, 1000.9], alike);
    ok(touched === 'the machine\'s file|delta|-|-|0' && touchedCap === touched, `⑸ (${rung}) the same file under a new time, under the cap and past it: its seam is read and nothing else, and the next look asks nothing`, { touched, touchedCap });
    // THE FILE'S OWN END WRITTEN ANEW IN PLACE: its last records taken out and the program gone on, the same number and birth. And a copy SHORTER than the seam: all of it is the seam
    const asks = (l) => l.split(',').map((x, i) => (i === 0 && at === 'slab' ? 'whole' : x)).join();   // a copy shorter than the seam is read from byte 0 on, which the agent's stand-in calls «whole»
    const cut = [await twoFiles(HostManager, `cut-${at}`, reach, [1000.1, 1000.1], CUT), await twoFiles(HostManager, `cut-cap-${at}`, reach, [1000.1, 1000.1], CUT, true)];
    const short = [await twoFiles(HostManager, `short-${at}`, reach, [1000.1, 1000.1], B, false, { old: SHORT }), await twoFiles(HostManager, `short-cap-${at}`, reach, [1000.1, 1000.1], B, true, { old: SHORT })];
    const cutR = await twoFiles(NoSeam, `cut-red-${at}`, reach, [1000.1, 1000.1], CUT), shortR = await twoFiles(NoSeam, `short-red-${at}`, reach, [1000.1, 1000.1], B, false, { old: SHORT });
    ok(cut[0] === 'the machine\'s file|delta,whole|-|-|0' && cut[1] === `${OLD}|delta|ECOPYREPLACED|large|0`, `⑸ (${rung}) the file's own end written anew in place, the same number and birth: fetched whole; past the cap refused, the copy as it stood`, cut);
    ok(short[0] === `the machine's file|${asks('delta,whole')}|-|-|0` && short[1] === `${OLD}|${asks('delta')}|ECOPYREPLACED|large|0`, `⑸ (${rung}) a copy shorter than the seam, another file under its number: every byte of the copy is compared; whole, or past the cap refused`, short);
    ok(verdictOf(cutR === 'MIXED|delta|-|-|0' && shortR === `MIXED|${asks('delta')}|-|-|0`), `RED ⑸ (${rung}, the seam not compared): the two are joined to the old copy`, { cutR, shortR });
    // PAST THE CAP, LOOK AFTER LOOK: the file grows between the looks, and none of that growth is asked for behind other bytes
    for (const [what, next] of [['another file', B], ['its own end written anew', CUT]]) {
      const g = await looks(HostManager, `looks-${at}`, reach, next, next.length - 1), r = await looks(Together, `looks-red-${at}`, reach, next, next.length - 1);
      ok(g.codes === 'ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED' && g.note === 'large' && g.stood && g.bytes === 4 * SEAM, `⑸ (${rung}, ${what}) past the cap, four looks: refused each time, the copy as it stood, and ${g.bytes} bytes asked of the machine in all (the seam alone, four times)`, g);
      ok(verdictOf(r.codes === g.codes && r.bytes === 4 * SEAM + r.grown), `RED ⑸ (${rung}, ${what}, the seam read in one with the growth): ${r.bytes} bytes for the same four refusals`, r);
    }
    const far = await looks(HostManager, `far-${at}`, reach, B, 1024), farR = await looks(Together, `far-red-${at}`, reach, B, 1024);
    ok(B.length - A.length > 1024 && far.codes === 'ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED' && far.note === 'large' && far.bytes === 4 * SEAM, `⑸ (${rung}) the growth itself past the cap: the file is still said as replaced or rewritten`, far);
    ok(verdictOf(farR.note !== 'large' && farR.bytes === 0), `RED ⑸ (${rung}, the growth's size weighed first): «too large», or the old copy handed back, and no word that the file is another one`, farR);
    const on = await looks(HostManager, `on-${at}`, reach, Buffer.concat([A, MORE]), A.length - 1);
    ok(on.codes === '-,-,-,-' && on.note === '-' && on.whole && on.bytes === 8 * SEAM + on.grown, `⑸ (${rung}) past the cap, the copy's own file going on: each look asks the seam alone and then the growth behind it, and the copy is the file`, on);
    if (at === 'ssh') {
      // a machine whose `head` knows no `-c`: the seam cannot be read alone, so it is read with the growth and compared there
      const Strict = mutantCopies('copy-landing-strict', REPO).load('src/hosts.js', editAnchor(HSRC, 'catch (e) {   // not read ALONE', 'catch (e) { throw e;   // not read ALONE', 'src/hosts.js'), 'strict').HostManager;
      const heard = [], warn1 = console.warn; console.warn = (...x) => { heard.push(x.map(String).join(' ')); };
      let plain; try { plain = await looks(HostManager, 'plain-head', reach, Buffer.concat([A, MORE]), A.length - 1, true); } finally { console.warn = warn1; }
      const other = await looks(HostManager, 'plain-head-other', reach, B, B.length - 1, true), strict = await looks(Strict, 'plain-head-red', reach, Buffer.concat([A, MORE]), A.length - 1, true);
      ok(plain.codes === '-,-,-,-' && plain.whole && plain.bytes === 4 * SEAM + plain.grown && other.codes === 'ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED,ECOPYREPLACED' && other.stood && other.note === 'large' && heard.length === 1 && heard[0].includes('(ssh ended 2)') && !heard[0].includes('illegal'), '⑸ (the ssh rung) past the cap, a machine whose `head` knows no `-c`: the copy goes on, said once in the journal, and another file is refused all the same', { plain, other, heard });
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

try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
