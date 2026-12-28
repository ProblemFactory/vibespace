#!/usr/bin/env node
// WHO PAYS FOR A CONVERSATION BELOW A REPOSITORY'S ROOT (row B-487f). Since Claude Code 2.1.211 the local settings file of a repository stands at its root (src/claude-local-root.js), and an `apiKeyHelper` named there bills whatever subscription was picked, where the person's
// own `--settings` file rides the start and nobody sets it aside. Each of the three that answer «does that machine name a helper» reads it now: this hub's own start (src/ws-create.js), a paired machine's agent (src/machine-probes.js), the ssh rung (src/helper-fact.js).
//   ① where that file stands: the rule and the shell's text of it, beside each other over made-up repositories, in every shell this machine has   ② who pays, by each of the three, each with its red   ③ the worktree hook is asked of the one reader of Claude's settings
// In-process: the real create over its stand-ins (scripts/lib/billing-create.mjs), the real probe and the rung in a shell, under a scratch HOME. No agent program is started.
import { anchored, scratchDir, scratchHome } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { createsOf } from './lib/billing-create.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const MC = mutantCopies('helper-root', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), cut = (rel, from, to, tag) => MC.load(rel, anchored(read(rel), from, to, `${tag}: ${rel}`), tag);
const HOME = scratchHome('helper-root-home'); process.env.HOME = HOME; delete process.env.CLAUDE_CONFIG_DIR; if (os.homedir() !== HOME) throw new Error('the scratch HOME does not hold');
const { drive, lineOf, CWD } = createsOf('helper-root'), LR = require('../src/claude-local-root.js'), HF = require('../src/helper-fact.js'), BP = require('../src/billing-pick.js'), PROBES = require('../src/machine-probes.js');
/** a made-up tree: { 'path': text, or null for a folder } → its real path */
let nth = 0;
const tree = (files, top = scratchDir(`helper-root-${++nth}`)) => { const at = fs.realpathSync(top); for (const [f, text] of Object.entries(files)) { const p = path.join(at, f); if (text === null) fs.mkdirSync(p, { recursive: true }); else { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); } } return at; };
const LOCAL = '.claude/settings.local.json', NAMES = J({ apiKeyHelper: '/usr/local/bin/root-helper' }), NONE = J({ theme: 'dark' });
const SHELLS = ['sh', 'bash', 'zsh'].filter((s) => { try { execFileSync(s, ['-c', 'true'], { stdio: 'ignore' }); return true; } catch { return false; } }), inShell = (text, sh = 'sh', home = HOME) => execFileSync(sh, ['-c', text], { env: { HOME: home, PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 10000 });

console.log('— ① where a repository\'s own local file stands');
{
  const plain = tree({ '.git': null, 'a/b': null }), linkedMain = tree({ 'main/.git/worktrees/one/commondir': '../..\n', 'one/.git': 'x', 'one/sub': null }), sub = tree({ '.git/modules/m/HEAD': 'x', 'm/.git': 'gitdir: ../.git/modules/m\n', 'm/deep': null }), none = tree({ 'a/b': null }), odd = tree({ 'a/b': null, 'a/.git': 'nothing like a way\n' });
  fs.writeFileSync(path.join(linkedMain, 'one/.git'), `gitdir: ${path.join(linkedMain, 'main/.git/worktrees/one')}\n`); const rel = tree({ 'main/.git/worktrees/one/commondir': '../..\n', 'one/.git': 'gitdir: ../main/.git/worktrees/one\n' }), spaced = tree({ "it's a \"repo\" $HOME/.git": null, "it's a \"repo\" $HOME/in it": null });
  const viaLink = path.join(tree({ x: null }), 'way'); fs.symlinkSync(path.join(plain, 'a/b'), viaLink); const homely = tree({ '.git': null, 'work/p': null });
  const CASES = [
    ['a folder below the root', path.join(plain, 'a/b'), path.join(plain, LOCAL)], ['the root itself', plain, null], ['no repository above it', path.join(none, 'a/b'), null],
    ['a linked worktree: the main checkout\'s', path.join(linkedMain, 'one'), path.join(linkedMain, 'main', LOCAL)], ['…below its own top', path.join(linkedMain, 'one/sub'), path.join(linkedMain, 'main', LOCAL)], ['…named from beside it', path.join(rel, 'one'), path.join(rel, 'main', LOCAL)],
    ['a submodule keeps its own', path.join(sub, 'm/deep'), path.join(sub, 'm', LOCAL)], ['a .git that names no way', path.join(odd, 'a/b'), path.join(odd, 'a', LOCAL)], ['a folder reached by a link', viaLink, path.join(plain, LOCAL)],
    ['a path with quotes, blanks and a dollar sign', path.join(spaced, "it's a \"repo\" $HOME/in it"), path.join(spaced, "it's a \"repo\" $HOME", LOCAL)], ['a repository that is the home folder', path.join(homely, 'work/p'), null, homely], ['a folder that is not there', path.join(plain, 'gone'), null],
  ];
  const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`, off = [];
  for (const [what, cwd, want, home = HOME] of CASES) { const js = await LR.rootLocalOf(cwd, home), got = [js && (js.file || js), ...SHELLS.map((sh) => inShell(`${HF.ROOT_LOCAL_SH}vs_root_local ${q(cwd)}`, sh, home) || null)]; if (got.some((g) => g !== want)) off.push([what, want, got]); }
  ok(off.length === 0 && SHELLS.length > 0, `${CASES.length} folders: the rule and its text for a shell (${SHELLS.join(', ')}) name the same file, or none`, off);
  const red = cut('src/helper-fact.js', 'case "$vs_s" in */.git) vs_r=${vs_s%/.git} ;; esac;', ':;', 'no-main-checkout').ROOT_LOCAL_SH; ok(inShell(`${red}vs_root_local ${q(path.join(linkedMain, 'one'))}`) !== path.join(linkedMain, 'main', LOCAL), 'RED (the shell stops at the worktree): another file than the program reads');
  // a file of somebody else's: the program leaves it out, so nobody goes by it. (A stand-in's owner: a suite cannot give a file away)
  const mine = process.getuid(), theirs = (which) => ({ real: async (f) => f, text: async (f) => fs.readFileSync(f, 'utf8'), stat: async (f) => { const s = fs.statSync(f); return { isFile: s.isFile(), isDirectory: s.isDirectory(), size: s.size, uid: f === which ? mine + 1 : s.uid }; } });
  fs.mkdirSync(path.join(plain, '.claude'), { recursive: true }); const owned = []; for (const f of [plain, path.join(plain, '.git'), path.join(plain, '.claude'), '']) owned.push(await LR.rootLocalOf(path.join(plain, 'a/b'), HOME, theirs(f)));
  ok(same(owned, [null, null, null, { file: path.join(plain, LOCAL) }]) && HF.ROOT_LOCAL_SH.includes('for vs_x in "$vs_r" "$vs_r/.git" "$vs_r/.claude"; do if [ -e "$vs_x" ] && [ ! -O "$vs_x" ]; then return 0; fi; done;'), 'a root, a .git or a .claude of another user: that file counts for nothing (the shell asks the same of the same three)', owned);
  // a mount that hangs: one look in flight a folder, whoever asks
  let asked = 0, go = null; const hangs = { real: (f) => { if (f !== '/hangs') return Promise.resolve(f); asked++; return new Promise((y) => { go = y; }); } }, two = [LR.rootLocalOf('/hangs', HOME, hangs), LR.rootLocalOf('/hangs', HOME, hangs)]; go(none); hangs.stat = async () => { throw Object.assign(new Error('x'), { code: 'EIO' }); }; const said = await Promise.all(two); ok(asked === 1 && same(said, [{ unread: true }, { unread: true }]), 'two starts in one folder on a mount that hangs share one look; a disk that fails is «cannot be read», never «none»', { asked, said });
  // on Windows the root's file never counts, so no disk is asked there: a drive that gives no real path is «none» too
  const onWindows = async (mod) => { const was = Object.getOwnPropertyDescriptor(process, 'platform'); let looked = 0; Object.defineProperty(process, 'platform', { ...was, value: 'win32' }); try { return [await mod.rootLocalOf('/ram/disk', HOME, { real: async () => { looked++; throw Object.assign(new Error('x'), { code: 'UNKNOWN' }); } }), looked]; } finally { Object.defineProperty(process, 'platform', was); } };
  const win = await onWindows(LR), winRed = await onWindows(cut('src/claude-local-root.js', "if (!cwd || process.platform === 'win32') return Promise.resolve(null);", 'if (!cwd) return Promise.resolve(null);', 'windows-late'));
  ok(same(win, [null, 0]) && same(winRed, [{ unread: true }, 1]), 'on Windows it is «none» before any disk is asked. RED (asked first): a drive that names no real path makes the pick pay and sets the person\'s file aside', { win, winRed });
}

console.log('— ② who pays, by each of the three');
{
  const top = tree({ '.git': null, 'svc/api': null, [LOCAL]: NAMES }), cwd = path.join(top, 'svc/api'), OWN = '/home/u/my-settings.json', put = (text) => { fs.rmSync(path.join(top, LOCAL), { force: true }); if (text === 'pipe') execFileSync('mkfifo', [path.join(top, LOCAL)]); else if (text !== undefined) fs.writeFileSync(path.join(top, LOCAL), text); };
  /** the hub's own start under a picked subscription, with the person's own settings file beside it → does the helper stay out of it (the file set aside), and what was said */
  const hub = async (mod = require('../src/ws-create.js')) => { const x = await drive(mod, { accountId: 'sub-a1', cwd, extraArgs: ['--settings', OWN] }), l = lineOf(x), kinds = x.notices.map((n) => n.key.split('-')[2]).filter((k) => /^billing/.test(k)); return [l.why || (l.line.includes(OWN) ? 'the file, whole' : 'set aside'), kinds[0] || '']; };
  const device = (mod = PROBES) => mod.startHelperFact({ cwd, ownFile: OWN }), rung = (mod = HF, sh = 'sh') => (/claude-helper\|(\w+)/.exec(inShell(mod.sshHelperRungFor({ cwd, ownFile: OWN }), sh)) || [])[1];
  const all = async () => [await hub(), await device(), ...SHELLS.map((sh) => rung(HF, sh))], ss = (x) => SHELLS.map(() => x), named = await all(); put(NONE); const quiet = await all(); put('{ "apiKeyHelper": '); const broken = await all(); put('pipe'); const pipe = await all(); put(); const gone = await all();
  ok(same(named, [['set aside', 'billing'], 'named', ...ss('yes')]), 'a helper named at the root: this hub sets the person\'s file aside and says that the pick pays; a paired machine\'s agent and the ssh rung name it', named);
  ok(same(quiet, [['the file, whole', ''], 'none', ...ss('none')]) && same(gone, quiet), 'nothing named there, or no such file: the person\'s file applies whole, nothing is said', { quiet, gone });
  ok(same(pipe, [['set aside', 'billingUnread'], 'unread', ...ss('unread')]) && same(broken.slice(0, 2), [['set aside', 'billingUnread'], 'unread']) && broken.slice(2).every((x) => x === 'yes'), 'a file there that cannot be read, or that does not parse: the pick pays, and that is said (a shell reads the text of a broken one: named)', { pipe, broken });
  put(NAMES); const reds = [await hub(cut('src/ws-create.js', 'if (r) facts.push(r.file ? (await readOneFactOnce(r.file, row)).fact : null);', '', 'hub-below')), await device(cut('src/machine-probes.js', 'if (r) facts.push(r.file ? helperFactOfText(await readOffOnce(r.file, readOff), HELPER_ROW) : null);', '', 'agent-below')), rung(cut('src/helper-fact.js', "(base ? `${ROOT_LOCAL_SH}vs_rl=", "(false ? `${ROOT_LOCAL_SH}vs_rl=", 'rung-below'))];
  ok(same(reds, [['the file, whole', ''], 'none', 'none']), 'RED, each of the three reading the start\'s folder alone: «none», the person\'s file applies whole, and the helper bills under a subscription that was picked', reds);
  // the WAY to that file cannot be read (a disk that fails between here and the root), while every file of the folder's own is fine; `at`: what the look says, how often it was asked
  const look = LR.rootLocalOf, WS = require('../src/ws-create.js'); let asked = 0; const at = async (answer, run) => { asked = 0; LR.rootLocalOf = async () => { asked++; return answer; }; try { return await run(); } finally { LR.rootLocalOf = look; } };
  put(NONE); const way = await at({ unread: true }, async () => [await hub(), await device()]), wayRed = await at({ unread: true }, async () => [await hub(cut('src/ws-create.js', 'if (r) facts.push(r.file ?', 'if (r && r.file) facts.push(r.file ?', 'hub-way')), await device(cut('src/machine-probes.js', 'if (r) facts.push(r.file ?', 'if (r && r.file) facts.push(r.file ?', 'agent-way'))]);
  ok(same(way, [['set aside', 'billingUnread'], 'unread']) && same(wayRed, [['the file, whole', ''], 'none']), 'a way there that cannot be read is «cannot be read» at this hub\'s start and at a paired machine\'s agent: the pick pays, and that is said. RED each: taken for «no such file», the person\'s file applies whole', { way, wayRed });
  // …and it is looked for once the folder's own files have answered: a folder that hangs holds no thread more than before
  const never = () => new Promise(() => { }), BESIDE = 'const files = [file, ...placed.files];', hung = async (mod) => at(null, async () => { await drive(mod, { accountId: 'sub-a1', cwd, extraArgs: ['--settings', OWN] }, { hangOpen: true, helperFactMs: 100 }); return asked; }), hungThere = async (mod) => at(null, async () => { const said = await mod.startHelperFact({ cwd, ownFile: OWN }, { readOff: never, boundMs: 400 }); return [said, asked]; });
  const waits = [await hung(WS), await hungThere(PROBES)], waitsRed = [await hung(cut('src/ws-create.js', BESIDE, `require('./claude-local-root.js').rootLocalOf(placed.base, os.homedir()); ${BESIDE}`, 'hub-beside')), await hungThere(cut('src/machine-probes.js', 'const login = await loginConfigDir();', 'LOCAL_ROOT.rootLocalOf(placed.base, os.homedir()); const login = await loginConfigDir();', 'agent-beside'))];
  ok(same(waits, [0, ['unread', 0]]) && same(waitsRed, [1, ['unread', 1]]), 'while the folder\'s own files give no answer the root is not looked for, here and on a paired machine. RED each: begun beside them, one thread more a start on a mount that hangs', { waits, waitsRed });
  // a picked subscription, and no settings file of the person's own: nothing is set aside, and the person is told that the pick pays
  put(NAMES); const told = async (mod) => (await drive(mod, { accountId: 'sub-a1', cwd }, { wait: 5000 })).notices.map((n) => n.key), alone = await told(WS), aloneRed = await told(cut('src/ws-create.js', 'if (r) facts.push(r.file ? (await readOneFactOnce(r.file, row)).fact : null);', '', 'hub-untold')); put(NONE); const quietToo = await told(WS);
  ok(same(alone, ['billing-pick-helper-sub-a1-local']) && same(aloneRed, []) && same(quietToo, []), 'a start with no settings file of the person\'s own, below a root that names a helper: one notice says that the pick pays, and none where nothing is named. RED (the root not read): nothing is said', { alone, aloneRed, quietToo });
}

console.log('— ③ the worktree hook, asked of the one reader');
{
  const mk = (mod, managedDir = null) => drive(mod, { worktree: true, cwd: CWD }, { managedDir }), WS = require('../src/ws-create.js'), refused = (x) => x.sent.some((m) => m.code === 'worktree-not-a-git-repo'), hook = J({ hooks: { WorktreeCreate: [{ hooks: [{ type: 'command', command: 'true' }] }] } }), at = path.join(CWD, '.claude'); fs.mkdirSync(at, { recursive: true });
  const bare = refused(await mk(WS)); fs.writeFileSync(path.join(at, 'settings.json'), hook); const project = refused(await mk(WS)); fs.rmSync(path.join(at, 'settings.json')); fs.mkdirSync(path.join(HOME, '.claude'), { recursive: true }); fs.writeFileSync(path.join(HOME, '.claude/settings.json'), hook); const own = refused(await mk(WS));
  const red = refused(await mk(cut('src/ws-create.js', "if (layers.some((l) => has(l.settings) || (l.dropIns || []).some((d) => has(d.settings)))) return true;", '', 'hook-unheard'))); fs.rmSync(path.join(HOME, '.claude/settings.json'));
  ok(bare === true && project === false && own === false && red === true, 'outside a git repository a worktree is refused, and not where a hook makes one, in the project\'s settings or in the person\'s (RED: the hook is not heard)', { bare, project, own, red });
  // WHAT THE LOOK ANSWERS, by a copy of the create that hands it out: «not known» is a file that is there and does not parse; one that Claude Code cannot read either names no hook. The door refuses for both: only a hook that was read keeps the refusal away
  const DOOR = 'const refusal = worktreeRefusal({ backend, want: true, isGitRepo, hasWorktreeHook });', ANY = "l.unread || (l.present && l.error) || l.dropInsUnread || (l.dropInsLeft || []).some((d) => d.present)", told = (text) => anchored(text, DOOR, `globalThis.vsHookSaid.push(hasWorktreeHook); ${DOOR}`, 'what the look answers'), src = read('src/ws-create.js'); globalThis.vsHookSaid = [];
  const SAYS = MC.load('src/ws-create.js', told(src), 'hook-says'), OLD = MC.load('src/ws-create.js', told(anchored(src, ANY, 'l.error || l.dropInsUnread || l.dropInsLeft', 'any error')), 'hook-any-error'), asks = async (mod, managedDir) => { const no = refused(await mk(mod, managedDir)); return [globalThis.vsHookSaid.pop(), no]; };
  const put = (text) => { fs.rmSync(at, { recursive: true, force: true }); if (text === null) fs.writeFileSync(at, 'a plain file'); else { fs.mkdirSync(at); fs.writeFileSync(path.join(at, 'settings.json'), text); } };
  put('{ "hooks": '); const broken = await asks(SAYS); put(null); const noFolder = await asks(SAYS), noFolderRed = await asks(OLD); fs.rmSync(at, { force: true });
  const machine = tree({ 'managed-settings.d/10-hook.json': hook }), odd = tree({ 'managed-settings.d/10-hook.json': '{ "hooks": ' }), none = tree({ 'managed-settings.d/10-look.json': NONE }), managed = [await asks(SAYS, machine), await asks(SAYS, odd), await asks(SAYS, none)];
  ok(same(broken, [null, true]) && same(noFolder, [false, true]) && same(noFolderRed, [null, true]) && same(managed, [[true, false], [null, true], [false, true]]), 'settings that do not parse, the project\'s or one of the machine\'s own: not known; a plain file where the project\'s folder would be: no hook; a hook in a file of the machine\'s own is heard, and it alone keeps the refusal away (RED: any error counts as not known)', { broken, noFolder, noFolderRed, managed });
}
report();
