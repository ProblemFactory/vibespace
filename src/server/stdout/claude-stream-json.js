'use strict';
// CLAUDE STREAM-JSON STDOUT CONSUMER (harness S5, docs/design-harness-plugins.md
// §2.4): the 'stream-json' branch of setupSessionPty — the largest one:
// subagent JSONL watchers, id adoption (fork / implicit fork), billing-identity
// truth, get_usage replies, the served-model latch, the live usage odometer,
// rate-limit events + limit banners + fallback belts, permission-mode truth,
// TodoWrite/TaskCreate/TaskUpdate capture, the turn-lifecycle label machine,
// goal attachments, workflow usage watchers, tool_progress routing and the
// subagent buffer/normalizer fan-out — moved VERBATIM out of
// src/server/session-stdout.js behind the protocol registry (./index.js).
//
// SESSION-BRAIN CONTRACT (CLAUDE.md routing table, "Live session stdout
// consumers"): this parse REGISTERS every record through sbSeenFirst (parse-
// primary, first-writer-wins) and runs the side-effect families inline; the
// DEVICE stream runs claudeSideEffects (src/server/session-brain.js) only for
// records the parse has not seen. The two must stay family-for-family
// equivalent — that wiring is untouched by this move (test-session-brain-dark).
//
// ORCH tier by design: it consumes the usage/pool engine, the machine handle
// (hosts.harvestUsage), the ledger and the goal sync — so it cannot be bundled
// for the daemon; the harness descriptor only NAMES it (caps.streamProtocol =
// 'stream-json'). Per-attach state (lineBuf, startSubagentWatcher/
// stopSubagentWatcher) lives in the attach closure exactly as the inline
// branch kept it; the subagent maps and every _field are on the session
// object (src/session-schema.js rows, owner 'stdout') — boot-restore re-arms
// watchers through session._startSubagentWatcher as before.
const { ledgerModelOf } = require('../../fast-mode.js');   // PURE: a fast request is priced as one, live too
const { notifyCompactionEnd } = require('../../server/compaction-watch.js');
const { liveWallOf } = require('../../signin-model.js'); // PURE (lane signin-card-real-screen): the CLI's live login refusal, a table row   // lane worker-dispatch: endCompaction notifies the ONE observer (spelled from src/ like every require here — patched copies rebase '../../')
const fs = require('fs');
const { readExact, readWhole } = require('../../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const TAIL = require('../transcript-tail.js');   // row B-1c52: a file followed as it grows, the helpers' watch's own way of reading
const WF = require('../../server/wrapper-files.js');   // (f) r6410: the held caps renewed on the wrapper's own verbs publication
const CL = require('../../claude-letters.js');   // row B-f955: the wrapper's line of the letters of a text that is being written (PURE)
const { trimRing } = require('../../chat-ring.js');   // B-5a4d: THE ONE TRIM of a claude chat's ring (a held message's copy + its queue records are carried while owed)
const WD = require('../../watch-door.js');   // 主开发 2026-11-19: every file watch through the one door (a refused watch is a poll, never a throw)
const os = require('os');
const path = require('path');
const RCP = require('../../remote-command.js');   // B-3972 (主开发 r14384 / r14399): the remote worktree probe's command, the one builder's
const { execFile } = require('child_process');
const { MessageManager, peerOriginOf } = require('../../message-manager');
const SEEN = require('../../seen-marks.js'), { untell } = require('../../turn-carry.js');   // what the agent counts as told, and what of it a rewind takes (row B-74ae)
const { runsNow, wentOnIn } = require('../../window-conversation.js');   // row B-8c35: the live list is told when a program goes on in another conversation
const { cwdToProjectDir, findSessionJsonlPath } = require('../../session-store');
const { feedPeerCard, seedHelperView, noteHelperResults } = require('../../normalizers'); // the rebuild-gated peer-card writer (same gate as feedLive); seedHelperView = a helper view created after its ask gets it (lane S1)
// The CLI's control-channel records: never routed to a helper's view ALONE, whatever tags they carry (lane S1 verify r2, M2).
const CONTROL_RECORD_TYPES = new Set(['control_request', 'control_response', 'control_cancel_request']);
// a sub-agent record's uuid that names THAT record — never the stdout PLACEHOLDER (…-000000000001, src/message-manager.js recordKey's
// rule: many stdout records carry it while their JSONL copies carry the real one); only such a uuid is asked or marked as told
const digestsOf = (l) => (Array.isArray(l) ? l : []).filter((d) => typeof d === 'string').slice(0, 20);
/** B-60a0 U3 (主开发 r13948 / r13950): THE CHAT WRAPPER's JUMP ANSWERS — the ladder's chat-jump rung (src/server/conversation-deliver.js)
 *  wrote a frame this conversation's chat wrapper answers as every frame of the rpc lane (acp-events' three handlers): its `peer_result`
 *  settles the money (a mode: the frame's own answer; no mode + its words: an earlier frame handed back — its slot returned, the words on
 *  the next turn, as those of one «undelivered» (r18753: under the frame's own ref, so that the row says «read» once they are); `maybe`, r18712: nobody can say whether it ran, its words go nowhere again); its queue as it stands and the turns that start (the CLI's main init) and end (its main result) tell the reservation
 *  when the frame's turn CARRIED it. `jump_restart`: a NEW CLI runs inside the wrapper (a kill) — the hub's record of the CLI's identity
 *  follows it (r13950 (3)): the old one dropped at once (never signalled again), a pass reading the new one from the side file the
 *  wrapper wrote before it said this. Called for every record of a claude session; `refreshPids` = the pid pass (a suite's own). */
function noteJumpRecords(session, id, msg, deliverRef, { refreshPids = () => require('../webui-pids.js').refresh(), recordIsLate = null } = {}) {
  if (!session || !msg || typeof msg.type !== 'string') return;
  const qcid = session.claudeSessionId || session.backendSessionId || null;
  const main = !msg.parent_tool_use_id && !msg.isSidechain;
  if (msg.type === 'queue_changed' && Array.isArray(msg.items)) { try { if (qcid) deliverRef?.noteQueueItems?.(qcid, msg.items, { fresh: msg.fresh === true }); } catch (e) { console.warn(`[deliver] ${id}: queue note failed: ${e.message}`); } }
  if (main && msg.type === 'system' && msg.subtype === 'init') { session._turnOpenedAt = Date.now(); opensLate(session, typeof recordIsLate === 'function' && recordIsLate(session, msg), msg.timestamp); try { if (qcid) deliverRef?.noteTurnStarted?.(qcid); } catch (e) { console.warn(`[deliver] ${id}: turn-start note failed: ${e.message}`); } }
  if (main && msg.type === 'system' && msg.subtype === 'init' && session._turnPersonStop && !(typeof recordIsLate === 'function' && recordIsLate(session, msg))) session._turnPersonStop = false;   // B-60a0 U4 follow (r14198 F5): the next turn's start ends a person's Stop mark
  if (main && msg.type === 'result') { try { if (qcid) deliverRef?.noteTurnEnded?.(qcid); } catch (e) { console.warn(`[deliver] ${id}: turn-end note failed: ${e.message}`); } }
  if (msg.type === 'peer_result') {
    if (msg.ok === false && msg.text) {
      let ours = false;   // a frame the ladder holds is stashed BY the ladder (with the ref its drain answers) — never twice
      if (!msg.mode || msg.mode === 'undelivered') { try { if (qcid) ours = deliverRef?.noteHandedBack?.(qcid, String(msg.text), msg.reason || null, msg.maybe === true, msg.mode === 'undelivered') === true; } catch (e) { console.warn(`[deliver] ${id}: hand-back note failed: ${e.message}`); } }
      if (!ours && msg.maybe !== true) { try { if (qcid) deliverRef?.stashFor?.(qcid, { source: 'agent', kind: msg.peerKind || null, fromName: msg.fromName || null, text: String(msg.text), lift: deliverRef.holdOwes?.(qcid) || null }); } catch (e) { console.warn(`[deliver] ${id}: re-stash failed: ${e.message}`); } }
    }
    try { if (qcid) deliverRef?.settleRpcDelivery?.(qcid, { ok: msg.ok !== false, mode: msg.mode || null, did: msg.jump && typeof msg.jump.did === 'string' ? msg.jump.did : null }); } catch (e) { console.warn(`[deliver] ${id}: spend settle failed: ${e.message}`); }   // r13989: told or not
  }
  if (main && msg.type === 'system' && msg.subtype === 'session_state_changed' && msg.state === 'idle') { try { if (qcid) deliverRef?.noteProgramRests?.(qcid); } catch (e) { console.warn(`[deliver] ${id}: the note that the program rests failed: ${(e && e.code) || 'an error'}`); } }   // B-2f5a: its own inbox is empty
  // row B-2f5a: a Stop reached the hook on a prompt that this wrapper did not send: another agent's message, by the program's own inbox. Read by nobody. `prompts`, `read`: digests of the words, as our own hook named them (none: a wrapper from before this)
  if (msg.type === 'prompt_cut') { try { if (qcid) deliverRef?.notePromptCut?.(qcid, { n: Number(msg.n) || 1, prompts: digestsOf(msg.prompts), read: digestsOf(msg.read) }); } catch (e) { console.warn(`[deliver] ${id}: the note of a cut prompt failed: ${(e && e.code) || 'an error'}`); } }
  if (msg.type === 'jump_restart') { try { if (qcid) deliverRef?.noteProgramAnew?.(qcid); } catch (e) { console.warn(`[deliver] ${id}: the note of a new program failed: ${(e && e.code) || 'an error'}`); } }   // B-2f5a: what the ended one had in its inbox went with it
  if (msg.type === 'jump_restart') { session._childPid = null; session._childIdentity = null; try { refreshPids(); } catch (e) { console.warn(`[claude] ${id}: the pid pass after a jump's restart failed: ${e.message}`); } }
  // r13983 N3: A JUMP's STOP IS SAID TO THE POOL BY ONE MARK OF THE READER's OWN — the turn's end a jump made (a «now»: the CLI's own
  // result that SAYS it was interrupted, marked by the wrapper; a «kill»: the wrapper's made-up end, no money fact in it) stamps
  // `_turnJumpStop` here, before the pool's turn end in this record's pass reads it (src/server/usage-pool-engine.js onWalledTurn: a
  // walled turn so marked keeps its demotion, its attribution and its stop, and arms no continue). The mark is this record's alone: the
  // reader's next record takes it away. Nothing of the pool's own is written here.
  if (session._turnJumpStop) session._turnJumpStop = false;
  if (main && msg.type === 'result' && msg.webui_jump && typeof msg.webui_jump === 'object') session._turnJumpStop = true;
  // r13973 J8: the running goal's clearing a jump put before its message rides VibeSpace's own sent record as the jump's (a rebuild never
  // draws it as a line the person typed)
  if (msg.type === 'jump_notice' && msg.jump && Array.isArray(msg.jump.back) && msg.jump.back.includes('goal')) { try { require('../sent-record.js').noteFor(session, { text: '/goal clear', kind: 'peer' }); } catch (e) { console.warn(`[claude] ${id}: the goal clearing's sent record failed: ${e.message}`); } }
}
const toldUuid = (u) => typeof u === 'string' && u !== '' && !/-0{11,}1?$/.test(u);
// THE HELPER WATCH (incident hotfix H3, 主开发 r6977 / r6980): a watch the RESTORE re-arms starts at its transcript's END. Its earlier
// records are never read into the heap, never told, never kept: they are COUNTED here, off the loop, in slices, nothing kept, ONE
// helper at a time hub-wide, and that count is told in ONE frame before the helper's first live record. Past COUNT_MAX_BYTES (or on
// a read that fails) the count is PARTIAL and the page draws it with a «+». What a re-armed helper keeps: at most REARM_KEEP_RECORDS
// records and REARM_KEEP_BYTES of their text, the oldest dropped and counted (`trimmed`); its log's earlier part is read from disk
// when a view asks for it (src/ws-handler.js's sub-view branch).
const REARM_TAIL_LOOK = 64 * 1024, COUNT_SLICE_BYTES = 1024 * 1024, COUNT_MAX_BYTES = 256 * 1024 * 1024;
const REARM_KEEP_RECORDS = 2000, REARM_KEEP_BYTES = 8 * 1024 * 1024;
const COUNT_LINE_MAX = 8 * 1024 * 1024;   // the round's should: one line past this is never gathered whole by the count — skipped, the count partial
// THE SEAM (主开发 r7000 — lane bl-tests-a's storm scene, every re-arm leg's red control, the unit's rollback): VIBESPACE_HELPER_REARM,
// read ONCE at the hub's start — «off» is the release's road (a restore re-arms from offset 0: every record read, told and kept, no
// bound); unset or any other word is this unit's. In-process: setHelperRearm(false | true), read at each watch's start
let helperRearm = String(process.env.VIBESPACE_HELPER_REARM || '').trim().toLowerCase() !== 'off';
function setHelperRearm(on) { helperRearm = on !== false; return helperRearm; }
// What a RE-ARMED helper keeps, on EITHER road that tells its records (its own transcript, or the parent's stdout): at most
// REARM_KEEP_RECORDS records and REARM_KEEP_BYTES of their text — the oldest dropped, counted — and its running TOTAL (the earlier
// count + every record told since), carried on each record's frame: a page opened after the count frame draws the whole number too
/** H3 (主开发 r7440): the watch's feed INTO A STORED HELPER VIEW passes over a record that view already holds — a view a viewer built
 *  from disk keeps the ids it read and joined (`_heldIds`, on the view itself: it goes with the view); a record the watch tells again
 *  from its end (written between its look and its arm, already read by that viewer) is drawn once. The main conversation's feed, the
 *  stream's own feed and the live parse's emitted set are untouched. */
function feedStoredHelperView(view, msg) {
  if (view && view._heldIds && msg && msg.uuid && view._heldIds.has(msg.uuid)) return;
  view.processLive(msg);
}
function keepRearmed(session, tuid, len, uuid) {
  const rq = session._helperRearm?.get(tuid) || markOf(session, tuid);
  if (!rq) return null;
  rq.told = (rq.told || 0) + 1;
  if (rq.pending && rq.toldUuids && toldUuid(uuid)) rq.toldUuids.add(uuid);   // told before the count's end: the count passes it over (once in the number)
  const b = session.subagentBuffers?.get(tuid);
  if (b) {
    rq.sizes.push(len); rq.bytes += len;
    // B-54e3 unit 2 (主开发 r13944 (a)): NOTHING IS LET GO UNSAID — a record told on the parent's stream that the helper's file does not hold
    // yet (`ahead`) is never dropped: the bound waits for the file (the watcher's read clears it), so a dropped record is always one
    // the viewer's disk read gives back
    while ((b.length > REARM_KEEP_RECORDS || (rq.bytes > REARM_KEEP_BYTES && b.length > 1)) && !(rq.ahead && b[0] && rq.ahead.has(b[0].uuid))) { b.shift(); rq.bytes -= rq.sizes.shift() || 0; rq.trimmed++; }
    // a helper watched from its start joins the re-armed map at its FIRST drop: from then on its viewer reads the earlier part from disk
    // (the page handler's mark road) and a read that fails says how many it does not show — never before (nothing earlier to say)
    const wm = watchedMarks.get(session);
    if (rq.trimmed > 0 && wm && wm.get(tuid) === rq) { if (!session._helperRearm) session._helperRearm = new Map(); session._helperRearm.set(tuid, rq); wm.delete(tuid); }
  }
  return rq;
}
/** B-54e3 unit 2 (主开发 r13917 / r13944, lane hub-loop-stalls): EVERY HELPER ON THE RE-ARMED ROAD. A helper watched from its START (its
 *  watcher's first call, the agent id from task_started) is marked as a re-armed one is — but in this module's own map (`watchedMarks`, a
 *  WeakMap by session: never a session field) until the
 *  bound first drops a record: its records keep the bound on BOTH roads (REARM_KEEP_RECORDS / REARM_KEEP_BYTES, the oldest dropped and
 *  counted), its view is built when a viewer opens it (never at once), its frames carry the running total. Nothing earlier to count:
 *  earlier 0, not pending. A conversation on a PAIRED machine is not marked (its helper's file is the device's, out of the hub's finder:
 *  kept whole as today). THE SEAM off (VIBESPACE_HELPER_REARM=off): none — the release's road. → its mark | null */
const leftBy = new WeakMap();   // row B-8c35: session → the conversation its last clear left: a late line of that one (a hook's end) does not say that its program is back in it, a turn that begins there does
const watchedMarks = new WeakMap();   // session → Map(tuid → its mark) while no record was dropped (then it is the re-armed map's)
/** a helper's mark — the re-armed map's, else a watched one's (read by the suites too) → its mark | null */
const markOf = (session, tuid) => (session && (session._helperRearm?.get(tuid) || watchedMarks.get(session)?.get(tuid))) || null;
function markWatched(session, tuid, agentId) {
  if (!helperRearm || !tuid || session.host) return null;
  const was = markOf(session, tuid);
  if (was) return was;   // a restore's mark (or an earlier call's) stands
  let wm = watchedMarks.get(session);
  if (!wm) { wm = new Map(); watchedMarks.set(session, wm); }
  const rq = { agentId: agentId || null, earlier: 0, partial: false, pending: false, told: 0, toldUuids: null, trimmed: 0, bytes: 0, sizes: [], notShown: null, ahead: new Set(), watched: true };
  wm.set(tuid, rq);
  return rq;
}
/** r13944 (a): the parent's stream told this helper record before its file holds it — `ahead` until the watcher reads it from the file */
const noteAhead = (session, tuid, uuid) => { const rq = markOf(session, tuid); if (rq && toldUuid(uuid)) { if (!rq.ahead) rq.ahead = new Set(); rq.ahead.add(uuid); } };
const noteInFile = (session, tuid, uuid) => { const rq = markOf(session, tuid); if (rq && rq.ahead && rq.ahead.size) rq.ahead.delete(uuid); };
const totalOf = (rq) => (rq ? { total: (Number(rq.earlier) || 0) + (rq.told || 0), partial: !!rq.partial || !!rq.pending } : {});   // pending: its earlier records not counted yet — «N+»
// THE PENDING MARK (主开发 r7108 MUST 1): a helper a restore WILL re-arm is marked from the restore itself (the parent's attach, before
// its stream is read; and at the start of any re-arm) — both roads bound it and build no view for it from that instant, and its viewer
// reads the earlier part from disk; the count FILLS the mark in, never replaces it. A record told while it is pending is in the number
// once: counted in `told`, passed over by the count (its uuid)
function markRearm(session, tuid, agentId) {
  if (!helperRearm || !tuid) return null;
  if (!session._helperRearm) session._helperRearm = new Map();
  let rq = session._helperRearm.get(tuid);
  if (!rq) { rq = { agentId: agentId || null, earlier: 0, partial: false, pending: true, told: 0, toldUuids: new Set(), trimmed: 0, bytes: 0, sizes: [], notShown: null }; session._helperRearm.set(tuid, rq); }
  else if (!rq.agentId && agentId) rq.agentId = agentId;
  return rq;
}
let countChain = Promise.resolve();
function countEarlierRecords(file, end, { readSlice = null, skip = null, alive = null } = {}) {   // skip: uuids told while the mark was pending; alive: its conversation still listed
  const run = async () => {
    if (alive && !alive()) return { count: 0, partial: true };   // r7140: its conversation was stopped while it waited — nothing counted, nobody delayed
    const { StringDecoder } = require('string_decoder');
    const dec = new StringDecoder('utf8'), limit = Math.min(end, COUNT_MAX_BYTES);
    let fh = null, pos = 0, rest = '', count = 0, partial = end > COUNT_MAX_BYTES;
    let skipping = false;   // inside one line past COUNT_LINE_MAX: its bytes dropped until its newline (the count said partial)
    const countLines = (text) => {
      const lines = text.split('\n'), last = lines.pop();
      let i = 0;
      if (skipping) { if (!lines.length) { rest = ''; return; } i = 1; skipping = false; }
      for (; i < lines.length; i++) { const t = lines[i].trim(); if (!t) continue; try { const m = JSON.parse(t); if (m && (m.type === 'user' || m.type === 'assistant' || m.type === 'result') && !(skip && toldUuid(m.uuid) && skip.has(m.uuid))) count++; } catch { } }
      rest = last;
      if (rest.length > COUNT_LINE_MAX) { rest = ''; skipping = true; partial = true; }
    };
    try {
      fh = await fs.promises.open(file, 'r');
      const buf = Buffer.allocUnsafe(COUNT_SLICE_BYTES);
      while (pos < limit) {
        const want = Math.min(COUNT_SLICE_BYTES, limit - pos);
        const got = readSlice ? await readSlice(fh, buf, want, pos) : await readExact(fh, buf, 0, want, pos);   // r7700: the counted reader — the count moves by the count
        if (!got) break;
        pos += got;
        countLines(rest + dec.write(buf.subarray(0, got)));
        await new Promise((r) => setImmediate(r));   // a yield between slices: no turn of the loop is held by the count
      }
      if (!partial && rest.trim()) countLines(rest + '\n');
    } catch { partial = true; } finally { if (fh) await fh.close().catch((e) => console.warn(`[stream] a helper's earlier records were counted; its file did not close (${(e && e.code) || (e && e.message) || e})`)); }
    return { count, partial };
  };
  const p = countChain.then(run, run);
  countChain = p.then(() => { }, () => { });
  return p;
}
const SUBAGENT_LAST_READ_MS = 3000;   // after a helper's end is told: the watch stays this long (a transcript written a moment later), then one more read
/** row B-36ef U3: in a chat whose key asks at each step, what the files let through in the mode it is in now is said once: behind a press, and behind a plan or a card that a person said yes to */
const sayModeMoved = (id, mode) => { try { void require('../asks-said.js').installed()?.modeMoved(id, mode); } catch { } };
const bypassAutoAllow = require('../../server/bypass-auto-allow'); // (spelled from src/ like every require here) lane bypass-no-prompts: under bypassPermissions a can_use_tool is answered at the door
const { ClaudeCodeAdapter } = require('../../adapters/claude-code.js');
const { isTurnState, turnStateEffect, activityCode, noteTurnFlight, noteRequestSent, sendsRequest, noteSubRequestSent, sendsSubRequest, sendEndsAtLocalReply, stopsAtLocalReply, noteRecordKind } = require('../../turn-state.js');
const { userChannelKind, userChannelRecord, userFilePaths } = require('../../user-channel.js');
const { helperWaitOf, helperWaits, noticeOf } = require('../../conversation-facts.js');   // PURE (row B-939e): what one record says of a helper that waits for its own helpers, what a task's notice says
const { servedByThirdParty } = require('../../provider-ids.js');   // PURE (r16017 (a)): whose model a served one is
const { nextStampIn } = require('../../record-lateness.js'); // PURE: the late-record rule's look-ahead (lane-hot-switch)
const { parseSetModelEcho } = require('../../model-echo.js'); // the ONE /model echo parser (shared with the status bar + card label)
const { lockFrame } = require('../../server/stream-wall.js'); // (spelled from src/) lane fable-52-cli-321 F1: the lock's frame, told to every client when the parse moves its target
const browserHelpers = require('../../server/browser-helpers.js'); // (spelled from src/ like every require here — suites rebase '../../') MULTIVIEW §4 (B-89d0): a helper's browser is named by WITNESS — the Task that opened it + its `vibespace-browser new-child`
const { acked, linkStateOf, withAge } = require('../../server/input-road.js'); // (spelled from src/) the wrapper's word that it read a line (主开发 r15374: a press counts from it)
const { opensLate } = require('../../server/turn-facts.js');   // PURE (row B-5418): a turn whose beginning came out of a backlog
const { meanwhile, requestHeard } = require('../../server/heard-marks.js');   // whose lines are being read out that were said while nobody listened
const { notSaved } = require('../../server/press-road.js');   // the words beside a mode's yes when its record is not on disk (主开发 r15762)
/** Is a press of THIS mode on its way? The program's bare word of it may be that press's own echo, never the word of a plan the person allowed (主开发 r15807, r15824). */
const pressesOf = (session, mode) => [...(session._pendingModeReqs?.values() || [])].filter((p) => p.mode === mode), pressedNow = (session, mode) => pressesOf(session, mode).length > 0;
const MODES = require('../mode-notes.js');   // the book of decisions: in which mode it runs, and by whose word
/** the program names the mode it runs in, before the session has it: behind a press of that very mode that it has not answered yet, a yes to its plan, or a switch that was accepted on a card (`card`), it is that one's word; else its own */
function saysWhose(session, id, mode, card) {
  const press = pressesOf(session, mode).pop(); if (press) return MODES.byPress(session, id, press);
  if (session._planAllowed && mode !== 'plan') return MODES.noteMode(session, id, mode, { who: session._planWho, how: 'plan', said: 'a yes to its plan' });
  return card ? MODES.noteMode(session, id, mode, { who: card.who, how: 'card', said: 'a yes on a card' }) : MODES.byProgram(session, id, mode);
}
/** ITS AGENT PLANS BY ITSELF INSIDE A TURN (主开发 r16881): the program's word on that is kept beside the run's mode, which stays (`_modeSaid.mode`; the hub's own doors read it: src/mode-reach.js) → did it change. What the start stated (`oursAsked`) stays */
const saysPlan = (session, plans) => { const { mode, ...rest } = session._modeSaid || {}; if ((mode === 'plan') === plans) return false; const now = plans ? { ...rest, mode: 'plan' } : rest; session._modeSaid = Object.keys(now).length ? now : null; return true; };

// SendUserFile → the published-pages channel (owner ruling 8(c),
// design-harness-features §2.12). The CLI's tool names LOCAL files; we turn
// each into a session-owned, PRIVATE-by-default snapshot the front end can
// link to. Bounded on purpose: a chat card is not a file server.
const USER_FILE_MAX_BYTES = 8 * 1024 * 1024;
const USER_FILE_EXT_TYPES = new Map(Object.entries({
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.avif': 'image/avif', '.pdf': 'application/pdf', '.svg': 'image/svg+xml',
  '.html': 'text/html', '.htm': 'text/html',
  '.txt': 'text/plain', '.md': 'text/plain', '.log': 'text/plain', '.json': 'text/plain',
  '.csv': 'text/plain', '.diff': 'text/plain', '.patch': 'text/plain', '.yml': 'text/plain', '.yaml': 'text/plain',
}));

const protocol = 'stream-json';

/** dtach's clear-screen kickoff to an attaching client (the terminal branch in
 *  session-stdout.js strips the same burst from its first chunk). */
const DTACH_CLEAR_PREAMBLE = /^(?:\x1b\[H|\x1b\[[0-3]?J)+/;
/** A line that was MEANT to be a record: a JSON OBJECT/ARRAY prefix (`{"`,
 *  `{}`, `[{`, `[[`, `["`, `[]`), possibly behind escape codes. Round 4: the
 *  old `[[{]` accepted ANY bracket, and dtach's own banners — `[EOF - dtach
 *  terminating]` on every natural exit, `[detached]`, `[got signal N -
 *  dying]`, `[read returned an error]`, `[select failed]` (the five in the
 *  binary's strings; `\e[999H` arrives on its OWN line before each) — start
 *  with `[`, so each session end was reported as a dropped record. THIS PREFIX
 *  TEST IS THE WHOLE RULE (round 5): a `[` followed by a letter is never JSON,
 *  so every dtach banner, present or future, is raw output by construction;
 *  a separate banner list had no behaviour of its own and was removed. */
const LOOKS_LIKE_RECORD = /^(?:\x1b\[[0-9;?]*[A-Za-z]|\s)*(?:\{\s*["}]|\[\s*[[{"\]])/;

/** A stream line the consumer could not use — logged AND sent to telemetry
 *  (first 3 per session per kind, then every 100th; the count is exact in
 *  `_droppedLines`); never a silent drop, never one telemetry event per line
 *  from a chatty producer (round 4). */
function noteDroppedLine(session, id, kind, line, err) {
  const c = session._droppedLines || (session._droppedLines = {});
  const n = (c[kind] = (c[kind] || 0) + 1);
  if (!(n <= 3 || n % 100 === 0)) return;
  // 主开发 r13220: AN EVENT NEVER CARRIES A TRANSCRIPT's WORDS — the fault by its code or name (its message can quote the line), the
  // line's head dropped whole (src/telemetry.js's own note promises it)
  global.__vsEvent?.(kind, `#${n} ${(err && typeof err === 'object' && (err.code || err.name)) || 'error'}`);
  console.warn(`[claude] ${kind} #${n} on ${id}: ${String(err?.message || err).slice(0, 120)} — ${JSON.stringify(line.slice(0, 120))}`);
}

function create({ activeSessions, engine, CLAUDE_STREAM_TYPES, _seenStreamTypes, USAGE_SCANNER_PATH,
  checkClaudeGoalStatus, noteModelSeen, sbSeenFirst, hosts, usageHistory, pagesRef, brainRef = null, deliverRef = null }) {   // deliverRef: B-60a0 U3 — the chat wrapper's jump answers settle there
  const { _vsuPending, armWorkflowUsageWatcher, kickPoolEval, markLimitBanner,
    maybeRepinLockedModel, maybeStopOnFallback, notePoolAuthFailure,
    noteCompacted,
    modelsMatch, noteSessionProduced, noteModelRequest, noteTurnEnd, noteTurnError, recordRateLimitEvent, liveCostKeyFor, usageEstimator,
    noteServedModel, noteModelFallback, servedDefinesModel, rerouteAnnouncedBy, settleTurnLane, noteTurnStopped,
    noteStreamRecord, recordIsLate } = engine;

  /**
   * IS THIS DIRECTORY A LINKED GIT WORKTREE? (round-4 verifier — the positive
   * half of the init-frame arbiter below.)
   *
   *   true  — yes: `--git-dir` and `--git-common-dir` disagree, which is what
   *           a linked worktree IS (`<common>/worktrees/<name>` vs `<common>`;
   *           a plain checkout answers `.git` twice).
   *   false — no: git answered and they agree, or git cannot see a repository
   *           there at all (a non-repo directory is certainly not one — this
   *           is the B-7812 recreate-cwd shape, where the worktree is gone and
   *           the folder was rebuilt EMPTY). KNOWN LIMIT: a WorktreeCreate
   *           hook can isolate a run under another VCS, and such a directory
   *           also answers "not a git repo"; a resume that re-enters it in
   *           place therefore retires the badge. Nothing on this machine can
   *           tell those two apart, and the CLI's own flag is git-shaped.
   *   null  — COULD NOT ANSWER (no git, spawn failure, timeout, an unreachable
   *           host). A probe that cannot answer must retire nothing.
   *
   * CS separation: `hostId` is a PARAMETER — the same question is asked of the
   * machine the session actually runs on, locally through a bounded child
   * process and on any machine handle through hosts._hostShell, exactly like
   * the ws-create worktree preflight. Bounded and async on both rungs (the
   * never-block-the-event-loop law), and reached at most once per attach per
   * directory.
   *
   * The local spawn gets a GIT_*-free env: git's "which repository am I
   * talking about" layer lives in the environment (GIT_DIR/GIT_WORK_TREE/…),
   * and this server can itself have been started from inside a session that
   * exported them — inheriting them would make the probe answer about a
   * different repository altogether.
   */
  function probeLinkedWorktree(session, dir) {
    const same = (a, b) => path.resolve(dir, String(a || '').trim()) === path.resolve(dir, String(b || '').trim());
    if (session.host) {
      if (!hosts || typeof hosts._hostShell !== 'function') return Promise.resolve(null);
      let h = null;
      try { h = hosts.get(session.host); } catch { h = null; }
      if (!h) return Promise.resolve(null);
      // Markers, never exit codes: "not a repo" and "git is missing" are two
      // different answers and only one of them retires a fact.
      // ASK FOR THE SHAPE YOU ARE GOING TO COMPARE. The local rung resolves both
      // answers against `dir` before comparing them; this rung compared the raw
      // strings, and git does not answer in one form — from a SUBDIRECTORY of a
      // PLAIN checkout, `--git-dir` is absolute and `--git-common-dir` is
      // relative (measured, git 2.51: `/repo/.git` vs `../.git`), so "they
      // disagree" was true of the shape that is not a worktree at all and every
      // remote session started in a subdirectory read as isolated. `git` cannot
      // be asked to resolve them here (there is no `path.resolve` in this
      // script, and a `cd`-and-`pwd` dance would have to handle both forms
      // anyway), so ask git for ONE form: `--path-format=absolute` (git ≥ 2.31)
      // makes both answers absolute, which is exactly what the local rung
      // computes for itself.
      //
      // And an EMPTY answer is now UNKNOWN, not NO: with the flag present, an
      // empty `a` after git was found means the flag was refused (git < 2.31)
      // or the command failed for a reason this script cannot see — neither of
      // which is evidence that the directory is not a worktree, and a probe
      // that cannot answer must retire nothing. "Not a repository" still
      // reaches NO through the `cd`/exit-status path below.
      // 主开发 r14384 (B-3972, unit 1 of the next order): THE FOLDER IS THE ONE BUILDER's ENCODED ARGUMENT, never text — the chat's launched
      // folder (a cloned repository's name: another party's) was single-quoted inline, and a START walks this probe (every remote chat's
      // init): under fish's rule a name with a backslash before a quote ended the span and its tail ran; under csh a line break failed it,
      // and csh read «2>» as a word. Now the script runs under sh on every login; a folder whose name starts with «-» is read as «./-…» (the save script's own guard: a far sh that does not know «--» never answers a wrong NO); a refusal of the builder (a NUL, a
      // length) answers UNKNOWN (null), as a probe that cannot answer, never a throw into the chat's init
      const script = `${RCP.decodeArg('d', 1)}; command -v git >/dev/null 2>&1 || { echo __VS_WT_UNKNOWN__; exit 0; }; `
        + `case $d in -*) d=./$d ;; esac; cd "$d" 2>/dev/null || { echo __VS_WT_NO__; exit 0; }; `
        + `git rev-parse --git-dir >/dev/null 2>&1 || { echo __VS_WT_NO__; exit 0; }; `
        + `a=$(git rev-parse --path-format=absolute --git-dir 2>/dev/null); `
        + `b=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null); `
        + `if [ -z "$a" ] || [ -z "$b" ]; then echo __VS_WT_UNKNOWN__; elif [ "$a" = "$b" ]; then echo __VS_WT_NO__; else echo __VS_WT_YES__; fi`;
      return Promise.race([
        Promise.resolve().then(() => hosts._hostShell(h, RCP.remoteCommand(script, [dir]), { timeoutMs: 8000, by: session._pressedBy || undefined })),
        new Promise((r) => setTimeout(() => r(''), 8500)),
      ]).then((out) => {
        const txt = String(out || '');
        if (txt.includes('__VS_WT_YES__')) return true;
        if (txt.includes('__VS_WT_NO__')) return false;
        return null;                                   // UNKNOWN marker, empty, or a timeout
      }).catch(() => null);
    }
    const env = {};
    for (const [k, v] of Object.entries(process.env)) if (!/^GIT_/.test(k)) env[k] = v;
    return new Promise((resolve) => {
      execFile('git', ['-C', dir, 'rev-parse', '--git-dir', '--git-common-dir'], { timeout: 6000, env }, (err, out) => {
        // MEASURED error shapes (node v24, git 2.51): a non-repo/missing dir
        // exits 128 (`err.code` NUMBER), a missing binary reports
        // `code:'ENOENT'` (a STRING, and `killed` undefined), a timeout sets
        // `killed`. So only a NUMERIC exit code means "git answered".
        if (err && err.killed) return resolve(null);              // timeout ⇒ unknown
        if (err && typeof err.code !== 'number') return resolve(null); // git missing / spawn failure ⇒ unknown
        if (err) return resolve(false);                            // git spoke: not a repository / no such directory
        const [a, b] = String(out || '').split('\n');
        if (!a || !b) return resolve(null);                        // an answer we cannot read is not an answer
        resolve(!same(a, b));
      });
    });
  }

  /** THE FILE ROAD's SEAM (lane lg-group-parents, 主开发 r4661 / r4741): three numbers in memory on the session — `judged` every
   *  assistant record this road looked at (local or remote, BEFORE its host check), `started` every publish entered (before its
   *  first await), `settled` every publish ended (its finally). Read by the suites only (a decision NOT to publish is judged on
   *  judged moving while started does not — no wait); an underscore field like the road's other per-session state: never on
   *  the wire, in the stored meta, in a snapshot, a broadcast or a page; three numbers, never a list. */
  const fileRoadOf = (session) => session._fileRoad || (session._fileRoad = { judged: 0, started: 0, settled: 0 });

  /**
   * Publish the files ONE SendUserFile call names, then tell the session's
   * clients where they landed. Fire-and-forget and fully async (the
   * never-block-the-event-loop law: a sent file can sit on a wedged mount).
   * Every failure is reported ON THE CARD via the same broadcast — a file the
   * agent believes it delivered and the user never received is precisely the
   * silent failure this product does not tolerate.
   */
  async function publishUserFiles(session, id, block, { broadcastToSession }) {
    const road = fileRoadOf(session);
    road.started++;   // THE FILE ROAD's SEAM: counted before the first await (a decision to publish is visible in the same turn)
    try {
    const rec = userChannelRecord({ toolName: block.name, input: block.input, output: null });
    if (!rec) return;
    const base = session._worktreePath || session.cwd || '';
    const paths = userFilePaths(rec, base);
    if (!paths.length) return;
    const out = [];
    for (const abs of paths) {
      const name = abs.slice(abs.lastIndexOf('/') + 1);
      try {
        const st = await fs.promises.stat(abs);
        if (!st.isFile()) { out.push({ path: abs, name, error: 'not a file' }); continue; }
        if (st.size > USER_FILE_MAX_BYTES) { out.push({ path: abs, name, error: `too large to publish (${Math.round(st.size / 1024 / 1024)}MB > ${USER_FILE_MAX_BYTES / 1024 / 1024}MB)` }); continue; }
        const buf = await fs.promises.readFile(abs);
        const ext = (abs.match(/\.[A-Za-z0-9]+$/) || [''])[0].toLowerCase();
        // An unknown extension publishes as a DOWNLOAD (octet-stream), never
        // as a document: published-pages re-normalizes this anyway, but the
        // intent is stated here too.
        const mediaType = USER_FILE_EXT_TYPES.get(ext) || 'application/octet-stream';
        const pages = pagesRef;
        if (!pages || typeof pages.publishContent !== 'function') { out.push({ path: abs, name, error: 'publishing is unavailable on this instance' }); continue; }
        const r = await pages.publishContent({   // B-ddf3 (r4361): written off the loop
          html: buf, name,
          // THE CHANNEL'S OWN KEY NAMESPACE (round-3 verifier, MAJOR).
          // `srcKey` is the UPSERT IDENTITY of a published page, and
          // `local:<abs>` is the key the user's OWN publishes use
          // (published-pages `publish()`) and the one the agent CLI's
          // `vibespace-page publish` mints (`<host|local>:<path>`). Sharing it
          // meant a file this channel delivered SILENTLY TOOK OVER the page a
          // user had published from the same path — overwriting its bytes,
          // re-attributing it to this conversation, and (with the explicit
          // flag below) flipping a page they had deliberately shared back to
          // private, so the link they had handed out started redirecting to
          // /login. It also collapsed two conversations that name the same
          // stable path (`report.md`, `/tmp/out.png` — what agents actually
          // write) into ONE record, so the older conversation's card lost its
          // link entirely (`list({conversationId})` no longer matched it).
          // Scoped to the CONVERSATION, not the run: the same file re-sent in
          // the same conversation still keeps one stable URL across resumes,
          // while a different conversation gets its own page.
          srcKey: `userfile:${session.backendSessionId || session.claudeSessionId || id}:${abs}`,
          srcPath: abs, // descriptive only — the key above is the identity
          // NO visibility flag. A freshly minted record is already private
          // (published-pages mints `public:false`), so private-by-default is
          // preserved — while an EXPLICIT `false` would re-assert privacy on
          // every re-send and overwrite a visibility the user chose in the
          // Pages popover. Same rule the agent publish route already follows:
          // only an explicit request changes what the user set.
          sessionId: id, conversationId: session.backendSessionId || session.claudeSessionId || null,
          mediaType: mediaType === 'text/html' ? '' : mediaType, // '' ⇒ the existing HTML page path, prelude and all
        });
        if (r?.error) { out.push({ path: abs, name, error: r.error }); continue; }
        // RELATIVE path only (the 2.366.1 URL law): the server does not know
        // how it is being reached, so the browser joins this with its own
        // origin. Never a remembered/guessed absolute URL.
        out.push({ path: abs, name, link: r.page.path, pageId: r.page.id, size: st.size });
      } catch (e) {
        out.push({ path: abs, name, error: e && e.code === 'ENOENT' ? 'file not found' : `could not read: ${e && e.message ? e.message : 'unknown error'}` });
      }
    }
    if (!out.length) return;
    try { broadcastToSession(session, id, { type: 'user-file-published', sessionId: id, toolCallId: block.id, files: out }); } catch { }
    global.__vsEvent?.('user-file-published', `${out.filter((f) => f.link).length}/${out.length}`);
    } finally { road.settled++; }   // THE FILE ROAD's SEAM: every publish's end, whatever its road (a file refused, a page written, a throw)
  }

  function attach(session, id, ptyProcess, { feedLive, broadcastToSession, broadcastActiveSessions, readSessionMeta, writeSessionMeta, patchSessionMeta, updateSessionTodos, applyTaskToolUpdate, emitTaskListTodos }) {
    try { require('../session-brain.js').noteTurnAttach(session); } catch { }   // B-d868: after an attach the opener is UNKNOWN until a turn starts in its sight
    const compactionSaid = (() => { try { return require('../../harnesses').get(session.backend || 'claude').compactionSaid; } catch { return null; } })();   // how its program says that what it was told may be gone, or null
    session._turnLive = false;   // B-02a3: a fresh attach has seen no init — no group press until the CLI's next one (a re-attach whose bridge swallowed a result never keeps a stale «live»)
    let lineBuf = '';
    // 2.369.402: the conversation's cost fold (src/cost-segments.js) KEPT on its own meta after each result (`costKept`) —
    // the boot resumes it before the buffer, whose head may have lost every earlier process. Paced: the next result
    // rewrites it, and a lost write leaves the boot the buffer's own fold.
    function keepCost(s) {
      const st = typeof s._normalizer?.costState === 'function' ? s._normalizer.costState() : null;
      if (!st || !s.sockName) return;
      // 主开发 r11389 (row B-574d, family (3)): written by a PATCH — the turn's end reads nothing of the record (the patch reads it off the
      // loop, bounded, and owes the change when that read does not answer); a hard kill before it lands loses this turn's fold (the kb's limit)
      try { if (typeof patchSessionMeta === 'function') Promise.resolve(patchSessionMeta(s.sockName, { costKept: st }, { owner: id })).catch(() => { }); } catch { }
    }
    // The directory the linked-worktree probe has already been asked about for
    // THIS attach (see the init-frame arbiter below). Per-attach closure state,
    // like lineBuf — not a session `_field` — so a re-attach simply asks once
    // more and a probe never runs per init frame.
    let wtProbedDir = '';
    if (!session.subagentBuffers) session.subagentBuffers = new Map();
    if (!session.subagentEmittedUuids) session.subagentEmittedUuids = new Map(); // toolUseId → Set<uuid>
    if (!session.subagentWatchers) session.subagentWatchers = new Map(); // toolUseId → {watcher, offset}
    // H3 cure (r7108 MUST 1): the helpers this restore will re-arm are marked NOW — before the parent's stream is read — pending
    for (const t of (Array.isArray(session._restoreAgentTasks) ? session._restoreAgentTasks : [])) if (t && t.tuid) markRearm(session, t.tuid, t.agentId);

    // Watch a subagent JSONL file for new messages (fills gap: text/thinking not in stream-json)
    const startSubagentWatcher = (toolUseId, agentId, attempt = 0, found = undefined, opts = null) => {   // opts.fromEnd: a RESTORE's re-arm (H3)
      if (session.subagentWatchers.has(toolUseId)) return;
      if (opts && opts.fromEnd && attempt === 0 && found === undefined) markRearm(session, toolUseId, agentId);   // r7108: marked at the re-arm's first call (a mark the restore set stays); r7140: a late finder's or a retry's call makes none again
      else if (attempt === 0 && found === undefined) markWatched(session, toolUseId, agentId);   // B-54e3 unit 2: a helper watched from its start
      // THE FINDER (lane lg-recovery, 主开发 r2374, the unit's commit 2; wholly in src/server/subagent-transcript.js since r2874):
      // the place kept and the cwd's folder first, then the hub's ONE listing of the projects root — asynchronous, shared, at most
      // once a second for the hub, bounded (r2881), each place judged by its real path below its project folder (r2865, r2991). The
      // release listed the root synchronously at every try of every watcher. The start goes on when the look answers (`found`),
      // this entry holding the place meanwhile
      const projectsDir = path.join(os.homedir(), '.claude', 'projects');
      const T = require('../subagent-transcript');
      let watchFile = found || null;
      const began = ((session._taskRecords || {})[toolUseId] || {}).cid || session.claudeSessionId;   // (row B-8656: one that ran on past a clear has its file under the conversation it began in)
      if (found === undefined && began) {
        // r2874 (2): NO existence check on the loop — the kept place, the cwd's folder and the rest all through the helper's one road
        // (fs.promises; the hub's ONE shared listing only when the first two miss; every place judged by its real path, r2865)
        const exactDir = path.join(projectsDir, cwdToProjectDir(session.cwd || ''));
        const looking = { watcher: null, retry: null, looking: true, lastActivity: Date.now() };
        session.subagentWatchers.set(toolUseId, looking);
        T.findAgentTranscript({ claudeSessionId: began, agentId, exactDir, root: projectsDir, workflows: false, shared: true })
          .then((r) => r.fp, () => null)
          .then((fp) => {
            try {
              if (session.subagentWatchers.get(toolUseId) !== looking) {
                // r2594 (1): a STOP that landed while it looked (the helper ended inside the look) — the release read the file before
                // the stop; here the one last read when the look returns: the watch armed and stopped at once (the stop's own last
                // read and its short last watch). Replaced by another start meanwhile: nothing (that watch is its own)
                if (looking.stopped && fp && !session.subagentWatchers.has(toolUseId) && activeSessions.has(id)) { startSubagentWatcher(toolUseId, agentId, attempt, fp, opts); stopSubagentWatcher(toolUseId); }
                return;
              }
              session.subagentWatchers.delete(toolUseId);
              if (!activeSessions.has(id)) return;
              startSubagentWatcher(toolUseId, agentId, attempt, fp || null, opts);
            } catch (e) { console.warn(`[stream] a helper's transcript finder failed (${toolUseId}): ${(e && e.message) || e}`); }
          });
        return;
      }
      if (!watchFile) {
        // File doesn't exist yet — retry with backoff, capped: an agent that
        // failed before writing its JSONL never gets a task_notification, so
        // an uncapped 1s retry (each with a full projects-dir scan) would
        // spin for the session's lifetime
        if (attempt >= 30) {
          session.subagentWatchers.delete(toolUseId);
          // H3 (主开发 r7140): a helper whose transcript is never found: a mark still PENDING is dropped — the release's own words
          // answer its viewer (nothing found), never «earlier records not shown» for a log that does not exist
          if (session._helperRearm?.get(toolUseId)?.pending) session._helperRearm.delete(toolUseId);
          return;
        }
        const delay = Math.min(10000, 1000 * Math.pow(1.3, attempt));
        // Belt-and-braces liveness: a killed session must not keep re-scanning
        // the projects dir through this retry chain (audit round-2)
        // 主开发 2026-11-19 01:17Z: THIS TIMER ended the production hub (its watch threw ENOSPC, nothing caught it) — no throw leaves it
        const retry = setTimeout(() => { try { session.subagentWatchers.delete(toolUseId); if (!activeSessions.has(id)) return; startSubagentWatcher(toolUseId, agentId, attempt + 1, undefined, opts); } catch (e) { console.warn(`[stream] a helper's transcript watch could not start (${e && e.message}) — caught`); } }, delay);
        session.subagentWatchers.set(toolUseId, { watcher: null, retry, lastActivity: Date.now() });
        return;
      }
      if (!session.subagentEmittedUuids.has(toolUseId)) session.subagentEmittedUuids.set(toolUseId, new Set());
      const emitted = session.subagentEmittedUuids.get(toolUseId);
      // THE FILE FOLLOWED (src/server/transcript-tail.js; row B-1c52: lifted out of here): whole lines alone, off the loop, one read at a time, a file cut or replaced under it read again from its start —
      // the records already told are passed over by their uuids (`emitted`): nothing is doubled, and nothing written after the cut is lost.
      // H3: a restore's re-arm (opts.fromEnd) reads NOTHING until its end is found and its earlier records' count is told
      const fromEnd = helperRearm && !!(opts && opts.fromEnd);   // THE SEAM off: the release's re-arm
      // another file under the name: the watch followed the old one — armed again on the name (only while this watcher still holds its entry)
      const rearm = () => {
        const e = session.subagentWatchers.get(toolUseId);
        if (!e || e.read !== readNewLines) return;
        try { if (e.watcher) e.watcher.close(); } catch { }
        e.watcher = WD.watch(watchFile, () => { const x = session.subagentWatchers.get(toolUseId); if (x) x.lastActivity = Date.now(); readNewLines(); });
      };
      const tail = TAIL.tailOf(watchFile, {
        armed: !fromEnd,   // H3: the earlier count is told first — no live record of this helper reaches a page before it
        cut: (replaced) => {
          console.warn(`[stream] a helper's transcript was cut or replaced under its watch (${toolUseId}): read again from its start; what was told stays, nothing twice`);
          if (replaced) rearm();
        },
        line: (trimmed) => {
          const msg = JSON.parse(trimmed);
          noteInFile(session, toolUseId, msg.uuid);   // r13944 (a): a record the parent's stream told first is in the file now
          if (toldUuid(msg.uuid) && emitted.has(msg.uuid)) return; // already sent via stream-json
          if (msg.type !== 'user' && msg.type !== 'assistant' && msg.type !== 'result') return;
          browserHelpers.observe(session, msg, toolUseId); // MULTIVIEW §4: the sub-agent's own JSONL carries its `new-child` call too
          // Buffer + broadcast
          if (!session.subagentBuffers.has(toolUseId)) session.subagentBuffers.set(toolUseId, []);
          session.subagentBuffers.get(toolUseId).push(msg);
          // H3, law 3: a re-armed helper keeps at most REARM_KEEP_RECORDS records and REARM_KEEP_BYTES of their text (keepRearmed)
          const rq = keepRearmed(session, toolUseId, trimmed.length, msg.uuid);   // B-54e3 unit 2: every marked helper (re-armed or watched from its start)
          noteHelperResults(session, msg); // verify r3: the helper's tool_result for an ASKED call settles the parent's ask (the table's result rows)
          broadcastToSession(session, id, { type: 'subagent-message', sessionId: id, parentToolUseId: toolUseId, message: msg, ...totalOf(rq) });
          if (toldUuid(msg.uuid)) emitted.add(msg.uuid);   // marked once TOLD: a record passed over here, or one whose telling threw, is still the stream's
          // Normalize for subagent viewers
          if (!session._subNormalizers) session._subNormalizers = new Map();
          if (!session._subNormalizers.has(toolUseId)) {
            // H3: a RE-ARMED helper's view is built only when a viewer opens it (its earlier part read from disk there) — never here;
            // B-54e3 unit 2: so is every marked helper's (one watched from its start)
            if (fromEnd || rq) return;
            const subMM = new MessageManager(`sub-${toolUseId}`);
            subMM.onOp((op) => broadcastToSession(session, id, { type: 'msg', sessionId: `sub-${toolUseId}`, ...op }));
            session._subNormalizers.set(toolUseId, subMM);
            session._subNormalizers.get(toolUseId).processLive(msg);
            seedHelperView(session, toolUseId, subMM); // lane S1: an ask the parent already holds (a restart re-armed this watcher) — after the record that may carry its tool card
          } else feedStoredHelperView(session._subNormalizers.get(toolUseId), msg);
        },
      });
      const readNewLines = tail.read;
      // H3: A RESTORE's RE-ARM STARTS AT THE END — one async look finds the last whole line; the records before it are counted (off the
      // loop, one helper at a time) and that count told in ONE frame; only then does this watch read, from there on
      let ino = null;   // the file its look saw
      const armFromEnd = async () => {
        let ah = null, end = 0, part = null, look = Buffer.alloc(0), fromLine = false, longCut = false, lookFailed = false;   // its own handle (ah): the look at the end, closed here
        try {
          ah = await fs.promises.open(watchFile, 'r');
          const stat = await ah.stat();
          ino = stat.ino;
          const n = Math.min(stat.size, REARM_TAIL_LOOK), buf = Buffer.allocUnsafe(n);
          const got = n ? await readWhole(ah, buf, 0, n, stat.size - n) : 0;   // r7700 / r7717: the whole look or «not read» (a shorter look would place the last line wrong): the catch's road (lookFailed)
          look = buf.subarray(0, got);
          const nl = look.lastIndexOf(0x0a);
          // just after the last whole line; the bytes after it are a line still being written — HELD, told once when whole (r7108 MUST 3:
          // in every case, never a silent cut)
          if (nl >= 0) { end = stat.size - got + nl + 1; if (nl + 1 < got) part = Buffer.from(look.subarray(nl + 1)); }
          else if (got >= stat.size) { end = 0; part = got ? Buffer.from(look) : null; }   // the file's FIRST line still being written: held whole
          else {
            // a last line longer than the look: its first byte found by reading back (off the loop, a look at a time, up to
            // COUNT_MAX_BYTES); the watch starts there and holds the line until it is whole. Past that bound: said in the frame (partial)
            let pos = stat.size - got, at = -1;
            const back = Buffer.allocUnsafe(REARM_TAIL_LOOK);
            while (pos > 0 && stat.size - pos <= COUNT_MAX_BYTES) {
              const m = Math.min(REARM_TAIL_LOOK, pos);
              const r = await readWhole(ah, back, 0, m, pos - m);   // r7700 / r7717: the whole step or «not read» — a short step stepped back by the ask skipped bytes unread; the catch's road (lookFailed)
              const k = back.subarray(0, r).lastIndexOf(0x0a);
              if (k >= 0) { at = pos - m + k + 1; break; }
              pos -= m;
            }
            if (at >= 0 || pos === 0) { end = Math.max(0, at); fromLine = true; } else { end = stat.size; longCut = true; }
          }
        } catch { lookFailed = true; } finally { if (ah) await ah.close().catch((e) => console.warn(`[stream] a re-armed helper's look at its file's end: the file did not close (${(e && e.code) || (e && e.message) || e})`)); }
        const mark = session._helperRearm?.get(toolUseId);
        const c = end > 0 ? await countEarlierRecords(watchFile, end, { skip: mark && mark.toldUuids, alive: () => activeSessions.has(id) }) : { count: 0, partial: false };
        if (!activeSessions.has(id)) return;
        const rq = session._helperRearm?.get(toolUseId);
        if (!rq) return;   // the round's should: the helper ended and was collected while its count waited — nothing is marked again
        if (lookFailed) {
          // the round's should: a look that failed (a full file table) never reads the file from its start (the release's door): the
          // watch starts at the size its first read finds, the earlier records said not counted (partial)
          tail.startAtSize(ino);
        } else if (fromLine) tail.startAt({ ino, offset: end });
        else tail.startAt({ ino, offset: end, part, before: look });
        // THE MARK FILLED IN, never replaced: what it kept and told while pending stays; the frame's number is every record so far
        rq.earlier = c.count; rq.partial = !!c.partial || longCut || lookFailed; rq.pending = false; rq.toldUuids = null;
        try { broadcastToSession(session, id, { type: 'subagent-count', sessionId: id, parentToolUseId: toolUseId, earlier: c.count + (rq.told || 0), partial: rq.partial }); } catch { }
        tail.arm();
        readNewLines();
      };
      if (fromEnd) armFromEnd().catch((e) => {
        // never the file's start (the release's door): the size its first read finds, the earlier records said not counted
        console.warn(`[stream] a re-armed helper's watch could not start at its end (${toolUseId}): ${(e && e.message) || e}`);
        const rq = session._helperRearm?.get(toolUseId);
        if (rq) { rq.pending = false; rq.partial = true; rq.toldUuids = null; }
        tail.startAtSize(ino); tail.arm(); readNewLines();
      });
      else readNewLines(); // read any existing content
      // THE ONE DOOR (src/watch-door.js): a watch the system refuses (ENOSPC — the machine's limit of watches) is followed by a
      // bounded poll instead, said once; the helper's records keep arriving; nothing here can throw
      const watcher = WD.watch(watchFile, () => { const e = session.subagentWatchers.get(toolUseId); if (e) e.lastActivity = Date.now(); readNewLines(); });
      session.subagentWatchers.set(toolUseId, { watcher, lastActivity: Date.now() });
      session.subagentWatchers.get(toolUseId).read = readNewLines;   // THE LAST READ at the helper's end (stopSubagentWatcher)
    };

    const stopSubagentWatcher = (toolUseId) => {
      const entry = session.subagentWatchers.get(toolUseId);
      if (entry) {
        if (entry.looking) entry.stopped = true;   // r2594 (1): the finder's look still running — it does the last read when it returns
        // THE LAST READ (B-b968's edge, its next): the helper's last records may not be told yet when its end is — read at once,
        // keep the watch SUBAGENT_LAST_READ_MS more (a transcript written a moment later; unref'd, never holding the process),
        // then read once more and close; a session gone by then is read no more
        if (entry.retry) clearTimeout(entry.retry);
        session.subagentWatchers.delete(toolUseId);
        if (entry.read) entry.read();
        if (entry.watcher && entry.read) {
          const w = entry.watcher, last = entry.read;
          try { if (w.unref) w.unref(); } catch { }
          const t = setTimeout(() => { try { if (activeSessions.has(id)) last(); } finally { try { w.close(); } catch { } } }, SUBAGENT_LAST_READ_MS);
          if (t.unref) t.unref();
        } else if (entry.watcher) entry.watcher.close();
      }
    };
    // restoreSessions re-arms watchers for agents that span a restart via
    // this handle (the wrapper meta's task map carries their ids) — FROM THE
    // TRANSCRIPT's END (H3: the earlier records counted, never re-told), and
    // bounded by REARM_KEEP_RECORDS / REARM_KEEP_BYTES. The 10-min inactivity
    // sweep (below, at the parent's `result`) runs only when the PARENT ends a
    // turn: it does not bound a restore's re-arm — the bound above does
    session._startSubagentWatcher = startSubagentWatcher;

    /** THE EARLY CARRIER OF A HARNESS-DELIVERED PEER MESSAGE (inc-mu6bfv1t-4drq,
     *  owner: "运维大师开始处理了但是 chatview 没展示这条消息存在"). When another
     *  session's SendMessage wakes this one, stdout never carries the user
     *  record with the sender's words (2.362.2 forensics) and the card was
     *  mined from the terminal `result.origin` — at turn END. A 4-minute turn
     *  therefore ran with the agent visibly answering nothing. But the CLI DOES
     *  say something at turn START: `command_lifecycle {state:'started',
     *  command_uuid}` — and that uuid IS the JSONL uuid of the user record the
     *  CLI wrote ~13 ms after enqueue (measured on 2.1.274: command_uuid
     *  38fa716a… = the JSONL user record 38fa716a… carrying origin.kind='peer').
     *  So the record is looked up by uuid in the session's own transcript tail
     *  (bounded: ≤512 KB, async, a few retries for the write racing the frame)
     *  and, when it is a peer record with a body, the card is injected NOW
     *  through the same rebuild-gated writer the delivery ladder uses; msg_id
     *  makes the result rung and a device-fed copy dedup against it. A typed
     *  prompt (no origin), a task-notification, or a server-posted body-less
     *  origin is not this carrier's business — the lookup stops at the record.
     *  Local sessions only: a remote host's transcript is not on this disk. */
    // B-d868 — who started the turn: ONE implementation for the parse and the device stream (src/server/session-brain.js
    // noteTurnOpener — an ordered state machine on the session, each record taken once at its first arrival from either feed)
    const TO = require('../session-brain.js');
    const peerCmdSeen = new Set();
    const PEER_CMD_RETRY_MS = [0, 150, 600, 2000];
    const peerCommandCard = (cmdUuid) => {
      if (peerCmdSeen.has(cmdUuid)) return;
      peerCmdSeen.add(cmdUuid);
      if (peerCmdSeen.size > 200) peerCmdSeen.delete(peerCmdSeen.values().next().value);
      let attempt = 0;
      const schedule = () => { if (attempt >= PEER_CMD_RETRY_MS.length) { TO.noteTurnCmdRecord(session, cmdUuid, null); return; } setTimeout(tryOnce, PEER_CMD_RETRY_MS[attempt++]); };   // B-d868: the turn's opener waits on this lookup
      const tryOnce = () => {
        if (!activeSessions.has(id) || !session.claudeSessionId) return;
        let fp = null;
        try { fp = findSessionJsonlPath(session.claudeSessionId, session.cwd); } catch { fp = null; }
        if (!fp) return schedule();
        (async () => {
          const st = await fs.promises.stat(fp);
          const start = Math.max(0, st.size - 512 * 1024);
          const fh = await fs.promises.open(fp, 'r');
          let txt;
          try { const buf = Buffer.alloc(st.size - start); await readWhole(fh, buf, 0, buf.length, start); txt = buf.toString('utf8'); } finally { await fh.close(); }   // r7700 / r7717: the whole 512 KB or «not read» (this try's caller asks again)
          const needle = '"uuid":"' + cmdUuid + '"';
          let rec = null;
          for (const line of txt.split('\n')) {
            if (!line.includes(needle)) continue;
            try { const r = JSON.parse(line); if (r && r.uuid === cmdUuid) { rec = r; break; } } catch { }
          }
          if (!rec) return schedule();                       // not written yet — the write races the frame
          TO.noteTurnCmdRecord(session, cmdUuid, rec);       // B-d868: the CLI's own record of a started command (the turn's opener reads it)
          if (rec.type !== 'user') return;
          const o = rec.origin;
          if (!o || o.kind !== 'peer' || typeof o.body !== 'string' || !o.body.trim()) return;
          const c = rec.message?.content;
          const text = typeof c === 'string' ? c : (Array.isArray(c) ? c.map((b) => b?.text || '').join('\n') : '');
          const po = peerOriginOf(o, text); // the name AND the path its words took (S3 verify F3: a registered peer's origin.name is 'peer', never a notice)
          feedPeerCard(session, { fromName: po.name, text: o.body, msgId: o.msg_id || null, kind: po.via, ...(o.msg_id ? {} : { recorded: text }) });   // no id of the CLI's: the record it was read from is its twin (never taken for a notice of the hub's own, 主开发 r16561)
        })().catch(() => schedule());
      };
      schedule();
    };

    /** RETIRE AN IN-FLIGHT COMPACTION (§2.11, round 6). `_streamingKind ===
     *  'compacting'` is a claim about RIGHT NOW, and the client mirrors it as a
     *  held `_compactStage` whose `compactInFlight()` gates the whole "Prompt is
     *  too long" guidance card. Every place the server retires that claim must
     *  therefore SAY SO — before round 6 only the `status:null` outcome record
     *  did, and the other two exits (`result`/`compact_boundary`, and the CLI's
     *  own idle turn state) cleared it silently. A compaction that ends without
     *  an outcome record is a REAL wire shape, not a theoretical one: a
     *  PreCompact hook that BLOCKS it makes the CLI emit a bare `sdk_status
     *  status:null` with no metadata, and the ws-handler send-site sets the kind
     *  on `/compact` before the CLI has said anything at all. In those cases the
     *  client kept "Compacting: running <hook> hooks…" forever and every later
     *  card lost the rewind-and-retry sentence it exists to give.
     *
     *  `result:null` on purpose — "ended" is not "succeeded" (round 5): only the
     *  CLI's own `compact_result:"success"` may be reported as finished. And the
     *  kind is cleared HERE, so the normal path (outcome record → its own
     *  compact_end → kind null) never produces a second frame.
     *
     *  ROUND 7 — THE PIN HAS TO SEE A *SILENT* EXIT, AND COUNTING CALL SITES
     *  CANNOT. Round 6 asserted "retireCompaction is called twice", which goes
     *  red when a call is deleted and stays green when a FOURTH exit clears the
     *  kind on its own (reproduced: a fake `system/vs_fake_silent_exit` branch
     *  writing `session._streamingKind = null` left all 168 asserts green).
     *  What the guard has to be able to say is "nothing clears this claim
     *  without speaking", so `endCompaction` is now the ONE WRITER of the
     *  cleared kind — every other exit calls it or `retireCompaction` — and the
     *  suite pins the CENSUS of `_streamingKind = null` writes in this file at
     *  exactly one. A fifth exit is then a new write, and it goes red by
     *  construction instead of by a comment nobody re-counts. */
    const endCompaction = (sess, sid, { result = null, error = null, announce = true } = {}) => {
      const was = sess._streamingKind === 'compacting';
      sess._streamingKind = null;
      // `announce:false` is for the ONE caller that publishes its own frame for
      // this same transition (the dormant `compact_progress` lane below) — two
      // frames for one end would make the client draw the outcome twice.
      if (announce) broadcastToSession(sess, sid, { type: 'compact-progress', sessionId: sid, event: 'compact_end', hookType: null, hint: null, result, error });
      // lane worker-dispatch: THE ONE OBSERVER of a compaction's end (src/server/compaction-watch.js) hears it HERE, at
      // the one writer — a dispatch waiting to hand this session its brief is told once, with the CLI's outcome if any
      notifyCompactionEnd(sid, { result, error });
      return was;
    };
    const retireCompaction = (sess, sid) => (sess._streamingKind === 'compacting' ? endCompaction(sess, sid) : false);
    // The teardown path (src/server/session-stdout.js) is the exit this
    // consumer cannot see: the wrapper dies and no record ever arrives. It is
    // still a turn-lifecycle exit of the same claim, so it retires through the
    // SAME named function rather than reaching in and clearing the field
    // (session-schema row `_retireCompaction`).
    session._retireCompaction = () => retireCompaction(session, id);
    // …and the SAME exit owes the same debt to the per-turn LANE decision
    // (r3 §8). An unscoped weekly rejection defers its bucket mark to the end
    // of the turn; if the wrapper dies before the `result` record, `noteTurnEnd`
    // never runs and the mark is lost — where master, which wrote it on
    // arrival, left one. Bound here (the consumer owns the turn lifecycle) and
    // called from session-stdout's teardown, never by reaching into the
    // engine's state from there.
    session._settleTurnLane = () => settleTurnLane?.(session);
    // THE LOOK-AHEAD of the late-record rule (lane-hot-switch): the stamp of the
    // next STAMPED record already sitting in this attach's buffer. A rejected
    // turn's `rate_limit_event` precedes its stamped error record by
    // milliseconds, and a stalled bridge's backlog arrives in big chunks — so an
    // unstamped record with no stamped neighbour behind it is judged by the one
    // ahead (bounded in src/record-lateness.js, never a timer).
    session._peekStamp = () => nextStampIn(lineBuf);
    const kept = CL.createCut();   // row B-f955: the ring never holds a line of letters: whoever reads it finds the whole records alone
    /** the line over the input box, told where it is another one (null: nothing to say of it) */
    const sayLabel = (newLabel) => {
      if (newLabel === null || session._streamingLabel === newLabel) return;
      session._streamingLabel = newLabel;
      broadcastToSession(session, id, { type: 'streaming-label', sessionId: id, label: newLabel, kind: session._streamingKind || null, says: activityCode(newLabel) });
    };
    /** …with the first letters of a text it is the text's (主开发 r19223), no longer the thinking's in front of it; where a text ended and the program keeps no record of it, the turn goes on. Every record behind them says its own word below */
    let writes = false;   // a text is being written: its letters came, its record did not
    const sayWrites = (line) => {
      writes = !!line.text;
      if (!session._isStreaming || session._streamingKind === 'compacting') return;
      let newLabel = null;
      if (line.text) newLabel = 'responding'; else if (line.end && session._streamingLabel === 'responding') newLabel = 'thinking...';
      sayLabel(newLabel);
    };

    ptyProcess.onData((output) => {
      // B-5a4d (lane bl-keys-misc): past 750 000 chars of text that is not owed the ring keeps its last 500 000 at a line, and
      // the records a person's HELD message still needs (its copy, its queue records) are carried in front, whatever their size —
      // never cut while owed (src/chat-ring.js)
      session.buffer = trimRing(session.buffer + kept(output), session, id);
      lineBuf += output;
      let nlIdx;
      while ((nlIdx = lineBuf.indexOf('\n')) !== -1) {
        // dtach's re-attach preamble (\e[H\e[J — session-stdout's terminal
        // branch swallows the same burst) arrives glued to the FIRST line a
        // re-attached chat consumer sees; a JSON record never starts with ESC,
        // so a leading clear burst is always the preamble (round 3: a
        // restored fork's init lost this way never adopted its id).
        const line = lineBuf.substring(0, nlIdx).replace(/\r/g, '').trim().replace(DTACH_CLEAR_PREAMBLE, '').trim();
        lineBuf = lineBuf.substring(nlIdx + 1);
        if (!line) continue;
        let parsed = false, parsedMsg = null, openerFed = false;   // B-3336 (主开发 r794): the record the parse owes the turn opener, and whether it was handed
        try {
          const msg = JSON.parse(line);
          parsed = true; parsedMsg = msg;
          if (msg.type === 'webui_hold') { try { require('../conversation-ops.js').provide({}).holdWrappers?.said(id, session, msg); } catch { } }   // its wrapper's word of a hold (src/server/hold-wrappers.js)
          if (msg.type === CL.LINE) { feedLive(session, msg); sayWrites(msg); continue; }   // B-f955: no record: nobody below counts one
          // EVERY record shows its stamp to the stream clock FIRST (lane-hot-
          // switch): the live-fact consumers below ask the engine whether a
          // record is a backlog's before they act on it.
          try { noteStreamRecord?.(session, msg); } catch { }
          // the dead-bridge CATCH-UP (lane-dead-bridge): while a heal's backlog drains, every record is counted through
          // the same late rule (src/server/bridge-watch.js armCatchUp) — the count and the card; the gate itself is the line above
          try { session._bridgeCatchUp?.note?.(msg); } catch { }
          try { noteRecordKind(session, msg); } catch { } // B-ba09 (C): the last three record KINDS (never content), named by the attach reconcile's journal line
          // BREADCRUMB for CLI evolution (2.227.8): the claude stream gained
          // `tool_progress` and it silently rode the subagent branch for
          // weeks (2.227.7) — the SECOND time a new upstream record type
          // became an invisible product gap (the first was
          // model_refusal_fallback, 2.227.4). Name-only, deduped per
          // process, so the NEXT new top-level type shows up in Diagnostics
          // instead of waiting for a user to notice something odd.
          if (msg.type && !CLAUDE_STREAM_TYPES.has(msg.type) && !_seenStreamTypes.has(msg.type)) {
            _seenStreamTypes.add(msg.type);
            global.__vsEvent?.('cli-unknown-stream-type', String(msg.type).slice(0, 60));
            console.log(`[claude] new stream record type from the CLI: ${msg.type} (unhandled — see Diagnostics)`);
          }
          if (msg.type === '_stdin_ack' || msg.type === '_stdin_nack') { acked(session, msg); continue; }   // the detector's fact, and the end of a press it names (src/server/input-road.js)
          // (f) r6410: THE ADVERT MOVED — the claude wrapper's own publication of its verbs (queue_changed `verbs`, written to its side file
          // just before: chat-wrapper proveState adds the steer pair at the CLI's first state word): a difference renews the held caps
          if (msg.type === 'queue_changed' && Array.isArray(msg.verbs)) { try { WF.noteAdvertVerbs(id, msg.verbs, msg.jumps); } catch { } }
          noteJumpRecords(session, id, msg, deliverRef, { recordIsLate });   // B-60a0 U3: the chat wrapper's jump answers, its queue, the turns, the restart
          if (msg.type === '_fence') continue;   // B-cd4b: a wrapper's fence record (src/said-journal.js), read back from its file — the restore's mark, never the stream's   // a nack (a torn line, lane human-cli r2) proves the pipe too; its warning rides a system/informational record
          // Remote transport state from the chat-wrapper (2.125.0): the ssh
          // pipe died and the wrapper is reconnecting to the host-side keeper
          // (the REMOTE session is fine). Surfaced as a status-bar chip; the
          // attach payload carries the current value for refreshes.
          if (msg.type === '_remote_state') {
            const rs = { state: linkStateOf(msg.state, msg.lastError), attempts: msg.attempts || 0, at: Date.now(), lastError: msg.lastError || null, ...(msg.holds ? { holds: true } : {}),
              ...(msg.state === 'may-run' ? { pid: Number.isSafeInteger(msg.pid) && msg.pid > 0 ? msg.pid : null, why: msg.why === 'unread' ? 'unread' : 'no-birth' } : {}) };   // B-0bd4 U2: the keeper's may-run mark (r7574 (b))
            session._remoteState = msg.state === 'connected' ? null : rs;
            broadcastToSession(session, id, { type: 'remote-state', sessionId: id, ...withAge(rs) });
            broadcastActiveSessions(); // card chip follows the transport state (2.219.1)
            continue;
          }

          // Claude fork: adopt the new session id. --fork-session makes claude
          // mint a fresh id at startup — the very first system/hook_started
          // line already carries it (verified) — and write a separate JSONL.
          // Without adopting it the WebUI keeps tracking the PARENT id, so the
          // forked window shadows the original (same name/history/resume
          // target) and the fork's transcript is orphaned — indistinguishable
          // from a plain resume. One-shot _forkRequested guard (set only when
          // data.fork) so a normal resume, whose id the parser also sees on
          // every line, can never be hijacked.
          // FIRST-capture is UNCONDITIONAL (2.156.1, userL real incident):
          // a session created with claudeSessionId=null could NEVER adopt its
          // id here — the fork guard vetoed the only parser-side capture.
          // Local sessions were silently rescued by lock-first discovery
          // (local locks visible); REMOTE keeper sessions had no rescuer, so
          // meta kept null forever and attach's transcript prefetch died on
          // it. Hijack-safety is preserved: with NO tracked id there is
          // nothing to hijack, and a CHANGED id still requires _forkRequested.
          // IMPLICIT FORK adoption (2.219.0, userL real incident): a
          // `claude --resume <id>` whose conversation is LOCKED by another
          // live claude (an orphaned keeper child) silently forks to a NEW
          // session id — no fork flag from us, claude's own double-writer
          // protection. The 2.156.1 hijack guard vetoed that change, so
          // VibeSpace kept tracking the OLD id while claude wrote the new
          // file: the live stream showed the turns, every restart-rebuilt
          // history lost them ("compact recap 里有, 窗口里不展示"). An id
          // change on the FIRST id-bearing line of a RESUME spawn is claude
          // telling us the real id — adopt it (mid-stream changes without
          // the fork flag stay vetoed).
          const ranOn = wentOnIn(session), ranBefore = runsNow(session).id; let idTaken = false;   // row B-8c35: compared once the adoption below has had its turn
          if (typeof msg.session_id === 'string' && msg.session_id && !(msg.session_id === leftBy.get(session) && !(msg.type === 'system' && msg.subtype === 'init'))) session._cliSaidId = msg.session_id;   // row B-437e U1b (r6228): the conversation the CLI speaks for NOW — a files chain holds only while it is the chain's own (src/file-checkpoints.js factsHeldOf)
          if (msg.type === 'conversation_reset' && typeof msg.new_conversation_id === 'string' && msg.new_conversation_id) { leftBy.set(session, msg.session_id && msg.session_id !== msg.new_conversation_id ? msg.session_id : ranBefore); session._cliSaidId = msg.new_conversation_id; }   // row B-8c35: a clear names the conversation that begins, before that one has a line of its own; the one it leaves is the one it speaks for, or, where it speaks for the new one already, the one that ran before it
          const implicitFork = session._resumeSpawn && !session._sawFirstId && !(msg.type === 'conversation_reset' && msg.session_id === msg.new_conversation_id)   // (row B-8656: a clear's own line that speaks for the new one already names no copy)
            && session.backendSessionId && msg.session_id !== session.backendSessionId;
          if (typeof msg.session_id === 'string' && msg.session_id && !session._sawFirstId) {
            session._sawFirstId = true;
            // persist the disarm for resumes — a restart between first-id and
            // a later id-bearing line must not re-arm implicit-fork adoption
            if (session._resumeSpawn && session.sockName) {
              try { writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), sawFirstId: true }, { durable: true }); } catch {}
            }
          }
          if (typeof msg.session_id === 'string' && msg.session_id && !session._nobody   // (row B-8656: one that is nobody for a moment is no window before its first id)
              && (!session.backendSessionId || ((session._forkRequested || implicitFork) && session.backendSessionId !== msg.session_id))) {
            if (implicitFork) { try { require('../file-checkpoint-chains.js').forkTookRun(session); } catch { } }   // row B-437e U1b (r6294 (1)): this run was not the parent's — its note for this start is made «off» (the parent's files chain ends here)
            let idWas = null, idVerdict = null;   // row B-9bf6: the change's old id and noteIdChange's verdict, for the call after the adoption
            if (session.backendSessionId) {
              const prev = session.forkedFrom || [];
              if (!prev.includes(session.backendSessionId)) prev.push(session.backendSessionId);
              session.forkedFrom = prev;
              // row B-98ea unit 3 M3 + N1 (主开发 r11278): an implicit fork is a COPY of this same conversation (its id kept as copied from); a
              // fork the person ASKED for is not — and it is a resume spawn whose first id differs too (implicitFork is true for it), so the
              // request's OWN fact decides, read here before the adoption clears it below
              idWas = session.backendSessionId; idVerdict = require('../../copied-from.js').noteIdChange(session, session.backendSessionId, { forkRequested: !!session._forkRequested });
            }
            session.backendSessionId = msg.session_id;
            session.claudeSessionId = msg.session_id;
            session._forkRequested = false; // adopt once, then stop watching
            if (idVerdict) require('../../copied-from.js').idAdopted(session, idWas, msg.session_id, idVerdict);   // row B-9bf6 r11365 K2: after the adoption
            if (session.sockName) {
              writeSessionMeta(session.sockName, {
                ...(readSessionMeta(session.sockName) || {}), // preserve keys not re-listed (agentToken/taskId/accountId)
                name: session.name,
                cwd: session.cwd,
                backend: session.backend,
                backendSessionId: session.backendSessionId,
                claudeSessionId: session.claudeSessionId,
                sourceKind: session.sourceKind || null,
                agentKind: session.agentKind || 'primary',
                agentRole: session.agentRole || '',
                agentNickname: session.agentNickname || '',
                parentThreadId: session.parentThreadId || null,
                forkedFrom: session.forkedFrom || null,
                copiedFrom: session.copiedFrom || null,   // row B-98ea unit 3 M3: the ids this conversation was COPIED from (src/copied-from.js)
                // the flag is DONE — re-listed, never left to the spread: a
                // stale `true` came back from a restart as a pending fork whose
                // OWN id then claimed nothing (src/claude-lock-capture.js)
                forkRequested: false,
                permissionMode: session._permissionMode || null,
                modeSaid: session._modeSaid || undefined,
                effort: session._effort || null,
                createdAt: session.createdAt,
                webuiSessionId: id,
                mode: session.mode,
              }, { durable: true, whole: true });   // r3141: a whole record from the live conversation (restates a torn one)
            }
            idTaken = true;
          }
          // row B-8656: A CHAT GOES ON WITH ANOTHER CONVERSATION (a clear, a plan accepted with a fresh start): its window holds that one from this very line on (src/server/window-standing.js said). What only `wentOnIn` knows below is a program that never says the line
          if (msg.type === 'conversation_reset' || (!msg.parent_tool_use_id && !msg.isSidechain && ((msg.type === 'system' && msg.subtype === 'init') || msg.type === 'assistant'))) { try { require('../window-standing.js').current().said(id, session, msg, { late: !!recordIsLate?.(session, msg) }); } catch (e) { console.warn(`[stream] ${id}: which conversation its chat goes on with was not taken up (${(e && e.code) || 'an error'})`); } }
          if (idTaken || wentOnIn(session) !== ranOn) {   // …or (row B-8c35) its program went on in another conversation (a /clear, say): the list tells it now
            broadcastActiveSessions();
          }
          if (session._cliSaidId && (session._wentOn || session._cliSaidId !== session.backendSessionId) && !recordIsLate?.(session, msg)) { try { require('../conversation-ops.js').savedWentOn(session); } catch { } }   // row B-560b: a /clear: the new conversation runs as the one before it was saved to
          // B-9a2e part 2: an id report — the line names the id this session writes into (adopted just above, or the same): the
          // sends made before the first one follow it (a vetoed different id reports nothing)
          if (typeof msg.session_id === 'string' && msg.session_id && msg.session_id === session.backendSessionId) require('../sent-record.js').adoptFor(session);

          // Billing identity TRUTH: the init record's apiKeySource is the
          // CLI's own statement of what auth it resolved — 'none'=subscription
          // OAuth, '/login managed key'=console login (API billing),
          // 'ANTHROPIC_API_KEY'=env key. Overrides the spawn-time guess.
          if (msg.type === 'system' && msg.subtype === 'init' && typeof msg.apiKeySource === 'string') {
            if (session._apiKeySource !== msg.apiKeySource) {
              session._apiKeySource = msg.apiKeySource;
              if (session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), apiKeySource: msg.apiKeySource });
              broadcastActiveSessions();
            }
          }

          // THE WORKTREE THE CLI ITSELF ANNOUNCED (owner ruling 9) — and it is
          // the ARBITER IN BOTH DIRECTIONS, not just a path harvester.
          //
          // A `--worktree` spawn chdir's into <repo>/.claude/worktrees/<name>
          // (2.1.257: `pCn(repo,name) = join(repo,'.claude','worktrees',name)`,
          // `setup_worktree_ms` + `worktree_chdir:` run in SETUP, before the
          // session stream exists), so the init record's `cwd` is that
          // directory — a TYPED record, never a path we compose from a naming
          // rule we would then have to keep in sync with the CLI (and which a
          // WorktreeCreate hook can put anywhere at all).
          //
          // The SAME record also settles the opposite case, which is the one
          // that would otherwise make the badge lie:
          //   · the CLI's own 'worktree-gone' path — "the worktree … no longer
          //     exists; continuing in the current directory without worktree
          //     isolation. The worktree binding has been cleared." (2.1.257
          //     verbatim) — the conversation KEEPS our `worktree:true` intent
          //     while the process is plainly not isolated;
          //   · a resume that carries the saved tick for a conversation the
          //     CLI never bound to a worktree (a resume can only RE-ENTER a
          //     recorded worktree, never create one — `--worktree` is emitted
          //     on new/fork only, see worktreeSpawnArgs).
          // In both, the CLI reports the very directory we launched it in.
          //
          // BUT "same cwd" IS NOT ITSELF THE ANSWER (round-4 verifier). It is a
          // NEGATIVE inference, and a plain RESUME of a worktree conversation
          // satisfies it: the resume launches in the DISCOVERY cwd, which for
          // such a conversation IS the worktree — the CLI wrote its transcript
          // from in there, so the JSONL's own `cwd` (session-store) and the
          // project-dir encoding both name the worktree (measured: a
          // `claude --worktree` run in /tmp/vs-wtrepo-probe produced
          // ~/.claude/projects/-tmp-vs-wtrepo-probe--claude-worktrees-probe9).
          // So EVERY resumed worktree session announced the directory it was
          // launched in and had its live fact retired: badge gone, meta
          // stripped, `worktree:false` broadcast, Session Properties saying
          // "not isolated in this run" — about a run that is genuinely
          // isolated, and permanently, because boot-restore reads the meta.
          //
          // The positive question is "is the announced directory a LINKED git
          // worktree?", which git answers by itself: inside one, `--git-dir`
          // (<common>/worktrees/<name>) and `--git-common-dir` (<common>)
          // differ; in a plain checkout they are the same. So:
          //   announced !== launched            ⇒ isolated (no probe, the CLI
          //                                       moved: the fast path)
          //   announced === launched, linked    ⇒ isolated, path = announced
          //   announced === launched, not linked⇒ retire the fact
          //   the probe cannot ANSWER           ⇒ touch NOTHING (the same
          //                                       tri-state rule the ws-create
          //                                       worktree preflight follows)
          // Trailing slashes are cosmetic; nothing else is normalized, because
          // a path we massaged is no longer the record the CLI gave us.
          if (msg.type === 'system' && msg.subtype === 'init' && session._worktree && typeof msg.cwd === 'string' && msg.cwd) {
            const trim = (p) => String(p || '').replace(/\/+$/, '');
            const announced = trim(msg.cwd);
            const launched = trim(session.cwd);
            // ONE application point for both the sync and the probed verdict.
            const applyWorktreeVerdict = (isolated) => {
              const nextPath = isolated ? announced : null;
              if (!(isolated ? session._worktreePath !== nextPath : (session._worktreePath || session._worktree))) return;
              session._worktreePath = nextPath;
              if (!isolated) session._worktree = false;   // the LIVE fact only; the user's saved pick is theirs to change
              if (session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), worktree: isolated || undefined, worktreePath: nextPath || undefined });
              broadcastToSession(session, id, { type: 'worktree-path', sessionId: id, worktree: isolated, worktreePath: nextPath });
              broadcastActiveSessions();
            };
            if (announced && launched && announced !== launched) {
              applyWorktreeVerdict(true);
            } else if (announced && launched && wtProbedDir !== announced) {
              wtProbedDir = announced;                    // once per attach per directory (a re-attach storm must not spawn a probe per frame)
              probeLinkedWorktree(session, announced).then((linked) => {
                if (!activeSessions.has(id) || !session._worktree) return;  // the run ended, or the fact is already retired
                if (linked === null) {
                  console.warn(`[session] worktree: could not tell whether ${announced} is a linked git worktree — leaving the session's worktree fact untouched`);
                  global.__vsEvent?.('worktree-probe-unknown', session.host ? 'host' : 'local');
                  return;                                 // a probe that cannot answer never retires a fact
                }
                applyWorktreeVerdict(linked);
              }).catch(() => { });
            }
          }

          // 主开发 r18634 (row B-74ae): A REWIND TOOK MESSAGES BACK, and with them what the prompt hook had added to them (the Task Groups, their changes); what the start's hook added stands. Which of the two a text was the marks do
          // not say, so nothing counts as told from here on and the next prompt tells it all, once: two in a row cost one telling. A refused one took nothing. Saved here, as behind a compaction of Codex (codex-events.js, with its reasons)
          const gone = compactionSaid && compactionSaid.of(msg);
          if (gone && SEEN.compacted(session, gone.id, gone.at)) {
            untell(session);
            if (session.sockName && typeof patchSessionMeta === 'function') Promise.resolve(patchSessionMeta(session.sockName, { seenMarks: SEEN.marksOf(session) }, { owner: id })).catch(() => { });
          }

          // get_usage control-response (vsu- ids are OURS): payload nests at
          // response.response (live-verified 2026-08-09); resolve the ⟳
          // probe's promise + persist. Other control_responses untouched.
          if (msg.type === 'control_response' && String(msg.response?.request_id || '').startsWith('vsu-')) {
            const pend = _vsuPending.get(msg.response.request_id);
            if (pend) {
              _vsuPending.delete(msg.response.request_id);
              clearTimeout(pend.timer);
              let parsed = null;
              try { parsed = ClaudeCodeAdapter.parseGetUsageResponse(msg.response.response); } catch {}
              pend.raw = msg.response.response; // the verbatim reply, for the raw probe log (2.369.109)
              pend.resolve(parsed);
            }
          }
          if (msg.type === 'control_response') { try { require('../name-ask.js').current()?.answered(session, msg.response); } catch (e) { console.warn('[name] the answer was not taken:', (e && (e.code || e.name)) || 'an error'); } }   // what it calls a new chat, asked of it once (row B-333c)
          // Served-model truth for the lock re-pin (assistant records carry
          // the model that actually answered; '<synthetic>' rows excluded).
          // MAIN THREAD ONLY (review-caught): subagents/sidechains run their
          // own models — without the guard a haiku subagent both spuriously
          // triggered repins AND masked a real main-thread reroute when it
          // answered last.
          // lane auto-resume-bulk: the turn's last TYPED error — the CLI's `error` enum on a main-thread assistant record
          // (synthetic ones included: a 529 / overloaded_error ends the turn as `error: "overloaded"`). The turn end's stop
          // verdict reads it (src/stopped-by.js); a later record without one clears it; a backlog's is not this turn's.
          if (msg.type === 'assistant' && !msg.parent_tool_use_id && !msg.isSidechain && (!recordIsLate?.(session, msg) || meanwhile.has(session))) {   // (…but one of the lines that nobody heard, read in their order: it is its own turn's, whose end clears it)
            try { const tb = Array.isArray(msg.message?.content) ? msg.message.content.find((b) => b && b.type === 'text') : null; noteTurnError?.(session, typeof msg.error === 'string' ? msg.error : null, tb && typeof tb.text === 'string' ? tb.text : null); } catch { }
            try { for (const b of (Array.isArray(msg.message?.content) ? msg.message.content : [])) if (b && b.type === 'tool_use' && b.name === 'Workflow' && typeof b.id === 'string') session._wfToolIds = [...(session._wfToolIds || []), b.id].slice(-16); } catch { }   // B-3437: whose results are a Workflow launch ack
          }
          // STEP 3 record REGISTRATION (first-writer-wins, parse-primary):
          // the parse marks every record it processes; the DEVICE feed runs
          // the side-effect families only for records the parse has NOT yet
          // seen (relay lag, wrapper reconnect windows, a dead relay). The
          // parse keeps full authority when healthy — the device stream
          // fills its gaps and beats its latency, never double-fires. Every
          // family is idempotent by design regardless (stdout re-emits the
          // same msg.id up to 3×), so the gate is belt, not the only guard.
          // lane conversation-facts: the answer is kept — the observations step only on a record this parse saw FIRST (round two, must 4)
          const firstSeen = sbSeenFirst(session, msg);
          if (msg.type === 'assistant' && !msg.parent_tool_use_id && !msg.isSidechain
              && msg.message?.model && !String(msg.message.model).startsWith('<')) {
            // main-thread work ⇒ not limit-blocked ⇒ stale armed waits drop
            // (readings-based disarm misses accounts that emit no events)
            try { noteSessionProduced?.(session, msg); } catch { }
            // lane auto-resume-bulk: this conversation's CURRENT context size (the status bar's own formula) — what a cold
            // resume re-reads; the bulk resume's cost estimate prefers it to the ledger's last request (the walk lags)
            try { const u = msg.message.usage; const n = u ? (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) : 0; if (n > 0 && !recordIsLate?.(session, msg)) session._lastContext = { tokens: n, model: msg.message.model ? String(msg.message.model) : null, at: Date.now() }; } catch { }
            // THE FACT BEFORE ITS READERS (2026-09-13 r4, the round-3 verifier).
            // The incident's FIRST announcement is a `fallback` CONTENT BLOCK on
            // the very record the substitute answered, and the loop that stamps
            // it is ~90 lines BELOW — so every reader in between (the retirement
            // rule inside `noteServedModel`, `servedDefinesModel` under the latch)
            // was asking a question this record had already answered and nobody
            // had written down. `rerouteAnnouncedBy` is the engine's own rule
            // (main-thread only, never re-spelled); the later stamps stay where
            // they are as belts for the shapes this rung cannot see, and cost
            // nothing — restating a standing reroute is a no-op that does not
            // even move `at`.
            const announced = rerouteAnnouncedBy(msg);
            if (announced) noteModelFallback(session, announced.from, announced.to);
            // through the engine's granular consumer, which also retires a
            // standing fallback stamp when something else answers (2026-09-13)
            noteServedModel(session, msg.message.model, msg, 'parse');
            // r16017 (a): a third party's model is not learned: the learned list is offered on the plain sign-in, which may not serve it
            try { if (!servedByThirdParty(session)) noteModelSeen(session._servedModel); } catch { }
            // Latch a target-less lock (locked before any model was known —
            // restored sessions, pre-first-reply locks): first main-thread
            // served model becomes the target, else repin no-ops forever.
            //
            // …BUT NEVER A MODEL THE CLASSIFIER SUBSTITUTED (2026-09-13 r3-r2,
            // the round-3 verifier — reproduced on the real engine + real pool
            // + real credential symlinks + THIS consumer before it was
            // changed). `_lockedModel` stopped being a repin detail the moment
            // `sessionModelFor` put the LOCK at the top of its ladder: a latch
            // that adopts the reroute target makes the SUBSTITUTE the session's
            // stated model, `projectionFamilyFor` answers its family, the Fable
            // cap that is the binding constraint is dropped, and the pool moves
            // the conversation onto a member whose Fable is 100 % spent — the
            // incident verbatim, and a REGRESSION against r2 (same fixture,
            // same fake pty: r2 keeps the conversation on `personal`; with the
            // latch ungated it moved to Member F, announced "its opus quota was
            // at 66%", and `quotaVerdictFor` — the site that authorises an
            // unattended continue — called that member usable). It also defeats
            // the r3 stamp, which exists to make a RESTORED session right: the
            // latch fires on the first record after the restore and writes the
            // substitute to session-meta, where it is permanent.
            //
            // The question is the engine's own (`servedDefinesModel`: is the
            // model that answered this session's model, or the classifier's
            // substitute?) and is ASKED here, never re-spelled — it is asked
            // AFTER `noteServedModel` above on purpose, so a record served by
            // anything else has already retired the stamp and may latch.
            // A refused latch leaves the target as it already is (null): the
            // repin no-ops, which is exactly what it did with the substitute
            // latched anyway (`modelsMatch(served, locked)` ⇒ no repin), so
            // nothing is lost but the wrong placement.
            //
            // …AND `!announced` IS A SECOND, INDEPENDENT REFUSAL (r4): a record
            // that ANNOUNCES a reroute is never a record whose served model may
            // become a lock target, whatever any stamp says. The r4 ordering fix
            // above already makes `servedDefinesModel` answer correctly for this
            // record, so today either clause alone refuses it — that is the
            // point, and each has its own control in the suite. Keeping both is
            // not decoration: the ordering is a property of THIS function's
            // statement order (one refactor away), while this clause is a
            // property of the RECORD.
            if (session._modelLocked && !session._lockedModel && !announced && servedDefinesModel(session)) {
              session._lockedModel = session._servedModel;
              try { if (session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), lockedModel: session._lockedModel }); } catch {}
              try { broadcastToSession(session, id, lockFrame(session, id)); } catch {} // the latched target, told to every client (F1)
              // …and to a bar that holds the server's facts, in the facts' own frame (round 9 (c): a lock frame carries no numbers, so such a
              // bar keeps the newer facts it has — the engine told them for this very record BEFORE the latch, with no target)
              try { require('../model-ask.js').broadcastFacts(session, id, broadcastToSession); } catch { }
            }
          }
          // CLI error-class telemetry (2.207.0, names/enums only — no
          // content): usage-limit sightings and silent model fallbacks are
          // exactly what tonight's incidents needed frequency data for.
          // LIVE odometer feed (event-driven estimation): note every usage-
          // carrying record — main thread AND subagent sidechains — the
          // moment it streams (before the transcript flush, long before the
          // ledger scan), then kick a throttled pool re-evaluation. This is
          // what makes burst burns visible between scan ticks (exhaustion #2:
          // half the Fable bucket evaporated inside one polling interval).
          // Bug B (2.297.0, offline-bias audit): a HOST-LOGIN remote session
          // has no local billing identity — resolveUsageKey fell through to
          // '__global__', crediting the LOCAL machine login's live odometer
          // with another machine's spend (then the harvest landed the real
          // event and the estimate visibly dropped back — spend that
          // un-counts itself). Host-login sessions skip the ring; the
          // harvest is their one ledger path. Account-billed remote
          // sessions keep riding it (their identity is real and global).
          try { noteModelRequest?.(session, msg); } catch { } // the conversation's LAST MODEL REQUEST (lane cache-warmth-tiles) — the engine's ONE writer, the device feed's twin calls it too
          try { noteCompacted?.(session, msg); } catch { } // a compaction's END resets the cache fact until the next request (lane cache-warmth-compact) — the ONE writer, the device feed's twin calls it too
          if (msg.type === 'assistant' && msg.message?.usage && (msg.requestId || msg.message?.id)
              && !(session.host && !session._accountId) && !recordIsLate?.(session, msg)) { // a backlog's spend is the ledger scan's to book, by time — never the live odometer's (lane-hot-switch)
            try {
              const u = msg.message.usage; const cc = u.cache_creation || {};
              const acctKey = liveCostKeyFor?.(session);   // B-87fd's remainder (主开发 r12929 (a)): the member the request went out on, by the record — never the link at pricing
              if (acctKey != null) {   // r12937: a key of nothing notes nothing — it leaves BEFORE any cost is computed, never booked as the machine's own
              const whole = (u.input_tokens || 0) + (cc.ephemeral_5m_input_tokens || 0) + (cc.ephemeral_1h_input_tokens || 0) + (u.cache_read_input_tokens || 0); // the long-context rule is the request's, not a part's
              const usd = usageHistory._cost({ acct: acctKey === '__global__' ? null : acctKey, model: ledgerModelOf(msg.message), i: u.input_tokens || 0, o: u.output_tokens || 0, cw5: cc.ephemeral_5m_input_tokens || 0, cw1: cc.ephemeral_1h_input_tokens || 0, cr: u.cache_read_input_tokens || 0 });
              const cwUsd = usageHistory._cost({ acct: acctKey === '__global__' ? null : acctKey, model: ledgerModelOf(msg.message), i: 0, o: 0, cw5: cc.ephemeral_5m_input_tokens || 0, cw1: cc.ephemeral_1h_input_tokens || 0, cr: 0 }, whole);
              const crUsd = usageHistory._cost({ acct: acctKey === '__global__' ? null : acctKey, model: ledgerModelOf(msg.message), i: 0, o: 0, cw5: 0, cw1: 0, cr: u.cache_read_input_tokens || 0 }, whole);
              usageEstimator.noteLive({ rid: msg.requestId || msg.message.id, accountId: acctKey, model: ledgerModelOf(msg.message), usd, cwUsd, crUsd });
              }
              kickPoolEval();
            } catch { }
          }
          // CLI-native quota push (B-e5c9): emitted when rate limit info
          // changes, riding real API responses — zero extra calls; covers
          // chat sessions the statusline never could, local AND remote.
          if (msg.type === 'rate_limit_event') recordRateLimitEvent(session, msg);
          if (msg.type === 'assistant' && Array.isArray(msg.message?.content)) {
            for (const b of msg.message.content) {
              if (b?.type === 'text' && typeof b.text === 'string' && /You've (?:reached|hit) your .{0,40} limit/.test(b.text)) {
                global.__vsEvent?.('cli-usage-limit');
                markLimitBanner(session, b.text, msg); // passive cache mark (2.260.0); the wall SIGNAL rides noteWallSignal inside it (2.369.0); `msg` = its record, judged live-or-late (lane-hot-switch)
              } else if (b?.type === 'fallback') {
                global.__vsEvent?.('cli-model-fallback', `${b.from?.model || '?'}->${b.to?.model || '?'}`);
                // main thread only — a SUBAGENT's fallback must not interrupt
                // the parent turn (same guard class as the served-model capture)
                if (!msg.parent_tool_use_id && !msg.isSidechain) {
                  // THE FACT FIRST, then the belt: the reroute is what stops
                  // `sessionModelFor` from reading the substituted model as
                  // this session's own (2026-09-13 pool storm), and it must be
                  // recorded whether or not `claude.disableModelFallback` is on.
                  noteModelFallback(session, b.from?.model, b.to?.model);
                  maybeStopOnFallback(session, id, b.from?.model, b.to?.model);
                }
              }
            }
          }
          // Reactive belt for the CLIENT-lane reroute (system record). The
          // native switchModelsOnFlag=false prevents both lanes for sessions
          // spawned/flipped after the toggle — this belt covers sessions
          // that predate it (their CLI still has fallback armed).
          if (msg.type === 'system' && msg.subtype === 'model_refusal_fallback') {
            // MAIN THREAD ONLY for the model FACT (2026-09-13): a sidechain's
            // reroute says nothing about what the main thread is requesting.
            // The existing belt keeps its historical reach (it interrupts the
            // turn, which is a per-session UX decision, not a billing one).
            if (!msg.parent_tool_use_id && !msg.isSidechain) {
              noteModelFallback(session, msg.originalModel || msg.original_model, msg.fallbackModel || msg.fallback_model);
            }
            maybeStopOnFallback(session, id,
              msg.originalModel || msg.original_model, msg.fallbackModel || msg.fallback_model);
          }

          // Permission-mode TRUTH (2.195.0): 2.1.215 emits a fresh init on
          // EVERY user message carrying the CURRENT effective mode — adopt
          // it so attach/chatStatus/resume never serve the spawn-time value
          // (the old stale _permissionMode is what made a successful
          // mid-session switch look reverted after a restart/reattach).
          // the model the CLI says it runs (round 9): what a conversation that asks for nothing is held to (src/server/model-ask.js)
          if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id && typeof msg.model === 'string' && msg.model) { try { require('../model-ask.js').noteCliModel(session, msg.model, { readSessionMeta, writeSessionMeta }); } catch { } }   // told AFTER the record (below)
          // …and ({status: null, permissionMode}) the moment it LEAVES «plan» by itself (r15159: a turn that ends on an allowed plan has no
          // init after it — the next run would start in «plan» again). Its bare word on ENTERING «plan» is not taken (r15210): an agent that
          // plans inside a turn is still on the mode the run was set to — a run on bypassPermissions goes on having its asks answered at the
          // door (its ExitPlanMode too), and a restart in that window starts in that mode; an init that says «plan» is taken, as before.
          // 主开发 r15793: a bare word is the run's mode where A PERSON'S ACT stands behind it, the allowed plan or an accepted card that carried the
          // switch to THAT mode (`_modeAccepted`, src/server/helper-asks.js); any other word of the CLI's own is not. The saved pick stays: the switch is the run's alone.
          // Both notes carry when the person answered (r15807): a mode pressed BEFORE that and confirmed after it is the older act and takes neither away. So an
          // accepted switch is spent by the word that names it, no other; an allowed plan by the first word that is not the echo of a press on its way (`pressedNow`)
          // …but WHAT THE HUB DOES FOR THE AGENT follows that word (主开发 r16881): kept from the main chain's «plan» until its next word that names another mode, its next init, or a press it confirms
          const ownPlan = msg.type === 'system' && !msg.parent_tool_use_id && !msg.isSidechain && (msg.subtype === 'init' || (msg.subtype === 'status' && typeof msg.permissionMode === 'string' && !!msg.permissionMode))
            && saysPlan(session, msg.subtype === 'status' && msg.permissionMode === 'plan' && session._permissionMode !== 'plan' && session._modeAccepted?.mode !== 'plan');
          if (msg.type === 'system' && (msg.subtype === 'init' || (msg.subtype === 'status' && (session._permissionMode === 'plan' || session._modeAccepted?.mode === msg.permissionMode || (session._planAllowed && msg.permissionMode !== 'plan')))) && !msg.parent_tool_use_id && !msg.isSidechain && typeof msg.permissionMode === 'string' && msg.permissionMode
              && session._permissionMode !== msg.permissionMode) {
            // 主开发 r15027 / r17747: a PLAN the person approved (r15159: only then — the allow of that ask in this run, src/server/helper-asks.js; the CLI
            // leaving «plan» on its own keeps the strict side) is over, and one that stands beside the saved mode is taken away; no other mode
            // the CLI moves to by itself is anybody's pick (conversation-ops planEnds). An accepted mode card is a word about this run alone
            const OPS = require('../conversation-ops.js'), inPlan = session._permissionMode === 'plan', card = session._modeAccepted?.mode === msg.permissionMode ? session._modeAccepted : null, yes = Number(session._planAllowed || (card && card.at)) || 0;
            try { if (msg.permissionMode === 'plan') OPS.planBegan(session); else if (inPlan || yes) OPS.planEnds(session, msg.permissionMode, { t: yes, card: !inPlan || !session._planAllowed }); } catch { }   // (a yes to a plan that the agent went into by itself, and that this hub never took for the run's mode, is a word about this run, as a card is. The next message's init may come before the CLI's answer to the person's switch, below)
            saysWhose(session, id, msg.permissionMode, card);
            if (card) session._modeAccepted = null;
            if (msg.permissionMode === 'plan') session._planAllowed = false;   // in «plan» again: an older allow is not of this one
            const left = session._permissionMode; session._permissionMode = msg.permissionMode; if (left) sayModeMoved(id, msg.permissionMode);
            // round 3 (smaller 3): DURABLE — re-derived only while the CLI runs; a kill in the window resumed the conversation
            // in the OLD mode (a person who had left plan mode found it again)
            const kept = session.sockName ? writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), permissionMode: msg.permissionMode, beforePlan: session._beforePlan || undefined, modeSaid: session._modeSaid || undefined }, { durable: true }) : true;
            // 主开发 r15788: an init's mode reaches the pages behind its record (below), the bare word was said to none — every badge said «plan» over an agent
            // that edits, until the next turn. So the pages hear the yes of a confirmed press, after the disk
            if (msg.subtype === 'status') { const now = msg.permissionMode; Promise.resolve(kept).then((ok) => { if (session._permissionMode === now) broadcastToSession(session, id, { type: 'permission-mode-ack', sessionId: id, ok: true, mode: now, ...notSaved(ok) }); }, () => { }); }   // (still the run's mode: an init waits for no disk, and an older yes never follows it on a page)
          } else if (ownPlan && session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), modeSaid: session._modeSaid || undefined }, { durable: true });
          // …the word just taken, or one that EQUALS the hub's copy (r15824: the agent planned by itself, the program is back where the run was): kept, the allow
          // would stand behind any later word of the turn. «plan» over «plan» is no word of leaving it
          if (msg.type === 'system' && msg.subtype === 'status' && session._planAllowed && msg.permissionMode !== 'plan' && msg.permissionMode === session._permissionMode && !msg.parent_tool_use_id && !msg.isSidechain && !pressedNow(session, msg.permissionMode)) session._planAllowed = false;
          if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id) session._planAllowed = false;   // r15159: an allow is spent by the next message, whether or not the mode moved
          if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id) session._modeAccepted = null;   // …and an accepted switch: the init says the mode itself
          if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id && session._modeOwed) MODES.owes(session, id, { over: true });   // …so what a start of the hub kept of them is over too (src/server/mode-notes.js)

          // set_permission_mode verdict (2.195.0): the CLI REFUSES a
          // mid-session switch to bypassPermissions unless the session was
          // launched bypass-capable — a clean error control_response we
          // used to swallow (the optimistic badge then flipped back on the
          // next init and the user read the whole feature as broken).
          // Success → adopt + persist; either way tell the session's
          // clients so the UI can confirm, revert, or offer the
          // restart-with-mode path.
          if (msg.type === 'control_response' && session._pendingModeReqs?.has(msg.response?.request_id)) {
            const pend = session._pendingModeReqs.get(msg.response.request_id);
            for (const rid of [...session._pendingModeReqs.keys()]) { session._pendingModeReqs.delete(rid); if (rid === msg.response.request_id) break; }   // B-54e3 (主开发 r15349 (4)): the program answers in the order it read — a press before this one that it never answered never arrived, and holds the auto-allow off no more
            const ok = msg.response?.subtype === 'success'; MODES.owes(session, id);
            let persisted = Promise.resolve(true);
            if (ok) {
              if (!(session._planAllowed >= pend.ts)) session._planAllowed = false;   // a mode the person pressed SINCE is the newer act; one pressed before that answer is not (r15807)
              if (!(session._modeAccepted?.at >= pend.ts)) session._modeAccepted = null;
              try { require('../conversation-ops.js').modePressed(session, pend); } catch { }   // 主开发 r15027: a mode a person set, confirmed by the CLI, is the conversation's (src/stated-picks.js)
              MODES.byPress(session, id, pend);
              session._permissionMode = pend.mode; saysPlan(session, false);   // a person's act: the agent's own word is over
              sayModeMoved(id, pend.mode);
              if (session.sockName) persisted = Promise.resolve(writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), permissionMode: pend.mode, beforePlan: session._beforePlan || undefined, modeSaid: session._modeSaid || undefined }, { durable: true }));   // round 2 (law B): the ack after the disk
            }
            if (!ok) global.__vsEvent?.('perm-mode-refused', pend.mode);
            persisted.then((pok) => { if (!ok || session._permissionMode === pend.mode) broadcastToSession(session, id, {   // (a yes only while that is still the run's mode, as the word's above: what moved it on told the pages; a refusal is always said)
              type: 'permission-mode-ack', sessionId: id, ok, mode: pend.mode, by: pend.by,
              error: ok ? null : String(msg.response?.error || 'permission mode change refused'),
            ...notSaved(pok),
            }); }, () => { });
          }

          // lane artifacts-model: Write / Edit → the conversation's deliverable rows + their cards (the registry asks the
          // session's descriptor hook; the device feed's claudeSideEffects makes the SAME call — the row moves once per call id)
          // lane artifacts-handover: + the user record that ENDS a Task / workflow agent (its sidechain's writes are this conversation's)
          if (msg.type === 'assistant' || msg.type === 'user') { try { require('../artifact-registry.js').observe(session, msg); } catch (e) { console.warn('[claude] artifacts consumer failed:', e.message); } }
          // a SUB-AGENT's prompt or tool result sends its next request on the credential the CLI reads now: its instant names the
          // request the next reading answers (lane readings-attribution-2) — the device feed's claudeSideEffects makes the SAME call
          if (sendsSubRequest(msg) && !recordIsLate?.(session, msg)) noteSubRequestSent(session, Date.now());
          if (sendsSubRequest(msg)) requestHeard(session, msg, { sub: true });   // (…one of the lines that nobody heard: at its own time)
          // TodoWrite / TaskCreate / TaskUpdate → the session's live TODO
          // summary (board pill). TaskCreate's id arrives in the RESULT.
          const how = msg.parent_tool_use_id || msg.isSidechain ? { helper: true } : undefined;   // row B-5e94: a helper's list is no news of this chat's
          if (msg.type === 'assistant' && Array.isArray(msg.message?.content)) {
            for (const b of msg.message.content) {
              if (b?.type !== 'tool_use') continue;
              if (b.name === 'TodoWrite' && Array.isArray(b.input?.todos)) updateSessionTodos(session, b.input.todos, how);
              else if (b.name === 'TaskCreate') (session._pendingTaskCreates ||= new Map()).set(b.id, b.input || {});
              else if (b.name === 'TaskUpdate' && b.input?.taskId) applyTaskToolUpdate(session, b.input, how);
            }
          }

          // SendUserFile → a private link in THIS instance (owner ruling 8(c)).
          // The tool is the CLI's first-class "hand the user a file" channel;
          // publishing it here means the chat card can carry a link the user
          // can open, share with a colleague, or keep after the session dies —
          // which is exactly what published pages already are.
          // LOCAL sessions only: the paths are on the machine the CLI runs on,
          // and a remote session's files are not ours to read (the card still
          // renders, it simply carries no link — an honest absence, not a
          // guess). Paths resolve against the directory the CLI ITSELF is in
          // (`_worktreePath` for a --worktree session, else the session cwd) —
          // the tool's own describe says "absolute or relative to cwd".
          if (msg.type === 'assistant' && Array.isArray(msg.message?.content)) fileRoadOf(session).judged++;   // THE FILE ROAD's SEAM: looked at, before the host check
          if (msg.type === 'assistant' && Array.isArray(msg.message?.content) && !session.host) {
            for (const b of msg.message.content) {
              if (b?.type !== 'tool_use' || userChannelKind(b.name) !== 'file') continue;
              publishUserFiles(session, id, b, { broadcastToSession });
            }
          }
          if (msg.type === 'user' && Array.isArray(msg.message?.content) && session._pendingTaskCreates?.size) {
            for (const b of msg.message.content) {
              if (b?.type !== 'tool_result' || !session._pendingTaskCreates.has(b.tool_use_id)) continue;
              const inp = session._pendingTaskCreates.get(b.tool_use_id);
              session._pendingTaskCreates.delete(b.tool_use_id);
              const txt = typeof b.content === 'string' ? b.content : (Array.isArray(b.content) ? b.content.map((c) => c?.text || '').join(' ') : '');
              const m = /Task #(\d+) created/.exec(txt);
              if (m) {
                (session._taskList ||= new Map()).set(m[1], { content: inp.subject || '', activeForm: inp.activeForm, status: 'pending' });
                emitTaskListTodos(session, how);
              }
            }
          }

          // TOOL-GRANULAR RUN SET (§2.5, caps `inProgressTools`). The CLI's own
          // describe: "Emitted when tool execution adds/removes tool_use ids
          // from the mid-execution set (after permission grant, before
          // result). Surfaces use this to show which tools are running."
          // Card-less by design — it would drive the tool cards' spinner, not
          // the transcript, so it is consumed HERE and never normalized (the
          // normalizer has no case for it; a rebuild replays it into a no-op,
          // which is correct: a run set is live-only by nature).
          //
          // DORMANT ON 2.1.257 — THE RECORD DOES NOT REACH US (round-4
          // verifier, reproduced on the WIRE). The CLI routes it into a HOST
          // CALLBACK and returns without re-yielding it:
          //   `if(e.type==="set_in_progress_tool_use_ids"){
          //      n.onInProgressToolUseIDs?.(e.op); return }`   (offset 186333979)
          // and the "add" side never even enters that dispatcher — it is handed
          // straight to a callback at tool dispatch
          // (`U({type:"set_in_progress_tool_use_ids",op:{action:"add",ids:[n]}})`,
          // offset 184806515). Only the SUBAGENT pipeline reads one, and only
          // 'remove' (offset 191771649); the forked-skill pipeline `continue`s
          // past it entirely (192802652).
          // MEASURED, not inferred: a probe in chat-wrapper.js's exact spawn
          // shape (--output-format stream-json --input-format stream-json
          // --verbose --permission-prompt-tool stdio, piped) ran three parallel
          // Reads plus three Bashes → 6 tool_use + 6 tool_result records and
          // ZERO of these, while `system/session_state_changed` running/idle
          // DID arrive on the same stdout (the positive control that the reader
          // works). 24 production buffers: 212 tool_use blocks, 0 of these.
          // So `caps.inProgressTools` is FALSE and no surface claims the dot.
          // The branch stays because the day the CLI forwards the record this
          // is the whole feature — scripts/test-stdout-registry.mjs's wire leg
          // re-measures it on every run and goes RED (with the instruction to
          // flip the cap) the moment one arrives.
          if (msg.type === 'set_in_progress_tool_use_ids' && msg.op && Array.isArray(msg.op.ids)) {
            const set = (session._inProgressTools ||= new Set());
            const ids = msg.op.ids.filter((x) => typeof x === 'string' && x).slice(0, 200);
            if (msg.op.action === 'add') for (const t of ids) set.add(t);
            else if (msg.op.action === 'remove') for (const t of ids) set.delete(t);
            else { global.__vsEvent?.('cli-unknown-inprogress-action', String(msg.op.action).slice(0, 40)); }
            broadcastToSession(session, id, { type: 'tools-in-progress', sessionId: id, ids: [...set] });
            continue;
          }
          // Track turn lifecycle: streaming state + activity label (broadcast to clients)
          {
            let newLabel = null;
            // AUTHORITATIVE TURN STATE (§2.5/§3.5). Once THIS session has shown
            // us one `system/session_state_changed`, the harness's own words
            // own `_isStreaming` and the derived writes below stand down. The
            // flag is per SESSION and starts false: an old CLI, or one spawned
            // before src/adapters/claude-code.js started setting
            // CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS, simply never sets it and
            // keeps today's result/compact_boundary/user inference forever —
            // degradation is the default path, not an error path.
            const authoritative = session._turnStateSeen === true;
            if (msg.type === 'result' || (msg.type === 'system' && msg.subtype === 'compact_boundary')) {
              if (!authoritative) { session._isStreaming = false; session._turnTold = true; }
              noteTurnFlight(session, Date.now()); // the turn's in-flight instant follows the flags (lane cache-warmth-tiles r3)
              session._fallbackStopFired = false; // one auto-stop per turn (claude.disableModelFallback belt)
              retireCompaction(session, id); // says so if one was in flight (§2.11) — and it is the ONLY writer of the cleared kind
              newLabel = '';
            } else if (msg.type === 'system' && msg.subtype === 'session_state_changed' && isTurnState(msg.state)) {
              // The CLI's own turn state. describe: "'idle' fires after
              // heldBackResult flushes and the bg-agent do-while exits —
              // authoritative turn-over signal". That is strictly LATER than
              // our `result` guess, which is why a background agent still
              // working after the result used to look finished. What each state
              // MEANS is the PURE turnStateEffect — the same function the attach
              // reconciliation reads, so the live view and a re-attach can never
              // disagree about a session's turn.
              const st = msg.state;
              // `hasLabel` = "something is already on the spinner line, so a
              // bare `running` must not stomp it". It is SOUND only because
              // turnStateEffect never writes a line that goes stale (round 8):
              // the only lines it can put there are '' and 'thinking...', so
              // whatever is on the line when a `running` arrives is still true.
              const eff = turnStateEffect(st, { hasLabel: !!session._streamingLabel });
              const first = !session._turnStateSeen;
              session._turnStateSeen = true;
              const changed = session._turnState !== st;
              session._turnState = st;
              session._isStreaming = eff.streaming;
              session._lastSendLocal = false; // B-ba09 r1282 (2): a state word answers every send before it — no stop is owed past it
              (changed && st === 'running' ? noteRequestSent : noteTurnFlight)(session, Date.now()); // a NEW 'running' (an answer after a pause) sends a request; a pause or idle clears it (lane cache-warmth-tiles r4)
              if (changed && st === 'running') requestHeard(session, msg);
              if (!eff.streaming) { session._fallbackStopFired = false; retireCompaction(session, id); }
              // THE FIRST STOP (2026-09-22): under this authority the `result`
              // boundary still reads 'running', so a pool move deferred to this
              // conversation's first stop (warm-soft-defer) is made HERE, on the
              // harness's own turn-over word — the pool re-decides every idle
              // stop, owed or not (a `result` inside the 10 s eval gate recorded
              // nothing to owe — verifier LOW-2).
              if (changed && st === 'idle') { try { noteTurnStopped?.(session); } catch { } }
              if (eff.label !== null) newLabel = eff.label;
              // Only on a CHANGE (the CLI can restate the same state) — and NOT
              // through broadcastActiveSessions: the session-card payload
              // carries no turn state at all, so re-broadcasting the whole list
              // here would be a cost with no reader (and a comment claiming a
              // chip that does not exist).
              if (changed || first) broadcastToSession(session, id, { type: 'turn-state', sessionId: id, state: st, authoritative: true });
            } else if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id && authoritative
              && (session._turnState === 'running' || session._turnState === 'requires_action') && !session._streamingLabel) {
              // A TURN THE CLI STARTS BY ITSELF (lane claude-steer-inject r4): a frame it held past a turn's end runs as a turn
              // of its own — after the result, with NO state word between (the CLI never left 'running') and no user record on
              // stdout, so the result's cleared line stayed clear until the model's first record (the composer showed no turn
              // and no Stop for the whole of it). Its init, said while the CLI's last word is 'running', IS the turn's start —
              // the same predicate data/bin/chat-wrapper.js's turn gate opens on.
              newLabel = 'thinking...';
            } else if (msg.type === 'user' && !msg.parent_tool_use_id && !msg.isSidechain) {
              // Local-command echoes (e.g. "<local-command-stdout>Set model
              // to ...") are user records with NO turn behind them — treating
              // them as a turn start left the chat stuck on "thinking..."
              // forever after a model switch.
              const uText = typeof msg.message?.content === 'string'
                ? msg.message.content
                : (Array.isArray(msg.message?.content) ? msg.message.content.map(b => b.text || '').join('') : '');
              // A5 (review): "Set model to X (resolved-full-id)" echo is the
              // CLI's authoritative resolution — upgrade a BARE-ALIAS lock
              // target to the full id (alias targets false-match intra-family
              // reroutes via the startsWith rule, e.g. 'opus' vs 'opus-4-8',
              // and the repin never fires).
              if (session._modelLocked && session._lockedModel && !/\d/.test(session._lockedModel)) {
                // The ONE echo parser (src/model-echo.js): the resolved id in
                // parentheses, the plain spelling and the backticked one (CLI ≥2.1.257) alike.
                const echo = parseSetModelEcho(uText, { envelope: 'required' });
                if (echo && echo.id && modelsMatch(session._lockedModel, echo.id)) {
                  session._lockedModel = echo.id;
                  try { if (session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), lockedModel: echo.id }); } catch {}
                  try { broadcastToSession(session, id, lockFrame(session, id)); } catch {} // the upgraded target, told to every client (F1)
                }
              }
              // …and the same LIVE record is the CLI's report of the set_model it answers (rounds 14–15): the oldest pick this hub sent that
              // it names, else the lock's repin — a backlog's echo is no report, and no drawn record ever comes through here
              try { const MA = require('../model-ask.js'); if (MA.noteEcho(session, parseSetModelEcho(uText, { envelope: 'required' }), { readSessionMeta, writeSessionMeta }, { late: !!recordIsLate?.(session, msg) })) MA.broadcastFacts(session, id, broadcastToSession); } catch { }
              // 主开发 r15029: …and it confirms a `/model` the person TYPED (src/server/user-input.js keeps the word): a hand change, saved as typed
              // — never under a lock (the lock holds), never for an echo that names another model
              if (session._typedModel && !recordIsLate?.(session, msg)) { try { const ST = require('../../stated-picks.js'), typed = session._typedModel; if (ST.echoNames(typed, parseSetModelEcho(uText, { envelope: 'required' }))) { session._typedModel = null; if (!session._modelLocked) require('../conversation-ops.js').handPick(session, { model: typed.word }, { typed: true, by: typed.by || null }); } } catch { } }
              if (sendsRequest(msg)) {
                if (!authoritative) { session._isStreaming = true; session._turnTold = true; }
                (recordIsLate?.(session, msg) ? noteTurnFlight : noteRequestSent)(session, Date.now()); // the prompt's echo or a TOOL RESULT: a request goes out NOW — a backlog's record proves nothing about now (lane cache-warmth-tiles r4 — the device feed's twin)
                requestHeard(session, msg);   // row B-5418: …but one of the lines that nobody heard: at its own time, and its account is asked of that instant
                newLabel = 'thinking...';
              }
            } else if (msg.type === 'assistant' && !msg.parent_tool_use_id && !msg.isSidechain) {
              const blocks = msg.message?.content;
              if (Array.isArray(blocks)) {
                const last = blocks[blocks.length - 1];
                if (last?.type === 'thinking') newLabel = 'thinking...';
                else if (last?.type === 'text') newLabel = 'responding';
                else if (last?.type === 'tool_use') newLabel = `running ${last.name || 'tool'}`;
              }
            } else if (msg.type === 'system' && msg.subtype === 'api_retry') {
              // Anthropic API erroring + CLI auto-retrying (up to 10× with
              // backoff — minutes of apparent freeze). Silently dropped, the
              // user sees a bare spinner and files "everything is stuck"
              // (real fleet incident: API 500 burst read as a product hang).
              // Say what's actually happening in the spinner text.
              const attempt = msg.attempt || '?', max = msg.max_retries || 10;
              const why = msg.error_status ? `HTTP ${msg.error_status}` : (msg.error && msg.error !== 'unknown' ? msg.error : 'connection error');
              newLabel = `API retrying (${attempt}/${max}, ${why})…`;
              // AUTH-class failure (2.335.0): a pooled session must route
              // AROUND a banned/expired member, not retry into it forever
              try { notePoolAuthFailure?.(session, id, { status: msg.error_status, message: msg.error, attempt: msg.attempt }); } catch { }
            } else if (msg.type === 'system' && msg.subtype === 'status') {
              // ── THE COMPACTION LANE THAT IS ACTUALLY ON OUR WIRE (§2.11) ──
              // A REAL compaction, captured verbatim in a production buffer
              // (data/session-buffers/sess-5-*.buf, an AUTO compaction with
              // pre_tokens 997587 → post_tokens 11159, duration_ms 174751):
              //   system/status      {status:"compacting"}
              //   system/hook_started/hook_response  SessionStart:compact
              //   system/status      {status:null, compact_result:"success"}
              //   system/compact_boundary {compact_metadata:{trigger:"auto",…}}
              // …and ZERO `compact_progress` records. That is a controlled A/B
              // inside ONE producer: the manual-compact function emits the two
              // twins one line apart, `onCompactEvent?.({type:"compact_progress",
              // …})` (185190125) and `onCompactEvent?.({type:"sdk_status",
              // status:"compacting"})` right after — and only the second one
              // reaches us, because the host's onCompactEvent CONSUMES the
              // first (`case"compact_progress":P.main.applyCompactProgress(
              // x.event);return`, 201341255 — a TUI spinner store) while the
              // second is forwarded through `HRt` (198800990) to the SDK sink
              // as this record (`Oe.type==="sdk_status"` ⇒ `{type:"system",
              // subtype:"status",status,compact_result?,compact_error?}`,
              // 190037796).
              // The whole channel carries exactly two values — 15 `sdk_status`
              // emitters in 2.1.257, all of them "compacting" or null — plus a
              // "requesting" that the forwarder itself filters out
              // (`function wJt(e){return e!=="requesting"&&k5()}`, 198800730).
              // So this branch, NOT compact_progress, is §2.11 in production.
              // It also covers AUTO compaction — the case the user never typed
              // /compact for, which the ws-handler send-site label can never
              // see (it is the only compaction most long sessions ever hit).
              // Card-less, exactly like api_retry above.
              const st = msg.status;
              const cres = typeof msg.compact_result === 'string' ? msg.compact_result : null;
              const cerr = msg.compact_error ? String(msg.compact_error).slice(0, 200) : null;
              const compacting = session._streamingKind === 'compacting';
              if (st === 'compacting') {
                session._streamingKind = 'compacting';
                newLabel = 'Compacting the conversation…';
                broadcastToSession(session, id, { type: 'compact-progress', sessionId: id, event: 'compact_start', hookType: null, hint: null, result: null, error: null });
              } else if ((st === null || st === undefined) && (cres || cerr || compacting)
                         // A bare `status:null` is ALSO the permission-mode echo
                         // (`_r(p,P)` = {status:null,permissionMode,…}, 199038328).
                         // One of those mid-compaction must not be read as "the
                         // compaction finished" — an outcome field, or the
                         // absence of permissionMode, is what makes it ours.
                         && !(msg.permissionMode !== undefined && !cres && !cerr)) {
                // Through the ONE writer, with the CLI's own outcome — the only
                // exit that has one. Unlike `retireCompaction` this announces
                // even when we never saw the `compacting` start (the branch's
                // own condition already required an outcome field): losing the
                // CLI's verdict there would be worse than an extra frame.
                endCompaction(session, id, { result: cres || (cerr ? 'error' : null), error: cerr });
                newLabel = 'thinking...';
              }
              // Any other status value (or a permission-mode echo outside a
              // compaction) changes NOTHING — we never invent a stage.
            } else if (msg.type === 'system' && msg.subtype === 'hook_started' && session._streamingKind === 'compacting') {
              // The ONE intermediate stage this lane really has: the same
              // production capture shows `SessionStart:compact` hooks running
              // between the two status records. Gated on an IN-FLIGHT
              // compaction — hook_started fires for every hook in every normal
              // turn (13 of 24 production buffers), and outside a compaction it
              // is none of this branch's business.
              const hn = String(msg.hook_name || msg.hook_event || '').slice(0, 60);
              newLabel = hn ? `Compacting: running ${hn} hooks…` : 'Compacting the conversation…';
              broadcastToSession(session, id, { type: 'compact-progress', sessionId: id, event: 'hooks_start', hookType: hn || null, hint: null, result: null, error: null });
            } else if (msg.type === 'compact_progress' && msg.event && typeof msg.event === 'object') {
              // COMPACTION PROGRESS, the DECLARED lane (§2.11) — kept for
              // SHAPE PARITY, not because it has ever arrived.
              //
              // NO VIBESPACE-SPAWNED CLI HAS EVER EMITTED ONE OF THESE: 24
              // production buffers contain 0 (including the file with a real
              // 2.9-minute auto-compaction, which produced the system/status
              // pair above instead), and the host callback that swallows it is
              // named in the branch above. The branch stays because it costs
              // nothing and the record is declared in the CLI's own schema — if
              // a later version starts forwarding it, this is already the
              // richer lane (hooks phase + the CLI's own hint text). It is NOT
              // what §2.11 runs on today.
              //
              // TWO SPELLINGS, and the schema is NOT the one on the wire.
              // The 2.1.257 zod declaration (offset 179096059) says
              //   hooks_start  {hook_type: pre_compact|post_compact|session_start}
              //   compact_start{hint_text?: string|null}
              //   compact_end
              // but every EMITTER in the same binary builds the camelCase
              // object — `{type:"compact_progress",event:{type:"hooks_start",
              // hookType:"pre_compact"}}` (183979983), `{type:"compact_start",
              // hintText:F}` (183980713), and 185190125/185193937/185195701/
              // 185198872/185209427/192261073 — which `onCompactEvent:(k)=>
              // r.enqueue(k)` (182861070) forwards VERBATIM to stdout. The
              // CLI's own consumer reads camelCase too (189086200:
              // `t.hookType==="pre_compact"`, `u(!0,t.hintText??null)`), and
              // `grep -aob 'hint_text:'` finds exactly ONE hit in the whole
              // binary: the schema literal. Reading only the schema spelling
              // meant "running hook hooks…" and a null hint on every real
              // compaction, which is §2.11's entire point.
              // Read BOTH at this one point (schema shape first — if a later
              // CLI ever makes the emitters match their own declaration, that
              // is the spelling to prefer), and never downstream: the
              // broadcast below publishes ONE normalized shape.
              const ev = msg.event;
              const hookT = ev.hook_type ?? ev.hookType;
              const hintT = ev.hint_text ?? ev.hintText;
              // This lane publishes its own frame for EVERY event type a few
              // lines below, so the end goes through the one writer with the
              // announcement suppressed (see endCompaction's `announce`).
              if (ev.type === 'compact_end') endCompaction(session, id, { announce: false });
              else session._streamingKind = 'compacting';
              if (ev.type === 'hooks_start') newLabel = `Compacting: running ${String(hookT || 'hook').replace(/_/g, ' ')} hooks…`;
              else if (ev.type === 'compact_start') {
                const hint = hintT ? String(hintT).slice(0, 160) : '';
                newLabel = hint ? `Compacting: ${hint}` : 'Compacting the conversation…';
              } else if (ev.type === 'compact_end') newLabel = 'thinking...';
              // The card-less record still has to reach the client that draws
              // the guidance card — it is the ONLY way the card knows a real
              // progress lane exists (the fallback text stops being shown).
              broadcastToSession(session, id, {
                type: 'compact-progress', sessionId: id, event: ev.type || '',
                hookType: hookT || null, hint: hintT ? String(hintT).slice(0, 160) : null,
                // ONE frame shape for both lanes: the declared record carries no
                // outcome, and the client must never have to know which lane it
                // came from (that is how a second consumer gets written).
                result: null, error: null,
              });
            }
            // B-ba09 (B): the CLI's ANSWER THAT IS NO TURN (a typed command's num_turns-0 result, a <local-command-stdout> reply) ends
            // the send that raised the flag — never a late record (the late rule above). The pool's stop only when the person's last
            // send was itself a local command (r1282: no prompt waits behind it — the twin's blink forces nothing)
            if (!recordIsLate?.(session, msg) && sendEndsAtLocalReply(session, msg)) {
              session._isStreaming = false; noteTurnFlight(session, Date.now()); newLabel = '';
              if (stopsAtLocalReply(session)) { try { noteTurnStopped?.(session); } catch { } }
              session._lastSendLocal = false;
            }
            // what comes in the MIDDLE of a text (a message that was handed over, a tool's result) leaves the text its word: the next letters would take it back at once
            if (!(writes && msg.type === 'user' && newLabel === 'thinking...' && session._streamingLabel === 'responding')) sayLabel(newLabel);
            if (msg.type === 'assistant' && !msg.parent_tool_use_id) writes = false;
          }

          // Track goal state from CLI /goal command (goal_status attachment).
          // Attachments are JSONL-only in current CLI versions — keep the
          // stdout handler in case that changes, but the authoritative sync
          // happens via checkClaudeGoalStatus after each result.
          if (msg.type === 'attachment' && msg.attachment?.type === 'goal_status') {
            const a = msg.attachment;
            const prevGoal = session._goal;
            if (a.durationMs) session._goalElapsed = a.durationMs;
            if (a.tokens) session._goalTokensUsed = a.tokens;
            if (a.met) {
              if (prevGoal) session._prevGoal = prevGoal;
              session._goal = null;
              session._goalStatus = 'complete';
            } else if (a.condition) {
              session._goal = a.condition;
              session._goalStatus = 'active';
            }
            if (session._goal !== prevGoal) {
              broadcastToSession(session, id, { type: 'goal-updated', sessionId: id, goal: session._goal || null, goalStatus: session._goalStatus, goalElapsed: session._goalElapsed || 0,
                statusMsg: a.met ? (a.sentinel ? 'Goal cleared' : `Goal met: ${a.condition}`) : (a.sentinel ? `Goal set: ${a.condition}` : null) });
            }
          }

          // After each turn, tail the JSONL for goal_status (native goal sync).
          // Immediate check + one delayed re-check (the Stop hook may write
          // the attachment slightly after the result reaches stdout).
          // TURN BOUNDARY (2.369.0 wall machine): classifies walled/normal,
          // runs the per-turn pool eval, arms/disarms — one owner.
          if (msg.type === 'command_lifecycle' && msg.state === 'started' && typeof msg.command_uuid === 'string' && msg.command_uuid && !session.host) peerCommandCard(msg.command_uuid);
          // B-d868: who started the turn — every record the parse sees feeds the ONE opener (the device stream feeds it the rest)
          openerFed = true; try { TO.noteTurnOpener(session, msg, 'parse'); } catch { }
          // B-02a3 (the third read): an INTERRUPTED turn's result (the real 2.1.312: terminal_reason aborted_tools / aborted_streaming) opens
          // the Stop window whoever stopped it — the hub's own Stop, or a person's terminal writing the interrupt straight to the wrapper
          if (msg.type === 'result' && typeof msg.terminal_reason === 'string' && msg.terminal_reason.startsWith('aborted') && !session._stopAskedAt) session._stopAskedAt = Date.now();
          // B-02a3: a Stop settles at the CLI's idle (the wrapper's window closes on the same word)
          if (msg.type === 'system' && msg.subtype === 'session_state_changed' && msg.state === 'idle' && session._stopAskedAt) {
            session._stopAskedAt = 0;
            // B-69a7: the Stop SETTLED — ONE read of what this turn's command tool left running (src/server/left-behind-door.js), said once
            // (B-a134: not of a turn whose message never reached the CLI: it ran no command)
            if (msg.webui_unsent !== true) require('../left-behind-door.js').afterStop(session, id, { broadcastToSession, hosts }).catch(() => { });
          }
          // B-02a3: the wrapper's word on a group hand-over's frame — the only frame written with no message id, so its record names none
          if (msg.type === 'input_handover' && Array.isArray(msg.msg_ids) && !msg.msg_ids.length && typeof msg.state === 'string' && session._groupHandover && typeof session._groupHandover.said === 'function') { try { session._groupHandover.said(msg.state); } catch { } }
          if (msg.type === 'result') { try { require('../model-ask.js').noteRefusal(session, msg, { readSessionMeta, writeSessionMeta }); } catch { } }   // the API's 404 naming the ask: the pressing page says it once (round 15: it writes nothing a person set)
          // B-e243 (lane lg-providers, 主开发 r12733; r12808 F4; r12869 F6): the vendor REFUSED a model this conversation asked for — said ONCE
          // in the journal by its codes and the machine's id, never the vendor's words: session-brain's ONE consumer (the device feed calls it
          // too, through claudeSideEffects, only where sbSeenFirst says it is first). ONCE BY TWO GUARDS: the consumer says no backlog's record
          // (recordIsLate, a record's clock), and the parse hands it a record ONLY WHERE THE PARSE SAW IT FIRST (firstSeen — a second delivery
          // of the same record, the device feed's ahead, is not said again; noteConvFacts' guard below)
          if (firstSeen && msg.type === 'result' && msg.is_error === true) { try { brainRef?.noteModelRefusal?.(session, id, msg); } catch (e) { console.warn('[claude] model-refusal consumer failed:', e.message); } }   // an ERROR result only: the one shape the reader can mark (a turn's plain end is handed to nothing — test-peer-command-card)
          if (msg.type === 'result') { try { noteTurnEnd?.(session, msg); } catch { } }
          if (msg.type === 'result') { try { require('../card-lines.js').turnEnded(session); } catch { } }   // E7 step three (主开发 r10702 (a)): the turn's cards learn their file lines — in a transcript worker, fire-and-forget; the device feed's twin: session-brain claudeSideEffects
          // THE LIVE LOGIN WALL (lane signin-card-real-screen, real 2.1.308): the CLI no longer DIES not-logged-in —
          // it answers each turn with a synthetic «Not logged in · Please run /login» record and waits, so the death
          // classifier (classifyCliDeath, untouched) never ran and the chat never showed the card. The PURE table
          // row names the record; the chat shows the sign-in card (or, Codex / remote, the terminal road).
          if (msg.type === 'assistant') { const wall = liveWallOf(msg); if (wall) { try { broadcastToSession(session, id, { type: 'signin-wall', sessionId: id, reason: wall.reason, detail: wall.detail }); } catch { } } }
          // error results carry ban/credit/oauth text the retry path never
          // sees (the CLI gives up without a final api_retry record)
          if (msg.type === 'result' && msg.is_error) { try { notePoolAuthFailure?.(session, id, { message: String(msg.result || msg.error || '') }); } catch { } }
          // design-unknown-records (2026-09-21): the four chrome/attention consumers
          // live in session-brain (ONE implementation, fed by this parse AND the
          // device stream through claudeSideEffects). brainRef is the lazy proxy —
          // PROPERTY-accessed, never called (the 2026-09-07 mk() lesson).
          if (msg.type === 'system' && msg.subtype === 'notification') { try { brainRef?.noteHarnessNotification?.(session, id, msg); } catch (e) { console.warn('[claude] notification consumer failed:', e.message); } }
          if (msg.type === 'system' && msg.subtype === 'api_error') { try { brainRef?.noteApiErrorAuth?.(session, id, msg); } catch (e) { console.warn('[claude] api_error consumer failed:', e.message); } } // forward-compat: declared on the stream union, observed only in transcripts (the live twin is api_retry above)
          if (msg.type === 'system' && msg.subtype === 'vcs_state_changed') { try { brainRef?.noteVcsState?.(session, id, msg); } catch (e) { console.warn('[claude] vcs consumer failed:', e.message); } }
          if (msg.type === 'system' && msg.subtype === 'code_change_published') { try { brainRef?.notePublishedChange?.(session, id, msg); } catch (e) { console.warn('[claude] code-change consumer failed:', e.message); } }
          if (msg.type === 'system' && msg.subtype === 'session_title_changed') { try { brainRef?.noteSessionTitle?.(session, id, msg); } catch (e) { console.warn('[claude] session-title consumer failed:', e.message); } } // lane session-title-record: the CLI's own title → cliTitle
          if (firstSeen) try { brainRef?.noteConvFacts?.(session, msg); } catch (e) { console.warn('[claude] conversation-facts consumer failed:', e.message); } // lane conversation-facts: the observations (session-brain, fed by the device stream too)
          if (msg.type === 'system' && msg.subtype === 'session_writes_lost') { try { brainRef?.noteWritesLost?.(session, id, msg); } catch (e) { console.warn('[claude] writes-lost consumer failed:', e.message); } } // lane cli-2-1-319-records r2
          // Event-driven remote ledger harvest (owner question "为什么15分钟
          // 不实时"): a remote session's turn just ENDED — its usage now
          // exists in the remote transcript, so harvest promptly (60s/host
          // floor) instead of waiting out the idle 15-min cadence. The pool
          // control loop never depended on this (it eats the relayed stdout
          // live via noteLive); this closes the LEDGER/billing-popup lag.
          if (msg.type === 'result' && session.host) {
            try {
              hosts?.harvestUsage(session.host, { minIntervalMs: 60 * 1000, scannerPath: USAGE_SCANNER_PATH, ledger: usageHistory }) // lane ledger-dedup-law F2: it ingests, then commits the hub's cursor
                .catch(() => { });
            } catch { }
          }
          if (msg.type === 'result') maybeRepinLockedModel(session);
          if (msg.type === 'result' && session._typedModel && !recordIsLate?.(session, msg)) session._typedModel = require('../../stated-picks.js').typedAtTurnEnd(session._typedModel);   // 主开发 r15159: a typed `/model` is answered in its own turn, or not at all
          if (msg.type === 'result' && session._goal) {
            checkClaudeGoalStatus(session, id);
            setTimeout(() => { try { if (activeSessions.has(id)) checkClaudeGoalStatus(session, id); } catch (e) { console.warn(`[stream] the goal check threw (${e && e.message}) — caught`); } }, 2000);   // 主开发 2026-11-19 (3): no timer of the parser ends the process
          }

          // PERSIST THE TASK RECORDS (2.369.140, inc-muc2fmtt-5jat "还是上面的俩workflow都没展示细节"):
          // task_started / task_progress / task_notification exist only on the live
          // stream — the transcript never carries them and the wrapper's stdout ring
          // (a few hundred KB) drops them within minutes of a big tool output — so a
          // server restart rebuilt every Workflow card WITHOUT its phases/agents and the
          // CLI's next task_progress (throttled; none while an agent runs quietly) was
          // the first chance to see them again. The latest record per task lives in
          // the server's own session-meta (`taskRecords`, never the wrapper's sidecar)
          // and rebuildHistory replays it silently after the transcript + ring.
          const persistTaskRecords = () => {
            clearTimeout(session._taskRecordsTimer);
            session._taskRecordsTimer = setTimeout(() => { try { if (session.sockName) writeSessionMeta(session.sockName, { ...(readSessionMeta(session.sockName) || {}), taskRecords: session._taskRecords || {} }); } catch { } }, 1500);
          };
          // A HELPER THAT WAITS FOR ITS OWN HELPERS (row B-939e): its marked notification is kept only while it waits, for a wrapper too old to keep
          // the wait in its facts (a rebuild asks those last). A start of the same call leaves none; any other end takes its place
          const wait = helperWaitOf(msg), waitedCalls = [];
          for (const [call, cur] of Object.entries(wait && !wait.waits && session._taskRecords || {})) {
            if (!cur || !helperWaits(cur.notification) || String(cur.notification.task_id) !== wait.task) continue;
            if (wait.status === 'running' && (!wait.call || wait.call === call)) delete cur.notification;
            else { cur.notification = { ...cur.notification, waiting_on_agents: false, status: wait.status === 'running' ? 'completed' : wait.status }; waitedCalls.push(call); }
            cur.at = Date.now();
            persistTaskRecords();
          }
          if (msg.type === 'system' && msg.tool_use_id && (msg.subtype === 'task_started' || msg.subtype === 'task_progress' || msg.subtype === 'task_notification')) {
            try {
              const recs = session._taskRecords || (session._taskRecords = {});
              const cur = recs[msg.tool_use_id] || (recs[msg.tool_use_id] = {});
              if (msg.subtype === 'task_started') { cur.started = msg; delete cur.notification; }   // it runs again under this call: the end of its run before is no end of this one
              else if (msg.subtype === 'task_progress') {
                // the tree is INTERMITTENT (heartbeats omit it) — keep the last one seen
                const prevTree = cur.progress && cur.progress.workflow_progress;
                cur.progress = (msg.workflow_progress || !prevTree) ? msg : { ...msg, workflow_progress: prevTree };
              } else cur.notification = msg;
              cur.at = Date.now();
              // bound: keep the 40 most recent tasks (a helper that waits is none of them: its row goes with its wait)
              const ids = Object.keys(recs).filter((k) => !helperWaits(recs[k].notification));
              if (ids.length > 40) for (const k of ids.sort((a, b) => (recs[a].at || 0) - (recs[b].at || 0)).slice(0, ids.length - 40)) delete recs[k];
              persistTaskRecords();
            } catch { }
          }
          // Track subagent lifecycle: start/stop JSONL watchers
          if (msg.type === 'system' && msg.subtype === 'task_started' && msg.task_type === 'local_agent' && msg.task_id && msg.tool_use_id) {
            startSubagentWatcher(msg.tool_use_id, msg.task_id);
          }
          // Completed agents are served from DISK on attach (sub-agent-*),
          // so the live buffers are dead weight once done — a long session
          // driving dozens of agents retained every subagent message twice
          // (raw buffer + normalizer), unbounded (audit round-2). Grace
          // period lets an already-open live viewer finish rendering.
          const gcSubagent = (tuid) => setTimeout(() => {
            if (!activeSessions.has(id)) return;
            session.subagentBuffers?.delete?.(tuid);
            session.subagentEmittedUuids?.delete?.(tuid);
            session._subNormalizers?.delete?.(tuid);
            session._helperRearm?.delete?.(tuid);   // H3: a re-armed helper's count and its trim go with its buffers
            watchedMarks.get(session)?.delete(tuid);   // B-54e3 unit 2: so does a watched helper's mark
          }, 60000);
          if (msg.type === 'system' && msg.subtype === 'task_notification' && msg.tool_use_id && !(wait && wait.waits)) {   // a helper that only waits goes on writing its log (B-939e)
            stopSubagentWatcher(msg.tool_use_id);
            gcSubagent(msg.tool_use_id);
          }
          for (const call of waitedCalls) if (call !== msg.tool_use_id && session.subagentWatchers?.has(call)) { stopSubagentWatcher(call); gcSubagent(call); }   // «killed» can be all that a stop of it sends
          // The CURRENT harness signals a background agent's completion with
          // the <task-notification> WAKEUP user record instead (2.233.0
          // discovery) — without this the fs.watch handle + double-buffered
          // transcript lingered until the 10-min idle sweep.
          // Workflow launch ack → arm the usage tailer (file-level "wrapper"
          // for in-process workflow agents — see armWorkflowUsageWatcher).
          if (msg.type === 'user' && Array.isArray(msg.message?.content)) {
            try {
              for (const b of msg.message.content) {
                if (b?.type !== 'tool_result') continue;
                const txt = typeof b.content === 'string' ? b.content
                  : Array.isArray(b.content) ? b.content.map((x) => x?.text || '').join('\n') : '';
                const wm = /Run ID: (wf_[\w-]+)/.exec(txt);
                if (wm) armWorkflowUsageWatcher(session, id, wm[1]);
                if (!msg.parent_tool_use_id && !msg.isSidechain && b.tool_use_id && session._wfToolIds && session._wfToolIds.includes(b.tool_use_id)) { try { require('../auto-resume-workflow.js').noteLaunchAck(session, txt); } catch { } }   // B-3437: the Workflow TOOL's own result — THIS conversation's run
              }
            } catch { }
          }
          if (msg.type === 'user' && (msg.origin?.kind === 'task-notification' || /^\s*<task-notification>/.test(typeof msg.message?.content === 'string' ? msg.message.content : ''))) {
            const notifText = typeof msg.message?.content === 'string' ? msg.message.content : '';
            const { call, status } = noticeOf(notifText);
            if (status && call && session.subagentWatchers?.has(call)) {   // with no status the helper goes on (one resumed, one that works again), and its log with it
              stopSubagentWatcher(call);
              gcSubagent(call);
            }
            // Limit banners CARRIED BY workflow/agent failure text (real
            // 2026-08-09 incident: 9 workflow agents died on "You've hit
            // your session limit" — the phrase lives only in the task-
            // notification blob, never as a main-stream assistant banner,
            // so the pool switch waited for full exhaustion).
            const lb = /You've (?:reached|hit) your .{0,40}? ?limit/i.exec(notifText.slice(0, 16384));
            if (lb) { global.__vsEvent?.('cli-usage-limit'); markLimitBanner(session, lb[0], msg); }
          }
          // Inactivity sweep (audit round-3): an agent whose turn was
          // interrupted / whose CLI died NEVER emits task_notification — its
          // fs.watch handle + double-buffered transcript lived for the
          // session's whole (weeks-long) life. At each turn end, tear down
          // watchers idle >10min; genuinely running background agents keep
          // writing JSONL so their lastActivity stays fresh.
          if (msg.type === 'result' && session.subagentWatchers?.size) {
            const now = Date.now();
            for (const [tuid, entry] of [...session.subagentWatchers]) {
              if (now - (entry.lastActivity || 0) > 10 * 60 * 1000) {
                stopSubagentWatcher(tuid);
                gcSubagent(tuid);
              }
            }
          }

          // TOOL PROGRESS ≠ SUBAGENT (2.227.7, real report "为什么一个 Bash
          // 卡片里出现了 messages"): newer CLIs stream
          // {type:'tool_progress', tool_use_id, tool_name, parent_tool_use_id,
          // elapsed_time_seconds, heartbeat} for a long-running tool — and it
          // carries parent_tool_use_id, the SAME field subagent messages use.
          // The type-blind branch below then buffered them as subagent
          // messages, spun a sub-normalizer per Bash call, and painted the
          // agent-style "N messages · View Log" line on a Bash card. Route
          // them to their own channel (the elapsed seconds are genuinely
          // useful on a pending card) and never into the subagent path.
          browserHelpers.observe(session, msg); // MULTIVIEW §4: a Task opening (parent line) / a helper's `new-child` Bash call (sidechain) — never throws
          if (msg.type === 'tool_progress') {
            broadcastToSession(session, id, {
              type: 'tool-progress', sessionId: id,
              parentToolUseId: msg.parent_tool_use_id || null,
              toolName: msg.tool_name || null,
              elapsedSeconds: msg.elapsed_time_seconds ?? null,
              heartbeat: !!msg.heartbeat,
            });
          } else if ((msg.parent_tool_use_id || msg.isSidechain) && !CONTROL_RECORD_TYPES.has(msg.type)) {
            // (a CONTROL record a future CLI stamps with parent_tool_use_id — lane S1
            // verify r2, M2 — falls through to feedLive: the parent's normalizer hangs
            // the ask on the helper's card and the gate routes it to the helper's own
            // view; routed here alone, the parent chat went silent again)
            const ptuid = msg.parent_tool_use_id;
            let rqS = null;   // H3: a RE-ARMED helper's records on this road too: the same bound, the same running total, no eager view
            if (ptuid) {
              // Mark uuid as emitted (for dedup with JSONL watcher)
              if (toldUuid(msg.uuid)) {   // (a placeholder uuid names no record: never asked, never marked)
                if (!session.subagentEmittedUuids.has(ptuid)) session.subagentEmittedUuids.set(ptuid, new Set());
                const told = session.subagentEmittedUuids.get(ptuid);
                if (told.has(msg.uuid)) continue;   // the JSONL watcher told this record first: it is told ONCE (the dedupe both ways)
                told.add(msg.uuid);
              }
              // Buffer
              if (!session.subagentBuffers.has(ptuid)) session.subagentBuffers.set(ptuid, []);
              session.subagentBuffers.get(ptuid).push(msg);
              noteAhead(session, ptuid, msg.uuid);   // r13944 (a): told before the helper's file holds it
              rqS = keepRearmed(session, ptuid, line.length, msg.uuid);
              noteHelperResults(session, msg); // verify r3 (see the watcher's twin above)
            }
            // Broadcast to parent (for tool card status) + normalize for subagent viewers
            broadcastToSession(session, id, { type: 'subagent-message', sessionId: id, parentToolUseId: ptuid, message: msg, ...totalOf(rqS) });
            if (ptuid) {
              if (!session._subNormalizers) session._subNormalizers = new Map();
              if (!session._subNormalizers.has(ptuid)) {
                if (rqS) continue;   // H3: a RE-ARMED helper's view is built only when a viewer opens it (its earlier part read from disk there)
                const subMM = new MessageManager(`sub-${ptuid}`);
                subMM.onOp((op) => broadcastToSession(session, id, { type: 'msg', sessionId: `sub-${ptuid}`, ...op }));
                session._subNormalizers.set(ptuid, subMM);
                session._subNormalizers.get(ptuid).processLive(msg);
                seedHelperView(session, ptuid, subMM); // lane S1 (see the watcher's twin above)
              } else session._subNormalizers.get(ptuid).processLive(msg);
            }
            continue;
          }
          // lane bypass-no-prompts: a can_use_tool under bypassPermissions is answered HERE, before any card forms
          // (src/server/bypass-auto-allow.js — the mode read per ask, the switch, the quiet line + the audit row)
          if (bypassAutoAllow.door(session, id, msg, { feedLive })) continue;
          // Feed into MessageManager (emits normalized msg ops to all clients)
          // — through the rebuild gate, never processLive directly (2.369.16)
          feedLive(session, msg);
          // a main-thread init: the facts are told AFTER its record — the client's live-init road (master's) writes the CLI's id, and the
          // server's facts, the later word, correct it (round 13: a client never ends a turn's start on an older reading).
          // 主开发 r18270: an init that says what the one before it said makes no card, so no page hears it as a record. THE MODEL it names rides the facts
          // (a page whose model is locked takes it from an init alone); THE MODE goes out as the yes of a press does, which every page lays on its badge
          // and says nothing about: a badge moved in between (a plan the program left without a word, another model tried) stands right at each turn's start
          if (msg.type === 'system' && msg.subtype === 'init' && !msg.parent_tool_use_id) {
            if (typeof msg.permissionMode === 'string' && msg.permissionMode) broadcastToSession(session, id, { type: 'permission-mode-ack', sessionId: id, ok: true, mode: msg.permissionMode });
            if (typeof msg.model === 'string' && msg.model) { try { require('../model-ask.js').broadcastFacts(session, id, broadcastToSession, { init: msg.model }); } catch { } }
          }
          if (msg.type === 'result') keepCost(session);
        } catch (e) {
          // A dropped RECORD is never silent (round 3): a line that looks like
          // JSON but does not parse, or a record whose handling threw, is
          // logged + counted; plain non-JSON noise stays raw output as before.
          // B-3336 (主开发 r794): a consumer that threw between the parse and the opener's call never costs the opener its record — handed here, once
          // (not a command_lifecycle: its opener fact waits on the transcript lookup the same skipped stretch would have started)
          if (parsedMsg && !openerFed && parsedMsg.type !== 'command_lifecycle') { try { TO.noteTurnOpener(session, parsedMsg, 'parse'); } catch { } }
          if (parsed || LOOKS_LIKE_RECORD.test(line)) noteDroppedLine(session, id, parsed ? 'cli-line-handler-error' : 'cli-unparsable-line', line, e);
          // Non-JSON line (e.g. dtach noise) — send as raw output
          broadcastToSession(session, id, { type: 'output', sessionId: id, data: line + '\n' });
        }
      }
    });
  }
  return { protocol, attach };
}
module.exports = { protocol, create, setHelperRearm };
module.exports.noteJumpRecords = noteJumpRecords;   // B-60a0 U3: the chat wrapper's jump records — the suite chains the real wrapper, this and the real ladder
module.exports.markOf = markOf;   // B-54e3 unit 2: a helper's mark, read by the suites (a watched one lives in this module's WeakMap)
