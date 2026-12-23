'use strict';
// src/server/pod-update-quiet-facts.js — U7 THE QUIET RULE's FACTS (主开发 r7872 / r7875 / r8207 / r8242 / r8259; memo «THE QUIET RULE»
// 1–10, lane card-door-in-chat). A REGISTRY the hub's wiring fills (the pod update engine is made EARLY, before the sessions and the
// jobs exist, and server.js gains no line: the mounts wiring registers its source here — sourceOf below — and the engine reads it at
// each look) and THE GATHERER. Memory, plus ONE off-loop procfs pass per look (below); never the data folder. Each fact: true (held),
// false (broken), null (UNKNOWN — never quiet). Nothing it reads leaves the pod; a name it hands goes to the pod's own page only.
// WHAT IT SEES:
//   a chat conversation's turn, its asks, a held prompt or a hand-over, the CLI's own work (background, timers, an active goal, an
//   armed auto-continue): every absent or null value of its row is UNKNOWN, never «none»;
//   a SHELL TERMINAL of this pod: a program running under its shell (the shell's direct children) — the reading is one look old
//   (the look reads the last LANDED pass and starts the next); unreadable or older than two looks ⇒ unknown; a busy shell is NAMED;
//   an AGENT's own terminal screen (terminal mode): its background work cannot be read ⇒ UNKNOWN while it is open (named when it
//   alone holds the pod);
//   WORK ON THE MACHINE, by a measure that needs no name (主开发 r8259 (A)): the same pass reads the stat line of every process
//   of the pod (its number, its start, its two CPU counters — nothing else of any process is opened: no command line, no
//   environment), bounded (PROC_MAX processes; more, or a pass that fails, is UNKNOWN). A process other than the hub's own whose
//   CPU time grew by more than WORK_SHARE of the time between two passes is WORK (named by its short program name and number).
//   It catches a detached multiplexer, a nohup job, an agent's own job after its turn — whatever WORKS. It does NOT see a program
//   that only sleeps or waits (named in kb-features);
//   a person driving or watching any conversation's agent browser; a task (a service does not count: it starts again by itself),
//   a schedule due within 30 minutes;
//   A FILE TRANSFER IN FLIGHT: the explorer's copy, move and extract (files.js's own ops), an upload or a download (files.js counts
//   each request from its start to its answer's end), a request through the DAV door in flight that carries or changes a file
//   (src/webdav.js), a channel attachment's fetch, a thread's or a conversation's walk of earlier messages (the channels engine);
//   a DAV request that carries or changes a file stamps activity (a listing or a probe alone stamps nothing: a mount that only asks
//   whether the pod is there never holds it back);
//   an in-place update the hub started (its child alive); stated working hours (the channels' own guard: none stated, or the guard
//   switched off ⇒ held);
//   a CHAT on another machine runs there: the pod's restart does not end it, so its turn and its CLI's work do not break quiet; nor
//   does an ssh machine's terminal (its own dtach there outlives the pod); a prompt held for it or a hand-over toward it lives in
//   THIS hub's memory and does; a person's input there does (the stamps);
//   a TERMINAL on a PAIRED machine (row B-fb3d) ⇒ UNKNOWN while it is open, and named, as an agent's own screen on the pod: a restart
//   can cost its program — a machine with no dtach ends it with the link (whether it has one is not known here); a plain shell, or a
//   CLI whose conversation nobody can name, is met by no Resume, so the hub ends it, or asks first (src/server/dial-holds.js).
// NAMED GAPS (no fact in memory): an update script started outside the hub writes only its disk lock (it runs in a terminal or as
// a process: both seen); a press inside a desktop app window or a live browser view may not reach the page's ping; a program that
// only sleeps or waits (no CPU), outside every shell's tree.
const fs = require('fs');   // procfs only: /proc (its list), /proc/<pid>/stat, /proc/<pid>/task/<pid>/children (never the data folder)
const TERMINAL_JOB = new Set(['done', 'failed', 'interrupted', 'missed']);
const SCHEDULE_SOON_MS = 30 * 60 * 1000;   // no one-time schedule due within 30 minutes: the road causes no «missed» report
const TERM_KEEP_MS = 12 * 60 * 1000;   // a pass's reading stands for two looks and a margin; older ⇒ unknown
const TERM_READ_MS = 2000;   // one shell's procfs read's bound: not landed ⇒ unknown
const PROC_MAX = 4000;   // the processes one pass reads at most: more ⇒ unknown (主开发 r8259 (A))
const PROC_READ_MS = 10000;   // the whole table's bound: not landed ⇒ unknown
const WORK_SHARE = 0.02;   // a process whose CPU time grew by more than 2 % of the time between two passes is WORK (主开发's number)
const USER_HZ = 100;   // the clock ticks /proc counts CPU time in (Linux's USER_HZ)

