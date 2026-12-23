// THE TAILSCALE CARD'S SCRATCH BOX (B-55ac, 主开发 r16088 / r16251 / r16446 / r16499, lane bl-tests-a): the REAL plugin manager and the REAL plugin over a scratch
// HOME and stand-ins of tailscaled, tailscale, sudo, pgrep, which and cut, first on the suite's own PATH — the real ones are never run.
// Nine suites share it: test-tailscale-stop (what a Stop ends, and what it says), test-tailscale-orders (two orders at once, what the
// folder's socket answers), test-tailscale-wish (who wished it on, an end that is no failed start), test-tailscale-lacks (a setting this machine
// cannot meet, one that a refusal meets), test-tailscale-sudo (what sudo answers about a start with the full tunnel), test-tailscale-first-seconds (a start that ends at once)
// test-tailscale-late (an end that comes after its wait), test-tailscale-others (another VibeSpace of this home, or one of the system, meanwhile)
// and test-tailscale-behind (a start right behind an end, a DNS word behind an older one).
// A LIMIT, BY NAME: the kept number of a start through sudo is sudo's own, and the stand-in sudo hands the soft signal on to what it
// started and outlives it, as sudo's manual says of the real one. One that did not would have the end judged by the wrong number.
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from '../mutant-copy.mjs';
import { endId, idOf, PI } from './ends-by-identity.mjs';
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a wait on a fact; one that runs out is kept by the lines that asked for it: a leg can stay green over it and take its whole bound (`times`) */
const ranOut = [];
export const until = async (fn, ms = 5000) => {
  const by = new Error().stack.split('\n').slice(2, 4).map((l) => (/([\w-]+)\.mjs:(\d+):\d+\)?$/.exec(l) || []).slice(1).join(':')).filter(Boolean).join(' < ');
  const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(5); }
  if (fn()) return true; ranOut.push(`${by} (${ms} ms)`); return false;
};

