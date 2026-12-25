'use strict';
// SYSINFO WIRING (decomposition #3): the remote machine snapshot ladder —
// device op first, ssh script fallback. Extracted verbatim; `hosts` arrives
// lazily (created later in boot order). ORCH tier.
// B-360d (r1020 / r1072): THE HUB HANDS THE SYSTEM FACTS ITS STARTER HERE, where it wires them (create, at the boot, before the
// hub listens): every program src/sysinfo.js starts then runs in the starter's small process (src/server/child-starter.js
// execFileVia), never a fork of the hub. The device agent hands none.
const sysinfo = require('../sysinfo');
const { pidAliveShellFn } = require('../cli-identity');
const PI = require('../proc-identity.js');
const PE = require('./page-end.js');
const RC = require('../remote-command.js');   // the one road a command takes to another machine's login shell

// Signal a process — the ONE user-facing kill path for every machine. sig is
// enum-whitelisted and pid integer-validated BEFORE any shell string is built.
const PROC_SIGS = new Set(['TERM', 'KILL', 'INT', 'HUP', 'STOP', 'CONT']);
const ENDS = new Set(['TERM', 'KILL', 'INT', 'HUP']);   // …of them the ends: a refused Pause says «nothing was sent», never «nothing was ended»

/** THE remote signal verdict: signal → settle → report, one script for both
 *  remote rungs. Module-level and EXPORTED so the suite drives the shipped
 *  bytes rather than a copy (the (p) lesson: a control that cannot reach the
 *  code it guards is not a control).
 *
 *  EXISTENCE IS `vs_alive`, NEVER `ps -p` (B-3185 r6, found by review).
 *  Both questions this script asks — "is it still there after the signal
 *  landed?" and "why did the signal fail?" — used to be spelled
 *  `ps -p N >/dev/null 2>&1`, and busybox `ps` has NO `-p` (measured here,
 *  busybox 1.37.0: `ps: invalid option -- 'p'` + usage to stderr, exit 1,
 *  stdout empty). On a host whose shell lives in busybox that made BOTH
 *  answers wrong, and the first one is not a mislabel but a manufactured
 *  outcome:
 *    · SUCCESS branch — a live process that ignores SIGTERM (`trap "" TERM`,
 *      measured) reported `OK-GONE` ⇒ `{ok:true, gone:true}`: the process
 *      table flipped the row to gone while the process kept running.
 *    · FAILURE branch — a pid we may not signal reported `ESRCH` ⇒ "no such
 *      process (already gone)" instead of "permission denied" (measured).
 *  r5 enumerated this file as a sibling of `hosts.js killPidShell` and left
 *  the probe alone on the reason that its `ps -p` "sits on the FAILURE branch
 *  of a kill that was already attempted" — true of the SECOND call, and the
 *  script has two. The ladder is now shared text (src/cli-identity.js), so
 *  there is no per-site reason left to get wrong.
 *
 *  `kill -0` alone would NOT do: it fails EPERM exactly as the real kill did,
 *  so on the failure branch every permission-denied kill would read "no such
 *  process". That was r4's objection and it stands — which is why `vs_alive`
 *  hands a `kill -0` FAILURE down to `[ -d /proc/N ]` and `ps -p N` instead of
 *  believing it, and only a silent ladder means "gone".
 *
 *  Exit status: every branch ends in an `echo`, so the script exits 0 and
 *  `_ssh` (which rejects a non-zero exit) never sees a verdict as a failure.
 *
 *  BY NUMBER AND START (B-55ac, 主开发 r16058): the row showed a process, and by the press its number may be another's. The start is read
 *  again ON THE LINE OF THE SIGNAL, by the product's one verdict (src/proc-identity.js `vs_same_proc`): another process's number now ⇒
 *  VS_MOVED, a start nothing there can read ⇒ VS_UNPROVEN, neither signalled. The `if` keeps the kill first in the sense above: the
 *  verdict asks WHO it is; whether the signal was allowed is still read off the kill itself, and `vs_alive` only explains a failed one.
 *  After an end the same verdict says whether THAT process is still there: a number handed out again within the half second is an end.
 *  Its first line is empty: the answer is read as a whole line, and a login shell's own text may end without a newline. */
