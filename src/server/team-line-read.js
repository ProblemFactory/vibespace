'use strict';
/**
 * WHAT A FOLDER'S OWN FILES GIVE A PROGRAM, READ (ORCH half of src/team-line.js: what counts stands there; row B-5418, 主开发 r16127 / r18278, lane bl-design).
 *
 * The settings files are read by the ONE reader of them (src/server/permission-rules.js readClaudeLayers). Beside them: the servers of a `.mcp.json`, in the folder and in every one above it; and the heads of the agents, the
 * commands and the skills under `.claude`, in the folder and above it up to the one its repository starts in (`.git`), as the program finds them. Never the home folder's own `.claude`: that is the person's. NOT read, and so
 * not covered: a skill in a folder BELOW, which the program takes up when it works on a file there, and the main checkout's skills for a linked worktree that has none. Two things are owed here:
 *   OFF THE HUB'S LOOP AND BOUNDED. A folder may stand on a share that no longer answers. Every question goes to the hub's file pool with what is left of BOUND_MS, so a share that stands still holds nothing else up: the line
 *     is `unread`, by the file that did not answer
 *   WHOLE. More files than FILES_MAX, or more bytes than BYTES_MAX, are not cut: the line is `unread`, by that name
 * Nothing here writes, and no agent program is started.
 */
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { capsOf } = require('../backend-caps.js');
const RULES = require('./permission-rules.js');
const TL = require('../team-line.js');

/** how long one line may take, all its files together (主开发 r16127) */
const BOUND_MS = 5000;
/** less than this is no time for a question: a pool's worker that is ended at its deadline would be a sound one */
const ASK_MIN_MS = 200;
/** what one line reads, all its files together: they are parsed on the hub's loop */
const BYTES_MAX = 4 << 20, FILES_MAX = 400, DEPTH_MAX = 6;
const digest = (text) => crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 32);

/**
 * @param {object} o
 * @param {(op: string, payload: object, opts: {timeoutMs: number}) => Promise<object>} o.call  the hub's file pool (src/safe-fs.js call)
 * @param {() => string} [o.home]        the person's home folder
 * @param {() => string} [o.configDir]   the config folder a start of Claude Code will use: the hub's own CLAUDE_CONFIG_DIR, which every start inherits; '' = ~/.claude
 */
function create({ call, home = os.homedir, configDir = () => process.env.CLAUDE_CONFIG_DIR || '', now = Date.now, boundMs = BOUND_MS } = {}) {
  /** the reader's questions, asked of the pool until `until` */
  const filesUntil = (until) => {
    let bytes = 0;
    const ask = async (op, p, more = {}) => {
      const left = until - now();
      if (left < ASK_MIN_MS) throw Object.assign(new Error(`not answered within ${boundMs / 1000} s`), { code: 'LATE' });
      return call(op, { path: p, ...more }, { timeoutMs: left });
    };
    return {
      real: async (p) => (await ask('realpath', p)).path,
      stat: async (p) => { const s = await ask('stat', p); if (s.isFile) bytes += s.size; if (bytes > BYTES_MAX) throw Object.assign(new Error(`the settings files hold more than ${BYTES_MAX} bytes together`), { code: 'E2BIG' }); return s; },
      text: async (p) => (await ask('readText', p, { maxSize: RULES.SETTINGS_MAX_BYTES })).content,
      names: async (d) => (await ask('readdirNames', d)).entries.map((e) => e.name),
      list: async (d) => (await ask('readdirNames', d)).entries,
    };
  };
  /** nothing there, or no folder where one is due: no file has a say */
  const absent = (e) => !!e && ['ENOENT', 'ENOTDIR'].includes(e.code);

  /** what stands beside the settings files → [{ file, kind, json | text } | { file, error }]. Ends at the first that was not read */
  async function besides(real, files, person) {
    const out = [], torn = (file, e) => { if (!absent(e)) out.push({ file, error: `${e.code || 'not read'}: ${e.message}` }); }, done = () => out.some((x) => x.error); let seen = 0;
    const one = async (file, kind, of) => {
      try {
        const s = await files.stat(file); if (s.isDirectory) return; if (!s.isFile) throw new Error('not a plain file');
        if (++seen > FILES_MAX) throw new Error(`there are more than ${FILES_MAX} such files`);
        if (s.size > RULES.SETTINGS_MAX_BYTES) throw new Error(`it holds ${s.size} bytes, more than is read of one file`);
        out.push({ file, kind, ...of(await files.text(file)) });
      } catch (e) { torn(file, e); }
    };
    const heads = async (dir, wanted, deep = 0) => {
      let l = []; try { l = await files.list(dir); } catch (e) { return torn(dir, e); }
      for (const e of l) { if (done()) return; const f = path.join(dir, e.name); if (!e.isDirectory) { if (wanted(e.name)) await one(f, 'head', (text) => ({ text })); } else if (deep < DEPTH_MAX) await heads(f, wanted, deep + 1); else out.push({ file: f, error: 'the folders stand deeper than is read' }); }
    };
    const json = (text) => { try { return { json: JSON.parse(text.replace(/^\uFEFF/, '')) }; } catch { throw new Error('not valid JSON'); } }, md = (n) => n.endsWith('.md');
    for (let d = real, inside = true; !done(); d = path.dirname(d)) {
      await one(path.join(d, '.mcp.json'), 'servers', json);
      if (inside && d !== person) for (const [sub, wanted] of [['agents', md], ['commands', md], ['skills', (n) => n === 'SKILL.md']]) if (!done()) await heads(path.join(d, '.claude', sub), wanted);
      if (inside) try { await files.stat(path.join(d, '.git')); inside = false; } catch (e) { torn(path.join(d, '.git'), e); }
      if (path.dirname(d) === d) break;
    }
    return out;
  }

  /** …of one agent in one folder → src/team-line.js readLine | null: that agent keeps its rules where VibeSpace does not read them. Never throws. `folder` comes back REAL */
  async function lineOf(agent, folder) {
    if ((capsOf(agent).permissionRules || {}).source !== 'settings-files') return null;
    const files = filesUntil(now() + boundMs);
    let real = null;
    try { real = await files.real(folder); } catch (e) { return { agent, how: 'unread', folder, file: folder, why: `the folder could not be read (${e.code || 'error'})` }; }
    try { return TL.readLine(agent, { layers: await RULES.readClaudeLayers({ cwd: real, home: home(), configDir: configDir(), files }), files: await besides(real, files, await files.real(home()).catch(() => home())) }, { folder: real, digest }); }
    catch (e) { return { agent, how: 'unread', folder: real, file: null, why: `the settings could not be read (${e.code || 'error'})` }; }
  }
  return { lineOf };
}

module.exports = { create, digest, BOUND_MS, BYTES_MAX, FILES_MAX };
