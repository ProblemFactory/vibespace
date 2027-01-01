'use strict';
/**
 * THE TYPING PATH — ONE implementation (docs/design-user-inbox-reply.md D1.1).
 *
 * The body of the ws `chat-input` case, moved here verbatim so a second
 * caller can say "exactly as if the owner typed it": the For-you inbox's
 * reply route (src/routes/user-todos-reply.js). Both callers are a
 * PER-OCCURRENCE OWNER ACTION — the owner's keyboard, or the owner's click on
 * Reply — so this path goes through NEITHER the spend authorizer (typed turns
 * are never counted, design-account-hardening D6) NOR the delivery ladder
 * (conversation-deliver.js is "somebody else's message": a peer card, a stash).
 * The spend census (scripts/test-spend-paths.mjs §2) excuses THIS file's one
 * `formatChatInput` with an ALLOW row; nothing else may call it to open a turn
 * nobody typed.
 *
 * `createUserInputSender(deps).send(sessionId, text, {msgId, origin})` →
 *   {ok:true, msgId}
 *   | {ok:false, code, error} with code:
 *       no_session     — no live session under that id
 *       not_chat       — no pty, or not a chat-mode session, or a conversation ended (B-318f r9058: its end under way, or not proven gone)
 *       input_rejected — the adapter's POISON GUARD refused the frame (2.360.0)
 *       too_large      — > 1 MiB for a wrapper without the frame-file verb (2.361.1)
 *       not_stored     — > 1 MiB and the storage did not take its frame file (B-574d «big message»)
 *       stopped_first  — a Stop was pressed while its frame file was being written, or while it stood behind such a one
 * `send.landing(sessionId, text, {msgId, steer, door})` (B-574d «big message») → null | a promise the door waits for BEFORE its send: a
 *   frame over 64 KiB has its file written off the loop, and the messages of one conversation keep their order. Asked by the four doors
 *   that can carry such a text; `send.stopAsked(sessionId)` = a person's Stop; `send.behind(sessionId, {mode})` = what a person picks behind such
 *   a message (each is told at its function)
 * `send.framesReady(sessionId)` (B-51dd) → may a big frame go now: true unless this LOCAL session's wrapper has not
 *   reported its capabilities YET (a fresh start: no sidecar) — one sidecar read, the reopen road's wait before its ONE send
 *       cleared_since  — it was typed in the conversation this chat has let go since (`typedIn`, row B-f5dc); `now` = the one that runs
 *       send_failed    — no adapter for the backend, or the pty write threw
 *
 * Mid-turn is NOT a refusal: the frame is written and the session's own send
 * mode takes over (claude's wrapper holds it — or, with `steer` (the person's
 * door was «hand it to the running turn», 2.369.361), writes it to the CLI,
 * which takes it into the turn at its next tool call; codex's wrapper
 * `thread/queue/add`).
 * `origin` names the caller in the log lines ('ws' | 'inbox-reply' | 'dispatch'); `by` = {cid, name} of the
 * dispatching conversation (origin 'dispatch' only) — the compaction label and the live record name it (verify r1 ①).
 *
 * THE ONE NON-OWNER CALLER (lane worker-dispatch, 2026-10-02): an agent's
 * `vibespace-msg dispatch` types `/compact` into an IDLE worker before its
 * brief (src/server/worker-dispatch.js), because a slash command only exists
 * on this path. It is NOT the owner typing, so origin 'dispatch' stamps the
 * MACHINE-turn mark (`_machineInputAt`, as the delivery ladder does) instead
 * of `_userInputAt`, and never clears the auto-resume loop breaker. Its money
 * is gated at ITS OWN site (the spend census row for worker-dispatch.js): the
 * authorizer is asked before the compaction, and the dispatch's one billed
 * turn is the wake through the ladder.
 */
// THE GROUP HAND-OVER (B-02a3, origin 'group-handover' — 主开发's ruling (1), 2026-11-18): a person's press on the strip
// above the composer hands the GROUP MESSAGES waiting for this conversation to the turn it is running, by the road an
// Enter takes here — or not at all. Its door (src/server/stash-handover.js handOverGroups) asks the spend authorizer under
// the attended reason `group-handover` BEFORE it calls this path (the census row for that site). Here the frame is written
// ONLY while a turn runs, no Stop is settling and this conversation's Enter door hands a message to the running turn
// (`enterSteers`); else it is refused by code and nothing is written — no press starts a turn from idle. The frame carries
// NO message id (the wrapper treats it as nobody's: no stamp, no copy, never «Rewind to here»), its words are the door's
// (headed as handed-over group messages, never the person's), and no live record is drawn for it (the groups engine's
// cards draw what it carried once the wrapper says it was handed). In the one edge — the turn was already finishing — the
// CLI runs it as a turn of its own right after, exactly as it runs an Enter at that moment.
const fs = require('fs');
const { trimRing } = require('../chat-ring.js');   // B-5a4d: the ring's ONE trim (the held copy + its queue records carried while owed)
const OF = require('./owner-facts.js'); // lane agent-context-owner-facts (B-7960): a time the owner or an agent reads is in the owner's zone, named
const path = require('path');
const { wrapperCaps } = require('./wrapper-files.js');
const { capsOf, sendDoors, doorCapsOf } = require('../backend-caps.js');
const { requestInFlight, noteTurnFlight, noteRequestSent, localCommandText, activityCode } = require('../turn-state.js'); // PURE: a request's send instant — the prompt cache's in-flight fact (lane cache-warmth-tiles r4)
const { watchStdin, nthAct, whenReads, leaves, isStarting, handWaits } = require('./input-road.js');   // the broken-stdin detector, one function for a typed message and an answer
const { dropStop, narrows, undone, notReached, BY_A_CARD } = require('./press-road.js');
const { droppedRecordFor } = require('../queue-putback.js');
const { addressableId } = require('../claude-lock-capture.js'), { endsIn, hasLeft, heldIdOf, nobodyOf } = require('../window-standing.js');
/** WHO TYPES THROUGH THIS DOOR, and what each does with a line that a Stop took back before any connection had it (row B-b4bf, `heldBack` below; pinned: scripts/test-stop-held-askers.mjs). `box`: a person's words, they go back into the
 *  conversation's input box, as what waits in a wrapper does. Else its asker is told (`told.back`), does no more of what it asked for, and wakes the conversation by itself for nothing of it. */
