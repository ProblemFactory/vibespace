#!/usr/bin/env node
// test-disk-walk-measure — A MEASUREMENT (row B-0a39 «no silent eviction», 主开发 r10351 (A): «the measure first»): what ONE walk of a
// pod's root filesystem costs, as the hub's half of the row would run it, before any cadence is fixed. A pod's local disk as its cluster
// counts it is the container's writable layer: what was written since the container started. From inside, that is every entry of the root
// filesystem whose CHANGE TIME is at or after the start (the image's own files sit in the read-only layers, older), summed by its blocks,
// never entering another file system (the home volume, /proc, the mounts). THE STAND-IN, on the test machine's DISK (/var/tmp), in this
// run's own folder, removed at every exit and signal — the removal never enters another file system:
//   an OLD part (the image's own files, planted BEFORE the stamp) and a NEW part (what the pod wrote, planted AFTER it), the outlier's
//   shape (a few hundred thousand small files, the CLI's store-like folders), first SMALL (30 000 files), then LARGE (300 000; at most
//   1.5 GiB on disk in all, one tree at a time)
//   THE WALK: ONE child, as the product would run it — `nice -n 19 ionice -c 3 node <walker>` (the walker planted below: a stack walk,
//   one lstat an entry, the same file system only, the blocks of each entry changed since the stamp, summed in total and by top folder —
//   the item's «largest folders» from the same pass); three walks a size, the first right after planting
//   COLD: NOT FORCED — an unprivileged suite cannot empty the kernel's inode and dentry caches (drop_caches is root's); every walk here
//   is a warm one, said so in its line
// Exits 0 when every step ran (the kit keeps a `--one` run's whole log); 1 when a step could not run (said by name). ci.mjs EXCLUDED names it.
// Run (machine 1, alone): tb gate <worktree> --one test-disk-walk-measure
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require(path.join(REPO, 'src/fixture-guard.js'));
const ROOT = path.join(TMP_ROOTS[1], `${FIXTURE_CWD_PREFIX}disk-walk-${process.pid}`);
const BUDGET = 1.5 * 2 ** 30, FREE_NEEDED = 4 * 2 ** 30, BLOCK = 4096;
const log = (s) => console.log('  MEASURE ' + s);
let failed = 0;
const fail = (s) => { failed++; console.log('  ✗ ' + s); };
const gib = (b) => `${(b / 2 ** 30).toFixed(2)} GiB`, mib = (b) => `${(b / 2 ** 20).toFixed(1)} MiB`, sec = (ms) => `${(ms / 1000).toFixed(2)} s`;

// THE REMOVAL: bottom-up, this tree's own file system only — a directory on another device is left standing and said, never entered
function removeSameFs(root) {
  let dev; try { dev = fs.lstatSync(root).dev; } catch { return { removed: 0, left: [] }; }
  const left = [], dirs = [], stack = [root];
  let removed = 0;
  while (stack.length) {
    const d = stack.pop(); dirs.push(d);
    let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { let st = null; try { st = fs.lstatSync(p); } catch { } if (st && st.dev === dev) stack.push(p); else if (st) left.push(p); }
      else { try { fs.unlinkSync(p); removed++; } catch { } }
    }
  }
  for (const d of dirs.reverse()) { try { fs.rmdirSync(d); } catch { } }
  return { removed, left };
}
const clean = () => { const r = removeSameFs(ROOT); if (r.left.length) console.log(`  MEASURE removal: ${r.left.length} folder(s) on another file system left standing, never entered: ${r.left.slice(0, 3).join(', ')}`); };
process.on('exit', clean);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { clean(); process.exit(130); });

