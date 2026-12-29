'use strict';
/**
 * proc-identity — A PID IS NEVER AN IDENTITY (B-1cc6, lane pid-identity-census).
 *
 * This box's pid_max is 4 194 304 and its pids wrapped ≥ 3 times between the
 * 09-17 boot and 2026-10 (about once a day under the gate's churn); a fleet
 * pod's pid_max is smaller. A pid recorded hours ago can name a STRANGER by the
 * time it is signalled: `process.kill(pid)` on a recycled pid kills someone
 * else's process, and `kill -0` reads "alive" for a dead one (a zombie answers
 * kill -0 / tail --pid too). So every signal to a RECORDED pid goes through
 * here and proves the record first:
 *
 *   identity = { pid, starttime, bootId }   starttime = /proc/<pid>/stat field 22
 *                                           (clock ticks since boot, counted from
 *                                           the LAST ')' — comm may hold ") ");
 *                                           bootId = /proc/sys/kernel/random/boot_id
 *   no /proc (macOS)  → { pid, starttime: null, lstart, bootId: '' }   (`ps -o lstart=`)
 *
 * Verdicts (judge): same | zombie | pid-recycled | gone | unknown-identity | unknown.
 *   · a record WITHOUT a starttime (an older build wrote it) is `unknown-identity`:
 *     never signalled, REPORTED once — "a process this build cannot prove is ours";
 *   · a verdict that cannot be reached (no /proc and no ps) is a SAID `unknown`,
 *     never "alive" (the S9 round-11 lesson).
 * A pid this process spawned and still holds the ChildProcess handle for needs
 * none of this — the handle IS the identity (`child.kill`, or `child.pid` read
 * from the handle in the same tick). A pid read back from disk never is.
 *
 * SHARED: node builtins only (the agentd bundle carries it to paired machines).
 */
const fs = require('fs');
const { spawnSync, execFile } = require('child_process');
const i18nKey = (k) => k; // the extraction marker scripts/i18n-extract.mjs reads (zh/ja: src/lib/i18n-zh.js / i18n-ja.js)

const PROC_ROOT = '/proc';
const UNPROVABLE = 'a process this build cannot prove is ours — restart it to re-record';

// B-8e39 (主开发 r11620 (3)): a SUITE's stand-in process root for every read of this module that names none (setProcRoot: a machine with
// no /proc on a Linux box — the judge and every reader of a job's run take it, their lines unchanged); null in a hub
let _procRootSeam = null;
const rootOf = (opts) => (opts && opts.procRoot) || _procRootSeam || PROC_ROOT;
function setProcRoot(dir) { _procRootSeam = dir || null; }
const pidOk = (pid) => Number.isInteger(Number(pid)) && Number(pid) > 1;

/** A PROCESS THAT HAS ENDED HAS ONE STATE HERE (主开发 r19368): 'Z'. The kernel shows two under its number: Z (its parent has not collected it yet) and X (collected, its entry on the way out: seen for a
 *  quarter of a second at a load of 50; `x` on an older kernel), and signal 0 is answered for both. Whoever asked «does it live» compared with Z alone, and took the second for a program that runs: «still
 *  running», «survived SIGKILL», a schedule's run left out. The kernel's table alone: in macOS' own `ps` an X beside the state is a process that is traced, and one that is traced lives */
const endedIsZ = (state) => (state === 'X' || state === 'x' ? 'Z' : state);
/** HAS IT ENDED, THOUGH ITS NUMBER STILL ANSWERS (主开发 r19368, its second part)? Signal 0 is answered for a process that runs nothing any more until somebody collects it, and nobody may ever: left by its
 *  parent it falls to the first process of its machine, in a container often a program that collects nobody. Whoever asked by the number alone said «still running» of it for good. `endedRow` answers by the fields
 *  of its line (statRest's), `hasEnded` by its number; false where the table cannot be read (a Mac has none: there its number alone answers, as before). ONE Z STILL RUNS: its first thread ended while others
 *  go on (num_threads, field 20, above one); X never does */
const endedRow = (r) => !!r && endedIsZ(r[0]) === 'Z' && !(r[0] === 'Z' && Number(r[17]) > 1);
const hasEnded = (pid, opts) => endedRow(statRest(pid, opts));
/** …and in sh, `vs_ended <pid>`: no program is started for one that lives; the file's last line is asked, for a program's name may hold a line's end */
const ENDED_SH = `vs_ended() { vs_e=; [ -r "/proc/$1/stat" ] && while IFS= read -r vs_l; do vs_e=$vs_l; done 2>/dev/null < "/proc/$1/stat"; vs_e=\${vs_e##*) }; case "$vs_e" in [Xx]' '*) return 0 ;; Z' '*) [ ! "$(printf '%s\\n' "$vs_e" | cut -d' ' -f18)" -gt 1 ] ;; *) return 1 ;; esac; }`;
/** The fields after comm (rest[0] = state, field 3; rest[19] = starttime, field 22), or null. */
function statRest(pid, opts) {
  if (!pidOk(pid)) return null;
  try {
    const s = fs.readFileSync(`${rootOf(opts)}/${Number(pid)}/stat`, 'utf8');
    const r = s.slice(s.lastIndexOf(')') + 2).split(' '); r[0] = endedIsZ(r[0]);
    return r;
  } catch { return null; }
}
/** Does this machine read process identities from a procfs at all? */
function hasProc(opts) {
  const root = rootOf(opts);
  return fs.existsSync(`${root}/self/stat`) || fs.existsSync(`${root}/sys/kernel/random/boot_id`);
}
let _bootId = null;
function bootIdOf(opts) {
  if (rootOf(opts) === PROC_ROOT && _bootId != null) return _bootId;
  let v = '';
  try { v = fs.readFileSync(`${rootOf(opts)}/sys/kernel/random/boot_id`, 'utf8').trim(); } catch { }
  if (rootOf(opts) === PROC_ROOT) _bootId = v;
  return v;
}
/** /proc/<pid>/stat field 22 as a Number, or null (gone / no /proc / unreadable). */
function starttimeOf(pid, opts) {
  const r = statRest(pid, opts);
  const v = r ? Number(r[19]) : NaN;
  return Number.isFinite(v) && r[19] !== '' ? v : null;
}
/** /proc/<pid>/stat field 3 ('R', 'S', 'Z' …) or null. */
function stateOf(pid, opts) { const r = statRest(pid, opts); return r ? r[0] : null; }
/** r11921 (S1): a process's PROGRAM NAME (its stat line's comm, between the first «(» and the last «)») — null when unread */
function commOf(pid, opts) { if (!pidOk(pid)) return null; try { const s = fs.readFileSync(`${rootOf(opts)}/${Number(pid)}/stat`, 'utf8'); const a = s.indexOf('('), b = s.lastIndexOf(')'); return a >= 0 && b > a ? s.slice(a + 1, b) : null; } catch { return null; } }
/** B-2c5c: /proc/<pid>/stat field 5 (its process group) or null — the same one read */
function pgidOf(pid, opts) { const r = statRest(pid, opts); return r && Number(r[2]) > 0 ? Number(r[2]) : null; }
/** B-2c5c (主开发 02:46Z): /proc/<pid>/stat field 4 (its parent) or null — the same one read */
function ppidOf(pid, opts) { const r = statRest(pid, opts); return r && Number(r[1]) > 0 ? Number(r[1]) : null; }
/** B-91aa (met at 2.369.412's second checkpoint: src/mounts.js keeps no /proc read of its own — B-e783's law): ONE process's
 *  [state, starttime] from the same one read, SYNC (a libuv pool thread may be held by the very mount a probe watches) —
 *  null when it is gone (ENOENT / ESRCH), undefined when /proc cannot be read (never «gone» on an unreadable /proc). */
function statOf(pid, opts) {
  if (!pidOk(pid)) return null;
  try { const s = fs.readFileSync(`${rootOf(opts)}/${Number(pid)}/stat`, 'utf8'); const f = s.slice(s.lastIndexOf(')') + 2).split(' '); return [endedIsZ(f[0]), f[19]]; }
  catch (e) { return e && (e.code === 'ENOENT' || e.code === 'ESRCH') ? null : undefined; }
}
/** The no-/proc rung: `ps -o stat= -o lstart= -p <pid>` → { ran, state, lstart } (lstart null = no such pid). */
/** 主开发 r13946: THE ONE BOUNDED SYNCHRONOUS `ps` OF THE JUDGE's ROAD where there is no process file system — psOf's read of one number
 *  and the act's one listing (actListing) share it: one place for its bound and its SIGKILL (r12907 K5). Never on a procfs (r1363 (B)) */
function psSync(args, { own = false, opts } = {}) {
  if (hasProc(opts)) return null;   // off a procfs alone: every caller reaches it there only (identityOf, judge, readOnce)
  return spawnSync('ps', args, { encoding: 'utf8', timeout: 3000, killSignal: 'SIGKILL', maxBuffer: 8 * 1024 * 1024, env: own ? psOwnEnv() : psBirthEnv() });   // r12907 K5: it ends at its bound for good (a signal it cannot ignore)
}
function psOf(pid, opts, ownEnv) {   // ownEnv: read the release's way (this reader's own locale and zone) — an older 'p' record (r6855)
  if (opts && typeof opts.ps === 'function') return opts.ps(Number(pid));
  const r = psSync(['-o', 'stat=', '-o', 'lstart=', '-p', String(Number(pid))], { own: ownEnv, opts });   // 主开发 r13946: the shared site   // r12907 K5: the act's one read ends at its bound for good (a signal it cannot ignore)   // B-0bd4 U1 (L-mac): the C locale and UTC (an older 'p' record: the release's way)
  if (!r || r.error) return { ran: false, state: null, lstart: null };
  const out = String(r.stdout || '').trim();
  if (!out) return { ran: true, state: null, lstart: null };
  const sp = out.indexOf(' ');
  return { ran: true, state: out.slice(0, sp), lstart: out.slice(sp + 1).trim().replace(/\s+/g, ' ') };
}
/** 主开发 r12779 t2 (row B-8e39's follow F-B): THE ONE FORM of a start text read in the C locale and UTC (`ps -o lstart=`, whitespace
 *  folded): «Tue Dec 15 23:01:05 2026». A text of any other shape (another listing program first on a PATH, another locale) is NOT
 *  READ — never compared, never «another process». The wrapper holds the same pattern inline (its copy is pinned equal by a leg) */
const LSTART_FORM = /^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2} \d\d:\d\d:\d\d \d{4}$/;
const lstartOk = (t) => LSTART_FORM.test(String(t || '').trim().replace(/\s+/g, ' '));
/** 主开发 r12779 F-B (M-B): THE JUDGE's READER FROM ONE ANSWERED LISTING (rows: processListing's Map) — a recorded number's row read as
 *  `ps -p` reads it (its state, its start), a number the listing does not hold: none. The judge reads the rows of recorded numbers only */
