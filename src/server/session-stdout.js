'use strict';
// SESSION STDOUT ENGINE (decomposition #6 — the largest module).
// setupSessionPty (protocol dispatch → the per-protocol stdout consumers under
// src/server/stdout/, harness S5) + the death classification on exit +
// attachToDtach + the session-meta store (read/write/delete + tombstones +
// owner-conflict guard). The three parse pipelines (claude stream-json /
// codex-events / acp-events) were inline branches here until S5 moved them
// VERBATIM into src/server/stdout/<protocol>.js; the registry (stdout/index.js)
// resolves the harness descriptor's caps.streamProtocol to ONE consumer.
// ORCH tier: it consumes the machine handle (hosts) and the usage/pool engine,
// never vendor APIs. Late-created deps arrive lazily — all uses are at runtime.
const { classifyCliDeath } = require('./agent-tool-generators.js');
const { feedLive } = require('../normalizers');
const SEARCH = require('./search-index.js'); // the live door of the search index (no-op until server.js wires it)
const { capsOf } = require('../backend-caps.js'); // streamProtocol picks the parse pipeline — never the backend id (P4)
const { createStdoutRegistry } = require('./stdout/index.js'); // protocol → consumer (S5)
const { leftWaitingOf } = require('../queue-putback.js'); // PURE (row B-b79a)
const { exitFacts, tombExpired, awaitsWrapper, WRAPPER_SETTLE_MS, WRAPPER_SETTLE_STEP_MS, endedByItselfOf } = require('../exit-facts.js'); // PURE: the exit record's facts (B-3052); B-882d's wider gap: HOW a process ended by itself
const fs = require('fs');
const WF = require('./wrapper-files.js');   // (f): the wrapper's caps held per process — dropped and primed at each pty's birth
const { noteTurnFlight } = require('../turn-state.js'); // PURE: the turn's send instant (lane cache-warmth-tiles r3)
const { timedSync } = require('../timed-sync.js'); // PURE: the store-write clock (design 011 lane 1, store-timing)
const FC = require('../fd-close.js');   // B-574d (lane lg-store-writes, 主开发 r6516): a conversation's FIRST record by the synced replace; an ended one's tail by its twin off the loop
const { readExact } = require('../read-exact.js');   // the short-read law's one counted reader, off the loop: an ended conversation's tail
const HM = require('../heard-marks.js'), HEARD = require('./heard-marks.js');   // how far a chat was heard: over a start of the hub, and over a line that is made again
const SJ = require('../said-journal.js'); // B-cd4b: the fence's words and its gap (PURE fenceGap) — the restore's last gap
const INTERACTIVE = require('./interactive-road.js');   // row B-1c52: a conversation of the third mode, whose terminal carries its wrapper's lines
const inputRoad = require('./input-road.js'); // B-54e3: the answers no bridge has taken yet — told when one connects, when the ladder stops, when the process ends
const START_SAYS = Object.freeze({   // row B-fea9 (the page has them in its language: src/lib/chat-view.js)
  waits: 'The agent is still starting. What was sent waits here and goes to it as soon as it is ready.',
  unsaid: 'The agent has not said that it is ready yet. What was sent has been passed on to it now. If no answer comes, send it again.',
});
const FENCE_WAIT_MS = 3000, FENCE_HELD_MAX = 4 * 1024 * 1024;   // B-cd4b: the fence's bounds (a wrapper answers within its next stdin read)
const FENCE_READ_MS = 30000;   // …and what a file may take that is read off the loop once the fence was met
const FENCE_WAIT_TURNS = 12;   // B-54e3: that wait in turns of this loop (setupSessionPty waitTurn): the hub's own hold is never taken for a wrapper's silence
const FIRST_SYNC_WINDOW_MS = 5000;   // 主开发 r6682: the hub's own burst window for a conversation's first record (why 5 s: at writeSessionMeta)
const FIRST_LAND_MS = 30 * 1000;   // 主开发 r15710 (3): how long a start waits for its record's landing (landFirstRecord); past it the start is refused by name
const path = require('path');
const pty = require('node-pty');
const { spawn } = require('child_process');

const { mk } = require('./lazy.js');

function create({ rootDir, BUFFERS_DIR, META_DIR, SOCKETS_DIR = null, DTACH_CMD, USAGE_SCANNER_PATH,
  CLAUDE_STREAM_TYPES, _seenStreamTypes, activeSessions, engine,
  checkClaudeGoalStatus, broadcastToSession, broadcastActiveSessions,
  noteModelSeen, noteHarnessModels, recordUsageAttribution, daemonPtyShim, sbSeenFirst, getDeviceMgr,
  agentEnv, // the SANITIZED spawn env (spawn-hygiene law) — the ONE local re-attach uses it, as ws-handler's detector always did
  onLocalReattach = null, // lane-dead-bridge: told after EVERY local re-attach (the watch, the broken-stdin detector, the probe) — ends the socket's orphans, counts the catch-up
  getHosts, getUsageHistory, getTelemetry, getNoConvoRef, getDeliver, getPages, getPermissionRules, getBrain = () => null, getExitProxy = () => null, getDialBridge = () => null,
  serverNotice = null, // r3749: the person's one notice when an owed change's own tries end without a landing (server.js hands its serverNotice)
  patchClock = null, // r3302: a suite's clock for the patch chain ({ linkMs, againMs }); the hub's own: the 10 s bound and the tries below
  firstSyncWindowMs = null,   // 主开发 r6682: a suite's window for the hub's own burst rule (the hub's: FIRST_SYNC_WINDOW_MS, 5 s)
  firstLandMs = null,   // 主开发 r15710 (3): a suite's bound for a first record's landing (the hub's: FIRST_LAND_MS, 30 s)
  tombSweepEveryMs = null,   // 主开发 r15669 (4): a suite's gap between two sweeps of the kept tombs (the hub's: an hour)
  getSyncStore = () => null }) {   // lane stop-refills-composer: the drafts store, read at record time (server.js builds it later); every other create() caller relies on the null default
  const hosts = mk(getHosts);
  // r6682: the hub's burst window (a suite names its own) and its clock, at create()'s head — writeSessionMeta is create()'s own, and a
  // declaration further down sits in its dead zone until the body reaches it
  let firstSyncWindow = Number.isFinite(firstSyncWindowMs) && firstSyncWindowMs >= 0 ? firstSyncWindowMs : FIRST_SYNC_WINDOW_MS, firstSyncedAt = -Infinity;
  const startingHere = new Set();   // r15710 (3): the starts this process is making (landFirstRecord; takeAwayUnstarted judges none of them) — here for the same reason
  // row B-333c (主开发 r19514): AN END WRITES ITS LAST WORDS AND ITS RECORD A MOMENT AFTER IT LEFT THE LIST. A person's deletion waits for that, or they would stand behind it. window → { ids, p }
  const endsOut = new Map();
  function endOut(id, session) { let done = null; const mine = { ids: [session.claudeSessionId, session.backendSessionId].filter(Boolean), p: new Promise((r) => { done = r; }) }; endsOut.set(id, mine); return () => { if (endsOut.get(id) === mine) endsOut.delete(id); done(); }; }
  /** the ends of these conversations, once they are put away → their windows */
  async function endsOver(ids, { ms = 20000 } = {}) { const out = [...endsOut].filter(([, e]) => e.ids.some((x) => ids.includes(x))); if (!out.length) return []; let t = null; const late = new Promise((r) => { t = setTimeout(r, ms, true); }), was = await Promise.race([Promise.all(out.map(([, e]) => e.p)).then(() => false), late]); clearTimeout(t); return was ? null : out.map(([id]) => id); }
  const exitProxyRef = mk(getExitProxy);                // verify-r2 A3-r2 / ask-a: a dead conversation's exit pairs + waiting asks end with it
  const dialBridgeRef = mk(getDialBridge);              // why a paired machine's terminal is over, its holder's own word (src/dial-session-bridge.js whyOver)
  const usageHistory = mk(getUsageHistory);
  const telemetry = mk(getTelemetry);
  const noConvoRef = mk(getNoConvoRef);
  const deliverRef = mk(getDeliver);
  const pagesRef = mk(getPages);
  const permissionRulesRef = mk(getPermissionRules);   // the read-only rule view's answer sink (ruling 10)
  const brainRef = mk(getBrain);                       // session-brain's granular consumers (design-unknown-records; created AFTER this engine — lazy)
  const tombSweepEvery = Number.isFinite(tombSweepEveryMs) && tombSweepEveryMs >= 0 ? tombSweepEveryMs : 3600e3;
  fs.promises.mkdir(META_DIR, { recursive: true }).catch(() => { });   // the records' folder, once, at the hub's start: a first record looks for no folder (one that meets none has the store writer's thread make it, writeSessionMeta)
  // S5: ONE consumer per declared stream protocol (src/server/stdout/), built
  // once with the orchestrator deps the inline branches used to close over;
  // this engine's own closures (meta store, todo helpers, broadcasts, the
  // feedLive gate) ride `stdoutHelpers` into every attach.
  const stdoutConsumers = createStdoutRegistry({ activeSessions, engine, CLAUDE_STREAM_TYPES, _seenStreamTypes, USAGE_SCANNER_PATH,
    checkClaudeGoalStatus, noteModelSeen, noteHarnessModels, sbSeenFirst, hosts, usageHistory, deliverRef, pagesRef, permissionRulesRef, brainRef });
  // lane global-search: the ONE live gate every consumer feeds the normalizer through also tells the search index (debounced, never throws)
  const stdoutHelpers = { feedLive: (s, m) => { feedLive(s, m); SEARCH.noteLive(s); }, broadcastToSession, broadcastActiveSessions, readSessionMeta, writeSessionMeta,
    patchSessionMeta /* r11389: the turn's end writes by a patch */, updateSessionTodos, applyTaskToolUpdate, emitTaskListTodos };
  // B-54e3 (主开发 r15182): the sessions whose ring HOLDS the lines a restore's gate is feeding this moment (setupSessionPty windowOnce) — their
  // consumer meets them (`inRing`), and they enter neither the ring nor a page a second time. A notice the HUB makes as it meets one is in no
  // ring and on no page yet: it is drawn all the same (`feedOwn`, 主开发 r15257)
  const ringHolds = new WeakSet(), drawLive = stdoutHelpers.feedLive;
  stdoutHelpers.inRing = (s) => ringHolds.has(s);
  stdoutHelpers.feedOwn = drawLive;
  stdoutHelpers.feedLive = (s, m) => { if (!ringHolds.has(s)) drawLive(s, m); };
  // lane stop-refills-composer: THE ONE WRITER of a Stop put-back (src/server/queue-putback.js) rides that same gate, per
  // attach (it writes the draft of THIS webui id) and BEFORE the normalizer — the draft op precedes the record's meta op
  const putback = require('./queue-putback.js').create({ getSyncStore, activeSessions });
  const helpersFor = (id) => ({ ...stdoutHelpers, feedLive: (s, m) => { if (putback.onLiveRecord(s, id, m)) keepMark(s, id); stdoutHelpers.feedLive(s, m); require('./conv-now.js').sees(id, s, m); } });
  /** …and what THE HUB held of the person's as a Stop came (row B-b4bf, src/server/user-input.js heldBack): the same record by the same writer */
  const giveBack = (session, id, record, o) => { putback.onLiveRecord(session, id, record, o); drawLive(session, record); };
  /** B-b79a: what a run's end gave back is said in its own record once the drafts are on the disk: whoever finds that run and its wrapper's file later gives the same words back no second time */
  const keepMark = (session, id) => { if (session.sockName) putback.keptBack(session).then((mark) => (mark ? patchSessionMeta(session.sockName, { waitedBack: mark }, { owner: id }) : null)).catch(() => { }); };
// ── PTY setup helper (onData + onExit wiring) ──
// Live TODO capture — the agent's own TodoWrite (claude) / plan tool (codex)
// IS the session's (活儿's) checklist; VibeSpace only OBSERVES it (never a
// parallel store the agent must be taught). Summary rides active-sessions for
// the board's progress pill; the full list is fetched on demand (expanded card
// → /api/session-todos, which reads taskState() from the transcript).
// New task-tool family (CLI ≥2.1.2xx: TaskCreate/TaskUpdate — CRUD by id, not
// full-list snapshots like TodoWrite). The created task's id only arrives in
// the paired TOOL RESULT text ("Task #N created…"), so creates are stashed by
// tool_use_id until the result lands. Replayed into a list for the same pill.
/** `how` = { helper, replay }: whose list it is, and whether it is only played back (./hints-seen.js touched) */
function applyTaskToolUpdate(session, input, how) {
  const list = (session._taskList ||= new Map());
  const key = String(input.taskId);
  if (input.status === 'deleted') list.delete(key);
  else {
    const cur = list.get(key) || { content: '', status: 'pending' };
    if (input.subject) cur.content = input.subject;
    if (input.activeForm) cur.activeForm = input.activeForm;
    if (input.status) cur.status = input.status;
    list.set(key, cur);
  }
  emitTaskListTodos(session, how);
}
function emitTaskListTodos(session, how) {
  if (!session._taskList?.size) return;
  const todos = [...session._taskList.entries()]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([, v]) => v);
  updateSessionTodos(session, todos, how);
}
let _todoBroadcastTimer = null;
function updateSessionTodos(session, todos, how) {
  try {
    if (!Array.isArray(todos) || !todos.length) return;
    const done = todos.filter((t) => t?.status === 'completed').length;
    const cur = todos.find((t) => t?.status === 'in_progress');
    try { require('./hints-seen.js').current()?.touched(session, todos, how); } catch { }   // row B-5e94: written anew, the step beside its box is news
    session._todos = { done, total: todos.length, current: cur ? String(cur.content || cur.activeForm || cur.step || '').slice(0, 140) : null };
    if (!_todoBroadcastTimer) { // coalesce: TodoWrite can fire several times per turn
      _todoBroadcastTimer = setTimeout(() => { _todoBroadcastTimer = null; broadcastActiveSessions(); }, 500);
    }
  } catch { }
}

// r6510 (主开发 r6507 / r6510) THE RE-ATTACH LADDER ENDS. An attach is CONNECTED iff its first six bytes are dtach's redraw kickoff:
// `dtach -a` writes `\e[H\e[J` to its pty right after its connect() succeeded, before any byte of the session (MEASURED — the
// attach probe's note below: 1 ms locally, 2–50 ms through the daemon; B-c20d's «a client that never spoke never connected»). Only a
// CONNECTED attach resets the ladder's counts (their ONE owner: setupSessionPty — the stream consumers reset nothing). An attach
// that ENDED without it never connected, whatever it wrote: its words (dtach's strerror line, locale text) are never read.
const ATTACH_PREAMBLE = '\x1b[H\x1b[J';
const connectedPtys = new WeakSet();   // the ptys whose first six bytes were the preamble
const LADDER_GONE_MAX = 5;             // consecutive attaches refused by a GONE master (the ladder's own five) ⇒ recorded STOPPED
/** The facts an attach's END carries for the ladder: its own exit code (node-pty's `exitCode`; the device's `session-exit` code) —
 *  never the link's -1 (DeviceManager's mux.onDead, a link that died) and never a signal's end. */
const ownExitOf = (ev) => { const c = ev && typeof ev === 'object' ? ev.exitCode : ev; return Number.isInteger(c) && c !== -1 && !(ev && ev.signal) ? c : null; };
/** r6510 (3) WHICH SESSIONS THE LADDER JUDGES: a socket file on THIS machine — attached by this hub's own `dtach -a` or through the
 *  local daemon's. A session of another machine (an ssh host, a dialed device) never reaches this machine's rungs (they read this
 *  machine's processes); a daemon pipe session has no socket. Those are never ENDED by the ladder; they too lost the any-byte reset
 *  (r6587 (5)), so a run of refused attaches now stops after five tries, BY NAME (a send says why), never re-attached for good.
 *  WHAT STILL LOOPS AS ON THE RELEASE: an attach that CONNECTS (its preamble) and then ends, again and again (a live master that
 *  accepts and drops; a device link that keeps dying after the connect) — each connect resets the run, as any byte did. */
const ladderJudges = (session) => !!session && !!session.socketPath && !session.host && !session._dialDeviceId && !session.agentdPipe;
/** The owner's parts (src/server/boot-restore.js provides them — no line of server.js): `socketOwnedNow(socketPath)` → true (owned)
 *  / false (nobody — both rungs' own clean «none») / null (NO answer — never «gone»), and `keepGoneStopped({id, session})`. */
const ladderParts = () => { try { return require('./conversation-ops.js').provide({}) || {}; } catch { return {}; } };
const noteRun = (...a) => { try { require('./conversation-ops.js').noteRun(...a); } catch { } };   // r15027: a note, never a step an end can stop at