const ASKERS = Object.freeze({
  ws: 'box',                 // the page's composer, and «Send again» (src/server/undelivered-door.js: told too, its old bubble takes a press again)
  'inbox-reply': 'box',      // a reply typed in the For you tray: its item stays answered, as with a message a wrapper gives back
  'design-comment': 'box', 'doc-comment': 'box',
  room: 'box',               // what the person writes to one member of a team where the team talks (row B-5418, src/server/private-rooms.js): the chat is where it was typed
  dispatch: 'the brief is not sent either, and what its compaction held is given back (src/server/worker-dispatch.js)',
  'group-handover': 'the group messages wait for the next turn, as before the press (src/server/stash-handover.js)',
});
/** B-02a3: the longest a Stop is taken to settle without the CLI's idle — the wrapper's own backstop for an owed turn (30 s,
 *  data/bin/chat-wrapper.js OWED_BACKSTOP_MS) and a margin; the CLI's idle ends it sooner (claude-stream-json). A Stop window
 *  the wrapper keeps open longer while a user's prompt hook runs (up to the hook's own timeout) is named, not covered. */
const STOP_SETTLE_MS = 35 * 1000;

const TURNS = require('./turn-log.js'); // the turn log: who typed, by the message's own id
const SENT = require('./sent-record.js'); // B-9a2e: what VibeSpace itself sent (instant, length, digest, kind — never the words)
/** The words a send carries: a client-built frame (a picture beside them) is its text blocks — what the transcript keeps. */
const framed = (text) => { try { const j = JSON.parse(text), c = j && j.type === 'user' && j.message ? j.message.content : null; return Array.isArray(c) ? c : []; } catch { return []; } };
/** What a send gives back (row B-b4bf), as a wrapper does with one of its own: the words, and the pictures and files beside them by name, never carried (src/queue-putback.js). Its frame is read once: the Stop goes behind this */
function givenBack({ text, msgId, at, names = null }) {
  const blocks = framed(text), b = blocks.filter((x) => x && x.type);
  return { msgId, ts: at, text: blocks.length ? b.filter((x) => x.type === 'text' && typeof x.text === 'string').map((x) => x.text).join('\n') : text,
    attachments: b.filter((x) => x.type !== 'text').map((x, i) => ({ type: x.type, mime: x.source && x.source.media_type, name: x.title || (names && names[i]) || undefined })) };
}
/** …and the pictures themselves, for a message that no card shows yet (src/server/queue-putback.js bring); `names`: as the page called them, for a picture that does not come back is said by its name */
const picturesIn = (text) => framed(text).filter((b) => b && b.type === 'image').map((b, nth) => ({ nth, mediaType: b.source && b.source.media_type, data: b.source && b.source.data })).filter((p) => typeof p.data === 'string' && p.data);
function wordsOfFrame(text) { try { const j = JSON.parse(text); if (j && j.type === 'user' && j.message) { const c = j.message.content; return Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => b.text || '').join('') : String(c == null ? '' : c); } } catch { } return text; }
/** B-574d «big message»: under this many characters a text's frame is under 64 KiB in every harness's form, however it is escaped (a
 *  character becomes 6 at the most, plus the marks) — such a send is never weighed; the wait for a frame's file is bounded by the second */
