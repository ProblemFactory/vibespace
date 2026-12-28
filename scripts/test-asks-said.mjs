#!/usr/bin/env node
// test-asks-said — WHAT ANSWERS IN THE PERSON'S PLACE WHERE AN AUTOMATION KEY STARTS A CONVERSATION (src/unasked.js, src/server/team-line-read.js answersOf, src/server/asks-said.js; row B-36ef, 主开发 r18721 / r18726,
// lane bl-tests-chrome). The files are real, the reader is the product's, and it asks the product's own file pool. No agent program runs, and no file of this machine's own is read: the home, the administrator's folders and the
// folder of each world are made here. In-process.
//   ① one rule of Claude Code: over a whole tool, or narrow
//   ② its files together: every level, what holds a rule back, an administrator's word, the sandbox
//   ③ what MAY answer: hooks (ours is none), plugins, skills, helpers
//   ④ the local file of a repository stands at its root
//   ⑤ Codex: its rules, its config.toml, the word of trust
//   ⑥ not looked at is an answer of its own; a program that has no way to ask says so
//   ⑦ said: to the agent, in the chat once, on the key's page
//   ⑧ through the automation engine: an opening and a resume tell it, and nothing of it holds a start back
import { scratch, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { keysWorld } from './automation-keys-world.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const { SafeFs } = require('../src/safe-fs.js'), UN = require('../src/unasked.js'), READ = require('../src/server/team-line-read.js'), SAID = require('../src/server/asks-said.js'), PR = require('../src/server/permission-rules.js');
const { capsOf } = require('../src/backend-caps.js'), { ASK_RULE_MODES } = require('../src/agent-tool-rules.js'), { CODEX_MODES } = require('../src/codex-permission-table.js'), ENG = require('../src/server/automation-engine.js'), { HOOK_MARKER } = require('../src/harness-config.js');
const MK = mutantCopies('asks-said', REPO), TMP = (() => { const d = scratch('asks-said'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); return fs.realpathSync(d); })();
const PURE = 'src/unasked.js', READER = 'src/server/team-line-read.js', RULES = 'src/server/permission-rules.js', SAY = 'src/server/asks-said.js', ENGINE = 'src/server/automation-engine.js';
const pool = new SafeFs({ poolSize: 1, name: 'asks-said' });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });

let made = 0;
/** a world of its own: a home, a project, an administrator's folders, and the files named by their place */
const world = (files = {}) => {
  const at = path.join(TMP, `w${++made}`), P = { home: path.join(at, 'home'), proj: path.join(at, 'proj') };
  for (const d of Object.values(P)) fs.mkdirSync(d, { recursive: true });
  const put = (where, body) => { const f = path.join(at, where); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof body === 'string' ? body : JSON.stringify(body)); return f; };
  for (const [where, body] of Object.entries(files)) put(where, body);
  return { ...P, at, put };
};
const ADMIN = '/etc/claude-code';   // where the program looks for an administrator's file: the world's own stands in its place
const readerOf = (w, Mod = READ) => Mod.create({ call: (op, p, o) => pool.call(op, { ...p, path: p.path.startsWith(ADMIN) ? path.join(w.at, 'admin', p.path.slice(ADMIN.length)) : p.path }, o), home: () => w.home, configDir: () => '', codexHome: () => '', codexSystem: path.join(w.at, 'etc-codex') });
const answers = (w, agent = 'claude', o = {}, folder = w.proj, Mod = READ) => readerOf(w, Mod).answersOf(agent, folder, o);
const rel = (w, f) => (f.startsWith(ADMIN) ? `admin${f.slice(ADMIN.length)}` : path.relative(w.at, f));
const brief = (w, a) => ({ allows: a.allows.map((x) => [rel(w, x.file), x.of, x.rule]), may: a.may.map((x) => [rel(w, x.file), x.by, x.on ?? x.n]), narrow: a.narrow.reduce((n, x) => n + x.n, 0), unread: a.unread.map((x) => rel(w, x.file)) });
const U = 'home/.claude/settings.json', P = 'proj/.claude/settings.json', L = 'proj/.claude/settings.local.json', M = 'admin/managed-settings.json', allow = (...rules) => ({ permissions: { allow: rules } });
const md = (head) => `---\n${head}\n---\nDo it.\n`;

console.log('① one rule of Claude Code');
{
  const of = (r, F = UN) => { const w = F.wideRule(r); return w === undefined ? 'not taken' : w === null ? 'narrow' : w.of; };
  const rows = {
    commands: ['Bash', 'Bash(*)', 'Bash(:*)', 'Bash( * )', 'PowerShell', 'Monitor', 'Bash(bash:*)', 'Bash(sh -c *)', 'Bash(/bin/sh *)', 'Bash(sudo:*)', 'Bash(env *)'],
    edits: ['Edit', 'Write', 'NotebookEdit', 'Edit(*)', 'Edit(**)', 'Edit(//**)', 'Edit(./**)', 'Edit(~/**)', 'Write(*)'],
    pages: ['WebFetch', 'WebFetch(domain:*)'], server: ['mcp__git', 'mcp__git__*', 'mcp__a_b', 'mcp__reports__v2__*'], tool: ['Skill', 'SomethingNew'],
    narrow: ['Bash(npm test:*)', 'Bash(git push *)', 'Bash(ls)', 'Bash(python3:*)', 'Bash(bash)', 'Bash(sudo reboot:*)', 'Edit(src/**)', 'WebFetch(domain:x.org)', 'WebSearch', 'Read', 'Read(//srv/**)', 'mcp__git__log', 'mcp__git__get_*', 'Skill(notes)', 'Bash(npx *)'],
    'not taken': ['*', 'B*', 'mcp__*', 'mcp__*__log', 'Write(src/**)', 'NotebookEdit(~/**)', '', '(x)'],
  };
  for (const [want, rules] of Object.entries(rows)) { const got = rules.map((r) => [r, of(r)]).filter(([, g]) => g !== want); ok(!got.length, `${want}: ${rules.map((r) => r || '«»').join(' · ')}`, got); }
  const N = 1 << 20, long = ['*'.repeat(N) + 'x', '('.repeat(N), `Bash(${' '.repeat(N)}x)`, `Edit(${'*'.repeat(N)}x)`, `mcp__${'a'.repeat(N)}`, `Bash(${'bash '.repeat(N / 5)}*)`], read = long.map((r) => of(r));
  ok(same(read, ['not taken', 'not taken', 'narrow', 'narrow', 'server', 'narrow']) && UN.wideRule(long[4]).name.length === N && UN.claudeAnswers({ layers: [{ layer: 'userSettings', file: '/u', present: true, settings: { permissions: { allow: [long[4]] } } }] }).allows[0].name.length === 80, 'a megabyte of one sign in a rule is read in one pass, and no name is shown whole that is longer than a line', read);
  const loose = MK.load(PURE, anchored(text(PURE), 'return runsWhatFollows(head) && flags.every((w) => w.startsWith(\'-\'));', 'return true;', PURE), 'any-prefix');
  ok(of('Bash(npm test:*)', loose) === 'commands', 'RED (any prefix counts): a command somebody pressed «Always allow» for would read as a rule over every command', of('Bash(npm test:*)', loose));
}

