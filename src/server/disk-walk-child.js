'use strict';
/**
 * B-0a39 «NO SILENT EVICTION» (主开发 r10351 (B)) — THE DISK WALK's CHILD: src/server/disk-pressure-watch.js starts it through the hub's
 * child starter under `nice -n 19 ionice -c 3` (niced only without ionice), ONE in flight, bounded — never the hub's process. argv:
 * <root> <since, ms since the epoch>. It lstats every entry of the root's file system on that file system only (another st_dev — the
 * home volume, /proc, every mount — is met, never entered) and sums the blocks of each entry whose change time is at or after <since>,
 * in total and by top folder: ONE JSON line on stdout, and it ends (no exit call: the line is written whole). It throws when it is
 * not its own process.
 */
if (require.main !== module) throw new Error('src/server/disk-walk-child.js runs only as its own process (src/server/disk-pressure-watch.js starts it through the starter)');
const fs = require('fs');
const path = require('path');

/** SYNC walk — this process only. → { bytes, entries, seen, other, unread, byTop } */
function walkRoot(root, since) {
  const dev = fs.lstatSync(root).dev, byTop = Object.create(null);
  let bytes = 0, entries = 0, seen = 0, other = 0, unread = 0;
  const stack = [[root, null]];
  while (stack.length) {
    const [d, top] = stack.pop();
    let ents;
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { unread++; continue; }
    for (const e of ents) {
      const p = path.join(d, e.name), t = top || path.join(root, e.name);
      let st; try { st = fs.lstatSync(p); } catch { unread++; continue; }
      seen++;
      if (st.dev !== dev) { other++; continue; }   // another file system: met, never entered
      if (st.ctimeMs >= since) { const b = st.blocks * 512; bytes += b; entries++; byTop[t] = (byTop[t] || 0) + b; }
      if (e.isDirectory()) stack.push([p, t]);
    }
  }
  return { bytes, entries, seen, other, unread, byTop };
}

process.stdout.write(JSON.stringify(walkRoot(process.argv[2] || '/', Number(process.argv[3]) || 0)));
