// THE SNAP-HOME SUITE's TEARDOWN (row B-ee63, lane bl-jobs; 主开发 r6546 / r6548). A run that gives its apps a PRIVATE SESSION BUS
// (dbus-run-session, XDG_RUNTIME_DIR = <home>/run — scripts/test-desktop-app-snap.mjs) has, on the apps' first use, the bus's
// own activation start the document portal (/usr/libexec/xdg-document-portal — a FUSE mount at <home>/run/doc) and the files
// service (/usr/libexec/gvfsd, which starts gvfsd-fuse — a FUSE mount at <home>/run/gvfs). A SIGKILL never lets a FUSE daemon
// unmount: its mount stayed DEAD (every walk into it answers «not connected») and the scratch closer rightly left the folder —
// 72 such mounts stood on the hub's box. At the run's end it takes down, in this order:
//   1. THE SESSION ITS OWN SPAWN MADE: the bus is started DETACHED, so that spawn made a session whose id is its pid. Its members
//      are found by the SESSION FIELD of each /proc/<pid>/stat — never a name, a pattern, a parent link or an environment —
//      through the kill law's scan (ends-by-identity procIds: the start read before the judgment and after it), and each is
//      signalled by its pid with its start time read again at the signal (endId): TERM first — the portal and gvfsd-fuse unmount
//      THEMSELVES on TERM — a bounded wait on their end AS A FACT (each identity read again), then KILL by identity what stands.
//      A service that left the session is not signalled: step 2 takes its mount, and a FUSE daemon whose mount is gone ends.
//   2. THE KNOWN MOUNT POINTS — by construction, NEVER read from a mount table (a suite that reads the real mount table is not run
//      on the hub's box): for each home the run made, exactly two, <home>/run/doc and <home>/run/gvfs, each asked of the unmount
//      program ONCE and NEVER lazily; its reply read — «not mounted» is fine and silent, «busy» is said by name and its home is LEFT.
//   3. then the scratch closer (scripts/scratch.mjs removeOwnTree), as before: it never enters another file system.
// THE ROUND's FOLLOW (主开发 r6616): F1 a session's ANCHOR is an identity too — its leader's (the spawn's pid AND start, recorded at
// the spawn) read again at the teardown: a leader now of ANOTHER start ⇒ the session is not ours, nothing in it is signalled, one
// line says so; a leader gone ⇒ the members still carrying its id are ours (the kernel keeps the number while any process holds
// it). F2 the recorded apps' sessions too (an app is started detached: its session id is its recorded pid) — every anchor's
// members in ONE scan, one TERM wait; what no record proves (the device agent's pid file holds no start) is left to the gate's
// reaper and SAID. F3 the words tell «killed at the end of TERM's bound» from «alive after KILL». F4 the hook's worst time is
// the sum of its named bounds, inside the gate's grace between its TERM and its KILL of a heavy row (hang-report HANG_KILL_MS).
// THE REAPER's COUNT lives with the reaper (scripts/scratch-sweep.mjs snapHomeMounts, over the mount-table TEXT it is handed) — it counts and names,
// it never unmounts (no tool of the gate changes the box's mount table by itself; a run ended without its exit hook leaves its
// mounts named, and they are cleared by hand). Legs: scripts/test-snap-home-teardown.mjs (fast, PURE over stand-ins).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { endId, procIds, PI } from './ends-by-identity.mjs';

