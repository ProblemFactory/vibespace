#!/usr/bin/env node
// test-team-line — WHAT A TEAM'S WORKER MAY DO WITHOUT ASKING, AS A PERSON WAS SHOWN IT, AND WHETHER A START STILL HAS IT
// (src/team-line.js, src/server/team-line-read.js; the ready-made team's M4, 主开发 r16127, lane bl-design). The settings files are real, the reader is the
// product's, and it asks the product's own file pool: nowhere a stand-in of what resolves a mode. No agent program runs.
//   ① Claude Code's line: the mode with the layer and the file that set it, every layer's count, 201 rules and a mode, another config folder, the real folder
//   ② not read is said, never «sets nothing»: too large, no JSON, no object, no word for a mode, a pipe, more than one reading, a drop-in left out
//   ③ a share that stands still: the line comes back by its bound, by the file's name, and the pool answers the next question
//   ④ the agents VibeSpace starts with a mode: Codex by its one table, on a sandbox's yes alone; Antigravity's word as the real adapter passes it; the rest have none
//   ⑤ held against what was shown: the picked folder, a folder under it, each kind of move, and what is no move
//   ⑥ a row as a key's record holds it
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
const U = 'home/.claude/settings.json', P = 'proj/.claude/settings.json', L = 'proj/.claude/settings.local.json';

console.log('① Claude Code: the line that was read');
{
  const w = world({ [U]: { permissions: { defaultMode: 'acceptEdits', allow: allow(14), additionalDirectories: ['/srv/a'] } }, [P]: { permissions: { allow: ['Bash(npm test:*)'], deny: ['Read(.env)'] }, hooks: { Stop: [] }, model: 'opus' } }), l = await lineIn(w);
  ok(l.how === 'read' && l.mode === 'acceptEdits' && l.layer.id === 'userSettings' && l.layer.file === path.join(w.home, '.claude/settings.json') && l.folder === w.proj, 'the mode, with the layer and the file that set it', l);
  ok(same(l.layers.map((x) => [x.id, x.allow, x.dirs, x.hooks]), [['userSettings', 14, 1, false], ['projectSettings', 1, 0, true]]), 'how many never-ask rules and extra folders each layer holds, and that a folder runs hooks', l.layers);
  ok(l.own.length === 1 && l.own[0].more.length === 1 && l.own[0].less.length === 1 && l.own[0].other.length === 1 && l.own[0].other[0].startsWith('hooks:') && !/npm|\.env|Stop/.test(JSON.stringify(l)), 'what the FOLDER\'s own files let through and fence off is kept as digests, never as text; the model it names is no right', l.own);
  const bare = await lineIn(world());
  ok(bare.how === 'read' && bare.mode === 'default' && bare.layer === null && same([bare.layers, bare.own], [[], []]), 'no settings anywhere: the program\'s built-in mode, set by nobody', bare);
  const big = world({ [P]: { permissions: { allow: allow(201), defaultMode: 'bypassPermissions' } } }), whole = await lineIn(big);
  const RULES = 'src/permission-rules.js', cutRules = MK.write(RULES, anchored(text(RULES), "    if (v == null) continue;\n", "    if (v == null) continue;\n    if (rules.length >= maxRules) { truncated = true; break; }\n", RULES), 'cut-at-200');
  const cut = MK.load(PURE, anchored(text(PURE), "require('./permission-rules.js')", `require(${JSON.stringify(cutRules)})`, PURE), 'over-the-cut'), shown = cut.readLine('claude', [{ layer: 'projectSettings', file: '/p', present: true, settings: JSON.parse(fs.readFileSync(path.join(big.at, P), 'utf8')) }], { folder: big.proj, digest: READ.digest });
  ok(whole.mode === 'bypassPermissions' && whole.layers[0].allow === 201 && whole.own[0].more.length === 201 && shown.how === 'read' && shown.mode === 'default', '201 rules and a mode behind them: every rule is in the line, and the mode is (RED, the reader of 2.369.454, which cut the mode with the list: the line says «default»)', { mode: whole.mode, n: whole.layers[0], shown: shown.mode });
  const two = world({ [U]: { permissions: { defaultMode: 'plan' } }, 'config/settings.json': { permissions: { defaultMode: 'bypassPermissions' } } }), byStart = await lineIn(two, two.proj, { configDir: () => two.config }), habit = MK.load(READER, anchored(text(READER), 'configDir: configDir(), files', 'files', READER), 'home-by-habit'), red = await lineIn(two, two.proj, { configDir: () => two.config }, habit);
  ok(byStart.mode === 'bypassPermissions' && byStart.layer.file === path.join(two.config, 'settings.json') && red.mode === 'plan', 'the person\'s layer comes from the config folder the start will use (RED: the home folder\'s by habit, and the line names a mode no worker has)', { byStart: byStart.layer, red: red.mode });
  const link = path.join(w.at, 'link'); fs.symlinkSync(w.proj, link);
  ok((await lineIn(w, link)).folder === w.proj, 'a folder reached by a link is read, and named, where it really is');
}

