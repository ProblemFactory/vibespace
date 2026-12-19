'use strict';
/**
 * 主开发 r9426 (row B-ae3c): THE SHORT SOCKET FOLDER's ONE CHECK. The browser driver refuses a socket path over 103 bytes
 * (src/browser-profiles.js SOCKET_PATH_MAX); where a root would cross it, the socket lives in a SHORT per-user folder,
 * `<base>/vs-ab-<uid>` (production's base is the literal `/tmp`). A fixed name in a shared tmp root is VERIFIED, never
 * trusted: a real directory (never a symlink somebody planted), owned by THIS uid, 0700 — checked with lstat BEFORE any mkdir
 * or chmod, because a recursive mkdir tolerates a symlink to a directory and a chmod would follow it onto somebody else's.
 * Made when absent (`recursive`: a base a suite hands in is made on demand). Nothing here removes a folder or signals by its
 * path. Its readers, one rule for all four: src/server/browser-env.js (a conversation's own browser),
 * src/server/browser-attach-launch.js (the attach road's per-config root), src/server/browser-keeper.js (the keeper's named
 * sessions and leases), src/browser-serve.js (a paired machine's). → `{ok: true}` | `{ok: false, why}`
 *
 * `decideSocketRoot` (主开发 r9530 (3)): THE ONE DECISION of a driver socket root, the keeper's and a paired machine's — none on
 * Windows; else socketDirDecision by the names a caller runs, from ITS OWN home / XDG_RUNTIME_DIR, and only where that root would
 * pass the bound the short folder, checked here. The platform is a parameter, so every arm is a pure leg. `lookSocketRoot`
 * (主开发 r9635): the decision's folder looked at again at each start, off the main loop (`ownedSocketDirAsync`).
 */
const fs = require('fs');

const DIR_MODE = 0o700;
function ownedSocketDir(dir, { recursive = true, uid = (typeof process.getuid === 'function' ? process.getuid() : null) } = {}) {
  let st = null;
  try { st = fs.lstatSync(dir); } catch (e) { if (e.code !== 'ENOENT') return { ok: false, kind: 'unwritable', why: `cannot stat it: ${e.message}` }; }
  if (!st) {
    try { fs.mkdirSync(dir, { recursive: !!recursive, mode: DIR_MODE }); } catch (e) { if (e.code !== 'EEXIST') return { ok: false, kind: 'unwritable', why: `mkdir failed: ${e.message}` }; }
    try { st = fs.lstatSync(dir); } catch (e) { return { ok: false, kind: 'unwritable', why: `vanished after mkdir: ${e.message}` }; }
  }
  return judgeDir(dir, st, uid, () => { try { fs.chmodSync(dir, DIR_MODE); return { ok: true }; } catch (e) { return { ok: false, kind: 'unwritable', why: `cannot make it 0700: ${e.message}` }; } });
}
/** 主开发 r9636 (2): what a person can put right (`planted` — a symlink or not a directory; `foreign` — another user's) and what
 *  they cannot by touching that name (`unwritable` — the base not writable, the disk full) are told apart by `kind`. */
function judgeDir(dir, st, uid, chmod) {
  if (st.isSymbolicLink()) return { ok: false, kind: 'planted', why: 'it is a SYMLINK, not a directory — something else planted that name in the shared tmp root' };
  if (!st.isDirectory()) return { ok: false, kind: 'planted', why: 'it exists and is not a directory' };
  if (uid !== null && uid !== undefined && st.uid !== uid) return { ok: false, kind: 'foreign', why: `it is owned by uid ${st.uid}, not this user (${uid}) — a socket must never live in somebody else's directory` };
  if ((st.mode & 0o777) !== DIR_MODE) { const r = chmod(); if (r && r.ok === false) return r; }
  return { ok: true };
}
/** The same check OFF the main loop (主开发 r9635): fs.promises only, so a look at each start never holds the loop. */
async function ownedSocketDirAsync(dir, { recursive = true, uid = (typeof process.getuid === 'function' ? process.getuid() : null) } = {}) {
  let st = null;
  try { st = await fs.promises.lstat(dir); } catch (e) { if (e.code !== 'ENOENT') return { ok: false, kind: 'unwritable', why: `cannot stat it: ${e.message}` }; }
  if (!st) {
    try { await fs.promises.mkdir(dir, { recursive: !!recursive, mode: DIR_MODE }); } catch (e) { if (e.code !== 'EEXIST') return { ok: false, kind: 'unwritable', why: `mkdir failed: ${e.message}` }; }
    try { st = await fs.promises.lstat(dir); } catch (e) { return { ok: false, kind: 'unwritable', why: `vanished after mkdir: ${e.message}` }; }
  }
  const v = judgeDir(dir, st, uid, () => ({ ok: true }));
  if (v.ok && (st.mode & 0o777) !== DIR_MODE) { try { await fs.promises.chmod(dir, DIR_MODE); } catch (e) { return { ok: false, kind: 'unwritable', why: `cannot make it 0700: ${e.message}` }; } }
  return v;
}