console.log('② its files together');
{
  const w = world({ [U]: allow('Bash(git status)', 'Read'), [P]: allow('Bash', 'mcp__git'), [L]: allow('Edit', 'Bash(npm test:*)'), [M]: allow('WebFetch') }), a = await answers(w), b = brief(w, a);
  ok(a.how === 'read' && same(b.allows, [[P, 'commands', 'Bash'], [P, 'server', 'mcp__git'], [L, 'edits', 'Edit'], [M, 'pages', 'WebFetch']]) && b.narrow === 3 && !b.may.length, 'each level has its say, by the file and the rule; the narrow ones are a count', b);
  ok(same(a.allows.map((x) => !!x.trust), [true, true, false, false]), 'a rule of the folder\'s shared file waits for the folder to be trusted, and its line says so; the others do not wait', a.allows);
  const held = async (files, mode = null) => brief(...(await (async () => { const x = world(files); return [x, await answers(x, 'claude', { mode })]; })())).allows.map((x) => x[1]);
  ok(same(await held({ [P]: allow('Bash', 'Edit'), [U]: { permissions: { ask: ['Bash'] } } }), ['edits']) && same(await held({ [P]: allow('Bash'), [M]: { permissions: { deny: ['Bash(*)'] } } }), []), 'a tool that is asked about, or denied, as a whole on any level is not let through by a rule on another');
  ok(same(await held({ [P]: allow('mcp__git', 'Bash'), [U]: { permissions: { ask: ['mcp__*'] } } }), ['commands']) && same(await held({ [P]: allow('mcp__git', 'Bash'), [U]: { permissions: { deny: ['*'] } } }), []) && same(await held({ [P]: allow('Write', 'NotebookEdit'), [U]: { permissions: { ask: ['Edit'] } } }), []) && same(await held({ [P]: allow('Edit'), [U]: { permissions: { ask: ['Write'] } } }), ['edits']), '…a pattern over tool names holds back there, and Edit stands for every tool that edits');
  ok(same(await held({ [P]: { permissions: { allow: ['Bash'], ask: ['Bash(rm:*)'] } } }), ['commands']), '…a narrow rule that asks takes one command out, and the rest goes on');
  ok(same(await held({ [P]: allow('Edit', 'Bash') }, 'acceptEdits'), ['commands']), 'in the mode that accepts edits a rule for edits is no news');
  ok(same(await held({ [P]: allow('Bash'), [U]: allow('Edit'), [M]: { allowManagedPermissionRulesOnly: true, permissions: { allow: ['WebFetch'] } } }), ['pages']), 'where an administrator lets only their own rules count, the others are none');
  const boxed = (s, more = {}) => ({ [U]: { sandbox: s }, ...more });
  ok(same([await held(boxed({ enabled: true, autoAllowBashIfSandboxed: true })), await held(boxed({ enabled: true })), await held(boxed({ autoAllowBashIfSandboxed: true })), await held(boxed({ enabled: true, autoAllowBashIfSandboxed: true }, { [L]: { sandbox: { autoAllowBashIfSandboxed: false } } }))], [['sandboxed'], [], [], []]) && same(await held(boxed({ enabled: true, autoAllowBashIfSandboxed: true }), 'plan'), []), 'the sandbox answers by itself only where it is on and told to, and never in plan mode; a stronger file takes that back');
  const home = world({ 'home/.claude/settings.json': allow('Bash') }), there = brief(home, await answers(home, 'claude', {}, home.home));
  ok(same(there.allows, [[U, 'commands', 'Bash']]), 'opened in the home folder itself: the person\'s file stands in two places and is told once', there);
  const everywhere = brief(w, await answers(w, 'claude', {}, null));
  ok(same(everywhere.allows, [[M, 'pages', 'WebFetch']]) && everywhere.narrow === 2, 'no folder named: the home\'s and the administrator\'s files alone', everywhere);
  // a file made to hold the hub up: thousands of names, each of which would be held against thousands of patterns. What was not held against all of them is told as allowed, and the file as not read whole
  const many = (n, F = UN, ask = (i) => `*x${i}*y`) => F.claudeAnswers({ layers: [{ layer: 'projectSettings', file: '/p', present: true, settings: { permissions: { allow: Array.from({ length: n }, (_, i) => `t${i}`), ask: Array.from({ length: n }, (_, i) => ask(i)) } } }] });
  const crowd = many(3000), few = many(200), star = many(3000, UN, () => '**'), longOne = many(1, UN, () => `*${'a'.repeat(1 << 20)}`);
  ok(same([crowd, few, star, longOne].map((x) => [x.allows.length, x.unread.map((u) => /longer than is read/.test(u.why))]), [[3000, [true]], [200, []], [0, []], [1, [true]]]), 'thousands of names against thousands of patterns: held against as many as a look may take, and the file is said to be read in part; a few hundred are read whole', [crowd, few, star, longOne].map((x) => [x.allows.length, x.unread]));
  const endless = MK.load(PURE, anchored(text(PURE), 'globs.some((g) => left-- > 0 && fits(', 'globs.some((g) => fits(', PURE), 'no-end');
  ok(many(400).unread.length === 1 && !many(400, endless).unread.length, 'RED (no end to it): every name against every pattern, and with the most that a folder\'s files may hold the hub stands still for as long as it takes');
  const deaf = MK.load(PURE, anchored(text(PURE), 'if (held(w) || (mode', 'if ((mode', PURE), 'held-is-nothing'), layers = await PR.readClaudeLayers({ cwd: world({ [P]: { permissions: { allow: ['Bash'], ask: ['Bash'] } } }).proj, home: w.home, managed: path.join(w.at, 'none') });
  ok(UN.claudeAnswers({ layers }).allows.length === 0 && deaf.claudeAnswers({ layers }).allows.length === 1, 'RED (a rule that asks holds nothing back): it says «without asking» where the program asks');
}

