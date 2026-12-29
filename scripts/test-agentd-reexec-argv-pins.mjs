#!/usr/bin/env node
// THE AGENT'S SELF-UPGRADE RE-EXEC — SOURCE PINS (fast, text only — lane lg-text-legs-2, B-94d3 part two). MOVED VERBATIM from the heavy
// scripts/test-agentd-reexec-argv.mjs (its real-fs / real net.Server / bundle legs and every mutant CONTROL stay there): (b) the re-exec
// spawn goes through reExecArgv, (d) the daemon lands the repoint through repointCurrent and says a failed landing, (f) the hand-over and
// the listen wiring — all pins of src/agentd/agentd.js. The file is read BY NAME, so ci.mjs's affected rule selects this suite on a change of it.
// (g) B-43ba (主开发 r10388 (2a)): the PURE supervisor test and the hand-over's exit-only branch (src/agentd/reexec.js supervisorOf /
// handOver), driven with stand-ins, and its red in a mutant copy (the release's hand-over) — in-process, no process started.
// Run: node scripts/test-agentd-reexec-argv-pins.mjs
import './scratch.mjs';   // FIRST (B-ba47): a suite that reads a home or loads a module that does takes the re-home before any of its code (§113 THE ROW: a NEW one takes the import)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
let failed = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new TypeError('check(): the leg name is not a string — a swapped call (scripts/lib/check.mjs)'); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
// ── (b) beginUpgrade WIRES reExecArgv into the re-exec spawn ──
{
  const src = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf-8');
  // the spawn must go through reExecArgv, NOT a bare `[path.join(dir, ...)]`
  // lane win-device-boot-hidden: the ONE spawn lives in startSuccessor(argv, env); every caller hands it reExecArgv(…)
  const succCalls = src.split('\n').filter((l) => l.includes('startSuccessor(') && !l.includes('function startSuccessor(') && !/^\s*\/\//.test(l));
  const reExecLine = succCalls.length === 2 && succCalls.every((l) => l.includes('startSuccessor(reExecArgv(')) && src.includes('function startSuccessor(argv, env) {') && src.split('\n').some((l) => l.includes('spawn(process.execPath, argv, {'));
  check('agentd.js re-exec spawns via reExecArgv', !!reExecLine, 'the upgrade spawn no longer preserves argv');
  check('agentd.js imports reExecArgv from the side-effect-free module', /require\(['"]\.\/reexec['"]\)/.test(src));
  // the old bare-array form must be GONE from the upgrade spawn
  check('no bare-array spawn in the upgrade path', !/spawn\(process\.execPath,\s*\[path\.join\(dir,/.test(src));   // stale-pins: kept (an absence check on agentd.js, not on src/jobs.js)
}

console.log('(d) the daemon lands the repoint and says a failure (source pins)');
{
  // the daemon WIRES it and SAYS a failure; the re-exec's console is hidden
  const src = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf-8');
  check('agentd.js lands the repoint through repointCurrent (no inline symlink swap left)', src.includes('repointCurrent(fs, { root: ROOT, dir });') && !src.includes('fs.symlinkSync(dir, curTmp)'));
  check('agentd.js says a failed landing: its log + `upgrade-failed` to the hub', /log\(`upgrade to \$\{version\} FAILED/.test(src) && src.includes("mux.control({ op: 'upgrade-failed', version, ...diskSaid(e), error: why })"));
  check('the re-exec spawn hides its console on Windows (windowsHide)', src.includes("detached: true, stdio: 'ignore', windowsHide: true,"));
}

console.log('(f) agentd.js wires the hand-over and the listen (source pins)');
{
  // agentd.js WIRES both halves (and nothing else listens/exits around them)
  const src = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf-8');
  // lane win-device-boot-hidden: THE re-exec spawn lives in startSuccessor (one site); the self-upgrade calls it INSIDE
  // handOver, the console self-heal calls it before any listener exists (the console step precedes the singleton)
  const ho = src.indexOf('handOver({ server, log, exit: exitDaemon, supervised: !!sup.by, release: letGoForRestart, stay: () => {'), sp = src.indexOf("startSuccessor(reExecArgv(path.join(dir, path.basename(process.argv[1] || 'agentd.js')))", ho), ho2 = src.indexOf('          } });', ho);
  const def = src.indexOf('function startSuccessor(argv, env) {'), heal = src.indexOf('reExec: () => { if (startSuccessor(reExecArgv('), listen = src.indexOf('listenWithRetry(server, SOCK');
  check('agentd.js: the self-upgrade starts its successor INSIDE handOver (close first) through startSuccessor — the ONE re-exec spawn; the console self-heal starts its successor before any listener exists; no bare exitDaemon(0) after a spawn', ho > 0 && sp > ho && sp < ho2 && (src.match(/spawn\(process\.execPath, argv, \{/g) || []).length === 1 && src.indexOf('spawn(process.execPath, argv, {') > def && def > 0 && heal > 0 && heal < listen && !/child\.unref\(\);\n\s*exitDaemon\(0\);/.test(src));
  check('agentd.js: the listen goes through listenWithRetry gated by the singleton lock; the exit-on-any-error handler is gone', src.includes('listenWithRetry(server, SOCK, { log, lockIsOurs,') && /const lockIsOurs = \(\) => \{ try \{ return fs\.readFileSync\(LOCK/.test(src) && !src.includes("server.on('error', (e) => { log('server error: ' + e.message); process.exit(1); });") && !src.includes('server.listen(SOCK'));
}

console.log('(g) B-43ba (主开发 r10388 (2a)): a supervised agent hands over by EXIT ONLY — supervisorOf and handOver, PURE');
{
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  const R = req(path.join(repo, 'src/agentd/reexec.js'));
  const UNIT = 'vibespace-device-agentd.service', CG = (u) => `0::/user.slice/user-1000.slice/user@1000.service/app.slice/${u}\n`;
  const S = (env, pid = 4242, cg = CG(UNIT)) => R.supervisorOf({ env, pid, cgroupText: cg, unit: UNIT }).by;
  check('supervisorOf: the installer\'s own mark (VIBESPACE_SUPERVISED=1, exactly) ⇒ mark; any other value is no mark',
    S({ VIBESPACE_SUPERVISED: '1' }, 4242, '') === 'mark' && [undefined, '', '0', 'true', 'yes', ' 1'].every((v) => S({ VIBESPACE_SUPERVISED: v }, 4242, '') === null));
  check('supervisorOf: an OLDER installer\'s unit — the manager\'s SYSTEMD_EXEC_PID names THIS process and its own cgroup ends in the installer\'s unit for its root ⇒ systemd',
    S({ SYSTEMD_EXEC_PID: '4242' }) === 'systemd');
  check('supervisorOf: NOT supervised ⇒ today\'s road — a successor (SYSTEMD_EXEC_PID names its parent), a start by hand in a terminal another unit runs (its cgroup another unit\'s), no SYSTEMD_EXEC_PID (an older manager, a launchd job, a logon task), no unit or no pid given',
    S({ SYSTEMD_EXEC_PID: '4241' }) === null && S({ SYSTEMD_EXEC_PID: '4242' }, 4242, CG('gnome-terminal-server.service')) === null && S({}) === null
    && R.supervisorOf({ env: { SYSTEMD_EXEC_PID: '4242' }, pid: 4242, cgroupText: CG(UNIT), unit: '' }).by === null && S({ SYSTEMD_EXEC_PID: '0' }, 0) === null
    && S({ SYSTEMD_EXEC_PID: '4242' }, 4242, CG('vibespace-device-agentd.service.d')) === null);
  // 主开发 r10955 M2: ONE meaning of inside — the older kind's systemd line names the unit as the unified one does (src/agentd/reexec.js insideUnitOf)
  const CG1 = (u) => `1:name=systemd:/user.slice/user-1000.slice/user@1000.service/app.slice/${u}\n`;
  check('r10955 M2: supervisorOf reads the ONE meaning of inside — the older kind\'s line alone naming the unit, with the manager\'s own number, is systemd; another unit\'s line of that kind is not',
    S({ SYSTEMD_EXEC_PID: '4242' }, 4242, CG1(UNIT)) === 'systemd' && S({ SYSTEMD_EXEC_PID: '4242' }, 4242, CG1('gnome-terminal-server.service')) === null && R.insideUnitOf('', UNIT) === null);
  // handOver with stand-ins: a server whose close answers at once, a successor's start counted, the exit and the release recorded
  const run = (H, supervised, releaseThrows = false) => {
    const w = { spawned: 0, exits: [], released: 0, lines: [] };
    H({ server: { close: (cb) => cb() }, spawnNext: () => { w.spawned++; return true; }, exit: (c) => w.exits.push(c), supervised,
      release: () => { w.released++; if (releaseThrows) throw new Error('EACCES'); }, log: (l) => w.lines.push(l), timers: { setTimeout: () => 0, clearTimeout: () => {} } });
    return w;
  };
  const sup = run(R.handOver, true), today = run(R.handOver, false), sup2 = run(R.handOver, true, true);
  check('handOver SUPERVISED: no successor is started, the lock and socket are released once, the agent exits 0 — its supervisor starts the new bundle',
    sup.spawned === 0 && sup.released === 1 && JSON.stringify(sup.exits) === '[0]' && sup.lines.some((l) => /exit only, no successor/.test(l)));
  check('handOver NOT supervised: today\'s road byte for byte — the successor started, then exit 0, nothing released by it', today.spawned === 1 && today.released === 0 && JSON.stringify(today.exits) === '[0]');
  check('handOver SUPERVISED with a release that throws: said, and the agent still exits 0 (no successor)', sup2.spawned === 0 && JSON.stringify(sup2.exits) === '[0]' && sup2.lines.some((l) => /could not be released/.test(l)));
  // RED: the release's handOver (the supervised branch taken away) — under a supervisor it starts a successor, the loop measured
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const M = mutantCopies('b43ba-handover', repo);
  const RS = fs.readFileSync(path.join(repo, 'src/agentd/reexec.js'), 'utf-8');
  const BRANCH = /    if \(supervised\) \{\n[\s\S]*?      exit\(0\); return;\n    \}\n/;
  const RED = M.load('src/agentd/reexec.js', anchored(RS, (RS.match(BRANCH) || [''])[0], '', 'the supervised branch taken away'), 'release-form');
  // B-fb3d (主开发 r15737 (v)): NOTHING OF A PERSON'S IS ENDED BEFORE THE SUCCESSOR IS KNOWN TO HAVE STARTED: the terminals this agent holds go
  // in its exit alone, and a hand-over whose successor did not start never exits. The real one: scripts/test-agentd-session.mjs
  const AR = req(path.join(repo, 'src/agentd/attach-roads.js')), AGENT = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf-8');
  const hand = (H, starts, supervised = false) => { const order = [], T = AR.terminals({ later: (f) => f() }); T.add({ out: { end() { } }, proc: { kill: () => order.push('terminal ended') } });
    H({ supervised, server: { close: (cb) => cb() }, spawnNext: () => { order.push('successor asked'); return starts; }, stay: () => order.push('stays'), exit: () => { T.endAll(); order.push('exit'); }, log: () => {}, timers: { setTimeout: () => 0, clearTimeout: () => {} } });
    return order.join(', '); };
  const EARLY = M.load('src/agentd/reexec.js', anchored(RS, '    let started = false;\n', '    exit(0);\n    let started = false;\n', 'an exit before the start is asked'), 'early');
  check('an update ends this agent\'s terminals only after its successor started; one that does not start ends none, and the agent stays with them; under a supervisor its exit is the hand-over', hand(R.handOver, true) === 'successor asked, terminal ended, exit' && hand(R.handOver, false) === 'successor asked, stays' && hand(R.handOver, true, true) === 'terminal ended, exit', JSON.stringify([hand(R.handOver, true), hand(R.handOver, false), hand(R.handOver, true, true)]));
  check('RED (an exit before the start is asked, a copy): a successor that does not start still ends them', hand(EARLY.handOver, false).startsWith('terminal ended, exit'), hand(EARLY.handOver, false));
  check('agentd.js: the terminals are ended in its exit (exitDaemon, and the process\'s own exit event), at a link\'s drop and at the hub\'s word — nowhere else', AGENT.split('TERMS.endAll()').length === 3 && AGENT.split('TERMS.end(').length === 3 && AGENT.includes('  const going = TERMS.endAll();\n  if (going) going.then(() => leaveNow(code)); else leaveNow(code);\n') && AGENT.includes("process.on('exit', () => { TERMS.endAll(); });"));
  const red = run(RED.handOver, true);
  check('RED (the release\'s hand-over): told it is supervised, it still starts a detached successor and exits — the successor then meets its supervisor\'s restarts at the lock', red.spawned === 1 && red.released === 0);
  // r10606 (3): THE LINE THAT DECIDES THE SUPERVISED ROAD (agentd.js, the update's start): the agent's own cgroup line read, the supervisor's
  // answer built from the mark and the manager's own number for its installer-named unit, and handed to handOver. Its red: the same
  // reading over a copy that no longer asks (sup = { by: null }), and over one that drops the mark from what it reads
  const AG = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf-8');
  const SUPLINE = "const sup = supervisorOf({ env: { VIBESPACE_SUPERVISED: process.env.VIBESPACE_SUPERVISED, SYSTEMD_EXEC_PID: process.env.SYSTEMD_EXEC_PID }, pid: process.pid, cgroupText, unit: `vibespace-device-${require('./self-retire.js').keyOf(ROOT)}.service` });";
  const decides = (src) => src.split(SUPLINE).length === 2 && src.includes("let cgroupText = ''; if (process.platform === 'linux') { try { cgroupText = fs.readFileSync('/proc/self/cgroup', 'utf-8'); } catch { } }\n          " + SUPLINE) && src.includes('handOver({ server, log, exit: exitDaemon, supervised: !!sup.by, release: letGoForRestart, stay: ');
  check('r10606 (3): the update\'s start decides the supervised road by ONE line — its own cgroup line read, supervisorOf asked with the mark and the manager\'s own number for its installer-named unit, its answer handed to handOver', decides(AG));
  const cut1 = AG.replace(SUPLINE, 'const sup = { by: null };'), cut2 = AG.replace('{ env: { VIBESPACE_SUPERVISED: process.env.VIBESPACE_SUPERVISED, SYSTEMD_EXEC_PID:', '{ env: { SYSTEMD_EXEC_PID:');
  check('RED (that line cut to «sup = { by: null }», or the mark dropped from what it reads): the leg above reads false on each', cut1 !== AG && cut2 !== AG && !decides(cut1) && !decides(cut2));
  // r10606 (6): THE AGENT's OWN ENVIRONMENT DROPS THE MARK — in a FAST suite too: the hub's local agent (spawned through daemonEnv by a hub that
  // runs under run.sh, which exports the mark) must never take the exit-only road with nothing to start it again
  const AE = req(path.join(repo, 'src/agent-env.js'));
  check('r10606 (6): VIBESPACE_SUPERVISED is in neither keep set, and daemonEnv and agentEnv drop it — no child of the hub or of the agent inherits the mark',
    !AE.DAEMON_ENV_KEEP.has('VIBESPACE_SUPERVISED') && !AE.AGENT_ENV_KEEP.has('VIBESPACE_SUPERVISED') && !('VIBESPACE_SUPERVISED' in AE.daemonEnv({ PATH: '/usr/bin', VIBESPACE_SUPERVISED: '1' })) && !('VIBESPACE_SUPERVISED' in AE.agentEnv({ PATH: '/usr/bin', VIBESPACE_SUPERVISED: '1' })));
}

console.log('(g2) B-43ba (主开发 r10388 (2b), r10399): a SUCCESSOR under its root\'s unit HANDS BACK only when every read agrees — handBackVerdict, PURE');
{
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  const R = req(path.join(repo, 'src/agentd/reexec.js'));
  const UNIT = 'vibespace-device-agentd.service', CG = (u) => `0::/user.slice/user-1000.slice/user@1000.service/app.slice/${u}\n`;
  const GOOD = { Restart: 'always', KillMode: 'process', ActiveState: 'activating', SubState: 'auto-restart' };
  const V = (o = {}) => R.handBackVerdict({ env: { SYSTEMD_EXEC_PID: '4100' }, pid: 4242, cgroupText: CG(UNIT), unit: UNIT, show: GOOD, ...o });
  check('a successor under its unit, every read agreeing (Restart=always, KillMode=process, activating, auto-restart) ⇒ LEAVE', V().verdict === 'leave' && V().ask === true);
  check('nothing is ASKED of the manager unless it may be a successor inside its root\'s unit: the unit\'s own process by its SYSTEMD_EXEC_PID, another cgroup (r10955 M1: a MISSING variable is asked, below)',
    V({ env: { SYSTEMD_EXEC_PID: '4242' } }).ask === false && V({ cgroupText: CG('gnome-terminal-server.service') }).ask === false && V({ unit: '' }).ask === false);
  const offs = [['Restart', 'on-failure'], ['KillMode', 'control-group'], ['KillMode', 'mixed'], ['ActiveState', 'active'], ['ActiveState', 'failed'], ['SubState', 'running'], ['SubState', 'dead']];
  check(`STAY when any read differs — ${offs.map(([k, v]) => `${k}=${v}`).join(', ')} — each said by name`, offs.every(([k, v]) => { const x = V({ show: { ...GOOD, [k]: v } }); return x.verdict === 'stay' && x.why.includes(`${k}=${v}`); }));
  check('STAY when the unit\'s state was not read (a show that failed or timed out) or a read is missing', V({ show: null }).verdict === 'stay' && V({ show: { Restart: 'always', KillMode: 'process', ActiveState: 'activating' } }).verdict === 'stay');
  check('parseShow reads a manager\'s «Name=value» lines', JSON.stringify(R.parseShow('ActiveState=activating\nSubState=auto-restart\nRestart=always\nKillMode=process\n')) === JSON.stringify({ ActiveState: 'activating', SubState: 'auto-restart', Restart: 'always', KillMode: 'process' }));
  const src = fs.readFileSync(path.join(repo, 'src/agentd/agentd.js'), 'utf-8');
  const hb = src.indexOf('function handBackCheck() {'), hbEnd = src.indexOf('\n}\n', hb), HB = hb > 0 ? src.slice(hb, hbEnd) : '';
  check('agentd.js asks it ONCE after the boot\'s listen; only a verdict that asks reaches the manager; each show off the loop (execFile, 3 s at most), ten seconds in all; LEAVE lets go of the lock and the socket before its exit 0',
    src.includes('  handBackCheck();   // B-43ba (2b)') && (src.match(/handBackCheck\(\)/g) || []).length === 2 && HB.includes("if (!handBackVerdict({ env, pid: process.pid, cgroupText, unit }).ask) return;")
    && /execFile\('systemctl', \['--user', 'show',[^\n]*\{ timeout: 3000, env: spawnEnv\(\), windowsHide: true \}/.test(HB) && HB.includes('Date.now() - t0 < 10000') && /letGoForRestart\(\);\n\s*exitDaemon\(0\)/.test(HB));
  // 主开发 r10955 M1 / M3: NO SYSTEMD_EXEC_PID (a manager that never set it; a successor's environment is the OLD agent's) — the hand-back
  // ASKS its manager all the same and leaves on the manager's own word: the same four words AND the unit's MainPID not its own
  const CGO = (u) => `1:name=systemd:/user.slice/user-1000.slice/user@1000.service/app.slice/${u}\n`;
  const NV = (o = {}) => V({ env: {}, show: { ...GOOD, MainPID: '0' }, ...o });
  check('r10955 M1: no SYSTEMD_EXEC_PID, inside its unit, a start scheduled, its MainPID none (0) ⇒ ASKED, then LEAVE; a main that is another process ⇒ LEAVE',
    V({ env: {} }).ask === true && NV().ask === true && NV().verdict === 'leave' && NV({ show: { ...GOOD, MainPID: '5150' } }).verdict === 'leave');
  check('r10955 M1: no SYSTEMD_EXEC_PID and its manager names IT the unit\'s main ⇒ STAY, marked its own (r10958 (2): the check ends at that answer, silent); no MainPID read, or not a number ⇒ STAY',
    NV({ show: { ...GOOD, MainPID: '4242' } }).verdict === 'stay' && NV({ show: { ...GOOD, MainPID: '4242' } }).own === true && V({ env: {}, show: GOOD }).verdict === 'stay' && !V({ env: {}, show: GOOD }).own && NV({ show: { ...GOOD, MainPID: 'x' } }).verdict === 'stay');
  check('r10955 M3: the same on a line of the OLDER kind only ⇒ LEAVE (one meaning of inside); that kind\'s line of another unit ⇒ nothing asked',
    NV({ cgroupText: CGO(UNIT) }).verdict === 'leave' && NV({ cgroupText: CGO('gnome-terminal-server.service') }).ask === false);
  check('r10955 M1: where the variable IS present, today\'s road — the show asks the same four in the same order (handBackProps), no MainPID asked or needed; absent, the fifth is MainPID',
    JSON.stringify(R.handBackProps({ SYSTEMD_EXEC_PID: '4100' })) === JSON.stringify(['ActiveState', 'SubState', 'Restart', 'KillMode']) && JSON.stringify(R.handBackProps({})) === JSON.stringify(['ActiveState', 'SubState', 'Restart', 'KillMode', 'MainPID'])
    && V({ show: { ...GOOD, MainPID: '4242' } }).verdict === 'leave');
  check('r10955 / r10958 (2): handBackCheck builds its one show line from handBackProps(env), and a verdict marked its own ends the check silently',
    HB.includes("execFile('systemctl', ['--user', 'show', ...handBackProps(env).flatMap((p) => ['-p', p]), unit], { timeout: 3000, env: spawnEnv(), windowsHide: true }") && HB.includes('      if (v.own) return;') && HB.indexOf('if (v.own) return;') < HB.indexOf("if (v.verdict === 'leave')"));
  // r10402 (a): ONE let-go, ONE order — the socket first, the lock LAST and only while it is this agent's own; the supervised hand-over's release is the same helper
  check('r10402 (a): letGoForRestart lets go of the socket first and the lock LAST, only while lockIsOurs(); the supervised hand-over and the hand-back both use it',
    src.includes("function letGoForRestart() { try { fs.unlinkSync(SOCK); } catch { } if (lockIsOurs()) { try { fs.unlinkSync(LOCK); } catch { } } }") && src.includes('release: letGoForRestart, stay: () => {') && (src.match(/letGoForRestart\(\);/g) || []).length === 1);
  check('R3: ONE definition of «cured» — curedOf: the manager reads KillMode=process; OOMPolicy never required (a manager too old to know it answers nothing); the hand-back reads the same word',
    R.CURED_KILL_MODE === 'process' && R.curedOf({ KillMode: 'process' }) === true && R.curedOf({ KillMode: 'process', OOMPolicy: '' }) === true && R.curedOf({ KillMode: 'control-group', OOMPolicy: 'continue' }) === false && R.curedOf(null) === false && fs.readFileSync(path.join(repo, 'src/agentd/reexec.js'), 'utf-8').includes("['KillMode', CURED_KILL_MODE]"));
  // R3, the installer's side: a shell cannot load curedOf, so its read-back is pinned to THE SAME WORD — the manager's KillMode alone
  // (OOMPolicy never asked at a read-back), compared with CURED_KILL_MODE, and the text it writes carries that word
  const SH = fs.readFileSync(path.join(repo, 'scripts/vibespace-agentd-install.sh'), 'utf-8');
  const um = SH.indexOf('vs_unit_mode() {'), UM = um > 0 ? SH.slice(um, SH.indexOf('\n}\n', um)) : '';
  const cu = SH.indexOf('cure_unit_before_stop() {'), CU = cu > 0 ? SH.slice(cu, SH.indexOf('\n}\n', cu)) : '';
  check(`R3: the installer's read-back reads the same word — vs_unit_mode asks the manager for KillMode alone (no OOMPolicy), cure_unit_before_stop compares it with «${R.CURED_KILL_MODE}», and write_systemd_unit writes KillMode=${R.CURED_KILL_MODE}`,
    UM.includes('show -p KillMode "$1"') && !UM.includes('--value') && UM.includes("sed -n 's/^KillMode=//p'") && !UM.includes('OOMPolicy') && CU.includes(`if [ "$mode" = ${R.CURED_KILL_MODE} ]; then return 0; fi`) && CU.includes(`[ "$mode" != ${R.CURED_KILL_MODE} ]`) && !/"\$mode" !?= (?!process\b)[a-z-]+/.test(CU)
    && SH.includes(`RestartSec=5\nKillMode=${R.CURED_KILL_MODE}\nOOMPolicy=continue\n`));
  // RED: the verdict without the kill-mode guard (r10399's «one guard more») leaves under the OLD text, where it would end with the main anyway
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const M = mutantCopies('b43ba-handback', repo);
  const RS = fs.readFileSync(path.join(repo, 'src/agentd/reexec.js'), 'utf-8');
  const RED = M.load('src/agentd/reexec.js', anchored(RS, "['Restart', 'always'], ['KillMode', CURED_KILL_MODE], ['ActiveState', 'activating']", "['Restart', 'always'], ['ActiveState', 'activating']", 'the kill-mode guard taken away'), 'no-killmode');
  const red = RED.handBackVerdict({ env: { SYSTEMD_EXEC_PID: '4100' }, pid: 4242, cgroupText: CG(UNIT), unit: UNIT, show: { ...GOOD, KillMode: 'control-group' } });
  check('RED (the kill-mode guard taken away): under the OLD text (KillMode=control-group) the successor would LEAVE — the leg above is red on it', red.verdict === 'leave');
  // 主开发 r10967: THE EARLY END ENDS THE ORDINARY START — no variable, inside, its unit ACTIVE and RUNNING (a running main), the manager
  // naming THIS process its main: marked its own (handBackCheck returns at once: nothing more asked, no stay line); RED: the follow's
  // first tip (8e61771c6), whose own-test stood behind the four words — a plain stay, unmarked, and the check asks on for ten seconds
  const RUN = { ...GOOD, ActiveState: 'active', SubState: 'running', MainPID: '4242' };
  const ordinary = V({ env: {}, show: RUN });
  const EARLY = "  if (!said && /^[0-9]+$/.test(main) && main === String(pid)) return { ask: true, verdict: 'stay', own: true, why: 'no SYSTEMD_EXEC_PID, and its manager names it its unit\\'s main process' };   // r10958 (2): the ordinary start there\n";
  const LATE = M.load('src/agentd/reexec.js', anchored(RS, EARLY, '', 'the early own-test taken away (the order of 8e61771c6)'), 'own-behind-four');
  const lateV = LATE.handBackVerdict({ env: {}, pid: 4242, cgroupText: CG(UNIT), unit: UNIT, show: RUN });
  check('r10967: no variable, inside, its unit active and running, its manager naming IT the main ⇒ STAY marked its own, before the four words (handBackCheck ends there: nothing more asked, nothing written)',
    ordinary.verdict === 'stay' && ordinary.own === true && V({ env: {}, show: { ...RUN, MainPID: '5150' } }).own === undefined && V({ show: RUN }).own === undefined);
  check('RED (8e61771c6, the own-test behind the four words): the same ordinary start stays UNMARKED (its unit reads ActiveState=active) — the check asks on and writes its stay line; the leg above is red on it', lateV.verdict === 'stay' && lateV.own !== true && /ActiveState=active/.test(lateV.why));
  // RED (this tip, 1a0d9c211): its first line STAYS wherever the variable is absent, and nothing is asked
  const TIP = M.load('src/agentd/reexec.js', anchored(RS, "  if (said && sep === String(pid)) return", "  if (!said) return { ask: false, verdict: 'stay', why: 'no SYSTEMD_EXEC_PID' };\n  if (sep === String(pid)) return", 'this tip: no variable, STAY at the first line'), 'tip-first-line');
  const tipV = TIP.handBackVerdict({ env: {}, pid: 4242, cgroupText: CG(UNIT), unit: UNIT, show: { ...GOOD, MainPID: '0' } });
  check('RED (this tip, 1a0d9c211): with no SYSTEMD_EXEC_PID the successor stays at its first line and its manager is never asked — the M1 legs above are red on it', tipV.verdict === 'stay' && tipV.ask === false);
  // 主开发 r10955 M3, THE WHOLE SCENE, in process over a STAND-IN MANAGER (no real manager is asked): a cured unit (Restart=always,
  // KillMode=process) on a manager that sets no SYSTEMD_EXEC_PID. The OLD agent (pid 1000, the unit's main) hands its update over the
  // release's way: its detached successor (pid 2000, kept in the unit's group by KillMode=process) takes the lock, the old one exits,
  // and the manager schedules the unit's restart (activating, auto-restart, MainPID 0), starting a new main every five seconds. The
  // successor's check reads the stand-in's show once a second for ten seconds (handBackVerdict, with the props handBackProps names);
  // a new main meets the lock: refused, or takes it. Walked for 30 s.
  const scene = (RM) => {
    const lock = { holder: 1000 }, mgr = { active: 'active', sub: 'running', main: 1000 }, starts = [];
    lock.holder = 2000; mgr.active = 'activating'; mgr.sub = 'auto-restart'; mgr.main = 0;   // the release's hand-over: the successor, then the old one's exit
    let left = false;
    for (let sec = 1; sec <= 30; sec++) {
      if (sec <= 10 && !left) {
        const props = RM.handBackProps ? RM.handBackProps({}) : ['ActiveState', 'SubState', 'Restart', 'KillMode'];
        const all = { ActiveState: mgr.active, SubState: mgr.sub, Restart: 'always', KillMode: 'process', MainPID: String(mgr.main) };
        const show = Object.fromEntries(props.map((p) => [p, all[p]]));
        const v = RM.handBackVerdict({ env: {}, pid: 2000, cgroupText: CG(UNIT), unit: UNIT, show });
        if (v.verdict === 'leave') { lock.holder = null; left = true; }   // letGoForRestart: the socket, then the lock; exit 0
      }
      if (sec % 5 === 0 && mgr.active === 'activating') {   // the unit's scheduled start: a new main
        const pid = 3000 + sec;
        if (lock.holder === null) { lock.holder = pid; mgr.active = 'active'; mgr.sub = 'running'; mgr.main = pid; starts.push([sec, pid, 'took the lock']); }
        else starts.push([sec, pid, 'refused: already running']);   // it exits; the manager schedules the next start
      }
    }
    return { left, holder: lock.holder, starts, refused: starts.filter((x) => /refused/.test(x[2])).length, mains: starts.filter((x) => /took/.test(x[2])).length };
  };
  const sc = scene(R), scR = scene(TIP);
  check(`r10955 M3, THE WHOLE SCENE over a stand-in manager: after the push the successor hands back on the manager's word, ONE agent holds the lock (the unit's next main, ${sc.holder}) and the unit's start is not refused again — ${JSON.stringify(sc.starts)}`,
    sc.left === true && sc.mains === 1 && sc.refused === 0 && sc.holder >= 3000 && sc.starts.length === 1);
  check(`RED (this tip): the successor never hands back, so every start of the unit is refused at its lock, for good — ${scR.refused} starts refused in 30 s`, scR.left === false && scR.holder === 2000 && scR.mains === 0 && scR.refused === 6);
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
