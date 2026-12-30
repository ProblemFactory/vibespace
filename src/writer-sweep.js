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
const { refusedByName } = require('./device-acts');
const { procIdentityShellFns } = PI;

/** WHICH CONVERSATION A RUN'S RECORD IS OF (B-a69b): `vs_rec_names <record> <id>`, one rule for the sweep's shared legs and for the look that comes before them
 *  (runLookScript). The record holds the run's start line, and a start line also names conversations it only READS: a fork its parent, a resumed ChatGPT
 *  conversation the ones it came from. Their runs are none of theirs: read as one, a fork's run was ended by its parent's resume, and shown as its parent's.
 *  The old keeper writes the id behind `--resume` once more beside the line (`resumeId`, a fork's too): the line alone is asked.
 *  A FORK is known by its flag standing right behind the id it resumes, as the adapter writes it (src/adapters/claude-code.js): one inside a title makes none.
 *  `vs_rec_forks <record> <id>` (主开发 r16850): its start line is a FORK of that conversation. Claude's own lock file can name a fork's source until the fork's first
 *  message, so such a record's lock is no word on it. `vs_rec_lives <record> <pid>`: the birth it recorded still names that process (one not read now counts as alive, but where the machine names its processes and has none of that number: a Linux without `ps` kept every run that was over). */
const recordShellFns = () => `vs_rec_lives() {
  [ -r /proc/self/stat ] && [ ! -e "/proc/$2" ] && return 1
  cst=$(sed -n -e 's/.*"startTime":"\\([^"]*\\)".*/\\1/p' -e 's/.*"childStart":"\\([^"]*\\)".*/\\1/p' "$1" 2>/dev/null | head -1)
  cbt=$(sed -n 's/.*"bootId":"\\([^"]*\\)".*/\\1/p' "$1" 2>/dev/null | head -1)
  if [ -n "$cst" ]; then vs_same_proc "$2" "$cst" "$cbt" || [ "$VS_SAME_WHY" = unknown ]
  else kill -0 "$2" 2>/dev/null && ! vs_ended "$2"; fi
}
vs_rec_forks() { grep -q -e "--resume[^0-9A-Za-z]*$2['\\", ]*--fork-session" "$1" 2>/dev/null; }
vs_rec_names() {
  sed -e 's/"resumeId":"[^"]*"//g' -e 's/CODEX_WEBUI_FORKED_FROM=[0-9A-Za-z_,-]*//g' -e "s/--resume[^0-9A-Za-z]*[0-9A-Za-z_-]*['\\", ]*--fork-session//g" -e '/CODEX_WEBUI_FORK=1/s/CODEX_WEBUI_RESUME_ID=[0-9A-Za-z_-]*//g' -e "/CODEX_WEBUI_FORK=1/s/CODEX_WEBUI_RESUME_FILE=[^']*//g" "$1" 2>/dev/null | grep -q -e "$2"
}`;
/** THE FOLDER OF THE AGENT THAT ANSWERS THIS ROAD (row B-fb3d), its name alone under ~/.vibespace: `vs_own_agent`, sh text; the same rule in JS: src/discovery-facts.js ownAgentOf. An
 *  agent attaches only to the runs of its own folder (src/agentd/agentd.js ROOT), and a machine may have several: one reached by ssh (`agentd`), and one for each hub it is
 *  paired with (`device@<hub>`). An agent's child is born with its folder in the environment; an ssh login has none, and that road's agent is `agentd` */
const ownAgentFn = () => `vs_own_agent() { vs_ar=\${VIBESPACE_DEVICE_ROOT:-\${VIBESPACE_AGENTD_ROOT:-agentd}}; vs_ar=\${vs_ar%[/\\\\]}; vs_ar=\${vs_ar##*[/\\\\]}; echo "\${vs_ar:-agentd}"; }`;
/** IS A PLACE THERE, AND CAN IT BE READ (row B-7c5e), sh text for the look and for the question below: `vs_in <folder>` = it can be gone through; else `no=1` where it could not be read. «Not there» is taken of the listing of the folder it would stand in (`vs_none`), never of a look at it that failed.
 *  `vs_agent <folder> <this agent's name>` = by its name it is an agent's folder. A link that leads nowhere, or a closed folder, under any other name in that home says nothing of runs: counted, one of them stopped every start that nobody pressed on that machine, for good */
