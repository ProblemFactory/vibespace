'use strict';
/**
 * account-material.js — the DEVICE-TIER credential-MATERIAL operations
 * (design §Account management split: "credential material and login lifecycle
 * belong to the device tier … the server machine's credential directories
 * (data/subs/) are properly understood as DEVICE #0's account store").
 *
 * This module is the formalization: the mechanical acts that touch credential
 * material live HERE, shared by the server (device #0, in-process) and the
 * daemon bundle (the sealed-orders emergency reflex re-points the pool
 * symlink with the SAME implementation). The orchestrator keeps decisions and
 * descriptors; material mechanics are one implementation per machine.
 *
 * repointPoolSymlink: the pool hot-swap primitive (2.251.0 semantics kept
 * byte-for-byte — symlink-to-temp + rename + utimes on the target's creds so
 * the CLI's mtime-gated credential cache invalidates; refuses to clobber a
 * REAL directory, which would be someone's credentials).
 *
 * writePrivateFile: THE 0600 atomic write of credential material into an
 * account dir (tmp opened `wx` 0600 + fchmod + mode check + fsync + rename —
 * the CLI's own tmp+rename shape, so a reader never sees half a file). The
 * merge fold, the bundle import and the long-lived-token materialization
 * (writeCredentialFile, lane pool-oat-materialize) all write through it; the
 * one-writer census in scripts/test-oat-mint.mjs §8 names it.
 * archiveCredentialFile / removeCredentialFile: the two other acts on a
 * member's .credentials.json — rename aside (`.credentials.json.dead-<ms>`,
 * never deleted) and take OURS back. WHICH file may go is the caller's
 * verdict; the remover still asks it again (`isOurs`) on the bytes it is about
 * to remove, and keeps the CLI's other keys (`rest`) when there are any.
 * credsMergeVerdict: PURE — what a merge (accounts.mergeSubscription) writes over
 * the survivor's .credentials.json and what it archives first (lane
 * creds-merge-keep-rest, B-5fc0); the merge acts on it with writePrivateFile.
 *
 * pool-oat-materialize verify r1: the oat's acts run off the event loop's back
 * (fs.promises — the never-block-the-loop law, F13) and each is GUARDED: the
 * file must still be the one the verdict read (inode + mtime + size — F7; and its BYTES since r2697: a sum of the read, memory only), a
 * member dir that is a symlink is refused (F8), a body that is not an object is
 * refused (F4). readCredentialFile is their one read (a failed read names its
 * errno — never "unreadable", F2).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const fsp = fs.promises;

/** Atomically re-point `linkPath` at `targetDir`. `credsPath` gets a utimes
 *  bump — LOAD-BEARING (measured on claude 2.1.281, lane-hot-switch
 *  2026-09-30, scripts/fixtures/claude-cred-read-2.1.281.json): a running CLI
 *  re-reads its credential file only when the mtime it statx()es through the
 *  link DIFFERS from the last one it saw, so a re-point onto a file with an
 *  equal mtime is never followed. Every re-point of a session or pool link
 *  passes the target's creds path. Throws rather than replace a non-symlink. */
function repointPoolSymlink(linkPath, targetDir, credsPath = null) {
  try {
    const st = fs.lstatSync(linkPath);
    if (!st.isSymbolicLink()) throw new Error('pool path is a real directory, refusing to replace: ' + linkPath);
  } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const tmp = linkPath + '.swap-' + crypto.randomBytes(4).toString('hex');
  fs.symlinkSync(targetDir, tmp);
  fs.renameSync(tmp, linkPath);
  // L2 (主开发 r8287 / r8297, lane bl-accounts): THE BUMP's OUTCOME IS RETURNED, never swallowed — a bump that failed leaves the running
  // program on the sign-in it held while the link names another (accounts keeps it: linkUnconfirmed)
  if (credsPath) { try { const now = Date.now() / 1000; fs.utimesSync(credsPath, now, now); } catch { return { bumped: false }; } return { bumped: true }; }
  return { bumped: null };
}

