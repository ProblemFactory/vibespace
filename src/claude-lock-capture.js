'use strict';
// THE LOCAL CLAUDE LOCK CAPTURE — ONE implementation for the create-time
// chain (src/ws-create.js) and the boot re-arm (src/server/boot-restore.js).
//
// A local claude session whose id the stream parser cannot adopt (TERMINAL
// mode has no parser; a restart can land inside the create-time window)
// learns its conversation id from the CLI's own lock file
// (~/.claude/sessions/<pid>.json = {pid, sessionId, cwd, startedAt}).
//
// THE WITNESS IS THE PID, NEVER THE CLOCK (2026-09-25, fork-group round 2 —
// five findings reproduced on a scratch server with a fake CLI): the server
// spawned the CLI, so it KNOWS which lock is its own — the wrapper records its
// own pid in the sidecar (<BUFFERS_DIR>/<id>.json `pid`) before it spawns the
// CLI, and the lock file is named by the CLI's pid. A lock is this session's
// iff its pid is ALIVE and DESCENDS from this session's wrapper (the §4
// discovery rule — a lock is verified by its process, not by what it says).
// Every time-window rule before this one guessed:
//   ① "the first unclaimed same-cwd lock started after my creation" handed
//      two sessions created together each other's ids whenever the later
//      one's CLI wrote its lock first (two forks of one parent; a new session
//      beside a fork) — both rows persisted the wrong id for life.
//   ② the 5 s pre-creation slack with no liveness check adopted a dead CLI's
//      leftover lock or an external same-cwd claude, and a restored pending
//      fork cleared its flag on that guess — irreversibly.
//   ③ the chain gave up after ~17 s, so a slow fork kept its parent's id for
//      life; it now stays armed (backing off) while the capture is wanted.
// Nearest-descendant wins (a `claude` the CLI itself runs from a tool is a
// deeper descendant with a lock of its own); a tie is refused. The nearest is
// found FIRST and judged after (round 4): a seed / claimed / pre-creation
// nearest lock means null, never "try the next one down" — and (round 5) so
// does a nearest lock that exists but cannot be read (torn mid-rewrite).
// THE WRITER WITNESS (round 3): a live descendant is not yet the CLI — a stale
// lock whose pid NAME was re-used by a `sleep`/git/shell child the CLI runs
// descends from the wrapper too (pids wrap ~daily on a busy box). The lock
// must have been written by the live pid: its `procStart` equals the pid's
// /proc stat field 22, or (no usable procStart) the pid is a claude by
// cli-identity (`lockWrittenByItsPid`). The start-time floor is NOT the reuse
// guard — it only drops a file that predates the session.
//
// A FORK is seeded with its PARENT's id (`--resume <parent> --fork-session`)
// until the harness announces its own. In chat the stream parser usually
// adopts it, in terminal mode only this capture can; since round 3 the capture
// runs for a pending fork in EITHER mode (a chat fork's init that landed while
// the server was down is never replayed). `lockCaptureWanted` is re-asked on
// every attempt — a parser that won the race ends it — and the seed is never a
// pick (`excludeId`), a claim (`claimedLockIds`) nor a boot-dedup key
// (`ownsItsId`).

const fs = require('fs');
const path = require('path');
const { wentOnIn } = require('./window-conversation.js');   // row B-8c35: handed on, for the pool's engine

const claudeRun = (session) => !!session && (session.backend || 'claude') === 'claude';
/** a Claude conversation on this computer: the one whose lock and transcript this machine reads */
const localClaude = (session) => claudeRun(session) && !session.host;
/** …and its terminal on a paired machine: nobody here can ever tell whose conversation it shows (its id carries no time, its transcript lies there), so nothing its start picked is saved with one (conversation-ops settlePicks) */
const neverTold = (session) => claudeRun(session) && session.mode !== 'chat' && !!session.host;

/** Should the lock capture run (still) for this session?
 *  local + claude + (no id yet | a pending fork still carrying its source's
 *  id) — in EITHER mode (round 3): a restored pending CHAT fork whose init
 *  landed while the server was down is never replayed to the stream parser,
 *  so its own lock is the only witness left. The pid witness is
 *  mode-independent; a parser that wins the race ends the chain (the
 *  predicate is re-asked on every attempt). */
