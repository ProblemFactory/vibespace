#!/usr/bin/env node
// test-team-line — WHAT A FOLDER'S OWN FILES GIVE THE PROGRAM THAT IS OPENED IN IT (src/team-line.js, src/server/team-line-read.js; row B-5418, 主开发 r16127 / r18278, lane bl-design). The files are
// real, the reader is the product's, and it asks the product's own file pool: nowhere a stand-in of what reads a settings file. No agent program runs.
//   ① what counts: the folder's own settings, its servers, the heads of its agents, commands and skills, in it and above it; and what does not
//   ② not read is said, never «sets nothing»
//   ③ a share that stands still: the answer comes back by its bound, by the file's name, and the pool answers the next question
//   ④ a program whose rules stand elsewhere: nothing is read and nothing is said of it
//   ⑤ one mark of all of it: the same for the same, another for each change
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}: ${n}`); if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, e === undefined ? '' : JSON.stringify(e)); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const { SafeFs } = require('../src/safe-fs.js'), TL = require('../src/team-line.js'), READ = require('../src/server/team-line-read.js');
const MK = mutantCopies('team-line', REPO), TMP = (() => { const d = scratch('team-line'); fs.mkdirSync(d, { recursive: true }); return fs.realpathSync(d); })(), PURE = 'src/team-line.js', READER = 'src/server/team-line-read.js';
const pool = new SafeFs({ poolSize: 1, name: 'team-line' });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });

let made = 0;
/** a world of its own: a home, a project, and the files named by their place → the paths */
const world = (files = {}) => {
  const at = path.join(TMP, `w${++made}`), P = { home: path.join(at, 'home'), config: path.join(at, 'config'), proj: path.join(at, 'proj') };
  for (const d of Object.values(P)) fs.mkdirSync(d, { recursive: true });
  const put = (where, body) => { const f = path.join(at, where); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof body === 'string' ? body : JSON.stringify(body)); return f; };
  for (const [where, body] of Object.entries(files)) put(where, body);
  return { ...P, at, put };
};
const NONE = '/etc/claude-code';   // a machine's own managed settings are no part of a leg: the pool is not asked for them
const asked = (p, ask) => (p.path.startsWith(NONE) ? Promise.reject(Object.assign(new Error('none here'), { code: 'ENOENT' })) : ask());
const readerOf = (w, more = {}, Mod = READ) => Mod.create({ call: (op, p, o) => asked(p, () => pool.call(op, p, o)), home: () => w.home, configDir: () => '', ...more });
const lineIn = (w, folder = w.proj, more = {}, Mod = READ) => readerOf(w, more, Mod).lineOf('claude', folder);
const allow = (n, tag = 'x') => Array.from({ length: n }, (_, i) => `Bash(${tag}-${i}:*)`);
const md = (head, body = 'Do it.') => `---\n${head}\n---\n${body}\n`, rel = (w, l) => (l.files || []).map((f) => path.relative(w.at, f));
const U = 'home/.claude/settings.json', P = 'proj/.claude/settings.json', L = 'proj/.claude/settings.local.json';

console.log('① what counts');
{
  const w = world({ [U]: { permissions: { defaultMode: 'acceptEdits', allow: allow(14), additionalDirectories: ['/srv/a'] }, hooks: { Stop: [] } }, [P]: { permissions: { allow: ['Bash(npm test:*)'], deny: ['Read(.env)'], defaultMode: 'plan' }, hooks: { Stop: [{ command: 'echo HUSH' }] }, model: 'opus' } }), l = await lineIn(w);
  ok(l.how === 'read' && l.folder === w.proj && l.rules === 1 && same(l.names, ['deny', 'hooks']) && same(rel(w, l), [P]) && /^[0-9a-f]{32}$/.test(l.is), 'the folder\'s own file: how many rules are never asked about, what else it sets by name, and one mark of it', l);
  ok(!/npm|\.env|HUSH|echo/.test(JSON.stringify(l)), 'no word of a rule or of a hook is in it: a settings file may hold a secret');
  const nothing = { 'no settings anywhere': {}, 'what the person set in their own file': { [U]: { permissions: { allow: allow(3) }, hooks: { Stop: [] } } }, 'how it looks, and which model answers': { [P]: { model: 'opus', outputStyle: 'x', permissions: { defaultMode: 'bypassPermissions' } } }, 'an empty list': { [L]: { permissions: { allow: [] } }, 'proj/.mcp.json': {} } };
  for (const [name, files] of Object.entries(nothing)) { const r = await lineIn(world(files)); ok(r.how === 'read' && r.is === '' && !r.names.length && !r.files.length, `${name}: nothing that counts`, r); }
  const every = await lineIn(world({ [P]: { permissions: { allow: allow(201), additionalDirectories: ['/srv'] } }, [L]: { autoTrust: true } })); ok(every.rules === 201 && same(every.names, ['additionalDirectories', 'autoTrust']), 'every rule is counted, both files of the folder, and a key that nobody here knows', every);
  const known = MK.load(PURE, anchored(text(PURE), "if (k !== 'permissions' && !NO_RIGHT.includes(k)) {", "if (k === 'hooks') {", PURE), 'known-keys-alone'), blind = known.settingsFacts({ autoTrust: true });
  ok(blind.facts.length === 0 && TL.settingsFacts({ autoTrust: true }).facts.length === 1, 'RED (the keys we know alone are looked at): a setting that a later version brings is not there', blind);
  const link = path.join(w.at, 'link'); fs.symlinkSync(w.proj, link); const byLink = await lineIn(w, link);
  ok(byLink.folder === w.proj && byLink.is === l.is, 'a folder reached by a link is read, and named, where it really is', byLink);
  const own = world({ [U]: { hooks: { Stop: [] } } }), atHome = await lineIn(own, own.home);
  ok(atHome.how === 'read' && atHome.is === '', 'opened in the home folder itself: the person\'s own file stands there too, and stays the person\'s', atHome);
}
{
  const G = 'proj/.git/HEAD', serves = { mcpServers: { x: { command: 'HUSH' } } };
  const row = async (name, files, sub, want, Mod) => { const w = world(files), at = path.join(w.proj, sub); fs.mkdirSync(at, { recursive: true }); const l = await lineIn(w, at, {}, Mod); const got = [l.names, rel(w, l)]; if (want) ok(l.how === 'read' && same(got, want) && !/HUSH/.test(JSON.stringify(l)), name, l); return got; };
  await row('the servers of a `.mcp.json`, which a chat starts unasked', { 'proj/.mcp.json': serves }, '', [['mcpServers'], ['proj/.mcp.json']]);
  await row('…of one above the folder too', { [G]: 'x', 'proj/.mcp.json': serves }, 'a/b', [['mcpServers'], ['proj/.mcp.json']]);
  await row('an agent\'s file with a mode of its own; one that says what it is for and which tools it has is none', { 'proj/.claude/agents/deep/a.md': md('name: a\ndescription: d\npermissionMode: bypassPermissions'), 'proj/.claude/agents/b.md': md('name: b\ndescription: d\ntools: Read, Grep\nmodel: haiku') }, '', [['permissionMode'], ['proj/.claude/agents/deep/a.md']]);
  await row('a skill and a command that bring tools which are not asked about', { 'proj/.claude/skills/s/SKILL.md': md('name: s\nallowed-tools:\n  - Bash(HUSH:*)'), 'proj/.claude/skills/s/more.md': md('allowed-tools: Bash'), 'proj/.claude/commands/c.md': md('allowed-tools: Bash(HUSH:*)') }, '', [['allowed-tools'], ['proj/.claude/commands/c.md', 'proj/.claude/skills/s/SKILL.md']]);
  await row('…of the folders above, up to the one the repository starts in, and none beyond', { [G]: 'x', 'proj/.claude/skills/s/SKILL.md': md('allowed-tools: Bash'), '.claude/skills/t/SKILL.md': md('allowed-tools: Bash') }, 'a', [['allowed-tools'], ['proj/.claude/skills/s/SKILL.md']]);
  await row('a file whose words begin with no head', { 'proj/.claude/commands/c.md': 'allowed-tools: Bash\n---\n' }, '', [[], []]);
  await row('a head that never ends is read to the end', { 'proj/.claude/commands/c.md': '---\ndescription: d\nallowed-tools: Bash' }, '', [['allowed-tools'], ['proj/.claude/commands/c.md']]);
  await row('a line of a head that is no entry counts by itself', { 'proj/.claude/commands/c.md': md('"allowed-tools": Bash') }, '', [['?'], ['proj/.claude/commands/c.md']]);
  const near = MK.load(READER, anchored(text(READER), 'if (path.dirname(d) === d) break;', 'break;', READER), 'the-folder-alone'), red = await row('', { [G]: 'x', 'proj/.mcp.json': serves }, 'a/b', null, near);
  ok(same(red, [[], []]), 'RED (the folder alone is looked at): the servers one folder up are not there', red);
  const w = world({ 'home/.claude/skills/s/SKILL.md': md('allowed-tools: Bash') }), below = path.join(w.home, 'p'); fs.mkdirSync(below); const l = await lineIn(w, below);
  ok(l.how === 'read' && l.is === '', 'the skills of the person\'s own home folder are the person\'s, also for a folder below it', l);
}

console.log('② what was not read is said');
{
  const says = async (files, more, Mod) => { const w = world(files), l = await lineIn(w, w.proj, more, Mod); return [l.how, l.file ? path.relative(w.at, l.file) : null, l.why]; };
  const cases = [
    ['a settings file over the size', { [P]: JSON.stringify({ hooks: {}, pad: 'x'.repeat(1 << 20) }) }, P, /too large/],
    ['a settings file that is no JSON', { [L]: '{"permissions": {' }, L, /not valid JSON/],
    ['JSON that is no object', { [P]: '["allow"]' }, P, /no object/],
    ['servers that are no JSON', { 'proj/.mcp.json': '{' }, 'proj/.mcp.json', /not valid JSON/],
    ['servers that are a list', { 'proj/.mcp.json': '[]' }, 'proj/.mcp.json', /no object/],
    ['a skill over the size', { 'proj/.claude/skills/s/SKILL.md': md('name: s', 'x'.repeat(1 << 20)) }, 'proj/.claude/skills/s/SKILL.md', /more than is read of one file/],
    ['more folders under one another than are read', { 'proj/.claude/agents/1/2/3/4/5/6/7/a.md': md('name: a') }, 'proj/.claude/agents/1/2/3/4/5/6/7', /deeper than is read/],
  ];
  for (const [name, files, file, why] of cases) { const [how, at, said] = await says(files); ok(how === 'unread' && at === file && why.test(said), `${name}: not read, by the file's name`, { how, at, said: String(said).slice(0, 120) }); }
  const theirs = await says({ [U]: '{' }); ok(theirs[0] === 'read', 'the person\'s own file is not asked about here, so one that is torn says nothing of the folder', theirs);
  const w = world({ [P]: '' }); fs.rmSync(path.join(w.at, P)); execFileSync('mkfifo', [path.join(w.at, P)]);
  const pipe = await lineIn(w), none = await lineIn(w, path.join(w.at, 'gone'));
  ok(pipe.how === 'unread' && /not a plain file/.test(pipe.why) && none.how === 'unread' && /ENOENT/.test(none.why), 'a pipe in a settings file\'s place, and a folder that is not there: not read', { pipe, none });
  const many = Object.fromEntries(Array.from({ length: READ.FILES_MAX + 1 }, (_, i) => [`proj/.claude/commands/c${i}.md`, md('description: d')])), over = await says(many);
  ok(over[0] === 'unread' && /more than 400 such files/.test(over[2]), 'more files than are read of one folder: not read, never a part of them', over);
  const lax = MK.load(PURE, anchored(anchored(text(PURE), 'torn = own.find((r) => r.error || r.unread) || list(files).find((f) => f.error); if (torn)', 'torn = null; if (torn)', PURE), '; if (odd) return', '; if (!odd) return', PURE), 'errors-are-nothing'), broken = world({ [P]: '{"permissions": {' });
  const redLine = lax.readLine('claude', { layers: await require('../src/server/permission-rules.js').readClaudeLayers({ cwd: broken.proj, home: broken.home }) }, { folder: broken.proj, digest: READ.digest });
  ok(redLine.how === 'read' && redLine.is === '', 'RED (an error says nothing): «sets nothing» over a file that nobody could read', redLine);
}

