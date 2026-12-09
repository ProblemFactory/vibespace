'use strict';
// Argv the daemon's self-upgrade re-exec must launch with: the NEW bundle path
// followed by EVERY original flag after the script (--dial/--dial-token/
// --host-token/…). Dropping the flags re-exec'd a DIAL device into default
// LISTEN mode — it stopped dialing the instance and held the singleton so
// launchd couldn't relaunch the real --dial daemon (real owner↔Mac outage,
// userW-class wedge). Pure + side-effect-free so it's unit-testable without
// starting the daemon. argv defaults to process.argv ([node, script, ...flags]).
function reExecArgv(newScriptPath, argv = process.argv) {
  return [newScriptPath, ...argv.slice(2)];
}

// THE `current` REPOINT of a self-upgrade (lane device-upgrade-stuck, 2026-10-03). POSIX: a symlink made beside it and
// renamed over it (atomic). WINDOWS: the installer makes `current` a JUNCTION (scripts/vibespace-agentd-install.ps1
// `mklink /J` — "no admin needed, unlike symlinks"). The pre-fix repoint was the POSIX one everywhere: a directory
// SYMLINK needs SeCreateSymbolicLinkPrivilege (EPERM for a normal user) and a rename cannot replace an existing
// directory (EPERM even with Developer Mode on), so it threw on every Windows machine — inside ws-min's swallowing emit:
// no line on the device, no `upgrade-done`, the hub waited out its 30 s, three times, and gave up (WIN-DESK1,
// 2026-10-02 19:08 and 22:11, attempts exactly 31 s apart). Windows now: a junction beside it, the old link removed
// (unlink of a junction removes the link, never its target; rmdir as the fallback), then renamed into place — not
// atomic: a death between the two leaves no `current`, which the install command repairs. `fsx` = node's fs (injected
// so the win32-shaped test can model Windows' rules on any machine); `pathx` = the platform's path module.
function repointCurrent(fsx, { root, dir, platform = process.platform }, pathx = require('path')) {
  const cur = pathx.join(root, 'current'), tmp = pathx.join(root, '.current.tmp');
  try { fsx.unlinkSync(tmp); } catch { }
  if (platform === 'win32') {
    fsx.symlinkSync(dir, tmp, 'junction');
    try { fsx.unlinkSync(cur); } catch (e) { if (!e || e.code !== 'ENOENT') { try { fsx.rmdirSync(cur); } catch (e2) { if (!e2 || e2.code !== 'ENOENT') throw e2; } } }
    fsx.renameSync(tmp, cur);
    return cur;
  }
  fsx.symlinkSync(dir, tmp);
  fsx.renameSync(tmp, cur);
  return cur;
}