let source = null;
/** the wiring's ONE source of the facts (a function → {look, stamps, named}); null takes it away */
function register(fn) { source = typeof fn === 'function' ? fn : null; }
/** the facts now, or null (no source, or it threw: every fact unknown) */
function current() { if (!source) return null; try { return source(); } catch { return null; } }

/** the harness's own declared fact (src/harnesses: spawn.loginShell — the spawn IS the user's login shell), read once per kind */
const loginShellKinds = new Map();
function declaresLoginShell(backend) {
  const k = String(backend || 'claude');
  if (!loginShellKinds.has(k)) { let v = null; try { const h = require('../harnesses').harnessOf(k); v = !!(h && h.spawn && h.spawn.loginShell === true); } catch { v = null; } loginShellKinds.set(k, v); }
  return loginShellKinds.get(k);
}
/** a SHELL terminal of this pod (its harness declares a login shell; not a paired machine's, not a tmux view): judged by its children */
const isShellTerminal = (s) => !!s && !s.isTmuxView && !s.host && (s.mode || 'terminal') !== 'chat' && declaresLoginShell(s.backend) === true;
/** a TERMINAL on a paired machine (the header): its device is on the session (src/spawn/dial.js; a restored one's from its record). Not
 *  the one a SIGN-IN there opened once no page shows it: no list names it (src/lib/sidebar.js), so nobody could end what holds the pod;
 *  its input and its bytes break quiet as any session's */
const isPairedTerminal = (s) => !!s && !!s._dialDeviceId && (s.mode || 'terminal') !== 'chat' && !(s._purpose === 'sign-in' && !(s.clients && s.clients.size > 0));
/** a pid's direct children by procfs, off the loop → [pids] | null (unreadable) */
async function childrenOf(pid) {
  try { return (await fs.promises.readFile(`/proc/${pid}/task/${pid}/children`, 'utf8')).split(/\s+/).filter(Boolean).map(Number); } catch { return null; }
}
/** PURE: one /proc/<pid>/stat line → {pid, comm, start, cpu} | null (fields 1, 2 and 22; cpu = its own two counters, 14 + 15, AND what
 *  its ended, waited-for children used, 16 + 17 — 主开发 r8270 (1): work made of many short processes shows on the long-lived parent;
 *  the name may hold spaces and parentheses) */
function parseStat(text) {
  const t = String(text || ''), i = t.indexOf('('), j = t.lastIndexOf(')');
  if (i < 0 || j < i) return null;
  const pid = Number(t.slice(0, i).trim()), f = t.slice(j + 2).split(' ');
  const utime = Number(f[11]), stime = Number(f[12]), cutime = Number(f[13]), cstime = Number(f[14]), start = Number(f[19]);
  if (!Number.isSafeInteger(pid) || pid <= 0 || ![utime, stime, cutime, cstime, start].every(Number.isFinite)) return null;
  return { pid, comm: t.slice(i + 1, j).slice(0, 32), start, cpu: utime + stime + cutime + cstime };
}
const GONE = new Set(['ENOENT', 'ESRCH']);   // the process ended between the list and its read: nothing to judge
/** the pod's process table, off the loop → Map pid → {comm, start, cpu} | null — UNKNOWN (主开发 r8270 (2)) when /proc cannot be
 *  listed, holds more than `max`, or ONE stat line cannot be read or read as a stat line for another reason than its process being
 *  gone (it is never silently left out). `readDir` / `readStat`: the procfs reads (a leg hands its own) */
