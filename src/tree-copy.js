'use strict';
// SHARED (the device agent bundles it; the hub's plugin installer requires it) — 主开发 r12904 / r12905, the hotfix on 2.369.444:
// A FOLDER IS COPIED BY ONE SYNCHRONOUS WALK OF OURS, NEVER BY NODE's SYNCHRONOUS RECURSIVE COPY. On Node 24 that copy ENDS THE
// PROCESS (std::terminate, exit 134, no error reaches JavaScript) on a folder holding a link whose target cannot be read for a reason
// other than «not there» — a link that names itself, a link under a folder with no search right — and such links are ordinary in a
// person's folders; the device agent and the hub would end with it. Here each item is read by ONE lstat and decided by its kind:
//   - a folder is made (one that stands is entered, as Node's copy merged into it), its mode given after its items;
//   - a regular file is copied by copyFileSync (its mode with it, as Node's copy gave it);
//   - a link is made by readlink then symlink — its target AS WRITTEN (`links: 'written'`: 主开发 r12900, the train's one result on every
//     road and machine) or resolved against the SOURCE link's folder (`links: 'resolved'`, what Node's copy wrote with verbatimSymlinks
//     false: the release line); its target is never read;
//   - a pipe, a socket or a device is LEFT OUT and counted (`leftOut`), as Node 24's recursive copy left it out — the caller says the
//     count, never a silent fewer.
// A name that already stands where a file or a link goes follows `exist`: 'keep' (it stays, counted in `kept`: cp -rn), 'refuse' (an
// ERR_FS_CP_EEXIST before anything is written over it), 'replace' (the standing name removed first — never written through — then the copy).
// A folder where a file stands, or a file where a folder stands, is refused — each refusal by the very code Node's copy gave
// (ERR_FS_CP_DIR_TO_NON_DIR, ERR_FS_CP_NON_DIR_TO_DIR, ERR_FS_CP_EEXIST, ERR_FS_CP_EINVAL), so a caller's words stay its own.
// A failure midway leaves what had landed and everything that stood before: no cleanup here (each caller keeps its own).
// r12910 T1: A COPY INTO ITSELF IS REFUSED BY IDENTITY before anything is made — the source folder's device and file number against the
// target and each of its standing ancestors (a target reached through a link into the source, a name that differs only by case on a disk
// that folds case), read as big integers; where a disk gives no file number (0) the path's text alone decides, as before.
// r12910 T2: the TOP item a pipe, a socket or a device is refused by its code (a copy that copies nothing never answers ok); «left out
// and counted» is for an item inside a folder only.
// r12910 T4, A WINDOWS MACHINE (the device agent's first users) — NOT MEASURED ON A WINDOWS MACHINE: a link is made by symlinkSync with no
// kind given (Node picks a file or a folder link by what its target is; making one needs that machine's privilege or Developer Mode, as
// Node's own copy needed); a junction reads as a link (lstat) and is made as a link to the same target; the identity is read as big
// integers (a file number past the plain number's range stays exact), and a file number of 0 falls back to the path's text alone.
const fs = require('fs');
const path = require('path');

const EXIST = new Set(['keep', 'refuse', 'replace']), LINKS = new Set(['resolved', 'written']);
const coded = (msg, code, p) => Object.assign(new Error(msg), { code, path: p });

function copyTree(src, dest, { exist = 'refuse', links = 'resolved' } = {}) {
  if (!EXIST.has(exist) || !LINKS.has(links)) throw new TypeError(`copyTree: exist ${exist}, links ${links}`);
  const a = path.resolve(String(src)), b = path.resolve(String(dest)), self = () => coded(`cannot copy ${src} into itself (${dest})`, 'ERR_FS_CP_EINVAL', String(dest));
  if (b === a || b.startsWith(a + path.sep)) throw self();
  const top = fs.lstatSync(a, { bigint: true });
  if (top.isFIFO() || top.isSocket() || top.isBlockDevice() || top.isCharacterDevice()) throw coded(`${src} is ${top.isFIFO() ? 'a pipe' : top.isSocket() ? 'a socket' : 'a device'}, which cannot be copied`, top.isFIFO() ? 'ERR_FS_CP_FIFO_PIPE' : top.isSocket() ? 'ERR_FS_CP_SOCKET' : 'ERR_FS_CP_UNKNOWN', String(src));
  if (top.isDirectory() && top.ino !== 0n) {
    for (let p = b; ; p = path.dirname(p)) {
      let st = null; try { st = fs.statSync(p, { bigint: true }); } catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR')) throw e; }
      if (st && st.dev === top.dev && st.ino === top.ino) throw self();
      if (path.dirname(p) === p) break;
    }
  }
  const out = { folders: 0, files: 0, links: 0, kept: 0, leftOut: 0 }, modes = [];
  const standing = (d) => { try { return fs.lstatSync(d); } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; } };
  for (const stack = [[a, b]]; stack.length;) {
    const [s, d] = stack.pop(), l = fs.lstatSync(s), at = standing(d);
    if (l.isDirectory()) {
      if (at && !at.isDirectory()) throw coded(`${d} stands as a file where the copy has a folder`, 'ERR_FS_CP_DIR_TO_NON_DIR', d);
      if (!at) { fs.mkdirSync(d); modes.push([d, l.mode & 0o7777]); out.folders++; }
      for (const n of fs.readdirSync(s)) stack.push([path.join(s, n), path.join(d, n)]);
      continue;
    }
    if (!l.isFile() && !l.isSymbolicLink()) { out.leftOut++; continue; }   // a pipe, a socket, a device: left out, counted
    if (at) {
      if (at.isDirectory()) throw coded(`${d} stands as a folder where the copy has a file`, 'ERR_FS_CP_NON_DIR_TO_DIR', d);
      if (exist === 'keep') { out.kept++; continue; }
      if (exist === 'refuse') throw coded(`${d} already stands`, 'ERR_FS_CP_EEXIST', d);
      fs.unlinkSync(d);   // 'replace': the standing name itself, never what a link there names
    }
    if (l.isSymbolicLink()) {
      const t = fs.readlinkSync(s);
      fs.symlinkSync(links === 'written' || path.isAbsolute(t) ? t : path.resolve(path.dirname(s), t), d);
      out.links++;
    } else { fs.copyFileSync(s, d, fs.constants.COPYFILE_EXCL); out.files++; }
  }
  for (const [d, m] of modes.reverse()) fs.chmodSync(d, m);   // deepest first: a read-only folder still takes its items
  return out;
}

module.exports = { copyTree };
