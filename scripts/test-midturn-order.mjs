#!/usr/bin/env node
// THE CHAT'S ORDER IS THE ORDER OF EVENTS AS THE AGENT LIVED THEM (lane midturn-order — the owner, 2026-11-07, his own chat:
// «你能不能确保chatview里的顺序就是事件的实际顺序。你这interrupt在下正常人都会以为先读到了上面那句然后才interrupt？»). A
// message the person sent while a Claude turn ran was drawn where it was TYPED: Stop came before the agent read it, and the
// stop's two interrupt rows were drawn BELOW it — a reader takes that as «the agent read it, then I interrupted». The fix:
// a message the agent has not read is AFLOAT (src/message-window.js) — below every card drawn since, until its fate says
// where it goes (src/queue-chips.js `place`); every other card goes above it.
// FAST (in-process: PURE rules + the claude normalizer over the record shapes MEASURED on the real wrapper + the stand-in CLI
// — /var/tmp/vibespace-lanes/midturn-order/probe/shot.mjs; the stand-in is the R0 recording of 2.1.308 / 2.1.312). The
// browser half (a scratch hub, the stand-in CLI, the DOM order, the chip in en / zh) is scripts/test-midturn-order-chrome.mjs.
//   §1 the chip table: each state's place · placeOf · moveVerdict over every window case
//   §2 THE SHOT: Enter mid-tool, Stop before the next tool call ⇒ the kept message is drawn BELOW both interrupt rows (and
//      their «Interrupted» rows), and the person's next message right below it — CONTROL: the base draws it above them
//   §3 handed, then read at the tool result ⇒ drawn where it entered (below the tool card, above the answer) — unchanged
//   §4 handed during a text-only turn ⇒ it runs as a turn of its own: below the answer it never saw
//   §5 held (Alt+Enter), then Stop ⇒ «Removed» below the stop's records
//   §6 it rode a tool result, then Stop ⇒ the model read it: back ABOVE the interrupt row (one move op), «Steered»
//   §7 live = rebuild: the restart's records (the wrapper's copy + the CLI's own transcript record) draw the same order
//   §8 the ops say where: every create above an afloat message carries {before, at}; replaying the live ops the way
//      src/lib/chat-view.js applies them (insert before / moveVerdict) gives the server's order
//   §9 nothing else moves: streaming text under an afloat message edits its card; the turn's meta reaches its cards; a
//      codex normalizer never floats, an ACP one only by its chip (restated by B-f3d9 U1 — it read «no harness but claude
//      floats a message»); every card writer places through `_place`
//   §10 the kept chip says what happens next — en / zh / ja
//   §13 A FAILED CALL IS NOT AN OPEN ONE (B-54e3, 主开发 r15240): the live search walk's cursor passes every card that has ended — a call that
//      failed, a turn cut short — and is held by an open one only; 5 000 cards after a failed call are not walked again. RED: the old rule's copy
//   §14 B-f3d9 U1 (主开发 r9904 — the owner, in Antigravity: the agent seemed to have a message the page still called queued):
//      THE ACP ROAD, one rule with the harness a descriptor, over the records the agy wrapper writes TODAY (a `user`
//      record, queue_changed, queued_input, prompt_start, agent message chunks, a subagent's cards, prompt_end): a message
//      queued mid-turn waits below every card drawn since and after; it lands at the head of the turn that takes it, at
//      the record that un-lists it; two keep the order sent; a reload in the middle draws the same; the running text card
//      is not split by its arrival; the chip's press where the steer is a stop asks once and says so (U1b). RED on
//      278f98778 by name: the bubble by its send time
//   §14 B-f3d9 FOLLOW (主开发 r10099): (1) the turn's end closes its text whatever bubbles stand in it — a bubble that arrived
//      mid-turn and was never listed (a refused /usage), live and on the history road, the scan bounded by the turn's own start;
//      (2) a wrapper that DIES mid-turn — the new process's `session` ends the dead turn: its text closes, its floats land at its
//      end, a bubble still listed is «Not delivered» (the SIGTERM road: «Removed», its words put back); a plain `session` is
//      what it was; (3) the yes is judged when it is pressed; (4) the words that name the press follow the harness's fact (the
//      chip unpressable, the steer button, the hint, the command) — claude / codex unchanged; (6) a RESIDUAL leg pins today's
//      drawing of a notification queued beside a person's message (the wrapper's half). RED at ba92f295a by name in each leg
//   §15 B-f3d9 U2 (主开发 r10243): THE PAGE's OTHER HALF over W1's records — the bubble lands at its «written» (the un-listing only
//      redraws the strip; a wrapper that writes none keeps the landing there); a «not_written» says its fate by its why (removed,
//      the put-back's words, or it waits again — ended-before-written read too, r10284); no «Interrupted» for a prompt never written;
//      the AGY_ERROR line worded by what the turn did next; turn_complete at a dead turn; the wait's words (the running turn's age by
//      page-time `span`, a witnessed count only); a session that ended with a message still waiting — «Not delivered», the stopped
//      words by the row's one fact. RED at 9d272c0a0 by name in each leg
//   §15 its FOLLOW (主开发 r10403): (1) the held word survives an attach, a reconnect, a second device (the hub's held list on the attach;
//      the page's real meta road and attach step), and a redraw that brings none keeps what the page holds (the drop-row road); (2) a
//      stopped «Not delivered» says its next step in the open where the row's stopped words apply; (4) a bubble being handed says so;
//      (5) two error notices in one live turn are each decided; (6) «Not delivered» only at an end the hub states (never at the may-run
//      mark, the sign-in wall, a may-run row's rebuild); (7) an unknown why: one hub log line; (8) the zh and ja wait words say no life.
//      RED at 83dfd12e4 (U2's tip) by name; where a leg is green there, the copy of the page that cuts its wiring is its RED
//   §16 B-f3d9 U3 (主开发 r10543): over W2's records — an error step is ONE small dim line in its turn (its words only the record's; a run
//      with nothing drawn between shares one line, its count said; its tail «— the turn went on» by U2's one rule; promptId null never
//      decided; one line a step; never the turn's failure); a frame's card (its record's `peer` + its one id) waits afloat, «Queued» with
//      no press, and lands at its «written»; written at once nothing moves; an older wrapper's frame keeps its place; left unwritten for
//      any why it was handed back («Not delivered — handed back to VibeSpace»); still «Queued» at a stated end, «Not delivered» with no
//      next step; the fate map's keys = the closed list's READ. RED at c480c91d0, each by the copy of the manager or the page that cuts it;
//      its follow (主开发 r10779 R3): the renderer's two frame branches (no press and no acts; the frame's words) each RED in (6) and (9), by
//      a copy of the renderer (an ES module, written outside the tree by scripts/mutant-copy.mjs) that cuts it
//   §17 B-f3d9 U3's FOLLOW (主开发 r10778 + r10779): ONE gate for a steer (src/queue-chips.js `queueRowSteerable` — the row's own facts),
//      asked by the chip and by the strip (the ⚡, Enter on a focused row, «Steer all»): a frame's row has neither; a frame's ✕ says what it
//      does where the harness row states it (`frameRemove: 'handed-back'`: its words go back to VibeSpace, not deleted), «Remove» elsewhere;
//      no pencil on a frame's row; a person's row keeps every press (the control); the frame's end title says it was never handed in; no
//      hover on a «Queued» chip that takes no press; two turns never share one error-step line (the null-promptId edge closed by the turn
//      the run was opened in). RED at 262be2181, each run in the leg by the copy that puts its line back
//   §18 B-f3d9 W4 (主开发 r14068 / r14074): the wait's facts from the agy wrapper's own queue record (`waitsFor`) when it carries them
//      — its T, its starts, its «working» (the tail's verdict) — said again as they change; an older wrapper keeps the page's own
//      reading; «· N still working» / «· none still working» in three languages. RED: the release's page (the record never read)
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';   // B-f3d9 U3's follow (主开发 r10779 R3): a page module's RED copy lives outside the tree
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 1400) : '')); } return !!c; };
const S = JSON.stringify;
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
/** A section that THROWS (an older tree has no such method) is one red line naming it — the sections after it still run. */
const guard = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} threw`, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const QC = require(path.join(REPO, 'src/queue-chips.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));

// ── the records (the stand-in's measured shapes; each a fresh object) ──
const SID = '6d0c1a52-0000-4000-8000-00000000c0de';
const R = {
  queue: () => ({ type: 'queue_changed', items: [], verbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'] }),
  running: () => ({ type: 'system', subtype: 'session_state_changed', state: 'running' }),
  idle: () => ({ type: 'system', subtype: 'session_state_changed', state: 'idle' }),
  init: () => ({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-sonnet-4-5', tools: [], cwd: '/tmp' }),
  toolUse: (id) => ({ type: 'assistant', message: { id: 'msg_' + id, role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: 'sleep 8' } }] } }),
  toolResult: (id, rejected = false) => ({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, is_error: rejected, content: rejected ? "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed." : 'done' }] } }),
  marker: (forTool) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: forTool ? '[Request interrupted by user for tool use]' : '[Request interrupted by user]' }] } }),
  result: (err) => ({ type: 'result', subtype: err ? 'error_during_execution' : 'success', is_error: !!err, result: '', session_id: SID }),
  said: (text) => ({ type: 'assistant', message: { id: 'msg_' + text.replace(/\W+/g, '_').slice(0, 24), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text }] } }),
  send: (text, msgId) => ({ type: 'user', message: { role: 'user', content: text }, msgId, timestamp: '2026-11-07T21:00:00.000Z', _fromWebui: true }),
  queued: (msgId) => ({ type: 'queued_input', msg_id: msgId, turn_id: null }),
  queueOf: (msgId) => ({ type: 'queue_changed', items: [{ id: 'q1-1', msgId, text: 'x' }], verbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'] }),
  hand: (state, ids) => ({ type: 'input_handover', state, msg_ids: ids, ...(state === 'handed' ? { via: 'enter' } : {}) }),
  dropped: ({ kept = [], items = [] } = {}) => ({ type: 'queue_dropped', dropId: 'd1', by: 'stop', turnId: null, items: items.map((msgId) => ({ id: 'q1-1', msgId, ts: 1, text: 'x' })), ...(kept.length ? { kept: kept.length, keptIds: kept } : {}) }),
  removed: (msgId) => ({ type: 'queue_op_result', op: 'remove', id: 'q1-1', ok: true, msg_id: msgId, reason: 'stopped' }),
  // the wrapper's restart copy of a mid-turn frame (buffer only) and the CLI's own transcript record of it (its stamp)
  copy: (text, msgId, cliUuid) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, msgId, cliUuid, handNo: 0, _fromWebui: true, webui_copy: true, timestamp: '2026-11-07T21:00:00.000Z' }),
  cliRecord: (text, uuid) => ({ type: 'user', uuid, promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text }] } }),
};
const textOf = (m) => (m.content || []).map((b) => (b.type === 'text' || b.type === 'system_info' ? b.text : b.type === 'tool_call' ? '⚙' + b.toolName : '')).join(' ').replace(/\s+/g, ' ').trim();
/** The drawn order: one short label per card (the system «Model» line of an init is not a row a reader orders by). */
const order = (mm) => mm.messages.filter((m) => !(m.role === 'system' && /^Model:/.test(textOf(m)))).map((m) => {
  const t = textOf(m);
  if (/^\[Request interrupted by user for tool use\]/.test(t)) return 'i1';
  if (/^\[Request interrupted by user\]/.test(t)) return 'i2';
  if (m.role === 'system' && /^Interrupted/.test(t)) return 'I';
  if (m.role === 'tool') return 'tool';
  if (m.role === 'assistant') return 'said:' + t.slice(0, 12);
  return t.slice(0, 1) + (m.queueState ? `[${m.queueState}]` : '');
});
/** Feed records live; collect the ops (create / edit / move) the client receives. */
function live(records, id = 'mo') {
  const mm = createMessageManager('claude', id);
  const ops = []; mm.onOp((o) => { if (o.op !== 'meta') ops.push(o); });
  for (const r of records) mm.processLive(r);
  return { mm, ops };
}
/** The shot's records, up to the person's next message (the stand-in's wire, the person's send fed first as user-input.js does). */
const SHOT = () => [R.queue(), R.send('A run the slow command', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'),
  R.send('B the mid-turn message', 'm-b'), R.hand('handed', ['m-b']),
  R.dropped({ kept: ['m-b'] }), R.toolResult('toolu_1', true), R.marker(true), R.result(true),
  R.init(), R.marker(false), R.result(true), R.idle()];

// ── §1 THE CHIP TABLE ──
console.log('§1 the chip table: where each state\'s bubble is drawn (src/queue-chips.js)');
await guard('§1', () => {
  const place = Object.fromEntries(QC.QUEUE_STATES.map((s) => [s, QC.QUEUE_CHIPS[s].place]));
  ok(S(place) === S({ queued: 'tail', steered: 'here', removed: 'next-turn', handed: 'tail', kept: 'next-turn', read: 'next-turn', stopped: 'here', unconfirmed: 'here', resent: 'here', dismissed: 'here', undelivered: 'here' }), 'every chip state names its place: not read yet ⇒ tail · the turn ended before it was read / it never runs ⇒ next-turn (and a kept message a later request carried, «read» — B-fcd6 — stays there) · read where it entered / started its own turn / never delivered, or not confirmed (B-5a4d root), or the person sent it again / removed it (unit 3) ⇒ here', place);
  ok(typeof QC.placeOf === 'function' && QC.placeOf(null) === 'here' && QC.placeOf(undefined) === 'here' && QC.placeOf('kept') === 'next-turn' && QC.placeOf('nonsense') === 'here', 'placeOf: no state (it ran as a turn of its own) ⇒ here; an unknown word ⇒ here (never afloat on a guess)');
  const V = (from, to) => { const v = QC.moveVerdict({ from, to, start: 10, end: 20 }); return v && typeof v === 'object' ? [v.kind, v.start, v.end, v.at ?? null] : v; };
  const cases = { inPlace: V(18, 12), leaveDown: V(15, 25), leaveUp: V(15, 5), enterBelow: V(25, 15), enterAbove: V(5, 15), noneBelow: V(25, 22), noneAbove: V(3, 5), shiftUp: V(25, 5), shiftDown: V(5, 25) };
  const want = { inPlace: ['in-place', 10, 20, 2], leaveDown: ['leave', 10, 19, null], leaveUp: ['leave', 11, 20, null], enterBelow: ['enter', 10, 21, 5], enterAbove: ['enter', 9, 20, 6], noneBelow: ['none', 10, 20, null], noneAbove: ['none', 10, 20, null], shiftUp: ['shift+1', 11, 21, null], shiftDown: ['shift-1', 9, 19, null] };
  ok(S(cases) === S(want), 'moveVerdict over the window [10, 20) → the window AFTER the move: both in ⇒ in-place · it left ⇒ leave (the rest kept) · it came in ⇒ enter at its place (the op carries the card) · across ⇒ shift ±1 · NEVER a re-read (r2 F4)', cases);
  const MI = QC.movedIndex;
  ok(typeof MI === 'function' && S([0, 3, 4, 5, 7, 9].map((i) => MI(i, 7, 3))) === S([0, 4, 5, 6, 3, 9]) && S([2, 3, 5, 6, 8].map((i) => MI(i, 3, 6))) === S([2, 6, 4, 5, 8]), 'movedIndex: the moved card takes `to`, the cards it crossed shift one the other way — the minimap markers follow their cards (r2 F3)');
});

// ── §2 THE SHOT ──
console.log('§2 THE SHOT — Enter mid-tool, Stop before the next tool call: the kept message is drawn BELOW the stop\'s rows');
let shotLive = null;
await guard('§2', () => {
  const { mm, ops } = live(SHOT());
  const o = order(mm);
  shotLive = o;
  const b = o.indexOf('B[kept]'), i1 = o.indexOf('i1'), i2 = o.indexOf('i2');
  ok(b > i1 && b > i2 && i1 > 0 && i2 > 0, 'THE OWNER\'S SHOT: the kept message\'s row is AFTER both interrupt rows (it was never read before them)', o);
  ok(S(o) === S(['A', 'tool', 'i1', 'I', 'i2', 'I', 'B[kept]']), '…and the whole order is the order the agent lived: the tool, the stop for tool use, the follow-up stopped on its init, then the message it has not read', o);
  ok(!ops.some((x) => x.op === 'move'), '…with no move op: it never left the tail (each later card was created ABOVE it)', ops.filter((x) => x.op === 'move'));
  // the person's next message: the kept one goes with it — directly above it, never below it
  mm.processLive(R.send('N the next message', 'm-n')); mm.processLive(R.running()); mm.processLive(R.init()); mm.processLive(R.said('reply N')); mm.processLive(R.result(false));
  const o2 = order(mm);
  ok(S(o2.slice(-3)) === S(['B[kept]', 'N', 'said:reply N']), 'the next message is drawn right BELOW the kept one (they reach the agent together) and the answer below both', o2);
  ok(mm.afloatIds().length === 0, '…and nothing is afloat once the next turn opened', mm.afloatIds());
  // two handed, both kept: in the order sent, below everything the stop drew
  const two = live([R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B first', 'm-b'), R.hand('handed', ['m-b']), R.send('C second', 'm-c'), R.hand('handed', ['m-c']),
    R.dropped({ kept: ['m-b', 'm-c'] }), R.toolResult('toolu_1', true), R.marker(true), R.result(true), R.init(), R.marker(false), R.result(true), R.idle()]);
  ok(S(order(two.mm)) === S(['A', 'tool', 'i1', 'I', 'i2', 'I', 'B[kept]', 'C[kept]']), 'two kept messages: both below the stop\'s rows, in the order sent', order(two.mm));
});

// ── §3 HANDED, READ AT THE TOOL RESULT ──
console.log('§3 handed, then read at the tool result: drawn where it entered — unchanged');
await guard('§3', () => {
  const { mm } = live([R.queue(), R.send('A run the slow command', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B the mid-turn message', 'm-b'), R.hand('handed', ['m-b']),
    R.toolResult('toolu_1'), R.hand('landed', ['m-b']), R.said('done after the tool'), R.result(false), R.idle()]);
  ok(S(order(mm)) === S(['A', 'tool', 'B[steered]', 'said:done after t']), 'below the tool card whose result carried it, above the answer that read it — «Steered» where it entered (the base\'s place too)', order(mm));
  // typed while the model was still streaming the text before its tool call: it entered at THAT tool's result
  const s = live([R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.send('B early', 'm-b'), R.hand('handed', ['m-b']), R.toolUse('toolu_1'),
    R.toolResult('toolu_1'), R.hand('landed', ['m-b']), R.said('answer'), R.result(false), R.idle()]);
  ok(S(order(s.mm)) === S(['A', 'tool', 'B[steered]', 'said:answer']), 'typed before the tool call was made: drawn below that call (the agent read it at its result), never above a call it had not seen', order(s.mm));
});

// ── §4 A TEXT-ONLY TURN ──
console.log('§4 handed during a text-only turn: it runs as a turn of its own, below the answer it never saw');
await guard('§4', () => {
  const { mm } = live([R.queue(), R.send('A a long text turn', 'm-a'), R.running(), R.init(), R.send('B the mid-turn message', 'm-b'), R.hand('handed', ['m-b']),
    R.said('reply A'), R.result(false), R.hand('own-turn', ['m-b']), R.init(), R.said('reply B'), R.result(false), R.idle()]);
  ok(S(order(mm)) === S(['A', 'said:reply A', 'B', 'said:reply B']), 'the turn ended before the agent took it: it opens its own turn — drawn after reply A, before reply B (the base drew it above reply A)', order(mm));
});

// ── §5 HELD, THEN STOP ──
console.log('§5 held (Alt+Enter), then Stop: «Removed» below the stop\'s records');
await guard('§5', () => {
  const { mm } = live([R.queue(), R.send('A run the slow command', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B held', 'm-b'), R.queueOf('m-b'), R.queued('m-b'),
    R.removed('m-b'), R.dropped({ items: ['m-b'] }), R.queue(), R.toolResult('toolu_1', true), R.marker(true), R.result(true), R.idle()]);
  ok(S(order(mm)) === S(['A', 'tool', 'i1', 'I', 'B[removed]']), 'a held row Stop put back never reached the agent: drawn below the stop for tool use and its «Interrupted» row', order(mm));
});

// ── §6 RODE A TOOL RESULT, THEN STOP ──
console.log('§6 it rode a tool result, then Stop: the model read it — back above the interrupt row');
await guard('§6', () => {
  const { mm, ops } = live([R.queue(), R.send('A run the slow command', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B the mid-turn message', 'm-b'), R.hand('handed', ['m-b']),
    R.toolResult('toolu_1'), R.dropped({ kept: ['m-b'] }), R.marker(false), R.result(true), R.hand('landed', ['m-b']), R.idle()]);
  ok(S(order(mm)) === S(['A', 'tool', 'B[steered]', 'i2', 'I']), 'the request after the tool result carried it (the wrapper\'s landed, once the window closed): drawn where it entered, ABOVE the stop\'s rows', order(mm));
  const moves = ops.filter((x) => x.op === 'move');
  const bId = mm.messages.find((m) => m.webuiMsgId === 'm-b')?.id;
  const at = mm.messages.indexOf(mm.get(bId));
  ok(moves.length === 1 && moves[0].id === bId && moves[0].before === mm.messages[at + 1].id && moves[0].from === mm.messages.length - 1 && moves[0].to === at && verdictOf(/^\[Request interrupted by user\]/.test(textOf(mm.messages[at + 1]))), 'ONE move op says it: {id, before, from, to} — from the tail (its last index) back to just above the interrupt row', { moves, at, n: mm.messages.length });
});

// ── §7 LIVE = REBUILD ──
console.log('§7 live = rebuild: the restart\'s records draw the order the live view drew');
await guard('§7', () => {
  const U = '00000000-0000-4000-8000-0000000000b0';
  // the merged record list a restart rebuilds from (src/session-store.js: the transcript in its order, the wrapper's buffer
  // records anchored after the transcript record before them — measured: probe/shot.mjs's «rebuild»): the copy where the
  // frame reached the wrapper, the CLI's own record of the frame between the stop for tool use and the follow-up it stopped
  const recs = [R.queue(), R.cliRecord('A run the slow command', '00000000-0000-4000-8000-0000000000a0'), R.running(), R.init(), R.toolUse('toolu_1'),
    R.copy('B the mid-turn message', 'm-b', U), R.hand('handed', ['m-b']), R.dropped({ kept: ['m-b'] }), R.toolResult('toolu_1', true), R.marker(true), R.result(true),
    R.cliRecord('B the mid-turn message', U), R.init(), R.marker(false), R.result(true), R.idle()];
  const mm = createMessageManager('claude', 'mo-rebuild');
  mm.convertHistory(recs);
  const below = (o) => o.indexOf('B[kept]') > o.lastIndexOf('i2') && o.lastIndexOf('i2') > o.indexOf('i1');
  ok(S(order(mm)) === S(shotLive) && verdictOf(below(order(mm))), 'the rebuild draws the live order — the kept message below both interrupt rows, ONE bubble (its copy, claimed by the CLI\'s record, never a second)', { rebuild: order(mm), live: shotLive });
  const viaAsync = createMessageManager('claude', 'mo-rebuild-a');
  return viaAsync.convertHistoryAsync(recs, { budgetMs: 1e9 }).then(() => ok(S(order(viaAsync)) === S(shotLive) && verdictOf(below(order(viaAsync))), '…and the time-sliced rebuild (convertHistoryAsync) the same', order(viaAsync)));
});

// ── §8 THE OPS SAY WHERE ──
console.log('§8 the ops say where: the client replays create.before / move into the server\'s order');
await guard('§8', () => {
  // a client model applying the live ops exactly as src/lib/chat-view.js does: a create with `before` is inserted before that
  // card (else appended), a move goes by moveVerdict over the window it holds (the whole list here: in place)
  const replay = (ops) => {
    const list = [];
    for (const op of ops) {
      if (op.op === 'create') { if (list.some((m) => m.id === op.message.id)) continue; const i = op.before ? list.findIndex((m) => m.id === op.before) : -1; if (i >= 0) list.splice(i, 0, op.message); else list.push(op.message); }
      else if (op.op === 'move') { const v = QC.moveVerdict({ from: op.from, to: op.to, start: 0, end: list.length }); if ((v && v.kind) !== 'in-place') return null; const i = list.findIndex((m) => m.id === op.id); const [m] = list.splice(i, 1); list.splice(op.to, 0, m); }
    }
    return list.map((m) => m.id);
  };
  for (const [name, recs] of [['the shot', SHOT()], ['the rider (§6)', [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B', 'm-b'), R.hand('handed', ['m-b']), R.toolResult('toolu_1'), R.dropped({ kept: ['m-b'] }), R.marker(false), R.result(true), R.hand('landed', ['m-b']), R.idle()]]]) {
    const { mm, ops } = live(recs, 'mo-ops');
    ok(S(replay(ops)) === S(mm.messages.map((m) => m.id)), `${name}: the client's replay of the live ops = the server's list, card for card`, { client: replay(ops), server: mm.messages.map((m) => m.id) });
    const creates = ops.filter((x) => x.op === 'create' && x.before);
    ok(gateOf(creates.every((x) => typeof x.at === 'number' && x.at >= 0)) && creates.length > 0, `${name}: each create placed above an afloat message carries {before, at}`, creates.map((x) => ({ before: x.before, at: x.at })));
  }
  const cv = read('src/lib/chat-view.js');
  ok(gateOf(/import \{ moveVerdict(?:, \w+)* \} from '\.\.\/queue-chips\.js';/.test(cv)) && gateOf(/\} else if \(op\.op === 'move'\) \{\n\s+this\._onMoveMessage\(op\);/.test(cv)) && verdictOf(/this\._onCreateMessage\(op\.message, op\.before \? op : null\);/.test(cv)),
    'chat-view routes `move` to _onMoveMessage and hands a create its {before, at}; the window rule is the PURE moveVerdict');
  ok(gateOf(/if \(beforeIdx >= 0 && beforeEl\.parentNode === this\._messageList\) this\._messageList\.insertBefore\(el, beforeEl\); else this\._messageList\.appendChild\(el\);/.test(cv)) && gateOf(/_reorderStale\(why\) \{[\s\S]{0,200}this\._seqPoisoned = true;[\s\S]{0,120}this\._reattach\(\);/.test(cv))
    && gateOf(/if \(this\._teleported\) \{ this\._moveInSlab\(op\); return; \}/.test(cv)) && gateOf(/if \(w\.kind === 'leave'\) \{/.test(cv)) && verdictOf(/if \(w\.kind === 'enter'\) \{/.test(cv)),
    '…inserts before the named card; a move is judged by moveVerdict (leave / enter drawn from the op\'s own card), a teleported slab by the ids it holds — the re-read is only for a malformed op, never a guessed position');
  ok(verdictOf(/messages\.every\(\(m, i\) => this\._messages\[i\]\?\.id === m\?\.id\)/.test(cv)), 'the reconnect no-op compares the WHOLE order (a card moved inside the slab is another slab)');
});

// ── §9 NOTHING ELSE MOVES ──
console.log('§9 nothing else moves');
await guard('§9', () => {
  // streaming assistant text while a message is afloat: the SAME card is edited (never a second card per record)
  const { mm } = live([R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.send('B mid', 'm-b'), R.hand('handed', ['m-b'])]);
  mm.processLive({ type: 'assistant', message: { id: 'msg_s', role: 'assistant', content: [{ type: 'text', text: 'part one' }] } });
  mm.processLive({ type: 'assistant', message: { id: 'msg_s', role: 'assistant', content: [{ type: 'text', text: 'part one and two' }] } });
  const texts = mm.messages.filter((m) => m.role === 'assistant').map(textOf);
  ok(S(texts) === S(['part one and two']) && order(mm).slice(-1)[0] === 'B[handed]', 'streaming text under an afloat message edits its ONE card (the last PLACED card, never the afloat bubble)', { texts, order: order(mm) });
  // the turn's meta (duration…) reaches the turn's cards — an afloat message at the tail is not where the turn began
  mm.processLive(R.result(false));
  mm.processLive({ type: 'system', subtype: 'turn_duration', duration_ms: 1234, message_count: 3 });
  const said = mm.messages.find((m) => m.role === 'assistant');
  ok(gateOf(said) && gateOf(said.meta) && gateOf(said.meta.turn) && said.meta.turn.durationMs === 1234, 'the result\'s turn meta reaches the turn\'s cards across an afloat message', said && said.meta);
  // RESTATED (B-f3d9 U1, 主开发 r9904 — the pin read «no harness but claude floats a message»): the float is ONE rule read
  // from the chip, never from a harness name. codex's normalizer still floats nothing (it has no `_placeByChip` caller — a
  // row of its own); the ACP normalizer (opencode, antigravity) floats ONLY a message its wrapper LISTS (§14 holds the scene)
  {
    let m = null; try { m = createMessageManager('codex', 'mo-codex'); } catch { m = null; }
    ok(gateOf(m) && gateOf(Array.isArray(m._afloat)) && m._afloat.length === 0 && typeof m._place === 'function', 'codex: the base placement exists and stays idle (its normalizer floats nothing — a row of its own)');
  }
  for (const h of ['opencode', 'antigravity']) {
    let m = null; try { m = createMessageManager(h, 'mo-' + h); } catch { m = null; }
    const idle = !!m && Array.isArray(m._afloat) && m._afloat.length === 0 && typeof m._place === 'function';
    if (m) {
      m.processLive({ type: 'acp', kind: 'user', msgId: 'm-x', content: [{ type: 'text', text: 'x' }], peer: null });
      m.processLive({ type: 'acp', kind: 'user', msgId: 'm-y', content: [{ type: 'text', text: 'y' }], peer: null });
    }
    const before = m ? m.afloatIds().length : -1;
    if (m) m.processLive({ type: 'acp', kind: 'queue_changed', items: [{ id: 'q-x', msgId: 'm-x', preview: 'x', kind: 'user' }], verbs: ['remove', 'reorder', 'edit'] });
    const x = m ? m.messages.find((y) => y.webuiMsgId === 'm-x') : null;
    ok(gateOf(idle) && before === 0 && gateOf(x) && S(m.afloatIds()) === S([x.id]) && m.messages[m.messages.length - 1] === x, `${h}: idle until its wrapper LISTS a message — then that one (only) is afloat at the tail (the chip's place, src/queue-chips.js; the ACP normalizer's \`_stampQueueChip\` reads it)`, m && { afloat: m.afloatIds(), order: m.messages.map((y) => y.webuiMsgId) });
  }
  {
    const body = (/\n  _stampQueueChip\(msgId, state, emit\) \{[\s\S]*?\n  \}\n/.exec(read('src/acp-message-manager.js')) || [''])[0];
    const code = body.replace(/\/\/[^\n]*/g, '');
    ok(gateOf(/this\._placeByChip\(msg, state\);/.test(code)) && !/\b(?:antigravity|opencode|agy|gemini)\b|backend|harnessId/i.test(code), 'the ACP chip places its bubble through the base\'s ONE reader (`_placeByChip`), and the method names no harness — the harness is a descriptor (its records), never a branch', code.slice(0, 600));
  }
  // THE CENSUS: every card writer places through `_place` — no bare push below the afloat block
  const pushes = (f) => (read(f).match(/messages\.push\(/g) || []).length;
  const mw = read('src/message-window.js'), nz = read('src/normalizers.js');
  ok(pushes('src/message-manager.js') === 0 && pushes('src/message-window.js') === 3 && gateOf(/_place\(msg, \{ afloat = false, startsTurn = false \} = \{\}\) \{\n\s+const f = this\._afloat;\n\s+if \(afloat\) \{ this\.messages\.push\(msg\);/.test(mw))
    && gateOf(/if \(b >= 0\) this\.messages\.splice\(b, 0, msg\); else this\.messages\.push\(msg\);/.test(mw))
    && (nz.match(/mm\.messages\.push\(/g) || []).length === 1 && verdictOf(/const placeIn = \(mm, msg\) => \{ if \(typeof mm\._place === 'function'\) mm\._place\(msg\); else mm\.messages\.push\(msg\); \};/.test(nz)),
    'every card writer places through _place: message-manager pushes nothing, message-window only inside _place (and _moveBefore re-placing a card it holds), the normalizers\' card placers through placeIn', { mm: pushes('src/message-manager.js'), mw: pushes('src/message-window.js') });
});

// ── §10 THE CHIP'S WORDS ──
console.log('§10 the kept chip says what happens next (en / zh / ja)');
await guard('§10', () => {
  const rend = read('src/lib/chat-renderers.js'), zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const L = 'Unread when stopped — goes with your next message';
  // B-fcd6 (主开发 r5807 / r5988 (b)): the title promises no more than the code does — the next request the agent sends carries it
  // (the person's, a frame VibeSpace writes, or a CLI that states no turn word); never «a notice that wakes it», never «no turn of its
  // own before yours» (scripts/test-claude-steer.mjs §8d holds the law)
  const T = 'Stop came before the agent read it. It stays in the conversation, and the next request the agent sends carries it — so there is no need to send it again';
  ok(gateOf(rend.includes(`state === 'kept' ? t('${L}')`)) && gateOf(rend.includes(`state === 'kept' ? t('${T}')`)) && !rend.includes("t('Stays with the stopped turn')"), 'the label says the agent had not read it and where it goes; the title says when it arrives and that nothing needs resending', L);
  const zhL = new RegExp(`\\n  "${L}": "停止时未读 · 随你的下一条消息送达",`), jaL = new RegExp(`\\n  "${L}": "停止時は未読 · 次のメッセージと一緒に届きます",`);
  ok(gateOf(zhL.test(zh)) && gateOf(jaL.test(ja)) && gateOf(zh.includes(`"${T}": "${zhSays('Stop came before the agent read it. It stays in the conversation, and the next request the agent sends carries it — so there is no need to send it again').split('。')[0]}。`)) && verdictOf(ja.includes(`"${T}": "エージェントが読む前に停止しました。`)), 'zh + ja carry both new keys (the label and the title)');
  ok(!zh.includes('"Stays with the stopped turn"') && !ja.includes('"Stays with the stopped turn"'), 'the retired label left both dictionaries');
  ok(![rend, zh, ja].some((t) => t.includes('a notice that wakes it') || t.includes('starts no turn of its own before yours')), 'the retired titles (one promised «a notice that wakes it», one «no turn of its own before yours») left the renderer and both dictionaries');   // stale-pins: kept — an absence check
});

// ── §11 ROUND 2 (the r1 acceptance of 92943cdb1) ──
console.log('§11 round 2: each finding of the r1 acceptance, as a leg (RED on 92943cdb1 by name)');
const userTurns = (mm) => mm.turnMap().filter((t) => t.role === 'user').map((t) => (t.preview || '').slice(0, 1));
await guard('§11 M1', () => {
  // the rider the CLI still held: it rode the tool result, Stop named it KEPT, a follow-up was stopped — then the next message
  const recs = [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B rode then kept', 'm-b'), R.hand('handed', ['m-b']),
    R.toolResult('toolu_1'), R.dropped({ kept: ['m-b'] }), R.marker(false), R.result(true), R.init(), R.marker(false), R.result(true), R.idle()];
  const { mm, ops } = live(recs, 'mo-m1');
  mm.processLive(R.send('N the next message', 'm-n')); mm.processLive(R.running()); mm.processLive(R.init()); mm.processLive(R.said('reply N')); mm.processLive(R.result(false));
  ok(S(order(mm)) === S(['A', 'tool', 'i2', 'I', 'i2', 'I', 'B[kept]', 'N', 'said:reply N']) && !ops.some((o) => o.op === 'move'), 'M1 RIDING-BUT-KEPT: a message that rode a tool result and was then named KEPT stays below BOTH interrupt rows when the next message comes — 0 move ops (its ride facts are void: the agent never read it)', { order: order(mm), moves: ops.filter((o) => o.op === 'move').map((o) => [o.from, o.to]) });
  const rb = createMessageManager('claude', 'mo-m1-rb');
  rb.convertHistory([...recs, R.send('N the next message', 'm-n'), R.running(), R.init(), R.said('reply N'), R.result(false)]);
  ok(S(order(rb)) === S(order(mm)), '…and a rebuild of the same records draws the same order', order(rb));
});
await guard('§11 M2', () => {
  // Alt+Enter hold during a tool, then two text cards: both end 'complete' with their edit ops — live and rebuild
  const recs = [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B held', 'm-b'), R.queueOf('m-b'), R.queued('m-b'),
    R.toolResult('toolu_1'), R.said('now I will run another'), R.toolUse('toolu_2'), R.toolResult('toolu_2'), R.said('final answer'), R.result(false), R.idle()];
  const { mm, ops } = live(recs, 'mo-m2');
  const said = mm.messages.filter((m) => m.role === 'assistant').map((m) => [textOf(m).slice(0, 12), m.status]);
  const completes = ops.filter((o) => o.op === 'edit' && o.fields && o.fields.status === 'complete' && mm.get(o.id)?.role === 'assistant').length;
  ok(said.length === 2 && gateOf(said.every(([, st]) => st === 'complete')) && completes === 2, 'M2 a text card created while a message is afloat ends \'complete\' — the streaming finalize never stops at the afloat bubble (2 status edits sent)', { said, completes });
  const rb = createMessageManager('claude', 'mo-m2-rb'); rb.convertHistory(recs);
  ok(verdictOf(rb.messages.filter((m) => m.role === 'assistant').every((m) => m.status === 'complete')), '…and the rebuild\'s text cards are complete too', rb.messages.filter((m) => m.role === 'assistant').map((m) => m.status));
});
await guard('§11 F3', () => {
  // the person's message keeps its own turn in the minimap / TOC (the server's turnMap = what a reload draws)
  const shapes = {
    'held then drained': [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B held', 'm-b'), R.queueOf('m-b'), R.queued('m-b'), R.toolResult('toolu_1'), R.said('answer A'), R.result(false), R.queue(), R.init(), R.said('reply B'), R.result(false), R.idle()],
    'text-only turn': [R.queue(), R.send('A a long text turn', 'm-a'), R.running(), R.init(), R.send('B mid', 'm-b'), R.hand('handed', ['m-b']), R.said('reply A'), R.result(false), R.hand('own-turn', ['m-b']), R.init(), R.said('reply B'), R.result(false), R.idle()],
    'Enter before the tool call': [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.send('B early', 'm-b'), R.hand('handed', ['m-b']), R.toolUse('toolu_1'), R.toolResult('toolu_1'), R.hand('landed', ['m-b']), R.said('answer'), R.result(false), R.idle()],
  };
  for (const [name, recs] of Object.entries(shapes)) {
    const { mm } = live(recs, 'mo-f3');
    const rb = createMessageManager('claude', 'mo-f3-rb'); rb.convertHistory(recs);
    ok(S(userTurns(mm)) === S(['A', 'B']) && S(userTurns(rb)) === S(['A', 'B']), `F3 ${name}: the minimap / TOC keep the person's message as its own turn — live and rebuilt (a card placed above it belongs to the running turn)`, { live: userTurns(mm), rebuild: userTurns(rb) });
  }
  const cvm = read('src/lib/chat-minimap.js');
  ok(gateOf(/shiftFrom\(at\) \{/.test(cvm)) && gateOf(/moveCard\(from, to\) \{[\s\S]{0,300}movedIndex\(t\.startIdx, from, to\)/.test(cvm)) && gateOf(/insertTurn\(turn, total\) \{/.test(cvm))
    && gateOf(/this\._chatMinimap\?\.moveCard\?\.\(from, to\);/.test(read('src/lib/chat-view.js'))) && verdictOf(/if \(beforeIdx >= 0\) this\._chatMinimap\?\.shiftFrom\?\.\(this\._windowStart \+ beforeIdx\);/.test(read('src/lib/chat-view.js'))),
    'F3 live: a marker follows its card — an insert above shifts the markers below it, a move carries the marker (movedIndex), a user card inserted above later turns takes its place (the browser leg measures it)');
});
await guard('§11 m5', () => {
  const cv = read('src/lib/chat-view.js'), zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const K = '{k} message(s) unread when stopped — they go with your next message';
  ok(gateOf(cv.includes(`t('${K}', { k: op.kept })`)) && gateOf(zh.includes(`"${K}": "{k} 条消息停止时未读 · 随你的下一条消息送达",`)) && gateOf(ja.includes(`"${K}": "{k} 件のメッセージは停止時に未読 · 次のメッセージと一緒に届きます",`)) && ![cv, zh, ja].some((x) => x.includes('you sent into the turn stay with it')),
    'm5 Stop\'s toast says what the chip says — unread when stopped, goes with the next message (en / zh / ja); the retired words left every file');
});
await guard('§11 m6', () => {
  const SM = require(path.join(REPO, 'src/search-model.js'));
  // the live index's walk after every record (the hub's flushLive loop): every card the turn drew is sent while a message is afloat
  const mm = createMessageManager('claude', 'mo-m6');
  const cur = { from: 0, sent: new Set() };
  const flush = () => { const w = SM.liveWalk(mm.messages, Math.min(cur.from, mm.messages.length), cur.sent, mm._afloat.length); for (const i of w.send) cur.sent.add(mm.messages[i].id); cur.from = w.from; };
  for (const r of [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B held', 'm-b'), R.queueOf('m-b'), R.queued('m-b'), R.toolResult('toolu_1'), R.toolUse('toolu_2'), R.toolResult('toolu_2'), R.said('final answer'), R.result(false)]) { mm.processLive(r); flush(); }
  const missing = mm.messages.filter((m) => (!m.status || m.status === 'complete') && !cur.sent.has(m.id)).map((m) => m.role + ':' + textOf(m).slice(0, 14));
  ok(typeof SM.liveWalk === 'function' && missing.length === 0, 'm6 the live search index sends every card inserted above an afloat message (its cursor never passes the afloat block)', missing);
  ok(verdictOf(/const walk = M\.liveWalk\(msgs, Math\.max\(0, Math\.min\(idxOf\(mm, w\.at\), msgs\.length\)\), cur\.sent, Array\.isArray\(mm\._afloat\) \? mm\._afloat\.length : 0, cur\.walked,\n/.test(read('src/server/search-index.js'))), '…the hub\'s portion walks with that rule (E8 cut (i): its cursor a position in the epoch, read as a list index here)');
});
await guard('§11 m7', () => {
  // a send INSIDE the Stop window (after the stop's first result, before the follow-up's interrupt) — the wrapper HOLDS it
  const { mm } = live([...SHOT().slice(0, 11), R.send('C inside the window', 'm-c'), R.queueOf('m-c'), R.queued('m-c'), R.init(), R.marker(false), R.result(true), R.idle(), R.queue(), R.init(), R.said('reply C'), R.result(false)], 'mo-m7');
  ok(S(order(mm)) === S(['A', 'tool', 'i1', 'I', 'i2', 'I', 'B[kept]', 'C', 'said:reply C']), 'm7 a message sent inside the Stop window is held — the kept message stays below BOTH interrupt pairs, the held one right below it (measured with the real wrapper: probe/shot.mjs window2)', order(mm));
});
await guard('§11 m8', () => {
  // a history conversion emits no op — not even after a replay() inside it (normalizers.js placeOwnRecord ← beforeRecord)
  const mm = createMessageManager('claude', 'mo-m8');
  const ops = []; mm.onOp((o) => ops.push(o.op));
  return mm.convertHistoryAsync([R.copy('B', 'm-b', '00000000-0000-4000-8000-0000000000b8'), R.hand('handed', ['m-b']), R.toolUse('toolu_1'), R.toolResult('toolu_1'), R.dropped({ kept: ['m-b'] }), R.marker(false), R.result(true), R.hand('landed', ['m-b'])], {
    budgetMs: 1e9, beforeRecord: (r) => { if (r.type === 'queue_dropped') mm.replay({ type: 'system', subtype: 'informational', content: 'x' }); },
  }).then(() => ok(ops.length === 0 && mm._live === true, 'm8 a replay() inside a history conversion restores the PRIOR live flag — the conversion emits no move op; live again after it', ops));
});
await guard('§11 m10', () => {
  const N = require(path.join(REPO, 'src/normalizers.js'));
  const { mm, ops } = live([R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B handed', 'm-b'), R.hand('handed', ['m-b'])], 'mo-m10');
  mm.artifactSlab = { slabFirstAt: 1, slabLastAt: Date.now() + 3600e3 };
  const n0 = ops.length;
  N.placeArtifactCard(mm, { type: 'artifact', key: '/tmp/x.md', firstAt: Date.now() + 10, path: '/tmp/x.md' }, { emit: true, rebuilt: true });
  const made = ops.slice(n0).filter((o) => o.op === 'create');
  ok(made.length === 1 && made[0].before === mm.messages[mm.messages.length - 1].id && order(mm).slice(-1)[0] === 'B[handed]', 'm10 a deliverable card drained from the rebuild queue while a message is afloat is placed above it AND emitted live (create + before)', made.map((o) => ({ before: o.before, at: o.at })));
});
await guard('§11 r1', () => {
  // the real CLI's interrupted result carries no words (2.1.312 measured: `result` absent on error_during_execution) ⇒ «Interrupted» alone
  const { mm } = live([R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), { type: 'result', subtype: 'error_during_execution', is_error: true, session_id: SID, errors: ['[ede_diagnostic] result_type=user'] }]);
  const row = mm.messages.find((m) => m.role === 'system' && /^Interrupted/.test(textOf(m)));
  ok(gateOf(row) && textOf(row) === 'Interrupted', 'r1 the interrupted row the real CLI writes reads «Interrupted» alone — it never names a message below it (the stand-in now writes the measured shape)', row && textOf(row));
  ok(verdictOf(/\.\.\.\(interrupted \? \{\} : \{ result: busy\.text \}\)/.test(read('scripts/fixtures/claude-stand-in-cli.cjs'))), '…the stand-in CLI writes the same shape');
});

// ── §12 ROUND 3 (the r2 acceptance of 6c7d4d7ca) ──
console.log('§12 round 3: the r2 acceptance\'s minors (RED on 6c7d4d7ca by name)');
await guard('§12 m12', () => {
  // two sends inside the Stop window, both held, then a second Stop (the real wrapper's records: probe/shot3.mjs w2stop2two)
  const q2 = (ids) => ({ type: 'queue_changed', items: ids.map((m) => ({ id: 'q-' + m, msgId: m, text: 'x' })), verbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'] });
  const recs = [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B mid', 'm-b'), R.hand('handed', ['m-b']),
    R.dropped({ kept: ['m-b'] }), R.toolResult('toolu_1', true), R.marker(true), R.result(true),
    R.send('C in the window', 'm-c'), q2(['m-c']), R.queued('m-c'), R.send('D in the window', 'm-d'), q2(['m-c', 'm-d']), R.queued('m-d'),
    R.removed('m-c'), R.removed('m-d'), { type: 'queue_dropped', dropId: 'd2', by: 'stop', turnId: null, items: [{ id: 'q-m-c', msgId: 'm-c', ts: 1, text: 'x' }, { id: 'q-m-d', msgId: 'm-d', ts: 1, text: 'x' }] }, R.queue(),
    R.init(), R.marker(false), R.result(true), R.idle()];
  const { mm } = live(recs, 'mo-m12');
  // the restart's records: the wrapper's copies where the frames reached it (afloat from there), the same wire records
  const rbRecs = recs.map((r) => (r._fromWebui && ['m-b', 'm-c', 'm-d'].includes(r.msgId) ? R.copy(r.message.content, r.msgId, '00000000-0000-4000-8000-0000000' + { 'm-b': '000b1', 'm-c': '000c1', 'm-d': '000d1' }[r.msgId]) : r)).filter((r) => !(r._fromWebui && r.msgId === 'm-a'));
  const rb = createMessageManager('claude', 'mo-m12-rb'); rb.convertHistory(rbRecs);
  const tailOf = (o) => o.slice(o.lastIndexOf('I') + 1);
  ok(S(tailOf(order(mm))) === S(['B[kept]', 'C[removed]', 'D[removed]']) && S(tailOf(order(rb))) === S(tailOf(order(mm))), 'm12 two sends held inside the Stop window + a second Stop: the unread block keeps the order SENT — B, C, D — live and after a restart (a re-float goes back to its place, never behind a message sent after it)', { live: order(mm), rebuild: order(rb) });
});
await guard('§12 m13', () => {
  // the live index over EVERY two-flush schedule of: a send that opens a turn after a result, its «queued» chip re-floats it,
  // a peer card placed above it (the acceptance's m6e set — 153 schedules)
  const SM = require(path.join(REPO, 'src/search-model.js'));
  const PEER = { peer: true };
  const recs = [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.said('reply A'), R.result(false),
    R.send('C after the result', 'm-c'), R.queueOf('m-c'), R.queued('m-c'), PEER, R.init(), R.said('follow-up text'), R.result(false), R.queue(), R.init(), R.said('reply C'), R.result(false)];
  let runs = 0, bad = 0, ex = null;
  for (let a = 0; a < recs.length; a++) for (let b = a; b < recs.length; b++) {
    const mm = createMessageManager('claude', 'mo-m13'); const cur = { from: 0, sent: new Set() };
    const flush = () => { const w = SM.liveWalk(mm.messages, Math.min(cur.from, mm.messages.length), cur.sent, mm._afloat.length); for (const i of w.send) cur.sent.add(mm.messages[i].id); cur.from = w.from; };
    recs.forEach((r, k) => { if (r === PEER) mm.injectPeerCard({ fromName: 'peer-x', text: 'a peer wrote this searchable line' }); else mm.processLive(JSON.parse(JSON.stringify(r))); if (k === a || k === b) flush(); });
    flush(); runs++;
    const miss = mm.messages.filter((m) => !cur.sent.has(m.id) && (!m.status || m.status === 'complete') && SM.textOf(m));
    if (miss.length) { bad++; ex = ex || { at: [a, b], miss: miss.map((m) => m.role + ':' + SM.textOf(m).slice(0, 24)) }; }
  }
  ok(runs === 153 && bad === 0, `m13 the live search index misses nothing over all ${runs} two-flush schedules (a message re-floated after a flush pulls the walk back to the block's start)`, { bad, ex });
});

// ── §13 ROUND 4 (the r3 verifier of c771b00d1) ──
console.log('§13 round 4: the r3 verifier\'s findings (RED on c771b00d1 by name)');
await guard('§13 m12', () => {
  // a send held inside the Stop window, then two + a second Stop: the block is right with NO cancelling pair of moves
  const q2 = (ids) => ({ type: 'queue_changed', items: ids.map((m) => ({ id: 'q-' + m, msgId: m, text: 'x' })), verbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'] });
  const head = [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.send('B mid', 'm-b'), R.hand('handed', ['m-b']), R.dropped({ kept: ['m-b'] }), R.toolResult('toolu_1', true), R.marker(true), R.result(true)];
  const one = live([...head, R.send('C in the window', 'm-c'), q2(['m-c']), R.queued('m-c'), R.init(), R.marker(false), R.result(true), R.idle()], 'mo-m12a');
  const two = live([...head, R.send('C', 'm-c'), q2(['m-c']), R.queued('m-c'), R.send('D', 'm-d'), q2(['m-c', 'm-d']), R.queued('m-d'), R.removed('m-c'), R.removed('m-d'),
    { type: 'queue_dropped', dropId: 'd2', by: 'stop', turnId: null, items: [{ id: 'q-m-c', msgId: 'm-c', ts: 1, text: 'x' }, { id: 'q-m-d', msgId: 'm-d', ts: 1, text: 'x' }] }, R.queue(), R.init(), R.marker(false), R.result(true), R.idle()], 'mo-m12b');
  const mv = (x) => x.ops.filter((o) => o.op === 'move').length;
  ok(mv(one) === 0 && mv(two) <= 2 && S(order(two.mm).slice(-3)) === S(['B[kept]', 'C[removed]', 'D[removed]']), 'm12 no cancelling pair of moves: one send held inside the Stop window = 0 moves (6c7d4d7ca 0), two + a second Stop ≤ 2 (6c7d4d7ca 2) — the block already in the order sent moves nothing', { one: mv(one), two: mv(two), order: order(two.mm) });
});
await guard('§13 m13', () => {
  // the hub's flush (search-index flushLive): 12 000 complete cards on a fresh cursor, a batch the hub gives up (taken back out of
  // `sent`, left to the backfill: a portion refused six times, today) — then 3 new cards, one flush each
  const SM = require(path.join(REPO, 'src/search-model.js'));
  const MAX = 10000;
  const msgs = Array.from({ length: 12000 }, (_, i) => ({ id: 'c' + i, role: 'assistant', status: 'complete', content: [{ type: 'text', text: 'card ' + i }] }));
  const cur = { from: 0, sent: new Set(), walked: new Set() }; let dropped = 0; const indexed = []; const walkedPerFlush = [];
  const flush = () => { const w = SM.liveWalk(msgs, Math.min(cur.from, msgs.length), cur.sent, 0, cur.walked); for (const id of (w.passed || [])) cur.walked.add(id); const out = w.send.map((i) => msgs[i].id); for (const id of out) cur.sent.add(id); cur.from = w.from; walkedPerFlush.push(out.length); if (out.length > MAX) { for (const id of out) cur.sent.delete(id); dropped += out.length; } else indexed.push(...out); };
  flush();
  for (let k = 0; k < 3; k++) { msgs.push({ id: 'new' + k, role: 'assistant', status: 'complete', content: [{ type: 'text', text: 'new ' + k }] }); flush(); }
  ok(S(walkedPerFlush) === S([12000, 1, 1, 1]) && S(indexed) === S(['new0', 'new1', 'new2']) && dropped === 12000, 'm13 after one flush whose cards were given up, each next flush walks only the card placed since — 3/3 new cards indexed; those given up wait for the backfill, never walked again at every flush', { walkedPerFlush, indexed, dropped });
  ok(gateOf(/cur\.walked\.add\(id\)/.test(read('src/server/search-index.js'))) && verdictOf(/walked: new Set\(\)/.test(read('src/server/search-index.js'))), '…and the hub\'s walk keeps that set (what is given up leaves `sent` and stays in `walked`)');
});
await guard('§13 a failed call', () => {
  // B-54e3 (主开发 r15240, the judge's must 5): A FAILED CALL IS NOT AN OPEN ONE. The walk passed «complete» only, so the first failed
  // call of a conversation held the cursor for good and every later flush walked every card after it again. The hub's flush (flushLive)
  // over a list that counts the cards it is asked for; `prev` = the same flush over a copy of search-model.js with the rule taken back
  const file = path.join(REPO, 'src/search-model.js'), SM = require(file);
  const copy = { exports: {} };
  new Function('require', 'module', 'exports', anchored(fs.readFileSync(file, 'utf8'), "const FINAL_STATES = Object.freeze(['complete', 'error', 'interrupted']);", () => "const FINAL_STATES = ['complete'];", '§13 a failed call: the old rule'))((x) => require(x.startsWith('.') ? path.join(REPO, 'src', x) : x), copy, copy.exports);
  const hub = (W) => {
    const cur = { from: 0, sent: new Set(), walked: new Set() };
    return (msgs, afloat = 0) => {
      const looked = new Set(), list = new Proxy(msgs, { get: (t, k) => { if (typeof k === 'string' && /^\d+$/.test(k)) looked.add(k); return t[k]; } });
      const w = W.liveWalk(list, Math.min(cur.from, msgs.length), cur.sent, afloat, cur.walked);
      for (const id of w.passed) cur.walked.add(id);
      const ids = w.send.map((i) => msgs[i].id);
      for (const id of ids) cur.sent.add(id);
      cur.from = w.from;
      return { ids, looked: looked.size, from: w.from };
    };
  };
  const said = (id, status = 'complete') => ({ id, role: 'assistant', status, content: [{ type: 'text', text: 'words of ' + id }] });
  const call = (id, status) => ({ id, role: 'tool', status, content: [{ type: 'tool_call', toolCallId: id, toolName: 'Bash', input: {} }] });
  const tenth = (status) => [...Array.from({ length: 9 }, (_, i) => said('a' + i)), call('t', status), ...Array.from({ length: 5000 }, (_, i) => said('b' + i))];
  const second = (W, status) => { const msgs = tenth(status), flush = hub(W), one = flush(msgs); msgs.push(said('n0'), said('n1'), said('n2')); const two = flush(msgs); return { one: one.ids.length, two: two.ids, looked: two.looked, from: two.from }; };
  // the walk looks at the new cards and at the ONE card before its cursor (its step back)
  for (const how of ['error', 'interrupted']) {
    const now = second(SM, how), prev = second(copy.exports, how);
    ok(now.one === 5010 && S(now.two) === S(['n0', 'n1', 'n2']) && now.looked === 4 && now.from === 5013, `a call that ended «${how}» at card 10 and 5 000 cards after it: the second flush looks at the 3 new cards (and the one before them), not at the 5 000`, now);
    ok(S(prev.two) === S(['n0', 'n1', 'n2']) && prev.looked > 5000 && prev.from === 9, `…CONTROL («${how}»): with «complete» alone as the ended state the same flush looks at every card after the call, and its cursor stays at the call`, prev);
  }
  // an OPEN card still holds the cursor, and what it says late is still sent — a failed call before it does not
  const msgs = [said('a0'), call('bad', 'error'), said('a1'), call('open', 'pending'), said('text', 'streaming'), said('a2')], flush = hub(SM), one = flush(msgs);
  msgs[3].status = 'complete'; msgs[4].status = 'complete'; msgs.push(said('a3'));
  const two = flush(msgs);
  ok(S(one.ids) === S(['a0', 'bad', 'a1', 'a2']) && one.from === 3 && S(two.ids) === S(['open', 'text', 'a3']) && two.from === 7, '…an open call and a card still written hold the cursor as before (a failed call above them does not): each is sent once it has ended', { one, two });
  const odd = hub(SM)([said('a0'), said('odd', 'a-word-of-tomorrow'), said('a1')]);
  ok(odd.from === 1 && S(odd.ids) === S(['a0', 'a1']), '…a state the list does not know is open: it holds the cursor, its words wait', odd);
  // the unread block at the tail: the cursor never passes it, whatever failed above
  const held = [...tenth('error'), said('u0'), said('u1')], walk = hub(SM), first = walk(held, 2);
  held.splice(5010, 0, said('above'));
  const next = walk(held, 2);
  ok(first.from === 5010 && S(next.ids) === S(['above']) && next.looked <= 4 && next.from === 5011, '…the two unread messages at the tail still hold the cursor: a card placed above them is sent at the next flush, with the 5 000 left alone', { first: first.from, next });
  // the real manager's card of a failed call, then 30 calls that went well (a card each: a running turn's text pieces go on in ONE card)
  const mm = createMessageManager('claude', 'mo-failed'), over = { now: hub(SM), prev: hub(copy.exports) }, last = {};
  const step = () => { for (const k of ['now', 'prev']) last[k] = over[k](mm.messages, mm._afloat.length); };
  for (const r of [R.queue(), R.send('A go', 'm-a'), R.running(), R.init(), R.toolUse('toolu_1'), R.toolResult('toolu_1', true), ...Array.from({ length: 30 }, (_, i) => [R.toolUse('toolu_w' + i), R.toolResult('toolu_w' + i)]).flat()]) { mm.processLive(r); step(); }
  const at = mm.messages.findIndex((m) => m.role === 'tool' && m.status === 'error'), end = mm.messages.length - mm._afloat.length;
  ok(at > 0 && end >= at + 30 && last.now.from === end && last.now.looked <= 4 && last.prev.from === at && last.prev.looked > 30, '…and over the claude manager\'s own cards: its failed call holds nothing (CONTROL: with the old rule the cursor stands at that call)', { at, end, now: last.now, prev: last.prev });
  // a word a manager writes on a card is one the walk knows: ended, or one of the two open ones — else its card would hold the cursor for good
  const OPEN = ['pending', 'streaming'];
  const wordsOf = (src) => [...src.matchAll(/\brole: [^,\n]+,\s*status: ([^,\n]+)|\b(?:existing\.status|nextStatus) = ([^;\n]+)/g)].flatMap((m) => [...(m[1] || m[2]).matchAll(/(?:^|[?:(]\s*)'([^']+)'/g)].map((w) => w[1]));
  const managers = ['src/message-manager.js', 'src/codex-message-manager.js', 'src/acp-message-manager.js', 'src/normalizers.js'].map(read);
  const words = [...new Set(managers.flatMap(wordsOf))].sort(), strange = (list) => list.filter((w) => !SM.FINAL_STATES.includes(w) && !OPEN.includes(w));
  ok(S(words) === S(['complete', 'error', 'interrupted', 'pending', 'streaming']) && strange(words).length === 0 && S(strange(wordsOf("this._create({ role: 'tool', status: ok ? 'complete' : 'failed', content: [] })"))) === S(['failed']), '…every state the managers write on a card is one the walk knows (three ended, two open); a new word is named here', words);
  ok(gateOf(read('src/server/search-index.js').includes('if (!cur.sent.has(m.id) && M.isFinal(m) && put(m)) cur.sent.add(m.id);')), '…and the hub\'s portion asks the same rule for a card it sends again');
});

// ── §14 B-f3d9 U1 (主开发 r9904): THE ACP ROAD — the chat's order is the order the agent lived ──
// The owner, in Antigravity: the agent kept running, a message was pushed in, the agent SEEMED to have it, yet the page said
// queued. True records, an untrue story: the wrapper held it (agy takes no input mid-turn; a turn with subagents stays open
// until each is done), but the bubble was drawn where it was SENT and every card the agent made afterwards was drawn below
// it. The records below are the agy wrapper's TODAY (data/bin/agy-wrapper.js — untouched by this unit): the hub's preview +
// the wrapper's `user` record, queue_changed (publishQueue: the whole queue at every change), queued_input, prompt_start,
// agent message chunks keyed by step, an invoke_subagent row and its `subagent` card, prompt_end; the drain un-lists a
// message right before its prompt_start. ONE rule, the harness a descriptor: the ACP normalizer places by the chip exactly as
// the claude one does (src/message-window.js `_placeByChip` ← src/queue-chips.js `place`). RED on 278f98778: the bubble by its
// send time (the ACP `_stampQueueChip` never placed; a bubble's arrival closed the running turn's text).
console.log('§14 B-f3d9 U1: an ACP harness that queues — the order the agent lived (agy-shaped records, as the wrapper writes them today)');
const ACID = '9c0f0000-0000-4000-8000-0000000000a1';
const AGY_VERBS = ['remove', 'steer', 'reorder', 'edit'];
const A = {
  // the hub's preview (src/adapters/acp.js _buildUserPreview) and the wrapper's own `user` record: one bubble, joined by msgId
  preview: (text, msgId) => ({ type: 'acp', kind: 'user', msgId, content: [{ type: 'text', text }], peer: null, _fromWebui: true }),
  user: (text, msgId) => ({ type: 'acp', kind: 'user', msgId, content: [{ type: 'text', text }], peer: null }),
  start: (n) => ({ type: 'acp', kind: 'prompt_start', promptId: `p${n}-4242`, blocks: 1 }),
  end: (n, stopReason = 'end_turn') => ({ type: 'acp', kind: 'prompt_end', promptId: `p${n}-4242`, stopReason, error: null }),
  chunk: (step, text) => ({ type: 'acp', kind: 'update', sessionId: ACID, update: { sessionUpdate: 'agent_message_chunk', messageId: `${ACID}:${step}`, content: { type: 'text', text } } }),
  spawn: (step) => ({ type: 'acp', kind: 'update', sessionId: ACID, update: { sessionUpdate: 'tool_call', toolCallId: `${ACID}:${step}`, title: 'invoke_subagent', kind: 'other', status: 'in_progress', rawInput: { Role: 'reviewer', TypeName: 'self' } } }),
  sub: (step, subId, status = 'running') => ({ type: 'acp', kind: 'subagent', subId, toolCallId: `${ACID}:${step}`, status, role: 'reviewer ' + subId, typeName: 'self', task: 'review part ' + subId, spawnStep: step, startedAt: 1, steps: 1 }),
  queue: (...msgIds) => ({ type: 'acp', kind: 'queue_changed', items: msgIds.map((m) => ({ id: 'q-' + m, msgId: m, preview: m, text: m, ts: 1, kind: 'user', from: null })), turn_id: 'p1-4242', verbs: AGY_VERBS, fresh: true }),
  queued: (msgId) => ({ type: 'acp', kind: 'queued_input', msg_id: msgId, turn_id: 'p1-4242' }),
};
const aLabel = (m) => {
  const t = textOf(m);
  if (m.role === 'user') return t.slice(0, 1) + (m.queueState ? `[${m.queueState}]` : '');
  if (m.role === 'tool') return m.taskInfo && m.taskInfo.subId ? 'sub:' + m.taskInfo.subId : 'tool';
  if (m.role === 'assistant') return 'said:' + t.slice(0, 10);
  return /^Interrupted/.test(t) ? 'I' : 'sys:' + t.slice(0, 10);
};
const aOrder = (mm) => mm.messages.map(aLabel);
const clone = (r) => JSON.parse(JSON.stringify(r));
const idsOf = (mm) => mm.messages.map((m) => m.id);
function liveA(records, id = 'mo-acp', harness = 'antigravity') {
  const mm = createMessageManager(harness, id);
  const ops = []; mm.onOp((o) => { if (o.op !== 'meta') ops.push(o); });
  for (const r of records) mm.processLive(clone(r));
  return { mm, ops };
}
/** The client's model of the live ops (src/lib/chat-view.js: a create with `before` goes before that card, a move by moveVerdict). */
const replayA = (ops) => {
  const list = [];
  for (const op of ops) {
    if (op.op === 'create') { if (list.some((m) => m.id === op.message.id)) continue; const i = op.before ? list.findIndex((m) => m.id === op.before) : -1; if (i >= 0) list.splice(i, 0, op.message); else list.push(op.message); }
    else if (op.op === 'move') { const v = QC.moveVerdict({ from: op.from, to: op.to, start: 0, end: list.length }); if ((v && v.kind) !== 'in-place') return null; const i = list.findIndex((m) => m.id === op.id); const [m] = list.splice(i, 1); list.splice(op.to, 0, m); }
  }
  return list.map((m) => m.id);
};
// THE SCENE: a turn starts two subagents; M is sent while it runs (the wrapper queues it); the turn goes on; it ends; the
// drain un-lists M (right before its prompt_start) and M's own turn answers it
const HEAD = () => [A.preview('A start two reviewers', 'm-a'), A.user('A start two reviewers', 'm-a'), A.start(1), A.chunk(2, 'Starting two reviewers'), A.spawn(3), A.sub(3, 's1')];
const SENT = (msgId = 'm-m', text = 'M the mid-turn message') => [A.preview(text, msgId), A.user(text, msgId), A.queue(msgId), A.queued(msgId)];
const SINCE = () => [A.spawn(5), A.sub(5, 's2'), A.sub(3, 's1', 'completed'), A.chunk(7, 'Both reviewers reported')];
const SCENE = () => [...HEAD(), ...SENT(), ...SINCE()];
const LAND = () => [A.end(1), A.queue(), A.start(2), A.chunk(9, 'reply to M'), A.end(2)];
const MID_ORDER = ['A', 'said:Starting t', 'sub:s1', 'sub:s2', 'said:Both revie', 'M[queued]'];
const END_ORDER = ['A', 'said:Starting t', 'sub:s1', 'sub:s2', 'said:Both revie', 'M', 'said:reply to M'];

await guard('§14 below', () => {
  const { mm, ops } = liveA(SCENE());
  const m = mm.messages.find((x) => x.webuiMsgId === 'm-m');
  ok(S(aOrder(mm)) === S(MID_ORDER) && gateOf(m) && S(mm.afloatIds()) === S([m.id]), 'a message queued while a turn with a subagent runs is drawn BELOW the cards made since — the second subagent\'s card and the text after it stand above it; afloat at the tail, «queued» (RED: today it is drawn by its send time, between the two subagent cards)', aOrder(mm));
  const n0 = ops.length;
  for (const r of [A.spawn(8), A.sub(8, 's3'), A.sub(5, 's2', 'completed')]) mm.processLive(clone(r));
  ok(aOrder(mm).slice(-2).join() === 'sub:s3,M[queued]' && mm.messages[mm.messages.length - 1] === m && !ops.slice(n0).some((o) => o.op === 'move'), '…and it STAYS below the cards made after it: a third subagent\'s card goes above it, an edit of a card above it moves nothing (no move op)', aOrder(mm));
  ok(S(replayA(ops)) === S(idsOf(mm)), '…and the ops say where: a client replaying them (each create above it carries `before`) holds the server\'s order, card for card', { client: replayA(ops), server: idsOf(mm) });
});
await guard('§14 lands', () => {
  const { mm, ops } = liveA(SCENE());
  const m = mm.messages.find((x) => x.webuiMsgId === 'm-m');
  mm.processLive(clone(A.end(1)));
  const said = mm.messages.filter((x) => x.role === 'assistant');
  ok(said.length === 2 && gateOf(said.every((x) => x.status === 'complete')) && aOrder(mm).slice(-1)[0] === 'M[queued]' && S(mm.afloatIds()) === S([m.id]), 'the turn\'s end closes EVERY text card of the turn — the finalize scan passes the afloat bubble below them — and the bubble still waits: the wrapper still lists it', { said: said.map((x) => x.status), order: aOrder(mm) });
  mm.processLive(clone(A.queue()));
  ok(m.queueState === null && mm.afloatIds().length === 0 && mm.messages[mm.messages.length - 1] === m && mm.messages[mm.messages.length - 2].role === 'assistant', 'the record that UN-LISTS it (the wrapper shifts it right before its prompt_start) lands it: no chip, nothing afloat, the last card — the head of the turn that takes it', aOrder(mm));
  for (const r of [A.start(2), A.chunk(9, 'reply to M'), A.end(2)]) mm.processLive(clone(r));
  ok(S(aOrder(mm)) === S(END_ORDER), 'the whole order is the order the agent lived: the first turn whole, then M, then its answer (RED: today M sits between the subagent cards, far above its answer)', aOrder(mm));
  ok(S(userTurns(mm)) === S(['A', 'M']), '…and the minimap / table of contents open M\'s turn AT M (the cards drawn above it while it waited belong to the running turn)', userTurns(mm));
  ok(S(replayA(ops)) === S(idsOf(mm)), '…and a client replaying the live ops holds the same order', { client: replayA(ops), server: idsOf(mm) });
});
await guard('§14 two', () => {
  const recs = [...HEAD(), ...SENT('m-m', 'M first'), A.preview('N second', 'm-n'), A.user('N second', 'm-n'), A.queue('m-m', 'm-n'), A.queued('m-n'), ...SINCE()];
  const { mm, ops } = liveA(recs);
  ok(S(aOrder(mm)) === S(['A', 'said:Starting t', 'sub:s1', 'sub:s2', 'said:Both revie', 'M[queued]', 'N[queued]']), 'two messages queued mid-turn wait at the tail in the order SENT, below every card the turn drew since (RED: today both are drawn by their send time, above the second subagent\'s card)', aOrder(mm));
  for (const r of [A.end(1), A.queue('m-n'), A.start(2), A.chunk(9, 'reply to M'), A.end(2), A.queue(), A.start(3), A.chunk(11, 'reply to N'), A.end(3)]) mm.processLive(clone(r));
  ok(S(aOrder(mm)) === S(['A', 'said:Starting t', 'sub:s1', 'sub:s2', 'said:Both revie', 'M', 'said:reply to M', 'N', 'said:reply to N']), 'each lands at the head of the turn that takes it, in the order sent — M, its answer, N, its answer (the drain takes the queue\'s head; N waits afloat below M\'s turn until its own un-listing)', aOrder(mm));
  ok(S(replayA(ops)) === S(idsOf(mm)), '…and a client replaying the live ops (N\'s float below M is one move op) holds the same order', { client: replayA(ops), server: idsOf(mm) });
});
await guard('§14 reload', async () => {
  const all = [...SCENE(), ...LAND()], cut = SCENE().length;
  const { mm: lv } = liveA(all, 'mo-acp-r');
  const half = createMessageManager('antigravity', 'mo-acp-r');
  half.convertHistory(all.slice(0, cut).map(clone));
  ok(S(aOrder(half)) === S(MID_ORDER) && half.afloatIds().length === 1, 'a reload in the middle (the hub rebuilds from the wrapper\'s buffer: the same records) draws what the live view drew at that instant — the message afloat at the tail, «queued», below both subagents\' cards (RED: today the rebuild draws it by its send time too)', aOrder(half));
  for (const r of all.slice(cut)) half.processLive(clone(r));
  ok(S(idsOf(half)) === S(idsOf(lv)) && S(aOrder(lv)) === S(END_ORDER), '…and the live records after it land it exactly where the live view did — card for card, by id', { rebuilt: aOrder(half), live: aOrder(lv) });
  const whole = createMessageManager('antigravity', 'mo-acp-r'); whole.convertHistory(all.map(clone));
  const sliced = createMessageManager('antigravity', 'mo-acp-r'); await sliced.convertHistoryAsync(all.map(clone), { budgetMs: 1e9 });
  ok(S(idsOf(whole)) === S(idsOf(lv)) && S(idsOf(sliced)) === S(idsOf(lv)), 'the whole conversation rebuilt (convertHistory, and the time-sliced convertHistoryAsync) draws the live order', { whole: aOrder(whole), sliced: aOrder(sliced) });
});
await guard('§14 text', () => {
  const { mm, ops } = liveA([A.preview('A read the diff', 'm-a'), A.user('A read the diff', 'm-a'), A.start(1), A.chunk(2, 'Reading the diff'), ...SENT(), A.chunk(2, ' and the tests')]);
  const said = mm.messages.filter((x) => x.role === 'assistant');
  const creates = ops.filter((o) => o.op === 'create' && o.message.role === 'assistant').length;
  ok(said.length === 1 && textOf(said[0]) === 'Reading the diff and the tests' && said[0].status === 'streaming' && creates === 1 && S(aOrder(mm)) === S(['A', 'said:Reading th', 'M[queued]']), 'the running text card is NOT split by the bubble\'s arrival: its next chunk goes on in the SAME card, above the bubble, still streaming — one card, one create (RED: today the arrival closes the turn\'s text and the next chunk opens a second card below the bubble)', { said: said.map((x) => [textOf(x), x.status]), creates, order: aOrder(mm) });
});
await guard('§14 steer', () => {
  // the chip's press on this harness (U1b): the wrapper moves the message to the queue's head, stops the running turn (a
  // restart), says so, and the new process drains it first — data/bin/agy-wrapper.js handleQueueOp 'steer' + stopRunningTurn
  const { mm } = liveA([...SCENE(), { type: 'acp', kind: 'queue_op_result', op: 'steer', id: 'q-m-m', ok: true, msg_id: 'm-m' }, A.queue('m-m'), A.end(1, 'cancelled'),
    { type: 'acp', kind: 'notice', level: 'info', text: 'Steered — Antigravity takes no new message mid-turn, so the running turn was stopped (what it already did stays) and your message runs now on the same conversation.', noticeKind: 'steer-restart' },
    A.queue(), A.start(2), A.chunk(9, 'reply to M'), A.end(2)]);
  const o = aOrder(mm), i = o.indexOf('I');
  ok(i === 5 && gateOf(String(o[i + 1]).startsWith('sys:Steered')) && S(o.slice(i + 2)) === S(['M', 'said:reply to M']), 'a STEER where the steer is a stop: the bubble waits below the stop\'s «Interrupted» and the wrapper\'s notice, then lands at the head of the turn that takes it (RED: today it sits between the subagent cards, above the stop it caused)', o);
});
await guard('§14 chip (U1b)', async () => {
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const pageCaps = (h, served) => BC.doorCapsOf(AM.getBackendMeta(h).caps.inputModes, served);
  const agy = pageCaps('antigravity', AGY_VERBS), cx = pageCaps('codex', null), cl = pageCaps('claude', ['remove', 'steer', 'steer-all', 'reorder', 'edit']);
  const srv = BC.doorCapsOf(BC.capsOf('antigravity').inputModes, AGY_VERBS);
  ok(agy.steer === true && agy.steerJoinsTurn === false && srv.steerJoinsTurn === false && !('steerJoinsTurn' in cx) && !('steerJoinsTurn' in cl), 'THE DECLARED FACT RIDES: the doors\' caps (backend-caps doorCapsOf — the page\'s chat-view `_queueCaps`, the server\'s typing path) carry `steerJoinsTurn: false` where the harness row declares its steer is a stop (the page\'s mirror and the server row alike), nothing for claude / codex — no new field, no harness name (RED: doorCapsOf dropped it)', { agy, cx, cl });
  // THE ONE WRITER of a queue op (src/lib/chat-view.js `_sendQueueOp`: the strip's ⚡, row Enter, the bubble's chip, the composer's
  // steer), lifted with its own words; the dialog is a stand-in that records the question and answers it
  const cv = read('src/lib/chat-view.js');
  const a = cv.indexOf('\n  _sendQueueOp(op, id, extra'), b = cv.indexOf('\n  /** Steer the queued message a bubble belongs to', a);
  ok(a > 0 && b > a, 'chat-view\'s `_sendQueueOp` is found whole (its head, then the next method\'s doc)', { a, b });
  const asked = []; let answer = true;
  const V = new Function('showConfirmDialog', 't', `return class { ${cv.slice(a, b)} }`)((o) => { asked.push(o); return Promise.resolve(answer); }, (k) => k);
  const press = async (caps, op = 'steer', yes = true) => {
    const v = new V(), sent = []; asked.length = 0; answer = yes;
    Object.assign(v, { sessionId: 's-agy', ws: { send: (f) => sent.push(f) }, _queueOpsLive: () => true, _queueCaps: () => caps, _queue: [{ id: 'q-m-m', msgId: 'm-m' }], _turnEpoch: 1, _renderers: { appendSystem: () => { } } });   // r10099 (3): the row listed, the turn the same
    const back = v._sendQueueOp(op, 'q-m-m');
    const atOnce = sent.length;
    await new Promise((r) => setImmediate(r));
    return { back, atOnce, asked: asked.map((o) => ({ title: o.title, danger: o.danger === true, enterKeeps: o.cancelDefault === true, confirm: o.confirmText })), sent: sent.map((f) => `${f.op}:${f.id}`) };
  };
  const yes = await press(agy), no = await press(agy, 'steer', false), join = await press(cx), rm = await press(agy, 'remove');
  ok(yes.back === false && yes.atOnce === 0 && yes.asked.length === 1 && yes.asked[0].title === 'Stop the running turn and send this now?' && yes.asked[0].danger === true && yes.asked[0].enterKeeps === true && S(yes.sent) === S(['steer:q-m-m']), 'THE PRESS WHERE THE STEER IS A STOP: nothing goes at once (the strip\'s pending mark is undone), it asks ONCE «Stop the running turn and send this now?» — an Enter keeps (the composer\'s steer may open it while the person types), only the button stops — and the yes sends the steer once (RED: today the press steers at once, unasked)', yes);
  ok(no.atOnce === 0 && no.asked.length === 1 && no.sent.length === 0, '…and the person\'s no sends nothing', no);
  ok(join.back === true && join.atOnce === 1 && join.asked.length === 0 && S(join.sent) === S(['steer:q-m-m']) && rm.asked.length === 0 && S(rm.sent) === S(['remove:q-m-m']), '…a steer that JOINS the turn (codex / claude: no such fact) goes at once, unasked — their pins stand; and a remove never asks', { join, rm });
  // the words: the strip's ⚡ and the chip's title (PURE renderers; the chip over a two-method element stand-in)
  const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const row = [{ id: 'q-m-m', msgId: 'm-m', preview: 'M', text: 'M', kind: 'user', from: null }];
  const boltTitle = (html) => (/data-queue-op="steer"[^>]*?title="([^"]*)"/.exec(html) || [])[1] || null;
  const strip = { stop: boltTitle(ChatInput.queueStripHtml(row, agy)), join: boltTitle(ChatInput.queueStripHtml(row, cx)) };
  ok(strip.stop === 'Stop the running turn and send this now' && strip.join === 'Steer now — the agent sees it at its next reply', 'the strip\'s ⚡ names the stop where the steer is a stop, and keeps its inject words elsewhere (RED: «Steer now — the agent sees it at its next reply» on every harness)', strip);
  // B-b79a: a row that waits with its wrapper for a start of its own (codex: `held`), behind one the program holds
  const own = { id: 'own-1-1', msgId: 'm-own', preview: 'O', text: 'O', kind: 'user', from: null, held: 'mode', mode: 'yolo', waits: true, steerable: false }, verbsOf = (html, id) => [...html.matchAll(/data-queue-op="([^"]+)" data-queue-id="([^"]+)"/g)].filter((m) => m[2] === id).map((m) => m[1]).sort();
  const both = ChatInput.queueStripHtml([...row, own], cx), alone = ChatInput.queueStripHtml([own], cx), ownRow = both.slice(both.indexOf('data-queue-id="own-1-1"')), older = ChatInput.queueStripHtml([{ ...own, mode: undefined }], cx);
  ok(S(verbsOf(both, 'own-1-1')) === S(['edit', 'remove']) && ['run-now', 'steer', 'edit', 'remove'].every((v) => verbsOf(both, 'q-m-m').includes(v)) && !/data-queue-drag="own-1-1"/.test(both) && /data-queue-drag="q-m-m"/.test(both) && /data-queue-own="1"/.test(ownRow) && />runs as sent, in yolo<\/span>/.test(ownRow) && />runs as sent<\/span>/.test(older) && !/>runs as sent/.test(ChatInput.queueStripHtml(row, cx)),
    'the strip: a row that waits for a start of its own is edited and taken out, is not steered, not run now and not moved, and says in words that it runs as it was sent, and in which mode, where its wrapper names it; the program\'s row beside it keeps every verb', { own: verbsOf(both, 'own-1-1'), beside: verbsOf(both, 'q-m-m') });
  ok(/data-queue-op="run-all"/.test(both) && !/data-queue-op="run-all"/.test(alone), '…and «Run all now» stands only where the program holds a row');
  // …and over the Agent Client Protocol, where every row waits with the wrapper: the one that runs under something else than stands now says so, and keeps its verbs
  const oc = pageCaps('opencode', ['remove', 'reorder', 'edit']), marked = ChatInput.queueStripHtml([{ ...row[0], asSent: true }], oc), plain1 = ChatInput.queueStripHtml(row, oc), sent = '>runs as sent</span>';
  ok(marked.includes(sent) && marked.includes('title="It runs in the mode, model and effort it was sent in, not in the ones picked since"') && !plain1.includes(sent) && S(verbsOf(marked, 'q-m-m')) === S(verbsOf(plain1, 'q-m-m')) && verbsOf(marked, 'q-m-m').length > 1, 'the strip over OpenCode: a message sent in another mode, model or effort than stands now says that it runs as sent, with the verbs of any row; one sent in what stands says nothing', { marked: verbsOf(marked, 'q-m-m'), plain: verbsOf(plain1, 'q-m-m') });
  const inWhich = (o) => (/title="([^"]*)">(runs as sent[^<]*)</.exec(ChatInput.queueStripHtml([{ ...row[0], asSent: true, mode: 'plan', ...o }], oc)) || []).slice(1), tables = ['zh', 'ja'].map((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8'));
  ok(S([inWhich({}), inWhich({ narrowed: true })]) === S([['It runs in the mode, model and effort it was sent in, not in the ones picked since', 'runs as sent, in plan'], ['It runs with the model and effort it was sent with, and in the narrower mode picked since', 'runs as sent, but in plan']]) && ['runs as sent, but in {mode}', 'It runs with the model and effort it was sent with, and in the narrower mode picked since'].every((k) => tables.every((x) => x.includes(`${S(k)}: "`))),
    '…and in which mode; where that is a narrower one picked since it was sent (Antigravity), it says so and never that it is the one it was sent in, zh AND ja rows', [inWhich({}), inWhich({ narrowed: true })]);
  const mkEl = () => { const kids = []; return { className: '', type: '', title: '', innerHTML: '', dataset: {}, disabled: false, onclick: null, children: kids, appendChild(c) { kids.push(c); c.parent = this; return c; }, remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); }, querySelector(sel) { const q = /^:scope > \.([\w-]+)$/.exec(sel); return q ? kids.find((k) => String(k.className).split(/\s+/).includes(q[1])) || null : null; } }; };
  const hadDoc = 'document' in globalThis, doc = globalThis.document;
  globalThis.document = { createElement: () => mkEl() };
  let chips = null;
  try {
    const chip = (words) => ChatRenderers.applyQueueChip(mkEl(), { id: 'x', role: 'user', queueState: 'queued' }, () => { }, null, words);
    chips = { stop: chip({ steerStops: true }).title, join: chip({ steerStops: false }).title, none: chip(undefined).title };
  } finally { if (hadDoc) globalThis.document = doc; else delete globalThis.document; }
  ok(chips.stop === 'Waiting for the running turn to end — pressing it stops that turn and sends this now' && chips.join === chips.none && gateOf(/injects it now/.test(chips.none)), 'the queued chip says the TRUE thing on its harness: where the steer is a stop, pressing it stops the running turn and sends this now; claude / codex keep their inject words (RED: «steering it injects it now» on every harness)', chips);
  const ci = read('src/lib/chat-input.js'), cvs = read('src/lib/chat-view.js'), cr = read('src/lib/chat-renderers.js');
  ok(gateOf(/\.\.\.\(caps\.steerJoinsTurn === false \? \{ steerJoinsTurn: false \} : \{\}\)/.test(ci)) && cvs.split('{ steerStops: this._steerStops() }').length === 4 && cr.split('this._queueChipWords())').length === 4,   // r10469: the view's renderer hook `queueChipFor` hands the same words (two redraws + the hook); U3 (r10543): a frame's first draw (`_frameChip`) is the renderer's third
    '…the composer\'s copy of the caps carries the fact, and every chip draw hands the words its harness\'s fact (chat-view\'s two redraws through `_steerStops()` — the harness row\'s fact, r10099 (4) — the renderer\'s two first draws and a frame\'s, U3)');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEYS = ['Waiting for the running turn to end — pressing it stops that turn and sends this now', 'Stop the running turn and send this now', 'Stop the running turn and send this now?', 'This agent takes no new message during a turn: sending it now stops the running turn (what it already did stays) and runs this message first.', 'Stop and send'];
  const row1 = (dict, k) => dict.split('\n').filter((l) => l.startsWith(`  ${JSON.stringify(k)}: `) || l.startsWith(`  '${k.replace(/'/g, "\\'")}': `)).length;
  const missing = KEYS.flatMap((k) => [['zh', zh], ['ja', ja]].filter(([, d]) => row1(d, k) !== 1).map(([n]) => `${n}: ${k}`));
  ok(missing.length === 0, 'every new word has ONE zh and ONE ja row (either quote style)', missing);
});

// ── §14 B-f3d9 FOLLOW (主开发 r10099): the end closes the turn's text whatever bubbles stand in it; a wrapper that dies mid-turn;
// the yes judged when it is pressed; the words that name the press; the wrapper's half named by a residual leg ──
console.log('§14 B-f3d9 follow (主开发 r10099): the turn\'s end, a dead wrapper\'s turn, the yes at its press, the words, the residual');
// a `session` record: the first process's, and the NEW process's first record after a death (a wrapper writes it ONCE a process —
// data/bin/agy-wrapper.js adoptConversation's guard; a SIGKILL writes nothing, a SIGTERM / SIGHUP writes queue_dropped by:'exit',
// neither writes a prompt_end)
const SES = () => ({ type: 'acp', kind: 'session', sessionId: ACID, cwd: '/w', how: 'load', sessionName: null, agentInfo: null, capabilities: {}, protocolVersion: null, authMethods: [] });
// the slash refusal (data/bin/agy-wrapper.js slashRefused): the `user` record is written, then this notice — nothing is queued
const REFUSED = (word) => ({ type: 'acp', kind: 'notice', level: 'error', text: `${word} was not sent: Antigravity answers its slash commands itself and would end this conversation if one arrived in its stream.`, noticeKind: 'slash-refused' });
const B_TURN = () => [A.preview('B after the restart', 'm-b'), A.user('B after the restart', 'm-b'), A.start(2), A.chunk(9, 'reply to B'), A.end(2)];
const isInit = (m) => m.role === 'system' && /^Model:/.test(textOf(m));   // the live-only init card (a rebuild draws none)
const cOrder = (mm) => mm.messages.filter((m) => !isInit(m)).map(aLabel);
const cIds = (mm) => mm.messages.filter((m) => !isInit(m)).map((m) => m.id);
const saidOf = (mm) => mm.messages.filter((m) => m.role === 'assistant').map((m) => `${textOf(m)}: ${m.status}`);
const byMsgId = (mm, id) => mm.messages.find((x) => x.webuiMsgId === id) || null;
function liveM(records, id = 'mo-acp-f') {
  const mm = createMessageManager('antigravity', id);
  const ops = [], metas = []; mm.onOp((o) => (o.op === 'meta' ? metas : ops).push(o));
  for (const r of records) mm.processLive(clone(r));
  return { mm, ops, metas };
}
async function rebuilt(records, id = 'mo-acp-f') {
  const whole = createMessageManager('antigravity', id); whole.convertHistory(records.map(clone));
  const sliced = createMessageManager('antigravity', id); await sliced.convertHistoryAsync(records.map(clone), { budgetMs: 1e9 });
  return { whole, sliced };
}

await guard('§14 unlisted (r10099 (1))', async () => {
  // THE ORDINARY SCENE: the agent streams its answer and the person types /usage — the wrapper writes the `user` record, refuses it
  // with a notice and queues nothing (never listed, never afloat); the answer goes on in its card, a new card follows, the turn ends
  const recs = [SES(), A.preview('A read the diff', 'm-a'), A.user('A read the diff', 'm-a'), A.start(1), A.chunk(2, 'Reading the diff'),
    A.preview('/usage', 'm-u'), A.user('/usage', 'm-u'), REFUSED('/usage'), A.chunk(2, ' and the tests'), A.chunk(4, 'All green'), A.end(1)];
  const WANT = ['Reading the diff and the tests: complete', 'All green: complete'];
  const { mm } = liveM(recs, 'mo-acp-u');
  const u = byMsgId(mm, 'm-u');
  ok(S(saidOf(mm)) === S(WANT) && gateOf(u) && !u.queueState && mm.afloatIds().length === 0 && S(cOrder(mm).slice(0, 3)) === S(['A', 'said:Reading th', '/']),
    'THE END CLOSES THE TURN\'S TEXT WHATEVER BUBBLES STAND IN IT (live): a bubble that arrived mid-turn and was NEVER listed (a refused /usage) is inside the turn — at its end every assistant card is complete, the bubble where it arrived (RED at ba92f295a: the end\'s scan stops at that bubble and the text above it stays «streaming» for good)', { said: saidOf(mm), order: cOrder(mm) });
  const { whole, sliced } = await rebuilt(recs, 'mo-acp-u');
  ok(S(saidOf(whole)) === S(WANT) && S(saidOf(sliced)) === S(WANT) && S(cIds(whole)) === S(cIds(mm)) && S(cIds(sliced)) === S(cIds(mm)),
    '…and on the history road: convertHistory and convertHistoryAsync over the same records draw the same cards, every one complete (RED at ba92f295a: the rebuild keeps it «streaming» too)', { whole: saidOf(whole), sliced: saidOf(sliced) });
  // BOUNDED: the scan stops at the turn's OWN start. M arrived inside turn 1 and lands at the head of turn 2; turn 1's last card is
  // planted «streaming» after turn 1 ended — turn 2's end stops at M and never reaches it
  const b = liveM([...SCENE(), A.end(1), A.queue()], 'mo-acp-b');
  const plant = b.mm.messages.filter((x) => x.role === 'assistant').pop();
  plant.status = 'streaming';
  for (const r of [A.start(2), A.chunk(9, 'reply to M'), A.end(2)]) b.mm.processLive(clone(r));
  ok(plant.status === 'streaming' && saidOf(b.mm).slice(-1)[0] === 'reply to M: complete' && S(aOrder(b.mm)) === S(END_ORDER),
    '…BOUNDED: the end\'s scan stops at the first person\'s bubble that did not arrive in the live turn — the turn\'s own start (M, landed at the head of turn 2); a card of turn 1 planted «streaming» is never reached, never a walk to the conversation\'s head (its red: a copy that keeps the set past its turn walks on past M)', { plant: plant.status, said: saidOf(b.mm) });
});

await guard('§14 died (r10099 (2))', async () => {
  const DIED = () => [SES(), ...SCENE(), SES()];   // the turn runs, M is listed, the process dies: the NEW process's `session`, no prompt_end
  const ORDER = ['A', 'said:Starting t', 'sub:s1', 'sub:s2', 'said:Both revie', 'M[undelivered]'];
  const { mm, ops, metas } = liveM(DIED());
  const m = byMsgId(mm, 'm-m');
  const open = mm.messages.filter((x) => x.role === 'assistant' && x.status !== 'complete').map(textOf);
  ok(open.length === 0, '(c) the text card open when the process died is complete after the new process\'s `session` record — the same scan as a turn\'s end (RED at ba92f295a: «streaming» — the reset ended nothing)', open);
  const lastQ = metas.filter((o) => o.subtype === 'queue').pop() || null;
  ok(gateOf(m) && m.queueState === 'undelivered' && mm.afloatIds().length === 0 && S(cOrder(mm)) === S(ORDER) && gateOf(lastQ) && Array.isArray(lastQ.items) && lastQ.items.length === 0,
    '(a) A QUEUE THAT DIED WITH ITS PROCESS IS NOT «queued»: the bubble still listed never reached the agent — «Not delivered» (undelivered), landed where it stood, at the dead turn\'s end; the strip\'s rows go with the queue they named (RED at ba92f295a: «queued», afloat at the tail)', { order: cOrder(mm), state: m && m.queueState, afloat: mm.afloatIds(), queue: lastQ && lastQ.items });
  for (const r of B_TURN()) mm.processLive(clone(r));
  ok(S(cOrder(mm)) === S([...ORDER, 'B', 'said:reply to B']) && S(replayA(ops)) === S(idsOf(mm)),
    '(a) …and the person\'s next message B and its turn are drawn BELOW it — the dead turn ended at the new process\'s first record, never a turn late; a client replaying the ops holds the same order (RED at ba92f295a: B and its answer above the old bubble, «Queued» pinned at the tail)', cOrder(mm));
  const { whole, sliced } = await rebuilt([...DIED(), ...B_TURN()]);
  ok(S(cOrder(whole)) === S([...ORDER, 'B', 'said:reply to B']) && S(cIds(whole)) === S(cIds(mm)) && S(cIds(sliced)) === S(cIds(mm)),
    '(b) the history road draws the same: convertHistory and convertHistoryAsync over the same records — «Not delivered» at the dead turn\'s end, B\'s turn below it (RED at ba92f295a: «queued», below B\'s turn)', { whole: cOrder(whole), sliced: cOrder(sliced) });
  // (d) THE SIGTERM ROAD: finalizeExit writes queue_dropped by:'exit' for the person's queued lines, then the new process's session
  const DROP = { type: 'acp', kind: 'queue_dropped', dropId: '4242-1', by: 'exit', turnId: null, items: [{ id: 'q-m-m', msgId: 'm-m', ts: 1, text: 'M the mid-turn message', cut: false, attachments: [] }], omitted: 0 };
  const sig = liveM([SES(), ...SCENE(), DROP, SES(), ...B_TURN()]);
  const ms = byMsgId(sig.mm, 'm-m');
  ok(gateOf(ms) && ms.queueState === 'removed' && S(cOrder(sig.mm)) === S(['A', 'said:Starting t', 'sub:s1', 'sub:s2', 'said:Both revie', 'M[removed]', 'B', 'said:reply to B']) && sig.metas.some((o) => o.subtype === 'queue-putback' && o.by === 'exit' && o.n === 1),
    '(d) THE SIGTERM ROAD (queue_dropped by:\'exit\', then the new process\'s session): what stands is true — «Removed» (the queue died with its process; it will not run) and ONE put-back toast, the conversation ended and its words are back in the input box; landed at the dead turn\'s end, B\'s turn below it (RED at ba92f295a: it lands a turn late, below B\'s answer)', cOrder(sig.mm));
  // A LATE FIRST SESSION IS NO DEATH (record 3509's round, lens two): on a new conversation agy's first event can come after the
  // sign-in gate's grace, so its FIRST `session` arrives inside turn 1 — the turn is alive and the wrapper still holds M
  const late = liveM(SCENE());
  // the statuses of the cards that stood BEFORE the record (the first session adds the conversation's init card — a new card, not a change)
  const ml = byMsgId(late.mm, 'm-m'), stat0 = late.mm.messages.map((x) => [x.id, x.status]), m0 = late.metas.length, o0 = late.ops.length;
  late.mm.processLive(clone(SES()));   // the FIRST session record arrives now, inside turn 1
  const lateQ = late.metas.filter((o) => o.subtype === 'queue').pop() || null, after = late.ops.slice(o0);
  ok(gateOf(ml) && ml.queueState === 'queued' && S(late.mm.afloatIds()) === S([ml.id]) && gateOf(lateQ) && Array.isArray(lateQ.items) && lateQ.items.length > 0 && late.metas.slice(m0).every((o) => o.subtype !== 'queue'),
    'A LATE FIRST `session` (inside turn 1 of a new conversation) ends nothing: the message the wrapper still holds stays «Queued», afloat, and the strip keeps its row (RED at 4a5aed700: «Not delivered», the strip emptied, while the wrapper still runs it)', { state: ml && ml.queueState, strip: lateQ && lateQ.items.length });
  const statNow = new Map(late.mm.messages.map((x) => [x.id, x.status])), changed = stat0.filter(([id, st]) => statNow.get(id) !== st).map(([id]) => id);
  ok(late.mm._turnLive === true && changed.length === 0 && !after.some((o) => o.op === 'edit' && o.fields && ('status' in o.fields || 'queueState' in o.fields)),
    '…the turn is still live and NOTHING ended: no card closed, no chip changed by that record (RED at 4a5aed700: the turn ended as dead — its text closed, M stamped)', { live: late.mm._turnLive, edits: after.filter((o) => o.op === 'edit').length, changed });
  for (const r of LAND()) late.mm.processLive(clone(r));
  ok(S(cOrder(late.mm)) === S(END_ORDER), '…and the turn goes on: M lands at the head of the turn that takes it, as without the late record (RED at 4a5aed700: M stays «Not delivered» at turn 1\'s middle)', cOrder(late.mm));
  const lateH = await rebuilt([...SCENE(), SES(), ...LAND()]);
  // …and a SECOND session naming ANOTHER conversation inside one live wrapper (an init with a new id: adoptConversation's one guard) is
  // no death either: that wrapper still holds its queue
  const other = liveM([SES(), ...SCENE()]);
  const mo = byMsgId(other.mm, 'm-m'), oo = other.ops.length, om = other.metas.length;
  other.mm.processLive(clone({ ...SES(), sessionId: 'another-conversation' }));
  ok(gateOf(mo) && mo.queueState === 'queued' && other.mm._turnLive === true && !other.ops.slice(oo).some((o) => o.op === 'edit') && other.metas.slice(om).every((o) => o.subtype !== 'queue'),
    '…a second `session` that names ANOTHER conversation while a turn is live ends nothing: «Queued», the strip kept, the turn live (RED at 4a5aed700: the turn ended as dead, M «Not delivered»)', { state: mo && mo.queueState, live: other.mm._turnLive });
  ok(S(cOrder(lateH.whole)) === S(END_ORDER) && S(cOrder(lateH.sliced)) === S(END_ORDER), '…and the history road draws the same', { whole: cOrder(lateH.whole), sliced: cOrder(lateH.sliced) });
  // a PLAIN session (no turn live: a fresh start, a resume) is exactly what it was
  const plain = liveM([SES(), ...SCENE(), A.end(1)]);
  const pm = byMsgId(plain.mm, 'm-m'), ids0 = S(idsOf(plain.mm)), n0 = plain.ops.length;
  plain.mm.processLive(clone(SES()));
  ok(gateOf(pm) && pm.queueState === 'queued' && S(plain.mm.afloatIds()) === S([pm.id]) && S(idsOf(plain.mm)) === ids0 && plain.ops.length === n0,
    'a PLAIN `session` (no turn live) is exactly what it was: nothing lands, no chip changes, no op', { state: pm && pm.queueState, ops: plain.ops.length - n0 });
  // a later listing that names it again (a hub that hands the queue to the new process): the listing rules again
  const again = liveM([...DIED(), A.queue('m-m')]);
  const ma = byMsgId(again.mm, 'm-m');
  ok(gateOf(ma) && ma.queueState === 'queued' && S(again.mm.afloatIds()) === S([ma.id]), '…and a later listing that names it again rules again: «queued», afloat at the tail', { state: ma && ma.queueState, afloat: again.mm.afloatIds() });
  for (const r of [A.queue(), A.start(2), A.chunk(9, 'reply to M'), A.end(2)]) again.mm.processLive(clone(r));
  ok(S(cOrder(again.mm)) === S(END_ORDER), '…and it lands at the head of the turn that takes it', cOrder(again.mm));
});

await guard('§14 yes (r10099 (3))', async () => {
  // THE YES IS JUDGED WHEN IT IS PRESSED: the question is asked about ONE running turn — the lifted `_sendQueueOp` (its own source),
  // the dialog a stand-in held OPEN while the test changes what the page knows, then answered «Stop and send»
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  const agy = BC.doorCapsOf(BC.capsOf('antigravity').inputModes, AGY_VERBS);
  const cv = read('src/lib/chat-view.js');
  const a = cv.indexOf('\n  _sendQueueOp(op, id, extra'), b = cv.indexOf('\n  /** Steer the queued message a bubble belongs to', a);
  const asked = []; let answer = null;
  const V = new Function('showConfirmDialog', 't', `return class { ${cv.slice(a, b)} }`)((o) => { asked.push(o); return new Promise((r) => { answer = r; }); }, (k) => k);
  const held = async (meanwhile) => {
    const v = new V(), sent = [], said = []; asked.length = 0; answer = null;
    Object.assign(v, { sessionId: 's-agy', ws: { send: (f) => sent.push(f) }, _queueOpsLive: () => true, _queueCaps: () => agy, _turnEpoch: 7,
      _queue: [{ id: 'q-m-m', msgId: 'm-m' }, { id: 'q-m-n', msgId: 'm-n' }], _renderers: { appendSystem: (x) => said.push(x) } });
    const back = v._sendQueueOp('steer', 'q-m-n');
    meanwhile(v);
    if (answer) answer(true);   // «Stop and send»
    await new Promise((r) => setImmediate(r));
    return { back, asked: asked.length, sent: sent.map((f) => `${f.op}:${f.id}`), said };
  };
  // the first turn ended while the question was open (turn_complete moved the epoch) and the drain took M: M's turn runs now
  const moved = await held((v) => { v._turnEpoch++; v._queue = [{ id: 'q-m-n', msgId: 'm-n' }]; });
  ok(moved.back === false && moved.asked === 1 && moved.sent.length === 0 && S(moved.said) === S(['The turn this question was about has ended — nothing was stopped; the message is still queued.']),
    'THE YES IS JUDGED WHEN IT IS PRESSED: the turn it asked about ended while the question was open (another runs) — «Stop and send» stops nothing and sends nothing, and the page says what changed: the message is still queued (RED at ba92f295a: the yes sends the steer — it stops the turn now running, another message\'s billed turn)', moved);
  const ran = await held((v) => { v._turnEpoch++; v._queue = []; });
  ok(ran.sent.length === 0 && S(ran.said) === S(['That message is no longer queued — nothing was stopped or sent.']), '…the turn ended and the message left the queue (it ran, or it was removed in another window — the words hold for both): nothing sent, and said so (RED at ba92f295a: the steer goes)', ran);
  const gone = await held((v) => { v._queue = [{ id: 'q-m-m', msgId: 'm-m' }]; });
  ok(gone.sent.length === 0 && S(gone.said) === S(['That message is no longer queued — nothing was stopped or sent.']), '…the row left the queue in the same turn: nothing sent, and said so (RED at ba92f295a: the steer goes)', gone);
  const same = await held(() => { });
  ok(same.back === false && same.asked === 1 && S(same.sent) === S(['steer:q-m-n']) && same.said.length === 0, '…and a yes inside the SAME turn, the row still listed, sends the same op ONCE, as before', same);
});

await guard('§14 words (r10099 (4))', async () => {
  // THE WORDS FOLLOW THE HARNESS'S FACT EVERYWHERE THE PRESS IS OFFERED OR NAMED (agy: `steerJoinsTurn: false`); claude / codex unchanged
  const BC = require(path.join(REPO, 'src/backend-caps.js'));
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const pageCaps = (h, served) => BC.doorCapsOf(AM.getBackendMeta(h).caps.inputModes, served);
  const agy = pageCaps('antigravity', AGY_VERBS), cx = pageCaps('codex', null), cl = pageCaps('claude', ['remove', 'steer', 'steer-all', 'reorder', 'edit']);
  const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const INJECT = 'Waiting behind the running turn — steering it injects it now, at the agent’s next reply';
  // the chip's hover words where it CANNOT be pressed (a view-only window, caps without steer: no handler)
  const mkEl = () => { const kids = []; return { className: '', type: '', title: '', innerHTML: '', dataset: {}, disabled: false, onclick: null, children: kids, appendChild(c) { kids.push(c); c.parent = this; return c; }, remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); }, querySelector(sel) { const q = /^:scope > \.([\w-]+)$/.exec(sel); return q ? kids.find((k) => String(k.className).split(/\s+/).includes(q[1])) || null : null; } }; };
  const hadDoc = 'document' in globalThis, doc = globalThis.document;
  globalThis.document = { createElement: () => mkEl() };
  let chips = null;
  try {
    const title = (words, onSteer) => ChatRenderers.applyQueueChip(mkEl(), { id: 'x', role: 'user', queueState: 'queued' }, onSteer, null, words).title;
    chips = { stopNoPress: title({ steerStops: true }, null), stopPress: title({ steerStops: true }, () => { }), joinNoPress: title({ steerStops: false }, null), joinPress: title({ steerStops: false }, () => { }) };
  } finally { if (hadDoc) globalThis.document = doc; else delete globalThis.document; }
  ok(chips.stopNoPress === 'Waiting for the running turn to end' && chips.stopPress === 'Waiting for the running turn to end — pressing it stops that turn and sends this now' && chips.joinNoPress === INJECT && chips.joinPress === INJECT,
    'THE CHIP WHERE IT CANNOT BE PRESSED says the wait only where the steer is a stop — never an inject; pressable, it names the stop; claude / codex keep their words, pressable or not (RED at ba92f295a: «steering it injects it now» on the unpressable chip)', chips);
  // the fact rides where no live caps do (a view-only window): the renderer's words, and chat-view's two redraws, read the harness row
  const NO = { queue: false, steer: false, queueOps: false, queueVerbs: [] };
  const rWords = (backend, caps) => ChatRenderers.prototype._queueChipWords.call({ ...(caps ? { _getQueueCaps: () => caps } : {}), backend }).steerStops;
  const cvs = read('src/lib/chat-view.js');
  const vLine = (/\n  _steerStops\(\) \{[^\n]*\}\n/.exec(cvs) || [''])[0];
  const VS = vLine ? new Function('getBackendMeta', `return class { ${vLine} }`)(AM.getBackendMeta) : null;
  const vWords = (backend) => { if (!VS) return null; const v = new VS(); v._backendId = () => backend; return v._steerStops(); };
  const facts = { rAgy: rWords('antigravity', NO), rAgyNone: rWords('antigravity', null), rClaude: rWords('claude', NO), rCodex: rWords('codex', NO), vAgy: vWords('antigravity'), vClaude: vWords('claude'), vCodex: vWords('codex') };
  ok(facts.rAgy === true && facts.rAgyNone === true && facts.rClaude === false && facts.rCodex === false && facts.vAgy === true && facts.vClaude === false && facts.vCodex === false && cvs.split('{ steerStops: this._steerStops() }').length === 4,   // r10469: two redraws + the renderer's hook `queueChipFor`
    '…and the fact rides where no live caps do (a view-only window): the renderer\'s first draws and chat-view\'s two redraws (and since r10469 its renderer hook) read the harness row\'s `steerJoinsTurn: false`, never only the caps (RED at ba92f295a: they read the caps alone — a view-only window\'s carry nothing, so the inject words)', facts);
  // the composer's own words for sending into a running turn: the ≤768px steer button (its own _updateSendModes over a button stand-in)
  const btn = () => { const attrs = {}; return { title: 'Send now — inject into the running turn', attrs, classList: { toggle() { } }, setAttribute(k, v) { attrs[k] = v; } }; };
  const steerBtn = (caps) => { const ci = Object.assign(Object.create(ChatInput.prototype), { _isStreaming: true, _queueCaps: caps, _steerBtn: btn(), _holdBtn: null, _sendHint: null }); ci._updateSendModes(); return { title: ci._steerBtn.title, aria: ci._steerBtn.attrs['aria-label'] || null }; };
  const sb = { agy: steerBtn(agy), codex: steerBtn(cx) };
  ok(sb.agy.title === 'Send now — stops the running turn and sends this first' && sb.agy.aria === sb.agy.title && sb.codex.title === 'Send now — inject into the running turn',
    'THE STEER BUTTON names the stop where the steer is a stop (title and aria-label); codex keeps «Send now — inject into the running turn» (RED at ba92f295a: the inject words on every harness)', sb);
  const hint = (caps) => ChatInput.sendHintHtml(AM.composerSendModes(caps)).replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
  // keyed by what each road says, never by harness ids: three ids make a harness table that test-harness-add-census fences
  const hints = { stops: hint(agy), injects: hint(cx), sendsFirst: hint(cl) };
  ok(hints.stops === '|Enter queues|·|Alt+Enter stops the turn and sends|' && hints.injects === '|Enter queues|·|Alt+Enter injects now|' && hints.sendsFirst === '|Enter sends now|·|Alt+Enter queues until the turn ends|' && AM.composerSendModes(agy).steerStops === true && !('steerStops' in AM.composerSendModes(cx)) && !('steerStops' in AM.composerSendModes(cl)),
    'THE HINT: «Enter queues · Alt+Enter stops the turn and sends» where the steer is a stop; codex «… · Alt+Enter injects now» and claude «Enter sends now · Alt+Enter queues until the turn ends» unchanged (RED at ba92f295a: «Alt+Enter injects now» on that harness)', hints);
  const tl = (/id: STEER_NOW_COMMAND,\n(?:[ \t]*\/\/[^\n]*\n)*[ \t]*title: ([^\n]+),\n/.exec(cvs) || [])[1] || null;
  const cmdTitle = (stops) => (tl ? new Function('steerTargetView', 't', `return (${tl});`)(() => ({ _steerStops: () => stops }), (k) => k)({}) : null);
  const titles = { stop: cmdTitle(true), join: cmdTitle(false) };
  ok(titles.stop === 'Send now — stops the running turn and sends this first' && titles.join === 'Send now — inject into the running turn',
    'THE STEER COMMAND\'s title (chat.steerNow, lifted from its own registration) names the stop for a view whose steer is a stop, the inject words elsewhere (RED at ba92f295a: the inject words for every view)', titles);
  ok(/if \(sm\.altDoor === 'steer'\) bits\.push\(sm\.steerStops \? t\('Alt\+Enter stops the running turn and runs the message first \(what the turn already did stays\)'\) : t\('Alt\+Enter injects it into the running turn \(the agent sees it at its next reply\)'\)\);/.test(read('src/lib/session-props.js')),
    '…and Session Properties\' «Sending during a turn» row names the stop there, the inject words elsewhere');
  ok(read('src/lib/chat-view.js').includes("this._renderers?.appendSystem?.(this._steerStops() ? t('Sent — it waits in the queue; it will run when the running turn ends.') : t('Sent — but it could not be injected into the running turn; it will run when the turn ends.'));"),
    '…and the steer chord\'s notice when its message never joined the turn says the wait where the steer is a stop, the inject words elsewhere (RED at ba92f295a: «could not be injected» on that harness)');
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEYS = ['Waiting for the running turn to end', 'Send now — stops the running turn and sends this first', 'Alt+Enter stops the turn and sends', 'Alt+Enter stops the running turn and runs the message first (what the turn already did stays)',
    'The turn this question was about has ended — nothing was stopped; the message is still queued.', 'That message is no longer queued — nothing was stopped or sent.', 'Sent — it waits in the queue; it will run when the running turn ends.'];
  const row1 = (dict, k) => dict.split('\n').filter((l) => l.startsWith(`  ${JSON.stringify(k)}: `) || l.startsWith(`  '${k.replace(/'/g, "\\'")}': `)).length;
  const missing = KEYS.flatMap((k) => [['zh', zh], ['ja', ja]].filter(([, d]) => row1(d, k) !== 1).map(([n]) => `${n}: ${k}`));
  ok(missing.length === 0, 'every new word of the follow has ONE zh and ONE ja row (either quote style)', missing);
});

await guard('§14 residual (the wrapper\'s half, r10099 (6))', () => {
  // AN OLDER WRAPPER's FRAME: a notification queued BESIDE a person's message, its peer `user` record with msgId '' and its item with no
  // msgId (a wrapper before W2), so no chip can join it and it never floats: it is drawn where it ARRIVED — above the person's afloat
  // bubble — though the agent takes it AFTER that message. Since W2 a frame carries ONE id and U3 floats its card (§16 (4)); this road stays
  // the older wrapper's, by the record
  const P_REC = { type: 'acp', kind: 'user', msgId: '', content: [{ type: 'text', text: 'P the nightly job finished' }], peer: { name: 'Background Work · nightly', body: null, kind: 'notification' } };
  const Q_MP = { type: 'acp', kind: 'queue_changed', items: [{ id: 'q-m-m', msgId: 'm-m', preview: 'm-m', text: 'm-m', ts: 1, kind: 'user', from: null }, { id: 'q-p', msgId: '', preview: 'Message from Background Work · nightly', ts: 2, kind: 'peer', from: 'Background Work · nightly' }], turn_id: 'p1-4242', verbs: AGY_VERBS, fresh: true };
  const { mm } = liveA([...SCENE(), P_REC, Q_MP]);
  const m = mm.messages.find((x) => x.webuiMsgId === 'm-m');
  ok(gateOf(m) && S(aOrder(mm).slice(-2)) === S(['P', 'M[queued]']) && S(mm.afloatIds()) === S([m.id]),
    'RESIDUAL — AN OLDER WRAPPER\'s FRAME (msgId \'\', before W2\'s one id; §16 (4) floats a frame that names its id): a notification queued after the person\'s message is drawn where it arrived, ABOVE the person\'s afloat bubble, though the agent takes it after', aOrder(mm));
});

// ── §15 B-f3d9 U2 (主开发 r10243 — «YES, as written, one unit, a FULL round»): THE PAGE's OTHER HALF ──
// The records are W1's, exactly as data/bin/agy-wrapper.js writes them: prompt_start and «written» carry the same three ids {queueId
// (the id the listing held; null = written at once), msgId, promptId}; «not_written» {queueId, msgId, promptId, why}, its why from
// the closed list; a prompt cancelled or ended in its waits writes a prompt_end with NO prompt_start; the drain un-lists a message before
// its waits. Every RED below is at 9d272c0a0 (the train with W1 + the U1 chain), by name; a leg green there names the copy that cuts it.
console.log('§15 B-f3d9 U2: the bubble lands at its «written»; a «not_written» says its fate; the AGY_ERROR line; a wait says what the stream witnessed; a session that ended with a message still waiting');
const T0 = Date.parse('2026-12-08T10:00:00.000Z');
const atSec = (sec) => new Date(T0 + sec * 1000).toISOString();
const W = {
  start: (n, msgId = null, queueId = null, sec = 0) => ({ ts: atSec(sec), type: 'acp', kind: 'prompt_start', promptId: `p${n}-4242`, blocks: 1, queueId, msgId }),
  written: (n, msgId = null, queueId = null, sec = 0) => ({ ts: atSec(sec), type: 'acp', kind: 'written', queueId, msgId, promptId: `p${n}-4242` }),
  notWritten: (msgId, why, n = null) => ({ type: 'acp', kind: 'not_written', queueId: 'q-' + msgId, msgId, promptId: n ? `p${n}-4242` : null, why }),
  end: (n, stopReason = 'end_turn', error = null) => ({ type: 'acp', kind: 'prompt_end', promptId: `p${n}-4242`, stopReason, error }),
  queue: (turn, ...msgIds) => ({ type: 'acp', kind: 'queue_changed', items: msgIds.map((m) => ({ id: 'q-' + m, msgId: m, preview: m, text: m, ts: 1, kind: 'user', from: null })), turn_id: turn ? `p${turn}-4242` : null, verbs: AGY_VERBS, fresh: true }),
  dropped: (by, items, turnId = null) => ({ type: 'acp', kind: 'queue_dropped', dropId: `4242-${by}`, by, turnId, items: items.map(([id, msgId]) => ({ id, msgId, ts: 1, text: 'M the mid-turn message', cut: false, attachments: [] })), omitted: 0 }),
  removed: (msgId, reason = null) => ({ type: 'acp', kind: 'queue_op_result', op: 'remove', id: 'q-' + msgId, ok: true, msg_id: msgId, ...(reason ? { reason } : {}) }),
};
// turn 1: A typed while idle and written at once; it starts a subagent; M is sent meanwhile and the wrapper queues it
const U_HEAD = () => [SES(), A.preview('A start a reviewer', 'm-a'), A.user('A start a reviewer', 'm-a'), W.start(1, 'm-a', null, 0), W.written(1, 'm-a', null, 0), A.chunk(2, 'Starting a reviewer'), A.spawn(3), A.sub(3, 's1')];
const U_TURN1 = () => [...U_HEAD(), ...SENT(), A.chunk(5, 'The reviewer reported')];
const U_DRAINED = () => [...U_TURN1(), W.end(1), W.queue(null)];   // turn 1 ends; the drain takes M off the list: M's prompt is in its waits
const U_LANDED = ['A', 'said:Starting a', 'sub:s1', 'said:The review'];
const M_TURN = (n, sec = 90) => [W.queue(null), W.start(n, 'm-m', 'q-m-m', sec), W.written(n, 'm-m', 'q-m-m', sec), A.chunk(19, 'reply to M'), W.end(n)];
const uStates = (mm) => mm.messages.filter((m) => m.role === 'user').map((m) => `${m.webuiMsgId}:${m.queueState || '-'}`);
// `statuses: false` for a scene that ends with NO turn end (an exit writes none): the rebuild closes a turn's open text at the history's
// end (the history road's own close, the base's), while the live view keeps it open until the page's exit — the cards, their order
// and their chips are still judged
async function liveIsRebuild(records, id, { statuses = true } = {}) {
  const lv = liveM(records, id), rb = await rebuilt(records, id);
  return S(cIds(rb.whole)) === S(cIds(lv.mm)) && S(cIds(rb.sliced)) === S(cIds(lv.mm)) && S(uStates(rb.whole)) === S(uStates(lv.mm)) && S(uStates(rb.sliced)) === S(uStates(lv.mm))
    && (!statuses || S(rb.whole.messages.map((m) => [m.status, textOf(m)])) === S(lv.mm.messages.filter((m) => !isInit(m)).map((m) => [m.status, textOf(m)])));
}
const putbacks = (metas) => metas.filter((o) => o.subtype === 'queue-putback');

await guard('§15 written (U2a)', async () => {
  const { mm, ops, metas } = liveM(U_DRAINED(), 'mo-u2-w');
  const m = byMsgId(mm, 'm-m'), q = metas.filter((o) => o.subtype === 'queue').pop() || null;
  ok(gateOf(m) && m.queueState === 'queued' && S(mm.afloatIds()) === S([m.id]) && S(cOrder(mm)) === S([...U_LANDED, 'M[queued]']),
    'THE UN-LISTING ONLY REDRAWS THE STRIP: the wrapper took M off its list (its prompt is in its waits, nothing written) — M still waits, «Queued», afloat at the tail (RED at 9d272c0a0: the un-listing lands it, no chip)', { order: cOrder(mm), afloat: mm.afloatIds() });
  ok(gateOf(q) && Array.isArray(q.items) && q.items.length === 0 && S(q.held) === S(['m-m']), '…the strip\'s op names it as waiting unlisted (`held`): the page\'s own reading of the list keeps its chip (RED at 9d272c0a0: no `held`)', q);
  const mid = createMessageManager('antigravity', 'mo-u2-w'); mid.convertHistory(U_DRAINED().map(clone));
  const mr = byMsgId(mid, 'm-m');
  ok(gateOf(mr) && mr.queueState === 'queued' && S(mid.afloatIds()) === S([mr.id]), '…a reload inside the prompt\'s waits draws M waiting, as the live view did (live = rebuild)', mid.afloatIds());
  for (const r of M_TURN(2, 60).slice(1)) mm.processLive(clone(r));
  ok(m.queueState === null && mm.afloatIds().length === 0 && S(cOrder(mm)) === S([...U_LANDED, 'M', 'said:reply to M']) && S(replayA(ops)) === S(idsOf(mm)),
    'THE BUBBLE LANDS ON THE POSITIVE RECORD: «written» for its msgId lands M at the head of the turn whose prompt_start names it — right above its answer, no chip; a client replaying the ops holds the order', cOrder(mm));
  ok(await liveIsRebuild([...U_DRAINED(), ...M_TURN(2, 60).slice(1)], 'mo-u2-w'), '…live = rebuild: convertHistory and convertHistoryAsync draw the same cards, chips and words');
  // the page's reading of a list (chat-view `_reconcileQueueChips`, lifted): a bubble the op names `held` keeps its chip
  const cvs = read('src/lib/chat-view.js');
  const a = cvs.indexOf('\n  _reconcileQueueChips(items, held = null) {'), b = cvs.indexOf('\n  }\n', a);
  const RQ = a > 0 && b > a ? new Function(`return class { ${cvs.slice(a, b + 4)} _msgIdOf(m) { return String(m.webuiMsgId || ''); } _clearQueueChip(m) { m.queueState = null; } }`)() : null;
  const v = RQ ? Object.assign(new RQ(), { _messages: [{ webuiMsgId: 'm-m', queueState: 'queued' }, { webuiMsgId: 'm-x', queueState: 'queued' }] }) : null;
  if (v) v._reconcileQueueChips([], ['m-m']);
  ok(gateOf(v) && S(v._messages.map((x) => x.queueState)) === S(['queued', null]), '…the page keeps a `held` bubble\'s «Queued» and still retires a chip nothing names (RED at 9d272c0a0: it retires both — `_reconcileQueueChips(items)` reads the list alone)', v && v._messages);
  // …and a `held` bubble's chip offers NO press while it is being handed (chat-view `_queueChipSteer`, lifted): no row to steer, and the
  // press of before said «no longer queued — it already ran» of a message that had not run
  const c = cvs.indexOf('\n  _queueChipSteer(msg) {'), d = cvs.indexOf('\n  }\n', c);
  const QS = c > 0 && d > c ? new Function('queueRowSteerable', `return class { ${cvs.slice(c, d + 4)} _queueCaps() { return { steer: true }; } _msgIdOf(m) { return String(m.webuiMsgId || ''); } _steerQueuedMessage() { } }`)(QC.queueRowSteerable) : null;   // U3's follow (r10778): the method asks THE ONE GATE (src/queue-chips.js)
  const sv = QS ? Object.assign(new QS(), { _queue: [{ id: 'q-x', msgId: 'm-x' }], _queueHeld: new Set(['m-m']) }) : null;
  ok(gateOf(sv) && sv._queueChipSteer({ webuiMsgId: 'm-m' }) === null && typeof sv._queueChipSteer({ webuiMsgId: 'm-x' }) === 'function',
    '…a `held` bubble\'s chip offers no press while it is handed (its title says the wait only); a listed bubble keeps its press (RED at 9d272c0a0: the held chip is pressable, and its press says «it already ran»)', sv && { held: sv._queueChipSteer({ webuiMsgId: 'm-m' }) });
});

await guard('§15 put back (the four whys, U2a)', async () => {
  // a prompt in its waits that leaves with an end of its own (no prompt_start) — its end's words stay; M floats below them
  const ENDED = {
    'ended-before-written': W.end(2, 'error', { message: 'interrupted' }),   // a result ended it in its waits — an OLDER record's why (W2 no longer makes it), still read (主开发 r10284)
    'not-running': W.end(2, 'error', { message: 'Antigravity is not running' }),
  };
  for (const why of Object.keys(ENDED)) {
    const recs = [...U_DRAINED(), ENDED[why], W.notWritten('m-m', why, 2), W.queue(null, 'm-m')];
    const { mm } = liveM(recs, 'mo-u2-p-' + why);
    const m = byMsgId(mm, 'm-m'), o = cOrder(mm);
    const older = why === 'ended-before-written' ? ' — r10284: an older record\'s why the page keeps reading' : '';
    ok(gateOf(m) && m.queueState === 'queued' && S(mm.afloatIds()) === S([m.id]) && o[o.length - 1] === 'M[queued]' && /^sys:Error/.test(o[o.length - 2]),
      `${why}${older}: the wrapper lists M again under its own id — it WAITS AGAIN, «Queued», afloat below every card drawn since, the prompt's own end above it (RED at 9d272c0a0: M stays where the first un-listing landed it, above that end)`, o);
    for (const r of M_TURN(3)) mm.processLive(clone(r));
    const o2 = cOrder(mm);
    ok(m.queueState === null && S(o2.slice(-2)) === S(['M', 'said:reply to M']) && /^sys:Error/.test(o2[o2.length - 3]), `${why}: …and it lands at its OWN «written», at the head of the turn that takes it (RED at 9d272c0a0: above the end of the prompt that never ran, apart from its answer)`, o2);
    ok(await liveIsRebuild([...recs, ...M_TURN(3)], 'mo-u2-p-' + why), `${why}: …live = rebuild`);
  }
  // steered-over: N is sent while M's prompt is in its waits and steered — the wrapper ends M's prompt (cancelled, never written), drains
  // N, lists M again behind it (requeuePerson after the steering message; N already drained ⇒ the head)
  const SO = [...U_DRAINED(), A.preview('N steer me first', 'm-n'), A.user('N steer me first', 'm-n'), W.queue(2, 'm-n'), { type: 'acp', kind: 'queued_input', msg_id: 'm-n', turn_id: 'p2-4242' },
    { type: 'acp', kind: 'queue_op_result', op: 'steer', id: 'q-m-n', ok: true, msg_id: 'm-n' }, W.queue(2, 'm-n'), W.end(2, 'cancelled'), W.queue(null), W.notWritten('m-m', 'steered-over', 2), W.queue(3, 'm-m'),
    W.start(3, 'm-n', 'q-m-n', 70), W.written(3, 'm-n', 'q-m-n', 70), A.chunk(11, 'reply to N')];
  const so = liveM(SO, 'mo-u2-so'), ms = byMsgId(so.mm, 'm-m');
  ok(gateOf(ms) && ms.queueState === 'queued' && S(cOrder(so.mm)) === S([...U_LANDED, 'N', 'said:reply to N', 'M[queued]']),
    'steered-over: the steering message N lands at ITS «written», at the head of its turn, and M waits again, «Queued», afloat below N\'s turn (RED at 9d272c0a0: M landed at its first un-listing, above an «Interrupted» and above N)', cOrder(so.mm));
  for (const r of [W.end(3), ...M_TURN(4)]) so.mm.processLive(clone(r));
  ok(S(cOrder(so.mm)) === S([...U_LANDED, 'N', 'said:reply to N', 'M', 'said:reply to M']) && S(replayA(so.ops)) === S(idsOf(so.mm)), 'steered-over: …M lands at its own «written», right above its answer; the ops replayed hold the order', cOrder(so.mm));
  ok(await liveIsRebuild([...SO, W.end(3), ...M_TURN(4)], 'mo-u2-so'), 'steered-over: …live = rebuild');
  // not-signed-in, the FIRST prompt of a process: its un-listing came before this view read any W1 record (the road of before landed
  // it); the «not_written» switches the road and M FLOATS AGAIN
  const NSI = [SES(), A.preview('M typed while it starts', 'm-m'), A.user('M typed while it starts', 'm-m'), W.queue(null, 'm-m'), { type: 'acp', kind: 'queued_input', msg_id: 'm-m', turn_id: null }, W.queue(null),
    W.end(1, 'error', { message: 'Antigravity is not signed in' }), W.notWritten('m-m', 'not-signed-in', 1), W.queue(null, 'm-m')];
  const ns = liveM(NSI, 'mo-u2-nsi'), mn = byMsgId(ns.mm, 'm-m');
  ok(gateOf(mn) && mn.queueState === 'queued' && S(ns.mm.afloatIds()) === S([mn.id]) && S(cOrder(ns.mm)) === S(['sys:Error: Ant', 'M[queued]']),
    'not-signed-in: a bubble the road of before had landed (its un-listing came before this view read any «written») FLOATS AGAIN at its «not_written» — «Queued», below the prompt\'s own end (RED at 9d272c0a0: it stays above that end, wearing «Queued»)', cOrder(ns.mm));
  for (const r of M_TURN(2)) ns.mm.processLive(clone(r));
  ok(S(cOrder(ns.mm)) === S(['sys:Error: Ant', 'M', 'said:reply to M']), 'not-signed-in: …and it lands at its own «written»', cOrder(ns.mm));
  ok(await liveIsRebuild([...NSI, ...M_TURN(2)], 'mo-u2-nsi'), 'not-signed-in: …live = rebuild');
});

await guard('§15 fates (removed · stop · exit, U2a)', async () => {
  const rmAlone = liveM([...U_TURN1(), W.notWritten('m-m', 'removed'), W.queue(1)], 'mo-u2-rm');
  const rmBoth = liveM([...U_TURN1(), W.notWritten('m-m', 'removed'), W.removed('m-m'), W.queue(1)], 'mo-u2-rm2');
  ok(byMsgId(rmAlone.mm, 'm-m')?.queueState === 'removed' && byMsgId(rmBoth.mm, 'm-m')?.queueState === 'removed',
    'removed ⇒ the existing «Removed» — said by «not_written» itself, and the same beside its companion queue_op_result (RED at 9d272c0a0: the leaving record alone leaves no chip — the un-listing landed M as if it ran)', { alone: uStates(rmAlone.mm), both: uStates(rmBoth.mm) });
  // a «not_written» stop / exit / exit-while-sending says NOTHING by itself: the put-back's own record stamps the bubble and toasts
  const quiet = {};
  for (const why of ['stop', 'exit', 'exit-while-sending']) {
    const p = liveM(U_TURN1(), 'mo-u2-q-' + why), n0 = p.ops.length, mp = byMsgId(p.mm, 'm-m');
    p.mm.processLive(clone(W.notWritten('m-m', why)));
    quiet[why] = p.ops.length === n0 && mp.queueState === 'queued';
  }
  ok(Object.values(quiet).every(Boolean), 'stop / exit / exit-while-sending: the leaving record itself changes no chip and moves nothing — the put-back\'s words are its own record\'s (its RED: a copy whose why→fate map sends these whys to the wait-again road re-floats a line that is back in the input box)', quiet);
  const STOP_Q = [...U_TURN1(), W.notWritten('m-m', 'stop'), W.removed('m-m', 'stopped'), W.dropped('stop', [['q-m-m', 'm-m']], 'p1-4242'), W.queue(1), W.end(1, 'cancelled')];
  const EX = [...U_TURN1(), W.notWritten('m-m', 'exit'), W.dropped('exit', [['q-m-m', 'm-m']]), W.queue(null)];
  const EXW = [...U_DRAINED(), W.notWritten('m-m', 'exit-while-sending', 2), W.queue(null, 'm-m'), W.dropped('exit', [['q-m-m', 'm-m']]), W.queue(null)];
  const fate = {};
  for (const [name, recs] of [['stop', STOP_Q], ['exit', EX], ['exit-while-sending', EXW]]) {
    const f = liveM(recs, 'mo-u2-f-' + name), pb = putbacks(f.metas);
    fate[name] = { chip: byMsgId(f.mm, 'm-m')?.queueState, toasts: pb.length, n: pb[0] && pb[0].n, by: pb[0] && (pb[0].by || 'stop'), same: await liveIsRebuild(recs, 'mo-u2-f-' + name, { statuses: name !== 'exit' }) };   // the exit scene writes no turn end
  }
  ok(fate.stop.chip === 'removed' && fate.stop.toasts === 1 && fate.stop.n === 1 && fate.stop.by === 'stop' && fate.exit.chip === 'removed' && fate.exit.toasts === 1 && fate.exit.by === 'exit' && fate['exit-while-sending'].chip === 'removed' && fate['exit-while-sending'].toasts === 1 && fate['exit-while-sending'].by === 'exit' && Object.values(fate).every((x) => x.same),
    'stop / exit / exit-while-sending ⇒ the put-back\'s own words: «Removed» and ONE toast that says its words are back in the input box (by Stop, or by the conversation\'s end); live = rebuild', fate);
});

await guard('§15 no «Interrupted» for a prompt never written (U2a)', async () => {
  const STOP_W = [...U_DRAINED(), W.dropped('stop', [['p2-4242', 'm-m']], 'p2-4242'), W.end(2, 'cancelled'), W.notWritten('m-m', 'stop', 2)];
  const sw = liveM(STOP_W, 'mo-u2-sw');
  ok(!cOrder(sw.mm).includes('I') && byMsgId(sw.mm, 'm-m')?.queueState === 'removed' && putbacks(sw.metas).length === 1,
    'a STOP while M\'s prompt was in its waits: no «Interrupted» — that prompt was never written (no «written» for its promptId), no turn started; M reads the put-back\'s «Removed» and its toast (RED at 9d272c0a0: «Interrupted»)', cOrder(sw.mm));
  ok(await liveIsRebuild(STOP_W, 'mo-u2-sw'), '…live = rebuild');
  const SO = [...U_DRAINED(), { type: 'acp', kind: 'queue_op_result', op: 'steer', id: 'q-m-n', ok: true, msg_id: 'm-n' }, W.end(2, 'cancelled'), W.notWritten('m-m', 'steered-over', 2), W.queue(3, 'm-m')];
  ok(!cOrder(liveM(SO, 'mo-u2-si').mm).includes('I'), '…and a STEER that cancels it in its waits: no «Interrupted» either (RED at 9d272c0a0: «Interrupted»)');
  const STARTED = [...U_TURN1(), W.notWritten('m-m', 'stop'), W.removed('m-m', 'stopped'), W.dropped('stop', [['q-m-m', 'm-m']], 'p1-4242'), W.queue(1), W.end(1, 'cancelled')];
  ok(cOrder(liveM(STARTED, 'mo-u2-st').mm).filter((x) => x === 'I').length === 1, '…a turn that DID start (its «written» read) keeps its «Interrupted»');
});

await guard('§15 the AGY_ERROR line (U2a)', async () => {
  const AGY_ERR = { type: 'acp', kind: 'notice', level: 'error', text: 'Antigravity: model unavailable', noticeKind: 'agy-error' };
  const turn = (after) => [SES(), A.preview('A go', 'm-a'), A.user('A go', 'm-a'), W.start(1, 'm-a'), W.written(1, 'm-a'), A.chunk(2, 'Working'), AGY_ERR, ...after];
  const noticeOf = (mm) => mm.messages.find((m) => m.noticeKind === 'agy-error') || null;
  const WENT = 'Antigravity noted an error (the turn went on): «model unavailable»';
  const goes = liveM(turn([A.chunk(4, 'Carrying on after it'), W.end(1)]), 'mo-u2-e1'), gn = noticeOf(goes.mm);
  const edit = goes.ops.find((o) => o.op === 'edit' && gn && o.id === gn.id && o.fields && o.fields.status === 'complete');
  ok(gateOf(gn) && gn.status === 'complete' && gn.content[0].text === WENT && S(gn.content[0].agyError) === S({ words: 'model unavailable', wentOn: true }) && !!edit,
    'THE TURN WENT ON AFTER IT (the agent\'s own stream: its next chunk): the notice reads «Antigravity noted an error (the turn went on)», the vendor\'s words kept, never an error card — one edit op (RED at 9d272c0a0: «Error: Antigravity: model unavailable», status error, as if the turn failed)', gn && { status: gn.status, content: gn.content });
  const ends = noticeOf(liveM(turn([W.end(1)]), 'mo-u2-e2').mm);
  ok(gateOf(ends) && ends.content[0].text === WENT, '…the turn\'s own end with end_turn says it went on too', ends && ends.content[0].text);
  const fails = liveM(turn([W.end(1, 'error', { message: 'model unavailable' })]), 'mo-u2-e3'), fn = noticeOf(fails.mm);
  ok(gateOf(fn) && fn.status === 'error' && fn.content[0].text === 'Error: Antigravity: model unavailable' && !fn.content[0].agyError && cOrder(fails.mm).slice(-1)[0] === 'sys:Error: mod',
    'A TURN THAT THEN ENDS FAILED: the notice keeps the words it was drawn with, and the turn keeps its own error card below it', cOrder(fails.mm));
  const idle = liveM([SES(), A.preview('A go', 'm-a'), A.user('A go', 'm-a'), W.start(1, 'm-a'), W.written(1, 'm-a'), W.end(1), AGY_ERR, W.start(2), W.written(2), A.chunk(6, 'Next turn')], 'mo-u2-e4');
  ok(noticeOf(idle.mm)?.status === 'error', '…a line read with no turn live (stderr lags the result) is never re-worded by a later turn\'s records');
  ok(await liveIsRebuild(turn([A.chunk(4, 'Carrying on after it'), W.end(1)]), 'mo-u2-e1') && await liveIsRebuild(turn([W.end(1, 'error', { message: 'model unavailable' })]), 'mo-u2-e3'), '…live = rebuild: the same records in the same order decide the same words');
  const NW = await import(path.join(REPO, 'src/lib/notice-words.js'));
  const fill = (k, p) => k.replace(/\{(\w+)\}/g, (x, n) => (p && n in p ? String(p[n]) : x));
  const cr = read('src/lib/chat-renderers.js');
  ok(NW.agyErrorWentOnWords({ words: 'model unavailable' }, fill) === WENT && cr.includes("msg.noticeKind === 'agy-error' && msg.content?.[0]?.agyError?.wentOn") && cr.includes('escHtml(agyErrorWentOnWords(msg.content[0].agyError, t))'),
    '…the page words it in the reader\'s language from the facts (src/lib/notice-words.js agyErrorWentOnWords) — the same sentence as the record\'s English');
});

await guard('§15 dead turn (record 3509\'s round point (6))', async () => {
  const died = liveM([SES(), ...SCENE(), SES()], 'mo-u2-d');
  ok(died.metas.filter((o) => o.subtype === 'turn_complete').length === 1, '`_endDeadTurn` emits turn_complete, as a prompt_end does: a turn ended — the page\'s turn epoch moves and its typing stops (RED at 9d272c0a0: none)', died.metas.map((o) => o.subtype));
});

await guard('§15 a wrapper that writes no «written» (U2a)', async () => {
  // an older agy wrapper, or acp-wrapper (OpenCode): no «written», no «not_written» — today's landing at the un-listing, by the records
  for (const h of ['antigravity', 'opencode']) {
    const { mm } = liveA([...SCENE(), A.end(1), A.queue()], 'mo-u2-old-' + h, h);
    const m = mm.messages.find((x) => x.webuiMsgId === 'm-m');
    const landed = gateOf(m) && m.queueState === null && mm.afloatIds().length === 0;
    for (const r of [A.start(2), A.chunk(9, 'reply to M'), A.end(2)]) mm.processLive(clone(r));
    ok(landed && S(aOrder(mm)) === S(END_ORDER), `${h}, its wrapper writing no «written»: the un-listing lands M at the head of the turn that takes it, as before (its RED: a copy that starts on the «written» road keeps M afloat at the un-listing)`, aOrder(mm));
  }
  const { mm } = liveA([...SCENE(), A.end(1), A.queue(), A.end(2, 'cancelled')], 'mo-u2-old-i');
  ok(aOrder(mm).filter((x) => x === 'I').length === 1, '…and on that road a prompt_end cancelled with no prompt_start still draws «Interrupted» (acp-wrapper writes that for a Stop in its context wait — no record says it never started)', aOrder(mm));
  const src = read('src/acp-message-manager.js');
  ok((src.match(/this\._writtenRoad = true;/g) || []).length === 2 && /_processWritten\(rec, emit\) \{\n    this\._writtenRoad = true;/.test(src) && /_processNotWritten\(rec, emit\) \{\n    this\._writtenRoad = true;/.test(src) && /this\._writtenRoad = false;/.test(src),
    'THE ONE RULE, by records: only W1\'s two records switch the road (the first «written» or «not_written» this manager reads), never a harness name');
});

await guard('§15 the wait\'s words (U2b)', async () => {
  const WAIT = [...U_HEAD(), ...SENT(), A.chunk(5, 'The reviewer reported')];
  const { mm, ops } = liveM(WAIT, 'mo-u2-wt');
  const m = byMsgId(mm, 'm-m');
  ok(gateOf(m) && S(m.queueWait) === S({ since: T0, subs: 1 }), 'THE WAIT\'s FACTS ride the bubble still «Queued»: T = the running turn\'s prompt_start `ts` (never the queue item\'s own `ts`, 1 here), and the ONE invoke_subagent start the stream showed in this turn (RED at 9d272c0a0: none — the bare «Queued»)', m && m.queueWait);
  const e0 = ops.length;
  mm.processLive(clone(A.spawn(7)));
  mm.processLive(clone({ type: 'acp', kind: 'update', sessionId: ACID, update: { sessionUpdate: 'tool_call', toolCallId: `${ACID}:8`, title: 'run_command', kind: 'execute', status: 'in_progress', rawInput: { CommandLine: 'ls' } } }));
  mm.processLive(clone(A.sub(9, 's9')));   // a subagent card with no start row in this turn's stream
  const waitEdits = ops.slice(e0).filter((o) => o.op === 'edit' && o.fields && 'queueWait' in o.fields);
  ok(S(m.queueWait) === S({ since: T0, subs: 2 }) && waitEdits.length === 1 && waitEdits[0].id === m.id, '…a second invoke_subagent start counts (one edit op); another tool, or a subagent card with no start row, never does — only what the stream WITNESSED', { wait: m.queueWait, edits: waitEdits.length });
  mm.processLive(clone(W.end(1)));
  ok(m.queueWait === null, '…the turn ended: no running turn, no age (the words of before)', m.queueWait);
  const rb = createMessageManager('antigravity', 'mo-u2-wt'); rb.convertHistory(WAIT.map(clone));
  ok(S(byMsgId(rb, 'm-m')?.queueWait) === S({ since: T0, subs: 1 }), '…live = rebuild: the rebuild puts the same facts on the bubble');
  ok(!live(SHOT()).mm.messages.some((x) => 'queueWait' in x), '…the claude normalizer puts none (its chip and strip keep their words)');
  // THE WORDS: the product's own duration words (page-time `span`), a count only when witnessed, nothing of life
  const PT = await import(path.join(REPO, 'src/lib/page-time.js'));
  const WW = await import(path.join(REPO, 'src/lib/wait-words.js'));
  const AGE = (2 * 3600 + 14 * 60) * 1000;
  ok(PT.span(AGE) === '2 h 14 min' && WW.waitFacts(T0, 0, T0 + AGE) === 'running ' + PT.span(AGE) && WW.waitFacts(T0, 1, T0 + AGE) === 'running 2 h 14 min · 1 subagent started' && WW.waitFacts(T0, 3, T0 + AGE) === 'running 2 h 14 min · 3 subagents started',
    'the age is said by the product\'s own duration helper (page-time `span`: «2 h 14 min» — no new format); «· N subagents started» only for a witnessed count, none for 0', [WW.waitFacts(T0, 0, T0 + AGE), WW.waitFacts(T0, 3, T0 + AGE)]);
  const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const BC = require(path.join(REPO, 'src/backend-caps.js')), AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const stops = BC.doorCapsOf(AM.getBackendMeta('antigravity').caps.inputModes, AGY_VERBS), injects = BC.doorCapsOf(AM.getBackendMeta('codex').caps.inputModes, null);
  const mkEl = () => { const kids = []; return { className: '', type: '', title: '', innerHTML: '', dataset: {}, disabled: false, onclick: null, children: kids, appendChild(c) { kids.push(c); c.parent = this; return c; }, remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); }, querySelector(sel) { const q = /^:scope > \.([\w-]+)$/.exec(sel); return q ? kids.find((k) => String(k.className).split(/\s+/).includes(q[1])) || null : null; } }; };
  const hadDoc = 'document' in globalThis, doc = globalThis.document;
  globalThis.document = { createElement: () => mkEl() };
  let chips = null;
  try {
    const since = Date.now() - AGE;
    const chip = (wait, onSteer, words) => ChatRenderers.applyQueueChip(mkEl(), { id: 'x', role: 'user', queueState: 'queued', ...(wait ? { queueWait: wait } : {}) }, onSteer, null, words);
    const press = () => { };
    const c1 = chip({ since, subs: 3 }, press, { steerStops: true });
    chips = { stopPress: c1.title, data: { ...c1.dataset }, stopNoPress: chip({ since, subs: 0 }, null, { steerStops: true }).title, injectWithWait: chip({ since, subs: 3 }, press, { steerStops: false }).title,
      stopNone: chip(null, press, { steerStops: true }).title, injectNone: chip(null, press, { steerStops: false }).title, label: c1.innerHTML.replace(/<[^>]+>/g, '').trim() };
  } finally { if (hadDoc) globalThis.document = doc; else delete globalThis.document; }
  const INJECT = 'Waiting behind the running turn — steering it injects it now, at the agent’s next reply';
  ok(chips.stopPress === 'Waiting for the running turn to end (running 2 h 14 min · 3 subagents started) — pressing it stops that turn and sends this now' && chips.data.waitSays === 'chip' && chips.data.waitPress === 'stop' && chips.data.waitSubs === '3' && Number(chips.data.waitSince) > 0
    && chips.stopNoPress === 'Waiting for the running turn to end (running 2 h 14 min)' && chips.label === 'Queued',
    'THE CHIP\'s TITLE says the wait and its age, the witnessed count, and the press where it is a stop — its label stays «Queued»; the element carries what the ticker needs (RED at 9d272c0a0: «Waiting for the running turn to end — pressing it stops that turn and sends this now», no age)', chips);
  ok(chips.injectWithWait === INJECT && chips.injectNone === INJECT && chips.stopNone === 'Waiting for the running turn to end — pressing it stops that turn and sends this now',
    '…an inject chip (claude / codex: no fact, pressable) keeps its words, facts or none; a bubble with no facts keeps the words of before', chips);
  const row = [{ id: 'q-m-m', msgId: 'm-m', preview: 'M', text: 'M', kind: 'user', from: null }];
  const waitHtml = ChatInput.queueStripHtml(row, stops, null, null, { wait: { since: Date.now() - AGE, subs: 1 } }), plain = ChatInput.queueStripHtml(row, injects);
  ok(waitHtml.includes('>1 queued — waiting for the running turn to end (running 2 h 14 min · 1 subagent started)</span>') && /data-wait-since="\d+" data-wait-subs="1" data-wait-n="1"/.test(waitHtml) && plain.includes('1 queued — runs after this turn') && !plain.includes('data-wait-since'),
    'THE STRIP\'s HEAD says the wait and its age where the facts are known; codex\'s (none) keeps «1 queued — runs after this turn» (RED at 9d272c0a0: «runs after this turn» everywhere)', { waitHtml: waitHtml.slice(0, 400) });
  const elC = { dataset: { waitSince: String(T0), waitSubs: '2', waitSays: 'chip', waitPress: 'stop' }, title: '' }, elH = { dataset: { waitSince: String(T0), waitSubs: '0', waitN: '2' }, textContent: '' };
  WW.sayWait(elC, T0 + AGE); WW.sayWait(elH, T0 + AGE);
  const cvs = read('src/lib/chat-view.js');
  ok(elC.title === 'Waiting for the running turn to end (running 2 h 14 min · 2 subagents started) — pressing it stops that turn and sends this now' && elH.textContent === '2 queued — waiting for the running turn to end (running 2 h 14 min)'
    && cvs.split("querySelectorAll?.('[data-wait-since]')").length === 2 && cvs.includes("querySelectorAll?.('[data-wait-since]') || []) sayWait(el, now);"),
    'THE ONE-SECOND TICKER gets ONE selector (`[data-wait-since]`) and ONE writer (wait-words `sayWait`): the chip\'s title and the strip head\'s text, current each second', { chip: elC.title, head: elH.textContent });
  const keys = ['running {age}', 'running {age} · 1 subagent started', 'running {age} · {n} subagents started', 'Waiting for the running turn to end ({facts})', 'Waiting for the running turn to end ({facts}) — pressing it stops that turn and sends this now', '{n} queued — waiting for the running turn to end ({facts})'];
  ok(!keys.some((k) => /\b(alive|working|active|busy|thinking)\b/i.test(k)), 'nothing in the words says the agent is alive or working — only the records\' facts (B-f3d9 W4 adds «still working» from the WRAPPER\'s own count alone: §18)', keys);
});

await guard('§15 the session that ended with a message still waiting (U2b)', async () => {
  const BC = require(path.join(REPO, 'src/backend-caps.js')), AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const noField = (h) => !('queuedAtEnd' in BC.capsOf(h).inputModes) && !('queuedAtEnd' in AM.getBackendMeta(h).caps.inputModes);
  ok(BC.capsOf('antigravity').inputModes.queuedAtEnd === 'not-delivered' && AM.getBackendMeta('antigravity').caps.inputModes.queuedAtEnd === 'not-delivered' && noField('claude') && noField('codex') && noField('opencode'),
    'ONE ROW FIELD, declared on the harness row (the page\'s mirror equal, by the mirror law): `inputModes.queuedAtEnd: \'not-delivered\'` where the wrapper keeps the queue in its own memory, says nothing of it when killed, and serves no undelivered door; claude, codex, opencode: none');
  const cvs = read('src/lib/chat-view.js');
  const one = (re) => (cvs.match(re) || []).length;
  ok(one(/\.queuedAtEnd\b/g) === 1 && one(/this\._queuedAtEnd\(\)/g) === 2 && !/queuedAtEnd/.test(read('src/lib/chat-renderers.js')) && !/queuedAtEnd/.test(read('src/lib/undelivered-acts.js')),
    '…read ONCE: chat-view `_queuedAtEnd` is the one reader of the row (its two callers: the stamp and the stopped words); no other page file names it');
  const q1 = (/\n  _queuedAtEnd\(\) \{[^\n]*\}\n/.exec(cvs) || [''])[0];
  const a = cvs.indexOf('\n  _queueEnded(msg) {'), b = cvs.indexOf('\n  }\n', a);
  const ra = cvs.indexOf('\n  _setReadOnly() {'), rb = cvs.indexOf('\n  }\n', ra);
  const ea = cvs.indexOf('\n  _endUnstated() {'), eb = cvs.indexOf('\n  }\n', ea);   // its follow (r10403 (6)): the stamp asks it (absent on an older tree)
  const SW = await import(path.join(REPO, 'src/lib/stopped-why.js'));
  const V = q1 && a > 0 && ra > 0 ? new Function('getBackendMeta', 'stoppedReasonFor', `return class { ${q1} ${cvs.slice(a, b + 4)} ${ea > 0 && eb > ea ? cvs.slice(ea, eb + 4) : ''} ${cvs.slice(ra, rb + 4)} }`)(AM.getBackendMeta, SW.stoppedReasonFor) : null;
  const view = (backend, readOnly, msgs) => Object.assign(new V(), { _backendId: () => backend, _readOnly: readOnly, _messages: msgs, _chatInput: null, _showResumeBar() { }, _refreshQueueChips() { this.refreshed = true; } });
  const stopped = (backend) => { const mq = { id: 'q', role: 'user', webuiMsgId: 'w-q', queueState: 'queued' }, mk = { id: 'k', role: 'user', webuiMsgId: 'w-k', queueState: 'removed' }; const v = view(backend, false, [mq, mk]); v._setReadOnly(); return { q: mq.queueState, k: mk.queueState, ro: v._readOnly, refreshed: !!v.refreshed }; };
  const agy = gateOf(V) ? stopped('antigravity') : null, claude = V ? stopped('claude') : null, codex = V ? stopped('codex') : null;
  ok(gateOf(agy) && agy.q === 'undelivered' && agy.k === 'removed' && agy.ro && agy.refreshed && claude.q === 'queued' && codex.q === 'queued',
    'THE EXITED FRAME (every branch of it turns the view read-only): a bubble still «Queued» becomes «Not delivered» (the existing \'undelivered\' state), drawn where it stands — on the harness whose row says so; claude\'s and codex\'s roads are unchanged (RED at 9d272c0a0: «Queued» for good)', { notDelivered: agy, kept: [claude, codex] });   // keyed by road, never by harness ids (test-harness-add-census)
  const rebuiltView = V ? view('antigravity', true, []) : null, mr = { id: 'r', role: 'user', webuiMsgId: 'w-r', queueState: 'queued' };
  ok(gateOf(rebuiltView) && rebuiltView._queueEnded(mr) === true && mr.queueState === 'undelivered' && view('antigravity', false, [])._queueEnded({ queueState: 'queued' }) === false && /\n    if \(this\._readOnly\) this\._queueEnded\?\.\(msg\);/.test(cvs.slice(cvs.indexOf('\n  _onCreateMessage(msg, place = null) {'), cvs.indexOf('\n  _onCreateMessage(msg, place = null) {') + 400)),
    'A STOPPED SESSION\'s REBUILD (a view built read-only, its history fed through `_onCreateMessage`): the same stamp before its bubble is drawn; a live view stamps nothing');
  const { undeliveredActsFor } = await import(path.join(REPO, 'src/lib/undelivered-acts.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const mkEl = () => { const kids = []; return { className: '', type: '', title: '', innerHTML: '', dataset: {}, disabled: false, onclick: null, children: kids, appendChild(c) { kids.push(c); c.parent = this; return c; }, remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); }, querySelector(sel) { const q = /^:scope > \.([\w-]+)$/.exec(sel); return q ? kids.find((k) => String(k.className).split(/\s+/).includes(q[1])) || null : null; } }; };
  const hadDoc = 'document' in globalThis, doc = globalThis.document;
  globalThis.document = { createElement: () => mkEl() };
  let words = null;
  try {
    const um = { id: 'u', role: 'user', webuiMsgId: 'w-u', queueState: 'undelivered', content: [{ type: 'text', text: 'the words' }] };
    const title = (facts) => ChatRenderers.applyQueueChip(mkEl(), um, null, undeliveredActsFor(um, facts)).title;
    words = { noDoor: title({ readOnly: true, noDoor: true }), door: title({ readOnly: true }) };
  } finally { if (hadDoc) globalThis.document = doc; else delete globalThis.document; }
  ok(words.noDoor === 'The conversation ended before the agent read this message — resume the conversation, then send it again' && words.door === 'The conversation ended before the agent read this message — resume the conversation, then send it again or dismiss it'
    && cvs.includes("noDoor: this._queuedAtEnd() === 'not-delivered' });"),
    'THE STOPPED WORDS follow the row\'s fact: no «dismiss it» where the wrapper serves no undelivered door; claude\'s stopped words unchanged (test-undelivered-chip\'s pins stand) (RED at 9d272c0a0: «…or dismiss it» on that harness)', words);
});

await guard('§15 words: one zh row and one ja row each', () => {
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEYS = ['Antigravity noted an error (the turn went on): «{error}»', 'running {age}', 'running {age} · 1 subagent started', 'running {age} · {n} subagents started', 'Waiting for the running turn to end ({facts})',
    'Waiting for the running turn to end ({facts}) — pressing it stops that turn and sends this now', '{n} queued — waiting for the running turn to end ({facts})', 'The conversation ended before the agent read this message — resume the conversation, then send it again',
    'Being handed to the agent', 'Resume the conversation, then send it again'];   // its follow (r10403 (4), (2))
  const row1 = (dict, k) => dict.split('\n').filter((l) => l.startsWith(`  ${JSON.stringify(k)}: `) || l.startsWith(`  '${k.replace(/'/g, "\\'")}': `)).length;
  const missing = KEYS.flatMap((k) => [['zh', zh], ['ja', ja]].filter(([, d]) => row1(d, k) !== 1).map(([n]) => `${n}: ${k}`));
  ok(missing.length === 0, 'every new word of U2 and its follow has ONE zh and ONE ja row (either quote style)', missing);
});

// ── §15 its FOLLOW (主开发 r10403 — record 3560 TAKEN, held at the pick for one follow), in the order a person sees it ──
// Each RED is at 83dfd12e4 (U2's tip), by name; a leg green there names the copy of the page that cuts its wiring, run beside it.
console.log('§15 its follow (r10403): the held word at an attach and at a redraw; the next step in the open; a bubble being handed; each error notice decided; an end the hub states; an unknown why said once; the zh and ja wait words');
/** chat-view's REAL methods, lifted by their own text (`src`: the file, or a copy a control cut a line from); `names` = each method's head
 *  as written (a name ending in «(» is the head's start: its parameters are not repeated here) — one absent on an older tree is left out
 *  (the leg judges what the rest does); `params` = the module names they read */
const liftCv = (src, names, params = {}, extra = '') => {
  const parts = [];
  for (const n of names) { const i = src.indexOf(n.endsWith('(') ? `\n  ${n}` : `\n  ${n} {`), j = i > 0 ? src.indexOf('\n  }\n', i) : -1; if (i > 0 && j > i) parts.push(src.slice(i, j + 4)); }
  return parts.length ? new Function(...Object.keys(params), `return class { ${extra} ${parts.join(' ')} }`)(...Object.values(params)) : null;
};
const mkElF = () => { const kids = []; return { className: '', type: '', title: '', innerHTML: '', textContent: '', dataset: {}, disabled: false, onclick: null, children: kids, appendChild(c) { kids.push(c); c.parent = this; return c; }, remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); }, querySelector(sel) { const q = /^:scope > \.([\w-]+)$/.exec(sel); return q ? kids.find((k) => String(k.className).split(/\s+/).includes(q[1])) || null : null; } }; };
/** a stand-in `document` for the renderer's elements while `fn` runs (as the legs above do) */
const withDoc = async (fn) => { const hadDoc = 'document' in globalThis, doc = globalThis.document; globalThis.document = { createElement: () => mkElF() }; try { return await fn(); } finally { if (hadDoc) globalThis.document = doc; else delete globalThis.document; } };
const CV_QUEUE = ['_setQueue(', '_heldKept()', '_reconcileQueueChips(items, held = null)', '_clearQueueChip(msg)', '_queueChipSteer(msg)', '_msgIdOf(msg)'];
const pageStubs = () => ({ sessionId: 's', _queue: [], _chatInput: null, _statusBar: null, _queueCaps() { return { steer: true }; }, _setQueueSupported() { }, _refreshQueueChips() { }, _drainPendingSteers() { }, _steerQueuedMessage() { }, _chipRead() { } });

await guard('§15 B-b79a: what the page says of a row that waits for a start of its own, and of words that nothing keeps', async () => {
  const cvs = read('src/lib/chat-view.js'), { queueRowOwn, queueRowSent } = require(path.join(REPO, 'src/queue-chips.js'));
  // «send into the running turn» was pressed for two messages; both are listed now, one by the program, one that waits with its wrapper (`held`: it is refused there)
  const chord = (src) => { const asked = [], said = [], v = new (liftCv(src, ['_drainPendingSteers()'], { t: (s) => s, queueRowOwn }))(); Object.assign(v, { _queue: [{ id: 'q1', msgId: 'm1' }, { id: 'own-1-1', msgId: 'm2', held: 'mode' }, { id: 'q3', msgId: 'm3' }], _pendingSteers: new Map([['m1', 0], ['m2', 0]]), _sendQueueOp: (op, id) => { asked.push(`${op} ${id}`); }, _renderers: { appendSystem: (w) => { said.push(w); } } }); v._drainPendingSteers(); return { asked, said, left: v._pendingSteers.size }; };
  const press = chord(cvs), pressRed = chord(anchored(cvs, 'if (!queueRowOwn(it)) this._sendQueueOp(', 'if (true) this._sendQueueOp(', 'own-not-asked'));
  ok(S(press.asked) === S(['steer q1']) && press.left === 0 && press.said.length === 1 && press.said[0].startsWith('Sent — it does not go into the running turn'), 'sent to go into the running turn, but it waits for a start of its own: the page says that, and asks the wrapper for nothing it would refuse; the other one is asked for', press);
  ok(S(pressRed.asked) === S(['steer q1', 'steer own-1-1']) && pressRed.said.length === 0, 'RED (the row not looked at): it asks, and the person reads a refusal', pressRed);
  const end = (src, p) => { const said = []; new (liftCv(src, ['_sayEndPutBack('], { t: (s, x = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in x ? String(x[k]) : m)), showToast: (w) => { said.push(w); } }))()._sayEndPutBack(p); return said; };
  const kept = end(cvs, { n: 2 }), lost = end(cvs, { n: 2, lost: true }), lostRed = end(anchored(cvs, '    if (op.lost) { showToast(', '    if (false) { showToast(', 'lost-not-said'), { n: 2, lost: true });
  ok(kept.length === 1 && /2 queued message\(s\) were kept: they stand in the input box when you resume it/.test(kept[0]) && lost.length === 1 && /could not be kept for the next time/.test(lost[0]) && S(lostRed) === S(kept), 'a conversation that ended with messages waiting: they come back when it is resumed; where nothing keeps them the page says so, in one sentence; RED: it promises them', { kept, lost, lostRed });
  const part = [end(cvs, { n: 2, missing: 1 }), end(cvs, { n: 0, goal: true }), end(cvs, { n: 1, goal: true })].map((x) => x.join('|'));
  ok(/2 queued message\(s\) were kept.* · 1 more queued message\(s\) could not be kept: they stand in this window/.test(part[0]) && part[1] === 'The conversation ended — its goal stays paused' && part[2].endsWith(' · its goal stays paused'), 'what could not be kept is said beside what was; a goal that stays paused by itself, or behind it', part);
  // a row that waits for its own mode is behind the program's, by the grip and by the keyboard: nothing is put behind it
  const ins = read('src/lib/chat-input.js'), moves = (src) => {
    const sent = [], none = { toggle() { }, remove() { } }, rowOf = (id, top, more = {}) => ({ dataset: { queueId: id, ...more }, classList: none, getBoundingClientRect: () => ({ top, height: 20 }) }), rows = [rowOf('q1', 0), rowOf('q2', 20), rowOf('own-1', 40, { queueOwn: '1' })], grip = { dataset: { queueDrag: 'q1' } }; let on = null;
    const v = Object.assign(new (liftCv(src, ['_moveQueueRow(', '_bindQueueDrag('], { queueRowOwn, queueRowSent, startPointerDrag: (el, e, o) => { on = o; }, requestAnimationFrame: (f) => { f(); return 0; }, cancelAnimationFrame() { } }))(), { _queue: [{ id: 'q1' }, { id: 'q2' }, { id: 'own-1', held: 'mode' }], _queueHas: () => true, _dispatchQueueOp: (op, id, x) => { sent.push(`${id} behind ${x.afterId}`); } });
    v._bindQueueDrag({ classList: none, querySelectorAll: (sel) => (sel === '.chat-queue-item' ? rows : [grip]) }); grip.onpointerdown({ button: 0, clientY: 5, preventDefault() { }, stopPropagation() { } }); on.onMove({ clientY: 58 }); on.onEnd({}, 'release');
    const dragged = sent.splice(0); v._moveQueueRow('q2', 1); v._moveQueueRow('q1', 1); return { dragged, keys: sent };
  };
  const moved = moves(ins), dropRed = moves(anchored(ins, 'if (row.dataset.queueId === id || row.dataset.queueOwn) continue;', 'if (row.dataset.queueId === id) continue;', 'dropped-behind-own')), keyRed = moves(anchored(ins, 'const ids = this._queue.filter((it) => !queueRowOwn(it) && !queueRowSent(it)).map(', 'const ids = this._queue.map(', 'keyed-behind-own'));
  ok(S(moved) === S({ dragged: ['q1 behind q2'], keys: ['q1 behind q2'] }) && S(dropRed.dragged) === S(['q1 behind own-1']) && S(keyRed.keys) === S(['q2 behind own-1', 'q1 behind q2']), 'a row dropped below one that waits for its own mode lands behind the program\'s last one, and the keyboard goes no further; REDS (each not looked at): asked to stand where no row can', { moved, dropRed, keyRed });
  // …one voice for one end: the wrapper's own record comes first; whether anybody can resume the conversation is known to the `exited` frame behind it
  const heard = (src, ...frames) => { const said = [], due = [], v = new (liftCv(src, ['_endPutBack(', '_sayEndPutBack('], { t: (s, x = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in x ? String(x[k]) : m)), showToast: (w) => { said.push(w); }, setTimeout: (f) => due.push(f), clearTimeout: (h) => { if (h) due[h - 1] = null; } }))(); for (const f of frames) v._endPutBack(...f); const early = said.length; for (const f of due) if (f) f(); return { early, said }; };
  const REC = [{ n: 2 }], END = [null, true], NOBODYS = [{ n: 0, lost: true }, true], one = (r, early, s) => r.early === early && r.said.length === 1 && S(r.said) === S(s);
  const recLost = heard(cvs, REC, NOBODYS), recEnd = heard(cvs, REC, END), recOnly = heard(cvs, REC), twice = heard(anchored(cvs, 'if (ended) this._sayEndPutBack(all); else this._endPutTimer', 'this._sayEndPutBack(all); if (!ended) this._endPutTimer', 'said-at-once'), REC, NOBODYS);
  ok(one(recLost, 1, lost) && one(recEnd, 1, kept) && one(recOnly, 0, kept) && twice.said.length === 2, 'the wrapper said at its end that they were kept, and the end says that nobody can resume it: one sentence, the end\'s; an end that says nothing of it, or one that never comes: the wrapper\'s, once; RED (said as it comes): the one, then the other', { recLost, recEnd, recOnly, twice });
});

await guard('§15 follow (1) the held word: the meta road and a redraw with no held word', async () => {
  const cvs = read('src/lib/chat-view.js'), BC = require(path.join(REPO, 'src/backend-caps.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  // the page's REAL meta road: `_onMeta`'s own queue step (its line, verbatim) over the real methods it calls
  const pageOf = (src) => { const qLine = (/\n    if \(op\.subtype === 'queue'\) \{[^\n]*\n/.exec(src) || [null])[0]; return qLine ? liftCv(src, [...CV_QUEUE, '_dropQueueRow(id)'], { LEGACY_QUEUE_VERBS: BC.LEGACY_QUEUE_VERBS, ChatRenderers }, `_onMeta(op) {${qLine}  }`) : null; };
  const mkPage = (P) => (P ? Object.assign(new P(), pageStubs(), { _messages: [{ id: 'M', role: 'user', webuiMsgId: 'm-m', queueState: 'queued' }, { id: 'X', role: 'user', webuiMsgId: 'm-x', queueState: 'queued' }] }) : null);
  const states = (v) => (v ? v._messages.map((m) => m.queueState) : null);
  const q = liveM(U_DRAINED(), 'mo-u2f-meta').metas.filter((o) => o.subtype === 'queue').pop() || null;   // the un-listing's op: M off the list, its «written» not read
  const v = mkPage(pageOf(cvs));
  if (v) v._onMeta(clone(q));
  ok(gateOf(q) && S(q.items) === S([]) && S(q.held) === S(['m-m']) && gateOf(v) && S(states(v)) === S(['queued', null]) && v._queueChipSteer(v._messages[0]) === null,
    'THE META ROAD, the page\'s REAL methods (`_onMeta`\'s queue step → `_setQueue` → `_reconcileQueueChips`; `_queueChipSteer`): the un-listing\'s op names M `held` — its chip stays, with NO press, and a chip nothing names is still retired (green at 83dfd12e4 too: its RED is the copy below)', { op: q, states: states(v) });
  // B-b79a: from when on a picked mode holds is the running wrapper's word, with each list: the menu of the page hears it, and hears that it is gone
  const said = [], bar = {}, vm = mkPage(pageOf(cvs)), mm = new (require(path.join(REPO, 'src/codex-message-manager.js')).CodexMessageManager)('mode-from'); mm.onOp((o) => { if (o.subtype === 'queue') said.push(o); });
  for (const more of [{ mode_from: 'next-message' }, { mode_from: 'some-day' }, {}]) { mm.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'queue_changed', items: [], turn_id: null, verbs: ['remove'], ...more } }); if (vm) { vm._statusBar = bar; vm._onMeta(clone(said.at(-1))); } said.push(bar.modeFrom); }
  ok(S(said.filter((x) => typeof x !== 'object' || x === null)) === S(['next-message', 'some-day', null]), 'the page\'s menu gets the word of the wrapper that runs on from when a mode holds, and no more where it says none (one it does not know has no line there: scripts/test-chat-status-bar-effort.mjs)', said);
  const CUT = 'this._setQueue(op.items, { held: op.held });';
  const vc = cvs.split(CUT).length === 2 ? mkPage(pageOf(cvs.replace(CUT, 'this._setQueue(op.items);'))) : null;
  if (vc) vc._onMeta(clone(q));
  ok(gateOf(vc) && vc._messages[0].queueState === null, '…ITS RED: a copy of the page without `{ held: op.held }` retires M\'s «Queued» at the same op — the bubble looks landed though nothing was written', states(vc));
  // THE DROP-ROW ROAD — every redraw that brings NO held word (`_dropQueueRow`: a «gone» row leaves): the page keeps what it holds
  if (v) { v._queue = [{ id: 'q-y', msgId: 'm-y' }]; v._dropQueueRow('q-y'); }
  ok(gateOf(v) && v._messages[0].queueState === 'queued' && v._queueChipSteer(v._messages[0]) === null,
    '…A REDRAW WITH NO HELD WORD (the drop-row road) keeps what the page holds: M still «Queued», no press (RED at 83dfd12e4: `_setQueue` without held retires M\'s chip and empties the page\'s held list)', states(v));
  // …and the hub's own word replaces it: M written (its edit took the chip off), then an op whose `held` is empty
  if (v) { v._messages[0].queueState = null; v._onMeta({ op: 'meta', subtype: 'queue', items: [], supported: true, verbs: AGY_VERBS, held: [] }); }
  ok(gateOf(v) && v._queueHeld instanceof Set && v._queueHeld.size === 0, '…and the hub\'s own word replaces it: an empty `held` (none is handed now) empties the page\'s list', v && [...(v._queueHeld || [])]);
});

await guard('§15 follow (1) the held word survives an attach, a reconnect, a second device', async () => {
  // THE HUB's HALF: the ACP manager's REAL accessor, live and rebuilt after a restart, read into the attach payload. The hub's attach
  // handler is inline in src/ws-handler.js's message switch (not liftable): its payload line is read by text. The chrome scene cannot place
  // an attach in that window — it is the hub's context fetch and sign-in gate, which no file holds (⑪ names it) — so the page's half is here
  const lv = liveM(U_DRAINED(), 'mo-u2f-at'), rb = createMessageManager('antigravity', 'mo-u2f-at'); rb.convertHistory(U_DRAINED().map(clone));
  const none = ['claude', 'codex'].map((h) => createMessageManager(h, 'mo-u2f-none-' + h)).map((m) => (typeof m.queueHeld === 'function' ? m.queueHeld() : null) || []);
  const ws = read('src/ws-handler.js'), at = ws.indexOf('const livePayload = {'), lp = at > 0 ? ws.slice(at, ws.indexOf('\n              };', at)) : '';
  ok(typeof lv.mm.queueHeld === 'function' && S(lv.mm.queueHeld()) === S(['m-m']) && S(rb.queueHeld()) === S(['m-m']) && S(lv.mm.queueState()) === S([]) && none.every((x) => x.length === 0) && lp.includes('queueHeld: session._normalizer?.queueHeld?.() || [],'),
    'THE ATTACH CARRIES THE HELD LIST: the ACP manager\'s `queueHeld()` names M (off the list, its «written» not read) — live, and rebuilt after a hub restart — and the attach payload carries it beside `queue`; a manager that keeps no such list answers none (RED at 83dfd12e4: no accessor, no field)', { live: lv.mm.queueHeld?.(), rebuilt: rb.queueHeld?.(), none, carried: lp.includes('queueHeld:') });
  // THE PAGE's HALF: its REAL attach step (`_applyLiveMeta` — loadHistory and the re-attach hand it the `attached` payload)
  const cvs = read('src/lib/chat-view.js'), BC = require(path.join(REPO, 'src/backend-caps.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const mkPage = (src) => { const P = liftCv(src, ['_applyLiveMeta(meta)', ...CV_QUEUE], { LEGACY_QUEUE_VERBS: BC.LEGACY_QUEUE_VERBS, ChatRenderers }); return P ? Object.assign(new P(), pageStubs(), { _messages: [{ id: 'M', role: 'user', webuiMsgId: 'm-m', queueState: 'queued' }] }) : null; };   // the attach's slab draws M as the normalizer holds it
  const payload = { queueSupported: true, queueVerbs: AGY_VERBS, queue: lv.mm.queueState(), queueKnown: true, ...(typeof lv.mm.queueHeld === 'function' ? { queueHeld: lv.mm.queueHeld() } : {}) };
  const v = mkPage(cvs);
  if (v) v._applyLiveMeta(clone(payload));
  ok(gateOf(v) && v._messages[0].queueState === 'queued' && v._queueChipSteer(v._messages[0]) === null,
    'THE ATTACH SCENE, the page\'s REAL attach step: the payload\'s held list reaches `_setQueue`; M keeps «Queued», with no press — a reload, a reconnect or a second device in the prompt\'s waits draws what the hub knows (RED at 83dfd12e4: the attach retires M\'s chip — drawn as if it had gone in, though nothing was written)', v && v._messages[0]);
  const HELD_LINE = "      held: ('queueHeld' in meta) ? meta.queueHeld : null,\n";
  const vc = cvs.split(HELD_LINE).length === 2 ? mkPage(cvs.replace(HELD_LINE, '')) : null;
  if (vc) vc._applyLiveMeta(clone(payload));
  const older = { ...payload }; delete older.queueHeld;
  const vo = mkPage(cvs);
  if (vo) vo._applyLiveMeta(clone(older));
  ok(gateOf(vc) && vc._messages[0].queueState === null && gateOf(vo) && vo._messages[0].queueState === null,
    '…ITS RED: a copy of the page without the attach\'s held retires M\'s chip at the same payload — as an older hub\'s payload (no `queueHeld`) does on a fresh page: the reset of before', { cut: vc && vc._messages[0].queueState, older: vo && vo._messages[0].queueState });
});

await guard('§15 follow (2) the next step in the open · (4) a bubble being handed', async () => {
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const { undeliveredActsFor } = await import(path.join(REPO, 'src/lib/undelivered-acts.js'));
  const cvs = read('src/lib/chat-view.js');
  const r = await withDoc(() => {
    const um = { id: 'u', role: 'user', webuiMsgId: 'w-u', queueState: 'undelivered', content: [{ type: 'text', text: 'the words' }] };
    const draw = (facts) => {
      const el = mkElF(), acts = undeliveredActsFor(um, facts);
      ChatRenderers.applyQueueChip(el, um, null, acts); ChatRenderers.applyQueueChip(el, um, null, acts);   // drawn twice: an edit redraws it
      const next = el.children.filter((c) => String(c.className).split(/\s+/).includes('chat-undelivered-next'));
      return { kids: el.children.length, next: next.map((c) => c.textContent), button: next.some((c) => c.type === 'button' || typeof c.onclick === 'function'), title: el.children[0] ? el.children[0].title : null };
    };
    const chipOf = (words, wait) => ChatRenderers.applyQueueChip(mkElF(), { id: 'x', role: 'user', queueState: 'queued', ...(wait ? { queueWait: wait } : {}) }, null, null, words);
    const handed = chipOf({ steerStops: true, handing: true }), handedFacts = chipOf({ steerStops: true, handing: true }, { since: T0, subs: 1 }), between = chipOf({ steerStops: true });
    // the view's REAL redraw hands the word from the hub's held list (`_applyQueueChipsNow` → `_handingWords`)
    const PV = liftCv(cvs, ['_applyQueueChipsNow()', '_queueChipSteer(msg)', '_handingWords(msg, words)', '_msgIdOf(msg)'], { ChatRenderers });
    const elH = mkElF();
    const pv = PV ? Object.assign(new PV(), { _elements: new Map([['H', elH]]), _messages: [{ id: 'H', role: 'user', webuiMsgId: 'm-h', queueState: 'queued' }], _queue: [], _queueHeld: new Set(['m-h']), _queueCaps() { return { steer: true }; }, _steerStops() { return true; }, _undeliveredActsOf: null }) : null;
    if (pv) pv._applyQueueChipsNow();
    return { noDoor: draw({ readOnly: true, noDoor: true }), door: draw({ readOnly: true }), handed: { title: handed.title, disabled: handed.disabled }, handedFacts: { title: handedFacts.title, ticker: 'waitSince' in handedFacts.dataset }, between: between.title,
      view: elH.children[0] ? { title: elH.children[0].title, disabled: elH.children[0].disabled } : null };
  });
  ok(S(r.noDoor.next) === S(['Resume the conversation, then send it again']) && r.noDoor.kids === 2 && !r.noDoor.button && r.noDoor.title === 'The conversation ended before the agent read this message — resume the conversation, then send it again',
    '(2) «NOT DELIVERED» SAYS ITS NEXT STEP IN WORDS A TOUCH SCREEN SHOWS: where the stopped words are the row\'s (no door), «Resume the conversation, then send it again» is drawn beside the chip — small words in the acts\' place, no button; drawn twice, still one (RED at 83dfd12e4: the way forward lives in the chip\'s hover alone)', r.noDoor);
  ok(r.door.kids === 1 && r.door.next.length === 0, '(2) …claude\'s stopped road (its door) is unchanged: the chip alone, its words in its title', r.door);
  ok(r.handed.title === 'Being handed to the agent' && r.handed.disabled === true && r.handedFacts.title === 'Being handed to the agent' && !r.handedFacts.ticker && r.between === 'Waiting for the running turn to end',
    '(4) A BUBBLE HELD BETWEEN TURNS SAYS A TRUE THING: «Being handed to the agent», no press — never «Waiting for the running turn to end» of a turn that ended; a running turn\'s facts on it (its own prompt_start comes just before its «written») change nothing and no ticker rewrites it; a bubble not handed keeps its words (RED at 83dfd12e4: «Waiting for the running turn to end»)', r);
  ok(gateOf(r.view) && r.view.title === 'Being handed to the agent' && r.view.disabled === true, '(4) …the view\'s REAL redraw hands that word from the held list the hub named (chat-view `_applyQueueChipsNow` → `_handingWords`) (RED at 83dfd12e4: its words name a running turn)', r.view);
});

await guard('§15 follow (5) two error notices in one live turn are each decided', async () => {
  const E1 = { type: 'acp', kind: 'notice', level: 'error', text: 'Antigravity: model unavailable', noticeKind: 'agy-error' };
  const E2 = { type: 'acp', kind: 'notice', level: 'error', text: 'Antigravity: quota nearly spent', noticeKind: 'agy-error' };
  const turn = (after) => [SES(), A.preview('A go', 'm-a'), A.user('A go', 'm-a'), W.start(1, 'm-a'), W.written(1, 'm-a'), A.chunk(2, 'Working'), E1, E2, ...after];
  const notices = (mm) => mm.messages.filter((m) => m.noticeKind === 'agy-error').map((m) => [m.status, m.content[0].text]);
  const WENT = (w) => `Antigravity noted an error (the turn went on): «${w}»`;
  const GOES = turn([A.chunk(4, 'Carrying on after them'), W.end(1)]), FAILS = turn([W.end(1, 'error', { message: 'model unavailable' })]);
  const goes = liveM(GOES, 'mo-u2f-e1'), fails = liveM(FAILS, 'mo-u2f-e2');
  ok(S(notices(goes.mm)) === S([['complete', WENT('model unavailable')], ['complete', WENT('quota nearly spent')]]),
    'TWO NOTICES, THEN THE AGENT\'S OWN STREAM: each reads «Antigravity noted an error (the turn went on)» with its own words (RED at 83dfd12e4: the second took the first\'s place — the first kept «Error: Antigravity: model unavailable», as if the turn had failed)', notices(goes.mm));
  ok(S(notices(fails.mm)) === S([['error', 'Error: Antigravity: model unavailable'], ['error', 'Error: Antigravity: quota nearly spent']]),
    'TWO NOTICES, THEN A FAILED END: both keep the words they were drawn with (green at 83dfd12e4 too: a failed end reworded none there either)', notices(fails.mm));
  ok(await liveIsRebuild(GOES, 'mo-u2f-e1') && await liveIsRebuild(FAILS, 'mo-u2f-e2'), '…live = rebuild: the same records in the same order decide the same words');
});

await guard('§15 follow (6) «Not delivered» only at an end the hub states', async () => {
  const cvs = read('src/lib/chat-view.js');
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js')), SW = await import(path.join(REPO, 'src/lib/stopped-why.js')), I18N = await import(path.join(REPO, 'src/lib/i18n.js'));
  const q1 = (/\n  _queuedAtEnd\(\) \{[^\n]*\}\n/.exec(cvs) || [''])[0];
  const RWm = await import(path.join(REPO, 'src/lib/chat-renderers.js'));   // record 4332's follow: the lifted end reads the fork's landing (forkLoadNeverLanded) and its words
  const V = q1 ? liftCv(cvs, ['_queueEnded(msg)', '_endUnstated()', '_setReadOnly()', '_onSigninWall(msg)', '_resumeLoadingEnded()'], { getBackendMeta: AM.getBackendMeta, stoppedReasonFor: SW.stoppedReasonFor, forkLoadNeverLanded: RWm.forkLoadNeverLanded, resumeEndedWords: RWm.resumeEndedWords, t: I18N.t }, q1) : null;
  // the live handler's REAL `exited` branches (chat-view's constructor), lifted by their own text and called on the view
  const xa = cvs.indexOf("\n      } else if (msg.type === 'exited' && msg.sessionId === sessionId) {"), xb = cvs.indexOf("\n      } else if (msg.type === 'lagged' && msg.sessionId === sessionId) {", xa);
  const onExited = xa > 0 && xb > xa ? new Function('t', 'stoppedWhyText', 'exitedLineOf', 'sessionStorage', 'sessionId', 'msg', cvs.slice(xa + '\n      } else '.length, xb) + '\n      }') : null;
  const page = (over = {}) => Object.assign(new V(), { _backendId: () => 'antigravity', _readOnly: false, _messages: [{ id: 'q', role: 'user', webuiMsgId: 'w-q', queueState: 'queued' }], _chatInput: null,
    _showResumeBar() { }, _refreshQueueChips() { }, _hideTyping() { }, _retireLiveClaims() { }, _rewindEnded() { }, _endPutBack() { }, _signInCard: null, _signInHost: null, _signinWall() { return 'terminal'; }, _showSignInCard() { }, _showLoginBar() { }, _renderers: { appendSystem() { } } }, over);
  const exit = (frame) => { const p = page(); onExited.call(p, I18N.t, SW.stoppedWhyText, SW.exitedLineOf, { removeItem() { } }, 'sid-u2f', { type: 'exited', sessionId: 'sid-u2f', ...frame }); return { chip: p._messages[0].queueState, ro: p._readOnly }; };
  // …and a rewind of this tab that is still out is over with an end alone (row B-437e unit 3b)
  const rewindTold = (frame) => { let n = 0; onExited.call(page({ _rewindEnded() { n++; } }), I18N.t, SW.stoppedWhyText, SW.exitedLineOf, { removeItem() { } }, 'sid-u2f', { type: 'exited', sessionId: 'sid-u2f', ...frame }); return n; };
  const ready = gateOf(V) && gateOf(onExited);
  ok(ready && [{ mayRun: { pid: 4242 } }, {}, { reason: 'process_gone' }].map(rewindTold).join() === '0,1,1', 'a rewind that is still out is told of an end, once, and of a may-run mark not at all: that is no end', ready && rewindTold({}));
  const mayRun = ready ? exit({ mayRun: { pid: 4242 } }) : null, ended = ready ? exit({}) : null, gone = ready ? exit({ reason: 'process_gone' }) : null;
  ok(gateOf(mayRun) && mayRun.ro && mayRun.chip === 'queued' && ended.chip === 'undelivered' && gone.chip === 'undelivered',
    'THE EXITED FRAME\'s OWN WORD (its REAL branches, the view\'s live handler): a may-run mark — the keeper could not prove the process, nothing was signalled — turns the view read-only and leaves the bubble «Queued»; an end the frame states (a plain end, the ladder\'s process gone) says «Not delivered» (RED at 83dfd12e4: «Not delivered» right under its own «Not stopped»)', { mayRun, ended, gone });
  const wall = gateOf(V) ? page() : null;
  if (wall) wall._onSigninWall({ reason: 'not_logged_in' });
  ok(gateOf(wall) && wall._readOnly === true && wall._messages[0].queueState === 'queued', '…the sign-in wall (its CLI alive, the view read-only) stamps nothing: «Queued» (RED at 83dfd12e4: «Not delivered»)', wall && wall._messages[0]);
  const rebuildOf = (reason) => {
    const p = page({ _readOnly: true, winInfo: { _openSpec: { backend: 'antigravity', backendSessionId: 'conv-u2f' } }, app: { sidebar: { _allSessions: [{ backend: 'antigravity', backendSessionId: 'conv-u2f', status: 'stopped', stopReason: reason, ...(reason === 'may-run' ? { mayRun: { pid: 4242 } } : {}) }] } } });
    const m = { id: 'r', role: 'user', webuiMsgId: 'w-r', queueState: 'queued' };
    return { stamped: p._queueEnded(m), chip: m.queueState };
  };
  const rbMay = gateOf(V) ? rebuildOf('may-run') : null, rbEnd = gateOf(V) ? rebuildOf('exited-by-itself') : null;
  ok(gateOf(rbMay) && rbMay.stamped === false && rbMay.chip === 'queued' && rbEnd.chip === 'undelivered', '…the rebuild of a stopped row whose stop reason is may-run stamps nothing; a row whose end is stated is stamped (RED at 83dfd12e4: «Not delivered» on the may-run row)', { rbMay, rbEnd });
});

await guard('§15 follow (7) an unknown why from a newer wrapper: one hub log line', async () => {
  const WHY = 'handed-to-a-newer-road';   // a why this hub does not know (a newer wrapper's)
  const said = [], warn0 = console.warn;
  let lv = null, n0 = 0, chip = null;
  console.warn = (...a) => { said.push(a.map(String).join(' ')); };
  try {
    lv = liveM(U_DRAINED(), 'mo-u2f-why'); n0 = lv.ops.length + lv.metas.length;
    lv.mm.processLive(clone(W.notWritten('m-m', WHY, 2)));
    chip = byMsgId(lv.mm, 'm-m')?.queueState || null;
    const rb = createMessageManager('antigravity', 'mo-u2f-why'); rb.convertHistory([...U_DRAINED(), W.notWritten('m-m', WHY, 2)].map(clone));
  } finally { console.warn = warn0; }
  const lines = said.filter((l) => l.includes(JSON.stringify(WHY)));
  ok(lines.length === 1 && /not_written/.test(lines[0]) && chip === 'queued' && lv.ops.length + lv.metas.length === n0,
    'AN UNKNOWN WHY: ONE hub log line names it — once, though the live view and a rebuild both read it — and the page is told nothing new (no op; the bubble keeps «Queued») (RED at 83dfd12e4: no line at all)', { lines, chip });
});

await guard('§15 follow (8) the zh and ja wait words say no life either', async () => {
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const WAIT_KEYS = ['running {age}', 'running {age} · 1 subagent started', 'running {age} · {n} subagents started', 'Waiting for the running turn to end', 'Waiting for the running turn to end ({facts})',
    'Waiting for the running turn to end ({facts}) — pressing it stops that turn and sends this now', '{n} queued — waiting for the running turn to end ({facts})', 'Being handed to the agent'];
  const LIFE = { zh: /活着|存活|活跃|在线|正在工作|工作中|忙|思考|正在处理|处理中/, ja: /生き|稼働中|作業中|動作中|処理中|忙し|思考中|考え中|アクティブ|オンライン/ };
  const rows = WAIT_KEYS.map((k) => ({ k, zh: ZH[k], ja: JA[k] }));
  const bad = rows.filter((x) => typeof x.zh !== 'string' || typeof x.ja !== 'string' || LIFE.zh.test(x.zh) || LIFE.ja.test(x.ja) || /\b(alive|working|active|busy|thinking)\b/i.test(x.k));
  ok(bad.length === 0, 'THE WAIT WORDS SAY NO LIFE IN ANY LANGUAGE: each English key and its zh and ja rows, read whole, say only the records\' facts — the age, the starts, the wait, the handing — never that the agent is alive, working or thinking (before, only the English keys were pinned)', bad.length ? bad : rows);
  ok(LIFE.zh.test('智能体正在工作') && LIFE.ja.test('エージェントは作業中です'), '…the zh and ja readers catch a row that would say it (their control: two planted sentences)');
});

await guard('§15 follow 2 (r10469) a first draw and the press read the held word; the dead turn\'s op; the cap', async () => {
  const cr2 = read('src/lib/chat-renderers.js'), cv2 = read('src/lib/chat-view.js');
  // (1) THE FIRST DRAW: the renderer's own draw line, lifted and run over a stand-in `this` and a capturing applyQueueChip
  const HEAD = '    const q = this._queueChipFor ? this._queueChipFor(msg) : null;\n', at = cr2.indexOf(HEAD), end = at >= 0 ? cr2.indexOf('\n', cr2.indexOf('ChatRenderers.applyQueueChip(', at)) : -1;
  const DRAW = at >= 0 && end > at ? new Function('ChatRenderers', 'el', 'msg', cr2.slice(at, end + 1)) : null;
  const drawWith = (self) => { let got = null; DRAW.call(self, { applyQueueChip: (el, m, onSteer, acts, words) => { got = { onSteer, words }; } }, {}, { webuiMsgId: 'm-h' }); return got; };
  const press = () => { };
  const base = { _canSteerQueue: () => true, _onQueueChipClick: press, _undeliveredActsOf: null, _queueChipWords: () => ({ steerStops: true }) };
  const held = DRAW ? drawWith({ ...base, _queueChipFor: () => ({ steer: null, words: { steerStops: true, handing: true } }) }) : null;
  const noAnswer = DRAW ? drawWith({ ...base, _queueChipFor: null }) : null;
  ok(gateOf(DRAW) && cr2.split(HEAD).length === 3 && held.onSteer === null && held.words.handing === true && noAnswer.onSteer === press && noAnswer.words.handing === undefined,
    'A FIRST DRAW READS THE HELD WORD: both of the renderer\'s own chip draws ask the view (`queueChipFor`) — a bubble being handed is drawn with no press and the handing words; a view with no answer keeps the road of before (RED at a58c2aa83: the first draw passes the press, so a redraw inside the hand-over window wears a pressable chip)', { held, noAnswer: noAnswer && { press: noAnswer.onSteer === press } });
  ok(/queueChipFor: \(msg\) => \(\{ steer: this\._queueChipSteer\(msg\), words: this\._handingWords\(msg, \{ steerStops: this\._steerStops\(\) \}\) \}\),/.test(cv2),
    '…the view\'s answer IS the redraw road\'s own two questions (`_queueChipSteer`, `_handingWords`) — one definition');
  // (1) THE PRESS: `_steerQueuedMessage`, lifted, over a held bubble and a bubble with no row
  const a = cv2.indexOf('\n  _steerQueuedMessage(msg) {'), b = cv2.indexOf('\n  }\n', a);
  const SQ = a > 0 && b > a ? new Function('t', `return class { ${cv2.slice(a, b + 4)} }`)((k) => k) : null;   // its words go through t(): handed the key itself
  const run = (msg) => { const said = [], cleared = [], sent = []; Object.assign(new SQ(), { _queueCaps: () => ({ steer: true }), _queueOpsLive: () => true, _queue: [], _queueHeld: new Set(['m-h']), _msgIdOf: (m) => m.webuiMsgId, _clearQueueChip: (m) => cleared.push(m.webuiMsgId), _renderers: { appendSystem: (x) => said.push(x) }, _sendQueueOp: (...x) => sent.push(x) })._steerQueuedMessage(msg); return { said, cleared, sent }; };
  const ph = SQ ? run({ webuiMsgId: 'm-h', queueState: 'queued' }) : null, pg = SQ ? run({ webuiMsgId: 'm-gone', queueState: 'queued' }) : null;
  ok(gateOf(SQ) && ph.said.length === 0 && ph.cleared.length === 0 && ph.sent.length === 0 && S(pg.said) === S(['That message is no longer queued — it already ran.']) && S(pg.cleared) === S(['m-gone']),
    '…and the PRESS reads it too: a press on a bubble being handed says nothing and moves nothing — never «it already ran» of a message being written; a bubble with no row and no held word keeps today\'s words (RED at a58c2aa83: «That message is no longer queued — it already ran.» and the chip retired)', { held: ph, gone: pg });
  // (2) THE DEAD TURN's queue op carries the held list (empty)
  const d = liveM([SES(), ...SCENE(), SES()], 'mo-u2f2-d'), dq = d.metas.filter((o) => o.subtype === 'queue').pop() || null;
  ok(gateOf(dq) && Array.isArray(dq.held) && dq.held.length === 0 && Array.isArray(dq.items) && dq.items.length === 0, '(2) the dead turn\'s queue op carries the held list too — empty (every bubble its queue held was just said «Not delivered») (RED at a58c2aa83: no `held`)', dq);
  // (3) THE CAP on the unknown whys a process says once
  const C = createMessageManager('antigravity', 'mo-u2f2-c').constructor, seen = C._seenUnknownWhys, keep = new Set(seen), warns = [], ow = console.warn;
  for (let k = 0; seen.size < 64; k++) seen.add('zz-fill-' + k);
  console.warn = (...x) => warns.push(x.join(' '));
  try { createMessageManager('antigravity', 'mo-u2f2-c')._noteUnknownWhy('zz-one-past-the-cap'); } finally { console.warn = ow; seen.clear(); for (const x of keep) seen.add(x); }
  ok(warns.length === 0, '(3) the unknown whys a process names once are capped at 64 by construction — one past the cap writes no line (RED at a58c2aa83: no cap)', warns);
});

// ── §16 B-f3d9 U3 (主开发 r10543 — «GO, with these rulings by your line numbers»): AN ERROR STEP's LINE · A FRAME's CARD AT ITS «written» ──
// The records are W2's, exactly as data/bin/agy-wrapper.js writes them: «step_error» {sessionId, step, promptId, at} (no words); a peer's /
// a notification's frame carries ONE id (src/agy-frame-id.js — its prefix read from there, never typed here) on its `user` record (with
// `peer`), its queue item (kind 'peer', no text), its prompt_start / «written», and its «not_written». Every RED is at c480c91d0 (the form:
// the train tip, W2's four, the U2 chain), run here by the copy that cuts the exact line this unit added (`mutantAcp`, a page copy).
console.log('§16 B-f3d9 U3: an error step is one small line in its turn (a run shares it, its tail by U2\'s rule); a frame\'s card waits afloat and lands at its «written», its chip a state mark only; handed back; the closed list from its one place');
const FRAME_ID = require(path.join(REPO, 'src/agy-frame-id.js')), NWL = require(path.join(REPO, 'src/agy-not-written.js'));
const FID = (n) => `${FRAME_ID.PEER_FRAME_ID_PREFIX}4242-${n}`;   // minted as the wrapper mints it (W2: ONE constant — read, never typed)
const U3 = {
  frame: (msgId, text, name = 'session B', kind = 'peer') => ({ type: 'acp', kind: 'user', msgId, content: [{ type: 'text', text }], peer: { name, body: text, kind } }),
  // the wrapper's whole queue at a change, [msgId, kind] a row — a frame's row carries no text (publishQueue), a person's its words
  queue: (turn, ...rows) => ({ type: 'acp', kind: 'queue_changed', items: rows.map(([m, k]) => ({ id: 'q-' + (m || 'x'), msgId: m, preview: m || 'Message from session B', ...(k === 'user' ? { text: m } : {}), ts: 1, kind: k, from: k === 'user' ? null : 'session B' })), turn_id: turn ? `p${turn}-4242` : null, verbs: AGY_VERBS, fresh: true }),
  queued: () => ({ type: 'acp', kind: 'peer_result', ok: true, mode: 'queued' }),
  step: (step, n) => ({ type: 'acp', kind: 'step_error', sessionId: ACID, step, promptId: n ? `p${n}-4242` : null, at: T0 + step }),
  seen: (n) => ({ type: 'acp', kind: 'seen', promptId: `p${n}-4242`, tiedBy: 'order', step: 0 }),
  usage: () => ({ type: 'acp', kind: 'usage', sessionId: ACID, total: { input: 10, output: 5, thinking: 0, cacheRead: 0, total: 15 }, turn: { input: 10, output: 5, thinking: 0, cacheRead: 0, total: 15 }, last: null, durationSeconds: 1 }),
  info: (text) => ({ type: 'acp', kind: 'notice', level: 'info', text, noticeKind: 'subagents' }),
};
const u3Label = (m) => (m.noticeKind === 'agy-step-error' ? `err:${m.content[0].stepError.n}${m.content[0].stepError.wentOn ? '+' : ''}` : aLabel(m));
const u3Order = (mm) => mm.messages.filter((m) => !isInit(m)).map(u3Label);
const stepLines = (mm) => mm.messages.filter((m) => m.noticeKind === 'agy-step-error');
/** A COPY OF THE MANAGER with one line cut or changed (a leg's RED: the line this unit added, taken back) — built from the file's own text
 *  over the real modules beside it; its edit through scripts/scratch.mjs anchored(): a line gone or doubled THROWS by the control's name */
const mutantAcp = (cut, put = '', name = '§16 a U3 leg\'s RED copy of the manager') => {
  const file = path.join(REPO, 'src/acp-message-manager.js'), src = fs.readFileSync(file, 'utf8');
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', '__dirname', '__filename', anchored(src, cut, () => put, name))((x) => require(x.startsWith('.') ? path.join(REPO, 'src', x) : x), mod, mod.exports, path.join(REPO, 'src'), file);
  return mod.exports.AcpMessageManager;
};
/** A COPY OF A PAGE MODULE (an ES module — src/lib/chat-renderers.js, src/lib/chat-input.js) with named lines cut or changed (B-f3d9 U3's
 *  follow, 主开发 r10779 R3: a control that cannot go red is no control) — written OUTSIDE the tree by scripts/mutant-copy.mjs (its relative
 *  imports rebased onto the real files, so it shares their loaded modules), each edit through scripts/scratch.mjs anchored(): a line gone
 *  or doubled THROWS by the control's name. The renderer's one bare import ('marked') is resolved from this suite. → the copy's exports */
const MUTP = mutantCopies('midturn-order', REPO);
const mutantPage = async (rel, edits, name) => {
  let src = read(rel);
  for (const [cut, put] of edits) src = anchored(src, cut, () => put, name);
  if (src.includes("import { Marked } from 'marked';")) src = anchored(src, "import { Marked } from 'marked';", () => `import { Marked } from ${S(import.meta.resolve('marked'))};`, `${name}: its bare import resolved`);
  return import(pathToFileURL(MUTP.write(rel, src, 'u3f', { esm: true })).href);
};
function liveWith(Ctor, records, id) {
  const mm = new Ctor(id);
  const ops = [], metas = []; mm.onOp((o) => (o.op === 'meta' ? metas : ops).push(o));
  for (const r of records) mm.processLive(clone(r));
  return { mm, ops, metas };
}
const E_HEAD = () => [SES(), A.preview('A go', 'm-a'), A.user('A go', 'm-a'), W.start(1, 'm-a'), W.written(1, 'm-a'), A.chunk(2, 'Working')];
const STEP_CASE = "      case 'step_error': return this._processStepError(record, emit);   // B-f3d9 U3 (主开发 r10543 line 2): W2's error step — one small dim line in its turn\n";

await guard('§16 (1) one error step: one dim line in its turn (U3 line 2)', async () => {
  const GOES = [...E_HEAD(), U3.step(3, 1), A.chunk(4, 'Carrying on'), W.end(1)];
  const FAILS = [...E_HEAD(), U3.step(3, 1), W.end(1, 'error', { message: 'model unavailable' })];
  const NULLP = [...E_HEAD(), W.end(1), U3.step(5, null), W.start(2), W.written(2), A.chunk(6, 'Next turn'), W.end(2)];
  const TWICE = [...E_HEAD(), U3.step(3, 1), U3.step(3, 1), A.chunk(4, 'Carrying on'), W.end(1)];
  const goes = liveM(GOES, 'mo-u3-e1'), line = stepLines(goes.mm)[0] || null;
  const made = goes.ops.filter((o) => !!line && o.op === 'create' && o.message.id === line.id), tailed = goes.ops.filter((o) => !!line && o.op === 'edit' && o.id === line.id);
  ok(gateOf(line) && S(u3Order(goes.mm)) === S(['A', 'said:Working', 'err:1+', 'said:Carrying o']) && line.role === 'system' && line.status === 'complete' && line.content[0].text === 'Antigravity marked a step as an error — no details given — the turn went on'
    && made.length === 1 && made[0].message.status === 'complete' && tailed.length === 1 && tailed[0].fields.status === 'complete',
    'ONE ERROR STEP ⇒ ONE DIM LINE where it stands (a system line, status complete: «Antigravity marked a step as an error — no details given»), created once; the agent\'s own stream going on gives it its tail «— the turn went on» in ONE edit op (U2\'s rule: the line joined the open list) (RED at c480c91d0: no line — the kind fell to the switch\'s default)', { order: u3Order(goes.mm), line: line && line.content });
  const fails = liveM(FAILS, 'mo-u3-e2'), fl = stepLines(fails.mm)[0] || null;
  ok(gateOf(fl) && fl.status === 'complete' && fl.content[0].text === 'Antigravity marked a step as an error — no details given' && S(u3Order(fails.mm)) === S(['A', 'said:Working', 'err:1', 'sys:Error: mod']),
    '…A TURN THAT ENDS FAILED keeps the line\'s words as drawn, and the turn\'s own error card stands below it (the line is never that card)', u3Order(fails.mm));
  const np = liveM(NULLP, 'mo-u3-e3'), nl = stepLines(np.mm)[0] || null;
  ok(gateOf(nl) && nl.content[0].text === 'Antigravity marked a step as an error — no details given' && S(u3Order(np.mm)) === S(['A', 'said:Working', 'err:1', 'said:Next turn']),
    '…promptId null (no written prompt open on it): the line is drawn and NEVER decided — a later turn going on gives it no tail (no turn to decide by)', u3Order(np.mm));
  const tw = liveM(TWICE, 'mo-u3-e4'), tl = stepLines(tw.mm);
  ok(tl.length === 1 && tl[0].content[0].stepError.n === 1 && S(u3Order(tw.mm)) === S(['A', 'said:Working', 'err:1+', 'said:Carrying o']) && tw.ops.filter((o) => o.op === 'create' && o.message.noticeKind === 'agy-step-error').length === 1,
    '…ONE LINE PER (sessionId, step): a second record of a step already drawn draws nothing — never a second line, never a count of 2', tl.map((m) => m.content[0]));
  ok(await liveIsRebuild(GOES, 'mo-u3-e1') && await liveIsRebuild(FAILS, 'mo-u3-e2') && await liveIsRebuild(NULLP, 'mo-u3-e3') && await liveIsRebuild(TWICE, 'mo-u3-e4'), '…live = rebuild: convertHistory and convertHistoryAsync draw the same lines, words and statuses for each');
  const RED = mutantAcp(STEP_CASE), red = RED ? liveWith(RED, GOES, 'mo-u3-e1r') : null;
  ok(gateOf(red) && stepLines(red.mm).length === 0 && S(u3Order(red.mm)) === S(['A', 'said:Working', 'said:Carrying o']), '…its RED, run here: the manager with the record\'s case cut (c480c91d0\'s switch) draws NO line — the error step said nowhere', red && u3Order(red.mm));
  const NW = await import(path.join(REPO, 'src/lib/notice-words.js'));
  const fill = (k, p) => k.replace(/\{(\w+)\}/g, (x, n) => (p && n in p ? String(p[n]) : x));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const drawn = line ? await withDoc(() => { const r = ChatRenderers.prototype.renderSystemMsg.call(Object.create(ChatRenderers.prototype), line); return r && r.el ? { cls: r.el.className, html: r.el.innerHTML } : null; }) : null;
  ok(NW.stepErrorWords({ n: 1 }, fill) === 'Antigravity marked a step as an error — no details given' && NW.stepErrorWords({ n: 3 }, fill) === 'Antigravity marked 3 steps as errors — no details given' && !!line && NW.stepErrorWords({ n: 1, wentOn: true }, fill) === line.content[0].text
    && gateOf(drawn) && /\bchat-system-notification\b/.test(drawn.cls) && !/chat-harness-notice|chat-msg-error/.test(drawn.cls) && drawn.html.includes('Antigravity marked a step as an error — no details given — the turn went on'),
    '…THE PAGE words it in the reader\'s language from its facts (src/lib/notice-words.js stepErrorWords: the record\'s English is the same sentence) and draws it in the house form of a quiet line — `chat-system-notification` (dim, small), no alarm class', drawn);
});

await guard('§16 (2) a run of error steps shares ONE line, its count said; something drawn between ends it (U3 line 2 (a))', async () => {
  const ROW3 = [...E_HEAD(), U3.step(3, 1), U3.seen(1), U3.step(4, 1), U3.usage(), W.queue(1), U3.step(5, 1), A.chunk(6, 'After them'), W.end(1)];
  const r3 = liveM(ROW3, 'mo-u3-r3'), l3 = stepLines(r3.mm)[0] || null;
  const edits = r3.ops.filter((o) => !!l3 && o.op === 'edit' && o.id === l3.id);
  ok(gateOf(l3) && stepLines(r3.mm).length === 1 && S(u3Order(r3.mm)) === S(['A', 'said:Working', 'err:3+', 'said:After them']) && l3.content[0].text === 'Antigravity marked 3 steps as errors — no details given — the turn went on' && edits.length === 3 && edits.every((o) => o.fields.status === 'complete'),
    'THREE ERROR STEPS IN A ROW ⇒ ONE LINE carrying 3 — records that draw nothing between them (a «seen», a usage record, a queue listing) leave the run open; the count rides one edit op a step, the tail one more (RED at c480c91d0: no line; the join cut: three lines)', { order: u3Order(r3.mm), text: l3 && l3.content[0].text, edits: edits.length });
  const BETWEEN = [...E_HEAD(), U3.step(3, 1), A.chunk(4, 'Between them'), U3.step(5, 1), W.end(1)];
  const bw = liveM(BETWEEN, 'mo-u3-bw');
  ok(S(u3Order(bw.mm)) === S(['A', 'said:Working', 'err:1+', 'said:Between th', 'err:1+']), '…A CHUNK BETWEEN TWO ⇒ TWO LINES: the agent\'s own stream going on closes the run (and gives the first its tail); the second is decided by the turn\'s own end', u3Order(bw.mm));
  const CARD = [...E_HEAD(), U3.step(3, 1), U3.info('Antigravity started 1 subagent'), U3.step(4, 1), W.end(1)];
  const cd = liveM(CARD, 'mo-u3-cd');
  ok(stepLines(cd.mm).length === 2, '…ANY CARD DRAWN BETWEEN (a notice) ends it too: two lines, the notice between them', u3Order(cd.mm));
  const AFLOAT = [...E_HEAD(), U3.step(3, 1), ...SENT(), U3.step(4, 1)];
  const af = liveM(AFLOAT, 'mo-u3-af'), m = byMsgId(af.mm, 'm-m');
  ok(gateOf(m) && S(u3Order(af.mm)) === S(['A', 'said:Working', 'err:2', 'M[queued]']) && S(af.mm.afloatIds()) === S([m.id]),
    '…A BUBBLE AFLOAT IS NOT DRAWN BETWEEN: a message pushed meanwhile waits BELOW the line, and the next error step joins it (never two lines standing together) — «nothing drawn between» is the line still being the last card placed', u3Order(af.mm));
  ok(await liveIsRebuild(ROW3, 'mo-u3-r3') && await liveIsRebuild(BETWEEN, 'mo-u3-bw') && await liveIsRebuild(CARD, 'mo-u3-cd') && await liveIsRebuild(AFLOAT, 'mo-u3-af', { statuses: false }), '…live = rebuild for each');
  const JOIN = "    if (line && run.promptId === promptId && this._lastPlaced() === line && (promptId === null || this._agyErrorOpen.some((o) => o.id === line.id))) {\n";
  const RED = mutantAcp(JOIN, '    if (false) {\n'), red = RED ? liveWith(RED, ROW3, 'mo-u3-r3r') : null;
  ok(gateOf(red) && stepLines(red.mm).length === 3, '…its RED, run here: the join cut — THREE lines flood the turn', red && u3Order(red.mm));
});

await guard('§16 (3) the line is never the turn\'s failure (U3 line 2)', async () => {
  const lv = liveM(E_HEAD(), 'mo-u3-nf'), st0 = S(lv.mm.status()), n0 = lv.ops.length, k0 = lv.metas.length;
  lv.mm.processLive(clone(U3.step(3, 1)));
  const said = lv.ops.slice(n0), metas = lv.metas.slice(k0), st1 = S(lv.mm.status());
  for (const r of [A.chunk(4, 'Done'), W.end(1)]) lv.mm.processLive(clone(r));
  const errs = lv.mm.messages.filter((m) => m.status === 'error'), ends = lv.metas.filter((o) => o.subtype === 'turn_complete');
  ok(said.length === 1 && said[0].op === 'create' && said[0].message.status === 'complete' && metas.length === 0 && st0 === st1 && errs.length === 0 && ends.length === 1 && !lv.mm.messages.some((m) => /^Error:/.test(textOf(m))),
    'THE LINE IS NOT THE TURN\'s FAILURE: the error step says ONE create (status complete, no level) and no meta — the status the bar reads does not move; an end_turn after it draws no error card and the turn ends as it ended (one turn_complete) (RED: a copy that draws the line as an error card)', { said: said.map((o) => o.op), metas: metas.map((o) => o.subtype), errs: errs.map(textOf) });
  const LINE = "    const msg = this._create({ role: 'system', status: 'complete', content: [stepErrorBlock(1, false)], noticeKind: 'agy-step-error' });\n";
  const RED = mutantAcp(LINE, LINE.replace("status: 'complete'", "status: 'error'")), red = RED ? liveWith(RED, [...E_HEAD(), U3.step(3, 1)], 'mo-u3-nfr') : null;
  ok(gateOf(red) && red.mm.messages.some((m) => m.status === 'error'), '…its RED, run here: the line drawn as an error card — the leg reads a failed turn', red && red.mm.messages.filter((m) => m.status === 'error').map(textOf));
});

await guard('§16 (4) a frame listed while a turn runs floats below its later cards and lands at its «written» (U3 line 3, law 4)', async () => {
  const scene = (kind, F) => ({
    head: [SES(), A.preview('A start a reviewer', 'm-a'), A.user('A start a reviewer', 'm-a'), W.start(1, 'm-a', null, 0), W.written(1, 'm-a', null, 0), A.chunk(2, 'Starting a reviewer'), A.spawn(3), A.sub(3, 's1'),
      U3.frame(F, 'F the frame\'s words', kind === 'notification' ? 'Background Work · nightly' : 'session B', kind), U3.queue(1, [F, 'peer']), U3.queued(), A.chunk(5, 'The reviewer reported')],
    land: [W.end(1), U3.queue(null), W.start(2, F, 'q-' + F, 60), W.written(2, F, 'q-' + F, 60), A.chunk(19, 'reply to the frame'), W.end(2)],
  });
  const MID = ['A', 'said:Starting a', 'sub:s1', 'said:The review', 'F[queued]'], END = ['A', 'said:Starting a', 'sub:s1', 'said:The review', 'F', 'said:reply to t'];
  const res = {};
  for (const kind of ['peer', 'notification']) {
    const F = FID(kind === 'peer' ? 1 : 2), { head, land } = scene(kind, F);
    const lv = liveM(head, 'mo-u3-f-' + kind), f = byMsgId(lv.mm, F);
    const mid = { order: u3Order(lv.mm), afloat: !!f && S(lv.mm.afloatIds()) === S([f.id]), wait: !!(f && f.queueWait && f.queueWait.subs === 1), frame: !!f && f.originKind === 'peer-message' && f.peerVia === kind };
    for (const r of land) lv.mm.processLive(clone(r));
    res[kind] = { mid, end: u3Order(lv.mm), chip: f ? f.queueState : undefined, replay: S(replayA(lv.ops)) === S(idsOf(lv.mm)), same: await liveIsRebuild([...head, ...land], 'mo-u3-f-' + kind) };
  }
  ok(['peer', 'notification'].every((k) => S(res[k].mid.order) === S(MID) && res[k].mid.afloat && res[k].mid.wait && res[k].mid.frame),
    'A FRAME LISTED WHILE A TURN RUNS waits AFLOAT, «Queued», below every card the turn draws since — the text after it stands above it — with U2\'s wait facts on it (the turn\'s age, its one subagent start); a peer\'s frame and a notification\'s frame alike, by the record\'s `peer` (RED at c480c91d0: drawn where it arrived, inside the running turn, no chip)', { peer: res.peer.mid, notification: res.notification.mid });
  ok(['peer', 'notification'].every((k) => S(res[k].end) === S(END) && res[k].chip === null && res[k].replay && res[k].same),
    '…and it LANDS AT ITS «written»: at the head of the turn whose prompt_start names it — right below the turn it waited behind, above its own answer, no chip; a client replaying the ops holds the order; live = rebuild', { peer: res.peer.end, notification: res.notification.end });
  const REG = "      if (frameId) { msg.webuiMsgId = frameId; this.userMessageIds.set(frameId, msg.id); if (this._turnLive) this._turnBubbles.add(msg.id); }\n";
  const RED = mutantAcp(REG), sc = scene('peer', FID(1)), red = RED ? liveWith(RED, [...sc.head, ...sc.land], 'mo-u3-fr') : null;
  ok(gateOf(red) && S(u3Order(red.mm)) === S(['A', 'said:Starting a', 'sub:s1', 'F', 'said:The review', 'said:reply to t']),
    '…its RED, run here: the registration cut (c480c91d0\'s peer branch) — the frame stands INSIDE the running turn with the turn\'s later text below it, and the turn that took it opens with no card at its head', red && u3Order(red.mm));
});

await guard('§16 (5) a frame written at once (agy idle): nothing moves — the control', async () => {
  const F = FID(3), IDLE = [SES(), U3.frame(F, 'F written at once'), W.start(1, F, null, 0), W.written(1, F, null, 0), A.chunk(2, 'reply to the frame'), W.end(1)];
  const lv = liveM(IDLE, 'mo-u3-idle'), f = byMsgId(lv.mm, F);
  ok(gateOf(f) && S(u3Order(lv.mm)) === S(['F', 'said:reply to t']) && !f.queueState && !lv.ops.some((o) => o.op === 'move') && lv.mm.afloatIds().length === 0 && await liveIsRebuild(IDLE, 'mo-u3-idle'),
    'A FRAME WRITTEN AT ONCE (agy idle — its `user` record, its prompt_start and «written» back to back): already at its turn\'s head — its id registered, no chip, no move op, nothing afloat; live = rebuild (the control: green at c480c91d0 too)', { order: u3Order(lv.mm), chip: f && f.queueState });
});

await guard('§16 (6) the frame\'s chip is a state mark only; a person\'s keeps its press (U3 line 4)', async () => {
  const cvs = read('src/lib/chat-view.js'), F = FID(1);
  const NEW_RET = "    return row && !queueRowSteerable(row) ? null : (m) => this._steerQueuedMessage(m);\n";   // U3's follow (r10778): THE ONE GATE (src/queue-chips.js) — the rule U3 wrote here, moved there whole
  const OLD_RET = "    return row && row.steerable === false ? null : (m) => this._steerQueuedMessage(m);\n";
  const EXTRA = "_queueCaps() { return { steer: true }; } _msgIdOf(m) { return String(m.webuiMsgId || ''); } _steerQueuedMessage() { }";
  const GATE = { queueRowSteerable: QC.queueRowSteerable };
  const QS = liftCv(cvs, ['_queueChipSteer(msg)'], GATE, EXTRA), QR = liftCv(anchored(cvs, NEW_RET, () => OLD_RET, '§16 (6) the press guard as c480c91d0 had it'), ['_queueChipSteer(msg)'], GATE, EXTRA);
  // the rows as the wrappers list them: agy's frame ('peer', no text), a person's line ('user'), and a row that carries no kind
  const rows = [{ id: 'q-f', msgId: F, preview: 'Message from session B', ts: 1, kind: 'peer', from: 'session B' }, { id: 'q-m', msgId: 'm-m', preview: 'm', text: 'm', ts: 1, kind: 'user', from: null }, { id: 'q-x', msgId: 'm-x', preview: 'x' }];
  const ask = (C) => { const v = Object.assign(new C(), { _queue: rows, _queueHeld: new Set() }); return { frame: v._queueChipSteer({ webuiMsgId: F, originKind: 'peer-message' }), person: v._queueChipSteer({ webuiMsgId: 'm-m' }), bare: v._queueChipSteer({ webuiMsgId: 'm-x' }) }; };
  const now = QS ? ask(QS) : null, base = QR ? ask(QR) : null;
  ok(gateOf(now) && now.frame === null && typeof now.person === 'function' && typeof now.bare === 'function' && gateOf(base) && typeof base.frame === 'function',
    'THE PAGE\'s REAL `_queueChipSteer` (lifted): a queue row whose OWN kind is present and not \'user\' (the frame\'s \'peer\') offers NO press; a person\'s row (\'user\') keeps its press, and so does a row that carries no kind (RED, run here: the same view with c480c91d0\'s line put back offers the frame a press)', { now: now && { frame: now.frame, person: typeof now.person, bare: typeof now.bare }, base: base && typeof base.frame });
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const r = await withDoc(() => {
    const wait = { since: T0, subs: 1 }, press = () => { };
    const fm = { id: 'f', role: 'user', originKind: 'peer-message', peerVia: 'peer', webuiMsgId: F, queueState: 'queued', queueWait: wait };
    const pm = { id: 'p', role: 'user', webuiMsgId: 'm-m', queueState: 'queued', queueWait: wait };
    const fc = ChatRenderers.applyQueueChip(mkElF(), fm, press, null, { steerStops: true }), pc = ChatRenderers.applyQueueChip(mkElF(), pm, press, null, { steerStops: true });
    // THE FIRST DRAW (an attach, a rebuild): the renderer's own draw of a frame's card wears the chip at once — a state mark only
    const self = Object.assign(Object.create(ChatRenderers.prototype), { _queueChipFor: () => ({ steer: press, words: { steerStops: true } }) });
    const el = mkElF(); ChatRenderers.prototype._frameChip.call(self, el, fm);
    const bare = mkElF(); ChatRenderers.prototype._frameChip.call(self, bare, { ...fm, queueState: null });
    return { frame: { queued: fc.innerHTML.includes('Queued'), title: fc.title, disabled: fc.disabled, press: typeof fc.onclick }, person: { title: pc.title, disabled: pc.disabled, press: typeof pc.onclick },
      first: el.children[0] ? { state: el.children[0].dataset.queueState, disabled: el.children[0].disabled, title: el.children[0].title } : null, none: bare.children.length };
  });
  const WAITS = /^Waiting for the running turn to end \(running [^)]+ · 1 subagent started\)$/;
  ok(r.frame.queued && WAITS.test(r.frame.title) && r.frame.disabled === true && r.frame.press !== 'function' && /— pressing it stops that turn and sends this now$/.test(r.person.title) && r.person.disabled === false && r.person.press === 'function',
    '…THE RENDERER reads the card\'s own originKind: a frame\'s chip wears «Queued» with U2\'s wait words and NO press even where a press is handed (on the live road the chip\'s edit lands before the queue op that lists its row); a person\'s chip keeps its press and its words (RED at c480c91d0: the frame\'s chip takes the press it is handed — the person\'s control shows that road)', r);
  const cr = read('src/lib/chat-renderers.js');
  ok(gateOf(r.first) && r.first.state === 'queued' && r.first.disabled === true && WAITS.test(r.first.title) && r.none === 0 && cr.includes('return this._frameChip(this._renderVibespaceNotice(msg, rawText), msg);') && cr.includes('return this._frameChip(this._renderPeerMsg(msg, rawText), msg);'),
    '…THE FIRST DRAW: a frame\'s card drawn while already «Queued» (an attach, a rebuild) wears its chip at once, with no press — both of the renderer\'s frame draws (`_renderPeerMsg`, `_renderVibespaceNotice`) go through `_frameChip`; a card with no queue state draws none (RED at c480c91d0: neither draw put a chip on the card — the view\'s `_applyQueueChipsNow` reached it only at a later refresh)', r.first);
  // ITS RED, RUN HERE (U3's follow, 主开发 r10779 R3): a copy of the renderer with the frame's line `if (frame) { onSteer = null; acts = null; }`
  // cut — the same draw hands a frame's chip the press it is given
  const CR6 = (await mutantPage('src/lib/chat-renderers.js', [['    if (frame) { onSteer = null; acts = null; }\n', '']], '§16 (6) the renderer without its frame line')).ChatRenderers;
  const red6 = await withDoc(() => { const c = CR6.applyQueueChip(mkElF(), { id: 'f', role: 'user', originKind: 'peer-message', peerVia: 'peer', webuiMsgId: F, queueState: 'queued', queueWait: { since: T0, subs: 1 } }, () => { }, null, { steerStops: true }); return c ? { disabled: c.disabled, press: typeof c.onclick, title: c.title } : null; });
  ok(gateOf(red6) && red6.press === 'function' && red6.disabled === false && /— pressing it stops that turn and sends this now$/.test(red6.title),
    '…its RED, run here (主开发 r10779 R3): the renderer with the frame\'s line cut — the frame\'s chip takes the press it is handed and says the stop (a peer\'s words steered by the person); the asserts above read it red', red6);
});

await guard('§16 (7) a frame that leaves unwritten was handed back — every why the list reads (U3 line 5)', async () => {
  const F = FID(1);
  const head = [SES(), A.preview('A go', 'm-a'), A.user('A go', 'm-a'), W.start(1, 'm-a'), W.written(1, 'm-a'), A.chunk(2, 'Working'), U3.frame(F, 'F the frame\'s words'), U3.queue(1, [F, 'peer']), U3.queued()];
  const leave = (why) => [W.notWritten(F, why, why === 'removed' || why === 'stop' || why === 'exit' ? null : 2), U3.queue(1)];
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const wordsOf = (msg) => withDoc(() => { const c = ChatRenderers.applyQueueChip(mkElF(), msg, null, null, { steerStops: true }); return c ? { label: c.innerHTML.replace(/<[^>]*>/g, '').trim(), title: c.title } : null; });
  const said = {};
  for (const why of NWL.NOT_WRITTEN_READ) {
    const recs = [...head, ...leave(why)], lv = liveM(recs, 'mo-u3-nw-' + why), f = byMsgId(lv.mm, F);
    said[why] = { chip: f ? f.queueState : undefined, words: f ? await wordsOf(f) : null, same: await liveIsRebuild(recs, 'mo-u3-nw-' + why, { statuses: false }) };
  }
  const HANDED = 'Not delivered — handed back to VibeSpace';
  ok(Object.keys(said).length === 8 && Object.values(said).every((x) => x.chip === 'removed' && !!x.words && x.words.label === HANDED && x.words.title === HANDED && x.same),
    'EACH OF THE SEVEN MADE WHYS AND THE OLDER EIGHTH (read from src/agy-not-written.js), on a frame\'s card: the existing \'removed\' state, worded «Not delivered — handed back to VibeSpace» — never «Queued» for good, never «Removed»; live = rebuild', said);
  const FRAME_LINE = "    if (card && card.originKind === 'peer-message') { this._stampQueueChip(msgId, 'removed', emit); return; }   // U3: a frame — handed back, whatever its why\n";
  const RED = mutantAcp(FRAME_LINE), stuck = [];
  if (RED) for (const why of NWL.NOT_WRITTEN_READ) { const f = byMsgId(liveWith(RED, [...head, ...leave(why)], 'mo-u3-nwr-' + why).mm, F); if (f && f.queueState === 'queued') stuck.push(why); }
  ok(gateOf(RED) && stuck.length === 7 && !stuck.includes('removed'), '…its RED, run here: the registration kept, the frame\'s fate cut — seven of the eight leave the card «Queued» for good (the put-back\'s and the wait-again\'s roads are a person\'s line\'s)', stuck);
});

await guard('§16 (8) an older wrapper\'s frame (no id) is drawn at its arrival — the control', async () => {
  const OLD = [SES(), A.preview('A start a reviewer', 'm-a'), A.user('A start a reviewer', 'm-a'), W.start(1, 'm-a', null, 0), W.written(1, 'm-a', null, 0), A.chunk(2, 'Starting a reviewer'), A.spawn(3), A.sub(3, 's1'),
    U3.frame('', 'F the frame\'s words'), U3.queue(1, ['', 'peer']), U3.queued(), A.chunk(5, 'The reviewer reported'), W.end(1), U3.queue(null), W.start(2, null, 'q-x', 60), W.written(2, null, 'q-x', 60), A.chunk(19, 'reply to the frame'), W.end(2)];
  const lv = liveM(OLD, 'mo-u3-old'), f = lv.mm.messages.find((m) => m.originKind === 'peer-message') || null;
  ok(gateOf(f) && !f.webuiMsgId && !f.queueState && S(u3Order(lv.mm)) === S(['A', 'said:Starting a', 'sub:s1', 'F', 'said:The review', 'said:reply to t']) && !lv.ops.some((o) => o.op === 'move' && o.id === f.id) && await liveIsRebuild(OLD, 'mo-u3-old'),
    'AN OLDER WRAPPER\'s FRAME (its `user` record\'s msgId \'\', its row\'s none): today\'s road EXACTLY — drawn at its arrival, no id registered, no chip, nothing floats; by the record, never a version (the control: green at c480c91d0 too)', { order: u3Order(lv.mm) });
});

await guard('§16 (9) a frame still «Queued» when the session\'s end is stated: «Not delivered», no next step, no acts (U3 line 5)', async () => {
  const F = FID(1);
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js')), SW = await import(path.join(REPO, 'src/lib/stopped-why.js'));
  const cvs = read('src/lib/chat-view.js'), q1 = (/\n  _queuedAtEnd\(\) \{[^\n]*\}\n/.exec(cvs) || [''])[0];
  const V = q1 ? liftCv(cvs, ['_queueEnded(msg)', '_endUnstated()', '_setReadOnly()'], { getBackendMeta: AM.getBackendMeta, stoppedReasonFor: SW.stoppedReasonFor }, q1) : null;
  const fm = { id: 'f', role: 'user', originKind: 'peer-message', peerVia: 'peer', webuiMsgId: F, queueState: 'queued', content: [{ type: 'text', text: 'F the frame\'s words' }] };
  const pm = { id: 'p', role: 'user', webuiMsgId: 'm-q', queueState: 'queued', content: [{ type: 'text', text: 'Q the person\'s words' }] };
  const v = V ? Object.assign(new V(), { _backendId: () => 'antigravity', _readOnly: false, _messages: [fm, pm], _chatInput: null, _showResumeBar() { }, _refreshQueueChips() { } }) : null;
  if (v) v._setReadOnly();
  // …and the dead turn's road (the next process's `session`: no end said on the wire) stamps a listed frame the same
  const dead = liveM([SES(), A.preview('A go', 'm-a'), A.user('A go', 'm-a'), W.start(1, 'm-a'), W.written(1, 'm-a'), A.chunk(2, 'Working'), U3.frame(F, 'F the frame\'s words'), U3.queue(1, [F, 'peer']), SES()], 'mo-u3-dead');
  const { undeliveredActsFor } = await import(path.join(REPO, 'src/lib/undelivered-acts.js'));
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const draw = (msg, facts) => withDoc(() => { const el = mkElF(); const c = ChatRenderers.applyQueueChip(el, msg, null, undeliveredActsFor(msg, facts)); return { kids: el.children.length, label: c ? c.innerHTML.replace(/<[^>]*>/g, '').trim() : null, title: c ? c.title : null }; });
  const act = () => { };
  const fStop = await draw(fm, { readOnly: true, noDoor: true }), fLive = await draw(fm, { live: true, advertised: true, act }), pStop = await draw(pm, { readOnly: true, noDoor: true });
  ok(gateOf(v) && fm.queueState === 'undelivered' && pm.queueState === 'undelivered' && byMsgId(dead.mm, F)?.queueState === 'undelivered',
    'A FRAME STILL «Queued» AT A STATED END (the exited frame\'s `_setReadOnly`, lifted) — and at a dead turn\'s end — reads «Not delivered», as a person\'s bubble does', { frame: fm.queueState, person: pm.queueState, dead: byMsgId(dead.mm, F)?.queueState });
  ok(fStop.kids === 1 && fStop.label === 'Not delivered' && fStop.title === 'The conversation ended before this message was handed to the agent' && fLive.kids === 1 && fLive.title === fStop.title && pStop.kids === 2 && pStop.title === 'The conversation ended before the agent read this message — resume the conversation, then send it again',
    '…on a frame\'s card it says «Not delivered» with NO next step and NO acts, stopped view or live — a peer\'s words are not the person\'s to send again (the control beside it: a person\'s bubble keeps «…resume the conversation, then send it again» and its next step) (RED at c480c91d0: the same draw gives the frame the person\'s words and next step)', { fStop, fLive, pStop });
  // ITS RED, RUN HERE (U3's follow, 主开发 r10779 R3): a copy of the renderer with the frame's words cut — its «Not delivered» title and its
  // handed-back label and title — the same draws give a peer's frame a person's words: «… send it again», «Removed»
  const CR9 = (await mutantPage('src/lib/chat-renderers.js', [
    ["frame ? t('The conversation ended before this message was handed to the agent') : ", ''],
    [" : frame ? t('Not delivered — handed back to VibeSpace') : t('Removed');", " : t('Removed');"],
    [": frame ? t('Not delivered — handed back to VibeSpace') : t('Removed from the queue — it will not run');", ": t('Removed from the queue — it will not run');"],
  ], '§16 (9) the renderer without the frame\'s words')).ChatRenderers;
  const fU = { ...fm, queueState: 'undelivered' }, fR = { ...fm, queueState: 'removed' };
  const red9 = await withDoc(() => {
    const u = CR9.applyQueueChip(mkElF(), fU, null, undeliveredActsFor(fU, { readOnly: true, noDoor: true })), rm = CR9.applyQueueChip(mkElF(), fR, null, null, { steerStops: true });
    return { undelivered: u ? u.title : null, removed: rm ? { label: rm.innerHTML.replace(/<[^>]*>/g, '').trim(), title: rm.title } : null };
  });
  ok(red9.undelivered === 'The conversation ended before the agent read this message — send it again' && gateOf(red9.removed) && red9.removed.label === 'Removed' && red9.removed.title === 'Removed from the queue — it will not run',
    '…its RED, run here (主开发 r10779 R3): the renderer with the frame\'s words cut — a frame not delivered says «… send it again» (a peer\'s words are not the person\'s to send), and one handed back says «Removed» / «Removed from the queue — it will not run» (it was not deleted); the asserts above and (7)\'s read it red', red9);
});

await guard('§16 (10) the closed list from its one place: the fate map\'s keys are NOT_WRITTEN_READ (U3 line 6)', async () => {
  const { NOT_WRITTEN_FATE } = require(path.join(REPO, 'src/acp-message-manager.js'));
  const covers = (fate, list) => !!fate && S(Object.keys(fate).sort()) === S([...list].sort()) && Object.values(fate).every((x) => x === 'removed' || x === 'put-back' || x === 'waits-again');
  const src = read('src/acp-message-manager.js'), a = src.indexOf('\n  _processNotWritten(rec, emit) {'), b = a > 0 ? src.indexOf('\n  }\n', a) : -1, body = a > 0 && b > a ? src.slice(a, b) : '';
  ok(covers(NOT_WRITTEN_FATE, NWL.NOT_WRITTEN_READ) && /notWrittenWhyOf\(rec\.why\) === null/.test(body) && /NOT_WRITTEN_FATE\[rec\.why\]/.test(body) && !/case '/.test(body) && /require\('\.\/agy-not-written\.js'\)/.test(src),
    'ONE FATE MAP keyed by why — removed / the put-back\'s own words / waits again — covers EXACTLY src/agy-not-written.js\'s NOT_WRITTEN_READ (the manager requires it); `_processNotWritten` types no why (no `case`), reads the map, and an unknown why is `notWrittenWhyOf(why) === null` (RED at c480c91d0: eight whys typed in a switch, the module unread)', Object.keys(NOT_WRITTEN_FATE || {}));
  // ITS RED, run here: a why added to a COPY of the module only — the map no longer covers the list
  const msrc = read('src/agy-not-written.js'), ANCHOR = 'const NOT_WRITTEN_MADE = Object.freeze([', mod = { exports: {} };
  new Function('module', 'exports', anchored(msrc, ANCHOR, () => ANCHOR + "'a-why-added-to-the-module-only', ", '§16 (10) a why added to a copy of the module only'))(mod, mod.exports);
  ok(Array.isArray(mod.exports.NOT_WRITTEN_READ) && mod.exports.NOT_WRITTEN_READ.length === NWL.NOT_WRITTEN_READ.length + 1 && !covers(NOT_WRITTEN_FATE, mod.exports.NOT_WRITTEN_READ),
    '…its RED, run here: a why added to a copy of the module only — the map no longer covers the list, and this leg\'s reader says so', mod.exports.NOT_WRITTEN_READ);
});

await guard('§16 words: one zh row and one ja row each', () => {
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEYS = ['Antigravity marked a step as an error — no details given', 'Antigravity marked {n} steps as errors — no details given', '{words} — the turn went on', 'Not delivered — handed back to VibeSpace'];   // U3's frame title left with its key (r10779 R1): §17 words its successor
  const row1 = (dict, k) => dict.split('\n').filter((l) => l.startsWith(`  ${JSON.stringify(k)}: `) || l.startsWith(`  '${k.replace(/'/g, "\\'")}': `)).length;
  const missing = KEYS.flatMap((k) => [['zh', zh], ['ja', ja]].filter(([, d]) => row1(d, k) !== 1).map(([n]) => `${n}: ${k}`));
  ok(missing.length === 0, 'every new person-visible word of U3 has ONE zh and ONE ja row (either quote style)', missing);
});

// ── §17 B-f3d9 U3's FOLLOW (主开发 r10778: the strip, ruled; r10779: the round's R1 to R4) — ONE gate for a steer, the chip's and the
// strip's; a frame's ✕ says what it does on this harness; no pencil where the wrapper refuses; a person's row keeps every press; the
// frame's end title; no hover on a state mark; two turns never share one line. Each RED is at 262be2181, run in the leg by the copy that
// puts its line back
console.log('§17 B-f3d9 U3\'s follow: ONE gate for a steer (the chip and the strip); a frame\'s ✕ says what it does on this harness; no pencil where the wrapper refuses; a person\'s row keeps every press; the frame\'s end title; no hover on a state mark; two turns never share one line');
const BC17 = require(path.join(REPO, 'src/backend-caps.js'));
const HANDS_BACK = 'Take it out of the queue — its words go back to VibeSpace, not deleted (a later turn may bring them)';
// the rows as agy's wrapper lists them (data/bin/agy-wrapper.js publishQueue): a peer's frame and a notification's frame (kind 'peer', no
// words), a person's line ('user', its words) — and a second line of the person's, for «Steer all»
const ROWS17 = {
  frame: { id: 'q-f', msgId: FID(1), preview: 'Message from session B', ts: 1, kind: 'peer', from: 'session B' },
  notice: { id: 'q-n', msgId: FID(2), preview: 'Message from Background Work · nightly', ts: 2, kind: 'peer', from: 'Background Work · nightly' },
  person: { id: 'q-m', msgId: 'm-m', preview: 'M', text: 'M the mid-turn message', ts: 3, kind: 'user', from: null },
  person2: { id: 'q-p', msgId: 'm-p', preview: 'P', text: 'P another line of mine', ts: 4, kind: 'user', from: null },
};
/** the page's caps road (chat-view `_queueCaps`: backend-caps doorCapsOf over the page's mirror of the harness row ∩ the verbs served) */
const caps17 = async (h, served) => ({ ...BC17.doorCapsOf((await import(path.join(REPO, 'src/lib/agent-meta.js'))).getBackendMeta(h).caps.inputModes, served), notifSteerMissing: false });
/** THE REAL STRIP over a stand-in element: ChatInput's own `setQueue` (its copy of the caps) → `_renderQueue` (the markup; each row's
 *  Enter) — `enter(id)` presses Enter on that focused row; `ops` = what a press sent (the view's `_onQueueOp`) */
const stripWorld = (CI, items, caps) => {
  const strip = { _html: '', rows: [], classList: { add() { }, remove() { }, toggle() { } }, querySelector: () => null, querySelectorAll: (sel) => (sel === '.chat-queue-item' ? strip.rows : []) };
  Object.defineProperty(strip, 'innerHTML', { get: () => strip._html, set: (v) => { strip._html = String(v); strip.rows = [...strip._html.matchAll(/<div class="chat-queue-item"[^>]*data-queue-id="([^"]*)"/g)].map((m) => ({ dataset: { queueId: m[1] }, onkeydown: null })); } });
  const ops = [];
  const ci = Object.assign(Object.create(CI.prototype), { _queueStrip: strip, _queue: [], _queueCaps: {}, _queueRowState: new Map(), _editingQueueId: null, _pendingEdit: null, _queueDrag: null, _queueWait: null, _onQueueOp: (op, id) => { ops.push(`${op}:${id}`); return true; }, _updateSendModes() { } });
  ci.setQueue(items, caps);
  const enter = (id) => { const row = strip.rows.find((r) => r.dataset.queueId === id); if (row && typeof row.onkeydown === 'function') row.onkeydown({ target: row, key: 'Enter', altKey: false, preventDefault() { } }); };
  return { ci, ops, enter, html: () => strip._html };
};
/** one row's controls, read off the strip's markup: the ⚡'s title, a pencil, the ✕'s title */
const controls17 = (html, id) => {
  const r = (new RegExp(`<div class="chat-queue-item"[^>]*data-queue-id="${id}"[\\s\\S]*?</div>`).exec(html) || [''])[0];
  return { steer: (/data-queue-op="steer"[^>]*title="([^"]*)"/.exec(r) || [])[1] || null, edit: /data-queue-op="edit"/.test(r), remove: (/data-queue-op="remove"[^>]*title="([^"]*)"/.exec(r) || [])[1] || null };
};
/** THE STRIP AS 262be2181 HAD IT — a copy of chat-input.js with its four lines put back: the ⚡'s gate `it.steerable !== false`, Enter on a
 *  focused row with no gate, «Steer all» counting `it.steerable !== false`, and no frame's ✕ words */
let stripTipP = null;
const stripTip = () => (stripTipP = stripTipP || mutantPage('src/lib/chat-input.js', [
  ["has('steer') && queueRowSteerable(it) ? btn('steer'", "has('steer') && it.steerable !== false ? btn('steer'"],
  ["if (this._queueHas('steer') && queueRowSteerable(this._queue.find((it) => String(it.id || '') === String(id || '')))) this._dispatchQueueOp('steer', id);", "if (this._queueHas('steer')) this._dispatchQueueOp('steer', id);"],
  ['items.filter((it) => queueRowSteerable(it)).length > 1', 'items.filter((it) => it.steerable !== false).length > 1'],
  ["          : handsBack ? btn('remove', it.id, UI_ICONS.close, t('Take it out of the queue — its words go back to VibeSpace, not deleted (a later turn may bring them)'), 'chat-queue-btn-remove')\n", ''],
], '§17 the strip as 262be2181 had it').then((m) => m.ChatInput));

await guard('§17 (S1) ONE GATE: whether a queue row may be steered is asked of one function, by the chip and by the strip (主开发 r10778)', async () => {
  const g = QC.queueRowSteerable;
  const table = { frame: g(ROWS17.frame), notice: g(ROWS17.notice), typed: g({ id: 'q-s', kind: 'system', steerable: false }), system: g({ id: 'q-s2', kind: 'system' }), person: g(ROWS17.person), bare: g({ id: 'q-x', msgId: 'm-x', preview: 'x' }), command: g({ id: 'q-c', kind: 'user', text: '/cost', steerable: false }), none: g(null) };
  ok(table.frame === false && table.notice === false && table.typed === false && table.system === false && table.person === true && table.bare === true && table.command === false && table.none === false,
    'THE ONE GATE (src/queue-chips.js `queueRowSteerable`, PURE) reads the row\'s OWN facts: the wrapper\'s `steerable: false` ⇒ no; a kind that is present and is not \'user\' (a peer\'s frame, a notification\'s frame, a row VibeSpace typed) ⇒ no; a person\'s line, and a row that carries no kind, ⇒ yes', table);
  const cv = read('src/lib/chat-view.js'), ci = read('src/lib/chat-input.js');
  const calls = (src) => (src.match(/queueRowSteerable\(/g) || []).length;
  ok(calls(cv) === 1 && cv.includes('    return row && !queueRowSteerable(row) ? null : (m) => this._steerQueuedMessage(m);\n') && calls(ci) === 3 && !/steerable !== false|kind !== 'user'/.test(cv + ci),
    '…ASKED BY BOTH: the chip (chat-view `_queueChipSteer`, §16 (6) runs it) and the strip\'s three places — the ⚡, Enter on the focused row, the «Steer all» count; neither file restates the rule', { chip: calls(cv), strip: calls(ci) });
  const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
  const agy = await caps17('antigravity', AGY_VERBS), cx = await caps17('codex', null);
  const scene = (CI) => {
    const a = stripWorld(CI, [ROWS17.person, ROWS17.frame, ROWS17.notice], agy);
    for (const id of ['q-f', 'q-n', 'q-m']) a.enter(id);
    const one = stripWorld(CI, [ROWS17.person, ROWS17.frame], cx), two = stripWorld(CI, [ROWS17.person, ROWS17.person2, ROWS17.frame], cx);
    return { frame: controls17(a.html(), 'q-f').steer, notice: controls17(a.html(), 'q-n').steer, person: controls17(a.html(), 'q-m').steer, entered: a.ops.slice(), allOfOne: /data-queue-op="steer-all"/.test(one.html()), allOfTwo: /data-queue-op="steer-all"/.test(two.html()), codexFrame: controls17(one.html(), 'q-f').steer };
  };
  const now = scene(ChatInput), tip = scene(await stripTip());
  ok(now.frame === null && now.notice === null && now.person === 'Stop the running turn and send this now' && S(now.entered) === S(['steer:q-m']),
    'THE STRIP ON agy (its real `setQueue` → `_renderQueue`): a peer\'s frame and a notification\'s frame draw NO ⚡, and Enter on their focused row sends NOTHING; the person\'s row keeps its ⚡ (it names the stop) and Enter steers it', now);
  ok(now.allOfOne === false && now.allOfTwo === true && now.codexFrame === null,
    '…«Steer all» (codex serves it) counts only the rows the gate lets the person steer: the person\'s line and a frame ⇒ none drawn, two of the person\'s ⇒ drawn; codex\'s frame row has no ⚡ either (one gate, every harness)', now);
  ok(tip.frame === 'Stop the running turn and send this now' && tip.notice === tip.frame && S(tip.entered) === S(['steer:q-f', 'steer:q-n', 'steer:q-m']) && tip.allOfOne === true && tip.codexFrame !== null,
    '…its RED, run here: the strip as 262be2181 had it — the ⚡ is there for a \'peer\' row, Enter on a frame\'s row sends its steer (it had no gate at all), and «Steer all» counts the frame', tip);
});

await guard('§17 (S2, S3, S4) a press\'s words say what it does on this harness; no control that only refuses; a person\'s row keeps every press (主开发 r10778)', async () => {
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const noField = (h) => !('frameRemove' in BC17.capsOf(h).inputModes) && !('frameRemove' in AM.getBackendMeta(h).caps.inputModes);
  const declares = (h) => BC17.capsOf(h).inputModes.frameRemove === 'handed-back' && AM.getBackendMeta(h).caps.inputModes.frameRemove === 'handed-back';
  ok(declares('antigravity') && declares('codex') && noField('claude') && noField('opencode'),
    'ONE ROW FIELD where the harness states its queue facts (beside `steerJoinsTurn`): `inputModes.frameRemove: \'handed-back\'` on EVERY harness whose wrapper\'s remove of a peer\'s frame hands the words back — agy, and codex (主开发 r10865: its row declares it too) — the page\'s mirror equal, by the mirror law; claude (its queue lists no peer\'s frame) and opencode (never written a frame) state nothing');
  const agy = await caps17('antigravity', AGY_VERBS), cx = await caps17('codex', null), cl = await caps17('claude', ['remove', 'steer', 'steer-all', 'reorder', 'edit']), oc = await caps17('opencode', ['remove', 'reorder', 'edit']);
  const srv = BC17.doorCapsOf(BC17.capsOf('antigravity').inputModes, AGY_VERBS);
  const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
  const w = stripWorld(ChatInput, [ROWS17.person, ROWS17.frame, ROWS17.notice], agy), wc = stripWorld(ChatInput, [ROWS17.person, ROWS17.frame], cx), wl = stripWorld(ChatInput, [ROWS17.person], cl), wo = stripWorld(ChatInput, [ROWS17.person, ROWS17.frame], oc);
  const got = { carried: w.ci._queueCaps.frameRemove || null, server: srv.frameRemove || null, codexCaps: 'frameRemove' in cx, frame: controls17(w.html(), 'q-f'), notice: controls17(w.html(), 'q-n'), person: controls17(w.html(), 'q-m'), codexFrame: controls17(wc.html(), 'q-f'), codexPerson: controls17(wc.html(), 'q-m'), claudePerson: controls17(wl.html(), 'q-m'), openFrame: controls17(wo.html(), 'q-f') };
  ok(got.carried === 'handed-back' && got.server === 'handed-back' && got.codexCaps === true && got.frame.remove === HANDS_BACK && got.notice.remove === HANDS_BACK && got.codexFrame.remove === HANDS_BACK && got.openFrame.remove === 'Remove',
    '(S2) THE FRAME\'s ✕ SAYS WHAT IT DOES ON EVERY HARNESS (主开发 r10865) — «' + HANDS_BACK + '» on agy\'s frame and notification, and on codex\'s frame: the fact rides from the row by the doors\' caps (backend-caps doorCapsOf, the page\'s and the server\'s) and the composer\'s own copy (ChatInput.setQueue); a harness that states nothing keeps «Remove» (OpenCode\'s frame row, the control)', got);
  const cxTip = { ...cx }; delete cxTip.frameRemove;
  ok(controls17(stripWorld(ChatInput, [ROWS17.person, ROWS17.frame], cxTip).html(), 'q-f').remove === 'Remove',
    '(S2) …codex\'s RED, run here: its caps as 8a876aa9b had them (the row declared nothing) — its frame\'s ✕ says «Remove», as if its words were deleted');
  ok(got.frame.edit === false && got.notice.edit === false && got.codexFrame.edit === false,
    '(S3) NO CONTROL THAT ONLY REFUSES: no pencil on a frame\'s row — each wrapper that lists frames refuses their edit by name (agy, codex, OpenCode), and the strip\'s canEdit draws none on a \'peer\' row (and, by reading, none on a row its wrapper sends no words for: claude\'s, agy\'s and OpenCode\'s \'system\' rows — no change was needed)', got);
  ok(got.person.steer === 'Stop the running turn and send this now' && got.person.edit === true && got.person.remove === 'Remove' && got.codexPerson.steer === 'Steer now — the agent sees it at its next reply' && got.codexPerson.edit === true && got.codexPerson.remove === 'Remove' && got.claudePerson.steer === 'Steer now — the agent sees it at its next reply' && got.claudePerson.edit === true && got.claudePerson.remove === 'Remove',
    '(S4) THE CONTROL: a person\'s own row keeps every press — the ⚡ where the harness steers (in its harness\'s words), the pencil, the ✕ with today\'s «Remove» — on agy, codex and claude', got);
  const tip = stripWorld(await stripTip(), [ROWS17.person, ROWS17.frame], agy);
  ok(controls17(tip.html(), 'q-f').remove === 'Remove', '(S2) …its RED, run here: the strip as 262be2181 had it says «Remove» on the frame\'s ✕ — as if its words were deleted', controls17(tip.html(), 'q-f'));
  const ci = read('src/lib/chat-input.js'), page = ['src/lib/chat-view.js', 'src/lib/chat-renderers.js', 'src/lib/undelivered-acts.js'].map(read).join('\n');
  ok(ci.includes("const handsBack = caps.frameRemove === 'handed-back' && it.kind === 'peer';") && ci.includes("...(caps.frameRemove === 'handed-back' ? { frameRemove: 'handed-back' } : {})") && (ci.match(/\.frameRemove\b/g) || []).length === 2 && !/frameRemove/.test(page),
    '…declared on the harness row, read ONCE — the strip\'s ✕, by the fact AND a peer\'s frame (never the kind alone); the composer\'s copy carries it; no other page file names it');
});

await guard('§17 (R1) a title says only what the record says — the words: one zh row and one ja row each', () => {
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js'), cr = read('src/lib/chat-renderers.js');
  const OLD = 'The conversation ended before the agent read this message', NEW = 'The conversation ended before this message was handed to the agent';
  const row1 = (dict, k) => dict.split('\n').filter((l) => l.startsWith(`  ${JSON.stringify(k)}: `) || l.startsWith(`  '${k.replace(/'/g, "\\'")}': `)).length;
  const missing = [NEW, HANDS_BACK].flatMap((k) => [['zh', zh], ['ja', ja]].filter(([, d]) => row1(d, k) !== 1).map(([n]) => `${n}: ${k}`));
  ok(missing.length === 0 && cr.includes(`frame ? t('${NEW}')`) && cr.split(`t('${OLD}')`).length === 3 && cr.includes(`: state === 'removed' && msg.doubt === 'exit' ? t('${OLD}')`) && cr.includes(`state === 'undelivered' ? (frame ? t('${NEW}')`) && cr.includes(`: acts && acts.starting ? t('${OLD}')`) && row1(zh, OLD) === 1 && row1(ja, OLD) === 1,
    'A FRAME NOT DELIVERED AT ITS END says it was not HANDED to the agent before the conversation ended — never what the agent read (a peer\'s message can reach the agent by its own tool); the new words have ONE zh and ONE ja row each. The words of before stand in TWO places, behind the frame\'s: a person\'s own message whose agent has begun a moment ago (row B-4f35), and one that is back in the box, for its program ended before it read it (r19154)', missing);
});

await guard('§17 (R2) a state mark does not look like a press: no hover where the «Queued» chip takes no press', () => {
  const hovers = (css) => { const out = []; for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*\}/g)) for (const sel of m[1].split(',')) { const x = sel.trim(); if (/\.chat-queue-chip\b|\.chat-queue-chip-[\w-]+/.test(x) && /:hover\b/.test(x)) out.push(x); } return out; };
  const judge = (css) => { const sels = hovers(css); return { sels, queued: sels.filter((x) => /\.chat-queue-chip-queued\b/.test(x)).length, painted: sels.filter((x) => !/:not\(:disabled\)/.test(x)) }; };
  const css = read('public/chat.css'), now = judge(css);
  const red = judge(anchored(css, '.chat-queue-chip-queued:not(:disabled):hover {', () => '.chat-queue-chip-queued:hover {', '§17 (R2) the hover rule of 262be2181'));
  ok(now.queued >= 1 && now.painted.length === 0,
    'EVERY HOVER OF A QUEUE CHIP paints only a chip that takes a press (`:not(:disabled)`): a frame\'s «Queued» and a person\'s held one are disabled — the same class — and paint none; the chip that takes a press keeps its hover', now);
  ok(red.painted.length === 1 && /^\.chat-queue-chip-queued:hover$/.test(red.painted[0]), '…its RED, run here: the stylesheet with 262be2181\'s rule — this reader names the hover a disabled chip would paint', red);
});

await guard('§17 (R4) two turns never share one line (主开发 r10779 R4)', async () => {
  // two turns in a row, each with an error step under its own written prompt, nothing drawn between them (an end_turn draws no card, and
  // a prompt written with no `user` record places none): the line of the first is still the last card placed when the second step comes
  const TWO = [...E_HEAD(), U3.step(3, 1), W.end(1), W.start(2), W.written(2), U3.step(5, 2), W.end(2)];
  const two = liveM(TWO, 'mo-u3f-two');
  ok(stepLines(two.mm).length === 2 && S(u3Order(two.mm)) === S(['A', 'said:Working', 'err:1+', 'err:1+']) && await liveIsRebuild(TWO, 'mo-u3f-two'),
    'TWO TURNS IN A ROW, EACH WITH AN ERROR STEP (real promptIds), NOTHING DRAWN BETWEEN ⇒ TWO lines, each decided by its own turn\'s end; live = rebuild', u3Order(two.mm));
  const RUN = '    const run = this._stepErrorRun && this._stepErrorRun.turn === this._turnNo ? this._stepErrorRun : null, line = run ? this.messageIndex.get(run.id) : null;\n';
  const RUN_TIP = '    const run = this._stepErrorRun, line = run ? this.messageIndex.get(run.id) : null;\n';
  const JOIN = "    if (line && run.promptId === promptId && this._lastPlaced() === line && (promptId === null || this._agyErrorOpen.some((o) => o.id === line.id))) {\n";
  const NOTURN = mutantAcp(RUN + JOIN, RUN_TIP + '    if (line && this._lastPlaced() === line) {\n', '§17 (R4) a join that knows no turn of its own'), redTwo = NOTURN ? liveWith(NOTURN, TWO, 'mo-u3f-twor') : null;
  ok(gateOf(redTwo) && stepLines(redTwo.mm).length === 1 && S(u3Order(redTwo.mm)) === S(['A', 'said:Working', 'err:2']),
    '…its RED, run here: a join that reads no turn of its own (only «nothing drawn between») — the second turn\'s step joins the first turn\'s line: ONE line «2 steps» across two turns', redTwo && u3Order(redTwo.mm));
  // THE NULL-promptId EDGE, CLOSED: a step with no written prompt open on it, a turn that placed no card and streamed nothing, another such
  // step — the run remembers the turn it was opened in (`_turnNo`, moved at prompt_start / prompt_end / a dead turn's end)
  const NULLX = [...E_HEAD(), W.end(1), U3.step(5, null), W.start(2), W.end(2), U3.step(6, null)];
  const SAME = [...E_HEAD(), W.end(1), U3.step(5, null), U3.step(6, null)];
  const nx = liveM(NULLX, 'mo-u3f-nullx'), sm = liveM(SAME, 'mo-u3f-same');
  ok(stepLines(nx.mm).length === 2 && S(u3Order(nx.mm)) === S(['A', 'said:Working', 'err:1', 'err:1']) && stepLines(sm.mm).length === 1 && S(u3Order(sm.mm)) === S(['A', 'said:Working', 'err:2']) && await liveIsRebuild(NULLX, 'mo-u3f-nullx') && await liveIsRebuild(SAME, 'mo-u3f-same'),
    'THE NULL-promptId EDGE, CLOSED: two steps with no written prompt, a turn between that placed no card and streamed nothing ⇒ TWO lines (the run joins only inside the turn it was opened in); the control: two such steps with no turn between still share ONE line «2 steps»; live = rebuild', { across: u3Order(nx.mm), same: u3Order(sm.mm) });
  const TIPRUN = mutantAcp(RUN, RUN_TIP, '§17 (R4) the run as 262be2181 kept it'), redNull = TIPRUN ? liveWith(TIPRUN, NULLX, 'mo-u3f-nullxr') : null;
  ok(gateOf(redNull) && stepLines(redNull.mm).length === 1 && S(u3Order(redNull.mm)) === S(['A', 'said:Working', 'err:2']),
    '…its RED, run here: the run as 262be2181 kept it (no turn of its own) — the second step joins across the empty turn: ONE line', redNull && u3Order(redNull.mm));
});

// ── §18 B-f3d9 W4 (主开发 r9903 W4 / r14068 / r14074 «W4: GO, as you cut it»): THE WAIT's WORDS FROM THE WRAPPER's OWN WITNESS ──
// The agy wrapper's queue record carries `waitsFor` {turnSince, started, working} while a turn of its own runs (working = its tail's
// own verdict, never the store's ALIVE), said again when it changes while an entry waits; the page reads it when the record carries
// it and keeps its own reading (U2b) for an older wrapper; the wait line says ONE word more from «working» alone
console.log('§18 B-f3d9 W4: the wait\'s facts from the wrapper\'s queue record (when it carries them), the page\'s own reading for an older wrapper; «· N still working» / «· none still working» from «working» alone');
await guard('§18 W4 the wrapper\'s facts on the bubble', async () => {
  const T5 = T0 + 5000;   // the wrapper's own T — NOT the page's (T0): the bubble shows whose facts it wears
  const WQ = (wf, ...msgIds) => ({ ...A.queue(...msgIds), waitsFor: wf });
  const RECS = [...U_HEAD(), A.preview('M the mid-turn message', 'm-m'), A.user('M the mid-turn message', 'm-m'), WQ({ turnSince: T5, started: 2, working: 2 }, 'm-m'), A.queued('m-m')];
  const { mm, ops } = liveM(RECS, 'mo-w4');
  const m = byMsgId(mm, 'm-m');
  ok(gateOf(m) && S(m.queueWait) === S({ since: T5, subs: 2, working: 2 }), 'THE WRAPPER\'s FACTS ride the bubble still «Queued» when its queue record carries `waitsFor`: its T, its two starts, its two still working (the page\'s own reading would say T0 and one start)', m && m.queueWait);
  const e0 = ops.length;
  mm.processLive(clone(WQ({ turnSince: T5, started: 2, working: 0 }, 'm-m')));
  const edits = ops.slice(e0).filter((o) => o.op === 'edit' && o.fields && 'queueWait' in o.fields);
  ok(S(m.queueWait) === S({ since: T5, subs: 2, working: 0 }) && edits.length === 1 && edits[0].id === m.id, '…said AGAIN by the wrapper when the subagents end (the same item, working 0): one edit op, the bubble follows', { wait: m.queueWait, edits: edits.length });
  mm.processLive(clone(W.end(1)));
  ok(m.queueWait === null, '…the turn ended: no running turn, no facts (the wrapper\'s are dropped with it)', m.queueWait);
  const rb = createMessageManager('antigravity', 'mo-w4-rb'); rb.convertHistory(RECS.map(clone));
  ok(S(byMsgId(rb, 'm-m')?.queueWait) === S({ since: T5, subs: 2, working: 2 }), '…live = rebuild: a page that reads the journal later (an attach, a reload) puts the same facts on the bubble');
  // an OLDER wrapper writes no `waitsFor`: the page's own reading (U2b), exactly as before — no «working»
  const old = liveM([...U_HEAD(), ...SENT()], 'mo-w4-old');
  ok(S(byMsgId(old.mm, 'm-m')?.queueWait) === S({ since: T0, subs: 1 }), 'AN OLDER WRAPPER (its queue record carries no `waitsFor`): the page keeps its own reading — T from prompt_start, the one start it saw, no «working»', byMsgId(old.mm, 'm-m')?.queueWait);
  // a NEW turn drops the earlier turn's facts until the wrapper's next record says this one's
  const NEXT = [...RECS, W.end(1), W.start(2, 'm-x', null, 60), A.preview('M the mid-turn message', 'm-m2'), A.user('M the mid-turn message', 'm-m2'), A.queue('m-m2'), A.queued('m-m2')];
  const nx = liveM(NEXT, 'mo-w4-next');
  ok(S(byMsgId(nx.mm, 'm-m2')?.queueWait) === S({ since: T0 + 60000, subs: 0 }), '…a NEW turn never wears the earlier turn\'s wrapper facts: until its record says them, the page\'s own reading of THIS turn — the facts are dropped at THREE places that back each other up (a prompt_start, a prompt_end, a dead turn\'s end: round 332), so this leg goes red only with all three removed; each alone is a belt, not a leg of its own', byMsgId(nx.mm, 'm-m2')?.queueWait);
  // RED: the release's page (the record's `waitsFor` never read) — the same records wear the page's own reading, no «working»
  const REL = mutantAcp("    if (Object.prototype.hasOwnProperty.call(rec, 'waitsFor')) {", "    if (false) {", '§18 W4 the release: the record\'s waitsFor never read');
  const red = REL ? liveWith(REL, RECS, 'mo-w4-red') : null;
  ok(gateOf(red) && S(byMsgId(red.mm, 'm-m')?.queueWait) === S({ since: T0, subs: 1 }), '…its RED, run here: the release\'s page reads no `waitsFor` — T0, one start, no «working»', red && byMsgId(red.mm, 'm-m')?.queueWait);
});
await guard('§18 W4 the words (three languages) and their carriers', async () => {
  const WW = await import(path.join(REPO, 'src/lib/wait-words.js'));
  const AGE = (2 * 3600 + 14 * 60) * 1000;
  const f = (subs, working) => WW.waitFacts(T0, subs, T0 + AGE, working);
  ok(f(2, 2) === 'running 2 h 14 min · 2 subagents started · 2 still working' && f(2, 0) === 'running 2 h 14 min · 2 subagents started · none still working'
    && f(1, 1) === 'running 2 h 14 min · 1 subagent started · 1 still working' && f(1, 0) === 'running 2 h 14 min · 1 subagent started · none still working',
    'THE ONE WORD MORE (主开发 r14074): «· N still working» / «· none still working», from the wrapper\'s «working»', [f(2, 2), f(2, 0), f(1, 1), f(1, 0)]);
  ok(f(2, null) === 'running 2 h 14 min · 2 subagents started' && f(0, 0) === 'running 2 h 14 min' && f(0, null) === 'running 2 h 14 min',
    '…no «working» (an older wrapper, the page\'s own reading) keeps the line of before; no start, no word of subagents at all', [f(2, null), f(0, 0)]);
  const { ChatRenderers } = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const { ChatInput } = await import(path.join(REPO, 'src/lib/chat-input.js'));
  const mkEl = () => { const kids = []; return { className: '', type: '', title: '', innerHTML: '', dataset: {}, disabled: false, onclick: null, children: kids, appendChild(c) { kids.push(c); c.parent = this; return c; }, remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); }, querySelector(sel) { const q = /^:scope > \.([\w-]+)$/.exec(sel); return q ? kids.find((k) => String(k.className).split(/\s+/).includes(q[1])) || null : null; } }; };   // §15's element stand-in
  const hadDoc = 'document' in globalThis, doc = globalThis.document;
  globalThis.document = { createElement: () => mkEl() };
  let chip = null, again = null;
  try {
    const since = Date.now() - AGE;
    chip = ChatRenderers.applyQueueChip(mkEl(), { id: 'x', role: 'user', queueState: 'queued', queueWait: { since, subs: 2, working: 0 } }, () => { }, null, { steerStops: true });
    again = { dataset: { ...chip.dataset }, title: '' };
  } finally { if (hadDoc) globalThis.document = doc; else delete globalThis.document; }
  WW.sayWait(again, Date.now());
  ok(gateOf(chip) && /· 2 subagents started · none still working\)/.test(chip.title) && chip.dataset.waitWorking === '0' && /none still working/.test(again.title),
    'THE CHIP carries «working» to the one-second ticker (data-wait-working) and its title says it; the ticker\'s rewrite keeps it', chip && { title: chip.title, working: chip.dataset.waitWorking, again: again.title });
  const BC = require(path.join(REPO, 'src/backend-caps.js')), AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const stops = BC.doorCapsOf(AM.getBackendMeta('antigravity').caps.inputModes, AGY_VERBS);
  const row = [{ id: 'q-m-m', msgId: 'm-m', preview: 'M', text: 'M', kind: 'user', from: null }];
  const html = ChatInput.queueStripHtml(row, stops, null, null, { wait: { since: Date.now() - AGE, subs: 2, working: 1 } });
  const htmlOld = ChatInput.queueStripHtml(row, stops, null, null, { wait: { since: Date.now() - AGE, subs: 2 } });
  ok(html.includes('· 2 subagents started · 1 still working)</span>') && /data-wait-working="1"/.test(html) && !/data-wait-working/.test(htmlOld),
    'THE STRIP\'s HEAD says it too and carries it for the ticker; a wait with no «working» carries no such attribute', { html: html.slice(0, 300) });
  // round 332 (1): THE STRIP REPAINTS ON THE COUNT ALONE — setQueueWait twice with the same facts paints once; a call that differs in
  // «working» ALONE paints again (the strip's head then says the new count). RED: the release's compare (since and subs only)
  const paints = (CI) => { const st = { _queueWait: null, n: 0, _renderQueue() { this.n++; } }, at = Date.now() - AGE;
    CI.prototype.setQueueWait.call(st, { since: at, subs: 2, working: 1 }); CI.prototype.setQueueWait.call(st, { since: at, subs: 2, working: 1 }); const same = st.n;
    CI.prototype.setQueueWait.call(st, { since: at, subs: 2, working: 0 }); return { same, after: st.n, held: st._queueWait && st._queueWait.working }; };
  const p1 = paints(ChatInput);
  const REL_CI = await mutantPage('src/lib/chat-input.js', [["    if (was === w || (was && w && was.since === w.since && was.subs === w.subs && was.working === w.working)) return;", "    if (was === w || (was && w && was.since === w.since && was.subs === w.subs)) return;"]], '§18 W4 the release\'s strip compare (no working)');
  const p1r = paints(REL_CI.ChatInput);
  ok(p1.same === 1 && p1.after === 2 && p1.held === 0, 'THE STRIP REPAINTS ON THE COUNT ALONE (round 332 (1)): two calls with the same facts paint once; a third that differs in «working» alone paints again and holds the new count', p1);
  ok(p1r.same === 1 && p1r.after === 1, '…its RED, run here: the release\'s compare (since and subs only) — the count changes and the strip never repaints (its head keeps the old «still working»)', p1r);
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const KEYS = ['running {age} · 1 subagent started · {w} still working', 'running {age} · 1 subagent started · none still working', 'running {age} · {n} subagents started · {w} still working', 'running {age} · {n} subagents started · none still working'];
  const row1 = (dict, k) => dict.split('\n').filter((l) => l.startsWith(`  ${JSON.stringify(k)}: `)).length;
  ok(KEYS.every((k) => row1(zh, k) === 1 && row1(ja, k) === 1) && !KEYS.some((k) => /\b(alive|active|busy|thinking)\b/i.test(k)), 'the four forms have ONE zh and ONE ja row each, and none says «alive»', KEYS.filter((k) => row1(zh, k) !== 1 || row1(ja, k) !== 1));
  // §15 follow (8)'s readers of an agent's life, over the four rows: «still working» is the SUBAGENTS' count (allowed by r14074) in words
  // that name no life of the agent in either language
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  const LIFE = { zh: /活着|存活|活跃|在线|正在工作|工作中|忙|思考|正在处理|处理中/, ja: /生き|稼働中|作業中|動作中|処理中|忙し|思考中|考え中|アクティブ|オンライン/ };
  const lifeBad = KEYS.filter((k) => typeof ZH[k] !== 'string' || typeof JA[k] !== 'string' || LIFE.zh.test(ZH[k]) || LIFE.ja.test(JA[k]));
  ok(lifeBad.length === 0, '…and their zh and ja rows pass §15 follow (8)\'s readers of an agent\'s life (the subagents\' count, never the agent alive)', lifeBad.map((k) => [k, ZH[k], JA[k]]));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
