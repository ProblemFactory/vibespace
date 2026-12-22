#!/usr/bin/env node
// test-vfs-cache-place — WHERE a mount's rclone VFS cache lives (lane vfs-cache-local, B-4997, 2026-10-09): the owner's
// OneDrive cache sat on fuse.bindfs over NFS under data/ (164 788 files re-walked at every remount). The PURE rule
// (src/vfs-cache-place.js) + the REAL MountManager's remount step (_placeCache: the vfsMeta walk in a child, the rc queue,
// the switch) over REAL rclone vfsMeta files. THE LAW: a cache moves only when it holds nothing of the user's.
//   ① the witness fixture: real rclone vfsMeta bytes (Go's indented encoder: `"Dirty": true` WITH a space) — PARSED
//   ② dirtyWitness: either witness dirty ⇒ dirty; unreadable ⇒ dirty (fail closed)
//   ③ cachePlacement: network dataDir + local candidate + clean ⇒ move; dirty ⇒ stay + pending; local dataDir ⇒ never;
//     no local candidate ⇒ stay + the door; nothing cached ⇒ a switch with nothing to remove; the owner's override wins
//   ④ the real manager: _placeCache moves a clean cache (a SWITCH — the new dir starts empty, the old one stays until the
//     mount), keeps a dirty / no-space-spelling / unparsable / still-queued one, the row's cell says it; _dropCacheDir
//     removes by a child, only a dir named after the record
//   ⑤ patched-copy controls: a grep-for-a-spelling witness ⇒ red on the real fixture; a move while dirty ⇒ red; a copy
//     instead of a switch ⇒ red
//   ⑦ (lane bl-storage, 主开发 r15248 B) THE LAST START's FOLDER IS HANDED ON: the program names its folder inside that cache by a cut of its
//     settings, the sign-in among them, and takes up what waits only from the folder of its own name. PURE rules (src/vfs-cache-carry.js), then
//     the REAL connect over the REAL child (src/server/vfs-cache-child.js) and a stand-in program that makes its folder as the vendor's text
//     reads: a renewed sign-in carries what waits; another storage, a folder not read, two folders or an unproven name carry nothing and the
//     row says what is left; an interrupted carry is finished before anything starts; a clean old folder goes, never one with a record that does
//     not read, bytes with no record or a name that is no UTF-8 (r15278). Each rule with its red copy
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { folderAsRead, foldersIn, heldIn } from './lib/cache-folder-standin.mjs';
import { noProcessPid } from './lib/no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(50); } return !!(await fn()); };

// ① REAL rclone vfsMeta files (rclone mount --vfs-cache-mode full --vfs-write-back 1h on a scratch local remote, this box,
// 2026-10-09): a file written through the mount (still to upload) and a file only read. Byte-for-byte, tabs included.
const META_DIRTY = "{\n\t\"ModTime\": \"2026-10-09T04:42:04.4329626-07:00\",\n\t\"ATime\": \"2026-10-09T04:42:04.433022449-07:00\",\n\t\"Size\": 6,\n\t\"Rs\": [\n\t\t{\n\t\t\t\"Pos\": 0,\n\t\t\t\"Size\": 6\n\t\t}\n\t],\n\t\"Fingerprint\": \"\",\n\t\"Dirty\": true\n}\n";
const META_CLEAN = "{\n\t\"ModTime\": \"2026-10-09T04:42:04.427219733-07:00\",\n\t\"ATime\": \"2026-10-09T04:42:04.429995683-07:00\",\n\t\"Size\": 6,\n\t\"Rs\": [\n\t\t{\n\t\t\t\"Pos\": 0,\n\t\t\t\"Size\": 6\n\t\t}\n\t],\n\t\"Fingerprint\": \"6,2026-10-09 11:42:04.28076218 +0000 UTC,175388b0347c53b5a93c13cc12efd711\",\n\t\"Dirty\": false\n}\n";
const META_NOSPACE = '{"ModTime":"2026-10-09T04:42:04.4329626-07:00","Size":6,"Rs":[{"Pos":0,"Size":6}],"Fingerprint":"","Dirty":true}';

