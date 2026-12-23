// System info + memory-pressure watch (2.216.0 — userL's instance was
// OOMKilled at its 32Gi pod limit after a week of process accumulation; the
// pod-level kill takes EVERY dtach session with it, and nothing warned).
// read() = container-aware snapshot for the System rail panel; startWatch()
// = cheap cgroup poll that broadcasts a `sysinfo-alert` (amber ≥80% of the
// limit, red ≥92%) with the top RSS consumers, so the user can kill the
// culprit BEFORE the kernel kills everything.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const PI = require('./proc-identity.js');   // a row's START (B-55ac), in the one form every checker of a process reads; already in the device bundle's closure
const SR = require('./store-read.js');   // PURE (B-f276, r4991): the store-read law's answer — already in the device bundle's closure (no new input); the HOLD is the hub's, handed in
const { execFile } = require('child_process');

// THE HUB HANDS ITS STARTER (B-360d, lane bl-keys-misc — the coordinator's r1020: GET /api/sysinfo held the hub's loop 62 ms in ONE
// turn while this module's programs were started by a FORK of the hub; src/server/child-starter.js B-91aa measured those forks on
// the owner's 4.5–5 GB hub). EVERY program this module starts goes through `runProgram`: the runner the hub hands (its starter in
// execFile's shape, child-starter.js execFileVia — the starter's words live THERE, hub-only, so the device agent's signed bundle
// keeps its bytes) else execFile from this process — the device agent hands none (its own small process, as the desktop belt's).
// The hub hands it in src/server/sysinfo-wiring.js create (where it wires these facts). → Promise<{ err, stdout }>
let _run = null;
function useStarter(run) { _run = typeof run === 'function' ? run : null; }
function runProgram(bin, args, { timeout = 8000, maxBuffer = 1024 * 1024 } = {}) {
  if (_run) return _run(bin, args, { timeout, maxBuffer });
  // r1666 (test-agentd-spawn-hide): the device agent runs console-less — its child is HIDDEN (a program named by a variable is no
  // POSIX tool the census can read by name; on Windows an unhidden console program opens a window per child)
  return new Promise((resolve) => { execFile(bin, args, { timeout, maxBuffer, encoding: 'utf8', windowsHide: true }, (err, stdout) => resolve({ err, stdout: String(stdout || '') })); });
}

// Container-aware memory: cgroup v2 → v1 → host meminfo. /sys reads are
// kernel-backed and never hang (unlike FUSE paths — safe to read sync).
//
// ⚠ WHAT "USED" MEANS (2.312.0, a fleet user's false 100% alarm): a cgroup's
// `memory.current` COUNTS THE PAGE CACHE. A pod that merely reads big files
// (transcripts, a dataset pass) parks tens of GB of reclaimable file cache
// there and sits pinned at the limit forever — memory.events showed `max 770`
// reclaim events and `oom_kill 0`, i.e. the kernel calmly reclaiming, while
// the panel screamed 100% and every process together held 2.7 GB. Reporting
// raw `current` is therefore not "conservative", it is WRONG: the number never
// falls, so the one alert that matters (a real leak) can never stand out.
// B-6ae9 (主开发 r10199 / r10202, a hotfix): «USED» IS WHAT THE KERNEL CANNOT GIVE BACK. The working set (`current −
// inactive_file`, 2.312.0's fix) still counted the ACTIVE part of the file cache, which the kernel reclaims too: a file-heavy
// instance read 95 % with no kill ever counted and its group's pressure at nought. Per rung (docs/kb-file-structure.md quotes
// the kernel's own documentation for each field):
//   cgroup v2 (memory.stat, bytes): anon + shmem + the kernel's unreclaimable part (kernel − slab_reclaimable; a kernel with no
//     «kernel» field: kernel_stack + pagetables + sec_pagetables + percpu + vmalloc + slab_unreclaimable) + sock — «sock» is
//     charged BESIDE «kernel» (mm/memcontrol.c: MEMCG_SOCK, not MEMCG_KMEM), so it is added once. Never above memory.current.
//   cgroup v1 (the hierarchical total_ fields): usage − total_cache + total_shmem (v1 does not split the kernel memory it
//     charges: counted whole, the safe side).
//   a host with no group: MemTotal − MemAvailable, as before (the kernel's own estimate already gives back file cache and
//     reclaimable slab); darwin as before.
// THE RESIDUALS (docs/kb-file-structure.md names each): file pages a program pinned (mlock, ramfs) sit on the «unevictable» list,
// which memory.stat counts by list, not by type — not told from anon's own there, not counted (small: VibeSpace pins no file pages);
// the compressed swap pool (zswap) inside the total; an older kernel's kernel memory beyond the parts summed; and real pressure the
// figure does not count (mapped files beyond the limit, dirty pages on slow storage) — said only by the group's own pressure line.
// r10277 (主开发's law: a figure not read is never shown as a healthy one): the new figure only from a stat that READ — a stat that
// does not (unreadable, empty, no anonymous field) gives the group's TOTAL, as the release did; a stat with no shared-memory field
// (neither spelling: an older kernel) takes no cache off — the release's figure for that rung; neither carries the kind.
// `raw` (the group's own total) and `cache` ride along; `kind: 2` marks this figure on the GROUP rungs, the only ones it changed
// (the history and a newer hub read it: a group's figure without it is an older version's, which counted the active file cache).
// THE ROOT (a suite's planted tree, its parity legs only): every file below is read under it — '' is the kernel's own /sys and
// /proc. The device agent reads the same variable, so a suite's agent and its own module read the same planted files.
const sysRoot = () => String(process.env.VIBESPACE_SYSINFO_ROOT || '');
/** one system file's text under the root, or null (gone, unreadable) — kernel-backed files never hang */
function sysText(root, rel) {
  try { return fs.readFileSync(root + rel, 'utf8'); } catch { return null; }
}
/** key→number over a "<key> <num>[ unit]" file — covers BOTH cgroup
 *  memory.stat ("anon 1659514880") and /proc/meminfo ("MemAvailable: 12 kB",
 *  aligned with spaces and unit-suffixed; a naive first-space split yields NaN
 *  there). Units are NOT converted — callers know their file. */
