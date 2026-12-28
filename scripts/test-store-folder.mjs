#!/usr/bin/env node
// test-store-folder — B-574d, the first landing's cure (主开发 r5778 / r5793 / r5826, lane lg-store-writes). THE FOLDER A STORE WRITES
// INTO IS THE FOLDER IT READ: when a drive or a share is mounted over a data folder after the start (or taken off it), nothing is
// renamed over the files now at that path; the same folder mounted again (another device number) is NEVER refused; the hold lifts by
// itself when the folder is back. FAST, in-process, no mount of any kind: the judgment over mount-table lines TYPED TO THE FORM OF
// proc_pid_mountinfo(5) through one template (no line of a real machine's table enters the tree) (PURE), the
// writer's thread over the real fs with its start's reading placed, the writer itself with its own fs's start reading placed.
//   ① THE JUDGMENT (src/store-folder.js), PURE over lines typed to the form of /proc/self/mountinfo: the scene (the empty mount point, then a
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
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`NOTE ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read (${witness}; 主开发 r5135 law 1)`); return true; };
const until = async (cond, n = 600) => { for (let i = 0; i < n && !cond(); i++) await new Promise((r) => setTimeout(r, 10)); return cond(); };   // a fact, its ceiling counted

// ── ① THE JUDGMENT over table lines typed to the form of proc_pid_mountinfo(5) ─────────────────────────────────────────────────
console.log('① the judgment over mount-table lines typed to the manual page\'s form: the same folder mounted again is the same; another folder is not');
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
    readFile: (p, o) => (p === '/proc/self/mountinfo' && placed.table != null ? Promise.resolve(placed.table) : fs.promises.readFile(p, o)),
    realpath: (p) => (path.resolve(String(p)) === dir ? Promise.resolve(dir) : fs.promises.realpath(p)) });   // r5999 (b): the folder resolved once (here: itself)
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
  // ── ④ r5999 (主开发): A REFUSED FOLDER IS REFUSED ON EVERY ROAD, and the smalls (a)–(g) ─────────────────────────────────────────
  console.log('④ r5999: a refused folder on every road (a synchronous flush, the exit, a job parked before it); one look; a link; the main thread; a folder found later; a file gone again; the words');
  const X = {"folderMsgNew": "  const folderMsg = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; if (!f) return null; return { dir: f.dir, real: f.real, dev: f.dev, id: f.id }; };", "folderMsgTip": "  const folderMsg = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; return f && f.dev != null && !f.refused ? { dir: f.dir, real: f.real, dev: f.dev, id: f.id } : null; };", "wantNew": "    const want = (s) => asked(s) && !folderHeld(s);\n    for (const s of stores.values()) if (asked(s) && folderHeld(s)) left.push({ name: s.name, file: s.file, why: heldWhy(s) });", "wantTip": "    const want = (s) => { globalThis.__sfoPlant && globalThis.__sfoPlant('M1'); return asked(s); };", "parkedNew": "      if (folderHeld(j.s)) { if (!left.some((x) => x.file === j.s.file)) left.push({ name: j.s.name, file: j.s.file, why: heldWhy(j.s) }); continue; }   // r5999 M1: kept parked, never written here\n", "stepNew": "    while (l.parked.length && folderHeld(l.parked[0].s)) { const j = l.parked.shift(); folderRefused(j.s, j.since, folderErr(j.s)); }   // r5999 M1: a job PARKED before its folder was refused is never posted — its store owed, as any refused job's\n", "stepTip": "    if (l.parked.length) globalThis.__sfoPlant && globalThis.__sfoPlant('P');\n", "lookNew": "  // r5999 (a) (主开发 r5061): AT MOST ONE LOOK IS OUT, FOR ALL FOLDERS — one timer, one look in flight, its folders' stats one at a\n  // time (a share that HANGS holds one pool thread, never one a folder); a look not answered is never asked again while it is out\n  let lookT = null, lookOut = false;\n  function folderLookSoon() { if (lookT || lookOut || stopped) return; lookT = setTimeout(() => { lookT = null; folderLook(); }, FOLDER_LOOK_MS); lookT.unref?.(); }\n  function folderLook() {\n    if (stopped || lookOut) return;\n    const refused = [...folders.values()].filter((f) => f.refused);\n    if (!refused.length) return;\n    const P2 = fsp();\n    lookOut = true;\n    (async () => {\n      if (!P2) return;\n      const text = await P2.readFile('/proc/self/mountinfo', 'utf8').then((t) => t, () => null);\n      let lifted = 0, n = 0, one = null;\n      for (const f of refused) {\n        if (!f.refused || stopped) continue;\n        const dev = await P2.stat(f.dir, { bigint: true }).then((st) => String(st.dev), () => null);\n        if (!f.refused || stopped) continue;\n        const v = dev == null ? { same: false } : !f.id ? { same: dev === String(f.dev) } : SF.sameFolder(f.id, text == null ? null : SF.identityOf(text, f.real || f.dir));\n        if (!v.same) continue;\n        f.refused = null; f.dev = dev; lifted++; one = f;\n        let k = 0; for (const x of stores.values()) if (x.dir === f.dir && x.notDurable && x.notDurable.code === 'EFOLDER') { x.notDurable = null; if (x.dirty) k++; }\n        n += k;\n        folderHook('lifted', f, { stores: k });\n      }\n      if (lifted) {\n        const still = [...folders.values()].filter((x) => x.refused).length;\n        say(lifted === 1 ? `[store-write] ${one.dir} is again the folder the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})${still ? `; ${still} folder${still === 1 ? '' : 's'} still held` : ''}`\n          : `[store-write] ${lifted} folders are again the folders the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})${still ? `; ${still} folder${still === 1 ? '' : 's'} still held` : ''}`);\n        schedule();\n      }\n    })().catch(() => { }).finally(() => { lookOut = false; if ([...folders.values()].some((x) => x.refused)) folderLookSoon(); });\n  }\n", "lookTip": "  function folderLookSoon(f) { if (f.lookT || stopped) return; f.lookT = setTimeout(() => { f.lookT = null; folderLook(f); }, FOLDER_LOOK_MS); f.lookT.unref?.(); }\n  function folderLook(f) {\n    globalThis.__sfoPlant && globalThis.__sfoPlant('A');\n    if (!f.refused || stopped) return;\n    lookAt(f).then(([dev, text]) => {\n      if (!f.refused) return;\n      const v = dev == null ? { same: false } : !f.id ? { same: dev === String(f.dev) } : SF.sameFolder(f.id, text == null ? null : SF.identityOf(text, f.dir));\n      if (!v.same) { folderLookSoon(f); return; }\n      f.refused = null; f.dev = dev;\n      let n = 0; for (const x of stores.values()) if (x.dir === f.dir && x.notDurable && x.notDurable.code === 'EFOLDER') { x.notDurable = null; if (x.dirty) n++; }\n      say(`[store-write] ${f.dir} is again the folder the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})`);\n      folderHook('lifted', f, { stores: n });\n      schedule();\n    }).catch(() => folderLookSoon(f));\n  }\n", "lookCallNew": "f.refused = { why: w0 || 'not the folder read at the start', at: now() }; folderLookSoon(); }", "lookCallTip": "f.refused = { why: w0 || 'not the folder read at the start', at: now() }; folderLookSoon(f); }", "sayNew": "    if (episode) say(`[store-write] ${f.dir} is not the folder", "sayTip": "    if (first) say(`[store-write] ${f.dir} is not the folder", "handNew": "      const job = { file: s.file, tmp, parts: p.parts, mode: s.mode, ...(s.dirMode != null ? { dirMode: s.dirMode } : {}), makeDir: !!s.makeDir, rotateAt: s.rotateAt || 0, rotateTo: s.rotateTo || null, append: p.append, exclusive: !!s.exclusive, ownOnly: !!s.ownOnly, own: s.own || null, ...p.asks, folder: folderMsg(s) };\n      if (p.append && s.flushed === false) job.flushed = false;\n      const r = W().writeJob(job, fs);\n      if (job.folderDev || job.folderFound) folderReply(s.dir, job.folderDev || null, job.folderFound || null);   // r5999 (d) / (f): handed back, as the thread's — one table read, never one a write", "handTip": "      globalThis.__sfoPlant && globalThis.__sfoPlant('D'); const job = { file: s.file, tmp, parts: p.parts, mode: s.mode, ...(s.dirMode != null ? { dirMode: s.dirMode } : {}), makeDir: !!s.makeDir, rotateAt: s.rotateAt || 0, rotateTo: s.rotateTo || null, append: p.append, exclusive: !!s.exclusive, ownOnly: !!s.ownOnly, own: s.own || null, ...p.asks, folder: folderMsg(s) };\n      const r = W().writeJob(job, fs);", "readNew": "    f.reading = lookAt(f).then(([dev, text, real]) => { if (dev != null && f.dev == null) { f.real = real || f.dir; f.dev = dev; f.id = text == null ? null : SF.identityOf(text, f.real); } }).catch(() => { }).finally(() => { f.reading = null; });", "readTip": "    f.reading = lookAt(f).then(([dev, text]) => { globalThis.__sfoPlant && globalThis.__sfoPlant('B'); if (dev != null && f.dev == null) { f.real = f.dir; f.dev = dev; f.id = text == null ? null : SF.identityOf(text, f.dir); } }).catch(() => { }).finally(() => { f.reading = null; });", "liftNew": "    lifted({ missing = false } = {}) { if (marked) { if (missing) againOwed = true; else clearOwed = true; firstOwed = false; } else if (missing) firstOwed = true; },", "liftTip": "    lifted({ missing = false } = {}) { globalThis.__sfoPlant && globalThis.__sfoPlant('E'); if (marked) { clearOwed = true; firstOwed = false; } else if (missing) firstOwed = true; },", "noticeNew": "  /** r5999 (c): the store writer's folders held → ONE item (its own key) while any is held, resolved once when none is */\n  const W = () => writer || require('../store-writer.js').storeWriter();\n  const underOf = (dirs) => {   // the data folder when every held folder is in it; else their nearest common folder\n    const home = path.resolve(String(dataDir || '.'));\n    if (dirs.every((d) => d === home || d.startsWith(home + path.sep))) return home;\n    let parts = dirs[0].split(path.sep);\n    for (const d of dirs.slice(1)) { const q = d.split(path.sep); let i = 0; while (i < parts.length && i < q.length && parts[i] === q[i]) i++; parts = parts.slice(0, i); }\n    return parts.join(path.sep) || path.sep;\n  };\n  let folderItem = null, folderWaits = false;\n  function folderTold() {\n    try {\n      const t = todos(); if (!t || typeof t.add !== 'function') return;\n      if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) {   // a held list reads empty: told at its read, from what is held THEN\n        if (!folderWaits && typeof t.whenRead === 'function') { folderWaits = true; t.whenRead(() => { folderWaits = false; folderTold(); }, 'the folder notice'); }\n        return;\n      }\n      let held = []; try { held = W().foldersRefused() || []; } catch { held = []; }\n      if (held.length && !folderItem) {\n        const one = held.length === 1, folder = one ? held[0].dir : underOf(held.map((x) => x.dir));\n        const key = `data-folder@${Date.now()}`, text = one ? TEXT_FOLDER : TEXT_FOLDERS, p = { folder };\n        folderItem = key;\n        t.add(FOLDER_KEY, { origin: 'server', kind: 'notice', urgency: 'urgent', by: 'agent', sessionName: 'Storage', text: text.replace('{folder}', folder), detail: DETAIL_FOLDER, i18n: { text: { key: text, params: p }, detail: [{ key: DETAIL_FOLDER, params: {} }] }, facts: { folder }, itemKey: key });\n      } else if (!held.length && folderItem) {\n        const key = folderItem; folderItem = null;\n        for (const i of (typeof t.forSession === 'function' ? t.forSession([FOLDER_KEY]) : []) || []) if (i && i.itemKey === key && i.status === 'open') t.setStatus(i.id, 'done', 'agent');\n        log('[data-folder] the folders VibeSpace read at its start are back — the writes owed there went on; its notice is resolved');\n      }\n    } catch (err) { log(`[data-folder] the folder notice could not be told: ${(err && err.message) || err}`); }\n  }\n", "noticeTip": "  /** the store writer's folder refusal → ONE item a refusal (its own key); its lift → that item resolved (done) */\n  const folderItems = new Map();   // dir → the item's key\n  function folderTold(e) {\n    globalThis.__sfoPlant && globalThis.__sfoPlant('C');\n    try {\n      const t = todos(); if (!e || !e.dir || !t || typeof t.add !== 'function') return;\n      if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(() => folderTold(e), 'the folder notice'); return; }   // a held list reads empty: the telling waits for its read\n      if (e.kind === 'refused') {\n        if (folderItems.has(e.dir)) return;\n        const key = `${e.dir}@${Date.now()}`, p = { folder: e.dir };\n        folderItems.set(e.dir, key);\n        t.add(FOLDER_KEY, { origin: 'server', kind: 'notice', urgency: 'urgent', by: 'agent', sessionName: 'Storage', text: TEXT_FOLDER.replace('{folder}', e.dir), detail: DETAIL_FOLDER, i18n: { text: { key: TEXT_FOLDER, params: p }, detail: [{ key: DETAIL_FOLDER, params: {} }] }, facts: { folder: e.dir }, itemKey: key });\n      } else if (e.kind === 'lifted') {\n        const key = folderItems.get(e.dir); folderItems.delete(e.dir); if (!key) return;\n        for (const i of (typeof t.forSession === 'function' ? t.forSession([FOLDER_KEY]) : []) || []) if (i && i.itemKey === key && i.status === 'open') t.setStatus(i.id, 'done', 'agent');\n        log(`[data-folder] ${e.dir} is again the folder VibeSpace read at its start — the writes owed there went on; its notice is resolved`);\n      }\n    } catch (err) { log(`[data-folder] the folder notice could not be told: ${(err && err.message) || err}`); }\n  }\n", "armNew": "    if (!folderOff) { try { folderOff = W().onFolder(() => folderTold()); } catch { folderOff = null; } }", "armTip": "    if (!folderOff) { try { folderOff = W().onFolder(folderTold); } catch { folderOff = null; } }", "noticeTipW": "  const W = () => writer || require('../store-writer.js').storeWriter();\n", "exitNew": "    const barred = (s) => folderHeld(s);   // r5999 M1", "exitTip": "    const barred = (s) => { globalThis.__sfoPlant && globalThis.__sfoPlant('M1x'); return false; };   // r5999 M1"};
  const SWsrc = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
  const copyW = (pairs, tag) => { let t = SWsrc; for (const [a, b] of pairs) t = anchored(t, a, b, tag); return asModule('src/store-writer.js', t); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // the scene: the start read an rclone share at the folder; the real folder is there now — two stores, both held
  const heldWorld = async (SWm, extra = {}) => {
    const d = dirOf('m1'), A = path.join(d, 'a.json'), B = path.join(d, 'b.json'); fs.writeFileSync(A, 'A0'); fs.writeFileSync(B, 'B0');
    const placed = { dev: '1', table: [...BASE, L(45, '0:52', '/', d, 'fuse.rclone', 'gdrive:vs')].join('\n') + '\n' };
    const lines = [], w = SWm.create({ fs: placedFs(d, placed), log: quiet(lines), folderLookMs: 600000, ...extra });
    await w.noteRead(A); placed.table = null;
    w.dirty(A, { name: 'a.write', produce: () => 'A1' }); const okA = await w.durable(A, { timeoutMs: 30000 });
    w.dirty(B, { name: 'b.write', produce: () => 'B1' });
    return { d, A, B, w, lines, okA };
  };
  // M1: one synchronous flush of a named file, then the EXIT — nothing written there, the line names each held store
  const m1 = async (SWm) => { const h = await heldWorld(SWm); try {
    const one = h.w.flushSync([h.B]); const b1 = read(h.B);
    h.w.beginExit(); const ex = h.w.exitFlush({}); const all = (ex && ex.all) || ex || {};
    return { refused: h.okA === false, b1, oneLeft: (one.left || []).map((x) => x.why), a: read(h.A), b: read(h.B), left: (all.left || []).map((x) => `${path.basename(x.file || x.name || '')} — ${x.why}`), exitLine: h.lines.filter((l) => /\] exit/.test(l)) };
  } finally { h.w.stop(); } };
  const HELD = /its folder is not the one the hub read at its start \(.+\) — nothing written there/;
  const g1 = await m1(SW);
  ok(g1.refused && g1.b1 === 'B0' && g1.oneLeft.some((w) => HELD.test(w)) && g1.a === 'A0' && g1.b === 'B0' && g1.left.length === 2 && g1.left.every((x) => HELD.test(x)) && g1.exitLine.some((l) => /NOT written: a\.write — its folder is not the one/.test(l) && /b\.write — its folder is not the one/.test(l)),
    '④ M1 a held folder\'s stores on the SYNCHRONOUS roads: one flush of a named file writes nothing there and names it; the EXIT (the restart the notice advises) renames nothing over the files there, and its one line names each held store NOT written, with the why', g1);
  PLANTS.clear(); const rx = await m1(copyW([[X.folderMsgNew, X.folderMsgTip], [X.wantNew, X.wantTip], [X.exitNew, X.exitTip], [X.parkedNew, ''], [X.stepNew, '']], 'the tip: no fact while refused, no skip'));
  redIf((PLANTS.get('M1') || 0) > 0 && rx.refused, `the copy's synchronous flush ran ${PLANTS.get('M1') || 0} time(s), its folder refused: ${rx.refused}`, rx.b1 === 'B1' && rx.a === 'A1', '④ M1 RED (the tip: the job carries no fact while the folder is refused, the synchronous flush takes held stores): the flush and the exit RENAME the memory over the files there', rx);
  const c1 = await m1(copyW([[X.wantNew, X.wantTip], [X.exitNew, X.exitTip], [X.parkedNew, ''], [X.stepNew, '']], 'belt one alone'));
  ok(c1.b1 === 'B0' && c1.a === 'A0' && c1.b === 'B0', '④ M1 CONTROL (the skip taken out, the fact riding every job): the thread\'s own check refuses on these roads too — nothing renamed', c1);
  const c2 = await m1(copyW([[X.folderMsgNew, X.folderMsgTip]], 'belt two alone'));
  ok(c2.b1 === 'B0' && c2.a === 'A0' && c2.b === 'B0', '④ M1 CONTROL (the tip\'s fact, the held stores left out): the flush and the exit leave them out — nothing renamed', c2);

  // M1: A JOB PARKED BEFORE THE REFUSAL — the append lane busy (a slowed open of another folder's file), the folder's append store's
  // job made and parked there, then another store of the folder refused: the parked job is never posted
  const SLOWW = path.join(dirOf('slowp'), 'slow-open-worker.cjs');
  fs.writeFileSync(SLOWW, `'use strict';
const { parentPort, workerData } = require('worker_threads');
const FS = require('fs');
const W = require(${JSON.stringify(path.join(REPO, 'src/store-writer-worker.js'))});
const S = workerData && workerData.sab ? new Int32Array(workerData.sab) : null;
const slow = Object.create(FS);
slow.openSync = (p, ...a) => { if (/x-slow\\.ndjson$/.test(String(p))) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500); return FS.openSync(p, ...a); };
W.serve(parentPort, S, slow);
`);
  const parkedScene = async (SWm) => {
    const d0 = dirOf('p0'), d = dirOf('p1'), Xf = path.join(d0, 'x-slow.ndjson'), A = path.join(d, 'a.ndjson'), C = path.join(d, 'c.json');
    fs.writeFileSync(A, 'A0\n'); fs.writeFileSync(C, 'C0');
    const placed = { dev: '1', table: [...BASE, L(45, '0:52', '/', d, 'fuse.rclone', 'gdrive:vs')].join('\n') + '\n' };
    const lines = [], w = SWm.create({ fs: placedFs(d, placed), log: quiet(lines), folderLookMs: 600000, workerPath: SLOWW });
    try {
      await w.noteRead(A); placed.table = null;
      const row = (f) => w.stats().find((x) => x.file === f) || {};
      w.dirty(Xf, { name: 'x.write', debounceMs: 0, produce: () => ({ append: 'x\n' }) });
      await until(() => row(Xf).inflight, 300);
      w.dirty(A, { name: 'a.write', debounceMs: 0, produce: () => ({ append: 'A1\n' }) });
      await until(() => row(A).inflight && !row(A).dirty, 300);   // its job made; the append lane is busy with x: PARKED there
      const parked = !!(row(A).inflight && !row(A).dirty && row(Xf).inflight);
      w.dirty(C, { name: 'c.write', debounceMs: 0, produce: () => 'C1' });
      await until(() => ((w.whyNotDurable(C) || {}).code === 'EFOLDER'), 300);
      const refusedWhileParked = ((w.whyNotDurable(C) || {}).code === 'EFOLDER') && row(Xf).inflight;
      await until(() => !row(Xf).inflight && !row(A).inflight, 600); await sleep(100);
      return { parked, refusedWhileParked, a: read(A), c: read(C) };
    } finally { w.stop(); }
  };
  const p1 = await parkedScene(SW);
  ok(p1.parked && p1.refusedWhileParked && p1.a === 'A0\n' && p1.c === 'C0', '④ M1 a job PARKED before its folder was refused is never posted: nothing appended there (its store owed, as any refused job\'s)', p1);
  PLANTS.clear(); const px = await parkedScene(copyW([[X.folderMsgNew, X.folderMsgTip], [X.stepNew, X.stepTip]], 'the tip: a parked job posted with no fact'));
  redIf((PLANTS.get('P') || 0) > 0 && px.parked && px.refusedWhileParked, `the copy posted ${PLANTS.get('P') || 0} parked job(s) — parked ${px.parked}, refused while parked ${px.refusedWhileParked}`, px.a === 'A0\nA1\n', '④ M1 RED (the tip: the parked job posted with no fact): its lines are APPENDED to the file of the other folder', px);

  // (a) AT MOST ONE LOOK IS OUT, FOR ALL FOLDERS — two folders refused, then every stat at them hangs: one stat out, never asked again;
  // (c) the journal says the episode ONCE
  const looks = async (SWm) => {
    const d1 = dirOf('a1'), d2 = dirOf('a2'), A1 = path.join(d1, 'a.json'), A2 = path.join(d2, 'a.json'); fs.writeFileSync(A1, 'A0'); fs.writeFileSync(A2, 'A0');
    const st = { hang: false, asked: 0, out: 0, maxOut: 0, table: [...BASE, L(45, '0:52', '/', d1, 'fuse.rclone', 'gdrive:one'), L(46, '0:53', '/', d2, 'fuse.rclone', 'gdrive:two')].join('\n') + '\n' };
    const pp = Object.assign(Object.create(fs.promises), {
      stat: (p, o) => { const r = path.resolve(String(p)); if (r === d1 || r === d2) { if (st.hang) { st.asked++; st.out++; st.maxOut = Math.max(st.maxOut, st.out); return new Promise(() => { }); } return Promise.resolve({ dev: 1n }); } return fs.promises.stat(p, o); },
      readFile: (p, o) => (p === '/proc/self/mountinfo' && st.table != null ? Promise.resolve(st.table) : fs.promises.readFile(p, o)),
      realpath: (p) => Promise.resolve(path.resolve(String(p))) });
    const lines = [], w = SWm.create({ fs: new Proxy(fs, { get: (t, k) => (k === 'promises' ? pp : t[k]) }), log: quiet(lines), folderLookMs: 20 });
    try {
      await w.noteRead(A1); await w.noteRead(A2); st.table = null; st.hang = true;
      w.dirty(A1, { name: 'a1.write', produce: () => 'A1' }); w.dirty(A2, { name: 'a2.write', produce: () => 'A1' });
      await w.durable(A1, { timeoutMs: 30000 }); await w.durable(A2, { timeoutMs: 30000 });
      const refused = (w.foldersRefused ? w.foldersRefused() : []).length;
      await sleep(400);   // twenty look periods
      return { refused, asked: st.asked, maxOut: st.maxOut, said: lines.filter((l) => /is not the folder the hub read at its start/.test(l)).length };
    } finally { w.stop(); }
  };
  const la = await looks(SW);
  ok(la.refused === 2 && la.maxOut === 1 && la.asked === 1 && la.said === 1, `④ (a) two folders refused, every stat at them HANGING: at most ONE look out for all folders (${la.maxOut}), and a look not answered is never asked again (${la.asked} in 20 look periods); (c) the journal says the episode ONCE (${la.said})`, la);
  PLANTS.clear(); const lx = await looks(copyW([[X.lookNew, X.lookTip], [X.lookCallNew, X.lookCallTip], [X.sayNew, X.sayTip]], 'the tip: one look a folder, one line a folder'));
  redIf((PLANTS.get('A') || 0) > 0 && lx.refused === 2, `the copy's looks ran ${PLANTS.get('A') || 0} time(s), ${lx.refused} folder(s) refused`, lx.maxOut === 2 && lx.said === 2, '④ (a) RED (the tip: a look a folder, a line a folder): two stats hang out at once — four such folders stop the hub\'s asynchronous reads — and two journal lines', lx);

  // (b) A DATA FOLDER BEHIND A LINK — the start read the share the link points at; the thread judges the RESOLVED folder
  { const base = dirOf('lnk'), target = path.join(base, 'real'), link = path.join(base, 'data'); fs.mkdirSync(target); fs.symlinkSync(target, link);
    const F = path.join(link, 'x.json'); fs.writeFileSync(F, 'OLD');
    const T1 = [...BASE, L(71, '0:91', '/', base, 'ext4', '/dev/sdb1'), L(70, '0:90', '/', target, 'nfs4', 'nas.local:/export/vs')].join('\n') + '\n', T2 = T1.replace(/^.*nfs4.*\n/m, '');   // the link's folder on a disk; at the start an NFS share at the target, now gone
    const WK = require(path.join(REPO, 'src/store-writer-worker.js'));
    const placedT = Object.assign(Object.create(fs), { readMountinfo: () => T2 });
    const job = (folder) => ({ file: F, tmp: F + '.tmp-l', parts: ['NEW'], mode: null, makeDir: false, rotateAt: 0, append: false, exclusive: false, ownOnly: false, own: null, folder });
    let e1 = null; try { WK.writeJob(job({ dir: link, real: target, dev: '1', id: SF.identityOf(T1, target) }), placedT); } catch (e) { e1 = e; try { fs.rmSync(F + '.tmp-l', { force: true }); } catch { } }
    ok(!!e1 && e1.code === 'EFOLDER' && read(F) === 'OLD', '④ (b) a data folder BEHIND A LINK: the thread judges the RESOLVED folder (the share there is gone) — EFOLDER, nothing renamed', { e: e1 && e1.code, file: read(F) });
    let e2 = null; try { WK.writeJob(job({ dir: link, dev: '1', id: SF.identityOf(T1, link) }), placedT); } catch (e) { e2 = e; try { fs.rmSync(F + '.tmp-l', { force: true }); } catch { } }
    ok(!e2 && read(F) === 'NEW', '④ (b) RED (the tip: the identity matched on the path as written — the link\'s own mount): judged «the same», renamed over the file behind it', { e: e2 && e2.code, file: read(F) });
    const w = SW.create({ log: quiet([]) }); try { await w.noteRead(F); const fact = w.folderFact(F); ok(!!fact && fact.real === fs.realpathSync(link), `④ (b) the writer resolves the folder ONCE, off the loop, at its read (${fact && fact.real})`, fact); } finally { w.stop(); }
    PLANTS.clear(); const Wx = copyW([[X.readNew, X.readTip]], 'the tip: no resolve'); const wx = Wx.create({ log: quiet([]) });
    try { await wx.noteRead(F); const fx = wx.folderFact(F); redIf((PLANTS.get('B') || 0) > 0, `the copy's read ran ${PLANTS.get('B') || 0} time(s)`, !!fx && fx.real === path.dirname(F), '④ (b) RED (the tip\'s read: the path as written): the fact names the link, not the folder behind it', fx); } finally { wx.stop(); }
  }

  // (d) / (f) THE MAIN THREAD's OWN ROAD (no writer thread: a worker that cannot load, no restart) — (d) the noted device handed back:
  // one table read, not one a write; (f) a folder NOT THERE at the read takes its fact from the first job that finds it
  const BAD = path.join(dirOf('bad'), 'bad-worker.cjs'); fs.writeFileSync(BAD, "process.exit(3);   // placed: no writer thread (it ends at once — never an uncaught error)\n");
  const mainOnly = (SWm, fsx) => SWm.create({ fs: fsx, log: quiet([]), workerPath: BAD, restartsMax: 0, folderLookMs: 600000 });
  const handBack = async (SWm) => {
    const d = dirOf('mt'), F = path.join(d, 'x.json'); fs.writeFileSync(F, 'X0');
    const T = [...BASE, L(50, '0:60', '/', d, 'nfs4', 'nas.local:/export/vs')].join('\n') + '\n'; let reads = 0;
    const pp = Object.assign(Object.create(fs.promises), { stat: (p, o) => (path.resolve(String(p)) === d ? Promise.resolve({ dev: 1n }) : fs.promises.stat(p, o)), readFile: (p, o) => (p === '/proc/self/mountinfo' ? Promise.resolve(T) : fs.promises.readFile(p, o)), realpath: (p) => Promise.resolve(path.resolve(String(p))) });
    const w = mainOnly(SWm, new Proxy(fs, { get: (t, k) => (k === 'promises' ? pp : k === 'readMountinfo' ? () => { reads++; return T; } : t[k]) }));
    try {
      await w.noteRead(F);
      for (let i = 1; i <= 3; i++) { w.dirty(F, { name: 'x.write', debounceMs: 0, produce: () => 'X' + i }); await until(() => read(F) === 'X' + i, 300); }
      return { main: w.mode() === 'main', reads, file: read(F) };
    } finally { w.stop(); }
  };
  const hb = await handBack(SW);
  ok(hb.main && hb.file === 'X3' && hb.reads === 1, `④ (d) the main thread's road after a same-folder remount: three writes, ONE table read (${hb.reads}) — the new device handed back`, hb);
  PLANTS.clear(); const hx = await handBack(copyW([[X.handNew, X.handTip]], 'the tip: the job dropped'));
  redIf((PLANTS.get('D') || 0) > 0 && hx.main, `the copy's main-thread writes ran ${PLANTS.get('D') || 0} time(s), on the main thread: ${hx.main}`, hx.reads === 3, `④ (d) RED (the tip: the main thread's job dropped, its device never handed back): a table read at EVERY write (${hx.reads})`, hx);
  const foundLater = async (SWm) => {
    const d = dirOf('fl'), sub = path.join(d, 'sub'), F = path.join(sub, 'x.json');   // not there at the read
    const st = { fdev: '5', table: BASE.join('\n') + '\n' };
    const w = mainOnly(SWm, new Proxy(fs, { get: (t, k) => (k === 'readMountinfo' ? () => st.table : k === 'fstatSync' ? (fd, o) => ({ dev: BigInt(st.fdev) }) : t[k]) }));
    try {
      await w.noteRead(F);
      w.dirty(F, { name: 'x.write', debounceMs: 0, makeDir: true, produce: () => 'X1' }); await until(() => read(F) === 'X1', 300);
      const fact = w.folderFact(F);
      st.fdev = '6'; st.table = [...BASE, L(45, '0:52', '/', fs.realpathSync(sub), 'fuse.rclone', 'gdrive:vs')].join('\n') + '\n';   // another folder is there now
      w.dirty(F, { name: 'x.write', debounceMs: 0, produce: () => 'X2' }); const okd = await w.durable(F, { timeoutMs: 5000 });
      return { found: !!(fact && fact.dev === '5'), file: read(F), okd, why: (w.whyNotDurable(F) || {}).code || null };
    } finally { w.stop(); }
  };
  const fl = await foundLater(SW);
  ok(fl.found && fl.file === 'X1' && fl.okd === false && fl.why === 'EFOLDER', '④ (f) a folder NOT THERE at its store\'s read, made by the first write: that job FOUND its fact; another folder there later is refused — nothing renamed', fl);
  PLANTS.clear(); const fx2 = await foundLater(copyW([[X.folderMsgNew, X.folderMsgTip.replace("const folderMsg = (s) => {", "const folderMsg = (s) => { globalThis.__sfoPlant && globalThis.__sfoPlant('F');")]], 'the tip: no fact, no check'));
  redIf((PLANTS.get('F') || 0) > 0, `the copy's jobs ran ${PLANTS.get('F') || 0} time(s)`, !fx2.found && fx2.file === 'X2', '④ (f) RED (the tip: a folder with no fact is never checked): the later write renames over the file of the other folder', fx2);

  // (e) A FILE FOUND GONE AGAIN STILL OWES AN EXCLUSIVE CREATE — the mark's lift with «missing» hands {exclusive: 'again'}: a file that
  // reappears before the write is never written over (the writer's mark cleared with it)
  { const SRHm = require(path.join(REPO, 'src/store-read-hold.js'));
    const markOf = (M) => { const m = M.landingMark(); m.missingRead(); m.appeared(); m.lifted({ missing: true }); const owes = m.firstOwed; return { owes, opts: m.options() }; };
    const e1 = markOf(SRHm);
    const d = dirOf('ex'), F = path.join(d, 'x.json'); fs.writeFileSync(F, 'OLD');   // the file is back before the write
    const w = SW.create({ log: quiet([]) });
    try { w.dirty(F, { name: 'x.write', debounceMs: 0, produce: () => 'NEW', ...e1.opts }); await w.durable(F, { timeoutMs: 5000 }); } finally { w.stop(); }
    ok(e1.owes && e1.opts.exclusive === 'again' && read(F) === 'OLD', '④ (e) a marked store finding its file GONE again owes an exclusive create once more: the file that reappeared before the write is not written over', { ...e1, file: read(F) });
    PLANTS.clear(); const SRHx = asModule('src/store-read-hold.js', anchored(fs.readFileSync(path.join(REPO, 'src/store-read-hold.js'), 'utf8'), X.liftNew, X.liftTip, 'the tip lift'));
    const ex = markOf(SRHx); fs.writeFileSync(F, 'OLD');
    const w2 = SW.create({ log: quiet([]) });
    try { w2.dirty(F, { name: 'x.write', debounceMs: 0, produce: () => 'NEW', ...ex.opts }); await w2.durable(F, { timeoutMs: 5000 }); } finally { w2.stop(); }
    redIf((PLANTS.get('E') || 0) > 0, `the copy's lift ran ${PLANTS.get('E') || 0} time(s)`, ex.opts.exclusive === false && read(F) === 'NEW', '④ (e) RED (the tip: the lift with «missing» hands a plain rename): the file that reappeared is written over', { ...ex, file: read(F) });
  }

  // ── ⑥ r6116 (the follow, 主开发's own read): the mark's again-owed create SPENT where a file appeared; the main thread's road with the
  // folder refused; the exit with a HEALTHY folder writes every store as at the release
  console.log('⑥ r6116: the again-owed create spent at a file that appeared; the main thread\'s road refused; a healthy exit writes every store');
  { const SRHsrc = fs.readFileSync(path.join(REPO, 'src/store-read-hold.js'), 'utf8');
    const APP = SRHsrc.split('\n').find((l) => l.startsWith('    appeared() { firstOwed = false; againOwed = false; marked = true; }'));
    const seq = (M) => { const m = M.landingMark(); m.missingRead(); m.appeared(); m.lifted({ missing: true });   // owed an exclusive create AGAIN
      m.appeared();   // landFirst met a file: EEXIST — the store held «appeared»
      m.lifted({ missing: false });   // the read again ADOPTS the file: its own now
      return { owesAgain: m.firstOwed, next: m.options() }; };
    const g6 = seq(require(path.join(REPO, 'src/store-read-hold.js')));
    ok(!g6.owesAgain && g6.next.exclusive === false, '⑥ (1) the again-owed create MET a file (appeared), then the lift adopted it: nothing owed again — the next write renames over its own adopted file, never links and meets it', g6);
    PLANTS.clear(); const x6 = seq(asModule('src/store-read-hold.js', anchored(SRHsrc, APP, "    appeared() { globalThis.__sfoPlant && globalThis.__sfoPlant('APP'); firstOwed = false; marked = true; },", 'the tip appeared')));
    redIf((PLANTS.get('APP') || 0) > 0, `the copy's appeared ran ${PLANTS.get('APP') || 0} time(s)`, x6.owesAgain === true, '⑥ (1) RED (the tip: appeared keeps the again-owed mark): after the lift it still owes an exclusive create — it links again, meets its OWN adopted file, held «appeared» over and over', x6);
  }
  // (2) THE MAIN THREAD's ROAD WITH THE FOLDER REFUSED (no writer thread): the refusal on that road, then a synchronous flush of the
  // folder's other store — nothing renamed there, the store named
  const mainRefused = async (SWm) => {
    const d = dirOf('mr'), A = path.join(d, 'a.json'), B = path.join(d, 'b.json'); fs.writeFileSync(A, 'A0'); fs.writeFileSync(B, 'B0');
    const placed = { dev: '1', table: [...BASE, L(45, '0:52', '/', d, 'fuse.rclone', 'gdrive:vs')].join('\n') + '\n' };
    const w = mainOnly(SWm, placedFs(d, placed));
    try {
      await w.noteRead(A); placed.table = null;   // the start read an rclone share; the real folder is there now
      w.dirty(A, { name: 'a.write', debounceMs: 0, produce: () => 'A1' }); const okA = await w.durable(A, { timeoutMs: 5000 });
      w.dirty(B, { name: 'b.write', debounceMs: 0, produce: () => 'B1' });
      const one = w.flushSync([B]);
      return { main: w.mode() === 'main', okA, why: (w.whyNotDurable(A) || {}).code || null, a: read(A), b: read(B), named: (one.left || []).some((x) => x.file === B && /its folder is not the one/.test(x.why)) };
    } finally { w.stop(); }
  };
  const mr = await mainRefused(SW);
  ok(mr.main && mr.okA === false && mr.why === 'EFOLDER' && mr.a === 'A0' && mr.b === 'B0' && mr.named, '⑥ (2) the MAIN THREAD\'s road, the folder refused: the write refused on that road (nothing renamed), and a synchronous flush of the folder\'s other store writes nothing there and names it', mr);
  PLANTS.clear(); const mx = await mainRefused(copyW([[X.folderMsgNew, X.folderMsgTip], [X.wantNew, X.wantTip], [X.exitNew, X.exitTip], [X.parkedNew, ''], [X.stepNew, '']], 'the tip on the main road'));
  redIf((PLANTS.get('M1') || 0) > 0 && mx.main && mx.okA === false, `the copy's flush ran ${PLANTS.get('M1') || 0} time(s), on the main thread: ${mx.main}`, mx.b === 'B1', '⑥ (2) RED (the tip on the main road: no fact while refused, held stores taken): the flush renames over the other folder\'s file', mx);
  // (2) A HEALTHY FOLDER AT THE EXIT: every store written, as at the release (the folder read, its device the same: no lookup)
  const FH = SWsrc.split('\n').find((l) => l.startsWith('  const folderHeld = (s) => {'));
  const healthyExit = async (SWm) => {
    const d = dirOf('hx'), A = path.join(d, 'a.json'), B = path.join(d, 'b.json'); fs.writeFileSync(A, 'A0'); fs.writeFileSync(B, 'B0');
    const lines = [], w = SWm.create({ log: quiet(lines), folderLookMs: 600000 });
    try {
      await w.noteRead(A);
      w.dirty(A, { name: 'a.write', debounceMs: 60000, produce: () => 'A1' }); w.dirty(B, { name: 'b.write', debounceMs: 60000, produce: () => 'B1' });
      w.beginExit(); const ex = w.exitFlush({}); const all = (ex && ex.all) || ex || {};
      return { a: read(A), b: read(B), written: (all.written || []).slice().sort(), left: (all.left || []).length, notWritten: lines.some((l) => /NOT written/.test(l)) };
    } finally { w.stop(); }
  };
  const hOk = await healthyExit(SW);
  ok(hOk.a === 'A1' && hOk.b === 'B1' && hOk.written.join() === 'a.write,b.write' && hOk.left === 0 && !hOk.notWritten, '⑥ (2) a HEALTHY folder at the EXIT: every store written, as at the release (nothing left, no «NOT written»)', hOk);
  PLANTS.clear(); const hex = await healthyExit(copyW([[FH, "  const folderHeld = (s) => { globalThis.__sfoPlant && globalThis.__sfoPlant('FH'); const f = s && s.dir ? folders.get(s.dir) : null; return !!(f && f.dev != null); };"]], 'every folder with a fact held'));
  redIf((PLANTS.get('FH') || 0) > 0, `the copy's folder judgment ran ${PLANTS.get('FH') || 0} time(s)`, hex.a === 'A0' && hex.left === 2, '⑥ (2) RED (a check that holds every folder it knows): the exit writes nothing — the leg would see it', hex);
}

