#!/usr/bin/env node
// test-own-checkout — A GIT CHECKOUT UNDER .claude/worktrees IS A FOLDER OF THE PROJECT (主开发 r19355, row B-e134, lane bl-storage; src/browser-verbs.js writePathVerdict / trueCheckouts / checkoutBeside).
// Our own New Session option starts the agent's program in the project, and the program makes a checkout at «<project>/.claude/worktrees/<name>» and works there. VibeSpace's own write roads took that for a settings
// folder: a download into the folder the agent works in was refused, and the words offered that very folder.
//   ① THE RULE, over checkouts laid as git lays them: a true one is open to its project, also by a link, inside another, with dots and strokes in its name; one that is only called so is not (a plain folder, another's
//      `.git` copied into it, one that git has pruned, a link for its `.git`, a clone); nor is anything else under .claude, nor the settings, keys and `.git` INSIDE a checkout. RED: any name counts; the way back
//      not asked; no checkout known (the release); the stores inside not asked
//   ② BESIDE THE FOLDER: a conversation started in a subfolder works in a checkout that lies beside it: open where it stands in it, and only one of its own repository. RED: whose repository is not asked
//   ③ THE WORDS: whatever a refusal offers, a file there is let through by the same rule, also where the conversation's own folder, the temp folder or ~/Downloads lies in a store. RED: the words as they were
//   ④ THE ROADS, each by its own code: a pull from another machine, a storage's download (over the hub's real file pool; a look that fails is told as such, never as «no checkout»), the vault's run, a window's picture
// The browser program itself, over checkouts that git makes: test-browser-verbs. Run: node scripts/test-own-checkout.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify;
const V = require(path.join(REPO, 'src/browser-verbs.js')), SRC = fs.readFileSync(path.join(REPO, 'src/browser-verbs.js'), 'utf8'), MUT = mutantCopies('own-checkout', REPO), copy = (tag, ...edits) => MUT.load('src/browser-verbs.js', edits.reduce((s, [a, b]) => anchored(s, a, b, tag), SRC), tag);

