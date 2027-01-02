'use strict';
// CODEX-EVENTS STDOUT CONSUMER (harness S5, docs/design-harness-plugins.md
// §2.4): the 'codex-events' branch of setupSessionPty, moved VERBATIM out of
// src/server/session-stdout.js behind the protocol registry (./index.js).
// ORCH tier by design — it consumes the pool/quota engine
// (recordCodexQuotaSignal, noteTurnEnd) and the delivery ladder, so it cannot
// be bundled for the daemon; the harness descriptor only NAMES it
// (caps.streamProtocol = 'codex-events', the same row harness-contract pins).
// Per-attach state (lineBuf, the ANSI stripper) lives in the attach closure
// exactly as the inline branch kept it; every other field is on the session
// object (src/session-schema.js rows, owner 'stdout').
const { normalizeCodexSource, noteCodexTakenBack } = require('../../adapters/codex');
const CALLED = require('../called.js');   // what a conversation is called: its one writer
const { refusalBy, refusalLine } = require('../../model-refusal.js'); // B-e243: the vendor refused the conversation's model — its journal line
const { codexRefusalOf } = require('../../harnesses/model-refusals.js'); // B-e243: Codex's OWN measured reader (the one its descriptor declares)
const { codexErrorEnum } = require('../../harnesses/codex-quota.js'); // lane auto-resume-bulk: THE reader of codexErrorInfo's two shapes (never a second one)
const { acked, linkStateOf, withAge } = require('../../server/input-road.js'); // the wrapper's word that it read a line (主开发 r15374: a press counts from it)
const TURNS = require('../../server/turn-log.js');   // the turn log: a turn's start, the message it began with, its end, each by its record's own stamp: a backlog's too, told when it happened
const { opensLate } = require('../../server/turn-facts.js');   // PURE (row B-5418): a turn whose beginning came out of a backlog
const { standing: heardLate, goesOn } = require('../../server/heard-marks.js');   // whose last turn, which ended while nobody listened, is being heard
const { notSaved } = require('../../server/press-road.js');   // the words beside a mode's yes when its record is not on disk (主开发 r15762)
const { activityCode, failedForGood } = require('../../turn-state.js');   // PURE: which sentence the line over the input box is (r18136)
const SEEN = require('../../seen-marks.js'), { untell } = require('../../turn-carry.js');   // what the agent counts as told, and what of it a compaction takes (主开发 r18315)

const protocol = 'codex-events';

/** IS THE THREAD'S NAME, AS ITS WRAPPER SAYS IT, NEWS? Each of its records says it, and a wrapper that was started with a made-up name has no other. Where Codex's own file of names called the thread something since (src/server/session-brain.js `noteTitle`), only another word than its last one is: else the name went to and fro with each record and each list */
const wordsOf = new WeakMap();
function newsOfName(session, name) { const last = wordsOf.get(session); wordsOf.set(session, name); const o = CALLED.ownOf(session); return o.name !== name && !CALLED.wasGiven(session, name) && !(session._cliTitle && !o.explicit && (last === undefined || last === name)); }   // (…and the person's own name, said back by the program that was told it, is none: src/server/called.js)

/** 主开发 r5164 (2) / r5176 / r5235, a silence of the release: on every road of a hand-back (the ladder's own stash, a hand-over's restore,
 *  the re-stash) the entry is the ONLY copy of the frame a wrapper handed back — a stash whose file is not current (a held list, a failed
 *  write: its own health) is said by name in the journal, with its bound, never a path (the file system's code) */
