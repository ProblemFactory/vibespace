// scripts/lib/empty-driver-world.mjs — A STAND-IN BROWSER DRIVER WHOSE BROWSERS ARE ITS OWN CHILDREN, AND A HUB OVER IT (row B-a756, 主开发 r18500, r18504, r18507; lane bl-fleet), for
// test-browser-empty-driver, -whose and -meanwhile: the real keeper and the real routes, one conversation with a browser of its own.
// Seen on a Linux machine without a display, with the driver VibeSpace installs (0.38.2): an agent closed its browser and opened it again at once, with a live view on it. From then on
// the driver answered every command with «Chrome exited early», it had no child, and Restart was refused as «answering».
// WHAT IS PROVEN (the driver's published source, and the raw log of that machine): a closed driver answers and still takes commands for about a tenth of a second; its program starts a new
// one wherever none answers, for a view's port and size too; the bad one lived, had no browser and never got one again. WHAT IS NOT: why its browser kept ending. So the stand-in PLAYS what
// was seen, a command that reaches a driver on its way out leaves it alive and dark, and the legs ask only for what the keeper does about it.
// The drivers and the browsers are small processes of the suite's own; the driver's program is one function of this process (`program`). No real one is started. `at` = what a leg sets
// (fresh() puts it back at every new hub), EV = what the driver was asked, in order, DRV = the drivers by their session. `finish` ends a suite.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from '../scratch.mjs';
import { mutantCopies, copiesCensus } from '../mutant-copy.mjs';
import { checker } from './check.mjs';
import { suiteBirths } from './suite-births.mjs';
import { socketPlaces } from './keeper-record-ends.mjs';
import { askRouter } from './agent-door-env.mjs';

const require = createRequire(import.meta.url);
const REPO = new URL('../..', import.meta.url).pathname;
const K = require('../../src/server/browser-keeper.js'), R = require('../../src/routes/browser.js'), F = require('../../src/browser-facts.js'), BS = require('../../src/browser-stuck.js'), BFX = require('../../src/browser-fact.js'), SERVE = require('../../src/browser-serve.js');
const LIMITS = require('../../src/keeper-limits.js'), HMKE = require('../../src/server/hub-mark-env.js'), KEPT = require('../../src/server/browser-kept.js'), { EPHEMERAL_REF } = require('../../src/browser-stream.js');
const { ok, report } = checker();
const ROOT = scratch('emptydrv'); fs.mkdirSync(ROOT, { recursive: true });
const BORN = suiteBirths(ROOT, ok); BORN.arm();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f) => { for (let i = 0; i < 2000 && !f(); i++) await sleep(5); return f(); };   // some ten seconds at the most: the leg says then what did not come
const beat = setInterval(() => { }, 1000);   // a word awaited from a stand-in keeps no process up by itself
const LAPS = [], lap = (name) => { LAPS.push([name, Date.now()]); console.log(`— ${name}`); };   // what each part took: said at the end, judged by nobody
const gate = () => { let open = null; const p = new Promise((r) => { open = r; }); return { p, open }; };

// ── the stand-in: a driver is a process that starts its browser as its own child, and does what it is told ──
const DIRARG = '--user-' + 'data-dir=';
const DRIVER = `${BORN.src}const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'); let b = null;
process.on('message', (m) => {
  if (m.do === 'browser') { b = spawn('/bin/sh', ['-c', 'read x', '--', ${JSON.stringify(DIRARG)} + m.dir], { argv0: m.name, stdio: ['pipe', 'ignore', 'ignore'], env: { PATH: process.env.PATH } }); born(b.pid, 'a stand-in browser');
    const lock = path.join(m.dir, 'SingletonLock'), me = os.hostname() + '-' + b.pid; try { fs.unlinkSync(lock); } catch { } fs.symlinkSync(me, lock);
    b.on('exit', () => { try { if (fs.readlinkSync(lock) === me) fs.unlinkSync(lock); } catch { } process.send({ gone: true }); }); process.send({ up: b.pid }); }
  if (m.do === 'end-browser') b.kill('SIGTERM');
  if (m.do === 'exit') process.exit(0);
}); process.send({ up: process.pid });`;
/** …and one that goes slowly: what every program with more than one thread does when it is ended, held long enough to be seen (row B-a756, 主开发 r18837: the hosted runner met it by itself). Told to end, its
 *  first thread is gone at once and reads as a zombie; another keeps what it had open for `ms` more. It answers the same words as the other, and starts no browser of its own (to be asked for one is answered with nothing) */