// ── the machine: a home, a project in it that is a repository, its checkouts ──
const base = fs.realpathSync(scratchDir('own-checkout')), at = (...p) => path.join(base, ...p), mk = (...d) => { for (const x of d) fs.mkdirSync(x, { recursive: true }); return d[0]; }, put = (f, text) => { mk(path.dirname(f)); fs.writeFileSync(f, text); };
const HOME = at('home'), PROJ = at('home/proj'), OTHER = at('home/other'), TMP = mk(at('tmp')), DL = mk(at('home/Downloads')), DATA = mk(at('hub/data')), wt = (...p) => path.join(PROJ, '.claude/worktrees', ...p);
/** a linked checkout as git lays it (gitrepository-layout): its `.git` is a file that names its folder in the repository, and that folder's `gitdir` names the `.git` back. `rel`: both as relative paths, which newer gits write */
const linked = (git, dir, { id = path.basename(dir), rel = false, keeps = true } = {}) => { const kept = path.join(git, 'worktrees', id), back = path.join(dir, '.git'); put(back, `gitdir: ${rel ? path.relative(dir, kept) : kept}\n`); if (keeps) { put(path.join(kept, 'gitdir'), `${rel ? path.relative(kept, back) : back}\n`); put(path.join(kept, 'commondir'), '../..\n'); } return dir; };
mk(path.join(PROJ, '.git/hooks'), path.join(OTHER, '.git'), path.join(HOME, '.git'), path.join(PROJ, 'sub'), path.join(HOME, '.ssh')); put(path.join(PROJ, '.claude/settings.json'), '{}');
for (const n of ['w1', 'w2', 'fix.1-b_c', '.dots']) linked(path.join(PROJ, '.git'), wt(n)); linked(path.join(PROJ, '.git'), wt('rel'), { rel: true }); mk(wt('w1/sub'), wt('w1/.claude'));
linked(path.join(PROJ, '.git'), wt('w1/.claude/worktrees/in')); mk(wt('w1/.claude/worktrees/plain'), wt('called'), wt('clone/.git')); put(wt('copied/.git'), fs.readFileSync(wt('w1/.git'), 'utf8')); linked(path.join(PROJ, '.git'), wt('pruned'), { keeps: false });
mk(wt('bylink')); fs.symlinkSync(wt('w1/.git'), wt('bylink/.git')); fs.symlinkSync('w1', wt('alias')); fs.symlinkSync(at('elsewhere'), wt('away')); mk(at('elsewhere')); fs.symlinkSync(PROJ, at('home/way')); const FAR = path.join(mk(at('home/far/.git'), at('home/far/.claude')), '..'), FARW = mk(at('disk/wts')); fs.symlinkSync(FARW, path.join(FAR, '.claude/worktrees')); linked(path.join(FAR, '.git'), path.join(FARW, 'f1'));   // (a project whose worktrees lie on another disk)
fs.symlinkSync(path.join(PROJ, '.claude'), wt('w1/set'));
linked(path.join(PROJ, '.git'), wt('.ssh')); linked(path.join(HOME, '.git'), path.join(HOME, '.claude/worktrees/h1')); linked(path.join(OTHER, '.git'), path.join(OTHER, '.claude/worktrees/o1'));
const MOD = path.join(PROJ, 'mod'), MODGIT = path.join(PROJ, '.git/modules/mod'); mk(MODGIT, path.join(MOD, 'deep')); put(path.join(MOD, '.git'), 'gitdir: ../.git/modules/mod\n'); linked(MODGIT, path.join(MOD, '.claude/worktrees/m1'));   // a submodule keeps its files in the repository above
const OPS = { lstat: (p) => fs.lstatSync(p), readlink: (p) => fs.readlinkSync(p), readText: (p) => fs.readFileSync(p, 'utf8') };
/** the rule as its callers ask it: a file in both spellings, git asked first → null (let through) or the refusal. `stands`: where the conversation stands; `record`: the checkout by the hub's record */
const says = (R, root, file, { stands = null, record = null, temp = TMP, down = DL } = {}) => {
  const real = R.physicalPath(file, { base: '/', ...OPS }).path, paths = real === file ? [real] : [file, real], ask = (q) => (R.askNow ? R.askNow(q, OPS) : null);
  return R.writePathVerdict([{ file, paths }], { allow: [temp, down], homes: [HOME], dataDir: DATA, sessionRoot: root, sessionCheckout: record || (stands ? ask(R.checkoutBeside(root, stands)) : null), checkouts: ask(R.trueCheckouts(paths)), tempDir: temp, downloads: down }); };
const lets = (R, rows, o) => rows.filter(([root, file]) => says(R, root, file, o) === null).map(([, f]) => path.relative(base, f));

