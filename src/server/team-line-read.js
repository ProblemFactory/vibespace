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
 * of /etc/codex. Not read, and so not covered: what a paired machine, a cloud policy or a device's management hands Codex; for a linked worktree the main checkout's hooks.
 * Nothing here writes, and no agent program is started.
 */
const crypto = require('crypto');
const os = require('os');
const path = require('path');
const { capsOf } = require('../backend-caps.js');
const RULES = require('./permission-rules.js');
const TL = require('../team-line.js');
const UN = require('../unasked.js');
const BR = require('../folder-brings.js');
const AF = require('../ask-first.js');
const SP = require('../step-paths.js');
const TA = require('../team-approval.js');
const { tomlTokenize } = require('../harness-config.js');
const { repoOf } = require('./repo-root.js');

/** how long one line may take, all its files together (主开发 r16127) */
const BOUND_MS = 5000;
/** how many paths of one step are looked up: one that names more is the person's to judge */
const MOST = 60;
/** less than this is no time for a question: a pool's worker that is ended at its deadline would be a sound one */
const ASK_MIN_MS = 200;
/** what one line reads, all its files together: they are parsed on the hub's loop */
const BYTES_MAX = 4 << 20, FILES_MAX = 400, DEPTH_MAX = 6;
/** the words of a table's heading in a TOML file: bare, or in quotes, which may hold a dot or a bracket (`[projects."/srv/a.b"]`). One pass, for the text may be anybody's */
function headingParts(line) {
  const out = [], next = /"((?:\\.|[^"\\])*)"|'([^']*)'|([\w-]+)|(\])|[^\]]/y; next.lastIndex = line.indexOf('[') + 1; if (line[next.lastIndex] === '[') next.lastIndex++;
  for (let m = next.exec(line); m && !m[4]; m = next.exec(line)) { const w = m[1] ?? m[2] ?? m[3]; if (w !== undefined) out.push(w); }
  return out;
}
/** does a value that goes over several lines end? Its brackets are counted outside of words in quotes */
function ends(raw, kind) {
  if (kind === 'multiline-open') { const q = raw.slice(0, 3); return raw.indexOf(q, 3) > 0; }
  let depth = 0, q = null;
  for (let i = 0; i < raw.length; i++) { const c = raw[i]; if (q) { if (c === '\\' && q === '"') i++; else if (c === q || c === '\n') q = null; } else if (c === '"' || c === "'") q = c; else if (c === '#') { while (i < raw.length && raw[i] !== '\n') i++; } else if (c === '[') depth++; else if (c === ']') depth--; }
  return depth === 0;
}
/** A FILE OF SETTINGS OF CODEX → [{ path, kind, value, raw }], each key by its whole name, and each heading (`kind` 'table'), for a table without a key says something too. `value`: a word or a switch; of anything else `raw` alone.
 *  Throws where the text is no such file, or is written in a way that is not followed here: what it sets is not known then, and that is said */