const SLOWLY = (ms) => `import ctypes, json, os, select, signal, threading, time
signal.pthread_sigmask(signal.SIG_BLOCK, {signal.SIGTERM}); ch = int(os.environ['NODE_CHANNEL_FD']); told = threading.Event()
def rest():
    while not told.is_set():
        if signal.sigtimedwait({signal.SIGTERM}, 0.02): told.set()
    time.sleep(${ms} / 1000); os._exit(0)
threading.Thread(target=rest, daemon=True).start(); say = lambda o: os.write(ch, (json.dumps(o) + chr(10)).encode()); say({'up': os.getpid()}); buf = b''
while not told.is_set():
    if not select.select([ch], [], [], 0.02)[0]: continue
    got = os.read(ch, 4096)
    if not got: break
    buf += got
    while b'\\n' in buf:
        line, buf = buf.split(b'\\n', 1); do = json.loads(line).get('do')
        if do == 'exit': told.set()
        else: say({})
told.set(); ctypes.CDLL(None).syscall({'x86_64': 60, 'aarch64': 93}[os.uname().machine], 0)
`;
const ALL = new Set(), said1 = (c) => new Promise((r) => { c.once('message', r); c.once('exit', () => r({})); }), send = (d, m) => { if (d.c.connected) d.c.send(m, () => { /* a scene's end ended it meanwhile */ }); };
const at = {};   // what a leg sets, see fresh()
let DRV = new Map(), EV = [], seq = 0, launched = 0;
const fresh = () => { Object.assign(at, { dark: () => false, browserEnds: null, driverEnds: null, livesOn: false, opening: null, name: 'chrome', mute: false, lateLock: null, apart: false, early: null, says: null, slowly: () => 0, hangs: false }); DRV = new Map(); EV = []; launched = 0; };
/** Does anything of that process stand, as the kernel has it? Its threads go one by one: the first reads as a zombie while another still holds what it had open (field 20 counts them). Asked of /proc, never of
 *  node's own word for a child, which comes when all of it is gone AND this loop has turned: on a slow machine a scene that believed it found a driver standing that the hub had just ended */
const statOf = (pid) => { try { const f = fs.readFileSync(`/proc/${pid}/stat`, 'latin1').split(') ').pop().split(' '); return { state: f[0], threads: Number(f[17]) }; } catch { return null; } };
/** …in ONE read: 'runs' | 'ending': on its way out, nobody answers there any more | null: nothing of it. Two reads in a row can fall on both sides of its end: a driver that was gone gave the answer then, and no new one was started (seen on a quiet machine) */
const how = (d) => { const s = d ? statOf(d.pid) : null; return !s || s.state === 'X' ? null : s.state !== 'Z' ? 'runs' : s.threads > 1 ? 'ending' : null; };
const alive = (pid) => !!how({ pid });
/** ONE THAT ENDS SLOWLY IS HELD UNTIL THE HUB HAS LOOKED (`SLOW`: its number → its handle): the look that finds something of it left is the wait these scenes are about. It is noted (`LOOKED`) and lets it go, so the
 *  next one finds nothing: no scene sits out a time of its own. `at.hangs`: it stays all the same. A scene's own look is `pidThere`, the function itself */
