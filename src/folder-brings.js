'use strict';
// WHAT A FOLDER RUNS OR ALLOWS BY ITSELF, and whether it is known here (rows B-f1e6 / B-d4c0, 主开发 r18830 / r18836, lane bl-tests-chrome). PURE: who reads the files is src/server/team-line-read.js bringsOf, who keeps the folders
// src/server/folder-known.js, where a start asks src/server/folder-door.js.
//
// A program started for a chat has no terminal to ask in, so it takes a folder's own files as they are (Claude Code's manual, permissions, «What runs before you trust a folder», read 2026-12-28). What it takes there without
// anybody's word:
//   Claude Code   the hooks, the `env` and the helper commands of the folder's settings files, the servers of its `.mcp.json`, and what a skill or a command brings in its head (hooks, `allowed-tools`). The rules of settings.local.json as well: it is
//                 taken for the person's own. NOT the allow rules of settings.json, a hook or a server in the head of a helper, a plugin of the folder's own: those wait for its trust
//   Codex         nothing of `.codex`, until somebody trusted the folder: then its config.toml, its rules and its hooks count, and the rules that hold a command back are among them
// NAMES ALONE. A command, a value of a variable, the text of a rule may be somebody's secret: a hook is told by its event, a server by its name, a variable by its name.
const TL = require('./team-line.js');
const UN = require('./unasked.js');

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v : []);
/** the commands a settings file of Claude Code names for its own errands. (`statusLine` draws a terminal's last line: no chat runs it) */
const HELPERS = Object.freeze(['apiKeyHelper', 'awsAuthRefresh', 'awsCredentialExport', 'gcpAuthRefresh', 'otelHeadersHelper', 'fileSuggestion']);
/** …and its keys that run nothing and allow nothing where nobody trusted the folder, beside those of TL.NO_RIGHT. Any other one counts, one that nobody here knows too */
const QUIET = Object.freeze(['permissions', 'hooks', 'env', 'enableAllProjectMcpServers', 'enabledMcpjsonServers', 'disabledMcpjsonServers', 'extraKnownMarketplaces', 'disableAllHooks', 'statusLine', 'subagentStatusLine', 'respectGitignore', 'plansDirectory',
  'claudeMdExcludes', 'includeGitInstructions', 'prefersReducedMotion', 'showTurnDuration', 'spinnerVerbs', 'terminalProgressBarEnabled', 'fallbackModel', 'fastMode', 'minimumVersion', 'defaultShell', 'autoMemoryEnabled', 'showThinkingSummaries']);
/** …and those of them that count once the program trusts the folder: a command for its last line, sources of plugins, a word for every server of the folder */
const BY_TRUST = Object.freeze(['statusLine', 'subagentStatusLine', 'extraKnownMarketplaces', 'enableAllProjectMcpServers']);
/** the modes a folder's file may pick that ask less than the default */
const WIDER_MODES = Object.freeze(['acceptEdits', 'bypassPermissions']);
/** a file the program itself passes over is no news: it is no JSON, no plain file, or not ours to read. Whatever else was not read may say something */
const PASSED_OVER = /not valid JSON|not a plain file|EACCES|EPERM|no object/;

/** the rows, by kind → [{ of, names, n, files }] in the order below. `n`: how many there are, more than are named */
const ORDER = Object.freeze(['hook', 'server', 'above', 'env', 'helper', 'skill', 'agent', 'rule', 'mode', 'folder', 'setting', 'limit']);
/** SKILLS AND HELPERS ARE TOLD IN THE ORDER OF THEIR NAMES (r19562). They are found in that of whoever listed the folder, here the names', on another machine its disk's: the same folder read two ways, by the disk it lay on */
const BY_NAME = Object.freeze(['skill', 'agent']), byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function gather() {
  const by = new Map(), unread = [];
  return {
    note(of, file, names, n = names.length) { if (!n) return; const r = by.get(of) || { of, names: [], n: 0, files: [] }; by.set(of, r); const fresh = names.filter((x) => !r.names.includes(x)); r.names.push(...fresh); r.n += names.length ? fresh.length : n; if (!r.files.includes(file)) r.files.push(file); },
    miss(file, why) { if (!PASSED_OVER.test(String(why)) && !unread.some((x) => x.file === file)) unread.push({ file, why: String(why) }); },
    done: () => { for (const r of BY_NAME.map((of) => by.get(of))) if (r) { r.names.sort(byName); r.files.sort(byName); } return { rows: ORDER.flatMap((of) => (of === 'above' ? [...by].filter(([k]) => k.startsWith('above ')).map(([, r]) => ({ ...r, of })) : [by.get(of)])).filter(Boolean), unread }; },
  };
}

