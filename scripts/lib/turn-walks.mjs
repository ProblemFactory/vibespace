// THE WAYS A TURN MAY GO WHEN ITS HUB, ITS PROGRAM, ITS LINK OR THE PERSON COMES BETWEEN (row B-5418), one scene for the four programs: made-up, and read by every suite that has to know what becomes of a turn
// (scripts/test-turn-log.mjs ⑨: which turn was left open; the table of what each program does now). PURE: this module hands out the lines and the steps, whoever reads them brings the readers and the hub.
//
// WHERE THE LINES COME FROM. Their names, their order and their fields are those that the real wrappers (data/bin/) write over the stand-in programs of this repository. The words, the ids and the hours are made up.
//   Claude        the fields as in the recorded runs (scripts/fixtures/claude-cli/2.1.358-own-turns-run.json, 2.1.358-prompt-interrupt.json): names recorded, scene made up
//   Codex         MADE BY ITS FORM: its conversation files were recorded, the stream between its wrapper and the hub never was
//   OpenCode      MADE BY ITS FORM: nothing of it was ever recorded
//   Antigravity   MADE BY ITS WRAPPER'S FORM: the program's own stream was recorded (scripts/fixtures/antigravity-stream-1.5.25-subagents.ndjson), what its wrapper makes of it was not
// That no line has a field or a kind the product does not know is asked of the product's own judge (src/record-shape.js) by test-turn-log ⑨.
//
// `walk(program, way, hand)` plays a way: `hand` is the reader's half, one function for each act (ACTS), and after each step `hand.looks(is, name)` with what is TRUE then, by the scene:
//   works     its turn runs · `step`: and a command of it with it · `said`: and it has said something on the way
//   rests     its turn is over · gone: its program does not run any more · unknown: nobody can say, its machine has not answered yet
export const ACTS = Object.freeze({
  reads: 'the hub reads `records` of the program\'s stream',
  hubGoes: 'the hub goes; `stopped`: in order, else killed',
  hubIsBack: 'another hub stands over the same folder and looks for the conversation: `program` is works · rests · gone · unasked (its machine does not answer) · unsaid (it is there, and neither it nor its wrapper has said yet whether a turn runs), `missed` what the program wrote meanwhile',
  programGoes: 'the program ends by itself, and the hub sees it',
  linkBreaks: 'the bridge to the program breaks, the program lives on',
  linkIsBack: '…and is there again; `missed`: what it wrote meanwhile',
  presses: 'the person presses Stop (the program\'s own lines of it come behind, by `reads`)',
  closes: 'the person ends the conversation',
});

const stream = (clock) => { const iso = () => new Date(clock.now()).toISOString(); return { iso, next: (ms = 1000) => clock.tick(ms) }; };
/** one program's conversation number `n`: its id, and the lines of each thing it may do. `clock` { now(), tick(ms) }. `sent`: { id, words } of the person's last message, as the page's door had it (a hub's own list has the
 *  words of a Claude chat from there: its stream does not say them) */
