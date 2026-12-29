'use strict';
/**
 * THE agent-CLI process identity — ONE rule, expressed twice (B-3185 r3).
 *
 * "Is pid N the `claude` / `codex` CLI?" is asked by three consumers that used
 * to answer it three different ways:
 *
 *   · the pre-resume WRITER SWEEP (src/writer-sweep.js) — decides who receives
 *     a SIGTERM, runs as POSIX shell on this machine, an ssh host or a dialed
 *     device;
 *   · the ssh discovery CO leg (src/hosts.js) — decides which codex threads are
 *     RUNNING, same shell, embedded VERBATIM from here;
 *   · the DISCOVERY FACTS (src/discovery-facts.js) — the local listing, the
 *     device snapshot's lock scan and its CO lines, in JavaScript.
 *
 * B-3185 replaced the substring/whole-argv rule with an EXECUTABLE test in the
 * shell copies and left the JS copy alone, recording the twin instead of
 * killing it. That record was the honest thing to do and also the thing the
 * STANDING SWEEP exists to stop: a rule with two spellings has two behaviours
 * the moment either is touched. Both spellings now live in THIS file, side by
 * side, and scripts/test-writer-sweep.mjs drives the SAME live pids through
 * both and demands the same verdict.
 *
 * THE RULE, in three rungs, because the CLI ships in three shapes:
 *   1. argv[0]'s BASENAME is the CLI name (`~/.local/bin/claude`, the vendor's
 *      `…/vendor/<triple>/bin/codex`) — the measured shape of a real install;
 *   2. argv[0] is an INTERPRETER (node/bun/deno) and its first NON-FLAG operand
 *      is the CLI's entry point (`node <prefix>/bin/claude`,
 *      `node …/@anthropic-ai/claude-code/cli.js`, `node …/@openai/codex/bin/codex.js`);
 *   3. the EXECUTABLE IMAGE is the CLI (`/proc/<pid>/exe` basename), or it is
 *      the native install's version file (`…/<name>/versions/<ver>`, whose
 *      basename is a version number) AND the process still PRESENTS as the CLI.
 *
 * Never a later argument, never the whole command line: the retired rule fired
 * on `tail -f ~/.claude/projects/<id>.jsonl`, on an editor with the transcript
 * open, and on a test process running from a worktree under ~/.claude/ — which
 * matched its own guard and SIGTERMed itself.
 *
 * RUNG 3 IS NARROWED BY THE PRESENTATION (r2). The CLI RE-EXECS ITS OWN IMAGE
 * as its bundled helper tools: measured live on the dev box, twice, minutes
 * apart, 18–19 processes have an exe under `…/.local/share/claude/versions/<ver>`
 * and 2–3 of them are `ugrep -G --ignore-files …` whose argv[0] is a bare
 * `ugrep`. "Runs the CLI's binary image" is therefore NOT "is the CLI". The
 * rung takes either honest presentation — argv[0] basename STARTS WITH the CLI
 * name (a launcher that names it), or argv[0] basename EQUALS the exe basename
 * (nothing was renamed: a wrapper's `exec "$IMG" "$@"`) — and a re-exec'd
 * helper satisfies neither, because it renames itself to the tool it runs.
 *
 * `(deleted)` IS STRIPPED FROM THE IMAGE (r3). When the image file is replaced
 * on disk while the process runs, the kernel appends ` (deleted)` to
 * /proc/<pid>/exe — and that is not an exotic state: it is exactly what the
 * claude auto-updater and `npm i -g @openai/codex` do to LIVE sessions. Without
 * the strip, both executable rungs miss (basename `claude (deleted)`, and the
 * "nothing was renamed" disjunct compares `2.1.257` against `2.1.257 (deleted)`),
 * so the ONE process the sweep exists to stop — a mid-update CLI still writing
 * the transcript — survived it. The double-writer corruption class the sweep
 * prevents is most likely precisely when an update has just landed.
 *
 * ARGV IS A LIST OF NUL-SEPARATED WORDS, AND A WORD MAY CONTAIN A NEWLINE
 * (r4). The JS side reads that list directly; the shell side could not, so it
 * turned NULs into newlines and took the Nth LINE — which is the FIRST LINE of
 * the Nth word. The two spellings therefore disagreed about who a process is
 * exactly when a word carries a newline, and the disagreement pointed the wrong
 * way on a KILL path: argv[0] `/opt/x/claude<LF>/usr/bin/tail` is basename
 * `tail` to JS and `claude` to the old shell (verified on a live process). The
 * shell now parks real newlines on \001 across the line select, so "the Nth
 * line" IS "the Nth NUL-record" in both spellings, and the `ps` fallback
 * flattens its blob the way the JS twin's /\s+/ split already did.
 *
 * THAT LAST CLAUSE WAS PROSE UNTIL r5. `vs_argv`'s `else` branch only runs
 * where there is no /proc, so on a Linux box every fixture takes the rung
 * above it and the sentence had no assertion behind it. test-writer-sweep §15
 * now DRIVES it without editing a byte of this file: it re-roots `/proc/$1/`
 * (all THREE literals — leaving the exe read live lets rung 3 answer and the
 * `ps` rung never decides), puts a stand-in `ps` first on PATH (measured:
 * procps renders an embedded newline as a SPACE, so this box's own `ps`
 * cannot produce the input the flattening exists for), and runs `procArgv` /
 * `isCliProcess` in a child whose /proc reads THROW so the JS twin really
 * takes its own fallback. Both must return the same word and the same
 * verdict; the control is this line without the `tr`.
 *
 * …AND THE VALUE STILL HAD TO SURVIVE `$(…)`, WHICH STRIPS EVERY TRAILING
 * NEWLINE (r4, second half — found by MEASURING the first half rather than
 * describing it). A word or path that ENDS in one read `…/claude` in the shell
 * and `…/claude<LF>` in JS: the shell said YES where this file says NO, on the
 * paths that kill. All three captures were affected — argv[0] (rung 1), the
 * interpreter operand (rung 2) and `readlink /proc/<pid>/exe` (rung 3, which no
 * argv fixture can reach) — and a TRAILING \001 was eaten the same way, since
 * the park byte comes back out as a newline. `vs_cap` below captures all three:
 * a sentinel byte inside the subshell protects the tail, then exactly one
 * terminator — the one the producer printed — comes off.
 *
 * THE SHELL TEXT RUNS UNDER THE REMOTE LOGIN SHELL, NOT `sh`. The device rung
 * runs it as `sh -c`, but both ssh rungs — the sweep's fallback
 * (writer-sweep.js sweepWriters) and the discovery CO leg (hosts.js `_ssh`) —
 * hand the script to `ssh host -- <script>`, which the REMOTE USER'S LOGIN
 * SHELL interprets. So "POSIX sh" is the floor, not the target, and every
 * pattern here has to mean the same thing in zsh too. It bit immediately: in
 * zsh `(…)` is a glob GROUP, so the unquoted `${e% (deleted)}` above matched
 * " deleted" and stripped NOTHING — the r3 fix would have been dead on exactly
 * the hosts whose login shell is zsh (a very common default, including this
 * dev box). Quote any pattern whose literal characters are special somewhere.
 *
 * DEPENDENCY-FREE ON PURPOSE: the agentd bundle carries discovery-facts, so it
 * now carries this too. node builtins only, no repo imports.
 */