const SLOW = new Map(), LOOKED = new Set(), { pidThere } = F;
F.pidThere = (pid) => { const is = pidThere(pid); if (is && SLOW.has(pid) && !F.pidAlive(pid)) { LOOKED.add(pid); if (!at.hangs) SLOW.get(pid).kill('SIGKILL'); } return is; };
const runs = (d) => !!d && alive(d.pid);
const standing = (s) => { const d = DRV.get(s); return runs(d) ? d : null; };
async function startDriver(s, env, why) {
  const slow = at.slowly(launched + 1), [prog, args] = slow ? ['python3', ['-c', SLOWLY(slow)]] : [process.execPath, ['-e', DRIVER]];
  const c = spawn(prog, args, { argv0: 'agent-browser', stdio: ['ignore', 'ignore', 'ignore', 'ipc'], env: { PATH: process.env.PATH, AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: s, AGENT_BROWSER_NAMESPACE: env.AGENT_BROWSER_NAMESPACE || s } });
  c.unref(); c.channel.unref(); BORN.add(c.pid, 'a stand-in driver'); ALL.add(c.pid); if (slow) SLOW.set(c.pid, c); const up = !!(await said1(c)).up;
  const d = { c, pid: c.pid, n: ++launched, browser: null, dark: at.dark(launched), closing: false, busy: false, slow: slow > 0, why }; DRV.set(s, d); EV.push({ driver: d.n, why, pid: d.pid, up }); return d;
}
const lockOf = (dir) => { try { const m = /-(\d+)$/.exec(fs.readlinkSync(path.join(dir, 'SingletonLock'))); return Number(m[1]); } catch { return null; } };
const names = (pid, dir) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').includes(DIRARG + dir); } catch { return false; } };
const EARLY = (code) => `✗ Chrome exited early (exit code: ${code}) without writing DevToolsActivePort`;
/** a browser comes up as this driver's own child → its number */
async function bringUp(d, dir) { fs.mkdirSync(dir, { recursive: true }); const up = said1(d.c); send(d, { do: 'browser', name: at.name, dir }); d.browser = (await up).up || null; if (d.browser) { ALL.add(d.browser); EV.push({ browser: d.n }); } return d.browser; }
/** ONE CALL OF THE DRIVER'S PROGRAM → { rc, text }. As in 0.38.2's source: `session info` starts nothing; `stream status` starts a driver with NO browser; every other command starts both */
async function program(args, env) {
  const s = env.AGENT_BROWSER_SESSION || 'default', dir = env.AGENT_BROWSER_PROFILE || path.join(ROOT, `tmp-${s}`), words = args.filter((x) => !x.startsWith('--')), v = ['session', 'stream', 'get', 'set'].includes(words[0]) ? words.slice(0, 2).join(' ') : words[0];
  const yes = (data) => ({ rc: 0, text: JSON.stringify({ success: true, data }) }), no = (error) => ({ rc: 1, text: JSON.stringify({ success: false, error }) });
  let d = DRV.get(s), is = how(d); if (!is) d = null;
  if (is === 'ending' && args[0] !== '--version') { EV.push({ late: v, of: d.n }); if (d.slow) d.c.kill('SIGKILL'); }   // it was told that this one had ended, and it still stands. Seen: one that is held on purpose goes now
  if (args[0] === '--version') return { rc: 0, text: 'agent-browser 0.38.2' };
  if (v === 'session info') { const its = at.says ? at.says(d) : d; return yes({ active: !!its, pid: its ? its.pid : null, session: s, namespace: s, version: '0.38.2', socketDir: `${env.AGENT_BROWSER_SOCKET_DIR || (env.XDG_RUNTIME_DIR ? `${env.XDG_RUNTIME_DIR}/agent-browser` : `${env.HOME}/.agent-browser`)}/namespaces/${env.AGENT_BROWSER_NAMESPACE || s}/run`, runtime: its && !its.busy && !(its.c && (its === d ? is : how(its)) !== 'runs') ? { responding: true, ...(at.mute ? {} : { browserLaunched: !!its.browser }) } : null }); }   // `at.says`: the number comes from a file, which can name anybody
  while (is === 'ending') { await sleep(10); d = DRV.get(s); is = how(d); if (!is) d = null; }   // 0.38.2's source: a program whose socket breaks off, or is no longer there, starts a new driver and sends its command to that one
  EV.push({ ask: v, of: d ? d.n : null, closing: !!(d && d.closing) });
  if (d && d.closing) { d.livesOn = d.dark = true; return no(EARLY(1)); }   // what was seen: the command that met it on its way out left it alive, and dark
  if (!d) d = await startDriver(s, env, v);
  if (v === 'stream status') return yes({ enabled: true, connected: false, port: 22345, screencasting: false });
  if (!d.browser) {
    if (at.opening) { d.busy = true; await at.opening; d.busy = false; }
    if (at.lateLock) { await at.lateLock(dir); }
    const holder = lockOf(dir);
    if (holder && alive(holder) && names(holder, dir)) return no(EARLY(21));   // Chrome's own rule: a number that is another program's by now holds nothing
    if (d.dark) { if (at.early) at.early(d); return no(EARLY(1)); }
    if (at.apart) { const c = spawn('/bin/sh', ['-c', 'read x'], { argv0: at.name, stdio: ['pipe', 'ignore', 'ignore'], env: { PATH: process.env.PATH } }); BORN.add(c.pid, 'a browser that is no child of its driver'); d.browser = c.pid; d.apart = c; EV.push({ ran: v, of: d.n }); return yes({ url: args[1] || null }); }
    if (!(await bringUp(d, dir))) return no('the driver went away');
  }
  if (v === 'close') { const { browserEnds, driverEnds } = at; d.livesOn = at.livesOn; d.closing = true; (async () => { await browserEnds; await endBrowser(d); await driverEnds; if (d.livesOn) { d.closing = false; d.dark = true; } else if (runs(d)) send(d, { do: 'exit' }); })(); return yes({ closed: true }); }   // it answers first
  EV.push({ ran: v, of: d.n });
  return yes(v === 'get cdp-url' ? { cdpUrl: `ws://127.0.0.1:9/devtools/browser/${d.n}` } : { url: args[1] || null });
}
async function endBrowser(d) { if (!d.browser) return; if (d.apart) { const g = new Promise((r) => { d.apart.once('exit', r); }); d.apart.kill('SIGKILL'); await g; d.apart = null; } else if (runs(d)) { const g = said1(d.c); send(d, { do: 'end-browser' }); await g; } EV.push({ ended: d.n }); d.browser = null; }
const execFileImpl = (_bin, args, o, cb) => { program(args, o.env).then((r) => cb(r.rc ? Object.assign(new Error('Command failed'), { code: r.rc }) : null, r.text + '\n', ''), (e) => cb(e, '', String(e))); };
HMKE.setRunImpl(async () => ({ stdout: JSON.stringify({ rows: [] }) })); F.markedBrowsers = async () => [];   // no look at the machine's own processes for anybody's mark