/** THE SAME FOUR STEPS IN THE SAME ORDER, OFF THE LOOP (row B-f8f8, 主开发 r18220): a move of the hub's own, at a turn's end or a limit, on a disk that takes its
 *  time. The folder of the link is made with it (`folder`). `still` is asked before the folder and before the rename: not any more, and nothing is written (→ null).
 *  → { from: what the link said on the disk just before (its target; null: it was not there), at: the instant of the rename, bumped } */
async function repointPoolSymlinkAside(linkPath, targetDir, credsPath = null, { folder = false, still = () => true } = {}) {
  let from = null;
  try { from = await fsp.readlink(linkPath); } catch (e) { if (e.code === 'EINVAL') throw new Error('pool path is a real directory, refusing to replace: ' + linkPath); if (e.code !== 'ENOENT') throw e; }
  if (!still()) return null;
  if (folder) await fsp.mkdir(path.dirname(linkPath), { recursive: true });
  const tmp = linkPath + '.swap-' + crypto.randomBytes(4).toString('hex'), away = () => fsp.unlink(tmp).catch(() => { });
  await fsp.symlink(targetDir, tmp);
  if (!still()) { await away(); return null; }
  try { await fsp.rename(tmp, linkPath); } catch (e) { await away(); throw e; }
  const at = Date.now();
  if (!credsPath) return { from, at, bumped: null };
  try { const now = Date.now() / 1000; await fsp.utimes(credsPath, now, now); } catch { return { from, at, bumped: false }; }
  return { from, at, bumped: true };
}

/** Write `bytes` to `dest` atomically, 0600, never through a half-written file.
 *  The tmp is opened O_EXCL (`wx`) so a planted file/symlink at its name is an
 *  error, not a target; the mode is re-asserted on the fd and checked (a umask
 *  or ACL that widens it throws before the rename). `expectBytes` (when given) =
 *  the bytes the caller's verdict READ at `dest` (null: no file there) — the
 *  swap is the content guard's sync form (swapSync): a change refuses 'changed'. */