const fs = require('fs');
const { execFileSync, execFile } = require('child_process');

/** argv[0] values that mean "the real program is an ARGUMENT" (rung 2). */
const INTERPRETERS = new Set(['node', 'nodejs', 'node.exe', 'bun', 'deno']);
/** how many leading flags rung 2 will skip before giving up (shell twin: 6). */
const MAX_INTERP_FLAGS = 6;
/** the kernel's marker for "this image was unlinked/replaced since exec". */
const DELETED_SUFFIX = / \(deleted\)$/;

// `${x##*/}` and `${x%/*}`, verbatim — including the shell's answer for a value
// with NO slash (basename = the value, dirname = the value).
const shBase = (p) => { const s = String(p == null ? '' : p); const i = s.lastIndexOf('/'); return i < 0 ? s : s.slice(i + 1); };
const shDir = (p) => { const s = String(p == null ? '' : p); const i = s.lastIndexOf('/'); return i < 0 ? s : s.slice(0, i); };

/** `vs_argv <pid> <i>` in JS: the i-th argv word, '' when unknown.
 *  /proc first (zero fork), `ps -o args=` where there is no /proc (macOS/BSD).
 *  NEVER throws — a machine-wide walk races every exiting process.
 *  B-f64b: WHERE /proc EXISTS a pid it cannot read is gone — no second program (Linux's ps reads the same /proc, so it can
 *  add nothing; the boot's walk paid one synchronous fork + exec, up to 2 s, per pid that exited mid-walk: 33 s held on a
 *  busy machine). `opts.execImpl` / `opts.procRoot` are the leg's seams. */
function procArgv(pid, i, { execImpl = execFileSync, procRoot = PROC_ROOT } = {}) {
  try {
    const parts = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf-8').split('\0');
    return parts[i] === undefined ? '' : parts[i];
  } catch { /* no /proc, or the pid went away */ }
  if (hasProcfs(procRoot)) return '';   // B-f64b: gone — never a ps per exited pid
  try {
    const out = execImpl('ps', ['-p', String(pid), '-o', 'args='], { encoding: 'utf-8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return out ? (out.split(/\s+/)[i] || '') : '';
  } catch { return ''; }
}

/** THE PORTABLE {uid, argv} VALUE READ — one ladder, one memo (B-eac2 residual
 *  (c), which collapsed the fourth spelling of it into this module).
 *
 *  `procArgv` above answers ONE word; this answers the two facts a caller needs
 *  when it is about to decide whether a live pid is a process WE started: its
 *  uid and its whole argv. /proc first (zero fork), `ps -p <pid> -o uid=,args=`
 *  where there is no /proc — macOS is "full support" in the README and has no
 *  procfs at all, so a procfs-only reader answers `null` for EVERY pid there,
 *  and a caller that reads `null` as "nothing is running under that number"
 *  will spawn over a live process.
 *
 *  IT IS A VALUE READ, NEVER AN EXISTENCE PROBE (the §17 standing sweep's
 *  rule). `kill -0` — `pidAliveShellFn` / `process.kill(pid, 0)` — is the only
 *  thing allowed to decide whether a process is there; a `ps` that cannot
 *  answer yields `null` HERE, which means "no evidence", never "gone".
 *
 *  `ps` renders argv as ONE blob (an embedded newline becomes a space, an
 *  argument containing spaces is indistinguishable from two words), so a caller
 *  may ask this answer questions like "does it contain `serve`" but may never
 *  reconstruct a command line from it.
 *
 *  Memoised for PS_IDENTITY_TTL_MS because callers ask the two questions about
 *  the same pid back to back; the memo is per-pid, so a different pid is always
 *  a fresh read rather than a stale answer. */
const PS_IDENTITY_TTL_MS = 1000;
let psIdentityMemo = null;         // { pid, at, val }
function readPsIdentity(pid, { execImpl = execFileSync, now = Date.now } = {}) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  const t = now();
  if (psIdentityMemo && psIdentityMemo.pid === pid && t - psIdentityMemo.at < PS_IDENTITY_TTL_MS) return psIdentityMemo.val;
  let val = null;
  try {
    const out = execImpl('ps', ['-p', String(pid), '-o', 'uid=,args='], { encoding: 'utf8', timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] });
    // one line per process; `ps` may also print a header on dialects that
    // ignore the `=` suffix, and a leading blank is normal for a padded uid
    const line = String(out || '').split('\n').map((l) => l.trim()).find((l) => /^\d+\s+\S/.test(l));
    const m = line ? /^(\d+)\s+(.*)$/.exec(line) : null;
    if (m) {
      const argv = m[2].split(/\s+/).filter((x) => x !== '');
      val = { uid: Number(m[1]), argv: argv.length ? argv : null };
    }
  } catch { val = null; }
  psIdentityMemo = { pid, at: t, val };
  return val;
}

/** The whole argv of a live pid, or null when NOTHING on this host can say (no
 *  /proc AND no usable `ps`, hidepid, or the process vanished between reads). */
function procCmdline(pid, opts) {
  const procRoot = (opts && opts.procRoot) || PROC_ROOT;
  try {
    const a = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\0').filter((x) => x !== '');
    if (a.length) return a;
  } catch { /* no /proc, hidepid, or it went away */ }
  if (hasProcfs(procRoot)) return null;   // B-f64b: where /proc exists its silence is the answer (ps reads the same /proc)
  const ps = readPsIdentity(pid, opts);
  return ps && ps.argv ? ps.argv : null;
}

/** The uid a live pid runs as, or null on the same terms. */
function procUid(pid, opts) {
  const procRoot = (opts && opts.procRoot) || PROC_ROOT;
  try { return fs.statSync(`${procRoot}/${pid}`).uid; } catch { /* no /proc, or it went away */ }
  if (hasProcfs(procRoot)) return null;   // B-f64b: as procCmdline
  const ps = readPsIdentity(pid, opts);
  return ps && Number.isFinite(ps.uid) ? ps.uid : null;
}

