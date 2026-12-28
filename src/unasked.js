'use strict';
// WHO ANSWERS IN THE PERSON'S PLACE (row B-36ef, 主开发 r18721 / r18726, lane bl-tests-chrome). PURE: who reads the files is src/server/team-line-read.js, who says it src/server/asks-said.js.
//
// A mode that asks first is a word given to the program at its start. The program's own files stand beside it, those of the folder, of the home and of an administrator, and they may answer before anybody is
// asked: a rule over every command, a hook, a program set as the reviewer. An automation key can be bound to «asks first»; the person who bound it reads that as «it asks». So a start by a key says what of
// those files answers instead. NOBODY IS REFUSED for it (r18726): a rule somebody pressed «Always allow» for and a hook that guards a folder are ordinary, and a file does not say what a hook answers.
//
// TWO GRADES, never one word for both:
//   allows  what the file says itself: a rule over a whole tool or over every command of it, Claude Code's sandbox that answers by itself, a rule of Codex that runs a command outside its sandbox, a reviewer
//           that is a program, a server of tools set to «approve». Told in the answer of the start, on the key's row, and once in the chat
//   may     what stands in front of a tool or of the asking: a hook, a plugin that may bring one, a skill or a helper with leave of its own. Told in the answer and on the key's own page, with the word «may»
//   (a narrow rule, one command, is a count by its file and no more)
// NOT LOOKED AT IS ITS OWN ANSWER, never «nothing»: another machine, a file that was not read, a program whose files nobody here reads. And a program that has no way to ask says that of itself (`asks` of its row in
// src/backend-caps.js), whatever its files hold.
//
// THE VENDORS' OWN WORDS, read 2026-12-28 (code.claude.com/docs/en/permissions, /settings, /hooks, /sandbox-setup; learn.chatgpt.com/docs/config-file, /agent-configuration/rules, /hooks; Codex's source at rust-v0.177.3):
//   Claude Code  rules of every level are added up; deny goes before ask before allow. «Bash(*) is equivalent to Bash». «mcp__server» and «mcp__server__*» are every tool of that server; an allow glob over tool
//                names («*», «B*», «mcp__*») «is skipped». The rules to allow of a folder's settings.json wait for the folder to be trusted, and a chat asks nobody whether it is; hooks do not wait. The file
//                settings.local.json stands at the repository's root. An administrator may let only their own rules or hooks count. A `PreToolUse` hook may answer «allow», a `PermissionRequest` hook answers in the person's place
//   Codex        a rule without a decision allows, and what it allows is run «outside the sandbox without prompting»; the strictest of those that match wins. The folder's files stand above the home's, the nearest first,
//                and count where the folder is trusted. A hook runs once the person has trusted it by its hash
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), list = (v) => (Array.isArray(v) ? v : []);
/** narrow rules, counted by their file */
const tally = () => { const of = new Map(); return { add: (file, n = 1) => { if (n) of.set(file, (of.get(file) || 0) + n); }, rows: () => [...of].map(([file, n]) => ({ file, n })) }; };
const own = (o, k) => isObj(o) && Object.prototype.hasOwnProperty.call(o, k);
/** VibeSpace's own hook, by the name of its file (src/harness-config.js HOOK_MARKER): it notes and it denies, it never answers «allow» */
const OUR_HOOK = 'vibespace-hook.mjs';