// THE UPGRADE HAND-OVER (lane win-upgrade-pipe, 2026-10-04 — the owner's Windows box lost its agent at 2.369.205). The
// re-exec used to unlink the socket path, spawn the successor and exit. On POSIX the unlink frees the path. On WINDOWS
// the address is a NAMED PIPE (`\\.\pipe\vibespace-agentd-<sha1(root)>`): it cannot be unlinked and stays bound while ANY
// pipe instance of the old process is open — the successor reached `listen` first, got EADDRINUSE, and its error handler
// exited; then the old daemon exited too and the machine had no agent until the owner reran the install command.
// Two halves, both needed: the OLD daemon closes its listener BEFORE it starts the successor (bounded wait: a lingering
// local connection keeps a Windows pipe bound until the process exits — the successor's retry covers that tail), and the
// NEW daemon retries a busy address for a bounded time (the hop that installs THIS code is run by the OLDER daemon's
// code, which spawns before it lets go — only the new bundle's retry can save that hop). The singleton lock stays the
// authority: a retry happens only while the lock file names THIS pid, so a genuine second instance (refused at the lock
// long before it listens) never waits here. `timers` / `now` are injected so the win32-shaped test runs on any machine.
// B-43ba (主开发 r10388 (2a)): WHERE A SUPERVISOR STARTS THIS AGENT AGAIN (`supervised`), the hand-over is the EXIT ALONE — no successor.
// The upgrade has already repointed `current` (agentd.js landBundle), so the supervisor's own restart runs the new bundle, and the new
// agent adopts the living pipe sessions from their records. A detached successor under such a supervisor outlived the main and met the
// supervisor's restarts at the singleton lock — measured on a systemd 259 user unit: a start refused «already running» every
// RestartSec, never reaching the start limit (5 in 10 s), for as long as the successor lives. `release` frees the lock and the socket
// first, as the successor's start does (spawnNext). Not supervised: today's road, byte for byte.
function handOver({ server, spawnNext, exit, stay = null, supervised = false, release = null, log = () => {}, waitMs = 1500, timers = { setTimeout, clearTimeout } }) {
  let done = false;
  const go = (line) => {
    if (done) return; done = true;
    log(line);
    if (supervised) {
      log('upgrade hand-over: a supervisor starts this agent again — exit only, no successor (its restart runs the new bundle)');
      if (typeof release === 'function') { try { release(); } catch (e) { log(`upgrade hand-over: its lock or socket could not be released (${(e && e.message) || e}) — exiting anyway`); } }
      exit(0); return;
    }
    // B-147f: spawnNext answers whether the successor STARTED (a throw is one that did not, said). Started ⇒ this daemon exits as
    // before. NOT started (a full file table, the node binary gone) ⇒ THIS daemon STAYS — `stay` takes its lock and its socket
    // again: an exit here, of any code, left the machine with NO agent where nothing restarts it (a Windows logon task, a bare
    // start) and a restart loop's gap where something does. Only a stay that fails ends it, non-zero (75) for a supervisor
    let started = false;
    try { started = spawnNext() !== false; } catch (e) { log(`upgrade hand-over: the successor's start threw (${(e && e.message) || e})`); }
    if (started) { exit(0); return; }
    log('upgrade hand-over: the successor did not start — this daemon stays');
    if (typeof stay === 'function') { try { stay(); return; } catch (e) { log(`upgrade hand-over: it could not stay (${(e && e.message) || e}) — exit 75`); } }
    exit(75);
  };
  const t = timers.setTimeout(() => go(`upgrade hand-over: the listener did not close within ${waitMs} ms — starting the successor anyway (it retries a busy address)`), waitMs);
  try { server.close(() => { timers.clearTimeout(t); go('upgrade hand-over: listener closed — starting the successor'); }); }
  catch (e) { timers.clearTimeout(t); go(`upgrade hand-over: the listener would not close (${(e && e.message) || e}) — starting the successor anyway`); }
}
function listenWithRetry(server, addr, { onListening, onFatal, lockIsOurs = () => true, log = () => {}, everyMs = 250, forMs = 15000, now = Date.now, timers = { setTimeout } }) {
  const t0 = now();
  let tries = 0, up = false;
  server.once('listening', () => {
    up = true;
    if (tries) log(`listen: ${addr} free after ${tries} retr${tries === 1 ? 'y' : 'ies'} (${now() - t0} ms) — the previous daemon let go`);
    onListening();
  });
  server.on('error', (e) => {
    if (up || !e || e.code !== 'EADDRINUSE') { onFatal(e); return; }
    const ours = lockIsOurs();
    if (ours && now() - t0 < forMs) {
      if (tries++ === 0) log(`listen: ${addr} is still held (EADDRINUSE) — the singleton lock is ours, so the previous daemon is still exiting; retrying every ${everyMs} ms for up to ${Math.round(forMs / 1000)} s`);
      timers.setTimeout(() => { try { server.close(); } catch { } server.listen(addr); }, everyMs);
      return;
    }
    log(ours ? `listen: ${addr} still held after ${now() - t0} ms (${tries} retries) — giving up` : `listen: ${addr} is held and the singleton lock is not ours — not retrying`);
    onFatal(e);
  });
  server.listen(addr);
}