/** ONE /proc sample of a pid — `{ starttime, state, cpuTicks, reapedTicks, rssBytes,
 *  anonBytes, pssBytes }` (`state`: the stat line's own letter — Z a zombie, B-6c46) — or null when procfs cannot say (no /proc,
 *  hidepid, vanished). `starttime`
 *  is stat field 22 (clock ticks since boot: pid+starttime is the identity
 *  every keeper adopts by, never a bare pid — pids are recycled), `cpuTicks` =
 *  utime+stime (fields 14+15) = this process's OWN work, `reapedTicks` =
 *  cutime+cstime (fields 16+17) = the work of every child it has WAITED for
 *  (2026-09-14, the desktop keeper's r3: a burner whose work runs in
 *  short-lived children carried its ticks away with each child, so a set
 *  sampled over its LIVE pids read 0-1 % while the box ran at 110 %; the
 *  kernel had already folded that time into the parent's cutime, which
 *  nobody read). `rssBytes` from status VmRSS. Fields are counted from the
 *  LAST ')' because comm may hold spaces and parens. The runaway guards of
 *  opencode-serve and the desktop-app keeper both read this ONE function
 *  (2026-09-13) — a VALUE read, never an existence probe; which ticks a guard
 *  SUMS is the consumer's rule (desktop-display.sessionSample: a SET counts
 *  each unit of work exactly once as own+reaped; opencode-serve samples ONE
 *  pid and keeps `cpuTicks` — a lone parent's cutime arrives as a lifetime
 *  lump the moment a long-lived child exits, which is a spike, not a rate).
 *
 *  MEMORY (2026-09-25, the Chrome desktop-app runaway): VmRSS counts every
 *  page a process maps, INCLUDING the pages it shares with its siblings
 *  (the binary, the libraries, the zygote's copy-on-write heap), so a SUM of
 *  VmRSS over a multi-process app counts each shared page once per process —
 *  measured on this box, 891 chrome pids: ΣVmRSS 94.67 GB vs ΣPss 15.09 GB.
 *  `{memory: true}` also reads /proc/<pid>/smaps_rollup → `pssBytes` (the
 *  proportional set size: a shared page split between its sharers, so a SUM
 *  over a set counts it once) — ≈1.1 ms per pid on this box (the kernel walks
 *  the page tables), which is why identity callers (procStart) never ask for
 *  it. `anonBytes` = status RssAnon+RssShmem (free — the same read as VmRSS),
 *  the fallback when smaps_rollup is unreadable (EACCES, a kernel before
 *  4.14). null = that metric could not be read for this pid. A process with
 *  NO address space (a zombie, a kernel thread: status carries no VmRSS
 *  line) holds no user memory, so every metric is an exact 0 for it — a
 *  zombie member must not switch a whole set's memory guard off. */
function procSample(pid, { procRoot = PROC_ROOT, memory = false } = {}) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try {
    const stat = fs.readFileSync(`${procRoot}/${pid}/stat`, 'utf8');
    let status = null;
    try { status = fs.readFileSync(`${procRoot}/${pid}/status`, 'utf8'); } catch { status = null; }
    let smaps = null;
    if (memory) { try { smaps = fs.readFileSync(`${procRoot}/${pid}/smaps_rollup`, 'utf8'); } catch { smaps = null; } }
    return parseProcSample(stat, status, smaps, memory);
  } catch { return null; }
}
/** The async twin of procSample (same files, same parse — `parseProcSample`
 *  is the ONE interpretation): the keepers' ticks read their sets through it
 *  so a 25-process app's ≈27 ms of smaps_rollup page-table walks run on the
 *  libuv pool, not on the event loop. Memory is always read. */
async function procSampleAsync(pid, { procRoot = PROC_ROOT } = {}) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  const rd = (f) => fs.promises.readFile(`${procRoot}/${pid}/${f}`, 'utf8').catch(() => null);
  const [stat, status, smaps] = await Promise.all([rd('stat'), rd('status'), rd('smaps_rollup')]);
  if (stat == null) return null;
  try { return parseProcSample(stat, status, smaps, true); } catch { return null; }
}
const kbLine = (text, key) => { const m = new RegExp(`^${key}:\\s+(\\d+)\\s*kB`, 'm').exec(text || ''); return m ? Number(m[1]) * 1024 : null; };
/** PURE: the three /proc texts of one pid → the sample (null when stat does
 *  not parse). `status`/`smaps` may be null (unreadable). */
function parseProcSample(stat, status, smaps, memory) {
  const f = String(stat).slice(String(stat).lastIndexOf(')') + 2).split(' ');
  const cpuTicks = Number(f[11]) + Number(f[12]);
  const reapedTicks = Number(f[13]) + Number(f[14]);
  const starttime = Number(f[19]);
  if (!Number.isFinite(cpuTicks) || !Number.isFinite(starttime)) return null;
  const vmRss = kbLine(status, 'VmRSS');
  const noMm = status != null && vmRss == null;          // zombie / kernel thread: no address space
  const rssBytes = vmRss || 0;
  let anonBytes = null, pssBytes = null;
  if (noMm) { anonBytes = 0; pssBytes = memory ? 0 : null; }
  else {
    const anon = kbLine(status, 'RssAnon'), shm = kbLine(status, 'RssShmem');
    anonBytes = anon != null && shm != null ? anon + shm : null;
    if (memory) pssBytes = kbLine(smaps, 'Pss');
  }
  return { starttime, state: String(f[0] || ''), cpuTicks, reapedTicks: Number.isFinite(reapedTicks) ? reapedTicks : 0, rssBytes, anonBytes, pssBytes };   // state: the stat line's own letter (B-6c46 cure: a zombie is Z)
}
/** The memory metrics a SET can be judged by, strongest first. */
const MEM_METRICS = Object.freeze(['pss', 'anon', 'rss']);
const MEM_FIELD = Object.freeze({ pss: 'pssBytes', anon: 'anonBytes', 'anon-sum': 'anonBytes', rss: 'rssBytes' });
/**
 * PURE: ONE memory reading for a SET of per-pid samples — `{ memBytes,
 * memMetric, rssBytes }`. The set's metric is the STRONGEST one EVERY member
 * could provide (pss > anon > rss), and the sum uses that metric for EVERY
 * member — never a mix (a PSS for one process beside a private-RSS for its
 * sibling is not a footprint of anything). `rssBytes` = ΣVmRSS, kept as a
 * secondary FACT (never judged: over a multi-process set it counts every
 * shared page once per process). 'rss' as the metric means neither PSS nor
 * RssAnon was readable for some member — the runaway guard then SKIPS its
 * memory rule (src/runaway-guard.js), it never compares a sum of RSS.
 *
 * 'anon' is a footprint only for a set of ONE process (2026-09-25 r2): RssAnon
 * counts a copy-on-write page once per process that still shares it (a
 * zygote's heap in every renderer) and RssShmem counts shared memory once per
 * mapper, so over several processes Σ(RssAnon+RssShmem) is itself a
 * per-process sum — measured on this box over 889 chrome pids: 22.87 GB vs
 * ΣPss 15.15 GB (+51 %). A set with MORE than one member holding an address
 * space (a zombie holds none) that falls back to it is named 'anon-sum':
 * recorded, never judged (src/runaway-guard.js JUDGED_METRICS).
 */