async function procTable({ max = PROC_MAX, readDir = () => fs.promises.readdir('/proc'), readStat = (p) => fs.promises.readFile(`/proc/${p}/stat`, 'utf8') } = {}) {
  let names; try { names = await readDir(); } catch { return null; }
  const pids = names.filter((x) => /^\d+$/.test(x));
  if (pids.length > max) return null;
  const rows = new Map();
  let unread = false;
  for (let k = 0; k < pids.length && !unread; k += 64) {
    await Promise.all(pids.slice(k, k + 64).map(async (p) => {
      let text = null;
      try { text = await readStat(p); } catch (e) { if (!(e && GONE.has(e.code))) unread = true; return; }
      const r = parseStat(text);
      if (r) rows.set(r.pid, r); else unread = true;
    }));
  }
  return unread ? null : rows;
}
/** PURE (主开发 r8259 (A)): two passes of the table → the WORK between them. prev / next = {at, rows: Map pid → {comm, start, cpu}} or
 *  null (unread). A process matched by its number AND its start grew by its counters' difference; a new one (or a number reused with
 *  another start) grew by all it has; a process gone is nothing. `own` = the hub's own numbers (never work).
 *  → {work: true | false | null, names: ['comm (pid)'…] (the largest first)} */
function workOf(prev, next, { own = new Set(), share = WORK_SHARE, hz = USER_HZ } = {}) {
  if (!prev || !next || !(prev.rows instanceof Map) || !(next.rows instanceof Map)) return { work: null, names: [] };
  const span = next.at - prev.at;
  if (!(span > 0)) return { work: null, names: [] };
  const grew = [];
  for (const [pid, r] of next.rows) {
    if (own.has(pid)) continue;
    const p = prev.rows.get(pid), base = p && p.start === r.start ? p.cpu : 0;
    const ms = ((r.cpu - base) * 1000) / hz;
    if (ms > share * span) grew.push({ label: `${r.comm} (${pid})`, ms });
  }
  grew.sort((a, b) => b.ms - a.ms);
  return { work: grew.length > 0, names: grew.map((x) => x.label) };
}

const termSeen = new Map();   // session id → {busy: true|false|null, at}
let table = null, verdict = null, pass = null;   // the last landed table {at, rows}, its verdict {work, names, at}, the pass in flight
/** ONE PASS off the loop (passes never overlap): each shell terminal's own program (the wrapper's child, in memory: _childPid) → a
 *  program running under it? and the pod's process table → the work since the last pass. Each read bounded; unreadable ⇒ null. The
 *  look reads the last LANDED pass (gather, below). */
function refreshMachine(sessions, { readChildren = childrenOf, readProc = procTable, now = Date.now, readMs = TERM_READ_MS, procMs = PROC_READ_MS, own = new Set([process.pid]) } = {}) {
  if (pass || !sessions || typeof sessions.entries !== 'function') return pass;
  const bounded = (p, ms) => { let t = null; return Promise.race([Promise.resolve().then(p).catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), ms); if (t.unref) t.unref(); })]).finally(() => clearTimeout(t)); };
  const todo = [...sessions.entries()].filter(([, s]) => isShellTerminal(s));
  const one = async ([id, s]) => {
    const root = Number(s._childPid);
    let busy = null;
    if (Number.isSafeInteger(root) && root > 1) { const kids = await bounded(() => readChildren(root), readMs); busy = Array.isArray(kids) ? kids.length > 0 : null; }
    termSeen.set(id, { busy, at: now() });
  };
  const machine = async () => {
    const rows = await bounded(() => readProc(), procMs);
    const next = rows instanceof Map ? { at: now(), rows } : null;
    verdict = { ...workOf(table, next, { own }), at: now() };
    table = next;   // an unread pass leaves no baseline: the next one is unknown too, then judges again
  };
  pass = Promise.all([...todo.map(one), machine()]).catch(() => {}).then(() => { pass = null; for (const id of [...termSeen.keys()]) if (!sessions.has(id)) termSeen.delete(id); });
  return pass;
}
const MACHINE = Object.freeze({ kick: (sessions) => refreshMachine(sessions), seen: (id) => termSeen.get(id) || null, work: () => verdict });

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
const nameOf = (r, s) => String((r && r.name) || (s && s.name) || '').slice(0, 80);
/** a paired machine's terminal by name: every plain shell is called «Terminal», so its machine's name stands behind it — read from the
 *  machine's record by its id, the session's kept copy for a machine this hub no longer has (主开发 r15465) */
function thereName(r, s, machineName) {
  const n = nameOf(r, s); if (declaresLoginShell(s.backend) !== true) return n;
  let m = null; try { m = typeof machineName === 'function' ? machineName(s.host) : null; } catch { m = null; }
  m = String(m || s.hostName || '').slice(0, 60);
  return n && m ? `${n} (${m})` : n || m;
}
/** the facts of one moment → {look: {fact: true|false|null}, stamps: {person, terminal, dav}, named: {shell, screen, work, shellUnknown}}
 *  — each handle optional (absent ⇒ unknown). `named` goes to the pod's own page only (the engine's verdict, its read and push). */
