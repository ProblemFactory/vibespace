#!/usr/bin/env node
// ONE FOLDER OF LOCKS FOR EVERY CODEX HOME OF A MACHINE (row B-449d, second half; src/codex-lock-home.js). Codex refuses a second program on a conversation by a lock in its own home, and each account has a home of its own over the same conversations: two programs on two accounts
// wrote into one file. In-process, over scratch homes: the real text in a real `sh`, stand-ins for a Codex that holds a lock (this node under that name, ended by the end of its input), the real start of this computer and the real ship to another one.
//   ① what it does to a home, word by word   ② a program that holds a lock: before the look, between the two looks, with the name taken   ③ asked once at a time, said once, and no start is ever refused by it   ④ the start on this computer, and the ship of an account's home to another one
// (What Codex does over such a link is measured, not staged here: refused in a terminal and in a chat, the lock comes and goes in the shared folder, 0.177.3.)
import { anchored, scratchDir, scratchHome } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { start, machine, codexAcct, codexIn, A, NEW, SSH_REL, SSH_SRC } from './held-login-world.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b);
const MC = mutantCopies('codex-lock-home', REPO), HOME = scratchHome('codex-lock-home'); process.env.HOME = HOME; delete process.env.CODEX_HOME;
const LH = require('../src/codex-lock-home.js'), T = LH.LOCKS, shq = (v) => `'${String(v).replace(/'/g, `'\\''`)}'`, TOP = fs.realpathSync(scratchDir('codex-lock-homes'));
const X = '01a2bcf8-3175-73e3-b38d-dd34085a32bd', Y = '01a2bcf8-5192-7f52-b67f-3cee0e29cd11';
const run = (text) => new Promise((res) => execFile('sh', ['-c', text], { encoding: 'utf8', timeout: 20000, env: { HOME, PATH: process.env.PATH } }, (e, out) => res(LH.wordOf(out))));
/** a shared home and an account's; `own` = the account's has a folder of locks of its own, with these files */
let nth = 0;
const homes = (own = null) => { const at = path.join(TOP, `h ${++nth}'s`), shared = path.join(at, 'shared'), home = path.join(at, 'account'); for (const d of [shared, home]) fs.mkdirSync(d, { recursive: true }); if (own) { fs.mkdirSync(path.join(home, T)); for (const f of own) fs.writeFileSync(path.join(home, T, f), ''); } return { shared, home, text: LH.lockHomeScript(home, shared, shq) }; };
/** how it stands: the link's target seen from the shared home, or the folder with its files; and what lies beside it */
const stands = ({ shared, home }) => { const p = path.join(home, T); let is; try { is = fs.lstatSync(p).isSymbolicLink() ? (fs.realpathSync(p) === path.join(shared, T) ? 'the shared one' : 'another link') : fs.lstatSync(p).isDirectory() ? fs.readdirSync(p).sort().join(' ') : 'a file'; } catch { is = 'nothing'; } return [is, fs.readdirSync(home).filter((f) => f !== T).map((f) => f.replace(/\d+$/, 'N')).join(' ')]; };
const nodeOf = (h, ...f) => { try { return fs.statSync(path.join(h.home, T, ...f)).ino; } catch { return null; } };
const bin = path.join(scratchDir('codex-lock-bin'), 'codex'); fs.symlinkSync(process.execPath, bin);
fs.writeFileSync(path.join(TOP, 'bystander'), '');
/** a stand-in for a Codex that has `file` open → { pid, end } */
const holds = async (file, exe = bin) => { const fd = fs.openSync(file, 'r+'), p = spawn(exe, ['-e', "process.stdin.on('end', () => process.exit(0)).resume(); console.log('up')"], { stdio: ['pipe', 'pipe', 'ignore', fd] }); fs.closeSync(fd); const gone = new Promise((r) => p.once('exit', r)); await new Promise((r) => p.stdout.once('data', r)); return { pid: p.pid, end: async () => { p.stdin.end(); await gone; } }; };

