#!/usr/bin/env node
// THE DEVICE AGENT'S DEBTS, RUN FOR REAL (row B-27e8 — 主开发 r1132; lane bl-loop-a). The agent's BUILT bundle (esbuild with the
// release's flags, as test-agentd-stay) runs as daemons of their own roots and HOME; a hub's link is a stand-in on each socket.
//  ① A LOCK THAT NAMES NO PROCESS (r569, older than B-147f): an EMPTY lock (its open succeeded, its write failed: ENOSPC) was read as
//     pid 0 — process.kill(0, 0) SUCCEEDS (it signals the group) — so every later start was refused for good. Now: an empty lock, or
//     one naming no number, older than a write's moment is STALE — the agent starts and holds it; a FRESH empty lock (another agent
//     between its open and its write) is refused, exit 3 — planted a minute AHEAD, so no slow start can age it out (the scene's
//     daemons start together). The lock's write REALLY failing (a file-size limit of 0: the kernel refuses it, EFBIG — node ignores SIGXFSZ):
//     the agent refuses its OWN empty lock, exit 3, and never runs without it. RED: the cure cut ⇒ the aged empty lock refuses the
//     start, exit 3; RED: the write's error swallowed ⇒ the start goes past the singleton holding an EMPTY lock. No prlimit on the
//     machine ⇒ that scene is SKIPPED BY NAME
//  ② THE PIPE CONVERSATION'S START (pipeSessions.open, the B-147f cure read only until now): the daemon's own copy of the input fifo
//     is closed after the spawn — it holds the attach's one tail a start and nothing else of the start — and a start that never got a pid
//     closes its three handles. Read in the daemon's own table (/proc/<pid>/fd: Linux — elsewhere ② is SKIPPED BY NAME) by WHAT
//     EACH HANDLE NAMES (r1558: a count moved with unrelated handles under load) and each .out by its MODE (r2371: the tail READS it),
//     the count read once it has SETTLED (r2371: two moments read as reds; a handle that stays is NAMED when the bounded wait gives
//     up — its RED: the no-pid closes cut, read with the green's wait): every start holds its tail's .out (a tail never opened is
//     named) and nothing else of its start. RED: the fifo's close cut ⇒ its .in left a start;
//     RED: the no-pid road's closes cut ⇒ its three handles left a start
//  ③ THE PID-0 KILL LAW IN THE STREAM MODULES (r569): every process.kill there is guarded by a real pid, and the eight sites (the
//     B-147f fold's five + B-27e8's three in stream-mac: stop, the start's bound, the sound's relaunch) keep `pid > 0` beside their
//     kill (a census by line; CONTROL a guard removed in a copy is named). Their ENDS are driven, not read, by
//     scripts/test-agentd-stream-ends.mjs (the OS's own failed start, a held start with no pid, a live child; a red per guard) —
//     on a hosted Mac and Windows machine too: .github/workflows/agentd-stream-ends.yml
//  ④ A REQUEST ENDED IN THE MIDDLE (主开发 r15957): the agent's folder server (a pull mount's, read by rclone through the link's tunnel)
//     lets go of its file when the one who asked leaves before the end. Read in the daemon's own table (Linux — elsewhere SKIPPED BY
//     NAME): N requests held in the middle, each holding the shared file once; each ended as a mount ends it (its channel closed); the
//     agent's sockets for them gone; none of the files is open any more, and it still serves. A second request waiting its turn on the
//     same connection leaves none either, and an EMPTY file is answered. RED, the release's folder server ⇒ N stay; an empty file asked
//     ends the agent. A third daemon, two lines cut: a reader that cannot be made (its throw) ends that connection and not the agent; and
//     the socket's listener kept (RED: twelve small files over one kept connection ⇒ Node warns of too many; with the line it says nothing)
// Every wait is bounded on what happened.
// Run: node scripts/test-agentd-debts.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait } from './scratch.mjs';
import { idOf, endIds } from './lib/ends-by-identity.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIG = require(path.join(REPO, 'src/agentd-signature.js'));
const { Mux, PROTO_VERSION } = require(path.join(REPO, 'src/agentd/mux.js'));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof name !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 25) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
const T = scratchDir('agentd-debts');

const kids = [], started = [];   // the daemons, and the IDENTITIES of the programs their pipe conversations started (detached: each ended
// by its pid AND its start time, read again at the signal — scripts/lib/ends-by-identity.mjs endIds; never a pid alone)
const endKids = (sig) => { for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill(sig); } catch { } } };
const endStarted = () => { try { endIds(started, 'SIGKILL'); } catch { } };
// B-a2fc slice C (主开发 r11469 / r11642): …then by their OWN BIRTH RECORDS under the stamped root (scratch.mjs endDaemonsAndWait:
// the identities those records name, signalled and waited for — a self-upgrade's re-exec child no handle holds too), on exit and on
// SIGTERM, SIGINT and SIGHUP; the root is minted and stamped by scratchDir (a root with no record is never read by the gate's reaper)
const endAll = () => { endKids('SIGKILL'); endStarted(); try { endDaemonsAndWait(T); } catch { } };
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { endAll(); process.exit(128 + os.constants.signals[sig]); });