function signalVerdictScript(pid, sig, start) {
  const p = Number(pid), t = PI.shownStart(start);
  // validated HERE, at the one place that builds the shell text — never
  // "the caller checked it".
  if (!Number.isInteger(p) || p <= 1) throw new Error('invalid pid');
  if (!PROC_SIGS.has(sig)) throw new Error('unsupported signal');
  if (!t) throw new Error('no start of that process');   // …and the start: the one form, which holds no quote
  return `echo
${pidAliveShellFn()}
${PI.procIdentityShellFns()}
if vs_same_proc ${p} '${t}' && kill -${sig} ${p} 2>/dev/null; then `
    + (ENDS.has(sig) ? `sleep 0.5; if vs_same_proc ${p} '${t}'; then echo OK-ALIVE; else case "$VS_SAME_WHY" in pid-recycled|zombie) echo OK-GONE ;; *) if vs_alive ${p}; then echo OK-ALIVE; else echo OK-GONE; fi ;; esac; fi; `
      : 'echo OK; ')
    + `else case "$VS_SAME_WHY" in same) if vs_alive ${p}; then echo EPERM; else echo ESRCH; fi ;; pid-recycled) echo VS_MOVED ;; zombie) echo ESRCH ;; gone) if vs_alive ${p}; then echo VS_UNPROVEN; else echo ESRCH; fi ;; *) echo VS_UNPROVEN ;; esac; fi`;
}

/** WHAT THAT SCRIPT ANSWERED → its word | null, by the one reader (src/server/page-end.js farWord). An end never takes a bare OK, the word
 *  of a pause or a resume. */
const signalVerdictWord = (out, sig) => PE.farWord(out, [...(ENDS.has(sig) ? ['OK-GONE', 'OK-ALIVE'] : ['OK']), 'VS_MOVED', 'VS_UNPROVEN', 'EPERM', 'ESRCH']);

