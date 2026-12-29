'use strict';
/**
 * WHAT agent-browser IS ON THIS MACHINE — SHARED (node builtins + the PURE
 * model, nothing else; the daemon may bundle it). docs/design-agent-browser-v2
 * §3.6's "这台机器上存在/正在跑哪些浏览器、版本下限探测" row.
 *
 * P0 needs exactly one fact — the installed VERSION, for D1's floor check — and
 * this module answers it for a machine handle rather than for "here": `hostId`
 * is a parameter of whoever chooses the transport, and the only thing this file
 * knows is how to ask a binary its version and how to cache the answer. P1's
 * keeper adds "which browsers are running" beside it, which is why this is its
 * own module now rather than three lines inside the ORCH resolver.
 *
 * A PROBE THAT COSTS A FORK MAY NOT RUN PER ACTION. `child_process.spawn`
 * blocks the calling thread in proportion to the PARENT's RSS (measured on this
 * box: 1.8 ms at 45 MB, 72.5 ms at 1.5 GB, and both production servers sit at
 * 1.5–2 GB), and the sessions-discovery incident is what a per-item fork on a
 * hot path costs. So the version is probed at most once per TTL and the answer
 * — including the negative one — is remembered. `null` means "we asked and
 * there is no binary"; it is a FACT, not an error, and it is cached like one.
 */
const { execFile } = require('child_process');
const path = require('path');
const B = require('./browser-profiles.js');
const VERBS = require('./browser-verbs.js');
const A = require('./browser-attach.js'); // lane one-browser-b1: a call on the attach road (PURE)

/**
 * THE REAL BINARY, NEVER THE SHIM (design-browser-takeover §3.4 / §4). Agent
 * sessions get a `agent-browser` SHIM first on their PATH; a server started
 * from inside such a session (a scratch server, a remote daemon) inherits that
 * PATH, and a bare `execFile('agent-browser')` would ask the shim its version
 * (exit 2 ⇒ "unknown") or launch nothing. So the bare name is resolved through
 * the ONE resolver the CLI uses — skipping this checkout's data/bin,
 * ~/.vibespace/bin and any file carrying the shim's marker — and an explicit
 * path is used as given. A caller that INJECTS its own executor
 * (`execFileImpl`, the fast gate's fakes) owns name lookup: the name passes
 * through untouched, exactly as before. Remembered for the version TTL (a
 * few stat calls per 10 minutes, never per action); `null` = absent.
 */
const SHIM_DIRS = () => [path.join(__dirname, '..', 'data', 'bin'), path.join(require('os').homedir(), '.vibespace', 'bin')];
function isShimFile(p) {
  try { const fd = fs.openSync(p, 'r'); try { const b = Buffer.alloc(512); const n = fs.readSync(fd, b, 0, 512, 0); return b.slice(0, n).toString('utf8').includes(VERBS.SHIM_MARKER); } finally { fs.closeSync(fd); } } catch { return false; }
}
function isExecFile(p) { try { const st = fs.statSync(p); return st.isFile() && (st.mode & 0o111) !== 0; } catch { return false; } }
function binaryResolver(cmd, env, { ttlMs = VERSION_TTL_MS, now = () => Date.now(), pinned = null } = {}) {
  if (cmd !== VERBS.REAL_BINARY) return () => cmd; // an explicit path / a fake — as given
  let memo = null;
  return () => {
    const PATH = String((env && env.PATH) || '');
    // lane browser-admin 2b: the PINNED rung (resolveRealBinary's first) — the keeper's in-memory answer for the
    // `browser.cli` setting (never an fs read per call); a change of the pin is a new memo at once
    let pin = null; try { pin = typeof pinned === 'function' ? pinned() || null : null; } catch { pin = null; }
    const t = now();
    if (memo && memo.PATH === PATH && memo.pin === pin && t - memo.at < ttlMs) return memo.bin;
    const r = VERBS.resolveRealBinary({ PATH, shimDirs: SHIM_DIRS(), exists: isExecFile, isShim: isShimFile, pinned: pin });
    memo = { PATH, pin, at: t, bin: r.ok ? r.path : null };
    return memo.bin;
  };
}

/** lane browser-admin 2b: the keeper's PIN FILE (`<data>/browser-tools/cli-pin.json`) read by the modules that are not the
 *  keeper (browser-env's floor probe) — file based, like the bindings; re-read at most every 5 s. → a path or null. */
function cliPinReader(dataDir, { now = () => Date.now(), everyMs = 5000 } = {}) {
  const toolsDir = path.join(String(dataDir || ''), 'browser-tools');
  let memo = null;
  return () => {
    const t = now();
    if (memo && t - memo.at < everyMs) return memo.pin;
    let pin = null;
    try { pin = VERBS.cliPinVerdict(JSON.parse(require('fs').readFileSync(path.join(toolsDir, 'cli-pin.json'), 'utf8')), { toolsDir }); } catch { pin = null; }
    memo = { at: t, pin };
    return pin;
  };
}
/** 10 minutes. Long enough that no burst of session creates pays for a second
 *  fork; short enough that `npm i -g agent-browser@latest` is picked up within
 *  a coffee break rather than at the next server restart. */
const VERSION_TTL_MS = 10 * 60 * 1000;

/**
 * THE PROBE ASKS THE BINARY, NOT THE OPERATOR'S SHELL (r2). `execFile` inherits
 * `process.env`, and an ambient `AGENT_BROWSER_CONFIG` pointing anywhere the
 * file is missing makes the CLI print `⚠ config file not found` and EXIT 1 —
 * measured, so `--version` "fails" on a machine whose version reads perfectly
 * (0.32.0 in 0.103 s the moment the variable is unset) and the honest degrade
 * notice says "Could not read the installed agent-browser version". Every
 * `AGENT_BROWSER_*` is stripped, not just that one: this is a question about
 * WHICH BINARY IS INSTALLED, and no variable in that family can make the answer
 * more true. `src/ws-handler.js`'s `agentEnv()` already drops exactly these
 * names on the SPAWN path and names this operator shape in its own comment —
 * the probe is one layer away and owed the same rule.
 */
function sanitizeProbeEnv(src) {
  const env = { ...src };
  for (const k of Object.keys(env)) if (k.startsWith('AGENT_BROWSER_')) delete env[k];
  return env;
}

/**
 * verify r2 ⑥ (lane browser-windows) — THE `--version` PROBE TABLE, one for both probes (the facts' and the keeper's pin):
 *   the binary is missing (ENOENT / exit 127)      → null  (there is no binary)
 *   timed out / killed                              → ''    (it ran and would not say)
 *   exit 0, a version anywhere in stdout + stderr  → that version
 *   exit 0, no version                              → ''
 *   non-zero exit, a version on STDOUT              → that version (a plugin warning on stderr + exit 1 is still the CLI saying
 *                                                     its version — measured: 0.38.1 prints it on stdout alone, exit 0)
 *   non-zero exit, nothing on stdout                → ''    (node's own "Node.js v24.12.0" on a crash's stderr is never a version — r1 ⑦)
 *   verify r3 ⑧: a line naming the CLI (`agent-browser X.Y.Z`) wins on either stream over any other number (stdout first)
 */
