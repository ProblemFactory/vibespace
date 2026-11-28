#!/usr/bin/env node
// test-store-folder — B-574d, the first landing's cure (主开发 r5778 / r5793 / r5826, lane lg-store-writes). THE FOLDER A STORE WRITES
// INTO IS THE FOLDER IT READ: when a drive or a share is mounted over a data folder after the start (or taken off it), nothing is
// renamed over the files now at that path; the same folder mounted again (another device number) is NEVER refused; the hold lifts by
// itself when the folder is back. FAST, in-process, no mount of any kind: the judgment over RECORDED mount-table lines (PURE), the
// writer's thread over the real fs with its start's reading placed, the writer itself with its own fs's start reading placed.
//   ① THE JUDGMENT (src/store-folder.js), PURE over recorded /proc/self/mountinfo lines: the scene (the empty mount point, then a
//      FUSE / NFS / CIFS mount there: another), THE FALSE REFUSAL (the same share mounted again on another device: the same — NFS,
//      CIFS, rclone), two FUSE remotes at one path (their roots both inode 1: told apart by the source), a tmpfs again (the table cannot
//      tell: another — the named limit), another folder bound from the same disk (its root: another), a subfolder mounted alone (its
//      stores only), the table's escapes; the mount chosen as src/local-index.js mountOf chooses it (parity). REDs: a judgment by the
//      device alone refuses the same share mounted again; a judgment by the folder's own inode calls two FUSE remotes the same
//   ② THE THREAD (src/store-writer-worker.js writeJob, the real fs): another folder ⇒ EFOLDER, the file untouched (a whole write and an
//      append); the same folder on another device ⇒ written, its new device noted; the noted device ⇒ no table read at all. RED: the
//      release's whole write (no folder check) planted back in a copy — it renames over the other folder's file (its plant witnessed)
//   ③ THE WRITER (src/store-writer.js): the scene — the act answered not kept, nothing renamed, the folder's other store HELD BY NAME
//      (never written, «not kept» at once), said ONCE; the false refusal — written; THE LIFT by itself — the owed writes land
// Run: node scripts/test-store-folder.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const SF = require(path.join(REPO, 'src/store-folder.js'));
const LI = require(path.join(REPO, 'src/local-index.js'));
const DIRS = [];
let dirN = 0;
process.on('exit', () => { for (const d of DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* gone */ } } });
const dirOf = (name) => { const d = scratchDir(`sfo-${name}-${++dirN}`); DIRS.push(d); return d; };
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const PLANTS = new Map();
globalThis.__sfoPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const until = async (cond, n = 600) => { for (let i = 0; i < n && !cond(); i++) await new Promise((r) => setTimeout(r, 10)); return cond(); };   // a fact, its ceiling counted

