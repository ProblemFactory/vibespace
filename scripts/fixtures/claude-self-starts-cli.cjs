'use strict';
// A CLAUDE THAT BEGINS TURNS BY ITSELF: a stand-in program (no network, no real CLI) for what a hold is about: a timer, a loop, a schedule, a helper's end, another agent's message in its own inbox, and a goal that keeps one
// turn going. It says each line on a stdin line, never on a clock: a turn that it begins by itself stands behind its first line until it reads `{"type":"own_word","word":"go"}` (nothing stopped it: its request leaves) or an
// interrupt (cut: no request). What the wrapper writes at that first line stands in the pipe before the scene's own word, so the order is the pipe's.
// WHERE EACH RULE IS FROM. [R] recorded from the real program (scripts/fixtures/claude-cli) · [D] the program's own words: the fields its bundle declares (src/record-shape.js), or what the description of its tool says · [I] inferred, no recording:
//   [R] 2.1.332  a background command ends: task_updated, task_notification, background_tasks_changed, running, init (it names nothing)
//   [R] 2.1.358  while a HELPER (an agent of its own) works, the program says no idle behind its turn's result; the turn on that helper's end has no state word before it: the helper's last line, then the three above, then init
//   [R] 2.1.358  a TYPED message whose turn is cut BEHIND its first word stands in the conversation, and the next request holds it; cut before that word it is lost. How that cut reads: the interrupt's answer, «[Request interrupted by user]», a result, idle
//   [R] 2.1.358  the same of a helper's notice and of a timer's words, cut at the turn's first line: the next request holds them; the timer does not fire again, and no loop goes on by itself
//   [I]          the same of another agent's message: no recording has its turn cut there
//   [R] 2.1.358  two messages of other agents that waited in its inbox for a turn's end: `started` of each, one init that names nothing, one turn for both, and no idle before it
//   [R] 2.1.308  a command is never taken into a running turn: it runs once that is over; so does what is typed with no step left, also after an interrupt
//   [R] 2.1.358  a timer's turn: command_lifecycle `started` with `wakeup_source` (loop_wakeup / schedule_wakeup), and `scheduled_for` beside the first
//   [D] its tools a one-shot fires once and is gone; a schedule fires at each time; both only while no turn runs, both live in the process alone; a loop goes on only if its own turn asks for the next wake
//   [R] 2.1.358  …and its init names nothing
//   [R] 2.1.358  a goal: set, it says so in a record of its own (no model's) and begins a turn; at each end that it refuses the program says «Stop hook feedback:» and `[the goal]: why` within the SAME turn (`goal_not_met`) and asks the model again: no
//                result, no idle, no init. An interrupt there ends the turn as a SUCCESS with `aborted_streaming`, and leaves the goal set. `/goal clear` waits for a turn's end, then runs as a turn with no request and says what it cleared
//   [R] 2.1.358  a Stop hook of the person's own: the same words without the bracket, and no `goal_not_met`
// A typed text sets things: SET-ONCE[words] SET-LOOP[words] SET-CRON[words] SET-HELPER[name] (a background command) SET-AGENT[name] (a helper); HOLD- runs until the word `end`; HOOK- a Stop hook of the person's own sends that turn on, once. Words: go · end · fire:<words> · helper:<name> · agent:<name> · post:<text> · met · goal:<words> (one that it has from before).
// OWN_DIR: stdin.jsonl (each line read) · requests.jsonl (each request that reached the model: what it carried that no answer had seen). OWN_OLD=1: a program that names neither a goal's refusal nor a hook's by a field. OWN_LATE=1: the request of a turn of its own leaves right behind its first line.
const fs = require('fs'), path = require('path');
const DIR = process.env.OWN_DIR, LATE = process.env.OWN_LATE === '1', OLD = process.env.OWN_OLD === '1', SID = '00000000-0000-4000-8000-0000000f0001';
const note = (f, o) => fs.appendFileSync(path.join(DIR, f), JSON.stringify(o) + '\n');
let n = 0; const uuid = () => `own0000-${String(++n).padStart(4, '0')}`;
const out = (o) => process.stdout.write(JSON.stringify({ ...o, uuid: uuid(), session_id: SID }) + '\n');
const textOf = (f) => { const c = f.message && f.message.content; return typeof c === 'string' ? c : (Array.isArray(c) ? c.filter((b) => b && b.type === 'text').map((b) => b.text).join('\n') : ''); };
const said = (text) => out({ type: 'assistant', parent_tool_use_id: null, message: { id: 'msg_' + (++n), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text }] } });
const meta = (text, more = {}) => out({ type: 'user', isSynthetic: true, parent_tool_use_id: null, message: { role: 'user', content: [{ type: 'text', text }] }, ...(OLD ? {} : { ...more, hook_feedback: { event: 'Stop', text_at: 20 } }) });
/** what a command says of itself: no model's words */
const local = (text) => out({ type: 'assistant', parent_tool_use_id: null, local_command_source: `<local-command-stdout>${text}</local-command-stdout>`, message: { id: 'msg_' + (++n), role: 'assistant', model: '<synthetic>', stop_reason: 'end_turn', content: [{ type: 'text', text }] } });
let state = 'idle', turn = null, goal = null, requests = 0, agents = 0;
let unseen = [];           // what stands in the conversation and no answered request carried yet
const timers = [], waits = [], inbox = [];
const setState = (s) => { if (s === state) return; state = s; out({ type: 'system', subtype: 'session_state_changed', state: s }); };
const life = (id, st, more = {}) => { if (id) out({ type: 'command_lifecycle', command_uuid: id, state: st, ...more }); };