function versionFromProbe({ err = null, stdout = '', stderr = '' } = {}) {
  if (err && (err.code === 'ENOENT' || err.code === 127)) return null;
  if (err && (err.killed || err.signal)) return '';
  const so = String(stdout || ''), se = String(stderr || '');
  // verify r3 ⑧ (pinned both ways with the 0.38.1 fixture): a line NAMING the CLI (`agent-browser 0.38.1`, the binary's own
  // shape) wins over any other number on either stream — a wrapper's "npm notice 10.9.0 -> 11.0.0" on stdout read as the
  // version while the CLI said its own on stderr; stdout before stderr, stderr only on a clean exit
  const named = (txt) => { const m = /agent-browser[ \t]+v?(\d+)\.(\d+)\.(\d+)/i.exec(txt); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
  const v = named(so) || named(se) || B.parseVersion(so) || (!err && B.parseVersion(se)) || null; // a CLI naming itself on stderr is still the CLI (a crash's stack trace never names it)
  return v ? v.join('.') : '';
}

/**
 * B-0b8c (lane browser-probe-transient) — ONE FAILED PROBE NEVER DECIDES FOR EVER. On the .268 boot the pinned binary
 * (data/browser-tools, on the NFS mount) did not answer `--version` within 8 s under boot I/O: the ONE probe answered
 * '' ("it ran and would not say"), a loud 「shared profiles stay off」 notice was filed, and the 10-min memo healed it
 * minutes later — a notice a later tick silently reversed. A failed probe is now a STATE (`lastProbe()` →
 * `{at, ok, why, attempts, since, nextAt, exhausted}`), and the owner that opts in (`retryMs` — the keeper, whose facts
 * decide the act) asks again on THE LADDER: PROBE_RETRY_MS after each miss (5 s → 15 s → 45 s → 2 min → 10 min),
 * stopped by the first answer, bounded — a miss after the last rung is `exhausted`, the ONE state a notice may be filed
 * on. The ladder's probe, a reader's and the Check-again door's are the same single flight. Its timer is unref'd and
 * ended by the owner's `stop()` (no timer outlives its owner). `ok` = a definite answer: a version, or "there is no
 * binary" (a FACT, never retried).
 */
const PROBE_TIMEOUT_MS = 8000;
const PROBE_RETRY_MS = Object.freeze([5e3, 15e3, 45e3, 120e3, 600e3]);
/** Why a probe gave no version, in words (the notice and the facts API name it); null when it answered. */
function probeWhy({ err = null, version = '', timeoutMs = PROBE_TIMEOUT_MS } = {}) {
  if (version !== '') return null;
  if (err && err.killed) return `timed out after ${timeoutMs < 1000 ? timeoutMs + ' ms' : Math.round(timeoutMs / 1000) + ' s'}`;
  if (err && err.signal) return `ended by ${err.signal}`;
  if (err && Number.isInteger(err.code)) return `exited ${err.code} without a version`;
  if (err && err.code) return `could not run (${err.code})`;
  if (err) return String(err.message || 'failed').slice(0, 120);
  return 'answered without a version';
}
function createBrowserFacts({ cmd = 'agent-browser', execFileImpl = execFile, now = () => Date.now(), ttlMs = VERSION_TTL_MS, env = process.env, pinned = null,
  timeoutMs = PROBE_TIMEOUT_MS, retryMs = null, timers = null } = {}) {
  let cached = null;          // { version: string|null, at: number, raw: string }
  let inFlight = null;
  // B-0b8c: the probe STATE + the owner's ladder (`retryMs` null = no ladder: a one-shot reader, nothing is ever `exhausted`)
  const ladder = Array.isArray(retryMs) ? retryMs.filter((ms) => Number.isFinite(ms) && ms >= 0) : null;
  const T = timers || { set: (fn, ms) => { const h = setTimeout(fn, ms); if (h && h.unref) h.unref(); return h; }, clear: (h) => clearTimeout(h) };
  let probe = null, misses = 0, since = null, rung = 0, retryTimer = null, stopped = false;
  const listeners = new Set();
  function noteProbe(version, why, startedAt) {
    const at = now();
    if (version !== '') { // an answer — a version, or the fact that there is no binary: the ladder ends here
      const attempts = misses + 1;
      misses = 0; since = null; rung = 0;
      if (retryTimer) { T.clear(retryTimer); retryTimer = null; }
      probe = { at, ok: true, why: null, attempts, since: startedAt, nextAt: null, exhausted: false };
    } else {
      if (!misses) since = startedAt;
      misses++;
      let nextAt = null, exhausted = false;
      if (ladder && !stopped) {
        if (retryTimer) nextAt = probe ? probe.nextAt : null; // a reader's miss while a rung waits: the rung stands
        else if (rung < ladder.length) {
          const ms = ladder[rung++];
          nextAt = at + ms;
          retryTimer = T.set(() => { retryTimer = null; probeVersion({ fresh: true }).catch(() => { }); }, ms);
        } else exhausted = true;
      }
      probe = { at, ok: false, why, attempts: misses, since, nextAt, exhausted };
    }
    for (const fn of [...listeners]) { try { fn({ version, probe: { ...probe } }); } catch { /* a listener never breaks a probe */ } }
  }
  const probeEnv = sanitizeProbeEnv(env);
  const binOf = execFileImpl === execFile ? binaryResolver(cmd, env, { ttlMs, now, pinned }) : () => cmd;
  let cachedBin = null; // lane browser-admin 2b: the version answer belongs to ONE binary — a pin change re-asks at once

  /** The installed version, or null when the binary is absent/unrunnable.
   *  NEVER throws: a probe that throws on a machine without the tool would turn
   *  "this user does not browse" into a spawn failure. */
  function probeVersion({ fresh = false } = {}) {
    const t = now();
    let binNow = null; try { binNow = binOf(); } catch { binNow = null; }
    // `fresh` (the ladder's rung, the Check-again door): past the memo — still the ONE flight a reader shares
    if (!fresh && cached && t - cached.at < ttlMs && cachedBin === binNow) return Promise.resolve(cached.version);
    if (inFlight) return inFlight;
    // B-0b8c: the flight is cleared by ITS answer only — and an answer that came synchronously (a fake execFile) is never
    // left standing as the flight (it would answer every later `fresh` probe with the stale value)
    let flight = null, answered = false;
    flight = new Promise((resolve) => {
      let done = false;
      const finish = (version, raw, why = null) => {
        if (done) return; done = true; answered = true;
        cached = { version, at: now(), raw: String(raw || '').slice(0, 200) };
        cachedBin = binNow;
        if (inFlight === flight) inFlight = null;
        noteProbe(version, why, t);
        resolve(version);
      };
      const bin = binOf();
      // absent (or only the shim on PATH) = "there is no binary", the cached FACT
      if (!bin) return finish(null, 'binary_absent: no browser CLI on PATH beside the shim');
      try {
        execFileImpl(bin, ['--version'], { timeout: timeoutMs, encoding: 'utf8', env: probeEnv, windowsHide: true }, (err, stdout, stderr) => { // windowsHide: lane win-run-hide-console
          // ENOENT = not installed. Any other failure is "we asked and could not
          // tell", which floorVerdict spells 'unknown' — deliberately NOT the
          // same answer as 'absent', because one of them deserves a sentence.
          if (err && (err.code === 'ENOENT' || err.code === 127)) return finish(null, err.message);
          const txt = String(stdout || '') + String(stderr || '');
          // verify r1 ⑦ + r2 ⑥ (lane browser-windows): ONE probe table, `versionFromProbe` — the keeper's pin probe reads
          // the same. `''` = it ran and would not say. Deliberately NOT `null`, which means "there is no binary" — see floorVerdict.
          const version = versionFromProbe({ err, stdout, stderr });
          finish(version, txt, probeWhy({ err, version, timeoutMs }));
        });
      } catch (e) { finish(null, e && e.message); }
    });
    if (!answered) inFlight = flight;
    return flight;
  }

  /** The PURE verdict over the probed version (D1's three-plus-one outcomes) — with the probe's state (B-0b8c: an
   *  'unknown' is `settled` only once THIS facts' ladder is exhausted; a one-shot reader's never is). */
  async function floor(floorVersion = B.FLOOR_VERSION) {
    const v = await probeVersion();
    return B.floorVerdict(v, floorVersion, lastProbe());
  }

  /** The last answer without paying for a probe — for a render or a log line
   *  that must not fork. `undefined` = never probed. */
  function lastVersion() { return cached ? cached.version : undefined; }
  function lastRaw() { return cached ? cached.raw : ''; }
  /** B-0b8c: the last probe's STATE (null = never asked) — the facts API, the floor verdict and the notice read it. */
  function lastProbe() { return probe ? { ...probe } : null; }
  /** B-0b8c: told after EVERY probe settles (`{version, probe}`) — the keeper's floor judge (notice filed / withdrawn). */
  function onProbe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  /** B-0b8c: the owner's end — a pending rung is cleared and none is scheduled again. */
  function stop() { stopped = true; if (retryTimer) { T.clear(retryTimer); retryTimer = null; } if (probe) probe = { ...probe, nextAt: null }; }
  function _reset() { cached = null; inFlight = null; probe = null; misses = 0; since = null; rung = 0; if (retryTimer) { T.clear(retryTimer); retryTimer = null; } }

  /** lane browser-admin: WHERE the real CLI this probe asks lives (the resolver's answer, never the shim); null = absent.
   *  The "add a Chrome build" sentence names it — in an agent's shell the bare name is the shim. */
  function binPath() { try { return binOf() || null; } catch { return null; } }
  return { probeVersion, floor, lastVersion, lastRaw, lastProbe, onProbe, stop, _reset, binPath, VERSION_TTL_MS: ttlMs };
}

// ═══ P1 — WHICH BROWSERS ARE RUNNING, AND THE CLI THAT DRIVES ONE (§3.5) ═══
// The keeper (ORCH) decides; these are the machine facts it decides over:
// the identity of a recorded daemon pid, its resource sample, and the four
// `agent-browser` calls a profile browser's lifecycle needs. Every call takes
// the profile's NAMESPACE explicitly and a sanitised environment — never the
// server's own AGENT_BROWSER_* (the probe's rule, one layer down).
const fs = require('fs');
const cliIdentity = require('./cli-identity.js');
const PI = require('./proc-identity.js'); // B-1cc6: the ONE identity reader

/** kill -0: "something runs under that number" — an existence probe only.
 *  A ZOMBIE, and one whose entry is on its way out (X), answers kill -0 but runs nothing: for a keeper deciding "did the
 *  daemon exit" it is gone (procfs only — with no /proc the signal's answer
 *  stands, the kernel's own semantics). */
function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); } catch (e) { return !!(e && e.code === 'EPERM'); }
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    return !/^[ZXx]/.test(stat.slice(stat.lastIndexOf(')') + 2));
  } catch { return true; }
}
/** Is ANYTHING of that process left? One that was ended goes thread by thread: its first thread reads as a zombie (`pidAlive`: nobody is there to be asked) while the others still hold
 *  its files, its port and its socket open, for a moment on a quiet machine and longer on a slow one (field 20 counts them). Whoever ENDS a process and puts the next one in its place waits
 *  for this one (row B-a756, 主开发 r18837). With no /proc it is pidAlive's answer */
