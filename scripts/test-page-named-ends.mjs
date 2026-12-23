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
//   § 4  every list hands the page that start: this machine's locks, the ssh listing's script, a device's snapshot
//   § 5  the page hands it back, and says each answer in the reader's language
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
});

await section('§ 2 a paired machine', async () => {
far = await door('a paired machine', { host: 'h1' });
ok(!!far.none.body && !!far.none.body.i18n && far.none.body.i18n.params?.machine === 'far-one' && /on far-one: its start was never recorded/.test(far.none.body.error), 'a paired machine: a row with no start is told in the sentence its other stops say, with the machine\'s name', far.none);
});

await section('§ 2 the script itself', async () => {
  const shells = [['sh'], ['bash'], ['zsh'], ['dash']].filter(([s]) => spawnSync('sh', ['-c', `command -v ${s}`]).status === 0 || console.log(`  · SKIP ${s}: not here`));
  const bb = ['/usr/bin/busybox', '/bin/busybox'].find((p) => fs.existsSync(p));
  if (bb) shells.push([bb, 'sh']); else console.log('  · SKIP busybox\'s shell: not here');
  const B = far.B, stranger = here.B.start, said = [], took = [];
  for (const sh of shells) said.push([sh.join(' '), runHere(sh, killPidShell(B.pid, stranger)).trim()]);
  ok(shells.length >= 2 && said.every(([, o]) => o === 'VS_MOVED') && await lives(B), `the script in every shell here (${shells.length}): another process's start ⇒ VS_MOVED, B lives`, said);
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
  const PEm = M.load('src/server/page-end.js', anchored(anchored(read('src/server/page-end.js'), "  if (verdict !== 'same') return not(verdict);\n", '', 'no-judge'), "PI.signalIdentity(id, signal, { what })", "PI.signalIdentity(PI.identityOf(asked.pid), signal, { what })", 'by-number'), 'by-number');
  const W2 = await claude('the control\'s second wrong one'), m2 = PEm.endShown(PEm.askedEnd(W2.pid, stranger));
  ok(m2.ok === true && await ended(W2), 'CONTROL (a copy of this machine\'s end that signals whatever holds the number now): the wrong claude is ended ⇒ RED', m2);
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
  const healthy = await claude('a healthy one'), no = kill(healthy.pid, healthy.start);
  ok(await lives(healthy) && /refusing/.test(String(no.threw)), 'a process whose folder stands is refused, by its own right pair too', no);
  const right = kill(A.pid, A.start);
  ok(await ended(A) && right.ok === true && right.gone === false && !over(B) && lines.some((l) => l.includes(`pid ${A.pid}`)), 'the right pair ends A, and A alone, and the journal names it', { right, lines });
  const again = kill(A.pid, A.start);
  ok(again.ok === true && again.gone === true, 'pressed again: it had already ended, said as that', again);
  const route = read('src/server/page-end.js');   // orphanRoute, which server.js mounts (scripts/test-process-table-pins.mjs drives it)
  ok(route.includes('res.json(portForwards.killOrphan(b.pid, b.start));') && !/killOrphan\([^)]*\bpid\)/.test(route), 'the route hands the number and the start');
});