// B-43ba (主开发 r10388 (2a)): PURE — whether a SUPERVISOR starts this agent again, and by which mark. FIRST the product's own: the
// installer's unit line VIBESPACE_SUPERVISED=1 (scripts/vibespace-agentd-install.sh write_systemd_unit, beside Restart=always), read
// from this agent's OWN environment and never handed on (src/agent-env.js keeps it out of every child's). For a unit an OLDER
// installer wrote (no such line), the service manager's own, systemd.exec(5) (read 2026-12-08, the page labelled 262): «$SYSTEMD_EXEC_PID
// The PID of the unit process (e.g. process invoked by ExecStart=). The child process can use this information to determine whether
// the process is directly invoked by the service manager or indirectly as a child of another process by comparing this value with the
// current PID» — equal to THIS pid, and this process's own control group (/proc/self/cgroup's unified line) ending in the installer's
// unit for this root (vibespace-device-<key>.service, written by every installer with Restart=always). Neither ⇒ { by: null }: today's
// road (a launchd job, a Windows logon task, a start by hand, a successor). → { by: 'mark' | 'systemd' | null }
function supervisorOf({ env = {}, pid = 0, cgroupText = '', unit = '' } = {}) {
  if (env && env.VIBESPACE_SUPERVISED === '1') return { by: 'mark' };
  if (unit && pid > 0 && env && String(env.SYSTEMD_EXEC_PID || '') === String(pid) && insideUnitOf(cgroupText, unit) === true) return { by: 'systemd' };
  return { by: null };
}

// 主开发 r10955 M2: «INSIDE THE UNIT» HAS ONE MEANING, PURE — the hub's read (src/device-unit-cure.js insideOf: the shell's own group
// lines, the read's CG marks) and this agent (supervisorOf, handBackVerdict: /proc/self/cgroup) judge the SAME lines: the unified line
// («0::<path>») and the older kind's systemd line («<n>:name=systemd:<path>»); inside = one of them ends in «/<unit>». No such line ⇒
// null (not read); lines that all name something else ⇒ false. → true | false | null
const UNIT_GROUP_RE = /^(?:0::|\d+:name=systemd:)(.*)$/;
function insideUnitOf(cgroup, unit) {
  const lines = (Array.isArray(cgroup) ? cgroup : String(cgroup || '').split('\n')).map((l) => String(l).trim()).filter(Boolean);
  const paths = lines.map((l) => UNIT_GROUP_RE.exec(l)).filter(Boolean).map((m) => m[1]);
  if (!paths.length) return null;
  return !!unit && paths.some((p) => p.endsWith('/' + unit));
}

