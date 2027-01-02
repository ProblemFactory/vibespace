'use strict';
// BOOT RESTORE (decomposition #7): everything that brings sessions back after
// a server restart — the legacy-home project-dir migration self-heal,
// restoreSessions (dtach socket scan → re-attach + meta recovery), the R6
// boot re-open of daemon pipe sessions, and the B-1525 orphaned remote-keeper
// re-adoption sweep. Extracted VERBATIM. ORCH tier; runs once at boot.
const fs = require('fs');
const CALLED = require('./called.js');   // what a conversation is called: its one writer
const { readExactSync } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const os = require('os');
const path = require('path');
const PinRecord = require('../pool-pin-record.js'); // lane lg-group-parents B-526c unit 2: the person's pin record, newer than the meta's after a stop
const SFW = require('../settings-file-words.js'); // B-8dcf item two (PURE): the kinds a governing file covers, for a restored session
const { restoredStreaming, sideTurn } = require('../turn-state.js'); // PURE (lane parked-ask-stall): the ring's last turn-state record
const { leftWaitingOf } = require('../queue-putback.js'); // PURE (row B-b79a): what waited with a wrapper, by its own file
const TF = require('./turn-facts.js'), TURN_ASKS_MS = [2000, 20e3, 120e3, 600e3];   // PURE: nobody says whether its turn runs, and when its wrapper's file is asked again
const HM = require('../heard-marks.js'), HEARD = require('./heard-marks.js');   // how far the hub before this one had heard each chat
const SJ = require('../said-journal.js'); // B-cd4b (the wrapper's hold): which wrapper answers a fence (its sidecar's caps.fence)
const pty = require('node-pty');
const { createMessageManager } = require('../normalizers');
const { costResume, resultsIn } = require('../cost-segments.js'); // PURE (2.369.402): the conversation's cost fold
const costSeedOf = (kept, bufferText) => costResume(kept, resultsIn(bufferText)); // the kept fact, then the results the buffer holds after it
const { pipePtyShim } = require('../pty-duck'); // B-ae4b: the R6 re-open duck holds a listener SET (the liveness stamp + the consumer)
const { dedupWebuiSockets } = require('../session-store');
const { list: harnessList, spawnOf, harnessOf, has: hasHarness } = require('../harnesses');
const { capsOf } = require('../backend-caps.js'); // PURE: caps.streamProtocol (the apiKeySource field lives in a stream-json init record)
const { spawnGroupIds } = require('../new-session-spec.js'); // PURE (lane new-session-form): meta `taskIds` (else an older meta's `taskId`) → the spawned-into list
const { pickCodexThreadCandidate } = require('../codex-thread-pick.js');
const { lockCaptureWanted, captureLockId, lookAtLocks, armLockCapture, adoptCapturedId, restoredForkPending, restoredForkSource, ownsItsId, liveForkPending, addressableId, begunNotOf } = require('../claude-lock-capture'); // the ONE local lock capture (ws-create's create chain + this boot re-arm; the witness is the wrapper's pid)
const { readPpid } = require('../cli-identity');
const { restoreMarks, compacted, marksOf } = require('../seen-marks.js'); // PURE (B-86d3, lane hook-seen-marks): the hook injection's seen marks come back with the session; and what a compaction took of them
const { birthBindOwed, startBack } = require('../task-membership.js'); // PURE (主开发 r15104): the start's groups a session with no id of its own still owes
const { standingBack } = require('../window-standing.js'), { sideSince } = require('../window-conversation.js'), { startGaveOf } = require('../stated-picks.js'); // PURE (row B-0848): a window that was nobody comes back as nobody
const { keyOf } = require('./browser-key.js'), { keyOfRecord } = require('./browser-bindings.js'); // the browser key a live session, or a record, stands for: its own, or the one its start owes it (row B-d63b)
const BUILD_VERSION = (() => { try { return require('../../package.json').version; } catch { return ''; } })(); // the build an intro mark must name to count as seen

const { mk } = require('./lazy.js');
const { sessionSpawnLine } = require('../spawn/line.js'); // PURE (lane antigravity-spawn-argv): the ONE session line, shared with ws-create
const { HANDED_MARK, markOf, handedNames } = require('../conversation-env.js'); // PURE: the computed mark (B-ba47's follow-up)

/** THE CONVERSATION'S POOL PIN from a session meta (2026-09-28): {memberId, at, by} or null —
 *  the ONE expression all three restore sites use (a pin the pool no longer lists is kept: the
 *  per-session pass judges it `pin-member-unknown`, and the automatic rules place it meanwhile). */
function poolPinFromMeta(meta) {
  const p = meta && meta.poolPin;
  return p && typeof p === 'object' && typeof p.memberId === 'string' && p.memberId ? { memberId: p.memberId, at: Number(p.at) || 0, by: typeof p.by === 'string' ? p.by : 'user' } : null;
}

/** Where a restored session's held pool member came from (design-reset-credits
 *  r4): 'ledger' = the engine derived it from the slot-transition ledger and
 *  persisted it; 'no-start' = no stamp AND the meta never recorded `createdAt`
 *  (the restore fills it with the boot instant, and the ledger would then name
 *  the pool default at the BOOT — accounts.poolMemberOfSession answers unknown). */
function heldOriginOf(meta) {
  if (!meta) return null;
  if (typeof meta.heldPoolMember === 'string') return meta.heldPoolOrigin === 'ledger' ? 'ledger' : null;
  // THE MARKER ITSELF IS PERSISTED (r5, reproduced): the restore fills the
  // missing createdAt with the boot instant, and the rename / codex thread-meta
  // writers then persist THAT — so the second restart read a createdAt and the
  // ledger confidently named the pool default at the previous BOOT. The first
  // restore writes `heldPoolOrigin: 'no-start'` (persistNoStart) and it is
  // honoured before createdAt is looked at.
  if (meta.heldPoolOrigin === 'no-start') return 'no-start';
  return meta.createdAt ? null : 'no-start';
}
/** Persist the 'no-start' marker the first time a restore infers it (r5). */
/** (B-d578 F2) the record of a move onto a pool's FALLBACK PROVIDER, as the session meta keeps it — `{poolId, provider, fromMember,
 *  fromModel, toModel, at, by, savedModel?}` — or null (a record that does not read as one is no record: nothing is guessed; a record on a
 *  conversation the meta holds on another member — or on none — is no record either: F2 cure 2, r3041 (d)). */
function poolFallbackOf(meta) {
  const r = meta && meta.poolFallback;
  if (!r || typeof r !== 'object' || typeof r.poolId !== 'string' || typeof r.provider !== 'string' || !/^pv-/.test(r.provider)) return null;
  if (meta.heldPoolMember !== r.provider) return null;   // (F2 cure 2, r3041 (d)) the reader checks it against where the conversation is HELD: a record written before a kill the hub never made (it died between the send and the kill) describes a move that never happened
  const str = (v) => (typeof v === 'string' && v ? v.slice(0, 200) : null);
  return { poolId: r.poolId, provider: r.provider, fromMember: str(r.fromMember), fromModel: str(r.fromModel), toModel: str(r.toModel), at: Number(r.at) || null, by: r.by === 'person' ? 'person' : 'pool', ...(typeof r.savedModel === 'string' ? { savedModel: r.savedModel.slice(0, 200) } : {}) };
}
function persistNoStart(sockFile, meta, { readSessionMeta, writeSessionMeta }) {
  try {
    if (!meta || !meta.accountId || heldOriginOf(meta) !== 'no-start' || meta.heldPoolOrigin === 'no-start') return false; // only a session billed to an account can hold a pool member
    writeSessionMeta(sockFile, { ...(readSessionMeta(sockFile) || meta), heldPoolOrigin: 'no-start' });
    return true;
  } catch { return false; }
}

/** THE RESUMABLE ID (lane dead-socket-keeps-chat-meta): the conversation a session meta can be RESUMED by, as its harness
 *  names it — the descriptor's `store.resumeIdOf` (claude's session uuid, codex's thread, agy's conversation, an ACP
 *  session); a harness with no store (a shell) has none. A backend no registered harness answers for (a plugin's, not
 *  loaded at this boot) keeps its generic id: it cannot be asked, so it is never deleted on a guess. */
function resumeIdOf(meta) {
  if (!meta || typeof meta !== 'object') return null;
  let h;
  try { h = require('../harnesses').get(meta.backend || 'claude'); } catch { h = undefined; }
  if (h === undefined) return typeof meta.backendSessionId === 'string' && meta.backendSessionId ? meta.backendSessionId : null;
  const of = h && h.store && h.store.resumeIdOf;
  if (typeof of !== 'function') return null;
  try { const id = of(meta); return typeof id === 'string' && id ? id : null; } catch { return null; }
}
/** Why a kept meta is stopped — the one producer (a dead socket found by a boot or its re-probe); the client words it
 *  «its process ended while the server was down». A `.json.stopped` written by 2.369.365 carries no reason: the same one. */
const STOP_DEAD_SOCKET = 'dead-socket-at-boot';
/** r6510 (主开发 r6507 / r6510): a LOCAL session whose master the hub found GONE at RUN time — the re-attach ladder's end (five
 *  attaches in a row refused: no preamble, their own exit, both rungs «none»; src/server/session-stdout.js). Its own reason, never
 *  STOP_DEAD_SOCKET's: that one says «while the server was down» and lets a delivery resume it by itself (src/delivery-wake.js);
 *  this one is resumed only by a person's press. The client words it «its process ended outside VibeSpace». */
const STOP_PROCESS_GONE = 'process-gone';
/** A session on a PAIRED machine (an ssh or dial session: spawn/ssh.js and spawn/dial.js set `host` to the machine's id; a dial
 *  session also `_dialDeviceId`). A kept copy is THIS machine's dead socket and its address (backend:id) names no machine — such a
 *  session consumes none, at a turn end or in the sweep. PURE. */
const pairedSession = (s) => !!(s && ((s.host && s.host !== 'local') || s._dialDeviceId));
/** a kept copy's unlink that failed for a reason other than «already gone» is SAID by name — the file stays, the next boot reads
 *  it again; never with nobody told why (主开发's first should on 9efcf735c — every unlink of a kept copy, one sentence) */
function saidUnlinkFailure(sockFile, err) {
  if (err && err.code !== 'ENOENT') console.warn(`[kept] ${sockFile}: its stopped copy could not be removed (${err.code || err.message}) — it stays on disk and the next boot reads it again`);
}
/** B-a5a4 (2) — PURE: did a turn end WELL, so that it proves the resume loaded its conversation? Not a claude `result` that is an
 *  error — a resume the CLI cannot load answers `{type:'result', subtype:'error_during_execution', is_error:true, errors:['No
 *  conversation found with session ID: …']}` on stdout and exits 1 (scripts/test-resume-breaker.mjs's stub, the record the exit
 *  classifier scans); a claude turn that ended capped or interrupted is not counted either (its subtype is no success) — an ACP
 *  max_tokens / refusal end DID answer, so it ran — not an ACP prompt that ended in 'error' or
 *  'cancelled' (acp-events stamps `session._promptStopReason`; a wrapper whose agent died mid-prompt ends it 'error', and agy can
 *  end one 'cancelled' before its agent answered anything). An ACP end that names NO stop reason counts as ran, on purpose: only a
 *  named failure proves the resume did not load. codex's one turn-end call is `task_complete` (codex-events; its record carries
 *  no failure). Anything not proven keeps the copy for the sweep's road. */
function turnRan(rec, session) {
  if (rec && typeof rec === 'object' && (rec.is_error === true || (typeof rec.subtype === 'string' && rec.subtype !== 'success'))) return false;
  if (rec && typeof rec === 'object' && rec.payload && rec.payload.type === 'turn_aborted') return false;   // B-60a0 U4: codex's aborted turn (a person's Stop, a jump's) proves no resume — as the claude interrupted result
  const stop = session && session._promptStopReason;
  return stop !== 'error' && stop !== 'cancelled';
}
// lane end-obeys-verdict (majordomo piece 3): an END ON PURPOSE — a person's Terminate or an agent's admitted end — keeps the same
// stopped record, reason `ended`, with who ended it (kind person | agent, the actor's id, a name) and when (stoppedAt)
const STOP_ENDED = 'ended';
// B-882d (主开发 r7552): a process that ended BY ITSELF after an error ended its turn (its wrapper's meta `endedAfterError`: an Antigravity
// conversation the vendor answered NOT_FOUND, its CLI exiting 3 a second later) keeps a record of its own — the wake road reads it
// (src/delivery-wake.js endedHow): ONE start by a waiting delivery, never a second before a turn of it ended well (`afterError.count`)
const STOP_EXITED_AFTER_ERROR = 'exited-after-error';
// B-882d's wider gap (主开发 r9145 / r9147, lane bl-chat-c): a process that ended BY ITSELF while the hub ran (no fact of the vendor's error:
// that one keeps its richer record above) keeps a record of HOW — its exit code, the signal that ended it, or «not known» when its wrapper
// left no pair (src/exit-facts.js endedByItselfOf, the ONE builder) — and WHEN. The wake road reads it (src/delivery-wake.js endedHow):
// it waits until it is resumed; nothing starts it by itself. Like the ladder's STOP_PROCESS_GONE it is a RUN-TIME record: a later boot's
// retire of the same socket never writes «dead-socket-at-boot» over it (retireDeadSocket, RUN_TIME_REASONS)
const STOP_EXITED_BY_ITSELF = 'exited-by-itself';
// B-0bd4 U2 (主开发 r7574 (b)): THE MAY-RUN MARK — a conversation whose CLI MAY still run on its machine (the keeper could not prove its
// process: its record holds no birth, or its birth could not be read; it signalled nothing and wrote nothing ended), its wrapper ended
// on that mark. Kept STOPPED with a reason of its own: never «ended», never a restart's (no Resume all offers it, no delivery wakes
// it), listed with the mark's words; it leaves only as every kept copy does — the conversation runs again after a Resume that the
// writer sweep ADMITTED (the pid read gone on that machine), or a newer stop. No timer and no age clears it
const STOP_MAY_RUN = 'may-run';
/** PURE: the kept record of a may-run end — the session's meta, stopped now, with the mark: the pid (a positive safe integer only,
 *  a device's input), why (no-birth | unread), when the keeper said it, and the machine (its id and its name). 主开发 r13942 (round 311's
 *  must): a WHOLE copy of a meta read from disk (keepOrphanMarks' orphan file; the live teardown's readSessionMeta) — it takes the builder's
 *  answer to who mints (forkFactsKeptOf) as every other whole copy does; the mark's machine fields read the same meta, unchanged */
function mayRunRecordOf(meta, mark, now = Date.now()) {
  const m = forkFactsKeptOf(meta && typeof meta === 'object' ? meta : {}), k = mark && typeof mark === 'object' ? mark : {};
  const pid = Number.isSafeInteger(k.pid) && k.pid > 0 ? k.pid : null;
  return { ...m, status: 'stopped', stoppedAt: now, stopReason: STOP_MAY_RUN,
    mayRun: { pid, why: k.why === 'unread' ? 'unread' : 'no-birth', at: Number(k.at) > 0 ? Number(k.at) : now, host: m.host || null, machine: m.hostName ? String(m.hostName).slice(0, 120) : (m.host || null) } };
}
let liveKept = null;   // the running hub's kept-record writer (create() sets it): the teardown's road to keepMayRun, no new wiring
const storeWriter = () => require('../store-writer.js').storeWriter();

/** THE KEPT META OF A SESSION (the fields an end's record keeps — one builder: conversation-ops' end and B-882d's exit read it) */
function keptMetaOfSession(s, id) {
  return { webuiSessionId: id, backend: s.backend || 'claude', backendSessionId: s.backendSessionId || s.claudeSessionId || null,
    claudeSessionId: s.claudeSessionId || null, name: s.name || '', ...(s._ownName ? { ownName: s._ownName } : {}), ...(s._namesGiven ? { namesGiven: s._namesGiven } : {}), cwd: s.cwd || '', mode: s.mode || 'terminal', accountId: s._accountId || null,
    openedMode: s._openedMode || null,   // …beside what it was opened with (r16227 (4): src/resume-line.js openedAs)
    createdAt: s.createdAt || null, host: s.host || null, ...(s._nameExplicit === true ? { nameExplicit: true } : {}),   // THE NAME LADDER: the record says whether its name was GIVEN
    ...(s._spawnModel === undefined ? {} : { spawnModel: s._spawnModel || null, pickedModel: s._pickedModel || null }), ...(s._modelLeft ? { modelLeft: s._modelLeft } : {}), ...(require('../provider-ids.js').isThirdPartyAccount(s._heldPoolMember) ? { heldPoolMember: s._heldPoolMember } : {}),   // rows B-a2bc, B-206b: what model it was on, by the names its live record has them, the one its start left behind, and the provider a pool's run was held on
    ...(s._hintsSeen ? { hintsSeen: s._hintsSeen } : {}),   // row B-5e94: what its person has put away beside its box: the next run of it asks (./hints-seen.js carry)
    ...(s._toolPick && typeof s._toolPick === 'object' ? { toolPick: s._toolPick } : {}),   // …and the sandbox, the approval or the tools it was started with beside its mode, by the name its live record has them (row B-5418: a team's member comes back under them)
    ...require('../resume-continuity.js').keptRunFacts(s),   // 主开发 r16359: what a restart of this very run reads, where this hub is gone by then
    ...forkFactsOf(s) };
}
/** 主开发 r16359: WHAT THE RUN A RESTART NAMES HAD, where this hub has no note of it (it was restarted in between) — its own kept record, the hub's own write → { run: the note
 *  (src/resume-continuity.js runValuesOf) } | { run: null, why } (`unread`: one is there and could not be read; `argsLeft`: src/resume-continuity.js keptRunValues): the restart then takes the narrower road, and the journal says why. `named` = {run: its id, at: its start, where the
 *  one who asks knows it}. The record is the one that stands for that conversation (an end on purpose stands over a later exit by itself: keepRank): one of another run of it, under another socket or of another start, is never taken for it */
async function keptRunOf(backend, conversationId, named) {
  const id = named && typeof named.run === 'string' ? named.run : '', sock = 'cw-' + id.slice('sess-'.length); let k = null;
  try { k = liveKeptRecordOf ? await liveKeptRecordOf(`${backend}:${conversationId}`) : null; } catch (e) { return { run: null, why: `its record could not be read (${(e && (e.code || e.name)) || 'an error'})`, unread: true }; }
  const bad = (!k || k.sockFile !== sock) && liveKeptUnreadOf && liveKeptUnreadOf(sock); if (bad) return { run: null, why: `its record could not be read${typeof bad === 'string' ? ` (${bad})` : ''}`, unread: true };
  if (k && k.sockFile !== sock) return { run: null, why: 'the record kept is another run\'s' };
  return require('../resume-continuity.js').keptRunValues(k && k.meta, { id, at: Number(named && named.at) || 0 });
}
/** …AND OF A RUN THAT GOES ON ON ANOTHER MACHINE where this hub's own machine went down, and every window of it (row B-8604): the start of the hub keeps such a record under its socket as an orphan
 *  (retireDeadSocket), and no kept record is made of it → as keptRunOf. By the run's own name alone: a window that went into that run later has a record of its own name */
async function leftRunOf(run) {
  const id = /^sess-[\w-]+$/.test(run || '') ? String(run) : ''; let m = null;
  try { m = id && liveLeftRecordOf ? await liveLeftRecordOf('cw-' + id.slice('sess-'.length)) : null; } catch (e) { if (!e || e.code !== 'ENOENT') return { run: null, why: `what a start of this hub kept of it could not be read (${(e && (e.code || e.name)) || 'an error'})`, unread: true }; }
  return require('../resume-continuity.js').keptRunValues(m, { id });
}
/** 主开发 r13621 (1): A FORK's FACTS RIDE ITS KEPT RECORD as the live meta carries them (ws-create writes them; the boot's copy spreads that
 *  meta) — so keptKey files a fork whose own id never came (restoredForkPending: it still holds its SOURCE's id) under its OWN socket:
 *  never ranked against, merged into or unlinking the source's record, never read by an act on the source. A landed fork: by its own id.
 *  主开发 r13680 (2b): ONLY WHERE THE HARNESS's ROW CAN MINT A FORK for this session's mode and machine (backend-caps forkMinterOf over its
 *  caps) — a terminal whose spawn is the vendor's resume of the id (Codex: forkTerminal false) IS a resume of its source, and its end is
 *  filed by the source's id, as the release files it (a session a release before the fork door made under the fork word) */
function forkFactsOf(s) {
  if (!require('../backend-caps.js').forkMinterOfSession(s.backend || 'claude', s.mode || 'terminal', !s.host)) return {};
  return { ...(s._forkRequested === true ? { forkRequested: true } : {}), ...(typeof s._forkSourceId === 'string' && s._forkSourceId ? { forkSourceId: s._forkSourceId } : {}),
    ...(Array.isArray(s.forkedFrom) && s.forkedFrom.length ? { forkedFrom: s.forkedFrom.filter((x) => typeof x === 'string' && x) } : {}) };
}
/** 主开发 r13787 (1): THE BOOT's COPY OF A DEAD SOCKET's LIVE META takes the builder's answer (forkFactsOf: who mints, src/backend-caps.js
 *  forkMinterOfSession) — where nothing mints a fork for its mode and machine, the fork word and the source a release before the fork door
 *  wrote in the meta are not its record's: its end is filed by its own id, as its run-time end is (a terminal Codex session made under the
 *  fork word IS its source's conversation, resumed). Its chain stays (the harness's own history reads it). PURE: the meta, or a copy of it */
function forkFactsKeptOf(m) {
  if (m && typeof m === 'object' && m.interactive) { const { interactive, ...its } = m; m = its; }   // row B-1c52: what a hub knew of a wrapper that ran, a person's words on their way to it among them: laid in front of the draft by then, and no fact of a run that is over
  if (!m || typeof m !== 'object' || (!m.forkRequested && !m.forkSourceId)) return m;
  if (require('../backend-caps.js').forkMinterOfSession(m.backend || 'claude', m.mode || 'terminal', !m.host)) return m;
  const { forkRequested, forkSourceId, ...rest } = m;
  return rest;
}
/** B-882d — THE KEPT RECORD OF AN EXIT AFTER THE VENDOR's ERROR, PURE: the error's words (another party's text, bounded), the exit's code,
 *  and the COUNT of such exits since a turn of it last ended well (1 = the first: a waiting delivery may start it ONCE). */
function exitedAfterErrorRecordOf(meta, afterError, count, now = Date.now()) {
  const a = afterError && typeof afterError === 'object' ? afterError : {};
  const n = Number.isInteger(count) && count >= 1 ? count : null;   // a count not known is written as none — the wake road reads «not known», never a first time
  return { ...meta, status: 'stopped', stoppedAt: now, stopReason: STOP_EXITED_AFTER_ERROR,
    afterError: { error: String(a.error || '').slice(0, 300), code: a.code == null ? null : String(a.code).slice(0, 20), count: n, ...(a.again ? { again: String(a.again).slice(0, 20) } : {}) } };
}
/** B-882d's wider gap — THE KEPT RECORD OF HOW A PROCESS ENDED BY ITSELF, PURE: the session's kept meta, stopped when the hub SAW the end,
 *  its reason `exited-by-itself`, and exit-facts' one record of HOW as it was built (`byItself` {by, at, code | signal | notKnown, why?,
 *  detail?} — endedByItselfOf). No harness id is read (§78). */
function exitedByItselfRecordOf(meta, byItself, now = Date.now()) {
  const b = byItself && typeof byItself === 'object' ? byItself : { by: 'itself', notKnown: 'unfinalized' };
  const at = Number(b.at) > 0 ? Number(b.at) : now;
  return { ...meta, status: 'stopped', stoppedAt: at, stopReason: STOP_EXITED_BY_ITSELF, byItself: { ...b, by: 'itself', at } };
}
/** OF THE RUN A KEPT RECORD `e` IS OF: when it ended, and `ranAt`, the latest moment at which it surely was: its end, but where a start of the hub only FOUND it ended, its beginning; 0 = not known, or it may run there still (the may-run mark).
 *  `lastRan` = the same two, kept on a record that the end of ANOTHER run was written on: one that a typed flag began and nothing proved (row B-eccc: keepEndOnOlder, conversation-ops beforeOf). That end says that a person left, for
 *  whoever would start the conversation, and when, for the page; of where and when the conversation ran it says nothing (主开发 r17812): one that may run still on a machine that is silent was let go by it */
const lastRanOf = (e) => {
  const f = require('./resume-line.js').keptFacts(e), own = e.meta.lastRan, found = (f.stopReason || STOP_DEAD_SOCKET) === STOP_DEAD_SOCKET ? !(f.endedBy && f.endedBy.kind === 'restart') : !!(f.afterError && f.afterError.dead);
  return { stoppedAt: f.stoppedAt, ranAt: f.stopReason === STOP_MAY_RUN ? 0 : own ? Number(own.ranAt) || 0 : Math.max((f.run && f.run.at) || 0, found ? 0 : f.stoppedAt || 0) };
};
/** B-882d (主开发 r7701 (2)) — THE START MARK, PURE: the record marked started (`on`: the wake road's ONE start after the vendor's error,
 *  written before it starts) or the mark taken back (a start that did not happen). A marked record that stands again answers «stopped
 *  again» (src/delivery-wake.js endedRule) — whatever road its run ended by, seen by a teardown or not (a hub that was down sees none). */
function afterErrorMarked(meta, on, at = Date.now()) {
  const a = { ...((meta && meta.afterError && typeof meta.afterError === 'object') ? meta.afterError : {}) };
  if (on) a.startedAt = at; else delete a.startedAt;
  return { ...meta, afterError: a };
}
/** B-882d (r7701 (2)), PURE: a DEAD run's record (its wrapper's own meta said it ended after the vendor's error while the hub was down —
 *  the boot's retire) carries an earlier record's count of the same conversation, RAISED (an earlier count not stated: none) */
function afterErrorCarried(deadMeta, earlierMeta) {
  const a = (deadMeta && deadMeta.afterError) || {}, e = (earlierMeta && earlierMeta.afterError) || {};
  const prev = Number.isInteger(e.count) && e.count >= 1 ? e.count : null;
  return { ...deadMeta, afterError: { ...a, count: prev == null ? null : prev + 1, carried: true } };
}
// r10662 (b), r10686 (lane hub-loop-stalls, 主开发): ONE WALK FOR ALL SURVIVORS. fuser reads every process's descriptors, so its time
// grows with the machine's table, and the boot asked it once a survivor: the pass walked the whole table once a survivor (on a placed
// table of 10 414 tasks and 230 438 descriptors, machine 1, 2026-12-09: 715 ms for ONE socket, 11.8 s for the pass over 56). The
// installed tool takes every name in ONE call (psmisc fuser 23.7, its manual: «name ...»; -a shows every name given; -v one row a
// process using it; the PIDs alone on stdout, everything else on stderr) and walks once: 756 ms for the 56 there — about 3.3 ms a
// thousand descriptors. So the boot's pass asks ONE fuser over every socket and ONE pgrep over those no process holds.
// ONE_WALK_MS, 20 s, is a CEILING under the pass's own cap (PROBE_CAP_MS), from that measure on a placed table (about six million
// descriptors at that pace) — never a promise about any real hub. NO ANSWER RETIRES NOBODY: a walk that fails, passes its bound or
// leaves a name out answers nothing for those names — each is adopted alive, probe-pending, and asked again after the listen (the
// re-probe, one socket a question, as before)
const ONE_WALK_MS = 20000;
const WALK_ARGS_BYTES = 64 * 1024;   // one call's names (fuser's arguments; pgrep's one pattern): half the kernel's 128 KiB an argument
/** a name a walk carries: printable ASCII only (the tools print a name and a command line as they stand; a line break would cut a
 *  line, a byte outside ASCII may be printed otherwise) — any other is left out BY NAME, unanswered */
const walkable = (n) => typeof n === 'string' && /^[\x20-\x7e]+$/.test(n);
/** PURE: names → { calls: [[name …] …] — each call at most `bytes` of sizeOf, in the names' order — left: the names no call carries
 *  (not walkable; one alone past `bytes`) }: a list the call cannot carry is SPLIT, or left by name — never cut in silence */
function walkCalls(names, sizeOf, bytes = WALK_ARGS_BYTES) {
  const calls = [], left = [];
  let cur = [], used = 0;
  for (const n of names) {
    const sz = walkable(n) ? sizeOf(n) : Infinity;
    if (!(sz <= bytes)) { left.push(n); continue; }
    if (cur.length && used + sz > bytes) { calls.push(cur); cur = []; used = 0; }
    cur.push(n); used += sz;
  }
  if (cur.length) calls.push(cur);
  return { calls, left };
}
/** PURE: fuser -a -v's stderr read back → Map name → true (a row: a process uses it) | false (its line, no row). A NAME's VERDICT BY
 *  AN EXACT COMPARISON OF THAT NAME: a line opens a name's block only when it begins with the WHOLE name and its colon, then a blank or
 *  the line's end (the longest such name, should one name begin another); an indented line under it is one process. A name with no
 *  line of its own has NO entry: no answer for it */
function fuserBlocks(text, names) {
  const want = new Set(names), got = new Map();
  let cur = null;
  for (const line of String(text || '').split('\n')) {
    let head = null;
    if (line && !/^\s/.test(line)) for (let c = line.indexOf(':'); c > 0; c = line.indexOf(':', c + 1)) { const nx = line[c + 1]; if ((nx === undefined || nx === ' ' || nx === '\t') && want.has(line.slice(0, c))) head = line.slice(0, c); }
    if (head !== null) { cur = head; if (!got.has(cur)) got.set(cur, false); if (line.slice(head.length + 1).trim()) got.set(cur, true); continue; }
    if (cur !== null && /^\s+\S/.test(line)) got.set(cur, true);
    else if (line.trim()) cur = null;   // a line of the tool's own that opens no name (a word, an error): no row of any
  }
  return got;
}
/** an ERE quoting every mark the pattern would read (pgrep -f's pattern is POSIX extended): the name matched as its own characters */
const ereQuote = (x) => String(x).replace(/[.[\](){}*+?|^$\\]/g, '\\$&');
/** PURE: pgrep -a's lines («pid command line») read back → Map name → true (a printed command line holds the name's OWN characters,
 *  never a line of `own`) | false. The pattern only narrows what is printed: the verdict is the name itself, compared */
function pgrepHeld(text, names, own = new Set()) {
  const lines = [];
  for (const l of String(text || '').split('\n')) { const t = l.replace(/^\s+/, ''), sp = t.indexOf(' '), pid = Number(sp > 0 ? t.slice(0, sp) : t); if (t && Number.isInteger(pid) && pid > 0 && !own.has(pid)) lines.push(sp > 0 ? t.slice(sp + 1) : ''); }
  return new Map(names.map((n) => [n, lines.some((cmd) => cmd.includes(n))]));
}
/** 主开发 r10987: a start whose program is NOT FOUND (ENOENT — runChild's answer and the starter's read alike); used by ownedP's re-probe road */
const programMissing = (r) => !!r && r.code === 'ENOENT';
/** B-882d: the live instance's keeper of an exit after the vendor's error (set by create(); the teardown reaches it here) */
let liveKeepExitedAfterError = null;
let liveWindowStands = null;   // row B-1137
let liveMarkAfterErrorStart = null;
let bootMetaReadsOnLoop = 0;   // r10118: records the last restore read on the loop (none in hand) — said in its line   // r7701 (2): the live instance's start mark (the wake road reaches it here)
let liveFollowHolder = null, liveKeptRecordOf = null, liveKeptUnreadOf = null, liveKeptPlaceOf = null, liveMayRunYet = null, liveMayReturn = null, liveMayRunAt = null, liveAskAwaited = null, liveAwaitedSince = null, liveAskAnew = null;   // B-4373 slice 1a (r10995 (b)): the live instance's kept-record follow (the move's judge reaches it here)
let liveLeftRecordOf = null;   // row B-8604: the live instance's read of a record its start kept as an orphan (leftRunOf)
/** r12958's named cure (lane lg-providers): a Codex resume still loading when the hub went down, from the wrapper's META (its
 *  `resumeLoading`, kept there while the load stands) → the session's `_resumeLoad` fact, or null. PURE.
 *  r13019 (3): the meta's write is SCHEDULED — a load that landed just before the hub went down can leave the word there; the
 *  wrapper's own STREAM decides: its last `_resume_loading` record (the buffer the restore read) not «loading» ⇒ no fact. A record
 *  written after the restore's read reaches the hub through the catch-up / the live stream (src/server/stdout/codex-events.js),
 *  which clears the fact as for any landing. */
function resumeLoadingOf(wrapperMeta, buffer = null) {
  const L = wrapperMeta && wrapperMeta.resumeLoading;
  if (!L || typeof L !== 'object' || !Number.isFinite(L.startedAt)) return null;
  const said = lastResumeStateOf(buffer);
  if (said && said !== 'loading') return null;
  // r13238 (5): the stream NOT READ (no buffer) — the meta's word stands (not read is never «no load»), marked `unread`: the hub drops
  // it at the first record of that wrapper a loading wrapper cannot write (src/server/stdout/codex-events.js)
  return { state: 'loading', bytes: Number.isFinite(L.bytes) ? L.bytes : null, startedAt: L.startedAt, fork: L.fork === true, ...(buffer == null ? { unread: true } : {}) };
}
/** the state of the LAST `_resume_loading` record in a wrapper's buffer (bytes or text), or null when it holds none. PURE. */
function lastResumeStateOf(buffer) {
  if (buffer == null) return null;
  const text = Buffer.isBuffer(buffer) ? buffer : Buffer.from(String(buffer));
  const at = text.lastIndexOf('"_resume_loading"');
  if (at < 0) return null;
  const a = text.lastIndexOf(10, at) + 1, b = text.indexOf(10, at);
  try { const r = JSON.parse(text.subarray(a, b < 0 ? text.length : b).toString('utf8')); return (r && r.payload && typeof r.payload.state === 'string') ? r.payload.state : null; } catch { return null; }
}
/** 主开发 r18315: the LAST compaction that a wrapper's file (its text) tells of as its program says one (`said`: the harness's `compactionSaid`, or null), or null: one that ended while no hub ran is heard here alone, and only while its record still stands in that ring.
 *  A clear (Claude's `conversation_reset`) begins another conversation in the same file: what is said before the last one is of the one that was left, and the marks that stand are not its (主开发 r18973). PURE. */
function lastCompactionOf(text, said) {
  /** the last record from `from` on that holds `word` and that `of` takes → { got, at } | null */
  const lastOf = (word, of, from) => {
    for (let at = text.lastIndexOf(word); at >= from; at = at ? text.lastIndexOf(word, at - 1) : -1) {
      const b = text.indexOf('\n', at);
      try { const got = of(JSON.parse(text.slice(text.lastIndexOf('\n', at) + 1, b < 0 ? text.length : b))); if (got) return { got, at }; } catch { /* a line that is no record */ }
    }
    return null;
  };
  if (!said) return null; let last = null; const clear = lastOf('"conversation_reset"', (r) => r.type === 'conversation_reset', 0), from = clear ? clear.at : 0;
  for (const word of said.words) { const c = lastOf(word, said.of, from); if (c && (!last || c.got.at > last.at)) last = c.got; }
  return last;
}
/** what a session let go, the newest last (主开发 r15104: letGoThread; row B-0848: a window's program that went on with another conversation) → at most LET_GO_KEPT ids, or null */
const LET_GO_KEPT = 8;
function letGoThreadsOf(list) {
  const l = (Array.isArray(list) ? list : []).filter((x) => typeof x === 'string' && x), out = l.filter((x, i) => l.lastIndexOf(x) === i).slice(-LET_GO_KEPT);
  return out.length ? out : null;
}

let ownDoor = null;   // the file door of a create that was handed none (a suite): one worker for all of them, started at the first look
function create({ rootDir, PORT, BUFFERS_DIR, META_DIR, SOCKETS_DIR, DTACH_CMD,
  NODE_CMD, CHAT_WRAPPER, activeSessions, sessionCounterRef,
  attachToDtach, setupSessionPty, readSessionMeta, writeSessionMeta,
  readSessionMetaOff = null, owedMeta = null, metaSeqOf = null, patchSessionMeta = null, pipeScanReads = 8, onPipeScanTurn = null,   // r10140: the pipe scan's bound (a seam) and its turns · r10118: the boot's reads off the loop (absent: the one synchronous read, as before)
  deleteSessionMeta, broadcastToSession, broadcastActiveSessions,
  refreshWebuiPids, seedWebuiPids = null, getHosts, getDialBridge, getExitProxy = () => null, getDeliver = () => null, lookAtGoal = null, drawUnopened = null, goalLookMs = 5000, turnAsksMs = TURN_ASKS_MS, note = () => { }, step = (name, fn) => fn(), agentEnv, onReadopted = null, getSyncStore = () => null, retireWaitMs = 5000, backfillMs = 3000, onBackfilled = () => { }, deadFactsBoundMs = 2000, roadsListingMs = 30000, readoptGapMs = 500, safeFs = null, rootLookMs = 20000 }) {   // safeFs: the file door (server.js's pool; none handed: one worker of its own), rootLookMs: the look at the transcripts' folder, the locate's own bound (r16668) · retireWaitMs: the duplicate retire's bound for the kernel's word (B-b2d3 step 2; a suite's seam) · deadFactsBoundMs: the re-probe's bound on a dead run's facts (r7934 (1); a suite's seam)
  const hosts = mk(getHosts);
  const dialBridge = mk(getDialBridge);
  const exitProxyRef = mk(getExitProxy); // B-92a4: a session the re-probe un-adopts ends its exit pairs + waiting asks like any ended one
  const deliverRef = mk(getDeliver);   // r13238 (3): a load that leaves with its session gives back its frames' entries now
  /** A GOAL OF CLAUDE's IS MET, CLEARED OR TYPED IN ITS OWN FILE ALONE, and that is looked at behind each end of a turn: one that came to its end while no hub ran had none (./goal-sync.js, off the loop). Once its line stands, one chat after the other */
  let goalAt = 0;
  /** NOBODY SAID WHETHER ITS TURN RUNS (./turn-facts.js unread): its wrapper's file is asked again, off the loop, a few times and ever later. Its program's first word ends the asking too. `from`: a new wrapper's file tells nothing before it has read what its program said on the other machine */
  const unsaid = (session, id) => { if (TF.unread(session)) console.warn(`[boot-restore] ${id}: neither its program nor its wrapper's file says whether a turn runs, and the file is asked no more: nothing that costs a turn starts here by itself until it says a word or somebody writes to it`); };
  const askRuns = (session, id, from = 0) => { const look = (ms) => { if (activeSessions.get(id) === session && TF.unread(session)) void require('./wrapper-files.js').readSidecarFacts(BUFFERS_DIR, id, session.socketPath).then((f) => { const read = performance.now(); HEARD.inTurn(() => { if (performance.now() - read > 1000) { look(ms); return; } /* (it waited behind what others said: a turn may have begun since) */ if (f && activeSessions.get(id) === session && TF.told(session, f.streaming)) broadcastActiveSessions(); if (ms === turnAsksMs.at(-1) && activeSessions.get(id) === session) unsaid(session, id); }); }); }; for (const ms of turnAsksMs) if (ms >= from && TF.unread(session)) setTimeout(() => look(ms), ms).unref?.(); };
  const goalLook = (session, id) => {
    if (!lookAtGoal || session.mode !== 'chat' || capsOf(session.backend || 'claude').streamProtocol !== 'stream-json') return;
    goalAt = Math.max(Date.now() + goalLookMs, goalAt + 40); const t = setTimeout(() => { if (activeSessions.get(id) === session) try { void lookAtGoal(session, id); } catch { /* the next turn's end looks */ } }, goalAt - Date.now()); t.unref?.();
  };
  /** A QUESTION THAT WAITED AS THE LAST HUB WENT waits still, and only a list of its conversation says so: nobody had one before a page opened it, so a question younger than its minute was never told to the person, and one that was over stood in For you for good.
   *  Such a chat is drawn from its ring once its line stands, one after the other (./history-release.js drawUnopened): what watches the questions hears them by that */
  let asksAt = 0;
  const asksLook = (session, id) => {
    if (!drawUnopened || session.mode !== 'chat' || !(require('./main-asks.js').waited(session) || Object.keys(session._helperAskedAt || {}).length || session._turnState === 'requires_action')) return;
    asksAt = Math.max(Date.now() + goalLookMs, asksAt + 200); setTimeout(() => { if (activeSessions.get(id) === session) void drawUnopened(session, id); }, asksAt - Date.now()).unref?.();
  };
  const ensureDir = (p) => { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); };
  // B-526c unit 2 (r1070): the pin record at a LOCAL restore — each pool's folder listed ONCE this boot; the record's decision
  // written back into the meta (paced: the record stays); a record that cannot be read said by name
  const pinListings = new Map();
  const pinAtBoot = (sockFile, read = readSessionMeta) => ({ listing: pinListings, write: PinRecord.writeBack({ readSessionMeta: read, writeSessionMeta }, sockFile), say: (line) => console.warn(line) });   // r10208: the restore hands its record in hand (an owed copy first)
  // unit 2 of (g), follow (主开发 r6695 (1)): THE LATE REGISTRATION's PIN, READ OFF THE LOOP — the record's text (a link) and, for a
  // meta whose pin is a bare clear, the two files' times — decided by restorePin's own pure rule (PinRecord.decide / copyOf) and
  // written back by the store writer over the record in hand: the survivor known to stand on a slow disk is read on no running turn
  const pinInHand = async (meta, sockFile) => {
    if (!meta || !meta.accountId) return null;
    const rp = PinRecord.recordPath(path.dirname(META_DIR), meta.accountId, sockFile);
    let rec = null, error = null, metaAfter = false;
    try { rec = PinRecord.pinOf(await fs.promises.readlink(rp)); if (!rec) error = 'unreadable text'; } catch (e) { if (!(e && e.code === 'ENOENT')) error = (e && e.code) || 'EIO'; }
    if (rec && meta.poolPin === null) { try { const [m, r] = await Promise.all([fs.promises.stat(path.join(META_DIR, sockFile + '.json')), fs.promises.lstat(rp)]); metaAfter = m.mtimeMs > r.mtimeMs; } catch { /* no time: the record decides */ } }
    return { rec, error, metaAfter };
  };
  const pinFromHand = (meta, sockFile, inHand) => {
    const pin = inHand.pre && inHand.pre.pin;
    if (!pin) return;
    if (pin.error) console.warn(`[pool] the pin record of ${sockFile} could not be read (${pin.error}) — the session meta's pin is used`);
    if (!pin.rec) return;
    const mp = meta.poolPin === undefined ? undefined : meta.poolPin;
    if (PinRecord.decide(pin.rec, mp, { metaAfter: pin.metaAfter }) === 'meta') return;
    const copy = PinRecord.copyOf(pin.rec), same = JSON.stringify(mp) === JSON.stringify(copy), prev = { ...inHand.meta, ...inHand.patch };   // r6829: the record as it stands, handed to the writer (its owner check reads no second time)
    meta.poolPin = copy;
    if (!same) { inHand.patch.poolPin = copy; try { writeSessionMeta(sockFile, { ...inHand.meta, ...inHand.patch }, { prev }); } catch (e) { console.warn(`[pool] the pin of ${sockFile} could not be written back into its meta (${(e && e.code) || (e && e.message) || e})`); } }
  };
  // THE CLASSIFIER REROUTE SURVIVES A RESTART (2026-09-13 r3 §7). The stamp
  // says "the CLI is answering with a model we did not ask for"; it is
  // announced ONCE and `scope:"session"`, so it can never be re-learned from
  // the stream — only the file carries it. ONE rule, spread into the THREE
  // sites that hydrate `_pickedModel` (a census in test-fable-cap-pool-storm
  // requires every one of them to restore it, so a fourth restore path goes
  // red instead of silently dropping the fact). A shape with no `to` is not a
  // stamp: `projectionFamilyFor`/`servedDefinesModel` both key off it, and a
  // half-object would read as "no reroute" anyway — say so here, once.
  const restoredFallback = (meta) => {
    const fb = meta && meta.servedViaFallback;
    return (fb && typeof fb === 'object' && fb.to)
      ? { from: fb.from || null, to: fb.to, at: Number(fb.at) || 0 } : null;
  };
// THE meta→session CONVERSATION facts (rv-server M3, dc-harness-store
// 2.369.213) — ONE spelling for the three restore paths (restoreSessions,
// restoreAgentdPipeSessions, readoptOrphanKeeperSessions), which used to
// hand-copy them (35 / 10 / 21 assignments, drifting). `transportFacts` = the
// transport-only fields (socket / keeper / pipe / port) and the per-path rows
// a path has never restored (kept per path so behaviour is unchanged); they win.
// the B-f276 remainder (browser-profiles.json, its read r4 S12): a conversation restored LATE — a pipe re-opened, a remote orphan
// re-adopted, after the keeper's boot owed the restored ones — owes the pin its create could not judge, as those do (idempotent)
function oweRestoredPin(session) {
  if (!session || !session._browserKey || !session._browserPinOwed) return;
  try { require('./browser-keeper.js').keeper()?.owePin?.(session._browserKey, { ...session._browserPinOwed, restored: true }); } catch (e) { console.warn('[browser] a late-restored conversation\'s owed pin —', e && e.message); }
}
// 主开发 r11389 (row B-574d, family (3)): THE STAMP ON THE RECORD as a restore read it — set at each of the three restore sites beside the
// session sessionFromMeta builds (kept out of the builder: suites evaluate it on its own). A turn's end compares with it in memory
// (usage-pool-engine persistRequestStamp reads nothing of the record); an UNREAD record's is not known (null: the next turn end writes)
function stampOnRecordOf(meta) {
  if (!meta || typeof meta !== 'object' || require('./session-meta-verdict.js').isUnread(meta)) return null;
  return { lastRequestAt: meta.lastRequestAt, lastRequestMember: meta.lastRequestMember, cacheFact: meta.cacheFact, compactedAt: meta.compactedAt };
}
function sessionFromMeta(meta, transportFacts) {
  return {
    clients: new Map(),
    cwd: meta.cwd || os.homedir(),
    _nameExplicit: meta.nameExplicit === true, // lane peer-card-sender: a name given at creation / by a rename
    // what it is called by itself, where the person's name stands, the names it had until a moment ago, and the person's names its program was started with (src/server/called.js)
    _ownName: meta.ownName && typeof meta.ownName.name === 'string' ? { name: meta.ownName.name, explicit: meta.ownName.explicit === true } : null,
    _calledBefore: Array.isArray(meta.calledBefore) ? meta.calledBefore.filter((x) => x && typeof x.name === 'string' && Number(x.until) > 0) : null,
    _namesGiven: Array.isArray(meta.namesGiven) ? meta.namesGiven.filter((x) => typeof x === 'string') : null,
    _purpose: (/^(sign-in|install:[a-z0-9][a-z0-9-]{0,39})$/.exec(meta.purpose) || [null])[0], // = day-one.js knownPurpose
    createdAt: meta.createdAt || Date.now(),
    claudeSessionId: meta.claudeSessionId || null,
    _begunId: typeof meta.begunId === 'string' ? meta.begunId : null,   // round 572: the conversation its own start began (claude-lock-capture begunIdOf)
    _forkSourceId: restoredForkSource(meta),   // B-5a4d root (r3282): the conversation a fork was made FROM comes back with it (the restore's one rule — a pre-.134 record's by its own chain)
    agentToken: meta.agentToken || null, // vibespace-status auth survives restarts
    _accountId: meta.accountId || null, // billing identity the session was spawned with (badge only — env lives in the surviving process)
    // …and the ROAD its readings came by (lane oat-identity-fix-r3, verify r3 F-R1): how it billed, which road its long-lived
    // token rides, its generation — a meta older than the stamp restores none, and the engine then treats the road as
    // UNKNOWN (no witness's producer, judges nothing), never as the login
    _billingHow: typeof meta.billingHow === 'string' && meta.billingHow ? meta.billingHow : null,
    _oatRoad: meta.oatRoad === 'env' || meta.oatRoad === 'file' ? meta.oatRoad : null,
    _oatGen: Number(meta.oatGen) > 0 ? Number(meta.oatGen) : null,
    // Permission mode isn't recoverable from the JSONL (init records are
    // stdout-only) — restore what the session was launched with
    _permissionMode: meta.permissionMode || null,
    // what it was opened with (src/resume-line.js openedAs); a question still open is closed here: what its program said while the hub was down was heard by nobody
    _openedMode: meta.openedMode && typeof meta.openedMode === 'object' ? (meta.openedMode.named === '' && typeof meta.openedMode.is !== 'string' ? { ...meta.openedMode, is: '' } : meta.openedMode) : null,
    _modeSaid: meta.modeSaid && typeof meta.modeSaid === 'object' && !Array.isArray(meta.modeSaid) ? meta.modeSaid : null, // what its program stated of the permission it runs under (src/mode-reach.js): nothing says it again after a restart
    _effort: meta.effort || null,
    _modelOrigin: meta.modelOrigin || null, _effortOrigin: meta.effortOrigin || null, // B-6b6d: the spawn's model/effort ORIGIN survives a restart (else the panel's honest row degrades to a guess)
    _savedAtStart: meta.savedAtStart && typeof meta.savedAtStart === 'object' ? meta.savedAtStart : null, // 主开发 r15096: what was saved with the conversation as this run began (its restart compares; a record from before: not known)
    _wentOn: meta.wentOn && typeof meta.wentOn.id === 'string' && meta.wentOn.id ? { id: meta.wentOn.id, saved: meta.wentOn.saved === true } : null, // row B-560b: the conversation its program went on in (a /clear), and did the settings go along
    _startedByKey: typeof meta.startedByKey === 'boolean' ? meta.startedByKey : null, // 主开发 r16359: did an automation key start this run (a record from before: not known)
    _valuesNotKnown: meta.valuesNotKnown || false, // B-fb3d, B-a69b: this window went back into a program that ran already: what it runs with is not known, but whose account it is may be (src/resume-continuity.js)
    _argsLeftOut: meta.argsLeftOut === true || null, // row B-4492: was it started without the instance's arguments that name a permission mode (its restart is too)
    _modelLeft: typeof meta.modelLeft === 'string' && meta.modelLeft ? meta.modelLeft : null, // rows B-a2bc, B-206b: whose word the model its start left behind was (src/stated-picks.js `noteOf`)
    _picks: meta.picks && typeof meta.picks === 'object' ? meta.picks : { saved: true }, // 主开发 r15027: the stated picks it still owes, or that none are owed; a record from before that rule owes nothing (r15159: what it was born with may be a default, and a default is never saved)
    _outputStyle: meta.outputStyle || null, // 2.369.58: the chip must not report "default" for a session really running a style
    // B-437e U1: the files switch AS THE RUNNING CLI STARTED WITH IT (its start's facts, kept in the meta) — kept as stored and read
    // through factsFromMeta wherever they are said (liveFactOf); no free name here: a dozen suites lift this function on its own
    ...(meta.fileCheckpoints && typeof meta.fileCheckpoints === 'object' ? { _fileCheckpointsFacts: meta.fileCheckpoints, _fileCheckpoints: meta.fileCheckpoints.on === true && Number(meta.fileCheckpoints.at) > 0 } : {}),
    _worktree: !!meta.worktree, _worktreePath: meta.worktreePath || null,
    _toolPick: meta.toolPick && typeof meta.toolPick === 'object' && !Array.isArray(meta.toolPick) ? meta.toolPick : null, // lane new-session-form: the 「可用工具」 pick the process was spawned with
    _vcs: meta.vcs && typeof meta.vcs === 'object' ? meta.vcs : null, _prLinks: Array.isArray(meta.prLinks) ? meta.prLinks : null, // the git chip, the PR chips
    _cliTitle: typeof meta.cliTitle === 'string' && meta.cliTitle && !/^Session \d+$/.test(meta.cliTitle) ? meta.cliTitle : null, _nameAsk: meta.nameAsk || null, // its program's own title
    // B-460d: the CPU priority the process STARTED with (src/server/spawn-priority.js factOf, spelled inline: this body is
    // compiled alone by test-oat-identity) — the running process keeps it across the hub's restart, so its properties do
    _cpuNice: meta.cpuNice && typeof meta.cpuNice === 'object' && Number.isInteger(meta.cpuNice.by) && meta.cpuNice.by >= 0 && meta.cpuNice.by <= 19 && (meta.cpuNice.by > 0 || ['off', 'no-nice', 'remote'].includes(meta.cpuNice.why)) ? (meta.cpuNice.by > 0 ? { by: meta.cpuNice.by, ...(meta.cpuNice.of === 'login' ? { of: 'login', ...(meta.cpuNice.join === true ? { join: true } : {}) } : {}) } : { by: 0, why: meta.cpuNice.why, ...(meta.cpuNice.join === true ? { join: true } : {}) }) : null,   // B-460d follow: an ssh road's `of` / `join` kept across a restart — spawn-priority factOf's rule, inline (this function is evaluated on its own by suites: no require here; test-session-spawn-line holds the two equal)
    _frontThere: meta.frontThere === true,   // row B-9a0f, step three: before standingBack, which reads whether this window is followed
    _copyOwn: meta.copyOwn === true,   // row B-f7b2: the conversation its own start began is the one that the program of a copy started with (src/server/claude-there.js)
    // lane auto-resume-bulk: WHY it stopped (a usage wall / an overloaded model) survives a restart — the card keeps its
    // mark until the session runs again — and so does a per-session auto-resume choice (the bulk «turn it on for every
    // session» was undone by every deploy before: the flag lived only in memory and in the client's resume config)
    _hintsSeen: meta.hintsSeen && typeof meta.hintsSeen === 'object' ? meta.hintsSeen : null, // row B-5e94: the hints beside its box that a person has put away (every reader looks at it anew: src/server/hints-seen.js)
    _stoppedBy: meta.stoppedBy && typeof meta.stoppedBy === 'object' ? meta.stoppedBy : null, // every reader re-validates it (src/stopped-by.js normalizeStoppedBy); this function is also evaluated stand-alone by suites, so it names nothing outside it
    _modeOwed: Array.isArray(meta.modeOwed) && meta.modeOwed.length ? meta.modeOwed.filter((x) => x && typeof x === 'object').map((x) => ({ ...x, then: true })) : null, // what somebody said of its mode before this start, and its program had not answered: whose its next word is (src/server/mode-notes.js owes)
    _beforePlan: meta.permissionMode === 'plan' && meta.beforePlan && typeof meta.beforePlan === 'object' ? meta.beforePlan : null, // row B-4e07: what it was in before the plan it is in
    ...(typeof meta.autoResume === 'boolean' ? { _autoResume: meta.autoResume } : {}),
    ...(typeof meta.waitedBack === 'string' ? { _waitedBefore: meta.waitedBack } : {}), // B-b79a: what waited with its wrapper at an end this hub saw and took back: given back then (src/server/queue-putback.js atEnd)
    // agent-browser P0 (§3.2.1): the CONVERSATION's browser identity and the
    // user-data-dir rung it spawned on. Restored so a later resume of this
    // conversation finds its key and the orphan sweep sees this session as
    // live in memory as well as on disk.
    _poolPin: poolPinFromMeta(meta), // THE CONVERSATION'S PIN (2026-09-28) survives a restart
    // lane cache-warmth-compact: what the last request's record SAID about the prompt cache (its TTL, read / created / cold —
    // amendment 1) and a compaction's reset still standing survive a restart beside the stamp (the three paths' own lines)
    _cacheFact: meta.cacheFact && typeof meta.cacheFact === 'object' && !Array.isArray(meta.cacheFact) ? meta.cacheFact : null,
    _compactedAt: Number(meta.compactedAt) > 0 ? Number(meta.compactedAt) : null,
    _browserWent: Array.isArray(meta.browserWent) && meta.browserWent.length ? meta.browserWent : null, _browserKey: meta.browserKey || null, _browserKeyOwed: (!meta.browserKey && meta.browserKeyOwed) || null, _browserVariant: meta.browserVariant || null, _browserProfileId: meta.browserProfileId || null, _browserPinOrigin: meta.browserPinOrigin || null, _browserPinOwed: meta.browserPinOwed && typeof meta.browserPinOwed === 'object' && !Array.isArray(meta.browserPinOwed) ? meta.browserPinOwed : null, _browserEnv: Array.isArray(meta.browserEnv) ? meta.browserEnv : null, _browserProfileActive: typeof meta.browserProfileActive === 'string' ? meta.browserProfileActive : null, _browserCap: Number.isInteger(meta.browserCap) ? meta.browserCap : null, _channelTouches: Array.isArray(meta.channelTouches) ? meta.channelTouches : null, _groupCards: Array.isArray(meta.groupCards) ? meta.groupCards : null,
    _unsaid: meta.unsaid === true || meta.unsaid === 'resumed',   // row B-853f: nobody has said a word in the conversation that it began
    ...restoreMarks(meta.seenMarks, BUILD_VERSION), // B-86d3: the seen marks (groups' instants + folder digests + lite diff snapshots, the preamble hash, the intros' build) — a restart re-sends only what changed
    ...transportFacts,
  };
}

// ── Personalized-username migration self-heal (2.236.1, userW's real
// incident): the 3.5.0 image renames the container user vibe→<name> and
// symlinks /home/vibe → /home/<name>, which covers every recorded ABSOLUTE
// path — but claude encodes its per-project transcript dirs from the
// RESOLVED cwd, so pre-migration transcripts live under
// projects/-home-vibe-* while post-migration resumes look in
// -home-<name>-* → "No conversation found with session ID". Heal at boot:
// rename each -home-vibe-* dir to the new encoding and leave the old name
// as a symlink (VibeSpace's own cwdToProjectDir over recorded /home/vibe
// cwds keeps working through it). Idempotent; collisions skipped with a log.
function migrateLegacyHomeProjects() {
  try {
    // B-ba47 shape H: a THROWAWAY hub (the one test) never relinks a person's transcript folders
    if (require('./throwaway-root.js').throwaway()) { console.log('[migrate] legacy home projects: refused — this copy is a throwaway one; only an installed copy relinks a person\'s transcript folders'); return; }
    const home = os.homedir();
    if (path.basename(home) === 'vibe') return;
    let st; try { st = fs.lstatSync('/home/vibe'); } catch { return; }
    if (!st.isSymbolicLink()) return;
    // the transcript-dir layout is the harness's (store.homeRename — claude: src/harnesses/claude-home.js)
    for (const h of harnessList()) { const hr = h.store && h.store.homeRename; if (hr && typeof hr.relinkLegacy === 'function') hr.relinkLegacy(home, 'vibe'); }
  } catch (e) { console.warn('[migrate] legacy home projects check failed:', e.message); }
}

// THE CLAUDE LOCK CAPTURE for a restored session (src/claude-lock-capture.js):
// the same pid witness and the same no-cap backoff as ws-create's create
// chain — a restored pending TERMINAL fork included (its source's lock
// excluded, its borrowed id claims nothing). A lock is adopted only when its
// pid is alive and descends from THIS session's wrapper: the old clock window
// adopted an external same-cwd claude's lock started 3 s before the fork and
// cleared the fork flag on that guess, irreversibly. Arming twice is a no-op.
const restoredSidecars = new Map();
const sidecarOfRestored = (id) => restoredSidecars.get(id) || path.join(BUFFERS_DIR, id + '.json');
/** row B-8c35: a chat a person cleared before this start runs a conversation that nobody has told this hub of: its lock says which */
const lookAtRestoredLocks = (sessions) => { return lookAtLocks(sessions, { sessionsDir: require('../session-store').SESSIONS_DIR, sidecarOf: sidecarOfRestored, readPpid }).then((n) => { if (n) broadcastActiveSessions(); }).catch(() => { }); };
// …ONE LOOK FOR ALL THAT COME IN ONE MOMENT, for each reads the whole folder: a chat that comes behind the others, or a pipe session opened again, waits for the look before it and is taken
// with those that came meanwhile. `locksLooked` is that look, waited for two seconds at most: a terminal is asked behind it, a late one too
let locksLooked = Promise.resolve(), lateLook = null;
const lookWithin = (sessions) => Promise.race([lookAtRestoredLocks(sessions), new Promise((r) => setTimeout(r, 2000))]);
const lookFirst = (sessions) => { lateLook = null; return (locksLooked = lookWithin(sessions)); };   // the finish's, over all that are back: whoever waited for a look of its own is among them
const lookAtLate = (id, session) => {
  if (lateLook) { lateLook.push([id, session]); return; }
  const list = lateLook = [[id, session]];
  locksLooked = locksLooked.then(() => new Promise((r) => setTimeout(r, 50))).then(() => { if (lateLook === list) lateLook = null; return lookWithin(list); });
};
function armRestoredCapture(id, s) {
  if (s && s.host) { dialProgramBack(id); return; }   // row B-8656: a Claude terminal on a paired machine: that machine is asked
  if (!s || s.host || s.backend !== 'claude' || !lockCaptureWanted(s)) return;
  const { SESSIONS_DIR } = require('../session-store');
  const sidecarPath = sidecarOfRestored(id);
  armLockCapture({
    id, session: s, activeSessions,
    attempt: () => captureLockId({ session: s, id, activeSessions, sessionsDir: SESSIONS_DIR, sidecarPath, readPpid }),
    onAdopt: (lockId) => {
      const adopted = adoptCapturedId(s, lockId);
      if (s.sockName) { try { if (patchSessionMeta) patchSessionMeta(s.sockName, adopted, { durable: true }).catch(() => { }); else writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), ...adopted }, { durable: true }); } catch {} }   // r10118: the adopt patches OFF the loop
      broadcastActiveSessions();
    },
  });
}

// THE ID RECAPTURE STANDS IN A SCOPE OF ITS OWN (主开发 r15104): the let-go below asks it for the hub's life, and a witness that waits holds its
// adoption. Declared inside restoreSessionsBody, either one kept that start's whole scope: every survivor's folded buffer with it
function idRecapture() {
  // B-7e2d (主开发 r11503): ONE adoption body for the restore's two roads — the witness (a local terminal conversation, F3) and the
  // folder-and-time picker (chat, a hub with no process file system); ONE THREAD, ONE CONVERSATION (F4): refused, said by ids, when
  // another live conversation holds the thread. → true when adopted
  const adoptRestoredThread = (id, s, threadId, m) => {
    const holder = threadId ? [...activeSessions].find(([oid, os]) => oid !== id && !!os && (os.backendSessionId === threadId || os.claudeSessionId === threadId)) : null;
    if (holder) { console.log(`[restore] ${id}: codex thread ${threadId} is already conversation ${holder[0]}'s — not adopted`); return false; }
    require('./window-standing.js').current().firstId(id, s, threadId);   // row B-9a0f (r19078): as at the create's own adoption
    s.backendSessionId = threadId || null;
    s.claudeSessionId = null;
    require('./sent-record.js').adoptFor(s);   // B-9a2e part 2: an id report — a send made before the thread was matched follows it
    if (m && m.name) CALLED.own(s, m.name);
    if (m && m.cwd) s.cwd = m.cwd;
    delete s._codexPicking; require('./window-standing.js').current().follows(id, s);   // row B-9a0f, step two
    if (s.backendSessionId && s.sockName) {
      try { const ch = { ...CALLED.facts(s), cwd: s.cwd, backendSessionId: s.backendSessionId, claudeSessionId: null }; if (patchSessionMeta) patchSessionMeta(s.sockName, ch, { durable: true }).catch(() => { }); else writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), ...ch }, { durable: true }); } catch {}   // r10208: patched OFF the loop (durable); the one-read write for a caller with no patch
    }
    return !!s.backendSessionId;
  };
  const restorePicks = new Set();   // S4 (主开发 r11625): the conversations THIS pass's picker tries — a create's own capture is never swept
  const recaptureIds = (attempts, only = null, byPicker = false) => {   // r6695 (5): `only` — a late survivor's own; M1 (r11625): `byPicker` — its sidecar records no birth
    let missing = false;
    for (const [id, s] of activeSessions) {
      if (only && id !== only) continue;
      if (s.backend === 'codex' && !s.backendSessionId) {
        if (s._nobody) continue;   // row B-9a0f: it had one, and its program went on: which one it runs is asked by that law (window-standing askAll), and none is taken for its first
        if ((s._codexPicking && !restorePicks.has(id)) || s._codexWitness === 'waiting') continue;   // S4 (主开发 r11625): a capture already running (the create's picker, a witness) is its own — never swept, never marked ended
        // F2: another machine — nothing on this hub reaches its file; its refusal says so (never a restart's promise)
        if (s.host) {
          // B-7e2d (主开发 r14696): a terminal conversation on a PAIRED MACHINE asks its own device, as at its create (the op
          // codex-own-thread, by its id alone); an agent without the op, or a machine with no process file system, ends as the release does
          if (s.mode !== 'chat' && s._agentdSession && hosts && typeof hosts.connectedDevice === 'function') {
            const CSd = require('../codex-session-store');
            CSd.armCodexWitness({ id, session: s, activeSessions, wrapperOf: () => null,
              ownAsync: CSd.deviceOwnThreadAsk({ deviceOf: () => hosts.connectedDevice(s.host), sid: id, opening: () => require('./conversation-ops.js').openedSince(id, s) }),
              onAdopt: (tid) => { const ok = adoptRestoredThread(id, s, tid, CSd.keptThreadEntryOf(tid)); if (ok) broadcastActiveSessions(); return ok; },
              onNoBirth: () => { if (!s.backendSessionId) s._codexCaptureEnded = true; }, announce: broadcastActiveSessions });
            continue;
          }
          if (s.mode !== 'chat') s._codexCaptureEnded = true; continue;
        }
        const CS = require('../codex-session-store');
        // F3 (主开发 r11503): a LOCAL terminal conversation is armed with the SAME witness as at its create — its wrapper's birth from its
        // own sidecar, off the loop; no end while it lives without an id — never the five tries of the folder and the clock
        if (!byPicker && CS.captureRoadOf({ mode: s.mode, host: s.host, backendSessionId: s.backendSessionId }) === 'witness') {
          // S3 (主开发 r11625): its own sidecar by its id alone — no socket path, as the create (a path made the resolver walk every process)
          CS.armCodexWitness({ id, session: s, activeSessions, wrapperOf: () => require('./wrapper-files.js').readSidecarFacts(BUFFERS_DIR, id, null).then(CS.sidecarBirthOf),
            onAdopt: (tid) => { const ok = adoptRestoredThread(id, s, tid, CS.keptThreadEntryOf(tid)); if (ok) broadcastActiveSessions(); return ok; },
            onNoBirth: () => recaptureIds(5, id, true), announce: broadcastActiveSessions, watch: require('../watch-door.js').watch, tells: () => require('./terminal-says.js').hasTold(s) });   // M1: a sidecar with no birth — the release's five tries, at once
          continue;
        }
        if (s.mode !== 'chat') { s._codexPicking = true; restorePicks.add(id); }   // F2: «not matched yet» while it tries (no process file system, or M1's no birth)
        try {
          const matched = pickCodexThreadCandidate({ activeSessions, webuiSessionId: id, cwd: s.cwd, createdAt: s.createdAt, baselineThreadIds: null, pathLib: path });
          // no create-time baseline here — refuse clearly-stale threads (the
          // same startedAt window the claude lock guard uses)
          if (matched && (Number(matched.startedAt) || 0) > (s.createdAt || 0) - 5000) {
            // S1 (主开发 r11628): ONE THREAD, ONE CONVERSATION AT THE PICK — while a local conversation waits for its witness (at the restore's
            // own pass no holders walk has run yet), adopted only on a holders walk that began after the pick; told when it lands
            const tid = matched.backendSessionId || matched.sessionId || null;
            CS.pickStands(activeSessions, id, tid).then((ok) => {
              if (ok && activeSessions.get(id) === s && !s.backendSessionId && adoptRestoredThread(id, s, tid, matched)) broadcastActiveSessions();
            }).catch(() => { });   // r11740 F2: a throw in the adoption is a no — the next pass tries again
          }
        } catch {}
        if (!s.backendSessionId) missing = true;
        if (!s.backendSessionId && attempts <= 1 && s._codexPicking) { delete s._codexPicking; restorePicks.delete(id); s._codexCaptureEnded = true; }   // F2: its tries spent — the true way out
      }
    }
    if (missing && attempts > 1) setTimeout(() => recaptureIds(attempts - 1, only, byPicker), 2000);
  };
  return recaptureIds;
}
const recaptureIds = idRecapture();
// B-7e2d's follow (主开发 r15077): THE THREAD OF A PROGRAM THAT ENDED IS LET GO. A Codex terminal on a paired machine adopts its thread A
// from its device; its program ends, and the device opens a command anew under the same conversation (never a terminal that comes back: since
// B-fb3d it attaches to the program its machine holds, answered `existing`). THE COMMAND ITSELF TELLS whose thread the new program can be: a
// terminal started as a resume names A in it and keeps A; any other starts a thread of its own at its first prompt, and A is not it —
// kept, the hub showed A for a terminal that ran B, a resume of A opened this terminal, and B stood as an outside row. No count of opens
// and no saved field: a conversation that adopted before this rule, or whose hub ended between the open and the write, is judged the
// same at its next open. Only a harness whose CLI mints its id after the spawn (spawn.threadBaseline) is asked about.
// THE RECORD LOSES THE ID BEFORE THE DEVICE IS ASKED AGAIN (主开发 r15081): a hub that ends between the two comes back with no id and
// asks, never with the old one — until the write answered the conversation says it waits, so no pass of the recapture takes it earlier
// (a write that did not land is tried again by the store, and the device is asked all the same). → true when let go
// WHAT IT LET GO IS SAID (主开发 r15104): `_letGoThreads`, the newest last (at most LET_GO_KEPT), in the record as `letGoThreads` and in
// the session list as `letGo` — a saved window of this session still names the old thread, and a page that reads it knows that thread is
// this terminal's no more (src/lib/desktop-record.js letItGo); and the start's groups are owed the next thread (birthBindOwed).
// WHEN is kept beside it (`_letGoAt`, in the record as `letGoAt`; row B-34bd): who took the old thread out of a Task Group BY THEN took this
// terminal out, and a press made later is that conversation's own — asked again at every start of the hub, so the time is in the record
const letGoPatchOf = (s) => ({ backendSessionId: null, claudeSessionId: null, letGoThreads: s._letGoThreads, letGoAt: s._letGoAt, letGoOlder: s._letGoOlder, startOwes: s._birthBind || null, begunNot: null, openedThere: null, ticked: require('./conversation-ops.js').ticksKept(s) });   // row B-16eb: what its start owes stands in the record with the rest (row B-604a: what was ticked for its conversation too)
function letGoThread(id, s, program) {
  const threadId = s && s.mode !== 'chat' ? s.backendSessionId || s.claudeSessionId : null;
  if (threadId && require('../window-reach.js').byLocks(s)) return false;   // row B-9a0f, step three: its machine says which conversation that program has in front (dialProgramOpened asks), as for a Claude there: nothing is let go before
  if (!threadId || !program || typeof spawnOf(s.backend || 'claude').threadBaseline !== 'function') return false;
  if ([program.cmd, ...(Array.isArray(program.args) ? program.args : [])].some((w) => String(w).includes(threadId))) return false;
  const not = begunNotOf(s); s._letGoOlder = !!not && not.is === 'older'; s._begunNot = null; s._openedThere = null;   // row B-16eb: a thread that was there before this window was taken by no group of its start: none is asked whether it still takes the next
  s.backendSessionId = null; s.claudeSessionId = null; delete s._codexCaptureEnded; s._codexWitness = 'waiting';
  require('./sent-record.js').letGo(s);
  require('./window-standing.js').current().nameAgain(id, threadId);   // row B-9a0f (r19078): what a person left that thread out of holds for the window by its name again, till the next one
  s._letGoThreads = letGoThreadsOf([...(s._letGoThreads || []), threadId]); s._letGoAt = Date.now();
  require('./conversation-ops.js').ticksLeft(id, s, threadId);   // row B-604a: what was ticked for that thread and is not given yet is offered to it; the next is owed what the window's start ticked, anew
  s._birthBind = birthBindOwed(s);   // its start's groups took the thread that ended: they are owed the next one
  const lost = s.sockName && patchSessionMeta ? patchSessionMeta(s.sockName, letGoPatchOf(s), { durable: true }).catch(() => false) : Promise.resolve(false);
  lost.then(() => {
    if (activeSessions.get(id) !== s || s.backendSessionId) return;
    delete s._codexWitness;
    recaptureIds(5, id);
  });
  console.log(`[session] ${id}: its machine opened a new program whose command does not name its thread — codex thread ${threadId} let go, its machine is asked again`);
  return true;
}
/** A NEW PROGRAM IN THE WINDOW: when its machine started the one before it says nothing of this one, whatever thread the window shows, and where it shows none (letGoThread goes no further there). The kept time goes, in the record too (row B-16eb, round 704) */
function forgetOpened(s, program, inHand = null) {
  if (!program || !s._openedThere) return;
  s._openedThere = null; if (inHand) inHand.patch.openedThere = null;
  if (s.sockName && patchSessionMeta) void patchSessionMeta(s.sockName, { openedThere: null }, { durable: true }).catch(() => { });   // (the store tries again and says so)
}
/** The dial bridge's word (DialSessionBridge onProgram): a new program was opened under this conversation. One not registered yet asks
 *  the bridge itself, at its registration (openedProgram). */
function dialProgramOpened(id, program) {
  const s = activeSessions.get(id);
  if (!s) return;
  require('../codex-session-store').noteProgramOpened(s);   // an answer still out about the program before it is not adopted
  forgetOpened(s, program);
  require('./conversation-ops.js').askedThere.programOpened(id, s);   // row B-8656: …and a Claude terminal's machine is asked of this one from its start
  if (letGoThread(id, s, program)) broadcastActiveSessions(); else require('./window-standing.js').current().isBack(id, s, { opened: true });
}
/** …and that a terminal is back on the program its machine held meanwhile (DialSessionBridge onBack), or is in the list of a hub that was started again: row B-8656, its machine is asked which conversation that one runs now */
function dialProgramBack(id) { const s = activeSessions.get(id); if (s) { require('./conversation-ops.js').askedThere.programBack(id, s); require('./window-standing.js').current().isBack(id, s); } }

// THE RESTORE'S PROBES, OFF THE LOOP (B-1319, measured 2026-10-13: one `fuser` per socket = 93 ms each in a lane and
// 120–470 ms per session on production — 13–18 sessions held the listen tick 1.2–8 s; the live-conversation fd scan
// adds ~3 s at 3 678 processes). The SAME questions as children, asked before the server listens (server.js waits for
// this promise), four at a time: which sockets have an owner (fuser, else pgrep), which remote sockets are alive (fuser),
// which conversations a live process holds (the batched fd scan). restoreSessions takes the answers once and asks
// never asks itself (B-92a4, below): what they did not answer it adopts as probe-pending.
//
// A PROBE THAT CANNOT BE REAPED IS AN ANSWER, NEVER A WAIT (B-92a4, lane boot-probes-unkillable; production 2026-10-14
// 17:14 PDT: the hub printed `[safe-fs] worker pool up`, then nothing for 96 s and no listener until a second restart —
// data/sockets on NFS, ~3 700 processes). A `fuser` stuck in D state on its NFS fd walk never died on runChild's TERM,
// the promise never settled, and server.js listens only after this one. Two bounds now: runChild's timer ANSWERS
// (TIMEOUT, then KILL — src/server/tls.js), and the whole pass has a cap (PROBE_CAP_MS; env VIBESPACE_PROBE_CAP_MS for
// the gate): what is still open at the cap — or ran out both bounds — is `unanswered` (sockFile → the open question),
// named by the boot trace's restore-probes span (probeFacts). A non-answer is never evidence (the keeper law).
const PROBE_CAP_MS = 25000;
// A STAND OF THIS PROCESS IS NO SILENCE OF A TOOL (B-6bb9): after a loop that stood, Node runs its clocks before it reads its pipes, so a cap that closes
// the pass at its moment says «no answer» over answers that lie there. At that moment the pass waits PROBE_MORE_MS more, once, and closes then: what lies
// there is read, and a conversation nobody holds any more gets its second question (without it that one came back as a running one). So the
// pass closes 27 s after its questions began at the latest, and with its last answer sooner. No question is bounded under half of that wait, one second: a
// stand that ends just before the cap would else cut the second one (env VIBESPACE_PROBE_MORE_MS for the gate, beside the cap's own)
const PROBE_MORE_MS = 2000;
// B-b2d3 STEP 2 (主开发 r5028 / r5032, lane nl-starts): A LOCAL DUPLICATE PAIR IS DECIDED BY EACH SOCKET'S OWN PROGRAM — its wrapper's
// CLI child, read from the wrapper's side file — never by the live-conversation fd scan (it cannot see a living claude, which appends
// and closes; it is no longer asked, and its seconds at a start went with it). programOf(id, socketPath) → 'alive' | 'dead' | 'unknown':
//  · a wrapper that keeps its CLI's BIRTH (chat-wrapper: childPid + childStart + childBoot) — proc-identity's tokenVerdict: `same` =
//    alive; gone / pid-recycled / zombie = dead; anything else = unknown;
//  · a wrapper that keeps a NUMBER with no birth (pty-wrapper, acp-wrapper, agy-wrapper, codex-chat-wrapper): no /proc/<childPid> =
//    dead; a number still there = unknown (it is never signalled);
//  · no /proc on this machine = unknown for both kinds: a birth is never read by a program on this road (its round's find, lens 3: the
//    release would have asked `ps` synchronously on the loop at every re-probe pass — the boot's own law, round w57qbqw4n);
//  · no side file, an unreadable one, no child number = unknown.
//  Since the births follow (主开发 r5367) the four wrappers above keep a birth too (pidStart / childStart beside each pid); an OLDER
//  record without one stays the number's road: unknown while the number is there, never signalled.
const PIB = require('../proc-identity.js');
async function programOf(id, socketPath) {
  if (!id || !PIB.hasProc()) return 'unknown';
  let w = null;
  try { w = JSON.parse(await fs.promises.readFile(path.join(BUFFERS_DIR, id + '.json'), 'utf-8')); } catch { return 'unknown'; }
  const pid = Number(w && w.childPid);
  if (!Number.isInteger(pid) || pid <= 1) return 'unknown';
  if (typeof w.childStart === 'string' && w.childStart) {
    const v = PIB.tokenVerdict(pid, w.childStart, typeof w.childBoot === 'string' ? w.childBoot : '');
    if (v === 'same') return 'alive';
    if (v === 'pid-recycled' || v === 'zombie') return childVerdict(w, 'dead');   // a birth READ that is not its own; a zombie
    if (v === 'gone') return childVerdict(w, (await procGone(pid)) ? 'dead' : 'unknown');   // its reader's find: a /proc read that failed (EMFILE…) also reads «gone» — only the kernel's ENOENT is
    return 'unknown';
  }
  return childVerdict(w, (await procGone(pid)) ? 'dead' : 'unknown');
}
/** B-b2d3's births follow (its reader's find): a child proven ENDED beside a wrapper that still runs AND has a living child is a program
 *  started again (agy-wrapper's restart spawns the new child on the old one's exit, its record lagging by its write debounce) — so a dead
 *  child reads dead only when its wrapper is gone or has no child: the kernel's own list of the wrapper's children
 *  (/proc/<pid>/task/<pid>/children); a list that cannot be read proves nothing (unknown). By proof, never by a settle. */
async function childVerdict(w, v) {
  if (v !== 'dead') return v;
  const wp = Number(w && w.pid);
  if (!(wp > 1) || wp === process.pid || (await procGone(wp))) return 'dead';
  let kids = null; try { kids = String(await fs.promises.readFile(`/proc/${wp}/task/${wp}/children`, 'utf-8')).trim(); } catch { return 'unknown'; }
  return kids ? 'unknown' : 'dead';
}
/** the kernel's own word that a path names nothing: ENOENT — any other failure proves nothing (procGone: /proc/<pid>) */
async function pathGone(p) { try { await fs.promises.access(p); return false; } catch (e) { return !!e && e.code === 'ENOENT'; } }
async function procGone(pid) { return (await pathGone('/proc/' + pid)) || PIB.hasEnded(pid); }   // …or it has ended and nobody collects it (r19368): its folder stands for good
/** A listed holder's program name, for the words of a leave (r5523: «with the holder's number and program name») — never a decision. */
async function commOf(pid) { try { return String(await fs.promises.readFile(`/proc/${Number(pid)}/comm`, 'utf-8')).trim().slice(0, 40) || 'no name'; } catch { return 'its name not read'; } }
/** a held program proven GONE: its birth read and not its own (recycled), a zombie, or no such process by the kernel's word */
async function heldGone(ident) { const v = PIB.judge(ident).verdict; if (v === 'same') return false; if (v === 'pid-recycled' || v === 'zombie') return true; if (v === 'gone') return procGone(ident.pid); return false; }
/** L3: of a LOCAL pair (rows: {sockFile, createdAt, program}), every member PROVEN DEAD retires — unless all are, then all but the
 *  newest (the release's rule). → { retire: Set, kept: rows } — two or more kept = a pair a person sees as two cards (said). */
function pairDecision(rows) {
  const dead = rows.filter((r) => r.program === 'dead');
  if (dead.length === rows.length) { const newest = rows.reduce((a, b) => ((b.createdAt || 0) > (a.createdAt || 0) ? b : a)); return { retire: new Set(rows.filter((r) => r !== newest).map((r) => r.sockFile)), kept: [newest] }; }
  return { retire: new Set(dead.map((r) => r.sockFile)), kept: rows.filter((r) => r.program !== 'dead') };
}
/** the pair's sentence in Diagnostics: the two cards as a person sees them — their names on the list, never a path */
const pairsSaid = new Set();   // a pair is said ONCE per hub process (its reader's find: an unproven pair was never said by its names)
const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth'];
// its round's find: two unnamed cards read «a conversation» twice — an unnamed one is told by its harness and the ORDER it started in among the pair
const cardWords = (r, i, all) => {
  if (r.name) return `«${r.name}»`;
  const at = all.map((x) => Number(x.createdAt) || 0), known = at.every((t) => t > 0) && new Set(at).size === at.length;   // its reader's find: an order nobody knows is never stated
  if (!known) return `an unnamed ${r.backend || 'claude'} conversation (one of ${all.length}; the order they started in is not known)`;
  const k = [...all].sort((a, b) => a.createdAt - b.createdAt).indexOf(r);
  return `the unnamed ${r.backend || 'claude'} conversation that started ${ORDINAL[k] || `#${k + 1}`}`;
};
const pairWords = (kept) => `two cards of one conversation: ${kept.map(cardWords).join(' and ')} — both kept: each one's program runs or is not proven ended, and none is ended because of a pair; end the one you meant`;
const dedupKey = (m) => `${m.backend || 'claude'}:${m.host || 'local'}:${m.claudeSessionId}`; // dedupWebuiSockets' own key
const runChildP = (bin, args, ms) => require('./tls.js').runChild(bin, args, ms);
// r10424 (主开发; the train's hosted red in test-boot-restore-batches ⑧): A START THAT FAILS AT ONCE ANSWERS IN THE SAME TURN — runChild's
// execFile of a program not on the PATH reports ENOENT on a nextTick — so the boot probe's four drains chained EVERY start of the pass
// into one loop turn. Measured alone on the first test machine (probe bef74ba13, node 24): one to two ms a start, two starts a survivor,
// the hold growing with the count (16 to 20 ms at 10 survivors, 157 ms at 40, 351 ms at 160: past the boot's 250 ms law near a hundred);
// with the programs there, never more than four starts a turn (at most 6.3 ms at 10, 40 and 160). So each ask now gives the loop a
// turn before its drain's next: at most four asks (eight starts) share a turn, whatever the count. The re-probe's rungs run through
// the child starter, each answered by its own message (a turn each), and need none
const askTurn = () => new Promise((r) => setImmediate(r));
// B-323e's remainder (lane nl-starts): THE RE-PROBE'S questions (the ladder below is a TIMER of the hub's — and the duplicate retire's
// fuser of the loser's own socket it reaches) ride the hub's starter (src/server/child-starter.js), never a fork of the hub: the same program, args, bound and
// runChild's 4 MiB; the hub's PATH of the moment rides the request (runChild's child inherited it; none set ⇒ the starter's own). The
// boot's own questions (before the listen) keep runChild — a start's. ON THIS ROAD THE ONLY ANSWER IS THE PROGRAM'S OWN CLEAN END WITH
// ITS OWN NUMBER (主开发 r4793): the starter's silence, the bound, a start error, an output past the buffer, a run that rejects, an end
// with neither a number nor a signal, a signal — each is NO REPLY, a code that is no number (starterRead, from the starter's own
// result; src/server/tls.js runViaStarter's table reads three of them as 1, for its own user — the certificate pass — unchanged). A
// question that got no reply is SAID once per (program, socket) — runChild's own rule for its bound (the read of da7320225: the
// duplicate retire's pgrep with no answer had left a husk running and nothing in the journal)
function starterRead(r) {
  if (r && r.started !== false && !r.unknown && !r.timedOut && !r.overflow && !r.rejected && Number.isInteger(r.code)) return { code: r.code, out: String(r.stdout || ''), err: String(r.stderr || '') };
  const code = !r || r.unknown || r.timedOut ? 'TIMEOUT' : r.rejected ? 'REJECTED' : r.started === false ? String(r.error || 'NOT-STARTED') : r.overflow ? 'OVERFLOW' : r.signal ? String(r.signal) : 'NO-EXIT';
  return { code, out: '', err: code === 'TIMEOUT' ? 'timeout' : String((r && (r.stderr || r.error || r.rejected)) || code) };
}
const starterSaid = new Set();
const starterP = (bin, args, ms) => {
  const t0 = Date.now();
  return Promise.resolve().then(() => require('./child-starter').childStarter().run(bin, args, { timeoutMs: ms, capture: true, maxBuffer: 4 * 1024 * 1024, ...(process.env.PATH != null ? { envAdd: { PATH: process.env.PATH } } : {}) }))
    .then((r) => r, (e) => ({ rejected: String((e && e.message) || e) || 'rejected' }))
    .then((raw) => {
      const r = { ...starterRead(raw), ms: Date.now() - t0 };
      // said once: a rung's no answer (noAnswer)
      if (noAnswer(r)) { const p = (args || []).find((a) => typeof a === 'string' && a.startsWith('/')), key = p ? `${bin} ${path.basename(p)}` : String(bin); if (!starterSaid.has(key)) { starterSaid.add(key); console.warn(`[child] ${key}: no answer through the hub's starter (${r.code === 'TIMEOUT' ? `none in ${ms} ms` : r.code}) — no answer, never a kill`); } }
      return r;
    });
};
// the restore's two liveness rungs, as children: fuser (an owner ⇒ alive), else pgrep -f (a command line naming the socket — never one of `own`, this server's own `dtach -a` attach clients) ⇒ true / false, or null = NO ANSWER
// AN ANSWER IS THE TOOL'S OWN EXIT 0 OR 1 (found / none — fuser's and pgrep's). Anything else is NO answer, never «dead» (B-323e's
// remainder, its reader's find, lane nl-starts): its bound ran out, the tool is missing, its start failed (EAGAIN / EMFILE at a full
// process or file table), a signal ended it, its output passed the buffer, or the tool's own fault (pgrep 2 / 3) — the release read
// all but the first two as «nobody owns it» and a LIVE socket could be retired
const noAnswer = (r) => !(r.code === 0 || r.code === 1);
// r10889 (T1, T3; lane hub-loop-stalls): A FIRST RUNG WITH NO ANSWER IS NO ANSWER — the second rung is asked only after the first answered
// «nobody» (the one walk's law, carried to the re-probe and the ladder's reader). AND THE SECOND RUNG's «NONE» ONLY A CLEAN ONE: an exit of one
// that comes with words on its error stream (the tool's usage text: a tool that does not know the flag; a start the starter refused) is
// no answer. found (0) is read as it stands; a clean none prints nothing.
const errOf = (r) => String((r && (r.stderr !== undefined ? r.stderr : r.err)) || '');
const cleanNone = (r) => r.code !== 1 || !errOf(r).trim();
// 主开发 r10987 (lane hub-loop-stalls): A RUNG THAT IS NOT THERE IS NOT A RUNG THAT DID NOT ANSWER — a first rung whose program is NOT FOUND on
// this machine (the start's own word, ENOENT: runChild's answer and the starter's read alike, by programMissing) is no silent rung. AT THE
// RE-PROBE ONLY (`missingFirst`, its one caller) the second rung is then asked and its clean «none» stands, its «found» too — as the release
// did, so a hub machine with no fuser still records stopped the conversations that ended while it was down. A first rung that IS there and gave
// no answer stays no answer (T1); both rungs missing: no answer; the ladder's reader passes nothing — both rungs must answer before it ends a session
const ownedP = async (sp, rung2, ask = () => { }, own = new Set(), run = runChildP, { missingFirst = false } = {}) => { ask('fuser'); const r = await run('fuser', [sp], 2000); if (r.code === 0) return r.out.trim().length > 0; if (noAnswer(r) && !(missingFirst && programMissing(r))) return null; if (!rung2) return false; ask('pgrep'); const g = await run('pgrep', ['-f', sp], 2000); return noAnswer(g) || !cleanNone(g) ? null : g.code === 0 && g.out.split('\n').some((x) => x.trim() && !own.has(Number(x))); };
// r10662 (b), r10686 (lane hub-loop-stalls): THE ONE WALK's two calls (the PURE reads of their answers: above create). A call's names
// at most WALK_ARGS_BYTES (walkCalls: more is split, one walk a call, in turn — never two walks at once); each call's bound the walk's
// own (ONE_WALK_MS; env VIBESPACE_ONE_WALK_MS for a suite) and never past what the pass still gives a question (`left`): once it has closed no call is
// started. The child is the hub's own (runChild: TERM at its bound, KILL a second later — that child alone). A call with no
// answer (its bound, a failed start, an exit that is neither found nor none, an output past the buffer) answers NOTHING for its names
const oneWalkMs = () => Number(process.env.VIBESPACE_ONE_WALK_MS) || ONE_WALK_MS;
/** ONE fuser -a -v a call over every name: Map name → true | false for the names an answer printed; a name not in it is unanswered */
async function oneWalkFuser(names, left, run = runChildP) {   // `left`: () → the ms one more question may take, 0 once the pass has closed (PROBE_MORE_MS)
  const got = new Map();
  for (const call of walkCalls(names, (n) => Buffer.byteLength(n) + 1).calls) {
    const ms = Math.min(oneWalkMs(), left());
    if (!(ms > 0)) { got.capCut = true; break; }   // the pass has closed: the rest unanswered — cut by the cap (r11131)
    const r = await run('fuser', ['-a', '-v', ...call], ms);
    if (r.code === 'TIMEOUT' && ms < oneWalkMs()) { got.capCut = true; break; }   // r11131: its bound was the cap's, not the walk's own — an ask the cap cut, and the last
    if (noAnswer(r)) continue;
    for (const [n, v] of fuserBlocks(r.stderr !== undefined ? r.stderr : r.err, call)) got.set(n, v);
  }
  return got;
}
/** ONE pgrep -a -f a call over the names no process holds (the second rung; an alternation of the names, each quoted — it only narrows
 *  what is printed): Map name → true | false (pgrepHeld: the name's own characters in a printed line), unanswered as above */
async function oneWalkPgrep(names, left, own = new Set(), run = runChildP) {
  const got = new Map();
  for (const call of walkCalls(names, (n) => Buffer.byteLength(ereQuote(n)) + 1).calls) {
    const ms = Math.min(oneWalkMs(), left());
    if (!(ms > 0)) { got.capCut = true; break; }   // the pass has closed — cut by the cap (r11131)
    const g = await run('pgrep', ['-a', '-f', call.map(ereQuote).join('|')], ms);
    if (g.code === 'TIMEOUT' && ms < oneWalkMs()) { got.capCut = true; break; }   // r11131: as the first rung's
    if (noAnswer(g) || !cleanNone(g)) continue;   // r10889 (T3): a «none» with words on its error stream is no answer
    for (const [n, v] of pgrepHeld(g.code === 0 ? g.out : '', call, own)) got.set(n, v);
  }
  return got;
}
/** unit 2 of (g): ONE survivor's read, asked (by the start's drains, or at once with `now`) → { start, landed, R } — `R` the fold once it
 *  landed (a read that failed folds as unread files, as the release's catch), `landed` resolves then; the read keyed by the record's id
 *  (none recorded: the socket's name — the files are found by the dtach master's argv, as the release's minted id found them) */
function askedRead(m, sockFile, now) {
  const d = { R: null, landed: null, start: null };
  let open = null;
  d.landed = new Promise((r) => { open = r; });
  d.start = () => wrapperReadOffLoop((m && m.webuiSessionId) || sockFile, m || {}, path.join(SOCKETS_DIR, sockFile))
    .then((R) => { d.R = R; }, () => { d.R = wrapperReadFold(m || {}, { buf: null, sidecar: null }, null, null); }).finally(() => open());
  if (now) d.start();
  return d;
}
let probed = null, probing = null;
let deadFactsNow = null;   // B-882d: THIS restore's probe answer of each dead socket's run's own facts (the restore takes `probed` before it retires)
let runKeptNow = null;   // B-882d's wider gap: THIS restore's probe answer of each dead socket's own kept copy (runKeptOf), the same way
/** B-882d (r7847 (b) (d)) — A DEAD RUN's OWN FACTS, read OFF the loop (one fs.promises read of its wrapper's file, any harness — only the
 *  Antigravity wrapper writes this fact; no id branch, test-architecture §78): → {fact} | {missing} (no file: no fact) | {unread: why}, beside it `left`
 *  (a read that failed, bytes that did not parse) — never «no fact» for an unread file */
const widOf = (m) => (m && typeof m.webuiSessionId === 'string' && /^[A-Za-z0-9._-]+$/.test(m.webuiSessionId) && !m.webuiSessionId.includes('..') ? m.webuiSessionId : null);
async function deadFactsOf(wid) {
  if (!wid) return { missing: true };
  let raw = null;
  try { raw = await fs.promises.readFile(path.join(BUFFERS_DIR, wid + '.json'), 'utf-8'); }
  catch (e) { return e && e.code === 'ENOENT' ? { missing: true } : { unread: String((e && e.code) || 'it could not be read').slice(0, 60) }; }
  let wm = null;
  try { wm = JSON.parse(raw); } catch { return { unread: 'its bytes do not parse' }; }
  const left = leftWaitingOf(wm);   // B-b79a: what waited with it, for its conversation's next session (retireDeadSocket)
  const itsEnd = wm && typeof wm === 'object' && wm.endedAfterError && typeof wm.endedAfterError === 'object' ? { fact: wm.endedAfterError } : { missing: true };
  return left ? { ...itsEnd, left } : itsEnd;
}
/** r7934 (1): THE RE-PROBE's READ OF A DEAD RUN's FACTS HAS A BOUND OF ITS OWN (the boot's read rides the probe's cap): a read that never
 *  settles (a hung data/ filesystem) is cut at DEAD_FACTS_BOUND_MS → null — that one socket stays waiting ('alive' still asked, as a
 *  probe the cap cut), never retired on a read that did not answer, and the pass ends; every other waiting socket is settled.
 *  ONE READ IN FLIGHT PER RUN (its reader's MUST): a read the bound cut still holds a pool thread while its file hangs — the next
 *  pass waits on THAT read again (a late answer serves it), never a new one; so a hung data/ never takes one more thread a pass */
const DEAD_FACTS_BOUND_MS = Number(deadFactsBoundMs) > 0 ? Number(deadFactsBoundMs) : 2000;
const factsInFlight = new Map();   // wid → its read in flight
async function deadFactsWithin(wid, ms = DEAD_FACTS_BOUND_MS) {
  let read = factsInFlight.get(wid);
  if (!read) { read = deadFactsOf(wid).finally(() => { if (factsInFlight.get(wid) === read) factsInFlight.delete(wid); }); factsInFlight.set(wid, read); }
  let t = null;
  try { return await Promise.race([read, new Promise((r) => { t = setTimeout(() => r(null), ms); })]); }
  finally { clearTimeout(t); }
}
const factsCutSaid = new Set();   // said once per socket: a read its bound cut, or a drive that hangs
/** 主开发 r18896: the retire of a PAIRED machine's run writes its record and renames the file in one step, waiting for that write in place. Late, while
 *  the hub serves, it asks the writer first: a write that has been out for a second and more says that the data drive hangs, and the retire
 *  is not begun ('waits': the re-probe asks again for as long as that lasts) — nobody waits. Its marks are read back from that file at once
 *  (orphanSays), so it cannot ride the landing */
const driveHangs = () => { try { return require('../store-writer.js').storeWriter().longestOutMs(path.dirname(META_DIR)) >= 1000; } catch { return false; } };
/** B-882d's wider gap (主开发 r9145 line 5, r9147 (2)) — THE RECORD THIS HUB ITSELF KEPT FOR A SOCKET AT RUN TIME: the re-attach ladder's
 *  «process-gone» (keepGoneStopped leaves the socket file and the live record for the next boot), or a teardown's «exited-by-itself» (a
 *  belt: its socket is gone by then). Read OFF the loop — one fs.promises read of that socket's own `<sock>.json.stopped` — by the probe
 *  that judged the socket dead, before the synchronous retire decides → { record } (a run-time reason: the retire keeps IT, never the
 *  boot's «dead-socket-at-boot» over it — a restart's, which a waiting delivery may start) | null (no copy, or a copy of another reason:
 *  the boot's road as before) | { unread: why } (a read that failed, bytes that did not parse: «not known» — the boot's record then says
 *  `deadFacts: 'unread'`, so nothing starts it by itself; never a restart's over a copy it could not read) */
const RUN_TIME_REASONS = new Set([STOP_PROCESS_GONE, STOP_EXITED_BY_ITSELF]);
async function runKeptOf(sockFile) {
  let raw = null;
  try { raw = await fs.promises.readFile(keptFile(sockFile), 'utf-8'); }
  catch (e) { return e && e.code === 'ENOENT' ? null : { unread: String((e && e.code) || 'it could not be read').slice(0, 60) }; }
  let rec = null;
  try { rec = JSON.parse(raw); } catch { return { unread: 'its bytes do not parse' }; }
  return rec && typeof rec === 'object' && RUN_TIME_REASONS.has(rec.stopReason) ? { record: rec } : null;
}
/** …the re-probe's read of it, BOUNDED as its dead facts' read is (DEAD_FACTS_BOUND_MS; one read in flight a socket): no answer ⇒ «not known» */
const keptInFlight = new Map();   // sockFile → its read in flight
async function runKeptWithin(sockFile, ms = DEAD_FACTS_BOUND_MS) {
  let read = keptInFlight.get(sockFile);
  if (!read) { read = runKeptOf(sockFile).finally(() => { if (keptInFlight.get(sockFile) === read) keptInFlight.delete(sockFile); }); keptInFlight.set(sockFile, read); }
  let t = null;
  try { return await Promise.race([read, new Promise((r) => { t = setTimeout(() => r({ unread: 'no answer within its bound' }), ms); })]); }
  finally { clearTimeout(t); }
}
/** …and what THIS hub holds in memory for that socket (a retire with no probe's answer): a run-time record kept by this hub */
const runKeptInMemory = (sockFile) => { const e = [...keptStopped.values()].find((x) => x && x.sockFile === sockFile); return e && e.meta && RUN_TIME_REASONS.has(e.meta.stopReason) ? { record: e.meta } : null; };
function probeSockets() {
  if (probing) return probing;
  const capMs = Number(process.env.VIBESPACE_PROBE_CAP_MS) || PROBE_CAP_MS, moreMs = Number(process.env.VIBESPACE_PROBE_MORE_MS) || PROBE_MORE_MS;
  const out = { metas: new Map(), alive: new Map(), remoteAlive: new Map(), programs: new Map(), unanswered: new Map(), reads: new Map(), deadFacts: new Map(), runKept: new Map(), closesMs: capMs + moreMs, capped: false };   // deadFacts: B-882d — a dead socket's run's own facts (deadFactsOf)
  const asking = new Map(); // sockFile → the question in flight
  let closed = false; // the cap (or the end): a late answer writes nothing, a queued question is never asked
  probing = (async () => {
    let sockets = []; try { sockets = fs.readdirSync(SOCKETS_DIR).filter(f => f.startsWith('cw-')); } catch { }
    const metas = [], records = [];
    const metaOf = new Map();   // B-882d: each socket's meta, for its run's own facts when it is judged dead
    // r10118 (主开发: «the boot holds the loop for none of them»): EACH RECORD READ OFF THE LOOP — the same verdict (readSessionMetaOff),
    // four at a time, placed in the sockets' order; the restore takes each in hand with the write count it was read at (out.metas) and
    // reads none of them again on the loop. With no such reader (a caller of create that passes none) the one synchronous read, as before
    const offRead = readSessionMetaOff || (async (x) => ({ m: readSessionMeta(x), seq: null }));
    const got = new Array(sockets.length); let nextAt = 0;
    const metaDrain = async () => { for (let i; (i = nextAt++) < sockets.length;) { try { got[i] = await offRead(sockets[i]); } catch { got[i] = null; } } };
    await Promise.all([metaDrain(), metaDrain(), metaDrain(), metaDrain()]);
    for (let i = 0; i < sockets.length; i++) { const sockFile = sockets[i], g = got[i]; if (!g) continue; const m = g.m; records.push({ sockFile, m }); metaOf.set(sockFile, m); out.metas.set(sockFile, g); if (g.onLoop) out.metaReadsOnLoop = (out.metaReadsOnLoop || 0) + 1; if (ownsItsId(m)) metas.push({ sockFile, m }); }
    // lane hub-loop-stalls, unit 2 of (g) (主开发 r6456): THE RESTORE's OWN READS BEFORE LISTEN, OFF THE LOOP — each survivor's wrapper
    // files (whose record reads) by fs.promises, FOUR AT A TIME beside the probes, each folded as it lands (out.reads: sockFile → its
    // read: `R` once landed, `landed` its promise). The registration takes them in hand and reads nothing; a read still out at the cap
    // goes on (never asked on the loop) and its survivor is LISTED until it lands (restoreSessions). Measured first (the boot suite's
    // clock, a side file placed slow as a FIFO): the registration's readFileSync held the restore's turn for the whole read
    const readQ = [];
    for (const { sockFile, m } of records) {
      if (require('./session-meta-verdict.js').isUnread(m)) continue;   // listed as unread at the registration (r3245): nothing to read
      const d = askedRead(m, sockFile, false);
      out.reads.set(sockFile, d);
      readQ.push(d.start);
    }
    const readDrain = async () => { for (let a; (a = readQ.shift());) { try { await a(); } catch { } } };   // never stopped by the cap: a read still out lands later
    const readsDone = Promise.all([readDrain(), readDrain(), readDrain(), readDrain()]);
    const answer = (map, key, v) => { if (!closed) map.set(key, v); };
    // r10662 (b), r10686: ONE WALK — one fuser over every socket (its block: a local socket's first rung, a remote one's own answer as
    // before), then one pgrep over every socket no process holds (the second rung, as before); each socket's verdict read from its own line. A dead socket's run's own facts are read with
    // it, off the loop — its «dead» answered only WITH them (a read the cap cut: unanswered, the re-probe reads them), as before
    const remote = new Set(metas.filter(({ m }) => m.host).map(({ sockFile }) => sockFile));
    const until = Date.now() + capMs;   // the pass's cap (its timer starts below)
    const mayTake = () => (closed ? 0 : Math.max(moreMs / 2, until - Date.now()));   // …what one more question may take: up to the cap, never under half of the pass's last wait, nothing once it has closed
    // r11131 (主开发): WHAT THE PASS SAYS OF ITS CAP IS TRUE WHICHEVER OF ITS TWO CLOCKS ENDS IT. The walk's asks are bounded by `until`,
    // set BEFORE the cap's timer starts: at load the walk's bounded ask ends at the cap's moment first, the race settles by the walk, and
    // the timer never fires — so an ask the cap cut (the walk's own mark, capCut) says «capped» too; the walk's own bound (ONE_WALK_MS)
    // is not the cap, and a pass whose asks all answered before the cap never says it
    let capCut = false;
    const pathOf = (sf) => path.join(SOCKETS_DIR, sf);
    const walked = (async () => {
      for (const sf of sockets) asking.set(sf, 'fuser');
      const left = walkCalls(sockets.map(pathOf), (n) => Buffer.byteLength(n) + 1).left;
      if (left.length) console.warn(`[boot] ${left.length} socket(s) no walk can carry (a name outside printable ASCII, or one past a call's ${WALK_ARGS_BYTES} bytes): unanswered, asked one at a time after the listen (${left.slice(0, 3).map((n) => path.basename(n)).join(', ')}${left.length > 3 ? ', …' : ''})`);
      const fu = await oneWalkFuser(sockets.map(pathOf), mayTake);
      if (fu.capCut) capCut = true;
      if (closed) return;
      const none = [];
      for (const sf of sockets) {
        const v = fu.get(pathOf(sf));
        if (v === undefined) continue;   // no answer for it: unanswered (alive, asked again)
        if (remote.has(sf)) answer(out.remoteAlive, sf, v);
        if (v === true) answer(out.alive, sf, true); else none.push(sf);
      }
      if (!none.length) return;
      for (const sf of none) asking.set(sf, 'pgrep');
      const pg = await oneWalkPgrep(none.map(pathOf), mayTake);
      if (pg.capCut) capCut = true;
      if (closed) return;
      const dead = [];
      for (const sf of none) { const v = pg.get(pathOf(sf)); if (v === true) answer(out.alive, sf, true); else if (v === false) dead.push(sf); }   // undefined: no answer
      let at = 0;   // B-882d: each dead socket's run's own facts and kept copy, four reads at a time (the release's drains), «dead» only WITH them
      const factDrain = async () => { for (let i; !closed && (i = at++) < dead.length;) { const sf = dead[i]; const f = await deadFactsOf(widOf(metaOf.get(sf))); answer(out.deadFacts, sf, f); answer(out.runKept, sf, await runKeptOf(sf)); answer(out.alive, sf, false); } };
      await Promise.all([factDrain(), factDrain(), factDrain(), factDrain()]);
    })().catch(() => { });
    const asks = [];
    // B-b2d3 step 2: each member of a LOCAL duplicate pair — its program read from its wrapper's side file (programOf), first in line
    const pairs = new Map(); for (const { sockFile, m } of metas) if (!m.host && m.claudeSessionId) { const k = dedupKey(m); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push({ sockFile, m }); }
    for (const g of pairs.values()) if (g.length > 1) for (const { sockFile, m } of g) asks.unshift(async () => answer(out.programs, sockFile, await programOf(m.webuiSessionId, path.join(SOCKETS_DIR, sockFile))));
    const drain = async () => { for (let a; !closed && (a = asks.shift());) { try { await a(); } catch { } await askTurn(); } };   // r10424: a turn between two asks (askTurn)
    let cap = null;
    const capOver = new Promise((r) => { cap = setTimeout(() => { cap = setTimeout(() => { out.capped = true; r(); }, moreMs); }, capMs); });   // the cap's moment, one wait more, then it closes (PROBE_MORE_MS)
    await Promise.race([Promise.all([drain(), drain(), drain(), drain(), readsDone, walked]), capOver]);
    clearTimeout(cap); closed = true;
    if (capCut) out.capped = true;   // r11131: the walk's clock ended the pass at the cap's moment — capped, as the timer's would say
    for (const sockFile of sockets) if (out.alive.get(sockFile) == null) out.unanswered.set(sockFile, asking.get(sockFile) || 'not asked');
    for (const g of pairs.values()) if (g.length > 1) for (const { sockFile } of g) if (!out.programs.has(sockFile) && !out.unanswered.has(sockFile)) out.unanswered.set(sockFile, 'program');   // not read by the cap: unknown (kept)
    probed = out;
    return out;
  })().catch(() => { closed = true; probed = out; return out; }); // never rejects: server.js listens after it whatever happened (what it did not answer is adopted probe-pending)
  return probing;
}
/** The boot trace's restore-probes facts (server.js): the sockets with no answer, named — `N unanswered (fuser cw-…)`. */
function probeFacts(o) {
  const u = o && o.unanswered;
  if (!u || !u.size) return null;
  const named = [...u].slice(0, 3).map(([sockFile, q]) => `${q} ${sockFile}`).join(', ');
  return { unanswered: u.size, capped: !!o.capped, note: `${u.size} unanswered (${named}${u.size > 3 ? `, +${u.size - 3}` : ''})` };
}

/** (B-b79a) words that waited at an end this start found, and that nobody can resume: no page shows that run any more, so ⚙ Diagnostics says it, by `card`, its card's words (`note` goes there and nowhere else; the
 *  journal's own line names the run's id: src/server/queue-putback.js atEnd) */
function noteNobodys(card, n) {
  try { note(`${card}: its program ended while VibeSpace was down, with ${n} message(s) that had not run. It had no conversation of its own yet, so it cannot be resumed and they do not come back`); } catch { }
}
function noteThird(words) { try { note(words); } catch { } }   // …and of the third mode, where a file or the drafts did not answer (row B-1c52)

// THE TWO RETIRES — ONE function each, called by restoreSessions AND by its deferred re-probe (B-92a4), so a socket the
// re-probe settles dead / a duplicate it settles losing goes exactly the way the boot would have sent it.
/** WHAT A RUN FOUND DEAD HERE STILL OWED ITS CONVERSATION (row B-89ee, 主开发 r17093): the model, the effort, the mode, the account or the name picked for it (src/stated-picks.js) stand in its record until the list that
 *  holds them is on disk. A hub that ended in that moment, or while that list could not be written, found such a run dead at its next start and laid them nowhere: the next Resume took the default ones, the ACCOUNT too (who
 *  pays), and nothing said so. They land as a run's that ends do (conversation-ops noteOwed: the same question, whose conversation it showed, by what its record knows of that), at once: before a page can ask for a Resume of it.
 *  Its record stands after this (a paired machine's as an orphan; a local one until its stopped copy is on disk), and says that they landed once the list is on disk (`keepPicks` below). `sure`, `stands`: noteOwed's */
function owedByDead(sockFile, dm, o) {
  const picks = !!dm.picks && typeof dm.picks === 'object' && dm.picks.saved !== true, ticked = !!dm.ticked && !o.sure;   // (row B-604a: of what was ticked for it, nothing is moved while its window may still come back: that window owes it)
  if (!picks && !ticked) return;
  try {
    const OPS = require('./conversation-ops.js'), s = { mode: dm.mode || 'terminal', backend: dm.backend || 'claude', host: dm.host || null, _agentdSession: !!dm.agentdSession, createdAt: dm.createdAt || null, claudeSessionId: dm.claudeSessionId || null, backendSessionId: dm.backendSessionId || dm.claudeSessionId || null,
      forkedFrom: dm.forkedFrom || null, _forkRequested: restoredForkPending(dm), _forkSourceId: restoredForkSource(dm), _begunId: typeof dm.begunId === 'string' ? dm.begunId : null, _effort: dm.effort || null, _savedAtStart: dm.savedAtStart && typeof dm.savedAtStart === 'object' ? dm.savedAtStart : null, _picks: dm.picks };
    const st = standingBack(s, dm);   // (row B-0848: a terminal that was nobody owes the one it held until that one was proven left; one nobody had spoken to yet owes nothing: noteOwed)
    const id = widOf(dm) || 'sess-' + sockFile.replace(/^cw-/, ''); Object.assign(s, startBack(s, dm), st); if (ticked) OPS.noteTicks(id, s, o.stands); if (ticked && o.stands && o.stands.orphan) ticksSaid.add(o.stands.orphan);
    const note = picks ? OPS.noteOwed(activeSessions, id, s, o) : null; if (!note) return;
    if (note.orphan) tookOver.set(note.orphan, note);
    OPS.settlePicks();
  } catch (e) { console.warn(`[picks] ${sockFile}: what its dead run still owed was not taken over — ${(e && e.code) || 'an error'}`); }
}
/** …AND OF A RUN ON ANOTHER MACHINE WHOSE WINDOW DOES NOT COME BACK AFTER ALL (row B-604a): what was ticked for it stood in its record (`f`) for that window to ask for. Where the pass below learns that none comes, it is offered with the conversation, as at every end, and the record lets go of it: once in this hub's life (`ticksSaid`), for that waits for the disk, and a person may have let it go by then */
const ticksSaid = new Set(), ticksStay = (f, meta) => { if (meta && meta.ticked && !ticksSaid.has(f)) owedByDead(f.replace(/\.json\.orphan$/, ''), { ...meta, picks: null }, { stands: { orphan: f } }); };
/** the runs the pass below (readoptOrphanKeeperSessions) may bring a window back to: chats that a keeper on another machine holds, of the one program it has a line for … */
const keeperChat = (m) => keptChat(m) && (m.backend || 'claude') === 'claude';
/** … and every chat that an agent or a keeper of another machine holds, of whichever program: no window of the others comes back by itself, and their runs stand there as well (row B-7c5e) */
const keptChat = (m) => !!m && !!m.host && !!m.keeperSid && m.mode === 'chat';
/** … on a machine it can dial itself: its row, or null where the list, read, holds none of that id (a machine removed: hosts.get says so by its code). A list held unread throws, as ever */
const machineOf = (m) => { try { return hosts.get?.(m.host) || null; } catch (e) { if (e && e.code === 'host_not_found') return null; throw e; } };
/** may that window come back, whose record then asks for itself? By what the pass goes by of the record and its machine; where the machine's row cannot be read now, it may */
const mayComeBack = (m) => { if (!keeperChat(m)) return false; try { const h = machineOf(m); return !!h && h.transport !== 'dial'; } catch { return true; } };
/** ONE ACT AT A TIME ON THE RECORDS OF PAIRED RUNS (`<sock>.json.orphan`): that pass writes one anew under its session's name and takes the old one away, and a mark written into it beside that would make it again. The pass
 *  has a turn for the marks it keeps first and one for each record's own step, once its machine has answered, and reads the record anew in it; no mark waits for a machine, or a hub that ended meanwhile would lay the same picks again.
 *  (An owed end that lands takes a dial-in machine's away beside this, src/server/dial-holds.js: met in the same milliseconds it stands until that end is asked for once more.)
 *  WHAT THIS HUB TOOK OVER of such a run (`tookOver`: record file → conversation-ops' note of it) is owed by one alone where its window comes back: laid already, by the note, which goes on until that session's record says
 *  «landed»; not laid yet (a list held unread), by the session again, as its record says, so that a change by hand joins it there */
const tookOver = new Map();
let orphanTurn = Promise.resolve();
const orphanPass = () => { let leave = null; const held = new Promise((r) => { leave = r; }), before = orphanTurn; orphanTurn = before.then(() => held); return before.then(() => leave); };
/** …`endedThere` in such a record (row B-7c5e) = ITS MACHINE SAID THAT THIS RUN HAS ENDED, when: a later start that meets that machine silent awaits it no more. Another program's record is not asked for again; one that may bring a window back is, as ever: a machine whose home was not whole at that answer says better later, and that word takes this one out of the record */
const orphanSays = (note, facts) => { orphanTurn = orphanTurn.then(async () => {
  if (!note.orphan) { if (patchSessionMeta) patchSessionMeta(note.sockName, facts, { owner: note._webuiId || null, durable: true }).catch(() => { }); return; }   // (its window is back since this was asked: the record that one has)
  const f = note.orphan, file = path.join(META_DIR, f);
  try { const m = JSON.parse(await fs.promises.readFile(file, 'utf-8')); await require('../fd-close.js').renameSyncedAsync(`${file}.${process.pid}.tmp`, file, JSON.stringify({ ...m, ...facts }), { where: 'a paired machine\'s record', say: (l) => console.warn(`[picks] ${l}`) }); }
  catch (e) { if (!(e && e.code === 'ENOENT')) { console.warn(`[picks] ${f}: its record does not say ${Object.keys(facts).join(', ')} — ${(e && e.code) || 'an error'}`); return false; } }
  return true;
}); return orphanTurn; };
/** A dead dtach socket: the socket goes; a REMOTE session's meta is kept as an orphan for the re-adopt; a LOCAL one that names a
 *  conversation is kept as STOPPED (`<sock>.json.stopped`, stoppedAt) and deleted only when its harness answers that no
 *  transcript exists (settleStopped, off the loop); one that names none (a shell) is deleted as before.
 *  r1 of lane dead-socket-keeps-chat-meta: «names a conversation» = its harness's resumable id (resumeIdOf); the kept copy
 *  says `status: 'stopped'`, `stopReason`, and is READ BACK (keptStopped → stoppedSessions → /api/sessions: the sidebar's
 *  stopped row, the window's history, the resume-all offer — with the name, cwd and account it kept). */
function retireDeadSocket(sockFile, socketPath, facts = undefined, runKept = undefined, inHandMeta = undefined) {   // inHandMeta: r10118, the boot's record in hand (the re-probe reads its own)   // runKept: the socket's own kept copy, read OFF the loop by the same probe (runKeptOf)   // facts: the dead run's own wrapper facts, read OFF the loop by the probe that judged it dead (deadFactsOf)
  // B-574d (主开发 r5005): THE DEAD SOCKET LEAVES WITH ITS RECORD. On the kept-copy road it goes only once the stopped copy LANDED,
  // in the same step as the live meta: a hub killed before that landing leaves the dead socket, and the next start retires it
  // again (the boot walks sockets — a meta with no socket and no copy would be retired by nothing). Every other road: at once
  const dropSocket = (p) => { try { fs.unlinkSync(p); } catch {} };   // its path as its parameter: each road that calls it is a counted site (test-store-write-census)
  let socketRides = false;
  // B-1525 (2.219.0): a REMOTE session's meta holds the ONLY local record
  // of its keeper sid / dial device — the remote half (keeper daemon,
  // device pipe session) survives a pod-level death, and deleting the
  // meta here orphaned it forever (userL's h200 keeper claudes needed
  // manual surgery). Keep those metas tagged orphanedAt for re-adopt
  // (resume host-inference + findKeeperFor consume them); local-only
  // sessions keep the old cleanup.
  try {
    const dm = (inHandMeta !== undefined ? inHandMeta : readSessionMeta(sockFile)) || {};
    // r3137 (2): an UNREAD record is a LIVE conversation to every sweep — its dead socket's record is KEPT as it is (never deleted,
    // never written over as stopped from nothing): its read answers off the loop, and the next start judges it whole
    if (require('./session-meta-verdict.js').isUnread(dm)) { deadTally.kept.push(sockFile); console.log(`    ↳ ${sockFile}: its record could not be read — kept as it is (nothing removed or written over)`); return; }
    if (facts !== undefined && (dm.host || dm.dialDeviceId) && !dm.orphanedAt && driveHangs()) {   // the late road alone (its facts are the probe's), before anything of this run is touched: its socket and its record stay
      socketRides = true; if (!factsCutSaid.has(sockFile)) { factsCutSaid.add(sockFile); console.log(`    ↳ ${sockFile}: the data drive does not answer — its record is kept as it is, asked again until it does`); }
      return 'waits';
    }
    console.log(`  ✗ Dead socket: ${sockFile} — cleaning up`);   // said where it begins: a run that waits, or whose record cannot be read, is not cleaned
    require('./browser-goes-on.js').current().followed(dm);   // row B-8656: whose browser is whose by now, by the steps its record names (a hub that ended between that write and the bindings')
    // B-b79a: what waited with its wrapper goes into its box, on each of the roads below (a paired machine's too: its wrapper ran here); the next run of its conversation takes that box over (B-cf46)
    const f = facts !== undefined ? facts : (deadFactsNow && deadFactsNow.has(sockFile) ? deadFactsNow.get(sockFile) : (widOf(dm) ? { unread: 'not read by the probe' } : { missing: true }));
    // …unless they were given back while the hub ran (the run's own record says so, src/server/session-stdout.js endGone): they stand by now where that conversation went on
    const end = require('./queue-putback.js').create({ getSyncStore, activeSessions }).atEnd({ backend: dm.backend, _waitedBefore: dm.waitedBack }, widOf(dm), f && f.unread ? { unread: f.unread } : (f && f.left) || null, restoredForkPending(dm) ? null : resumeIdOf(dm));
    if (end && end.lost) noteNobodys(dm.name || sockFile, end.n);
    const onWay = dm.form === 'interactive' && widOf(dm) ? require('./interactive-hand.js').wordsIn(dm.interactive) : [];   // row B-1c52: what was on its way to it stands in its record, and is laid now, before that record goes; behind it, from its conversation's file, what stood in its program's own list
    for (const texts of [...onWay].reverse()) if (!require('./queue-putback.js').create({ getSyncStore, activeSessions }).back({ backend: dm.backend }, widOf(dm), texts, { once: true })) noteThird(`${dm.name || sockFile}: its program ended while VibeSpace was down, and ${texts.length} message(s) that were on their way to it could not be put back`);
    if (dm.form === 'interactive' && widOf(dm)) void require('./terminal-cards.js').leftWaiting({ cwd: dm.cwd, createdAt: dm.createdAt }, widOf(dm), { conv: resumeIdOf(dm) || null }).then(({ left: all, conv }) => { const left = require('./interactive-hand.js').withoutThese(all, onWay.flat()); if (left) require('./queue-putback.js').create({ getSyncStore, activeSessions }).atEnd({ backend: dm.backend, _waitedBefore: dm.waitedBack || null }, widOf(dm), left, conv); }).catch((e) => { const why = (e && (e.code || e.name)) || 'error'; console.warn(`[interactive] ${widOf(dm)}: what waited in its program was not given back: ${why}`); noteThird(`${dm.name || sockFile}: its program ended while VibeSpace was down, and whether messages still waited in it could not be read (${why}). Its conversation shows them, if there were any`); });
    if ((dm.host || dm.dialDeviceId) && !dm.orphanedAt) {
      owedByDead(sockFile, dm, { sure: mayComeBack(dm), stands: { orphan: sockFile + '.json.orphan' } });   // (one whose window may come back: only what is surely its conversation's own; the rest stays in its record, and that window asks)
      writeSessionMeta(sockFile.replace(/\.orphan$/, ''), { ...dm, orphanedAt: Date.now() }, { sync: true });
      const op = path.join(META_DIR, sockFile + '.json');
      fs.renameSync(op, op + '.orphan');
      lateOrphanRoad(sockFile + '.json.orphan', { ...dm, orphanedAt: Date.now() });   // r11153 F3: made an orphan after the listing (the re-probe) — its road, while the re-adoption has not read its records
      console.log(`    ↳ remote session meta preserved as orphan (${dm.keeperSid || dm.dialDeviceId || dm.host})`);
      return;
    }
    // A DEAD LOCAL SESSION IS A STOPPED SESSION, NOT A DELETED ONE (lane layout-stopped-window — 2026-10-30 02:55 the owner's
    // user manager died with every dtach session, and the 04:59 boot deleted each local meta): the conversation's transcript is
    // the record and the session is resumable (the sidebar lists it stopped from that transcript, the resume-all offer resumes
    // it); its meta — the session's name, account, groups, model / effort, browser key — is kept beside it as STOPPED, out of
    // every live reader's `*.json` scan. Deleted only when no transcript exists (a shell, a conversation that never spoke).
    // r2 — KEPT FIRST, LOOKED FOR OFF THE LOOP (§19): the boot never walks a transcript store (the claude projects scan, the
    // codex rollout walk) per dead socket on its loop — the meta is kept now (an atomic write; the live `.json` goes through
    // the ONE delete road, whose tombstone stops a straggler writer resurrecting it) and its harness's own locate answers in
    // the transcript worker; only its «no transcript» deletes the stopped meta, no answer keeps it.
    if (!dm.orphanedAt) owedByDead(sockFile, dm, { stands: { sockName: sockFile } });
    const cid = resumeIdOf(dm);
    if (!dm.orphanedAt && cid && !require('./deleted-list.js').isGone(cid, dm.backend || 'claude')) {
      const stopped = path.join(META_DIR, sockFile + '.json.stopped');
      // B-882d (r7701 (2), r7847 (b) (d)): the dead run's OWN wrapper facts — read OFF the boot's loop by the probe that judged it dead
      // (deadFactsOf, before this synchronous retire): «endedAfterError» ⇒ a record of THAT end (count 1, `dead`), which carries an earlier
      // record's count, raised (keepStopped); a MISSING file ⇒ no fact, the restart's record; a read that failed, bytes that did not parse,
      // or no answer within the probe's bound ⇒ «not known» (`deadFacts: 'unread'`): nothing starts it by itself, and a record of this end
      // it meets is not known either (carryAfterError) — never «no fact»
      const deadAt = deadTally.at || (deadTally.at = Date.now());   // ONE instant per pass: its duplicates are ordered by createdAt
      if (f && f.unread) console.warn(`    ↳ ${sockFile}: its run's own wrapper file could not be read (${f.unread}) — how it ended is not known; nothing starts it by itself`);
      // B-882d's wider gap (主开发 r9145 line 5, r9147 (2)): THE BOOT NEVER WRITES OVER WHAT THE HUB SAW. A record this hub kept for THIS socket
      // at run time (the ladder's «process-gone»; a teardown's «exited-by-itself») STANDS: the retire writes that very record again (the same
      // bytes, the same writer: its landing drops the dead socket and the live meta, as the boot's own record's would) — never the boot's
      // «dead-socket-at-boot» over it, which reads «its process ended while the server was down» and lets a waiting delivery start it
      // (src/delivery-wake.js endedHow: a restart). A copy that could not be read: «not known» (`deadFacts: 'unread'`), never a restart's
      const rk = runKept !== undefined ? runKept : (runKeptNow && runKeptNow.has(sockFile) ? runKeptNow.get(sockFile) : runKeptInMemory(sockFile));
      if (rk && rk.unread) console.warn(`    ↳ ${sockFile}: its stopped copy could not be read (${rk.unread}) — how it ended is not known; nothing starts it by itself`);
      if (rk && rk.record && !(f && f.fact)) console.log(`    ↳ ${sockFile}: its record «${rk.record.stopReason}», kept while the hub ran, stands — not a restart's`);
      const kept = f && f.fact ? (() => { const r = exitedAfterErrorRecordOf(forkFactsKeptOf(dm), f.fact, 1, deadAt); r.afterError.dead = true; return r; })()
        : rk && rk.record ? rk.record   // the record the hub saw stands (line 5)
        : { ...forkFactsKeptOf(dm), status: 'stopped', stoppedAt: deadAt, stopReason: STOP_DEAD_SOCKET, ...((f && f.unread) || (rk && rk.unread) ? { deadFacts: 'unread' } : {}) };   // r13787 (1): the builder's minter answer
      // B-574d: the copy is THE STORE WRITER's (never a write on the boot's loop — a machine's reboot retires every local
      // conversation in one pass); the dead socket and the live meta (its ONE delete road) go only AFTER the copy LANDED — or when
      // its owner removes the copy (a forget runs every step that waits on that file's landing: a superseded or consumed copy).
      // A copy that does not land leaves the socket and the meta as they are, never deleted (said once; the writer retries it)
      let W = null;
      try { W = keepCopy(stopped, { whole: kept, memoryFirst: true }, (why) => console.warn(`    ↳ ${sockFile}: its stopped copy is not written yet (${why}) — the meta is left as it is, never deleted, until the copy lands (the store writer retries it)`)); }
      catch (e) { console.warn(`    ↳ ${sockFile}: its stopped copy could not be written (${keptWhy(e)}) — the meta is left as it is, never deleted`); return; }
      const landed = W.afterLanding(stopped, () => { dropSocket(socketPath); deleteSessionMeta(sockFile); }, { what: 'the dead socket and the live meta, removed once its stopped copy landed', timeoutMs: null });
      socketRides = true;   // the dead socket leaves in that step, never before it
      settling.add(landed); landed.finally(() => settling.delete(landed));   // a test's wait (stoppedSettled) waits for the landing too
      const dropped = keepStopped(sockFile, kept, cid); // r2: a newer stop of the SAME conversation keeps one copy — the line says which went
      if (dropped === sockFile) { deadTally.superseded.push(sockFile); return; }
      if (dropped && deadTally.kept.includes(dropped)) { deadTally.kept.splice(deadTally.kept.indexOf(dropped), 1); deadTally.superseded.push(dropped); }
      deadTally.kept.push(sockFile);
      require('./turn-log.js').goneBefore(cid);   // row B-5418: a turn of it that ran as the hub went was left open
      console.log(`    ↳ local session meta kept as stopped (${dm.backend || 'claude'} ${cid.slice(0, 8)}…: its transcript is looked for off the loop)`);
      settleStopped(sockFile, stopped, kept, cid);   // the record KEPT, not the live meta: a fork word it dropped (r13787) would name another row
      return;
    }
  } catch { } finally { if (!socketRides) dropSocket(socketPath); }   // every road but the kept copy's: the dead socket goes at once, as before
  deadTally.deleted.push(sockFile);
  deleteSessionMeta(sockFile);
}
// THE READ-BACK (lane dead-socket-keeps-chat-meta — the owner's 2026-10-30 session: kept or deleted, nothing read a
// stopped meta back, so its window, name, cwd and account were gone either way). `backend:id` → {sockFile, meta, id}: the
// metas this boot kept, and — once, off the loop — every `<sock>.json.stopped` an earlier boot kept. A newer stop of the
// same conversation supersedes the older copy (unlinked); a conversation a live session runs again CONSUMES its copy.
// r2 — THE ONE PREDICATE («A PENDING FORK IS NOT A CLAIM», claude-lock-capture): only a meta that holds its id AS ITS OWN is
// keyed by its conversation; a pending fork still carrying its SOURCE's id is keyed by its own socket — it never supersedes
// its parent's copy, is never superseded by it, and no live session consumes it through the id it borrowed (acceptance r1:
// a parent and its pending fork both dead left ONE copy, the fork's name and account on the parent's row).
// B-a5a4 (4): a kept meta of a harness whose conversation lives in its account's OWN store (`store.accountBound`) that named no
// account ran on the machine's own login — its row says 'subscription' (agy-discover's word for that root), never null
const accountBoundOf = (backend) => { try { return require('../harnesses').get(backend || 'claude')?.store?.accountBound === true; } catch { return false; } };
const keptStopped = new Map();
let keptLoaded = null;
const keepsUnsettled = new Map();   // 主开发 r13622 H1: socket → 'pending' (an end's keep begun, not landed) | 'failed' (it did not land: the hub cannot say)
const keptUnread = new Map();   // 主开发 r13622 H2: the sockets whose kept file the load could not read (not «no record») → the fault's code, else its own name
let keptWhole = false;   // 主开发 r13614 (A): the kept records are WHOLE in memory — set when loadKept's read of the meta folder has landed (never on its failure)
const keptFile = (sockFile) => path.join(META_DIR, sockFile + '.json.stopped');
const keptKey = (sockFile, meta, id) => (restoredForkPending(meta) ? `sock:${sockFile}` : `${meta.backend || 'claude'}:${id}`);
/** B-574d (lane bl-jobs, slice «session-and-job-records»): A KEPT COPY (`<sock>.json.stopped` — a restart's dead socket, an end on
 *  purpose) reaches the disk through THE STORE WRITER: one job (no debounce; rank 0, nothing re-derives it), atomic and SYNCED on
 *  the writer's thread — never a write on the hub's loop. Forgotten once it lands with nothing newer owed. A failed write is SAID ONCE
 *  a change (`failed(code)`) and stays the writer's (kept in memory, retried at its pace). → the writer
 *  r12547 F5 (主开发 r12639) — TWO ACTS ON ONE KEPT RECORD BOTH END IN THE FILE, IN EVERY ORDER. Each act hands a CHANGE — `{ apply }`, its
 *  fields laid over the record (the start mark, the move's account, the carried count), or `{ whole }`, a record of its own (a stop, an
 *  end) — never a copy of the record as it stood before another act landed. The file has ONE producer (keptBytesOf): the record that last
 *  LANDED (or, with nothing owed, the record memory holds) with every change not yet landed laid over it IN ORDER; the writer keeps one
 *  producer a file, so two acts in flight are both in the next bytes made. At a landing the record memory holds for that file IS the
 *  landed one (keptLanded): memory equals the file. No act waits for another (the store writer's own fence is the only order), each
 *  caller hears its own landing (its version), and the hub's stop writes every change still owed — nothing waits outside the writer */
const keptOwed = new Map();    // file → { base (the record the next bytes start from), changes: [{ apply, failed, src, said }], made (how many the bytes in flight hold), rec (those bytes' record) }
const keptOnDisk = new Map();  // file → the record whose bytes LANDED last (an end road's memory takes it at its landing)
// r12750 s1: A LANDING IS ITS OWN QUEUE's — file → the queue whose producer made the bytes in flight (one job a file at a time): a landing
// is taken against THAT queue only, never another that stands for the same file now (an old job landing after an unlink and a new act)
const keptMaking = new Map();
const isKeptRecord = (r) => !!r && typeof r === 'object' && !Array.isArray(r);
const keptNone = (why) => Object.assign(new Error(`a kept record's change handed over no record (${why}) — nothing laid, nothing written`), { code: 'EKEPTNONE' });
// 主开发 r12757 (p2): a keepCopy caller's journal names the error BY ITS CODE, else its name (the house's law) — the sentence stays in the error
const keptWhy = (e) => (e && (e.code || e.name)) || 'an error';
const keptSockOf = (file) => path.basename(file).slice(0, -'.json.stopped'.length);
const keptEntryOf = (file) => { const sock = keptSockOf(file); for (const e of keptStopped.values()) if (e && e.sockFile === sock) return e; return null; };
function keepCopy(file, change, failed) {
  const W = storeWriter();
  const whole = !!change && Object.prototype.hasOwnProperty.call(change, 'whole');
  if (!whole && !(change && typeof change.apply === 'function')) throw new Error('keepCopy: an act hands a change ({ apply } or { whole }), never a copy of the record as it stood');
  let q = keptOwed.get(file);
  if (!q) { q = { base: null, changes: [], made: 0, rec: null }; keptOwed.set(file, q); }
  // 主开发 r12750 M1 (i): THE BASE IS A RECORD WHEREVER AN APPLY IS HANDED — what landed in this life, else the record memory holds for the
  // file's socket (an act's entry is in the map BEFORE it hands its change: keepStopped's meeting puts the winner there first)
  if (!isKeptRecord(q.base)) { const landed = keptOnDisk.get(file), e = keptEntryOf(file); q.base = isKeptRecord(landed) ? landed : e && isKeptRecord(e.meta) ? e.meta : null; }
  // …and an APPLY handed where NO record stands and no whole is ahead of it is REFUSED BY NAME here, before anything reaches the writer:
  // nothing laid, nothing written, its caller told (its throw: «could not be written (…)»); a queue it would have opened is not kept
  if (!whole && !isKeptRecord(q.base) && !q.changes.some((c) => c.whole)) { if (!q.changes.length) keptOwed.delete(file); throw keptNone('nothing landed in this life and no record in memory for its socket'); }
  const c = { apply: whole ? () => change.whole : change.apply, whole, failed, src: change, said: false, refused: false, memoryFirst: change.memoryFirst === true };
  q.changes.push(c);
  // r12750 s2: the producer KEEPS MEMORY (what its bytes in flight hold: their count, their record) — the writer's owed() door never runs it
  // (a second make without a landing would corrupt that count); no owed() is asked of a kept file here (test-kept-record-base ⑥ pins it)
  W.dirty(file, { name: 'kept-copy.write', debounceMs: 0, rank: 0, memory: true, produce: () => keptBytesOf(file), onWritten: (ok, err) => keptLanded(file, ok, err) });
  // 主开发 r12757: THE ACT's OWN HANDLE — a change REFUSED BY NAME (EKEPTNONE) answers its caller false, and a step riding it never runs,
  // whatever the writer answers for the file (a removal's forget answers every waiter of the file true; a settle runs every due step).
  // 主开发 r12785 (h2), SAID HERE: the writer runs a landing's STEPS before the store's own hearing (keptLanded) — a step reads the refusal
  // as it stands then. A landing's hearing refuses only on the write-again road, with NO record under what the bytes held — never the one
  // apply that carries a step (the carry, dropLoser's: laid over its winner's record, the map's before its carry is asked). On the REMOVAL
  // road the carry CAN be refused (its winner removed before it landed) — and its step STILL RUNS (主开发 r12821 T1, as at the base: the
  // owner removed the record, so what the step removes — the loser — is equally stale); only a change refused with NOTHING under it
  // skips its step. The caller of a change refused either way hears false.
  return { durable: (f, o) => W.durable(f, o).then((v) => v === true && !c.refused), afterLanding: (f, step, o) => W.afterLanding(f, () => (c.refused && !c.gone ? undefined : step()), o) };
}
/** a change REFUSED BY NAME (no record under it): its owner told once, its caller's own answer false (keepCopy's handle) */
function keptRefuse(c, code = 'EKEPTNONE') { c.refused = true; if (code === 'EKEPTGONE') c.gone = true; if (!c.said) { c.said = true; try { c.failed(code); } catch { } } }
/** THE ONE PRODUCER of a kept record's file: what last landed (or memory's record), every change not yet landed laid over it in order */
function keptBytesOf(file) {
  const q = keptOwed.get(file);
  if (!q || !q.changes.length) return null;
  keptMaking.set(file, q);   // r12750 s1: these bytes are THIS queue's (its landing, its failure, its refusal)
  // 主开发 r12750 M1 (ii): THE PRODUCER JUDGES THE BASE, NOT THE RESULT — a chain with no record under it and no whole at its head is
  // refused by name BEFORE anything is laid (an apply laid over nothing answers an object of its own fields: a stub over the file)
  if (!isKeptRecord(q.base) && !q.changes[0].whole) {
    // 主开发 r12785 (h3): THE REFUSAL IS FINAL FOR THE WRITER — nothing made (null: no failure counted, no «retrying» line for a queue
    // that is gone, no backoff for the file's next real act); every change told by name, each act's own handle false, its steps never run.
    // SAID (r12821 T2): the writer's OWN waiters of the file then hear TRUE (a settle of nothing to make) — so every caller of a kept file
    // goes through its act's handle; a later DIRECT waiter of the writer would hear true for a refused change
    for (const c of q.changes) keptRefuse(c);
    keptOwed.delete(file); keptMaking.delete(file);
    console.warn(`[boot-restore] ${keptSockOf(file)}: its kept record's changes were refused — no record under them (EKEPTNONE): nothing written`);
    return null;
  }
  let rec = q.base;
  for (const c of q.changes) rec = c.apply(rec);
  // 主开发 r12659 (5): a change is laid over a RECORD — the walk finds none laid over nothing (a withdraw with nothing else owed forgets the
  // file; with another change owed the start is that entry's record); were one ever, it is refused by name, never a bare record written
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) throw Object.assign(new Error('a kept record\'s change laid over no record — nothing written'), { code: 'EKEPTNONE' });
  q.prev = q.base; q.made = q.changes.length; q.rec = rec; q.stale = false;
  return JSON.stringify(rec);
}
/** the file's landing: the changes its bytes held are on disk — the record memory holds for that file becomes the landed one (never an
 *  entry made again: one consumed or dropped meanwhile stays gone); a failure is said once a change, the changes stay owed (the writer
 *  writes them again; F1: a drop the same, owed again only) */
function keptLanded(file, ok, err) {
  // r12750 s1: the queue that MADE these bytes hears their end — an old job landing after its record was unlinked, while a NEW queue stands
  // for the same file, is ignored (never made nought against the new one)
  const q = keptMaking.get(file); keptMaking.delete(file);
  if (!q || keptOwed.get(file) !== q) return;
  const made = q.changes.slice(0, q.made);
  if (!ok && err && err.code === 'EKEPTNONE') {
    // 主开发 r12750 M1: THE REFUSAL ENDS THE QUEUE — the writer woke every waiter of the file with false (nothing written); each change
    // owed hears it once, by name; the queue is not kept (it never stands for ever: the writer's retry finds nothing to make)
    for (const c of q.changes) keptRefuse(c);
    keptOwed.delete(file);
    console.warn(`[boot-restore] ${keptSockOf(file)}: its kept record's changes were refused — no record under them (EKEPTNONE): nothing written`);
    return;
  }
  if (ok) {
    // a change WITHDRAWN while these bytes flew (an end road's that kept nothing) landed with them: the record without it is made from the
    // bytes' start and written again (the base forgot the file whole: «a write in flight is removed again once it lands»)
    const again = q.stale;
    if (again && !isKeptRecord(q.prev) && !(made.length && made[0].whole)) {
      // r12750 M1 (ii) ON THE WRITE-AGAIN ROAD: the withdrawn record taken out leaves NO RECORD under what these bytes held — what stands
      // AHEAD OF THE FIRST WHOLE among them is refused by name (主开发 r12785 (h4): a whole and what follows it are written again, laid
      // from the whole — the normal road below)
      const w0 = made.findIndex((x) => x.whole), lead = w0 < 0 ? made.length : w0;
      for (const c of made.slice(0, lead)) keptRefuse(c);
      if (w0 >= 0) {
        made.splice(0, w0);
        console.warn(`[boot-restore] ${keptSockOf(file)}: ${lead} change(s) of its kept record refused — no record under them once the withdrawn record was taken out (EKEPTNONE); the whole among what its bytes held is written again`);
      } else {
        let refused = lead;
        q.changes.splice(0, q.made); q.made = 0; q.rec = null; q.stale = false; keptOnDisk.delete(file);
        // 主开发 r12757 (p1): WHAT REMAINS writes over the withdrawn record's file only where something stands under it — a record (what
        // this life knows of the file's socket: its next make lays over it) or a whole; the applies ahead of the first whole with no record
        // under them are refused HERE, and where nothing remains the file is REMOVED in the same step: the next start never reads a
        // record its caller was told was not kept
        if (!isKeptRecord(q.base)) { const w = q.changes.findIndex((x) => x.whole); for (const x of (w < 0 ? q.changes.splice(0) : q.changes.splice(0, w))) { keptRefuse(x); refused++; } }
        const gone = !q.changes.length;
        if (gone) unlinkKept(keptSockOf(file), file);
        if (refused) console.warn(`[boot-restore] ${keptSockOf(file)}: ${refused} change(s) of its kept record refused — no record under them once the withdrawn record was taken out (EKEPTNONE)${gone ? ': its file removed' : ''}`);
        return;
      }
    }
    if (again) { let r = q.prev; for (const c of made) r = c.apply(r); q.rec = r; }
    q.base = q.rec; q.changes.splice(0, q.made); q.made = 0; q.rec = null; q.stale = false;
    keptOnDisk.set(file, again ? null : q.base);
    if (again) { try { keepCopy(file, { apply: (m) => m }, () => { }); } catch { } }   // written again without it (keepCopy: the one site)
    // MEMORY EQUALS THE FILE (主开发 r12639's law): the changes these bytes held are LAID OVER the record memory holds (r12659 (3): never a
    // replace — a record changed in memory alone meanwhile, an unwritten one's account or its «not known», stays), then the changes still
    // owed that their acts put in memory FIRST (the take-back, a stop's or a carried count's record) again: a landing never undoes in memory
    // what an act already said. THE LAW BESIDE THE QUEUE (r12659 (2)): every apply is PURE and THE SAME LAID TWICE (a memory-first change
    // meets a start that already holds it); an entry consumed or dropped meanwhile is never made again (found by its socket, or none)
    const e = keptEntryOf(file); if (e) { let m = e.meta; for (const c of made) m = c.apply(m); for (const c of q.changes) if (c.memoryFirst) m = c.apply(m); e.meta = m; }
    // landed with nothing owed: the writer keeps no entry for it (r12750 s2: no owed() asked — the queue IS what is owed, and it is empty)
    if (!q.changes.length) { keptOwed.delete(file); try { storeWriter().forget(file); } catch { } }
    return;
  }
  q.made = 0; q.rec = null;
  if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12659 (4)): a write the writer DROPPED is owed again only — no «not written yet» (the writer's line says it)
  for (const c of made) if (!c.said) { c.said = true; try { c.failed((err && (err.code || err.message)) || 'a failed write'); } catch { } }
}
/** an END ROAD's record that did not land within its bound keeps nothing (its caller says so): ITS change leaves the file's owed list; the
 *  writer forgets the file only when no other act's change is owed there (the base forgot it whole) */
/** A KEPT COPY LEAVES THROUGH ITS WRITER FIRST (B-574d): a write of it still owed is dropped, one in flight is removed again once it
 *  lands — a copy is never brought back after its removal; then its unlink, a refusal said by name. The forget also RUNS every step
 *  waiting on that file's landing (retireDeadSocket's: the dead socket and the live meta go now — the copy that stands for the
 *  conversation is another one, or none is needed) */
function unlinkKept(sockFile, file, done = null) {
  // 主开发 r12785 (h1, THE MONEY LAW): a change that has NOT LANDED when its record is removed is REFUSED BY NAME — its caller hears false
  // (a resume forgone, said; never a start whose mark is on no disk), whatever the removal's forget answers the file's waiters; a WHOLE
  // (a stop, an end) keeps the release's road: the forget runs the steps riding it (the copy that stands is another one, or none is needed)
  const q = keptOwed.get(file); if (q) for (const c of q.changes) if (!c.whole) keptRefuse(c, 'EKEPTGONE');
  keptOwed.delete(file); keptOnDisk.delete(file);   // r12547 F5: nothing owed of it is made again, and what landed of it is gone
  try { storeWriter().forget(file); } catch { }
  fs.unlink(file, (err) => { saidUnlinkFailure(sockFile, err); if (done) done(); });
}
function keptWithdraw(file, change) {
  const q = keptOwed.get(file);
  if (q) { const i = q.changes.findIndex((c) => c.src === change); if (i >= 0) { q.changes.splice(i, 1); if (i < q.made) { q.made--; q.stale = true; } } if (q.changes.length) return; keptOwed.delete(file); }
  try { storeWriter().forget(file); } catch { }
}
const msOf = (v) => (typeof v === 'number' ? v : Date.parse(v) || 0);
/** a's stop is the newer: its stoppedAt, then (one boot's stops share a clock tick) the later-created session */
const newerStop = (a, b) => (msOf(a.stoppedAt) - msOf(b.stoppedAt) || msOf(a.createdAt) - msOf(b.createdAt)) > 0;
/** → the sockFile whose copy this unlinked (the older stop of the same conversation), or null */
// AN END OUTRANKS A RESTART (the one end record's contract, 主开发 2026-11-17 14:51Z): a record whose reason is `ended` (a person's
// Terminate, an agent's admitted end) stands over a restart's copy of the same conversation, newer or not — a later restart that finds
// its stale dead socket never turns it back into «a restart ended it»; it leaves with the kept copy only at a turn that RAN well
// (consumeKeptOf) or by the stopped list's live check — never at the create (主开发's ruling 2026-11-19 03:17Z)
const endRank = (m) => (m && (m.stopReason === STOP_ENDED || m.stopReason === STOP_MAY_RUN) ? 1 : 0);   // B-0bd4 U2: a may-run mark ranks as an end
// …EXCEPT THE POOL's RESTART of a LATER stop (B-87fd, 主开发 r6039 (3)): its record is written at the hub's end of a LIVE session, so the
// conversation ran again after that older end — an older person's end never speaks for the stop the pool made
const poolStop = (m) => !!(m && m.endedBy && typeof m.endedBy === 'object' && m.endedBy.kind === 'restart');
// B-882d (主开发 r7701 (2)): A RECORD OF AN EXIT AFTER THE VENDOR's ERROR stands over ANY restart's record of the same conversation (the
// boot's dead socket, the pool's restart): its count and its start mark keep the one start at most once — a restart's record in its
// place reads «restart» and starts it again. An end on purpose stands over it, as over a restart's
const keepRank = (m) => (m && (m.stopReason === STOP_ENDED || m.stopReason === STOP_MAY_RUN) ? 2 : m && m.stopReason === STOP_EXITED_AFTER_ERROR ? 1 : 0);
// 主开发 r8294 / r8304 (B-882d's rank, lane nl-mounts): …EXCEPT AN EXIT AFTER THE VENDOR's ERROR WHOSE RUN BEGAN AFTER THE MAY-RUN MARK
// was written (the exit record's own start — its session's createdAt — over the mark's stop): that run was admitted over the mark, so
// the mark's doubt was settled when it began; kept under it, the conversation would read «may still run there» for good and its waiting
// delivery would never start it. A record a start of the hub keeps carries the time it was KEPT, which proves nothing of when its run
// began: only the run's start counts, and WHERE IT CANNOT BE READ THERE IS NO EXCEPTION — the mark stands (never a start beside a
// writer that may live). A mark over an exit whose run began before it stands; an end on purpose stands over it as before
const mayRunSettled = (mark, exit) => !!(mark && exit && mark.stopReason === STOP_MAY_RUN && exit.stopReason === STOP_EXITED_AFTER_ERROR && msOf(exit.createdAt) > 0 && msOf(mark.stoppedAt) > 0 && msOf(exit.createdAt) > msOf(mark.stoppedAt));
const outranks = (a, b) => keepRank(a) > keepRank(b) && !(endRank(a) === 1 && poolStop(b) && newerStop(b, a)) && !mayRunSettled(a, b);
/** the earlier record that stands over an exit after the vendor's error, named as what it is (the journal's words): an end on purpose,
 *  a may-run mark, a newer record of an exit after the error (the meeting's equal rank), or — any other — a newer record of its stop */
const standsAs = (m) => (!m ? 'a newer record of its stop' : m.stopReason === STOP_MAY_RUN ? 'a mark that its program may still run on its machine'
  : m.stopReason === STOP_ENDED ? 'an end on purpose' : m.stopReason === STOP_EXITED_AFTER_ERROR ? 'a newer record of an exit after the vendor\'s error' : 'a newer record of its stop');
/** r7701 (2): the winner of a meeting of two records of one conversation — a DEAD run's record of the vendor's error (the boot's retire)
 *  carries the other's count, raised, written through the store writer (said when it cannot be) */
function carryAfterError(winner, otherMeta) {
  const a = winner && winner.meta && winner.meta.afterError;
  let carried = null;
  if (a && a.dead === true && a.carried !== true && otherMeta && otherMeta.stopReason === STOP_EXITED_AFTER_ERROR) carried = afterErrorCarried(winner.meta, otherMeta);
  // r7847 (b): a record of this end met by a NEWER dead run whose own facts could not be read — how that run ended is not known, so its count is
  // not known either (count none ⇒ the wake road reads «not known»): never the earlier count standing for a run that may have ended the same way
  else if (a && winner.meta.stopReason === STOP_EXITED_AFTER_ERROR && a.count === 1 && otherMeta && otherMeta.deadFacts === 'unread' && newerStop(otherMeta, winner.meta)) carried = { ...winner.meta, afterError: { ...a, count: null, unreadAfter: true } };
  if (!carried) return null;
  const unreadAfter = !(a && a.dead === true && a.carried !== true && otherMeta && otherMeta.stopReason === STOP_EXITED_AFTER_ERROR);
  winner.meta = carried;
  // r12547 F5: the carried count is a CHANGE (laid over the record the next bytes start from, in order with any other act's)
  const carry = { memoryFirst: true, apply: (m) => (unreadAfter ? { ...m, afterError: { ...((m && m.afterError) || {}), count: null, unreadAfter: true } } : afterErrorCarried(m, otherMeta)) };
  try { return keepCopy(keptFile(winner.sockFile), carry, (why) => console.warn(`    ↳ ${winner.sockFile}: its record's count, carried from the earlier one, is not written yet (${why}) — the earlier record stays until it lands`)); }
  catch (e) { console.warn(`    ↳ ${winner.sockFile}: its record's count, carried from the earlier one, could not be written (${keptWhy(e)}) — the earlier record stays`); return { afterLanding: () => Promise.resolve() }; }
}
/** r7701 (fresh read 5): the LOSER of a meeting goes — at once, or (a count carried from it) only once the carried copy LANDED: a crash between
 *  never leaves the dead run's first copy (count 1) alone on disk */
function dropLoser(carriedW, winnerSock, loserSock) {
  if (!carriedW) { unlinkKept(loserSock, keptFile(loserSock)); return; }
  try { carriedW.afterLanding(keptFile(winnerSock), () => unlinkKept(loserSock, keptFile(loserSock)), { what: 'the earlier record of the same conversation, removed once the count carried from it landed', timeoutMs: null }); }
  catch { /* the earlier record stays: a later boot's meeting carries again (the mark `carried` is on the winner only once it landed) */ }
}
function keepStopped(sockFile, meta, id) {
  const k = keptKey(sockFile, meta, id), was = keptStopped.get(k);
  if (was && was.sockFile !== sockFile) {
    // (主开发 r6083 (b)) …in BOTH orders: the pool's record already kept stays over an OLDER person's copy read after it
    if (outranks(was.meta, meta) || (poolStop(was.meta) && endRank(meta) === 1 && newerStop(was.meta, meta)) || mayRunSettled(meta, was.meta) || (keepRank(was.meta) === keepRank(meta) && newerStop(was.meta, meta))) { dropLoser(carryAfterError(was, meta), was.sockFile, sockFile); return sockFile; }   // r8294: the newer exit kept over an older mark read after it, in both orders
    const won = { sockFile, meta, id };
    // 主开发 r12750 M1 (i): the WINNER is the map's BEFORE its carry is asked — the carry is a change laid over ITS record (keepCopy finds it
    // by its socket), never over nothing (a stub of one field over the conversation's file)
    keptStopped.set(k, won);
    dropLoser(carryAfterError(won, was.meta), sockFile, was.sockFile);
    return was.sockFile;
  }
  keptStopped.set(k, { sockFile, meta, id });
  return null;
}
/** a read of the kept records that broke off is no read: forgotten a moment later, so the next ask begins it anew (row B-11fa, 主开发 r16971 (1): one folder listing that failed in the first seconds left
 *  every stopped conversation «not known yet» until the next start). Said once, until one is whole */
const KEPT_AGAIN_MS = 5000; let keptFailSaid = false;
function keptAgain(e) {
  if (!keptFailSaid) { keptFailSaid = true; console.warn(`[boot] the records of stopped conversations could not be listed (${keptWhy(e)}) — read again when next asked for`); }
  const t = setTimeout(() => { keptLoaded = null; }, KEPT_AGAIN_MS); if (t && t.unref) t.unref();
}
function loadKept() {
  if (!keptLoaded) keptLoaded = (async () => {
    const asks = [];   // the transcripts asked for once every record is in memory: the first list is whole
    const names = await fs.promises.readdir(META_DIR);
    for (const f of names) {
      if (!f.endsWith('.json.stopped')) continue;
      const sockFile = f.slice(0, -'.json.stopped'.length);
      if ([...keptStopped.values()].some((e) => e.sockFile === sockFile)) continue; // this boot's own — already here
      let m = null;
      try { m = JSON.parse(await fs.promises.readFile(path.join(META_DIR, f), 'utf-8')); } catch (e) { keptUnread.set(sockFile, (e && (e.code || e.name)) || 'an error'); continue; }   // 主开发 r13622 H2: unread is not «no record»
      // B-a5a4 (9): a PENDING FORK's copy an earlier boot kept is swept — its own id never arrived, so nothing can ever resume
      // it (its id is its parent's) and nothing consumed it (keyed by its socket): kept and listed for the boot that made it
      if (restoredForkPending(m)) { fs.promises.unlink(path.join(META_DIR, f)).catch((err) => saidUnlinkFailure(sockFile, err)); say(`kept copies: a pending fork's copy swept (nothing to resume: ${sockFile})`); continue; }
      const id = resumeIdOf(m);
      if (!id) continue;
      keepStopped(sockFile, m, id);
      // ITS AGE (the contract): an ENDED record nothing resumed leaves the way a restart's copy does — superseded by a newer stop
      // of the same conversation, consumed when it is live again, deleted when its harness answers that no transcript exists. An
      // ended one is asked here, once per boot, ONE AT A TIME (a chain, off the loop). 主开发 r16662: SO IS A RESTART'S COPY. Its retire asks
      // too, but that boot can end before the answer, get none in its bound, or find no folder to answer from (r16668): the copy stood then for
      // good, a stopped row of a conversation that never spoke (ASKED_AGAIN: a copy with no reason is a restart's, 2.369.365's)
      // a record of ANOTHER machine's conversation is never asked here (this machine's locate cannot see its transcript): a consume or a
      // newer stop retires it
      if (ASKED_AGAIN.has(m.stopReason || STOP_DEAD_SOCKET) && !m.host) { const file = path.join(META_DIR, f); asks.push(() => locateOrDrop(sockFile, file, m, id)); }
    }
    keptWhole = true; try { broadcastActiveSessions(); } catch { }   // 主开发 r13622 H3: once — the event a held window waits for · 主开发 r13614 (A): the earlier boots' records are in memory now beside this boot's own (a failed folder read left above: never whole, and read again)
    keptFailSaid = false;
    for (const ask of asks) endedSettle = endedSettle.then(ask).catch(() => null);
  })().catch(keptAgain);
  return keptLoaded;
}
let endedSettle = Promise.resolve();
/** the kept records a later boot asks of their transcript: an end on purpose, a restart's, and the two the hub writes while it runs (its
 *  process gone, ended by itself). Never a may-run mark, never a record that counts the exits after the vendor's error: a start is decided by those */
const ASKED_AGAIN = new Set([STOP_ENDED, STOP_DEAD_SOCKET, ...RUN_TIME_REASONS]);
/** «NO TRANSCRIPT» RESTS ON THE TRANSCRIPTS' FOLDER HAVING BEEN READ (主开发 r16668), on every road that asks: a start asks for all its dead
 *  conversations at once, so a home that is not mounted yet took every copy with it, the ones that have a transcript too. → true = the folder
 *  was read and holds a folder; not there, not readable, holding none, no answer in its bound, or not where this hub's agents write
 *  (their own variable names another home) = not known. Read through the file door (a worker, a deadline: never the loop); who asks while a
 *  look is out takes that one's answer, who asks later looks anew. The folder is the descriptor's own word (its incident scene's first listing); a harness whose
 *  «not found» is no proof is never looked for: it never answers no */
const rootLooks = new Map(), rootSaid = new Set();   // folder → the look that is out; the folders said not read (once a run)
const fileDoor = () => (typeof safeFs === 'function' ? safeFs() : safeFs) || ownDoor || (ownDoor = new (require('../safe-fs.js').SafeFs)({ poolSize: 1, name: 'boot-look' }));
/** why a look has no answer, in closed words: past its bound, an error's code, its name where that says something, else the door's own end of it (a
 *  worker ended by another look's deadline, a door closed: refusals without a code) */
const lookWhy = (e) => (e && e.safeFsTimeout ? 'no answer in its time' : (e && (e.code || (e.name !== 'Error' && e.name))) || 'the file door ended the look');
function transcriptRootRead(backend, { behind = false } = {}) {   // behind = asked behind a «no»: a look that was out by then may have read the folder before that «no» was made
  const id = backend || 'claude', h = harnessList().find((x) => x && x.id === id), st = h && h.store;
  if (!st || st.locateIsProof !== true) return Promise.resolve(true);
  const at = ((st.scene && st.scene.listings) || [])[0], dir = at ? path.join(os.homedir(), at[1]) : '';
  // `why` is a CLOSED WORD or an error's code (else its name), never its message: the journal's census (test-journal-names) reads the values of the
  // line alone, and here they are what each caller below hands over
  const unread = (why) => { if (!rootSaid.has(id)) { rootSaid.add(id); console.warn(`[boot-restore] the folder of ${id}'s transcripts was not read (${why}): none of its stopped conversations leaves the list for want of one while that is so; the next start asks again, but not for one that may still run, that ended after an error of its vendor, or a fork that never began (that one goes)`); } return false; };
  const own = h.creds && h.creds.homeEnvVar, other = own && process.env[own];
  if (!dir) return Promise.resolve(unread('its descriptor names none'));
  if (other && path.resolve(other) !== path.join(os.homedir(), at[1].split('/')[0])) return Promise.resolve(unread(`${own} names another home`));
  let look = rootLooks.get(dir);
  if (look && behind) return look.then(() => transcriptRootRead(backend));
  if (!look) {
    look = Promise.resolve().then(() => fileDoor().call('readdirNames', { path: dir }, { timeoutMs: rootLookMs }))
      .then((r) => r.entries.some((e) => e.isDirectory) || unread('it holds no folder')).catch((e) => unread(lookWhy(e))).finally(() => rootLooks.delete(dir));
    rootLooks.set(dir, look);
  }
  return look;
}
/** The kept metas as /api/sessions rows (routes/sessions merges them over its harnesses' discover): STOPPED, why and when,
 *  and the name / cwd / mode / account the meta kept — the doors resume with them. */
/**
 * lane end-obeys-verdict (majordomo piece 3) — TERMINATE SAYS WHO. An end on purpose keeps the stopped record a restart already
 * leaves (no new store): reason `ended`, `endedBy` {kind: 'person'|'agent', actorId, name}, and when. Called AFTER the kill took
 * the session out of the live map — a session-list read during the kill would otherwise consume the copy (stoppedSessions drops
 * a copy whose conversation is live). One write through THE STORE WRITER, awaited to its landing; a record that did not land
 * keeps nothing and says so.
 */
/** THE KEPT RECORD OF AN END — PURE (B-87fd, 主开发 r5961): a person's Terminate or an agent's admitted end is STOP_ENDED with who ended it;
 *  the pool's restart (endedBy.kind 'restart', the hub's own end before its resume) is a RESTART's record — the boot's own reason, so a
 *  start after it offers the conversation and a delivery may wake it (delivery-wake endedHow reads it as a restart, never a person's) */
function endedRecordOf(meta, endedBy, endFacts = null, now = Date.now()) {
  if (endedBy && endedBy.kind === 'restart') return { ...meta, status: 'stopped', stoppedAt: now, stopReason: STOP_DEAD_SOCKET, endedBy: { kind: 'restart', actorId: 'pool-restart', name: null }, endFacts: endFacts && typeof endFacts === 'object' ? endFacts : { goalStated: false, queueRead: false, notStated: 'nothing was read before the end' } };
  const by = endedBy && typeof endedBy === 'object' ? { kind: endedBy.kind === 'agent' ? 'agent' : 'person', actorId: endedBy.actorId ? String(endedBy.actorId).slice(0, 200) : null, name: endedBy.name ? String(endedBy.name).slice(0, 120) : null, ...(endedBy.forced === true ? { forced: true } : {}), ...(endedBy.proposedBy && typeof endedBy.proposedBy === 'object' && endedBy.proposedBy.key ? { proposedBy: { key: String(endedBy.proposedBy.key).slice(0, 200), name: endedBy.proposedBy.name ? String(endedBy.proposedBy.name).slice(0, 120) : null } } : {}) } : { kind: 'person', actorId: null, name: null };   // proposedBy: lane login-request-card (the cure's law 12)
  const facts = endFacts && typeof endFacts === 'object' ? endFacts : { goalStated: false, queueRead: false, notStated: 'nothing was read before the end' };
  return { ...meta, status: 'stopped', stoppedAt: now, stopReason: STOP_ENDED, endedBy: by, endFacts: facts };
}
/** B-882d — at the TEARDOWN of every local session (src/server/session-stdout.js, after it left the live map), through THIS hub's instance:
 *  `afterError` = its wrapper's `endedAfterError` fact, or null. A record of its own is kept when (a) the fact is there, or (b) the
 *  conversation ALREADY holds such a record — it was started from it and ended again before any turn of it ended well (a turn that
 *  did consumes it, consumeKeptOf), whatever its exit: it may not be started by a delivery again. The count = the earlier record's
 *  + 1; an earlier count not stated is NOT KNOWN (the new record states none). THE STORE WRITER, awaited to its landing; a record
 *  that could not be written, or that an earlier record outranks (an end on purpose; a may-run mark not older than it — 主开发 r8294), keeps
 *  nothing new and says so, naming that record as what it is. → record | null */
/** 主开发 r13622 H1 (lane lg-providers): AN END's KEEP IS HELD from its first turn to its landing — sessionWordOf reads its socket NOT-READ
 *  meanwhile (the session left the live map before its record enters memory); a keep that did not land stays NOT-READ (the hub cannot
 *  say). `landedOf(result)` → it landed, or there was nothing to keep */
function keepHeld(sockFile, p, landedOf) {
  const s = sockFile ? String(sockFile) : '';
  if (s) keepsUnsettled.set(s, 'pending');
  return Promise.resolve(p).then((k) => { if (s) { if (landedOf(k)) keepsUnsettled.delete(s); else keepsUnsettled.set(s, 'failed'); } return k; },
    (e) => { if (s) keepsUnsettled.set(s, 'failed'); throw e; });
}
/** a keep about to begin on a road that leaves the live map first (a person's Terminate — conversation-ops marks it before the kill) */
function keepBegins(sockFile) { if (sockFile) keepsUnsettled.set(String(sockFile), 'pending'); }
/** …and its end where no keep followed: nothing ended (the session lives) or nothing to keep */
function keepSettles(sockFile) { if (sockFile && keepsUnsettled.get(String(sockFile)) === 'pending') keepsUnsettled.delete(String(sockFile)); }
function keepExitedAfterError(sockFile, session, id, afterError, byItself = null) { return keepHeld(sockFile, keepExitedAfterErrorNow(sockFile, session, id, afterError, byItself), (k) => !(k && k.unwritten)); }
async function keepExitedAfterErrorNow(sockFile, session, id, afterError, byItself = null, over = null) {   // byItself: B-882d's wider gap — exit-facts endedByItselfOf, or null · over: keepEndOnOlder's
  const meta = over ? over.kept : keptMetaOfSession(session || {}, id);
  const rid = resumeIdOf(meta);
  if (!sockFile || !rid || require('./deleted-list.js').isGone(rid, meta.backend || 'claude')) return null;   // (row B-333c: a deleted conversation's window whose end comes late leaves no card)
  await loadKept();
  const was = over || keptStopped.get(keptKey(sockFile, meta, rid));   // r13621: a fork whose own id never came reads ITS record (its socket's), never its source's count or end
  const prior = was && was.meta && was.meta.stopReason === STOP_EXITED_AFTER_ERROR ? (was.meta.afterError && typeof was.meta.afterError === 'object' ? was.meta.afterError : {}) : null;
  const priorUnread = !!(was && was.meta && was.meta.deadFacts === 'unread');   // r7847 (b): the record of a dead run whose own facts were not read — what it counted is not known
  const fact = afterError && typeof afterError === 'object' ? afterError : null;
  if (!fact && !prior && byItself) return keepByItself(sockFile, meta, rid, byItself, was);   // B-882d's wider gap: no fact of the vendor's error ⇒ HOW it ended by itself
  if (!fact && !prior) return null;   // the release's road: nothing to keep
  const prevCount = !prior ? (priorUnread ? null : 0) : Number.isInteger(prior.count) && prior.count >= 1 ? prior.count : null;
  const words = fact || { error: prior.error, code: null, again: 'no-turn' };   // ended AGAIN with no turn ended well and no fact: the earlier words stand
  const kept = exitedAfterErrorRecordOf(meta, words, prevCount === null ? null : prevCount + 1);
  // r7701 (5): «does an earlier record outrank this» is asked BEFORE the write — an end on purpose is never written over, whatever its socket
  if (was && outranks(was.meta, kept)) { console.warn(`[exit] ${sockFile}: an earlier record of the same conversation outranks its exit after the vendor's error (${standsAs(was.meta)}) — that one stands, nothing written`); return null; }
  const file = keptFile(sockFile), change = { whole: kept };
  let why = null, landed = false;
  try { landed = (await keepCopy(file, change, (w) => { why = w; }).durable(file)) === true; } catch (e) { why = keptWhy(e); }
  if (!landed) { keptWithdraw(file, change); console.warn(`[exit] ${sockFile}: its record of an exit after the vendor's error could not be written (${why || 'not on disk within its bound'}) — kept nothing`); return null; }
  // r12547 F5: memory takes the record that LANDED (another act's change laid over it included)
  if (keepStopped(sockFile, keptOnDisk.get(file) || kept, rid) === sockFile) { const st = keptStopped.get(keptKey(sockFile, meta, rid)); console.warn(`[exit] ${sockFile}: an earlier record of the same conversation outranks its exit after the vendor's error (${standsAs(st && st.meta)}) — that one stands`); return null; }
  return kept;
}
/** row B-eccc: THE END BY ITSELF OF A RUN THAT A TYPED FLAG BEGAN, where nothing had said yet that its program found the conversation (its person left it from inside, it crashed), is kept as nobody's last run. Where the record that stands of that conversation would let a waiting delivery start it (a
 *  restart's; the one start after its vendor's error), this end is written on THAT one, which keeps its folder, its machine and its account, as a window's close is (conversation-ops beforeOf): nothing starts what a person has just left. In memory before anything else is awaited: a delivery that asks
 *  meanwhile reads it. → the record, or null */
async function keepEndOnOlder(key, afterError, byItself) {
  await loadKept();
  const DW = require('../delivery-wake.js'), e = keptStopped.get(String(key || '')); if (!e || !e.meta || !DW.endedRule(DW.endedHow(e.meta)).ok) return null;
  const { endedBy, ...its } = e.meta, kept = { ...its, lastRan: lastRanOf(e) }, over = { meta: e.meta, kept }; e.meta = exitedByItselfRecordOf(kept, byItself);   // (`endedBy`: a restart's word, true of the end before this one)
  return keepHeld(e.sockFile, keepExitedAfterErrorNow(e.sockFile, null, null, afterError, byItself, over), (k) => !(k && k.unwritten));
}
/** B-882d's wider gap (主开发 r9145 line 4, r9147 (6) / (9)) — THE KEPT RECORD OF HOW A PROCESS ENDED BY ITSELF, from the teardown (the session
 *  already out of the live map) through keepExitedAfterError (ONE function decides: a fact of the vendor's error keeps ITS richer record, which
 *  carries the code too). An earlier record that outranks it (an end on purpose, a may-run mark) stands — nothing written, said. THE ONE
 *  LANDING an end's records share (landKept: the store writer, awaited to its durable landing — never a write on the hub's loop). A copy that
 *  did NOT land: said by name (landKept's line), and the record stands IN MEMORY ONLY with «how it ended is not known» (`notKnown:
 *  'unwritten'`, `unwritten: true`) — the teardown then leaves the live record as it is, never deleted. → the record, or null */
async function keepByItself(sockFile, meta, rid, byItself, was) {
  const kept = exitedByItselfRecordOf(meta, byItself);
  if (was && outranks(was.meta, kept)) { console.warn(`[exit] ${sockFile}: an earlier record of the same conversation outranks its record of how it ended by itself (${standsAs(was.meta)}) — that one stands, nothing written`); return null; }
  const landed = await landKept(sockFile, kept, rid, `[exit] ${sockFile}: its record of how it ended by itself`);
  if (landed) return landed;
  const notKnown = exitedByItselfRecordOf(meta, { by: 'itself', at: kept.byItself.at, notKnown: 'unwritten' });
  notKnown.unwritten = true;
  keepStopped(sockFile, notKnown, rid);
  console.warn(`[exit] ${sockFile}: how it ended is NOT KNOWN to its row (its record is not on disk)${was && was.kept ? '' : ' — its live record is left as it is, never deleted'}`);
  return notKnown;
}
/** B-882d (主开发 r7701 (2)) — AT MOST ONCE, WHATEVER HAPPENS TO THE HUB: the wake road MARKS the kept record of an exit after the vendor's
 *  error as started (`on`), durably, BEFORE its one start, and takes the mark back when no start happened. `key` = backend:id (the wake
 *  road's own). THE STORE WRITER, awaited to its landing. → true when it landed (false: nothing to mark, or not on disk — said) */
async function markAfterErrorStart(key, on = true) {
  await loadKept();
  const e = keptStopped.get(String(key || ''));
  if (!e || !e.meta || e.meta.stopReason !== STOP_EXITED_AFTER_ERROR) return false;
  const at = Date.now(), marked = afterErrorMarked(e.meta, on, at);
  if (!on) e.meta = marked;   // the take-back is THIS hub's answer at once (a wake judged before it lands must not read a mark of a start that never happened)
  const file = keptFile(e.sockFile);
  let why = null, landed = false;
  // r12547 F5 (主开发 r12639): the mark is a CHANGE laid over the record the bytes start from — a move's account owed beside it is in the
  // same bytes; landed ⇒ the mark IS in the file (its version's landing), and memory is the landed record (keptLanded)
  try { landed = (await keepCopy(file, { apply: (m) => afterErrorMarked(m, on, at), memoryFirst: !on }, (w) => { why = w; }).durable(file)) === true; } catch (err) { why = keptWhy(err); }
  // r12821 T2 / 主开发 r12822: a TAKE-BACK whose RECORD WAS REMOVED before it landed (EKEPTGONE) answers 'gone' — its caller says the record
  // is gone, not what a later start would read of it; a MARK answers FALSE (the answer that permits a start is true or false and nothing
  // else: a word would pass a plain truth test in a later caller), its line saying the record was removed meanwhile
  if (!landed) { console.warn(`[exit] ${e.sockFile}: its record's start mark could not be ${on ? 'written' : 'taken back'} (${why || 'not on disk within its bound'})${why === 'EKEPTGONE' ? ' — its record was removed meanwhile' : ''}`); return !on && why === 'EKEPTGONE' ? 'gone' : false; }
  return true;   // memory already holds the landed record — the mark and any other act's change in its bytes (keptLanded)
}
/** B-4373 slice 1a (主开发 r10995 (b)): THE KEPT RECORD FOLLOWS A MOVE — a conversation the person moved to another account of the
 *  same harness is resumed from its kept stopped record, so that record names the account that HOLDS it now, through ITS OWN ONE
 *  WRITER (keepCopy, awaited to its durable landing; never a second writer of the file), memory and disk together: memory changes
 *  only once the disk holds it (a record that never landed — `unwritten` — changes in memory alone: nothing on disk names the old
 *  account). `key` = '<backend>:<conversation id>' (keptKey). No kept record ⇒ nothing to follow (the holder record speaks alone).
 *  → true when the record names `to` now (landed, or already so), false when it could not be written (said) */
async function followHolder(key, to) {
  await loadKept();
  const e = keptStopped.get(String(key || ''));
  if (!e || !e.meta) return true;
  const acct = String(to || '');
  if (!acct) return false;
  if (e.meta.accountId === acct) return true;
  const next = { ...e.meta, accountId: acct };
  if (e.meta.unwritten === true) { e.meta = next; return true; }
  const file = keptFile(e.sockFile);
  let why = null, landed = false;
  // r12547 F5: the account is a CHANGE laid over the record the bytes start from (a start mark owed beside it stays in the file)
  try { landed = (await keepCopy(file, { apply: (m) => ({ ...m, accountId: acct }) }, (w) => { why = w; }).durable(file)) === true; } catch (err) { why = keptWhy(err); }
  if (!landed) { console.warn(`[move] ${e.sockFile}: its kept record could not follow the move to ${acct} (${why || 'not on disk within its bound'}) — the holder record still names the account that holds it`); return false; }
  return true;   // memory already holds the landed record (keptLanded)
}
async function keepEnded(sockFile, meta, endedBy, endFacts = null) { return keepHeld(sockFile, keepEndedNow(sockFile, meta, endedBy, endFacts), (k) => k != null); }   // 主开发 r13622 H1
async function keepEndedNow(sockFile, meta, endedBy, endFacts = null) {
  const id = resumeIdOf(meta);
  if (!sockFile || !id) return null;
  // row B-eccc: an end written on a record that stands already (a window's close of a run that a typed flag began: conversation-ops beforeOf) is that record's in memory before anything is awaited, as keepEndOnOlder's is: a delivery that asks meanwhile, or after a write that failed, starts nothing
  const kept = endedRecordOf(meta, endedBy, endFacts), e = keptStopped.get(keptKey(sockFile, meta, id)), stood = !!e && e.sockFile === sockFile; if (stood) e.meta = kept;
  const landed = await landKept(sockFile, kept, id, `[end] ${sockFile}: its ended record`);
  if (!landed && stood) console.warn(`[end] ${sockFile}: that end stands in memory all the same, until this hub ends`);
  return landed;
}
/** THE ONE LANDING of a record kept at an END — a person's Terminate or an agent's admitted end (keepEnded), and the may-run end
 *  (keepMayRun, B-0bd4 U2). `said` names the record in its journal line. → the record, or null */
async function landKept(sockFile, kept, id, said) {
  const file = keptFile(sockFile);
  // B-574d (the family's ruling (b)): made ONCE at an END — a person's Terminate or an agent's admitted end, one conversation at a
  // time: THE STORE WRITER, the record AWAITED to its DURABLE landing (synced on the writer's thread; the release's was unsynced). A
  // record that did not land is said and dropped — kept nothing (a write of it still in flight is removed again once it lands)
  let why = null, landed = false;
  const change = { whole: kept };
  try { landed = (await keepCopy(file, change, (w) => { why = w; }).durable(file)) === true; } catch (e) { why = keptWhy(e); }
  if (!landed) { keptWithdraw(file, change); console.warn(`${said} could not be written (${why || 'not on disk within its bound'}) — kept nothing`); return null; }
  keepStopped(sockFile, keptOnDisk.get(file) || kept, id);   // r12547 F5: memory takes the record that LANDED
  return kept;
}
/** B-0bd4 U2 (主开发 r7574 (b)): the may-run end's kept record — written by the teardown of a wrapper that ended on the keeper's mark,
 *  AFTER the session left the live map, through THE STORE WRITER awaited to its landing (keepEnded's road); one that did not land is
 *  said and keeps nothing. → the record, or null */
async function keepMayRun(sockFile, meta, mark) {
  const id = resumeIdOf(meta);
  if (!sockFile || !id) { console.warn(`[may-run] ${sockFile || '?'}: no conversation id in its record — its mark is said in the log only (pid ${mark && mark.pid})`); return null; }
  const kept = await landKept(sockFile, mayRunRecordOf(meta, mark), id, `[may-run] ${sockFile}: its record`);
  if (kept) console.log(`[may-run] ${sockFile}: kept STOPPED — pid ${kept.mayRun.pid} on ${kept.mayRun.machine || 'its machine'} may still run (${kept.mayRun.why}); nothing signalled`);
  return kept;
}
/** 主开发 r7941 (3): THE MARK IS NOT LOST WHILE THE HUB IS DOWN. A paired machine's conversation whose wrapper ended on the keeper's
 *  may-run mark while no hub ran left the mark in its final record (BUFFERS_DIR/<id>.json, its remote state), and the boot kept the
 *  conversation as an orphan to re-adopt. Before any re-adopt, each orphan's final record is read (off the loop) and a may-run one is
 *  kept STOPPED with its mark, as the live teardown keeps it (keepMayRun): the same row, its words, out of Resume all, its deliveries
 *  held. → the orphan files so kept (the re-adopt passes them: an attach would only say the mark again) */
async function keepOrphanMarks() {
  const marked = new Set();
  let files = [];
  try { files = (await fs.promises.readdir(META_DIR)).filter((f) => f.endsWith('.json.orphan')); } catch { return marked; }
  for (const f of files) {
    let meta = null, wm = null;
    try { meta = JSON.parse(await fs.promises.readFile(path.join(META_DIR, f), 'utf-8')); } catch { continue; }
    const wid = meta && typeof meta.webuiSessionId === 'string' && /^[\w-]+$/.test(meta.webuiSessionId) ? meta.webuiSessionId : null;
    if (!wid) continue;
    try { wm = JSON.parse(await fs.promises.readFile(path.join(BUFFERS_DIR, wid + '.json'), 'utf-8')); } catch { continue; }
    const mark = wm && typeof wm === 'object' && wm.remote && wm.remote.state === 'may-run' ? wm.remote : null;
    if (!mark) continue;
    if (!(await keepMayRun(f.replace(/\.json\.orphan$/, ''), meta, mark))) continue;   // not landed: the orphan stays as it was
    ticksStay(f, meta);
    // 主开发 r8124 (1): ONCE THE MARK HAS LANDED THE ORPHAN IS CONSUMED (off the loop): the kept record carries its meta — host, keeper
    // sid, the conversation's id — which is what a later Resume reads; nothing else reads a marked orphan (the re-adopt passes it).
    // Kept, it was read again at every later start: the mark came back over a Resume the sweep had admitted and dropped
    try { await fs.promises.unlink(path.join(META_DIR, f)); } catch (e) { if (!(e && e.code === 'ENOENT')) console.warn(`[may-run] ${f}: its orphan was not removed (${(e && e.code) || e}) — its mark is read again at the next start`); }
    marked.add(f);
  }
  return marked;
}
/** 主开发 r7941 (4): A STALE MARK DOES NOT OUTLIVE AN ADMITTED RESUME. The writer sweep read that pid gone on its machine and the
 *  Resume was ADMITTED: the conversation's kept may-run record goes NOW (not at the first turn that ends well: a restart before that
 *  turn left «pid N may still be running» standing, and Resume all left the conversation out). Any other kept record stays. → the
 *  dropped record's sockFile, or null */
async function dropMayRunOf(backend, id) {
  await loadKept();
  const k = `${backend || 'claude'}:${id}`, e = keptStopped.get(k);
  if (!e || !e.meta || e.meta.stopReason !== STOP_MAY_RUN) return null;
  keptStopped.delete(k);   // the may-run record leaves (consumeKeptOf's take stays spelled once: its controls plant there)
  unlinkKept(e.sockFile, keptFile(e.sockFile));
  console.log(`[may-run] ${e.sockFile}: its record dropped — its conversation was brought back (a Resume was admitted, the pid read gone on its machine; or a run of it is known to have found it)`);
  return e.sockFile;
}
/**
 * THE ONE READ BEFORE THE KILL (the contract): the kill body removes the session's meta and its wrapper's sidecar, so the facts a
 * resume needs are read from the sidecar NOW — ONE async read, BOUNDED (END_READ_MS, a second); past it, or failed, the record is
 * written from what the hub holds in memory and its facts say «not stated» with why. A Terminate never waits longer than the bound,
 * whatever a mount does. → endFacts — piece 4's reader's words (int359/majordomo/piece4-reader-expects.md): { goalStated (true only
 * when the sidecar HELD `goal` or `goalStatus`), goalStatus (the wrapper's effective status: its goalStatus, else «active» when it
 * holds a goal, else null; null when not stated), queueRead (true only when the wrapper STATES it really read the thread's queue —
 * its `queueReadAt` mark beside `queue`: the codex wrapper's, when a fresh list answered), queueCount (a whole number when read, else
 * null), mode, folder, machine, notStated? }. No harness id is branched on here. `read` is a test's seam.
 */
const END_READ_MS = 1000;
async function endFactsBefore(session, webuiId, { boundMs = END_READ_MS, read = null } = {}) {
  const s = session || {};
  const base = { mode: s.mode || 'terminal', folder: s.cwd || null, machine: s.host || null };
  const name = typeof webuiId === 'string' && /^[A-Za-z0-9._-]+$/.test(webuiId) && !webuiId.includes('..') ? webuiId : null;
  const none = (why) => ({ ...base, goalStated: false, goalStatus: null, queueRead: false, queueCount: null, notStated: why });
  if (!name) return none('its wrapper file has no plain name');
  let timer = null;
  const got = await Promise.race([
    (async () => { try { return { wm: JSON.parse(await (read || ((f) => fs.promises.readFile(f, 'utf8')))(path.join(BUFFERS_DIR, name + '.json'))) }; } catch (e) { return { err: (e && e.code) || 'unreadable' }; } })(),
    new Promise((r) => { timer = setTimeout(() => r({ late: true }), boundMs); }),
  ]);
  clearTimeout(timer);
  if (got.late) return none(`its wrapper's file was not read within ${boundMs} ms`);
  if (got.err) return none(`its wrapper's file could not be read (${got.err})`);
  const wm = got.wm && typeof got.wm === 'object' && !Array.isArray(got.wm) ? got.wm : {};
  const goalStated = Object.hasOwn(wm, 'goal') || Object.hasOwn(wm, 'goalStatus');
  const queueRead = Array.isArray(wm.queue) && Number.isFinite(wm.queueReadAt);
  return { ...base, mode: wm.mode === 'chat' ? 'chat' : base.mode, goalStated,
    goalStatus: goalStated ? (wm.goalStatus ? String(wm.goalStatus).slice(0, 40) : wm.goal ? 'active' : null) : null,
    queueRead, queueCount: queueRead ? require('../queue-chips.js').programRowsOf(wm.queue).length : null };   // B-b79a: what waits with the wrapper goes back into the box as it ends
}
/** THE KEPT RECORD of an ended conversation (the manager design's piece 4 — its READER; piece 3 owns the writer of an end's
 *  record): `backend:id` → {sockFile, meta, id} or null — this boot's copy and, loaded once, the earlier boots'. The resume verb
 *  judges it (src/server/resume-line.js keptFacts): what the record does not state is UNKNOWN. */
/** 主开发 r13614 (A), lane lg-providers: THE HUB's WORD ON ONE SESSION a page names by its id — read from MEMORY ALONE (nothing of a disk,
 *  nothing awaited: the live map and the kept records as they stand). FIVE WORDS: 'live' — in the live map by its id; 'restoring' — its
 *  socket (cw-<the id past «sess-»>, ws-create's name) stands in the live map under its own name (a survivor whose files are still read);
 *  'kept' — the conversation its kept record names (and its harness); 'none' — no kept record and not live; 'not-read' — the kept records
 *  are not yet whole in memory at this start (loadKept has not landed), or an id the hub does not name. NOT READ IS NEVER NONE. */
function sessionWordOf(id) {
  const of = String(id || '');
  if (!/^sess-[A-Za-z0-9_-]+$/.test(of)) return { of, is: 'not-read' };
  if (activeSessions.has(of)) return { of, is: 'live' };
  const sock = 'cw-' + of.slice('sess-'.length);
  if (activeSessions.has(sock)) return { of, is: 'restoring' };
  if (keepsUnsettled.has(sock) || keptUnread.has(sock)) return { of, is: 'not-read' };   // 主开发 r13622 H1 / H2: its end's keep not landed; its kept file unread
  if (!keptWhole) { if (!keptLoaded) loadKept(); return { of, is: 'not-read' }; }   // 主开发 r13622 H3: the ask starts the load where it has not begun (nothing awaited here)
  for (const e of keptStopped.values()) {
    if (!e || e.sockFile !== sock) continue;
    return { of, is: 'kept', backend: (e.meta && e.meta.backend) || 'claude', backendSessionId: e.id || (e.meta && (e.meta.backendSessionId || e.meta.claudeSessionId)) || null };
  }
  return { of, is: 'none' };
}
/** row B-0848: DOES A KEPT RECORD NAME CONVERSATION `x`, as its own, as one its window let go, as one it may have run or as the one a chat went on in (`wentOn`, row B-560b) → true | false | null: they are not whole in memory yet (the ask
 *  starts the load). MEMORY ALONE, for a look at a terminal's program; a single record that could not be read says nothing here: a conversation that began a moment ago is told by the head of its own file */
function keptHolds(x) {
  for (const e of keptStopped.values()) {
    const m = (e && e.meta) || {}, n = m.nobody || {};
    if ([e && e.id, m.claudeSessionId, m.backendSessionId, m.begunId, m.wentOn && m.wentOn.id, n.was, n.named, ...(Array.isArray(m.letGoThreads) ? m.letGoThreads : [])].includes(x)) return true;
  }
  if (!keptWhole) { loadKept(); return null; }
  return false;
}
/** row B-333c (主开发 r19514): THE CONVERSATION IS DELETED (`key`: <program>:<id>): the record kept of it as stopped goes, with its name, its folder and what it had made → was there one */
async function forgetKept(key) {
  await loadKept();
  const e = keptStopped.get(String(key || '')); if (!e) return false;
  keptStopped.delete(String(key));
  await new Promise((r) => unlinkKept(e.sockFile, keptFile(e.sockFile), r));
  return true;
}
async function keptRecordOf(key) {
  await loadKept();
  const e = keptStopped.get(String(key || ''));
  return e ? { sockFile: e.sockFile, meta: e.meta, id: e.id } : null;
}
/** …WHERE ITS LAST RUN WORKED, from MEMORY ALONE (row B-11fa: a judge that waits for nothing): the last end this hub saw since its own start (conversation-ops `endedPlaceOf`: every one, whatever machine it
 *  was on), `sure`: no later run of it on this hub's roads ended; else the record kept of it, which says nothing of a run after it (one that ends by itself on a paired machine keeps none).
 *  `stoppedAt`, `ranAt` = when that run ended, and the latest moment at which it surely was (lastRanOf).
 *  `closedAt` = when the end of another run was written on that record: the hub's list of conversations is asked to be as new as that.
 *  → { cwd, hostId, stoppedAt, ranAt, closedAt?, sure? } | null: none is kept | { unread: true }: the earlier boots' records are not in memory yet, and none is there under this key (the ask starts that read, nothing awaited) */
const SAME_END_MS = 60000;   // a record is written, and dated, within this of the end it is of
function keptPlaceOf(key) {
  const e = keptStopped.get(String(key || '')), f = e ? require('./resume-line.js').keptFacts(e) : null, n = require('./conversation-ops.js').endedPlaceOf(activeSessions, key);
  const shut = f && e.meta.lastRan ? f.closedAt || 0 : 0;
  if (n && (!f || (f.stoppedAt || 0) <= n.at + SAME_END_MS)) return { cwd: n.cwd, hostId: n.hostId, stoppedAt: n.at, ranAt: n.at, ...(shut > n.at ? { closedAt: shut } : {}), sure: true };
  if (f) return { cwd: f.cwd, hostId: f.hostId, ...lastRanOf(e), ...(shut ? { closedAt: shut } : {}) };
  if (keptWhole) return null;
  if (!keptLoaded) loadKept();
  return { unread: true };
}
async function stoppedSessions() {
  await loadKept();
  const live = new Set(), typed = new Set(), { typedRun } = require('./conversation-ops.js'); // the conversations live sessions ADDRESS (addressableId: a pending fork addresses none — r2)
  for (const s of activeSessions.values()) { const id = pairedSession(s) ? null : addressableId(s); if (id) (typedRun.unproven(s) ? typed : live).add(`${(s && s.backend) || 'claude'}:${id}`); } // a paired machine's session addresses no copy of this machine's
  // …but once a typed run is known to have found it, by what its program has written (row B-eccc; consumeKeptOf: at a turn that ended well, of which a terminal shows none), its window stands in the old one's place (row B-1137), and the mark that another program may still run goes, on a paired machine too
  for (const s of [...activeSessions.values()]) if (typedRun.is(s) && !typedRun.unproven(s)) { windowStands(s); if (pairedSession(s)) await dropMayRunOf(s.backend, addressableId(s)); }
  const rows = [];
  for (const [k, e] of [...keptStopped]) {
    if (live.has(k) && e.meta && e.meta.stopReason === STOP_EXITED_AFTER_ERROR) continue;   // B-882d: its COUNT stays until a turn of the live run ends well (consumeKeptOf) — not listed while it runs
    if (live.has(k)) { keptStopped.delete(k); unlinkKept(e.sockFile, keptFile(e.sockFile)); continue; } // resumed: the live session is the record now
    if (typed.has(k)) continue;   // row B-eccc: …not yet, where a typed flag names it and nothing says that its program found it: not listed while that one runs, and there again if it ends so
    const m = e.meta, own = CALLED.ownIn(m);   // (the person's own name stands in their own state: the page lays it over the row)
    rows.push({ backend: m.backend || 'claude', sessionId: e.id, backendSessionId: e.id, cwd: m.cwd || '', name: own.name, mode: m.mode || 'terminal', status: 'stopped',
      startedAt: m.stoppedAt || m.createdAt || 0, stoppedAt: m.stoppedAt || null, stopReason: m.stopReason || STOP_DEAD_SOCKET, accountId: m.accountId || (accountBoundOf(m.backend) ? 'subscription' : null), kept: e.sockFile,
      ...(m.endedBy && typeof m.endedBy === 'object' ? { endedBy: m.endedBy } : {}), // lane end-obeys-verdict: who ended it on purpose
      ...(m.stopReason === STOP_EXITED_AFTER_ERROR && m.afterError && typeof m.afterError === 'object' ? { afterError: { count: Number.isInteger(m.afterError.count) ? m.afterError.count : null, started: Number(m.afterError.startedAt) > 0, error: String(m.afterError.error || '').slice(0, 300) } } : {}), // B-882d r7701 (3): the row's sentence, from the record
      ...(m.mayRun && typeof m.mayRun === 'object' ? { mayRun: m.mayRun } : {}), // B-0bd4 U2: the may-run mark (pid, why, machine)
      ...(m.stopReason === STOP_EXITED_BY_ITSELF && m.byItself && typeof m.byItself === 'object' ? { byItself: require('../exit-facts.js').byItselfRead(m.byItself) } : {}), // B-882d's wider gap: HOW it ended by itself, read (its code, its signal, or «not known»; when)
      ...(m.host ? { host: m.host } : {}), // its MACHINE: a paired machine's conversation is never listed as a local row (a resume goes there)
      ...(Array.isArray(m.namesGiven) && m.namesGiven.length ? { namesGiven: m.namesGiven } : {}),   // …the names a person gave it once: no title of its program's (src/session-name.js rowTitle)
      ...(own.explicit && own.name ? { nameExplicit: true, webuiName: own.name } : {}), // THE NAME LADDER: a GIVEN name is rung ② (src/session-name.js); a default is not
      ...(k.startsWith('sock:') ? { forkPending: true } : {}) }); // a pending fork's copy: kept and listed here, but `id` is its PARENT's — no sidebar row (routes/sessions)
  }
  return rows;
}
/** B-a5a4 (2) — A RESUME THAT RAN CONSUMES ITS COPY AT ONCE: a live session that addresses a kept copy's conversation ended a turn
 *  WELL (server.js's ONE turn-end entry — claude `result`, codex `task_complete`, ACP `prompt_end` — every chat harness's stdout
 *  consumer) ⇒ the live session is the record, and its copy goes now, not at the next /api/sessions sweep. A resume that ran and
 *  ended with no page asking in between left the copy: a «its process ended while the server was down» row with the old time, and
 *  the old account its next resume went to. Never at registration, never on a turn that FAILED (`turnRan`): r1 of B-a5a4 consumed at
 *  registration and lost a failed resume's copy. A pending fork addresses nothing (addressableId), so it consumes nothing.
 *  `rec` = the turn-end record the entry was handed (claude's `result`, codex's `task_complete`, ACP's `prompt_end`). → the consumed
 *  sockFile | null */
async function consumeKeptOf(session, rec = null) {
  if (!turnRan(rec, session)) return null;
  const { typedRun } = require('./conversation-ops.js'), typed = typedRun.is(session); typedRun.found(session); if (typed) windowStands(session);   // row B-eccc: a flag typed into the extra arguments began it, and its program has that conversation: it stands in the old window's place from here on, if no look has seen it proven before
  if (typed && pairedSession(session)) await dropMayRunOf(session.backend, addressableId(session));   // …so the mark that another program may still run goes, as at the look of a pressed Resume
  if (pairedSession(session)) return null;   // a kept copy is THIS machine's socket; the address names no machine
  const id = session ? addressableId(session) : null;
  if (!id) return null;
  await loadKept();
  const k = `${session.backend || 'claude'}:${id}`, e = keptStopped.get(k);
  if (!e) return null;
  keptStopped.delete(k);
  await new Promise((r) => unlinkKept(e.sockFile, keptFile(e.sockFile), r));   // forgotten here; a refused unlink is said
  return e.sockFile;
}
// THE FACTS LINE (the boot trace's notes, ⚙ Diagnostics): what the dead sockets of a restore / a re-probe pass became —
// said once the pass's kept copies were looked for (r2: a copy its harness then answered «no transcript» for is said
// DELETED, one a newer stop of its conversation replaced is said SUPERSEDED — never «kept» for a copy that is gone).
const deadTally = { kept: [], deleted: [], superseded: [], settles: [], at: 0 };
function sayDead(when = '') {
  const { kept, deleted, superseded, settles } = deadTally;
  deadTally.kept = []; deadTally.deleted = []; deadTally.superseded = []; deadTally.settles = []; deadTally.at = 0;
  if (!kept.length && !deleted.length && !superseded.length) return;
  const named = (l) => l.slice(0, 3).join(', ') + (l.length > 3 ? `, +${l.length - 3}` : '');
  const p = Promise.all(settles).then((answers) => {
    const gone = new Set(answers.filter(Boolean));
    const k = kept.filter((s) => !gone.has(s)), d = [...deleted, ...kept.filter((s) => gone.has(s))];
    say(`dead sockets${when}: ${k.length} stopped${k.length ? ` (kept: ${named(k)})` : ''}, ${d.length} deleted${d.length ? ` (nothing to resume: ${named(d)})` : ''}`
      + (superseded.length ? `, ${superseded.length} superseded (by a newer copy of the same conversation: ${named(superseded)})` : ''));
  });
  settling.add(p); p.finally(() => settling.delete(p));
}
/** The one question a kept meta leaves: does its conversation have a transcript here? Its harness descriptor's own
 *  `store.locate(id, cwd)`, run in the transcript worker (adapters/codex.js transcriptWorkerCall, op `locate`, 20 s bound);
 *  `false` deletes the stopped meta, `true` / no answer (the pool down, past its bound) keeps it — never deleted on a guess. */
const settling = new Set();
function settleStopped(sockFile, file, meta, id) {
  const p = locateOrDrop(sockFile, file, meta, id);
  settling.add(p); p.finally(() => settling.delete(p));
  deadTally.settles.push(p.then((r) => (r === false ? sockFile : null), () => null)); // the facts line's answer for this copy
}
/** The kept copy's transcript question itself (settleStopped's, the re-attach ladder's, and a later boot's): → found (true / null) or false
 *  (no transcript: the copy and its file are gone). The folder is looked at BEFORE the question and again behind a «no»: a home that comes up
 *  in between answers for itself, and one that goes away in between is no proof. */
function locateOrDrop(sockFile, file, meta, id) {
  return (async () => {
    const k = keptKey(sockFile, meta, id), was = keptStopped.get(k);
    if (!(await transcriptRootRead(meta.backend))) return null;
    let found = null;
    try { found = await require('../adapters/codex.js').transcriptWorkerCall('locate', { backend: meta.backend || 'claude', id, cwd: meta.cwd || '' }, () => null); } catch { found = null; }
    if (found !== false) return found;
    if (!(await transcriptRootRead(meta.backend, { behind: true }))) return null;
    if (keepsUnsettled.get(sockFile) === 'pending') return null;   // that socket's session ends just now: its record is on its way to the disk
    const now = keptStopped.get(k);
    if (now && now !== was && now.sockFile === sockFile) return null;   // that socket's record was kept anew meanwhile: this «no» is not about it
    if (now?.sockFile === sockFile) keptStopped.delete(k);
    await new Promise((r) => unlinkKept(sockFile, file, r));
    console.log(`    ↳ ${sockFile}: no transcript — its stopped meta deleted`);
    return false;
  })();
}
// r6510 THE RE-ATTACH LADDER's TWO PARTS — src/server/session-stdout.js asks them at RUN time (provided below through
// conversation-ops: no line of server.js). Both are this restore's own, unchanged: the questions go through the hub's starter
// (after the listen — B-323e's remainder) and the record is the boot's dead-socket record, written the boot's way.
/** Is the socket's master alive NOW? The restore's two rungs (ownedP: fuser, then pgrep -f — never one of this hub's own attach
 *  clients) → true (owned) / false (nobody: both tools' own clean «none») / null (NO answer — never «gone»). */
async function socketOwnedNow(socketPath) {
  const own = new Set([...activeSessions.values()].map((s) => s && s.pty && s.pty.pid).filter(Boolean));
  // BOTH rungs must ANSWER for a «nobody» here (r6510 (c)) — ownedP's own rule since r10889 (T1): a fuser with no answer is no answer, its
  // second rung never asked; the ladder ENDS a session on this answer
  return ownedP(socketPath, true, () => { }, own, starterP);
}
/** The ladder's END (r6510 (1)): the session the hub found gone is recorded STOPPED as the boot's dead-socket road records it —
 *  `<sock>.json.stopped` (its name, account, groups: the whole record), kept in the stopped list (keepStopped) and asked of its
 *  transcript off the loop (locateOrDrop; a paired machine's is kept unasked) — with ITS OWN reason (STOP_PROCESS_GONE) and NONE of the boot's removals: the socket file
 *  and the live record are left as they are (the next boot's own dead-socket road settles them). An unread record is kept as it is;
 *  a record that names no conversation (a shell) keeps nothing (as the boot's road, which keeps none for it). Called AFTER the
 *  session left the live list (the stopped list's live check reads that list). Starts nothing. → {kept, why?} */
function keepGoneStopped({ id, session } = {}) {
  const sockFile = session && session.sockName;
  let dm = null; try { dm = sockFile ? readSessionMeta(sockFile) : null; } catch { dm = null; }
  if (id) restoredSidecars.delete(id);
  if (!dm) { console.log(`[boot-restore] ${sockFile || id}: its process is gone — no record to keep as stopped`); return { kept: false, why: 'no-record' }; }
  if (require('./session-meta-verdict.js').isUnread(dm)) { console.log(`[boot-restore] ${sockFile}: its process is gone — its record could not be read: kept as it is (nothing written over)`); return { kept: false, why: 'unread' }; }
  const cid = resumeIdOf(dm);
  if (!cid) { console.log(`[boot-restore] ${sockFile}: its process is gone — it names no conversation: nothing to keep as stopped`); return { kept: false, why: 'no-conversation' }; }
  const file = keptFile(sockFile);
  const kept = { ...forkFactsKeptOf(dm), status: 'stopped', stoppedAt: Date.now(), stopReason: STOP_PROCESS_GONE };   // r13787 (1): the builder's minter answer, as the boot's road
  try { keepCopy(file, { whole: kept, memoryFirst: true }, (why) => console.warn(`[boot-restore] ${sockFile}: its stopped copy is not written yet (${why}) — the store writer retries it`)); }
  catch (e) { console.warn(`[boot-restore] ${sockFile}: its stopped copy could not be written (${keptWhy(e)})`); return { kept: false, why: 'write' }; }
  keepStopped(sockFile, kept, cid);
  // another machine's record is never asked here, as at a later start (loadKept): this machine's folders cannot hold its transcript
  if (!kept.host) { const p = locateOrDrop(sockFile, file, kept, cid); settling.add(p); p.finally(() => settling.delete(p)); }   // never the boot's tally (deadTally): no pass of the boot
  console.log(`[boot-restore] ${sockFile}: its process is gone (the re-attach ladder's end) — recorded as stopped (${dm.backend || 'claude'} ${cid.slice(0, 8)}…); its socket file and its record are left as they are, nothing is started`);
  return { kept: true };
}
require('./conversation-ops.js').provide({ socketOwnedNow, keepGoneStopped });
// 主开发 r15027 (src/stated-picks.js): what a conversation still owes of its stated picks, or that they landed, into its record — a PATCH, its
// read off the loop
require('./conversation-ops.js').provide({ keepPicks: (s, picks) => {
  if (s && s.orphan) { orphanSays(s, { picks, ...(s._savedAtStart ? { savedAtStart: s._savedAtStart } : {}) }); return; }   // row B-89ee: a paired run found dead at this start
  if (!s || !s.sockName) return;
  if (patchSessionMeta) patchSessionMeta(s.sockName, { picks, ...(s._savedAtStart ? { savedAtStart: s._savedAtStart } : {}) }, { owner: s._webuiId || null, durable: true }).catch(() => { });
} });
// row B-604a (src/server/start-ticks.js): …and what was ticked for its conversation and is owed still, or null, with what is the window's own of it (`here`; not said: as it stands) → a promise: true once that is on disk
require('./conversation-ops.js').provide({ keepTicked: (s, ticked, id, here) => {
  const facts = { ticked, ...(here === undefined ? {} : { ticksHere: here }) };
  if (s && s.orphan) return orphanSays(s, facts);   // (a paired machine's run found dead at this start: its record on the disk)
  return s && s.sockName && patchSessionMeta ? patchSessionMeta(s.sockName, facts, { owner: id || s._webuiId || null, durable: true }) : Promise.resolve(true);
} });
/** A stale duplicate of a conversation another socket owns — B-b2d3 step 2 (主开发 r5028 / r5032, lane nl-starts): NOTHING IS SIGNALLED BY
 *  A PATTERN, AND THE SOCKET LEAVES LAST (L1, L2). The release SIGTERMed every pid a `pgrep -f <socket path>` named (the hub's own attach,
 *  a person's own `dtach -a`, any tool naming the path) and removed the socket before its answer. Now, in this order:
 *   (a) its HELD programs: the socket's own master — `fuser <that socket>`, the kernel's answer for THAT one file (its listener; an
 *       attach to it is not in that answer) — signalled ONLY when it is the master THIS SESSION started (主开发 r5523): the PARENT of
 *       the session's own wrapper, read while that wrapper reads `same` by its recorded birth, the master's birth read then; ANY OTHER
 *       listed holder (another hub's master on a shared sockets folder, a descendant holding a listener left open across exec, the
 *       master of a wrapper with no birth or an unread parent) LEAVES everything, said with its number and name — and its wrapper, by
 *       the side file's pid + pidStart where the wrapper keeps one (a number with no birth is never signalled); the hub's own attach of
 *       an adopted loser by its own pty handle;
 *   (b) SIGTERM each still proven that very process (proc-identity signalIdentity reads its birth again right before the signal) — the
 *       WRAPPER first, the master only once the wrapper is gone (a dtach master removes its own socket as it ends);
 *   (c) the kernel's word that each is gone (a recycled birth, a zombie, or ENOENT — a read that failed proves nothing), waited for at
 *       most RETIRE_WAIT_MS; a wrapper's number with no birth is watched for its end, never signalled;
 *   (d) ONLY THEN the socket, the wrapper's files and the meta (today's order).
 *  A program still there past the bound, or holders that cannot be read or proven (no /proc), LEAVE EVERYTHING AS IT IS — said once, no
 *  second, stronger signal on this road; the next start judges again. → Promise<{ retired, why? }> */
const RETIRE_WAIT_MS = Number(retireWaitMs) > 0 ? Number(retireWaitMs) : 5000;
const RETIRE_POLL_MS = Math.min(100, Math.max(10, Math.round(RETIRE_WAIT_MS / 20)));   // 100 ms in the hub (its 5 s bound); a suite's shorter bound reads the kernel more often
const retireSaid = new Set();
/** …the box of the retired run `id` goes on in that of the run that stands for its conversation: at the hub's start that one may not be listed yet, so it is looked for again: each second for a
 *  minute, then each minute for an hour; then it is said that the words stay where they are */
function boxGoesOver(putback, id, backend, conv, tries = 120) {
  const { addressableId } = require('../claude-lock-capture.js');
  for (const [sid, s] of activeSessions) if (sid !== id && s && s.mode === 'chat' && !s._ending && !s._endState && (s.backend || 'claude') === (backend || 'claude') && addressableId(s) === conv) { putback.goesOn(sid, id, { shown: true }); return; }
  if (tries > 0) setTimeout(() => boxGoesOver(putback, id, backend, conv, tries - 1), tries > 60 ? 1000 : 60000).unref?.();
  else console.warn(`[draft] ${id}: no run of its conversation is listed an hour after it was retired: what stood in its box stays there`);
}
async function retireDuplicate(sockFile, socketPath, id, claudeSessionId, run = runChildP, adopted = null, recheck = false, onUnadopt = null, card = null, backend = 'claude') {   // card: the card's words for ⚙ Diagnostics (its reader's find: a socket file name is no card a person can find)   // recheck: a LOCAL member's program read again; onUnadopt: the re-probe's unadopt of `adopted`, run only once every check passed   // run: the re-probe hands its starter's runner; adopted: the re-probe's own (already unadopted) session of it
  console.log(`  ⤫ Duplicate of ${claudeSessionId} — retiring stale ${sockFile}`);
  let touched = false;   // set at the first touch: after it, a leave on the re-probe's road has no card left to keep
  const leave = (why) => {
    if (!retireSaid.has(sockFile)) {
      retireSaid.add(sockFile);
      const line = `${sockFile}: not retired — ${why}; the socket and its files left as they are (no stronger signal on this road; the next start judges again)`;
      console.warn(`[boot-restore] ${line}`);
      // said once — in ⚙ Diagnostics too, by the card's words (its reader's find); a leave AFTER the first touch says the card is gone and what stays
      const head = card ? `${card} (${sockFile}): not retired — ${why}` : `${sockFile}: not retired — ${why}`;
      const words = touched && adopted
        ? `${head}; its card is already gone (its program was proven ended before the first touch); the socket and what still holds it stay until the next start judges again`
        : card ? `${head}; nothing more is done to it on this road, the next start judges again` : line;
      try { note(words); } catch { }
    }
    return { retired: false, why };
  };
  // (c) the kernel's word, waited for at most the bound — a number with no birth is WATCHED (proved gone), never signalled
  const waitGone = async (held, watched = []) => {
    const left = async () => { const out = []; for (const h of held) if (!(await heldGone(h.ident))) out.push(h.what); for (const w of watched) if (!(await procGone(w.pid))) out.push(w.what); return out; };
    let l = await left();
    for (const t0 = Date.now(); l.length && Date.now() - t0 < RETIRE_WAIT_MS;) { await new Promise((r) => setTimeout(r, RETIRE_POLL_MS)); l = await left(); }
    return l;
  };
  try {
    if (!PIB.hasProc()) return leave('no /proc here: its programs cannot be proven');
    // (a) its held records: the wrapper (pid + birth where it keeps one; else its number, to watch) and the socket's own master. A record
    // that is not there names no wrapper; one that cannot be read or parsed (EMFILE, a torn write) LEAVES everything (its reader's find)
    let w = null;
    try { w = JSON.parse(await fs.promises.readFile(path.join(BUFFERS_DIR, id + '.json'), 'utf-8')); }
    catch (e) { if (!(e && e.code === 'ENOENT')) return leave(`its record could not be read (${(e && (e.code || e.name)) || 'unreadable'})`); }
    const wrapper = [], watched = [];
    let own = null;   // the master THIS SESSION started — its wrapper's parent, proven below; no proof = no master signalled
    if (w && Number(w.pid) > 1 && Number(w.pid) !== process.pid) {
      if (typeof w.pidStart === 'string' && w.pidStart) {
        const v = PIB.tokenVerdict(Number(w.pid), w.pidStart, typeof w.pidBoot === 'string' ? w.pidBoot : '');
        if (v === 'same') {
          wrapper.push({ what: `its wrapper (pid ${w.pid})`, ident: PIB.identityFromToken(Number(w.pid), w.pidStart, w.pidBoot) });
          // THE MASTER THIS SESSION STARTED (主开发 r5523 — the kill law has no «usually»): a dtach master forks its program, so this
          // session's master is its wrapper's PARENT — read while that wrapper reads `same` by its recorded birth (judged again after the
          // read, so the parent is that very process's); the master's own birth read at that moment, judged again at the signal
          const pp = PIB.ppidOf(Number(w.pid));
          if (pp > 1 && pp !== process.pid && PIB.tokenVerdict(Number(w.pid), w.pidStart, typeof w.pidBoot === 'string' ? w.pidBoot : '') === 'same') own = PIB.identityOf(pp);
        }
        // its round's find: a birth that is not `same` proves the wrapper ENDED only as programOf reads it — recycled, a zombie, or the
        // kernel's ENOENT; any other answer (a failed read, unknown) LEAVES everything
        else if (!(v === 'pid-recycled' || v === 'zombie' || (v === 'gone' && (await procGone(Number(w.pid)))))) return leave(`its wrapper (pid ${w.pid}) is neither proven its own nor proven ended (${v})`);
      }
      else watched.push({ what: `its wrapper (pid ${w.pid}, a number with no birth)`, pid: Number(w.pid) });
    }
    const f = await run('fuser', [socketPath], 2000);
    const masters = [];
    if (f && f.code === 0) {
      for (const t of String(f.out).match(/\d+/g) || []) {
        const pid = Number(t); if (!(pid > 1) || pid === process.pid || wrapper.some((x) => x.ident.pid === pid)) continue;
        // ONLY THE MASTER THIS SESSION STARTED is signalled; any other holder still there is NOT — everything is left, said by its number and name
        if (own && pid === own.pid) { masters.push({ what: `its socket's master (pid ${pid})`, ident: own }); continue; }
        if (await procGone(pid)) continue;
        return leave(`its socket is also held by pid ${pid} (${await commOf(pid)}), which this hub cannot prove it started (only the parent of this session's own wrapper is) — nothing signalled`);
      }
    } else if (f && f.code === 1) {
      // exit 1 with nothing SAID = nobody holds it (runChild's `stderr` is the program's own; its `err` falls back to «Command failed»);
      // exit 1 WITH words (it could not stat or see the file) is nobody only when the socket is gone by the kernel's word — a master
      // removes its own socket as it ends — else no answer: LEFT (its reader's finds)
      const said = String(typeof f.stderr === 'string' ? f.stderr : f.err || '').trim();
      if (said && !(await pathGone(socketPath))) return leave(`who holds its socket was not answered (1: ${said.split('\n')[0].replace(socketPath, path.basename(socketPath)).slice(0, 160)})`);
    } else return leave(`who holds its socket was not answered (${f ? f.code : 'no answer'})`);
    // (b0) A WRAPPER WITH NO BIRTH (an older record) is never signalled: it is WAITED FOR first, before anything of the session is touched
    // (its CLI is proven ended; a local wrapper ends right after its child) — bounded like every wait here, off the loop; past the bound
    // NOTHING is signalled or ended, the card kept: left, said once (its reader's find: the unadopt used to come before this wait)
    let left = await waitGone([], watched);
    if (left.length) return leave(`${left.join(', ')} still there ${RETIRE_WAIT_MS / 1000} s after its program ended — nothing signalled`);
    // (b1) THE DECISION READ AGAIN, right before the first touch (its reader's finds: after the fuser question and the watched wait, so a
    // restart landing there is seen): a LOCAL member's program (programOf — a child ended beside a wrapper that has a living child reads
    // unknown) no longer proven ended ⇒ LEFT, nothing of it touched, its card kept
    if (recheck) { const p = await programOf(id, socketPath); if (p !== 'dead') return leave(`its program is no longer proven ended at the retire (${p})`); }
    touched = true;   // THE FIRST TOUCH: from here a leave keeps no card (its program proven ended just above)
    if (adopted) {   // the hub's own attach of it: its session unadopted FIRST (the re-probe hands that step in), then ended by its own handle
      if (onUnadopt) { try { onUnadopt(); } catch { } }
      if (adopted.pty) { try { adopted.pty.kill(); } catch { } }
    }
    // (b) THE WRAPPER FIRST, the master after it is gone: a dtach master removes its own socket as it ends (its reader's find), so a
    // wrapper that outlives the bound must leave the master, and so the socket, as they are
    for (const h of wrapper) PIB.signalIdentity(h.ident, 'SIGTERM', { what: h.what });
    left = await waitGone(wrapper);
    if (left.length) return leave(`${left.join(', ')} still there ${RETIRE_WAIT_MS / 1000} s after its signal`);
    for (const h of masters) PIB.signalIdentity(h.ident, 'SIGTERM', { what: h.what });
    left = await waitGone(masters);
    if (left.length) return leave(`${left.join(', ')} still there ${RETIRE_WAIT_MS / 1000} s after its signal`);
    // (d) only now the socket, the wrapper's files and the meta — and first what waited with it goes into its box, and that box on to the run that stands for the conversation (B-b79a, B-cf46)
    const PB = require('./queue-putback.js'), putback = PB.create({ getSyncStore, activeSessions });
    putback.atEnd({ backend }, id, await PB.leftOnFile(BUFFERS_DIR, id), claudeSessionId);
    boxGoesOver(putback, id, backend, claudeSessionId);
    try { fs.unlinkSync(socketPath); } catch {}
    require('./wrapper-files.js').removeWrapperFiles(BUFFERS_DIR, id); // THE ONE LIST (lane human-cli r5): round 4 left this path's .receipts to the 7-day sweep
    deleteSessionMeta(sockFile);
    return { retired: true };
  } catch (e) { return leave(`its retire failed: ${(e && e.message) || e}`); }
}

// THE RE-PROBE (B-92a4): restoreSessions adopts a socket with no answer ALIVE — never retired, never dedup-killed, never
// marked stopped on a non-answer; its card is an ordinary card. After listen, off the loop, the SAME questions are asked
// again — through the hub's starter (starterP, B-323e's remainder): 10 s, then 30 / 60 / 120 / 120 s (≤ 5 tries). alive ⇒ the mark clears; dead ⇒
// retireDeadSocket and the adopted session goes; a duplicate's conversation answered ⇒ the same dedup, its loser
// retireDuplicate'd; no answer after the tries ⇒ it stays alive, said in ⚙ Diagnostics (the boot trace) — never a kill.
const REPROBE_MS = [10000, 30000, 60000, 120000, 120000];
const pendingProbes = new Map(); // sockFile → { id, session, socketPath, q: Set('alive' | 'dedup') }
const pendingGroups = new Map(); // dedup key → every member sockFile of an undecided duplicate set
let reprobeTries = 0, reprobeTimer = null, reprobing = null, overSaid = false;
const say = (line) => { console.log(`[boot-restore] ${line}`); try { note(line); } catch { } };
// 主开发 r13238 (3), lane lg-providers: A SESSION THE RESTORE LETS GO (unadopt; the late register's listing) leaves the live map with
// no «exited» — a Codex load still standing on it ends HERE too: the fact cleared, the page told (a word that is not «loading» takes its
// line and says nothing), the frames that load held given back now (src/server/conversation-deliver.js noteLoadGone)
const loadLeaves = (s, id) => {
  if (!s) return;
  if (s._resumeLoad) { s._resumeLoad = null; try { broadcastToSession(s, id, { type: 'resume-loading', sessionId: id, state: 'none' }); } catch { } }
  try { deliverRef?.noteLoadGone?.(s); } catch { }
};
const unadopt = (id, s, { dead = false } = {}) => {   // dead: its program was found gone (else: a second card of a conversation that lives on)
  if (activeSessions.get(id) !== s) return;
  try { require('./window-standing.js').current().ended(id, s, { mayReturn: true }); } catch { }   // row B-0848: a conversation it was not proven to have left is let go first (row B-8656: its record stands, and says whose its browser is, till it is listed again or found dead)
  try { require('./journal-head.js').endLife(s); } catch { }   // B-54e3 round 395 R7: its kept head's life ends with it (the stop walks live conversations alone)
  require('./turn-log.js').gone(s, { itself: dead });
  try { exitProxyRef.onSessionEnd?.(s, id); } catch { } // its exit pairs + waiting asks end with it (the exit path's rule)
  activeSessions.delete(id); restoredSidecars.delete(id); broadcastActiveSessions();
  loadLeaves(s, id);
};
function armReprobe() {
  if (reprobeTimer || reprobing || !pendingProbes.size || (reprobeTries >= REPROBE_MS.length && ![...pendingProbes.values()].some((p) => p.held))) return;   // `held`: found ended while the data drive hangs — asked until it answers
  reprobeTimer = setTimeout(() => { reprobeTimer = null; reprobePending().catch((e) => console.warn('[boot-restore] re-probe failed:', e.message)); }, REPROBE_MS[Math.min(reprobeTries, REPROBE_MS.length - 1)]);
  if (reprobeTimer.unref) reprobeTimer.unref();
}
/** One pass of the ladder (the timer's, or a caller's now — it takes the scheduled one's place; one pass at a time). */
function reprobePending(onlyKeys = null) {   // onlyKeys: the boot's deferred pairs — their groups only, no try of the ladder
  if (reprobing) return reprobing;
  clearTimeout(reprobeTimer); reprobeTimer = null;
  reprobing = reprobePass(onlyKeys).finally(() => { reprobing = null; armReprobe(); });
  return reprobing;
}
async function reprobePass(onlyKeys = null) {
  if (!pendingProbes.size) return { tries: reprobeTries, alive: [], dead: [], duplicate: [], open: [] };
  if (!onlyKeys) reprobeTries++;
  const tally = { tries: reprobeTries, alive: [], dead: [], duplicate: [], open: [] };
  if (!onlyKeys) {   // 1. the sockets' own questions — a groups-only pass (the boot's deferred pairs) asks none
  const own = new Set([...activeSessions.values()].map((s) => s && s.pty && s.pty.pid).filter(Boolean));
  const asks = [];
  let factsCut = false;   // r7934 (1): once a dead run's read was cut in THIS pass, no new read starts in it (the others stay waiting — a hung data/ is the whole folder's)
  for (const [sockFile, p] of [...pendingProbes]) { // 1. is the socket alive — four at a time, like the boot's probes
    if (activeSessions.get(p.id) !== p.session) { pendingProbes.delete(sockFile); continue; } // ended or replaced meanwhile (a Terminate): nothing left to settle
    p.held = false;   // this ask says anew whether the data drive holds it: a probe with no answer is no word of the drive
    if (p.q.has('alive')) asks.push(async () => {
      const v = await ownedP(p.socketPath, true, () => { }, own, starterP, { missingFirst: true });   // r10987: a first rung not there lets the second rung answer
      if (v === true) p.q.delete('alive');
      else if (v === false && activeSessions.get(p.id) === p.session) { if (factsCut && !factsInFlight.has(p.wid)) { p.cut = true; p.held = driveHangs(); return; } const f = await deadFactsWithin(p.wid); if (f === null) { factsCut = true; p.cut = true; p.held = driveHangs(); if (!factsCutSaid.has(sockFile)) { factsCutSaid.add(sockFile); say(`${sockFile}: its run's own wrapper file did not answer within ${DEAD_FACTS_BOUND_MS / 1000} s — it stays waiting (asked again at the next try; never retired on a read that did not answer)`); } return; } p.cut = false; const rk = await runKeptWithin(sockFile); if (activeSessions.get(p.id) !== p.session) return; p.held = retireDeadSocket(sockFile, p.socketPath, f, rk) === 'waits'; if (p.held) return; unadopt(p.id, p.session, { dead: true }); pendingProbes.delete(sockFile); tally.dead.push(sockFile); }
    });
  }
  const drain = async () => { for (let a; (a = asks.shift());) { try { await a(); } catch { } } };
  await Promise.all([drain(), drain(), drain(), drain()]);
  }
  for (const [key, members] of [...pendingGroups]) { // 2. which duplicate wins — once every pending member's socket answered
    if (onlyKeys && !onlyKeys.has(key)) continue;
    const rows = members.map((sockFile) => { let m = null; try { m = readSessionMeta(sockFile); } catch { } return { sockFile, m, p: pendingProbes.get(sockFile) }; }).filter((r) => r.m && ownsItsId(r.m));
    if (rows.some((r) => r.p && r.p.q.has('alive'))) continue;
    let retire = new Set(), kept = [], undecided = false;
    if (rows.some((r) => r.m.host)) {   // L4: two local transports of ONE remote program — the release's rule (their transports' fuser), ended by L1 / L2 only
      const remote = new Map(); let known = true;
      for (const r of rows) { const v = await ownedP(path.join(SOCKETS_DIR, r.sockFile), false, undefined, undefined, starterP); if (v == null) known = false; remote.set(r.sockFile, v); }
      if (!known) continue;
      ({ retire } = dedupWebuiSockets(rows.map(({ sockFile, m }) => ({ sockFile, backend: m.backend || 'claude', host: m.host || 'local', claudeSessionId: m.claudeSessionId, createdAt: m.createdAt || 0, claudeAlive: !!remote.get(sockFile) }))));
    } else {   // L3: each member's program, read again
      const prog = await Promise.all(rows.map(async ({ sockFile, m }) => ({ sockFile, createdAt: m.createdAt || 0, name: m.name || '', backend: m.backend || 'claude', program: await programOf(m.webuiSessionId, path.join(SOCKETS_DIR, sockFile)) })));
      ({ retire, kept } = pairDecision(prog));
      undecided = kept.length > 1 && kept.some((x) => x.program === 'unknown');   // not proven: the kept ones asked again at the cadence; the proven dead ones go now
    }
    if (undecided) pendingGroups.set(key, kept.map((x) => x.sockFile));
    else pendingGroups.delete(key);
    if (kept.length > 1 && !pairsSaid.has(key)) { pairsSaid.add(key); say(pairWords(kept)); }   // kept as a pair (both alive, or one not proven): said once, never again
    const again = new Set();   // its reader's find: a member whose retire LEFT and is still a card is judged again (its pair said then)
    for (const r of rows) {   // ONE retire road for both (a decided pair's losers, an undecided pair's proven-dead members)
      if (!r.p) continue;
      if (!undecided) r.p.q.delete('dedup');
      if (retire.has(r.sockFile)) {
        pendingProbes.delete(r.sockFile);
        const done = await retireDuplicate(r.sockFile, r.p.socketPath, r.p.id, r.m.claudeSessionId, starterP, r.p.session, !r.m.host, () => unadopt(r.p.id, r.p.session), r.m.name ? `the card «${r.m.name}»` : `an unnamed ${r.m.backend || 'claude'} card`, r.m.backend);
        if (done && done.retired) tally.duplicate.push(r.sockFile);
        else if (activeSessions.get(r.p.id) === r.p.session) { r.p.q.add('dedup'); pendingProbes.set(r.sockFile, r.p); again.add(r.sockFile); }
      }
    }
    if (again.size) pendingGroups.set(key, [...new Set([...(pendingGroups.get(key) || kept.map((x) => x.sockFile)), ...again])]);
  }
  if (onlyKeys) { for (const [sockFile, p] of [...pendingProbes]) if (!p.q.size) pendingProbes.delete(sockFile); return tally; }   // the boot's own retire of its pairs' proven-ended members: no pass line, no try counted; what it answered leaves the list (its reader's find)
  for (const [sockFile, p] of [...pendingProbes]) { if (p.q.size) tally.open.push(sockFile); else { pendingProbes.delete(sockFile); tally.alive.push(sockFile); } }
  say(`re-probe ${reprobeTries <= REPROBE_MS.length ? `${reprobeTries}/${REPROBE_MS.length}` : `${reprobeTries}, past its ${REPROBE_MS.length} tries`}: ${tally.alive.length} alive, ${tally.dead.length} dead (retired), ${tally.duplicate.length} duplicate (retired), ${tally.open.length} still unanswered`);
  sayDead(` (re-probe ${reprobeTries})`); // the same road as the boot's: what its dead ones became
  // the ladder's end, said once: at its last try, or later, when the data drive no longer holds what it was going on for
  const goesOn = [...pendingProbes.values()].some((p) => p.held); if (goesOn) overSaid = false;
  if (tally.open.length && reprobeTries >= REPROBE_MS.length && !goesOn && !overSaid) { overSaid = true; say(`re-probe gave up after ${reprobeTries} tries: ${tally.open.map((s) => (pendingProbes.get(s) && pendingProbes.get(s).cut ? `${s} (found ended — its run's own file did not answer)` : s)).join(', ')} kept alive — a non-answer is never a kill`); }
  return tally;
}

// B-cd4b: THE SURVIVORS' ATTACHES IN BOUNDED BATCHES. Each attach starts a pty (a fork of the hub's whole memory) and wires its
// stream consumer: a hub restart with 80 survivors held its listen turn 527 ms in ONE synchronous pass (the B-cd4b measure, the
// first test machine). Every survivor is in the live set when restoreSessions returns (the listen callback's later steps and an
// attach read it); its ATTACH runs here — a small restore (one batch) at once, as it always was; a bigger one ATTACH_BATCH a
// turn, the FIRST in a turn after the registration's own (the round's follow: the registration and its first batch shared the
// listen turn — 275 ms at 80 survivors on the first test machine), each batch in a loop turn of its own (src/server/loop-turns.js:
// after a timers phase, one job a turn, the listen step's turns in the same queue — a batch never shares a turn with them; the
// sign-in page and every request answer between two batches, once the listen step's last turn has run).
// A SURVIVOR USED BEFORE ITS BATCH IS ATTACHED AT ONCE: the doors read `session.pty` and refused a pty-less one («not a live chat
// session» — the page's resent message, an agent's delivery: dropped), so each asks `session._attachPending()` first — the page's
// socket messages (src/ws-handler.js: its input, an interrupt, a resize, an attach) and every chat send
// (src/server/user-input.js send). A batch skips one attached that way, or one that ended or was replaced meanwhile. Every
// restore attach takes the LOCAL road (`restore: true`), as the one-pass restore did (it ran before the device link was up): a
// link that comes up mid-drain never sends the later survivors down the daemon road. An attach that throws (a refused fork) is
// said and STAYS PENDING: its next use attaches it, and so do retries 2, 10 and 30 s on — a throw no longer stops the others.
// Under a person's end none of the three roads attaches it (主开发 r15459).
// ATTACH_BATCH = 8: the measured attach is ~1.1 ms of JavaScript a survivor plus its fork (localAttach 88 ms over 80) — eight a
// turn stays an order of magnitude under the 250 ms boot law; the restore's own timing is said once, at the end.
const ATTACH_BATCH = 8, ATTACH_RETRY_MS = [2000, 10000, 30000];
const REGISTER_BATCH = 32;   // B-cd4b unit 3: survivors registered a turn (~42 ms at the first test machine's 1.3 ms a survivor)
const { turn: loopTurn } = require('./loop-turns.js');
function drainSurvivorAttaches(queue, { tRestore, tBuilt, regTurns = null }) {
  const total = queue.length;
  if (!total) return;
  let batches = 0, longest = 0, attachMs = 0, used = 0, caught = 0;
  const release = (entry) => { entry.done = true; if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; } if (entry[2]._attachPending === entry.pend) entry[2]._attachPending = null; };
  const look = (entry, wait) => { entry.timer = setTimeout(() => { entry.timer = null; attach(entry); }, wait); if (entry.timer.unref) entry.timer.unref(); };
  const attach = (entry, { use = false } = {}) => {
    const [id, socketPath, session] = entry;
    if (entry.done) return;
    if (activeSessions.get(id) !== session || session.pty) { release(entry); return; }   // ended or replaced, or attached by another road
    // 主开发 r15459: never under an end that is under way, nor on a row ENDED and not proven gone (the re-attach ladder's words, src/server/session-stdout.js
    // ladderNext): a retry armed before the person's Terminate opened an attach the end had not named. Looked at again meanwhile: an end that broke clears its marks
    if (session._ending || session._endState) { if (session._ending && !entry.timer) look(entry, ATTACH_RETRY_MS[Math.max(0, entry.tries - 1)]); return; }
    const cu = catchUpOf(session._restoreBuf);   // the SAME turn as the attach below (the round's law: one turn, as at the release)
    if (cu && cu.skipped && !session._restoreBuf.answers) console.warn(`[boot-restore] ${id}: what it wrote since the restore's read is not caught up — ${cu.skipped}`);   // B-54e3: an older wrapper's file, met half rewritten, is read again behind its answer — that gate says what it could not read
    // B-cd4b (the wrapper's hold): its fence reads on from where THIS catch-up's read ended (or the registration's, nothing written since)
    // (r1236: a catch-up that fed text reads on from ITS end, never the registration's — the lines it fed are never fed again)
    const rb0 = session._restoreBuf, fence = restoreFenceOf(rb0, cu) || restoreAnswerOf(rb0, cu);
    try {
      attachToDtach(id, socketPath, session, { restore: true, catchUp: cu && cu.text ? cu : null, fence });
      release(entry);
      require('./press-road.js').askedAgain(session, id);   // …and it comes to its end, behind what was caught up
      if (!session.host || session._goal) goalLook(session, id);
      askRuns(session, id); asksLook(session, id);
      session._restoreBuf = null; session._attachFailed = null;
      if (cu && cu.text) caught++;
      if (use) used++;
    } catch (e) {
      const why = String((e && e.message) || e).slice(0, 200);
      session._attachFailed = why;   // the next chat send says it in these words (src/server/user-input.js), never «not a live chat session»
      // ONE retry chain (round wed0m8jzl): a failed USE never arms a second beside the one already armed
      if (entry.timer) { console.warn(`[boot-restore] ${id}: the attach failed (${why}) — it stays pending: its next use attaches it, and its retry is armed already`); return; }
      const wait = ATTACH_RETRY_MS[entry.tries];
      console.warn(`[boot-restore] ${id}: the attach failed (${why}) — it stays pending: its next use attaches it${wait ? `, or a retry in ${wait / 1000} s` : ' (its retries are spent)'}`);
      if (wait) { entry.tries++; look(entry, wait); return; }
      // the retries spent: the PERSON is told at the conversation (the card road a dead bridge's catch-up already has) — ONCE
      if (entry.carded) return;
      entry.carded = true;
      try { require('../normalizers').feedPeerCard(session, { fromName: 'VibeSpace', kind: 'notification', text: `This conversation could not be reconnected after the restart (${why}). It keeps running; sending a message tries again.` }); } catch { }
    }
  };
  for (const entry of queue) { entry.tries = 0; entry.done = false; entry.timer = null; entry.carded = false; entry.pend = () => attach(entry, { use: true }); entry[2]._attachPending = entry.pend; }
  const one = () => {
    const t0 = performance.now();
    for (const entry of queue.splice(0, ATTACH_BATCH)) attach(entry);
    const ms = performance.now() - t0; batches++; attachMs += ms; if (ms > longest) longest = ms;
    if (queue.length) { loopTurn(one); return; }
    console.log(`[boot-restore] ${total} survivor(s): registered in ${Math.round(tBuilt - tRestore)} ms; attached in ${batches} batch(es) of ≤ ${ATTACH_BATCH} (${Math.round(attachMs)} ms, the longest batch ${Math.round(longest)} ms)${used ? `; ${used} attached at their first use` : ''}${caught ? `; ${caught} caught up what they wrote since the read` : ''}${regTurns && regTurns.n > 1 ? `; registered in ${regTurns.n} turns of ≤ ${REGISTER_BATCH} (the longest ${Math.round(regTurns.longest)} ms)` : ''}${bootMetaReadsOnLoop ? `; ${bootMetaReadsOnLoop} record(s) read on the loop (none in hand)` : ''}`);
  };
  if (total <= ATTACH_BATCH) one(); else loopTurn(one);   // the round's follow: a big restore's first batch leaves the registration's turn
}

/** B-5a4d (lane bl-keys-misc, the row's pipe-session item): THE WRAPPER's READ AT A RESTORE — ONE implementation for both local
 *  roads (a dtach survivor; a daemon pipe session re-opened by a daemon that attaches at its file's end): the sidecar's facts and
 *  the history file, read ONCE, with where the read ENDS (the attach catches up from it, behind the fence a journaled wrapper
 *  answers). The transport is a parameter: a dtach survivor names its socket (its master's argv finds files moved elsewhere), a
 *  pipe session none. A fresh call a survivor: nothing of one survivor's read reaches the next. → the facts, by the restore's names */
function wrapperReadAtRestore(id, meta, sockPath) {
  const wrapperFiles = require('./wrapper-files.js').resolveWrapperFiles(BUFFERS_DIR, id, sockPath);
  restoredSidecars.set(id, wrapperFiles.sidecar); // the lock capture's pid witness (the wrapper's own pid)
  let sidecarText = null, raw = null, none = false;
  try { sidecarText = fs.readFileSync(wrapperFiles.sidecar, 'utf-8'); } catch {}
  try { raw = fs.readFileSync(wrapperFiles.buf); } catch (e) { none = !!e && e.code === 'ENOENT'; }
  return wrapperReadFold(meta, wrapperFiles, sidecarText, raw, none, HEARD.current()?.markOf(id));
}
/** lane hub-loop-stalls, unit 2 of (g) (主开发 r6456): THE SAME READ, OFF THE LOOP — the files resolved (r6050's resolveWrapperFilesAsync:
 *  the expected side file, else the dtach master's argv by /proc), the side file and the history file read by fs.promises, in the
 *  release's order, and FOLDED AS IT LANDS: what is kept is the fold (the facts, the text the session keeps as its buffer, the read's
 *  small end), never the raw bytes — a read in flight holds one file's bytes, as the release's held one at a time */
async function wrapperReadOffLoop(id, meta, sockPath) {
  const wrapperFiles = await require('./wrapper-files.js').resolveWrapperFilesAsync(BUFFERS_DIR, id, sockPath);
  let sidecarText = null, raw = null, none = false;
  try { sidecarText = await fs.promises.readFile(wrapperFiles.sidecar, 'utf-8'); } catch {}
  // «no such file» is the read's own answer: the disk asked again a moment later, a file written meanwhile read as one that could not be read
  try { raw = await fs.promises.readFile(wrapperFiles.buf); } catch (e) { none = !!e && e.code === 'ENOENT'; }
  return wrapperReadFold(meta, wrapperFiles, sidecarText, raw, none, HEARD.current()?.markOf(id));
}
/** PURE over the bytes a read got (a side file's text or null, a history file's bytes or null; `none` = there is no such file) → the facts, by
 *  the restore's names */
function wrapperReadFold(meta, wrapperFiles, sidecarText, raw, none = false, heard = null) {
  // Detect mode and streaming state from wrapper metadata
  let sessionMode = meta.mode || 'terminal';
  let wrapperStreaming = null;   // (null: nobody says whether its turn runs)
  let wrapperGoal = null, wrapperGoalStatus = null, wrapperGoalElapsed = 0, wrapperGoalTokens = 0;
  let bareRemote = false;
  let restoredRemote = null;
  let wrapperAgentTasks = null;
  let wrapperObs = null; // lane conversation-facts: the wrapper's sidecar as read (its observations + its pid), judged at adoption
  let wrapperHeld = null;
  let wrapperTodos = null;   // unit 3's follow (r1050): block-scoped — a sidecar with no todos shows none, never the PREVIOUS survivor's (a `var` carried it)
  let wrapperLoading = null;   // r12958's named cure (lane lg-providers): a Codex resume still loading when the hub went down
  try {
    const wrapperMeta = sideSince(JSON.parse(sidecarText), sessionMode === 'chat' ? meta.letGoAt : 0);   // none read (null) throws here: the release's unreadable side file
    if (wrapperMeta.mode === 'chat') sessionMode = 'chat';
    wrapperStreaming = sideTurn(wrapperMeta);
    wrapperObs = wrapperMeta;
    wrapperHeld = Array.isArray(wrapperMeta.queue) ? wrapperMeta.queue.length : null; // the prompts its queue holds, as its sidecar last said
    wrapperLoading = resumeLoadingOf(wrapperMeta, raw);   // r13019 (3): the stream's last word decides over a meta written late
    if (wrapperMeta.goal) { wrapperGoal = wrapperMeta.goal; wrapperGoalStatus = wrapperMeta.goalStatus || null; wrapperGoalElapsed = wrapperMeta.goalElapsed || 0; wrapperGoalTokens = wrapperMeta.goalTokensUsed || 0; }
    // Agent's live todo list survives the restart (2.219.0 audit — the
    // card's progress pill/Steps went blank until the next TodoWrite)
    if (Array.isArray(wrapperMeta.todos) && wrapperMeta.todos.length) {
      const done = wrapperMeta.todos.filter((t) => t?.status === 'completed').length;
      const cur = wrapperMeta.todos.find((t) => t?.status === 'in_progress');
      wrapperTodos = { done, total: wrapperMeta.todos.length, current: cur ? String(cur.content || cur.activeForm || cur.step || '').slice(0, 140) : null };
    }
    // Agents still RUNNING per the wrapper's task map (chat-wrapper keeps
    // them until task_notification) need their JSONL watchers re-armed —
    // startSubagentWatcher's only other call site is the live task_started
    // parse, so an agent spanning the restart went monitoring-dark (frozen
    // tool card, empty live View Log) until it completed.
    if (sessionMode === 'chat' && wrapperMeta.tasks) {
      const running = Object.entries(wrapperMeta.tasks)
        .filter(([, t]) => t && t.type === 'agent' && t.status === 'running' && t.id)
        .map(([tuid, t]) => ({ tuid, agentId: t.id }));
      if (running.length) wrapperAgentTasks = running;
    }
    // B-0845: a REMOTE chat session restored WITHOUT the wrapper's remote
    // field predates the keeper (2.124.0) — claude hangs bare off the ssh
    // pipe and one network wobble kills the conversation. Surface it.
    if (meta.host && sessionMode === 'chat' && !wrapperMeta.remote) bareRemote = true;
    if (wrapperMeta.remote && wrapperMeta.remote.state && wrapperMeta.remote.state !== 'connected') {
      restoredRemote = { state: require('./input-road.js').linkStateOf(wrapperMeta.remote.state, wrapperMeta.remote.lastError), attempts: wrapperMeta.remote.attempts || 0, at: wrapperMeta.remote.at || Date.now(), lastError: wrapperMeta.remote.lastError || null, ...(wrapperMeta.remote.holds ? { holds: true } : {}) };
    }
  } catch {}

  let savedBuffer = '', restoreBuf = null;
  // B-cd4b (round wzvgb5033): where this read ENDS — the attach that follows in a later batch catches up from it (restoreCatchUp)
  if (raw) { try { savedBuffer = raw.toString('utf-8'); restoreBuf = restoreBufOf(wrapperFiles.buf, raw); } catch { savedBuffer = ''; restoreBuf = null; } }
  // B-cd4b (the wrapper's hold): a wrapper that writes every said line before saying it answers a FENCE — its attach then reads what
  // it said between the catch-up and the connect (session-stdout setupSessionPty `fence`); an older wrapper is attached as before
  // B-54e3: such a wrapper that has said NOTHING YET has no file — its read is empty, never unknown: the fence is asked all the same. An ACP
  // agent can take seconds to make its session, and the record that says so names the conversation: said in the gap, no hub life learned it
  if (none && !restoreBuf && wrapperObs && wrapperObs.caps && wrapperObs.caps.fence === SJ.FENCE_VERSION) restoreBuf = restoreBufOf(wrapperFiles.buf, Buffer.alloc(0));
  if (restoreBuf && wrapperObs && wrapperObs.caps && wrapperObs.caps.fence === SJ.FENCE_VERSION) restoreBuf.fence = true;
  // r1418 (2): a CHAT record whose sidecar could not be read (or parsed) may be a journaled wrapper, whose file is APPENDED — a read
  // can land in the middle of a line. Its catch-up takes the SAFE SHAPE, whole lines: a torn tail is never fed, so a line said after
  // the connect never lands glued to its head. No fence follows (a wrapper we could not read is never asked one)
  else if (restoreBuf && !wrapperObs && sessionMode === 'chat') restoreBuf.wholeLines = true;
  restoreBuf = answersOf(restoreBuf, { none, file: wrapperFiles.buf, caps: wrapperObs && wrapperObs.caps, backend: meta.backend, mode: sessionMode });   // B-54e3: an older ACP or Antigravity wrapper that still runs
  // WHAT THE HUB BEFORE THIS ONE HAD HEARD ends here; what its wrapper said since is no history yet: it goes to the readers of the stream with the attach's catch-up, in front of it (../heard-marks.js, `catchUpOf`). Only where that is joined to the live line: a wrapper that answers
  const from = raw && heard && restoreBuf && (restoreBuf.fence || restoreBuf.answers) && sessionMode === 'chat' ? HM.goesOn(raw, heard) : null;
  if (from !== null) restoreBuf.goesOn = from > 0 ? 'line' : 'file';
  if (from !== null && from < restoreBuf.lineAt) { savedBuffer = raw.subarray(0, from).toString('utf-8'); restoreBuf.unheard = raw.subarray(from, restoreBuf.lineAt).toString('utf-8'); }
  return { sessionMode, wrapperStreaming, wrapperGoal, wrapperGoalStatus, wrapperGoalElapsed, wrapperGoalTokens, bareRemote, restoredRemote, wrapperAgentTasks, wrapperObs, wrapperHeld, wrapperTodos, wrapperFiles, savedBuffer, restoreBuf, wrapperLoading };
}
/** …and what that read gives the restored session, the same on both roads: the kept pictures' preload, the normalizer (the
 *  wrapper's facts at its adoption, the cost fold over its history), the read's end for its attach's catch-up */
function applyWrapperRead(session, id, meta, { sessionMode, savedBuffer, wrapperObs, wrapperHeld, restoreBuf }, inHand = null) {
  // the copies' kept pictures (lane claude-steer-inject r6): read OFF the loop, bounded; the first history read awaits it
  if (savedBuffer.includes('"webui_copy"')) session._keptLoad = require('../kept-copies.js').preload(BUFFERS_DIR, id, savedBuffer).then((m) => { session._keptFiles = m; }, () => { session._keptFiles = new Map(); });
  // Create normalizer for chat sessions (populated on first attach from JSONL + buffer)
  if (sessionMode === 'chat') {
    // 主开发 r18315: one that nobody heard yet: what was told before it counts as not told, and that is saved at once (a second start may not find its record any more)
    const b = session.backend || 'claude', c = lastCompactionOf(savedBuffer, hasHarness(b) ? harnessOf(b).compactionSaid : null);   // (a program that came with a plug-in may be gone: nothing here ends its chat's return)
    if (c && compacted(session, c.id, c.at)) { const kept = { seenMarks: marksOf(session) }; if (inHand) Object.assign(inHand.patch, kept); patchSessionMeta?.(session.sockName, kept, { owner: id })?.catch?.(() => { }); }
    session._normalizer = createMessageManager(session.backend || 'claude', id); require('./conv-now.js').restored(session, wrapperObs);   // row B-5418: what stood open of it as the hub went
    session._normEpoch = Date.now();
    // lane conversation-facts (majordomo piece 2): the facts a restart cannot read back come from the wrapper that kept them
    // (src/conversation-facts.js); a sidecar without them = an older wrapper — unknown with its reason, never guessed
    {
      const CF = require('../conversation-facts.js');
      // the observations are accepted only from the wrapper this boot adopts, PROVEN FROM THAT PROCESS'S STAT ALONE (proc-identity
      // birthReading): the pid and the birth its sidecar names against that process's state and start ticks, in ONE clock (B-03af:
      // never this hub's time origin, which a slow start stamps late) — never its command line (a wrapper stuck in the
      // uninterruptible state can hold that read for ever). Not proven ⇒ not from its start — unknown, said.
      const PI = require('../proc-identity.js');
      const p = wrapperObs && Number.isInteger(wrapperObs.pid) ? wrapperObs.pid : 0;
      const proof = CF.adoptionProof(wrapperObs, p > 1 ? PI.birthReading(p, { start: wrapperObs.pidStart, boot: wrapperObs.pidBoot }) : null);
      session._convFacts = CF.factsAtAdoption(wrapperObs, proof.pid, proof.why);
      if (Number.isInteger(wrapperHeld)) session._convFacts.heldAtBoot = wrapperHeld;
    }
    // 2.369.402: the conversation's cost fold — the kept fact (meta.costKept) resumed over the results the buffer still holds
    // (a trimmed head lost the earlier processes; the kept fact did not) — src/cost-segments.js
    if (typeof session._normalizer.seedCost === 'function') { try { session._normalizer.seedCost(costSeedOf(meta.costKept, savedBuffer)); } catch { } }
    session._normalizer.onOp((op) => {
      require('./conversation-ops.js').heard(id, session, op);   // row B-853f
      broadcastToSession(session, id, { type: 'msg', sessionId: id, ...op });
    });
  }
  require('./press-road.js').askedBack(session, id, meta.modeAsked, wrapperObs && (wrapperObs.permissionMode || wrapperObs.agentMode));   // a mode that was picked and not answered stands as it stood, before one line is read (src/mode-asked.js)
  session._restoreBuf = restoreBuf;   // B-cd4b: the read's end, for its attach's catch-up (cleared once attached)
}
/** B-cd4b's fence for a restore's attach, the same on both roads: it reads on from where ITS catch-up's read ended (or the
 *  registration's, nothing written since) — r1236: a catch-up that fed text reads on from ITS end, never the registration's */
const restoreFenceOf = (rb0, cu) => (rb0 && rb0.fence && !(cu && cu.skipped) && !(cu && cu.text && !cu.rb) ? { rb: cu && cu.text ? cu.rb : rb0, read: restoreCatchUp } : null);

// 主开发 r10903 / r10918 (lane hub-loop-stalls): THE ROADS INTO THE LIVE SET — a remover that reads the live set judges a conversation
// only once THAT conversation's own road into it is closed. A survivor of this hub: at the restore's last batch (finish), and — one
// listed under its socket's name while its files are read — at its own late registration (registered, ended, stopped; never while it
// stays listed because its socket could not be looked at). A paired machine's conversation (its record kept as `<sock>.json.orphan`):
// at that machine's own answer at the re-adoption (re-adopted; its keeper gone, said by the machine) or the hub's own fact (kept stopped
// by its mark; a record no road brings back) — never the link's word, never a missing mark. A machine that does not answer (down, timed
// out, unknown, a dial machine's, past the re-adoption's cap, hosts.json held) keeps ONLY its own conversations open: the next start
// asks again. So does a Resume that was on its way as that pass met its record, and was refused (row B-89ee). …UNTIL ONE OF THEM IS BROUGHT BACK HERE (row B-1137): a window on that conversation, or on that very run, is live, so its
// old window comes back no more in this process (the re-adoption, too, closes on that fact and asks no machine): its road closes as the new one enters the live set (`windowStands`), once the re-adoption is done with its record. Not where the old window has a browser key that
// the new one does not carry: that word does not end that key's browser (the re-adoption itself does not ask the key: where it finds the conversation live, in this start or the next, it closes the road whichever it is; a Resume on its way as that pass met its record closed it whichever key, too, until this row: its window is asked for the key now, like any other). Not known (the restore did not reach its last batch, the orphan records not listed): every
// road open — the removers remove nothing.
const roads = { done: false, listed: false, bound: null, late: new Map(), orphans: new Map(), convs: new Map(), orphanSock: new Map(), closed: new Set(), hear: [], hearPass: [], listing: null, unlisted: null, notKnown: null, readoptRead: false, passed: false, at: null, over: new Map(), stays: new Set(), unkept: new Set(),
  pays: new Map(), whose: new Map(), left: new Set(), mute: new Map() };   // pays: the account its record names; whose: of which conversation and run its record is (what `windowOn` asks, row B-1137); left: those of a paired machine that the re-adoption is done with and left open; mute: a machine that did not answer the last ask of a run → {at: when that was given up, link: the link it was on then, or null}; late / orphans: conversation id → its browser key (or null); convs: → the id its agent gave it, as its record names it, the machine it ran on ('' = here), and when a start of this hub laid that record by, its window gone (0 = it does not say); closed: whose road was closed while that read was still out; listed: every record was read, also after the bound of that read (`bound` = its words, once it passed); over (row B-7c5e): → when the ask was sent whose answer said that this run has ended; stays: of `late`, whose files were read and whose socket could not be looked at (it stays listed until a person stops it or this hub starts again); unkept: of `orphans`, a terminal's records, which no road brings back
/** the conversation that a chat's program went on in, as its window's record names it */
const wentOnTo = (m) => (m.wentOn && typeof m.wentOn.id === 'string' && m.wentOn.id) || null;
/** the run a record tells of, for the JUDGES (row B-0b2c): the conversation by the id its agent gave it, its machine ('' = here), the run's own id there and its program, and when a start of this hub laid that record by, its window gone (0 = it does not say) → that | null: it names nobody.
 *  `why` (row B-7c5e) = its road is closed, no window of it comes back by itself, AND NOBODY HAS SAID THAT IT ENDED: 'runs' (its machine says that it lives) · 'silent' (it did not answer, or could not tell) · 'dial' (a machine on a dial link: asked once somebody wants the conversation) · 'gone' (a machine that is
 *  no longer in VibeSpace: nobody can be asked) · 'late' (made an orphan behind the pass that asks). Two facts, and one word stood for both: for the removers the road is closed, for a judge the conversation may run still.
 *  A chat that was cleared, or whose plan was accepted with a fresh start, runs the conversation it WENT ON in (`wentOn`, row B-560b), and that one is awaited: the one its window kept is free. (Awaited in its place, it could not be had again while that program lived: the way into the run found nobody who runs it, and no start here is offered beside a run that lives) */
const awaited = (m, why = null) => { const conv = m && !m.endedThere && !restoredForkPending(m) ? wentOnTo(m) || m.claudeSessionId || m.backendSessionId : null; return conv ? { conv: String(conv), host: String(m.host || ''), run: keptChat(m) ? String(m.keeperSid) : '', cwd: String(m.cwd || ''), backend: String(m.backend || 'claude'), since: Number(m.orphanedAt) || 0, why } : null; };   // (`run` of a chat alone: whether a terminal's program lives is asked by src/server/dial-holds.js, in its own way)
/** …one that is awaited, met again, by the start's pass or by a listing that came late: what its machine has said since stands, and an ask on its way answers for it */
const await1 = (id, a) => { const r = roads.convs.get(id), same = !!r && r.run === a.run && r.host === a.host; roads.convs.set(id, same ? Object.assign(r, a, { why: r.why === 'runs' && a.why !== 'gone' ? 'runs' : a.why || r.why }) : a); };
const openRoad = (road, id, m) => { const key = keyOfRecord(m); road.set(id, (typeof key === 'string' && key) || null); roads.pays.set(id, (m && typeof m.accountId === 'string' && m.accountId) || null); if (m && road === roads.orphans && !keptChat(m)) roads.unkept.add(id); const a = awaited(m); if (a) await1(id, a); roads.whose.set(id, whoseOf(m)); };
/** the road of conversation `id` into the live set: null = closed (a remover may judge it) | 'restore' | 'files' | 'machine' */
function roadOf(id) { return !roads.done ? 'restore' : roads.late.has(id) ? 'files' : roads.orphans.has(id) ? 'machine' : null; }
/** → {done, ids, keys, accounts}: the conversations (their browser keys, the accounts they were started on) whose road is open; done false = not known yet (every road open) */
function openRoads() { return { done: roads.done, ids: new Set([...roads.late.keys(), ...roads.orphans.keys()]), keys: new Set([...roads.late.values(), ...roads.orphans.values()].filter(Boolean)), accounts: new Set([...roads.late.keys(), ...roads.orphans.keys()].map((id) => roads.pays.get(id)).filter(Boolean)) }; }
/** row B-0b2c: MAY IT RUN STILL, though no live session has it? `cid` = the id its agent gave it, as it is called now. After a start one that runs is not back among the live ones until its road is closed (or every road is
 *  open, as they are not known): on a paired machine that has not answered, or here behind its files. What a row, a job or an earlier end say of a stopped one is then no word on it. (A record that could not be read names
 *  nobody, nor does a fork that waits for its first message.) The records read only after their bound: a remover stays off for this hub's life, and a judge goes by them from then on */
const roadsRead = () => roads.done || (roads.listed && !!roads.bound && roads.notKnown === roads.bound);   // (never where the restore itself failed)
function mayRunYet(cid) { return !roadsRead() || [...roads.convs.values()].some((r) => r.conv === String(cid)); }
/** …AND MAY THIS START STILL BRING ITS WINDOW BACK? Only then does it pay to wait for it: the roads are not read yet, its files here are still read, or the one pass that asks the paired machines has not come to its record. Behind that pass no window comes back by itself any more: not
 *  of a machine that is no longer in VibeSpace or on a dial link, nor of one that did not answer, for this hub's life, though that run may stand there all the same (`mayRunYet`). Whoever holds something back until that window is there goes by this one, and hears of the pass's end by `onPassDone` */
function mayReturn(cid) { return !roadsRead() || ((roads.late.size > 0 || !roads.passed) && [...roads.convs].some(([id, r]) => r.conv === String(cid) && ((roads.late.has(id) && !roads.stays.has(id)) || (!roads.passed && roads.orphans.has(id) && !roads.left.has(id))))); }
/** …and on another machine than the one a start of it would be on (`hostId`; none = here)? Any that its records name: one of two that are awaited may be that very machine (row B-7c5e) → { host ('' = here), why } | null: on none that is still to answer; where one names a machine, that one. While this start is still reading its records nobody knows (`unread`); where they were never read, for this
 *  hub's life, a start goes on as ever. The start's own machine is asked by that start */
function mayRunAt(cid, hostId = null) {
  if (!roadsRead() && !roads.notKnown) return { host: '', why: 'unread' };
  const on = hostId && hostId !== 'local' ? String(hostId) : '', all = [...roads.convs.values()].filter((x) => x.conv === String(cid) && x.host !== on), r = all.find((x) => x.why === 'runs') || all.find((x) => x.host && x.why !== 'gone') || all.find((x) => x.host) || all[0];   // (of several: one that is known to live, one that may be asked, one that cannot)
  const here = !!r && [...roads.late.keys()].some((id) => roads.convs.get(id) === r && !roads.stays.has(id));   // (its window stands on this hub, and its files are still read: a matter of seconds or minutes, and no word on that machine)
  const runs = !!r && r.why === 'runs' && Math.abs(Date.now() - r.askedAt) < ASK_AGAIN_MS;   // (…and then which run it is, and its folder: a person who pressed is offered the way into it)
  return r ? { host: r.host, why: runs ? 'runs' : r.why === 'gone' ? 'gone' : here ? 'unread' : r.why === 'runs' ? 'silent' : r.why, ...(runs ? { run: r.run, cwd: r.cwd } : {}) } : null;   // (what it said counts for as long as below: behind that it is a machine that has not answered yet)
}
/** …AND ITS MACHINE IS ASKED ONCE SOMEBODY WANTS THAT CONVERSATION (row B-7c5e: a key's resume, a wake, a person's press on another machine). A machine on a dial link is not asked at the start: its Hub automation list may show a person a notice that nobody needed; one that was silent then may answer now. Behind the
 *  start's own pass where that is at this very machine (`at`: one that is off keeps it there for minutes, and the others answer), by the run's own id (src/hosts.js runStands); one ask at a time for each run, and what came of it counts for ASK_AGAIN_MS: for a key and a wake a silence too, for a person's press an answer alone. «No longer in VibeSpace» is read of the machines list and counts for nothing: one that is paired again is asked again. A run that has ended goes: its road with it, where one stood open, and its record says so.
 *  A PERSON WHO PRESSES waits for nobody else's ask, nor for the start's pass: an ask that nobody pressed may be held back by that list (`heldAt`: nothing was sent, so nothing was answered), or stand there as a card */
const RESUME_WAIT_MS = 30e3, MUTE_MS = 60e3;   // how long that pass waits for a person's Resume that is on its way · how long a machine's silence to one ask answers for all its runs, unless it is on another link by then
const ASK_AGAIN_MS = 5 * 60e3 - 10e3;   // (a wake that is held asks again after five minutes, and its ask is then a new one)
/** …when its last word was asked for. One that lies ahead of the clock counts as none: the clock was set back since, and that machine's next answer, asked for by the clock as it is now, was dropped as an older one */
const askedOf = (r) => (r.askedAt > Date.now() ? 0 : r.askedAt || 0);
/** …what `r`'s machine said to an ask that was SENT at `at` ('runs' | 'gone' | null = a silence). Of two asks the one sent later is the later word: an earlier one takes nothing back from it, and a silence never does */
const heard = (r, at, said) => { const was = askedOf(r); if (was >= at && (!said || r.why === 'runs')) return; r.askedAt = Math.max(was, at); if (said) r.why = said; else if (['runs', 'late', 'gone'].includes(r.why)) r.why = 'silent'; };   // ('gone': the list has that machine again)
/** the link that machine is on now, as this hub's memory has it, or null: behind a silence, another one than the ask was sent on is worth another ask */
const linkOf = (host) => { try { const h = machineOf({ host }); return (h && (hosts.connectedDevice?.(h.id) || (h.transport === 'dial' && hosts.dialOnline?.(h.deviceId) ? 'dialled' : null))) || null; } catch { return null; } };
/** …was it taken off the list of machines? A person who presses is told so at once, whatever it said before that; a list that cannot be read says nothing */
const unlisted = (host) => { try { return !machineOf({ host }); } catch { return false; } };
async function askAwaited(cid, { hostId = null, by = '', press = false } = {}) {
  if (typeof hosts.runStands !== 'function') return;
  if (press) await roadsKnown; else if (!roads.readoptRead) return;
  const on = hostId && hostId !== 'local' ? String(hostId) : '';
  await Promise.all([...roads.convs].filter(([id, r]) => r.conv === String(cid) && r.host && r.host !== on && r.run && (press || ((roads.passed || r.host !== roads.at) && (!roads.late.has(id) || roads.stays.has(id))))).map(([id, r]) => {
    const now = Date.now(), fresh = (t) => !!t && Math.abs(now - t) < ASK_AGAIN_MS, off = press && r.why !== 'gone' && unlisted(r.host); if (r.asking && (r.asking.press || !press)) return r.asking.way; if (r.why !== 'gone' && !off && ((fresh(r.askedAt) && (!press || r.why === 'runs')) || (!press && fresh(r.heldAt)))) return null;
    const mute = roads.mute.get(r.host), link = linkOf(r.host); if (mute && !off && Math.abs(now - mute.at) < MUTE_MS && !(link && link !== mute.link)) return null;   // (it has just not answered: «Resume all» would wait for it once a conversation)
    const mine = r.asking = { press, way: null }; return (mine.way = Promise.resolve().then(() => hosts.runStands(r.host, r.run, { by, press })).catch(() => null).then((said) => {
      if (r.asking === mine) r.asking = null; if (!said) roads.mute.set(r.host, { at: Date.now(), link }); else if (said !== 'held') roads.mute.delete(r.host);
      if (said === 'held') { r.heldAt = Date.now(); if (r.why === 'gone') r.why = 'silent'; return; } if (roads.convs.get(id) !== r) return;   // (told since by another road)
      if (said === 'ended') { if (askedOf(r) >= now && r.why === 'runs') return; if (roads.late.has(id)) roads.convs.delete(id); else { closeRoad(id); endedThere(id, now); } console.log(`[readopt] ${r.run} (${r.conv.slice(0, 8)}) has ended on ${r.host}: that machine says so`); return; }
      heard(r, now, said === 'gone' ? 'gone' : said ? 'runs' : null);
    }));
  }));
}
/** …a person goes into that very run (`heldSid` of a create): whatever comes of it, what its machine said before that is not the last word on it any more, and whoever wants the conversation next has it asked again */
function askAnew(run) { for (const r of roads.convs.values()) if (r.run && r.run === String(run)) r.askedAt = 0; }
/** …and its record says so (above, orphanSays); the start's pass, which may come to that record behind this, goes by it too (`over`: by the ask that was sent at `at`) */
const endedThere = (id, at) => { roads.over.set(id, at); for (const [f, x] of roads.orphanSock) if (x === id) orphanSays({ orphan: f }, { endedThere: Date.now() }); };
/** …and since when that is awaited, by the date of the record: an end of a run from after it is a later word than the record is (the wiring's endSeen). Several name it: the latest → ms | 0: not known (one of them says no date: a
 *  survivor here whose files are still read, a record from before they were dated; `dated`: the latest that is known), or nothing awaits it */
function awaitedSince(cid, { dated = false } = {}) { const at = roadsRead() ? [...roads.convs.values()].filter((r) => r.conv === String(cid)).map((r) => r.since) : []; return at.length && (dated || at.every((n) => n > 0)) ? Math.max(...at) : 0; }
/** (`may`: it may run still, `awaited` above: closed for the removers alone) · fn(ids): roads closed — `ids` the conversations, null = the restore's own (every road but the open ones) */
function onRoadClosed(fn) { if (typeof fn === 'function') roads.hear.push(fn); }
/** …fn(): the one pass that asks the paired machines is over, whichever way: a road that is open still stays open for the removers, and no window comes back over it by itself */
function onPassDone(fn) { if (typeof fn === 'function') roads.hearPass.push(fn); }
const tellClosed = (ids, hear = roads.hear) => { for (const fn of hear) { try { fn(ids); } catch (e) { console.warn(`[boot-restore] a remover waiting on a road failed: ${(e && e.message) || e}`); } } };
function closeRoad(id, may = null) { if (!id) return; if (roads.notKnown) roads.closed.add(id); if (may && !roads.over.has(id)) await1(id, may); else roads.convs.delete(id); roads.whose.delete(id); roads.pays.delete(id); const a = roads.late.delete(id), b = roads.orphans.delete(id); if ((a || b) && roads.done) tellClosed([id]); }
/** is window `s` on the very run that record `meta` is of? */
const onThatRun = (meta, s) => !!(s.keeperSid && s.keeperSid === meta.keeperSid && s.host === meta.host);
/** …on that run, or on its conversation? (row B-89ee: a fork that never had a message still has the id of the conversation it comes from: neither of the two is the other) */
const windowOn = (meta, s) => onThatRun(meta, s) || (ownsItsId(meta) && !liveForkPending(s) && (s.claudeSessionId === meta.claudeSessionId || s.backendSessionId === meta.claudeSessionId) && (s.backend || 'claude') === (meta.backend || 'claude'));
/** …and has it taken that one's place? One that a typed flag began on the conversation alone has not, until something says that its program found it (row B-eccc) */
const tookPlace = (meta, s) => windowOn(meta, s) && (onThatRun(meta, s) || !require('./conversation-ops.js').typedRun.unproven(s));
/** …the windows `on` have taken the place of the one that record `of` is of: its road closes. Where they show the conversation from before a /clear, and not that run, they say nothing of the one it went on in: that is awaited on (row B-7c5e) */
const heirsOf = (id, of, on) => { const r = roads.convs.get(id); closeRoad(id, r && r.conv !== of.claudeSessionId && !on.some((s) => onThatRun(of, s)) ? r : null); };
/** row B-1137: road `id` closes where window `s` has taken the place of the one its record is of, and carries that one's browser key, if it had one */
const closeIfHeir = (id, s) => { const of = roads.whose.get(id), key = roads.orphans.get(id); if (!roads.orphans.has(id)) roads.left.delete(id); else if (of && tookPlace(of, s) && (!key || keyOf(s) === key)) { roads.left.delete(id); heirsOf(id, of, [s]); } };
/** …asked as a window enters the live set (src/ws-create.js, right behind that line and in its turn: never before, or nobody would hold what the old one held); of one that a typed flag began, again once it is proven (consumeKeptOf, stoppedSessions) */
function windowStands(s) { for (const id of roads.left) closeIfHeir(id, s); }
/** …and as the re-adoption is done with a record whose road is open still: a window may have come while its machine was asked */
function leftOpen(id) { if (!roads.orphans.has(id)) return; roads.left.add(id); for (const s of activeSessions.values()) closeIfHeir(id, s); }
/** → a promise of {done, why}: the roads known (the restore's last batch ran and the orphan records were listed), or why not */
let roadsKnownSettle = null;
const roadsKnown = new Promise((r) => { roadsKnownSettle = r; });
function whenRoadsKnown() { return roadsKnown; }
const roadsNotKnown = (why) => { if (roads.done || !roadsKnownSettle) return; roads.notKnown = String(why || 'not known');   /* r11153 F4 (i): latched — a listing that lands later turns no remover back on */ const s = roadsKnownSettle; roadsKnownSettle = null; console.warn(`[boot-restore] the roads into the live set are not known (${why}) — every remover that reads the live set removes nothing this start`); s({ done: false, why }); };
// the restore's last batch ran: the orphan records listed OFF the loop (each one's conversation id and browser key), then the roads are known
function restoreRoadsDone() {
  if (roads.done || roads.listing || roads.notKnown) return;
  // r11153 F4 (ii): THE LISTING HAS A BOUND (roadsListingMs, 30 s): past it the roads are «not known», said once — the keeper's boot and
  // the re-adoption, which wait on the roads, never wait for ever
  let bound = null;
  const past = new Promise((r) => { bound = setTimeout(() => { roads.bound = `the records' folder was not listed within ${roadsListingMs >= 1000 ? `${Math.round(roadsListingMs / 1000)} s` : `${roadsListingMs} ms`}`; roads.unlisted = roads.unlisted || roads.bound; r(); }, roadsListingMs); if (bound.unref) bound.unref(); });
  roads.listing = Promise.race([past, (async () => {
    let names = [], read = true;
    try { names = (await fs.promises.readdir(META_DIR)).filter((f) => f.endsWith('.json.orphan')); } catch (e) { read = !!e && e.code === 'ENOENT'; if (!read) roads.unlisted = `the records' folder could not be listed (${(e && e.code) || 'an error'})`; }
    for (const f of names) {
      const sock = f.slice(0, -'.json.orphan'.length); let m = null;
      try { m = JSON.parse(await fs.promises.readFile(path.join(META_DIR, f), 'utf-8')); } catch (e) { if (e && e.code === 'ENOENT') continue; m = null; }   // gone since the listing: no road; unreadable: its road stays open
      const id = (m && typeof m.webuiSessionId === 'string' && m.webuiSessionId) || (sock.startsWith('cw-') ? 'sess-' + sock.slice(3) : sock);
      if (m && (keptChat(m) ? m.endedThere && !keeperChat(m) : roads.passed)) continue;   // (row B-7c5e: its machine said that it has ended, and no window comes back of it: no road. Nor has a terminal's one, read behind the pass that closes them)
      if (!roads.closed.has(id)) { openRoad(roads.orphans, id, m); roads.orphanSock.set(f, id); if (roads.readoptRead) leftOpen(id); }   // (behind its bound the re-adoption has gone on without this read: what it settled stays settled, and a window of that conversation may stand by now)
    }
    roads.listed = read;
  })().catch((e) => { roads.unlisted = (e && e.message) || 'an error'; })]).then(() => {
    clearTimeout(bound);
    if (roads.unlisted || roads.notKnown) { roadsNotKnown(roads.unlisted || roads.notKnown); return; }   // r11153 F4 (i): «not known» said before it stands
    roads.done = true; tellClosed(null);
    if (roadsKnownSettle) { const s = roadsKnownSettle; roadsKnownSettle = null; s({ done: true, why: null }); }
  });
}
// r11153 F3 / r11273 G2: A RECORD MADE AN ORPHAN AFTER THE LISTING BEGAN (a remote socket the re-probe settles dead): its road opens here
// while the re-adoption has not read its records, the listing done or not (it may bring the conversation back); once it has, nothing of this hub brings it back before the
// next start — no road (its removers judge it as the release did; the next start lists it and asks its machine)
function lateOrphanRoad(f, m) { const id = orphanIdOf(f, m), may = keptChat(m) && awaited(m, 'late'); if (roads.readoptRead) { if (may) { roads.convs.set(id, may); roads.orphanSock.set(f, id); } return; }   /* (row B-7c5e: …and its run may stand there all the same) */ openRoad(roads.orphans, id, m); roads.orphanSock.set(f, id); }   // r11273 G2: the listing done or not
const whoseOf = (m) => (m && typeof m === 'object' ? { keeperSid: m.keeperSid || null, host: m.host || null, backend: m.backend || null, claudeSessionId: ownsItsId(m) ? m.claudeSessionId : null } : null);   // (one that cannot be read is nobody's: its road stays open)
const orphanIdOf = (f, meta) => roads.orphanSock.get(f) || (meta && typeof meta.webuiSessionId === 'string' && meta.webuiSessionId) || (f.startsWith('cw-') ? 'sess-' + f.slice(3).replace(/\.json\.orphan$/, '') : f.replace(/\.json\.orphan$/, ''));
function restoreSessions() {
  try { return restoreSessionsBody(); } catch (e) { roadsNotKnown(`the restore threw: ${(e && e.message) || e}`); throw e; }
}
function restoreSessionsBody() {
  ensureDir(SOCKETS_DIR);
  ensureDir(BUFFERS_DIR);
  const P = probed || { alive: new Map(), remoteAlive: new Map(), programs: new Map(), unanswered: new Map() }; probed = null; probing = null; // the probes answer THIS restore only (none ran: every socket is unanswered)
  deadFactsNow = P.deadFacts || null;   // B-882d (fresh read 2, MUST 1): the dead sockets' own facts this probe read — the retire below decides from them
  // r10118: THE RESTORE READS NO RECORD ON THE LOOP — each comes from the probe's read in hand; an owed copy in memory (a write the disk
  // has not taken yet) still wins, as readSessionMeta's own first step. Only a record with none in hand (no probe ran, a socket after it,
  // a write handed over since its read) is read here, ONCE, and counted in the restore's line
  const inHandMetas = P.metas || null; bootMetaReadsOnLoop = P.metaReadsOnLoop || 0;   // r10208: the probe's own synchronous fallbacks counted too
  const metaAt = (sockFile) => {
    if (owedMeta) { const o = owedMeta(sockFile); if (o !== undefined) return o; }
    const h = inHandMetas && inHandMetas.get(sockFile);
    if (h && h.seq != null && metaSeqOf && metaSeqOf(sockFile) === h.seq && !(require('./session-meta-verdict.js').isUnread(h.m) && !require('./session-meta-verdict.js').isMarked(sockFile))) return require('./session-meta-verdict.js').isUnread(h.m) ? h.m : JSON.parse(JSON.stringify(h.m));   // r10208: a FRESH copy each pass (restorePin sets poolPin on its own); an UNREAD verdict stands while its record is still marked, and is read again once its hold has LIFTED it
    if (inHandMetas && readSessionMetaOff) bootMetaReadsOnLoop++;   // said only on the road that hands records in (a caller with no off-loop reader reads as before)
    return readSessionMeta(sockFile);
  };
  runKeptNow = P.runKept || null;   // B-882d's wider gap: the dead sockets' own kept copies this probe read (a run-time record stands)
  const sockets = fs.readdirSync(SOCKETS_DIR).filter(f => f.startsWith('cw-'));
  if (!sockets.length) { restoreRoadsDone(); return; }   // r10918: no survivor — the restore's last batch is this one

  console.log(`  Found ${sockets.length} existing session(s), reconnecting...`);
  // Dial-session bridges live in THIS process — recreate them on the SAME
  // recorded port so the surviving wrapper's attach reconnect lands (the
  // host-mounts tunnel re-own pattern). Must happen before wrappers retry.
  for (const sockFile of sockets) {
    try {
      // Metas are keyed by the FULL sockName (cw-N-TS) — the old cw-stripped
      // read NEVER matched, so no dial bridge was ever restored and every
      // dial session died on any server restart (2.219.0 audit CRITICAL;
      // wrapper reconnected forever against the dead port). Bridge keyed by
      // the recorded webui id so kill's dialBridge.close(sessionId) finds it.
      const m = metaAt(sockFile) || {};   // r10118: in hand
      if (m.dialDeviceId && m.bridgePort) {
        dialBridge.ensure({ sid: m.webuiSessionId || sockFile, deviceId: m.dialDeviceId, port: m.bridgePort })
          .catch((e) => console.warn('[dial-bridge] restore failed:', e.message));
      }
    } catch { }
  }
  // Dedup by conversation BEFORE adoption: a plain `claude --resume` reuses the
  // conversation id, so a resume of a session whose claude had already died
  // minted a SECOND dtach session for the SAME claudeSessionId → two sidebar
  // cards (real owner report; userW's local double-writer class). Keep one
  // socket per conversation (alive-claude > dead, then newest), retire the rest.
  // A PENDING FORK IS NOT A CLAIM (round 3, reproduced on a scratch server):
  // its meta carries its SOURCE's id (ws-create seeds it), so the dedup called
  // the live PARENT the stale duplicate of its own fork and SIGTERMed +
  // unlinked it — at every restart inside a fork's pending window, and at the
  // update boot for every terminal fork an older server left naming its
  // parent for life. `ownsItsId` = the claimedLockIds rule (a borrowed id is
  // not a claim); two sockets that each hold the id AS THEIR OWN still dedup.
  const dedupMetas = [];
  for (const sockFile of sockets) {
    let m; try { m = metaAt(sockFile); } catch { continue; }   // r10118: in hand
    if (ownsItsId(m)) dedupMetas.push({ sockFile, m });
  }
  // B-b2d3 STEP 2 (主开发 r5028 / r5032): a LOCAL pair is decided by each socket's own PROGRAM (programOf, read by the probe — P.programs;
  // one it did not read is unknown), never by the live-conversation fd scan (THE HONEST LIMIT measured it: a live claude appends and
  // closes its transcript, so the scan answered «nobody» for every pair and the OLDER socket's living program was ended). L3: a member
  // proven dead retires; all dead — the newest is kept; every other pair keeps BOTH, said once as a pair (two cards of one
  // conversation), nothing signalled; one not proven waits for the re-probe. The accurate «which of two living programs writes it» (the
  // CLI's own registry) is not asked: no ending depends on it (L5).
  // REMOTE pairs (L4, audit 2.192.0/B-82ea): the /proc view cannot see a claude ON THE HOST — the LOCAL transport's liveness decides
  // (its dtach socket has an owner = the ssh / agentd pipe survived the restart), as before; the older transport is ended by L1 / L2.
  const remoteSockAlive = new Set();
  const remoteUnknown = new Set();
  for (const { sockFile, m } of dedupMetas) {
    if (!m.host) continue;
    const v = P.remoteAlive.get(sockFile);
    if (v === true) remoteSockAlive.add(sockFile); else if (v == null) remoteUnknown.add(sockFile); // B-92a4: no answer ⇒ the re-probe asks
  }
  // B-92a4: a duplicate set whose liveness has no answer (a remote member's fuser; a local member's program not proven) is UNDECIDED —
  // none of it retires now but a member proven dead; the rest is adopted probe-pending and the re-probe decides it again.
  const groupOf = new Map();
  for (const { sockFile, m } of dedupMetas) { const k = dedupKey(m); if (!groupOf.has(k)) groupOf.set(k, []); groupOf.get(k).push(sockFile); }
  const undecided = new Set(), keptPairs = [], deferred = new Set(), deferredSocks = new Set();   // deferred: a LOCAL pair with a member proven ended (below)
  for (const [k, members] of groupOf) {
    const rows = members.map((sf) => dedupMetas.find((x) => x.sockFile === sf)).filter(Boolean);
    if (rows.length < 2 || rows.some((r) => r.m.host) || !rows[0].m.claudeSessionId) continue;   // R5: a harness with no id here is never a pair (unchanged)
    const d = pairDecision(rows.map(({ sockFile, m }) => ({ sockFile, createdAt: m.createdAt || 0, name: m.name || '', backend: m.backend || 'claude', program: P.programs.get(sockFile) || 'unknown' })));
    // B-b2d3's births follow (its reader's find): such a pair is ADOPTED, every member a card for the moment of its retire, and retired
    // on the re-probe's road at once (its groups only, no try of the ladder): a retire that leaves — its program alive again, a wait past
    // its bound — keeps the card, never a living program the person cannot see
    if (d.retire.size) deferred.add(k);
    if (d.kept.length > 1) { if (d.kept.some((x) => x.program === 'unknown')) undecided.add(k); keptPairs.push([k, d.kept]); }
  }
  for (const { sockFile, m } of dedupMetas) if (m.host && groupOf.get(dedupKey(m)).length > 1 && remoteUnknown.has(sockFile)) undecided.add(dedupKey(m));
  const { retire: remoteRetire } = dedupWebuiSockets(dedupMetas.filter(({ m }) => m.host && !undecided.has(dedupKey(m))).map(({ sockFile, m }) => ({
    sockFile, backend: m.backend || 'claude', host: m.host || 'local',
    claudeSessionId: m.claudeSessionId, createdAt: m.createdAt || 0,
    claudeAlive: remoteSockAlive.has(sockFile),
  })));
  const retireSockets = new Set(remoteRetire);   // L4: a remote pair's older transport retires at the start (the release's road)
  for (const [k, kept] of keptPairs) if (!pairsSaid.has(k)) { pairsSaid.add(k); say(pairWords(kept)); }   // two cards a person ends one of — said once (an unproven pair is asked again, never said again)

  const attachQueue = [], tRestore = performance.now();   // B-cd4b: every survivor in the live set at once, its attach queued
  const regTurns = { n: 0, longest: 0 };   // B-cd4b unit 3: the registration's turns (said in the restore's line)
  // r1487 (box row 54: a one-pass restore wrote back 0 of 80 billing sources): EACH SURVIVOR'S BILLING SOURCE IS TAKEN FROM THE
  // REGISTRATION'S OWN READ, at the registration (PURE lastIndexOf over the ≤ 500 KB ring already in hand), and the backfill writes
  // THAT. It used to read `s.buffer` 3 s later, after the attach — and the wrapper's hold feeds a survivor's held bytes into that
  // buffer when its fence comes back or at its 3 s bound; on the ONE-PASS road (every restore of ATTACH_BATCH survivors or fewer)
  // those 3 s timers are armed inside the attach loop, BEFORE finish() arms the backfill's, so they fire first, and the consumer's
  // cut (750 K → 500 K) can leave the buffer without the ring's last init. Nothing fed after the attach reaches this map
  const billingRead = new Map();   // session → the LAST `apiKeySource` of the ring this restore read for it
  const seeds = [];   // unit 2 of (g): [id, session, its side file's record] of each survivor registered from a read in hand
  function* registerEach(list = sockets, queue = attachQueue, inHand = null) {   // B-cd4b unit 3: ONE survivor a step — the batches below take REGISTER_BATCH of them a turn (unit 2 of (g): a late survivor its own list and queue, and `inHand`: what its road read off the loop — r6695 (1))
  for (const sockFile of list) {
    const socketPath = path.join(SOCKETS_DIR, sockFile);
    if (!inHand) { try { fs.statSync(socketPath); } catch { continue; } }   // the late road looked at its socket off the loop (lateInHand)

    // Verify socket is live — the probes' answer (fuser, else pgrep: asked before listen, as children). NO ANSWER
    // (B-92a4) is not "dead": the socket is adopted ALIVE, probe-pending, and the re-probe after listen settles it.
    const open = new Set();
    let socketAlive = P.alive.get(sockFile);
    if (socketAlive == null) { open.add('alive'); socketAlive = true; }

    if (!socketAlive) { retireDeadSocket(sockFile, socketPath, undefined, undefined, metaAt(sockFile)); yield; continue; }   // r10118: its record in hand   // unit 3's follow (r1050): a retire is real work (a sync meta write, a rename) — counted in its batch

    const meta = inHand ? inHand.meta : metaAt(sockFile);   // r10118: the probe's read in hand (an owed copy wins)   // r6695 (1): the late road's record is the one read at its registration (no writer reaches it while it is listed)
    // r3137 (2): a live socket whose record is UNREAD is NOT re-adopted under a new id (its pool link, its attach config and its
    // browser would be swept as another's): nothing of it is removed, and it is adopted at the next start once it reads.
    // r3245 (1): a person sees and stops what runs — it is LISTED under its SOCKET's name (never a minted id) with the words that its
    // record could not be read; it is never attached (an attach is refused by name: ws-handler), and it carries NO `sockName`, so no
    // writer reaches the record through it (a rename's whole write would restate the torn record from a stub); only its Stop names
    // its socket and its record (ws-handler endSessionBody: the socket's process ended, the record's removal remembered for its read)
    if (require('./session-meta-verdict.js').isUnread(meta)) {
      const listed = sessionFromMeta({ name: sockFile }, { mode: 'terminal', pty: null, name: sockFile, buffer: '', _remoteState: { state: 'record-unread', at: Date.now() } });   // the list row's state: the card's chip says it
      listed._metaUnread = { sock: sockFile, socketPath }; listed._webuiId = sockFile;
      activeSessions.set(sockFile, listed);
      console.log(`  ⏸ ${sockFile}: its record could not be read — LISTED under its socket's name (Stop ends it; never attached, no new id, nothing of it removed; adopted at the next start once it reads)`); yield; continue;
    }
    const id = meta.webuiSessionId || ('sess-' + (++sessionCounterRef.value) + '-' + Date.now());
    if (inHand) { if (persistNoStart(sockFile, meta, { readSessionMeta: () => ({ ...inHand.meta, ...inHand.patch }), writeSessionMeta: (s, m) => writeSessionMeta(s, m, { prev: { ...inHand.meta, ...inHand.patch } }) })) inHand.patch.heldPoolOrigin = 'no-start'; }   // the late road: over the record in hand (r6695 (1)); 主开发 r7894 (3): its forwarder hands the one thing it forwards BY NAME (prev) — persistNoStart passes the writer no options, so nothing is spread
    else persistNoStart(sockFile, meta, { readSessionMeta: metaAt, writeSessionMeta }); // r5 (r10118: its read in hand, an owed copy first): before any writer persists the boot instant as its createdAt

    // stale duplicate of a conversation another socket owns — do NOT adopt (two
    // cards); retire the husk so it can't double-write the JSONL (retireDuplicate).
    // B-92a4: never on a non-answer — an undecided set, or an unanswered socket the dedup would retire, waits probe-pending.
    const dk = ownsItsId(meta) ? dedupKey(meta) : null;
    if (dk && (((undecided.has(dk) || deferred.has(dk)) && !retireSockets.has(sockFile)) || (open.size && retireSockets.has(sockFile)))) { if (deferred.has(dk)) deferredSocks.add(sockFile); open.add('dedup'); pendingGroups.set(dk, (groupOf.get(dk) || [sockFile]).filter((sf) => !retireSockets.has(sf) || P.unanswered.has(sf))); }   // one list for every member (its reader's find: each member wrote its own)
    else if (retireSockets.has(sockFile)) { retireDuplicate(sockFile, socketPath, id, meta.claudeSessionId, undefined, null, !meta.host, null, null, meta.backend); yield; continue; }   // B-b2d3 step 2: its own ordered road (L1, L2), not awaited by the restore   // counted, as a dead socket's retire

    // B-5a4d (lane bl-keys-misc): the wrapper's ONE read at a restore (wrapperReadAtRestore, below) — the daemon pipe re-open takes the same
    // unit 2 of (g) (主开发 r6456): the read was made BEFORE LISTEN, off the loop (probeSockets' out.reads) — taken in hand here. One still
    // out (a slow disk past the probes' cap) is never asked on the loop: the survivor is LISTED until ITS OWN read lands, then registered
    // in a turn of its own (filesPending). Only a restore asked with no probe phase at all (no reads) reads as the release did
    const asked = P.reads ? (P.reads.get(sockFile) || (() => { const d = askedRead(meta, sockFile, true); P.reads.set(sockFile, d); return d; })()) : null;
    if (asked && !asked.R) { filesPending(sockFile, socketPath, meta, asked); yield; continue; }
    const R = asked ? asked.R : wrapperReadAtRestore(id, meta, path.join(SOCKETS_DIR, sockFile));
    if (asked) restoredSidecars.set(id, R.wrapperFiles.sidecar);   // the lock capture's pid witness (the wrapper's own pid), as the release's read set it
    const seedOf = asked ? R.wrapperObs : undefined;   // unit 2 of (g): the read in hand also names the pids (the finish seeds them, no second read)
    const { sessionMode, wrapperStreaming, wrapperGoal, wrapperGoalStatus, wrapperGoalElapsed, wrapperGoalTokens, bareRemote, restoredRemote, wrapperAgentTasks, wrapperTodos, savedBuffer, wrapperLoading } = R;

    if (inHand) pinFromHand(meta, sockFile, inHand); else PinRecord.restorePin(path.dirname(META_DIR), meta, sockFile, pinAtBoot(sockFile, metaAt));   // B-526c unit 2 (r1070): the record decides, written back into the meta (the late road: read off the loop, r6695 (1))
    const session = sessionFromMeta(meta, { // transport-only + per-path facts (win over the shared ones)
      ...(meta.form === 'interactive' ? { form: meta.form, _interactiveKept: meta.interactive && typeof meta.interactive === 'object' ? meta.interactive : null } : {}),   // row B-1c52: the third mode, and what was known of it (src/server/interactive-road.js)
      mode: sessionMode,
      pty: null,
      host: meta.host || null,
      _bareRemote: bareRemote,
      keeperSid: meta.keeperSid || null,
      _agentdSession: !!meta.agentdSession, // transport mechanism (2.219.0 — kill branch correctness)
      _cwdRecreated: !!meta.cwdRecreated, // B-7812: undelivered recreated-cwd agent notice survives restarts
      _remoteState: restoredRemote,
      _todos: wrapperTodos || null,
      _restoreAgentTasks: wrapperAgentTasks, // re-armed post-attach (setupSessionPty defines the watcher)
      _pendingEditor: meta.pendingEditor || null, // Ctrl+G edit in flight — re-broadcast on attach
      _prevGoal: meta.prevGoal || null, // /goal resume works across restarts
      // pending fork-id adoption survives restart — but only while the record
      // still names its source: an adopted chat fork's meta kept
      // `forkRequested: true` (the stream adoption write never re-listed it),
      // and a restored stale flag made the fork's OWN id claim nothing
      _forkRequested: restoredForkPending(meta),
      _resumeSpawn: !!meta.resumeSpawn, // implicit-fork adoption stays armed across restarts (B-b87b)
      _sawFirstId: !!meta.sawFirstId,
      _dialDeviceId: meta.dialDeviceId || null,
      _bridgePort: meta.bridgePort || null,
      _dialReversePort: meta.dialReversePort || null, // VIBESPACE_API back-tunnel, re-owned at the next dial-in (audit #49)
      hostName: meta.hostName || null,
      name: meta.name || sockFile,
      backend: meta.backend || 'claude',
      backendSessionId: meta.backendSessionId || meta.claudeSessionId || null,
      sourceKind: meta.sourceKind || null,
      agentKind: meta.agentKind || 'primary',
      agentRole: meta.agentRole || '',
      agentNickname: meta.agentNickname || '',
      parentThreadId: meta.parentThreadId || null,
      forkedFrom: meta.forkedFrom || null,
      copiedFrom: Array.isArray(meta.copiedFrom) ? meta.copiedFrom.slice() : null,   // row B-98ea unit 3 M3: the ids it was copied from, kept across a restart
      _modelLocked: !!meta.modelLocked,
      _lockedModel: meta.lockedModel || null,
      _lockedContext: require('../lock-context.js').lockContextOf(meta.lockedContext),   // B-6c55
      _spawnContext: require('../lock-context.js').lockContextOf(meta.spawnContext),     // B-6c55: what the spawn commanded
      _settingsFileGoverns: Array.isArray(meta.settingsFileGoverns) && meta.settingsFileGoverns.some((k) => typeof k === 'string') ? [...SFW.GOVERNED_KINDS] : [],   // B-8dcf item two — a governing file governs EVERY kind (batch 21's cure 3: a 2.369.410 meta holds only the kinds that stood down at its start)
      _initialGroupId: meta.taskId || null, // group spawned into; belonging is live-derived, this only covers the pre-bind window
      _initialGroupIds: spawnGroupIds(meta), // lane new-session-form: every group it was spawned into (meta `taskIds`; an older meta's one `taskId`)
      _letGoThreads: letGoThreadsOf(meta.letGoThreads), // 主开发 r15104: the threads its ended programs ran (letGoThread)
      _letGoAt: Number.isFinite(meta.letGoAt) ? meta.letGoAt : null, // row B-34bd: when the last of them was let go (null: a record of an older release)
      _poolMark: meta.poolMark && typeof meta.poolMark.pool === 'string' && /^pool-[0-9a-f]{6,32}$/.test(meta.poolMark.pool) ? { pool: meta.poolMark.pool } : null, // B-4373 unit B: the pool mark's MIRROR (its one home: src/server/pool-marks.js)
      _heldPoolMember: typeof meta.heldPoolMember === 'string' ? meta.heldPoolMember : null, // the pool member the surviving (non-hot) process holds (design-reset-credits r2)
      _poolFallback: poolFallbackOf(meta), // B-d578 F2: the record of a move onto the pool's fallback provider (its first member and model) — the surviving process stays on the fallback
      _poolFallbackDwell: Number(meta.poolFallbackDwell) || null, // B-d578 F3a: a conversation the pool moved back is not moved onto the fallback again for one dwell
      _heldPoolOrigin: heldOriginOf(meta), // r4: a ledger-derived stamp stays 'ledger'; a meta that never recorded its start cannot be answered by the ledger
      _authAtSpawn: meta.authAtSpawn || null,
      _apiKeySource: meta.apiKeySource || null, // CLI-confirmed auth (init record); backfilled from the buffer below when absent
      sockName: sockFile,
      socketPath,
      buffer: savedBuffer,
      // the harness's OWN last word on record in that ring (lane parked-ask-stall, a fleet pod): a turn
      // parked on a permission ask restores as `requires_action` — waiting on the user, the session list's
      // 'waiting' dot, the attach's turn state — not a bare sidecar `streaming:true` that every reader took
      // for "thinking"; and (B-ba09) the streaming FLAG is that word's too — an idle ring restores NOT
      // streaming whatever the derived sidecar says (the sidecar only for a CLI that never says a word)
      ...restoredStreaming(savedBuffer, wrapperStreaming),
      _goal: wrapperGoal,
      _goalStatus: wrapperGoalStatus,
      _goalElapsed: wrapperGoalElapsed,
      _goalTokensUsed: wrapperGoalTokens,
      _resumeLoad: wrapperLoading || null,   // r12958's named cure: the line and its Cancel stand again after a restart mid-load
    });
    session._stampOnRecord = stampOnRecordOf(meta);   // r11389: the stamp on the record, as this restore read it
    Object.assign(session, startBack(session, meta));   // 主开发 r15104 (a), row B-16eb: what its start still owes its groups is in its record; one of an older release owes while it has no id of its own, and that is written now
    Object.assign(session, standingBack(session, meta), { _startGave: startGaveOf(meta.startGave) });   // row B-0848: which of its three standings the window was in, and what its start gave
    if (session._birthBind && !('startOwes' in meta)) { if (inHand) inHand.patch.startOwes = session._birthBind; patchSessionMeta?.(sockFile, { startOwes: session._birthBind }, { durable: true })?.catch?.(() => { }); }
    applyWrapperRead(session, id, meta, R, inHand);   // B-5a4d: the kept pictures, the normalizer, the read's end — the same on the pipe re-open
    if (!session._apiKeySource && savedBuffer) { const src = lastApiKeySource(savedBuffer); if (src) billingRead.set(session, src); }   // r1487: read here, written by the backfill
    activeSessions.set(id, session);
    require('./sent-record.js').restoredFor(session); require('./turn-log.js').back(session);   // B-9a2e part 2: its id was reported before the restart (unless it may still change) · row B-5418: what became of the turn that ran as the hub went
    forgetOpened(session, dialBridge.openedProgram?.(id), inHand);
    if (letGoThread(id, session, dialBridge.openedProgram?.(id)) && inHand) Object.assign(inHand.patch, letGoPatchOf(session));   // r15077: its new program was opened before this registration (the late road writes over its record in hand)
    session._webuiId = id; // per-session pool link key (plan C) — the id the session is registered under
    session._spawnModel = meta.spawnModel || null; session._pickedModel = meta.pickedModel || null; session._pickedModelAt = meta.pickedModelAt || 0; Object.assign(session, require('./model-ask.js').hydratedFacts(meta)); session._servedViaFallback = restoredFallback(meta); // plan C model ladder survives restarts — and so does the classifier reroute (r3 §7)
    session._msgReachability = meta.msgReachability || null; // Channels v1 per-session reach override survives restarts
    session._lastRequestAt = Number(meta.lastRequestAt) || undefined; // lane cache-warmth-tiles r1a′: the last model request survives a restart (the prompt cache does)
    session._lastRequestMember = (typeof meta.lastRequestMember === 'string' && meta.lastRequestMember) || null; // r3: and the member that served it (where the cache lives)
    session._taskRecords = (meta.taskRecords && typeof meta.taskRecords === 'object') ? meta.taskRecords : null; // 2.369.140: the live-only task records survive the restart
    session._artifacts = (meta.artifacts && typeof meta.artifacts === 'object') ? meta.artifacts : null; // lane artifacts-model: the deliverable rows (the user's saves live only here) survive the restart
    session._helperAskedAt = (meta.helperAskedAt && typeof meta.helperAskedAt === 'object') ? meta.helperAskedAt : null; // verify r3: each waiting helper ask's first-seen instant — the 60 s inbox clock survives the restart
    queue.push([id, socketPath, session]);   // B-cd4b: its pty attach in the bounded batches below (it is in the live set now)
    if (seedOf !== undefined) (inHand ? inHand.seeds : seeds).push([id, session, seedOf]);   // r6695 (8): a late survivor's seed is its own (the finish's are never taken by it)
    if (open.size) pendingProbes.set(sockFile, { id, session, socketPath, q: open, wid: widOf(meta) });   // wid (r7934 (2)): the dead run's facts are read by THIS id — the re-probe reads no meta on the loop for it

    console.log(`  ✓ Reconnected: ${id}`);
    yield;
  }
  }
  // unit 2 of (g) (主开发 r6456): A SURVIVOR WHOSE READ IS STILL OUT — LISTED under its socket's name with its words (the record-unread
  // road's listing, r3245 (1): never attached, every act but Stop refused by name, no sockName so no writer reaches its record; its
  // reason `files`, the page's chip «its files are still being read»), NOTHING OF IT REMOVED. When ITS OWN read lands, it is registered
  // in full in a turn of its own (the same registration, its own list and attach queue) — unless a person stopped it meanwhile
  let backfilled = false;
  function filesPending(sockFile, socketPath, meta, asked) {
    const listed = sessionFromMeta({ name: meta.name || sockFile, cwd: meta.cwd }, { mode: 'terminal', pty: null, name: meta.name || sockFile, buffer: '', _remoteState: { state: 'files-reading', at: Date.now() } });
    listed._metaUnread = { sock: sockFile, socketPath, why: 'files', id: meta.webuiSessionId || null, name: meta.name || null, remote: !!meta.host, backend: typeof meta.backend === 'string' && meta.backend ? meta.backend : null, conv: restoredForkPending(meta) ? null : meta.claudeSessionId || meta.backendSessionId || null }; listed._webuiId = sockFile;   // `conv` (r17296): whose end its own end is (conversation-ops noteEnd)   // r11870 C6: its harness, handed to its end (the wrapper's stated bound)   // r6695 (3) (6): its record WAS read — its name, where it ran and the id its own wrapper files carry
    activeSessions.set(sockFile, listed);
    openRoad(roads.late, meta.webuiSessionId || sockFile, meta);   // r10918: its road open until its own registration
    broadcastActiveSessions();   // the list's ONE notify point (test-architecture §104a): the listing enters the list
    console.log(`  ⏳ ${sockFile}: its wrapper's files are still being read (past the probes' ${P.closesMs || PROBE_CAP_MS + PROBE_MORE_MS} ms) — LISTED under its socket's name (never attached, nothing of it removed); registered when its own read lands`);
    asked.landed.then(() => lateInHand(socketPath, meta, sockFile)).then((pre) => loopTurn(() => step('restore-late', () => lateRegister(sockFile, listed, meta, pre))));
  }
  // r6695 (1): what the late registration needs besides the read that landed, read OFF the loop: the socket's look and the pin record
  async function lateInHand(socketPath, meta, sockFile) {
    let sockOk = true, sockErr = null; try { await fs.promises.stat(socketPath); } catch (e) { sockOk = e && e.code === 'ENOENT' ? false : null; sockErr = (e && e.code) || 'an error'; }   // r6829: only «not there» ends it; another error (a flaky mount) keeps it listed
    let pin = null; try { pin = await pinInHand(meta, sockFile); } catch { pin = null; }
    return { sockOk, sockErr, pin };
  }
  // r10918: ITS ROAD CLOSES when its late registration ends any way but «stays listed» (registered under its id, ended, stopped, replaced)
  function lateRegister(sockFile, listed, meta, pre) {
    const roadId = (listed._metaUnread && listed._metaUnread.id) || sockFile;
    try { lateRegisterNow(sockFile, listed, meta, pre); } finally { if (activeSessions.get(sockFile) !== listed || listed._exitAsked) closeRoad(roadId, pre && pre.sockOk === false && !listed._exitAsked && meta.host && keptChat(meta) ? awaited({ ...meta, orphanedAt: Date.now() }, 'late') : null); }   // (row B-7c5e: its socket here is gone, and that machine has said nothing of its run: awaited since now)
  }
  function lateRegisterNow(sockFile, listed, meta, pre) {
    if (activeSessions.get(sockFile) !== listed || listed._exitAsked) return;   // stopped (or replaced) while its files were read — a Stop in flight too (its end awaits the process reader before the listing leaves): nothing to register
    // r6829 / r6937 (3): a socket whose look failed with another error than «not there» (an input-output error of a flaky mount) STAYS
    // LISTED — nothing ended, nothing removed — said ONCE here; what ends that listing is a person's Stop or the next start
    if (pre && pre.sockOk === null) { if (listed._metaUnread) listed._metaUnread.stays = true;   /* row B-6cfa: nothing of this start brings it back, and its window says so */ roads.stays.add((listed._metaUnread && listed._metaUnread.id) || sockFile); console.log(`  ⏳ ${sockFile}: its files were read, but its socket could not be looked at (${pre.sockErr}) — it STAYS LISTED, nothing of it removed, until a person stops it or VibeSpace starts again`); return; }
    try { require('./journal-head.js').endLife(listed); } catch { }   // B-54e3 round 395 R7: the listing's kept head's life ends with it
    try { exitProxyRef.onSessionEnd?.(listed, sockFile); } catch { }   // the LISTING's id leaves the live map (the exit path's rule: THE ONE re-judge told first); the survivor comes back under its own id
    if (!pre || !pre.sockOk) { try { require('./conversation-ops.js').noteRun(activeSessions, sockFile, listed); } catch { } }   // it ended while it was listed (below): noted while it still is (r17296)
    activeSessions.delete(sockFile);
    loadLeaves(listed, sockFile);   // r13238 (3): a load on the listing ends with it (the survivor's attach draws its own)
    if (!pre || !pre.sockOk) {   // its socket went while its files were read: the conversation ended while listed — nothing to register (the release skips a gone socket at its registration)
      console.log(`  ✗ ${sockFile}: its socket is gone now that its files were read — it ended while it was listed; nothing registered`);
      broadcastActiveSessions();
      return;
    }
    // r6695 (1): THE LATE REGISTRATION READS NOTHING SYNCHRONOUSLY ON THE RUNNING LOOP — the socket's look and the pin record came off
    // the loop (lateInHand), the record is the one in hand, and its writes go by the store writer over it
    const queue = [], own = [], inHand = { meta, pre, patch: {}, seeds: own }, it = registerEach([sockFile], queue, inHand);
    while (!it.next().done) { }
    const late = queue.length ? queue[0][2] : null;
    if (queue.length) drainSurvivorAttaches(queue, { tRestore: performance.now(), tBuilt: performance.now(), regTurns: null });
    if (late) {
      // the start's billing backfill already ran: this survivor's source from its own read is written here (r1487's road, one session),
      // over the record in hand (r6695 (1): no read of it on the loop)
      const src = billingRead.get(late);
      if (backfilled && src && !late._apiKeySource) { late._apiKeySource = src; if (late.sockName) { try { writeSessionMeta(late.sockName, { ...inHand.meta, ...inHand.patch, apiKeySource: src }, { prev: { ...inHand.meta, ...inHand.patch } }); } catch { } } }
      if (backfilled) billingRead.delete(late);
      armRestoredCapture(late._webuiId, late);   // arming twice is a no-op
      if (finished) lookAtLate(late._webuiId, late);   // row B-8c35: the finish has looked at the others' locks by now
      // r6695 (8): ITS OWN pids from its own read in hand — the seeds the finish has not taken yet stay for the finish
      if (typeof seedWebuiPids === 'function' && own.length) seedWebuiPids(own); else refreshWebuiPids();
      if (finished) lateArms(late._webuiId, sockFile);
    }
    broadcastActiveSessions();
  }
  // r6695 (5): A LATE SURVIVOR GETS WHAT EVERY SURVIVOR GETS from the finish's one-time arms — the re-probe ladder when its own probe
  // stayed open, its sub-conversation watchers, the other harness's id recapture (a survivor registered before the finish takes them there)
  let finished = false;
  // row B-0848: which conversation the program of each Claude terminal runs, asked once the list stands (a late survivor's own then): what went on while no hub listened
  const askStanding = (only = null) => { try { require('./window-standing.js').current().askAll(only).catch((e) => console.warn(`[standing] the terminals were not asked at this start (${(e && e.code) || 'an error'})`)); } catch { } };
  function lateArms(id, sockFile) {
    if (pendingProbes.has(sockFile)) armReprobe();   // idempotent: a ladder already armed or running takes it at its next pass
    setTimeout(() => rearmSubagentWatchers(true, id), 5000);
    setTimeout(() => rearmSubagentWatchers(false, id), 20000);
    setTimeout(() => recaptureIds(5, id), 4000);
    locksLooked.then(() => askStanding(id));   // behind the look at the chats' locks, as the others are (row B-8c35)
  }
  const rearmSubagentWatchers = (retry, only = null) => {   // r6695 (5): `only` — a late survivor's own
    for (const [sid, s] of activeSessions) {
      if (only && sid !== only) continue;
      const tasks = s._restoreAgentTasks;
      if (!tasks || !tasks.length) continue;
      if (typeof s._startSubagentWatcher !== 'function') { if (!retry) s._restoreAgentTasks = null; continue; }
      s._restoreAgentTasks = null;
      // THE HELPER WATCH (incident hotfix H3): a restore's re-arm starts at each transcript's END — its earlier records are counted (off
      // the loop) and told as one count, never read into the heap and told again to every page of the parent
      for (const t of tasks) { try { s._startSubagentWatcher(t.tuid, t.agentId, 0, undefined, { fromEnd: true }); } catch {} }
    }
  };
  const finish = () => {   // B-cd4b unit 3: after the LAST registration batch (every survivor in the live set): the attaches, the said lines, the timers
  deadFactsNow = null;   // r7934 (6): the boot's map of the dead runs' facts ends with its retires (every one ran in the batches above) — no later retire reads a past boot's answer
  runKeptNow = null;   // B-882d's wider gap: the same for their kept copies
  finished = true;   // r6695 (5): a survivor registered after this takes the arms below on its own (lateArms)
  lookFirst([...activeSessions]).then(() => askStanding());   // row B-8c35 first: a terminal that brought back the conversation a chat went on in is judged by what that chat runs, and the chat has said nothing yet. No answer in time: the terminals are asked all the same
  restoreRoadsDone();   // r10918: the restore's last batch ran — its roads closed but a late survivor's own and a paired machine's (listed off the loop)
  drainSurvivorAttaches(attachQueue, { tRestore, tBuilt: performance.now(), regTurns });
  sayDead();
  if (pendingProbes.size) {
    const asked = [...pendingProbes].filter(([sockFile]) => !deferredSocks.has(sockFile));   // a deferred pair's members were answered: not «no answer»
    const named = asked.slice(0, 3).map(([sockFile]) => `${P.unanswered.get(sockFile) || 'not asked'} ${sockFile}`).join(', ');
    if (asked.length) say(`${asked.length} session(s) adopted probe-pending — no answer (${named}${asked.length > 3 ? `, +${asked.length - 3}` : ''}); asked again from ${REPROBE_MS[0] / 1000} s, never retired on a non-answer`);
    if (deferred.size) reprobePending(deferred).catch((e) => console.warn('[boot-restore] the retire of its pairs\' proven-ended members failed:', e.message));   // its groups only; the ladder armed after it
    else armReprobe();
  }

  // Populate webuiPids cache after all sessions are restored — lane hub-loop-stalls unit 1 of (g) (主开发 r6456): ONE PASS OFF THE LOOP
  // (src/server/webui-pids.js; the release read every survivor's side file again here, in the restore's own turn). Its two readers
  // below (the billing backfill's /proc probe, the 3 s environment check) await THIS pass: the child pid is there when they read
  // unit 2 of (g) (r6456 (3), r6494's said): every survivor's pids are IN HAND (the registration's read, made before listen) — SEEDED into
  // the set now, no second read of any side file; only a restore that read on the loop (no probe phase) asks the pass
  const pidsLanded = typeof seedWebuiPids === 'function' && seeds.length ? Promise.resolve(seedWebuiPids(seeds.splice(0))).catch(() => { }) : Promise.resolve(refreshWebuiPids()).catch(() => { });

  // Backfill billing identity for sessions restored WITHOUT a recorded
  // apiKeySource (spawned before tracking): chat sessions carry the init
  // record in their buffer; terminal sessions get a /proc env probe (env
  // key = definite API). One broadcast when done.
  // B-cd4b: NEVER A PROGRAM, NO READ — the LAST `apiKeySource":"…"` of the ring THIS RESTORE'S REGISTRATION read for the
  // conversation (r1487: taken at the registration, `billingRead` — nothing fed into the buffer after the attach takes it away; the
  // file resolveWrapperFiles named, the counter-collision case included — never `${id}.buf` by name). It used to
  // fork `sh -c grep … | tail -1` for EVERY restored session in ONE synchronous pass: at 80 survivors that was 80 forks of the
  // hub's whole memory in one turn — the loop held 1.6 s (the B-cd4b measure, the first test machine; the owner's hub is several
  // times that memory, and restarts at every update). A buffer is the wrapper's ≤ 500 KB ring: its lastIndexOf is well under a
  // millisecond. Until a session's value arrives, its one reader (src/harnesses/claude.js billingIdentity → the page's billing
  // chip) shows the spawn-time guess marked `guessed`, or «unknown» — never a confirmed source it did not read
  // A conversation this restore did not read (an R6 pipe re-open, a re-adopted remote keeper session) falls back to the copy it
  // holds (`s.buffer`); one with an EMPTY copy stays unset until its live stream says its init (the chip: guessed / unknown meanwhile)
  setTimeout(() => pidsLanded.then(() => {
    let changed = false;
    for (const [, s] of activeSessions) {
      if (!s.backend || capsOf(s.backend).streamProtocol !== 'stream-json' || s._apiKeySource) continue;   // the live stream said it (its own word wins)
      // r1487: the registration's own read FIRST — whatever was fed into the buffer after the attach cannot take it away; a session
      // this restore did not read (an R6 pipe re-open, a re-adopted remote keeper session) falls back to the copy it holds
      const src = billingRead.has(s) ? billingRead.get(s) : lastApiKeySource(typeof s.buffer === 'string' ? s.buffer : '');
      if (src) {
        s._apiKeySource = src;
        if (s.sockName) { try { if (patchSessionMeta) patchSessionMeta(s.sockName, { apiKeySource: src }).catch(() => { }); else writeSessionMeta(s.sockName, { ...(readSessionMeta(s.sockName) || {}), apiKeySource: src }); } catch { } }   // r10208: patched OFF the loop; the one-read write for a caller with no patch
        changed = true;
      } else if (!s._authAtSpawn && s._childPid) {
        // terminal session: env probe (only the env-key case is provable)
        try {
          const env = fs.readFileSync(`/proc/${s._childPid}/environ`, 'utf-8');
          if (env.includes('ANTHROPIC_API_KEY=')) { s._apiKeySource = 'ANTHROPIC_API_KEY'; changed = true; }
        } catch { }
      }
    }
    billingRead.clear(); backfilled = true;
    try { onBackfilled(); } catch { }   // r6937 (1): a scene's witness of the backfill (its late billing write comes after it)
    if (changed) broadcastActiveSessions();
    // r6937 (1): 3 s after the pids landed (backfillMs); a scene may shorten it (its witness above)
  }), backfillMs);

  // Re-arm live subagent monitoring for agents that span the restart: the
  // wrapper meta's task map (captured into _restoreAgentTasks above) still
  // lists them as running, but startSubagentWatcher's only live call site is
  // the task_started stream parse. The handle lands on the session when
  // setupSessionPty runs — async for agentd-restored sessions, hence the
  // delayed pass + one late retry.
  setTimeout(() => rearmSubagentWatchers(true), 5000);
  setTimeout(() => rearmSubagentWatchers(false), 20000);

  // Re-arm the backend-id capture for restored sessions still missing their id
  // (server restarted inside the create-time ~2-17s/60s capture window — those
  // retry chains died with the old process). Claude CHAT self-heals via the
  // stream parser's first-capture on the next line; claude TERMINAL and codex
  // have NO other backfill and stayed id-less for life (sessionKey '' → no
  // status/config/star binding, no transcript link). LOCAL sessions only —
  // scanning the local lock dir for a remote session false-matches (2.156.2).
  // CLAUDE: the ONE capture (src/claude-lock-capture.js), armed per restored
  // session by armRestoredCapture (above restoreSessions) — 2 s after the loop,
  // where the old recaptureIds first ran at +4 s; R6 pipe sessions arm from
  // their own re-open.
  setTimeout(() => { for (const [id, s] of activeSessions) armRestoredCapture(id, s); }, 2000);
  // CODEX: no lock file to witness — the thread candidate pick keeps its own
  // bounded re-arm.
  setTimeout(() => recaptureIds(5), 4000);

  // Warn about surviving sessions whose CLI is still running in child-session
  // mode (spawned while the server env carried CLAUDE_CODE_CHILD_SESSION —
  // e.g. a pre-fix server restarted from inside a Claude session). Those CLIs
  // keep their poisoned env until recreated: their conversations are NOT being
  // written to any transcript and will be lost on terminate+resume.
  if (process.platform === 'linux') {
    setTimeout(() => pidsLanded.then(() => {
      const affected = [];
      for (const [id, s] of activeSessions) {
        const pid = s._childPid;
        if (!pid) continue;
        try {
          const env = fs.readFileSync(`/proc/${pid}/environ`, 'utf-8');
          if (env.includes('CLAUDE_CODE_CHILD_SESSION=1')) affected.push(`${s.name} (${s.cwd})`);
        } catch {}
      }
      if (affected.length) {
        console.warn(`[env] ${affected.length} running session(s) were spawned with CLAUDE_CODE_CHILD_SESSION=1 and are NOT persisting transcripts — finish + recreate them to restore persistence:\n  - ${affected.join('\n  - ')}`);
      }
    }), 3000); // after refreshWebuiPids' pass has populated _childPid (awaited: pidsLanded)
  }
  };
  // B-cd4b unit 3 (主开发 r688 / r844): THE REGISTRATION IN BATCHES — its pass grows with the count (~1.3 ms a survivor on the first
  // test machine: 105 ms at 80, the 250 ms law alone near 190). A restore of up to REGISTER_BATCH survivors registers in this one
  // turn, as it always did; a bigger one registers REGISTER_BATCH a turn, each batch AHEAD of every other queued turn
  // (src/server/loop-turns.js `first`): the listen step's rest ('listen-rest', asked by server.js right after this returns) runs only
  // after the LAST batch, and the front holds every new connection until it has run (src/server/tls.js turn) — nothing asks for a
  // survivor before the live set is whole. The attaches, the said lines and the timers follow the last batch (finish). Only the
  // FIRST batch is in the live set when restoreSessions returns; the rest arrive before the listen step's rest. A batch counts every
  // survivor that did real work — a retired dead or duplicate socket too. Between two batches the hub's one-second digest may
  // broadcast a partial roster: nothing reads it (the front holds every page until the step's last turn). Past the front's 5 s
  // bound (thousands of survivors: about 3 800 at 32 a turn of ~42 ms) the hold lets go between two batches — the live set is
  // not yet whole then (src/server/tls.js says the same).
  const it = registerEach();
  if (sockets.length <= REGISTER_BATCH) { while (!it.next().done) { } regTurns.n = 1; finish(); return; }
  const oneBatchNow = () => {
    const t0 = performance.now(); let n = 0, done = false;
    while (n < REGISTER_BATCH) { if (it.next().done) { done = true; break; } n++; }
    const ms = performance.now() - t0; regTurns.n++; if (ms > regTurns.longest) regTurns.longest = ms;
    if (done) finish(); else loopTurn(() => step('restore-batch', oneBatch), { first: true });   // the later batches named in the boot trace
  };
  const oneBatch = () => { try { oneBatchNow(); } catch (e) { roadsNotKnown(`a registration batch threw: ${(e && e.message) || e}`); throw e; } };   // r10918: a batch that throws leaves the roads not known
  oneBatch();
}

// ── R6: the RE-OPEN of local daemon PIPE sessions (agentdPipe metas) — r10230: NOT at a start ──
// These sessions have NO dtach socket — the daemon supervises the wrapper and
// survives server restarts by itself. Restore = re-open the pipe by sid with
// the daemon's offset-reattach; failure leaves the meta for the view-only
// rescue (never deletes — the transcript is intact either way).
// r10140: the folder is read OFF the loop (opendir; `pipeScanReads` records a turn — a hundred thousand records is an ordinary folder).
// r10230 (主开发, the pipe unit's full round wf_6fdae69f): NOTHING IS RE-OPENED AT A START, for every record alike, none touched. The
// re-open at a start was DEAD in the release: create() runs at server.js ~462 while its `const hosts` is declared only at ~996, so the
// scan's first pipe record threw («hosts.device is not a function») and nothing was re-opened; read off the loop it became HALF alive —
// a record's fate was its place in the folder (the local device is set only in the listen step's callback). Now the scan only COUNTS
// and NAMES, in ONE journal line, with the records that could not be read or parsed. The re-open (reopenPipeSession, below) is a
// function no start calls — a prerequisite of agentd.localPipeSessions' activation, its order designed there (before the listen
// step's sweeps; an attach or a Resume waits for it)
async function restoreAgentdPipeSessions() {
  let dir; try { dir = await fs.promises.opendir(META_DIR); } catch (e) { console.warn(`[restore] daemon pipe sessions: the meta folder could not be listed (${(e && e.code) || e}) — none re-opened at a start`); return; }
  const reads = Math.min(64, Math.max(1, Math.floor(Number(pipeScanReads)) || 8));   // THE BOUND a turn (the seam, clamped finite)
  const counted = () => ({ n: 0, first: [] }), note = (L, name) => { L.n++; if (L.first.length < 3) L.first.push(name); };   // r10319: a COUNT and the first three names, never every name
  const pipes = counted(), unread = counted(), unparsed = counted();
  const handle = async (batch) => {
    const got = await Promise.all(batch.map((mf) => fs.promises.readFile(path.join(META_DIR, mf), 'utf-8').then((t) => [mf, t], (e) => [mf, e && e.code === 'ENOENT' ? undefined : null])));   // gone since the listing (ENOENT): not «could not be read»
    if (onPipeScanTurn) onPipeScanTurn(got.length);   // the seam: the records THIS loop turn handles
    for (const [mf, text] of got) {
      if (text === undefined) continue;   // removed between the listing and the read
      if (text === null) { note(unread, mf); continue; }
      if (!text.includes('"agentdPipe"')) continue;   // its one writer (ws-create.js, JSON.stringify) spells the key so: a record that is no pipe session's is never parsed
      let meta = null; try { meta = JSON.parse(text); } catch { note(unparsed, mf); continue; }
      if (meta && meta.agentdPipe) note(pipes, mf.slice(0, -5));
    }
  };
  let names = [];
  for await (const ent of dir) {
    if (!ent.name.endsWith('.json')) continue;
    names.push(ent.name);
    if (names.length >= reads) { const b = names; names = []; await handle(b); }
  }
  if (names.length) await handle(names);
  const first = (L) => `${L.first.join(', ')}${L.n > 3 ? `, +${L.n - 3}` : ''}`;
  if (pipes.n || unread.n || unparsed.n) console.warn(`[restore] ${pipes.n} daemon pipe session(s) NOT re-opened at a start${pipes.n ? ` (${first(pipes)})` : ''} — the re-open waits for agentd.localPipeSessions' activation, its order designed there${unread.n ? `; ${unread.n} record(s) could not be read (${first(unread)})` : ''}${unparsed.n ? `; ${unparsed.n} pipe record(s) could not be parsed (${first(unparsed)})` : ''}`);
}
/** The re-open of ONE daemon pipe session from its record — NO START CALLS IT (r10230): kept for agentd.localPipeSessions' activation,
 *  which owes its order. The suites that drive it call it directly (test-chat-ring, test-fork-groups ⑥) */
function reopenPipeSession(sockFile, meta) {
    const id = 'sess-' + sockFile.replace(/^cw-/, '');
    if (activeSessions.has(id)) return;
    const metaAt = (s) => { if (owedMeta) { const o = owedMeta(s); if (o !== undefined) return o; } return meta; };   // its record in hand: an owed copy first
    persistNoStart(sockFile, meta, { readSessionMeta: metaAt, writeSessionMeta }); // r5
    PinRecord.restorePin(path.dirname(META_DIR), meta, sockFile, pinAtBoot(sockFile, metaAt));   // B-526c unit 2 (r1070): the record decides, written back into the meta (r10208: its record in hand)
    const session = sessionFromMeta(meta, { // transport-only + per-path facts (win over the shared ones)
      mode: 'chat', backend: meta.backend || 'claude',
      name: meta.name || 'Session', sockName: sockFile,
      buffer: '', taskId: meta.taskId || null,
      _poolMark: meta.poolMark && typeof meta.poolMark.pool === 'string' && /^pool-[0-9a-f]{6,32}$/.test(meta.poolMark.pool) ? { pool: meta.poolMark.pool } : null, // B-4373 unit B: the pool mark's MIRROR (its one home: src/server/pool-marks.js)
      _heldPoolMember: typeof meta.heldPoolMember === 'string' ? meta.heldPoolMember : null, // design-reset-credits r2: the member the surviving pipe process holds
      _poolFallback: poolFallbackOf(meta), // B-d578 F2: the record of a move onto the pool's fallback provider
      _poolFallbackDwell: Number(meta.poolFallbackDwell) || null, // B-d578 F3a: the dwell after a move back
      _heldPoolOrigin: heldOriginOf(meta), // r4: a ledger-derived stamp stays 'ledger'; a meta that never recorded its start cannot be answered by the ledger
      backendSessionId: meta.claudeSessionId || meta.backendSessionId || null,
      _forkRequested: restoredForkPending(meta), // a pending fork re-opened by the daemon still adopts its own id (parser or lock capture) — round 3
      copiedFrom: Array.isArray(meta.copiedFrom) ? meta.copiedFrom.slice() : null,   // row B-8893: as on the two roads a start takes today
      agentdSession: true, keeperSid: id, agentdPipe: true,
      _spawnModel: meta.spawnModel || null, _pickedModel: meta.pickedModel || null, _pickedModelAt: meta.pickedModelAt || 0, ...require('./model-ask.js').hydratedFacts(meta),
      _servedViaFallback: restoredFallback(meta), // the classifier reroute survives a restart (r3 §7)
      _lastRequestAt: Number(meta.lastRequestAt) || undefined, // lane cache-warmth-tiles r1a′: the last model request survives a restart
      _lastRequestMember: (typeof meta.lastRequestMember === 'string' && meta.lastRequestMember) || null, // r3: and the member that served it
      _msgReachability: meta.msgReachability || null,
    });
    session._stampOnRecord = stampOnRecordOf(meta);   // r11389: the stamp on the record, as this restore read it
    Object.assign(session, startBack(session, meta));   // row B-16eb: what its start still owes its groups outlives a restart on this road too (a fork that waits for its first message)
    Object.assign(session, standingBack(session, meta), { _startGave: startGaveOf(meta.startGave) });   // row B-0848: which of its three standings the window was in, and what its start gave
    hosts.device(null).then(async (dm) => {
      // B-5a4d (lane bl-keys-misc): A DAEMON THAT ATTACHES AT ITS FILE's END re-opens the session through the dtach road's OWN read —
      // the wrapper's history file (its held copies: they never go to stdout), the turn's state, the normalizer — and its catch-up and
      // fence; the daemon then sends only what is said from the attach. AN OLDER DAEMON keeps the release's road (no read; the history
      // file's size as its offset), said: a read beside its replay of the session's whole stdout would draw the history twice
      const atEnd = typeof dm.pipeAttachEnd === 'function' && await dm.pipeAttachEnd().catch(() => false);
      // r5757 (1): only a wrapper that answers a FENCE closes the window between this read and the daemon's attach at its end (every
      // line it says is in its file before it is said) — a wrapper that answers none keeps the release's road, said
      // unit 2 of (g) (主开发 r6456): the pipe re-open's read OFF the loop too (the same fold); the order stays read, catch-up, open
      const R = atEnd ? await wrapperReadOffLoop(id, meta, null) : null;
      if (R) restoredSidecars.set(id, R.wrapperFiles.sidecar);   // the lock capture's pid witness, as the release's read set it
      // r5852 (3): THE OFFSET IS CHOSEN AFTER THE CATCH-UP IS KNOWN — the attach at the END only where the read, its catch-up (the SAME turn
      // as the attach below, as on the dtach road) and a FENCE join it; a catch-up skipped, or a wrapper with no fence, keeps the release's
      // numeric offset (never «end» with nothing to join it), said
      const caught0 = R && R.restoreBuf && R.restoreBuf.fence ? catchUpOf(R.restoreBuf) : null;
      const fence0 = R ? restoreFenceOf(R.restoreBuf, caught0) : null;
      const fenced = !!fence0;
      let offset = 0, caught = null, fence = null;
      if (fenced) {
        Object.assign(session, { buffer: R.savedBuffer, ...restoredStreaming(R.savedBuffer, R.wrapperStreaming), _goal: R.wrapperGoal, _goalStatus: R.wrapperGoalStatus, _goalElapsed: R.wrapperGoalElapsed, _goalTokensUsed: R.wrapperGoalTokens, _resumeLoad: R.wrapperLoading || null, _todos: R.wrapperTodos || null, _restoreAgentTasks: R.wrapperAgentTasks });
        applyWrapperRead(session, id, meta, R);
        caught = caught0; fence = fence0;
      } else {
        try { offset = fs.statSync(path.join(BUFFERS_DIR, id + '.buf')).size; } catch { }
        const why = !atEnd ? 'its device agent does not attach at its file\'s end (an older agent)'
          : !(R && R.restoreBuf && R.restoreBuf.fence) ? 'its wrapper answers no fence (an older wrapper, or its sidecar unread) — the window between the read and the attach cannot be closed'
          : `what it wrote since the restore's read is not caught up (${(caught0 && caught0.skipped) || 'its read did not end'}) — nothing would join an attach at its end`;
        console.warn(`[restore] daemon pipe session ${id}: ${why} — re-opened as before (the release's road)`);
      }
      const h = await dm.openPipeSession({ sid: id, offset: fenced ? 'end' : offset });
      // the SAME duck as ws-create's R6 create path (it was a verbatim one-slot
      // twin that dropped the liveness stamp — B-ae4b)
      const shim = pipePtyShim(h);
      activeSessions.set(id, session); oweRestoredPin(session);
      require('./sent-record.js').restoredFor(session); require('./turn-log.js').back(session);   // B-9a2e part 2: its id was reported before the restart (unless it may still change) · row B-5418: what became of the turn that ran as the hub went
      session._webuiId = id;
      if (!fenced) require('./press-road.js').askedBack(session, id, meta.modeAsked);
      setupSessionPty(session, id, shim, fenced ? { catchUp: caught && caught.text ? caught : null, fence } : undefined); require('./press-road.js').askedAgain(session, id);
      if (fenced) session._restoreBuf = null;   // B-cd4b: attached
      broadcastActiveSessions();   // lane human-cli (test-architecture §104): a re-opened pipe session reaches the list's ONE notify point — the web and the person's index learn it now, not at the next unrelated broadcast
      console.log(`[restore] re-opened daemon pipe session ${id}`);
      armRestoredCapture(id, session); lookAtLate(id, session); // a pipe session's capture arms from its own re-open (the sweep above may run before it)
      // r5757 (3): an attach at its END to a conversation that has already ENDED brings nothing more — not even its exit line (it is
      // before the end). The hub learns it from the open's own answer (`exited`, the daemon's record of the child's exit) and ends the
      // session on the shim's OWN exit road, as the child's exit would (a handle with no `ready`: nothing to read)
      if (h.ready && typeof h.ready.then === 'function') h.ready.then((r) => { if (r && r.exited !== undefined && r.exited !== null) { console.log(`[restore] daemon pipe session ${id}: it had ENDED (code ${r.exited}) — ended from the open's answer`); try { h.onExit(Number(r.exited) || 0); } catch { } } }, (e) => {
        // B-5a4d follow (主开发 r5757): an attach the daemon REFUSED (its end could not be read) is said, and the session is the dtach road's
        // failed attach: no pty, the reason kept — a send says it in these words (src/server/user-input.js), never «sent» into a dead channel
        const why = String((e && e.message) || e).slice(0, 200);
        console.warn(`[restore] daemon pipe session ${id}: its attach was refused (${why}) — not reconnected; a send says it`);
        if (session.pty === shim) session.pty = null;
        session._attachFailed = why;
      });
    }).catch((e) => console.warn(`[restore] daemon pipe session ${id} not re-opened (view-only rescue covers it): ${e.message}`));
  }
restoreAgentdPipeSessions().catch((e) => console.warn('[restore] agentd pipe scan failed:', e.message));   // r10140: off the loop (its own turns) · r10230: it counts and names, it re-opens nothing

// ── B-1525 second half: boot AUTO RE-ADOPT of orphaned remote keeper sessions ──
// Pod-level death kills every local dtach; the dead-socket cleanup preserves
// REMOTE sessions' metas as .orphan files. For each orphan whose keeper child
// (the remote claude) is STILL ALIVE on its ssh host, respawn the local
// transport half attached to the SAME keeper sid — the session comes back
// LIVE by itself (the userL manual-surgery class, automated).
// Attach ≠ create, which keeps this spawn MINIMAL and safe:
//  - keeper `run <sid> <offset>` on a LIVE sid only ATTACHES (never spawns a
//    claude) → billing env and tools shipping are irrelevant here;
//  - session.agentToken REUSES the original vsst_ value, so the remote
//    claude's baked env token maps straight onto the re-adopted session;
//  - the remote claude's baked VIBESPACE_API port is read from its
//    /proc/<pid>/environ and the new `ssh -R` binds the SAME port, so the
//    agent tools' back-tunnel heals completely.
async function readoptOrphanKeeperSessions() {
  let leave = () => { };
  try {   // r11273 G3 (a): «the re-adoption has read its records» is set on EVERY way this pass ends (the finally below), the early ones too
  await whenRoadsKnown();   // r10918 / r11153 F2: its answers close the roads the listing opened — it waits for the roads' fact (bounded: F4 (ii))
  leave = await orphanPass();   // (it reads such records and takes away those it kept)
  const marked = await keepOrphanMarks();   // 主开发 r7941 (3): FIRST — a mark needs no machine, no listener and no hosts read
  leave();
  // r10918: kept stopped by its mark — the hub's own fact closes its road. r11153 (the follow's find): HERE, not in the pass below — a
  // mark that lands CONSUMES its orphan record (its file unlinked), so the pass's listing never meets it and its road stayed open
  for (const f of marked) closeRoad(orphanIdOf(f, null));
  await require('./agent-listener.js').ready(); // lane lg-remote-hardening (D8b): a re-adopted session's -R ends at the door, never the hub's port for its life
  let files = [];
  roads.readoptRead = true;   // r11153 F3: from here a record made an orphan later has no road — this process brings it back no more
  try { files = fs.readdirSync(META_DIR).filter((f) => f.endsWith('.json.orphan')); } catch { return; }
  if (!files.length) return;
  // the B-f276 remainder's cure (主开发 23:20Z, its audit): while hosts.json is HELD no orphan's machine can be named — its one caller
  // (server.js, the boot's 8 s timer) WAITS for the read (the get threw here: the boot's one pass ended, and a later resume killed
  // the still-running remote agent it would adopt); a pass run while held anyway adopts nothing
  if (hosts.held && hosts.held()) return;
  const { execFile } = require('child_process');
  // B-3972 unit (ii-c) (主开发 r11806 (B), r11876 (4)): THE RESTORE RIDES THE ONE BUILDER — its probe and its line are FIXED scripts, the
  // keeper's id from the record is ENCODED like every other piece (a hand-edited id, or one outside every alphabet of the hub's, is
  // probed and RESTORED whole — never split by a login shell, never dropped in silence)
  const RC = require('../remote-command');
  const sshOut = (h, script, args) => new Promise((resolve) => {
    try {
      execFile('ssh', [...hosts.sshArgs(h, { multiplex: true }), '--', RC.remoteCommand(script, args)],
          { env: hosts.sshEnv(), timeout: 15000, maxBuffer: 256 * 1024 }, (err, out) => resolve(err ? { out: null, code: err.killed ? null : err.code } : { out: String(out || ''), code: 0 }));   // r10918: the probe's own exit (3 / 4: the machine says its keeper is gone)
      } catch (e) { console.warn(`[boot] an orphan's probe could not be built (${(e && e.code) || e}) — left for a later boot`); resolve({ out: null, code: null }); }
  });
  let adopted = 0, met = null; const behind = new Set(), dark = new Set();   // (row B-7c5e: the records no window comes back of are asked for behind the others, and a machine that did not answer is asked about them no more in this pass)
  for (const f of files) {
    if (met) leftOpen(orphanIdOf(met, null)); met = f;   // row B-1137: done with the record before this one, whichever way
    if (adopted >= 8) break; // per-boot cap — a huge orphan pile shouldn't storm hosts
    leave();
    if (marked.has(f)) continue;   // r7941 (3): kept STOPPED with its mark — never re-adopted (an attach would only say the mark again)
    let meta = null;
    let rawMeta = null; try { rawMeta = fs.readFileSync(path.join(META_DIR, f), 'utf-8'); } catch { continue; }   // gone since the listing (or unreadable this pass)
    try { meta = JSON.parse(rawMeta); } catch { closeRoad(orphanIdOf(f, null)); continue; }   // r11273 G3 (b): bytes that do not parse — no road brings it back this process
    { const id = orphanIdOf(f, meta); if (roads.orphans.has(id) && !roads.convs.has(id)) openRoad(roads.orphans, id, meta); }   // row B-0b2c: a record that could not be read at the listing names its conversation now
    if (!mayComeBack(meta)) ticksStay(f, meta);
    if (!keptChat(meta)) { closeRoad(orphanIdOf(f, meta)); continue; }   // r10918: no road brings it back (a terminal's program is src/server/dial-holds.js's to know; a chat that no keeper holds went with its line)
    const h = machineOf(meta);   // (a machine removed is this record's matter alone: the real list THROWS for it, which ended the pass, and every record behind this one stayed where it was)
    if (!h || h.transport === 'dial') { closeRoad(orphanIdOf(f, meta), awaited(meta, h ? 'dial' : 'gone')); continue; } // dial pipe re-adopt is a separate path — r11153 F1: a machine no longer among the hosts, or on a dial link (no road of this hub reads its keeper record): no road brings it back. Its run may stand there all the same (row B-7c5e)
    // A live session already tracking this conversation wins — never double up
    const its = ownsItsId(meta), lives = () => { const on = [...activeSessions.values()].filter((s) => windowOn(meta, s)); if (on.some((s) => tookPlace(meta, s))) { heirsOf(orphanIdOf(f, meta), meta, on); ticksStay(f, meta); } return on.length > 0; };
    // a person's Resume of it on its way: its window enters the live set only at its end (one that names no machine holds that word, beside the one of the machine it was found on: src/ws-create.js)
    const onItsWay = () => its && [meta.host, ''].some((h) => require('../ws-create.js').resumeInFlight(meta.backend || 'claude', meta.claudeSessionId, h));
    if (lives()) continue;   // r10918: it is live already
    if (!keeperChat(meta)) { if (!behind.has(f)) { closeRoad(orphanIdOf(f, meta), awaited(meta, 'silent')); if (!meta.endedThere) { behind.add(f); files.push(f); } continue; } if (dark.has(meta.host)) continue; }   // (row B-7c5e: no line of this hub goes into it: closed for the removers; its machine is asked below as any other's)
    // DOES IT STILL RUN? By the run's own id, in both places where that machine keeps its runs (row B-7c5e: the old keeper's folder alone was read, and every run that the machine's agent keeps was taken for ended): src/writer-sweep.js runStandsScript
    const probe = ['sh', '-c', require('../writer-sweep').runStandsScript(), 'sh', meta.keeperSid], itsId = orphanIdOf(f, meta), sent = Date.now(); roads.at = meta.host;
    const said = await sshOut(h, RC.ARGV_SCRIPT, probe), out = said.out, old = /^PID=\d+$/m.test(out || ''), kept = (/^AGENT=(own|apart)$/m.exec(out || '') || [])[1] || (old && !keeperChat(meta) ? 'keeper' : '');   // (whole lines: a login shell may say something of its own before them)
    if (said.code === null || said.code === 255) dark.add(meta.host);
    // (asked for somebody who wanted it, too: of the two asks the one sent later is the later word, and a silence takes nothing back)
    const stands = !!(kept || old), past = roads.over.get(itsId), told = roads.convs.get(itsId); if (past !== undefined && (past >= sent || !stands)) { ticksStay(f, meta); continue; }
    // r10918: only the machine's own «gone» (3, 4) closes its road; one that is down, or could not read a place, says nothing: left for a later boot
    if (!stands && (said.code === 3 || said.code === 4)) { if (told && told.why === 'runs' && told.askedAt >= sent) continue; closeRoad(itsId); ticksStay(f, meta); if (keptChat(meta) && !meta.endedThere) orphanSays({ orphan: f }, { endedThere: Date.now() }); continue; }
    if (lives()) continue;   // …or a person has resumed it while that machine was asked (one whose Resume is on its way: as its window enters the live set, `windowStands`)
    // whoever wants it in the next minutes goes by this answer (askAwaited). It lives: that is laid down first, whether a window comes back or not, also where the listing did not reach that record, or an earlier answer said that it had ended
    { const r = told || (stands ? awaited({ ...meta, endedThere: null }) : null); if (r) { heard(r, sent, stands ? 'runs' : null); roads.convs.set(itsId, r); } if (stands && (roads.over.delete(itsId) || meta.endedThere)) orphanSays({ orphan: f }, { endedThere: undefined }); }
    if (kept || !old) {
      if (kept) ticksStay(f, meta);
      if (kept || said.code === 5 || said.code === 0) console.log(`[readopt] ${meta.keeperSid} (${(meta.claudeSessionId || '').slice(0, 8)}) ${kept ? `still runs on ${meta.host}, kept by ${kept === 'apart' ? 'the agent of another hub there: no window comes back' : `${kept === 'own' ? 'the agent' : 'the old keeper'} there: no window comes back by itself, a Resume goes into that run`}` : `may still run on ${meta.host}: ${said.code === 5 ? 'a place where that machine keeps its runs could not be read, or is not there' : 'what it answered could not be read'}`}. It counts as running`);
      continue;
    }
    const rport = Number((/VIBESPACE_API=http:\/\/127\.0\.0\.1:(\d+)/.exec(out) || [])[1]) || null;
    // …a Resume that is on its way may start nothing: its person is asked first, for this very machine says that it runs there (row B-7c5e). So it is waited for, not longer than such an ask may take, and this window comes back where that one came to nothing
    for (const t0 = Date.now(); onItsWay() && Date.now() - t0 < RESUME_WAIT_MS;) await new Promise((r) => setTimeout(r, 200));
    // the machine took its time: what was written into the record meanwhile is read, and a person may have resumed that conversation. From that second question to the old record's end nothing else runs
    leave = await orphanPass();
    try { meta = JSON.parse(await fs.promises.readFile(path.join(META_DIR, f), 'utf-8')); } catch (e) { if (e && e.code === 'ENOENT') closeRoad(orphanIdOf(f, meta)); continue; }
    if (lives()) continue;
    if (onItsWay()) continue;   // …and its road closes as that window enters the live set (`windowStands`); refused, it stays open, as that of a machine that did not answer

    // sockName DERIVED from the id (2.304.0 root fix — one identity, not two;
    // see the ws-handler create path)
    const id = 'sess-' + (++sessionCounterRef.value) + '-' + Date.now();
    const sockName = 'cw-' + id.slice('sess-'.length);
    const socketPath = path.join(SOCKETS_DIR, sockName);
    const bufFile = path.join(BUFFERS_DIR, id + '.buf');
    const metaFileW = path.join(BUFFERS_DIR, id + '.json');
    // the keeper's id and the offset placeholder each ride as one argument — «__VS_OFFSET__» is letters and underscores, which the encoding
    // keeps as they are, so the wrappers' text replace still finds it in the argv (B-0bd4 U2 (r7574 (1)): the wrappers read the may-live sentinel)
    let sshArgs;
    try { sshArgs = [...hosts.sshArgs(h, rport ? { reverse: `${rport}:127.0.0.1:${require('./agent-listener.js').tunnelPort(PORT, id)}` } : {}), '-T', '--', RC.remoteCommand(restoreScript(), [meta.keeperSid, '__VS_OFFSET__'])]; } // lane lg-remote-hardening (D8b): the agent door
    catch (e) { console.warn(`[boot] orphan ${f}: its line could not be built (${(e && e.code) || e}) — left for a later boot`); continue; }
    let ptyProc;
    try {
      // THE TRANSPORT'S ENV IS BUILT (lane spawn-env-debts, 2026-10-20): agentEnv() as ws-create's r6Env (the server's,
      // with its credential drop), never the hub's whole env. The chat wrapper reads VIBESPACE_REMOTE_SID alone and hands
      // the rest to ssh; a stray identity (agentEnv keeps VIBESPACE_SESSION_TOKEN / _API / _TASK_ID for a spawn that SETS
      // them — this one sets none: the remote claude holds its own) and r6Env's ambient billing names never ride it.
      const readoptEnv = { ...agentEnv(), TERM: 'xterm-256color', VIBESPACE_REMOTE_SID: id };
      for (const k of ['VIBESPACE_SESSION_TOKEN', 'VIBESPACE_API', 'VIBESPACE_TASK_ID', 'ANTHROPIC_API_KEY', 'CLAUDE_SECURESTORAGE_CONFIG_DIR', 'CLAUDE_CODE_OAUTH_TOKEN', 'CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR']) delete readoptEnv[k];
      // THE ONE LINE (lane antigravity-spawn-argv, src/spawn/line.js): the wrapper runs `ssh …`, its names ride the env
      readoptEnv.CLAUDE_WEBUI_PORT = String(PORT); readoptEnv.CLAUDE_WEBUI_SESSION_ID = id;
      readoptEnv[HANDED_MARK] = markOf(handedNames(readoptEnv, agentEnv()));   // B-ba47's follow-up (主开发 r979): the mark = what the re-adopt handed
      const { argv } = sessionSpawnLine({ node: NODE_CMD, wrapper: CHAT_WRAPPER, bufFile, metaFile: metaFileW, exe: 'ssh', args: sshArgs });
      ptyProc = pty.spawn(DTACH_CMD, ['-c', socketPath, '-E', '-r', 'none', ...argv], {
        name: 'xterm-256color', cols: 190, rows: 45, cwd: os.homedir(),
        env: readoptEnv,
      });
    } catch (e) { console.warn(`[readopt] spawn failed for ${meta.keeperSid}: ${e.message}`); continue; }
    const session = sessionFromMeta(meta, { // transport-only + per-path facts (win over the shared ones)
      mode: 'chat', pty: null,
      host: meta.host, hostName: meta.hostName || null,
      keeperSid: meta.keeperSid,
      name: meta.name || 'Session',
      backend: 'claude',
      backendSessionId: meta.claudeSessionId || meta.backendSessionId || null,
      copiedFrom: Array.isArray(meta.copiedFrom) ? meta.copiedFrom.slice() : null,   // row B-8893: as the local road's: whom it carries on is asked of it (delivery-wake.js goesOnHereOver)
      _forkRequested: restoredForkPending(meta),   // row B-89ee: a fork that never had a message still has its source's id: what was picked for it, the account too, is not that conversation's (as at the two restores above)
      _authAtSpawn: meta.authAtSpawn || null,
      _modelLocked: !!meta.modelLocked,
      _lockedModel: meta.lockedModel || null,
      _lockedContext: require('../lock-context.js').lockContextOf(meta.lockedContext),   // B-6c55
      _spawnContext: require('../lock-context.js').lockContextOf(meta.spawnContext),     // B-6c55: what the spawn commanded
      _settingsFileGoverns: Array.isArray(meta.settingsFileGoverns) && meta.settingsFileGoverns.some((k) => typeof k === 'string') ? [...SFW.GOVERNED_KINDS] : [],   // B-8dcf item two — a governing file governs EVERY kind (batch 21's cure 3: a 2.369.410 meta holds only the kinds that stood down at its start)
      _initialGroupId: meta.taskId || null,
      _initialGroupIds: spawnGroupIds(meta),
      _remotePort: rport,
      sockName, socketPath, buffer: '',
    });
    session._stampOnRecord = stampOnRecordOf(meta);   // r11389: the stamp on the record, as this restore read it
    Object.assign(session, startBack(session, meta));   // r15104 (a), as the local road's
    const took = tookOver.get(f); tookOver.delete(f);
    if (took && !require('./conversation-ops.js').giveBack(activeSessions, took)) { Object.assign(took, { orphan: null, sockName, _webuiId: id }); session._picks = { saved: true }; session._savedAtStart = took._savedAtStart || session._savedAtStart; }   // row B-89ee: this hub laid what it owed: once
    Object.assign(session, standingBack(session, meta), { _startGave: startGaveOf(meta.startGave) });   // row B-0848: which of its three standings the window was in, and what its start gave
    session._normalizer = createMessageManager('claude', id);
    session._normEpoch = Date.now();
    session._convFacts = require('../conversation-facts.js').factsAdopted(); // lane conversation-facts: adopted with no sidecar read — unknown, never guessed
    try { session._normalizer.seedCost(costSeedOf(meta.costKept, '')); } catch { } // 2.369.402: the kept cost fold (no buffer here)
    session._normalizer.onOp((op) => broadcastToSession(session, id, { type: 'msg', sessionId: id, ...op }));
    session._normalizer.onOp((op) => require('./conversation-ops.js').heard(id, session, op));   // row B-853f
    activeSessions.set(id, session); oweRestoredPin(session);
    require('./sent-record.js').restoredFor(session); require('./turn-log.js').back(session);   // B-9a2e part 2: its id was reported before the restart (unless it may still change) · row B-5418: what became of the turn that ran as the hub went
    try { onReadopted?.(orphanIdOf(f, meta), id); } catch (e) { console.warn(`[tasks] what was done to ${id} in its Task Groups before the restart did not follow it (${String((e && (e.code || e.name)) || 'error').slice(0, 40)})`); }   // row B-34bd: a list may hold it by its session's old name
    require('./queue-putback.js').create({ getSyncStore, activeSessions }).goesOn(id, orphanIdOf(f, meta));   // row B-cf46: so does what stood in its box when this hub went down
    closeRoad(orphanIdOf(f, meta));   // r10918: re-adopted — live again, under its NEW id (a remover keyed by the old one never meets it again)
    session._webuiId = id; // per-session pool link key (plan C) — the id the session is registered under
    session._spawnModel = meta.spawnModel || null; session._pickedModel = meta.pickedModel || null; session._pickedModelAt = meta.pickedModelAt || 0; Object.assign(session, require('./model-ask.js').hydratedFacts(meta)); session._servedViaFallback = restoredFallback(meta); // plan C model ladder survives restarts — and so does the classifier reroute (r3 §7)
    session._msgReachability = meta.msgReachability || null; // Channels v1 per-session reach override survives restarts
    session._lastRequestAt = Number(meta.lastRequestAt) || undefined; // lane cache-warmth-tiles r1a′: the last model request survives a restart (the prompt cache does)
    session._lastRequestMember = (typeof meta.lastRequestMember === 'string' && meta.lastRequestMember) || null; // r3: and the member that served it (where the cache lives)
    session._taskRecords = (meta.taskRecords && typeof meta.taskRecords === 'object') ? meta.taskRecords : null; // 2.369.140: the live-only task records survive the restart
    session._artifacts = (meta.artifacts && typeof meta.artifacts === 'object') ? meta.artifacts : null; // lane artifacts-model: the deliverable rows (the user's saves live only here) survive the restart
    session._helperAskedAt = (meta.helperAskedAt && typeof meta.helperAskedAt === 'object') ? meta.helperAskedAt : null; // verify r3: each waiting helper ask's first-seen instant — the 60 s inbox clock survives the restart
    if (HEARD.current()?.goesOnAs(id, orphanIdOf(f, meta))) session._restoreBuf = { goesOn: 'file' };   // what was known of it, but for its turn: that is heard anew
    session._turnUnread = true;   // (its new wrapper reads the far stream from its first byte: till then nobody says whether its turn runs)
    require('./press-road.js').askedBack(session, id, meta.modeAsked); setupSessionPty(session, id, ptyProc, { newWrapper: true }); session._restoreBuf = null; require('./press-road.js').askedAgain(session, id); goalLook(session, id); askRuns(session, id, 60e3);   // (f) r6428: the re-adoption STARTS a new local wrapper (its predecessor's file may still be on disk)
    writeSessionMeta(sockName, { ...meta, orphanedAt: undefined, endedThere: undefined, readoptedAt: Date.now(), webuiSessionId: id, mode: 'chat' }, { bulk: true });   // 主开发 r6559 / r6682: the boot's readopt runs in a loop of orphans — no sync a conversation on the loop (its synced copy by the store writer); one orphan alone is bulk too: its old meta is unlinked right after, and a power loss before the writer's copy loses no more than the release
    try { fs.unlinkSync(path.join(META_DIR, f)); } catch { }
    leave(); adopted++;
    console.log(`[readopt] re-adopted orphan keeper session ${meta.keeperSid} (${(meta.claudeSessionId || '').slice(0, 8)}) on ${meta.host} → ${id}${rport ? ` (tools tunnel :${rport} revived)` : ''}`);
    await new Promise((r) => setTimeout(r, readoptGapMs));
  }
  if (adopted) { refreshWebuiPids(); broadcastActiveSessions(); }
  } finally {   // r11273 G3 (a): a pass that ended before its listener was ready (or on any throw) brings no record back either · row B-1137: …nor those behind its cap
    roads.readoptRead = roads.passed = true; for (const id of roads.unkept) if (roads.orphans.has(id)) closeRoad(id); leave(); for (const id of [...roads.orphans.keys()]) leftOpen(id); tellClosed(null, roads.hearPass);   // (row B-7c5e: a terminal's record that this pass did not reach, its cap met or ended early: no road brings it back either, and no machine is needed to say so)
  }
}

  liveWindowStands = windowStands;   // row B-1137: the create's word that a window entered the live set
  liveKeepExitedAfterError = keepExitedAfterError;   // B-882d: this hub's instance (session-stdout's teardown reaches it through the module)
  liveMarkAfterErrorStart = markAfterErrorStart;   // r7701 (2): the wake road's start mark, the same way
  liveKeptUnreadOf = (sock) => keptUnread.get(sock) || keepsUnsettled.has(sock);   // 主开发 r16359: a record that stands and could not be read is said as that, never as none
  liveFollowHolder = followHolder; liveKeptRecordOf = keptRecordOf; liveKeptPlaceOf = keptPlaceOf; liveMayRunYet = mayRunYet; liveMayReturn = mayReturn; liveMayRunAt = mayRunAt; liveAskAwaited = askAwaited; liveAwaitedSince = awaitedSince; liveAskAnew = askAnew;   // B-4373 slice 1a (r10995 (b)): a moved conversation's kept record, the same way
  liveLeftRecordOf = async (sock) => JSON.parse(await fs.promises.readFile(path.join(META_DIR, sock + '.json.orphan'), 'utf-8'));   // row B-8604: one file, by its name, off the loop
  liveKept = { keepMayRun, dropMayRunOf, keepEndOnOlder, holds: keptHolds, ready: loadKept };   // row B-0848: + what the kept records name · B-0bd4 U2: the teardown's road to the may-run record (session-stdout, keepMayRunNow)
  return { migrateLegacyHomeProjects, restoreSessions, restoreAgentdPipeSessions, reopenPipeSession,
    roadOf, openRoads, onRoadClosed, onPassDone, whenRoadsKnown, dialProgramOpened, dialProgramBack,   // 主开发 r10918: the roads into the live set (each remover's fact) · r15077: the dial bridge's word of a new program
    orphansSettled: () => orphanTurn,   // a test's wait: no act on a paired run's record is still out
    readoptOrphanKeeperSessions, probeSockets, probeFacts, reprobePending, probePending: () => new Map([...pendingProbes].map(([f, p]) => [f, [...p.q]])),
    stoppedSettled: () => Promise.all([...settling, endedSettle]), // the kept metas' transcript answers (settleStopped, a later start's) — a test's wait
    keepEnded, endFactsBefore, // lane end-obeys-verdict: the ONE end record — its one read before the kill, its writer (it leaves with the kept copy: consumeKeptOf below, or the stopped list's live check — 主开发 2026-11-19 03:17Z)
    stoppedSessions, keptRecordOf, forgetKept, sessionWordOf, keepBegins, keepSettles, // THE READ-BACK: the kept metas as /api/sessions' stopped rows (routes/sessions, server.js); one conversation's record (the resume verb — piece 4 reads it)
    keepMayRun, // B-0bd4 U2 (r7574 (b)): the may-run end's kept record
    keepOrphanMarks, dropMayRunOf, // 主开发 r7941 (3) / (4): the mark read back from an orphan's final record; dropped at an admitted Resume
    consumeKeptOf, keepExitedAfterError, markAfterErrorStart, followHolder,
    // r12750 s1: A TEST's READ of a kept file's queue (never a road of the product): how many changes it owes, whether a record stands
    // under them, whether a landing is recorded for the file in this life
    keptQueueOf: (file) => { const q = keptOwed.get(file); return { owed: q ? q.changes.length : 0, base: q ? isKeptRecord(q.base) : null, landed: keptOnDisk.has(file) }; } }; // B-4373 slice 1a: followHolder; B-a5a4 (2): a turn ended on a live session — its conversation's kept copy goes at once (server.js noteTurnEnd)
}
// B-cd4b (round wzvgb5033, the MUST): WHAT A SURVIVOR WROTE BETWEEN THE RESTORE'S READ AND ITS ATTACH. A dtach master DROPS what it
// reads while no client is attached (bridge-watch.js, measured). At the release the read and the attach ran in ONE turn; with the
// batches a survivor waits up to its batch (~200 ms at 80 on the first test machine, longer under load). So EVERY attach of the
// restore (a batch, a retry, a first use) reads, IN THE SAME TURN, the buffer file from where the registration's read ended — from
// the start of that read's partial last line, so the conversation receives whole records — and feeds it before the pty's first
// byte (session-stdout setupSessionPty `catchUp`). THE FILE IS NOT A TEE (round wed0m8jzl): the chat wrapper kept its ring in
// memory and REWROTE the file whole (tmp + rename) on a timer (2 s; 250 ms while a CLI follows it); only the queue's own records
// (its DURABLE_RECORDS) were written BEFORE they were said. So a line said inside the window and not yet written at the attach (a
// permission ask rode the timer) was still lost, as at the release — cured by THE WRAPPER'S HOLD (src/said-journal.js: every said line in the file before it is said, and the whole file written only now and then: row B-f955; the fence below reads the read→connect gap). No record is read twice:
// the order is read, then spawn, then connect, and dtach drops what is said before the client connects. The file also holds lines
// the live output never carries (a held copy of a person's frame): the catch-up feeds them as the registration's read holds them.
// A ring rewritten meanwhile (trimmed: shorter, the same size, or its bytes before that point changed) is searched for the read's
// last whole-line end (a ≤ 256 B guard); not found ⇒ nothing fed, said. Bounded: at most RESTORE_CATCHUP_MAX bytes are read.
const RESTORE_CATCHUP_MAX = 2 * 1024 * 1024, RESTORE_GUARD = 256;
function restoreBufOf(file, raw) {
  const lineAt = raw.lastIndexOf(10) + 1;   // the byte after the read's last '\n' (0: no whole line yet)
  return { file, len: raw.length, lineAt, guard: Buffer.from(raw.subarray(Math.max(0, lineAt - RESTORE_GUARD), lineAt)), partial: raw.subarray(lineAt).toString('utf-8'), partialBytes: Buffer.from(raw.subarray(lineAt)) };   // r1266: the partial as BYTES too (a read torn inside a many-byte character decodes to a replacement mark)
}
/** B-54e3 (主开发 r15182, r15257): AN ACP OR ANTIGRAVITY WRAPPER FROM BEFORE THE SAID JOURNAL THAT STILL RUNS (PURE) — no `caps.fence`, but it states its
 *  queue when asked (`caps.queueResync`), and its ring is that conversation's only record. Its read is marked `answers`: the dtach attach asks for that
 *  statement and closes the gap behind it (session-stdout `fence.answers`). Its file is rewritten IN PLACE, so it is read in WHOLE LINES (a half
 *  written one ends anywhere), and one not there yet is an empty read, never an unknown one. A daemon pipe keeps the release's road. → the read */
function answersOf(rb, { none = false, file, caps, backend, mode }) {
  if (mode !== 'chat' || !caps || caps.queueResync !== true || caps.fence === SJ.FENCE_VERSION || capsOf(backend).streamProtocol !== 'acp-events') return rb;
  const r = rb || (none ? restoreBufOf(file, Buffer.alloc(0)) : null);
  return r ? Object.assign(r, { wholeLines: true, answers: true }) : null;
}
/** …and its gate's word at a restore's attach: it reads on from where the catch-up's read ended. A catch-up that could not be read is no end to it
 *  (the file may have been met in the middle of its rewrite): the gate reads on from the registration's */
const restoreAnswerOf = (rb0, cu) => (rb0 && rb0.answers && !(cu && cu.text && !cu.rb) ? { rb: cu && cu.text ? cu.rb : rb0, read: restoreCatchUp, answers: true } : null);
/** B-54e3: THE GUARD's BYTES AS A REWRITTEN FILE MAY STILL HOLD THEM (PURE) — a wrapper takes an earlier hub's fence line out of its ring after ten
 *  seconds, so a hub started again within them read a guard with that line in it, found it nowhere in the next rewrite and gave the gap up:
 *  the guard itself, then without the fence's lines, then also without the line it begins inside (that may be the fence's own tail) */
const GUARD_LEAST = 64;
function guardsOf(guard) {
  const bare = guard.toString('latin1').replace(/\{"type":"_fence"[^\n]*\n/g, ''), tail = bare.slice(bare.indexOf('\n') + 1);
  return [guard, ...[bare, tail].filter((t) => t.length >= GUARD_LEAST && t.length < guard.length).map((t) => Buffer.from(t, 'latin1'))];
}
/** → null (nothing written since the read), { text, drop } (feed `text`; it begins with `drop`, the read's partial last line,
 *  which leaves the session's buffer first), or { skipped: why }. */
function restoreCatchUp(rb, { max = RESTORE_CATCHUP_MAX } = {}) {
  if (!rb || !rb.file) return null;
  let fd = null;
  try {
    fd = fs.openSync(rb.file, 'r');
    const size = fs.fstatSync(fd).size;
    const read = (at, n) => { const b = Buffer.alloc(Math.max(0, n)); const got = n > 0 ? readExactSync(fd, b, 0, n, at) : 0; return b.subarray(0, got); };   // r7700: the hub's one counted reader — short ⇒ never the guard's bytes ⇒ the ring's «rewritten» road (read again whole)
    // the read's end still where it was: its guard and its partial line, byte for byte (a ring REWRITTEN to the very same size
    // is told from an unchanged file by these bytes, never by the size alone — round wed0m8jzl)
    const pb = rb.partialBytes || Buffer.from(String(rb.partial || ''), 'utf-8');   // r1266: compared as BYTES — a partial torn inside a many-byte character (a Chinese or Japanese line) never matched as text
    const inPlace = () => size >= rb.len && read(rb.lineAt - rb.guard.length, rb.guard.length).equals(rb.guard) && read(rb.lineAt, rb.len - rb.lineAt).equals(pb);
    if (size === rb.len && inPlace()) return null;   // nothing written since the read
    let start = -1;
    if (size > rb.len && inPlace()) start = rb.lineAt;   // appended: the plain case
    else if (rb.guard.length) {   // rewritten (the ring trimmed): find where the read's whole lines ended
      const all = read(Math.max(0, size - max), Math.min(size, max));
      for (const g of guardsOf(rb.guard)) { const k = all.lastIndexOf(g); if (k >= 0) { start = Math.max(0, size - max) + k + g.length; break; } }
    }
    if (start < 0) return { skipped: `its buffer was rewritten (${rb.len} → ${size} bytes) and the read's end is not in it` };
    if (size - start > max) return { skipped: `${size - start} bytes since the read — over the ${max}-byte bound` };
    // B-cd4b (the wrapper's hold, its follow r1236): THE RESTORE READS WHOLE LINES ONLY. The file is APPENDED now (the said journal), so
    // a read can land in the middle of an append: a tail with no line end is not text yet — never fed (a consumer would hold its head,
    // and the line arriving whole after it would be lost to both). It is THIS read's partial: the fence, or the next catch-up, reads on
    // from the last line end, so that line arrives whole, once. No line end since the read ⇒ nothing to feed (null): the fence reads
    // from the read's own end, exactly what was fed. THIS read's end comes from the bytes it read (no second read of the tail): its
    // guard is the 256 bytes before that line end — this read's own, after the read's guard (which ends where `start` begins)
    const body = read(start, size - start), pfx = body.subarray(0, pb.length).equals(pb);   // does what follows begin with the read's own partial (its bytes)
    // r1266 (the law said right): WHOLE LINES ONLY WHERE THE FILE IS APPENDED AND A FENCE FOLLOWS — a journaled chat wrapper (its sidecar
    // adverts caps.fence). Every other survivor's file is fed AS READ, as the release fed it: a terminal's raw screen bytes, rewritten
    // whole by a rename (never torn) — a prompt with no line end («Overwrite existing file? [y/N] ») is the text a person must see, and
    // nothing later delivers it (no fence; a plain shell repaints nothing); an older wrapper's file. r1418 (2): a chat record whose sidecar
    // could not be read (`wholeLines`) takes whole lines too, with no fence after them; B-54e3: so does an older ACP or Antigravity wrapper's,
    // rewritten in place, its own answer after them (answersOf)
    if (!rb.fence && !rb.wholeLines) return body.length > pb.length ? { text: body.toString('utf-8'), drop: pfx ? rb.partial : '' } : null;
    const nl = body.lastIndexOf(10);
    if (nl < 0) return null;
    const whole = body.subarray(0, nl + 1), text = whole.toString('utf-8'), ctx = Buffer.concat([rb.guard, whole]), tailB = body.subarray(nl + 1);
    const rbEnd = { file: rb.file, len: size, lineAt: start + nl + 1, guard: Buffer.from(ctx.subarray(Math.max(0, ctx.length - RESTORE_GUARD))), partial: tailB.toString('utf-8'), partialBytes: Buffer.from(tailB), fence: !!rb.fence, ...(rb.wholeLines ? { wholeLines: true } : {}) };
    return whole.length > pb.length ? { text, drop: pfx ? rb.partial : '', rb: rbEnd } : null;
  } catch (e) { return rb.len === 0 && e && e.code === 'ENOENT' ? null : { skipped: `its buffer could not be read (${(e && e.code) || (e && e.message) || e})` }; }
  finally {   // one owner, closed once, the number forgotten at its close; a failed close is SAID (its errno and the file), never swallowed — what was read is returned whatever the close answered (test-fd-close-census)
    if (fd !== null) { try { fs.closeSync(fd); } catch (e) { console.warn(`[boot-restore] the catch-up could not close its descriptor of ${rb.file} (${(e && e.code) || (e && e.message) || e})`); } fd = null; }
  }
}
/** …with what the read itself held and no hub had heard (`rb.unheard`, whole lines) in front of it: that text is in hand, so a file that is cut at its front between the read and the attach takes nothing of it away */
function catchUpOf(rb) {
  const cu = restoreCatchUp(rb), said = (rb && rb.unheard) || ''; if (!said) return cu;
  return cu && cu.text ? { ...cu, text: said + cu.text, drop: '' } : { text: said, drop: '', rb, ...(cu && cu.skipped ? { skipped: cu.skipped } : {}) };
}
// B-cd4b: the LAST billing source a buffer holds (the restore's backfill reads the copy the restore already holds) — PURE
const API_KEY_SOURCE = 'apiKeySource":"';
function lastApiKeySource(text) { const k = text.lastIndexOf(API_KEY_SOURCE); if (k < 0) return null; const m = /^apiKeySource":"([^"]*)"/.exec(text.slice(k, k + 200)); return m ? m[1] : null; }
/** B-3972 (ii-c) THE RESTORE's fixed script (主开发 r11876 (4), r11890 M1): the keeper's id and the offset placeholder each ride as one
 *  argument (the id ENCODED; «__VS_OFFSET__» letters and underscores, which the wrappers' text replace finds in the argv); before the
 *  keeper, THE ONE remote prelude WITH ITS NODE FINDER (src/remote-shell.js): the line runs under plain sh, where nvm.sh does nothing */
function restoreScript() {
  const RC = require('../remote-command');
  return `${require('../remote-shell').buildRemoteShellPrelude({ toolsOnPath: true, withNodeFinder: true })}${RC.decodeArg('k', 1)}; ${RC.decodeArg('o', 2)}; `
    + `exec node "$HOME/.vibespace/bin/vibespace-remote-keeper" run "$k" "$o" --caps mayrun`;   // B-0bd4 U2 (r7574 (1)): the wrappers read the may-live sentinel
}

module.exports = { create, resumeLoadingOf, lastResumeStateOf, restoreScript, lastApiKeySource, restoreBufOf, restoreCatchUp, catchUpOf, answersOf, restoreAnswerOf, heldOriginOf, persistNoStart, resumeIdOf, turnRan, pairedSession, poolPinFromMeta, poolFallbackOf, STOP_DEAD_SOCKET, STOP_ENDED, STOP_PROCESS_GONE,
  STOP_EXITED_AFTER_ERROR, keptMetaOfSession, keptRunOf, leftRunOf, forkFactsKeptOf, exitedAfterErrorRecordOf, afterErrorMarked, afterErrorCarried,   // B-882d: an exit after the vendor's error
  STOP_EXITED_BY_ITSELF, exitedByItselfRecordOf, lastRanOf,   // B-882d's wider gap: an exit BY ITSELF — its reason and its PURE record · row B-eccc: the dates of the run a record is of
  keepExitedAfterError: (...a) => (liveKeepExitedAfterError ? liveKeepExitedAfterError(...a) : Promise.resolve(null)),
  markAfterErrorStart: (...a) => (liveMarkAfterErrorStart ? liveMarkAfterErrorStart(...a) : Promise.resolve(false)),
  followHolder: (...a) => (liveFollowHolder ? liveFollowHolder(...a) : Promise.resolve(false)),
  keptPlaceOf: (key) => (liveKeptPlaceOf ? liveKeptPlaceOf(key) : null),   // row B-11fa: where a stopped conversation last worked, for the wiring's one judge of its groups (no hub's instance yet: nothing is kept)
  mayRunAt: (cid, hostId) => (liveMayRunAt ? liveMayRunAt(cid, hostId) : null),
  askAwaited: (cid, o) => (liveAskAwaited ? liveAskAwaited(cid, o) : Promise.resolve()),   // row B-7c5e: …and its machine asked, once somebody wants it
  awaitedSince: (cid, o) => (liveAwaitedSince ? liveAwaitedSince(cid, o) : 0),
  askAnew: (run) => { if (liveAskAnew) liveAskAnew(run); },
  mayRunYet: (cid) => (liveMayRunYet ? liveMayRunYet(cid) : false),   // row B-0b2c: …and may it run still, for the same judge
  mayReturn: (cid) => (liveMayReturn ? liveMayReturn(cid) : false),   // …and may this start still bring its window back (the message groups say nothing of its end till then)
  windowStands: (s) => { if (liveWindowStands) liveWindowStands(s); },   // row B-1137: a window entered the live set (src/ws-create.js): the road of the one it takes the place of closes
  keptRecordOf: (...a) => (liveKeptRecordOf ? liveKeptRecordOf(...a) : Promise.resolve(null)) };   // B-4373 slice 1a: the move's judge reads the last wrapper's id from it // r5; poolFallbackOf (B-d578 F2): the two held-origin helpers are PURE over a meta + store (test-codex-pool §R17b)
// B-0bd4 U2: the may-run reason, its PURE record, and the running hub's writer of it (null before a create, or when none ran)
Object.assign(module.exports, { oneWalk: { ONE_WALK_MS, WALK_ARGS_BYTES, walkCalls, fuserBlocks, pgrepHeld, ereQuote, programMissing } });   // r10686: the one walk's PURE reads (test-boot-probe-one-walk)
Object.assign(module.exports, { STOP_MAY_RUN, mayRunRecordOf, keepMayRunNow: (sockFile, meta, mark) => (liveKept ? liveKept.keepMayRun(sockFile, meta, mark) : Promise.resolve(null)),
  keepEndOnOlderNow: (key, afterError, byItself) => (liveKept ? liveKept.keepEndOnOlder(key, afterError, byItself) : Promise.resolve(null)),   // row B-eccc
  // r7941 (4): the spawn's road at an admitted Resume. `typed` (row B-eccc): a typed flag's start is no word of that conversation yet, and the machine the mark is about may not be the one that was asked: its mark goes once the run is proven (stoppedSessions, consumeKeptOf)
  dropMayRunNow: (backend, id, typed = false) => (liveKept && typed !== true ? liveKept.dropMayRunOf(backend, id) : Promise.resolve(null)) });
// row B-0848: a window that lets its conversation go (src/server/window-standing.js) keeps the same list of what it let go, and asks the kept records whether the hub ever held the next one
Object.assign(module.exports, { letGoThreadsOf, keptHoldsNow: (x) => (liveKept ? liveKept.holds(x) : null), keptReadyNow: () => (liveKept ? liveKept.ready() : Promise.resolve()) });
