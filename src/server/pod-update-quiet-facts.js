'use strict';
// src/server/pod-update-quiet-facts.js — U7 THE QUIET RULE's FACTS (主开发 r7872 / r7875; memo «THE QUIET RULE» 1–10, lane card-door-in-chat). A REGISTRY the hub's wiring
// fills (the pod update engine is made EARLY, before the sessions and the jobs exist, and server.js gains no line: the mounts wiring
// registers its source here and the engine reads it at each look) and THE GATHERER — MEMORY ONLY (one procfs read per shell terminal, off the loop): no read of the data
// folder. Each fact: true (held), false (broken), null (UNKNOWN — never quiet). Nothing it reads leaves the pod.
// WHAT IT SEES (主开发 r8207 (4) / (10)), each fact true (held) / false (broken) / null (UNKNOWN — never quiet):
//   a chat conversation's turn, its asks, a held prompt or a hand-over, the CLI's own work (background, timers, an active goal, an
//   armed auto-continue): every absent or null value of its row is UNKNOWN, never «none»;
//   a SHELL TERMINAL of this pod: a program running under its shell (the shell's direct children, read by procfs off the loop —
//   never the data folder; unreadable or older than two looks ⇒ unknown); an AGENT's own terminal screen (terminal mode): its
//   background work cannot be read ⇒ UNKNOWN while it is open; a person driving or watching any conversation's agent browser;
//   a conversation or a terminal on a PAIRED MACHINE runs on that machine: the pod's restart does not end it (the hub re-attaches
//   at its start), so it does not break quiet — a person's input there still does (the stamps);
//   a task (a service does not count: it starts again by itself), a schedule due within 30 minutes;
//   A FILE TRANSFER IN FLIGHT of every kind the hub carries: the explorer's copy, move and extract (files.js's own ops), an upload
//   or a download (files.js counts each request from its start to its answer's end — a device mount's copy is one of these or a
//   terminal's program), a channel attachment's fetch and a thread's walk of earlier messages (the channels engine's flights);
//   an in-place update the hub started (its child alive); stated working hours (the channels' own guard: none stated ⇒ held).
// NAMED GAPS (no fact in memory): an update script started outside the hub writes only its disk lock (it runs in a terminal, whose
// program is seen); a press inside a desktop app window or a live browser view may not reach the page's ping.
const fs = require('fs');   // procfs only: /proc/<pid>/task/<pid>/children (never the data folder)
const TERMINAL_JOB = new Set(['done', 'failed', 'interrupted', 'missed']);
const SCHEDULE_SOON_MS = 30 * 60 * 1000;   // no one-time schedule due within 30 minutes: the road causes no «missed» report
const TERM_KEEP_MS = 12 * 60 * 1000;   // a terminal's last landed read stands for two looks and a margin; older ⇒ unknown
const TERM_READ_MS = 2000;   // one procfs read's bound: not landed ⇒ unknown

let source = null;
/** the wiring's ONE source of the facts (a function → {look, stamps}); null takes it away */
function register(fn) { source = typeof fn === 'function' ? fn : null; }
/** the facts now, or null (no source, or it threw: every fact unknown) */
function current() { if (!source) return null; try { return source(); } catch { return null; } }

/** a SHELL terminal of this pod (not a paired machine's, not a tmux view): its program is judged by its children */
const isShellTerminal = (s) => !!s && !s.isTmuxView && !s.host && (s.mode || 'terminal') !== 'chat' && (s.backend || 'claude') === 'shell';
/** a pid's direct children by procfs, off the loop → [pids] | null (unreadable) */
async function childrenOf(pid) {
  try { return (await fs.promises.readFile(`/proc/${pid}/task/${pid}/children`, 'utf8')).split(/\s+/).filter(Boolean).map(Number); } catch { return null; }
}
const termSeen = new Map();   // session id → {busy: true|false|null, at}
let termPass = null;
/** ONE PASS off the loop (passes never overlap): each shell terminal's own program (the wrapper's child, in memory: _childPid) →
 *  a program running under it? Each read bounded; unreadable ⇒ null. The look reads the last LANDED pass (gather, below). */