function setMemory(samples) {
  const list = (samples || []).filter(Boolean);
  let rssBytes = 0;
  for (const s of list) rssBytes += Number(s.rssBytes) || 0;
  let metric = MEM_METRICS.find((m) => list.every((s) => Number.isFinite(s[MEM_FIELD[m]]))) || 'rss';
  if (metric === 'anon' && list.filter((s) => (Number(s.rssBytes) || 0) > 0).length > 1) metric = 'anon-sum';
  let memBytes = 0;
  for (const s of list) memBytes += Number(s[MEM_FIELD[metric]]) || 0;
  return { memBytes, memMetric: metric, rssBytes };
}
/**
 * PURE: ONE sample over a set's per-pid samples — `{ cpuTicks, memBytes,
 * memMetric, rssBytes, pids }` or null when none answered (no evidence).
 * `reaped` true = cpuTicks counts own + reaped work (a SET: each unit once);
 * false = own work only (the browser tree walk's rule, unchanged).
 */
function setSample(samples, { reaped = true } = {}) {
  const list = (samples || []).filter(Boolean);
  if (!list.length) return null;
  let cpuTicks = 0;
  for (const s of list) cpuTicks += s.cpuTicks + (reaped ? (s.reapedTicks || 0) : 0);
  return { cpuTicks, ...setMemory(list), pids: list.length };
}

/** ── THE PROCESS TREE, READ WITHOUT FORKING (2026-09-09) ──────────────────
 *
 *  "Who is pid N's parent?" and "which pids did N fork?" are the last two
 *  process-table questions the discovery sweep was asking with a CHILD PROCESS
 *  per item — `ps -p <pid> -o ppid=` for every claude lock file (the tmux pane
 *  lookup) and `pgrep -P <childPid>` for every live session. They live here
 *  with the identity rule for one reason: they are the same kind of fact, read
 *  from the same place, and the answer must not depend on which caller asks.
 *
 *  THE COST IS THE FORK, NOT THE WAIT. `execFile` is asynchronous about the
 *  WAIT; fork(2)/posix_spawn still copies the CALLING process's page tables on
 *  the calling thread, so the parent is BLOCKED for the copy before any child
 *  runs. Measured in a plain node process on the dev box (2026-09-09), one
 *  `spawn('true')`: 1.8 ms at 45 MB RSS, 18.8 ms at 543 MB, 67-73 ms at 1.5 GB.
 *  A server is a 1.5 GB process, and `Promise.all` over N spawns serialises N
 *  of those forks into ONE tick — which is why a 61-lock pod answered every
 *  session create and every kill with an 11-17 s event-loop block, and why the
 *  2.242.0 sync→async fix (which fixed only the wait) did not end the class.
 *
 *  SO: /proc FIRST, ALWAYS. `/proc/<pid>/stat` field 4 is the ppid and
 *  `/proc/<pid>/task/<tid>/children` lists what that thread forked (Linux
 *  ≥ 3.5) — pure reads of a virtual filesystem, no fork, no page tables. The
 *  no-/proc rung (macOS/BSD, where "full support" is a README promise) is ONE
 *  `ps -eo pid=,ppid=` FOR THE WHOLE SWEEP, memoised — never one exec per pid,
 *  which is the shape being retired.
 *
 *  A VALUE READ, NEVER AN EXISTENCE PROBE (the §17 standing-sweep rule, same
 *  as `readPsIdentity` above): an answer nobody could give is `null` / `[]` =
 *  "no evidence", which every caller here reads as "no tmux pane" / "no
 *  children we can see", never as "the process is gone". `kill -0` remains the
 *  only thing allowed to decide existence.
 *
 *  `procRoot` is injectable so the no-/proc rungs can be DRIVEN on Linux — the
 *  r5 lesson from `vs_argv`: a rung no test can reach is prose. */
const PROC_ROOT = '/proc';
/** How long ONE parent/children table stands. Deliberately shorter than the
 *  /api/sessions cache (4.5 s), so consecutive sweeps re-read rather than
 *  reason about a stale table, while the N reads WITHIN one sweep share it. */
const PROC_TABLE_TTL_MS = 2000;
/** A missing /proc is re-checked; a present one is remembered for good. */
const PROCFS_RECHECK_MS = 60000;
const _procfsSeen = new Map(); // procRoot -> { at, present }
let _parentIndex = null;       // { at, root, byChild, byParent }

/** Does this machine have a procfs? YES is a platform fact and is remembered
 *  permanently; NO is re-checked, because one failed stat (EMFILE, a mount
 *  still coming up) must never become a permanent downgrade to forking. */
function hasProcfs(procRoot = PROC_ROOT, now = Date.now) {
  const hit = _procfsSeen.get(procRoot);
  if (hit && (hit.present || now() - hit.at < PROCFS_RECHECK_MS)) return hit.present;
  let present = false;
  try { present = fs.statSync(`${procRoot}/self`).isDirectory(); } catch { present = false; }
  _procfsSeen.set(procRoot, { at: now(), present });
  return present;
}

/** /proc/<pid>/stat field 4 (ppid), or null when it cannot be read.
 *  comm may contain spaces AND parens, so the fields are counted from the LAST
 *  ')' — the same rule session-store's `procStartTicks` uses for field 22.
 *  rest[0] is the state (field 3), so the ppid is rest[1]. */