/** The session id in one /proc/<pid>/stat text — the fourth field after the LAST ')' (state, ppid, pgrp, SESSION) — or null. PURE. */
export function sessionOfStat(stat) {
  const s = String(stat || ''), i = s.lastIndexOf(')');
  if (i < 0) return null;
  const n = Number(s.slice(i + 2).split(' ')[3]);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** The members of session `sid` as identities — the kill law's scan (procIds), its judge the session field ALONE. The world is
 *  handed for the legs (`scan` = procIds, `readStat`). */
export function sessionMembers(sid, { scan = procIds, readStat = (pid) => fs.readFileSync(`/proc/${pid}/stat`, 'utf8') } = {}) {
  if (!(Number(sid) > 1)) return [];
  return scan((pid) => { let st = null; try { st = readStat(pid); } catch { return false; } return sessionOfStat(st) === Number(sid); });
}

/** THE HOOK's BOUNDS (F4): TERM's wait, the wait for a KILL to land, each unmount program's own bound — their sum for a run's
 *  homes is the hook's worst time, inside the gate's grace between its TERM and its KILL (scripts/hang-report.mjs HANG_KILL_MS). */
export const TERM_BOUND_MS = 2000, KILL_WAIT_MS = 500, UNMOUNT_BOUND_MS = 1500;
export const hookWorstMs = (homes) => TERM_BOUND_MS + KILL_WAIT_MS + 2 * Math.max(0, Number(homes) || 0) * UNMOUNT_BOUND_MS;

/** The members of SEVERAL sessions in ONE scan (the kill law's procIds; the judge the session field alone) → identities, each
 *  with its `sid`. */
export function sessionsMembers(sids, { scan = procIds, readStat = (pid) => fs.readFileSync(`/proc/${pid}/stat`, 'utf8') } = {}) {
  const want = new Set((sids || []).map(Number).filter((n) => n > 1)), sidOf = new Map();
  if (!want.size) return [];
  const ids = scan((pid) => { let st = null; try { st = readStat(pid); } catch { return false; } const sid = sessionOfStat(st); if (!want.has(sid)) return false; sidOf.set(pid, sid); return true; });
  return ids.map((m) => ({ ...m, sid: sidOf.get(Number(m.pid)) }));
}

/** F1 — THE ANCHOR's VERDICT: `lead` the leader's identity recorded at the spawn, `now` its pid's identity read again (or null:
 *  gone) → 'ours' (the same start, or gone) | 'recycled' (another start: not ours) | 'unknown' (no identity was recorded). PURE. */
export function anchorVerdict(lead, now) {
  if (!lead || !(Number(lead.pid) > 1) || lead.starttime == null || lead.starttime === '') return 'unknown';
  if (!now) return 'ours';
  return String(now.starttime) === String(lead.starttime) ? 'ours' : 'recycled';
}

/** A blocking wait (an exit hook cannot await). */
export const sleepSync = (ms) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(0, ms)); };

/** ENDS a session's members: TERM each by identity; their end awaited AS A FACT (alive = the same pid AND start, read again),
 *  bounded; then KILL by identity what stands. SYNCHRONOUS. → { members, termed, killed, stood } (stood: alive after the bound). */
export function endSession(members, { end = endId, alive = (m) => PI.aliveIdentity(m) === true, sleep = sleepSync, now = Date.now, boundMs = TERM_BOUND_MS, killWaitMs = KILL_WAIT_MS, stepMs = 50 } = {}) {
  const list = Array.isArray(members) ? members : [];
  const termed = list.filter((m) => end(m, 'SIGTERM').ok);
  const t0 = now(); let left = list.filter(alive);
  while (left.length && now() - t0 < boundMs) { sleep(stepMs); left = left.filter(alive); }
  const killed = left.filter((m) => end(m, 'SIGKILL').ok);
  // F3: «alive after KILL» only when READ alive after it (a KILL lands at once but is read after a short, bounded wait)
  const t1 = now(); let after = killed.filter(alive);
  while (after.length && now() - t1 < killWaitMs) { sleep(stepMs); after = after.filter(alive); }
  return { members: list, termed, killed, stood: left, survived: after };
}

/** ENDS the sessions the run's own spawns made — each ANCHORED by the identity recorded at its spawn (F1) — plus the recorded
 *  identities `extra` (an app's part that leads no session), their members in ONE scan, ONE TERM wait (F2) → endSession's
 *  answer + `skipped` [{ lead, why }] (a session not proven ours: nothing in it signalled). */
