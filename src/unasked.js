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
//                settings.local.json stands at the repository's root. An administrator may let only their own rules or hooks count. A `PreToolUse` hook may answer «allow», a `PermissionRequest` hook answers in the person's place.
//                THE SANDBOX (/settings-reference, /permissions, read 2026-12-28): `sandbox.autoAllowBashIfSandboxed` is «Default: false. Before v2.1.324, the default was true», so a sandbox that is merely switched on answers by itself
//                in an older version alone. «That applies even with a bare Bash ask rule», in plan mode «Claude Code skips this substitution». A plugin is on by `true` alone. What a skill lists in `allowed-tools` counts «even in a -p run
//                in a folder you've never trusted», and since 2.1.282 not where only an administrator's rules do
//   Codex        a rule without a decision allows, and what it allows is run «outside the sandbox without prompting»; the strictest of those that match wins. The folder's files stand above the home's, the nearest first,
//                and count where the folder is trusted. A hook runs once the person has trusted it by its hash
const { older } = require('./permission-rules.js');   // PURE
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), list = (v) => (Array.isArray(v) ? v : []);
/** narrow rules, counted by their file */
const tally = () => { const of = new Map(); return { count: (file, n = 1) => { if (n) of.set(file, (of.get(file) || 0) + n); }, rows: () => [...of].map(([file, n]) => ({ file, n })) }; };
const own = (o, k) => isObj(o) && Object.prototype.hasOwnProperty.call(o, k);
/** VibeSpace's own hook, by the name of its file (src/harness-config.js HOOK_MARKER): it notes and it denies, it never answers «allow». It is ours in the person's own file alone, where VibeSpace registers it: anybody may write that name into a file of a folder */
const OUR_HOOK = 'vibespace-hook.mjs';