function writePrivateFile(dest, bytes, { expectBytes, asideAs } = {}) {
  const tmp = dest + `.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  let fd;
  try {
    fd = fs.openSync(tmp, 'wx', 0o600);
    fs.writeFileSync(fd, bytes);
    fs.fchmodSync(fd, 0o600);
    if ((fs.fstatSync(fd).mode & 0o777) !== 0o600) throw new Error('private mode not applied');
    fs.fsyncSync(fd);
    fs.closeSync(fd); fd = undefined;
    if (expectBytes === undefined) fs.renameSync(tmp, dest);
    else return swapSync(tmp, dest, expectBytes, asideAs);   // the aside's fate (finally still unlinks the tmp)
  } finally {
    if (fd !== undefined) { try { fs.closeSync(fd); } catch { } }
    try { fs.unlinkSync(tmp); } catch { }
  }
}
/** r2822 — THE CONTENT GUARD's SYNC FORM, for the duplicate-account merge (it runs on the loop: its caller sweeps the survivor's
 *  file right after it). The same steps and the same compare as the oat acts' swap: the name moved aside FIRST, the MOVED file's
 *  sum compared with the sum of the bytes the merge's verdict read (`was`; null = no file was there), put back on a change; the
 *  tmp linked into the EMPTY name (no hard links: an exclusive copy). A change refuses 'changed', a symlink 'symlink'.
 *  r2928: THE ASIDE IS THE SURVIVOR's ARCHIVE — nothing is archived before the verdict. Once ours is in, or when the read file
 *  cannot go back (a third write took the name: `taken`; an I/O error: 'kept', said true), the aside becomes what `asideAs` says
 *  (settleAsideSync: OUR long-lived token never rests in an archive). A file GONE at the move aside ('went'): ours goes into the
 *  empty name by link(2), which still refuses a sign-in that landed there. */
function swapSync(tmp, dest, was, asideAs) {
  let aside = null;
  if (was != null) {
    aside = `${dest}.dead-${Date.now()}-a${crypto.randomBytes(4).toString('hex')}`;
    try { fs.renameSync(dest, aside); } catch (e) { if (e.code !== 'ENOENT') throw e; aside = null; }   // went: the empty name below
    if (aside) {
      const sl = fs.lstatSync(aside).isSymbolicLink();
      let now = null; if (!sl) { try { now = fs.readFileSync(aside); } catch { } }
      if (sl || !now || sumOf(now) !== sumOf(was)) throw refused(putBackSync(aside, dest), sl);
    }
  }
  // the put-back's three replies on the link-in road too (r2928 (2)): the read file goes back, rests settled, or is said kept
  const back = (e) => { if (!aside) return e; const pb = putBackSync(aside, dest); if (pb !== 'back') e.asideSettled = settleAsideSync(aside, asideAs, was); if (pb === 'kept') e.restsArchived = true; if (pb === 'taken') e.taken = true; return e; };
  let taken = false;
  try { fs.linkSync(tmp, dest); } catch (e) {
    if (e.code === 'EEXIST') taken = true;
    else if (!LINKLESS.includes(e.code)) throw back(e);
    else { try { taken = !copyIntoSync(tmp, dest); } catch (e2) { throw back(e2); } }
  }
  if (taken) throw back(Object.assign(changed(), { taken: true }));   // a sign-in that took the empty name stays
  return aside ? settleAsideSync(aside, asideAs, was) : null;   // the survivor's earlier file: what became of it (the merge says 'ours')
}
/** r2928 — THE LAW: an aside whose bytes are OUR OWN long-lived token is never kept as an archive. `as` is the caller's verdict on
 *  the file it read (which the aside is, proved by the compare, so its bytes are `was`): null = ours with nothing else — removed (the hub writes ours again
 *  at its next sync); bytes = what the archive keeps (a person's or the vendor's sign-in whole, or ours' CLI keys alone); undefined
 *  = kept as it is. The archive is 0600. */
function settleAsideSync(aside, as, was) {
  // → what became of it (r3042: the caller says exactly that): 'removed' | 'rest' (cut to the CLI's keys) | 'kept' (whole) | 'ours'
  // (it could not be removed or cut: OUR token still rests in it — the caller says so by the member's name, never silent)
  if (as === null) { try { fs.unlinkSync(aside); return 'removed'; } catch { return 'ours'; } }
  if (as !== undefined && !Buffer.from(as).equals(Buffer.from(was))) { try { writePrivateFile(aside, as); return 'rest'; } catch { return 'ours'; } }
  try { fs.chmodSync(aside, 0o600); } catch { }
  return 'kept';
}
/** putBack's sync form → 'back' | 'taken' | 'kept' (as putBack) */
function putBackSync(aside, p) {
  let back = false, taken = false;
  try { fs.linkSync(aside, p); back = true; } catch (e) {
    if (e && e.code === 'EEXIST') taken = true;
    else if (LINKLESS.includes(e && e.code)) { try { back = copyIntoSync(aside, p); taken = !back; } catch { } }
  }
  if (!back) { try { fs.chmodSync(aside, 0o600); } catch { } return taken ? 'taken' : 'kept'; }
  try { fs.unlinkSync(aside); } catch { }
  return 'back';
}
/** copyInto's sync form (its residue the same): an exclusive copy into the EMPTY name, then 0600 and synced through a read-only
 *  open → true | false (a file is there) */
function copyIntoSync(src, dest) {
  try { fs.copyFileSync(src, dest, fs.constants.COPYFILE_EXCL); } catch (e) { if (e && e.code === 'EEXIST') return false; throw e; }
  const fd = fs.openSync(dest, 'r');
  try { fs.fchmodSync(fd, 0o600); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  return true;
}

/** writePrivateFile's twin OFF the loop (fs.promises): the same tmp `wx` 0600 +
 *  fchmod + mode check + fsync + rename. `expect` (when given) = the dest's
 *  {ino, mtimeMs, size} as the caller read it, or null for "absent": a dest that
 *  moved since is a refusal (code 'changed'), never overwritten — for "absent"
 *  the tmp is LINKED into place (link(2) never replaces: EEXIST = a file landed).
 *  F2 (pool-oat verify r2): a REPLACE is rename-aside — the judged file moves
 *  aside FIRST and is checked after it moved (moveAside), the tmp is linked into
 *  the empty name, the aside goes; a stat check before a rename could not stop a
 *  login landing after the check (lost: 14–50 µs, measured). */
async function writePrivateFileAsync(dest, bytes, { expect, asideAs } = {}) {
  const tmp = dest + `.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  let fh;
  try {
    fh = await fsp.open(tmp, 'wx', 0o600);
    await fh.writeFile(bytes);
    await fh.chmod(0o600);
    if (((await fh.stat()).mode & 0o777) !== 0o600) throw new Error('private mode not applied');
    await fh.sync();
    await fh.close(); fh = undefined;
    if (expect === null) await linkInto(tmp, dest);
    else if (expect !== undefined) {
      const aside = await moveAside(dest, expect);
      try { await linkInto(tmp, dest); } catch (e) {   // a login that took the empty name stays; ours goes back or rests archived
        // r2928: the put-back's three replies — the aside is the file the verdict read (moveAside proved it): when it cannot go back
        // it becomes what `asideAs` says (OUR long-lived token never rests in an archive), and 'kept' is said true
        const pb = await putBack(aside, dest);
        if (pb !== 'back') e.asideSettled = await settleAside(aside, asideAs);
        if (pb === 'kept') e.restsArchived = true;
        throw e;
      }
      try { await fsp.unlink(aside); } catch { }
    } else await fsp.rename(tmp, dest);
  } finally {
    if (fh !== undefined) { try { await fh.close(); } catch { } }
    try { await fsp.unlink(tmp); } catch { }
  }
}