const placeFns = () => `vs_agent() { case "\${1##*/}" in "$2"|agentd*|device*) return 0;; esac; return 1; }
vs_none() {
  vs_ls=$(ls -a "\${1%/*}" 2>/dev/null) || { no=1; return 1; }
  printf '%s\\n' "$vs_ls" | grep -q -x -F -e "\${1##*/}" && no=1
  return 1
}
vs_in() {
  [ -e "$1" ] || { vs_none "$1"; return 1; }
  [ -d "$1" ] && [ -x "$1" ] && ls -a "$1" >/dev/null 2>&1 || { no=1; return 1; }
}`;
/** THE LOOK FOR A RUN THAT STILL STANDS (B-a69b; src/hosts.js findKeeperFor), sh text, `$1` = the conversation: one line a run of it, `<transport>|<sid>`, then the end
 *  mark (without it the look did not run to its end). A run lives while its recorded birth still names its process: a pid that belongs to another program since is no
 *  run. Claude's own lock file of that process names its conversation (not a waiting fork's: vs_rec_forks): that line ends `|lock`, the conversation that program is in now,
 *  asked first; or its record does, by its start line. `holder` = a harness's own text (its descriptor's
 *  `store.runHolder`), run only where neither named one and a run lives there: `$runs` holds the living ones, a line `<pid> <transport> <sid> <record>` each. It only reads.
 *  Every line ends `|@<account>`, WHOSE LOGIN THAT RUN IS ON, by its own record (row B-fb3d, 主开发 r16850): `acct` = the text that defines `vs_rec_acct <record>` (src/remote-shell.js
 *  RUN_ACCOUNT_FN, handed in by the hub), one word: an account's id, `-` the machine's own login, `?` not known, which is every run's where none is handed in.
 *  The transport is `agentd`, `keeper` (the old keeper's record), or `apart`: a run that ANOTHER agent of that machine keeps (`vs_own_agent`): it lives, and this road has no way into it.
 *  A line `__VS_RUNS_UNREAD__` before the end (row B-7c5e): a folder of runs, or a record, stands there and could not be read (a link to a disk that is gone, a place behind a dead mount): «none named» is no «none runs» then.
 *  Its first line is empty (row B-7c5e; so is that of the question below): each answer is read as a whole line, and a login shell's own text may end without a newline: a run that lives read as none, and the start that asked ended it */
const RUN_LOOK_END = '__VS_RUNS_END__', RUN_LOOK_UNREAD = '__VS_RUNS_UNREAD__';
const runLookScript = (holder = '', acct = '') => `echo
RID=$1
[ -n "$RID" ] || exit 3
${procIdentityShellFns()}
${recordShellFns()}
${acct || "vs_rec_acct() { echo '?'; }"}
${ownAgentFn()}
${placeFns()}
own=$(vs_own_agent)
named=; runs=
vs_look() {
  [ -f "$1" ] || return 0
  [ -r "$1" ] || { no=1; return 0; }
  grep -q '"exited":' "$1" 2>/dev/null && return 0
  cpid=$(sed -n 's/.*"childPid":\\([0-9]*\\).*/\\1/p' "$1" 2>/dev/null | head -1)
  [ -n "$cpid" ] || return 0
  vs_rec_lives "$1" "$cpid" || return 0
  sid=$(basename "$1" .json)
  runs="$runs
$cpid $2 $sid $1"
  if ! vs_rec_forks "$1" "$RID" && grep -q -e "\\"sessionId\\":\\"$RID\\"" "$HOME/.claude/sessions/$cpid.json" 2>/dev/null; then echo "$2|$sid|lock|@$(vs_rec_acct "$1")"; named=1
  elif vs_rec_names "$1" "$RID"; then echo "$2|$sid|@$(vs_rec_acct "$1")"; named=1; fi
  return 0
}
V="$HOME/.vibespace"; no=
if vs_in "$V"; then
  for d in "$V"/*; do
    [ -d "$d" ] || { [ -e "$d" ] || [ "$d" = "$V/*" ] || ! vs_agent "$d" "$own" || vs_none "$d"; continue; }
    was=$no; vs_in "$d/state" && vs_in "$d/state/sessions" || { vs_agent "$d" "$own" || [ -e "$d/state" ] || no=$was; continue; }
    case "$d" in "$V/$own") vs_t=agentd;; *) vs_t=apart;; esac
    for f in "$d"/state/sessions/*.json; do vs_look "$f" "$vs_t"; done
  done
  if vs_in "$V/run"; then for f in "$V"/run/*.json; do vs_look "$f" keeper; done; fi
fi
if [ -z "$named" ] && [ -n "$runs" ]; then
:
${holder}
fi
[ -n "$no" ] && echo ${RUN_LOOK_UNREAD}
echo ${RUN_LOOK_END}`;

