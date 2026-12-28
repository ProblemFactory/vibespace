'use strict';
// PURE: THE REWIND DOOR (B-437e — docs/design-harness-features.md §3.2, TIER ONE: the conversation; the owner ruled
// «conversation 与 files 都做» on 2026-09-07 and the files tier is a later unit of its own). The person presses
// «Rewind to here» on one of THEIR OWN messages: that message and everything after it are taken back IN PLACE — the
// same conversation, the same harness session; the message's words go back into the composer. Not a fork: «Fork from
// here» starts a NEW conversation and leaves this one as it was.
//
// Three questions, one answer each, asked by every road (the server's ws verb, the page's button) so no surface carries
// its own copy of the rule:
//   rewindVerdict   may this press go out now? A refusal NAMES its reason (REWIND_REFUSALS), it is never a silent no-op.
//                   The press is refused while a turn runs — never a silent interrupt (§3.2 red line ②).
//   rewindPlanOf    what goes: the target (the uuid the harness knows it by, or its turn id), the messages taken back
//                   (THE ids the view marks — index-stable, src/rewind-ops.js applyRewound), and how many prompts.
//   rewindAnswerOf  what the harness said, in ONE shape: ok + the words for the composer, or a named reason + whether
//                   the same press may be sent again.
// The row that says a harness HAS the door is src/backend-caps.js `checkpoints` (granularity 'message' | 'turn');
// nothing here reads a backend id.
//
// THE CLAUDE ANSWER (read from the installed 2.1.322 binary — nothing run): the control request
// `rewind_conversation {target_message_uuid, last_seen_user_message_uuid}` answers
//   {rewound:true,  targetMessageUuid, prefillText, precedingAssistantUuid, resolution?}            — done
//   {rewound:false, prefillText:null, precedingAssistantUuid:null, error:<text>, reason, isolation_latch?} — refused
// with `reason` one of the 13 below; the binary's own table says which may be sent again (CLAUDE_REWIND_REASONS.retry).
// `last_seen_user_message_uuid` is the newest of the person's messages THIS page shows: the CLI refuses
// (`unseen_later_turn`) when it holds a later one the person has not seen, so a press never cuts what nobody read.
//
// PURE: imports only src/rewind-cut.js (PURE → PURE: the person rule, the cut and the request prefix — the part the
// normalizer, and so the device agent, carries); touches no I/O.

const { REWIND_REQUEST_PREFIX, REWIND_LIFE_MS, isPersonPrompt, startsATurn, inSaidOrder, isSummary, isClearLine, wasRead, lastSeenIdOf, newestShown, cutOf } = require('./rewind-cut.js');

// Our refusal reasons, each with its CLASS — the page words a class (busy: after the turn; resume: start the
// conversation first; cannot: this point cannot be taken back; moved: the conversation changed under the press).
const REWIND_REFUSALS = Object.freeze({
  'not-offered': 'cannot',     // the harness row has no conversation rewind
  'not-a-point': 'cannot',     // not one of the person's own turn-starting messages (a notice, an agent card, a mid-turn steer, a compaction's summary)
  'already-rewound': 'cannot', // it was taken back already
  'compacted-away': 'cannot',  // a compaction came after it and did not carry it over: the program holds it no longer (src/rewind-cut.js carriedOver)
  'no-target-id': 'cannot',    // the harness does not know this message by an id we hold (no uuid / no turn id yet)
  'target-not-found': 'moved', // the page's message is not in the conversation the server holds
  'stopped': 'resume',         // the conversation is not running — nothing to send the request to (never auto-started)
  'turn-running': 'busy',      // a turn runs — stop it first (never a silent interrupt)
  'turn-due': 'busy',          // none runs, and the next one is about to begin (a command, a goal, a message taken from the queue): its wrapper knows
  'queued': 'busy',            // messages wait in the queue — they would run against a conversation that is no longer there
  'compacting': 'busy',        // a compaction rewrites the history while it runs
  'not-connected': 'busy',     // the hub's bridge to the program carries nothing right now (src/server/press-road.js closedNow): nothing is written into it
  'pending': 'busy',           // a rewind of this conversation is out and not answered yet — one at a time
  'pending-long': 'busy',      // …for over a minute (a local CLI never expires it): wait, or terminate the conversation and resume it to rewind again
  'rebuilding': 'busy',        // the server is rebuilding this conversation's history — its array is not whole yet
  'page-behind': 'moved',      // the page that pressed has not seen the conversation's newest message
  'not-the-person': 'cannot',  // only the person's own press (a conversation, a job or an automation key never rewinds)
  'changed-since': 'moved',    // the conversation changed between the confirm's words and the press
  'older-kind': 'cannot',      // the harness keeps this one conversation in an older form it does not rewind (codex: not «paginated»)
  'older-program': 'cannot',   // the program that runs it began before it could take messages back: end it and resume it
  'kind-unsaid': 'cannot',     // the conversation's records have not said yet which of the two it is (nothing is asked on a guess)
  'queue-unread': 'failed',    // the harness could not say whether messages wait, so nothing was asked of it
  'unanswered': 'failed',      // asked, and no answer in its time: it may still come, and is marked then
  'ended': 'failed',           // asked, and the program ended before it answered: a resume shows what stands
});
// The door's own reasons (the server's, the plan's) — never a verdict over one message
const DOOR_REASONS = Object.freeze(['target-not-found', 'turn-due', 'not-connected', 'pending', 'pending-long', 'rebuilding', 'page-behind', 'not-the-person', 'changed-since', 'older-kind', 'older-program', 'kind-unsaid', 'queue-unread', 'unanswered', 'ended']);

