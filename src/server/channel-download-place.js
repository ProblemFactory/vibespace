'use strict';
/**
 * WHERE A STORAGE'S DOWNLOAD LANDS (row B-b9e9, 主开发 r16388, lane bl-storage). `vibespace-channels api mount:<id> rclone copy VS:x <place>`
 * is written on this machine by the hub's own child, so the PLACE decides the class (src/server/channel-api.js callRclone): a download is a
 * READ only where it lands under the conversation's own folder, the temp folder or ~/Downloads; anywhere else it is a CHANGE (refused under
 * Read, a card under «ask each», run under auto and full trust).
 *  - THE RULE is the product's one write rule (src/browser-verbs.js `writePathVerdict`, as a pull from another machine asks it): the three
 *    places, and never a settings, key or .git folder, nor VibeSpace's own data. One line more, because a folder can be downloaded: a target
 *    that HOLDS a whole home folder or VibeSpace's data is a change too (what the storage holds could replace the settings in it).
 *  - THE CONVERSATION'S OWN FOLDER is the hub's record of it, never the folder the call names: a call can name any.
 *  - THE PATH is the one rclone writes: it cleans the words of a local path by their text (READ at v1.76.1, backend/local cleanRootPath) and
 *    the system follows the links after that, from the run's real folder. So: resolved from that folder, then judged by the real path of the
 *    nearest part that exists. A copyto to a name that IS a link puts the file in the link's own place (a partial beside it, renamed over
 *    it: fs/operations/copy.go), so there the name's own folder is judged as well. A link that leads nowhere, or a part that cannot be
 *    looked at, is NOT KNOWN, and not known is a change.
 *  - OFF THE LOOP, AND NEVER IN A PERSON'S WAY: every look runs in the hub's file pool (src/safe-fs.js), one at a time and on an idle worker
 *    only: one sent behind a person's long copy would run out its bound there and end that copy with the worker. A folder on a storage known
 *    not to answer is not asked at all (src/mount-door.js).
 * SAID LIMITS: what a downloaded FOLDER holds is not known before the run (a .git or a settings folder in it lands with the rest); a link
 * that stands inside the target folder, or is made between the look and the write; the flags by which rclone writes a file by the way
 * (--backup-dir and the reports among them) or changes how a name is written (--local-encoding).
 */
const os = require('os');
const path = require('path');
const BV = require('../browser-verbs.js');
const DOOR = require('../mount-door.js');

const LOOK_MS = 8000;        // one look's bound (a sleeping disk, a folder mounted at its first use)
const JUDGE_MS = 15000;      // no new look begins past it, the wait for an idle worker included
const BUSY_MS = 100;         // between two asks for an idle worker
const MISSING_MAX = 64;      // how many parts of a target may not exist yet
const SHOWN = 200;
const under = (p, d) => p === d || p.startsWith(d === '/' ? '/' : `${d}/`);
const shown = (p) => { const s = String(p); return s.length > SHOWN ? `${s.slice(0, SHOWN)}…` : s; };
const coded = (code) => Object.assign(new Error(`the place was not looked at (${code})`), { code });

/** `safeFs()` = the hub's file pool or null · `dataDir` = VibeSpace's own data · the rest are seams (a suite's folders, a storage that hangs). */
function create({ safeFs = () => null, dataDir = null, homedir = () => os.homedir(), tmpdir = () => os.tmpdir(), blocked = (p) => DOOR.blocked(p), lookMs = LOOK_MS, judgeMs = JUDGE_MS } = {}) {
  async function look(op, payload, until) {
    for (;;) {
      const pool = safeFs();
      if (!pool || typeof pool.call !== 'function') throw coded('no-pool');
      if (performance.now() >= until) throw coded('late');
      try { return await pool.call(op, payload, { timeoutMs: lookMs, idleOnly: true }); }
      catch (e) { if (!e || (e.code !== 'no-idle-worker' && e.code !== 'no-worker')) throw e; }
      await new Promise((res) => setTimeout(res, BUSY_MS));
    }
  }
  /** the real path `p` would have: that of its nearest part that exists, the rest as written; null = not known */
  async function realOf(p, until) {
    if (typeof p !== 'string' || p[0] !== '/') return null;
    const rest = [];
    for (let up = path.resolve(p); rest.length <= MISSING_MAX; up = path.dirname(up)) {
      if (blocked(up)) return null;
      let real = null, code = null;
      try { const r = await look('realpath', { path: up }, until); real = r && typeof r.path === 'string' ? r.path : null; } catch (e) { code = (e && e.code) || 'unknown'; }
      if (real) return path.join(real, ...rest);
      if (code !== 'ENOENT' || up === '/') return null;
      let links = null;   // a link that leads nowhere is not «no such name»: a folder or a file made by it would stand where it points
      try { const k = await look('lstatKinds', { paths: [up] }, until); links = k && Array.isArray(k.links) ? k.links : null; } catch { links = null; }
      if (!links || links[0] !== false) return null;
      rest.unshift(path.basename(up));
    }
    return null;
  }
  /** `target` = the download's destination as the command says it · `cwd` = the run's folder · `folder` = the conversation's own, by the
   *  hub's record · `file` = the destination names a file (copyto). → `{ ok: true, path }` (a read) | `{ ok: false, path (null = not known),
   *  why }` (a change, in words an agent and its user read). */
  async function judge({ target, cwd, folder = null, file = false } = {}) {
    const asked = String(target == null ? '' : target), home = homedir(), until = performance.now() + judgeMs;
    const from = await realOf(cwd, until), rHome = await realOf(home, until), rTmp = await realOf(tmpdir(), until), rDown = await realOf(path.join(home, 'Downloads'), until);
    const rData = await realOf(dataDir, until), rFolder = await realOf(folder, until);
    const rule = `a download is a read only under this conversation's own folder (${rFolder ? shown(rFolder) : 'not known here'}), the temp folder (${rTmp ? shown(rTmp) : 'not known here'}) or ~/Downloads, and never in a settings, key or .git folder or VibeSpace's own data; anywhere else it is a change on this machine`;
    const lexical = from ? path.resolve(from, asked) : null, real = await realOf(lexical, until);
    const above = file && real && lexical !== '/' ? await realOf(path.dirname(lexical), until) : null, beside = above ? path.join(above, path.basename(lexical)) : null;
    if (!real || (file && !beside) || !rHome || (dataDir && !rData)) return { ok: false, path: null, why: `where «${shown(asked)}» would land could not be told now (a folder on the way does not answer, cannot be read or is a file, or a link leads nowhere); ${rule}` };
    if ([home, rHome, dataDir, rData].some((d) => d && under(d, real))) return { ok: false, path: real, why: `«${shown(asked)}» is ${shown(real)}, which holds a whole home folder or VibeSpace's own data, and a folder of the storage could replace the settings in it: name the file (copyto … ./report.pdf) or a folder of its own; ${rule}` };
    const no = BV.writePathVerdict([{ file: asked, paths: [lexical, real] }, ...(beside && beside !== real ? [{ file: asked, paths: [beside] }] : [])],
      { allow: [rTmp, rDown].filter(Boolean), homes: [home, rHome], dataDir: [dataDir, rData].filter(Boolean), sessionRoot: rFolder, tempDir: rTmp });
    return no ? { ok: false, path: real, why: `«${shown(asked)}» would land at ${shown(real)}${beside && beside !== real ? ` or ${shown(beside)}` : ''}; ${rule}` } : { ok: true, path: real };
  }
  return { judge };
}

module.exports = { create };