/** settleAsideSync's twin off the loop (the strip and the re-mint roads): null = removed; bytes = what the archive keeps;
 *  undefined = kept as it is (a person's or the vendor's sign-in is always kept) */
async function settleAside(aside, as) {   // → as settleAsideSync's answer
  if (as === undefined) return 'kept';
  if (as === null) { try { await fsp.unlink(aside); return 'removed'; } catch { return 'ours'; } }
  try { await writePrivateFileAsync(aside, as); return 'rest'; } catch { return 'ours'; }
}

// r2697 THE CONTENT A GUARD COMPARES: the sha256 of the bytes READ, kept in MEMORY ONLY beside the stat object it was read with (a
// WeakMap — never written, logged, answered, broadcast or put in an error text; never the bytes themselves). A rewrite of the same size
// inside one tick of the file's time (1 ms measured on a local disk) keeps inode, time and size equal: only the bytes tell.
const READ_SUMS = new WeakMap();
const sumOf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const statOf = (st, buf = null) => { const s = { ino: st.ino, mtimeMs: st.mtimeMs, size: st.size }; if (buf != null) READ_SUMS.set(s, sumOf(buf)); return s; };
/** the bytes now at `p` are the bytes `expect` was read with — read on the file the act decides on. An `expect` that carries no sum (a
 *  copied or rebuilt stat) is not trusted: a change (its fresh read's small: never a silent fallback to the stat alone) */
async function sameBytes(p, expect) {
  const want = expect ? READ_SUMS.get(expect) : null;
  if (!want) return false;
  let b; try { b = await fsp.readFile(p); } catch { return false; }
  return sumOf(b) === want;
}
const changed = () => Object.assign(new Error('the credential file changed since it was read'), { code: 'changed' });
const symlinked = () => Object.assign(new Error('the credential file is a symlink'), { code: 'symlink' });
/** a refusal after a put-back: 'kept' (it could not go back — the fresher file rests at its archive name, its own name EMPTY) is said
 *  true by the caller (r2824 (1): restsArchived), never «what is there stands» */
const refused = (pb, sl = false) => { const e = sl ? symlinked() : changed(); if (pb === 'kept') e.restsArchived = true; return e; };
/** `tmp` into the EMPTY name `dest`: link(2) never replaces (EEXIST = a file landed ⇒ 'changed'); a filesystem
 *  without hard links falls back to an exclusive copy (r2697: never a replace either). */
