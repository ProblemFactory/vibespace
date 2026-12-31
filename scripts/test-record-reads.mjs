#!/usr/bin/env node
// test-record-reads — THE MEASURED CENSUS OF THE HUB'S LOOP, ① THE RECORDS (B-54e3, lane hub-loop-stalls, 主开发 r15970 (3)): for every kind
// of record that reaches the pool and usage engine — from the three stdout parsers and from a paired machine's feed — a made-up line is fed
// through the hub's REAL chain with every synchronous call on a disk watched, and what it read, wrote and acted through ON THE LOOP is
// written down (scripts/lib/record-reads-table.json, one line a row). THE TABLE IS THE RUN, BOTH WAYS. What the looks before a turn nobody
// typed, a start and the pools' own rounds ask is test-look-reads; that every kind of record and every name of the engine a parser calls has
// a row is test-reads-askers (quick). The world: scripts/lib/record-reads-world.mjs; the judge: record-reads-rows.mjs.
//   ① every row · ② the judge, the watch and the world: RED CONTROLS (a read put into a road, a second one of the same file, a write, a
//   program run on the loop; a month's size of the usage ledger asked on the loop again; where a member's past readings are asked; in what a step leaves
//   running, behind a timer it arms, in the checkout's own data folder; a name of the wiring the world has not; two timers of one name; a
//   door, a step that throws, a row the table has not, a number that fell).
import { anchored, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import cp from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { REPO, FAR, WATCHED, makeHub, converse, measure, endHub, quietly, quiet, grow, unkept, beside, standing, comes, foundIn } from './lib/record-reads-world.mjs';
import { runRows, differs, rowOf, tableOf, hearAll, say, feed } from './lib/record-reads-rows.mjs';
import { mutantCopies } from './mutant-copy.mjs';

let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.error('  ✗ ' + m + (extra !== undefined && extra !== null ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } };
hearAll(ok);

// ── THE MADE-UP LINES ──
let n = 0;
const uu = () => `bbbbbbbb-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString(), inS = (s) => Math.floor(Date.now() / 1000) + s;
const C = {
  rec: (c, o) => ({ uuid: uu(), session_id: c.cid, ...o }),
  init: (c, o = {}) => C.rec(c, { type: 'system', subtype: 'init', cwd: c.s.cwd, model: 'claude-fable-5', permissionMode: 'default', apiKeySource: 'none', claude_code_version: '2.1.300', tools: ['Bash', 'Read'], mcp_servers: [], slash_commands: [], agents: [], ...o }),
  state: (c, state) => C.rec(c, { type: 'system', subtype: 'session_state_changed', state }),
  echo: (c, text = 'a made-up question') => C.rec(c, { type: 'user', message: { role: 'user', content: text }, parent_tool_use_id: null, timestamp: iso() }),
  content: (c, content, o = {}) => { const k = ++n; return C.rec(c, { type: 'assistant', requestId: 'req_made_up_' + k, parent_tool_use_id: null, timestamp: iso(), ...o, message: { id: 'msg_made_up_' + k, type: 'message', role: 'assistant', model: 'claude-fable-5', content, stop_reason: null, usage: { input_tokens: 12, output_tokens: 240, cache_read_input_tokens: 42000, cache_creation_input_tokens: 900 }, ...(o.message || {}) } }); },
  answer: (c, text = 'a made-up answer', o) => C.content(c, [{ type: 'text', text }], o),
  use: (c, name, input, id = 'toolu_made_up_' + (++n)) => C.content(c, [{ type: 'tool_use', id, name, input }]),
  used: (c, id, text = 'done', o = {}) => C.rec(c, { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: text }] }, parent_tool_use_id: null, timestamp: iso(), ...o }),
  result: (c, o = {}) => C.rec(c, { type: 'result', subtype: 'success', is_error: false, duration_ms: 4000, duration_api_ms: 3500, num_turns: 1, result: 'a made-up answer', total_cost_usd: 0.05, usage: { input_tokens: 12, output_tokens: 240, cache_read_input_tokens: 42000, cache_creation_input_tokens: 900 }, modelUsage: { 'claude-fable-5': { inputTokens: 12, outputTokens: 240, cacheReadInputTokens: 42000, cacheCreationInputTokens: 900, costUSD: 0.05, contextWindow: 200000 } }, ...o }),
  limits: (c, status, o = {}) => { const win = (u, s) => ({ utilization: u, resetsAt: inS(s) }); return C.rec(c, { type: 'rate_limit_event', rate_limit_info: { status, rateLimitType: 'five_hour', utilization: status === 'rejected' ? 1 : 0.42, resetsAt: inS(9000), unifiedWindows: { five_hour: win(status === 'rejected' ? 1 : 0.42, 9000), seven_day: win(0.21, 3 * 86400) }, ...o } }); },
  sys: (c, subtype, o = {}) => C.rec(c, { type: 'system', subtype, ...o }),
};
/** the hour of a reset three hours on, as the program says it («11pm»): from the world's clock, never one hour of the day */
const resetHour = () => { const h = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Los_Angeles' }).format(new Date(Date.now() + 3 * 36e5))); return `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`; };
const limitWords = () => `You've hit your session limit · resets ${resetHour()} (America/Los_Angeles)`;
const midTurn = (c) => [C.init(c), C.state(c, 'running'), C.echo(c), C.answer(c, 'its first words')];
const atRest = (c) => [...midTurn(c), C.result(c), C.state(c, 'idle')];
const plain = (type, o = {}) => ({ name: `a ${type} record, nothing more in it`, before: midTurn, line: (c) => C.rec(c, { type, ...o }) });

const CLAUDE = [
  { name: 'the conversation is attached to its stream', attached: false, before: () => [], step: (c) => c.attach() },
  { name: 'the program starts', before: () => [], line: (c) => C.init(c) },
  { name: 'its turn begins', before: (c) => [C.init(c)], line: (c) => C.state(c, 'running') },
  { name: 'its turn is over', before: midTurn, line: (c) => C.state(c, 'idle') },
  { name: 'the typed question comes back', before: (c) => [C.init(c), C.state(c, 'running')], line: (c) => C.echo(c) },
  { name: 'an answer of the model', before: midTurn, line: (c) => C.answer(c) },
  { name: 'the first letters of a text', before: (c) => [C.init(c), C.state(c, 'running'), C.echo(c)], line: () => ({ type: '_letters', id: 'msg_made_up_l', at: 0, from: 0, text: 'a made-up ' }) },   // row B-f955: the wrapper's line, no record of the program
  { name: 'the same answer again', before: (c) => { c.again = C.answer(c); return [...midTurn(c), c.again]; }, line: (c) => c.again },
  { name: 'an answer after a model was chosen, the first', before: (c) => [...midTurn(c), (x) => { x.s._modelLocked = true; }], line: (c) => C.answer(c) },
  { name: 'the program says the chosen model\'s full name', before: (c) => [...atRest(c), (x) => { x.s._modelLocked = true; x.s._lockedModel = 'opus'; }], line: (c) => C.echo(c, '<local-command-stdout>Set model to opus (claude-opus-4-8)</local-command-stdout>') },
  { name: 'an answer an hour old', before: midTurn, line: (c) => C.answer(c, 'an old one', { timestamp: iso(-36e5) }) },
  { name: 'a thought of the model', before: midTurn, line: (c) => C.content(c, [{ type: 'thinking', thinking: 'a made-up thought', signature: 'x' }]) },
  { name: 'a tool is used', before: midTurn, line: (c) => C.use(c, 'Bash', { command: 'true', description: 'a made-up command' }) },
  { name: 'a tool answers', before: (c) => [...midTurn(c), C.use(c, 'Bash', { command: 'true' }, 'toolu_bash')], line: (c) => C.used(c, 'toolu_bash') },
  { name: 'a file is written', before: midTurn, line: (c) => C.use(c, 'Write', { file_path: path.join(c.s.cwd, 'a-made-up-file.md'), content: 'a line\n' }) },
  { name: 'a sub-agent answers', before: (c) => [...midTurn(c), C.use(c, 'Task', { description: 'a made-up errand', prompt: 'go', subagent_type: 'general-purpose' }, 'toolu_task')], line: (c) => C.answer(c, 'of the sub-agent', { parent_tool_use_id: 'toolu_task' }) },
  { name: 'a workflow is started', before: midTurn, line: (c) => C.use(c, 'Workflow', { script: 'a made-up script' }, 'toolu_wf') },
  { name: 'a workflow\'s start is answered', before: (c) => [...midTurn(c), C.use(c, 'Workflow', { script: 'a made-up script' }, 'toolu_wf')], line: (c) => C.used(c, 'toolu_wf', 'Workflow launched. Run ID: wf_madeup123456. Transcript dir: ' + path.join(c.s.cwd, 'subagents', 'workflows', 'wf_madeup123456')) },
  { name: 'a to-do list', before: midTurn, line: (c) => C.use(c, 'TodoWrite', { todos: [{ content: 'one', status: 'in_progress', activeForm: 'doing one' }] }) },
  { name: 'a task is made', before: midTurn, line: (c) => C.use(c, 'TaskCreate', { subject: 'one', description: 'a made-up task' }, 'toolu_tc') },
  { name: 'a task moves on', before: midTurn, line: (c) => C.use(c, 'TaskUpdate', { taskId: '1', status: 'completed' }) },
  { name: 'a result', before: midTurn, line: (c) => C.result(c) },
  { name: 'a result under a goal', before: (c) => { c.s._goal = 'a made-up goal'; return midTurn(c); }, line: (c) => C.result(c) },
  { name: 'a result after a person\'s Stop', before: (c) => { c.s._stopAskedAt = Date.now(); return midTurn(c); }, line: (c) => C.result(c, { subtype: 'error_during_execution', terminal_reason: 'aborted_streaming' }) },
  { name: 'the vendor states the limits', before: midTurn, line: (c) => C.limits(c, 'allowed') },
  { name: 'the vendor warns of a limit', before: midTurn, line: (c) => C.limits(c, 'allowed_warning', { utilization: 0.91 }) },
  { name: 'a background task starts', before: midTurn, line: (c) => C.sys(c, 'task_started', { task_id: 'task-1', tool_use_id: 'toolu_t1', task_type: 'local_agent', description: 'a made-up task' }) },
  { name: 'a background task goes on', before: midTurn, line: (c) => C.sys(c, 'task_progress', { task_id: 'task-1', tool_use_id: 'toolu_t1', usage: { total_tokens: 100, tool_uses: 1, duration_ms: 900 } }) },
  { name: 'a background task ends', before: midTurn, line: (c) => C.sys(c, 'task_notification', { task_id: 'task-1', tool_use_id: 'toolu_t1', status: 'completed', summary: 'done' }) },
  { name: 'the background tasks are named', before: midTurn, line: (c) => C.sys(c, 'background_tasks_changed', { tasks: [{ task_id: 'task-1', task_type: 'local_agent', status: 'running' }] }) },
  { name: 'a task\'s end told as a question', before: atRest, line: (c) => C.echo(c, '<task-notification>\n<task-id>task-1</task-id>\n<status>completed</status>\n<summary>done</summary>\n</task-notification>') },
  { name: 'the program says what it does', before: midTurn, line: (c) => C.sys(c, 'status', { status: 'compacting' }) },
  { name: 'a compaction ended', before: midTurn, line: (c) => C.sys(c, 'compact_boundary', { compact_metadata: { trigger: 'auto', pre_tokens: 160000 } }) },
  { name: 'a compaction goes on', before: midTurn, line: (c) => C.rec(c, { type: 'compact_progress', event: { type: 'compact_start' } }) },
  { name: 'the vendor is overloaded, tried again', before: midTurn, line: (c) => C.sys(c, 'api_retry', { attempt: 2, max_retries: 10, error_status: 529, error: 'overloaded' }) },
  { name: 'a refused sign-in, tried again', before: midTurn, line: (c) => C.sys(c, 'api_retry', { attempt: 2, max_retries: 10, error_status: 401, error: 'authentication_error' }) },
  { name: 'a notice of the program', before: midTurn, line: (c) => C.sys(c, 'notification', { priority: 'high', key: 'a-made-up-notice', text: 'a made-up notice' }) },
  { name: 'the program moved a branch', before: midTurn, line: (c) => C.sys(c, 'vcs_state_changed', { kind: 'branch', cwd: c.s.cwd, branch: 'a-made-up-branch' }) },
  { name: 'the program published a change', before: midTurn, line: (c) => C.sys(c, 'code_change_published', { url: 'https://example.com/pull/1', action: 'created', provider: 'github', repo: 'made/up', identifier: '1' }) },
  { name: 'the conversation has a new title', before: midTurn, line: (c) => C.sys(c, 'session_title_changed', { title: 'a made-up title' }) },
  { name: 'the program lost writes', before: midTurn, line: (c) => C.sys(c, 'session_writes_lost', { error_code: 'ENOSPC', lost: 3, transcript_session_ids: [c.cid] }) },
  { name: 'the conversation is cleared, and another begins', before: atRest, line: (c) => C.rec(c, { type: 'conversation_reset', new_conversation_id: uu(), trigger: 'clear', user_message_uuid: uu(), timestamp: iso() }) },   // row B-8c35: the clear's own line, and row B-8656: the step the window takes at it (src/server/window-standing.js)
  { name: 'a goal is judged', before: (c) => { c.s._goal = 'a made-up goal'; return midTurn(c); }, line: (c) => C.rec(c, { type: 'attachment', attachment: { type: 'goal_status', condition: 'a made-up goal', met: false, reason: 'not yet' } }) },
  { name: 'a hook of the program starts', before: midTurn, line: (c) => C.sys(c, 'hook_started', { hook_id: 'h1', hook_name: 'PreCompact:auto', hook_event: 'PreCompact' }) },
  { name: 'a handed message starts its turn', before: midTurn, line: (c) => C.rec(c, { type: 'command_lifecycle', state: 'started', command_uuid: uu() }) },
  { name: 'the hub\'s own question for usage is answered', before: midTurn, line: (c) => C.rec(c, { type: 'control_response', response: { subtype: 'success', request_id: 'vsu-made-up', response: {} } }) },
  { name: 'an order of the hub is answered', before: midTurn, line: (c) => C.rec(c, { type: 'control_response', response: { subtype: 'success', request_id: 'vs-made-up', response: {} } }) },
  { name: 'the program asks to use a tool', before: midTurn, line: (c) => C.rec(c, { type: 'control_request', request_id: 'r-made-up', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'true' } } }) },
  { name: 'the running tools are named', before: midTurn, line: (c) => C.rec(c, { type: 'set_in_progress_tool_use_ids', op: { type: 'add', ids: ['toolu_x'] } }) },
  { name: 'the frames held are named', before: midTurn, line: (c) => C.rec(c, { type: 'queue_changed', items: [], verbs: [] }) },
  { name: 'a message of a peer is answered', before: midTurn, line: (c) => C.rec(c, { type: 'peer_result', ok: true, id: 'p-made-up' }) },
  { name: 'a jump is said', before: midTurn, line: (c) => C.rec(c, { type: 'jump_notice', jump: { back: [] } }) },
  { name: 'the program restarted for a jump', before: midTurn, line: (c) => C.rec(c, { type: 'jump_restart' }) },
  { name: 'a frame was handed to the running turn', before: midTurn, line: (c) => C.rec(c, { type: 'input_handover', msg_ids: [], state: 'taken' }) },
  { name: 'the machine\'s line stands again', before: midTurn, line: (c) => C.rec(c, { type: '_remote_state', state: 'connected', attempts: 0 }) },
  ...['control_cancel_request', 'tool_progress', 'stream_event', 'summary', 'queued_input', 'queue_op_result', 'queue_dropped', 'queue_settle', 'frame_stamp', 'rewind_out', 'jump_result', 'prompt_cut', 'tombstone', '_stdin_ack', '_stdin_nack', '_remote_exit', '_fence', 'webui_hold'].map((t) => plain(t)),
];
const WALLS = [
  { name: 'the five-hour limit is met', before: midTurn, line: (c) => C.limits(c, 'rejected') },
  { name: 'the weekly limit is met', before: midTurn, line: (c) => C.limits(c, 'rejected', { rateLimitType: 'seven_day', resetsAt: inS(3 * 86400) }) },
  { name: 'the limit said in words', before: midTurn, line: (c) => C.answer(c, limitWords()) },
  { name: 'a result after the limit was met', before: (c) => [...midTurn(c), C.limits(c, 'rejected')], line: (c) => C.result(c, { is_error: true, result: limitWords() }) },
  { name: 'the vendor refused the sign-in', before: midTurn, line: (c) => C.result(c, { is_error: true, result: 'Failed to authenticate. API Error: 401 {"type":"error","error":{"type":"authentication_error","message":"OAuth token has been revoked"}}' }) },
  { name: 'the vendor refused the sign-in, as an error record', before: midTurn, line: (c) => C.sys(c, 'api_error', { error: { status: 401, message: 'authentication_error' }, retryInMs: 0, retryAttempt: 1, maxRetries: 10 }) },
  { name: 'the vendor does not serve the model', before: midTurn, line: (c) => C.result(c, { is_error: true, result: 'API Error: 404 {"type":"error","error":{"type":"not_found_error","message":"model: claude-fable-5"}}' }) },
  { name: 'another model answers, said in the answer', before: midTurn, line: (c) => C.content(c, [{ type: 'fallback', from: { model: 'claude-fable-5' }, to: { model: 'claude-opus-4-8' } }]) },
  { name: 'another model answers, said as a record', before: midTurn, line: (c) => C.sys(c, 'model_refusal_fallback', { originalModel: 'claude-fable-5', fallbackModel: 'claude-opus-4-8' }) },
  { name: 'an answer of another model than asked', before: midTurn, line: (c) => C.answer(c, 'from another', { message: { model: 'claude-opus-4-8' } }) },
];
const some = (...names) => [...CLAUDE, ...WALLS].filter((r) => names.includes(r.name));
/** …and the same step where the usage ledger's newest month and each member's kept readings are longer than the hub last saw them */
const grown = (rows) => rows.map((r) => ({ ...r, name: `${r.name} — the ledger and the kept readings have grown`, before: (c) => [...r.before(c), () => grow(c.w)] }));
/** …and where the conversation's transcript does not lie in its folder's own place: every folder is asked */
const lost = (transcript, rows) => rows.map((r) => ({ ...r, name: `${r.name} — its transcript ${transcript === 'nowhere' ? 'is nowhere' : 'lies in another folder'}`, conv: { transcript } }));