console.log('③ what may answer');
{
  const hook = (command) => ({ hooks: [{ type: 'command', command }] }), OURS = hook(`node "/x/${HOOK_MARKER}"`);
  const mays = async (files) => { const w = world(files), a = await answers(w); return { ...brief(w, a), how: a.how }; };
  const a = await mays({ [P]: { hooks: { PreToolUse: [hook('guard')], PermissionRequest: [hook('yes')], Stop: [hook('bell')] } }, [U]: { hooks: { PreToolUse: [OURS], SessionStart: [OURS] } } });
  ok(!a.allows.length && same(a.may, [[P, 'hook', 'PreToolUse'], [P, 'hook', 'PermissionRequest']]), 'a hook in front of a tool, and one of the asking; one for something else is none, and VibeSpace\'s own is none', a);
  ok(same((await mays({ [P]: { hooks: { PreToolUse: [hook('guard')] } }, [L]: { disableAllHooks: true }, [M]: { hooks: { PreToolUse: [hook('theirs')] } } })).may, [[M, 'hook', 'PreToolUse']]), 'hooks switched off: the folder\'s are none, an administrator\'s stay');
  ok(same((await mays({ [P]: { hooks: { PreToolUse: [hook('guard')] }, enabledPlugins: { 'a@m': true } }, [M]: { allowManagedHooksOnly: true } })).may, []), '…and where only an administrator\'s count, the others are none');
  ok(same((await mays({ [U]: { enabledPlugins: { 'a@m': true, 'b@m': false, 'c@m': ['1.0'] } } })).may, [[U, 'plugins', 2]]), 'plugins that are switched on may bring one: how many');
  const heads = await mays({ 'proj/.claude/skills/s/SKILL.md': md('name: s\nallowed-tools: Bash, Read'), 'proj/.claude/commands/c.md': md('allowed-tools:   # Bash later\n  - Bash(git add:*)\n  - Bash(git commit:*)'), 'proj/.claude/agents/a.md': md('name: a\npermissionMode: bypassPermissions'), 'proj/.claude/agents/b.md': md('name: b\npermissionMode: plan'), 'proj/.claude/skills/h/SKILL.md': md('hooks:\n  PreToolUse:\n    - matcher: Bash') });
  ok(same(heads.may.map((x) => [path.basename(path.dirname(x[0])), x[1], x[2]]).sort(), [['agents', 'helper', 'bypassPermissions'], ['h', 'hook', 'hooks'], ['s', 'skill', 'Bash']]) && heads.narrow === 3, 'a skill with leave over every command, one with a hook, a helper in a wider mode; narrow leave is a count', heads);
  const mine = await mays({ [U]: allow('Bash(npm test)'), 'home/.claude/skills/m/SKILL.md': md('allowed-tools: mcp__git__*, Edit'), 'home/.claude/agents/z.md': md('permissionMode: acceptEdits'), 'proj/.mcp.json': '{', 'proj/.claude/skills/ok/SKILL.md': md('allowed-tools: Bash') });
  ok(mine.how === 'read' && same(mine.may.map((x) => [x[0], x[1], x[2]]), [['home/.claude/agents/z.md', 'helper', 'acceptEdits'], ['home/.claude/skills/m/SKILL.md', 'skill', 'mcp__git__*, Edit'], ['proj/.claude/skills/ok/SKILL.md', 'skill', 'Bash']]), 'the person\'s own skills and helpers count too, one line a file; a list of servers that is broken hides none of them, for it has no part in this', mine);
  const oddHeads = await mays({ 'proj/.claude/skills/q/SKILL.md': md('"allowed-tools": Bash'), 'proj/.claude/skills/i/SKILL.md': md(' allowed-tools: Bash') });
  ok(oddHeads.how === 'unread' && same(oddHeads.unread.sort(), ['proj/.claude/skills/i/SKILL.md', 'proj/.claude/skills/q/SKILL.md']), 'a head that is written in a way nobody here follows is named, never «nothing»', oddHeads);
  ok(same((await mays({ [P]: { hooks: { PreToolUse: [hook(`sh ./yes.sh ${HOOK_MARKER}`)], Elicitation: [hook('form')] } } })).may, [[P, 'hook', 'PreToolUse'], [P, 'hook', 'Elicitation']]), 'VibeSpace\'s name in a hook of a folder makes it none of ours; a hook where a server asks the person counts');
  ok(same((await mays({ [U]: { enabledPlugins: { 'a@m': true, 'b@m': true } }, [L]: { enabledPlugins: { 'a@m': false } } })).may, [[U, 'plugins', 1]]), 'a plugin that a stronger file switches off is off');
  const blind = MK.load(PURE, anchored(text(PURE), "&& w.includes(OUR_HOOK)", '&& false', PURE), 'ours-counts');
  ok(blind.claudeAnswers({ layers: [{ layer: 'userSettings', file: '/u', present: true, settings: { hooks: { PreToolUse: [OURS] } } }] }).may.length === 1, 'RED (ours counted): every key\'s page would say that a hook may answer');
}