function fromListing(rows) {
  return { ps: (pid) => { const r = rows.get(Number(pid)); return r ? { ran: true, state: r.stat, lstart: String(r.lstart).trim().replace(/\s+/g, ' ') } : { ran: true, state: null, lstart: null }; } };
}
/** 主开发 r12779 F-B B3 (r13812: now one whole listing, actListing — the same answer for the recorded process, its row or none): AN ACT's ONE READ — the recorded identity's process read ONCE now (its record's way: an older 'p' text in this
 *  reader's own locale and zone), handed to the act's judge AND its signal alike (opts.ps): one bounded read right before the signal */
function readOnce(identity, opts) { if (hasProc(opts)) return {}; const rows = actListing(!!identity && identity.lform === 'p', opts); return rows ? { ...fromListing(rows), rows } : { ps: () => ({ ran: false, state: null, lstart: null }), rows: null }; }   // 主开发 r13812: ONE listing an act (its rows: the hub's chain and group, r13809)   // on a procfs: nothing handed (the judge's own reads, as before)
/** B-8e39 (主开发 r11620 (3) / r11752 M1): CAN THIS MACHINE SAY WHEN A PROCESS STARTED? — the hub's ONE probe, kept for its boot. A procfs
 *  answers at once, with no exec (the Linux road: nothing changes there) → { ok: true, how: 'proc' }, else null (the probe is owed). */
function startReadableNow(opts) { return hasProc(opts) ? { ok: true, how: 'proc' } : null; }
const START_PROBE_MS = 3000;
/** …and where there is no procfs, the listing B-0bd4 U1 recorded for that road (`ps -o stat= -o lstart=` of the hub's OWN pid, in the C
 *  locale and UTC) read by a CHILD with a bound — never a synchronous exec on the loop. A listing that fails, answers nothing or hangs
 *  past its bound is «not read»: asked twice more, 10 ms apart, then { ok: false } (the start text cannot be read here) */
function startReadable(opts = {}) {
  const now0 = startReadableNow(opts);
  if (now0) return Promise.resolve(now0);
  const bound = Number(opts.probeMs) > 0 ? Number(opts.probeMs) : START_PROBE_MS;
  const once = () => new Promise((res) => {
    try {
      execFile('ps', ['-o', 'stat=', '-o', 'lstart=', '-p', String(process.pid)], { encoding: 'utf8', timeout: bound, env: psBirthEnv() }, (err, stdout) => {
        const out = String(stdout || '').trim(), sp = out.indexOf(' ');
        if (!err && sp > 0 && lstartOk(out.slice(sp + 1))) res({ ok: true, how: 'ps' });   // r12779 t2: the one form, else «not read»
        // r12779 t3: ANSWERED (the listing ran to its end — no start text in the one form, an exit of its own — or there is no listing
        // program) is a «no» kept for the engine's life; a FAILURE (cut by its bound or a signal, a start that failed otherwise) is not
        else if (!err) res({ ok: false, answered: true, how: 'ps', why: out ? 'its start text is not in the one form' : 'it answered nothing' });
        else if (err.code === 'ENOENT' || (typeof err.code === 'number' && !err.killed && !err.signal)) res({ ok: false, answered: true, how: 'ps', why: err.code === 'ENOENT' ? 'no ps program' : `it ended ${err.code}` });
        else res({ ok: false, how: 'ps', why: err.killed ? 'no answer within its bound' : String(err.signal || err.code || 'it failed') });
      });
    } catch (e) { res({ ok: false, how: 'ps', why: String((e && e.code) || 'it could not start') }); }
  });
  return (async () => {
    let last = null;
    for (let i = 0; i < 3; i++) { last = await once(); if (last.ok) return last; if (i < 2) await new Promise((r) => setTimeout(r, 10)); }
    return last;
  })();
}

// B-0bd4 U0 (主开发 r6722 / r6725 — the coordinator's reading on a real Windows build 26300: no wmic; Get-Process answers a process's
// own creation time to 100 ns, the CIM road the SAME process two ticks lower): A WINDOWS MACHINE HAS NO /proc AND NO ps, so it had NO
// birth reader — every record a Windows agent wrote was birthless, and its own kill (B-1cc6) never signalled one: a Windows device's
// conversation was never stopped by that road, said only in the agent's log. THE ONE ROAD, at the spawn AND at the signal (never one of
// each): `Get-Process -Id <pid>` StartTime as a FILETIME (UTC, 100 ns) — token 'w' + its digits. A fresh powershell costs about half a
// second (measured 478 ms): read ONCE at a spawn and ONCE at a signal, never in a loop or a poll (liveness polls stay on `kill 0`).
const WIN_BIRTH_MS = 8000;
const isWin = (opts) => ((opts && opts.platform) || process.platform) === 'win32';
/** One read of a Windows process's birth → { ran, filetime: '<digits>' | null, gone }. `opts.winBirth(pid)` stands in for suites;
 *  `opts.run` for spawnSync (a suite reads the command and feeds the answer). Anything but digits or 'gone' is NOT READ (never «gone»). */
// r6796 (3): the program by the SYSTEM ROOT's own path (on Windows a bare name is found in the agent's working folder FIRST);
// the bare name only where the system names no root
function powershellPath(env) {
  const root = env && (env.SystemRoot || env.SYSTEMROOT);
  if (!root) return 'powershell.exe';
  // r6859 (1): a root that is not an ABSOLUTE path (a bare word, separators only) is not trusted — null: no program is started
  const r = String(root).replace(/[\\/]+$/, '');
  return /^[A-Za-z]:(?:[\\/]|$)/.test(r) || /^\\\\[^\\/]+[\\/][^\\/]+/.test(r) ? r + '\\System32\\WindowsPowerShell\\v1.0\\powershell.exe' : null;   // builtins only (fs, child_process): no path module here
}
// r6796 (4): only a PLAIN integer reaches a run ('0x10', '1e3', '12; calc', -5, 1.5 never do)
const plainPid = (pid) => /^[1-9][0-9]*$/.test(String(pid)) && Number(pid) > 1;
function winBirthOf(pid, opts) {
  if (!plainPid(pid)) return { ran: false, filetime: null, gone: false };   // r6859 (2): a damaged pid is NOT READ, never «gone»
  if (opts && typeof opts.winBirth === 'function') return opts.winBirth(Number(pid));
  const cmd = `$p = Get-Process -Id ${Number(pid)} -ErrorAction SilentlyContinue; if ($p) { $p.StartTime.ToFileTimeUtc() } else { 'gone' }`;
  const prog = powershellPath((opts && opts.env) || process.env);
  if (!prog) return { ran: false, filetime: null, gone: false };   // r6859 (1): an untrusted system root — no program started, not read
  const r = ((opts && opts.run) || spawnSync)(prog, ['-NoProfile', '-NonInteractive', '-Command', cmd], { encoding: 'utf8', timeout: WIN_BIRTH_MS, windowsHide: true });
  if (r.error || r.status !== 0) return { ran: false, filetime: null, gone: false };
  const out = String(r.stdout || '').trim();
  if (out === 'gone') return { ran: true, filetime: null, gone: true };
  return /^\d{12,20}$/.test(out) ? { ran: true, filetime: out, gone: false } : { ran: false, filetime: null, gone: false };
}
/** B-0bd4 U1: the WRITER's birth read → { token, unread } — Windows: winBirthOf (a powershell that did not answer = unread); elsewhere
 *  startTokenOf. A writer records `token`, and where it is '' because the kernel could not be read NOW, says so (`birth: 'unread'`). */
function birthOf(pid, opts) {
  if (!isWin(opts)) return startTokenOf(pid);
  const b = winBirthOf(pid, opts);
  return { token: b.filetime ? 'w' + b.filetime : '', unread: !b.ran };
}
/** The BIRTH a writer records at the spawn and a signal proves — Windows: 'w' + FILETIME (one read); elsewhere startToken's. */
function birthToken(pid, opts) {
  if (!isWin(opts)) return startToken(pid);
  const b = winBirthOf(pid, opts);
  return b.filetime ? 'w' + b.filetime : '';
}

/** {pid, starttime, bootId} of a LIVE pid now (record it at spawn), or null. */
function identityOf(pid, opts) {
  if (!pidOk(pid)) return null;
  if (isWin(opts)) { const b = winBirthOf(pid, opts); return b.filetime ? { pid: Number(pid), starttime: null, filetime: b.filetime, bootId: '' } : null; }   // B-0bd4 U0
  if (hasProc(opts)) {
    const starttime = starttimeOf(pid, opts);
    return starttime == null ? null : { pid: Number(pid), starttime, bootId: bootIdOf(opts) };
  }
  const p = psOf(pid, opts);
  return p.lstart ? { pid: Number(pid), starttime: null, lstart: p.lstart, lform: 'u', bootId: '' } : null;   // B-0bd4 U1: read in the C locale and UTC
}

/** The verdict on a recorded identity: { verdict, cur } — see the header. */
function judge(identity, opts) {
  const rec = identity || {};
  if (!pidOk(rec.pid)) return { verdict: 'unknown-identity', cur: null };
  if (rec.filetime) {   // B-0bd4 U0: a Windows birth, read again by the SAME road (one read at the signal)
    const b = winBirthOf(rec.pid, opts);
    if (!b.ran) return { verdict: 'unknown', cur: null };
    if (b.gone || !b.filetime) return { verdict: 'gone', cur: null };
    return b.filetime === String(rec.filetime) ? { verdict: 'same', cur: b.filetime } : { verdict: 'pid-recycled', cur: b.filetime };
  }
  if (hasProc(opts)) {
    if (rec.starttime == null || rec.starttime === '' || !Number.isFinite(Number(rec.starttime))) return { verdict: 'unknown-identity', cur: null };
    const boot = bootIdOf(opts);
    if (rec.bootId && boot && rec.bootId !== boot) return { verdict: 'gone', cur: null }; // the box rebooted: that process is gone
    // B-0bd4 U1 cure (主开发 r6991, the skeptic's should): the reader's own split — gone ONLY when /proc has no such pid (ENOENT /
    // ESRCH); a refused or failed read (a full file table) or a line not understood is unknown, never gone (a record is never cleared on it)
    const r = statOf(rec.pid, opts);
    if (r === null) return { verdict: 'gone', cur: null };
    const cur = r && r[1] !== '' && r[1] != null ? Number(r[1]) : NaN;
    if (!Number.isFinite(cur)) return { verdict: 'unknown', cur: null };
    if (cur !== Number(rec.starttime)) return { verdict: 'pid-recycled', cur };
    return { verdict: r[0] === 'Z' ? 'zombie' : 'same', cur };
  }
  if (!rec.lstart) return { verdict: rec.starttime == null ? 'unknown-identity' : 'unknown', cur: null };
  const p = psOf(rec.pid, opts, rec.lform === 'p');   // B-0bd4 U1 (r6855): an earlier release's text read again ITS way
  if (!p.ran) return { verdict: 'unknown', cur: null };
  if (!p.lstart) return { verdict: 'gone', cur: null };
  // B-0bd4 U1 (L-mac): only a text read the same way (the C locale and UTC: lform 'u') can name ANOTHER process; any other text
  // (an older 'p' record, read in its writer's locale and zone) cannot be compared — unknown, never pid-recycled
  if (p.lstart !== String(rec.lstart).replace(/\s+/g, ' ')) return { verdict: rec.lform === 'u' ? 'pid-recycled' : 'unknown', cur: p.lstart };
  return { verdict: /^Z/.test(p.state || '') ? 'zombie' : 'same', cur: p.lstart };
}

