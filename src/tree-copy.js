'use strict';
// THE DEVICE AGENT's (it bundles it; the hub's plugin installer copies through its own file pool since r15331 (3)) — 主开发 r12904 / r12905, the hotfix on 2.369.444:
// A FOLDER IS COPIED BY ONE SYNCHRONOUS WALK OF OURS, NEVER BY NODE's SYNCHRONOUS RECURSIVE COPY. On Node 24 that copy ENDS THE
// PROCESS (std::terminate, exit 134, no error reaches JavaScript) on a folder holding a link whose target cannot be read for a reason
// other than «not there» — a link that names itself, a link under a folder with no search right — and such links are ordinary in a
// person's folders; the device agent and the hub would end with it. Here each item is read by ONE lstat and decided by its kind:
//   - a folder is made PRIVATE (0700: never wider than its source while it fills — 主开发 r13014 A3), its source's mode given after its
//     items (one that stands is entered, as Node's copy merged into it, and keeps its own mode);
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
// that folds case), read as big integers; where a disk gives no file number (0) the path's text alone decides, as before. 主开发 r13014
// A4 (the train): THEN THE REAL PATH — the deepest standing ancestor of the target resolved (every link on its way followed) and compared
// with the source's own real path, so a target reached through a link into a SUBFOLDER of the source is refused too (the number compare
// meets only that subfolder). NOT MEASURED: a Windows machine; a disk that folds case (the real path keeps the case it was given).
// r12910 T2: the TOP item a pipe, a socket or a device is refused by its code (a copy that copies nothing never answers ok); «left out
// and counted» is for an item inside a folder only.
// 主开发 r13014 B2: the target's PARENT folders are made where they do not stand (the default mode), as Node's recursive copy made them
// (measured: the release landed such a copy; the paired machine's put-back of a kept file whose folder was removed meets it).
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
  if (top.isDirectory()) {
    let deepest = null;   // r13014 A4 (the train): the deepest ancestor of the target that stands
    for (let p = b; ; p = path.dirname(p)) {
      let st = null; try { st = fs.statSync(p, { bigint: true }); } catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR')) throw e; }
      if (st && deepest === null) deepest = p;
      if (st && top.ino !== 0n && st.dev === top.dev && st.ino === top.ino) throw self();
      if (path.dirname(p) === p) break;
    }
    if (deepest !== null) { const ra = fs.realpathSync(a), rb = path.join(fs.realpathSync(deepest), path.relative(deepest, b)); if (rb === ra || rb.startsWith(ra + path.sep)) throw self(); }   // r13014 A4: the real path, then the same compare
  }
  fs.mkdirSync(path.dirname(b), { recursive: true });   // r13014 B2: the target's parent folders, as Node's own call made them — after the identity refusal, before anything else
  const out = { folders: 0, files: 0, links: 0, kept: 0, leftOut: 0 }, modes = [];
  const standing = (d) => { try { return fs.lstatSync(d); } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; } };
  for (const stack = [[a, b]]; stack.length;) {
    const [s, d] = stack.pop(), l = fs.lstatSync(s), at = standing(d);
    if (l.isDirectory()) {
      if (at && !at.isDirectory()) throw coded(`${d} stands as ${at.isSymbolicLink() ? 'a link' : 'a file'} where the copy has a folder`, 'ERR_FS_CP_DIR_TO_NON_DIR', d);   // r13014 A4: a link said as a link
      if (!at) { fs.mkdirSync(d, { mode: 0o700 }); modes.push([d, l.mode & 0o7777]); out.folders++; }   // r13014 A3: made private, its mode after its items
      for (const n of fs.readdirSync(s)) stack.push([path.join(s, n), path.join(d, n)]);
      continue;
    }
    if (!l.isFile() && !l.isSymbolicLink()) {   // a pipe, a socket, a device: left out, counted
      out.leftOut++;
      // 主开发 r13909 (1), round 310: the FIRST item left out, as the walk met it — its path under the source and its kind — so a caller that
      // refuses for it (the device agent's move across drives) names WHICH item, never a count alone
      if (!out.leftAt) out.leftAt = { rel: path.relative(a, s), kind: l.isFIFO() ? 'a pipe' : l.isSocket() ? 'a socket' : 'a device' };
      continue;
    }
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