function sayHandBackNotOnDisk(deliverRef, id, cid, n) {
  const h = cid ? deliverRef?.stashHealth?.() : null;
  if (h && h.durable === false) console.warn(`[deliver] ${id}: the frame the wrapper handed back (${n} chars, for ${cid}) is not on disk — ${h.held ? 'the list of messages waiting for conversations could not be read: lost if VibeSpace restarts before it reads again, unless that conversation\'s next turn takes it first' : `the stash could not be written (${h.code || (h.owed ? 'a write is owed' : 'its write failed')}): lost if VibeSpace restarts before it is written, unless that conversation's next turn takes it first`}`);
}
function create({ engine, deliverRef, permissionRulesRef }) {
  const { noteTurnEnd, recordCodexQuotaSignal, catchUpResetCreditFromBuffer, noteTurnRunning, noteTurnStart, noteTurnError, recordIsLate } = engine;
  function attach(session, id, ptyProcess, { feedLive, broadcastToSession, broadcastActiveSessions, readSessionMeta, writeSessionMeta, patchSessionMeta, updateSessionTodos }) {
    if (!goesOn.has(session)) TURNS.lost(session);   // a bridge that is there again: whose turn runs is not known until the next one begins (but its stream goes on where it was: nothing of it went by unheard)
    const compactionSaid = (() => { try { return require('../../harnesses').get(session.backend || '').compactionSaid; } catch { return null; } })();   // how its program says that what it was told may be gone, or null
    // THE WORD A RESTART LOSES (lane reset-path verify r10): before this bridge's first live byte, the keyed reset-credit
    // records the wrapper wrote to its own buffer file while no server was attached (a press that straddled the restart:
    // its read pushed, its `skipped`, its consume sent / answered) are read back for THIS session's open attempts — dtach
    // replays nothing, and r9 ② only took the words that reached the new engine live. Nothing to do when no attempt of
    // this session is open (the common attach costs no file read).
    try { catchUpResetCreditFromBuffer?.(session, id); } catch (e) { console.warn(`[reset-credit] ${id}: the buffer-file catch-up failed:`, e.message); }
    // lane queued-is-not-woke round 2: a (re)attach of a session whose wrapper holds frames of ours ASKS it for its queue
    // (queue-resync) — an entry its turn carried while the hub was down settles from the answer. Property access on the ref.
    try { deliverRef?.noteAttached?.(session); } catch (e) { console.warn(`[deliver] ${id}: queue re-ask failed: ${e.message}`); }
    let lineBuf = '';
    const stripAnsi = (value) => String(value || '').replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '');
    ptyProcess.onData((output) => {
      // Append, trim only past 1.5x cap — slicing a fresh 800KB string per
      // delta chunk was hundreds of MB/s of string churn while streaming
      session.buffer += output;
      if (session.buffer.length > 1200000) session.buffer = session.buffer.slice(-800000);
      lineBuf += output;
      let nlIdx;
      while ((nlIdx = lineBuf.indexOf('\n')) !== -1) {
        const line = lineBuf.substring(0, nlIdx).replace(/\r/g, '').trim();
        lineBuf = lineBuf.substring(nlIdx + 1);
        if (!line) continue;
        try {
          const msg = JSON.parse(stripAnsi(line).trim());
          if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack') { acked(session, msg); continue; }   // the detector's fact, and the end of a press it names (src/server/input-road.js)
          const payload = msg.payload || {};
          if (msg.type === 'event_msg' && payload.type === 'webui_hold') { try { require('../conversation-ops.js').provide({}).holdWrappers?.said(id, session, payload); } catch { } }   // its wrapper's word of a hold (src/server/hold-wrappers.js)
          // remote transport state (2.139.0 codex remote chat, B-0588) —
          // rides as an event_msg record from the wrapper; mirror the
          // claude branch's broadcast so the status-bar chip works
          if (msg.type === 'event_msg' && payload.type === '_remote_state') {
            const rs = { state: linkStateOf(payload.state, payload.lastError), attempts: payload.attempts || 0, at: Date.now(), lastError: payload.lastError || null, ...(payload.holds ? { holds: true } : {}),
              ...(payload.state === 'may-run' ? { pid: Number.isSafeInteger(payload.pid) && payload.pid > 0 ? payload.pid : null, why: payload.why === 'unread' ? 'unread' : 'no-birth' } : {}) };   // B-0bd4 U2 (r7574 (b))
            session._remoteState = payload.state === 'connected' ? null : rs;
            broadcastToSession(session, id, { type: 'remote-state', sessionId: id, ...withAge(rs) });
            continue;
          }
          // 主开发 r13238 (5): A FACT THE RESTORE TOOK UNREAD (the meta's word, its stream not read: `unread`) goes at the first record a
          // LOADING wrapper cannot write — a turn's start or an answer to a frame (it handles neither while its load stands): it had
          // landed, so the page's line goes and the frames marked meanwhile are handed on as landed
          if (session._resumeLoad && session._resumeLoad.unread === true && msg.type === 'event_msg' && (payload.type === 'task_started' || payload.type === 'peer_message_result')) {
            session._resumeLoad = null;
            broadcastToSession(session, id, { type: 'resume-loading', sessionId: id, state: 'none' });
            try { deliverRef?.noteLoadLanded?.(session); } catch (e) { console.warn(`[deliver] ${id}: the load's landing note failed (${(e && (e.code || e.name)) || 'Error'})`); }
          }
          // r12881 (lane lg-providers, 主开发 r12883): A RESUME THAT LOADS — the wrapper's word kept on the session (the attach status
          // carries it: a page opened meanwhile draws the same line) and said to every page; the record ALSO goes on to the normalizer
          // (an ended resume is one notice in the conversation). Only the facts: the history file's bytes (or none), the start, why it
          // ended; the page counts the seconds
          if (msg.type === 'event_msg' && payload.type === '_resume_loading') {
            const n = (v) => (Number.isFinite(v) && v >= 0 ? v : null);
            const st = payload.state === 'loading' ? 'loading' : payload.state === 'loaded' ? 'loaded' : 'ended';
            session._resumeLoad = st === 'loading' ? { state: st, bytes: n(payload.bytes), startedAt: n(payload.startedAt), fork: payload.fork === true } : null;
            broadcastToSession(session, id, { type: 'resume-loading', sessionId: id, state: st, bytes: n(payload.bytes), startedAt: n(payload.startedAt), fork: payload.fork === true });
            // r13019 / r13025: LANDED — the frames the load held are answered only from here on (the wrapper's ready gate opens after
            // this record), so their settle bound counts from now (src/server/conversation-deliver.js noteLoadLanded, found by THIS
            // session: a fork still carries its parent's id here); an ENDED load runs none
            if (st === 'loaded') { try { deliverRef?.noteLoadLanded?.(session); } catch (e) { console.warn(`[deliver] ${id}: the load's landing note failed (${(e && (e.code || e.name)) || 'Error'})`); } }
            else if (st === 'ended') { try { deliverRef?.noteLoadGone?.(session); } catch (e) { console.warn(`[deliver] ${id}: the load's end note failed (${(e && (e.code || e.name)) || 'Error'})`); } }   // r13238 (2): no turn will run for what it held — given back now
          }
          const nextThreadId = msg.type === 'session_meta'
            ? payload.id
            : msg.type === 'wrapper_meta'
              ? payload.threadId
              : null;
          // Name ONLY from meta records: every codex function_call carries
          // payload.name = the TOOL name ('shell'…) — ungated, each tool call
          // renamed the session + 2 sync meta writes + 2 broadcasts, forever
          // (audit round-2, high). Real thread names arrive via
          // session_meta/wrapper_meta only.
          const threadsOwn = msg.type === 'session_meta' || msg.type === 'wrapper_meta', nextThreadName = threadsOwn
            ? (payload.session_name || payload.sessionName || payload.threadName || payload.name || payload.thread?.name || null)
            : null;
          // the thread's own records name its source; the `source` of any other says who wrote that record (a compaction's «item», the rules' «config/read»), and read here it made a review a plain conversation
          const sourceMeta = threadsOwn && payload.source ? normalizeCodexSource(payload.source) : null;
          let changed = false;
          // THE SESSION'S EFFORT, from the process that owns it (2.369.62):
          // `session._effort` used to move only when a CLIENT clicked the
          // status-bar picker, so an effort the wrapper adopted from the thread
          // (spawn env empty) or a `/effort` typed into the chat never reached
          // session-meta — and the next resume spawned with a stale value that
          // then labelled every turn. wrapper_meta.effortNext = what the next
          // turn will run at = exactly what a resume must carry.
          //
          // ONE FACT, NOT TWO (r2 review): `effortNext` is the ONLY field this
          // may read. `effort` is the LAST TURN's level — the very conflation
          // this release exists to end — and `effortNext: null` is a POSITIVE
          // statement ("nothing pending: the agent's own config decides"), not
          // a gap to fill. Falling back to `effort` made picking "Auto (model
          // default)" write the last turn's level into session-meta, so the
          // attach payload, the chip after a restart and the next resume spawn
          // all re-commanded a level the user had just cleared. A wrapper that
          // predates this release sends NEITHER field ⇒ `undefined` ⇒ we leave
          // `session._effort` exactly where master left it.
          if (msg.type === 'wrapper_meta' && payload.effortNext !== undefined) {
            const nextEffort = payload.effortNext || null;
            if ((session._effort || null) !== nextEffort) {
              // WHICH FACT this new value is (B-6b6d): if we had commanded
              // nothing, the wrapper is reporting what the THREAD itself runs
              // at (it adopted it on resume) — that is the conversation's own
              // value. If it moves away from a value we DID command, someone
              // changed it inside the session (`/effort` in the chat, another
              // client's picker) — that is a choice for this session. The panel
              // must never keep calling a hand-changed value "the conversation's
              // own" (the contradiction 2.369.58's r2 review removed).
              session._effortOrigin = (session._effort || null) === null ? 'conversation' : 'chosen';
              session._effort = nextEffort;
              changed = true;
            }
          }
          // THE SANDBOX AND THE APPROVAL IT RUNS UNDER, in the wrapper's own words, whoever changed them (src/mode-reach.js): kept with the conversation, for a restart hears no record again
          // …and what the turn that begins runs under (its turn_context), for a mode picked while a turn runs holds from the next one on; and, in the memory alone, which command a person said yes to while it runs
          {
            const reach = require('../../mode-reach.js'), said = reach.codexHears(session._modeSaid, msg.type, payload);
            if (said) { session._modeSaid = said; changed = true; }
            reach.noteCommand(session, msg, { byLead: (rid, call) => require('../team-approvals.js').current().gave(session, rid, call) });   // (a lead's yes is not the person's)
          }
          // A mid-life thread id change (thread/fork, a resume that minted a
          // new id) re-points the session here AND the normalizer's ledger-key
          // default: the SAME wrapper_meta record reaches it through feedLive
          // below (codex-message-manager._adoptThreadId replaces on
          // wrapper_meta.threadId, constructor default or not), in stream
          // order — a rebuild in flight queues it behind the history, which a
          // direct assignment into the normalizer from here would not honour.
          if (nextThreadId && session.backendSessionId !== nextThreadId) {
            let idWas = null, idVerdict = null;   // row B-9bf6: the change's old id and noteIdChange's verdict, for the call after the adoption
            if (session.backendSessionId) {
              const prev = session.forkedFrom || [];
              if (!prev.includes(session.backendSessionId)) prev.push(session.backendSessionId);
              session.forkedFrom = prev;
              // row B-98ea unit 3 M3: a requested fork's FIRST change is the fork; any other change of this session's thread is a copy
              idWas = session.backendSessionId; idVerdict = require('../../copied-from.js').noteIdChange(session, session.backendSessionId, { forkRequested: !!session._forkRequested });
            }
            session.backendSessionId = nextThreadId;
            session.claudeSessionId = null;
            changed = true;
            if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, nextThreadId, idVerdict);   // row B-9bf6 r11365 K2: after the adoption
          }
          if (nextThreadId) require('../sent-record.js').adoptFor(session);   // B-9a2e part 2: an id report (new or the same) — the sends made before the first one follow it
          if (nextThreadName && newsOfName(session, nextThreadName)) {
            CALLED.own(session, nextThreadName);
            changed = true;
          }
          // THE THREAD'S OWN FOLDER, FROM THE THREAD'S OWN RECORDS ONLY (主开发 r14859, unit one): session_meta and turn_context
          // carry the folder the thread runs in; every command's exec_command_begin carries THE COMMAND's folder (the wrapper's
          // item cwd) — read here, it moved the conversation's folder to wherever one command ran, so a Codex conversation that
          // is a member of its group by folder was found in no group at its own task call, and one command inside a folder row
          // of ANOTHER group made it a member of that group (its context block, its log) until the next turn.
          // The folder is the conversation's — a FENCE between groups; a card that shows where a command ran reads the event.
          if ((msg.type === 'session_meta' || msg.type === 'turn_context') && payload.cwd && session.cwd !== payload.cwd) {
            session.cwd = payload.cwd;
            changed = true;
          }
          // 主开发 r15027: THE PERMISSION A PERSON SET ON A RUNNING CODEX, CONFIRMED — the wrapper's record after the press names the mode it
          // runs in; the hub's copy (what a restart carries, the record on disk) stayed the START's before. Only the mode that was asked: the
          // wrapper's own word for a start it degraded (no sandbox on this machine: «read-only» runs as «default») is no person's change
          let picked = null, saved = null;
          const ST = require('../../stated-picks.js'), press = msg.type === 'wrapper_meta' && typeof payload.permissionMode === 'string' ? ST.confirmsMode(session, payload.permissionMode) : null;
          if (press) {
            picked = payload.permissionMode;
            try { require('../conversation-ops.js').modePressed(session, press); } catch { }   // …and it is the conversation's own from here on (src/stated-picks.js)
            if (session._permissionMode !== payload.permissionMode) { require('../mode-notes.js').byPress(session, id, press); session._permissionMode = payload.permissionMode; changed = true; }
          }
          if (sourceMeta) {
            const nextFields = {
              sourceKind: sourceMeta.sourceKind || null,
              agentKind: sourceMeta.agentKind || 'primary',
              agentRole: sourceMeta.agentRole || '',
              agentNickname: sourceMeta.agentNickname || '',
              parentThreadId: sourceMeta.parentThreadId || null,
            };
            for (const [key, value] of Object.entries(nextFields)) {
              if ((session[key] || null) !== (value || null)) {
                session[key] = value;
                changed = true;
              }
            }
          }
          if (changed && session.sockName) {
            saved = writeSessionMeta(session.sockName, {
              ...(readSessionMeta(session.sockName) || {}), // preserve keys not re-listed (agentToken/taskId/accountId)
              name: session.name,
              cwd: session.cwd,
              backend: session.backend,
              backendSessionId: session.backendSessionId,
              claudeSessionId: null,
              sourceKind: session.sourceKind || null,
              agentKind: session.agentKind || 'primary',
              agentRole: session.agentRole || '',
              agentNickname: session.agentNickname || '',
              parentThreadId: session.parentThreadId || null,
              forkedFrom: session.forkedFrom || null,
              copiedFrom: session.copiedFrom || null,   // row B-98ea unit 3 M3 (src/copied-from.js)
              permissionMode: session._permissionMode || null, modeSaid: session._modeSaid || undefined,
              effort: session._effort || null,
              // …AND WHICH FACT IT IS (B-6b6d round 3). This consumer AUTHORS
              // `_effortOrigin` a few lines up, so it must write it with the
              // value it describes: without this the disk kept the SPAWN's
              // origin while memory moved on, and after a restart
              // boot-restore rebuilt `_effortOrigin` from that stale key —
              // Session Properties then called a value the user had just
              // changed by hand inside the session "this conversation's own
              // value", the exact contradiction the origin exists to remove.
              // `modelOrigin` is deliberately NOT listed: nothing here
              // authors it, and the spread above already carries it through.
              // Re-listing a key this writer does not own would stamp `null`
              // over a real disk value for any session object that lacks the
              // field (leg ⑦'s negative control pins that it survives).
              effortOrigin: session._effortOrigin || null,
              createdAt: session.createdAt,
              webuiSessionId: id,
              mode: session.mode,
            }, { durable: true, whole: true });   // r3141: a whole record from the live conversation (restates a torn one)
            broadcastActiveSessions();
          }
          // 主开发 r15748: …and the pages hear the yes the Claude and ACP readers send, after the disk: a page that did not hear it went on holding the
          // mode from before this one, and turned its badge back to THAT when a later press was lost (a narrower word than the mode that ran)
          if (picked) Promise.resolve(saved).then((ok) => broadcastToSession(session, id, { type: 'permission-mode-ack', sessionId: id, ok: true, mode: picked, ...notSaved(ok) }), () => { });
          // Track turn lifecycle: streaming state + activity label
          {
            let newLabel = null;
            if (msg.type === 'event_msg') {
              const evType = payload.type;
              if (evType === 'task_started' && payload.turn_id) {
                session._isStreaming = true; session._turnTold = true; newLabel = 'thinking...'; try { if (!recordIsLate?.(session, msg)) noteTurnRunning?.(session); } catch { } // lane auto-resume-bulk: a turn that starts ends the stop — never a backlog's (a replay after a restart)
                try { TURNS.opened(session, { at: Date.parse(msg.timestamp), turn: payload.turn_id, late: !!recordIsLate?.(session, msg) }); } catch { }
                try { if (!recordIsLate?.(session, msg)) noteTurnStart?.(session); } catch { }   // B-f276 (主开发 r5188 (1)): the turn's start ends the turn before's held mark (a turn the wrapper's death ended has no task_complete) — never a backlog's
                if (session._turnPersonStop && !recordIsLate?.(session, msg)) session._turnPersonStop = false;   // B-60a0 U4 follow (r14198 F5): the next turn's start ends a person's Stop mark
                // lane queued-is-not-woke (law 1): the turn's start (said as «running since»), the edge a queued frame waits for
                session._turnOpenedAt = Date.now();   // not _turnStartedAt (turn-state's request-out instant, its two writers only)
                opensLate(session, !!recordIsLate?.(session, msg), msg.timestamp);   // row B-5418
                session._turnOpenSaidAt = Date.parse(msg.timestamp) || null;   // lane queued-is-not-woke laws 2 + 3 (Shape B): the opening AS THE RECORD STATES IT (src/server/wait-watch.js «its turn opened at»); none ⇒ «it is in a turn»
                try { const qc = session.backendSessionId || session.claudeSessionId; if (qc) deliverRef?.noteTurnStarted?.(qc); } catch (e) { console.warn(`[deliver] ${id}: turn-start note failed: ${e.message}`); }
              }
              // (an error IN THE MIDDLE of a turn, which the program tries again by itself or whose end comes with a record of its own, ends nothing: taken for an end, the rest of that turn was told as idle, 主开发 r19887)
              else if (evType === 'task_complete' || evType === 'turn_aborted' || (evType === 'task_failed' && failedForGood(payload))) {
                session._isStreaming = false; newLabel = ''; session._turnTold = true;
                try { if ((evType !== 'task_failed' || payload.turn_id) && payload.willRetry !== true && payload.will_retry !== true) TURNS.ended(session, TURNS.codexEnd(evType, /limit|quota|overload/i.test(codexErrorEnum(payload.codexErrorInfo ?? payload.codex_error_info).name) || !!refusalBy(codexRefusalOf, payload)), { at: Date.parse(msg.timestamp), turn: payload.turn_id || null }); } catch { }   // (a failure that names no turn ended none: a /compact that was refused, an error in the middle)
                delete session._turnOpenSaidAt;   // the cut (D): the opening said is the turn running NOW — cleared at its end record
                try { const qc = session.backendSessionId || session.claudeSessionId; if (qc) deliverRef?.noteTurnEnded?.(qc); } catch (e) { console.warn(`[deliver] ${id}: turn-end note failed: ${e.message}`); }
              }
              // 主开发 r18315: A COMPACTION TOOK THE TASK GROUPS' TEXTS OUT OF THE THREAD (Codex keeps the person's messages and a summary; ours are a developer's), so nothing counts as told from here on and the next turn tells it
              // again, as behind one of Claude's (src/agent-routes.js startCameIn). The program's own word at its END, once a compaction; an older wrapper's `rpc` was said as it was asked for. Not judged by its age: a record out of a stream
              // that stood still tells of a compaction all the same, and the hub was asked meanwhile. IN THE MIDDLE of a turn: the rest of that turn goes without them. …and where turns are taken back (row B-74ae) what rode on them went with them: the descriptor says which records tell of either
              const gone = compactionSaid && compactionSaid.of(msg);
              if (gone && SEEN.compacted(session, gone.id, gone.at)) {
                untell(session);
                // saved HERE, one write a compaction, by a patch (the record is not read on the loop): the wrapper's file is a ring, and the rest of a long turn, or a goal's turns, push this record out of it before the next prompt saves anything
                if (session.sockName && typeof patchSessionMeta === 'function') Promise.resolve(patchSessionMeta(session.sockName, { seenMarks: SEEN.marksOf(session) }, { owner: id })).catch(() => { });
              }
              // with the first letters of a text the line over the box is the text's, with those of its thinking the thinking's (主开发 r19223; row B-f955): a whole item says the same behind them
              if (session._isStreaming && evType === 'agent_message_delta') newLabel = 'responding'; else if (session._isStreaming && evType === 'agent_reasoning_delta') newLabel = 'thinking...';
              if (evType === 'queue_changed') { try { const qc = session.backendSessionId || session.claudeSessionId; if (qc) deliverRef?.noteQueueItems?.(qc, payload.items, { fresh: payload.fresh === true, read: payload.read === true, keeps: true, session }); } catch (e) { console.warn(`[deliver] ${id}: queue note failed: ${e.message}`); } }
              // B-0ec4: the wrapper's own answer to a queue edit — a frame its sender takes back is taken, or had already started, by THIS word
              else if (evType === 'queue_op_result') { try { const qc = session.backendSessionId || session.claudeSessionId; if (qc) deliverRef?.noteQueueOp?.(qc, payload); } catch (e) { console.warn(`[deliver] ${id}: queue answer note failed: ${(e && (e.code || e.name)) || 'an error'}`); } }
              else if (evType === 'user_turn') TURNS.carried(session, payload.msg_id, { turn: payload.turn_id || null, began: payload.began === true });   // the wrapper's word for which message a turn began with (B-437e)
              else if (evType === 'reminder_turn') TURNS.begun(session, { turn: payload.turn_id, by: { kind: 'hub' }, w: TURNS.REMINDER });   // …and for the two that hold none: VibeSpace's own reminder,
              else if ((evType === 'review_started' && payload.delivery === 'detached') || (evType === 'wrapper_says' && payload.code === 'review-not-started')) TURNS.dropped(session, TURNS.REVIEW_DOOR);   // a review that is no turn of this conversation
              else if (evType === 'review_started') TURNS.begun(session, { msgId: TURNS.REVIEW_DOOR });   // …and a review a person asked for at the page's door (a typed one is named above)
              else if (evType === 'rewind_answer') { if (!session.host && payload.result && payload.result.path) noteCodexTakenBack([payload.result.path]); }   // B-437e unit 3a: the file the conversation goes on in, known at once (a paired machine's comes with its fetch)
              else if (evType === 'goal_updated' && payload.goal) {
                session._goal = payload.goal.objective || null;
                session._goalElapsed = (payload.goal.timeUsedSeconds || payload.goal.time_used_seconds || 0) * 1000;
                session._goalStatus = payload.goal.status || null; if (payload.unchanged) TURNS.dropped(session, TURNS.GOAL_DOOR);   // the goal that ran runs on: the one that was asked for was not set, and its mark is none of this one's
                broadcastToSession(session, id, { type: 'goal-updated', sessionId: id, goal: session._goal, goalElapsed: session._goalElapsed, goalStatus: session._goalStatus });
              } else if (evType === 'goal_cleared') {
                if (session._goal) session._prevGoal = session._goal;
                session._goal = null; session._goalElapsed = 0; session._goalStatus = null; TURNS.dropped(session, TURNS.GOAL_DOOR);
                broadcastToSession(session, id, { type: 'goal-updated', sessionId: id, goal: null, ...(payload.unchanged ? {} : { statusMsg: 'Goal cleared' }) });   // `unchanged` (B-a134): what was asked for was not done, which its own sentence says (`wrapper_says`)
              }
            } else if (msg.type === 'response_item') {
              const itemType = payload.type;
              if (itemType === 'message' && payload.webui_peer && payload.webui_queue_id) TURNS.names(session, payload.webui_queue_id, { name: payload.webui_peer.name || null, text: (Array.isArray(payload.content) ? payload.content : []).map((c) => (c && c.text) || '').join('\n') });   // whose words that id is
              if (itemType === 'reasoning' || itemType === 'function_call' || (itemType === 'message' && payload.role === 'assistant')) TURNS.answers(session);   // …and whoever wrote stands in front of its answer
              if (itemType === 'message' && payload.role === 'assistant') newLabel = 'responding';
              else if (itemType === 'function_call') newLabel = `running ${payload.name || 'tool'}`;
              else if (itemType === 'reasoning') newLabel = 'thinking...';
            }
            if (newLabel !== null && session._streamingLabel !== newLabel) {
              session._streamingLabel = newLabel;
              broadcastToSession(session, id, { type: 'streaming-label', sessionId: id, label: newLabel, kind: session._streamingKind || null, says: activityCode(newLabel) });
            }
          }
          if (msg.timestamp) TURNS.said(session, Date.parse(msg.timestamp));   // the turn log's clock, behind what the record itself says of a turn
          // Codex quota signals → pool/auto-resume engine (P2): readings +
          // typed exhaustion, relayed by the wrapper (older wrappers simply
          // never emit these — additive, no capability gate needed)
          // (reset_credit_sent, lane reset-path: the consume LEFT — the floor and the charge start there)
          // (the whole RECORD rides along — verify r5: its own `timestamp` is how a backlog reading / wall is told from a live one)
          if (msg.type === 'event_msg' && (msg.payload?.type === 'rate_limits_updated' || msg.payload?.type === 'task_failed' || msg.payload?.type === 'reset_credit_result' || msg.payload?.type === 'reset_credit_sent')) {
            try { recordCodexQuotaSignal?.(session, msg.payload, msg); } catch {}
          }
          // lane auto-resume-bulk: a task_failed IS codex's turn end — its typed `codexErrorInfo` says whether the MODEL'S
          // OVERLOAD ended it (serverOverloaded ⇒ the stop fact); a usage wall was already taken by the wall machine above
          // (a backlog's record is not why it stopped NOW; an error the app-server says it will RETRY ended nothing; the stop's
          // instant is the record's own)
          if (msg.type === 'event_msg' && msg.payload?.type === 'task_failed' && msg.payload.turn_id && msg.payload.willRetry !== true && msg.payload.will_retry !== true) { try { deliverRef?.noteTurnFailed?.(session, msg, { late: !!recordIsLate?.(session, msg) }); } catch (e) { console.warn(`[deliver] ${id}: the end of a failed turn was not told (${(e && (e.code || e.name)) || 'an error'})`); } }   // row B-5418: it has no end record behind it. (an error in the middle of a turn, and a line that never reached the program, name no turn). One out of a backlog closes what waited for that turn, and nothing else
          if (msg.type === 'event_msg' && msg.payload?.type === 'task_failed' && (!recordIsLate?.(session, msg) || heardLate.has(session)) && msg.payload.willRetry !== true && msg.payload.will_retry !== true) {
            try { const p = msg.payload; const said = typeof p.error === 'string' ? p.error : (p.error && typeof p.error.message === 'string' ? p.error.message : null); noteTurnError?.(session, codexErrorEnum(p.codexErrorInfo ?? p.codex_error_info).name || null, said, { final: true, at: Date.parse(msg.timestamp) || null }); } catch { }
          }
          // B-e243 (lane lg-providers, 主开发 r12733): the vendor REFUSED this conversation's model — said ONCE in the journal by its codes and
          // the machine's id, never the vendor's words (the conversation's card says it to the person); a backlog's record is not said
          if (msg.type === 'event_msg' && msg.payload?.type === 'task_failed' && !recordIsLate?.(session, msg)) {
            try { const r = refusalBy(codexRefusalOf, msg.payload); if (r) console.warn(refusalLine({ sessionId: id, hostId: session.host || null, codes: r.codes })); } catch { }
          }
          // B-60a0 U4 (r14080 (ii), fence 2; r14085 (4), the find): AN ABORTED TURN ENDS ITS PER-TURN STATE HERE, as the claude reader's turn
          // ends at its result (a person's Stop among them) — a wall signal of the stopped turn never rides into the next turn's end. A turn A
          // JUMP stopped (the wrapper's turn_aborted names it) ends under the mark the engine reads (`_turnJumpStop`: onWalledTurn keeps the
          // wall and arms no continue); the mark dies at the next record. A turn the person stopped ends unmarked: the engine judges its wall
          // at ITS end, as the claude reader's (the engine holds no rule of a person's Stop — for either reader)
          if (session._turnJumpStop) session._turnJumpStop = false;
          if (msg.type === 'event_msg' && msg.payload?.type === 'turn_aborted') {
            if (msg.payload.jump && typeof msg.payload.jump === 'object') session._turnJumpStop = true;
            try { noteTurnEnd?.(session, msg); } catch { /* an aborted turn: the turn end as task_complete's */ }
          }
          // codex turn boundary (task_complete; task_failed classifies
          // inside recordCodexQuotaSignal) — same wall machine as claude
          if (msg.type === 'event_msg' && msg.payload?.type === 'task_complete') {
            try { noteTurnEnd?.(session, msg); } catch {}   // the record itself (U1 cure 2's read): a replayed backlog's task_complete settles nothing — it never clears a restored mark
          }
          // rpc-queue delivery honesty (peerDelivery registry lane): the
          // deliver ladder returned ok on the stdin write, so a wrapper-side
          // failure (queue/add rejected, turn/start error) must RE-STASH the
          // text for next-turn injection — never silently lose a promised
          // message. (ok:true needs no action: the wrapper recorded it.)
          // PROPERTY ACCESS, never a call (round-3 verifier, reproduced): the
          // lazy singleton refs are mk() Proxies over a plain `{}` target —
          // truthy, but NOT callable. `deliverRef()` threw TypeError on every
          // failed delivery and the bare `catch {}` ate it, so this lane
          // logged "re-stashing" and stashed nothing. The catch now logs the
          // message verbatim: a degrade path that swallows its own bug is the
          // only reason this survived (2.276.0 writer-sweep lesson).
          if (msg.type === 'event_msg' && msg.payload?.type === 'peer_message_result' && msg.payload.ok === false && msg.payload.text) {
            const cid = session.backendSessionId || session.claudeSessionId;
            console.log(`[deliver] rpc-queue wrapper delivery failed (${msg.payload.reason || 'unknown'}) — re-stashing for ${cid}`);
            // lane queued-is-not-woke: the words came back — a queued frame holding them is handed back (its owed charge released)
            const maybe = msg.payload.maybe === true;   // B-b79a: its program gave no answer, and nobody knows whether the words went in
            let ours = false;   // a frame the ladder holds is stashed BY the ladder (with the ref its drain answers) — never twice
            try { if (cid && (!msg.payload.mode || msg.payload.mode === 'undelivered')) ours = deliverRef?.noteHandedBack?.(cid, String(msg.payload.text), msg.payload.reason || null, maybe, msg.payload.mode === 'undelivered') === true; } catch (e) { console.warn(`[deliver] ${id}: hand-back note failed: ${e.message}`); }
            // A HAND-OVER'S FRAME THAT CAME BACK IS ITS ORIGINAL ENTRIES (channel-jump verify r2): the frame's text names
            // its hand-over; the hub restores each entry to its own store with its own kind / label (was: ONE combined
            // notice — "1 VibeSpace notice" for five, the job results gone from their store). Property access on the ref.
            let restored = ours ? 1 : 0;
            try { if (cid && !ours) restored = deliverRef?.restoreFrame?.(cid, String(msg.payload.text), { kind: msg.payload.kind || null, fromName: msg.payload.fromName || null, maybe }) || 0; } catch (e) { console.warn(`[deliver] ${id}: hand-over restore failed: ${e.message}`); }   // kind = the frame's PATH as the wrapper echoes it (verify r4: a peer's frame is never a hand-over)
            if (!restored) {
              try { if (cid) deliverRef?.stashFor?.(cid, { source: 'agent', kind: msg.payload.kind || null, fromName: msg.payload.fromName || null, text: String(msg.payload.text), lift: deliverRef.holdOwes?.(cid) || null, ...(session.host ? { letIn: session.host } : {}), ...(maybe ? { held: { kind: 'not-reachable', maybeDelivered: true, unanswered: true } } : {}) }); } // kind = the wrapper's echo of the frame's PATH (S3 verify F3; an older wrapper echoes none ⇒ unknown, never guessed from the name)
              catch (e) { console.warn(`[deliver] ${id}: re-stash failed: ${e.message}`); }
            }
            try { sayHandBackNotOnDisk(deliverRef, id, cid, String(msg.payload.text).length); } catch { /* the health is a report */ }   // r5164 (2): the frame's only copy, not on disk — said
          }
          // A notification that could NOT be steered fell back to the queue
          // (the turn ended between the check and the RPC, or it was a
          // review/compact turn). It was delivered either way — but the lane
          // it actually took is the fact an operator needs when a session
          // shows a queued notification the design says should have steered.
          if (msg.type === 'event_msg' && msg.payload?.type === 'peer_message_result' && msg.payload.ok === true && msg.payload.steerFailed) {
            console.log(`[deliver] rpc-queue: turn/steer refused (${msg.payload.steerFailed}${msg.payload.steerDetail ? ': ' + msg.payload.steerDetail : ''}) — the notification took the '${msg.payload.mode}' lane instead`);
          }
          // THE SPEND SETTLEMENT for that same answer (r2). The ladder does not
          // charge a notification it predicted would be STEERED into a turn
          // already running — that opens no turn, so charging it would spend
          // the money ceiling on nothing and then refuse the auto-resume
          // continue that does cost. The prediction can be wrong (the turn
          // ended between the check and the RPC; a review/compact turn is not
          // steerable), and the wrapper is the only party that knows: `mode`
          // 'steered' drops the withheld charge, 'queued'/'turn' charges it
          // now. ok:false charges nothing — the re-stash above keeps the words
          // and they ride a turn that was going to happen anyway.
          // PROPERTY ACCESS on the lazy ref, never a call (the mk() Proxy
          // lesson two blocks up); the degrade catch logs verbatim.
          if (msg.type === 'event_msg' && msg.payload?.type === 'peer_message_result') {
            const cid = session.backendSessionId || session.claudeSessionId;
            try { if (cid) deliverRef?.settleRpcDelivery?.(cid, { ok: msg.payload.ok !== false, mode: msg.payload.mode || null, text: typeof msg.payload.text === 'string' ? msg.payload.text : null, maybe: msg.payload.maybe === true, did: msg.payload.jump && typeof msg.payload.jump.did === 'string' ? msg.payload.jump.did : null }); }   // B-60a0 U4: told or not (r13989); `text`: of which frame it is said (B-6b6b)
            catch (e) { console.warn(`[deliver] ${id}: spend settle failed: ${e.message}`); }
          }
          // READ-ONLY permission-rule answer (owner ruling 10): the wrapper
          // replied to `read-permission-rules`. It goes to exactly ONE place —
          // the pending HTTP read that asked for it, matched by requestId.
          // It is NOT a client-facing record: nothing in the browser consumes
          // a `permission_rules` record, so a second window watching the same
          // session still has to click its own button (each door is
          // human-triggered by design; there is no cached tree to invalidate).
          // It is in the normalizer's SKIPPED_EVENT_TYPES for that reason —
          // deliberately card-less, never an "unknown record" (round-2
          // verifier: the earlier version of this comment promised a live
          // broadcast the client never implemented).
          // PROPERTY ACCESS, never a call (round-3 verifier, reproduced on the
          // real registry): `permissionRulesRef` is an mk() Proxy over `{}` —
          // `ref()` is a TypeError, so EVERY answer was dropped and every
          // "Show rules…" on a live codex session waited out the 20s timeout
          // and reported `read-failed`. The Proxy's get trap already returns a
          // BOUND method, or `undefined` while the singleton is not up yet, so
          // the optional chain is the whole null check.
          if (msg.type === 'event_msg' && msg.payload?.type === 'permission_rules') {
            try { permissionRulesRef?.onWrapperRecord?.(id, msg.payload); } catch (e) { console.warn(`[permission-rules] ${id}: answer handling failed: ${e.message}`); }
          }
          // lane artifacts-model: apply_patch → the conversation's deliverable rows + their cards (the descriptor's hook reads it)
          if (msg.type === 'response_item' && msg.payload?.name === 'apply_patch') { try { require('../artifact-registry.js').observe(session, msg); } catch (e) { console.warn('[codex] artifacts consumer failed:', e.message); } }
          // Codex plan tool → the session's live TODO summary (board pill)
          if (msg.type === 'event_msg' && msg.payload?.type === 'plan_updated' && Array.isArray(msg.payload.plan)) {
            updateSessionTodos(session, msg.payload.plan.map((p) => ({
              content: p.step || '',
              status: (p.status === 'inProgress' || p.status === 'in_progress') ? 'in_progress' : (p.status === 'completed' ? 'completed' : 'pending'),
            })));
          }
          feedLive(session, msg);
        } catch {
          broadcastToSession(session, id, { type: 'output', sessionId: id, data: line + '\n' });
        }
      }
    });
  }
  return { protocol, attach };
}
module.exports = { protocol, create, newsOfName };
