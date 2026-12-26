'use strict';
// ORCH: THE REWIND DOOR'S SERVER HALF (B-437e — docs/design-harness-features.md §3.2, tier one: the conversation).
// The page sends `{ type: 'rewind', sessionId, msgId, reqId }` for one of the person's OWN messages. This asks the PURE
// verdict and plan (src/rewind-door.js) over the conversation AS THE SERVER HOLDS IT — never the page's copy — and only
// when both say yes writes the harness's own request through its adapter (`formatRewind`). The answer comes back on the
// conversation's stream: the normalizer makes the cut in record order and emits `rewind-answer` to every page
// (src/message-manager.js); the page that pressed knows it by the request id this returns. A refusal here is said to the
// page that pressed, by name, before anything is sent — a running turn is refused, never interrupted (§3.2 red line ②).
// Gated on the harness's `checkpoints` row (src/backend-caps.js), never on a backend id.

const { capsOf } = require('../backend-caps.js');
const { rewindPlanOf, newestGoingOf, REWIND_REFUSALS, REWIND_LIFE_MS } = require('../rewind-door.js');
const { revealHidden } = require('../hidden-chars.js');              // PURE: a character that is not drawn as what it does
const { personRow, turnPreviewOf } = require('../assistant-note.js');   // PURE: who wrote a user row, and what of it a person reads
const { conversationInTurn } = require('../account-pool-auto.js'); // PURE: a turn paused on the person is still a turn
const { rewindRoad } = require('../harnesses/index.js');            // the descriptor's road (B-437e entry condition 3)
const { rewindClosed, rewindWritten } = require('./press-road.js');  // is there a bridge that takes the line now?
const { nowNamed } = require('./card-lines.js');                     // a press by either name (r17789 (7)): the id the card has now

/** The state the verdict reads, from the facts the stdout consumers own (the same facts the pool's defer reads). */
function rewindStateOf(session) {
  const s = session || {};
  return {
    live: !!s.pty,
    turnRunning: conversationInTurn({ isStreaming: s._isStreaming, turnState: s._turnState }),
    compacting: s._streamingKind === 'compacting',
    queued: Array.isArray(s._normalizer && s._normalizer._queue) ? s._normalizer._queue.length : 0,
  };
}

/** The words of a user row that a person wrote, as they read it (a card's answer as the answer, a command as typed). null: it is passed over — no person
 *  wrote it (the tree's one verdict, personRow), or it never reached the agent (src/queue-chips.js says which; while the queue holds one, no plan is
 *  drawn at all: `queued`). '': nothing can be quoted — a picture alone; one that may not have arrived; one that joined a turn and bears no send of
 *  ours, which Codex may have written itself */
const NEVER_REACHED = new Set(['queued', 'removed', 'undelivered', 'dismissed', 'resent']);
function personWords(m) {
  if (m.noticeKind || NEVER_REACHED.has(m.queueState) || !personRow(m).person) return null;
  if (m.queueState === 'unconfirmed' || (m.startsTurn === false && !m.webuiMsgId)) return '';
  const p = turnPreviewOf(m, 4000);
  return (p && p.preview) || '';
}
/** …and the line that quotes them, the agent's too: a character that turns the line round or is not drawn stands as its code, so a pasted text cannot
 *  reorder the confirm's own sentence (joiners stay: joined emoji and several scripts need them) */
const quoted = (text) => revealHidden(text, { allowJoiners: true });

/** Is the socket behind this upgrade a PERSON on this instance's own page? No bearer of any kind (an agent's vsst_, a job's
 *  jbt_, an automation key) AND the strict page verdict (src/write-origin.js — the rule `pressOf` uses): with sign-in off
 *  /ws lets any local process in, so «the owner's road» is proven here, at the handshake, never assumed. */
function personOfUpgrade(req) {
  const WO = require('../write-origin.js');
  const h = (req && req.headers) || {};
  return !WO.pressBearer(h) && WO.pageVerdict(h, WO.ownOriginOf(h, { encrypted: !!(req && req.socket && req.socket.encrypted) })).ok;
}

/** ONE REWIND AT A TIME — the request out, WHILE IT LIVES: the wrapper says it as it reaches the CLI (`rewind_out`, in its
 *  buffer, so a hub restart reads it back) and it holds until the CLI's answer; a new process is a new wrapper whose buffer
 *  starts empty. A press whose record is not read yet (or a wrapper older than the record) holds REWIND_LIFE_MS. The
 *  person's send waits on it too (src/server/user-input.js). ⇒ docs/kb-file-structure.md «rewind-door.js» */