// ── the rules of Claude Code ──
/** a word that runs whatever stands behind it, so that a rule for it is a rule for every command. An interpreter of one language is none: that is one command, as somebody pressed it */
const RUNS_ALL = Object.freeze(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish', 'pwsh', 'powershell', 'cmd', 'cmd.exe', 'eval', 'sudo', 'env']);
/** what may stand between such a word and the command: flags, for these two a flag with its value (`sudo -u deploy`), and NAME=value */
const WITH_VALUE = Object.freeze({ sudo: ['-u', '-g', '-h', '-p', '-C', '-D', '-R', '-T', '-U', '-r', '-t'], env: ['-u', '-C'] });
const COMMANDS = Object.freeze(['Bash', 'PowerShell', 'Monitor']), EDITS = Object.freeze(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
/** tools that read, look up or plan. A rule over the whole of one is no leave to do something; and for a few of them no narrower rule can be written */
const QUIET = Object.freeze(['AskUserQuestion', 'BashOutput', 'EnterPlanMode', 'ExitPlanMode', 'Glob', 'Grep', 'KillBash', 'KillShell', 'LS', 'LSP', 'ListMcpResourcesTool', 'NotebookRead', 'Read', 'ReadMcpResourceTool', 'TaskCreate', 'TaskGet',
  'TaskList', 'TaskOutput', 'TaskStop', 'TaskUpdate', 'TodoRead', 'TodoWrite', 'ToolSearch', 'WebSearch']);
// (each of these goes over a text that anybody may have written, up to a megabyte of it: none may turn back over what it has read)
const STARS = /^[\s*:]*$/, PATH_MARKS = /^[~./\\*\s]+$/, everyPath = (body) => body.includes('*') && PATH_MARKS.test(body);
/** how many rules of one kind are judged in one file · how long a name or a pattern over names may be to be held against another, and how often that is done in one look: a file may hold
 *  any number of both, and the hub does nothing else meanwhile */
const RULES_MAX = 5000, NAME_MAX = 200, FITS_MAX = 50000, BUT_MAX = 40;
/** the names that the program's own tools and the servers of tools have. How many are named to a start, whose arguments have an end */
const TOOL = /^[A-Z][A-Za-z]{0,39}$/, SERVER = /^mcp__[\w-]{1,120}$/, TOOLS_MAX = 60, SERVERS_MAX = 60;
/** a name out of a file, as it is shown */
const short = (s, max = 80) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
/** THE TOOLS THAT SUCH RULES LET THROUGH, by their bare names, as a start can name them to ask. What is no name of one is not named. More servers than SERVERS_MAX are all of them. A server that has `__` in its own name keeps the sign for «every tool of
 *  it», else the rule would read as one tool of another server. A rule of `Edit` over the files is all of EDITS, a bare name is one tool */
function bareTools(wide) {
  const tools = new Set(), servers = new Set();
  for (const w of wide) if (w.of === 'server') { if (SERVER.test(w.tool)) servers.add(w.name.includes('__') ? `${w.tool}__*` : w.tool); } else if (TOOL.test(w.tool) && tools.size < TOOLS_MAX) for (const t of w.paths ? EDITS : [w.tool]) tools.add(t);
  return [...tools, ...(servers.size > SERVERS_MAX ? ['mcp__*'] : servers)];
}

/** ONE RULE to allow → { of, tool, name? } where it covers a whole tool, or every command of it · null: a narrow one · undefined: the program does not take it. `of`: 'commands' | 'edits' | 'pages' | 'server' | 'tool' */
function wideRule(rule) {
  const m = /^([^()\s]+)(?:\(([\s\S]*)\))?$/.exec(String(rule || '').trim()); if (!m) return undefined;
  const tool = m[1], body = m[2] === undefined ? null : m[2].trim(), whole = body === null || STARS.test(body);
  if (tool.startsWith('mcp__')) {   // (the name of a server may hold `__` itself, so what stands before a last `__*` is the server)
    const rest = tool.slice(5), server = rest.endsWith('__*') ? rest.slice(0, -3) : rest; if (!server || server.includes('*')) return /^[^*]+__/.test(rest) ? null : undefined;
    return rest !== server || !rest.includes('__') ? { of: 'server', tool: `mcp__${server}`, name: server } : null;
  }
  if (tool.includes('*')) return undefined;
  if (QUIET.includes(tool)) return null;
  if (COMMANDS.includes(tool)) return whole || runsAll(body) ? { of: 'commands', tool } : null;
  if (tool === 'Edit' && body) return whole || everyPath(body) ? { of: 'edits', tool, paths: true, ...(body !== '*' && everyPath(body) ? { sure: true } : {}) } : null;   // (`paths`: over the files, whichever tool changes them: EDITS. `sure`: that is how the program takes it too; `Edit(*)` may be the bare name to it)
  if (EDITS.includes(tool)) return whole ? { of: 'edits', tool, name: tool } : undefined;   // («Claude Code checks file permissions against Edit(path)»: with a path of its own the rule matches nothing)
  if (tool === 'WebFetch') return whole || /^domain:\s*\*$/.test(body) ? { of: 'pages', tool } : null;
  return whole ? { of: 'tool', tool, name: tool } : null;
}
/** does `text` fit a pattern whose only sign is the star: from left to right, never back */
function fits(pattern, text) {
  const parts = pattern.split('*'); if (parts.length === 1) return pattern === text;
  if (!text.startsWith(parts[0])) return false; let at = parts[0].length;
  for (const p of parts.slice(1, -1)) { const i = text.indexOf(p, at); if (i < 0) return false; at = i + p.length; }
  return text.length - at >= parts[parts.length - 1].length && text.endsWith(parts[parts.length - 1]);
}
/** the rules that deny or ask → { held(w): do they hold back what a rule to allow lets through, short(): they were not held against all of it }. As a whole alone: a narrow one takes a part out and the rest goes on. A pattern over tool names is
 *  taken here («"*"», «mcp__*»). A BARE NAME IS ONE TOOL, AND A RULE OF Edit OVER THE FILES IS ALL OF THEM (measured by 主开发 2026-12-29 on 2.1.358, offline, eight starts): beside a file that allows `Edit(//**)`, or `Write`, a bare `Edit` to ask lets Write go
 *  on unasked; the four names to ask have it asked about; a bare `Edit` that a file allows lets no Write through. So what such a rule lets through is held back only where each of the four is */
function holdsBack(rules) {
  const wide = [], names = new Set(); let left = FITS_MAX, long = false;
  for (const r of rules) { const w = wideRule(r); if (w) wide.push(w); else { const m = /^([^()\s]+)(?:\(([\s\S]*)\))?$/.exec(r.trim()); if (m && m[1].includes('*') && (m[2] === undefined || STARS.test(m[2]))) { if (m[1].length > NAME_MAX) long = true; else names.add(m[1].replace(/\*{2,}/g, '*')); } } }
  const tools = new Set(wide.map((w) => w.tool)), files = wide.some((w) => w.sure), globs = [...names];
  return { held: (w) => (w.of === 'edits' && files) || (w.paths ? EDITS : [w.tool]).every((t) => tools.has(t) || (t.length <= NAME_MAX && globs.some((g) => left-- > 0 && fits(g, w.of === 'server' ? `${t}__\u0000` : t)))), short: () => long || left < 0 };
}
/** do these words run whatever stands behind them? A word of RUNS_ALL, what may stand between, and then nothing; behind sudo, env and eval also another such word (`sudo bash`; behind a shell stands the name of a file) */
function runsWhatFollows(words) {
  for (let i = 0; ;) {
    const name = words[i].split(/[\\/]/).pop().toLowerCase(); if (!RUNS_ALL.includes(name)) return false; const values = own(WITH_VALUE, name) ? WITH_VALUE[name] : null;
    for (i++; i < words.length; i++) { if (words[i].startsWith('-') || (name.startsWith('cmd') && words[i].startsWith('/'))) { if (values && values.includes(words[i])) i++; } else if (!values || !/^[A-Za-z_]\w*=/.test(words[i])) break; }
    if (i >= words.length) return true; if (!values && name !== 'eval') return false;
  }
}
/** `bash:*`, `sudo *`, `sh -c *`: such words, and then anything */
function runsAll(body) {
  if (!body.endsWith('*')) return false;
  const all = body.slice(0, -1).trimEnd(); return runsWhatFollows((all.endsWith(':') ? all.slice(0, -1) : all).trim().split(/\s+/));
}
/** the rules in the head of a skill or a command (`allowed-tools`), which may stand in one line or under each other. «Parentheses inside the content are literal», so a rule ends at the bracket that closes its own. A list longer than HEAD_MAX is not read, and that is said */
const HEAD_MAX = 8192;
function rulesIn(text) {
  const out = [];
  for (let i = 0; i < text.length;) {
    if (text[i] === '#' && (i === 0 || /\s/.test(text[i - 1]))) { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (!/[A-Za-z_]/.test(text[i])) { i++; continue; }
    const from = i; while (i < text.length && /[\w*-]/.test(text[i])) i++;
    if (text[i] === '(') for (let depth = 0; i < text.length && text[i] !== '\n';) { const c = text[i++]; if (c === '(') depth++; else if (c === ')' && --depth === 0) break; }
    out.push(text.slice(from, i));
  }
  return out;
}

/** the events whose hook may answer in the person's place: before a tool, at the asking, and where a server asks the person for something */
const ANSWERING = Object.freeze(['PreToolUse', 'PermissionRequest', 'Elicitation']);
/** the hooks of one settings object that stand there → [{ on }]. `ours`: VibeSpace's own are left out */
function hooksIn(hooks, { ours = false } = {}) {
  const mine = (h) => ours && isObj(h) && [h.command, ...list(h.args)].some((w) => typeof w === 'string' && w.includes(OUR_HOOK));
  return ANSWERING.filter((on) => list(own(hooks, on) ? hooks[on] : []).some((g) => list(g && g.hooks).some((h) => !mine(h)))).map((on) => ({ on }));
}

/**
 * CLAUDE CODE. `layers`: as src/server/permission-rules.js readClaudeLayers answers them, all of them. `heads`: the skills, commands and helpers of the folder and of the home, their heads taken apart ([{ file, entries: [{ key, text }] } |
 * { file, error } | { file, plugin: true, trust? }, a skill that is a plugin of its own]). `mode`: the one it starts in. Where edits are not asked about anyway, a rule for edits is no news. `version`: the program's, '' where nobody knows it
 * `each`: the start asks about what a file allows whole (row B-36ef U3): asking goes before allowing, so those rules stand in `anyway` and not in `allows`. A list: the tools that it was started with. Not the sandbox that answers by itself: no such
 * rule holds it back
 * → { allows, may, narrow, unread, mirror, but, anyway? } `mirror`: THE BARE TOOLS those rules let through (`Bash`, `Edit`, `mcp__server`), and never a rule's own words (主开发 r19337): `/**` in a file's rule is that file's folder and another place in
 * the start's own settings, and a rule may hold somebody's secret, which would stand in every list of processes. The bare tool asks for at least as much · `but`: the rules of the files that ask by themselves and may be about a command of ours (aboutOurs)
 */
function claudeAnswers({ layers = [], heads = [] }, { mode = null, version = '', each = false } = {}) {
  const parts = [], unread = [], seen = new Set();
  for (const r of list(layers)) {
    for (const d of [...list(r.dropInsUnread), ...(r.unread ? [r] : [])]) unread.push({ file: d.file, why: d.error || 'not read' });
    for (const d of [...list(r.dropIns), ...(r.present && isObj(r.settings) ? [r] : [])]) if (!seen.has(d.file)) { seen.add(d.file); parts.push({ layer: r.layer, file: d.file, s: d.settings }); }   // (in the home folder itself the person's file stands in two places)
  }
  const theirs = parts.filter((p) => p.layer === 'policySettings'), only = (key) => theirs.some((p) => p.s[key] === true), last = (get, of = parts) => of.reduce((v, p) => { const x = get(p.s); return x === undefined ? v : { x, p }; }, null);
  const rules = only('allowManagedPermissionRulesOnly') ? theirs : parts, perm = (p, kind) => { const all = (isObj(p.s.permissions) ? list(p.s.permissions[kind]) : []).filter((x) => typeof x === 'string'); if (all.length > RULES_MAX && !unread.some((x) => x.file === p.file)) unread.push({ file: p.file, why: `it holds more than ${RULES_MAX} rules, which is longer than is read` }); return all.slice(0, RULES_MAX); };
  // what is denied or asked about as a whole anywhere is not let through by a rule to allow
  const back = holdsBack(rules.flatMap((p) => [...perm(p, 'deny'), ...perm(p, 'ask')])), held = back.held;
  const allows = [], may = [], narrow = tally(), anyway = [], wide = [];
  for (const p of rules) for (const rule of new Set(perm(p, 'allow'))) {
    const w = wideRule(rule); if (w === undefined) continue; if (!w) { narrow.count(p.file); continue; }
    if (!held(w) && !(mode === 'acceptEdits' && w.of === 'edits')) wide.push({ p, rule, w });
  }
  const mirror = rules === theirs ? [] : bareTools(wide.map((x) => x.w)), asked = holdsBack(Array.isArray(each) ? each : each ? mirror : []).held;   // (where an administrator's rules alone count, those of a start do not)
  for (const { p, rule, w } of wide) {
    (asked(w) ? anyway : allows).push({ file: p.file, of: w.of, rule: short(rule), ...(w.name ? { name: short(w.name) } : {}), ...(p.layer === 'projectSettings' ? { trust: true } : {}) });
  }
  // the sandbox that answers by itself: told to, or merely switched on in a version whose default that was. A rule that asks about every command does not hold it back, one that denies them does. Where the files of the folder alone say so
  // it waits for the folder to be trusted (the program's own text of its settings: «a sandbox that only they turn on lets no command skip a prompt»)
  const once = older(version, '2.1.324'), answers = (of) => {
    const box = (key) => last((s) => (isObj(s.sandbox) && typeof s.sandbox[key] === 'boolean' ? s.sandbox[key] : undefined), of), on = box('enabled'), auto = box('autoAllowBashIfSandboxed'); if (!on || on.x !== true) return null;
    return auto ? (auto.x ? { file: auto.p.file, rule: 'sandbox.autoAllowBashIfSandboxed' } : null) : once === false ? null : { file: on.p.file, rule: 'sandbox.enabled', may: once === null };
  }, boxed = mode === 'plan' || holdsBack(rules.flatMap((p) => perm(p, 'deny'))).held({ of: 'commands', tool: 'Bash' }) ? null : answers(parts);
  if (boxed) { const waits = answers(parts.filter((p) => !['projectSettings', 'localSettings'].includes(p.layer))) ? {} : { trust: true }; if (boxed.may) may.push({ file: boxed.file, by: 'sandbox', ...waits }); else allows.push({ file: boxed.file, of: 'sandboxed', rule: boxed.rule, ...waits }); }
  const off = last((s) => (typeof s.disableAllHooks === 'boolean' ? s.disableAllHooks : undefined)), none = !!off && off.x === true, ofAdmin = only('allowManagedHooksOnly') || none;
  const hooked = none && off.p.layer === 'policySettings' ? [] : ofAdmin ? theirs : parts;   // (who switches hooks off in their own file does not switch off an administrator's)
  for (const p of hooked) for (const h of hooksIn(p.s.hooks, { ours: p.layer === 'userSettings' })) if (!may.some((x) => x.file === p.file && x.on === h.on)) may.push({ file: p.file, by: 'hook', on: h.on });
  // a plugin is on or off by the strongest file that names it; where only an administrator's hooks run, those of the plugins they switch on do too
  const on = new Map(), by = tally(); for (const p of hooked) for (const [id, v] of Object.entries(isObj(p.s.enabledPlugins) ? p.s.enabledPlugins : {})) on.set(id, v === true ? p.file : null);
  for (const file of on.values()) if (file) by.count(file); for (const x of by.rows()) may.push({ file: x.file, by: 'plugins', n: x.n });
  const lists = !only('allowManagedPermissionRulesOnly') || older(version, '2.1.282') === true;   // do the tools count that a skill lists for itself?
  for (const h of list(heads)) {
    if (h.error) { unread.push({ file: h.file, why: h.error }); continue; }
    if (h.plugin) { if (!ofAdmin) may.push({ file: h.file, by: 'skillPlugin', ...(h.trust ? { trust: true } : {}) }); continue; }
    for (const e of list(h.entries)) {
      const value = e.text.slice(e.text.indexOf(':') + 1);
      if (e.key === 'hooks') { if (!ofAdmin) may.push({ file: h.file, by: 'hook', on: 'hooks' }); }
      else if (e.key === 'allowed-tools' && !lists) continue;
      else if (e.key === 'allowed-tools' && value.length > HEAD_MAX) unread.push({ file: h.file, why: 'its list of allowed tools is longer than is read' });
      else if (e.key === 'allowed-tools') {
        const all = rulesIn(value).map((rule) => [rule, wideRule(rule)]), wide = [...new Set(all.filter(([, w]) => w && !held(w)).map(([rule]) => short(rule)))];
        if (wide.length) may.push({ file: h.file, by: 'skill', on: short(wide.join(', '), 160) }); narrow.count(h.file, all.filter(([, w]) => w === null).length);
      }
      else if (e.key === '?') { if (!unread.some((x) => x.file === h.file)) unread.push({ file: h.file, why: 'its head is not read here' }); }
      else if (e.key === 'permissionMode' && !['default', 'manual', 'plan', ''].includes(value.trim().replace(/^["']|["']$/g, ''))) may.push({ file: h.file, by: 'helper', on: value.trim().slice(0, 40) });
    }
  }
  if (back.short()) for (const p of rules) if ([...perm(p, 'deny'), ...perm(p, 'ask')].some((x) => x.includes('*')) && !unread.some((x) => x.file === p.file)) unread.push({ file: p.file, why: 'its list of what is denied and asked is longer than is read' });   // (so what is told as allowed may be held back after all)
  return { allows, may, narrow: narrow.rows(), unread, mirror, but: aboutOurs(rules.flatMap((p) => perm(p, 'ask'))), ...(each ? { anyway } : {}) };
}

/** A RULE THAT ASKS, AND THE COMMANDS OF OURS. In a chat that asks at each step the hub answers a plain call of a VibeSpace command itself (src/server/bypass-auto-allow.js), but never where a rule of somebody's asks about that very call. Taken
 *  apart → { any: it is about every command, or it cannot be taken apart, forms: patterns over a line } | null: it is about no command */
function asksCommands(rule) {
  const m = /^([^()\s]+)(?:\(([\s\S]*)\))?$/.exec(String(rule || '').trim()); if (!m) return { any: true, forms: [] };
  if (m[1] !== 'Bash' && !(m[1].includes('*') && fits(m[1], 'Bash'))) return null;
  const b = m[2] === undefined ? '' : oneLine(m[2]); if (!b || STARS.test(b)) return { any: true, forms: [] };
  return { any: false, forms: b.endsWith(':*') ? [b.slice(0, -2), `${b.slice(0, -2)} *`] : b.endsWith(' *') ? [b, b.slice(0, -2)] : [b] };
}
const OURS = 'vibespace-', oneLine = (s) => String(s).replace(/[ \t]+/g, ' ').trim();
/** those of `rules` that may be about a command of ours, to be kept with the conversation; more of them than BUT_MAX, or longer ones than NAME_MAX: one that is about every command */
function aboutOurs(rules) {
  const its = [...new Set(rules)].filter((r) => { const a = asksCommands(r); return !!a && (a.any || a.forms.some((f) => { const head = f.split('*')[0]; return head.startsWith(OURS) || OURS.startsWith(head); })); });
  return its.length > BUT_MAX || its.some((r) => r.length > NAME_MAX) ? ['Bash'] : its;
}
/** does one of them ask about this line */
const asksAbout = (rules, line) => { const l = oneLine(line); return list(rules).some((r) => { const a = asksCommands(r); return !!a && (a.any || a.forms.some((f) => fits(f, l))); }); };

// ── the files of Codex ──
const FATES = Object.freeze(['allow', 'prompt', 'forbidden']);
/** ONE FILE OF RULES (.rules: calls of `prefix_rule(pattern = […], decision = "…")`, in the language Starlark) → { rules: [{ text, decision, words }], odd }. `odd`: it holds something else than such calls with plain words in
 *  them, so what it lets through is not known whole. Read sign by sign, once: a word in quotes is a word, whatever stands in it */
function codexRules(text) {
  const src = String(text).replace(/^\uFEFF/, ''), rules = []; let at = 0, odd = false;
  /** the next sign from `at` → { t: 'word' | 'text' | 'sign', v } | null at the end. `broken`: a word in quotes that has no end */
  const next = () => {
    for (;;) { while (at < src.length && /[\s;]/.test(src[at])) at++; if (src[at] !== '#') break; while (at < src.length && src[at] !== '\n') at++; }
    if (at >= src.length) return null; const c = src[at];
    if (c === '"' || c === "'") {
      const q = src.startsWith(c.repeat(3), at) ? c.repeat(3) : c; let j = at + q.length; const from = j; while (j < src.length && !src.startsWith(q, j)) j += src[j] === '\\' ? 2 : 1;
      if (j >= src.length) { at = src.length; return { t: 'broken' }; } at = j + q.length; return { t: 'text', v: src.slice(from, j) };
    }
    if (/\w/.test(c)) { const from = at; while (at < src.length && /\w/.test(src[at])) at++; return { t: 'word', v: src.slice(from, at) }; }
    at++; return { t: 'sign', v: c };
  };
  for (let head = next(); head; head = next()) {
    const open = head.t === 'word' ? next() : null; if (!open || open.v !== '(' || open.t !== 'sign') { odd = true; break; }
    const args = []; let arg = [], depth = 1, x = null;
    for (x = next(); x; x = next()) {
      if (x.t === 'broken') break;
      if (x.t === 'sign' && '([{'.includes(x.v)) depth++; else if (x.t === 'sign' && ')]}'.includes(x.v) && --depth === 0) break;
      if (depth === 1 && x.t === 'sign' && x.v === ',') { args.push(arg); arg = []; } else arg.push(x);
    }
    if (!x || x.t === 'broken') { odd = true; break; }
    if (arg.length) args.push(arg);
    const of = new Map(); for (const a of args) { if (a.length > 2 && a[0].t === 'word' && a[1].t === 'sign' && a[1].v === '=' && !of.has(a[0].v)) of.set(a[0].v, a.slice(2)); else odd = true; }
    const said = of.get('decision'), one = said && said.length === 1 && said[0].t === 'text' && FATES.includes(said[0].v) ? said[0].v : said ? null : 'allow'; if (!one) odd = true;
    const what = `${head.v}(${args.map((a) => a.map((y) => (y.t === 'text' ? JSON.stringify(y.v) : y.v)).join('')).join(', ')})`;
    if (head.v === 'network_rule') { rules.push({ text: what, decision: `network ${one || 'unknown'}`, words: [] }); continue; }
    const each = head.v === 'prefix_rule' ? patternWords(of.get('pattern')) : null; if (!each) { odd = true; continue; }
    rules.push({ text: what, decision: one || 'unknown', words: each.map((x) => x.join('|')), each });
  }
  return { rules, odd };
}
/** the words of a pattern, for each place those that may stand there → null: it is no plain list of words */
function patternWords(signs) {
  if (!signs || signs.length < 2 || signs[0].v !== '[' || signs[0].t !== 'sign' || signs[signs.length - 1].v !== ']') return null;
  const words = []; let choice = null;
  for (const x of signs.slice(1, -1)) {
    if (x.t === 'text') { if (choice) choice.push(x.v); else words.push([x.v]); } else if (x.t === 'sign' && x.v === '[' && !choice) choice = []; else if (x.t === 'sign' && x.v === ']' && choice) { words.push(choice); choice = null; } else if (x.t !== 'sign' || x.v !== ',') return null;
  }
  return choice ? null : words;
}
/** every command such a pattern stands for, as a key each; more than CHOICES_MAX of them → null */
const CHOICES_MAX = 64, id = (words) => JSON.stringify(words);
function commandsOf(each) { let out = [[]]; for (const place of each) { if (out.length * place.length > CHOICES_MAX) return null; out = out.flatMap((a) => place.map((w) => [...a, w])); } return out; }
/** a command of a rule as it is shown: its first word, and its second where that is a plain one of letters. Whatever else stands there may be somebody's secret, and is a sign that there is more */
const shownWords = (words) => { const [a, b, ...more] = list(words), first = a && /^[\w.@+/-]{1,40}$/.test(a) ? a : '…', second = b && /^[a-z][a-z-]{0,19}$/.test(b) ? b : null; return [first, ...(second ? [second] : []), ...(first !== '…' && ((b && !second) || more.length) ? ['…'] : [])].join(' '); };
const PRESSED = /[\\/]rules[\\/]default\.rules$/;   // where Codex writes «always allow» down for the person: one command each, as with a press in Claude Code

/**
 * CODEX. `configs`: [{ file, base, dir?, entries: [{ path, kind, value }] } | { file, base, error }], the weakest first. `base`: 'system' and 'admin' (the file over all, and the one that sets the bounds) are an administrator's, 'home' the
 * person's, 'folder' stands in the .codex of `dir`, the nearest last. `rules`: [{ file, base, dir?, text, got? }] (`got`: its text taken apart already, codexRules), `hooks`: [{ file, base, dir?, json }], each with `error` in the place of what was not read. `root`: the folder the repository starts in, `main`:
 * its main checkout, for a linked worktree. WHAT A FOLDER BRINGS COUNTS ONLY ONCE SOMEBODY HAS TRUSTED IT, and a start of ours is nobody's word (data/bin/codex-chat-wrapper.js tellFirst). `trusts`: this start trusts it, so that word is given with it. `without`: this chat was opened without what its folder brings, so nothing of it counts, whatever that word is. `reviewed`: the start names the person as the one who is asked, so no file hands that to a program. `idle`: the folder's files that would let more go on unasked and do not count for want of that word
 * → { allows, may, narrow, unread, idle }
 */
function codexAnswers(files, { root = null, main = null, trusts = false, without = false, reviewed = false } = {}) {
  // each folder is judged by its own word of trust, else by its project's, else by the main checkout's (rust-v0.177.3, config/src/loader decision_for_dir). Nothing is read of the .codex of one the person called untrusted
  const wordOf = codexTrust(files.configs), word = (x) => (x.base !== 'folder' ? 'trusted' : without ? 'untrusted' : wordOf([x.dir, root, main]) || (trusts ? 'trusted' : undefined)), said = [...list(files.configs), ...list(files.rules), ...list(files.hooks)], dead = new Set(said.filter((x) => word(x) === undefined).map((x) => x.file));
  const counts = (here) => { const c = codexCounts(files, here); return reviewed ? { ...c, allows: c.allows.filter((x) => x.of !== 'reviewer') } : c; }, got = counts((x) => word(x) === 'trusted'); if (!dead.size) return { ...got, idle: [] };
  const all = counts((x) => word(x) !== 'untrusted'); return { ...got, idle: [...new Set([...all.allows, ...all.may].map((x) => x.file))].filter((f) => dead.has(f)) };
}
/** the word of trust that the person's files, or an administrator's, hold about the first of these folders they name one for: 'trusted' · 'untrusted' · undefined */
function codexTrust(configs) {
  const trust = new Map(list(configs).filter((c) => c.base !== 'folder').flatMap((c) => list(c.entries)).filter((e) => e.path.length === 3 && e.path[0] === 'projects' && e.path[2] === 'trust_level').map((e) => [e.path[1], e.value]));
  return (dirs) => dirs.map((d) => trust.get(d)).find((w) => w !== undefined);
}
/** …of the files that are `here` */
function codexCounts({ configs = [], rules = [], hooks = [] }, here) {
  const allows = [], may = [], unread = [], narrow = tally(), miss = (file, why) => { if (!unread.some((x) => x.file === file)) unread.push({ file, why }); }, keep = (x) => { if (!x.error) return true; miss(x.file, x.error); return false; };
  const cs = configs.filter(here).filter(keep), last = new Map(), plugins = new Map();
  for (const c of cs) for (const e of c.entries) {
    // (the servers of a plugin stand under its name)
    const path = e.path[0] === 'plugins' && e.path[2] === 'mcp_servers' ? e.path.slice(2) : e.path, key = path[path.length - 1], one = { path, kind: e.kind, value: e.value, file: c.file };
    if (e.path[0] === 'plugins' && e.path.length > 1) { const p = plugins.get(e.path[1]) || { file: c.file, on: true }; plugins.set(e.path[1], e.path[2] === 'enabled' && typeof e.value === 'boolean' ? { file: c.file, on: e.value } : p); }
    if (['mcp_servers', 'apps', 'hooks', 'plugins'].includes(e.path[0]) && e.path.length < 3 && e.path[1] !== 'state' && e.kind === 'inline-table') miss(c.file, `${e.path[0]} stands in one line, which is not read here`);
    if (e.value === null && e.kind !== 'table' && ((path.length === 1 && key === 'approvals_reviewer') || (['mcp_servers', 'apps'].includes(path[0]) && ['default_tools_approval_mode', 'approval_mode'].includes(key)))) miss(c.file, `${key} is not read here`);
    last.set(JSON.stringify(path), one);
  }
  const off = (head, name) => (last.get(JSON.stringify([head, name, 'enabled'])) || {}).value === false;   // one that is switched off is not there to ask
  for (const e of last.values()) {
    const [head, name, key, , deep] = e.path;
    if (e.path.length === 1 && head === 'approvals_reviewer' && typeof e.value === 'string' && e.value !== 'user') allows.push({ file: e.file, of: 'reviewer', rule: 'approvals_reviewer' });
    if (!['mcp_servers', 'apps'].includes(head) || e.value !== 'approve' || off(head, name)) continue;
    if (e.path.length === 3 && key === 'default_tools_approval_mode') allows.push({ file: e.file, of: 'server', name: short(name), rule: 'default_tools_approval_mode' });
    if (e.path.length === 5 && key === 'tools' && deep === 'approval_mode') narrow.count(e.file);
  }
  // the strictest of the rules that match has its way, so one that asks about, or forbids, the beginning of a command holds back whatever allows more of it
  const read = rules.filter(here).filter(keep).map((f) => ({ f, ...(f.got || codexRules(f.text)) })), strict = new Set();
  let left = FITS_MAX; const spelled = (r, f) => { const all = commandsOf(r.each); if (all && (left -= all.length) >= 0) return all; miss(f.file, 'its rules are longer than is read'); return null; };
  for (const { f, rules: all } of read) for (const r of all) if (['prompt', 'forbidden'].includes(r.decision)) for (const w of spelled(r, f) || []) strict.add(id(w));
  const stopped = (words) => { for (let n = 1; n <= Math.min(words.length, 16); n++) if (strict.has(id(words.slice(0, n)))) return true; return false; }, heldBack = (r, f) => { const all = strict.size ? spelled(r, f) : null; return !!all && all.every(stopped); };
  for (const { f, rules: all, odd } of read) {
    if (odd) miss(f.file, 'it holds more than plain rules');
    const let1 = all.filter((r) => r.decision === 'allow' && !heldBack(r, f)), any = (r) => r.words.length > 0 && runsWhatFollows(r.words), wide = f.base === 'home' && PRESSED.test(f.file) ? let1.filter(any) : let1;
    narrow.count(f.file, let1.length - wide.length + all.filter((r) => r.decision === 'network allow').length);   // (a rule for the network is one host)
    if (wide.length) allows.push({ file: f.file, of: 'outside', rule: 'prefix_rule', names: [...new Set(wide.map((r) => shownWords(r.words)))].slice(0, 3), n: wide.length });
  }
  // a hook of the person's or of a folder runs once the person has trusted it; an administrator's runs as it is
  const theirs = (x) => ['system', 'admin'].includes(x.base), hook = (x, on) => { if (!may.some((y) => y.file === x.file && y.on === on)) may.push({ file: x.file, by: 'hook', on, ...(theirs(x) ? {} : { trust: true }) }); };
  for (const c of cs) for (const on of ANSWERING) {
    const at = c.entries.filter((e) => e.path[0] === 'hooks' && e.path[1] === on), run = at.filter((e) => e.path[e.path.length - 1] === 'command');
    if (at.length && !(c.base === 'home' && run.length && run.every((e) => String(e.value).includes(OUR_HOOK)))) hook(c, on);
  }
  for (const f of hooks.filter(here).filter(keep)) for (const h of hooksIn(isObj(f.json) ? f.json.hooks : null, { ours: f.base === 'home' })) hook(f, h.on);
  const by = tally(); for (const p of plugins.values()) if (p.on) by.count(p.file); for (const x of by.rows()) may.push({ file: x.file, by: 'plugins', n: x.n });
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
  sandbox: i18nKey('{file} switches on Claude Code\'s sandbox. Before version 2.1.324 it lets commands run there without asking you.'),
  hook: i18nKey('{file} has a hook that may answer in your place ({on}).'),
  hookEach: i18nKey('{file} has a hook that may answer permission questions in your place, also where this key is set to ask you.'),
  hookTrusted: i18nKey('{file} has a hook that may answer in your place once you have trusted it ({on}).'),
  plugins1: i18nKey('{file} switches on 1 plugin. A hook of it may answer in your place.'),
  plugins: i18nKey('{file} switches on {n} plugins. A hook of theirs may answer in your place.'),
  skillPlugin: i18nKey('{file} makes this skill a plugin of its own. A hook of it may answer in your place.'),
  skill: i18nKey('While {file} is in use, some steps may not be asked about ({on}).'),
  helper: i18nKey('{file} opens a helper in the permission mode {on}, which may ask less.'),
  idle: i18nKey('{file} would let more go on without asking you. It does not count here, because nobody has trusted this folder in {agent}.'),
  unread: i18nKey('Not looked at: {file} ({why}).'),
  late: i18nKey('it did not answer in time'),
  large: i18nKey('it is too large'),
  many: i18nKey('there is more of it than is read'),
  denied: i18nKey('VibeSpace may not read it'),
  gone: i18nKey('it is not there'),
  form: i18nKey('it could not be understood'),
  error: i18nKey('an error: {code}'),
  nowhere: i18nKey('Not looked at: the folder this conversation runs in is not known.'),
  failed: i18nKey('Not looked at: what the files there allow could not be told.'),
  folders: i18nKey('Not looked at: the folders themselves, for this key may open in any. Only the files that count in all of them were read.'),
  elsewhere: i18nKey('Not looked at: this conversation runs on another machine, and what its files there allow is not known here.'),
  unknown: i18nKey('Not looked at: which files let {agent} go on without asking is not known here.'),
  home: i18nKey('Not looked at: the rules and hooks {agent} keeps for the account this conversation runs on.'),
  homes: i18nKey('Not looked at: the rules and hooks {agent} keeps apart for each of these accounts: {names}'),
  ofItsOwn: i18nKey('Not looked at: the rules and hooks of {agent} itself. They may let steps go on without asking you.'),
  setting: i18nKey('Where no permission mode is named, {agent} runs by its own setting, which may do more without asking you.'),
  skips: i18nKey('In a chat {agent} has no way to ask you: a step it would ask you about is left out.'),
  own: i18nKey('{agent} runs by its own setting: it asks you only where its own configuration says so.'),
});
/** the head of VibeSpace's card in a chat that a key opened; the lines of what a file allows stand under it (src/server/asks-said.js; the page draws it as text, by this key: src/lib/notice-words.js asksCardWords) */
const CARD_HEAD = i18nKey('An automation key started this conversation. Files here let some steps go on without asking you, whatever its permission mode says.');
/** …and of the one that stands there once somebody picked another permission mode, in a chat whose key asks at each step: what it asks for by itself was settled at its start (主开发 r19337) */
const MODE_HEAD = i18nKey('The permission mode was changed. Files here still let some steps go on without asking you, whatever mode you picked.');
const lineOf = (key, params = {}) => ({ key: S[key], params });
/** why a file was not read, as the reader says it → words a person reads. The reader's own words stay in the journal of whoever asks it */
const WHY = [['late', /not answered within|not responding|did not answer in time/], ['large', /too large|bytes/], ['many', /such files|such folders|deeper than|longer than/], ['denied', /EACCES|EPERM/], ['gone', /ENOENT|ENOTDIR/], ['form', /not valid JSON|TOML|plain rules|not read here|no object/]];
const whyLine = (why) => { const w = String(why || ''), hit = WHY.find(([, re]) => re.test(w)); return hit ? lineOf(hit[0]) : lineOf('error', { code: (/\b(E[A-Z0-9]{2,}|LATE)\b/.exec(w) || ['', 'not read'])[1] }); };
/** AN ANSWER IN WORDS → { allows, anyway, may, idle, not, own }, each [{ key, params, then? }]; `own`: what the program says of its asking itself. The page says each in the reader's language (src/lib/notice-words.js noticeWords), the answer to an agent in English (`english`). `label`: the program's name. `named`: the start names a permission mode · `terminal`: it is no chat */
function wordsOf(a, { label = (x) => x, named = false, terminal = false } = {}) {
  const agent = label(a.agent);
  const allowed = (l) => list(l).map((x) => ({ ...lineOf(x.of === 'edits' && x.name ? 'tool' : x.of, { file: x.file, rule: x.rule, name: x.name, names: { list: list(x.names), more: Math.max(0, (x.n || 0) - list(x.names).length) } }), ...(x.trust ? { then: lineOf('trust') } : {}) })), allows = allowed(a.allows);
  const may = list(a.may).map((x) => (x.by === 'hook' ? (a.anyway && x.on === 'PermissionRequest' ? lineOf('hookEach', { file: x.file }) : lineOf(x.trust ? 'hookTrusted' : 'hook', { file: x.file, on: x.on })) : x.by === 'plugins' ? lineOf(x.n === 1 ? 'plugins1' : 'plugins', { file: x.file, n: x.n }) : { ...lineOf(x.by, { file: x.file, on: x.on }), ...(x.trust ? { then: lineOf('trust') } : {}) }));
  return { allows, anyway: allowed(a.anyway), may, idle: list(a.idle).map((file) => lineOf('idle', { file, agent })), not: [...(['elsewhere', 'unknown', 'nowhere', 'failed'].includes(a.how) ? [lineOf(a.how, { agent })] : a.how === 'skips' ? [lineOf('ofItsOwn', { agent })] : []), ...(a.noHome ? [lineOf('home', { agent })] : []), ...list(a.unread).map((u) => lineOf('unread', { file: u.file, why: whyLine(u.why) }))], own: a.how === 'skips' ? [...(named ? [] : [lineOf('setting', { agent })]), ...(terminal ? [] : [lineOf('skips', { agent })])] : a.how === 'own' ? [lineOf('own', { agent })] : [] };
}
/** does a start in this mode promise to ask? `asks`: the program's capability row (src/backend-caps.js); no mode named: the program's own, which may */
const promises = (asks, mode) => !asks || !asks.modes || !mode || asks.modes.includes(mode);
/** one such line in English */
function english(l) {
  const say = (v) => (isObj(v) && typeof v.key === 'string' ? english(v) : isObj(v) && Array.isArray(v.list) ? `${v.list.join(', ')}${v.more > 0 ? ` and ${v.more} more` : ''}` : String(v));
  return [l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] !== undefined ? say(l.params[k]) : m)), ...(l.then ? [english(l.then)] : [])].join(' ');
}

/** the line of a key that may open in any folder: none of them was looked at */
const anyFolder = () => lineOf('folders');
/** the line of a key that may open on accounts whose own rules and hooks were not looked at. `agent`: the program's name · `names`: theirs */
const accountsLeft = (agent, names) => lineOf('homes', { agent, names: { list: names.slice(0, 6), more: Math.max(0, names.length - 6) } });

module.exports = { CARD_HEAD, MODE_HEAD, asksAbout, asksCommands, aboutOurs, RULES_MAX, HEAD_MAX, accountsLeft, anyFolder, promises, wideRule, short, claudeAnswers, codexRules, codexAnswers, codexTrust, wordsOf, english };