function lockCaptureWanted(session) {
  if (!localClaude(session) || session._nobody) return false;   // (row B-0848: a window that is nobody has no first id to wait for: server/window-standing.js asks on its own clock)
  if (!session.claudeSessionId) return true;
  return !!session._forkRequested;
}

/** The ids other live claude sessions hold AS THEIR OWN. A pending fork's id
 *  is its source's (borrowed), so it claims nothing. */
function claimedLockIds(activeSessions, selfId) {
  const claimed = new Set();
  for (const [oid, os] of activeSessions || []) {
    if (oid !== selfId && os && os._nobody) for (const x of require('./window-standing.js').mayRunIds(os)) claimed.add(x);   // row B-0848: what the program of a window that is nobody may be running is nobody else's first id
    if (oid === selfId || !os || (os.backend || 'claude') !== 'claude' || !os.claudeSessionId) continue;
    if (os._forkRequested) continue;
    claimed.add(os.claudeSessionId);
  }
  return claimed;
}

/** PURE: which lock is this session's? `locks` = parsed lock objects (any
 *  order). `pidDepth(pid)` = how many parent hops from that pid reach THIS
 *  session's wrapper (0 / falsy = not ours, dead, or unknown). `isWriter(lock)`
 *  (captureLockId passes `lockWrittenByItsPid`) is asked only of a lock that
 *  already descends from the wrapper — the descendant may be any child of the
 *  CLI. No witness ⇒ null: a lock is never picked by cwd or by clock.
 *  TWO STEPS, IN THIS ORDER (round 4, reproduced on a scratch upgrade): first
 *  the NEAREST live wrapper-descendant lock written by its pid — that lock IS
 *  the session's CLI (a tie is refused: null, the chain asks again); only then
 *  is it judged: the fork seed (`excludeId`), an id another session holds
 *  (`claimed`) or a file older than the session (`createdAt`) ⇒ null. An
 *  UNREADABLE nearest lock (`{pid, unreadable}` from readClaudeLocks, still
 *  asked `isWriter` — with no procStart the pid must be a claude) is no answer
 *  this step either (round 5), never a reason to judge the next one down. The old
 *  one-pass filter skipped the excluded depth-1 lock and let a DEEPER one win:
 *  a restored record misread as a pending fork (its OWN id as the seed) took
 *  the lock of a `claude -p` its Bash tool ran and persisted that foreign id.
 *  A deeper lock is a child of the CLI, never the CLI — no exclusion falls
 *  through to it. */
function pickClaudeLock({ locks, createdAt, claimed, excludeId = null, pidDepth, isWriter = null, onSeed = null }) {
  if (typeof pidDepth !== 'function') return null;
  const t0 = Number(createdAt) || 0;
  let best = null, bestDepth = Infinity, tie = false;
  for (const l of locks || []) {
    if (!l) continue;
    const unreadable = !!l.unreadable || typeof l.sessionId !== 'string' || !l.sessionId;
    if (unreadable && !Number.isInteger(Number(l.pid))) continue;
    const d = Number(pidDepth(l.pid)) || 0;
    if (d <= 0) continue;
    if (isWriter && !isWriter(l)) continue; // the live pid must be the process that WROTE this file (round 3)
    if (d < bestDepth) { best = l; bestDepth = d; tie = false; }
    else if (d === bestDepth && l.sessionId !== best.sessionId) tie = true; // a placeholder's missing id differs from any real one
  }
  if (!best || tie) return null;
  // round 5: the nearest lock exists but could not be read (torn mid-rewrite)
  // ⇒ no answer this step; the lock below it is a child's, never judged.
  // (The start floor below would refuse a placeholder too — it has no
  // startedAt — but the rule is stated here, not inherited from that one.)
  if (best.unreadable || typeof best.sessionId !== 'string' || !best.sessionId) return null;
  // the CLI's own lock, judged — never skipped in favour of a deeper one (round 4)
  if (onSeed && excludeId && best.sessionId === excludeId && Number(best.startedAt) >= t0) onSeed(best); // the fork proof's sighting (forkResumedParent)
  if (excludeId && best.sessionId === excludeId) return null;
  if (claimed && claimed.has(best.sessionId)) return null;
  if (!(Number(best.startedAt) >= t0)) return null;
  return best.sessionId;
}