// THE WALKER, as the hub's child would run it (a stand-in of the product's own, planted in this run's folder)
const WALKER_SRC = `'use strict';
// SUITE-OWNED (scripts/test-disk-walk-measure.mjs): ONE walk of a root — every entry's lstat, the same file system only (another device is
// counted as met, never entered), the blocks of each entry whose change time is at or after SINCE (ms), in total and by top folder
const fs = require('fs'), path = require('path');
const root = process.argv[2], since = Number(process.argv[3]);
const dev = fs.lstatSync(root).dev, byTop = Object.create(null), t0 = Date.now();
let bytes = 0, entries = 0, seen = 0, other = 0, unread = 0;
const stack = [[root, null]];
while (stack.length) {
  const [d, top] = stack.pop();
  let ents;
  try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { unread++; continue; }
  for (const e of ents) {
    const p = path.join(d, e.name), t = top || e.name;
    let st; try { st = fs.lstatSync(p); } catch { unread++; continue; }
    seen++;
    if (st.dev !== dev) { other++; continue; }
    if (st.ctimeMs >= since) { const b = st.blocks * 512; bytes += b; entries++; byTop[t] = (byTop[t] || 0) + b; }
    if (e.isDirectory()) stack.push([p, t]);
  }
}
process.stdout.write(JSON.stringify({ bytes, entries, seen, other, unread, byTop, ms: Date.now() - t0 }));
`;
const WALKER = path.join(ROOT, 'walker.cjs');

const STATFS_NAMES = { 0x01021994: 'tmpfs', 0xef53: 'ext2/3/4', 0x58465342: 'xfs', 0x794c7630: 'overlay', 0x9123683e: 'btrfs', 0x2fc12fc1: 'zfs' };
function plant(dir, nDirs, perDir, sizeOf) {
  let files = 0, dirs = 0;
  for (let i = 0; i < nDirs; i++) {
    const d = path.join(dir, `store-${String(i).padStart(4, '0')}`, 'objects', (i % 256).toString(16).padStart(2, '0'));
    fs.mkdirSync(d, { recursive: true }); dirs += 3;
    for (let j = 0; j < perDir; j++) { fs.writeFileSync(path.join(d, `${(i * perDir + j).toString(16).padStart(38, '0')}`), PAYLOAD.subarray(0, sizeOf(i, j))); files++; }
  }
  return { files, dirs };
}
const PAYLOAD = Buffer.alloc(BLOCK, 0x61);
const size = (i, j) => 1024 + ((i * 7 + j * 13) % 2048);   // 1–3 KiB a file: one block each

// the walk as the product runs it: one child, niced, the idle I/O class when the machine has ionice
const hasIonice = spawnSync('ionice', ['-c', '3', 'true']).status === 0;
function walk(root, since) {
  const argv = hasIonice ? ['-n', '19', 'ionice', '-c', '3', process.execPath, WALKER, root, String(since)] : ['-n', '19', process.execPath, WALKER, root, String(since)];
  const t0 = Date.now(), r = spawnSync('nice', argv, { encoding: 'utf8', maxBuffer: 16 * 2 ** 20, timeout: 600000 });
  const wall = Date.now() - t0;
  if (r.status !== 0) return { error: `${r.error ? r.error.message : `exit ${r.status}`}: ${String(r.stderr || '').slice(0, 200)}`, wall };
  try { return { ...JSON.parse(r.stdout), wall }; } catch { return { error: `its answer did not read: ${String(r.stdout).slice(0, 120)}`, wall }; }
}

fs.mkdirSync(ROOT, { recursive: true });
const sf = fs.statfsSync(ROOT), freeAt = sf.bavail * sf.bsize, kind = STATFS_NAMES[sf.type] || `type 0x${sf.type.toString(16)}`;
log(`the stand-in's folder: ${ROOT} — ${kind}, ${gib(freeAt)} free; node ${process.version}; the walk's child: nice -n 19${hasIonice ? ' ionice -c 3' : ' (no ionice on this machine: niced only)'}; ${os.cpus().length} cores, load ${os.loadavg().map((x) => x.toFixed(2)).join(' / ')}`);
if (sf.type === 0x01021994) log('NOTE: this folder is tmpfs (memory) — a pod\'s writable layer is on its node\'s disk: every walk below is a memory walk');
if (freeAt < FREE_NEEDED) { fail(`REFUSED: ${gib(freeAt)} free under ${TMP_ROOTS[1]}, ${gib(FREE_NEEDED)} asked before any planting — nothing planted`); process.exit(1); }
fs.writeFileSync(WALKER, WALKER_SRC);