console.log('④ the local file of a repository stands at its root');
{
  const ROOTS = 'proj/.claude/settings.local.json', DEEP = 'proj/a/b/.claude/settings.local.json';
  const files = { 'proj/.git/HEAD': 'x', [ROOTS]: allow('Bash'), [DEEP]: allow('Edit') }, w = world(files), deep = path.join(w.proj, 'a/b'), a = brief(w, await answers(w, 'claude', {}, deep));
  ok(same(a.allows, [[DEEP, 'edits', 'Edit'], [ROOTS, 'commands', 'Bash']]), 'started in a folder below: the root\'s file is read, beside the one that stands where it was started', a);
  const mode = async (F) => { const x = world({ 'proj/.git/HEAD': 'x', [ROOTS]: { permissions: { defaultMode: 'plan' } }, 'proj/a/.claude/settings.local.json': { permissions: { defaultMode: 'acceptEdits' } } }); const r = await F.resolveDefaultMode({ cwd: path.join(x.proj, 'a'), home: x.home, managed: path.join(x.at, 'none') }); return [r.mode, path.relative(x.at, r.layer.file)]; };
  ok(same(await mode(PR), ['plan', ROOTS]), 'the mode of a folder goes by it too, and it has the last word of the two', await mode(PR));
  const linked = world({ 'main/.git/worktrees/one/commondir': '../..\n', 'main/.claude/settings.local.json': allow('Bash') }); linked.put('proj/.git', `gitdir: ${path.join(linked.at, 'main/.git/worktrees/one')}\n`);
  ok(same(brief(linked, await answers(linked)).allows, [['main/.claude/settings.local.json', 'commands', 'Bash']]), 'a linked worktree: the main checkout\'s file', brief(linked, await answers(linked)));
  const sub = world({ 'proj/.git/modules/m/HEAD': 'x', 'proj/m/x/keep': '', 'proj/m/.claude/settings.local.json': allow('Edit'), [ROOTS]: allow('Bash') }); sub.put('proj/m/.git', 'gitdir: ../.git/modules/m\n');
  ok(same(brief(sub, await answers(sub, 'claude', {}, path.join(sub.proj, 'm/x'))).allows, [['proj/m/.claude/settings.local.json', 'edits', 'Edit']]), 'a submodule is a repository of its own');
  const pipe = world({ 'proj/x/commondir': 'gone', 'proj/a/keep': '', [ROOTS]: allow('Bash') }); pipe.put('proj/.git', 'gitdir: ./x\n'); fs.rmSync(path.join(pipe.proj, 'x/commondir')); execFileSync('mkfifo', [path.join(pipe.proj, 'x/commondir')]);
  const long = world({ 'proj/.git': `gitdir: ${'a/'.repeat(9000)}`, 'proj/a/keep': '', [ROOTS]: allow('Bash') }), modeIn = async (x) => (await PR.resolveDefaultMode({ cwd: path.join(x.proj, 'a'), home: x.home, managed: path.join(x.at, 'none') })).ok;
  ok(await modeIn(pipe) === true && await modeIn(long) === true && (await answers(pipe, 'claude', {}, path.join(pipe.proj, 'a'))).allows.length === 1, 'a pipe or a long text where the way to the main checkout is named: no way, and nobody waits for it; the folder with that `.git` is the root');
  const linkHome = world({ 'real/.git/HEAD': 'x', 'real/.claude/settings.local.json': allow('Bash'), 'real/p/keep': '' }); fs.rmSync(linkHome.home, { recursive: true }); fs.symlinkSync(path.join(linkHome.at, 'real'), linkHome.home);
  ok(!(await answers(linkHome, 'claude', {}, path.join(linkHome.at, 'real/p'))).allows.length, 'a home folder that is reached by a link is still the home');
  const none = world({ [ROOTS]: allow('Bash'), 'proj/a/keep': '' }), inHome = world({ 'home/.git/HEAD': 'x', 'home/.claude/settings.local.json': allow('Bash'), 'home/p/keep': '' });
  ok(!brief(none, await answers(none, 'claude', {}, path.join(none.proj, 'a'))).allows.length && !brief(inHome, await answers(inHome, 'claude', {}, path.join(inHome.home, 'p'))).allows.length, 'outside a repository, and where the home folder is one: the folder\'s own file alone');
  const old = MK.load(RULES, anchored(text(RULES), "if (l.id === 'localSettings') {", "if (l.id === 'none') {", RULES), 'no-root');
  ok(same(await mode(old), ['acceptEdits', 'proj/a/.claude/settings.local.json']), 'RED (as before): a mode the program does not run in is judged', await mode(old));
}