function create({ getHosts }) {
  sysinfo.useStarter(require('./child-starter').execFileVia(require('./child-starter').childStarter()));   // B-360d: the System facts' programs from the starter, never a fork of the hub
  const hostsProxy = new Proxy({}, { get: (_, k) => { const h = getHosts(); return typeof h[k] === 'function' ? h[k].bind(h) : h[k]; } });
  const hosts = hostsProxy;
// Remote machine snapshot for the System panel's machine switcher.
// ONE IMPLEMENTATION (2.314.0, CS separation — this was a missed twin-set):
// the daemon bundles src/sysinfo.js and the `sysinfo` op runs it ON the
// machine, so local and remote share one interpretation of "used memory"
// (working set). The interpretation had already drifted once between the two
// copies — the local panel read raw memory.current (page cache included) and
// pinned at a false 100% while this script correctly used MemTotal −
// MemAvailable. The script below is now only the FALLBACK RUNG for
// daemon-less ssh hosts; its raw-host semantics (MemTotal = limit, no
// cgroup awareness) are the fallback's known limitation, not the contract.
// History stays LOCAL-only — the sampler runs in this server.
const REMOTE_SYSINFO_SCRIPT = `
U=$(uname)
if [ "$U" = Darwin ]; then
  T=$(sysctl -n hw.memsize 2>/dev/null)
  P=$(sysctl -n vm.pagesize 2>/dev/null || echo 4096)
  W=$(vm_stat 2>/dev/null | awk -v p="$P" '/Pages (active|wired down|occupied by compressor)/ {gsub("\\\\.","",$NF); s+=$NF} END {print s*p}')
  echo "MEM \${W:-0} \${T:-0}"
  echo "LOAD $(sysctl -n vm.loadavg 2>/dev/null | tr -d '{}')"
  echo "CPUS $(sysctl -n hw.ncpu 2>/dev/null)"
  df -k "$HOME" 2>/dev/null | tail -1 | awk '{print "DISK", $3*1024, ($3+$4)*1024}'
  ps ax -o rss=,pid=,command= 2>/dev/null | sort -k1,1 -rn | head -8 | sed 's/^ */PROC /'
else
  awk '/MemTotal/{t=$2*1024} /MemAvailable/{a=$2*1024} END{print "MEM", t-a, t}' /proc/meminfo
  echo "LOAD $(cut -d' ' -f1-3 /proc/loadavg)"
  echo "CPUS $(nproc 2>/dev/null || echo 1)"
  df -k "$HOME" 2>/dev/null | tail -1 | awk '{print "DISK", $3*1024, ($3+$4)*1024}'
  ps ax -o rss=,pid=,args= --sort=-rss 2>/dev/null | head -8 | sed 's/^ */PROC /'
fi`;
/** `by` (row B-1bcc) = the person whose open panel asks: a machine without the agent's own answer is read by a command. */
async function remoteSysinfo(hostId, { by } = {}) {
  const h = hosts.get(hostId);
  if (!h) throw new Error('unknown machine');
  // Ladder: device op (the shared module, run where the facts live) → ssh
  // script (daemon-less hosts) — the per-op fallback pattern every other
  // device op follows. Capability-gated: an old daemon is never asked.
  try {
    const dm = await hosts.deviceBounded(hostId, 6000, { by });
    const r = await dm.sysinfo();
    if (r?.mem) return { host: hostId, ...r };
  } catch { /* fall through to the ssh script */ }
  const out = await hosts._hostShell(h, REMOTE_SYSINFO_SCRIPT, { timeoutMs: 8000, by });
  const r = { host: hostId, procs: [] };
  for (const line of String(out).split('\n')) {
    const m = line.match(/^([A-Z]+) (.*)$/);
    if (!m) continue;
    const [, k, v] = m;
    if (k === 'MEM') { const [u, t] = v.trim().split(/\s+/).map(Number); if (t > 0) r.mem = { used: u, limit: t, pct: Math.round(u / t * 100) }; }
    else if (k === 'DISK') { const [u, t] = v.trim().split(/\s+/).map(Number); if (t > 0) r.disk = { used: u, total: t, pct: Math.round(u / t * 100) }; }
    else if (k === 'LOAD') { const l = v.trim().split(/\s+/).slice(0, 3).filter(Boolean); if (l.length) r.load = l; }
    else if (k === 'CPUS') { const n = parseInt(v, 10); if (n > 0) r.cpus = n; }
    else if (k === 'PROC') { const pm = v.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/); if (pm && r.procs.length < 8) r.procs.push({ rss: Number(pm[1]) * 1024, pid: Number(pm[2]), cmd: pm[3].slice(0, 400) }); }
  }
  if (!r.mem && !r.load && !r.procs.length) throw new Error('probe returned nothing usable');
  return r;
}
// ── Process manager (2.354.0, btop-like): full table + signal, same ladder ──
// The table's interpretation lives in ONE place (src/sysinfo.js): locally the
// server calls listProcs(), a daemon machine runs the same module via the
// proc-list op, and the ssh fallback rung runs the same `ps axo` line with
// parsePsProcs() interpreting the output orchestrator-side.
// B-55ac: each row carries its process's START beside its number on all three roads. An agent older than that sends rows without one:
// they are handed on as they are — nothing can be signalled from them, and the page says why; the hub fills no gap by a script over
// the link at each reading (it would stand in the device's own record of acts every five seconds).
async function remoteProcs(hostId, { by } = {}) {
  const h = hosts.get(hostId);
  if (!h) throw new Error('unknown machine');
  try {
    const dm = await hosts.deviceBounded(hostId, 6000, { by });
    const r = await dm.procList();
    if (r?.procs) return { host: hostId, ...r };
  } catch { /* fall through to the ssh rung */ }
  // B-55ac: the starts and the table in ONE call, run by a POSIX shell whatever the account's login shell is
  const out = await hosts._hostShell(h, RC.remoteCommand(sysinfo.TABLE_SCRIPT), { timeoutMs: 10000, by });
  const { rows: all, starts } = sysinfo.parseTable(out);
  if (!all.length) throw new Error('process listing returned nothing usable');
  // no CPU sampling on the ssh rung (stateless per call) — ps lifetime % only
  return { host: hostId, procs: sysinfo.capProcs(all), total: all.length, sampled: false, starts };
}

