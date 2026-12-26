'use strict';
/**
 * THE LINE OF A TEAM'S WORKER, READ (ORCH half of src/team-line.js: the facts, the comparison and the why stand there; 主开发 r16127, lane bl-design).
 *
 * The settings layers are read by the ONE reader of them (src/server/permission-rules.js readClaudeLayers), with two differences a team's line owes:
 *   OFF THE HUB'S LOOP AND BOUNDED. A folder may stand on a share that no longer answers. Every question goes to the hub's file pool with what is left of BOUND_MS, so
 *     a share that stands still holds no page and no door: the line is `unread`, by the file that did not answer
 *   WHOLE. No rule is cut, and what the files let through is kept as digests, never as text: a settings file may hold a secret
 * Nothing here writes, and no agent program is started: Codex's sandbox is what the hub's own probe at its start said (src/server/cli-env.js), and where nobody asked,
 * the line says that.
 */
const crypto = require('crypto');
const os = require('os');
const { capsOf } = require('../backend-caps.js');
const RULES = require('./permission-rules.js');
const TL = require('../team-line.js');

/** how long one line may take, all its files together (主开发 r16127) */
const BOUND_MS = 5000;
/** less than this is no time for a question: a pool's worker that is ended at its deadline would be a sound one */
const ASK_MIN_MS = 200;
/** what one line reads, all its files together: they are parsed on the hub's loop */
const BYTES_MAX = 4 << 20;
const digest = (text) => crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 32);

/**
 * @param {object} o
 * @param {(op: string, payload: object, opts: {timeoutMs: number}) => Promise<object>} o.call  the hub's file pool (src/safe-fs.js call)
 * @param {() => string} [o.home]        the person's home folder
 * @param {() => string} [o.configDir]   the config folder a start of Claude Code will use: the hub's own CLAUDE_CONFIG_DIR, which every start inherits; '' = ~/.claude
 * @param {() => (boolean|null|Promise<boolean|null>)} [o.sandbox]  what Codex's sandbox probe said here (awaited: right after a start it is still asked); null = no answer, or nobody asked
 */
function create({ call, home = os.homedir, configDir = () => process.env.CLAUDE_CONFIG_DIR || '', sandbox = () => null, now = Date.now, boundMs = BOUND_MS } = {}) {
  /** the reader's three questions, asked of the pool until `until` */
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
    };
  };

  /** THE LINE of one agent in one folder → src/team-line.js readLine / givenLine. Never throws. `folder` comes back REAL: the plan is held against where the start is */
  async function lineOf(agent, folder) {
    if ((capsOf(agent).permissionRules || {}).source !== 'settings-files') { let s = null; try { s = await sandbox(); } catch { s = null; } return TL.givenLine(agent, { sandbox: s }); }
    const files = filesUntil(now() + boundMs);
    let real = null;
    try { real = await files.real(folder); } catch (e) { return { agent, how: 'unread', folder, file: folder, why: `the folder could not be read (${e.code || 'error'})` }; }
    try { return TL.readLine(agent, await RULES.readClaudeLayers({ cwd: real, home: home(), configDir: configDir(), files }), { folder: real, digest }); }
    catch (e) { return { agent, how: 'unread', folder: real, file: null, why: `the settings could not be read (${e.code || 'error'})` }; }
  }
  /** MAY A WORKER START THERE, under the rows a person confirmed? → src/team-line.js planVerdict */
  const mayStart = async (rows, agent, folder) => TL.planVerdict(rows, await lineOf(agent, folder));
  return { lineOf, mayStart };
}

module.exports = { create, digest, BOUND_MS, BYTES_MAX };