async function linkInto(tmp, dest) {
  let taken = false;
  try { await fsp.link(tmp, dest); } catch (e) {
    if (e.code === 'EEXIST') taken = true;
    else if (!LINKLESS.includes(e.code)) throw e;
    // a filesystem without hard links: an EXCLUSIVE copy into the empty name (r2697, its fresh read's must: the check-then-rename could
    // replace a sign-in that landed between them); a file there ⇒ 'changed'
    else taken = !(await copyInto(tmp, dest));
  }
  if (taken) { let sl = false; try { sl = (await fsp.lstat(dest)).isSymbolicLink(); } catch { } throw sl ? symlinked() : changed(); } // a dangling symlink there says so too
}
/** F2 (pool-oat verify r2) — THE ONE ATOMIC STEP of a replace or a remove: a rename moves exactly ONE inode, so
 *  `p` goes aside FIRST and what moved is checked AFTER (inode + mtime + size AND its bytes vs `expect`, r2697): a login that landed
 *  before the rename is what moved (it goes back, the act is refused 'changed'); one landing after it lands in an
 *  empty name and stays. The aside carries an archive name, so a file that cannot go back is ARCHIVED, never lost.
 *  → the aside's path. */
async function moveAside(p, expect) {
  const aside = `${p}.dead-${Date.now()}-a${crypto.randomBytes(4).toString('hex')}`;
  try { await fsp.rename(p, aside); } catch (e) { throw e.code === 'ENOENT' ? changed() : e; }
  const st = await fsp.lstat(aside);
  if (!expect || st.isSymbolicLink() || st.ino !== expect.ino || st.mtimeMs !== expect.mtimeMs || st.size !== expect.size) throw refused(await putBack(aside, p), st.isSymbolicLink());
  // r2697: …and its BYTES: the inode MOVED is out of the name, so the compare decides on the file the act acts on. A refresh after the
  // rename lands at the name (link(2) of ours then refuses EEXIST, or the CLI's own rename replaces ours: the fresher file stands)
  if (!(await sameBytes(aside, expect))) throw refused(await putBack(aside, p));
  return aside;
}
/** The aside back into its EMPTY name (link(2) never replaces); a name a third write took meanwhile leaves it where
 *  it is — an archive (0600). → 'back' | 'taken' (a third write holds the name) | 'kept' (it could not go back: an
 *  I/O error, a full disk — it rests archived and its own name is EMPTY; the caller says so, r2824 (1)) */
async function putBack(aside, p) {
  let back = false, taken = false;
  try { await fsp.link(aside, p); back = true; } catch (e) {
    // r2697 (its fresh read's must): a filesystem WITHOUT hard links — the aside goes back by an EXCLUSIVE copy into the empty name (never
    // a replace: EEXIST = a third write took it, the aside stays archived), so the fresher file stands at its name, not at a .dead name
    if (e && e.code === 'EEXIST') taken = true;
    else if (LINKLESS.includes(e && e.code)) { try { back = await copyInto(aside, p); taken = !back; } catch { } }
  }
  if (!back) { try { await fsp.chmod(aside, 0o600); } catch { } return taken ? 'taken' : 'kept'; }   // never throws: the caller says it
  try { await fsp.unlink(aside); } catch { }
  return 'back';
}
const LINKLESS = ['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS', 'EXDEV'];
/** `src`'s bytes into the EMPTY name `dest` — the no-hard-link twin of link(2): an EXCLUSIVE copy (COPYFILE_EXCL never replaces),
 *  then 0600 and synced before the caller removes the source. THE RESIDUE, as it is (r2824 (3)): the copy creates the sign-in's own
 *  name BEFORE its bytes are synced, so a power loss on a file system without hard links can leave a short file there — the source
 *  stays whole at its archive or temp name (no atomic no-replace exists without link(2)). After such a loss the member is then refused by name (its sign-in file cannot be read) and nothing heals it by itself from the whole file beside it (r2928 (6)). The second open is read-only: it is for the
 *  mode and the sync alone (a vendor file with no owner write bit still takes them, r2824 (2)). → true | false (a file is there) */