export const PROGRAMS = Object.freeze({
  Claude: (n, clock) => {
    const { iso, next } = stream(clock), sid = `cccccccc-bbbb-4ccc-8ddd-${String(n).padStart(12, '0')}`; let k = 0, msg = null, call = null; const u = () => `cccccccc-${String(++k).padStart(4, '0')}-4ccc-8ddd-${String(n).padStart(12, '0')}`;
    const own = (r) => { next(); return { ...r, uuid: u(), session_id: sid }; }, state = (s) => own({ type: 'system', subtype: 'session_state_changed', state: s }), life = (s) => own({ type: 'command_lifecycle', command_uuid: msg, state: s });
    const over = (more) => own({ type: 'result', is_error: false, num_turns: 1, duration_ms: 1, duration_api_ms: 1, total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, permission_denials: [], ...more });
    return { name: 'Claude', backend: 'claude', sid, sent: null,
      begins(words) { msg = u(); this.sent = { id: `m${n}-${k}`, words }; return [{ type: 'frame_stamp', msg_id: this.sent.id, cli_uuid: msg }, life('queued'), state('running'), life('started'), own({ type: 'system', subtype: 'init', cwd: '/w/vsproj', tools: ['Bash'], model: 'claude-sonnet-4-5', permissionMode: 'default', claude_code_version: '2.1.358', user_message_uuids: [msg] })]; },
      says: (words) => [{ ...own({ type: 'assistant', parent_tool_use_id: null, message: { id: `msg_${n}_${++k}`, role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: words }] } }), timestamp: iso() }],
      step: () => { call = `toolu_${n}_${++k}`; return [{ ...own({ type: 'assistant', parent_tool_use_id: null, message: { id: `msg_${n}_${++k}`, role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: call, name: 'Bash', input: { command: 'ls' } }] } }), timestamp: iso() }]; },
      stepEnds: () => [{ ...own({ type: 'user', parent_tool_use_id: null, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: call, content: 'quay' }] } }), timestamp: iso() }],
      ends: () => [over({ subtype: 'success', result: 'done', stop_reason: 'end_turn', terminal_reason: 'completed' }), life('completed'), state('idle')],
      stops: () => [{ type: 'control_response', response: { subtype: 'success', request_id: `r${n}`, response: { still_queued: [] } } }, { ...own({ type: 'user', parent_tool_use_id: null, message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user]' }] } }), timestamp: iso() }, over({ subtype: 'error_during_execution', is_error: true, num_turns: 0, stop_reason: null, terminal_reason: 'aborted_streaming', errors: [] }), life('cancelled'), state('idle')] };
  },
  Codex: (n, clock) => {
    const { iso, next } = stream(clock), sid = `01a072a3-0d70-78c3-9a90-${String(n).padStart(12, '0')}`; let k = 0, turn = null, call = null;
    const rec = (type, payload) => { next(); return { timestamp: iso(), type, payload }; }, ev = (payload) => rec('event_msg', payload), item = (payload) => rec('response_item', payload);
    return { name: 'Codex', backend: 'codex', sid, sent: null,
      begins(words) { turn = `t${n}-${++k}`; const id = `m${n}-${k}`; this.sent = { id, words }; return [item({ type: 'message', role: 'user', content: [{ type: 'input_text', text: words }], webui_msg_id: id }), ev({ type: 'task_started', turn_id: turn, model_context_window: 0 }), ev({ type: 'user_turn', msg_id: id, turn_id: turn, began: true })]; },
      says: (words) => [item({ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: words }] })],
      step: () => { call = `call_${n}_${++k}`; return [item({ type: 'function_call', name: 'exec_command', arguments: '{"cmd":"ls"}', call_id: call })]; }, stepEnds: () => [item({ type: 'function_call_output', call_id: call, output: 'quay' })],
      ends: () => [ev({ type: 'task_complete', turn_id: turn, last_agent_message: '' })], stops: () => [ev({ type: 'turn_aborted', turn_id: turn })] };
  },
  OpenCode: (n, clock) => overProtocol('OpenCode', 'opencode', `ses_${n}`, (id) => ({ begunBy: id }), n, clock),
  Antigravity: (n, clock) => overProtocol('Antigravity', 'antigravity', `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`, (id) => ({ queueId: null, msgId: id }), n, clock),
});
/** the two whose wrappers write the same lines; `names`: how a prompt's start says which message it is */
function overProtocol(name, backend, sid, names, n, clock) {
  const { iso, next } = stream(clock); let k = 0, prompt = null, call = null; const rec = (o) => { next(); return { ts: iso(), type: 'acp', ...o }; }, up = (update) => rec({ kind: 'update', update });
  return { name, backend, sid, sent: null,
    begins(words) { const id = `m${n}-${++k}`; prompt = `p${k}-${n}`; this.sent = { id, words }; return [rec({ kind: 'user', msgId: id, content: [{ type: 'text', text: words }], peer: null }), rec({ kind: 'prompt_start', promptId: prompt, blocks: 1, ...names(id) })]; },
    says: (words) => [up({ sessionUpdate: 'agent_message_chunk', messageId: `a${n}-${++k}`, content: { type: 'text', text: words } })],
    step: () => { call = `tc${n}-${++k}`; return [up({ sessionUpdate: 'tool_call', toolCallId: call, title: 'ls', kind: 'execute', status: 'pending', rawInput: { command: 'ls' } })]; },
    stepEnds: () => [up({ sessionUpdate: 'tool_call_update', toolCallId: call, status: 'completed', content: [{ type: 'content', content: { type: 'text', text: 'quay' } }] })],
    ends: () => [rec({ kind: 'prompt_end', promptId: prompt, stopReason: 'end_turn', error: null })], stops: () => [rec({ kind: 'prompt_end', promptId: prompt, stopReason: 'cancelled', error: null })] };
}