/** DOES THE RUN OF ONE RECORD STILL STAND ON ITS MACHINE (row B-7c5e; src/server/boot-restore.js readoptOrphanKeeperSessions), sh text, `$1` = the run's own id. A machine keeps its runs in two places, the old keeper's folder and the one of each
 *  agent there, and a run is in one of them: «no such record» is an answer only where both were read. Living is asked as the look above asks it: by the birth its record names. It only reads. Its answers: `PID=<n>` (and the hub's address it was given) = it
 *  lives, kept by the old keeper · `AGENT=own` = it lives, kept by the agent that answers this road, `AGENT=apart` = by another one there (`vs_own_agent`) · else by its exit: 3 = every place there was read, and none has a record of it · 4 = its record says that it has ended, or names a process that is gone · 5 = NOT KNOWN: a folder or a record
 *  could not be read, a record is of a Windows program (`w`, or the sh that answers is one of Windows, for a birth nobody could read says nothing: it lists its own processes alone, and has none of that number), a record names no process (or its number cannot be read: a title in another encoding behind it stops the «.» of that machine's sed), or that home has no such place at all (a run was started there: another login, or a disk that is not there). «Not there» is taken of the listing of the folder it would stand in, never of a look at it that failed: a link to a disk that is not there, or a place behind a dead mount, is named in that listing and cannot be looked at */
const runStandsScript = () => `echo
k=$1; V="$HOME/.vibespace"; no=; over=; saw=
[ -n "$k" ] && [ -d "$HOME" ] && [ -r "$HOME" ] && [ -x "$HOME" ] || exit 5
${procIdentityShellFns()}
${recordShellFns()}
${ownAgentFn()}
its=$(vs_own_agent)
${placeFns()}
vs_run() {
  [ -e "$1" ] || { vs_none "$1"; return 1; }
  grep -q . "$1" 2>/dev/null || { no=1; return 1; }
  grep -q '"exited":' "$1" 2>/dev/null && { over=1; return 1; }
  P=$(sed -n 's/.*"childPid":\\([0-9]*\\).*/\\1/p' "$1" 2>/dev/null | head -1)
  case "$P" in ''|*[!0-9]*) no=1; return 1;; esac
  grep -q '"startTime":"w' "$1" 2>/dev/null && { no=1; return 1; }
  case "$(uname -s 2>/dev/null)" in MINGW*|MSYS*|CYGWIN*) no=1; return 1;; esac
  vs_rec_lives "$1" "$P" || { over=1; return 1; }
}
vs_in "$V" || exit 5
if vs_in "$V/run"; then
  saw=1
  if vs_run "$V/run/$k.json"; then
    echo "PID=$P"
    tr '\\0' '\\n' < "/proc/$P/environ" 2>/dev/null | grep '^VIBESPACE_API=' | head -1
    exit 0
  fi
fi
for d in "$V"/*; do
  [ -d "$d" ] || { [ -e "$d" ] || ! vs_agent "$d" "$its" || vs_none "$d"; continue; }
  was=$no; vs_in "$d/state" && vs_in "$d/state/sessions" || { vs_agent "$d" "$its" || [ -e "$d/state" ] || no=$was; continue; }
  saw=1
  vs_run "$d/state/sessions/$k.json" && { case "$d" in "$V/$its") echo AGENT=own;; *) echo AGENT=apart;; esac; exit 0; }
done
[ -n "$no" ] && exit 5
[ -n "$over" ] && exit 4
[ -n "$saw" ] && exit 3
exit 5`;