console.log('① THE RULE');
const OPEN = [wt('w1/a.pdf'), wt('w1/sub/new/a.pdf'), wt('w1'), wt('w2/a.pdf'), wt('fix.1-b_c/a.pdf'), wt('.dots/a.pdf'), wt('rel/a.pdf'), wt('w1/.claude/worktrees/in/a.pdf'), wt('alias/a.pdf'), at('home/way/.claude/worktrees/w1/a.pdf'), path.join(PROJ, 'a.pdf')].map((f) => [PROJ, f]);
OPEN.push([HOME, path.join(HOME, '.claude/worktrees/h1/.bashrc')], [wt('w1'), wt('w1/a.pdf')], [wt('w1/sub'), wt('w1/sub/a.pdf')], [wt('w1'), wt('w1/.claude/worktrees/in/a.pdf')], [wt('called'), wt('called/a.pdf')]);   // (a conversation whose own folder has that name: the hub started it there)
const CALLED = ['called', 'copied', 'pruned', 'bylink', 'clone', 'w1/.claude/worktrees/plain', 'nothing-there'].map((n) => [PROJ, wt(n, 'a.pdf')]);
const STORES = [wt('a.pdf'), path.join(PROJ, '.claude/settings.json'), path.join(PROJ, '.claude/agents/a.md'), wt('w1/.claude/settings.json'), wt('w1/.git'), wt('w1/.git/hooks/pre-commit'), wt('w1/.ssh/id'), wt('w1/sub/.codex/auth.json'), wt('w1/set/settings.json'), wt('.ssh/a.pdf'), path.join(PROJ, '.git/hooks/pre-commit'), path.join(HOME, '.claude/settings.json')].map((f) => [PROJ, f]);
STORES.push([PROJ, wt('away/a.pdf')], [PROJ, path.join(HOME, '.claude/worktrees/h1/a.pdf')], [HOME, path.join(HOME, '.claude/a.pdf')], [wt('w1'), wt('w2/a.pdf')], [wt('w1'), path.join(PROJ, 'a.pdf')], [PROJ, path.join(OTHER, '.claude/worktrees/o1/a.pdf')]);
{
  const open = lets(V, OPEN), called = lets(V, CALLED), stores = lets(V, STORES), word = says(V, PROJ, wt('called/a.pdf')).error;
  ok(open.length === OPEN.length, 'a checkout that git keeps is a folder of its project: by its name, by a link to it and to the project, inside another, with dots and strokes in its name, in a home that is a repository; one of a conversation\'s own as before', { shut: OPEN.map(([, f]) => path.relative(base, f)).filter((f) => !open.includes(f)) });
  ok(called.length === 0 && /worktrees\/called is no linked checkout that git keeps at that very place, so it counts as a part of \.claude/.test(word), 'one that is only called so is none: a plain folder, another\'s `.git` copied into it, one that git has pruned, a link in the place of its `.git`, a clone, a name with nothing there; and the words say it', { called, word });
  ok(stores.length === 0, 'all else under .claude stays shut, and so do the settings, the keys and the `.git` inside a checkout, a name that is a store\'s, a link out of it, and the checkout of another project or beside one\'s own', stores);
  const byName = copy('by-name', ["checkoutOf(real) === real && (yield* keptAt(real)))", 'checkoutOf(real) === real)']), oneWay = copy('one-way', ['return back && back.trim() && (yield [\'real\', back.trim(), dir]) === `${real}/.git` ? dir : null;', 'return back ? dir : null;']), none = copy('none-known', ['  return [...out];\n}\n/** A conversation started', '  return [];\n}\n/** A conversation started']), inner = copy('inner-open', [' && !leads(w, i));', ' && !(w[i] === \'.claude\' && seen.size));']);
  ok(lets(byName, CALLED).length === CALLED.length && J(lets(oneWay, CALLED)) === J(['home/proj/.claude/worktrees/copied/a.pdf']), 'RED (any name counts): all of them open. RED (the way back not asked): the one with another\'s `.git`', { byName: lets(byName, CALLED), oneWay: lets(oneWay, CALLED) });
  const inProj = OPEN.filter(([root]) => root === PROJ); ok(J(lets(none, inProj)) === J(['home/proj/a.pdf']) && lets(inner, STORES).includes('home/proj/.claude/worktrees/w1/.claude/settings.json'), 'RED (no checkout known, as released): the folder that the agent works in is shut. RED (the stores inside not asked): its settings are open', { none: lets(none, inProj), inner: lets(inner, STORES) });
}