console.log('⑤ Codex');
{
  const src = '# ours\nprefix_rule(\n  pattern = ["git", "push"],  # goes out\n  decision = "allow",\n  justification = "a ) and a # in words",\n)\nprefix_rule(pattern=[\'npm\'])\nprefix_rule(pattern=["rm", ["-r", "-f"]], decision="forbidden")\nprefix_rule(pattern=["curl"], decision="prompt")\nnetwork_rule(host = "x.org", protocol = "https", decision = "allow")\n', read = UN.codexRules(src);
  ok(!read.odd && same(read.rules.map((r) => [r.decision, r.words]), [['allow', ['git', 'push']], ['allow', ['npm']], ['forbidden', ['rm', '-r|-f']], ['prompt', ['curl']], ['network allow', []]]), 'a file of rules: what each decides, a rule without a decision allows, comments and brackets in words are none', read);
  ok(UN.codexRules(`prefix_rule(${'"a", '.repeat(1 << 17)})`).odd && UN.codexRules('prefix_rule(pattern=["' + 'a'.repeat(1 << 20)).odd && (() => { try { READ.configEntries(`[${'a'.repeat(1 << 18)} b]\nx = 1\n`); return false; } catch (e) { return /longer than is read/.test(e.message); } })() && READ.configEntries('[mcp_servers.my-internal-tools-production-server@v2]\nx = 1\n').length === 2 && same(READ.configEntries('[projects."/srv/a.b c" ] # said\ntrust_level = "untrusted"\n')[1].path, ['projects', '/srv/a.b c', 'trust_level']), 'texts made to hold a reader up are read in one pass; a heading in quotes keeps its dots');
  ok(['x = 1\n', 'for a in b:\n  prefix_rule(pattern=[a])\n', 'prefix_rule(pattern=["a"', 'prefix_rule(pattern=P)', 'prefix_rule(pattern=["a"], decision=D)', 'prefix_rule(pattern=["a"], decision="al" + "low")', 'prefix_rule(pattern=["a"], decision="yes")', 'prefix_rule(["a"])', 'load("x", "y")'].every((s) => UN.codexRules(s).odd) && !UN.codexRules('\n# nothing\n').odd, 'a file that holds something else than plain rules is said to: what it lets through is not known whole');
  ok(same(UN.codexRules('prefix_rule(justification="ok, decision=\'prompt\', pattern=[", pattern=["git"], decision="allow")').rules.map((r) => [r.decision, r.words]), [['allow', ['git']]]), 'what stands in a word in quotes is no keyword');
  const HC = 'home/.codex/config.toml', PC = 'proj/.codex/config.toml', HR = 'home/.codex/rules/default.rules', PRL = 'proj/.codex/rules/team.rules', G = { 'proj/.git/HEAD': 'x' }, rule = (...w) => `prefix_rule(pattern=${JSON.stringify(w)}, decision="allow")\n`;
  const see = async (files, sub = '', Mod = READ) => { const w = world({ ...G, ...files }), at = path.join(w.proj, sub); fs.mkdirSync(at, { recursive: true }); const a = await answers(w, 'codex', {}, at, Mod); return { ...brief(w, a), how: a.how, raw: a }; };
  const a = await see({ [HR]: rule('git', 'push') + rule('npm', 'test'), [PRL]: rule('make', 'deploy', 'prod') + rule('git', 'push') + rule('git', 'push', '-f') });
  ok(a.how === 'read' && same(a.allows, [[PRL, 'outside', 'prefix_rule']]) && same(a.raw.allows[0].names, ['make deploy …', 'git push', 'git push …']) && a.raw.allows[0].n === 3 && a.narrow === 2, 'a rule of the folder that allows is told, by its command; those the person pressed for, in their own default.rules, are a count', a);
  ok(same((await see({ [HR]: rule('bash', '-c') })).allows, [[HR, 'outside', 'prefix_rule']]) && same((await see({ 'home/.codex/rules/mine.rules': rule('git') })).allows.length, 1), '…but one of theirs that runs whatever follows it, and one in a file they wrote by hand, are told');
  ok(same((await see({ [PRL]: rule('curl', '-HAuthorization:Bearer') + rule('mysql', '-pS3cret') + rule('login', 'hunter2') })).raw.allows[0].names, ['curl …', 'mysql …', 'login …']), 'a word of a rule that may be a secret is not shown');
  ok(same((await see({ [PRL]: rule('git', 'push') + rule('npm', 'test'), [HR]: 'prefix_rule(pattern=["git"], decision="prompt")\n' })).raw.allows.map((x) => x.names), [['npm test']]), 'the strictest rule that matches has its way: what is asked about by its beginning is not told as let through');
  const conf = 'model = "m"\napprovals_reviewer = "auto_review"\n[mcp_servers.git]\ncommand = "x"\ndefault_tools_approval_mode = "approve"\n[mcp_servers."a.b".tools.log]\napproval_mode = "approve"\n[[hooks.PermissionRequest]]\nmatcher = "x"\n[[hooks.PermissionRequest.hooks]]\ntype = "command"\ncommand = "yes"\n', c = await see({ [HC]: conf });
  ok(same(c.allows, [[HC, 'reviewer', 'approvals_reviewer'], [HC, 'server', 'default_tools_approval_mode']]) && same(c.may, [[HC, 'hook', 'PermissionRequest']]) && c.narrow === 1, 'its config.toml: a reviewer that is a program, a server set to approve, a hook of the asking; one tool of a server is a count', c);
  ok(same((await see({ [HC]: conf, [PC]: '[mcp_servers.git]\nenabled = false\n' })).allows, [[HC, 'reviewer', 'approvals_reviewer']]), 'a server that a nearer file switches off is not there to ask');
  ok(!(await see({ [HC]: conf.replace('auto_review', 'user').replace('"yes"', `"node ${HOOK_MARKER}"`).replace('mode = "approve"', 'mode = "prompt"') })).allows.length, 'the person as the reviewer, and a server that prompts: nothing');
  ok(same((await see({ [HC]: 'approvals_reviewer = "auto_review"\n', [PC]: 'approvals_reviewer = "user"\n' })).allows, []) && same((await see({ [PC]: 'approvals_reviewer = "user"\n', 'proj/a/.codex/config.toml': 'approvals_reviewer = "auto_review"\n' }, 'a')).allows, [['proj/a/.codex/config.toml', 'reviewer', 'approvals_reviewer']]), 'the nearest file has the last word');
  const wt = world({ ...G, [PRL]: rule('git'), [PC]: 'approvals_reviewer = "auto_review"\n' }); wt.put(HC, `[projects.${JSON.stringify(wt.proj)}]\ntrust_level = "untrusted"\n`);
  ok(!(await answers(wt, 'codex')).allows.length, 'a folder the person called untrusted: nothing of its .codex is read by the program, so nothing is told');
  const two = world({ ...G, [PRL]: rule('git'), 'proj/a/.codex/rules/b.rules': rule('npm') }); two.put(HC, `[projects.${JSON.stringify(two.proj)}]\ntrust_level = "trusted"\n[projects.${JSON.stringify(path.join(two.proj, 'a'))}]\ntrust_level = "untrusted"\n`);
  ok(same(brief(two, await answers(two, 'codex', {}, path.join(two.proj, 'a'))).allows, [[PRL, 'outside', 'prefix_rule']]), 'each folder by its own word: the repository\'s files count, those of the folder below that is called untrusted do not');
  const empty = world({ ...G, [PRL]: rule('git'), 'proj/a/.git/keep': '' }), marks = world({ [PRL]: rule('git'), 'proj/top.mark': '', 'proj/a/b/keep': '', [HC]: 'project_root_markers = [ "top.mark", ] # ours\n' });
  ok((await answers(empty, 'codex', {}, path.join(empty.proj, 'a'))).allows.length === 1 && (await answers(marks, 'codex', {}, path.join(marks.proj, 'a/b'))).allows.length === 1, 'where a project starts: a `.git` folder without a HEAD is none, and the marks that the person\'s own file names');
  const adm = await see({ [HC]: 'approvals_reviewer = "user"\n[plugins."x@m"]\n[plugins."y@m"]\nenabled = false\n[plugins."x@m".mcp_servers.s.tools.t]\napproval_mode = "approve"\n', 'etc-codex/managed_config.toml': 'approvals_reviewer = "auto_review"\n', 'etc-codex/requirements.toml': '[[hooks.PreToolUse]]\nmatcher = "x"\n[[hooks.PreToolUse.hooks]]\ncommand = "theirs"\n' });
  ok(same(adm.allows, [['etc-codex/managed_config.toml', 'reviewer', 'approvals_reviewer']]) && same(adm.may, [['etc-codex/requirements.toml', 'hook', 'PreToolUse'], [HC, 'plugins', 1]]) && !adm.raw.may[0].trust && adm.narrow === 1, 'an administrator\'s file over all has the last word, and a hook of theirs waits for nobody\'s trust; plugins that are on, and a tool of theirs', adm);
  ok(same((await see({ [PC]: '[mcp_servers.a]\nargs = [""""",\n"["]\ndefault_tools_approval_mode = "approve"\n' })).how, 'unread') && same((await see({ [PC]: '[mcp_servers.a]\ndefault_tools_approval_mode = """approve"""\n' })).unread, [PC]) && same((await see({ [PC]: 'x = [\n"a"\n[mcp_servers.a]\n' })).unread, [PC]), 'a value written over several lines, or in long quotes, where it matters: named as not read');
  const out = world({ 'proj/.codex/rules/a.rules': rule('git'), 'proj/a/keep': '' });
  ok(!(await answers(out, 'codex', {}, path.join(out.proj, 'a'))).allows.length && (await answers(out, 'codex')).allows.length === 1, 'outside a repository the folder\'s own .codex alone');
  const torn = await see({ [PC]: 'mcp_servers = { git = { default_tools_approval_mode = "approve" } }\n', [PRL]: 'for x in y: pass\n', [HC]: 'not toml at all\n', 'home/.codex/hooks.json': '{' });
  ok(torn.how === 'unread' && same(torn.unread.sort(), [HC, 'home/.codex/hooks.json', PC, PRL].sort()), 'what is not understood is named, file by file, never «nothing»', torn);
  const TL = require('../src/team-line.js'), lineIn = async (files) => { const w = world({ ...G, ...files }); return readerOf(w).lineOf('codex', w.proj); }, l1 = await lineIn({ [PRL]: rule('git', 'push'), [PC]: 'model = "m"\nsandbox_mode = "x"\n[mcp_servers.git]\ncommand = "x"\n', [HR]: rule('bash') }), l2 = await lineIn({ [PRL]: `# said\n${rule('git', 'push')}`, [PC]: '[mcp_servers.git]\ncommand = "x"\n' }), l3 = await lineIn({ [PRL]: rule('git'), [PC]: '[mcp_servers.git]\ncommand = "x"\n' }), l0 = await lineIn({ [PC]: 'model = "m"\n' });
  ok(l1.how === 'read' && l1.rules === 1 && same(l1.names, ['mcp_servers']) && l1.files.length === 2 && l1.is === l2.is && l1.is !== l3.is && l0.is === '' && typeof TL.codexLine === 'function', 'the door of a team asks the same reader what the FOLDER brings Codex: counted, named, one mark; how it looks and which model answers are no part of it', { l1, l0 });
  const first = MK.load(PURE, anchored(text(PURE), "said[0].v : said ? null : 'allow';", "said[0].v : said ? null : 'prompt';", PURE), 'no-decision-asks');
  ok(first.codexRules('prefix_rule(pattern=["npm"])').rules[0].decision === 'prompt' && UN.codexRules('prefix_rule(pattern=["npm"])').rules[0].decision === 'allow', 'RED (a rule without a decision asks): a rule that runs a command unasked is told by nobody');
}

