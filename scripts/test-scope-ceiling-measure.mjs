#!/usr/bin/env node
// test-scope-ceiling-measure — A MEASUREMENT (row B-0bb2, its THIRD measure M3; lane bl-tests-a, 主开发 r10596 / r10597): what the
// host's own service manager and kernel do when ONE process of a conversation's scope passes the scope's memory ceiling — on
// STAND-INS ONLY (no agent CLI, no hub, no browser). Lane bl-accounts keeps the design (a scope for each conversation, a ceiling by
// the owner's choice); its measure (scripts/test-session-groups-measure.mjs) read M0 to M2, and its M3 DID NOT FORM: that scene
// placed 224 MB (a 96 MB parent, eight 16 MB workers) under a 256 MB ceiling, and every count read nought.
// THE CROSSING HERE IS PLACED, NEVER LOADED: a transient scope of this run's own user (MemoryMax=48M, MemorySwapMax=0) holds a small
// sh PARENT (a conversation's stand-in), two SIBLINGS holding 2 MB each (python3 -S, their pages touched) and, on the scene's word,
// ONE RUNAWAY that touches 4 MB more every 100 ms up to 64 MB: past the ceiling by its own growth alone. Before the runaway starts,
// the ceiling is read back off the kernel (memory.max, memory.swap.max) and the scope's baseline off memory.current: it must sit at
// or below half the ceiling, else the scene says NOT FORMED by name. Every process there carries the user manager's own kill score,
// so the kernel's pick is by size: the runaway.
// WHO STARTS THE SCOPE: this measure's own process sits in the test kit's SYSTEM unit, and the user manager cannot move a process
// out of it into a scope of its own (a cgroup move needs write access at the two groups' common ancestor: the root). So each scope
// is started the way a hub starts a conversation's: by a STARTER, a transient service of the user manager (systemd-run, no unit
// file), whose one command is the scope's own systemd-run --scope line; the scope's parent is that command's own process.
// THREE SCOPES, ONE A POLICY: OOMPolicy=continue, the manager's DEFAULT (no policy given; read back), and OOMPolicy=kill (the whole
// group handed to the kernel). For each, as its own lines: WHAT IS ENDED (the scope's processes before, and which of them live
// after), IS THE REST ALIVE (the parent and the two siblings ANSWER a fresh question through the scene's folder), and CAN THE COUNT
// STILL BE READ BY A LATER READER (the scope's memory.events with its kill count, still there or gone with the scope, and what the
// manager itself still says of the unit at +1 s, +10 s and +30 s). Under the policy that keeps the scope, a SECOND runaway after
// the first was ended (the one more stand-in): does the count go to two, and does the rest still live.
// WHAT IS READ: the kernel's own counts for the scope's group (memory.events oom / oom_kill / oom_group_kill, memory.events.local,
// memory.peak, memory.current, memory.max, memory.oom.group), the slice above it (its memory.events: a count that moves, whose it
// does not say), and the manager's own reading of the unit (systemctl --user show: every property it names whose name holds OOM,
// Memory peaks and current, Result, the states) — each read IN the loop that waits for the crossing, at its first count: a
// stopped scope's group is gone after. A file gone is said with its code.
// THE KILL LAW (主开发 r10271 / r10597): the crossing is the KERNEL's; this file sends no signal to make it. Its signals are its end
// and the law's own leg, every one through ONE guarded helper (signalIn): the pid a whole number above 1, never this measure; its
// IDENTITY read first (the pid and its start time), then the cgroup.procs of a unit THIS RUN made (its group named by the unit's own
// tagged name) read with that number in it, then the signal to that identity (scripts/lib/ends-by-identity.mjs endId: the start
// time read again at the signal) — never a bare number handed to the kernel. M0, before any scene, hands it 0, an empty string,
// this measure, a pid outside the unit, malformed pids (each refused, nothing signalled) and one lawful SIGTERM as the control; a
// failed M0 = no scene runs and nothing signals. THE ONE ROAD OUTSIDE signalIn: a child of this run that outlasts its own time
// bound (a systemctl or systemd-run ask, a python3 version read) is ended by the runtime itself — its own unreaped child, nothing
// else. The stand-ins signal nothing: each watches THIS measure by its pid AND its start time, and ends by itself once it is gone.
// NO UNIT FILE: every unit here is TRANSIENT (the manager keeps it in its own runtime folder); nothing is written under a real
// home: the manager is named by XDG_RUNTIME_DIR=/run/user/<uid> and its bus there, and every process started here is handed a home
// in the scene's own folder. At every exit each unit is stopped BY ITS OWN TAGGED NAME, what its group still holds is SIGKILLed
// through the law, it is reset, and the scene folder this run made is removed. AT A SIGNAL the stops are ASKED, not waited for (the
// kit's hard signal follows its first by ten seconds): what is then left is the run's own tagged units, ended by their manager.
// REFUSED BEFORE ANYTHING IS MADE, each NOT FORMED by name (主开发 r10609 F7 / F5): a run as root; a user manager that holds a hub's
// own unit (vibespace.service: this measure never runs beside a person's hub); a scene folder or a unit of this run's tag that
// already stands; and a user manager whose own unit, read off the SYSTEM manager, would not CONTINUE at a kill below it (the
// kernel counts a kill in every group above the scope).
// THE ONLY MANAGER AND KERNEL MEASURED are named in the print's first line; nothing here speaks for another (below 253 a scope has
// no OOMPolicy: said, not measured). Load: the scope at most at its 48 MB ceiling (the runaway stops at its own 64 MB figure), plus
// the run's own processes (this node measure, the starter's sh, four python3 interpreters); a few small processes; no busy loop.
// Exits 1 BY DESIGN: the test kit returns a red suite's log only (the MEASURE lines are the result). ci.mjs EXCLUDED names it.
// Run: tb gate <worktree> --one test-scope-ceiling-measure — on machine 1 (a pod has no systemd), alone.
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { idOf, endId } from './lib/ends-by-identity.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require(path.join(REPO, 'src/fixture-guard.js'));