const X = {
  ev: (type, o = {}) => ({ timestamp: iso(), type: 'event_msg', payload: { type, ...o } }),
  item: (type, o = {}) => ({ timestamp: iso(), type: 'response_item', payload: { type, ...o } }),
  limits: (used) => { const w = (p, m, s) => ({ used_percent: p, window_minutes: m, resets_at: inS(s) }); return X.ev('rate_limits_updated', { rateLimits: { limit_id: 'codex', primary: w(used, 300, 9000), secondary: w(20, 10080, 3 * 86400) } }); },
};
const xTurn = (c) => [{ timestamp: iso(), type: 'wrapper_meta', payload: { threadId: c.cid, model: 'gpt-5' } }, X.ev('task_started', { turn_id: 't1' })];
const CODEX = [
  { name: 'the conversation is attached to its stream', attached: false, before: () => [], step: (c) => c.attach() },
  { name: 'the thread is named', before: () => [], line: (c) => ({ timestamp: iso(), type: 'wrapper_meta', payload: { threadId: c.cid, model: 'gpt-5', effortNext: 'high' } }) },
  { name: 'another thread than the hub knew', before: () => [], line: () => ({ timestamp: iso(), type: 'session_meta', payload: { id: uu(), cwd: '/made/up', name: 'a made-up name' } }) },
  { name: 'the turn\'s own settings', before: xTurn, line: () => ({ timestamp: iso(), type: 'turn_context', payload: { model: 'gpt-5', effort: 'high' } }) },
  { name: 'a frame was taken', before: xTurn, line: () => ({ type: '_stdin_ack' }) },
  { name: 'a frame was not taken', before: xTurn, line: () => ({ type: '_stdin_nack' }) },
  { name: 'its turn begins', before: () => [], line: () => X.ev('task_started', { turn_id: 't1' }) },
  { name: 'the vendor states the limits', before: xTurn, line: () => X.limits(45) },
  { name: 'an answer of the model', before: xTurn, line: () => X.item('message', { role: 'assistant', content: [{ type: 'output_text', text: 'a made-up answer' }] }) },
  { name: 'the first letters of an answer', before: xTurn, line: () => X.ev('agent_message_delta', { item_id: 'm1', delta: 'a made-up ' }) },
  { name: 'the first letters of a thought', before: (c) => [...xTurn(c), X.ev('agent_message_delta', { item_id: 'm1', delta: 'a made-up ' })], line: () => X.ev('agent_reasoning_delta', { item_id: 'r1', delta: 'a made-up ' }) },
  { name: 'a tool is used', before: xTurn, line: () => X.item('function_call', { name: 'shell', call_id: 'c1', arguments: '{"command":["true"]}' }) },
  { name: 'a patch is applied', before: xTurn, line: () => X.item('custom_tool_call', { name: 'apply_patch', call_id: 'c2', input: '*** Begin Patch\n*** Add File: a.md\n+a\n*** End Patch' }) },
  { name: 'a thought of the model', before: xTurn, line: () => X.item('reasoning', { summary: [] }) },
  { name: 'the turn\'s use is counted', before: xTurn, line: () => X.ev('token_count', { info: { total_token_usage: { input_tokens: 900, cached_input_tokens: 100, output_tokens: 90, total_tokens: 990 }, last_token_usage: { input_tokens: 900, cached_input_tokens: 100, output_tokens: 90, total_tokens: 990 }, model_context_window: 272000 } }) },
  { name: 'its turn is over', before: xTurn, line: () => X.ev('task_complete', { turn_id: 't1' }) },
  { name: 'its turn was stopped', before: xTurn, line: () => X.ev('turn_aborted', { turn_id: 't1', reason: 'interrupted' }) },
  { name: 'a plan', before: xTurn, line: () => X.ev('plan_updated', { plan: [{ step: 'one', status: 'in_progress' }] }) },
  { name: 'a goal is set', before: xTurn, line: () => X.ev('goal_updated', { goal: { objective: 'a made-up goal', status: 'active', timeUsedSeconds: 3 } }) },
  { name: 'a goal is gone', before: xTurn, line: () => X.ev('goal_cleared') },
  { name: 'the frames held are named', before: xTurn, line: () => X.ev('queue_changed', { items: [] }) },
  { name: 'a message of a peer is answered', before: xTurn, line: () => X.ev('peer_message_result', { ok: true, id: 'p-made-up' }) },
  { name: 'an edit of the frames held is answered', before: xTurn, line: () => X.ev('queue_op_result', { op: 'remove', id: 'q-made-up', ok: true, msg_id: 'm-made-up' }) },
  { name: 'a message is named with the turn it began', before: xTurn, line: () => X.ev('user_turn', { msg_id: 'm-made-up', turn_id: 't1', began: true }) },
  { name: 'VibeSpace\'s own reminder is named with its turn', before: xTurn, line: () => X.ev('reminder_turn', { turn_id: 't1' }) },
  { name: 'a review was asked for and began', before: xTurn, line: () => X.ev('review_started', { review_thread_id: 'r-made-up', delivery: 'inline', target: { type: 'uncommittedChanges' } }) },
  { name: 'a turn taken back is answered, with the file the conversation goes on in', before: xTurn, line: (c) => X.ev('rewind_answer', { request_id: 'r-made-up', before_turn_id: 't1', result: { path: `${process.env.HOME}/.codex/sessions/2026/12/24/rollout-2026-12-24T00-00-00-${c.cid}_${uu()}.jsonl` } }) },
  { name: 'its wrapper says that a hold ended', before: xTurn, line: () => X.ev('webui_hold', { on: false, id: 'h-made-up', by: 'hub', cut: {}, paid: 0, kept: [] }) },
  { name: 'its wrapper says a thing in a code', before: xTurn, line: () => X.ev('wrapper_says', { code: 'review-not-started', why: 'mode' }) },
  { name: 'the rules of permission', before: xTurn, line: () => X.ev('permission_rules', { rules: [] }) },
  { name: 'the conversation was compacted', before: xTurn, line: () => X.ev('context_compacted', { item_id: 'cmp_made_up', source: 'item' }) },
  { name: 'a long conversation is loaded', before: () => [], line: () => X.ev('_resume_loading', { state: 'loaded', bytes: 1000 }) },
  { name: 'the machine\'s line stands again', before: xTurn, line: () => X.ev('_remote_state', { state: 'connected' }) },
  { name: 'the limit is met', before: xTurn, line: () => X.ev('task_failed', { turn_id: 't1', message: 'You\'ve hit your usage limit.', codexErrorInfo: 'usageLimitExceeded' }) },
  { name: 'the vendor states a full window', before: xTurn, line: () => X.limits(100) },
  { name: 'a reset credit left', before: xTurn, line: () => X.ev('reset_credit_sent', { idempotencyKey: 'k-made-up', attempt: 1 }) },
  { name: 'a reset credit is answered', before: xTurn, line: () => X.ev('reset_credit_result', { idempotencyKey: 'k-made-up', outcome: 'reset' }) },
];
const A = { r: (kind, o = {}) => ({ ts: iso(), type: 'acp', kind, ...o }) };
const aTurn = (c) => [A.r('session', { sessionId: c.cid, cwd: c.s.cwd, how: 'new' }), A.r('prompt_start', { promptId: 'p1' })];
const aWall = () => A.r('notice', { level: 'error', noticeKind: 'agy-error', text: 'Antigravity: RESOURCE_EXHAUSTED (code 429): Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 90h39m34s.' });
const ACP = [
  { name: 'the conversation is attached to its stream', attached: false, before: () => [], step: (c) => c.attach() },
  { name: 'the program names its conversation', before: () => [], line: (c) => A.r('session', { sessionId: c.cid, cwd: c.s.cwd, how: 'new', models: [{ id: 'gemini-4-argon-high', name: 'a made-up model' }] }) },
  { name: 'another conversation than the hub knew', before: () => [], line: (c) => A.r('session', { sessionId: uu(), cwd: c.s.cwd, how: 'new' }) },
  { name: 'its settings', before: aTurn, line: () => A.r('config', { modes: null, models: [{ id: 'gemini-4-argon-high', name: 'a made-up model' }] }) },
  { name: 'its turn begins', before: (c) => [A.r('session', { sessionId: c.cid, cwd: c.s.cwd, how: 'new' })], line: () => A.r('prompt_start', { promptId: 'p1' }) },
  { name: 'a frame was taken', before: aTurn, line: () => ({ type: '_stdin_ack' }) },
  { name: 'a frame was not taken', before: aTurn, line: () => ({ type: '_stdin_nack' }) },
  { name: 'words of the model', before: aTurn, line: () => A.r('update', { update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'a made-up answer' } } }) },
  { name: 'a tool is used', before: aTurn, line: () => A.r('update', { update: { sessionUpdate: 'tool_call', toolCallId: 't1', title: 'a made-up command', kind: 'execute', status: 'in_progress', content: [] } }) },
  { name: 'the turn\'s use is counted', before: aTurn, line: (c) => A.r('usage', { sessionId: c.cid, total: {}, turn: {}, last: {}, model: 'gemini-4-argon-high', modelFrom: 'agy' }) },
  { name: 'a sub-agent', before: aTurn, line: () => A.r('subagent', { subId: 'sub1', status: 'running', typeName: 'research', title: 'a made-up errand' }) },
  { name: 'a line of a sub-agent', before: aTurn, line: () => A.r('sub', { subId: 'sub1', rec: { type: 'text', text: 'a line' } }) },
  { name: 'the rules of permission', before: aTurn, line: () => A.r('permission_rules', { rules: [] }) },
  { name: 'the frames held are named', before: aTurn, line: () => A.r('queue_changed', { items: [] }) },
  { name: 'a message of a peer is answered', before: aTurn, line: () => A.r('peer_result', { ok: true, id: 'p-made-up' }) },
  { name: 'a message of a peer, in its wrapper\'s record', before: aTurn, line: () => A.r('user', { msgId: 'f-made-up', content: [{ type: 'text', text: 'a made-up word' }], peer: { name: 'A made-up name', body: null, kind: 'peer' } }) },
  { name: 'an edit of the frames held is answered', before: aTurn, line: () => A.r('queue_op_result', { op: 'remove', id: 'q-made-up', ok: true, msg_id: 'm-made-up' }) },
  { name: 'its turn is over', before: aTurn, line: () => A.r('prompt_end', { promptId: 'p1', stopReason: 'end_turn' }) },
  { name: 'its turn was stopped', before: aTurn, line: () => A.r('prompt_end', { promptId: 'p1', stopReason: 'cancelled' }) },
  { name: 'the limit is met', before: aTurn, line: aWall },
  { name: 'the turn the limit ended is over', before: (c) => [...aTurn(c), aWall()], line: () => A.r('prompt_end', { promptId: 'p1', stopReason: 'error', error: { message: 'Individual quota reached. Resets in 90h39m34s.', status: 'ERROR' } }) },
];
const far = (rows) => rows.filter((r) => r.attached !== false);