// ── ① THE JUDGMENT over recorded table lines ─────────────────────────────────────────────────────────────────────────────────
console.log('① the judgment over recorded mount-table lines: the same folder mounted again is the same; another folder is not');
const L = (id, dev, root, target, type, source) => `${id} 22 ${dev} ${root} ${target} rw,relatime shared:${id} - ${type} ${source} rw`;
const BASE = ['22 1 8:1 / / rw,relatime shared:1 - ext4 /dev/sda1 rw,errors=remount-ro', L(30, '0:25', '/', '/tmp', 'tmpfs', 'tmpfs')];
const T = (...extra) => [...BASE, ...extra].join('\n') + '\n';
const DIR = '/srv/vs/data';
const TABLES = {
  empty: T(),                                                            // the data folder: an empty mount point on the root disk
  rclone1: T(L(45, '0:52', '/', DIR, 'fuse.rclone', 'gdrive:vs')),
  rclone2: T(L(47, '0:58', '/', DIR, 'fuse.rclone', 'gdrive:vs')),       // THE SAME share mounted again: another device number
  rcloneOther: T(L(48, '0:59', '/', DIR, 'fuse.rclone', 'dropbox:vs')),  // another remote at the path (both FUSE roots: node 1)
  nfs1: T(L(50, '0:60', '/', DIR, 'nfs4', 'nas.local:/export/vs')), nfs2: T(L(51, '0:61', '/', DIR, 'nfs4', 'nas.local:/export/vs')),
  cifs1: T(L(52, '0:62', '/', DIR, 'cifs', '//nas/vs')), cifs2: T(L(53, '0:63', '/', DIR, 'cifs', '//nas/vs')),
  tmpA: T(L(55, '0:70', '/', DIR, 'tmpfs', 'tmpfs')), tmpB: T(L(56, '0:71', '/', DIR, 'tmpfs', 'tmpfs')),
  bindOther: T(L(60, '8:1', '/home/u/other', DIR, 'ext4', '/dev/sda1')),
  subMount: T(L(62, '0:80', '/', DIR + '/channels', 'fuse.sshfs', 'u@host:/ch')),
  spaced: T(L(64, '0:81', '/', '/srv/my\\040data', 'fuse.rclone', 'gdrive:vs')),
};
const id = (t, d = DIR) => SF.identityOf(TABLES[t], d);
const judge = (a, b, d = DIR) => SF.sameFolder(id(a, d), id(b, d));
{
  const scene = judge('empty', 'rclone1'), off = judge('rclone1', 'empty');
  ok(!scene.same && /another file system/.test(scene.why) && !off.same, `① THE SCENE: the folder read on the root disk, then a FUSE drive mounted over it — ANOTHER folder (${scene.why}); and the drive taken off again — another (${off.why})`, { scene, off });
  const again = [['rclone1', 'rclone2'], ['nfs1', 'nfs2'], ['cifs1', 'cifs2']].map(([a, b]) => ({ a, b, v: judge(a, b) }));
  ok(again.every((x) => x.v.same), `① THE FALSE REFUSAL never happens: the SAME share mounted again on another device number is the same folder (rclone 0:52 → 0:58, NFS 0:60 → 0:61, CIFS 0:62 → 0:63)`, again);
  const two = judge('rclone1', 'rcloneOther');
  ok(!two.same && /another drive or share/.test(two.why), `① two FUSE remotes at one path (their roots both node 1 — include/uapi/linux/fuse.h FUSE_ROOT_ID): told apart by the table's source — another (${two.why})`, two);
  const tmp = judge('tmpA', 'tmpB');
  ok(!tmp.same && /cannot tell/.test(tmp.why), `① a tmpfs at the path again: the table cannot tell two apart (its source only repeats its type) — another, the side that never writes over an unread file (the named limit: ${tmp.why})`, tmp);
  const bind = judge('empty', 'bindOther');
  ok(!bind.same && /another folder of that drive/.test(bind.why), `① another folder BOUND there from the same disk: the mount's root inside the file system tells it — another (${bind.why})`, bind);
  const subIn = judge('empty', 'subMount', DIR + '/channels'), subRoot = judge('empty', 'subMount');
  ok(!subIn.same && subRoot.same, `① a subfolder mounted alone (data/channels): ITS stores' folder is another (${subIn.why}), the data folder's own stores are untouched`, { subIn, subRoot });
  const sp = SF.identityOf(TABLES.spaced, '/srv/my data');
  ok(!!sp && sp.type === 'fuse.rclone' && sp.rel === '', '① the table\'s escapes: a mount point with a space (\\040) is found by its real path', sp);
  // parity: the mount chosen is the one src/local-index.js mountOf chooses (the one verdict of the folder's file system)
  const cases = []; for (const [k, t] of Object.entries(TABLES)) for (const d of [DIR, DIR + '/channels', '/tmp/x', '/']) { const a = SF.mountRowOf(SF.parseMountinfo(t), d), b = LI.mountOf(d, t); cases.push({ k, d, same: !!a && !!b && a.target === b.target && a.fstype === b.fstype && a.source === b.source }); }
  ok(cases.length === 52 && cases.every((c) => c.same), `① the mount a folder lives on is the one src/local-index.js mountOf names (${cases.length} table × folder pairs, the later of two at one point)`, cases.filter((c) => !c.same));
  // REDs, on the same recorded lines: the judgments the pages rule out
  const byDevice = (a, b) => SF.mountRowOf(SF.parseMountinfo(TABLES[a]), DIR).dev === SF.mountRowOf(SF.parseMountinfo(TABLES[b]), DIR).dev;
  ok(!byDevice('rclone1', 'rclone2') && !byDevice('nfs1', 'nfs2'), '① RED: a judgment by the DEVICE alone (the trigger taken for the verdict) refuses the same share mounted again — the false refusal (no page promises a network or FUSE device back after a remount)');
  const byRootInode = (a, b) => [a, b].every((t) => /^fuse\./.test(SF.mountRowOf(SF.parseMountinfo(TABLES[t]), DIR).fstype));   // both roots read node 1
  ok(byRootInode('rclone1', 'rcloneOther') && !two.same, '① RED: a judgment by the folder\'s own inode calls two FUSE remotes the same (both roots read 1) — it would write one remote\'s memory over the other\'s files');
}

