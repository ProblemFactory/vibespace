'use strict';
/**
 * THE FOLDER A STORE WRITES INTO IS THE FOLDER IT READ (B-574d, the first landing's cure — 主开发 r5778 / r5793 / r5826). PURE,
 * imports nothing. When a drive or a share is mounted over a data folder after the start (or taken off it), every store holds a
 * memory that was never read from the files now at that path: a write there would replace them. The fact that decides it is the
 * FOLDER's, not one file's — so the store writer reads each store's folder when that store first reads its file, and compares it
 * before every rename and every append (src/store-writer-worker.js).
 *
 * WHAT THE KERNEL'S PAGES SETTLE (quoted in the line and the kb):
 *   · the DEVICE (proc_pid_mountinfo(5) field 3, «the value of st_dev for files on this filesystem») is an anonymous number given to
 *     a network or FUSE file system's superblock at its mount; no page promises it back after a remount — so a changed device is
 *     only the TRIGGER, never the verdict;
 *   · the folder's own INODE cannot judge the scene: a FUSE mount's root is node FUSE_ROOT_ID, «The node ID of the root inode»,
 *     defined as 1 (include/uapi/linux/fuse.h) — two different FUSE folders mounted at one path both read 1; mount.cifs(8) promises
 *     server numbers only «may be persistent», and with noserverino the «Client generates inode numbers itself»;
 *   · the MOUNT TABLE names a mount by its file system type (field 9), its mount source (field 10, «filesystem-specific information
 *     or "none"») and the root of the mount inside that file system (field 4).
 * THE LAW (r5793): THE SAME FOLDER MOUNTED AGAIN IS THE SAME FOLDER; ANOTHER FOLDER AT THE SAME PATH IS NOT. A folder's identity is
 * the mount that holds it — {type, source, root} — and the folder's path inside that mount. The same share mounted again reads the
 * same four; another share, the empty mount point under it, or another folder bound there reads another. WHERE THE TABLE CANNOT
 * TELL TWO FOLDERS APART (a source of «none», or a source that only repeats the type — tmpfs, overlay, a FUSE daemon naming
 * itself) the judgment takes the side that never writes over an unread file: ANOTHER — a named limit. A bind mount from the same
 * disk keeps the device, so the trigger never fires there: the other named limit.
 */

/** the table's own escapes (a space is \040, a tab \011, a newline \012, a backslash \134) */
const unescape = (s) => String(s == null ? '' : s).replace(/\\([0-7]{3})/g, (m, o) => String.fromCharCode(parseInt(o, 8)));
/** /proc/self/mountinfo text → [{id, parent, dev, root, target, fstype, source}] in the table's order (a later mount over the same
 *  point hides an earlier one) */
function parseMountinfo(text) {
  const rows = [];
  for (const line of String(text || '').split('\n')) {
    const dash = line.indexOf(' - ');
    if (dash < 0) continue;
    const pre = line.slice(0, dash).split(' '), post = line.slice(dash + 3).split(' ');
    if (pre.length < 5 || !pre[4]) continue;
    rows.push({ id: pre[0], parent: pre[1], dev: pre[2], root: unescape(pre[3]), target: unescape(pre[4]), fstype: post[0] || '', source: unescape(post[1] || '') });
  }
  return rows;
}
const norm = (p) => { const s = String(p || '').replace(/\/+/g, '/'); return s.length > 1 ? s.replace(/\/$/, '') : s; };
/** the mount a folder lives on: the longest mount point it is under, the LATER of two at one point (the visible one) — the same
 *  choice as src/local-index.js mountOf (parity-pinned by scripts/test-store-folder.mjs) */
function mountRowOf(rows, dir) {
  const d = norm(dir);
  if (!d.startsWith('/')) return null;
  let best = null;
  for (const r of rows || []) {
    const t = norm(r.target);
    if (!(t === '/' || d === t || d.startsWith(t + '/'))) continue;
    if (!best || t.length >= norm(best.target).length) best = r;
  }
  return best;
}
/** a folder's IDENTITY by the table: {type, source, root, rel} (rel = its path inside the mount), or null (no table / no mount) */
function identityOf(mountinfoText, dir) {
  const m = mountRowOf(parseMountinfo(mountinfoText), dir);
  if (!m) return null;
  const t = norm(m.target), d = norm(dir);
  return { type: m.fstype, source: m.source, root: m.root, rel: d === t ? '' : d.slice(t === '/' ? 1 : t.length + 1) };
}
/** a source the table gives that names no folder: «none», empty, or the type's own word (tmpfs, overlay, fuse.<daemon> naming itself) */
const namesNothing = (id) => !id.source || id.source === 'none' || id.source === id.type || id.source === String(id.type).replace(/^fuse\./, '');
/** THE JUDGMENT: is the folder at the path NOW the folder read at the start? → {same, why}. Never «same» where the table cannot
 *  tell two folders apart (the side that never writes over an unread file) */
function sameFolder(start, now) {
  if (!start || !now) return { same: false, why: start ? 'the mount table names no mount for the folder now' : 'the folder was not read at the start' };
  if (start.type !== now.type) return { same: false, why: `another file system is there (${start.type} at the start, ${now.type} now)` };
  if (start.source !== now.source) return { same: false, why: 'another drive or share is mounted there' };
  if (start.root !== now.root || start.rel !== now.rel) return { same: false, why: 'another folder of that drive is there' };
  if (namesNothing(now)) return { same: false, why: `the mount table cannot tell this ${now.type} folder from another (its source names no folder)` };
  return { same: true, why: 'the same folder, mounted again' };
}
module.exports = { parseMountinfo, mountRowOf, identityOf, sameFolder, namesNothing, unescape };
