// acp-talk.mjs — a made-up conversation with an agent over the protocol, as its wrapper writes it, each line with its number: `turns` turns, drawn by a seed. Words that come again and again, thoughts, tools that end and that do not,
// questions answered and open, a message sent while a turn runs, a turn that was stopped. One world for the suites of the record (test-record-state, test-record-maker).
const dice = (seed) => { let x = seed >>> 0; return (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); }; };
export function talk(seed, turns, who = 'm') {
  const d = dice(seed), out = []; let clock = Date.UTC(2026, 11, 31), calls = 0, msgs = 0, line = 0;
  const say = (r) => { clock += 1000 + d(4000); out.push({ ts: new Date(clock).toISOString(), type: 'acp', ...r, n: `abcdefgh.${++line}` }); }, up = (update) => say({ kind: 'update', update }), text = (t) => ({ type: 'text', text: t });
  say({ kind: 'session', sessionId: 'ses', how: 'new' }); let queued = null; const asked = [], runs = [];
  for (let t = 0; t < turns; t++) {
    if (!queued) say({ kind: 'user', msgId: `${who}-${++msgs}`, content: [text(d(3) ? `question ${t}` : 'go on')] }); queued = null;
    say({ kind: 'prompt_start', promptId: `p-${t}` });
    if (asked.length && !d(5)) say({ kind: 'permission_resolved', requestId: asked.shift(), outcome: 'selected', optionId: 'y' });   // …turns later
    if (runs.length && !d(5)) up({ sessionUpdate: 'tool_call_update', toolCallId: runs.shift(), status: 'completed', rawOutput: 'at last' });
    for (let k = 1 + d(5); k > 0; k--) switch (d(7)) {
      case 0: up({ sessionUpdate: 'agent_thought_chunk', messageId: `t-${line}`, content: text('Let me see. ') }); break;
      case 1: case 2: { const id = d(4) ? `a-${line}` : undefined; for (let i = 1 + d(3); i > 0; i--) up({ sessionUpdate: 'agent_message_chunk', ...(id ? { messageId: id } : {}), content: text(d(5) ? `piece ${line}. ` : 'Done.') }); break; }
      case 3: case 4: { const id = `c-${++calls}`; up({ sessionUpdate: 'tool_call', toolCallId: id, kind: ['execute', 'read', 'edit'][d(3)], title: 'a step', status: 'in_progress', rawInput: { command: `run ${id}` } }); if (!d(8)) runs.push(id); else up({ sessionUpdate: 'tool_call_update', toolCallId: id, status: d(6) ? 'completed' : 'failed', rawOutput: d(2) ? 'ok' : 'x'.repeat(3000) }); break; }
      case 5: { const id = `c-${++calls}`; say({ kind: 'permission_request', requestId: `q-${calls}`, toolCall: { toolCallId: id, kind: 'execute', title: 'ask', rawInput: { command: 'rm' } }, options: [{ optionId: 'y', name: 'Allow', kind: 'allow_once' }] }); if (d(5)) say({ kind: 'permission_resolved', requestId: `q-${calls}`, outcome: 'selected', optionId: 'y' }); else asked.push(`q-${calls}`); break; }
      default: up({ sessionUpdate: 'plan', entries: [{ content: `step ${line}`, status: 'in_progress' }] });
    }
    if (!d(4)) { queued = `${who}-${++msgs}`; say({ kind: 'user', msgId: queued, content: [text(d(2) ? 'go on' : `meanwhile ${t}`)] }); say({ kind: 'queue_changed', items: [{ id: `i-${msgs}`, msgId: queued, text: 'x' }] }); }
    say({ kind: 'prompt_end', promptId: `p-${t}`, stopReason: d(9) ? 'end_turn' : 'cancelled' }); if (queued) say({ kind: 'queue_changed', items: [] });
    if (!d(6)) up({ sessionUpdate: 'usage_update', used: 100 * t, size: 200000 });
  }
  return out;
}