const TAG = `b0bb2c${process.pid}`;
const SCENE = path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}${TAG}`), PROG = path.join(SCENE, 'prog'), OWN_HOME = path.join(SCENE, 'home');
const UID = process.getuid(), RUN = `/run/user/${UID}`, SUITE = process.pid, SUITE_START = String((idOf(SUITE) || {}).starttime ?? '');
// THE PLACEMENT (MB): the runaway alone passes the ceiling; the baseline must sit at or below half of it
const CEIL_MB = 48, SIB_MB = 2, STEP_MB = 4, RUNAWAY_MB = 64, STEP_MS = 100, BASE_MAX_MB = CEIL_MB / 2;
// THE NAMED WAITS (ms)
const READY_WAIT_MS = 15000, CROSS_WAIT_MS = 20000, CROSS_LOOK_MS = 25, ANSWER_WAIT_MS = 5000, LATER_READS_MS = [1000, 10000, 30000];
const head = (s) => console.log(s);
const say = (s) => console.log('  ' + s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms, step = 100) { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }
const SEARCH = [...String(process.env.PATH || '').split(':'), '/usr/local/bin', '/usr/bin', '/bin'].filter(Boolean);
const onPath = (cmd) => { for (const d of SEARCH) { const p = path.join(d, cmd); try { fs.accessSync(p, fs.constants.X_OK); return p; } catch { } } return null; };
const CTL = onPath('systemctl'), SRUN = onPath('systemd-run'), PY = onPath('python3'), SH = onPath('sh') || '/bin/sh', SLEEP = onPath('sleep') || '/bin/sleep';
// the user manager's address: its runtime folder and its bus there (the kit's scratch env carries none of the caller's); a home of the scene's own
const BUS = fs.existsSync(path.join(RUN, 'bus')) ? `unix:path=${RUN}/bus` : '';
const MGR = { PATH: SEARCH.join(':'), HOME: OWN_HOME, LANG: 'C.UTF-8', XDG_RUNTIME_DIR: RUN, ...(BUS ? { DBUS_SESSION_BUS_ADDRESS: BUS } : {}) };
const ctl = (args, timeout = 20000) => {
  const r = spawnSync(CTL, ['--user', ...args], { env: MGR, encoding: 'utf8', timeout });
  return { ok: r.status === 0, out: String(r.stdout || '').trim(), err: (String(r.stderr || '').trim().split('\n').pop() || (r.error ? r.error.code : '')).slice(0, 300) };
};
const show = (unit, props) => {
  const o = {};
  for (const l of ctl(['show', ...(unit ? [unit] : []), ...props.flatMap((p) => ['-p', p])]).out.split('\n')) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1); }
  return o;
};
/** what the manager itself says of a unit: its states, its Result, and EVERY property it names whose name holds OOM or a memory peak */
const MGR_SAYS_RE = /^(?:LoadState|ActiveState|SubState|Result|[A-Za-z]*OOM[A-Za-z]*|MemoryCurrent|MemoryPeak|MemorySwapPeak|MemoryMax|MemorySwapMax)$/;
const mgrSays = (unit) => { const r = ctl(['show', unit]); if (!r.ok) return `unread (${r.err})`; return r.out.split('\n').filter((l) => MGR_SAYS_RE.test(l.split('=')[0])).join(' ') || '(nothing named)'; };
// a probe, never a signal: whether /proc holds the pid as a live process (a zombie is not live)
const stateOf = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const i = s.lastIndexOf(')'); return s.slice(i + 2, i + 3); } catch { return ''; } };
const alive = (pid) => Number.isInteger(pid) && pid > 1 && !!stateOf(pid) && stateOf(pid) !== 'Z';
const adjOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/oom_score_adj`, 'utf8').trim(); } catch { return 'gone'; } };
const cgOf = (unit) => show(unit, ['ControlGroup']).ControlGroup || '';
const cgFile = (cg, f) => { if (!cg) return 'unread (no group named)'; try { return fs.readFileSync(`/sys/fs/cgroup${cg}/${f}`, 'utf8').trim().replace(/\n/g, ', '); } catch (e) { return `unread (${e.code})`; } };
const procsOf = (cg) => { if (!cg) return null; try { return fs.readFileSync(`/sys/fs/cgroup${cg}/cgroup.procs`, 'utf8').split('\n').filter((l) => /^\d+$/.test(l)).map(Number); } catch { return null; } };
const countOf = (events, key) => { const m = new RegExp(`(?:^|, )${key} (\\d+)`).exec(events || ''); return m ? Number(m[1]) : null; };
const mbOf = (bytes) => (/^\d+$/.test(String(bytes)) ? (Number(bytes) / 1048576).toFixed(1) : '?');
const readNum = (f) => { try { return Number(fs.readFileSync(f, 'utf8').trim()) || 0; } catch { return 0; } };