await section('§ 4 the lists hand the page the start', async () => {
  const A = await claude('listed A'), B = await claude('listed B');
  const lockDir = path.join(HOME, '.claude', 'sessions'), lock = (c, sid, more) => fs.writeFileSync(path.join(lockDir, `${c.pid}.json`), JSON.stringify({ pid: c.pid, sessionId: sid, cwd: '/w/listed', startedAt: Date.now(), ...more }));
  lock(A, 'conv-a', { procStart: A.start.slice(1) });   // Linux: the CLI states its start itself
  lock(B, 'conv-b', {});                                // a lock that states none (a Mac's)
  const C = await claude('listed C'); lock(C, 'conv-c', { startedAt: Date.now() - 3600e3 });   // …and one an hour older than the process that holds its number now
  const SS = require('../src/session-store.js'); SS.setTmuxPanes([]);
  const local = await SS.discoverClaudeSessions({ activeSessions: new Map(), webuiPids: new Set() }), of = (rows, sid) => rows.find((s) => s.sessionId === sid) || {};
  ok(of(local, 'conv-a').pid === A.pid && of(local, 'conv-a').pidStart === A.start && of(local, 'conv-b').pid === B.pid && of(local, 'conv-b').pidStart === B.start, 'this machine\'s list: both rows carry number and start (the lock\'s own, else read there)', local);
  hm._ssh = async (h, script) => runHere(['sh'], script);   // the ssh road: the real script, over this suite's home
  const ssh = await hm.discoverSessions('h2', { ttlMs: 0 });
  ok(of(ssh, 'conv-a').pidStart === A.start && of(ssh, 'conv-b').pidStart === B.start, 'the ssh list: the same two rows, the same starts', ssh);
  hm._ssh = async (h, script) => runHere(['sh'], script.split('/proc/').join(`${ROOT}/no-proc/`));   // …and a machine with no process folder
  const mac = await hm.discoverSessions('h2', { ttlMs: 0 });
  ok(/^u[A-Z]/.test(String(of(mac, 'conv-b').pidStart)) && PI.shownStart(of(mac, 'conv-b').pidStart) !== null, 'the ssh list of a machine with no process folder: ps\'s start, in the one form', of(mac, 'conv-b'));
  ok(of(mac, 'conv-c').pid === C.pid && of(mac, 'conv-c').pidStart === undefined, '…and a lock older than the process that holds its number now: that start is another\'s, the row carries none', of(mac, 'conv-c'));
  const snap = spawnSync(process.execPath, [path.join(REPO, 'src/agentd/agentd.js'), '--discovery-snapshot-child'], { encoding: 'utf8', timeout: 60000, env: { PATH: process.env.PATH, HOME } });
  let facts = null; try { facts = JSON.parse(snap.stdout); } catch { }
  const DF = require('../src/discovery-facts.js'), dev = facts ? DF.interpretDiscoveryLines(DF.synthesizeDiscoveryLines(facts), { hostId: 'h1', hostName: 'far-one', claimJsonls: SS.claimJsonls }) : [];
  ok(of(dev, 'conv-a').pidStart === A.start && of(dev, 'conv-b').pidStart === B.start, 'a device\'s own snapshot: the same two rows, the same starts', { dev, err: String(snap.stderr).slice(0, 300) });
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
  const HMc = mutantCopies('page-named-ends-list', REPO).load('src/hosts.js', anchored(read('src/hosts.js'), " && caps.includes('discovery-pid-start')", '', 'any-claims'), 'any-claims').HostManager;
  const hmc = new HMc({ dataDir: fs.mkdirSync(path.join(ROOT, 'hmc'), { recursive: true }) }); hmc._state.hosts = hm._state.hosts;
  const byAny = await listBy(hmc, ['discovery-claims'], [card]);
  ok(byAny.pid === A.pid && byAny.start === undefined && byAny.asked === 'cards', 'CONTROL (a copy that takes an older agent\'s finished cards): the row carries no start, every Terminate there would be refused ⇒ RED', byAny);
  const DFm = DF.interpretDiscoveryLines(`LOCK ${JSON.stringify({ pid: B.pid, sessionId: 'conv-b', cwd: '/w/listed' })}\nLT ${B.pid} l1; true\n`, { hostId: 'h1', hostName: 'far-one', claimJsonls: SS.claimJsonls });
  ok(of(DFm, 'conv-b').pidStart === undefined, 'a start line of another form is no start', DFm);
  // from the list to the press: what a row carries ends that very process
  const viaRow = await press({ pid: of(local, 'conv-a').pid, start: of(local, 'conv-a').pidStart });
  ok(viaRow.body.success === true && await ended(A) && !over(B), 'a row\'s own number and start, pressed, end that conversation\'s process', viaRow);
});

