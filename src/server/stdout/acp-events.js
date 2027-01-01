'use strict';
// ACP-EVENTS STDOUT CONSUMER (harness S5, docs/design-harness-plugins.md
// §2.4): the 'acp-events' branch of setupSessionPty (added 2.369.29 with the
// generic ACP v1 harness), moved VERBATIM out of src/server/session-stdout.js
// behind the protocol registry (./index.js). ORCH tier: it consumes the wall
// machine's noteTurnEnd, the model registry (noteHarnessModels) and the
// delivery ladder — the descriptor only NAMES it (caps.streamProtocol =
// 'acp-events'; acpHarness() refuses any other value). Per-attach state
// (lineBuf) lives in the attach closure as before; everything else is on the
// session object.
const { acked } = require('../input-road.js');   // the wrapper's word that it read a line (主开发 r15374: a press counts from it)
const TURNS = require('../turn-log.js');   // the turn log: a turn's start, the message it began with, its end, each by its record's own stamp
const { opensLate } = require('../turn-facts.js');   // PURE (row B-5418): a turn whose beginning came out of a backlog
const { goesOn } = require('../heard-marks.js');   // whose stream goes on where it was, over a line that is made again
const { notSaved } = require('../press-road.js');   // the words beside a mode's yes when its record is not on disk (主开发 r15762)
const { openedSaid } = require('../../resume-line.js');   // PURE: what a conversation was opened with (r16227 (4))
const SEEN = require('../../seen-marks.js'), { untell } = require('../../turn-carry.js');   // what the agent counts as told, and what of it a compaction takes (row B-c19d)
const { activityCode } = require('../../turn-state.js');   // PURE: which sentence the line over the input box is (r18136)

const protocol = 'acp-events';
/** dtach's clear-screen kickoff to an attaching client — the SAME burst claude-stream-json.js strips
 *  (DTACH_CLEAR_PREAMBLE) — arrives in front of the wrapper's FIRST line. Unstripped, that line failed JSON.parse and
 *  went out as terminal output (lane agy-harness-fixes-2: for a Resume it is the `session` record that carries the mode —
 *  the hub never learned it, the resumed window's chip said «default» while agy ran «Never ask»). */