/** PURE — A FORK IS PROVEN BEFORE THE CHILD WRITES (B-8b7b): a pending fork
 *  whose OWN CLI (the nearest live descendant of its wrapper, written by its
 *  pid, after the create) holds its PARENT's id is a resume in disguise — a
 *  second writer on the parent's transcript (the B-4058 class). Answers that
 *  lock (its pid is the writer to stop) or null. The seed is still never a
 *  pick; this is the verdict on it. */
function forkResumedParent({ locks, createdAt, seedId, pidDepth, isWriter = null }) {
  if (!seedId) return null;
  let seen = null;
  pickClaudeLock({ locks, createdAt, claimed: null, excludeId: seedId, pidDepth, isWriter, onSeed: (l) => { seen = l; } });
  return seen;
}

/** The ownership walk: pid → its parents, up to `maxHops`, looking for the
 *  session's wrapper. A dead or unreadable pid answers 0 (liveness is part of
 *  the witness). `readPpid` is src/cli-identity.js's (procfs, or ONE ps table). */
function wrapperDepthOf(wrapperPid, readPpid, maxHops = 8) {
  const w = Number(wrapperPid);
  return (pid) => {
    let p = Number(pid);
    if (!Number.isInteger(w) || w <= 1 || !Number.isInteger(p) || p <= 1 || p === w) return 0;
    for (let d = 1; d <= maxHops; d++) {
      const q = readPpid(p);
      if (q == null || !Number.isInteger(q)) return 0;
      if (q === w) return d;
      if (q <= 1) return 0;
      p = q;
    }
    return 0;
  };
}

/** The lock dir as parsed objects; a lock without a pid field is named by
 *  its file. Round 5: an unreadable/half-written `<pid>.json` (the CLI
 *  rewrites its lock after start — 8 of 12 live locks on this box had an
 *  mtime past `startedAt`) is returned as `{pid, unreadable: true}`, never
 *  skipped: skipping it made a nested claude's deeper lock "the nearest". A
 *  file that vanished between readdir and read (the CLI exited) is skipped. */
function readClaudeLocks(dir) {
  const out = [];
  let names = [];
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.json')); } catch { return out; }
  for (const n of names) {
    const namePid = /^\d+\.json$/.test(n) ? Number(n.slice(0, -5)) : null;
    let raw;
    try { raw = fs.readFileSync(path.join(dir, n), 'utf-8'); }
    catch (e) {
      if (e && e.code === 'ENOENT') continue; // the CLI removed its lock between readdir and read
      if (namePid) out.push({ pid: namePid, unreadable: true });
      continue;
    }
    let l = null;
    try { l = JSON.parse(raw); } catch {}
    if (l && typeof l === 'object' && typeof l.sessionId === 'string' && l.sessionId) {
      if (!Number.isInteger(l.pid) && namePid) l.pid = namePid;
      out.push(l);
    } else if (namePid) {
      // round 5: a torn/half-written lock (the CLI rewrites its lock after
      // start) is a PLACEHOLDER named by its file, never silently absent —
      // otherwise the nested claude's lock below it became "the nearest"
      out.push({ pid: namePid, unreadable: true });
    }
  }
  return out;
}

/** IS THE LIVE PID THE PROCESS THAT WROTE THIS LOCK? (round 3, reproduced:
 *  a stale lock under a pid name that now belongs to a `sleep` the CLI ran
 *  descends from the wrapper, starts inside the window, and was adopted — a
 *  restored pending fork cleared its flag on it.) The §4 rule, the one
 *  session-store's isLockClaude applies to discovery: the CLI stamps its own
 *  `/proc/<pid>/stat` field 22 into `procStart` (verified byte-equal on live
 *  locks), so where the lock carries it and the pid is readable they MUST be
 *  equal — a re-used pid name cannot fake a start instant; with no usable
 *  procStart (a macOS lock writes `procStartFt`; an older CLI none) the pid
 *  must BE a claude by cli-identity's one predicate. Pure /proc reads — no
 *  spawn per lock (the fork-tax law). */
function lockWrittenByItsPid(lock, { procStartOf, isCli } = {}) {
  const pid = Number(lock && lock.pid);
  if (!Number.isInteger(pid) || pid <= 1) return false;
  const ci = (procStartOf && isCli) ? null : require('./cli-identity');
  const startOf = procStartOf || ci.procStartTicks;
  const cli = isCli || ci.isCliProcess;
  const want = lock.procStart != null && /^\d+$/.test(String(lock.procStart)) ? String(lock.procStart) : null;
  if (want) {
    const have = startOf(pid);
    if (have != null) return String(have) === want;
  }
  return !!cli(pid, 'claude');
}