const C = { crypto }, K = SIG.generateKeyPair(C), KROW = { keyId: K.keyId, publicKey: K.publicKey };
const bundle = path.join(T, 'agentd-debts.js');
execFileSync(path.join(REPO, 'node_modules/.bin/esbuild'), ['src/agentd/agentd.js', '--bundle', '--platform=node', '--external:node-pty', '--external:xlsx', '--preserve-symlinks', `--outfile=${bundle}`, '--log-level=error'], { cwd: REPO });
const bsrc = fs.readFileSync(bundle, 'utf8').replace(/\b(const|var|let) RELEASE_KEYS = \[[^\]]*\];/, (_, kw) => `${kw} RELEASE_KEYS = [];`);
const realVersion = (/\bVERSION\s*:\s*"(\d+\.\d+\.\d+)"/.exec(bsrc) || [])[1];
const EMPTY_LINE = 'req.method === "HEAD" || size === 0';
const muts = {
  noEmptyStale: bsrc.replace('if (!(pid > 0)) {', 'if (false) {'),
  fifoKept: bsrc.replace(/(\w+)\.closeSync\(errFd\);(\s*)\w+\.closeSync\(inFd\);/, '$1.closeSync(errFd);$2/* the daemon\'s copy of the fifo kept */'),   // the pipe start's (another road closes an inFd too)
  noPidKept: bsrc.replace('for (const fd of [inFd, outFd, errFd])', 'for (const fd of [])'),   // the no-pid road's loop (the spawn's own stdio array is the same three)
  folderWas: (() => {   // ④: the folder server as 2.369.454 had it — the reply's end not heard, an empty file read like any other, a throw at the reader's making not caught (all three edits, or none)
    const a = bsrc.replace(/\n\s*const left = \(\) => rs\.destroy\(\);\s*res\.once\("close", left\);\s*req\.socket\.once\("close", left\);\s*rs\.once\("close", \(\) => req\.socket\.removeListener\("close", left\)\);/, '');
    const b = a.replace(EMPTY_LINE, 'req.method === "HEAD"');
    const c = b.replace(/let rs;\s*try \{\s*rs = ([\w$]+)\.createReadStream\((file\d*), \{ flags: \w+, start, end \}\);\s*\} catch \{\s*cut\d*\(\);\s*return;\s*\}/, 'const rs = $1.createReadStream($2, { start, end });');
    return a !== bsrc && b !== a && c !== b ? c : bsrc;
  })(),
  folderPart: (() => {   // ④: the empty file's own line cut (its reader's making throws, as any end it refuses would), and the line that takes the socket's listener off (both, or none)
    const a = bsrc.replace(EMPTY_LINE, 'req.method === "HEAD"');
    const b = a.replace(/rs\.once\("close", \(\) => req\.socket\.removeListener\("close", left\)\);/, '');
    return a !== bsrc && b !== a ? b : bsrc;
  })(),
  writeSwallowed: (() => { const re = /([\w$]+)\.writeSync\(([\w$]+), String\(process\.pid\)\);/g; return (bsrc.match(re) || []).length === 1 ? bsrc.replace(re, 'try { $1.writeSync($2, String(process.pid)); } catch { }') : bsrc; })(),   // the lock's write (the ONE such write) with its error swallowed
};
ok(!!realVersion && Object.values(muts).every((m) => m !== bsrc), `(the base: the built bundle ${realVersion}, its release keys emptied; ${Object.keys(muts).length} RED copies, each with its edit applied (the folder server's two: all three of its lines, two of them): ${Object.entries(muts).map(([k, m]) => `${k} ${m !== bsrc ? 'applied' : 'NOT APPLIED'}`).join(', ')})`);
const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });   // never the person's HOME
const tok = (p) => [p, '_'].join('') + crypto.randomBytes(12).toString('hex');   // built at run time (no token-shaped literal)
const install = (name, src) => {
  const root = path.join(T, name);
  const inst = path.join(root, realVersion); fs.mkdirSync(inst, { recursive: true });
  fs.writeFileSync(path.join(inst, 'agentd.js'), src);
  fs.symlinkSync(inst, path.join(root, 'current'));
  const state = path.join(root, 'state'); fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const token = tok('vsht');
  fs.writeFileSync(path.join(state, 'token'), token, { mode: 0o600 });
  fs.writeFileSync(path.join(state, 'trusted-keys.json'), SIG.trustText([KROW], { from: 'test', at: 'x' }), { mode: 0o600 });
  const read = (f) => { try { return fs.readFileSync(path.join(state, f), 'utf8'); } catch { return null; } };
  return { name, root, state, token, lock: path.join(state, 'agentd.lock'), log: () => read('agentd.log') || '', lockPid: () => { const t = read('agentd.lock'); return t == null ? null : t.trim(); } };
};
const start = (d, { heard = false } = {}) => {   // `heard` (④): its stderr is kept, and its end read when that is drained
  const c = spawn(process.execPath, [path.join(d.root, 'current', 'agentd.js')], { detached: true, stdio: heard ? ['ignore', 'ignore', 'pipe'] : 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: d.root, VIBESPACE_DEVICE_ROOT: d.root } });
  c.unref(); kids.push(c); d.child = c;
  d.err = ''; if (heard) c.stderr.on('data', (b) => { if (d.err.length < 8192) d.err += b; });
  d.exited = null; c.once(heard ? 'close' : 'exit', (code, sig) => { d.exited = { code, sig }; });
};
const PRLIMIT = (() => { try { execFileSync('prlimit', ['--version'], { stdio: 'ignore', timeout: 5000 }); return true; } catch { return false; } })();
const PROC = process.platform === 'linux' && fs.existsSync('/proc/self/fd');   // ②'s count reads the daemon's own table
// the lock's write REALLY fails: under a file-size limit of 0 the kernel refuses every write to a file (EFBIG; node ignores SIGXFSZ) —
// the lock's open succeeds, its write does not. Its stderr is kept (the refusal's words); its end is read at 'close' (stderr drained)
const startNoWrite = (d) => {
  const c = spawn('prlimit', ['--fsize=0', '--', process.execPath, path.join(d.root, 'current', 'agentd.js')], { detached: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: d.root, VIBESPACE_DEVICE_ROOT: d.root } });
  d.err = ''; c.stderr.on('data', (b) => { if (d.err.length < 8192) d.err += b; });
  c.unref(); kids.push(c); d.child = c;
  d.exited = null; c.once('close', (code, sig) => { d.exited = { code, sig }; });
};
const link = (stream, token) => {
  const inbox = []; let waiters = [];
  const chans = new Map();   // ④: a channel's bytes, for the one who asked it
  const mux = new Mux(stream, { onControl: (m) => { inbox.push(m); waiters = waiters.filter((w) => !w(m)); }, onData: (c, b) => { const f = chans.get(c); if (f) f(b); }, onDead: () => { } });
  const wait = (pred, ms = 10000) => new Promise((res) => {
    const hit = inbox.find(pred); if (hit) { inbox.splice(inbox.indexOf(hit), 1); res(hit); return; }
    const t = setTimeout(() => res({ op: 'TIMEOUT' }), ms);
    waiters.push((m) => { if (!pred(m)) return false; clearTimeout(t); inbox.splice(inbox.indexOf(m), 1); res(m); return true; });
  });
  return { mux, wait, chans, hello: () => { mux.control({ op: 'hello', protoVersion: PROTO_VERSION, hostToken: token }); return wait((m) => m.op === 'hello-ack'); } };
};
const sockOf = (d) => until(() => { try { const p = fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } }, 10000);
const sockLink = async (d) => { const p = await sockOf(d); if (!p) return null; const s = net.connect(p); const okc = await new Promise((r) => { s.once('connect', () => r(true)); s.once('error', () => r(false)); }); if (!okc) return null; const L = link(s, d.token); const ack = await L.hello(); return { L, s, ack, p }; };
const fdsOf = (d) => { try { return fs.readdirSync(`/proc/${d.child.pid}/fd`).length; } catch { return -1; } };

