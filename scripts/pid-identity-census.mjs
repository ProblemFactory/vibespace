// THE PID CENSUS (B-1cc6, lane pid-identity-census — test-architecture §85 + test-pid-identity). A pid is never an
// identity: every signal / "is it alive" site in the server, the daemon, data/bin and the gate is a ROW naming what it
// signals and what proves the pid is still that process. An unlisted site is RED; a listed site whose proof is not on
// the page is RED; a row whose site is gone is DEAD.
//   identity  — goes through src/proc-identity.js (signalIdentity / aliveIdentity / sameProcess) or a gate built on it
//   starttime — the module's own pid+starttime proof (`guard` must sit within `win` lines above, or on the line)
//   scan      — the pid was read from a FRESH /proc / pgrep / cmdline scan in the same pass (`guard` = that scan)
//   handle    — the pid is this process's own ChildProcess handle (`guard` = the handle text on the line)
//   self      — process.pid
//   probe     — an existence probe whose answer never feeds a signal (display / a liveness wait). It asks beside the signal whether the program has ENDED
//               (hasEnded, vs_ended), in its own function, or its row says «ENDED: why not» (主开发 r19368). THE LIMIT: this sees who SIGNALS. A place that
//               takes a start alone for a life (no state asked), that asks whether the folder /proc/<pid> stands, or that goes by sameProcess (one that
//               has ended is the same process still) is quiet here: test-pid-identity holds the ones there are, each by a leg
//   user      — the owner named the pid in the process panel (his explicit kill)
//   legacy    — RETIRED (B-0bd4 U2, 主开发 r6722 / r6855): a birth-LESS record is never signalled anywhere (the keeper's last cmdline
//               rung left with U2) — a row of this kind is RED, dated or not
//   unknown   — RETIRED (B-5ee1, lane pid-identity-close): a recorded pid with no proof at all — a row of this kind is RED
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { gitEnvFrom } from './git-env.mjs';

