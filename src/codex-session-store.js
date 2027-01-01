const fs = require('fs');
const path = require('path');
const { sideTurn } = require('./turn-state.js');   // PURE
const {
  CODEX_SESSIONS_DIR,
  extractCodexThreadMeta,
  findCodexSessionJsonlPath,
  codexRolloutLookup, codexRolloutLookupAsync, findCodexSessionJsonlPathAsync, codexFileLookup, codexFileLookupAsync, codexHeld, codexHeldAsync, codexBytesOf, fileStorageHung, codexRecordTime, notHereRecord, noteCodexTakenBack, codexNotFetched, rolloutIndexEpoch, rolloutIndexUnreadable,   // B-a60e remainder: the rollout index (never a walk on this thread)
  parseCodexSessionJsonl,
  transcriptWorkerCall, codexConversationFiles
} = require('./adapters/codex');
const STANDS = require('./copy-stands.js');   // B-1309 step A: the copies that stand still
const { readHeadText, CODEX_ROLLOUT_RE, codexThreadIdOf, codexTakenBack, codexFileIdOf, isCodexId, codexLaterFile } = require('./discovery-facts');   // B-f64b: the open-rollout walk runs in the transcript worker only (codexOpenThreads)

function getCodexHistorySessionId(session) {
  return session?.backendSessionId || session?.claudeSessionId || null;
}

function getSessionKey(session = {}) {
  const backend = session.backend || 'claude';
  const backendSessionId = session.backendSessionId || session.sessionId || session.claudeSessionId || null;
  return backendSessionId ? `${backend}:${backendSessionId}` : '';
}