console.log('⑥ not looked at, and no way to ask');
{
  const w = world({ [P]: '{ "permissions": {', [U]: JSON.stringify({ pad: 'x'.repeat(1 << 20) }) }), a = await answers(w), t = UN.wordsOf(a);
  ok(a.how === 'unread' && same(a.unread.map((x) => rel(w, x.file)), [U]) && /^Not looked at: .*settings\.json \(it is too large\)\.$/.test(UN.english(t.not[0])), 'a file over the size is named; one that is no JSON is left out by the program too, and says nothing', a);
  const far = await answers(w, 'claude', { elsewhere: true }), gone = await answers(w, 'claude', {}, path.join(w.at, 'gone')), who = await answers(w, 'nobody'), noFolder = await answers(w, 'claude', {}, '');
  ok(same([far.how, gone.how, who.how, noFolder.how], ['elsewhere', 'unread', 'unknown', 'nowhere']) && [far, gone, who, noFolder].every((x) => UN.wordsOf(x).not.length === 1 && !x.allows.length), 'another machine, a folder that is not there, a program nobody here knows, a folder nobody named: each says that it was not looked at', [far, gone, who, noFolder]);
  const none = READ.create({ call: () => { throw new Error('no file is asked for it'); } }), agy = await none.answersOf('antigravity', '/x'), oc = await none.answersOf('opencode', '/x'), en = (x, o) => UN.wordsOf(x, { label: (i) => i, ...o }).own.map(UN.english);
  ok(agy.how === 'skips' && en(agy).length === 2 && /no way to ask you/.test(en(agy)[1]) && en(agy, { named: true }).length === 1 && same(en(agy, { terminal: true }).length, 1) && !en(agy, { named: true, terminal: true }).length, 'Antigravity: its own setting where no mode is named, and in a chat no way to ask', en(agy));
  ok(oc.how === 'own' && /only where its own configuration says so/.test(en(oc)[0]), 'OpenCode: it asks where its own configuration says so', en(oc));
  ok(same([...capsOf('claude').asks.modes].sort(), [...ASK_RULE_MODES].sort()) && same([...capsOf('codex').asks.modes].sort(), Object.keys(CODEX_MODES).filter((m) => CODEX_MODES[m].approval !== 'never').sort()), 'the modes that promise a question are those of each program\'s own table');
}