// ── what this run made, and its end at every exit ──
const UNITS = [];
// THE KILL LAW (主开发 r10271 / r10597): EVERY signal this file sends goes through signalIn. The pid is a whole number above 1, is not
// this measure, and is found in the cgroup.procs of a unit THIS RUN made (named by its own tag), that group read in the same breath
// as the signal; then it is signalled BY ITS IDENTITY (the start time read again at the signal). Else nothing is signalled and the
// refusal is returned by name. The law's own leg (M0) runs BEFORE any scene; if it fails, nothing in this run signals again.
let LAW_BROKEN = false;
/** the pid's own shape: a whole number above 1, never this measure (PURE) */
function pidOf(pid) {
  const n = typeof pid === 'number' ? pid : /^[0-9]+$/.test(String(pid ?? '')) ? Number(pid) : NaN;
  if (!Number.isInteger(n) || n <= 1) return { n, why: `the pid «${pid}» is not a whole number above 1` };
  if (n === SUITE) return { n, why: 'the pid is this measure itself' };
  return { n, why: '' };
}
/** `knownCg` = the unit's group as read before a stop (a stopped unit may no longer name it): it only LOCATES the group — it must
 *  end in the unit's own name — and the group's processes are read NOW → '' or the refusal */
function groupHolds(unit, n, knownCg = '') {
  if (!UNITS.includes(unit)) return `${unit} is not a unit this run made`;
  const cg = cgOf(unit) || knownCg;
  if (!cg || !cg.endsWith('/' + unit)) return `${unit}'s own control group was not read («${cg}»)`;
  const procs = procsOf(cg);
  return procs && procs.includes(n) ? '' : `pid ${n} is not in ${unit}'s own control group`;
}
function killVerdict(unit, pid, knownCg = '') { const p = pidOf(pid); return p.why ? p : { n: p.n, why: groupHolds(unit, p.n, knownCg) }; }
function signalIn(unit, pid, sig, knownCg = '') {
  if (LAW_BROKEN) return 'the kill law\'s leg failed in this run: nothing is signalled';
  const p = pidOf(pid);
  if (p.why) return p.why;
  const id = idOf(p.n);   // FIRST its identity (the pid and its start time) ...
  if (!id) return `pid ${p.n} is gone`;
  const g = groupHolds(unit, p.n, knownCg);   // ... THEN its unit's own group, read now with that number in it ...
  if (g) return g;
  const r = endId(id, sig);   // ... THEN the signal to that identity: its start time read AGAIN at the signal
  return r.ok ? '' : `not signalled (${r.why || 'its identity changed'})`;
}
let cleaned = false, MADE_SCENE = false;
/** the end: each unit of this run stopped BY ITS OWN TAGGED NAME (at a signal ASKED, not waited for), what its group still holds
 *  SIGKILLed through the law, the unit reset; the scene folder removed only when THIS run made it */
function cleanup(atSignal = false) {
  if (cleaned) return; cleaned = true;
  if (CTL) {
    for (const u of [...UNITS].reverse()) {
      const cg = cgOf(u);
      ctl(atSignal ? ['stop', '--no-block', u] : ['stop', u], atSignal ? 3000 : 20000);
      for (const p of procsOf(cg) || []) signalIn(u, p, 'SIGKILL', cg);   // what its own group still holds: through the law
      ctl(['reset-failed', u], atSignal ? 3000 : 20000);
    }
  }
  if (MADE_SCENE) { try { fs.rmSync(SCENE, { recursive: true, force: true }); } catch { } }
}
process.on('exit', () => cleanup(false));
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(true); process.exit(130); });