// ── the rules of Claude Code ──
/** a word that runs whatever stands behind it, so that a rule for it is a rule for every command. An interpreter of one language is none: that is one command, as somebody pressed it */
const RUNS_ALL = Object.freeze(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish', 'pwsh', 'powershell', 'cmd', 'cmd.exe', 'eval', 'sudo', 'env']);
const COMMANDS = Object.freeze(['Bash', 'PowerShell', 'Monitor']), EDITS = Object.freeze(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
/** tools that read, look up or plan. A rule over the whole of one is no leave to do something; and for a few of them no narrower rule can be written */
const QUIET = Object.freeze(['AskUserQuestion', 'BashOutput', 'EnterPlanMode', 'ExitPlanMode', 'Glob', 'Grep', 'KillBash', 'KillShell', 'LS', 'LSP', 'ListMcpResourcesTool', 'NotebookRead', 'Read', 'ReadMcpResourceTool', 'TaskCreate', 'TaskGet',
  'TaskList', 'TaskOutput', 'TaskStop', 'TaskUpdate', 'TodoRead', 'TodoWrite', 'ToolSearch', 'WebSearch']);
const STARS = /^[\s*:]*$/, EVERY_PATH = /^[~./\\*\s]*\*[~./\\*\s]*$/;

/** ONE RULE to allow → { of, tool, name? } where it covers a whole tool, or every command of it · null: a narrow one · undefined: the program does not take it. `of`: 'commands' | 'edits' | 'pages' | 'server' | 'tool' */
function wideRule(rule) {
  const m = /^([^()\s]+)(?:\(([\s\S]*)\))?$/.exec(String(rule || '').trim()); if (!m) return undefined;
  const tool = m[1], body = m[2] === undefined ? null : m[2].trim(), whole = body === null || STARS.test(body);
  if (tool.startsWith('mcp__')) {
    const [, server, ...rest] = tool.split('__'); if (!server || server.includes('*')) return undefined;
    return !rest.length || /^\*+$/.test(rest.join('__')) ? { of: 'server', tool: `mcp__${server}`, name: server } : null;
  }
  if (tool.includes('*')) return undefined;
  if (QUIET.includes(tool)) return null;
  if (COMMANDS.includes(tool)) return whole || runsAll(body) ? { of: 'commands', tool } : null;
  if (EDITS.includes(tool)) return whole || EVERY_PATH.test(body) ? { of: 'edits', tool } : null;
  if (tool === 'WebFetch') return whole || /^domain:\s*\*$/.test(body) ? { of: 'pages', tool } : null;
  return whole ? { of: 'tool', tool, name: tool } : null;
}
/** `bash:*`, `sudo *`, `sh -c *`: a word of RUNS_ALL, flags at the most, and then anything */
function runsAll(body) {
  const m = /^(.*?)(?::\*|\s*\*)$/.exec(body); if (!m) return false;
  const [head, ...flags] = m[1].trim().split(/\s+/); return RUNS_ALL.includes(head.split(/[\\/]/).pop().toLowerCase()) && flags.every((w) => w.startsWith('-'));
}
/** the rules in the head of a skill or a command (`allowed-tools`), which may stand in one line or under each other */
const rulesIn = (text) => String(text).match(/[A-Za-z_][\w-]*(?:\([^)\n]*\))?/g) || [];

/** the hooks of one settings object that stand in front of a tool or of the asking → [{ on }], ours left out */
function hooksIn(hooks) {
  const out = [];
  for (const event of ['PreToolUse', 'PermissionRequest']) for (const g of list(own(hooks, event) ? hooks[event] : [])) {
    if (list(g && g.hooks).some((h) => !(isObj(h) && [h.command, ...list(h.args)].some((w) => typeof w === 'string' && w.includes(OUR_HOOK))))) out.push({ on: event });
  }
  return out;
}

/**
 * CLAUDE CODE. `layers`: as src/server/permission-rules.js readClaudeLayers answers them, all of them. `heads`: the skills, commands and helpers of the folder, their heads taken apart ([{ file, entries: [{ key, text }] } | { file, error }]).
 * `mode`: the one it starts in. Where edits are not asked about anyway, a rule for edits is no news.
 * → { allows, may, narrow, unread }
 */
function claudeAnswers({ layers = [], heads = [] }, { mode = null } = {}) {
  const parts = [], unread = [], seen = new Set();
  for (const r of list(layers)) {
    for (const d of [...list(r.dropInsUnread), ...(r.unread ? [r] : [])]) unread.push({ file: d.file, why: d.error || 'not read' });
    for (const d of [...list(r.dropIns), ...(r.present && isObj(r.settings) ? [r] : [])]) if (!seen.has(d.file)) { seen.add(d.file); parts.push({ layer: r.layer, file: d.file, s: d.settings }); }   // (in the home folder itself the person's file stands in two places)
  }
  const theirs = parts.filter((p) => p.layer === 'policySettings'), only = (key) => theirs.some((p) => p.s[key] === true), last = (get) => parts.reduce((v, p) => { const x = get(p.s); return x === undefined ? v : { x, p }; }, null);
  const rules = only('allowManagedPermissionRulesOnly') ? theirs : parts, perm = (p, kind) => (isObj(p.s.permissions) ? list(p.s.permissions[kind]) : []).filter((x) => typeof x === 'string');
  // what is denied or asked about as a whole anywhere is not let through by a rule to allow
  const held = new Set(rules.flatMap((p) => [...perm(p, 'deny'), ...perm(p, 'ask')]).map(wideRule).filter(Boolean).map((w) => w.tool));
  const allows = [], may = [], narrow = tally();
  for (const p of rules) for (const rule of new Set(perm(p, 'allow'))) {
    const w = wideRule(rule); if (w === undefined) continue; if (!w) { narrow.add(p.file); continue; }
    if (held.has(w.tool) || (mode === 'acceptEdits' && w.of === 'edits')) continue;
    allows.push({ file: p.file, of: w.of, rule, ...(w.name ? { name: w.name } : {}), ...(p.layer === 'projectSettings' ? { trust: true } : {}) });
  }
  const box = (key) => last((s) => (isObj(s.sandbox) && typeof s.sandbox[key] === 'boolean' ? s.sandbox[key] : undefined)), auto = box('autoAllowBashIfSandboxed');
  if ((box('enabled') || {}).x === true && auto && auto.x === true) allows.push({ file: auto.p.file, of: 'sandboxed', rule: 'sandbox.autoAllowBashIfSandboxed' });
  const off = last((s) => (typeof s.disableAllHooks === 'boolean' ? s.disableAllHooks : undefined)), none = !!off && off.x === true, ofAdmin = only('allowManagedHooksOnly') || none;
  const hooked = none && off.p.layer === 'policySettings' ? [] : ofAdmin ? theirs : parts;   // (who switches hooks off in their own file does not switch off an administrator's)
  for (const p of hooked) for (const h of hooksIn(p.s.hooks)) if (!may.some((x) => x.file === p.file && x.on === h.on)) may.push({ file: p.file, by: 'hook', on: h.on });
  if (!ofAdmin) for (const p of parts) { const n = Object.values(isObj(p.s.enabledPlugins) ? p.s.enabledPlugins : {}).filter((v) => v === true || (Array.isArray(v) && v.length)).length; if (n) may.push({ file: p.file, by: 'plugins', n }); }
  for (const h of list(heads)) {
    if (h.error) { unread.push({ file: h.file, why: h.error }); continue; }
    for (const e of list(h.entries)) {
      const value = e.text.slice(e.text.indexOf(':') + 1);
      if (e.key === 'hooks') { if (!ofAdmin) may.push({ file: h.file, by: 'hook', on: 'hooks' }); }
      else if (e.key === 'allowed-tools') for (const rule of rulesIn(value)) { const w = wideRule(rule); if (w) { if (!held.has(w.tool)) may.push({ file: h.file, by: 'skill', on: rule }); } else if (w === null) narrow.add(h.file); }
      else if (e.key === 'permissionMode' && !['default', 'manual', 'plan', ''].includes(value.trim().replace(/^["']|["']$/g, ''))) may.push({ file: h.file, by: 'helper', on: value.trim().slice(0, 40) });
    }
  }
  return { allows, may, narrow: narrow.rows(), unread };
}

// ── the files of Codex ──
/** ONE FILE OF RULES (.rules: calls of `prefix_rule(pattern = […], decision = "…")`, in the language Starlark) → { rules: [{ text, decision, words }], odd }. `odd`: it holds something else than such calls, so what it lets through is not known whole */
function codexRules(text) {
  const src = String(text).replace(/^\uFEFF/, ''), rules = []; let at = 0, odd = false;
  /** past blank space and comments */
  const skip = () => { for (;;) { while (at < src.length && /[\s;]/.test(src[at])) at++; if (src[at] !== '#') return; while (at < src.length && src[at] !== '\n') at++; } };
  for (skip(); at < src.length; skip()) {
    const m = /^([A-Za-z_]\w*)\s*\(/.exec(src.slice(at, at + 80)); if (!m) { odd = true; break; }
    const from = at + m[0].length; let depth = 1, clean = '', i = from;
    for (; i < src.length && depth; i++) {
      const c = src[i];
      if (c === '"' || c === "'") { const q = src.startsWith(c.repeat(3), i) ? c.repeat(3) : c; let j = i + q.length; while (j < src.length && !src.startsWith(q, j)) j += src[j] === '\\' ? 2 : 1; clean += src.slice(i, Math.min(src.length, j + q.length)); i = j + q.length - 1; continue; }
      if (c === '#') { while (i < src.length && src[i] !== '\n') i++; clean += ' '; continue; }
      if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
      if (depth) clean += c;
    }
    if (depth) { odd = true; break; }
    at = i;
    if (m[1] !== 'prefix_rule') { if (m[1] !== 'network_rule') odd = true; else rules.push({ text: `${m[1]}(${clean.replace(/\s+/g, ' ').trim()})`, decision: 'network', words: [] }); continue; }
    const said = /(?:^|,)\s*decision\s*=\s*(["'])(\w+)\1/.exec(clean), odds = /(?:^|,)\s*decision\s*=/.test(clean) && !said, pat = /(?:^|,)\s*pattern\s*=\s*\[([\s\S]*)/.exec(clean);
    if (odds || !pat) odd = true;
    const words = []; if (pat) for (const w of pat[1].matchAll(/^\s*(["'])((?:\\.|(?!\1).)*)\1\s*,?|\s*(["'])((?:\\.|(?!\3).)*)\3\s*,?|(\])/g)) { if (w[5]) break; words.push(w[2] !== undefined ? w[2] : w[4]); }
    rules.push({ text: `${m[1]}(${clean.replace(/\s+/g, ' ').trim()})`, decision: said ? said[2] : odds ? 'unknown' : 'allow', words });
  }
  return { rules, odd };
}
/** a command of a rule as it is shown: its first two words, and never one that may be a secret */
const shownWords = (words) => { const w = list(words).slice(0, 2).map((x) => (/^[\w.@+/-]{1,24}$/.test(x) ? x : '…')); return (words.length > 2 && w[w.length - 1] !== '…' ? [...w, '…'] : w).join(' ') || '…'; };
const PRESSED = /[\\/]rules[\\/]default\.rules$/;   // where Codex writes «always allow» down for the person: one command each, as with a press in Claude Code

/**
 * CODEX. `configs`: [{ file, base: 'system' | 'home' | 'folder', entries: [{ path, kind, value }] } | { file, base, error }], the weakest first, so the folder's nearest last. `rules`: [{ file, base, text }], `hooks`: [{ file, base, json }], each
 * with `error` in the place of what was not read. `dirs`: the folder and its repository's root, whose word of trust stands in the person's own file.
 * → { allows, may, narrow, unread }
 */
function codexAnswers({ configs = [], rules = [], hooks = [] }, { dirs = [] } = {}) {
  const allows = [], may = [], unread = [], narrow = tally(), keep = (x) => { if (!x.error) return true; unread.push({ file: x.file, why: x.error }); return false; };
  const trustOf = (dir) => configs.filter((c) => c.base !== 'folder').flatMap((c) => list(c.entries)).reduce((v, e) => (e.path.length === 3 && e.path[0] === 'projects' && e.path[1] === dir && e.path[2] === 'trust_level' ? e.value : v), undefined);
  const word = dirs.map(trustOf).find((v) => v !== undefined), here = (x) => x.base !== 'folder' || word !== 'untrusted';   // a folder the person called untrusted: nothing of its .codex is read by the program
  const cs = configs.filter(here).filter(keep), last = new Map();
  for (const c of cs) for (const e of c.entries) {
    if (['mcp_servers', 'apps', 'hooks'].includes(e.path[0]) && e.path.length < 3 && e.path[1] !== 'state' && e.kind === 'inline-table') unread.push({ file: c.file, why: `${e.path.join('.')} stands in one line, which is not read here` });
    last.set(JSON.stringify(e.path), { ...e, file: c.file });
  }
  for (const e of last.values()) {
    const [head, name, key, , deep] = e.path;
    if (e.path.length === 1 && head === 'approvals_reviewer' && e.value !== 'user') allows.push({ file: e.file, of: 'reviewer', rule: 'approvals_reviewer' });
    if (!['mcp_servers', 'apps'].includes(head) || e.value !== 'approve') continue;
    if (e.path.length === 3 && key === 'default_tools_approval_mode') allows.push({ file: e.file, of: 'server', name, rule: 'default_tools_approval_mode' });
    if (e.path.length === 5 && key === 'tools' && deep === 'approval_mode') narrow.add(e.file);
  }
  for (const f of rules.filter(here).filter(keep)) {
    const read = codexRules(f.text), let1 = read.rules.filter((r) => r.decision === 'allow'), wide = f.base === 'home' && PRESSED.test(f.file) ? let1.filter((r) => r.words.length && RUNS_ALL.includes(r.words[0]) && r.words.slice(1).every((w) => w.startsWith('-'))) : let1;
    if (read.odd) unread.push({ file: f.file, why: 'it holds more than plain rules' });
    narrow.add(f.file, let1.length - wide.length);
    if (wide.length) allows.push({ file: f.file, of: 'outside', rule: 'prefix_rule', names: [...new Set(wide.map((r) => shownWords(r.words)))].slice(0, 3), n: wide.length });
  }
  const hook = (file, on) => { if (!may.some((x) => x.file === file && x.on === on)) may.push({ file, by: 'hook', on, trust: true }); };
  for (const c of cs) for (const on of ['PreToolUse', 'PermissionRequest']) {
    const at = c.entries.filter((e) => e.path[0] === 'hooks' && e.path[1] === on), run = at.filter((e) => e.path[e.path.length - 1] === 'command');
    if (at.length && (!run.length || run.some((e) => !String(e.value).includes(OUR_HOOK)))) hook(c.file, on);
  }
  for (const f of hooks.filter(here).filter(keep)) for (const h of hooksIn(isObj(f.json) ? f.json.hooks : null)) hook(f.file, h.on);
  return { allows, may, narrow: narrow.rows(), unread };
}

// ── the words ──
const i18nKey = (s) => s;   // the extractor's marker for a declared human-visible string
const S = Object.freeze({
  commands: i18nKey('{file} allows every command without asking you ({rule}).'),
  edits: i18nKey('{file} allows every change to a file without asking you ({rule}).'),
  pages: i18nKey('{file} allows every web page without asking you ({rule}).'),
  server: i18nKey('{file} allows every tool of the server {name} without asking you.'),
  tool: i18nKey('{file} allows the tool {name} without asking you.'),
  sandboxed: i18nKey('{file} allows every command that runs in Claude Code\'s sandbox without asking you.'),
  outside: i18nKey('{file} lets these commands run outside Codex\'s sandbox without asking you: {names}'),
  reviewer: i18nKey('{file} has a program decide what you would be asked about ({rule}).'),
  trust: i18nKey('This counts once Claude Code trusts the folder.'),
  hook: i18nKey('{file} has a hook that may answer in your place ({on}).'),
  hookTrusted: i18nKey('{file} has a hook that may answer in your place once you have trusted it ({on}).'),
  plugins1: i18nKey('{file} switches on 1 plugin. A hook of it may answer in your place.'),
  plugins: i18nKey('{file} switches on {n} plugins. A hook of theirs may answer in your place.'),
  skill: i18nKey('While {file} is in use, some steps may not be asked about ({on}).'),
  helper: i18nKey('{file} opens a helper in the permission mode {on}, which may ask less.'),
  unread: i18nKey('Not looked at: {file} ({why}).'),
  elsewhere: i18nKey('Not looked at: this conversation runs on another machine, and what its files there allow is not known here.'),
  unknown: i18nKey('Not looked at: which files let {agent} go on without asking is not known here.'),
  setting: i18nKey('{agent} runs by its own setting, which may do more without asking.'),
  skips: i18nKey('In a chat {agent} has no way to ask you: a step that needs your yes is left out.'),
  own: i18nKey('{agent} runs by its own setting: it asks you only where its own configuration says so.'),
});
const lineOf = (key, params = {}) => ({ key: S[key], params });
/** AN ANSWER IN WORDS → { allows, may, not, own }, each [{ key, params, then? }]; `own`: what the program says of its asking itself. The page says each in the reader's language (src/lib/notice-words.js noticeWords), the answer to an agent in English (`english`). `label`: the program's name. `named`: the start names a permission mode · `terminal`: it is no chat */
function wordsOf(a, { label = (x) => x, named = false, terminal = false } = {}) {
  const agent = label(a.agent);
  const allows = list(a.allows).map((x) => ({ ...lineOf(x.of, { file: x.file, rule: x.rule, name: x.name, names: { list: list(x.names), more: Math.max(0, (x.n || 0) - list(x.names).length) } }), ...(x.trust ? { then: lineOf('trust') } : {}) }));
  const may = list(a.may).map((x) => (x.by === 'hook' ? lineOf(x.trust ? 'hookTrusted' : 'hook', { file: x.file, on: x.on }) : x.by === 'plugins' ? lineOf(x.n === 1 ? 'plugins1' : 'plugins', { file: x.file, n: x.n }) : lineOf(x.by, { file: x.file, on: x.on })));
  return { allows, may, not: [...(['elsewhere', 'unknown'].includes(a.how) ? [lineOf(a.how, { agent })] : []), ...list(a.unread).map((u) => lineOf('unread', { file: u.file, why: u.why }))], own: a.how === 'skips' ? [...(named ? [] : [lineOf('setting', { agent })]), ...(terminal ? [] : [lineOf('skips', { agent })])] : a.how === 'own' ? [lineOf('own', { agent })] : [] };
}
/** does a start in this mode promise to ask? `asks`: the program's capability row (src/backend-caps.js); no mode named: the program's own, which may */
const promises = (asks, mode) => !asks || !asks.modes || !mode || asks.modes.includes(mode);
/** one such line in English */
function english(l) {
  const say = (v) => (isObj(v) && Array.isArray(v.list) ? `${v.list.join(', ')}${v.more > 0 ? ` and ${v.more} more` : ''}` : String(v));
  return [l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] !== undefined ? say(l.params[k]) : m)), ...(l.then ? [english(l.then)] : [])].join(' ');
}

module.exports = { promises, wideRule, claudeAnswers, codexRules, codexAnswers, wordsOf, english, RUNS_ALL, QUIET };