function pidThere(pid) { if (pidAlive(pid)) return true; const r = PI.statRest(pid); return !!r && r[0] === 'Z' && Number(r[17]) > 1; }
/** /proc/<pid>/stat field 22 (starttime, clock ticks since boot) — the half
 *  of a process identity a recycled pid cannot forge. null = no /proc or the
 *  process is gone; a null is NEVER "the same process". */
function procStart(pid) { return Number.isInteger(pid) ? PI.starttimeOf(pid) : null; } // moved to src/proc-identity.js (identical)
function sameProcess(pid, starttime) { return starttime != null && PI.sameProcess(pid, { pid, starttime }); }
/** The daemon AND what it spawned (chromium is the daemon's child, its
 *  renderers the grandchildren): one sample over the tree, bounded depth —
 *  `{ cpuTicks, memBytes, memMetric, rssBytes, pids: [every pid walked] }` or
 *  null. ASYNC (2026-09-25): the tree is walked with cli-identity's /proc
 *  reads (cheap, sync), then every member is sampled through the ONE /proc
 *  reader (cli-identity.procSampleAsync — this file's own `readProcUsage`
 *  copy is gone) and summed by the ONE set rule (cli-identity.setSample):
 *  memory = ΣPss, never ΣVmRSS — a chromium tree shares its binary, its
 *  libraries and the zygote's copy-on-write heap across every renderer, so
 *  its RSS sum counted each shared page once per process (measured: one
 *  large chrome process Rss 240 MB vs Pss 73 MB). cpuTicks stays OWN work
 *  only (the rule this walk always had). */
async function treeUsage(pid, { depth = 3, readChildren = cliIdentity.readChildPids, procRoot } = {}) {
  const seen = new Set();
  const walk = (p, d) => {
    if (!Number.isInteger(p) || p <= 0 || seen.has(p) || seen.size > 512) return;
    seen.add(p);
    if (d <= 0) return;
    let kids = []; try { kids = readChildren(p) || []; } catch { kids = []; }
    for (const k of kids) walk(Number(k), d - 1);
  };
  walk(pid, depth);
  const samples = [];
  for (const p of seen) samples.push(await cliIdentity.procSampleAsync(p, procRoot ? { procRoot } : {}));
  const s = cliIdentity.setSample(samples, { reaped: false });
  // lane browser-unresponsive: the Chromium GPU process of the tree (`--type=gpu-process`) — its own CPU ticks, so a notice
  // names the process kind that is over (a page rendering continuously in software)
  let gpu = null;
  for (const smp of samples) { const gp = smp && Number.isInteger(smp.pid) ? smp.pid : null; if (!gp) continue; let cl = ''; try { cl = require('fs').readFileSync(`${procRoot || '/proc'}/${gp}/cmdline`, 'latin1'); } catch { cl = ''; } if (cl.includes('--type=gpu-process') && Number.isFinite(smp.cpuTicks)) { gpu = { pid: gp, cpuTicks: smp.cpuTicks }; break; } }
  return s ? { ...s, pids: [...seen], gpu } : null;
}

// ═══ LANE H VERIFY r2 (M1): THE BROWSER A DAEMON LAUNCHED, AND WHO HOLDS A PROFILE'S LOCK ═══
// MEASURED on the real 0.38.1: the daemon's Chrome is its DIRECT child (its argv carries `--user-data-dir=<dir>`, no
// `--type=`; its /proc cmdline is title-rewritten — ONE space-joined string); `<dir>/SingletonLock` is a symlink
// `<hostname>-<pid>`; `kill -9` of the daemon leaves that Chrome ALIVE (reparented to the subreaper) holding the lock +
// DevToolsActivePort, and a relaunch on the directory dies "Chrome exited early (exit code: 21)". VERIFY r3 (measured
// on the real 0.38.1, five shapes): the Chrome's environ carries NO AGENT_BROWSER_* (the binary scrubs it — the
// `namespace`/`session` read below is informational, never a witness), and when that Chrome dies the daemon LIVES and
// its next verb relaunches Chrome IN PLACE (a new pid, lock and DevToolsActivePort; without a profile a new temp dir).
// These are the facts the keeper decides over (the verdict is PURE: browser-profiles.profileLockVerdict); /proc only —
// with no /proc every answer is null / empty and nothing is ever proven.
/** /proc/<pid>/cmdline AS WRITTEN (trailing NULs dropped), or null. VERIFY r3 (MINOR 2): the NULs are KEPT — they are
 *  the argv boundaries, and turning them into spaces first made a directory with a space in it two words (M1 went
 *  inert under such a path); a title-rewritten Chrome has none (ONE space-joined string). browser-profiles'
 *  userDataDirsOf reads both forms; `argv0Of` is the first word of either. */
function procCmdline(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try { return fs.readFileSync(`/proc/${pid}/cmdline`).toString('utf8').replace(/\0+$/, ''); } catch { return null; }
}
/** …the same by the file threads, for one who waits for it off the hub's loop (row B-a756: who holds a browser's folder) */
async function cmdlineOffLoop(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try { return (await fs.promises.readFile(`/proc/${pid}/cmdline`)).toString('utf8').replace(/\0+$/, ''); } catch { return null; }
}
/** argv[0] of a /proc cmdline (NUL-separated: the first element; a title-rewritten one: its first word). */
function argv0Of(cmdline) { const c = String(cmdline || ''); return c.includes('\0') ? c.split('\0')[0] : (c.split(' ')[0] || ''); }
/** VERIFY r3 (LOW 3): does THIS machine read process starttimes at all (a /proc)? — our own is the probe. On such a
 *  machine every launch records its daemon's starttime; a null there means the daemon was already gone. */
function startsReadable() { return procStart(process.pid) != null; }
/** The named environment values of a process (same uid only), or null when /proc/<pid>/environ is unreadable. */
function procEnvOf(pid, names = []) {
  if (!Number.isInteger(pid) || pid <= 0) return null;
  try {
    const out = {};
    for (const kv of fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0')) { const i = kv.indexOf('='); if (i > 0 && names.includes(kv.slice(0, i))) out[kv.slice(0, i)] = kv.slice(i + 1); }
    return out;
  } catch { return null; }
}
function procPpid(pid) {
  try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const v = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); return Number.isInteger(v) ? v : null; } catch { return null; }
}
/** An agent-browser DAEMON: the binary on its argv[0], or the AGENT_BROWSER_DAEMON=1 the binary starts it with. */
function isBrowserDaemon(pid) {
  if (!pidAlive(pid)) return false;
  const e = procEnvOf(pid, ['AGENT_BROWSER_DAEMON']);
  if (e && e.AGENT_BROWSER_DAEMON === '1') return true;
  const c = procCmdline(pid);
  return !!c && /agent-browser/.test(argv0Of(c));
}
/** `<dir>/SingletonLock` → `{host, pid}` (Chrome's `<hostname>-<pid>` symlink) or null. */
/**
 * THE ONE DIRECTORY IDENTITY (lane browser-resume verify F1). Two spellings name the same directory when their REAL
 * paths agree — a symlink, a doubled slash, a `..`, a trailing slash all fold. Every "is this directory X's" question
 * that GUARDS a deletion or a registration asks here, never a string compare: the adopt fence judged a link under
 * ~/.agent-browser/ lexically (another conversation's kept logins registered as a profile) and the kept store compared
 * `p.dir` by string (a `//`-spelled in-place adopt was invisible ⇒ its directory deleted).
 *   `existingRealDir(d)` — the realpath of an EXISTING path, else null (adopt registers only what exists);
 *   `dirIdentity(d)`     — the realpath; a path that does not exist (yet / any more) folds through its nearest existing
 *                          ancestor's realpath (never a lexical guess over a symlinked parent); any other failure
 *                          (EACCES, ELOOP, EIO) ⇒ null;
 *   `sameRealDir(a, b)`  — true | false | null (unknown). Callers that guard a deletion treat null as "the same"
 *                          (fail CLOSED: a login is never deleted on a guess).
 */
function existingRealDir(d) {
  if (typeof d !== 'string' || !d.startsWith('/')) return null;
  try { return fs.realpathSync.native(d); } catch { return null; }
}
function dirIdentity(d) {
  if (typeof d !== 'string' || !d.startsWith('/')) return null;
  try { return fs.realpathSync.native(d); } catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR')) return null; }
  let cur = path.resolve(d);
  const rest = [];
  for (let i = 0; i < 4096; i++) {
    const up = path.dirname(cur);
    if (up === cur) return null;
    rest.unshift(path.basename(cur));
    cur = up;
    try { return path.join(fs.realpathSync.native(cur), ...rest); } catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR')) return null; }
  }
  return null;
}
function sameRealDir(a, b) {
  const ra = dirIdentity(a), rb = dirIdentity(b);
  if (ra === null || rb === null) return null;
  return ra === rb;
}
function readSingletonLock(dir) {
  if (!dir) return null;
  try {
    const p = path.join(String(dir), 'SingletonLock'), t = fs.readlinkSync(p), m = /^(.*)-(\d+)$/.exec(t);
    if (!m) return null;
    // B-079b N5b (lane bl-tests-a, 主开发 r6800): the lock's WRITTEN time — the symlink's own (lstat), never its target's — so a
    // pod that keeps its hostname can tell a lock of the start before it (written before this start) from one of its own browsers
    let writtenMs = null; try { writtenMs = fs.lstatSync(p).mtimeMs; } catch { }
    return { host: m[1], pid: Number(m[2]), writtenMs };
  } catch { return null; }
}
/** Chromium's three singleton files, as it writes them: SYMLINKS (`SingletonLock` → `<host>-<pid>`, `SingletonSocket` → a
 *  socket path, `SingletonCookie` → a cookie). The keeper's takeover of a stale previous-host lock (lane profile-lock-roll,
 *  browser-profiles.profileLockVerdict `stale-previous-host`) removes exactly these — each only while it IS a symlink (a
 *  regular file of that name is somebody else's and is left). → the names removed. Never throws. */
