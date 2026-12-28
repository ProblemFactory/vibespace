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
 *
 * TWO QUESTIONS, ONE READER (row B-36ef, 主开发 r18726, lane bl-tests-chrome):
 *   lineOf     what the FOLDER brings, and one mark of it: the door of a team asks the person for it once, and again when it changes
 *   answersOf  what of the folder, of the home and of an administrator ANSWERS IN THE PERSON'S PLACE (src/unasked.js): the start of an automation key says it. A program whose files nobody reads here, a file that was not
 *              read, another machine: each is an answer of its own, never «nothing»
 * CODEX's files: config.toml, rules/*.rules and hooks.json, in the `.codex` of the folder and of each one above it up to the one its repository starts in (outside a repository in the folder's own alone), and for `answersOf` those of its home and
 * of /etc/codex. Not read, and so not covered: what a paired machine or a cloud policy hands Codex, and the hooks of the main checkout for a linked worktree.
 * Nothing here writes, and no agent program is started.
 */
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { capsOf } = require('../backend-caps.js');
const RULES = require('./permission-rules.js');
const TL = require('../team-line.js');
const UN = require('../unasked.js');
const { tomlTokenize } = require('../harness-config.js');

/** how long one line may take, all its files together (主开发 r16127) */
const BOUND_MS = 5000;
/** less than this is no time for a question: a pool's worker that is ended at its deadline would be a sound one */
const ASK_MIN_MS = 200;
/** what one line reads, all its files together: they are parsed on the hub's loop */
const BYTES_MAX = 4 << 20, FILES_MAX = 400, DEPTH_MAX = 6;
/** the words of a name in a TOML file: bare, or in quotes, which may hold a dot (`projects."/srv/a.b"`) */
const nameParts = (text) => [...String(text).matchAll(/"((?:\\.|[^"\\])*)"|'([^']*)'|([\w-]+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
/** A FILE OF SETTINGS OF CODEX → [{ path, kind, value, raw }], each key by its whole name. `value`: a word or a switch; of anything else `raw` alone. Throws where the text is no such file */
function configEntries(text) {
  const tk = tomlTokenize(text.replace(/^\uFEFF/, '')); if (tk.error) throw new Error(`not read as TOML, ${tk.error}`);
  const out = []; let at = [];
  for (const t of tk.toks) {
    const line = tk.lines[t.n].replace(/\r$/, '');
    if (t.kind === 'table' || t.kind === 'aot') at = nameParts((/^\s*\[\[?((?:"(?:\\.|[^"\\])*"|'[^']*'|[\w-]+|[\s.])+)\]/.exec(line) || ['', ''])[1]);
    else if (t.kind === 'opaque' && out.length) out[out.length - 1].raw += `\n${line.trim()}`;
    else if (t.kind === 'kv') {
      const raw = line.slice(t.eq + 1).trim(), word = t.value.raw || ''; let value = null;
      if (t.value.kind === 'string') { try { value = word[0] === '"' ? JSON.parse(word) : word.slice(1, -1); } catch { value = word.slice(1, -1); } } else if (t.value.kind === 'boolean') value = word === 'true';
      out.push({ path: [...at, ...t.keyParts], kind: t.value.kind, value, raw });
    }
  }
  return out;
}
const digest = (text) => crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 32);

/**
 * @param {object} o
 * @param {(op: string, payload: object, opts: {timeoutMs: number}) => Promise<object>} o.call  the hub's file pool (src/safe-fs.js call)
 * @param {() => string} [o.home]        the person's home folder
 * @param {() => string} [o.configDir]   the config folder a start of Claude Code will use: the hub's own CLAUDE_CONFIG_DIR, which every start inherits; '' = ~/.claude
 * @param {() => string} [o.codexHome]   the folder Codex keeps its own files in: CODEX_HOME as the hub has it; '' = ~/.codex
 * @param {string} [o.codexSystem]       where an administrator's stand
 */
function create({ call, home = os.homedir, configDir = () => process.env.CLAUDE_CONFIG_DIR || '', codexHome = () => process.env.CODEX_HOME || '', codexSystem = '/etc/codex', now = Date.now, boundMs = BOUND_MS } = {}) {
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

  const json = (text) => { try { return { json: JSON.parse(text.replace(/^\uFEFF/, '')) }; } catch { throw new Error('not valid JSON'); } };
  /** WHAT IS READ, FILE BY FILE, into one list `out` → { out, torn(file, error), done(): something was not read, one(file, more, of) }: `of(text)` says what of its text goes along */
  function reading(files) {
    const out = [], torn = (file, e) => { if (!absent(e)) out.push({ file, error: `${e.code || 'not read'}: ${e.message}` }); }, done = () => out.some((x) => x.error); let seen = 0;
    const one = async (file, more, of) => {
      try {
        const s = await files.stat(file); if (s.isDirectory) return; if (!s.isFile) throw new Error('not a plain file');
        if (++seen > FILES_MAX) throw new Error(`there are more than ${FILES_MAX} such files`);
        if (s.size > RULES.SETTINGS_MAX_BYTES) throw new Error(`it holds ${s.size} bytes, more than is read of one file`);
        out.push({ file, ...more, ...of(await files.text(file)) });
      } catch (e) { torn(file, e); }
    };
    return { out, torn, done, one };
  }

  /** what stands beside the settings files of Claude Code → [{ file, kind, json | text } | { file, error }]. Ends at the first that was not read */
  async function besides(real, files, person) {
    const { out, torn, done, one } = reading(files);
    const heads = async (dir, wanted, deep = 0) => {
      let l = []; try { l = await files.list(dir); } catch (e) { return torn(dir, e); }
      for (const e of l) { if (done()) return; const f = path.join(dir, e.name); if (!e.isDirectory) { if (wanted(e.name)) await one(f, { kind: 'head' }, (text) => ({ text })); } else if (deep < DEPTH_MAX) await heads(f, wanted, deep + 1); else out.push({ file: f, error: 'the folders stand deeper than is read' }); }
    };
    const md = (n) => n.endsWith('.md');
    for (let d = real, inside = true; !done(); d = path.dirname(d)) {
      await one(path.join(d, '.mcp.json'), { kind: 'servers' }, json);
      if (inside && d !== person) for (const [sub, wanted] of [['agents', md], ['commands', md], ['skills', (n) => n === 'SKILL.md']]) if (!done()) await heads(path.join(d, '.claude', sub), wanted);
      if (inside) try { await files.stat(path.join(d, '.git')); inside = false; } catch (e) { torn(path.join(d, '.git'), e); }
      if (path.dirname(d) === d) break;
    }
    return out;
  }

  /** the files of Codex, the weakest first → { configs, rules, hooks, dirs }. `real`: the folder (null: none is named) · `all`: those of its home and of an administrator too. `dirs`: the folders whose word of trust counts for this one */
  async function codexFiles(real, files, { all = false } = {}) {
    const mine = codexHome() || path.join(home(), '.codex'), homeReal = await files.real(mine).catch(() => mine), chain = []; let inside = false;
    const configs = reading(files), rules = reading(files), hooks = reading(files), torn = () => [configs, rules, hooks].some((x) => x.done());
    for (let d = real; d && !inside; d = path.dirname(d)) {
      chain.unshift(d);
      try { await files.stat(path.join(d, '.git')); inside = true; } catch (e) { configs.torn(path.join(d, '.git'), e); if (!absent(e)) break; }
      if (path.dirname(d) === d) break;
    }
    const dirs = !real ? [] : inside ? chain : [real];
    for (const [at, base] of [...(all ? [[codexSystem, 'system'], [mine, 'home']] : []), ...dirs.map((d) => [path.join(d, '.codex'), 'folder'])]) {
      if (torn() && !all) break;   // (the mark of a folder that was not read whole is none; who answers there is said as far as it was read)
      if (base === 'folder' && (at === mine || at === homeReal)) continue;   // (opened in the home folder: its .codex is the person's own)
      await configs.one(path.join(at, 'config.toml'), { base }, (text) => ({ entries: configEntries(text) }));
      await hooks.one(path.join(at, 'hooks.json'), { base }, json);
      const dir = path.join(at, 'rules'); let names = []; try { names = (await files.names(dir)).filter((n) => n.endsWith('.rules')).sort(); } catch (e) { rules.torn(dir, e); }
      for (const n of names) await rules.one(path.join(dir, n), { base }, (text) => ({ text }));
    }
    return { configs: configs.out, rules: rules.out, hooks: hooks.out, dirs: [...dirs].reverse() };
  }

  const sourceOf = (agent) => (capsOf(agent).permissionRules || {}).source;
  /** …of one agent in one folder → src/team-line.js readLine, codexLine | null: that agent keeps its rules where VibeSpace does not read them. Never throws. `folder` comes back REAL */
  async function lineOf(agent, folder) {
    const source = sourceOf(agent); if (!['settings-files', 'config-read'].includes(source)) return null;
    const files = filesUntil(now() + boundMs);
    let real = null;
    try { real = await files.real(folder); } catch (e) { return { agent, how: 'unread', folder, file: folder, why: `the folder could not be read (${e.code || 'error'})` }; }
    try {
      if (source === 'config-read') return TL.codexLine(agent, await codexFiles(real, files), { folder: real, digest });
      return TL.readLine(agent, { layers: await RULES.readClaudeLayers({ cwd: real, home: home(), configDir: configDir(), files }), files: await besides(real, files, await files.real(home()).catch(() => home())) }, { folder: real, digest });
    } catch (e) { return { agent, how: 'unread', folder: real, file: null, why: `the settings could not be read (${e.code || 'error'})` }; }
  }

  /**
   * WHO ANSWERS IN THE PERSON'S PLACE where this agent starts → { agent, how, folder, allows, may, narrow, unread } (src/unasked.js), never throws. `how`: 'read' · 'unread', some of it was not · 'skips' | 'own', the program's own way of asking
   * (`asks` of its capability row) · 'elsewhere', another machine · 'unknown', a program whose files nobody reads here. `folder` null: every folder, so the home's files and an administrator's alone; '': nobody knows which. `mode`: the one it starts in
   */
  async function answersOf(agent, folder = null, { mode = null, elsewhere = false } = {}) {
    const said = (how, more = {}) => ({ agent, how, folder, allows: [], may: [], narrow: [], unread: [], ...more }), asks = (capsOf(agent).asks || {}).by;
    if (['skips', 'own'].includes(asks)) return said(asks);
    if (asks !== 'files') return said('unknown');
    if (elsewhere) return said('elsewhere');
    if (folder === '') return said('unread', { unread: [{ file: 'the folder it runs in', why: 'its record does not name it' }] });
    const files = filesUntil(now() + boundMs); let real = null;
    try { real = folder ? await files.real(folder) : null; } catch (e) { return said('unread', { unread: [{ file: folder, why: `the folder could not be read (${e.code || 'error'})` }] }); }
    try {
      let got = null;
      if (sourceOf(agent) === 'config-read') { const f = await codexFiles(real, files, { all: true }); got = UN.codexAnswers(f, { dirs: f.dirs }); }
      else {
        const layers = await RULES.readClaudeLayers({ cwd: real || '', home: home(), configDir: configDir(), files }), beside = real ? await besides(real, files, await files.real(home()).catch(() => home())) : [];
        got = UN.claudeAnswers({ layers, heads: beside.filter((f) => f.error || f.kind === 'head').map((f) => (f.error ? f : { file: f.file, entries: TL.headEntries(f.text) })) }, { mode });
      }
      return said(got.unread.length ? 'unread' : 'read', { folder: real, ...got });
    } catch (e) { return said('unread', { folder: real, unread: [{ file: real || home(), why: `the settings could not be read (${e.code || 'error'})` }] }); }
  }
  return { lineOf, answersOf };
}

module.exports = { create, digest, configEntries, BOUND_MS, BYTES_MAX, FILES_MAX };