export const SITE = /process\.kill\(|\bkill -(?:[0-9A-Z]|\$\{?)|\bkill \$\{?[A-Za-z_]|\bkill "\$\{?[A-Za-z_]|\bkill "?\$\(|\bpkill\b|\bkillall\b|tail --pid|\['kill'|\('kill'/;   // B-0bd4 U1 (F): + the DASHLESS `kill $P` (a TERM by default) the ssh kill hid behind; B-55ac: + `kill "$(cat <file>)"`, a file's number straight into a signal (the update's own, unseen here until then)
const COMMENT = /^\s*(\/\/|\/?\*|#)/;
const OP = 'data/bin/vibespace-opencode-op', RK = 'data/bin/vibespace-remote-keeper', CI = 'scripts/ci.mjs', AG = 'src/agentd/agentd.js', IN = 'scripts/vibespace-agentd-install.sh';
// [file, needle, kind, guard|why, signals, win = 12 lines above, sites = 1]
export const ROWS = [
  [OP, "try { process.kill(pid, 0); } catch (e) { if (e.code !== 'EPERM') return false; }", 'probe', 'existence half of the serve verdict (cmdline + uid read beside it)', 'nothing'],
  [OP, "process.kill(pid, 'SIGTERM')", 'identity', "bv !== 'same'", 'a recorded opencode serve: its RECORDED BIRTH judged same in the same call, after the cmdline+uid verdict (B-0bd4 U2 H: a birth-less record or a start not read now is refused, never signalled)', 14],
  [OP, "process.kill(child.pid, 'SIGTERM')", 'handle', 'child.pid', 'its own spawned serve'],
  [RK, 'function pidAlive(pid) { try { process.kill(pid, 0)', 'probe', 'liveness polls of the keeper\'s child', 'nothing'],
  [RK, "process.kill(m.childPid, 'SIGTERM')", 'identity', "\\(cv = childVerdict\\(m\\)\\) === 'ours'", 'a pipe-mode orphan claude, by its recorded birth alone, one read for the branch (B-0bd4 U2: a birth-less one is never signalled — the may-run mark; r7941 (1))', 14],
  [RK, "process.kill(m.childPid, 'SIGKILL')", 'identity', "proven\\(m, 'child'\\)", 'the same, 3 s later (re-proven)', 12],
  [RK, "process.kill(childPid, 'SIGTERM')", 'identity', "cvT === 'ours'", 'a takeover-adopted claude on the daemon\'s SIGTERM, its one read (cvT = childVerdict, r7941 (1); its own spawn: directChild.kill, the handle)', 12],
  [RK, "for (const role of targets) { if (proven(m, role)) { try { process.kill(m[role + 'Pid'], 'SIGTERM')", 'identity', 'proven\\(m, role\\)', 'stop: the child + the keeper, by their recorded births alone (U2: nothing signalled ⇒ «not stopped», nothing written)', 12],
  [RK, "&& proven(m, role)) { try { process.kill(m[role + 'Pid'], 'SIGKILL')", 'identity', 'proven\\(m, role\\)', 'stop: the survivors 2.5 s later (re-proven)', 12],
  ['deploy/docker/entrypoint.sh', 'kill -TERM "$child"', 'handle', '"$child"', 'the entrypoint\'s own $! child'],
  // 主开发 r8020: THE DEVICE INSTALLER the hub serves (/agentd-install.sh) and every paired machine runs — its lock holds a bare pid, so
  // a signal reaches only the process the check saw: its start read at the check and again (vs_same_proc) at every signal
  [IN, 'kill -$3 "$1" 2>/dev/null || true', 'starttime', 'vs_same_proc "\\$1" "\\$2" ""', 'the running agent the check saw, by its start read again at this signal (signal_seen: TERM, then KILL after the wait)', 4],
  [IN, 'if [ -n "$OLDPID" ] && kill -0 "$OLDPID" 2>/dev/null; then', 'probe', 'the take-over: this root\'s lock pid, alive? (its stop is end_seen\'s) — ENDED: `ps` names one that has ended «<defunct>», never the agent; one that cannot say leaves the lock, and the new agent clears it (its own row asks)', 'nothing'],
  [IN, 'if [ -n "$SP" ] && kill -0 "$SP" 2>/dev/null; then', 'probe', 'the retire: a retired sibling\'s lock pid, alive? (its stop is end_seen\'s) — ENDED: `ps` names one that has ended «<defunct>», never the agent; one that cannot say ends nothing', 'nothing'],
  [IN, '{ kill -0 "$P" 2>/dev/null && ! vs_ended "$P"; } || return 1', 'probe', 'daemon_up: the new agent\'s lock pid, alive? (reported only)', 'nothing'],
  [IN, '|| [ "$lp" != "$bp" ]; } && kill -0 "$lp" 2>/dev/null && ! vs_ended "$lp"; then', 'probe', 'the hub\'s teardown (B-a40d, r8749 / r8804): the lock\'s number of an agent no record proves, alive? (LEFT and said, never signalled)', 'nothing'],
  [IN, 'if [ -z "$cs" ]; then kill -0 "$cp" 2>/dev/null && ! vs_ended "$cp" && vs_td_left', 'probe', 'the hub\'s teardown: a conversation whose meta has no start, alive? (left «no-birth» and said, never signalled)', 'nothing'],
  [IN, 'kill -0 "$bj" 2>/dev/null && [ $((SECONDS - t0)) -lt $((lim - 10)) ]', 'probe', 'the hub\'s teardown (r8930 (2)): its OWN background child — launchd\'s stop it asked — still running? (waited for until 10 s of the budget are left, never signalled) — ENDED: its own child: the shell collects it', 'nothing'],
  [IN, 'stop it yourself and run this command again: kill $OLDPID"', 'user', 'a command PRINTED for the person — the start not read, the installer sent nothing', 'a pid the person names', 12, 2],
  [IN, 'stop it yourself: kill $SP"', 'user', 'a command PRINTED for the person — the start not read, the installer sent nothing', 'a pid the person names', 12, 2],
  [IN, 'stop it yourself, then run this command again: kill $OLDPID"', 'user', 'a command PRINTED for the person — the start not read again after the stop signal (r8037): nothing more sent', 'a pid the person names'],
  [IN, 'stop it yourself, then run this command again: kill $bp"', 'user', 'a command PRINTED for the person — the agent its own record names, its start not read (the lost-lock cover, r8036): nothing sent', 'a pid the person names', 12, 2],
  [CI, "process.kill(child.pid, 'SIGKILL'", 'handle', 'child.pid', 'a held gate child'],
  [CI, 'process.kill(-child.pid, sig)', 'handle', '-child.pid', "the heavy run's own build group (runBuildAsync, spawned detached) BEFORE its leader's exit is seen (`exitCode` and `signalCode` still null): the run's signal handler, its cleanup and the build's own 600 s bound — the leader is unreaped, the group is ours (主开发 r7553, lane bl-ci)"],
  [CI, 'process.kill(o.pid, sig)', 'starttime', 'sameProcess\\(o,', 'the reaper\'s victims (own copy: rows from the same /proc pass; a starttime-less row is never signalled, said — B-5ee1)'],
  [CI, 'const alive = (pid) => { try { process.kill(pid, 0)', 'probe', 'the reaper\'s liveness wait — ENDED: the reaper\'s wait is bounded, and a lock\'s record names its command line, which one that has ended has not', 'nothing'],
  ['src/agentd/stream-screen.js', 'try { process.kill(pid, 0); return true; } catch (e) { return !!(e && e.code === \'EPERM\'); }', 'probe', 'lane machine-needs-at-pairing pick 2: is the ffmpeg fetch still running (its PowerShell\'s pid in ffmpeg.fetching, written within 2 h) — the answer only holds the hub\'s install slot; a recycled pid reads ALIVE (fail closed: the hub\'s own bound frees the slot) — ENDED: Windows alone: a process there has no such state', 'nothing'],
  ['src/server/conversation-deliver.js', 'try { process.kill(n, 0); return stands(); }', 'probe', 'lane queued-is-not-woke: a held frame\'s wrapper pid (its own sidecar) at the boot sweep — a recycled pid reads ALIVE, which keeps the frame and its unit counted (fail closed); only a DEAD pid lets the hub settle it', 'nothing'],
  [CI, "process.kill(-old.pid, 'SIGTERM')", 'scan', 'looksLikeHeavyRun\\(old\\.pid\\)', 'a superseded heavy run (lock record, its cmdline read now)'],
  // B-0bd4 U1: the interrupt's birth-less SIGINT rung RETIRED (src/adapters/claude-code.js) — no birth: the second step is withheld and SAID once
  [AG, 'let alive = false; try { process.kill(pid, 0)', 'probe', 'a claude lock pid — discovery liveness — ENDED: pidLooksClaude beside it: one that has ended has no command line', 'nothing'],
  [AG, 'try { process.kill(pid, 0); alive = !PI.hasEnded(pid); }', 'probe', 'a session pid — discovery liveness', 'nothing'],
  [AG, 'try { process.kill(m.childPid, 0); }', 'probe', 'the existence half of _childAlive (adoption liveness); signals need _childProven', 'nothing'],
  [AG, "process.kill(m.childPid, 'SIGTERM')", 'identity', '_childProven\\(m(, seen\\.v)?\\)', 'a session child on TERMINATE (fixed: was _childAlive, which assumed alive when unverifiable); r7364: the proof is the press\'s one verdict, handed in'],
  [AG, "process.kill(m.childPid, 'SIGKILL')", 'identity', '_childProven\\(m\\)', 'the same, 2.5 s later (fixed)'],
  ['src/browser-facts.js', "try { process.kill(pid, 0); } catch (e) { return !!(e && e.code === 'EPERM'); }", 'probe', 'pidAlive: existence + zombie; identity is sameProcess (proc-identity)', 'nothing'],
  ['src/cli-identity.js', 'kill -0 "$1" 2>/dev/null && return 0', 'probe', 'shell liveness inside the CLI identity fns — ENDED: beside vs_same_proc, whose «zombie» is what is said of it; alone it is the honest edge test-writer-sweep states', 'nothing'],
  // int237: daemon-orphan-end's `end-daemon` op (a paired machine's daemon with no browser) — the keeper's endProcess shape
  ['src/browser-serve.js', "try { process.kill(pid, 'SIGTERM'); } catch { /* gone */ }", 'starttime', 'same\\(\\)', 'a daemon with no browser the hub named by pid+starttime (end-daemon)', 8],
  ['src/browser-serve.js', "if (same()) { try { process.kill(pid, 'SIGKILL')", 'starttime', 'same\\(\\)', 'the same, 5 s later'],
  ['src/codex-reset-helper.js', 'process.kill(-child.pid, sig)', 'handle', '-child.pid', 'its own reset child\'s group'],
  // lane cli-self-measure: the long-lived-token measurement moved from the script into src/claude-oat-probe.js — every kill is a
  // CLI process group THIS process spawned under strace (detached: its own group), by the spawn handle
  ['src/claude-oat-probe.js', "process.kill(-c.pid, 'SIGKILL')", 'handle', '-c.pid', 'killAll: the tracer groups it spawned (LIVE: added at spawn, dropped at exit) — the hub gone (IPC disconnect), a SIGTERM, the deadline; the kernel ends their tracees (strace --kill-on-exit = PTRACE_O_EXITKILL)'],
  ['src/claude-oat-probe.js', "process.kill(-child.pid, 'SIGKILL'); } catch { }", 'handle', '-child.pid', 'the tracer group it spawned — at the belt\'s first escape, at a variant\'s end (only while its handle has not exited), and at the mint variant\'s end by design (lane oat-add-door: setup-token waits for a code for ever — the tracer\'s group, its handle live); the kernel ends the tracees with it (acceptance r2 item 4: no pid is ever read from the trace)', 12, 3],
  ['src/claude-oat-probe.js', "process.kill(-vc.pid, 'SIGKILL')", 'handle', '-vc.pid', 'the --version run\'s tracer group (law D: through the one launcher) — at its 60 s cap, and after it if its handle has not exited', 12, 2],
  ['src/server/child-starter.js', "process.kill(-c.pid, 'SIGKILL')", 'handle', '-c.pid', 'the old road\'s SESSION child\'s own group (B-323e\'s remainder, r2689: started detached by this process, so its pid is the group\'s id): at the child\'s exit and at the bound — the person\'s login-shell look'],
  ['src/server/child-starter-proc.js', "process.kill(-c.pid, 'SIGKILL')", 'handle', '-c.pid', 'the starter\'s SESSION child\'s own group (B-323e\'s remainder, r2689: started detached by this process, so its pid is the group\'s id): at the child\'s exit, at the bound and at the starter\'s end — the person\'s login-shell look'],
  ['src/agentd/program-act.js', 'process.kill(-c.pid, sig)', 'scan', 'gone && !left\\(\\)', 'the npm, or a program\'s own updater, that a person\'s press started on that machine (row B-6631), its whole group: started detached by this process. Before its leader\'s exit is seen the group is ours by the handle; behind it only on PROOF that one of ours is alive (`left`: no live process holds that number, and a proc-identity membersOf member, pgrp = the child\'s pid, start ≥ the child\'s), else nothing is sent'],
  ['src/server/vault-run-door.js', 'process.kill(-child.pid, sig)', 'handle', '-child.pid', 'its own vibespace-vault run child\'s group (spawned detached): its timeout, a vault lock, the caller gone, the hub\'s exit'],
  ['src/server/provider-test.js', "process.kill(-held, 'SIGKILL')", 'scan', 'PI\\.stateOf\\(held\\)', 'the provider Test\'s own CLI group AFTER the leader\'s exit (the drain\'s end, or the bound inside it) — only on PROOF a member of ours is alive: no live process holds that number (else reused, nothing sent), and the pipe still held past the exit or a proc-identity membersOf member (pgrp = the child\'s pid, field-22 start ≥ the child\'s) — cli-models-door\'s law (lane lg-providers chain cure)'],
  ['src/server/provider-test.js', "process.kill(-child.pid, 'SIGKILL')", 'handle', '-child.pid', 'the provider Test\'s own CLI group BEFORE its leader\'s exit is seen (spawned detached; `exited` still false): the 60 s bound — the leader is unreaped, the group is ours (lane lg-providers U4)'],
  ['src/server/cli-models-door.js', "process.kill(-child.pid, 'SIGKILL')", 'handle', '-child.pid', 'its own `agy models` listing\'s group BEFORE the leader\'s exit is seen (spawned detached; lane agy-models-report round 3 law 1): the 20 s timeout or the 64 KiB cap — the leader is unreaped, the group is ours'],
  ['src/server/cli-models-door.js', "process.kill(-held, 'SIGKILL')", 'scan', 'proof\\.ok', 'the same group AFTER the leader\'s exit — only on PROOF a member of ours is alive: no live process holds that number (else reused, nothing sent), and the pipe still held past the exit or a proc-identity membersOf member (pgrp = the child\'s pid, field-22 start ≥ the child\'s) — no proof, nothing sent'],
  ['src/mounts.js', 'process.kill(-child.pid, sig)', 'handle', '-child.pid', 'its own direct rclone run\'s group (spawned detached, B-1e09): its bound, a vault lock, the caller gone, the hub\'s exit — only while its leader is unreaped (never after its close)'],
  // r14130 M10 (B-1e09, lane lg-providers): src/mounts.js sweepDirectOrphans — a marked rclone of a hub provably gone is signalled through
  // proc-identity's signalIdentity, by the identity read BEFORE its environment was. No row: signalIdentity is the identity road
  // B-6bb9: what a vibespace-vault run left (a stray that carries the run's MARK) is signalled through proc-identity's signalIdentity, by the pid AND the start src/mark-carriers.js read it with. No row: that is the identity road
  ['src/desktop-display.js', 'function numberStands(pid) {', 'probe', 'the existence half of desktop-display.sameProcess (pid+starttime) — ENDED: pidAlive, right below it, asks; the browser keeper\'s look at each call reads no file (round 378), and its tick asks', 'nothing'],
  ['src/desktop-serve.js', 'const signalAll = (pids, sig) => { for (const p of pids) { try { process.kill(p, sig)', 'starttime', 'partIsOurs|display\\.sameProcess', 'a desktop session\'s proven parts', 16],
  ['src/desktop-serve.js', "if (leaderPid) { try { process.kill(-leaderPid, 'SIGTERM')", 'starttime', 'partIsOurs|leaderPid = ', 'the proven leader\'s group', 24],
  ['src/desktop-serve.js', "if (leaderPid) { try { process.kill(-leaderPid, 'SIGKILL')", 'starttime', 'partIsOurs|leaderPid = ', 'the proven leader\'s group', 28],
  ['src/device-mount.js', "process.kill(-rc.pid, 'SIGKILL')", 'handle', '-rc.pid', 'its own rclone'],
  ['src/device-mount.js', 'const kernel = () => { try { process.kill(pid, 0); return false; }', 'probe', 'B-323e its follow (主开发 r1782 (3)): lifeOf, a stuck unmount child\'s witness when its caller gives none, with no /proc or for a pid /proc says nothing of — a recycled pid reads ALIVE, which keeps that mount point «hung» for that process\'s life — ENDED: asked where the table says nothing; its state is read first', 'nothing'],
  ['src/device-mount.js', "process.kill(rc.pid, 'SIGTERM')", 'handle', 'rc.pid', 'its own rclone'],
  ['src/harnesses/claude.js', 'kill -TERM "$1" 2>/dev/null && echo "SWEPT:$1"', 'scan', 'vs_is_cli "\\$1"', 'a transcript writer (fd scan + vs_is_cli, same pass)', 3],
  ['src/harnesses/claude.js', 'kill -0 "$pid" 2>/dev/null || continue', 'probe', 'lock liveness in the sweep — ENDED: vs_claude_kill reads its program: one that has ended has none', 'nothing'],
  ['src/harnesses/codex.js', 'kill -TERM "$1" 2>/dev/null && echo "SWEPT:$1"', 'scan', 'vs_sid_of "\\$1"', 'a transcript writer (fd scan + its thread id, same pass)', 3],
  ['src/agentd/worker-pool.js', "process.kill(process.pid, 'SIGKILL')", 'self', 'process.pid', 'itself'],
  ['src/server/child-starter-proc.js', "process.kill(process.pid, 'SIGKILL')", 'self', 'process.pid', 'itself'],   // 主开发 r18809 (lane bl-storage): the starter at its end while the log of a start still stands on a drive that does not answer
  ['src/left-behind.js', "try { process.kill(Number(m.pid), 'SIGTERM'); sent.push(m); }", 'starttime', 'same\\(first, m\\)', 'B-69a7 (c): a left-behind row on macOS, a person\'s press — its lstart read again at the signal (endPs), to that pid alone'],
  ['src/left-behind.js', "if (same(t, m)) { try { process.kill(Number(m.pid), 'SIGKILL')", 'starttime', 'same\\(t, m\\)', 'the same, after the grace: its lstart read again'],
  ['src/proc-identity.js', 'const kill = opts.kill || ((p, s) => process.kill(p, s));', 'identity', "verdict !== 'same'", 'THE choke point: a recorded identity judged same now'],
  ['src/hosts.js', 'kill -0 "$pid" 2>/dev/null && ! vs_ended "$pid" && { echo "LOCK', 'probe', 'a remote lock — listing only', 'nothing'],
  ['src/hosts.js', 'kill -TERM ${p} && echo VS_OK', 'starttime', "then if vs_same_proc \\$\\{p\\} '\\$\\{t\\}'; then kill", 'a remote CLI the owner named: its number and the start its row carried, proven again on the signal\'s own line (B-55ac; vs_is_cli beside it)', 0],
  ['src/mounts.js', 'try { process.kill(pid, 0); return Math.floor(process.uptime() * 100); }', 'probe', 'cpu-ticks fallback on no-/proc — ENDED: where there is no table to read', 'nothing'],
  ['src/machine-mounts.js', 'const kernel = () => { try { process.kill(pid, 0); return false; }', 'probe', 'B-323e (lane bl-machines-b): heldChild\'s witness with no /proc, or for a pid /proc says nothing of — a held probe child still there; a recycled pid reads ALIVE, which keeps the single flight held (fail closed: no second child stacked); only a DEAD pid releases it — ENDED: asked where the table says nothing; its state is read first', 'nothing'],
  ['src/opencode-serve.js', "try { process.kill(pid, 0); } catch (e) { if (e.code !== 'EPERM') return false; }", 'probe', 'the serve record\'s liveness (verdict reads cmdline beside it)', 'nothing'],
  // B-0bd4 U1: src/opencode-serve.js signalServe's birth-less rung RETIRED — a serve record with no birth is never signalled (every door says «not stopped»)
  ['src/peer-messaging.js', "try { process.kill(pid, 0); } catch (e) { if (e.code !== 'EPERM') return false; }", 'probe', 'a peer\'s lock liveness', 'nothing'],
  ['src/plugins/frp.js', "try { process.kill(pid, 'SIGTERM'); } catch { }   // THAT process only", 'starttime', 'const start = startOf\\(pid\\);', 'the person\'s own take-over (B-1217 its round, 主开发 r2175 (1)): the pid file\'s process read again — its number, its start and that it is a relay client — in the same tick as the signal; never the watch, the boot, a timer or a token', 4],
  ['src/plugins/frp.js', "if (pid) { try { process.kill(pid, 'SIGTERM')", 'starttime', 'ownRunPid\\(\\)', 'its OWN run: the pid and start time it recorded at its start (B-1217 — another instance\'s client is never signalled)', 4],
  // B-55ac: two commands PRINTED for the person about an old device agent on ANOTHER machine — this hub sends nothing
  ['src/dial-health.js', "'launchctl bootout gui/$(id -u)/cc.vibespace.device.device-<x>', 'kill $(cat ~/.vibespace/device@<x>/state/agentd.lock)'", 'user', 'a command shown to the person, to type on a Mac whose agent this hub cannot reach', 'a pid the person names'],
  ['src/dial-health.js', "'systemctl --user disable --now vibespace-device-device-<x>.service', 'kill $(cat ~/.vibespace/device@<x>/state/agentd.lock)'", 'user', 'the same, on Linux', 'a pid the person names'],
  ['src/plugins/proc.js', 'function pidAlive(pid) { try { process.kill(pid, 0)', 'probe', 'plugin liveness — ENDED: each caller reads its command line beside it: one that has ended has none', 'nothing'],
  // B-55ac (主开发 r16088): Stop's plain signal goes through signalIdentity (the identity road: no row); this is its one act with the highest rights
  ['src/plugins/tailscale.js', 'if vs_same_proc "$1" "$2"; then kill -TERM "$1"; else exit ${WITHHELD}; fi', 'identity', 'vs_same_proc "\\$1" "\\$2"', 'its own tailscaled, started through sudo (its start read again on the line above the signal)', 0],
  // B-55ac: the two rows of kind `scan` of this machine's presses (Terminate in src/routes/sessions.js, an orphaned listener's Kill in
  // src/port-forward.js: a bare number and the kind of what holds it) LEFT — both end through src/server/page-end.js → signalIdentity
  // B-b2d3 step 2 (主开发 r5028 / r5032, lane nl-starts): the duplicate retire's row of kind `scan` (a `pgrep -f <socket path>`, SIGTERM to every
  // pid it named) LEFT WITH THE SEARCH — the retire now signals only its held records through proc-identity's signalIdentity (its own row)
  // B-fb3d (lane bl-paired-term, 主开发 r15172): a paired machine's held terminal — texts run by THAT machine's sh over the mark the held program's own first sh wrote
  ['src/spawn/dial-hold.js', 'unknown-identity) if kill -0 "$P" 2>/dev/null && ! vs_ended "$P"; then ST=nobirth; else ST=dead; fi;;', 'probe', 'a mark with no birth to compare: does its number still answer? (it is LEFT then and said, «no birth», never signalled)', 'nothing'],
  ['src/spawn/dial-hold.js', 'kill -$g "$P" 2>/dev/null', 'identity', 'vs_same_proc "\\$P" "\\$T" "\\$B" \\|\\| break', 'STOP: the held program by its recorded start and boot, proven again on the line above each of its three signals (hangup, stop, force)', 1],
  ['src/spawn/dial-hold.js', 'vs_hold_end() { vs_same_proc "$1" "$2" "$CB" && kill -$3 "$1" 2>/dev/null; }', 'identity', 'vs_same_proc "\\$1" "\\$2" "\\$CB" && kill', 'a window\'s client left behind by an agent that is proven gone (主开发 r15737): its shell (hangup), then itself (force; a program with no holder: a hangup first) — each by its own recorded start and boot, read in the same line as the signal', 0],
  ['src/server/bridge-watch.js', 'kill = (pid, sig) => process.kill(pid, sig)', 'scan', 'procRoot', 'listOrphans: cmdline+stat read in the same pass', 2],
  ['src/server/browser-cli-install.js', "process.kill(-child.pid, 'SIGTERM')", 'handle', '-child.pid', 'its own installer'],
  ['src/server/browser-installs.js', "if (group) { try { process.kill(-pid, 'SIGTERM')", 'starttime', 'F\\.sameProcess\\(pid, starttime\\)', 'a stalled install step (pid+starttime)', 3],
  ['src/server/browser-installs.js', "try { process.kill(pid, 'SIGTERM'); return true; } catch { return false; }", 'starttime', 'F\\.sameProcess\\(pid, starttime\\)', 'the same, not a group leader', 3],
  ['src/server/browser-keeper.js', "try { process.kill(pid, 'SIGTERM'); SL.noteSignal(pid, site, 'SIGTERM', now(), starttime); } catch { /* gone meanwhile */ }", 'starttime', 'same\\(\\)', 'a launched Chrome (pid+starttime)', 8],
  ['src/server/browser-keeper.js', "if (same()) { try { process.kill(pid, 'SIGKILL')", 'starttime', 'same\\(\\)', 'the same'],
  ['src/server/browser-keeper.js', "try { process.kill(rec.pid, 'SIGTERM'); SL.noteSignal(rec.pid, 'the keeper: its stop', 'SIGTERM', now(), rec.starttime); } catch { /* gone */ }", 'starttime', "v === 'ours'", 'a browser record (pidVerdictOf: pid+starttime)', 6],
  ['src/server/browser-keeper.js', "if (F.pidAlive(rec.pid) && F.sameProcess(rec.pid, rec.starttime)) { try { process.kill(rec.pid, 'SIGKILL')", 'starttime', "v === 'ours'", 'the same — B-346d (主开发 r9284): its pid and start read again at the signal', 8],
  // lane usage-fold-worker-exit-hook: THE re-raise past a join bound (usage-index, search-index and the usage ledger's fold workers)
  ['src/server/exit-hook.js', "process.kill(process.pid, 'SIGTERM')", 'self', 'process.pid', 'itself'],
  ['src/server/exit-hook.js', "process.kill(process.pid, 'SIGKILL')", 'self', 'process.pid', 'itself'],
  ['src/server/hub-port.js', "process.kill(process.pid, 'SIGTERM')", 'self', 'process.pid', 'itself'],   // the separation, M1 lane B, B2b: a piped hub whose link died or was refused ends through its own shutdown — never its own listener
  ['src/store-exit-keeper.js', "process.kill(process.pid, 'SIGKILL')", 'self', 'process.pid', 'itself'],   // lane hub-loop-stalls commit 2 r4 (MUST 2): the writer's exit keeper ends its own process at the exit's bound
  // lane stream-mic-road: a Mac's Core Audio daemon BY NAME — restarted as root inside the virtual microphone's install / removal
  // (the plug-in loads only into a fresh coreaudiod: the probe's measured restart), after the owner's administrator password
  ['src/mic-install.js', "const RESTART_COREAUDIO = 'launchctl kickstart -kp system/com.apple.audio.coreaudiod || killall coreaudiod';", 'scan', 'coreaudiod', 'the Mac\'s Core Audio daemon, by its name at that moment (launchd\'s kickstart first)'],
  ['src/server/ops-routes.js', 'process.kill(_selfUpdate.pid, 0); return res.json', 'probe', 'an in-flight self-update (in-memory spawn record) — answer only — ENDED: its own child: node collects it', 'nothing'],
  ['src/server/ops-routes.js', 'process.kill(_selfUpdate.pid, 0); running = true;', 'probe', 'the same — status only — ENDED: its own child: node collects it', 'nothing'],
  ['src/server/ops-routes.js', 'process.kill(row.pid, 0); live = !require(', 'probe', 'a CI run record — status only', 'nothing'],
  ['src/server/session-stdout.js', 'if (!HAS_PROC) { try { process.kill(pid, 0)', 'probe', 'no-/proc liveness — ENDED: where there is no table to read', 'nothing'],
  ['src/server/vault-files.js', "try { process.kill(pid, 0); return true; } catch (e) { return !!(e && e.code === 'EPERM'); }", 'probe', 'lane lg-vault-file: the boot sweep of a stale <id>.vfile.tmp-<pid>-<hex> (another live process\'s temp newer than a minute is kept) — existence probe only; signals nothing — ENDED: a minute at most: the file\'s age decides beside it', 'nothing'],
  ['src/server/vault-engine.js', "try { process.kill(pid, 0); return true; } catch (e) { return Boolean(e && e.code === 'EPERM'); }", 'probe', 'boot sweep of orphan vault.json.tmp-<pid>-<hex> files (existence probe only; signals nothing) — ENDED: a minute at most: the file\'s age decides beside it', 'nothing'],
  // B-55ac: the System panel's six signals. This machine's two rows (`user`: a bare number, and a probe after it) LEFT: they end through
  // src/server/page-end.js → signalIdentity, and what is read afterwards is that process's own identity
  ['src/server/sysinfo-wiring.js', '&& kill -${sig} ${p} 2>/dev/null; then', 'starttime', "if vs_same_proc \\$\\{p\\} '\\$\\{t\\}' && kill", 'a process of a paired machine the panel showed: its number and the start its row carried, proven again on the signal\'s own line', 0],
  ['src/server/window-targets-engine.js', 'const pidAlive = (pid) => { try { process.kill(pid, 0)', 'probe', 'a window\'s pid — liveness for listing', 'nothing'],
  ['src/session-store.js', 'try { process.kill(pid, 0); } catch { return false; }', 'probe', 'a claude lock pid (isLockClaude proves procStart)', 'nothing'],
  ['src/vnc.js', "try { process.kill(own.pid, 'SIGTERM'); } catch { return false; }", 'starttime', 'procStart\\(own\\.pid\\) !== own\\.start', 'its own VNC server (pid+start)', 3],
  ['src/writer-sweep.js', 'vs_same_proc "$cpid" "$cst"; then kill -TERM "$cpid"', 'identity', 'vs_same_proc "\\$cpid" "\\$cst"', 'a daemon session\'s CLI (its meta startTime still names it)', 0],
  ['src/writer-sweep.js', 'else kill -0 "$2" 2>/dev/null && ! vs_ended "$2"; fi', 'probe', 'B-a69b: does a record still name its process (vs_rec_lives) — a record that holds no birth; one that does is asked by vs_same_proc. It ends nothing: the look for a run that still stands lists it (a resume goes into it, or is refused by name), and the sweep passes over the program of a fork or of a window on another conversation', 'nothing'],
  ['src/writer-sweep.js', 'kill -0 "$cpid" 2>/dev/null && ! vs_ended "$cpid" && echo "UNPROVEN:$cpid"', 'probe', 'B-0bd4 U1: a birth-less daemon meta\'s pid — does it answer (UNPROVEN: the resume is refused by name, never a signal)', 'nothing'],
  // int237: fork-flag-server-side's fork-resumed-parent kill — the pid is the lock the proof step read in the same pass
  ['src/ws-create.js', "try { process.kill(Number(lock.pid), 'SIGKILL'); } catch { }", 'scan', 'captureForkProof\\(', 'a pending fork\'s own CLI holding its parent\'s id (B-8b7b: the lock dir, the ppid walk to its wrapper and lockWrittenByItsPid read in the same proof step, 2 sightings)'],
  // B-318f (主开发 r8919 / r8920, lane bl-chat-c): the Terminate's SIGTERM by number to each dtach master the scan named LEFT — a local
  // conversation's end signals its holder first, then each master and its wrapper, through proc-identity's signalIdentity (identities
  // read in the scan's own pass); a remote conversation's local half the same, in one turn. No row: signalIdentity is the identity road
  ['src/proc-identity.js', 'kill -9 $P 2>/dev/null; true;', 'identity', 'vs_same_proc "\\$P" "\\$T"', 'a remote session\'s CLI (the ssh kill\'s second step: its birth read again — B-0bd4 U1: a birth-less meta is never signalled)', 0],
  ['src/proc-identity.js', '[ -n "$P" ] && kill $P 2>/dev/null;', 'identity', 'vs_same_proc "\\$P" "\\$T"', 'the ssh kill\'s TERM (dashless, B-0bd4 U1 (F)): only a P its recorded birth names — a birth-less one is UNPROVEN, never signalled', 0],
  ['src/mic-install.js', '( sleep "$VS_MIC_WAIT"; kill $pid 2>/dev/null ) & w=$!', 'handle', 'kill $pid', 'the shell\'s own background job ($! of its osascript, the line above) at the wait\'s end — never a recorded pid'],
  ['src/mic-install.js', 'wait $pid; rc=$?; kill $w 2>/dev/null', 'handle', 'kill $w', 'the shell\'s own timer job ($! the line above) once the wait ended'],
  // lane jobs-memory-bound, acceptance round 5 (the ruling: what a task LEAVES running is stopped at its end): on a rung without a
  // scope, the processes of the wrapper's OWN process group (pgrp = its pid, read off a fresh /proc scan in the same pass, each
  // with its starttime) — the engine's stop of what a service KEPT goes through src/proc-identity.js (no row of its own)
  ['data/bin/job-wrapper.js', "if (termed.has(termKey(p)) || !same(p)) return false; const rec = { at: Date.now(), pass }; termed.set(termKey(p), rec); try { process.kill(p[0], 'SIGTERM'); rec.ok = true; return true; } catch { return false; } };", 'starttime', '!same\\(p\\)', 'EVERY delivery of a stop (round 9: termOnce, ONE signal per pid per stop step — its group\'s, its scope\'s (round 10: a natural end\'s leftovers too), a stopped service\'s escapees; the job\'s main by its handle, the row above, in the same table; what the engine\'s group signal reached is marked, never signalled again) — every row from a fresh /proc read, its start re-read on the line'],
  ['data/bin/job-wrapper.js', "if (termed.has(termKey(p)) || !mainLive()) return false; if (mainKept()) { sayMainKept(sig); return false; } const rec = { at: Date.now(), pass: 'stop' }; termed.set(termKey(p), rec); try { process.kill(child.pid, sig); rec.ok = true; return true; } catch { return false; } };", 'handle', 'child.pid', 'B-2c5c round wwa7r2uc1: a main that IS the hub is never signalled (the kept test first) — the job\'s MAIN (round 10: its identity the HANDLE the wrapper spawned — signalled only while the handle is live: exitCode and signalCode null, not reaped, so its pid is no other process\'s; nothing after its exit — r9 re-read /proc/<pid>/stat after the reap and a process that held the pid since got the stop) — once, through the stop\'s one table'],
  ['data/bin/job-wrapper.js', "const killNow = (p) => { if (!same(p)) return false; try { process.kill(p[0], 'SIGKILL'); return true; } catch { return false; } };", 'starttime', '!same\\(p\\)', 'what is still there once the stop\'s ONE clock is out (round 8: the group and a stopped service\'s marked processes rescanned until a pass finds none) — by force, each row from a fresh /proc scan, its start re-read on the line'],
];
// the persisted pids — each record and what its signal proves (a record with no starttime cannot be signalled by proof)
export const RECORDS = [
  ['jobs pid.json', 'data/bin/job-wrapper.js', 'bootId: bootId()', 'pid+starttime+bootId'],
  ['agentd session meta childPid', AG, 'startTime: born.token', 'birth token (l<ticks> | u<lstart, C locale, UTC: B-0bd4 U1> | w<FILETIME>: B-0bd4 U0, the Windows birth); an unread one said (birth: unread), never signalled'],
  ['agentd own pid file state/agentd.pid (+ state/agentd.birth)', AG, "JSON.stringify({ pid: process.pid, start: born.token, boot: PI.bootToken()", 'B-0bd4 U1 (r6740): the agent\'s own birth beside its bare pid file — whoever ends an agent by its pid proves it by this record'],
  ['data/hub-run.json, the server\'s own mark', 'src/server/hub-memory.js', 'pid: self.pid, starttime: self.starttime, bootId: self.bootId', 'pid+starttime+bootId (B-55ac: what scripts/hub-stop.mjs proves this folder\'s server by; data/server.pid beside it is a number alone and counts only with its file\'s time AND the server\'s shape)'],
  ['browser-profiles.json browsers{} (keeper)', 'src/server/browser-keeper.js', 'starttime', 'pid+starttime'],
  ['a paired machine\'s <ns>.webmcp.json (the process a launch\'s WebMCP pair was laid on)', 'src/browser-serve.js', '{ pid: info.pid, starttime: born }', 'never signalled (asked only whether that very process stands): pid+starttime; not written where no start can be read'],
  ['desktop serve record pids/starts', 'src/desktop-serve.js', 'rec.starts[part]', 'pid+starttime'],
  ['plugins.json tailscale run', 'src/plugins/tailscale.js', 'rec.run = { pid: child.pid, start: born.token || null, bootId: PI.bootToken()', 'start token + bootId (B-55ac: the number alone in tailscaled.pid is never signalled; a program an older build started is proven by its own socket among its arguments and taken into the record)'],
  ['vnc own', 'src/vnc.js', 'own.start', 'pid+start'],
  ['xpra install slot', 'src/install-slot.js', '<pid> <starttime> <lock>', 'pid+starttime (shell)'],
  ['ci heavy lock / reaper rows', CI, 'looksLikeHeavyRun(', 'cmdline now (lock) · starttime (reaper rows)'],
  ['session-meta wrapper/pty pids', 'src/claude-lock-capture.js', 'wrapperPidOf(', 'never signalled (ppid depth only)'],
  ['remote keeper meta childPid/keeperPid', RK, 'keeperStart: startToken(process.pid), childStart, bootId', 'start token + bootId (a birth-less meta: never signalled, never re-recorded — B-0bd4 U2)'],
  ['opencode serve record', 'src/opencode-serve.js', 'start: state.start, bootId: state.bootId', 'start token + bootId (B-0bd4 U1: a birth-less record is never signalled, «not stopped»)'],
  ['opencode serve record on a paired machine (the op)', OP, "start: born.token || null, bootId: boot || null", 'start token + bootId at its spawn (B-0bd4 U2 H: a birth-less record or a start not read now is refused, never signalled)'],
  ['a paired machine\'s held terminal, ~/.vibespace/hold/<sid>/p', 'src/spawn/dial-hold.js', '"$$" "$vs_hi_t" "$vs_hi_b"', 'the program\'s pid, start and boot id written by itself before its start line runs (B-fb3d); no start read: never signalled, said'],
  ['a paired terminal\'s client, ~/.vibespace/hold/<sid>/w.<pid>', 'src/spawn/dial-hold.js', '"$CP" "$CT" "$(cat /proc/sys/kernel/random/boot_id 2>/dev/null)" "$$" "$YT" "$PPID" "$AB"', 'the client\'s pid, start and boot id, then its shell\'s and its agent\'s pid and start, written before the client runs (B-fb3d, 主开发 r15737); a start that is not the kernel\'s own ticks proves nothing: never signalled, said'],
  ['chat-wrapper meta childPid (the interrupt)', 'data/bin/chat-wrapper.js', 'meta.childStart = ', 'start token + bootId (B-0bd4 U1: no birth — the second step withheld, said once; an unread one said in the meta, childBirth)'],
];

const strip = (l) => l.replace(/\s\/\/\s.*$/, '');
/** files: [[repoRelPath, text]] → { rows: [printable], red: [], dead: [], counts: {kind: n} } */
const ENDED_ASKED = /\bhasEnded\(|\bvs_ended\b|\bendedRow\(|\[ZXx\]/, FN_EDGE = /^\}|^\s*(?:async\s+)?function\b|^\s*(?:const|let)\s+\w+\s*=\s*(?:async\s*)?\(?[\w\s,]*\)?\s*=>/;
/** the five lines from a probe on, or fewer: to the end of its function, or to the next one's head */
const probeReach = (lines, i) => { const l = lines.slice(i, i + 5), e = l.findIndex((x, k) => k > 0 && FN_EDGE.test(x)); return (e < 0 ? l : l.slice(0, e)).filter((x) => !COMMENT.test(x)).map(strip).join('\n'); };
export function judgeCensus(files, rows = ROWS) {
  const used = new Map(), red = [], out = [];
  const byFile = new Map();
  for (const r of rows) { if (!byFile.has(r[0])) byFile.set(r[0], []); byFile.get(r[0]).push(r); }
  for (const [f, text] of files) {
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      if (COMMENT.test(line) || !SITE.test(strip(line))) return;
      const cand = (byFile.get(f) || []).filter((r) => line.includes(r[1])).sort((a, b) => b[1].length - a[1].length);
      if (!cand.length) { red.push(`${f}:${i + 1} UNLISTED: ${line.trim().slice(0, 110)}`); return; }
      const r = cand[0]; const [, , kind, g, signals, win = 12, , legacyWhy] = r;
      used.set(r, (used.get(r) || 0) + 1);
      let proven = true;
      if (kind === 'unknown') red.push(`${f}:${i + 1} UNKNOWN ROW (B-5ee1: no recorded pid is signalled without its proof): ${line.trim().slice(0, 100)}`);
      if (kind === 'legacy') red.push(`${f}:${i + 1} LEGACY ROW (B-0bd4 U2: the kind is retired — a birth-less record is never signalled): ${line.trim().slice(0, 100)}`);
      if (kind === 'identity' || kind === 'starttime' || kind === 'scan' || kind === 'legacy') proven = new RegExp(g).test(lines.slice(Math.max(0, i - win), i + 1).join('\n'));
      else if (kind === 'handle' || kind === 'self') proven = line.includes(g);
      // 主开发 r19368: a number answers signal 0 after its program has ended, for good where nobody collects it: a probe asks the state beside it, or its row says why it need not
      if (kind === 'probe' && !ENDED_ASKED.test(probeReach(lines, i)) && !/ENDED: \S/.test(g)) red.push(`${f}:${i + 1} ASKS BY SIGNAL NOUGHT ALONE (hasEnded beside it, or «ENDED: why not» in its row): ${line.trim().slice(0, 100)}`);
      if (!proven) red.push(`${f}:${i + 1} PROOF MISSING (${kind}: ${g}): ${line.trim().slice(0, 100)}`);
      out.push(`${f}:${i + 1} → ${signals} → ${kind}${kind === 'probe' || kind === 'unknown' || kind === 'user' ? ' (' + g + ')' : kind === 'legacy' ? ' (' + legacyWhy + ')' : ''}`);
    });
  }
  const dead = rows.filter((r) => files.some(([f]) => f === r[0]) && !used.has(r)).map((r) => `${r[0]}: ${r[1].slice(0, 60)}`);
  const twice = rows.filter((r) => (used.get(r) || 0) > (r[6] || 1)).map((r) => `${r[0]}: ${r[1].slice(0, 60)} ×${used.get(r)}`);
  for (const t of twice) red.push('ONE ROW, TWO SITES: ' + t);
  const counts = {};
  for (const r of rows) if (used.has(r)) counts[r[2]] = (counts[r[2]] || 0) + 1;
  return { rows: out, red, dead, counts };
}
/** The census scope, read off a checkout: src/**.js, server.js, data/bin/* (TRACKED), scripts/ci.mjs, the image entrypoint, (主开发 r8020)
 *  the device installer the hub serves to every paired machine, and (B-55ac) run.sh, the update and its stop of the server. */
export function censusFiles(repo) {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(path.join(repo, d), { withFileTypes: true })) { const p = path.posix.join(d, e.name); if (e.isDirectory()) { if (p !== 'src/client') walk(p); } else if (/\.(c?js|mjs)$/.test(e.name)) out.push(p); } };
  walk('src');
  // data/bin: the TRACKED files only (git ls-files), never a readdir — an instance's data/bin also holds what it downloaded
  // or generated, and the owner's Update went red at 2.369.237 on the gitignored 63 MB rclone ELF (its bytes hold
  // 'kill -SIGHUP $(pidof rclone)'). data/bin/vibespace-agentd.js is the BUILT daemon bundle (npm run build) — its sources
  // are the src/ rows. The git env is sanitized: the census runs inside the pre-push hook (GIT_DIR / GIT_INDEX_FILE)
  const tracked = execFileSync('git', ['-C', repo, 'ls-files', '-z', '--', 'data/bin'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 24 }).split('\0');
  for (const p of tracked) if (/^data\/bin\/[^/]+$/.test(p) && p !== 'data/bin/vibespace-agentd.js' && fs.existsSync(path.join(repo, p)) && fs.statSync(path.join(repo, p)).isFile()) out.push(p);
  out.push('server.js', 'scripts/ci.mjs', 'deploy/docker/entrypoint.sh', 'scripts/vibespace-agentd-install.sh', 'run.sh', 'scripts/update.sh', 'scripts/hub-stop.mjs');   // B-55ac: the update and what stops the server for it (it signals through signalIdentity: no row)
  return out.filter((p) => fs.existsSync(path.join(repo, p))).sort().map((p) => [p, fs.readFileSync(path.join(repo, p), 'utf8')]);
}
/* A PROCESS THAT HAS ENDED IS READ AS ENDED (主开发 r19368). The kernel shows two states under the number of one that has: Z (nobody has collected it yet) and X (collected, its entry on the way
   out: a quarter of a second at a load of 50). Whoever compared with Z alone took the second for a program that runs, and said so to a person. EVERY FILE OF THE PRODUCT THAT READS A STAT LINE BY ITSELF,
   or asks for the state Z, is a row with its answer for X:
     one      it gives one state for both (endedIsZ of src/proc-identity.js, or a compare with all of them)
     knows    each compare names X beside Z
     through  the state comes from src/proc-identity.js, or from a file of this list
     none     it reads other fields alone (a start, a parent, times), or asks for a state that no ended process has
     shows    the letter itself is shown to the person
   An unlisted file is RED; so is one that compares with Z alone and has neither `one` nor `through`; a row whose words are gone from the file is DEAD */
export const STATE_READERS = [
  ['src/proc-identity.js', ['one'], 'statRest, statOf, the walk of a tree, the verdict of a birth, the shell text: the product\'s own answer'],
  ['data/bin/vibespace-remote-keeper', ['one'], 'its copy of the verdict of a birth'], ['data/bin/vibespace-opencode-op', ['one'], 'its copy of the verdict of a birth'],
  ['scripts/vibespace-agentd-install.sh', ['one'], 'its copy of the shell text'],
  ['data/bin/job-wrapper.js', ['one'], 'its own two readers, and its copy of the walk'], ['src/browser-facts.js', ['one'], 'is anything there to be asked'],
  ['src/left-behind.js', ['one'], 'what a stopped turn left (macOS\' ps knows no such X)'], ['src/server/window-standing.js', ['one'], 'which program stands in a terminal'],
  ['src/server/harness-config-sync.js', ['one'], 'a helper that outlived its bound'], ['src/cli-identity.js', ['one'], 'a listed program, looked at again'], ['src/server/wrapper-files.js', ['one'], 'is it that wrapper'],
  ['src/claude-lock-rule.js', ['knows'], 'does the program that wrote a lock live'], ['src/local-index.js', ['knows'], 'the same, of the list'], ['src/conversation-facts.js', ['knows'], 'may a running conversation be taken over'],
  ['src/discovery-facts.js', ['knows', 'none'], 'whose program holds a conversation; a start'], ['src/mounts.js', ['knows', 'through'], 'does a mount\'s program work; a held child'],
  ['src/jobs.js', ['through'], 'what a stop left'], ['src/job-logs-sweep.js', ['through'], 'a killed child'], ['src/device-mount.js', ['through', 'none'], 'a stuck child; asleep in the kernel (D)'], ['src/machine-mounts.js', ['through'], 'a stuck child'],
  ['src/plugins/frp.js', ['through'], 'did the one taken over end'], ['src/plugins/tailscale.js', ['through'], 'a listed program that has ended'], ['src/server/cli-models-door.js', ['through'], 'its own child'],
  ['src/server/provider-test.js', ['through'], 'its own child'], ['src/agentd/program-act.js', ['through'], 'its own child'], ['src/server/marked-walk.js', ['through'], 'is a parent a hub'],
  ['data/bin/vibespace-browser', ['one'], 'does the browser the answer names still run'], ['data/bin/vibespace-hook.mjs', ['none'], 'a parent and a start'], ['src/cli-call.js', ['none'], 'the same: under which programs a tool of ours runs'], ['src/server/agent-tool-generators.js', ['none'], 'a parent and a start, in a written tool'],
  ['src/desktop-display.js', ['through'], 'who holds a browser\'s folder'], ['src/loop-hold.js', ['none'], 'a thread\'s times; running, asleep or stopped'], ['src/server/bridge-watch.js', ['none'], 'a parent and a terminal'],
  ['src/server/browser-keeper.js', ['none'], 'the first process\' start'], ['src/server/disk-pressure-watch.js', ['none'], 'the first process\' start'], ['src/server/hub-memory.js', ['none'], 'its own start'],
  ['src/server/loop-day-report.js', ['none'], 'a start'], ['src/server/mount-health-watch.js', ['none'], 'a name and a parent'], ['src/server/pod-update-quiet-facts.js', ['none'], 'times'], ['src/sysinfo.js', ['none'], 'times and a start'], ['src/server/harness-setup.js', ['none'], 'a name, and who has the front of a terminal'],
  ['src/lib/sidebar-rail.js', ['shows'], 'the process list: ps\' own letter, «zombie»'], ['src/vnc.js', ['through'], 'does our display\'s server run'], ['src/x-display-leftovers.js', ['one'], 'is the server gone whose files are left'],
];
const OWN_STAT = /lastIndexOf\('\) ?'\)/, ASKS_Z = /[!=]==? *['"]Z['"]|= Z \]/, NAMES_X = /['"]X['"]/, ONE_STATE = /\bendedIsZ\(|\[ZXx\]|\bZ\|X\|x\)/;
/** files: [[repoRelPath, text]] → { red: [], dead: [], rows: how many files, kinds: { kind: n } } */
export function judgeStates(files, rows = STATE_READERS) {
  const red = [], dead = [], kinds = {}, by = new Map(rows.map((r) => [r[0], r]));
  for (const [f, text] of files) {
    if (f === 'scripts/ci.mjs') continue;   // (the gate's own processes; no person is told by it)
    const lines = text.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => !COMMENT.test(l)).map(([i, l]) => [i, strip(l)]), own = lines.filter(([, l]) => OWN_STAT.test(l)), alone = lines.filter(([, l]) => ASKS_Z.test(l) && !NAMES_X.test(l)), row = by.get(f);
    if (!row) { if (own.length || alone.length) red.push(`${f}:${(own[0] || alone[0])[0]} UNLISTED: ${(own[0] || alone[0])[1].trim().slice(0, 110)}`); continue; }
    for (const k of row[1]) kinds[k] = (kinds[k] || 0) + 1;
    if (row[1].includes('one') && !lines.some(([, l]) => ONE_STATE.test(l))) red.push(`${f} NO LONGER GIVES ONE STATE for an ended process (${row[2]})`);
    if (row[1].includes('through') && !/proc-identity/.test(text)) red.push(`${f} NO LONGER READS THROUGH src/proc-identity.js (${row[2]})`);
    if (!['one', 'through', 'shows'].some((k) => row[1].includes(k))) for (const [i, l] of alone) red.push(`${f}:${i} ASKS FOR Z ALONE: ${l.trim().slice(0, 110)}`);
    if (!own.length && !lines.some(([, l]) => ASKS_Z.test(l) || ONE_STATE.test(l))) dead.push(`${f} (${row[2]})`);
  }
  return { red, dead, rows: rows.length, kinds };
}
export function recordsJudge(repo) {
  return RECORDS.map(([what, f, needle, proof]) => ({ what, f, proof, ok: fs.existsSync(path.join(repo, f)) && fs.readFileSync(path.join(repo, f), 'utf8').includes(needle) }));
}