/** r11718 U2 (主开发 r11869 P2): the ptys whose writes are stamped (each wrapped once) */
const INPUT_STAMPED = new WeakSet();
function setupSessionPty(session, id, ptyProcess, { cleanupOnExit = true, catchUp = null, fence = null, newWrapper = false } = {}) {
  session.pty = ptyProcess;
  const interactive = INTERACTIVE.isInteractive(session); if (interactive) INTERACTIVE.guard(session, id, ptyProcess);   // row B-1c52, the third mode: its terminal takes nothing by the roads below
  // r11718 U2 (主开发 r11869 P2): EVERY WRITE INTO THIS CONVERSATION's INPUT IS STAMPED (session._inputAt) — here, the ONE place every pty is
  // wired, whatever door wrote it (a send, a steer, a peer frame, a continue, a control). The move's reading again waits until the last
  // hand-over is old enough for the wrapper to have published it (src/server/conversation-move.js pressLive)
  if (ptyProcess && typeof ptyProcess.write === 'function' && !INPUT_STAMPED.has(ptyProcess)) {
    const write = ptyProcess.write;
    try { ptyProcess.write = function stampedWrite(...a) { session._inputAt = Date.now(); inputRoad.wrote(session, ptyProcess, a[0]); return write.apply(this, a); }; INPUT_STAMPED.add(ptyProcess); } catch { }   // a frozen stand-in keeps its own write
  }

  // LIVENESS STAMP — the ONE place every pty (local node-pty, daemonPtyShim,
  // the R6 pipePtyShim, the OpenCode serve terminal) is wired, so "did ANY
  // byte arrive from this bridge since T" has ONE answer for every mode and
  // every stream protocol. It is registered FIRST and holds no other duty: the
  // terminal branch SWALLOWS dtach's attach preamble and a chat consumer may
  // not append every byte to session.buffer, so a reader that asks
  // `session.buffer.length` cannot see the bytes that prove the bridge is
  // alive. Every duck therefore holds a listener SET (src/pty-duck.js): with
  // ONE slot the consumer registered second REPLACES this stamp — the consumer
  // keeps streaming and ptyQuietSince reads "silent" for a relaying bridge
  // (B-ae4b; test-pty-duck is the census).
  // B-1217 — A BRIDGE'S LIFE SIGNS ARE ITS OWN: its birth is strictly AFTER its predecessor's last byte (a byte in the birth's own
  // millisecond reads «spoke» by ptyQuietSince's tie), and only the CURRENT bridge stamps — a replaced bridge's late bytes (a killed
  // dtach client's «[detached]» goodbye, landing after the new birth) count for nobody, so the successor that never spoke still reads so;
  // and a current bridge's byte is never dated before its own birth (r1676): a wall clock stepped back inside a heal's window cannot
  // make a bridge that spoke read «never spoke» (its held lines would be replayed: a person's keystrokes twice)
  session._ptyOpenedAt = Math.max(Date.now(), (Number(session._lastPtyDataAt) || 0) + 1); // THIS bridge's birth (verify r1): `ptyQuietSince(session, _ptyOpenedAt)` = "this pty never spoke" — the broken-stdin detector re-sends only then
  ptyProcess.onData(() => { if (session.pty === ptyProcess) session._lastPtyDataAt = Math.max(Date.now(), Number(session._ptyOpenedAt) || 0); });
  // r6510 THE ATTACH's OWN FACT: its first six bytes decide CONNECTED, once; a connected CURRENT attach resets the ladder (its one owner)
  { let head = ''; ptyProcess.onData((d) => {
    if (head === null) return;
    head += String(d);
    if (head.length < ATTACH_PREAMBLE.length && ATTACH_PREAMBLE.startsWith(head)) return;   // not decided yet
    const connected = head.startsWith(ATTACH_PREAMBLE); head = null;
    inputRoad.heard(session, ptyProcess, connected);   // B-54e3 (主开发 r15349 (1)): the answers no bridge had taken go now, each judged again first
    if (session.pty === ptyProcess && !session._bridgeHeldInputs?.replaying) typedOf.delete(session);   // it speaks, so what it was given went through it: none of that comes back, and the words are let go
    if (!connected) return;
    connectedPtys.add(ptyProcess);
    if (session.pty === ptyProcess) { if (session._reattachAttempts) session._reattachAttempts = 0; if (session._ladder) session._ladder = null; }
  }); }
  // row B-fea9: A NEW WRAPPER IS GIVEN NOTHING BEFORE IT SAYS THAT IT READS (src/server/input-road.js starts): behind two terminals that still keep lines,
  // the first message came back as a second one, and a long one was cut. The page hears of a wait of more than three seconds, and of one that ended without the word
  if (newWrapper && session.mode === 'chat' && !interactive && session.socketPath && !ptyProcess._pipe) inputRoad.starts(session, (what, n) => {
    if (activeSessions.get(id) !== session) return;
    if (what === 'unsaid') console.warn(`[${id}] its wrapper has not said that it reads, ${inputRoad.STARTS_MS / 1000} s after its start (${n} waited for it)`);
    if (n) broadcastToSession(session, id, { type: 'error', code: 'start-' + what, scope: 'action', sessionId: id, error: START_SAYS[what], message: START_SAYS[what] });
  });
  // …WHOEVER WRITES (主开发 r19069 3): a setting pushed to every running chat, a goal, a name. Held at the terminal itself, so no door can be forgotten; so too for a connection that replaces the first one meanwhile
  if (inputRoad.isStarting(session) && !ptyProcess._pipe) {
    const write = ptyProcess.write, on = ptyProcess.onData;
    ptyProcess.write = (x) => { if (inputRoad.isStarting(session) && session.pty === ptyProcess) { holdLine(session, String(x).replace(/\r?\n$/, '')); return; } inputRoad.writtenBlind(session, String(x)); write.call(ptyProcess, x); };
    if (typeof on === 'function') Object.defineProperty(ptyProcess, 'onData', { configurable: true, writable: true, value: (cb) => on.call(ptyProcess, inputRoad.unrepeated(session, cb)) });
  }
  if (session._bridgeHeldInputs && session._bridgeHeldInputs.pty === null) replayHeldInputs(session, ptyProcess, session._bridgeHeldInputs.lines);   // the onExit ladder's carry (B-c20d verify r1)

  // B-cd4b (round wzvgb5033): a RESTORE's attach hands what the survivor wrote between the restore's read and this attach
  // (`catchUp` {text, drop} — boot-restore restoreCatchUp, read in THIS turn): fed to this pty's own listeners, in THIS turn,
  // before its first byte — the stream consumer parses it as the records it would have relayed (a permission request, a
  // result, an idle state), whole lines: the read's partial last line (`drop`) leaves the buffer first and comes back once
  const caught = catchUp && catchUp.text ? [] : null;
  // B-cd4b (the wrapper's hold, 主开发 r1132): THE FENCE — what the survivor said between that catch-up's read and this attach's
  // CONNECT, which dtach dropped. A wrapper whose sidecar adverts `caps.fence` (src/said-journal.js) writes every line it says to its
  // file before saying it, and answers `webui_fence` with a record that is in the file at its place: this pty's consumers are held
  // behind ONE listener from the first byte (dtach's preamble: connected, raw — never an echoed ask) until the fence comes back;
  // then the file past the catch-up, up to the fence, minus what the live stream brought since the connect (PURE SJ.fenceGap), is
  // fed FIRST, the held bytes after it, and the fence record never. Bounded (FENCE_WAIT_MS, FENCE_HELD_MAX): past it the held
  // bytes are fed as they came and that is SAID. Chat only; the local road only (a restore's attach takes it).
  // r1266: the held bytes a LIST of chunks (never one growing string searched whole), searched as the previous tail + the new bytes;
  // `fed` = the catch-up's own text (the accepted window: a line it fed that the live stream brings again)
  const gate = fence && fence.rb && typeof fence.read === 'function' && session.mode === 'chat' ? { cbs: [], held: [], size: 0, tail: '', open: false, id: null, timer: null, fed: catchUp && catchUp.text ? String(catchUp.text) : '' } : null;
  const onDataOwn = (caught || gate) ? Object.getOwnPropertyDescriptor(ptyProcess, 'onData') : null;
  const realOn = (caught || gate) ? ptyProcess.onData : null;
  if (caught || gate) Object.defineProperty(ptyProcess, 'onData', { configurable: true, writable: true, value: (cb) => {
    if (caught) caught.push(cb);
    if (gate) { gate.cbs.push(cb); return { dispose() { const i = gate.cbs.indexOf(cb); if (i >= 0) gate.cbs.splice(i, 1); } }; }
    return realOn.call(ptyProcess, cb);
  } });
  // (f) (lane hub-loop-stalls, 主开发 r6367): A PTY's BIRTH IS A NEW — OR RE-ATTACHED — WRAPPER PROCESS (a spawn, a restore, a re-attach,
  // a resume's new session, a restart under the same id): its caps' held copy is DROPPED here, in this turn, and PRIMED off the loop
  // (src/server/wrapper-files.js primeWrapperCaps); until it lands an ask reads the side file once, as the release did
  // r6410 (a): a birth that STARTS a new wrapper (ws-create's spawns and the boot's keeper re-adoption say so) refuses the identity last
  // taken for this session; r6428: every conversation the same — a machine reached by ssh runs its wrapper here, its side file is ours
  if (session.mode === 'chat') { try { WF.primeWrapperCaps(BUFFERS_DIR, id, session.socketPath, { newWrapper: !!newWrapper, onHeld: (caps) => require('./undelivered-door.js').actsHeard(session, id, caps, broadcastToSession) }); } catch (e) { console.warn(`[caps] ${id}: the wrapper's caps were not primed: ${e.message}`); } }
  let took = null;   // where its stream was taken up (../heard-marks.js): at the line that was heard last, in a file that has it no more, or with no start between
  if (session.mode === 'chat') {
    // Dispatch by DECLARED protocol (P4 → S5): the harness descriptor's caps
    // row NAMES the stream protocol (capsOf() IS that row — harness-contract
    // pins the identity) and src/server/stdout/ registers ONE consumer per
    // protocol. A chat backend without a protocol, or with a protocol nobody
    // registered, must fail loudly here — never be silently parsed as
    // stream-json. Both cases pass the output through RAW.
    const streamProto = capsOf(session.backend).streamProtocol;
    if (session.mode === 'chat' && !streamProto) {
      console.error(`[session] backend "${session.backend}" has no streamProtocol in src/backend-caps.js — chat output passes through RAW (register a pipeline)`);
      global.__vsEvent?.('chat-backend-no-protocol', String(session.backend));
    }
    const consumer = streamProto ? stdoutConsumers.get(streamProto) : null;
    if (streamProto && !consumer) {
      console.error(`[session] backend "${session.backend}" declares streamProtocol "${streamProto}" but src/server/stdout/index.js registers no consumer for it — chat output passes through RAW (register one)`);
      global.__vsEvent?.('chat-protocol-no-consumer', `${session.backend}/${streamProto}`);
    }
    if (consumer) {
      // …FROM WHERE IT WAS HEARD: what was known of it there stands again, behind the reader's own beginning
      const goesOn = fence && fence.readOff ? 'again' : (session._restoreBuf && session._restoreBuf.goesOn) || null, stands = goesOn ? HEARD.current()?.stands(session, id, goesOn) : null;
      took = goesOn; if (goesOn === 'again') HEARD.goesOn.add(session); try { consumer.attach(session, id, ptyProcess, helpersFor(id)); } finally { HEARD.goesOn.delete(session); } stands?.();
      const ear = HEARD.current()?.hear(session, id); if (ear) ptyProcess.onData(ear);   // beside its reader, and behind it: what that was given is heard
    } else {
      // Chat backend with NO registered protocol (reported loudly above):
      // raw passthrough — visible garbage beats silently mis-parsed claude.
      ptyProcess.onData((output) => {
        session.buffer += output;
        if (session.buffer.length > 1200000) session.buffer = session.buffer.slice(-800000);
        broadcastToSession(session, id, { type: 'output', sessionId: id, data: output });
      });
    }
  } else if (interactive) INTERACTIVE.attach(session, id, ptyProcess);   // what comes are its wrapper's lines: no output, no buffer, no replay
  else {
    // Terminal mode: raw PTY output.
    if (caught) {   // B-cd4b: a terminal's catch-up goes to its buffer and its clients (never through the preamble strip below)
      if (catchUp.drop && session.buffer.endsWith(catchUp.drop)) session.buffer = session.buffer.slice(0, session.buffer.length - catchUp.drop.length);
      session.buffer += catchUp.text;
      if (session.buffer.length > 75000) session.buffer = session.buffer.slice(-50000);
      broadcastToSession(session, id, { type: 'output', sessionId: id, data: catchUp.text.slice(catchUp.drop ? catchUp.drop.length : 0) });
    }
    // dtach sends the attaching client a clear-screen preamble (\e[H\e[J) as
    // its redraw kickoff. A TUI then repaints fully (SIGWINCH), but a plain
    // SHELL repaints NOTHING — the preamble wiped attached clients live AND
    // poisoned session.buffer's tail, so every later attach rendered BLANK
    // (real report: shell terminals blanked on every server restart / daemon
    // re-exec; probe showed the buffer ending in \e[H\e[J). Strip a LEADING
    // clear burst within 2s of attach — later clears are real program output.
    let attachPreambleUntil = Date.now() + 2000;
    const ear = require('./terminal-says.js').ear(id, session);   // row B-1c52: whoever hears what its program tells the terminal of itself, or null
    ptyProcess.onData((output) => {
      if (attachPreambleUntil) {
        const inWindow = Date.now() < attachPreambleUntil;
        attachPreambleUntil = 0; // only the FIRST chunk is ever a candidate
        if (inWindow) {
          const stripped = output.replace(/^(?:\x1b\[H|\x1b\[[0-3]?J)+/, '');
          if (!stripped) return; // pure clear preamble — swallow entirely
          output = stripped;
        }
      }
      session.buffer += output;
      if (session.buffer.length > 75000) session.buffer = session.buffer.slice(-50000);
      broadcastToSession(session, id, { type: 'output', sessionId: id, data: output });
      if (ear) ear(output);   // (behind the broadcast: a fault there keeps nothing from a page)
    });
  }

  if (caught || gate) { if (onDataOwn) Object.defineProperty(ptyProcess, 'onData', onDataOwn); else delete ptyProcess.onData; }
  let askOnce = () => { };
  if (gate) {
    const feedAll = (text) => { for (const cb of gate.cbs.slice()) { try { cb(text); } catch (e) { console.warn(`[${id}] the restore's fence: a consumer threw (${e && e.message})`); } } };
    // B-54e3 (主开发 r15182): A GATE THAT OPENS WITHOUT ITS GAP CLOSED (no fence in time, too many bytes before it, a file that could not be
    // read) leaves the hole an attach with no fence leaves: the same mark at the same place — after the catch-up's text, before the held
    // bytes (journal-head noteHole). Before the catch-up is fed (a pipe that refused the ask at once) the mark waits for it, at the end below
    const holeHere = () => {
      if (newWrapper) return;
      if (!gate.wired) { gate.lost = true; return; }
      if (session.buffer && !session.buffer.endsWith('\n')) session.buffer += '\n';   // a half line of the read whose rest is not coming: what follows never stands glued to it (every ring; a kept head's mark asks the same)
      require('./journal-head.js').noteHole(session);
    };
    gate.hole = holeHere;
    // …and THE ACCEPTED WINDOW's lines (`twice`: this hub read them from the file, the live stream brings them again) are left out of an ACP
    // ring — it is that conversation's only record, made of deltas: drawn twice it would be KEPT twice (said-journal dropSaid). Its window is
    // all the hub had read by this attach, the registration's own read too: with few survivors no catch-up follows it, and a line said during
    // that read, met by nobody, read as a gap that could not be closed. A claude or codex ring takes the catch-up's alone, as r1266 ruled
    const ringIsRecord = () => capsOf(session.backend).streamProtocol === 'acp-events';
    if (ringIsRecord()) gate.fed = String(session.buffer || '').slice(0, String(session.buffer || '').lastIndexOf('\n') + 1) + gate.fed;
    const windowSaid = () => (ringIsRecord() ? 'the accepted window: left out, drawn once' : 'the accepted window: drawn twice');
    // Left out ONCE, BEFORE what was lost is fed (they were said before it). What only the registration had read has met no consumer (a turn's
    // end there would leave the conversation reading as working): the consumer meets it now, as lines the ring HOLDS (`ringHolds`) — they enter
    // neither the ring nor a page again: a page draws them from that ring, one whose rebuild is running too, and a send made meanwhile stands
    // behind them. What the catch-up fed meets nobody again (r15257). → the live text without those lines
    const windowOnce = (text, n) => {
      if (!n || !ringIsRecord()) return text;
      const unmet = SJ.unmetSaid(gate.fed, n, caught ? catchUp.text : '');
      if (unmet) { ringHolds.add(session); try { feedAll(unmet); } finally { ringHolds.delete(session); } }
      return SJ.dropSaid(text, n);
    };
    const openGate = (why, { exit = false } = {}) => {
      if (gate.open) return;
      gate.rest?.(); if (gate.open) return; if (!exit && took) HEARD.lost(session);   // (what lies between was not read)
      gate.open = true; if (gate.timer) { clearTimeout(gate.timer); gate.timer = null; }
      let held = SJ.sinceConnect(gate.held.join('')); gate.held = []; gate.size = 0; gate.tail = '';
      // B-5a4d (r5852 (2)): an EXIT before the fence (a conversation that ended INSIDE the window) — its last lines are in its file: read
      // ONCE more from the fence's own mark; what the stream did not bring is fed first, whole lines (said-journal exitGap: fenceGap's match)
      // r5965: the exit road is EVERY road's — a dtach survivor that ends before its fence too (the production road; the kb says it)
      let gx = null, bye = '';
      if (exit) {
        [held, bye] = SJ.splitGoodbye(held);   // B-54e3: dtach's own goodbye is no line of the survivor's — read as one, this gap never closed on a real exit; it goes on last, as it came
        try { gx = SJ.exitGap(fence.read(fence.rb), held, gate.fed); } catch (e) { gx = { skipped: (e && e.message) || String(e) }; }
        // r5965 (3): NOTHING FALLS SILENTLY AT AN EXIT — a read that was skipped is said
        if (gx && gx.skipped) console.warn(`[${id}] the restore's fence: it ended before its fence, and its file could not be read once more (${gx.skipped}) — what it said last may not be drawn`);
        if (gx && gx.twice) console.warn(`[${id}] the restore's fence: ${gx.twice} line(s) the catch-up fed came live again before its end (${windowSaid()}) — nothing was lost`);
        // B-54e3: the read's half line leaves the ring whether or not a line was lost — left there, the same line come whole on the stream was glued behind it
        if (gx && !gx.skipped && gx.drop && session.buffer.endsWith(gx.drop)) session.buffer = session.buffer.slice(0, session.buffer.length - gx.drop.length);
        if (gx && gx.torn) held = SJ.dropSaid(held, 1);
        if (gx && gx.twice) held = windowOnce(held, gx.twice);
        if (gx && gx.lost) HEARD.fromFile(session, () => feedAll(gx.lost));
      }
      if (why) console.warn(`[${id}] the restore's fence: ${why} — what the survivor said between its catch-up and its connect was not read`);
      // r5852 (1): a pipe's leading fragment of the read's last whole line never reaches the ring — r5965 (2): but NO drop where the exit
      // read fed: its lines can end with the HEAD of a line the attach tore, and the held part is then that line's tail, never a fragment
      if (held && ptyProcess._pipe && !(gx && gx.lost)) held = SJ.dropTornHead(held, session.buffer);
      if (why || (gx && gx.skipped)) holeHere();
      if (held) feedAll(held);
      // r5965 (3): the file's lines after what the stream last brought (journaled, never said before the end) are DRAWN, and counted, said
      if (gx && gx.rest) { const n = gx.rest.split('\n').length - 1; console.warn(`[${id}] the restore's fence: ${n} line(s) its file holds after what the stream last brought, before its end — drawn`); HEARD.fromFile(session, () => feedAll(gx.rest)); }
      if (bye) feedAll(bye);
      gate.fed = '';   // B-54e3: a copy of the whole read is not kept for the life of this bridge
      gate.lineTail = ''; gate.answer = null;   // …nor the last piece it held, nor its answer
    };
    askOnce = () => askFence();
    const askFence = () => {   // ONCE: dtach's at its first byte (its client is connected and raw — the ask is never echoed); a daemon pipe's at once (below)
      gate.id = `${process.pid.toString(36)}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      try { ptyProcess.write((fence.answers ? SJ.ANSWER_ASK : SJ.fenceAsk(gate.id)) + '\n'); } catch (e) { openGate(`its fence could not be asked (${(e && e.message) || e})`); return false; }
      return true;
    };
    // THE GAP CLOSED: `readOn` gives the file past the catch-up, `line` is the fence in it, `k` its place in the held bytes `all`, `end` where what
    // is fed after it begins (past a `_fence`, which is no record; AT an older wrapper's answer, which is one)
    const closeGap = (readOn, line, all, k, end) => {
      gate.rest?.();   // what was said before it, and waits for its turn of the loop still
      gate.held = []; gate.size = 0; gate.tail = ''; gate.lineTail = ''; gate.answer = null;
      let before = SJ.sinceConnect(all.slice(0, k)); const after = all.slice(end);   // B-54e3: nothing of the connect itself is fed — its preamble stood inside a line the connect tore
      gate.open = true; if (gate.timer) { clearTimeout(gate.timer); gate.timer = null; }
      let gap; try { gap = SJ.fenceGap(readOn(), line, before, gate.fed); } catch (e) { gap = { skipped: `its file could not be read (${(e && e.message) || e})` }; }
      if (gap.twice) console.warn(`[${id}] the restore's fence: ${gap.twice} line(s) the catch-up fed came live again (${windowSaid()}) — nothing was lost`);
      if (!gap.skipped && gap.drop && session.buffer.endsWith(gap.drop)) session.buffer = session.buffer.slice(0, session.buffer.length - gap.drop.length);   // B-54e3: whether or not a line was lost (the exit road's word)
      if (gap.torn) before = SJ.dropSaid(before, 1);   // row B-f955: the end of a line that is in no file, torn by the connect
      const own = gap.twice ? windowOnce(before, gap.twice) : before;
      gate.fed = '';
      if (gap.skipped) console.warn(`[${id}] the restore's fence: ${gap.skipped} — what the survivor said between its catch-up and its connect was not read`);
      // r5852 (1): A TORN FRAGMENT NEVER REACHES THE RING — when the gap is skipped on a pipe, a leading partial line is the tail of the
      // read's last whole line (its write to the stream still running at the attach): dropped (said-journal dropTornHead)
      const lead = gap.skipped && ptyProcess._pipe ? SJ.dropTornHead(before, session.buffer) : own;
      const goOn = () => { if (gap.skipped) holeHere(); if (lead) feedAll(lead); if (after) feedAll(after); };
      if (gap.skipped || !gap.lost) { goOn(); return; }
      // ROW B-5418: A LINE THAT WAS DOWN FOR LONG has much to hear at once: in pieces here too, one a turn of the loop (./heard-marks.js inTurn). The gate shuts again meanwhile: what comes live waits behind the whole. An end has the rest at once
      const parts = HM.slices(gap.lost, fence.readOff ? undefined : Infinity), hear = () => { const lastAt = session._lastPtyDataAt; HEARD.fromFile(session, () => feedAll(parts.shift())); session._lastPtyDataAt = lastAt; };   // (the stamp: the file's, not a byte of this bridge)
      hear(); if (!parts.length) { goOn(); return; }
      gate.open = false; gate.met = true;
      const over = () => { gate.rest = null; gate.open = true; const since = gate.held.join(''); gate.held = []; gate.size = 0; goOn(); if (since) feedAll(since); };
      gate.rest = () => { while (parts.length) hear(); over(); };
      HEARD.inTurn(() => { if (!gate.rest) return false; if (activeSessions.get(id) !== session) { parts.length = 0; gate.rest = null; return false; } hear(); if (parts.length) return true; over(); return false; }, session, () => gate.rest?.());
    };
    // B-54e3 (主开发 r15182, r15257): AN ACP OR ANTIGRAVITY WRAPPER FROM BEFORE THE JOURNAL that still runs (`fence.answers`: its sidecar serves the
    // queue's re-statement) answers no `_fence` and writes its file by a timer of a second, whole and IN PLACE. Its answer is the fence: the first
    // statement of its queue heard after the connect (said-journal answerIn). The file is looked at in every turn of the wait but its last, off the loop, and read
    // when it changed; the read that HOLDS the answer holds all that was said before it. One met empty or half written does not: the next look reads
    // again. The held bytes go on about a second late, once, after a hub's start — with what fell in the gap, a permission ask among it, before them
    const hearAnswer = (data) => {
      if (gate.size > FENCE_HELD_MAX) { openGate(`${gate.size} bytes came before its file held its answer`); return; }
      if (gate.answer) return;
      const t = (gate.lineTail || '') + data, nl = data.includes('\n') ? t.lastIndexOf('\n') : -1;
      gate.lineTail = t.slice(nl + 1);
      const a = nl < 0 ? null : SJ.answerIn(t.slice(0, nl + 1), gate.fed);
      if (a) gate.answer = { line: a.line, at: gate.size - t.length + a.at };
    };
    const lookForAnswer = () => {
      if (!gate.answer || gate.looking) return;
      gate.looking = true;
      fs.stat(fence.rb.file, (err, st) => {
        gate.looking = false;
        if (gate.open) return;   // it answered after the bound: nothing more is fed
        if (!st) { gate.unread = (err && err.code) || 'not looked at'; return; }   // r15307: the bound's journal line has its reason
        const now = `${st.size} ${st.mtimeMs}`;   // taken BEFORE the read: a write still running then changes one of the two
        if (now === gate.lookedAt) return;
        gate.lookedAt = now;
        let cu = null; try { cu = fence.read(fence.rb); } catch (e) { cu = { skipped: (e && e.message) || String(e) }; }
        gate.unread = (cu && cu.skipped) || '';
        const { line, at } = gate.answer;
        if (cu && !cu.skipped && String(cu.text || '').includes(line + '\n')) closeGap(() => cu, line, gate.held.join(''), at, at);
      });
    };
    realOn.call(ptyProcess, (data) => {
      if (gate.open) { feedAll(data); return; }
      gate.held.push(data); gate.size += data.length;
      if (gate.met) { if (gate.size > FENCE_HELD_MAX) openGate(`${gate.size} bytes came while its file was read`); return; }
      if (!gate.id && gate.rest) { gate.spoke = true; return; }   // (asked once it has heard what the file held: `hearOn`)
      if (!gate.id && !askFence()) return;   // the first byte: dtach's client is connected and raw — the ask is never echoed
      if (fence.answers) { hearAnswer(data); return; }
      const fl = SJ.fenceLine(gate.id), win = gate.tail + data, kw = win.indexOf(fl);   // r1236/r1266: the previous tail + the NEW bytes only
      // r5965 (4): A PIPE's PROGRAM ENDED before it answered the fence (its end mark, the daemon's `_remote_exit` line, came on the tail):
      // an EXIT to the gate — the file read once more at that mark, never the timer's loss
      // r6030: the mark is a WHOLE LINE of the daemon's own shape (said-journal endMarkIn: parsed, its type that one) — never a part of a
      // longer line a conversation printed; the held bytes are read line by line, a partial last line carried to the next chunk
      if (kw < 0 && ptyProcess._pipe) {
        const t = (gate.lineTail || '') + data, nl = t.lastIndexOf('\n');
        gate.lineTail = nl < 0 ? t : t.slice(nl + 1);
        if (nl >= 0 && SJ.endMarkIn(t.slice(0, nl + 1))) { openGate(null, { exit: true }); return; }
      }
      if (kw < 0) { gate.tail = win.slice(Math.max(0, win.length - fl.length + 1)); if (gate.size > FENCE_HELD_MAX) openGate(`${gate.size} bytes came before its fence`); return; }
      const all = gate.held.join(''), k = gate.size - win.length + kw;   // ONE join, when the fence is found
      let end = k + fl.length; if (all[end] === '\r') end++; if (all[end] === '\n') end++;
      if (!fence.readOff) { closeGap(() => fence.read(fence.rb), fl, all, k, end); return; }
      // A HUB THAT RUNS reads no file on its loop: what comes meanwhile waits behind the fence
      // (…and the wait for the fence is over: the read has a bound of its own, so a slow disk never opens the gate over what it has not read)
      gate.met = true; clearTimeout(gate.timer); gate.timer = setTimeout(() => openGate(`its file was not read in ${FENCE_READ_MS / 1000} s`), FENCE_READ_MS); gate.timer.unref?.();
      fence.readOff().then((cu) => { if (!gate.open) closeGap(() => cu, fl, gate.held.join(''), k, end); }, (e) => openGate(`its file could not be read (${(e && e.code) || 'an error'})`));
    });
    // B-5a4d (lane bl-keys-misc, 主开发 r5757 (1)): a daemon PIPE has no preamble — attached at its file's END it sends nothing until the
    // wrapper speaks — so its fence is asked AT ONCE. The daemon reads the ask after the attach (one link, in its order), so the answer
    // comes on the tail; what was said between the restore's read and the attach is in the file before the fence and in neither the
    // catch-up nor the stream — fed from the file (fenceGap's `lost`); what was said after the attach is on the stream and in the file —
    // matched from the end, fed once. A first live line that the attach tore (a CLI mid-write, r5757 (2)) is the END of its file line:
    // fenceGap completes it with the file's head, never a torn line
    if (ptyProcess._pipe && !gate.id) askFence();
    // B-54e3: THE WAIT IS COUNTED IN TURNS THIS LOOP REALLY HAD (a hold of any length costs one of them): timers run before the bytes that came
    // meanwhile are read, so a hub held for three seconds as it started gave up a fence it had not asked yet, and the ask in the gap was not drawn
    const since = performance.now();   // the time said is the time that passed: a held loop's twelve turns take longer than the bound (r15257)
    const notHad = () => (!fence.answers ? 'no fence came back' : !gate.answer ? 'its queue was not stated' : `its file did not hold its answer${gate.unread ? ` (${gate.unread})` : ''}`);
    const waitTurn = (left) => {
      gate.timer = setTimeout(() => { if (gate.open) return; if (left > 1) { waitTurn(left - 1); lookForAnswer(); } else openGate(`${notHad()} in ${Math.round(performance.now() - since)} ms`); }, FENCE_WAIT_MS / FENCE_WAIT_TURNS);
      if (gate.timer.unref) gate.timer.unref();
    };
    gate.wait = () => waitTurn(FENCE_WAIT_TURNS); if (!caught || session.mode !== 'chat') gate.wait();   // (a chat's catch-up: counted from its end)
    try { ptyProcess.onExit(() => openGate(null, { exit: true })); } catch { }   // r5852 (2): an exit before the fence reads the file once more
  }
  const halfLeaves = () => { if (gate && !gate.open && fence.answers && fence.rb.partial && session.buffer.endsWith(fence.rb.partial)) session.buffer = session.buffer.slice(0, session.buffer.length - fence.rb.partial.length); };   // (below; and once more where the catch-up waited for its turn)
  if (caught) {
    if (session.mode === 'chat') {
      if (catchUp.drop && session.buffer.endsWith(catchUp.drop)) session.buffer = session.buffer.slice(0, session.buffer.length - catchUp.drop.length);
      const lastAt = session._lastPtyDataAt;
      const feed = (text) => { for (const cb of caught) { try { cb(text); } catch (e) { console.warn(`[${id}] the restore's catch-up: a consumer threw (${e && e.message})`); } } };
      // ITS LAST TURN, IF IT ENDED WHILE NOBODY LISTENED, is how it stands now, however long ago that was (src/heard-marks.js standing)
      const parts = HM.standing(catchUp.text).flatMap((text, i) => HM.slices(text, gate ? undefined : Infinity).map((t) => [t, i === 1])), hear = ([text, stands]) => { if (stands) HEARD.standing.add(session); try { HEARD.fromFile(session, () => feed(text)); } finally { HEARD.standing.delete(session); session._lastPtyDataAt = lastAt; } };   // (the stamp: the catch-up is the FILE's, not a byte of this bridge: the liveness probe judges the bridge alone)
      // A LONG ONE IN PIECES, one a turn of the loop whoever it is for (./heard-marks.js inTurn), and what comes live waits behind them all: a start hears many chats, and none of them may hold it, nor all of them together. Who cannot wait (an end, the fence's answer) has the rest at once. What there is room for in this turn of the loop is heard now (`room`), so a short one is over as its chat is taken up
      while (parts.length && (!gate || gate.open || HEARD.room(parts[0][0].length))) hear(parts.shift());
      if (parts.length) {
        HEARD.inPieces(session); const ready = () => { gate.rest = null; HEARD.allHeard(session); if (gate.open) return; halfLeaves(); gate.wait(); if (gate.spoke && !gate.id) askOnce(); };
        gate.rest = () => { gate.rest = null; while (parts.length) hear(parts.shift()); HEARD.allHeard(session); };
        HEARD.inTurn(() => { if (!gate.rest) return false; if (activeSessions.get(id) !== session) { parts.length = 0; gate.rest = null; HEARD.allHeard(session); return false; } hear(parts.shift()); if (parts.length) return true; ready(); return false; }, session, () => { gate.rest?.(); ready(); });
      } else if (gate && !gate.open && !gate.timer) gate.wait();
    }
  }
  // B-54e3: an older wrapper's gate holds for about a second, and a person's send in it goes into the ring at once: the read's half line leaves
  // NOW, or the send stood glued to it and was no record. The file gives that line back whole, or its rest never comes
  halfLeaves();
  // B-54e3 (主开发 r15132): this attach joined a wrapper that spoke before it and says no fence — what it said between its last write and the
  // connect is in no ring of this hub life. The place is marked, after the catch-up's text and before the pty's first byte: nothing past it
  // enters the kept head while the wrapper's own file still holds that hole (journal-head noteHole; a ring with no kept head has no mark).
  // r15182: a gate that already opened without its gap closed waits for its mark here; one that opens so later marks the place itself
  if (gate) { gate.wired = true; if (gate.lost) gate.hole(); } else if (!newWrapper) require('./journal-head.js').noteHole(session);
  // r6510 (2) THE HOLDS A LIVE SESSION RELEASES AT ITS END — the exit teardown's own list, in its own order and words, moved here
  // unchanged so the two ends that release a live session (the teardown below; the ladder's end, endGone) run ONE list. → midTurn.
  const releaseLiveHolds = () => {
    let midTurn = !!session._isStreaming;   // was it working (B-f698, below)? Read in front of what clears it
    inputRoad.heldEnds(session);   // row B-b4bf: what still waits here never went, and its asker hears it now
    inputRoad.giveUp(session, 'process-ended');   // B-54e3: an answer that waited for a bridge never reached this process — said while the pages still listen
    // Real teardown: clean up subagent file watchers and normalizers
    if (session.subagentWatchers) {
      for (const [, entry] of session.subagentWatchers) {
        if (entry.watcher) entry.watcher.close();
        if (entry.retry) clearTimeout(entry.retry);
      }
      session.subagentWatchers.clear();
    }
    if (session._subNormalizers) { session._subNormalizers.clear(); }
    if (session._normalizer) { session._normalizer.listeners.length = 0; }
    if (session._interruptTimer) { clearTimeout(session._interruptTimer); session._interruptTimer = null; }
    // B-f698: was it WORKING when it died — a turn running, or background tasks the CLI still listed live
    // (the 2026-09-24 three were between turns with Workflows in flight)? Read before this teardown clears it.
    try { midTurn = midTurn || (session._normalizer?.backgroundTasks?.() || []).length > 0; } catch { }
    session._isStreaming = false;
    noteTurnFlight(session, Date.now()); // nothing is in flight from a dead process (lane cache-warmth-tiles r3)
    // lane queued-is-not-woke round 2: the wrapper is GONE (its socket with it) — what it held of ours is handed back BY THE
    // HUB to the next-turn road and its reservations returned (never «waiting for the current turn» on a stopped conversation)
    try { const qc = session.claudeSessionId || session.backendSessionId; if (qc) deliverRef?.noteProcessGone?.(qc); } catch (e) { console.warn(`[deliver] ${id}: queued hand-back failed: ${e.message}`); }
    // THE THIRD EXIT OF THE COMPACTION CLAIM (§2.11, round 7). `_streamingKind
    // === 'compacting'` is a statement about a process that is now gone, and
    // this path clears `_isStreaming` but used to leave the kind set — so a
    // wrapper that died mid-compaction left every attached client holding
    // "Compacting: running <hook> hooks…" and every later "Prompt is too long"
    // card without the rewind-and-retry sentence it exists to give. Retire it
    // through the consumer's OWN named function (bound at attach), BEFORE the
    // `exited` broadcast, so the frame arrives while the client still has a
    // live view — never by clearing the field from here, which would be
    // exactly the silent exit the consumer's census forbids.
    try { session._retireCompaction?.(); } catch { }
    // THE OTHER TURN-LIFECYCLE CLAIM THIS EXIT OWES (2026-09-13 r3 §8). An
    // unscoped weekly rejection defers its BUCKET MARK to the end of the turn
    // (the CLI has no `seven_day_<model>` type, so only the banner or the
    // turn-end evidence rule can name the lane). `settleTurnLane` is reachable
    // only from `noteTurnEnd`, i.e. from claude's `result` record — and a turn
    // that ends by the wrapper DYING never produces one, so the wall was
    // dropped entirely where master's immediate write left a mark. A dropped
    // wall is the money direction: the member reads healthy to every other
    // conversation. Same shape as `_retireCompaction` above — the consumer's
    // own named function, bound at attach, never a reach into engine state.
    try { session._settleTurnLane?.(); } catch (e) { console.warn('[wall] teardown lane settle failed:', e.message); }
    return midTurn;
  };
  // r6510 (1) THE LADDER's END: five consecutive attaches refused by a GONE master (each: no preamble, its own exit, both rungs «none»).
  // The hub did NOT see this process end — it infers it — so the end is the BOOT's dead-socket road, never the exit's: the session is
  // recorded STOPPED (name, account, groups kept — boot-restore's keepGoneStopped), NOTHING is started by itself (no unexpected-exit
  // rule, no resume, nothing billed), no meta is deleted, and the socket file is never touched (only the next boot's own dead-socket
  // road removes a dead socket). THE RELEASE CENSUS (r6510 (2)) — the exit teardown's own rows:
  //   DONE here: releaseLiveHolds (sub-agent watchers + normalizers, the normalizer's listeners, the interrupt timer, the turn's flight,
  //     the queued hand-back noteProcessGone, the compaction claim, the turn lane); the one log line; the `exited` broadcast (reason
  //     process_gone); the helper and main asks; the exit pairs (exitProxyRef.onSessionEnd); the live list — in the kill path's order,
  //     the teardown before the session leaves it, and the stopped record kept only after (the stopped list's live check reads the
  //     live list); the held inputs (said, never dropped silently: `unsent` in the exited frame and the line); the ladder's own counts.
  //   NOT DONE, and why: the wrapper meta's settle, the CLI death's words and the «no conversation» breaker — no exit of the CLI was
  //     SEEN, only refused attaches (their words are dtach's, never read); the exit tomb and the wrapper files' removal — the boot's
  //     road keeps them (the resume line and the next boot's duplicate judge read the sidecar); the meta's delete — the record stands
  //     (r6510 (1)); the unexpected-exit rule — nothing is started by an inference (r6510 (1)).
  // B-b79a: WHAT WAITED WITH A WRAPPER THAT WAS KILLED OUTRIGHT goes back into the box, by the wrapper's own file (one that ends says it itself: read once either way). What it was is said by
  // the `exited` frame, for the chat's own listeners are gone by then
  const giveBackLeft = (left) => { const putBack = putback.atEnd(session, id, left); return putBack ? { putBack } : {}; };
  const endGone = (lad, tries, waited) => {   // waited: what its wrapper's file says waited with it, read off the loop (ladderNext)
    if (activeSessions.get(id) !== session) return;
    const wasOn = releaseLiveHolds() && !session._exitAsked;
    const held = session._bridgeHeldInputs, unsent = held && held.pty === null && Array.isArray(held.lines) ? held.lines.length : 0;
    nothingHeld(session); session._ladder = null; session._reattachAttempts = 0;
    console.log(`[session] process gone ${id} mode=${session.mode} backend=${session.backend || 'claude'} — ${lad.gone} attaches in a row refused by a master that is gone (no preamble, its own exit, both rungs «none»; ${tries} tries): recorded as STOPPED, nothing started, its socket file left as it is${unsent ? `; ${unsent} typed line(s) never reached it` : ''}`);
    try { global.__vsEvent?.('session-process-gone', String(session.backend || 'claude')); } catch { }
    session._resumeLoad = null;   // r12897 B3: the session's own end clears a resume's loading fact (the pages clear its line on «exited»)
    try { deliverRef?.noteLoadGone?.(session); } catch { }   // r13238 (2): the frames that load held are given back now, once
    const left = giveBackLeft(waited);   // B-b79a: before the note and what lets a conversation go: the words go back to the one this window is of now
    noteRun(activeSessions, id, session, { stands: { sockName: session.sockName } });   // 主开发 r15027: what this run had, for the restart that names it (row B-89ee: its record stands, and the next start of the hub retires it once more)
    try { require('./window-standing.js').current().ended(id, session); } catch { }   // row B-0848: a conversation this window was not proven to have left is let go (behind the note: what its start still owed it is that one's)
    // …and its record, which stands with its socket file and the wrapper's, says so once the drafts are on the disk: the hub's next start finds all three and would give the same words back again
    keepMark(session, id);
    broadcastToSession(session, id, { type: 'exited', sessionId: id, reason: 'process_gone', ...(unsent ? { unsent } : {}), ...left });
    try { require('./helper-asks').forget(session); } catch { }
    try { require('./main-asks').forget(session); } catch { }
    try { require('./journal-head.js').endLife(session); } catch { }   // B-54e3 round 395 R7: its kept head's life ends with it
    INTERACTIVE.ended(session);
    require('./turn-log.js').gone(session, { itself: wasOn });   // the turn that ran was cut, and nobody asked for that (row B-5418)
    try { exitProxyRef.onSessionEnd?.(session, id); } catch { }
    activeSessions.delete(id);
    try { const keep = ladderParts().keepGoneStopped; if (typeof keep === 'function') keep({ id, session }); else console.warn(`[session] ${id}: its stopped record is not kept (the restore's part is not provided)`); } catch (e) { console.warn(`[session] ${id}: its stopped record is not kept (${e.message})`); }
    broadcastActiveSessions();
  };
  // r6510 THE LADDER's NEXT STEP — ONE decision for an attach that ended and for a re-attach that could not START (r6587 (2): its
  // socket file gone when the timer fires, or its spawn threw — a FAILED attach of the run, never «gone»; without it the ladder's mark
  // stood for good with no attach and no timer, every send answered «reconnecting»)
  const ladderNext = (lad, tries, verdict) => {
    if (session.pty || activeSessions.get(id) !== session || session._ladder !== lad) return;   // a new attach, an end or a person's act meanwhile
    lad.gone = verdict === 'gone' ? lad.gone + 1 : 0;   // GONE counts only in a row: an owned master or no answer breaks the run
    if (lad.gone >= LADDER_GONE_MAX) {
      const ends = (waited) => {   // B-b79a: the file is read off the loop, so the person's own end may have begun meanwhile: it says this end itself; one that broke off clears its marks, and then it is said here
        if (session.pty || activeSessions.get(id) !== session || session._ladder !== lad) return;
        if (session._ending || session._endState) { if (session._ending) setTimeout(() => ends(waited), 1000).unref?.(); return; }
        endGone(lad, tries, waited);
      };
      require('./queue-putback.js').leftOnFile(BUFFERS_DIR, id).then(ends);
      return;
    }
    if (tries <= 5) {
      const again = () => {
        if (session.pty || activeSessions.get(id) !== session || session._ladder !== lad) return;
        // 主开发 r15447: never under an end that is under way, nor on a row ENDED and not proven gone (reattachLocalPty's two marks): armed before
        // the person's Terminate, it opened an attach the end had not named. Looked at again meanwhile: an end that broke clears its marks
        if (session._ending || session._endState) { if (session._ending) setTimeout(again, 1000 * tries); return; }
        let once = false;
        const notStarted = () => { if (once) return; once = true; session._reattachAttempts = (session._reattachAttempts || 0) + 1; ladderNext(lad, session._reattachAttempts, 'not-started'); };
        let began = false;
        // repaint: this is a RE-attach — replay the buffer so clients aren't left blank (dtach replays nothing; shells never repaint)
        if (session.socketPath && fs.existsSync(session.socketPath)) { try { attachToDtach(id, session.socketPath, session, { repaint: true, fence: goesOnFrom(id, session), onNotStarted: notStarted }); began = true; } catch { } }
        if (!began) notStarted();
      };
      setTimeout(again, 1000 * tries);
      return;
    }
    // the release's stop (five tries, a master that is not proven gone): the session STAYS, never ended — said by name to a send
    lad.stopped = verdict === 'owned' ? 'its process still owns its socket, yet five attaches in a row ended' : verdict === 'no-answer' ? 'five attaches in a row ended and the liveness check gave no answer' : verdict === 'not-started' ? 'its re-attach could not start' : 'five attaches in a row ended';
    inputRoad.giveUp(session, 'not reconnected');   // B-54e3: the answers that waited for this ladder — their questions wait again, said
    console.warn(`[session] ${id}: the re-attach ladder stopped after ${tries - 1} tries (${lad.stopped}) — the session is kept as it is, its socket file untouched`);
  };
  ptyProcess.onExit((ev) => {
    // Session already torn down (e.g. this is a stale PTY exiting after kill) — nothing to do
    if (!activeSessions.has(id)) return;
    // B-318f (主开发 r8919 / r8920): an end under way owns the session — its holder, ended FIRST while the row stands, starts no re-attach
    // ladder and no teardown of its own here (the end answers, then removes the row itself). 主开发 r9058: nor does a row ENDED and not
    // proven gone (its later look under way, or given up) — a person ended it, nothing attaches to it again by itself; and an exit seen
    // under either LETS ITS HANDLE GO (off the row, as the ladder does below): no door signals a number whose process was reaped
    if (session._ending || session._endState) { if (session.pty === ptyProcess) session.pty = null; return; }
    const isCurrent = session.pty === ptyProcess;

    // Detach path: dtach socket still alive → the session survives, only this
    // attach PTY died. Do NOT tear down watchers/normalizer listeners here —
    // the session keeps running and clients stay attached.
    // ONLY «NOT THERE» ENDS A CONVERSATION HERE (主开发 r16411; the boot's late road judges so since r6829): a disk that answers this look with an error says nothing about
    // its process, and `existsSync` says no for every error — read as an end, it took the row, the record and the buffer of a living one
    const notThere = (p) => { try { fs.statSync(p); return false; } catch (e) { return !!e && e.code === 'ENOENT'; } };
    if (cleanupOnExit && session.socketPath && !notThere(session.socketPath)) {
      // Stale PTY (a replacement was already attached, e.g. broken-stdin
      // recovery): must not null the fresh pty or schedule re-attach.
      if (!isCurrent) return;
      INTERACTIVE.parted(session);
      const carry = takeHeldInputs(session);   // B-c20d verify r1: a never-spoke pty that EXITS forwarded nothing either — its held inputs ride this ladder's re-attach (setupSessionPty replays them; dropped, the message was lost)
      session.pty = null;
      if (carry.length) session._bridgeHeldInputs = { pty: null, lines: carry, replaying: true };
      // Auto re-attach so the session doesn't become a zombie (LIVE in the sidebar but input-dead). Bounded retries; the counts
      // reset only when an attach CONNECTS (its preamble — r6510: the ONE owner above; any byte reset them, and a refused attach's own
      // line made the ladder re-attach once a second for good).
      session._reattachAttempts = (session._reattachAttempts || 0) + 1;
      const tries = session._reattachAttempts, lad = session._ladder || (session._ladder = { gone: 0 });
      const step = (verdict) => ladderNext(lad, tries, verdict);
      // GONE asks the rungs only for an attach that NEVER CONNECTED and ended by its OWN exit, on a session of THIS machine
      const judge = ladderParts().socketOwnedNow;
      if (!connectedPtys.has(ptyProcess) && ownExitOf(ev) !== null && ladderJudges(session) && typeof judge === 'function') {
        Promise.resolve().then(() => judge(session.socketPath)).then((v) => step(v === false ? 'gone' : v === true ? 'owned' : 'no-answer'), () => step('no-answer'));
      } else step(connectedPtys.has(ptyProcess) ? 'connected' : 'not-asked');
      return;
    }

    // A stale PTY must never tear down a session that has a live replacement
    if (!isCurrent && session.pty) return;

    // Real teardown: the holds a live session releases (releaseLiveHolds — ONE list, the ladder's end runs it too, r6510 (2))
    const midTurn = releaseLiveHolds();
    // Child exit code from the wrapper's final meta (2.207.0 — wrappers keep
    // it instead of unlinking; a crash-looping claude previously left zero
    // process-level evidence).
    // B-3052: the SAME read also carries the child's exit SIGNAL and — when
    // the wrapper itself was signalled — which signal (`wrapperSignal`); the
    // socket's fate at this instant is the third fact. ONE pure reader
    // (src/exit-facts.js) builds the line, the event and the tomb.
    // r4: THE READ WAITS FOR THE WRAPPER. When the dtach master dies first
    // (the 2026-09-24 shape) this onExit and the wrapper's SIGHUP record are
    // two consequences of one event; a read at once saw no record (or a
    // half-written one) and printed `wrapper=unfinalized`. settleWrapperMeta
    // polls, bounded (WRAPPER_SETTLE_MS), while the meta names a wrapper that
    // is still running without a finalized record — the common exits
    // (finalized, Terminate's unlinked meta, a SIGKILLed wrapper) read ONCE,
    // synchronously, exactly as before.
    const wrapperMetaPath = path.join(BUFFERS_DIR, id + '.json');
    const over = endOut(id, session); let buried = null;   // row B-333c: a deletion waits for this end's own files
    const finishTeardown = (wrapperMeta, settle) => { // (body at its pre-r4 indentation: the diff is the wait)
    try {
    // The wait yielded the loop: a Terminate (the kill path deletes the
    // session and unlinks its files itself) or a replacement owns it now.
    if (activeSessions.get(id) !== session) return;
    let socketExists = false;
    try { socketExists = !!session.socketPath && fs.existsSync(session.socketPath); } catch {}
    const facts = exitFacts({ meta: wrapperMeta, socketPath: session.socketPath || null, socketExists, wrapperRunning: settle.running, asked: session._exitAsked, now: Date.now() });
    const childCode = facts.code;
    // B-0bd4 U2 (主开发 r7574 (b)): a wrapper that ended on the keeper's MAY-RUN mark — its final meta's remote state (its meta unread:
    // the state its stream said) — the CLI may still run on its machine. Not dropped and never resumed by the hub: kept STOPPED with
    // the mark below (boot-restore keepMayRun), the unexpected-exit resume skipped
    const mayRunMark = wrapperMeta && wrapperMeta.remote && wrapperMeta.remote.state === 'may-run' ? wrapperMeta.remote
      : (session._remoteState && session._remoteState.state === 'may-run' ? session._remoteState : null);
    // CLI-death classifier (2.226.0, user directive "不要静默失败"): known
    // canned errors become a machine reason + the matched line, which rides
    // the `exited` broadcast so the window shows WHY it died (read-only bar /
    // exited overlay) and lands as a telemetry event the admin collector
    // groups fleet-wide. TAIL-scan only — the buffer rotates and an old error
    // hours back must not label a normal exit.
    const third = INTERACTIVE.isInteractive(session) ? INTERACTIVE.lastOf(session) : null, lastOut = third ? third.words : (session.buffer || '').slice(-4096);   // row B-1c52: the third mode keeps no output here, its wrapper says the last rows
    const death = classifyCliDeath(lastOut, childCode);
    const exitReason = death?.reason;
    // Unresumable-conversation stamp (2.207.1): the CLI's canned error means
    // the transcript does not exist on this session's machine — arm the
    // create-side circuit breaker so retries get an explanation, not a loop.
    // Tested INDEPENDENTLY of the classifier's first-match precedence (review
    // finding: another pattern winning must not skip arming the breaker).
    // …and not by a run that a TYPED flag began (row B-eccc, conversation-ops `typedRun`): it states its folder itself. Where nothing says that its program had that conversation, its end is kept as nobody's last run either (`neverHad`, below), or the next Resume would go by that folder and that account
    const { typedRun } = require('./conversation-ops.js'), saysNone = exitReason === 'no_conversation' || /No conversation found with session ID/.test(lastOut);
    const lost = saysNone && typedRun.lost(session), neverHad = lost || typedRun.unproven(session);   // (`lost`: its program knows no such conversation; what its start had to note goes)
    if (saysNone && !lost && !typedRun.is(session) && session._unsaid !== 'resumed') {   // (row B-853f: not behind a look that did answer, and a start under its own id that its program refused: the next one asks that machine again. Where the look did not answer, each further resume would end like this one)
      const cid = session.claudeSessionId || session.backendSessionId;
      if (cid) {
        noConvoRef.map.set(cid, Date.now());
        if (noConvoRef.map.size > 100) noConvoRef.map.delete(noConvoRef.map.keys().next().value);
        console.warn(`[session] unresumable conversation ${cid} — transcript missing on its machine; resumes blocked 10min`);
      }
    }
    if (death) global.__vsEvent?.('cli-death', `${session.backend || 'claude'}/${death.reason}`);
    // Lifecycle line for the ops log (2.206.0) — tonight's black-window
    // forensics found NOTHING in opslog about session deaths; this is the
    // minimum breadcrumb an incident needs.
    console.log(`[session] exited ${id} mode=${session.mode} backend=${session.backend || 'claude'}${childCode != null ? ' code=' + childCode : ''}${exitReason ? ' reason=' + exitReason : ''}${facts.suffix}`);
    global.__vsEvent?.('session-exited', `${session.mode}/${session.backend || 'claude'}${childCode != null ? '/code=' + childCode : ''}${exitReason ? '/' + exitReason : ''}${facts.eventSuffix}`);
    // B-882d's wider gap (主开发 r9145 / r9147): HOW a LOCAL process that ended BY ITSELF ended — ONE record (exit-facts endedByItselfOf: its code,
    // its signal, or «not known»; when the hub saw it) for the 'exited' frame's `ended` (the live window says the row's sentence in place of a bare
    // «Session ended.»; a page of an older bundle does not read the field and draws what it drew before) and for the record kept below. None for
    // an end someone ASKED for (askedBy), a may-run mark (its own record), a paired machine's or a daemon pipe's session, a session this
    // teardown does not clean up. PURE: nothing synchronous is added to this turn but the object
    const byItself = cleanupOnExit && session.sockName && !session.host && !session._dialDeviceId && !session.agentdPipe && !mayRunMark
      ? endedByItselfOf({ facts, metaState: wrapperMeta && typeof wrapperMeta === 'object' ? null : (settle.torn || wrapperMeta != null ? 'torn' : 'missing'), reason: exitReason || null, detail: death?.detail || null, at: Date.now() }) : null;
    // 主开发 r16484: WHY a paired machine's terminal is over, where its holder said: one word of src/spawn/dial-hold.js OVER, never a text of the
    // machine. Its page says it in the reader's language (src/lib/stopped-why.js heldOverText); an older page does not read the field
    let over = null; if (session._dialDeviceId && session.mode !== 'chat') { try { over = dialBridgeRef.whyOver?.(id) || null; } catch { } }
    session._resumeLoad = null;   // r12897 B3: the session's own end clears a resume's loading fact (the pages clear its line on «exited»)
    try { deliverRef?.noteLoadGone?.(session); } catch { }   // r13238 (2): the frames that load held are given back now, once
    const left = giveBackLeft(wrapperMeta && typeof wrapperMeta === 'object' ? leftWaitingOf(wrapperMeta) : settle.torn ? { unread: 'it did not read whole' } : null);   // B-b79a: as above, before the note and what lets a conversation go: the words go back to the one this window is of now
    INTERACTIVE.ended(session);
    facts.refusedAnew = require('./conversation-ops.js').refusedAnew(session, facts);   // row B-853f: a start under a conversation's own id that ended at once (before the note: its next start goes by it)
    noteRun(activeSessions, id, session);   // 主开发 r15027: what this run had, for the respawn (or the restart) that names it
    try { require('./window-standing.js').current().ended(id, session, { mayReturn: !!mayRunMark }); } catch { }   // row B-0848: a conversation this window was not proven to have left is let go (behind the note, as above)
    broadcastToSession(session, id, { type: 'exited', sessionId: id, reason: exitReason, detail: death?.detail, ...(facts.signal ? { signal: facts.signal } : {}), ...left, ...(byItself ? { ended: byItself } : {}), ...(over ? { over } : {}), ...(mayRunMark ? { mayRun: { pid: Number.isSafeInteger(mayRunMark.pid) && mayRunMark.pid > 0 ? mayRunMark.pid : null, why: mayRunMark.why === 'unread' ? 'unread' : 'no-birth', machine: session.hostName || session.host || null } } : {}) });
    try { require('./helper-asks').forget(session); } catch { } // lane S1 verify r1: a dead parent's helper asks wait for nobody — timers cleared, For-you items resolved
    try { require('./main-asks').forget(session); } catch { } // lane parked-ask-inbox: a dead conversation's own asks wait for nobody
    try { require('./journal-head.js').endLife(session); } catch { }   // B-54e3 round 395 R7: its kept head's life ends with it
    require('./turn-log.js').gone(session, { itself: midTurn && !mayRunMark && !session._exitAsked });   // the turn that ran was cut; by whom (row B-5418)
    try { exitProxyRef.onSessionEnd?.(session, id); } catch { } // verify-r2: its exit pairs are dropped with their connections, its waiting asks settled
    activeSessions.delete(id);
    // B-0bd4 U2: the may-run record is the session's own meta (read before its removal; what the hub holds when it is unread), kept
    const mayRunMeta = mayRunMark && cleanupOnExit && session.sockName ? { webuiSessionId: id, backend: session.backend || 'claude', backendSessionId: session.backendSessionId || session.claudeSessionId || null,
      claudeSessionId: session.claudeSessionId || null, name: session.name || '', cwd: session.cwd || '', mode: session.mode || 'chat', host: session.host || null, hostName: session.hostName || null, ...(readSessionMeta(session.sockName) || {}) } : null;
    // B-882d's wider gap (主开发 r9147 (6)): with a record of HOW to keep, the live record leaves only once that record LANDED (below) — a copy
    // that did not land leaves it as it is, never deleted (as the boot's retire waits for its copy); every other end: at once, as before
    if (cleanupOnExit && session.sockName && (!byItself || neverHad)) deleteSessionMeta(session.sockName);
    if (mayRunMeta) require('./boot-restore.js').keepMayRunNow(session.sockName, mayRunMeta, mayRunMark).then(() => broadcastActiveSessions(), (e) => console.warn(`[may-run] ${id}: its record was not kept — ${e && e.message}`));
    // Buffer + wrapper-meta files are only meaningful while the dtach session
    // lives (restore reads them) — on real teardown they're dead weight that
    // used to accumulate forever (129 files / 28MB observed for 8 live
    // sessions; known-backlog item, fixed 2.81.0).
    // FORENSIC TOMBSTONE (2.206.1): keep the buffer TAIL for a week — a
    // crash's stack trace/stderr lives ONLY in the buffer, and deleting it
    // on exit blinded three "why did this session die" investigations in one
    // night (a claude that crash-looped 4× left zero process-level evidence).
    // THE META IS PART OF THE TOMB (B-3052): the wrapper meta is the one file
    // that says whether the wrapper finalized (childExitCode/childExitSignal)
    // or was signalled (wrapperSignal); unlinking it left the .tail without
    // the record that explains it. `<id>.meta.json` = the parsed meta + the
    // teardown's own facts, beside the .tail, under the same 7-day sweep.
    // B-574d (主开发 r15669 (4)): none of it on this turn — the meta is handed to the store writer here, the rest is buryEnd's
    if (cleanupOnExit) {
      const tombDir = path.join(rootDir, 'data', 'exit-tombs');
      const more = keepTomb(path.join(tombDir, `${id}.meta.json`), { ...(wrapperMeta && typeof wrapperMeta === 'object' ? wrapperMeta : (settle.torn ? { metaUnreadable: true } : { metaMissing: true })),
        ...((conversation) => (conversation ? { conversation } : {}))(require('./chat-attachments.js').linkOfSession(session).tx),   // row B-333c: a chat's own side file names none, and with the conversation these go (a branch that still waited had none of its own)
        exitedAt: Date.now(), socketFate: facts.socketFate, wrapperFate: facts.wrapperFate, settleMs: settle.waitedMs }, id);
      putback.keptBack(session).then((mark) => { if (mark) more({ left: undefined }); }).catch(() => { });   // B-b79a: the words it held are in the box, on the disk: the copy goes on without them
      buried = buryEnd(tombDir, id, more, session).catch((e) => console.warn(`[session] ${id}: its end's files were not all put away (${(e && e.code) || 'error'}) — what is left stays for the age sweep`));
    }
    // B-882d (主开发 r7552): a process that ended BY ITSELF after an error ended its turn — its wrapper's meta says so
    // (`endedAfterError`: data/bin/agy-wrapper.js) — keeps a kept record of its own, the session already out of the live map: the wake
    // road reads it (one start by a waiting delivery, never a second before a turn of it ended well). A meta that is missing or torn
    // writes nothing: «not known», as before. Nothing starts here.
    // …and a conversation STARTED from such a record that ends again before any turn of it ended well — whatever its exit — counts again
    // (boot-restore keepExitedAfterError judges both: neither ⇒ nothing is kept, the release's road)
    const afterError = wrapperMeta && typeof wrapperMeta === 'object' && wrapperMeta.endedAfterError && typeof wrapperMeta.endedAfterError === 'object' ? wrapperMeta.endedAfterError : null;
    // B-882d's wider gap (主开发 r9145 line 4): …and with NO such fact, the record of HOW it ended by itself (`byItself`) — the same ONE keeper
    // decides (an after-error fact keeps its richer record, which carries the code too), through the store writer AWAITED to its landing, off
    // this turn (r9147 (9)). Its landing (or nothing to keep: no conversation id, an end on purpose standing) lets the live record go; a copy
    // that did NOT land keeps it (r9147 (6)); then the list's own broadcast, so every open page's row reads the record (r9147 (7))
    if (session.sockName && !session.host && !neverHad) {
      const liveWaits = !!byItself;   // the live record's delete waits for this keep (above)
      const settled = (kept) => {
        if (!liveWaits) return;
        if (kept && kept.unwritten) { console.warn(`[exit] ${id}: its live record is left as it is — the record of how it ended did not land`); broadcastActiveSessions(); return; }   // 主开发 r9208 (3): its row («how is not known») reaches every open page live on this branch too
        deleteSessionMeta(session.sockName);
        if (kept && kept.stopReason === 'exited-by-itself') broadcastActiveSessions();
      };
      try { require('./boot-restore.js').keepExitedAfterError(session.sockName, session, id, afterError, byItself).then(settled, (e) => { console.warn(`[exit] ${id}: its record of how it ended was not kept — ${e && e.message}; its live record is left as it is`); }); }
      catch (e) { console.warn(`[exit] ${id}: its record of how it ended was not kept — ${e && e.message}; its live record is left as it is`); }
    }
    // row B-eccc: …nobody's last run (`neverHad`), but where its program did not say that it knows no such conversation, no waiting message starts that one behind it either.
    // One that ended with an error code of its own, almost nothing written and no screen drawn (a flag it does not know, typed beside that one), was left by nobody: that record stands as it was. (A code above 127 says a signal: an interrupt is a person leaving. So is «No, exit» at a
    // program's first question, with whatever code: it hid the cursor, or took the keys, to ask. How long it ran is not asked: a quiet run that breaks later is no person leaving either)
    const out = third && !third.never ? null : String(third ? third.words : session.buffer || ''), stumbled = out !== null && !!byItself && byItself.code > 0 && byItself.code < 128 && !afterError && out.length <= 2048 && !/\x1b\[\?(?:25l|1049h|2004h)/.test(out);
    if (neverHad && byItself && !saysNone && !stumbled) require('./boot-restore.js').keepEndOnOlderNow(`${session.backend || 'claude'}:${session.claudeSessionId || session.backendSessionId}`, afterError, byItself).then((kept) => { if (kept) broadcastActiveSessions(); }, (e) => console.warn(`[exit] ${id}: its end was not written on the record that stands of its conversation (${(e && e.code) || 'an error'})`));
    // B-f698: an UNEXPECTED exit while working is resumed ONCE by itself (no continue, no bill) + one For-you item;
    // a second one only notifies. The rule is PURE (exit-facts unexpectedExitVerdict) over the facts the line printed.
    if (!mayRunMark) try { require('./unexpected-exit').onExit(session, id, facts, { midTurn }); } catch (e) { console.warn(`[unexpected-exit] ${id}: not judged — ${e.message}`); }
    broadcastActiveSessions();
    } finally { Promise.resolve(buried).then(over, over); }
    };
    settleWrapperMeta(wrapperMetaPath, WRAPPER_SETTLE_MS, finishTeardown);
  });
}

// Is `pid` still the wrapper that writes `metaPath`? (B-3052 r4) — its argv
// carries the meta path (`node <wrapper> <buf> <meta> …`, the dtach tail), so
// a recycled pid, a zombie (empty cmdline) or a gone process all answer no.
// One sync read of /proc/<pid>/cmdline (procfs, never a mountpoint). Without
// /proc (macOS) the answer degrades to "a process with that pid exists".
const HAS_PROC = (() => { try { return fs.existsSync('/proc/self/cmdline'); } catch { return false; } })();
function wrapperProcessLive(pid, metaPath) {
  if (!Number.isInteger(pid) || pid <= 1) return false;
  if (!HAS_PROC) { try { process.kill(pid, 0); return true; } catch { return false; } }
  let argv;
  try { argv = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf-8').split('\0'); } catch { return false; }
  const base = path.basename(metaPath);
  return argv.some((a) => a === metaPath || path.basename(a) === base);
}
// Read the wrapper meta for the teardown (B-3052 r4): once, synchronously,
// unless the meta names a wrapper still running without a finalized record
// (`awaitsWrapper`) or the read is torn — then re-read every
// WRAPPER_SETTLE_STEP_MS until that wrapper is gone / the read parses, for at
// most `maxMs`. Calls `done(meta, {running, torn, waitedMs})` exactly once.
function settleWrapperMeta(metaPath, maxMs, done) {
  const t0 = Date.now();
  const attempt = () => {
    let meta = null, torn = false;
    try {
      const raw = fs.readFileSync(metaPath, 'utf-8');
      try { meta = JSON.parse(raw); } catch { torn = true; }
    } catch (e) { torn = !!e && e.code !== 'ENOENT'; }   // absent: Terminate unlinked it, or it was never written; a disk that answers with an error says nothing of what stands in it
    const running = !torn && awaitsWrapper(meta) && wrapperProcessLive(meta.pid, metaPath);
    if ((torn || running) && Date.now() - t0 < maxMs) { setTimeout(attempt, WRAPPER_SETTLE_STEP_MS); return; }
    done(meta, { running, torn, waitedMs: Date.now() - t0 });
  };
  attempt();
}

// Read/write session metadata
// lane hub-loop-stalls commit 2: a meta's UPDATES reach the disk through THE STORE WRITER (its own thread; the owner's
// hub held its loop on this rename, 4 holds ≥ 1 s in six hours) — the latest text not yet on disk is kept HERE and
// readSessionMeta answers it (this process reads its own write); a meta's FIRST version (a new socket) is written
// synchronously, so a kill can never leave a live socket without its meta. Directory scanners that read the files
// themselves (boot-restore, the usage ledger's repair and re-bake, weekly-lanes-unfold) may see a version up to
// one write old (≤ META_DEBOUNCE_MS + the 500 ms gap + the write) — the census row says so. (r15710: whoever else needs a
// fact of every record asks this door's index, below.)
const META_DEBOUNCE_MS = 100;
const pendingMeta = new Map();    // file → the latest meta TEXT not yet on disk
const writingMeta = new Map();    // file → the text the writer's thread is writing now
const knownMeta = new Set();      // files whose first version is ON DISK (this process wrote it, or the directory listed it)
const listedMetaDirs = new Set();  // round 3 (law 3): A FILE'S FIRST VERSION IS A FACT OF THE DISK, NOT OF THIS PROCESS — the
                                   // meta directory is listed ONCE per process (one readdir), so after a restart the first
                                   // update of an existing meta takes the writer; only a file that does not exist yet (a
                                   // socket being born) is written here, synchronously
function knownOnDisk(dir, fp) {
  if (knownMeta.has(fp)) return true;
  if (!listedMetaDirs.has(dir)) { listedMetaDirs.add(dir); try { for (const f of fs.readdirSync(dir)) if (f.endsWith('.json') && !_metaTombstones.has(f.slice(0, -5))) knownMeta.add(path.join(dir, f)); } catch { } }   // (a deleted one whose file is still on its way out stands for nothing)
  return knownMeta.has(fp);
}
/** THE RECORD KEPT IN MEMORY (B-54e3, the hub that stood still with its disk; 主开发 r15710): a record the disk is KNOWN to have is kept here
 *  as its text, and asked of the disk no more while it stands. Every «read, change one field, write» (a prompt's
 *  marks, a task list, a rename, a mode) read the whole file on the hub's loop, each a hold of the whole hub while the storage stalled.
 *  THE TEXT, never the object: each reader parses its own, so none can change another's. SET by a read that answered whole and by a write
 *  that landed; DROPPED at the record's delete, and at a `sync` write (its caller renames the file next). NEVER KEPT: a record that is
 *  missing, torn or unread (each is asked again, as before), one deleted in this run. IT IS TRUE because these files have ONE writer,
 *  this door — whoever else touches the folder in a running hub (boot-restore) renames a record it just wrote `sync`, or touches the
 *  `.stopped` / `.orphan` / kept copies; the home rename rewrites them before this module is made (scripts/test-session-record-kept.mjs
 *  names every one). A record edited by hand under a running hub is not seen until the next start, and the next write goes over it */
const keptMeta = new Map();       // file → the record's text, as the disk has it
function keepMeta(fp, text) {
  if (typeof text !== 'string' || text[0] !== '{' || _metaTombstones.has(path.basename(fp, '.json'))) return;
  keptMeta.set(fp, text); knownMeta.add(fp);   // (what the disk has is on the disk: a restored record's first update lists no folder)
}
/** what the kept records weigh, for the memory census (server.js `caches`): one text a conversation, no ceiling of its own — it leaves
 *  with its record */
function keptMetaCensus() {
  let chars = 0; for (const t of keptMeta.values()) chars += t.length;
  return require('../cache-bounds.js').cacheRow('conversation records', { bytes: chars, count: keptMeta.size, unit: 'records', basis: 'their characters' });
}
/** r15710's second unit: WHOEVER NEEDS A FACT OF EVERY RECORD asks this door's index (src/server/session-records.js), never the folder. It
 *  reads the records held here; its one fill, after the start, hands this door the folder's list (a first write then lists nothing) */
const recordIndex = require('./session-records.js').serve(META_DIR, {
  texts: () => [...pendingMeta, ...[...keptMeta].filter(([fp]) => !pendingMeta.has(fp))],
  has: (sock) => { const fp = path.join(META_DIR, sock + '.json'); return pendingMeta.has(fp) || keptMeta.has(fp); },
  readOff: (sock) => readSessionMetaOff(sock).then(async (r) => { if (r && r.m && r.m.starting) await takeAwayUnstarted(sock, r.m); return r; }),   // r15710 (3): a start the last hub did not live to make
  listed: (names) => { listedMetaDirs.add(META_DIR); for (const n of names) if (!_metaTombstones.has(n.slice(0, -5))) knownMeta.add(path.join(META_DIR, n)); },
});
const storeWriter = () => require('../store-writer.js').storeWriter();
/** B-574d (lane bl-jobs, slice «session-and-job-records»; the family's ruling (b)): THE EXIT TOMB's record is made ONCE at a
 *  conversation's END — by every real teardown (a person's close or kill, an agent's end, a crash); at worst a MASS STOP, N tombs in
 *  one turn of the loop. By that rate its META takes THE STORE WRITER: one job each (no debounce), atomic and SYNCED on the writer's
 *  thread (which makes the tombs' folder where there is none), forgotten once it lands — the release wrote it on the hub's loop, unsynced.
 *  Nothing reads the meta right after: the forensics read it later by name, the 7-day sweep by its age. A write that fails is SAID ONCE for
 *  its conversation and stays the writer's (kept in memory, retried at the writer's pace, as every store's) until it lands.
 *  → a function that adds facts learned after the end's own turn (buryEnd: a tail that was not read whole) and has the record written again */
function keepTomb(tombPath, tomb, id) {
  const W = storeWriter();
  let said = false;
  const write = () => W.dirty(tombPath, { name: 'exit-tomb.write', debounceMs: 0, makeDir: true, produce: () => JSON.stringify(tomb),
    onWritten: (ok, err) => {
      if (ok) { try { if (W.owed(tombPath) === null) W.forget(tombPath); } catch { } return; }   // landed, nothing newer owed: the writer keeps no entry for it
      if (err && err.code === 'EDROPPED') return;   // r12667 R2 (a): a DROP is owed again (the writer says it) — never a failure line, never the failure's one saying spent
      if (!said) { said = true; console.warn(`[session] exit tomb meta for ${id} not written yet (${(err && (err.code || err.message)) || 'a failed write'}) — kept in memory, the store writer retries it`); }
    } });
  write();
  return (facts) => { Object.assign(tomb, facts); write(); };
}
/** The last 64 KB of an ended conversation's buffer, kept as `<id>.tail`, off the loop: read to the length asked at its start, written beside
 *  its name, synced, renamed. → null: it STANDS (or there was no buffer), so the buffer may go · else WHY NOT, for the tomb's `tailUnread`:
 *  {asked, read} (r7308, THE SHORT-READ LAW: no .tail from unread bytes) or {error} (r7522 (3): an open, a read or a write that failed — a
 *  full disk): the BUFFER IS KEPT, it is then the only whole evidence (the age sweep takes it, the tomb's own life) */
async function keepTail(tombDir, id) {
  const fsp = fs.promises, fp = path.join(tombDir, `${id}.tail`);
  let fh = null;
  try {
    try { fh = await fsp.open(path.join(BUFFERS_DIR, id + '.buf'), 'r'); } catch (e) { if (e && e.code === 'ENOENT') return null; throw e; }   // no buffer: nothing to keep
    const size = (await fh.stat()).size, take = Math.min(size, 65536), tail = Buffer.alloc(take);
    const got = await readExact(fh, tail, 0, take, size - take);
    if (got < take) return { asked: take, read: got };
    await fsp.mkdir(tombDir, { recursive: true, mode: 0o700 });
    await FC.renameSyncedAsync(`${fp}.tmp-${process.pid}`, fp, tail, { where: 'a conversation\'s last output (exit tomb)', say: (l) => console.warn('[session] ' + l) });
    return null;
  } catch (e) { return { error: (e && e.code) || 'error' }; }
  finally { if (fh) await fh.close().catch((e) => console.warn(`[session] ${id}: its buffer did not close after its last words were read (${(e && e.code) || 'error'})`)); }
}
/** B-574d (主开发 r15669 (4)): A CONVERSATION's END PUTS ITS FILES AWAY OFF THE HUB's LOOP, in one order: the tail; only when it stands, the
 *  wrapper's files; then the week's sweep. A stop or a crash in between finds the buffer and the side file whole beside a tail or none —
 *  never neither; the age sweep takes them. `more` = keepTomb's: what the tail's read found is said in the tomb's record. */
async function buryEnd(tombDir, id, more, session = null) {
  const tailUnread = await keepTail(tombDir, id);
  if (tailUnread) more({ tailUnread });
  if (activeSessions.has(id)) return;   // alive again under this id meanwhile: the files are the living one's
  if (session) await require('./chat-attachments.js').atEnd(path.join(path.dirname(tombDir), 'chat-attachments'), id, session).catch((e) => console.warn(`[session] ${id}: the folder of its dropped files was not told whose it is (${(e && e.code) || 'error'})`));
  await WF.removeWrapperFiles(BUFFERS_DIR, id, { keepBuf: !!tailUnread, of: session, back: () => activeSessions.has(id) }); // THE ONE LIST (lane human-cli r5): .buf, .json, .receipts; r7308: the .buf kept when its tail was not read whole
  await sweepTombs(tombDir);
}
/** The tombs' own sweep: a .tail or a .meta.json older than 7 days goes (exit-facts tombExpired). It looked at EVERY kept tomb on the loop at
 *  EVERY end (6000 looks beside 3000 ended conversations); now after an end, at most once an hour, one walk at a time, one file at a time,
 *  off the loop — so a tomb can stand an hour (or until the next end) past its week. */
let tombSweep = null, tombsSweptAt = -Infinity;
function sweepTombs(tombDir) {
  if (tombSweep || performance.now() - tombsSweptAt < tombSweepEvery) return tombSweep || Promise.resolve();
  tombsSweptAt = performance.now();
  tombSweep = (async () => {
    const fsp = fs.promises; let names = [];
    try { names = await fsp.readdir(tombDir); } catch (e) { if (e && e.code !== 'ENOENT') console.warn(`[session] the ended conversations' kept records could not be listed (${e.code || 'error'}) — looked at again in an hour`); }
    for (const f of names) {
      const fp = path.join(tombDir, f);
      try { if (tombExpired((await fsp.stat(fp)).mtimeMs, Date.now())) await fsp.unlink(fp); } catch { /* gone already, or looked at again in an hour */ }
    }
  })().finally(() => { tombSweep = null; });
  return tombSweep;
}
// r3137 (lane bl-chat-c — SESSION-META UNDER THE STORE-READ LAW): a record whose read FAILED or whose bytes do NOT PARSE is UNREAD
// (src/server/session-meta-verdict.js) — never the empty record «not there» (ENOENT) is. NOTHING is written over it: a writer's
// change WAITS (its fields kept for that record, the newest per field) and is saved MERGED over the record the moment it reads; the
// one delete road keeps it. Its re-read is OFF the loop by the family's helper (src/store-read-hold.js), ONE helper per UNREAD
// record (made at its failed read, stopped at its lift): the helper's ladder, one read in flight with its copy, the family's ceiling
// shared with every store, torn bytes copied aside once per content then lifted EMPTY, and its live list for the one notice.
const SMV = require('./session-meta-verdict.js');
const metaHolds = new Map();     // sockName → its helper while unread (and after a torn lift: listed with its copy until the process ends)
const waitingMeta = new Map();   // file → the fields written while its record was unread (saved merged at the read)
const metaValid = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const durableOwed = new Set();   // r10208: fp → a durable patch's change still owed (its tries write durable until one lands)
const durablePatches = new Map();   // r10118: fp → durable patches not settled yet (patchSessionMeta's `durable`)
const metaSeq = new Map();   // fp → writes handed to the store so far (patchSessionMeta's «did one land while I read?»)
const metaPatchChain = new Map();   // fp → the newest patch in flight: the patches of ONE file land in the order they were asked
/** PATCH a session's meta with NO synchronous read on the caller's road (lg-recovery U2 cure, law 2 — the bulk flip; U1's
 *  stop fact): a pending copy is patched in memory; else the file is read OFF the loop (fs.promises) and patched; a write
 *  that landed meanwhile ⇒ read again (bounded — then nothing: a stale copy never overwrites a newer one); the version read
 *  is the owner check's (`prev` — no second read); a socket with no meta of its own gets none (never a stub); the patches
 *  of one file are CHAINED (ON then OFF pressed fast: OFF lands last, whichever read answers first); never rejects.
 *  → Promise<boolean> */
const PATCH_LINK_MS = (patchClock && patchClock.linkMs) || 10 * 1000;   // a link whose read never answers (a hung mount) lets the chain move on after this; its late answer writes nothing
// A PATCH THE STORE GAVE UP ON IS NOT LOST (主开发 10:30Z, «as if a must»: a dropped clear of a stop fact let a restart restore
// the old stop, and the restored-reset arm could continue a finished conversation — a turn nobody typed): it is kept here,
// merged (the newest keys win), and written WITH the next patch of that file; the next patch's own keys win over it
const owedPatch = new Map();   // fp → the owed keys
// r3302 (the money lens: a person's «automatic continue OFF» dropped by a stalled link, a restart before any later patch, the
// conversation back ON and continued — a turn nobody typed): AN OWED PATCH NEVER WAITS FOR SOMEBODY ELSE's WRITE. It is written
// AGAIN BY ITSELF — these tries, off the loop, through the same chain (a newer patch merges it, its own keys winning) — and the
// record's store entry carries it, so ANY write of that record carries it and THE STOP's FLUSH writes it (rank 0: the record read
// then, the owed keys over it); a record unread (r3137), with no record of its own or another live session's gets nothing
const PATCH_AGAIN_MS = (patchClock && Array.isArray(patchClock.againMs) && patchClock.againMs.length && patchClock.againMs) || [2000, 5000, 15000, 30000, 60000];
const owedTries = new Map(), owedOwner = new Map(), writingOwed = new Map();   // fp → {n, timer, said} · the patcher's id · the owed keys a write carries
const STORE_LATER = Symbol.for('vibespace.store-writer.later');   // the store writer's «not ready» (by name: src/store-writer.js LATER)
const stalledMeta = new Set();   // r3749: fp whose last read off the loop gave no answer within its bound, and no read has answered since (the stop's flush reads none of them)
const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs): the client words the notice through t()
const OWED_WORDS = {   // r3749: THE PERSON IS TOLD when an owed change's own tries end without a landing — what the person calls the conversation, that it is not on disk, what a restart does
  off: i18nKey('Automatic continue OFF for “{name}” is not saved on disk yet — its storage did not answer. If VibeSpace restarts before it is written, the conversation comes back with automatic continue ON.'),
  on: i18nKey('Automatic continue ON for “{name}” is not saved on disk yet — its storage did not answer. If VibeSpace restarts before it is written, the conversation comes back with automatic continue OFF.'),
  any: i18nKey('A change to “{name}” is not saved on disk yet — its storage did not answer. If VibeSpace restarts before it is written, the change is lost.'),
};
const OWED_TELL_AGAIN_MS = (patchClock && patchClock.tellAgainMs) || 30000;   // r3920 (1): no page open when it was said ⇒ said again when one is (the hub's own page list, asked no oftener)
const owedTold = new Map();   // fp → { sig, n, timer }: the person-facing change a page has been told of
/** r3749 / r3920: the person is told of an owed change of THEIR OWN (the engine's stop fact is not theirs), ONCE per change and only when a
 *  page received it — else it is said again when a page is there (a later moment, the next try's end); at a stop, to the pages connected
 *  before the exit. → the count of pages that got it (0: not yet) */
function tellOwed(sockName, fp, { atStop = false } = {}) {
  if (typeof serverNotice !== 'function') return 0;
  const owed = owedPatch.get(fp) || {};
  const theirs = Object.fromEntries(Object.entries(owed).filter(([k]) => k !== 'stoppedBy'));
  if (!Object.keys(theirs).length) return 0;
  const sig = JSON.stringify(theirs), t0 = owedTold.get(fp) || {};
  if (t0.sig === sig) return t0.n;   // this change was told: a page got it
  let name = sockName;
  try { for (const x of activeSessions.values()) if (x && x.sockName === sockName) { name = x.name || sockName; break; } } catch { }
  const key = owed.autoResume === false ? OWED_WORDS.off : owed.autoResume === true ? OWED_WORDS.on : OWED_WORDS.any;
  let n = 0; try { n = Number(serverNotice(`meta-owed:${sockName}:${Date.now()}`, key.replace('{name}', name), { level: 2, i18n: { key, params: { name } }, journal: `autoResume ${owed.autoResume === false ? 'off' : owed.autoResume === true ? 'on' : 'any'}` })) || 0; } catch { n = 0; }   // B-ae8c step two (X1)
  if (n > 0) { if (t0.timer) clearTimeout(t0.timer); owedTold.set(fp, { sig, n, timer: null }); return n; }
  if (!atStop && !t0.timer) {   // r3920 (1): SAID MEANS A PAGE GOT IT — none did: said again while the change is still owed
    const tm = setTimeout(() => { const x = owedTold.get(fp); if (x) x.timer = null; if (owedPatch.has(fp)) tellOwed(sockName, fp); }, OWED_TELL_AGAIN_MS);
    if (tm.unref) tm.unref(); owedTold.set(fp, { ...t0, timer: tm });
  }
  return 0;
}
function doneOwing(fp) { const o = owedTries.get(fp); if (o && o.timer) clearTimeout(o.timer); owedTries.delete(fp); owedOwner.delete(fp); const w = owedTold.get(fp); if (w && w.timer) clearTimeout(w.timer); owedTold.delete(fp); }
function oweAgain(sockName, fp, owner, fresh = false) {
  if (owner) owedOwner.set(fp, owner);
  try { storeWriter().dirty(fp, { name: 'session-meta.write', debounceMs: META_DEBOUNCE_MS, rank: 0, produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) }); } catch { }
  const o = owedTries.get(fp) || { n: 0, timer: null, said: false }; owedTries.set(fp, o);
  if (fresh) { o.n = 0; o.said = false; }   // r3749: a NEW press joining the owed change gets tries of its own (and its own word at their end)
  if (o.timer) return;
  if (o.n >= PATCH_AGAIN_MS.length) {
    if (!o.said) { o.said = true; console.warn(`[session] ${sockName}: a change of its record (${Object.keys(owedPatch.get(fp) || {}).join(', ')}) could not be written in ${o.n} tries of its own — it is kept and written with the next write of that record, or at the hub's stop`); }
    tellOwed(sockName, fp);   // r3749 / r3920: the person is told when the tries end (never while a try is owed); once per change, when a page got it
    return;
  }
  o.timer = setTimeout(() => { o.timer = null; o.n++; patchSessionMeta(sockName, {}, { owner: owedOwner.get(fp) || owner }); }, PATCH_AGAIN_MS[o.n]);
  if (o.timer.unref) o.timer.unref();
}
/** a record's bytes for the store writer: its pending copy as before; an OWED patch over it, and with no pending copy only on a
 *  synchronous flush (the stop's: the record read then) — else not ready yet (its own tries write it off the loop) */
function metaBytes(fp, o) {
  const t = pendingMeta.get(fp), owed = owedPatch.get(fp);
  const plain = () => { if (t === undefined) return null; writingMeta.set(fp, t); return t; };
  if (!owed || SMV.isMarked(path.basename(fp, '.json'))) return plain();   // an unread record: what waits is saved at its read (r3137)
  // r3749 (c): only FLAGS ride another write's bytes (a person's or the engine's: no other writer restates them); any other owed key rides
  // the chain alone, as the release did — no stamp orders it against a later whole write
  if (!Object.keys(owed).every((k) => META_FLAG_KEYS.has(k))) return plain();
  const keys = Object.keys(owed).join(', '), sock = path.basename(fp, '.json');
  let base = null;
  if (t !== undefined) { try { base = JSON.parse(t); } catch { base = null; } }
  else if (keptMeta.has(fp)) base = JSON.parse(keptMeta.get(fp));   // r15710: the record is in memory — the owed change needs no read, at a stop or before it
  else if (o && o.sync) {   // the stop's flush (sync by nature) — r3749: never on a record whose last read off the loop never answered (a storage that may hang the exit)
    if (stalledMeta.has(fp)) { console.warn(`[session] ${sock}: the stop's flush does not read its record (its last read off the loop gave no answer in its bound) — the owed change (${keys}) is NOT written`); tellOwed(sock, fp, { atStop: true }); return plain(); }   // r3920 (2): the pages connected are told before the exit
    try { base = JSON.parse(fs.readFileSync(fp, 'utf-8')); } catch (e) { console.warn(`[session] ${sock}: the stop's flush could not read its record (${(e && (e.code || e.name)) || 'error'}) — the owed change (${keys}) is NOT written`); tellOwed(sock, fp, { atStop: true }); return plain(); }
  }
  else return STORE_LATER;
  const who = owedOwner.get(fp) || null;
  if (!metaValid(base) || !Object.keys(base).length || (who && base.webuiSessionId && base.webuiSessionId !== who && activeSessions && typeof activeSessions.has === 'function' && activeSessions.has(base.webuiSessionId))) return plain();   // never a stub; never into another live session's record
  // r3749 THE MUST: the merged text IS the pending copy — a writer that spreads the record while this write is in flight spreads the
  // person's value (the owed change is then done only when a record carrying it lands)
  const text = JSON.stringify({ ...base, ...owed });
  pendingMeta.set(fp, text); writingMeta.set(fp, text); writingOwed.set(fp, owed);
  metaSeq.set(fp, (metaSeq.get(fp) || 0) + 1);   // r15936: a text made HERE is a newer record too — a read off the loop begun before it never puts its older text back
  return text;
}
const leavingMeta = new Set();   // r15936: files whose newest write is a `sync` one: its caller renames the file, whether or not the write's answer has come by then
function metaWritten(fp, ok) {
  const t = writingMeta.get(fp), newest = pendingMeta.get(fp) === t; writingMeta.delete(fp); if (ok && newest) pendingMeta.delete(fp);
  if (ok && !leavingMeta.has(fp)) keepMeta(fp, t);   // r15710: it landed — what the disk has now, kept
  if (newest) leavingMeta.delete(fp);   // that write landed; or it failed: its next try lands after the caller's rename, a file of its own, kept as any other
  const ow = writingOwed.get(fp); writingOwed.delete(fp);
  if (ok && ow && owedPatch.get(fp) === ow) { owedPatch.delete(fp); doneOwing(fp); }
}
function patchSessionMeta(sockName, patch, { owner = null } = {}) {
  const fp = path.join(META_DIR, sockName + '.json');
  const durable = !!(arguments[2] && arguments[2].durable) || durableOwed.has(fp);   // r10118: the capture's adopt asks it (the signature stays the store's own); r10208: its owed tries stay durable too
  if (durable) durablePatches.set(fp, (durablePatches.get(fp) || 0) + 1);   // its writes go durable until it settles (its tries too): writeSessionMeta reads the mark
  const link = () => {
    const owed = owedPatch.get(fp) || null;
    if (!owed && !Object.keys(patch || {}).length) return Promise.resolve(true);   // r3302: a try of its own that a newer patch already wrote
    const full = owed ? { ...owed, ...patch } : patch;   // never an older value over a newer one: this patch's keys last
    const tok = { dead: false }; let t = null;
    return Promise.race([patchMetaOnce(sockName, fp, full, 3, owner, tok), new Promise((r) => { t = setTimeout(() => { tok.dead = true; stalledMeta.add(fp); console.warn(`[session] ${sockName}: a meta patch's read gave no answer in ${PATCH_LINK_MS / 1000} s — dropped (its keys are kept: written again by its own tries, by the record's next write, or at the stop)`); r(false); }, PATCH_LINK_MS); if (t.unref) t.unref(); })])
      .finally(() => clearTimeout(t))
      .then((ok) => { if (ok) { if (owedPatch.get(fp) === owed) { owedPatch.delete(fp); doneOwing(fp); } }
    else if (tok.never) owedPatch.set(fp, full);   // r3749: a patch that can never land (no record of its own, another live session's) — kept for the next patch, as the release did: no tries, no word
    else { owedPatch.set(fp, full); oweAgain(sockName, fp, owner, Object.keys(patch || {}).length > 0); }
    return ok; });
  };
  const p = (metaPatchChain.get(fp) || Promise.resolve()).then(link, link);
  metaPatchChain.set(fp, p);
  if (durable) { const done = (ok) => { const n = (durablePatches.get(fp) || 1) - 1; if (n > 0) durablePatches.set(fp, n); else durablePatches.delete(fp); if (ok === true) durableOwed.delete(fp); else durableOwed.add(fp); }; p.then(done, () => done(false)); }   // r10208: a durable patch that did not land leaves its record OWED durable — the next try (oweAgain) writes durable too
  p.then(() => { if (metaPatchChain.get(fp) === p) metaPatchChain.delete(fp); }, () => { if (metaPatchChain.get(fp) === p) metaPatchChain.delete(fp); });
  return p;
}
/** row B-8656: is what was last asked of that record still on its way: the record not read yet, that read unanswered, or its write queued or under way. Not where the disk refused the write: that one is kept and tried again, and is no answer
 *  to wait for. A property of the one door, as writeSessionMeta's (src/server/browser-goes-on.js) */
patchSessionMeta.waits = (sockName) => {
  const fp = path.join(META_DIR, sockName + '.json'); if (waitingMeta.has(fp)) return true;
  if (!pendingMeta.has(fp)) return stalledMeta.has(fp) && !keptMeta.has(fp);
  let why = null; try { why = storeWriter().whyNotDurable(fp); } catch { } return !(why && why.why === 'failed');
};
// the fields a patch may carry WITHOUT the identity work a meta write does (the usage attribution, the browser binding): a
// flag the person or the engine sets — it changes neither the conversation, the account nor the browser the record names
const META_FLAG_KEYS = new Set(['autoResume', 'stoppedBy', 'waitedBack', 'interactive', 'hintsSeen']);   // (interactive: what is known of a conversation of the third mode, written by its road alone, interactive-road.js)
function patchMetaOnce(sockName, fp, patch, tries, owner, tok = null) {
  if (tok && tok.dead) return Promise.resolve(false);   // its link timed out: a late answer never writes behind a later patch
  const flagOnly = Object.keys(patch || {}).every((k) => META_FLAG_KEYS.has(k));
  // THE OWNER, by the patcher's own id (the read's should): a file another session owns is never patched with this one's
  // choice — the collision is said, as writeSessionMeta's own check says it
  // refused only when ANOTHER LIVE session owns the file (a restored conversation whose id was derived from its socket's name is
  // still the file's — the readers' should: a plain id comparison refused its own patches)
  const mine = (m) => { if (!owner || !m || !m.webuiSessionId || m.webuiSessionId === owner || !(activeSessions && typeof activeSessions.has === 'function' && activeSessions.has(m.webuiSessionId))) return true; console.error(`[session] META COLLISION on ${sockName}: owned by ${m.webuiSessionId}, patched for ${owner} — not written`); try { global.__vsMetric?.('session-meta-collision', 1); } catch { } return false; };
  const owed = pendingMeta.get(fp);
  if (owed !== undefined) { let m = null; try { m = JSON.parse(owed); } catch { m = null; } return m && typeof m === 'object' && mine(m) ? writeSessionMeta(sockName, { ...m, ...patch }, { prev: m, flagOnly }) : Promise.resolve(false); }
  const kept = keptMeta.get(fp);
  if (kept !== undefined) {   // r15710: the record is in memory — patched there, no read a stalled storage could leave unanswered
    const m = JSON.parse(kept);
    if (Object.keys(m).length && mine(m)) return writeSessionMeta(sockName, { ...m, ...patch }, { prev: m, flagOnly });
    if (tok) tok.never = true;   // (r3749: nobody's or another's — never lands by trying again)
    return Promise.resolve(false);
  }
  const seq0 = metaSeq.get(fp) || 0;
  return fs.promises.readFile(fp, 'utf-8').then((t) => { stalledMeta.delete(fp); try { return JSON.parse(t); } catch { return null; } }, (e) => { stalledMeta.delete(fp); if (tok && e && e.code === 'ENOENT') tok.never = true; return null; }).then((m) => {   // (r3920: a MISSING record never lands by trying again — no tries, never «its storage did not answer»)   // (r3749: a read that answers, even with an error, ends the stall)
    if (tok && tok.dead) return false;
    if (pendingMeta.has(fp)) return patchMetaOnce(sockName, fp, patch, tries, owner, tok);   // a newer copy in memory: patch IT (never «gave up» while one is there)
    if ((metaSeq.get(fp) || 0) !== seq0) return tries > 0 ? patchMetaOnce(sockName, fp, patch, tries - 1, owner, tok) : false;
    if (!m || typeof m !== 'object' || !Object.keys(m).length || !mine(m)) { if (tok && m !== null) tok.never = true; return false; }   // (r3749: a record of nobody's or another's — never lands by trying again; a failed read (null) may)
    return writeSessionMeta(sockName, { ...m, ...patch }, { prev: m, flagOnly });
  }).catch(() => false);
}
/** r10118 (lane lg-store-writes): the copy a write handed over and the disk has not taken yet — the newest record (undefined: none) */
function owedMeta(sockName) {
  if (metaGoing.has(path.join(META_DIR, sockName + '.json'))) return {};   // 主开发 r15711: its removal is under way — «not there» from the turn it was asked, whatever the disk still shows
  const owed = pendingMeta.get(path.join(META_DIR, sockName + '.json'));
  if (owed === undefined) return undefined;
  try { return JSON.parse(owed); } catch { return SMV.unreadMeta({ code: 'its pending copy did not parse' }); }
}
/** r10118: how many writes of this record were handed to the store so far — a read taken in hand is current while it has not moved */
function metaSeqOf(sockName) { return metaSeq.get(path.join(META_DIR, sockName + '.json')) || 0; }
/** r10118 (主开发: «the boot holds the loop for none of them»): THE SAME VERDICT, READ OFF THE LOOP — the boot's probe reads each
 *  survivor's record by fs.promises and hands it to the restore with the write count it was read at ({ m, seq }). An owed copy is the
 *  record (no read); a write handed over while the read was out makes it read again (at most 3), then the one synchronous read. */
async function readSessionMetaOff(sockName) {
  const fp = path.join(META_DIR, sockName + '.json');
  for (let tries = 0; tries < 3; tries++) {
    const seq = metaSeq.get(fp) || 0;
    const owed = owedMeta(sockName);
    if (owed !== undefined) return { m: owed, seq };
    if (keptMeta.has(fp)) return { m: JSON.parse(keptMeta.get(fp)), seq };   // r15710
    let read;
    try { read = { text: await fs.promises.readFile(fp, 'utf-8') }; } catch (error) { read = { error }; }
    if ((metaSeq.get(fp) || 0) === seq && !pendingMeta.has(fp)) return { m: metaVerdict(sockName, fp, read), seq };
  }
  return { m: readSessionMeta(sockName), seq: metaSeq.get(fp) || 0, onLoop: true };   // r10208: three reads each crossed by a write — the one synchronous read, SAID (the probe counts it in the restore's line)
}
function readSessionMeta(sockName) {
  const fp = path.join(META_DIR, sockName + '.json');
  const owed = owedMeta(sockName);
  if (owed !== undefined) return owed;
  if (keptMeta.has(fp)) return JSON.parse(keptMeta.get(fp));   // r15710: the disk is asked only for a record not kept
  // r3137: THE VERDICT AT THE ONE READ (its own sync read, as before: no second read) — data · «not there» (ENOENT: the empty record,
  // a new conversation's first write) · UNREAD (a failed read, torn bytes: held, re-read off the loop)
  let read;
  try { read = { text: timedSync('session-meta.read', () => fs.readFileSync(fp, 'utf-8')) }; } catch (error) { read = { error }; }
  return metaVerdict(sockName, fp, read);
}
/** the one verdict of a record's read, whichever road read it (r3137 / r3199 / r3245 / r3749 as they stood) */
function metaVerdict(sockName, fp, read) {
  stalledMeta.delete(fp);   // r3749: the record's synchronous read answered — its storage does not hang the stop's read
  const a = require('../store-read.js').storeAnswer(read, { valid: metaValid });
  // r3199 (the must): a lift on THIS read hands its caller the record WITH the changes that waited (the caller's own write builds on it)
  if (a.state === 'data') { if (!SMV.isMarked(sockName)) { keepMeta(fp, read.text); return a.value; } return liftMeta(sockName, a.value, read.text); }
  if (a.state === 'missing' && !SMV.isMarked(sockName)) return {};
  // r3199: a torn record whose copy is kept and whose file is now gone (the person removed it) is «not there» again
  if (a.state === 'missing' && (SMV.factsOf(sockName) || {}).torn && (SMV.factsOf(sockName) || {}).copy) return liftMeta(sockName, liveExtrasOf(sockName));   // r3245 (2): what the live conversation knows, as a whole restatement does
  if (a.state !== 'missing') holdMeta(sockName, fp, a, read);   // (a «missing» right after a failed read: the helper reads it once more)
  return SMV.unreadMeta(SMV.factsOf(sockName) || { code: a.code || 'unreadable' });
}
/** r3137: the record could not be read — marked UNREAD, its helper made (once) and started on this read's own answer */
function holdMeta(sockName, fp, a, read = null) {
  if (SMV.isMarked(sockName) && metaHolds.has(sockName)) return;
  let liveName = null; try { for (const s of (activeSessions && typeof activeSessions.values === 'function' ? activeSessions.values() : [])) if (s && s.sockName === sockName) { liveName = s.name || null; break; } } catch { }   // r3199: the notice names the conversation where it is known
  SMV.mark(sockName, { code: String(a.code || a.state), torn: a.state === 'corrupt', ...(liveName ? { name: String(liveName).slice(0, 120) } : {}), ...(a.state === 'corrupt' && read && typeof read.text === 'string' ? { text: read.text.slice(0, 1 << 20) } : {}) });
  let h = metaHolds.get(sockName);
  if (!h) {
    h = require('../store-read-hold.js').create({ file: fp, valid: metaValid, aside: (mark) => fp + '.corrupt-' + mark, code: 'session-meta-unread',
      words: (f) => `this conversation's record could not be read (${(f && f.code) || 'unreadable'}) — nothing is written over it; changes wait until it reads`,
      log: (m) => console.warn('[session] ' + m),
      // r3141: TORN BYTES are copied aside once, and the record STAYS UNREAD (never lifted as an empty record: its account, resume id and
      // folder are in the copy only) until a WHOLE record from the live conversation restates it, or a read answers
      onLift: (value, facts) => { if (value === null && facts && facts.setAside) { const f = SMV.factsOf(sockName); if (f) f.copy = facts.setAside; return; } liftMeta(sockName, value, value ? JSON.stringify(value) : undefined); } });
    metaHolds.set(sockName, h);
  }
  try { h.start(a); } catch (e) { console.warn(`[session] ${sockName}: its record's hold did not start (${e.message}) — it stays unread`); }
}
/** r3137: the record READ again (a sync read that answered, or its helper's lift: `value` null = lifted empty after torn bytes kept
 *  aside) — the changes that waited are saved ONCE, merged over it */
function liftMeta(sockName, value, text = undefined) {   // text: the bytes the record was read as (r15710: kept from here on; none when no whole read answered)
  if (!SMV.isMarked(sockName)) return value || {};
  SMV.clear(sockName);
  const h = metaHolds.get(sockName);
  if (h) { metaHolds.delete(sockName); try { h.stop(); } catch { } }
  const fp = path.join(META_DIR, sockName + '.json'), w = waitingMeta.get(fp);
  waitingMeta.delete(fp);
  // r3199: a removal asked while the record could not be read (a person's delete, a teardown) is done NOW, at its read
  if (metaDeleteOwed.delete(sockName)) { deleteSessionMetaNow(sockName); return {}; }
  keepMeta(fp, text);
  if (value && value.webuiSessionId) SMV.liftedId(sockName, value.webuiSessionId);   // (a conversation left un-adopted at its start: its id kept by the sweeps this run)
  const merged = { ...(value || {}), ...(w || {}) };
  if (w && Object.keys(w).length) writeSessionMeta(sockName, { ...merged }, { durable: true, prev: value || {} });   // (the record as read, the changes that waited on it; its owner check reads nothing again)
  return merged;   // r3199 (the must): every road of the lift hands on the MERGED record
}
const metaDeleteOwed = new Set();   // r3199: sockNames whose removal waits for their record's read
const metaGoing = new Set();   // 主开发 r15711: the records whose removal is asked and not answered yet (deleteSessionMetaNow): read as «not there»
/** r3199: what the LIVE conversation holds that the five whole writers do not list (they leaned on the spread): its account, its
 *  machine, its group, its lock, its token, its pool — so a torn record restated whole resumes on its own account. The same names the
 *  record's first write gives them (ws-create); only what the session has */
function liveExtrasOf(sockName) {
  let s = null; try { for (const x of (activeSessions && typeof activeSessions.values === 'function' ? activeSessions.values() : [])) if (x && x.sockName === sockName) { s = x; break; } } catch { }
  if (!s) return {};
  const pick = { host: s.host, hostName: s.hostName, keeperSid: s.keeperSid, dialDeviceId: s._dialDeviceId, bridgePort: s._bridgePort, dialReversePort: s._dialReversePort,
    modelLocked: s._modelLocked || undefined, lockedModel: s._lockedModel, lockedContext: s._lockedContext, spawnContext: s._spawnContext, agentToken: s.agentToken,
    taskId: s._initialGroupId, taskIds: s._initialGroupIds && s._initialGroupIds.length ? s._initialGroupIds : undefined, letGoThreads: s._letGoThreads, letGoAt: s._letGoAt, letGoOlder: s._letGoOlder || undefined, startOwes: s._birthBind, begunNot: s._begunNot, begunId: s._begunId, openedThere: s._openedThere, frontThere: s._frontThere || undefined, copyOwn: s._copyOwn || undefined, unsaid: s._unsaid || undefined, ticked: s._ticked, ticksHere: s._ticksHere, nobody: s._nobody, nextWaits: s._nextWaits || undefined, outOwed: require('../window-standing.js').outOwedKept(s._outOwed) || undefined, outDone: s._outDone || undefined, browserWent: s._browserWent || undefined, startGave: s._startGave, startAs: s._startAs, accountId: s._accountId,
    billingHow: s._billingHow, oatRoad: s._oatRoad, oatGen: s._oatGen, heldPoolMember: s._heldPoolMember, poolPin: s._poolPin, worktree: s._worktree, worktreePath: s._worktreePath,
    valuesNotKnown: s._valuesNotKnown || undefined, wentOn: s._wentOn || undefined, argsLeftOut: s._argsLeftOut, modelLeft: s._modelLeft, startedByKey: s._startedByKey, savedAtStart: s._savedAtStart, beforePlan: s._beforePlan || undefined };   // r16359 / B-4492 / r15096 / B-a69b / B-4e07: what a restart of it reads
  return Object.fromEntries(Object.entries(pick).filter(([, v]) => v !== undefined && v !== null && v !== ''));
}
// Tombstones (2.89.1): teardown deletes the meta, but debounced/straggler
// writers (status flush, todo coalesce, attribution) can fire AFTER the delete
// and resurrect the file from a PARTIAL object — observed as metas with
// sessionId/sockName null, which then confuse the next restore (a real
// restart-data-loss chain). sockNames are unique per spawn, so a deleted one
// is never legitimately written again.
const _metaTombstones = new Map(); // sockName → deletedAt
// COLLISION DETECTOR (a fleet user's 2026-08-11 incident, root-fixed in 2.302.0 —
// this is the belt): a session-meta file belongs to ONE webui session. If a
// write would land on a file already owned by a DIFFERENT session, two
// sessions are sharing a sockName and the identity fields are about to
// cross — that is how a session ended up carrying ANOTHER conversation's
// claudeSessionId (and then resuming the wrong, possibly-live conversation:
// the double-writer hazard, not a cosmetic bug). Never silent.
function sessionMetaOwnerConflict(sockName, meta, had = undefined) {
  try {
    const prev = had !== undefined ? had : readSessionMeta(sockName);   // a caller that just read it hands it in (no second read)
    const a = prev && prev.webuiSessionId, b = meta && meta.webuiSessionId;
    if (a && b && a !== b) {
      console.error(`[session] META COLLISION on ${sockName}: owned by ${a}, written by ${b} — two sessions share a socket name (identity fields would cross)`);
      try { global.__vsMetric?.('session-meta-collision', 1); } catch {}
      return true;
    }
  } catch {}
  return false;
}
// AGENT BROWSER (P0 r5): the conversation → browser-key binding lives in a
// store the kill and pty-exit paths never unlink (`deleteSessionMeta` below
// removes the meta FILE, and §3.2.1's resume rung read only that file — so
// the product's own Terminate → Resume minted a new key every time, measured).
// Recorded HERE because every producer of a meta record passes through this
// function, including the ones that learn the conversation id late (the init
// frame, the lock file). Lazy: an instance that never spawns a browser-keyed
// session never touches the store.
let _browserBindings = null;
const browserBindings = () => _browserBindings || (_browserBindings = require('./browser-bindings.js').create({ dataDir: path.dirname(META_DIR) }));
/** r3786 (LAW 5): the conversation a key was decided for, JOINED into its kept folder's note at this same choke point (off the loop, bounded) */
const keptNoteJoin = (key, sid) => { try { require('./browser-kept-note.js').join(path.join(path.dirname(META_DIR), 'browser-profiles'), key, sid); } catch { } };
/** `{durable: true}` — A BINDING OR A PERSON'S ACT (round 2, law B: the conversation's backend session id after a fork /
 *  resume, a model lock, effort, permission mode, response style, a goal, a rename, a reach level, an editor in
 *  flight; a pool pin's durable half is its own record since B-526c unit 2 — src/pool-pin-record.js): the write is the writer's NEXT (off the loop, rank 0 at a stop) and the returned promise resolves when it is
 *  on disk (false: it failed — kept, retried; the caller tells the person) — the caller ANSWERS after it. `{sync: true}`
 *  — a caller that renames / reads the file itself right after (boot-restore's retireDeadSocket): written here, now.
 *  `{press: true}` beside it: a page's chip or word waits for that, so the wait ends with the drive's silence (src/store-writer.js).
 *  Everything else (stamps, caches, rings re-derived) is paced. Census ⑦ (scripts/test-store-write-census.mjs) pins every
 *  call by scope. */
/** 主开发 r6682 — THE HUB KEEPS ITS OWN LAW, WHATEVER A CLIENT SAYS OR FORGETS: at most ONE conversation's first record takes a sync on the
 *  hub's loop inside FIRST_SYNC_WINDOW_MS (5 s); every other first record inside that window takes the bulk road (written at its moment
 *  unsynced, its synced copy enqueued on the store writer at once) — a preset applied by a person, a group's start, an automation's burst,
 *  any road a later change adds. WHY 5 s: on a data folder where one sync takes about a second, the loop then spends at most a fifth of
 *  its time on first-record syncs in the worst burst, and a person's own single starts are seconds apart (each its own press). A client's
 *  bulk word is a hint that can only make a create bulk, never single. A power loss between a bulk record's first write and the writer's
 *  synced copy loses no more than the release (its write was unsynced too). SINCE 主开发 r15710 (3) a create's record takes neither road: it
 *  lands off the loop before the start (landFirstRecord, below); this law holds what still writes a first record here. FIRST_SYNC_WINDOW_MS stands at the module's head; the window
 *  and its clock at create()'s head. */
/** THE RECORD LANDS BEFORE ANYTHING OF THE CONVERSATION RUNS (B-54e3, the hub that stood still with its disk; 主开发 r15710 (3)): «nothing is
 *  spawned before the record has landed; the start waits for the landing with a bound; a start whose record does not land in the bound is
 *  refused by name to the person and leaves nothing behind». The release started the process and then wrote its first record HERE, synced, in
 *  the same turn: a data folder that stood for a minute held the whole hub for that minute. Now the create (src/ws-create.js) hands the record
 *  it knows to the store writer and waits for the disk's answer, off the loop; the process is started after it; what the start then adds is
 *  an ordinary paced write (the file is known on the disk: that write never syncs here).
 *  `starting` marks the record until that write: a hub that dies between the landing and the start leaves a record with nothing running, and
 *  the next hub takes it away (takeAwayUnstarted). NOT DONE at the landing: the usage attribution and the browser key's binding (the write
 *  after the start does both), so a refused start has bound nothing.
 *  → { ok: true } | { ok: false, slow, code }: not in the bound (slow), or the write failed (its code); its record is taken back either way */
async function landFirstRecord(sockName, meta) {
  const fp = path.join(META_DIR, sockName + '.json'), W = storeWriter(), held = pendingMeta.get(fp) || keptMeta.get(fp);
  startingHere.add(sockName);
  sessionMetaOwnerConflict(sockName, meta, held ? JSON.parse(held) : {});   // from memory (no read on the loop)
  pendingMeta.set(fp, JSON.stringify({ ...meta, bufferOwner: meta.bufferOwner || 'server', starting: Date.now() }));
  metaSeq.set(fp, (metaSeq.get(fp) || 0) + 1);
  W.dirty(fp, { name: 'session-meta.write', debounceMs: 0, rank: 0, makeDir: true, produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) });
  if (await W.durable(fp, { timeoutMs: landFirstRecord.boundMs })) return { ok: true, slow: false, code: null };
  const why = W.whyNotDurable(fp) || {};
  dropFirstRecord(sockName);
  return { ok: false, slow: why.why === 'queued', code: why.code || null };   // r16145 (b): the writer's word — a code, else the error's name (else «an error»: its thread hands no name); never its message (the journal and the person's sentence say it)
}
/** a start that was refused, or failed, after its record was handed over: the record goes, its file unlinked on the writer's thread (a
 *  write in flight lands first). An unlink the storage refuses is said, and the next hub takes the record away */
function dropFirstRecord(sockName) {
  startingHere.delete(sockName);
  deleteSessionMetaNow(sockName, { what: null }).then((r) => { if (!r.removed && r.why !== 'absent') console.warn(`[session] ${sockName}: the record of a start that did not happen was not removed (${r.why}): the next start of VibeSpace takes it away`); });
}
/** read by the fill after the start (the index's readOff): a record still marked `starting` whose hub died before it started anything. Its
 *  socket AND its wrapper's own files must be ABSENT by name (any other answer keeps it: something may run), no conversation holds it, and a
 *  daemon's pipe session (no socket by nature) is left to its own road */
async function takeAwayUnstarted(sockName, meta) {
  const id = meta.webuiSessionId, absent = (p) => fs.promises.lstat(p).then(() => false, (e) => !!e && e.code === 'ENOENT');
  const ours = () => startingHere.has(sockName) || [...activeSessions.values()].some((s) => s && s.sockName === sockName);
  if (!SOCKETS_DIR || !id || meta.agentdPipe || ours()) return;
  for (const p of [path.join(SOCKETS_DIR, sockName), path.join(BUFFERS_DIR, id + '.buf'), path.join(BUFFERS_DIR, id + '.json')]) if (!(await absent(p))) return;
  if (ours()) return;
  console.warn(`[session] ${sockName}: the last run of VibeSpace ended before this conversation was started: its record is taken away`);
  dropFirstRecord(sockName);
}
landFirstRecord.boundMs = Number.isFinite(firstLandMs) && firstLandMs > 0 ? firstLandMs : FIRST_LAND_MS;   // the create says it to the person too
writeSessionMeta.first = landFirstRecord; writeSessionMeta.dropFirst = dropFirstRecord;   // the create's two doors, properties: the ws ctx contract hands writeSessionMeta alone (as writeLayouts.note)
function writeSessionMeta(sockName, meta, { durable = false, press = false, sync = false, prev = undefined, flagOnly = false, whole = false, bulk = false } = {}) {
  if (_metaTombstones.has(sockName)) return Promise.resolve(true);
  if (!durable && durablePatches.size && durablePatches.has(path.join(META_DIR, sockName + '.json'))) durable = true;   // r10118: a durable patch's write (patchSessionMeta's mark)
  // r3141: a WHOLE record from the live conversation (`whole`: the five writers that restate every key the session holds) restates a
  // TORN record — the mark ends, the changes that waited ride under it; keys the live conversation does not list come from nowhere
  // (said once: the torn bytes stay in their copy)
  if (whole && SMV.isMarked(sockName) && (SMV.factsOf(sockName) || {}).torn && (SMV.factsOf(sockName) || {}).copy) {   // r3199: the copy FIRST, always
    const f = SMV.factsOf(sockName), fpw = path.join(META_DIR, sockName + '.json'), w = waitingMeta.get(fpw);
    SMV.clear(sockName); waitingMeta.delete(fpw);
    const h = metaHolds.get(sockName); if (h) { metaHolds.delete(sockName); try { h.stop(); } catch { } }
    console.warn(`[session] ${sockName}: its torn record (kept aside${f && f.copy ? ' as ' + f.copy : ''}) is restated whole from the live conversation — keys it does not list are only in that copy`);
    return writeSessionMeta(sockName, { ...(w || {}), ...liveExtrasOf(sockName), ...Object.fromEntries(Object.entries(meta || {})) }, { durable, sync, flagOnly, prev: {} });   // r3245 (3): `prev` given — the owner check reads the still-torn file NO second time (no second mark)
  }
  // r3137 (1): NO WRITER SAVES OVER A RECORD IT COULD NOT READ — the change WAITS for the record (its fields, the newest per field;
  // the unread mark is a symbol and is not one of them) and is saved merged over it the moment it reads
  if (SMV.isMarked(sockName) || SMV.isUnread(meta)) {
    const fpw = path.join(META_DIR, sockName + '.json');
    waitingMeta.set(fpw, { ...(waitingMeta.get(fpw) || {}), ...Object.fromEntries(Object.entries(meta || {})) });
    if (!SMV.isMarked(sockName)) { const w = waitingMeta.get(fpw); waitingMeta.delete(fpw); return patchSessionMeta(sockName, w || {}); }   // r3199: it read meanwhile — the change is PATCHED off the loop (no second synchronous read)
    return Promise.resolve(false);
  }
  if (startingHere.size) startingHere.delete(sockName);
  if (meta && meta.starting) { meta = { ...meta }; delete meta.starting; }   // r15710 (3): the mark of a record landed before its start leaves with the first write after it
  sessionMetaOwnerConflict(sockName, meta, prev);
  // SESSION-BRAIN step 1 (design §session-brain campaign): the buffer's OWNER
  // is EXPLICIT in every session record. Today the server writes
  // data/session-buffers/<id>.buf for every session including remote ones
  // (the relayed stdout) — 'server'. When session.open (R6) moves parsing +
  // buffer ownership device-side, those records say 'device' and the attach
  // path routes by THIS FIELD instead of assuming. Both readers work either
  // way; no behavior changes until a record actually says 'device'.
  if (meta && typeof meta === 'object' && !meta.bufferOwner) meta.bufferOwner = 'server';
  // tmp+rename (2.219.0): the most frequently written core store was the only
  // non-atomic one — an OOM kill mid-write left truncated JSON that poisoned
  // the next restore.
  const fp = path.join(META_DIR, sockName + '.json');
  const tmp = fp + '.tmp';
  const text = JSON.stringify(meta);
  metaSeq.set(fp, (metaSeq.get(fp) || 0) + 1);
  let done = Promise.resolve(true);
  const firstVersion = !sync && !knownOnDisk(META_DIR, fp);
  let noFolder = null;   // 主开发 r15669 (4): the first record met no folder (made at the hub's start, gone since): the store writer's thread makes it below, never a look for it here
  if (firstVersion) {   // its FIRST version (a socket being born — never a live socket without its meta after a kill): here, now   // only where THIS thread writes (a paced write — a file known on disk — makes no sync call)
    // B-574d (lane lg-store-writes, 主开发 r6516 / r6559): THE SYNCED REPLACE (src/fd-close.js renameSynced) — here and now as before (its
    // order and its moment unchanged: a start never loses its record). A PERSON's (or an agent's) single start: its temp SYNCED before its
    // rename, so a power loss never leaves a born conversation with an empty or torn record held as damaged. (主开发 r15710 (3): the CREATE's first
    // record no longer comes here: it landed through the store writer before anything was started — landFirstRecord.) A BULK moment — the hub's own
    // window (r6682: a second first record inside FIRST_SYNC_WINDOW_MS, whatever road it came by), or a
    // caller's bulk word (the boot's readopt of orphans, one orphan alone too): the same door with NO sync on the
    // loop, and its synced copy enqueued on the store writer at once (written at the writer's next turn, off the loop). A write, sync or rename that fails throws as the
    // release's write did (the temp removed); a sync the file system does not do at all lands, said once (renameSynced's own law)
    const t0 = performance.now(), viaWriter = bulk || t0 - firstSyncedAt < firstSyncWindow;   // r6682: the hub's own burst rule (a client's bulk only adds)
    if (!viaWriter) firstSyncedAt = t0;   // r6732: the window closes BEFORE the sync runs — a sync that throws (EIO, a full disk) still sends the next 5 s by the bulk road, on purpose: a disk that just failed is not asked again on the loop
    try { timedSync('session-meta.write', () => FC.renameSynced(tmp, fp, text, { sync: !viaWriter, where: 'a conversation\'s first record (session-meta)', say: (l) => console.warn('[session] ' + l) })); }
    catch (e) { if (!e || e.code !== 'ENOENT') throw e; noFolder = e; }
    if (!noFolder) { knownMeta.add(fp); pendingMeta.delete(fp); keepMeta(fp, text); }
    if (viaWriter && !noFolder) { pendingMeta.set(fp, text); storeWriter().dirty(fp, { name: 'session-meta.write', debounceMs: 0, produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) }); }   // the bulk's synced copy, enqueued on the store writer at once (off the loop)
  }
  if (sync || noFolder) {
    // round 3 (law 3): a caller that renames / reads the file right after (boot-restore's retireDeadSocket) — this version
    // SUPERSEDES a paced one in flight: that write lands first, then this one, on the writer's thread, waited for here
    // (round 2 forgot the flying write, whose landing was then unlinked: the file this write had just made was deleted)
    pendingMeta.set(fp, text); if (!noFolder) leavingMeta.add(fp);   // (a first record whose folder was missing: nobody renames it, its landing is kept)
    storeWriter().dirty(fp, { name: 'session-meta.write', debounceMs: 0, makeDir: true,
      produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) });   // r3302: the owed keys ride it
    const r = storeWriter().flushSync([fp]);
    if (r.left.length && noFolder) { pendingMeta.delete(fp); storeWriter().forget(fp); throw noFolder; }   // a first record that did not land fails its start, as any other write's failure does
    if (r.left.length) console.warn(`[session] ${sockName}: its meta could not be written before its rename (${r.left[0].why}) — kept in memory, retried`);
    if (noFolder) knownMeta.add(fp);
    else {
      knownMeta.add(fp); keptMeta.delete(fp);   // r15710: its caller renames the file next — the record is no longer here to answer
      recordIndex.askAgain(sockName, fp, text);   // …and to who asks for every record it stands as it was until the folder, asked after this turn, says so
    }
  } else if (!firstVersion) {
    pendingMeta.set(fp, text);
    storeWriter().dirty(fp, { name: 'session-meta.write', debounceMs: META_DEBOUNCE_MS, ...(durable ? { rank: 0 } : {}),
      produce: (o) => metaBytes(fp, o), onWritten: (ok) => metaWritten(fp, ok) });   // r3302: the owed keys ride it
    if (durable) done = storeWriter().durable(fp, { press }).then((ok) => { if (!ok) { let wn = null; try { wn = storeWriter().whyNotDurable(fp); } catch { } console.warn(`[session] ${sockName}: a binding / a person's choice is in memory but not on disk yet (${wn && wn.why === 'queued' ? `its write is still queued${wn.ahead > 0 ? ` behind at least ${wn.ahead} other write${wn.ahead === 1 ? '' : 's'}` : ''} — the storage is slow; kept, written in its turn` : 'its write failed — kept, retried'})`); } return ok; });
  }
  // A FLAG PATCH skips the identity work (the U2 cure's read: a pooled hub's attribution scans every session with a sync
  // readlink inside): it changes none of the fields the attribution and the binding read
  if (flagOnly && prev && typeof prev === 'object') return done;
  try { recordUsageAttribution(meta, { sockName }); } catch {} // usage-ledger account-by-time (B-87fd (3), r6485: its sockName names the record's key when its process is not found)
  // r6: the id a record may BIND is not always the id it NAMES — a claude/codex
  // fork carries the PARENT's conversation id until the harness announces its
  // own, and binding it here moved the parent onto the fork's browser
  // (measured). `bindableIdOf` answers '' while the record says it was forked
  // from the very conversation it names; the store's own belt refuses a move.
  // r7: and it answers '' when the record names a conversation its key was
  // NOT decided for (`browserKeyFor`, an implicit fork adopted by the
  // consumer) — that one is SAID once per (session, id), because the running
  // process keeps the browser it spawned with and nothing else would tell.
  // row B-d63b: …and the key a start owes its conversation (its disk did not answer) is bound the same; its folder's note goes with the browser it gets
  // row B-8656: a key that goes along with the conversation begun in its window (`browserWent`) is moved behind this write, once it is on the disk, and its folder's note with it (src/server/browser-goes-on.js)
  try { const key = require('./browser-bindings.js').keyOfRecord(meta); if (key) { const b = browserBindings(); if (!b.onItsWay(b.bindableIdOf(meta), key, meta.browserWent)) { const sid = b.bindableIdOf(meta); if (sid) b.record(sid, key); else b.noteUnbound(meta, sockName); if (sid && meta.browserKey) keptNoteJoin(key, sid); } } } catch (e) { console.warn('[browser] binding record failed: ' + (e && e.message)); }
  return done;
}
function deleteSessionMeta(sockName) {
  // r3137 (2): NO REMOVER REMOVES BY AN UNREAD RECORD — the one delete road (a dead socket's retire, a teardown) keeps it
  // r3199: a person's delete or a teardown asked meanwhile is REMEMBERED (no write lands meanwhile: the tombstone) and done at the read
  // r3245 (4): what is TRUE at the delete — remembered in memory only: done when the record reads in this run; a restart before then
  // finds the record again (no debt kept in a new store) — the notice's row says «its removal waits for its read»
  if (SMV.isMarked(sockName)) { metaDeleteOwed.add(sockName); _metaTombstones.set(sockName, Date.now()); const f = SMV.factsOf(sockName); if (f) f.removalOwed = true; console.warn(`[session] ${sockName}: its record could not be read — kept now; its removal is done when it reads in this run (a restart before then finds it again)`); return false; }
  return deleteSessionMetaNow(sockName);
}
/** → its file's removal, answered {removed, why}. `what` = the words a removal the disk refuses is said by (null: the caller says it) */
function deleteSessionMetaNow(sockName, { what = `${sockName}: its live record` } = {}) {
  _metaTombstones.set(sockName, Date.now());
  if (_metaTombstones.size > 4096) _metaTombstones.delete(_metaTombstones.keys().next().value);
  const fp = path.join(META_DIR, sockName + '.json');
  recordIndex.gone(fp); pendingMeta.delete(fp); keptMeta.delete(fp); knownMeta.delete(fp); leavingMeta.delete(fp); metaSeq.set(fp, (metaSeq.get(fp) || 0) + 1 /* r10208: bumped, never reset to 0: a record read in hand before a delete never matches again */); owedPatch.delete(fp); doneOwing(fp); stalledMeta.delete(fp);   // (the patch's counter, owed keys, own tries, word and stall fact go with the file)
  try { storeWriter().forget(fp); } catch {}   // its pending write dropped; one in flight lands BEFORE the unlink, never after
  // 主开发 r15711 (it replaces the synchronous removal here; r15710 (3)'s start that did not happen goes by it too): THE LIVE RECORD GOES OFF THE HUB's LOOP, through the store writer's removal
  // door — one call on a disk that stands holds every page for as long as the disk stands. In memory it is gone from this turn on (a read
  // of it answers the empty record while its removal is under way; no write lands: the tombstone); a Terminate's word to the page waits for
  // it, bounded (src/ws-handler.js); a stop finishes it. A hub KILLED HARD before it: a start walks the SOCKETS, and an ended conversation's
  // socket went first — its record alone is listed by nothing; only where the socket's file stood too is it listed as one a restart stopped
  metaGoing.add(fp);
  return WF.removeOffLoop(fp, what).then((r) => { metaGoing.delete(fp); return r; });
}

