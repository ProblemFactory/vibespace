'use strict';
/**
 * THE pre-resume writer sweep — ONE implementation for every machine
 * (CS separation, 2.276.0).
 *
 * THE INVARIANT it enforces: before resuming a conversation, no OTHER process
 * may still be writing that conversation's transcript. Two writers on one
 * JSONL is the B-4058 corruption class ("resume did nothing", vanishing
 * turns, keeper remnants that fool diagnosis).
 *
 * WHY IT LIVES HERE: it used to be a template literal inside the WS create
 * handler with THREE transport-specific invocations — and LOCAL had none at
 * all. A local resume of a conversation still held by a claude in an external
 * terminal had exactly the same double-writer risk; the fix only ever landed
 * on the remote paths because that is where the incident was reported. That
 * asymmetry is the bug class the CS separation exists to kill: the local twin
 * is the one nobody exercises when fixing a remote bug. Now `hostId` is just
 * a parameter — falsy means this machine (device #0) — and one call site
 * serves ssh, dial and local.
 */

/** THE /proc fd scan, as POSIX shell functions — ONE implementation (B-3185).
 *
 *  `vs_fd_scan <ere>` prints `<pid>\t<fd target>` for every open fd whose
 *  symlink target matches; `vs_fd_pids <ere>` reduces that to a deduped pid
 *  list. Emitted into the sweep script AND into boot-restore's "who holds this
 *  conversation's JSONL" probe, which is the same scan with the kill removed.
 *
 *  WHY BATCHED: the sweep used to fork an `ls` + a `grep` PER PROCESS —
 *  measured on the dev box (32 cores, loadavg 3.4, 3678 processes) that is
 *  7356 forks and 9.9–10.7s wall, over half the 20s budget spent on fork/exec
 *  alone and past it entirely on a busier or bigger machine; boot-restore's
 *  variant forked a `readlink` PER FD (405,735 of them here, ~6.4 minutes) and
 *  so ALWAYS blew its own 6s timeout into a silent empty result. One `ls -l`
 *  over 400 fd directories plus one awk does the same scan in 3.0s / ~20
 *  forks — 20s now covers ~24k processes.
 *
 *  WHY CHUNKED: `vs_fd_chunk` EXECS `ls`, so its argv is one operand per
 *  process and is bounded by ARG_MAX/MAX_ARG_STRLEN — a single `ls` over every
 *  process on a big machine is one execve whose size grows with the process
 *  table, and an E2BIG there fails into a discarded stderr and a silently empty
 *  result. 400-directory chunks can never reach that limit. (The OLD probe's
 *  `/proc/[0-9]*` `/fd/` fd-level glob was consumed by a SHELL for-loop — it
 *  never reached execve at all, so ARG_MAX was never its problem; its problem
 *  was the 405,735 `readlink` forks.)
 *
 *  WHY /proc/self/fd rides in every chunk: `ls -l` prints the `<dir>:` headers
 *  the pid attribution reads ONLY when it has more than one operand — a chunk
 *  that happened to hold a single process would otherwise attribute nothing.
 *  It is ALSO why the awk clears `p` on EVERY directory header and not only on
 *  the ones it recognises: `/proc/self/fd` is the fd table of the `ls` process
 *  itself, which inherits the caller's fds — with a sticky `p`, an inherited
 *  matching fd (the sweeping shell's own, a redirect, an editor's) was
 *  attributed to whichever numeric pid came last in the chunk, and the sweep
 *  would SIGTERM a process that never held the transcript. */
function fdScanShellFns() {
  return `vs_fd_chunk() {
  ls -l "$@" /proc/self/fd 2>/dev/null | awk '
    BEGIN { pat = ENVIRON["VS_FD_PAT"] }
    $0 ~ "^/.*:$" { p = ""; if ($0 ~ "^/proc/[0-9]+/fd:$") p = substr($0, 7, length($0) - 10); next }
    p != "" && $0 ~ pat { i = index($0, " -> "); if (i) print p "\\t" substr($0, i + 4) }
  '
}
vs_fd_scan() {
  VS_FD_PAT=$1; export VS_FD_PAT
  set --
  for pdir in /proc/[0-9]*; do
    set -- "$@" "$pdir/fd"
    [ $# -lt 400 ] || { vs_fd_chunk "$@"; set --; }
  done
  [ $# -eq 0 ] || vs_fd_chunk "$@"
  return 0
}
vs_fd_pids() { vs_fd_scan "$1" | cut -f1 | sort -u; }`;
}

