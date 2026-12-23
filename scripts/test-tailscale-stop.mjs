#!/usr/bin/env node
// B-55ac (主开发 r16035 / r16088, lane bl-tests-a): STOP ON THE TAILSCALE CARD ENDS THIS FOLDER'S OWN tailscaled, AND SAYS SO ONLY WHEN IT ENDED.
// The plugin's file held a number alone, and any living process under it whose words held «tailscaled» was taken for the program: Stop
// ended a stranger that had been given the number. Where the program was started through sudo the hub may not signal it, the question
// «does it live» was refused the same way and read as «not running»: the card said off, Stop did nothing, forgot the file and
// answered «stopped» while the tunnel stood, and the next start put a second one beside it.
//   ① another process under the old number, its words holding the name: untouched, and it is not «running»
//   ② started through sudo: reads as running; Stop asks the highest rights once, with a number and its start, and both are over
//   ③ sudo refuses: not «stopped», nothing forgotten; a program NOT started through sudo: sudo is never asked at all
//   ④ a program an older build started (a number alone): ended by its own socket, taken into the record once
//   ⑤ its file lost: found by the listing, no second one started beside it
//   ⑥ one that does not end: one soft signal, said, nothing forgotten; the next press ends it
//   ⑦ the number handed on between the hub's proof and the act with the highest rights: nothing is signalled
//   ⑧ a machine that hides root's processes: not found is no «ended» — this folder's own socket is asked; a copy that does not ask says stopped
// THE REAL sudo, tailscale, tailscaled AND pgrep ARE NEVER RUN: stand-ins stand first on the suite's own PATH, and ⓪ shows it.
// Run: node scripts/test-tailscale-stop.mjs   (in-process: a scratch HOME, stand-in programs, no network)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';   // §113's order: the first import after node's own
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { endId, idOf, PI } from './lib/ends-by-identity.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(20); } return !!fn(); };

// ── the scratch box: a HOME (the plugin's folder is under it) and the stand-ins, first on PATH ──
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-tsstop-'));
process.env.HOME = path.join(tmp, 'home');
delete process.env.VIBESPACE_INSTANCE_NAME;
const LOG = path.join(tmp, 'log'), FAKEBIN = path.join(tmp, 'fakebin'), TSDIR = path.join(process.env.HOME, '.vibespace', 'plugins', 'tailscale');
for (const d of [LOG, FAKEBIN, path.join(TSDIR, 'bin')]) fs.mkdirSync(d, { recursive: true });
const PIDFILE = path.join(TSDIR, 'tailscaled.pid'), SOCK = path.join(TSDIR, 'tailscaled.sock'), BIRTHS = path.join(LOG, 'births.log');
const exe = (f, body) => { fs.writeFileSync(f, body); fs.chmodSync(f, 0o755); };
// each stand-in writes its own birth, number AND start, before anything else: the suite ends them by it and by nothing else
const HEAD = `#!${process.execPath}\nconst fs = require('fs'), L = ${JSON.stringify(LOG)}, PI = require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))});\nconst born = (what) => fs.appendFileSync(L + '/births.log', JSON.stringify({ what, ...PI.identityOf(process.pid) }) + '\\n'), on = (f) => fs.existsSync(L + '/' + f);\n`;
exe(path.join(TSDIR, 'bin', 'tailscaled'), `${HEAD}process.on('SIGTERM', () => { fs.appendFileSync(L + '/terms.log', process.pid + '\\n'); if (!on('deaf')) process.exit(0); });
fs.appendFileSync(L + '/daemon.log', process.argv.slice(2).join(' ') + '\\n'); born('tailscaled'); setInterval(() => {}, 1e6);
if (on('serves')) { const at = process.argv.find((a) => a.startsWith('--socket=')).slice(9); fs.rmSync(at, { force: true }); require('net').createServer((c) => c.end()).listen(at); }\n`);
exe(path.join(TSDIR, 'bin', 'tailscale'), `#!/bin/sh\ncase "$*" in *status*) echo '{"BackendState":"Running","Self":{"DNSName":"pod-a.tail1a2b.ts.net.","TailscaleIPs":["100.64.0.2"]}}';; esac\nexit 0\n`);
exe(path.join(FAKEBIN, 'pgrep'), `#!/bin/sh\n[ -f "${LOG}/pgrep.out" ] && cat "${LOG}/pgrep.out" && exit 0\nexit 1\n`);
// sudo: it stays the parent of what it starts and hands a TERM on (as the real one does); -n or it says no; a flag file makes it refuse;
// `handed-on` = the number was given to another process between the hub's proof and this call: the start it is handed names nobody now
exe(path.join(FAKEBIN, 'sudo'), `${HEAD}const a = process.argv.slice(2);
fs.appendFileSync(L + '/sudo.log', JSON.stringify(a) + '\\n');
if (a[0] !== '-n') { console.error('the stand-in sudo: it would ask a person'); process.exit(9); }
if (a[1] === 'true') process.exit(0);
if (on('sudo-refuses')) { console.error('sudo: a password is required'); process.exit(1); }
const act = !/tailscale/.test(a[1]);
if (act && on('handed-on')) a[a.length - 1] = 'l1';
if (/tailscaled$/.test(a[1])) born('sudo');
const c = require('child_process').spawn(a[1], a.slice(2), { stdio: 'inherit' });
process.on('SIGTERM', () => c.kill('SIGTERM')); c.on('exit', (code) => process.exit(code === null ? 1 : code));\n`);
process.env.PATH = FAKEBIN + ':' + process.env.PATH;