/** CLAUDE CODE. `layers`: src/server/permission-rules.js readClaudeLayers · `files`: [{ file, kind: 'servers', json } | { file, kind: 'head', text } | { file, error }] of the folder and above it up to its repository's · `person`: the home's own settings file · `cwd`: the folder; a server's file further up is named with it · `trusted`: what a yes to the program's own question lets in as well (the allow rules and further folders of settings.json, BY_TRUST, hooks and servers of a helper), for whoever is asked just that */
function claudeBrings({ layers = [], files = [], person = null, cwd = null, trusted = false }) {
  const g = gather();
  for (const l of list(layers)) {
    if (!['projectSettings', 'localSettings'].includes(l.layer) || l.file === person) continue;
    if (l.error) { if (l.unread) g.miss(l.file, l.error); continue; } if (!l.present || !isObj(l.settings)) continue;
    const s = l.settings, perm = isObj(s.permissions) ? s.permissions : {}, f = l.file, its = l.layer === 'localSettings';
    if (isObj(s.hooks)) g.note('hook', f, Object.keys(s.hooks).filter((k) => list(s.hooks[k]).length));
    if (isObj(s.env)) g.note('env', f, Object.keys(s.env));
    g.note('helper', f, HELPERS.filter((k) => s[k]));
    if (its || trusted) { g.note('rule', f, [], list(perm.allow).length); g.note('folder', f, [], list(perm.additionalDirectories).length); }
    if (WIDER_MODES.includes(perm.defaultMode)) g.note('mode', f, [perm.defaultMode]);
    g.note('setting', f, Object.keys(s).filter((k) => (!QUIET.includes(k) || (trusted && BY_TRUST.includes(k) && s[k])) && !HELPERS.includes(k) && !TL.NO_RIGHT.includes(k)));
  }
  for (const x of list(files).filter((f) => f.error).sort((a, b) => byName(String(a.file), String(b.file)))) g.miss(x.file, x.error);
  for (const x of list(files)) {
    if (x.error) continue;
    if (x.kind === 'servers') { if (isObj(x.json) && isObj(x.json.mcpServers)) g.note(!cwd || /^[\\/]?\.mcp\.json$/.test(String(x.file).slice(String(cwd).length)) ? 'server' : `above ${x.file}`, x.file, Object.keys(x.json.mcpServers)); continue; }
    if (x.kind !== 'head') continue;
    const at = String(x.file).split(/[\\/]/), helper = at.lastIndexOf('agents') > Math.max(at.lastIndexOf('skills'), at.lastIndexOf('commands')), name = at[at.length - 1] === 'SKILL.md' ? at[at.length - 2] : at[at.length - 1].replace(/\.md$/, ''), keys = TL.headFacts(x.text).names;
    if (keys.some((k) => (helper && !trusted ? !['hooks', 'mcpServers'].includes(k) : true))) g.note(helper ? 'agent' : 'skill', x.file, [name]);
  }
  return g.done();
}
/** …a rule about files by the place it is meant for: `/src/**` in a folder's file stands for the folder the chat runs in, and would stand for another one where the start's own words hold it (the manual's «Where a pattern anchors»). `//` is the machine's own root.
 *  Named a second time for the worktrees that Claude Code makes below that folder: a chat that is started in one, or goes back into one, runs there */
