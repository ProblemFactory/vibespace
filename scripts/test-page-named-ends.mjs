#!/usr/bin/env node
// AN END A PERSON PRESSES ON A PAGE NAMES A PROCESS, NEVER A NUMBER ALONE (row B-55ac, 主开发 r16035 / r16039, lane bl-tests-a).
//
// The scene of every door: TWO living processes of ONE kind, A and B. The page's row was drawn for A; the number the press carries is
// B's now (a number that came back — the machine cannot be made to hand one out again, so the press carries B's number with A's
// start: the same question for the hub). The release asked only the kind («is it a claude?», «is its folder a deleted one?»), which
// B passes too: B was ended. Now B lives, the refusal has a name, and only the right pair ends A.
//   § 1  Terminate on a conversation of this machine   POST /api/kill-pid {pid, start}              (the shipped handler)
//   § 2  Terminate on a paired machine                 POST /api/kill-pid {pid, start, host}        (its script run by the real shells)
//   § 3  the Kill of an orphaned listener              PortForwardManager.killOrphan(pid, start)
//   § 4  every list hands the page that start: this machine's locks, the ssh listing's script, a device's snapshot; and a lock that
//        states its start is no running conversation on any of them once another process has its number (主开发 r16353)
//   § 5  a new conversation in the folder of one that has ended: each list names it as itself, so the ended one's row can end nobody
//        (主开发 r16379)
// What the page does with it, and what needs no process, is scripts/test-page-named-ends-pins.mjs (quick: a lane's own gate runs it).
// An older page's press (a number alone), a row with no start and a start that is no start are refused by name at each door.
// Every stand-in is this suite's own child, ended by its handle; what still runs at the end is said by name.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { endOwn } = heldEnds((name, answer) => ok(false, name, answer));
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!fs.existsSync('/proc/self/stat')) { console.log('  · SKIP the whole suite: no /proc here (its stand-ins are read by it)'); report(); }

const ROOT = scratch('page-named-ends'), HOME = path.join(ROOT, 'home');
fs.mkdirSync(path.join(HOME, '.claude', 'sessions'), { recursive: true });
process.env.HOME = HOME;   // before any product module is loaded: the listings of § 4 read THIS home only
const PI = require('../src/proc-identity.js');

// ── the stand-ins ──
const CLI = path.join(ROOT, 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js');   // an npm-installed claude, as the identity reads it
fs.mkdirSync(path.dirname(CLI), { recursive: true });
fs.writeFileSync(CLI, 'setTimeout(() => {}, 120000);\n');
const READER = path.join(ROOT, 'reader.js');   // no agent: its command line only NAMES a transcript
fs.writeFileSync(READER, 'setTimeout(() => {}, 120000);\n');
const LISTENER = path.join(ROOT, 'listener.js');
fs.writeFileSync(LISTENER, "require('http').createServer(() => { }).listen(0, '127.0.0.1', function () { console.log(this.address().port); });\n");
const held = [];
const over = (c) => c.exitCode !== null || c.signalCode !== null;
const argvOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); } catch { return []; } };
async function stand(what, file, args = [], opts = {}) {
  const c = spawn(process.execPath, [file, ...args], { cwd: ROOT, stdio: 'ignore', ...opts });
  held.push([c, what]);
  for (const end = Date.now() + 15000; Date.now() < end && argvOf(c.pid)[1] !== file && !over(c);) await sleep(20);
  c.start = PI.startToken(c.pid);
  await sleep(40);   // the next one is born at another tick (a tick is 10 ms)
  return c;
}
const claude = (what) => stand(what, CLI);
const ended = async (c, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end && !over(c);) await sleep(20); return over(c); };
/** B still lives a moment after the answer: a signal sent would have ended it by then (the stand-ins take SIGTERM as it comes) */
const lives = async (c) => { await sleep(400); return !over(c); };