/** Is `pid` still the process `identity` recorded (a zombie still is — it is just not alive)? */
function sameProcess(pid, identity, opts) {
  const v = judge({ ...(identity || {}), pid }, opts).verdict;
  return v === 'same' || v === 'zombie';
}
/** true = that very process runs · false = gone / recycled / a zombie · null = cannot be proven either way. */
function aliveIdentity(identity, opts) {
  const v = judge(identity, opts).verdict;
  if (v === 'same') return true;
  return v === 'unknown' || v === 'unknown-identity' ? null : false;
}

const _reported = new Set();
/** ONE line per (why, pid, start) — the journal hears a refusal once, not every tick. */
function reportOnce(why, identity, opts, cur) {
  const rec = identity || {};
  const born = rec.starttime != null ? rec.starttime : rec.lstart || rec.filetime || '';   // B-0bd4 U0: a Windows birth too
  const key = `${why}:${rec.pid}:${born}`;
  if (_reported.has(key)) return null;
  _reported.add(key);
  const what = (opts && opts.what) || 'a recorded process';
  const refusal = why === 'pid-recycled'
    ? `[proc-identity] pid ${rec.pid} (${what}) now names ANOTHER process (start ${cur} ≠ recorded ${born}) — pid-recycled, not signalled`
    : `[proc-identity] pid ${rec.pid} (${what}): ${UNPROVABLE} — not signalled`;
  const say = (opts && opts.say) || ((l) => console.warn(l));
  try { say(refusal); } catch { }
  return refusal;
}

/**
 * Signal the RECORDED process — only when judge() says it is still that very
 * process. → { ok: true, target } | { ok: false, why: 'pid-recycled' | 'gone' |
 * 'unknown-identity' | 'unknown' | 'not-ours' }. opts.group: the process group
 * first (-pid), its leader alone when it leads none. opts.kill: injectable.
 */
function signalIdentity(identity, signal, opts = {}) {
  const { verdict, cur } = judge(identity, opts);
  if (verdict !== 'same') {
    const why = verdict === 'zombie' ? 'gone' : verdict;
    if (why === 'pid-recycled' || why === 'unknown-identity' || why === 'unknown') reportOnce(why, identity, opts, cur);
    return { ok: false, why };
  }
  const kill = opts.kill || ((p, s) => process.kill(p, s));
  const pid = Number(identity.pid);
  const one = (target) => { try { kill(target, signal); return { ok: true, target }; } catch (e) { return { ok: false, why: e && e.code === 'EPERM' ? 'not-ours' : 'gone' }; } };
  if (opts.group) { const g = one(-pid); if (g.ok || opts.groupOnly) return g; }   // 主开发 r12417 R4: groupOnly — a word written for the group is never followed by its leader alone
  return one(pid);
}

/**
 * THE PROCESSES OF A RECORDED RUN (lane jobs-memory-bound, acceptance round 6) — a FRESH /proc scan, never a list read back:
 * every process of process group `pgid` (0: none), of session `sid` (0: none; 主开发 r12296), or carrying `mark` (NAME=value) in its environ — a process that left the
 * group (setsid) still carries what it inherited — started at or after `since` (field 22), not a zombie, never this process.
 * Identities ({pid, starttime, bootId}), proven again by signalIdentity at the act. [] where there is no /proc.
 * Round 7: BOUNDED by rows AND time (the caller's thread is the hub's: the sync-fs law's spirit) — at most `maxRows` processes
 * and `maxMs`; a process in uninterruptible sleep (D) is not read (an environ read takes its memory map's lock). What it could
 * not read is COUNTED on the answer's `scan` — {scanned, total, unreadable, cut} — for the caller to say, never skipped silently.
 * Round 8: A CUT SCAN PROVES NOTHING (the caller never reads «none found» off one as «none left»), and the bound is spent where it
 * matters: the job's OWN candidates first — `first` (the pids its record names) and their children (every thread's file: threadKidsOf,
 * B-3380), at most 256, outside the rows' bound and inside the scan's own time (past it: a cut) — then the rest, newest pid first. An unreadable environ is told by its OWNER (the
 * real uid of /proc/<pid>/status): `others` of other users (never ours to read), the rest ours (not dumpable, in uninterruptible sleep, or inside an exec — B-d8f4 r2215).
 * 主开发 r8607 (4): `firstOnly` reads the candidates ALONE — the second read of a service's clear whose walk was ended at its bound;
 * the rest unread, so it answers as a cut (it proves nothing of the rest).
 * Row B-6bb9: `marks` — several NAME=value at once (a vault run's, a desktop application's), one walk for all of them; a row says which it
 * carries (`at`: their places in the list). `onRow` hands each row on AS IT IS FOUND: a walk ended at its bound keeps what it had; `onRead`
 * names each process BEFORE its environment is read, so the one that held such a walk is known, and `skip` leaves it out of the next. The
 * scan then counts `refused` too: of ours, unread by an access refusal, which no later look reads better. src/mark-carriers.js asks so.
 */
const MEMBERS_ROWS = 4096, MEMBERS_MS = 250;
function membersOf({ pgid = 0, sid = 0, since = 0, mark = '', marks = [], onRow = null, onRead = null, skip = [], first = [], firstOnly = false, maxRows = MEMBERS_ROWS, maxMs = MEMBERS_MS } = {}, opts) {
  const root = rootOf(opts), out = [], many = new Map((marks || []).map((m, i) => [Buffer.from(String(m), 'utf8').toString('latin1'), i]));   // envOf reads bytes (latin1): a mark holding a path is compared so
  let ents = [];
  try { ents = fs.readdirSync(root); } catch (err) { out.scan = { scanned: 0, total: 0, unreadable: 0, others: 0, ending: 0, cut: false, unread: (err && err.code) || 'error' }; return out; }   // B-d8f4 (10): the listing failed — the caller says so, with its errno
  const bootId = bootIdOf(opts), me = typeof process.getuid === 'function' ? process.getuid() : -1;
  const pids = ents.filter((e) => /^\d+$/.test(e) && Number(e) !== process.pid).map(Number).sort((a, b) => b - a); // newest first
  let scanned = 0, unreadable = 0, others = 0, refused = 0, ending = 0, cut = false;
  const endingSeen = new Set();   // r4302: read ENDING at the first look — looked at once more at the walk's end
  const ownerOf = (e) => { try { const m = /^Uid:\s+(\d+)/m.exec(fs.readFileSync(`${root}/${e}/status`, 'utf8')); return m ? Number(m[1]) : -1; } catch { return -1; } };
  const unread = (e, final = false) => { unreadable++; const u = ownerOf(e); if (u >= 0 && u !== me) others++; else if (final) refused++; };
  const again = [];   // B-d8f4 (主开发 r2215): read unread for a moment (uninterruptible sleep, an exec's empty window) — read ONCE more at the end
  const check = (e, second = false) => {
    if (!second) scanned++;
    const r = statRest(e, opts);
    if (!r || r[0] === 'Z' || Number(r[19]) < since || skip.includes(e)) return;
    let hit = (!!pgid && Number(r[2]) === Number(pgid)) || (!!sid && Number(r[3]) === Number(sid));   // 主开发 r12296 C7: `sid` — every process of session `sid` (field 6), the group end's one walker
    let at = null;
    if (!hit && (mark || many.size)) {
      if (onRead) onRead(e);
      const v = envOf(root, e, r);   // the shipped twin's ONE rule (the wrapper's escapee scan reads the same text)
      if (v.env) { hit = !!mark && v.env.includes(mark); if (many.size) { at = [...new Set(v.env.filter((x) => many.has(x)).map((x) => many.get(x)))]; hit = hit || at.length > 0; } }
      else if (v.ending) { if (second) ending++; else { endingSeen.add(e); again.push(e); } }   // r4302: still ending at the last look ⇒ counted «still ending», never «could not be read»
      else if (v.unread) { if (v.final || second) unread(e, !!v.final); else again.push(e); }   // an access refusal is final; unread twice is counted
    }
    if (hit) { out.push({ pid: e, starttime: Number(r[19]), bootId, ppid: Number(r[1]), ...(at && at.length ? { at } : {}) }); if (onRow) onRow(out[out.length - 1]); }   // 主开发 r8131 (l): its parent, from the same stat read
  };
  const cand = new Set(), queue = (Array.isArray(first) ? first : []).map(Number).filter((p) => p > 1 && p !== process.pid), tc = Date.now();
  while (queue.length && cand.size < 256) {
    const p = queue.shift();
    if (cand.has(p)) continue;
    cand.add(p);
    { const k = threadKidsOf(p, { procRoot: root, deadline: tc + maxMs }); if (k.cut) cut = true; for (const c of k.kids) if (c !== process.pid) queue.push(c); }   // B-3380 (主开发 r14263 (1a)): every thread's children file
  }
  const listed = new Set(pids);
  for (const p of cand) if (listed.has(p)) check(p);
  let rest = 0;
  const t1 = Date.now(); // the bound is the rest's
  for (const e of pids) {
    if (cand.has(e)) continue;
    if (firstOnly || rest >= maxRows || Date.now() - t1 > maxMs) { cut = true; break; }   // 主开发 r8607 (4): `firstOnly` — the job's own candidates alone (the rest unread: a cut)
    rest++; check(e);
  }
  // B-d8f4 (主开发 r2215): THE SECOND READ — at the walk's end, INSIDE its own bound, of ONLY those read unread for a moment; what it then
  // reads decides (the mark ⇒ a member, its start time read again; none ⇒ not counted); still unread ⇒ counted. No third read, no wait
  for (const e of again) { if (Date.now() - t1 > maxMs) { if (endingSeen.has(e)) ending++; else unread(e); } else check(e, true); }
  out.scan = { scanned, total: pids.length, unreadable, others, ending, cut, ...(many.size ? { refused } : {}) };
  return out;
}

/** B-e212's SECOND ROAD (主开发 r8131 (l)): ONE POLL of the engine's clear of a service's kept processes — PURE on what it is handed.
 *  `pids` the poll's listing (the scope's cgroup.procs, or the marked walk's rows); `known` (pid → { id, ppid }) what an earlier read
 *  of this clear gave — NEVER read again; `readStat(pid)` the ONE read of a NEW pid (statRest: its identity and its parent from the same
 *  stat line);
 *  `heard(key)` the SIGTERMs of this clear that LANDED, by identity (and what it spared before). The decision is the shipped twin's
 *  sparedOf: a row listed under a row that heard is spared, passed down; a row whose parent is no row of the listing is not. Sparing
 *  changes only who hears the soft signal in the grace: the deadline's kill is the same for all.
 *  → { ids: [identity] (the listing, read), spare: Set of pids spared, reads: how many stat reads this poll made } */