function conversationOut(session, now = Date.now()) {
  const n = session && session._normalizer, o = session && session._rewindOut;
  const said = n && n.rewindAskedOut?.();          // the wrapper's record: it lives until its answer, across a hub restart
  if (said) return said;
  if (!o || (n && n.rewindAnswered?.(o.id))) return null;
  return now - o.at < REWIND_LIFE_MS ? o : null;   // pressed, its record not read yet (or a wrapper that says none): one life
}
// THE FILES PRESS OUT (row B-437e, the files tier — src/server/rewind-files-door.js): a `rewind_files` press is a rewind too —
// while one runs (its re-check, its press, a late answer it still waits for) this door, the confirm and the person's send
// fence see it exactly as a conversation rewind out. Held in the hub's memory only: a hub restart forgets it (said in the kb).
const FILES_OUT = new WeakMap();   // conversation → {id, at, files: true}
function setFilesOut(session, mark) { if (!session) return; if (mark) FILES_OUT.set(session, mark); else FILES_OUT.delete(session); }
// Kept by the conversation's row of the live list: every new wrapper is a new row (src/ws-create.js, src/server/boot-restore.js). A bridge opened
// again to the same one (a heal, the re-attach ladder) keeps the mark: its files press may still run. So does a program started anew under the
// same wrapper (a jump that ends the old one): there the mark ends by its own bound
function filesOutOf(session) { return (session && FILES_OUT.get(session)) || null; }
function rewindOut(session, now = Date.now()) { return filesOutOf(session) || conversationOut(session, now); }
/** why another rewind waits for the one that is out, by name: past its minute the words name the way out → null: none is out. What is this hub's
 *  own work (`put`: files being put back, and a files press until its line is written) is bounded step by step, and its end takes the mark: it is waited
 *  for, never «terminate this conversation» */
function outWhy(session, now = Date.now()) { const o = rewindOut(session, now); return !o ? null : !o.put && now - outAt(session, o) >= REWIND_LIFE_MS ? 'pending-long' : 'pending'; }

/** WHEN THE REQUEST WENT OUT, by the hub's clock: the press's own mark when it is this request; else the wrapper's stamp,
 *  never later than when the hub read it (`seenAt`). */
function outAt(session, o) {
  const own = session && session._rewindOut;
  if (own && o && own.id === o.id) return Number(own.at) || 0;
  return Math.min(Number(o && o.at) || 0, Number(o && o.seenAt) || Infinity);
}

/** THE PERSON'S FENCE (主开发 20:05Z): while a rewind is out the person's send waits — never past the stated expiry
 *  (REWIND_LIFE_MS from the press): the ms left, 0 = the send goes through. Only this fence is bounded; the hub's own mark
 *  (rewindOut) lives as long as the request. */
function rewindFenceLeft(session, now = Date.now()) {
  const o = rewindOut(session, now);
  return o ? Math.min(REWIND_LIFE_MS, Math.max(0, outAt(session, o) + REWIND_LIFE_MS - now)) : 0;
}
/** THE PERSON'S GOAL PRESS behind the same fence (主开发 r2682): a set, a clear or a resume of the conversation's goal is a frame on
 *  the CLI's input like a typed message, so while a rewind is out it is refused BY NAME (`rewind_out`, the seconds left) and
 *  nothing is written; reading the goal (`status`) is never stopped. It stops the PERSON's own press only — the agent's own goal
 *  state read from its records is not a press → null (go on) | the refusal */
function goalFenceOf(session, action, now = Date.now()) {
  if (action === 'status') return null;
  const fence = rewindFenceLeft(session, now);
  if (!(fence > 0)) return null;
  const left = Math.ceil(fence / 1000);
  return { ok: false, code: 'rewind_out', left, error: `A rewind is on its way — the goal was not changed. Change it after the rewind answers (in ${left} s at the latest).` };
}

/** WHY THIS ONE CONVERSATION CANNOT, though its harness can (B-437e unit 3) — its message manager says it from the
 *  conversation's own records → a REWIND_REFUSALS reason; null: it can; undefined: they have not said yet (the page is told
 *  what is known alone, and a press is refused `kind-unsaid`: an older wrapper would take the ask and never answer). */
function rewindOffOf(session) { const n = session && session._normalizer; return n && typeof n.rewindOff === 'function' ? n.rewindOff() : null; }