// ── ② THE THREAD ────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('② the writer\'s thread: another folder refused (EFOLDER), the same folder on another device written, the noted device no lookup');
const LINUX = process.platform === 'linux' && fs.existsSync('/proc/self/mountinfo');
if (!LINUX) console.log(`  ⊘ SKIP: ② and ③ — NOT JUDGED: no kernel mount table on ${process.platform} (the judgment there is the named limit: a changed device holds)`);
else {
  const WK = require(path.join(REPO, 'src/store-writer-worker.js'));
  const d = dirOf('wj'), F = path.join(d, 'x.json'), J = path.join(d, 'j.ndjson');
  const realDev = String(fs.statSync(d, { bigint: true }).dev), realId = SF.identityOf(fs.readFileSync('/proc/self/mountinfo', 'utf8'), d);
  const OTHER = { type: 'fuse.rclone', source: 'gdrive:vs', root: '/', rel: '' };   // the folder the start read: another file system than the one there now
  const job = (folder, extra = {}) => ({ file: F, tmp: F + '.tmp-t', parts: ['NEW'], mode: null, makeDir: false, rotateAt: 0, append: false, exclusive: false, ownOnly: false, own: null, folder, ...extra });
  const tryJob = (m, fsx = fs) => { try { return { r: WK.writeJob(m, fsx) }; } catch (e) { try { fs.rmSync(m.tmp, { force: true }); } catch { } return { e }; } };   // the caller removes the temp (serve's road)
  fs.writeFileSync(F, 'OLD'); fs.writeFileSync(J, 'l0\n');
  const a = tryJob(job({ dir: d, dev: '1', id: OTHER }));
  ok(!!a.e && a.e.code === 'EFOLDER' && read(F) === 'OLD' && !fs.existsSync(F + '.tmp-t'), `② ANOTHER folder at the path (the start read a ${OTHER.type} share; the thread finds ${realId && realId.type}): EFOLDER, the file untouched, no temp left (${a.e && a.e.message})`, { e: a.e && a.e.code, file: read(F) });
  const ap = tryJob(job({ dir: d, dev: '1', id: OTHER }, { file: J, tmp: J + '.tmp-t', append: true, parts: ['l1\n'] }));
  ok(!!ap.e && ap.e.code === 'EFOLDER' && read(J) === 'l0\n', '② …an APPEND there too: refused before a byte, the file as it was', { e: ap.e && ap.e.code, file: read(J) });
  // the same folder: the table the thread reads is PLACED (its own hook, fs.readMountinfo) — an NFS export mounted at the folder, as the
  // start read it (the kit's scratch is overlay or tmpfs, whose real table cannot tell two folders apart: the named limit)
  const NFS_AT = [...BASE, L(50, '0:60', '/', d, 'nfs4', 'nas.local:/export/vs')].join('\n') + '\n';
  let seen = 0; const placedTable = Object.assign(Object.create(fs), { readMountinfo: () => { seen++; return NFS_AT; } });
  const m2 = job({ dir: d, dev: '1', id: SF.identityOf(NFS_AT, d) }), b = tryJob(m2, placedTable);
  ok(!b.e && read(F) === 'NEW' && m2.folderDev === realDev && seen === 1, `② THE SAME folder on another device (the start read an NFS export there on device 1; the thread finds device ${realDev} and the same export in the table, read once): WRITTEN, its new device noted`, { e: b.e && b.e.code, folderDev: m2.folderDev, seen });
  let looks = 0; const counted = Object.assign(Object.create(fs), { readMountinfo: () => { looks++; return fs.readFileSync('/proc/self/mountinfo', 'utf8'); } });
  fs.writeFileSync(F, 'OLD'); const c = tryJob(job({ dir: d, dev: realDev, id: OTHER }, { parts: ['NEW2'] }), counted);
  ok(!c.e && read(F) === 'NEW2' && looks === 0, `② the noted device: written with NO table read (${looks}) — the check costs nothing on a write whose device is the one read`, { e: c.e && c.e.code, looks });
  // RED: the release's whole write planted back (no folder check), its site marking itself
  const NEW = "  if (!err) { try { folderCheck(fs, m, fd); } catch (e) { err = e; } }   // B-574d: the folder it renames into is the folder its store read (EFOLDER: nothing renamed)";
  const WX = asModule('src/store-writer-worker.js', anchored(fs.readFileSync(path.join(REPO, 'src/store-writer-worker.js'), 'utf8'), NEW, "  if (!err) { globalThis.__sfoPlant && globalThis.__sfoPlant('W'); }   // the release's whole write: no folder check", 'the release whole write'));
  PLANTS.clear(); fs.writeFileSync(F, 'OLD');
  let rx = null; try { WX.writeJob(job({ dir: d, dev: '1', id: OTHER }), fs); } catch (e) { rx = e; }
  redIf((PLANTS.get('W') || 0) > 0, `the copy's planted write ran ${PLANTS.get('W') || 0} time(s)`, !rx && read(F) === 'NEW', '② RED: the release\'s whole write (no folder check) renames over the file of ANOTHER folder at the path', { e: rx && rx.code, file: read(F) });
}