// ── SESSION LIVENESS (2026-09-09, the restore incident) ────────────────────
// A restored dtach session must STREAM without the user typing — that is the
// whole restart-survival promise. It stopped doing so because the daemon
// attach path FIRE-AND-FORGOT the open: `openSession()` resolves as soon as
// the `open-session` control frame is written, `handle.ready` (the daemon's
// `session-open` reply / `session-error` / pre-ready link death) was never
// awaited, and `setupSessionPty` ran on the shim regardless. An open that the
// daemon never completed is then a SILENTLY dead pty: no journal line, the
// session still LIVE in the sidebar, nothing to re-attach because the shim's
// onExit never fires either. Production (2026-09-08 22:20 PDT, v2.369.77):
// twelve sessions restored, one claude session showed "3 Bash · running…" for
// ~8 minutes while its wrapper kept appending to its buffer FILE, and the only
// thing that healed it was the ws input detector at 22:29:05 — i.e. the user
// typing. HONEST LIMIT: the journal proves neither a `session-error` nor an
// `[agentd] connection lost` in that window, so WHICH of the two silent shapes
// (a reply that never came, or one nobody was listening for) hit those
// sessions is not established; both are the same dead bridge and both are
// covered below.
//
// THE PROBE IS A READ, NOT A WRITE. `dtach -a <sock> -E -r winch` emits its
// redraw kickoff `\x1b[H\x1b[J` to the attaching client immediately even when
// the program inside is silent (MEASURED: 1 ms locally; 2–50 ms through the
// daemon over the mux; the terminal branch already strips it as the "attach
// preamble"). So a healthy attach ALWAYS produces a byte within milliseconds
// and a dead bridge never does — no stdin write, no wrapper cooperation, and
// it works for chat AND terminal sessions. Writing a probe LINE was rejected
// on measurement: chat-wrapper acks any stdin line but then forwards an
// unrecognised JSON line straight to claude's stdin and wraps a NON-JSON line
// as a user message (= a billed turn), and the sessions this probe exists for
// are by construction running the PREVIOUS release's wrapper (the 2.361.1
// version-skew class), so a new no-op verb cannot be assumed.
const ATTACH_PROBE_MS = 4000;     // >> the measured 2–50 ms first byte; see the confirm stage below
const ATTACH_PROBE_CONFIRM_MS = 600;
const ATTACH_PROBE_MAX_HEALS = 2; // a bounded heal, never a loop
const DEVICE_OPEN_READY_MS = 5000; // measured open-session→ready: 8 ms worst of 10 (sh), 2 ms (dtach -a), 11 ms for 12 concurrent