async function copyInto(src, dest) {
  try { await fsp.copyFile(src, dest, fs.constants.COPYFILE_EXCL); } catch (e) { if (e && e.code === 'EEXIST') return false; throw e; }
  const fh = await fsp.open(dest, 'r');
  try { await fh.chmod(0o600); await fh.sync(); } finally { await fh.close(); }
  return true;
}
/** F7: `p` is still exactly what was read (`expect` = statOf, or null = it was absent) — the cheap stat check; the BYTES are compared by
 *  sameBytes at each act, on the file the act decides on (r2697) */
async function stillSame(p, expect) {
  let st = null;
  try { st = await fsp.lstat(p); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (st && st.isSymbolicLink()) throw symlinked(); // the row says it (verify r2 low), never written through
  if (!expect) { if (st) throw changed(); return; }
  if (!st || st.ino !== expect.ino || st.mtimeMs !== expect.mtimeMs || st.size !== expect.size) throw changed();
}

/** THE ONE READ of a member's credential file for the oat's acts:
 *  { dirState: 'dir'|'absent'|'symlink'|'read-failed', fileState: 'present'|'absent'|'unreadable'|'read-failed',
 *    file, stat, code }. 'unreadable' = read, but not a JSON object; 'read-failed' = the READ failed (code = errno). */
async function readCredentialFile(dir) {
  const out = (dirState, fileState, extra = {}) => ({ dirState, fileState, file: null, stat: null, ...extra });
  try { if ((await fsp.lstat(dir)).isSymbolicLink()) return out('symlink', 'absent'); } catch (e) { return e.code === 'ENOENT' ? out('absent', 'absent') : out('read-failed', 'read-failed', { code: String(e.code || 'error') }); }
  let fh;
  try { fh = await fsp.open(path.join(dir, '.credentials.json'), 'r'); } catch (e) { return e.code === 'ENOENT' ? out('dir', 'absent') : out('dir', 'read-failed', { code: String(e.code || 'error') }); }
  try {
    const buf = await fh.readFile();
    const st0 = await fh.stat();   // AFTER the read (its fresh read's small): a write between pairs a newer time with the bytes read — a refusal, never a pass
    const stat = statOf(st0, buf);   // r2697: the read's content sum kept beside it, in memory only
    const txt = buf.toString('utf8');
    let file = null;
    try { file = JSON.parse(txt); } catch { file = null; }
    if (!file || typeof file !== 'object' || Array.isArray(file)) return out('dir', 'unreadable', { stat });
    return { dirState: 'dir', fileState: 'present', file, stat };
  } catch (e) { return out('dir', 'read-failed', { code: String(e.code || 'error') }); } finally { try { await fh.close(); } catch { } }
}

/** THE ONE WRITER of a long-lived token into a member's credential file
 *  (accounts' oat sync is its only caller): the dir 0700 and never a symlink
 *  (F8), the file 0600, atomic, guarded by `expect` (F7). `body` is an object
 *  — login-expiry's oatFileMerge — anything else is refused by name (F4). */
async function writeCredentialFile(dir, body, { expect, asideAs } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('a credential file must be a JSON object'), { code: 'not-an-object' });
  try { if ((await fsp.lstat(dir)).isSymbolicLink()) throw Object.assign(new Error('the account folder is a symlink'), { code: 'dir-symlink' }); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
  await fsp.chmod(dir, 0o700);
  await writePrivateFileAsync(path.join(dir, '.credentials.json'), JSON.stringify(body), { expect, asideAs });
}

/** Rename a member's .credentials.json aside — `.credentials.json.dead-<ms>`
 *  (a `-n` suffix if that name is taken, a dangling symlink included), 0600 — and
 *  return the name. A login we replace is ARCHIVED, never deleted (q-035
 *  invariant 4); the file must still be the one that was judged (`expect`, F7). */
async function archiveCredentialFile(dir, at = Date.now(), { expect } = {}) {
  const src = path.join(dir, '.credentials.json');
  if (expect !== undefined) await stillSame(src, expect);
  const stem = `.credentials.json.dead-${Math.round(Number(at) || Date.now())}`;
  const taken = async (n) => { try { await fsp.lstat(path.join(dir, n)); return true; } catch { return false; } };
  let name = stem;
  for (let n = 1; await taken(name); n++) name = `${stem}-${n}`;
  const dst = path.join(dir, name);
  await fsp.rename(src, dst);
  // …and what moved must BE what was judged: a login that landed between the stat and the rename goes
  // straight back (link(2): only into an empty name — a third write leaves it archived, never lost)
  if (expect) {
    const st = await fsp.lstat(dst);
    if (st.ino !== expect.ino || st.mtimeMs !== expect.mtimeMs || st.size !== expect.size || !(await sameBytes(dst, expect))) {   // r2697: and its bytes
      throw refused(await putBack(dst, src));   // link back, or (no hard links) an exclusive copy back: the fresher file at its name
    }
  }
  try { await fsp.chmod(dst, 0o600); } catch { }
  return name;
}

/** Take OUR file back: the bytes on disk are asked `isOurs` again first (no
 *  question, no removal — 'no-ownership'; not ours — 'not-ours'). The CLI's
 *  other keys (`rest(file)`, when any) stay in the file; with none it is
 *  unlinked. → true (unlinked) | 'stripped' | false (nothing there). */
async function removeCredentialFile(dir, { isOurs, rest = null, expect } = {}) {
  if (typeof isOurs !== 'function') throw Object.assign(new Error('removing a credential file needs the "ours?" question'), { code: 'no-ownership' });
  const p = path.join(dir, '.credentials.json');
  const seen = await readCredentialFile(dir);
  if (seen.fileState === 'absent') return false;
  if (seen.fileState !== 'present' || !isOurs(seen.file)) throw Object.assign(new Error('not ours: the credential file stays'), { code: 'not-ours' });
  if (expect !== undefined && (!expect || expect.ino !== seen.stat.ino || expect.mtimeMs !== seen.stat.mtimeMs || expect.size !== seen.stat.size)) throw changed();
  if (expect && (!READ_SUMS.get(expect) || READ_SUMS.get(expect) !== READ_SUMS.get(seen.stat))) throw changed();   // r2697: the bytes read then and now (no sum: no trust)
  const keep = rest ? rest(seen.file) : null;
  if (keep && typeof keep === 'object' && Object.keys(keep).length) { await writePrivateFileAsync(p, JSON.stringify(keep), { expect: seen.stat, asideAs: JSON.stringify(keep) }); return 'stripped'; }   // r2928: an aside that cannot go back keeps the CLI's keys alone, never our token
  await fsp.unlink(await moveAside(p, seen.stat)); // F2: rename aside → check → unlink (never the name itself)
  return true;
}

/** A merge folds a member dir away (accounts.mergeSubscription): its archived dead
 *  logins MOVE into the survivor's dir first (verify r1 F12 — never destroyed with
 *  the folded dir); a name the survivor already holds gets an `-m<n>` suffix.
 *  Returns the names moved. Sync: a merge is one person's act, not a sweep. */
function moveCredentialArchives(fromDir, intoDir) {
  let names = [];
  try { names = fs.readdirSync(fromDir).filter((f) => /^\.credentials\.json\.dead-/.test(f)); } catch { return []; }
  const moved = [];
  for (const f of names) {
    let name = f;
    for (let n = 1; (() => { try { fs.lstatSync(path.join(intoDir, name)); return true; } catch { return false; } })(); n++) name = `${f}-m${n}`;
    try { fs.renameSync(path.join(fromDir, f), path.join(intoDir, name)); moved.push(name); } catch { }
  }
  moved.left = names.length - moved.length;   // r2928 (3): an archive that could not move — its folder is not removed
  return moved;
}

/** THE MERGE'S FILE VERDICT (lane creds-merge-keep-rest, B-5fc0) — PURE, no I/O: a merge folds the
 *  merged-away row's .credentials.json into the survivor's. The CLI's store is a bag of top-level keys
 *  (claudeAiOauth, mcpOAuth, designOauth …): a survivor's file is never replaced whole — its other keys
 *  stay under the folded login, and the old file is archived before the write (never lost).
 *   intoFile    the survivor's file as read (its bytes / text), null when it has none
 *   intoOurs    it is OUR long-lived-token file for the survivor (login-expiry oatFileOurs)
 *   fromFile    the merged-away row's file as read, null when it has none
 *   fromOurs    it is OUR long-lived-token file for the merged-away row
 *   preferFrom  the folded login wins over a real login on the survivor (a re-login's merge)
 *   intoLogged  the survivor holds a real login (an access token that is not our token file)
 *   rest        the "CLI's other keys" question (login-expiry credsRestOf) — asked, not imported: this
 *               module stays free of login-expiry (the daemon bundles it)
 *  → { fold, write, archive, aside, keep, why }:
 *   fold     the merge brings the merged-away row's files over (its .claude.json rides on this)
 *   write    the object written as the survivor's .credentials.json, or null (the survivor's file stays)
 *   archive  the survivor's old file goes aside FIRST; `aside` = exactly what the archive holds — the old
 *            file as it was read, or for OUR file only its other keys (our token never rests in an archive)
 *   keep     the names of the survivor's keys kept in `write`
 *  The rules: (a) OUR file on the merged-away side is never copied — only its other keys travel; (b) a
 *  write over an EXISTING survivor file — ours or not — keeps the survivor's other keys under the folded
 *  login and archives the old file first; (c) a real login on the survivor wins unless `preferFrom`;
 *  (d) a survivor file that does not parse is archived as it is, and the fold goes on. */
function credsMergeVerdict({ intoFile = null, intoOurs = false, fromFile = null, fromOurs = false, preferFrom = false, intoLogged = false, rest } = {}) {
  if (typeof rest !== 'function') throw Object.assign(new Error('a merge verdict needs the "other keys" question'), { code: 'no-rest' });
  const none = (fold, why) => ({ fold, write: null, archive: false, aside: null, keep: [], why });
  const objOf = (b) => { let v = null; try { v = JSON.parse(String(b)); } catch { } return v && typeof v === 'object' && !Array.isArray(v) ? v : null; };
  if (fromFile == null) return none(false, 'no-fold-file');
  if (intoLogged && !preferFrom) return none(false, 'survivor-login');                      // (c)
  const fromObj = objOf(fromFile);
  if (!fromObj) return none(true, 'fold-unparsed');       // bytes that are no credentials object never replace a file
  const folded = fromOurs ? rest(fromObj) : fromObj;      // (a)
  if (!Object.keys(folded).length) return none(true, fromOurs ? 'fold-ours-bare' : 'fold-empty'); // ours: re-derived on the survivor from the moved token
  const keeps = intoFile != null;                         // (b) (d): an existing survivor file, ours or not (was: ours only — B-5fc0)
  if (!keeps) return { fold: true, write: folded, archive: false, aside: null, keep: [], why: 'survivor-absent' };
  const intoObj = objOf(intoFile);
  if (!intoObj) return { fold: true, write: folded, archive: true, aside: intoFile, keep: [], why: 'survivor-unparsed' }; // (d)
  const kept = rest(intoObj), keep = Object.keys(kept);
  const aside = intoOurs ? (keep.length ? JSON.stringify(kept) : null) : intoFile;
  return { fold: true, write: { ...kept, ...folded }, archive: aside != null, aside, keep, why: intoOurs ? 'survivor-ours' : 'survivor-file' };
}

module.exports = { repointPoolSymlink, repointPoolSymlinkAside, writePrivateFile, writePrivateFileAsync, readCredentialFile, writeCredentialFile, archiveCredentialFile, removeCredentialFile, moveCredentialArchives, credsMergeVerdict };