function memStat(file) {
  const m = new Map();
  try {
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const mm = /^(\S+?):?\s+(\d+)/.exec(line);
      if (mm) m.set(mm[1], Number(mm[2]));
    }
  } catch { }
  return m;
}

/** B-6ae9: the figure per rung — PURE over a group's memory.stat (a Map) and its total → { used, cache, anon, shmem, kernel, sock, kind };
 *  r10277: a stat that did not read gives the TOTAL, a stat with no shmem field the release's figure — neither with `kind` */
function figureV2(st, raw) {
  const g = (k) => (st.has(k) ? Number(st.get(k)) || 0 : null);
  const file = g('file') || 0;
  if (g('anon') == null) return { used: raw, cache: file, anon: 0 };   // r10277 (1): the stat not read — the total, as the release gave
  if (g('shmem') == null) return { used: Math.max(0, raw - (g('inactive_file') || 0)), cache: file, anon: g('anon') };   // r10277 (2): the release's
  const anon = g('anon'), shmem = g('shmem'), sock = g('sock') || 0, slabR = g('slab_reclaimable') || 0;
  const all = g('kernel');
  const kernel = all != null ? Math.max(0, all - slabR) : ['kernel_stack', 'pagetables', 'sec_pagetables', 'percpu', 'vmalloc', 'slab_unreclaimable'].reduce((t, k) => t + (g(k) || 0), 0);
  return { used: Math.max(0, Math.min(raw, anon + shmem + kernel + sock)), cache: file, anon, shmem, kernel, sock, kind: 2 };
}
function figureV1(st, raw) {
  const v = (a, b) => st.get(a) ?? st.get(b) ?? null;
  const cache = v('total_cache', 'cache') ?? 0, anon = v('total_rss', 'rss'), shmem = v('total_shmem', 'shmem');
  if (anon == null) return { used: raw, cache, anon: 0 };   // r10277 (1): the stat not read — the total, as the release gave
  if (shmem == null) return { used: Math.max(0, raw - (v('total_inactive_file', 'inactive_file') ?? 0)), cache, anon };   // r10277 (2): the release's
  return { used: Math.max(0, Math.min(raw, raw - cache + shmem)), cache, anon, shmem, kind: 2 };
}
function memInfo({ root = sysRoot() } = {}) {
  try { // cgroup v2
    const raw = parseInt(sysText(root, '/sys/fs/cgroup/memory.current'), 10);
    const maxRaw = String(sysText(root, '/sys/fs/cgroup/memory.max') || '').trim();
    const limit = maxRaw === 'max' ? 0 : parseInt(maxRaw, 10);
    if (Number.isFinite(raw)) {
      const f = figureV2(memStat(root + '/sys/fs/cgroup/memory.stat'), raw);
      return { ...f, limit: (Number.isFinite(limit) && limit) || os.totalmem(), raw, source: 'cgroup2' };   // its kind: the figure's (r10277)
    }
  } catch { }
  try { // cgroup v1
    const raw = parseInt(sysText(root, '/sys/fs/cgroup/memory/memory.usage_in_bytes'), 10);
    let limit = parseInt(sysText(root, '/sys/fs/cgroup/memory/memory.limit_in_bytes'), 10);
    if (!Number.isFinite(limit) || limit > os.totalmem() * 4) limit = 0; // "unlimited" sentinel
    if (Number.isFinite(raw)) {
      const f = figureV1(memStat(root + '/sys/fs/cgroup/memory/memory.stat'), raw);
      return { ...f, limit: limit || os.totalmem(), raw, source: 'cgroup1' };   // its kind: the figure's (r10277)
    }
  } catch { }
  // Bare host: os.freemem() also ignores reclaimable cache — prefer
  // MemAvailable, the kernel's own "can be handed out without swapping".
  const total = os.totalmem();
  const mi = memStat(root + '/proc/meminfo'); // kB values
  const avail = (mi.get('MemAvailable') || 0) * 1024;
  const raw = total - os.freemem();
  return { used: avail ? Math.max(0, total - avail) : raw, limit: total, raw, source: 'host' };   // no kind: this figure did not change (only the group rungs' did)
}
/** B-6ae9 (r10202 (6)): THE GROUP's OWN TWO FACTS, said beside the one trigger — the kernel's memory pressure now (memory.pressure,
 *  «some avg10»: the share of the last 10 s some task waited for memory, in %) and the processes killed for memory since the group
 *  began (memory.events oom_kill; v1: memory.oom_control's oom_kill). A fact not read is ABSENT — never said as nought. */
function groupFacts({ root = sysRoot() } = {}) {
  const out = {};
  const pr = sysText(root, '/sys/fs/cgroup/memory.pressure');
  const m = pr && /^some avg10=(\d+(?:\.\d+)?)/m.exec(pr);
  if (m) out.stallPct10 = Number(m[1]);
  for (const f of ['/sys/fs/cgroup/memory.events', '/sys/fs/cgroup/memory/memory.oom_control']) {
    const st = memStat(root + f);   // an unreadable file answers an empty map
    if (st.has('oom_kill')) { out.kills = Number(st.get('oom_kill')) || 0; break; }
  }
  return out;
}