await section('§ 5 the page', async () => {
  const src = read('src/lib/session-lifecycle.js'), from = src.indexOf('  async killPid('), to = src.indexOf('\n  },\n', from);
  ok(from > 0 && to > from, 'the page\'s one Terminate call is found');
  const run = async (answer, args) => {
    const log = { sent: null, toasts: [], reads: [] };
    const page = new Function('fetch', 'showToast', 't', 'i18nParams', `return ({\n${src.slice(from, to)}\n  } });`)(
      async (url, o) => { log.sent = { url, body: JSON.parse(o.body) }; return { ok: !answer.error, json: async () => answer }; },
      (m, o) => log.toasts.push([m, (o && o.type) || '']), (k, p) => `«${k.replace(/\{(\w+)\}/g, (_, x) => p[x])}»`, (i) => i.params || {});
    page.sidebar = { _loadRemoteHost: (h, o) => log.reads.push([h, o]), refresh: () => log.reads.push(['here']) };
    await page.killPid(...args); return log;
  };
  const sent = await run({ success: true, gone: false }, [41, 'h1', 'l77']), bare = await run({ success: true, gone: true }, [41, undefined, undefined]);
  ok(sent.sent.url === '/api/kill-pid' && sent.sent.body.pid === 41 && sent.sent.body.start === 'l77' && sent.sent.body.host === 'h1' && sent.toasts[0][0] === '«Terminated»', 'the press carries number, start and machine', sent);
  ok('start' in bare.sent.body && bare.sent.body.start === null && bare.toasts[0][0] === '«It had already ended»', 'a row with no start says so (null: never an older page\'s shape); one already gone is said as that', bare);
  const PE = require('../src/server/page-end.js'), moved = PE.endRefusalBody(PE.endRefusal('end_moved')), unread = PE.endRefusalBody(PE.endRefusal('end_unread', { pid: 41, machine: 'far-one' }));
  const m1 = await run(moved, [41, undefined, 'l77']), m2 = await run(moved, [41, 'h1', 'l77']), u1 = await run(unread, [41, 'h1', 'l77']);
  ok(m1.toasts[0][0] === `«${PE.WORDS.end_moved}»` && m1.toasts[0][1] === 'error' && JSON.stringify(m1.reads) === '[["here"]]' && JSON.stringify(m2.reads) === '[["h1",{"fresh":true}]]', 'a moved number: said in the reader\'s language, and that machine\'s list is read again', { m1, m2 });
  ok(/^«No stop was sent to «pid 41» on far-one/.test(u1.toasts[0][0]) && u1.reads.length === 0, 'an unread start on a paired machine: its sentence with its values', u1);
  // every press of the page: whatever sends one of the two routes a number sends its start beside it
  const sites = [];
  for (const f of fs.readdirSync(path.join(REPO, 'src/lib')).filter((n) => n.endsWith('.js'))) read(`src/lib/${f}`).split('\n').forEach((l, i) => { if (/\/api\/(?:kill-pid|ports\/kill-orphan)'/.test(l)) sites.push({ at: `${f}:${i + 1}`, start: /\bpid(?:: p\.pid)?, start: (?:start|p\.pidStart) \|\| null\b/.test(l) }); });
  ok(sites.length === 3 && sites.every((s) => s.start), 'the page\'s three presses of the two routes each send the start', sites);
  const calls = ['src/lib/session-card.js', 'src/lib/sidebar-workbench.js'].flatMap((f) => [...read(f).matchAll(/\.killPid\(([^)]*)\)/g)].map((m) => m[1]));
  ok(calls.length === 3 && calls.every((a) => a === 's.pid, s.host, s.pidStart'), 'each of the three rows that offer it hands its own start', calls);
  ok(read('src/lib/sidebar-workbench.js').includes('pidStart: s.pidStart || undefined,') && read('src/lib/sidebar.js').includes(":${s.pidStart || ''}${liveFactsDigestPart(s)}"), 'a paired machine\'s row keeps the field, and a row whose process changed is drawn again');
  for (const lang of ['zh', 'ja']) { const words = read(`src/lib/i18n-${lang}.js`); ok([...Object.values(PE.WORDS), 'It had already ended'].every((k) => words.includes(`  ${JSON.stringify(k)}: "`)), `each sentence has its ${lang} words`); }
});

for (const [c, what] of held) if (!over(c)) endOwn(c, what);
const left = []; for (const [c, what] of held) if (!(await ended(c, 5000))) left.push(`${what} (${c.pid})`);
ok(left.length === 0, 'every stand-in of this suite has ended', left);
report();
