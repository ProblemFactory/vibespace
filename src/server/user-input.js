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
 * `send.framesReady(sessionId)` (B-51dd) → may a big frame go now: true unless this LOCAL session's wrapper has not
 *   reported its capabilities YET (a fresh start: no sidecar) — one sidecar read, the reopen road's wait before its ONE send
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
const { requestInFlight, noteTurnFlight, noteRequestSent, localCommandText } = require('../turn-state.js'); // PURE: a request's send instant — the prompt cache's in-flight fact (lane cache-warmth-tiles r4)
const STDIN_CONFIRM_MS = 600;   // the broken-stdin detector's confirm stage (session-stdout's ATTACH_PROBE_CONFIRM_MS, same reason)
/** B-02a3: the longest a Stop is taken to settle without the CLI's idle — the wrapper's own backstop for an owed turn (30 s,
 *  data/bin/chat-wrapper.js OWED_BACKSTOP_MS) and a margin; the CLI's idle ends it sooner (claude-stream-json). A Stop window
 *  the wrapper keeps open longer while a user's prompt hook runs (up to the hook's own timeout) is named, not covered. */
const STOP_SETTLE_MS = 35 * 1000;

const SENT = require('./sent-record.js'); // B-9a2e: what VibeSpace itself sent (instant, length, digest, kind — never the words)
/** The words a send carries: a client-built frame (a picture beside them) is its text blocks — what the transcript keeps. */
function wordsOfFrame(text) { try { const j = JSON.parse(text); if (j && j.type === 'user' && j.message) { const c = j.message.content; return Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => b.text || '').join('') : String(c == null ? '' : c); } } catch { } return text; }
function createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR, broadcastToSession, feedLive, autoResume, reattachLocalPty, ptyQuietSince, writeSessionInput = (s, line) => s.pty.write(line + '\n'), log = console.log, noteTurnSending = null, framesDir = path.join(__dirname, '..', '..', 'data', 'chat-frames') }) {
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
  function send(sessionId, text, { msgId: givenMsgId = null, origin = 'ws', by = null, steer = false, door = null } = {}) {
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
    // B-437e: a rewind is out — the CLI would run it FIRST and this message after it: the person's words wait, refused by
    // name with their door (the answer, at most the seconds left of the stated expiry; or Stop) — never past the expiry;
    // nothing written; an agent's dispatch is not the person's mistake
    // B-437e files tier (its reader): a FILES press out holds an agent's dispatch too — a compaction while the CLI puts files back
    // would leave «both» half done (the dispatch road reads a refusal as «not sent» and gives its hold back)
    const RQF = require('./rewind-requests.js');
    const fence = origin !== 'dispatch' ? RQF.rewindFenceLeft(session) : RQF.filesOutOf(session) ? RQF.rewindFenceLeft(session) : 0;
    if (fence > 0 && origin === 'group-handover') return { ok: false, code: 'rewind_out', left: Math.ceil(fence / 1000), error: 'A rewind is on its way — the group messages were not handed over; they keep waiting for the agent\'s next turn.' };   // B-02a3: nothing is lost
    if (fence > 0) { const left = Math.ceil(fence / 1000); return { ok: false, code: 'rewind_out', left, i18n: { key: 'A rewind is on its way — your message was not sent. Send it after the rewind answers (in {s} s at the latest), or stop the conversation.', params: { s: left } }, error: `A rewind is on its way — this message was not sent. Send it after the rewind answers (in ${left} s at the latest), or stop the conversation.` }; }
    const handing = origin === 'group-handover';   // B-02a3: the group messages a person's press hands to the RUNNING turn
    if (handing) {
      // the turn the CLI is RUNNING by its own records (claude-stream-json: init … result — a permission wait inside it counts;
      // after the result the wrapper would send the frame as a turn of its own, so the hub's «running» until idle does not)
      if (session._turnLive !== true) return { ok: false, code: 'not_mid_turn', error: 'VibeSpace does not see the agent in a turn right now — the group messages ride its next turn' };
      // a Stop settles until the CLI says idle (the wrapper holds every frame inside that window — a held frame would become the person's row)
      if (session._interruptTimer || (Number(session._stopAskedAt) > 0 && Date.now() - Number(session._stopAskedAt) < STOP_SETTLE_MS)) return { ok: false, code: 'stopping', error: 'the turn is being stopped — the group messages ride its next turn' };
      if (!enterSteers(sessionId, session)) return { ok: false, code: 'not_steerable', error: 'this conversation cannot take a message into its running turn — the group messages ride its next turn' };
    }
    const human = origin !== 'dispatch' && !handing;   // lane worker-dispatch: an agent's dispatch typing `/compact` is not the owner
    if (human) session._userInputAt = Date.now();   // the owner's own turn (§22 D2: the next-turn reports ride it as they ride any turn)
    else session._machineInputAt = Date.now();      // a machine turn: the next-turn group reports ride it under the echo guard's words
    const adapter = adapterRegistry.get(session.backend);
    if (!adapter) return { ok: false, code: 'send_failed', error: `no adapter for backend "${session.backend}"` };
    // A PERSON'S WORDS REACH A RUNNING TURN THE SAME WAY WHATEVER DOOR THEY CAME THROUGH: `steer` = the composer's own
    // decision (the page asked the same table, a held message included); `door: 'enter'` = a door with no keys of its own
    // (the For-you reply, a design comment, a doc comment) — it follows the conversation's Enter door
    if (door === 'enter' && human) steer = enterSteers(sessionId, session);
    const msgId = givenMsgId || (Date.now() + '-' + Math.random().toString(36).slice(2, 8));
    // NOTE: the user's message text is sent VERBATIM. Task context and
    // status-override notices are delivered through the harness's OWN
    // native hooks (SessionStart / UserPromptSubmit → vibespace-hook.mjs),
    // never by rewriting the user's input — modifying the message stream
    // is unstable and bypasses the CLI's mechanisms (user directive).
    let stdinPayload, userMsg;
    // a dispatch's frame names its origin: should the wrapper hold it mid-turn (2.369.354), it is never the person's
    // to edit and never comes back into their composer on Stop
    try { ({ stdinPayload, userMsg } = adapter.formatChatInput(text, handing ? null : msgId, handing ? { steer: true } : human ? (steer === true ? { steer: true } : {}) : { origin: 'dispatch' })); }   // B-02a3: a group hand-over carries no message id — nobody's frame in the wrapper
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
        try {
          fs.mkdirSync(framesDir, { recursive: true });
          const fp = path.join(framesDir, `${sessionId}-${Date.now()}.json`);
          fs.writeFileSync(fp, stdinPayload);
          payloadLine = JSON.stringify({ type: '_frame_file', path: fp });
        } catch (e) { log(`[${sessionId}] frame-file bypass failed (${e.message}) — falling back to direct stdin`); }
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
    try { writeSessionInput(session, payloadLine); }   // session-stdout's ONE typed-input write: a bridge that never spoke holds it for the heal (B-c20d)
    catch (e) {
      log(`[${sessionId}] chat-input write failed (${origin}): ${e.message}`);
      return { ok: false, code: 'send_failed', error: 'writing to the session failed: ' + e.message };   // 主开发 r11325 G3: true through every door (a press too)
    }
    if (givenMsgId) require('./session-broadcast.js').noteTaken(session, String(givenMsgId));   // 主开发 r11504 + r11607 T1: THE TAKE, KEPT WHERE THE WRITE SUCCEEDED — before any later step can throw; a resume judges a lost send on it, never on the ring's silence
    // 主开发 r11325 G1: A SEND THAT DID NOT GO LEAVES NOTHING BEHIND THAT SAYS IT WENT — the conversation set running, the request
    // stamped sent (the cache tile), the loop breaker cleared for a person's prompt, a compaction's «Compacting context…» told to
    // EVERY window and a Stop's SIGINT fallback cancelled happen only once the line WENT (here). Before, all were done ahead of the
    // write (the fallback's cancel ahead of every refusal past the fence too) and none put back: the hub and every window showed a
    // turn that never began until the conversation's next turn ended, it exited, or a window's attach healed the flag
    // New input means prior interrupt succeeded (or user proceeded) — cancel any pending SIGINT fallback to avoid killing mid-stream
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
      broadcastToSession(session, sessionId, { type: 'streaming-label', sessionId, label: session._streamingLabel, kind: 'compacting' });
    }
    // 主开发 r8941 (1) + r9062 (3): a reset mark's start is SENT by a sending that WENT — after the person's words were written to the
    // conversation (never before a write that can still fail), never for a local command that sends no turn (a first message `/model …`)
    if (!wasInFlight && noteTurnSending && !session._lastSendLocal) { try { noteTurnSending(session); } catch { } }
    SENT.noteFor(session, { text: wordsOfFrame(text), kind: handing ? 'peer' : human ? 'typed' : 'dispatch' });   // B-9a2e: the typed door's own record — a rebuild tells the person's words from a machine's (B-02a3 at the restack: a group hand-over's frame carries other sessions' words — `peer`, never the person's `typed`)
    if (userMsg && !handing) {   // B-02a3: a group hand-over draws no record of its own — the groups engine's cards do, once it was handed
      // verify r1 ① (lane worker-dispatch): the live record of a frame an AGENT typed carries who typed it — the
      // owner's viewers and the buffer replay see `origin {kind:'dispatch', name}`, never a user turn of their own
      if (!human) userMsg.origin = { kind: 'dispatch', name: (by && by.name) || null };
      session.buffer = trimRing(session.buffer + JSON.stringify(userMsg) + '\n', session, sessionId);
      feedLive(session, userMsg);
    }
    // Detect broken pty stdin: the wrapper writes _stdin_ack on
    // stdout immediately when it receives stdin input. If no ack
    // AND no byte at all came back from the pty within 5s, the pipe
    // is dead. Both signals checked for compat with old wrappers that
    // don't send _stdin_ack (wrapper only updates on server restart).
    // 2026-09-09: the "did anything come back" half asks the LIVENESS
    // STAMP (`ptyQuietSince`) instead of `session.buffer.length` — the
    // same fact read at the source, and a superset (a chat consumer
    // need not append every byte to session.buffer, and the terminal
    // branch swallows dtach's attach preamble outright). The HEAL is
    // the shared `reattachLocalPty`, which the restore-path attach
    // probe also uses: two triggers, one implementation.
    if (session.socketPath) {
      const sentAt = Date.now();
      session._stdinAckReceived = false;
      const silent = () => activeSessions.has(sessionId) && !session._stdinAckReceived
        && ptyQuietSince(session, sentAt); // no ack, and no byte came back (an old wrapper sends no ack, but the pty still speaks)
      setTimeout(() => { if (silent()) setTimeout(() => {
        // CONFIRMED AFTER A POLL PHASE (verify r1, reproduced on raw dtach): a blocked event loop runs the TIMERS phase
        // before the poll phase, so after a stall of 5 s or more this verdict ran ahead of the ack and the preamble that
        // had long since arrived — the bridge HAD connected and forwarded the input, and the heal replayed it: a second
        // billed turn. Judged again once the pending bytes are read (the attach probe's confirm stage, same reason).
        if (!silent()) return;
        // RE-SEND ONLY THROUGH A BRIDGE THAT NEVER SPOKE (lane-dead-bridge verify r1, reproduced on raw dtach): a dtach
        // client that spoke its attach preamble CONNECTED to a live master, and the input it forwarded sits in that
        // master's socket queue — read (attach, then every push) even after the client is killed. Re-sending through
        // the new attach then delivered the owner's message TWICE (the 15:05 shape: a stuck master, a connected but
        // never-attached client). A bridge that never spoke since it was opened (the device channel never opened, a
        // stale socket) has nothing queued — that is the one case the re-send exists for. WHAT is re-sent is the healer's
        // (B-c20d): EVERY input that bridge was handed, in order — this detector's own input re-sent alone lost a second
        // message typed inside its 5 s (the first re-send's ack ended the second detector).
        const neverSpoke = ptyQuietSince(session, Number(session._ptyOpenedAt) || 0);
        reattachLocalPty(sessionId, session, `Broken pty stdin detected (${neverSpoke ? 'this bridge never spoke — re-sending every input it was handed, in order' : 'this bridge had spoken — its queued input rides the re-attach, nothing re-sent'})`);
      }, STDIN_CONFIRM_MS); }, 5000);
    }
    return { ok: true, msgId };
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
  send.framesReady = framesReady;
  return { send, framesReady };
}

module.exports = { createUserInputSender };