function ppidFromStat(procRoot, pid) {
  try {
    const stat = fs.readFileSync(`${procRoot}/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    const v = Number(rest[1]);
    return Number.isInteger(v) && v >= 0 ? v : null;
  } catch { return null; }
}

/** /proc/<pid>/stat field 22 (starttime, clock ticks since boot) as the
 *  string the claude lock's `procStart` carries, or null when unreadable. The
 *  ONE reader (session-store's discovery and the lock capture's writer
 *  witness both ask it). Counted from the LAST ')' — rest[0] is field 3. */
function procStartTicks(pid, opts = {}) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return null;
  try {
    const stat = fs.readFileSync(`${opts.procRoot || PROC_ROOT}/${n}/stat`, 'utf8');
    const v = stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
    return v ? String(v) : null;
  } catch { return null; }
}

/** The ONE parent/children table per sweep — built by walking /proc (zero
 *  fork) or, where there is no /proc, by ONE `ps -eo pid=,ppid=`. Memoised for
 *  PROC_TABLE_TTL_MS: the callers ask about many pids back to back. */
function parentIndex({ procRoot = PROC_ROOT, execImpl = execFileSync, now = Date.now } = {}) {
  const t = now();
  if (_parentIndex && _parentIndex.root === procRoot && t - _parentIndex.at < PROC_TABLE_TTL_MS) return _parentIndex;
  const byChild = new Map(), byParent = new Map();
  const add = (pid, ppid) => {
    byChild.set(pid, ppid);
    if (!byParent.has(ppid)) byParent.set(ppid, []);
    byParent.get(ppid).push(pid);
  };
  if (hasProcfs(procRoot, now)) {
    let ents = [];
    try { ents = fs.readdirSync(procRoot); } catch { ents = []; }
    for (const name of ents) {
      if (!/^\d+$/.test(name)) continue;
      const pp = ppidFromStat(procRoot, name);
      if (pp != null) add(Number(name), pp);
    }
  } else {
    try {
      const out = execImpl('ps', ['-eo', 'pid=,ppid='], {
        encoding: 'utf8', timeout: 5000, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
      });
      for (const line of String(out || '').split('\n')) {
        const m = /^\s*(\d+)\s+(\d+)\s*$/.exec(line);
        if (m) add(Number(m[1]), Number(m[2]));
      }
    } catch { /* an unanswerable `ps` leaves an EMPTY index — no evidence, never a claim */ }
  }
  _parentIndex = { at: t, root: procRoot, byChild, byParent };
  return _parentIndex;
}

/** The parent pid of a live pid, or null when nothing here can say. */
function readPpid(pid, opts = {}) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return null;
  const procRoot = opts.procRoot || PROC_ROOT;
  const direct = ppidFromStat(procRoot, n);
  if (direct != null) return direct;
  // With a procfs present, /proc answers for EVERY live pid — a miss means the
  // process exited or is hidden, and a `ps` table would say the same thing at
  // the price of a fork. The table rung belongs to machines with no /proc.
  if (hasProcfs(procRoot, opts.now || Date.now)) return null;
  const v = parentIndex({ ...opts, procRoot }).byChild.get(n);
  return v === undefined ? null : v;
}

/** The pids a live pid forked (direct children only, the `pgrep -P` answer).
 *  EVERY THREAD IS ASKED: children are recorded against the thread that forked
 *  them, and a multi-threaded parent may fork off any of them, so the union of
 *  `task/<tid>/children` is the whole answer while `task/<pid>/children` alone
 *  is only the main thread's. A kernel built without CONFIG_PROC_CHILDREN
 *  answers nothing at all — that is the ONE table's other job. */
function readChildPids(pid, opts = {}) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return [];
  const procRoot = opts.procRoot || PROC_ROOT;
  if (hasProcfs(procRoot, opts.now || Date.now)) {
    let tasks = [];
    try { tasks = fs.readdirSync(`${procRoot}/${n}/task`); } catch { return []; }
    const out = new Set();
    let answered = false;
    for (const t of tasks) {
      let txt = null;
      try { txt = fs.readFileSync(`${procRoot}/${n}/task/${t}/children`, 'utf8'); } catch { continue; }
      answered = true;
      for (const w of txt.split(/\s+/)) { const c = Number(w); if (Number.isInteger(c) && c > 0) out.add(c); }
    }
    if (answered) return [...out];
  }
  return [...(parentIndex({ ...opts, procRoot }).byParent.get(n) || [])];
}

/** ── THE SESSION TABLE (2026-09-14, the desktop-app keeper's r2) ────────────
 *
 *  A process the keeper spawns DETACHED is a session leader (setsid ⇒ sid ==
 *  pid), and everything it forks inherits that sid unless it setsid()s
 *  itself. "Which pids are in session S" is therefore the census a keeper
 *  needs to (a) stop an application TOGETHER WITH the children it forked (a
 *  `sh -c 'x & sleep'` wrapper's `sleep`, a helper), (b) sample the CPU/RSS
 *  the whole application burns (a launcher whose work is in a child), and
 *  (c) verify that a listening socket belongs to the picture server it
 *  recorded. Read from the SAME /proc walk shape as `parentIndex` — stat
 *  field 6, counted from the LAST ')' — memoised for PROC_TABLE_TTL_MS, and
 *  a VALUE read: no /proc ⇒ an EMPTY table = no evidence, never "nothing is
 *  in that session". There is deliberately NO `ps` rung: X11 desktop apps
 *  are a /proc-machine feature in v1 (the keeper refuses non-local hosts),
 *  and a rung no test can reach is prose. */
function sidFromStat(procRoot, pid) {
  try {
    const stat = fs.readFileSync(`${procRoot}/${pid}/stat`, 'utf8');
    const rest = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    const v = Number(rest[3]);
    return Number.isInteger(v) && v >= 0 ? v : null;
  } catch { return null; }
}
/** The session id of one pid (stat field 6), or null (no /proc, no such pid). */
function readSid(pid, opts = {}) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return null;
  return sidFromStat(opts.procRoot || PROC_ROOT, n);
}
let _sessionIndex = null; // { at, root, bySid: Map<sid, pid[]> }
function sessionIndex({ procRoot = PROC_ROOT, now = Date.now, fresh = false } = {}) {
  const t = now();
  if (!fresh && _sessionIndex && _sessionIndex.root === procRoot && t - _sessionIndex.at < PROC_TABLE_TTL_MS) return _sessionIndex;
  const bySid = new Map();
  if (hasProcfs(procRoot, now)) {
    let ents = [];
    try { ents = fs.readdirSync(procRoot); } catch { ents = []; }
    for (const name of ents) {
      if (!/^\d+$/.test(name)) continue;
      const sid = sidFromStat(procRoot, name);
      if (sid == null) continue;
      if (!bySid.has(sid)) bySid.set(sid, []);
      bySid.get(sid).push(Number(name));
    }
  }
  _sessionIndex = { at: t, root: procRoot, bySid };
  return _sessionIndex;
}
/** Every live pid whose session id is `sid` (the leader included when it is
 *  alive). `[]` = no evidence (no /proc) or an empty session. `fresh:true`
 *  rebuilds the table NOW — a caller judging a pid it spawned since the last
 *  walk (a listener's owner, a stop's targets) may not read a memo. */
function sessionMembers(sid, opts = {}) {
  const n = Number(sid);
  if (!Number.isInteger(n) || n <= 0) return [];
  return [...(sessionIndex(opts).bySid.get(n) || [])];
}

/** One reused buffer for the read below. 64 KiB covers every real command
 *  line; a read that FILLS it re-reads that one pid whole, so a giant argv is
 *  answered correctly instead of silently truncated. SHARING IT IS ONLY SAFE
 *  BECAUSE ONE PROCESS'S READ IS SYNCHRONOUS END TO END and what is kept of it
 *  is copied out: the buffer is never live across a yield. */
const CMDLINE_BUF = Buffer.allocUnsafe(64 * 1024);

/** THE NARROW FORM (row B-6bb9): THE COMMAND LINES OF THE PROCESSES OF THESE NAMES, AND OF NO OTHER. /proc/<pid>/cmdline is read under the
 *  memory lock of the process it is of. Whoever holds that lock (a thread of it in a page fault or an unmap on a storage that does not
 *  answer) keeps the reader in the kernel, where no timer of ours ends it: on the hub's one loop that reader IS the hub, for as long as
 *  a stranger's storage takes. So only a process whose SHORT NAME (/proc/<pid>/comm: no such lock) is one of `names` is read; every other
 *  one is passed by unread. One of these names in uninterruptible sleep (its state, off its stat line: no such lock either), or inside its
 *  exec (its command line reads empty), is NOT READ, never «not one of them»: it is looked at again until `waitMs` has gone, the loop free
 *  between two looks (a page coming back takes milliseconds), and what is still not read then is handed back by its number.
 *  A command line longer than the buffer above is read again whole. → { rows: [{ pid, starttime, raw: Buffer }], unread: [pid] } (`starttime`:
 *  field 22 of the stat line its state came off, read BEFORE its command line: a number that names another process by then has another start).
 *  cmdlinesOfNamedNow: the one look, for a caller that cannot wait (a hub's start). */
const COMM_BYTES = 15, UNREAD_WAIT_MS = 250, UNREAD_EVERY_MS = 25, LOOK_AT_ONCE = 400;
/** the short name the kernel gives a process that starts this program: the base name of its path, its first 15 bytes */
const kernelNameOf = (program) => Buffer.from(shBase(program), 'utf8').subarray(0, COMM_BYTES).toString('latin1');
/** a live process's short name, or null (gone) */
const shortNameOf = (pid, procRoot = PROC_ROOT) => { try { return fs.readFileSync(`${procRoot}/${pid}/comm`, 'latin1').replace(/\n$/, ''); } catch { return null; } };
/** …and its state's letter (Z ended, X ended and on its way out, D in uninterruptible sleep) with its start, [] when it is gone */
const stateOf = (pid, procRoot = PROC_ROOT) => { try { const s = fs.readFileSync(`${procRoot}/${pid}/stat`, 'latin1'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); return [f[0], Number(f[19])]; } catch { return []; } };
function lookAtNamed(names, procRoot, rows) {
  const want = new Set(names);
  /** true = answered (read, ended, or another program by now) */
  return (name) => {
    if (!want.has(shortNameOf(name, procRoot))) return true;
    const [st, starttime] = stateOf(name, procRoot);
    if (!st || /[ZXx]/.test(st)) return true;
    if (st === 'D') return false;
    let fd = -1;
    try {
      fd = fs.openSync(`${procRoot}/${name}/cmdline`, 'r');
      const n = fs.readSync(fd, CMDLINE_BUF, 0, CMDLINE_BUF.length, 0);
      if (!n) return false;
      rows.push({ pid: Number(name), starttime, raw: n === CMDLINE_BUF.length ? fs.readFileSync(`${procRoot}/${name}/cmdline`) : Buffer.from(CMDLINE_BUF.subarray(0, n)) });
      return true;
    } catch { return true; /* gone meanwhile, or another user's: no evidence, never a claim */
    } finally { if (fd >= 0) { try { fs.closeSync(fd); } catch { } } }
  };
}
const pidsListed = (procRoot) => { try { return fs.readdirSync(procRoot).filter((e) => /^[1-9]\d*$/.test(e)); } catch { return []; } };
function cmdlinesOfNamedNow(names, { procRoot = PROC_ROOT } = {}) {
  const rows = [], look = lookAtNamed(names, procRoot, rows), left = pidsListed(procRoot).filter((e) => !look(e));
  return { rows, unread: left.map(Number) };
}
async function cmdlinesOfNamed(names, { procRoot = PROC_ROOT, waitMs = UNREAD_WAIT_MS } = {}) {
  const rows = [], look = lookAtNamed(names, procRoot, rows), all = pidsListed(procRoot);
  let left = [];
  for (let i = 0; i < all.length; i += LOOK_AT_ONCE) { if (i) await new Promise((r) => setImmediate(r)); left.push(...all.slice(i, i + LOOK_AT_ONCE).filter((e) => !look(e))); }   // a machine of thousands is no one held turn
  for (const t0 = Date.now(); left.length && Date.now() - t0 < waitMs;) { await new Promise((r) => setTimeout(r, UNREAD_EVERY_MS)); left = left.filter((e) => !look(e)); }
  return { rows, unread: left.map(Number) };
}

/** Which live processes OF ONE PROGRAM carry `needle` in their command line —
 *  the `pgrep -f` question of the kill path (ws-handler asks it to find the
 *  dtach master that owns a session's socket). → pids, `.starts` = the start
 *  each had as it was read (Map pid → field 22; empty where there is no /proc),
 *  `.unread` = the pids of that name whose command line could not be read
 *  (above): the caller judges them as they stand, never as «not one of them».
 *
 *  WHICH PROGRAM: `opts.program` = the path it is started by; `opts.named` =
 *  short names more (that of a process the caller knows is one of it, read by
 *  shortNameOf). A process is of the program when its short name is one of
 *  them: the kernel gives a process the base name of the path it was started
 *  by, cut at 15 bytes, and a fork keeps it — so does a link's own name. A
 *  start through a script that runs a file of ANOTHER name is known by `named`
 *  alone; this process's own name is never taken from there (a child between
 *  its fork and its exec still bears it, and would open the walk again to
 *  every program of the same runtime). None given is a mistake and is thrown.
 *
 *  /proc FIRST for the same reason as readPpid/readChildPids: `pgrep` is a
 *  fork, paid in proportion to this process's own size (69 ms of held loop at
 *  1.5 GB beside 2 ms at 58 MB), and walks every process as this does.
 *
 *  MATCHING IS A LITERAL SUBSTRING, `pgrep -f`'s is an ERE — so this rung is
 *  STRICTLY NARROWER on a path full of `.` and `-`. That is the safe direction
 *  for a caller that SIGTERMs what it finds, and it cannot miss the real
 *  holder, whose argv carries the path verbatim. `/proc/<pid>/cmdline` is
 *  NUL-separated where `pgrep` sees spaces, so a needle containing a space is
 *  matched against the joined form; a space-free needle must lie inside ONE
 *  argv word and therefore needs no normalisation. */
async function pidsMatchingCmdline(needle, opts = {}) {
  const want = Buffer.from(String(needle == null ? '' : needle), 'utf8'), none = Object.assign([], { starts: new Map(), unread: [] });
  if (!want.length) return none;
  const procRoot = opts.procRoot || PROC_ROOT;
  if (hasProcfs(procRoot, opts.now || Date.now)) {
    const own = shortNameOf('self', procRoot), names = [opts.program ? kernelNameOf(opts.program) : null, ...(opts.named || []).filter((n) => n !== own)].filter(Boolean);
    if (!names.length) throw new TypeError('pidsMatchingCmdline: which program is asked for? A command line is read of no process but one of its name (B-6bb9)');
    const joined = want.includes(0x20), { rows, unread } = await cmdlinesOfNamed(names, { procRoot, ...(opts.waitMs != null ? { waitMs: opts.waitMs } : {}) });
    const holds = ({ raw }) => { const hay = joined ? Buffer.from(raw) : raw; if (joined) for (let i = 0; i < hay.length; i++) if (hay[i] === 0) hay[i] = 0x20; return hay.indexOf(want) !== -1; };
    const hits = rows.filter(holds);
    return Object.assign(hits.map((r) => r.pid), { starts: new Map(hits.map((r) => [r.pid, r.starttime])), unread });
  }
  // NO /proc (macOS/BSD): ONE `pgrep -f` for the whole question — never one
  // per candidate, which is the shape this module exists to retire.
  // No `execImpl` seam here on purpose: `procRoot` already makes this rung
  // reachable on Linux (test-discovery-spawn §9 drives it over a re-rooted
  // procfs and COUNTS the real `execFile`), and a control parameter no leg
  // ever passes is an unmeasured shape wearing a testability costume.
  const out = await new Promise((res) => {
    try {
      execFile('pgrep', ['-f', String(needle)], { encoding: 'utf-8', timeout: 2000 },
        (err, stdout) => res(err && !stdout ? '' : String(stdout || '')));
    } catch { res(''); }
  });
  const hits = [];
  for (const line of out.split('\n')) { const p = parseInt(line.trim(), 10); if (p > 0) hits.push(p); }
  return Object.assign(hits, { starts: new Map(), unread: [] });
}

/** Drop the memoised tables — for a test that wants to measure "one exec per
 *  sweep" twice in a row, and for nothing else in production. */
function resetProcTables() { _parentIndex = null; _sessionIndex = null; _procfsSeen.clear(); }

/** `readlink /proc/<pid>/exe` with the kernel's ` (deleted)` marker stripped.
 *  '' when there is no /proc, no permission, or no such process. */
function procExe(pid) {
  try { return String(fs.readlinkSync(`/proc/${pid}/exe`)).replace(DELETED_SUFFIX, ''); }
  catch { return ''; }
}

/** THE predicate. `name` is the CLI's own name ('claude' | 'codex' | …).
 *  The JS twin of `vs_is_cli` below — same rungs, same order, same answers
 *  (scripts/test-writer-sweep.mjs drives both over the same live pids). */
function isCliProcess(pid, name) {
  const n = String(name || '');
  if (!n) return false;
  const a0 = procArgv(pid, 0);
  const b0 = shBase(a0);
  // rung 1 — argv[0] IS the CLI
  if (b0 === n || b0 === n + '.exe') return true;
  // rung 2 — an interpreter running the CLI's entry point (first NON-FLAG operand)
  if (INTERPRETERS.has(b0)) {
    for (let i = 1; i <= MAX_INTERP_FLAGS; i++) {
      const a = procArgv(pid, i);
      if (!a) return false;
      if (a.startsWith('-')) continue;
      const b = shBase(a);
      if (b === n || b === n + '.js' || b === n + '.mjs' || b === n + '.cjs') return true;
      if (b === 'cli.js' || b === 'cli.mjs' || b === 'cli.cjs') return shBase(shDir(a)).includes(n);
      return false;
    }
    return false;
  }
  // rung 3 — the executable image, narrowed by how the process presents itself
  const e = procExe(pid);
  if (!e) return false;
  const be = shBase(e);
  if (be === n || be === n + '.exe') return true;
  if (e.includes(`/${n}/versions/`)) {
    if (b0.startsWith(n)) return true;              // a launcher that NAMES the CLI
    if (a0 && b0 === be) return true;               // nothing renamed: `exec "$IMG" "$@"`
  }
  return false;
}

/** The SAME rule as POSIX shell functions, for the sweep and the ssh discovery
 *  CO leg (both embed this text VERBATIM). `vs_is_cli <pid> <name>`.
 *
 *  vs_argv silences the WHOLE cmdline compound, not just `tr`: a failing
 *  redirect is reported by the SHELL, and a machine-wide scan races every
 *  exiting process, so `cannot open /proc/N/cmdline` would otherwise land on
 *  the stderr of a script whose stderr the callers read.
 *
 *  B-f64b: the JS twin answers «gone» with NO ps where /proc exists; this shell twin keeps its `else ps -p` rung — it
 *  runs on the remote machine through ssh, never on the hub's loop, and the verdicts agree (Linux's ps reads the same /proc). */
function cliIdentityShellFns() {
  return `vs_argv() {
  if [ -r "/proc/$1/cmdline" ]; then
    # the redirect itself fails LOUDLY (shell-level) when the pid exits between
    # the test and the open — routine in a machine-wide scan, so the whole
    # compound, not just tr, is silenced
    #
    # NUL-SAFE (r4). An argv WORD may itself contain a newline, and the JS twin
    # reads the NUL-separated record — so "turn NULs into newlines and take the
    # Nth LINE" answered with the FIRST LINE of the Nth word, and the two
    # spellings disagreed about who a process is. On a KILL path that is not
    # cosmetic: argv[0] \`/opt/x/claude<LF>/usr/bin/tail\` has basename \`tail\`
    # (the JS twin: not the CLI) and first line \`/opt/x/claude\` (the old shell:
    # the CLI) — a reader the sweep would have swept. Real newlines are
    # parked on \\001 while the line select runs and restored after it, so the
    # Nth line IS the Nth NUL-record in both spellings. The word's TRAILING
    # bytes are then preserved by vs_cap below — \`$(…)\` would eat them, and
    # that half of the same defect is the one that says YES where the JS twin
    # says NO. (Residue: a literal \\001 inside an argv word comes back as a
    # newline. It cannot move a \`/\`, so the basename splits at the same place
    # in both spellings and every comparison here is against a name carrying
    # neither byte — the swap can only make a word look LESS like the CLI.)
    { tr '\\n' '\\001' < "/proc/$1/cmdline" | tr '\\0' '\\n' | sed -n "$(($2 + 1))p" | tr '\\001' '\\n'; } 2>/dev/null
  else
    # \`ps\` answers with one blob and the JS twin splits it on /\\s+/, which
    # treats a newline exactly like a space; awk splits per LINE, so without
    # flattening first the two spellings index different words whenever \`ps\`
    # wraps or an argument carries a newline.
    ps -p "$1" -o args= 2>/dev/null | tr '\\n' ' ' | awk -v i="$(($2 + 1))" '{ print $i }'
  fi
}
vs_cap() {
  # CAPTURE THE EXACT BYTES (r4). \`$(…)\` strips EVERY trailing newline, so
  # parking newlines above was only half the fix: a word (or a path) that ENDS
  # in one still read differently in the two spellings, and in the direction
  # that KILLS — JS keeps \`…/claude<LF>\` (basename \`claude<LF>\`, NOT the
  # CLI) while the shell was handed \`…/claude\` (the CLI). A sentinel byte
  # appended INSIDE the subshell protects the tail; then exactly ONE terminator
  # — the one the producer itself added (sed / awk / readlink each print
  # value + LF) — comes off. Measured: without this, argv[0] \`/usr/bin/claude\`
  # + LF answered YES here and NO in \`isCliProcess\`.
  #
  # The next TWO lines are ONE assignment: a single-quoted LITERAL newline (the
  # only portable way to name one, and \${v%"\$nl"} needs it as a value). Do not
  # "tidy" them onto one line — and keep the quotes: an unquoted pattern is how
  # the auto-update suffix strip further down silently died under zsh.
  # (The word it strips is not spelled here on purpose: the suite's negative
  # control removes that mechanism and then asserts NO mention survives.)
  vs_c_nl='
'
  vs_c_v=$("$@" 2>/dev/null; printf x)
  vs_c_v=\${vs_c_v%x}
  vs_c_v=\${vs_c_v%"$vs_c_nl"}
}
vs_is_cli() {
  vs_cap vs_argv "$1" 0
  vs_c_a0=$vs_c_v
  case "\${vs_c_a0##*/}" in "$2"|"$2".exe) return 0;; esac
  case "\${vs_c_a0##*/}" in
    node|nodejs|node.exe|bun|deno)
      vs_c_i=1
      while [ "$vs_c_i" -le ${MAX_INTERP_FLAGS} ]; do
        vs_cap vs_argv "$1" "$vs_c_i"
        vs_c_a=$vs_c_v
        [ -n "$vs_c_a" ] || return 1
        case "$vs_c_a" in -*) vs_c_i=$((vs_c_i + 1)); continue;; esac
        vs_c_d=\${vs_c_a%/*}
        case "\${vs_c_a##*/}" in
          "$2"|"$2".js|"$2".mjs|"$2".cjs) return 0;;
          cli.js|cli.mjs|cli.cjs) case "\${vs_c_d##*/}" in *"$2"*) return 0;; esac;;
        esac
        return 1
      done
      return 1
      ;;
  esac
  vs_cap readlink "/proc/$1/exe"
  vs_c_e=$vs_c_v
  [ -n "$vs_c_e" ] || return 1
  # the kernel appends " (deleted)" once the image is replaced on disk — which
  # is what an auto-update does to a LIVE session, so BOTH executable rungs
  # below would miss exactly the process the sweep exists to stop.
  # THE PATTERN IS QUOTED because this text runs under the REMOTE LOGIN SHELL
  # (\`ssh host -- <script>\`), and in zsh an unquoted \`(deleted)\` is a glob
  # GROUP matching the bare word — so \${e% (deleted)} silently strips nothing
  # and the fix is dead on exactly the hosts whose login shell is zsh.
  # Quoting makes it a literal in every shell (POSIX: quoted chars in the word
  # are not pattern characters). Verified dash/bash/busybox/zsh/ksh.
  vs_c_e=\${vs_c_e%' (deleted)'}
  case "\${vs_c_e##*/}" in "$2"|"$2".exe) return 0;; esac
  case "$vs_c_e" in
    */"$2"/versions/*)
      # it PRESENTS as the CLI (a shim/launcher argv[0])…
      case "\${vs_c_a0##*/}" in "$2"*) return 0;; esac
      # …or it renamed nothing at all (argv[0] IS the image: a wrapper's
      # \`exec "\$IMG" "\$@"\`). A re-exec'd helper always renames itself.
      [ -n "$vs_c_a0" ] && [ "\${vs_c_a0##*/}" = "\${vs_c_e##*/}" ] && return 0
      ;;
  esac
  return 1
}`;
}

/** `vs_alive <pid>` — DOES THIS PID EXIST, in ONE spelling for every shell that
 *  kills or signals (B-3185 r6). Emitted beside `cliIdentityShellFns()` because
 *  it answers the question that comes BEFORE identity and it runs on the same
 *  three transports, under the same floor: `sh -c` on the device rung, and the
 *  REMOTE USER'S LOGIN SHELL on both ssh rungs (the (q) lesson) — so busybox
 *  `ash` is a real floor, not a hypothetical.
 *
 *  EVERY RUNG IS POSITIVE EVIDENCE. `kill -0` is POSIX and a BUILTIN in every
 *  shell that can interpret this text (dash/bash/busybox/zsh/ksh — no fork, no
 *  `ps` dialect), and when it SUCCEEDS the pid exists, full stop. Its FAILURE
 *  is the ambiguous half: kill(2) with signal 0 runs the same permission check
 *  as a real signal, so EPERM (another user's LIVE process) and ESRCH (gone)
 *  share one exit status — which is why a failure is not the verdict here, it
 *  is the question handed to the next rung: `[ -d /proc/N ]` (Linux, incl.
 *  every busybox host, world-visible for processes we may not signal) and then
 *  `ps -p N` (the no-/proc rung: BSD and macOS `ps` do have `-p`). Only when
 *  all three say nothing does the caller get to say "gone".
 *  (Honest edge: under `hidepid=2` a foreign process is invisible to both
 *  /proc rungs and to `ps`, and reads as gone — as it always did.)
 *
 *  IT LIVES HERE BECAUSE THE PREVIOUS ROUND PROVED A PER-SITE REASON IS NOT A
 *  GUARD (r6). r5 fixed `hosts.js killPidShell` and ENUMERATED the sibling —
 *  `src/server/sysinfo-wiring.js signalProc` — then let it keep its own
 *  `ps -p` on a hand-written reason: "there it sits on the FAILURE branch of a
 *  kill that was already attempted, so it can only mislabel an outcome, never
 *  manufacture one". The reason described a script that has TWO `ps -p` calls
 *  and was only true of the second. The FIRST is the post-signal aliveness
 *  check on the SUCCESS branch, and there a busybox-blind probe manufactures
 *  exactly the outcome r5 was hunting: measured on this box (busybox 1.37.0,
 *  a live process with `trap "" TERM`), the pre-r6 script answers `OK-GONE`
 *  ⇒ `signalProc` returns `{ok:true, gone:true}` — the table flips the row to
 *  gone, the user believes the process died, and it is still running. (The
 *  failure branch's mislabel is real too, and also measured: a pid we may not
 *  signal answered `ESRCH` = "no such process (already gone)" instead of
 *  EPERM.) So the probe is not reasoned about per site any more — there is ONE
 *  definition and both scripts embed it, and the suite's STANDING SWEEP fails
 *  any `ps -p` used as an existence test anywhere on a kill/signal path.
 *  **A twin kept alive by a comment is a twin; the comment is only as good as
 *  its author's count of the call sites.**
 *
 *  NO JS TWIN ON PURPOSE. The local branches of the same routes call
 *  `process.kill(pid, 0)` and read `e.code` — node distinguishes EPERM from
 *  ESRCH directly, which is the very thing a shell cannot do and the only
 *  reason this ladder exists. A JS `vs_alive` would be a strictly worse copy
 *  of an errno the local path already has. */
function pidAliveShellFn() {
  return `vs_alive() {
  # POSITIVE EVIDENCE ONLY, and never from one dialect of ps. \`kill -0\` is a
  # builtin in every shell that can interpret this text; its SUCCESS is proof.
  # Its failure is ambiguous (EPERM vs ESRCH share an exit status), so it is
  # handed on rather than believed: \`[ -d /proc/N ]\` covers Linux (busybox
  # included) and \`ps -p N\` the no-/proc rung (BSD/macOS ps has -p).
  kill -0 "$1" 2>/dev/null && return 0
  [ -d "/proc/$1" ] && return 0
  ps -p "$1" >/dev/null 2>&1
}`;
}

module.exports = {
  isCliProcess, cliIdentityShellFns, pidAliveShellFn, procArgv, procExe, readPsIdentity, procCmdline, procUid, procSample, procSampleAsync, parseProcSample, setMemory, setSample, MEM_METRICS,
  hasProcfs, readPpid, readChildPids, procStartTicks, readSid, sessionIndex, sessionMembers, pidsMatchingCmdline, cmdlinesOfNamed, cmdlinesOfNamedNow, kernelNameOf, shortNameOf, resetProcTables,
  PS_IDENTITY_TTL_MS, PROC_TABLE_TTL_MS, PROCFS_RECHECK_MS, INTERPRETERS, MAX_INTERP_FLAGS,
};