/** → `{needed: false}` | socketDirDecision's answer + `use` (the folder, checked) | + `refused` (why it cannot be used: a start
 *  refuses by name, and its owner decides again at the next start — 主开发 r9530 (1)). `warn` hears the refusal's words once. */
function decideSocketRoot({ names = null, env = null, homeDir = null, platform = process.platform, uid = (typeof process.getuid === 'function' ? process.getuid() : null), base = null, warn = null, look = true } = {}) {
  if (String(platform) === 'win32') return { needed: false };
  const B = require('./browser-profiles.js');
  const e = env || {}, xdg = typeof e.XDG_RUNTIME_DIR === 'string' && e.XDG_RUNTIME_DIR ? e.XDG_RUNTIME_DIR : null;
  const d = B.socketDirDecision({ names: names || B.KEEPER_SOCKET_NAMES, home: e.HOME || homeDir, xdgRuntimeDir: xdg, socketDir: null, uid, base: base || B.SOCKET_DIR_BASE });
  if (!d.needed) return d;
  if (!d.fits) return { ...d, refused: `that folder itself would make a socket path of ${d.dirBytes} bytes` };
  // r13949 (round 310 point 1): `look: false` — the decision by NAME only, no fs call (a paired machine's agent decides at install,
  // on its main loop); its folder is judged by lookSocketRoot (off the loop, bounded, one check in flight) before anything uses it
  if (look === false) return { ...d };
  const r = ownedSocketDir(d.dir, { recursive: true, uid });
  if (!r.ok) { const out = { ...d, refused: r.why, refusedKind: r.kind || 'unwritable' }; if (typeof warn === 'function') { try { warn(B.socketRootRefusal(out, r.why)); } catch { /* a journal line only */ } } return out; }
  return { ...d, use: d.dir };
}
/** 主开发 r9635: THE LOOK at each start, off the main loop. The decision stays the one made at creation (its root, its folder);
 *  only the folder is looked at again, under the same checks: a folder that is gone is made again, one that is no longer ours
 *  is refused by name, and a refusal is never kept (the next look tries again). Nothing to look at: the decision as it is. */
/** 主开发 r9757 (1): NO WAIT THAT CANNOT BE WON — a look the temp folder does not answer within LOOK_MS is a refusal by name (kind
 *  'unanswered'), nothing kept: the start that asked is refused at once, and the next start looks again. `check` is the leg's seam. */
const LOOK_MS = 5000;
/** 主开发 r9966 (iii): ONE CHECK IN FLIGHT A FOLDER — a look of a folder whose check is still pending JOINS it (each look keeps its own
 *  bound): a /tmp that stays hung holds one threadpool slot, never one more a start. Keyed by the folder and the check. */
const PENDING = new Map();
async function lookSocketRoot(d, { uid = (typeof process.getuid === 'function' ? process.getuid() : null), warn = null, check = ownedSocketDirAsync, boundMs = LOOK_MS } = {}) {
  if (!d || !d.needed || d.fits === false || !d.dir) return d;
  let timer = null;
  const late = new Promise((res) => { timer = setTimeout(() => res({ ok: false, kind: 'unanswered', why: `the temp folder did not answer within ${Math.round(boundMs / 1000)} s` }), boundMs); if (timer && typeof timer.unref === 'function') timer.unref(); });
  let inflight = PENDING.get(d.dir);
  if (!inflight || inflight.check !== check) {
    const p = Promise.resolve().then(() => check(d.dir, { recursive: true, uid }));
    inflight = { check, p };
    PENDING.set(d.dir, inflight);
    const mine = inflight; p.then(() => { if (PENDING.get(d.dir) === mine) PENDING.delete(d.dir); }, () => { if (PENDING.get(d.dir) === mine) PENDING.delete(d.dir); });
  }
  const r = await Promise.race([inflight.p, late]).finally(() => clearTimeout(timer));
  const base = { ...d }; delete base.use; delete base.refused; delete base.refusedKind;   // the folder's last answer is not carried: this look answers for it
  if (r.ok) return { ...base, use: d.dir };
  const out = { ...base, refused: r.why, refusedKind: r.kind || 'unwritable' };
  if (typeof warn === 'function') { try { warn(require('./browser-profiles.js').socketRootRefusal(out, r.why)); } catch { /* a journal line only */ } }
  return out;
}

module.exports = { ownedSocketDir, ownedSocketDirAsync, decideSocketRoot, lookSocketRoot, DIR_MODE, LOOK_MS };