function clearPoll(pids, { known, readStat = (p) => statRest(p), bootId = '', heard = () => false } = {}) {
  let reads = 0;
  for (const p of pids || []) if (!known.has(p)) { reads++; const r = readStat(p); if (r && r[0] !== 'Z') known.set(p, { id: { pid: p, starttime: Number(r[19]), bootId }, ppid: Number(r[1]) }); }
  const listed = (pids || []).filter((p) => known.has(p)), rows = listed.map((p) => [p, known.get(p).id.starttime]);
  const spared = sparedOf(rows, { parentOf: new Map(listed.map((p) => [p, known.get(p).ppid])), heard });
  return { ids: listed.map((p) => known.get(p).id), spare: new Set(listed.filter((p) => spared.has(`${p}:${known.get(p).id.starttime}`))), reads };
}
// ── SHIPPED TWIN (B-c134) BEGIN — data/bin/job-wrapper.js carries these lines byte-for-byte (a wrapper copied into a scratch data
// folder cannot require src/); scripts/test-stop-tree.mjs pins the copy to this source ──
/** B-3380 (主开发 r14262 / r14263, lane card-door-in-chat): A PROCESS's CHILDREN, EVERY THREAD's — <procRoot>/<pid>/task/<tid>/children
 *  for each thread the task folder lists, the main thread first. A child that a thread other than the main one started stands under
 *  THAT thread's file while the thread lives (measured 2026-12-20 on a real Codex app-server: the main thread's file listed nothing a
 *  turn had started, so a kill ended the app-server and left the turn's command running). A folder that cannot be listed, or lists
 *  nothing, is the main thread's file alone (the release's read). BOUNDED: at most `maxTasks` threads, and no thread after the first
 *  is read past `deadline` (epoch ms) — either is a CUT; a member met with the deadline already behind is not listed at all (its main
 *  thread's file alone, a cut: a cut said past the bound does not mean a child was left unread). The thread bound is a backstop the walk's own time binds before: one listing
 *  and each thread's file measured 3.3 to 3.9 µs a thread on the hub's machine (2048 threads: 8 ms, 12.7 ms at most under a load of
 *  13), so a walk's 50 ms reads some 13 000 threads, well under CHILD_TASKS_MAX. A THREAD THAT ENDS DURING THE PASS hands its
 *  children to a live thread of its group: one already read is not read again, so such a child is missed by this pass — a named
 *  limit (the release missed every child of a thread). → { kids: [pid], read: a file was read, cut } */
const CHILD_TASKS_MAX = 32768;
function threadKidsOf(pid, { procRoot = '/proc', maxTasks = CHILD_TASKS_MAX, deadline = Infinity } = {}) {
  const p = String(pid), kids = [];
  let tids = [], read = false, cut = false;
  if (Date.now() > deadline) cut = true; else try { tids = fs.readdirSync(`${procRoot}/${p}/task`); } catch { tids = []; }   // r14269 (1): past the deadline no listing — the main thread's file alone, a cut
  tids = [p, ...tids.filter((t) => t !== p && /^\d+$/.test(t))];
  if (tids.length > maxTasks) { cut = true; tids = tids.slice(0, maxTasks); }
  for (let i = 0; i < tids.length; i++) {
    if (i > 0 && Date.now() > deadline) { cut = true; break; }   // the main thread's file is always read: a one-thread process reads as the release
    let s = '';
    try { s = fs.readFileSync(`${procRoot}/${p}/task/${tids[i]}/children`, 'utf8'); read = true; } catch { continue; }
    for (const w of s.split(/\s+/)) if (/^\d+$/.test(w)) kids.push(Number(w));
  }
  return { kids, read, cut };
}
/** THE TREE A STOP STARTED (B-c134, lane bl-jobs 2026-11-18): every process under `root` by the PARENT CHAIN — each one's children
 *  lists, EVERY THREAD's (threadKidsOf above, B-3380: the task folder listed, at most `maxTasks` threads a member), breadth first —
 *  read BEFORE the first signal. A child that made its own group (setsid, the timeout program) or dropped the job's environ (env -i, a
 *  `systemd-run --scope … env -i`) is outside the group walk and the environ mark, but it is its parent's child until that parent
 *  dies; after the first signal it is re-parented and the chain is gone. SYNCHRONOUS on purpose, as the release's member walk: procfs is
 *  memory (never a mount), it costs THE TREE (a member's task listing, its threads' lists and a stat) — never all of /proc — no thread pool stands between a stop
 *  and its first signal, and the stop's signal stays synchronous; bounded by `maxRows` and `maxMs` all the same. A zombie is no member (its children are re-parented already); nothing that started before `since`.
 *  → {rows: [[pid, starttime, pgid, comm]], cut, pruned} — a CUT walk proves nothing (the caller says so). THE MODEL: it ends what a
 *  MISTAKE left behind; a child that hides ON PURPOSE (a double fork that re-parents before the stop) is outside THIS walk — the job
 *  wrapper's record of its tree, kept as the job runs, reaches one that left after a pace (B-1217); one that left at once is the
 *  machine scan's, the stop's last look.
 *  WHAT THE STOP DOES NOT OWN (cure, MUST A): `exclude` = identities [[pid, starttime]] (starttime 0: that pid, whatever its start)
 *  that are PRUNED — never added AND never walked into: what lives under the hub, another conversation's holder or another job's
 *  wrapper is theirs, however it came to sit under this root (a hub restarted from inside a conversation or a job) */
function childTreeOf(root, { since = 0, maxRows = 512, maxMs = 50, procRoot = '/proc', exclude = [], under = null, maxTasks = CHILD_TASKS_MAX } = {}) {   // B-25a2: `under` (a Map) notes the parent each row was LISTED under
  const rows = [], seen = new Set([Number(root)]), queue = [Number(root)], t0 = Date.now(), keep = new Map();
  for (const x of exclude || []) { const p = Number(Array.isArray(x) ? x[0] : x); if (p > 1 && p !== Number(root)) keep.set(p, Number(Array.isArray(x) ? x[1] : 0) || 0); }
  let cut = false, pruned = 0;
  walk: while (queue.length) {
    const p = queue.shift();
    const k = threadKidsOf(p, { procRoot, maxTasks, deadline: t0 + maxMs });   // B-3380: every thread's children file, inside the walk's own time
    if (k.cut) cut = true;
    if (!k.read) continue;
    for (const c of k.kids) {
      if (!(c > 1) || seen.has(c)) continue;
      if (rows.length >= maxRows || Date.now() - t0 > maxMs) { cut = true; break walk; }
      seen.add(c);
      if (under) under.set(c, p);
      let st = '';
      try { st = fs.readFileSync(`${procRoot}/${c}/stat`, 'utf8'); } catch { continue; }
      const o = st.indexOf('('), e = st.lastIndexOf(')');
      if (o < 0 || e < o) continue;
      const r = st.slice(e + 2).split(' ');
      if (keep.has(c) && (!keep.get(c) || keep.get(c) === Number(r[19]))) { pruned++; continue; }   // not the stop's: never added, never walked into
      if (/[ZXx]/.test(r[0]) || !(Number(r[19]) >= since)) continue;
      rows.push([c, Number(r[19]), Number(r[2]), st.slice(o + 1, e).slice(0, 32)]);
      queue.push(c);
    }
  }
  return { rows, cut, pruned };
}
/** B-2c5c (lane bl-jobs): is `pid` — or a process up its PARENT chain — one of `keep` (a Map pid → starttime, 0 = that pid whatever
 *  its start), or one `isRoot` names? What runs under the hub is the hub's: a hub started by hand INSIDE a job lives in that job's
 *  scope, its process group and with its mark, and no stop of the job ends it or what it runs. The walk STOPS at a pid of `stop` (the
 *  job's own wrapper: the hub spawned every wrapper, so a walk past it reaches the hub from EVERY job process — its read r1, M1). The
 *  chain is read from <procRoot>/<p>/stat (its 4th field, the parent), at most `maxHops` links up; a link that cannot be read ends
 *  the walk — not kept. */
function keptByChain(pid, keep, { procRoot = '/proc', maxHops = 64, stop = null, isRoot = null } = {}) {
  let p = Number(pid);
  for (let hop = 0; hop <= maxHops && p > 1; hop++) {
    if (stop && stop.has(p)) return false;
    let st = '';
    try { st = fs.readFileSync(`${procRoot}/${p}/stat`, 'utf8'); } catch { return false; }
    const e = st.lastIndexOf(')');
    if (e < 0) return false;
    const r = st.slice(e + 2).split(' ');
    if ((keep.has(p) && (!keep.get(p) || keep.get(p) === Number(r[19]))) || (isRoot && isRoot(p))) return true;
    p = Number(r[1]);
  }
  return false;
}
/** B-2c5c (r1263 (b)): THE ONE RECOGNISER of «this run's main is the hub, or leads to it» — the engine's and the wrapper's, one text.
 *  The HUB'S OWN parent chain, read up from `hub` (the hub itself first): `pids` = every process on it until `stop` (the run's
 *  wrapper; never in it) or pid 1 — the hub and the launcher(s) it runs under (`./run.sh`, `npm start`: the hub's own supervisor,
 *  never a stop's to end); `reached` = the chain met `stop` (by its start, when `stopStart` is given): the run's main IS the hub or
 *  a launcher of it. The engine reads it from itself (process.pid), the wrapper from the hub of its <data>/server.pid. A link that
 *  cannot be read ends the walk (not reached) */
function hubChain(hub, { procRoot = '/proc', maxHops = 64, stop = 0, stopStart = 0 } = {}) {
  const pids = new Set();
  let p = Number(hub);
  for (let hop = 0; hop <= maxHops && p > 1; hop++) {
    let st = '';
    try { st = fs.readFileSync(`${procRoot}/${p}/stat`, 'utf8'); } catch { return { pids, reached: false }; }
    const e = st.lastIndexOf(')');
    if (e < 0) return { pids, reached: false };
    const r = st.slice(e + 2).split(' ');
    if (Number(stop) > 1 && p === Number(stop)) return { pids, reached: !stopStart || Number(stopStart) === Number(r[19]) };
    pids.add(p);
    p = Number(r[1]);
  }
  return { pids, reached: false };
}
/** B-d8f4 (主开发 r2215): ONE ANSWER to «what environment does this process carry?» — proc-identity's membersOf (the engine's walks)
 *  and the job wrapper's escapee scan read THIS text. `rest` = its /proc/<pid>/stat after the comm (the state first, the flags 7th).
 *  → {env: [...]} | {none: why} | {unread: why, final?}. A zombie or a kernel thread (its flags: PF_KTHREAD) carries none. A process in
 *  uninterruptible sleep is NEVER read (an environ read takes its memory map's lock): unread. An environ that reads EMPTY while the
 *  command line reads empty too is a process inside its exec (the new image's tables not yet written — Linux reads both as nothing,
 *  no error): unread; an empty environ WITH a command line was started with none: it carries no mark. A read refused (another user's:
 *  EACCES / EPERM) is unread for good (`final`); any other failed read is unread; a gone one carries none */