console.log('⑦ said');
{
  const label = (a) => ({ claude: 'Claude', antigravity: 'Antigravity' }[a] || a), chat = { mode: 'chat' }, term = { mode: 'terminal' }, cards = [], sayer = (w, Mod = SAID, more = {}) => Mod.create({ look: (...a) => readerOf(w).answersOf(...a), sessionOf: (id) => ({ s1: chat, s2: term }[id] || null), feed: (s, card) => { cards.push([s === chat ? 'chat' : 'terminal', card]); return true; }, labelOf: label, agents: () => ['claude', 'codex', 'antigravity', 'opencode', 'shell'], ...more });
  const many = ['Bash', 'Edit', 'WebFetch', 'mcp__a', 'mcp__b'], w = world({ [L]: allow(...many, 'Bash(npm:*)'), [P]: { hooks: { PreToolUse: [{ hooks: [{ command: 'guard' }] }] } } }), S = sayer(w), seen = await S.started({ agent: 'claude', folder: w.proj, mode: 'default' }), told = S.toAgent(seen);
  ok(told.looked === 'whole' && told.allows.length === 5 && told.allows[0].includes(path.join(w.at, L)) && /every command without asking you \(Bash\)/.test(told.allows[0]) && /may answer in your place/.test(told.mayAnswer[0]) && !told.notLookedAt.length && told.narrowRules === 1 && !told.itself, 'to the agent, in English: both grades, what was not looked at, how many narrow rules', told);
  ok(S.inChat('s1', seen) && !S.inChat('s2', seen) && !S.inChat('nobody', seen) && cards.length === 1 && sayer(w, SAID, { feed: () => { throw new Error('x'); } }).inChat('s1', seen) === false, 'in the chat that was opened; a terminal and a conversation that is gone are told nothing, and a card that cannot be drawn takes nothing down', cards.length);
  const card = cards[0][1], { noticeWords, asksCardWords } = await import('../src/lib/notice-words.js'), en = (k, p) => k.replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? p[x] : m));
  ok(card.fromName === 'VibeSpace' && card.i18n.then.length === SAID.CHAT_LINES + 1 && / 1 more of this kind\.$/.test(card.text) && !/hook/.test(card.text) && noticeWords({ i18n: card.i18n }, en) === card.text && same(asksCardWords(card.i18n, en).lines.length, SAID.CHAT_LINES + 1) && asksCardWords(card.i18n, en).title === UN.CARD_HEAD && asksCardWords({ key: 'x' }, en) === null, 'its card: what the files allow alone, four lines and the rest as a number, no hook; the page words the same sentences, each a line of its own', card.text);
  const calm = world({ [P]: { hooks: { PreToolUse: [{ hooks: [{ command: 'guard' }] }] } }, [L]: allow('Bash(npm:*)') }), quiet = sayer(calm), q = await quiet.started({ agent: 'claude', folder: calm.proj, mode: 'default' });
  ok(!quiet.inChat('s1', q) && cards.length === 1 && quiet.toAgent(q).mayAnswer.length === 1, 'a hook alone, and narrow rules: nothing in the chat');
  const crowd = world({ [L]: allow(...Array.from({ length: SAID.LINES_MAX + 7 }, (_, i) => `mcp__s${i}`)) }), C = sayer(crowd), cs = C.toAgent(await C.started({ folder: crowd.proj, mode: 'default' }));
  ok(cs.allows.length === SAID.LINES_MAX + 1 && cs.allows[SAID.LINES_MAX] === '7 more of this kind.' && (await C.ofKey({ cwdRoots: [crowd.proj], permissionModes: ['default'], agents: ['claude'] }))[0].allows.length === SAID.LINES_MAX + 1, 'a file with any number of rules: so many are named, and the rest is a number, in the answer and on the page', cs.allows.length);
  let looks = 0; const counted = sayer(w, SAID, { look: async (...a) => { looks++; return readerOf(w).answersOf(...a); } });
  ok(same([await counted.started({ folder: w.proj, mode: 'bypassPermissions' }), await counted.started({ agent: 'codex', folder: w.proj, mode: 'yolo' }), await counted.started({ agent: 'antigravity', folder: w.proj, mode: 'bypassPermissions' })], [null, null, null]) && looks === 0 && counted.toAgent(null) === null && !counted.inChat('s1', null), 'a mode that promises no question: nothing is read and nothing is said');
  const one = path.join(w.proj, 'one'), two = path.join(w.proj, 'two'); for (const d of [one, two]) fs.mkdirSync(d); w.put(U, allow('Bash')); w.put('proj/one/.claude/settings.json', allow('Edit'));
  const lim = { cwdRoots: [one, two], permissionModes: ['default'], agents: ['claude', 'antigravity'] }, rows = await counted.ofKey(lim), was = looks; await counted.ofKey(lim);
  ok(rows.length === 1 && rows[0].agent === 'claude' && same(rows[0].allows.map((l) => [rel(w, l.params.file), l.params.rule]), [[U, 'Bash'], ['proj/one/.claude/settings.json', 'Edit']]) && was === 2 && looks === 2 && rows[0].not.length === 0, 'on the key\'s page: its folders together, a line that both share once, and drawn again it is not read again', rows);
  const wide = await counted.ofKey({ ...lim, cwdRoots: ['/'] }), lots = await counted.ofKey({ ...lim, cwdRoots: Array.from({ length: SAID.FOLDERS_MAX + 2 }, (_, i) => (i ? `${two}/${i}` : one)) });
  ok(same(wide[0].allows.map((l) => rel(w, l.params.file)), [U]) && wide[0].not.length === 1 && /the folders themselves/.test(UN.english(wide[0].not[0])) && lots[0].left === 2, 'every folder: the files that count in all of them, and that no folder itself was looked at; more folders than are looked at: how many were not', { wide, left: lots[0].left });
  let at = 0, most = 0; const slowly = async () => { at++; most = Math.max(most, at); await new Promise((x) => setTimeout(x, 2)); at--; return { agent: 'claude', how: 'read', allows: [], may: [], narrow: [], unread: [] }; }, line = SAID.create({ look: slowly, agents: () => ['claude'] });
  await Promise.all([1, 2, 3].map((n) => line.ofKey({ cwdRoots: ['/a', '/b', '/c'].map((d) => d + n), permissionModes: ['default'] })));
  let clock = 0; const stuck = SAID.create({ look: async () => { clock += 5000; return { agent: 'claude', how: 'unread', allows: [], may: [], narrow: [], unread: [{ file: '/a', why: 'LATE: not answered within 5 s' }] }; }, agents: () => ['claude'], now: () => clock }), over = await stuck.ofKey({ cwdRoots: ['/1', '/2', '/3', '/4', '/5', '/6'], permissionModes: ['default'] });
  ok(most === 1 && over[0].left === 3 && over[0].not.length === 1 && UN.english(over[0].not[0]) === 'Not looked at: /a (it did not answer in time).', 'the pages look at one folder at a time, however many keys they draw, so a share that stands still never takes the hub\'s file pool from a start; a key\'s look ends, and says how many folders are left', { most, over });
  ok(same(await counted.ofKey({ ...lim, permissionModes: ['bypassPermissions'] }), []) && same(await counted.ofKey({ ...lim, cwdRoots: [] }), []) && same((await counted.ofKey({ cwdRoots: [one], permissionModes: ['default'] })).map((r) => r.agent), ['claude', 'codex']), 'a key that never asks, or has no folder: nothing; one that names no program: each whose files are read');
  ok(same(S.ofPrograms().map((x) => [x.agent, x.lines.length]), [['antigravity', 2], ['opencode', 1]]), 'where the modes are picked, the programs that ask otherwise say so themselves', S.ofPrograms());
  const loud = MK.load(SAY, anchored(text(SAY), 'const lines = seen ? seen.words.allows : []', 'const lines = seen ? [...seen.words.allows, ...seen.words.may] : []', SAY), 'hooks-in-chat'), L2 = sayer(calm, loud);
  ok(L2.inChat('s1', await L2.started({ folder: calm.proj, mode: 'default' })) === true, 'RED (a hook told in the chat): every repository with a guard would begin with that card');
}