/** …THE SAME QUESTION WHERE THE ROAD HANDS NO EXIT ON (a machine on a dial link; src/hosts.js runStands): the script in a shell of its own, and its end said as the last line. `standsSaid(out)` (PURE) → 'own' | 'apart' | 'keeper' = it lives, and who keeps it · 'ended' · null = not known, and so is an answer without that line */
const RUN_STANDS_END = '__VS_STANDS_END__';
const runStandsSaying = () => `(
${runStandsScript()}
)
echo "${RUN_STANDS_END}$?"`;
function standsSaid(out) {
  const lines = String(out || '').split('\n').map((l) => l.trim()), end = lines.map((l) => (l.startsWith(RUN_STANDS_END) ? l.slice(RUN_STANDS_END.length) : null)).filter((x) => x !== null).pop();
  if (end === '3' || end === '4') return 'ended';
  if (end !== '0') return null;
  const agent = lines.find((l) => l === 'AGENT=own' || l === 'AGENT=apart'); return agent ? agent.slice(6) : lines.some((l) => /^PID=\d+$/.test(l)) ? 'keeper' : null;
}

/** `vs_up <pid>`: the program that started this one, sh text (the look for a run and the sweep walk up by it) */
const parentShellFn = () => `vs_up() { sed -n 's/^.*) [^ ]* \\([0-9]*\\) .*/\\1/p' "/proc/$1/stat" 2>/dev/null | grep . || ps -p "$1" -o ppid= 2>/dev/null | tr -d ' '; }`;

/** THE writer sweep's harness-neutral pieces. The per-harness HOLDER legs
 *  (which fds / lock files / argv name a writer of THIS conversation) are the
 *  descriptor's `store.writerSweep(rid, shq, {protectSids, otherSids, protectPids, empty})` — claude and
 *  codex each compose their script from these pieces in their own file
 *  (src/harnesses/claude.js, codex.js); this module never branches on a
 *  harness id. `sweepSharedLegs()` = the daemon pipe-session-meta and keeper
 *  legs every script ends with (they reference the conversation id verbatim
 *  whatever the harness; the run of a live window of this hub that runs ANOTHER
 *  conversation now, `$OTHERS`, is none of it: 主开发 r16848). `sweepSharedFns()` =
 *  the functions alone, for a script whose own legs ask a record too, and then
 *  `sweepSharedRun()`. Every kill leg echoes `SWEPT:<pid>` so the caller
 *  can TELL THE USER what was stopped (the honesty rule — a sweep is
 *  destructive by design); a meta pid whose recorded birth no longer names it
 *  echoes `REFUSED:<pid>:<why>` and is NOT signalled (B-5ee1); a birth-less
 *  meta whose pid still answers echoes `UNPROVEN:<pid>` and is NEVER signalled (B-0bd4 U1, 主开发 r6722 (i): the
 *  resume it guards is REFUSED by name — sweepBlock — and a later Resume reads again). */
function sweepSharedLegs() { return `${sweepSharedFns()}\n${sweepSharedRun()}`; }
/** `vs_others_run <record>`: is it the run of such a window? `vs_spared_run <pid> <program>`: is this program, or one that stands above it, the process of a living record that the
 *  harness's own `vs_spared <record>` leaves alone (one that recorded no birth proves no program its own: it spares nobody)? Another program of that name in between = a tool's inside that run, a writer of its own: no. (`vs_run`: that record's name, the window's) */