/** The wrapper's own pid, from the sidecar it writes BEFORE it spawns the CLI. */
function wrapperPidOf(sidecarPath) {
  try { const m = JSON.parse(fs.readFileSync(sidecarPath, 'utf-8')); return Number.isInteger(m?.pid) ? m.pid : null; }
  catch { return null; }
}

/** ONE attempt, for either site: the session's own lock id, or null. */
function captureLockId({ session, id, activeSessions, sessionsDir, sidecarPath, readPpid, procStartOf = null, isCli = null }) {
  if (!lockCaptureWanted(session)) return null;
  const wrapperPid = wrapperPidOf(sidecarPath);
  if (!wrapperPid) return null;
  return pickClaudeLock({
    locks: readClaudeLocks(sessionsDir),
    createdAt: session.createdAt,
    claimed: claimedLockIds(activeSessions, id),
    excludeId: session._forkRequested ? session.claudeSessionId : null,
    pidDepth: wrapperDepthOf(wrapperPid, readPpid),
    isWriter: (l) => lockWrittenByItsPid(l, { procStartOf, isCli }),
  });
}

/** ONE proof step for a pending fork: the lock that betrays a resumed parent, or null. */
function captureForkProof({ session, sessionsDir, sidecarPath, readPpid, procStartOf = null, isCli = null }) {
  if (!session || !session._forkRequested || !session.claudeSessionId || !lockCaptureWanted(session)) return null;
  const wrapperPid = wrapperPidOf(sidecarPath);
  if (!wrapperPid) return null;
  return forkResumedParent({
    locks: readClaudeLocks(sessionsDir), createdAt: session.createdAt, seedId: session.claudeSessionId,
    pidDepth: wrapperDepthOf(wrapperPid, readPpid), isWriter: (l) => lockWrittenByItsPid(l, { procStartOf, isCli }),
  });
}

/** PURE: the wait before attempt `n` (0-based). Brisk while a CLI normally
 *  starts, then backing off — but never giving up while the capture is wanted
 *  (a fork whose CLI replays a big parent transcript can take far longer than
 *  the old 15-attempt window, and nothing else re-armed it). */
function captureDelay(n) {
  if (n <= 0) return 2000;
  if (n < 15) return 1000;
  if (n < 45) return 5000;
  return 30000;
}

/** Arm the chain for one live session: one attempt per `captureDelay` step
 *  until the id is adopted, the session leaves the live list (or is replaced
 *  under its id), or it no longer wants a capture. `onAdopt(lockId)` persists.
 *  Returns false when this session already has a chain. */
const ARMED = new WeakSet();
function armLockCapture({ id, session, activeSessions, attempt, onAdopt, proof = null, onResumedParent = null, schedule = setTimeout }) {
  if (!session || ARMED.has(session)) return false; // one chain per session (the boot sweep may meet a fresh create's)
  ARMED.add(session);
  let n = 0, strikes = 0;
  const step = () => {
    if (activeSessions.get(id) !== session || !lockCaptureWanted(session)) { ARMED.delete(session); return; }
    let betrayed = null;
    if (proof) { try { betrayed = proof(); } catch {} }
    // TWO consecutive sightings (~1 s apart): a lock caught mid-rewrite is never a verdict
    strikes = betrayed ? strikes + 1 : 0;
    if (strikes >= 2) { ARMED.delete(session); try { onResumedParent?.(betrayed); } catch {} return; }
    let lockId = null;
    try { lockId = attempt(); } catch {}
    if (lockId) { ARMED.delete(session); try { onAdopt(lockId); } catch {} return; }
    const t = schedule(step, captureDelay(++n));
    t?.unref?.();
  };
  const t = schedule(step, captureDelay(0));
  t?.unref?.();
  return true;
}

/** Apply a captured id to a live session. A pending fork records its source
 *  in `forkedFrom` (the stream parser's bookkeeping) and disarms. Returns the
 *  fields the caller persists into the session meta. */