const FILE_RULE = /^(Read|Edit|Write|MultiEdit|NotebookEdit|NotebookRead|Glob|Grep)\((\/(?!\/)[\s\S]*)\)$/, TREES = '/.claude/worktrees/*';
const inPlace = (rule, cwd) => { const m = cwd ? FILE_RULE.exec(rule) : null, at = m ? `/${String(cwd).replace(/\/+$/, '').replace(/[\\*?[\]]/g, '\\$&')}` : ''; return m ? [`${m[1]}(${at}${m[2]})`, `${m[1]}(${at}${TREES}${m[2]})`] : [rule]; };
/** the modes in which a chat asks, the one that does the least by itself first */
const NARROW = Object.freeze(['dontAsk', 'plan', 'default', 'acceptEdits', 'auto', 'bypassPermissions']), modeIn = (l) => { const m = l && isObj(l.settings) && isObj(l.settings.permissions) ? l.settings.permissions.defaultMode : null; return m === 'manual' ? 'default' : typeof m === 'string' ? m : null; };
/**
 * WHAT THE FOLDER HOLDS BACK, to be handed to a start in `cwd` that leaves its files out, so that the chat may never do more than with them → { deny: [text], ask: [text], permissions: {…}, unread: [file] }
 * `permissions`: the mode its files pick where that one does less by itself than the person's own, and its switches against a mode · `unread`: a file of it that was not read, so nobody knows what else it holds back
 */
function claudeFences({ layers = [], person = null, cwd = null }) {
  const out = { deny: [], ask: [], permissions: {}, unread: [] }; let mode = null;
  for (const l of list(layers)) {
    if (!['projectSettings', 'localSettings'].includes(l.layer) || l.file === person) continue;
    if (l.error && l.unread && !PASSED_OVER.test(String(l.error))) out.unread.push(l.file);
    if (!l.present || !isObj(l.settings) || !isObj(l.settings.permissions)) continue;
    const P = l.settings.permissions; for (const k of ['deny', 'ask']) for (const x of list(P[k])) if (typeof x === 'string' && x) for (const r of inPlace(x, cwd)) if (!out[k].includes(r)) out[k].push(r);
    if (NARROW.indexOf(modeIn(l)) >= 0 && NARROW.indexOf(modeIn(l)) < 4) mode = modeIn(l);   // (the nearer file has its say; the last two are taken from no file of a folder)
    for (const k of ['disableBypassPermissionsMode', 'disableAutoMode']) if (P[k] === 'disable') out.permissions[k] = 'disable';
  }
  const own = modeIn(list(layers).find((l) => l.layer === 'userSettings')) || 'default'; if (mode && NARROW.indexOf(mode) < NARROW.indexOf(own)) out.permissions.defaultMode = mode;
  return out;
}

/** CODEX. `configs`, `rules`, `hooks`: the folder's own files as src/server/team-line-read.js codexFiles reads them */
function codexBrings({ configs = [], rules = [], hooks = [] }) {
  const g = gather(), own = (l) => list(l).filter((x) => x.base === 'folder' || !x.base);
  for (const c of own(configs)) {
    if (c.error) { g.miss(c.file, c.error); continue; } const at = (head) => [...new Set(list(c.entries).filter((e) => e.path[0] === head && e.path.length > 1 && e.path[1] !== 'state').map((e) => e.path[1]))];
    g.note('hook', c.file, at('hooks')); g.note('server', c.file, at('mcp_servers')); g.note('env', c.file, at('shell_environment_policy').length ? ['shell_environment_policy'] : []);
    g.note('setting', c.file, [...new Set(list(c.entries).map((e) => e.path[0]))].filter((k) => k && !['hooks', 'mcp_servers', 'shell_environment_policy'].includes(k) && !TL.NO_RIGHT_CODEX.includes(k)));
  }
  for (const f of own(rules)) { if (f.error) { g.miss(f.file, f.error); continue; } const r = f.got || UN.codexRules(f.text), lets = r.rules.filter((x) => ['allow', 'network allow'].includes(x.decision)).length; g.note('rule', f.file, [], lets + (r.odd ? 1 : 0)); g.note('limit', f.file, [], r.rules.length - lets); }
  for (const h of own(hooks)) { if (h.error) { g.miss(h.file, h.error); continue; } const on = isObj(h.json) && isObj(h.json.hooks) ? h.json.hooks : {}; g.note('hook', h.file, Object.keys(on).filter((k) => list(on[k]).length)); }
  return g.done();
}