// The 13 refusal reasons of 2.1.322's rewind_conversation (its `jv` table), with the binary's own «may be sent again»
// (its `Kv` table) and our class. A reason missing here is answered as 'cli-other' with the CLI's own text — never
// dropped.
const CLAUDE_REWIND_REASONS = Object.freeze({
  commands_queued: { cls: 'busy', retry: true },
  prompt_pending: { cls: 'busy', retry: false },
  turn_running: { cls: 'busy', retry: true },
  target_not_found: { cls: 'moved', retry: true },
  stale_target: { cls: 'moved', retry: false },
  unseen_later_turn: { cls: 'moved', retry: false },
  poll_tool_result_target: { cls: 'cannot', retry: false },
  target_splits_tool_call: { cls: 'cannot', retry: false },
  delivered_poll_events_in_range: { cls: 'cannot', retry: false },
  persist_failed: { cls: 'failed', retry: true },
  state_changed: { cls: 'moved', retry: true },
  usage_limited: { cls: 'limit', retry: false },
  expired: { cls: 'failed', retry: true },
});
const ANSWER_CLASSES = Object.freeze(['busy', 'resume', 'cannot', 'moved', 'failed', 'limit', 'other']);

const GRANULARITIES = Object.freeze(['message', 'turn']);
const hasDoor = (cp) => !!(cp && cp.conversation === true && GRANULARITIES.includes(cp.granularity));

/** The harness's own id for the target: the CLI's record uuid ('message') or the harness turn the message starts
 *  ('turn'). null ⇒ the harness cannot be asked about this message. */
function targetIdOf(checkpoints, msg) {
  if (!msg || !checkpoints) return null;
  if (checkpoints.granularity === 'message') return typeof msg.uuid === 'string' && msg.uuid ? msg.uuid : null;
  if (checkpoints.granularity === 'turn') return typeof msg.turnId === 'string' && msg.turnId ? msg.turnId : null;
  return null;
}

/** A message one may rewind to: one of the person's own, never a compaction's summary: the program takes that one too, and holds nothing at all behind it
 *  (measured: rewind-cut.js isSummary), while the page would strike the summary and what stands behind it alone (主开发 r16607); nor one that stands above
 *  the line of a chat that was cleared (`beforeClear`, row B-8656): it is of the conversation before, which this window's program does not run any more */
const isPoint = (msg) => isPersonPrompt(msg) && !isSummary(msg) && msg.beforeClear !== true;

/** THE VERDICT — the first reason that holds, in this order (what the person can do nothing about first, then what
 *  they can: resume, wait). `state` = { live, turnRunning, queued, compacting } as the server (or the page's mirror)
 *  knows them. */
function rewindVerdict(checkpoints, msg, state = {}) {
  const no = (reason) => ({ ok: false, reason, cls: REWIND_REFUSALS[reason] });
  if (!hasDoor(checkpoints)) return no('not-offered');
  if (msg && msg.rewound) return no('already-rewound');
  if (!isPoint(msg)) return no('not-a-point');
  if (msg.compacted) return no('compacted-away');   // before anything that a wait would mend, and before the files door touches one (src/server/rewind-files-door.js asks this first)
  if (!targetIdOf(checkpoints, msg)) return no('no-target-id');
  if (!state.live) return no('stopped');
  if (state.turnRunning) return no('turn-running');
  if (state.compacting) return no('compacting');
  if (state.queued) return no('queued');
  return { ok: true, reason: null, cls: null };
}