const DTACH_CLEAR_PREAMBLE = /^(?:\x1b\[H|\x1b\[[0-3]?J)+/;

/** 主开发 r5164 (2) / r5176 / r5235, a silence of the release: on every road of a hand-back (the ladder's own stash, a hand-over's restore,
 *  the re-stash) the entry is the ONLY copy of the frame a wrapper handed back — a stash whose file is not current (a held list, a failed
 *  write: its own health) is said by name in the journal, with its bound, never a path (the file system's code) */
function sayHandBackNotOnDisk(deliverRef, id, cid, n) {
  const h = cid ? deliverRef?.stashHealth?.() : null;
  if (h && h.durable === false) console.warn(`[deliver] ${id}: the frame the wrapper handed back (${n} chars, for ${cid}) is not on disk — ${h.held ? 'the list of messages waiting for conversations could not be read: lost if VibeSpace restarts before it reads again, unless that conversation\'s next turn takes it first' : `the stash could not be written (${h.code || (h.owed ? 'a write is owed' : 'its write failed')}): lost if VibeSpace restarts before it is written, unless that conversation's next turn takes it first`}`);
}
/** B-4373 unit C (主开发 r7362 — left by unit B): a conversation's pool mark NOT SAVED at its CLI's first frame (the marks' home held, or the
 *  write refused) is SAID in its chat as a notice — the page words it in the reader's language from `poolMark` (src/lib/notice-words.js
 *  poolMarkUnsavedWords); this English text is the same (test-pool-auto pins the two equal). */
const POOL_MARK_TAIL = 'It keeps its pool while it runs; to keep it in its pool when it is resumed, choose the pool again in Session properties › Billing › Pool.';
function poolMarkUnsavedNotice(why) {
  const w = String(why || 'refused').slice(0, 80);
  return { type: 'acp', kind: 'notice', level: 'warning', noticeKind: 'pool-mark-unsaved', ts: new Date().toISOString(), poolMark: { why: w },
    text: w === 'store_unread' ? `The pool of this conversation was not saved — the list of pool marks could not be read. ${POOL_MARK_TAIL}` : `The pool of this conversation was not saved (${w}). ${POOL_MARK_TAIL}` };
}

/** A TURN'S MODE CAME BACK FROM THE RECORD WITH A RESTART OF THE HUB (`_modeSaid.turn`), and the turn may have ended while no hub listened: the last record that says `modeRuns` in what the restore read, or null */
function lastRuns(buffer) {
  const text = typeof buffer === 'string' ? buffer : '';
  for (let at = text.length, tries = 0; at > 0 && tries < 20; tries++) {
    at = text.lastIndexOf('"modeRuns"', at - 1); if (at < 0) return null;
    const from = text.lastIndexOf('\n', at) + 1, to = text.indexOf('\n', at);
    let r = null; try { r = JSON.parse(text.slice(text.indexOf('{', from), to < 0 ? undefined : to)); } catch { /* a line cut short: the one before it */ }   // (an attach's clear preamble may stand in front of the line)
    if (r && r.type === 'acp' && (r.kind === 'config' || r.kind === 'session')) return r;
    at = from;
  }
  return null;
}
/** A MODE THAT WAITS FOR THE TURN THAT RUNS is confirmed to the person, and saved as the person's pick, before the agent is asked for it (row B-b79a): session → {was: what stood of the mode before all that wait (conversation-ops modeStands), last: the one that waits, ts: when that one was pressed, left: what was owed behind it, refused} */
const overWaiting = new WeakMap();

function create({ engine, noteHarnessModels, deliverRef, permissionRulesRef }) {
  // sessionModelFor: the session's OWN model (lane agy-wall-signal r2 — the wall's group; server.js's literal must carry
  // every name destructured here: test-fable-cap-pool-storm §10)
  const { noteTurnEnd, sessionModelFor, noteTurnRunning, noteTurnStart, recordIsLate, noteBoundWall, feedOwedLine } = engine;   // noteTurnRunning + recordIsLate: lane auto-resume-bulk; noteTurnStart: B-f276 r5188; noteBoundWall + feedOwedLine: B-4373 step 2 (r13915)
  // inRing (B-54e3, 主开发 r15182): a restore's gate feeds lines this ring HOLDS already, which this consumer has not met (session-stdout
  // windowOnce) — they change the conversation's state, and enter neither the ring nor a card (its feedLive) nor a helper's steps again.
  // feedOwn (r15257): a notice this hub makes itself is in no ring, so it is drawn whatever line it was made at
  function attach(session, id, ptyProcess, { feedLive, feedOwn = feedLive, broadcastToSession, broadcastActiveSessions, readSessionMeta, writeSessionMeta, patchSessionMeta, updateSessionTodos, inRing = () => false }) {
    if (!goesOn.has(session)) TURNS.lost(session);   // a bridge that is there again: whose turn runs is not known until the next one begins (but its stream goes on where it was: nothing of it went by unheard)
    let lineBuf = '';
    // lane queued-is-not-woke round 2: a (re)attach of a session whose wrapper holds frames of ours ASKS it for its queue
    // (queue-resync) — an entry its turn carried while the hub was down settles from the answer. Property access on the ref.
    try { deliverRef?.noteAttached?.(session); } catch (e) { console.warn(`[deliver] ${id}: queue re-ask failed: ${e.message}`); }
    // r6160 (2): the side file's copy the wall's model reads (an old wrapper's) is PRIMED off the loop here — the boot's restore and every
    // spawn attach here, so the first wall after a hub start has it
    try { require('../stream-wall.js').onAttach(session); } catch (e) { console.warn(`[acp] ${id}: the side file's copy was not primed: ${e.message}`); }
    // THE MODE THE WRAPPER RUNS IN (lane agy-harness-fixes-2): its `session` / `config` record says it, and the hub's copy
    // follows — session-meta, the attach / status merges — and every open window's chip is told, as a confirmed claude
    // set_permission_mode is (claude-stream-json `permission-mode-ack`). agy adopts a RESUMED conversation's own mode at
    // ITS boot: after the creator's `created`, before this session's normalizer exists (feedLive drops the record, so no
    // init card says it) — the resumed window's chip said «default» while agy ran «Never ask». (That record is the stream's
    // FIRST line, behind dtach's clear preamble — stripped above.)
    // B-2063 A: the mode the agent program NAMED at its start goes to the open windows by a word of its own (never the ack: that one settles a
    // person's pick). The page reads it from the sidecar and the journal (AcpSessionMessages.chatStatus: `permissionModeNamed`); the hub's own doors from the record (`_modeSaid`, src/mode-reach.js)
    const noteMode = (rec) => {
      // …and beside it the mode of the turn that runs, where another one was picked since (`modeRuns`, row B-b79a): a record that says none leaves what was said
      const had = session._modeSaid || {}, says = (k, was) => (k in rec ? String(rec[k] || '').slice(0, 80) : String(was || '')), named = says('modeNamed', had.mode), runs = says('modeRuns', had.turn && had.turn.mode);
      const saidNew = named !== String(had.mode || '') || runs !== String((had.turn && had.turn.mode) || '');
      if (saidNew) session._modeSaid = named || runs ? { ...(named ? { mode: named } : {}), ...(runs ? { turn: { mode: runs } } : {}) } : null;
      if ('modeNamed' in rec) broadcastToSession(session, id, { type: 'permission-mode-named', sessionId: id, mode: typeof rec.modeNamed === 'string' ? rec.modeNamed : '' });
      if (typeof rec.mode !== 'string') { if (saidNew && session.sockName) { try { writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), modeSaid: session._modeSaid || undefined }, { durable: true }); } catch { } } return; }   // a restart of the hub reads that word back
      const m = rec.mode || null, was = session._openedMode || null, opened = openedSaid(was, rec.mode, rec.kind === 'session');   // the word its program has for «none named»: its START's own record says it, a `config` is a change (r16227 (4))
      // 主开发 r15027: the mode a person asked for on this running conversation, confirmed — saved as its own; the wrapper's own word is nobody's pick
      const ST = require('../../stated-picks.js'), press = ST.confirmsMode(session, m); if (press) { try { const was = runs ? require('../conversation-ops.js').modeStands(session, overWaiting.get(session)) : null; require('../conversation-ops.js').modePressed(session, press); if (runs) overWaiting.set(session, { was, last: m, ts: Number(press.ts) || Date.now(), left: session._picks, refused: false }); } catch { } }
      // …and behind a refusal another mode stands than the one that waits: that one, or a narrower one picked over it, was refused, and it is asked for no more. What was saved before is saved again, or the next start asked for it
      const waited = press ? null : overWaiting.get(session); let back = false;
      if (waited && waited.last === m) waited.refused = false;
      else if (waited && waited.refused) { overWaiting.delete(session); try { back = require('../conversation-ops.js').modeRefused(session, waited); } catch { } }
      if (!runs) overWaiting.delete(session);   // the agent is in the mode that stands
      const moved = (session._permissionMode || null) !== m; if (!moved && opened === was && !saidNew) return;
      // row B-4e07: A PLAN THAT THE AGENT BEGINS, OR LEAVES, BY ITSELF, as src/server/stdout/claude-stream-json.js has it: left with nobody's yes it stands where it is saved, a value too, and what this run remembers of it ends with it. (OpenCode's agent does; Antigravity's wrapper goes into another mode at a press alone. Neither has a word for a yes: what a person agrees to in there is not told.) Not the first word of a
      // start: OpenCode's `session` record names the agent's own mode, and the plan that was asked for follows it
      if (moved && !press && !back) try { if (m === 'plan') { if (!session._beforePlan) require('../conversation-ops.js').planBegan(session); } else if (session._permissionMode === 'plan' && rec.kind !== 'session') require('../conversation-ops.js').planEnds(session, m, { t: 0 }); } catch { }
      if (moved) { const N = require('../mode-notes.js'); if (press) N.byPress(session, id, press); else N.byProgram(session, id, m); }   // (the book of decisions. A mode that its agent refused stands where it stood: the program's word as well)
      session._permissionMode = m; session._openedMode = opened;
      // round 2 (law B): the person's permission mode — the writer's NEXT write, the ack after it
      let w = Promise.resolve(true); if (session.sockName) { try { w = Promise.resolve(writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), permissionMode: m, beforePlan: session._beforePlan || undefined, openedMode: session._openedMode || null, modeSaid: session._modeSaid || undefined }, { durable: true })); } catch { } }
      w.then((ok) => moved && broadcastToSession(session, id, { type: 'permission-mode-ack', sessionId: id, ok: true, mode: m || '', ...notSaved(ok) }), () => { });
    };
    // …AND A MODE THE AGENT REFUSED (主开发 r15891): the wrapper's notice names it (`modeRefused`) and is a card of the conversation. That press is over
    // (no older one: src/stated-picks.js refusedPress): every window's badge goes back to the mode in force, and the window that pressed says it. `final`:
    // a restart in that mode asks the same agent again. No press waits (the wrapper's own ask at its start, a replayed line): nobody is told twice. A
    // wrapper from before has the card alone. A press that was confirmed before the agent was asked (it waited for the turn that ran) is over
    // already, and saved: the record behind this notice says which mode stands now (`overWaiting`, noteMode)
    const noteRefusedMode = (msg) => {
      const press = typeof msg.modeRefused === 'string' ? require('../../stated-picks.js').refusedPress(session, msg.modeRefused) : null;
      if (typeof msg.modeRefused === 'string' && overWaiting.has(session)) overWaiting.get(session).refused = true;
      else if (msg.modeRefused === 'plan' && !press && session._beforePlan && session._permissionMode !== 'plan') try { require('../conversation-ops.js').planEnds(session, session._permissionMode, { t: 0 }); } catch { }   // (row B-4e07: the plan that this start asked for: it was never in it. Its restart asks for it again where it is saved)
      if (press) require('../mode-notes.js').owes(session, id);
      if (press) broadcastToSession(session, id, { type: 'permission-mode-ack', sessionId: id, ok: false, final: true, mode: msg.modeRefused, by: press.by, error: String(msg.text || '').slice(0, 600) || null });
    };
    if (session._modeSaid && session._modeSaid.turn) { const last = lastRuns(session.buffer); if (last) noteMode({ modeRuns: last.modeRuns }); }
    // ACP v1 harnesses (S8, docs/design-harness-plugins.md §2.3): the
    // generic wrapper (data/bin/acp-wrapper.js) journals ONE JSON record per
    // line ({type:'acp', kind, …}; shape documented at its top). This
    // consumer is deliberately small: id adoption from the `session` record,
    // the streaming flag from prompt_start/prompt_end, the activity label,
    // todos from `plan`, the agent's offered models into the model registry,
    // peer-delivery honesty, then feedLive for the normalizer. No wall
    // machine: ACP v1 carries no subscription-quota signal (usage_update is
    // context size) — but a harness whose descriptor reads a WALL from its
    // wrapper's records (antigravity: quota.signalFromStream) has it written
    // as a reading by src/server/stream-wall.js (lane agy-wall-signal).
    // the descriptor's after-turn records that came OFF the loop (B-299b A1): routed as the loop below routes those kinds — a
    // `sub` step to its virtual session, a card (a finished one's files into the Artifacts) then the normalizer; never into
    // the session buffer / the journal
    const routeLate = (recs) => {
      const list = Array.isArray(recs) ? recs : [], ended = (m) => m.kind === 'subagent' && !!m.status && m.status !== 'running';
      // row B-512b: a helper that ran BEFORE this list was drawn, its card read behind it (`past`): what it wrote joins the conversation's rows as what stands above
      // a list does (the rebuild's own fold and merge), never as a birth now: no card at the chat's end, nothing that opens by itself, no file counted twice
      const past = list.filter((m) => m && m.past === true && ended(m)), drawn = session._normalizer;
      if (past.length) require('../artifact-registry.js').learnHelpers(session, past, () => session._normalizer === drawn);
      for (const msg of list) {
        try {
          if (msg.kind === 'sub') { require('../acp-subagents.js').feed(session, id, msg, msg.past === true ? () => { } : broadcastToSession); continue; }   // (`past`: steps of before the list was drawn, no news on its card; a viewer that is open has them)
          if (ended(msg) && msg.past !== true) { try { require('../artifact-registry.js').observe(session, msg); } catch (e) { console.warn('[acp] subagent artifacts failed:', e.message); } }
          feedLive(session, msg);
        } catch (e) { console.error(`[acp] late record handling failed (${msg && msg.kind}): ${e.message}`); }
      }
    };
    const HEAD = require('../journal-head.js');
    const keepHead = (() => { try { return HEAD.keepsHead(require('../../harnesses').get(session.backend || '').store); } catch { return false; } })();   // B-54e3: the store's word, read once at the attach
    const compactionSaid = (() => { try { return require('../../harnesses').get(session.backend || '').compactionSaid; } catch { return null; } })();   // row B-c19d: how its program says that a compaction ended, or null
    session._ringHeadKept = keepHead;   // 主开发 r15075: the chat ring's trim (src/chat-ring.js trimRing — a send, a permission answer) only appends to this ring; its one bound is the trim below, which hands its cut to the head
    if (keepHead) HEAD.noteLife(session, id);   // the restart seam (主开发 r14919): this hub life's identity read starts at the first attach (off the loop)
    session._acpLate = routeLate; // B-299b A1 r2: the cards that land after the attach drew its history (agy-backfill lateCards, asked by normalizers helperCardsLate)
    ptyProcess.onData((output) => {
      if (!inRing(session)) session.buffer += output;
      // the ring keeps the last 800 000 bytes FROM A WHOLE LINE (lane agy-harness-fixes): a cut mid-line left a corrupt
      // half record as the history's first line
      // B-54e3 THE KEPT HEAD (主开发 r14502): what the trim cuts of the ring of a store that keeps heads is kept on disk — its record lines, by
      // src/server/journal-head.js (the first trim of a hub life joined at the seam). 主开发 r15075 (d): such a ring is cut at a line's end ALONE —
      // while a record longer than the kept part is still arriving there is none to cut at, and the ring waits for it whole (cut there, the
      // record stood half in the head and half in the ring: lost to both). Only an output that brings a line's end is asked (a long record's
      // chunks search nothing). A ring with no kept head keeps the release's one cut line
      if (keepHead) {
        if (session.buffer.length > 1200000 && output.includes('\n')) {
          const c = session.buffer.indexOf('\n', session.buffer.length - 800000);
          if (c >= 0) { HEAD.keepCut(session, id, session.buffer.slice(0, c + 1)); session.buffer = session.buffer.slice(c + 1); }
        }
      } else if (session.buffer.length > 1200000) { const cut = session.buffer.indexOf('\n', session.buffer.length - 800000); session.buffer = cut >= 0 ? session.buffer.slice(cut + 1) : ''; }
      lineBuf += output;
      let nlIdx;
      while ((nlIdx = lineBuf.indexOf('\n')) !== -1) {
        const line = lineBuf.substring(0, nlIdx).replace(/\r/g, '').trim().replace(DTACH_CLEAR_PREAMBLE, '').trim();
        lineBuf = lineBuf.substring(nlIdx + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { broadcastToSession(session, id, { type: 'output', sessionId: id, data: line + '\n' }); continue; }
        try {
          if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack') { acked(session, msg); continue; }   // the detector's fact, and the end of a press it names (src/server/input-road.js)
          if (msg.type !== 'acp') { feedLive(session, msg); continue; } // e.g. the echoed permission-response frame
          // a SUBAGENT's own step (lane agy-subagent-cards): its virtual session's, never the parent's cards / label
          if (msg.kind === 'sub') { if (!inRing(session)) require('../acp-subagents.js').feed(session, id, msg, broadcastToSession); continue; }
          // A WALL THE STREAM NAMES IS A READING (lane agy-wall-signal): the descriptor's signal, written for the session's
          // account; the wall notice carries the room sentence's facts (`wallRoom`) to the chat. r6160 (2): config (the wrapper starts its
          // process again) and prompt_start (a turn begins) tell the road which process its held copy belongs to
          if (msg.kind === 'notice' || msg.kind === 'prompt_end' || msg.kind === 'usage' || msg.kind === 'config' || msg.kind === 'prompt_start') {
            try {
              const w = require('../stream-wall.js').onRecord(session, msg, { modelOf: () => (typeof sessionModelFor === 'function' ? sessionModelFor(session) : null), say: (r) => feedOwn(session, r) });
              // the room rides WHICHEVER record carries the wall first (notice or error prompt_end — the chat draws both;
              // agy's stdout result can be read before its stderr line): one wall, one sentence
              if (w && w.wallRoom) msg.wallRoom = w.wallRoom;
              // B-4373 step 2 (主开发 r13915): a wall written for a member-bound pool's conversation is the engine's one decision at the turn's end —
              // r13972 S6: handed with its OWN stamp (the wrapper's ts), as the turn's start and end are, so a replayed wall is judged late
              if (w && w.wall) { try { noteBoundWall?.(session, w.wall, msg.timestamp ? msg : { ...msg, timestamp: msg.ts }); } catch (e) { console.warn(`[acp] bound-move note failed: ${e.message}`); } }
            } catch (e) { console.warn(`[acp] usage wall not read: ${e.message}`); }
          }
          let newLabel = null;
          if (msg.kind === 'notice') noteRefusedMode(msg);
          if (msg.kind === 'session') {
            noteMode(msg);
            // The agent's session id IS the conversation id (resume = session/load with it)
            let changed = false;
            if (msg.sessionId && session.backendSessionId !== msg.sessionId) {
              let idWas = null, idVerdict = null;   // row B-9bf6: the change's old id and noteIdChange's verdict, for the call after the adoption
              if (session.backendSessionId) {
                const prev = session.forkedFrom || [];
                if (!prev.includes(session.backendSessionId)) prev.push(session.backendSessionId);
                session.forkedFrom = prev;
                // row B-98ea unit 3 M3: a requested fork's FIRST change is the fork; a new session at a resume (no load) is a copy
                idWas = session.backendSessionId; idVerdict = require('../../copied-from.js').noteIdChange(session, session.backendSessionId, { forkRequested: !!session._forkRequested });
              }
              session.backendSessionId = msg.sessionId;
              session.claudeSessionId = null;
              changed = true;
              if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, msg.sessionId, idVerdict);   // row B-9bf6 r11365 K2: after the adoption
              require('../deleted-list.js').bornHere(session, msg.sessionId);   // row B-333c: some programs count their conversations from one at each start
              // B-4373 unit B (主开发 r6902): a conversation of a member-bound pool — its id is known now, so its pool mark goes to its ONE home
              // (src/server/pool-marks.js; a start never writes over a standing entry). A write refused (its store held) is said; the
              // live row keeps its mirror, and the conversation's next resume reads the home (held ⇒ refused by name, never a default)
              if (session._poolMark && session._poolMark.pool) { try { const PM = require('../pool-marks.js').shared(); if (PM) PM.setMark(session.backend, msg.sessionId, session._poolMark.pool, { by: 'start' }); } catch (e) { console.warn(`[pool-marks] ${id}: the conversation's pool mark was not written (${(e && e.code) || (e && e.message) || 'refused'}) — its mirror stays on the live row`); try { feedOwn(session, poolMarkUnsavedNotice((e && e.code) || (e && e.message) || 'refused')); } catch { } } }   // B-4373 unit C: said in its chat
              try { deliverRef?.noteAttached?.(session); } catch (e) { console.warn(`[deliver] ${id}: queue re-ask failed: ${e.message}`); }   // the id is known now (queued-is-not-woke)
            }
            if (msg.sessionId) require('../sent-record.js').adoptFor(session);   // B-9a2e part 2: an id report (new or the same) — the sends made before the first one follow it
            if (msg.sessionId) { try { feedOwedLine?.(session); } catch (e) { console.warn(`[acp] owed line not fed: ${e.message}`); } }   // B-4373 step 2 (r13915): the line a move owes the restarted conversation, once
            if (msg.cwd && session.cwd !== msg.cwd) { session.cwd = msg.cwd; changed = true; }
            if (changed && session.sockName) {
              writeSessionMeta(session.sockName, {
                ...(readSessionMeta(session.sockName) || {}),
                name: session.name, cwd: session.cwd, backend: session.backend,
                backendSessionId: session.backendSessionId, claudeSessionId: null,
                forkedFrom: session.forkedFrom || null,
                copiedFrom: session.copiedFrom || null,   // row B-98ea unit 3 M3 (src/copied-from.js)
                permissionMode: session._permissionMode || null, openedMode: session._openedMode || null, modeSaid: session._modeSaid || undefined, effort: session._effort || null,
                createdAt: session.createdAt, webuiSessionId: id, mode: session.mode,
              }, { durable: true, whole: true });   // r3141: a whole record from the live conversation (restates a torn one)
              broadcastActiveSessions();
            }
            if (Array.isArray(msg.models) && msg.models.length) { try { noteHarnessModels?.(session.backend, msg.models); } catch {} }
            if (msg.how === 'load' || msg.how === 'resume') newLabel = '';
            // r11718 U1: the CLI's own init named the id it was asked to open — kept on the session (a landing's proof is this, never the wrapper's boot)
            // r11724 (b): kept AS STATED (its CLI's number and start, its own moment) — never the read's clock: a replayed record reads as the old CLI's word, and
            // a reader believes it only where it names the wrapper's child NOW (wrapper-files confirmedNow)
            if (msg.how === 'confirmed' && msg.sessionId) session._cliConfirmed = { id: String(msg.sessionId), pid: Number.isInteger(msg.pid) ? msg.pid : null, start: typeof msg.start === 'string' ? msg.start : '', at: Number.isFinite(msg.at) ? msg.at : null };
          } else if (msg.kind === 'config') {
            noteMode(msg);
            if (Array.isArray(msg.models) && msg.models.length) { try { noteHarnessModels?.(session.backend, msg.models); } catch {} }
          } else if (msg.kind === 'prompt_start') {
            session._isStreaming = true; session._turnTold = true; newLabel = 'thinking...'; try { if (!recordIsLate?.(session, msg.timestamp ? msg : { ...msg, timestamp: msg.ts })) noteTurnRunning?.(session); } catch { }   /* U1 cure 2: the ACP / agy wrappers stamp a record `ts` (ISO) — the lateness rule reads `timestamp`; judged by its OWN stamp here, the shared reader untouched */ // lane auto-resume-bulk: a prompt that starts a turn ends the stop — never a backlog's
            try { if (!recordIsLate?.(session, msg.timestamp ? msg : { ...msg, timestamp: msg.ts })) noteTurnStart?.(session); } catch { }   // B-f276 (主开发 r5188 (1)): the turn's start ends the turn before's held mark — judged by the record's own stamp, never a backlog's
            if (session._turnPersonStop && !recordIsLate?.(session, msg.timestamp ? msg : { ...msg, timestamp: msg.ts })) session._turnPersonStop = false;   // B-60a0 U4 follow (r14241): a person's Stop mark ends at the next turn's start (every reader)
            try {
              TURNS.opened(session, { at: Date.parse(msg.timestamp || msg.ts), turn: msg.promptId || null, late: !!recordIsLate?.(session, msg.timestamp ? msg : { ...msg, timestamp: msg.ts }) });
              if (msg.begunBy === 'reminder') TURNS.begun(session, { by: { kind: 'hub' }, w: TURNS.REMINDER }); else TURNS.carried(session, msg.begunBy || msg.msgId || null);   // which message it began with, in its wrapper's word (an older one says none: not known)
            } catch { }
            // lane queued-is-not-woke (law 1): the turn's start is a fact the ladder says («running since») and the edge a queued
            // frame waits for — PROPERTY ACCESS on the lazy ref, never a call
            session._turnOpenedAt = Date.now();   // not _turnStartedAt (turn-state's request-out instant, its two writers only)
            opensLate(session, !!recordIsLate?.(session, msg.timestamp ? msg : { ...msg, timestamp: msg.ts }), msg.timestamp || msg.ts);   // row B-5418
            session._turnOpenSaidAt = Date.parse(msg.ts) || null;   // lane queued-is-not-woke laws 2 + 3 (Shape B): the opening AS THE RECORD STATES IT (src/server/wait-watch.js «its turn opened at»); none ⇒ «it is in a turn»
            try { if (session.backendSessionId) deliverRef?.noteTurnStarted?.(session.backendSessionId); } catch (e) { console.warn(`[deliver] ${id}: turn-start note failed: ${e.message}`); }
            // a turn of the account runs: its account is kept for the turn, and its owed usage read is dropped (the owner's ruling of 2026-12-01)
            try { require('../after-turn-read.js').onTurnStart(session, msg); } catch (e) { console.warn(`[acp] after-turn read (start) failed: ${e.message}`); }
          } else if (msg.kind === 'prompt_end') {
            session._isStreaming = false; session._turnTold = true; newLabel = '';
            delete session._turnOpenSaidAt;   // the cut (D): the opening said is the turn running NOW — cleared at its end record
            try { if (session.backendSessionId) deliverRef?.noteTurnEnded?.(session.backendSessionId); } catch (e) { console.warn(`[deliver] ${id}: turn-end note failed: ${e.message}`); }
            try { TURNS.ended(session, TURNS.acpEnd(msg.stopReason), { at: Date.parse(msg.timestamp || msg.ts), turn: msg.promptId || null }); } catch { }
            session._promptStopReason = msg.stopReason || null;   // B-a5a4 (2): how the turn ENDED — an 'error' / 'cancelled' end proves no resume (boot-restore turnRan)
            try { noteTurnEnd?.(session, msg.timestamp ? msg : { ...msg, timestamp: msg.ts }); } catch {}   // its OWN stamp (U1 cure 2's read): a replayed backlog's turn end settles nothing — it never clears a restored mark
            // ONE usage read after every turn (the owner's ruling of 2026-12-01): THE arming site — the account's read, or its ONE owed
            // read at the five-minute floor's end, starts here and nowhere else (src/server/after-turn-read.js)
            try { require('../after-turn-read.js').onTurnEnd(session, msg); } catch (e) { console.warn(`[acp] after-turn read (end) failed: ${e.message}`); }
            // the descriptor's after-turn read (antigravity: the card of a sub its OLD wrapper journaled without one — the
            // cards' addendum): a PROMISE (B-299b A1 — the store is read off the loop) whose records routeLate routes as this
            // loop routes those kinds when it answers; a plain list (a descriptor that reads in place) goes through THIS
            // loop next, as if journaled — never into the session buffer / the journal
            try {
              const late = require('../../harnesses').harnessOf(session.backend)?.store?.afterTurn?.(session) || [];
              if (typeof late.then === 'function') late.then(routeLate, (e) => console.warn(`[acp] after-turn read failed: ${e && e.message}`)); // B-299b A1: read off the loop, routed when it answers
              else if (late.length) lineBuf = late.map((r) => JSON.stringify(r)).join('\n') + '\n' + lineBuf;
            } catch (e) { console.warn(`[acp] after-turn read failed: ${e.message}`); }
          } else if (msg.kind === 'update') {
            const u = msg.update || {}, c = compactionSaid && compactionSaid.of(msg);
            if (c && SEEN.compacted(session, c.id, c.at)) {   // row B-c19d: the task groups' texts went with it, so the next turn tells them again; saved here, one write a compaction (codex-events.js: the same, with its reasons)
              untell(session);
              if (session.sockName && typeof patchSessionMeta === 'function') Promise.resolve(patchSessionMeta(session.sockName, { seenMarks: SEEN.marksOf(session) }, { owner: id })).catch(() => { });
            }
            // lane artifacts-model: a tool call's diff → the conversation's deliverable rows + their cards (the descriptor's hook reads it)
            if (u.sessionUpdate === 'tool_call' || u.sessionUpdate === 'tool_call_update') { try { require('../artifact-registry.js').observe(session, msg); } catch (e) { console.warn('[acp] artifacts consumer failed:', e.message); } }
            if (u.sessionUpdate === 'agent_message_chunk') newLabel = 'responding';
            else if (u.sessionUpdate === 'agent_thought_chunk') newLabel = 'thinking...';
            else if (u.sessionUpdate === 'tool_call') newLabel = `running ${String(u.title || u.kind || 'tool').slice(0, 60)}`;
            else if (u.sessionUpdate === 'plan' && Array.isArray(u.entries)) {
              updateSessionTodos(session, u.entries.map((e) => ({ content: String(e?.content || ''), status: e?.status === 'in_progress' ? 'in_progress' : (e?.status === 'completed' ? 'completed' : 'pending') })), msg.replay === true ? { replay: true } : undefined);
            }
          } else if (msg.kind === 'subagent') {
            // a FINISHED subagent card (lane agy-subagent-cards): the files its sub wrote join this conversation's Artifacts
            // (the descriptor's helper door reads the sub's transcript; a running card reads nothing)
            if (msg.status && msg.status !== 'running') { try { require('../artifact-registry.js').observe(session, msg); } catch (e) { console.warn('[acp] subagent artifacts failed:', e.message); } }
          } else if (msg.kind === 'permission_rules') {
            // READ-ONLY rule answer (ruling 10). For ACP the answer is always
            // 'unsupported-by-protocol' + the live mode — routed anyway, so a
            // pending read gets a TYPED refusal instead of a timeout.
            // PROPERTY ACCESS, never a call — see the twin note in
            // codex-events.js: these lazy refs are mk() Proxies over `{}`, so
            // `ref()` throws TypeError and the answer never lands.
            try { permissionRulesRef?.onWrapperRecord?.(id, msg); } catch (e) { console.warn(`[permission-rules] ${id}: answer handling failed: ${e.message}`); }
          } else if (msg.kind === 'user' && msg.peer) {
            TURNS.names(session, msg.frame || msg.msgId || null, { name: msg.peer.name || null, text: (Array.isArray(msg.content) ? msg.content : []).map((c) => (c && c.text) || '').join('\n') });   // whose words that id is
          } else if (msg.kind === 'queue_changed') {
            // lane queued-is-not-woke (law 1): the wrapper's queue as it stands — a queued frame is bound to its item and carried
            // when the item leaves and a turn starts (the client's strip reads the same record through the message manager)
            try { if (session.backendSessionId) deliverRef?.noteQueueItems?.(session.backendSessionId, msg.items, { fresh: msg.fresh === true }); } catch (e) { console.warn(`[deliver] ${id}: queue note failed: ${e.message}`); }
          } else if (msg.kind === 'queue_op_result') {
            // B-0ec4: the wrapper's own answer to a queue edit — a frame its sender takes back is taken, or had already started, by THIS word
            try { if (session.backendSessionId) deliverRef?.noteQueueOp?.(session.backendSessionId, msg); } catch (e) { console.warn(`[deliver] ${id}: queue answer note failed: ${(e && (e.code || e.name)) || 'an error'}`); }
          } else if (msg.kind === 'peer_result') {
            // THE CODEX TWIN'S THREE HANDLERS (src/server/stdout/codex-events.js, peer_message_result — lane agy-peer-wake: the
            // antigravity row rides the rpc-queue rung, whose answer is this record). PROPERTY ACCESS on the lazy refs, never
            // a call (the twin note there: these are mk() Proxies over `{}`, `ref()` throws and the bare catch ate it).
            const cid = session.backendSessionId;
            // ① same honesty rule as the codex rpc-queue lane: a promised message never silently dies
            if (msg.ok === false && msg.text) {
              console.log(`[deliver] acp wrapper delivery failed (${msg.reason || 'unknown'}) — re-stashing for ${cid}`);
              // lane queued-is-not-woke: a MODE-LESS answer hands an earlier queued frame back (Stop / remove / exit) — its owed
              // charge is released and its group mark says «next turn»; a moded one is this frame's own answer (the settle below)
              let ours = false;   // a frame the ladder holds is stashed BY the ladder (with the ref its drain answers) — never twice
              if (!msg.mode) { try { if (cid) ours = deliverRef?.noteHandedBack?.(cid, String(msg.text), msg.reason || null) === true; } catch (e) { console.warn(`[deliver] ${id}: hand-back note failed: ${e.message}`); } }
              // the codex twin's rule (channel-jump verify r2): a frame naming a remembered hand-over restores its originals
              let restored = ours ? 1 : 0;
              try { if (cid && !ours) restored = deliverRef?.restoreFrame?.(cid, String(msg.text), { kind: msg.peerKind || null, fromName: msg.fromName || null }) || 0; } catch (e) { console.warn(`[deliver] ${id}: hand-over restore failed: ${e.message}`); }   // kind = the frame's PATH as the wrapper echoes it (verify r4)
              if (!restored) {
                try { if (cid) deliverRef?.stashFor?.(cid, { source: 'agent', kind: msg.peerKind || null, fromName: msg.fromName || null, text: String(msg.text) }); } // kind = the wrapper's echo (S3 verify F3)
                catch (e) { console.warn(`[deliver] ${id}: re-stash failed: ${e.message}`); }
              }
              try { sayHandBackNotOnDisk(deliverRef, id, cid, String(msg.text).length); } catch { /* the health is a report */ }   // r5164 (2): the frame's only copy, not on disk — said
            }
            // ② a notification this harness could not fold into the running turn took another lane — said, like codex's
            // `turn/steer refused` line (an ACP / agy wrapper has no free steer: it waits for its own turn after this one)
            if (msg.ok === true && msg.steer === 'unsupported') console.log(`[deliver] rpc-queue: no steer into the running turn on ${session.backend || 'this harness'} — the notification took the '${msg.mode || '?'}' lane instead`);
            // ③ THE SPEND SETTLEMENT for EVERY answer (conversation-deliver settleRpcDelivery): the wrapper's own verdict
            // settles the frame the ladder wrote — 'queued'/'turn' charges a withheld charge, a mode-less answer is about an
            // earlier frame and settles nothing
            try { if (cid) deliverRef?.settleRpcDelivery?.(cid, { ok: msg.ok !== false, mode: msg.mode || null }); }
            catch (e) { console.warn(`[deliver] ${id}: spend settle failed: ${e.message}`); }
          }
          if (msg.timestamp || msg.ts) TURNS.said(session, Date.parse(msg.timestamp || msg.ts));   // the turn log's clock, behind what the record itself says of a turn
          if (newLabel !== null && session._streamingLabel !== newLabel) {
            session._streamingLabel = newLabel;
            broadcastToSession(session, id, { type: 'streaming-label', sessionId: id, label: newLabel, kind: session._streamingKind || null, says: activityCode(newLabel) });
          }
          feedLive(session, msg);
        } catch (e) { console.error(`[acp] record handling failed (${msg.kind || msg.type}): ${e.message}`); }
      }
    });
  }
  return { protocol, attach };
}
module.exports = { protocol, create };