const GROUPS = [
  { name: 'claude, a pool of three', hub: { backend: 'claude' }, rows: [...CLAUDE, ...WALLS, ...grown(some('an answer of the model', 'a result', 'its turn is over')),
    ...lost('another folder', some('a result under a goal', 'a handed message starts its turn')), ...lost('nowhere', some('a result under a goal', 'a handed message starts its turn'))] },
  { name: 'claude, one account', hub: { backend: 'claude', pooled: false }, rows: some('the conversation is attached to its stream', 'the program starts', 'its turn begins', 'an answer of the model', 'a result', 'the vendor states the limits', 'its turn is over', 'the five-hour limit is met', 'the limit said in words', 'the vendor refused the sign-in') },
  { name: 'claude on a paired machine, by the device\'s feed', hub: { backend: 'claude' }, conv: { host: FAR }, via: feed, rows: far(some('the program starts', 'its turn begins', 'its turn is over', 'an answer of the model', 'a tool is used', 'a result', 'a compaction ended', 'the vendor states the limits', 'the five-hour limit is met', 'the limit said in words', 'the vendor refused the sign-in')) },
  { name: 'codex, a pool of three', hub: { backend: 'codex' }, rows: [...CODEX, ...grown(CODEX.filter((r) => ['the vendor states the limits', 'its turn is over'].includes(r.name)))] },
  { name: 'codex, one account', hub: { backend: 'codex', pooled: false }, rows: CODEX.filter((r) => ['its turn begins', 'the vendor states the limits', 'its turn is over', 'the limit is met', 'the vendor states a full window'].includes(r.name)) },
  { name: 'antigravity, one account', hub: { backend: 'antigravity', pooled: false }, rows: ACP },
  { name: 'antigravity, a pool of three', hub: { backend: 'antigravity' }, rows: ACP.filter((r) => ['its turn begins', 'the turn\'s use is counted', 'its turn is over', 'the limit is met', 'the turn the limit ended is over'].includes(r.name)) },
];