function envOf(root, pid, rest) {
  if (!rest || rest[0] === 'Z' || (Number(rest[6]) & 0x00200000)) return { none: 'no process to carry one' };
  if (rest[0] === 'D') return endingOf(root, pid, rest) || { unread: 'D' };
  const read = (name) => { try { return { text: fs.readFileSync(`${root}/${pid}/${name}`, 'latin1') }; } catch (err) { return { err: err || {} }; } };
  const gone = (r) => !!r.err && (r.err.code === 'ENOENT' || r.err.code === 'ESRCH');
  const env = read('environ');
  if (env.err) return gone(env) ? { none: 'gone' } : endingOf(root, pid, rest) || { unread: env.err.code || 'error', final: env.err.code === 'EACCES' || env.err.code === 'EPERM' };
  if (env.text.length) return { env: env.text.split('\0') };
  const cmd = read('cmdline');
  if (cmd.err) return gone(cmd) ? { none: 'gone' } : endingOf(root, pid, rest) || { unread: cmd.err.code || 'error' };
  return cmd.text.length ? { env: [] } : endingOf(root, pid, rest) || { unread: 'exec' };
}
/** r4302 (主开发): THE KERNEL SAYS IT IS ENDING — a process of OURS (its uid) whose mark could not be read, that is exiting
 *  (PF_EXITING: its memory given back, its environ reads empty) or holds a signal that ends it (SIGKILL pending; a SIGTERM pending that
 *  it neither blocks, ignores nor catches) → { ending } — never «could not be read». The walk looks at it once more at its end and says it
 *  «still ending» if it stands there (an exit can hang). null: not ending, or not ours — the read goes on as before (a LIVING process's
 *  mark is read as it always was; nothing here signals anything) */
function endingOf(root, pid, rest) {
  let s = ''; try { s = fs.readFileSync(`${root}/${pid}/status`, 'latin1'); } catch { return null; }
  const field = (k) => { const m = new RegExp(`^${k}:\\s*(\\S+)`, 'm').exec(s); return m ? m[1] : ''; };
  const me = typeof process.getuid === 'function' ? process.getuid() : -1;
  if (me < 0 || Number(field('Uid')) !== me) return null;
  if (Number(rest && rest[6]) & 0x4) return { ending: 'exiting' };
  // the masks are the LEADER's (<pid>/status is the main thread's): a SIGTERM blocked there but deliverable to another thread reads «not
  // ending» — the conservative side, the old word («could not be read … may be left») kept
  const low = (k) => (parseInt(field(k).slice(-8) || '0', 16) || 0) >>> 0, pending = low('SigPnd') | low('ShdPnd');
  if (pending & 0x100) return { ending: 'killed' };
  // r4324: a STOPPED or TRACED process (T / t) holds its SIGTERM until it is let go — held, not ending: no SIGTERM rung while stopped
  if (rest && (rest[0] === 'T' || rest[0] === 't')) return null;
  if ((pending & 0x4000) && !((low('SigBlk') | low('SigIgn') | low('SigCgt')) & 0x4000)) return { ending: 'terminated' };
  return null;
}
/** r4324 (主开发): THE WALK's WORDS — the ONE builder of what a walk's counts say (the unread of ours, the others', the ending). Every
 *  road that says them builds them HERE: the engine's forced end, its clear before a service's next start, the doubt's stop, and the
 *  wrapper's own scan. test-marked-walk's census reads each road and goes red on one that builds them itself or reads the counts
 *  without this. `others` not given (the wrapper's scan reads no owner) ⇒ the unread is not called «of ours» */
function walkWords(s) {
  const num = (v) => (Number(v) > 0 ? Math.floor(Number(v)) : 0), es = (k) => (k === 1 ? '' : 'es');
  const known = !!s && s.others !== undefined, others = num(s && s.others), ours = Math.max(0, num(s && s.unreadable) - others), ending = num(s && s.ending);
  return {
    ours, others, ending,
    unread: ours ? `${ours} process${es(ours)}${known ? ' of ours' : ''} (in uninterruptible sleep, inside an exec, or not dumpable)` : '',
    othersUnread: others ? `${others} of other users` : '',
    stillEnding: ending ? `${ending} process${es(ending)} of ours still ending at its last look (the kernel is ending ${ending === 1 ? 'it' : 'them'})` : '',
  };
}
/** B-e212 (主开发 r8001 / r8008): WHAT A PROCESS THAT HEARD THE STOP STARTS IS ITS OWN WORK IN THE GRACE — judged from the drain's own
 *  listing, never by a time. A row whose listed parent (`parentOf`: read in the same stat read that listed the row) is a row of this
 *  listing whose identity (pid AND start) the stop's table holds as LANDED (`heard`) is SPARED: it is not signalled before the
 *  grace's close. A row whose listed parent is itself spared is spared too (a cleanup script's own commands). A row that heard the
 *  stop itself is never «spared»; a row whose parent is not in the listing (its starter gone: re-parented) keeps the release's rule
 *  (its first SIGTERM when it is found). Everything spared meets the hard end at the grace's close, as everything left.
 *  → Set of the spared rows' identities (`pid:start`). THE SHIPPED TWIN (主开发 r8131 (l)): the engine's clearing of a service's kept
 *  processes reads the same text (src/proc-identity.js clearPoll), its own listing and the SIGTERMs of its clear that landed */
function sparedOf(rows, { parentOf, heard }) {
  const byPid = new Map(), spared = new Set();
  for (const r of rows || []) byPid.set(Number(r[0]), r);
  for (let grew = true, pass = 0; grew && pass <= byPid.size; pass++) {
    grew = false;
    for (const r of byPid.values()) {
      const k = `${r[0]}:${r[1]}`;
      if (spared.has(k) || heard(k)) continue;
      const pr = byPid.get(Number(parentOf.get(Number(r[0]))));
      if (!pr) continue;
      const pk = `${pr[0]}:${pr[1]}`;
      if (heard(pk) || spared.has(pk)) { spared.add(k); grew = true; }
    }
  }
  return spared;
}
// ── SHIPPED TWIN (B-c134) END ──
/** 主开发 r13809 / r13812 (round 309's required follow): THE ACT's ONE READ where there is no process file system — ONE listing of every
 *  process's number, parent, group, state and start (`ps -A`: no command line, no environment), synchronous, its bound, SIGKILL at it.
 *  An answer ran to its end with exit nought and holds this process's own row with a start (the positive control, r12779 C1); anything
 *  else is none (null). The act's judge, its signal, the main door and the in-group test all read THIS listing: never a second one */
function actListing(own, opts) {
  const r = psSync(['-A', '-o', 'pid=,ppid=,pgid=,stat=,lstart='], { own, opts });   // 主开发 r13946: the shared site (its bound, SIGKILL at it)
  if (!r || r.error || r.status !== 0 || r.signal) return null;
  const m = new Map();
  for (const line of String(r.stdout || '').split('\n')) { const x = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(.+?)\s*$/.exec(line); if (x) m.set(Number(x[1]), { ppid: Number(x[2]), pgid: Number(x[3]), stat: x[4], lstart: x[5] }); }
  const me = m.get(process.pid);
  return me && lstartOk(me.lstart) ? m : null;
}
/** 主开发 r13809: THE HUB's OWN CHAIN AND GROUP WHERE THERE IS NO PROCESS FILE SYSTEM — hubChain's twin, walked on the act's one listing
 *  (`rows`, actListing's Map) from the hub to `stop`, by number and by the start text the wrapper recorded; the hub's own group read on
 *  it. NEVER «not read» FOR «not the hub»: no listing, no row of the hub's own, or no start text to match → { read: false }. A listing
 *  that ran to its end is whole: a parent it does not hold is gone, and the chain ends there (not reached) */
function hubChainListed(hub, { rows, stop = 0, stopStart = '', maxHops = 64 } = {}) {
  const me = rows && rows.get(Number(hub));
  const text = (t) => String(t || '').trim().replace(/\s+/g, ' ');
  if (!me || !lstartOk(me.lstart) || !lstartOk(stopStart)) return { read: false, reached: false, pgid: null };
  let p = Number(hub);
  for (let hop = 0; hop <= maxHops && p > 1; hop++) {
    const r = rows.get(p);
    if (!r) break;   // gone (the listing ran to its end): the chain ends here
    if (Number(stop) > 1 && p === Number(stop)) return text(r.lstart) === text(stopStart) ? { read: true, reached: true, pgid: me.pgid } : { read: false, reached: false, pgid: null };   // 主开发 r13954 R6: its number with another start text — not read
    p = Number(r.ppid);
  }
  return { read: true, reached: false, pgid: me.pgid };
}
/** WHAT NO STOP OWNS (B-c134 cure, MUST A — the kill law: a stop never reaches the hub's own subtree). Each road that HOLDS a
 *  process names it here by the identity it already holds — the conversations' holders (ws-handler), the jobs' wrappers (the jobs
 *  engine) — `fn` → [[pid, starttime]] (starttime 0: the road holds the pid alone; a recycled pid only makes a stop end LESS).
 *  The hub's own identity is always in it. A root the stop itself names is never kept out of its own walk. */
const KEEP_OUT = new Map();
function keepOut(name, fn) { const k = String(name); KEEP_OUT.set(k, fn); return () => { if (KEEP_OUT.get(k) === fn) KEEP_OUT.delete(k); }; }   // → its off (only while it is still the one named)
function keptOut(roots, popts) {
  const own = new Set(roots.map(Number)), out = [[process.pid, Number(starttimeOf(process.pid, popts)) || 0]];
  for (const [road, fn] of KEEP_OUT) {   // B-ae8c: the holding road's code name (keepOut's first argument), never a person's
    let l = [];
    try { l = fn() || []; } catch (e) { console.warn(`[proc] what ${road} holds could not be read — its processes are not kept out of this stop's walk: ${(e && e.message) || e}`); }
    for (const x of l) { const p = Number(Array.isArray(x) ? x[0] : x); if (pidOk(p) && !own.has(p)) out.push([p, Number(Array.isArray(x) ? x[1] : 0) || 0]); }
  }
  return out;
}
/** the hub's form: the tree as identities ({pid, starttime, bootId, comm, pgid}), `.cut` on the list; WHAT NO STOP OWNS pruned
 *  (keptOut + `opts.exclude`), `.pruned` = how many such processes the walk met and did not enter */