console.log('— ① what it does to a home');
{
  const none = homes(), first = [await run(none.text), stands(none), await run(none.text)], left = homes(['.coordination.lock', `${X}.lock`]), moved = [await run(left.text), stands(left)];
  ok(same(first, ['made', ['the shared one', ''], 'linked']) && same(moved, ['moved', ['the shared one', '']]), 'no folder of locks: a link to the shared one, which is made first; asked again: it is there. One that a program left behind, with nobody in it: the link in its place, and nothing of it stays', { first, moved });
  fs.writeFileSync(path.join(none.home, T, `${Y}.lock`), ''); ok(fs.existsSync(path.join(none.shared, T, `${Y}.lock`)), 'a lock made in the account\'s home lies in the shared one, where every other home finds it');
  const own = homes(), link = homes(), file = homes(), shut = homes(); fs.symlinkSync(TOP, path.join(link.home, T)); fs.writeFileSync(path.join(file.home, T), 'mine'); fs.writeFileSync(path.join(shut.shared, T), 'mine'); const pool = path.join(TOP, 'pool'); fs.symlinkSync(own.home, pool);
  const said = [await run(LH.lockHomeScript(own.shared, own.shared, shq)), await run(link.text), await run(file.text), await run(shut.text), await run(LH.lockHomeScript(path.join(TOP, 'gone'), own.shared, shq)), await run(LH.lockHomeScript(pool, own.shared, shq))];
  ok(same(said, ['same', 'other', 'other', 'failed', 'failed', 'made']) && same([stands(link)[0], stands(file)[0], stands(shut)[0], stands(own)[0]], ['another link', 'a file', 'nothing', 'the shared one']), 'the shared home itself; a link of somebody\'s, or a file, under that name; a shared folder that cannot be made; a home that is not there: left as it is, each by its word. A pool\'s home is the one of the account it stands on', { said });
}