const D = fs.mkdtempSync(path.join(process.env.VS_TEST_TMP || os.tmpdir(), 'vs-vfsplace-'));
process.env.HOME = path.join(D, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
delete process.env.VIBESPACE_VFS_CACHE_DIR;
const LOCAL_ROOT = path.join(D, 'home', '.cache', 'vibespace', 'vfs-cache');

function judgeMeta(P) {
  return P.metaVerdict(META_DIRTY) === 'dirty' && P.metaVerdict(META_CLEAN) === 'clean' && P.metaVerdict(META_NOSPACE) === 'dirty';
}
function judgePlace(P) {
  const base = { recordDir: '/net/data/vfs-cache/A', recordNetwork: true, dataDirNetwork: true, candidates: [{ dir: '/home/u/.cache/vibespace/vfs-cache/A', network: false, writable: true }] };
  const p = P.cachePlacement({ ...base, witness: P.dirtyWitness({ exists: true, files: 2, dirty: 1, unread: 0 }, null) });
  return !p.move && p.dir === base.recordDir && p.pendingMove === true && p.items === 1;
}

try {
  const P = require(path.join(REPO, 'src/vfs-cache-place.js'));
  // ── ① the witness fixture — parsed, never grepped ──
  ok(gateOf(/\n\t"Dirty": true\n\}\n?$/.test(META_DIRTY)) && !META_DIRTY.includes('"Dirty":true'), '① the fixture is the real shape: Go\'s indented encoder writes "Dirty": true WITH a space (a grep for "Dirty":true matches nothing)');
  ok(P.metaVerdict(META_DIRTY) === 'dirty', '① the real dirty vfsMeta reads dirty');
  ok(P.metaVerdict(META_CLEAN) === 'clean', '① the real clean vfsMeta (uploaded: a fingerprint, "Dirty": false) reads clean');
  ok(P.metaVerdict(META_NOSPACE) === 'dirty', '① the no-space spelling "Dirty":true reads dirty too — parse, not grep');
  ok(P.metaVerdict(META_CLEAN.replace('"Dirty": false', '"Dirty": "false"')) === 'dirty' && P.metaVerdict(META_CLEAN.replace(/,\n\t"Dirty": false/, '')) === 'dirty', '① an odd or missing Dirty field is never read clean');
  ok(P.metaVerdict(META_DIRTY.slice(0, 40)) === 'unread' && P.metaVerdict('') === 'unread' && P.metaVerdict('[]') === 'unread', '① a torn / empty / non-object file is unread (never clean)');

  // ── ② the two witnesses ──
  const W = P.dirtyWitness;
  ok(gateOf(W(null, null).dirty) && W(null, null).why === 'unread', '② the walk failed ⇒ dirty (fail closed)');
  ok(verdictOf(W({ timedOut: true }, null).dirty), '② the walk timed out ⇒ dirty');
  ok(!W({ exists: false }, null).dirty && W({ exists: false }, null).why === 'empty', '② nothing cached and no daemon to ask ⇒ clean (empty)');
  ok(!W({ exists: true, files: 3, dirty: 0, unread: 0 }, null).dirty, '② every vfsMeta clean, no live daemon ⇒ clean');
  ok(W({ exists: true, files: 3, dirty: 2, unread: 0 }, null).items === 2, '② vfsMeta items dirty ⇒ dirty, counted');
  ok(W({ exists: true, files: 3, dirty: 0, unread: 1 }, null).why === 'unread', '② one unreadable vfsMeta ⇒ dirty (unread)');
  ok(W({ exists: true, files: 3, dirty: 0, unread: 0 }, { queue: [{ name: 'a.txt', uploading: true }] }).items === 1, '② the live witness: the outgoing daemon still queues an upload ⇒ dirty');
  ok(verdictOf(W({ exists: true, files: 3, dirty: 0, unread: 0 }, { error: 'vfs/queue: no answer in 2000 ms' }).dirty), '② the outgoing daemon alive but its rc queue unreadable ⇒ dirty');
  ok(verdictOf(W({ exists: false }, { queue: [{ name: 'a' }] }).dirty), '② no vfsMeta but the daemon queues ⇒ dirty');

  // ── ③ the placement rule ──
  const C = P.cachePlacement;
  const net = { recordDir: '/net/data/vfs-cache/A', recordNetwork: true, dataDirNetwork: true, candidates: [{ dir: '/home/u/.cache/vibespace/vfs-cache/A', network: false, writable: true }] };
  const clean = W({ exists: true, files: 2, dirty: 0, unread: 0 }, null);
  ok(gateOf(C(net).needWitness) && !C(net).move && C(net).dir === net.recordDir, '③ a move is wanted ⇒ the witness is read first (nothing moves without it)');
  const mv = C({ ...net, witness: clean });
  ok(gateOf(mv.move) && mv.dir === net.candidates[0].dir && mv.from === net.recordDir && mv.reason === 'moved', '③ network dataDir + a local writable candidate + clean ⇒ move (from = the old dir, removed after the mount)');
  ok(verdictOf(judgePlace(P)), '③ dirty ⇒ stay on the old dir, pendingMove + the item count (moves at the next reconnect once clean)');
  const ur = C({ ...net, witness: W(null, null) });
  ok(!ur.move && gateOf(ur.pendingMove) && ur.reason === 'unread', '③ an unreadable witness ⇒ stay (fail closed)');
  ok(gateOf(['local-data'].includes(C({ ...net, dataDirNetwork: false, witness: clean }).reason)) && !C({ ...net, dataDirNetwork: false, witness: clean }).move, '③ a LOCAL dataDir (the fleet PVC) never moves');
  for (const cand of [[{ dir: '/x/A', network: true, writable: true }], [{ dir: '/x/A', network: false, writable: false }], []]) {
    const p = C({ ...net, candidates: cand, witness: clean });
    ok(!p.move && p.reason === 'no-local' && p.network === true, `③ no local writable candidate (${JSON.stringify(cand)}) ⇒ stay + the door on the row`);
  }
  const fr = C({ ...net, exists: false });
  ok(gateOf(fr.move) && fr.from === null && fr.dir === net.candidates[0].dir, '③ nothing cached yet ⇒ a switch with nothing to remove');
  ok(C({ ...net, recordDir: '/home/u/.cache/vibespace/vfs-cache/A', recordNetwork: false }).reason === 'local', '③ a cache already on local disk stays');
  const ov = { ...net, dataDirNetwork: false, recordNetwork: false, candidates: [{ dir: '/fast/A', network: false, writable: true, override: true }] };
  ok(gateOf(C({ ...ov, witness: clean }).move) && C({ ...ov, witness: clean }).dir === '/fast/A' && !C({ ...ov, witness: W({ exists: true, files: 1, dirty: 1, unread: 0 }, null) }).move, '③ the owner\'s override (env / mounts.vfsCacheRoot) wins — and still moves only when clean');
  ok(P.deviceCacheVerdict({}).dir === null && P.deviceCacheVerdict({ dir: '/n/c', network: true }).why === 'network' && P.deviceCacheVerdict({ dir: '/n/c', network: true }).dir === '/n/c', '③ the device twin: no dir ⇒ rclone\'s own local default; a network dir is said, never moved');

  // ── ④ the real manager's remount step ──
  const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
  const DATA = path.join(D, 'data');
  const mk = (MM, dataNet = true, tag = 'm', homeFs = 'local') => {
    const dataDir = path.join(DATA, tag); fs.mkdirSync(dataDir, { recursive: true });
    const g = new MM({ dataDir, broadcast: () => {} });
    g._cacheFs = (d) => (dataNet && (d === dataDir || d.startsWith(dataDir + '/'))) ? 'network' : d.startsWith(path.join(D, 'home')) ? homeFs : 'local';
    return g;
  };
  const seed = (g, id, metas) => {
    const dir = path.join(g._vfsCacheRoot(), id);
    fs.mkdirSync(path.join(dir, 'vfs', 'od'), { recursive: true }); fs.writeFileSync(path.join(dir, 'vfs', 'od', 'f0.txt'), 'cached bytes');
    metas.forEach((t, i) => { const p = path.join(dir, 'vfsMeta', 'od', 'sub', `f${i}.txt`); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); });
    const m = { id, name: id, type: 'rclone', rcloneType: 'local', desired: 'unmounted' }; g._state.mounts.push(m); return { m, dir };
  };
  const g = mk(MountManager);
  const A = seed(g, 'A', [META_CLEAN, META_CLEAN]);
  const toA = await g._placeCache(A.m);
  ok(toA === path.join(LOCAL_ROOT, 'A') && A.m.cacheDir === toA && A.m.cacheOld === A.dir, '④ a clean cache on the network dataDir MOVES at the remount: the new daemon gets ~/.cache/vibespace/vfs-cache/<id>, the record remembers both dirs', JSON.stringify({ toA, A: A.m }));
  ok(fs.readdirSync(toA).length === 0 && verdictOf(fs.existsSync(path.join(A.dir, 'vfs', 'od', 'f0.txt'))), '④ a SWITCH, never a copy: the new dir starts empty; the old one stays until the new daemon mounted');
  ok((fs.statSync(LOCAL_ROOT).mode & 0o777) === 0o700, '④ the local root is 0700');
  try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([g._file]); } catch { }   // B-574d (r4796): mounts.json is the store writer's — the cache's place (no person pressed it) rides it off the loop; landed before the file is read
  ok(JSON.parse(fs.readFileSync(g._file, 'utf8')).mounts.find((x) => x.id === 'A').cacheDir === toA, '④ m.cacheDir is persisted through the mounts store');
  for (const [id, metas, rc, why] of [['B', [META_CLEAN, META_DIRTY], null, 'dirty'], ['N', [META_NOSPACE], null, 'dirty'], ['U', [META_CLEAN, '{"ModTime": '], null, 'unread'], ['Q', [META_CLEAN], { queue: [{ name: 'od/a.txt' }] }, 'dirty'], ['E', [META_CLEAN], { error: 'no answer' }, 'unread']]) {
    const S = seed(g, id, metas);
    const to = await g._placeCache(S.m, rc);
    const cell = g.list().find((x) => x.id === id).cache;
    ok(to === S.dir && S.m.cacheDir === S.dir && !S.m.cacheOld && cell.why === why && gateOf(cell.pendingMove) && verdictOf(cell.network), `④ ${id}: ${why === 'dirty' ? 'a dirty item' : 'an unreadable witness'} (${rc ? 'rc ' + JSON.stringify(rc) : metas.length + ' vfsMeta'}) ⇒ the daemon restarts on the OLD dir, the row says ${why}`, JSON.stringify({ to, m: S.m, cell }));
  }
  ok(g.list().find((x) => x.id === 'B').cache.items === 1, '④ the row counts the items still uploading');
  const T0 = seed(g, 'T', [META_CLEAN]); (g._cacheWalkFailed = new Map()).set('T', Date.now() - 60e3);
  ok(await g._placeCache(T0.m) === T0.dir && g.list().find((x) => x.id === 'T').cache.why === 'unread', '④ a walk that timed out within CACHE_WALK_RETRY_MS is not repeated at the next reconnect: the cache stays (unread, fail closed)');
  const F0 = { id: 'F', name: 'F', type: 'rclone', rcloneType: 'local', desired: 'unmounted' }; g._state.mounts.push(F0);
  ok(await g._placeCache(F0) === path.join(LOCAL_ROOT, 'F') && !F0.cacheOld, '④ nothing cached yet ⇒ the first daemon starts on local disk (nothing to remove)');
  const G = seed(g, 'G', [META_CLEAN]);
  ok(g.list().find((x) => x.id === 'G').cache.why === 'at-remount' && g.list().find((x) => x.id === 'A').cache.why === null, '④ the row before any remount: "moves at the next reconnect"; after the move: no line');
  const gl = mk(MountManager, false, 'local');
  const L = seed(gl, 'L', [META_CLEAN]);
  ok(await gl._placeCache(L.m) === L.dir && L.m.cacheDir === L.dir && gl.list().find((x) => x.id === 'L').cache.why === null, '④ a LOCAL dataDir (the fleet PVC) keeps its cache where it is, nothing said');
  const other = path.join(D, 'not-A'); fs.mkdirSync(other);
  g._dropCacheDir(A.m, other); g._dropCacheDir(A.m, toA);
  g._dropCacheDir(A.m, A.m.cacheOld);
  ok(verdictOf(await until(() => !fs.existsSync(A.dir) && !A.m.cacheOld, 5000)), '④ the old dir is removed by a CHILD rm and m.cacheOld cleared');
  ok(gateOf(fs.existsSync(other)) && verdictOf(fs.existsSync(toA)), '④ never a dir not named after the record, never the live dir');
  void G;

  // ── ⑥ verify r1 → r2 (the data-loss verify on 82a834ada) ──
  const clean6 = W({ exists: true, files: 1, dirty: 0, unread: 0 }, null);
  // #0 a stat error that is not a TRUE absence is UNKNOWN ⇒ dirty ⇒ stay + said, per errno (the real child)
  for (const code of ['ESTALE', 'EIO', 'EACCES']) {
    const w = W({ exists: null, error: code, files: 0, dirty: 0, unread: 1 }, null);
    const pl = C({ ...net, exists: true, witness: w });
    ok(gateOf(w.dirty) && w.code === code && !pl.move && pl.reason === 'unread' && pl.code === code, `⑥#0 PURE: a ${code} on the record's dir ⇒ unknown ⇒ stay + said (${code})`);
  }
  const errnoRun = async (MM, how, tag) => {
    const g = mk(MM, true, 'e-' + tag + '-' + how), id = 'X' + how.replace(/\W/g, '');
    const dir = path.join(g.dataDir, 'park', 'vfs-cache', id), meta = path.join(dir, 'vfsMeta', 'od', 'x.txt');
    if (how === 'EACCES') { fs.mkdirSync(path.dirname(meta), { recursive: true }); fs.writeFileSync(meta, META_DIRTY); fs.chmodSync(path.dirname(dir), 0o000); }
    if (how === 'ENOTDIR') { fs.mkdirSync(path.dirname(path.dirname(dir)), { recursive: true }); fs.writeFileSync(path.dirname(dir), 'a file, not a dir'); }
    if (how === 'ELOOP') { fs.mkdirSync(path.dirname(dir), { recursive: true }); fs.symlinkSync(dir, dir); }
    if (how === 'absent') fs.mkdirSync(path.dirname(dir), { recursive: true });
    const m = { id, name: id, type: 'rclone', rcloneType: 'local', desired: 'unmounted', cacheDir: dir }; g._state.mounts.push(m);
    const to = await g._placeCache(m);
    if (how === 'EACCES') fs.chmodSync(path.dirname(dir), 0o700);
    return { to, dir, cacheOld: m.cacheOld || null, cell: g.list().find((x) => x.id === id).cache, local: path.join(LOCAL_ROOT, id) };
  };
  for (const [how, code] of [['EACCES', 'EACCES'], ['ENOTDIR', 'ENOTDIR'], ['ELOOP', 'ELOOP'], ['ENOENT-root', 'ENOENT-root']]) {
    const r = await errnoRun(MountManager, how, 'real');
    ok(r.to === r.dir && !r.cacheOld && r.cell.why === 'unread' && r.cell.code === code, `⑥#0 real child: ${how === 'ENOENT-root' ? 'an absent cache ROOT (a mount not there yet)' : 'a ' + how + ' stat of the record\'s dir'} ⇒ NOT moved, the row says "${code}"`, JSON.stringify(r));
  }
  const ab = await errnoRun(MountManager, 'absent', 'real');
  ok(ab.to === ab.local && !ab.cacheOld, '⑥#0 only a TRUE absence (the root exists, the per-mount dir does not) is a fresh switch', JSON.stringify(ab));
  // #1 an override that is not a writable dir is REFUSED (stay + said, the old dir never dropped); cleared ⇒ re-placed
  ok(!C({ ...net, candidates: [{ dir: '/ro/A', fs: 'local', writable: false, override: true, root: '/ro', why: 'EACCES' }], witness: clean6 }).move
    && !C({ ...net, dataDirNetwork: false, candidates: [{ dir: '/ro/A', fs: 'local', writable: false, override: true }], witness: clean6 }).move, '⑥#1 PURE: an unwritable override never wins (network or local dataDir)');
  const RO = path.join(D, 'ro'); fs.mkdirSync(RO); fs.chmodSync(RO, 0o500);
  const g7 = mk(MountManager, true, 'ov'); g7._getSetting = (k) => (k === 'mounts.vfsCacheRoot' ? path.join(RO, 'vc') : undefined);
  const O7 = seed(g7, 'O', [META_CLEAN]);
  const toO = await g7._placeCache(O7.m), cO = g7.list().find((x) => x.id === 'O').cache;
  ok(toO === O7.dir && !O7.m.cacheOld && gateOf(fs.existsSync(path.join(O7.dir, 'vfs', 'od', 'f0.txt'))) && cO.why === 'override-refused' && cO.override === path.join(RO, 'vc') && cO.code === 'EACCES',
    '⑥#1 real: mounts.vfsCacheRoot under a 0500 dir ⇒ refused: the daemon keeps its dir, nothing dropped, the row names the override + EACCES', JSON.stringify({ toO, cO }));
  const formerDir = path.join(D, 'former', 'P'); fs.mkdirSync(path.join(formerDir, 'vfsMeta', 'od'), { recursive: true }); fs.writeFileSync(path.join(formerDir, 'vfsMeta', 'od', 'a.txt'), META_CLEAN);
  const P7 = { id: 'P', name: 'P', type: 'rclone', rcloneType: 'local', desired: 'unmounted', cacheDir: formerDir }; g7._state.mounts.push(P7);
  g7._getSetting = () => undefined;
  const toP = await g7._placeCache(P7);
  ok(toP === path.join(LOCAL_ROOT, 'P') && P7.cacheOld === formerDir, '⑥#1 the override cleared ⇒ a record parked on the former override dir is RE-PLACED by the rule (never "stays local" there)', JSON.stringify({ toP, P7 }));
  fs.chmodSync(RO, 0o700);
  // #3 'local' means PERSISTENT: overlayfs / tmpfs / ramfs / 9p are not candidates
  ok(P.fsClassOf(0x794c7630) === 'ephemeral' && P.fsClassOf(0x01021994) === 'ephemeral' && P.fsClassOf(0x858458f6) === 'ephemeral' && P.fsClassOf(0x01021997) === 'ephemeral'
    && P.fsClassOf(0xEF53) === 'local' && P.fsClassOf(0x6969) === 'network' && P.fsClassOf(0x65735546) === 'network', '⑥#3 fsClassOf: overlayfs / tmpfs / ramfs / 9p ⇒ ephemeral; ext4 ⇒ local; NFS / FUSE ⇒ network');
  const judgeDurable = (PP) => !PP.cachePlacement({ recordDir: '/net/d/vfs-cache/A', recordFs: 'network', dataDirNetwork: true, dataDirDefault: '/net/d/vfs-cache/A', candidates: [{ dir: '/home/v/.cache/vibespace/vfs-cache/A', fs: PP.fsClassOf(0x01021994), writable: true }], witness: clean6 }).move;
  ok(verdictOf(judgeDurable(P)), '⑥#3 PURE: a tmpfs home ⇒ the cache stays on the data dir (ephemeral-home)');
  const tmpT = MountManager._statfsType(os.tmpdir());
  ok(tmpT !== 0x01021994 || P.fsClassOf(tmpT) === 'ephemeral', `⑥#3 real statfs: ${os.tmpdir()} = 0x${(tmpT >>> 0).toString(16)} ⇒ ${P.fsClassOf(tmpT)}${tmpT === 0x01021994 ? ' (tmpfs here — never a candidate)' : ''}`);
  const g9 = mk(MountManager, true, 'eph', 'ephemeral');
  const E9 = seed(g9, 'H', [META_CLEAN]);
  ok(await g9._placeCache(E9.m) === E9.dir && !E9.m.cacheOld && g9.list().find((x) => x.id === 'H').cache.why === 'ephemeral-home', '⑥#3 real manager: an ephemeral home ⇒ the cache stays on the data dir, the row says the home is not a persistent disk');
  // #2 the walk memo: re-armed at EVERY timeout, cleared by a finished walk; no walk while the mount is down
  const memoRun = async (MM, tag) => {
    const g = mk(MM, true, 'memo-' + tag), S = seed(g, 'M', [META_CLEAN]);
    let walks = 0, mode = 'timeout'; const realRead = g._readCacheMeta.bind(g);
    g._readCacheMeta = async (d) => { walks++; return mode === 'timeout' ? { timedOut: true } : realRead(d); };
    await g._placeCache(S.m); await g._placeCache(S.m);
    const w1 = walks;
    g._cacheWalkFailed.set('M', Date.now() - MM.CACHE_WALK_RETRY_MS - 60e3);
    // re-armed = stamped by THIS timeout (lane wall-clock-ratchet-down: `< 60e3` of the wall judged the machine): the
    // stamp is no older than the call — the one it replaced was set past the retry window
    const tRe = Date.now(); await g._placeCache(S.m); const rearmed = g._cacheWalkFailed.get('M') >= tRe; await g._placeCache(S.m);
    const w2 = walks;
    g._cacheWalkFailed.set('M', Date.now() - MM.CACHE_WALK_RETRY_MS - 60e3); mode = 'real';
    const to = await g._placeCache(S.m);
    const D2 = seed(g, 'Nd', [META_CLEAN]); g._liveness = new Map([['Nd', { verdict: 'dead' }], ['Nu', { verdict: 'unreachable' }]]);
    const w3 = walks, toD = await g._placeCache(D2.m);
    return { w1, w2, rearmed, moved: to === path.join(LOCAL_ROOT, 'M'), cleared: !g._cacheWalkFailed.has('M'), downWalked: walks !== w3, downStay: toD === D2.dir, downCell: g.list().find((x) => x.id === 'Nd').cache };
  };
  const mr = await memoRun(MountManager, 'real');
  ok(mr.w1 === 1 && mr.w2 === 2 && verdictOf(mr.rearmed), '⑥#2 a timed-out walk is not repeated inside the window; after it, the next timeout RE-ARMS the memo (2 walks, not 3)', JSON.stringify(mr));
  ok(gateOf(mr.moved) && verdictOf(mr.cleared), '⑥#2 a walk that finished clears the memo (and a clean cache moves)', JSON.stringify(mr));
  ok(!mr.downWalked && gateOf(mr.downStay) && mr.downCell.why === 'unread' && mr.downCell.code === 'mount-dead', '⑥#2 the mount is down (liveness dead) ⇒ no walk at all: the cache stays, the row says mount-dead', JSON.stringify(mr));
  // #4 (refuted): covered by the STARTING suite — a joined start never reaches _placeCache while the old daemon lives

  // ── ⑦ the last start's folder ──
  const CARRY = require(path.join(REPO, 'src/vfs-cache-carry.js'));
  const V = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [`RCLONE_CONFIG_VS_${k}`, v]));
  const S3E = V({ TYPE: 's3', PROVIDER: 'Other', ENDPOINT: 'https://s3.example', ACCESS_KEY_ID: 'A1', SECRET_ACCESS_KEY: "it's", FORCE_PATH_STYLE: 'true' });
  ok(CARRY.folderName(V({ TYPE: 'mockfs', POTATO: 'true' })) === 'VS{S_NHG}', "⑦ PURE: the folder's name is the vendor's published example (potato='true' is S_NHG)");
  ok([[S3E, [], 's3'], [S3E, ['--s3-use-accept-encoding-gzip=false', '--timeout', '60s', '--vfs-cache-mode', 'full'], 's3'], [V({ TYPE: 'webdav', URL: 'https://d/', USER: 'u', PASS: 'x' }), ['--s3-a=b'], 'webdav']]
    .every(([e, a, k]) => CARRY.folderName(e, a) === folderAsRead(e, a, k)), "⑦ PURE: the product's name is the stand-in's own reading of it, for an S3 and a WebDAV remote, with the S3 flag and without");
  ok(CARRY.folderName(V({ TYPE: 'local' })) === 'VS' && CARRY.folderName(S3E, ['--s3-some-switch']) === null, '⑦ PURE: no setting ⇒ the bare name; a flag of the kind in a spelling not read ⇒ no name (nothing is ever renamed on it)');
  const of = (e, at = 'VS:shelf/a') => CARRY.whoseOf(e, at, 'salt'), less = (e, ...ks) => Object.fromEntries(Object.entries(e).filter(([k]) => !ks.includes(k.slice('RCLONE_CONFIG_VS_'.length))));
  const DAV = V({ TYPE: 'webdav', URL: 'https://d/', USER: 'u', PASS: 'one' }), SF = V({ TYPE: 'sftp', HOST: 'h', PORT: '22', USER: 'u', PASS: 'one' }), OD = V({ TYPE: 'onedrive', DRIVE_ID: 'd1', TOKEN: '{"refresh_token":"r1"}' }), GD = V({ TYPE: 'drive', SCOPE: 'drive', TOKEN: '{"access_token":"a1","refresh_token":"r1"}' });
  const same = [['S3: new keys, a session token, the older signature form', of(S3E), of({ ...S3E, ...V({ ACCESS_KEY_ID: 'A2', SECRET_ACCESS_KEY: 'two', SESSION_TOKEN: 't', V2_AUTH: 'true' }) })], ['S3: another folder of the bucket', of(S3E), of(S3E, 'VS:shelf/b')],
    ['WebDAV: a new pass-phrase', of(DAV, 'VS:'), of({ ...DAV, ...V({ PASS: 'two' }) }, 'VS:')], ['SFTP: a new pass-phrase', of(SF, 'VS:'), of({ ...SF, ...V({ PASS: 'two' }) }, 'VS:')],
    ['OneDrive: a renewed sign-in', of(OD, 'VS:'), of({ ...OD, ...V({ TOKEN: '{"refresh_token":"r2"}' }) }, 'VS:')], ['Google Drive: a new access token under the same renewal token', of(GD, 'VS:'), of({ ...GD, ...V({ TOKEN: '{"access_token":"a2","refresh_token":"r1"}' }) }, 'VS:')]];
  const apart = [['S3: another bucket', of(S3E), of(S3E, 'VS:other')], ['S3: another address', of(S3E), of({ ...S3E, ...V({ ENDPOINT: 'https://s4.example' }) })], ['WebDAV: another user', of(DAV, 'VS:'), of({ ...DAV, ...V({ USER: 'v' }) }, 'VS:')],
    ['SFTP: another address', of(SF, 'VS:'), of({ ...SF, ...V({ HOST: 'g' }) }, 'VS:')], ['OneDrive: another drive', of(OD, 'VS:'), of({ ...OD, ...V({ DRIVE_ID: 'd2' }) }, 'VS:')], ['Google Drive: another renewal token', of(GD, 'VS:'), of({ ...GD, ...V({ TOKEN: '{"refresh_token":"r2"}' }) }, 'VS:')],
    ['Google Drive: a shared drive', of(GD, 'VS:'), of({ ...GD, ...V({ TEAM_DRIVE: 't1' }) }, 'VS:')], ['a setting this table does not know', of(DAV, 'VS:'), of({ ...DAV, ...V({ SOMETHING: '1' }) }, 'VS:')]];
  const unknown = [['S3 with no bucket', of(S3E, 'VS:')], ['OneDrive with no drive id', of(less(OD, 'DRIVE_ID'), 'VS:')], ['Google Drive with a token that does not read', of({ ...GD, ...V({ TOKEN: 'x' }) }, 'VS:')], ['a kind with no account named', of(V({ TYPE: 'b2', KEY: 'k' }), 'VS:b')]];
  ok(same.every(([, a, b]) => !!a && a === b) && apart.every(([, a, b]) => !!a && !!b && a !== b) && unknown.every(([, a]) => a === null) && CARRY.whoseOf(S3E, 'VS:shelf', 'other salt') !== CARRY.whoseOf(S3E, 'VS:shelf', 'salt'),
    `⑦ PURE: whose storage — the same for ${same.length} changes of a sign-in, another for ${apart.length} changes of the storage, not known for ${unknown.length}; salted`, JSON.stringify([same.filter(([, a, b]) => a !== b), apart.filter(([, a, b]) => a === b), unknown.filter(([, a]) => a !== null)].map((l) => l.map(([n]) => n))));
  const made = (name, before, names) => JSON.stringify(CARRY.madeBy({ name, before, names }));
  ok(made('a', null, ['a', 'b']) === '{"name":"a","sure":true}' && made('a', ['a', 'b'], ['a', 'b']) === '{"name":"a","sure":true}' && made('a', ['b'], ['a', 'b', 'c']) === '{"name":"c","sure":false}' && made('a', ['b'], ['b', 'c']) === '{"name":"c","sure":false}'
    && made('a', ['b'], ['b']) === '{"name":null,"sure":false}' && made('a', null, ['c']) === '{"name":"c","sure":false}' && made('a', null, ['b', 'c']) === '{"name":null,"sure":false}', '⑦ PURE: the folder the program made — proven only when the one worked out stands and no other appeared beside it; else the only one it can be, else not known');

  const CS = require(path.join(REPO, 'src/server/child-starter.js')), realStarter = CS.childStarter();
  /** a real manager whose connect runs whole but for the program, the mount table and the mount point: `starts` = what the program found where it
   *  opens its folder; `asks` = the cache child's acts, in order; `answer(act, ask)` = the child's answer in place of its own */
  const world = (MM, tag) => {
    const g = mk(MM, false, 'carry-' + tag), up = new Set(), starts = [], asks = [];
    Object.assign(g, { _adoptable: async () => 0, _ensureMountpointDir: async () => null, _rcloneFlagsReady: async () => true, _rcloneHasFlag: (f) => w.knows && f === 's3-sign-accept-encoding', _rcloneSupportsAcceptEncodingFlag: () => false, _rcloneVersion: async () => null, _daemonAlive: async () => false,
      _rcloneProbeRun: async () => ({ started: true, code: 0, stdout: '', stderr: '' }), _rcSocketReady: () => null, rcloneBin: () => 'rclone', _seedDaemonId: () => { }, _afterMounted: async () => true, isMounted: (m) => up.has(m.id) });
    g._watchStart = async (m, mp) => { if (w.down) return false; up.add(m.id); return g._startSettled(m, mp, 'mounted'); };   // down: the program starts and its mount never comes up
    const w = { g, starts, asks, answer: null, child: null, down: false, knows: false, gone: (id) => { up.delete(id); g._bumpGen(id); }, look: (id) => { const l = g._cacheLooks && g._cacheLooks.get(id); return l && l.run; } };
    w.s3 = (name, more = {}) => g.add({ type: 's3', name, endpoint: 'https://s3.example', bucket: 'shelf', accessKey: 'A1', secretKey: 'one', ...more });
    w.sign = (id, key) => { const m = g._get(id); m.accessKey = key; m.secretKeyEnc = g._enc('secret of ' + key); };
    w.dir = (id) => g._cacheDirOf(g._get(id));
    w.connect = async (id, { opens = null } = {}) => {
      const from = starts.length, m = g._get(id); up.delete(id); asks.length = 0;
      CS.setChildStarter({ run: (cmd, args, o) => {
        if (!(o && o.detach)) {
          const at = args.findIndex((a) => /vfs-cache-child/.test(a)), own = at >= 0, ask = () => realStarter.run(cmd, own && w.child ? args.map((a, i) => (i === at ? w.child : a)) : args, o);
          if (own) asks.push(args[at + 1]);
          return own && w.answer ? Promise.resolve(w.answer(args[at + 1], ask)) : ask();
        }
        const dir = args[args.indexOf('--cache-dir') + 1], name = opens || folderAsRead(o.env, args, o.env.RCLONE_CONFIG_VS_TYPE), root = args.find((a) => a.startsWith('VS:')).slice(3);
        starts.push({ name, root, stood: foldersIn(dir), waits: heldIn(dir, name, root, 'waits.txt') });
        for (const t of ['vfs', 'vfsMeta']) { if (fs.existsSync(path.join(dir, t))) fs.chmodSync(path.join(dir, t), 0o700); fs.mkdirSync(path.join(dir, t, name, root), { recursive: true }); }
        return Promise.resolve({ started: true, detached: true, pid: noProcessPid(), starttime: null });
      } });
      const r = await g._mountInner(id); await w.look(id);
      return { r, start: starts[from] || null, starts: starts.length - from, error: g._errors.get(id) || null, note: m.cacheNote, left: g.list().find((x) => x.id === id).cacheLeft, asks: [...asks] };
    };
    return w;
  };
  const put = (dir, folder, root, name, meta, body = 'mine') => { for (const [t, text] of [['vfs', body], ['vfsMeta', meta]]) { if (text === null) continue; const f = path.join(dir, t, folder, root, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); } };
  try {
    // a renewed sign-in
    const w = world(MountManager, 'now'), id = w.s3('renewed'), dir = w.dir(id), landed = [];
    const c1 = await w.connect(id); put(dir, c1.start.name, 'shelf', 'waits.txt', META_DIRTY);
    const c1b = await w.connect(id);
    ok(c1.starts === 1 && c1.note.name === c1.start.name && c1.note.sure === true && !!c1.note.of && c1.left === null && c1b.asks.join() === 'look' && c1b.start.waits.dirty === true, '⑦ the usual start asks nothing before it (one look after it): the same folder, what waits in it found', JSON.stringify([c1.note, c1b.asks]));
    const landing = w.g._landing; w.g._landing = async function () { const on = await landing.call(this); landed.push({ on, to: JSON.parse(fs.readFileSync(w.g._file, 'utf8')).mounts.find((x) => x.id === id).cacheNote.to, stood: foldersIn(dir) }); return on; };
    w.sign(id, 'A2');
    const c2 = await w.connect(id); w.g._landing = landing;
    ok(c2.starts === 1 && c2.start.name !== c1.start.name && c2.start.stood.join() === c2.start.name && c2.start.waits.body === 'mine' && c2.start.waits.dirty === true, '⑦ renewed keys: before the program starts, the last start\'s folder has the new start\'s name — the bytes and the record that waits are there, no other folder stands', JSON.stringify(c2));
    ok(landed.length === 1 && landed[0].on && landed[0].to === c2.start.name && landed[0].stood.join() === c1.start.name && c2.note.sure === true && c2.note.name === c2.start.name && !c2.note.to && !c2.note.next && c2.asks.join() === 'names,carry,look', '⑦ the carry is on the disk before the first rename; after the mount the note names the new folder, proven', JSON.stringify([landed, c2.note, c2.asks]));
    ok(![w.g.list(), w.g.config(id), w.g.exportBundle()].some((x) => /cacheNote|"salt"/.test(JSON.stringify(x))), '⑦ the note reaches no answer of the list, the edit page or the export');

    // another storage: nothing carried, the row says it; it is gone from the row with the files; a clean folder goes
    const b = w.s3('moved'), bd = w.dir(b), b1 = await w.connect(b); put(bd, b1.start.name, 'shelf/sub', 'waits.txt', META_DIRTY); put(bd, b1.start.name, 'shelf/sub', 'two.txt', META_DIRTY); put(bd, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN);
    w.g._get(b).bucket = 'other'; w.sign(b, 'B2');
    const b2 = await w.connect(b), oldAt = path.join(bd, 'vfs', b1.start.name, 'shelf', 'sub');
    ok(b2.start.stood.includes(b1.start.name) && !b2.start.stood.includes(b2.start.name) && heldIn(bd, b1.start.name, 'shelf/sub', 'waits.txt').dirty === true && JSON.stringify(b2.left) === JSON.stringify([{ folder: oldAt, files: 2 }]), '⑦ another bucket: nothing is renamed, the files stay as they were, and the row says how many wait and in which folder', JSON.stringify([b2.left, b2.start]));
    ok(!foldersIn(bd).includes('VS{clean}') && foldersIn(bd).length === 2, '⑦ …a folder of an earlier start where every record was read and none waits is gone after the mount', foldersIn(bd).join());
    const cleared = await until(() => !fs.existsSync(path.join(bd, 'removed')), 5000);   // the first look's own removal has ended before the second look
    fs.rmSync(oldAt, { recursive: true });
    w.g._cacheLooks.get(b).nextAt = 0; w.g._cacheDue(w.g._get(b)); await w.look(b);
    ok(cleared && w.g.list().find((x) => x.id === b).cacheLeft === null && !w.g._get(b).cacheNote.left && foldersIn(bd).join() === b2.start.name, '⑦ …the files taken out of it: the sweep\'s next look takes the sentence away', JSON.stringify(w.g._get(b).cacheNote));

    // the storage's own folder changed: the same cache folder, another part of it
    const p = w.s3('part', { prefix: 'a' }), pd = w.dir(p), p1 = await w.connect(p); put(pd, p1.start.name, 'shelf/a', 'waits.txt', META_DIRTY); w.g._get(p).prefix = 'b';
    const p2 = await w.connect(p);
    ok(p2.start.name === p1.start.name && JSON.stringify(p2.left) === JSON.stringify([{ folder: path.join(pd, 'vfs', p1.start.name, 'shelf', 'a'), files: 1 }]), '⑦ another folder of the same bucket: the program opens the same cache folder but not that part of it — the row says that too', JSON.stringify(p2.left));

    // not read, two folders, an unproven name
    const n = w.s3('unread'), nd = w.dir(n), n1 = await w.connect(n); put(nd, n1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(n, 'N2');
    w.answer = (act, ask) => (act === 'names' ? { started: true, timedOut: true } : ask());
    const n2 = await w.connect(n); w.answer = null;
    ok(n2.starts === 1 && n2.start.stood.join() === n1.start.name && n2.asks.join() === 'names,look' && n2.left.length === 1 && n2.left[0].files === 1, '⑦ the folder not read: never «empty» — nothing is renamed, the start goes on, the row says what is left', JSON.stringify(n2));
    const t = w.s3('two'), td = w.dir(t), t1 = await w.connect(t); put(td, t1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(t, 'T2');
    const T2 = CARRY.folderName(w.g._rcloneFor(w.g._get(t)).env, []); put(td, T2, 'shelf', 'waits.txt', META_DIRTY, 'the other one');
    const t2 = await w.connect(t);
    ok(t2.start.name === T2 && t2.start.waits.body === 'the other one' && heldIn(td, t1.start.name, 'shelf', 'waits.txt').body === 'mine' && t2.left.length === 1, '⑦ a folder of the new name stands already: no merge — both stay as they were, the last start\'s is said', JSON.stringify(t2));
    const o = w.s3('odd'), od = w.dir(o), o1 = await w.connect(o, { opens: 'VS{other}' }); put(od, 'VS{other}', 'shelf', 'waits.txt', META_DIRTY); put(od, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN); w.sign(o, 'O2');
    const o2 = await w.connect(o);
    ok(o1.note.name === 'VS{other}' && o1.note.sure === false && o2.start.stood.join() === 'VS{clean},VS{other}' && heldIn(od, 'VS{other}', 'shelf', 'waits.txt').dirty === true, '⑦ the program made another folder than the one worked out: kept in mind as not proven, and nothing is ever renamed on it', JSON.stringify([o1.note, o2.start]));

    // a carry that does not finish
    const h = w.s3('halves'), hd = w.dir(h), h1 = await w.connect(h); put(hd, h1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(h, 'H2');
    const H2 = CARRY.folderName(w.g._rcloneFor(w.g._get(h)).env, []), half = () => { if (fs.existsSync(path.join(hd, 'vfsMeta', h1.start.name))) fs.renameSync(path.join(hd, 'vfsMeta', h1.start.name), path.join(hd, 'vfsMeta', H2)); };
    w.answer = (act, ask) => { if (act !== 'carry') return ask(); half(); return { started: true, unknown: true }; };
    const h2 = await w.connect(h); w.answer = null;
    ok(h2.r === false && h2.starts === 0 && h2.asks.join() === 'names,carry,carry' && h2.note.to === H2 && w.g._get(h).desired === 'mounted' && h2.error === require(path.join(REPO, 'src/mount-error-words.js')).wordsFor('cache_carry_unfinished'), '⑦ a carry with no answer, asked twice: nothing is started over two halves, the row says so, and it stays wanted', JSON.stringify(h2));
    w.sign(h, 'H3');
    const h3 = await w.connect(h);
    ok(h3.starts === 1 && h3.start.stood.join() === h3.start.name && h3.start.name !== H2 && h3.start.waits.body === 'mine' && h3.start.waits.dirty === true && h3.asks.join() === 'carry,names,carry,look' && h3.error === null, '⑦ the next connect finishes it first — bytes and record together again — and then carries it to its own name (another sign-in by then)', JSON.stringify(h3));
    const f = w.s3('refused'), fd = w.dir(f), f1 = await w.connect(f); put(fd, f1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(f, 'F2'); fs.chmodSync(path.join(fd, 'vfs'), 0o500);
    const f2 = await w.connect(f);
    ok(f2.starts === 1 && f2.start.stood.join() === f1.start.name && heldIn(fd, f1.start.name, 'shelf', 'waits.txt').dirty === true && heldIn(fd, f1.start.name, 'shelf', 'waits.txt').body === 'mine' && f2.left.length === 1, '⑦ the second rename refused by the disk: the first is taken back, the start goes on, the row says what is left', JSON.stringify(f2));
    const q = w.s3('pressed'), q1 = await w.connect(q); put(w.dir(q), q1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(q, 'Q2');
    w.answer = (act, ask) => { if (act === 'carry') w.g._bumpGen(q); return ask(); };
    const q2 = await w.connect(q); w.answer = null;
    ok(q2.r === false && q2.starts === 0 && q2.error === null, '⑦ a person\'s Disconnect during the carry: no program is started', JSON.stringify(q2));

    // before the hub kept a note
    const v = w.s3('older'), vd = w.dir(v), vm = w.g._get(v); Object.assign(vm, { v2Auth: true, v2By: 'v8' }); w.g._rcloneVersion = async () => 'v8';
    const v1 = await w.connect(v); put(vd, v1.start.name, 'shelf', 'waits.txt', META_DIRTY); delete vm.cacheNote; w.g._rcloneVersion = async () => 'v9';
    w.g._rcloneProbeRun = async (args, env) => (env.RCLONE_CONFIG_VS_V2_AUTH ? { started: true, code: 1, stderr: 'SignatureDoesNotMatch' } : { started: true, code: 0, stderr: '' });
    const v2 = await w.connect(v);
    ok(vm.v2Auth === false && v2.start.name !== v1.start.name && v2.start.stood.join() === v2.start.name && v2.start.waits.dirty === true, '⑦ no note yet, the older signature form given up at this start: the folder of the name today\'s record gave it before is carried', JSON.stringify(v2));
    const y = w.s3('ran out'), ym = w.g._get(y), y1 = await w.connect(y); put(w.dir(y), y1.start.name, 'shelf', 'waits.txt', META_DIRTY); delete ym.cacheNote; w.down = true;
    const y2 = await w.connect(y); w.down = false; w.sign(y, 'Y2');
    const y3 = await w.connect(y);
    ok(y2.start.name === y1.start.name && !y2.note.next.up && y3.start.name !== y1.start.name && y3.start.stood.join() === y3.start.name && y3.start.waits.dirty === true && y3.start.waits.body === 'mine', '⑦ no note yet, the first start never comes up (its sign-in had run out), then a renewed one: the older folder is still known, and carried', JSON.stringify([y2.note, y3.start]));
    const x = w.g.add({ type: 'webdav', name: 'dav', url: 'https://d/', user: 'u', pass: 'one' }), xd = w.dir(x); put(xd, 'VS{aaaaa}', '', 'waits.txt', META_DIRTY);
    const x1 = await w.connect(x);
    ok(x1.start.stood.join() === 'VS{aaaaa}' && JSON.stringify(x1.left) === JSON.stringify([{ folder: path.join(xd, 'vfs', 'VS{aaaaa}'), files: 1 }]), '⑦ no note yet, a WebDAV storage with a pass-phrase: its old folder\'s name proves nothing — said, not carried', JSON.stringify(x1));

    // a WebDAV storage's pass-phrase edited, end to end: update(), its own reconnect
    const e = w.g.add({ type: 'webdav', name: 'edited', url: 'https://d/', user: 'u', pass: 'one' }), ed = w.dir(e), e1 = await w.connect(e); put(ed, e1.start.name, '', 'waits.txt', META_DIRTY);
    const e1b = await w.connect(e), eAt = w.starts.length; w.g.unmount = async (i) => { w.gone(i); return true; };   // the mount table's half alone is a stand-in
    await w.g.update(e, { pass: 'two' }); await w.look(e); delete w.g.unmount;
    const e2 = w.starts[eAt], eRow = w.g.list().find((r) => r.id === e);
    ok(e1b.start.name === e1.start.name && w.starts.length === eAt + 1 && e2.name !== e1.start.name && e2.stood.join() === e2.name && e2.waits.body === 'mine' && e2.waits.dirty === true && eRow.cacheLeft === null && eRow.error === null,
      '⑦ a WebDAV pass-phrase edited on the storage: one connect follows, and what waited is in the folder it opens, nothing beside it', JSON.stringify([e1b.start, w.starts.slice(eAt), eRow.cacheLeft, eRow.error]));

    // the storage list does not reach the disk; a start while clean folders are on their way aside; a look answered when the mount has gone
    const l = w.s3('not landed'), l1 = await w.connect(l); put(w.dir(l), l1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.sign(l, 'L2'); w.g._landing = async () => false;
    const l2 = await w.connect(l); w.g._landing = landing;
    ok(l2.starts === 1 && l2.start.stood.join() === l1.start.name && l2.asks.join() === 'names,look' && !l2.note.to && l2.left.length === 1 && l2.left[0].files === 1, '⑦ the note of a carry not on the disk: nothing is renamed, the start goes on, the row says what is left', JSON.stringify(l2));
    const asideRun = async (W) => {
      const i = W.s3('aside'), d = W.dir(i); put(d, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN);
      let open; const gate = new Promise((r) => { open = r; }), from = W.starts.length; W.answer = (act, ask) => (act === 'away' ? gate.then(ask) : ask());
      const one = W.connect(i), asked = await until(() => W.asks.includes('away'), 5000), two = W.connect(i), early = await until(() => W.starts.length - from > 1, 300);
      open(); await Promise.all([one, two]); W.answer = null;
      return { asked, early, starts: W.starts.length - from, clean: foldersIn(d).includes('VS{clean}') };
    }, a1 = await asideRun(w);
    ok(a1.asked && !a1.early && a1.starts === 2 && !a1.clean, '⑦ a start while a clean folder is on its way aside waits until it is out of the way', JSON.stringify(a1));
    const goneRun = async (W) => {
      const i = W.s3('gone meanwhile'), d = W.dir(i); put(d, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN); W.answer = async (act, ask) => { const r = await ask(); if (act === 'look') W.gone(i); return r; };
      const c = await W.connect(i); W.answer = null; return { asks: c.asks.join(), stands: foldersIn(d).includes('VS{clean}') };
    }, g1 = await goneRun(w);
    ok(g1.asks === 'look' && g1.stands, '⑦ a look answered when the mount has gone meanwhile: nothing is moved or removed on it', JSON.stringify(g1));

    // THE GUARD between a person's bytes and a removal: a record that does not read, bytes with no record, a name that is no UTF-8
    const guardRun = async (W) => {
      const i = W.s3('guard'), d = W.dir(i); put(d, 'VS{torn1}', 'shelf', 'a.txt', '{"Dirty": tr'); put(d, 'VS{bare1}', 'shelf', 'a.txt', null); put(d, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN);
      for (const [t, text] of [['vfs', 'mine'], ['vfsMeta', META_DIRTY]]) { const at = path.join(d, t, 'VS{name1}', 'shelf'); fs.mkdirSync(at, { recursive: true }); fs.writeFileSync(Buffer.concat([Buffer.from(at + '/caf'), Buffer.from([0xe9]), Buffer.from('.txt')]), text); }
      const c = await W.connect(i); return foldersIn(d).filter((x) => x !== c.start.name).join();
    }, kept = await guardRun(w);
    ok(kept === 'VS{bare1},VS{name1},VS{torn1}', '⑦ an old folder with a record that does not read, with bytes no record speaks of, or with a name that is no UTF-8 is kept; the clean one beside them goes', kept);

    // a look not read; the program's own folder not to be told; more folders than the row has lines for; a storage no longer one; removed
    const k = w.s3('many'), kd = w.dir(k), k1 = await w.connect(k); for (const [f, n] of [['VS{aaaa1}', 1], ['VS{aaaa2}', 2], ['VS{aaaa3}', 3], ['VS{aaaa4}', 4], ['VS{aaaa5}', 5]]) for (let j = 0; j < n; j++) put(kd, f, 'shelf', `w${j}.txt`, META_DIRTY);
    const k2 = await w.connect(k), at5 = (f) => path.join(kd, 'vfs', f, 'shelf');
    ok(JSON.stringify(k2.left) === JSON.stringify([{ folder: at5('VS{aaaa5}'), files: 5 }, { folder: at5('VS{aaaa4}'), files: 4 }, { folder: at5('VS{aaaa3}'), files: 3 }, { more: 2, files: 3 }]), '⑦ files wait in five folders: the row has the three fullest, then one line with how many more', JSON.stringify(k2.left));
    const words = [], warn = console.warn; console.warn = (...a) => words.push(a.join(' '));
    let k3; try { w.answer = (act, ask) => (act === 'look' ? { started: true, timedOut: true } : ask()); k3 = await w.connect(k); w.g._cacheLooks.get(k).nextAt = 0; w.g._cacheDue(w.g._get(k)); await w.look(k); } finally { console.warn = warn; w.answer = null; }
    ok(k3.asks.join() === 'look' && JSON.stringify(k3.left) === JSON.stringify(k2.left) && JSON.stringify(w.g._get(k).cacheNote.left) === JSON.stringify(k2.left) && words.filter((x) => x.includes(`vfs cache ${k}: its folders were not read (no answer)`)).length === 1, '⑦ a look with no answer, twice: the row keeps its sentence, the journal says it once, by the storage\'s id', JSON.stringify([k3.left, words]));
    put(kd, 'VS{clean}', 'shelf', 'old.txt', META_CLEAN); w.sign(k, 'K2'); w.answer = (act, ask) => (act === 'names' ? { started: true, timedOut: true } : ask());
    const k4 = await w.connect(k, { opens: 'VS{other}' }); w.answer = null;
    ok(k4.note.name === null && JSON.stringify(k4.left) === JSON.stringify(k2.left) && k4.asks.join() === 'names,look' && foldersIn(kd).includes('VS{clean}'), '⑦ several folders stand and the program\'s own cannot be told: the row keeps its sentence and nothing is cleared', JSON.stringify([k4.note, k4.asks]));
    const SM = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8'), from = SM.indexOf('      for (const l of m.cacheLeft || []) {'), loop = SM.slice(from, SM.indexOf('\n      }\n', from) + 9);
    const drawn = (cacheLeft) => { const kids = []; new Function('m', 'row', 'document', 'tr', loop)({ cacheLeft }, { appendChild: (x) => kids.push(x) }, { createElement: () => ({}) }, (t, v) => t.replace(/\{(\w+)\}/g, (_, x) => v[x])); return kids.map((x) => x.textContent); };
    const four = drawn(k2.left), single = drawn([{ folder: '/c/one', files: 2 }]);
    ok(from > 0 && drawn(null).length === 0 && single.length === 1 && single[0].includes('not uploaded: 2.') && single[0].includes('in /c/one,') && four.length === 4 && four[0].includes(at5('VS{aaaa5}')) && four[3] === 'More folders like these: 2. Files in them that were not uploaded: 3.', '⑦ the page draws the sentence once a folder, and once for the rest', JSON.stringify([single, four]));
    const kRow = () => w.g.list().find((r) => r.id === k), kRec = w.g._get(k); kRec.kind = 'credential'; const asKey = kRow().cacheLeft; delete kRec.kind;
    const saidThen = w.g._cacheSaid.has(k) && w.g._cacheUnread.has(k); w.gone(k); await w.g.remove(k);
    ok(asKey === null && Array.isArray(k2.left) && saidThen && !w.g._cacheSaid.has(k) && !w.g._cacheUnread.has(k) && !kRow(), '⑦ a storage turned into a credential shows no sentence; a removed one leaves nothing of what was said', JSON.stringify([asKey, saidThen]));
    const lots = Array.from({ length: 24000 }, (_, j) => `VS{${String(j).padStart(5, '0')}}`), far = await w.g._cacheAct('away', w.dir(l), { names: lots });
    ok(JSON.stringify(lots).length > 256 * 1024 && !!far && Array.isArray(far.done) && far.done.length === lots.length, `⑦ the child takes ${lots.length} names and answers them (more than one argument, or the bound before, would hold)`, JSON.stringify([JSON.stringify(lots).length, far && (far.error || (far.done || []).length)]));

    // the S3 switch of a newer program (r15229 (1)): one more setting is another folder
    {
    const deaf = (act, ask) => (act === 'names' ? { started: true, timedOut: true } : ask());
    const k = w.s3('switch'), k1 = await w.connect(k); put(w.dir(k), k1.start.name, 'shelf', 'waits.txt', META_DIRTY); w.knows = true; w.answer = deaf;
    const k2 = await w.connect(k); w.answer = null;
    ok(k2.start.name === k1.start.name && k2.start.waits.dirty === true && k2.left === null && !k2.note.bare && k2.asks.join() === 'names,look', '⑦ a program that knows the S3 switch, the folders not read: the start signs as the last one did — the same folder, what waits is found, nothing is left behind', JSON.stringify(k2));
    const k3 = await w.connect(k);
    ok(k3.start.name !== k1.start.name && k3.start.stood.join() === k3.start.name && k3.start.waits.dirty === true && k3.start.waits.body === 'mine' && k3.note.bare === true && k3.note.sure === true, '⑦ …read at the next connect: the switch is given and the folder carried to its name', JSON.stringify(k3));
    w.answer = deaf; const k4 = await w.connect(k); w.answer = null;
    ok(k4.start.name === k3.start.name && k4.start.waits.dirty === true && k4.asks.join() === 'look', '⑦ …given once, it stays given, read or not: the folder\'s name rests on it', JSON.stringify(k4));
    w.knows = false; const k5 = await w.connect(k);
    ok(k5.start.name === k1.start.name && k5.start.stood.join() === k1.start.name && k5.start.waits.dirty === true && !k5.note.bare, '⑦ …a program that does not know it again (the older one put back): the folder is carried back', JSON.stringify(k5));
    }

    // what is «still uploading»
    const fsWas = w.g._cacheFs; w.g._cacheFs = (d) => (d === w.g.dataDir || d.startsWith(w.g.dataDir + '/') ? 'network' : 'local');
    const said1 = (i) => { const r = w.g.list().find((x) => x.id === i); return `${r.cache.why},${(r.cacheLeft || []).length}`; };
    const u = w.g.add({ type: 'webdav', name: 'before the update', url: 'https://d/', user: 'u', pass: 'one' }); put(w.dir(u), 'VS{aaaaa}', '', 'waits.txt', META_DIRTY); await w.connect(u); const u1 = said1(u);
    const s = w.s3('taken up'); put(w.dir(s), CARRY.folderName(w.g._rcloneFor(w.g._get(s)).env, []), 'shelf', 'waits.txt', META_DIRTY); await w.connect(s); const s1 = said1(s);
    w.g._get(s).bucket = 'other'; w.sign(s, 'S2'); await w.connect(s); const s2 = said1(s); w.g._cacheFs = fsWas;
    ok(u1 === 'null,1' && s1 === 'dirty,0' && s2 === 'null,1', '⑦ the first connect after the update: files this start takes up are «still uploading», files of a folder nothing proves are «not uploaded», never both; and so when the storage is another one since', JSON.stringify([u1, s1, s2]));
    const z = mk(MountManager, true, 'left'), Z = seed(z, 'Z', [META_CLEAN]); put(Z.dir, 'VS{older}', '', 'waits.txt', META_DIRTY); Z.m.cacheNote = { name: 'od', sure: true };
    const zTo = await z._placeCache(Z.m), zRow = z.list().find((r) => r.id === 'Z').cache;
    ok(zTo === Z.dir && z._cachePlace.get('Z').reason === 'left' && zRow.why === null, '⑦ files left in a folder of an earlier start are not «still uploading»: the cache is not moved off them, and that line says nothing', JSON.stringify([z._cachePlace.get('Z'), zRow]));

    // what a removal takes with it (r15269 (3))
    const rm = w.s3('removed'), said = async (id, answer = null) => { w.answer = answer; try { return JSON.stringify(await w.g.notUploaded(id)); } finally { w.answer = null; } }, never = await said(rm);
    const rm1 = await w.connect(rm), rd0 = w.dir(rm); put(rd0, rm1.start.name, 'shelf', 'waits.txt', META_DIRTY); put(rd0, rm1.start.name, 'shelf', 'clean.txt', META_CLEAN); w.g._get(rm).bucket = 'other'; w.sign(rm, 'R2');
    const rm2 = await w.connect(rm); put(rd0, rm2.start.name, 'other', 'two.txt', META_DIRTY); put(rd0, rm2.start.name, 'other', 'three.txt', META_DIRTY);
    const whole = await said(rm), silent = await said(rm, () => ({ started: true, timedOut: true })), none = await said(id, () => ({ started: true, timedOut: true }));
    put(rd0, rm2.start.name, 'other', 'torn.txt', '{"Dirty": tr'); const torn = await said(rm);
    ok(never === '{"files":0,"sure":true}' && whole === '{"files":3,"sure":true}' && silent === '{"files":1,"sure":false}' && none === '{"files":0,"sure":false}' && torn === '{"files":3,"sure":false}',
      '⑦ «Remove…»: the files not uploaded in every folder, its own among them; a storage never connected has none; no answer ⇒ what the row says, not sure; a record not read ⇒ not sure', JSON.stringify([never, whole, silent, none, torn]));
    fs.renameSync(rd0, rd0 + '.away'); const gone = await said(rm);
    ok(gone === '{"files":1,"sure":false}', '⑦ …its cache folder not there (a disk not mounted): never «none»', gone);
    const MD = fs.readFileSync(path.join(REPO, 'src/lib/mounts-dialog.js'), 'utf8'), at = MD.indexOf('export async function notUploadedLine('), text = MD.slice(at + 'export '.length, MD.indexOf('\n}\n', at) + 2);
    const lineOf = async (r) => { const asked = []; const s = await new Function('api', 'tr', `${text}\nreturn notUploadedLine;`)(async (u) => { asked.push(u); if (!r) throw new Error('down'); return r; }, (k, v = {}) => k.replace(/\{(\w+)\}/g, (_, x) => v[x]))('/api/mounts/m1'); return asked.join() === '/api/mounts/m1/not-uploaded' ? s : `asked ${asked}`; };
    const L = [await lineOf({ files: 0, sure: true }), await lineOf({ files: 3, sure: true }), await lineOf({ files: 3, sure: false }), await lineOf({ files: 0, sure: false }), await lineOf(null)], known = /^It is not known whether /;
    ok(at > 0 && L[0] === '' && /not uploaded: 3\. They are deleted with it\.$/.test(L[1]) && /not uploaded: at least 3\. They are deleted with it\.$/.test(L[2]) && known.test(L[3]) && known.test(L[4]), '⑦ …the question\'s sentence: nothing where all was read and none waits, the number, «at least», «not known» (a hub that does not answer too)', JSON.stringify(L));

    // RED copies
    const src = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8'), MR = mutantCopies('vfs-cache-carry', REPO), redOf = (from, to, tag) => world(MR.load('src/mounts.js', editAnchor(src, from, to, 'src/mounts.js'), tag).MountManager, tag);
    const R1 = redOf('ok: !!note.sure && !!note.of && note.of === now.of }', 'ok: true }', 'whose'), r1 = R1.s3('moved'), r1a = await R1.connect(r1); put(R1.dir(r1), r1a.start.name, 'shelf', 'waits.txt', META_DIRTY); R1.g._get(r1).bucket = 'other'; R1.sign(r1, 'B2');
    const r1b = await R1.connect(r1);
    ok(!r1b.start.stood.includes(r1a.start.name) && r1b.start.stood.includes(r1b.start.name), '⑦ RED (whose storage it is not asked): another bucket\'s waiting files are handed to this one', JSON.stringify(r1b.start));
    const R2 = redOf('    if (!whole) { m.desired', '    if (false) { m.desired', 'halves'), r2 = R2.s3('halves'), r2a = await R2.connect(r2), rd = R2.dir(r2); put(rd, r2a.start.name, 'shelf', 'waits.txt', META_DIRTY); R2.sign(r2, 'H2');
    R2.answer = (act, ask) => { if (act !== 'carry') return ask(); const a = path.join(rd, 'vfsMeta', r2a.start.name); if (fs.existsSync(a)) fs.renameSync(a, path.join(rd, 'vfsMeta', CARRY.folderName(R2.g._rcloneFor(R2.g._get(r2)).env, []))); return { started: true, unknown: true }; };
    const r2b = await R2.connect(r2);
    ok(r2b.starts === 1 && r2b.start.waits.dirty === true && r2b.start.waits.body === null, '⑦ RED (a start over two halves): the program meets a record with no bytes beside it', JSON.stringify(r2b.start));
    const R3 = redOf('old.filter((f) => !f.waits && ', 'old.filter((f) => ', 'clean'), r3 = R3.s3('moved'), r3a = await R3.connect(r3); put(R3.dir(r3), r3a.start.name, 'shelf', 'waits.txt', META_DIRTY); R3.g._get(r3).bucket = 'other'; R3.sign(r3, 'B2');
    await R3.connect(r3);
    const RS = redOf('    if (names && (!names.length || ', '    if (!names || (!names.length || ', 'unasked'), rs = RS.s3('switch'), rsA = await RS.connect(rs); put(RS.dir(rs), rsA.start.name, 'shelf', 'waits.txt', META_DIRTY); RS.knows = true; RS.answer = deaf;
    const rsB = await RS.connect(rs);
    ok(rsB.start.name !== rsA.start.name && rsB.start.waits.dirty === null && rsB.start.stood.join() === rsA.start.name, '⑦ RED (folders not read are taken for empty): the switch moves the start to a new folder and what waits stays behind', JSON.stringify(rsB.start));
    ok(!foldersIn(R3.dir(r3)).includes(r3a.start.name), '⑦ RED (a folder is taken for clean without asking what waits in it): the waiting file is gone with it');
    const csrc = fs.readFileSync(path.join(REPO, 'src/server/vfs-cache-child.js'), 'utf8'), RN = world(MountManager, 'red-name'); RN.child = MR.write('src/server/vfs-cache-child.js', editAnchor(csrc, "if (e.name.includes('\\uFFFD')) { out.unread++; continue; }", '', 'src/server/vfs-cache-child.js'), 'name');
    const k5 = [await guardRun(redOf('!f.unread && ', '', 'torn')), await guardRun(redOf(' && !f.bare).map(', ').map(', 'bare')), await guardRun(RN)];
    ok(!k5[0].includes('VS{torn1}') && k5[1] === 'VS{name1},VS{torn1}' && k5[2] === 'VS{bare1},VS{torn1}', '⑦ RED ×3 (a record not read, bytes with no record, a name that is no UTF-8 not asked about): that folder goes with the bytes in it', JSON.stringify(k5));
    const k6 = await asideRun(redOf('    await this._cacheAway?.get(m.id);', '', 'aside')), k7 = await goneRun(redOf('if (clean.length && this._mountGen?.get(m.id) === gen && this.isMounted(m) && !this._connecting?.has(m.id)) {', 'if (clean.length) {', 'gone'));
    ok(k6.asked && k6.early && !k7.stands, '⑦ RED ×2 (a start does not wait; the look does not ask whether the mount still stands): a program starts while folders move; a folder goes with no mount up', JSON.stringify([k6, k7]));
    const R4 = redOf('{ fresh: !m.cacheDir }', '{ fresh: true }', 'fresh'), r4 = R4.s3('gone'); await R4.connect(r4); fs.renameSync(R4.dir(r4), R4.dir(r4) + '.away');
    const r4a = JSON.stringify(await R4.g.notUploaded(r4));
    ok(r4a === '{"files":0,"sure":true}', '⑦ RED (a cache folder that is not there is always «none»): the question says that nothing waits', r4a);
  } finally { CS.setChildStarter(realStarter); }

  // ── ⑤ patched-copy controls ──
  const MC = mutantCopies('vfs-cache-place', REPO);
  const psrc = fs.readFileSync(path.join(REPO, 'src/vfs-cache-place.js'), 'utf8');
  const grepFrom = 'function metaVerdict(text) {\n', grepTo = 'function metaVerdict(text) { return /"Dirty":true/.test(text) ? \'dirty\' : \'clean\';\n';
  ok(gateOf(psrc.includes(grepFrom)) && !judgeMeta(MC.load('src/vfs-cache-place.js', editAnchor(psrc, grepFrom, grepTo, "src/vfs-cache-place.js"), 'grep')), '⑤ NEGATIVE CONTROL: a grep-for-a-spelling witness reads the real dirty file CLEAN (red)');
  const dirtyFrom = '  if (witness.dirty) return stay(';
  ok(gateOf(psrc.includes(dirtyFrom)) && !judgePlace(MC.load('src/vfs-cache-place.js', editAnchor(psrc, dirtyFrom, '  if (false) return stay(', "src/vfs-cache-place.js"), 'movedirty')), '⑤ NEGATIVE CONTROL: a move while dirty (red)');
  const msrc = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
  const cpFrom = '      m.cacheDir = p.dir;\n      if (p.from) m.cacheOld = p.from;\n';
  ok(verdictOf(msrc.includes(cpFrom)), '⑤ the copy control anchors on the real switch');
  const gm = mk(MC.load('src/mounts.js', editAnchor(msrc, cpFrom, '      if (p.from) fs.cpSync(p.from, p.dir, { recursive: true });\n' + cpFrom, "src/mounts.js"), 'copy').MountManager, true, 'mut');
  const AM = seed(gm, 'AM', [META_CLEAN]);
  const toM = await gm._placeCache(AM.m);
  ok(fs.readdirSync(toM).length > 0, '⑤ NEGATIVE CONTROL: a copy instead of a switch fills the new dir (the switch leg above would be red)');
  // r2 controls (verify r1 #0 #1 #2 #3)
  const statFrom = msrc.slice(msrc.indexOf('try { const st = fs.statSync(dir); out.exists'), msrc.indexOf("out.error = 'ENOENT-root'; } }\n}\n") + "out.error = 'ENOENT-root'; } }\n}\n".length);
  ok(statFrom.length > 100, '⑤ the #0 control anchors on the real stat block');
  const MM0 = MC.load('src/mounts.js', editAnchor(msrc, statFrom, 'try { out.exists = fs.statSync(dir).isDirectory(); } catch {}\n', "src/mounts.js"), 'catchall').MountManager;
  const e0 = await errnoRun(MM0, 'EACCES', 'mut');
  ok(e0.to === e0.local, '⑤ NEGATIVE CONTROL #0: the old catch{} shape ⇒ an EACCES dirty cache moves "fresh" and is orphaned (red)', JSON.stringify(e0));
  const ovFrom = "    if (!ov.writable) return stay('override-refused',";
  ok(gateOf(psrc.includes(ovFrom)) && verdictOf(MC.load('src/vfs-cache-place.js', editAnchor(psrc, ovFrom, "    if (false) return stay('override-refused',", "src/vfs-cache-place.js"), 'ovw').cachePlacement({ ...net, candidates: [{ dir: '/ro/A', fs: 'local', writable: false, override: true }], witness: clean6 }).move), '⑤ NEGATIVE CONTROL #1: an override obeyed without its writable check ⇒ moves onto the dead dir (red)');
  const durFrom = " : NON_DURABLE_FS_MAGIC.includes(t) ? 'ephemeral'";
  ok(gateOf(psrc.includes(durFrom)) && !judgeDurable(MC.load('src/vfs-cache-place.js', editAnchor(psrc, durFrom, '', "src/vfs-cache-place.js"), 'netonly')), '⑤ NEGATIVE CONTROL #3: the old NETWORK_FS_MAGIC alone ⇒ a tmpfs home is "local" ⇒ the cache moves onto it (red)');
  const memoFrom = 'if (meta && meta.timedOut) memo.set(m.id, Date.now());';
  const mm2 = msrc.includes(memoFrom) && await memoRun(MC.load('src/mounts.js', editAnchor(msrc, memoFrom, 'if (meta && meta.timedOut && !memo.get(m.id)) memo.set(m.id, Date.now());', "src/mounts.js"), 'memo1').MountManager, 'mut');
  ok(gateOf(mm2) && mm2.w2 === 3, '⑤ NEGATIVE CONTROL #2: the memo armed only once ⇒ every reconnect after the window walks again (red)', JSON.stringify(mm2));
} finally {
  await sleep(200);
  fs.rmSync(D, { recursive: true, force: true });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
