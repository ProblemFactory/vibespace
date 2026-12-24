#!/usr/bin/env node
'use strict';
// B-60a0 U4 (主开发 r14060 / r14067, lane card-door-in-chat): A STAND-IN for `codex app-server` — the JSON-RPC over stdio the Codex chat
// wrapper (data/bin/codex-chat-wrapper.js) speaks to it, the shapes it reads (its own comments name them, measured on 0.153.4): no real
// codex and no network in any leg. It holds ONE thread; its QUEUE is its own (as the real app-server's is) and it DRAINS the head when a
// turn ends — NOT after an interrupt, BY DEFAULT (r14701 (3b), R2: the vendor's source at 0.177.3, r14081 Q2 — the thread stays Interrupted
// until a turn starts: an add then starts nothing, thread/queue/start works; «now» holds under both, R1); $STAND_IN_DRAIN_AFTER_INTERRUPT_0153=1:
// the drain after an interrupted end too — 0.153.4's road (measured: the wrapper's Stop comment), for a scene that names that version.
// $STAND_IN_START_REFUSE_INTERRUPTED=1 refuses thread/queue/start on a thread an interrupt left idle — THE STAND-IN's OWN refusal: 0.177.3's
// start has no Interrupted check (its one refusal there is a start while a turn is active or pending), so it is no refusal 0.177.3 gives.
// THE ADD (r14701 (3a), R1 — the vendor's public source at the tag rust-v0.177.3, two files: codex-rs/ext/queue/src/service.rs
// (enqueue_item → wake_if_loaded → on_thread_idle → dispatch_if_idle) and codex-rs/core/src/tasks/lifecycle.rs
// (emit_thread_idle_lifecycle_if_idle)): an add on an IDLE thread that is NOT interrupted starts the queue's
// HEAD at once, inside the add (its order on the wire against the add's own answer NOT ESTABLISHED); an add while a drain is in flight (the head taken, its turn not yet begun:
// $STAND_IN_DRAIN_ON_LIST, $STAND_IN_DRAIN_LATE_MS) finds the thread busy and starts nothing (the source's per-thread guard). This rule
// is the source's at 0.177.3 and NOT ESTABLISHED at 0.153.4. $STAND_IN_RESUME_NO_DRAIN=1 plays what the source allows for a resume that
// starts nothing: the thread RESTORED INTERRUPTED (an add then starts nothing; thread/queue/start works there while $STAND_IN_START_REFUSE_INTERRUPTED is unset) — NOT the measured road after a
// kill (r14406 measured a draining resume). No ten-second watcher is played: the source never wakes an Interrupted thread, and no scene
// holds a row on a not-interrupted idle thread that long. NOT ESTABLISHED (no run on the real program; the three measures are spent):
// whether a killed — not interrupted — turn can ever restore a thread Interrupted (the measure saw a draining resume once); the real
// order of a resume's goal turn against the queue's head.
// $STAND_IN_REFUSE=<method,…>: each named request answered with an error, nothing done (turn/interrupt, thread/queue/delete, …);
// $STAND_IN_ADD_FAIL=<prefix>: an add whose clientUserMessageId starts with it is answered with an error. $STAND_IN_REFUSE_ONCE=<method,…>:
// only the FIRST call of each named request is refused. $STAND_IN_LATE_INTERRUPT_MS=<n>: turn/interrupt is answered and the turn ends as
// interrupted n ms LATER. $STAND_IN_INTERRUPT_REPLY_AT_END=1: the turn ends first, then the interrupt is answered (the source's order:
// «Reply when the target completes or aborts», r14081 Q1). $STAND_IN_START_SILENT=1: thread/queue/start answers a turn and starts none.
// B-60a0 U4 KILL: $STAND_IN_STATE_DIR keeps the THREAD across processes (its queue, goal and turn numbers: the queue outlives the process,
// measured — the wrapper's own comment), so a new process resumes what the ended one held. thread/goal/get | set (status active |
// paused; $STAND_IN_GOAL_ACTIVE=<objective> an Active goal at the first start; $STAND_IN_GOAL_REFUSE=<status> a set to it refused;
// $STAND_IN_GOAL_CHANGE_AT_RESUME=<objective> the person changed it while the process was replaced: paused, another objective). A RESUME
// is idle at once (r14081 Q4): an Active goal continues FIRST (the case the kill's pause is for — their order is not established), then the
// queue's head. Setting a goal Active on an idle thread starts a goal turn (Q5). $STAND_IN_ROLLOUT=1: every item a line of
// <state>/rollout.jsonl; a resume skips a torn line and appends the missing newline (Q3's reader). $STAND_IN_ARGV_LOG also gets the
// order of events: {pid, ev: 'begin' | 'goal' | 'resume', …}. $STAND_IN_GOAL_DOOR=none: thread/goal/get and set answered as a method the
// server does not know — JSON-RPC's -32601 «Method not found»; =variant: the -32600 «unknown variant» of a request parser; =named: a -32600
// «Invalid request: …» naming the method (both INFERRED from the vendor's parser, r14150); =disabled: -32600 «goals feature is disabled»
// (the goals switch off: QUOTED at rust-v0.177.3).
//   initialize                → {userAgent: 'codex_cli_rs/0.177.3 (stand-in)'}
//   thread/start | thread/resume → {thread: {id}}   thread/goal/get → {goal: null}
//   turn/start {input}        → {turn: {id}}; then turn/started, an agentMessage, and (unless it holds) turn/completed {status:'completed'}
//   turn/interrupt {turnId}   → {}; the turn ends {status:'interrupted'} — $STAND_IN_DEAF=1: answered, nothing ended
//   thread/queue/add|list|delete|update|reorder|start — the queue's own verbs; a drained submission enters its turn with an item/started
//                               userMessage naming its clientId (the wrapper's witness of the turn it entered)
//   turn/steer                → {turnId}
// Shapes keyed by the turn's text (a name no other leg sets): `HOLD-` runs until interrupted or the process ends; `HOLDMS-<n>-` ends by
// itself after n ms (unless interrupted first); anything else ends in a few ms. `HOLD-CMD` (r14303): the turn also starts a command (a
// commandExecution item started, never completed — still running at a stop); `HOLD-CMDEND`: that command started and ended. $STAND_IN_END_ON_ADD=<prefix>: a thread/queue/add whose clientUserMessageId starts with it, meeting a running turn, ENDS that
// turn first (and the queue drains its head), then is
// answered — the turn a jump meant is over before its interrupt could go (r14067 (1)'s race, placed by fact).
// $STAND_IN_ARGV_LOG: every start, appended {pid, argv, cwd}; $STAND_IN_CAPTURE_DIR: every stdin line, appended to <dir>/<pid>.jsonl.
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
if (process.env.STAND_IN_ARGV_LOG) fs.appendFileSync(process.env.STAND_IN_ARGV_LOG, JSON.stringify({ pid: process.pid, argv, cwd: process.cwd() }) + '\n');
const DEAF = process.env.STAND_IN_DEAF === '1';
// B-b79a: $STAND_IN_END_FILE=<file>: once it is there the turn that runs ends by itself (completed), and the file is taken away
if (process.env.STAND_IN_END_FILE) setInterval(() => { if (turn && fs.existsSync(process.env.STAND_IN_END_FILE)) { fs.unlinkSync(process.env.STAND_IN_END_FILE); end('completed'); } }, 20).unref();
const END_ON_ADD = process.env.STAND_IN_END_ON_ADD || '';
const DRAIN_AFTER_INTERRUPT_0153 = process.env.STAND_IN_DRAIN_AFTER_INTERRUPT_0153 === '1';   // r14701 (3b): 0.153.4's road, named for its version
const START_REFUSE_INTERRUPTED = process.env.STAND_IN_START_REFUSE_INTERRUPTED === '1';
const REFUSE = new Set(String(process.env.STAND_IN_REFUSE || '').split(',').filter(Boolean));
const ADD_FAIL = process.env.STAND_IN_ADD_FAIL || '';
const REFUSE_ONCE = new Set(String(process.env.STAND_IN_REFUSE_ONCE || '').split(',').filter(Boolean));
const LATE_MS = Number(process.env.STAND_IN_LATE_INTERRUPT_MS) || 0;
// r14967 P1 (a scene that needs an order forms it by construction): $STAND_IN_INTERRUPT_END_AT=<n> — every turn/interrupt is answered at
// once, and the turn ends as interrupted at the n-th interrupt naming it (n=2: a jump's interrupt leaves it running, the person's ends it)
const END_AT_INTERRUPT = Number(process.env.STAND_IN_INTERRUPT_END_AT) || 0;
const REPLY_AT_END = process.env.STAND_IN_INTERRUPT_REPLY_AT_END === '1';
const START_SILENT = process.env.STAND_IN_START_SILENT === '1';
let interrupted = false;    // the last turn ended by an interrupt and nothing has started since
// B-60a0 U5 (主开发 r14361 / r14363): THE KILL's ROW PROOF, its faults ON PURPOSE (the fault this stand-in once had by accident, r14324):
// $STAND_IN_LOSE_AT_RESUME=row|pause|both — at a RESUME the thread lost what the ended process held: the jump's queued row (its
// clientUserMessageId starts «jump-»), the goal's pause (a paused goal reads Active again), or both. $STAND_IN_LIST_FAIL_AFTER_RESUME=1 —
// after a resume every thread/queue/list is refused. $STAND_IN_DRAIN_LATE_MS=<n> — THE DRAIN IN FLIGHT: at a resume the queue's head
// leaves the queue at once and its turn starts n ms later (a list answered meanwhile lacks it); the order is written to
// $STAND_IN_ARGV_LOG ({ev:'took'}, each {ev:'list'}, then the begin).
const LOSE_AT_RESUME = process.env.STAND_IN_LOSE_AT_RESUME || '';
const LIST_FAIL_AFTER_RESUME = process.env.STAND_IN_LIST_FAIL_AFTER_RESUME === '1';
const DRAIN_LATE_MS = Number(process.env.STAND_IN_DRAIN_LATE_MS) || 0;
let resumedHere = false;
// r14364 (round 343) — ORDERS FORMED ON THE LISTS a resumed process answers (never a window): $STAND_IN_DRAIN_ON_LIST=<n> — at a resume the
// queue's head leaves the queue at once ({ev:'took'}) and its turn begins once the n-th list after the resume is answered (at the end of a
// turn running then); $STAND_IN_GOAL_TURN_TO_LIST=<n> — the goal's turn begun at the resume ends once the n-th list is answered, not by
// itself; $STAND_IN_GOAL_ITEM_LATE=1 — that turn's items come only then too (its first item later than the proof); $STAND_IN_TURN_AT_RESUME=
// silent | agentfirst — a turn of the program's own begins at the resume and runs on: silent shows nothing, agentfirst opens with an agent
// item (no user item); $STAND_IN_START_DROPS=1 — thread/queue/start takes the named row out of the queue and starts nothing. Each list
// after a resume is written to $STAND_IN_ARGV_LOG ({ev:'list', n, rows}) where one of these orders is asked.
const DRAIN_ON_LIST = Number(process.env.STAND_IN_DRAIN_ON_LIST) || 0;
const GOAL_TURN_TO_LIST = Number(process.env.STAND_IN_GOAL_TURN_TO_LIST) || 0;
const GOAL_ITEM_LATE = process.env.STAND_IN_GOAL_ITEM_LATE === '1';
const TURN_AT_RESUME = process.env.STAND_IN_TURN_AT_RESUME || '';
const START_DROPS = process.env.STAND_IN_START_DROPS === '1';
// r14382 M1: $STAND_IN_DRAIN_AT_LIST=<n> — the n-th list after a resume finds the head taken: its turn begins BEFORE that list is answered
// (the list then lacks the row) and shows its items only once the NEXT list is answered ({ev:'drain-at-list'}, {ev:'item-late'})
const [DAL_N, DAL_AT] = String(process.env.STAND_IN_DRAIN_AT_LIST || '').split('@').map(Number);   // «n» or «n@k»: k the process's own start ordinal
let START_ORDINAL = 0;   // this process's place among the starts $STAND_IN_ARGV_LOG holds (1 the first)
try { START_ORDINAL = fs.readFileSync(process.env.STAND_IN_ARGV_LOG || '', 'utf8').split('\n').filter((l) => { try { const o = JSON.parse(l); return !!(o && o.argv); } catch { return false; } }).length; } catch { }
const DRAIN_AT_LIST = (DAL_N || 0) && (!DAL_AT || DAL_AT === START_ORDINAL) ? DAL_N : 0;
// r14389 (the watch's own leg): $STAND_IN_DELETE_HOLD_AT=<k> — on the k-th process thread/queue/delete takes the row out and is NEVER answered
// (a request the next kill's end of that process rejects); $STAND_IN_ITEM_LATE_MS=<n> (r14406 (4)) — a row's turn begun by $STAND_IN_DRAIN_ON_LIST
// shows its items n ms after its start; $STAND_IN_TURN_MS=<n> (r14408) — a turn that does not hold ends after n ms, not 5
const DELETE_HOLD_AT = Number(process.env.STAND_IN_DELETE_HOLD_AT) || 0;
const ITEM_LATE_MS = Number(process.env.STAND_IN_ITEM_LATE_MS) || 0;
const TURN_MS = Number(process.env.STAND_IN_TURN_MS) || 5;
// $STAND_IN_DRAIN_AFTER_DELETE=1 (r14389's leg) — the list that follows a REFUSED thread/queue/delete finds the head taken, as $STAND_IN_DRAIN_AT_LIST does
const DRAIN_AFTER_DELETE = process.env.STAND_IN_DRAIN_AFTER_DELETE === '1';
let drainNextList = false;
const LIST_WITNESS = !!(DRAIN_LATE_MS || DRAIN_ON_LIST || GOAL_TURN_TO_LIST || DRAIN_AT_LIST);
let listsAfterResume = 0, pendingDrain = null;
let lateDrain = null;        // r14701 (3a): a $STAND_IN_DRAIN_LATE_MS drain in flight — the head taken, its turn not yet begun
/** a turn of the program's own with no queued row: silent (turn/started only), agentfirst (an agent item first), goal-late (the goal's,
 *  its items held for the n-th list) — each runs on until ended */
