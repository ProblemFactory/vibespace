'use strict';
/**
 * B-0a39 «NO SILENT EVICTION» (主开发 r10351 (B)) — THE DISK WALK's CHILD: src/server/disk-pressure-watch.js starts it through the hub's
 * child starter under `nice -n 19 ionice -c 3` (niced only without ionice), ONE in flight, bounded — never the hub's process. argv:
 * <root> <since, ms since the epoch>. It lstats every entry of the root's file system on that file system only (another st_dev — the
 * home volume, /proc, every mount — is met, never entered) and sums the blocks of each entry whose change time is at or after <since>,
 * in total and by top folder: ONE JSON line on stdout, and it ends (no exit call: the line is written whole). It throws when it is
 * not its own process. r10492: the folders it could not read are counted and named; its reply is bounded by its shape.
 */
if (require.main !== module) throw new Error('src/server/disk-walk-child.js runs only as its own process (src/server/disk-pressure-watch.js starts it through the starter)');
const fs = require('fs');
const path = require('path');

const TOP_KEEP = 64;   // r10492 R2 (d): the reply bounded by its SHAPE — the largest top folders kept, the rest summed under one name
const REST = '(the other top-level entries)';
const UNREAD_TOPS = 5;
const SLASH = Buffer.from('/');
/** SYNC walk — this process only. Names are read as BYTES (r10492 R1: a name that is not UTF-8 still lstats; its folder key is
 *  its UTF-8 reading). → { bytes, entries, seen, other, unread, unreadTops: [[top, n]…], byTop } — `unread` counts every folder
 *  or entry it could not read, `unreadTops` the top folders they were met under (the largest counts first, at most UNREAD_TOPS) */
function walkRoot(root, since, { otherDev = null } = {}) {
  const rootB = Buffer.from(root), dev = fs.lstatSync(rootB).dev, byTop = new Map(), unreadAt = new Map();
  let bytes = 0, entries = 0, seen = 0, other = 0, unread = 0;
  const miss = (top) => { unread++; const k = top === null ? root : top.toString('utf8'); unreadAt.set(k, (unreadAt.get(k) || 0) + 1); };
  const stack = [[rootB, null]];
  while (stack.length) {
    const [d, top] = stack.pop();
    let ents;
    try { ents = fs.readdirSync(d, { withFileTypes: true, encoding: 'buffer' }); } catch { miss(top || d); continue; }
    for (const e of ents) {
      const p = Buffer.concat(d[d.length - 1] === 0x2f ? [d, e.name] : [d, SLASH, e.name]), t = top || p;
      let st; try { st = fs.lstatSync(p); } catch { miss(t); continue; }
      seen++;
      if (st.dev !== dev || (otherDev !== null && p.toString('utf8') === otherDev)) { other++; continue; }   // another file system: met, never entered
      if (st.ctimeMs >= since) { const b = st.blocks * 512, k = t.toString('utf8'); bytes += b; entries++; byTop.set(k, (byTop.get(k) || 0) + b); }
      if (e.isDirectory()) stack.push([p, t]);
    }
  }
  const tops = [...byTop.entries()].sort((x, y) => y[1] - x[1]), kept = Object.fromEntries(tops.slice(0, TOP_KEEP));
  const rest = tops.slice(TOP_KEEP).reduce((s, x) => s + x[1], 0);
  if (rest > 0) kept[REST] = rest;
  return { bytes, entries, seen, other, unread, unreadTops: [...unreadAt.entries()].sort((x, y) => y[1] - x[1]).slice(0, UNREAD_TOPS), byTop: kept };
}

// argv: <root> <since> [--test-other-dev <path>: a SUITE's seam — that one entry is read as another file system (no suite may mount);
// the watch never passes it]
const argv = process.argv.slice(2), at = argv.indexOf('--test-other-dev');
process.stdout.write(JSON.stringify(walkRoot(argv[0] || '/', Number(argv[1]) || 0, { otherDev: at >= 0 ? String(argv[at + 1] || '') : null })));
