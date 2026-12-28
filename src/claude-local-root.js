'use strict';
/**
 * THE LOCAL SETTINGS FILE OF A REPOSITORY STANDS AT ITS ROOT (rows B-36ef, B-487f) — SHARED: the hub (src/server/permission-rules.js readClaudeLayers, a start in src/ws-create.js), a paired machine's agent (src/machine-probes.js, bundled into it) and, as text of its own,
 * the ssh rung (src/helper-fact.js ROOT_LOCAL_SH). One rule, so that what is shown of a folder, who pays for a conversation there and what a paired machine says of it go by the same file.
 *
 * code.claude.com/docs/en/settings «Where Claude Code keeps the local file in a git repository», read 2026-12-28; since 2.1.211: started in a folder below, the CLI reads `.claude/settings.local.json` there, in a linked worktree at the MAIN checkout's root, beside one
 * that an earlier version left where it was started. Not so on Windows, outside a repository, where the root is the home folder, «or when the repository root or its .git or .claude entry isn't owned by your user».
 */
const fs = require('fs');
const path = require('path');

/** The refusals the CLI meets too (the same user, the same path): it leaves that file out of its settings as we do. Any other error is this read's alone. */
const CLI_TOO = Object.freeze(['ENOTDIR', 'EACCES', 'EPERM', 'ELOOP']);
/** the questions the rule asks of a disk, off the loop; a caller may put another in their place */
const FILES = Object.freeze({
  stat: async (f) => { const s = await fs.promises.stat(f); return { isFile: s.isFile(), isDirectory: s.isDirectory(), size: s.size, uid: s.uid }; },
  text: (f) => fs.promises.readFile(f, 'utf-8'),
  real: (f) => fs.promises.realpath(f),
});
/** → that file, null where the folder's own is the one, or { file, error } where the way to it could not be read. What names the way is a plain file of a
 *  line: anything else there (a pipe, a long text, no path) is no way, for the program neither */
const WAY_MAX = 4096;
async function localAtRoot(cwd, home, files) {
  if (!cwd || process.platform === 'win32') return null; const me = typeof process.getuid === 'function' ? process.getuid() : null;
  const none = (e) => !!e && ['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'EINVAL', 'ERR_INVALID_ARG_VALUE', ...CLI_TOO].includes(e.code), away = (file, e) => (none(e) ? null : { file, error: `${e.code || 'read failed'}: ${e.message}` });
  const way = async (f) => { const s = await files.stat(f); if (!s.isFile || s.size > WAY_MAX) throw Object.assign(new Error('no way'), { code: 'ENOENT' }); return String(await files.text(f)).trim(); };
  let mine = home; try { mine = await files.real(home); } catch { /* as it is named */ }
  for (let d = cwd; ; d = path.dirname(d)) {
    const git = path.join(d, '.git'); let st = null;
    try { st = await files.stat(git); } catch (e) { if (!['ENOENT', 'ENOTDIR'].includes(e && e.code)) return away(git, e); }
    if (st) {
      let root = d;
      if (!st.isDirectory) {   // a linked worktree names its own folder in the main checkout's .git, and that one names the .git they share; a submodule names no such one
        try { const own = path.resolve(d, (await way(git)).replace(/^gitdir:\s*/, '')), shared = path.resolve(own, await way(path.join(own, 'commondir'))); if (path.basename(shared) === '.git') root = path.dirname(shared); }
        catch (e) { if (!none(e)) return away(git, e); }
      }
      if (root === cwd || root === home || root === mine) return null;
      for (const x of [root, path.join(root, '.git'), path.join(root, '.claude')]) { try { const s = await files.stat(x); if (me !== null && Number.isInteger(s.uid) && s.uid !== me) return null; } catch (e) { if (!none(e)) return away(x, e); } }
      return path.join(root, '.claude', 'settings.local.json');
    }
    if (path.dirname(d) === d) return null;
  }
}
/** THE SAME FOR A START IN `cwd`, a folder as it was typed (a link on its way is followed first, as the CLI's own working folder is) → { file }, null: there is none beside the folder's own, or { unread: true }. Never throws. ONE look in flight a folder: starts on a
 *  mount that hangs join it, and hold no thread more each */
const looks = new Map();
function rootLocalOf(cwd, home, files = FILES) {
  if (!cwd || process.platform === 'win32') return Promise.resolve(null);   // (before any disk is asked: a drive there may give no real path at all, and nothing hangs on it)
  const key = `${cwd}\u0000${home}`, had = looks.get(key); if (had) return had;
  const p = (async () => {
    let real; try { real = await files.real(cwd); } catch (e) { return e && ['ENOENT', ...CLI_TOO].includes(e.code) ? null : { unread: true }; }
    const at = await localAtRoot(real, home, files); return !at ? null : at.error ? { unread: true } : { file: at };
  })().catch(() => ({ unread: true })).finally(() => looks.delete(key));
  looks.set(key, p); return p;
}
module.exports = { localAtRoot, rootLocalOf, CLI_TOO };