function adoptCapturedId(session, sessionId) {
  const wasFork = !!session._forkRequested && !!session.claudeSessionId && session.claudeSessionId !== sessionId;
  if (wasFork) {
    const prev = session.forkedFrom || [];
    if (!prev.includes(session.claudeSessionId)) prev.push(session.claudeSessionId);
    session.forkedFrom = prev;
  }
  session.claudeSessionId = sessionId;
  session.backendSessionId = sessionId;
  if (session._forkRequested) session._forkRequested = false;
  try { const f = session._fileCheckpointsFacts; if (f && !session.host && f.why !== 'not-offered' && f.why !== 'not-chat') require('./server/file-checkpoint-chains.js').noteStart({ key: `claude:${sessionId}`, on: f.on === true, at: f.on === true ? f.at : Date.now(), keeps: f.resume === 'RESUME-KEEPS', build: f.on === true ? f.build : null }); } catch { }   // row B-437e U1b (this capture is Claude's own; a terminal or a harness without a files road notes nothing): a NEW conversation's first start opens its chain (a resume notes its start at its create; a hub restart's re-adopt is the same run: no-op)
  require('./server/sent-record.js').adoptFor(session);   // B-9a2e part 2: an id report (both callers: the create's capture, the boot's) — the sends made before the first one follow it
  return {
    backendSessionId: sessionId,
    claudeSessionId: sessionId,
    ...(wasFork ? { forkedFrom: session.forkedFrom, forkRequested: false } : {}),
  };
}

/** A persisted fork flag is PENDING only while the record still names its
 *  source (or no id at all): an adopted fork whose meta kept `forkRequested:
 *  true` must not come back from a restart as a pending fork — its OWN id
 *  would then claim nothing and could be adopted by a neighbour.
 *  With no `forkSourceId` (every record before 2.369.134), the adoption's own
 *  bookkeeping decides (round 4): the parser and adoptCapturedId push the
 *  seed into `forkedFrom` when they adopt, so a non-empty `forkedFrom` that
 *  does not name the current id means the id is the record's OWN (every chat
 *  fork a pre-.134 server adopted still carries `forkRequested: true` — that
 *  server never cleared it). Only a record with no id, or with neither a
 *  source nor any adoption trace, is still pending. */
function restoredForkPending(meta) {
  if (!meta || !meta.forkRequested) return false;
  const cur = meta.claudeSessionId || meta.backendSessionId || null;
  if (!cur) return true;
  if (meta.forkSourceId) return cur === meta.forkSourceId;
  const ff = Array.isArray(meta.forkedFrom) ? meta.forkedFrom : [];
  return !(ff.length > 0 && !ff.includes(cur));
}

/** THE CONVERSATION A FORK WAS MADE FROM (B-5a4d root, r3282) — the create road's ONE rule: the parent a fork resumes
 *  (`--fork-session`), else null. ws-create puts it on the LIVE session (`_forkSourceId`) and in the meta (`forkSourceId`) from
 *  this one function; the handed records' drawer keeps the parent out of the fork's chain by it. */
function forkSourceOf(data) {
  return data && data.fork && (data.forkedFromId || data.resumeId) ? String(data.forkedFromId || data.resumeId) : null;
}
/** THE SAME FACT FROM A RECORD (the restore's ONE rule): the meta's `forkSourceId`; a record from before 2.369.134 has none, and
 *  then restoredForkPending's own reading decides — a pre-.134 server never cleared `forkRequested` on a chat fork it adopted,
 *  and the adoption pushed the PARENT first into `forkedFrom` (the seed it resumed): a record with `forkRequested: true` whose
 *  non-empty chain does not name its current id is such a fork, and its source is the chain's first id. Anything else
 *  (a resume's implicit fork — no fork flag — or a pending one) has no source: its earlier ids are the conversation's own. */
function restoredForkSource(meta) {
  if (!meta) return null;
  if (meta.forkSourceId) return String(meta.forkSourceId);
  const cur = meta.claudeSessionId || meta.backendSessionId || null;
  const ff = Array.isArray(meta.forkedFrom) ? meta.forkedFrom.filter((x) => typeof x === 'string' && x) : [];
  return meta.forkRequested === true && cur && ff.length && !ff.includes(cur) ? ff[0] : null;
}