/** The message fields a rewind POINT is judged on (isPoint + targetIdOf): an edit to any of them re-asks the
 *  page's button (test-checkpoints holds the list to the two readers). */
const POINT_FIELDS = Object.freeze(['role', 'id', 'uuid', 'turnId', 'batchOf', 'noticeKind', 'rewound', 'originKind', 'synthetic', 'afloat', 'midTurn', 'startsTurn', 'typed', 'summary', 'beforeClear', 'compacted']);

/** Does the page draw the door on this message? The verdict's STATIC half: the harness has the door and the message is
 *  a point the harness knows and still holds (`compacted`: r16782, no door offers what the press refuses) — a button that is drawn may still be refused (stopped / busy), and says why. */
function rewindPointOf(checkpoints, msg) {
  return hasDoor(checkpoints) && isPoint(msg) && !msg.compacted && !!targetIdOf(checkpoints, msg);
}

const seenBy = (checkpoints) => (checkpoints.granularity === 'message' ? 'uuid' : 'id');
/** where the last of the person's messages stands in the list AS IT IS DRAWN (-1: none), one from above the list's begin with them: a page has shown what
 *  stands up to a card, whenever it was said */
function newestSeenAt(checkpoints, drawn) {
  const by = seenBy(checkpoints);
  for (let i = drawn.length - 1; i >= 0; i--) if (wasRead(drawn[i], by) && !isSummary(drawn[i])) return i;
  return -1;
}
/** The newest of the person's messages in a list (null: none), as a press names it: by its uuid ('message' granularity; see the header), or by our own
 *  id of it ('turn': a newest one may have no turn of its own yet). The one SAID last, never the summary (rewind-cut.js lastSeenIdOf). */
function newestSeenOf(checkpoints, messages) { return lastSeenIdOf(Array.isArray(messages) ? messages : [], seenBy(checkpoints)); }

/** THE NEWEST MESSAGE THAT GOES, in one short line: the confirm names it to a reader who is not at the end of the conversation. The one of `ids` said last (inSaidOrder) that
 *  is the person's own message or has words of the agent's; the pressed one is not told again. `personWords(m)` is the caller's reading of a user row: its
 *  words, or null for one that no person wrote (another sender's, a notice, a stop's mark). null: nothing else goes, or the newest of them is the
 *  person's and has no words (a picture alone): an older one is never called the newest. undefined: none of these cards is one to be named (steps of the agent alone; where a floor stands,
 *  the plan's `newestLeft` says whether one that left the list is, and whether it had words). `shown(text)` is the caller's way to spell what is
 *  not drawn as what it does, before the line is cut. `behind: true` = cards said before it are drawn below it (inSaidOrder), so the end of the list does not show it: a reader who is
 *  at the end is told of it too */
const NEWEST_CHARS = 120;
function newestGoingOf(messages, ids, targetMsgId, personWords, shown = String, newestLeft = undefined) {
  const drawn = Array.isArray(messages) ? messages : [], list = inSaidOrder(drawn), goes = new Set(ids);
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (newestLeft !== undefined && m && m.saidAbove === true) break;   // what left was said after it
    if (!m || m.id === targetMsgId || !goes.has(m.id)) continue;
    const yours = m.role === 'user', words = yours ? personWords(m) : m.role === 'assistant' ? textOf(m) : null;
    if (words === null) continue;
    const all = [...shown(words.slice(0, 16 * NEWEST_CHARS).replace(/\s+/g, ' ').trim())];
    if (all.length) return { yours, text: all.length > NEWEST_CHARS ? all.slice(0, NEWEST_CHARS - 1).join('') + '…' : all.join(''), ...(list !== drawn && drawn.slice(drawn.indexOf(m) + 1).some((x) => x && x.saidAbove === true) ? { behind: true } : {}) };
    if (yours) return null;
  }
  return newestLeft === false ? null : undefined;
}