/** Did ANY byte arrive from this session's pty since `since`? (the ONE reader
 *  of the stamp — both liveness triggers ask it).
 *  `>=`, not `>`: the stamp has MILLISECOND granularity and both callers take
 *  `since` immediately before the thing they are timing, so a byte landing in
 *  that same millisecond is the byte they are waiting for. The tie must fall
 *  on "alive" because the healing side of it RESENDS the user's input — the
 *  echo of a local terminal really can come back inside the same ms as the
 *  write, and a duplicated keystroke is a worse answer than a missed heal we
 *  get another chance at 4.6 s later. (The predicate this replaced compared a
 *  monotone byte COUNT and had no tie to lose.) */
function ptyQuietSince(session, since) { return !(Number(session._lastPtyDataAt) >= since); }

/** THE ONE local re-attach — both liveness triggers land here (the attach
 *  probe below, and ws-handler's broken-stdin detector after a user input).
 *  The TRIGGERS differ because the evidence differs (no bytes since attach vs
 *  no ack + no bytes since the write); the HEALING is one implementation.
 *  Deliberately local: the daemon is the thing under suspicion. */
/** A LINE TO A CHAT THAT IS MADE AGAIN WITH NO START OF THE HUB: dtach drops what is said while nobody is connected, and its wrapper's file has it. The place its reader had heard to (./heard-marks.js), and the fence that says up to where the file goes before the new line: as at a start
 *  (boot-restore.js). null: a terminal, a wrapper that answers no fence, one of which nothing was heard yet */
