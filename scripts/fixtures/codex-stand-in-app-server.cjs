#!/usr/bin/env node
'use strict';
// B-60a0 U4 (主开发 r14060 / r14067, lane card-door-in-chat): A STAND-IN for `codex app-server` — the JSON-RPC over stdio the Codex chat
// wrapper (data/bin/codex-chat-wrapper.js) speaks to it, the shapes it reads (its own comments name them, measured on 0.153.4): no real
// codex and no network in any leg. It holds ONE thread; its QUEUE is its own (as the real app-server's is) and it DRAINS the head when a
// turn ends — an interrupted one too by default (the wrapper's Stop comment: measured on 0.153.4); $STAND_IN_NO_DRAIN_ON_INTERRUPT=1: NOT
// after an interrupt (the vendor's source at 0.177.3, r14081 Q2 — «now» holds under both, R1), and $STAND_IN_START_REFUSE_INTERRUPTED=1
// refuses thread/queue/start on a thread an interrupt left idle (whether 0.177.3 admits it is not established: both roads are legged).
// $STAND_IN_REFUSE=<method,…>: each named request answered with an error, nothing done (turn/interrupt, thread/queue/delete, …);
// $STAND_IN_ADD_FAIL=<prefix>: an add whose clientUserMessageId starts with it is answered with an error. $STAND_IN_REFUSE_ONCE=<method,…>:
// only the FIRST call of each named request is refused. $STAND_IN_LATE_INTERRUPT_MS=<n>: turn/interrupt is answered and the turn ends as
// interrupted n ms LATER. $STAND_IN_INTERRUPT_REPLY_AT_END=1: the turn ends first, then the interrupt is answered (the source's order:
// «Reply when the target completes or aborts», r14081 Q1). $STAND_IN_START_SILENT=1: thread/queue/start answers a turn and starts none.
//   initialize                → {userAgent: 'codex_cli_rs/0.177.3 (stand-in)'}
//   thread/start | thread/resume → {thread: {id}}   thread/goal/get → {goal: null}
//   turn/start {input}        → {turn: {id}}; then turn/started, an agentMessage, and (unless it holds) turn/completed {status:'completed'}
//   turn/interrupt {turnId}   → {}; the turn ends {status:'interrupted'} — $STAND_IN_DEAF=1: answered, nothing ended
//   thread/queue/add|list|delete|update|reorder|start — the queue's own verbs; a drained submission enters its turn with an item/started
//                               userMessage naming its clientId (the wrapper's witness of the turn it entered)
//   turn/steer                → {turnId}
// Shapes keyed by the turn's text (a name no other leg sets): `HOLD-` runs until interrupted or the process ends; `HOLDMS-<n>-` ends by
// itself after n ms (unless interrupted first); anything else ends in a few ms. $STAND_IN_END_ON_ADD=<prefix>: a thread/queue/add whose clientUserMessageId starts with it, meeting a running turn, ENDS that
// turn first (and the queue drains its head), then is
// answered — the turn a jump meant is over before its interrupt could go (r14067 (1)'s race, placed by fact).
// $STAND_IN_ARGV_LOG: every start, appended {pid, argv, cwd}; $STAND_IN_CAPTURE_DIR: every stdin line, appended to <dir>/<pid>.jsonl.
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
if (process.env.STAND_IN_ARGV_LOG) fs.appendFileSync(process.env.STAND_IN_ARGV_LOG, JSON.stringify({ pid: process.pid, argv, cwd: process.cwd() }) + '\n');
const DEAF = process.env.STAND_IN_DEAF === '1';
const END_ON_ADD = process.env.STAND_IN_END_ON_ADD || '';
const NO_DRAIN_ON_INTERRUPT = process.env.STAND_IN_NO_DRAIN_ON_INTERRUPT === '1';
const START_REFUSE_INTERRUPTED = process.env.STAND_IN_START_REFUSE_INTERRUPTED === '1';
const REFUSE = new Set(String(process.env.STAND_IN_REFUSE || '').split(',').filter(Boolean));
const ADD_FAIL = process.env.STAND_IN_ADD_FAIL || '';
const REFUSE_ONCE = new Set(String(process.env.STAND_IN_REFUSE_ONCE || '').split(',').filter(Boolean));
const LATE_MS = Number(process.env.STAND_IN_LATE_INTERRUPT_MS) || 0;
const REPLY_AT_END = process.env.STAND_IN_INTERRUPT_REPLY_AT_END === '1';
const START_SILENT = process.env.STAND_IN_START_SILENT === '1';
let interrupted = false;    // the last turn ended by an interrupt and nothing has started since
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const note = (method, params) => out({ method, params });
let threadId = null, turnSeq = 0, itemSeq = 0, qSeq = 0;
let turn = null;            // the running turn: { id, text, timer }
let queue = [];             // [{ id, input, clientUserMessageId }]
const textOf = (input) => (Array.isArray(input) ? input.filter((x) => x && x.type === 'text').map((x) => x.text).join(' ') : '');
function begin(input, cid = null) {
  const id = 'turn-' + (++turnSeq);
  const text = textOf(input);
  turn = { id, text, timer: null };
  interrupted = false;
  note('turn/started', { threadId, turn: { id, status: 'inProgress' } });
  note('item/started', { threadId, turnId: id, item: { type: 'userMessage', id: 'item-' + (++itemSeq), content: input, ...(cid ? { clientId: cid } : {}) } });
  note('item/completed', { threadId, turnId: id, item: { type: 'agentMessage', id: 'item-' + (++itemSeq), text: 'working on: ' + text } });
  const holdMs = /HOLDMS-(\d+)-/.exec(text);
  if (holdMs) turn.timer = setTimeout(() => end('completed'), Number(holdMs[1]));
  else if (!/HOLD-/.test(text)) turn.timer = setTimeout(() => end('completed'), 5);
  return id;
}
function end(status) {
  if (!turn) return;
  clearTimeout(turn.timer);
  const id = turn.id;
  turn = null;
  note('turn/completed', { threadId, turn: { id, status } });
  if (status === 'interrupted' && NO_DRAIN_ON_INTERRUPT) { interrupted = true; return; }
  drain();
}
function drain() {
  if (turn || !queue.length) return;
  const q = queue.shift();
  note('thread/queue/changed', { threadId });
  begin(q.input, q.clientUserMessageId);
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
    const reply = (result) => out({ id: m.id, result });
    if (REFUSE.has(m.method)) { out({ id: m.id, error: { code: -32603, message: `${m.method} refused by the stand-in` } }); continue; }
    if (REFUSE_ONCE.has(m.method)) { REFUSE_ONCE.delete(m.method); out({ id: m.id, error: { code: -32603, message: `${m.method} refused once by the stand-in` } }); continue; }
    switch (m.method) {
      case 'initialize': reply({ userAgent: 'codex_cli_rs/0.177.3 (stand-in)' }); break;
      case 'thread/start': threadId = 'th-stand-in'; reply({ thread: { id: threadId } }); break;
      case 'thread/resume': threadId = p.threadId; reply({ thread: { id: threadId } }); break;
      case 'thread/goal/get': reply({ goal: null }); break;
      case 'turn/start': { const id = begin(p.input || []); reply({ turn: { id } }); break; }
      case 'turn/interrupt': {
        const hit = !!turn && turn.id === p.turnId;
        if (hit && REPLY_AT_END && !DEAF && !LATE_MS) { end('interrupted'); reply({}); break; }
        reply({});
        if (hit && LATE_MS) { const held = turn; setTimeout(() => { if (turn === held) end('interrupted'); }, LATE_MS); }
        else if (hit && !DEAF) end('interrupted');
        break;
      }
      case 'turn/steer': reply({ turnId: turn ? turn.id : null }); break;
      case 'thread/queue/add': {
        if (ADD_FAIL && String(p.clientUserMessageId || '').startsWith(ADD_FAIL)) { out({ id: m.id, error: { code: -32603, message: 'the add failed in the stand-in' } }); break; }
        const q = { id: 'qs-' + (++qSeq), input: p.input || [], clientUserMessageId: p.clientUserMessageId || null };
        queue.push(q);
        if (END_ON_ADD && turn && String(q.clientUserMessageId || '').startsWith(END_ON_ADD)) end('completed');   // the turn ends (and the queue drains its old head) before the add is answered
        reply({ queuedSubmission: q });
        break;
      }
      case 'thread/queue/list': reply({ data: queue.slice(), nextCursor: null }); break;
      case 'thread/queue/delete': { const n = queue.length; queue = queue.filter((q) => q.id !== p.queuedSubmissionId); reply({ deleted: queue.length < n }); break; }
      case 'thread/queue/update': { const q = queue.find((x) => x.id === p.queuedSubmissionId); if (!q) { out({ id: m.id, error: { code: -32600, message: 'no such queued submission' } }); break; } q.input = p.input || q.input; reply({ queuedSubmission: q }); break; }
      case 'thread/queue/reorder': { const ids = Array.isArray(p.queuedSubmissionIds) ? p.queuedSubmissionIds : []; queue = ids.map((id) => queue.find((q) => q.id === id)).filter(Boolean); reply({}); break; }
      case 'thread/queue/start': { if (START_SILENT) { reply({ turn: { id: 'turn-silent' } }); break; } if (START_REFUSE_INTERRUPTED && interrupted) { out({ id: m.id, error: { code: -32600, message: 'the thread was interrupted' } }); break; } if (turn) { out({ id: m.id, error: { code: -32600, message: 'a turn is running' } }); break; } const q = p.queuedSubmissionId ? queue.find((x) => x.id === p.queuedSubmissionId) : queue[0]; if (q) { queue = queue.filter((x) => x !== q); const id = begin(q.input, q.clientUserMessageId); reply({ turn: { id } }); } else reply({ turn: null }); break; }
      default: reply({});
    }
  }
});
process.stdin.on('end', () => process.exit(0));