console.log('② what was not read is said');
{
  const says = async (files, more) => { const w = world(files), l = await lineIn(w, w.proj, more); return [l.how, l.file ? path.relative(w.at, l.file) : null, l.why]; };
  const cases = [
    ['a file over the size', { [P]: JSON.stringify({ permissions: { defaultMode: 'plan' }, pad: 'x'.repeat(1 << 20) }) }, P, /too large/],
    ['a file that is no JSON', { [U]: '{"permissions": {' }, U, /not valid JSON/],
    ['JSON that is no object', { [P]: '["allow"]' }, P, /no object/],
    ['a mode that is no word', { [L]: { permissions: { defaultMode: { a: 1 } } } }, L, /holds no word/],
    ['more rules of the folder\'s own than a line is held against', { [P]: { permissions: { allow: allow(TL.OWN_MAX + 1) } } }, P, /more than the 2000/],
  ];
  for (const [name, files, file, why] of cases) { const [how, at, said] = await says(files); ok(how === 'unread' && at === file && why.test(said), `${name}: not read, by the file's name`, { how, at, said: String(said).slice(0, 120) }); }
  const w = world({ [P]: '' }); fs.rmSync(path.join(w.at, P)); execFileSync('mkfifo', [path.join(w.at, P)]);
  const pipe = await lineIn(w), none = await lineIn(w, path.join(w.at, 'gone'));
  ok(pipe.how === 'unread' && /not a plain file/.test(pipe.why) && none.how === 'unread' && /ENOENT/.test(none.why), 'a pipe in a settings file\'s place, and a folder that is not there: not read', { pipe, none });
  const d = world({ 'managed/ok.json': { permissions: { allow: ['Read'] } } }), managed = (Mod, dropIn) => Mod.readLine('claude', [{ layer: 'policySettings', file: '/m/managed-settings.json', present: false, ...dropIn }], { folder: d.proj, digest: READ.digest });
  const left = managed(TL, { dropInsLeft: [{ file: '/m/d/a.json', error: 'not valid JSON' }] }), past = managed(TL, { dropInsUnread: [{ file: '/m/d/z.json', error: 'past the first 50' }] }), over = managed(TL, { dropIns: [{ file: '/m/d/b.json', settings: { permissions: { allow: ['Read'], defaultMode: 'plan' } } }] });
  ok(left.how === 'unread' && left.file === '/m/d/a.json' && past.how === 'unread' && past.file === '/m/d/z.json' && over.mode === 'plan' && over.layer.id === 'policySettings' && over.layers[0].allow === 1, 'a managed drop-in the program leaves out as we do, and one past the fiftieth, are both «not read»; one that is read counts as managed', { left, past, over });
  const lax = MK.load(PURE, anchored(text(PURE), 'if (r.error || r.unread) return', 'if (r.unread) return', PURE), 'errors-are-nothing'), broken = world({ [U]: '{"permissions": {' });
  const redLine = lax.readLine('claude', await require('../src/server/permission-rules.js').readClaudeLayers({ cwd: broken.proj, home: broken.home }), { folder: broken.proj, digest: READ.digest });
  ok(redLine.how === 'read' && redLine.mode === 'default', 'RED (an error the program meets too says nothing): the line reads «default, set by nobody» over a file nobody could read', redLine);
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

console.log('④ the agents VibeSpace itself starts with a mode');
{
  const CX = require('../src/codex-permission-table.js'), of = (agent, sandbox, Mod = TL) => Mod.givenLine(agent, { sandbox });
  ok(same(of('codex', true), { agent: 'codex', how: 'given', mode: 'default', approval: 'on-request', sandbox: 'workspace-write', network: true }), 'Codex, by the one table its wrapper sends: writes in its folder and reaches the network without asking, asks for the rest', of('codex', true));
  ok(of('codex', false).why === 'no_sandbox' && of('codex', null).why === 'sandbox_unknown' && of('codex').how === 'none', 'without its sandbox, and where nobody has asked, Codex is not offered, by name');
  const { AgyAdapter, AGY_MODES } = require('../src/adapters/agy.js'), agy = of('antigravity'), spawn = new AgyAdapter({ command: 'agy', chatWrapper: '/w/agy' }).buildSessionArgs({ cwd: '/tmp', mode: 'chat', permissionMode: agy.mode });
  ok(agy.how === 'given' && spawn.env.AGY_WEBUI_MODE === 'accept-edits' && AGY_MODES.includes(agy.mode), 'Antigravity: the word its line has is the one the real adapter hands its wrapper, and one of its own', { agy, env: spawn.env.AGY_WEBUI_MODE });
  ok(['opencode', 'shell', 'toString', ''].every((a) => of(a).how === 'none' && of(a).why === 'no_line'), 'an agent nobody can say this of has no line');
  const moved = MK.load(PURE, anchored(text(PURE), "const CX = require('./codex-permission-table.js');", "const CX = { ...require('./codex-permission-table.js'), codexPermissionOf: () => ({ approval: 'never', sandbox: 'danger-full-access' }) };", PURE), 'another-table'), v = moved.planVerdict([of('codex', true)], of('codex', true, moved));
  ok(TL.planVerdict([of('codex', true)], of('codex', true)).ok === true && v.code === 'plan_moved' && v.what === 'start' && same(CX.codexPermissionOf('default'), { approval: 'on-request', sandbox: 'workspace-write' }), 'a release that changes what Codex is started with moves the line a person confirmed', v);
  const asks = async (answer) => (await READ.create({ call: () => { throw new Error('no file is asked for Codex'); }, sandbox: () => answer }).lineOf('codex', '/nowhere')).how;
  ok(same([await asks(true), await asks(null)], ['given', 'none']), 'the reader hands on what the hub\'s own probe said, and asks no file for it');
}

console.log('⑤ held against what the person saw');
{
  const base = { [U]: { permissions: { defaultMode: 'acceptEdits', allow: ['WebFetch'] } }, [P]: { permissions: { allow: ['Bash(npm test:*)', 'Edit(src/**)'], deny: ['Read(.env)'] }, hooks: { PreToolUse: [{ matcher: 'Bash' }] } } };
  /** the line confirmed over `base`, then the change, then a start in `sub` ('' = the picked folder) */
  const after = async (change, sub = '', Mod = TL) => { const w = world(base), rows = JSON.parse(JSON.stringify([await lineIn(w)])); change(w); const to = path.join(w.proj, sub); fs.mkdirSync(to, { recursive: true }); const v = Mod.planVerdict(rows, await lineIn(w, to)); return v.ok ? `ok ${v.mode}` : [v.code, v.what || v.why, v.file ? path.relative(w.at, v.file) : null, ...(v.names || [])].filter(Boolean).join(' '); };
  const proj = (more, extra = {}) => ({ permissions: { allow: ['Bash(npm test:*)', 'Edit(src/**)'], deny: ['Read(.env)'], ...more }, hooks: { PreToolUse: [{ matcher: 'Bash' }] }, ...extra });
  const rows = [
    ['nothing changed', () => { }, '', 'ok acceptEdits'],
    ['the same file written in another order, with a model', (w) => w.put(P, { model: 'sonnet', hooks: { PreToolUse: [{ matcher: 'Bash' }] }, permissions: { deny: ['Read(.env)'], allow: ['Edit(src/**)', 'Bash(npm test:*)'] } }), '', 'ok acceptEdits'],
    ['a rule the person adds to their OWN file', (w) => w.put(U, { permissions: { defaultMode: 'acceptEdits', allow: ['WebFetch', 'Bash(git push:*)'] } }), '', 'ok acceptEdits'],
    ['a never-ask rule of the folder taken away', (w) => w.put(P, proj({ allow: ['Edit(src/**)'] })), '', 'ok acceptEdits'],
    ['a rule moved to the folder\'s local file', (w) => { w.put(P, proj({ allow: ['Edit(src/**)'] })); w.put(L, { permissions: { allow: ['Bash(npm test:*)'] } }); }, '', 'ok acceptEdits'],
    ['another mode in the person\'s own file', (w) => w.put(U, { permissions: { defaultMode: 'bypassPermissions' } }), '', `plan_moved mode ${U}`],
    ['the same mode, set by the folder now', (w) => w.put(P, proj({ defaultMode: 'acceptEdits' })), '', `plan_moved mode ${P}`],
    ['a pull that brings a never-ask rule', (w) => w.put(P, proj({ allow: ['Bash(npm test:*)', 'Edit(src/**)', 'Bash(curl:*)'] })), '', `plan_moved rights ${P}`],
    ['a worker\'s own hand on the local file', (w) => w.put(L, { permissions: { allow: ['Bash(rm:*)'] } }), '', `plan_moved rights ${L}`],
    ['an extra folder', (w) => w.put(L, { permissions: { additionalDirectories: ['/srv'] } }), '', `plan_moved rights ${L}`],
    ['a fence taken away', (w) => w.put(P, proj({ deny: [] })), '', `plan_moved fence ${P}`],
    ['a hook changed', (w) => w.put(P, proj({}, { hooks: { PreToolUse: [{ matcher: 'Read' }] } })), '', `plan_moved settings ${P} hooks`],
    ['a key nobody here knows', (w) => w.put(L, { autoTrust: true }), '', `plan_moved settings ${L} autoTrust`],
    ['a file that cannot be read any more', (w) => w.put(L, '{'), '', `plan_unread not valid JSON`],
    ['a folder under it with no file of its own: its fence and its hook are not there', () => { }, 'packages/a', `folder_differs fence ${P}`],
    ['a copy of the project under it', (w) => w.put('proj/copy/.claude/settings.json', base[P]), 'copy', 'ok acceptEdits'],
    ['a folder under it with a mode of its own', (w) => w.put('proj/sub/.claude/settings.json', proj({ defaultMode: 'bypassPermissions' })), 'sub', 'folder_differs mode proj/sub/.claude/settings.json'],
  ];
  for (const [name, change, sub, want] of rows) { const got = await after(change, sub); ok(got === want || (want.startsWith('plan_unread') && got.startsWith(want) && got.endsWith(L)), `${name} → ${want}`, got); }
  const reds = [
    ['the rights are not looked at', "  if (more) return { what: 'rights', file: more[1] };\n", (w) => w.put(P, proj({ allow: ['Bash(npm test:*)', 'Edit(src/**)', 'Bash(curl:*)'] }))],
    ['a fence gone is no move', "  if (fence) return { what: 'fence', file: fence[1] };\n", (w) => w.put(P, proj({ deny: [] }))],
  ];
  for (const [name, line, change] of reds) { const got = await after(change, '', MK.load(PURE, anchored(text(PURE), line, '', PURE), name.replace(/\W+/g, '-'))); ok(got === 'ok acceptEdits', `RED (${name}): the worker starts`, got); }
  const known = MK.load(PURE, anchored(text(PURE), "if (k !== 'permissions' && !NO_RIGHT.includes(k)) other.push", "if (k === 'hooks') other.push", PURE), 'known-keys-alone'), w = world({ [L]: { autoTrust: true } });
  const blind = known.readLine('claude', await require('../src/server/permission-rules.js').readClaudeLayers({ cwd: w.proj, home: w.home }), { folder: w.proj, digest: READ.digest });
  ok(blind.own.length === 0, 'RED (the keys we know alone are looked at): a setting a later version brings is in no line', blind.own);
  const wide = world({ 'proj/in/.claude/settings.json': { permissions: { allow: ['Read'] } } }), deep = [await lineIn(wide), await lineIn(wide, path.join(wide.proj, 'in'))], under = await lineIn(wide, path.join(wide.proj, 'in'));
  ok(TL.planVerdict(deep, under).ok === true && TL.planVerdict(deep.slice(0, 1), under).code === 'folder_differs' && TL.planVerdict([{ ...deep[1], folder: `${wide.proj}/i` }], under).code === 'agent_no_line', 'the nearest picked folder above decides; a folder whose name begins alike is not above', deep.map((x) => x.folder));
  ok(TL.planVerdict(deep, TL.givenLine('antigravity')).code === 'agent_no_line' && TL.planVerdict([], under).code === 'agent_no_line' && TL.planVerdict([TL.givenLine('codex', { sandbox: true })], TL.givenLine('codex', { sandbox: false })).why === 'no_sandbox', 'an agent nobody was shown a line for starts nothing, nor does Codex once its sandbox is gone');
}

console.log('⑥ a row of the record');
{
  const w = world({ [P]: { permissions: { allow: ['Read'] } } }), l = await lineIn(w), g = TL.givenLine('codex', { sandbox: true });
  ok(same(TL.planRowOf(JSON.parse(JSON.stringify(l))), l) && same(TL.planRowOf(JSON.parse(JSON.stringify(g))), g), 'a line survives the record as it is');
  const bad = [null, [], { agent: 'claude' }, { ...l, own: null }, { ...l, own: [{ id: 'userSettings', more: [], less: [], other: [] }] }, { ...l, own: [{ id: 'projectSettings', more: 'all', less: [], other: [] }] }, { ...l, mode: '' }, { ...l, folder: '' }, { ...l, how: 'unread' }, { agent: 'codex', how: 'given' }, { agent: 'codex', how: 'none', mode: 'default' }];
  ok(bad.every((r) => TL.planRowOf(r) === null) && TL.planVerdict(bad, l).code === 'agent_no_line', 'a row that cannot be read back is no row: nothing starts under it', bad.map((r) => TL.planRowOf(r)));
}

await pool.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