const HEADING_MAX = 2000, LONG_TEXT = /"{3}|'{3}/;
function configEntries(text) {
  const tk = tomlTokenize(text.replace(/^\uFEFF/, '')); if (tk.error) throw new Error(`not read as TOML, ${tk.error}`);
  const out = [], odd = (n, why) => { throw new Error(`not read as TOML, line ${n + 1}: ${why}`); }; let at = [], open = null;
  for (const t of tk.toks) {
    const line = tk.lines[t.n].replace(/\r$/, '');
    if (t.kind === 'table' || t.kind === 'aot') { if (line.length > HEADING_MAX) odd(t.n, 'its heading is longer than is read'); at = headingParts(line); out.push({ path: at, kind: 'table', value: null, raw: '' }); }
    else if (t.kind === 'opaque' && open) { open.raw.push(line.trim()); if (open.kind === 'array-open' && LONG_TEXT.test(line)) odd(t.n, 'a long text in a list'); }
    else if (t.kind === 'kv') {
      const raw = line.slice(t.eq + 1).trim(), word = t.value.raw || ''; let value = null; if (t.value.kind.startsWith('array') && LONG_TEXT.test(raw)) odd(t.n, 'a long text in a list');
      if (t.value.kind === 'string') { try { value = word[0] === '"' ? JSON.parse(word) : word.slice(1, -1); } catch { value = word.slice(1, -1); } } else if (t.value.kind === 'boolean') value = word === 'true';
      out.push(open = { path: [...at, ...t.keyParts], kind: t.value.kind, value, raw: [raw], n: t.n });
    }
  }
  for (const e of out) if (e.kind !== 'table') { e.raw = e.raw.join('\n'); if (['array-open', 'multiline-open'].includes(e.kind) && !ends(e.raw, e.kind)) odd(e.n, 'a value without an end'); delete e.n; }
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
 * @param {() => {root?: string, data?: string}} [o.house]   VibeSpace's own folder, and the one in it that it keeps everything in
 * @param {() => string} [o.cliVersion]  the version of Claude Code that runs here, '' where nobody knows it
 */
function create({ call, home = os.homedir, configDir = () => process.env.CLAUDE_CONFIG_DIR || '', codexHome = () => process.env.CODEX_HOME || '', codexSystem = '/etc/codex', cliVersion = () => '', house = () => ({}), now = Date.now, boundMs = BOUND_MS } = {}) {
  /** the reader's questions, asked of the pool until `until` */
  const filesUntil = (until) => {
    let bytes = 0;
    const ask = async (op, p, more = {}) => {
      const left = until - now();
      if (left < ASK_MIN_MS) throw Object.assign(new Error(`not answered within ${boundMs / 1000} s`), { code: 'LATE' });
      try { return await call(op, { path: p, ...more }, { timeoutMs: left }); }
      catch (e) { if (e && (e.safeFsTimeout || e.code === 'path-hung')) throw Object.assign(new Error(`not answered within ${boundMs / 1000} s`), { code: 'LATE' }); throw e; }   // (the pool's own word for a share that stands still)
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
  /** WHAT IS READ, FILE BY FILE, into one list `out` → { out, torn(file, error), done(): something was not read, one(file, more, of) → was it there, listed(folder) → its entries }: `of(text)` says what of its text goes along. Past the first
   *  FILES_MAX files, or folders, it is said once that there are more */
  function reading(files) {
    const out = [], torn = (file, e) => { if (!absent(e)) out.push({ file, error: `${e.code || 'not read'}: ${e.message}` }); }, done = () => out.some((x) => x.error); let seen = 0, dirs = 0;
    const one = async (file, more, of) => {
      if (seen > FILES_MAX) return true;
      try {
        const s = await files.stat(file); if (s.isDirectory) return false; if (!s.isFile) throw new Error('not a plain file');
        if (++seen > FILES_MAX) throw new Error(`there are more than ${FILES_MAX} such files`);
        if (s.size > RULES.SETTINGS_MAX_BYTES) throw new Error(`it holds ${s.size} bytes, more than is read of one file`);
        out.push({ file, ...more, ...of(await files.text(file)) }); return true;
      } catch (e) { torn(file, e); return !absent(e); }
    };
    // what stands beside a skill (its packages, a `.git`, the `.trash` of those that were switched off) is no skill
    const listed = async (d) => { if (++dirs > FILES_MAX) { if (dirs === FILES_MAX + 1) out.push({ file: d, error: `there are more than ${FILES_MAX} such folders` }); return []; } try { return (await files.list(d)).filter((e) => e.name !== 'node_modules' && !e.name.startsWith('.')); } catch (e) { torn(d, e); return []; } };
    return { out, torn, done, one, listed };
  }

  /** THE HEADS of the helpers, commands and skills under one `.claude` into `r` (reading), as deep as the program itself looks (code.claude.com/docs/en/sub-agents, /skills, read 2026-12-28): it scans `agents` «recursively», a command may stand
   *  in folders of folders, and a skill is `skills/<name>/SKILL.md`, in the home also `skills/synced/<name>/SKILL.md`. A skill with a `.claude-plugin/plugin.json` is a plugin of its own and brings the skills of its own `skills`.
   *  `whole`: a team's line, which ends at the first that was not read. `person`: the home's */
  async function headsUnder(dir, { out, done, one, listed }, { whole = false, person = false } = {}) {
    const enough = () => whole && done(), head = (f) => one(f, { kind: 'head' }, (text) => ({ text }));
    for (const sub of ['agents', 'commands']) {
      let deeper = false; const under = async (d, deep) => { for (const e of enough() ? [] : await listed(d)) { if (enough()) return; const f = path.join(d, e.name); if (!e.isDirectory) { if (e.name.endsWith('.md')) await head(f); } else if (deep < DEPTH_MAX) await under(f, deep + 1); else deeper = true; } };
      await under(path.join(dir, sub), 0); if (deeper) out.push({ file: path.join(dir, sub), error: 'its folders stand deeper than is read' });
    }
    const skills = async (d, first) => {
      for (const e of enough() ? [] : await listed(d)) {
        if (enough()) return; if (!e.isDirectory) continue; const f = path.join(d, e.name);
        if (first && e.name.toLowerCase() === 'synced') { if (person) await skills(f, false); continue; }
        await head(path.join(f, 'SKILL.md')); if (!first || enough()) continue;
        const n = out.length; if (!(await one(path.join(f, '.claude-plugin', 'plugin.json'), { kind: 'plugin', person }, () => ({})))) continue;
        if (whole && out[n] && !out[n].error) out.splice(n, 1); await skills(path.join(f, 'skills'), false);   // (a team's line goes by what the heads say)
      }
    };
    await skills(path.join(dir, 'skills'), true);
  }
  /** what stands beside the settings files of Claude Code → [{ file, kind, json | text } | { file, error }]. Ends at the first that was not read */
  async function besides(real, files, person) {
    const r = reading(files), { out, torn, done, one } = r;
    for (let d = real, inside = true; !done(); d = path.dirname(d)) {
      await one(path.join(d, '.mcp.json'), { kind: 'servers' }, json);
      if (inside && d !== person) await headsUnder(path.join(d, '.claude'), r, { whole: true });
      if (inside) try { await files.stat(path.join(d, '.git')); inside = false; } catch (e) { torn(path.join(d, '.git'), e); }
      if (path.dirname(d) === d) break;
    }
    return out;
  }
  /** the heads that count for a start in `real` (null: any folder): those of the folder and above it up to its repository's, and behind them the person's own in `mine` (null: they are not asked for), so that a slow home hides nothing of the
   *  folder → [{ file, kind, text } | { file, error }]. One that was not read hides no other */
  async function headsFor(real, files, person, mine) {
    const r = reading(files);
    for (let d = real; d; d = path.dirname(d)) {
      if (d !== person) await headsUnder(path.join(d, '.claude'), r);
      try { await files.stat(path.join(d, '.git')); break; } catch (e) { r.torn(path.join(d, '.git'), e); if (!absent(e)) break; }
      if (d === path.dirname(d)) break;
    }
    if (mine) await headsUnder(mine, r, { person: true }); return r.out;
  }

  /** the files of Codex, the weakest first → { configs, rules, hooks, root, main }. `real`: the folder (null: any) · `all`: those of its home and of an administrator too. `own`: the home of the account that pays, where it is not the hub's own login: its
   *  rules and hooks stand there apart, its config.toml is a link to the hub's (src/harnesses/codex.js seedDir) · null: nobody knows which account, so the home's rules and hooks are left out. Each of a folder's says of which (`dir`); `root`: where its project starts, by
   *  the marks the person's own file names (`project_root_markers`), else by `.git`, and a `.git` folder without a HEAD is none (the program's own way: rust-v0.177.3, discover_project_root). `main`: the main checkout,
   *  whose word of trust counts for its worktrees; asked for only where a folder has a file at all */
  async function codexFiles(real, files, { all = false, own } = {}) {
    const mine = own || codexHome() || path.join(home(), '.codex'), homeReal = await files.real(mine).catch(() => mine), configs = reading(files), rules = reading(files), hooks = reading(files), torn = () => [configs, rules, hooks].some((x) => x.done());
    const config = (file, more) => configs.one(file, more, (text) => ({ entries: configEntries(text) })), from = async (at, more) => {
      const conf = path.join(at, 'config.toml'); await config(own && at === mine ? await files.real(conf).catch(() => conf) : conf, more); if (own === null && at === mine) return;
      await hooks.one(path.join(at, 'hooks.json'), more, json);
      const dir = path.join(at, 'rules'); let names = []; try { names = (await files.names(dir)).filter((n) => n.endsWith('.rules')).sort(); } catch (e) { rules.torn(dir, e); }
      for (const n of names) await rules.one(path.join(dir, n), more, (text) => ({ text, got: UN.codexRules(text) }));   // (each where it was read: the hub goes on between two of them)
    };
    if (all) { await from(codexSystem, { base: 'system' }); await from(mine, { base: 'home' }); }
    const named = configs.out.flatMap((c) => c.entries || []).filter((e) => e.path.length === 1 && e.path[0] === 'project_root_markers').pop(); let marks = ['.git'];
    if (named) { try { const l = JSON.parse(named.raw.replace(/#[^\n]*/g, '').replace(/,\s*\]/, ']')); if (Array.isArray(l) && l.every((x) => typeof x === 'string')) marks = l; } catch { /* as if none were named */ } }
    const marked = async (d) => { for (const m of marks) { const f = path.join(d, m); try { const s = await files.stat(f); if (m === '.git' && s.isDirectory) await files.stat(path.join(f, 'HEAD')); return true; } catch (e) { if (!absent(e)) { configs.torn(f, e); return null; } } } return false; };
    let chain = [], root = null;
    for (let d = real; d && marks.length; d = path.dirname(d)) { chain.unshift(d); const is = await marked(d); if (is) root = d; if (is !== false || path.dirname(d) === d) break; }
    if (real && !root) { chain = [real]; root = real; }
    for (const d of real ? chain : []) {
      if (torn() && !all) break;   // (the mark of a folder that was not read whole is none; who answers there is said as far as it was read)
      const at = path.join(d, '.codex'); if (at !== mine && at !== homeReal) await from(at, { base: 'folder', dir: d });   // (opened in the home folder: its .codex is the person's own)
    }
    if (all) { await config(path.join(codexSystem, 'managed_config.toml'), { base: 'admin' }); await config(path.join(codexSystem, 'requirements.toml'), { base: 'admin' }); }   // (over every other file; the second sets bounds, and may bring hooks)
    let main = null; if (all && real && [configs, rules, hooks].some((x) => x.out.some((f) => f.base === 'folder'))) { try { main = ((await repoOf(real, files)) || {}).main || null; } catch (e) { configs.torn(path.join(real, '.git'), e); } }
    return { configs: configs.out, rules: rules.out, hooks: hooks.out, root, main };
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
   * WHO ANSWERS IN THE PERSON'S PLACE where this agent starts → { agent, how, folder, allows, may, narrow, unread, idle } (src/unasked.js), never throws. `how`: 'read' · 'unread', some of it was not · 'skips' | 'own', the program's own way of asking
   * (`asks` of its capability row) · 'elsewhere', another machine · 'nowhere', the folder is not known · 'unknown', a program whose files nobody reads here. `folder` null: every folder, so the home's files and an administrator's alone; '': nobody knows which. `mode`: the one it starts in
   * `own`: { dir, show }, the home of the account that pays, whose files are named by `show`, or null: nobody knows which account it is (`noHome` of the answer) · undefined: the hub's own login · `heads` false: the home's skills were told already, null: no skill, command or helper is read at all (a start waits for the look: src/server/asks-said.js rulesFor) · `brought`: how the chat was
   * opened (src/server/folder-door.js): 'without' what the folder brings, so nothing of it counts, or 'with' it, which is its trust · `reviewed`: the start names the person as the one Codex asks (a key's: src/adapters/codex.js) · `each`: it asks at each step, also where a file allows it (src/server/asks-said.js rulesFor)
   */
  async function answersOf(agent, folder = null, { mode = null, elsewhere = false, own, heads = true, brought = null, reviewed = false, each = false } = {}) {
    const said = (how, more = {}) => ({ agent, how, folder, allows: [], may: [], narrow: [], unread: [], idle: [], ...more }), asks = (capsOf(agent).asks || {}).by;
    if (['skips', 'own'].includes(asks)) return said(asks);
    if (asks !== 'files') return said('unknown');
    if (elsewhere) return said('elsewhere');
    if (folder === '') return said('nowhere');
    const files = filesUntil(now() + boundMs); let real = null;
    try { real = folder ? await files.real(folder) : null; } catch (e) { return said('unread', { unread: [{ file: folder, why: `the folder could not be read (${e.code || 'error'})` }] }); }
    try {
      let got = null;
      if (sourceOf(agent) === 'config-read') {
        const f = await codexFiles(real, files, { all: true, own: own ? own.dir : own }), dirs = own ? [own.dir, await files.real(own.dir).catch(() => own.dir)] : [];
        const as = (x) => { const d = dirs.find((y) => x.file.startsWith(y + path.sep)); return d ? { ...x, file: own.show + x.file.slice(d.length) } : x; }; got = UN.codexAnswers(f, { root: f.root, main: f.main, trusts: brought === 'with', without: brought === 'without', reviewed });
        for (const k of ['allows', 'may', 'narrow', 'unread']) got[k] = got[k].map(as); if (own === null) got.noHome = true;
      }
      else {
        const left = brought === 'without', layers = (await RULES.readClaudeLayers({ cwd: real || '', home: home(), configDir: configDir(), files })).filter((l) => !left || !['projectSettings', 'localSettings'].includes(l.layer)), found = heads === null ? [] : await headsFor(left ? null : real, files, await files.real(home()).catch(() => home()), heads ? configDir() || path.join(home(), '.claude') : null);
        got = UN.claudeAnswers({ layers, heads: found.map((f) => (f.error ? f : f.kind === 'plugin' ? { file: f.file, plugin: true, ...(f.person ? {} : { trust: true }) } : { file: f.file, entries: TL.headEntries(f.text) })) }, { mode, version: cliVersion(), each });
      }
      return said(got.unread.length || got.noHome ? 'unread' : 'read', { folder: real, ...got });
    } catch (e) { return said('unread', { folder: real, unread: [{ file: real || home(), why: `the settings could not be read (${e.code || 'error'})` }] }); }
  }
  /** the biggest file of its own that Claude Code's word of trust is looked for in; it holds much else */
  const OWN_FILE_MAX = 8 << 20;
  /** has the person told Claude Code that they trust this folder → true · false · null: nobody knows. In a repository the word is for its main checkout, outside of one for the folder or one above it; the home folder's is never written down (the manual's
   *  «Project allow rules and workspace trust») */
  async function claudeTrusts(real, root) {
    let own = null; const dir = configDir(), h = home();
    try { own = JSON.parse((await call('readText', { path: path.join(dir || h, '.claude.json'), maxSize: OWN_FILE_MAX }, { timeoutMs: boundMs })).content); } catch (e) { return absent(e) ? false : null; }
    const of = own && typeof own.projects === 'object' && own.projects ? own.projects : {}, yes = (d) => Object.hasOwn(of, d) && !!of[d] && of[d].hasTrustDialogAccepted === true;
    if (root) return yes(root);
    for (let d = real; ; d = path.dirname(d)) { if (d !== h && yes(d)) return true; if (path.dirname(d) === d) return false; }
  }
  /**
   * WHAT THE FOLDER RUNS OR ALLOWS BY ITSELF where a chat of this agent starts in it and nobody has been asked (src/folder-brings.js; rows B-f1e6 / B-d4c0) → { agent, folder, home, root, rows, unread, trusted, fences, dirs? }, never throws; null: that
   * agent's files are not read here. `folder` comes back REAL, `root`: its repository's main checkout (its own top where no repository answers for it), null outside of one. `trusted`: the program's own word about it, true · false (it was asked, and the
   * answer was no: Codex alone says that) · null, nobody has said or it is not known. `fences`: what the folder holds back (src/folder-brings.js claudeFences) · `dirs`: Codex alone, the names its word of trust is kept by: the folder, its project's, the main checkout
   * `lost`: reading ended before it was known which repository the folder stands in, so no answer about it can be looked up by this ·
   * `wordIn`: the file that holds the program's word, as it is shown · `wordUnread`: Codex alone, a list of the person's or of an administrator's could not be read, so nobody knows its word
   */
  const tilde = (file) => { const h = home(); return h && file.startsWith(h + path.sep) ? '~' + file.slice(h.length) : file; };
  const NO_FENCES = Object.freeze({ deny: [], ask: [], permissions: {}, unread: [] });   // (where the folder itself did not answer, it is named there: nobody knows what it holds back, so no chat starts without its files)
  async function bringsOf(agent, folder, { trusted = false } = {}) {   // (`trusted`: with what counts only behind a yes to the program's own question, for whoever is asked that one: the program has no yes there, so its list is not read)
    const source = sourceOf(agent); if (!['settings-files', 'config-read'].includes(source)) return null;
    const files = filesUntil(now() + boundMs), said = (more) => ({ agent, folder, home: mine, root: null, rows: [], unread: [], trusted: null, fences: NO_FENCES, ...more }); let real = null, mine = home();
    try { real = await files.real(folder); } catch (e) { return said({ lost: true, unread: [{ file: folder, why: `the folder could not be read (${e.code || 'error'})` }], fences: { ...NO_FENCES, unread: [folder] } }); }
    try {
      mine = await files.real(mine).catch(() => mine); if (real === mine) return said({ folder: real });   // (the home folder brings nothing of a stranger's: what stands there is the person's own)
      const repo = await repoOf(real, files), top = repo ? repo.top : real, main = repo ? repo.main || repo.top : null, root = main === mine ? null : main;   // (a home that is a repository of its own stands for nothing below it)
      if (source === 'config-read') {
        const f = await codexFiles(real, files, { all: true }), at = [real, f.root, main], word = UN.codexTrust(f.configs)(at), its = f.configs.filter((c) => UN.codexTrust([c])(at) !== undefined).pop(), lists = [codexHome() || path.join(home(), '.codex'), codexSystem];
        return said({ folder: real, root, dirs: [...new Set(at.filter((d) => d && d !== mine))], ...BR.codexBrings(f), trusted: word === 'trusted' ? true : word === 'untrusted' ? false : null, wordUnread: f.configs.some((c) => !!c.error && lists.some((d) => c.file.startsWith(d + path.sep))), ...(its ? { wordIn: tilde(its.file) } : {}) });
      }
      const layers = await RULES.readClaudeLayers({ cwd: real, home: home(), configDir: configDir(), files }), person = (layers.find((l) => l.layer === 'userSettings') || {}).file || null, r = reading(files);
      for (let d = real, inside = true, up = null; d; d = up === d ? null : up) {   // (the servers of every folder above it count, past a repository's own as well; skills, commands and helpers up to that: as `besides` reads them)
        if (d !== mine) { await r.one(path.join(d, '.mcp.json'), { kind: 'servers' }, json); if (inside) await headsUnder(path.join(d, '.claude'), r); }
        if (repo && d === top) inside = false; up = path.dirname(d);
      }
      const got = BR.claudeBrings({ layers, files: r.out, person, cwd: real, trusted });
      return said({ folder: real, root, ...got, fences: BR.claudeFences({ layers, person, cwd: real }), trusted: !trusted && BR.asks(got) && (await claudeTrusts(real, main)) ? true : null, wordIn: tilde(path.join(configDir() || home(), '.claude.json')) });
    } catch (e) { return said({ lost: true, folder: real, unread: [{ file: real, why: `the settings could not be read (${e.code || 'error'})` }], fences: { ...NO_FENCES, unread: [real] } }); }
  }
  /** …and where it stands alone → { folder, home, root } as above, null where that did not answer */
  async function placeOf(folder) {
    const files = filesUntil(now() + boundMs); try { const real = await files.real(folder), mine = await files.real(home()).catch(() => home()), repo = await repoOf(real, files), main = repo ? repo.main || repo.top : null; return { folder: real, home: mine, root: main === mine ? null : main }; } catch { return null; }
  }
  /** DOES A RULE IN THE FILES THAT COUNT FOR A CONVERSATION OF `agent` IN `folder` ASK ABOUT THIS STEP, OR KEEP IT OUT (row B-5418, src/team-approval.js `ruled`; the step and its reading: src/ask-first.js) → true · false · null: not known, for a program whose files nobody reads
   *  here and where one of them was not read. What a folder brings counts whether or not it is trusted: a rule that only asks gives nothing. `own`: as for answersOf. Never throws */
  async function asksFirst(agent, folder, step, { own } = {}) {
    const source = sourceOf(agent); if (!folder || !['settings-files', 'config-read'].includes(source) || own === null) return null;
    try {
      const files = filesUntil(now() + boundMs), real = await files.real(folder);
      if (source === 'config-read') { const f = await codexFiles(real, files, { all: true, own: own ? own.dir : own }); return [f.rules, f.configs].some((l) => l.some((x) => x.error)) ? null : AF.codexAsks(f.rules, step); }
      const layers = await RULES.readClaudeLayers({ cwd: real, home: home(), configDir: configDir(), files }), perm = (x, k) => { const p = x && x.permissions; return p && Array.isArray(p[k]) ? p[k] : []; };
      const rules = layers.flatMap((l) => [l, ...(l.dropIns || [])]).flatMap((x) => [...perm(x.settings, 'ask'), ...perm(x.settings, 'deny')]), said = AF.claudeAsks(rules, step);
      return said !== false ? said : layers.some((l) => l.error || l.unread || l.dropInsUnread || l.dropInsLeft) ? null : false;
    } catch { return null; }
  }
  /** …AND WHAT DOES THAT STEP TOUCH (row B-5418, 主开发 r19983 and r19988; the words of its line: src/step-paths.js) → { guarded: it names, or one of its paths is or lies in, something that says what runs or what is allowed (src/team-approval.js GUARDED, PLACES, and VibeSpace's own folder) · null: not all of it could be looked up, known: where its program stopped is a path that can be looked up at all }. `named`: the paths that its program says it stopped for.
   *  A path is what the disk says it is: links are followed, «..» goes up from where a link leads, and what is not there yet ends where its folder does. Each step of the way counts, also the one that a link leads away from. Within the folder the names from there on count: a folder of one's own may lie under a `.claude`. One that is such a thing itself, lies in a .git or a .ssh, or in one of those places, is guarded as a whole.
   *  A path that its program stopped for is a whole one; a pattern it hands on as it is written, and says that it cannot tell: that is known only where something bears that very name. One that holds something of the kind, or all of the folder, is taken for it. A tool that only reads takes nothing away and writes nothing: for it the names count, and what VibeSpace keeps.
   *  `MOST` looks at the most. Of a longer line, a message or a text that is written into a file, the words go first that begin with nothing that lies in the folder: no link stands there, and the text was read for its names. Never throws */
  async function touches(folder, step, { named = [] } = {}) {
    const files = filesUntil(now() + boundMs), line = SP.ofStep(step), reads = TA.READS.includes(step && step.tool), under = (top, p) => !!top && `${p}/`.toLowerCase().startsWith(`${top === '/' ? '' : top}/`.toLowerCase());
    const partsOf = (p) => String(p || '').split('/').filter((x) => x && x !== '.'), names = (...own) => TA.guarded(SP.namesIn(own.filter(Boolean).reduce((t, f) => t.split(f).join(' '), line.text))) || line.patterns.some((re) => TA.GUARDED.some((g) => re.test(g)));
    const places = [...TA.PLACES.home.map((x) => path.join(home(), x)), ...TA.PLACES.root], ours = { root: house().root ? [house().root] : [], data: house().data ? [house().data] : [] };
    const stands = (f) => TA.guarded(partsOf(f).slice(-1)) || partsOf(f).some((x) => ['.git', '.ssh'].includes(x.toLowerCase())) || [...places, ...ours.data].some((x) => under(x, f));
    let base, mine; try { base = await files.real(folder); mine = await files.real(home()).catch(() => home()); for (const l of Object.values(ours)) for (const d of [...l]) l.push(await files.real(d).catch(() => d)); } catch { return { guarded: names(folder) || stands(String(folder || '')) ? true : null, known: false }; }
    if (mine !== home()) places.push(...TA.PLACES.home.map((x) => path.join(mine, x)));
    named = [...new Set([...named, ...line.whole.map((w) => (w.startsWith('~') ? w : path.resolve(base, w)))])];   // (a tool that reads is handed its path itself)
    const whole = (w) => w.startsWith('/') || w === '~' || w.startsWith('~/'), from = new Set([base]); let known = named.every(whole);
    if (stands(folder) || stands(base) || names(folder, base) || line.words.some((w) => !whole(w) && TA.guarded(partsOf(w)))) return { guarded: true, known };
    for (const n of named) { const to = path.resolve(n), w = line.words.map((x) => path.normalize(x).replace(/\/+$/, '')).find((x) => x && !whole(x) && !x.startsWith('.') && to.endsWith(`/${x}`)); if (w) from.add(to.slice(0, -w.length - 1)); }   // (its shell may stand in another folder than the one it began in: the word that the path was made of says where)
    const none = (e) => absent(e) || (!!e && e.code === 'ENAMETOOLONG'), there = async (d) => { try { return await files.names(d); } catch (e) { if (none(e)) return []; throw e; } };   // (a message is one word of its line: nothing bears a name of that length)
    /** is `at` such a thing. What the folder itself lies in says nothing of a path that only passes there: of one that ends there it does */
    const kept = (at, end = false) => (end || !(under(at, base) || under(at, String(folder)))) && (TA.guarded((under(base, at) ? path.relative(base, at) : at).split('/')) || ours.data.some((d) => under(d, at)) || (!reads && (places.some((x) => under(x, at)) || ours.root.some((d) => under(d, at) && !under(d, base)))));
    const real = async (p, start) => {
      let at = whole(p) ? '/' : start, is = true;
      for (const c of partsOf(p === '~' || p.startsWith('~/') ? path.join(mine, p.slice(1)) : p)) { if (c === '..') { at = path.dirname(at); is = true; continue; } at = path.join(at, c); if (kept(at)) return { at, kept: true }; if (is) try { at = await files.real(at); } catch (e) { if (!none(e)) throw e; is = false; } if (kept(at)) return { at, kept: true }; }
      return { at, is, kept: kept(at, true) };
    };
    let words = line.words.filter((w) => !named.includes(w)), missed = false;
    if (words.length > MOST) { const lies = new Set(); try { for (const d of from) for (const n of await there(d)) lies.add(n.toLowerCase()); } catch { return { guarded: null, known }; } words = words.filter((w) => whole(w) || partsOf(w).includes('..') || lies.has(String(partsOf(w)[0]).toLowerCase())); if (words.length > MOST) return { guarded: null, known }; }
    for (const p of [...named, ...words]) for (const start of whole(p) ? [base] : from) try {
      const to = await real(p, start); if (to.kept) return { guarded: true, known }; if (!named.includes(p)) continue; if (!to.is && /[*?[\]]/.test(p)) known = false;
      if (ours.data.some((x) => under(to.at, x)) || (!reads && (under(to.at, base) || [...places, ...ours.root].some((x) => under(to.at, x)) || (to.is && TA.guarded(await there(to.at)))))) return { guarded: true, known };
    } catch { missed = true; }
    return { guarded: missed ? null : false, known };
  }
  return { lineOf, answersOf, bringsOf, placeOf, asksFirst, touches };
}

module.exports = { create, digest, configEntries, BOUND_MS, BYTES_MAX, FILES_MAX };