function goesOnFrom(id, session) {
  const from = HEARD.current()?.place(session); if (session.mode !== 'chat' || !from || !session.socketPath) return null;
  let caps = null; try { caps = WF.wrapperCaps(BUFFERS_DIR, id, session.socketPath); } catch { return null; } if (!(caps && caps.caps && caps.caps.fence === SJ.FENCE_VERSION)) return null;
  const file = WF.resolveWrapperFiles(BUFFERS_DIR, id, session.socketPath).buf, past = (raw) => { const at = HM.goesOn(raw, from), to = raw.lastIndexOf(10) + 1; return at === null ? { skipped: 'the last line that was heard is not in its file any more' } : { text: raw.subarray(at, to).toString('utf-8'), drop: '' }; };
  return { rb: { file }, read: () => past(fs.readFileSync(file)), readOff: async () => past(await fs.promises.readFile(file)) };
}
function reattachLocalPty(id, session, why, { kind = 'reattach' } = {}) {
  if (!activeSessions.has(id) || !session.socketPath) return false;
  if (session._ending || session._endState) return false;   // B-318f: never under an end that is under way (its holder is being ended on purpose) — 主开发 r9058 (1): nor on a row ENDED and not proven gone (the dead-bridge watch and the broken-stdin heal land here: they stand aside)
  // B-b675 (belt): a daemon PIPE session (R6, src/pty-duck.js pipePtyShim) has no dtach behind it — this "re-attach"
  // would kill a healthy pipe (the daemon's kill-pipe-session) and spawn a client against a socket that never existed.
  // ws-create nulls an R6 session's socketPath (the braces); this refuses one that keeps it. A daemonPtyShim is NOT
  // refused: it relays a real `dtach -a`, and healing it locally is the attach probe's whole job.
  if (session.pty && session.pty._pipe) { console.warn(`[${id}] ${why} — NOT re-attached: a daemon pipe session has no dtach socket (its pipe is left alone)`); return false; }
  console.log(`[${id}] ${why} — re-attaching dtach locally`);
  try { global.__vsEvent?.('pty-reattach-local', why); } catch { }
  const fence = goesOnFrom(id, session);   // …and its wrapper's file, from where its reader had heard: what was said while this line was down
  const silentSince = Number(session._lastPtyDataAt) || null;   // the last byte the OLD bridge carried (the catch-up's "lost at" floor)
  const replay = takeHeldInputs(session);                        // B-c20d: read BEFORE the new pty re-stamps _ptyOpenedAt
  if (session.pty) { try { session.pty.kill(); } catch { } }
  const newPty = pty.spawn(DTACH_CMD, ['-a', session.socketPath, '-E', '-r', 'winch'], {
    name: 'xterm-256color', cols: 120, rows: 30,
    env: { ...agentEnv(), TERM: 'xterm-256color', COLORTERM: 'truecolor' },
  });
  setupSessionPty(session, id, newPty, { fence });
  repaintFromBuf(id, session);   // B-c20d: a terminal's clients get the .buf tail (the hole the dead client swallowed), as the onExit ladder's re-attach does
  if (replay.length) replayHeldInputs(session, newPty, replay);
  // lane-dead-bridge: a stuck attach client a dead server left (an ORPHAN) is what makes a bridge dead; the new attach is
  // connected now — the watch ends the socket's orphans (attach first, then kill) and counts what the heal releases
  try { onLocalReattach?.(id, session, { why, kind, silentSince }); } catch { }
  return true;
}