try {
  console.log('— ① A LOCK THAT NAMES NO PROCESS · ② THE PIPE CONVERSATION\'S START — real daemons of the built bundle');
  const aged = (d, text) => { fs.writeFileSync(d.lock, text); const t = new Date(Date.now() - 60000); fs.utimesSync(d.lock, t, t); };
  const E1 = install('empty-aged', bsrc), E2 = install('empty-aged-red', muts.noEmptyStale), E3 = install('empty-fresh', bsrc), E4 = install('word-aged', bsrc);
  const E5 = install('write-fails', bsrc), E6 = install('write-fails-red', muts.writeSwallowed);
  const P1 = install('pipe', bsrc), P2 = install('pipe-fifo-red', muts.fifoKept), P3 = install('pipe-nopid-red', muts.noPidKept);
  const S1 = install('folder', bsrc), S2 = install('folder-red', muts.folderWas), S3 = install('folder-part', muts.folderPart);
  const ahead = (d, text) => { fs.writeFileSync(d.lock, text); const t = new Date(Date.now() + 60000); fs.utimesSync(d.lock, t, t); };   // a slow start cannot age it out
  aged(E1, ''); aged(E2, ''); ahead(E3, ''); aged(E4, 'not-a-pid\n');
  const FOLDERS = PROC ? [S1, S2, S3] : [], PIPES = PROC ? [P1, P2, P3, ...FOLDERS] : [];
  for (const d of [E1, E2, E3, E4, ...PIPES]) start(d, { heard: FOLDERS.includes(d) });
  if (PRLIMIT) { startNoWrite(E5); startNoWrite(E6); }
  const holds = (d) => d.exited === null && d.lockPid() === String(d.child.pid);
  const pl = {};
  await Promise.all([
    until(() => holds(E1) && holds(E4) && E2.exited && E3.exited && (!PRLIMIT || (E5.exited && E6.exited)), 10000),
    ...PIPES.map(async (d) => { pl[d.name] = await sockLink(d); }),
  ]);
  ok(holds(E1) && holds(E4), `① an EMPTY lock, and one naming no number, older than a write's moment: STALE — the agent starts and holds it (pids ${E1.lockPid()}, ${E4.lockPid()})`, { e1: E1.exited, e4: E4.exited, log: E1.log().split('\n').slice(-3) });
  ok(!!E3.exited && E3.exited.code === 3 && E3.lockPid() === '', `① a FRESH empty lock — another agent between its open and its write (its time a minute AHEAD: no slow start ages it out; a clock ahead reads the same) — is refused, exit 3 (${JSON.stringify(E3.exited)}), and left as it is`, E3.exited);
  ok(!!E2.exited && E2.exited.code === 3, `RED: the cure cut ⇒ the aged empty lock refuses the start for good (exit ${E2.exited && E2.exited.code}: «already running (pid ?)»)`, E2.exited);
  if (PRLIMIT) {
    ok(!!E5.exited && E5.exited.code === 3 && /already running \(pid \?/.test(E5.err) && E5.lockPid() === '',
      `① the lock's write REALLY fails (the kernel refuses it: EFBIG under a file-size limit of 0): the agent refuses its OWN empty lock — exit ${E5.exited && E5.exited.code}, «already running (pid ?» — and never runs without it; the empty lock is left (a start past the grace takes it)`, { exited: E5.exited, err: E5.err.slice(0, 300), lock: E5.lockPid() });
    ok(E6.lockPid() === '' && !/already running/.test(E6.err) && !(E6.exited && E6.exited.code === 3),
      `RED: the write's error swallowed ⇒ the start goes PAST the singleton holding an EMPTY lock (${E6.exited ? `exit ${E6.exited.code} at a later write: ${(/\bE[A-Z]{3,}\b/.exec(E6.err) || ['?'])[0]}` : 'still running'})`, { exited: E6.exited, err: E6.err.slice(0, 300) });
  } else console.log('  – ① the lock\'s failed write: SKIPPED BY NAME — no prlimit on this machine (the kernel\'s refusal needs a file-size limit of 0)');
  if (PROC) {
  const up = [P1, P2, P3].every((d) => pl[d.name] && pl[d.name].ack.op === 'hello-ack');
  ok(up, `(② three real daemons answer hello on their sockets — ${realVersion})`, Object.fromEntries(Object.entries(pl).map(([k, v]) => [k, v && v.ack && v.ack.op])));
  const N = 6;   // a start's handles counted at its reply: ONE transient handle (a log append, mkfifo's pipes) may sit in a count — each bound allows it
  // r1558 (red under load, three sightings: «4 descriptors for 6 pipe starts»): A COUNT IS NOT THE FACT. The first form counted the
  // table's growth; under load an unrelated handle open at the base (a log append, a probe's pipes) and gone later lowered it, even
  // with every tail open (its own gate: 4 for 6, no tail missing). So each handle is judged by WHAT IT NAMES, once the fact holds:
  // the daemon's own table (/proc/<pid>/fd, each link read) holds every started conversation's tail (its .out) — bounded, a start
  // whose tail never opened NAMED — and then NOTHING ELSE of a start: no fifo (.in), no .err, no second .out. A handle that names
  // none of them is not this leg's (it can come and go). The REDs leak exactly those names: the fifo kept (one .in a start), the
  // no-pid road's three kept (.in, a second .out, .err a start)
  // r2371 (主开发, «a flapping leg to place»; read over every red of the kit's runs, 11-22): THE COUNT IS READ ONCE IT HAS SETTLED.
  // The reds of this form were two MOMENTS, no handle that stays: (a) the no-pid RED read «17 for 6: at least 18» — the leaked .out
  // answered the tail wait, so one start was counted before its attach's own tail opened; (b) the green read «no-pid: 1 of their
  // three handles left» — the no-pid road closes its three handles BEFORE the reply, then the spawn's async 'error' appends the end
  // sentinel to the .out (appendFileSync: a WRITE handle for a moment), caught by the count. So a .out handle is judged by its MODE
  // too (/proc/<pid>/fdinfo, O_ACCMODE): the tail READS it; a start's tail is open only when a read handle is; a .out it WRITES is
  // left. And the count is read again until it settles, bounded (SETTLE_MS): the green until nothing of a start is left — a handle
  // that STAYS is NAMED when it gives up (its RED: the no-pid closes cut, read with the green's wait) — a RED until three reads agree
  const SETTLE_MS = 5000;
  const modeOf = (pid, fd) => { try { const m = /^flags:\s*([0-7]+)/m.exec(fs.readFileSync(`/proc/${pid}/fdinfo/${fd}`, 'utf8')); return m ? parseInt(m[1], 8) & 3 : -1; } catch { return -1; } };   // O_ACCMODE: 0 reads, 1 writes, 2 both
  const handlesOf = (d, sids) => {
    let dir = path.join(d.state, 'sessions'); try { dir = fs.realpathSync(dir); } catch { }
    const want = new Map(), per = new Map(sids.map((x) => [x, { tail: 0, out: 0, in: 0, err: 0, named: [] }]));
    for (const x of sids) for (const k of ['out', 'in', 'err']) want.set(path.join(dir, `${x}.${k}`), [x, k]);
    try {
      for (const fd of fs.readdirSync(`/proc/${d.child.pid}/fd`)) {
        let l = null; try { l = fs.readlinkSync(`/proc/${d.child.pid}/fd/${fd}`); } catch { }
        const w = l && want.get(l); if (!w) continue;
        const c = per.get(w[0]), mode = w[1] === 'out' ? modeOf(d.child.pid, fd) : null;
        if (w[1] === 'out' && mode === 0 && c.tail === 0) { c.tail++; continue; }   // ITS tail (one read handle); a second one is left
        c[w[1]]++; c.named.push(`${w[0]}.${w[1]}${w[1] === 'out' ? (mode === 0 ? ' (a second tail)' : ' (written)') : ''} fd ${fd}`);
      }
    } catch { }
    return per;
  };
  const leftOf = (h) => [...h.values()].reduce((n, c) => n + c.out + c.in + c.err, 0);
  const shape = (h) => JSON.stringify([...h.values()].map((c) => [c.tail, c.out, c.in, c.err]));
  /** the count settled: every tail open (10 s), then the green (`clean`) until nothing of a start is left, a RED until three reads
   *  agree — bounded by `bound`; → the reading, `gaveUp` when the bound ran out, the handles still open NAMED */
  const settle = async (d, sids, { clean = false, bound = SETTLE_MS } = {}) => {
    let h = handlesOf(d, sids); const tailless = () => sids.filter((x) => h.get(x).tail < 1);
    for (const tEnd = Date.now() + 10000; tailless().length && Date.now() < tEnd;) { await sleep(25); h = handlesOf(d, sids); }
    let same = 0, prev = shape(h), gaveUp = false;
    for (const tEnd = Date.now() + bound; !(clean ? leftOf(h) === 0 : same >= 2);) {
      if (Date.now() >= tEnd) { gaveUp = true; break; }
      await sleep(40); h = handlesOf(d, sids);
      const now = shape(h); same = now === prev ? same + 1 : 0; prev = now;
    }
    return { h, unopened: tailless(), extra: leftOf(h), named: [...h.values()].flatMap((c) => c.named), gaveUp };
  };
  const opens = async (d, how, o = {}) => {
    const L = pl[d.name] && pl[d.name].L; if (!L) return { delta: null, extra: null, named: [] };
    const base = fdsOf(d), pids = [], sids = [];
    for (let i = 0; i < N; i++) {
      const chan = (how === 'fresh' ? 200 : 300) + i, sid = `dbt-${how}-${i}`; sids.push(sid);
      const spec = how === 'fresh' ? { cmd: process.execPath, args: ['-e', 'setTimeout(() => { }, 30000)'] } : { cmd: path.join(T, 'no-such-program'), args: [] };
      L.mux.control({ op: 'open-pipe-session', chan, sid, ...spec, cwd: T, env: {} });
      const m = await L.wait((x) => (x.op === 'pipe-session-open' || x.op === 'session-error') && x.chan === chan, 8000);
      pids.push(m.op === 'pipe-session-open' ? m.pid : m.op);
      if (Number.isInteger(m.pid) && m.pid > 1) { const id = idOf(m.pid); if (id) started.push(id); }   // its identity while it lives
    }
    const st = await settle(d, sids, o);
    return { delta: fdsOf(d) - base, pids, sids, unopened: st.unopened, extra: st.extra, named: st.named, gaveUp: st.gaveUp, per: Object.fromEntries(sids.map((x) => [x, st.h.get(x)])) };
  };
  const g = {}, r1 = {}, r2 = {};
  for (const how of ['fresh', 'nopid']) { g[how] = await opens(P1, how, { clean: true }); r1[how] = await opens(P2, how); r2[how] = await opens(P3, how); }
  const namedOf = (x) => (x.named && x.named.length ? `: ${x.named.join(', ')}` : '');
  const never = [...(g.fresh.unopened || []), ...(g.nopid.unopened || [])];
  ok(up && !never.length && g.fresh.extra === 0 && g.fresh.pids.every((p) => Number.isInteger(p) && p > 1) && g.nopid.extra === 0 && g.nopid.pids.every((p) => p === null),
    `② ${N} pipe conversations started: each holds its tail (its .out, READ) and NOTHING ELSE of its start — no fifo, no .err, no .out it writes, no second tail (${g.fresh.extra} left${namedOf(g.fresh)}; the table grew by ${g.fresh.delta}, a handle that names none of them not judged); ${N} starts that never got a pid: ${g.nopid.extra} of their three handles left${namedOf(g.nopid)}${never.length ? ` — NEVER OPENED in 10 s: ${never.join(', ')}` : ''}${g.fresh.gaveUp || g.nopid.gaveUp ? ` — the count did not settle in ${SETTLE_MS / 1000} s` : ' (the count read once settled)'}`, { g });
  ok(r1.fresh.extra >= N, `RED: the fifo's close cut ⇒ its .in left a start (${r1.fresh.extra} for ${N}: at least ${N})`, r1);
  ok(r2.nopid.extra >= 3 * N, `RED: the no-pid road's closes cut ⇒ three handles left a start (${r2.nopid.extra} for ${N}: at least ${3 * N}; each start counted once its own tail is open)`, r2);
  const stay = r2.nopid.sids ? await settle(P3, r2.nopid.sids, { clean: true, bound: 1000 }) : { gaveUp: false, extra: 0, named: [] };
  ok(stay.gaveUp && stay.extra >= 3 * N && stay.named.length === stay.extra && stay.named.some((x) => /\.in fd /.test(x)) && stay.named.some((x) => /\.err fd /.test(x)) && stay.named.some((x) => /\.out \(written\) fd /.test(x)),
    `RED: handles that STAY (the no-pid road's closes cut), read with the green's own wait: it gives up at its bound (1 s here) and NAMES each one (${stay.named.length}): ${stay.named.slice(0, 3).join(', ')} …`, stay);
  } else console.log(`  – ② SKIPPED BY NAME: the descriptor count reads /proc/<pid>/fd — this machine (${process.platform}) has none`);

  console.log('— ④ A REQUEST ENDED IN THE MIDDLE — the folder server of three real daemons, each file read in the daemon\'s own table');
  if (PROC) {
    const M = 8, share = fs.realpathSync(fs.mkdtempSync(path.join(T, 'share-'))), big = path.join(share, 'big.bin'), small = path.join(share, 'small.txt');
    fs.writeFileSync(path.join(share, 'empty.txt'), '');
    fs.writeFileSync(big, ''); fs.truncateSync(big, 64 * 1024 * 1024);   // a hole: its size, no bytes on the disk — far past the channel's window, so a request nobody credits stands in the middle
    const LAST = 'a file read to its end\n'; fs.writeFileSync(small, LAST);
    /** the daemon's own table: how many handles name a shared file, how many are sockets (null: no table) */
    const tableOf = (d) => {
      const n = { files: 0, sockets: 0 };
      let fds; try { fds = fs.readdirSync(`/proc/${d.child.pid}/fd`); } catch { return null; }
      for (const fd of fds) { let l = ''; try { l = fs.readlinkSync(`/proc/${d.child.pid}/fd/${fd}`); } catch { } if (l === big || l === small) n.files++; else if (l.startsWith('socket:')) n.sockets++; }
      return n;
    };
    const filesOf = (d) => { const n = tableOf(d); return n ? n.files : -1; };
    const WARNS = /\d+ close listeners added to \[Socket\]/;   // Node's own word past ten on one emitter
    const run = async (d) => {
      const L = pl[d.name] && pl[d.name].L; if (!L) return { why: 'no link' };
      L.mux.control({ op: 'serve-folder', id: 40, path: share, by: 'system:test' });
      const sf = await L.wait((m) => m.op === 'serve-folder-result' && m.id === 40);
      if (!(sf.port > 0)) return { why: sf };
      /** one request through the link's own tunnel (what a mount's bridge does); → its bytes as they came */
      const words = (name, { range = '', method = 'GET', keep = false } = {}) => Buffer.from(`${method} /${name} HTTP/1.1\r\nHost: 127.0.0.1\r\n${range ? `Range: ${range}\r\n` : ''}${keep ? '' : 'Connection: close\r\n'}\r\n`);
      const ask = async (chan, name, o = {}) => {
        const a = { chan, got: '', open: null };
        L.chans.set(chan, (b) => { if (a.got.length < 4096) a.got += b.toString('latin1'); });
        L.mux.control({ op: 'tcp-connect', id: chan, chan, port: sf.port });
        a.open = await L.wait((m) => m.op === 'tcp-open' && m.chan === chan);
        for (let i = 0; i < (o.times || 1); i++) L.mux.data(chan, words(name, o));
        return a;
      };
      const ended = async (chan, name, o) => { const a = await ask(chan, name, o); a.end = (await L.wait((m) => m.op === 'tcp-close' && m.chan === chan)).op; return a; };
      const whole = async (chan) => { const a = await ended(chan, 'small.txt'); return a.end === 'tcp-close' && /^HTTP\/1\.1 200 /.test(a.got) && a.got.endsWith(LAST); };
      /** twelve small files, one after another, over ONE connection that is kept → how many came whole */
      const oneByOne = async (chan) => { const o = { keep: true }, a = await ask(chan, 'small.txt', o); let n = 0; for (;;) { if (!(await until(() => a.got.endsWith(LAST), 5000, 5)) || ++n === 12) break; a.got = ''; L.mux.data(chan, words('small.txt', o)); } L.mux.closeChan(chan); return n; };
      if (d === S3) { const kept = await oneByOne(400), warned = !!(await until(() => WARNS.test(d.err), 5000)), e = await ended(422, 'empty.txt'); return { kept, warned, empty: e.got, end: e.end, again: await whole(423), exited: d.exited }; }
      const first = await whole(400), afterWhole = await until(() => filesOf(d) === 0, 5000);
      const base = tableOf(d), held = [];
      for (let i = 0; i < M; i++) held.push(await ask(401 + i, 'big.bin', { range: i % 2 ? `bytes=${i * 1048576}-` : '' }));   // half whole, half from a place in the file (a mount's read)
      const began = await until(() => held.every((a) => /^HTTP\/1\.1 20[06] /.test(a.got)) && filesOf(d) >= M, 10000);
      const during = filesOf(d);
      for (const a of held) L.mux.closeChan(a.chan);   // the one who asked leaves: the channel's close, as a mount's bridge sends it
      const left = await until(() => { const n = tableOf(d); return !!n && n.sockets <= base.sockets; }, 10000);   // the agent let both ends of each go: the ends have ARRIVED
      const clean = await until(() => filesOf(d) === 0, d === S1 ? 5000 : 500);
      const r = { first, afterWhole: !!afterWhole, base, began: !!began, during, left: !!left, clean: !!clean, after: filesOf(d), again: await whole(420) };
      const two = await ask(421, 'big.bin', { times: 2, keep: true });   // two requests at once on one connection: the second waits its turn behind the first
      r.queued = !!(await until(() => filesOf(d) === r.after + 2, 5000));
      L.mux.closeChan(two.chan);
      if (d === S1) r.queuedLeft = (await until(() => filesOf(d) === 0, 5000)) ? 0 : filesOf(d);
      else { await until(() => { const n = tableOf(d); return !!n && n.sockets <= base.sockets; }, 10000); r.queuedLeft = filesOf(d); }
      if (d === S1) { r.kept = await oneByOne(430); r.emptyFrom = (await ended(431, 'empty.txt', { range: 'bytes=0-' })).got.split('\r\n')[0]; r.emptyHead = (await ended(432, 'empty.txt', { method: 'HEAD' })).got.split('\r\n')[0]; }
      const e = await ask(422, 'empty.txt');
      if (d === S1) await L.wait((m) => m.op === 'tcp-close' && m.chan === 422); else await until(() => d.exited, 5000);
      r.warned = WARNS.test(d.err); r.threw = (/\bERR_[A-Z_]+/.exec(d.err) || [null])[0];
      return { ...r, empty: e.got.split('\r\n')[0], emptyLength: (/\r\nContent-Length: (\d+)/i.exec(e.got) || [])[1], exited: d.exited };
    };
    const [g4, r4, p4] = await Promise.all([run(S1), run(S2), run(S3)]);
    ok(g4.first === true && g4.afterWhole === true && r4.first === true && r4.afterWhole === true, '(④ a file read to its end leaves none open, with the cure and without)', { g4, r4 });
    ok(g4.began === true && g4.during === M && g4.left === true && g4.clean === true && g4.after === 0 && g4.again === true,
      `④ ${M} requests held in the middle (${g4.during} handles on the shared file), each ended by the one who asked: ${g4.after} left open once their connections are gone, and the next file is served whole`, g4);
    ok(g4.queued === true && g4.queuedLeft === 0, `④ …and two requests sent at once on one connection, the second still waiting its turn when it ends: ${g4.queuedLeft} left open`, g4);
    ok(g4.empty === 'HTTP/1.1 200 OK' && g4.emptyLength === '0' && g4.exited === null, '④ an EMPTY file is answered, no byte in it, and the agent goes on', g4);
    ok(g4.emptyFrom === 'HTTP/1.1 416 Range Not Satisfiable' && g4.emptyHead === 'HTTP/1.1 200 OK', '④ …asked from its first byte on it is refused (416), and a HEAD of it is answered', g4);
    ok(g4.kept === 12 && g4.warned === false, '④ twelve small files, one after another over one kept connection: all whole, and Node warns of no listeners piling up on it', g4);
    ok(p4.kept === 12 && p4.warned === true, 'RED (the socket\'s listener left on): the same twelve ⇒ Node\'s warning', p4);
    ok(p4.empty === '' && p4.end === 'tcp-close' && p4.exited === null && p4.again === true, '④ a reader that CANNOT BE MADE (the empty file\'s own line cut: its making throws): that connection ends, the agent goes on and serves the next file', p4);
    ok(r4.began === true && r4.during === M && r4.left === true && r4.clean === false && r4.after === M && r4.again === true,
      `RED (the release's folder server): every one of them stays open (${r4.after} for ${M}), its connection long gone`, r4);
    ok(r4.queued === true && r4.queuedLeft === r4.after + 2, `RED (the same): both of the two stay too (${r4.queuedLeft - r4.after}); that the second one needs the SOCKET heard is Node 22's alone (this is ${process.version})`, r4);
    ok(!!r4.exited && r4.exited.code === 1 && r4.threw === 'ERR_OUT_OF_RANGE' && r4.empty === '', `RED (the same): one request for an EMPTY file ends the agent by that throw (${r4.threw}, exit ${r4.exited && r4.exited.code})`, r4);
  } else console.log(`  – ④ SKIPPED BY NAME: the count reads /proc/<pid>/fd — this machine (${process.platform}) has none`);

  console.log('— ③ THE PID-0 KILL LAW IN THE STREAM MODULES (by line)');
  {
    const FILES = ['src/agentd/stream-screen.js', 'src/agentd/stream-window-source.js', 'src/agentd/stream-mac.js', 'src/desktop-sound.js'];
    // THE FOLD (B-147f's five, B-27e8's three): each kill of a start that may have failed carries a real pid beside it (or on the line above)
    const FOLD = [
      ['src/agentd/stream-screen.js', 'const finish = (r) =>', 'ffmpeg()\'s finish: a start with no pid'],
      ['src/agentd/stream-screen.js', 'const end = (c) =>', 'the stream\'s ends'],
      ['src/agentd/stream-window-source.js', 'const kill = (c) =>', 'the window source\'s kill'],
      ['src/agentd/stream-mac.js', 'if (child && child.exitCode == null && child.pid > 0)', 'the mac stream\'s finish'],
      ['src/desktop-sound.js', 'for (const c of [r.helper, r.enc])', 'desktop-sound endRun (its guard opens the loop)'],
      ['src/agentd/stream-mac.js', 'if (c) setTimeout(() => { if (c.exitCode == null && c.signalCode == null && c.pid > 0)', 'the mac stream\'s stop (B-27e8)'],
      ['src/agentd/stream-mac.js', 'if (c.signalCode == null && c.pid > 0) { try { c.kill(); }', 'the mac stream\'s start bound (B-27e8)'],
      ['src/agentd/stream-mac.js', 'if (old.exitCode == null && old.signalCode == null && old.pid > 0)', 'the mac sound\'s relaunch (B-27e8)'],
    ];
    const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, '')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    const census = (files) => {
      const unguarded = [], foldOff = [];
      for (const [f, t] of files) {
        const L = strip(t).split('\n');
        L.forEach((ln, i) => { if (/\bprocess\.kill\(/.test(ln) && !/pid > 0/.test(ln) && !/pid > 0/.test(L[i - 1] || '')) unguarded.push(`${f}:${i + 1}`); });
        for (const [ff, needle] of FOLD) if (ff === f) {
          const i = L.findIndex((ln) => ln.includes(needle));
          const near = i >= 0 ? L.slice(i, i + 3).join('\n') : '';
          if (i < 0 || !/pid > 0/.test(near)) foldOff.push(`${f} «${needle}»`);
        }
      }
      return { unguarded, foldOff };
    };
    const tree = FILES.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]);
    const cg = census(tree);
    const cut = tree.map(([f, t]) => [f, f === 'src/agentd/stream-window-source.js' ? t.replace('if (c && c.exitCode == null && !c.killed && c.pid > 0) {', 'if (c && c.exitCode == null && !c.killed) {') : t]);
    const cr = census([...cut, ['src/planted-kill.js', 'function end(c) {\n  process.kill(c.pid, 0);\n}\n']]);
    ok(!cg.unguarded.length && !cg.foldOff.length, `every process.kill in the four stream modules is guarded by a real pid, and the fold's ${FOLD.length} sites keep \`pid > 0\` beside their kill (${cg.unguarded.join(', ') || 'none unguarded'}; ${cg.foldOff.join(', ') || 'none off'}) — their ends are DRIVEN by test-agentd-stream-ends here, and on a hosted Mac and Windows machine by .github/workflows/agentd-stream-ends.yml`, cg);
    ok(cr.foldOff.length === 1 && /stream-window-source/.test(cr.foldOff[0]) && cr.unguarded.join() === 'src/planted-kill.js:2', `CONTROL: a guard removed in a copy, and a planted unguarded kill, are named (${[...cr.foldOff, ...cr.unguarded].join(', ')})`, cr);
  }
} catch (e) { fail++; console.error('  ✗ threw: ' + ((e && e.stack) || e)); }
finally {
  endKids('SIGTERM');
  await until(() => kids.every((c) => c.exitCode !== null || c.signalCode !== null), 5000);
  endKids('SIGKILL'); endStarted();
  try { endDaemonsAndWait(T); } catch { }   // by their birth records, while the root still holds them
  try { fs.rmSync(T, { recursive: true, force: true }); } catch { }
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