function gather({ sessions = null, rowOf = null, jobs = null, transfersRunning = null, davActAt = null, selfUpdating = null, offHours = null, hoursVerdict = null, terminals = MACHINE, machineName = null, now = Date.now() } = {}) {
  const look = { waiting: true, turn: true, queue: true, cli: true, task: true, schedule: true, terminal: true, browser: true, transfer: null, updating: null, hours: true, work: null };
  const stamps = { person: 0, terminal: 0, dav: 0 };
  const named = { shell: [], screen: [], work: [], shellUnknown: 0 };
  const no = (k) => { look[k] = false; };
  const unknown = (k) => { if (look[k] === true) look[k] = null; };
  if (!sessions || typeof sessions.entries !== 'function' || typeof rowOf !== 'function') {
    for (const k of ['waiting', 'turn', 'queue', 'cli', 'terminal', 'browser']) look[k] = null;
  } else {
    try { if (terminals && typeof terminals.kick === 'function') terminals.kick(sessions); } catch { /* the next look asks again */ }
    for (const [id, s] of sessions.entries()) {
      if (!s || s.isTmuxView) continue;
      stamps.person = Math.max(stamps.person, num(s._userInputAt), num(s._draftEditAt));   // a person's input or draft (memory only)
      stamps.terminal = Math.max(stamps.terminal, num(s._lastPtyDataAt));                 // any byte of any session
      let r = null;
      try { r = rowOf(id); } catch { r = null; }
      const paired = !!(s.host || (r && r.host)), there = isPairedTerminal(s);
      if (!r) { if (there) { unknown('terminal'); named.screen.push(thereName(r, s, machineName)); } else if (!paired) unknown('turn'); continue; }
      const b = r.browser;   // r8207 (8): any conversation's agent browser — terminal mode too
      if (b && (b.drivenBy === 'person' || b.personBrowsing === true || num(b.viewers) > 0)) no('browser');
      else if (b === undefined || (b && b.known === false)) unknown('browser');   // null = no browser (the row maker's own word)
      // a prompt held for it, a hand-over toward it: THIS hub's memory, cut by its restart — a paired machine's too (r8259's should)
      if (num(r.heldPrompts) > 0 || r.handover === true) no('queue'); else if (r.mode === 'chat' && (r.heldPrompts == null || r.handover == null)) unknown('queue');
      if (there) { unknown('terminal'); named.screen.push(thereName(r, s, machineName)); continue; }   // B-fb3d: a restart can cost its program
      if (paired) continue;   // another machine's chat, an ssh machine's terminal: they run on there (the header)
      if (r.mode !== 'chat') {
        if (isShellTerminal(s)) {
          const t = terminals && typeof terminals.seen === 'function' ? terminals.seen(id) : null;
          if (!t || !Number.isFinite(t.at) || now - t.at > TERM_KEEP_MS || t.busy == null) { unknown('terminal'); named.shellUnknown++; }
          else if (t.busy === true) { no('terminal'); named.shell.push(nameOf(r, s)); }   // r8259: a busy shell named (the pod's own page)
        } else { unknown('terminal'); named.screen.push(nameOf(r, s)); }   // an agent's own terminal screen: its background work cannot be read
        continue;
      }
      if (r.turn === 'waiting' || num(r.asks) > 0) no('waiting'); else if (r.asks == null) unknown('waiting');
      if (r.turn === 'running' || s._streamingKind === 'compacting') no('turn'); else if (r.turn == null) unknown('turn');
      if ((Array.isArray(r.background) && r.background.length) || (Array.isArray(r.timers) && r.timers.length) || r.goal === 'active' || (r.continue && r.continue.armed === true)) no('cli');
      else if (r.background == null || r.timers == null || r.goal == null || r.continue == null) unknown('cli');   // r8207 (6): each absent value unknown
    }
  }
  const jm = (() => { try { return typeof jobs === 'function' ? jobs() : jobs; } catch { return null; } })();
  if (!jm || !jm.jobs || typeof jm.jobs.values !== 'function') { look.task = null; look.schedule = null; } else {
    for (const j of jm.jobs.values()) {
      if (!j) continue;
      if (j.kind === 'schedule' || j.kind === 'cron') { if (Number.isFinite(j.nextFireAt) && j.nextFireAt >= now && j.nextFireAt - now < SCHEDULE_SOON_MS) no('schedule'); continue; }
      if (j.kind === 'service') continue;   // a RUNNING SERVICE does not block quiet: it starts again by itself (the design's named choice)
      if (j.state === 'unverified' || (j.state === 'down' ? false : !TERMINAL_JOB.has(j.state))) no('task');
    }
  }
  try { if (typeof transfersRunning === 'function') { const x = transfersRunning(); look.transfer = x === true ? false : x === false ? true : null; } } catch { look.transfer = null; }   // r7875 (1)
  try { if (typeof davActAt === 'function') stamps.dav = num(davActAt()); } catch { stamps.dav = 0; }   // r8259 (B): a file carried through the DAV door
  try { if (typeof selfUpdating === 'function') { const u = selfUpdating(); look.updating = u === true ? false : u === false ? true : null; } } catch { look.updating = null; }
  // WORK ON THE MACHINE (r8259 (A)): the last landed pass's verdict, if it is fresh
  const w = (() => { try { return terminals && typeof terminals.work === 'function' ? terminals.work() : null; } catch { return null; } })();
  if (w && Number.isFinite(w.at) && now - w.at <= TERM_KEEP_MS) {
    if (w.work === true) { look.work = false; named.work = (Array.isArray(w.names) ? w.names : []).map((x) => String(x).slice(0, 48)); }
    else if (w.work === false) look.work = true;
  }
  // working hours: what the channels' own guard reads (src/server/channels-outbound.js: the same three settings, no working-days
  // setting in the tree — both take the guard's Monday-to-Friday). NONE STATED (no time zone set), or the guard switched off ⇒ the
  // fact HOLDS: the owner stated no hours to keep (a named choice, held by a leg)
  if (offHours && typeof offHours === 'object' && offHours.tz && typeof hoursVerdict === 'function') {
    let v = null; try { v = hoursVerdict(offHours, now); } catch { v = null; }
    look.hours = v && v.state === 'inside' ? false : v && (v.state === 'outside' || v.state === 'off') ? true : null;
  }
  return { look, stamps, named };
}