export function endOwnSessions(leads, { extra = [], idNow = (pid) => PI.identityOf(Number(pid)), scan, readStat, ...opts } = {}) {
  const ours = [], skipped = [];
  for (const l of leads || []) {
    const v = anchorVerdict(l, l && Number(l.pid) > 1 ? idNow(l.pid) : null);
    if (v === 'ours') ours.push(Number(l.pid));
    else skipped.push({ lead: l, why: v === 'recycled' ? 'its leader\'s pid now names a process of another start — not ours, nothing in it signalled' : 'no identity was recorded for its leader — nothing in it signalled' });
  }
  const seen = new Set(), members = [];
  for (const m of [...sessionsMembers(ours, { scan, readStat }), ...(extra || []).filter((e) => e && Number(e.pid) > 1 && e.starttime != null && anchorVerdict(e, idNow(e.pid)) === 'ours' && idNow(e.pid))]) {
    if (seen.has(Number(m.pid))) continue; seen.add(Number(m.pid)); members.push({ pid: Number(m.pid), starttime: m.starttime, ...(m.sid ? { sid: m.sid } : {}) });
  }
  return { ...endSession(members, opts), skipped, anchors: ours };
}

/** The two points a home's private session mounts — by construction (XDG_RUNTIME_DIR = <home>/run), never a mount table. PURE. */
export const knownPoints = (home) => [path.join(home, 'run', 'doc'), path.join(home, 'run', 'gvfs')];

/** The unmount program's reply → { verdict: 'unmounted' | 'not-mounted' | 'busy' | 'failed', why? }. PURE. */
export function unmountVerdict(r = {}) {
  if (!r || r.error) return { verdict: 'failed', why: String((r && r.error && (r.error.code || r.error.message)) || 'no reply') };
  if (r.status === 0) return { verdict: 'unmounted' };
  const e = String(r.stderr || '').trim();
  if (/busy/i.test(e)) return { verdict: 'busy', why: e };
  if (/not found in \/etc\/mtab|not mounted|Invalid argument|No such file or directory/i.test(e)) return { verdict: 'not-mounted' };
  return { verdict: 'failed', why: e || `exit ${r.status}` };
}

/** The unmount program for a FUSE mount of this user (no privilege): fusermount3, else fusermount — or null. */
export const unmountProgram = (exists = fs.existsSync) => ['/usr/bin/fusermount3', '/bin/fusermount3', '/usr/bin/fusermount', '/bin/fusermount'].find((p) => exists(p)) || null;

/** The unmount program's arguments for one point — NEVER lazy (no -z): a mount that will not leave is said and left. PURE. */
export const unmountArgv = (point) => ['-u', point];

/** ASKS the unmount program for each home's known points, each ONCE, NEVER lazily (no -z) → { asked: [{ point, verdict, why? }],
 *  left: [homes a busy point keeps], lines: [what is said] } — «not mounted» silent. */
export function unmountKnown(homes, { program = unmountProgram(), run = (prog, argv) => spawnSync(prog, argv, { encoding: 'utf8', timeout: UNMOUNT_BOUND_MS }) } = {}) {
  const asked = [], left = [], lines = [];
  const hs = (Array.isArray(homes) ? homes : []).filter((h) => typeof h === 'string' && path.isAbsolute(h));
  if (!program) { if (hs.length) lines.push(`no fusermount on this machine — the ${hs.length * 2} known mount point(s) were not asked (a home that holds a mount is left by the scratch closer, said)`); return { asked, left, lines }; }
  for (const home of hs) {
    for (const point of knownPoints(home)) {
      const v = unmountVerdict(run(program, unmountArgv(point)));
      asked.push({ point, ...v });
      if (v.verdict === 'busy') { if (!left.includes(home)) left.push(home); lines.push(`${point} is busy — its mount stays and its home is left: ${v.why}`); }
      else if (v.verdict === 'failed') lines.push(`${point}: the unmount answered «${v.why}»`);
    }
  }
  return { asked, left, lines };
}