/** THE PLAN — what the press takes back, over the conversation's message array as the server holds it, in the order things were said (inSaidOrder).
 *  ids = every live (not yet rewound) message from the target on: the target itself and all after it (the cut is
 *  BEFORE the target — its words go back to the composer), but a compaction's summary: the program keeps it (rewind-cut.js isSummary). prompts = how many of
 *  the person's messages go (the confirm says it). lastSeenUuid = the newest person's message in the same order, by its uuid ('message' granularity; see the
 *  header, and rewind-cut.js lastSeenIdOf) or by our own id of it ('turn': the harness asks for none, the page and the server compare it between themselves).
 *  A harness that goes back by TURN knows by itself which cards go and how many turns (`state.takenFrom`: a turn → { ids, turns }): a
 *  card's own turn decides there, never its place (src/codex-message-manager.js).
 *  A CARD THAT LEFT THE LIST (a floor: `state.rows`, src/history-rows.js): the plan begins at its row and goes on over the whole list. `ids` are the list's alone, the numbers all of it;
 *  the words of such a message are the page's, and the CLI's answer's. `newestLeft` = among the rows that go beside the target one is to be named: had it words (which, no row knows)?
 *  above = some that go were said after the target and are drawn above it (a target from above the list's begin): «everything after it» does not say them.
 *  `state` goes to the verdict UNCHANGED — a caller that states no `live` is refused `stopped` (fail closed: the plan
 *  never says yes where the verdict says no). */
function rewindPlanOf(checkpoints, messages, targetId, state = {}) {
  const drawn = Array.isArray(messages) ? messages : [], list = inSaidOrder(drawn);
  const at = list.findIndex((m) => m && m.id === targetId), rows = state.rows || null, early = rows ? list.filter((m) => m && m.saidAbove === true).length : 0;   // the rows stand behind what was said above the list's begin, before all else of it
  const left = !rows ? null : at < 0 ? rows.goesFrom(rows.findId(targetId)) : at < early ? rows.goesFrom(0) : null;
  const target = at >= 0 ? list[at] : left && left.target;
  if (!target) return { ok: false, reason: 'target-not-found', cls: REWIND_REFUSALS['target-not-found'] };
  const v = rewindVerdict(checkpoints, target, state);
  if (!v.ok) return v;
  const own = state.takenFrom ? state.takenFrom(targetIdOf(checkpoints, target)) : null, goes = own && new Set(own.ids);
  const ids = [];
  let prompts = left ? left.prompts : 0, turns = left ? left.turns : 0;
  for (let i = goes ? 0 : at < 0 ? early : at; i < list.length; i++) {
    const m = list[i];
    if (!m || m.rewound || m.noticeKind === 'rewound' || isClearLine(m) || (goes ? !goes.has(m.id) : isSummary(m))) continue;
    ids.push(m.id);
    if (isPersonPrompt(m)) prompts++;
    // EVERY turn that goes — the person's, and the ones somebody else opened (a task notification, a peer's message,
    // the auto-resume continue): the confirm says how many turns the agent forgets
    if (startsATurn(m)) turns++;
  }
  const lastSeenUuid = (rows && (newestSeenOf(checkpoints, list.slice(early)) || rows.newestRead())) || newestSeenOf(checkpoints, drawn), named = state.pageLastSeenUuid;   // a list of one long turn alone holds none: the newest that left
  // the PAGE names the newest message IT shows; the server's newer one means the press would cut what it never drew. The program is told the server's. A page
  // that draws the list's end may name what stands behind that one (rewind-cut.js newestShown). From an older part of the conversation it names the newest
  // CARD it has shown as well (`pageShownTo`, our own id of it): none of theirs may stand past that one, in the list as it is drawn
  // (both may have left it since: their places are counted over the rows, then the list)
  const above = rows ? rows.n : 0, placeOf = (id) => { const i = drawn.findIndex((m) => m && m.id === id); return i >= 0 ? above + i : rows ? rows.findId(id) : -1; };
  const newestAt = () => { const i = newestSeenAt(checkpoints, drawn); return i >= 0 ? above + i : rows ? rows.newestReadAt() : -1; }, shownTo = state.pageShownTo ? placeOf(state.pageShownTo) : -1;
  if (named !== undefined && named !== lastSeenUuid && !newestShown(drawn, seenBy(checkpoints)).has(named) && !(shownTo >= 0 && newestAt() <= shownTo)) return { ok: false, reason: 'page-behind', cls: REWIND_REFUSALS['page-behind'] };
  return {
    ok: true, reason: null, cls: null,
    granularity: checkpoints.granularity,
    targetMsgId: target.id,
    targetId: targetIdOf(checkpoints, target),
    lastSeenUuid,
    ids, count: ids.length + (left ? left.count : 0), prompts,
    turns: own ? own.turns : turns,       // what the confirm says goes: every turn from the target on (any opener)
    files: checkpoints.files === true,    // the row's files fact: tier one never rolls files back, and the confirm says so
    prefillText: textOf(target),
    ...(left && left.last && left.last.id !== target.id ? { newestLeft: left.last._said } : {}),
    ...(target.saidAbove === true && ((left && left.count) || drawn.slice(0, drawn.indexOf(target)).some((m) => m && ids.includes(m.id))) ? { above: true } : {}),
  };
}