/** THE WAYS. A step: [what is true behind it, its name, (p) => [act, what goes with it]]; `left`: the turn was left open, its program went in the middle of it. The first two steps of each are the same: the person asks, and it begins to work */
const BEGUN = [['works', 'asked, and its turn began', (p) => ['reads', { records: p.begins('look at the quay') }]], ['said', 'it says what it will do', (p) => ['reads', { records: p.says('I look.') }]], ['step', 'a command of it runs', (p) => ['reads', { records: p.step() }]]];
const ON = ['works', 'its command is through', (p) => ['reads', { records: p.stepEnds() }]], DONE = ['rests', 'it says the rest, and its turn ends', (p) => ['reads', { records: [...p.says('It is dry.'), ...p.ends()] }]];
const gone = (name, stopped = false) => ['unknown', name, () => ['hubGoes', { stopped }]], back = (is, name, program, missed = () => []) => [is, name, (p) => ['hubIsBack', { program, missed: missed(p) }]];
export const WAYS = Object.freeze([
  // the hub starts again while it works
  { id: 'hub-killed-works-on', name: 'the hub is killed, its program works on and ends its turn', left: false, steps: [...BEGUN, gone('the hub is killed'), back('step', 'another hub finds it at work', 'works'), ON, DONE, gone('…and is killed once more'), back('rests', 'the next one finds it at rest', 'rests')] },
  // …and nobody can say at the next start whether it works: no turn of it is over by that
  { id: 'hub-killed-unsaid', name: 'the hub is killed, and at the next start nobody says whether its turn runs; it works on and ends it', left: false, steps: [...BEGUN, gone('the hub is killed'), back('unknown', 'another hub finds it, and nobody says whether it works', 'unsaid'), ON, DONE, gone('…and is killed once more'), back('rests', 'the next one finds it at rest', 'rests')] },
  { id: 'hub-killed-unsaid-then-killed', name: 'the same, and its program is killed before anybody has said it', left: false, steps: [...BEGUN, gone('the hub is killed'), back('unknown', 'another hub finds it, and nobody says whether it works', 'unsaid'), ['gone', 'its program is killed', () => ['programGoes', {}]]] },
  // …and its turn ends just then
  { id: 'hub-stopped-ends-meanwhile', name: 'the hub is stopped, and its turn ends before another one stands', left: false, steps: [...BEGUN, gone('the hub is stopped', true), back('rests', 'another hub finds it at rest', 'rests', (p) => [...p.stepEnds(), ...p.says('It is dry.'), ...p.ends()])] },
  { id: 'over-then-both-go', name: 'its turn is over, then the hub and the program go', left: false, steps: [...BEGUN, ON, DONE, gone('the hub is killed'), back('gone', 'another hub finds no program', 'gone')] },
  // its program is killed
  { id: 'program-killed', name: 'its program is killed in the middle of its turn', left: true, steps: [...BEGUN, ['gone', 'its program is killed', () => ['programGoes', {}]]] },
  { id: 'both-go', name: 'the hub goes, and its program with it (the computer starts again)', left: true, steps: [...BEGUN, gone('the hub is killed'), back('gone', 'another hub finds no program', 'gone')] },
  // its link breaks and is there again
  { id: 'link-back', name: 'its link breaks and is there again, and its turn ends', left: false, steps: [...BEGUN, ['unknown', 'its link breaks', () => ['linkBreaks', {}]], ['works', 'it is there again', (p) => ['linkIsBack', { missed: p.stepEnds() }]], DONE, ['gone', 'its program ends, at rest', () => ['programGoes', {}]]] },
  { id: 'link-back-then-killed', name: 'its link breaks and is there again, then its program is killed', left: true, steps: [...BEGUN, ['unknown', 'its link breaks', () => ['linkBreaks', {}]], ['works', 'it is there again', (p) => ['linkIsBack', { missed: p.stepEnds() }]], ['gone', 'its program is killed', () => ['programGoes', {}]]] },
  // the person
  { id: 'person-stops', name: 'the person stops it, and its program goes later', left: false, steps: [...BEGUN, ['works', 'Stop is pressed', () => ['presses', {}]], ['rests', 'its program says that it stopped', (p) => ['reads', { records: p.stops() }]], ['gone', 'its program ends, at rest', () => ['programGoes', {}]]] },
  { id: 'person-closes', name: 'the person closes the conversation in the middle of its turn', left: false, steps: [...BEGUN, ['gone', 'it is closed', () => ['closes', {}]]] },
  // nobody can say
  { id: 'machine-away', name: 'the hub goes, its machine does not answer, and at the start behind that its program is gone', left: false, steps: [...BEGUN, gone('the hub is killed'), back('unknown', 'its machine does not answer', 'unasked'), gone('the hub is killed once more'), back('gone', 'its machine answers: no program', 'gone')] },
]);
/** plays one way of one program → what `hand.looks` gave at each step, by the steps' names */
export async function walk(program, way, hand) {
  const seen = []; for (const [is, name, act] of way.steps) { const [what, more] = act(program); if (typeof hand[what] !== 'function') throw new Error(`turn-walks: nobody plays «${what}» (${ACTS[what]})`); await hand[what](more, { is, name }); if (hand.looks) seen.push([name, is, await hand.looks(is, name)]); }
  return seen;
}
/** every line that a way holds, in its order (for whoever asks their form) */
export const linesOf = (program, way) => way.steps.flatMap(([, , act]) => { const [, more] = act(program); return [...(more.records || []), ...(more.missed || [])]; });