// macOS has no /proc and no cgroups: the working-set analogue is vm_stat's
// active + wired + compressor pages (what the old remote SCRIPT computed —
// its interpretation moved here when the script became the fallback rung).
// Async because vm_stat is a child process; the sync memInfo() stays the
// cheap /sys path for the Linux watch loop.
function memInfoDarwin() {
  return new Promise((resolve) => {
    runProgram('sysctl', ['-n', 'hw.memsize', 'vm.pagesize'], { timeout: 4000 }).then(({ err: e1, stdout: out1 }) => {
      const [total, pageRaw] = String(out1 || '').split('\n').map((x) => parseInt(x, 10));
      const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 4096;
      if (e1 || !Number.isFinite(total) || !total) return resolve(null);
      runProgram('vm_stat', [], { timeout: 4000 }).then(({ err: e2, stdout: out2 }) => {
        if (e2) return resolve(null);
        let pages = 0;
        for (const ln of String(out2).split('\n')) {
          const m = /^Pages (active|wired down|occupied by compressor):\s+(\d+)/.exec(ln);
          if (m) pages += Number(m[2]);
        }
        resolve({ used: pages * page, limit: total, raw: pages * page, source: 'darwin' });
      });
    });
  });
}

async function memInfoAsync() {
  if (process.platform === 'darwin') {
    const d = await memInfoDarwin();
    if (d) return d;
  }
  return memInfo();
}

// THE BUFFER IS SIZED FOR A BUSY MACHINE, AND A FAILURE IS NEVER SILENT
// (2026-09-07, found by the release gate going red on this dev box). `ps aux`
// output is ~1.8 KB per process once command lines are long: measured here at
// **4,258,412 bytes for 2,404 processes**, i.e. PAST the old 4 MiB maxBuffer.
// Over that line execFile kills `ps`, both legs error, and the old code
// `resolve([])`d — so `read().procs` was EMPTY on exactly the machines whose
// process list matters, with no log, no error field and no way to tell "this
// box has no processes" from "we threw the answer away". That fed the System
// panel's top-process list AND the memory-pressure alert's "top: …" line,
// which is printed *because* the machine is under pressure. 64 MiB covers
// ~36k processes; past that the failure now SAYS SO (the degrade-gracefully
// lesson: a catch that logs the message verbatim is the only reason these are
// ever found). The full-table twin listProcs() below carries the same size.
const PS_MAX_BUFFER = 64 * 1024 * 1024;
function topProcs(n = 8) {
  return new Promise((resolve) => {
    runProgram('ps', ['aux', '--sort=-rss'], { timeout: 8000, maxBuffer: PS_MAX_BUFFER }).then(({ err, stdout: out }) => {
      const parse = (text) => text.split('\n').slice(1).filter(Boolean).map((ln) => {
        const f = ln.trim().split(/\s+/);
        // USER PID %CPU %MEM VSZ RSS TTY STAT START TIME CMD…
        return { pid: parseInt(f[1], 10), pcpu: parseFloat(f[2]) || 0, rss: (parseInt(f[5], 10) || 0) * 1024, cmd: f.slice(10).join(' ').slice(0, 400) };
      }).filter((p) => p.pid);
      if (!err) return resolve(parse(out).slice(0, n));
      // BSD ps (no --sort): sort ourselves
      runProgram('ps', ['aux'], { timeout: 8000, maxBuffer: PS_MAX_BUFFER }).then(({ err: e2, stdout: out2 }) => {
        if (e2) {
          console.warn(`[sysinfo] topProcs: both ps legs failed — process list will be EMPTY (${String(e2.message || e2).slice(0, 200)}; first leg: ${String(err.message || err).slice(0, 120)})`);
          return resolve([]);
        }
        resolve(parse(out2).sort((a, b) => b.rss - a.rss).slice(0, n));
      });
    });
  });
}

// ── Full process table (2.354.0, the btop-like process manager) ──
// ONE implementation for every machine: the server runs it for machine #0,
// the daemon bundles it and serves the `proc-list` op, and the ssh fallback
// rung runs the same `ps axo` line remotely with parsePsProcs() interpreting
// orchestrator-side — the columns and their meaning live HERE only.
const PS_COLUMNS = 'user=,pid=,ppid=,pcpu=,pmem=,rss=,stat=,etime=,args=';

/** Parse `ps axo ${PS_COLUMNS}` output: 8 whitespace fields + args rest.
 *  (unix usernames have no whitespace; stat/etime are single tokens) */
function parsePsProcs(text) {
  const rows = [];
  for (const ln of String(text || '').split('\n')) {
    const t = ln.trim();
    if (!t) continue;
    // drop OUR OWN probe (owner report: "永远有个ps在最顶端" at 200%): ps
    // lists itself, and its %CPU = lifetime-cpu / elapsed — a process alive
    // for ~10ms that burned ~20ms across threads reads as 200%, and its pid
    // is new every poll so the live-delta correction never applies. Matching
    // our exact column string hides only the probe (its `sh -c` wrapper on
    // the remote rung too), never a user's own `ps aux`.
    if (t.includes(PS_COLUMNS)) continue;
    const f = t.split(/\s+/);
    if (f.length < 9) continue;
    const pid = parseInt(f[1], 10);
    if (!Number.isFinite(pid) || pid <= 0) continue;
    rows.push({
      user: f[0], pid, ppid: parseInt(f[2], 10) || 0,
      pcpu: parseFloat(f[3]) || 0, pmem: parseFloat(f[4]) || 0,
      rss: (parseInt(f[5], 10) || 0) * 1024, state: f[6], etime: f[7],
      cmd: f.slice(8).join(' ').slice(0, 400),
    });
  }
  return rows;
}

/** Transport cap: top-by-RSS ∪ top-by-CPU, so a CPU-sorted client still has
 *  the hot processes even when the table is truncated. CPU rank uses the
 *  LIVE sample when present (review-confirmed: ps %CPU is a lifetime average
 *  that shows 0.0 for a long-lived process that JUST started spinning — for
 *  a 10-day-old process it takes ~14min of burn to even reach 0.1, so ranking
 *  by it alone dropped exactly the runaway the panel exists to catch). */