/** The words of the person's message (what goes back to the composer when the harness gives none). */
function textOf(msg) {
  const c = msg && Array.isArray(msg.content) ? msg.content : [];
  return c.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n\n');
}

/** THE HARNESS'S ANSWER in one shape. `granularity` names the road ('message' = the claude control response body,
 *  'turn' = a JSON-RPC reply {result} | {error}, or {refused: <reason>} where our own wrapper asked nothing: it is the last to
 *  know that a turn runs or a message waits). An error the road itself returned (a control_response of subtype
 *  'error', an unknown request on an older CLI, a JSON-RPC error) is `cli-error` with its text — said, never dropped. */
function rewindAnswerOf(granularity, reply) {
  // no answer is never «send it again»: the CLI's one silent road (its process ending) releases the press as not resendable
  if (reply == null || typeof reply !== 'object') return { ok: false, reason: 'no-answer', cls: 'failed', retry: false, text: null, prefillText: null };
  if (granularity === 'message') {
    if (typeof reply.error === 'string' && reply.rewound === undefined) return { ok: false, reason: 'cli-error', cls: 'other', retry: false, text: reply.error, prefillText: null };
    if (reply.rewound === true) {
      return { ok: true, reason: null, cls: null, retry: false, text: null,
        prefillText: typeof reply.prefillText === 'string' ? reply.prefillText : null,
        // the CLI names the cut's own echo of the target (2.1.322: `targetMessageUuid: cut.echoUuid`) — the normalizer cuts
        // by it; one it does not hold is left to the transcript row (src/message-manager.js)
        targetUuid: typeof reply.targetMessageUuid === 'string' ? reply.targetMessageUuid : null };
    }
    const why = typeof reply.reason === 'string' ? reply.reason : null;
    const row = why && Object.prototype.hasOwnProperty.call(CLAUDE_REWIND_REASONS, why) ? CLAUDE_REWIND_REASONS[why] : null;
    // usage_limited may say the target is gone as well (2.1.322 `NL`: target_not_found:true) — kept, never dropped
    return { ok: false, reason: row ? why : 'cli-other', cliReason: why, cls: row ? row.cls : 'other', retry: row ? row.retry : false,
      text: typeof reply.error === 'string' ? reply.error : null, prefillText: null, ...(reply.target_not_found === true ? { targetNotFound: true } : {}) };
  }
  if (granularity === 'turn') {
    if (typeof reply.refused === 'string') {
      const cls = Object.prototype.hasOwnProperty.call(REWIND_REFUSALS, reply.refused) ? REWIND_REFUSALS[reply.refused] : null;
      return { ok: false, reason: cls ? reply.refused : 'cli-other', cls: cls || 'other', retry: cls === 'busy', text: cls ? null : reply.refused, prefillText: null };
    }
    if (reply.error) {
      const text = typeof reply.error === 'string' ? reply.error : (typeof reply.error.message === 'string' ? reply.error.message : null);
      return { ok: false, reason: 'cli-error', cls: 'other', retry: false, text, prefillText: null };
    }
    if (reply.result !== undefined) return { ok: true, reason: null, cls: null, retry: false, text: null, prefillText: null };
    return { ok: false, reason: 'no-answer', cls: 'failed', retry: false, text: null, prefillText: null };
  }
  return { ok: false, reason: 'not-offered', cls: 'cannot', retry: false, text: null, prefillText: null };
}

module.exports = { newestGoingOf, REWIND_REFUSALS, DOOR_REASONS, CLAUDE_REWIND_REASONS, ANSWER_CLASSES, GRANULARITIES, REWIND_REQUEST_PREFIX, REWIND_LIFE_MS, POINT_FIELDS, targetIdOf, isPersonPrompt, rewindVerdict, rewindPointOf, newestSeenOf, inSaidOrder, isSummary, isClearLine, rewindPlanOf, rewindAnswerOf, cutOf, textOf };