/** a turn: `why` for the log, `texts` for the conversation, `ids` the stamps, `named` whether its first word names them, `own` whether the program began it by itself */
function begin({ why, texts, ids = [], named = false, own = false, started = {}, command = false }) {
  turn = { why, ids, own, text: texts.join('\n'), waiting: null, billed: 0 };
  setState('running');
  for (const id of ids) life(id, 'started', started);
  unseen.push(...(command ? [] : texts));
  out({ type: 'system', subtype: 'init', cwd: process.cwd(), tools: ['Bash', 'CronCreate', 'ScheduleWakeup'], model: 'claude-sonnet-4-5', permissionMode: 'default', claude_code_version: '2.1.358', ...(named && ids.length ? { user_message_uuids: ids } : {}) });
  if (command) { runCommand(texts[0]); return; }
  if (why === 'goal set') local('Goal set: ' + goal.words);
  if (own && !LATE) { turn.waiting = 'go'; return; }
  ask();
}
/** a request reaches the model, and is answered; or it stays open (LATE: until it is cut, or told to go on) */
function ask() {
  requests++; turn.billed += 10;
  note('requests.jsonl', { n: requests, why: turn.why, carries: unseen.slice() });
  if (LATE && turn.own && turn.waiting !== 'late') { turn.waiting = 'late'; return; }
  answer();
}
function tool(name, input, result, more = {}) {
  const id = 'toolu_own_' + (++n);
  out({ type: 'assistant', parent_tool_use_id: null, message: { id: 'msg_' + (++n), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id, name, input }] } });
  if (more.before) more.before(id);
  out({ type: 'user', parent_tool_use_id: null, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: result, is_error: false }] }, ...(more.toolUseResult ? { tool_use_result: more.toolUseResult } : {}) });
}
function wake(words) { const at = 1900000000000 + timers.length * 60000; timers.push({ words, how: 'loop', at }); tool('ScheduleWakeup', { delaySeconds: 1200, prompt: words, reason: 'the next look' }, 'Next wakeup scheduled.', { toolUseResult: { scheduledFor: at } }); }
function answer() {
  unseen = [];
  const t = turn.text;
  for (const [, how, words] of t.matchAll(/SET-(ONCE|LOOP|CRON|HELPER|AGENT)\[([^\]]*)\]/g)) {
    if (how === 'LOOP') wake(words);
    else if (how === 'HELPER') tool('Bash', { command: 'wait', description: words, run_in_background: true }, 'Command running in background.', { before: (id) => { out({ type: 'system', subtype: 'background_tasks_changed', tasks: [{ task_id: 'h-' + words, task_type: 'local_bash', description: words }] }); out({ type: 'system', subtype: 'task_started', task_id: 'h-' + words, tool_use_id: id, description: words, is_backgrounded: true, task_type: 'local_bash' }); } });
    else if (how === 'AGENT') { agents++; tool('Agent', { description: words, prompt: words, run_in_background: true }, 'Async agent launched.', { before: (id) => { out({ type: 'system', subtype: 'background_tasks_changed', tasks: [{ task_id: 'a-' + words, task_type: 'local_agent', description: words }] }); out({ type: 'system', subtype: 'task_started', task_id: 'a-' + words, tool_use_id: id, description: words, is_backgrounded: true, task_type: 'local_agent' }); } }); }
    else { const id = 'cron' + (timers.length + 1); timers.push({ id, words, how: how === 'CRON' ? 'cron' : 'once' }); tool('CronCreate', { cron: '7 * * * *', prompt: words, recurring: how === 'CRON' }, `Scheduled ${id}.`, { toolUseResult: { id, recurring: how === 'CRON' } }); }
  }
  if (turn.loop) wake(turn.loop);   // [D] a loop goes on because its own turn asks for the next wake
  said('answered: ' + t.slice(0, 80));
  if (/HOLD-/.test(t)) { turn.waiting = 'end'; return; }
  atStop();
}
/** where a turn would end: a goal that is not met keeps it going */
function atStop() {
  if (/HOOK-/.test(turn.text) && !turn.hooked) { turn.hooked = true; const words = 'Stop hook feedback:\n' + (OLD ? '[npm run lint]: ' : '') + 'one file is not clean'; unseen.push(words); meta(words); ask(); return; }
  if (goal && !goal.met) {
    const words = 'Stop hook feedback:\n[' + goal.words + ']: not met yet';
    unseen.push(words); meta(words, { goal_not_met: true }); turn.waiting = 'goal'; turn.text = 'the goal'; return;
  }
  if (goal && goal.met) goal = null;
  over('success');
}
function over(subtype, terminal = 'completed', more = {}) {
  const t = turn; turn = null;
  out({ type: 'result', subtype, is_error: subtype !== 'success', ...(subtype === 'success' ? { result: 'done' } : {}), num_turns: 1, duration_ms: 1, total_cost_usd: 0, terminal_reason: terminal, usage: { input_tokens: t.billed, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, ...more });
  for (const id of t.ids) life(id, terminal !== 'aborted_streaming' ? 'completed' : 'cancelled');
  if (waits.length) { const f = waits.shift(), text = textOf(f), command = /^\s*\/goal clear/.test(text); typed(f, text, command); return; }
  if (inbox.length) { const all = inbox.splice(0); begin({ why: 'inbox', texts: [all.join('\n')], ids: all.map((_, i) => `post-${++n}-${i}`), own: true }); return; }
  if (!agents) setState('idle');
}
function runCommand() { const says = goal ? 'Goal cleared: ' + goal.words : 'No goal set'; goal = null; local(says); over('success', undefined, { num_turns: 0, terminal_reason: undefined, local_command: 'goal', result: says }); }
function typed(f, text, command = /^\s*\/goal clear/.test(text)) {
  const ids = typeof f.uuid === 'string' ? [f.uuid] : [];
  const g = /^\s*\/goal (.+)$/s.exec(text);
  if (g && !command) goal = { words: g[1], met: false };
  begin({ why: command ? 'goal clear' : g ? 'goal set' : 'typed', texts: [g && !command ? 'A session-scoped Stop hook is now active: ' + g[1] : text], ids, named: true, command });
}
function interrupt(o) {
  out({ type: 'control_response', response: { subtype: 'success', request_id: o.request_id, response: { still_queued: waits.map((f) => f.uuid).filter(Boolean) } } });
  if (!turn) return;
  out({ type: 'user', parent_tool_use_id: null, message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } });
  if (turn.waiting === 'goal') over('success', 'aborted_streaming', { result: '' }); else over('error_during_execution', 'aborted_streaming');
}
function word(w) {
  const [k, ...rest] = w.split(':'), v = rest.join(':');
  if (k === 'go' && turn && (turn.waiting === 'go' || turn.waiting === 'goal' || turn.waiting === 'late')) { const late = turn.waiting === 'late'; turn.waiting = null; if (late) answer(); else ask(); }
  else if (k === 'end' && turn && turn.waiting === 'end') { turn.waiting = null; atStop(); }
  else if (k === 'goal') goal = { words: v, met: false };
  else if (k === 'met' && goal) { goal.met = true; if (turn && turn.waiting === 'goal') { turn.waiting = null; goal = null; over('success'); } }
  else if (k === 'post') { if (turn) inbox.push(v); else begin({ why: 'inbox', texts: [v], ids: [`post-${++n}`], own: true }); }
  else if (k === 'fire') {
    const i = timers.findIndex((t) => t.words === v);
    if (i < 0 || turn) { note('requests.jsonl', { nothing: i < 0 ? 'no such timer any more' : 'a turn runs', word: w }); return; }
    const t = timers[i]; if (t.how !== 'cron') timers.splice(i, 1);
    begin({ why: 'timer ' + t.how, texts: [v], ids: [`wake-${++n}`], own: true, started: t.how === 'loop' ? { wakeup_source: 'loop_wakeup', scheduled_for: t.at } : { wakeup_source: 'schedule_wakeup' } });
    if (turn && t.how === 'loop') turn.loop = v;
  } else if (k === 'helper' || k === 'agent') {
    const id = `${k[0]}-${v}`;
    if (k === 'agent') { agents--; out({ type: 'assistant', parent_tool_use_id: 'toolu_own_agent', agent_id: id, message: { id: 'msg_' + (++n), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: 'found it' }] } }); }
    out({ type: 'system', subtype: 'task_updated', task_id: id, patch: { status: 'completed' } });
    out({ type: 'system', subtype: 'task_notification', task_id: id, status: 'completed', summary: `"${v}" completed` });
    out({ type: 'system', subtype: 'background_tasks_changed', tasks: [] });
    begin({ why: 'helper', texts: [`<task-notification>${v} completed</task-notification>`], own: true });
  }
}
note('start.jsonl', { hold: 'VIBESPACE_HOLD' in process.env });   // what a wrapper is told at its start is not the program's to read
let b = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  b += d; let i;
  while ((i = b.indexOf('\n')) >= 0) {
    const l = b.slice(0, i); b = b.slice(i + 1); if (!l.trim()) continue;
    let o; try { o = JSON.parse(l); } catch { note('stdin.jsonl', { unread: l.length }); continue; }
    note('stdin.jsonl', o);
    if (o.type === 'own_word') word(String(o.word));
    else if (o.type === 'control_request' && o.request && o.request.subtype === 'interrupt') interrupt(o);
    else if (o.type === 'user') { life(o.uuid, 'queued'); if (turn) waits.push(o); else typed(o, textOf(o)); }
  }
});
process.stdin.on('end', () => process.exit(0));
