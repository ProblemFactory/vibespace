'use strict';
// THE DISK STAND-IN (B-5ab4 unit 2's form, its pictures — 主开发 r7755 / r7808): preloaded into a hub a driver boots (`--require`), it
// answers `fs.promises.statfs` for the hub's data folder (VS_DISK_STANDIN_DIR and everything under it) with the reading
// VS_DISK_STANDIN names, «free,total» in bytes — so the floor's REAL reader (src/disk-free.js) reads a disk the scene chose: low for
// the floor's pause with its numbers, roomy for the card with the disk read. Any other path is answered by the real statfs. A driver's
// or a suite's boot only, never a product's.
const fs = require('fs');
const path = require('path');
const m = /^(\d+),(\d+)$/.exec(String(process.env.VS_DISK_STANDIN || ''));
const under = process.env.VS_DISK_STANDIN_DIR ? path.resolve(process.env.VS_DISK_STANDIN_DIR) : null;
if (m && under && fs.promises && typeof fs.promises.statfs === 'function') {
  const real = fs.promises.statfs.bind(fs.promises);
  const bsize = 4096, free = Number(m[1]), total = Number(m[2]);
  fs.promises.statfs = async (p, ...rest) => {
    const r = path.resolve(String(p));
    if (r === under || r.startsWith(under + path.sep)) return { type: 0, bsize, blocks: Math.floor(total / bsize), bfree: Math.floor(free / bsize), bavail: Math.floor(free / bsize), files: 0, ffree: 0 };
    return real(p, ...rest);
  };
}
