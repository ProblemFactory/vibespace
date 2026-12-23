'use strict';
/**
 * THE LIVE VIEW'S WS BRIDGE — ORCH (docs/design-agent-browser-v2.md §4.2, P2).
 *
 * `GET /api/browser/stream?session=<webuiId>[&profile=<handle|id>]` upgrades a
 * COOKIE-AUTHED WebSocket and bridges it to that session's agent-browser
 * stream server, in the shape of server.js's `bridgeVncSocket()`:
 *   · the stream port stays on loopback and NEVER reaches a browser — the
 *     upstream connection is made HERE (its origin check refuses a real
 *     browser origin anyway: measured 403 for a foreign Origin, loopback and
 *     absent accepted — scripts/fixtures/browser-stream/session-0.32.0.json);
 *   · ONE upstream connection per (session, target), FANNED OUT to N viewers
 *     (§4.2 "multi-viewer"): `frame` is latest-wins and gated PER VIEWER by its
 *     own `config maxFps` and its own high-water mark; every other record is
 *     ordered and reaches every viewer; the `maxFps` sent upstream is the MAX
 *     across viewers; a late viewer is replayed the last status/tabs/url and
 *     the last frame at once;
 *   · BACKPRESSURE, the VNC bridge's discipline verbatim: pause the upstream
 *     socket when any viewer has more than 8 MiB buffered, resume (a 50 ms
 *     poll, like the original) once every viewer is under 1 MiB — a fast
 *     framebuffer and a slow client is a memory bomb otherwise;
 *   · INPUT is forwarded only from the viewer holding the user side of the
 *     lease (P3, §4.3): a viewer's `takeover` asks the KEEPER (the one owner
 *     of the input side — `keeper.takeover`/`handback`), the relay mirrors
 *     the answer as `relay.mode`/`relay.holder`, every other viewer's input
 *     is refused with the typed `watch-mode`/`held` codes; a `handback` (the
 *     click), the HOLDER'S SOCKET CLOSING (`viewer-left`) and the keeper's
 *     idle sweep all flip it back, and every relay on that browser learns it
 *     through `keeper.onInput` (one `mode` record per viewer, `mine` set for
 *     the holder). A keeper without the P3 surface (the heavy suite's stub)
 *     degrades to relay-local mode bookkeeping.
 *   · `--confirm-actions` (§4.3): a `result` mirror carrying
 *     `confirmation_required` becomes a typed `confirmation` record to every
 *     viewer (+ the keeper's registry, replayed to late viewers); a viewer's
 *     `confirm {id, decision, shown}` is answered through upstream's own
 *     `confirm`/`deny` (keeper.answerConfirmation) and acked typed. r6 A-F8:
 *     the relay remembers `command` records by id so a confirmation names its
 *     TARGET; only the keeper's first-written view is broadcast (a conflict is
 *     its own `confirmation-conflict` record); `shown` = the card's digest.
 *     r6 A-F9: the `mode` record (and `handback-wakes` when a sibling joins)
 *     carries how many turns a Hand back from this view wakes; `handback
 *     {expectWakes}` is checked by the keeper.
 *   · every refusal is TYPED and reaches the viewer as a message before the
 *     close — a socket that just closes is a silent failure of a user act.
 * The decisions are PURE (src/browser-stream.js); the port comes from the
 * keeper, and a view never starts a browser: `streamPortFor` when the view opens
 * (a stopped, released or never started one is refused by name), `servingPortFor`
 * while it stands — which driver serves the session now, a launch-free read (r15416).
 * `hostId` is a parameter: a remote
 * session is refused BY NAME in P2 (the device op is a later phase).
 * Gate: scripts/test-browser-live.mjs (heavy).
 *
 * lane S4 (naive-user study 2, 2026-09-26 — "实况画面只占窗格上面一截", the phone's
 * desktop-width strip, and a picture that stayed blank white under a URL that
 * said loaded):
 *   · THE PAGE IS THE PANE'S SIZE: every viewer reports its pane (`fit`); the
 *     ruling pane (PURE src/browser-fit.js `fitTarget` — the holder's while
 *     somebody drives, else the largest visible one) becomes the page's viewport
 *     through `keeper.setViewportFor` (the daemon's own `set viewport`, debounced,
 *     single flight — builder r2: a MODE change fits at once, and no set starts
 *     while the driver holds a button: FIT.buttonStep / fitHoldVerdict; a shared
 *     browser somebody drives answers `held_while_driving`, a state the handback
 *     re-fits, never a failure); every viewer is told (`{type:'fit'}`, replayed to
 *     a late one). The mirror of OUR set is dropped before the taps and the fan-out
 *     (`ownViewportRecord`); an AGENT's `set viewport` / `set device` is a flag
 *     on the target (`fitStates`, it outlives the relay) — never overridden, the
 *     view letterboxes and says so, and only a viewer's `fit {force}` (the user's
 *     "Fit to this window") takes it back. A headed window that cannot be that
 *     narrow is read off the picture (`fitHonored` 'scaled') and re-fitted at its
 *     floor. Nobody visible for RESTORE_AFTER_MS ⇒ the page goes back to the size
 *     it had before the first fit.
 *   · VERIFY r1 (2026-09-26): two viewport sets in flight at once are judged by the
 *     daemon's ORDER (`relay.ordSeq` on every ordered record; `ownSetOutcome`):
 *     the agent's mirrored after ours ⇒ the agent's stands (never "fitted" over
 *     its page); ours after the agent's ⇒ ours overrode an explicit choice and
 *     `reapplyAgent` puts it back. The restore waits for a KNOWN running turn to
 *     end (`restoreDeferred`, the keeper's own turn facts). The agent's choice,
 *     the applied size, the baseline and the headed floor are a NOTE on the
 *     keeper's browser record (`persistFit` / `viewportNoteFor`) so a server
 *     restart forgets none of them; a new relay's first picture forgets an
 *     agent choice that is no longer on the page (a relaunched browser).
 *   · THE TRAILING FRAME: a frame the per-viewer gate refused is followed, when
 *     the gate opens, by the relay's LATEST frame (`S.frameGateWait`) — a static
 *     page's final paint is never dropped for good (the blank-white picture).
 *   · A FRESH FRAME: a navigation no upstream frame followed within
 *     FRESH_FRAME_MS (a hash change measured 0 frames on 0.38.1) — or a viewer's
 *     `refresh` — is answered with a picture asked of the page itself
 *     (`keeper.freshFrameFor`, CDP Page.captureScreenshot server-side).
 * Gate: scripts/test-browser-fit.mjs (fast) + scripts/test-browser-live-fit.mjs (heavy).
 *
 * lane live-input (2026-09-27, the owner: a paste and an IME commit of four characters never reached the page while the
 * bar said "sent"): ONE ORDERED INPUT PIPELINE per relay (`relay.inq`): a viewer's `input_text` is cut into the ≤ 3-unit
 * `char` records Chromium accepts (S.textRecords — a longer key text is refused -32602, measured) and its chunks keep
 * their place among the keys and clicks around them; ONE receipt per act (`landed`, `dropped`); a MEDIATED lease keeps
 * at most INPUT_WINDOW records waiting on their credits. COPY OUT: a takeover arms a copy watch on the tab on show
 * (keeper.watchCopiesFor) — the page's own copies reach the HOLDER as `clipboard` records, ONLY on the holder's own
 * gesture the bridge forwarded (`relay.copyArm`, PURE T.copyDeliverVerdict: single-use, COPY_GESTURE_MS — verify
 * 2026-09-27: a page's synthetic copy wrote the user's clipboard with nothing pressed). A `fit {claim}` makes the
 * page follow that viewer's window; every `fitted` record names the ruling window's `place`. `hello.platform`.
 * Gate: scripts/test-live-input.mjs (fast) + scripts/test-browser-live-input.mjs (heavy).
 */
const { WebSocketServer, WebSocket } = require('ws');
const KA = require('../ws-keepalive.js'); // lane stream-ping: the ONE keepalive rule every *-stream.js bridge arms
const S = require('../browser-stream.js');
const T = require('../browser-takeover.js');
const TBS = require('../browser-tabs.js'); // row B-0e4a (主开发 r4319, L2): the mark leaves the hub in no view — markOutText, the ONE door
/** 主开发 r4421 (2): a driver's frame record through the door on its HEAD (every field but `data`, the pixels): the same text back
 *  when the head holds no mark (every frame today — one small stringify of its metadata), else the record with its head masked. */