function beginBare(kind) {
  const id = 'turn-' + (++turnSeq);
  const text = kind === 'goal-late' ? 'GOAL-TURN the goal goes on' : kind === 'agentfirst' ? 'AGENT-FIRST a turn that opens with no user item' : 'SILENT a turn that shows nothing';
  turn = { id, text, timer: null, late: kind === 'goal-late' };
  interrupted = false;
  note('turn/started', { threadId, turn: { id, status: 'inProgress' } });
  if (kind === 'agentfirst') note('item/started', { threadId, turnId: id, item: { type: 'agentMessage', id: 'item-' + (++itemSeq), text: '' } });
  evLog({ ev: 'begin', text });
  save();
}
/** r14406 (4): the row's turn starts now; its user item (naming the row) and its end come ITEM_LATE_MS later */
function beginItemsLate(q) {
  const id = 'turn-' + (++turnSeq);
  turn = { id, text: textOf(q.input), timer: null };
  interrupted = false;
  note('thread/queue/changed', { threadId });
  note('turn/started', { threadId, turn: { id, status: 'inProgress' } });
  evLog({ ev: 'begin', text: turn.text });
  save();
  setTimeout(() => {
    if (!turn || turn.id !== id) return;
    note('item/started', { threadId, turnId: id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: q.input, ...(q.clientUserMessageId ? { clientId: q.clientUserMessageId } : {}) } });
    note('item/completed', { threadId, turnId: id, item: { type: 'agentMessage', id: 'item-' + (++itemSeq), text: 'working on: ' + turn.text } });
    evLog({ ev: 'item-late-ms' });
    end('completed');
  }, ITEM_LATE_MS);
}
function onListAfterResume(n) {
  if (turn && turn.heldItems && n > turn.heldFrom) {   // r14382 M1: the drained turn shows its items after the list that missed its row
    const q = turn.heldItems; turn.heldItems = null;
    note('item/started', { threadId, turnId: turn.id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: q.input, ...(q.clientUserMessageId ? { clientId: q.clientUserMessageId } : {}) } });
    note('item/completed', { threadId, turnId: turn.id, item: { type: 'agentMessage', id: 'item-' + (++itemSeq), text: 'working on: ' + turn.text } });
    evLog({ ev: 'item-late', n });
    end('completed');
    return;
  }
  if (turn && turn.toList === n) {
    if (turn.late) { note('item/started', { threadId, turnId: turn.id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: [{ type: 'text', text: turn.text }] } }); evLog({ ev: 'goal-item', n }); }
    end('completed');
  }
  if (pendingDrain && DRAIN_ON_LIST === n) { if (!turn) { const q = pendingDrain; pendingDrain = null; if (ITEM_LATE_MS) beginItemsLate(q); else begin(q.input, q.clientUserMessageId); } else pendingDrain.atEnd = true; }
}
const STATE_DIR = process.env.STAND_IN_STATE_DIR || '';
const STATE = STATE_DIR ? path.join(STATE_DIR, 'state.json') : '';
const ROLLOUT = STATE_DIR && process.env.STAND_IN_ROLLOUT === '1' ? path.join(STATE_DIR, 'rollout.jsonl') : '';
const GOAL_REFUSE = process.env.STAND_IN_GOAL_REFUSE || '';
let goal = null;            // { objective, status }
const evLog = (o) => { if (process.env.STAND_IN_ARGV_LOG) fs.appendFileSync(process.env.STAND_IN_ARGV_LOG, JSON.stringify({ pid: process.pid, ...o }) + '\n'); };
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const note = (method, params) => out({ method, params });
let threadId = null, turnSeq = 0, itemSeq = 0, qSeq = 0;
// B-437e unit 3a, THE TAKE-BACK (the shapes measured on the real 0.177.3, one offline run of 2026-12-22): thread/start's thread says its
// historyMode; thread/revert { threadId, beforeTurnId } takes that turn and every later one out of the history, answers with the thread
// (its new file's path) and THEN tells every client `thread/reverted`, the thread's id alone; a turn it does not know is refused with -32600.
// As the real one, it refuses NEITHER a running turn (ended: interrupted) nor a waiting row. thread/turns/list answers the newest first.
// $STAND_IN_THREAD=<id>: the thread's id (unit 3b: two conversations of one hub); $STAND_IN_HISTORY_MODE=<kind>: another kind than «paginated».
// $STAND_IN_TIMED_TURNS=1: turn ids as the program's own, a v7 uuid (its first 48 bits the time); $STAND_IN_REVERT_MS=<n>: the answer comes
// n ms later; $STAND_IN_REVERT_NOTE_MS=<n>: its word to every client n ms after the answer; $STAND_IN_REVERT_FAILS=1: the turns are gone, and the
// answer is an error all the same (the source's order: cut, then load what is left). $STAND_IN_REVERT_THEN=<text>: a turn of its own begins in one piece with the answer (as a goal's may). $STAND_IN_TURNS_BEFORE=<id,id>: turns that stood before this process. thread/compact/start runs as a turn of its own (INFERRED from the vendor's «turn not steerable: compact», not measured). $STAND_IN_COMPACT_AFTER=<text>: a turn with that text runs first, the compaction after it. $STAND_IN_STARTS_STEER=1: a turn/start while a turn runs goes INTO that turn, and is answered with an id that begins none (the source's: the answer names the submission). $STAND_IN_LIST_THEN_BACK=<n>: in one piece with the first thread/turns/list's answer the last n turns are taken back by somebody else. $STAND_IN_TURNS_ODD=1: thread/turns/list answers no list. $STAND_IN_STEER_ITEM=1: a steered message shows as an item of the running turn, its client's id on it. A turn whose text holds THEN-BACK-<n> ends and the last n turns are then taken back BY SOMEBODY ELSE (no ask of this client); THEN-BACK-<n>-<k>: and at once k more.
// B-437e unit 3b: $STAND_IN_BEGIN_LATE_MS=<n>: THE ANSWER AND THE BEGIN APART — a compaction, a review, a goal set active, a row started by hand
// and a waiting row taken at a turn's end each begin their turn n ms after the answer (or after the row has left the list); the log says {ev: 'late'}.
// $STAND_IN_REVIEW_TURN=1: review/start runs as a turn of its own (INFERRED, as the compaction). $STAND_IN_REVERT_DIES=1: the turns are gone and the process
// ends with no answer. $STAND_IN_COMPACT_WAITS=1: a compaction asked while a turn runs is answered at once and runs after that turn (=last: after the rows that wait, too). Else it ends that turn, as the source at 0.177.3 reads (r15440): this one is the order a wrapper must bear as well; $STAND_IN_GOAL_GOES_ON=1:
// an active goal begins ONE more turn at the end of its first; $STAND_IN_GOAL_REACHED=1: an active goal is reached in the turn that runs, and that is said before its end (with neither, it stays active and no turn of it comes: the wrapper waits for one). A resume begins what it begins (the queue's head) as late as the rest.
// $STAND_IN_BEGIN_HELD=<file>: THE ORDER BY A FILE, not by a clock: the k-th late begin comes once that file holds k bytes, so a press a scene
// sends before it writes one always lies between the answer and the begin. $STAND_IN_REVIEW_WAITS=1: a review asked while a turn runs, as COMPACT_WAITS.
// $STAND_IN_DIES_AT_LIST=<file>: once that file exists the process ends at the next thread/queue/list, unanswered. $STAND_IN_REVERT_MAYRUN=1: in the
// revert's answer's place comes the line a paired machine's keeper writes when it cannot say that the program ended (`_remote_mayrun`).
const BEGIN_LATE_MS = Number(process.env.STAND_IN_BEGIN_LATE_MS) || 0, REVIEW_TURN = process.env.STAND_IN_REVIEW_TURN === '1', REVERT_DIES = process.env.STAND_IN_REVERT_DIES === '1', COMPACT_WAITS = process.env.STAND_IN_COMPACT_WAITS || '';
const BEGIN_HELD = process.env.STAND_IN_BEGIN_HELD || '', REVIEW_WAITS = process.env.STAND_IN_REVIEW_WAITS === '1', DIES_AT_LIST = process.env.STAND_IN_DIES_AT_LIST || '', REVERT_MAYRUN = process.env.STAND_IN_REVERT_MAYRUN === '1';
const GOAL_REACHED = process.env.STAND_IN_GOAL_REACHED === '1';
let goalGoesOn = process.env.STAND_IN_GOAL_GOES_ON === '1', lateBegins = 0;
const bytesIn = (file) => { try { return fs.statSync(file).size; } catch { return 0; } };
function late(begins) {
  if (!BEGIN_LATE_MS && !BEGIN_HELD) { begins(); return; }
  const k = ++lateBegins, go = () => { lateDrain = null; if (!turn) begins(); };
  lateDrain = {}; evLog({ ev: 'late' });
  if (!BEGIN_HELD) { setTimeout(go, BEGIN_LATE_MS); return; }
  const look = setInterval(() => { if (bytesIn(BEGIN_HELD) >= k) { clearInterval(look); go(); } }, 10);
}
const TIMED_TURNS = process.env.STAND_IN_TIMED_TURNS === '1', REVERT_MS = Number(process.env.STAND_IN_REVERT_MS) || 0, REVERT_NOTE_MS = Number(process.env.STAND_IN_REVERT_NOTE_MS) || 0, REVERT_FAILS = process.env.STAND_IN_REVERT_FAILS === '1', TURNS_ODD = process.env.STAND_IN_TURNS_ODD === '1', STEER_ITEM = process.env.STAND_IN_STEER_ITEM === '1', STARTS_STEER = process.env.STAND_IN_STARTS_STEER === '1';
let backAtList = Number(process.env.STAND_IN_LIST_THEN_BACK) || 0, compactAfter = process.env.STAND_IN_COMPACT_AFTER || '', compactOwed = null;
const onePiece = (say) => { process.stdout.cork(); say(); process.stdout.uncork(); };   // what is said in it is one write
let history = (process.env.STAND_IN_TURNS_BEFORE || '').split(',').filter(Boolean), reverts = 0;   // the turns that stand, in their order
const nextTurnId = () => { const n = ++turnSeq; if (!TIMED_TURNS) return 'turn-' + n; const t = Date.now().toString(16).padStart(12, '0'); return `${t.slice(0, 8)}-${t.slice(8)}-7${String(n).padStart(3, '0')}-8000-000000000000`; };
function takeBack(at) { if (turn) end('interrupted'); const gone = history.splice(at); reverts++; evLog({ ev: 'reverted', gone, left: history.length }); return gone; }
let turn = null;            // the running turn: { id, text, timer }
let queue = [];             // [{ id, input, clientUserMessageId }]
const textOf = (input) => (Array.isArray(input) ? input.filter((x) => x && x.type === 'text').map((x) => x.text).join(' ') : '');
// B-60a0 (主开发 r14323): the state written ATOMICALLY — a temporary file, then a rename — so a process ended inside a save leaves the last
// whole state, never an empty file (an in-place rewrite cut by the kill left the new process no queue and its goal back to Active)
function save() { if (!STATE) return; try { const tmp = STATE + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, JSON.stringify({ queue, qSeq, turnSeq, itemSeq, goal, interrupted })); fs.renameSync(tmp, STATE); } catch { } }
function load() { if (!STATE) return; try { const s = JSON.parse(fs.readFileSync(STATE, 'utf8')); queue = s.queue || []; qSeq = s.qSeq || 0; turnSeq = s.turnSeq || 0; itemSeq = s.itemSeq || 0; goal = s.goal || null; interrupted = !!s.interrupted; } catch { } }
function begin(input, cid = null) {
  const id = nextTurnId();
  history.push(id);
  const text = textOf(input);
  turn = { id, text, timer: null };
  interrupted = false;
  note('turn/started', { threadId, turn: { id, status: 'inProgress' } });
  note('item/started', { threadId, turnId: id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: input, ...(cid ? { clientId: cid } : {}) } });
  note('item/completed', { threadId, turnId: id, item: { type: 'agentMessage', id: 'item-' + (++itemSeq), text: 'working on: ' + text } });
  if (/HOLD-CMD/.test(text)) {   // r14303: a command of this turn — still running at a stop, or (HOLD-CMDEND) already ended
    const cmd = { type: 'commandExecution', id: 'item-' + (++itemSeq), command: 'sleep 60', cwd: '/', status: 'inProgress' };
    note('item/started', { threadId, turnId: id, item: cmd });
    if (/HOLD-CMDEND/.test(text)) note('item/completed', { threadId, turnId: id, item: { ...cmd, status: 'completed', exitCode: 0, aggregatedOutput: '' } });
  }
  evLog({ ev: 'begin', text });
  if (ROLLOUT) try { fs.appendFileSync(ROLLOUT, JSON.stringify({ turnId: id, text }) + '\n'); } catch { }
  save();
  const holdMs = /HOLDMS-(\d+)-/.exec(text);
  if (holdMs) turn.timer = setTimeout(() => end('completed'), Number(holdMs[1]));
  else if (!/HOLD-/.test(text)) turn.timer = setTimeout(() => end('completed'), TURN_MS);
  return id;
}
/** a turn of the program's own that holds no message: its item says which command it is */
function ownTurn(text, itemType) {
  const id = nextTurnId(); history.push(id); turn = { id, text, timer: setTimeout(() => end('completed'), TURN_MS) };
  note('turn/started', { threadId, turn: { id, status: 'inProgress' } });
  note('item/completed', { threadId, turnId: id, item: { type: itemType, id: 'item-' + (++itemSeq) } });
  evLog({ ev: 'begin', text });
}
function end(status) {
  if (!turn) return;
  clearTimeout(turn.timer);
  const id = turn.id, elseBack = /THEN-BACK-(\d+)(?:-(\d+))?/.exec(turn.text);
  turn = null;
  if (GOAL_REACHED && status === 'completed' && goal && goal.status === 'active') { goal = { ...goal, status: 'complete' }; note('thread/goal/updated', { threadId, goal }); }
  note('turn/completed', { threadId, turn: { id, status } });
  if (elseBack && status === 'completed') for (const n of elseBack.slice(1).filter(Boolean)) { takeBack(Math.max(0, history.length - Number(n))); note('thread/reverted', { threadId }); }
  if (compactOwed && !(COMPACT_WAITS === 'last' && queue.length)) { const go = compactOwed; compactOwed = null; go(); return; }
  if (status === 'interrupted' && !DRAIN_AFTER_INTERRUPT_0153) { interrupted = true; save(); return; }   // r14701 (3b) R2: the source's road by default — Interrupted, nothing drained
  save();
  if (goalGoesOn && goal && goal.status === 'active') { goalGoesOn = false; late(() => begin([{ type: 'text', text: 'GOAL-TURN the goal goes on' }])); return; }
  drain();
}
function drain() {
  if (!turn && pendingDrain && pendingDrain.atEnd) { const q = pendingDrain; pendingDrain = null; begin(q.input, q.clientUserMessageId); return; }   // r14364: the taken row's turn, at the end of the turn that ran at its list
  if (turn || !queue.length) return;
  const q = queue.shift();
  note('thread/queue/changed', { threadId });
  late(() => begin(q.input, q.clientUserMessageId));
}
load();
if (!goal && process.env.STAND_IN_GOAL_ACTIVE) { goal = { objective: process.env.STAND_IN_GOAL_ACTIVE, status: 'active' }; save(); }
// r14583: $STAND_IN_LOSE_AT_RESUME=row@1 — the jump's row lost at the thread's FIRST resume only (marked in $STAND_IN_STATE_DIR): a later
// resume keeps its queue, so a second kill's row is there
function loseRowOnce() { if (LOSE_AT_RESUME !== 'row@1' || !STATE_DIR) return false; const m = path.join(STATE_DIR, 'lost-once'); if (fs.existsSync(m)) return false; fs.writeFileSync(m, '1'); return true; }
/** a resume (r14081 Q4): the rollout read as the source reads it, then idle at once — an Active goal continues first, then the queue's head */
function resumed() {
  let torn = 0;
  if (ROLLOUT) try { const raw = fs.readFileSync(ROLLOUT, 'utf8'); for (const l of raw.split('\n')) { if (!l) continue; try { JSON.parse(l); } catch { torn++; } } if (raw && !raw.endsWith('\n')) fs.appendFileSync(ROLLOUT, '\n'); } catch { }
  if (process.env.STAND_IN_GOAL_CHANGE_AT_RESUME) { goal = { objective: process.env.STAND_IN_GOAL_CHANGE_AT_RESUME, status: 'paused' }; save(); }
  resumedHere = true;
  if (process.env.STAND_IN_RESUME_NO_DRAIN === '1') interrupted = true;   // r14701 (3a): the thread RESTORED INTERRUPTED — the one resume that starts nothing the scenes play (the source names three cases where a queued row waits with nothing to start it)
  if (LOSE_AT_RESUME === 'row' || LOSE_AT_RESUME === 'both' || loseRowOnce()) { const n = queue.length; queue = queue.filter((q) => !String(q.clientUserMessageId || '').startsWith('jump-')); evLog({ ev: 'lost', what: 'row', rows: n - queue.length }); }
  if ((LOSE_AT_RESUME === 'pause' || LOSE_AT_RESUME === 'both') && goal && goal.status === 'paused') { goal = { ...goal, status: 'active' }; evLog({ ev: 'lost', what: 'pause' }); }
  if (LOSE_AT_RESUME) save();
  evLog({ ev: 'resume', torn });
  setImmediate(() => {
    if (TURN_AT_RESUME && !turn) beginBare(TURN_AT_RESUME);
    if (!turn && goal && goal.status === 'active') { if (GOAL_ITEM_LATE) beginBare('goal-late'); else begin([{ type: 'text', text: 'GOAL-TURN the goal goes on' }]); if (GOAL_TURN_TO_LIST && turn) { clearTimeout(turn.timer); turn.timer = null; turn.toList = GOAL_TURN_TO_LIST; } }
    if (!turn && !interrupted && process.env.STAND_IN_RESUME_NO_DRAIN !== '1') { if (DRAIN_ON_LIST && queue.length) { pendingDrain = queue.shift(); save(); evLog({ ev: 'took', cid: pendingDrain.clientUserMessageId || null }); } else if (DRAIN_LATE_MS && queue.length) { const q = queue.shift(); save(); evLog({ ev: 'took', cid: q.clientUserMessageId || null }); lateDrain = q; setTimeout(() => { lateDrain = null; if (!turn) begin(q.input, q.clientUserMessageId); else { pendingDrain = { ...q, atEnd: true }; } }, DRAIN_LATE_MS); } else drain(); }   // $STAND_IN_RESUME_NO_DRAIN=1: the resume starts nothing of the queue (the wrapper's own start of its row then runs: r14198 F4.4)
  });
}
let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    if (process.env.STAND_IN_CAPTURE_DIR) fs.appendFileSync(path.join(process.env.STAND_IN_CAPTURE_DIR, process.pid + '.jsonl'), line + '\n');
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id === undefined || !m.method) continue;   // a notification (initialized) or a reply to a request of ours
    const p = m.params || {};
    const reply = (result) => { if (/^thread\/queue\//.test(m.method)) save(); out({ id: m.id, result }); };   // B-60a0 (r14323): a queue verb's state saved BEFORE its answer — the wrapper may end the process right after it
    if (/^thread\/goal\//.test(m.method) && process.env.STAND_IN_GOAL_DOOR) {   // r14150: disabled = the goals switch off (QUOTED words); variant | named = an older CLI's unknown method (INFERRED text); none = -32601
      const door = process.env.STAND_IN_GOAL_DOOR;
      out({ id: m.id, error: door === 'disabled' ? { code: -32600, message: 'goals feature is disabled' } : door === 'variant' ? { code: -32600, message: `Invalid request: unknown variant \`${m.method}\`` } : door === 'named' ? { code: -32600, message: `Invalid request: no method ${m.method}` } : { code: -32601, message: 'Method not found' } });
      continue;
    }
    if (DELETE_HOLD_AT && DELETE_HOLD_AT === START_ORDINAL && m.method === 'thread/queue/delete') { const p0 = m.params || {}; queue = queue.filter((x) => x.id !== p0.queuedSubmissionId); save(); evLog({ ev: 'delete-held' }); continue; }   // r14389: taken out, never answered
    if (DRAIN_AFTER_DELETE && m.method === 'thread/queue/delete' && REFUSE.has(m.method)) drainNextList = true;
    if (REFUSE.has(m.method)) { out({ id: m.id, error: { code: -32603, message: `${m.method} refused by the stand-in` } }); continue; }
    if (REFUSE_ONCE.has(m.method)) { REFUSE_ONCE.delete(m.method); out({ id: m.id, error: { code: -32603, message: `${m.method} refused once by the stand-in` } }); continue; }
    if (LIST_FAIL_AFTER_RESUME && resumedHere && m.method === 'thread/queue/list') { out({ id: m.id, error: { code: -32603, message: 'thread/queue/list refused after the resume by the stand-in' } }); continue; }
    switch (m.method) {
      case 'initialize': reply({ userAgent: 'codex_cli_rs/0.177.3 (stand-in)' }); break;
      case 'thread/start': threadId = process.env.STAND_IN_THREAD || 'th-stand-in'; reply({ thread: { id: threadId, historyMode: process.env.STAND_IN_HISTORY_MODE || 'paginated' } }); break;
      case 'thread/revert': {
        const at = history.indexOf(p.beforeTurnId);
        const told = () => {
          if (at < 0) { out({ id: m.id, error: { code: -32600, message: `turn ${p.beforeTurnId} is not in this thread (the stand-in)` } }); return; }
          takeBack(at);
          if (REVERT_DIES) process.exit(0);
          if (REVERT_MAYRUN) { out({ type: '_remote_mayrun', pid: 4242, why: 'unread' }); return; }
          if (REVERT_FAILS) { out({ id: m.id, error: { code: -32603, message: 'what is left could not be loaded (the stand-in)' } }); return; }
          const then = process.env.STAND_IN_REVERT_THEN; if (then) process.stdout.cork();   // as onePiece
          reply({ thread: { id: threadId, path: `/stand-in/rollout-${threadId}_${reverts}.jsonl`, historyMode: 'paginated', turns: [] } });
          if (REVERT_NOTE_MS) setTimeout(() => note('thread/reverted', { threadId }), REVERT_NOTE_MS); else note('thread/reverted', { threadId });
          if (then) { begin([{ type: 'text', text: then }]); process.stdout.uncork(); }
        };
        if (REVERT_MS) setTimeout(told, REVERT_MS); else told();
        break;
      }
      case 'thread/compact/start': {
        if (COMPACT_WAITS && turn) { reply({}); compactOwed = () => late(() => ownTurn('/compact', 'contextCompaction')); break; }
        if (turn) end('interrupted');   // r15440: a compaction ends the running turn itself, said as interrupted (the source at 0.177.3: compact aborts it as Replaced, and every abort is given the status Interrupted)
        const go = () => onePiece(() => { reply({}); late(() => ownTurn('/compact', 'contextCompaction')); });
        if (compactAfter) { const first = compactAfter; compactAfter = ''; compactOwed = go; begin([{ type: 'text', text: first }]); } else go();
        break;
      }
      case 'review/start':
        if (REVIEW_WAITS && turn) { reply({ reviewThreadId: threadId }); compactOwed = () => late(() => ownTurn('/review', 'enteredReviewMode')); break; }
        onePiece(() => { reply({ reviewThreadId: threadId }); if (REVIEW_TURN) late(() => ownTurn('/review', 'enteredReviewMode')); }); break;
      case 'thread/turns/list': {
        if (TURNS_ODD) { reply({}); break; }
        const n = backAtList; backAtList = 0;
        onePiece(() => { reply({ data: history.slice().reverse().map((id) => ({ id, status: turn && turn.id === id ? 'inProgress' : 'completed', items: [] })), nextCursor: null }); if (n) { takeBack(Math.max(0, history.length - n)); note('thread/reverted', { threadId }); } });
        break;
      }
      case 'thread/resume': threadId = p.threadId; reply({ thread: { id: threadId } }); resumed(); break;
      case 'thread/goal/get': reply({ goal: goal ? { objective: goal.objective, status: goal.status } : null }); break;
      case 'thread/goal/set': {
        if (GOAL_REFUSE && p.status === GOAL_REFUSE) { out({ id: m.id, error: { code: -32603, message: `a goal set to ${p.status} refused by the stand-in` } }); break; }
        goal = { objective: typeof p.objective === 'string' ? p.objective : (goal ? goal.objective : ''), status: p.status || (goal ? goal.status : 'active') };
        save();
        reply({ goal });
        note('thread/goal/updated', { threadId, goal });
        evLog({ ev: 'goal', status: goal.status });
        if (goal.status === 'active' && !turn) late(() => begin([{ type: 'text', text: 'GOAL-TURN the goal goes on' }]));
        break;
      }
      case 'turn/start': { if (STARTS_STEER && turn) { reply({ turn: { id: nextTurnId() } }); note('item/started', { threadId, turnId: turn.id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: p.input || [], ...(p.clientUserMessageId ? { clientId: p.clientUserMessageId } : {}) } }); break; } const id = begin(p.input || [], p.clientUserMessageId || null); reply({ turn: { id } }); break; }
      case 'turn/interrupt': {
        const hit = !!turn && turn.id === p.turnId;
        if (hit && REPLY_AT_END && !DEAF && !LATE_MS) { end('interrupted'); reply({}); break; }
        reply({});
        if (hit && END_AT_INTERRUPT) { turn.interrupts = (turn.interrupts || 0) + 1; if (turn.interrupts >= END_AT_INTERRUPT) end('interrupted'); }   // r14967 P1: by construction
        else if (hit && LATE_MS) { const held = turn; setTimeout(() => { if (turn === held) end('interrupted'); }, LATE_MS); }
        else if (hit && !DEAF) end('interrupted');
        break;
      }
      case 'turn/steer': {
        reply({ turnId: turn ? turn.id : null });
        if (STEER_ITEM && turn) note('item/started', { threadId, turnId: turn.id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: p.input || [], ...(p.clientUserMessageId ? { clientId: p.clientUserMessageId } : {}) } });
        break;
      }
      case 'thread/queue/add': {
        setImmediate(save);
        if (ADD_FAIL && String(p.clientUserMessageId || '').startsWith(ADD_FAIL)) { out({ id: m.id, error: { code: -32603, message: 'the add failed in the stand-in' } }); break; }
        const q = { id: 'qs-' + (++qSeq), input: p.input || [], clientUserMessageId: p.clientUserMessageId || null };
        queue.push(q);
        if (END_ON_ADD && turn && String(q.clientUserMessageId || '').startsWith(END_ON_ADD)) end('completed');   // the turn ends (and the queue drains its old head) before the add is answered
        if (!turn && !interrupted && !pendingDrain && !lateDrain) drain();   // r14701 (3a) R1: an add on an idle, not-interrupted thread starts the HEAD inside the add (no drain in flight)
        reply({ queuedSubmission: q });
        break;
      }
      case 'thread/queue/list': { const n = resumedHere ? ++listsAfterResume : 0;
        if (DIES_AT_LIST && fs.existsSync(DIES_AT_LIST)) process.exit(0);
        if (n && (DRAIN_AT_LIST === n || (DRAIN_AFTER_DELETE && drainNextList)) && queue.length && !turn) { drainNextList = false; const q = queue.shift(); save(); const id = 'turn-' + (++turnSeq); turn = { id, text: textOf(q.input), timer: null, heldItems: q, heldFrom: n }; interrupted = false; note('thread/queue/changed', { threadId }); note('turn/started', { threadId, turn: { id, status: 'inProgress' } }); evLog({ ev: 'drain-at-list', n }); evLog({ ev: 'begin', text: turn.text }); }
        if (LIST_WITNESS && n) evLog({ ev: 'list', n, rows: queue.length }); reply({ data: queue.slice(), nextCursor: null }); if (n) setImmediate(() => onListAfterResume(n)); break; }
      case 'thread/queue/delete': { const n = queue.length; queue = queue.filter((q) => q.id !== p.queuedSubmissionId); reply({ deleted: queue.length < n }); break; }
      case 'thread/queue/update': { const q = queue.find((x) => x.id === p.queuedSubmissionId); if (!q) { out({ id: m.id, error: { code: -32600, message: 'no such queued submission' } }); break; } q.input = p.input || q.input; reply({ queuedSubmission: q }); break; }
      case 'thread/queue/reorder': { const ids = Array.isArray(p.queuedSubmissionIds) ? p.queuedSubmissionIds : []; queue = ids.map((id) => queue.find((q) => q.id === id)).filter(Boolean); reply({}); break; }
      case 'thread/queue/start': { if (START_DROPS) { const k = queue.length; queue = queue.filter((x) => x.id !== p.queuedSubmissionId); evLog({ ev: 'dropped', rows: k - queue.length }); reply({ turn: null }); break; } if (START_SILENT) { reply({ turn: { id: 'turn-silent' } }); break; } if (START_REFUSE_INTERRUPTED && interrupted) { out({ id: m.id, error: { code: -32600, message: 'the thread was interrupted (the stand-in\'s own refusal: 0.177.3 gives none for that cause)' } }); break; } if (turn) { out({ id: m.id, error: { code: -32600, message: 'a turn is running' } }); break; } const q = p.queuedSubmissionId ? queue.find((x) => x.id === p.queuedSubmissionId) : queue[0]; if (q) { queue = queue.filter((x) => x !== q); if (BEGIN_LATE_MS || BEGIN_HELD) { reply({ turn: null }); late(() => begin(q.input, q.clientUserMessageId)); break; } const id = begin(q.input, q.clientUserMessageId); reply({ turn: { id } }); } else reply({ turn: null }); break; }
      default: reply({});
    }
    if (/^thread\/queue\//.test(m.method)) save();
  }
});
process.stdin.on('end', () => process.exit(0));