/** THE CLI identity test (`vs_is_cli <pid> <name>`) is NOT defined here — it
 *  lives in src/cli-identity.js together with its JS twin, and is re-exported
 *  so every existing call site keeps its import.
 *
 *  WHY IT MOVED (B-3185 r3): the same question — "is pid N the agent CLI?" — is
 *  asked by this sweep (who gets a SIGTERM), by the ssh discovery CO leg (which
 *  codex threads are RUNNING) and by src/discovery-facts.js in JavaScript (the
 *  local listing + the device snapshot's lock scan). r1/r2 fixed the shell
 *  spelling and RECORDED the JS one as a deliberate twin; a rule with two
 *  spellings has two behaviours the moment either is touched, so both now sit
 *  in one file with a parity suite that drives the SAME live pids through both.
 *
 *  The fd evidence stays the sweep's PRIMARY signal (this process holds THIS
 *  conversation's transcript open); the identity test only decides whether the
 *  holder is the agent CLI (a writer) or a reader that must be left alone. */
const { cliIdentityShellFns } = require('./cli-identity');
/** THE BIRTH TEST (`vs_same_proc <pid> <token>`, B-5ee1) — the sh twin of src/proc-identity.js, embedded verbatim: a
 *  daemon meta's childPid is SIGTERMed only while the meta's `startTime` (agentd's spawn token) still names it. */
const PI = require('./proc-identity');
const { procIdentityShellFns } = PI;

/** THE writer sweep's harness-neutral pieces. The per-harness HOLDER legs
 *  (which fds / lock files / argv name a writer of THIS conversation) are the
 *  descriptor's `store.writerSweep(rid, shq, {protectSids})` — claude and
 *  codex each compose their script from these pieces in their own file
 *  (src/harnesses/claude.js, codex.js); this module never branches on a
 *  harness id. `sweepSharedLegs()` = the daemon pipe-session-meta and keeper
 *  legs every script ends with (they reference the conversation id verbatim
 *  whatever the harness). Every kill leg echoes `SWEPT:<pid>` so the caller
 *  can TELL THE USER what was stopped (the honesty rule — a sweep is
 *  destructive by design); a meta pid whose recorded birth no longer names it
 *  echoes `REFUSED:<pid>:<why>` and is NOT signalled (B-5ee1); a birth-less
 *  meta whose pid still answers echoes `UNPROVEN:<pid>` and is NEVER signalled (B-0bd4 U1, 主开发 r6722 (i): the
 *  resume it guards is REFUSED by name — sweepBlock — and a later Resume reads again). */
function sweepSharedLegs() {
  return `${procIdentityShellFns()}
for kf in "$HOME"/.vibespace/*/state/sessions/*.json; do
  [ -e "$kf" ] || continue
  grep -q "$RID" "$kf" 2>/dev/null || continue
  grep -q '"exited"' "$kf" 2>/dev/null && continue
  cpid=$(sed -n 's/.*"childPid":\\([0-9]*\\).*/\\1/p' "$kf" | head -1)
  [ -n "$cpid" ] || continue
  cst=$(sed -n 's/.*"startTime":"\\([^"]*\\)".*/\\1/p' "$kf" | head -1)
  if [ -z "$cst" ]; then kill -0 "$cpid" 2>/dev/null && echo "UNPROVEN:$cpid"
  elif vs_same_proc "$cpid" "$cst"; then kill -TERM "$cpid" 2>/dev/null && echo "SWEPT:$cpid"
  else case "$VS_SAME_WHY" in pid-recycled|unknown) echo "REFUSED:$cpid:$VS_SAME_WHY";; esac; fi
done
find "$HOME/.vibespace/run" -maxdepth 1 -name '*.json' 2>/dev/null | while read -r kf; do
  grep -q "$RID" "$kf" 2>/dev/null || continue
  grep -q '"exited"' "$kf" 2>/dev/null && continue
  node "$HOME/.vibespace/bin/vibespace-remote-keeper" stop "$(basename "$kf" .json)" 2>/dev/null | grep -E '^(REFUSED|UNPROVEN):' || true
done`;
}