// ── a hub over it: the real keeper and the real routes, one conversation with a browser of its own ──
const HOME = path.join(ROOT, 'h'), BIN = path.join(ROOT, 'bin'); for (const d of [path.join(HOME, '.agent-browser'), BIN]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(BIN, 'agent-browser'), '#!/bin/sh\n[ "$1" = --version ] && { echo "agent-browser 0.38.2"; exit 0; }\nexit 1\n', { mode: 0o755 });   // the name on the PATH: it says its version, as the hub asks before it lets a command run; what it does is `program`
const ENV = Object.freeze({ PATH: `${BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME });
const TOKEN = 'vsst_' + 'e'.repeat(24), SID = 'sess-1', SET = { 'browser.idleTimeoutMs': 600000, 'browser.noDisplayMode': 'headless', 'browser.headed': 'no' };
const logs = [], log = { log: (m) => logs.push(String(m)), warn: (m) => logs.push(String(m)), error: (m) => logs.push(String(m)) };
const table = () => F.daemonRows({ pids: ALL });   // the real reader, over this run's own processes alone
const WAIT = Object.freeze({ boundMs: 4000, aloneMs: 120, saidMs: 1 });
function hub(Kmod, tag, { folder = false, keeps = false, closeWait = WAIT, after = null, ...extra } = {}) {   // `after`: the hub that comes up over the records of that one
  if (!after) { fresh(); BORN.legEnd(`before ${tag}`); } const n = after ? after.n : ++seq, key = `bk-${String(n).padStart(8, '0')}`, dir = after ? after.dir : folder ? path.join(ROOT, `own-${n}`) : null; if (dir && !after) fs.mkdirSync(dir);
  const pairs = [`AGENT_BROWSER_SESSION=vs-${key}`, `AGENT_BROWSER_NAMESPACE=vs-${key}`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=0', ...(dir ? [`AGENT_BROWSER_PROFILE=${dir}`] : [])];
  let store = null; const dataDir = path.join(ROOT, `data-${n}`), kk = Kmod.create({ ...socketPlaces(), ...(keeps ? { kept: () => store } : {}), dataDir, homeDir: HOME, env: () => ({ ...ENV }), broadcast: () => { }, serverSetting: (x) => SET[x], serverNotice: () => true, getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([key]),
    limits: { ...LIMITS, CONCURRENT_CAP: 9 }, log, now: () => Date.now(), tickMs: 3600e3, install: false, hubSwitchOf: () => null, daemonTable: table,
    facts: F.createBrowserFacts({ env: ENV, execFileImpl }), runtime: F.createBrowserRuntime({ env: ENV, execFileImpl }), closeWait, ...extra });
  if (keeps) store = KEPT.create({ dataDir, keeper: () => kk, liveKeys: () => new Set([key]), serverSetting: (x) => SET[x], log, sweepEveryMs: 0 });   // the tabs it leaves behind
  const session = { agentToken: TOKEN, _browserKey: key, _browserVariant: dir ? 'C' : 'N', _browserEnv: pairs, name: 'Chat' }; R.setup({ keeper: kk, activeSessions: new Map([[SID, session]]), tasksForSession: () => [], browserEnv: () => null });
  const door = (url, body, own = true) => askRouter(R.router, { url, headers: own ? { authorization: `Bearer ${TOKEN}` } : {}, body, ms: 20000 }).then((r) => ({ status: r.status, ...r.body }));
  const w = { n, kk, key, dir, session, store: () => store, sess: `vs-${key}`, door, id: () => (kk.ephemeralFor(key) || {}).profileId, rec: () => { const id = w.id(); return (kk._reg().browsers || {})[id] || {}; }, drv: () => standing(w.sess), end: () => kk.shutdown(),
    target: () => ({ ok: true, kind: 'ephemeral', ns: w.sess, envPairs: pairs }),
    /** a command of the agent, as its tool runs it: asked, run, told; `between` stands where the driver has answered and the hub was not told yet */
    agent: async (argv, { between = null, meanwhile = null, rerun = 0 } = {}) => {   // `meanwhile` stands where the hub has ended that driver and the command is not run again yet
      const r = await door('/api/agent/browser/resolve', { handle: '', argv, wrapper: true, ...(rerun ? { again: rerun, fresh: true } : {}) });
      if (r.status !== 200) return { refused: r.code, said: r.error };
      const x = await program(argv, Object.fromEntries(r.env.map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]))), early = x.rc ? BS.earlyExitOf(x.text) : null;
      if (between && !rerun) await between();
      const au = await door('/api/agent/browser/audit', { profile: r.profile.id, verb: argv[0], ok: !x.rc, since: r.at, ...(early ? { earlyExit: early.code, met: (r.browser && r.browser.startedAt) || 0 } : {}) });
      if (early && au.empty && au.empty.taken === true && !rerun && argv[0] !== 'close') { if (meanwhile) await meanwhile(); return { ...(await w.agent(argv, { rerun: r.at })), again: true }; }
      return { ok: !x.rc, waited: r.waitedNote || null, empty: au.empty || null, early: early ? early.code : null };
    },
    press: (what) => door(`/api/browser/session/${SID}/${what}`, { ref: EPHEMERAL_REF }, false) };
  return w;
}
const MC = mutantCopies('empty-driver', REPO), SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const copyOf = (tag, edits) => MC.load('src/server/browser-keeper.js', edits.reduce((t, [from, to]) => anchored(t, from, to, `empty-driver ${tag}`), SRC), tag);
const serveCopy = (tag, from, to) => MC.load('src/browser-serve.js', anchored(fs.readFileSync(path.join(REPO, 'src/browser-serve.js'), 'utf8'), from, to, `empty-driver ${tag}`), tag);   // …of what a paired machine's agent runs
const OPEN = ['open', 'https://example.com/'], since = (n) => EV.slice(n), lateAsk = (e) => !!e.late && e.late !== 'session info' /* that one starts nothing */, reached = (n) => since(n).filter((e) => e.closing || lateAsk(e)).map((e) => e.ask || e.late), metBy = (n, k) => since(n).filter((e) => (e.ask || lateAsk(e)) && e.of === k).length, ran = (n) => since(n).filter((e) => e.ran).map((e) => `${e.ran}@${e.of}`);

/** what stands between a close and the end of its browser: a red copy is given the time it needs to go wrong, however slow the machine (until something reached the driver, or `p` is over);
 *  the hub itself 60 ms in which nothing may come: that is judged by what came, never by the time */
const goesWrong = async (Kmod, n, p) => { if (Kmod === K) return sleep(60); let over = false; const ends = () => { over = true; }; p.then(ends, ends); await until(() => over || reached(n).length > 0); };

/** its browser ended by itself and the driver brings no other: what every command met on that machine */
const goesDark = async (w) => { const d = w.drv(); d.dark = true; await endBrowser(d); return d; };

/** …and another command brings one up in that very driver after all */
const comesUp = (w) => { const d = w.drv(); d.dark = false; return bringUp(d, w.dir || path.join(ROOT, `tmp-${w.sess}`)); };

/** the end of a suite: what each part took, the red copies counted, and whatever still runs ended by its identity */
function finish(minCopies) {
  HMKE.setRunImpl(null); clearInterval(beat); LAPS.push(['', Date.now()]);
  console.log(`    what each part took: ${LAPS.slice(0, -1).map(([name, t], i) => `${name.split(' ')[0]} ${LAPS[i + 1][1] - t} ms`).join(' · ')}`);
  for (const c of copiesCensus(MC.files, MC.dir, REPO, { minCopies })) ok(c.pass, c.name, c.detail);
  BORN.sceneEnd('the suite', { last: true });
  try { require('../../src/server/child-starter.js').childStarter().closePipe(); } catch { /* none was started */ }
  report();
}

export { SLOWLY, ALL, BFX, BORN, BS, DIRARG, DRV, EARLY, EV, F, HOME, K, OPEN, SERVE, SID, WAIT, alive, at, comesUp, copyOf, endBrowser, finish, gate, goesDark, goesWrong, hub, lap, launched, lockOf, logs, LOOKED, metBy, names, ok, pidThere, program, ran, reached, runs, send, serveCopy, since, sleep, SLOW, standing, table, until };