function sweepSharedFns() {
  return `${procIdentityShellFns()}
${recordShellFns()}
${parentShellFn()}
vs_others_run() { case " $OTHERS " in *" $(basename "$1" .json) "*) return 0;; esac; return 1; }
spared=
vs_spared_pids() {
  for kf in "$HOME"/.vibespace/*/state/sessions/*.json "$HOME"/.vibespace/run/*.json; do
    [ -f "$kf" ] && ! grep -q '"exited"' "$kf" 2>/dev/null && vs_spared "$kf" || continue
    cpid=$(sed -n 's/.*"childPid":\\([0-9]*\\).*/\\1/p' "$kf" 2>/dev/null | head -1)
    [ -n "$cpid" ] && vs_rec_lives "$kf" "$cpid" && [ -n "$cst" ] && echo "$cpid:$(basename "$kf" .json)"
  done
}
vs_run=
vs_spared_run() {
  [ -n "$spared" ] || spared=". $(vs_spared_pids | tr '\\n' ' ')"
  [ "$spared" = '. ' ] && return 1
  up=$1; line=; hops=0
  while [ "$hops" -lt 40 ] && [ "\${up:-0}" -gt 1 ] 2>/dev/null; do
    line="$line $up"
    case "$spared" in *" $up:"*)
      vs_run=\${spared#*" $up:"}; vs_run=\${vs_run%% *}
      gap=
      for up in $line; do if vs_is_cli "$up" "$2"; then [ -z "$gap" ] || return 1; else gap=1; fi; done
      return 0;;
    esac
    up=$(vs_up "$up"); hops=$((hops+1))
  done
  return 1
}`;
}
function sweepSharedRun() {
  return `for kf in "$HOME"/.vibespace/*/state/sessions/*.json; do
  [ -e "$kf" ] || continue
  vs_rec_names "$kf" "$RID" || continue
  vs_others_run "$kf" && continue
  grep -q '"exited"' "$kf" 2>/dev/null && continue
  cpid=$(sed -n 's/.*"childPid":\\([0-9]*\\).*/\\1/p' "$kf" | head -1)
  [ -n "$cpid" ] || continue
  cst=$(sed -n 's/.*"startTime":"\\([^"]*\\)".*/\\1/p' "$kf" | head -1)
  if [ -z "$cst" ]; then kill -0 "$cpid" 2>/dev/null && ! vs_ended "$cpid" && echo "UNPROVEN:$cpid"
  elif vs_same_proc "$cpid" "$cst"; then kill -TERM "$cpid" 2>/dev/null && echo "SWEPT:$cpid"
  else case "$VS_SAME_WHY" in pid-recycled|unknown) echo "REFUSED:$cpid:$VS_SAME_WHY";; esac; fi
done
find "$HOME/.vibespace/run" -maxdepth 1 -name '*.json' 2>/dev/null | while read -r kf; do
  vs_rec_names "$kf" "$RID" || continue
  vs_others_run "$kf" && continue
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
 *  graph never reaches the builder (test-remote-command ⑧). `press`, `by` =
 *  whose start this is, the two words the look before it is handed (src/hosts.js
 *  findKeeperFor): a person's press is that person's act and passes the machine's
 *  Hub automation list, a start nobody pressed asks as the hub (B-0577). */
/** THE SAME SCRIPT AS A LOOK (row B-eccc), sh text that stands before it: the two words by which it ends a program are taken over. `kill` asks «does it live» whatever the signal was, and sends none; the old keeper's `stop`, which signals from a program of its own, is not run: its record's program is named
 *  where it still lives. Who would have been ended is told, and lives */
const LOOK_ONLY = `kill() { [ "$1" = -0 ] || set -- -0 "$2"; command kill "$@"; }
node() { vs_kf="$HOME/.vibespace/run/$3.json"; vs_kp=$(sed -n 's/.*"childPid":\\([0-9]*\\).*/\\1/p' "$vs_kf" 2>/dev/null | head -1); [ -n "$vs_kp" ] && vs_rec_lives "$vs_kf" "$vs_kp" && echo "UNPROVEN:$vs_kp"; }`;
/** …BUT WHAT AN ENDED RUN LEFT BEHIND (row B-de11, 主开发 r18161). A chat's wrapper can go and its program live on, with nobody to talk to it; the restart after that unexpected end is that conversation's own. Whoever bears that run's mark in its environment (`ends` = the run, as
 *  each start writes it there: src/ws-create.js) IS that run's program where nothing stands above it, up to what takes in the programs whose parent went (number 1, or the person's own systemd), but the chat's own wrapper with the same mark and the dtach right above that: it is ended as a
 *  person's press would, and told (`ENDED`). Every program that the agent of that run started bears the mark too, and a person may go on in one: whatever else stands above it, a tmux, a screen, a dtach the agent opened itself, lets it live, WHETHER THAT ONE'S MARK CAN BE READ OR NOT (a program
 *  that runs as another group, or one of Apple's own, hides it). What cannot be read at all is no yes either. (`vs_up`, `vs_argv` stand in the sweep's own text) */
const lookBut = (ends) => `ENDS=${ends}
vs_its_mark() { { tr '\\0' '\\n' < "/proc/$1/environ" || ps -p "$1" -E -o command= | tr ' ' '\\n'; } 2>/dev/null | sed -n 's/^CLAUDE_WEBUI_SESSION_ID=//p' | head -1; }
vs_its_own() {
  [ -n "$ENDS" ] && [ "$(vs_its_mark "$1")" = "$ENDS" ] || return 1
  vs_ip=$(vs_up "$1"); vs_iw=
  while [ "\${vs_ip:-0}" -gt 1 ] 2>/dev/null; do
    case "$(vs_argv "$vs_ip" 0) $(vs_argv "$vs_ip" 1)" in
      */chat-wrapper.js) [ "$(vs_its_mark "$vs_ip")" = "$ENDS" ] || return 1; vs_iw=1;;
      dtach\\ *|*/dtach\\ *) [ -n "$vs_iw" ] || return 1; vs_iw=;;
      */systemd\\ --user) return 0;;
      *) return 1;;
    esac
    vs_ip=$(vs_up "$vs_ip")
  done
  [ "$vs_ip" = 1 ]
}
kill() { [ "$1" = -0 ] || { vs_its_own "$2" && command kill "$@" && echo "ENDED:$2" && return 0; set -- -0 "$2"; }; command kill "$@"; }`;
/** how a run of that script is written and heard: a sweep, or a look, whose «swept» live on (but for those of `ends`). `q` = how a value is handed to that text */
const wayOf = (look, hostId, ends = '') => ({ said: (text, q) => (look ? `${LOOK_ONLY}\n${ends ? `${lookBut(q(ends))}\n` : ''}${text}` : text), heard: (out, via) => { const swept = parseSwept(out), r = sayRefused(out, hostId); if (!look) return { swept, ...r, via }; const ended = ends ? parseSwept(out, 'ENDED') : []; if (ended.length) console.log(`[writer-sweep] ${hostId || 'this machine'}: pid ${ended.join(', ')} — what the ended run ${ends} left behind: ended, so that its conversation comes back`); const stands = swept.filter((p) => !ended.includes(p)); return { swept: ended, ...r, unproven: [...r.unproven, ...stands], stands, look, via }; } });
/** HEARD TO ITS END, on either road (row B-de11): the end mark stands behind it. Without one it was cut at its bound, or its shell did not start, and that is never «nobody writes there»: it throws, with whom it had ended by then (`swept`),
 *  unless what came names a program that refuses the start by itself. `cut`: it ran, and was stopped at its bound or by a signal; else its shell did not start */
const wholeOf = (heard, out, via, cut = false) => {
  const r = heard(out, via), f = /^FILE:(none|there|unread)$/m.exec(String(out || '')); if (f) r.file = f[1];   // (row B-853f, `empty`: has this conversation a file there)
  if (new RegExp(`^${SWEEP_END}$`, 'm').test(String(out || '')) || sweepBlock(r) || r.held.length || r.refused.some((x) => x.why === 'in-terminal')) return r;
  throw Object.assign(new Error('the writer sweep did not run to its end on that machine (its end mark is missing)'), { cut, swept: r.swept });
};
/** `look` = nobody is ended: a start whose sender did not ask for a Resume in so many words (a flag typed among the extra arguments), or that nobody pressed at all (an automation's, row B-de11). What the sweep would have ended comes back as `unproven`, by which sweepBlock refuses that start and names it; `stands` = those of them it is sure of · `ends` (a look alone) = the ended run whose own program goes all the same (`lookBut`) */
async function sweepWriters(hosts, hostId, rid, { shq, timeoutMs = 20000, connectMs = 15000, execFileAsync, sweep, protectSids = [], protectPids = [], onOther = null, rc = null, press = false, by = '', look = false, ends = '', empty = false } = {}) {
  if (typeof sweep !== 'function') throw new Error('sweepWriters: no store.writerSweep hook for this harness');
  const lists = { protectSids, protectPids, otherSids: typeof onOther === 'function' ? onOther(rid) : [], ...(empty === true ? { empty: look ? 'look' : true } : {}) };
  const { said, heard } = wayOf(look, hostId, /^[\w.:-]{1,128}$/.test(ends) ? ends : ''), script = said(sweep(rid, shq, lists), shq);
  try {
    const dm = await hosts.deviceBounded(hostId, connectMs);
    const r = await dm.runCmd('sh', ['-c', `${script}\necho ${SWEEP_END}\n`], { timeoutMs, waitMs: timeoutMs + 5000, by: /^human:/.test(by || '') ? by : 'system:writer-sweep', ...(press === true ? { consent: true } : {}) }); // lane device-act-audit: the resume's double-writer sweep · `waitMs`: past that machine's own bound, or the answer that was cut there, with whom it names, comes to nobody
    return wholeOf(heard, r?.stdout, 'device', !!(r && (r.timedOut || r.signal)));
  } catch (e) {
    // ssh hosts keep the legacy per-op channel as the fallback the data plane
    // has always had; local and dial have no second channel by design.
    // …where the device road FAILED. A sweep that the machine's Hub automation list did not let through is answered (row B-0577): thrown on, and the caller goes on as where its sweep broke
    // …and a LOOK that ran there and was cut is not asked a second time by the other road: whoever waits for this start has waited its whole bound (row B-de11). A person's press gets the second road, as it always did
    if (!hostId || !execFileAsync || refusedByName(e) || (look && e.cut)) throw e;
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
    const body = said(sweep(rid, argq, lists), argq);
    // 主开发 r14193 (a must): ON THIS ROAD A LOST ARGUMENT IS A MASS STOP — an empty RID makes the shared legs' grep name EVERY record (every
    // conversation's child ended, every keeper stopped), a lost PROTECT or OTHERS un-protects this hub's live windows. The function's FIRST line refuses
    // before anything is scanned: the count exactly what the hub pushed AND the first not empty; else a status that is not nought, nothing
    // scanned, nothing signalled — the caller's failed-sweep answer stands (the Resume's warning)
    // r14212 (4): THE CALL LINE PRINTS AN END MARK after the function returns — a text cut between the function's closing brace and its
    // call, with ssh answering nought, would run nothing and read as a sweep that found nothing; a missing mark is a sweep that did not run
    // …and that line begins with an EMPTY ONE (row B-eccc, as the look and the question of rows B-a69b / B-7c5e): each answer is read as a whole line, and a login shell's own text may end without a newline: the one program that writes was named behind it, unheard, and the start went on
    const text = `vs_sweep() {\n[ "$#" -eq ${args.length} ] && [ -n "$1" ] || { echo 'the writer sweep refused: its arguments did not arrive whole' >&2; exit 3; }\n${body}\n}\necho; vs_sweep "$@" </dev/null; echo ${SWEEP_END}\n`;
    const before = e.swept || [], all = (r) => (before.length ? [...new Set([...before, ...((r && r.swept) || [])])] : (r && r.swept) || []);   // whom the first road had ended before it was cut is told, whatever this one answers
    try {
      const out = await execFileAsync('ssh', [...hosts.sshArgs(h, { multiplex: true }), '--', rc.remoteCommand(rc.ARGV_SCRIPT, ['sh', '-s', '--', ...args])], { env: hosts.sshEnv(), timeout: timeoutMs, encoding: 'utf-8', input: text });
      const r = wholeOf(heard, out, 'ssh'); return { ...r, swept: all(r) };
    } catch (e2) { if (before.length && e2 && typeof e2 === 'object') e2.swept = all(e2); throw e2; }
  }
}
/** the END MARK (r14212 (4)), printed after the sweep's last line: by the ssh road's call line, and as the last line of the text the device's road hands over (row B-de11) — its absence is a sweep that did not run to its end */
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
/** B-0bd4 U1 (主开发 r6722 (i)): THE RESUME IS REFUSED, answerable where it appears, while a process the sweep could not prove (or, row B-0848, could not tell from an open terminal's own program) may
 *  still write this conversation there — a birthless record whose pid answers, or a birth not read now (`unknown`). → null, or
 *  { code, message, i18n } naming the machine, the pid and what to do. Nothing is signalled; a later Resume sweeps again. */
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
// U1 cure (the round's should): a birthless record's pid may since belong to ANOTHER program (the machine rebooted, the agent died):
// the words ask the person to look before ending it — never «end it» of a pid that may be a stranger's
// B-0bd4 U2 (主开发 r7640 (1)): the refusal TEACHES THE WAY — the machine, the pid, what a person runs there to see it and end it, then
// «press Resume again» (the may-run row says the same tail: src/lib/stopped-why.js)
const SWEEP_BLOCK_KEY = i18nKey("Not resumed: pid {pid} on {machine} may still be writing this conversation — on {machine}, «ps -p {pid} -o args» shows what it is, and if it is this conversation's agent CLI, «kill {pid}» ends it. Then press Resume again. If it is another program, leave it: Resume is admitted once that pid is gone.");
// …and of a LOOK (row B-eccc: a flag typed among the extra arguments): that person stands in New Session, where no Resume is to be pressed
const LOOK_BLOCK_KEY = i18nKey("Not started: pid {pid} on {machine} may still be writing this conversation — on {machine}, «ps -p {pid} -o args» shows what it is, and if it is this conversation's agent CLI, «kill {pid}» ends it. Then press Create Session again. If it is another program, leave it: the start is admitted once that pid is gone.");
function sweepBlock(r, machine) {
  const pid = (r && (r.unproven || [])[0]) || ((r && r.refused) || []).find((x) => ['unknown', 'terminals-unread', 'still-there'].includes(x.why))?.pid;
  if (!pid) return null;
  const params = { pid: String(pid), machine: String(machine || 'this machine') };
  const key = r && r.look === true ? LOOK_BLOCK_KEY : SWEEP_BLOCK_KEY;
  return { code: 'resume-writer-unproven', message: key.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key, params } };
}
const _refusedSaid = new Set();
function sayRefused(stdout, hostId) {
  const r = parseRefused(stdout), where = hostId || 'this machine';
  for (const x of r.refused) {
    if (_refusedSaid.has(`${where}:${x.pid}`)) continue;
    _refusedSaid.add(`${where}:${x.pid}`);
    if (x.why === 'in-terminal') { console.warn(`[writer-sweep] ${where}: pid ${x.pid} — the program of an open terminal runs this conversation: not signalled, the resume refused`); _refusedSaid.delete(`${where}:${x.pid}`); continue; }
    if (x.why === 'terminals-unread') { console.warn(`[writer-sweep] ${where}: pid ${x.pid} — runs this conversation, and which programs the open terminals run could not be read: not signalled, the resume refused`); _refusedSaid.delete(`${where}:${x.pid}`); continue; }
    if (x.why === 'still-there') { console.warn(`[writer-sweep] ${where}: pid ${x.pid} — was asked to end and still runs this conversation, in which nothing was said yet: a second start under its id is refused`); _refusedSaid.delete(`${where}:${x.pid}`); continue; }
    console.warn(`[writer-sweep] ${where}: pid ${x.pid} — the daemon meta's recorded birth no longer names it (${x.why}), not signalled`);
  }
  for (const pid of r.unproven) console.warn(`[writer-sweep] ${where}: pid ${pid} — a daemon meta with no recorded birth names this conversation and the pid answers: not signalled, the resume refused`);
  const held = parseHeld(stdout);
  for (const x of held) console.warn(`[writer-sweep] ${where}: pid ${x.pid} — the program of an open window (${x.sid}) holds this conversation's file: not signalled, the resume refused`);
  return { ...r, held };
}
/** HELD:<pid>:<window> lines (row B-449d) → [{ pid, sid }], a window once: the program of a LIVING window of this hub holds this very conversation open. It was passed by in silence, and the start went on beside it. Who asked is answered by that window's name (src/resume-store.js heldRefusal) */
function parseHeld(stdout) {
  const out = [];
  for (const line of String(stdout || '').split('\n')) {
    const m = /^HELD:(\d{1,16}):([\w-]{1,128})$/.exec(line.trim());
    if (m && pidOk(m[1]) && !out.some((x) => x.sid === m[2])) out.push({ pid: m[1], sid: m[2] });
  }
  return out;
}

function parseSwept(stdout, word = 'SWEPT') {
  const out = [];
  for (const line of String(stdout || '').split('\n')) {
    const m = new RegExp(`^${word}:(\\d+)`).exec(line.trim());
    if (m) out.push(m[1]);
  }
  return out;
}

module.exports = { sweepSharedLegs, sweepSharedFns, sweepSharedRun, parentShellFn, ownAgentFn, runLookScript, RUN_LOOK_END, RUN_LOOK_UNREAD, runStandsScript, runStandsSaying, standsSaid, RUN_STANDS_END, SWEEP_END, sweepWriters, parseSwept, parseRefused, sweepBlock, SWEEP_BLOCK_KEY, fdScanShellFns, cliIdentityShellFns, procIdentityShellFns };