/** One press — or its DRY RUN (`dryRun`: the plan's words for the confirm, nothing written). Returns the frame for the
 *  page that pressed: `{ ok: true, requestId?, dryRun?, taken, turns, files, newest?, newestLeft?, above? }` (the last three: the dry run's), or `{ ok: false, reason, cls }`. Writes
 *  nothing on a refusal or a dry run. `by` = who asks (only the person: {kind:'human'}). */
function requestRewind({ session, msgId, lastSeenUuid, shownTo = null, by, dryRun = false, expectTaken = null, expectTurns = null, roadOf = rewindRoad, now = Date.now(), reqId = null }) {
  const no = (reason) => ({ ok: false, reason, cls: REWIND_REFUSALS[reason] || 'cannot' });
  // WHO: the person's own press through the owner's road (/ws takes the owner's cookie only). A rewind destroys later
  // turns — no conversation, job or automation credential may ask it (refused by name; no other door names it)
  if (!by || by.kind !== 'human') return no('not-the-person');
  if (!session) return no('stopped');                  // an ended conversation leaves the live list: resume it first
  if (session.mode !== 'chat') return no('not-offered');
  const row = capsOf(session.backend).checkpoints;
  if (!row || row.conversation !== true) return no('not-offered');
  const messages = session._normalizer && Array.isArray(session._normalizer.messages) ? session._normalizer.messages : null;
  if (!messages) return no('stopped');
  if (session._rebuildPromise) return no('rebuilding');  // the history is being rebuilt: the array is not whole yet
  const off = rewindOffOf(session);
  if (off !== null) return no(off || 'kind-unsaid');
  const out0 = outWhy(session, now);                    // one rewind at a time — past the minute the words name the way out: terminate it and resume it
  if (out0) return no(out0);
  const closed = rewindClosed(session);                 // no bridge that forwards it: said now, at the confirm and at the press — never written into one and never kept for the next
  if (closed) return no(closed);
  // the page names the newest message IT shows: a conversation that moved past it is refused, never cut unseen
  const plan = rewindPlanOf(row, messages, String(nowNamed(session, msgId) || ''), { ...rewindStateOf(session), takenFrom: session._normalizer.takenFrom ? (turnId) => session._normalizer.takenFrom(turnId) : null, rows: session._normalizer._leftRows || null, pageLastSeenUuid: typeof lastSeenUuid === 'string' ? lastSeenUuid : null, pageShownTo: typeof shownTo === 'string' ? nowNamed(session, shownTo) : null });
  if (!plan.ok) return no(plan.reason);
  // THE ROAD IS THE HARNESS'S OWN (its descriptor's rewind.request) — never chosen by the row's granularity word
  const road = roadOf(session.backend);
  if (!road) return no('not-offered');
  // what the page says BEFORE the press comes from THIS plan (the dry run writes nothing)
  const said = { taken: plan.count, turns: plan.turns, files: plan.files };
  if (dryRun) {
    const newest = newestGoingOf(messages, plan.ids, plan.targetMsgId, personWords, quoted, plan.newestLeft);   // the page that asks may not hold it
    return { ok: true, dryRun: true, ...said, newest: newest || null, ...(newest === undefined && plan.newestLeft ? { newestLeft: true } : {}), ...(plan.above ? { above: true } : {}) };   // …and it may have left the list, where no words of it are kept: said, never passed over
  }
  // the press carries the numbers its confirm said: a conversation that changed between the two is refused, never cut. The turns beside the cards: a
  // turn may have drawn none, and theirs is the number the person read
  if ((Number.isFinite(expectTaken) && expectTaken !== plan.count) || (Number.isFinite(expectTurns) && expectTurns !== plan.turns)) return no('changed-since');
  let out;
  try { out = road.request(plan, { id: typeof reqId === 'string' ? reqId : null }); } catch { return no('no-target-id'); } // the page's own id: it binds it before it sends
  try { session.pty.write(out.line + '\n'); } catch { return no('stopped'); }
  session._rewindOut = { id: out.requestId, at: now }; // one rewind at a time (rewindOut)
  rewindWritten(session);
  try { session._normalizer.noteRewindPressed?.({ id: out.requestId, at: now, lastId: (messages[messages.length - 1] || {}).id || null }); } catch { } // the late answer's bound, and the moment
  return { ok: true, requestId: out.requestId, ...said };
}

module.exports = { rewindStateOf, requestRewind, rewindOffOf, personOfUpgrade, rewindOut, outWhy, conversationOut, setFilesOut, filesOutOf, rewindFenceLeft, goalFenceOf };