/** Run the sweep on ANY machine. hostId falsy ⇒ this machine (device #0).
 *  Returns {swept: [pid…], via: 'device'|'ssh'}; throws if it could not run
 *  (the caller must decide: refuse the resume, or warn and continue).
 *  `sweep` = the harness descriptor's `store.writerSweep` (src/resume-store.js
 *  writerSweepOpts resolves it with the protect list). `rc` = the one builder
 *  (src/remote-command.js), HANDED by the hub's caller: the ssh road is the
 *  hub's alone, and the signed device agent bundles this file — its require
 *  graph never reaches the builder (test-remote-command ⑧). */
async function sweepWriters(hosts, hostId, rid, { shq, timeoutMs = 20000, connectMs = 15000, execFileAsync, sweep, protectSids = [], rc = null } = {}) {
  if (typeof sweep !== 'function') throw new Error('sweepWriters: no store.writerSweep hook for this harness');
  const script = sweep(rid, shq, { protectSids });
  try {
    const dm = await hosts.deviceBounded(hostId, connectMs);
    const r = await dm.runCmd('sh', ['-c', script], { timeoutMs, by: 'system:writer-sweep' }); // lane device-act-audit: the resume's double-writer sweep
    return { swept: parseSwept(r?.stdout), ...sayRefused(r?.stdout, hostId), via: 'device' };
  } catch (e) {
    // ssh hosts keep the legacy per-op channel as the fallback the data plane
    // has always had; local and dial have no second channel by design.
    if (!hostId || !execFileAsync) throw e;
    const h = hosts.get(hostId);
    if (h?.transport === 'dial') throw e;
    // 主开发 r14161 (B-3972, slice 3 of the order by harm): THE ssh ROAD RUNS THE ONE BUILDER's `sh -s`, the sweep on its STANDARD INPUT
    // and its values as ARGUMENTS — the hook is handed an ARGUMENT QUOTER (each value pushed to the list, answered as "$n"), so no value
    // becomes text, and the text is read by sh under every login. Handed to the login shell as text, a zsh login (a Mac's default) aborted
    // it at the agent's state glob, which matches nothing on a machine without the agent: the holders' SWEPT lines were lost with the
    // status, the keeper leg after it never ran, and every Resume there carried the may-double-write warning. Wrapped in ONE function
    // called with the null device as its input: no program it starts reads the rest of the text (S1's drain trap, closed by construction).
    if (!rc || typeof rc.remoteCommand !== 'function') throw e;   // no builder handed: no ssh road (the caller's failed-sweep answer, as before)
    const args = [], argq = (v) => { args.push(String(v)); return `"$${args.length}"`; };
    const body = sweep(rid, argq, { protectSids });
    // 主开发 r14193 (a must): ON THIS ROAD A LOST ARGUMENT IS A MASS STOP — an empty RID makes the shared legs' grep name EVERY record (every
    // conversation's child ended, every keeper stopped), a lost PROTECT un-protects the live codex sessions. The function's FIRST line refuses
    // before anything is scanned: the count exactly what the hub pushed AND the first not empty; else a status that is not nought, nothing
    // scanned, nothing signalled — the caller's failed-sweep answer stands (the Resume's warning)
    // r14212 (4): THE CALL LINE PRINTS AN END MARK after the function returns — a text cut between the function's closing brace and its
    // call, with ssh answering nought, would run nothing and read as a sweep that found nothing; a missing mark is a sweep that did not run
    const text = `vs_sweep() {\n[ "$#" -eq ${args.length} ] && [ -n "$1" ] || { echo 'the writer sweep refused: its arguments did not arrive whole' >&2; exit 3; }\n${body}\n}\nvs_sweep "$@" </dev/null; echo ${SWEEP_END}\n`;
    const out = await execFileAsync('ssh', [...hosts.sshArgs(h, { multiplex: true }), '--', rc.remoteCommand(rc.ARGV_SCRIPT, ['sh', '-s', '--', ...args])], { env: hosts.sshEnv(), timeout: timeoutMs, encoding: 'utf-8', input: text });
    if (!new RegExp(`^${SWEEP_END}$`, 'm').test(String(out || ''))) throw new Error('the writer sweep did not run to its end on that machine (its end mark is missing)');
    return { swept: parseSwept(out), ...sayRefused(out, hostId), via: 'ssh' };
  }
}
/** the ssh road's END MARK (r14212 (4)): printed by the text's call line after the sweep returns — its absence is a sweep that did not run */
const SWEEP_END = '__VS_SWEEP_END__';