const SURELY_SMALL = 8 * 1024, LAND_BOUND_MS = 10 * 1000;
function createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR, broadcastToSession, feedLive, autoResume, reattachLocalPty, ptyQuietSince, writeSessionInput = (s, line) => { s.pty.write(line + '\n'); }, takeUngiven = () => [], giveBack = feedLive, unpin = () => { }, log = console.log, noteTurnSending = null, linkOut = null, framesDir = path.join(__dirname, '..', '..', 'data', 'chat-frames'), landBoundMs = LAND_BOUND_MS }) {
  // B-9a2e: the hub's record of what VibeSpace sent, installed once beside the conversations' metadata (data/) — a suite's scratch buffers dir installs none
  if (!SENT.isInstalled() && BUFFERS_DIR && require('path').basename(String(BUFFERS_DIR)) === 'session-buffers') SENT.install({ dataDir: require('path').dirname(String(BUFFERS_DIR)), log: (...a) => log(...a) });
  /** THE CONVERSATION'S OWN ENTER DOOR (lane reply-door-follows-enter — the owner, 2026-11-13: a For-you reply sat «queued»
   *  while a message typed after it was already steered in): what plain Enter does to this conversation's running turn —
   *  its harness row ∩ its RUNNING wrapper's verbs (the sidecar), the page composer's decision (backend-caps sendDoors). */
  function enterSteers(sessionId, session) {
    let wc = null; try { wc = wrapperCaps(BUFFERS_DIR, sessionId, session.socketPath); } catch { wc = null; }
    if (!wc || !wc.inputQueue) return false;   // the wrapper serves no queue at all: a plain send, as the page's NO_QUEUE_CAPS
    let row = null; try { row = capsOf(session.backend || 'claude').inputModes; } catch { row = null; }
    return sendDoors(doorCapsOf(row, wc.queueVerbs)).enterDoor === 'steer';
  }
  /** THE ONE FRAME A SEND WRITES — made by send() itself, or a moment before it by its landing (below), never twice */
  const frameOf = (adapter, text, msgId, { handing = false, human = true, steer = false } = {}) =>
    adapter.formatChatInput(text, handing ? null : msgId, handing ? { steer: true } : human ? (steer === true ? { steer: true } : {}) : { origin: 'dispatch' });   // B-02a3: a group hand-over carries no message id — nobody's frame in the wrapper
  /** THE LANDING — A MESSAGE OVER 64 KiB HAS ITS FILE ON THE DISK BEFORE ITS SEND (B-574d «big message», 主开发 r15273's unit). Such a
   *  frame rides a file (send() below says why); that file was made and written by send() itself, on the hub's loop. Now a door that can
   *  carry one (the chat box, «Send again», the For-you reply, a design's change list) asks `send.landing(sessionId, text, its send's own options)` FIRST:
   *    null      — nothing to wait for: a small message with none before it. The door calls send() in the same step, as it always did.
   *    a promise — wait for it, then call send() in that very step. It never rejects, and it answers nothing: send() finds its landing by
   *                the message's id and text, asks every question of its own AT THAT MOMENT (ended, moved, a rewind out) and is alone in
   *                writing the line and in saying what became of the message.
   *  ORDER: one line per conversation, in the order the messages came — a small one behind a big one waits for it. The doors that never
   *  carry a big text (a design or doc comment, a dispatch, a group hand-over) do not stand in it.
   *  A STOP WAITS FOR NO DISK: it goes to the agent at once (ws-handler), and `stopAsked` marks what stands in the line — those messages
   *  are not sent after it (send() answers `stopped_first`, the words go back), as the wrapper gives back what it still holds at a Stop.
   *  THE BOUND: a storage that does not answer within `landBoundMs` did not take it; the file it may still write is removed.
   *  A LINK ON ITS WAY (row B-f8f8, 主开发 r18220 (3) (7)): where the pool is moving this conversation to another account, a message stands in the same line until
   *  that has landed, whatever its size (`linkOut`: usage-pool-engine linkOutFor, which bounds it at 5 s; null = nothing to wait for). Handed over in front of
   *  it, it would run on one account and could be booked on the other.
   *  A PROGRAM THAT WAS JUST STARTED (row B-fea9, `whenReads`): a message stands in the same line until its wrapper says that it reads, whatever its size. So its page
   *  keeps the words as those of a big one, a Stop gives them back, what is picked behind it goes behind it, and a conversation that ends before that refuses it by name. */
  const LINES = new WeakMap();   // conversation → { q: [ticket…], at: the ticket whose send is due in this very step | null }
  let frameSeq = 0;
  const dropFrame = (file) => { fs.promises.unlink(file).catch(() => { /* never made, or its reader took it */ }); };
  function weigh(sessionId, session, text, { msgId, steer, door }) {
    if (text.length < SURELY_SMALL || session.host || !(session.socketPath || session.agentdSession) || session._ending || session._endState || session._moveHold) return null;
    if (!session.pty) session._attachPending?.();   // B-cd4b: its first use, as at send()
    if (!(session.pty && session.mode === 'chat') || !framesReady(sessionId) || session._wrapperFrameFile !== true) return null;   // send() refuses it, or takes the road of a wrapper with no file verb
    const adapter = adapterRegistry.get(session.backend), id = msgId || (Date.now() + '-' + Math.random().toString(36).slice(2, 8));
    if (!adapter) return null;
    try {
      const { stdinPayload, userMsg } = frameOf(adapter, text, id, { steer: door === 'enter' ? enterSteers(sessionId, session) : steer });
      return stdinPayload.length > 64 * 1024 ? { msgId: id, stdinPayload, userMsg } : null;
    } catch { return null; }   // the poison guard: send() meets it again and says it
  }
  function landing(sessionId, text, { msgId = null, steer = false, door = null, page = null, names = null, rows = null } = {}) {
    const session = activeSessions.get(sessionId);
    if (!session || typeof text !== 'string') return null;
    let line = LINES.get(session);
    const made = weigh(sessionId, session, text, { msgId, steer, door });
    const T = { msgId, text, page, rows, names: Array.isArray(names) ? names.slice(0, 32).map((x) => (typeof x === 'string' ? x.slice(0, 200) : '')) : null, at: Date.now(), made, file: null, failed: null, stopped: false, over: false, sent: false, ready: !made, moves: false, go: null, settle: null };
    let out = null; try { out = linkOut ? linkOut(session) : null; } catch { out = null; }
    const opens = whenReads(session, T);
    if (opens) out = Promise.all([opens, out]).then(([up]) => {
      if (!up) { T.over = true; return; }
      if (T.stopped) return;
      const big = made ? null : weigh(sessionId, session, text, { msgId, steer, door });   // only now it says what it can take: a big one gets its file here
      if (big) { T.made = big; T.ready = false; store(sessionId, session, line, T); }
    });
    if (!made && !line && !out) return null;
    session._userInputAt = Date.now();   // a person's message has come (stamped again at its send): no dispatch compacts the conversation meanwhile
    T.moves = !!out;
    const due = new Promise((res) => { T.go = res; });
    if (!line) LINES.set(session, line = { q: [], at: null });
    line.q.push(T);
    tellWaiting(sessionId, session, line);
    if (made) store(sessionId, session, line, T);
    if (out) { const over = () => { T.moves = false; callNext(sessionId, session, line); }; out.then(over, over); }
    return due;   // one that waits for nothing of its own stands behind another: that one's end calls it
  }
  async function store(sessionId, session, line, T) {
    const file = path.join(framesDir, `${sessionId}-${Date.now()}-${++frameSeq}.json`);
    const bound = setTimeout(() => T.settle('no answer in time'), landBoundMs);
    T.settle = (failed) => { if (T.ready) return; clearTimeout(bound); T.ready = true; T.failed = failed; T.file = failed ? null : file; callNext(sessionId, session, line); };
    try {
      await fs.promises.mkdir(framesDir, { recursive: true });
      await fs.promises.writeFile(file, T.made.stdinPayload);
      T.settle(null);
    } catch (e) { T.settle((e && e.code) || 'error'); }
    if (T.file !== file) dropFrame(file);   // failed, late, or stopped before it stood
  }
  /** The head of the line, once its file stands (or will not): its door is called, and the next one only after that door's step ended. */
  function callNext(sessionId, session, line) {
    const T = line.q[0];
    if (line.at || !T || !T.ready || T.moves) return;
    line.at = T;
    T.go(!T.no);
    setImmediate(() => {
      line.q.shift(); line.at = null; if (T.sent && T.msgId != null) WENT.set(session, [...wentOf(session), T.msgId].slice(-32));
      if (T.file && !T.sent) dropFrame(T.file);   // refused, or its conversation is gone: nobody will read it
      if (!T.pick) tellWaiting(sessionId, session, line);   // (behind its bubble, or its refusal)
      heldToBox(sessionId, session, line);
      if (line.q.length) callNext(sessionId, session, line); else LINES.delete(session);
    });
  }
  /** WHAT OF A PERSON'S STANDS IN THE LINE, FOR EVERY PAGE OF THE CONVERSATION (主开发 r19146): the box is empty by then, and nothing said where the words are. The whole list at each change (`waiting-sends`), and in the
   *  answer to an attach (`waitingSends`), so a reload and a second device have it. It is no part of the conversation yet: in no ring, in no transcript. The words up to WAITS_CHARS, the pictures as their number */
  const WAITS_CHARS = 20000;
  function rowOf(T) {
    if (T.row) return T.row;
    const { text, attachments } = givenBack({ text: T.text, msgId: T.msgId, at: T.at }), words = String(text || '');
    return (T.row = { words, msgId: T.msgId, at: T.at, text: words.slice(0, WAITS_CHARS), ...(words.length > WAITS_CHARS ? { cut: true, chars: words.length } : {}), ...(attachments.length ? { attachments: attachments.length, ...(T.names && T.names.some(Boolean) ? { names: T.names.filter(Boolean) } : {}) } : {}) });
  }
  /** (one whose conversation ended stands in it until its own refusal, which marks it on each page) */
  function waitingOf(session) { const line = session && LINES.get(session); return line ? line.q.filter((T) => !T.pick && T !== line.at && !T.stopped && T.msgId != null).map((T) => { const { words, ...row } = rowOf(T); return row; }) : []; }
  /** …and which of them went last: a row that a page misses in the list and not here has not gone, and stands on that page until it stands somewhere else (src/lib/chat-waits.js ⑤) */
  const WENT = new WeakMap();
  /** `standing`: the ids that a page still shows, at its attach: those that stand in the conversation went as well, though a hub that was started since then has no list of them */
  function wentOf(session, standing = null) {
    const went = (session && WENT.get(session)) || [], asked = new Set(Array.isArray(standing) ? standing.slice(0, 64).map(String) : []);
    return asked.size && session && session._normalizer ? [...went, ...(session._normalizer.messages || []).filter((m) => m && m.webuiMsgId && asked.has(String(m.webuiMsgId))).map((m) => String(m.webuiMsgId))] : went;
  }
  function tellWaiting(sessionId, session, line) {
    const sends = waitingOf(session), went = wentOf(session), starting = isStarting(session), told = JSON.stringify([starting, went[went.length - 1] || null, ...sends.map((r) => r.msgId)]);
    if (line.told === told) return;   // (a Stop took it out already)
    line.told = told;
    broadcastToSession(session, sessionId, { type: 'waiting-sends', sessionId, sends, went, starting });
  }
  /** WHO KEEPS THE WORDS OF WHAT WAITS: the page that sent it, by its socket (`page`; src/ws-handler.js), or the socket on which it came back and named it (`keptBy`). Refused, it gives them back into its box itself. ONE THAT NO PAGE KEEPS ANY MORE (it was
   *  reloaded, or closed) comes back from here, whole, by the one writer of what goes back: in front of what was typed since, several in the order they were sent, with their pictures. `refusedHeld`: in the step of its refusal */
  function keptBy(session, ids, page) { const line = session && LINES.get(session); if (line && Array.isArray(ids)) for (const T of line.q) if (T.page && ids.includes(T.msgId)) T.page = page; }
  /** …and a page whose window of this conversation was closed keeps none of them any more, though it is there (`sends-let-go`) */
  function letGo(session, ids, page) { const line = session && LINES.get(session); if (line && Array.isArray(ids)) for (const T of line.q) if (T.page === page && ids.includes(T.msgId)) T.page = NOBODY; }
  const NOBODY = { readyState: 3 }, unkept = (T) => !!T.page && T.page.readyState !== 1;
  function refusedHeld(session, msgId, why = null) {
    const line = session && LINES.get(session), T = line && line.at;
    if (T && !T.pick && !T.sent && T.msgId === msgId && unkept(T)) { T.why = why; (line.back = line.back || []).push(T); }
  }
  /** does the store of the boxes hold exactly these words now? */
  const pinStands = (sessionId, words) => unpin(sessionId, words, { stays: true }) === true;
  const NO_LINK = new Set(['reconnecting', 'attach_failed']);   // of the refusals those that the sentence about a restart or a reconnect is true of; the others (a rewind that is out, a move, a file that was not stored) name no cause
  function heldToBox(sessionId, session, line) {
    const next = line.q.find((T) => !T.pick);
    if (!line.back || line.q.some((T) => !T.pick && (T.stopped || T.over)) || (next && unkept(next) && next.ready && !next.moves)) return;   // …together, once the last of them was refused (one whose turn comes in the next step may be: a move, a rewind)
    const rows = line.back, over = rows.some((T) => T.over); line.back = null;
    if (over && !(addressableId(session) || endsIn(session))) return;   // nobody can resume it, so no box of it is shown again: its bubbles keep the words («Not delivered»)
    // (the store of the boxes may hold one of them already, as its page had pinned it. It comes back with the others; a very long one, of which a record carries only the beginning, stays there as it is, whole)
    const whole = new Set(droppedRecordFor(rows.map(givenBack)).items.filter((it) => !it.cut).map((it) => it.msgId)), long = rows.find((T) => !whole.has(String(T.msgId)) && pinStands(sessionId, rowOf(T).words)), put = rows.filter((T) => T !== long);
    for (const T of put) unpin(sessionId, rowOf(T).words);
    for (const P of line.q) if (P.no && P.pin) unpin(sessionId, P.pin);   // a /goal that this Stop drops as well: behind them it would be sent as the end of a message (its words are said)
    require('./draft-pictures.js').current()?.takeOut(put.flatMap((T) => (Array.isArray(T.rows) ? T.rows : [])));   // …pictures that had come back once already were sent out of the tray: they come out of the message now
    require('./session-broadcast.js').noteGivenBack(session, rows.filter((T) => whole.has(String(T.msgId))).map((T) => T.msgId));   // (a page that has more of one than is given back here gives it back itself, whole: a very long one too, for one typed key takes that out of the store)
    log(`[${sessionId}] ${rows.length} message(s) that waited were refused, and the page that sent them is gone: back into the box`);
    if (put.length) intoBox(sessionId, session, put, over ? 'exit' : rows.every((T) => T.stopped) ? null : rows.every((T) => T.stopped || NO_LINK.has(T.why)) ? 'held' : 'refused');
  }
  /** The landing this send belongs to, while its door's step runs — null for a send that had none. */
  const landedOf = (session, msgId, text) => { const line = LINES.get(session), T = line && line.at; return T && !T.sent && T.msgId === msgId && T.text === text ? T : null; };
  /** A person's Stop (ws-handler `interrupt`): what stands in the line is not sent after it → how many. */
  function stopAsked(sessionId) {
    const session = activeSessions.get(sessionId), line = session && LINES.get(session);
    if (!line) return 0;
    const all = line.q.filter((T) => T !== line.at), out = all.filter((T) => !T.turn);   // (what was picked behind them goes all the same, `behind`: it is not the turn's)
    for (const T of all) { if (T.turn) T.no = true; else T.stopped = true; }   // …but a goal and a review would each open one, behind the Stop: each is dropped at its place in the line
    for (const T of all) { leaves(session, T); T.moves = false; if (!T.ready) T.settle('stopped'); }
    if (out.some((T) => !T.pick)) tellWaiting(sessionId, session, line);
    callNext(sessionId, session, line);   // …told now: the link's landing is waited for no more
    return out.length;
  }
  /** WHAT IS PICKED BEHIND SUCH A MESSAGE — a mode, a model, an effort, a style (row B-b79a) — goes to the program behind it: in front of it, that message would run in what was picked after it was typed.
   *    null      — nothing stands in the line: the pick goes now, as it always did.
   *    a promise — wait for it: true, its turn has come, in that very step; false, it is not sent: a narrower mode picked after it went ahead of it (that pick is the one the pages show), or a switch was accepted on a card after it (then every window is told).
   *  A MODE KNOWN TO BE NARROWER than what stands, and than each that waits here, waits for nothing (src/server/press-road.js narrows), and the modes that still wait are not sent after it: the last one picked is the one that holds.
   *  A GOAL AND A REVIEW (`turn`; row B-fea9) open a turn of their own: a Stop drops them (false), and into a program that does not read yet they wait here even where no message stands before them, or a Stop would not find them.
   *  `nth` = the pick's place among the person's acts, taken as it came in (src/ws-handler.js): the same one goes with it to the program (`pressMode`). `person`: one picked it by hand. */
  function behind(sessionId, { mode = null, by, nth = nthAct(), turn = false, pin = null, person = false } = {}) {
    const session = activeSessions.get(sessionId); let line = session && LINES.get(session);
    if (turn && session && (line || isStarting(session))) {
      const P = { pick: true, turn, pin, ready: true, moves: false, go: null }, its = new Promise((res) => { P.go = (yes = true) => res(yes); }), opens = whenReads(session, P);
      if (!line) LINES.set(session, line = { q: [], at: null });
      line.q.push(P); const at = line;
      if (opens) { P.moves = true; opens.then(() => { P.moves = false; callNext(sessionId, session, at); }); }
      return its;
    }
    if (!line) return null;
    const wait = line.q.filter((T) => T.mode && T !== line.at);
    if (mode && narrows(session, mode, wait.map((T) => T.mode))) {
      line.q = line.q.filter((T) => !wait.includes(T));
      for (const T of wait) T.go(false);
      return null;
    }
    const goes = mode && person ? handWaits(session, mode) : null;   // (a person's own: it counts from here on, row B-5418)
    return new Promise((res) => { line.q.push({ pick: true, mode, ready: true, go: (its = true) => { goes?.(); const off = its && undone(session, mode, nth); if (off) notReached(session, sessionId, mode, by, BY_A_CARD); res(its && !off); } }); });
  }
  /** A STOP TAKES BACK WHAT THE HUB STILL HOLDS (row B-b4bf; src/server/press-road.js pressStop, a person's and the product's own): lines typed behind a pick that is still on its way, or while no bridge stands. No bridge was
   *  given them, so none of them runs any more: the Stop wins over what waits, wherever it waits. A person's go back into the box by the one record and the one writer; any other goes to its asker (`ASKERS`).
   *  Where no turn ran but for these lines, the conversation is idle again: they alone had set it running (`idleWithout`, told before an older Stop that waits behind them is judged). The pick stays on its way. → how many */
  let backSeq = 0;
  /** …the one record of a person's rows that the hub gives back, and its one writer (`by`: what they met; none = a Stop) */
  function intoBox(sessionId, session, rows, by = null) {
    const record = adapterRegistry.get(session.backend).droppedRecord({ ...droppedRecordFor(rows.map(givenBack), { dropId: `hub-${Date.now().toString(36)}-${++backSeq}` }), ...(by ? { by } : {}) });
    session.buffer = trimRing(session.buffer + JSON.stringify(record) + '\n', session, sessionId);
    const pictures = new Map(rows.map((o) => [String(o.msgId), picturesIn(o.text)]).filter(([, l]) => l.length));   // no card shows them yet: a message that waited in front of its door
    giveBack(session, sessionId, record, { pictures });
  }
  function heldBack(sessionId) {
    const session = activeSessions.get(sessionId), off = session ? takeUngiven(session, (typed) => { if (idleWithout(session, typed)) labelOff(sessionId, session); }) : [];
    if (!off.length) return 0;
    for (const o of off) if (o.file) dropFrame(o.file);   // nobody will read it
    const own = off.filter((o) => ASKERS[o.kind] === 'box'), others = off.filter((o) => !own.includes(o));
    log(`[${sessionId}] a Stop took back ${off.length} line(s) that no connection was given yet: ${own.length} of the person's, back into the box${others.length ? `; ${others.map((o) => o.kind).join(', ')}: its asker is told` : ''}`);
    if (own.length) intoBox(sessionId, session, own);
    for (const o of off) { try { o.told?.back?.(); } catch (e) { log(`[${sessionId}] the asker of a line that was taken back (${o.kind}) threw: ${(e && e.code) || 'an error'}`); } }
    return off.length;
  }
  /** WORDS THAT THE PROGRAM NEVER HEARD (row B-fea9): a line its wrapper refused as torn (`torn`; src/server/input-road.js `answered`), or one that its wrapper had not read as the conversation ended, held here or written (`exit`). The conversation runs nothing
   *  of it; a person's words go back into the box, their bubble says so; one that no person typed goes to its asker, as at a Stop */
  function unheard(sessionId, session, o, by) {
    if (activeSessions.get(sessionId) !== session) return;
    if (by === 'torn') {
      log(`[${sessionId}] a line (${o.kind}) reached its wrapper torn: it did not run`);
      if (idleWithout(session, [o])) labelOff(sessionId, session);
    }
    if (o.file) dropFrame(o.file);   // nobody will read it
    if (ASKERS[o.kind] === 'box') intoBox(sessionId, session, [o], by);
    else if (by === 'torn') { const { told } = o; try { told?.back?.(); } catch (e) { log(`[${sessionId}] the asker of a torn line (${o.kind}) threw: ${(e && e.code) || 'an error'}`); } }
  }
  /** …and nothing is said to run any more */
  function labelOff(sessionId, session) { session._streamingLabel = ''; session._streamingKind = null; broadcastToSession(session, sessionId, { type: 'streaming-label', sessionId, label: '', kind: null }); }
  function idleWithout(session, off) {
    const alone = off.filter((o) => !o.ran).pop();   // the last one typed while nothing ran…
    if (alone && alone.opened === (Number(session._turnOpenedAt) || 0)) { session._isStreaming = false; noteTurnFlight(session, Date.now()); return true; }   // …and no turn has opened since
    return false;
  }
  function send(sessionId, text, { msgId: givenMsgId = null, origin = 'ws', by = null, steer = false, door = null, told = null, typedIn = null } = {}) {
    const session = activeSessions.get(sessionId);
    if (!session) return { ok: false, code: 'no_session', error: 'no live session ' + sessionId };
    // B-318f (主开发 r9058 (1)): AN ENDED ROW TAKES NO WORDS — while its end runs, and once it was ended and is not proven gone (a person ended
    // it), nothing is written into it and nothing attaches to it: refused by name (not_chat: no live conversation takes it), never queued
    if (session._ending || session._endState) return { ok: false, code: 'not_chat', error: session._endState === 'not-proven-gone' ? 'this conversation was ended (some of its processes are not proven gone) — nothing is sent to it; press Terminate again to end them' : 'this conversation is being ended — nothing was sent to it' };   // 主开发 r11325 G3: words true through every door (a press is no «message»)
    // r11718 U2 (L1): a conversation being MOVED (its row written, its end under way) takes no words — refused by name at this door (the
    // For-you reply, Send again, a design or doc comment, a dispatch, a group hand-over), nothing written; the words stay with the asker
    if (session._moveHold) return { ok: false, code: 'conversation_moving', i18n: { key: 'It is being moved to another account — this was not sent to it. Send it again once it runs there.', params: {} }, error: 'this conversation is being moved to another account — nothing was sent to it; send it again once it runs there' };
    if (!session.pty && typeof session._attachPending === 'function') session._attachPending();   // B-cd4b: a restored survivor whose batched attach still waits is attached at its first use
    // r5965 (5): TRUE WORDS by road — a dtach survivor's attach is tried again at this very use (its _attachPending above); a daemon pipe's
    // refused attach is not tried again before the hub's next start
    if (!session.pty && session._attachFailed) return { ok: false, code: 'attach_failed', error: `this conversation could not be reconnected after the restart (${session._attachFailed}) — ${session.agentdPipe ? 'no start re-opens a daemon pipe session: it waits for the activation of agentd.localPipeSessions' : 'it was tried again just now'}` };   // B-cd4b: its own words, never «not a live chat session»
    // r6510 (h): THE RE-ATTACH LADDER (src/server/session-stdout.js) — while it runs (its attach has not CONNECTED: no preamble yet) a
    // message is refused by NAME, never typed into an attach that a gone master may refuse (it would ride a dying bridge); once the
    // ladder stopped on a master that is not proven gone, the send says why. Nothing is written in either case
    if (session._ladder && session.mode === 'chat') {
      if (session._ladder.stopped) return { ok: false, code: 'attach_failed', error: `this conversation could not be reconnected (${session._ladder.stopped}) — its process may still run; it is tried again at the hub's next start` };
      return { ok: false, code: 'reconnecting', error: 'this conversation is being reconnected — this message was not sent; send it again once it answers' };
    }
    if (!(session.pty && session.mode === 'chat')) return { ok: false, code: 'not_chat', error: 'not a live chat session' };
    // row B-f5dc: TYPED IN THE CONVERSATION BEFORE A CLEAR, on a page that had not heard of it (`typedIn`: the one that page shows). It was meant for that one, and this window has let it go: the words go back, with the one that runs now, so that the
    // next press reaches it. Who typed the clear says no `typedIn` behind it (src/lib/chat-input.js), and a page of before this says none at all
    if (typedIn && hasLeft(session, typedIn)) return { ok: false, code: 'cleared_since', now: heldIdOf(session) || (nobodyOf(session) || {}).named || null, i18n: { key: 'This chat was cleared just before your message arrived, and goes on as a new conversation.', params: {} }, error: 'this chat was cleared just before this message arrived: it was not sent to the new conversation' };
    // B-437e: a rewind is out — the CLI would run it FIRST and this message after it: the person's words wait, refused by
    // name with their door (the answer, at most the seconds left of the stated expiry) — never past the expiry;
    // nothing written; an agent's dispatch is not the person's mistake
    // B-437e files tier (its reader): a FILES press out holds an agent's dispatch too — a compaction while the CLI puts files back
    // would leave «both» half done (the dispatch road reads a refusal as «not sent» and gives its hold back)
    const RQF = require('./rewind-requests.js');
    const fence = origin !== 'dispatch' ? RQF.rewindFenceLeft(session) : RQF.filesOutOf(session) ? RQF.rewindFenceLeft(session) : 0;
    if (fence > 0 && origin === 'group-handover') return { ok: false, code: 'rewind_out', left: Math.ceil(fence / 1000), error: 'A rewind is on its way — the group messages were not handed over; they keep waiting for the agent\'s next turn.' };   // B-02a3: nothing is lost
    if (fence > 0) { const left = Math.ceil(fence / 1000); return { ok: false, code: 'rewind_out', left, i18n: { key: 'A rewind is on its way — your message was not sent. Send it after the rewind answers (in {s} s at the latest).', params: { s: left } }, error: `A rewind is on its way — this message was not sent. Send it after the rewind answers (in ${left} s at the latest).` }; }
    const handing = origin === 'group-handover';   // B-02a3: the group messages a person's press hands to the RUNNING turn
    if (handing) {
      // the turn the CLI is RUNNING by its own records (claude-stream-json: init … result — a permission wait inside it counts;
      // after the result the wrapper would send the frame as a turn of its own, so the hub's «running» until idle does not)
      if (session._turnLive !== true) return { ok: false, code: 'not_mid_turn', error: 'VibeSpace does not see the agent in a turn right now — the group messages ride its next turn' };
      // a Stop settles until the CLI says idle (the wrapper holds every frame inside that window — a held frame would become the person's row)
      if (session._interruptTimer || (Number(session._stopAskedAt) > 0 && Date.now() - Number(session._stopAskedAt) < STOP_SETTLE_MS)) return { ok: false, code: 'stopping', error: 'the turn is being stopped — the group messages ride its next turn' };
      if (!enterSteers(sessionId, session)) return { ok: false, code: 'not_steerable', error: 'this conversation cannot take a message into its running turn — the group messages ride its next turn' };
    }
    const T = landedOf(session, givenMsgId, text);   // «big message»: what its landing left (above) — null for every send that had none
    if (T && T.over) return { ok: false, code: 'no_session', error: 'this conversation ended before its program could take this message' };   // row B-fea9: its row may stand a moment longer
    // a Stop pressed while it stood in the line: a turn the person did not want would begin AFTER their Stop — not sent, the words go back
    if (T && T.stopped) return { ok: false, code: 'stopped_first', i18n: { key: 'This was stopped before it went out.', params: {} }, error: 'this was stopped before it went out: it was not sent' };   // (nobody is named: whoever leads a team may stop a member too)
    const human = origin !== 'dispatch' && !handing;   // lane worker-dispatch: an agent's dispatch typing `/compact` is not the owner
    if (human) session._userInputAt = Date.now();   // the owner's own turn (§22 D2: the next-turn reports ride it as they ride any turn)
    if (!human) session._machineInputAt = Date.now();      // a machine turn: the next-turn group reports ride it under the echo guard's words
    if (human && session._agentdSession && !session._dialDeviceId) session._agentPressAt = Date.now();   // row B-0577: …and a press for its own way to a machine reached by SSH, whose agent may have to be started for it
    const adapter = adapterRegistry.get(session.backend);
    if (!adapter) return { ok: false, code: 'send_failed', error: `no adapter for backend "${session.backend}"` };
    // A PERSON'S WORDS REACH A RUNNING TURN THE SAME WAY WHATEVER DOOR THEY CAME THROUGH: `steer` = the composer's own
    // decision (the page asked the same table, a held message included); `door: 'enter'` = a door with no keys of its own
    // (the For-you reply, a design comment, a doc comment) — it follows the conversation's Enter door
    if (door === 'enter' && human) steer = enterSteers(sessionId, session);
    if (human) { const typed = require('../stated-picks.js').typedModelOf(text, { running: !!session._isStreaming }); if (typed) { const by = require('./who-acts.js').kept(); session._typedModel = { ...typed, ...(by && by.kind === 'person' ? { by } : {}) }; } }   // 主开发 r15029: a `/model` a person typed — a hand change once the CLI's echo confirms it in its own turn (claude-stream-json)
    const msgId = givenMsgId || (T && T.made && T.made.msgId) || (Date.now() + '-' + Math.random().toString(36).slice(2, 8));
    // NOTE: the user's message text is sent VERBATIM. Task context and
    // status-override notices are delivered through the harness's OWN
    // native hooks (SessionStart / UserPromptSubmit → vibespace-hook.mjs),
    // never by rewriting the user's input — modifying the message stream
    // is unstable and bypasses the CLI's mechanisms (user directive).
    let stdinPayload, userMsg;
    // a dispatch's frame names its origin: should the wrapper hold it mid-turn (2.369.354), it is never the person's
    // to edit and never comes back into their composer on Stop
    try { ({ stdinPayload, userMsg } = (T && T.made) || frameOf(adapter, text, msgId, { handing, human, steer })); }   // a landed one: the very frame its file holds
    catch (e) {
      // POISON GUARD tripped (2.360.0): a shredded frame must reach
      // the USER as an error, never the transcript as text. The ws caller
      // answers with code 'input-rejected' — without it the client's error
      // handler read EVERY per-session error as an attach failure and
      // flipped the LIVE window read-only (inc-mt2arppw, userW: "发消息
      // 就会直接中断"), and the text rode a field the client never read.
      return { ok: false, code: 'input_rejected', error: e.message };
    }
    // Large frames (image pastes) ride a FILE, not the pty stdin —
    // multi-MB single lines get shredded by the pty/dtach channel
    // (the 79928a2b 38MB poisoning; local chat only — a remote
    // wrapper can't see this filesystem). The condition is TRANSPORT
    // + CAPABILITY, never a backend id: until design-harness-plugins
    // §1 P1 it also excluded the codex backend by id, which left the
    // shredding class OPEN for codex (its wrapper had no _frame_file
    // verb and dropped unparseable lines silently) instead of letting
    // the capability gate below say "old wrapper" honestly.
    let payloadLine = stdinPayload;
    if (stdinPayload.length > 64 * 1024 && !session.host && (session.socketPath || session.agentdSession)) {   // B-b675: a local R6 pipe (agentdSession) has no socketPath now — the same local wrapper, the same file verb
      // WRAPPER CAPABILITY GATE (2.361.1, the c1206711 lost-image
      // incident): the _frame_file pointer is only understood by
      // wrappers spawned from 2.360.0+ code. Wrappers are LONG-LIVED
      // (dtach survives updates) — an old wrapper forwards the pointer
      // verbatim to claude, which drops the unknown type SILENTLY and
      // the message vanishes (frame file orphaned). Capability = the
      // caps marker the wrapper writes into its SIDECAR at boot
      // (data/session-buffers/<id>.json, read through the collision-
      // aware resolver — 2.364.1: the 2.361.1 gate read the SERVER's
      // data/session-meta record, which never carries caps, so every
      // wrapper tested "old", every >1MB paste was refused for two
      // releases and the refusal sent users to Terminate+Resume
      // sessions that were already new; owner did it three times).
      // Unmarked wrappers keep the historical raw-stdin path (single-
      // screenshot sized frames rode it safely for months) and
      // anything past the shredding-risk range is REFUSED with a
      // visible, EVIDENCED error instead of lost (no-silent-failures
      // law). Only a POSITIVE verdict is cached — a wrapper still
      // booting a huge resume must not be locked out by its first read.
      let caps = null;
      if (session._wrapperFrameFile !== true) {
        caps = wrapperCaps(BUFFERS_DIR, sessionId, session.socketPath);
        if (caps.frameFile) session._wrapperFrameFile = true;
      }
      if (session._wrapperFrameFile === true) {
        // «big message»: the file stands already (its landing wrote it off the loop — nothing is written here), or the storage did not
        // take it: up to 1 MiB the direct road, as an old wrapper's send; past it that road breaks a frame (the 38 MB case), so it is
        // refused by name. A door that asked no landing (its own bound keeps it small) takes the direct road too
        if (T && T.file) payloadLine = JSON.stringify({ type: '_frame_file', path: T.file, webui_msg_id: msgId });   // (named: its wrapper's word that it read the line names it too, row B-fea9)
        else {
          const why = (T && T.failed) || 'no landing', kb = Math.round(stdinPayload.length / 1024);
          if (stdinPayload.length > 1024 * 1024) {
            log(`[${sessionId}] chat-input REFUSED (${kb}KB): its frame file was not stored (${why})`);
            return { ok: false, code: 'not_stored', i18n: { key: 'This message is too large to send without storing it first, and the storage did not take it.', params: {} }, error: `this message (${(kb / 1024).toFixed(1)}MB) is too large to send without storing it first, and the storage did not take it — it was not sent` };
          }
          log(`[${sessionId}] frame-file bypass failed (${why}) — falling back to direct stdin`);
        }
      } else if (stdinPayload.length > 1024 * 1024) {
        const mb = (stdinPayload.length / 1048576).toFixed(1);
        const started = caps?.startedAt ? OF.when(caps.startedAt) : 'unknown time';
        const why = caps?.reason === 'no-sidecar'
          ? 'its wrapper has not reported its capabilities yet (still starting up?) — wait a moment and send it again'
          : `its wrapper (started ${started}) predates the frame-file update — Terminate + Resume the session, then send it again`;
        const refusal = `Message too large (${mb}MB) for this session: it was NOT sent — ${why}.`;
        log(`[${sessionId}] chat-input REFUSED (${mb}MB, ${origin}): wrapper caps ${caps?.reason} (pid ${caps?.pid}, started ${caps?.startedAt})`);
        return { ok: false, code: 'too_large', error: refusal, reason: caps?.reason === 'no-sidecar' ? 'no-sidecar' : 'old-wrapper' };   // the reason by name (batch 20 cure: only «still starting» is a wait)
      }
    }
    const wasInFlight = requestInFlight({ isStreaming: session._isStreaming, turnState: session._turnState }); // read BEFORE the flag write
    let held = false; let begins = null, gone = false;   // `told` (an asker with something of its own to do): `went` once a bridge was given the line that waits, `back` if a Stop took it back before that, `ended` if the conversation was over before that
    try { held = writeSessionInput(session, payloadLine, { kind: origin, msgId, text, at: Date.now(), ran: wasInFlight || session._turnState === 'requires_action', opened: Number(session._turnOpenedAt) || 0, file: (T && T.file) || null, told, torn: handing ? () => { } : function (by) { if (by === 'exit') idleWithout(session, [this]); unheard(sessionId, session, this, by); }, went: () => { gone = true; told?.went?.(); begins?.(); begins = null; }, ended() { if (held && !gone) idleWithout(session, [this]); if (held && !gone) unheard(sessionId, session, this, 'exit'); told?.ended?.(); } }) === true; }   // session-stdout's ONE typed-input write: a bridge that never spoke holds it for the heal (B-c20d)
    catch (e) {
      log(`[${sessionId}] chat-input write failed (${origin}): ${e.message}`);
      return { ok: false, code: 'send_failed', error: 'writing to the session failed: ' + e.message };   // 主开发 r11325 G3: true through every door (a press too)
    }
    if (T) T.sent = true;   // its file is the wrapper's now (it unlinks it after its read)
    if (givenMsgId) require('./session-broadcast.js').noteTaken(session, String(givenMsgId));   // 主开发 r11504 + r11607 T1: THE TAKE, KEPT WHERE THE WRITE SUCCEEDED — before any later step can throw; a resume judges a lost send on it, never on the ring's silence
    if (T) unpin(sessionId, rowOf(T).words);   // …and no box holds its words any more
    // 主开发 r11325 G1: A SEND THAT DID NOT GO LEAVES NOTHING BEHIND THAT SAYS IT WENT — the conversation set running, the request
    // stamped sent (the cache tile), the loop breaker cleared for a person's prompt, a compaction's «Compacting context…» told to
    // EVERY window and a Stop's SIGINT fallback cancelled happen only once the line WENT (here). Before, all were done ahead of the
    // write (the fallback's cancel ahead of every refusal past the fence too) and none put back: the hub and every window showed a
    // turn that never began until the conversation's next turn ended, it exited, or a window's attach healed the flag
    // New input means prior interrupt succeeded (or user proceeded) — cancel any pending SIGINT fallback to avoid killing mid-stream
    if (human) require('./member-holds.js').wrote(session);   // whoever is on hold in its team is so no more: the user wrote to it. Behind the write, for words that were refused ended nothing
    if (human) dropStop(session);   // a Stop that still waits for a connection would stop the turn of these very words (主开发 r15374)
    if (session._interruptTimer) {
      clearTimeout(session._interruptTimer);
      session._interruptTimer = null;
    }
    session._isStreaming = true;
    session._lastSendLocal = localCommandText(text);   // B-ba09 r1282 (2): is this send itself a local command (no prompt behind it)?
    if (!wasInFlight) delete session._turnOpenSaidAt;   // lane queued-is-not-woke (the cut, D): a turn marked running with no opening record yet says «it is in a turn»
    // the in-flight cache fact (lane cache-warmth-tiles r5): a send STARTS a request only when none was in flight. Mid-turn
    // (a steer, a dispatch) nothing goes out now — the wrapper holds the frame, a steer rides the next tool result (that
    // record re-stamps) — so the flag writer, which keeps the instant; else the request goes out NOW
    (wasInFlight ? noteTurnFlight : noteRequestSent)(session, Date.now());
    // WORK (the default classification, round 4): the user took the
    // conversation over by hand — the one non-turn signal allowed to
    // clear the loop breaker, because a human at the keyboard is
    // exactly who the budget was protecting
    if (human) { try { autoResume?.noteRecovered?.(sessionId, 'user sent a prompt'); } catch { } }
    // /compact turn (2.365.0, the userN "Compaction canceled." case):
    // a large conversation compacts for 1–2 minutes behind a bare
    // "thinking…" spinner, and the CLI's ONLY "Compaction canceled."
    // path is an abort signal — one reflexive Stop click threw the
    // whole attempt away. Label the turn for every client (the label
    // resets with the turn like any other) so Stop can be guarded.
    if (typeof text === 'string' && /^\/compact\b/.test(text.trim())) {
      // verify r1 ① (lane worker-dispatch): a compaction an AGENT asked for names its asker in the one label every
      // viewer sees (the owner's own keeps the plain words) — a card with no author read as the owner's own act
      session._streamingLabel = human
        ? 'Compacting context… (a large conversation takes 1–2 minutes — Stop cancels it)'
        : `Compacting context… — asked by ${(by && by.name) || 'another session'} through vibespace-msg dispatch (1–2 minutes on a large conversation — Stop cancels it)`;
      session._streamingKind = 'compacting';
      broadcastToSession(session, sessionId, { type: 'streaming-label', sessionId, label: session._streamingLabel, kind: 'compacting', says: activityCode(session._streamingLabel) });
    }
    // 主开发 r8941 (1) + r9062 (3): a reset mark's start is SENT by a sending that WENT — after the person's words were written to the
    // conversation (never before a write that can still fail), never for a local command that sends no turn (a first message `/model …`)
    if (!wasInFlight && noteTurnSending && !session._lastSendLocal) { const tell = () => { try { noteTurnSending(session); } catch { } }; if (held) begins = tell; else tell(); }   // …and of one that still waits here (row B-b4bf) as it goes: a Stop may take it back
    if (human) require('./name-ask.js').current()?.heard(session, wordsOfFrame(text));   // what a new chat begins with: Claude is asked for its name by that (row B-333c)
    SENT.noteFor(session, { text: wordsOfFrame(text), kind: handing ? 'peer' : human ? 'typed' : 'dispatch', late: handing });   // B-9a2e: the typed door's own record — a rebuild tells the person's words from a machine's (B-02a3 at the restack: a group hand-over's frame carries other sessions' words — `peer`, never the person's `typed`)
    TURNS.sent(session, { by: human || handing ? { kind: 'person' } : { kind: 'agent', id: (by && by.cid) || null, name: (by && by.name) || null }, w: human ? null : origin, typed: human, text: wordsOfFrame(text), msgId, rides: handing || (wasInFlight && steer === true) });
    if (userMsg && !handing) {   // B-02a3: a group hand-over draws no record of its own — the groups engine's cards do, once it was handed
      // verify r1 ① (lane worker-dispatch): the live record of a frame an AGENT typed carries who typed it — the
      // owner's viewers and the buffer replay see `origin {kind:'dispatch', name}`, never a user turn of their own
      if (!human) userMsg.origin = { kind: 'dispatch', name: (by && by.name) || null };
      session.buffer = trimRing(session.buffer + JSON.stringify(userMsg) + '\n', session, sessionId);
      feedLive(session, userMsg);
    }
    // THE BROKEN-STDIN DETECTOR (src/server/input-road.js watchStdin — an answer calls the same one, 主开发 r15349 (1)): no ack and no byte in
    // 5 s ⇒ the ONE healer re-attaches, and what a bridge that never spoke was handed is re-sent by it, in order (B-c20d)
    watchStdin({ activeSessions, sessionId, session, ptyQuietSince, heal: (why) => reattachLocalPty(sessionId, session, why) });
    return { ok: true, msgId, ...(held ? { held } : {}) };
  }
  /** B-51dd: a big frame's road is decided by the wrapper's sidecar (above) — a caller that just STARTED the session (the
   *  For-you reopen) asks this before its one send, instead of sending into «has not reported its capabilities yet» */
  function framesReady(sessionId) {
    const s = activeSessions.get(sessionId);
    if (!s || s.host || !(s.socketPath || s.agentdSession) || s._wrapperFrameFile === true) return true;
    let c = null; try { c = wrapperCaps(BUFFERS_DIR, sessionId, s.socketPath); } catch { return true; }
    if (c && c.frameFile) { s._wrapperFrameFile = true; return true; }
    return !(c && c.reason === 'no-sidecar');
  }
  send.framesReady = framesReady; send.landing = landing; send.stopAsked = stopAsked; send.behind = behind; send.heldBack = heldBack; send.waitingOf = waitingOf; send.wentOf = wentOf; send.keptBy = keptBy; send.letGo = letGo; send.pinStands = pinStands; send.refusedHeld = refusedHeld;
  return { send, framesReady, landing, stopAsked, behind, heldBack, waitingOf, wentOf, keptBy, letGo, pinStands, refusedHeld };
}

module.exports = { createUserInputSender, ASKERS };
