'use strict';
/**
 * THE REPOSITORY A FOLDER STANDS IN, as the agent programs count one where they keep a word about a folder (Codex rust-v0.177.3, git-utils/src/trust.rs; Claude Code's manual, permissions, «Project allow rules and workspace trust»,
 * read 2026-12-28): the nearest `.git` above it, and for a linked worktree the MAIN checkout. A folder with a HEAD is a repository; a `.git` folder without one is none.
 *
 * A `.git` FILE IS WHAT ANYBODY WROTE. It may name any repository on this machine, so the way there counts only where that repository names this very checkout back: its own folder under `worktrees`, with the way to this `.git` in it. A
 * submodule's names no main checkout: it stands for itself.
 *
 * `files`: the asker's questions, each off the hub's loop and bounded: { real(path), stat(path), text(path) }
 */
const path = require('path');

const WAY_MAX = 64 * 1024;
const absent = (e) => !!e && ['ENOENT', 'ENOTDIR'].includes(e.code);

async function mainOf(top, files) {
  const line = async (f) => { const s = await files.stat(f); if (!s.isFile || s.size > WAY_MAX) throw Object.assign(new Error('no way'), { code: 'ENOENT' }); return String(await files.text(f)).trim(); };
  try {
    const m = /^gitdir:\s*(\S[^\n]*)$/.exec(await line(path.join(top, '.git'))); if (!m) return null;
    const own = await files.real(path.resolve(top, m[1])), trees = path.dirname(own), shared = path.dirname(trees); if (path.basename(trees) !== 'worktrees' || path.basename(shared) !== '.git') return null;
    const back = path.resolve(own, await line(path.join(own, 'gitdir'))), common = path.resolve(own, await line(path.join(own, 'commondir')));
    if (path.basename(back) !== '.git' || (await files.real(path.dirname(back))) !== (await files.real(top)) || (await files.real(common)) !== shared) return null;
    return path.dirname(shared);
  } catch (e) { if (absent(e)) return null; throw e; }
}

/** → { top, main } (`main`: null where the `.git` is a file that no repository answers for), null: it stands in none. Throws where a folder on the way did not answer */
async function repoOf(real, files) {
  for (let d = real; ; d = path.dirname(d)) {
    let st = null; try { st = await files.stat(path.join(d, '.git')); } catch (e) { if (!absent(e)) throw e; }
    if (st && !st.isDirectory) return { top: d, main: await mainOf(d, files) };
    if (st) { try { await files.stat(path.join(d, '.git', 'HEAD')); return { top: d, main: d }; } catch (e) { if (!absent(e)) throw e; } }
    if (path.dirname(d) === d) return null;
  }
}

module.exports = { repoOf, mainOf };