const linesOf = (f) => { try { return fs.readFileSync(path.join(LOG, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const births = () => linesOf('births.log').map((l) => JSON.parse(l));
const runs = (id) => PI.judge(id).verdict === 'same';
const acts = () => linesOf('sudo.log').map((l) => JSON.parse(l)).filter((a) => a[1] !== 'true' && !/tailscale/.test(a[1]));   // what was run with the highest rights to end something
const flag = (f, on) => (on ? fs.writeFileSync(path.join(LOG, f), '') : fs.rmSync(path.join(LOG, f), { force: true }));
const pidNow = () => { try { return Number(fs.readFileSync(PIDFILE, 'utf8')); } catch { return 0; } };

// a process the system does not let this hub signal (root's): the refusal the kernel gives, for the numbers a leg names
const NOT_OURS = new Set(), asked = [], plainKill = process.kill;
process.kill = (pid, sig) => {
  if (!NOT_OURS.has(Math.abs(pid))) return plainKill.call(process, pid, sig);
  if (sig !== 0) asked.push([pid, sig]);
  throw Object.assign(new Error('kill EPERM'), { code: 'EPERM', errno: -1, syscall: 'kill' });
};
// a machine that hides other users' processes (`hidepid`): the entries of the numbers a leg names are not there for this process
const HIDDEN = new Set(), readWas = fs.readFileSync;
fs.readFileSync = (f, ...r) => {
  const m = /^\/proc\/(\d+)\//.exec(String(f));
  if (m && HIDDEN.has(Number(m[1]))) throw Object.assign(new Error(`ENOENT: no such file or directory, open '${f}'`), { code: 'ENOENT' });
  return readWas(f, ...r);
};
const seen = () => { NOT_OURS.clear(); HIDDEN.clear(); };   // every process is itself again: the suite's own reads and ends
const uidWas = process.getuid, accessWas = fs.accessSync;
/** a machine whose person may use sudo without a word and that has the kernel's tunnel device: the plugin's start goes through sudo */
const sudoBox = (on) => { process.getuid = on ? () => 1000 : uidWas; fs.accessSync = on ? (f, ...r) => (f === '/dev/net/tun' ? undefined : accessWas(f, ...r)) : accessWas; };

const strangers = [];
/** every stand-in still running is ended by its birth, read again; what stays is named */
async function endAll() {
  seen();
  const all = [...births().filter((b) => b.starttime != null), ...strangers];
  for (const id of all) endId(id, 'SIGKILL');
  await until(() => !all.some(runs), 3000);
  return all.filter(runs).map((id) => `${id.what || 'a stranger'} ${id.pid}`);
}
process.on('exit', () => { seen(); for (const id of [...births().filter((b) => b.starttime != null), ...strangers]) endId(id, 'SIGKILL'); fs.rmSync(tmp, { recursive: true, force: true }); });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));

const { PluginManager } = require(path.join(REPO, 'src/plugins.js'));
const PS = require(path.join(REPO, 'src/plugin-settings.js'));
const REL = 'src/plugins/tailscale.js', REAL = require(path.join(REPO, REL));
const modeKey = PS.rowPath('tailscale', PS.PLUGIN_SETTINGS.tailscale.rows.find((r) => r.key === 'mode'));
const manager = (def, { mode = 'userspace', dataDir = fs.mkdtempSync(path.join(tmp, 'data-')), rec = null } = {}) => {
  if (rec) fs.writeFileSync(path.join(dataDir, 'plugins.json'), JSON.stringify({ plugins: { tailscale: rec } }));
  const S = { [modeKey]: mode };
  return new PluginManager({ dataDir, plugins: [def], tunnelEndMs: 350, resolvConf: path.join(tmp, 'none.conf'), resolvBackup: path.join(tmp, 'none.backup'), settings: { read: () => S, patch: (p) => Object.assign(S, p) } });
};
const recOf = (pm) => JSON.parse(JSON.stringify(pm._rec('tailscale') || {}));
/** what a call answered, or how it refused */
const said = async (fn) => { try { return { out: await fn() }; } catch (e) { return { code: e.code || '(no code)', words: String(e.message) }; } };
const journal = [], logWas = console.log, warnWas = console.warn;
const quiet = async (fn) => { console.log = console.warn = (...a) => { journal.push(a.join(' ')); }; try { return await fn(); } finally { console.log = logWas; console.warn = warnWas; } };
/** one leg on an empty box: its own facts, then everything it started is over (what stays reddens, by name) */
async function leg(name, fn) {
  for (const f of ['serves', 'deaf', 'sudo-refuses', 'handed-on', 'pgrep.out', 'terms.log', 'sudo.log', 'daemon.log', 'births.log']) flag(f, false);
  fs.rmSync(PIDFILE, { force: true }); fs.rmSync(SOCK, { force: true }); asked.length = 0; strangers.length = 0; journal.length = 0;
  let r; try { r = await quiet(fn); } catch (e) { r = { threw: String((e && e.stack) || e).slice(0, 600) }; }
  sudoBox(false); const left = await endAll();
  if (left.length) ok(`${name}: what the leg started is over`, false, left);
  return r;
}
/** start by the plugin; → the births it made, once the program itself is up */
async function started(pm) {
  const n = births().length; const out = await pm.start('tailscale');
  await until(() => births().slice(n).some((b) => b.what === 'tailscaled'));
  const mine = births().slice(n);
  return { out, daemon: mine.find((b) => b.what === 'tailscaled') || {}, sudo: mine.find((b) => b.what === 'sudo') || null };
}
const running = async (pm) => { const st = await pm.refreshStatus('tailscale').catch((e) => ({ threw: e.message })); return st.running === true; };

// ── the legs, each over the plugin it is handed (a control hands a copy) ──
const strangerLeg = (def) => leg('①', async () => {
  const pm = manager(def), s = await started(pm);
  endId(s.daemon, 'SIGKILL'); await until(() => !runs(s.daemon));   // the program ended by itself; its file and its record stay
  const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e6)', path.join(TSDIR, 'tailscaled.log')], { stdio: 'ignore' });   // a pager on its log, say
  const id = idOf(c.pid); strangers.push(id);
  fs.writeFileSync(PIDFILE, String(c.pid)); { const r = pm._rec('tailscale'); if (r.run) r.run.pid = c.pid; }   // its number was handed on
  const reads = pm.tunnelReach().up, card = await running(pm), stop = await said(() => pm.stop('tailscale'));
  await sleep(120);
  return { untouched: runs(id), reads, card, stop, acts: acts().length };
});
const sudoLeg = (def, { refuses = false, handedOn = false } = {}) => leg('②', async () => {
  sudoBox(true); const pm = manager(def, { mode: 'kernel' }), s = await started(pm);
  if (s.sudo) NOT_OURS.add(s.sudo.pid); NOT_OURS.add(s.daemon.pid);
  const card = await running(pm); flag('sudo-refuses', refuses); flag('handed-on', handedOn);
  const stop = await said(() => pm.stop('tailscale'));
  if (!refuses && !handedOn) await until(() => !runs(s.daemon), 600);
  const r = { mode: s.out && s.out.mode, wrapper: !!s.sudo, card, stop, over: !runs(s.daemon) && !(s.sudo && runs(s.sudo)), acts: acts(), plain: asked.slice(), terms: linesOf('terms.log').length, number: s.sudo && s.sudo.pid, start: s.sudo && 'l' + s.sudo.starttime,
    file: pidNow(), wanted: recOf(pm).desiredUp, cardAfter: await running(pm) };
  if (refuses) { flag('sudo-refuses', false); r.again = await said(() => pm.stop('tailscale')); r.overThen = !runs(s.daemon); }
  return r;
});
const notSudoLeg = (def) => leg('③', async () => {
  const pm = manager(def), s = await started(pm);
  NOT_OURS.add(s.daemon.pid);   // the system refuses, though this plugin started it plainly
  const stop = await said(() => pm.stop('tailscale'));
  return { stop, acts: acts().length, lives: runs(s.daemon), file: pidNow() === s.daemon.pid, wanted: recOf(pm).desiredUp };
});

const hiddenLeg = (def) => leg('⑧', async () => {
  flag('serves', true); sudoBox(true); const pm = manager(def, { mode: 'kernel' }), s = await started(pm);
  const serves = await until(() => fs.existsSync(SOCK)), ids = [s.sudo, s.daemon].filter((x) => x && x.pid);
  for (const id of ids) { NOT_OURS.add(id.pid); HIDDEN.add(id.pid); }
  const card = await running(pm), stop = await said(() => pm.stop('tailscale')), after = await running(pm), file = pidNow(), wanted = recOf(pm).desiredUp;
  const row = (pm._verbs.get('tailscale').status() || {}).notEnded || null, signals = asked.length + acts().length;
  seen(); const lived = runs(s.daemon);
  for (const id of ids) endId(id, 'SIGKILL');   // the person ended it on the machine; its socket's file stays
  const over = await until(() => !ids.some(runs)), stale = fs.existsSync(SOCK), then = await said(() => pm.stop('tailscale'));
  return { serves, two: ids.length, card, stop, after, kept: !!s.sudo && file === s.sudo.pid && wanted === true, row, signals, lived, over, stale, then, thenOff: !(await running(pm)) };
});

console.log('⓪ the stand-ins stand first');
{
  const at = (n) => execFileSync('/bin/sh', ['-c', `command -v ${n}`], { encoding: 'utf8' }).trim();
  ok('sudo and pgrep on this suite\'s PATH are its own stand-ins; tailscale and tailscaled are the scratch HOME\'s', at('sudo') === path.join(FAKEBIN, 'sudo') && at('pgrep') === path.join(FAKEBIN, 'pgrep') && gateOf(fs.existsSync(path.join(TSDIR, 'bin', 'tailscaled'))));
}

console.log('① another process under the old number');
{
  const r = await strangerLeg(REAL);
  ok('the program ended and its number now names another process whose words hold the name: Stop leaves that process alone', r.untouched === true, r);
  ok('… and it is never «running»: not to a browser\'s question, not on the card', r.reads === false && r.card === false, r);
  ok('… Stop answers stopped (nothing of this folder runs), sudo not asked', !!r.stop && !!r.stop.out && r.stop.out.stopped === true && r.acts === 0, r);
}

console.log('② started through sudo: the hub may not signal it');
{
  const r = await sudoLeg(REAL);
  ok('the start went through sudo, in kernel mode (the leg\'s own footing)', r.mode === 'kernel' && r.wrapper === true, r);
  ok('it reads as RUNNING (a refused signal is no «gone»)', r.card === true, r);
  ok('Stop ended it: sudo and the program under it are over, answered stopped, the file forgotten', r.over === true && !!r.stop.out && r.stop.out.stopped === true && r.file === 0 && r.wanted === false && r.cardAfter === false, r);
  ok('… the plain soft signal first, refused; then ONE act with the highest rights, asking nobody (-n)', r.plain.length === 1 && r.plain[0][0] === r.number && r.plain[0][1] === 'SIGTERM' && r.acts.length === 1 && r.acts[0][0] === '-n', r);
  const a = (r.acts && r.acts[0]) || [];
  ok('… whose only two changing words are a number and its start', a.length >= 4 && a[a.length - 2] === String(r.number) && a[a.length - 1] === r.start && !a.slice(1).some((w) => w.includes(tmp)), a.slice(-2));
}

console.log('③ the highest rights refused, or never this start\'s');
{
  const r = await sudoLeg(REAL, { refuses: true });
  ok('sudo refuses: Stop does not say stopped, it refuses by name', !r.stop.out && r.stop.code === 'tunnel_not_allowed', r.stop);
  ok('… nothing is forgotten: the file, the wish to have it on, the card still running', r.file === r.number && r.wanted === true && r.cardAfter === true && r.over === false, r);
  ok('… and the next press, allowed, ends it', !!r.again && !!r.again.out && r.overThen === true, r.again);
  const n = await notSudoLeg(REAL);
  ok('a program this plugin did NOT start through sudo: sudo is never asked, whatever the system refused', n.acts === 0 && n.lives === true, n);
  ok('… said by name, nothing forgotten', !n.stop.out && n.stop.code === 'tunnel_not_allowed' && n.file === true && n.wanted === true, n);
}

console.log('④ a program an older build started: a number alone');
{
  const r = await leg('④', async () => {
    const s = await started(manager(REAL));
    const pm = manager(REAL, { rec: { enabled: true, desiredUp: true, mode: 'userspace' } });   // the same folder, a record that holds no run
    pm.bootReplay(); await until(() => !!recOf(pm).run, 1500);
    const took = recOf(pm).run || null; pm.bootReplay(); await running(pm);
    const told = journal.filter((l) => l.includes(String(s.daemon.pid)));
    const stop = await said(() => pm.stop('tailscale'));
    return { took, start: 'l' + s.daemon.starttime, told, stop, over: !runs(s.daemon), starts: linesOf('daemon.log').length };
  });
  ok('it is taken into the record at the hub\'s start, number and start, by its own socket; not started again', !!r.took && r.took.start === r.start && r.starts === 1, r);
  ok('… said ONCE in the journal, by its number and no path', r.told.length === 1 && !r.told[0].includes(tmp), r.told);
  ok('… and Stop ends it', !!r.stop.out && r.over === true, r.stop);
}

console.log('⑤ its file was lost while it ran');
{
  const r = await leg('⑤', async () => {
    const s = await started(manager(REAL)); fs.rmSync(PIDFILE); fs.writeFileSync(path.join(LOG, 'pgrep.out'), s.daemon.pid + '\n');
    const pm = manager(REAL), again = await said(() => pm.start('tailscale'));
    await sleep(150); const starts = linesOf('daemon.log').length, file = pidNow();
    const stop = await said(() => pm.stop('tailscale'));
    return { again, starts, found: file === s.daemon.pid, stop, over: !runs(s.daemon) };
  });
  ok('Start finds it by the listing and starts NO second one beside it', r.starts === 1 && r.found === true && !!r.again.out && r.again.out.running === true, r);
  ok('… and Stop ends it', !!r.stop.out && r.over === true, r);
}

console.log('⑥ one that does not end');
{
  const r = await leg('⑥', async () => {
    const pm = manager(REAL), s = await started(pm); flag('deaf', true);
    const [a, b] = await Promise.all([said(() => pm.stop('tailscale')), said(() => pm.stop('tailscale'))]);
    const first = { a, b, terms: linesOf('terms.log').length, lives: runs(s.daemon), file: pidNow() === s.daemon.pid, wanted: recOf(pm).desiredUp, card: await running(pm) };
    flag('deaf', false); const stop = await said(() => pm.stop('tailscale'));
    return { ...first, stop, over: !runs(s.daemon) };
  });
  ok('not «stopped»: refused by name after its bound, the card still running, nothing forgotten', !r.a.out && r.a.code === 'tunnel_still_running' && r.lives === true && r.file === true && r.wanted === true && r.card === true, r);
  ok('… ONE soft signal, two presses at once, never a harder one', r.terms === 1 && !r.b.out && r.b.code === 'tunnel_still_running', r);
  ok('… and the next press ends it', !!r.stop.out && r.over === true, r.stop);
}

console.log('⑦ the number handed on between the hub\'s proof and the act with the highest rights');
{
  const r = await sudoLeg(REAL, { handedOn: true });
  ok('the act reads the start again on the line of its signal: another start, nothing signalled', r.acts.length === 1 && r.terms === 0 && r.over === false, r);
}

console.log('⑧ a machine that hides root\'s processes');
{
  const r = await hiddenLeg(REAL);
  ok('the program serves this folder\'s socket, started through sudo, and no process of it can be read (the leg\'s own footing)', r.serves === true && r.two === 2 && r.lived === true, r);
  ok('the card reads as RUNNING by the socket', r.card === true && r.after === true, r);
  ok('Stop does not say stopped: refused by name, nothing signalled, nothing forgotten, the refusal on the row', !r.stop.out && r.stop.code === 'tunnel_hidden' && r.signals === 0 && r.kept === true && !!r.row && r.row.code === 'tunnel_hidden', r);
  ok('… and once it ended on the machine its left socket file answers nobody: Stop says stopped, the card off', r.over === true && r.stale === true && !!r.then.out && r.then.out.stopped === true && r.thenOff === true, r);
  const src = readWas(path.join(REPO, REL), 'utf8'), ASK = 'await stillAnswers()';
  ok('the anchor of the red control stands twice (Stop, the card\'s reading)', src.split(ASK).length === 3, src.split(ASK).length - 1);
  const c = await hiddenLeg(mutantCopies('tailscale-stop', REPO).load(REL, src.replaceAll(ASK, 'false'), 'unasked'));
  ok('RED CONTROL: a copy that does not ask the socket shows it off and says stopped while it runs', c.card === false && !!c.stop.out && c.stop.out.stopped === true && c.lived === true, c);
}

console.log('⑨ the page\'s words');
{
  const ui = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8');
  const dict = (lang) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${lang}.js`), 'utf8');
  const keys = ['tunnel_not_allowed', 'tunnel_still_running', 'tunnel_hidden'].map((c) => { const m = new RegExp(`c === '${c}' \\? t\\('((?:[^'\\\\]|\\\\.)*)'`).exec(ui); return m ? m[1].replace(/\\'/g, "'") : null; });
  ok('the three refusals are worded by their code on the page', verdictOf(keys.every(Boolean)), keys);
  ok('… in Chinese and in Japanese', verdictOf(['zh', 'ja'].every((l) => { const d = dict(l); return keys.every((k) => !!k && d.includes(JSON.stringify(k) + ':')); })));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
