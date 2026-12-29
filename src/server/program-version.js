'use strict';
/**
 * WHICH VERSION THE PROGRAM AT A PATH IS (row B-6631, 主开发 r19497): it is asked itself, and the whole hub has this one look. The program is asked under a search path
 * with its own folder first: one that is a script for the node beside it runs, where the hub's own path has none.
 *   lineOf(id, path)      the first line that it says of itself, or null: not known. For a page, and for whoever asks again and again: ONE ASK FOR AS LONG AS ITS FILE IS
 *                         THE SAME ONE (its real path, inode, size and date), and no longer than KEEP_MS, for a file that only leads to another program (a version
 *                         manager's shim, a wrapper of the person's) stays what it is when that one is updated. An answer that did not come is not kept; two askers share one
 *   terminalWords(…)      the words a terminal of it is started with, by its version (`from`, src/adapters/acp.js). ASKED ANEW AT EACH START, in the folder it starts in,
 *                         where such a shim may lead elsewhere; on another machine its own shell does the same (src/remote-shell.js headThere)
 */
const fs = require('fs');
const path = require('path');
const { olderThan } = require('../cli-copies.js');

const READ_MS = 2000, KEPT_MAX = 64, KEEP_MS = 10 * 60 * 1000;

/** @param {object} o
 *  @param {Function} [o.ask] (id, path, {PATH, cwd, numbered}) → its line | null (src/server/cli-update.js versionLineOf: through the hub's starter, bounded)
 *  @param {(p: string) => Promise<string>} [o.fileOf] which file that is
 *  @param {() => string} [o.hubPath] the search path where the caller has none */
function create({ ask = (id, p, o) => require('./cli-update.js').versionLineOf(id, p, o), hubPath = () => process.env.PATH || '', now = Date.now, warn = (l) => console.warn(l),
  fileOf = async (p) => { const real = await fs.promises.realpath(p), st = await fs.promises.stat(real); return `${real}|${st.ino}|${st.size}|${st.mtimeMs}`; } } = {}) {
  const kept = new Map();   // program and path → { key: the file that answered, v: its answer, at }
  /** which file stands there, or null where the storage does not answer in time */
  const fileNow = (p) => { let t = null; return Promise.race([Promise.resolve().then(() => fileOf(p)).catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), READ_MS); if (t.unref) t.unref(); })]).finally(() => clearTimeout(t)); };
  const pathOf = (p, PATH) => [...(p.includes('/') ? [path.dirname(p)] : []), PATH || hubPath()].join(':');
  async function lineOf(id, p, { PATH = '' } = {}) {
    if (!p) return null;
    const at = `${id}\0${p}`, key = await fileNow(p), had = kept.get(at); if (key && had && had.key === key && now() - had.at < KEEP_MS) return had.v;
    const v = Promise.resolve().then(() => ask(id, p, { PATH: pathOf(p, PATH) })).then((l) => l || null, () => null);
    if (key) { kept.delete(at); kept.set(at, { key, v, at: now() }); if (kept.size > KEPT_MAX) kept.delete(kept.keys().next().value); }
    const line = await v; if (!line && (kept.get(at) || {}).v === v) kept.delete(at);
    return line;
  }
  /** THE WORDS OF A TERMINAL'S START, for the very file that is about to start. One that names no version is taken for a new one: the old words on a new program are
   *  the ones that do harm in silence, and the new ones on an old program end at once, with the program's own usage on the screen.
   *  `own` = the environment the start is given: what stands there is the person's (`over`), and where nothing can be laid over it, it stands and the journal says so
   *  → { args, pairs } */
  async function terminalWords({ id, cmd, from, args, own = {}, PATH = '', cwd = '' }) {
    const line = from ? await Promise.resolve().then(() => ask(id, cmd, { PATH: pathOf(cmd, PATH), cwd, numbered: true })).catch(() => null) : null;
    if (!from || olderThan(line, from.since) === true) return { args, pairs: [] };
    const pairs = []; for (const { name: key, value, over } of from.env) { const v = own[key] ? over(own[key]) : value; if (v) pairs.push(`${key}=${v}`); else warn(`[program-version] ${id}: ${key} of this VibeSpace's own environment cannot be read, and stands: what was picked is not handed to the program by it`); }
    return { args: [...from.args, ...args.slice(from.head.length)], pairs };
  }
  return { lineOf, terminalWords };
}
let one = null;
/** the hub's one look */
const shared = () => one || (one = create());

module.exports = { create, shared, lineOf: (id, p, o) => shared().lineOf(id, p, o) };
