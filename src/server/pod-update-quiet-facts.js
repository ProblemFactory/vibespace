'use strict';
// src/server/pod-update-quiet-facts.js — U7 THE QUIET RULE's FACTS (主开发 r7872 / r7875; memo «THE QUIET RULE» 1–10, lane card-door-in-chat). A REGISTRY the hub's wiring
// fills (the pod update engine is made EARLY, before the sessions and the jobs exist, and server.js gains no line: the mounts wiring
// registers its source here and the engine reads it at each look) and THE GATHERER — MEMORY ONLY: no fs, no read of the data
// folder. Each fact: true (held), false (broken), null (UNKNOWN — never quiet). Nothing it reads leaves the pod.
// NAMED GAPS (no fact in memory; said in the unit's line): an upload (POST /api/upload) or a download (GET /api/download,
// /api/download-zip) in flight — the hub holds no list of them; an update script started outside the hub writes only its disk
// lock (it runs in a terminal, whose bytes break quiet); a press inside a desktop app window may not reach the page's ping.
const TERMINAL_JOB = new Set(['done', 'failed', 'interrupted', 'missed']);
const SCHEDULE_SOON_MS = 30 * 60 * 1000;   // no one-time schedule due within 30 minutes: the road causes no «missed» report

let source = null;
/** the wiring's ONE source of the facts (a function → {look, stamps}); null takes it away */
function register(fn) { source = typeof fn === 'function' ? fn : null; }
/** the facts now, or null (no source, or it threw: every fact unknown) */
function current() { if (!source) return null; try { return source(); } catch { return null; } }

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
/** the facts of one moment → {look: {fact: true|false|null}, stamps: {person, terminal}} — each handle optional (absent ⇒ unknown) */
function gather({ sessions = null, rowOf = null, jobs = null, transfersRunning = null, selfUpdating = null, offHours = null, hoursVerdict = null, now = Date.now() } = {}) {
  const look = { waiting: true, turn: true, queue: true, cli: true, task: true, schedule: true, terminal: true, browser: true, transfer: null, updating: null, hours: true };
  const stamps = { person: 0, terminal: 0 };
  const no = (k) => { look[k] = false; };
  const unknown = (k) => { if (look[k] === true) look[k] = null; };
  if (!sessions || typeof sessions.entries !== 'function' || typeof rowOf !== 'function') {
    for (const k of ['waiting', 'turn', 'queue', 'cli', 'browser']) look[k] = null;
  } else {
    for (const [id, s] of sessions.entries()) {
      if (!s || s.isTmuxView) continue;
      stamps.person = Math.max(stamps.person, num(s._userInputAt), num(s._draftEditAt));   // a person's input or draft (memory only)
      stamps.terminal = Math.max(stamps.terminal, num(s._lastPtyDataAt));                 // any byte of any session
      let r = null;
      try { r = rowOf(id); } catch { r = null; }
      if (!r) { unknown('turn'); continue; }
      if (r.mode !== 'chat') continue;   // a terminal's turn is UNKNOWN, never idle: its last byte (the stamp) is the only witness
      if (r.turn === 'waiting' || num(r.asks) > 0) no('waiting');
      if (r.turn === 'running' || s._streamingKind === 'compacting') no('turn'); else if (r.turn == null) unknown('turn');
      if (num(r.heldPrompts) > 0 || r.handover === true) no('queue'); else if (r.heldPrompts == null) unknown('queue');
      if ((Array.isArray(r.background) && r.background.length) || (Array.isArray(r.timers) && r.timers.length) || r.goal === 'active' || (r.continue && r.continue.armed === true)) no('cli');
      else if (r.background == null || r.timers == null) unknown('cli');   // the CLI's own work unknown ⇒ NOT quiet (the design's rule)
      const b = r.browser;
      if (b && (b.drivenBy === 'person' || b.personBrowsing === true || num(b.viewers) > 0)) no('browser');
      else if (b && b.known === false) unknown('browser');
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
  try { if (typeof transfersRunning === 'function') look.transfer = transfersRunning() ? false : true; } catch { look.transfer = null; }   // r7875 (1)
  try { if (typeof selfUpdating === 'function') { const u = selfUpdating(); look.updating = u === true ? false : u === false ? true : null; } } catch { look.updating = null; }
  if (offHours && typeof offHours === 'object' && offHours.tz && typeof hoursVerdict === 'function') {
    let v = null; try { v = hoursVerdict(offHours, now); } catch { v = null; }
    look.hours = v && v.state === 'inside' ? false : v && (v.state === 'outside' || v.state === 'off') ? true : null;
  }
  return { look, stamps };
}

module.exports = { register, current, gather, SCHEDULE_SOON_MS };