console.log('① WHAT EACH RECORD ASKS OF A DISK ON THE LOOP');
/** the kind a record is, as the parsers tell them apart (test-reads-askers holds the kinds fed here against the parsers' own text) */
const kindOf = (l) => (l.type === 'system' ? `system ${l.subtype}` : l.type === 'acp' ? `acp ${l.kind}` : l.type === 'event_msg' || l.type === 'response_item' ? `${l.type} ${l.payload.type}` : l.type);
const { got } = await runRows({ part: 'records', groups: GROUPS, check: ok, kindOf });
{ const m = got.get('claude, a pool of three · the conversation is cleared, and another begins'); ok(!!m && m.stamps.includes('_letGoThreads') && m.run.calls === 0, 'and a clear is measured with the step it takes (the window lets the one before go in that line\'s own turn), which asks no disk on the loop', m && { stamps: m.stamps, run: m.run }); }

console.log('\n② THE JUDGE, THE WATCH AND THE WORLD: RED CONTROLS');
{
  let F = null;
  let plant = null;   // done once, where every record's road asks the conversation for its message store
  /** one record on a hub of its own: `p` planted in its road · `on` a read beside each call of that place · `grows` the files longer than the hub last saw them · `ledger` a cut copy's class for its usage ledger · `asks` its kept readings taken away */
  const row = async (p, { line = (c) => C.answer(c), on = null, grows = false, ledger = null, asks = false } = {}) => {
    const w = await makeHub({ backend: 'claude' }); if (ledger) Object.setPrototypeOf(w.E.usageHistory, ledger.prototype); F = path.join(w.dataDir, 'planted.json'); fs.writeFileSync(F, '{}');
    const c = await converse(w), store = c.s._normalizer; quietly(() => c.attach());
    Object.defineProperty(c.s, '_normalizer', { configurable: true, enumerable: true, get() { if (plant) { const f = plant; plant = null; f(); } return store; } });
    for (const l of midTurn(c)) quietly(() => say(c, l));
    if (asks) unkept(w);
    if (grows) grow(w);
    const l = line(c); plant = p; const ride = on ? beside(on, () => fs.readFileSync(F)) : null;
    const m = await measure(w, c.s, () => say(c, l)); const took = plant === null && (!ride || ride.times > 0); plant = null; beside(null); endHub(w); return { m, took };
  };
  await row(null);
  const base = rowOf((await row(null)).m), again = (await row(null)).m;
  ok(differs(again, base).length === 0, 'the same record on two hubs: the same line (the control\'s control)', differs(again, base));
  const words = async (p, o, was = base) => { const { m, took } = await row(p, o); return took ? differs(m, was).join(' · ') : 'the planted step was not taken'; };
  const red = (re, w, m) => ok(re.test(w), `RED: ${m}`, w);
  red(/reads data\/planted\.json ×1 in its run/, await words(() => fs.readFileSync(F)), 'a read put into the record\'s road is said by its file');
  red(/reads data\/planted\.json ×2/, await words(() => { fs.statSync(F); fs.readFileSync(F); }), '…twice, twice');
  red(/writes data\/planted\.json ×1/, await words(() => fs.writeFileSync(F, '[]')), 'a write is said as one');
  red(/reads a program run on the loop: true ×1/, await words(() => cp.execFileSync('true')), 'a program run on the loop is said by its name');
  const ran0 = path.join(scratchDir('record-reads-starts'), 'it-ran');
  red(/a door it had not: a program started: touch/, await words(() => { cp.spawn('touch', [ran0]); }), 'a program the record\'s road starts is said by its name');
  ok(!fs.existsSync(ran0), '…and is never run, as a terminal is not: it is thrown');
  red(/reads the checkout's data\/a-made-up-name\.json ×1/, await words(() => fs.existsSync(path.join(REPO, 'data', 'a-made-up-name.json'))), 'a question to the data folder a module finds from its own place in the tree');
  red(/reads the temp folder\/a-made-up-name\.json ×1/, await words(() => fs.existsSync(path.join(os.tmpdir(), 'a-made-up-name.json'))), 'a question to the machine\'s temp folder');
  red(/reads data\/planted\.json ×1 in its run/, await words(() => fs.realpathSync.native(F)), 'a path followed to its real place by the system\'s own call');
  red(/reads data ×2 in its run/, await words(() => { const d = fs.opendirSync(path.dirname(F)); d.readSync(); d.closeSync(); }), 'a folder opened, and its first entry read in step');
  red(/reads a watch set on data\/planted\.json ×1/, await words(() => fs.watch(F).close()), 'a watch set on a file: the system walks its path on the loop');
  red(/reads data\/planted\.json ×1 in what it left running/, await words(() => setImmediate(() => fs.readFileSync(F))), 'a read in what the record left running');
  const late = await words(() => setTimeout(() => fs.readFileSync(F), 2000));
  red(/reads data\/planted\.json ×1 in the timers it armed/, late, 'a read behind a timer of two seconds the record arms');
  red(/a timer it had not: a timer of 2 s, /, late, '…and the timer itself, by its length and who armed it');
  red(/a timer behind its timers it had not: a timer of 5 s, /, await words(() => setTimeout(() => setTimeout(() => { }, 5000), 2000)), 'a timer that one arms in its turn');
  // the files a hub that has run has: the usage ledger's months are looked at off the loop (row B-9a2a), and one asked for its size on it again is said by its file; a read where a member's past readings are asked
  const LOOK = '      was = this._lanes.standing(); caps = this._commitCaps;', onLoop = mutantCopies('record-reads', REPO).load('src/usage-history.js', anchored(fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf8'), LOOK, `      for (const fn of c.consumed.keys()) fs.statSync(path.join(this.dir, fn));\n${LOOK}`, 'months-on-the-loop'), 'months-on-the-loop').UsageHistory;
  const months = await words(null, { ledger: onLoop }); red(/reads data\/usage-history\/events-<this month>\.ndjson ×1/, months, 'the size of the usage ledger\'s newest month asked on the loop again, at an answer: said by its file'); red(/reads data\/usage-history\/events-<a month before>\.ndjson ×1/, months, '…and so is the month before');
  // B-f8f8: a member's past readings are kept by the hub, which writes them: no record asks their files. With what is kept taken away each is asked again, and a read beside that one is counted
  const result = { line: (c) => C.result(c), grows: true, asks: true }, before = rowOf((await row(null, result)).m), anchorsOf = (r) => JSON.stringify(r).split('data/usage-anchors/anchors-').length - 1;
  { const now = anchorsOf(rowOf((await row(null, { ...result, asks: false })).m)); ok(now === 0 && anchorsOf(before) > 0, `no file of a member's past readings is asked at a result, their files rewritten since; RED: what is kept taken away, they are (${anchorsOf(before)} places)`, { now, before }); }
  red(/reads data\/planted\.json ×[1-9]/, await words(null, { ...result, on: (name, place) => /^data\/usage-anchors\/anchors-/.test(place) }, before), 'a read put where a member\'s past readings are asked, at a result');
  // the world learns: each member's own readings gave a rate, by the hub's own fold and not by the file it stood up with — in every hub, one account or a pool, the
  // engine's to decide or not: its ledger is in memory and each member was judged before its first row, once its past readings were home (makeHub)
  const taught = {}; for (const [k, hub] of new Map(GROUPS.map((g) => [`${g.hub.backend}, ${g.hub.pooled === false ? 'one account' : 'a pool'}`, g.hub]))) { const h = await makeHub(hub), all = JSON.parse(fs.readFileSync(path.join(h.dataDir, 'usage-anchors/rates.json'), 'utf8')); taught[k] = h.past.keys.map((k) => { const r = all[k] || {}, five = (r.buckets || {}).fiveHour || {}; return r.computedAt >= h.past.now && five.rate > 0 ? five.nPairs : 0; }); endHub(h); }
  ok(Object.keys(taught).length > 4 && Object.values(taught).every((x) => x.length === 3 && x.every((n) => n >= 5)), `the hub of every group (${Object.keys(taught).length} kinds) has learned what each member's five-hour window costs from the readings it kept: how many pairs of them taught it`, taught);
  // the world: a name it has not, two timers of one name
  // …the first through the rows' own road and judge: a wiring that asks for one name more, and swallows the refusal
  const said = [], more = { name: 'a wiring asks for a store of a later unit', before: () => [], step: (c) => c.w.ev('() => { try { return aStoreOfALaterUnit; } catch { return null; } }')() };
  await quiet(() => runRows({ part: 'a red control', groups: [{ name: 'a red control', hub: { backend: 'claude' }, rows: [more] }], check: (good, words, detail) => { if (!good) said.push([words, String(detail)]); } }));
  const lone = said.filter(([x]) => x.startsWith('every name the hub\'s wiring asked for is in this world'));
  ok(lone.length === 1 && lone[0][1] === 'aStoreOfALaterUnit', 'RED: a name of the hub\'s wiring that the world has not is swallowed by the wiring\'s own catch, and the rows say it by name', said);
  const w = await makeHub({ backend: 'claude' }), LOOP = w.ev("require('./src/server/loop-blame.js').SYNC_FNS");
  ok(LOOP.length > 40 && LOOP.every((k) => WATCHED.has(k)), `every call of the hub's own list of what can hold its loop (${LOOP.length} of them) is watched here`, LOOP.filter((k) => !WATCHED.has(k)));
  const ran = [], two = 'a beat of 45 s, (the world)'; setInterval(() => ran.push('the first'), 45000); setInterval(() => ran.push('the second'), 45000);
  const here = standing().filter((x) => x.startsWith(two)); comes(`${two} (2)`); endHub(w);
  ok(here.join() === `${two},${two} (2)` && ran.join() === 'the second', 'two beats of one length and one place are two rows, and the second comes by its own name', { here, ran });
  const one = { run: { calls: 2, reads: { a: 1, b: 1 }, writes: {} }, after: { calls: 0, reads: {}, writes: {} }, later: { calls: 0, reads: {}, writes: {} }, doors: ['x'], owes: ['t'], then: [], stamps: [], threw: null, watchFailed: null }, was = rowOf(one);
  ok(differs(one, was).length === 0 && differs({ ...one, stamps: ['a field'] }, was).length === 0, 'a step measured as the table has it: nothing is said (a field it left on the conversation is told, never judged)');
  ok(differs({ ...one, doors: ['x', 'y'] }, was).join() === 'a door it had not: y' && differs({ ...one, threw: 'no' }, was).length === 1 && differs({ ...one, watchFailed: 'no' }, was).length === 1 && differs(one, undefined).length === 1, 'RED: a new door, a step that throws, a watch that failed, a row the table has not');
  ok(differs({ ...one, after: { calls: 1, reads: { a: 1 }, writes: {} } }, was).length === 2, 'RED: a read more in what it left running is a rise there, whatever its run asks');
  const fell = differs({ ...one, run: { calls: 1, reads: { a: 1 }, writes: {} } }, was);
  ok(fell.length === 2 && fell.every((x) => x.startsWith('fell, the table stands higher: ')) && differs({ ...one, doors: [] }, was).length === 1 && differs({ ...one, owes: [] }, was).length === 1, 'RED: a file no longer asked, a door no longer taken, a timer no longer armed: the table stands higher than the run until its line is pasted', fell);
}
{ // the checkout's own data/remote-jsonl: an empty one, as a suite of this tree leaves it, changes no number; one that holds something is named, with what to do
  const d = path.join(scratchDir('record-reads-left'), 'remote-jsonl'), none = foundIn(d); fs.mkdirSync(d); const empty = foundIn(d); fs.mkdirSync(path.join(d, 'a-made-up-machine')); const holds = foundIn(d);
  ok(none === null && empty === null && /holds a-made-up-machine: .* Take it away/.test(holds || ''), 'a folder of transcripts that is not there or is empty stops no hub of this world; RED: one that holds something does, by name', { none, empty, holds });
}
{ // a fault of the suite's own top level (three steps that were not over): its last line is never reached, and the process must end red all the same
  const f = path.join(scratchDir('record-reads-ends'), 'a-suite.mjs'), rows = pathToFileURL(path.join(REPO, 'scripts/lib/record-reads-rows.mjs')).href;
  const ends = (hear) => { fs.writeFileSync(f, `import { hearAll } from '${rows}';\n${hear}\nawait Promise.reject(new Error('made up'));\nprocess.exit(0);\n`); const r = cp.spawnSync(process.execPath, [f], { timeout: 60000, encoding: 'utf8' }); return r.status; };
  const now = ends('hearAll(() => { });'), was = ends("for (const ev of ['unhandledRejection', 'uncaughtException']) process.on(ev, () => { });");
  ok(now === 1 && was === 0, 'a suite that ends by a fault of its own top level ends red; RED: heard and nothing more, it ends as a green one does', { now, was });
}
{
  const t = tableOf('records'), sum = (k) => Object.values(t).reduce((s, r) => s + ((r[k] || {}).calls || 0), 0), silent = Object.entries(t).filter(([, r]) => !(r.run || {}).calls && !(r.after || {}).calls && !(r.later || {}).calls).length;
  console.log(`\n    the table: ${Object.keys(t).length} records, ${silent} of them ask no disk on the loop; ${sum('run')} calls in their runs, ${sum('after')} in what they left running, ${sum('later')} in the timers they armed (${got.size} measured now)`);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