const SINGLETON_FILES = ['SingletonLock', 'SingletonSocket', 'SingletonCookie'];
function removeSingletonFiles(dir) {
  const removed = [];
  removed.failed = []; // verify r1 (F5): what could NOT be removed, with its errno — the takeover refuses by name on it
  if (!dir) return removed;
  for (const name of SINGLETON_FILES) {
    const p = path.join(String(dir), name);
    try { if (!fs.lstatSync(p).isSymbolicLink()) continue; } catch { continue; }
    try { fs.unlinkSync(p); removed.push(name); } catch (e) { if (!e || e.code !== 'ENOENT') removed.failed.push({ name, code: (e && e.code) || 'error' }); }
  }
  return removed;
}
/** The Singleton names still present in `dir` (a symlink or a file) — the takeover's post-check (verify r1 F5): a lock still
 *  there after the removal (a read-only volume, a directory of another uid) means the launch would die on it (exit 21). */
function singletonLeft(dir) {
  if (!dir) return [];
  return SINGLETON_FILES.filter((n) => { try { fs.lstatSync(path.join(String(dir), n)); return true; } catch { return false; } });
}
/** `<dir>/DevToolsActivePort`'s port, or null (a Chrome up on that directory writes it). */
function readDevToolsPort(dir) {
  if (!dir) return null;
  try { const v = Number(fs.readFileSync(path.join(String(dir), 'DevToolsActivePort'), 'utf8').split('\n')[0]); return Number.isInteger(v) && v > 0 ? v : null; } catch { return null; }
}
/** VERIFY r5 (MAJOR 1 iii): the directory's launch STAMP — the mtimes of `<dir>/DevToolsActivePort` and of the
 *  `<dir>/SingletonLock` symlink itself (lstat), null when absent. A Chrome that came up on the directory rewrites both
 *  (measured on the real Chrome: they survive its exit, SIGTERM or SIGKILL), so a stamp that moved during a launch is the
 *  evidence a browser ran there — a launch that never wrote one (no browser this machine can identify) is never judged. */
function dirLaunchStamp(dir) {
  const m = (f, link) => { try { return (link ? fs.lstatSync(f) : fs.statSync(f)).mtimeMs; } catch { return null; } };
  if (!dir) return { devtools: null, lock: null };
  return { devtools: m(path.join(String(dir), 'DevToolsActivePort'), false), lock: m(path.join(String(dir), 'SingletonLock'), true) };
}
/** Did a browser come up on the directory between two stamps? (either file written anew) */
function launchStampMoved(before, after) {
  const b = before || {}, a = after || {};
  return (a.devtools != null && a.devtools !== b.devtools) || (a.lock != null && a.lock !== b.lock);
}
/** VERIFY r4 (LOW 4): the parent, grandparent, … of a pid (up to `n`), stopping at init — a browser the daemon launched
 *  through a wrapper that does not `exec` is the daemon's GRANDCHILD. */
function ancestorsOf(pid, n = 2) {
  const out = [];
  let cur = pid;
  for (let i = 0; i < n; i++) { const pp = procPpid(cur); if (!Number.isInteger(pp) || pp <= 1) break; out.push(pp); cur = pp; }
  return out;
}
/** The facts of a profile directory's lock holder — the input of browser-profiles.profileLockVerdict. `parentIsDaemon`
 *  (r4 LOW 4): a live browser daemon is its parent OR grandparent (`daemonPid` names it); `ancestors` = [ppid, gppid]. */
function lockHolderFacts(dir) {
  const lock = readSingletonLock(dir);
  if (!lock) return { lock: null, holder: null, devtoolsPort: readDevToolsPort(dir) };
  const pid = lock.pid;
  if (!pidAlive(pid)) return { lock, holder: { pid, alive: false }, devtoolsPort: readDevToolsPort(dir) };
  const cmdline = procCmdline(pid);
  const env = procEnvOf(pid, ['AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_SESSION']) || {};
  const ancestors = ancestorsOf(pid, 2);
  const ppid = procPpid(pid);
  const daemonPid = ancestors.find((a) => isBrowserDaemon(a)) || null;
  return { lock, devtoolsPort: readDevToolsPort(dir), holder: { pid, alive: true, starttime: procStart(pid), cmdline, dirs: B.userDataDirsOf(cmdline, [dir]), marks: B.keeperMarksOf(cmdline), namespace: env.AGENT_BROWSER_NAMESPACE || null, session: env.AGENT_BROWSER_SESSION || null, parentPid: ppid, ancestors, daemonPid, parentIsDaemon: !!daemonPid } };
}
/** The BROWSER a daemon launched: its descendant (≤ depth) whose command line carries a `--user-data-dir` (`dir`
 *  given ⇒ that one) and no `--type=` (a renderer / zygote) → `{pid, starttime, dir}` or null. The identity the keeper
 *  records at launch, so a dead daemon's browser is ended as the process it was — pid AND starttime, never a name. */
function browserOfDaemon(daemonPid, { dir = null, depth = 2, readChildren = cliIdentity.readChildPids } = {}) {
  if (!Number.isInteger(daemonPid) || daemonPid <= 0) return null;
  const seen = new Set([daemonPid]);
  let frontier = [daemonPid];
  for (let d = 0; d < depth && frontier.length; d++) {
    const next = [];
    for (const p of frontier) {
      let kids = []; try { kids = readChildren(p) || []; } catch { kids = []; }
      for (const k of kids) {
        const c = Number(k);
        if (!Number.isInteger(c) || c <= 0 || seen.has(c)) continue;
        seen.add(c); next.push(c);
        const cmd = procCmdline(c);
        if (!cmd || /(?:^|[\s\0])--type=/.test(cmd)) continue;
        const dirs = B.userDataDirsOf(cmd, dir ? [dir] : []);
        const pick = dir ? dirs.find((x) => B.sameDir(x, dir)) : dirs[0];
        if (!pick) continue;
        // VERIFY r4 (LOW 4): the shallowest argv match may be a WRAPPER that does not exec (its argv carries the Chrome's
        // flags): the directory's LOCK names the browser itself — preferred when it is a descendant of this daemon too
        const l = readSingletonLock(pick);
        if (l && l.pid !== c && l.host === require('os').hostname() && pidAlive(l.pid) && ancestorsOf(l.pid, depth + 1).includes(daemonPid)) {
          const lc = procCmdline(l.pid);
          if (lc && !/(?:^|[\s\0])--type=/.test(lc) && B.userDataDirsOf(lc, [pick]).some((x) => B.sameDir(x, pick))) return { pid: l.pid, starttime: procStart(l.pid), dir: pick };
        }
        return { pid: c, starttime: procStart(c), dir: pick };
      }
    }
    frontier = next;
  }
  return null;
}

/** VERIFY r4 (LOW 3): every BROWSER process on this machine carrying the keeper's launch mark `--vibespace-keeper=<value>`
 *  (exact — see browser-profiles.keeperMarksOf) — `{pid, starttime, cmdline, dirs, ancestors, daemonPid}` each, a
 *  renderer / zygote (`--type=`) never. ASYNC (the /proc walk is ~2k small reads on a busy box; never on the event loop's
 *  critical path — only when an ephemeral's daemon is found gone). Empty with no /proc. */
async function markedBrowsers(value, { procRoot = '/proc', batch = 64 } = {}) {
  const want = String(value || '');
  if (!want) return [];
  return markedWalk((raw) => raw.includes(want) && B.keeperMarksOf(raw).includes(want), { procRoot, batch });
}
/** row B-456e U3 (主开发 r10248 (2)/(4)): EVERY browser process carrying ANY launch mark — the start's one scan (bounded by the walk's
 *  batches, off the loop, signals nothing) — each with its marks and its hub switches (`hubs`, the one parser). Empty with no /proc. */