// ── ③ THE WRITER ────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ the writer: the folder refused — every store in it held by name, said once; the same folder written; the lift by itself');
if (LINUX) {
  const SW = require(path.join(REPO, 'src/store-writer.js'));
  // the writer's OWN fs: its start reading and its looks answer a PLACED device and table for the folder; the thread reads the real ones
  // (fs.promises is a getter on the module: the placed fs is a Proxy that answers its own `promises`, every other name the real fs's)
  const placedFs = (dir, placed) => { const pp = Object.assign(Object.create(fs.promises), {
    stat: (p, o) => (placed.dev != null && path.resolve(String(p)) === dir ? Promise.resolve({ dev: BigInt(placed.dev) }) : fs.promises.stat(p, o)),
    readFile: (p, o) => (p === '/proc/self/mountinfo' && placed.table != null ? Promise.resolve(placed.table) : fs.promises.readFile(p, o)) });
    return new Proxy(fs, { get: (t, k) => (k === 'promises' ? pp : t[k]) }); };
  const quiet = (lines) => ({ warn: (l) => lines.push(String(l)), log: () => { }, error: () => { } });
  {
    const d = dirOf('sw'), A = path.join(d, 'a.json'), B = path.join(d, 'b.json'); fs.writeFileSync(A, 'A0'); fs.writeFileSync(B, 'B0');
    const realDev = String(fs.statSync(d, { bigint: true }).dev);
    const placed = { dev: '1', table: [...BASE, L(45, '0:52', '/', d, 'fuse.rclone', 'gdrive:vs')].join('\n') + '\n' };   // the start read an rclone share there
    const lines = [], w = SW.create({ fs: placedFs(d, placed), log: quiet(lines), folderLookMs: 30 });
    try {
      await w.noteRead(A);   // the store's first read: the folder's device and identity, read now
      const START = placed.table; placed.table = null;   // from here the writer's looks read the REAL table: another folder there
      w.dirty(A, { name: 'a.write', produce: () => 'A1' });
      const okA = await w.durable(A, { timeoutMs: 30000 });
      const why = w.whyNotDurable(A);
      ok(okA === false && read(A) === 'A0' && !!why && why.code === 'EFOLDER', `③ THE SCENE: the folder at the path is another (the start read an rclone share; the real folder is there now) — the act answered NOT KEPT, nothing renamed over a.json (${why && why.code})`, { okA, file: read(A), why });
      w.dirty(B, { name: 'b.write', produce: () => 'B1' });
      const okB = await w.durable(B, { timeoutMs: 30000 }), rowB = w.stats().find((r) => r.file === B) || {};
      ok(okB === false && read(B) === 'B0' && rowB.writes === 0 && rowB.dirty === true && (w.whyNotDurable(B) || {}).code === 'EFOLDER', '③ …the folder\'s OTHER store is HELD BY NAME: never written there (0 writes), its change kept owed, its act «not kept» at once', { okB, rowB, file: read(B) });
      const said = lines.filter((l) => /is not the folder the hub read at its start/.test(l));
      ok(said.length === 1 && !said[0].includes('gdrive'), `③ said ONCE, the folder named and never the mount's source: «${(said[0] || '').slice(0, 160)}»`, lines);
      // THE LIFT BY ITSELF: the folder at the path is again the one read (the look reads the same four, and the device the thread finds)
      placed.table = START; placed.dev = realDev;
      const landed = await until(() => read(A) === 'A1' && read(B) === 'B1');
      ok(landed && lines.some((l) => /is again the folder the hub read at its start — the writes owed there go on \(2 stores\)/.test(l)), '③ THE LIFT by itself: the same four again — the owed writes of both stores landed, said', { a: read(A), b: read(B), lines });
    } finally { w.stop(); }
  }
  const dS = dirOf('same'), realS = SF.identityOf(fs.readFileSync('/proc/self/mountinfo', 'utf8'), dS);
  if (!realS || SF.namesNothing(realS)) console.log(`  ⊘ SKIP: ③ the false refusal at the writer over the REAL table — NOT JUDGED: this machine's scratch is on ${realS ? realS.type : 'no mount'}, whose table names no folder (② judged it over a placed table)`);
  else {
    const d = dS, A = path.join(d, 'a.json'); fs.writeFileSync(A, 'A0');
    const placed = { dev: '1', table: null };   // the start read THIS folder (the real table), on a device the thread no longer finds
    const lines = [], w = SW.create({ fs: placedFs(d, placed), log: quiet(lines), folderLookMs: 30 });
    try {
      await w.noteRead(A);
      w.dirty(A, { name: 'a.write', produce: () => 'A1' });
      const okA = await w.durable(A, { timeoutMs: 30000 });
      ok(okA === true && read(A) === 'A1' && !lines.some((l) => /not the folder/.test(l)), '③ THE FALSE REFUSAL never happens at the writer: the same folder on another device — written, nothing said', { okA, file: read(A), lines });
    } finally { w.stop(); }
  }
}

report();