console.log('② BESIDE THE FOLDER');
{
  const SUB = path.join(PROJ, 'sub'), O1 = path.join(OTHER, '.claude/worktrees/o1'), M1 = path.join(MOD, '.claude/worktrees/m1'), one = (R, root, stands, file, o = {}) => says(R, root, file, { stands, ...o }) === null;
  const good = [one(V, SUB, wt('w1/sub'), wt('w1/a.pdf')), one(V, path.join(MOD, 'deep'), M1, path.join(M1, 'a.pdf')), one(V, wt('w1/sub'), wt('w1'), wt('w1/a.pdf'), { record: wt('w1') }), one(V, SUB, null, wt('called/a.pdf'), { record: wt('called') })];
  const shut = [one(V, SUB, SUB, wt('w1/a.pdf')), one(V, SUB, wt('w1'), wt('w2/a.pdf')), one(V, SUB, O1, path.join(O1, 'a.pdf')), one(V, SUB, wt('called'), wt('called/a.pdf')), one(V, SUB, '/etc', '/etc/a.pdf'), one(V, SUB, wt('w1'), wt('w1/.claude/settings.json')), one(V, SUB, wt('w1'), path.join(PROJ, 'a.pdf')), one(V, wt('w1'), wt('w2'), wt('w2/a.pdf'))];
  ok(good.every(Boolean), 'started in a subfolder of its repository, a conversation saves into the checkout it stands in, a submodule\'s too; the hub\'s own record of it counts as it is', good);
  ok(shut.every((x) => !x), 'where it stands opens nothing else: not from its own folder, not the checkout beside that, not one of another repository, not one only called so, not /etc, not the settings in it nor the project above; and a conversation of one checkout gets no second one', shut);
  const any = copy('any-repository', ['if (of) return of === repositoryOf(kept) ? own : null; }', 'if (of) return own; }']); ok(one(any, SUB, O1, path.join(O1, 'a.pdf')), 'RED (whose repository is not asked): `cd` into another project\'s checkout, and it is open');
}