// ── the shipped handler of both Terminates ──
const { HostManager, killPidShell } = require('../src/hosts.js');
const hm = new HostManager({ dataDir: fs.mkdirSync(path.join(ROOT, 'hm'), { recursive: true }) });
hm._state.hosts = [{ id: 'h1', name: 'far-one', transport: 'dial', host: 'x', user: 'u' }, { id: 'h2', name: 'far-two', transport: 'ssh', host: 'x', user: 'u' }];
const runHere = (argv, script, env = {}) => { const r = spawnSync(argv[0], [...argv.slice(1), '-c', script], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH, HOME, ...env } }); return String(r.stdout || ''); };
hm.deviceBounded = async () => ({ async runCmd(cmd, args) { return { stdout: runHere([cmd], args[1]) }; } });   // a device runs `sh -c <script>`: so does this one, here
const sessions = require('../src/routes/sessions.js');
sessions.setup({
  activeSessions: new Map(), webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: () => ({}), BUFFERS_DIR: ROOT, PERMISSION_MODES: [],
  execFileSync: () => { throw new Error('no program from this suite'); }, hosts: hm, accounts: null, sessionAuth: () => ({}), serverSetting: () => undefined,
});
const layer = sessions.router.stack.find((l) => l.route?.path === '/api/kill-pid');
const press = (body) => new Promise((resolve) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
  Promise.resolve(layer.route.stack[0].handle({ body, headers: { 'sec-fetch-site': 'same-origin' }, socket: {} }, res)).catch((e) => resolve({ code: 0, body: { error: String(e) } }));
});
/** A press that must send nothing: whatever it would signal, or run on the paired machine, is written down in place of being done */
async function heldBack(fn) {
  const reached = [], kill = process.kill, device = hm.deviceBounded;
  process.kill = (pid, sig) => { reached.push([pid, sig]); return true; };
  hm.deviceBounded = async () => ({ runCmd: async (cmd, args) => { reached.push([cmd, args[1].slice(-80)]); return { stdout: 'VS_OK\n' }; } });
  try { return { out: await fn(), reached }; } finally { process.kill = kill; hm.deviceBounded = device; }
}
/** numbers that name no process, or many: 0 is the hub's own group, -1 everybody, a negative one that process's group */
const NOBODY = (c) => [0, 1, -1, -c.pid, 1.5];
const refused = (r, code) => r.code === 409 && !!r.body && r.body.code === code && typeof r.body.error === 'string' && !!r.body.i18n && typeof r.body.i18n.key === 'string';

/** One Terminate door, whole: the wrong pair, an older page, no start, a start that is none, the right pair, the pair again. */
async function door(name, more) {
  const A = await claude(`${name}: A`), B = await claude(`${name}: B`), R = await stand(`${name}: a reader`, READER, [path.join(HOME, '.claude', 'projects', 'x.jsonl')]);
  ok(/^l\d+$/.test(A.start) && /^l\d+$/.test(B.start) && A.start !== B.start && !over(A) && !over(B), `${name}: two living claudes, each with a start of its own`, { A: A.start, B: B.start });
  const wrong = await press({ pid: B.pid, start: A.start, ...more });
  ok(await lives(B), `${name}: B's number with the start of the process the row showed ⇒ B LIVES`, wrong);
  ok(refused(wrong, 'end_moved'), `${name}: …and the refusal has its name (end_moved), its words and their key`, wrong);
  const old = await press({ pid: B.pid, ...more });
  ok(await lives(B) && refused(old, 'end_page_old'), `${name}: a number alone (an older page) ends nobody, by its own name (end_page_old)`, old);
  const none = await press({ pid: B.pid, start: null, ...more }), odd = await press({ pid: B.pid, start: `${B.start}'; kill -9 ${B.pid} #`, ...more });
  ok(await lives(B) && refused(none, 'end_no_start') && refused(odd, 'end_no_start'), `${name}: a row with no start, and a start that is none, end nobody (end_no_start)`, { none, odd });
  const many = await heldBack(async () => { const r = []; for (const n of NOBODY(B)) r.push([n, await press({ pid: n, start: B.start, ...more })]); return r; });
  ok(many.reached.length === 0 && many.out.every(([n, r]) => r.code === 400 && r.body.error === (n ? 'bad pid' : 'pid required')) && await lives(B), `${name}: 0, 1, -1, the negative of a living one's number and a fraction are refused, and nothing is sent`, many);
  const kind = await press({ pid: R.pid, start: R.start, ...more });
  ok(await lives(R) && kind.code >= 400 && /not a claude\/codex process/.test(String(kind.body && kind.body.error)), `${name}: the test of kind stands: a reader, by its own right pair, is refused and lives`, kind);
  const right = await press({ pid: A.pid, start: A.start, ...more });
  ok(await ended(A) && A.signalCode === 'SIGTERM' && right.body.success === true && right.body.gone === false && !over(B), `${name}: the right pair ends A, and A alone`, { right, A: A.signalCode, B: B.signalCode });
  const again = await press({ pid: A.pid, start: A.start, ...more });
  ok(again.code === 200 && again.body.success === true && again.body.gone === true, `${name}: pressed again: it had already ended, said as that`, again);
  return { B, none, old };
}

/** A section that throws is a red of its own; the next one still runs */
const section = async (name, fn) => { console.log(`— ${name}`); try { await fn(); } catch (e) { ok(false, `${name}: the section stopped — ${(e && e.message) || e}`, String((e && e.stack) || '').split('\n').slice(1, 3).join(' ')); } };
let here = null, far = null;