function capProcs(all, max = 350) {
  max = Math.max(20, Math.min(2000, Math.floor(Number(max) || 350))); // clamp — a negative/fractional max breaks the slice math
  if (all.length <= max) return all;
  const cpu = (p) => Math.max(p.pcpu || 0, p.pcpuNow || 0);
  const byRss = [...all].sort((a, b) => b.rss - a.rss).slice(0, Math.floor(max * 0.75));
  const chosen = new Set(byRss.map((p) => p.pid));
  const byCpu = [...all].sort((a, b) => cpu(b) - cpu(a)).filter((p) => !chosen.has(p.pid)).slice(0, max - byRss.length);
  return byRss.concat(byCpu);
}

// Instantaneous CPU% (what btop shows; ps %CPU is a LIFETIME average that
// flatlines long-running processes): delta of /proc/<pid>/stat utime+stime
// between successive calls. Keyed pid:starttime so a recycled pid never
// inherits the old sample (the counter-capture class). /proc reads are
// kernel-backed and never hang (same justification as memInfo's /sys reads).
// First call has no baseline → callers fall back to ps %CPU; the 5s panel
// poll makes every later call a good sample. macOS/BSD: no /proc — ps only.
const _procCpu = new Map(); // 'pid:starttime' → { ticks, at }
/** PURE: one /proc/<pid>/stat line → { ticks: utime + stime, start: starttime } (null: not a stat line). The comm may hold
 *  spaces and parens: the fields are read after the LAST ')': [0]=state(3) … utime(14)→[11], stime(15)→[12], starttime(22)→[19] */
function statTicks(st) {
  const close = String(st).lastIndexOf(')');
  if (close < 0) return null;
  const rest = String(st).slice(close + 2).split(' ');
  return { ticks: (parseInt(rest[11], 10) || 0) + (parseInt(rest[12], 10) || 0), start: rest[19] };
}
// B-360d (lane bl-keys-misc, r1072 — measured on the test machine: the sample read /proc/<pid>/stat for EVERY row of the table,
// synchronously, 32–35 ms at the owner's 2 400 processes, every 5 s while the System panel is open): THE READS GO OFF THE LOOP —
// fs.promises in slices of SAMPLE_SLICE, each slice's answers parsed in one short turn. r1316 (the round's three smalls):
//   · ONE SAMPLE IN FLIGHT: two pages, or a page and a paired machine's poll, would interleave their slices over the one baseline
//     map (a row then reads 0 % or falls back): a second ask JOINS the flight that is out (its rows take the flight's shares by pid)
//   · A BOUND: the reads ride the file threadpool; a pool held behind a storage that stops replying never answers — past
//     SAMPLE_BOUND_MS the table goes out «not sampled» (as a failed read does), and the next ask joins that same flight (never one
//     more pending table each poll)
//   · THE INSTANT IS A SLICE'S: taken when that slice's reads have answered, so a busy pool in one sample and not the other skews
//     nothing
const SAMPLE_SLICE = 128;
const SAMPLE_BOUND_MS = 4000;
let _sampleFlight = null;
async function sampleRun(pids) {
  const seen = new Set(), live = new Map();   // live: pid → { start, cpu? } — the start stands in the text the share is read from (B-55ac)
  for (let i = 0; i < pids.length; i += SAMPLE_SLICE) {
    const slice = pids.slice(i, i + SAMPLE_SLICE);
    const texts = await Promise.all(slice.map((pid) => fs.promises.readFile('/proc/' + pid + '/stat', 'utf8').catch(() => null)));   // null: exited between ps and the sample
    const now = Date.now();   // THE SLICE'S instant (r1316)
    for (let k = 0; k < slice.length; k++) {
      const t = texts[k] === null ? null : statTicks(texts[k]);
      if (!t) continue;
      const pid = slice[k], key = pid + ':' + t.start;
      seen.add(key);
      const prev = _procCpu.get(key), v = { start: t.start };
      live.set(pid, v);
      _procCpu.set(key, { ticks: t.ticks, at: now });
      // % of ONE core (btop convention — multithreaded may exceed 100)
      if (prev && now > prev.at) v.cpu = Math.max(0, Math.round(((t.ticks - prev.ticks) / 100) / ((now - prev.at) / 1000) * 1000) / 10);
    }
  }
  if (_procCpu.size > 2000) for (const k of _procCpu.keys()) if (!seen.has(k)) _procCpu.delete(k);
  return live;
}
/** → Promise<boolean> (a live share was set on any row; each row read also gets its `start`). A second ask JOINS the flight that is out; past `boundMs` it answers
 *  false (the table «not sampled») and the flight is left to end on its own. */
async function sampleProcCpu(rows, { boundMs = SAMPLE_BOUND_MS } = {}) {
  if (process.platform !== 'linux') return false;
  const flight = _sampleFlight || (_sampleFlight = sampleRun(rows.map((r) => r.pid)).finally(() => { _sampleFlight = null; }));
  let timer = null;
  const live = await Promise.race([flight, new Promise((resolve) => { timer = setTimeout(() => resolve(null), boundMs); if (timer.unref) timer.unref(); })]).finally(() => clearTimeout(timer));
  if (!live) return false;
  let any = false;
  for (const r of rows) { const v = live.get(r.pid); if (!v) continue; r.start = 'l' + v.start; if (v.cpu !== undefined) { r.pcpuNow = v.cpu; any = true; } }
  return any;
}