console.log('③ THE WORDS');
{
  const hid = mk(path.join(HOME, '.cache/tmp')), far = mk(path.join(HOME, '.local/dl')), W1 = wt('w1');
  const worlds = [[PROJ, {}], [PROJ, { temp: hid }], [PROJ, { down: far }], [path.join(PROJ, '.claude/agents'), {}], [path.join(PROJ, '.git'), { temp: hid, down: far }], [W1, {}], [path.join(PROJ, 'sub'), { stands: W1 }], [null, {}], [null, { temp: hid }], [path.join(HOME, '.config/tool'), {}]];
  const files = ['/etc/a.pdf', path.join(HOME, '.ssh/id'), path.join(PROJ, '.claude/settings.json'), wt('called/a.pdf'), wt('w1/.git'), path.join(OTHER, 'a.pdf')];
  /** the places that a refusal's words offer */
  const offered = (v, root, { temp = TMP, down = DL }) => { const t = `${v.error}\n${v.remedy}`, own = /this conversation's checkout \(([^)]+)\)/.exec(t); return [...(/save under the project|the project directory \(/.test(t) ? [root || 'no folder at all'] : []), ...(own ? [own[1]] : []), ...(t.includes(temp) ? [temp] : []), ...(/~\/Downloads/.test(t) ? [down] : [])]; };
  const lies = (R) => worlds.flatMap(([root, o]) => files.flatMap((f) => { const v = says(R, root, f, o); return v ? offered(v, root, o).filter((d) => !path.isAbsolute(d) || says(R, root, path.join(d, 'a.pdf'), o) !== null).map((d) => `${root && path.relative(base, root)}: ${path.relative(base, f)} → ${path.relative(base, d)}`) : []; }));
  const shutWords = says(V, path.join(PROJ, '.git'), '/etc/a.pdf', { temp: hid, down: far }), agents = says(V, path.join(PROJ, '.claude/agents'), '/etc/a.pdf');
  ok(lies(V).length === 0, 'whatever a refusal offers is open: with the temp folder or ~/Downloads behind a dot, in a conversation whose own folder is a store, in a checkout, beside one, with no folder known', lies(V));
  ok(/no folder is open to this command here/.test(shutWords.remedy) && /own folder \(\S*agents\) lies under a \.claude directory itself, so nothing is saved there/.test(agents.error) && agents.remedy === `save under ${TMP} or ~/Downloads`, 'a conversation whose own folder is shut reads that, and where nothing is open it is told to say so', { shutWords, agents });
  const HID = mk(path.join(HOME, '.codex/proj/sub')), hidden = path.join(HOME, '.codex/proj/.claude/worktrees/x'); mk(path.join(HOME, '.codex/proj/.git')); linked(path.join(HOME, '.codex/proj/.git'), hidden); const inStore = (R) => says(R, HID, '/etc/a.pdf', { stands: hidden }).remedy, blindTo = copy('beside-unasked', ['...(beside && open(beside) ?', '...(beside ?']);
  ok(!inStore(V).includes(hidden) && says(V, HID, path.join(hidden, 'a.pdf'), { stands: hidden }) !== null && inStore(blindTo).includes(hidden), 'a checkout beside the folder that lies in a store is refused, and not offered. RED (named without asking): offered', { said: inStore(V), red: inStore(blindTo) });
  const link = says(V, FAR, path.join(FAR, '.claude/worktrees/f1/a.pdf')); ok(/worktrees\/f1 is no linked checkout that git keeps at that very place/.test(link.error), 'where the worktrees lie elsewhere behind a link the place is outside the project, as before, and the words are true of it', link);
  const old = copy('old-words', ["const saveUnder = (first) => { const list = [...(first && root && !shutRoot ? [first] : []), ...others]; return list.length ? `save under ${or(list)}` : 'tell the user: no folder is open to this command here'; };", 'const saveUnder = () => `save under ${place}, ${TMP} or ~/Downloads`;']); ok(lies(old).length > 5, 'RED (the words as they were): they offer what is refused then', lies(old).slice(0, 8));
}

console.log('④ THE ROADS');
{
  const { ExitProxyManager } = require(path.join(REPO, 'src/exit-proxy.js')), exit = fs.readFileSync(path.join(REPO, 'src/exit-proxy.js'), 'utf8'), pull = (M, session, local) => { const r = M.prototype._localTarget.call({ dataDir: DATA }, session, local); return r.ok ? 'lands' : r.error; };
  const chat = { cwd: path.join(PROJ, 'sub'), _worktree: true, _worktreePath: wt('w1') }, inProj = { cwd: PROJ };
  const p = { own: pull(ExitProxyManager, inProj, wt('w1/a.bin')), beside: pull(ExitProxyManager, chat, wt('w1/a.bin')), called: pull(ExitProxyManager, inProj, wt('called/a.bin')), settings: pull(ExitProxyManager, chat, wt('w1/.claude/settings.json')), git: pull(ExitProxyManager, inProj, wt('w1/.git')) };
  const redPull = MUT.load('src/exit-proxy.js', anchored(exit, 'BV.askNow(BV.trueCheckouts(paths), { ...ops, readText })', 'null', 'pull-not-asked'), 'pull-not-asked').ExitProxyManager;
  ok(p.own === 'lands' && p.beside === 'lands' && /is no linked checkout that git keeps at that very place[^]*a pull never writes into[^]*nothing was copied/.test(p.called) && /a \.claude directory/.test(p.settings) && /a \.git directory/.test(p.git) && pull(redPull, inProj, wt('w1/a.bin')) !== 'lands', 'a pull from another machine lands in the checkout, by git\'s files or by the hub\'s record; not in one only called so, not in its settings or its `.git`. RED (git not asked): refused', { ...p, red: pull(redPull, inProj, wt('w1/a.bin')) });

  // a storage that is known not to answer is asked nothing, not even where the way leads
  const DOOR = require(path.join(REPO, 'src/mount-door.js')), away = async (M) => { let looked = 0; const me = Object.assign(Object.create(M.prototype), { _judge: () => ({ h: { id: 'h1', name: 'made up', transport: 'dial', online: true }, has: {}, verdict: { ok: true }, access: { run: {} } }), keyOf: () => 'k', _jobMark: () => ({}), audit: () => { }, now: () => 0, _localTarget: () => { looked++; return { ok: false, error: 'looked at' }; } });
    DOOR.register({ pathBlocked: (x) => (x.startsWith(`${PROJ}/`) ? PROJ : false) }); try { return `copied ${await me._transferHeld(inProj, 's1', 'made up', { verb: 'pull', remote: '/r/a.bin', local: wt('w1/a.bin') }, [])}`; } catch (e) { return `${looked} ${e.message}`; } finally { DOOR.register(null); } };
  const calm = await away(ExitProxyManager), eager = await away(MUT.load('src/exit-proxy.js', anchored(exit, 'if (away) throw', 'if (false) throw', 'away-looked'), 'away-looked').ExitProxyManager);
  ok(/^0 /.test(calm) && calm.includes('not responding') && /^1 /.test(eager), 'a pull onto a storage that is known not to answer is refused before one look at it. RED (the door not asked first): its way is walked', { calm, eager });

  const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js')), PLACE = require(path.join(REPO, 'src/server/channel-download-place.js')), pool = new SafeFs({ poolSize: 2 }), asks = []; let fails = null;
  const judgeOf = (M) => M.create({ safeFs: () => ({ call: (op, a, o) => { asks.push(op); return fails && fails(op, a) ? Promise.reject(Object.assign(new Error('made up'), { code: 'EIO' })) : pool.call(op, a, o); } }), dataDir: DATA, homedir: () => HOME, tmpdir: () => TMP, blocked: () => false, lookMs: 15000, judgeMs: 60000 }).judge, judge = judgeOf(PLACE);
  const lands = async (target, cwd, session, by = judge) => { const r = await by({ target, cwd, folder: PLACE.ownFolderOf(session) }); return r.ok ? 'a read' : r.why; }, term = { cwd: PROJ, _worktree: true };
  const s = { terminal: await lands('./a.pdf', wt('w1'), term), beside: await lands('./a.pdf', wt('w1/sub'), { cwd: path.join(PROJ, 'sub') }), rel: await lands('./a.pdf', wt('rel'), term), called: await lands('./a.pdf', wt('called'), term), settings: await lands('.claude/a.json', wt('w1'), term), other: await lands('./a.pdf', path.join(OTHER, '.claude/worktrees/o1'), { cwd: path.join(PROJ, 'sub') }) };
  fails = (op, a) => op === 'textHead' && a.path === wt('w1/.git'); const blind = await lands('./a.pdf', wt('w1'), term); fails = null;
  ok([s.terminal, s.beside, s.rel].every((x) => x === 'a read') && /worktrees\/called is no linked checkout that git keeps at that very place/.test(s.called) && s.settings !== 'a read' && s.other !== 'a read', 'a storage\'s download from a terminal, whose program tells the hub of no checkout: a read in it, asked of git\'s files in the file pool; elsewhere a change as before', s);
  ok(/whether a folder under \.claude\/worktrees is a git checkout could not be looked at now/.test(blind) && !/no linked checkout/.test(blind), 'a look that fails is told as that, never as «no checkout»', blind);
  const askAll = MUT.load('src/server/channel-download-place.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/channel-download-place.js'), 'utf8'), 'BV.trueCheckouts(ways, [rFolder, folder])', 'BV.trueCheckouts(ways)', 'own-asked'), 'own-asked'), looks = async (by) => { asks.length = 0; const r = await lands('./a.pdf', wt('w1'), chat, by); return [r, asks.filter((x) => x === 'textHead').length].join(); }, few = await looks(judge), many = await looks(judgeOf(askAll));
  ok(few === 'a read,0' && many === 'a read,2', 'a chat\'s own checkout, on the hub\'s record, is open by that: git\'s files are not asked again at each download. RED (asked all the same): two files more, each time', { few, many });

  const { world } = await import('./vault-run-world.mjs'), w = await world(), run = async (cwd, more = {}) => (await w.door.run({ caller: { ...w.caller, cwd: PROJ, ...more }, args: ['--', '/no/such/tool'], cwd })).code;
  const v = { own: await run(wt('w1/sub')), beside: await run(wt('w1'), { cwd: path.join(PROJ, 'sub'), checkout: V.recordedCheckout(chat) }), called: await run(wt('called')), settings: await run(wt('w1/.claude')), project: await run(PROJ) };
  ok(v.project === 'tool_not_found' && v.own === v.project && v.beside === v.project && v.called === 'cwd_refused' && v.settings === 'cwd_refused', 'a vault run starts in the checkout as in the project (the tool is asked next); not in one only called so, not in its settings', v);
  // a terminal: its program tells the hub of no checkout, and it was started in a subfolder: the folder that the run stands in says which
  const O1 = path.join(OTHER, '.claude/worktrees/o1'), stood = async (x, cwd, args = ['--', '/no/such/tool']) => (await x.door.run({ caller: { ...x.caller, cwd: path.join(PROJ, 'sub') }, args, cwd })).code, card = (f) => ['--file', `CFG=@${f}`, '--', '/bin/echo', 'x']; for (const n of ['w1', 'w2']) put(wt(n, 't.cfg'), 'a\u200bb');   // (read, a template with a hidden character is refused as that)
  const t = { stands: await stood(w, wt('w1/sub')), template: await stood(w, wt('w1'), card('./t.cfg')), second: await stood(w, wt('w1'), card('../w2/t.cfg')), other: await stood(w, O1), called: await stood(w, wt('called')), settings: await stood(w, wt('w1/.claude')) };
  const alike = MUT.load('src/server/vault-run-door.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/vault-run-door.js'), 'utf8'), 'checkout || (root && root.ok ? ask(b.checkoutBeside(root.path, stands)) : null)', 'checkout', 'record-alone'), 'record-alone'), redRun = await stood(await world({ doorMod: alike }), wt('w1/sub'));
  ok(t.stands === 'tool_not_found' && t.template === 'hidden_chars' && t.second === 'template_refused' && [t.other, t.called, t.settings, redRun].every((x) => x === 'cwd_refused'), 'a run of a terminal that was started in a subfolder starts in the checkout it stands in, and reads a template there; not one of another checkout; not in another project\'s, one only called so, or its settings. RED (the hub\'s record alone): refused where its own words send it', { ...t, redRun });

  const shot = (out, cwd = PROJ, bin = path.join(REPO, 'data/bin/vibespace-window')) => { const r = spawnSync(process.execPath, [bin, 'screenshot', 'w1', '--out', out], { encoding: 'utf8', timeout: 60000, env: { HOME, PATH: process.env.PATH, TMPDIR: TMP, VIBESPACE_SESSION_CWD: cwd, VIBESPACE_SESSION_TOKEN: 'made-up', VIBESPACE_API: 'http://127.0.0.1:9' } }); return /write_path_refused/.test(r.stderr) ? 'refused' : r.stderr.trim().slice(0, 160); };
  const alone = path.join(mk(at('alone/bin')), 'vibespace-window'); fs.copyFileSync(path.join(REPO, 'data/bin/vibespace-window'), alone); for (const f of ['cli-call.js']) if (fs.existsSync(path.join(REPO, 'src', f))) fs.copyFileSync(path.join(REPO, 'src', f), path.join(at('alone/bin'), f));
  const g = { own: shot(wt('w1/a.png')), started: shot('a.png', wt('w1')), called: shot(wt('called/a.png')), settings: shot(wt('w1/.claude/a.png')), alone: shot(wt('w1/a.png'), PROJ, alone) };
  ok(g.own !== 'refused' && g.started !== 'refused' && g.called === 'refused' && g.settings === 'refused' && g.alone === 'refused', 'a window\'s picture goes into the checkout too, and by a relative name where the conversation was started in it; not into one only called so, not into its settings. The program without the browser\'s rule beside it: as before', g);
}
report();   // (ends the process, and with it the file pool's workers and the vault's door)