// ── is it known here ──
const under = (dir, p, sep) => dir !== p && p.startsWith(dir.endsWith(sep) ? dir : dir + sep);
/** DOES A FOLDER THAT IS KNOWN STAND FOR THIS ONE. The programs count so (the manual's «Project allow rules and workspace trust»): in a repository a yes is for its root, its linked worktrees with it, and a repository nested inside is another one;
 *  outside of one it is for the folder and for what lies below it, up to the next repository. The home folder, and what lies above it, never stands for what is below.
 *  THAT A CONVERSATION RAN THERE (`below` false) is less than a yes: outside of a repository it is about that very folder, for a chat once opened in the folder of downloads says nothing of what is unpacked there later. `row`: { dir, top? }, `top`: it is a repository's own folder, so it stands for no other one that lies round it · `place`: { folder, named?, root }, `root`: its repository's main checkout, null outside of one · `home` */
function covers(row, { folder, named = null, root = null }, home, sep = '/', below = true) {
  const d = row.dir; if (typeof d !== 'string' || !d) return false;
  if (d === folder || d === root || (named && d === named)) return true;
  if (root) return row.top !== true && under(root, d, sep);   // (a conversation somewhere inside that repository)
  return below && d !== home && !under(d, home, sep) && (under(d, folder, sep) || (!!named && under(d, named, sep)));
}

// ── the words ──
const i18nKey = (s) => s;   // the extractor's marker for a declared human-visible string
const S = Object.freeze({
  hook: i18nKey('Hooks: {names}'), server: i18nKey('Servers: {names}'), above: i18nKey('Servers from {file}: {names}'), env: i18nKey('Environment variables: {names}'), helper: i18nKey('Helper commands: {names}'), skill: i18nKey('Skills and commands with hooks or rights of their own, which count when the agent uses them: {names}'),
  agent: i18nKey('Helpers with rights of their own: {names}'), rule: i18nKey('Rules that let something go on without asking you: {n}'), mode: i18nKey('A permission mode: {names}'), folder: i18nKey('Further folders it may work in: {n}'), setting: i18nKey('Other settings: {names}'),
  limit: i18nKey('Rules that hold a command back: {n}'), unread: i18nKey('Not looked at: {file}'),
});
const NAMES_MAX = 6, NAME_MAX = 60, FILES_NAMED = 3;
/** a stranger's word on one line of a dialog: no control sign, none that turns the text round, and an end */
const plain = (v, max = NAME_MAX) => { const w = String(v).replace(/[\p{C}\u2028\u2029]/gu, ''); return w.length > max ? `${w.slice(0, max - 1)}…` : w; };
/** a file as it is shown: from the folder on, or whole where it stands elsewhere */
const shown = (file, folder) => { const f = String(file), d = String(folder || ''); return plain(d && f.startsWith(d) && /[\\/]/.test(f[d.length] || '') ? f.slice(d.length + 1) : f, 200); };
/** WHAT IT BRINGS, IN LINES → [{ key, params, files?: [{ file, name }], more? }], the page fills them in its reader's language. `files`: where that stands, to be opened by whoever wants to see more than a name; `more` files beside those */
const linesOf = ({ rows = [], unread = [], folder = '' }) => [
  ...rows.map((r) => ({ key: S[r.of], params: r.names.length ? { names: { list: r.names.slice(0, NAMES_MAX).map((x) => plain(x)), more: Math.max(0, r.n - NAMES_MAX) }, ...(r.of === 'above' ? { file: plain(r.files[0], 200) } : {}) } : { n: r.n },
    ...(list(r.files).length ? { files: r.files.slice(0, FILES_NAMED).map((f) => ({ file: f, name: shown(f, folder) })), ...(r.files.length > FILES_NAMED ? { more: r.files.length - FILES_NAMED } : {}) } : {}) })),
  ...unread.slice(0, FILES_NAMED).map((u) => ({ key: S.unread, params: { file: plain(u.file, 200) } })),
];
/** is there anything to ask about? */
const asks = (b) => !!b && (list(b.rows).length > 0 || list(b.unread).length > 0);

module.exports = { claudeBrings, claudeFences, codexBrings, covers, linesOf, asks, plain, HELPERS, QUIET, WORDS: S, NAMES_MAX };