function treeOf(roots, opts = {}, popts) {
  const out = [], bootId = bootIdOf(popts), list = (Array.isArray(roots) ? roots : [roots]).map(Number).filter(pidOk);
  const exclude = [...keptOut(list, popts), ...(Array.isArray(opts.exclude) ? opts.exclude : [])];
  let cut = false, pruned = 0;
  for (const r of list) {
    const under = opts.under instanceof Map ? opts.under : new Map(), t = childTreeOf(r, { ...opts, exclude, procRoot: rootOf(popts), under });   // B-25a2 (r8908): each row's listed parent — a caller's own map (the session end's, B-318f) is filled, never shadowed
    cut = cut || t.cut; pruned += t.pruned;
    for (const [pid, starttime, pgid, comm] of t.rows) if (pid !== process.pid && !out.some((m) => m.pid === pid)) out.push({ pid, starttime, bootId, comm, pgid, ppid: under.get(pid) || 0 });
  }
  out.cut = cut; out.pruned = pruned; out.keptOut = exclude;
  return out;
}
/** END A TREE (B-c134): `signal` to each member THROUGH signalIdentity (a refused one — EPERM — is said, never «ended») (its pid and start time judged at the act — a recycled
 *  pid is never signalled), `graceMs` for them to end, `hard` for what is left, 1 s more to see it go. → {ended, left, stale}:
 *  `ended` = what was ours and is gone (comm names), `left` = what is still there after the hard signal, `stale` = members
 *  no longer ours at the act (gone before, or another process now). opts.kill: injectable (signalIdentity's). */
async function endTree(members, { graceMs = 5000, signal = 'SIGTERM', hard = 'SIGKILL', pollMs = 50 } = {}, opts = {}) {
  const sent = [], refused = [];
  let stale = 0;
  for (const m of members || []) { const r = signalIdentity(m, signal, opts); if (r.ok) sent.push(m); else if (r.why === 'not-ours') refused.push(m); else stale++; }
  const alive = (m) => aliveIdentity(m, opts) === true;
  const wait = async (ms, list) => { const t = Date.now(); let l = list.filter(alive); while (l.length && Date.now() - t < ms) { await new Promise((r) => setTimeout(r, pollMs)); l = l.filter(alive); } return l; };
  let live = await wait(graceMs, sent);
  if (live.length) { for (const m of live) signalIdentity(m, hard, opts); live = await wait(1000, live); }
  const left = new Set(live.map((m) => m.pid)), name = (m) => m.comm || String(m.pid);
  return { ended: sent.filter((m) => !left.has(m.pid)).map(name), left: [...live.map(name), ...refused.map((m) => `${name(m)} (not ours to signal)`)], stale };
}
/** THE ONE LINE a stop says of its tree: the count and the names of what it ended and of what it could not; a cut or blind read said */
const countNames = (l) => { const c = new Map(); for (const n of l) c.set(n, (c.get(n) || 0) + 1); return [...c].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join(', '); };
function treeLine(r, scan) {
  const names = countNames;
  const parts = [];
  if (r && r.ended.length) parts.push(`ended ${r.ended.length} process${r.ended.length === 1 ? '' : 'es'} it started (${names(r.ended)})`);
  if (r && r.left.length) parts.push(`could not end ${r.left.length} (${names(r.left)})`);
  if (scan && scan.cut) parts.push('its process tree was read only in part (past its bound): what it started may be left');
  return parts.join('; ');
}
/** B-c134 cure (MUST B): WHAT A STOP TELLS THE PERSON when it could not end everything — a member left (it did not end by force, or
 *  was not ours to signal) or a walk CUT (what it did not read may run). PURE → {key, params, text} for the person's notice (the
 *  client words `key` with `params`; `text` the English for the journal and an older client) | null: all ended, the journal's
 *  line alone. The process names are the kernel's (comm), never a person's words */
const TREE_NOTICE = {
  left: i18nKey('"{name}" ended, but {n} of the processes it started could not be stopped ({names}) — they may still be running.'),
  leftCut: i18nKey('"{name}" ended, but {n} of the processes it started could not be stopped ({names}) and its process list was read only in part — more of them may still be running.'),
  cut: i18nKey('"{name}" ended, but its process list was read only in part — some processes it started may still be running.'),
};
function treeNotice(r, scan, name) {
  const left = ((r && r.left) || []).map((n) => String(n).replace(/ \(not ours to signal\)$/, '')), cut = !!(scan && scan.cut);
  if (!left.length && !cut) return null;
  const key = left.length ? (cut ? TREE_NOTICE.leftCut : TREE_NOTICE.left) : TREE_NOTICE.cut;
  const params = { name: String(name || '').slice(0, 120), n: left.length, names: countNames(left) };
  return { key, params, text: key.replace(/\{(\w+)\}/g, (_, k) => String(params[k])) };
}

// ── SHIPPED TWIN BEGIN — data/bin/vibespace-remote-keeper carries these lines byte-for-byte: it ships to a host as ONE
// file and cannot require src/ (the vibespace-usage-scan precedent). test-pid-identity pins the copy to this source. ──
/** agentd's spawn-proof token (moved verbatim from src/agentd/agentd.js pidStartTime): 'l' + field 22 on a
 *  procfs, else 'u' + the `ps -o lstart=` string read in the C locale and UTC (B-0bd4 U1; an older 'p' was read in its writer's
 *  locale and zone), else ''. Kept because session metas persist it as `startTime`. */
let _procfs = null;   // B-f64b: Linux's procfs, read once (a platform fact)
/** B-0bd4 U1 (主开发 r6725, L-mac — read on a real Mac: ps's start text moves with the reader's LOCALE and with its ZONE): every ps
 *  read of a birth runs in the C locale and UTC, whatever the reader's own env, so the writer and the checker read the SAME text —
 *  token 'u'. Only these names, never this process's env. An older 'p' text was read in its writer's locale and zone: unknown. */
function psBirthEnv() { return { PATH: process.env.PATH || '/usr/bin:/bin', LC_ALL: 'C', LANG: 'C', TZ: 'UTC0' }; }
/** B-0bd4 U1 (r6855): the release's way to read an older 'p' birth — THIS reader's own locale and zone, by name (never its whole env) */
function psOwnEnv() { const e = { PATH: process.env.PATH || '/usr/bin:/bin' }; for (const k of ['LANG', 'LC_ALL', 'LC_TIME', 'TZ']) if (process.env[k]) e[k] = process.env[k]; return e; }
const BIRTH_RETRY_MS = 10;
function birthPause(ms) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { } }
/** B-0bd4 U1 (line 8 (b)): a birth read → { token, unread }. «Unread» is NOT «gone»: the kernel answered nothing NOW (a full file
 *  table, a refused or failed read, a ps that could not start) for a process that may live — read again twice, 10 ms apart, then said
 *  (a writer records no birth and says why; a checker answers unknown). Gone = /proc has no such pid (ENOENT / ESRCH) or ps found none. */