/** A LINE THAT THIS BRIDGE IS NOT GIVEN YET, behind what waits for it already: a heal's replay has not run (order), or it was typed behind a press that this bridge was not given, a mode say (row B-b79a), or into a chat that does not read
 *  yet (row B-fea9; there whoever writes comes here, `setupSessionPty`). → true: it is held */
function holdLine(session, line, typed = null) {
  const held = session._bridgeHeldInputs;
  noteTyped(session, line, typed);
  if (held && held.pty === session.pty && held.replaying) held.lines.push(line);
  else {
    const quiet = ptyQuietSince(session, Number(session._ptyOpenedAt) || 0), had = quiet && held && held.pty === session.pty ? held.lines : [];
    if (!quiet) inputRoad.forwarded(session);
    const go = holdInputs(session, session.pty, [...had, line], had.length);
    session._bridgeHeldInputs.flush = go;
  }
  inputRoad.saysWaits(session);
  return true;
}
/** B-c20d — THE INPUTS A BRIDGE THAT NEVER SPOKE WAS HANDED. A dtach client that never spoke never connected (its
 *  preamble is written right after connect()), so it forwarded nothing: every input written to it is held, in order,
 *  until it speaks (then the client forwards them — verify r1: re-sending doubled the message) or the ONE healer
 *  replaces it (then they are replayed through the new attach, in order). One message re-sent per detector was the
 *  hole: a second message typed inside the first one's 5 s was ended by the ack of the first one's re-send, and a
 *  heal by the attach probe or the dead-bridge watch re-sent nothing at all. `writeSessionInput` is the ONE write of
 *  a typed input (src/server/user-input.js); the hold ends at the first byte, so it lives for one bridge's silence; a line typed
 *  behind a press that this bridge was not given yet is held too, until that press has gone (the input road's `release`).
 *  `typed` = what its sender knows of it (src/server/user-input.js), kept while it is held: a Stop gives it back by that (`takeUngiven`). → is it held, given to no bridge that stands? */
