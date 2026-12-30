#!/usr/bin/env node
// test-empty-chat-look — MAY A CHAT WITHOUT A WORD START UNDER ITS OWN ID: what its machine says (row B-853f, 主开发 r19410, lane bl-tests-chrome): src/harnesses/claude.js EMPTY_HEAD and emptyTail, heard by src/writer-sweep.js. Without a file nothing refuses a second program under one id (measured on 2.1.358: two
// programs, two locks, one conversation), so whoever was asked to end is waited for, and the file is looked for where it would lie. The sweep's own text, whole, run by sh over made-up homes, on both of its roads; its scan of open files is narrowed to this program. Every program it ends is this suite's own.
//   ① has it a file · ② its first run: one that takes its time to end, one that stays, one that has no lock yet, a lock whose process is gone, strangers · ③ where nobody asks, nothing is waited for and nothing said · ④ over ssh, and as a look that ends nobody
// Run: node scripts/test-empty-chat-look.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import cp from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { ok, report } = checker({ log: (s) => console.log(s), err: (s) => console.error(s) });
const WS = require('../src/writer-sweep.js'), CLAUDE = require('../src/harnesses/index.js').get('claude'), dir = scratchDir('empty-chat-look');
const ID = '0e853f00-0000-4000-8000-00000000000a', OTHER = '0e853f00-0000-4000-8000-00000000000b', shq = (s) => `'${String(s).replace(/'/g, `'"'"'`)}'`, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let homes = 0;
/** a home: `files` = what lies in it, by its place (a value of `{ link }` is a link); `locks` = [pid, conversation] */
const home = (files = {}, locks = []) => {
  const h = path.join(dir, `h${++homes}`); fs.mkdirSync(h, { recursive: true });
  for (const [k, v] of [...Object.entries(files), ...locks.map(([pid, sessionId]) => [`.claude/sessions/${pid}.json`, JSON.stringify({ pid, sessionId })])]) { const p = path.join(h, k); fs.mkdirSync(v === null ? p : path.dirname(p), { recursive: true }); if (v !== null) { if (typeof v !== 'string') fs.symlinkSync(v.link, p); else fs.writeFileSync(p, v); } }
  return h;
};
const sh = (cmd, args, { env, input = null, timeout = 20000 }) => new Promise((res, rej) => { const c = cp.execFile(cmd, args, { env, timeout }, (e, o) => (e ? rej(e) : res(String(o)))); if (input !== null) c.stdin.end(input); });
/** the sweep before a start of ID over that home, by the link's road or by ssh's; `text` = a copy of its text */
const look = (h, { text = (t) => t, env = {}, ssh = false, ...o } = {}) => {
  const its = { PATH: process.env.PATH, HOME: h, ...env }, own = (t) => (t.includes('vs_all') ? anchored(t, '{ { pgrep -f -- ', `{ { pgrep -P ${process.pid} -f -- `, 'its own programs alone') : t), sweep = (...a) => text(own(anchored(CLAUDE.store.writerSweep(...a), '/proc/[0-9]*; do', `/proc/${process.pid}; do`, 'the scan narrowed to this suite')));
  const link = { deviceBounded: async () => { if (ssh) throw new Error('no link'); return { runCmd: async (cmd, args) => ({ stdout: await sh(cmd, args, { env: its }) }) }; }, get: () => ({ transport: 'ssh' }), sshArgs: () => [], sshEnv: () => ({}) };
  return WS.sweepWriters(link, ssh ? 'h1' : null, ID, { shq, sweep, empty: true, rc: { ARGV_SCRIPT: '', remoteCommand: (_s, argv) => argv }, execFileAsync: (_ssh, args, { input }) => { const [cmd, ...rest] = args.at(-1); return sh(cmd, rest, { env: its, input }); }, ...o });
};
const kids = [], bin = path.join(dir, 'claude'); fs.symlinkSync(process.execPath, bin); process.on('exit', () => { for (const k of kids) { try { k.kill('SIGKILL'); } catch { } } });
/** a program of its own, running: `onEnd` = what it does when it is asked to end */
const program = async (onEnd = '', exe = bin, words = []) => { const k = cp.spawn(exe, ['-e', `${onEnd ? `process.on('SIGTERM', () => { ${onEnd} });` : ''} setTimeout(() => {}, 60000); console.log('up')`, '--', ...words], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(k); await new Promise((r) => k.stdout.once('data', r)); return k; };
const lives = (k) => k.exitCode === null && k.signalCode === null && (() => { try { return !/^\d+ \(.*\) Z/.test(fs.readFileSync(`/proc/${k.pid}/stat`, 'utf8')); } catch { return false; } })();
/** …and a folder of the program's own, where CLAUDE_CONFIG_DIR may point */
const kept = (files) => home({ [`projects/-w/${OTHER}.jsonl`]: 'x', ...files });
const once = (t) => anchored(t, '[ "$vs_n" -lt 10 ]', '[ "$vs_n" -lt 1 ]', 'one that stays: asked twice, not eleven times'), P = '.claude/projects/', named = (r) => (WS.sweepBlock(r, 'this machine') || { i18n: { params: { pid: '' } } }).i18n.params.pid;

console.log('① has it a file');
{
  const far = home({ [`${P}-w/${OTHER}.jsonl`]: 'x', [`${P}-far`]: { link: path.join(dir, 'a-disk-that-is-away') } }), shut = home({ [`${P}-shut/x`]: 'x' }); fs.chmodSync(path.join(shut, P, '-shut'), 0o600); const plain = home({ '.claude/x': 'x' }), root = process.getuid() === 0;
  const CASES = [['nothing was ever written there', plain, 'none'], ['other conversations alone', home({ [`${P}-w/${OTHER}.jsonl`]: 'x' }), 'none'], ['no folder yet in that place', home({ [P]: null }), 'none'], ['its file, in whichever folder', home({ [`${P}-w/x`]: 'x', [`${P}-another/${ID}.jsonl`]: 'x' }), 'there'],
    ['its file on a disk that is away', home({ [`${P}-w/${ID}.jsonl`]: { link: '/nowhere/at/all' } }), 'there'], ['no home of the program', home(), 'unread'], ['its folder on a disk that is away', home({ '.claude/projects': { link: '/nowhere/at/all' } }), 'unread'], ['one of the folders on such a disk', far, 'unread'], ...(root ? [] : [['a folder that is shut', shut, 'unread']]),
    ['the program keeps its files elsewhere, in a folder that is away', plain, 'unread', { env: { CLAUDE_CONFIG_DIR: '/elsewhere' } }], ['…in one whose place nobody can tell', plain, 'unread', { env: { CLAUDE_CONFIG_DIR: 'here' } }], ['…in one that holds other conversations', plain, 'none', { env: { CLAUDE_CONFIG_DIR: kept({}) } }], ['…and its file there', plain, 'there', { env: { CLAUDE_CONFIG_DIR: kept({ [`projects/-w/${ID}.jsonl`]: 'x' }) + '/' } }], ['…and its file in the home\'s own place all the same', home({ [`${P}-w/${ID}.jsonl`]: 'x' }), 'there', { env: { CLAUDE_CONFIG_DIR: kept({}) } }], ['…and where it names the home\'s own', plain, 'none', { env: { CLAUDE_CONFIG_DIR: path.join(plain, '.claude') + '/' } }]];
  const got = await Promise.all(CASES.map(async ([, h, , o]) => { const r = await look(h, o); return [r.file, r.swept.length, named(r)]; })); CASES.forEach(([what, , want], i) => ok(same(got[i], [want, 0, '']), `${what}: ${want}`, got[i])); fs.chmodSync(path.join(shut, P, '-shut'), 0o700); if (root) console.log('  - a folder that is shut: not asked, this user may read all of them');
  const blunt = await look(far, { text: (t) => anchored(t, 'echo "$vs_a"', 'echo none', 'what could not be looked at is none') }); ok(blunt.file === 'none', 'RED (a folder that was not read holds none, a copy): a conversation with words would begin a second time', blunt);
}

/** a machine on which one program's words are never told: its search hangs (here for six seconds, longer than its bound and shorter than the look's) → …and `waited`: was the look back only when that search was over */
const stuck = async (name, o = {}) => { const b = path.join(dir, name), its = path.join(b, 'on'), over = path.join(b, 'over'); fs.mkdirSync(b); fs.writeFileSync(its, ''); fs.writeFileSync(path.join(b, 'pgrep'), `#!/bin/sh\ni=0; while [ -e '${its}' ] && [ "$i" -lt 30 ]; do sleep 0.2; i=$((i + 1)); done\n[ ! -e '${its}' ] || : > '${over}'\n`, { mode: 0o755 }); try { const r = await look(home({ '.claude/x': 'x' }), { env: { PATH: `${b}:${process.env.PATH}` }, ...o }); return { ...r, waited: fs.existsSync(over) }; } finally { fs.rmSync(its, { force: true }); } };   // (it goes by itself once the look is over)
console.log('② its first run');
{
  const SLOW = 'setTimeout(() => process.exit(0), 900)', [slow, slow2, stays, node, theirs, gone] = await Promise.all([program(SLOW), program(SLOW), program('void 0'), program('', process.execPath), program(), program()]); gone.kill('SIGKILL'); await new Promise((r) => (lives(gone) ? gone.once('exit', r) : r()));
  const asked = async (locks, o) => { const r = await look(home({ '.claude/x': 'x' }, locks), o), pid = locks[0][0], k = kids.find((x) => x.pid === pid); return { ended: r.swept.includes(String(pid)), runs: lives(k), file: r.file, named: named(r) === String(pid) }; };
  const [a, red, b, c, d] = await Promise.all([asked([[slow.pid, ID]]), asked([[slow2.pid, ID]], { text: (t) => anchored(t, 'SWEPT:*) vs_left="$vs_left ${vs_l#*:}";;', 'SWEPT:*) ;;', 'nobody is waited for') }), asked([[stays.pid, ID]], { text: once }), asked([[gone.pid, ID]]), asked([[node.pid, ID], [theirs.pid, OTHER]])]);
  ok(same(a, { ended: true, runs: false, file: 'none', named: false }), 'one that takes its time to end is waited for: the answer comes once it is over', a); ok(same(red, { ended: true, runs: true, file: 'none', named: false }), 'RED (not waited for, a copy): the second program would begin beside the first, under one id', red);
  ok(same(b, { ended: true, runs: true, file: 'none', named: true }), 'one that stays is said, and the start is refused by its number', b);
  ok(same(c, { ended: false, runs: false, file: 'none', named: false }), 'a lock whose process is gone is nobody', c); ok(same(d, { ended: false, runs: true, file: 'none', named: false }) && lives(theirs), 'another program whose number stands in such a lock, and the program of another conversation, are left alone and hold nothing up', d);
  const at = await program(SLOW), GROUP = (t) => anchored(t, 'echo end; } 2>/dev/null & { sleep 3; echo late; } 2>/dev/null & } |', 'echo end; } & { sleep 3; echo late; } & } 2>/dev/null |', 'the errors put away for both'), [away, late, lateSsh, lateRed] = await Promise.all([look(home({ '.claude/x': 'x' }), { env: { CLAUDE_CONFIG_DIR: kept({ [`sessions/${at.pid}.json`]: JSON.stringify({ pid: at.pid, sessionId: ID }) }) } }), stuck('stuck'), stuck('stuck-ssh', { ssh: true }), stuck('stuck-red', { text: GROUP })]);
  ok(same(away.swept, [String(at.pid)]) && !lives(at) && away.file === 'none', 'the lock of a program that keeps its files elsewhere lies there too: it is ended and waited for', away);
  ok([late, lateSsh].every((r) => r.file === 'unread' && r.swept.length === 0 && r.waited === false), 'the search over every program\'s words has a bound of its own: where one of them never answers, nobody says that there is no file, and the start does not wait for it, by either road', { late, lateSsh });
  ok(lateRed.file === 'unread' && lateRed.waited === true, 'RED (its errors put away by the group round it): the look has its answer, and is back only when that search is over', lateRed);
  const [young, cleared] = await Promise.all([program(SLOW, bin, ['--session-id', ID]), program('', bin, ['--session-id', ID])]), r = await look(home({ '.claude/x': 'x' }, [[cleared.pid, OTHER]])), first = [r.swept, lives(young), r.file];   // (alone, behind the others: every look of this id finds them)
  ok(same(first, [[String(young.pid)], false, 'none']) && lives(cleared), 'one that began it a moment ago has no lock yet: found by its own words, and waited for; one with the same words whose lock names another conversation by now (a /clear) is left alone', first); cleared.kill('SIGKILL');
}

console.log('③ where nobody asks');
{
  const T = (o) => CLAUDE.store.writerSweep(ID, shq, o), k = await program('setTimeout(() => process.exit(0), 900)'), r = await look(home({ '.claude/x': 'x' }, [[k.pid, ID]]), { empty: false });
  const legs = T({}).slice(T({}).indexOf('if [ -d /proc/1 ]'));
  ok(T({}) === T({ empty: false }) && !/vs_all|FILE:/.test(T({})) && T({ empty: true }).split(legs).length === 2 && r.swept.includes(String(k.pid)) && lives(k) && !('file' in r), 'every other start has the sweep as it was: no wait, no word of a file', { file: r.file, swept: r.swept });
}

console.log('④ over ssh, and as a look');
{
  const k = await program(), [far, look1] = await Promise.all([look(home({ [`${P}-w/${ID}.jsonl`]: 'x' }), { ssh: true }), look(home({ '.claude/x': 'x' }, [[k.pid, ID]]), { look: true })]);
  ok(far.file === 'there' && far.via === 'ssh', 'the other road to a machine hears the same', far); ok(lives(k) && look1.swept.length === 0 && named(look1) === String(k.pid), 'a start that nobody pressed ends nobody there: who runs it is named, and nothing is started', look1);
}
report('test-empty-chat-look');