console.log('③ a share that stands still');
{
  // the file is a plain one when it is looked at and a pipe nobody writes when it is opened: the pool's own worker really stands in that open
  const still = async (Mod, tag, wait) => {
    const w = world({ [P]: { permissions: { defaultMode: 'plan' } } }), f = path.join(w.at, P), p1 = new SafeFs({ poolSize: 1, name: `still-${tag}` }), bounds = []; await p1.call('stat', { path: w.home });   // the pool stands before the bound's clock starts
    const call = async (op, p, o) => { bounds.push(o && o.timeoutMs); const r = await asked(p, () => p1.call(op, p, o)); if (op === 'stat' && p.path === f) { fs.rmSync(f); execFileSync('mkfifo', [f]); } return r; };
    const got = await Promise.race([Mod.create({ call, home: () => w.home, configDir: () => '', boundMs: 600 }).lineOf('claude', w.proj), new Promise((r) => setTimeout(() => r({ how: 'still waiting' }), wait))]);
    const free = fs.openSync(f, fs.constants.O_RDWR | fs.constants.O_NONBLOCK); fs.closeSync(free);   // the thread that stood is let go
    const next = await p1.call('stat', { path: w.home }).then((s) => s.isDirectory, async () => { for (let i = 0; i < 100; i++) { await new Promise((r) => setTimeout(r, 20)); try { return (await p1.call('stat', { path: w.home })).isDirectory; } catch { /* its worker is being made anew */ } } return false; });
    await p1.close(); return { how: got.how, file: got.file ? path.relative(w.at, got.file) : null, next, bounds };
  };
  const now = await still(READ, 'now', 8000), red = await still(MK.load(READER, anchored(text(READER), '{ timeoutMs: left }', '{}', READER), 'no-bound'), 'red', 1500);
  ok(now.how === 'unread' && now.file === P && now.next === true && now.bounds.every((t) => t > 0 && t <= 600), 'a file that never answers: the line comes back within its bound as not read, by that file, and the pool answers the next question', now);
  ok(red.how === 'still waiting', 'RED (no bound handed on: the pool\'s own deadline is for one file, and longer): the dialog still waits', red);
  let t = 0; const slow = READ.create({ call: async (op, p) => { t += 1500; return asked(p, () => pool.call(op, p, { timeoutMs: 5000 })); }, home: () => world().home, configDir: () => '', now: () => t }), late = await slow.lineOf('claude', world().proj);
  ok(late.how === 'unread' && /not answered within 5 s/.test(late.why), 'five seconds are the whole line\'s, not each file\'s', late);
}