function writeSessionInput(session, line, typed = null) {
  const held = session._bridgeHeldInputs;
  if (held && held.pty === session.pty && held.replaying) return holdLine(session, line, typed);   // a heal's replay has not run yet: queue behind it (order)
  if (inputRoad.pending(session)) {   // row B-b79a: a press that this bridge was not given yet, a mode say, and this was typed behind it: it goes behind it
    return holdLine(session, line, typed);
  }
  session.pty.write(line + '\n'); inputRoad.written(session, line, typed);
  if (!session.socketPath) return false;
  if (!ptyQuietSince(session, Number(session._ptyOpenedAt) || 0)) { if (held) nothingHeld(session); return false; }   // this bridge spoke: it forwards what it gets
  if (held && held.pty === session.pty) held.lines.push(line);
  else session._bridgeHeldInputs = { pty: session.pty, lines: [line], replaying: false };
  noteTyped(session, line, typed); return false;
}
const { typedOf } = inputRoad, noteTyped = (session, line, typed) => { if (!typed) return; if (!typedOf.has(session)) typedOf.set(session, new Map()); typedOf.get(session).set(line, typed); };
const nothingHeld = (session) => { session._bridgeHeldInputs = null; typedOf.delete(session); };
/** A STOP TAKES BACK WHAT WAS TYPED AND GIVEN TO NO BRIDGE (row B-b4bf; its asker: src/server/user-input.js heldBack) → what their senders know of them, the oldest first. A line written into a bridge
 *  that has said nothing yet is none of them: it may arrive, so it stays, and the Stop goes behind it. With none left the hold is over, and what was picked behind them goes at its time: `settle` is told of them
 *  before that, for an older Stop that waited behind them goes then too, and is judged by whether a turn runs. */