function parseBufferRecords(buffer) {
  const records = [];
  for (const line of String(buffer || '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try { records.push(JSON.parse(trimmed)); } catch {}
  }
  return records;
}

// Codex LIVENESS = a rollout held open by a codex process (no lock files).
// The fd/lsof scan is ONE implementation in discovery-facts
// (listOpenCodexRolloutPaths — shared with the daemon snapshot's CO lines and
// mirrored by the ssh script); the transcript worker runs it (codexOpenThreads)
// and this file only keeps its answer.
// B-f64b: the walk NEVER runs on the main thread — not on the sync listing, not as the async road's fallback. The witness
// (test-boot-loop-hold, 33 s held at the hotfix's gate on a packed machine) was this walk on the loop with a ps per exited
// pid: the worker missed its 15 s deadline and the inline fallback walked it here. A worker that cannot answer (the pool
// down, a deadline missed, the op inline on the main thread) answers null: the kept answer stands KEPT_MAX_MS, then the
// rows say their liveness is not known (liveness: 'unknown'); a null is never kept.
let _openThreadsCache = null; // {ids, at} — external-codex detection tolerates 10s staleness easily (audit round-2)
let _openThreadsInflight = null;   // ONE walk in flight, for both roads
const KEPT_MAX_MS = 120000;   // a worker that cannot answer: the kept answer stands this long, then «not known»
const keptIds = () => (_openThreadsCache && Date.now() - _openThreadsCache.at <= KEPT_MAX_MS ? _openThreadsCache.ids : null);
/** The sync road's answer: the KEPT ids (of any age; a stale one starts the worker's walk) or null = not known yet. */
function keptOpenThreadIds() {
  const c = _openThreadsCache;
  if (!c || Date.now() - c.at >= 10000) listOpenCodexThreadIdsAsync().catch(() => null);
  return keptIds();
}
/** The worker's walk (`codexOpenThreads`), one in flight; same 10s cache → a Set of thread ids, or null = not known
 *  (the worker could not answer). */
function listOpenCodexThreadIdsAsync() {
  if (_openThreadsCache && Date.now() - _openThreadsCache.at < 10000) return Promise.resolve(_openThreadsCache.ids);
  if (_openThreadsInflight) return _openThreadsInflight;
  _openThreadsInflight = transcriptWorkerCall('codexOpenThreads', {}, () => null).then((arr) => {
    if (!Array.isArray(arr)) return keptIds();   // the worker could not answer: the kept answer (≤ KEPT_MAX_MS), else null = not known — nothing new kept
    const ids = new Set(arr);
    _openThreadsCache = { ids, at: Date.now() };
    return ids;
  }, () => null).finally(() => { _openThreadsInflight = null; });
  return _openThreadsInflight;
}

// ── B-7e2d (主开发 r11456): A CONVERSATION'S OWN THREAD, BY ITS PROCESS ──
// THE HUB STARTED THE PROCESS, SO IT KNOWS WHICH PROCESS IS ITS OWN: a local terminal codex conversation's thread is the rollout its
// OWN CLI holds open — a descendant of the conversation's wrapper, that wrapper proven by its number AND its start (the birth token
// the wrapper records for itself in its first record, read by the hub once) — never its folder, never its clock. The walk runs in the
// transcript worker (codexRolloutHolders), kept 10 s like the open ids; one walk serves every conversation waiting.
let _holdersCache = null;   // { holders, at: its answer's wall instant (its ten-second age), began: the walk's own start on the steady clock }
let _holdersInflight = null;
let _holdersInflightAt = 0;   // S1 (主开发 r11628): when the walk in flight BEGAN, on the steady clock
const steadyNow = () => performance.now();   // r11740 F1: «begun at the pick or later» read on a clock that does not step (a wall clock set back would read an older walk as newer)
function startHoldersWalk() {
  const began = steadyNow();
  const p = transcriptWorkerCall('codexRolloutHolders', {}, () => null).then((arr) => {
    if (!Array.isArray(arr)) return null;
    _holdersCache = { holders: arr, at: Date.now(), began };
    return arr;
  }, () => null).finally(() => { if (_holdersInflight === p) _holdersInflight = null; });
  _holdersInflight = p; _holdersInflightAt = began;
  return p;
}
/** The holders walk's answer (an array), or null = not known (the worker could not answer, or no process file system). */
function listCodexRolloutHoldersAsync() {
  if (_holdersCache && Date.now() - _holdersCache.at < 10000) return Promise.resolve(_holdersCache.holders);
  if (_holdersInflight) return _holdersInflight;
  return startHoldersWalk();
}
/** S1 (主开发 r11628): a holders walk that BEGAN at `t` or later — the kept one or the one in flight when it did, else a new one (after
 *  an older one in flight has ended): what a process held before `t` never judges a pick made at `t` */
function holdersWalkSince(t) {
  if (_holdersCache && _holdersCache.began >= t) return Promise.resolve(_holdersCache.holders);
  if (_holdersInflight && _holdersInflightAt >= t) return _holdersInflight;
  if (_holdersInflight) return _holdersInflight.then(() => holdersWalkSince(t), () => holdersWalkSince(t));
  return startHoldersWalk();
}
const keptHolders = () => (_holdersCache && Date.now() - _holdersCache.at <= KEPT_MAX_MS ? _holdersCache.holders : null);
/** Can this machine read a witness at all (a process file system — the holders walk's only rung on this base)? */
const witnessReadable = () => process.platform === 'linux' && require('./proc-identity').hasProc();
/** The conversation's wrapper as it recorded ITSELF at its start (PURE, over the sidecar facts src/server/wrapper-files.js
 *  readSidecarFacts reads off the loop — this module reads nothing of its own): { pid, start, boot }, or null (not written yet, no
 *  birth recorded, or a token not this machine's procfs form). The capture keeps it with the conversation once found (it does not change). */
function birthOfSidecar(f) {
  if (!f || !Number.isInteger(f.pid) || f.pid <= 1 || typeof f.pidStart !== 'string' || f.pidStart[0] !== 'l') return null;
  return { pid: f.pid, start: f.pidStart, boot: typeof f.pidBoot === 'string' ? f.pidBoot : '' };
}
/** M1 (主开发 r11625): THE SIDECAR's ANSWER, three ways — a birth; `{ noBirth: true }` for a sidecar that is THERE and records none (a
 *  wrapper older than the birth's record, a token of another form: the witness can never come, so the capture takes the picker's
 *  road at once); null = not written yet (waited for, as before). */
const sidecarBirthOf = (f) => (f ? (birthOfSidecar(f) || { noBirth: true }) : null);
// PURE — WHICH THREAD IS THE CONVERSATION'S: ownThreadOf (B-7e2d r14696: MOVED to src/discovery-facts.js — the hub's witness here and
// the device's op codex-own-thread judge with that ONE function)
const { ownThreadOf } = require('./discovery-facts');
const { turnOfItem, opensTurn, saidOf, cutOff, saidTooEarly, TOLD_TWICE } = require('./codex-turns.js');   // PURE (B-437e unit 3a): the turn a record names; what the agent said in it (r17797)
/** A live LOCAL codex conversation the hub started that has no id yet and whose wrapper is known — the ones a witness serves. */
const waitsForWitness = (s) => !!s && !s.host && s.mode !== 'chat' && !s.backendSessionId && !s.claudeSessionId && !!s._ownWrapper;   // _ownWrapper: set by the codex capture alone
/** The threads held open by the OWN process of a live hub conversation not yet adopted: threadId → { id, session } — no listing row
 *  and never «external» before its id is known (assembleCodexThreads, F1: the roster's row is its one row); no picker's candidate (F4). */
function ownedThreads(activeSessions, holders, { nobodys = false } = {}) {   // `nobodys` (row B-9a0f): also the one in front of a window that is nobody: no first conversation of it, so the list shows its row, and no neighbour's first one either
  const owned = new Map();
  if (!Array.isArray(holders)) return owned;
  for (const [id, s] of activeSessions || []) {
    if (!waitsForWitness(s) || (s._nobody && !nobodys)) continue;
    const v = ownThreadOf(s._ownWrapper, holders);
    if (v.threadId && !owned.has(v.threadId)) owned.set(v.threadId, { id, session: s });
  }
  return owned;
}
/** F4 (主开发 r11503): ONE THREAD, ONE CONVERSATION — the threads held by the OWN process of a waiting conversation other than `exceptId`
 *  (the kept holders walk): never a picker's candidate. */
function ownedThreadIds(activeSessions, exceptId = null) {
  return new Set([...ownedThreads(activeSessions, keptHolders(), { nobodys: true })].filter(([, v]) => v.id !== exceptId).map(([t]) => t));
}
/** S1 (主开发 r11625, r11628): F4's LAW AT THE PICK — while another LOCAL conversation waits for its witness, a thread the folder-and-time
 *  picker chose is adopted only on a holders walk that BEGAN AFTER the pick, and only when that walk shows the thread held by no waiting
 *  conversation's own process (as its thread, one of two, or one whose head is not read yet). A walk not known: not on this try (the
 *  picker tries again). S2 (主开发 r11742): a waiting one whose wrapper is not read yet refuses only a thread some process holds. With none waiting: at once, the picker's road as it was. Judged a
 *  tick after the pick, so a restore's pass that arms its witnesses in the same loop counts them. → Promise<boolean> */
function pickStands(activeSessions, exceptId, threadId, pickedAt = steadyNow(), walkSince = holdersWalkSince) {
  return Promise.resolve().then(() => {
    const waiting = [...(activeSessions || [])].filter(([oid, s]) => oid !== exceptId && !!s && !s.host && s._codexWitness === 'waiting' && !s.backendSessionId && !s.claudeSessionId);
    if (!threadId || !waiting.length) return true;
    return Promise.resolve(walkSince(pickedAt)).then((holders) => {
      if (!Array.isArray(holders)) return false;   // a walk not known: not yes
      // S2 (主开发 r11742): A WAITING CONVERSATION WHOSE WRAPPER IS NOT READ REFUSES ONLY A PICK WHOSE THREAD SOME PROCESS OF THIS MACHINE
      // HOLDS — a living conversation holds its own thread open (the witness's own premise), so a thread no process holds cannot be its own
      if (waiting.some(([, s]) => !s._ownWrapper) && holders.some((h) => h && h.threadId === threadId)) return false;
      return !waiting.some(([, s]) => {
        const v = ownThreadOf(s._ownWrapper, holders);   // a wrapper not read: {} — held by none of its own
        return v.threadId === threadId || (v.ambiguous || []).includes(threadId) || (v.unread || []).includes(threadId)
          || (v.held || []).includes(threadId);   // row B-9a0f: one of those its program has open behind the one in front
      });
    });
  }).catch(() => false);
}
/** THE ONE DECISION of a new codex conversation's id road (the create and the restore ask it): null — chat (its stream names its thread,
 *  H4) or an id already known; 'witness' — a LOCAL terminal conversation where a process file system can be read; 'picker' — a terminal
 *  one where none can (another machine, a hub with no process file system). */
function captureRoadOf({ mode, host, backendSessionId } = {}) {
  if (backendSessionId || mode === 'chat') return null;
  return !host && witnessReadable() ? 'witness' : 'picker';
}
/** The pace of a capture that waits: brisk while a person usually writes a first prompt, then backing off — never ending while the
 *  conversation lives without an id (its CLI writes its rollout at the first prompt, however late). */
function witnessDelay(n) { return n < 15 ? 2000 : n < 45 ? 5000 : 30000; }
const WITNESS_ARMED = new WeakSet();
// ── row B-9a0f: A TERMINAL AT REST IS ASKED NOTHING ──
// Codex takes the lock of its conversation as it starts and writes the conversation's file at the first message, so from the first lock on
// the hub knows that nobody has spoken there yet (discovery-facts frontOf `waits`): the clock above ends, and what is looked at again is
// looked at when something rang. THREE BELLS, each only asks, the locks answer: the folder of the locks changed (another conversation was
// begun or brought back there) · a hook of the program called (src/server/window-standing.js) · the terminal said that it works, or that a
// turn is over (src/server/terminal-says.js). The clock stays where a message might ring nothing: a program that has told its terminal no word
// at all, one that keeps no locks, a paired machine, a computer without process files.
const BELL_MS = Object.freeze([50, 250, 1000, 5000, 15000]);   // the looks behind a bell: a file is there some ms behind the message, on a slow disk later
const FOLDER_LOOKS = 4, HOOK_LOOKS = 2;   // …behind a change in the folder (nobody need have spoken): the first four · and how many of them a hook's call waits for
const SETTLE_MS = 100;         // one look for all that changed in the folder in that time: every Codex that shares it, and each of its helpers, writes there
const BELLS = new WeakMap();   // session → ring(word)
/** something rang for that window (`word`: somebody speaks there, so its file is on its way) → a promise, kept once it has its conversation or three looks were made, or null: nobody waits for its first id */
function ringCodex(session, word = true, at = null) { const ring = session && BELLS.get(session); return ring ? ring(word, at) : null; }   // (`at`: the moment of a change that rings for several windows. One walk begun since then answers them all)
/** is there nothing to bring back in it: its program is there and nobody has spoken yet, neither in its first conversation (which has no id here before that) nor in the one it went on to (`_nextWaits`: that one has its id at the command, and Codex writes its file at the first message)? */
const restsCodex = (session) => !!session && (session._codexRests === true ? !session.backendSessionId && !session.claudeSessionId : session._nextWaits === true && require('./window-reach.js').byLocks(session));
/** …from its first id on another bell stands for it (src/server/codex-here.js, on this hub's own computer) */
const bellOf = (session, ring) => { BELLS.set(session, ring); };
/** the window is closed: it waits for nothing any more, and no folder is watched for it. `mine`: the wait for its first id is over; where the other bell stands by then, that one goes on, and so does its watch */
function leaveCodex(session, mine = null) { if (!session) return; delete session._codexRests; if (mine && BELLS.has(session) && BELLS.get(session) !== mine) return; BELLS.delete(session); unwatchLocks(session); }
const DOORS = new Map();   // a folder of locks → { door, due, waits: the windows that wait whose program keeps its locks there }
const LOCK_NAME_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.lock$/i;
const watchesLocks = (dir, session) => !!DOORS.get(dir)?.waits.has(session), watchedLocks = (session) => [...DOORS.values()].some((d) => d.waits.has(session));
function watchLocks(dir, session, watch, schedule) {
  let d = DOORS.get(dir);
  if (!d) {
    d = { door: null, due: false, waits: new Set() }; DOORS.set(dir, d);
    d.door = watch(dir, { persistent: false }, (ev, name) => {
      if (name != null && !LOCK_NAME_RE.test(String(name)) && String(name) !== path.basename(dir)) return;   // (the folder's own coordination lock)
      if (name == null || String(name) === path.basename(dir)) { if (DOORS.get(dir) === d) DOORS.delete(dir); try { d.door?.close(); } catch { } }   // (the folder itself went, or was set aside: the next look names the one that stands)
      if (d.due) return; d.due = true;
      const t = schedule(() => { d.due = false; const at = steadyNow(); for (const s of [...d.waits]) if (!ringCodex(s, false, at)) d.waits.delete(s); }, SETTLE_MS); if (t && typeof t.unref === 'function') t.unref();
    });
  }
  d.waits.add(session);
}
function unwatchLocks(session) { for (const [dir, d] of DOORS) if (d.waits.delete(session) && !d.waits.size) { DOORS.delete(dir); try { d.door?.close(); } catch { } } }
// B-7e2d's follow (主开发 r15077): session → how many programs its dial bridge opened under it in this hub's life. An own answer whose ask
// began before the last open is about a program that ended: never adopted (the same witness asks again)
const PROGRAMS_OPENED = new WeakMap();
function noteProgramOpened(session) { PROGRAMS_OPENED.set(session, (PROGRAMS_OPENED.get(session) || 0) + 1); }
/** how many so far: a question notes it as it goes out, and its answer is judged by it (conversation-ops openedSince) */
const programsOpened = (session) => PROGRAMS_OPENED.get(session) || 0;
/** THE CAPTURE BY THE WITNESS — armed once per conversation: each try reads the wrapper's birth (once), asks the holders walk (one
 *  walk every 10 s for all of them) and judges ownThreadOf (`wrapperOf` may answer a promise: the sidecar is read off the loop); `onAdopt(threadId)` adopts
 *  and answers true (false: refused — another live conversation holds that thread). Ends when the adoption returned true or the conversation
 *  ends. The journal hears ONE line at the first minute of a wait, ONE if its own process holds two threads that are no sub-agent's,
 *  and ONE at the adoption (the conversation's id and the thread's — no name, no path). */
// B-7e2d (主开发 r14696 / r14710): `ownAsync` — a HOSTED terminal conversation's judge, its device's own answer (deviceOwnThreadAsk): it
// stands for the birth and the holders walk (those facts live on that machine) and answers ownThreadOf's shape, or { noRoad: true } (an
// agent without the op, a machine with no process file system: the capture ends and onNoBirth takes the picker's road, as the release
// does), or { fallback: true } (not yet, six asks in a row: onNoBirth takes the release's road, the asks go on behind it)
function armCodexWitness({ id, session, activeSessions, wrapperOf, onAdopt, onNoBirth = null, announce = null, holdersAsync = listCodexRolloutHoldersAsync, holdersSince = holdersWalkSince, ownAsync = null, watch = null, tells = null, log = console.log, schedule = setTimeout, now = Date.now }) {
  if (!session || WITNESS_ARMED.has(session)) return false;
  WITNESS_ARMED.add(session);
  session._codexWitness = 'waiting';
  const t0 = now();
  let n = 0, saidWait = false, saidTwo = false, saidThrow = false, refusedTid = null, roadTaken = false;   // roadTaken (r14722 (a)): the release's road already started
  // row B-9a0f: the look that is due (one at a time) · { i, word, was, heard }: what rang, how many looks behind it are spent, how the window stood as it rang, and who waits for its answer · how it stands since it rests · the one that somebody spoke in though its file never came
  let turn = 0, bell = null, stood = null, spokenIn = null;
  const over = () => activeSessions.get(id) !== session || !!session.backendSessionId || !!session.claudeSessionId;
  const shows = (rests) => { if (!!session._codexRests === rests) return; if (rests) session._codexRests = true; else delete session._codexRests; try { if (typeof announce === 'function') announce(); } catch { } };
  const answered = () => { if (bell) for (const f of bell.heard.splice(0)) f(); };
  const end = () => { turn++; answered(); leaveCodex(session, ring); WITNESS_ARMED.delete(session); if (session._codexWitness === 'waiting') delete session._codexWitness; };
  const due = (ms) => { const mine = ++turn, t = schedule(() => { if (mine === turn) step(); }, ms); if (t && typeof t.unref === 'function') t.unref(); };
  const next = () => {
    if (bell && bell.i >= HOOK_LOOKS) answered();
    if (bell && bell.i < BELL_MS.length) { due(BELL_MS[bell.i++]); return; }
    bell = null;
    if (!saidWait && now() - t0 >= 60000) { saidWait = true; log(`[session] ${id}: no codex thread held by its own process a minute in — waiting (its CLI writes its rollout at its first prompt)`); }
    due(witnessDelay(++n));
  };
  /** its program is there, and the conversation in front has no file yet (`v`: frontOf's `waits`): nothing more is asked until something rings. `watch` = the one door for a file watch (src/watch-door.js), `tells` = has this program told
   *  its terminal a word yet (src/server/terminal-says.js): handed in by the hub, for this file rides in the device agent's bundle and those do not */
  const rests = (v) => {
    if (!watch) { next(); return; }
    const at = [v.waits, ...[...v.held].sort()].join(' ');
    if (!watchesLocks(v.dir, session)) {   // what changed before the folder was watched rang nobody: one look more, begun behind the watch
      watchLocks(v.dir, session, watch, schedule); if (!bell) bell = { i: BELL_MS.length, word: false, was: at, heard: [] };
      due(BELL_MS[0]); return;
    }
    if (bell && bell.i < (bell.word ? BELL_MS.length : FOLDER_LOOKS) && (bell.word || bell.was !== at)) { if (bell.was !== at) shows(false); next(); return; }   // (a change in the folder that left this window as it was: another program's)
    if (bell && bell.word) spokenIn = v.waits;
    answered(); bell = null; stood = at; turn++;
    const told = !!tells && tells(); if (!told) due(witnessDelay(++n));
    shows(told && v.waits !== spokenIn);   // (a program that has told its terminal nothing may work at a first message by now, and nothing rang: nobody says that it has not been spoken to, for a Restart would end that turn)
  };
  const ring = (word, at) => {
    if (over()) { end(); return null; }
    if (word) shows(false);   // (somebody speaks there: whatever a look finds, a Restart ends nothing any more that it could not bring back)
    let heard = null; const done = new Promise((r) => { heard = r; });
    bell = { i: 0, word: word || !!(bell && bell.word), was: bell ? bell.was : stood, heard: [...(bell ? bell.heard : []), heard] }; turn++;
    step(at); return done;
  };
  function step(at = null) {
    const asked = turn;
    if (over()) { end(); return; }
    if (typeof ownAsync === 'function') {   // r14696: the device judges where its facts live
      const programs = PROGRAMS_OPENED.get(session);
      Promise.resolve().then(() => ownAsync()).then((v) => {
        if (over()) { end(); return; }
        if (v && v.threadId && PROGRAMS_OPENED.get(session) !== programs) { next(); return; }   // r15077: the thread of a program that ended while the ask was out
        if (v && v.noRoad) { end(); if (!roadTaken && typeof onNoBirth === 'function') onNoBirth(); return; }   // r14722 (a): one picker a conversation
        // r14710 (3): the release's road starts (its picker; its words — no «waiting» mark left to say «not matched yet» for good), the
        // asks go on behind it: an own answer that comes later still adopts while the conversation has no id
        if (v && v.fallback) { if (session._codexWitness === 'waiting') delete session._codexWitness; if (!roadTaken) { roadTaken = true; if (typeof onNoBirth === 'function') onNoBirth(); } next(); return; }
        onOwn(v || {});
      }).catch(() => next());
      return;
    }
    const birth = session._ownWrapper ? Promise.resolve(session._ownWrapper) : Promise.resolve().then(() => wrapperOf()).catch(() => null);   // read off the loop; kept once found
    birth.then((w) => {
      if (over()) { end(); return undefined; }
      if (w && w.noBirth && !session._ownWrapper) { end(); if (typeof onNoBirth === 'function') onNoBirth(); return undefined; }   // M1 (主开发 r11625): a sidecar with no birth — the picker's road, at once
      if (w && !session._ownWrapper) session._ownWrapper = w;
      if (!session._ownWrapper) { next(); return undefined; }
      return Promise.resolve().then(() => (bell ? holdersSince(at ?? steadyNow()) : holdersAsync())).then((holders) => onHolders(holders, asked));   // (behind a bell each look is a walk of its own, begun now: a kept one would answer all of them alike)
    }).catch(() => next());
  }
  function onHolders(holders, asked) {
      if (over()) { end(); return; }
      const v = ownThreadOf(session._ownWrapper, holders);
      if (asked !== turn && !v.threadId) return;   // (something rang while this look was out: the look behind that bell says what is so now)
      onOwn(v);
  }
  if (typeof ownAsync !== 'function') BELLS.set(session, ring);
  function onOwn(v) {
      if (v.threadId && v.threadId !== refusedTid) {
        // F6 (主开发 r11503): THE CAPTURE STAYS ARMED UNTIL THE ADOPTION HAS RETURNED — a throw keeps it waiting (said once by its code or
        // its name, never its message: a message can carry a path); a refusal (F4: the thread is another live conversation's) is said by
        // the adoption body and that thread is not asked again
        let ok = false;
        try { ok = onAdopt(v.threadId) === true; } catch (e) {
          if (session.backendSessionId === v.threadId) { end(); log(`[session] ${id}: codex thread ${v.threadId} adopted — held open by its own process`); try { if (typeof announce === 'function') announce(); } catch { } return; }   // S6 (主开发 r11625): the id was set before the throw — adopted, said once, every page told
          if (!saidThrow) { saidThrow = true; log(`[session] ${id}: the codex thread's adoption failed (${(e && (e.code || e.name)) || 'error'}) — still waiting`); } next(); return; }
        if (!ok) { refusedTid = v.threadId; next(); return; }
        end();
        log(`[session] ${id}: codex thread ${v.threadId} adopted — held open by its own process`);
        return;
      }
      if (v.waits && v.dir) { rests(v); return; }
      if (!bell) shows(false);
      if (v.ambiguous && !saidTwo) { saidTwo = true; log(`[session] ${id}: its own process holds ${v.ambiguous.length || 'two or more'} codex threads that are no sub-agent's — none adopted (which one is the conversation's cannot be told)`); }   // r14696: a device answers no ids
      next();
  }
  due(witnessDelay(0));
  return true;
}
/** B-7e2d (主开发 r14696 / r14710): A HOSTED TERMINAL conversation's judge (armCodexWitness's `ownAsync`) — its paired machine's own
 *  answer by the op codex-own-thread, asked by the conversation's id ALONE, on the machine's link as it stands (`deviceOf`: never a
 *  connect ladder), one ask at a time and at most one in ASK_GAP_MS. The device's answer → ownThreadOf's shape: own ⇒ { threadId } ·
 *  ambiguous ⇒ { ambiguous: [] } (a device names no ids; r14722 (b): counted, as unread is) · none (its terminal held, nothing held by
 *  it yet: no prompt typed — never counted) ⇒ {} ·
 *  an agent WITHOUT the op (its hello lacks the word: never asked, client.js) or a machine with no process file system ⇒
 *  { noRoad: true } (the release's road, at once). r14710 (3) A BOUND BACK TO THE RELEASE's ROAD: NOT YET THAT MAY NEVER END — no link
 *  up, not held (no terminal under that id), unread (a walk that cannot be read), a throw — counted, NOT_YET_ASKS in a row ⇒
 *  { fallback: true } ONCE (the release's road starts: its picker, its words); the asks go on behind it, and an own answer that comes
 *  later still adopts where the release's road allows (a conversation the picker has not given an id). */
const NOT_YET_ASKS = 6, ASK_GAP_MS = 5000;
const THREAD_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// `opening()` (row B-16eb): asked as each question goes out, it answers who hears `at`: when that machine opened this terminal, by its own clock, as the answer says it. Told while its program is on the terminal
// that started it: one that came back to a held program (src/spawn/dial-hold.js) goes out with no id, and is answered «not-held» from then on
function deviceOwnThreadAsk({ deviceOf, sid, now = Date.now, opening = null }) {
  let notYet = 0, fellBack = false, inFlight = false, lastAt = -Infinity;
  const counted = () => { if (fellBack) return {}; if (++notYet >= NOT_YET_ASKS) { fellBack = true; return { fallback: true }; } return {}; };
  return () => {
    if (inFlight || now() - lastAt < ASK_GAP_MS) return {};
    let dm = null; try { dm = deviceOf(); } catch { dm = null; }
    if (!dm || typeof dm.codexOwnThread !== 'function') return counted();   // no link up: counted
    inFlight = true; lastAt = now(); const opened = typeof opening === 'function' ? opening() : null;
    return Promise.resolve().then(() => dm.codexOwnThread(sid, { front: true, age: ASK_GAP_MS })).then((a) => {   // (`front`, row B-9a0f: an agent that knows the word answers of a terminal that came back to its program as well: a link lost before the first message ends no asking)
      const st = a && a.state; if (typeof opened === 'function' && Number(a && a.openedAt) > 0) opened(Number(a.openedAt));
      if (st === 'own' && typeof a.threadId === 'string' && THREAD_ID_RE.test(a.threadId)) return { threadId: a.threadId };
      if (st === 'no-procfs') return { noRoad: true };
      if (st === 'not-held' || st === 'unread' || !st) return counted();
      if (st === 'ambiguous') { const c = counted(); return c.fallback ? c : { ambiguous: [] }; }   // r14722 (b): two primary threads for good would never end — counted as unread is
      notYet = 0;   // none: the device holds the terminal and read the walk, and its rollout does not exist yet — never counted
      return {};
    }, (e) => (e && e.code === 'host_needs_daemon' ? { noRoad: true } : counted())).finally(() => { inFlight = false; });
  };
}
/** The listing entry shape of a thread the worker's last metas walk read (name, cwd, kind…) — null when that walk has not seen it. */
function keptThreadEntryOf(threadId) {
  const metas = _keptThreadMetas && Array.isArray(_keptThreadMetas.metas) ? _keptThreadMetas.metas : [];
  const m = metas.find((x) => x && x.threadId === threadId);
  if (!m) return null;
  return { backendSessionId: m.threadId, sessionId: m.threadId, name: m.name || m.agentNickname || m.agentRole || '', cwd: m.cwd || '', sourceKind: m.sourceKind || null, agentKind: m.agentKind || 'primary', agentRole: m.agentRole || '', agentNickname: m.agentNickname || '', parentThreadId: m.parentThreadId || null };
}
// THE REFUSAL'S WORDS FOR A TERMINAL CODEX CONVERSATION WITH NO ID (H8): true for its mode, its state
const CID_NOT_MATCHED = "VibeSpace has not matched this conversation to its CLI's session file yet — try again in a minute (its CLI writes that file at its first prompt)";
const CID_NOT_MATCHABLE = "VibeSpace could not match this conversation to its CLI's session file — a hub restart tries again";   // F2: reached only on a hub with no process file system, where the restore's road does try
const CID_ELSEWHERE = "VibeSpace cannot match a terminal conversation on another machine to its CLI's session file — this hub reads only its own machine's session files; a conversation started in chat mode names its id itself";   // F2 (主开发 r11503): no restart is promised — the restore skips another machine's conversation
/** The sentence a verb that needs the conversation's id answers with, for a terminal codex conversation; null = not this mode's (the
 *  caller's own sentence stands). While its capture runs: not matched yet; once a capture that has no witness (a remote host, a machine
 *  without a process file system) ended: the true way out. */
function codexIdWhy(session) {
  if (!session || session.mode === 'chat' || session.backendSessionId || session.claudeSessionId) return null;   // the flags below: set by the codex capture alone
  if (session._codexWitness === 'waiting') return CID_NOT_MATCHED;
  if (session.host && session._codexCaptureEnded) return CID_ELSEWHERE;   // F2: another machine — nothing on this hub reaches its file; S2 (主开发 r11625): said once its picker ENDED (while it tries — a shared home can match — «not matched yet»)
  if (session._codexPicking) return CID_NOT_MATCHED;
  if (session._codexCaptureEnded) return CID_NOT_MATCHABLE;
  return null;
}

// ── The rollout walk (S3 hot path) ──
// Every 5s /api/sessions poll used to readdir the whole ~/.codex/sessions
// tree + head-read every rollout ON THE LOOP (an NFS home stalled the whole
// instance per poll). Now: (1) the walk keeps a PER-DIRECTORY mtime cache —
// a directory whose mtime is unchanged (and older than 2s: coarse NFS
// timestamps) reuses its cached listing, no readdir; (2) extractCodexThreadMeta
// keeps its per-file mtime cache; (3) the whole thing runs in the transcript
// worker for the poll (listCodexThreadsAsync) so the main thread only pays
// for the structured-clone of the small meta array. The sync listCodexThreads
// (user-action consumers: capture, migration map, spawn baseline) is
// unchanged in behaviour and shares the same functions.
const _dirCache = new Map(); // dir -> { mtimeMs, dirs: [names], files: [names] }
const DIR_CACHE_MAX = 4096;
const DIR_CACHE_SETTLE_MS = 2000;
const _dirStats = { hits: 0, misses: 0 };
function _listDirCached(dir) {
  let st;
  try { st = fs.statSync(dir); } catch { return null; }
  const hit = _dirCache.get(dir);
  // SETTLEDNESS IS A PROPERTY OF THE CAPTURE, NOT OF THE LOOKUP. The guard
  // exists because directory mtimes are coarse (1s on many filesystems, NFS
  // included): a listing taken while the current mtime tick was still open
  // may miss a sibling created in that same second — and that sibling never
  // bumps the mtime again. Evaluating `now - mtime > 2s` at LOOKUP time (the
  // 2.369 shape) trusted such a capture FOREVER once the clock passed
  // mtime+2s: a rollout created in the same second as its neighbour never
  // appeared in the session list (the poll is 5s, so the window is always
  // over by the next lookup). Record it at FILL time instead — an unsettled
  // capture is re-read on the next lookup until it is taken settled.
  if (hit && hit.mtimeMs === st.mtimeMs && hit.settled) { _dirStats.hits++; return hit; }
  _dirStats.misses++;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
  const dirs = [], files = [];
  for (const e of entries) {
    if (e.isDirectory()) dirs.push(e.name);
    else if (e.isFile() && CODEX_ROLLOUT_RE.test(e.name)) files.push(e.name);
  }
  // plain before compressed so a thread with both lists its .jsonl (2.369 zst)
  files.sort((a, b) => (a.endsWith('.zst') ? 1 : 0) - (b.endsWith('.zst') ? 1 : 0));
  const rec = { mtimeMs: st.mtimeMs, dirs, files, settled: Date.now() - st.mtimeMs > DIR_CACHE_SETTLE_MS };
  _dirCache.set(dir, rec);
  if (_dirCache.size > DIR_CACHE_MAX) _dirCache.delete(_dirCache.keys().next().value);
  return rec;
}
function dirCacheStats() { return { ..._dirStats, size: _dirCache.size }; }

/** Pass 1: walk the sessions tree, extract every thread's meta (first wins
 *  per threadId), collect the forkedFrom chains. Pure facts — no session
 *  state — so the worker can run it and the main thread assembles.
 *  B-437e unit 1 B1: A CONVERSATION TAKEN BACK IS ONE CARD, whatever day folder its files lie in (the first one the walk met won, so the
 *  card's time and name hung on the folders' order): its EARLIEST file names it — a later one opens with what came after the
 *  take-back — and its PRESENT one gives its time (discovery-facts.js codexLaterFile; part A's rule for a paired machine). `takenBack`:
 *  the files a take-back began, by path — the hub's rollout index learns them from this walk (noteCodexTakenBack).
 *  `homes` (row B-333c, a deletion's question alone): every record under these homes, the archived ones too, and `unread`: how many folders and heads could not be read, for none of them may be a branch that nobody saw */
function collectCodexThreadMetas({ homes = null } = {}) {
  const byThread = new Map();   // a conversation → { first, last } of { fp, meta }
  const takenBack = [];
  const mergedThreadIds = new Set();
  let unread = 0; const stack = [CODEX_SESSIONS_DIR], roots = new Set(), realOf = (d) => { try { return fs.realpathSync(d); } catch (e) { if (!e || (e.code !== 'ENOENT' && e.code !== 'ENOTDIR')) unread++; return null; } };
  if (homes) { stack.length = 0; for (const h of homes) for (const x of ['sessions', 'archived_sessions']) { const d = realOf(path.join(h, x)); if (d && !roots.has(d)) { roots.add(d); stack.push(d); } } }
  while (stack.length) {
    const current = stack.pop();
    const rec = _listDirCached(current);
    if (!rec) { if (homes) unread++; continue; }
    for (const d of rec.dirs) stack.push(path.join(current, d));
    for (const f of rec.files) {
      const fp = path.join(current, f), meta = extractCodexThreadMeta(fp);
      if (!meta.threadId) { if (homes && !emptyFile(fp) && headNotKnown(fp, meta)) unread++; continue; }
      if (codexTakenBack(f)) takenBack.push(fp);
      const at = byThread.get(meta.threadId);
      if (!at) byThread.set(meta.threadId, { first: { fp, meta }, last: { fp, meta } });
      else if (codexLaterFile(fp, at.last.fp)) at.last = { fp, meta };
      else if (codexLaterFile(at.first.fp, fp)) at.first = { fp, meta };
      else continue;   // another name of a file it has (.jsonl beside .jsonl.zst): the first one met, as before
      // Collect forkedFrom from JSONL metadata (persisted across session lifecycle)
      for (const forkId of meta.forkedFrom || []) mergedThreadIds.add(forkId);
    }
  }
  const metas = [...byThread.values()].map(({ first, last }) => (first === last || first.fp === last.fp ? first.meta : { ...first.meta, updatedAt: last.meta.updatedAt }));
  return { metas, mergedThreadIds: [...mergedThreadIds], ...(takenBack.length ? { takenBack } : {}), ...(homes ? { unread } : {}) };
}
/** A HEAD THAT NAMES NO CONVERSATION: is it not known what it says? Not read, or its first record is not whole (being written now, or longer than the part that is read). One that was read and says nothing is a file of a Codex from before the record that
 *  names one, or none of Codex's: it can name no other file, so it is nobody's branch */
const headNotKnown = (fp, meta) => { if (meta.failed) return true; try { const head = readHeadText(fp, 262144); return !head.includes('\n') && (!head || Date.now() - fs.statSync(fp).mtimeMs < HALF_MS); } catch { return true; } };   // ('': its first line goes on behind the part that was read, of a compressed one too)
const HALF_MS = 10 * 60000;   // …and one half line that nobody has gone on with for so long is all that file will ever hold (the disk was full, the machine went off)
/** nothing was written into it yet, or it is gone by now: no branch */
const emptyFile = (fp) => { try { return fs.statSync(fp).size === 0; } catch (e) { return !!e && e.code === 'ENOENT'; } };

/** row B-9a0f: THE CONVERSATIONS AN OPEN TERMINAL OF THIS COMPUTER HAS OPEN THOUGH ITS WINDOW GOES BY ANOTHER, OR BY NONE: Codex lets go of none before it ends. They run inside VibeSpace, so none of them is «external»: the card says which terminal, and a start of one is asked there (window-standing refusedBy) */
function openInTerminals(activeSessions) {
  const W = require('./window-reach.js'), ids = new Set();
  for (const [, s] of activeSessions || []) if (W.byLocks(s) && !s.host) { const n = W.nobodyOf(s); for (const x of [...W.openIn(s), ...(n ? [n.was, n.named] : [])]) if (x) ids.add(x); }
  return ids;
}
/** Pass 2: metas + live sessions + open rollouts → the session-list entries
 *  (merged fork sources hidden; live/external/stopped status). */
function assembleCodexThreads({ metas, mergedThreadIds }, { activeSessions, openThreadIds, livenessUnknown = false, owned = null }) {
  const sessions = [];
  const activeByThreadId = new Map(), inTerminals = openInTerminals(activeSessions);
  const merged = new Set(mergedThreadIds || []);
  for (const [id, session] of activeSessions || []) {
    if (session.backend !== 'codex') continue;
    const threadId = session.backendSessionId || session.claudeSessionId;
    if (!threadId) continue;
    activeByThreadId.set(threadId, { id, session });
    for (const forkId of session.forkedFrom || []) if (forkId !== session._forkSourceId) merged.add(forkId);   // (the one it is a branch of stands for itself, as in session-store handedIdsOf)
  }
  for (const meta of metas) {
    if (merged.has(meta.threadId)) continue;
    const active = activeByThreadId.get(meta.threadId);
    // B-7e2d F1 (主开发 r11503): a thread found ONLY through its waiting owner's own process emits NO row — the roster's row of that
    // conversation (keyed by its window: no thread id yet) is its one row on the page until the adoption, and the thread stays out of
    // the external set; after the adoption the listing's row and the roster's meet by the thread id, as every conversation's do
    if (!active && owned && owned.has(meta.threadId)) continue;
    const isExternal = !active && openThreadIds.has(meta.threadId) && !inTerminals.has(meta.threadId);
    sessions.push({
      backend: 'codex',
      backendSessionId: meta.threadId,
      sessionId: meta.threadId,
      sessionKey: getSessionKey({ backend: 'codex', backendSessionId: meta.threadId }),
      cwd: meta.cwd || '',
      startedAt: meta.updatedAt || Date.now(),
      status: active ? 'live' : (isExternal ? 'external' : 'stopped'),
      ...(livenessUnknown && !active ? { liveness: 'unknown' } : {}),   // B-f64b: the liveness walk has not answered — SAID (the card: «still checking»), its row's actions as a stopped one
      name: meta.name || meta.agentNickname || meta.agentRole || '',
      source: meta.source || null,
      sourceKind: meta.sourceKind || null,
      agentKind: meta.agentKind || 'primary',
      agentRole: meta.agentRole || '',
      agentNickname: meta.agentNickname || '',
      parentThreadId: meta.parentThreadId || null,
      forkedFromId: meta.forkedFromId || null,                 // codex's own fork parent (0.153 thread/fork, sub-agent spawn) — NOT hidden: it is its own conversation
      forkedFromOrdinal: Number.isInteger(meta.forkedFromOrdinal) ? meta.forkedFromOrdinal : null,
      historyMode: meta.historyMode || null,
      webuiId: active?.id || null,
      webuiName: active?.session?.name || null,
      webuiMode: active?.session?.mode || null,
    });
  }
  sessions.sort((a, b) => b.startedAt - a.startedAt);
  return sessions;
}

/** The fork ancestry a thread's read-only view prepends, oldest → newest
 *  (codex 0.153 paginated forks). Two sources, ONE list:
 *   · the wrapper's `forked_from` chain (superseded ids of THIS conversation
 *     — merged whole, exactly as before; the fingerprint dedup absorbs the
 *     twin records a copied history carries)
 *   · codex's OWN `forked_from_id` parents whose boundary is KNOWN — a
 *     'Referenced' fork's rollout holds none of the parent's records, only
 *     `history_base.end_ordinal_exclusive` / `forked_from_ordinal_exclusive`
 *     (parent-numbered): the parent's records below it ARE the fork's
 *     history, its later turns belong to the parent alone.
 *  Entry = { id, untilOrdinal|null } (null = whole file). A sub-agent's
 *  `subagent_history_start_ordinal` is child-numbered and its rollout already
 *  copies the inherited context, so it never adds an ancestor here.
 *  B-437e unit 1 B1 (measured on the real Codex 0.177.3): THE HISTORY IS A LIST OF FILES. A conversation taken back in Codex's own
 *  terminal goes on in a NEW file that copies nothing; its `history_base` names the file the turn lies in — by that file's OWN id —
 *  and where in it (`end_ordinal_exclusive`, `end_byte_offset`), and a fork of such a conversation names a file the same way. So the
 *  walk steps by FILE id and counts what it has seen by file id: the conversation's own earlier file is no circle, and a file between
 *  that a second take-back passed over is never read. An entry's `id` stays the CONVERSATION's (every record's tag: the page's marks
 *  and the usage key); `fileId` is there only where the file's own id is another, `endOffset` only where Codex wrote the byte place.
 *   · A fork with NO base (an older Codex) names its parent's conversation: that is the conversation's FIRST file — its own id is the
 *     conversation's — ON PURPOSE: nothing says which file it was, and no such Codex ever made a second one before the fork.
 *   · Two ids in the name and no base: its first turn was taken back. Nothing came before; nothing is missing.
 *   · A superseded id (the wrapper's chain) is merged whole: its PRESENT file and that conversation's own earlier files.
 *  BOUNDS: 8 forks up, and 64 files a take-back began. `partial.gap` — the walk ended before the beginning: 'missing' (a file it names
 *  is not on this machine, or the files name each other in a circle), 'unread' (it is here, and nothing says how far the history goes in
 *  it: neither an ordinal nor a byte place) or 'depth' (a bound cut it): the page SAYS so where the history
 *  starts (gapRecord); `partial.gapOwn`: it ended at one of this conversation's own files and its present one was begun by a take-back, so
 *  where the held part does not reach back to it the oldest page says it (codexEarlierFiles' `before`) and this read does not. ONE CONVERSATION's FILES SHARE ONE RESIDENT (B2,
 *  adapters/codex.js codexHeld): what each of them gives is decided where they are read, by their real bytes, never in this walk. A
 *  fork's parent past its own bound is read from its tail and nothing is said of the rest, as before. `partial.present`: the file
 *  the walk started from — a take-back seen a moment later belongs to the next read, never to this one's earlier files. */
const FORKS_UP = 8, TAKEN_BACK_UP = 64;
function resolveCodexForkAncestry(threadId, wrapperChain = [], { partial = null } = {}) {
  const w = ancestryWalk(threadId, wrapperChain);
  let r = w.next();
  while (!r.done) { const got = r.value.file ? codexFileLookup(r.value.id) : codexRolloutLookup(r.value.id); if (!got.known && partial) partial.unknown = true; r = w.next(got); }
  if (partial) { const { files, ...said } = r.value; Object.assign(partial, said); }
  return r.value.files;
}
/** B-a60e remainder: the same, each rollout AWAITED in the rollout index (an asynchronous road: never a walk on this thread);
 *  `partial.unknown` = a rollout of the chain was «not known yet» after the bounded wait */
async function resolveCodexForkAncestryAsync(threadId, wrapperChain = [], { partial = null } = {}) {
  const w = ancestryWalk(threadId, wrapperChain);
  let r = w.next();
  for (let n = 1; !r.done; n++) {
    const got = await (r.value.file ? codexFileLookupAsync(r.value.id) : codexRolloutLookupAsync(r.value.id));
    if (!got.known && partial) partial.unknown = true;
    if (n % 4 === 0) await new Promise((res) => setImmediate(res));   // each step reads one file's head: a long chain never holds the loop
    r = w.next(got);
  }
  if (partial) { const { files, ...said } = r.value; Object.assign(partial, said); }
  return r.value.files;
}
/** B-437e unit 1 B2: THE EARLIER FILES OF ONE CONVERSATION — its own alone, never a fork's parent's (another conversation's lines) — for the
 *  roads that read by line: older pages, the turn map, the search on disk → { files: oldest first, each { fp, untilOrdinal, endOffset } up
 *  to where the history left it, before: why there are no more ('missing' | 'unread' | 'depth') where there should be, else null }; null: it has one
 *  file and nothing is missing (no name is asked, no disk read). It reads each file's head: a hub asks it in the transcript worker (r15241),
 *  with `known`, the paths its own memory has; one that stands is taken, and only for another is the finder asked.
 *  A HEAD THAT WAS NOT READ IS NEVER «NOTHING BEFORE IT» (it gives no thread id): a read that failed refuses the ask by name, as a file
 *  that could not be read (it stood: never «not there»), and one that can never be read here is said in the page, 'unread'. */
const NEVER_READ_HERE = new Set(['EZSTBIG', 'EZSTUNSUPPORTED', 'EZSTHEAD']);   // compressed, and not to be unpacked here (the last: nor yet, where it is still being written)
/** what one file goes on from, by its head → { base } (null: nothing before it) | { base: null, unread: true } (its first record cannot be read here: compressed, longer than the part read, or not written whole); a read that failed throws */
function codexGoesOnFrom(fp) {
  const m = extractCodexThreadMeta(fp);
  if (m.threadId) return { base: m.historyBase };
  if (m.failed && !NEVER_READ_HERE.has(m.failed.code)) throw Object.assign(new Error(`the head of a file of the conversation could not be read (${m.failed.code || 'no code'})`), { code: 'transcript-unreadable' });
  return { base: null, unread: true };
}
async function codexEarlierFiles(threadId, fp, known = []) {
  if (!fp || !codexTakenBack(fp)) return null;
  const files = [], seen = new Set([codexFileIdOf(fp)]), conv = codexThreadIdOf(fp);
  let before = null;
  for (let at = fp; ;) {
    const { base, unread } = codexGoesOnFrom(at);
    if (unread && codexTakenBack(at)) before = 'unread';   // a first file's name says that it is the first
    if (!base) break;
    if (seen.has(base.fileId)) { before = 'missing'; break; }
    seen.add(base.fileId);
    const near = known.find((f) => (codexFileIdOf(f) || path.basename(f).replace(/\.jsonl(?:\.zst)?$/, '')) === base.fileId && fs.existsSync(f)), got = near ? { fp: near, known: true } : await codexFileLookupAsync(base.fileId);
    if (!got.fp || (base.untilOrdinal === null && base.endOffset === null)) { if (got.known) before = got.fp ? 'unread' : 'missing'; break; }
    if ((codexThreadIdOf(got.fp) || base.fileId) !== conv) break;   // a first file's copy (a paired machine's) bears its id alone
    if (files.length >= TAKEN_BACK_UP) { before = 'depth'; break; }
    files.unshift({ fp: got.fp, untilOrdinal: base.untilOrdinal, endOffset: base.endOffset });
    at = got.fp;
    if (files.length % 4 === 0) await new Promise((res) => setImmediate(res));
  }
  return files.length || before ? { files, before } : null;
}
/** B-437e unit 1 B2: WHEN THE TURNS A TAKE-BACK TOOK OUT WERE WRITTEN → { spans, missed }. `spans`: [{ after, before }] in ms, each open at both
 *  ends: from the last record the history keeps of the file it went back to (0: its very first turn was taken back) to the first record of
 *  the file it went on in. Read from the files themselves, whatever a bounded read of them holds: a compressed one behind the held part
 *  has no copy, and a look alone does not make one, so it is unpacked here first (主开发 r16162). A worker's road (the search index, whose
 *  rows were laid while those turns stood). A file refused for good, or a record with no time, gives no span. `missed`: a time that may
 *  still come was not read: 'passes' (the disk, an unpacking not done in its time) or 'node' (compressed, and this Node cannot unpack) — the
 *  asker is not done with this conversation */
async function codexTakenBackSpans(threadId) {
  const ZP = require('./zst-plain.js'), partial = {}, spans = [];
  resolveCodexForkAncestry(threadId, [], { partial });
  let missed = partial.headLate ? 'passes' : null;
  const timeOf = async (fp, cut) => {
    for (let n = 1; ; n++) {
      try { return codexRecordTime(fp, cut); } catch (e) { if (n > 3 || e.code !== 'EZSTNOTREADY') throw e; }
      await ZP.unpackedHere(fp);
    }
  };
  for (const { fp, base, cut } of partial.steps || []) {
    const letGo = ZP.hold([fp, base]);
    try {
      const before = await timeOf(fp), after = base ? await timeOf(base, cut) : 0;
      if (Number.isFinite(after) && before > after) spans.push({ after, before });
    } catch (e) {
      if (!e.code) throw e;
      if (e.code === 'EZSTUNSUPPORTED') missed = missed || 'node';
      else if (!ZP.STAYS.includes(e.code)) missed = 'passes';
    } finally { letGo(); }
  }
  return { spans, missed };
}
/** The ancestry's one rule: a generator that asks for a path ({ id, file: by a file's own id, else a conversation's present one }) and is
 *  answered { fp, known } — the two roads above share it → { files: the entries oldest first, gap: null | 'missing' | 'unread' | 'depth', gapOwn, present,
 *  steps: this conversation's own take-backs, the latest first: { fp: the file it went on in, base: the file it went back to | null, cut },
 *  headLate: a head that may still be read ended the steps (it was refused for a cause that passes, or the present file has just begun),
 *  later: the present file's name where it is not here (a paired machine's, not fetched: codexNotFetched) } */
function* ancestryWalk(threadId, wrapperChain) {
  const slots = new Map();   // a superseded id of this conversation → its entries, oldest first
  for (const id of Array.isArray(wrapperChain) ? wrapperChain : []) if (id && id !== threadId && !slots.has(id)) slots.set(id, []);
  const native = [], steps = [], seen = new Set();
  let gap = null, gapOwn = false, present = null, headLate = false;
  const entry = (id, fileId, untilOrdinal, endOffset) => ({ id, untilOrdinal, ...(fileId && fileId !== id ? { fileId } : {}), ...(Number.isInteger(endOffset) ? { endOffset } : {}) });
  /** the files before this one, back to the beginning; `within`: only its own conversation's (a superseded id's) */
  function* before(fp, conv, put, within) {
    let forks = 0, files = 0;
    const ends = (why, own) => { if (!gap || (gapOwn && !own)) { gap = why; gapOwn = own; } };   // the one the pages do not say wins
    while (fp) {
      seen.add(codexFileIdOf(fp) || fp);
      const m = extractCodexThreadMeta(fp);
      if (!m.threadId && codexTakenBack(fp)) { ends('unread', !within && !forks && codexTakenBack(present)); if (!within) headLate = !forks && (m.failed ? !NEVER_READ_HERE.has(m.failed.code) : fp === present && !!m.begun); return; }   // its head was not read: said, and no step — what was taken back there is not known (never «all before it»)
      const base = m.historyBase || (m.forkedFromId && Number.isInteger(m.forkedFromOrdinal) ? { fileId: isCodexId(m.forkedFromId) ? m.forkedFromId : null, untilOrdinal: m.forkedFromOrdinal, endOffset: null } : null);
      const back = !within && !forks && codexTakenBack(fp), own = !within && !forks && !!m.historyBase && codexTakenBack(present);   // own: where the walk over its earlier files alone (codexEarlierFiles) ends too
      if (!base) { if (back) steps.push({ fp, base: null, cut: null }); return; }
      if (seen.has(base.fileId)) { if (!within) ends('missing', own); return; }
      if (within && !m.historyBase) return;   // an older fork's parent is another conversation
      const got = yield { id: base.fileId, file: true };
      const here = !!got.fp && got.fp !== fp;
      if (!here || (base.untilOrdinal === null && base.endOffset === null)) { if (got.known && !(within && m.forkedFromId)) ends(here ? 'unread' : 'missing', own); return; }
      if (back) steps.push({ fp, base: got.fp, cut: base });
      const id = codexThreadIdOf(got.fp) || base.fileId;
      if (within && id !== conv) return;
      if (id !== conv ? ++forks > FORKS_UP : ++files > TAKEN_BACK_UP) { ends('depth', own); return; }
      put(id, entry(id, base.fileId, base.untilOrdinal, base.endOffset));
      fp = got.fp; conv = id;
    }
  }
  if (threadId) present = (yield { id: threadId, file: false }).fp || null;
  if (threadId) yield* before(present, String(threadId), (id, e) => (slots.get(id) || native).unshift(e), false);
  for (const [id, own] of slots) {
    if (own.length) continue;   // a parent this thread's own files name as well: cut where they say, never whole beside it
    const { fp } = yield { id, file: false };
    own.push(entry(id, fp && codexFileIdOf(fp), null, null));
    yield* before(fp, id, (_, e) => own.unshift(e), true);
  }
  return { files: [...native, ...[...slots.values()].flat()], gap, gapOwn, present, steps, headLate, later: codexNotFetched(threadId, present) };
}
/** B-437e unit 1 B1: THE HISTORY BEGINS AFTER ITS BEGINNING, and says so where it starts — the hub's own record in the first place of the
 *  merged read (no file has it, no time: nothing sorts before it), drawn as the notice line a record too large to read already is. */
const gapRecord = (why) => ({ ...notHereRecord(why), bound: TAKEN_BACK_UP });
const withGap = (records, why) => { if (why) records.unshift(gapRecord(why)); return records; };
/** …and a file in the middle that could not be unpacked, said in ITS place: `holes` [{ fp, after }] — after the last record of the files before it */
const withHoles = (records, holes) => { for (const h of holes) { const i = records.findIndex((r) => (Date.parse(r.timestamp || '') || 0) > h.after); records.splice(i < 0 ? records.length : i, 0, h.record || notHereRecord('unread', h.fp)); } return records; };   // `record`: a line of another kind that has its place there (a copy that stands still: B-1309 step A)
const lastTimeOf = (records) => Date.parse((records[records.length - 1] || {}).timestamp || '') || 0;   // of a MERGED list: it lies by time, a record that says none first, so its last one says the latest there is
/** which notice this read's start owes: `held` = adapters/codex.js codexHeld's answer over the files it read */
const gapSaid = (gap, held) => (gap && gap.gap && (!gap.gapOwn || held.whole) ? gap.gap : null);

/** Keep only the records below a parent-numbered boundary. Records without a
 *  top-level `ordinal` (pre-0.153 rollouts, wrapper buffer copies) are kept —
 *  the boundary can only speak about records that carry one. */
function cutRecordsAtOrdinal(records, untilOrdinal) {
  if (!Number.isInteger(untilOrdinal)) return records;
  return (records || []).filter((r) => !Number.isInteger(r?.ordinal) || r.ordinal < untilOrdinal);
}

/** Per-record FILE provenance for a merged read. CodexSessionMessages
 *  concatenates several rollouts (fork ancestry + the thread's own file), so a
 *  record's ledger thread id is a fact about the FILE it came from — never
 *  about the reader's session: the usage walker keys `cx:<file uuid>:<cum>`
 *  per FILE, and a reader-wide id keyed every parent-half token_count of a
 *  merged fork read `cx:<child>:…` (0/30 parent messages matched the parent's
 *  ledger; two collided with real child events — round-3 verifier, real
 *  rollouts). The tag is NON-ENUMERABLE: it never reaches JSON.stringify
 *  (fingerprints, wire payloads, caches) and survives the sort copy below.
 *  Buffer (live) records are deliberately left untagged — they follow the
 *  normalizer's in-stream default (wrapper_meta.threadId = the file the
 *  wrapper writes), see codex-message-manager._adoptThreadId. */
const RECORD_THREAD_KEY = '__threadId';
function tagOne(record, tid) {   // B-f3f9: one record's tag, as tagRecordThread sets it
  if (record && typeof record === 'object') Object.defineProperty(record, RECORD_THREAD_KEY, { value: tid, enumerable: false, configurable: true, writable: true });
}
function tagRecordThread(records, threadId) {
  if (!threadId) return records;
  const tid = String(threadId);
  for (const r of records || []) {
    if (r && typeof r === 'object') Object.defineProperty(r, RECORD_THREAD_KEY, { value: tid, enumerable: false, configurable: true, writable: true });
  }
  return records;
}
function recordThreadOf(record) {
  return record && typeof record === 'object' && typeof record[RECORD_THREAD_KEY] === 'string' && record[RECORD_THREAD_KEY] ? record[RECORD_THREAD_KEY] : null;
}

/** sortRecords' two steps, apart (lane resume-all-paced, L2: the merge's generator decorates in steps — the copy and the
 *  Date.parse of 68 000 records were 66–133 ms of ONE loop turn — and only the numeric sort runs whole) */
function decorateForSort(record, idx) {
  const copy = { ...record, __idx: idx, __ts: Date.parse(record.timestamp || '') || 0 };
  const tid = recordThreadOf(record);
  if (tid) Object.defineProperty(copy, RECORD_THREAD_KEY, { value: tid, enumerable: false, configurable: true, writable: true }); // the spread drops non-enumerables
  return copy;
}
const sortCompare = (a, b) => (a.__ts - b.__ts) || (a.__idx - b.__idx);
function sortRecords(records) {
  return records.map(decorateForSort).sort(sortCompare);
}

/** The webui id a user record is FINGERPRINTED by, in every spelling a producer
 *  uses. ONE spelling, so the fingerprint and the twin rule can never disagree
 *  about which copies are id-keyed.
 *  `webui_queue_id` IS one of them (round 2, 2026-09-07): it is the app-server's
 *  clientUserMessageId for the submission whose bubble we wrote — for an
 *  INHERITED queue item that value is literally the webui msgId the wrapper we
 *  replaced minted, so the two spellings name the same submission and belong in
 *  the same namespace. Keying it on CONTENT instead (round 1) silently deleted a
 *  steered message: two inherited items with the SAME text in one turn hashed
 *  identically and the second was dropped on rebuild — two bubbles live, one
 *  after a reload, in the exact scenario this code exists to fix. */
function userRecordIdentity(payload) {
  return payload.webui_msg_id || payload.webuiMsgId || payload.client_msg_id || payload.clientMsgId
    || payload.webui_queue_id || payload.webuiQueueId || '';
}

/** Codex's OWN id for a user message — `msg_…`, minted per SUBMISSION.
 *  A user record that carries none of our markers is codex's copy, and its
 *  identity is this id, never its text: MEASURED on the local rollout corpus
 *  (89 files), the turn-scoped CONTENT key deleted 133 real user messages on
 *  reload — every collision a different `id` AND a different `create_time`,
 *  i.e. 133 distinct submissions, zero genuine duplicates. Cross-file dedup
 *  (a native fork replays its parent's records) survives because a fork REUSES
 *  the parent's ids (measured: 4/4 and 9/9 shared on real fork chains).
 *  Pre-0.15x rollouts wrote no id (144/572 records, all in files ≤2026-05, none
 *  mixed) — those fall back to the content key, i.e. their behaviour is
 *  byte-identical to before. */
function codexRecordIdentity(payload) {
  return typeof payload.id === 'string' && payload.id ? payload.id : '';
}

function recordFingerprint(record, turnId) {
  if (!record || typeof record !== 'object') return null;
  if (record.type === 'session_meta') return `session_meta:${record.payload?.id || ''}`;
  if (record.type === 'turn_context') return `turn_context:${record.payload?.turn_id || record.payload?.turnId || ''}`;
  if (record.type === 'wrapper_meta') return `wrapper_meta:${record.payload?.threadId || ''}:${record.payload?.activeTurnId || ''}`;
  if (record.type === 'server_request') return `server_request:${record.payload?.id}`;
  if (record.type === 'server_request_resolved') return `server_request_resolved:${record.payload?.id}:${record.payload?.decision || ''}`;
  const payload = record.payload || {};
  if (record.type === 'response_item') {
    if (payload.type === 'message' && payload.role === 'user') {
      const webuiMsgId = userRecordIdentity(payload);
      if (webuiMsgId) return `${turnId}:response_item:user:${webuiMsgId}`;
      // Codex's own copy: keyed by the id IT minted for this submission (see
      // codexRecordIdentity). Separate namespace — a `msg_…` and a webui id
      // are different id spaces, and the ours↔codex twin is retired by the
      // CLAIM below, never by a shared key.
      const codexId = codexRecordIdentity(payload);
      if (codexId) return `${turnId}:response_item:user#codex:${codexId}`;
      // NEITHER side has an id: a pre-0.15x rollout record, or a copy of OURS
      // whose webui id arrived empty (the wrapper writes `webui_msg_id:
      // msg.msgId || ''`). Content is the only fact left — but the two
      // PRODUCERS stay in separate namespaces, so `seen` can only ever collapse
      // copies of ONE producer's record. That is what makes "a record dropped
      // as a duplicate has already had its twin effect applied" true, and with
      // it the round-2 claim leak (a claim short-circuited by `seen` and never
      // retired, which later deleted an unrelated message) structurally
      // impossible. The ours↔codex pair is retired by the CLAIM, as everywhere.
      return `${turnId}:response_item:user#${userRecordIsOurs(payload) ? 'ours' : 'codex'}:${userContentKey(payload) || ''}`;
    }
    const key = payload.call_id || payload.callId || payload.role || payload.type || 'item';
    // Strip volatile fields — the SAME item serializes differently on each
    // side: the wrapper's buffer copy carries item_id, the rollout JSONL copy
    // carries id + internal_chat_message_metadata_passthrough instead. Any of
    // them surviving into the fingerprint made buffer/JSONL twins never dedup
    // (assistant text rendered twice in a row on every attach). webui_peer is
    // the wrapper's peer-message marker (buffer copy only; codex's rollout
    // copy of the same user message has just the text) — same twin rule, or
    // every delivered peer message rendered twice after a restart.
    // thread_id/turn_id ride ONLY the wrapper's copy (B-7473 item context) —
    // stripped for exactly the same reason. The webui user markers are listed
    // here for a record that carries one WITHOUT being a `message`/user pair
    // (the branch above owns every user message and always returns): a marker
    // must never be the difference between our copy and codex's, wherever it
    // rides.
    const { item_id, itemId, id, internal_chat_message_metadata_passthrough, webui_peer, webui_queue_id, webuiQueueId, webui_queue_via, webui_after_commit, webuiAfterCommit,
      webui_no_commit, webuiNoCommit, webui_msg_id, webuiMsgId, client_msg_id, clientMsgId, thread_id, turn_id, ...stablePayload } = payload;
    return `${turnId}:response_item:${payload.type}:${key}:${JSON.stringify(stablePayload)}`;
  }
  if (record.type === 'event_msg') {
    const key = payload.turn_id || payload.turnId || payload.call_id || payload.callId || payload.item_id || payload.itemId || payload.type || 'event';
    const { item_id, itemId, id, internal_chat_message_metadata_passthrough, thread_id, turn_id, ...stablePayload } = payload;
    return `${turnId}:event_msg:${payload.type}:${key}:${JSON.stringify(stablePayload)}${payload.type === 'wrapper_says' ? ':' + record.timestamp : ''}`;   // B-a134: the same sentence said twice in one turn is two
  }
  return null;
}

/** A turn_context the WRAPPER synthesized, as opposed to codex's own rollout
 *  copy: ours has always carried `modelPinned` (2.369.32) and now says so
 *  outright. The distinction decides which copy wins the fold below. */
function isWrapperTurnContext(record) {
  const p = record?.payload || {};
  return p.wrapper === true || p.modelPinned !== undefined;
}

/** The wrapper's own copy of a settings record (r2 review). codex's rollout
 *  copy of `thread_settings_applied` carries NINE thread_settings keys
 *  (model_provider_id, approvals_reviewer, collaboration_mode,
 *  permission_profile…) where ours carries five, so the two can never share a
 *  fingerprint — without the marker a rebuilt history holds an unattributable
 *  twin of codex's own record. */
function isWrapperSettingsRecord(record) {
  return record?.payload?.wrapper === true;
}

/** The VALUES a settings record states, as one string — the twin key for the
 *  fold below. Deliberately only the fields both spellings carry. */
function settingsSignature(record) {
  const s = record?.payload?.thread_settings || record?.payload?.threadSettings || {};
  return [s.model || '', s.approval_policy || s.approvalPolicy || '', s.reasoning_effort || s.reasoningEffort || '', s.personality || ''].join('|');
}

// ── THE ID-KEYED USER TWIN (2026-09-07, measured on the owner's own session) ──
// One typed message reaches a rebuild TWICE: the wrapper's buffer copy (written
// as the text passed through it, carrying `webui_msg_id`) and codex's rollout
// copy (written when the app-server COMMITS the message into a turn, carrying
// its own `msg_…` id and nothing of ours). The fingerprint keys the first on
// that webui id and the second on its content, so nothing dedups them — all
// three typed messages in the owner's session rendered TWICE after a reload,
// and the queued path can put the two copies in DIFFERENT turns (ours at send
// time, codex's in the turn that drained it), where even a content key would
// not have collided.
// They cannot simply be keyed on content: two DIFFERENT sends of the same text
// are two messages. So an id-keyed copy of OURS CLAIMS its content, and the
// next codex-side copy of that content CONSUMES the claim and is dropped —
// n copies in, n bubbles out, in order.
// FORWARD ONLY for a claim of OURS: it covers copies that come AFTER it. Ours
// is written first on every path that TYPES or STEERS the text (send/steer time
// < commit time). Letting a late claim swallow an EARLIER codex record would
// DELETE an old message from history whenever the same text was typed again
// after the buffer had rotated away — so a twin that ties on the millisecond
// renders twice instead. A duplicate is a nuisance; a deletion is data loss.
// THE ONE COPY OF OURS THAT IS WRITTEN LAST (round 2) is the bubble for an
// inherited queue item the app-server DRAINED itself: its only trigger is the
// `item/completed` twin, which the app-server emits AFTER it has persisted its
// own record, so no forward claim of ours can ever retire that pair. The
// wrapper marks that record `webui_queue_via:'drained'` — a FACT about how it
// was produced, not a guess about timing — and such a record yields to an
// unconsumed codex copy of the same content IN THE SAME TURN (a submission's
// two copies are always in the turn that committed it) by dropping ITSELF.
// Nothing earlier is ever deleted, and a steered/typed record never yields.
// `webui_no_commit` has NO producer since round 4 (see userTwinKeys) but stays
// on this list: wrappers are long-lived (dtach survives an update — the
// 2.361.1 skew class), and a marker only one producer ever wrote must never
// be the difference between two copies of one message. Retire it when no
// buffer written by a round-3 wrapper can still be replayed.
const WEBUI_USER_MARKERS = ['webui_msg_id', 'webuiMsgId', 'client_msg_id', 'clientMsgId', 'webui_queue_id', 'webuiQueueId', 'webui_queue_via', 'webui_after_commit', 'webuiAfterCommit', 'webui_no_commit', 'webuiNoCommit', 'webui_origin', 'webui_peer'];
// The event the wrapper writes when it learns that a user record it ALREADY
// wrote will never reach the app-server — see USER_RETRACTION_EVENT below.
const USER_RETRACTION_EVENT = 'webui_user_retracted';

/** Does this user payload come from US? Any webui marker at all — so only a
 *  record with none can be codex's own. */
function userRecordIsOurs(payload) {
  return WEBUI_USER_MARKERS.some((k) => payload[k] !== undefined);
}

/** A content block as the TWIN compares it. An `input_image` is compared on
 *  {type, image_url} ONLY: codex stamps its own `detail` onto the block it
 *  persists (34 of the 40 image blocks in the local rollout corpus carry it,
 *  including 2026-08 files; every `input_text` block is exactly {type,text}),
 *  and a field only ONE producer writes must never be the difference between
 *  two copies of one message — the rule userContentKey follows for the record,
 *  applied inside the content array. */
function normalizeUserContentBlock(block) {
  if (!block || typeof block !== 'object') return block;
  if (block.type === 'input_image') return { type: 'input_image', image_url: block.image_url };
  if (typeof block.text === 'string') return { type: block.type, text: block.text };   // r17797: by the fields known, so that one the program adds tomorrow makes no stranger
  return block;
}

/** The content of a user message, with every marker and volatile field of both
 *  producers removed — ONE definition, shared by the fingerprint's id-less
 *  fallback and the twin claim, so the two can never disagree about what "the
 *  same text" is. Null when the payload cannot be serialized. */
function userContentKey(payload) {
  const bare = { type: payload.type, role: payload.role, content: payload.content };
  if (Array.isArray(bare.content)) bare.content = bare.content.map(normalizeUserContentBlock);
  try { return 'user:' + JSON.stringify(bare); } catch { return null; }
}

/** {ours, late, contentKey} for a user message response_item, else null.
 *  `ours` = the record carries ANY webui marker, so only a record with none can
 *  be codex's own — keying "codex's copy" on the presence of ITS fields
 *  (`internal_chat_…passthrough`, a `msg_` id) instead would be a guess: 147 of
 *  629 user records in the local rollout corpus carry neither.
 *  EVERY copy of ours claims (round 2). Round 1 claimed only the id-keyed ones
 *  because a content-keyed copy of ours collided with codex's copy on the
 *  fingerprint itself; now that codex's copy is keyed by ITS id, the claim is
 *  the ONLY thing that retires the pair, for a peer copy and a falsy-webui-id
 *  copy exactly as much as for a typed one. */
function userTwinKeys(record) {
  if (!record || record.type !== 'response_item') return null;
  const payload = record.payload || {};
  if (payload.type !== 'message' || payload.role !== 'user') return null;
  const contentKey = userContentKey(payload);
  if (contentKey === null) return null;
  const ours = userRecordIsOurs(payload);
  // A copy of ours that was written AFTER the app-server persisted its own is
  // the one a forward claim can never retire — it says so with
  // `webui_after_commit`. COMPAT RUNG: a PEER copy is late-capable whether or
  // not it says so, because every wrapper shipped before that marker wrote the
  // idle-path record (post-`turn/start`, i.e. after the commit) unmarked, and
  // those buffers live on inside running sessions. Yielding costs such a record
  // nothing when it really was first: it only ever yields to a codex copy
  // ALREADY emitted in the same turn, which cannot exist yet. Retire the rung
  // when no pre-marker buffers survive.
  const marked = payload.webui_after_commit === true || payload.webuiAfterCommit === true;
  // A SUBMISSION THAT NEVER REACHED THE APP-SERVER has no twin to retire the
  // pair against, so its claim must be withdrawn (round 3): our copy is written
  // BEFORE the submission is accepted, and a wrapper-served slash command
  // (/compact, /review, /model, /effort) is answered by the wrapper itself —
  // the text never becomes a user message. A leaked claim would delete an
  // unrelated codex-only record of the same text later, which is round-2
  // finding ④ through a second back door.
  // THERE IS NO WRITE-TIME DECLARATION FOR THIS (round 4). Round 3 had one — a
  // `webui_no_commit` marker on the record — and it was INERT: a typed message
  // has TWO copies of ours, the wrapper's and the SERVER's preview
  // (CodexAdapter._buildUserPreview, written first and therefore the copy this
  // function is asked about), and only the wrapper can know that a text is one
  // of its own slash commands. Every case now speaks through the retraction
  // event below, which names the submission by ID — a fact both copies carry.
  return {
    ours,
    claims: ours,
    late: ours && (marked || payload.webui_peer !== undefined),
    contentKey,
  };
}

/** The submission id a `webui_user_retracted` event names, or ''. The wrapper
 *  emits it when a user record it already wrote will never be committed by the
 *  app-server AS WRITTEN — learned after the fact (the RPC threw, the queued
 *  item was removed by Stop / by the user before it ran, or its text was
 *  REWRITTEN by the `edit` verb while it waited: that submission does run, but
 *  the words codex commits are no longer the words the record claims, so the
 *  claim can never be retired) or known at once (a
 *  wrapper-served slash command). It names the
 *  record by IDENTITY, never by content: the text can be megabytes of data URL,
 *  and re-deriving a content key inside the wrapper would be a second copy of
 *  userContentKey's algorithm, free to drift from this one. */
function retractionIdOf(record) {
  if (!record || record.type !== 'event_msg') return '';
  const payload = record.payload || {};
  if (payload.type !== USER_RETRACTION_EVENT) return '';
  return String(payload.msg_id || payload.msgId || '');
}

/** BOTH COPIES OF WHAT THE AGENT SAID, AND OF A LINE TOLD TWICE (r17797, the owner's word: each of the agent's messages stood twice). The program
 *  writes its record, the wrapper its own; the merge keeps ONE of them, in the place of the first, bearing both ids. They find each other within
 *  one turn (the one a record names, or the one it stands in),
 *  · by an id both bear, first: the words are then the wrapper's where the two differ (the program takes a citation out of what it shows);
 *  · else by the words, a copy of one with the NEAREST copy of the other: n and n give n. TWO IDS OF THE PROGRAM's OWN THAT DIFFER ARE TWO
 *    MESSAGES, the same words or not, and so are two items of one wrapper's stream. An id the app-server made up for an item that has none (a
 *    uuid, `item-3`) says nothing against a pair.
 *  Two copies of ONE side with nothing to tell them apart stay one, as ever (a fork's file repeats its parent's); two thoughts under one
 *  heading are told apart by what the program sealed with each. An id that stood for two texts on one side joins no two texts */
const MADE_UP_ID = /^(?:item-\d+|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
const NEAR_MS = 5000;   // two lines of one thing, written by two processes
const DELTAS = new Set(['agent_message_delta', 'agent_reasoning_delta', 'agent_reasoning_section_break']);
function agentsCopies() {
  // WHERE A COPY IS LOOKED FOR (r17805: an agent in a night's loop says one sentence some thousand times). `said`: text → what is kept with it, by
  // kind and PLACE (a turn): `ids`, by each id it bears; `sorts`, in the order of time, by its SORT: what it has of a side, an id of the
  // program's, an item of a stream, a seal, a phase, a turn. The rule of the words says the same of all of one sort, so a find looks at the
  // last of each, the nearest, and never along a list (mergeCounts().looked counts)
  const said = new Map(), byId = new Map(), bySeal = new Map(), notices = new Map(), under = new Map();   // under: side + id → the text it stood for (null: two)
  let kept = 0;
  const named = (p) => p.item_id || p.itemId || '', idsOf = (p) => [named(p), p.id].filter((x) => typeof x === 'string' && x);
  const ownOf = (p) => idsOf({ item_id: MADE_UP_ID.test(named(p)) ? '' : named(p), id: p.id });   // the program's own: what its file bears, and what is not made up
  const live = (p) => (p.thread_id ? named(p) : '');   // an item of a wrapper's stream
  const sides = (p) => { const ours = !!(named(p) || p.thread_id || p.turn_id); return { ours, theirs: !ours || !!p.id || !!p.internal_chat_message_metadata_passthrough }; };
  const others = (e, s) => (s.ours && !e.ours) || (s.theirs && !e.theirs);
  const at = (map, key) => map.get(key) || (map.set(key, []), map.get(key));
  const placesOf = (turn, pos) => (turn && turn !== pos ? [turn, pos] : [pos]);
  const oneText = (id) => under.get('ours ' + id) !== null && under.get('theirs ' + id) !== null;
  const find = (list, test) => { for (let i = (list || []).length - 1; i >= 0; i--) { _mergeCounts.looked++; if (test(list[i])) return list[i]; } return null; };   // the nearest first
  const justNow = (list, ts, test) => find((list || []).slice(-8), (e) => ts - e.ts <= NEAR_MS && test(e));
  const lastOf = ({ sort, all }) => { while (all.length && all[all.length - 1].sort !== sort) { all.pop(); _mergeCounts.looked++; } _mergeCounts.looked++; return all[all.length - 1]; };   // what is of another sort by now stands in that one's list
  /** `e` under all it can be asked by; again after each change */
  const file = (e) => {
    let here = said.get(e.text); if (!here) said.set(e.text, here = { ids: new Map(), sorts: new Map() });
    e.sort = [e.ours, e.theirs, !!e.live, e.own.length > 0, !!e.seal, e.phase, e.turn].join();
    const once = (mark, put) => { if (!e.marks.has(mark)) { e.marks.add(mark); put(); } };
    for (const x of placesOf(e.turn, e.pos)) {
      const place = `${e.kind} ${x}`;
      for (const id of e.ids) once(`${place} ${id}`, () => { at(byId, `${place} ${id}`).push(e); at(here.ids, `${place} ${id}`).push(e); });
      once(`${place} ${e.sort}`, () => { const all = at(here.sorts, place), l = all.find((y) => y.sort === e.sort); if (l) l.all.push(e); else all.push({ sort: e.sort, all: [e] }); });
    }
    if (e.seal) once('seal', () => at(bySeal, e.seal).push(e));
  };
  /** the kept record becomes the two copies' one (`record` is sortRecords' own shallow copy, its payload is not: a new one) */
  const fold = (e, p, s) => {
    const mine = e.ours ? e.record.payload : p, its = e.ours ? p : e.record.payload;
    if (others(e, s)) e.record.payload = { ...mine, ...(mine.phase || its.phase ? { phase: mine.phase || its.phase } : {}), ...(its.id ? { id: its.id } : {}), ...(cutOff(its) ? { webui_cut_off: true } : {}),
      ...(its.internal_chat_message_metadata_passthrough ? { internal_chat_message_metadata_passthrough: its.internal_chat_message_metadata_passthrough } : {}) };
    e.ours = e.ours || s.ours; e.theirs = e.theirs || s.theirs; e.live = e.live || live(p); e.seal = e.seal || p.encrypted_content; e.turn = e.turn || turnOfItem(p); e.phase = e.phase || p.phase || '';
    e.ids = [...new Set([...e.ids, ...idsOf(p)])]; e.own = [...new Set([...e.own, ...ownOf(p)])];
    file(e);
  };
  return {
    /** before the walk: which ids stand for one text */
    note(record) {
      const p = record && record.type === 'response_item' ? record.payload : null, s = p && saidOf(p);
      if (s) for (const id of idsOf(p)) { const key = (named(p) ? 'ours ' : 'theirs ') + id, was = under.get(key); under.set(key, was === undefined || was === s.text ? s.text : null); }
    },
    /** null: not such a record; true: its other copy is kept; false: it stands, the first of its copies; { before }: a piece whose place is before that record */
    holds(record, pos) {
      const p = record.payload || {}, ts = record.__ts;
      if (record.type === 'event_msg' && DELTAS.has(p.type)) {
        // two processes, two clocks. A piece that comes after the program's whole, the stream's still to come, would begin a second card. (Behind
        // the stream's own whole it is the next message's: one clock wrote both)
        const id = named(p), place = `${p.type === 'agent_message_delta' ? 'message' : 'reasoning'} ${pos}`, here = said.get(under.get('ours ' + id)), ends = (e) => !e.ours && e.text.includes(p.delta || '');
        if (justNow(byId.get(`${place} ${id}`), ts, ends) || (here && (here.sorts.get(place) || []).some((l) => justNow(l.all, ts, ends)))) return true;   // the second: a file without ids
        const stop = justNow(notices.get(`turn_aborted at ${pos}`), ts, () => true);   // …and one behind the stop of its turn is of what that stop closes
        return stop ? { before: stop.record } : false;   // two pieces alike are two
      }
      if (record.type === 'event_msg' && TOLD_TWICE.has(p.type)) {
        if (saidTooEarly(p)) return true;
        const id = named(p), turn = p.turn_id || '', ours = !!(id || p.source), stop = p.type === 'turn_aborted', near = (x) => Math.abs(x.ts - ts) <= NEAR_MS;
        const all = at(notices, p.type), here = at(notices, `${p.type} at ${stop && turn ? turn : pos}`), lacks = (x) => x.ours !== ours && !x.paired;
        const e = stop ? find(here, (x) => x.turn === turn)
          : (id && (justNow(all, ts, (x) => x.id === id) || find(here, (x) => x.id === id))) || justNow(all, ts, lacks) || find(here, lacks)
          || find(here, (x) => !id && x.ours === ours && (near(x) || recordThreadOf(x.record) !== recordThreadOf(record)));   // a fork's file repeats its parent's
        if (!e) { const x = { record, id, turn, ours, ts, paired: false }; all.push(x); here.push(x); return false; }
        if (e.ours !== ours) { e.paired = true; e.id = e.id || id; }
        e.record.payload = { ...p, ...e.record.payload };   // each says something of its own: whether a jump stopped the turn, why it ended
        return true;
      }
      const words = record.type === 'response_item' ? saidOf(p) : null;
      if (!words) return null;
      const { kind, text, phase } = words, s = sides(p), ids = idsOf(p), own = ownOf(p), item = live(p), seal = p.encrypted_content, turn = turnOfItem(p), places = placesOf(turn, pos).map((x) => `${kind} ${x}`), here = said.get(text);
      const byIds = (map, of) => places.flatMap((x) => of.flatMap((i) => (map.get(`${x} ${i}`) || []).slice(-8)));   // the last few: a service may give one id to every thought
      const sameTurn = (e) => !(e.turn && turn && e.turn !== turn);   // …of two that share a place
      const two = (e) => (e.own.length > 0 && own.length > 0 && !e.own.some((i) => own.includes(i))) || !!(e.live && item && e.live !== item) || !!(e.seal && seal && e.seal !== seal);   // told apart by what each bears
      const sameWords = (e) => sameTurn(e) && !two(e) && (!e.phase || !phase || e.phase === phase);   // an id a service gives to every item joins none of what differs in these
      let e = here && (find(byIds(here.ids, ids), sameWords) || (seal && find(bySeal.get(seal), (x) => x.text === text && x.kind === kind && placesOf(x.turn, x.pos).some((y) => places.includes(`${kind} ${y}`)) && sameWords(x))));
      if (here && !e) {
        const fit = places.flatMap((x) => here.sorts.get(x) || []).map(lastOf).filter((x) => x && sameWords(x)).sort((a, b) => b.n - a.n);
        e = fit.find((x) => others(x, s)) || fit[0];
      }
      e = e || find(byIds(byId, ids.filter(oneText)), sameWords);   // one id, and the program's text may differ from the wrapper's
      if (e) { fold(e, p, s); return true; }
      file({ record, n: ++kept, kind, text, phase, turn, pos, ts, ids, own, live: item, seal, marks: new Set(), ...s });
      return false;
    },
  };
}

/** THE MERGE, STEPPED (lane resume-all-paced, L2 — measured on a 120 MB rollout: one merge of a 32 MB tail is 163–343 ms of the
 *  hub's loop, and an attach ran two): mergeCodexRecords' ONE body as a generator that yields every 1 024 records — the sync
 *  mergeCodexRecords drives it to the end at once, mergeCodexRecordsAsync in slices with the loop free between them. The same
 *  records either way (it is the same code). */
// B-f3f9: how many merges ran on the MAIN thread (the attach's proof counts them; a worker's copy of this module counts its own,
// never read from here)
const ON_MAIN_THREAD = (() => { try { return require('worker_threads').isMainThread; } catch { return true; } })();
const _mergeCounts = { main: 0, looked: 0 };   // looked: how many kept records the finds of agentsCopies looked at (r17805)
function mergeCounts() { return { ..._mergeCounts }; }
function mergeCodexRecords(historyRecords, liveRecords) {
  if (ON_MAIN_THREAD) _mergeCounts.main++;
  const g = mergeCodexRecordsSteps(historyRecords, liveRecords);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}
async function mergeCodexRecordsAsync(historyRecords, liveRecords, { sliceMs = 20 } = {}) {
  if (ON_MAIN_THREAD) _mergeCounts.main++;
  const g = mergeCodexRecordsSteps(historyRecords, liveRecords);
  let t0 = performance.now(), r = g.next();
  while (!r.done) {
    if (performance.now() - t0 >= sliceMs) { await new Promise((res) => setImmediate(res)); t0 = performance.now(); }
    r = g.next();
  }
  return r.value;
}
/** B-437e unit 3a: what the PROGRAM's own copy of somebody's words says of its turn → { turnId, began } (began null: that turn's begin was not
 *  read), or null for any other record. `begun` (turn → were its first words read) is kept as they come, in the program's own order */
function wordsOfTurn(record, begun) {
  const p = record.type === 'response_item' && record.payload && record.payload.type === 'message' ? record.payload : null;
  if (!p || userRecordIsOurs(p) || !opensTurn(p)) return null;
  const turnId = turnOfItem(p), first = begun.get(turnId);
  if (first === false) begun.set(turnId, true);
  return { turnId, began: first === undefined ? null : !first };
}
function* mergeCodexRecordsSteps(historyRecords, liveRecords) {
  const merged = [];
  const seen = new Set();
  const keptTurnContexts = new Map(); // fingerprint → the copy that made it into `merged`
  // The most recent thread_settings_applied that made it into `merged`, and the
  // values it stated. ADJACENCY is the whole point: a conversation that goes
  // high → ultra → high states the same signature twice on purpose, and folding
  // the third record into the FIRST would make the rebuilt status report
  // 'ultra' at the end. Only a repeat with nothing of its own kind in between
  // is a twin of the same event.
  let lastSettings = null; // { record, sig, turnId }
  // content key → the copies of OURS no codex twin has consumed yet, the oldest first. B-437e unit 3a: OUR copy is the one that stays, so what
  // the program's copy says of its turn goes over to it — a take-back is by turn. `said`: the turn the wrapper named for a copy of ours, by its
  // id (`user_turn`): A CLAIM WHOSE TURN IS KNOWN IS FOR A COPY OF THAT TURN ALONE, so a message taken back, whose twin is in no file any more,
  // never swallows the same words sent again, and one that still waits keeps its claim
  const userClaims = new Map(), said = new Map(), begun = new Map();   // begun: turn → were the words it began with read; a turn whose begin was not read is not here
  const turnOfClaim = (c) => (said.get(c.id) || {}).turnId;
  const claimAt = (key, turnId = '') => { const l = userClaims.get(key) || [], own = turnId ? l.findIndex((c) => turnOfClaim(c) === turnId) : -1; return own >= 0 ? own : l.findIndex((c) => !turnId || !turnOfClaim(c)); };
  const consume = (key, at, twin = null) => {
    const c = userClaims.get(key).splice(at, 1)[0]; if (!twin || !twin.turnId) return;
    const word = said.get(c.id), began = word && word.began !== null ? word.began : twin.began;   // the wrapper saw it go in; else the program's own order: the first words of a turn whose begin was read
    c.record.payload = { ...c.record.payload, internal_chat_message_metadata_passthrough: { turn_id: twin.turnId, ...(began === null ? {} : { webui_began: began }) } };   // `record` is sortRecords' own shallow copy
  };
  const codexUserOut = new Map(); // `<turn>\u0000<content key>` → codex copies emitted in THIS turn no late twin of ours has consumed
  const oursByIdentity = new Map(); // submission id → the content key the copy of OURS carrying that id claimed under (what a retraction names)
  const agents = agentsCopies();   // r17797
  let currentTurnId = 'prelude', step = 0;
  // sortRecords, stepped: the decoration yields every 1 024 records, the numeric sort runs whole (the same order)
  const all = [...(historyRecords || []), ...(liveRecords || [])], sorted = new Array(all.length);
  for (let idx = 0; idx < all.length; idx++) {
    sorted[idx] = decorateForSort(all[idx], idx);
    const p = all[idx] && all[idx].type === 'event_msg' ? all[idx].payload : null;
    agents.note(all[idx]);
    if (p && p.type === 'user_turn' && p.msg_id && p.turn_id) said.set(String(p.msg_id), { turnId: String(p.turn_id), began: typeof p.began === 'boolean' ? p.began : null });
    if ((idx & 1023) === 1023) yield;
  }
  sorted.sort(sortCompare);
  yield;
  for (const record of sorted) {
    if ((++step & 1023) === 0) yield;
    if (record.type === 'turn_context') {
      currentTurnId = record.payload?.turn_id || record.payload?.turnId || currentTurnId;
    }
    const settingsSig = record.type === 'event_msg' && record.payload?.type === 'thread_settings_applied'
      ? settingsSignature(record) : null;
    if (settingsSig !== null) {
      const twin = lastSettings && lastSettings.sig === settingsSig && lastSettings.turnId === currentTurnId ? lastSettings.record : null;
      if (twin) {
        // Same event, two authors. codex's own copy is the record; ours only
        // ever stood in for it (the live buffer has no rollout). Keep the
        // FIRST copy's position (it is the same moment either way) and take
        // codex's payload when it is the one that arrived second — never
        // mutate in place, `twin` is sortRecords' own shallow copy.
        if (isWrapperSettingsRecord(twin) && !isWrapperSettingsRecord(record)) twin.payload = { ...record.payload };
        continue;
      }
    }
    const twice = agents.holds(record, currentTurnId);
    if (twice && twice.before) { delete record.__idx; delete record.__ts; merged.splice(merged.lastIndexOf(twice.before), 0, record); continue; }   // the stop closes the thought it is a piece of
    if (twice) continue;   // what the agent said, a stop, a compaction, a review: the other copy is kept
    const fp = twice === false ? null : recordFingerprint(record, currentTurnId);   // false: judged there
    // The SAME record from two sources — already decided (emitted, or dropped
    // as a twin, which also marks the fingerprint). It must not touch the claim
    // ledgers a second time… UNLESS its identity was INFERRED FROM CONTENT: a
    // pre-0.15x record carries no id of its own, so "duplicate" is a guess and
    // this may be a second submission of the same text whose twin claim would
    // otherwise leak — and a leaked claim DELETES an unrelated message later,
    // while retiring one duplicate too many only ever renders one extra bubble.
    // A deletion is data loss; a duplicate is a nuisance (round-2 finding).
    if (fp && seen.has(fp)) {
      // TURN_CONTEXT TWINS (2.369.62, the effort incident): the wrapper
      // synthesizes one the moment `turn/started` arrives (live visibility) and
      // codex writes its own when the turn really begins — same turn id, same
      // fingerprint, and OURS is always the earlier of the two, so first-wins
      // silently suppressed codex's authoritative copy for the whole life of
      // the conversation (a turn codex recorded as 'ultra' stayed 'xhigh'
      // forever). A repeat is a REFRESH of one turn, never a second turn:
      // position from the first copy, per-turn VALUES from the better one —
      // codex's own always wins, a later wrapper copy only overrides an earlier
      // wrapper copy (that is the wrapper's own late correction).
      const kept = record.type === 'turn_context' ? keptTurnContexts.get(fp) : null;
      if (kept && kept.payload && record.payload && isWrapperTurnContext(kept)) {
        // never mutate the parsed record in place — a cached rollout parse is
        // shared between reads; `kept` is sortRecords' own shallow copy
        const folded = { ...kept.payload };
        if (record.payload.effort) folded.effort = record.payload.effort;
        if (record.payload.model) folded.model = record.payload.model;
        if (!isWrapperTurnContext(record)) delete folded.effort_next; // codex's copy settles it: nothing pending in a rebuilt history
        kept.payload = folded;
      }
      const dup = userTwinKeys(record);
      if (dup && !dup.ours && !codexRecordIdentity(record.payload || {})) {
        const at = claimAt(dup.contentKey);
        if (at >= 0) consume(dup.contentKey, at);
      }
      continue;
    }
    // A RETRACTION (round 3): the wrapper writes our copy BEFORE the submission
    // is accepted, so it can only learn afterwards that the app-server will
    // never commit it AS WRITTEN — an RPC that threw, an item Stop or the user
    // removed from the queue before it ran, an item whose text the `edit` verb
    // replaced while it waited. The claim standing for that record is
    // withdrawn here, in stream order (the retraction is always written after
    // the record it names, so the mapping exists by now unless the buffer has
    // rotated the record away, where there is no claim to withdraw either).
    // The RECORD stays: the user typed it, and the bubble is the truth. Only
    // the claim goes — a claim no twin will ever consume is the thing that
    // deletes an unrelated message later.
    const retractedId = retractionIdOf(record);
    if (retractedId) {
      const key = oursByIdentity.get(retractedId);
      const at = key ? userClaims.get(key).findIndex((c) => c.id === retractedId) : -1;
      if (at >= 0) userClaims.get(key).splice(at, 1);
    }
    if (record.type === 'event_msg' && record.payload && record.payload.type === 'task_started' && record.payload.turn_id && !begun.has(record.payload.turn_id)) begun.set(record.payload.turn_id, false);
    const words = wordsOfTurn(record, begun);
    const twin = userTwinKeys(record);
    if (twin) {
      const turnKey = `${currentTurnId}\u0000${twin.contentKey}`;
      if (twin.ours) {
        const emitted = twin.late ? (codexUserOut.get(turnKey) || 0) : 0;
        if (emitted > 0) {   // we are the LATE copy and codex's is already on screen — yield, never delete
          codexUserOut.set(turnKey, emitted - 1);
          if (fp) seen.add(fp);
          continue;
        }
        if (twin.claims) {
          const identity = userRecordIdentity(record.payload || {});
          userClaims.set(twin.contentKey, [...(userClaims.get(twin.contentKey) || []), { record, id: identity }]);
          if (identity) oursByIdentity.set(identity, twin.contentKey);
        }
      } else {
        const at = claimAt(twin.contentKey, words ? words.turnId : '');
        if (at >= 0) {   // codex's copy of a bubble we already have
          consume(twin.contentKey, at, words);
          if (fp) seen.add(fp);
          continue;
        }
        codexUserOut.set(turnKey, (codexUserOut.get(turnKey) || 0) + 1);
      }
    }
    if (fp) seen.add(fp);
    if (fp && record.type === 'turn_context') keptTurnContexts.set(fp, record);
    // remembered only once the record really made it into `merged` — a pointer
    // at a record the fingerprint dedup dropped would fold codex's copy into
    // something no reader ever sees
    if (settingsSig !== null) lastSettings = { record, sig: settingsSig, turnId: currentTurnId };
    delete record.__idx;
    delete record.__ts;
    merged.push(record);
  }
  return merged;
}

/** parseCodexSessionJsonl OFF THE LOOP (lane resume-all-paced, L2): a present rollout parsed in the transcript worker (its
 *  boundedParsed parse — the same tail-only read and line parse), handed back in pages. Row B-422c: a POOL refusal (closed, no
 *  worker, a deadline, a hung path, the lane's heap bound or wait, no pool) ⇒ «not loaded yet», nothing parsed on the loop; a
 *  missing rollout (the thread/read copy), the op's own failure or the device's in-place road ⇒ the sync parse, which SAYS WHY
 *  (L3 cure, 主开发 23:16Z — counted and logged by parseCodexSessionJsonl). */
const NOT_LOADED = 'transcript_reader_restarting';
// r1461 (2): the session store's waiting marks (its one entry point notifies the pages — ws-handler's `history-ready`), lazily
const noteHistoryMark = (k, id) => { if (!id) return; try { const SS = require('./session-store'); if (typeof SS[k] === 'function') SS[k](id); } catch { } };
const _notLoadedSaid = new Set();
function noteNotLoadedOnce(threadId, why) {
  if (_notLoadedSaid.has(threadId)) return;
  if (_notLoadedSaid.size > 256) _notLoadedSaid.clear();
  _notLoadedSaid.add(threadId);
  console.warn(`[codex] ${threadId}: its history is not loaded yet — the transcript reader could not read it (${why}); nothing is read on the main loop (row B-422c)`);
}
const _partSaid = new Set();
/** …and a part of a history that is refused for good: said once a file (the conversation itself is loaded, without it) */
function notePartOnce(threadId, { fp, readerCause }) {
  const key = `${threadId}|${fp}`;
  if (_partSaid.has(key)) return;
  if (_partSaid.size > 256) _partSaid.clear();
  _partSaid.add(key);
  console.warn(`[codex] ${threadId}: a part of its history is not shown — the file ${codexFileIdOf(fp) || 'of a parent'} (${readerCause || 'not readable'}); the rest is`);
}
/** a file of a history that was not read, as this module's reads answer it: an empty list that names the file and its refusal */
const notReadOf = (r, fp, retryAt = null) => Object.assign([], { notLoaded: NOT_LOADED, fp, why: r.message, storageHung: !!r.storageHung, retryAt: r.final ? null : retryAt, readerGone: !!r.readerGone, readerCause: r.readerCause || null, ...(r.readerDetail ? { readerDetail: r.readerDetail } : {}), ...(r.stays ? { stays: true } : {}) });
/** `went` (r15844): this read stands in the read line — a compressed record with no copy yet is NAMED (`needs`), never waited for; what the
 *  door answered for a file already is its answer here */
async function parseCodexSessionJsonlAsync(threadId, { fp: known, cut = null, went = null } = {}) {   // cut: an EARLIER file of the history (its entry: B-437e unit 1 B1) — read to where the history left it
  let fp = null;
  if (known !== undefined) fp = known || null;   // B-f3f9: a path this read already looked up (null = not on disk) — never a second walk
  else { try { fp = await findCodexSessionJsonlPathAsync(threadId); } catch { fp = null; } }   // B-a60e remainder: awaited in the rollout index
  let why = 'its rollout was not found (the thread/read copy is read)';
  if (fp) {
    let refusal = null;
    // row B-422c: a rollout the memory calls the STORAGE's (a deadline, a hung path, a blocked mount) — nothing tried on the loop: no
    // read here, «not loaded yet»
    // (asked of the POOL again — off the loop, the pool's own memory first — at most once a gap: 30 s doubling, ≤ 8 min; never stuck)
    { const Cx = require('./adapters/codex');
      if (Cx.fileStorageHung(fp)) {
        if (!Cx.storageRetryDue(fp)) {
          noteNotLoadedOnce(threadId, 'its storage hung (a deadline, a hung path or a blocked mount)');
          return Object.assign([], { notLoaded: NOT_LOADED, why: 'its storage hung', storageHung: true, retryAt: Cx.nextReadAt(fp), readerGone: Cx.poolGone() });
        }
        // the due retry while the POOL is GONE (closed for good, none here): the main process's own sliced read (r1243 item 3); a pool
        // that only refused a moment ago is asked again below — a file it called hung is never read here while a worker can come back
        if (Cx.poolGone()) {
          try { return await Cx.readCodexRolloutSliced(fp, { storageRetry: true, cut }); } catch (e) { noteNotLoadedOnce(threadId, `its storage hung; the retry failed too (${(e && e.message) || e})`); return Object.assign([], { notLoaded: NOT_LOADED, why: 'its storage hung', storageHung: true, retryAt: Cx.nextReadAt(fp), readerGone: Cx.poolGone() }); }
        }
      } }
    try {
      const no = went && went.get(fp), C = require('./adapters/codex');
      if (no) return notReadOf(no, fp, C.nextReadAt(fp));
      const { readJsonlBoundedParsedPagedAsync } = require('./adapters/codex');
      const r = await readJsonlBoundedParsedPagedAsync(fp, { tailOnly: true, cut, door: !went, onFail: (w, refused) => { why = w; refusal = refused || null; } });   // in pages: the loop free between them
      if (Array.isArray(r)) return r;
      if (r && r.needs) return Object.assign([], { needs: r.needs });
    } catch (e) { why = 'the off-loop read threw: ' + ((e && e.message) || e); }
    // ROW B-422c (主开发 r1006 — A for every road): the POOL refused (closed, no worker, a deadline, a hung path, the lane's bound or
    // wait): NOTHING is parsed on the loop — «not loaded yet» (an empty list tagged; the reader says it, the page shows it). The op's
    // own failure, and the device's in-place road (its own loop, by design), read as before.
    if (refusal) {
      // ROW B-422c UNIT 2: a refusal of THIS FILE that is not the storage's and has stood past the stated time ⇒ the main process
      // reads it in bounded slices (src/adapters/codex.js readCodexRolloutSliced — parseCodexSessionJsonl's records, every file call
      // async, the guard); the merges after it are sliced already
      const C = require('./adapters/codex');
      if (!refusal.storageHung && C.slicedRoadFor(fp).ok) {
        try { return await C.readCodexRolloutSliced(fp, { cut }); } catch (e) { why = `${why}; the main process's read failed too (${(e && e.message) || e})`; }
      }
      noteNotLoadedOnce(threadId, why);
      return Object.assign([], { notLoaded: NOT_LOADED, why, storageHung: !!refusal.storageHung || C.fileStorageHung(fp), retryAt: refusal.final ? null : C.nextReadAt(fp), readerGone: C.poolGone(), readerCause: refusal.readerCause || C.readerCauseFor(fp), ...(refusal.readerDetail ? { readerDetail: refusal.readerDetail } : {}), ...(refusal.stays ? { stays: true, fp } : {}) });   // r1243 items 1 + 2: which door refused (r3077: and its cause), when the page asks again
    }
  }
  return parseCodexSessionJsonl(threadId, { why, fp, cut });   // no rollout on disk: the thread/read copy (no file read), never a second walk; an op's own failure: the old road, said
}

/** B-f3f9: the files a conversation's merged read names — its fork ancestry's rollouts in order, its own last — `files` null when
 *  one is not on disk (the old road reads its thread/read copy) or there is none (nothing to merge but the live buffer). `fps` =
 *  every path looked up (an ancestry's ENTRY — several may be one conversation's — or the thread's id → path | null): the old road reads
 *  them from here, never walking the store a second time */
function codexHistoryFiles(threadId, ancestry, present = null) {
  const files = [], fps = new Map();
  const pathOf = (key, find) => { let fp = null; try { fp = find() || null; } catch { fp = null; } fps.set(key, fp); return fp; };
  for (const a of ancestry || []) {
    if (!pathOf(a, () => codexFileLookup(a.fileId || a.id).fp)) return { files: null, fps };
    files.push({ fp: fps.get(a), threadId: String(a.id), untilOrdinal: Number.isInteger(a.untilOrdinal) ? a.untilOrdinal : null, ...(Number.isInteger(a.endOffset) ? { endOffset: a.endOffset } : {}) });
  }
  if (threadId) {
    if (!pathOf(threadId, () => present || findCodexSessionJsonlPath(threadId))) return { files: null, fps };
    files.push({ fp: fps.get(threadId), threadId: String(threadId), untilOrdinal: null });
  }
  return { files: files.length ? files : null, fps };
}
/** B-f3f9: a merged read that gave up is SAID (its reason; the first ten, then every hundredth) — the old road still reads off the loop */
let _mergedFallbacks = 0;
function noteMergedFallback(why) {
  _mergedFallbacks++;
  if (_mergedFallbacks <= 10 || _mergedFallbacks % 100 === 0) console.warn(`[codex] a conversation's merged history read fell back to the paged parse (${_mergedFallbacks}): ${String(why || 'no reason').slice(0, 200)}`);
}
/** THE HUB READS ONE CONVERSATION'S RECORDS AT A TIME (lane resume-all-paced, L3 — measured: a storm of 8 resumed conversations
 *  over 100 MB on a ballasted scratch hub). Off the loop, the attaches no longer wait on each other as the sync read made them
 *  do: all eight parsed and merged AT ONCE — the main heap reached 4.1 GB (eight conversations' records alive together) and the
 *  hub's RSS stayed at 7.0 GB against master's 3.6. A read waits for the one before it to END (records merged, or failed) — never
 *  on a clock; each still runs off the loop.
 *  A PERSON'S OWN WINDOW GOES FIRST (L3 cure, 主开发 23:16Z): two lines — a read a person's window asked for (an attach, a view, a
 *  page) goes before every read a bulk resume queued (`bulk`: the first attach of a conversation a paced «Resume all» created);
 *  in each line, first come first served. One turn = one conversation's read: its fork ancestry whole (≤ 8 native parents —
 *  resolveCodexForkAncestry's depth — plus the forks VibeSpace made of it, the session's forkedFrom), each CONVERSATION's files (one, or
 *  up to 64 more where it was taken back in Codex's own terminal) one ≤ 32 MiB tail read in pages. → fn's promise */
const _readLine = { person: [], bulk: [] };
let _reading = false;
function oneReadAtATime(fn, { bulk = false } = {}) {
  return new Promise((resolve, reject) => {
    _readLine[bulk ? 'bulk' : 'person'].push({ fn, resolve, reject });
    _nextRead();
  });
}
function _nextRead() {
  if (_reading) return;
  const job = _readLine.person.shift() || _readLine.bulk.shift();
  if (!job) return;
  _reading = true;
  Promise.resolve().then(job.fn).then(job.resolve, job.reject).finally(() => { _reading = false; _nextRead(); });
}
/** ONE READ's TURNS OF THE LINE (B-574d, 主开发 r15844): a compressed record is unpacked for up to 90 s, and that wait, held inside the line,
 *  held the read of every other conversation. So a turn that meets a record with no copy yet ENDS and names it (`needs`, and the read's
 *  `files`: their copies are held in hand from then on); the door is asked out here, and the read takes a turn again, behind the reads
 *  that waited meanwhile. `went`: what the door answered — a file in it is refused, passed over from then on. A conversation with no such
 *  record takes its one turn, as before; one file is asked for at most three times (src/adapters/codex.js unpackForRead) */
async function throughTheDoor(went, turn) {
  const C = require('./adapters/codex'), asked = new Map(), held = [];
  try {
    for (;;) {
      const got = await turn();
      if (!got || !got.needs) return got;
      const fp = got.needs;
      held.push(require('./zst-plain.js').hold(got.files));
      asked.set(fp, (asked.get(fp) || 0) + 1);
      const no = await C.unpackForRead(fp, asked.get(fp));
      if (no) went.set(fp, no);
    }
  } finally { for (const letGo of held) letGo(); }
}
/** the reads waiting their turn now (the attach's acks say it; tests read it) */
function readsWaiting() { return { person: _readLine.person.length, bulk: _readLine.bulk.length, reading: _reading }; }

// the reason a SYNC read of a reader gives when it parses (lane resume-all-paced L3 cure): no door of the hub reads a codex reader
// before its off-loop read (src/attach-read.js readOffLoop) — a caller that does is named by this line in the hub's log
const SYNC_ROAD = 'a reader was read before its off-loop read (raw / chatStatus / slice on a fresh reader)';

// B-54e3 (主开发 r14394 S3, its gate's red; r14493 round 352): ONE RING READ AT A TIME FOR THE WHOLE HUB, EACH STARTING IN A TURN OF ITS
// OWN. A start's hidden attaches can arrive in ONE turn (several frames in one socket read), and each reader's own slice clock let a whole
// parse (a 1.2 M-character ring in about 16 ms, under its 20 ms slice) run back to back with the others in that turn: ten at once held the
// loop 210 ms. THE LINE is src/ring-read.js's, shared with the ACP reader (two lines could run two slices in one turn): the next read
// begins only after the previous one ended AND a turn passed; inside a read the parse and the merge keep their slices
const RING = require('./ring-read.js');

class CodexSessionMessages {
  constructor(session, sessionId, { buffersDir, ringOnly = false } = {}) {
    this._session = session;
    this._sessionId = sessionId;
    this._buffersDir = buffersDir;
    this._all = null;
    this._wrapperMeta = undefined;
    // B-54e3 (主开发 r14378), THE RING READER (the codex store declares `ringReader`): a reader asked for the OUTPUT RING ALONE reads NO
    // rollout, no fork parent and asks no lookup — its records are the ring's (the live part every codex read already merges), merged
    // by the same merge; it sets no mark (its caller says «not loaded», not_shown: stage B's hidden attach, C3's release act)
    this._ringOnly = ringOnly === true;
  }
  /** the ring's records alone, merged as every read merges its live part (B-54e3, r14378) */
  _ringRecords() { return parseBufferRecords(this._session?.buffer || ''); }
  /** a ring-only read (主开发 r14483 round 350 (3), r14493 round 352): the snapshot's whole lines parsed in slices, a turn, the merge in
   *  slices; then the tail the stream wrote meanwhile (an approval waiting, its chip) — found by src/ring-read.js's exact rule — parsed and
   *  MERGED IN SLICES too, asked again until nothing more came; a ring cut past what was read is read and merged again, in slices */
  _ringReadWithTail() {
    const read = async (text) => { const recs = await this._ringRecordsAsync(20, text); await RING.turn(); return mergeCodexRecordsAsync([], recs); };   // a turn between the parse and the merge
    const join = async (merged, text) => { const more = await this._ringRecordsAsync(20, text); return more.length ? mergeCodexRecordsAsync(merged, more) : merged; };   // a tail: no turn of its own
    return RING.readWithTail(() => String(this._session?.buffer || ''), read, join);
  }
  /** …the same parse IN SLICES (主开发 r14394 S3): a hidden attach and C3's act ask the ring where the read is asked (no read line, no
   *  worker), so no turn parses more than `sliceMs` of it — the ring as it stood at the ask, each line as parseBufferRecords reads it */
  async _ringRecordsAsync(sliceMs = 20, given = null) {
    const text = given == null ? String(this._session?.buffer || '') : String(given), out = [];
    let at = 0, t0 = performance.now();
    while (at < text.length) {
      let nl = text.indexOf('\n', at); if (nl < 0) nl = text.length;
      const line = text.slice(at, nl).trim(); at = nl + 1;
      if (line) { try { out.push(JSON.parse(line)); } catch {} }
      if (performance.now() - t0 >= sliceMs) { await new Promise((res) => setImmediate(res)); t0 = performance.now(); }
    }
    return out;
  }

  /** B-1309 step A: the line of a file this conversation is drawn from (a fork's parent's among them), where its copy stands still — and that
   *  this conversation was drawn from it: what becomes of that copy is news to its windows */
  _standsOf(fp, part) {
    const id = getCodexHistorySessionId(this._session);
    if (id) STANDS.readBy(fp, { host: this._session?.host, backend: 'codex', id });
    return STANDS.standsRecord(fp, { part });
  }
  _ensureParsed() {
    // B-a60e remainder: this road never walks — a rollout the index does not know YET gives what is known (the live buffer at
    // least). r2743 (1): THE SYNCHRONOUS ROAD NEVER RE-READS what any road filled — a partial read is read again on the ASYNC road
    // alone (rawAsync, once the index has MOVED: rolloutIndexEpoch), never a tail of a file and a merge on the hub's loop; a caller
    // asking in a loop meanwhile does no work and asks no walk
    if (this._all) return;
    if (this._ringOnly) { this._all = mergeCodexRecords([], this._ringRecords()); return; }   // B-54e3 (r14378): the ring alone, no rollout byte
    const threadId0 = getCodexHistorySessionId(this._session), partial = { unknown: false, absent: false, notRead: null };
    const fpOf = (id, file = false) => { const got = file ? codexFileLookup(id) : codexRolloutLookup(id); if (!got.known) partial.unknown = true; else if (!file && id === threadId && !got.fp) partial.absent = true; return got.fp; };
    const threadId = threadId0;
    // Fork ancestry first (oldest → newest; the wrapper chain whole, codex's
    // own 0.153 fork parents cut at their boundary ordinal), then the current
    // thread. NOTE: parseCodexSessionJsonl is tail-bounded (32MB) — a
    // Referenced fork off a parent larger than that reads the parent's TAIL,
    // which the boundary then (correctly) rejects: bounded, never wrong records.
    const ancestry = resolveCodexForkAncestry(threadId, this._session?.forkedFrom || [], { partial });
    const reads = [], holes = [];
    const syncRead = ({ threadId: id, fp }, cut, before) => {   // `_passed`: unpackHere's · `before`: what was read so far — one refused for good, among others, is a hole after it
      const no = this._passed && this._passed.get(fp), r = no ? notReadOf(no, fp) : parseCodexSessionJsonl(id, { why: SYNC_ROAD, fp, cut });
      if (r && r.notLoaded) { reads.push(r); if (r.stays) holes.push({ fp, after: lastTimeOf(before) }); }
      return r;
    };
    let history = [];
    // Every file's records are tagged with THAT file's thread id (tagRecordThread)
    // — the normalizer keys each response's ledger meta by the record's own
    // file, exactly as the walker does; the reader's id is only the default
    // for provenance-less records (the live buffer below).
    const files = [...ancestry.map((a) => ({ ...a, fp: fpOf(a.fileId || a.id, true), threadId: a.id })), ...(threadId ? [{ fp: fpOf(threadId), threadId }] : [])];
    const held = files.length > 1 || partial.gap ? codexHeld(files, (f) => { if (!f.fp || fileStorageHung(f.fp)) return 0; try { return codexBytesOf(f); } catch (e) { if (!e.code) throw e; return 0; } }) : { gives: [{}], whole: true };   // a file the disk does not give: its own read below says so
    const stood = (fp) => { const record = this._standsOf(fp, files.length > 1); if (record) holes.push({ record, after: lastTimeOf(history) }); };   // B-1309 step A: behind what that copy gave
    for (const [i, a] of ancestry.entries()) {
      const { id: forkId, untilOrdinal } = a, give = held.gives[i];
      if (!give) continue;
      const forkRead = syncRead(files[i], { ...a, ...give }, history);
      const forkHistory = tagRecordThread(cutRecordsAtOrdinal(forkRead, untilOrdinal), forkId);
      if (forkHistory.length) { history = mergeCodexRecords(history, forkHistory); stood(files[i].fp); }
    }
    const currentRead = threadId ? syncRead(files[files.length - 1], null, history) : [];
    const currentHistory = threadId ? tagRecordThread(currentRead, threadId) : [];
    if (currentHistory.length) { history = mergeCodexRecords(history, currentHistory); stood(files[files.length - 1].fp); }
    partial.notRead = this._sayNotRead(reads, history.length);   // r8661 (1): a file not read whole is «not loaded», never an empty part
    if (!history.length) holes.length = 0;   // a hole is one among others that were read
    if (partial.later) holes.push({ fp: partial.later, after: lastTimeOf(history) });
    const live = parseBufferRecords(this._session?.buffer || '');
    this._all = withGap(withHoles(mergeCodexRecords(history, live), holes), gapSaid(partial, held));
    this._markRead(partial, threadId);
  }

  /** A READER ON A THREAD OF ITS OWN (the search index's, src/search-index-worker.js): the copies of the compressed records its raw() will
   *  read are made there first — raw() only looks (B-574d, src/zst-plain.js) — each of its files by that file's own id (B-437e unit 1 B1),
   *  the newest first, and only those the held part reaches (codexHeld, as raw() asks it): one behind it is not opened. They are held in
   *  hand together (主开发 r16138): the copy of one is never tidied away for the next one's; raw() reads them in the step that comes back from
   *  here, before any other landing of this thread.
   *  A fork parent that does not come, whatever the cause, is passed over (r15844: `_passed`): the conversation's own text is searched, as on
   *  the release. A file of the conversation's own refused for good is a hole, and its others are read; where none of its own is, or one is
   *  refused for a cause that passes, it throws by name */
  async unpackHere() {
    const ZP = require('./zst-plain.js'), threadId = getCodexHistorySessionId(this._session), partial = {}, files = [];
    for (const a of resolveCodexForkAncestry(threadId, this._session?.forkedFrom || [], { partial })) files.push({ ...a, threadId: a.id, fp: codexFileLookup(a.fileId || a.id).fp });
    files.push({ threadId, fp: partial.present || (threadId ? codexRolloutLookup(threadId).fp : null) });
    const own = (f) => String(f.threadId) === String(threadId), asked = new Map(), letGo = ZP.hold(files.map((f) => f.fp));
    this._passed = new Map();
    let last = null;
    try {
      for (;;) {
        let need = null;   // the next one this read opens that has no copy yet
        const { gives } = codexHeld(files, (f) => {
          if (need || !f.fp || fileStorageHung(f.fp)) return 0;
          if (this._passed.has(f.fp)) return null;
          try { const n = codexBytesOf(f); if (n !== null) return n; need = { f, e: ZP.refusedFor('EZSTUNSUPPORTED', f.fp) }; } catch (e) { if (!e.code) throw e; if (String(e.code).startsWith('EZST')) need = { f, e }; }   // null: a Node that cannot unpack; the asking below says it by name
          return 0;
        });
        if (!need) {
          if (last && !files.some((f, i) => own(f) && f.fp && gives[i] && !this._passed.has(f.fp))) throw last;
          return;
        }
        const { f: { fp }, e } = need, mine = own(need.f), n = (asked.get(fp) || 0) + 1;
        asked.set(fp, n);
        const no = n > 3 ? e : await ZP.unpackedHere(fp).then(() => null, (x) => x);   // written to again and again: busy
        if (!no) continue;
        if (mine && !ZP.STAYS.includes(no.code)) throw no;
        this._passed.set(fp, { message: no.message, readerCause: ZP.zstCauseOf(no), stays: true });
        if (mine) last = no;
      }
    } finally { letGo(); }
  }

  /** B-a60e remainder, FOLDED INTO LINE 411's DOOR (主开发 r2439): a rollout «not known yet» at this read is one more CAUSE of
   *  «not loaded» — line 411's `notLoaded`, with its own mark `notLoadedNotKnown` (the page's own words) and the waiting mark, so a
   *  later read that loads it tells the page (`noteReadable` → `history-ready`, once). It is never a walk: the page's re-ask reads
   *  the index's own answer (the walk out, or its result). `notFound`: the index answered «none» for this thread (a whole walk begun
   *  after its miss): the page's FINAL word, and the re-ask stops. A read that knows every rollout again clears the cause it set. */
  _markRead(partial, threadId) {
    this._partial = !!partial.unknown; this._partialEpoch = rolloutIndexEpoch();
    this.notFound = !partial.unknown && !!partial.absent;
    if (partial.notRead) { if (!this.notLoaded) this.notLoaded = NOT_LOADED; this.notLoadedWhy = partial.notRead; }   // r8661 (1): a file not read whole — «not loaded», its cause
    if (partial.unknown) { if (!this.notLoaded) this.notLoaded = NOT_LOADED; this.notLoadedNotKnown = rolloutIndexUnreadable() ? 'folder' : true; }   // r2873 (d): 'folder' — the index's walks keep failing: a folder of its history cannot be read   // r2743 (2): a re-read began from nothing (_resetNotLoaded): what it marks is this read's alone
    noteHistoryMark(this.notLoaded ? 'noteAwaiting' : 'noteReadable', threadId);   // any cause (line 411's own or this one) waits; none ⇒ readable
  }

  /** r2743 (2): THE LOADED MARK's PAIRS — a re-read starts from nothing, so ONE reader never says loaded while line 411's storage still
   *  refuses (its cause set by this read, ours cleared), nor «not loaded» over a history that came in (an earlier read's cause kept) */
  _resetNotLoaded() { this._causeRank = 0; this.notLoaded = null; this.notLoadedStorage = false; this.notLoadedRetryAt = null; this.notLoadedReaderGone = false; this.notLoadedReaderCause = null; this.notLoadedDetail = null; this.notLoadedNotKnown = false; this.notFound = false; this.refusedParts = []; }

  /** THE FILES OF A READ THAT DID NOT COME (主开发 r15844) — each as parseCodexSessionJsonl answers it; `gave`: how many records the others
   *  gave. One refused FOR GOOD (`stays`: too large, a Node that cannot unpack, no text in it) beside others that were read is A PART THAT
   *  IS MISSING: the conversation is loaded — it pages, it is searched, nothing is asked again — and the part is kept by name in
   *  `refusedParts` and said once in the journal; in its place stands the read's own hole (withHoles). Marking the whole history for it would have
   *  the page throw away every older message it is handed. Any other is «not loaded»: its cause, the earliest next try of them all.
   *  → why the history is not loaded, or null */
  _sayNotRead(reads, gave) {
    const parts = gave > 0 ? reads.filter((r) => r.stays) : [];
    this.refusedParts = parts.map((r) => ({ fp: r.fp, readerCause: r.readerCause, readerDetail: r.readerDetail || null }));
    for (const p of this.refusedParts) notePartOnce(getCodexHistorySessionId(this._session), p);
    let why = null;
    for (const r of reads) {
      if (parts.includes(r)) continue;
      why = why || r.why || 'not read'; this.notLoaded = NOT_LOADED; this._sayCause(r);
      if (r.storageHung) this.notLoadedStorage = true;
      if (r.readerGone) this.notLoadedReaderGone = true;
      if (r.retryAt && (!this.notLoadedRetryAt || r.retryAt < this.notLoadedRetryAt)) this.notLoadedRetryAt = r.retryAt;
    }
    return why;
  }

  /** THE ONE CAUSE THE PAGE NAMES, of a history's several files (B-574d, r15547): the first one named — but a cause that PASSES (busy,
   *  restarting, one not known) stands before one that does not (a compressed record too large, a node that cannot unpack): the page
   *  asks again while any file of it may still come */
  _sayCause(read) {
    const c = (read && read.readerCause) || null, rank = !c ? 2 : require('./zst-plain.js').FINAL_CAUSES.includes(c) ? 1 : 3;
    if (rank <= (this._causeRank || 0)) return;
    this._causeRank = rank; this.notLoadedReaderCause = c; this.notLoadedDetail = (read && read.readerDetail) || null;
  }

  /** The attach's records off the loop — kb-file-structure «src/codex-session-store.js» (lane resume-all-paced L2). */
  rawAsync({ bulk = false, wanted = null } = {}) {
    // THE ATTACH'S RECORDS OFF THE LOOP (lane resume-all-paced, L2 — measured on a 120 MB rollout: the sync _ensureParsed held the
    // hub's loop 380–880 ms per attach — the parse 73–123 ms, mergeCodexRecords TWICE at 163–343 ms each): _ensureParsed's SAME
    // steps, the parse in the transcript worker (readJsonlBoundedParsedPagedAsync — the same parse; row B-422c: «not loaded yet» when
    // the POOL refuses, the sync one for a missing rollout, an op's own error or the device's in-place road) and every merge in slices. ws-handler's live attach and its read-only view, and the transcript service's
    // view and status, await it before they read raw(). NOT named prepare(): a reader with prepare() is «serve-backed» to the search
    // index (src/search-index-worker.js), which then skips it — codex conversations must stay searchable.
    if (this._all && !this._partial) return Promise.resolve(this._all);
    if (this._ringOnly) return (this._rawAsync = this._rawAsync || RING.inLine(() => this._ringReadWithTail()).then((all) => (this._all = this._all || all)));   // B-54e3 (r14378, r14394 S3): the ring alone, one read at a time in a turn of its own, its parse and its merge in slices — no read line, no lookup, no worker read
    if (this._rawAsync) return this._rawAsync;
    // `went`: what the door answered for the compressed records of this read, asked between its turns of the line (throughTheDoor)
    const went = new Map(), notRead = (fp) => notReadOf(went.get(fp), fp, require('./adapters/codex').nextReadAt(fp));
    const marked = (f) => (went.get(f.fp) ? { ...f, refused: went.get(f.fp).why || 'refused' } : f);
    const job = throughTheDoor(went, () => oneReadAtATime(async () => {
      if (this._all && !this._partial) return this._all;   // the sync road filled it while this one waited its turn
      // A READ NOBODY WILL USE IS DROPPED BEFORE IT STARTS (主开发 02:22Z, the restack's follow-up): `wanted` is asked when this read's
      // turn comes — a socket closed while it waited (a reload storm queues reads nobody will use) frees the line at once, unread
      if (typeof wanted === 'function' && !wanted()) return null;
      const threadId = getCodexHistorySessionId(this._session);
      // B-a60e remainder: every rollout of the read AWAITED in the rollout index first (one walk shared by every asker, off this
      // thread) — the files below are then the index's answers, and status, the view and the attach are exact from the first call
      const partial = { unknown: false, absent: false };
      const ancestry = await resolveCodexForkAncestryAsync(threadId, this._session?.forkedFrom || [], { partial });
      if (threadId) { const got = await codexRolloutLookupAsync(threadId); if (!got.known) partial.unknown = true; else if (!got.fp) partial.absent = true; }
      if (this._all && this._partial && partial.unknown && this._partialEpoch === rolloutIndexEpoch()) return this._all;   // nothing moved since the last «not known yet» read: the same answer, no second read
      // r2743 (2): a read that runs starts from nothing — every cause below is THIS read's; r2873 (b): a read that THROWS leaves the
      // reader's marks as they were (a reused reader never reads as loaded over a partial history)
      const kept = { notLoaded: this.notLoaded, notLoadedStorage: this.notLoadedStorage, notLoadedRetryAt: this.notLoadedRetryAt, notLoadedReaderGone: this.notLoadedReaderGone, notLoadedReaderCause: this.notLoadedReaderCause, notLoadedDetail: this.notLoadedDetail, notLoadedNotKnown: this.notLoadedNotKnown, notFound: this.notFound, refusedParts: this.refusedParts };
      this._resetNotLoaded();
      const leave = (fp, files) => { Object.assign(this, kept); return { needs: fp, files: [fp, ...(files || []).map((f) => f.fp)] }; };   // the turn ends at a record with no copy: the marks as they were
      try {
      // B-f3f9: THE WHOLE READ IN THE WORKER — every file of the ancestry and the thread's own read, parsed, cut, tagged and merged,
      // then the live buffer merged, in the transcript worker's history lane; only the FINAL records cross (in pages), each re-tagged
      // here with its file's thread. A file it cannot name (a missing rollout: the thread/read copy), a pool that is down, or a refusal
      // (the heap bound, a snapshot gone twice, the lane busy) ⇒ the steps below, as before (each file paged, the merges in slices).
      const { files, fps } = codexHistoryFiles(threadId, ancestry, partial.present);
      if (files) {
        for (const f of files) { const stands = this._standsOf(f.fp, files.length > 1); if (stands) f.stands = stands; }   // B-1309 step A: this hub's note, handed to the worker with the file it is of
        const asked = files.map(marked);   // a file the door refused is passed over there
        const got = await require('./adapters/codex').codexHistoryMergedPagedAsync({ files: asked, liveBuffer: () => this._session?.buffer || '', gap: partial.gap || partial.later ? { gap: partial.gap, gapOwn: partial.gapOwn, later: partial.later } : null }, { onFail: noteMergedFallback, door: false });
        if (got && got.needs) return leave(got.needs, files);
        if (got && Array.isArray(got.records)) {
          if (this._all && !this._partial) return this._all;   // the sync road filled it meanwhile
          for (let i = 0; i < got.records.length; i++) if (got.threads[i]) tagOne(got.records[i], got.threads[i]);
          this._sayNotRead((got.refused || []).map((r) => (went.get(r.fp) ? notRead(r.fp) : notReadOf(r, r.fp))), got.historyCount);   // B-574d: the compressed records of it that are not shown — those the read came to, never one behind the held part
          this._all = got.records; this._markRead(partial, threadId);   // r1461 (2): loaded — a window waiting on it is told (B-a60e, r2439: unless a rollout is «not known yet»: then it waits)
          return this._all;
        }
        // a file the worker failed on may have moved (compressed to .zst): looked up again (its kept path) — never one the memory calls
        // the storage's (row B-422c: its find would stat the dead storage on this loop; its path stays, its read answers «not loaded»)
        { const C = require('./adapters/codex'); for (const [id, fp] of fps) if (fp && !C.fileStorageHung(fp)) fps.delete(id); }
      }
      for (const a of ancestry) if (!fps.get(a)) fps.set(a, (await codexFileLookupAsync(a.fileId || a.id)).fp);   // B-437e unit 1 B1: by the FILE's own id — an earlier file of a conversation is never answered by its present one
      if (partial.present && !fps.get(threadId)) fps.set(threadId, (await codexFileLookupAsync(codexFileIdOf(partial.present) || threadId)).fp || partial.present);   // …and the present one stays the one this read's earlier files belong to
      const asked = [...ancestry.map((a) => ({ ...a, fp: fps.get(a), threadId: a.id })), ...(threadId ? [{ fp: fps.get(threadId), threadId }] : [])], held = await codexHeldAsync(asked.map(marked), { door: false });
      if (held.needs) return leave(held.needs, asked);
      let history = []; const reads = [], holes = [];
      const met = (r, fp) => { if (!r.notLoaded) return; reads.push(r); if (r.stays) holes.push({ fp, after: lastTimeOf(history) }); };   // a compressed one refused for good, among others: a hole, as the merged read has it
      const stood = (fp) => { const record = this._standsOf(fp, asked.length > 1); if (record) holes.push({ record, after: lastTimeOf(history) }); };
      for (const [i, a] of ancestry.entries()) {
        const { id: forkId, untilOrdinal } = a, give = held.gives[i];
        if (!give) continue;
        const forkRead = await parseCodexSessionJsonlAsync(forkId, { fp: fps.get(a), cut: { ...a, ...give }, went });
        if (forkRead.needs) return leave(forkRead.needs, asked);
        met(forkRead, fps.get(a));
        const forkHistory = tagRecordThread(cutRecordsAtOrdinal(forkRead, untilOrdinal), forkId);
        if (forkHistory.length) { history = await mergeCodexRecordsAsync(history, forkHistory); stood(fps.get(a)); }
      }
      const currentRead = threadId ? await parseCodexSessionJsonlAsync(threadId, { fp: fps.get(threadId), went }) : [];
      if (currentRead.needs) return leave(currentRead.needs, asked);
      met(currentRead, fps.get(threadId));
      const currentHistory = threadId ? tagRecordThread(currentRead, threadId) : [];
      if (currentHistory.length) { history = await mergeCodexRecordsAsync(history, currentHistory); stood(fps.get(threadId)); }
      this._sayNotRead(reads, history.length);   // row B-422c: the page says the history waits on the reader (the live buffer still shown) — which door, when again
      if (this.notLoaded || partial.unknown) noteHistoryMark('noteAwaiting', threadId); else noteHistoryMark('noteReadable', threadId);   // r1461 (2): the waiting mark by THIS conversation's id (the one its windows wait under) — a later read that loads it tells them
      if (!history.length) holes.length = 0;   // a hole is one among others that were read
      if (partial.later) holes.push({ fp: partial.later, after: lastTimeOf(history) });
      const live = parseBufferRecords(this._session?.buffer || '');
      const all = withGap(withHoles(await mergeCodexRecordsAsync(history, live), holes), gapSaid(partial, held));
      if (!this._all || this._partial) { this._all = all; this._markRead(partial, threadId); }
      return this._all;
      } catch (e) { Object.assign(this, kept); throw e; }   // r2873 (b)
    }, { bulk }));
    // A READ THAT MAY BE DROPPED IS NEVER THE READER'S SHARED MEMO (主开发 03:16Z, the follow-up's third item): a job carrying `wanted` can
    // end as nothing — a second caller joining it would get that nothing though it wanted the records. Such a job is its caller's
    // alone; a later caller starts its own (queued behind it, and answered at once from `_all` if the first one read)
    if (typeof wanted === 'function') return job;
    this._rawAsync = job.finally(() => { this._rawAsync = null; });
    return this._rawAsync;
  }

  get total() { this._ensureParsed(); return this._all.length; }
  raw() { this._ensureParsed(); return this._all; }
  tail(n = 50) { this._ensureParsed(); return this._all.slice(-n); }
  slice(offset, limit) { this._ensureParsed(); return this._all.slice(offset, offset + limit); }

  get isStreaming() {
    const meta = this.wrapperMeta();
    return sideTurn(meta) === true;   // (the turn that its wrapper names, never the `streaming` beside it)
  }

  /** B-952b (its smalls, 主开发 03:40Z): the side file read OFF the loop — a route's refetch (Properties, at every broadcast) on a
   *  data folder that may sit on a slow mount; wrapperMeta() then answers from what this read. → the meta | null */
  async loadWrapperMeta() {
    if (this._wrapperMeta !== undefined) return this._wrapperMeta;
    if (!this._buffersDir || !this._sessionId) { this._wrapperMeta = null; return null; }
    try { this._wrapperMeta = JSON.parse(await fs.promises.readFile(path.join(this._buffersDir, `${this._sessionId}.json`), 'utf-8')); } catch { this._wrapperMeta = null; }
    return this._wrapperMeta;
  }

  wrapperMeta() {
    if (this._wrapperMeta !== undefined) return this._wrapperMeta;
    if (!this._buffersDir || !this._sessionId) {
      this._wrapperMeta = null;
      return this._wrapperMeta;
    }
    try {
      this._wrapperMeta = JSON.parse(fs.readFileSync(path.join(this._buffersDir, `${this._sessionId}.json`), 'utf-8'));
    } catch {
      this._wrapperMeta = null;
    }
    return this._wrapperMeta;
  }

  chatStatus() {
    this._ensureParsed();
    const status = {
      model: '',
      lastUsage: null,
      contextWindow: 0,
      total_cost_usd: 0,
      permissionMode: '',
      permissionModes: ['default', 'read-only', 'safe-yolo', 'yolo'],
      subagentMetas: [],
      // effort = what the LAST turn ran at; effortNext = the pick that applies
      // from the next one (2.369.62 — one field could not say both, and the
      // popup baked the wrong one onto every message of a turn)
      effort: null,
      effortNext: null,
      sandbox: null,
      totalUsage: null,
    };
    const meta = this.wrapperMeta();
    if (meta?.model) status.model = meta.model;
    if (meta?.permissionMode) status.permissionMode = meta.permissionMode;
    if (meta?.contextWindow) status.contextWindow = meta.contextWindow;
    if (meta?.subagentMetas) status.subagentMetas = meta.subagentMetas;
    if (meta?.sandbox) status.sandbox = meta.sandbox;
    // the wrapper's live pair (2.369.62) — records below still override the
    // live-turn value, but a session attached before its first turn_context
    // (or one whose pick has not started a turn yet) is honest right away
    if (meta?.effort) status.effort = meta.effort;
    if (meta?.effortNext || meta?.effortOverride) status.effortNext = meta.effortNext || meta.effortOverride;
    if (meta?.totalTokenUsage) {
      const t = meta.totalTokenUsage;
      status.totalUsage = {
        total_tokens: t.total_tokens ?? t.totalTokens ?? 0,
        input_tokens: t.input_tokens ?? t.inputTokens ?? 0,
        cached_input_tokens: t.cached_input_tokens ?? t.cachedInputTokens ?? 0,
        output_tokens: t.output_tokens ?? t.outputTokens ?? 0,
        reasoning_output_tokens: t.reasoning_output_tokens ?? t.reasoningOutputTokens ?? 0,
      };
    }

    for (const record of this._all) {
      if (record.type === 'session_meta' && !status.model) {
        status.model = record.payload?.model || '';
      } else if (record.type === 'turn_context') {
        if (record.payload?.model) status.model = record.payload.model;
        if (record.payload?.permissionMode) status.permissionMode = record.payload.permissionMode;
        if (record.payload?.approval_policy && !status.permissionMode) status.permissionMode = record.payload.approval_policy;
        if (record.payload?.model_context_window) status.contextWindow = record.payload.model_context_window;
        if (record.payload?.effort) {
          status.effort = record.payload.effort;
          // a turn_context that names an effort also settles the pending
          // question: effort_next present = a re-pick waiting for the next turn
          status.effortNext = record.payload.effort_next || record.payload.effortNext || null;
        }
        if (record.payload?.sandbox_policy && !status.sandbox) status.sandbox = record.payload.sandbox_policy;
      } else if (record.type === 'wrapper_meta') {
        // the wrapper restates its pair on every change (set-effort included)
        if (record.payload?.effort) status.effort = record.payload.effort;
        if (record.payload?.effortNext !== undefined) status.effortNext = record.payload.effortNext || null;
      } else if (record.type === 'event_msg' && record.payload?.type === 'thread_settings_applied') {
        // codex's own settings record = the THREAD's effort = the NEXT turn's
        const level = record.payload.thread_settings?.reasoning_effort;
        if (level) { status.effortNext = level; if (!status.effort) status.effort = level; }
      } else if (record.type === 'event_msg' && record.payload?.type === 'token_count') {
        const info = record.payload.info || {};
        const last = info.last_token_usage || info.lastTokenUsage || info.total_token_usage || null;
        if (last) {
          status.lastUsage = {
            input_tokens: last.input_tokens || last.inputTokens || 0,
            cache_read_input_tokens: last.cached_input_tokens || last.cache_read_input_tokens || last.cachedInputTokens || 0,
            cache_creation_input_tokens: last.cache_creation_input_tokens || last.cacheCreationInputTokens || 0,
          };
        }
        if (info.model_context_window || info.modelContextWindow) {
          status.contextWindow = info.model_context_window || info.modelContextWindow;
        }
      }
    }

    if (meta?.modelPinned && meta.model) status.model = meta.model;   // B-a134: the pick, as the mode above: a turn that runs by another one, picked before it, moves it no more here than on a page that stayed open
    return status.model || status.lastUsage || status.permissionMode ? status : null;
  }

  taskState() {
    const meta = this.wrapperMeta();
    const tasks = {};
    for (const [taskId, taskInfo] of Object.entries(meta?.tasks || {})) {
      if ((taskInfo?.type || '') !== 'agent') continue;
      if ((taskInfo?.status || '') !== 'running') continue;
      tasks[taskId] = taskInfo;
    }
    // Codex's plan tool (update_plan) — persisted by the wrapper, mapped to
    // the same TODO shape Claude's TodoWrite uses so attach restores the
    // TODO display
    const todos = (Array.isArray(meta?.plan) ? meta.plan : []).map((p) => ({
      content: p.step || '',
      status: p.status === 'inProgress' || p.status === 'in_progress' ? 'in_progress'
        : p.status === 'completed' ? 'completed' : 'pending',
    })).filter((t) => t.content);
    return {
      tasks,
      todos,
    };
  }
}

/** Sync listing (user-action consumers: the create's thread baseline and capture, the persistence key map — none reads a
 *  row's status). B-f64b: liveness from the KEPT walk answer (keptOpenThreadIds), never a /proc walk on the main loop;
 *  before an answer a row that is not ours carries liveness: 'unknown'. */
function listCodexThreads({ activeSessions } = {}) {
  const kept = keptOpenThreadIds();
  const holders = [...(activeSessions || [])].some(([, s]) => waitsForWitness(s)) ? keptHolders() : null;   // B-7e2d: one snapshot — open AND who holds it
  const open = holders ? new Set([...(kept || []), ...holders.map((h) => h.threadId).filter(Boolean)]) : kept;
  const facts = collectCodexThreadMetas();
  noteCodexTakenBack(facts.takenBack);   // B-437e unit 1 B1: the rollout index learns a take-back's file from the list's own walk
  return assembleCodexThreads(facts, { activeSessions, openThreadIds: open || new Set(), livenessUnknown: !open, owned: ownedThreads(activeSessions, holders) });
}

/** The walk alone, OFF the event loop (the worker twin of
 *  collectCodexThreadMetas; the pool refusing ⇒ its kept listing, never the walk inline — row B-422c).
 *  Used by any request-path consumer that needs the metas but must not block
 *  the loop — /api/subagents measured 193 ms of sync walk on a modest tree. */
async function collectCodexThreadMetasAsync() {
  return threadMetasOffLoop();
}
/** ROW B-422c: the metas walk OFF the loop, or its KEPT listing — the last one the worker answered — when the pool refuses (null:
 *  not known yet); never the walk on the main loop (the release walked ~/.codex/sessions inline on the 5 s poll while the pool
 *  was down). The refusal said once until the walk answers again. */
let _keptThreadMetas = null, _metasRefusedSaid = false;
async function threadMetasOffLoop() {
  let refused = null;
  const facts = await transcriptWorkerCall('codexThreadMetas', {}, (e) => { refused = e || { why: 'no answer' }; return null; });
  if (!refused && facts) { _keptThreadMetas = facts; _metasRefusedSaid = false; noteCodexTakenBack(facts.takenBack); return facts; }   // B-437e unit 1 B1: a conversation taken back in Codex's own terminal is known here within one poll of the list
  if (!_metasRefusedSaid) { _metasRefusedSaid = true; console.warn(`[codex] the thread listing's walk was refused by the transcript pool (${(refused && (refused.why || refused.message)) || 'no answer'}) — its kept listing is answered${_keptThreadMetas ? '' : ' (none yet: codex threads are not known until it answers)'}; nothing is walked on the main loop`); }
  return _keptThreadMetas;
}

/** ROW B-333c: WHO HANGS ON THE FILES OF THESE CONVERSATIONS, by the heads of all files here, read now → { helpers: the threads they began for themselves, and those of these (they stand in no list), taken: earlier ids whose history is merged into theirs
 *  and into nobody else's (hidden from the list for that), forks: [{ id, name }]: conversations of the person that read their beginning out of one of these files, and hold it nowhere else } | null: the walk did not answer, or a head could not be read, so nobody can say. `homes`: Codex's folders on this machine, each with its records and its archive */
async function codexRelatives(ids, { homes = [path.dirname(CODEX_SESSIONS_DIR)], walk = () => transcriptWorkerCall('codexThreadMetas', { homes }, () => null), filesOf = codexConversationFiles } = {}) {
  const facts = await walk(); if (!facts || !Array.isArray(facts.metas) || facts.unread) return null;
  const its = new Set(ids), helpers = [], taken = [];
  for (let more = true; more;) { more = false; for (const m of facts.metas) if (m && m.threadId && !its.has(m.threadId) && m.agentKind === 'subagent' && its.has(m.parentThreadId)) { its.add(m.threadId); helpers.push(m.threadId); more = true; } }
  const mergedBy = (id, mine) => facts.metas.some((m) => its.has(m.threadId) === mine && (m.forkedFrom || []).includes(id));
  for (const m of facts.metas) if (its.has(m.threadId)) for (const id of m.forkedFrom || []) if (!its.has(id) && !taken.includes(id) && !mergedBy(id, false)) taken.push(id);
  for (const id of taken) its.add(id);
  const files = new Set([...its].flatMap((id) => [id, ...(filesOf(id) || []).map((fp) => codexFileIdOf(fp)).filter(Boolean)]));
  const base = (m) => (m.historyBase && (m.historyBase.fileId || m.forkedFromId)) || (   // (a file named in a form that is no id: the conversation it is of says enough)
    Number.isInteger(m.forkedFromOrdinal) ? m.forkedFromId : null);
  return { helpers, taken, forks: facts.metas.filter((m) => m && !its.has(m.threadId) && files.has(base(m))).map((m) => ({ id: m.threadId, name: m.name || '' })) };
}

/** The 5s-poll listing (S3): walk + head reads + the /proc scan run in the
 *  transcript worker; only the assembly touches the main thread. The pool refusing ⇒ the metas walk's KEPT listing (row
 *  B-422c: none before the first answer — no discovered rows until the walk answers, said once in the journal), never the walk
 *  inline; the LIVENESS walk never runs inline either (B-f64b: the kept answer, else liveness: 'unknown' on the rows). */
async function listCodexThreadsAsync({ activeSessions } = {}) {
  const wantWitness = [...(activeSessions || [])].some(([, s]) => waitsForWitness(s));   // B-7e2d: only while a conversation waits for its own thread
  const [facts, openThreadIds, holders] = await Promise.all([
    threadMetasOffLoop(),   // row B-422c: the kept listing on a refusal, never the walk inline
    listOpenCodexThreadIdsAsync(),
    wantWitness ? listCodexRolloutHoldersAsync() : null,
  ]);
  const open = holders ? new Set([...(openThreadIds || []), ...holders.map((h) => h.threadId).filter(Boolean)]) : openThreadIds;   // one snapshot: never open without its holder known
  return assembleCodexThreads(facts || { metas: [], mergedThreadIds: [] }, { activeSessions, openThreadIds: open || new Set(), livenessUnknown: !open, owned: ownedThreads(activeSessions, holders) });   // B-f64b: a walk that could not answer is said (liveness: 'unknown'), never a bare «stopped»
}

// oneReadAtATime: the hub's one-history-read-at-a-time gate, a person's line before a bulk resume's (lane resume-all-paced L3) — test-codex-attach-off-loop ⑤ ⑥
/** r2873 (a): THE FINAL WORD («not found»), ONE place — the reader found the rollout ABSENT (a whole walk begun after the miss), and
 *  the conversation is not one this hub started fresh (`_bornHere`): a restored or resumed one is TOLD, never left with a promise that
 *  silently goes away; a fresh one (asked before its file is written) keeps «not known yet» and the re-ask. → the payload's field */
function finalWordFor(sm, session) { return sm && sm.notFound && !(session && session._bornHere) ? { historyNotFound: true } : {}; }

module.exports = {
  finalWordFor,
  CODEX_SESSIONS_DIR,
  CodexSessionMessages,
  findCodexSessionJsonlPath,
  getCodexHistorySessionId,
  listCodexThreads,
  listCodexThreadsAsync,
  codexRelatives,
  listCodexRolloutHoldersAsync, holdersWalkSince, pickStands, ownThreadOf, ownedThreads, ownedThreadIds, captureRoadOf, armCodexWitness, ringCodex, restsCodex, leaveCodex, bellOf, watchLocks, watchesLocks, watchedLocks, BELL_MS, SETTLE_MS, noteProgramOpened, programsOpened, deviceOwnThreadAsk, NOT_YET_ASKS, witnessDelay, birthOfSidecar, sidecarBirthOf, witnessReadable, keptThreadEntryOf, codexIdWhy, CID_NOT_MATCHED, CID_NOT_MATCHABLE, CID_ELSEWHERE,   // B-7e2d
  collectCodexThreadMetas,
  collectCodexThreadMetasAsync,
  assembleCodexThreads,
  listOpenCodexThreadIdsAsync,
  dirCacheStats,
  mergeCodexRecords,
  mergeCodexRecordsAsync,
  parseCodexSessionJsonlAsync,
  oneReadAtATime,
  readsWaiting,
  recordFingerprint,
  userTwinKeys,
  userRecordIdentity,
  codexRecordIdentity,
  userContentKey,
  retractionIdOf,
  USER_RETRACTION_EVENT,
  parseCodexSessionJsonl,
  resolveCodexForkAncestry, resolveCodexForkAncestryAsync, codexEarlierFiles, codexGoesOnFrom, codexTakenBackSpans, codexHistoryFiles, withHoles, withGap, gapSaid, lastTimeOf,
  cutRecordsAtOrdinal,
  tagRecordThread,
  recordThreadOf,
  RECORD_THREAD_KEY,
  parseBufferRecords,
  mergeCounts,   // B-f3f9
};