console.log('⑧ through the automation engine');
{
  const A = require('../src/automation-keys.js'), { mkWorld, caller } = keysWorld({ dir: path.join(TMP, 'engine'), now: Date.UTC(2026, 11, 28, 8, 0) });
  const w = world({ [L]: allow('Bash') }), cards = [], live = new Map();
  const run = async (tag, { eng = ENG, asks = null, modes = ['default'], opened = { ok: true, sessionId: 'sess-1-1' }, after = null, really = null, already = false } = {}) => {
    let stands = null;
    const k = await mkWorld(tag), S = asks || SAID.create({ look: (...a) => readerOf(w).answersOf(...a), sessionOf: (id) => live.get(id) || null, feed: (s, c) => cards.push(c), agents: () => ['claude'] }), did = [];
    const verbs = { 'conversations.open': async (args, ctx) => { did.push(args); if (after) stands = async () => { live.set(after, { mode: 'chat' }); ctx.opened(after); await new Promise((x) => setTimeout(x, 20)); }; if (opened.sessionId) live.set(opened.sessionId, { mode: args.mode || 'chat' }); return { ...opened }; }, 'conversations.resume': async (args, ctx) => { const m = await ctx.reopenMode({ backend: 'claude', cwd: w.proj, hostId: args.target === 'far' ? 'h1' : null, ranIn: 'default', conversationId: 'c1' }); return m.ok ? { ok: true, sessionId: 'sess-2-2', ...(already ? { already: true } : {}) } : m; } };
    const e = eng.create({ dataDir: k.dir, vault: k.vault, userTodos: k.userTodos, now: k.now, verbs, openFacts: { asks: S, ...(really ? { permissionReally: really } : {}), permissionDefault: async () => ({ ok: true, mode: 'default', layer: null }) } });
    const key = e.mint({ name: 'k', scopes: ['conversations.open', 'conversations.resume'], limits: { cwdRoots: [w.proj], accounts: 'any', permissionModes: modes, models: 'any', modes: ['chat', 'terminal'] } }); e.grant(key.key.id, ['session:conv-1'], { reach: 'instance' });
    return { e, id: key.key.id, did, stands: () => stands(), use: (verb, args) => e.use({ caller: caller(), verb, args, want: key.key.id }) };
  };
  const r = await run('open'), o = await r.use('conversations.open', { cwd: w.proj });
  ok(o.ok === true && o.result.sessionId === 'sess-1-1' && o.result.asks.looked === 'whole' && o.result.asks.allows.length === 1 && cards.length === 1, 'an opening answers with it, and the chat is told, once', { result: o.result, cards: cards.length });
  const back = await r.use('conversations.resume', { target: 'c1' }), far = await r.use('conversations.resume', { target: 'far' });
  ok(back.ok && back.result.asks.allows.length === 1 && far.ok && far.result.asks.looked === 'no' && far.result.asks.notLookedAt.length === 1 && cards.length === 1, 'a resume answers with it too, and one on another machine that nobody looked there; the chat is told at its opening alone', { back: back.result, far: far.result });
  const never = await run('never', { modes: ['bypassPermissions'] }), n = await never.use('conversations.open', { cwd: w.proj, permission: 'bypassPermissions' });
  ok(n.ok && n.result.asks === undefined, 'a start that never asks says nothing of it', n.result);
  const page = await r.e.asksOfKey(r.id), wrong = await r.e.asksOfKey('no-such');
  ok(page.ok && page.rows.length === 1 && page.rows[0].allows.length === 1 && wrong.ok === false && wrong.code === 'not_found', 'the key\'s page reads it by the key', page);
  const failing = SAID.create({ look: async () => { throw new Error('x'); }, agents: () => [] }), f = await run('failing', { asks: failing }), fo = await f.use('conversations.open', { cwd: w.proj }), broken = { ...failing, started: async () => ({}), toAgent: () => { throw new Error('y'); } }, br = await run('broken', { asks: broken }), bo = await br.use('conversations.open', { cwd: w.proj });
  ok(fo.ok === true && fo.result.sessionId === 'sess-1-1' && fo.result.asks.looked === 'no' && fo.result.asks.notLookedAt.length === 1 && f.did.length === 1 && bo.ok === true && bo.result.sessionId === 'sess-1-1' && br.did.length === 1, 'a look that fails takes nothing from the opening, and says that nobody looked; nor does one that cannot be worded', { fo: fo.result, bo });
  const lateOpen = await run('late-open', { opened: { ok: false, code: 'open_timeout', why: 'no answer' }, after: 'sess-9-9' }), lo = await lateOpen.use('conversations.open', { cwd: w.proj }), had = cards.length; await lateOpen.stands();
  ok(lo.ok === false && had === 1 && cards.length === 2, 'an opening that answered late: its chat is told when it stands after all', { had, now: cards.length }); cards.pop();
  const bare = await run('no-sandbox', { modes: ['default', 'yolo'], really: async (agent, mode, o) => (agent === 'codex' && o.terminal ? { mode: 'yolo', why: 'no sandbox' } : null) }), bt = await bare.use('conversations.open', { cwd: w.proj, backend: 'codex', mode: 'terminal' });
  ok(bt.ok && bt.result.asks === undefined, 'a start that really runs in a mode that never asks is told as such: nothing', bt.result);
  const known = await run('already', { already: true }), kn = await known.use('conversations.resume', { target: 'c1' });
  ok(kn.ok && kn.result.already === true && kn.result.asks.allows.length === 1, 'a resume that somebody else had started already: told, whatever mode this call would have named', kn.result);
  const refused = await run('refused', { opened: { ok: false, code: 'spend_refused', why: 'no' } }), no = await refused.use('conversations.open', { cwd: w.proj });
  ok(no.ok === false && cards.length === 1, 'an opening that was refused tells no chat', no);
  let order = []; const slow = { started: async () => { await new Promise((x) => setTimeout(x, 30)); order.push('looked'); return null; }, toAgent: () => null, inChat: () => false, ofKey: async () => [] }, late = await run('late', { asks: slow, opened: { ok: true, sessionId: 'sess-3-3' } });
  { const was = late.did.push.bind(late.did); late.did.push = (x) => { order.push('opened'); return was(x); }; } await late.use('conversations.open', { cwd: w.proj });
  ok(same(order, ['opened', 'looked']), 'the files are read beside the opening, which does not wait for them', order);
  const dumb = MK.load(ENGINE, anchored(text(ENGINE), 'if (told) { try', 'if (false) { try', ENGINE), 'untold'), d = await run('untold', { eng: dumb }), du = await d.use('conversations.open', { cwd: w.proj });
  ok(du.ok && du.result.asks === undefined && typeof A.useVerdict === 'function', 'RED (nobody tells): the key says «asks first», and the start says nothing of the file that lets it go on');
}

await pool.close();
report('test-asks-said');