function refreshTerminals(sessions, { readChildren = childrenOf, now = Date.now, readMs = TERM_READ_MS } = {}) {
  if (termPass || !sessions || typeof sessions.entries !== 'function') return termPass;
  const todo = [...sessions.entries()].filter(([, s]) => isShellTerminal(s));
  const one = async ([id, s]) => {
    const root = Number(s._childPid);
    let busy = null;
    if (Number.isSafeInteger(root) && root > 1) {
      let t = null;
      const kids = await Promise.race([Promise.resolve().then(() => readChildren(root)).catch(() => null), new Promise((r) => { t = setTimeout(() => r(null), readMs); if (t.unref) t.unref(); })]);
      clearTimeout(t);
      busy = Array.isArray(kids) ? kids.length > 0 : null;
    }
    termSeen.set(id, { busy, at: now() });
  };
  termPass = Promise.all(todo.map(one)).catch(() => {}).then(() => { termPass = null; for (const id of [...termSeen.keys()]) if (!sessions.has(id)) termSeen.delete(id); });
  return termPass;
}
const TERMINALS = Object.freeze({ kick: (sessions) => refreshTerminals(sessions), seen: (id) => termSeen.get(id) || null });

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
/** the facts of one moment → {look: {fact: true|false|null}, stamps: {person, terminal}} — each handle optional (absent ⇒ unknown) */
function gather({ sessions = null, rowOf = null, jobs = null, transfersRunning = null, selfUpdating = null, offHours = null, hoursVerdict = null, terminals = TERMINALS, now = Date.now() } = {}) {
  const look = { waiting: true, turn: true, queue: true, cli: true, task: true, schedule: true, terminal: true, browser: true, transfer: null, updating: null, hours: true };
  const stamps = { person: 0, terminal: 0 }, screens = [];   // r8242: the agent screens that hold the update back, by name (the pod's own page only)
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
      if (!r) { if (!s.host) unknown('turn'); continue; }
      const b = r.browser;   // r8207 (8): any conversation's agent browser — terminal mode too
      if (b && (b.drivenBy === 'person' || b.personBrowsing === true || num(b.viewers) > 0)) no('browser');
      else if (b === undefined || (b && b.known === false)) unknown('browser');   // null = no browser (the row maker's own word)
      if (s.host || r.host) continue;   // a PAIRED machine's: the pod's restart does not end it (the header)
      if (r.mode !== 'chat') {
        if (isShellTerminal(s)) {
          const t = terminals && typeof terminals.seen === 'function' ? terminals.seen(id) : null;
          if (!t || !Number.isFinite(t.at) || now - t.at > TERM_KEEP_MS || t.busy == null) unknown('terminal');
          else if (t.busy === true) no('terminal');
        } else { unknown('terminal'); screens.push(String(r.name || s.name || '').slice(0, 80)); }   // an agent's own terminal screen: its background work cannot be read — named
        continue;
      }
      if (r.turn === 'waiting' || num(r.asks) > 0) no('waiting'); else if (r.asks == null) unknown('waiting');
      if (r.turn === 'running' || s._streamingKind === 'compacting') no('turn'); else if (r.turn == null) unknown('turn');
      if (num(r.heldPrompts) > 0 || r.handover === true) no('queue'); else if (r.heldPrompts == null || r.handover == null) unknown('queue');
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
  try { if (typeof selfUpdating === 'function') { const u = selfUpdating(); look.updating = u === true ? false : u === false ? true : null; } } catch { look.updating = null; }
  // working hours: what the channels' own guard reads (src/server/channels-outbound.js: the same three settings, no working-days
  // setting in the tree — both take the guard's Monday-to-Friday). NONE STATED (no time zone set) ⇒ the fact HOLDS: the owner
  // stated no hours to keep (a named choice, held by a leg)
  if (offHours && typeof offHours === 'object' && offHours.tz && typeof hoursVerdict === 'function') {
    let v = null; try { v = hoursVerdict(offHours, now); } catch { v = null; }
    look.hours = v && v.state === 'inside' ? false : v && (v.state === 'outside' || v.state === 'off') ? true : null;
  }
  return { look, stamps, screens };
}

module.exports = { register, current, gather, refreshTerminals, terminalSeen: TERMINALS.seen, isShellTerminal, SCHEDULE_SOON_MS, TERM_KEEP_MS };