/** REFUSED:<pid>:<why> / UNPROVEN:<pid> lines → { refused: [{pid, why}], unproven: [pid] }, each said ONCE by name in the
 *  journal (the door: writer sweep). A pid-recycled pid is not ours any more — nothing of VibeSpace's holds the file; an
 *  `unknown` one (its birth not read now) and an UNPROVEN one (a record with no birth whose pid still answers) may be. */
const pidOk = (s) => { const n = Number(s); return Number.isSafeInteger(n) && n > 0 && String(n) === s; };
function parseRefused(stdout) {
  const refused = [], unproven = [];
  for (const line of String(stdout || '').split('\n')) {
    // B-0bd4 U2 (主开发 r7640 (2)): a DEVICE's pid, bounded before any sentence or journal line — a positive safe integer only (a line
    // naming another is dropped: its pid could not have answered the kill -0 / the keeper's look that printed it)
    const m = /^REFUSED:(\d{1,16}):([\w-]{1,40})(?:\s|$)/.exec(line.trim());
    if (m && pidOk(m[1])) refused.push({ pid: m[1], why: m[2] });
    const l = /^UNPROVEN:(\d{1,16})(?:\s|$)/.exec(line.trim());
    if (l && pidOk(l[1])) unproven.push(l[1]);
  }
  return { refused, unproven };
}
/** B-0bd4 U1 (主开发 r6722 (i)): THE RESUME IS REFUSED, answerable where it appears, while a process the sweep could not prove may
 *  still write this conversation there — a birthless record whose pid answers, or a birth not read now (`unknown`). → null, or
 *  { code, message, i18n } naming the machine, the pid and what to do. Nothing is signalled; a later Resume sweeps again. */
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
// U1 cure (the round's should): a birthless record's pid may since belong to ANOTHER program (the machine rebooted, the agent died):
// the words ask the person to look before ending it — never «end it» of a pid that may be a stranger's
// B-0bd4 U2 (主开发 r7640 (1)): the refusal TEACHES THE WAY — the machine, the pid, what a person runs there to see it and end it, then
// «press Resume again» (the may-run row says the same tail: src/lib/stopped-why.js)
const SWEEP_BLOCK_KEY = i18nKey("Not resumed: pid {pid} on {machine} may still be writing this conversation — on {machine}, «ps -p {pid} -o args» shows what it is, and if it is this conversation's agent CLI, «kill {pid}» ends it. Then press Resume again. If it is another program, leave it: Resume is admitted once that pid is gone.");
function sweepBlock(r, machine) {
  const pid = (r && (r.unproven || [])[0]) || ((r && r.refused) || []).find((x) => x.why === 'unknown')?.pid;
  if (!pid) return null;
  const params = { pid: String(pid), machine: String(machine || 'this machine') };
  return { code: 'resume-writer-unproven', message: SWEEP_BLOCK_KEY.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key: SWEEP_BLOCK_KEY, params } };
}
const _refusedSaid = new Set();
function sayRefused(stdout, hostId) {
  const r = parseRefused(stdout), where = hostId || 'this machine';
  for (const x of r.refused) {
    if (_refusedSaid.has(`${where}:${x.pid}`)) continue;
    _refusedSaid.add(`${where}:${x.pid}`);
    console.warn(`[writer-sweep] ${where}: pid ${x.pid} — the daemon meta's recorded birth no longer names it (${x.why}), not signalled`);
  }
  for (const pid of r.unproven) console.warn(`[writer-sweep] ${where}: pid ${pid} — a daemon meta with no recorded birth names this conversation and the pid answers: not signalled, the resume refused`);
  return r;
}

function parseSwept(stdout) {
  const out = [];
  for (const line of String(stdout || '').split('\n')) {
    const m = /^SWEPT:(\d+)/.exec(line.trim());
    if (m) out.push(m[1]);
  }
  return out;
}

module.exports = { sweepSharedLegs, sweepWriters, parseSwept, parseRefused, sweepBlock, SWEEP_BLOCK_KEY, fdScanShellFns, cliIdentityShellFns, procIdentityShellFns };