/** THE SAME QUESTION OF A LIVE SESSION (lane channel-withdraw verify r3,
 *  2026-09-27): does this session still carry its fork SOURCE's conversation
 *  id? `_forkRequested` alone is not the fact — it stays `true` for ever on a
 *  codex fork (nothing clears it; the wrapper_meta adoption pushes the old id
 *  into `forkedFrom`) — so the rule is `restoredForkPending`'s, read off the
 *  live fields. While it answers true the session's `claudeSessionId` is its
 *  PARENT's: a verb that records that id as an OWNER (a channel draft, a
 *  withdraw of the parent's drafts) is refused by name until the harness
 *  announces the fork's own id. */
function liveForkPending(session) {
  if (!session || !session._forkRequested) return false;
  return restoredForkPending({ forkRequested: true, claudeSessionId: session.claudeSessionId, backendSessionId: session.backendSessionId, forkSourceId: session._forkSourceId, forkedFrom: session.forkedFrom });
}

/** THE CONVERSATION ID A LIVE SESSION MAY BE ADDRESSED BY (lane channel-withdraw
 *  verify r5, 2026-09-27): its own, or none — a BORROWED id (a pending fork
 *  still carrying its parent's) is nobody's address. ONE predicate for every
 *  roster and caller resolver (server.js `liveSessions`, agent-routes'
 *  `_msgEndpoints` / `ownConversationIdOf`): listed under its parent's id a
 *  pending fork let a third session mint the pair group under the PARENT and
 *  authorize a billed turn on it, and made the parent `ambiguous` while both
 *  lived. */
function addressableId(session) {
  if (!session) return null;
  const cid = session.claudeSessionId || session.backendSessionId || null;
  return cid && !liveForkPending(session) ? cid : null;
}
/** DID CONVERSATION `id` BEGIN AT OR AFTER `since` (ms, by the clock of the machine that made the id)? An id may carry its own time (UUIDv7: every Codex thread's, and a resume keeps it).
 *  → true · false · null: an id without a time, or no time to compare it with */
function begunSince(id, since) {
  const at = require('./usage-walker.js').uuid7Ms(id);
  return at === null || !(Number(since) > 0) ? null : at >= Number(since);
}
/** a restart goes on with what the start it names still owes its Task Groups, or of what was ticked for its conversation (row B-604a): that start itself, its window's kind and its own times, or null (task-membership startCarried). `began` is by the clock that made the conversation's id, or its file */
const firstStart = (session) => (session._birthBind && session._birthBind.start) || (session._ticked && session._ticked.start) || null;
/** WHAT IS KEPT OF THE CONVERSATION THIS WINDOW SHOWS where it is not known to be its start's own (row B-16eb; the record's `begunNot`: task-membership begunNotKept) → { is: 'older' | 'cannot', … },
 *  or null. A window opened as a resume began none of what it was opened with: known by the create, asked of nobody (what it shows after that, a cleared chat's next one, is its own as before). So is a start with a flag of the program's own that brings one back, typed into its extra arguments (`why: 'typed'`): its id is null until the window shows one, and that first one is meant (conversation-ops writes it in) */
const begunNotOf = (session) => { const n = session && session._begunNot; if (!n || n.id === null) return n || null; const cid = addressableId(session); return cid && n.id === cid ? n : null; };
/** THE CONVERSATION THIS WINDOW'S OWN START BEGAN (round 572: what a key opened is that one, and no other). A chat's program has the conversation of its start. In a terminal a person can bring
 *  back an older conversation of their own BEFORE THE HUB HAS READ THE WINDOW'S FIRST ID, and the hub adopts whatever the program holds then; so there its beginning is judged against the window's, by
 *  the id where it carries its time, else as whoever knows it has said (`_begunId`, the record's `begunId`: conversation-ops settleBegun).
 *  AFTER that read nothing of it is seen: a Claude terminal of this computer is read once, about two seconds after its start (lockCaptureWanted is false once an id is held), a Codex one, here or on a paired
 *  machine, until its first thread; an older conversation picked inside the program later runs under the first id, as a member (row B-0848)
 *  → its id · null: it shows none of its own, or an older one · undefined: nothing here tells, to be asked */
