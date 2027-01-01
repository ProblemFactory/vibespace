// agy-talk.mjs — a made-up conversation with Antigravity, as its wrapper writes it (data/bin/agy-wrapper.js: the same kinds, in the same order, with the same fields), each line with its number: `turns` turns, drawn by a seed. What is its own and no ACP agent's:
// a card's key is a step of its store (`<conversation>:<step>`); a message that was handed over (`written`) and the step it became (`seen`); a tool that was left out for want of a yes, pressed turns later; a question of its own; helpers, with their steps and a card that is
// written again hours later; a step in error; what a turn has used, a line BEHIND its end; a model that is picked between two turns. One world for the suites of the record (test-agy-record).
import { createRequire } from 'node:module';
const AS = createRequire(import.meta.url)('../../src/agy-store.js');
const dice = (seed) => { let x = seed >>> 0; return (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); }; };
export const CONV = '11111111-2222-4333-8444-555555555555', subOf = (k) => `99999999-0000-4000-8000-${String(k).padStart(12, '0')}`;
/** `run`: the wrapper's own name in its numbers · `from`: the step its store stands at (a wrapper that begins on a conversation that is there) · `home`: whose store */
export function agyTalk(seed, turns, { run = 'agyrun01', from = 0, conv = CONV, home = '/home/nobody', at = Date.UTC(2027, 0, 1), cwd = '/w' } = {}) {
  const d = dice(seed), out = []; let clock = at, line = 0, step = from, msgs = 0, denies = 0, asks = 0, subs = 0, total = 0;
  const say = (kind, r = {}) => { clock += 1000 + d(4000); const rec = { ts: new Date(clock).toISOString(), type: 'acp', kind, ...r, n: `${run}.${++line}` }; out.push(rec); return rec; }, up = (update) => say('update', { sessionId: conv, update }), text = (t) => ({ type: 'text', text: t }), key = () => `${conv}:${step++}`;
  let config = { configOptions: [], modes: [{ id: 'request-review', name: 'Ask' }, { id: 'always-proceed', name: 'Never ask' }], models: [], modeValues: ['request-review', 'always-proceed'], model: 'Gemini 3.8 Pro', mode: 'request-review', modeNamed: true, modeRuns: 'request-review', effort: 'high' };
  say('session', { sessionId: conv, cwd, how: from ? 'load' : 'new', sessionName: null, agentInfo: { name: 'agy', version: '1.6.4' }, capabilities: {}, protocolVersion: null, authMethods: [], ...config });
  const open = [], helpers = []; let waits = null;
  const queue = (items) => say('queue_changed', { items, turn_id: items.length ? `p${msgs}` : null, verbs: ['edit', 'remove', 'steer'], fresh: true, waitsFor: null, mode_from: null });
  /** a helper's card, as its store says it by now */
  const card = (h, over) => { h.steps += 2; for (const rec of AS.stepRecords({ idx: h.steps, type: 'PLANNER_RESPONSE', content: `half of it, ${h.steps}`, toolCalls: [] }, h.st, { subId: h.id, parentId: conv })) say('sub', { subId: h.id, toolCallId: h.call, rec });
    say('subagent', { ...AS.cardOf({ toolCallId: h.call, row: { id: h.id, role: 'Reader', typeName: 'research', state: over ? 'SUBAGENT_STATE_COMPLETED' : 'SUBAGENT_STATE_ALIVE', alive: !over, spawnStep: h.step }, prompt: 'read them all', answer: over ? { content: `found ${h.steps}` } : null, lastStep: { idx: h.steps, type: 'PLANNER_RESPONSE', content: 'half', toolCalls: [], at: clock }, startedAt: h.at, steps: h.steps, now: clock }), home }); };
  for (let t = 0; t < turns; t++) {
    const msgId = waits || `w-${seed}-${++msgs}`; if (!waits) say('user', { msgId, content: [text(d(4) ? `question ${t}` : 'go on')], peer: null }); else queue([]); const promptId = `p${msgs}-${t}`, ids = { queueId: waits ? `q-${msgs}` : null, msgId, promptId }; waits = null;
    say('prompt_start', { promptId, blocks: 1, queueId: ids.queueId, msgId }); say('written', ids); say('seen', { promptId, tiedBy: 'order', step: step++ });
    if (open.length && !d(4)) say('permission_resolved', { requestId: open.shift(), outcome: 'selected', optionId: 'retry', optionKind: 'allow_once' });   // …turns later
    if (helpers.length && !d(3)) { const h = helpers[d(helpers.length)]; card(h, true); }
    let end = d(9) ? 'end_turn' : 'cancelled', cut = false;
    for (let k = 1 + d(5); k > 0 && !cut; k--) switch (d(8)) {
      case 0: case 1: case 2: { const id = key(); for (let i = 1 + d(3); i > 0; i--) up({ sessionUpdate: 'agent_message_chunk', messageId: id, content: text(d(5) ? `piece ${line}. ` : 'Done.') }); say('message_end', { sessionId: conv, messageId: id, how: 'done' }); break; }
      case 3: case 4: { const id = key(), [title, kind, rawInput] = [['run_command', 'execute', { command: `run ${id.slice(-3)}` }], ['view_file', 'read', { file_path: '/w/a.js' }], ['write_file', 'edit', { file_path: `${cwd}/page-${d(4)}.html`, content: `text ${line}` }]][d(3)]; up({ sessionUpdate: 'tool_call', toolCallId: id, title, kind, status: 'in_progress', rawInput });
        if (end === 'cancelled') { cut = true; break; }   // (what ran when the person pressed Stop: nothing of it is said any more)
        up({ sessionUpdate: 'tool_call_update', toolCallId: id, status: d(6) ? 'completed' : 'failed', content: [{ type: 'content', content: text(d(2) ? 'ok' : 'x'.repeat(3000)) }] }); break; }
      case 5: { const requestId = `agy-deny-${++denies}-77`; say('permission_request', { requestId, sessionId: conv, toolCall: { toolCallId: requestId, title: 'agy skipped run_command: it needs approval', kind: 'execute', status: 'pending', rawInput: { tool: 'run_command', notice: 'left out' } }, options: [{ optionId: 'retry', name: 'Allow once and retry', kind: 'allow_once' }, { optionId: 'skip', name: 'Keep skipped', kind: 'reject_once' }], skipped: { tool: 'run_command' } }); open.push(requestId); break; }
      case 6: if (d(3)) { const id = key(), h = { call: id, id: subOf(++subs), step: step - 1, at: clock, steps: 0, st: {} }; up({ sessionUpdate: 'tool_call', toolCallId: id, title: 'invoke_subagent', kind: 'other', status: 'in_progress', rawInput: { TypeName: 'research', Role: 'Reader', prompt: 'read them all' } }); card(h, false); up({ sessionUpdate: 'tool_call_update', toolCallId: id, status: 'completed' }); helpers.push(h); say('helpers', { on: helpers.length }); } else { say('step_error', { sessionId: conv, step: step++, promptId, at: clock }); } break;
      default: { const requestId = `agy-ask-${++asks}-77`; step++; say('permission_request', { requestId, sessionId: conv, toolCall: null, askId: `ask-x-${requestId}`, message: 'Which one?', questions: [{ id: 'q1', question: 'Which one?', header: 'One', options: [{ label: 'this' }, { label: 'that' }], multiSelect: false }], options: [] });
        if (end === 'cancelled') { say('permission_resolved', { requestId, outcome: 'cancelled', optionId: null, optionKind: null, reason: 'ended' }); cut = true; } else say('permission_resolved', { requestId, outcome: 'answered', optionId: null, optionKind: null, answers: { q1: { answers: ['that'] } } }); }
    }
    if (!d(4)) { waits = `w-${seed}-${++msgs}`; say('user', { msgId: waits, content: [text(d(2) ? 'go on' : `meanwhile ${t}`)], peer: null }); queue([{ id: `q-${msgs}`, msgId: waits, preview: 'x', text: 'x', ts: clock, kind: 'user', from: null }]); }
    if (end === 'cancelled') say('notice', { level: 'info', text: 'Stopped', noticeKind: 'agy-stop' }); say('prompt_end', { promptId, stopReason: end, error: null });
    if (end !== 'cancelled') { total += 900; say('usage', { sessionId: conv, total: { input: total, output: 50, thinking: 7, cacheRead: 100, total }, turn: { calls: 1, input: 900, output: 50, cacheRead: 100 }, last: { input: 800, output: 50, cacheRead: 100 }, model: config.model, modelFrom: 'agy', durationSeconds: 3 }); }
    if (!d(7)) { config = { ...config, model: d(2) ? 'Gemini 3.8 Flash' : 'Gemini 3.8 Pro' }; say('config', { ...config, source: 'set_model' }); }
  }
  return out;
}