function frameOut(text, msg) {
  if (!msg || typeof msg !== 'object') return text;
  const { data, ...head } = msg;
  if (!/#vs-own-/i.test(JSON.stringify(head))) return text;
  return JSON.stringify({ ...TBS.markOut(head), data });
}
const { pressBearer, pressOf, pageOfUpgrade, pageVerdict, ownOriginOf, isPress } = require('../write-origin.js');   // lane owner-press-attended r2: the live view's Hand back is a person's door (r3: a press per MESSAGE)
const FIT = require('../browser-fit.js');
const crypto = require('crypto'); // lane browser-x-in-window: the X picture's ticket (a per-viewer secret)
const WIN = require('../browser-windows.js'); // lane browser-windows (U3/U0b): a background tab is said and polled; a watched tab's frames // lane S4: the pane → page viewport rules, the agent-set flag, the fresh-frame clocks
/** lane S4: a page size the keeper could not set is not asked for again for this long (a new pane size is). */
const FIT_RETRY_MS = 30000;
/** builder r2 (the reality verifier's B): the page is never resized under the driver's HELD button — a resize landing
 *  mid-drag re-laid the page out under the pointer (the drag's moves jumped from y=232 to y=361, the selection empty).
 *  A fit that comes due while a button is down waits for its release; a button held longer than this (a release that
 *  never arrived) stops holding it. */
const FIT_HOLD_MAX_MS = 15000;

const MAX_PAYLOAD = 32 * 1024 * 1024;
const LIVE_CHECK_MS = 2000;
const PASSKEY_RECHECK_MS = 2500; // lane passkey-browse-yourself: a live view's passkey fact read again after its watch went down (past the watch's 2 s re-arm)
/** r6 A-F8: how many `command` records a relay remembers by id (a confirmation's result pairs with its command). */
const CMD_MEMORY = 64;
const RESUME_POLL_MS = 50;
/** The holder's inputs restart the keeper's idle clock at most this often. */
const INPUT_NOTE_MS = 1000;
/** lane live-input: on a MEDIATED lease at most this many forwarded inputs wait on their credit at once (the rest queue
 *  here, in order). The mediator keeps ≤ 256 credits for 1.2 s each (browser-mediation INPUT_CREDIT_MS): a 3-unit-chunked
 *  paste of thousands of records sent at once evicted its own first credits (refused browser_paused); 16 in flight keep
 *  the daemon's serial dispatch fed and each credit well inside its life. A direct lease has no credit: no window. */
const INPUT_WINDOW = 16;
/** lane live-input: the same copy reported twice inside this span (two worlds of one re-armed page) is one copy. */
const COPY_DEDUP_MS = 150;
/** 主开发 r15380: «does another driver serve this session» is asked of the session's own CLI — a child process: at most one in flight a
 *  relay and this far apart. */
const DRIVER_ASK_GAP_MS = 4000;
/** …how long after an agent's verb reported a tab the stream's own list is read for it: its `tabs` record comes within S.TABS_RECORD_LATENCY_P99_MS
 *  (about 20 ms, measured); a loaded machine stretches it. */
const DRIVER_LIST_MS = 1000;
/** …how long after a move the new stream's picture waits at most for that stream's own `tabs` record. */
const DRIVER_HOLD_MS = 5000;
/** …how many asks one tab's fact (gone, or not listed) may make: one that was ANSWERED ends it, one that failed does not. */
const DRIVER_FACT_TRIES = 3;
/** P5: the fps a tapped relay asks for with no viewer (src/browser-trace.js owns the number). */
const TAP_FPS = require('../browser-trace.js').TRACE_TAP_FPS;
const TF = require('./turn-facts.js'); // verify r1: the restore waits for a KNOWN running turn (the keeper's own rule for releases)
const HM = require('../browser-human.js'); // BROWSE YOURSELF (B-6ae8): the user's own browsing window — its controls, its acts
const PIC = require('../browser-picture.js'); // lane desktop-x-seat-browser: the desktop window's seat on a browser display (PURE deskSeat)

function create({ keeper = null, activeSessions, requestAuthed, log = console, now = Date.now, limits = S.BACKPRESSURE,
  WebSocketImpl = WebSocket, connectTimeoutMs = 20000, getTelemetry = () => null, platform = process.platform, inputWindow = INPUT_WINDOW,
  dialogs = null, keepaliveMs = KA.PING_MS, // lane stream-ping: the viewers' keepalive cadence (src/ws-keepalive.js; the fast gate runs on short ones)
  xFollowRetryMs = null, xWaitBoundMs = null, // hotfix cure r1/r2: the follow's fresh looks (shipped [250, 600, 1100, 1500] ms, the last repeating) and its said wait's bound (10 s) — a suite runs on short ones
  // lane browser-windows (U0b): the background check's clocks — the shipped values are the PURE constants (2 s of silence,
  // a 1 s tick, a 500 ms poll); injectable so the fast gate runs on short ones
  driverAskGapMs = DRIVER_ASK_GAP_MS, driverListMs = DRIVER_LIST_MS, driverHoldMs = DRIVER_HOLD_MS, // r15380: the asks «does another driver serve this session» — their bounds (the shipped values above; the fast gate runs on short ones)
  tabMoveMs = 5000, // row B-b134: how long a person's opening or Take over waits for the view to reach the agent's tab
  bgSilenceMs = WIN.BACKGROUND_SILENCE_MS, bgTickMs = 1000, bgPollMs = WIN.WATCH_POLL_MS, bgHungMs = WIN.UNRESPONSIVE_MS } = {}) { // lane browser-stuck: the page-dialog watch (src/server/browser-dialogs.js) — its records reach the viewers
  if (!activeSessions) throw new Error('browser-stream: activeSessions is required');
  if (typeof requestAuthed !== 'function') throw new Error('browser-stream: requestAuthed is required');
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD });
  const relays = new Map();   // key → relay
  let nextViewerId = 1;
  // lane S4: per (session, target) — OUTLIVES a relay (a relay ends when its last viewer leaves; the page keeps the size we
  // set and the agent's own choice stays the agent's): { target, applied, baseline, agent, floorW, pending, restoreTimer }
  const fitStates = new Map();
  const fitStateFor = (key, sessionId, target) => {
    let fs = fitStates.get(key);
    if (!fs) {
      // verify r1: seeded from the NOTE on the keeper's browser record (a server restart forgets neither the agent's choice nor the baseline)
      let seed = null; if (keeper && typeof keeper.viewportNoteFor === 'function') { try { seed = FIT.fitStateFromNote(keeper.viewportNoteFor(target)); } catch { seed = null; } }
      fs = { target, sessionId, applied: seed && seed.applied ? { ...seed.applied, viewerId: null, rule: null, at: 0 } : null, baseline: (seed && seed.baseline) || null, agent: (seed && seed.agent) || null, floorW: (seed && seed.floorW) || FIT.FIT_MIN_W, pending: null, prevOwn: null, ownDone: null, restoreTimer: null, failed: null, restoreDeferredSaid: false,
        fixed: (seed && seed.fixed) || null, fixedBy: (seed && seed.fixedBy) || null }; // lane launch-picture-size: the session's fixed picture size (the note keeps it; lane browser-viewport-answer: and who pinned it)
      fitStates.set(key, fs);
    }
    fs.target = target; fs.sessionId = sessionId; return fs;
  };
  const fitStateOf = (relay) => fitStateFor(relay.key, relay.sessionId, relay.target);
  /** verify r1: the note follows every change of the agent's choice / the size we set / the baseline / the floor. */
  function persistFit(fs) { if (!keeper || typeof keeper.noteViewport !== 'function') return; try { keeper.noteViewport(fs.target, FIT.fitNoteOf(fs)); } catch (e) { log.warn?.(`[browser-live] the page-size note could not be written — ${e && e.message}`); } }
  const turnOfSession = (sessionId) => { const s = activeSessions.get?.(sessionId); return s && TF.turnKnown(s) ? TF.turnOf(s) : null; };
  const canFit = () => !!(keeper && typeof keeper.setViewportFor === 'function');
  // P3: the keeper is the one owner of the input side; every relay on that
  // (conversation, browser) mirrors what it says (idle sweep, HTTP handback,
  // another window's click all arrive here).
  const unsubInput = keeper && typeof keeper.onInput === 'function' ? keeper.onInput((ev) => {
    for (const r of relays.values()) {
      if (r.browserKey !== ev.browserKey || (r.target.profileId || null) !== (ev.profileId || null)) continue;
      // the owner's ruling (2026-09-27): the mode record says what the takeover interrupted and what the handback asks to re-run
      applyInputState(r, ev.state, ev.cause || (ev.kind === 'takeover' ? 'takeover' : 'handback'), { interrupted: ev.kind === 'takeover' && ev.interruption && ev.interruption.fresh !== false ? { n: ev.interruption.n || 0, verbs: ev.interruption.verbs || [], terminated: ev.interruption.terminated || 0 } : null, rerun: ev.kind === 'handback' && Array.isArray(ev.rerun) ? ev.rerun : null });
    }
    // r6 A-F9: a SIBLING conversation taken with (or handed back from) this browser changes how many turns a Hand back
    // from another view of it starts — every driven view of the same profile is told the count again
    if (ev.profileId) for (const r of relays.values()) {
      if (r.browserKey === ev.browserKey || (r.target.profileId || null) !== ev.profileId || r.mode !== 'takeover') continue;
      broadcast(r, { type: 'handback-wakes', wakes: wakesOf(r) });
    }
  }) : null;
  // VERIFY S5 (2026-09-26): a NAMED profile's lease that goes (the user's "Only <other chat>" narrowing, a Delete…, an
  // agent's detach, the carrier grace) ends every live view this conversation had on that browser — typed `ended`, so
  // the window says why instead of showing a picture of a browser the conversation no longer holds (and cannot take over)
  const unsubLease = keeper && typeof keeper.onLease === 'function' ? keeper.onLease((ev) => {
    // BROWSE YOURSELF (B-6ae8): his browsing ended (Close, the keep ran out, the browser stopped / quit, the profile deleted)
    // ⇒ every window of it is told WHY, typed, and let go (a Close closes it; the others say "Browse again")
    if (ev && (ev.kind === 'human-start' || ev.kind === 'human-end') && ev.profileId) { noteHumanSeat(ev.profileId); askXScope(ev.profileId, ev.kind); } // lane desktop-x-seat-browser: his own view of the display takes / loses his input (r2: on HIS window only — its reach read again)
    if (ev && ev.kind === 'human-end' && ev.key) {
      for (const r of [...relays.values()]) if (isHuman(r) && r.target.key === ev.key) { broadcast(r, { type: 'status', state: 'human-ended', reason: ev.reason || 'released', deleted: !!ev.deleted }); endRelay(r, 1000, null); }
      return;
    }
    // row B-a64a (主开发 r9308): the lease's bound passed while a person ALREADY watches — the bar's one-line note now, not only at a join
    if (ev && ev.kind === 'unread-bound' && ev.profileId) {
      for (const r of [...relays.values()]) { if (r.browserKey !== ev.browserKey || (r.target.profileId || null) !== ev.profileId) continue; for (const v of r.viewers.values()) if (!credentialView(v)) send(v.ws, { type: 'page-note', paused: 'groups_unread_bound' }); }
      return;
    }
    if (!ev || (ev.kind !== 'detach' && ev.kind !== 'lease-dropped') || !ev.profileId || ev.ephemeral) return;
    for (const r of [...relays.values()]) {
      if (r.browserKey !== ev.browserKey || (r.target.profileId || null) !== ev.profileId) continue;
      endRelay(r, 1000, isHolder(r) ? HOLDER_ENDED : ev.kind === 'detach' ? 'this conversation no longer holds that browser profile' : 'the lease on that browser profile was dropped');   // r8932 (5): a holder's watch ends BY the event, in its own words
    }
  }) : null;
  const unsubConfirm = keeper && typeof keeper.onConfirmation === 'function' ? keeper.onConfirmation((ev) => {
    for (const r of relays.values()) {
      if (r.browserKey !== ev.browserKey || (r.target.profileId || null) !== (ev.profileId || null)) continue;
      if (ev.kind === 'pending') broadcast(r, T.confirmationView(ev.confirmation, now()));
      // r6 A-F8: a second record that tried to change a pending card is SAID (the card stays what it was) — never a resolve
      else if (ev.kind === 'conflict') broadcast(r, { type: 'confirmation-conflict', id: ev.id, attempted: ev.attempted || null });
      else broadcast(r, { type: 'confirmation-resolved', id: ev.id, decision: ev.decision || null });
    }
  }) : null;

  // row B-0e4a (主开发 r4319, L2): EVERY record to a viewer leaves through this ONE send, and through the ONE door (TBS.markOutText):
  // a lease's marked blank reads as the plain blank — in a hub-made record (the tab row's titles, a mode's url) as in a relayed one
  const wsOut = (ws, text) => { try { if (ws.readyState === 1) ws.send(text); } catch { /* closing */ } };
  const send = (ws, obj) => wsOut(ws, TBS.markOutText(typeof obj === 'string' ? obj : JSON.stringify(obj)));
  // r4339 follow: a PICTURE FRAME (base64 pixels and the screencast's metrics, built only from a record of class 'frame') can never
  // hold an address — it leaves by its own send, with no scan (the relay's frames, its kept last frame, a polled tab's picture)
  const sendFrame = (ws, frameText) => wsOut(ws, frameText);
  /** BROWSE YOURSELF (B-6ae8): a relay of the USER's own browsing window (`?browse=hu-<hex>`) — his own tab, his own
   *  session; its controls are the keeper's `human*` verbs (never a takeover: nothing of any agent is paused), no tab
   *  anchor (every tab change on it is his), and his forwarded input becomes ACTS on its taps (the recorder's). */
  const isHuman = (relay) => !!(relay && relay.target && relay.target.kind === 'human');
  /** Row B-98ea unit 2b: A's own watch of a linked VibeSpace's holder — a relay of its own kind, keyed by the holder and the profile */
  const isHolder = (relay) => !!(relay && relay.target && relay.target.holder === true);
  const holderAlive = (relay) => { try { return !!(keeper && typeof keeper.holderLive === 'function' && keeper.holderLive(relay.target.holderKey, relay.target.profileId)); } catch { return false; } };
  /** What a holder relay's viewer may send (2b 主开发 r8725: the picture's pace, a fresh picture, a ping; r8932 (1): never another tab's
   *  watch) — and since unit 2c (r8718 line 3) the owner's Take over, input while driving and Hand back (their own handlers refuse a
   *  viewer who does not drive). A pane report is IGNORED (the linked agent's page keeps its own size); everything else is refused
   *  by name: no other tab, no tab act, no display ticket, no passkey press, no pass */
  const HOLDER_VIEW_KINDS = Object.freeze(['config', 'refresh', 'ack', 'ping', 'takeover', 'input', 'handback']);
  const HOLDER_WATCH_ONLY = 'this window shows a linked VibeSpace\'s use of the profile — it takes over and hands back, and switches no tab, resizes nothing and presses no passkey';
  const HOLDER_ANSWER_DRIVES = 'answer it after Take over — while the linked VibeSpace\'s agent drives, its tab\'s dialogs are its own';
  /** r8932 (5): the unit's own end words — said whichever road ends the watch (the lease's event, the link engine's word, an upstream that closed) */
  const HOLDER_ENDED = 'the linked VibeSpace\'s use of this profile ended';
  /** → true (and the viewer told, by name) when `relay` is a holder's watch: every answer, prompt, passkey and ticket handler asks it first */
  const holderRefused = (relay, viewer) => { if (!isHolder(relay)) return false; send(viewer.ws, { type: 'refused', code: 'watch_only', error: HOLDER_WATCH_ONLY }); return true; };
  /** row B-98ea unit 2c: a dialog's or a sign-in's answer on a holder's window is the DRIVING owner's only (refused by name otherwise) */
  const holderAnswerRefused = (relay, viewer) => { if (!isHolder(relay) || (relay.mode === 'takeover' && relay.holder === viewer.id)) return false; send(viewer.ws, { type: 'refused', code: 'watch_only', error: HOLDER_ANSWER_DRIVES }); return true; };
  // B-1327 (主开发 03:40Z: the law is wider than the row) — ONE verdict for every act a live view makes AS THE USER: a sign-in
  // answer (a file chooser's dismissal rides the same road), a takeover's start, a forwarded input (keys, pointer, paste, text)
  // and a dialog's answer (a page dialog, a kernel surface's values and files). A view whose handshake carried a bearer (any
  // bearer) or an agent's or a job's token makes none of them, on any road. A header-less client on an instance with sign-in off
  // is not refused here: it could forge the page's header anyway — this guards against a credentialed tool's mistake
  const credentialView = (viewer) => !!(viewer && (viewer.bearer || viewer.agent));
  const broadcast = (relay, obj) => { const text = typeof obj === 'string' ? obj : JSON.stringify(obj); for (const v of relay.viewers.values()) send(v.ws, text); };

  // ── lane browser-stuck (2026-09-28): A PAGE DIALOG IS SHOWN WHERE THE USER LOOKS. The stream server says nothing of a
  // dialog (measured on 0.38.1: status / tabs / command / result / url only) — the dialog watch does. A relay shows the
  // dialog on the tab it shows (its `activeTarget`; before the first `tabs` record, any of its browser's); a viewer's
  // `dialog-answer` is the USER's answer (Page.handleJavaScriptDialog through the watch — the one client that saw it).
  // lane passkey-browse-yourself (2026-10-30): his OWN browsing window names its profile too — measured on 43d0f8d2d it named
  // none, so the watch was never armed by it and no dialog / passkey fact of his page ever reached it
  const relayProfileId = (relay) => {
    if (relay.target.kind === 'attachment' || relay.target.kind === 'human') return relay.target.profileId || null;
    try { const e = keeper && keeper.ephemeralFor ? keeper.ephemeralFor(relay.target.kind === 'child' ? relay.target.handle : relay.browserKey) : null; return e ? e.profileId : null; } catch { return null; }
  };
  /** lane passkey-browse-yourself: is the relay's browser an EPHEMERAL one (every tab its holder's)? his own browsing is a named
   *  profile's — his tabs are his row's (the watch's scope by his key), never every tab of the browser. */
  const relayEph = (relay) => relay.target.kind !== 'attachment' && relay.target.kind !== 'human';
  const dialogShownOn = (relay, targetId) => !relay.activeTarget || !targetId || relay.activeTarget === targetId;
  function dialogRecordFor(relay) {
    if (!dialogs) return null;
    const pid = relayProfileId(relay);
    const d = pid ? dialogs.openOn(pid, relay.activeTarget ? [relay.activeTarget] : null) : null;
    return d ? { type: 'dialog', state: 'open', dialog: d } : null;
  }
  /** lane browser-surfaces: the NOTED surfaces a browser kernel shows on the tab this relay shows (a held one is the dialog above). */
  function surfaceRecordsFor(relay) {
    const pid = dialogs && typeof dialogs.surfacesIn === 'function' ? relayProfileId(relay) : null;
    return pid ? dialogs.surfacesIn(pid, relay.activeTarget ? new Set([relay.activeTarget]) : null).filter((b) => b.cls !== 'held').map((b) => ({ type: 'surface', state: 'open', surface: b })) : [];
  }
  const blockOfEv = (d) => (dialogs && typeof dialogs.blockOf === 'function' ? dialogs.blockOf(d) : require('../browser-stuck.js').dialogBlock(d, { now: now() })); // lane browser-surfaces: a surface's own block
  const unsubDialogs = dialogs && typeof dialogs.onChange === 'function' ? dialogs.onChange((ev) => {
    if (!ev || !ev.profileId) return;
    for (const r of relays.values()) {
      if (relayProfileId(r) !== ev.profileId) continue;
      // 主开发 r12562: a telling the watch's own title ask caused (`passkey-tab`, byAsk) asks nothing
      if (ev.kind === 'passkey' || ev.kind === 'passkey-proposal' || ev.kind === 'watched' || ev.kind === 'passkey-tab') pushPasskey(r, { ask: !ev.byAsk }); else if (ev.kind === 'down') passkeyAfterDown(r); // lane passkey-browse-yourself
      pushPrompt(r); // B-37a1: the person's window's native-prompt fact, re-read at EVERY watch event of its browser (a passkey wait or a dialog that ranked above the sheet ends — the sheet's fact is back); sent only when it moved
      if (ev.kind === 'open' && dialogShownOn(r, ev.targetId)) broadcast(r, { type: 'dialog', state: 'open', dialog: blockOfEv(ev.dialog) });
      // lane browser-surfaces: a kernel's NOTED surface (the bar shows it; it never holds the page) / a surface whose words moved
      else if (ev.kind === 'surface' && ev.surface && (ev.state === 'open' || ev.state === 'updated') && dialogShownOn(r, ev.targetId)) broadcast(r, ev.surface.cls === 'held' ? { type: 'dialog', state: 'open', dialog: blockOfEv(ev.surface) } : { type: 'surface', state: 'open', surface: blockOfEv(ev.surface) });
      else if (ev.kind === 'closed' && ev.answered && dialogShownOn(r, ev.targetId)) broadcast(r, { type: 'dialog', state: 'closed', id: ev.answered.id, answered: { how: ev.answered.how, by: ev.answered.by, at: ev.answered.at } });
      else if (ev.kind === 'down' && ev.closed && ev.closed.length) broadcast(r, { type: 'dialog', state: 'closed', ids: ev.closed, answered: null });
      // lane browser-ui-prompts-r2: the bar's one line — a permission the agent decided, a print preview the watch closed
      else if (ev.kind === 'permission' && ev.permission) broadcast(r, { type: 'page-note', permission: ev.permission });
      else if (ev.kind === 'print' && (!ev.targetId || dialogShownOn(r, ev.targetId))) broadcast(r, { type: 'page-note', print: { released: !!ev.released } });
    }
  }) : null;
  /** lane passkey-browse-yourself (rule 2): THE PASSKEY FACT of the browser this relay shows (the watch's passkeyFactOf: open /
   *  ask with its card / unknown — never silence) — sent to its viewers when it MOVES and replayed to a viewer that attaches; the
   *  window draws it with the SAME banner a session's fact drives (a browsing window has no session row: this record is its fact). */
  function pushPasskey(relay, { ask = true } = {}) {
    if (!dialogs || typeof dialogs.passkeyFactOf !== 'function' || relays.get(relay.key) !== relay) return false;
    const live = !!(relay.upstream && relay.upstream.readyState === 1); // a view that shows no browser says nothing of one — a stopped browser's banner is taken down
    const pid = live ? relayProfileId(relay) : null;
    let fact = null; try { fact = pid ? dialogs.passkeyFactOf({ profileId: pid, browserKey: relay.browserKey, sessionId: relay.sessionId, ephemeral: relayEph(relay) }) : null; } catch { fact = null; }
    // B-23e3's last part follow (主开发 r12545 (1), (2)): the WAITING TAB's NAME, from this hub's own watch (its title, else its host and
    // path) — beside the fact, never in it; a title change of that tab is told again (the watch's `passkey-tab`)
    const pkb = fact && fact.passkey && (fact.passkey.state === 'passkey_open' || fact.passkey.state === 'passkey_ask') && fact.passkey.tab ? fact.passkey : null;
    let tabName = null; try { const nm = pkb && typeof dialogs.passkeyTabName === 'function' ? require('../browser-passkey.js').tabNameOf(dialogs.passkeyTabName(pid, pkb.tab, { ask })) : ''; tabName = nm ? { tab: String(pkb.tab), name: nm } : null; } catch { tabName = null; }
    const digest = fact ? JSON.stringify(fact) + (tabName ? '|' + JSON.stringify(tabName) : '') : '';
    if (digest === (relay.pkDigest || '')) return false;
    relay.pkDigest = digest;
    relay.lastPasskey = { type: 'passkey', fact, profileId: relayProfileId(relay) }; // acceptance r1: the CURRENT record, null included (+ the browser it is of: the view's banner is that browser's only)
    relay.lastPasskeyName = tabName;
    for (const v of relay.viewers.values()) send(v.ws, passkeyFor(relay, v));
    return true;
  }
  /** acceptance r1 (MAJOR 2): the record a viewer is told after its hello / its Cancel — the CURRENT fact, null included. */
  const passkeyNow = (relay) => relay.lastPasskey || { type: 'passkey', fact: null, profileId: relayProfileId(relay) };
  /** 主开发 r12545 (2): WHO RECEIVES THE NAME — a person's own live view ONLY: a token holder's or an agent's viewer (credentialView)
   *  gets the record without it. A page's own text, bounded (tabNameOf), drawn as text by the view. */
  const passkeyFor = (relay, viewer) => (relay.lastPasskeyName && !credentialView(viewer) ? { ...passkeyNow(relay), tabName: relay.lastPasskeyName } : passkeyNow(relay));
  /** B-37a1: THE BROWSER'S OWN PROMPT on the person's browsing window (a native sheet — Chrome's HTTP sign-in on an X-road browser, which no
   *  screencast pixel shows): the person's window has no session row, so this record is its only prompt fact — the stuck fact the person's key's row
   *  would carry (the watch's stuckForKey, the same shape), `prompt` state only, sent when a prompt MOVES and after every hello (null
   *  included: a sheet that closed while nobody watched never survives a reconnect). The window's banner and its «Open in Desktop»
   *  door read it as they read a session's `stuck`. */
  function promptRecordOf(relay) {
    if (!isHuman(relay) || !dialogs || typeof dialogs.stuckForKey !== 'function') return null;
    let f = null; try { f = dialogs.stuckForKey(relay.browserKey); } catch { f = null; }
    // B-b56d (the owner's ruling B, 2026-11-18): + what the person's window says beside it — a sign-in cancelled at its bound (law 4)
    // and a sign-in hook that could not be armed (law 5); never a typed value
    let ps = null; try { ps = typeof dialogs.personPromptStateOf === 'function' ? dialogs.personPromptStateOf(relay.browserKey) : null; } catch { ps = null; }
    return { type: 'prompt-fact', fact: f && f.state === 'prompt' && f.prompt ? f : null, profileId: relayProfileId(relay), ended: (ps && ps.ended) || null, hook: (ps && ps.hook) || null };
  }
  /** The prompt fact's digest: the WHOLE prompt block (a prompt that keeps its id while its words change is told again) — B-b56d: and
   *  the person's window's two lines beside it. */
  const promptDigestOf = (rec) => (rec && (rec.fact || rec.ended || rec.hook) ? JSON.stringify([rec.fact ? rec.fact.prompt : null, rec.ended || null, rec.hook || null]) : '');
  function pushPrompt(relay) {
    if (relays.get(relay.key) !== relay) return false;
    const rec = promptRecordOf(relay);
    if (!rec) return false;
    const digest = promptDigestOf(rec);
    if (digest === (relay.prDigest || '')) return false;
    relay.prDigest = digest;
    broadcast(relay, rec);
    return true;
  }
  const promptNow = (relay) => promptRecordOf(relay);
  /** A watch that went down: read again once its re-arm had its chance (a stopped browser's upstream is gone by then — nothing said). */
  function passkeyAfterDown(relay) { const t = setTimeout(() => pushPasskey(relay), PASSKEY_RECHECK_MS); if (t.unref) t.unref(); }
  // B-346d r1505: the arm's outcome is ANSWERED ({ ok } or { ok: false, error }, never a rejection) — a person's press is replied to
  function armDialogs(relay) {
    if (!dialogs) return Promise.resolve({ ok: false, error: 'VibeSpace is not watching this browser' });
    const pid = relayProfileId(relay);
    if (!pid) return Promise.resolve({ ok: false, error: 'VibeSpace is not watching this browser' });
    return dialogs.arm(pid, { by: isHuman(relay) ? 'person' : 'viewer' }).then((r) => { const rec = dialogRecordFor(relay); if (rec) broadcast(relay, rec); for (const x of surfaceRecordsFor(relay)) broadcast(relay, x); pushPasskey(relay); return r && r.ok === false ? { ok: false, error: String(r.error || r.code || 'the watch did not open') } : { ok: true }; }).catch((e) => ({ ok: false, error: String((e && e.message) || 'the watch did not open') })); /* the watch also says why in its own journal line */ // lane browser-surfaces: + the noted surfaces; lane passkey-browse-yourself: + the passkey fact (acceptance r3: the person's own browsing window's arm is theirs — after a hub restart it arms first, and their Close still ends the watch they opened)
  }
  /** B-346d (the coordinator's r1505): A PRESS ALWAYS GETS ITS REPLY. «Watch again now» / «Try again now» / «Connect again now» is a
   *  fresh arm; the PRESSING viewer is answered whether or not anything moved: the present passkey fact (sent to it when nothing
   *  moved — when the fact moved, every viewer was told by the broadcast), then the ack: ok (the arm opened a watch), changed (the
   *  fact moved), the arm's error when it failed (the view shows it only as the line's tip). */
  function retryPasskey(relay, viewer) {
    if (holderRefused(relay, viewer)) return;   // row B-98ea unit 2b: a holder's watch answers nothing
    const before = relay.pkDigest || '';
    armDialogs(relay).then((r) => {
      pushPasskey(relay); // a rejected arm pushed nothing: the present fact read once more (said only when it moved)
      const changed = (relay.pkDigest || '') !== before;
      if (!changed) send(viewer.ws, passkeyFor(relay, viewer));
      send(viewer.ws, { type: 'passkey-retry-ack', ok: !!(r && r.ok), changed, ...(r && r.ok ? {} : { error: String((r && r.error) || 'the watch did not open').slice(0, 200) }) });
    });
  }
  function answerDialog(relay, viewer, msg) {
    if (holderAnswerRefused(relay, viewer)) return;   // row B-98ea unit 2c: on a holder's window only the DRIVING owner answers
    const pid = relayProfileId(relay);
    const ack = (o) => send(viewer.ws, { type: 'dialog-ack', id: String(msg.id || ''), ...o });
    if (credentialView(viewer)) return ack({ ok: false, code: 'agent_forbidden', error: 'a dialog is the user\'s to answer — a view opened with a bearer token cannot answer it' }); // B-1327
    if (!dialogs || !pid) return ack({ ok: false, code: 'not_watched', error: 'VibeSpace is not watching this browser' });
    // lane browser-surfaces: a kernel's prompt answered by its OWN answer id (the bar's buttons; a sheet's values / files) — as the USER
    if (typeof msg.answerId === 'string' && typeof dialogs.answerSurface === 'function') {
      const vals = msg.values && typeof msg.values === 'object' && !Array.isArray(msg.values) ? msg.values : null;
      const files = Array.isArray(msg.files) ? msg.files.filter((x) => typeof x === 'string').slice(0, 32) : null;
      dialogs.answerSurface({ profileId: pid, browserKey: relay.browserKey, sessionId: relay.sessionId, ephemeral: relayEph(relay) }, { surfaceId: String(msg.id || '').slice(0, 80), answerId: msg.answerId.slice(0, 80), values: vals, files, by: 'user' })
        .then((r) => ack(r.ok ? { ok: true } : { ok: false, code: r.code || 'refused', error: r.error || 'refused' }))
        .catch((e) => ack({ ok: false, code: 'internal', error: String(e && e.message) }));
      return;
    }
    dialogs.answer({ profileId: pid, browserKey: relay.browserKey, sessionId: relay.sessionId, ephemeral: relayEph(relay), dialogId: msg.id ? String(msg.id).slice(0, 80) : null }, { accept: !!msg.accept, text: msg.accept && typeof msg.text === 'string' ? msg.text.slice(0, 2000) : null, by: 'user' })
      .then((r) => ack(r.ok ? { ok: true } : { ok: false, code: r.code || 'refused', error: r.error || 'refused' }))
      .catch((e) => ack({ ok: false, code: 'internal', error: String(e && e.message) }));
  }
  /** lane browser-passkey: the live view's Cancel — every pending passkey request of this view's conversation, as the USER. */
  function cancelPasskeyFor(relay, viewer) {
    if (holderRefused(relay, viewer)) return;   // row B-98ea unit 2b: a holder's watch answers nothing
    const pid = relayProfileId(relay);
    const ack = (o) => send(viewer.ws, { type: 'passkey-ack', ...o });
    if (!dialogs || !pid || typeof dialogs.cancelPasskey !== 'function') return ack({ ok: false, code: 'not_watched', error: 'VibeSpace is not watching this browser' });
    dialogs.cancelPasskey({ profileId: pid, browserKey: relay.browserKey, sessionId: relay.sessionId, ephemeral: relayEph(relay) }, { by: 'user' })
      .then((r) => { ack(r.ok ? { ok: true, n: r.n, ...(r.n ? {} : r.failed ? { failed: r.failed } : { ended: true }) } : { ok: false, code: r.code || 'refused', error: r.error || 'refused' }); if (r.ok && !r.n && !pushPasskey(relay)) send(viewer.ws, passkeyFor(relay, viewer)); }) // acceptance r1: a Cancel whose wait is gone says so — and the view is told what stands now // B-97ae round 3: a cancel the page did not take (`failed`) is never «ended» — the person is told it is still waiting
      .catch((e) => ack({ ok: false, code: 'internal', error: String(e && e.message) }));
  }
  /** lane browser-ui-prompts: the live view's answer to a browser prompt, as the USER — the credential goes to the watch (and on
   *  to Chrome) and nowhere else: not into the ack, a journal line or the trace. */
  function answerPromptFor(relay, viewer, msg) {
    if (holderAnswerRefused(relay, viewer)) return;   // row B-98ea unit 2c: on a holder's window only the DRIVING owner answers
    const pid = relayProfileId(relay);
    const ack = (o) => send(viewer.ws, { type: 'prompt-ack', id: String(msg.id || '').slice(0, 80), ...o });
    // B-b56d (the owner's ruling B, law 2): ON THE PERSON'S OWN WINDOW a sign-in is the person's to answer — a window whose handshake
    // carried a bearer token (any bearer) never answers one, and the window must be THIS instance's own page (its handshake's
    // write-origin page verdict — never a header-less script). B-1327: the bearer refusal stands on EVERY road — a conversation's view
    // opened with a bearer (sign-in off, or a bearer beside the cookie) never answers its sign-in either; the own-page verdict and the
    // named prompt stay the person's window's
    if (credentialView(viewer)) return ack({ ok: false, code: 'agent_forbidden', error: 'a sign-in is the user\'s to answer — a view opened with a bearer token cannot answer it' });
    if (isHuman(relay) && !(viewer.page && pageVerdict(viewer.page.headers, ownOriginOf(viewer.page.headers, { encrypted: !!(viewer.page.socket && viewer.page.socket.encrypted) })).ok)) return ack({ ok: false, code: 'not_your_page', error: 'a sign-in is answered from VibeSpace\'s own page only' });
    if (isHuman(relay) && !msg.id) return ack({ ok: false, code: 'no_prompt', error: 'the answer names no sign-in request — nothing was sent' }); // B-b56d cure: the person's window names the prompt it answers (never «the newest in scope»)
    if (!dialogs || !pid || typeof dialogs.answerPrompt !== 'function') return ack({ ok: false, code: 'not_watched', error: 'VibeSpace is not watching this browser' });
    dialogs.answerPrompt({ profileId: pid, browserKey: relay.browserKey, sessionId: relay.sessionId, ephemeral: relayEph(relay), promptId: msg.id ? String(msg.id).slice(0, 80) : null },
      { cancel: msg.cancel === true, username: typeof msg.username === 'string' ? msg.username : '', password: typeof msg.password === 'string' ? msg.password : '', by: 'user' })
      .then((r) => ack(r.ok ? { ok: true } : { ok: false, code: r.code || 'refused', error: r.error || 'refused' }))
      .catch(() => ack({ ok: false, code: 'internal', error: 'the answer was not delivered' }));
  }
  /** The tab each of a conversation's relays shows (the watch's scope for a dialog — whose tab it is). */
  function activeTargetsFor({ sessionId = null, browserKey = null, profileId = null } = {}) {
    // verify r2 #3: ONE conversation's relays — by its browser key (a helper's view is keyed on its own), else its session;
    // neither ⇒ none. It read EVERY relay when no session was named (the chip's fact asks by key only): on a shared profile
    // conversation A's chip carried conversation B's dialog — its page text — as A's own
    if (!browserKey && !sessionId) return [];
    const out = [];
    for (const r of relays.values()) if ((browserKey ? r.browserKey === browserKey : r.sessionId === sessionId) && r.activeTarget && relayProfileId(r) === profileId) out.push(r.activeTarget);
    return out;
  }
  // ── row B-1202 (主开发 r7635): THE VIEW FOLLOWS THE AGENT's TAB, in whatever window it stands ──
  // The live view and Take over show the stream's own `active` row (the `tabs` handler below). A tab the agent opened by `window new` was
  // never that row: the view showed its first (dead) tab while the agent worked in the new window. Now the tab the CLI reports is
  // recorded here; where the stream's active row differs from it, the session is moved by its OWN `tab <id>` (keeper agentTabFollow —
  // the very switch a person's chip runs); where they agree nothing is sent. ONE judgment a report: the daemon's later choices are
  // its own, never fought. Never while a person drives a takeover having pressed a tab chip (that choice stands until the browser is
  // given back). Said in the view in one sentence. The old tab's frames are held until the stream names the new one (bounded).
  const FOLLOW_HOLD_MS = 5000;
  const deadTabsOf = (relay) => (relay.bg && relay.bg.state === 'unresponsive' && relay.bg.targetId ? [String(relay.bg.targetId)] : []); // (6) the side reads' «avoid»
  // M2 (r7948): can the hub move this session at all — the keeper's own road verdict (a mediated browser, a browser on another
  // machine, a person's own browsing: no); a keeper with no such verdict is taken at its word (the move is tried and said if it fails)
  const followableOf = (relay) => { if (!keeper || typeof keeper.agentTabFollowable !== 'function') return true; try { const r = keeper.agentTabFollowable({ target: relay.target }); return !!(r && r.ok); } catch { return false; } };
  const followHolds = (relay) => !!relay.followTo && String(relay.activeTarget || '').toUpperCase() !== relay.followTo && ((relay.toTab && relay.toTab.out) || now() - relay.followAt < FOLLOW_HOLD_MS); // row B-b134: + as long as a person's own move is out
  function judgeFollow(relay, why) {
    if (relays.get(relay.key) !== relay || isHuman(relay) || !relay.agentTab || !relay.agentTabFresh) return;
    const want = relay.agentTab, cur = String(relay.activeTarget || '').toUpperCase(), driven = relay.mode === 'takeover', held = driven && relay.btnDown.size > 0;
    const stays = (w) => { relay.agentTabFresh = false; if (cur !== want) log.log?.(`[browser-live] ${relay.key}: the agent works in another tab, the view stays on the one it shows — ${w} (until the browser is given back)`); };
    const v = S.followVerdict({ agentTab: want, fresh: relay.agentTabFresh, active: cur, takeover: driven, personTab: relay.personTab, input: held, moving: !!relay.following || relay.tabOut > 0 || !!relay.toTab || relay.tabActs > 0 }); // row B-b134: + a person's move, and a tab act of the one who drives (their end judges the report)
    // row B-b134 (r15858 (c)): a mouse button the person who drives holds down is waited for (releaseButtons judges the report), as long as a
    // press would wait; held longer, the report is used up as for a tab they chose
    if (v.act === 'wait' && held && !relay.heldTimer) { relay.heldTimer = setTimeout(() => { relay.heldTimer = null; if (relays.get(relay.key) === relay && relay.agentTabFresh) { owe(relay, relay.agentTab); stays('a person drives and holds a mouse button there'); } }, tabMoveMs); if (relay.heldTimer.unref) relay.heldTimer.unref(); }
    if (v.consumed) relay.agentTabFresh = false;
    if (v.consumed && cur === want && relay.followTo !== want && !relay.toTab) relay.followTo = null; // row B-b134: the stream stands on the newest report — an older move's tab no longer holds the picture
    // row B-b134 (r16008 (b)): the stream had named that tab before its report came, and the takeover was marked as left behind by it: it is
    // the agent's own verb, begun before they drove (none is let through after), so they go along
    if (v.consumed && cur === want && driven && !relay.personTab && relay.anchor && relay.anchor.switched && !between(relay)) goAlong(relay);
    if (v.act !== 'move') { if (v.consumed) stays(v.why); return; }
    owe(relay, want); // row B-b134 (r16031 (a)): from here on the report is used up, and the browser may still come to its tab: where the hub cannot move it, too
    if (!keeper || typeof keeper.agentTabFollow !== 'function') return;
    // M2 (r7948): where the hub cannot move this session at all (a mediated browser, a browser on another machine) nothing is tried
    // and nothing is promised (followableOf below also keeps «moving» out of a takeover's refusal)
    if (!followableOf(relay)) { log.log?.(`[browser-live] ${relay.key}: the agent works in another tab, the view stays on the one it shows — the hub cannot move this browser's session`); return; }
    // row B-b134: what the person who drives sent before this lands on the tab it was meant for, a long text to its last piece (landsIn).
    // They wait for the whole of it, so the wait, the list and the verb share the bound of a press's own move, tabMoveMs; the verb's side is
    // given a second at least, and so are the keeper's list and its verb each: some seven seconds at the very most, beside two reads of the
    // keeper's with bounds of their own (r16008 (f)). A text that lands later than the bound moves nothing (r15858 (a))
    const lands = driven ? landsIn(relay) : 0, until = now() + tabMoveMs;
    if (lands > tabMoveMs) { stays('a person drives and a long text of theirs is still landing there'); return; }
    const f = relay.following = { want }, anchorWas = relay.anchor; relay.owed = null;
    if (relay.anchor) relay.anchor = S.takeoverAnchor(want, now()); // a takeover with no chip pressed moves WITH the agent's tab (never «tab_switched»; not judged while this is out)
    const ours = relay.anchor, begin = () => { relay.followTo = want; relay.followAt = now(); }; // the old tab's pictures are held from here
    // a move that did not come puts back what it changed and the stream has not confirmed since (r15858 (f)), judged against the tab on show
    const notMoved = () => {
      if (relay.followTo === want) relay.followTo = null;
      if (relay.anchor && relay.anchor.target === want && onShow(relay) !== want) relay.anchor = anchorWas && relay.anchor === ours ? S.takeoverAnchorStep(anchorWas, { activeTarget: relay.activeTarget, now: now() }) : S.takeoverAnchor(relay.activeTarget, now());
    };
    // never fought, at the last moment too (r7948): just before the session's own verb runs, the report is still the one wanted, the stream
    // still names another tab — a move that would land after the agent's next own switch is dropped — and the person who drives has pressed
    // no tab of their own meanwhile (r15858 (d))
    const stillWanted = () => relays.get(relay.key) === relay && relay.following === f && !relay.tabActs && relay.agentTab === want && String(relay.activeTarget || '').toUpperCase() !== want;
    const ask = () => keeper.agentTabFollow({ target: relay.target, targetId: want, stillWanted, ...(driven ? { timeoutMs: Math.max(LAND_MS, until - now()) } : {}) });
    if (lands <= 0) begin();
    (lands > 0 ? new Promise((z) => { setTimeout(z, lands); }).then(() => { if (!stillWanted()) return { ok: false, code: 'superseded' }; begin(); return ask(); }) : Promise.resolve().then(ask)).catch((e) => ({ ok: false, error: String(e && e.message) })).then((r) => {
      if (relays.get(relay.key) !== relay || relay.following !== f) return; // (…or it gave way to the tab the person who drives went to)
      relay.following = null;
      if (relay.moves) freshOwed(relay); // r15455 (2): the view moved to another driver while this was out: its first picture was held for this tab (followHolds) and dropped — a still page sends no second
      if (r && !r.ok && r.code === 'superseded') { notMoved(); if (relay.tabActs && relay.agentTab === want) relay.agentTabFresh = true; log.log?.(`[browser-live] ${relay.key}: the move to the agent's tab was dropped — ${relay.tabActs ? 'the person who drives pressed a tab' : 'the agent\'s own tab verb came first'}`); judgeFollow(relay, 'a newer report, after a dropped move'); return; } // r8117 (3): the newer report is judged at once; one that gave way, when the person's act has ended
      // M2 (r7948): A MOVE THAT FAILED IS SAID, and the reported tab is forgotten — the next press is judged by what stands (refused
      // by name, or the hidden-hung road), never «moving» again for a move that cannot come
      if (!r || !r.ok) { if (relay.agentTab === want) { relay.agentTab = null; relay.agentTabFresh = false; } for (const v of relay.viewers.values()) send(v.ws, { type: 'agent-tab-follow-failed', to: want, code: String((r && r.code) || 'failed') }); }
      if (!r || !r.ok) { notMoved(); log.warn?.(`[browser-live] ${relay.key}: the view could not follow the agent to its tab (${(r && r.code) || 'failed'}) — it stays on the one it shows`); owe(relay, want); return; } // (…its verb may have done the switch all the same)
      log.log?.(`[browser-live] ${relay.key}: the view follows the agent's tab — the session moved by its own tab verb (${why})`);
      for (const v of relay.viewers.values()) send(v.ws, { type: 'agent-tab-followed', from: cur, to: want });
      if (onShow(relay) !== want) { relay.tabSeq = relay.frameSeq; awaitLanding(relay, want); } // row B-b134: no takeover begins, and no input of one goes on, before the stream names it
    }).then(() => { if (relays.get(relay.key) === relay) settled(relay); }); // row B-b134: the presses that waited for this move, and a report of another tab that came meanwhile
  }
  /** The tab the CLI reported for a conversation's browser (the audit route; the fenced tab verbs' own route) → every relay of it records it
   *  and judges it once; r15380: a tab the stream does not list may be another driver's (noteFarTab). `seen` = the tab the CLI READ at a
   *  navigation verb's end, no tab verb: nothing to follow, only that second judgment. */
  function noteAgentTab({ sessionId = null, browserKey = null, profileId = null, targetId = null, seen = false } = {}) {
    const id = String(targetId || '').toUpperCase();
    if (!/^[0-9A-F]{16,64}$/.test(id) || (!browserKey && !sessionId)) return 0;
    let n = 0;
    for (const r of relays.values()) {
      if (isHuman(r) || (browserKey ? r.browserKey !== browserKey : r.sessionId !== sessionId) || (profileId && relayProfileId(r) !== profileId)) continue;
      n++;
      if (seen) { noteFarTab(r, id); continue; }
      r.agentTab = id; r.agentTabFresh = true;
      if (r.toTab && !r.toTab.out && !r.toTab.say) endToTab(r, r.toTab, { ok: false, code: 'superseded' }); // row B-b134: an opening's REMEMBERED tab, not asked for yet — the agent's newer word is where the view goes (a page a request names stands: the report is judged when that move ended)
      judgeFollow(r, 'the CLI reported the agent\'s tab');
      noteFarTab(r, id);
    }
    return n;
  }
  // ── row B-b134 (主开发 r15565 / r15595): A PERSON SEES, AND DRIVES, THE TAB THE AGENT WORKS IN ──
  // A report reaches only the relays that stand at that moment, and is judged once. A view a person opened LATER (the ask's Take over)
  // stood on whatever tab the driver's stream marked active: the blank tab of another window, while the agent waited on its own page; a
  // view that had opened by itself beside the chat stood there before the ask, and Take over drove it. So the view is moved ONCE:
  //   · at its OPENING (a person's view where no person watched: a relay made for it, or one the recorder's tap kept) — to the tab the
  //     open request names, else to the tab the hub REMEMBERS (the dialog watch's rememberedTabOf); «not known» ⇒ the view is as before;
  //   · at the PRESS of Take over in a view that stands — to the tab of this conversation's own the person was watching in that very view
  //     (their choice, whether the agent asks for them or not: r15649 (2)), else to the tab the open request names.
  // A PRESS IS JUDGED ONLY WHILE NO VERB OF THE HUB IS OUT (its own, an opening's or a report's: `moving`), anew at each one's end: a
  // takeover never begins under a move, and the hub's own move at a press or an opening never lands under a takeover. One press asks for
  // one move at most. Not reached ⇒ nothing is taken over: the person is told and chooses (`here`: drive the tab on show). A move begun
  // waits for an input of a person that is on its way, holds the old tab's pictures, and ends once: by the stream naming the tab, by the
  // keeper's refusal, or at `tabMoveMs`; its verb is handed the same time (the keeper gives its list and its switch a second each at least).
  // ONE MOVE DOES LAND UNDER A PERSON WHO DRIVES: the follow of the agent's report (row B-1202: a takeover with no tab of the person's own
  // goes with the agent, its anchor too). It waits for what they sent to land, and for a mouse button they hold. While it is out, and until a
  // picture of the new tab was shown to them (`tabSeq`), an input is refused by name (`between`, `unseenTab`): NOTHING IS DRIVEN UNSEEN after
  // a move of the hub's or a follow. A tab they switch to by its chip while they drive is their own act: nothing waits for it, and a follow
  // that is out gives way to it (r15858 (d)). THE BROWSER MAY COME TO THE REPORTED TAB BY ITSELF, too: while the follow still waits, after it
  // was given up or failed, where the hub cannot move this browser at all, or while the report waits its turn (`owed`). The record that names it
  // is a landing like the follow's own (r16008, r16031): they go along, and see it first. A takeover is «left behind» (`tab_switched`) only by a
  // tab nobody reported (or longer ago than that, or before a handback), or beside their own choice.
  // THE CARD of a request names the tab the person drives, or no page. A tab's id is in no journal line, reply or record of this block.
  const LAND_MS = 1000; // a verb that ran is waited for this long, where the stream has not named its tab yet
  const INPUT_LAND_MS = 300; // an input handed to the stream is on its way this long (a direct lease answers it at the hand-over, not at the page)
  const tabIdOf = (x) => { const id = String(x || '').toUpperCase(); return /^[0-9A-F]{16,64}$/.test(id) ? id : ''; };
  const onShow = (relay) => String((relay && relay.activeTarget) || '').toUpperCase();
  const moving = (relay) => !!relay.following || relay.tabOut > 0 || !!relay.landing;
  const waitingPress = (relay, id) => relay.presses.find((p) => p.id === id) || null;
  /** May the last picture be handed: there is one, and it is not of a tab the view is leaving. */
  const mayShow = (relay) => !!relay.lastFrame && !followHolds(relay);
  /** The view is between two tabs: a verb of the hub is out, or the stream has not named its tab yet. */
  const between = (relay) => moving(relay) || followHolds(relay);
  /** How long until all that was handed to a direct lease's stream has landed: INPUT_LAND_MS after the last record, a long text's pieces one
   *  after the other (PURE S.landedBy, r16008 (a)). A mediated lease counts nothing here: the browser answers each record, and that is its landing. */
  const landsIn = (relay) => relay.landAt + INPUT_LAND_MS - now();
  const inputOnTheWay = (relay) => relay.inflight > 0 || relay.inq.length > 0 || relay.btnDown.size > 0 || landsIn(relay) > 0;
  /** How long what they sent may still be landing: the direct lease's count, or, where the browser answers each record, its receipts' patience. */
  const stillLands = (relay) => { const out = relay.inflight + relay.inq.reduce((n, it) => n + (it.kind === 'text' ? it.records.length - it.idx : 1), 0); return Math.max(0, landsIn(relay), out ? S.textReceiptMs(out) : 0); };
  /** row B-b134 (r16008 (b)): the reported tab the view was not taken to, though the browser may still come to it (its own verb is slow, its
   *  record late): kept for one hold more, from the landing of what the person had sent before it (the driver does one after the other: r16031 (b)). */
  const owe = (relay, tab) => { relay.owed = { tab, until: now() + stillLands(relay) + FOLLOW_HOLD_MS }; };
  /** …is `id` that tab, or the one of a report that waits its turn? Never beside a tab of the person's own, nor while a verb of the hub is out. */
  const owedTab = (relay, id) => relay.mode === 'takeover' && !relay.personTab && !between(relay) && ((relay.agentTabFresh && relay.agentTab === id) || (!!relay.owed && relay.owed.tab === id && now() < relay.owed.until));
  /** The person who drives goes along to the agent's tab the browser came to by itself: anchored there, and shown it before they drive it. */
  function goAlong(relay) { relay.owed = null; relay.anchor = S.takeoverAnchor(relay.activeTarget, now()); landed(relay); }
  /** The open request of this relay's lease, or null (none, or the requests could not be read). Never throws. */
  const requestOf = (relay) => { if (isHuman(relay) || isHolder(relay) || !keeper || typeof keeper.openRequestFor !== 'function') return null; try { return keeper.openRequestFor(relay.browserKey, relay.target.profileId || null) || null; } catch { return null; } };
  /** The conversation's remembered tab, UPPERCASE, or '' (not known / no watch). Never throws. */
  function rememberedTab({ sessionId = null, browserKey = null, profileId = null, ephemeral = false } = {}) {
    if (!profileId || !dialogs || typeof dialogs.rememberedTabOf !== 'function') return '';
    try { return tabIdOf(dialogs.rememberedTabOf({ profileId, browserKey, sessionId, ephemeral }, { own: true })); } catch { return ''; }
  }
  /** B-21cc (r2849 (2)): a person's act moves the driver's tab — said at its start and at its end. */
  function movedBy(relay, who = { profileId: relayProfileId(relay) || (relay.target && relay.target.profileId) || null }) { try { if (dialogs && typeof dialogs.moveTab === 'function') dialogs.moveTab('person-tab-act', who); } catch { /* optional */ } }
  /** …and so does a verb of the hub's to a tab other than the remembered one: once it `ran` the session stands on THAT tab, and the hub
   *  remembers it (the next ask's card names it); a verb that failed leaves it not known. To the remembered tab nothing changes. */
  function driverMoves(relay, id, ran = false) {
    const profileId = relayProfileId(relay);
    if (rememberedTab({ sessionId: relay.sessionId, browserKey: relay.browserKey, profileId, ephemeral: relayEph(relay) }) === id) return;
    movedBy(relay, { profileId, browserKey: relay.browserKey, driver: true }); // this one session on this one browser: another conversation's there, this one's on another browser and a helper's of its own stand where they stood
    try { if (ran && profileId && dialogs && typeof dialogs.noteActiveTab === 'function') dialogs.noteActiveTab({ profileId, browserKey: relay.browserKey }, id); } catch { /* optional */ }
  }
  function openOnAgentTab(relay) {
    if (isHuman(relay) || isHolder(relay) || relay.mode === 'takeover' || relay.toTab) return;
    const asked = tabIdOf((requestOf(relay) || {}).targetId);
    const id = asked || (relay.following || relay.agentTabFresh ? '' : rememberedTab({ sessionId: relay.sessionId, browserKey: relay.browserKey, profileId: relayProfileId(relay), ephemeral: relayEph(relay) }));
    if (id) takeToTab(relay, { tab: id, say: !!asked, why: 'a person opened the view' });
  }
  /** `say`: a failure is told to the people who watch (a request named the tab). `look`: not the agent's tab but the one the person who
   *  pressed was watching. */
  function takeToTab(relay, { tab, say, why, look = false }) {
    const b = { tab, say, why, look, out: false, ran: false, lost: false, timer: null, again: null };
    relay.toTab = b;
    b.timer = setTimeout(() => endToTab(relay, b, { ok: false, code: !b.out && inputOnTheWay(relay) ? 'input' : 'no_answer' }), tabMoveMs);
    if (b.timer.unref) b.timer.unref();
    judgeToTab(relay);
  }
  /** Judged where it was asked, at every record in which the stream names its tab, and when another verb of the hub ends — asked of the keeper once. */
  function judgeToTab(relay) {
    const b = relay.toTab;
    if (!b || b.out || moving(relay) || relays.get(relay.key) !== relay) return;
    const input = inputOnTheWay(relay), v = S.followVerdict({ agentTab: b.tab, fresh: true, active: relay.activeTarget, takeover: relay.mode === 'takeover', born: true, input });
    if (v.act === 'wait') { if (input && !b.again) { b.again = setTimeout(() => { b.again = null; if (relay.toTab === b) judgeToTab(relay); }, INPUT_LAND_MS); if (b.again.unref) b.again.unref(); } return; }
    if (v.act === 'none') { endToTab(relay, b, { ok: onShow(relay) === b.tab, code: 'driven' }); return; }
    if (!keeper || typeof keeper.agentTabFollow !== 'function' || !followableOf(relay)) { endToTab(relay, b, { ok: false, code: 'not_movable' }); return; }
    b.out = true; relay.followTo = b.tab; relay.followAt = now(); relay.tabOut++;
    // the last word before the session's own verb runs (the keeper asks it): this move is still the one wanted, and nobody drives
    const wanted = () => relay.toTab === b && relays.get(relay.key) === relay && relay.mode !== 'takeover' && !inputOnTheWay(relay);
    let began = false; const stillWanted = () => { began = wanted(); if (began) driverMoves(relay, b.tab); return began; };
    Promise.resolve().then(() => keeper.agentTabFollow({ target: relay.target, targetId: b.tab, stillWanted, timeoutMs: tabMoveMs })).catch((e) => ({ ok: false, code: 'failed', error: String(e && e.message) })).then((r) => {
      relay.tabOut--; if (began || (r && r.ok)) driverMoves(relay, b.tab, !!(r && r.ok));
      if (relays.get(relay.key) !== relay) return;
      if (r && r.ok) {
        b.ran = true;
        if (onShow(relay) !== b.tab) { relay.tabSeq = relay.frameSeq; if (relay.toTab !== b) awaitLanding(relay, b.tab, b); } // …the stream's own record ends it, or its clock
        else if (b.lost) arrived(relay, b, LATE);
        else endToTab(relay, b, { ok: true });
      } else {
        if (relay.anchor && relay.anchor.target === b.tab && onShow(relay) !== b.tab) relay.anchor = S.takeoverAnchor(relay.activeTarget, now()); // a takeover begun by another door while this verb was out
        endToTab(relay, b, { ok: false, code: r && r.code === 'superseded' ? 'input' : String((r && r.code) || 'failed') }); // (still this move, and dropped at the last word: an input of a person came)
      }
      settled(relay);
    });
  }
  const LATE = 'the tab it had been asked for, later than it was waited for';
  /** A verb of the hub that ran, where the stream has not named its tab yet: the presses wait for that record, or LAND_MS. `late` = a
   *  person's move that had been given up before its verb ended: the view comes to that tab after all, and is told so. */
  function awaitLanding(relay, tab, late = null) {
    if (relay.landing) clearTimeout(relay.landing.timer);
    const l = relay.landing = { tab, late, timer: setTimeout(() => endLanding(relay), LAND_MS) };
    if (l.timer.unref) l.timer.unref();
  }
  function endLanding(relay) {
    const l = relay.landing; if (!l) return;
    clearTimeout(l.timer); relay.landing = null;
    if (relays.get(relay.key) !== relay) return;
    if (l.late && l.late.lost && onShow(relay) === l.tab) arrived(relay, l.late, LATE);
    // …a follow of the agent's report that ran and never came to its tab: the person who drives goes on with the one on show, once a picture of it was shown
    if (!l.late && onShow(relay) !== l.tab && relay.anchor && relay.anchor.target === l.tab) {
      if (relay.followTo === l.tab) relay.followTo = null;
      relay.anchor = S.takeoverAnchor(relay.activeTarget, now()); owe(relay, l.tab); captureFresh(relay, 'stay'); // (its record may still come)
      log.warn?.(`[browser-live] ${relay.key}: the view did not come to the agent's tab (no_answer) — the person drives the one it shows`);
    }
    settled(relay);
  }
  /** No verb of the hub is out any more (or one fewer): the presses first, then a report that came meanwhile, then a move not asked yet. */
  function settled(relay) { judgePresses(relay); judgeFollow(relay, 'a newer report, after a move that ended'); judgeToTab(relay); }
  /** THE ONE END of a person's move. */
  function endToTab(relay, b, r) {
    if (relay.toTab !== b) return; // ended before: a late answer changes nothing
    clearTimeout(b.timer); clearTimeout(b.again); relay.toTab = null;
    if (relay.followTo === b.tab) relay.followTo = null;
    const what = b.look ? 'the tab that person was watching' : 'the tab the agent works in';
    const ok = !!r.ok, code = ok ? null : relay.mode === 'takeover' ? 'driven' : String(r.code || 'failed');
    const told = !ok && b.say && !b.look && !['driven', 'superseded'].includes(code); // a person drives already, or the agent named another tab: no failure of this one; a tab one person had picked: the others were promised nothing
    if (ok && b.out) arrived(relay, b, what);
    else if (!ok) {
      b.lost = true;
      if (relay.moves) freshOwed(relay); // the view moved to another driver while this was out: its one picture was held for this tab, and dropped
      log.log?.(`[browser-live] ${relay.key}: the view stays on the tab it shows — ${what} was not reached (${b.why}: ${code})`);
      if (b.out && !b.ran && code !== 'superseded') showHeld(relay);
      if (relay.agentTab === b.tab) { relay.agentTab = null; relay.agentTabFresh = false; } // as a report's own failed move: never promised again
      for (const p of relay.presses) if (wantOf(relay, p) === b.tab) p.miss = { tab: b.tab, code }; // a press that wants this very tab does not ask for it again
      const rq = ['no_such_tab', 'not_your_tab'].includes(code) ? requestOf(relay) : null;
      if (rq && tabIdOf(rq.targetId) === b.tab) { if (!relay.presses.length) relay.missed = { id: rq.id, asks: rq.asks, code }; dropPage(rq); } // the card names a page that stands, or none
      if (told) for (const v of relay.viewers.values()) if (!waitingPress(relay, v.id)) send(v.ws, { type: 'agent-tab-follow-failed', code });
    }
    judgePresses(relay);
    if (!moving(relay)) judgeFollow(relay, 'a newer report, after a move that ended');
  }
  /** The stream names the tab a move of the hub's went to (a person's, or the follow of a report): its picture alone is shown from here on,
   *  and it is asked for at once (a still page paints once, and that may have been before the stream named it). */
  function landed(relay) {
    relay.lastFrame = null; relay.lastFrameOf = null; // the picture of the tab that was left is nobody's first
    relay.tabSeq = relay.frameSeq; relay.movedTab = onShow(relay);
    relay.navAt = now(); armFresh(relay); captureFresh(relay, 'navigation');
  }
  function arrived(relay, b, what) {
    landed(relay);
    log.log?.(`[browser-live] ${relay.key}: the view moved to ${what} (${b.why})`);
    if (!b.look) for (const v of relay.viewers.values()) if (!v.watch) send(v.ws, { type: 'agent-tab-followed' });
  }
  /** …the choice names «the page on show»: a tab they were watching leaves the view first. */
  function sayUnreached(relay, viewer, why) { endWatchAtPress(relay, viewer); send(viewer.ws, { type: 'refused', verb: 'takeover', ...S.takeoverUnreached(why), mode: relay.mode }); }
  /** THE TAB A PRESS DRIVES where it is not the one on show: the tab the person watched in that view when they pressed (their own choice
   *  stands, whether the agent asks for them or not), else the page the open request names; '' = the one on show (`here`: they chose it). */
  function wantOf(relay, p) { return p.here ? '' : p.look || tabIdOf((requestOf(relay) || {}).targetId); }
  /** The tab this viewer is watching, where it is this conversation's own (another's cannot be driven from here), or ''. */
  function ownWatched(relay, viewer) {
    const id = tabIdOf(viewer.watch && viewer.watch.targetId); if (!id) return '';
    try { return ((JSON.parse(relay.lastOwners || relay.ownersWas || '{}') || {}).owners || {})[id] === (isHuman(relay) ? 'you' : 'agent') ? id : ''; } catch { return ''; }
  }
  /** A press ends its person's watch: a tab of their own is what the press goes to (or the choice is asked); one that cannot be driven
   *  from here leaves the view, and they are told so in one sentence. */
  function endWatchAtPress(relay, viewer) { if (viewer.watch) stopViewerWatch(relay, viewer, ownWatched(relay, viewer) ? null : 'not_drivable'); }
  /** A PRESS OF TAKE OVER. `here`: the person was told that the page was not reached and chose the tab on show. */
  function pressTakeover(relay, viewer, { here = false } = {}) {
    if (isHuman(relay) || isHolder(relay) || relay.mode === 'takeover') { beginTakeover(relay, viewer); return; }
    const rq = requestOf(relay), m = relay.missed, look = ownWatched(relay, viewer); relay.missed = null;
    if (!here && !look && m && rq && m.id === rq.id && m.asks === rq.asks && !tabIdOf(rq.targetId)) { sayUnreached(relay, viewer, m.code); return; } // its page was not reached before this press came (r15858: a tab the person picked is where the press goes all the same)
    const p = waitingPress(relay, viewer.id);
    if (p) p.here = p.here || here; else relay.presses.push({ id: viewer.id, look, here, moved: false, miss: null });
    judgePresses(relay);
    if (!waitingPress(relay, viewer.id)) return;
    askDriver(relay, 'a takeover asked'); // r15380: a page this stream never names may be named by another driver's (a press that began asks at the takeover)
    endWatchAtPress(relay, viewer);
    send(viewer.ws, { type: 'takeover-waits' });
  }
  /** The waiting presses, in their order: each begins, asks for its one move, or is told that its page was not reached. */
  function judgePresses(relay) {
    while (relay.presses.length && relays.get(relay.key) === relay) {
      const p = relay.presses[0], v = relay.viewers.get(p.id);
      if (!v || relay.mode === 'takeover') { relay.presses.shift(); if (v && !beginTakeover(relay, v)) watchBack(relay, v, p); continue; } // (they left; or somebody drives: refused as held)
      if (relay.toTab) return;
      const want = wantOf(relay, p), there = !want || want === onShow(relay);
      if (p.miss && want && want !== p.miss.tab) p.miss = null; // the request names another page than the one that was not reached
      const why = p.here ? null : p.miss ? p.miss.code : !there && p.moved ? 'other_page' : null; // (moved once, and the request names another page by now)
      if (why) { relay.presses.shift(); sayUnreached(relay, v, why); continue; }
      if (moving(relay)) return;
      if (!there) { p.moved = true; takeToTab(relay, { tab: want, say: true, why: 'a person pressed Take over', look: want === p.look }); continue; }
      if (!want && !p.here && relay.agentTabFresh) { judgeFollow(relay, 'a newer report, before a takeover begins'); if (moving(relay)) return; }
      relay.presses.shift();
      if (!beginTakeover(relay, v, { chose: p.here || !!want, looked: p.moved && !!p.look && onShow(relay) === p.look })) watchBack(relay, v, p);
    }
  }
  /** A press that waited and was refused after all (somebody drives; the tab on show is dead): the tab they were watching as they pressed is
   *  theirs to watch again (r15858 (e), r16008 (c)). */
  function watchBack(relay, viewer, p) { if (p.look && !viewer.watch) viewerWatch(relay, viewer, p.look); }
  /** The card of a request whose page a person does not see any more names none (the keeper writes it and tells every client). */
  function dropPage(rq) { if (keeper && typeof keeper.dropRequestPage === 'function') { try { keeper.dropRequestPage(rq.id); } catch (e) { log.warn?.(`[browser-live] request ${rq.id}: its page was not taken off the card — ${(e && e.code) || 'failed'}`); } } }
  /** While a person drives, the card names the page they drive, or none: at the takeover's begin and at every tab they come to after it. */
  function cardFollows(relay) { const rq = requestOf(relay), asked = tabIdOf(rq && rq.targetId), at = followHolds(relay) ? relay.followTo : onShow(relay); if (asked && at && at !== asked) dropPage(rq); }
  /** The picture held back for a move that did not come: the last one to every view that shows this tab, and a fresh one of it asked. */
  function showHeld(relay) {
    if (mayShow(relay)) for (const v of relay.viewers.values()) if (!v.watch) { sendFrame(v.ws, relay.lastFrame); v.lastFrameAt = now(); v.sent++; v.sentSeq = relay.frameSeq; }
    captureFresh(relay, 'stay');
  }
  /** Has this viewer been shown no picture since the hub's move to the tab on show? Their input would land on a page they do not see. */
  const unseenTab = (relay, viewer) => viewer.sentSeq <= relay.tabSeq;
  /** …a picture is owed then (the page may be still): asked again at each refused input, at most once a REFRESH_EVERY_MS. */
  function pictureOwed(relay) { if (now() - relay.lastRefreshAt >= FIT.REFRESH_EVERY_MS) { relay.lastRefreshAt = now(); captureFresh(relay, 'refresh'); } }
  /** THE TAB A VIEW OPENED NOW WOULD SHOW, for the ask's card (one page in the card and in the view, or none named): a takeover's tab on
   *  show; else the remembered tab where the view stands on it or can be moved to it; '' = not known. */
  function viewTabFor({ sessionId = null, browserKey = null, profileId = null, ephemeral = false } = {}) {
    if (!profileId || (!browserKey && !sessionId)) return '';
    const its = (r) => (browserKey ? browserKey === r.browserKey : sessionId === r.sessionId);
    const relay = [...relays.values()].find((r) => !isHuman(r) && !isHolder(r) && its(r) && relayProfileId(r) === profileId) || null;
    if (relay && relay.mode === 'takeover') return onShow(relay);
    const id = rememberedTab({ sessionId, browserKey, profileId, ephemeral });
    return id && ((relay && id === onShow(relay)) || followableOf(relay || { target: { kind: ephemeral ? 'ephemeral' : 'attachment', profileId, sessionName: `vs-${browserKey || ''}` } })) ? id : '';
  }

  /** The agent's own dialog answer is a page act on the trace: the stream mirror's command/result shape, to the TAPS
   *  only (the recorder), never to a viewer. */
  let dialogActSeq = 0;
  function tapDialogAct({ sessionId, profileId = null, action, dialog = null, permission = null, passkey = null } = {}) {
    const pm = action === 'permission' && permission ? { kind: String(permission.kind || ''), setting: String(permission.setting || ''), origin: String(permission.origin || '') } : null; // lane browser-ui-prompts-r2: the agent's permission decision
    const pk = action === 'passkey' && passkey ? { kind: String(passkey.kind || ''), rpId: String(passkey.rpId || ''), user: String(passkey.user || '').slice(0, 64), outcome: String(passkey.outcome || ''), by: passkey.by === 'human' ? 'human' : 'agent', ...(passkey.why ? { why: String(passkey.why) } : {}) } : null; // lane passkey-store-core: a ceremony (never a key)
    const verb = pm ? 'permission' : pk ? 'passkey' : 'dialog';
    const id = `r-vs-${verb}-${++dialogActSeq}`; const t = now();
    const cmd = { type: 'command', action: verb, id, params: pm ? { action: verb, id, ...pm } : pk ? { action: verb, id, ...pk } : { action: 'dialog', id, response: String(action || '') }, timestamp: t };
    const res = { type: 'result', action: verb, id, success: true, data: pm || pk || (dialog ? { type: dialog.type, message: dialog.message } : null), duration_ms: 0, timestamp: t };
    let n = 0;
    for (const r of relays.values()) {
      if (r.sessionId !== sessionId || (r.target.profileId || null) !== (profileId || null) || r.target.child || r.target.kind === 'child') continue;
      for (const fn of [...r.taps]) { try { fn(cmd, JSON.stringify(cmd), r); fn(res, JSON.stringify(res), r); n++; } catch { /* a tap's own failure */ } }
    }
    return n;
  }

  /** Row B-8b15 (主开发 r8038): A PRESS REFUSED AS COVERED never reaches the driver, so the stream mirrors nothing — the hub writes its
   *  step itself, in the stream mirror's command/result shape, to the TAPS only (the recorder), as the agent's own dialog answer is
   *  written: the press's own words (`click @e14`), failed, with the cover's closed record (its role) on the step. */
  let coverActSeq = 0;
  const coverOf = (c) => (c && typeof c === 'object' && ['covered', 'not_judged', 'clear'].includes(c.state) ? { state: c.state, role: c.state === 'covered' ? (c.role === 'dialog' ? 'dialog' : 'element') : null, why: c.why ? String(c.why).slice(0, 32) : null, ms: Number.isFinite(Number(c.ms)) ? Math.round(Number(c.ms)) : null } : null);
  const tapsOf = (sessionId, profileId) => { const out = []; for (const r of relays.values()) { if (r.sessionId !== sessionId || (r.target.profileId || null) !== (profileId || null) || r.target.child || r.target.kind === 'child') continue; for (const fn of [...r.taps]) out.push([fn, r]); } return out; };
  function tapCoverAct({ sessionId, profileId = null, verb, target = '', cover = null } = {}) {
    const c = coverOf(cover); const v = String(verb || '');
    if (!c || c.state !== 'covered' || !['click', 'dblclick'].includes(v)) return 0;
    const id = `r-vs-cover-${++coverActSeq}`; const t = now();
    const cmd = { type: 'command', action: v, id, params: { action: v, id, selector: String(target || '').slice(0, 200) }, cover: c, timestamp: t };
    const res = { type: 'result', action: v, id, success: false, error: 'covered — not pressed', duration_ms: 0, timestamp: t };
    let n = 0;
    for (const [fn, r] of tapsOf(sessionId, profileId)) { try { fn(cmd, JSON.stringify(cmd), r); fn(res, JSON.stringify(res), r); n++; } catch { /* a tap's own failure */ } }
    return n;
  }
  /** …and a press the read did NOT judge (a doubt, a frame of another site, a verb not measured): ONE note to the taps at /resolve —
   *  the recorder puts it on the driver's NEXT command of that verb (the step then says «not judged»). */
  function tapCoverNote({ sessionId, profileId = null, verb, cover = null } = {}) {
    const c = coverOf(cover); if (!c || c.state !== 'not_judged') return 0;
    const rec = { type: 'cover-note', action: String(verb || ''), cover: c, timestamp: now() };
    let n = 0;
    for (const [fn, r] of tapsOf(sessionId, profileId)) { try { fn(rec, JSON.stringify(rec), r); n++; } catch { /* a tap's own failure */ } }
    return n;
  }

  /** The live session behind a webui id, and the facts the target needs. */
  function sessionFacts(id) {
    const s = activeSessions.get?.(id) || null;
    if (!s) return null;
    return { session: s, browserKey: s._browserKey || null, envPairs: Array.isArray(s._browserEnv) ? s._browserEnv : null, host: s.host || s.hostId || null, name: s.name || s.webuiName || id };
  }
  function refuse(ws, code, error, extra = {}) {
    send(ws, { type: 'status', state: 'error', code, error, ...extra });
    try { ws.close(1008, String(code).slice(0, 100)); } catch { /* closing */ }
  }

  function handleUpgrade(req, socket, head) {
    if (!requestAuthed(req)) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); socket.destroy(); return; }
    let sessionId = '', profileRef = '', browse = '', fresh = '', holderKey = '';
    try { const q = new URL(req.url || '/', 'http://x').searchParams; sessionId = String(q.get('session') || '').slice(0, 80); profileRef = String(q.get('profile') || '').slice(0, 80); browse = String(q.get('browse') || '').slice(0, 40); fresh = String(q.get('fresh') || '').slice(0, 40); holderKey = String(q.get('holder') || '').slice(0, 40); } catch { /* bad url → refused below */ }
    // row B-98ea unit 2b (主开发 r8725 (2)): ONE GATE, BEFORE THE SOCKET OPENS, on the holder shape only (the existing shapes are
    // unchanged, r8729): no bearer of ANY kind (an agent's, a job's, an automation key's, a link's) and the strict page verdict over
    // the handshake's own headers — so the picture, and every press 2c adds on this socket, are a page's of this VibeSpace
    if (holderKey) {
      const own = ownOriginOf(req.headers, { encrypted: !!(req.socket && req.socket.encrypted) });
      if (pressBearer(req.headers) || !pageVerdict(req.headers, own).ok) { socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
    }
    // verify r1 (H1): the user's own browsing window is HIS — an agent's session / job token never opens one (an auth-off
    // instance lets every upgrade through requestAuthed). verify r2: judged on the PARSED query — the one the handler reads
    // (a raw-url regex let `?%62rowse=` / `?brows%65=` through: the parser decodes a name)
    if (browse && /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''))) { socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, (ws) => {
      require('./live-socket.js').holdSocket(ws, 'a browser live view', { saysItself: true });   // row B-e351: held from its accept — a refusal sent before the viewer's own listener (watchViewer) is held too
      // BROWSE YOURSELF (B-6ae8): a third query shape — the user's own browsing window (cookie auth as above)
      const go = holderKey ? attachHolderViewer(ws, { key: holderKey, profileId: profileRef, page: pageOfUpgrade(req) }) : browse ? attachHumanViewer(ws, { key: browse, fresh, bearer: pressBearer(req.headers), page: pageOfUpgrade(req) }) : attachViewer(ws, { sessionId, profileRef, agent: /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || '')), bearer: pressBearer(req.headers), page: pageOfUpgrade(req) }); // lane browser-x-in-window: an agent's token never gets the X picture's ticket
      go.catch((e) => { log.warn?.(`[browser-live] viewer attach failed: ${e && e.message}`); refuse(ws, 'internal', String(e && e.message)); });
    });
  }

  async function attachViewer(ws, { sessionId, profileRef, agent = false, bearer = false, page = null }) {
    const f = sessionFacts(sessionId);
    if (!f) return refuse(ws, 'not-found', `no such live session ${JSON.stringify(sessionId)}`);
    if (f.host) return refuse(ws, 'unsupported-host', `the live view is local-only in this release — session ${sessionId} runs on host ${JSON.stringify(f.host)}`);
    let set = null, profiles = [];
    if (keeper) { try { set = keeper.setFor(f.browserKey); profiles = keeper.list().profiles; } catch (e) { log.warn?.(`[browser-live] keeper unreadable: ${e && e.message}`); } }
    const target = S.streamTargetFor({ browserKey: f.browserKey, set, profileRef, envPairs: f.envPairs, profiles });
    if (!target.ok) return refuse(ws, target.code, target.error, { handles: target.handles || [] });
    const key = relayKeyFor(sessionId, target);
    let relay = relays.get(key);
    if (!relay) { relay = createRelay(key, sessionId, target); relays.set(key, relay); }
    const viewer = { id: nextViewerId++, ws, maxFps: S.MAX_FPS_DEFAULT, lastFrameAt: 0, sent: 0, dropped: 0, since: now(), sentSeq: 0, trailTimer: null, watch: null, watchSeq: 0, agent: !!agent, bearer: !!bearer, page }; // lane owner-press-attended r2: + a bearer opened it / r3: the page the handshake proved (each Hand back message mints its OWN press from it — never the handshake's) — lane browser-x-in-window: + whether an agent's token opened it
    const opens = !credentialView(viewer) && ![...relay.viewers.values()].some((x) => !credentialView(x)); // row B-b134: a person's view where no person watched
    relay.viewers.set(viewer.id, viewer);
    if (opens) openOnAgentTab(relay); // before the replays below: a picture of the tab the view leaves is never its first
    armBg(relay); // lane browser-windows (U0b): a view of a tab that paints nothing is never silent
    noteViewers(relay);
    send(ws, { ...S.hello({ viewers: relay.viewers.size, target, mode: relay.mode, holder: relay.holder, platform }), you: viewer.id, mine: relay.holder === viewer.id, since: relay.modeSince || 0 });
    // row B-a64a (r9250): a viewer of the PERSON joining a lease paused past its unread bound is told so — its picture may stay dark (the holder's
    // daemon asks its targets afresh, which the pause refuses): the bar's one-line note, never a blank with no word
    if (!credentialView(viewer)) { try { const us = keeper && typeof keeper.unreadStateFor === 'function' ? keeper.unreadStateFor({ profileId: relay.target.profileId, browserKey: relay.browserKey }) : 0; if (us) send(viewer.ws, { type: 'page-note', paused: 'groups_unread_bound' }); } catch { /* optional */ } }
    for (const t of S.REPLAYED_TYPES) if (relay.last[t]) send(ws, relay.last[t]);
    if (relay.lastFrame && !mayShow(relay)) viewer.sentSeq = relay.frameSeq; // row B-b134: held back with the other frames of the tab being left
    else if (relay.lastFrame) { sendFrame(ws, relay.lastFrame); viewer.lastFrameAt = now(); viewer.sent++; viewer.sentSeq = relay.frameSeq; }
    if (relay.viewport) send(ws, relay.viewport); // lane J: the page's viewport reading, replayed like the last frame
    if (relay.lastFit) send(ws, relay.lastFit); // lane S4: what the page's size is and whose pane it follows (the chip's words)
    if (relay.lastOwners) send(ws, relay.lastOwners); // lane browser-resume C: whose each tab is (the tab row's controls), replayed like the tabs record
    if (relay.lastBg) send(ws, relay.lastBg); // lane browser-windows (U0b): the tab on show is in the background (said to a late viewer too)
    if (!pushPasskey(relay)) send(ws, passkeyFor(relay, viewer)); // lane passkey-browse-yourself: the page waits for a passkey (said to a late viewer too) — acceptance r1: the CURRENT fact after every hello, null included (a phantom banner never survives a reconnect)
    // 2.369.180 (lanes H + J on one tree): a viewer that joins a relay whose upstream is ALREADY open is told so — the
    // 'upstream-open' broadcast went out before it came, and lane H's recorder taps a holder's relay before anybody
    // watches, so EVERY live view of an ephemeral browser is such a joiner. Without it the view never read itself
    // connected, and lane J's keyboard ownership (`connected` is one of its facts) never let a takeover own the keyboard.
    if (relay.upstream && relay.upstream.readyState === 1) send(ws, { type: 'status', state: 'upstream-open' });
    { const dr = dialogRecordFor(relay); if (dr) send(ws, dr); for (const x of surfaceRecordsFor(relay)) send(ws, x); } // lane browser-stuck: a late viewer sees the dialog that holds the page (lane browser-surfaces: + a kernel's noted surfaces)
    // P3: a late viewer is told what is still waiting on a confirmation
    if (keeper && typeof keeper.pendingFor === 'function') { try { for (const c of keeper.pendingFor(relay.browserKey, relay.target.profileId || null)) send(ws, c); } catch { /* optional */ } }
    broadcastViewers(relay);
    ws.on('message', (d) => onViewerMessage(relay, viewer, d));
    watchViewer(relay, viewer);
    if (relay.upstream) askDriver(relay, 'a viewer joined'); // r15380: a relay that stands may stand on a driver that was replaced
    await relay.ensureUpstream();
  }

  /**
   * BROWSE YOURSELF (B-6ae8): a viewer of the user's OWN browsing window. The keeper names the target (the holder must
   * exist on a live browser — a view never starts one: `browser_stopped` / `not_browsing`, and the window offers Browse
   * again), ONE relay per holder (`human:<key>`), the same hello / replays / fit / receipts as any live view; then the
   * keeper decides whether THIS window takes his tab's controls (PURE humanAttachVerdict: the window his last press opened
   * — its `fresh` token — claims them; another live window of his keeps them; else this one takes them).
   */
  async function attachHumanViewer(ws, { key, fresh = '', bearer = false, page = null }) {
    if (!keeper || typeof keeper.humanTargetFor !== 'function') return refuse(ws, 'unavailable', 'browsing a profile yourself is not available on this server');
    const target = keeper.humanTargetFor(key);
    if (!target || !target.ok) return refuse(ws, (target && target.code) || 'not-found', (target && target.error) || 'not a browsing window of yours', target && target.state ? { browserState: String(target.state) } : {});
    const rk = 'human:' + target.key;
    let relay = relays.get(rk);
    if (!relay) { relay = createRelay(rk, null, target); relays.set(rk, relay); }
    const viewer = { id: nextViewerId++, ws, maxFps: S.MAX_FPS_DEFAULT, lastFrameAt: 0, sent: 0, dropped: 0, since: now(), sentSeq: 0, trailTimer: null, watch: null, watchSeq: 0, bearer: !!bearer, page, person: true }; // B-b56d: law 2 reads its handshake; `person`: a window of the person's own (the cure: only these are counted)
    relay.viewers.set(viewer.id, viewer);
    armBg(relay); // lane browser-windows (U0b): a view of a tab that paints nothing is never silent
    noteViewers(relay);
    send(ws, { ...S.hello({ viewers: relay.viewers.size, target, mode: relay.mode, holder: relay.holder, platform }), you: viewer.id, mine: relay.holder === viewer.id, since: relay.modeSince || 0, human: true });
    for (const t of S.REPLAYED_TYPES) if (relay.last[t]) send(ws, relay.last[t]);
    if (relay.lastFrame) { sendFrame(ws, relay.lastFrame); viewer.lastFrameAt = now(); viewer.sent++; viewer.sentSeq = relay.frameSeq; }
    if (relay.viewport) send(ws, relay.viewport);
    if (relay.lastFit) send(ws, relay.lastFit);
    if (relay.lastOwners) send(ws, relay.lastOwners); // lane browser-resume C: his window's tab row
    if (relay.lastBg) send(ws, relay.lastBg); // lane browser-windows (U0b)
    { const pr = promptNow(relay); if (pr) { relay.prDigest = promptDigestOf(pr); send(ws, pr); } } // B-37a1: the person's window's prompt fact, the CURRENT one after every hello (null included)
    if (!pushPasskey(relay)) send(ws, passkeyFor(relay, viewer)); // lane passkey-browse-yourself: his page waits for a passkey — acceptance r1: the CURRENT fact, null included
    if (relay.upstream && relay.upstream.readyState === 1) send(ws, { type: 'status', state: 'upstream-open' });
    broadcastViewers(relay);
    ws.on('message', (d) => onViewerMessage(relay, viewer, d));
    watchViewer(relay, viewer);
    let a = null;
    try { a = keeper.humanAttach({ key: target.key, viewerId: viewer.id, token: fresh || null }); } catch (e) { a = { ok: false, error: String(e && e.message) }; }
    if (a && a.ok && !a.take) send(ws, { type: 'mode', mode: relay.mode, holder: relay.holder, mine: false, since: relay.modeSince || 0, cause: 'elsewhere', url: null, human: true }); // "You're browsing this in another window" + Continue here
    if (relay.upstream) askDriver(relay, 'a viewer joined'); // r15380
    await relay.ensureUpstream();
  }

  /** Row B-98ea unit 2b (主开发 r8725 (1)): A's OWN WATCH of a linked VibeSpace's holder — a relay of a third kind, keyed by the
   *  holder and the profile (`holder:<key>|<profile>`; two holders of one profile are two relays), whose witness is the keeper's
   *  lease of that key (holderLive); a view starts nothing and attaches nothing (streamPortFor never starts a browser). WATCH ONLY:
   *  no input, no takeover, no answer, no fit (2c builds the takeover and the hand-back on this same gated socket). */
  async function attachHolderViewer(ws, { key, profileId, page = null }) {
    if (!keeper || typeof keeper.holderTargetFor !== 'function') return refuse(ws, 'unavailable', 'watching a linked VibeSpace\'s use of a profile is not available on this server');
    let target = null;
    try { target = keeper.holderTargetFor(key, profileId); } catch (e) { target = { ok: false, code: 'internal', error: String((e && e.message) || e) }; }
    if (!target || !target.ok) return refuse(ws, (target && target.code) || 'not-found', (target && target.error) || 'not a linked holder of a profile here');
    const rk = relayKeyFor(null, target);
    let relay = relays.get(rk);
    if (!relay) { relay = createRelay(rk, null, target); relays.set(rk, relay); }
    const viewer = { id: nextViewerId++, ws, maxFps: S.MAX_FPS_DEFAULT, lastFrameAt: 0, sent: 0, dropped: 0, since: now(), sentSeq: 0, trailTimer: null, watch: null, watchSeq: 0, bearer: false, page, owner: true };
    relay.viewers.set(viewer.id, viewer);
    armBg(relay);
    noteViewers(relay);
    send(ws, { ...S.hello({ viewers: relay.viewers.size, target, mode: relay.mode, holder: relay.holder, platform }), you: viewer.id, mine: false, since: relay.modeSince || 0, linked: true });
    for (const t of S.REPLAYED_TYPES) if (relay.last[t]) send(ws, relay.last[t]);
    if (relay.lastFrame) { sendFrame(ws, relay.lastFrame); viewer.lastFrameAt = now(); viewer.sent++; viewer.sentSeq = relay.frameSeq; }
    if (relay.viewport) send(ws, relay.viewport);
    if (relay.lastOwners) send(ws, relay.lastOwners);
    if (relay.lastBg) send(ws, relay.lastBg);
    if (relay.upstream && relay.upstream.readyState === 1) send(ws, { type: 'status', state: 'upstream-open' });
    broadcastViewers(relay);
    ws.on('message', (d) => onViewerMessage(relay, viewer, d));
    watchViewer(relay, viewer);
    if (relay.upstream) askDriver(relay, 'a viewer joined'); // r15380
    await relay.ensureUpstream();
  }

  /** ONE upstream per (session, target): an attachment by its profile, a HELPER by its child key — the live view's
   *  `child` target (lane P, by handle) and the recorder's `~child:` tap (lane H naive study 2 finding 4, `child: true` +
   *  its browserKey) name the SAME browser and share ONE relay — the session's own browser otherwise. */
  function relayKeyFor(sessionId, target) { if (target.holder) return `holder:${target.holderKey}|${target.profileId}`; if (target.kind === 'human') return 'human:' + target.key; return `${sessionId}|${target.kind === 'attachment' ? target.profileId : target.kind === 'child' ? 'child:' + target.handle : target.child ? 'child:' + target.browserKey : 'ephemeral'}`; }
  /** MULTIVIEW B-325a: the keeper releases no browser somebody is watching — tell it how many watch this pair. */
  function noteViewers(relay) { try { keeper?.noteViewers?.(relay.browserKey, relay.target.profileId || null, relay.viewers.size, [...relay.viewers.values()].filter((v) => !credentialView(v)).length /* row B-a64a (r9250 (4)): + the PERSON's own viewers apart */); } catch { /* optional */ } if (isHuman(relay)) tellPersonWindows(relayProfileId(relay)); }
  /** B-b56d (the owner's ruling B, law 6): the person's own windows of a browser, counted over every relay of theirs on it — the watch
   *  hooks a sign-in on the person's browsing only while one is open */
  function tellPersonWindows(pid) {
    if (!pid || !dialogs || typeof dialogs.personWindows !== 'function') return;
    let n = 0; for (const r of relays.values()) if (isHuman(r) && relayProfileId(r) === pid) for (const v of r.viewers.values()) if (v.person) n++; // the cure: a viewer that came by another road is never counted
    try { dialogs.personWindows(pid, n); } catch { /* the watch says why in its own journal */ }
  }
  function createRelay(key, sessionId, target) {
    const f = sessionFacts(sessionId) || {};
    // MULTIVIEW §4: a HELPER's relay is keyed on ITS handle (its takeover pauses
    // the helper, never the parent) and answers under ITS OWN pairs
    const child = target.kind === 'child';
    let childPairs = null;
    if (child && keeper && typeof keeper.pairsForKey === 'function') { try { childPairs = keeper.pairsForKey(target.handle); } catch { childPairs = null; } }
    const relay = {
      // a HELPER's relay is keyed and answered under ITS key and pairs (the session's are its parent's): lane P's view
      // target by handle (pairs from the keeper), lane H's tap target (its own browserKey + pairs on the target)
      key, sessionId, target, browserKey: child ? target.handle : target.kind === 'human' ? target.key : (target.browserKey || f.browserKey || null), envPairs: child ? childPairs : target.kind === 'human' ? null : (target.envPairs || f.envPairs || null), viewers: new Map(), upstream: null, connecting: null, last: {}, lastRaw: {}, // r4339 follow: lastRaw = the url / tabs records as the driver sent them, for lastUrlOf alone (never sent: the viewport lookup finds the page by its own address) lastFrame: null,
      // P5 (§4.5): server-side TAPS — the action-trace recorder listens to the
      // same upstream (every record, frames included) and keeps the relay
      // alive with no viewer at a low fps; a tap never drives, never counts
      // as a viewer, and is told `tap-end` when the relay ends.
      taps: new Set(),
      paused: false, resumePoll: null, mode: 'watch', holder: null, modeSince: 0, lastInputNoteAt: 0, upstreamMaxFps: null, port: null,
      // lane J (inc-muhgv0fb-9i4u): the picture's own size (off each frame's JPEG) and the page's own viewport reading
      picture: null, viewport: null, activeTab: '', activeUrl: '', activeTarget: null, vp: { busy: false, again: null, warned: false }, // verify r2: activeTarget = the active tab's CDP targetId off the `tabs` record (0.38.1 names it) — what a takeover credit is bound to
      anchor: null, // verify r3: the tab the takeover BEGAN on (PURE S.takeoverAnchorStep) — a switch while the user drives is refused here, never followed
      // row B-1202 (主开发 r7635): the tab the CLI last reported as the agent's (`tab new` / `tab <id>` / `window new`), judged ONCE a report
      // against the stream's own active row; the tab a person chose by a chip while driving (it stands until the browser is given back);
      // the hub's move in flight (`followTo`, its moment) — the old tab's frames are held until the stream names the new one
      agentTab: null, agentTabFresh: false, personTab: null, following: null, followTo: null, followAt: 0,
      // row B-b134: the move a person's opening or press asked for ({tab, say, out, ran, timer}), how many of its verbs are out, a verb that
      // ran and whose tab the stream has not named yet, the presses of Take over that wait ({id, look, here, moved, miss}); the request
      // whose page an opening did not reach before a press came; the last picture before the hub's last move and the tab it went to (no
      // input before a newer one was shown); when the last input handed to the stream is done there; how many tab acts of the person who
      // drives are out; the bound of a report that waits for a button they hold
      toTab: null, tabOut: 0, landing: null, presses: [], missed: null, tabSeq: -1, movedTab: null, landAt: 0, tabActs: 0, heldTimer: null, owed: null,
      // lane S4: frame sequence (the trailing gate), the panes (fit), the navigation clock (the fresh frame)
      frameSeq: 0, firstFrameAt: 0, fits: new Map(), fitTimer: null, fitBusy: false, fitAgain: null, fitForce: false, fitCheck: null, lastFit: null, fitWarned: false,
      navAt: 0, lastUpFrameAt: 0, freshTimer: null, freshBusy: false, lastRefreshAt: 0, lastUrl: '', ordSeq: 0, // ordSeq: the position of every ordered upstream record (verify r1: two viewport sets in flight are judged by the daemon's ORDER)
      stats: { frames: 0, dropped: 0, ordered: 0, trailed: 0, fresh: 0, own: 0, textActs: 0, textChunks: 0, copies: 0, copiesDropped: 0 }, lastLiveCheck: now(), since: now(),
      // lane live-input: the holder's input pipeline (ONE order: every record and every chunk of a text act, a window of
      // credits on a mediated lease), the claimed pane, and the copy watch armed while somebody drives
      btnDown: new Set(), btnDownAt: 0, fitHeld: null, fitHoldTimer: null, fitHeldSaid: false, // builder r2: the driver's buttons held down (a fit waits for their release)
      inq: [], inflight: 0, fitClaim: null, copyWatch: null, lastCopy: null, copyArm: null, // copyArm: the holder's last copy GESTURE the bridge forwarded (verify: a copy leaves the server only on it — single-use)
      cmds: new Map(), // r6 A-F8: the last CMD_MEMORY `command` records by id (a confirmation's target = its paired command's params)
      // r15380: another driver may serve this session — the asks (one in flight, the moment of the last, a stated fact waiting for the gap),
      // the stream being opened beside this one, the tab found gone / not listed and how many asks it still has; `moved` = a move whose new
      // stream has not named its tab yet; `moves` tells a read begun before a move; `flying` = the acts written and not answered yet
      // r15416: `movedSeq` = the last picture before the move (unseenBy); `upAt` = when the present stream opened, `cmdAt` = the last command it mirrored (noteAgentVerb)
      driver: { asking: false, askedAt: 0, timer: null, next: null, gone: null, far: null, farTimer: null, mute: null, muteTimer: null, unnamed: false }, moved: null, moves: 0, movedSeq: 0, upAt: 0, cmdAt: 0, flying: new Set(),
      acts: null, actSeq: 0, actTimer: null, // BROWSE YOURSELF: the user's input → ACTS on the taps (humanActStep's state, the synthetic ids, the burst flush)
      bg: { state: null, targetId: null, since: 0, checkedAt: 0, busy: false, pollTimer: null, pollBusy: false, polled: false }, bgTimer: null, lastBg: null, // lane browser-windows (U0b): the tab on show paints nothing (a background tab of its window) — said + polled
      lastOwners: null, ownersWas: null, ownersTimer: null, ownersBusy: false, ownersAgain: false, // lane browser-resume C: the tab row's `tab-owners` (judged by the keeper after a `tabs` record, debounced)
    };
    // P3: the keeper may already say somebody drives (an HTTP takeover, a
    // sibling relay that ended) — mirror it rather than assume Watch.
    if (target.kind === 'human') { try { const st = keeper && typeof keeper.humanInputState === 'function' ? keeper.humanInputState(target.key) : null; if (st && st.input === 'user') { relay.mode = 'takeover'; relay.holder = st.takenBy ? st.takenBy.viewerId : null; relay.modeSince = st.takenAt || 0; } } catch { /* optional */ } } // BROWSE YOURSELF: his tab — never an anchor
    else if (keeper && typeof keeper.inputStateFor === 'function') { try { const st = keeper.inputStateFor(relay.browserKey, target.profileId || null); if (st && st.input === 'user') { relay.mode = 'takeover'; relay.holder = st.takenBy ? st.takenBy.viewerId : null; relay.modeSince = st.takenAt || 0; relay.anchor = S.takeoverAnchor(null, now()); } } catch { /* optional */ } } // verify r3: a takeover already on when the relay is born anchors to the first tab the stream names
    relay.ensureUpstream = () => {
      if (relay.upstream) return Promise.resolve();
      if (relay.connecting) return relay.connecting;
      relay.connecting = connectUpstream(relay).catch((e) => { log.warn?.(`[browser-live] ${key}: upstream connect failed — ${e && e.message}`); broadcast(relay, { type: 'status', state: 'error', code: 'internal', error: String(e && e.message) }); }).finally(() => { relay.connecting = null; });
      return relay.connecting;
    };
    return relay;
  }

  async function connectUpstream(relay) {
    broadcast(relay, { type: 'status', state: 'connecting', target: relay.target.kind, profileId: relay.target.profileId || null });
    if (!keeper) { broadcast(relay, { type: 'status', state: 'error', code: 'unavailable', error: 'browser profiles are not available on this server' }); return endRelay(relay, 1011); }
    const r = await keeper.streamPortFor(relay.target);
    if (!relay.viewers.size && !relay.taps.size) return endRelay(relay);           // everyone left while the port was asked for
    if (!r.ok) { broadcast(relay, { type: 'status', state: 'error', code: r.code || 'stream_unavailable', error: r.error, ...(r.unstable ? { unstable: r.unstable } : {}), ...(r.state ? { browserState: String(r.state) } : {}), ...(r.ended && typeof r.ended === 'object' ? { ended: r.ended } : {}) }); return endRelay(relay, 1011); } // lane H verify r6: an unstable verdict's kind rides (the view's words); lane P verify: `browserState` = the keeper's record state (not-started / stopped) — the view draws it hollow
    relay.port = r.port; relay.driver.askedAt = now();
    const up = dialStream(relay, r.port);
    relay.upstream = up;
    // B-1626 (its verdict's should): a reopened upstream may be another run of the browser (new target ids) — the re-ask starts over
    up.on('open', () => { if (relay.upstream !== up) return; relay.upAt = now(); relay.thawAskedFor = null; broadcast(relay, { type: 'status', state: 'upstream-open' }); pushMaxFps(relay, true); armDialogs(relay); }); // lane browser-stuck: the dialog watch is on this browser before the user looks
  }
  /** One upstream, dialled and held in the same run — r15380: it speaks only while its socket IS the relay's upstream (a relay moves to another driver's
   *  stream: the one it left, and one that has not opened yet, say nothing to anybody). */
  function dialStream(relay, port) {
    const up = new WebSocketImpl(`ws://127.0.0.1:${port}`, { headers: { Origin: S.originHeaderFor(port) }, maxPayload: MAX_PAYLOAD, handshakeTimeout: connectTimeoutMs });
    up.on('message', (d, isBinary) => { if (relay.upstream === up) onUpstream(relay, d, isBinary); });
    up.on('unexpected-response', (_req, res) => { if (relay.upstream === up) broadcast(relay, { type: 'status', state: 'error', code: 'upstream-refused', error: `the stream server answered ${res && res.statusCode}` }); try { up.terminate(); } catch { /* */ } });
    up.on('error', (e) => { log.warn?.(`[browser-live] ${relay.key}: upstream error — ${e && e.message}`); if (relay.upstream === up && up.readyState !== 1) broadcast(relay, { type: 'status', state: 'error', code: 'upstream-error', error: String(e && e.message) }); });
    up.on('close', (code) => {
      if (relay.upstream !== up) return;
      relay.upstream = null;
      stopResumePoll(relay);
      // VERIFY r1 H2: an EPHEMERAL browser's stream server closing is usually its daemon dying — the keeper judges the
      // process NOW, so its holder row leaves at once (and the viewer's 1 s reconnect is refused browser_stopped, never a CLI ask)
      if (relay.target.kind === 'ephemeral' && keeper && typeof keeper.noteStreamClosed === 'function') { try { keeper.noteStreamClosed(relay.target); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: keeper.noteStreamClosed failed — ${e && e.message}`); } }
      broadcast(relay, { type: 'status', state: 'upstream-closed', code: Number(code) || 0 });
      endRelay(relay, 1001, isHolder(relay) && !holderAlive(relay) ? HOLDER_ENDED : null);   // r8932 (5): a holder's watch whose upstream closed first says why when its holder is gone
    });
    return up;
  }

  // ── 主开发 r15380: THE DRIVER BEHIND A SESSION CAN BE ANOTHER ONE — THE RELAY MOVES ──
  // The owner's view showed an empty tab closed long ago while the agent worked on another one, and the recorder wrote no step. TWO DRIVERS
  // OF ONE SESSION CAN STAND: a call that finds the session's socket not answering takes the session's files away and starts a driver,
  // looking at nobody, so the one that stood lives on with its stream open (two first calls at once leave the same). Another version or
  // another launch view is NOT that cause: there the CLI ends the old driver before it starts the new one (connection.rs ensure_daemon,
  // read in 0.38.2; r15416). A relay asked for the port once and the recorder's tap keeps a relay for ever, so every new viewer, a takeover
  // and the recorder stood on the old driver. Now it is asked AGAIN which driver serves the session — on a FACT only, never on a clock and
  // never once an agent's command (each ask is a child process): a viewer joined, a takeover, the tab on show is gone from the browser, the
  // tab an agent's verb reported is not in the stream's own list, a verb ended of which the stream mirrored no command. THE ASK STARTS AND
  // REPLACES NOTHING (r15416 (b): keeper servingPortFor, one launch-free read — never streamPortFor, a view's opening). One ask at a time a
  // relay, driverAskGapMs apart. The same port: nothing moves, nothing is said. An ask that fails, or a stream that does not open: the
  // present upstream stays. Another port: the new stream is opened FIRST, then the relay's one upstream is swapped — viewers, taps, mode,
  // holder, claims and panes stay; what is the old stream's goes.
  /** `stated`: a fact the browser or the agent's own verb stated (a gone tab, an unlisted one, a verb not mirrored) — inside the gap it WAITS
   *  for the gap's end (once); a viewer's or a takeover's is answered by the ask just made. */
  function askDriver(relay, why, stated = false) {
    const d = relay.driver;
    if (relays.get(relay.key) !== relay || !relay.upstream || !keeper || typeof keeper.servingPortFor !== 'function' || d.asking || d.next) return; // an ask (or a move) in flight answers this fact too
    const wait = d.askedAt + driverAskGapMs - now();
    if (wait > 0) {
      if (stated && !d.timer) { d.timer = setTimeout(() => { d.timer = null; askDriver(relay, why, true); }, Math.min(wait, driverAskGapMs)); if (d.timer.unref) d.timer.unref(); }
      return;
    }
    if (d.timer) { clearTimeout(d.timer); d.timer = null; }
    d.asking = true;
    const up = relay.upstream;
    Promise.resolve().then(() => keeper.servingPortFor(relay.target)).catch(() => null).then((r) => {
      d.asking = false; d.askedAt = now();
      if (relays.get(relay.key) !== relay || relay.upstream !== up) return;
      if (!r || !r.ok) { driverUnread(relay); log.log?.(`[browser-live] ${relay.key}: which driver serves this session could not be read (${(r && r.code) || 'no answer'}; ${why}) — the view stays on the one it has`); return; }
      if (Number(r.port) === Number(relay.port)) { for (const f of driverFacts(relay)) f.left = 0; goneAnswered(relay); return; } // the same driver: the facts are answered, at this port
      moveUpstream(relay, r.port, why);
    });
  }
  /** What a relay met and asked about: the tab on show gone, a reported tab the stream does not list, a verb it mirrored nothing of. EACH IS
   *  KEYED BY THE PORT it was met on: closed there (answered «the same driver», or its tries used up), open again on any other port. */
  const driverFacts = (relay) => [relay.driver.gone, relay.driver.far, relay.driver.mute].filter(Boolean);
  const factAt = (relay, was, id) => (was && was.id === id && was.port === relay.port ? was : { id, port: relay.port, left: DRIVER_FACT_TRIES });
  /** an ask that failed answered nothing: the fact may ask again when it is met again, DRIVER_FACT_TRIES in all */
  const driverUnread = (relay) => { for (const f of driverFacts(relay)) f.left--; goneAnswered(relay); };
  /** The other driver's stream is opened beside the one in use; only when it OPENS does the relay take it. */
  function moveUpstream(relay, port, why) {
    const d = relay.driver;
    const stays = (what) => { driverUnread(relay); log.warn?.(`[browser-live] ${relay.key}: another driver serves this session on port ${port} but its stream did not open (${what}; ${why}) — the view stays on the one it has`); };
    let up = null;
    try { up = dialStream(relay, port); } catch (e) { stays((e && e.code) || 'not dialled'); return; } // its handlers speak only while it IS the relay's upstream
    d.next = up;
    up.on('open', () => {
      if (d.next !== up) return;
      d.next = null;
      if (relays.get(relay.key) !== relay || !relay.upstream) { try { up.close(1000); } catch { /* closing */ } return; }
      takeUpstream(relay, up, port, why);
    });
    up.on('close', () => { if (d.next !== up) return; d.next = null; stays('closed'); });
  }
  /** THE SWAP. An act of the person still on the old stream is failed by NAME (never sent a second time); the old stream's records, its
   *  picture, its tab and its background verdict go with it; a takeover stays with its holder and drives the new driver's tab — unless
   *  the person chose a tab by its chip: that anchor stands (the PURE step then judges the new stream's tab against it, as ever). NOTHING
   *  OF THE PERSON IS SENT TO IT BEFORE THEY SAW IT (r15416 (a), `unseenBy`). */
  function takeUpstream(relay, up, port, why) {
    const old = relay.upstream, was = relay.port, d = relay.driver, err = 'the browser stream closed';
    if (relay.lastOwners) relay.ownersWas = relay.lastOwners; // row B-b134: whose each tab is, until the new stream's list is judged (ownWatched)
    if (isHuman(relay)) flushActs(relay, true);
    stopResumePoll(relay);
    relay.upstream = up; relay.port = port; relay.moves++; relay.movedSeq = relay.frameSeq;
    failQueued(relay, 'upstream_gone', err);
    for (const settle of [...relay.flying]) settle({ ok: false, code: 'upstream_gone', error: err });
    releaseButtons(relay);
    clearBackground(relay, 'another driver serves this session', 'switch');
    Object.assign(relay.bg, { noAnswer: null, checkedAt: 0, shotOf: null });
    Object.assign(relay, { last: {}, lastRaw: {}, lastFrame: null, lastFrameOf: null, lastOwners: null, picture: null, viewport: null, firstFrameAt: 0, fitCheck: null,
      activeTab: '', activeUrl: '', activeTarget: null, lastUrl: '', navAt: 0, lastUpFrameAt: 0, since: now(), upAt: now(), cmdAt: 0, thawAskedFor: null, cmds: new Map() });
    if (relay.anchor && !relay.personTab) relay.anchor = S.takeoverAnchor(relay.following ? relay.following.want : null, now()); // (a move that is out: the tab it goes to, for no record is judged against the anchor before it ends)
    if (!relay.following && !(relay.toTab && relay.toTab.out)) relay.followTo = null; // a follow that ended on the old stream holds no picture of the new one (row B-b134: a person's move that is out goes on: its verb runs in the driver that serves the session, and the new stream names its tab)
    d.gone = null; d.far = null; d.mute = null; d.unnamed = false; if (d.muteTimer) { clearTimeout(d.muteTimer); d.muteTimer = null; }
    const m = { tabs: false, url: false, frame: null, timer: null };
    relay.moved = m;
    m.timer = setTimeout(() => settleMoved(relay, m), driverHoldMs); if (m.timer.unref) m.timer.unref();
    // r15416 (c): the taps are told BEFORE anything of the new stream — a step whose after picture is owed never takes the new driver's
    const mv = { type: 'tap-moved', why };
    for (const fn of [...relay.taps]) { try { fn(mv, null, relay); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: tap failed — ${(e && (e.code || e.name)) || 'an error'}`); } }
    if (old.readyState === 0) broadcast(relay, { type: 'status', state: 'upstream-open' }); // the first upstream had not opened yet: its own «open» will never be said
    pushMaxFps(relay, true); armDialogs(relay);
    log.log?.(`[browser-live] ${relay.key}: another driver serves this session (port ${was} → ${port}; ${why}) — the view moved to it with ${relay.viewers.size} viewer(s) and ${relay.taps.size} tap(s), mode ${relay.mode}`);
    try { old.resume(); } catch { /* closing */ }
    try { old.close(1000); } catch { /* closing */ }
  }
  /** r15416 (a) — NOTHING IS DRIVEN UNSEEN: after a move this viewer's window still shows the OLD driver's tab until a picture of the new
   *  stream went out to it (the stream's own frame, a fresh capture, a polled one — every road writes `sentSeq`). Until then their input is
   *  refused by name. No clock opens it: a tab that never paints is a tab nobody can drive. */
  const unseenBy = (relay, viewer) => relay.moves > 0 && viewer.sentSeq <= relay.movedSeq;
  /** After a move the new stream's `tabs` and `url` records reach the viewers and the taps BEFORE its first picture: a picture that comes
   *  sooner is held (the newest one), never dropped (a still page may send no second). → true: held. */
  function movedHolds(relay, cls, msg, d) {
    const m = relay.moved;
    if (cls === 'frame') { m.frame = d; if (m.tabs) settleMoved(relay, m); return true; }
    if (msg.type === 'url') m.url = true;
    if (msg.type === 'tabs' && Array.isArray(msg.tabs) && !m.tabs) { m.tabs = true; setImmediate(() => settleMoved(relay, m)); }
    return false;
  }
  /** Its tab is named (or driverHoldMs passed): a stream that sent no `url` of its own gets the active row's said (the recorder's steps
   *  carry the page's address), then the held picture, or a fresh one asked of the page when none comes. */
  function settleMoved(relay, m) {
    if (relay.moved !== m) return;
    relay.moved = null; clearTimeout(m.timer);
    if (relays.get(relay.key) !== relay) return;
    if (!m.url && relay.activeUrl) onUpstream(relay, JSON.stringify({ type: 'url', url: relay.activeUrl }), false);
    if (m.frame) onUpstream(relay, m.frame, false);
    else freshOwed(relay);
  }
  /** r15455 (1) / (2): A PICTURE IS OWED — the gate (unseenBy) is shut and the page may be still: one fresh picture, unless the stream sends its own
   *  meanwhile. No tab named yet ⇒ whose picture would be asked is not known: remembered, and asked once when a `tabs` record names one (onUpstream). */
  function freshOwed(relay) { relay.driver.unnamed = !relay.activeTarget; if (relay.activeTarget && !relay.lastFrame) { relay.navAt = now(); armFresh(relay); } }
  /** THE TAB ON SHOW IS GONE (the browser's own target list has no such tab — never a page that does not answer): nothing is said of a
   *  hang; the fact asks which driver serves the session, once a tab (again only after an ask that failed, DRIVER_FACT_TRIES in all). */
  function tabGone(relay, id) {
    const b = relay.bg, d = relay.driver;
    b.noAnswer = null;
    if (b.state) clearBackground(relay, 'that tab is gone from the browser', 'switch');
    b.checkedAt = now();
    const g = factAt(relay, d.gone, id);
    if (g !== d.gone) { d.gone = g; log.log?.(`[browser-live] ${relay.key}: the tab on show (${String(id).slice(0, 8)}) is gone from the browser — which driver serves this session is asked again`); }
    if (g.left > 0) askDriver(relay, 'the tab on show is gone', true);
  }
  /** r15416 (d): THE FACT IS ANSWERED AND THE VIEW STAYS — the present driver itself shows a tab that is gone (or its tries are used up):
   *  the viewers are told so (`tab-background` state 'gone', replayed to a late one; `own` = the hub's last picture is this tab's), until
   *  the stream names another tab or a picture comes. */
  function goneAnswered(relay) {
    const g = relay.driver.gone, b = relay.bg;
    if (!g || g.left > 0 || relay.activeTarget !== g.id || b.state === 'gone') return;
    if (b.pollTimer) { clearInterval(b.pollTimer); b.pollTimer = null; }
    Object.assign(b, { state: 'gone', targetId: g.id, since: now(), polled: false, shotOf: null, frameTimes: [] });
    relay.lastBg = JSON.stringify({ type: 'tab-background', targetId: g.id, since: b.since, state: 'gone', pollMs: 0, polled: false, own: WIN.ownPictureVerdict({ id: g.id, lastFrameOf: relay.lastFrameOf }) });
    log.log?.(`[browser-live] ${relay.key}: the tab on show (${String(g.id).slice(0, 8)}) was closed and this session's driver still names it — said on the view`);
    broadcast(relay, relay.lastBg);
  }
  /** Does the stream's own list hold this tab? A list not read yet, or one that names no target ids (an older driver), judges nothing. */
  function streamLists(relay, id) {
    let ids = [];
    try { const t = relay.lastRaw.tabs ? JSON.parse(relay.lastRaw.tabs) : null; ids = t && Array.isArray(t.tabs) ? t.tabs.map((x) => String((x && x.targetId) || '').toUpperCase()).filter(Boolean) : []; } catch { ids = []; }
    return !ids.length || ids.includes(id);
  }
  /** A tab an agent's verb reported that the stream does not list: read again driverListMs later (the stream's own record of that verb has
   *  come by then) — still not there ⇒ the fact asks, once a tab. */
  function noteFarTab(relay, id) {
    const d = relay.driver;
    if (d.farTimer) { clearTimeout(d.farTimer); d.farTimer = null; }
    if (!relay.upstream || streamLists(relay, id)) return;
    d.far = factAt(relay, d.far, id);
    if (d.far.left <= 0) return;
    d.farTimer = setTimeout(() => {
      d.farTimer = null;
      if (relays.get(relay.key) !== relay || !d.far || d.far.id !== id) return;
      if (streamLists(relay, id)) d.far = null; else askDriver(relay, `the agent works in tab ${id.slice(0, 8)}, which this stream does not list`, true);
    }, driverListMs);
    if (d.farTimer.unref) d.farTimer.unref();
  }
  /** r15413 (i): A VERB OF THE AGENT's ENDED (the audit road tells it, `since` = the hub's own instant its /resolve answered). A driver
   *  mirrors every command it runs on its stream as it begins; a stream open since before the verb that mirrored NO command since is another
   *  driver's (judged driverListMs later: a loaded machine's records are late). Asked ONCE a relay: answered «the same driver», the fact is
   *  closed until a command is mirrored again (onUpstream) or the relay moves — never an ask a command. → how many relays it concerns. */
  function noteAgentVerb({ sessionId = null, browserKey = null, profileId = null, since = 0 } = {}) {
    const at = Number(since) || 0;
    if (!(at > 0) || (!browserKey && !sessionId)) return 0;
    let n = 0;
    for (const r of relays.values()) {
      if (isHuman(r) || (browserKey ? r.browserKey !== browserKey : r.sessionId !== sessionId) || (profileId && relayProfileId(r) !== profileId)) continue;
      n++;
      const d = r.driver, mirrored = () => r.cmdAt >= at;
      if (d.muteTimer || !r.upstream || !r.upAt || r.upAt >= at || mirrored()) continue;
      const f = factAt(r, d.mute, 'mute');
      if (f.left <= 0) continue;
      d.muteTimer = setTimeout(() => {
        d.muteTimer = null;
        if (relays.get(r.key) !== r || !r.upstream || mirrored()) return;
        d.mute = f; askDriver(r, 'a command of the agent ended and this stream mirrored none', true);
      }, driverListMs);
      if (d.muteTimer.unref) d.muteTimer.unref();
    }
    return n;
  }

  function onUpstream(relay, d, isBinary) {
    const t = now();
    if (t - relay.lastLiveCheck > LIVE_CHECK_MS) {
      relay.lastLiveCheck = t;
      // row B-98ea unit 2b: a holder's watch lives while the keeper holds that holder's lease on that profile (no session of this VibeSpace)
      if (isHolder(relay)) { if (!holderAlive(relay)) { endRelay(relay, 1001, HOLDER_ENDED); return; } }
      else if (!isHuman(relay) && !activeSessions.has?.(relay.sessionId)) { closeForSession(relay.sessionId, 'the session ended'); return; } // BROWSE YOURSELF: his window has no session
    }
    if (isBinary) { for (const v of relay.viewers.values()) send(v.ws, d); applyBackpressure(relay); return; }
    const text = typeof d === 'string' ? d : d.toString();
    let msg = null; try { msg = JSON.parse(text); } catch { return; }
    const cls = S.classifyUpstream(msg);
    if (cls === 'invalid') return;
    if (S.privateUpstream(msg)) return; // lane J: the daemon's own cdp_url pair (the viewport read asks it) — the raw CDP endpoint never reaches a viewer or a tap
    if (relay.moved && movedHolds(relay, cls, msg, d)) return; // r15380: after a move the new driver's tab is named before its first picture
    if (cls !== 'frame') relay.ordSeq++;
    if (msg.type === 'command') { relay.cmdAt = t; relay.driver.mute = null; } // r15413 (i): this stream mirrors a command — its driver serves the session, a later silence is a new fact
    if (cls !== 'frame' && noteViewportCommand(relay, msg, t)) return; // lane S4: the mirror of OUR `set viewport` (+ its launch pair) — never a viewer's "running", never a tap's
    notePicture(relay, msg, cls);
    if (relay.driver.unnamed) { if (cls === 'frame') relay.driver.unnamed = false; else if (relay.activeTarget) freshOwed(relay); } // r15455 (1): the hold ended with no tab named — named now (or the stream's own picture came)
    if (cls === 'frame') { relay.frameSeq++; relay.lastUpFrameAt = t; if (!relay.firstFrameAt) relay.firstFrameAt = t; if (relay.bg.state) { const b = relay.bg; b.frameTimes = [...(b.frameTimes || []), t].slice(-16); recheckBackground(relay); } } // lane browser-windows: a frame while a background verdict stands is RE-ASKED (a hidden tab can still send a stray frame — the heavy leg's popup); verify r1 ④: the frame instants are kept — a tab that PAINTS clears it whatever the page says
    else if (msg.type === 'url') noteNavigation(relay, typeof msg.url === 'string' ? msg.url : '');
    // row B-0e4a (主开发 r4319, L2): the relay's own picture state above keeps the page's own address (the viewport read finds the
    // tab by it); what LEAVES the relay — the recorder's taps, the keeper's notes (the lease's last url, the kept tabs), the replay
    // store, the viewers — leaves through the ONE door (a frame's pictures pass the one send's door below)
    // 主开发 r4421 (2): a DRIVER's picture frame is scanned on its HEAD only — every field but its pixels (base64: never a '#') —
    // so a frame record that carried an address beside its pixels still sends no mark; the hub's own two frame builders (the
    // fresh picture, the polled tab's) write only {type, data, metadata of numbers}
    const outText = cls === 'frame' ? frameOut(text, msg) : TBS.markOutText(text);
    const outMsg = outText === text ? msg : JSON.parse(outText);
    // P5: every tap sees every record (a tap that throws never breaks the fan-out)
    for (const fn of relay.taps) { try { fn(outMsg, outText, relay); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: tap failed — ${e && e.message}`); } }
    if (cls !== 'frame') onOrderedForKeeper(relay, outMsg);
    if (cls === 'frame') {
      if (followHolds(relay)) { relay.stats.followHeld = (relay.stats.followHeld || 0) + 1; return; } // row B-1202 (4): the first frame after a move is the new tab's — never the old one's as now
      relay.lastFrame = outText; relay.lastFrameOf = relay.activeTarget || null; relay.stats.frames++;   // r178: the tab this picture shows
      fanOutFrame(relay, outText, t);
    } else {
      relay.stats.ordered++;
      if (S.REPLAYED_TYPES.includes(msg.type)) { relay.last[msg.type] = outText; if (msg.type === 'url' || msg.type === 'tabs') relay.lastRaw[msg.type] = text; }
      for (const v of relay.viewers.values()) send(v.ws, outText);
    }
    applyBackpressure(relay);
  }

  /** P3: the ordered mirror carries the facts the keeper's input side and
   *  confirmation registry need — the page the user is on, a pending
   *  `confirmation_required`, and the `confirm`/`deny` that resolves one. */
  function onOrderedForKeeper(relay, msg) {
    if (!keeper) return;
    const pid = relay.target.profileId || null;
    try {
      if (msg.type === 'url' && typeof msg.url === 'string' && typeof keeper.noteUserUrl === 'function') keeper.noteUserUrl(relay.browserKey, pid, msg.url);
      if (msg.type === 'tabs' && Array.isArray(msg.tabs) && typeof keeper.noteUserUrl === 'function') { const act = msg.tabs.find((x) => x && x.active && typeof x.url === 'string'); if (act) keeper.noteUserUrl(relay.browserKey, pid, act.url); }
      // lane browser-resume (§3.9): a conversation's OWN browser's live tab list (never a helper's — D6) — what its kept
      // entry gives back after the browser stops (the recorder's tap rides this relay too, so a traced browser has it with no viewer)
      if (msg.type === 'tabs' && Array.isArray(msg.tabs) && relay.target && relay.target.kind === 'ephemeral' && !relay.target.child && typeof keeper.noteTabs === 'function') keeper.noteTabs({ ...relay.target, browserKey: relay.browserKey }, msg.tabs);
      // lane browser-resume C (§3.9, ruling 3): whose each tab is — the tab row draws its controls from the keeper's answer
      if (msg.type === 'tabs' && Array.isArray(msg.tabs)) { relay.titleTries = 0; scheduleOwners(relay); } // accept-fixes-strip F7: a new tabs record re-arms the title re-ask
      // r6 A-F8: the `command` records are remembered by id (bounded) — a confirmation's TARGET is its paired command's params
      if (msg.type === 'command' && msg.id != null) { relay.cmds.set(String(msg.id), msg); if (relay.cmds.size > CMD_MEMORY) relay.cmds.delete(relay.cmds.keys().next().value); }
      const conf = T.confirmationFromUpstream(msg, now(), { command: msg.id != null ? relay.cmds.get(String(msg.id)) || null : null });
      if (conf) {
        const view = typeof keeper.notePending === 'function' ? keeper.notePending({ browserKey: relay.browserKey, profileId: pid, sessionId: relay.sessionId, confirmation: conf }) : T.confirmationView(conf, now());
        if (!unsubConfirm && view && !view.conflict) broadcast(relay, view); // first write wins here too: a conflict never repaints a card
        return;
      }
      const done = T.confirmationResolvedFromUpstream(msg);
      if (done) {
        if (typeof keeper.resolvePending === 'function') keeper.resolvePending({ browserKey: relay.browserKey, profileId: pid, id: done.id, decision: done.decision });
        if (!unsubConfirm) broadcast(relay, { type: 'confirmation-resolved', id: done.id, decision: done.decision });
      }
    } catch (e) { log.warn?.(`[browser-live] ${relay.key}: keeper note failed — ${e && e.message}`); }
  }
  /** P3: the keeper's (or the relay-local) answer becomes the relay's mode —
   *  ONE `mode` record per viewer (`mine` differs), the badge's words. */
  function applyInputState(relay, state, cause, extra = {}) {
    const user = !!(state && state.input === 'user');
    const began = user && relay.mode !== 'takeover';
    // verify r3: a takeover is ANCHORED to the tab it begins on (a pass keeps it — the same takeover goes on); a handback drops it
    // BROWSE YOURSELF (B-6ae8): never on the user's own browsing window — every tab change there is his (a login popup, a
    // link opened in a new tab; measured on 0.38.1: his pinned session lists a popup at once and `tab <id>` follows it)
    if (user && relay.mode !== 'takeover' && !isHuman(relay)) relay.anchor = S.takeoverAnchor(followHolds(relay) ? relay.followTo : relay.following ? relay.following.want : relay.activeTarget, now()); // row B-b134: + a verb of the hub is out, or a follow still waits to begin (a takeover begun by another door): the tab it goes to
    else if (!user || isHuman(relay)) relay.anchor = null;
    if (!user) { relay.personTab = null; relay.owed = null; } // row B-1202: a person's tab choice ends with the takeover; row B-b134: so does a tab that was still owed
    relay.mode = user ? 'takeover' : 'watch';
    relay.holder = user && state.takenBy ? state.takenBy.viewerId : null;
    if (user && relay.viewers.has(relay.holder)) armCopyWatch(relay); else disarmCopyWatch(relay); // lane live-input: copy out while a viewer of THIS relay drives (a sibling conversation's mirror has nobody to hand a copy to)
    relay.modeSince = user ? (state.takenAt || now()) : (state && state.handedBackAt) || now();
    const more = { ...(extra && extra.interrupted ? { interrupted: extra.interrupted } : {}), ...(extra && Array.isArray(extra.rerun) ? { rerun: extra.rerun.slice(0, 20) } : {}) };
    const wakes = relay.mode === 'takeover' ? wakesOf(relay) : 0; // r6 A-F9: what the Hand back button says it will wake
    for (const v of relay.viewers.values()) send(v.ws, { type: 'mode', mode: relay.mode, holder: relay.holder, mine: relay.holder === v.id, since: relay.modeSince, cause: cause || null, url: (state && state.url) || null, wakes, ...more });
    if (!user) { releaseButtons(relay); relay.fitHeldSaid = false; } // builder r2: nobody drives ⇒ no button is held for the page (and the next takeover says its held size once again)
    // lane S4: the holder's pane rules while somebody drives. builder r2: AT ONCE (no 250 ms debounce) — a mode change is one
    // discrete act, and the resize then lands while the hand is still on the Take over button, not under its first press
    if (relay.fits.size) scheduleFit(relay, 'mode', { delay: 0 });
    noteXSeats(relay); // lane browser-x-in-window: the X picture's input side follows the takeover at once
    if (began) askDriver(relay, 'a takeover'); // r15380
    if (user) cardFollows(relay); // row B-b134: the ask's card names the page the person drives, or none
  }
  function lastUrlOf(relay) {
    // r4339 follow: the RAW copy (the replay store holds the masked record) — this fallback feeds the viewport lookup by address
    try { const u = relay.lastRaw.url ? JSON.parse(relay.lastRaw.url) : null; if (u && typeof u.url === 'string') return u.url; } catch { /* */ }
    try { const t = relay.lastRaw.tabs ? JSON.parse(relay.lastRaw.tabs) : null; const act = t && Array.isArray(t.tabs) ? t.tabs.find((x) => x && x.active) : null; if (act && typeof act.url === 'string') return act.url; } catch { /* */ }
    return '';
  }
  /** Take over / hand back — through the keeper when it has the P3 surface,
   *  else relay-local (a stub keeper in the heavy suite). Never throws. */
  /** verify r7 (S2): is a viewer's socket live on ANY relay. A sibling conversation's holder (a browser taken WITH a
   *  primary takeover, or driven from its own view) sits on ANOTHER relay by construction, so a per-relay `viewers.has`
   *  read every such holder as gone and a second view RE-SEIZED a lease of a browser somebody was driving — two holders,
   *  both inputs forwarded to one Chrome, the handback from one view leaving the other's lease paused. Viewer ids are
   *  minted from one counter, so the answer is exact. */
  function viewerAlive(id) { if (id === null || id === undefined) return false; for (const r of relays.values()) if (r.viewers.has(id)) return true; return false; }
  function takeoverFor(relay, viewer) {
    const holderAlive = relay.holder !== null && viewerAlive(relay.holder);
    // BROWSE YOURSELF (B-6ae8): his own tab — the keeper's human verbs (one of HIS windows holds it; no agent is paused)
    if (isHuman(relay)) {
      if (!keeper || typeof keeper.humanTake !== 'function') return { ok: false, code: 'unavailable', error: 'not available' };
      const r = keeper.humanTake({ key: relay.target.key, viewerId: viewer.id, holderAlive });
      if (r.ok && r.already) send(viewer.ws, { type: 'mode', mode: relay.mode, holder: relay.holder, mine: true, since: relay.modeSince, cause: 'takeover', url: null, human: true });
      return r;
    }
    // row B-1202 (3): a DEAD tab is never handed to a person to drive. The tab on show that does not answer: while a live tab of the
    // agent stands (the tab the CLI reported), the view moves there first and the press is asked again; with none, refused by name
    { const tv = S.takeoverTabVerdict({ active: relay.activeTarget, bg: relay.bg, agentTab: relay.agentTab, canMove: followableOf(relay) });
      if (tv.follow) { relay.agentTabFresh = true; judgeFollow(relay, 'a takeover asked on a tab that does not answer'); }
      // r8117 (1): «moving» ONLY where a move truly started (or is in flight) — a viewer pressing while another drives a tab chosen by its
      // chip moves nothing: that press is judged by what stands (held by the one who drives; with nobody driving, never a dead tab handed)
      if (tv.code === 'tab_moving' && relay.following) return { ok: false, code: 'tab_moving', error: 'the agent\'s tab here does not answer — the view moves to the tab it works in; take over again in a moment' };
      if (tv.code === 'tab_moving' && !holderAlive) return { ok: false, code: 'tab_unresponsive', error: 'the agent\'s tab does not answer — there is nothing to take over until it answers' };
      if (tv.code === 'tab_unresponsive') return { ok: false, code: 'tab_unresponsive', error: 'the agent\'s tab does not answer — there is nothing to take over until it answers' }; }
    if (keeper && typeof keeper.takeover === 'function') {
      const r = keeper.takeover({ browserKey: relay.browserKey, profileId: relay.target.profileId || null, viewerId: viewer.id, sessionId: relay.sessionId, holderAlive, viewerAlive });
      if (r.ok && !unsubInput) applyInputState(relay, r.state, 'takeover');
      if (r.ok && r.already) send(viewer.ws, { type: 'mode', mode: relay.mode, holder: relay.holder, mine: true, since: relay.modeSince, cause: 'takeover', url: null });
      return r;
    }
    const d = T.decideTakeover({ state: relay.mode === 'takeover' ? { input: 'user', takenAt: relay.modeSince, takenBy: { viewerId: relay.holder, at: relay.modeSince } } : null, viewerId: viewer.id, now: now(), holderAlive });
    if (d.ok) applyInputState(relay, d.state, 'takeover');
    return d;
  }
  /** The stream's own row of a tab ({title, url}), or null. */
  function rowOf(relay, id) { try { return (JSON.parse(relay.lastRaw.tabs || '{}').tabs || []).find((x) => String((x && x.targetId) || '').toUpperCase() === id) || null; } catch { return null; } }
  /** A takeover begun (or refused) for one viewer, and its answer. → it begun, or theirs already */
  function beginTakeover(relay, viewer, { chose = false, looked = false } = {}) {
    const r = takeoverFor(relay, viewer);
    if (r.ok) endWatchAtPress(relay, viewer); // lane browser-windows (U3): a takeover drives the tab on show (r15858 (e): a refused press ends no watch)
    // row B-b134: the tab a request named, or the person chose, stands until the browser is given back (a report of the agent that came
    // meanwhile moves nothing under them); a tab they were watching is the agent's current one now — told to it at the handback
    if (r.ok && chose) relay.personTab = onShow(relay);
    if (r.ok && looked && keeper && typeof keeper.noteViewSwitch === 'function') { try { keeper.noteViewSwitch(relay.browserKey, relay.target.profileId || null, rowOf(relay, onShow(relay))); } catch { /* optional */ } }
    if (r.ok && unseenTab(relay, viewer)) pictureOwed(relay);
    if (r.ok) scheduleViewport(relay, 'takeover'); // lane J: the page is re-read the moment input starts to matter (a window resized in the same proportions keeps its picture size)
    else askDriver(relay, 'a takeover asked'); // r15380: a press the tab on show refused may be a press on a replaced driver's tab
    if (!r.ok) send(viewer.ws, { type: 'refused', verb: 'takeover', code: r.code || 'held', error: r.error || 'refused', holder: r.holder ? r.holder.viewerId : relay.holder, mode: relay.mode });
    else send(viewer.ws, { type: 'mode-ack', ok: true, mode: relay.mode, mine: relay.holder === viewer.id, already: !!r.already });
    return !!r.ok;
  }
  /** r6 A-F9: the billed turns an explicit Hand back from this relay would start (the keeper's count; 1 without one). */
  function wakesOf(relay) {
    if (keeper && typeof keeper.handbackWakesFor === 'function') { try { return Number(keeper.handbackWakesFor(relay.browserKey, relay.target.profileId || null)) || 0; } catch { return 1; } }
    return 1;
  }
  function handbackFor(relay, viewerId, cause, expectWakes, pressed = null) {
    const url = lastUrlOf(relay);
    const note = isHolder(relay) ? relay.handbackNote || null : null; if (isHolder(relay)) relay.handbackNote = null;   // row B-98ea unit 2c: a pressed hand-back's note, taken once
    if (isHuman(relay)) { flushActs(relay, true); return keeper && typeof keeper.humanRelease === 'function' ? keeper.humanRelease({ key: relay.target.key, viewerId, cause, url }) : { ok: false, code: 'unavailable', error: 'not available' }; } // BROWSE YOURSELF: his window lets go — he goes away (his tab kept)
    if (keeper && typeof keeper.handback === 'function') {
      const r = keeper.handback({ browserKey: relay.browserKey, profileId: relay.target.profileId || null, viewerId, cause, url, sessionId: relay.sessionId, expectWakes, pressed, ...(isHolder(relay) && note ? { note } : {}) });   // row B-98ea unit 2c: a linked holder's hand-back may carry the owner's note (kept on its record)
      if (r.ok && !unsubInput) applyInputState(relay, r.state, cause);
      return r;
    }
    const d = T.decideHandback({ state: relay.mode === 'takeover' ? { input: 'user', takenAt: relay.modeSince, takenBy: { viewerId: relay.holder, at: relay.modeSince } } : null, viewerId, cause, now: now(), url });
    if (d.ok) applyInputState(relay, d.state, cause);
    return d;
  }

  // ── lane J (inc-muhgv0fb-9i4u): the two sizes a pointer maps through ──
  /** The picture's size off every frame's JPEG and the active tab off every
   *  `tabs` record: a change of either re-reads the page's viewport. */
  function notePicture(relay, msg, cls) {
    if (cls === 'frame') {
      const sz = typeof msg.data === 'string' ? S.jpegSize(msg.data) : null;
      if (sz && (!relay.picture || relay.picture.width !== sz.width || relay.picture.height !== sz.height)) {
        const first = !relay.picture; relay.picture = sz; scheduleViewport(relay, relay.viewport ? 'picture' : 'first-frame');
        if (first) {
          // lane S4: a NEW relay's first picture says whether the size we set still holds — a browser started again (an
          // idle release, a crash) is back at its own default size, and a size we believe applied would never be set again
          const f = fitStateOf(relay); // verify r1: seeded from the keeper's note here, so a stale note is judged by this first picture too
          if (f && f.applied && FIT.fitHonored({ fit: f.applied, picture: sz }) !== 'exact') { f.applied = null; f.failed = null; persistFit(f); }
          // verify r1: the agent's choice (in memory or from the note) that is no longer ON the page — a relaunched browser at its own size — is forgotten, else the view would letterbox forever under "Agent's size"
          if (f && f.agent && f.agent.width && f.agent.height && FIT.fitHonored({ fit: f.agent, picture: sz }) === 'other') { log.log?.(`[browser-live] ${relay.key}: the agent's ${f.agent.width}×${f.agent.height} is no longer on the page (a ${sz.width}×${sz.height} picture) — forgotten`); f.agent = null; persistFit(f); }
          if (relay.fits.size) scheduleFit(relay, 'first-frame', { delay: 1600 }); // a pane reported before the first picture is fitted once the page can be read (or the picture stands in)
        }
      }
      if (relay.fitCheck) checkFit(relay);
      return;
    }
    if (msg.type === 'tabs' && Array.isArray(msg.tabs)) {
      const act = msg.tabs.find((x) => x && x.active);
      const u = act && typeof act.url === 'string' ? act.url : '';
      let came = ''; // row B-b134: the tab this record brought on show, or '' (it was there before)
      { const prevAct = relay.activeTarget; relay.activeTarget = act && act.targetId ? String(act.targetId) : null; if (relay.bg.state && relay.activeTarget !== prevAct) clearBackground(relay, 'another tab is on show', 'switch'); if (relay.activeTarget !== prevAct && relay.mode === 'takeover') cardFollows(relay); if (relay.activeTarget !== prevAct) came = onShow(relay); if (relay.activeTarget !== prevAct) xFollow(relay); } // verify r2: every `tabs` record re-says which tab the user is looking at; lane browser-windows: a background verdict is of ONE tab
      // row B-1202: a move of the hub's landed once the stream names that tab; the agent's reported tab is judged against this row (once)
      if (relay.followTo && String(relay.activeTarget || '').toUpperCase() === relay.followTo) { relay.followTo = null; landed(relay); } // row B-b134: + whoever drives, now or from here on, waits for this tab's first picture, which is asked at once
      else if (came && relay.following && came === relay.following.want) landed(relay); // …where the follow still waits for their input to land too: the agent's own switch was quicker (r16008)
      else if (came && owedTab(relay, came)) goAlong(relay); // …and where it waits its turn, or was given up
      if (relay.landing && onShow(relay) === relay.landing.tab) endLanding(relay); // row B-b134
      judgeFollow(relay, 'the stream named its tab');
      if (relay.toTab && relay.toTab.out && onShow(relay) === relay.toTab.tab) endToTab(relay, relay.toTab, { ok: true }); else judgeToTab(relay); // row B-b134
      // B-1626 (heavy test-browser-hidden-paint c: a live view on a frozen browser streamed a hidden page — 0 frames): a viewer's
      // thaw is asked when it JOINS, before its relay has read which tab it streams, so on a browser two conversations hold the
      // thaw's scope (activeTargetsFor) was empty and the view's own front stayed hidden. The moment the relay learns (or
      // changes) the tab it streams while viewers watch, it says its viewers AGAIN — the thaw then shows THAT tab (only that one).
      // (a relay that kept no viewer — a recorder's tap — and gets one again relies on the JOIN's own report: by then its tab is known)
      if (relay.activeTarget && relay.activeTarget !== relay.thawAskedFor && relay.viewers.size) { relay.thawAskedFor = relay.activeTarget; noteViewers(relay); }
      if (relay.mode === 'takeover' && relay.viewers.has(relay.holder) && relay.activeTarget && (!relay.copyWatch || relay.copyWatch.targetId !== relay.activeTarget)) armCopyWatch(relay); // lane live-input: the copy watch follows the tab on show
      if (relay.anchor && !relay.following && !followHolds(relay)) { // verify r3: …and the takeover's anchor judges it (an agent's switch while the user drives ⇒ `switched`, inputs refused tab_switched)
        const next = S.takeoverAnchorStep(relay.anchor, { activeTarget: relay.activeTarget, now: now() });
        if (next && next.switched && !relay.anchor.switched) log.log?.(`[browser-live] ${relay.key}: the browser moved to tab ${next.switched.to.slice(0, 8)} while the user drives tab ${String(next.switched.from).slice(0, 8)} — the user's input is refused (tab_switched) until they hand back and take over again`);
        relay.anchor = next;
      }
      if (act && (String(act.tabId || '') + '|' + u) !== relay.activeTab) { const first = !relay.activeTab; relay.activeTab = String(act.tabId || '') + '|' + u; relay.activeUrl = u; if (!first && relay.picture) scheduleViewport(relay, 'tab'); if (!first) noteNavigation(relay, u); }
    }
  }
  /** Ask the keeper for the page's own viewport (CDP layout metrics) — single
   *  flight, a request during a read re-runs once after it — and tell every
   *  viewer (`{type:'viewport'}`; the last good one is replayed to a late
   *  viewer). A failure is said once in the journal and to the viewers; the
   *  view then maps by the picture (frameGeometry's last rung). */
  function scheduleViewport(relay, why) {
    if (!keeper || typeof keeper.viewportFor !== 'function') return;
    if (relay.vp.busy) { relay.vp.again = why; return; }
    relay.vp.busy = true;
    const move0 = relay.moves; // r15380: a reading of the driver this relay left is never the new one's
    const activeUrl = relay.activeUrl || lastUrlOf(relay); // the ACTIVE TAB's url (the screencast's page), else the last url mirrored
    Promise.resolve().then(() => keeper.viewportFor(relay.target, { activeUrl, targetId: relay.activeTarget || null, avoid: deadTabsOf(relay) })).catch((e) => ({ ok: false, error: String(e && e.message) })).then((r) => {
      relay.vp.busy = false;
      if (relays.get(relay.key) !== relay) return;                                  // the relay ended meanwhile
      if (relay.moves !== move0) { const w = relay.vp.again; relay.vp.again = null; if (w) scheduleViewport(relay, w); return; }
      const rec = r && r.ok
        ? { type: 'viewport', ok: true, clientWidth: Number(r.clientWidth), clientHeight: Number(r.clientHeight), picture: relay.picture, why, at: now() }
        : { type: 'viewport', ok: false, error: String((r && r.error) || 'unreadable'), picture: relay.picture, why, at: now() };
      if (rec.ok) { const firstRead = !relay.viewport; relay.viewport = rec; if (firstRead && relay.fits.size) scheduleFit(relay, 'first-reading', { delay: 0 }); }
      else if (!relay.vp.warned) { relay.vp.warned = true; log.warn?.(`[browser-live] ${relay.key}: the page's viewport could not be read (${rec.error}) — the view maps by the picture`); }
      broadcast(relay, rec);
      if (relay.vp.again) { const w = relay.vp.again; relay.vp.again = null; scheduleViewport(relay, w); }
    });
  }

  // ── lane S4: THE TRAILING FRAME — the gate's refusal is never a viewer's last picture ──
  function fanOutFrame(relay, text, t) {
    for (const v of relay.viewers.values()) {
      if (v.watch) continue; // lane browser-windows (U3): a viewer watching another tab gets THAT tab's frames only
      if (S.frameGate({ maxFps: v.maxFps, lastFrameAt: v.lastFrameAt, bufferedAmount: v.ws.bufferedAmount }, t, limits)) { sendFrame(v.ws, text); v.lastFrameAt = t; v.sent++; v.sentSeq = relay.frameSeq; }
      else { v.dropped++; relay.stats.dropped++; armTrail(relay, v); }
    }
  }
  /** Hand `v` the relay's LATEST frame once its gate opens (its fps gap, or its buffer draining) — unless a newer
   *  frame reached it meanwhile. One timer per viewer; a viewer that closed / a relay that ended is never written. */
  function armTrail(relay, v) {
    if (v.trailTimer || v.sentSeq >= relay.frameSeq) return;
    const wait = S.frameGateWait({ maxFps: v.maxFps, lastFrameAt: v.lastFrameAt, bufferedAmount: v.ws.bufferedAmount }, now(), limits);
    v.trailTimer = setTimeout(() => {
      v.trailTimer = null;
      if (relays.get(relay.key) !== relay || !relay.viewers.has(v.id) || !mayShow(relay) || v.sentSeq >= relay.frameSeq || v.watch) return;
      const t = now();
      if (S.frameGate({ maxFps: v.maxFps, lastFrameAt: v.lastFrameAt, bufferedAmount: v.ws.bufferedAmount }, t, limits)) { sendFrame(v.ws, relay.lastFrame); v.lastFrameAt = t; v.sent++; v.sentSeq = relay.frameSeq; relay.stats.trailed++; }
      else armTrail(relay, v);
    }, wait === null ? RESUME_POLL_MS : Math.max(1, wait));
    if (v.trailTimer.unref) v.trailTimer.unref();
  }

  // ── lane S4: A FRESH FRAME after a navigation the stream sent no picture for ──
  function noteNavigation(relay, url) {
    if (!url || url === relay.lastUrl) { if (url) relay.lastUrl = url; return; }
    const first = !relay.lastUrl;
    relay.lastUrl = url;
    if (first) return; // the page the stream opened on is not a navigation
    relay.navAt = now();
    armFresh(relay);
  }
  function armFresh(relay) {
    if (!keeper || typeof keeper.freshFrameFor !== 'function') return;
    if (relay.freshTimer) clearTimeout(relay.freshTimer);
    relay.freshTimer = setTimeout(() => { relay.freshTimer = null; if (relay.lastUpFrameAt < relay.navAt) captureFresh(relay, 'navigation'); }, FIT.FRESH_FRAME_MS);
    if (relay.freshTimer.unref) relay.freshTimer.unref();
  }
  /** Ask the PAGE for its picture (server-side CDP) and fan it out like an upstream frame (lastFrame, the per-viewer
   *  gate + trail, the taps) — unless the stream's own frame arrived meanwhile. Never throws; one at a time. */
  function captureFresh(relay, why) {
    if (!keeper || typeof keeper.freshFrameFor !== 'function' || relay.freshBusy || relay.moved || !relay.upstream || relay.upstream.readyState !== 1) return;
    if (relay.moves && !relay.activeTarget) return; // r15416 (a), r15455 (3): after a move a picture is asked only of a tab the new stream named BY ITS ID — an address alone may be another tab's
    relay.freshBusy = true;
    const askedAt = now(), askedOf = relay.activeTarget, move0 = relay.moves; // r15380: a picture asked before a move is the old tab's
    Promise.resolve().then(() => keeper.freshFrameFor(relay.target, { activeUrl: relay.activeUrl || lastUrlOf(relay), targetId: relay.activeTarget || null, avoid: deadTabsOf(relay) })).catch((e) => ({ ok: false, error: String(e && e.message) })).then((r) => {
      relay.freshBusy = false;
      if (relays.get(relay.key) !== relay) return;
      if (relay.moves !== move0) { if (relay.lastUpFrameAt < relay.navAt) captureFresh(relay, why); return; }
      if (askedOf && relay.activeTarget && relay.activeTarget !== askedOf) { captureFresh(relay, why); return; } // row B-b134: a picture of the tab that was on show when it was asked is never handed as this one's
      if (!r || !r.ok) { log.warn?.(`[browser-live] ${relay.key}: a fresh frame could not be taken (${r && r.error}) — the view says it is waiting`); return; }
      if (followHolds(relay)) return; // row B-1202 (4): a move of the hub's is landing — the first frame after it is the new tab's
      // r15416 (a): the read falls back to another page where the tab it was asked of is not there — never taken for the tab on show after a move, or once that tab is known gone
      if ((relay.moves || (relay.driver.gone && relay.activeTarget)) && String(r.targetId || '').toUpperCase() !== String(relay.activeTarget || '').toUpperCase()) { log.log?.(`[browser-live] ${relay.key}: a fresh picture was another tab's than the one on show — not shown`); return; }
      if (why === 'navigation' && relay.lastUpFrameAt > askedAt) return; // the stream's own picture came meanwhile
      const sz = S.jpegSize(r.data);
      const rec = { type: 'frame', data: r.data, metadata: { deviceWidth: Number(r.clientWidth) || (sz && sz.width) || 0, deviceHeight: Number(r.clientHeight) || (sz && sz.height) || 0, pageScaleFactor: 1, offsetTop: 0, scrollOffsetX: 0, scrollOffsetY: 0, timestamp: now(), fresh: why } };
      const text = JSON.stringify(rec);
      const t = now();
      notePicture(relay, rec, 'frame');
      relay.frameSeq++; relay.lastUpFrameAt = t; relay.stats.fresh++;
      for (const fn of relay.taps) { try { fn(rec, text, relay); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: tap failed — ${e && e.message}`); } }
      relay.lastFrame = text; relay.lastFrameOf = relay.activeTarget || null; relay.stats.frames++;   // r178: the tab this picture shows
      fanOutFrame(relay, text, t);
    });
  }

  // ── lane S4: THE PAGE IS THE PANE'S SIZE ──
  function broadcastFit(relay, rec) {
    const text = JSON.stringify({ type: 'fit', at: now(), ...rec });
    relay.lastFit = text;
    broadcast(relay, text);
  }
  /** The page's size before our first fit: its own layout reading restored to the full viewport by the picture's
   *  aspect (lane J's pageViewportFor), else the picture itself. */
  function pageSizeOf(relay) {
    const pic = relay.picture;
    const v = relay.viewport && relay.viewport.ok ? S.pageViewportFor({ clientWidth: relay.viewport.clientWidth, clientHeight: relay.viewport.clientHeight }, pic ? pic.width : 0, pic ? pic.height : 0) : null;
    if (v) return { width: Math.round(v.width), height: Math.round(v.height) };
    return pic ? { width: pic.width, height: pic.height } : null;
  }
  /** The upstream `command`/`result` mirrors: OUR set (dropped, returns true) vs the AGENT's (the flag). */
  function noteViewportCommand(relay, msg, t) {
    if (msg.type !== 'command' && msg.type !== 'result') return false;
    const fs = fitStates.get(relay.key);
    // verify r1 (continuation): `prevOwn` = an earlier set of ours whose mirror had not landed when a newer one began (or
    // when its outcome set it aside for a put-back) — its late mirror is still OURS, never read as the agent's choice
    for (const slot of ['pending', 'prevOwn']) {
      const p = fs && fs[slot];
      if (!p) continue;
      const own = FIT.ownViewportRecord(msg, p, t);
      if (!own.own) continue;
      if (own.learnId) { p.id = own.learnId; p.seq = relay.ordSeq; }
      if (msg.type === 'result' && p.id && msg.id === p.id) {
        p.doneSeq = relay.ordSeq; // 2.369.198: where the daemon's echo of OUR set landed — every frame read before it shows the page BEFORE the set (checkFit)
        fs[slot] = null;
        tapOwnSet(relay, p, msg); // F6: the resize is in the action trace (never a viewer's "Running a command")
        // ownDone: where OUR command sat in the daemon's order (judged after our CLI call returns); a mirror that lands AFTER
        // the return was not in that judgement — it is judged now (never for a put-back: it IS the agent's size)
        if (slot === 'pending') { fs.ownDone = { seq: p.seq, doneSeq: p.doneSeq }; if (!p.inFlight && !p.putBack) lateJudge(relay, fs); }
      }
      relay.stats.own++;
      return true;
    }
    const a = FIT.agentViewportOf(msg);
    if (a) {
      const f = fitStateOf(relay);
      f.agent = { ...a, at: t, seq: relay.ordSeq }; // seq: judged against our own in-flight set's mirror (ownSetOutcome)
      f.applied = null; // the agent owns the size now — nothing of ours to restore
      if (f.restoreTimer) { clearTimeout(f.restoreTimer); f.restoreTimer = null; }
      persistFit(f);
      log.log?.(`[browser-live] ${relay.key}: the agent set the page's ${a.kind === 'device' ? 'device (' + (a.device || '?') + ')' : `viewport (${a.width}×${a.height})`} — the view letterboxes; only a viewer's "Fit to this window" takes it back`);
      broadcastFit(relay, { state: 'agent', width: a.width, height: a.height, device: a.device, viewerId: null, rule: null });
      return false;
    }
    const ds = FIT.deviceSizeOf(msg);
    if (ds) { const f = fitStates.get(relay.key); if (f && f.agent && f.agent.kind === 'device') { Object.assign(f.agent, { width: ds.width, height: ds.height, scale: ds.scale }); persistFit(f); broadcastFit(relay, { state: 'agent', width: ds.width, height: ds.height, device: f.agent.device, viewerId: null, rule: null }); } }
    return false;
  }
  /** builder r2: the driver's buttons, off the records the bridge FORWARDS (a watcher's never reach here) — a press holds
   *  any resize until its release (PURE FIT.buttonStep); the last release lets a held fit run at once. */
  function noteButtons(relay, msg) {
    const was = relay.btnDown.size;
    const next = FIT.buttonStep(relay.btnDown, msg);
    if (!next) return;
    relay.btnDown = next;
    if (!was && next.size) relay.btnDownAt = now();
    if (was && !next.size) releaseButtons(relay);
  }
  function releaseButtons(relay) {
    relay.btnDown = new Set(); relay.btnDownAt = 0;
    if (relay.heldTimer) { clearTimeout(relay.heldTimer); relay.heldTimer = null; queueMicrotask(() => judgeFollow(relay, 'a newer report, once the button was let go')); } // row B-b134: …after the release itself went out
    if (relay.fitHoldTimer) { clearTimeout(relay.fitHoldTimer); relay.fitHoldTimer = null; }
    if (relay.fitHeld) { const w = relay.fitHeld; relay.fitHeld = null; scheduleFit(relay, w, { delay: 0 }); }
  }
  function scheduleFit(relay, why, { force = false, delay = FIT.FIT_DEBOUNCE_MS } = {}) {
    if (!canFit()) return;
    if (force) relay.fitForce = true;
    if (relay.fitTimer) clearTimeout(relay.fitTimer);
    relay.fitTimer = setTimeout(() => { relay.fitTimer = null; runFit(relay, why); }, delay);
    if (relay.fitTimer.unref) relay.fitTimer.unref();
  }
  async function runFit(relay, why) {
    if (relays.get(relay.key) !== relay || !canFit()) return;
    if (relay.fitBusy) { relay.fitAgain = why; return; }
    if (xRoadOf(relay)) return runXFit(relay, why); // lane browser-x-in-window: the WINDOW is the pane's size, never an emulated page
    const fs = fitStateOf(relay);
    const open = !!(relay.upstream && relay.upstream.readyState === 1);
    if (!fs.baseline && open && relay.picture && (relay.viewport || now() - relay.firstFrameAt >= 1500)) fs.baseline = pageSizeOf(relay);
    const force = relay.fitForce;
    if (force && fs.agent) { log.log?.(`[browser-live] ${relay.key}: a viewer asked to fit the page to its window — the agent's ${fs.agent.width}×${fs.agent.height} is set aside`); fs.agent = null; persistFit(fs); }
    const v = FIT.fitVerdict({ fits: [...relay.fits.values()], holder: relay.holder, mode: relay.mode, agent: fs.agent, applied: fs.applied, baseline: fs.baseline, force, floorW: fs.floorW, ready: open && !!fs.baseline, claim: relay.fitClaim, fixed: fs.fixed });
    const fitState = v.rule === 'fixed' ? 'fixed' : 'fitted'; // lane launch-picture-size: the chip says the pin (pinChipText), never "fitted"
    const placeOf = (id) => { const f = relay.fits.get(id); return f && f.place ? { ...f.place } : null; }; // lane live-input: WHERE the ruling window is (the chip's words)
    relay.fitForce = false;
    if (v.act === 'wait') { if (open && relay.picture && !fs.baseline) scheduleFit(relay, why, { delay: 500 }); return; }
    if (v.act === 'letterbox') {
      const last = relay.lastFit ? JSON.parse(relay.lastFit) : null;
      if (!last || last.state !== 'agent') broadcastFit(relay, { state: 'agent', width: v.agent.width, height: v.agent.height, device: v.agent.device || null, viewerId: null, rule: null });
      return;
    }
    if (v.act === 'restore') { armRestore(relay.key); return; }
    if (fs.restoreTimer) { clearTimeout(fs.restoreTimer); fs.restoreTimer = null; }
    if (v.act === 'keep') {
      if (v.why === 'fitted') { const last = relay.lastFit ? JSON.parse(relay.lastFit) : null; if (!last || last.state !== fitState || last.viewerId !== v.viewerId || last.rule !== v.rule) broadcastFit(relay, { state: fitState, width: fs.applied.width, height: fs.applied.height, viewerId: v.viewerId, rule: v.rule, drawScale: v.drawScale, floor: fs.floorW > FIT.FIT_MIN_W ? fs.floorW : null, place: placeOf(v.viewerId) }); }
      return;
    }
    // act 'set' — a size that just failed is not asked again for FIT_RETRY_MS (each ask is a CLI spawn: the fork tax)
    if (fs.failed && fs.failed.width === v.width && fs.failed.height === v.height && now() - fs.failed.at < FIT_RETRY_MS) return;
    // builder r2: never under the driver's held button — the resize waits for the release (bounded by FIT_HOLD_MAX_MS)
    if (FIT.fitHoldVerdict({ down: relay.btnDown.size, downAt: relay.btnDownAt, now: now(), maxMs: FIT_HOLD_MAX_MS }) === 'hold') {
      relay.fitHeld = why;
      if (!relay.fitHoldTimer) { relay.fitHoldTimer = setTimeout(() => { relay.fitHoldTimer = null; if (relay.fitHeld) { const w = relay.fitHeld; relay.fitHeld = null; scheduleFit(relay, w, { delay: 0 }); } }, Math.max(0, FIT_HOLD_MAX_MS - (now() - relay.btnDownAt)) + 10); if (relay.fitHoldTimer.unref) relay.fitHoldTimer.unref(); }
      return;
    }
    relay.fitBusy = true;
    beginOwn(fs, { width: v.width, height: v.height });
    let r;
    try { r = await keeper.setViewportFor(relay.target, { width: v.width, height: v.height }); } catch (e) { r = { ok: false, code: 'internal', error: String(e && e.message) }; }
    if (fs.pending) fs.pending.inFlight = false;
    relay.fitBusy = false;
    // verify r1: an AGENT viewport flagged while ours was in flight is judged by the daemon's ORDER — never "fitted" over the agent's page
    const outcome = FIT.ownSetOutcome({ ok: !!(r && r.ok), pending: fs.pending || fs.ownDone, agent: fs.agent });
    if (outcome === 'agent-stands' || outcome === 'agent-overridden') {
      setAsideOwn(fs); fs.failed = null; fs.applied = null; relay.fitCheck = null;
      if (outcome === 'agent-overridden') await reapplyAgent(fs, relay.key, 'the agent set the page\'s size while our fit was in flight and ours landed after it');
      else log.log?.(`[browser-live] ${relay.key}: the agent set the page's size while our fit was in flight — the agent's stands`);
      persistFit(fs);
      if (relays.get(relay.key) === relay && fs.agent) broadcastFit(relay, { state: 'agent', width: fs.agent.width, height: fs.agent.height, device: fs.agent.device || null, viewerId: null, rule: null });
    } else if (outcome === 'fitted') {
      fs.failed = null;
      fs.applied = { width: v.width, height: v.height, viewerId: v.viewerId, rule: v.rule, at: now() };
      relay.fitCheck = { width: v.width, height: v.height, at: now(), frames: 0, own: fs.pending || fs.ownDone || null }; // own: this set's own record — its `doneSeq` says when the daemon echoed it (2.369.198)
      relay.fitWarned = false;
      persistFit(fs);
      if (relays.get(relay.key) === relay) broadcastFit(relay, { state: fitState, width: v.width, height: v.height, viewerId: v.viewerId, rule: v.rule, drawScale: v.drawScale, floor: fs.floorW > FIT.FIT_MIN_W ? fs.floorW : null, why, place: placeOf(v.viewerId) });
    } else {
      // builder r2 (the reality verifier's A): a failed set's command mirror may land AFTER the CLI returned (a busy stream) —
      // it is still OURS (`prevOwn`), never the agent's choice (the chip said "Agent's size 1398×835" = our own refused set)
      setAsideOwn(fs);
      // …and a SHARED browser held while somebody drives (the keeper's typed `held_while_driving`) is not a failure to
      // remember: the handback re-fits at once (FIT_RETRY_MS kept the page "could not resize" after the handback)
      const held = !!(r && r.code === 'held_while_driving');
      if (!held) fs.failed = { width: v.width, height: v.height, at: now() };
      if (held) { if (!relay.fitHeldSaid) { relay.fitHeldSaid = true; log.log?.(`[browser-live] ${relay.key}: a shared browser keeps its size while the user drives it — the page is re-fitted at the handback`); } }
      else if (!relay.fitWarned) { relay.fitWarned = true; log.warn?.(`[browser-live] ${relay.key}: the page could not be sized to the pane (${r && (r.code || '')} ${r && r.error}) — the view scales the picture`); }
      const cur = pageSizeOf(relay) || {};
      // the raw error stays in the journal (above); the record carries it for the diagnostics, the view words it by its code
      if (relays.get(relay.key) === relay) broadcastFit(relay, { state: 'unavailable', width: cur.width || 0, height: cur.height || 0, viewerId: null, rule: null, error: String((r && r.error) || 'the size could not be set').slice(0, 200), code: (r && r.code) || null });
    }
    if (relay.fitAgain) { const w = relay.fitAgain; relay.fitAgain = null; scheduleFit(relay, w, { delay: 0 }); }
  }
  /** verify r1 (continuation): a NEW set of ours begins. An earlier one whose result mirror has not landed yet moves to
   *  `prevOwn` (still recognised as ours when it lands); `setAsideOwn` does the same when an outcome ends our set. */
  function beginOwn(fs, p) {
    if (fs.pending) fs.prevOwn = fs.pending;
    fs.pending = { ...p, at: now(), inFlight: true, id: null, seq: null };
    fs.ownDone = null;
    // 2.369.198: the sizes we asked for lately — a later frame AT one of them is that ask's answer arriving late, never a newer fit's (frameJudgeVerdict)
    if (p && p.width && p.height) { fs.asked = [...(fs.asked || []).slice(-7), { width: p.width, height: p.height, at: now() }]; }
  }
  function setAsideOwn(fs) { if (fs.pending) fs.prevOwn = fs.pending; fs.pending = null; }
  /** verify r1 F6: OUR resize landed (its result mirror) — the recorder's taps get ONE `viewer-fit` pair (src/browser-trace.js
   *  traces it as kind 'viewport'), so the trace shows the page reflowing between two agent actions. The viewers never
   *  see it (our mirror is dropped before the fan-out: no "Running a command"). */
  function tapOwnSet(relay, p, res) {
    if (!relay.taps.size) return;
    const id = 'vf-' + String(res.id || relay.ordSeq);
    const params = p.device ? { device: String(p.device) } : { width: Math.round(p.width), height: Math.round(p.height) };
    params.why = p.putBack ? 'put-back' : (p.why || 'fit');
    for (const m of [{ type: 'command', action: 'viewer-fit', id, params, timestamp: 0 }, { type: 'result', action: 'viewer-fit', id, success: true, data: { ...params }, timestamp: 0 }]) {
      for (const fn of relay.taps) { try { fn(m, null, relay); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: tap failed — ${e && e.message}`); } }
    }
  }
  /** verify r1 (continuation): our set's result mirror landed AFTER its CLI call returned — the return saw no agent choice
   *  and said "fitted" / "restored". The order is judged now: an agent choice mirrored BEFORE ours was overridden by ours
   *  ⇒ it is put back (the same rule as at the return; a put-back itself is never judged — it is the agent's size). */
  function lateJudge(relay, fs) {
    if (FIT.ownSetOutcome({ ok: true, pending: fs.ownDone, agent: fs.agent }) !== 'agent-overridden') return;
    fs.applied = null; relay.fitCheck = null;
    reapplyAgent(fs, relay.key, 'the agent set the page\'s size before ours in the daemon\'s order (both mirrors landed after our call returned)').then(() => {
      persistFit(fs);
      if (relays.get(relay.key) === relay && fs.agent) broadcastFit(relay, { state: 'agent', width: fs.agent.width, height: fs.agent.height, device: fs.agent.device || null, viewerId: null, rule: null });
    }).catch((e) => log.warn?.(`[browser-live] ${relay.key}: the late order judgement failed — ${e && e.message}`));
  }
  /** verify r1: OUR set landed after the agent's own (the daemon's order says so) — put the agent's choice back (its
   *  factor, or its device by name); the mirror of this set is ours (`pending` names it, `putBack`), the agent flag stays. */
  async function reapplyAgent(fs, key, why) {
    const args = FIT.agentSetArgs(fs.agent);
    if (!args || !canFit()) return;
    log.log?.(`[browser-live] ${key}: ${why} — putting the agent's ${args.device ? 'device "' + args.device + '"' : args.width + '×' + args.height + (args.scale > 1 ? ' @' + args.scale : '')} back`);
    beginOwn(fs, { ...args, putBack: true });
    let r; try { r = await keeper.setViewportFor(fs.target, args); } catch (e) { r = { ok: false, error: String(e && e.message) }; }
    if (fs.pending) fs.pending.inFlight = false;
    if (!(r && r.ok)) { setAsideOwn(fs); log.warn?.(`[browser-live] ${key}: the agent's own size could not be put back (${r && (r.code || '')} ${r && r.error})`); } // builder r2: its late mirror is still ours
  }
  /** lane launch-picture-size: a browser session's FIXED picture size (`fixed` {w, h} | null) — the agent's `vibespace-browser
   *  size` / `open --size`, the user's Pin size… in the live window (the routes judged who and the size). Kept in the page-size
   *  note (a restart keeps it, the next launch of the browser forgets it); a watched relay re-fits at once (every viewer
   *  letterboxes the same picture); nobody watching ⇒ the page takes the size NOW (what the agent sees), and `null` puts
   *  back the size it had before our first set. Never starts a browser (keeper.setViewportFor's rule). */
  async function setFixed({ sessionId, profileRef = '', fixed = null, by = 'user', facts = null } = {}) {   // 主开发 r9308 LAW A: an agent's call hands its route's facts
    const sid = String(sessionId || '');
    const f = sessionFacts(sid);
    if (!f) return { ok: false, code: 'not-found', error: `no such live session ${JSON.stringify(sid)}` };
    if (f.host) return { ok: false, code: 'unsupported-host', error: `a fixed picture size is local-only in this release — session ${sid} runs on host ${JSON.stringify(f.host)}` };
    let set = null, profiles = [];
    if (keeper) { try { set = keeper.setFor(f.browserKey); profiles = keeper.list().profiles; } catch (e) { return { ok: false, code: 'unavailable', error: `the browser keeper is unreadable (${e && e.message})` }; } }
    const target = S.streamTargetFor({ browserKey: f.browserKey, set, profileRef: String(profileRef || ''), envPairs: f.envPairs, profiles });
    if (!target.ok) return { ok: false, code: target.code, error: target.error, handles: target.handles || [] };
    // row B-a64a (r9250): THE SEAM of an agent's fixed size — the lease it picked (named, the default, the only or the first), judged by the keeper's one judge
    if (by === 'agent' && target.profileId && keeper && typeof keeper.judgeHeldAct === 'function') { const jv = keeper.judgeHeldAct({ profileId: target.profileId, browserKey: f.browserKey, sessionId: sid, facts }); if (jv) return { ok: false, code: jv.code, error: jv.error, ...(jv.remedy ? { remedy: jv.remedy } : {}) }; }
    if (target.profileId && keeper && typeof keeper.noteSizeSet === 'function') keeper.noteSizeSet(target.profileId, f.browserKey);   // 主开发 r15083: an explicit size is a use of the browser; the view's own fits (runFit, the restore) are not
    const key = relayKeyFor(sid, target);
    const relay = relays.get(key) || null;
    const fs = fitStateFor(key, sid, target);
    const fx = FIT.fixedOf(fixed);
    fs.fixed = fx;
    fs.fixedBy = fx ? (by === 'agent' ? 'agent' : 'user') : null; // lane browser-viewport-answer: the agent's answer names who pinned it and the door
    if (fx && fs.agent) { log.log?.(`[browser-live] ${key}: the picture size is fixed at ${fx.w}×${fx.h} — the agent's own ${fs.agent.width}×${fs.agent.height} is set aside`); fs.agent = null; } // the latest explicit act
    if (fs.restoreTimer) { clearTimeout(fs.restoreTimer); fs.restoreTimer = null; }
    persistFit(fs);
    log.log?.(`[browser-live] ${key}: picture size ${fx ? `fixed at ${fx.w}×${fx.h}` : 'unfixed (it follows the panes again)'}`);
    if (relay) { scheduleFit(relay, fx ? 'fixed' : 'unfixed', { delay: 0 }); return { ok: true, fixed: fx, applied: 'live' }; }
    if (!canFit()) return { ok: true, fixed: fx, applied: 'later' };
    const want = fx ? { width: fx.w, height: fx.h } : fs.applied && fs.baseline ? { width: fs.baseline.width, height: fs.baseline.height } : null;
    if (!want) return { ok: true, fixed: fx, applied: 'none' };
    if (fx && fs.applied && fs.applied.width === fx.w && fs.applied.height === fx.h) return { ok: true, fixed: fx, applied: 'now' };
    beginOwn(fs, { ...want, why: fx ? 'fixed' : 'restore' });
    let r; try { r = await keeper.setViewportFor(target, want); } catch (e) { r = { ok: false, code: 'internal', error: String(e && e.message) }; }
    if (fs.pending) fs.pending.inFlight = false;
    setAsideOwn(fs); // its late mirror is still ours (prevOwn), never the agent's choice
    if (!(r && r.ok)) return { ok: true, fixed: fx, applied: 'later', code: (r && r.code) || null, error: String((r && r.error) || '').slice(0, 200) };
    fs.applied = fx ? { width: fx.w, height: fx.h, viewerId: null, rule: 'fixed', at: now() } : null;
    persistFit(fs);
    return { ok: true, fixed: fx, applied: 'now' };
  }
  /** lane browser-viewport-answer: the (session, browser) an agent's set names — the target, its relay key — or a typed refusal. */
  function setTargetOf(sessionId, profileRef = '') {
    const sid = String(sessionId || '');
    const f = sessionFacts(sid);
    if (!f) return { ok: false, code: 'not-found', error: `no such live session ${JSON.stringify(sid)}` };
    if (f.host) return { ok: false, code: 'unsupported-host', error: `this browser runs on host ${JSON.stringify(f.host)} — its page is not read from here` };
    let set = null, profiles = [];
    if (keeper) { try { set = keeper.setFor(f.browserKey); profiles = keeper.list().profiles; } catch (e) { return { ok: false, code: 'unavailable', error: `the browser keeper is unreadable (${e && e.message})` }; } }
    const target = S.streamTargetFor({ browserKey: f.browserKey, set, profileRef: String(profileRef || ''), envPairs: f.envPairs, profiles });
    if (!target.ok) return { ok: false, code: target.code, error: target.error };
    return { ok: true, sid, target, key: relayKeyFor(sid, target) };
  }
  /** The page-size facts of that browser WITHOUT making a state for it: the bridge's, else the keeper's note. */
  function fitFactsOf(t) {
    const fs = fitStates.get(t.key);
    if (fs) return fs;
    let seed = null; if (keeper && typeof keeper.viewportNoteFor === 'function') { try { seed = FIT.fitStateFromNote(keeper.viewportNoteFor(t.target)); } catch { seed = null; } }
    return seed;
  }
  /** lane browser-viewport-answer (the 2026-10-14 ruling 「a pin RULES」): judged BEFORE an agent's raw `set viewport|device`
   *  runs — a pinned picture size (the user's Pin size…, or the agent's own `vibespace-browser size`) means it does not run.
   *  → FIT.agentSetRuling's `{ruledBy:'fixed', by, width, height, text}` | null. Reads only; never starts anything. */
  function viewportRuling({ sessionId, profileRef = '' } = {}) {
    const t = setTargetOf(sessionId, profileRef);
    if (!t.ok) return null;
    const fx = fitFactsOf(t);
    return fx ? FIT.agentSetRuling({ fixed: fx.fixed, fixedBy: fx.fixedBy }) : null;
  }
  /** lane browser-viewport-answer (B-6dae ①): THE ANSWER of an agent's own `set viewport|device` — the page's CSS viewport
   *  read AFTER it (`ran`) or instead of it (a pin ruled; `paused` = the keeper refused it browser_paused: the user drives),
   *  over the tab the relay shows (else the browser's page), ONE line (FIT.agentSetAnswer) and ONE trace row
   *  (`agent-viewport`, to the recorder's taps only — never a viewer's "Running a command"). Never throws. */
  async function agentViewport({ sessionId, profileRef = '', argv = [], ran = true, paused = false } = {}) {
    const asked = FIT.agentSetAsked(argv);
    const t = setTargetOf(sessionId, profileRef);
    let got = null, ruling = paused ? { ruledBy: 'holder' } : null;
    if (!t.ok) got = { error: t.error || t.code };
    else {
      if (!ran && !paused) { const fx = fitFactsOf(t); ruling = fx ? FIT.agentSetRuling({ fixed: fx.fixed, fixedBy: fx.fixedBy }) : null; }
      const relay = relays.get(t.key) || null;
      let r = null;
      if (keeper && typeof keeper.viewportFor === 'function') { try { r = await keeper.viewportFor(t.target, { activeUrl: relay ? (relay.activeUrl || lastUrlOf(relay)) : '' }); } catch (e) { r = { ok: false, error: String(e && e.message) }; } }
      got = r && r.ok ? { width: Number(r.clientWidth), height: Number(r.clientHeight) } : { error: String((r && r.error) || 'unreadable') };
    }
    const ans = FIT.agentSetAnswer({ asked, got, ruling, ran });
    if (t.ok) tapAgentViewport(t.key, ans);
    return { ok: true, ...ans };
  }
  let viewportActSeq = 0;
  function tapAgentViewport(key, ans) {
    const relay = relays.get(key);
    if (!relay || !relay.taps.size) return 0;
    const params = FIT.agentSetTraceParams(ans);
    const id = `r-vs-viewport-${++viewportActSeq}`; const t = now();
    const cmd = { type: 'command', action: 'agent-viewport', id, params: { action: 'agent-viewport', id, ...params }, timestamp: t };
    const res = { type: 'result', action: 'agent-viewport', id, success: ans.applied !== false, data: { ...params }, ...(ans.applied === false ? { error: ans.line } : {}), duration_ms: 0, timestamp: t };
    for (const fn of [...relay.taps]) { try { fn(cmd, null, relay); fn(res, null, relay); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: tap failed — ${e && e.message}`); } }
    return 1;
  }
  /** Nobody visible: after RESTORE_AFTER_MS (a reload, a tab switch, a desktop flip come back first) the page goes
   *  back to the size it had before our first fit — never over the agent's own choice, never a browser started. */
  function armRestore(key) {
    const fs = fitStates.get(key);
    if (!fs || !fs.applied || fs.agent || fs.fixed || !fs.baseline || fs.restoreTimer || !canFit()) return; // lane launch-picture-size: a FIXED size is never restored away
    fs.restoreTimer = setTimeout(async () => {
      fs.restoreTimer = null;
      const relay = relays.get(key);
      if (relay && FIT.fitTarget({ fits: [...relay.fits.values()], holder: relay.holder, mode: relay.mode, claim: relay.fitClaim, fixed: fs.fixed })) return; // somebody is back (or the size is fixed)
      if (!fs.applied || fs.agent || fs.fixed || !fs.baseline) return;
      // verify r1: never under the agent's feet — a KNOWN running turn keeps the size until the turn ends (re-asked every grace; a
      // terminal-mode session publishes no turn and restores on the clock as before)
      const turn = turnOfSession(fs.sessionId);
      if (FIT.restoreDeferred(turn)) { if (!fs.restoreDeferredSaid) { fs.restoreDeferredSaid = true; log.log?.(`[browser-live] ${key}: nobody watches, but the conversation is mid-turn (${turn}) — the page keeps its ${fs.applied.width}×${fs.applied.height} until the turn ends`); } armRestore(key); return; }
      fs.restoreDeferredSaid = false;
      const b = fs.baseline;
      beginOwn(fs, { width: b.width, height: b.height, why: 'restore' });
      let r; try { r = await keeper.setViewportFor(fs.target, { width: b.width, height: b.height }); } catch (e) { r = { ok: false, error: String(e && e.message) }; }
      if (fs.pending) fs.pending.inFlight = false;
      const outcome = FIT.ownSetOutcome({ ok: !!(r && r.ok), pending: fs.pending || fs.ownDone, agent: fs.agent });
      fs.applied = null;
      if (outcome === 'agent-overridden') { setAsideOwn(fs); await reapplyAgent(fs, key, 'the agent set the page\'s size while the restore was in flight and the restore landed after it'); }
      else if (outcome === 'agent-stands') setAsideOwn(fs);
      persistFit(fs);
      if (outcome === 'fitted') { log.log?.(`[browser-live] ${key}: nobody watches — the page is back to its own ${b.width}×${b.height}`); const rl = relays.get(key); if (rl) broadcastFit(rl, { state: 'restored', width: b.width, height: b.height, viewerId: null, rule: null }); }
    }, FIT.RESTORE_AFTER_MS);
    if (fs.restoreTimer.unref) fs.restoreTimer.unref();
  }
  /** A picture after our fit: the width held but the height came back smaller = a HEADED window narrower than it can
   *  be (measured on 0.38.1) ⇒ re-fit at its floor, the pane's aspect kept. */
  function checkFit(relay) {
    const c = relay.fitCheck;
    if (!c || !relay.picture) return;
    // 2.369.198 (the .197 heavy red): is this picture THIS fit's answer? An earlier fit's frame arriving late (its size one
    // we asked for) or a frame read before the daemon echoed this set shows the page BEFORE the set — on the loaded gate
    // machine it read as "a headed window that cannot be 390 px wide" and re-fitted a phone's HEADLESS page at 500 px.
    const jv = FIT.frameJudgeVerdict({ fit: c, picture: relay.picture, asked: fitStateOf(relay).asked || [], mirrored: !!(c.own && c.own.doneSeq != null), ageMs: now() - c.at, now: now() });
    if (jv === 'stale-own') {
      if (!c.staleSaid) { c.staleSaid = true; log.log?.(`[browser-live] ${relay.key}: a ${relay.picture.width}×${relay.picture.height} picture after the ${c.width}×${c.height} fit is an earlier fit's frame arriving late — not this fit's answer`); }
      return;
    }
    if (jv === 'unmirrored') return;
    const h = FIT.fitHonored({ fit: c, picture: relay.picture });
    c.frames++;
    if (h === 'exact') { relay.fitCheck = null; return; }
    if (h === 'scaled') {
      relay.fitCheck = null;
      const fs = fitStateOf(relay);
      if (fs.floorW < FIT.HEADED_MIN_W) { fs.floorW = FIT.HEADED_MIN_W; fs.applied = null; persistFit(fs); log.log?.(`[browser-live] ${relay.key}: the browser cannot be ${c.width} px wide (a ${relay.picture.width}×${relay.picture.height} picture came back) — re-fitting at ${FIT.HEADED_MIN_W} px`); scheduleFit(relay, 'headed-floor', { delay: 0 }); }
      return;
    }
    // verify r1 LOW 8: a picture that is neither our size nor its headed-floor scaling once the page has had its time (6 frames
    // AND 1.5 s — a busy stream's first frames may predate the set — or 5 s) ⇒ the bridge stops believing a size the page does
    // not have: said once as `unavailable`, not re-asked for FIT_RETRY_MS (never over the agent's own choice)
    if ((c.frames >= 6 && now() - c.at >= 1500) || now() - c.at > 5000) {
      relay.fitCheck = null;
      const fs = fitStates.get(relay.key);
      if (h === 'other' && fs && fs.applied && !fs.agent && fs.applied.width === c.width && fs.applied.height === c.height) {
        const pic = relay.picture;
        fs.applied = null; fs.failed = { width: c.width, height: c.height, at: now() }; persistFit(fs);
        log.warn?.(`[browser-live] ${relay.key}: the page did not take ${c.width}×${c.height} (a ${pic.width}×${pic.height} picture came back) — the view scales the picture`);
        broadcastFit(relay, { state: 'unavailable', width: pic.width, height: pic.height, viewerId: null, rule: null, error: `the page did not take the size (a ${pic.width}×${pic.height} picture came back)`, code: 'viewport_not_taken' });
      }
    }
  }

  function applyBackpressure(relay) {
    if (relay.paused || !relay.upstream) return;
    const v = S.backpressureVerdict([...relay.viewers.values()].map((x) => x.ws.bufferedAmount), false, limits);
    if (!v.pause) return;
    try { relay.upstream.pause(); } catch { return; }
    relay.paused = true;
    relay.resumePoll = setInterval(() => {
      if (!relay.upstream) { stopResumePoll(relay); return; }
      const w = S.backpressureVerdict([...relay.viewers.values()].map((x) => x.ws.bufferedAmount), true, limits);
      if (w.resume) { stopResumePoll(relay); try { relay.upstream.resume(); } catch { /* closing */ } }
    }, RESUME_POLL_MS);
    if (relay.resumePoll.unref) relay.resumePoll.unref();
  }
  function stopResumePoll(relay) { if (relay.resumePoll) clearInterval(relay.resumePoll); relay.resumePoll = null; relay.paused = false; }

  // ── lane browser-resume C (§3.9, the owner's ruling 3): THE TAB ROW — whose each tab is, and the user's switch / ✕ ──
  const OWNERS_DEBOUNCE_MS = 250;
  const TITLE_RETRIES = 3, TITLE_RETRY_MS = 1500; // accept-fixes-strip F7: a loading page's title is asked again ≤ 3 times, 1.5 s apart
  /** After a `tabs` record (debounced): the keeper judges whose each tab is (ONE CDP read for a shared profile) → ONE
   *  `tab-owners` record to every viewer, kept for a late one. Single flight; a record meanwhile re-asks once. */
  function scheduleOwners(relay, delay = OWNERS_DEBOUNCE_MS) {
    if (!keeper || typeof keeper.tabOwnersFor !== 'function') return;
    if (relay.ownersBusy) { relay.ownersAgain = true; return; }
    if (relay.ownersTimer) clearTimeout(relay.ownersTimer);
    relay.ownersTimer = setTimeout(() => { relay.ownersTimer = null; judgeOwners(relay).catch((e) => log.warn?.(`[browser-live] ${relay.key}: the tab owners could not be judged — ${e && e.message}`)); }, delay);
  }
  async function judgeOwners(relay) {
    if (relays.get(relay.key) !== relay) return;
    relay.ownersBusy = true;
    try {
      let tabs = [];
      try { const t = relay.last.tabs ? JSON.parse(relay.last.tabs) : null; tabs = t && Array.isArray(t.tabs) ? t.tabs : []; } catch { tabs = []; }
      const r = await keeper.tabOwnersFor(relay.target, { activeTarget: relay.activeTarget });
      if (relays.get(relay.key) !== relay || !r || !r.ok) return;
      const owners = {};
      if (r.all) { for (const x of tabs) if (x && /^[0-9A-Fa-f]{32}$/.test(String(x.targetId || ''))) owners[String(x.targetId).toUpperCase()] = r.all; }
      else Object.assign(owners, r.owners || {});
      // accept-fixes-strip F7/F8: the pages' own titles (CDP's — the binary's rows keep a loading tab's address) and, for
      // another holder's tab, WHO (the conversation's id + its name here, a job's name) — only for the tabs this view lists
      const listed = new Set(tabs.filter((x) => x && /^[0-9A-Fa-f]{32}$/.test(String(x.targetId || ''))).map((x) => String(x.targetId).toUpperCase()));
      const titles = {}, names = {};
      for (const [id, v] of Object.entries(r.titles || {})) if (listed.has(id) && typeof v === 'string' && v) titles[id] = v.slice(0, 300);
      for (const [id, w] of Object.entries(r.whose || {})) {
        if (!listed.has(id) || !w || typeof w !== 'object') continue;
        const s0 = w.sessionId ? activeSessions.get?.(String(w.sessionId)) : null;
        const nm = w.name || (s0 ? (s0.name || s0.webuiName || '') : '');
        names[id] = { sessionId: w.sessionId ? String(w.sessionId) : null, name: nm ? String(nm).slice(0, 120) : null, ...(w.job ? { job: String(w.job) } : {}) };
      }
      if (r.settling && (relay.titleTries || 0) < TITLE_RETRIES) { relay.titleTries = (relay.titleTries || 0) + 1; const tm = setTimeout(() => { if (relays.get(relay.key) === relay) scheduleOwners(relay, 0); }, TITLE_RETRY_MS); if (tm.unref) tm.unref(); } // a page still loading names itself by its address: ask again (bounded)
      // lane browser-tabs-by-window: which window each listed tab is in (null = unread) + the holders' windows (named like the
      // names above) — the row and the Tabs pane group by them
      const windows = {};
      for (const [id, w] of Object.entries(r.windows || {})) if (listed.has(id)) windows[id] = WIN.windowIdOf(w); // the ONE reader: null is not window 0
      const leases = (Array.isArray(r.leases) ? r.leases : []).slice(0, 64).filter((l) => l && typeof l === 'object' && WIN.windowIdOf(l.windowId) != null).map((l) => {
        const s0 = l.sessionId ? activeSessions.get?.(String(l.sessionId)) : null;
        const nm = l.name || (s0 ? (s0.name || s0.webuiName || '') : '');
        return { windowId: WIN.windowIdOf(l.windowId), word: String(l.word || 'other'), sessionId: l.sessionId ? String(l.sessionId) : null, name: nm ? String(nm).slice(0, 120) : null };
      });
      // B-e674 unit 1: the keeper's verdict on the FRONT of this view's window — a foreign front tab is named only when this view
      // lists it (its name rides `names` above, like any other holder's tab)
      const fr = r.front && typeof r.front === 'object' ? r.front : null;
      const front = fr && fr.state === 'foreign' && listed.has(String(fr.targetId || '').toUpperCase()) ? { state: 'foreign', windowId: WIN.windowIdOf(fr.windowId), targetId: String(fr.targetId).toUpperCase(), owner: String(fr.owner || 'orphan') } : fr ? { state: String(fr.state || 'none') } : null;
      // B-e674 unit 2: the birth stamps of the tabs this view lists (opened in the person's takeover / the person's own)
      const made = {}; for (const [id, m] of Object.entries(r.made || {})) if (listed.has(id) && m && typeof m === 'object') made[id] = { made: m.made === 'browse' ? 'browse' : 'takeover', person: !!m.person, mine: !!m.mine, at: Number.isFinite(Number(m.at)) ? Number(m.at) : 0 };
      const text = JSON.stringify({ type: 'tab-owners', owners, titles, names, windows, leases, front, made, mediated: !!r.mediated, adoptable: !!r.adoptable });
      if (text === relay.lastOwners) return;
      relay.lastOwners = text;
      for (const v of relay.viewers.values()) send(v.ws, text);
    } finally {
      relay.ownersBusy = false;
      if (relay.ownersAgain) { relay.ownersAgain = false; scheduleOwners(relay); }
    }
  }
  /** The user's switch / ✕ on a tab row → the keeper (it re-reads every fact: the tab's owner, whether THIS viewer holds the
   *  takeover, the counts) → ONE typed `tab-ack`. A switch the user made moves the takeover's ANCHOR with it (his own act,
   *  never the `tab_switched` refusal an agent's switch earns). */
  function tabActFor(relay, viewer, v) {
    const ack = (o) => send(viewer.ws, { type: 'tab-ack', rid: v.rid, act: v.act, targetId: v.targetId, ...o });
    if (!keeper || typeof keeper.userTabAct !== 'function') { ack({ ok: false, code: 'unavailable', error: 'tab acts are not available on this server' }); return; }
    if (relay.tabOut > 0 || (relay.toTab && relay.toTab.out)) { ack(S.tabMovingReceipt()); return; } // row B-b134: the view is on its way to another tab
    const id8 = String(v.targetId || '').slice(0, 8), drives = relay.mode === 'takeover' && relay.holder === viewer.id;
    if (drives) relay.tabActs++; // row B-b134 (r15858 (d)): a follow of the agent's report gives way to a tab act of the person who drives, and is judged when it ended
    movedBy(relay); // B-21cc (r2849 (2)): the person's tab act moves the driver's tab — at its start and its end
    Promise.resolve().then(() => keeper.userTabAct({ target: relay.target, viewerId: viewer.id, act: v.act, targetId: v.targetId })).finally(() => movedBy(relay))
      .then((r) => {
        if (r && r.switchedTo && relay.anchor && relays.get(relay.key) === relay) relay.anchor = S.takeoverAnchor(r.switchedTo, now());
        if (r && r.switchedTo && relay.mode === 'takeover' && relays.get(relay.key) === relay) { relay.personTab = String(r.switchedTo).toUpperCase(); if (relay.following) { relay.following = null; relay.followTo = null; } endLanding(relay); } // row B-1202: the person's choice stands until the browser is given back; row B-b134: a follow still out is waited for no more
        // lane browser-windows (U0b, userW's inc-muqdohf0-hkjc — his chip clicks left no line anywhere): every act is RECORDED
        log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id}'s tab ${v.act} on ${id8} — ${r && r.broughtForward ? 'brought the agent\'s current tab to the front of its window' : r && r.noop ? 'already the tab on show (nothing ran)' : v.act === 'switch' ? 'switched the agent\'s current tab' : 'closed it'}`);
        if (r && (r.broughtForward || r.switchedTo) && relay.bg.state) relay.bg.checkedAt = 0; // re-judged at once: a tab brought forward paints again
        if (r && WIN.broughtFrontVerdict({ state: relay.bg.state, id: relay.bg.targetId, ack: r })) frontBackground(relay);   // its read 4 (M1): a hung tab brought forward is in FRONT
        ack({ ok: true, switchedTo: (r && r.switchedTo) || null, ...(r && r.noop ? { noop: true } : {}), ...(r && r.broughtForward ? { broughtForward: true } : {}) });
        scheduleOwners(relay, 0);
      })
      .catch((e) => { log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id}'s tab ${v.act} on ${id8} — refused ${(e && e.code) || 'internal'}`); ack({ ok: false, code: (e && e.code) || 'internal', error: String((e && e.message) || e) }); })
      .then(() => { if (drives) relay.tabActs--; if (drives && relays.get(relay.key) === relay) settled(relay); });
  }
  // ── lane browser-windows (U0b, userW's inc-muqdohf0-hkjc): A TAB THAT PAINTS NOTHING IS SAID — AND ITS PICTURE POLLED ──
  // MEASURED (src/browser-windows.js WINDOWS_PROOF, 0.38.1 + Chrome 154): a background tab of a window paints nothing (0 fps)
  // and a mouse press there is answered and lands — so the live view showed a frozen picture under the user's clicks
  // ("卡死"). After BACKGROUND_SILENCE_MS without a frame the page is ASKED (`document.visibilityState`, server-side CDP);
  // hidden ⇒ one `tab-background` record to every viewer (replayed to a late one), the journal names it, and its picture is
  // polled at ≤ 2 fps (`Page.captureScreenshot`, measured fresh) until it paints again or another tab is on show.
  function armBg(relay) {
    if (relay.bgTimer || !keeper || typeof keeper.tabVisibilityFor !== 'function') return;
    relay.bgTimer = setInterval(() => checkBackground(relay), bgTickMs);
    if (relay.bgTimer.unref) relay.bgTimer.unref();
  }
  function checkBackground(relay) {
    if (relays.get(relay.key) !== relay) { if (relay.bgTimer) clearInterval(relay.bgTimer); relay.bgTimer = null; return; }
    const b = relay.bg, t = now(), id = relay.activeTarget;
    if (!relay.viewers.size || b.busy || !id || !relay.upstream || relay.upstream.readyState !== 1) return;
    if (t - Math.max(relay.lastUpFrameAt || 0, relay.since || 0) < bgSilenceMs) return;
    const gone = relay.driver.gone && relay.driver.gone.id === id && relay.driver.gone.port === relay.port ? relay.driver.gone : null;
    if (gone && gone.left <= 0) return; // r15380: a tab that is gone never comes back — its fact is answered, nothing is read again
    if (t - b.checkedAt < (b.state || gone ? Math.max(5000, bgSilenceMs) : bgSilenceMs)) return;
    b.busy = true; b.checkedAt = t;
    Promise.resolve().then(() => keeper.tabVisibilityFor(relay.target, id)).catch((e) => ({ ok: false, error: String((e && e.message) || e) })).then((r) => {
      b.busy = false;
      if (relays.get(relay.key) !== relay || relay.activeTarget !== id) return;
      // B-d635 (lane browser-reliability, userW's inc-murizo36-ecri): a tab that sends nothing AND never answers (hung, not
      // hidden) used to return here silently — a blank canvas with loading dots for good, no words. It is said now
      // (`unresponsive`, re-asked on the verdict's clock; a frame or an answer ends it). A malformed id is not a hang.
      // verify r1: only after bgHungMs WITHOUT an answer — one missed ask is a page busy with JS as often as a hung one
      if (r && r.gone === true) { tabGone(relay, id); return; } // r15380: a tab the browser no longer has is no busy page
      if (!r || !r.ok) { if (!r || r.error !== 'no tab') noAnswer(relay, id, t, (r && r.error) || 'no answer'); return; }
      b.noAnswer = null;
      if (r.visibility === 'hidden') setBackground(relay, id); else if (b.state) clearBackground(relay, 'it is on show');
    });
  }
  /** A frame arrived while the verdict says hidden: ask the page again at once (≤ 1 per 500 ms) — only `visible` clears it. */
  function recheckBackground(relay) {
    const b = relay.bg, t = now(), id = b.targetId;
    if (!b.state || !id) return;
    // verify r1 ④ (a page that LIES hidden under a 60 fps stream kept the notice for ever, re-asking + capturing twice a second):
    // the FRAME FACTS clear it — BACKGROUND_PAINT_FRAMES inside BACKGROUND_PAINT_WINDOW_MS ⇒ it paints, whatever the page says
    { const pa = WIN.paintsAgain({ frameTimes: b.frameTimes || [], now: t }); if (pa.paints) { clearBackground(relay, `it paints again (${pa.recent} frames in a second)`); return; } }
    if (b.busy || t - (b.recheckAt || 0) < 500) return;
    b.busy = true; b.recheckAt = t;
    Promise.resolve().then(() => keeper.tabVisibilityFor(relay.target, id)).catch(() => null).then((r) => {
      b.busy = false;
      if (relays.get(relay.key) !== relay || !r || !r.ok || b.targetId !== id) return;
      if (r.visibility === 'hidden') { if (b.state !== 'hidden') setBackground(relay, id); } // B-d635: a hung tab that answers hidden is a background tab
      else clearBackground(relay, 'it paints again');
    });
  }
  /** B-d635 verify r1: the tab on show did not answer the ask begun at `t0` — `unresponsive` once it has gone bgHungMs
   *  without an answer (asks in a row; a frame since the first miss, another tab, or a pause longer than bgHungMs since
   *  the last miss — nobody watched, a tap kept the relay — starts over). */
  function noAnswer(relay, id, t0, why) {
    const b = relay.bg;
    if (!b.noAnswer || b.noAnswer.id !== id || (relay.lastUpFrameAt || 0) > b.noAnswer.since || t0 - b.noAnswer.last > bgHungMs) b.noAnswer = { id, since: t0 };
    b.noAnswer.last = now();
    if (now() - b.noAnswer.since >= bgHungMs) setBackground(relay, id, 'unresponsive', why);
  }
  /** `state` 'hidden' (a background tab of its window: said, its picture polled) or (B-d635) 'unresponsive' (it sends no
   *  frame and does not answer: said, nothing polled — a capture of a hung page does not answer either). */
  function setBackground(relay, id, state = 'hidden', why = '') {
    const b = relay.bg;
    if (b.state === state && b.targetId === id) return;
    // the owner's live-picture unit, its read (M1): the HUB says whether this tab's own picture was polled before it stopped
    // answering (a hidden tab that hung) — the view keeps that last picture on every road (a hand back, a reconnect, a new pane)
    const polled = WIN.stuckPolledVerdict({ state, id, prevTargetId: b.targetId, shotOf: b.shotOf });   // its read (S1): a picture OF this tab landed
    const own = WIN.ownPictureVerdict({ id, lastFrameOf: relay.lastFrameOf });   // r178: the hub's last picture is THIS tab's (a view that does not drive shows it, or none)
    if (b.targetId !== id) b.shotOf = null;
    b.state = state; b.targetId = id; b.since = now();
    b.polled = state === 'unresponsive' ? polled === true : false; // row B-1202 M1 (r7948): the verdict's fact lives in the relay's own record, written where it is judged
    if (b.pollTimer) { clearInterval(b.pollTimer); b.pollTimer = null; }
    if (state === 'unresponsive') {
      log.log?.(`[browser-live] ${relay.key}: the tab on show (${String(id).slice(0, 8)}) sends no picture and does not answer (${String(why).slice(0, 80)}) — a busy or hung page; said on the view, asked again every ${Math.max(5000, bgSilenceMs) / 1000} s`);
      relay.lastBg = JSON.stringify({ type: 'tab-background', targetId: id, since: b.since, state, pollMs: 0, polled, own });
      broadcast(relay, relay.lastBg);
      return;
    }
    log.log?.(`[browser-live] ${relay.key}: the tab on show (${String(id).slice(0, 8)}) is in the BACKGROUND of its window — it paints nothing; said on the view, its picture polled every ${bgPollMs} ms`);
    relay.lastBg = JSON.stringify({ type: 'tab-background', targetId: id, since: b.since, pollMs: bgPollMs });
    broadcast(relay, relay.lastBg);
    scheduleOwners(relay); // B-e674 unit 1: another tab is in front of this window now — whose it is, asked again
    b.pollTimer = setInterval(() => pollBackground(relay), bgPollMs);
    if (b.pollTimer.unref) b.pollTimer.unref();
  }
  // the live-picture follow-up, its read 4 (M1): a hung tab the person brought forward is IN FRONT — its record says so at once
  // (`polled` false, `front` true): the line no longer says «behind», and a watcher's view shows the window
  function frontBackground(relay) {
    const b = relay.bg;
    if (b.state !== 'unresponsive' || !relay.lastBg) return;
    let was = null; try { was = JSON.parse(relay.lastBg); } catch { return; }
    if (!was || was.front === true) return;
    b.shotOf = null; b.polled = false; // row B-1202 M1: brought to the front — no longer a hung tab hidden in its window
    relay.lastBg = JSON.stringify({ ...was, polled: false, front: true });
    log.log?.(`[browser-live] ${relay.key}: the hung tab ${String(b.targetId || '').slice(0, 8)} was brought to the front of its window — said in front (the window's picture again)`);
    broadcast(relay, relay.lastBg);
  }
  // its read 4 (S2): a clear made by a SWITCH (the agent's current tab is another tab now) says so (`cause`) — the view never holds the
  // old tab's last picture under the new tab's name
  function clearBackground(relay, why, cause = null) {
    const b = relay.bg;
    if (!b.state) return;
    const id = b.targetId;
    b.state = null; b.targetId = null; b.checkedAt = 0; b.frameTimes = []; b.shotOf = null; b.polled = false; // row B-1202 M1: cleared with the background
    if (b.pollTimer) { clearInterval(b.pollTimer); b.pollTimer = null; }
    relay.lastBg = null;
    log.log?.(`[browser-live] ${relay.key}: the tab ${String(id || '').slice(0, 8)} is no longer a silent background tab (${why})`);
    broadcast(relay, { type: 'tab-background', targetId: null, why, ...(cause ? { cause } : {}) });
    scheduleOwners(relay); // B-e674 unit 1: the front of this window changed again — asked again
  }
  function pollBackground(relay) {
    const b = relay.bg;
    // verify r1 ④: NOBODY WATCHING ⇒ NO CAPTURE — a recorder tap keeps a holder's relay alive for hours after the last viewer
    // left, and the poll kept asking Chrome for a picture twice a second with no one to send it to (reproduced: 11 captures in
    // the second after the viewer left). The verdict stands (a late viewer is told at once); the pictures resume with a viewer.
    if (relays.get(relay.key) !== relay || !b.state || b.pollBusy || !relay.viewers.size || !keeper || typeof keeper.captureTabFor !== 'function') return;
    b.pollBusy = true;
    const id = b.targetId;
    Promise.resolve().then(() => keeper.captureTabFor(relay.target, id)).catch(() => null).then((r) => {
      b.pollBusy = false;
      if (relays.get(relay.key) !== relay || b.targetId !== id || !r || !r.ok || followHolds(relay)) return; // row B-b134: + the tab being left
      b.shotOf = id;   // a picture OF this tab landed (an unresponsive verdict may then say `polled`)
      const rec = { type: 'frame', data: r.data, metadata: { deviceWidth: Number(r.clientWidth) || 0, deviceHeight: Number(r.clientHeight) || 0, pageScaleFactor: 1, offsetTop: 0, scrollOffsetX: 0, scrollOffsetY: 0, timestamp: now(), polled: 'background' } };
      const text = JSON.stringify(rec);
      notePicture(relay, rec, 'frame');
      relay.frameSeq++; relay.stats.fresh++; // never lastUpFrameAt: the stream itself is still silent
      relay.lastFrame = text; relay.lastFrameOf = id; relay.stats.frames++;   // r178: a picture OF the polled tab
      fanOutFrame(relay, text, now());
    });
  }
  // ── lane browser-windows (U3): A WATCHING VIEWER'S CHIP MOVES ITS VIEW — never the agent's tab ──
  function stopViewerWatch(relay, viewer, why) {
    const w = viewer.watch;
    if (!w) return;
    viewer.watch = null; viewer.watchSeq++;
    xFollow(relay, viewer); // hotfix 2026-11-17: back on the agent's tab — the X picture shows ITS window
    if (w.timer) clearTimeout(w.timer);
    if (typeof w.stop === 'function') { try { w.stop(); } catch { /* ended */ } }
    send(viewer.ws, { type: 'watching', targetId: null, ...(why ? { ended: why } : {}) });
    if (mayShow(relay)) { sendFrame(viewer.ws, relay.lastFrame); viewer.lastFrameAt = now(); viewer.sentSeq = relay.frameSeq; } // back on the agent's picture at once
  }
  function viewerWatch(relay, viewer, targetId) {
    const say = (o) => send(viewer.ws, { type: 'watching', ...o });
    const id = targetId ? String(targetId).toUpperCase() : null;
    if (waitingPress(relay, viewer.id)) { say({ targetId: null, refused: 'tab_moving', error: S.tabMovingReceipt().error }); return; } // row B-b134: their Take over is on its way
    if (viewer.watch) stopViewerWatch(relay, viewer, null);
    if (!id || (relay.activeTarget && id === String(relay.activeTarget).toUpperCase())) { log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id} follows the agent's tab again`); if (id) say({ targetId: null }); return; } // live-watch-polish G4: a re-sent watch of the tab the agent is on now is ANSWERED (the view's line clears)
    if (relay.holder === viewer.id) { say({ targetId: null, refused: 'driving', error: 'you drive this window — its chip switches the agent\'s tab' }); return; }
    let owners = {}; try { owners = (JSON.parse(relay.lastOwners || '{}') || {}).owners || {}; } catch { owners = {}; }
    const mine = isHuman(relay) ? 'you' : 'agent'; // the journal's words (whose tab is watched)
    // accept-fixes-strip F8 (the owner: he may WATCH any tab of his own browser — view only): refused only when the tab is not
    // one of THIS browser's judged pages (nothing to show); whose it is is said in the journal
    if (!owners[id]) { log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id}'s watch of ${id.slice(0, 8)} refused no_such_tab`); say({ targetId: null, refused: 'no_such_tab', error: 'that tab is not one of this browser\'s' }); return; }
    const whoseTab = owners[id] === mine ? 'the agent\'s tab' : owners[id] === 'orphan' ? 'nobody\'s tab' : owners[id] === 'you' ? 'his own tab' : 'another holder\'s tab';
    if (!keeper || typeof keeper.watchTabFor !== 'function') { say({ targetId: null, refused: 'unavailable', error: 'this server cannot show another tab' }); return; }
    const seq = ++viewer.watchSeq;
    const w = { targetId: id, mode: 'screencast', stop: null, lastAt: 0, pending: null, timer: null, kw: null }; // kw (r4689): the kernel's draw of this tab, said with every record of the watch
    const kwOf = (tw) => (tw && tw.live ? { live: true } : tw && tw.code === 'too_many_watched_tabs' ? { capped: Number(tw.limit) || 4 } : null);
    viewer.watch = w;
    xFollow(relay, viewer); // hotfix 2026-11-17: the watched tab's window is the X picture
    const live = () => viewer.watch === w && relay.viewers.has(viewer.id) && relays.get(relay.key) === relay;
    const push = (text) => {
      const t = now();
      if (S.frameGate({ maxFps: viewer.maxFps, lastFrameAt: w.lastAt, bufferedAmount: viewer.ws.bufferedAmount }, t, limits)) { send(viewer.ws, text); w.lastAt = t; return; }
      w.pending = text; // the latest refused frame goes once the gate opens (a static page's last paint is never lost)
      if (w.timer) return;
      const wait = S.frameGateWait({ maxFps: viewer.maxFps, lastFrameAt: w.lastAt, bufferedAmount: viewer.ws.bufferedAmount }, t, limits);
      w.timer = setTimeout(() => { w.timer = null; if (live() && w.pending) { const p = w.pending; w.pending = null; push(p); } }, wait === null ? RESUME_POLL_MS : Math.max(1, wait));
      if (w.timer.unref) w.timer.unref();
    };
    log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id} watches ${whoseTab} ${id.slice(0, 8)} (its current tab ${String(relay.activeTarget || '?').slice(0, 8)} is unchanged)`);
    say({ targetId: id, mode: 'screencast', pending: true });
    Promise.resolve().then(() => keeper.watchTabFor(relay.target, id, {
      onFrame: (f) => { if (live()) push(JSON.stringify({ type: 'frame', data: f.data, metadata: { ...(f.metadata || {}), watched: id } })); },
      onMode: (m) => { if (live()) { w.mode = m; say({ targetId: id, mode: m, ...(w.kw || {}) }); } },
      onEnd: (why) => { if (live() && why !== 'closed') stopViewerWatch(relay, viewer, why); },
      onTabWatch: (tw) => { if (live() && seq === viewer.watchSeq) { w.told = true; w.kw = kwOf(tw); say({ targetId: id, mode: w.mode, ...(w.kw || {}) }); } }, // r4779: the page watch reopened — the keeper asked the kernel again; the record says its answer (live, capped, or neither word)
    })).catch((e) => ({ ok: false, error: String(e && e.message) })).then((r) => {
      if (!r || !r.ok) { if (live()) { viewer.watch = null; xFollow(relay, viewer); say({ targetId: null, refused: 'unreadable', ...(r && r.code ? { why: String(r.code) } : {}), error: String((r && r.error) || 'the tab could not be shown') }); } return; } // live-watch-polish G5: `why` = the capture's code
      if (live() && seq === viewer.watchSeq) w.stop = r.close; else { try { r.close(); } catch { /* ended */ } }
      // 主开发 r4689: on an engine that states AND measures tabWatch the keeper asked the kernel to draw this tab — `live` (a moving
      // picture: the page told the one effect) or the kernel's cap (`capped`: its limit, a count only — which tabs or whose, never)
      if (live() && seq === viewer.watchSeq && r.tabWatch && !w.told) { w.kw = kwOf(r.tabWatch); if (w.kw) say({ targetId: id, mode: w.mode, ...w.kw }); } // r4808: a told answer (a reopen's) is newer than this snapshot
    });
  }
  // ── LANE BROWSER-X-IN-WINDOW (design q-026 r1 §2.1 / §3 row B2): THE X PICTURE'S TICKET + THE WINDOW'S FIT ──
  // A live view of a browser on the X road (the keeper's Chrome on its display session) draws the browser's OWN WINDOW through the
  // display session's xpra stream — the ONE desktop bridge. That socket names itself with a TICKET minted here for ONE viewer of
  // THIS relay (never an agent's token): the desktop bridge's browser-display source asks `xSeat(dsId, ticket)` — 'active' only
  // while that viewer holds the browser's input side (THE takeover: the keeper's lease, unchanged), 'watch' otherwise (its input
  // cut, its keymap / display size / window geometry held for its takeover — the bridge's x5 machinery). The agent's verbs stay CDP.
  const xTickets = new Map(); // ticket → { relayKey, viewerId, profileId, dsId, at }
  const xSeatListeners = new Set();
  const xRoadOf = (relay) => { try { const pid = relay && relay.target && relay.target.profileId; return !!(pid && keeper && typeof keeper.pictureSourceFor === 'function' && keeper.pictureSourceFor(pid).source === 'x'); } catch { return false; } };
  const holderKeyOf = (relay) => (isHuman(relay) ? String(relay.target.key || '') : String(relay.browserKey || ''));
  /** HOTFIX cure r2 (主开发 22:13Z — step seven went red on real xpra): «MOVED» BY THE TAB'S OWN CDP WINDOW (PURE
   *  PIC.xFollowVerdict). The keeper finds a tab's X row by its CDP window's bounds; a new window's row can be missing for seconds
   *  while the OLD window still matches, so the bounds match only FINDS a row. A tab whose X window is not told yet is WAITED FOR,
   *  SAID: the page shows its own picture of the tab and says it waits («waiting-window»), the keeper looked at again with FRESH rows
   *  (X_LOOK_MS, the last repeating) under the sequence guard, one look chain per viewer, none outliving its relay or viewer; at the
   *  bound (X_WAIT_BOUND_MS, near ten seconds) «untold-tab»: it could not be shown as a window, and the page stays on its own picture.
   *  The follows of a burst of tab flips are coalesced: one keeper ask per viewer per X_FOLLOW_COALESCE_MS. */
  const X_LOOK_MS = Object.freeze(Array.isArray(xFollowRetryMs) && xFollowRetryMs.length ? xFollowRetryMs.map(Number) : [250, 600, 1100, 1500]);
  const X_WAIT_BOUND_MS = Number.isFinite(Number(xWaitBoundMs)) && Number(xWaitBoundMs) > 0 ? Number(xWaitBoundMs) : 10000;
  const X_FOLLOW_COALESCE_MS = 80;
  /** law 2: a ticket minted for a tab that is NOT this holder's (a person's chip on another conversation's tab) draws that window
   *  and never sizes it — its seat is 'watch' whatever pane rules (the other holder keeps its window's size) */
  function foreignOf(relay, viewer, tid) {
    if (!viewer.watch || !tid) return false;
    let owners = {}; try { owners = (JSON.parse(relay.lastOwners || '{}') || {}).owners || {}; } catch { owners = {}; }
    return owners[String(tid).toUpperCase()] !== (isHuman(relay) ? 'you' : 'agent');
  }
  async function xTicketFor(relay, viewer, { follow = false, look = 0, fresh = false } = {}) {
    // law 3: an ask the page made is ALWAYS answered — every answer clears it (`xOwed`, set by the page's own `x-ticket`)
    const say = (m) => { if (relay.viewers.get(viewer.id) === viewer) { viewer.xOwed = false; send(viewer.ws, { type: 'x-ticket', ...m }); } };
    if (viewer.agent) return say({ ok: false, code: 'not_yours', error: 'an agent never draws the browser window — its verbs are its own' });
    const pid = relay.target && relay.target.profileId;
    if (!pid || !keeper || typeof keeper.xWindowFor !== 'function') return say({ ok: false, code: 'screencast', why: 'not-running' });
    // hotfix 2026-11-17: the window of the tab THIS viewer shows (its watched tab, else the agent's) — asked again when that tab moves
    const tid = PIC.xShownTarget({ watch: viewer.watch, activeTarget: relay.activeTarget });
    const seq = viewer.xSeq = (viewer.xSeq || 0) + 1;
    let x = null; try { x = await keeper.xWindowFor(pid, { browserKey: holderKeyOf(relay), targetId: tid, fresh }); } catch (e) { x = { wid: null, why: 'unreadable', error: String(e && e.message) }; }
    if (seq !== viewer.xSeq || relay.viewers.get(viewer.id) !== viewer) return; // a later ask answers this viewer
    if (follow && viewer.xOwed) follow = false; // law 3: a follow that superseded the page's own ask answers it as the ask would
    const src = x && x.source;
    if (!src || src.source !== 'x') { viewer.xWait = null; return say({ ok: false, code: 'screencast', why: (src && src.why) || (x && x.why) || 'not-running', source: src || null }); }
    // cure r3 (主开发 22:36Z): a relay can OUTLIVE its browser's run (a restart keeps the leases; agent-browser's stream stays up), and a
    // new Chrome hands out the same X ids under new CDP windows — the minted windows are kept PER RUN (the keeper's instance), and a
    // ticket of another run is no ticket for the verdict: a new run's answer MINTS, never waits for an X id the old run owned
    const inst = x.instance != null ? String(x.instance) : '';
    const cur0 = xTicketOf(relay, viewer), cur = cur0 && String(cur0.inst || '') === inst ? cur0 : null;
    if (!relay.xCdpOfWid) relay.xCdpOfWid = new Map();
    const verdict = PIC.xFollowVerdict({ ticket: cur, answer: x, tid, known: relay.xCdpOfWid.get(inst) || null });
    if (follow && verdict === 'same') { // the same window holds the tab on show: the picture is right, nothing re-issued, nothing said
      viewer.xWait = null;
      if (cur && String(cur.targetId || '') !== String(tid || '')) { cur.targetId = tid; cur.foreign = foreignOf(relay, viewer, tid); noteXSeats(relay); }
      return;
    }
    if (verdict === 'wait') { // its window is not told yet — WAITED FOR, SAID, bounded
      if (!viewer.xWait || viewer.xWait.tid !== tid) viewer.xWait = { tid, since: now(), said: false };
      const w = viewer.xWait;
      if (now() - w.since < X_WAIT_BOUND_MS) {
        if (!w.said || viewer.xOwed) { // said once per wait (and again to an ask of the page's own — law 3)
          w.said = true; if (cur) dropXTickets(relay, viewer);
          log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id} waits for the window of the tab on show ${String(tid || '?').slice(0, 8)} (the keeper: ${x.wid == null ? (x.why || 'no window') : `row ${x.wid}, another CDP window's`}, CDP window ${x.windowId}) — the page's picture meanwhile, said`);
          say({ ok: false, code: 'screencast', why: 'waiting-window', source: src });
        }
        const d = X_LOOK_MS[Math.min(look, X_LOOK_MS.length - 1)];
        const t = setTimeout(() => { if (seq === viewer.xSeq && relay.viewers.get(viewer.id) === viewer && relays.get(relay.key) === relay) xTicketFor(relay, viewer, { follow: true, look: look + 1, fresh: true }); }, d);
        if (t.unref) t.unref();
        return;
      }
      viewer.xWait = null; if (cur) dropXTickets(relay, viewer);
      log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id}: the window of the tab on show ${String(tid || '?').slice(0, 8)} could not be told on the display within ${Math.round(X_WAIT_BOUND_MS / 1000)} s (${look} looks) — the page's picture, said`);
      return say({ ok: false, code: 'screencast', why: 'untold-tab', source: src });
    }
    viewer.xWait = null;
    if (follow && cur) log.log?.(`[browser-live] ${relay.key}: viewer ${viewer.id}'s X picture follows the tab on show ${String(tid || '?').slice(0, 8)} — window ${x.wid} (was ${cur.wid})`);
    dropXTickets(relay, viewer, { quiet: true }); // ONE ticket per viewer: a new ask replaces its old one
    const ticket = 'xt-' + crypto.randomBytes(18).toString('hex');
    if (xTickets.size > 256) { const oldest = xTickets.keys().next().value; xTickets.delete(oldest); }
    const cdpWin = WIN.windowIdOf(x.windowId); // HOTFIX cure r4: THE ONE reader — '' or no number = no window, never window 0 or NaN
    if (cdpWin != null) { // per run: the current run's map, the older runs' dropped (one map per run, two at most)
      if (!relay.xCdpOfWid.has(inst)) { relay.xCdpOfWid.set(inst, new Map()); while (relay.xCdpOfWid.size > 2) relay.xCdpOfWid.delete(relay.xCdpOfWid.keys().next().value); }
      const m = relay.xCdpOfWid.get(inst); m.set(WIN.windowIdOf(x.wid), cdpWin); if (m.size > 64) m.delete(m.keys().next().value);
    }
    xTickets.set(ticket, { relayKey: relay.key, viewerId: viewer.id, profileId: String(pid), dsId: String(src.displaySession), wid: x.wid, cdpWin, inst, targetId: tid, foreign: foreignOf(relay, viewer, tid), at: now() });
    say({ ok: true, ticket, displaySession: src.displaySession, wid: x.wid, source: src, seat: xSeatFor(relay, viewer.id) });
    noteXSeats(relay); // the bridge (re)judges its sockets; every viewer of this relay hears its seat
  }
  /** this viewer's live ticket row (one per viewer) — null when it holds none */
  function xTicketOf(relay, viewer) { for (const t of xTickets.values()) if (t.relayKey === relay.key && t.viewerId === viewer.id) return t; return null; }
  /** a viewer's seat with law 2: a FOREIGN ticket (another holder's tab) watches, whatever pane rules */
  function xSeatFor(relay, viewerId) { for (const t of xTickets.values()) if (t.relayKey === relay.key && t.viewerId === viewerId && (t.foreign || xLeft(relay, t))) return 'watch'; return xSeatOf(relay, viewerId); }
  /** row B-b134: the hub moved the view to a tab, and this ticket still draws the window of the one that was left: whoever drives does not
   *  type into it (the follow gives them the new tab's window, or says that it waits for it). */
  const xLeft = (relay, t) => relay.mode === 'takeover' && !!relay.movedTab && relay.movedTab === onShow(relay) && String(t.targetId || '').toUpperCase() !== relay.movedTab;
  /** hotfix 2026-11-17: every viewer that asked for the X picture asks again for the window of the tab it shows (re-issued only when
   *  it moved) — a viewer that left or never asked is skipped; a burst of tab flips is ONE keeper ask per viewer (coalesced) */
  function xFollow(relay, only = null) {
    for (const v of (only ? [only] : [...relay.viewers.values()])) {
      if (!v || v.agent || !v.xWanted || relay.viewers.get(v.id) !== v || v.xFollowTimer) continue;
      v.xFollowTimer = setTimeout(() => { v.xFollowTimer = null; if (relay.viewers.get(v.id) === v) xTicketFor(relay, v, { follow: true }); }, X_FOLLOW_COALESCE_MS);
      if (v.xFollowTimer.unref) v.xFollowTimer.unref();
    }
  }
  function dropXTickets(relay, viewer, { quiet = false } = {}) {
    let n = 0; for (const [k, t] of xTickets) if (t.relayKey === relay.key && t.viewerId === viewer.id) { xTickets.delete(k); n++; }
    if (n && !quiet) noteXSeats(relay);
  }
  /** The ruling pane of the X picture while nobody drives (FIT.fitTarget: a claim, else the largest visible one) — its viewer id. */
  const xRulerOf = (relay) => { const v = FIT.fitTarget({ fits: [...relay.fits.values()], holder: null, mode: 'watch', claim: relay.fitClaim, fixed: null }); return v ? v.viewerId : null; };
  /** The seat of ONE viewer of a relay on the X picture: 'active' (it drives: input + the window's geometry), 'size' (nobody drives
   *  and its pane rules: the geometry only — xpra's own configure-window sizes Chrome's window to it), else 'watch'. */
  const xSeatOf = (relay, viewerId) => (relay.mode === 'takeover' ? (relay.holder === viewerId ? 'active' : 'watch') : xRulerOf(relay) === viewerId ? 'size' : 'watch');
  /** The desktop bridge's per-packet question for a display-for-browser socket: its ticket's viewer's seat ('watch' for a stranger).
   *  lane desktop-x-seat-browser (ONE PERSON, ONE SEAT): a socket with NO ticket — the desktop window's own view of the display —
   *  is PURE PIC.deskSeat's: 'input' when a PERSON opened it (`person`, the bridge's verdict: no agent token) while `profileId`'s
   *  browser has its human holder (browse yourself, driving or away — the keeper's `humanOf`) and it is his ELECTED socket
   *  (`elected`, the wiring's: one person, one seat — r2), else 'watch'. 'input' reaches xScope's windows only (the bridge). */
  function xSeat(dsId, ticket, { profileId = null, person = false, elected = true } = {}) {
    const t = xTickets.get(String(ticket || ''));
    if (!t) { const human = humanHolds(profileId); if (human && person) xScope(profileId); return PIC.deskSeat({ viewerId: ticket, person, human, elected }); }
    if (t.dsId !== String(dsId || '')) return 'watch';
    const relay = relays.get(t.relayKey);
    if (!relay || !relay.viewers.has(t.viewerId)) return 'watch';
    return t.foreign || xLeft(relay, t) ? 'watch' : xSeatOf(relay, t.viewerId); // hotfix cure r1, law 2: another holder's tab is drawn, never sized
  }
  /** r2 (never silent): WHY a ticketless socket watches (PURE PIC.deskSeatWhy — 'other-window' / 'not-browsing' / 'watch-mode';
   *  null = seated); a ticket's viewer: null (the live view tells its own). */
  function xSeatWhy(dsId, ticket, { profileId = null, person = false, elected = true } = {}) {
    if (xTickets.has(String(ticket || ''))) return null;
    return PIC.deskSeatWhy({ viewerId: ticket, person, human: humanHolds(profileId), elected });
  }
  // ── r2 (MAJOR A): THE INPUT SEAT'S REACH — r3: its ROOT, his window (the keeper's xScopeFor; his transients and the popups his
  // acts open are the bridge's, from xpra's announcements), per browser, CACHED: the bridge asks per packet (sync); his window
  // not told yet or his holding beginning ask the keeper again (one read at a time); an answer that changed re-seats that display ──
  const xScopes = new Map(); // profileId → { scope: {wid, wids:Set, rects, known:Set} | null, asking: bool, again: bool, at }
  const sameScope = (a, b) => !!a && !!b && a.wids.size === b.wids.size && [...a.wids].every((w) => b.wids.has(w)) && JSON.stringify(a.rects) === JSON.stringify(b.rects);
  /** The reach of `profileId`'s human holder now: {wids, rects, known} (Sets of numbers) or null (not read yet / nobody browses). */
  function xScope(profileId) {
    const pid = String(profileId || '');
    if (!pid) return null;
    const e = xScopes.get(pid);
    if (!e) { askXScope(pid, 'first ask'); return null; }
    return e.scope;
  }
  function askXScope(profileId, why = 'asked') {
    const pid = String(profileId || '');
    if (!pid || !keeper || typeof keeper.xScopeFor !== 'function') return;
    let e = xScopes.get(pid);
    if (!e) { e = { scope: null, asking: false, again: false, at: 0 }; xScopes.set(pid, e); }
    if (e.asking) { e.again = true; return; }
    const h = (() => { try { return typeof keeper.humanOf === 'function' ? keeper.humanOf(pid) : null; } catch { return null; } })();
    if (!h || !h.browserKey) { const had = !!e.scope; e.scope = null; if (had) noteHumanSeat(pid); return; }
    e.asking = true;
    Promise.resolve().then(() => keeper.xScopeFor(pid, { browserKey: h.browserKey })).then((r) => {
      const next = r && Array.isArray(r.wids) && r.wids.length ? { wid: Number.isInteger(Number(r.wid)) && r.wid != null ? Number(r.wid) : Number(r.wids[0]), wids: new Set(r.wids.map(Number)), rects: (r.rects || []).map((x) => ({ wid: Number(x.wid), x: Number(x.x), y: Number(x.y), w: Number(x.w), h: Number(x.h) })), known: new Set((r.known || []).map(Number)) } : null;
      const changed = !(next ? sameScope(e.scope, next) : !e.scope);
      e.scope = next; e.at = now();
      if (changed) { log.log?.(`[browser-live] ${pid}: his desktop input seat reaches ${next ? `his window ${next.wid} (its transients and the popups his acts open follow it in the bridge)` : 'no window (his window could not be told on the display)'} (${why})`); noteHumanSeat(pid); }
    }, (err) => { log.warn?.(`[browser-live] ${pid}: his window's reach could not be read (${why}) — ${err && err.message}`); }).finally(() => {
      e.asking = false;
      if (e.again) { e.again = false; askXScope(pid, 'asked again'); }
    });
  }
  /** Does this profile's browser have its HUMAN holder now (browse yourself — the keeper's row; ended ⇒ none)? */
  function humanHolds(profileId) { try { return !!profileId && !!keeper && typeof keeper.humanOf === 'function' && !!keeper.humanOf(String(profileId)); } catch { return false; } }
  /** His holding began / ended ⇒ the display session of that browser re-seats its sockets at once (the desktop window's view of it
   *  takes or loses his input; the keymap it sent while watching reaches xpra first — the bridge's held replay). */
  function noteHumanSeat(profileId) {
    let ds = null; try { const v = keeper && typeof keeper.pictureSourceFor === 'function' ? keeper.pictureSourceFor(String(profileId || '')) : null; ds = v && v.source === 'x' ? v.displaySession : null; } catch { ds = null; }
    if (!ds) return;
    for (const fn of [...xSeatListeners]) { try { fn(String(ds)); } catch (e) { log.warn?.(`[browser-live] the X seat listener threw — ${e && e.message}`); } }
  }
  /** Every display session a relay's tickets draw re-applies its seats (a takeover, a handback, a view gone, a new ruling pane) —
   *  and each ticket's viewer is told ITS seat (its X view sizes the window only as the ruler). */
  function noteXSeats(relay) {
    const ds = new Set(); for (const t of xTickets.values()) if (t.relayKey === relay.key) { ds.add(t.dsId); const v = relay.viewers.get(t.viewerId); if (v) send(v.ws, { type: 'x-seat', seat: t.foreign || xLeft(relay, t) ? 'watch' : xSeatOf(relay, t.viewerId) }); }
    for (const id of ds) for (const fn of [...xSeatListeners]) { try { fn(id); } catch (e) { log.warn?.(`[browser-live] the X seat listener threw — ${e && e.message}`); } }
  }
  /** THE WINDOW'S FIT on the X road: the ruling pane's OWN X view sizes Chrome's window with xpra's configure-window (the desktop
   *  app window's fit ladder and DPR rule — MEASURED: a CDP resize moves Chrome's window but not xpra's corral, which then went
   *  back to the window's first geometry); here only WHO rules is decided and said. Never `set viewport`. */
  async function runXFit(relay, why) {
    const ruler = relay.mode === 'takeover' ? relay.holder : xRulerOf(relay);
    if (relay.xRuler !== ruler) { relay.xRuler = ruler; noteXSeats(relay); log.log?.(`[browser-live] ${relay.key}: the X picture's ruling pane is viewer ${ruler === null ? 'none' : ruler} (${why})`); }
    const v = FIT.fitTarget({ fits: [...relay.fits.values()], holder: relay.holder, mode: relay.mode, claim: relay.fitClaim, fixed: null });
    if (v && relays.get(relay.key) === relay) { const k = `${v.viewerId}|${v.width}x${v.height}`; if (relay.xFitAt !== k) { relay.xFitAt = k; broadcastFit(relay, { state: 'fitted', width: v.width, height: v.height, viewerId: v.viewerId, rule: v.rule, x: true }); } }
  }
  function onViewerMessage(relay, viewer, d) {
    let msg = null; try { msg = JSON.parse(typeof d === 'string' ? d : d.toString()); } catch { send(viewer.ws, { type: 'refused', code: 'bad-message', error: 'not JSON' }); return; }
    if (msg && msg.type === 'passkey-cancel') { cancelPasskeyFor(relay, viewer); return; } // lane browser-passkey: the banner's ONE button
    if (msg && msg.type === 'passkey-retry') { retryPasskey(relay, viewer); return; } // acceptance r2 of lane passkey-browse-yourself: the gave-up line's Retry — a fresh arm, then its reply (r1505)
    if (msg && msg.type === 'prompt-answer') { answerPromptFor(relay, viewer, msg); return; } // lane browser-ui-prompts: the sign-in boxes / Dismiss — the message is never kept, traced or logged
    if (msg && msg.type === 'x-ticket') { if (holderRefused(relay, viewer)) return; viewer.xWanted = true; viewer.xOwed = true; xTicketFor(relay, viewer); return; } // lane browser-x-in-window (B2): the X picture's ticket for THIS viewer
    if (msg && msg.type === 'dialog-answer') { answerDialog(relay, viewer, msg); return; } // lane browser-stuck: the user's Accept / Dismiss on a page dialog (any viewer — the user's own chrome, not a forwarded page input)
    if (isHolder(relay)) {   // row B-98ea unit 2b / 2c: a pane report is ignored, every unlisted message refused by name (take over, input, hand back pass)
      const hv = S.viewerMessageVerdict(msg, { holder: relay.holder, viewerId: viewer.id, mode: relay.mode });
      if (hv.kind === 'fit') return;
      if (!HOLDER_VIEW_KINDS.includes(hv.kind)) { holderRefused(relay, viewer); return; }
    }
    const v = S.viewerMessageVerdict(msg, { holder: relay.holder, viewerId: viewer.id, mode: relay.mode });
    if (v.kind === 'config') { if (v.maxFps !== undefined) { viewer.maxFps = v.maxFps; pushMaxFps(relay); armTrail(relay, viewer); } send(viewer.ws, { type: 'config-ack', maxFps: viewer.maxFps, upstreamMaxFps: relay.upstreamMaxFps }); return; } // lane S4: a viewer back from 2 fps (a hidden tab) catches up on the latest frame
    // lane S4: the view verbs — a pane report (the page follows the ruling pane) and "send me a fresh picture"
    if (v.kind === 'fit') {
      const rep = FIT.fitReport(msg);
      if (!rep) { send(viewer.ws, { type: 'refused', code: 'bad-message', error: 'a fit report carries a positive width and height' }); return; }
      relay.fits.set(viewer.id, { viewerId: viewer.id, width: rep.width, height: rep.height, dpr: rep.dpr, visible: rep.visible, place: rep.place || null, at: now() });
      // lane launch-picture-size: a FIXED size takes no "Fit here" / "Fit to this window" — refused BY NAME, saying where to change
      // it (the pane's report itself still counts: the size comes back to the panes once it is unfixed)
      const pinned = rep.claim || rep.force ? FIT.fixedRefusal(fitStateOf(relay).fixed) : null;
      if (pinned) send(viewer.ws, { type: 'refused', ...pinned });
      // lane live-input: "Fit here" = this view CLAIMS the page's size (the latest claim wins; hiding or leaving ends it)
      if (rep.claim && rep.visible && !pinned) relay.fitClaim = viewer.id;
      else if (!rep.visible && relay.fitClaim === viewer.id) relay.fitClaim = null;
      scheduleFit(relay, pinned ? 'report' : rep.force ? 'force' : rep.claim ? 'claim' : 'report', { force: rep.force && !pinned });
      return;
    }
    if (v.kind === 'refresh') {
      if (viewer.sentSeq < relay.frameSeq && mayShow(relay)) { sendFrame(viewer.ws, relay.lastFrame); viewer.lastFrameAt = now(); viewer.sent++; viewer.sentSeq = relay.frameSeq; }
      if (now() - relay.lastRefreshAt >= FIT.REFRESH_EVERY_MS) { relay.lastRefreshAt = now(); captureFresh(relay, 'refresh'); }
      return;
    }
    if (v.kind === 'ack') return;
    if (v.kind === 'ping') { send(viewer.ws, { type: 'pong', at: now() }); return; }
    // lane ui-needs-a-button (主开发 Q2): a STOP is the PERSON's press — the message mints it from the page the handshake proved
    if (v.kind === 'tab-act' && !v.refusal && v.act === 'stop') { const sr = stopRefusalOf(viewer, v, isPress(pressOf(viewer.page, 'WS /api/browser/stream tab-act stop'))); if (sr) { send(viewer.ws, sr); return; } }
    if (v.kind === 'tab-act') { if (v.refusal) send(viewer.ws, v.refusal); else tabActFor(relay, viewer, v); return; } // lane browser-resume C: the tab row's switch / ✕
    if (v.kind === 'watch-tab') { viewerWatch(relay, viewer, v.targetId); return; } // lane browser-windows (U3): a watching viewer's chip moves ITS view
    if (v.kind === 'input') {
      // lane S2 (naive study 2 T4): a record carrying `rid` is ANSWERED — an input-receipt from the browser's own
      // reply (a mediated lease: the credit minted here BEFORE the forward is what lets the user's own input past the
      // mediator's paused fence), or from the stream server's write (a direct lease), or the refusal. Never silence.
      const rid = Number.isInteger(msg.rid) ? msg.rid : null;
      const receipt = (r) => { if (rid !== null) send(viewer.ws, { type: 'input-receipt', rid, ok: !!r.ok, via: r.via || null, code: r.code || null, error: r.error || null, ...(Number.isFinite(r.landed) ? { landed: r.landed } : {}), ...(r.dropped ? { dropped: r.dropped } : {}) }); }; // lane live-input: a text act says how much landed (and a line break it could not type)
      if (credentialView(viewer)) { const w = 'input is the user\'s — a view opened with a bearer token cannot send it'; send(viewer.ws, { type: 'refused', code: 'agent_forbidden', error: w }); receipt({ ok: false, code: 'agent_forbidden', error: w }); return; } // B-1327
      if (v.forward && unseenBy(relay, viewer)) { receipt({ ok: false, code: 'moved_unseen', error: 'the view was just connected to this browser again and no picture of it was shown yet' }); return; } // r15416 (a): never a press on a tab this person's window does not show
      if (v.forward && ['mouseReleased', 'touchEnd', 'touchCancel'].includes(msg.eventType)) noteButtons(relay, msg); // row B-b134: a button (a finger) let go is not held any more, whether its release is forwarded or refused below
      if (v.forward && between(relay)) { receipt(S.tabMovingReceipt()); return; } // row B-b134: the view follows the agent's report under the person who drives: no input crosses it
      if (v.forward && relay.anchor && relay.anchor.switched) { receipt(S.tabSwitchedReceipt(relay.anchor)); return; } // verify r3: the takeover is on another tab than the one on show — nothing forwarded, said by name
      { const pid = v.forward && dialogs && typeof dialogs.blockingOn === 'function' ? relayProfileId(relay) : null; const blk = pid ? dialogs.blockingOn(pid, relay.activeTarget ? [relay.activeTarget] : null) : null; if (blk) { receipt({ ok: false, code: 'surface_blocking', error: 'a browser prompt holds the page — answer it in the bar above first' }); return; } } // lane browser-surfaces: while a BLOCKING surface stands, input never reaches the page
      if (waitingPress(relay, viewer.id)) { receipt(S.tabMovingReceipt()); return; } // row B-b134: this person's Take over waits for the view to reach the agent's tab — no input crosses the move
      if (v.forward && unseenTab(relay, viewer)) { receipt(S.tabMovingReceipt()); pictureOwed(relay); return; } // row B-b134: …nor reaches a tab this person's window does not show yet
      if (v.forward && relay.upstream && relay.upstream.readyState === 1) {
        // lane live-input: every input of the holder goes through ONE ordered pipeline — a text act is cut into the
        // `char` records the browser accepts (S.textRecords, ≤ 3 UTF-16 units each) and its chunks keep their place
        // among the keys and clicks around them; ONE receipt answers the whole act
        if (v.text) enqueueText(relay, msg.text, receipt);
        else { noteButtons(relay, msg); relay.inq.push({ kind: 'rec', record: S.withoutRid(msg), receipt }); pumpInput(relay); } // what goes upstream — and what the credit is bound to (lane S2 verify)
        if (isHuman(relay)) noteActs(relay, S.withoutRid(msg)); // BROWSE YOURSELF: his input becomes ACTS on the recorder's taps (never the text)
        const t = now();
        if (t - relay.lastInputNoteAt >= INPUT_NOTE_MS) { relay.lastInputNoteAt = t; try { if (isHuman(relay)) keeper?.noteHumanInput?.(relay.target.key, t); else keeper?.noteUserInput?.(relay.browserKey, relay.target.profileId || null, t); } catch { /* optional */ } }
      } else {
        const r = v.refusal || { type: 'refused', code: 'watch-mode', error: 'no upstream' }; // (the pre-S2 shape: the view does not toast a per-key refusal — the receipt below says it once in the bar)
        send(viewer.ws, r);
        receipt({ ok: false, code: v.forward ? 'no-upstream' : (r.code || 'watch-mode'), error: v.forward ? 'the browser stream is not connected' : r.error });
      }
      return;
    }
    // P3 (§4.3): the control verbs
    if (v.kind === 'takeover') {
      if (credentialView(viewer)) { send(viewer.ws, { type: 'refused', code: 'agent_forbidden', error: 'taking over is the user\'s press — a view opened with a bearer token cannot make it', mode: relay.mode, verb: 'takeover' }); return; } // B-1327
      pressTakeover(relay, viewer, { here: msg.here === true }); // row B-b134: begun at once, or after the view reached the tab the agent asked about
      return;
    }
    if (v.kind === 'handback') {
      // lane owner-press-attended r2 (the live view is an attended door): a view a BEARER opened never presses Hand back (an
      // explicit handback is an attended turn). r3: THIS message is the person's act — its press is minted here, from the
      // page the handshake proved, and bound to this message's chain (write-origin pressOf); never one kept on the socket
      if (viewer.bearer) { send(viewer.ws, { type: 'refused', code: 'agent_forbidden', error: 'Hand back is the user\'s press — a view opened with a bearer token cannot make it', mode: relay.mode }); return; }
      if (isHolder(relay)) relay.handbackNote = typeof msg.note === 'string' && msg.note.trim() ? msg.note.slice(0, 500) : null;   // row B-98ea unit 2c (r8718 line 4): the owner's note rides THIS press (handbackFor takes it once)
      const r = handbackFor(relay, viewer.id, 'explicit', v.expectWakes, pressOf(viewer.page, 'WS /api/browser/stream hand-back'));
      if (!r.ok) send(viewer.ws, { type: 'refused', code: r.code || 'not_taken', error: r.error || 'refused', mode: relay.mode, ...(Number.isInteger(r.wakes) ? { wakes: r.wakes } : {}) }); // r6 A-F9: wake_count_changed carries the count now
      else send(viewer.ws, { type: 'mode-ack', ok: true, mode: relay.mode, mine: false, heldMs: r.heldMs || 0 });
      return;
    }
    // lane P verify (finding 3): a FOLD-BACK of the window the user drives — the holder hands its controls to
    // another view of THIS relay (same session, same browser); the closing view then hands nothing back
    // BROWSE YOURSELF (B-6ae8, the owner 6): "Continue here" — THIS window of his takes his tab's controls from his other
    // live window (the receiver-initiated pass: one holder always); nobody holding them ⇒ a plain take. His windows only.
    if (v.kind === 'claim') {
      if (!isHuman(relay) || !keeper || typeof keeper.humanPass !== 'function') { send(viewer.ws, { type: 'refused', code: 'not_yours', error: 'only a browsing window of yours can take its controls here', mode: relay.mode }); return; }
      const r = relay.holder !== null && relay.holder !== viewer.id && relay.viewers.has(relay.holder) ? keeper.humanPass({ key: relay.target.key, from: relay.holder, to: viewer.id }) : keeper.humanTake({ key: relay.target.key, viewerId: viewer.id, holderAlive: false });
      if (!r.ok) send(viewer.ws, { type: 'refused', code: r.code || 'refused', error: r.error || 'refused', mode: relay.mode });
      else send(viewer.ws, { type: 'mode-ack', ok: true, mode: relay.mode, mine: relay.holder === viewer.id });
      return;
    }
    if (v.kind === 'pass') {
      if (relay.holder !== viewer.id) { send(viewer.ws, { type: 'refused', code: 'not_holder', error: 'only the view that is driving can pass the controls on', mode: relay.mode }); return; }
      if (v.to === null || v.to === viewer.id || !relay.viewers.has(v.to)) { send(viewer.ws, { type: 'refused', code: 'no_such_viewer', error: 'the controls pass only to another view of this same browser', mode: relay.mode }); return; }
      let r = null;
      if (isHuman(relay) && keeper && typeof keeper.humanPass === 'function') { r = keeper.humanPass({ key: relay.target.key, from: viewer.id, to: v.to }); }
      else if (keeper && typeof keeper.passControl === 'function') { r = keeper.passControl({ browserKey: relay.browserKey, profileId: relay.target.profileId || null, from: viewer.id, to: v.to, sessionId: relay.sessionId }); if (r.ok && !unsubInput) applyInputState(relay, r.state, 'pass'); }
      else { r = T.decidePass({ state: relay.mode === 'takeover' ? { input: 'user', takenAt: relay.modeSince, takenBy: { viewerId: relay.holder, at: relay.modeSince } } : null, from: viewer.id, to: v.to, now: now() }); if (r.ok) applyInputState(relay, r.state, 'pass'); }
      if (!r.ok) send(viewer.ws, { type: 'refused', code: r.code || 'refused', error: r.error || 'refused', mode: relay.mode });
      else send(viewer.ws, { type: 'mode-ack', ok: true, mode: relay.mode, mine: false, passedTo: v.to });
      return;
    }
    if (v.kind === 'confirm') {
      if (!keeper || typeof keeper.answerConfirmation !== 'function') { send(viewer.ws, { type: 'confirmation-ack', ok: false, id: v.id, decision: v.decision, code: 'unavailable', error: 'confirmations are not available on this server' }); return; }
      keeper.answerConfirmation({ browserKey: relay.browserKey, profileId: relay.target.profileId || null, id: v.id, decision: v.decision, envPairs: relay.envPairs, shown: v.shown })
        .then((r) => { send(viewer.ws, { type: 'confirmation-ack', ok: !!r.ok, id: v.id, decision: v.decision, code: r.ok ? null : (r.code || 'refused'), error: r.ok ? null : (r.error || 'refused') }); if (r.ok && !unsubConfirm) broadcast(relay, { type: 'confirmation-resolved', id: v.id, decision: v.decision }); })
        .catch((e) => send(viewer.ws, { type: 'confirmation-ack', ok: false, id: v.id, decision: v.decision, code: 'internal', error: String(e && e.message) }));
      return;
    }
    send(viewer.ws, v.refusal);
  }
  // ── lane live-input: THE HOLDER'S INPUT PIPELINE ──
  /** One text act (a paste, an IME commit): its chunks queue as ONE item; its receipt says how much landed. */
  function enqueueText(relay, text, receipt) {
    const r = S.textRecords(text);
    if (!r.ok) { receipt({ ok: false, code: r.code, error: r.error }); return; }
    relay.stats.textActs++;
    relay.inq.push({ kind: 'text', records: r.records, idx: 0, receipt, settled: 0, failed: false, landed: 0, dropped: r.dropped || 0, via: null });
    pumpInput(relay);
  }
  /** Forward what the window allows, in order: a direct lease forwards everything at once (the daemon keeps the order);
   *  a mediated one keeps ≤ `inputWindow` records waiting on their credit (the mediator's queue and credit life). */
  function pumpInput(relay) {
    while (relay.inq.length) {
      const it = relay.inq[0];
      if (!relay.upstream || relay.upstream.readyState !== 1) { failQueued(relay, 'upstream_gone', 'the browser stream closed'); return; }
      if (relay.inflight >= inputWindow) return; // a settling credit pumps again
      if (it.kind === 'rec') { relay.inq.shift(); forwardInput(relay, it.record, it.receipt); continue; }
      if (it.failed) { relay.inq.shift(); continue; }
      const rec = it.records[it.idx++];
      if (it.idx >= it.records.length) relay.inq.shift();
      relay.stats.textChunks++;
      forwardInput(relay, rec, (res) => settleTextChunk(it, rec, res), true);
    }
  }
  function settleTextChunk(it, rec, res) {
    if (it.failed) return;
    if (res && res.ok) {
      it.settled++; it.landed += Array.from(rec.text || '').length; it.via = res.via || it.via;
      if (it.settled === it.records.length) it.receipt({ ok: true, via: it.via, landed: it.landed, dropped: it.dropped });
      return;
    }
    it.failed = true; // the rest of this act is not typed after a hole (a half paste is said, never finished around a gap)
    it.receipt({ ...(res || {}), ok: false, code: (res && res.code) || 'refused', landed: it.landed });
  }
  function failQueued(relay, code, error) {
    for (const it of relay.inq.splice(0)) { if (it.kind === 'rec') it.receipt({ ok: false, code, error }); else if (!it.failed) { it.failed = true; it.receipt({ ok: false, code, error, landed: it.landed }); } }
  }
  /** One record upstream: its credit first (a mediated lease — the user's own input passes the paused fence on it), then
   *  the write; `done(receipt)` = the browser's own reply (mediated) or the stream write (direct). `text` = a piece of a text act (the driver
   *  does them one after the other). */
  function forwardInput(relay, record, done, text = false) {
    relay.copyArm = T.armCopyGesture(relay.copyArm, record, now()); // verify: the holder's copy / cut chord (or a press) is the ONE door a page's copy may leave by
    let credit = null;
    try { credit = keeper && typeof keeper.creditUserInput === 'function' ? keeper.creditUserInput(relay.target, record, { targetId: relay.activeTarget || null }) : null; } catch (e) { credit = null; log.warn?.(`[browser-live] ${relay.key}: input credit failed — ${e && e.message}`); } // verify r2: the credit names the tab the user is looking at
    const mediated = !!(credit && typeof credit.then === 'function');
    if (mediated) relay.inflight++; else relay.landAt = S.landedBy(relay.landAt, now(), { text }); // row B-b134: no move of the hub's begins while it is on its way: until the browser's answer, or (no answer comes) its counted landing
    const settle = (r) => { if (!relay.flying.delete(settle)) return; if (mediated) { relay.inflight = Math.max(0, relay.inflight - 1); } try { done(r); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: input receipt failed — ${e && e.message}`); } if (mediated && relays.get(relay.key) === relay) pumpInput(relay); };
    relay.flying.add(settle); // r15380: answered once — by the browser, by the write, or failed by name when the relay moves
    const up = relay.upstream;
    try {
      up.send(JSON.stringify(record), (err) => {
        if (err) { settle({ ok: false, code: 'upstream_gone', error: String(err && err.message || err) }); return; }
        if (mediated) credit.then((r) => settle({ ...r, via: 'browser' }), (e) => settle({ ok: false, code: 'no_reply', error: String(e && e.message) }));
        else settle({ ok: true, via: 'stream' });
      });
    } catch (e) { settle({ ok: false, code: 'upstream_gone', error: String(e && e.message) }); }
  }
  // ── BROWSE YOURSELF (B-6ae8, the owner 3): the user's own acts, recorded like an agent's ──
  /** His forwarded input → ACTS (PURE humanActStep: a click, a drag, a key chord, a typing burst as a LENGTH, a scroll) →
   *  a synthetic `command` + `result` pair on the relay's TAPS only (the recorder; never a viewer, never an agent's card).
   *  Nothing is built while no tap listens (the profile's "Also record my own actions" off, or the trace off). */
  function noteActs(relay, record) {
    if (!relay.taps.size) { relay.acts = null; return; }
    const st = HM.humanActStep(relay.acts, record, now());
    relay.acts = st.state;
    for (const a of st.acts) emitAct(relay, a);
    armActFlush(relay);
  }
  function flushActs(relay, force = false) {
    if (!relay.acts) return;
    const st = HM.humanActFlush(relay.acts, now(), { force });
    relay.acts = st.state;
    if (relay.taps.size) for (const a of st.acts) emitAct(relay, a);
    armActFlush(relay);
  }
  function armActFlush(relay) {
    if (relay.actTimer) { clearTimeout(relay.actTimer); relay.actTimer = null; }
    const due = relay.acts ? HM.humanActDueIn(relay.acts, now()) : null;
    if (due === null) return;
    relay.actTimer = setTimeout(() => { relay.actTimer = null; if (relays.get(relay.key) === relay) flushActs(relay); }, Math.max(5, due + 5));
    if (relay.actTimer.unref) relay.actTimer.unref();
  }
  function emitAct(relay, a) {
    const id = 'hu-act-' + (++relay.actSeq);
    const t = now();
    const cmd = { type: 'command', action: a.action, id, params: { ...a.params }, timestamp: t, holder: 'user' };
    const res = { type: 'result', action: a.action, id, success: true, data: {}, timestamp: t, holder: 'user' };
    for (const m of [cmd, res]) for (const fn of relay.taps) { try { fn(m, null, relay); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: tap failed — ${e && e.message}`); } }
  }
  // ── lane live-input: COPY OUT — the page's own copies, while somebody drives, to the holder ──
  function armCopyWatch(relay) {
    if (!keeper || typeof keeper.watchCopiesFor !== 'function' || relay.mode !== 'takeover') return;
    const want = relay.activeTarget || null;
    if (relay.copyWatch && relay.copyWatch.targetId === want) return;
    disarmCopyWatch(relay);
    const w = { targetId: want, close: null, armed: false, error: null };
    relay.copyWatch = w;
    // an ARMED watch that ends (its tab closed, the browser restarted) is armed again once, on the tab then on show; a watch
    // that could not arm is said once below and left (never a retry storm) — a tab change arms again
    const onEnd = () => { if (relay.copyWatch !== w || !w.armed) return; relay.copyWatch = null; if (relay.mode === 'takeover' && relays.get(relay.key) === relay) setTimeout(() => { if (relay.mode === 'takeover' && !relay.copyWatch && relays.get(relay.key) === relay) armCopyWatch(relay); }, 500); };
    Promise.resolve().then(() => keeper.watchCopiesFor(relay.target, { targetId: want, activeUrl: relay.activeUrl || lastUrlOf(relay), onCopy: (c) => deliverCopy(relay, w, c), onEnd }))
      .catch((e) => ({ ok: false, error: String(e && e.message) }))
      .then((r) => {
        if (relay.copyWatch !== w || relay.mode !== 'takeover' || relays.get(relay.key) !== relay) { if (r && r.ok && r.close) r.close(); return; }
        if (r && r.ok) { w.close = r.close; w.armed = true; w.targetId = r.targetId || want; }
        else { w.error = (r && r.error) || 'unavailable'; log.warn?.(`[browser-live] ${relay.key}: copying out of the page is not available (${w.error}) — a copy in the page stays in the page`); }
      });
  }
  function disarmCopyWatch(relay) { const w = relay.copyWatch; relay.copyWatch = null; relay.copyArm = null; if (w && w.close) { try { w.close(); } catch { /* closing */ } } }
  /** The page copied: the TEXT goes to the viewer who drives — nobody else, never a log line — and ONLY on the holder's own
   *  gesture the bridge forwarded (verify, 2026-09-27: a page's synthetic copy on a timer, or one the agent planted, wrote
   *  the driving user's clipboard with nothing pressed): PURE T.copyDeliverVerdict — a chord / a press arms ONE delivery
   *  for COPY_GESTURE_MS; no arm ⇒ dropped here, counted, nothing leaves the server. The record names its `gesture`. */
  function deliverCopy(relay, w, c) {
    if (relay.copyWatch !== w || relay.mode !== 'takeover' || relay.holder === null) return;
    const t = now();
    if (relay.lastCopy && relay.lastCopy.text === c.text && relay.lastCopy.kind === c.kind && t - relay.lastCopy.at < COPY_DEDUP_MS) return;
    relay.lastCopy = { text: c.text, kind: c.kind, at: t };
    const g = T.copyDeliverVerdict(relay.copyArm, t);
    relay.copyArm = g.arm;
    if (!g.deliver) { relay.stats.copiesDropped++; return; }
    relay.stats.copies++;
    const v = relay.viewers.get(relay.holder);
    if (v) send(v.ws, { type: 'clipboard', kind: c.kind, gesture: g.gesture, text: c.text, length: c.length, truncated: c.length > c.text.length, at: t });
  }
  function pushMaxFps(relay, force = false) {
    // P5: with no viewer the recorder's taps hold the relay at TAP_FPS
    const m = relay.viewers.size ? S.maxFpsAcross([...relay.viewers.values()]) : (relay.taps.size ? TAP_FPS : S.maxFpsAcross([]));
    if (!force && m === relay.upstreamMaxFps) return;
    relay.upstreamMaxFps = m;
    if (relay.upstream && relay.upstream.readyState === 1) { try { relay.upstream.send(JSON.stringify({ type: 'config', maxFps: m })); } catch { /* closing */ } }
  }
  function broadcastViewers(relay) { broadcast(relay, { type: 'viewers', n: relay.viewers.size }); }
  /**
   * lane stream-ping (browser-windows BL-r5-2): a viewer's socket is WATCHED — the ONE keepalive rule (src/ws-keepalive.js,
   * the desktop bridge's 20 s ping / two silent rounds) drops a half-open viewer (no close frame, nothing ever read again)
   * within 2 × keepaliveMs instead of the kernel's TCP timeout, and every close — clean, error or keepalive — leaves ONE
   * named line (who closed, the code, after how long) and runs `dropViewer` exactly as a clean close does: the count falls,
   * the window's watched state follows, the upstream and the other viewers are untouched.
   */
  function watchViewer(relay, viewer) {
    const ws = viewer.ws;
    viewer.keepalive = KA.armKeepalive(ws, { pingMs: keepaliveMs, now, onDrop: (d) => { viewer.closedBy = viewer.closedBy || d.reason; viewer.closeCode = d.code; } });
    ws.on('close', (code) => { if (viewer.closeCode == null) viewer.closeCode = code; dropViewer(relay, viewer); });
    ws.on('error', (e) => { viewer.closedBy = viewer.closedBy || `viewer socket error ${(e && e.code) || (e && e.message) || ''}`.trim(); dropViewer(relay, viewer); });
  }
  function dropViewer(relay, viewer) {
    if (viewer.keepalive) viewer.keepalive.stop();
    if (!relay.viewers.delete(viewer.id)) return;
    if (viewer.watch) stopViewerWatch(relay, viewer, null); // lane browser-windows (U3)
    // THE NAMED CLOSE LINE (the desktop bridge's spelling: closed (<who>) after <n>s)
    log.log?.(`[browser-stream] ${relay.key}: viewer ${viewer.id} closed (${viewer.closedBy || 'the viewer closed its socket'}) after ${Math.round((now() - viewer.since) / 1000)}s, code ${viewer.closeCode == null ? '-' : viewer.closeCode}, ${viewer.sent} frame(s) sent`);
    if (viewer.trailTimer) { clearTimeout(viewer.trailTimer); viewer.trailTimer = null; }
    if (relay.fitClaim === viewer.id) relay.fitClaim = null; // lane live-input: a claim leaves with its view
    if (relay.fits.delete(viewer.id)) scheduleFit(relay, 'viewer-left'); // lane S4: the next pane rules (or nobody: the restore clock)
    dropXTickets(relay, viewer); // lane browser-x-in-window: its X picture's ticket leaves with it
    noteViewers(relay);
    // P3: the holder's window closed ⇒ the controls go back to the agent
    // (`viewer-left`: zero-spend unless browser.announceIdleHandback says so).
    if (relay.holder === viewer.id) { try { handbackFor(relay, viewer.id, 'viewer-left'); } catch (e) { log.warn?.(`[browser-live] ${relay.key}: handback on viewer-left failed — ${e && e.message}`); } }
    if (!relay.viewers.size && !relay.taps.size) { endRelay(relay); return; }
    broadcastViewers(relay);
    pushMaxFps(relay);
  }
  // ── P5 (§4.5): server-side taps ──
  /**
   * Subscribe a server-side listener to the upstream of ONE (session, target):
   * `fn(msg, text, relay)` for every record (frames too), `fn({type:'tap-end'})`
   * when the relay ends. Creates the relay (and its upstream) when none exists;
   * a target that cannot be resolved is a typed `{ok:false, code, error}`.
   * Returns `{ok:true, key, untap}`. The recorder is the only caller.
   */
  async function tap(sessionId, profileRef, fn) {
    const f = sessionFacts(sessionId);
    if (!f) return { ok: false, code: 'not-found', error: `no such live session ${JSON.stringify(sessionId)}` };
    if (f.host) return { ok: false, code: 'unsupported-host', error: `session ${sessionId} runs on host ${JSON.stringify(f.host)} — its stream is not bridged` };
    let set = null, profiles = [];
    if (keeper) { try { set = keeper.setFor(f.browserKey); profiles = keeper.list().profiles; } catch (e) { return { ok: false, code: 'unavailable', error: `keeper unreadable: ${e && e.message}` }; } }
    // naive study 2 (finding 4): a sub-agent's browser is tapped under ITS OWN pairs, which only the keeper holds
    const ck = S.childKeyOfRef(profileRef, f.browserKey);
    const childPairs = ck && keeper && typeof keeper.ephemeralPairsFor === 'function' ? keeper.ephemeralPairsFor(ck) : null;
    const target = S.streamTargetFor({ browserKey: f.browserKey, set, profileRef: profileRef || '', envPairs: f.envPairs, profiles, childPairs });
    if (!target.ok) return { ok: false, code: target.code, error: target.error };
    const key = relayKeyFor(sessionId, target);
    let relay = relays.get(key);
    if (!relay) { relay = createRelay(key, sessionId, target); relays.set(key, relay); }
    relay.taps.add(fn);
    if (!relay.viewers.size) pushMaxFps(relay);
    const untap = () => {
      if (!relay.taps.delete(fn)) return;
      if (relays.get(key) !== relay) return;
      if (!relay.viewers.size && !relay.taps.size) endRelay(relay);
      else pushMaxFps(relay);
    };
    await relay.ensureUpstream();
    if (relays.get(key) !== relay) return { ok: false, code: 'ended', error: 'the relay ended while its upstream was connected', untap };
    return { ok: true, key, untap, target: { kind: target.kind, profileId: target.profileId || null, child: !!target.child, browserKey: target.browserKey || null } };
  }
  /** BROWSE YOURSELF (B-6ae8): the recorder's tap on the USER's own browsing (his relay `human:<key>`, created when none —
   *  a tap never starts a browser: the keeper names the target only while his holder is on a live browser). */
  async function tapHuman(key, fn) {
    if (!keeper || typeof keeper.humanTargetFor !== 'function') return { ok: false, code: 'unavailable', error: 'not available' };
    const target = keeper.humanTargetFor(key);
    if (!target || !target.ok) return { ok: false, code: (target && target.code) || 'not-found', error: (target && target.error) || 'not browsing' };
    const rk = 'human:' + target.key;
    let relay = relays.get(rk);
    if (!relay) { relay = createRelay(rk, null, target); relays.set(rk, relay); }
    relay.taps.add(fn);
    if (!relay.viewers.size) pushMaxFps(relay);
    const untap = () => {
      if (!relay.taps.delete(fn)) return;
      if (relays.get(rk) !== relay) return;
      if (!relay.taps.size) relay.acts = null;
      if (!relay.viewers.size && !relay.taps.size) endRelay(relay);
      else pushMaxFps(relay);
    };
    await relay.ensureUpstream();
    if (relays.get(rk) !== relay) return { ok: false, code: 'ended', error: 'the relay ended while its upstream was connected', untap };
    return { ok: true, key: rk, untap, target: { kind: 'human', profileId: target.profileId, key: target.key, browserKey: target.key } };
  }
  /** row B-98ea unit 2c (r8718 line 1): THE HOLDER TAP — the recorder's seam on a linked VibeSpace's holder's own relay
   *  (`holder:<key>|<profile>`), the person's own tap's shape: the keeper names the target (holderTargetFor — its lease, its peer
   *  facts, the link engine's live word), a tap keeps the relay with no viewer, the relay's own witness ends it (a tap-end) */
  async function tapHolder(holderKey, profileId, fn) {
    if (!keeper || typeof keeper.holderTargetFor !== 'function') return { ok: false, code: 'unavailable', error: 'not available' };
    const target = keeper.holderTargetFor(holderKey, profileId);
    if (!target || !target.ok) return { ok: false, code: (target && target.code) || 'not-found', error: (target && target.error) || 'not holding' };
    const rk = relayKeyFor(null, target);
    let relay = relays.get(rk);
    if (!relay) { relay = createRelay(rk, null, target); relays.set(rk, relay); }
    relay.taps.add(fn);
    if (!relay.viewers.size) pushMaxFps(relay);
    const untap = () => {
      if (!relay.taps.delete(fn)) return;
      if (relays.get(rk) !== relay) return;
      if (!relay.viewers.size && !relay.taps.size) endRelay(relay);
      else pushMaxFps(relay);
    };
    await relay.ensureUpstream();
    if (relays.get(rk) !== relay) return { ok: false, code: 'ended', error: 'the relay ended while its upstream was connected', untap };
    // r9069 (c): the target carries the holder's OWN namespace and session (the keeper's holderTarget) — the recorder's box probe runs
    // `get box` on that session over the holder's scoped road (keeper.leaseCliOpts(profile, holderKey)), never the CLI's default
    // session over the browser's raw address
    return { ok: true, key: rk, untap, target: { kind: 'attachment', holder: true, profileId: target.profileId, holderKey: target.holderKey, browserKey: target.browserKey, ns: target.ns, sessionName: target.sessionName } };
  }
  /** Send one JSON record to every viewer of the relays on (session, profileId|null). */
  function broadcastTo(sessionId, profileId, obj) {
    let n = 0;
    for (const r of relays.values()) { if (r.sessionId !== sessionId || (r.target.profileId || null) !== (profileId || null) || r.target.child || r.target.kind === 'child') continue; broadcast(r, obj); n += r.viewers.size; } // a helper's relay (either shape) is never the session's own
    return n;
  }
  /** Close every viewer (typed status first, when a reason is given) and the
   *  upstream; forget the relay. Idempotent. */
  function endRelay(relay, code = 1000, why = null) {
    if (relays.get(relay.key) === relay) relays.delete(relay.key);
    stopResumePoll(relay);
    disarmCopyWatch(relay); failQueued(relay, 'upstream_gone', why || 'the live view ended'); // lane live-input
    // lane S4: the relay's clocks end with it; the page's size we set is put back after the grace (unless somebody returns)
    if (isHuman(relay)) flushActs(relay, true); // BROWSE YOURSELF: the last burst of his acts reaches the recorder before its tap ends
    for (const tm of ['fitTimer', 'freshTimer', 'fitHoldTimer', 'heldTimer', 'actTimer', 'ownersTimer']) if (relay[tm]) { clearTimeout(relay[tm]); relay[tm] = null; } // lane browser-resume C: + the owners debounce
    for (const v of relay.viewers.values()) if (v.trailTimer) { clearTimeout(v.trailTimer); v.trailTimer = null; }
    for (const v of relay.viewers.values()) if (v.watch) stopViewerWatch(relay, v, null); // lane browser-windows (U3): every watch pump ends with its relay
    if (relay.bgTimer) { clearInterval(relay.bgTimer); relay.bgTimer = null; } if (relay.bg.pollTimer) { clearInterval(relay.bg.pollTimer); relay.bg.pollTimer = null; } // lane browser-windows (U0b)
    if (relay.toTab) { clearTimeout(relay.toTab.timer); clearTimeout(relay.toTab.again); relay.toTab = null; } if (relay.landing) { clearTimeout(relay.landing.timer); relay.landing = null; } relay.presses = []; // row B-b134 (a page whose press waited says so when its socket closes)
    relay.fits.clear();
    armRestore(relay.key); // the keeper refuses a browser that is not running (a view never starts one); shutdown() clears the clocks
    // P3: a relay that ends while somebody drives hands back (the viewers are gone with it)
    if (relay.mode === 'takeover') { try { handbackFor(relay, relay.holder, 'viewer-left'); } catch { /* optional */ } }
    if (why) broadcast(relay, { type: 'status', state: 'ended', error: why });
    for (const v of [...relay.viewers.values()]) { try { v.ws.close(code); } catch { /* closing */ } }
    relay.viewers.clear();
    noteViewers(relay);
    // P5: the taps are told, then forgotten (a tap re-arms itself on the keeper's next lease event)
    for (const fn of [...relay.taps]) { try { fn({ type: 'tap-end', code, why }, null, relay); } catch { /* optional */ } }
    relay.taps.clear();
    const up = relay.upstream; relay.upstream = null;
    if (up) { try { up.close(1000); } catch { /* closing */ } }
    { const d = relay.driver, next = d.next; d.next = null; if (d.timer) clearTimeout(d.timer); if (d.farTimer) clearTimeout(d.farTimer); if (d.muteTimer) clearTimeout(d.muteTimer); if (relay.moved) { clearTimeout(relay.moved.timer); relay.moved = null; } if (next) { try { next.terminate(); } catch { /* closing */ } } } // r15380: an ask that waits, a stream being opened: they end with the relay
  }
  function closeForSession(sessionId, why = 'the session ended') {
    for (const r of [...relays.values()]) if (r.sessionId === sessionId && !isHolder(r)) endRelay(r, 1001, why);   // row B-98ea unit 2b: a holder's watch ends by its own witness only
    // lane S4: a conversation that ended has no page size to keep or put back
    for (const [k, f] of [...fitStates]) if (k.startsWith(sessionId + '|')) { if (f.restoreTimer) clearTimeout(f.restoreTimer); fitStates.delete(k); }
  }
  function viewerCount(sessionId) { let n = 0; for (const r of relays.values()) if (r.sessionId === sessionId) n += r.viewers.size; return n; }
  function stats() {
    return [...relays.values()].map((r) => ({
      key: r.key, sessionId: r.sessionId, target: { kind: r.target.kind, profileId: r.target.profileId || null, alias: r.target.alias || null, handle: r.target.handle || null }, port: r.port, browserKey: r.browserKey,
      upstream: r.upstream ? r.upstream.readyState : null, paused: r.paused, upstreamMaxFps: r.upstreamMaxFps, mode: r.mode, holder: r.holder,
      picture: r.picture, viewport: r.viewport ? { clientWidth: r.viewport.clientWidth, clientHeight: r.viewport.clientHeight, why: r.viewport.why } : null, // lane J
      fit: (() => { const f = fitStates.get(r.key); return { fits: [...r.fits.values()].map((x) => ({ ...x })), applied: f && f.applied ? { ...f.applied } : null, baseline: f && f.baseline ? { ...f.baseline } : null, agent: f && f.agent ? { ...f.agent } : null, floorW: f ? f.floorW : FIT.FIT_MIN_W, last: r.lastFit ? JSON.parse(r.lastFit) : null, pending: f && f.pending ? { ...f.pending } : null, fixed: f && f.fixed ? { ...f.fixed } : null }; })(), frameSeq: r.frameSeq, ordSeq: r.ordSeq, // lane S4 (+ verify r1: the in-flight set and the record order)
      viewers: [...r.viewers.values()].map((v) => ({ id: v.id, maxFps: v.maxFps, sent: v.sent, dropped: v.dropped, bufferedAmount: v.ws.bufferedAmount })),
      input: { queued: r.inq.length, inflight: r.inflight, claim: r.fitClaim, copyWatch: r.copyWatch ? { armed: !!r.copyWatch.armed, targetId: r.copyWatch.targetId || null, error: r.copyWatch.error || null } : null }, // lane live-input
      ...r.stats,
    }));
  }
  function shutdown() { for (const r of [...relays.values()]) endRelay(r, 1001, 'the server is restarting'); for (const f of fitStates.values()) if (f.restoreTimer) { clearTimeout(f.restoreTimer); f.restoreTimer = null; } try { unsubInput?.(); unsubConfirm?.(); unsubLease?.(); unsubDialogs?.(); } catch { /* */ } }

  // BROWSE YOURSELF (B-6ae8): the keeper asks the cross-relay viewer fact too (is a window of the user's still live)
  try { keeper?.setViewerAlive?.(viewerAlive); } catch { /* optional */ }
  return { handleUpgrade, closeForSession, viewerCount, stats, shutdown, setFixed, STREAM_PATH: S.STREAM_PATH, _relays: relays, _fitStates: fitStates,
    viewportRuling, agentViewport, // lane browser-viewport-answer: a pin rules an agent's raw set; the set answers with the page's size + one trace row
    tap, tapHuman, tapHolder, broadcastTo, TAP_FPS, viewerAlive, // P5: the recorder's seam (+ BROWSE YOURSELF: the user's own relay)
    tapCoverAct, tapCoverNote, // row B-8b15 (主开发 r8038): a refused press's step, a not-judged press's note — the recorder's taps only
    activeTargetsFor, viewTabFor /* row B-b134: the ask's card names the tab a view would show */, tapDialogAct, // lane browser-stuck: the watch's scope (the tab each relay shows) + the agent's dialog act on the trace
    noteAgentTab, // row B-1202: the tab the CLI reported — the view follows it by the session's own tab verb
    noteAgentVerb, // r15413: a verb of the agent's ended — a stream that mirrored nothing of it is another driver's
    xSeat, xSeatWhy, xScope, askXScope, onXSeats: (fn) => { if (typeof fn === 'function') xSeatListeners.add(fn); return () => xSeatListeners.delete(fn); } }; // lane browser-x-in-window: the desktop bridge's seat for an X picture's socket, and its refresh; lane desktop-x-seat-browser r2: why it watches, the input seat's reach
}

/** lane ui-needs-a-button (主开发 Q2; reader follow-up #4 — its own function, so a suite drives it): a STOP is the PERSON's press —
 *  never a view a bearer opened (an agent's, a job's, an automation key's), and only from the page the handshake proved (`personPress`
 *  = the message's own write-origin press over the upgrade's headers); refused by name → the tab-ack refusal to send, or null. */
function stopRefusalOf(viewer, v, personPress) {
  if (v.kind === 'tab-act' && !v.refusal && v.act === 'stop' && (viewer.bearer || !personPress)) return { type: 'tab-ack', ok: false, rid: v.rid, act: 'stop', targetId: v.targetId, code: viewer.bearer ? 'agent_forbidden' : 'not_a_press', error: viewer.bearer ? 'stopping a page is the user\'s press — a view opened with a bearer token (an agent\'s session token, a job token or an automation key) cannot make it' : 'stopping a page is the user\'s press from this instance\'s own page' };
  return null;
}
module.exports = { stopRefusalOf, create, MAX_PAYLOAD, LIVE_CHECK_MS, RESUME_POLL_MS, TAP_FPS, INPUT_WINDOW, COPY_DEDUP_MS };