function takeUngiven(session, settle = null) {
  const held = session._bridgeHeldInputs, known = typedOf.get(session);
  if (!held || held.pty !== session.pty || !held.replaying) return [];
  const from = held.from || 0, off = held.lines.slice(from).filter((line) => known?.has(line));
  if (!off.length) return [];
  held.lines = held.lines.filter((line, i) => i < from || !off.includes(line));
  inputRoad.takenOff(session, held.lines.length);
  const typed = off.map((line) => { const t = known.get(line); known.delete(line); return t; }).filter(Boolean);
  settle?.(typed);
  if (held.lines.length <= from && !inputRoad.unanswered(session)) held.go?.();   // none is left to be given, so nothing else would end this hold: a pick that waited behind them goes here, if the bridge has spoken, as at their end (an answer that waits its half second takes it along)
  return typed;
}
/** What a heal must replay: the held lines of the CURRENT bridge, only if it never spoke (or its own replay never ran). */
function takeHeldInputs(session) {
  const held = session._bridgeHeldInputs;
  session._bridgeHeldInputs = null;
  if (!held || held.pty !== session.pty) return [];
  const quiet = ptyQuietSince(session, Number(session._ptyOpenedAt) || 0);
  if (!held.replaying && !quiet) typedOf.delete(session);
  if (!held.replaying) { if (quiet) return held.lines; inputRoad.forwarded(session); return []; }   // it spoke: it forwarded them, and a press that waits has none of them in front of it any more
  const n = quiet ? 0 : held.from || 0;   // healed again inside the last heal's 500 ms, or while they waited for a press: the first `from` alone were written, and forwarded if it spoke
  inputRoad.forwarded(session, n);
  return held.lines.slice(n);
}
/** Hold them for this bridge, which was handed the first `from` of them already → what writes the others, each press that waits at its place among them (src/server/input-road.js `between`). */
function holdInputs(session, pty, lines, from = 0) {
  const quiet = () => ptyQuietSince(session, Number(session._ptyOpenedAt) || 0), held = session._bridgeHeldInputs = { pty, lines, from, replaying: true, flush: null, quiet };
  return held.go = () => {
    if (session._bridgeHeldInputs !== held || session.pty !== pty || !held.replaying) return;   // healed again meanwhile: that heal took the lines; or they went, or were taken back, before
    held.replaying = false; held.flush = null;
    for (let i = held.from; i < held.lines.length; i++) {   // (`held.from`: a run that broke off wrote those before it)
      inputRoad.between(session, pty, i);
      try { pty.write(held.lines[i] + '\n'); } catch { held.from = i; held.replaying = true; return; }   // it takes nothing: this one and the rest wait for the next heal
      const typed = typedOf.get(session)?.get(held.lines[i]); inputRoad.written(session, held.lines[i], typed); typed?.went?.();
    }
    if (!quiet()) { nothingHeld(session); inputRoad.heard(session, pty, true); }   // 主开发 r15374: a press that followed these lines goes behind them (one whose bridge has not spoken yet goes at its first bytes)
  };
}
/** Replay through the new attach, after the 500 ms the single re-send always waited (dtach sets its raw mode first).
 *  The lines stay held on the NEW bridge: if it never speaks either, the next heal replays them again. */
function replayHeldInputs(session, newPty, lines) {
  const go = holdInputs(session, newPty, lines.slice()), held = session._bridgeHeldInputs;
  setTimeout(() => {
    held.flush = go; inputRoad.release(session);   // at once, unless (row B-b79a) a press waits for its first word, or for its own look: in front of that, the lines would run under what stood before the press
  }, 500);
}

/** The terminal RE-attach repaint — both re-attach paths (the onExit ladder's attachToDtach({repaint}) and THE ONE
 *  HEALER): dtach replays nothing on attach and a plain shell never repaints, so the buffer FILE tail (clear +
 *  replay) goes to attached clients — a daemon self-upgrade re-exec, or the output a dead client swallowed before a
 *  heal, otherwise stayed blank / a hole until a page reload. */
function repaintFromBuf(id, session) {
  if (session.mode === 'chat' || INTERACTIVE.isInteractive(session)) return;
  try {
    const buf = fs.readFileSync(path.join(BUFFERS_DIR, id + '.buf'));
    const tail = buf.length > 200000 ? buf.subarray(buf.length - 200000) : buf;
    const data = '\x1b[2J\x1b[3J\x1b[H' + tail.toString('utf-8');
    session.buffer = tail.toString('utf-8').slice(-50000);
    broadcastToSession(session, id, { type: 'output', sessionId: id, data });
  } catch { /* no buffer file — nothing to repaint */ }
}

// Attach a PTY to an existing dtach socket for I/O.
// opts.repaint (the RE-attach path): repaintFromBuf above.
function attachToDtach(id, socketPath, session, { repaint = false, restore = false, catchUp = null, fence = null, onNotStarted = null } = {}) {
  const repaintClients = () => { if (repaint) repaintFromBuf(id, session); };
  // Arm the liveness probe for THIS attach: if the bridge produced no byte at
  // all, heal it locally. The confirm stage exists because a blocked event
  // loop runs the timers phase before the poll phase — a 30 s boot stall
  // (measured in the incident journal) would otherwise fire the verdict ahead
  // of bytes that had long since arrived on the socket.
  // `since` is a PARAMETER because the device path stamps bytes it buffered
  // BEFORE the shim existed (see the early-data replay below): the window the
  // probe judges has to start when the BRIDGE was opened, not when the last
  // line of wiring ran, or a preamble we successfully caught reads as silence.
  const armProbe = (ptyProcess, via, since = Date.now()) => {
    const verdict = () => {
      if (!activeSessions.has(id) || session.pty !== ptyProcess) return;   // replaced/torn down — not ours to judge
      // The attach preamble landed: this bridge is alive. Clear the heal
      // counter — the bound below is on CONSECUTIVE silent attaches, the same
      // shape as `_reattachAttempts`, which an attach that CONNECTS resets
      // (its preamble, r6510). A lifetime cap would spend a long-lived session's two heals on
      // two unrelated daemon hiccups days apart and then leave the third one
      // dark until somebody typed, which is the incident.
      if (!ptyQuietSince(session, since)) { session._attachProbeHeals = 0; return; }
      if (!ptyProcess._daemon) {
        // A local dtach -a that produced nothing means the SOCKET is stale;
        // re-attaching locally again would only repeat it, and the pty's own
        // exit drives the bounded re-attach ladder. Say so once.
        console.warn(`[${id}] local dtach attach produced no output within ${ATTACH_PROBE_MS + ATTACH_PROBE_CONFIRM_MS} ms (${via}) — the dtach socket may be stale`);
        try { global.__vsEvent?.('pty-attach-silent', via); } catch { }
        return;
      }
      session._attachProbeHeals = (session._attachProbeHeals || 0) + 1;
      if (session._attachProbeHeals > ATTACH_PROBE_MAX_HEALS) {
        console.warn(`[${id}] device pty still silent after ${ATTACH_PROBE_MAX_HEALS} local re-attach(es) — giving up on this attach (${via})`);
        return;
      }
      reattachLocalPty(id, session, `no byte from the device pty within ${ATTACH_PROBE_MS + ATTACH_PROBE_CONFIRM_MS} ms of attach (${via})`);
    };
    setTimeout(() => {
      if (!activeSessions.has(id) || session.pty !== ptyProcess) return;
      if (!ptyQuietSince(session, since)) return;
      setTimeout(verdict, ATTACH_PROBE_CONFIRM_MS);
    }, ATTACH_PROBE_MS);
  };
  const localAttach = () => {
    const attachPty = pty.spawn(DTACH_CMD, ['-a', socketPath, '-E', '-r', 'winch'], {
      name: 'xterm-256color', cols: 120, rows: 30,
      env: { ...agentEnv(), TERM: 'xterm-256color', COLORTERM: 'truecolor' },
    });
    setupSessionPty(session, id, attachPty, { catchUp, fence });   // B-cd4b: a restore's catch-up and its fence (the local road only: a restore takes them)
    repaintClients();
    armProbe(attachPty, 'local');
  };
  // M1: daemon owns the pty when enabled — the dtach attach runs INSIDE agentd
  // and relays over the mux. On ANY failure fall back to the local pty so a
  // daemon hiccup never loses a session.
  //
  // BOOT ORDERING (the incident's second half): server.js starts
  // `deviceMgr.connect()` and calls restoreSessions() on the very next lines,
  // so on a cold boot the daemon link is still being established — in the
  // production journal the connect was in flight for the WHOLE restore
  // (`spawned local daemon` 22:20:56, `routing ENABLED` 22:21:02, restore
  // 22:20:22–22:20:53) and the link it finally produced had just streamed a
  // new bundle into the old daemon and waited out its re-exec. A restored
  // dtach session relays NOTHING while unattached and dtach replays nothing
  // afterwards, so the continuity-preserving answer is to take the daemon
  // path only when the link is ALREADY live: a local pty is available in the
  // SAME TICK, with no blind window and no migration churn.
  // Of the two options the task named, this one and not "connect first":
  // awaiting the link would put that whole 40 s (spawn + version handshake +
  // bundle upload + re-exec, MEASURED in the journal above) in front of every
  // session's restore, and a daemon that never comes up would stall the boot
  // that exists to bring those sessions back. Migrating a working local pty
  // onto the daemon after 'routing ENABLED' was rejected for the same reason
  // the gate exists: it is a teardown + re-attach on a bridge that is already
  // relaying, i.e. a second blind window bought for nothing.
  // WHAT THIS COSTS, precisely: `attachToDtach` has exactly two callers —
  // boot-restore (gated local by the above) and the re-attach ladder in
  // setupSessionPty's onExit, which fires long after 'routing ENABLED' and
  // still takes the daemon. New sessions never took this path at all:
  // ws-create spawns `dtach -c` under its own node-pty.
  const deviceMgr = getDeviceMgr();
  // B-cd4b: the restore's attaches stay LOCAL (`restore: true`): its bounded batches run over several turns, and a link that
  // comes up mid-drain must not send the later survivors down this road (the gate above: the one-pass restore always ran first)
  if (!restore && deviceMgr && !session.host && deviceMgr.status?.().connected) {
    // OBSERVE THE OPEN. `handle.ready` resolves on the daemon's `session-open`
    // and rejects on `session-error` / pre-ready link death (2.271.0 T1-6) —
    // fire-and-forget made both of those a dead bridge nobody could see.
    let abandoned = false;
    deviceMgr.openSession({
      cmd: DTACH_CMD, args: ['-a', socketPath, '-E', '-r', 'winch'], cols: 120, rows: 30,
      // The daemon merges this over its OWN process env in spawnEnv(), which
      // is the right base here: the local branch's `process.env` reaches
      // NOTHING in attach mode — measured, `/usr/bin/dtach` imports no
      // getenv/secure_getenv and carries no env-var name strings; its only
      // env consumer is execvp, which runs on `-c`/`-n` CREATE only, and the
      // agent CLI lives inside the dtach MASTER with the env it was spawned
      // with. Shipping the whole server env over the mux on every attach
      // would put every secret in it into a control frame for no effect.
      env: { TERM: 'xterm-256color', COLORTERM: 'truecolor' },
    }).then((h) => {
      // CATCH THE BYTES THAT ARRIVE BEFORE THERE IS A LISTENER. The mux
      // dispatches a whole socket read synchronously, so a `session-open`
      // control frame and the dtach preamble that follows it can land in the
      // SAME read; `ready` is a promise, so it settles a microtask later and
      // `handle.onData` is still null when that data frame is dispatched — it
      // would be dropped on the floor. Harmless for a chatty session, fatal
      // for the probe's evidence on a SILENT one (an idle claude waiting on a
      // prompt emits nothing else), which would make a healthy daemon heal on
      // every attach. Buffer here, replay once the shim's listeners exist.
      const early = [];
      h.onData = (buf) => early.push(buf);
      h._earlyData = early;
      // Handle the rejection here too, so a `ready` nobody raced is never an
      // unhandled rejection; and if we already fell back, kill the late open
      // so two dtach clients never relay the same session twice.
      h.ready.then(() => { if (abandoned) { try { h.kill(); } catch { } } }, () => { });
      return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`device did not answer open-session within ${DEVICE_OPEN_READY_MS} ms`)), DEVICE_OPEN_READY_MS);
        h.ready.then(() => { clearTimeout(t); resolve(h); }, (e) => { clearTimeout(t); reject(e); });
      }).catch((e) => { abandoned = true; try { h.kill(); } catch { } throw e; });
    }).then((h) => {
      const openedAt = Date.now();
      const shim = daemonPtyShim(h);   // reassigns h.onData to its listener SET (one slot would drop the stamp registered first)
      setupSessionPty(session, id, shim);
      for (const buf of (h._earlyData || []).splice(0)) { try { h.onData(buf); } catch { } }
      repaintClients();
      armProbe(shim, 'device', openedAt);
    }).catch((e) => {
      console.warn(`[device] ${id}: session attach failed (${e.message}) — local pty fallback`);
      try { global.__vsEvent?.('pty-device-open-failed', require('../account-pool-auto.js').journalTextOf(String(e && e.message))); } catch { }
      // r6587 (2): a local fallback whose spawn throws is a re-attach that could not START — the ladder's caller is told (else as before)
      try { localAttach(); } catch (e2) { if (typeof onNotStarted !== 'function') throw e2; console.warn(`[device] ${id}: the local pty fallback could not start (${e2.message})`); onNotStarted(e2); }
    });
    return;
  }
  localAttach();
}

// On startup, reconnect to existing dtach sockets
  const COUNTS = require('./interactive-counts.js').configure({ dataDir: path.join(rootDir, 'data') });
  const saysLeft = (session, id, putBack) => broadcastToSession(session, id, { type: 'interactive-left', sessionId: id, putBack });
  INTERACTIVE.wire({ dir: BUFFERS_DIR, toPages: broadcastToSession, moved: () => broadcastActiveSessions(), asks: (session, id) => require('./terminal-says.js').asks(id, session), patch: (session, id, fields) => { if (session.sockName) patchSessionMeta(session.sockName, fields, { owner: id }); },
    count: (session, act, code) => { void COUNTS.note(session, act, code); if (act === 'say' && code === 'ok') INTERACTIVE.sent(); }, folder: (o) => require('./folder-door.js').installed()?.toldOf(o) || null, answerNow: (o) => require('./folder-door.js').installed()?.answerNow(o) || null, first: () => COUNTS.first(),
    words: (session, id) => require('./interactive-hand.js').takeOver(session, (texts) => putback.back(session, id, texts, { once: true })),
    left: (session, id) => { void require('./terminal-cards.js').leftWaiting(session, id).then(({ left, conv }) => { if (left) { const facts = putback.atEnd(session, id, left, conv); keepMark(session, id); if (facts) saysLeft(session, id, facts); } }).catch((e) => { console.warn(`[interactive] ${id}: what waited in its program was not given back: ${(e && (e.code || e.name)) || 'error'}`); saysLeft(session, id, { lost: true, unread: true }); }); } });   // row B-1c52: told behind `exited`, for its file is read after the end. `unread`: nobody knows whether something waited; a page that showed some says so
  return { endsOver, setupSessionPty, attachToDtach, readSessionMeta, readSessionMetaOff, owedMeta, metaSeqOf, writeSessionMeta, patchSessionMeta,
    deleteSessionMeta, sessionMetaOwnerConflict, _metaTombstones, keptMetaCensus,
    applyTaskToolUpdate, emitTaskListTodos, updateSessionTodos,
    reattachLocalPty, ptyQuietSince, writeSessionInput, takeUngiven, giveBack, unpin: (id, words, o) => putback.wentOff(id, words, o),
    inRing: stdoutHelpers.inRing, attachConnected: (p) => connectedPtys.has(p) }; // r6587 (3): the attach's own CONNECTED fact, read (a suite waits on it, never a span); the ONE healer + the ONE liveness reader (ws-handler's input detector shares both) + the ONE typed-input write (B-c20d)
}
module.exports = { create };
