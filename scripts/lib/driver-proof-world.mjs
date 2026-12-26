// scripts/lib/driver-proof-world.mjs — A REAL KEEPER OVER A STAND-IN DRIVER, for the four driver suites (test-browser-driver-proof and its half
// test-browser-driver-number, row B-5a6d; test-browser-driver-stop and its half test-browser-driver-ended, row B-3f56; lane bl-design). The stand-in's daemons are real `sleep`s, each with the environment it was started with. The driver is ONE function: it answers in this
// process (a node start for every question made these suites too slow for the fast tier), and the program in BIN is the same function, for a leg that asks it by the product's own child.
// What a process runs with is read from /proc of this run's own daemons alone. A helper, no suite: it asserts nothing and is in no tier.
// `driverRig(name, folder)`: the suite's own, of its copies and of its scratch folder (short: a socket's path has 103 bytes; a keeper that needs another place gets this run's own,
// `socketPlaces`, never the machine's shared one). `at` holds what a leg sets: `open` (what happens on the machine while an open is on its way), `blind`
// (nothing a process runs with can be read), and `reads`, the count of such reads. `finish()`: what this run started is ended, by the number and the start read at each spawn.
import { scratch, anchored } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from '../mutant-copy.mjs';
import { createHeld, endHeld, socketPlaces } from './keeper-record-ends.mjs';

const require = createRequire(import.meta.url);
const REPO = new URL('../..', import.meta.url).pathname;
const K = require('../../src/server/browser-keeper.js'), LIMITS = require('../../src/keeper-limits.js'), HMKE = require('../../src/server/hub-mark-env.js'), BF = require('../../src/browser-facts.js');

export function driverRig(name, folder) {
const at = { open: null, blind: false, reads: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(20); } return pred(); };