// B-55ac (主开发 r16039 / r16058): A ROW NAMES ITS PROCESS BY NUMBER AND START, so a signal the person sends from it can reach no other
// one. THE STARTS ARE READ BEFORE THE LISTING, never after it: a number handed out again in between then pairs the later process's
// words with the EARLIER one's start — a pair no living process has, and its press is refused. Read after the listing it is the other
// way round: the earlier one's words with the later one's start, a true pair, and the press ends a process the person never saw.
// Nothing is compared and no clock is read, so no moment is too short for it. The listing shows a process this read did not see (born
// between the two): its row has no start, and nothing is offered on it until the next reading.
// On Linux the read is the sample's own (one file a process, as before); elsewhere ONE more `ps`, its text in one locale and zone.
const STARTS_PS = 'pid=,lstart=';
const STARTS_ENV = ['LC_ALL=C', 'LANG=C', 'TZ=UTC0'];
/** → { rows: Map(pid → { start?, pcpuNow? }), sampled } — never throws: what could not be read is a row without */
async function seenBefore() {
  const none = { rows: new Map(), sampled: false };
  try {
    if (process.platform === 'win32') return none;
    if (process.platform !== 'linux') {
      const { err, stdout } = await runProgram('env', [...STARTS_ENV, 'ps', 'axo', STARTS_PS], { timeout: 8000, maxBuffer: PS_MAX_BUFFER });
      return err ? none : { rows: parseStarts(stdout), sampled: false };
    }
    const rows = (await fs.promises.readdir('/proc')).filter((d) => /^\d+$/.test(d)).map((d) => ({ pid: Number(d) }));
    const sampled = await sampleProcCpu(rows);   // B-360d: its reads off the loop (every process, before the cap)
    return { rows: new Map(rows.map((r) => [r.pid, r])), sampled };
  } catch { return none; }   // a sample that fails never holds the answer
}
/** `<pid> <start>` lines — the kernel's ticks, or ps's start text → Map(pid → { start }) in the one form (another text: no start) */
function parseStarts(text) {
  const m = new Map();
  for (const ln of String(text || '').split('\n')) {
    const r = /^\s*(\d+)\s+(\S.*?)\s*$/.exec(ln);
    const start = r && PI.shownStart(/^\d+$/.test(r[2]) ? 'l' + r[2] : 'u' + r[2].replace(/\s+/g, ' '));
    if (start) m.set(Number(r[1]), { start });
  }
  return m;
}
/** each row takes what was read of its number; → whether any start was read at all (the page tells «not read» from «an older agent») */
function joinSeen(rows, seen) {
  for (const p of rows) { const v = seen.get(p.pid); if (!v) continue; if (v.start) p.start = v.start; if (v.pcpuNow !== undefined) p.pcpuNow = v.pcpuNow; }
  return rows.some((p) => p.start);
}
// THE ssh ROAD's TWO READS IN ONE CALL (a machine with no agent), in the same order: every start, then the table. One `cat` and one
// `sed` for the whole of /proc, never a program a process; where there is no such folder, ps's own text. A `ps` that knows no such
// column prints nothing there: the table stands, without starts. ONE LINE, for the hub sends it through src/remote-command.js: a login
// shell that is no POSIX one (fish, csh) hands it to `sh` as it is (主开发 r16314; the release's plain `ps` needed no such care).
const TABLE_MARK = 'VS-PROC-TABLE';
const TABLE_SCRIPT = `if [ -r /proc/self/stat ]; then cat /proc/[0-9]*/stat 2>/dev/null | LC_ALL=C sed -n 's/^\\([0-9][0-9]*\\) (.*) \\([^ ]* \\)\\{19\\}\\([0-9][0-9]*\\) .*/\\1 \\3/p'; else ${STARTS_ENV.join(' ')} ps axo ${STARTS_PS} 2>/dev/null; fi; echo ${TABLE_MARK}; ps axo ${PS_COLUMNS}`;
/** what that script answered → { rows, starts } */
function parseTable(text) {
  const t = String(text || ''), at = t.indexOf(TABLE_MARK + '\n');
  const rows = parsePsProcs(at < 0 ? t : t.slice(at + TABLE_MARK.length + 1));
  return { rows, starts: joinSeen(rows, at < 0 ? new Map() : parseStarts(t.slice(0, at))) };
}

/** The full table for the System panel's process manager.
 *  Returns { procs, total, sampled, starts } — `sampled` says pcpuNow is live; `starts` that the rows carry their processes' starts
 *  (B-55ac; an older agent's answer has no such field). */
async function listProcs({ max = 350 } = {}) {
  // every process is sampled BEFORE the cap (review-confirmed ordering bug: capping first meant both cap membership and sampling were
  // chosen by the flatlined lifetime %CPU, so a newly-hot low-RSS process on a >max-proc machine never got sampled and never shipped)
  const seen = await seenBefore();
  // Same sizing story as topProcs above — measured 4,244,406 bytes for 2,404
  // processes here, which is half of the old 8 MiB: the cap is applied AFTER
  // parsing the whole table, so the WHOLE table has to fit.
  const { err, stdout: out } = await runProgram('ps', ['axo', PS_COLUMNS], { timeout: 8000, maxBuffer: PS_MAX_BUFFER });
  if (err) {
    console.warn(`[sysinfo] listProcs: ps failed — process table will be EMPTY (${String(err.message || err).slice(0, 200)})`);
    return { procs: [], total: 0, sampled: false, starts: false, error: String(err.message || err).slice(0, 200) };
  }
  const all = parsePsProcs(out);
  const starts = joinSeen(all, seen.rows);
  return { procs: capProcs(all, max), total: all.length, sampled: seen.sampled, starts };
}

function diskInfo(dir) {
  return new Promise((resolve) => {
    runProgram('df', ['-kP', dir], { timeout: 8000 }).then(({ err, stdout: out }) => {
      if (err) return resolve(null);
      const f = (out.split('\n')[1] || '').trim().split(/\s+/);
      const total = (parseInt(f[1], 10) || 0) * 1024, used = (parseInt(f[2], 10) || 0) * 1024;
      resolve(total ? { total, used, pct: Math.round(used / total * 100), path: dir } : null);
    });
  });
}

async function read(dataDir) {
  const mem = await memInfoAsync();
  const [disk, procs] = await Promise.all([diskInfo(dataDir || process.cwd()), topProcs()]);
  return {
    mem: { ...mem, pct: mem.limit ? Math.round(mem.used / mem.limit * 100) : 0 },
    load: os.loadavg().map((v) => Math.round(v * 100) / 100),
    cpus: os.cpus().length,
    disk,
    procs,
    ts: Date.now(),
  };
}