async function keeperMarkedBrowsers({ procRoot = '/proc', batch = 64 } = {}) {
  return (await markedWalk((raw) => raw.includes(VERBS_KEEPER_MARK_EQ) && B.keeperMarksOf(raw).length > 0, { procRoot, batch }))
    .map((h) => ({ ...h, marks: B.keeperMarksOf(h.cmdline), hubs: B.hubMarksOf(h.cmdline) }));
}
const VERBS_KEEPER_MARK_EQ = '--vibespace-keeper=';
/** the walk both scans share: /proc's cmdlines in batches (async reads), a renderer / zygote (`--type=`) never, this process never */
async function markedWalk(pred, { procRoot = '/proc', batch = 64 } = {}) {
  let names = [];
  try { names = (await fs.promises.readdir(procRoot)).filter((x) => /^\d+$/.test(x)); } catch { return []; }
  const hits = [];
  for (let i = 0; i < names.length; i += batch) {
    await Promise.all(names.slice(i, i + batch).map(async (n) => {
      const pid = Number(n);
      if (pid === process.pid) return;
      let raw; try { raw = (await fs.promises.readFile(`${procRoot}/${n}/cmdline`)).toString('utf8').replace(/\0+$/, ''); } catch { return; }
      if (/(?:^|[\s\0])--type=/.test(raw) || !pred(raw)) return;
      hits.push(pid);
    }));
  }
  return hits.filter((pid) => pidAlive(pid)).map((pid) => {
    const cmdline = procCmdline(pid);
    const ancestors = ancestorsOf(pid, 2);
    return { pid, starttime: procStart(pid), cmdline, dirs: B.userDataDirsOf(cmdline, []), ancestors, daemonPid: ancestors.find((a) => isBrowserDaemon(a)) || null };
  });
}

/** lane daemon-orphan-end: ONE /proc walk → the rows browser-orphans.daemonsFromRows judges (`{pid, ppid, starttime,
 *  startedAt, argv, env?}`; env read only for an `agent-browser*` argv[0] — the names the verdict needs). startedAt =
 *  wall-clock ms from /proc/uptime and the stat starttime (USER_HZ 100). */