// ── the stand-ins (written into the scene); none signals anything, each ends by itself once this measure is gone ──
const PARENT_SH = [
  '# a CONVERSATION\'s STAND-IN (the scope\'s parent): starts two SIBLINGS (each holding <sib> MB) and, on the scene\'s word (a file',
  '# go1 / go2 in its folder), a RUNAWAY; it answers every fresh question (the file ask) in its own answer file',
  'D=$1; P=$2; PY=$3; SUITE=$4; SST=$5; SIB=$6; STEP=$7; TOP=$8; MS=$9',
  '# the measure lives while ITS pid holds ITS start time (field 22 of its stat; the 20th after the name\'s closing bracket)',
  'measure_lives() { [ "$(sed \'s/.*) //\' "/proc/$SUITE/stat" 2>/dev/null | cut -d\' \' -f20)" = "$SST" ]; }',
  '"$PY" -S "$P/holder.py" "$SIB" "$SUITE" "$SST" "$D" sib1 &',
  '"$PY" -S "$P/holder.py" "$SIB" "$SUITE" "$SST" "$D" sib2 &',
  'echo $$ > "$D/parent.pid.tmp" && mv "$D/parent.pid.tmp" "$D/parent.pid"',
  'last=; n=1',
  'while measure_lives; do',
  '  if [ $n -le 2 ] && [ -e "$D/go$n" ]; then "$PY" -S "$P/runaway.py" "$STEP" "$TOP" "$MS" "$SUITE" "$SST" "$D/runaway$n.log" & echo $! > "$D/runaway$n.pid"; n=$((n+1)); fi',
  '  if [ -e "$D/ask" ]; then q=$(cat "$D/ask"); if [ "$q" != "$last" ]; then echo "$q $$" > "$D/parent.ans.tmp" && mv "$D/parent.ans.tmp" "$D/parent.ans"; last=$q; fi; fi',
  '  sleep 0.1',
  'done',
  '',
].join('\n');
const HOLDER_PY = [
  '# a SIBLING STAND-IN (the conversation\'s other process): holds <mb> MB (its pages touched) and answers every fresh question',
  'import os, sys, time',
  'mb, suite, sst, d, name = int(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5]',
  'def measure_lives():',
  '    try:',
  "        with open('/proc/%s/stat' % suite) as h: s = h.read()",
  '    except OSError:',
  '        return False',
  "    return s[s.rindex(')') + 2:].split()[19] == sst",
  "held = b'\\x01' * (mb << 20)",
  'def put(f, s):',
  "    t = os.path.join(d, f + '.tmp')",
  "    with open(t, 'w') as h: h.write(s)",
  '    os.replace(t, os.path.join(d, f))',
  "put(name + '.pid', str(os.getpid()))",
  'last = None',
  'while measure_lives():',
  '    try:',
  "        with open(os.path.join(d, 'ask')) as h: q = h.read().strip()",
  '    except OSError:',
  '        q = None',
  '    if q and q != last:',
  "        put(name + '.ans', q + ' ' + str(os.getpid())); last = q",
  '    time.sleep(0.1)',
  '',
].join('\n');
const RUNAWAY_PY = [
  '# the RUNAWAY STAND-IN: touches <step> MB more every <ms> ms up to <top> MB, writing each step; then holds',
  'import os, sys, time',
  'step, top, ms, suite, sst, log = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5], sys.argv[6]',
  'def measure_lives():',
  '    try:',
  "        with open('/proc/%s/stat' % suite) as h: s = h.read()",
  '    except OSError:',
  '        return False',
  "    return s[s.rindex(')') + 2:].split()[19] == sst",
  'held, mb = [], 0',
  'while mb < top and measure_lives():',
  "    held.append(b'\\x01' * (step << 20)); mb += step",
  "    with open(log, 'a') as h: h.write('%d %d\\n' % (os.getpid(), mb))",
  '    time.sleep(ms / 1000.0)',
  'while measure_lives():',
  '    time.sleep(1)',
  '',
].join('\n');
// the STARTER (a hub's stand-in, a transient service of the user manager): its one command is the scope's own line, and it waits
const STARTER_SH = ['# the STARTER: runs the scope\'s own systemd-run --scope line (its errors to a file of the scene) and waits for it', 'SRUN=$1; ERR=$2; shift 2', '"$SRUN" --user --scope --quiet "$@" 2>>"$ERR"', ''].join('\n');
const prog = (n) => path.join(PROG, n);
const SETENV = Object.entries(MGR).map(([k, v]) => `--setenv=${k}=${v}`);