console.log('— ② a program holds a lock in it');
{
  const h = homes([`${X}.lock`, `${Y}.lock`]), was = [nodeOf(h), nodeOf(h, `${X}.lock`)], p = await holds(path.join(h.home, T, `${X}.lock`)), held = [await run(h.text), stands(h)], kept = same([nodeOf(h), nodeOf(h, `${X}.lock`)], was);
  const reader = homes([`${X}.lock`]), r = await holds(path.join(reader.home, T, `${X}.lock`), process.execPath), read = await run(reader.text); await r.end();
  const BLIND = 'vs_lock_free "$vs_ln"; case $? in (0) ;;', late = anchored(h.text, BLIND, ': ; case $? in (0) ;;', 'it began behind the first look'), back = [await run(late), stands(h)], keptToo = same([nodeOf(h), nodeOf(h, `${X}.lock`)], was);
  ok(same(held, ['held', [`${X}.lock ${Y}.lock`, '']]) && kept && read === 'held', 'A CODEX HOLDS ONE: the folder stays, under its name, with its files, the very same ones; so it does for any other program, whatever its name: nobody\'s command line is asked', { held, kept, read });
  ok(same(back, ['held', [`${X}.lock ${Y}.lock`, '']]) && keptToo, '…one that began between the two looks: what was set aside is put back, the same folder under the same name, never a new one', { back, keptToo });
  const shut = (pid) => anchored(h.text, '[ ! -r "$vs_lp/fd" ]', `[ "$vs_lp" = /proc/${pid} ]`, 'the open files of that one cannot be read'), unread = [await run(shut(p.pid)), stands(h)[0]], stranger = await holds(path.join(TOP, 'bystander'), process.execPath), other = homes([`${X}.lock`]), passed = await run(anchored(other.text, '[ ! -r "$vs_lp/fd" ]', `[ "$vs_lp" = /proc/${stranger.pid} ]`, 'a stranger\'s')); await stranger.end();
  ok(same(unread, ['unread', `${X}.lock ${Y}.lock`]) && passed === 'moved', '…whose open files cannot be read: nobody can tell, and that is never «nobody». Another program\'s that cannot be read say nothing of a Codex home', { unread, passed });
  const many = homes([`${X}.lock`]), m = await holds(path.join(many.home, T, `${X}.lock`)), chunks = [await run(anchored(many.text, '[ $# -lt 400 ]', '[ $# -lt 1 ]', 'one at a time')), await run(anchored(many.text, '[ $# -lt 400 ]', '[ $# -lt 2 ]', 'two at a time'))]; await m.end(); ok(same(chunks, ['held', 'held']), 'however many programs run: asked in parts, and one that is found in any part holds it', chunks);
  const red = homes([`${X}.lock`]), q = await holds(path.join(red.home, T, `${X}.lock`)), blind = [await run(anchored(anchored(red.text, BLIND, ': ; case $? in (0) ;;', 'nobody is asked for'), 'vs_lock_free "$vs_la"; vs_lr=$?', 'vs_lr=0', 'nor a second time')), stands(red)[0]]; await q.end();
  ok(same(blind, ['moved', 'the shared one']), 'RED (nobody is asked for): the folder goes from under a running program, and the lock it holds lies nowhere any more', blind);
  const taken = homes([`${X}.lock`]), t = await holds(path.join(taken.home, T, `${X}.lock`)), apart = [await run(anchored(anchored(taken.text, BLIND, ': ; case $? in (0) ;;', 'it began behind the first look'), 'vs_lock_free "$vs_la"; vs_lr=$?', 'mkdir "$vs_ln"; vs_lock_free "$vs_la"; vs_lr=$?', 'another made the name anew')), stands(taken)]; await t.end();
  ok(same(apart, ['apart', ['', `${T}.apart-N`]]) && fs.readdirSync(path.join(taken.home, fs.readdirSync(taken.home).find((f) => f.includes('.apart-')))).length === 1, '…and another program made that name anew meanwhile: said by a word of its own, and nothing is deleted', apart);
  await p.end(); ok(same([await run(h.text), stands(h), await run(taken.text), stands(taken)], ['moved', ['the shared one', ''], 'moved', ['the shared one', '']]), 'the programs have ended: the next start shares each home, and nothing set aside is left over');
  // a run that was cut between the two moves: the folder lies aside, under a name of its own, and nothing stands in its place
  const cut = async (own) => { const c = homes(own); fs.renameSync(path.join(c.home, T), path.join(c.home, `${T}.apart-7`)); return c; }, inUse = await cut([`${X}.lock`]), left = await cut([`${X}.lock`]), u = await holds(path.join(inUse.home, `${T}.apart-7`, `${X}.lock`)), ends = [await run(inUse.text), stands(inUse), await run(left.text), stands(left)]; await u.end();
  ok(same(ends, ['held', [`${X}.lock`, ''], 'made', ['the shared one', '']]), 'a run that was cut half way: the next one asks the same question of what it set aside; held: back under its name; nobody: gone, and the link comes', ends);
  // one at a time a home: a turn that somebody has, and one that a cut run left; and a link that lies aside leads nobody's hand into the shared folder
  const turn = homes([`${X}.lock`]), TURN = path.join(turn.home, `.${T}.turn`), lies = homes(); fs.mkdirSync(TURN); const busy = [await run(turn.text), stands(turn)[0]]; fs.utimesSync(TURN, new Date(Date.now() - 6e5), new Date(Date.now() - 6e5)); const after = [await run(turn.text), stands(turn)];
  fs.mkdirSync(path.join(lies.shared, T)); fs.writeFileSync(path.join(lies.shared, T, `${Y}.lock`), ''); fs.symlinkSync(path.join(lies.shared, T), path.join(lies.home, `${T}.apart-8`)); const safe = [await run(lies.text), fs.existsSync(path.join(lies.shared, T, `${Y}.lock`))];
  ok(same(busy, ['busy', `${X}.lock`]) && same(after, ['moved', ['the shared one', '']]) && same(safe, ['made', true]), 'another start is at it: nothing is touched; ten minutes later that turn is nobody\'s; a link that lies aside is never followed: the shared locks stay', { busy, after, safe });
  const MINE = h.text.slice(h.text.indexOf('vs_lock_free() {')); ok(!/(?:\bin|;;)\s*(?!esac)[^(\s;$"][^()\n]*\)/.test(MINE) && /case \$\? in \(0\) ;; \(1\)/.test(MINE), 'every pattern of its text has both its brackets: an older bash, a Mac\'s sh, reads the text only so');
}

console.log('— ③ asked once at a time, said once, and it refuses no start');
{
  const said = [], log = (l) => said.push(l), h = homes(), asked = []; let go = null; const slow = (text) => { asked.push(text); return new Promise((r) => { go = r; }); };
  const two = [LH.shareLocks({ ...h, id: 'cxs-1', run: slow, log }), LH.shareLocks({ ...h, id: 'cxs-1', run: slow, log })]; await new Promise((r) => setImmediate(r)); go('LOCKS:held\n'); const words = await Promise.all(two), by = (out) => LH.shareLocks({ ...h, id: 'cxs-1', run: async () => out, log });
  await by('LOCKS:held\n'); await by('LOCKS:moved\n'); await by('LOCKS:linked\n'); const broke = await LH.shareLocks({ ...h, id: 'cxs-1', run: async () => { throw new Error(h.home); }, log }), cut = await by('LOCKS:'); LH.heardThere('LOCKS:made\n', 'cxs-1 box', log); LH.heardThere('LOCKS:made\n', 'cxs-1 box', log);
  ok(asked.length === 1 && asked[0] === h.text && same(words, ['held', 'held']) && broke === 'unread' && cut === 'unread', 'two starts of one moment in a home share one act; a shell that breaks, or is cut short, is «not known»: the start goes on', { asked: asked.length, words, broke, cut });
  ok(said.length === 4 && said.every((l) => l.startsWith('[codex-locks] cxs-1') && !l.includes(TOP)) && /asked again at its next start/.test(said[0]) && /refused on another/.test(said[1]) && /who holds one there could not be read/.test(said[2]) && /on another machine/.test(said[3]), 'the journal hears each word of a home once, by the account\'s id and with no path; that it is there already is no news', said);
}

console.log('— ④ the start on this computer, and an account\'s home on another one');
{
  const shared = path.join(HOME, '.codex'), start4 = async (spawnAccount, by = require('../src/spawn/local.js')) => { const out = await by.terminal({ ctx: { hosts: {}, activeSessions: new Map() }, data: {}, backend: 'codex', SP: {}, sessionMode: 'terminal', session: {}, spawnAccount, sweepOpts: () => ({}), usageEnvPairs: [], ws: { send: () => { } }, id: 'sess-5', spawnCmd: 'codex', spawnArgs: ['a'], spawnEnvPairs: [], spawnCwd: '/w' }); return out && out.spawnArgs.join(); };
  const acct = homes(), prov = homes(), red = homes(), at = (h) => { try { return fs.realpathSync(path.join(h.home, T)) === fs.realpathSync(path.join(shared, T)); } catch { return false; } };
  const by = MC.load('src/spawn/local.js', anchored(fs.readFileSync(path.join(REPO, 'src/spawn/local.js'), 'utf8'), "if (home) await creds.readyHome({ home, id: spawnAccount.id || 'an account' });", '', 'the home is not looked at'), 'unready');
  const starts = [await start4({ id: 'cxs-1', localEnv: { CODEX_HOME: acct.home } }), await start4({ id: 'pv-1', kind: 'provider', localEnv: { CODEX_HOME: prov.home, X: '1' } }), await start4(null), await start4({ id: 'cxs-2', localEnv: { CODEX_HOME: red.home } }, by), await start4({ id: 'cxs-3', localEnv: { CODEX_HOME: path.join(TOP, 'nowhere') } })];
  ok(same(starts, ['a', 'a', 'a', 'a', 'a']) && at(acct) && at(prov) && !at(red), 'a start on an account, and one on a model provider, has the shared folder of locks before its program begins; one on the machine\'s own login needs nothing; a home that cannot be read stops no start (RED, not looked at: a folder of its own again)', { starts, acct: stands(acct), prov: stands(prov), red: stands(red) });
  const x = codexAcct(), there = async (Lm) => { const home = machine(); codexIn(x.there(home), { who: A, at: NEW }); const r = await start(x, home, { mode: 'terminal', ...(Lm ? { Lm } : {}) }), p = path.join(x.there(home), T); let is = 'nothing'; try { is = fs.realpathSync(p) === fs.realpathSync(path.join(home, '.codex', T)) ? 'the shared one' : 'its own'; } catch { } return [r.started, is]; };
  const far = await there(), farRed = await there(MC.load(SSH_REL, anchored(SSH_SRC, '...(rc.ready ? [', '...(false ? [', 'nothing behind the links'), 'ssh-unready'));
  ok(same(far, [true, 'the shared one']) && same(farRed, [true, 'nothing']), 'BY SSH: the account\'s home on that machine gets the same with its ship (RED, without that step: none)', { far, farRed });
}
report();