function startTokenOf(pid, io, own) {   // io = { read, ps, procfs } — a suite's stand-ins; own = read ps the release's way ('p', r6855)
  const read = (io && io.read) || ((f) => fs.readFileSync(f, 'utf-8'));
  for (let i = 0; i < 3; i++) {
    let code = '';
    try {
      const st = read('/proc/' + pid + '/stat');
      const rest = st.slice(st.lastIndexOf(')') + 2).split(' ');
      if (rest[19]) return { token: 'l' + rest[19], unread: false };
      code = 'EIO';   // a stat line read but not understood
    } catch (e) { code = (e && e.code) || 'EIO'; }
    if (code === 'ENOENT' || code === 'ESRCH') break;
    if (i === 2) return { token: '', unread: true };
    birthPause(BIRTH_RETRY_MS);
  }
  if (_procfs === null) { try { _procfs = process.platform === 'linux' && fs.statSync('/proc/self').isDirectory(); } catch { _procfs = false; } }
  if (io && typeof io.procfs === 'boolean' ? io.procfs : _procfs) return { token: '', unread: false };   // B-f64b: on Linux's procfs its silence is the answer (gone) — ps reads the same /proc
  for (let i = 0; i < 2; i++) {
    try {
      const o = { encoding: 'utf-8', timeout: 3000, env: own ? psOwnEnv() : psBirthEnv() };
      const r = io && io.ps ? io.ps('ps', ['-p', String(pid), '-o', 'lstart='], o) : spawnSync('ps', ['-p', String(pid), '-o', 'lstart='], o);   // B-f64b cure: never unbounded (macOS / BSD)
      const s = String(r.stdout || '').trim().replace(/\s+/g, ' ');
      if (s) return { token: (own ? 'p' : 'u') + s, unread: false };
      if (!r.error && r.status === 1) return { token: '', unread: false };   // ps found no such pid: gone
      if (!(r.error && r.error.code === 'EAGAIN')) break;   // a ps that could not fork is tried once more; any other failure is said
    } catch { break; }
  }
  return { token: '', unread: true };
}
function startToken(pid) { return startTokenOf(pid).token; }
/** This box's boot id ('' with no procfs) — recorded beside a token: a reboot ends every process a record names. */
function bootToken() { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf-8').trim(); } catch { return ''; } }
function tokenVerdict(pid, token, bootId, io) {
  if (!(Number(pid) > 1) || !token) return 'unknown-identity';
  if (bootId) { const b = bootToken(); if (b && b !== bootId) return 'gone'; }
  const read = startTokenOf(pid, io), cur = read.token;
  if (!cur) return read.unread ? 'unknown' : 'gone';   // B-0bd4 U1: an unread birth is never «gone»
  // B-0bd4 U1 (主开发 r6855, THE UPDATE ITSELF): an EARLIER release recorded 'p' + `ps -o lstart=` in ITS reader's own locale and zone —
  // read again that way (this reader's own env): equal ⇒ the same process (still ours after the update); differing ⇒ unknown, never another
  if (String(token)[0] === 'p' && cur[0] === 'u') {
    const old = startTokenOf(pid, io, true).token, same = !!old && old === 'p' + String(token).slice(1).trim().replace(/\s+/g, ' ');
    if (!same && old && io && io.seen) io.seen.differs = true;   // r7364: READ and DIFFERING (not unread) — told to a caller that asks; the verdict stays unknown
    return same ? 'same' : 'unknown';
  }
  if (cur[0] !== String(token)[0]) return 'unknown';
  if (cur !== String(token)) return 'pid-recycled';
  try { const st = ((io && io.read) || ((f) => fs.readFileSync(f, 'utf-8')))('/proc/' + pid + '/stat'); if (/[ZXx]/.test(st[st.lastIndexOf(')') + 2])) return 'zombie'; } catch { }   // X: ended and collected, its entry on the way out (r19368)
  return 'same';
}
// ── SHIPPED TWIN END ──

/** THE BIRTHS OF MANY RECORDS IN ONE LOOK (B-5a4d root, r3282 — a chat wrapper's start judges every record a killed wrapper left,
 *  up to fifty): [{ pid, token, bootId }] → tokenVerdict's words, in order. On Linux's procfs each is tokenVerdict (there its silence
 *  is the answer: gone). WITHOUT ONE (macOS, BSD — a paired machine runs the chat wrapper) ONE listing of every process answers them
 *  all, off the loop and bounded: a listing that failed, passed its bound or said nothing PROVES NOTHING — every verdict is 'unknown',
 *  never 'gone'; only a listing that answered and does not hold the pid is 'gone'. `listing` is a seam (→ Map pid → {stat, lstart}). */
async function tokenVerdicts(list, { procfs = process.platform === 'linux' && hasProc(), listing = processListing } = {}) {
  const items = Array.isArray(list) ? list : [];
  if (procfs) return items.map((x) => tokenVerdict(x && x.pid, x && x.token, x && x.bootId));
  let rows = null, own = null;
  if (items.some((x) => x && Number(x.pid) > 1 && x.token && String(x.token)[0] !== 'p')) { try { rows = await listing(); } catch { rows = null; } }
  // B-0bd4 U1 (r6855): an earlier release's 'p' births — ONE listing read the release's way (this reader's own locale and zone)
  if (items.some((x) => x && Number(x.pid) > 1 && String(x.token || '')[0] === 'p')) { try { own = await listing({ own: true }); } catch { own = null; } }
  const norm = (t) => String(t || '').trim().replace(/\s+/g, ' ');
  return items.map((x) => {
    if (!x || !(Number(x.pid) > 1) || !x.token) return 'unknown-identity';
    const t = String(x.token);
    if (t[0] === 'p') {   // equal ⇒ the same process; a text that differs is unknown, never another (L-mac)
      if (!(own instanceof Map) || !own.size) return 'unknown';
      const orow = own.get(Number(x.pid));
      if (!orow) return 'gone';
      return norm(orow.lstart) !== norm(t.slice(1)) ? 'unknown' : (/Z/.test(String(orow.stat || '')) ? 'zombie' : 'same');
    }
    if (!(rows instanceof Map) || !rows.size) return 'unknown';
    if (t[0] !== 'u') return 'unknown';   // a birth another rung recorded (a procfs's ticks), or an older 'p' text read in its writer's locale and zone (B-0bd4 U1), is not readable here
    const row = rows.get(Number(x.pid));
    if (!row) return 'gone';
    if (norm(row.lstart) !== norm(t.slice(1))) return 'pid-recycled';
    return /Z/.test(String(row.stat || '')) ? 'zombie' : 'same';
  });
}
/** ONE `ps` listing of every process — pid, state, start (startToken's off-procfs rung, the same env: the same words) → Map, or null
 *  when it failed, passed its bound or listed nothing */
// 主开发 r12779 C1 (F-B): `control` — a number the answer MUST hold, its start in the one form (the hub's own): an answer is a listing
// that ran to its end with exit nought, read whole (one cut by its bound, its buffer's limit or a signal is an error: null), AND holds
// that row — else it is no answer (null: unknown, never «gone»). Without `control` (the chat wrapper's tokenVerdicts) it reads as before
function processListing({ timeoutMs = 3000, own = false, control = 0, killSignal = 'SIGTERM' } = {}) {   // r12854 R3: the jobs engine hands SIGKILL (a child that ignores its first signal still ends at the bound)   // own: the release's way (this reader's own env) — r6855
  return new Promise((resolve) => {
    try {
      execFile('ps', ['-A', '-o', 'pid=,stat=,lstart='], { encoding: 'utf8', timeout: timeoutMs, killSignal, maxBuffer: 8 * 1024 * 1024, env: own ? psOwnEnv() : psBirthEnv() }, (err, stdout) => {   // B-0bd4 U1: the birth's own reading (C, UTC); an older 'p' birth the release's way
        if (err) { resolve(null); return; }
        const m = new Map();
        for (const line of String(stdout || '').split('\n')) { const r = /^\s*(\d+)\s+(\S+)\s+(.+?)\s*$/.exec(line); if (r) m.set(Number(r[1]), { stat: r[2], lstart: r[3] }); }
        if (control && !(m.has(Number(control)) && lstartOk(m.get(Number(control)).lstart))) { resolve(null); return; }   // r12779 C1: the positive control
        resolve(m.size ? m : null);
      });
    } catch { resolve(null); }
  });
}

/** A record's start token (+ bootId) → the identity judge() / signalIdentity() read. No token = a birth-less record
 *  (`unknown-identity`: never signalled by proof — the caller's legacy rung decides, said once). */
function identityFromToken(pid, token, bootId) {
  const t = String(token || '');
  if (t[0] === 'l' && /^\d+$/.test(t.slice(1))) return { pid: Number(pid), starttime: Number(t.slice(1)), bootId: bootId || '' };
  if (t[0] === 'u' && t.length > 1) return { pid: Number(pid), starttime: null, lstart: t.slice(1), lform: 'u', bootId: '' };   // B-0bd4 U1: C locale, UTC
  if (t[0] === 'p' && t.length > 1) return { pid: Number(pid), starttime: null, lstart: t.slice(1), lform: 'p', bootId: '' };   // an older text: compared only if equal
  if (t[0] === 'w' && /^\d{12,20}$/.test(t.slice(1))) return { pid: Number(pid), starttime: null, filetime: t.slice(1), bootId: '' };   // B-0bd4 U0: a Windows birth
  return { pid: Number(pid), starttime: null, bootId: '' };
}

/** B-55ac: A START A ROW ON A PAGE CARRIES, in the two forms a listing writes it now — 'l' + the kernel's start ticks, or 'u' + the
 *  start text read in the C locale and UTC (a machine with no procfs) → the token, else null (no start: the process is not proven).
 *  The one form is also what makes it safe as a word of the far script (hosts.js killPidShell): no quote, no control character */
const shownStart = (t) => (typeof t === 'string' && (/^l\d{1,20}$/.test(t) || (t[0] === 'u' && LSTART_FORM.test(t.slice(1)))) ? t : null);
/** …and its sh reader for the ssh listing: `vs_start_tok <pid>` prints that token, or nothing (gone, or not readable there) */
function startTokShellFn() {
  return `vs_start_tok() { if [ -r "/proc/$1/stat" ]; then vs_st_s=$(cat "/proc/$1/stat" 2>/dev/null); vs_st_t=$(printf '%s\\n' "\${vs_st_s##*) }" | cut -d' ' -f20); case "$vs_st_t" in ''|*[!0-9]*) ;; *) printf 'l%s\\n' "$vs_st_t" ;; esac; else vs_st_t=$(LC_ALL=C LANG=C TZ=UTC0 ps -p "$1" -o lstart= 2>/dev/null | sed 's/^ *//;s/ *$//;s/  */ /g'); [ -n "$vs_st_t" ] && printf 'u%s\\n' "$vs_st_t"; fi; return 0; }
${ENDED_SH}`;
}

/** THE SH TWIN (B-5ee1): `vs_same_proc <pid> <token> [bootId]` returns 0 only while <pid> is still the process whose
 *  start token (startToken's form) was recorded; else 1 with $VS_SAME_WHY = pid-recycled | gone | zombie |
 *  unknown-identity | unknown. Linux: /proc/<pid>/stat field 22 counted from the LAST ') ' (comm may hold one) +
 *  /proc/sys/kernel/random/boot_id; else `ps -o lstart= -p`. Embedded verbatim by the writer sweep and the ssh kill,
 *  exactly as cliIdentityShellFns() is; test-pid-identity drives it against a REAL scratch sleep. */
// 主开发 r13927 S0 (b): THE ssh TERMINATE's FIXED TEXT — the far sh reads it on its STANDARD INPUT (src/ws-handler.js) and takes the
// session's ids as its ARGUMENTS, never as text of it: «$1» the keeper's id (the state file, the keeper's stop), «$2» the conversation's
// own (主开发 r13928: an attach to a surviving keeper ships a token file under the conversation's own id too — both files go; equal ids
// remove one file twice), each stripped and handed by the one builder as an encoded argument. The keeper's call reads the null device:
// the text itself is the far sh's standard input. B-5ee1 / B-0bd4 U1 as they were: the recorded birth compared before either signal
// (vs_same_proc), a birth-less pid that answers said UNPROVEN and never signalled
function sshTerminateScript() {
  return `${procIdentityShellFns()}\nM="$HOME/.vibespace/agentd/state/sessions/$1.json"; P=$(grep -o '"childPid":[0-9]*' "$M" 2>/dev/null | cut -d: -f2); T=$(sed -n 's/.*"startTime":"\\([^"]*\\)".*/\\1/p' "$M" 2>/dev/null | head -1); `
    + `if [ -n "$P" ] && [ -n "$T" ] && ! vs_same_proc "$P" "$T"; then case "$VS_SAME_WHY" in pid-recycled|unknown) echo "REFUSED:$P:$VS_SAME_WHY";; esac; P=; fi; if [ -n "$P" ] && [ -z "$T" ]; then kill -0 "$P" 2>/dev/null && ! vs_ended "$P" && echo "UNPROVEN:$P"; P=; fi; [ -n "$P" ] && kill $P 2>/dev/null; `
    + `node "$HOME/.vibespace/bin/vibespace-remote-keeper" stop "$1" </dev/null 2>/dev/null; `
    + `sleep 2; [ -n "$P" ] && vs_same_proc "$P" "$T" && kill -9 $P 2>/dev/null; true; rm -f "$HOME/.vibespace/bin/.tok-$1" "$HOME/.vibespace/bin/.tok-$2"`;
}
function procIdentityShellFns() {
  return `vs_same_proc() {
  VS_SAME_WHY=unknown-identity
  case "$1" in ''|*[!0-9]*) return 1;; esac
  [ -n "$2" ] || return 1
  if [ -n "$3" ] && [ -r /proc/sys/kernel/random/boot_id ] && [ "$(cat /proc/sys/kernel/random/boot_id)" != "$3" ]; then VS_SAME_WHY=gone; return 1; fi
  vs_sp_cur=; vs_sp_state=
  if [ -r "/proc/$1/stat" ]; then
    vs_sp_st=$(cat "/proc/$1/stat" 2>/dev/null)
    vs_sp_rest=\${vs_sp_st##*) }
    vs_sp_t=$(printf '%s\\n' "$vs_sp_rest" | cut -d' ' -f20)
    [ -n "$vs_sp_st" ] && [ -n "$vs_sp_t" ] && { vs_sp_cur=l$vs_sp_t; vs_sp_state=$(printf '%s\\n' "$vs_sp_rest" | cut -d' ' -f1); }
  fi
  if [ -z "$vs_sp_cur" ]; then
    vs_sp_ps=$(LC_ALL=C LANG=C TZ=UTC0 ps -p "$1" -o lstart= 2>/dev/null); vs_sp_rc=$?
    vs_sp_ps=$(printf '%s\\n' "$vs_sp_ps" | sed 's/^ *//;s/ *$//;s/  */ /g')
    if [ -n "$vs_sp_ps" ]; then vs_sp_cur=u$vs_sp_ps; elif [ "$vs_sp_rc" != 1 ]; then VS_SAME_WHY=unknown; return 1; fi
  fi
  [ -n "$vs_sp_cur" ] || { VS_SAME_WHY=gone; return 1; }
  case "$vs_sp_cur" in u*) case "$2" in p*)
    vs_sp_old=$(ps -p "$1" -o lstart= 2>/dev/null | sed 's/^ *//;s/ *$//;s/  */ /g'); vs_sp_tok=$(printf '%s\\n' "$2" | sed 's/^p//;s/^ *//;s/ *$//;s/  */ /g')
    if [ -n "$vs_sp_old" ] && [ "$vs_sp_old" = "$vs_sp_tok" ]; then VS_SAME_WHY=same; return 0; fi
    VS_SAME_WHY=unknown; return 1;; esac;; esac
  case "$vs_sp_cur" in l*) case "$2" in l*) ;; *) VS_SAME_WHY=unknown; return 1;; esac;; *) case "$2" in u*) ;; *) VS_SAME_WHY=unknown; return 1;; esac;; esac
  [ "$vs_sp_cur" = "$2" ] || { VS_SAME_WHY=pid-recycled; return 1; }
  case "$vs_sp_state" in Z|X|x) VS_SAME_WHY=zombie; return 1;; esac
  VS_SAME_WHY=same; return 0
}
${ENDED_SH}`;
}

/** The words a WITHHELD signal reaches the user with (the no-silent-failures law): the kill answer / exit record / notice
 *  where the stop was asked. i18n = {key, params} for serverNotice; `text` = the English (journal, older clients). */
const WITHHELD_KEY = i18nKey("{name}'s process was not stopped: pid {pid} now belongs to another process (recorded {when}) — nothing of VibeSpace's is running");
function withheldWords(name, pid, when) {
  const params = { name: String(name || 'VibeSpace'), pid: String(pid), when: String(when || 'earlier') };
  return { text: WITHHELD_KEY.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key: WITHHELD_KEY, params } };
}
/** B-0bd4 U0 (主开发 r6725 / r6796 (2)): the words of a stop REFUSED because the record holds no birth (an older VibeSpace started it,
 *  or a Windows machine before its birth reader) — they say only what is KNOWN: no stop was sent, why, and what to do if it still runs
 *  (that pid may belong to it or to another program by now); the same sentence at every door of that road. `machine` = where it runs. */