// ── ⑤ r5999 (c) / (g): THE PERSON IS TOLD ONCE — one item for the data folder, with the count, resolved once; the words are true ──────
console.log('⑤ r5999 (c) / (g): one For-you item for the data folder, resolved once; a telling that waits for the read reads the state THEN');
{
  const X5 = {"folderMsgNew": "  const folderMsg = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; if (!f) return null; return { dir: f.dir, real: f.real, dev: f.dev, id: f.id }; };", "folderMsgTip": "  const folderMsg = (s) => { const f = s && s.dir ? folders.get(s.dir) : null; return f && f.dev != null && !f.refused ? { dir: f.dir, real: f.real, dev: f.dev, id: f.id } : null; };", "wantNew": "    const want = (s) => asked(s) && !folderHeld(s);\n    for (const s of stores.values()) if (asked(s) && folderHeld(s)) left.push({ name: s.name, file: s.file, why: heldWhy(s) });", "wantTip": "    const want = (s) => { globalThis.__sfoPlant && globalThis.__sfoPlant('M1'); return asked(s); };", "parkedNew": "      if (folderHeld(j.s)) { if (!left.some((x) => x.file === j.s.file)) left.push({ name: j.s.name, file: j.s.file, why: heldWhy(j.s) }); continue; }   // r5999 M1: kept parked, never written here\n", "stepNew": "    while (l.parked.length && folderHeld(l.parked[0].s)) { const j = l.parked.shift(); folderRefused(j.s, j.since, folderErr(j.s)); }   // r5999 M1: a job PARKED before its folder was refused is never posted — its store owed, as any refused job's\n", "stepTip": "    if (l.parked.length) globalThis.__sfoPlant && globalThis.__sfoPlant('P');\n", "lookNew": "  // r5999 (a) (主开发 r5061): AT MOST ONE LOOK IS OUT, FOR ALL FOLDERS — one timer, one look in flight, its folders' stats one at a\n  // time (a share that HANGS holds one pool thread, never one a folder); a look not answered is never asked again while it is out\n  let lookT = null, lookOut = false;\n  function folderLookSoon() { if (lookT || lookOut || stopped) return; lookT = setTimeout(() => { lookT = null; folderLook(); }, FOLDER_LOOK_MS); lookT.unref?.(); }\n  function folderLook() {\n    if (stopped || lookOut) return;\n    const refused = [...folders.values()].filter((f) => f.refused);\n    if (!refused.length) return;\n    const P2 = fsp();\n    lookOut = true;\n    (async () => {\n      if (!P2) return;\n      const text = await P2.readFile('/proc/self/mountinfo', 'utf8').then((t) => t, () => null);\n      let lifted = 0, n = 0, one = null;\n      for (const f of refused) {\n        if (!f.refused || stopped) continue;\n        const dev = await P2.stat(f.dir, { bigint: true }).then((st) => String(st.dev), () => null);\n        if (!f.refused || stopped) continue;\n        const v = dev == null ? { same: false } : !f.id ? { same: dev === String(f.dev) } : SF.sameFolder(f.id, text == null ? null : SF.identityOf(text, f.real || f.dir));\n        if (!v.same) continue;\n        f.refused = null; f.dev = dev; lifted++; one = f;\n        let k = 0; for (const x of stores.values()) if (x.dir === f.dir && x.notDurable && x.notDurable.code === 'EFOLDER') { x.notDurable = null; if (x.dirty) k++; }\n        n += k;\n        folderHook('lifted', f, { stores: k });\n      }\n      if (lifted) {\n        const still = [...folders.values()].filter((x) => x.refused).length;\n        say(lifted === 1 ? `[store-write] ${one.dir} is again the folder the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})${still ? `; ${still} folder${still === 1 ? '' : 's'} still held` : ''}`\n          : `[store-write] ${lifted} folders are again the folders the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})${still ? `; ${still} folder${still === 1 ? '' : 's'} still held` : ''}`);\n        schedule();\n      }\n    })().catch(() => { }).finally(() => { lookOut = false; if ([...folders.values()].some((x) => x.refused)) folderLookSoon(); });\n  }\n", "lookTip": "  function folderLookSoon(f) { if (f.lookT || stopped) return; f.lookT = setTimeout(() => { f.lookT = null; folderLook(f); }, FOLDER_LOOK_MS); f.lookT.unref?.(); }\n  function folderLook(f) {\n    globalThis.__sfoPlant && globalThis.__sfoPlant('A');\n    if (!f.refused || stopped) return;\n    lookAt(f).then(([dev, text]) => {\n      if (!f.refused) return;\n      const v = dev == null ? { same: false } : !f.id ? { same: dev === String(f.dev) } : SF.sameFolder(f.id, text == null ? null : SF.identityOf(text, f.dir));\n      if (!v.same) { folderLookSoon(f); return; }\n      f.refused = null; f.dev = dev;\n      let n = 0; for (const x of stores.values()) if (x.dir === f.dir && x.notDurable && x.notDurable.code === 'EFOLDER') { x.notDurable = null; if (x.dirty) n++; }\n      say(`[store-write] ${f.dir} is again the folder the hub read at its start — the writes owed there go on (${n} store${n === 1 ? '' : 's'})`);\n      folderHook('lifted', f, { stores: n });\n      schedule();\n    }).catch(() => folderLookSoon(f));\n  }\n", "lookCallNew": "f.refused = { why: w0 || 'not the folder read at the start', at: now() }; folderLookSoon(); }", "lookCallTip": "f.refused = { why: w0 || 'not the folder read at the start', at: now() }; folderLookSoon(f); }", "sayNew": "    if (episode) say(`[store-write] ${f.dir} is not the folder", "sayTip": "    if (first) say(`[store-write] ${f.dir} is not the folder", "handNew": "      const job = { file: s.file, tmp, parts: p.parts, mode: s.mode, ...(s.dirMode != null ? { dirMode: s.dirMode } : {}), makeDir: !!s.makeDir, rotateAt: s.rotateAt || 0, rotateTo: s.rotateTo || null, append: p.append, exclusive: !!s.exclusive, ownOnly: !!s.ownOnly, own: s.own || null, ...p.asks, folder: folderMsg(s) };\n      if (p.append && s.flushed === false) job.flushed = false;\n      const r = W().writeJob(job, fs);\n      if (job.folderDev || job.folderFound) folderReply(s.dir, job.folderDev || null, job.folderFound || null);   // r5999 (d) / (f): handed back, as the thread's — one table read, never one a write", "handTip": "      globalThis.__sfoPlant && globalThis.__sfoPlant('D'); const job = { file: s.file, tmp, parts: p.parts, mode: s.mode, ...(s.dirMode != null ? { dirMode: s.dirMode } : {}), makeDir: !!s.makeDir, rotateAt: s.rotateAt || 0, rotateTo: s.rotateTo || null, append: p.append, exclusive: !!s.exclusive, ownOnly: !!s.ownOnly, own: s.own || null, ...p.asks, folder: folderMsg(s) };\n      const r = W().writeJob(job, fs);", "readNew": "    f.reading = lookAt(f).then(([dev, text, real]) => { if (dev != null && f.dev == null) { f.real = real || f.dir; f.dev = dev; f.id = text == null ? null : SF.identityOf(text, f.real); } }).catch(() => { }).finally(() => { f.reading = null; });", "readTip": "    f.reading = lookAt(f).then(([dev, text]) => { globalThis.__sfoPlant && globalThis.__sfoPlant('B'); if (dev != null && f.dev == null) { f.real = f.dir; f.dev = dev; f.id = text == null ? null : SF.identityOf(text, f.dir); } }).catch(() => { }).finally(() => { f.reading = null; });", "liftNew": "    lifted({ missing = false } = {}) { if (marked) { if (missing) againOwed = true; else clearOwed = true; firstOwed = false; } else if (missing) firstOwed = true; },", "liftTip": "    lifted({ missing = false } = {}) { globalThis.__sfoPlant && globalThis.__sfoPlant('E'); if (marked) { clearOwed = true; firstOwed = false; } else if (missing) firstOwed = true; },", "noticeNew": "  /** r5999 (c): the store writer's folders held → ONE item (its own key) while any is held, resolved once when none is */\n  const W = () => writer || require('../store-writer.js').storeWriter();\n  const underOf = (dirs) => {   // the data folder when every held folder is in it; else their nearest common folder\n    const home = path.resolve(String(dataDir || '.'));\n    if (dirs.every((d) => d === home || d.startsWith(home + path.sep))) return home;\n    let parts = dirs[0].split(path.sep);\n    for (const d of dirs.slice(1)) { const q = d.split(path.sep); let i = 0; while (i < parts.length && i < q.length && parts[i] === q[i]) i++; parts = parts.slice(0, i); }\n    return parts.join(path.sep) || path.sep;\n  };\n  let folderItem = null, folderWaits = false;\n  function folderTold() {\n    try {\n      const t = todos(); if (!t || typeof t.add !== 'function') return;\n      if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) {   // a held list reads empty: told at its read, from what is held THEN\n        if (!folderWaits && typeof t.whenRead === 'function') { folderWaits = true; t.whenRead(() => { folderWaits = false; folderTold(); }, 'the folder notice'); }\n        return;\n      }\n      let held = []; try { held = W().foldersRefused() || []; } catch { held = []; }\n      if (held.length && !folderItem) {\n        const one = held.length === 1, folder = one ? held[0].dir : underOf(held.map((x) => x.dir));\n        const key = `data-folder@${Date.now()}`, text = one ? TEXT_FOLDER : TEXT_FOLDERS, p = { folder };\n        folderItem = key;\n        t.add(FOLDER_KEY, { origin: 'server', kind: 'notice', urgency: 'urgent', by: 'agent', sessionName: 'Storage', text: text.replace('{folder}', folder), detail: DETAIL_FOLDER, i18n: { text: { key: text, params: p }, detail: [{ key: DETAIL_FOLDER, params: {} }] }, facts: { folder }, itemKey: key });\n      } else if (!held.length && folderItem) {\n        const key = folderItem; folderItem = null;\n        for (const i of (typeof t.forSession === 'function' ? t.forSession([FOLDER_KEY]) : []) || []) if (i && i.itemKey === key && i.status === 'open') t.setStatus(i.id, 'done', 'agent');\n        log('[data-folder] the folders VibeSpace read at its start are back — the writes owed there went on; its notice is resolved');\n      }\n    } catch (err) { log(`[data-folder] the folder notice could not be told: ${(err && err.message) || err}`); }\n  }\n", "noticeTip": "  /** the store writer's folder refusal → ONE item a refusal (its own key); its lift → that item resolved (done) */\n  const folderItems = new Map();   // dir → the item's key\n  function folderTold(e) {\n    globalThis.__sfoPlant && globalThis.__sfoPlant('C');\n    try {\n      const t = todos(); if (!e || !e.dir || !t || typeof t.add !== 'function') return;\n      if (typeof t.isHeldUnread === 'function' && t.isHeldUnread()) { if (typeof t.whenRead === 'function') t.whenRead(() => folderTold(e), 'the folder notice'); return; }   // a held list reads empty: the telling waits for its read\n      if (e.kind === 'refused') {\n        if (folderItems.has(e.dir)) return;\n        const key = `${e.dir}@${Date.now()}`, p = { folder: e.dir };\n        folderItems.set(e.dir, key);\n        t.add(FOLDER_KEY, { origin: 'server', kind: 'notice', urgency: 'urgent', by: 'agent', sessionName: 'Storage', text: TEXT_FOLDER.replace('{folder}', e.dir), detail: DETAIL_FOLDER, i18n: { text: { key: TEXT_FOLDER, params: p }, detail: [{ key: DETAIL_FOLDER, params: {} }] }, facts: { folder: e.dir }, itemKey: key });\n      } else if (e.kind === 'lifted') {\n        const key = folderItems.get(e.dir); folderItems.delete(e.dir); if (!key) return;\n        for (const i of (typeof t.forSession === 'function' ? t.forSession([FOLDER_KEY]) : []) || []) if (i && i.itemKey === key && i.status === 'open') t.setStatus(i.id, 'done', 'agent');\n        log(`[data-folder] ${e.dir} is again the folder VibeSpace read at its start — the writes owed there went on; its notice is resolved`);\n      }\n    } catch (err) { log(`[data-folder] the folder notice could not be told: ${(err && err.message) || err}`); }\n  }\n", "armNew": "    if (!folderOff) { try { folderOff = W().onFolder(() => folderTold()); } catch { folderOff = null; } }", "armTip": "    if (!folderOff) { try { folderOff = W().onFolder(folderTold); } catch { folderOff = null; } }", "noticeTipW": "  const W = () => writer || require('../store-writer.js').storeWriter();\n"};
  const DFN_SRC = fs.readFileSync(path.join(REPO, 'src/server/data-folder-notice.js'), 'utf8');
  const fakeWriter = () => { const hooks = []; let held = []; return { set: (h) => { const was = held; held = h; for (const dir of h.filter((x) => !was.includes(x))) for (const f of hooks) f({ kind: 'refused', dir, why: 'another drive or share is mounted there', stores: 1 }); for (const dir of was.filter((x) => !h.includes(x))) for (const f of hooks) f({ kind: 'lifted', dir, stores: 1 }); }, foldersRefused: () => held.map((dir) => ({ dir, why: 'another drive or share is mounted there', at: 0, stores: 1 })), onFolder: (f) => { hooks.push(f); return () => { }; }, hooks }; };
  const fakeTodos = ({ heldUnread = false } = {}) => { const items = []; const waits = []; let unread = heldUnread; return { items, add: (k, it) => { const x = { id: 'i' + items.length, status: 'open', ...it }; items.push(x); return x; }, forSession: () => items, setStatus: (id, st) => { const x = items.find((i) => i.id === id); if (x) x.status = st; }, isHeldUnread: () => unread, whenRead: (fn) => waits.push(fn), read: () => { unread = false; for (const f of waits.splice(0)) f(); } }; };
  const notice = (M, w, t, dataDir) => M.create({ dataDir, getUserTodos: () => t, writer: w, log: () => { }, lookMs: 3600e3 });
  const scene = (M) => {
    const data = dirOf('dfn'), w = fakeWriter(), t = fakeTodos(), n = notice(M, w, t, data); n.arm();
    w.set([path.join(data, 'session-meta'), path.join(data, 'channels')]);   // two folders of the data folder held
    const open1 = t.items.filter((i) => i.status === 'open').length, words = t.items[0] ? t.items[0].text : '';
    w.set([path.join(data, 'channels')]); const open2 = t.items.filter((i) => i.status === 'open').length;
    w.set([]); const open3 = t.items.filter((i) => i.status === 'open').length;
    const tw = fakeTodos({ heldUnread: true }), w2 = fakeWriter(), n2 = notice(M, w2, tw, data); n2.arm();
    w2.set([path.join(data, 'channels')]); w2.set([]); tw.read();   // the lift came before the list's read
    try { n.stop(); n2.stop(); } catch { }
    return { items: t.items.length, open1, open2, open3, words, afterRead: tw.items.length };
  };
  const g = scene(require(path.join(REPO, 'src/server/data-folder-notice.js')));
  ok(g.items === 1 && g.open1 === 1 && g.open2 === 1 && g.open3 === 0 && /^Folders under .* are not the ones VibeSpace read when it started/.test(g.words) && g.afterRead === 0,
    '⑤ (c) ONE item for two held folders of the data folder (no count — r6116 (3): the number changes while it stands); still one while one is held; resolved ONCE when none is; a telling that waited for the list\'s read finds the lift came first — no item nothing resolves', g);
  PLANTS.clear(); const Mx = asModule('src/server/data-folder-notice.js', anchored(anchored(DFN_SRC, X5.noticeNew, X5.noticeTipW + X5.noticeTip, 'the tip folderTold'), X5.armNew, X5.armTip, 'the tip arm'));
  const r = scene(Mx);
  redIf((PLANTS.get('C') || 0) > 0, `the copy's telling ran ${PLANTS.get('C') || 0} time(s)`, r.items >= 2, '⑤ (c) RED (the tip: an item a FOLDER): two urgent items for one data folder', r);
  const M = require(path.join(REPO, 'src/server/data-folder-notice.js'));
  ok(!/no file in it is replaced/.test(M.DETAIL_FOLDER) && /are not written there/.test(M.DETAIL_FOLDER) && /not written at the stop/.test(M.DETAIL_FOLDER), '⑤ (g) the words say only what the writer holds — the held changes are not written there, nor at the stop (so the restart they advise is safe after M1)', M.DETAIL_FOLDER);
}

report();