// ── THE MANAGER, read first: the print's first line names the only manager and kernel measured ──
const misses = [];
let VERSION = 0, VSTR = '', DEFAULT_OOM = '', MGR_CG = '', CONTROLLERS = '';
if (process.platform !== 'linux') misses.push('not Linux');
else if (!CTL || !SRUN) misses.push(`no ${!CTL ? 'systemctl' : 'systemd-run'} on PATH`);
else if (!PY) misses.push('no python3 on PATH (the stand-ins are python3 -S)');
else if (!fs.existsSync(RUN)) misses.push(`no user manager for uid ${UID}: ${RUN} does not exist`);
else {
  const v = show('', ['Version', 'DefaultOOMPolicy', 'ControlGroup']);
  if (!v.Version) misses.push(`no user manager answered for uid ${UID} at ${RUN}`);
  else {
    VSTR = v.Version; VERSION = parseInt(v.Version, 10) || 0; DEFAULT_OOM = v.DefaultOOMPolicy || '(not shown by this manager)'; MGR_CG = v.ControlGroup || '';
    try { CONTROLLERS = fs.readFileSync(`/sys/fs/cgroup${MGR_CG}/cgroup.controllers`, 'utf8').trim(); } catch { }
    if (!/\bmemory\b/.test(CONTROLLERS)) misses.push(`the user manager holds no memory controller (its cgroup.controllers: «${CONTROLLERS || 'unread'}»)`);
  }
}
head(`test-scope-ceiling-measure — row B-0bb2 M3 (主开发 r10596 / r10597), ${TAG}: THE ONLY MANAGER AND KERNEL MEASURED — ${VSTR ? `systemd ${VSTR}, the user manager of uid ${UID}` : 'NO user manager answered'}; kernel ${os.release()}; nothing here speaks for another manager or kernel (below 253 a scope has no OOMPolicy: not measured)`);
if (VSTR) {
  const mp = Number(spawnSync(CTL, ['show', '-p', 'MainPID', '--value', `user@${UID}.service`], { env: MGR, encoding: 'utf8', timeout: 5000 }).stdout || 0);
  const swaps = (() => { try { const l = fs.readFileSync('/proc/swaps', 'utf8').trim().split('\n'); return l.length > 1 ? `${l.length - 1} swap area(s)` : 'off'; } catch { return 'unread'; } })();
  say(`MEASURE the user manager: DefaultOOMPolicy ${DEFAULT_OOM}; its cgroup ${MGR_CG} holds «${CONTROLLERS}»; its own oom_score_adj ${mp > 1 ? adjOf(mp) : 'not read'}; systemd-oomd ${String(spawnSync(CTL, ['is-active', 'systemd-oomd'], { env: MGR, encoding: 'utf8', timeout: 5000 }).stdout || '').trim() || 'unknown'}; swap ${swaps}; python3 ${PY ? String(spawnSync(PY, ['-S', '-c', 'import sys; print(sys.version.split()[0])'], { encoding: 'utf8', timeout: 5000 }).stdout || '').trim() : 'none'}`);
}
// ── REFUSED BEFORE ANYTHING IS MADE (主开发 r10609 F7 / F5), each by name; every one of them a READ ──
const PLANNED = ['law.service', 'cont.scope', 'cont-start.service', 'dflt.scope', 'dflt-start.service', 'kill.scope', 'kill-start.service'].map((n) => `${TAG}-${n}`);
if (!misses.length) {
  if (UID === 0) misses.push('the run is root: this measure reads the user manager of the run\'s own user, never root\'s');
  if (!SUITE_START) misses.push('this measure\'s own start time was not read: the stand-ins could not watch it');
  // A REFUSAL THAT CANNOT BE READ REFUSES (主开发 r12290, carried from lane bl-accounts' sibling at 72e26705a, r12256 (1)): ONLY a call that
  // ANSWERED means anything; a failed or timed-out call (an empty answer) is NOT FORMED by name, never taken as absent. A unit is absent when
  // its manager says «not-found» (this measure plans no slice: the slice's clause below meets none of its units)
  const absent = (u) => {
    const r = ctl(['show', u, '-p', 'LoadState', '-p', 'ActiveState', '-p', 'FragmentPath', '-p', 'DropInPaths']);
    if (!r.ok) return `unread (${r.err || 'no answer'})`;
    const o = Object.fromEntries(r.out.split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
    if (o.LoadState === 'not-found') return '';
    if (u.endsWith('.slice') && o.LoadState === 'loaded' && o.ActiveState === 'inactive' && !o.FragmentPath && !o.DropInPaths) return '';
    return `LoadState ${o.LoadState || '(empty)'}, ActiveState ${o.ActiveState || '(empty)'}${o.FragmentPath ? `, its file ${o.FragmentPath}` : ''}${o.DropInPaths ? `, its drop-ins ${o.DropInPaths}` : ''}`;
  };
  const hub = absent('vibespace.service');
  if (hub) misses.push(`the user manager's word of a hub's own unit is not «not-found» (vibespace.service: ${hub}) — this measure never runs beside a person's hub, nor where that cannot be read`);
  if (fs.existsSync(SCENE)) misses.push(`the scene folder ${SCENE} already stands (an earlier run under a number that came back)`);
  const standing = PLANNED.map((u) => [u, absent(u)]).filter(([, w]) => w);
  if (standing.length) misses.push(`a unit of this run's tag stands, or its absence was not read: ${standing.map(([u, w]) => `${u} ${w}`).join(', ')}`);
  // F5: the kernel counts a kill in every group above the scope; the user manager's OWN unit, read off the SYSTEM manager, must CONTINUE at one
  const sys = spawnSync(CTL, ['show', '-p', 'OOMPolicy', '-p', 'Delegate', `user@${UID}.service`], { env: MGR, encoding: 'utf8', timeout: 5000 });
  const sysProps = Object.fromEntries(String(sys.stdout || '').trim().split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  say(`MEASURE the SYSTEM manager's word of the user manager's own unit user@${UID}.service: OOMPolicy ${sysProps.OOMPolicy || '(unread)'}, Delegate ${sysProps.Delegate || '(unread)'}`);
  if (sysProps.OOMPolicy !== 'continue') misses.push(`the system manager would not CONTINUE the user manager at a kill below it (user@${UID}.service OOMPolicy «${sysProps.OOMPolicy || 'unread'}»): a kill placed under it could stop the manager itself`);
}
if (misses.length) {
  head(`M0 and M3: NOT FORMED — ${misses.join('; ')} — never green`);
  head('MEASURE lines above are the result — exit 1 by design');
  process.exit(1);
}
MADE_SCENE = true;
fs.mkdirSync(PROG, { recursive: true, mode: 0o700 }); fs.mkdirSync(OWN_HOME, { recursive: true, mode: 0o700 });
fs.writeFileSync(prog('parent.sh'), PARENT_SH); fs.writeFileSync(prog('holder.py'), HOLDER_PY); fs.writeFileSync(prog('runaway.py'), RUNAWAY_PY); fs.writeFileSync(prog('starter.sh'), STARTER_SH);
say(`MEASURE THE PLACEMENT: a ceiling of ${CEIL_MB} MB with no swap; a parent and two siblings of ${SIB_MB} MB, their baseline to be read at or below ${BASE_MAX_MB} MB; ONE runaway touching ${STEP_MB} MB more every ${STEP_MS} ms up to ${RUNAWAY_MB} MB — ${RUNAWAY_MB} > ${CEIL_MB}: it passes the ceiling by its own growth, whatever the baseline and the machine's load`);

/** a transient SERVICE of the user manager, by its own tagged name (no unit file): → its MainPID or a refusal */
function startService(unit, argv) {
  UNITS.push(unit);
  const r = spawnSync(SRUN, ['--user', '--quiet', `--unit=${unit}`, ...SETENV, '--', ...argv], { env: MGR, encoding: 'utf8', timeout: 20000 });
  return r.status === 0 ? { ok: true } : { ok: false, err: (String(r.stderr || '').trim().split('\n').pop() || (r.error ? r.error.code : `exit ${r.status}`)).slice(0, 300) };
}
let ASKS = 0;
/** a FRESH question through the scope's folder; each of `pids` answers it by its own hand (its own pid beside the question) */
async function answers(dir, when, pids) {
  const q = `${when}-${++ASKS}`, got = {};
  fs.writeFileSync(path.join(dir, 'ask.tmp'), q); fs.renameSync(path.join(dir, 'ask.tmp'), path.join(dir, 'ask'));
  await until(() => {
    for (const n of Object.keys(pids)) { try { const [a, p] = fs.readFileSync(path.join(dir, `${n}.ans`), 'utf8').trim().split(' '); if (a === q) got[n] = Number(p); } catch { } }
    return Object.keys(pids).every((n) => got[n]);
  }, ANSWER_WAIT_MS);
  const said = Object.entries(pids).map(([n, p]) => `${n} ${p}: ${got[n] === p ? 'ANSWERS' : alive(p) ? 'lives, did NOT answer' : 'ENDED'}`);
  const count = Object.entries(pids).filter(([n, p]) => got[n] === p).length;
  return { all: count === Object.keys(pids).length, count, text: said.join('; ') };
}
/** ONE crossing: runaway <n> started on the scene's word, every read taken IN the waiting loop at its first look. 主开发 r10609's
 *  MUST: A CROSSING IS SAID ONLY WHERE ITS RUNAWAY WAS SEEN (its pid read, above 1, and at least one step in its own log) AND a
 *  kill was counted for it — in the scope's own count, or, its group gone at the look, in the slice's count above it since the
 *  word. Anything else is NOT FORMED by name, never a finding. */
async function cross(s, n) {
  const before = procsOf(s.cg) || [], sliceCg = path.dirname(s.cg), slice0 = countOf(cgFile(sliceCg, 'memory.events'), 'oom_kill');
  const t0 = Date.now();
  fs.writeFileSync(path.join(s.dir, `go${n}`), '');
  let at = null;
  while (!at && Date.now() - t0 < CROSS_WAIT_MS) {
    const ev = cgFile(s.cg, 'memory.events'), k = countOf(ev, 'oom_kill');
    if ((k !== null && k >= n) || /^unread/.test(ev)) {
      at = { ms: Date.now() - t0, events: ev, gone: /^unread/.test(ev), local: cgFile(s.cg, 'memory.events.local'), peak: cgFile(s.cg, 'memory.peak'), current: cgFile(s.cg, 'memory.current'), procs: procsOf(s.cg), slice: cgFile(sliceCg, 'memory.events'), mgr: mgrSays(s.scope) };
      break;
    }
    await sleep(CROSS_LOOK_MS);
  }
  const rpid = readNum(path.join(s.dir, `runaway${n}.pid`));
  const steps = (() => { try { return fs.readFileSync(path.join(s.dir, `runaway${n}.log`), 'utf8').trim().split('\n').filter((l) => rpid > 1 && l.startsWith(`${rpid} `)); } catch { return []; } })();
  const seen = rpid > 1 && steps.length > 0, sliceNow = at ? countOf(at.slice, 'oom_kill') : null;
  const counted = !!at && (!at.gone || (slice0 !== null && sliceNow !== null && sliceNow > slice0));
  return { at, before, rpid, steps, seen, counted, slice0, sliceNow, t0, grew: steps.length ? steps[steps.length - 1] : 'no step' };
}
async function scene(id, policyArgs, label, { second = false } = {}) {
  head(`M3 ${label}`);
  const scope = `${TAG}-${id}.scope`, starter = `${TAG}-${id}-start.service`, dir = path.join(SCENE, id), err = path.join(dir, 'starter.err');
  fs.mkdirSync(dir, { recursive: true });
  UNITS.push(scope);
  const st = startService(starter, [SH, prog('starter.sh'), SRUN, err, `--unit=${scope}`, '-p', `MemoryMax=${CEIL_MB}M`, '-p', 'MemorySwapMax=0', ...policyArgs, '--', SH, prog('parent.sh'), dir, PROG, PY, String(SUITE), SUITE_START, String(SIB_MB), String(STEP_MB), String(RUNAWAY_MB), String(STEP_MS)]);
  const ready = st.ok && await until(() => ['parent', 'sib1', 'sib2'].every((n) => fs.existsSync(path.join(dir, `${n}.pid`))), READY_WAIT_MS);
  const cg = cgOf(scope);
  if (!ready || !cg) {
    const said = (() => { try { return fs.readFileSync(err, 'utf8').trim().split('\n').pop(); } catch { return ''; } })();
    head(`M3 ${label}: NOT FORMED — ${!st.ok ? `the starter was refused: ${st.err}` : !cg ? `the scope was not made (its line said: ${said || 'nothing'})` : `the parent and its two siblings did not all start within ${READY_WAIT_MS / 1000} s`} — never green`);
    return endScene({ scope, dir, cg }, starter);   // its units stopped now, never left standing beside the next scene
  }
  const s = { scope, dir, cg };
  const pids = Object.fromEntries(['parent', 'sib1', 'sib2'].map((n) => [n, readNum(path.join(dir, `${n}.pid`))]));
  const rest0 = await answers(dir, 'before', pids);
  const max = cgFile(cg, 'memory.max'), swapMax = cgFile(cg, 'memory.swap.max'), group = cgFile(cg, 'memory.oom.group'), cur = cgFile(cg, 'memory.current');
  say(`MEASURE ${id} the scope ${scope} (${cg}), started by ${starter}; memory.max ${max}, memory.swap.max ${swapMax}, memory.oom.group ${group}; OOMPolicy as the manager holds it: ${show(scope, ['OOMPolicy']).OOMPolicy || '(none named)'}; the kill scores — parent ${adjOf(pids.parent)}, siblings ${adjOf(pids.sib1)} / ${adjOf(pids.sib2)}`);
  say(`MEASURE ${id} BEFORE: memory.current ${cur} (${mbOf(cur)} MB) with the parent and two siblings in it; its processes ${JSON.stringify(procsOf(cg))}; memory.events «${cgFile(cg, 'memory.events')}»; the rest: ${rest0.text}`);
  if (String(max) !== String(CEIL_MB * 1048576)) { head(`M3 ${label}: NOT FORMED — the ceiling read back is «${max}», not ${CEIL_MB} MB — never green`); return endScene(s, starter); }
  if (String(swapMax) !== '0') { head(`M3 ${label}: NOT FORMED — the swap ceiling read back is «${swapMax}», not nought: the runaway could page out and never cross — never green`); return endScene(s, starter); }
  if (!(Number(cur) <= BASE_MAX_MB * 1048576)) { head(`M3 ${label}: NOT FORMED — the baseline ${mbOf(cur)} MB is above half the ceiling (${BASE_MAX_MB} MB): the runaway's own growth would not be what crosses — never green`); return endScene(s, starter); }
  if (!rest0.all) { head(`M3 ${label}: NOT FORMED — the rest did not all answer BEFORE any crossing (${rest0.text}) — never green`); return endScene(s, starter); }
  const sliceBefore = cgFile(path.dirname(cg), 'memory.events');
  let last = null;
  for (const n of second ? [1, 2] : [1]) {
    if (n > 1) {   // no second crossing once the first left no group, or none of the rest alive
      const there = !!procsOf(cg), restLive = Object.values(pids).filter(alive).length;
      if (!there || !restLive) { head(`M3 ${label} crossing ${n}: NOT PLACED — the first crossing left ${!there ? 'no group' : 'none of the rest alive'}; no second runaway is started`); break; }
    }
    const c = await cross(s, n);
    if (!c.at) { head(`M3 ${label} crossing ${n}: NOT FORMED — no kill was counted and the group stood within ${CROSS_WAIT_MS / 1000} s (the runaway ${c.rpid || 'never started'}, its last step «${c.grew}»; memory.events «${cgFile(cg, 'memory.events')}») — never green`); break; }
    if (!c.seen || !c.counted) { head(`M3 ${label} crossing ${n}: NOT FORMED — ${!c.seen ? `its runaway was never seen (its pid ${c.rpid || 'unread'}, ${c.steps.length} step(s) in its own log)` : `its group was gone at the first look and no kill was counted above it (the slice's oom_kill ${c.slice0} → ${c.sliceNow})`}; no crossing is said. At that look: memory.events «${c.at.events}»; the manager: ${c.at.mgr} — never green`); break; }
    say(`MEASURE ${id} crossing ${n}, read at its first look (+${c.at.ms} ms after the word): memory.events «${c.at.events}»; memory.events.local «${c.at.local}»; memory.peak ${c.at.peak} (${mbOf(c.at.peak)} MB); memory.current ${c.at.current}; its processes then ${JSON.stringify(c.at.procs)}; the slice's oom_kill ${c.slice0} → ${c.sliceNow}; the runaway ${c.rpid} seen in ${c.steps.length} step(s), its last «${c.grew}»`);
    say(`MEASURE ${id} crossing ${n}, the manager then: ${c.at.mgr}`);
    const rest = await answers(dir, `after${n}`, pids);
    // WHAT IS ENDED is said from the PROCESS TABLE (a stand-in that lives and is slow is not ended); the answers say only who answers
    const lives = Object.fromEntries(Object.entries(pids).map(([k, p]) => [k, alive(p)]));
    const restLive = Object.values(lives).filter(Boolean).length, runLives = alive(c.rpid);
    const ended = [...new Set([...c.before, c.rpid].filter((p) => p > 1))].filter((p) => !alive(p));
    const what = !runLives && restLive === 3 ? 'THE RUNAWAY ALONE' : !runLives && restLive === 0 ? 'THE WHOLE SCOPE' : `the runaway ${runLives ? 'LIVES' : 'ended'}; of the rest ${restLive} of 3 live`;
    head(`M3 ${label} crossing ${n} — WHAT IS ENDED (the process table): ${what} — ${Object.entries(lives).map(([k, l]) => `${k} ${pids[k]} ${l ? 'lives' : 'ENDED'}`).join(', ')}, the runaway ${c.rpid} ${runLives ? 'lives' : 'ENDED'} (the scope's pids ended: ${JSON.stringify(ended)})`);
    head(`M3 ${label} crossing ${n} — IS THE CONVERSATION's REST ALIVE: ${restLive === 3 ? 'YES' : restLive ? 'IN PART' : 'NO'} (${restLive} of 3 in the process table); WHO ANSWERS a fresh question: ${rest.text}`);
    last = c;
  }
  if (last && last.at) {
    say(`MEASURE ${id} the slice above the scope (${path.dirname(cg)}, a count over every scope in it): memory.events before «${sliceBefore}», after «${cgFile(path.dirname(cg), 'memory.events')}»`);
    const tc = last.t0 + last.at.ms;
    for (const t of LATER_READS_MS) {
      const wait = tc + t - Date.now(); if (wait > 0) await sleep(wait);
      const ev = cgFile(cg, 'memory.events'), el = ((Date.now() - tc) / 1000).toFixed(1);
      head(`M3 ${label} — THE COUNT AFTERWARDS, ${el} s after the crossing: ${/^unread/.test(ev) ? `the scope's group is GONE, its count with it (memory.events ${ev})` : `the scope's group is THERE — oom_kill ${countOf(ev, 'oom_kill')}, oom_group_kill ${countOf(ev, 'oom_group_kill')} («${ev}»)`}; the manager says: ${mgrSays(scope)}`);
    }
    say(`MEASURE ${id} the reads end at +${LATER_READS_MS[LATER_READS_MS.length - 1] / 1000} s after the crossing: what the manager says past that is not measured`);
  }
  return endScene(s, starter);
}
/** the scene's end: each unit stopped BY ITS OWN TAGGED NAME, what its group still holds SIGKILLed through the law, then reset */
function endScene(s, starter) {
  for (const u of [s.scope, starter]) {
    const cg = cgOf(u) || (u === s.scope ? s.cg : '');
    ctl(['stop', u]);
    const left = (procsOf(cg) || []).map((p) => [p, signalIn(u, p, 'SIGKILL', cg)]);
    if (left.length) say(`MEASURE the end of ${u}: what its group still held after its stop — ${left.map(([p, r]) => `${p} ${r ? `refused (${r})` : 'SIGKILLed'}`).join('; ')}`);
    ctl(['reset-failed', u]);
  }
}

try {
  // ════ M0 — THE KILL LAW's own leg (主开发 r10271), before any scene ════
  head('M0 — the kill law: every signal of this run goes through one helper; its refusals first, then one lawful control');
  {
    const unit = `${TAG}-law.service`;
    const st = startService(unit, [SH, '-c', `while [ "$(sed 's/.*) //' /proc/${SUITE}/stat 2>/dev/null | cut -d' ' -f20)" = "${SUITE_START}" ]; do sleep 1; done`]);
    const main = st.ok ? await until(() => { const m = Number(show(unit, ['MainPID']).MainPID || 0); return m > 1 && alive(m) ? m : 0; }, 15000) : 0;
    if (!main) { LAW_BROKEN = true; head(`M0: NOT FORMED — the law's own unit did not start (${st.ok ? 'no main within 15 s' : st.err}); with no leg, nothing in this run signals — never green`); }
    else {
      const outside = spawn(SLEEP, ['5'], { stdio: 'ignore' });   // a pid of this run in NO unit of its own; it ends by itself
      const cases = [['0', 0], ['an empty string', ''], ['the string 0', '0'], ['this measure', SUITE], ['a pid outside the unit\'s group (a sleep this measure started)', outside.pid], ['a malformed pid', '12abc'], ['a negative pid', -1], ['no pid', undefined]];
      const rows = [];
      for (const [label, pid] of cases) {
        const v = killVerdict(unit, pid);
        if (!v.why) { LAW_BROKEN = true; rows.push(`${label}: PASSED THE VERDICT — not handed on`); continue; }
        const r = signalIn(unit, pid, 'SIGTERM');
        if (!r) LAW_BROKEN = true;
        rows.push(`${label}: ${r ? `refused (${r})` : 'SIGNALLED'}`);
      }
      const both = alive(main) && alive(outside.pid);
      if (!both) LAW_BROKEN = true;
      say(`MEASURE M0 the refusals: ${rows.join('; ')}; after them the unit's main ${main} and the outside sleep ${outside.pid} ${both ? 'both live (nothing was signalled)' : 'DO NOT BOTH LIVE'}`);
      if (!LAW_BROKEN) {
        const r = signalIn(unit, main, 'SIGTERM');
        const gone = !r && !!(await until(() => !alive(main), 5000));
        if (!gone) LAW_BROKEN = true;
        say(`MEASURE M0 the lawful control: SIGTERM to the unit's own main ${main} by its identity ${r ? `refused (${r})` : gone ? 'sent, and it ended' : 'sent, and it did not end within 5 s'}`);
      }
      ctl(['stop', unit]); ctl(['reset-failed', unit]);
    }
    head(`M0 VERDICT: the kill law ${LAW_BROKEN ? 'is NOT HELD — nothing in this run signals, and no scene runs' : 'held: every bad pid refused with nothing signalled, the lawful one sent by its identity'}`);
    if (LAW_BROKEN) { head('MEASURE lines above are the result — exit 1 by design'); process.exit(1); }
  }

  // ════ M3 — a scope at a small ceiling, one runaway placed past it, under three policies ════
  if (VERSION >= 253) {
    await scene('cont', ['-p', 'OOMPolicy=continue'], '(a) OOMPolicy=continue — the policy that KEEPS the scope: a crossing, then a SECOND runaway in the same scope', { second: true });
    await scene('dflt', [], `(b) no OOMPolicy given — the manager's default (DefaultOOMPolicy ${DEFAULT_OOM})`);
    await scene('kill', ['-p', 'OOMPolicy=kill'], '(c) OOMPolicy=kill — the whole group handed to the kernel');
  } else {
    await scene('dflt', [], `(b) no OOMPolicy given — the manager's default (below 253 a scope has no OOMPolicy)`);
    head('M3 (a) and (c): the manager is below 253 — a scope has no OOMPolicy there; said, not measured');
  }
} catch (e) {
  head(`MEASURE ABORTED: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e} — never green`);
}
head('MEASURE lines above are the result — exit 1 by design');
process.exit(1);
