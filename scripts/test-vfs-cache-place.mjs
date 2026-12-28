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
//   ⑥ also: files left in a folder of an earlier start never move the cache off them (r15278); a cache folder setting that is refused at a
//     storage's first start leaves it a folder all the same, so that temporary keys behind a rewriting proxy connect (r15372)
// ⑦, the last start's folder handed on and what is left behind, is test-vfs-cache-carry and test-vfs-cache-left (r15341); the three share
// scripts/lib/vfs-cache-world.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { REPO, require, pass, fail, ok, editAnchor, sleep, until, META_DIRTY, META_CLEAN, D, LOCAL_ROOT, S3_SWITCH, MountManager, CS, realStarter, mk, world, put } from './lib/vfs-cache-world.mjs';

// ① REAL rclone vfsMeta bytes (scripts/lib/vfs-cache-world.mjs says how they were made), and the spelling with no space
const META_NOSPACE = '{"ModTime":"2026-10-09T04:42:04.4329626-07:00","Size":6,"Rs":[{"Pos":0,"Size":6}],"Fingerprint":"","Dirty":true}';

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

  // files left in a folder of an earlier start (r15278)
  const z = mk(MountManager, true, 'left'), Z = seed(z, 'Z', [META_CLEAN]); put(Z.dir, 'VS{older}', '', 'waits.txt', META_DIRTY); Z.m.cacheNote = { name: 'od', sure: true };
  const zTo = await z._placeCache(Z.m), zRow = z.list().find((r) => r.id === 'Z').cache;
  ok(zTo === Z.dir && z._cachePlace.get('Z').reason === 'left' && zRow.why === null, '⑥ files left in a folder of an earlier start are not «still uploading»: the cache is not moved off them, and that line says nothing', JSON.stringify([z._cachePlace.get('Z'), zRow]));

  // 主开发 r15372 (a): an S3 storage with temporary keys behind a proxy that rewrites the signed header — served with the newer program's switch alone, and
  // that is given only where the cache folder was read — under a cache folder setting that is refused: the whole connect, the real child
  const behind = (MM, tag) => {
    const w = world(MM, tag), file = path.join(D, 'a-file-' + tag); fs.writeFileSync(file, ''); w.knows = true;
    Object.assign(w.g, { _getSetting: (k) => (k === 'mounts.vfsCacheRoot' ? path.join(file, 'vc') : undefined), _rcloneVersion: async () => 'v9', _rcloneProbeRun: async (args) => ({ started: true, stdout: '', ...(args.includes(S3_SWITCH) ? { code: 0, stderr: '' } : { code: 1, stderr: 'SignatureDoesNotMatch' }) }) });
    const add = (name) => w.s3(name, { sessionToken: 'made-up' }), there = (i) => fs.existsSync(w.dir(i)), served = (i, c) => c.starts === 1 && c.error === null && c.start.name === w.nameOf(i, { bare: true }) && c.note.bare === true, no = (c) => c.starts === 0 && /temporary-credential \(STS\)/.test(String(c.error));
    return { w, there, served, no, first: () => add('first'), remembered: () => { const i = add('remembered'); w.g._get(i).cacheDir = w.dir(i); return i; } };   // remembered: a record an earlier hub left behind such a setting, its folder never made
  };
  const T = behind(MountManager, 'refused'), n = T.first(), n0 = T.there(n), n1 = await T.w.connect(n), why = T.w.g.list().find((x) => x.id === n).cache.why, n2 = await T.w.connect(n);
  ok(!n0 && why === 'override-refused' && T.served(n, n1) && T.there(n) && T.served(n, n2), '⑥ a new storage, its cache folder setting refused: its own folder is made and remembered, read as «none», and the very first start is served — as is the next', JSON.stringify([why, n1, n2]));
  const o = T.remembered(), o0 = T.there(o), o1 = await T.w.connect(o), o2 = await T.w.connect(o);
  ok(!o0 && T.no(o1) && T.there(o) && T.served(o, o2), '⑥ a folder remembered and never made: «not read», so refused once by its sentence, the folder made there; the next connect is served, the setting refused still', JSON.stringify([o1, o2]));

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
  // r15372 (a)'s: nothing made for a new record and its missing folder asked as any other; nothing made at the refusal
  const RF = behind(MC.load('src/mounts.js', editAnchor(editAnchor(msrc, "if (fresh || (!p.pendingMove && p.reason !== 'override-refused'))", "if (!p.pendingMove && p.reason !== 'override-refused')", 'src/mounts.js'), 'stood = await this._cacheNames(dir, { fresh });', 'stood = await this._cacheNames(dir);', 'src/mounts.js'), 'unmade').MountManager, 'unmade'), rf = RF.first(), rf1 = await RF.w.connect(rf);   // stale-pins: kept — the form before round 444's cure, planted in the red copy
  const RK = behind(MC.load('src/mounts.js', editAnchor(msrc, 'if (m.cacheDir) await this._makeCacheDir(m.cacheDir);', '', 'src/mounts.js'), 'forgood').MountManager, 'forgood'), rk = RK.remembered(), rk1 = await RK.w.connect(rk), rk2 = await RK.w.connect(rk);
  ok(RF.no(rf1) && RK.no(rk1) && RK.no(rk2) && !RK.there(rk), '⑤ NEGATIVE CONTROL r15372 ×2: the new storage is refused at its first start; the remembered one at every connect (red)', JSON.stringify([rf1, rk1, rk2]));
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
  CS.setChildStarter(realStarter); await sleep(200);
  fs.rmSync(D, { recursive: true, force: true });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