// ── Resource HISTORY (2.223.0, user request: the admin panel's CPU/memory
// charts, self-contained in the instance): every watch tick samples container
// CPU (cgroup usage delta → cores) + memory into two rings — 24h at the 45s
// cadence and 7d at 15min — persisted to data/sysinfo-history.json (atomic,
// debounced) so charts survive restarts. No Prometheus dependency: works on
// bare Docker/self-hosted the same as in the fleet.
let _cpuPrev = null; // { usec, at }
function cpuUsageUsec() {
  try { // cgroup v2
    const m = /usage_usec (\d+)/.exec(fs.readFileSync('/sys/fs/cgroup/cpu.stat', 'utf8'));
    if (m) return Number(m[1]);
  } catch { }
  try { // cgroup v1 (ns)
    return Number(fs.readFileSync('/sys/fs/cgroup/cpuacct/cpuacct.usage', 'utf8')) / 1000;
  } catch { }
  try { // host fallback: aggregate cpu times (ms → usec)
    const cpus = os.cpus();
    let busy = 0;
    for (const c of cpus) busy += c.times.user + c.times.nice + c.times.sys + c.times.irq;
    return busy * 1000;
  } catch { return null; }
}
function sampleCpuCores() {
  const usec = cpuUsageUsec();
  const at = Date.now();
  if (usec == null) return null;
  const prev = _cpuPrev; _cpuPrev = { usec, at };
  if (!prev || usec < prev.usec || at <= prev.at) return null;
  return Math.round(((usec - prev.usec) / ((at - prev.at) * 1000)) * 100) / 100;
}
const _hist = { fine: [], coarse: [], loadedFrom: null }; // fine: 45s×24h, coarse: 15min×7d
const FINE_MAX = Math.ceil(24 * 3600 / 45), COARSE_MAX = Math.ceil(7 * 24 * 4);
let _histDirty = false, _histFile = null, _lastCoarseAt = 0;
// B-f276 THE STORE-READ LAW (lane nl-paired, slice «resource-history», 主开发 r4991): the release read ANY failed read or torn bytes
// as EMPTY rings — the System panel's 24 h and 7 d charts restarted empty and the next 5-minute persist wrote that over the file (the
// history gone for good, said nowhere). Now the one read at the start answers through the store-read law to a HOLD that THE HUB'S
// START HANDS IN (startWatch's `hold`, server.js — as the writer is: this module is in the device agent's bundle and requires
// nothing of the hub's; the law's answer is the PURE src/store-read.js, already in that bundle; the device never calls startWatch nor loadHistory: its `sysinfo` op asks read() alone).
//   HELD (a read that failed): the samples are still taken in memory (the charts show them) and persistHistory writes NOTHING over
//     the file (the hold's own check, said once a hold); the hold reads it again off the loop (store-read's ladder).
//   LIFTED: the file's rings come back MERGED UNDER the samples taken meanwhile (mergeRing: by time, each ring's cap kept, a sample
//     present in both — its `t` — kept ONCE, the one in memory), and the next persist writes both.
//   TORN (bytes that are no history): kept aside ONCE, byte for byte, as `sysinfo-history.json.corrupt-<ms>` (the hold's exclusive
//     create: a second torn read of the SAME bytes makes no second copy; other bytes take a name of their own, never one over the
//     first; the hub removes none — at a start or on a timer), then empty: the samples since this start are written as usual.
//   NO HOLD HANDED IN (a suite, a caller of tomorrow): a failed read or torn bytes still never let a persist write over the file in
//     that run — ONE owed flag, said once; never a silent fall back to the release's read.
const HIST_SHAPE = (d) => !!d && typeof d === 'object' && !Array.isArray(d) && (d.fine === undefined || Array.isArray(d.fine)) && (d.coarse === undefined || Array.isArray(d.coarse));
const pointsOf = (r) => (Array.isArray(r) ? r.filter((x) => x && Number.isFinite(x.t)) : []);   // a point with no time is no point (at a start as at a lift)
const takeRings = (d) => { if (Array.isArray(d.fine)) _hist.fine = pointsOf(d.fine).slice(-FINE_MAX); if (Array.isArray(d.coarse)) _hist.coarse = pointsOf(d.coarse).slice(-COARSE_MAX); };
/** the file's ring UNDER the samples taken meanwhile: by time, a sample present in both (its `t`) kept once (the one in memory), the cap kept */
function mergeRing(fromFile, mine, cap) {
  const at = new Set(mine.map((x) => x && x.t));
  const older = pointsOf(fromFile).filter((x) => !at.has(x.t));
  return [...older, ...mine].sort((a, b) => a.t - b.t).slice(-cap);
}
function liftRings(d) {
  if (d && HIST_SHAPE(d)) { _hist.fine = mergeRing(d.fine, _hist.fine, FINE_MAX); _hist.coarse = mergeRing(d.coarse, _hist.coarse, COARSE_MAX); }
  _histDirty = true;   // the first write after the lift holds both (torn: the samples since this start)
}
let _histHold = null, _histUnread = null;
function loadHistory(dataDir, { hold = null, log = (l) => console.warn(`[sysinfo] ${l}`) } = {}) {
  _histFile = path.join(dataDir, 'sysinfo-history.json');
  if (_histHold) { try { _histHold.stop(); } catch { } _histHold = null; }
  _histUnread = null;
  let read; try { read = { text: fs.readFileSync(_histFile, 'utf8') }; } catch (error) { read = { error }; }
  const a = SR.storeAnswer(read, { valid: HIST_SHAPE });
  if (hold && typeof hold.create === 'function') {
    _histHold = hold.create({ file: _histFile, valid: HIST_SHAPE, code: 'sysinfo_history_unread', aside: (m) => _histFile + '.corrupt-' + m,
      words: (h) => `the CPU and memory history could not be read (${(h && h.code) || 'unreadable'}) — VibeSpace reads it again by itself; nothing is written over it, and the charts show what was measured since this start`,
      log, onLift: (v) => liftRings(v) });
    if (_histHold.start(a) === 'data') takeRings(a.value);
    return;
  }
  if (a.state === 'missing') return;   // a first run
  if (a.state === 'data') { takeRings(a.value); return; }
  _histUnread = String(a.code || 'unreadable').slice(0, 40);
  log(`the CPU and memory history could not be read (${_histUnread}) — nothing is written over it in this run (no hold was handed in to read it again)`);
}
/** the route's answer (the panel's chart says it in its own place): { code, since } while the history is HELD, else null */
function historyHeld() { const h = _histHold && _histHold.held(); return h ? { code: 'sysinfo_history_unread', since: h.since || null } : null; }
/** the hold's read again now (the family's door — a suite's, a person's «read again») → true when it lifted */
const historyReadAgain = () => (_histHold ? _histHold.again() : Promise.resolve(false));
// B-0248 step 2 unit 5 (lane bl-loop-b, 主开发 r4147): the history's temp, write and rename are THE STORE WRITER's, on its thread. The release
// wrote them ON THE LOOP every 5 minutes (about 100 KB, both rings), and on slow storage a rename holds the loop its whole delay (the page
// bl-loop-b/b0248-page.md, row 9). The bytes are made AT the write (the rings as they are then). At the hub's stop server.js asks it once
// more and the writer's exitFlush writes what is owed. THE WRITER IS HANDED IN (startWatch's `writer`, server.js; a suite's own as the
// argument), never required here: this module is in the device agent's bundle (src/agentd), and the store writer is the hub's alone.
// No writer handed: nothing is written (only the hub keeps a history on disk)
let _histWriter = null;
function persistHistory(writer = _histWriter) {
  if (!_histFile || !_histDirty || !writer) return;
  // r4991: a history that could not be read is never written over — HELD (the hold's own check, said once a hold), or, with no hold
  // handed in, the run's owed flag; the rings stay owed in memory
  if (_histUnread || (_histHold && !_histHold.writable('a write of the CPU and memory history'))) return;
  // the rings are no longer owed only once the writer TOOK them (unit 5's follow, r4231): a hand-over that throws leaves them owed
  try { writer.dirty(_histFile, { name: 'sysinfo-history.write', produce: () => JSON.stringify({ fine: _hist.fine, coarse: _hist.coarse }) }); _histDirty = false; } catch { }
}
let _lastLoopLag = 0; // most recent 500ms-drift sample, folded into history
function recordSample(mem, cores) {
  const pt = { t: Date.now(), m: mem.used, l: mem.limit, c: cores, e: _lastLoopLag, ...(mem.kind ? { k: mem.kind } : {}) };   // B-6ae9: `k` = the figure's kind (2: what the kernel cannot give back); an older sample has none
  _hist.fine.push(pt);
  if (_hist.fine.length > FINE_MAX) _hist.fine.splice(0, _hist.fine.length - FINE_MAX);
  if (pt.t - _lastCoarseAt >= 15 * 60 * 1000) { // 15-min ring: max-mem + avg-cpu over the window
    const winFrom = pt.t - 15 * 60 * 1000;
    const win = _hist.fine.filter((x) => x.t >= winFrom);
    const cs = win.map((x) => x.c).filter((v) => v != null);
    _hist.coarse.push({
      t: pt.t, l: pt.l,
      m: Math.max(...win.map((x) => x.m), 0),
      c: cs.length ? Math.round(cs.reduce((a, b) => a + b, 0) / cs.length * 100) / 100 : null,
      e: Math.max(...win.map((x) => x.e || 0), 0), // worst loop lag in the window (B-bb68)
      ...(win.length && win.every((x) => x.k === 2) ? { k: 2 } : {}),   // B-6ae9: a window that holds an older sample is older too
    });
    if (_hist.coarse.length > COARSE_MAX) _hist.coarse.splice(0, _hist.coarse.length - COARSE_MAX);
    _lastCoarseAt = pt.t;
  }
  _histDirty = true;
}
function history(rangeMs) {
  const from = Date.now() - rangeMs;
  // fine ring covers ≤24h; longer ranges serve the coarse ring
  const src = rangeMs <= 24 * 3600 * 1000 ? _hist.fine : _hist.coarse;
  return src.filter((p) => p.t >= from);
}