/** the box of one suite: `ok(name, condition, detail)` is the suite's own judge (a leg that leaves something running reddens by it) */
export function tailscaleBox({ name, ok }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `vs-${name}-`));
  process.env.HOME = path.join(tmp, 'home');
  delete process.env.VIBESPACE_INSTANCE_NAME;
  const LOG = path.join(tmp, 'log'), FAKEBIN = path.join(tmp, 'fakebin'), TSDIR = path.join(process.env.HOME, '.vibespace', 'plugins', 'tailscale');
  for (const d of [LOG, FAKEBIN, path.join(TSDIR, 'bin')]) fs.mkdirSync(d, { recursive: true });
  const PIDFILE = path.join(TSDIR, 'tailscaled.pid'), SOCK = path.join(TSDIR, 'tailscaled.sock');
  const exe = (f, body) => { fs.writeFileSync(f, body); fs.chmodSync(f, 0o755); };
  // each stand-in writes its own birth, number AND start, before anything else: the suite ends them by it and by nothing else
  const HEAD = `#!${process.execPath}\nconst fs = require('fs'), L = ${JSON.stringify(LOG)}, PI = require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))});\nconst born = (what, more) => fs.appendFileSync(L + '/births.log', JSON.stringify({ what, ...PI.identityOf(process.pid), ...more }) + '\\n'), on = (f) => fs.existsSync(L + '/' + f);\n`;
  // tailscaled: `deaf` = it hears the soft signal and stays; `holds` = it ends when the leg takes that flag away, so no order of a leg rests on
  // a time; `slower` = it takes 700 ms to end, longer than the short bound; `beside` = every other one that still ran at its birth;
  // `ends-full` / `ends-proxy` = one started with the full tunnel, or as the proxy, ends at once by itself and says why in its log (read before its birth is written: a flag set after that is the next one's), `ends-later` = once the leg takes that flag away
  exe(path.join(TSDIR, 'bin', 'tailscaled'), `${HEAD}process.on('SIGTERM', () => { fs.appendFileSync(L + '/terms.log', process.pid + '\\n'); const end = () => (on('holds') ? setTimeout(end, 20) : setTimeout(() => process.exit(0), on('slower') ? 700 : 0)); if (!on('deaf')) end(); });
const ends = on(process.argv.some((a) => a.startsWith('--tun=')) ? 'ends-proxy' : 'ends-full'); let earlier = []; try { earlier = fs.readFileSync(L + '/births.log', 'utf8').split('\\n').filter(Boolean).map((l) => JSON.parse(l)); } catch {}
fs.appendFileSync(L + '/daemon.log', process.argv.slice(2).join(' ') + '\\n'); born('tailscaled', { beside: earlier.filter((b) => b.what === 'tailscaled' && PI.judge(b).verdict === 'same').map((b) => b.pid) }); setInterval(() => {}, 1e6);
const quits = () => { if (on('ends-later')) return setTimeout(quits, 20); console.error('the engine is made\\nthe tunnel \\x1b[31mcould not\\x1b[0m be made: operation not permitted'); process.exit(1); }; if (ends) quits();
if (on('serves')) { const at = process.argv.find((a) => a.startsWith('--socket=')).slice(9); fs.rmSync(at, { force: true }); require('net').createServer((c) => c.end()).listen(at); }\n`);
  exe(path.join(TSDIR, 'bin', 'tailscale'), `#!/bin/sh\ncase "$*" in *status*) echo '{"BackendState":"Running","Self":{"DNSName":"pod-a.tail1a2b.ts.net.","TailscaleIPs":["100.64.0.2"]}}';; esac\n# the DNS word: held until the leg takes the flag away (300 short sleeps at most); set-fails = it is not taken\ncase "$*" in *' set '*) n=0; while [ -f "${LOG}/set-holds" ] && [ $n -lt 300 ]; do sleep 0.05; n=$((n+1)); done; [ -f "${LOG}/set-fails" ] && exit 1;; esac\nexit 0\n`);
  exe(path.join(FAKEBIN, 'pgrep'), `#!/bin/sh\n[ -f "${LOG}/pgrep.out" ] && cat "${LOG}/pgrep.out" && exit 0\nexit 1\n`);
  // the lookup of a program on PATH: written down, slower where a leg asks (what two starts do meanwhile is then no matter of luck), held
  // until the leg takes the flag away (300 short sleeps at most), or `which-none`: it finds nothing, whatever this machine has
  exe(path.join(FAKEBIN, 'which'), `#!/bin/sh\necho "$1" >> "${LOG}/which.log"\n[ -f "${LOG}/slow-which" ] && sleep 0.4\nn=0; while [ -f "${LOG}/which-holds" ] && [ $n -lt 300 ]; do sleep 0.05; n=$((n+1)); done\n[ -f "${LOG}/which-none" ] && exit 1\ncommand -v "$1"\n`);
  // one of the small programs the act with the highest rights calls, planted first on the hub's PATH: it says that it was run
  exe(path.join(FAKEBIN, 'cut'), `#!/bin/sh\n[ -f "${LOG}/planted" ] && echo cut >> "${LOG}/foreign.log"\nPATH=/usr/bin:/bin; export PATH\nexec cut "$@"\n`);
  // sudo: it stays the parent of what it starts and hands a TERM on (as the real one does); -n or it says no; a flag file makes it refuse;
  // `sudo-asks` = it would ask for a password, whatever is asked of it; `sudo-narrow` = its rule allows tailscaled and nothing else, `sudo-fixed` = tailscaled with these very arguments and nothing else; `-l` = it lists what
  // its rule allows and runs nothing; `sudo-refuses` = a start is refused, whatever a question was answered; `handed-on` = the number was given to another process between the hub's proof and this call: the start it is handed names nobody now
  exe(path.join(FAKEBIN, 'sudo'), `${HEAD}const a = process.argv.slice(2);
fs.appendFileSync(L + '/sudo.log', JSON.stringify(a) + '\\n');
if (a[0] !== '-n') { console.error('the stand-in sudo: it would ask a person'); process.exit(9); }
const list = a[1] === '-l', what = a.slice(list ? 2 : 1), ours = /\\/tailscaled$/.test(what[0]);
if (on('sudo-asks') || (on('sudo-narrow') && !ours) || (on('sudo-fixed') && !(ours && what.length === 3 && what[1].startsWith('--statedir=') && what[2].startsWith('--socket=')))) { console.error('sudo: a password is required'); process.exit(1); }
if (list || a[1] === 'true') process.exit(0);
if (on('sudo-refuses')) { console.error('sudo: a password is required'); process.exit(1); }
const act = !/tailscale/.test(a[1]);
if (act && on('handed-on')) a[a.length - 1] = 'l1';
if (/tailscaled$/.test(a[1])) born('sudo');
process.on('SIGTERM', () => c.kill('SIGTERM'));   // before the start: one that comes meanwhile is heard behind it, and handed on
const c = require('child_process').spawn(a[1], a.slice(2), { stdio: 'inherit' });
if (/tailscaled$/.test(a[1])) born('what sudo started', PI.identityOf(c.pid));   // known before it wrote its own birth: a hard end of this one is not handed on
c.on('exit', (code) => process.exit(code === null ? 1 : code));\n`);
  process.env.PATH = FAKEBIN + ':' + process.env.PATH;

  const linesOf = (f) => { try { return fs.readFileSync(path.join(LOG, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
  const births = () => linesOf('births.log').map((l) => JSON.parse(l));
  const runs = (id) => PI.judge(id).verdict === 'same';
  const acts = () => linesOf('sudo.log').map((l) => JSON.parse(l)).filter((a) => a[1] !== 'true' && a[1] !== '-l' && !/tailscale/.test(a[1]));   // what was run with the highest rights to end something
  const flag = (f, on) => (on ? fs.writeFileSync(path.join(LOG, f), '') : fs.rmSync(path.join(LOG, f), { force: true }));
  const pidNow = () => { try { return Number(fs.readFileSync(PIDFILE, 'utf8')); } catch { return 0; } };

  // a process the system does not let this hub signal (root's): the refusal the kernel gives, for the numbers a leg names
  const NOT_OURS = new Set(), asked = [], plainKill = process.kill;
  process.kill = (pid, sig) => {
    if (!NOT_OURS.has(Math.abs(pid))) return plainKill.call(process, pid, sig);
    if (sig !== 0) asked.push([pid, sig]);
    throw Object.assign(new Error('kill EPERM'), { code: 'EPERM', errno: -1, syscall: 'kill' });
  };
  // a machine that hides other users' processes (`hidepid`): the entries of the numbers a leg names are not there for this process;
  // PLANTED = the arguments a leg gives to a number
  // STATS = the state a number's entry shows, as a leg has it: (the line that stands there, null where none does) => the line read, null = no such entry
  const HIDDEN = new Set(), PLANTED = new Map(), STATS = new Map(), readWas = fs.readFileSync;
  fs.readFileSync = (f, ...r) => {
    const m = /^\/proc\/(\d+)\//.exec(String(f));
    if (m && HIDDEN.has(Number(m[1]))) throw Object.assign(new Error(`ENOENT: no such file or directory, open '${f}'`), { code: 'ENOENT' });
    if (m && PLANTED.has(Number(m[1])) && String(f).endsWith('/cmdline')) return PLANTED.get(Number(m[1])).map((a) => a + '\0').join('');
    if (m && STATS.has(Number(m[1])) && String(f).endsWith('/stat')) { let is = null; try { is = String(readWas(f, ...r)); } catch { } const line = STATS.get(Number(m[1]))(is); if (line === null) throw Object.assign(new Error(`ENOENT: no such file or directory, open '${f}'`), { code: 'ENOENT' }); return line; }
    return readWas(f, ...r);
  };
  /** … of a program whose first thread is dead: the same line, its state a dead one's */
  const asDead = (is) => is && `${is.slice(0, is.lastIndexOf(')'))}) Z${is.slice(is.lastIndexOf(')') + 3)}`;
  const startWas = PI.startTokenOf, signalWas = PI.signalIdentity, connectWas = net.connect;
  const seen = () => { NOT_OURS.clear(); HIDDEN.clear(); PLANTED.clear(); STATS.clear(); PI.startTokenOf = startWas; PI.signalIdentity = signalWas; net.connect = connectWas; };   // every process is itself again: the suite's own reads and ends
  const uidWas = process.getuid, accessWas = fs.accessSync, existsWas = fs.existsSync;
  /** a machine that has the kernel's tunnel device, and the hub's user there: 1000 = the plugin's start goes through sudo (which asks
   *  nobody), 0 = it needs none; null = this machine as it is. `onTun` is called when the device is asked for; where it answers false,
   *  the machine has none at that look, and 'closed' = it has one this user may not open */
  const box = (uid, onTun = () => { }) => {
    process.getuid = uid === null ? uidWas : () => uid; let there = true;
    fs.accessSync = uid === null ? accessWas : (f, ...r) => { if (f !== '/dev/net/tun') return accessWas(f, ...r); const is = onTun(); there = is !== false; if (!there || is === 'closed') throw Object.assign(new Error(`${there ? 'EACCES: permission denied' : 'ENOENT: no such file or directory'}, access '/dev/net/tun'`), { code: there ? 'EACCES' : 'ENOENT' }); };
    fs.existsSync = uid === null ? existsWas : (f) => (f === '/dev/net/tun' ? there : existsWas(f));
  };
  /** THE ACT WITH THE HIGHEST RIGHTS GIVES NO ANSWER, as the hub's starter tells it, with no real five seconds: `done` = it did its work and
   *  its bound ran out before it said so, `not-done` = its bound ran out before it did any, `lost` = the starter itself was lost; null = it
   *  answers. `look` = it is the question whether a start may go through sudo that gets none */
  const ST = require(path.join(REPO, 'src/server/child-starter.js')).childStarter(), startRunWas = ST.run, looks = new Set(); let unanswered = null;   // `looks` = the lookups of a program that are out; none of them is a silence either: a held or slow one ends by its flag, and no leg is about that bound
  ST.run = async (cmd, args, o) => {
    if (cmd === 'which') { const p = startRunWas(cmd, args, { ...o, timeoutMs: 20000 }), over = () => { looks.delete(p); }; looks.add(p); p.then(over, over); return p; }
    const look = args[1] === 'true' || args[1] === '-l';
    if (cmd === 'sudo' && look && unanswered !== 'look') return startRunWas(cmd, args, { ...o, timeoutMs: 20000 });   // a stand-in that is only slow is no silence: that one is a leg's to ask for
    if (!unanswered || cmd !== 'sudo' || (unanswered === 'look' ? !look : args[1] !== '/bin/sh')) return startRunWas(cmd, args, o);
    if (unanswered === 'done') await startRunWas(cmd, args, o);
    return unanswered === 'lost' ? { unknown: true, why: 'lost' } : { started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '', stderr: '' };
  };
  const noAnswer = (how) => { unanswered = how; };
  /** the programs stand in this folder (as the plugin's own install leaves them), or on PATH alone (as a package leaves them) */
  const onPath = (on) => { for (const n of ['tailscaled', 'tailscale']) { const own = path.join(TSDIR, 'bin', n), there = path.join(FAKEBIN, n); if (fs.existsSync(on ? own : there)) fs.renameSync(on ? own : there, on ? there : own); } };

  // every program the plugin starts is written down at its start, by number and start: one that ended before it wrote its own birth is known too
  // `exits` = how each of them ended, written in the turn in which the plugin hears it (`heard`)
  const CP = require('child_process'), spawnWas = CP.spawn, spawned = [], strangers = [], exits = [];
  CP.spawn = (cmd, ...r) => { const c = spawnWas(cmd, ...r); if (c.pid && /\/tailscaled$|^sudo$/.test(String(cmd))) { const one = { what: 'a start', ...idOf(c.pid), heard: false }; spawned.push(one); c.once('exit', (code, signal) => { one.heard = true; exits.push({ pid: c.pid, code, signal }); }); } return c; };
  const known = () => [...births(), ...spawned, ...strangers].filter((b) => b.starttime != null);
  /** every stand-in still running is ended by its birth, read again; what stays is named. Each end is heard too: it is, a turn or more after the program reads as over, and one
   *  heard in the next leg stood there for the end that leg waited for */
  async function endAll() {
    seen();
    const all = known();
    for (const id of all) endId(id, 'SIGKILL');
    await until(() => !all.some(runs) && spawned.every((s) => s.heard), 3000);
    const left = all.filter(runs);
    return [...left.map((id) => `${id.what || 'a stranger'} ${id.pid}`), ...spawned.filter((s) => !s.heard && !left.includes(s)).map((s) => `${s.what} whose end was not heard ${s.pid}`)];
  }
  process.on('exit', () => { seen(); for (const id of known()) endId(id, 'SIGKILL'); fs.rmSync(tmp, { recursive: true, force: true }); });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(130));

  /** every DNS word the plugin tells its program (`tailscale set`), in order: `words`, `to` = the number that ran then, `over` = the plugin has heard the answer
   *  and done what it does with it. None of them is a silence: a held one ends by its flag */
  const execWas = CP.execFile, sets = [];
  CP.execFile = Object.assign((cmd, args, o, cb) => {
    if (!Array.isArray(args) || !args.includes('set')) return execWas(cmd, args, o, cb);
    const one = { words: args.slice(args.indexOf('set') + 1).join(' '), to: pidNow(), over: false }; sets.push(one);
    return execWas(cmd, args, { ...o, timeout: 20000 }, (...r) => { try { cb(...r); } finally { one.over = true; } });
  }, { [promisify.custom]: execWas[promisify.custom] });

  const { PluginManager } = require(path.join(REPO, 'src/plugins.js'));
  const PS = require(path.join(REPO, 'src/plugin-settings.js'));
  const REL = 'src/plugins/tailscale.js', REAL = require(path.join(REPO, REL));
  // a red control = the plugin's own text with one line changed; an anchor that does not stand as often as it says ends the suite
  const SRC = readWas(path.join(REPO, REL), 'utf8'), COPIES = mutantCopies(name, REPO);
  const swap = (src, from, to, n = 1) => { const got = src.split(from).length - 1; if (got !== n) throw new Error(`a red control's anchor stands ${got} times, not ${n}: ${from}`); return src.split(from).join(to); };
  const copy = (tag, ...edits) => COPIES.load(REL, edits.reduce((s, [from, to, n]) => swap(s, from, to, n), SRC), tag);
  const keyOf = (key) => PS.rowPath('tailscale', PS.PLUGIN_SETTINGS.tailscale.rows.find((r) => r.key === key)), modeKey = keyOf('mode');
  // how long Stop waits: long where it must succeed (a slow runner is no refusal), short only in the legs of one that does not end
  // `firstMs` = a start's first seconds: none, unless a leg asks for them (null = the plugin's own), for a program that a leg's own end takes away
  // would be a start that failed there, and the form before it would be started into the next leg
  // `lateMs` = how often an end that an order did not get is looked for: never, unless a leg asks (it would be done in the next leg)
  // `lastMs` = how long the last threads of a killed program are waited for: as the plugin has it, unless a leg says so
  // `tries` = how often a DNS word that is not taken is told again: as the plugin has it, unless a leg says so
  // `made` = the managers of the leg that runs, `inLine` = what was asked of them and is not answered yet
  const LONG = 8000, SHORT = 350, OPTS = new WeakMap(), made = [], inLine = new Set();
  const manager = (def, { mode = 'userspace', dataDir = fs.mkdtempSync(path.join(tmp, 'data-')), rec = null, endMs = LONG, firstMs = 0, lateMs = 0, lastMs = 0, tries = 0 } = {}) => {
    if (rec) fs.writeFileSync(path.join(dataDir, 'plugins.json'), JSON.stringify({ plugins: { tailscale: rec } }));
    // the manager hands the plugin a copy of its options: the plugin's own handle is kept, so that `waits` reaches what Stop reads (r16272)
    let own = null, turn = null; const held = { ...def, create: (h) => { own = h; const v = def.create(h); for (const k of ['start', 'stop', 'applySettings', 'bootReplay']) { const was = v[k]; v[k] = (...a) => { const run = was(...a), over = () => { inLine.delete(run); }; inLine.add(run); if (k === 'start' || k === 'stop') run.then(over, over); else run.finally(over); if (k === 'applySettings') turn = run; return run; }; } return v; } };
    const S = { [modeKey]: mode }, opts = { dataDir, plugins: [held], tunnelEndMs: endMs, ...(firstMs === null ? {} : { tunnelFirstMs: firstMs }), tunnelLateMs: lateMs, ...(lastMs ? { tunnelLastMs: lastMs } : {}), ...(tries ? { dnsTries: tries } : {}), resolvConf: path.join(tmp, 'none.conf'), resolvBackup: path.join(tmp, 'none.backup'), settings: { read: () => S, patch: (p) => Object.assign(S, p) } };
    const pm = new PluginManager(opts); OPTS.set(pm, { S, own, turn: () => turn }); made.push(pm); return pm;
  };
  const waits = (pm, ms) => { OPTS.get(pm).own.opts.tunnelEndMs = ms; };
  /** the networking mode (or the row `key` names) is changed as a person changes it: written, then the settings' own write hook */
  const change = (pm, value, key = 'mode') => { const { S } = OPTS.get(pm), prev = { ...S }; S[keyOf(key)] = value; pm.onSettingsWrite({ ...S }, prev); };
  /** the last changed setting has had its turn: whatever its order starts is started, and one that starts nothing is over too (no time is waited for) */
  const settled = (pm) => OPTS.get(pm).turn();
  const recOf = (pm) => JSON.parse(JSON.stringify(pm._rec('tailscale') || {}));
  /** what a call answered, or how it refused */
  const said = async (fn) => { try { return { out: await fn() }; } catch (e) { return { code: e.code || '(no code)', words: String(e.message) }; } };
  const journal = [], logWas = console.log, warnWas = console.warn;
  const quiet = async (fn) => { console.log = console.warn = (...a) => { journal.push(a.join(' ')); }; try { return await fn(); } finally { console.log = logWas; console.warn = warnWas; } };
  const HOLDS = ['deaf', 'holds', 'slower', 'slow-which', 'which-holds', 'set-holds'];
  /** the leg is over: its managers ask nothing more of this machine (each start tells its page once more, 1.5 s behind it, and each press reads the state
   *  anew), and an order still in line (a wait of the leg's own ran out), or a start still watched in its first seconds and not stopped, whose end here
   *  would bring the form before it back, or one behind an end that comes late, is let go, with a Stop behind it, and answered: its program would be started into the next leg */
  async function endOrders() {
    const pms = made.splice(0), quiets = () => { for (const pm of pms) pm._supersede('tailscale'); }, mayStart = (pm) => { const { opts } = OPTS.get(pm).own; return opts.tunnelFirstMs !== 0 || opts.tunnelLateMs > 0; }, watched = pms.filter(mayStart); for (const pm of pms) { const { own } = OPTS.get(pm); own.notify = () => { }; own.opts.tunnelLateMs = 0; }
    quiets(); if (!inLine.size && !watched.some((pm) => recOf(pm).desiredUp === true)) return 0;
    seen(); noAnswer(null); for (const f of HOLDS) flag(f, false);
    for (const pm of pms) { waits(pm, LONG); pm._verb('tailscale', 'stop')().catch(() => { }); }
    const end = Date.now() + 20000; while (inLine.size && Date.now() < end) await sleep(20);
    const n = inLine.size; inLine.clear(); quiets(); return n;
  }
  /** one leg on an empty box: its own facts, then everything it started is over (what stays reddens, by name) */
  const spent = [];
  async function leg(which, fn) {
    const at = Date.now();
    for (const f of ['serves', 'deaf', 'holds', 'slower', 'slow-which', 'which-holds', 'set-holds', 'set-fails', 'which-none', 'which.log', 'planted', 'sudo-asks', 'sudo-narrow', 'sudo-fixed', 'sudo-refuses', 'ends-full', 'ends-proxy', 'ends-later', 'handed-on', 'pgrep.out', 'foreign.log', 'terms.log', 'sudo.log', 'daemon.log', 'births.log']) flag(f, false);
    onPath(false); noAnswer(null);
    fs.rmSync(PIDFILE, { force: true }); fs.rmSync(SOCK, { force: true }); asked.length = 0; strangers.length = 0; spawned.length = 0; exits.length = 0; sets.length = 0; journal.length = 0;
    let r; try { r = await quiet(fn); } catch (e) { r = { threw: String((e && e.stack) || e).slice(0, 600) }; }
    const open = await quiet(endOrders); if (open) ok(`${which}: what the leg asked for is answered`, false, open);
    // a lookup still out is over too: the next leg's hold would catch that program, and its start would join that lookup and be held by it (two legs of
    // the orders took ten seconds that way, or none, as it fell: the lookup's own bound of five seconds, then five more in which nothing is asked)
    for (const f of ['slow-which', 'which-holds', 'set-holds']) flag(f, false); await until(() => sets.every((s) => s.over), 20000); while (looks.size) { await Promise.allSettled([...looks]); await sleep(0); }
    box(null); const left = await endAll();
    if (left.length) ok(`${which}: what the leg started is over`, false, left);
    spent.push(`${which} ${Date.now() - at}`); return r;
  }
  /** what each leg took and which waits ran out, in one line (the kit keeps a green suite's NOTE lines): the suite's last but one */
  const times = () => `  NOTE ⏱ legs (ms): ${spent.join(' · ')} — waits that ran out: ${ranOut.length ? ranOut.join(', ') : 'none'}`;
  /** start by the plugin; → the births it made, once the program itself is up */
  async function started(pm) {
    const n = births().length; const out = await pm.start('tailscale');
    await until(() => births().slice(n).some((b) => b.what === 'tailscaled'));
    const mine = births().slice(n);
    return { out, daemon: mine.find((b) => b.what === 'tailscaled') || {}, sudo: mine.find((b) => b.what === 'sudo') || null };
  }
  const daemons = () => births().filter((b) => b.what === 'tailscaled');
  /** how many programs the plugin started (a start through sudo is one), which run now, how many were born beside another, the last one's arguments */
  const tally = () => ({ starts: spawned.length, run: spawned.filter(runs).map((b) => b.pid), beside: daemons().filter((b) => b.beside.length).length, last: linesOf('daemon.log').pop() || '', number: pidNow() });
  /** `n` programs were started, and each has written its own birth */
  const born = (n, ms) => until(() => spawned.length >= n && daemons().length >= n, ms);
  const stranger = (...words) => { const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e6)', ...words], { stdio: 'ignore' }); const id = idOf(c.pid); strangers.push(id); return id; };
  const notInForce = () => journal.filter((l) => l.includes('are not in force yet'));
  /** what the card says of what stands NOW: a question already on its way (each press asks one behind it) began before, and this one would only join it */
  const running = async (pm) => { const before = pm._fresh.get('tailscale'); if (before) await before.catch(() => { }); const st = await pm.refreshStatus('tailscale').catch((e) => ({ threw: e.message })); return st.running === true; };
  // a start watched in its first seconds (test-tailscale-first-seconds, and its third part in test-tailscale-wish)
  const PROXY = '--tun=userspace-networking', WORDS = 'the tunnel could not be made: operation not permitted';   // the last line of a program that ends at once
  const rowOf = (pm) => (pm.status('tailscale') || {}).notInForce || null;
  const ended = () => journal.filter((l) => l.includes('ended again after'));
  /** `n` programs were started, and the one that runs has written its birth (one that ended before that is waited for by nobody) */
  const up = (n) => until(() => { const t = tally(); return t.starts >= n && daemons().some((b) => t.run.includes(b.pid)); });
  /** a Stop behind the line of orders, answered: every start that was made is counted. Its press counts from the moment it is made, so a come-back that
   *  still waits in the line is not made any more: a leg that says «nothing more is started» does not rest on this alone */
  const closed = async (pm) => { await said(() => pm.stop('tailscale')); return tally().starts; };
  /** what stands once the start has ended: `back` = the form before is to come back, and the leg waits for that; else for the row's words, or (a copy
   *  that says nothing) for the end alone */
  const after = async (pm, n, { back = true, says = true } = {}) => {
    await until(() => exits.length >= n && (!says || !!(rowOf(pm) || {}).said));
    if (back) { await until(() => (rowOf(pm) || {}).back === true); await up(n + 1); }
    const met = { ...tally(), row: rowOf(pm), wanted: recOf(pm).desiredUp, setting: OPTS.get(pm).S[modeKey], told: notInForce().length, ended: ended(), terms: linesOf('terms.log').length, card: await running(pm) }, all = await closed(pm);
    return { ...met, all, full: !tally().last.includes(PROXY) };
  };
  // an end that an order did not get (test-tailscale-late, test-tailscale-others)
  /** what the hub says once it has done what that end was asked for: its own word, behind the last thing it did → '' where it never looked */
  const word = () => (journal.find((l) => l.includes('is over now')) || '').split('): ')[1] || '';
  /** what this machine's listing names from now on */
  const listing = (...pids) => fs.writeFileSync(path.join(LOG, 'pgrep.out'), pids.map((p) => `${p}\n`).join(''));
  /** a program whose end is refused: it needs longer than the wait (`hand`: the system does not let this hub signal it), asked for by a changed setting, or by a person's Off;
   *  `presses` = what is pressed besides, `ahead` = what stands in the line before it (a refusal that needs no wait is given in the turn of its press, unless one does), both awaited
   *  with it. Every later wait is a long one */
  async function refused(def, { by = 'setting', hand = false, lateMs = 20, ahead = () => null, presses = () => null, ...o } = {}) {
    flag('holds', true); box(0); const pm = manager(def, { endMs: 60, lateMs, ...o }), s = await started(pm);
    if (hand) NOT_OURS.add(s.daemon.pid);
    const led = ahead(pm); let first; if (by === 'setting') { change(pm, 'kernel'); first = settled(pm); } else first = said(() => pm.stop('tailscale'));
    const pressed = presses(pm); await first; const code = (pm.status('tailscale').notEnded || {}).code;
    await led; return { pm, s, code, pressed: await pressed, over: async () => { waits(pm, LONG); flag('holds', false); if (hand) { NOT_OURS.clear(); endId(s.daemon, 'SIGKILL'); } await until(() => exits.length > 0); } };
  }
  return { REPO, REAL, tmp, TSDIR, PIDFILE, SOCK, LOG, FAKEBIN, LONG, SHORT, modeKey, OPTS, linesOf, births, daemons, runs, acts, flag, pidNow, NOT_OURS, HIDDEN, PLANTED, STATS, asDead, sets, asked, seen, box, noAnswer, onPath, copy, manager, waits, change, settled, exits, recOf, said, journal, notInForce, leg, times, started, tally, born, stranger, running, PROXY, WORDS, rowOf, ended, up, closed, after, word, listing, refused, signalWas, startWas, connectWas, uidWas };
}