for (const [name, oldDirs, newDirs, perDir] of [['SMALL', 40, 80, 250], ['LARGE', 200, 1000, 250]]) {
  const tree = path.join(ROOT, name.toLowerCase());
  const planned = ((oldDirs + newDirs) * perDir + (oldDirs + newDirs) * 3) * BLOCK;
  if (planned > BUDGET) { fail(`${name}: ${gib(planned)} planned is over the ${gib(BUDGET)} budget — not planted`); continue; }
  const t0 = Date.now(), old = plant(path.join(tree, 'image'), oldDirs, perDir, size), tOld = Date.now() - t0;
  // THE STAMP (the container's start): the old part's last change more than a second before it, the new part after it (the kernel's
  // change-time clock is a coarse one, a tick behind the wall clock at most: a pause either side)
  await new Promise((z) => setTimeout(z, 1100));   // a second past the old part's last change
  const since = Date.now();
  await new Promise((z) => setTimeout(z, 50));     // a tick past the stamp
  const t1 = Date.now(), neu = plant(path.join(tree, 'written'), newDirs, perDir, size), tNew = Date.now() - t1;
  log(`${name} planted: the old part ${old.files} files in ${old.dirs} folders (${sec(tOld)}), then the stamp, then the new part ${neu.files} files in ${neu.dirs} folders (${sec(tNew)}) — ${old.files + neu.files} files in all`);
  const walks = [];
  for (let k = 1; k <= 3; k++) {
    const w = walk(tree, since);   // the size's own tree its root: its top folders are «image» (old) and «written» (new)
    if (w.error) { fail(`${name} walk #${k}: ${w.error}`); continue; }
    walks.push(w);
    const top = Object.entries(w.byTop).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t, b]) => `${t} ${mib(b)}`).join(', ');
    log(`${name} walk #${k} (warm${k === 1 ? ', right after planting' : ''}): ${sec(w.wall)} wall (the walker's own ${sec(w.ms)}), ${w.seen} entries seen (${Math.round(w.seen / Math.max(0.001, w.ms / 1000))} a second), ${w.entries} changed since the stamp = ${mib(w.bytes)} (by top folder: ${top}), another file system met ${w.other}, unread ${w.unread}`);
  }
  // THE CHECK: the walk counts the new part (its files, its folders, the folders above them made after the stamp) and nothing of the old
  const w = walks[0];
  if (w) {
    const newEntries = neu.files + neu.dirs + 1, okCount = w.entries === newEntries && !w.byTop.image && Object.keys(w.byTop).join() === 'written';   // + «written» itself
    if (okCount) console.log(`  ✓ ${name}: the walk counted the new part only — ${w.entries} entries changed since the stamp (the new part's files, its folders and its top folder), none of the old part`);
    else fail(`${name}: the walk counted ${w.entries} entries since the stamp (the new part holds ${newEntries}; by top: ${JSON.stringify(Object.keys(w.byTop))})`);
  }
  const t2 = Date.now(), r = removeSameFs(tree);
  log(`${name} removed: ${r.removed} files in ${sec(Date.now() - t2)} (this file system only${r.left.length ? `; ${r.left.length} folder(s) on another left standing` : ''})`);
}
log('COLD: not forced — an unprivileged suite cannot empty the kernel\'s inode and dentry caches (drop_caches is root\'s); every walk above is warm. A cold walk reads each folder and inode from the disk: its cost is the disk\'s, read once on a pod by its person if wanted');
console.log(failed ? `\n${failed} step(s) did not run as planned (the MEASURE lines above are what ran)` : '\nALL MEASURED (the MEASURE lines above are the result)');
process.exit(failed ? 1 : 0);