// Memory-pressure watch: amber ≥80%, red ≥92% of the container limit.
// Re-alerts on ESCALATION immediately, otherwise once per 30min per level;
// fully clears below 75% so a later climb alerts again.
// ── A PROCESS'S COMMAND-LINE HEAD (lane ledger-dedup-law F5, B-7f9e) ──
// The memory-pressure item said only "node" for the process that filled a fleet container: the admin's probe, exec'd into
// the pod from outside (`runuser` with ppid 0 → `bash -lc … | base64 -d | node`) — the one fact the owner needed. THE
// reader every surface names a process with: /proc/<pid>/cmdline (NUL-separated argv, ≤ CMDLINE_READ bytes read), secret
// shapes redacted (src/secret-shapes.js — the one rule), cut at CMDLINE_HEAD chars. null = gone / unreadable / no /proc.
const CMDLINE_HEAD = 120;
const CMDLINE_READ = 4096;
/** PURE: a cmdline file's bytes → its head (argv joined by spaces, control characters folded, secrets redacted, ≤ max). */
function cmdlineHeadOf(buf, max = CMDLINE_HEAD) {
  const raw = Buffer.from(buf || '').toString('utf8').replace(/\0+$/, '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  if (!raw) return null;
  const s = require('./secret-shapes.js').redactSecrets(raw).text;
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
/** A process's command-line head (async; never throws) — see CMDLINE_HEAD. */
async function cmdlineHead(pid, { max = CMDLINE_HEAD, procDir = '/proc' } = {}) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  let fh;
  try { fh = await fs.promises.open(path.join(procDir, String(pid), 'cmdline'), 'r'); } catch { return null; }
  try { const buf = Buffer.alloc(CMDLINE_READ); const { bytesRead } = await fh.read(buf, 0, buf.length, 0); return cmdlineHeadOf(buf.subarray(0, bytesRead), max); }
  catch { return null; } finally { try { await fh.close(); } catch { } }
}

// lane hub-loop-stalls commit 3: THE LAG WATCH'S CURRENT LEVEL for the CPU capture's trigger (src/cpu-capture.js
// triggerVerdict) — {level, medianMs, at} of the last 3-min window, null before the window is full or without the watch
let _lagNow = null;
const loopLagNow = () => _lagNow;
function startWatch({ broadcast, dataDir, intervalMs = 45000, onSample = null, writer = null, hold = null } = {}) {
  _histWriter = writer;   // B-0248 unit 5: the hub's store writer (persistHistory, above)
  let lastLevel = 0, lastAlertAt = 0;
  // ── Event-loop lag watch (2.235.0, userL "卡了2h但CPU不高" incident): the
  // ONE metric that caught that degradation was loop lag, and it lived only in
  // telemetry (visible after the fact). Sample drift every 500ms, keep a
  // 3-min window, alert on SUSTAINED degradation: median >300ms amber /
  // >800ms red (median, not max — a single big GC pause must not page anyone).
  // Same cooldown discipline as the memory watch.
  const lagWin = [];
  let lastLag = Date.now(), lagLevel = 0, lagAlertAt = 0;
  const lagT = setInterval(() => {
    const now = Date.now();
    const lag = Math.max(0, now - lastLag - 500);
    lastLag = now;
    lagWin.push({ t: now, lag });
    while (lagWin.length && lagWin[0].t < now - 3 * 60 * 1000) lagWin.shift();
    _lastLoopLag = lag; // picked up by recordSample into history
    if (lagWin.length < 60) return; // need a real window before judging
    const sorted = lagWin.map((x) => x.lag).sort((a, b) => a - b);
    const med = sorted[Math.floor(sorted.length / 2)];
    const level = med >= 800 ? 2 : med >= 300 ? 1 : 0;
    _lagNow = { level, medianMs: med, at: now };
    if (level === 0) { if (med < 150) lagLevel = 0; return; }
    const cooldown = level > lagLevel ? 0 : 30 * 60 * 1000;
    if (now - lagAlertAt < cooldown) return;
    lagAlertAt = now; lagLevel = level;
    console.warn(`[sysinfo] event-loop degradation: median lag ${med}ms over 3min (level ${level}) — the server thread is saturated (big parses / sync work), machine CPU% will NOT show this`);
    global.__vsEvent?.('evloop-degraded', { detail: `median ${med}ms level${level}` });
    broadcast?.({ type: 'sysinfo-alert', kind: 'evloop', level, lagMs: med });
  }, 500);
  lagT.unref?.();
  if (dataDir) loadHistory(dataDir, { hold });   // r4991: the hub hands the hold in, as the writer
  sampleCpuCores(); // prime the delta baseline
  const persistT = setInterval(persistHistory, 5 * 60 * 1000);
  persistT.unref?.();
  const t = setInterval(async () => {
    try {
      const mem = memInfo();
      recordSample(mem, sampleCpuCores());
      // lane browser-resource-care: the memory-pressure EPISODE (src/memory-pressure.js via src/server/memory-pressure-watch.js)
      // sees EVERY sample — its own hysteresis (on ≥ 90 %, off < 80 %), ONE For-you item per episode; the log line below stays
      if (typeof onSample === 'function') { try { onSample(mem); } catch { /* never into the watch */ } }
      const pct = mem.limit ? (mem.used / mem.limit) * 100 : 0;
      global.__vsMetric?.('srv-container-mem-pct', Math.round(pct));   // B-6ae9: since this version the percent of what the kernel cannot give back (before it: the working set, the active file cache inside it)
      const level = pct >= 92 ? 2 : pct >= 80 ? 1 : 0;
      if (level === 0) { if (pct < 75) lastLevel = 0; return; }
      const cooldown = level > lastLevel ? 0 : 30 * 60 * 1000;
      if (Date.now() - lastAlertAt < cooldown) return;
      lastAlertAt = Date.now(); lastLevel = level;
      const procs = await topProcs(5);
      console.warn(`[sysinfo] memory pressure: ${Math.round(pct)}% of ${Math.round(mem.limit / 1073741824)}Gi (level ${level}) — top: ${procs.slice(0, 3).map((p) => `${Math.round(p.rss / 1048576)}M ${p.cmd.slice(0, 60)}`).join(' | ')}`);
      global.__vsEvent?.('memory-pressure', { detail: `${Math.round(pct)}% level${level}` });
      broadcast?.({ type: 'sysinfo-alert', level, pct: Math.round(pct), used: mem.used, limit: mem.limit, procs });
    } catch { }
  }, intervalMs);
  t.unref?.();
  return () => { clearInterval(t); clearInterval(lagT); clearInterval(persistT); persistHistory(); if (_histHold) { try { _histHold.stop(); } catch { } } };
}

module.exports = { read, startWatch, loopLagNow, memInfo, memInfoAsync, groupFacts, figureV2, figureV1, history, historyHeld, historyReadAgain, persistHistory, loadHistory, recordSample, listProcs, parsePsProcs, parseTable, parseStarts, TABLE_SCRIPT, capProcs, PS_COLUMNS, cmdlineHead, cmdlineHeadOf, CMDLINE_HEAD, useStarter, runProgram, sampleProcCpu, statTicks, SAMPLE_SLICE, SAMPLE_BOUND_MS };
