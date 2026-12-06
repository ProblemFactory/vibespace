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
 * pass the bound the short folder, checked here. The platform is a parameter, so every arm is a pure leg.
 */
const fs = require('fs');

const DIR_MODE = 0o700;
function ownedSocketDir(dir, { recursive = true, uid = (typeof process.getuid === 'function' ? process.getuid() : null) } = {}) {
  let st = null;
  try { st = fs.lstatSync(dir); } catch (e) { if (e.code !== 'ENOENT') return { ok: false, why: `cannot stat it: ${e.message}` }; }
  if (!st) {
    try { fs.mkdirSync(dir, { recursive: !!recursive, mode: DIR_MODE }); } catch (e) { if (e.code !== 'EEXIST') return { ok: false, why: `mkdir failed: ${e.message}` }; }
    try { st = fs.lstatSync(dir); } catch (e) { return { ok: false, why: `vanished after mkdir: ${e.message}` }; }
  }
  if (st.isSymbolicLink()) return { ok: false, why: 'it is a SYMLINK, not a directory — something else planted that name in the shared tmp root' };
  if (!st.isDirectory()) return { ok: false, why: 'it exists and is not a directory' };
  if (uid !== null && uid !== undefined && st.uid !== uid) return { ok: false, why: `it is owned by uid ${st.uid}, not this user (${uid}) — a socket must never live in somebody else's directory` };
  if ((st.mode & 0o777) !== DIR_MODE) { try { fs.chmodSync(dir, DIR_MODE); } catch (e) { return { ok: false, why: `cannot make it 0700: ${e.message}` }; } }
  return { ok: true };
}

/** → `{needed: false}` | socketDirDecision's answer + `use` (the folder, checked) | + `refused` (why it cannot be used: a start
 *  refuses by name, and its owner decides again at the next start — 主开发 r9530 (1)). `warn` hears the refusal's words once. */
function decideSocketRoot({ names = null, env = null, homeDir = null, platform = process.platform, uid = (typeof process.getuid === 'function' ? process.getuid() : null), base = null, warn = null } = {}) {
  if (String(platform) === 'win32') return { needed: false };
  const B = require('./browser-profiles.js');
  const e = env || {}, xdg = typeof e.XDG_RUNTIME_DIR === 'string' && e.XDG_RUNTIME_DIR ? e.XDG_RUNTIME_DIR : null;
  const d = B.socketDirDecision({ names: names || B.KEEPER_SOCKET_NAMES, home: e.HOME || homeDir, xdgRuntimeDir: xdg, socketDir: null, uid, base: base || B.SOCKET_DIR_BASE });
  if (!d.needed) return d;
  if (!d.fits) return { ...d, refused: `that folder itself would make a socket path of ${d.dirBytes} bytes` };
  const r = ownedSocketDir(d.dir, { recursive: true, uid });
  if (!r.ok) { if (typeof warn === 'function') { try { warn(B.socketRootRefusal(d, r.why)); } catch { /* a journal line only */ } } return { ...d, refused: r.why }; }
  return { ...d, use: d.dir };
}

module.exports = { ownedSocketDir, decideSocketRoot, DIR_MODE };