const DAEMON_ENV = ['AGENT_BROWSER_DAEMON', 'AGENT_BROWSER_CONFIG', 'AGENT_BROWSER_SESSION', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_CDP', 'XAUTHORITY'];   // B-346d r9766 (a): the namespace too — a lease's session name repeats across the profiles one conversation leases
async function daemonRows({ procRoot = '/proc', batch = 64, hz = 100, pids = null } = {}) {
  let names = [];
  try { names = (await fs.promises.readdir(procRoot)).filter((x) => /^\d+$/.test(x)); } catch { const none = []; none.unread = true; return none; }   // B-346d r9766: NOT READ IS NEVER EMPTY — a table that could not be read says so (`unread`), never «no process»
  if (pids) { const only = new Set([...pids].map(Number)); names = names.filter((x) => only.has(Number(x))); }   // 主开发 r11816 L1: a suite's real reader over ITS OWN processes alone — no other process's command line, start or environment is read
  let up = 0; try { up = Number(String(await fs.promises.readFile(`${procRoot}/uptime`, 'utf8')).split(' ')[0]) || 0; } catch { up = 0; }
  const at = Date.now();
  const rows = [];
  for (let i = 0; i < names.length; i += batch) {
    await Promise.all(names.slice(i, i + batch).map(async (n) => {
      const pid = Number(n);
      let raw, st; try { raw = (await fs.promises.readFile(`${procRoot}/${n}/cmdline`)).toString('utf8'); st = await fs.promises.readFile(`${procRoot}/${n}/stat`, 'utf8'); } catch { return; }
      const argv = raw.replace(/\0+$/, '').split('\0');
      const f = st.slice(st.lastIndexOf(')') + 2).split(' ');
      const starttime = Number(f[19]);
      const row = { pid, ppid: Number(f[1]), starttime: Number.isFinite(starttime) ? starttime : null, startedAt: Number.isFinite(starttime) && up ? at - Math.max(0, up - starttime / hz) * 1000 : 0, argv };
      if (/agent-browser/.test(String(argv[0] || '').split('/').pop())) row.env = procEnvOf(pid, DAEMON_ENV) || {};
      rows.push(row);
    }));
  }
  return rows;
}

/** 主开发 r15887 (4): WHO STANDS ON THESE DRIVERS, by the kernel's own tables and those processes' open files (their caller read their numbers and
 *  starts at this census) → Map(pid → { read, at, streams, taken, loose }): `at` = the one unix path it listens on (its command socket);
 *  `streams` = connections open on a TCP port it listens on (its stream server: a live view's, the trace's, any program's); `taken` = the
 *  connections of its command socket it holds (a command out IN it: that file may be another driver's by now), by their numbers; `loose` = the
 *  ones on that path that none of these processes holds (not taken yet, or another's). NOT READ IS NEVER «NOBODY» (`read: false`): a file that
 *  could not be read, a process of another network than this one's, no or more than one listening unix path. The tables are read ONCE for all,
 *  after the open files, so a connection taken in between is counted loose, never missed. Async; no walk of the process table. */
async function driverTies(pids, { procRoot = '/proc', tcp: withTcp = true } = {}) {
  const out = new Map([...new Set((Array.isArray(pids) ? pids : []).map(Number))].map((pid) => [pid, { read: false, at: null, streams: 0, taken: [], loose: 0 }]));
  const linkOf = (f) => fs.promises.readlink(`${procRoot}/${f}`);
  const rowsOf = async (f) => String(await fs.promises.readFile(`${procRoot}/net/${f}`, 'utf8')).split('\n').slice(1).map((l) => l.trim().split(/\s+/)).filter((c) => c.length > 6);
  const socketsOf = async (pid) => {
    const own = new Set();
    await Promise.all((await fs.promises.readdir(`${procRoot}/${pid}/fd`)).map(async (n) => {
      let to = ''; try { to = await linkOf(`${pid}/fd/${n}`); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }   // (closed between the listing and this read)
      const m = /^socket:\[(\d+)\]$/.exec(to); if (m) own.add(m[1]);
    }));
    return own;
  };
  try {
    const here = await linkOf('self/ns/net'), files = new Map();
    await Promise.all([...out.keys()].map(async (pid) => { try { if (await linkOf(`${pid}/ns/net`) === here) files.set(pid, await socketsOf(pid)); } catch { /* not read */ } }));
    if (!files.size) return out;
    // unix: Num RefCount Protocol Flags Type St Inode Path — flags 0x10000 = it listens; an accepted one bears its listener's path (state 03), one not accepted yet too (02, no number)
    const unix = (await rowsOf('unix')).map((c) => ({ listens: (parseInt(c[3], 16) & 0x10000) !== 0, on: c[5] === '03' || c[5] === '02', inode: c[6], at: c.slice(7).join(' ') })).filter((u) => u.at);
    // tcp: sl local rem st … inode (the tenth) — state 0A = it listens, 01 = open (one not accepted yet bears no number: counted by the port)
    const tcp = withTcp ? [...await rowsOf('tcp'), ...await rowsOf('tcp6').catch((e) => { if (e && e.code === 'ENOENT') return []; throw e; })].filter((c) => c[3] === '0A' || c[3] === '01').map((c) => ({ port: String(c[1]).split(':').pop(), listens: c[3] === '0A', inode: c[9] })) : [];
    const anyOf = (inode) => [...files.values()].some((own) => own.has(inode));
    for (const [pid, own] of files) {
      const at = [...new Set(unix.filter((u) => u.listens && own.has(u.inode)).map((u) => u.at))];
      if (at.length !== 1) continue;
      const on = unix.filter((u) => !u.listens && u.on && u.at === at[0]), ports = new Set(tcp.filter((c) => c.listens && own.has(c.inode)).map((c) => c.port));
      out.set(pid, { read: true, at: at[0], streams: tcp.filter((c) => !c.listens && ports.has(c.port)).length, taken: on.filter((u) => own.has(u.inode)).map((u) => u.inode), loose: on.filter((u) => !anyOf(u.inode)).length });
    }
  } catch { for (const pid of out.keys()) out.set(pid, { read: false, at: null, streams: 0, taken: [], loose: 0 }); }
  return out;
}
/** 主开发 r15887 (1)/(2): WHO SERVES A SESSION — the process that TAKES a connection to the session's own socket. `asks` = [{ at, pids }] (the path its
 *  drivers listen on, the drivers) → [{ pid, filePid } | null] in that order. The connection is the bare one the driver's own CLI makes to see whether
 *  a driver is there (connection.rs daemon_ready): no command goes over it, so nothing is asked OF the driver — no viewer hears of it, no idle clock is
 *  marked; a driver deep in a command takes it only once that has ended, which is «not told» here —, and no program is started, so where no driver stands none comes (refused = null). WHOSE it became is read off
 *  the kernel: exactly one new connection among the candidates' open files, and it goes as ours is closed. `filePid` = the number the session's pid file
 *  names (null: not read). Anything else — two new ones at once, a driver that takes none within `boundMs` — is null: not told. All at once, one bound;
 *  the wait between two readings widens (each reads the machine's whole table of sockets), and the last one is cut at the bound. */
async function whoServes(asks, { boundMs = 1500, stepMs = 20, ties = driverTies } = {}) {
  const of = (t, a) => new Map(a.pids.flatMap((pid) => ((t.get(pid) || {}).taken || []).map((i) => [i, pid])));
  const whole = (t, a) => a.pids.every((pid) => (t.get(pid) || {}).read === true);   // one that could not be read: nothing is taken from that reading
  const pids = asks.flatMap((a) => a.pids), read = () => ties(pids, { tcp: false }), t0 = performance.now(), before = await read();
  const q = asks.map((a) => {
    const x = { a, was: of(before, a), open: false, got: null, said: undefined, close: () => { /* none opened */ } };
    if (!whole(before, a)) { x.said = null; return x; }
    const c = require('net').connect({ path: a.at });
    c.on('error', () => { if (!x.got && x.said === undefined) x.said = null; }); c.once('connect', () => { x.open = true; }); c.resume();
    x.close = () => { try { c.destroy(); } catch { /* closed */ } };
    return x;
  });
  try {
    for (let step = stepMs, left; q.some((x) => x.said === undefined) && (left = boundMs - (performance.now() - t0)) > 0; step = Math.min(step * 2, 160)) {
      await new Promise((r) => setTimeout(r, Math.min(step, left)));
      if (!q.some((x) => x.said === undefined && x.open)) continue;
      const t = await read();
      for (const x of q) {
        if (x.said !== undefined || !x.open || !whole(t, x.a)) continue;
        const now = of(t, x.a);
        if (x.got) { if (!now.has(x.got[0])) x.said = x.got[1]; continue; }
        const fresh = [...now].filter(([i]) => !x.was.has(i));
        if (fresh.length > 1) x.said = null; else if (fresh.length) { x.got = fresh[0]; x.close(); }
      }
    }
  } finally { for (const x of q) x.close(); }
  return Promise.all(q.map(async (x) => {
    if (!Number.isInteger(x.said)) return null;
    let named = ''; try { named = String(await fs.promises.readFile(x.a.at.replace(/\.sock$/, '.pid'), 'utf8')).trim(); } catch { named = ''; }
    return { pid: x.said, filePid: /^\d{1,10}$/.test(named) ? Number(named) : null };
  }));
}

/** lane L r5 F1 (b) — THE DIRECTORY A DAEMON RUNS IN (verify r3 F1: the keeper
 *  launched every managed daemon with no `cwd`, so it inherited the SERVER's —
 *  `WorkingDirectory=<repo>` — and resolved a relative `pdf ./data/bin/vibespace-
 *  hook.mjs` there). The checkout is the directory holding server.js above this
 *  file (src/ in a checkout, data/bin/ in the agentd bundle; none on a paired
 *  machine's ~/.vibespace/bin). `runDir(inject)` → `{ok, dir}`: the injected
 *  answer (the gate's) or the verb table's private `<tmp>/vibespace-browser-cwd-
 *  <uid>`, then — whichever it is — `daemonCwdVerdict` against the checkout and
 *  this process's cwd: a daemon never runs in the checkout. */
const CHECKOUT = (() => {
  let d = __dirname;
  for (let i = 0; i < 3; i++) { if (fs.existsSync(path.join(d, 'server.js')) && fs.existsSync(path.join(d, 'package.json'))) return d; d = path.dirname(d); }
  return null;
})();
const serverCwd = () => { try { return process.cwd(); } catch { return null; } };
function runDir(inject = null) {
  const os = require('os');
  const got = typeof inject === 'function' ? inject() : VERBS.ensureDaemonCwd({ fs, tmpdirs: [os.tmpdir(), '/tmp'], uid: typeof process.getuid === 'function' ? process.getuid() : null, checkout: CHECKOUT, serverCwd: serverCwd() });
  if (!got || !got.ok) return got && got.code ? got : { ok: false, code: 'daemon_cwd_unavailable', error: 'no directory to run the browser daemon in' };
  let real = got.dir;
  try { real = fs.realpathSync(got.dir); } catch { /* judged as given */ }
  let co = CHECKOUT;
  try { co = CHECKOUT ? fs.realpathSync(CHECKOUT) : null; } catch { /* as found */ }
  const v = VERBS.daemonCwdVerdict(real, { checkout: co, serverCwd: serverCwd() });
  return v ? { ok: false, ...v } : { ok: true, dir: real };
}

/**
 * THE FOUR CALLS a profile browser's lifecycle needs, each an `execFile` of
 * the CLI under ONE namespace with ONE sanitised environment:
 *   info(ns)               `session info --json`  — launch-free (measured)
 *   servingPort(ns)        `session info --json` + the port its driver wrote — launch-free (r15416: the live view's «which driver serves it now»)
 *   launch(ns, {dir, …})   `open about:blank`     — starts the daemon + chromium
 *   cdpUrl(ns)             `get cdp-url`          — the endpoint the wrapper uses
 *   closeAll(ns)           `close --all`          — the CLI's own stop
 * `execFileImpl` is injectable; the fast gate drives a FAKE binary on PATH.
 */
function createBrowserRuntime({ cmd = 'agent-browser', execFileImpl = execFile, env = process.env, log = null, daemonCwd = null, pinned = null, tmpDir = null, ctypeLocale = null, platform = process.platform, socketDir = null } = {}) {
  const base = sanitizeProbeEnv(env);
  // 主开发 r9426 (row B-ae3c): THE SOCKET ROOT ITS OWNER DECIDED ONCE (the keeper's named sessions and leases, a paired machine's
  // browser-serve) — set under every call's own extras (a call's pairs name their own root and win), and ONLY when the owner's
  // root would pass the driver's 103-byte bound: a runtime handed none hands the driver exactly the release's environment. A folder,
  // or its owner's reader (主开发 r9530 (1): the keeper's and a paired machine's root is read at each call — a refusal is decided again)
  const sockRootOf = () => { let d = null; try { d = typeof socketDir === 'function' ? socketDir() : socketDir; } catch { d = null; } return typeof d === 'string' && d.startsWith('/') ? { AGENT_BROWSER_SOCKET_DIR: d } : null; };
  const binOf = execFileImpl === execFile ? binaryResolver(cmd, env, { pinned }) : () => cmd;
  // B-fbbe (lane nl-mounts, 主开发 r7903 / r7934): THE BROWSER's CHARACTER TYPE — any call may START the daemon and its browser:
  // when the env a call hands names no character type, or C / POSIX (src/browser-verbs.js ctypeVerdict, the ONE verdict), the call
  // hands a UTF-8 LC_CTYPE alone (withUtf8Ctype). Its name: the caller's `ctypeLocale`, else the walk asked once a process
  // (src/desktop-display.js ctypeNameFor: the walk asked once a process, a START waiting for it at most CTYPE_START_MS — r8071 (1)), kept
  // here once the walk itself answered (a start it was late for goes with C.UTF-8 unverified, never kept); a suite's stand-in runner asks
  // no walk (C.UTF-8). `{ locale, verified }`: an unverified name only where its failure costs nothing (r8071 (2), withUtf8Ctype)
  let ctypeKnown = typeof ctypeLocale === 'function' || execFileImpl === execFile ? null : { locale: 'C.UTF-8', verified: true };
  const ctypeAsk = () => Promise.resolve().then(() => (typeof ctypeLocale === 'function' ? ctypeLocale() : require('./desktop-display.js').ctypeNameFor()))
    .then((r) => (r && typeof r.locale === 'string' && r.locale ? r : { locale: 'C.UTF-8', verified: false, late: true }), () => ({ locale: 'C.UTF-8', verified: false, late: true }))
    .then((r) => { const n = { locale: r.locale, verified: r.verified !== false }; if (!r.late) ctypeKnown = n; return n; });
  // verify r2 (H1): `cli` = THE BROWSER'S OWN CLI for this call (the keeper's `{path}` — the binary of the version its
  // daemon runs, never the current `browser.cli` when they differ: a client of another version restarts the daemon and
  // its Chrome), or `{gone}` = that version is no longer installed ⇒ refused by name, never a silent fall to PATH
  const run = (args, extra, opts = {}) => {
    if (!VERBS.ctypeVerdict({ ...base, ...extra }, platform).act) return runWith(args, extra, opts, null);
    return ctypeKnown ? runWith(args, extra, opts, ctypeKnown) : ctypeAsk().then((n) => runWith(args, extra, opts, n));
  };
  const runWith = (args, extra, { timeout = 15000, cli = null, attach = null } = {}, ctype = null) => new Promise((resolve) => {
    let e = { ...base, ...(sockRootOf() || {}), ...extra, AGENT_BROWSER_JSON: '1' };
    for (const k of Object.keys(e)) if (e[k] === null) delete e[k];   // 主开发 r9757 (2): a key a call names as null is dropped (a browser started under the release's root keeps it)
    if (ctype) e = VERBS.withUtf8Ctype(e, ctype.locale, platform, { verified: ctype.verified });   // B-fbbe: the character type alone (a UTF-8 name), nothing else of the person's locale
    // lane one-browser-b1: a call on the ATTACH road (the keeper spawned Chrome; src/browser-attach.js) — `--cdp <its ws
    // url>` first, no launch key in the env, the config's own socket root: it can reach that Chrome and never start one
    if (attach && typeof attach.cdp === 'string' && attach.cdp) { const c = A.attachCall(args, e, attach); args = c.args; e = c.env; }
    // lane browser-resource-care: any call may START the daemon, and the daemon mints its ephemeral Chrome profile under
    // TMPDIR — the keeper's data/browser-env/tmp (a getter: made on first use), never the RAM-backed /tmp
    { let td = null; try { td = typeof tmpDir === 'function' ? tmpDir() : tmpDir; } catch { td = null; } if (typeof td === 'string' && td.startsWith('/')) e.TMPDIR = td; }
    if (cli && typeof cli.gone === 'string') { resolve({ ok: false, code: 'browser_cli_gone', stdout: '', stderr: '', json: null, error: `browser_cli_gone: ${cli.gone}` }); return; }
    // B-7a30: the keeper's door could not judge this browser's CLI within its bound (a disk that did not answer) — nothing runs
    if (cli && typeof cli.unconfirmed === 'string') { resolve({ ok: false, code: 'browser_cli_unconfirmed', stdout: '', stderr: '', json: null, error: `browser_cli_unconfirmed: ${cli.unconfirmed}` }); return; }
    const bin = cli && typeof cli.path === 'string' && cli.path ? cli.path : binOf();
    if (!bin) { resolve({ ok: false, code: 'ENOENT', stdout: '', stderr: '', json: null, error: 'binary_absent: the browser CLI is not installed on this machine (only the VibeSpace shim is on PATH, or nothing)' }); return; }
    // lane L r5 F1 (b): EVERY call runs in the private directory (any call may START the daemon — `open`,
    // `stream status` … — and the daemon keeps the cwd it was started in); a checkout directory is refused
    // even when injected, so the refusal is the runtime's, not the default's
    const dc = runDir(daemonCwd);
    if (!dc.ok) { resolve({ ok: false, code: dc.code, stdout: '', stderr: '', json: null, error: `${dc.code}: ${dc.error}` }); return; }
    try {
      execFileImpl(bin, args, { timeout, encoding: 'utf8', env: e, windowsHide: true, maxBuffer: 4 * 1024 * 1024, cwd: dc.dir }, (err, stdout, stderr) => { // windowsHide: lane win-run-hide-console
        let json = null;
        try { json = JSON.parse(String(stdout || '').trim().split('\n').filter(Boolean).pop() || ''); } catch { json = null; }
        resolve({ ok: !err, code: err ? (err.code || err.status || 1) : 0, stdout: String(stdout || ''), stderr: String(stderr || ''), json, error: err ? String(err.message || err) : null, killed: !!(err && err.killed), signal: (err && err.signal) || null });   // B-346d r9551 (F3): `killed` = the call ran out its bound (silence), never another refusal
      });
    } catch (e2) { resolve({ ok: false, code: 'spawn', stdout: '', stderr: '', json: null, error: String(e2 && e2.message) }); }
  });
  const nsEnv = (ns, dir, session = null) => ({ AGENT_BROWSER_SESSION: session || ns, AGENT_BROWSER_NAMESPACE: ns, ...(dir ? { AGENT_BROWSER_PROFILE: dir } : {}) });
  // P2 (§4.2): the stream server is SESSION-scoped — a lease's tab context is
  // `vs-<browserKey>` inside the profile's namespace, so the port is asked for
  // under that session name; an EPHEMERAL browser (P0, no namespace of ours)
  // is asked with the very pairs its session was spawned with (`extraEnv`).
  // Measured 0.32.0: `stream status --json` LAUNCHES the session browser when
  // none is up and answers `{data:{enabled, connected, port, screencasting}}`;
  // `stream enable` on an enabled session exits 1 with "already enabled"
  // (scripts/fixtures/browser-stream/session-0.32.0.json).
  const streamEnvOf = (ns, { dir = null, session = null, extraEnv = null } = {}) => (ns ? { ...nsEnv(ns, dir, session), ...(extraEnv || {}) } : { ...(extraEnv || {}) });
  return {
    async streamStatus(ns, opts = {}) { return run(['stream', 'status', '--json'], streamEnvOf(ns, opts), { timeout: opts.timeout || 60000, cli: opts.cli || null, attach: opts.attach || null }); },
    async streamEnable(ns, opts = {}) { return run(['stream', 'enable', '--json'], streamEnvOf(ns, opts), { timeout: opts.timeout || 60000, cli: opts.cli || null, attach: opts.attach || null }); },
    /** takeover C3: with `ns` null and `extraEnv` = a MANAGED EPHEMERAL
     *  browser's spawn pairs, the question is asked under exactly those (the
     *  socket dir / config the session's own commands see) — never a guess. */
    async info(ns, { dir = null, extraEnv = null, cli = null, attach = null } = {}) {
      const r = await run(['session', 'info', '--json'], streamEnvOf(ns, { dir, extraEnv }), { cli, attach });
      const d = r.json && r.json.data && typeof r.json.data === 'object' ? r.json.data : null;
      return { ok: r.ok && !!d, active: !!(d && d.active), pid: d && Number.isInteger(d.pid) ? d.pid : null, socketDir: d && d.socketDir ? String(d.socketDir) : null, version: d && d.version ? String(d.version) : null, raw: r,
        ...(d && d.runtime && typeof d.runtime.browserLaunched === 'boolean' ? { browser: d.runtime.browserLaunched } : {}),   // row B-a756: the driver's own word on whether it has a browser (it answers this only between two commands, so a start on its way never reads as none)
        ...(d && Object.prototype.hasOwnProperty.call(d, 'runtime') && !d.runtime ? { silent: true } : {}) };   // row B-5a6d: its session says «active» by the number in a file, and the driver itself did not answer (servingPort's own reading)
    },
    /** P4 second half (§7.5): `extraEnv` = the VENDOR'S OWN key names for a
     *  key-bearing provider — they exist in THIS child's environment and in no
     *  other (never argv, never a log line); `argvPrefix` = the provider's
     *  launch flags before `open` (`-p <name>` / `--executable-path` +
     *  `--args --fingerprint=<seed>`, src/browser-switch.js launchArgsFor). */
    async launch(ns, { dir, idleMs = 0, headed = null, url = 'about:blank', timeout = B.START_BOUND_MS, extraEnv = null, argvPrefix = null, cli = null } = {}) {
      const extra = { ...(ns ? nsEnv(ns, dir) : {}), ...(extraEnv || {}), AGENT_BROWSER_IDLE_TIMEOUT_MS: String(Math.max(0, Number(idleMs) || 0)) };
      if (headed === true) extra.AGENT_BROWSER_HEADED = '1';
      if (headed === false) extra.AGENT_BROWSER_HEADED = '0';
      return run([...(Array.isArray(argvPrefix) ? argvPrefix.map(String) : []), 'open', url], extra, { timeout, cli });
    },
    async cdpUrl(ns, { dir = null, extraEnv = null, cli = null } = {}) {
      const r = await run(['get', 'cdp-url'], { ...nsEnv(ns, dir), ...(extraEnv || {}) }, { cli });
      const d = r.json && r.json.data;
      const url = typeof d === 'string' ? d : (d && typeof d === 'object' ? (d.url || d.cdpUrl || d.value || null) : null) || (r.ok ? r.stdout.trim().split('\n').pop() : null);
      return { ok: r.ok && !!url && /^(ws|http)s?:\/\//.test(String(url)), url: url ? String(url) : null, raw: r };
    },
    async closeAll(ns, { dir = null, timeout = 20000, extraEnv = null, cli = null, attach = null } = {}) { return run(['close', '--all'], streamEnvOf(ns, { dir, extraEnv }), { timeout, cli, attach }); },
    /** P3 (§4.3): ONE upstream command under a lease's session (`confirm <id>` /
     *  `deny <id>`) — the profile's namespace + the lease's own session name,
     *  or the ephemeral browser's spawn pairs (`extraEnv`, no namespace of ours). */
    async exec(ns, argv, { dir = null, session = null, extraEnv = null, timeout = 15000, cli = null, attach = null } = {}) { return run(Array.isArray(argv) ? argv : [String(argv)], streamEnvOf(ns, { dir, session, extraEnv }), { timeout, cli, attach }); },
    /** The stream port for ONE session inside a namespace (or, with `ns` null
     *  and `extraEnv`, for an ephemeral browser): status → enable if disabled
     *  → status again. Never throws: `{ok, port, error}`. */
    async streamPort(ns, opts = {}) {
      const S = require('./browser-stream.js');
      const st0 = await this.streamStatus(ns, opts);
      if (st0 && (st0.code === 'browser_cli_gone' || st0.code === 'browser_cli_unconfirmed')) return { ok: false, port: null, code: st0.code, error: st0.error }; // verify r2 (H1): said by name (B-7a30: the door's «unconfirmed» too)
      const first = S.parseStreamStatus(st0.json);
      let plan = S.streamPlan(first);
      if (plan.step === 'enable') {
        const en = S.parseStreamStatus((await this.streamEnable(ns, opts)).json);
        if (!en.ok) return { ok: false, port: null, error: en.error || 'stream enable failed' };
        plan = S.streamPlan(S.parseStreamStatus((await this.streamStatus(ns, opts)).json));
      }
      if (plan.step !== 'ready') return { ok: false, port: null, error: plan.why || 'no stream port' };
      return { ok: true, port: plan.port, error: null };
    },
    /** 主开发 r15416 (b): THE PORT OF THE DRIVER THAT ALREADY SERVES A SESSION — a read that never starts and never replaces one.
     *  `stream status` (streamPort above) is a COMMAND: the CLI first makes sure of a driver, and where the session's socket does not
     *  answer, or the driver there is of another version or another launch view, it ends what stands and starts one (connection.rs
     *  ensure_daemon, read in 0.38.2). `session info` never does: it reads the session's pid file and asks only a driver that runs. So
     *  this makes that ONE call, and only where the driver ANSWERED it (`runtime`) reads the port that driver wrote beside its socket
     *  when its stream opened (`<socketDir>/<session>.stream` — 0.32.0, 0.38.1 and 0.38.2). No second call on any answer. Never throws. */
    async servingPort(ns, opts = {}) {
      const no = (code, error) => ({ ok: false, port: null, code, error });
      const r = await run(['session', 'info', '--json'], streamEnvOf(ns, opts), { timeout: opts.timeout || 15000, cli: opts.cli || null, attach: opts.attach || null });
      const d = r.json && r.json.data && typeof r.json.data === 'object' ? r.json.data : null;
      if (!d) return no(r.code === 'browser_cli_gone' || r.code === 'browser_cli_unconfirmed' ? r.code : 'driver_unasked', 'the session could not be asked which driver serves it');
      if (!d.active || (Object.prototype.hasOwnProperty.call(d, 'runtime') && !d.runtime)) return no('driver_silent', d.active ? 'the session\'s driver does not answer' : 'no driver runs for this session');
      const name = String(d.session || opts.session || ns || ''), dir = String(d.socketDir || '');
      if (!/^[\w.-]{1,200}$/.test(name) || !path.isAbsolute(dir)) return no('driver_unasked', 'the session\'s driver names no folder of its own');
      let port = 0; try { port = Number(String(await fs.promises.readFile(path.join(dir, `${name}.stream`), 'utf8')).trim()); } catch { port = 0; }
      return Number.isInteger(port) && port > 0 && port < 65536 ? { ok: true, port, error: null } : no('driver_no_stream', 'the session\'s driver has written no stream port');
    },
    cmd,
  };
}

/**
 * LANE HEADLESS-FALLBACK (2026-09-28) — THE DISPLAY THIS MACHINE HAS, NOW. Asked WHERE THE BROWSER RUNS at every
 * launch (the keeper for device #0, the `browser-serve` op inside a paired machine's daemon): a display can appear or
 * vanish between two launches — the owner logging in must take effect on the next one, with no restart. It looks at
 * exactly the paths the PURE rule names (browser-display.js `displayCandidates`: the runtime dir's `wayland-N`
 * entries, the socket WAYLAND_DISPLAY names, DISPLAY's X socket + its abstract twin), stats each and CONNECTS to every
 * socket (bounded — a socket file a dead compositor left behind is not a display), then hands the findings to
 * `displayVerdict`. Async, never throws, never on a timer: ~1 readdir + a few connects per LAUNCH. It also answers
 * `xvfb` — an executable `Xvfb` on the env's PATH (the CLI starts its OWN invisible Xvfb there for a headed launch with
 * no display: the hidden-window rung).
 */
async function probeDisplay({ env = process.env, x11Dir = undefined, connectMs = 400, fsp = require('fs').promises, netImpl = require('net'), vncDisplay = null } = {}) {
  const D = require('./browser-display.js');
  const runtimeDir = D.runtimeDirOf(env);
  const xdir = x11Dir || D.X11_DIR;
  let listing = [];
  if (runtimeDir) { try { listing = await fsp.readdir(runtimeDir); } catch { listing = []; } }
  const connects = (p) => new Promise((resolve) => {
    let done = false, sock = null;
    const fin = (v) => { if (done) return; done = true; clearTimeout(tm); try { sock && sock.destroy(); } catch { /* gone */ } resolve(v); };
    const tm = setTimeout(() => fin(false), Math.max(50, Number(connectMs) || 400));
    try { sock = netImpl.createConnection({ path: p.startsWith('@') ? '\0' + p.slice(1) : p }); sock.once('connect', () => fin(true)); sock.once('error', () => fin(false)); } catch { fin(false); }
  });
  const entries = await Promise.all(D.displayCandidates({ env, runtimeDir, listing, x11Dir: xdir, vncDisplay }).map(async (p) => { // B-d635: + VibeSpace's VNC desktop (src/vnc.js's default)
    if (p.startsWith('@')) return { path: p, type: 'socket', alive: await connects(p) }; // abstract (Linux): nothing to stat
    let st = null;
    try { st = await fsp.stat(p); } catch { return { path: p, type: 'missing', alive: false }; }
    if (!st.isSocket()) return { path: p, type: 'other', alive: false };
    return { path: p, type: 'socket', alive: await connects(p) };
  }));
  // the hidden-window rung's other fact: an Xvfb on the PATH the browser launches with (the CLI starts its own there)
  let xvfb = false;
  for (const d of String((env && env.PATH) || '').split(':').filter((x) => x.startsWith('/'))) {
    try { await fsp.access(require('path').join(d, 'Xvfb'), require('fs').constants.X_OK); xvfb = true; break; } catch { /* not here */ }
  }
  return D.displayVerdict({ env, runtimeDir, entries, x11Dir: xdir, xvfb, vncDisplay });
}

/** lane browser-tmpdir-socket-length: THE daemon TMPDIR, made — B.browserTmpDir's verdict on this machine (the short
 *  root's file system read off /proc/self/mountinfo), made 0700; a per-uid name in a shared /var/tmp must be OURS (lstat:
 *  a directory owned by this uid, never a symlink) or it is refused. The why said once (callers memoize). null = the CLI
 *  keeps its own TMPDIR. */
function makeBrowserTmpDir({ dataDir, log = null, mountinfo = null, shortBase = undefined } = {}) {
  const uid = typeof process.getuid === 'function' ? process.getuid() : null;
  let mi = mountinfo;
  if (mi == null) { try { mi = fs.readFileSync('/proc/self/mountinfo', 'utf8'); } catch { mi = ''; } }
  const sb = shortBase || B.BROWSER_TMP_SHORT_BASE;
  const mnt = require('./fd-budget.js').mountOf(sb, mi);
  const v = B.browserTmpDir({ dataDir, uid, shortBase: sb, shortFsType: mnt ? mnt.fstype : null, fallback: require('os').tmpdir() });
  const say = (lvl, line) => { try { (log && (log[lvl] || log.log))?.call(log, line); } catch { } };
  if (!v.dir) { say('warn', `[browser] daemon TMPDIR: ${v.why}`); return null; }
  try {
    if (v.short) {
      const own = path.dirname(v.dir);
      fs.mkdirSync(own, { recursive: true, mode: 0o700 });
      const st = fs.lstatSync(own);
      if (!st.isDirectory() || (uid != null && st.uid !== uid)) throw new Error(`${own} is not this user's own directory`);
      if ((st.mode & 0o777) !== 0o700) fs.chmodSync(own, 0o700);
    }
    fs.mkdirSync(v.dir, { recursive: true, mode: 0o700 });
  } catch (e) { say('warn', `[browser] daemon TMPDIR ${v.dir} could not be made (${e.message}) — the CLI keeps its own`); return null; }
  if (v.why) say(/RAM/.test(v.why) ? 'warn' : 'log', `[browser] browser TMPDIR = ${v.dir} (${v.why})`);
  return v.dir;
}

module.exports = { makeBrowserTmpDir, pidThere, daemonRows, driverTies, whoServes /* 主开发 r15887 */, versionFromProbe, probeWhy, PROBE_TIMEOUT_MS, PROBE_RETRY_MS, cliPinReader, createBrowserFacts, binaryResolver, sanitizeProbeEnv, VERSION_TTL_MS, createBrowserRuntime, pidAlive, procStart, sameProcess, treeUsage,
  // lane headless-fallback: the display this machine has now (probed at every launch where the browser runs)
  probeDisplay,
  // lane H verify r2 (M1): the browser a daemon launched, and who holds a profile directory's lock
  procCmdline, cmdlineOffLoop, procEnvOf, procPpid, isBrowserDaemon, readSingletonLock, readDevToolsPort, lockHolderFacts, browserOfDaemon,
  SINGLETON_FILES, removeSingletonFiles, singletonLeft, // lane profile-lock-roll: the takeover of a stale previous-host lock (symlinks only) + its post-check (verify r1 F5)
  // lane H verify r3: argv[0] of either cmdline form; does this machine read starttimes (LOW 3)
  argv0Of, startsReadable,
  // lane browser-resume verify F1: the one directory identity (realpath) every registration / deletion guard asks
  existingRealDir, dirIdentity, sameRealDir,
  // lane H verify r4: a process's ancestors (a wrapper between daemon and Chrome), every browser carrying a launch mark
  ancestorsOf, markedBrowsers, keeperMarkedBrowsers,
  // lane H verify r5: the directory's launch stamp (did a browser come up on it during a launch)
  dirLaunchStamp, launchStampMoved,
  // lane L r5 F1 (b): the directory every daemon launch runs in (never the checkout)
  CHECKOUT, runDir };