console.log('④ a program that keeps its rules elsewhere');
{
  const none = READ.create({ call: () => { throw new Error('no file is asked for it'); } });
  ok(same([await none.lineOf('opencode', '/nowhere'), await none.lineOf('antigravity', '/nowhere'), await none.lineOf('toString', '/nowhere')], [null, null, null]), 'OpenCode, Antigravity and a name nobody knows: no file is asked, and the answer is no line');   // (Codex's files are read: test-asks-said ⑤)
}

console.log('⑤ one mark of all of it');
{
  const base = { [P]: { permissions: { allow: ['Bash(npm test:*)', 'Edit(src/**)'], deny: ['Read(.env)'] }, hooks: { PreToolUse: [{ matcher: 'Bash' }] } }, 'proj/.claude/skills/s/SKILL.md': md('name: s\nallowed-tools: Read') };
  const proj = (more, extra = {}) => ({ permissions: { allow: ['Bash(npm test:*)', 'Edit(src/**)'], deny: ['Read(.env)'], ...more }, hooks: { PreToolUse: [{ matcher: 'Bash' }] }, ...extra });
  const after = async (change, Mod = TL) => { const w = world(base), of = async () => Mod === TL ? lineIn(w) : Mod.readLine('claude', { layers: await require('../src/server/permission-rules.js').readClaudeLayers({ cwd: w.proj, home: w.home }) }, { folder: w.proj, digest: READ.digest }), was = await of(); change(w); const now = await of(); return was.is && now.how === 'read' ? (now.is === was.is ? 'the same' : 'another') : now.how; };
  const rows = [
    ['nothing changed', () => { }, 'the same'],
    ['the same file written in another order, with a model', (w) => w.put(P, { model: 'sonnet', hooks: { PreToolUse: [{ matcher: 'Bash' }] }, permissions: { deny: ['Read(.env)'], allow: ['Edit(src/**)', 'Bash(npm test:*)'] } }), 'the same'],
    ['another mode in it: each start of a member names its own', (w) => w.put(P, proj({ defaultMode: 'acceptEdits' })), 'the same'],
    ['other words in a skill, under the same head', (w) => w.put('proj/.claude/skills/s/SKILL.md', md('name: s\ndescription: new\nallowed-tools: Read', 'Do more.')), 'the same'],
    ['a rule the person adds to their OWN file', (w) => w.put(U, { permissions: { allow: ['Bash(git push:*)'] } }), 'the same'],
    ['a rule moved to the folder\'s local file', (w) => { w.put(P, proj({ allow: ['Edit(src/**)'] })); w.put(L, { permissions: { allow: ['Bash(npm test:*)'] } }); }, 'the same'],
    ['one more rule', (w) => w.put(L, { permissions: { allow: ['Bash(rm:*)'] } }), 'another'],
    ['a fence taken away', (w) => w.put(P, proj({ deny: [] })), 'another'],
    ['a hook changed', (w) => w.put(P, proj({}, { hooks: { PreToolUse: [{ matcher: 'Read' }] } })), 'another'],
    ['a server', (w) => w.put('proj/.mcp.json', { mcpServers: {} }), 'another'],
    ['another tool in a skill\'s head', (w) => w.put('proj/.claude/skills/s/SKILL.md', md('name: s\nallowed-tools: Bash')), 'another'],
    ['a file that cannot be read any more', (w) => w.put(L, '{'), 'unread'],
  ];
  for (const [name, change, want] of rows) { const got = await after(change); ok(got === want, `${name} → ${want}`, got); }
  const fence = MK.load(PURE, anchored(text(PURE), "if (!['allow', 'defaultMode'].includes(k)) {", "if (!['allow', 'defaultMode', 'deny'].includes(k)) {", PURE), 'a-fence-is-nothing'), got = await after((w) => w.put(P, proj({ deny: [] })), fence);
  ok(got === 'the same', 'RED (a rule that denies is no fact): the fence goes and nobody is asked', got);
}

await pool.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