/** THE WIRING's SOURCE (mounts-plugins-wiring registers it): the handles it holds → ONE function that gathers at each call — the
 *  clock and the stated hours are read AT EACH CALL, never once (a leg calls it twice with two clocks) */
function sourceOf({ sessions, rowOf, jobs, files = () => null, channels = () => null, dav = () => null, selfUpdating, setting = () => undefined, hoursVerdict, machineName = null, now = Date.now }) {
  return () => {
    const r = (k) => { try { return setting(k); } catch { return undefined; } };
    const tz = r('channels.offHoursTz');
    return gather({
      sessions, rowOf, jobs, selfUpdating, hoursVerdict, machineName, now: now(),
      // a transfer in flight of every kind: the explorer's ops, uploads and downloads (files.js), the DAV door (src/webdav.js), a
      // channel attachment's fetch and a walk of earlier messages (the channels engine; none on this instance ⇒ nothing fetches)
      transfersRunning: () => {
        const f = files(), c = channels(), d = dav();
        const fx = f && typeof f.transfersRunning === 'function' ? f.transfersRunning() : null;
        const cx = c == null ? 0 : typeof c.fetchesInFlight === 'function' ? c.fetchesInFlight() : null;
        const dx = d == null ? null : Number.isFinite(d.inFlight) ? d.inFlight : null;
        return fx === true || (Number.isFinite(cx) && cx > 0) || (Number.isFinite(dx) && dx > 0) ? true : fx === false && cx === 0 && dx === 0 ? false : null;
      },
      davActAt: () => { const d = dav(); return d && Number.isFinite(d.actAt) ? d.actAt : 0; },
      offHours: { enabled: r('channels.guardOffHours') !== false, tz: typeof tz === 'string' ? tz.trim() : '', start: r('channels.offHoursStart') || '09:00', end: r('channels.offHoursEnd') || '18:00' },
    });
  };
}

module.exports = { register, current, gather, sourceOf, refreshMachine, refreshTerminals: refreshMachine, terminalSeen: MACHINE.seen, machineWork: MACHINE.work, parseStat, procTable, workOf, isShellTerminal,
  SCHEDULE_SOON_MS, TERM_KEEP_MS, PROC_MAX, WORK_SHARE, USER_HZ };