// The ONE user-facing kill path for every machine — `hostId` is a parameter.
// The shell text it sends is built by signalVerdictScript (module level, so
// the suite can drive the shipped bytes).
// B-55ac (主开发 r16039 / r16058): THE ROW NAMES A PROCESS BY NUMBER AND START (`start`, as the row carried it). A number alone (an older
// page) and a row without a start are refused HERE, by name, on every road: nothing is signalled and no script is sent.
async function signalProc(hostId, pidRaw, sigRaw, { start, by = 'system:sysinfo' } = {}) {
  const sig = String(sigRaw || 'TERM').toUpperCase().replace(/^SIG/, '');
  if (!PROC_SIGS.has(sig)) throw new Error('unsupported signal');
  const far = hostId ? hosts.get(hostId) : null;
  if (hostId && !far) throw new Error('unknown machine');
  const machine = far ? far.name || far.id : null, sent = !ENDS.has(sig);
  if (!hostId && Number(pidRaw) === process.pid) throw new Error('that is the VibeSpace server itself — restart it via Update / systemctl, not a kill');
  const asked = PE.askedEnd(pidRaw, start, { machine, sent });
  const { pid } = asked;
  if (!hostId) {
    const r = PE.endShown(asked, { signal: 'SIG' + sig, sent, what: 'a process the System panel showed',
      // B-f698 verify r1: a user kill is never "unexpected"; r2: a CONT delivers a TERM sent while STOPped — it refreshes
      before: (p) => { if (sig !== 'STOP') { try { require('./unexpected-exit').markAskedByPid(p, 'user-signal', { refreshOnly: sig === 'CONT' }); } catch { } } } });
    if (r.gone) throw new Error('no such process (already gone)');   // it had ended before the press: nothing was sent
    // B-346d's recorder (c): noted only after the kill succeeded (a failed one threw above), in the note's OWN fence (r1455):
    // a note that fails never tells the person that a kill which landed failed
    try { require('./signal-ledger.js').noteSignal(pid, 'the person: the process panel', 'SIG' + sig); } catch { /* the ledger is a record, never the kill's answer */ }
    if (sent) return { ok: true };
    await new Promise((resolve) => setTimeout(resolve, 450));
    return { ok: true, gone: !['same', 'unknown'].includes(PI.judge(PI.identityFromToken(pid, asked.start)).verdict) };   // THAT process: its number may be another's already
  }
  const h = far;
  const script = signalVerdictScript(pid, sig, asked.start);
  let out = '';
  // rung choice happens at CONNECT time only: once a device link exists, a
  // runCmd failure must NOT fall through to ssh — the signal may already have
  // landed and a blind re-send double-signals the process. Honesty over retry.
  let dm = null;
  try { dm = await hosts.deviceBounded(hostId, 6000, { by }); } catch { }
  if (dm) {
    try { out = String((await dm.runCmd('sh', ['-c', script], { timeoutMs: 8000, by })).stdout || ''); }
    catch (e) { throw new Error('device link failed mid-signal (it may or may not have landed) — check the table and retry: ' + e.message); }
  } else out = String(await hosts._hostShell(h, script, { timeoutMs: 10000, by }));
  const word = signalVerdictWord(out, sig);
  if (word === 'VS_MOVED') throw PE.endRefusal('end_moved', { pid, machine, sent });
  if (word === 'VS_UNPROVEN') throw PE.endRefusal('end_unread', { pid, machine, sent });
  if (word === 'EPERM') throw new Error("permission denied (another user's process)");
  if (word === 'ESRCH') throw new Error('no such process (already gone)');
  if (word === 'OK-GONE') return { ok: true, gone: true };
  if (word === 'OK-ALIVE') return { ok: true, gone: false };
  if (word === 'OK') return { ok: true };
  throw new Error('signal verdict unreadable: ' + out.slice(0, 120));
}

/** POST /api/sysinfo/signal — a person's press on a row of the panel: {host?, pid, start, sig} */
async function signalRoute(req, res) {
  if (!PE.personsPress(req, res)) return;
  const b = req.body || {};
  try { res.json(await signalProc(String(b.host || ''), b.pid, b.sig, { start: b.start, by: require('../device-audit.js').byOfReq(req) })); }
  catch (e) { res.status(e.status || 400).json(PE.endRefusalBody(e) || { error: e.message, ...(e.status === 503 && e.code ? { code: e.code } : {}) }); }   // a held machines list keeps its 503 and its name
}

  return { sysinfo, remoteSysinfo, remoteProcs, signalProc, signalRoute };
}
module.exports = { create, signalVerdictScript, signalVerdictWord, PROC_SIGS };