function begunIdOf(session) {
  const cid = addressableId(session);
  if (!cid) return null;
  if (session._begunId === cid) return cid;
  const not = begunNotOf(session), first = firstStart(session); if (first ? first.chat : session.mode === 'chat') return not && not.why === 'typed' ? null : cid;
  if (not) return not.is === 'older' ? null : undefined;
  if (first) { const then = begunSince(cid, first.began); return then === null ? undefined : then ? cid : null; }
  const own = session.host ? null : begunSince(cid, session.createdAt);   // (another machine's clock made its ids: that machine is asked)
  return own === null ? undefined : own ? cid : null;
}
/** …the same as one word (row B-16eb): 'none' (no id of its own yet) · 'own' · 'older' · 'cannot' · 'asking'. A chat that was opened as a resume shows an older one: what is kept of it is asked first */
function begunWord(session) {
  if (session && session._nobody) return 'older';   // row B-0848: a window that is nobody shows none its start began: nothing counts, nothing is paid
  if (!addressableId(session)) return 'none';
  const not = begunNotOf(session); if (not) return not.is;
  const own = begunIdOf(session); return own === undefined ? 'asking' : own ? 'own' : 'older';
}
/** …AND WHAT IT MEANS FOR THE GROUPS THE WINDOW WAS STARTED IN: that word while the start still owes them an add (`_birthBind`), and once that has ended for good as «older» or «cannot»;
 *  else 'none': bound, taken out, or a record that owes nothing. THE ONE FACT its six readers ask (the birth pass, an early entry's move, the bind route, the store's count, a job's record, the lists' repair) */
const startWord = (session) => { if (session && session._nobody) return 'older'; const not = begunNotOf(session); return not ? not.is : session && session._birthBind ? begunWord(session) : 'none'; };
/** …the groups that start counts it in, for whoever writes them down (a job's record): none where it shows an older conversation */
const startGroupsCounted = (session) => { const { startAnswer, startGroupsOf } = require('./task-membership.js'); return session && startAnswer(startWord(session)).counts ? startGroupsOf(session) : []; };
/** …and when that start's own window opened, where a restart goes on with what it owes: this window opened after its conversation began, and by its own time that one would be an older conversation (mounts-plugins-wiring ownerStartGroups). null: its own time says it */
const startBeganThen = (session) => (session && Number((firstStart(session) || {}).began)) || null;
/** …asked of the transcript, for a terminal whose id its lock told: → true · false · null (not known, or no such terminal). `because(kind)`: why nothing can tell it */
const transcriptBegan = (session, cid, because = () => { }) => (localClaude(session) ? require('./session-store.js').transcriptBegunSince(cid, session.cwd, (firstStart(session) || { began: session.createdAt }).began, { because }) : (because('no-time'), null));
/** A FORK OF CONVERSATION `cid` THAT WAITS FOR ITS FIRST MESSAGE (row B-34bd): it shows that id until then, and the hub starts nothing of
 *  that conversation beside it (`resume-fork-waits`, src/ws-create.js). Whoever ends a session to start it again asks this BEFORE the end.
 *  `but` = the session that is to end. → that fork's session, or null */
function forkWaitingOn(sessions, cid, but = null) {
  if (cid) for (const [id, s] of sessions || []) if (id !== but && liveForkPending(s) && [s.claudeSessionId, s.backendSessionId].includes(cid)) return s;
  return null;
}

/** …and the conversation this waiting fork was made from (the id it shows), null for any other: what a grant's «left out» is judged by at five
 *  doors that ask for a live conversation (grant-model `forkOf`: an automation key's reach, a machine's exit, a connection, the use of a vault
 *  entry, a website login; a window's and a browser profile's own «all but» go by the conversation's name alone) */
const waitingForkOf = (session) => (liveForkPending(session) ? session.backendSessionId || session.claudeSessionId || null : null);

/** THE NAME A LIVE CONVERSATION HAS IN A TASK GROUP'S LIST (row B-34bd): `<program>:<its own id>` (`keyOf`: server.js sessionStatusKey), or
 *  `webui:<id>` while it has none — a fork that still carries its source's id has none: a press on it is a press on the fork. */
const memberNameOf = (session, id, keyOf) => (liveForkPending(session) ? `webui:${id}` : keyOf(session, id));

/** May this restored meta take part in the boot DEDUP (boot-restore: one
 *  socket per conversation, the losers SIGTERMed + unlinked)? Only a record
 *  that holds its id AS ITS OWN (round 3, reproduced on a scratch server): a
 *  pending fork carries its SOURCE's id, and the dedup called the parent the
 *  "stale duplicate" of its own fork — every restart inside a fork's pending
 *  window, and the update boot for every terminal fork an older server created
 *  (those kept their parent's id for life), retired the live parent. The same
 *  rule as claimedLockIds: a borrowed id is not a claim. */