await section('§ 1 this machine', async () => {
here = await door('this machine', {});
ok(!!here.none.body && /when this process started could not be read/.test(here.none.body.error), 'this machine: a row with no start is told what could not be read', here.none);
// a start this machine has no way to compare (ps's text, where the kernel's ticks are read): not checked, so not ended, and never «gone»
const B = here.B, odd = await press({ pid: B.pid, start: 'uTue Dec 15 23:01:05 2020' });
ok(refused(odd, 'end_unread') && await lives(B), 'this machine: a process that could not be checked is refused by name (end_unread), and lives', odd);
// …and a signal the system refuses (another user's process): said as that, never as «it had already ended»
const kill = process.kill, tried = []; let no = null;
process.kill = (pid, sig) => { tried.push([pid, sig]); throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' }); };
try { no = await press({ pid: B.pid, start: B.start }); } finally { process.kill = kill; }
ok(no.code === 403 && /permission denied/.test(no.body.error) && !no.body.success && JSON.stringify(tried) === JSON.stringify([[B.pid, 'SIGTERM']]) && await lives(B), 'this machine: a signal the system refuses is said as «permission denied», never as an end', { no, tried });
});

await section('§ 2 a paired machine', async () => {
far = await door('a paired machine', { host: 'h1' });
ok(!!far.none.body && !!far.none.body.i18n && far.none.body.i18n.params?.machine === 'far-one' && /when this process started on far-one.*The list is being read again/.test(far.none.body.error), 'a paired machine: a row with no start is told what to do, with the machine\'s name', far.none);
});

// the shells of this machine a login may have: both far scripts are read by each (§ 2 and § 4)
const shells = [['sh'], ['bash'], ['zsh'], ['dash']].filter(([s]) => spawnSync('sh', ['-c', `command -v ${s}`]).status === 0 || console.log(`  · SKIP ${s}: not here`));
const bb = ['/usr/bin/busybox', '/bin/busybox'].find((p) => fs.existsSync(p));
if (bb) shells.push([bb, 'sh']); else console.log('  · SKIP busybox\'s shell: not here');

await section('§ 2 the script itself', async () => {
  const B = far.B, stranger = here.B.start, said = [], took = [];
  for (const sh of shells) said.push([sh.join(' '), runHere(sh, killPidShell(B.pid, stranger)).trim()]);
  ok(shells.length >= 2 && said.every(([, o]) => o === 'VS_MOVED') && await lives(B), `the script in every shell here (${shells.length}): another process's start ⇒ VS_MOVED, B lives`, said);
  const { farWord } = require('../src/server/page-end.js'), greeted = shells.map((sh) => farWord(runHere(sh, `printf 'Welcome to VS_OK '\n${killPidShell(B.pid, stranger)}`), ['VS_OK', 'VS_MOVED']));
  ok(greeted.every((w) => w === 'VS_MOVED') && await lives(B), '…heard behind a login text with no newline at its end too', greeted);
  for (const sh of shells) { const c = await claude(`one for ${sh.join(' ')}`), o = runHere(sh, killPidShell(c.pid, c.start)).trim(); took.push([sh.join(' '), o, await ended(c), c.signalCode]); }
  ok(took.every(([, o, gone, sig]) => o === 'VS_OK' && gone && sig === 'SIGTERM'), '…and the right pair ends it in each of them', took);
  // a machine with no process folder (a Mac): the start is ps's text there. The script's own bytes, its /proc pointed at nothing
  const noProc = (script) => script.split('/proc/').join(`${ROOT}/no-proc/`);
  const lstart = spawnSync('ps', ['-p', String(B.pid), '-o', 'lstart='], { encoding: 'utf8', env: { PATH: process.env.PATH, LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' } }).stdout.trim().replace(/\s+/g, ' ');
  const mac = runHere(['sh'], noProc(killPidShell(B.pid, 'uTue Dec 15 23:01:05 2020'))).trim();
  ok(PI.shownStart('u' + lstart) === 'u' + lstart && mac === 'VS_MOVED' && await lives(B), 'no process folder there (a Mac): the start is read by ps in one locale and zone; another start ⇒ VS_MOVED, B lives', { lstart, mac });
  if (bb) {
    const blind = runHere([bb, 'sh'], noProc(killPidShell(B.pid, 'u' + lstart)), { PATH: path.join(ROOT, 'no-programs') }).trim();
    ok(blind === 'VS_UNPROVEN' && await lives(B), 'a machine where nothing can read the start ⇒ VS_UNPROVEN: never «gone», nothing signalled', blind);
  }
  const macGone = await claude('one for the Mac road'), macStart = 'u' + spawnSync('ps', ['-p', String(macGone.pid), '-o', 'lstart='], { encoding: 'utf8', env: { PATH: process.env.PATH, LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' } }).stdout.trim().replace(/\s+/g, ' ');
  const macRight = runHere(['sh'], noProc(killPidShell(macGone.pid, macStart))).trim();
  ok(macRight === 'VS_OK' && await ended(macGone), '…and the right pair ends it there too', { macRight, macStart });
  const throws = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
  ok(throws(() => killPidShell(B.pid)) !== '' && throws(() => killPidShell(B.pid, "l1'; true")) !== '' && throws(() => killPidShell('7; true', B.start)) !== '', 'the script\'s builder takes no number without a start, and no word of another form');
  // CONTROL: the script without the verdict (the release's own question of kind alone) ends the wrong one
  const M = mutantCopies('page-named-ends', REPO), W = await claude('the control\'s wrong one');
  const bare = M.load('src/hosts.js', anchored(anchored(read('src/hosts.js'), "elif ! vs_same_proc ${p} '${t}'; then vs_not_it\n", '', 'no-verdict'), "then if vs_same_proc ${p} '${t}'; then kill -TERM ${p} && echo VS_OK; else vs_not_it; fi", 'then kill -TERM ${p} && echo VS_OK', 'no-proof'), 'no-verdict');
  const bareSays = runHere(['sh'], bare.killPidShell(W.pid, stranger)).trim();
  ok(bareSays === 'VS_OK' && await ended(W), 'CONTROL (a copy that asks only the kind, as released): the same press ENDS the wrong claude and says it went well ⇒ RED', bareSays);
  const PEND = 'src/server/page-end.js', BY_NUMBER = 'PI.signalIdentity(PI.identityOf(asked.pid), signal, { what })', PROOF = 'PI.signalIdentity(id, signal, { what })';
  const PEm = M.load(PEND, anchored(anchored(read(PEND), "  if (verdict !== 'same') {\n", '  if (false) {\n', 'no-judge'), PROOF, BY_NUMBER, 'by-number'), 'by-number');
  const W2 = await claude('the control\'s second wrong one'), m2 = PEm.endShown(PEm.askedEnd(W2.pid, stranger));
  ok(m2.ok === true && await ended(W2), 'CONTROL (a copy of this machine\'s end that signals whatever holds the number now): the wrong claude is ended ⇒ RED', m2);
  // THE SECOND PROOF ALONE: the number changes hands between the first verdict and the signal. The first is made to say «the same» for a
  // stranger; the call that signals asks once more, by itself
  const between = (end, c) => { const judge = PI.judge; PI.judge = () => ({ verdict: 'same', cur: null }); try { return end.endShown(end.askedEnd(c.pid, stranger)); } catch (e) { return { code: e.code }; } finally { PI.judge = judge; } };
  const late = between(require(`../${PEND}`), B);
  ok(late.code === 'end_moved' && await lives(B), 'a number that changes hands after the first verdict: the call that signals proves it once more, and nobody is ended', late);
  const W3 = await claude('the control\'s third wrong one'), m3 = between(M.load(PEND, anchored(read(PEND), PROOF, BY_NUMBER, 'one proof'), 'one-proof'), W3);
  ok(m3.ok === true && await ended(W3), 'CONTROL (a copy whose signal goes to the number the first verdict was asked of): the wrong claude is ended ⇒ RED', m3);
});

await section('§ 3 an orphaned listener', async () => {
  const { PortForwardManager } = require('../src/port-forward.js');
  const lines = [];
  const pf = new PortForwardManager({ hosts: { list: () => [] }, dataDir: fs.mkdirSync(path.join(ROOT, 'pf'), { recursive: true }), broadcast: () => { }, log: (l) => lines.push(String(l)) });
  const orphan = async (what) => {
    const dir = path.join(ROOT, what); fs.mkdirSync(dir);
    const c = await stand(`the listener ${what}`, LISTENER, [], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] });
    c.port = await new Promise((resolve) => { let s = ''; c.stdout.on('data', (d) => { s += d; if (s.includes('\n')) resolve(Number(s.trim())); }); c.once('exit', () => resolve(0)); });
    fs.rmSync(dir, { recursive: true, force: true });   // the worktree removed under it
    return c;
  };
  const A = await orphan('la'), B = await orphan('lb');
  const rows = await pf.detectLocal(), rowOf = (c) => rows.find((p) => p.port === c.port) || {};
  ok(rowOf(A).orphan === true && rowOf(B).orphan === true && rowOf(A).pid === A.pid && rowOf(B).pid === B.pid, 'two living listeners of deleted folders, each its own row', [rowOf(A), rowOf(B)]);
  ok(rowOf(A).pidStart === A.start && rowOf(B).pidStart === B.start && A.start !== B.start, 'each row carries its process\'s start', { A: rowOf(A).pidStart, B: rowOf(B).pidStart });
  const kill = (pid, start) => { try { return pf.killOrphan(pid, start); } catch (e) { return { threw: e.message, code: e.code, status: e.status, i18n: e.i18n }; } };
  const wrong = kill(B.pid, A.start);
  ok(await lives(B), 'B\'s number with A\'s start ⇒ B LIVES', wrong);
  ok(wrong.code === 'end_moved' && wrong.status === 409 && !!wrong.i18n, '…refused by name (end_moved)', wrong);
  const old = kill(B.pid, undefined), none = kill(B.pid, null);
  ok(await lives(B) && old.code === 'end_page_old' && none.code === 'end_no_start', 'a number alone, and a row with no start, end nobody, each by its name', { old, none });
  const many = await heldBack(async () => NOBODY(B).map((n) => [n, kill(n, B.start)]));
  ok(many.reached.length === 0 && many.out.every(([, r]) => r.threw === 'bad pid') && await lives(B), '0, 1, -1, the negative of a living one\'s number and a fraction are refused, and nothing is sent', many);
  const healthy = await claude('a healthy one'), no = kill(healthy.pid, healthy.start);
  ok(await lives(healthy) && /refusing/.test(String(no.threw)), 'a process whose folder stands is refused, by its own right pair too', no);
  const right = kill(A.pid, A.start);
  ok(await ended(A) && right.ok === true && right.gone === false && !over(B) && lines.some((l) => l.includes(`pid ${A.pid}`)), 'the right pair ends A, and A alone, and the journal names it', { right, lines });
  const again = kill(A.pid, A.start);
  ok(again.ok === true && again.gone === true, 'pressed again: it had already ended, said as that', again);
});

await section('§ 4 the lists hand the page the start', async () => {
  const A = await claude('listed A'), B = await claude('listed B');
  const lockDir = path.join(HOME, '.claude', 'sessions'), lock = (c, sid, more) => fs.writeFileSync(path.join(lockDir, `${c.pid}.json`), JSON.stringify({ pid: c.pid, sessionId: sid, cwd: '/w/listed', startedAt: Date.now(), ...more }));
  lock(A, 'conv-a', { procStart: A.start.slice(1) });   // Linux: the CLI states its start itself
  lock(B, 'conv-b', {});                                // a lock that states none (a Mac's)
  const C = await claude('listed C'); lock(C, 'conv-c', { startedAt: Date.now() - 3600e3 });   // …and one an hour older than the process that holds its number now
  // …and two that killed CLIs left: each states its own start, and its number belongs to another process now — D is a program that is no
  // agent, E another claude whose own lock is not in this folder. Both conversations stand on disk
  const D = await stand('a program that has a dead conversation\'s number', READER), E = await claude('a claude that has another\'s number'), DEAD = path.join(HOME, '.claude', 'projects', '-w-ended');
  fs.mkdirSync(DEAD, { recursive: true });
  for (const [c, sid] of [[D, 'conv-d'], [E, 'conv-e']]) {
    lock(c, sid, { cwd: '/w/ended', procStart: String(Number(c.start.slice(1)) - 1), startedAt: Date.now() - 3600e3 });
    fs.writeFileSync(path.join(DEAD, `${sid}.jsonl`), JSON.stringify({ type: 'user', sessionId: sid, cwd: '/w/ended', message: { role: 'user', content: 'a question' } }) + '\n');
  }
  const runs = (rows, sid) => { const s = of(rows, sid); return (s.pid ?? null) !== null || (s.pidStart ?? null) !== null || /running|external|tmux/.test(String(s.status)); };
  const SS = require('../src/session-store.js'); SS.setTmuxPanes([]);
  const local = await SS.discoverClaudeSessions({ activeSessions: new Map(), webuiPids: new Set() }), of = (rows, sid) => rows.find((s) => s.sessionId === sid) || {};
  ok(of(local, 'conv-a').pid === A.pid && of(local, 'conv-a').pidStart === A.start && of(local, 'conv-b').pid === B.pid && of(local, 'conv-b').pidStart === B.start, 'this machine\'s list: both rows carry number and start (the lock\'s own, else read there)', local);
  hm._ssh = async (h, script) => runHere(['sh'], script);   // the ssh road: the real script, over this suite's home
  const ssh = await hm.discoverSessions('h2', { ttlMs: 0 });
  ok(of(ssh, 'conv-a').pidStart === A.start && of(ssh, 'conv-b').pidStart === B.start, 'the ssh list: the same two rows, the same starts', ssh);
  const both = (rows) => [of(rows, 'conv-d'), of(rows, 'conv-e')], ends = (rows, status) => both(rows).every((s) => s.status === status) && !runs(rows, 'conv-d') && !runs(rows, 'conv-e') && !over(D) && !over(E);
  ok(ends(local, 'stopped'), 'two locks whose numbers other processes have now, a program and another claude: no running conversation in this machine\'s list', both(local));
  ok(ends(ssh, 'remote-stopped'), '…nor in the ssh list: they stand there as conversations that have ended, to be resumed', both(ssh));
  ok(of(ssh, 'conv-c').pid === C.pid, '…while a lock that states no start, on a machine whose starts are ticks, compares with nothing and stays (the ssh list\'s limit)', of(ssh, 'conv-c'));
  const EVERY = 'vs_st=$(vs_start_tok "$pid"); [ -n "$vs_st" ] && echo "LT $pid $vs_st"; }', HMn = mutantCopies('page-named-ends-number', REPO).load('src/hosts.js', anchored(read('src/hosts.js'), EVERY, `grep -Eq '"procStart": *"?[0-9]' "$f" 2>/dev/null || { ${EVERY}; }`, 'the number alone'), 'the-number-alone').HostManager;
  const hmn = new HMn({ dataDir: fs.mkdirSync(path.join(ROOT, 'hmn'), { recursive: true }) }); hmn._state.hosts = hm._state.hosts; hmn._ssh = hm._ssh;
  const byNumber = await hmn.discoverSessions('h2', { ttlMs: 0 });
  ok(of(byNumber, 'conv-d').status === 'remote-running' && of(byNumber, 'conv-d').pid === D.pid && of(byNumber, 'conv-b').pidStart === B.start, 'RED (a copy whose listing reads that start only where the lock states none): the dead conversation is listed as running under the other program\'s number', of(byNumber, 'conv-d'));
  // the login shell of that machine reads the script: in every shell here a living one keeps its row and its start, a dead one has none —
  // with a process folder, and without one. There the start is what ps says, and a shell may bring its own (busybox's takes its built-in one,
  // which states no start of a number): nothing is proven then, so every lock stands and the row whose lock states none has none
  const noFolder = (script, os = 'Darwin') => script.split('/proc/').join(`${ROOT}/no-proc/`).split('$(uname -s 2>/dev/null)').join(os);
  const byShell = [], silent = shells.filter((sh) => runHere(sh, 'ps -p $$ -o lstart= 2>/dev/null').trim() === '');
  for (const sh of shells) for (const gone of [false, true]) {
    hm._ssh = async (h, script) => runHere(sh, gone ? noFolder(script) : script);
    const rows = await hm.discoverSessions('h2', { ttlMs: 0 }), b = of(rows, 'conv-b'), none = gone && silent.includes(sh), dead = ['conv-d', 'conv-e'].map((s) => runs(rows, s));
    byShell.push([`${sh.join(' ')}${gone ? ', no process folder' : ''}${none ? ', a ps that states no start' : ''}`, of(rows, 'conv-a').pid === A.pid && of(rows, 'conv-a').pidStart === A.start && b.pid === B.pid && (none ? b.pidStart === undefined : gone ? /^u[A-Z]/.test(String(b.pidStart)) : b.pidStart === B.start) && dead.every((r) => r === none)]);
  }
  ok(byShell.length >= 4 && !silent.includes(shells[0]) && byShell.every(([, right]) => right), `the listing's script in every shell here (${shells.length}), with a process folder and without one (${silent.length} of them with a ps that states no start: every lock stands there)`, byShell);
  hm._ssh = async (h, script) => runHere(['sh'], noFolder(script));   // …and a machine with no process folder that says it is a Mac
  const mac = await hm.discoverSessions('h2', { ttlMs: 0 });
  ok(/^u[A-Z]/.test(String(of(mac, 'conv-b').pidStart)) && PI.shownStart(of(mac, 'conv-b').pidStart) !== null, 'the ssh list of a machine with no process folder: ps\'s start, in the one form', of(mac, 'conv-b'));
  ok(!runs(mac, 'conv-c') && ends(mac, 'remote-stopped') && !over(C), '…and a lock older than the process that holds its number now: that process did not write it, so no conversation runs there', { c: of(mac, 'conv-c'), ended: both(mac) });
  hm._ssh = async (h, script) => runHere(['sh'], noFolder(script, 'FreeBSD'));
  const bsd = await hm.discoverSessions('h2', { ttlMs: 0 });
  ok(of(bsd, 'conv-c').pid === C.pid && of(bsd, 'conv-c').pidStart === undefined && of(bsd, 'conv-b').pid === B.pid && runs(bsd, 'conv-d') && runs(bsd, 'conv-e'), '…where it says it is another system, ps\'s text proves nothing: every lock stands, and the row whose start does not fit its lock has none, so its Terminate ends nobody', [of(bsd, 'conv-c'), ...both(bsd)]);
  const snap = spawnSync(process.execPath, [path.join(REPO, 'src/agentd/agentd.js'), '--discovery-snapshot-child'], { encoding: 'utf8', timeout: 60000, env: { PATH: process.env.PATH, HOME } });
  let facts = null; try { facts = JSON.parse(snap.stdout); } catch { }
  const DF = require('../src/discovery-facts.js'), dev = facts ? DF.interpretDiscoveryLines(DF.synthesizeDiscoveryLines(facts), { hostId: 'h1', hostName: 'far-one', claimJsonls: SS.claimJsonls }) : [];
  ok(of(dev, 'conv-a').pidStart === A.start && of(dev, 'conv-b').pidStart === B.start, 'a device\'s own snapshot: the same two rows, the same starts', { dev, err: String(snap.stderr).slice(0, 300) });
  ok(ends(dev, 'remote-stopped') && facts?.platform === process.platform, '…and the two dead conversations are no running ones there either, the one whose number a claude has included; the snapshot says which system it is', { rows: both(dev), platform: facts && facts.platform });
  const older = facts ? DF.interpretDiscoveryLines(DF.synthesizeDiscoveryLines({ ...facts, locks: facts.locks.map(({ startTok, ...l }) => l) }), { hostId: 'h1', hostName: 'far-one', claimJsonls: SS.claimJsonls }) : [];
  ok(of(older, 'conv-a').pidStart === A.start && of(older, 'conv-b').pid === B.pid && of(older, 'conv-b').pidStart === undefined, 'an older device agent\'s snapshot: the lock\'s own start still counts; a lock that states none gives a row with no start (its end is refused by name)', older);
  // the hub's own road to a paired machine: an agent whose finished cards carry the start is asked for them; an OLDER one says
  // `discovery-claims` alone and its cards carry none — it is asked for its snapshot, whose lock states the start itself (Linux)
  const asked = [], wasDevice = hm.deviceBounded, card = { sessionId: 'conv-a', cwd: '/w/listed', status: 'remote-running', host: 'h1', pid: A.pid };
  const agent = (caps, cards) => async () => ({ connect: async () => ({ info: { capabilities: caps } }), discoveryClaims: async () => { asked.push('cards'); return { sessions: cards }; },
    discoverySnapshot: async () => { asked.push('snapshot'); return { ...facts, locks: facts.locks.map(({ startTok, ...l }) => l) }; } });
  const listBy = async (m, caps, cards) => { asked.length = 0; m.deviceBounded = agent(caps, cards); const rows = await m.discoverSessions('h1', { ttlMs: 0 }); return { start: of(rows, 'conv-a').pidStart, pid: of(rows, 'conv-a').pid, asked: asked.join(' ') }; };
  const byOld = await listBy(hm, ['discovery-claims'], [card]), byNew = await listBy(hm, ['discovery-claims', 'discovery-pid-start'], [{ ...card, pidStart: A.start }]);
  hm.deviceBounded = wasDevice;
  ok(byOld.pid === A.pid && byOld.start === A.start && byOld.asked === 'snapshot', 'a paired machine with an OLDER agent: its row carries the start its lock states, so its Terminate still ends it', byOld);
  ok(byNew.pid === A.pid && byNew.start === A.start && byNew.asked === 'cards', '…an agent whose finished cards carry it is asked for those, once', byNew);
  // AN OLDER AGENT ON A MAC, from its list to the press: the lock states no start, and the agent says none beside it
  const macList = await listBy(hm, ['discovery-claims'], [card]), macRow = of(await hm.discoverSessions('h1'), 'conv-b');
  const told = await press({ pid: macRow.pid || B.pid, start: macRow.pidStart || null, host: 'h1' });   // asked of that same agent, which still says none
  hm.deviceBounded = wasDevice;
  ok(macList.asked === 'snapshot' && macRow.pid === B.pid && macRow.pidStart === undefined, 'an older agent\'s machine whose locks state no start (a Mac): the conversation is listed, its row has none', macRow);
  ok(refused(told, 'end_no_start') && told.body.agentOld === true && /agent on far-one is too old to say when a process started/.test(told.body.error) && await lives(B), '…its Terminate is refused by name and names the door that mends it, that agent\'s update; the process lives', told);
  const HMc = mutantCopies('page-named-ends-list', REPO).load('src/hosts.js', anchored(read('src/hosts.js'), "caps?.includes?.('discovery-claims') && caps.includes('discovery-pid-start')", "caps?.includes?.('discovery-claims')", 'any-claims'), 'any-claims').HostManager;
  const hmc = new HMc({ dataDir: fs.mkdirSync(path.join(ROOT, 'hmc'), { recursive: true }) }); hmc._state.hosts = hm._state.hosts;
  const byAny = await listBy(hmc, ['discovery-claims'], [card]);
  ok(byAny.pid === A.pid && byAny.start === undefined && byAny.asked === 'cards', 'CONTROL (a copy that takes an older agent\'s finished cards): the row carries no start, every Terminate there would be refused ⇒ RED', byAny);
  const DFm = DF.interpretDiscoveryLines(`LOCK ${JSON.stringify({ pid: B.pid, sessionId: 'conv-b', cwd: '/w/listed' })}\nLT ${B.pid} l1; true\n`, { hostId: 'h1', hostName: 'far-one', claimJsonls: SS.claimJsonls });
  ok(of(DFm, 'conv-b').pidStart === undefined, 'a start line of another form is no start', DFm);
  // from the list to the press: what a row carries ends that very process
  const viaRow = await press({ pid: of(local, 'conv-a').pid, start: of(local, 'conv-a').pidStart });
  ok(viaRow.body.success === true && await ended(A) && !over(B), 'a row\'s own number and start, pressed, end that conversation\'s process', viaRow);
});

await section('§ 5 a new conversation in the folder of one that has ended', async () => {
  // one transcript, of a conversation that ended and took its lock with it, and one living claude that has written nothing yet
  const N = await claude('a new conversation'), DIR = path.join(HOME, '.claude', 'projects', '-w-next');
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'conv-was.jsonl'), JSON.stringify({ type: 'user', sessionId: 'conv-was', cwd: '/w/next', message: { role: 'user', content: 'a question' } }) + '\n');
  fs.writeFileSync(path.join(HOME, '.claude', 'sessions', `${N.pid}.json`), JSON.stringify({ pid: N.pid, sessionId: 'conv-next', cwd: '/w/next', startedAt: Date.now(), procStart: N.start.slice(1) }));
  const SS = require('../src/session-store.js'), DF = require('../src/discovery-facts.js'); SS.setTmuxPanes([]);
  hm._ssh = async (h, script) => runHere(['sh'], script);
  const snap = spawnSync(process.execPath, [path.join(REPO, 'src/agentd/agentd.js'), '--discovery-snapshot-child'], { encoding: 'utf8', timeout: 60000, env: { PATH: process.env.PATH, HOME } });
  let facts = null; try { facts = JSON.parse(snap.stdout); } catch { }
  const lists = [
    ['this machine\'s list', 'stopped', await SS.discoverClaudeSessions({ activeSessions: new Map(), webuiPids: new Set() })],
    ['the ssh list', 'remote-stopped', await hm.discoverSessions('h2', { ttlMs: 0 })],
    ['a device\'s own snapshot', 'remote-stopped', facts ? DF.interpretDiscoveryLines(DF.synthesizeDiscoveryLines(facts), { hostId: 'h1', hostName: 'far-one', claimJsonls: SS.claimJsonls }) : []],
  ];
  const of = (rows, sid) => rows.find((s) => s.sessionId === sid) || {};
  for (const [what, stopped, rows] of lists) {
    const was = of(rows, 'conv-was'), next = of(rows, 'conv-next');
    ok(was.status === stopped && (was.pid ?? null) === null && next.pid === N.pid && next.pidStart === N.start, `${what}: the new conversation under its own name, the ended one stopped, with no number`, { was, next });
  }
  const was = of(lists[0][2], 'conv-was'), told = await press({ pid: was.pid, start: was.pidStart });
  ok(await lives(N) && told.code === 400 && !told.body.success, 'what the ended one\'s row carries, pressed as its Terminate: nobody is ended, the new conversation lives', { told, was });
});

for (const [c, what] of held) if (!over(c)) endOwn(c, what);
const left = []; for (const [c, what] of held) if (!(await ended(c, 5000))) left.push(`${what} (${c.pid})`);
ok(left.length === 0, 'every stand-in of this suite has ended', left);
report();