const NO_BIRTH_KEY = i18nKey('No stop was sent to «{name}» on {machine}: its start was never recorded — if it still runs there, end it on that machine.');
function noBirthWords(name, machine) {
  const params = { name: String(name || 'VibeSpace'), machine: String(machine || 'this machine') };
  return { text: NO_BIRTH_KEY.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key: NO_BIRTH_KEY, params } };
}
/** B-0bd4 U1 (L-mac): a stop REFUSED because the birth could not be READ now (or was recorded by another rung) — that process may be
 *  ours or another's: no stop was sent, why, what to do if it still runs (the no-birth sentence's twin) */
const NOT_READ_KEY = i18nKey('No stop was sent to «{name}» on {machine}: its start could not be read — if it still runs there, end it on that machine.');
function notReadWords(name, machine) {
  const params = { name: String(name || 'VibeSpace'), machine: String(machine || 'this machine') };
  return { text: NOT_READ_KEY.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key: NOT_READ_KEY, params } };
}
/** B-0bd4 U1 follow (主开发 r7364): a stop REFUSED because the start WAS read and DIFFERS from the recorded one (an earlier release's
 *  form, read again its way) — that pid may be another program now: no stop was sent, and the person is asked to check it */
const DIFFERS_KEY = i18nKey("No stop was sent to «{name}» on {machine}: the start of pid {pid} differs from the recorded one (it may be another program now) — if it still runs there, end it on that machine.");   // r7511: what to do next, as its not-read twin says it, and the pid the reply carries
function differsWords(name, machine, pid) {
  const params = { name: String(name || 'VibeSpace'), machine: String(machine || 'this machine'), pid: String(pid ?? '?') };
  return { text: DIFFERS_KEY.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key: DIFFERS_KEY, params } };
}
/** B-0bd4 U1 (road B): a Stop's SECOND step (the SIGINT 2 s after the stop request) withheld — the conversation's process holds no
 *  recorded birth. Its first road (the stop request) stands; said once per conversation */
const SECOND_STEP_KEY = i18nKey("Stop's second step was not sent to «{name}»: its start was never recorded — it stops at its turn's end, or close it.");
function secondStepWords(name) {
  const params = { name: String(name || 'VibeSpace') };
  return { text: SECOND_STEP_KEY.replace(/\{(\w+)\}/g, (m, k) => params[k]), i18n: { key: SECOND_STEP_KEY, params } };
}
/** B-0bd4 U0: a device agent's ANSWER to a kill (agentd's kill-pipe-session asked with an id) → what the person who pressed is told:
 *  'stopped' — it ended, or nothing of it runs there (gone / that pid is another process now / no such session); 'no-birth' — REFUSED:
 *  its record holds no birth, never signalled (noBirthWords); 'unconfirmed' — its birth could not be read now, no answer, the link
 *  lost, an error: it may run on. An older agent answers nothing ({ok: null}, no why): 'stopped' — the frame went, as before. */
function killAnswerOutcome(r) {
  const a = r || {};
  if (a.ok === true) return 'stopped';
  if (a.ok !== false) return a.why ? 'unconfirmed' : 'stopped';
  if (a.why === 'unprovable') return 'no-birth';
  return ['gone', 'recycled', 'no-session'].includes(a.why) ? 'stopped' : 'unconfirmed';
}
/** The legacy rung's ONE line per record (B-5ee1 rung 3, retire 2026-12-01): a record an older build wrote carries no birth. */
const LEGACY_LINE = 'legacy pid record, cmdline-only — re-recorded at its next start';
const _legacySaid = new Set();
function legacyOnce(door, pid, say) {
  const key = `${door}:${pid}`;
  if (_legacySaid.has(key)) return null;
  _legacySaid.add(key);
  const line = `[proc-identity] ${door}: pid ${pid} — ${LEGACY_LINE}`;
  try { (say || ((l) => console.warn(l)))(line); } catch { }
  return line;
}

/** B-03af — A START ON THE WALL CLOCK, PAIRED IN ONE INSTANT: `ticks` (stat field 22, USER_HZ 100 after boot) put on this
 *  machine's wall clock with the boot's uptime and the wall clock read together, here — never another moment's anchor (a
 *  reader whose own start was slow, or whose time origin was stamped late, moves nothing). Wall ms, or null (no procfs, an
 *  unreadable uptime, no ticks). A wall clock stepped since that process started still moves the answer by the step: only a
 *  record in ticks (startToken) is free of it. `opts.now` = the wall clock (a suite's stand-in). */
const USER_HZ = 100;
function wallStartOf(ticks, opts) {
  const t = Number(ticks);
  if (ticks == null || ticks === '' || !Number.isFinite(t) || t < 0) return null;
  let up = NaN;
  try { up = Number(String(fs.readFileSync(`${rootOf(opts)}/uptime`, 'utf8')).split(' ')[0]); } catch { return null; }
  const wallNow = opts && typeof opts.now === 'function' ? Number(opts.now()) : Date.now();
  return Number.isFinite(up) && up > 0 && Number.isFinite(wallNow) ? Math.round(wallNow - (up * 1000 - t * (1000 / USER_HZ))) : null;
}
/** B-03af — what proves «this pid is still the process that wrote its record», read NOW in one place (the hub's boot hands it
 *  to src/conversation-facts.js adoptionProof): { proc, state, verdict, startMs }.
 *  · proc FIRST: this machine has a procfs. Without one NOTHING else is read and NO PROGRAM IS STARTED (round w57qbqw4n: the
 *    boot's restore is one synchronous pass — tokenVerdict's no-procfs rung is a `ps` per call): state and startMs null, the
 *    verdict «unknown» for a recorded birth — the caller SAYS it could not be proven, never «gone»;
 *  · verdict: tokenVerdict of the birth the record carries (`start` in startToken's form + `boot`, the boot id) — ONE clock,
 *    the kernel's start ticks under the same boot; null when the record carries none (an older writer);
 *  · state: stat field 3; startMs: the same read's start on the wall clock (wallStartOf) — read ONLY for a record with no birth
 *    (an older record's one bridge; the birth road never uses it). */
function birthReading(pid, { start = '', boot = '' } = {}, opts) {
  const born = typeof start === 'string' && start !== '';
  if (!hasProc(opts)) return { proc: false, state: null, verdict: born ? 'unknown' : null, startMs: null };
  const r = statRest(pid, opts);
  const verdict = born ? tokenVerdict(pid, start, typeof boot === 'string' ? boot : '') : null;
  return { proc: true, state: r ? r[0] : null, verdict, startMs: r && !born ? wallStartOf(r[19], opts) : null };
}

/** B-25a2's round (主开发 r9010 (e)): a process that IS a VibeSpace hub of `checkout` by its SHAPE — `node <checkout>/server.js` by its
 *  argv, or `server.js` / `./server.js` run with the checkout as its cwd; its executable node (an unreadable link: judged by its argv).
 *  The wrapper's hubShaped, for the engine: a hub started inside a job (one booting, or one with another data folder) is no stop's,
 *  nor what it runs */
// B-6eab's follow (主开发 r11626 K1): `popts.tri` — the walk's child asks 1 / 0 / -1 instead of true / false: -1 (NOT READ, never «not a
// hub») where the command line's read failed or read EMPTY (a live process inside its exec: a hub being started is exactly there), or
// a `server.js` argv's working folder could not be read. Without it the answer is as before (the wrapper's road)
function hubShapedIn(pid, checkout, popts) {
  const root = rootOf(popts), p = Number(pid), co = String(checkout || '').replace(/\/+$/, ''), tri = !!(popts && popts.tri);
  const no = tri ? 0 : false, unread = tri ? -1 : false;
  if (!pidOk(p) || !co) return no;
  try { if (!/node/i.test(String(fs.readlinkSync(`${root}/${p}/exe`)).split('/').pop())) return no; } catch { }
  let args = [];
  try { args = fs.readFileSync(`${root}/${p}/cmdline`, 'latin1').split('\0'); } catch { return unread; }
  if (tri && !args.join('')) return -1;
  if (args.includes(`${co}/server.js`)) return tri ? 1 : true;
  if (!args.some((a) => a === 'server.js' || a === './server.js')) return no;
  try { const at = fs.readlinkSync(`${root}/${p}/cwd`) === co; return tri ? (at ? 1 : 0) : at; } catch { return unread; }
}
module.exports = { hubShapedIn, endedIsZ, endedRow, hasEnded,
  childTreeOf, keptByChain, hubChain, hubChainListed, actListing, treeOf, endTree, treeLine, treeNotice, TREE_NOTICE, keepOut, keptOut,
  PROC_ROOT, UNPROVABLE, WITHHELD_KEY, LEGACY_LINE,
  hasProc, startReadableNow, startReadable, START_PROBE_MS, setProcRoot, LSTART_FORM, fromListing, readOnce, bootIdOf, starttimeOf, stateOf, commOf, pgidOf, ppidOf, statOf, statRest, envOf, identityOf, judge, sameProcess, aliveIdentity, signalIdentity, membersOf, walkWords, sparedOf, clearPoll, reportOnce, startToken,
  bootToken, tokenVerdict, tokenVerdicts, processListing, identityFromToken, shownStart, startTokShellFn, procIdentityShellFns, sshTerminateScript, withheldWords, noBirthWords, notReadWords, differsWords, secondStepWords, killAnswerOutcome, legacyOnce,
  wallStartOf, birthReading, winBirthOf, birthToken, WIN_BIRTH_MS, powershellPath, startTokenOf, birthOf, psBirthEnv,
  _resetReported: () => { _reported.clear(); _legacySaid.clear(); },
};