function ownsItsId(meta) {
  return !!(meta && meta.claudeSessionId) && !restoredForkPending(meta);
}

const LOOK_FILES = 16;   // how many small files that look reads at a time
/** WHICH CONVERSATION A RESTORED CHAT's PROGRAM RUNS (row B-8c35; read by src/window-conversation.js): ONE LOOK at the lock folder for the chats that a start of the hub brought back and whose program has said nothing since, off the hub's loop. A lock is taken by the rule of the one
 *  capture: the nearest live program under this window's wrapper, whose number and start the file states; a folder or a file that does not read is no answer, nor is another id than the held one
 *  in a file that does not say since when (`sessionSince`, written at a clear: 主开发 r17151, on 2.1.354).
 *  `sessions` = [[server id, session]], `sidecarOf(server id)` = the wrapper's own record → how many it learned */
async function lookAtLocks(sessions, { sessionsDir, sidecarOf, readPpid, procStartOf = null, isCli = null, fsp = fs.promises }) {
  const id = (x) => typeof x === 'string' && !!x, asks = [...sessions].filter(([, s]) => localClaude(s) && s.mode === 'chat' && !s._cliSaidId && (id(s.claudeSessionId) || id(s.backendSessionId)));
  if (!asks.length) return 0;
  const json = async (fp) => { try { return JSON.parse(await fsp.readFile(fp, 'utf-8')); } catch (e) { return e && e.code === 'ENOENT' ? undefined : null; } };
  let names; try { names = (await fsp.readdir(sessionsDir)).filter((n) => /^\d+\.json$/.test(n)); } catch { return 0; }
  // a hub with some hundred chats: LOOK_FILES files at a time, and each number is asked for its parent ONCE, for every chat climbs from the same programs
  const locks = [], up = new Map(), parentOf = (p) => { if (!up.has(p)) up.set(p, readPpid(p)); return up.get(p); };
  for (let i = 0; i < names.length; i += LOOK_FILES) {
    const part = names.slice(i, i + LOOK_FILES), read = await Promise.all(part.map((n) => json(path.join(sessionsDir, n))));
    read.forEach((l, k) => { const pid = Number(part[k].slice(0, -5)); if (l !== undefined) locks.push(l && typeof l === 'object' && id(l.sessionId) ? { ...l, pid: Number.isInteger(l.pid) ? l.pid : pid } : { pid, unreadable: true }); });
  }
  let learned = 0;
  for (let i = 0; i < asks.length; i += LOOK_FILES) {
    const part = asks.slice(i, i + LOOK_FILES), sides = await Promise.all(part.map(([sid]) => json(sidecarOf(sid))));
    for (const [k, [, s]] of part.entries()) {
      const side = sides[k], wrapper = side && Number.isInteger(side.pid) ? side.pid : null; if (!wrapper) continue;
      const said = pickClaudeLock({ locks, createdAt: s.createdAt, claimed: null, pidDepth: wrapperDepthOf(wrapper, parentOf), isWriter: (l) => lockWrittenByItsPid(l, { procStartOf, isCli }) });
      if (!said || s._cliSaidId) continue;
      if (said !== (s.claudeSessionId || s.backendSessionId) && !locks.some((l) => l.sessionId === said && l.sessionSince)) continue;   // an older program's: the id it began with, not the one it resumed
      s._lockSaidId = said; learned++;
    }
  }
  return learned;
}

module.exports = {
  neverTold, lookAtLocks, wentOnIn,
  lockCaptureWanted, claimedLockIds, pickClaudeLock, wrapperDepthOf, readClaudeLocks, wrapperPidOf,
  lockWrittenByItsPid, captureLockId, forkResumedParent, captureForkProof, captureDelay, armLockCapture, adoptCapturedId, restoredForkPending, liveForkPending, addressableId, begunSince, begunIdOf, begunNotOf, begunWord, startWord, startGroupsCounted, startBeganThen, transcriptBegan, forkWaitingOn, waitingForkOf, memberNameOf, ownsItsId,
  forkSourceOf, restoredForkSource,
};