// ── the scratch world ──
const ROOT = scratch(folder); fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'h'), BIN = path.join(ROOT, 'bin'), ST = path.join(ROOT, 'st');
for (const d of [path.join(HOME, '.agent-browser'), BIN, ST]) fs.mkdirSync(d, { recursive: true });
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
const ENV = Object.freeze({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST });
// THE STAND-IN DRIVER. `session info` starts nothing; `open` joins the daemon its state names, else starts one that inherits this call's environment. By file:
// `open` = «fail» (after its daemon started) | «bare» (none started) | «none-up» (none started, and it says all is well); `comes` = a number: that daemon stands there once an open is asked, never before; `runs-with` = the launch file its new
// daemon carries; `quiet` = the next question gets no word; `hung` = its daemon runs and gives no answer for itself; `stale` = a number the session's file still names, no driver behind it. (The
// real one says «active» in both, and `runtime` null)
function driver(require, E, args) {
  const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
  const st = E.FAKE_AB_STATE, ns = E.AGENT_BROWSER_NAMESPACE || 'default', sess = E.AGENT_BROWSER_SESSION || ns;
  const runDir = (E.AGENT_BROWSER_SOCKET_DIR || (E.XDG_RUNTIME_DIR ? E.XDG_RUNTIME_DIR + '/agent-browser' : E.HOME + '/.agent-browser')) + '/namespaces/' + ns + '/run', f = path.join(st, sess + '.json');
  const said = (n) => { try { return fs.readFileSync(path.join(st, n), 'utf8').trim(); } catch { return ''; } };
  const now = () => { try { const { pid } = JSON.parse(fs.readFileSync(f, 'utf8')); return /^[ZX]/.test(fs.readFileSync('/proc/' + pid + '/stat', 'latin1').split(') ').pop()) ? null : pid; } catch { return null; } };
  const out = (o, rc = 0) => ({ text: typeof o === 'string' ? o : JSON.stringify(o), rc });
  const stands = (pid) => { fs.writeFileSync(f, JSON.stringify({ pid })); fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(path.join(runDir, sess + '.sock'), ''); };
  const [a, b] = args;
  fs.appendFileSync(path.join(st, 'calls.log'), JSON.stringify({ verb: [a, b].filter(Boolean).join(' '), sess }) + '\n');
  if (a === '--version') return out('agent-browser 0.38.1');
  if (a === 'session' && b === 'info') {
    if (said('quiet')) { fs.unlinkSync(path.join(st, 'quiet')); return out({ success: false, error: 'a stand-in: no word' }, 1); }
    const pid = now(), stale = pid ? null : Number(said('stale')) || null;
    return out({ success: true, data: { active: !!(pid || stale), pid: pid || stale, namespace: ns, session: sess, socketDir: runDir, runtime: pid && !said('hung') ? { responding: true } : null } });
  }
  if (a === 'open') {
    if (Number(said('comes'))) stands(Number(said('comes')));
    if (!now() && !['bare', 'none-up'].includes(said('open'))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { ...E, ...(said('runs-with') ? { AGENT_BROWSER_CONFIG: said('runs-with') } : {}) } }); c.unref(); stands(c.pid); fs.appendFileSync(path.join(st, 'launches.log'), c.pid + ' ' + fs.readFileSync('/proc/' + c.pid + '/stat', 'latin1').split(') ').pop().split(' ')[19] + '\n'); }
    return said('open') && said('open') !== 'none-up' ? out({ success: false, error: 'a stand-in: Chrome exited before its DevTools answered' }, 1) : out({ success: true, data: { ok: true } });
  }
  return a === 'close' ? out({ success: true, data: { closed: true } }) : out({ success: false, error: 'a stand-in: no such verb' }, 1);
}
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}\nconst r = (${driver})(require, process.env, process.argv.slice(2));\nprocess.stdout.write(r.text + '\\n'); process.exit(r.rc);\n`, { mode: 0o755 });
/** …asked in this process: the runner the product's own runtime is handed. A `close` ends that session's daemon, as the driver's does: one this run started, by the identity it had then */
const asked = (_bin, args, o, cb) => { (async () => { if (args[0] === 'open' && at.open) await at.open();
  if (args[0] === 'close') { let s = null; try { s = JSON.parse(fs.readFileSync(path.join(ST, `${o.env.AGENT_BROWSER_SESSION}.json`), 'utf8')); } catch { /* none */ } if (s && held.ids.has(s.pid)) await endOne(s.pid); }
  const r = driver(require, o.env, args); holdLaunched(); return r; })().then((r) => cb(r.rc ? Object.assign(new Error(`a stand-in: ${r.rc}`), { code: r.rc }) : null, r.text + '\n', ''), (e) => cb(e, '', String(e && e.message))); };
const set = (n, v) => { if (v == null) { try { fs.unlinkSync(path.join(ST, n)); } catch { /* none */ } } else fs.writeFileSync(path.join(ST, n), String(v)); };
const lines = (n) => { try { return fs.readFileSync(path.join(ST, n), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
/** the daemons the stand-in started, each by the number AND the start written at its spawn */
const launched = (from = 0) => lines('launches.log').slice(from).map((l) => ({ pid: Number(l.split(' ')[0]), starttime: l.split(' ')[1] }));
const verbs = (from) => lines('calls.log').slice(from).map((l) => JSON.parse(l).verb).filter((v) => v !== '--version');
const statOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
const startOf = (pid) => { const s = statOf(pid); return s ? s[19] : null; };
const stands = (pid) => { const s = statOf(pid); return !!s && !/^[ZX]/.test(s[0]); };
// what this run started, HELD by its number and the start read at its spawn, ended by both and by nothing else: a number met later in a file is never looked up anew
const held = createHeld();
const hold = (pid) => { const id = Number.isInteger(pid) ? held.proc.idOf(pid) : null; if (id) held.add(id, 'a stand-in daemon', 'this run'); };
let laid = 0;   // each line of the log is held once: a number met again since is held with its own start
const holdLaunched = () => { for (const id of launched(laid)) { laid++; held.add(id, 'a stand-in daemon', 'this run'); } };
const endOne = async (pid) => { const its = createHeld(), id = held.ids.get(pid); if (!id) return false;   /* not of this run: nothing is ended, and its leg is red by its own words */  its.add(id, 'that driver', 'this run'); await endHeld(its); return until(() => !stands(pid)); };

// WHAT A PROCESS RUNS WITH, read here for this run's own daemons (the product reads it in one child: ③ goes by that one); every read is counted
const readHere = async (_cmd, args) => { at.reads++; if (at.blind) return { stdout: '', timedOut: true };
  return { stdout: JSON.stringify({ rows: String(args[args.length - 1]).split(',').map((x) => { const [pid, start] = x.split(':'); if (startOf(pid) !== start) return [Number(pid), start, null];
    const e = fs.readFileSync(`/proc/${pid}/environ`, 'latin1').split('\0').find((v) => v.startsWith('AGENT_BROWSER_CONFIG=')); return [Number(pid), start, e ? e.slice(21) : '']; }) }) }; };
HMKE.setRunImpl(readHere);
BF.markedBrowsers = async () => [];   // no look at the machine's own processes for a browser that carries a mark: these drivers start none

const log = { log() { }, warn() { }, error() { } };
/** a driver's row in the process table, as the product's own reader builds it */
const rowOf = (pid, sess, file) => ({ pid, ppid: 1, starttime: Number(startOf(pid)), startedAt: Date.now(), argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: sess, AGENT_BROWSER_NAMESPACE: sess, AGENT_BROWSER_CONFIG: file } });
const dataOf = (tag) => path.join(ROOT, 'data-' + tag);
/** a keeper over a data folder of its own, one profile in it, and what one start of it does. `again`: the world whose folder a next keeper stands over, as a restart of the hub has it */
async function world(Kmod, tag, { again = null, ...extra } = {}) {
  for (const n of ['open', 'comes', 'runs-with', 'quiet', 'stale', 'hung']) set(n, null); at.open = null;
  fs.mkdirSync(dataOf(tag), { recursive: true });
  const kk = Kmod.create({ ...socketPlaces(), dataDir: dataOf(tag), homeDir: HOME, env: () => ({ ...ENV }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => true, getTelemetry: () => ({ record: () => { } }),
    liveKeys: () => new Set(['bk-0000a5a5']), limits: { ...LIMITS, CONCURRENT_CAP: 9 }, log, now: () => Date.now(), tickMs: 3600e3, install: false, daemonTable: async () => [] /* no look at the machine's own table */,
    facts: BF.createBrowserFacts({ env: ENV, execFileImpl: (b, a, o, cb) => asked(b, a, { ...o, env: ENV }, cb) }), runtime: BF.createBrowserRuntime({ env: ENV, execFileImpl: asked }), ...extra });
  await kk._facts.probeVersion(); if (again) kk.list();   // (it has read its registry, as a hub that started has)
  const p = again ? again.p : kk.createProfile({ label: 'Work' }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, runDir = `${HOME}/.agent-browser/namespaces/${sess}/run`;
  const w = { kk, p, sess, mine: path.join(dataOf(tag), 'browser-env', `machine-${p.id}.json`), rec: () => (kk._reg().browsers || {})[p.id] || {}, page: () => (kk.list().browsers || {})[p.id] || {},
    socket: () => { fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(path.join(runDir, `${sess}.sock`), ''); },
    /** a driver that stands in this profile's session, started by this suite with that launch file (none: a person's own); `later`: it answers once an open is asked */
    driver: async (file = null, { later = false } = {}) => { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { PATH: PATH_ENV, ...(file ? { AGENT_BROWSER_CONFIG: file } : {}) } }); c.unref(); hold(c.pid);
      if (later) set('comes', c.pid); else { w.socket(); fs.writeFileSync(path.join(ST, `${sess}.json`), JSON.stringify({ pid: c.pid })); }
      await sleep(30);   // older than the open by more than one tick of the start clock (10 ms)
      return c.pid; },
    start: async () => { const from = lines('calls.log').length, n0 = lines('launches.log').length, r0 = at.reads; let st = null, err = null; try { st = await kk.start(p.id); } catch (e) { err = e; }
      holdLaunched();
      return { code: err ? err.code : st.state, err, opened: verbs(from).some((v) => v.split(' ')[0] === 'open'), asked: verbs(from).filter((v) => v === 'session info').length, reads: at.reads - r0, launched: (launched(n0)[0] || {}).pid || null, pid: w.rec().pid || null }; },
    end: () => kk.shutdown() };
  return w;
}
const MC = mutantCopies(name, REPO), SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const copyOf = (tag, edits) => MC.load('src/server/browser-keeper.js', edits.reduce((t, [from, to]) => anchored(t, from, to, `${name} ${tag}`), SRC), tag);
const COPY = path.join(ROOT, 'the-copy', 'data'), copyFile = path.join(COPY, 'browser-env', 'machine-of-the-copy.json');
fs.mkdirSync(COPY, { recursive: true });   // (it stands: a launch file whose data folder is gone says nothing)
/** some program of this machine: no driver, and it names no launch file */
const stranger = () => { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { PATH: PATH_ENV } }); c.unref(); hold(c.pid); return c.pid; };
const short = (r) => ({ code: r.code, opened: r.opened, pid: r.pid, reads: r.reads });

/** the copies' own census, then nothing of this run is left standing, and its folder goes */
const finish = async (ok, minCopies) => {
  HMKE.setRunImpl(null);
  for (const c of copiesCensus(MC.files, MC.dir, REPO, { minCopies })) ok(c.pass, c.name, c.detail);
  holdLaunched(); await endHeld(held);
  try { require('../../src/server/child-starter.js').childStarter().closePipe(); } catch { /* none was started */ }
  fs.rmSync(ROOT, { recursive: true, force: true });
};
return { K, LIMITS, log, REPO, ROOT, HOME, ST, PATH_ENV, COPY, copyFile, at, sleep, until, set, lines, launched, verbs, startOf, stands, hold, holdLaunched, endOne, readHere, rowOf, dataOf, world, copyOf, stranger, short, finish };
}