// B-43ba (主开发 r10388 (2b), r10399): PURE — whether a SUCCESSOR that finds itself under the installer's unit, without being its process,
// HANDS BACK (lets go of its lock and exits, so the unit's scheduled start takes over). An OLDER agent's update started it detached and
// exited; under a unit that keeps its processes the successor then lives outside the unit's watch while every restart of the unit meets
// its lock — measured: a start refused every RestartSec, the start limit never reached. It reads, in order: its own SYSTEMD_EXEC_PID
// (systemd.exec(5): «The PID of the unit process … by comparing this value with the current PID» — for a successor its parent's, never
// its own; absent, its manager is too old to say: STAY); its own control group (the installer's unit for its root, or STAY); then the
// unit's own state from its manager (`show`): it LEAVES only when Restart=always AND KillMode=process (the cured text: under the old
// text it ends with the main anyway; under a text a person changed nothing is guessed) AND ActiveState=activating with SubState=
// auto-restart (a start is scheduled). Any read missing or anything else ⇒ STAY: staying is the measured loop, every conversation
// kept; leaving with no start coming is a machine with no agent. → { ask: whether the unit's state is worth reading, verdict, why }
// 主开发 r10955 M1: A SUCCESSOR UNDER ITS UNIT HANDS BACK ON THE MANAGER's OWN WORD. Where SYSTEMD_EXEC_PID is ABSENT (the successor's
// environment is the old agent's, and a manager that never set it there never will), the hand-back ASKS the manager all the same: whether
// this process is the unit's own is the manager's to say — the unit's main process number (MainPID), which every manager answers. It
// LEAVES only on the same four words AND a MainPID that is not its own (0, none, while a start is scheduled). Where the variable is
// present, today's road (no MainPID asked or needed). Every doubt is STAY.
// B-43ba (主开发 r10402 R3): THE ONE DEFINITION OF «CURED», PURE — shared by the hub's cure (road (i)), the installer's read-back
// (scripts/vibespace-agentd-install.sh cure_unit_before_stop compares the same word) and the hand-back: its manager reads
// KillMode=process. OOMPolicy is written but NEVER required at a read-back (a manager too old to know the key answers nothing for it).
const CURED_KILL_MODE = 'process';
function curedOf(show) { return !!show && typeof show === 'object' && show.KillMode === CURED_KILL_MODE; }
function handBackVerdict({ env = {}, pid = 0, cgroupText = '', unit = '', show = null } = {}) {
  const sep = String((env && env.SYSTEMD_EXEC_PID) || ''), said = /^[0-9]+$/.test(sep);
  if (said && sep === String(pid)) return { ask: false, verdict: 'stay', why: 'it is its unit\'s own process, not a successor' };
  if (!unit || insideUnitOf(cgroupText, unit) !== true) return { ask: false, verdict: 'stay', why: 'it is not inside the installer\'s unit for its root' };
  if (!show || typeof show !== 'object') return { ask: true, verdict: 'stay', why: 'its unit\'s state was not read' };
  // r10967: no SYSTEMD_EXEC_PID and the manager names THIS process the unit's main — the ordinary start on such a manager (its unit
  // reads active and running, so the four words below would answer first): marked its own BEFORE they are judged, nothing more asked
  const main = String(show.MainPID === undefined ? '' : show.MainPID);
  if (!said && /^[0-9]+$/.test(main) && main === String(pid)) return { ask: true, verdict: 'stay', own: true, why: 'no SYSTEMD_EXEC_PID, and its manager names it its unit\'s main process' };   // r10958 (2): the ordinary start there
  const need = [['Restart', 'always'], ['KillMode', CURED_KILL_MODE], ['ActiveState', 'activating'], ['SubState', 'auto-restart']];   // curedOf's word
  const off = need.filter(([k, v]) => show[k] !== v);
  if (off.length) return { ask: true, verdict: 'stay', why: `its unit reads ${off.map(([k]) => `${k}=${show[k] === undefined ? '?' : show[k]}`).join(', ')}` };
  // r10955 M1: no SYSTEMD_EXEC_PID — the manager's own word on whose process this is (its own was answered above)
  if (!said && !/^[0-9]+$/.test(main)) return { ask: true, verdict: 'stay', why: `no SYSTEMD_EXEC_PID, and its unit's main process number was not read (MainPID=${main || '?'})` };
  return { ask: true, verdict: 'leave', why: `a successor under its unit (Restart=always, KillMode=process) with a start of the unit scheduled (activating, auto-restart)${said ? '' : `; its manager names another main process (MainPID=${show.MainPID})`}` };
}
/** r10955 M1: the properties the hand-back asks its manager for — MainPID only where the agent's own environment cannot say (PURE) */
function handBackProps(env = {}) {
  const props = ['ActiveState', 'SubState', 'Restart', 'KillMode'];
  return /^[0-9]+$/.test(String((env && env.SYSTEMD_EXEC_PID) || '')) ? props : [...props, 'MainPID'];
}
/** a manager's `show -p …` answer → { Name: value } (PURE) */
function parseShow(text) { const o = {}; for (const l of String(text || '').split('\n')) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1).trim(); } return o; }

module.exports = { reExecArgv, repointCurrent, handOver, listenWithRetry, supervisorOf, handBackVerdict, handBackProps, insideUnitOf, parseShow, curedOf, CURED_KILL_MODE };
