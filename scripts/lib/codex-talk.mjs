// codex-talk.mjs — A CONVERSATION WITH CODEX OF ANY LENGTH, AS THE PROGRAM WRITES ITS FILE (row B-333c): made up, in the shapes of scripts/fixtures/codex-taken-back-0.177.3.json (the real program's own), without a program.
// For the suites of its record (scripts/test-codex-record-*.mjs): `talk` gives the records, `lay` writes them where a scratch HOME has them.
//   in each turn: its begin, its context, the settings (said at each turn anew, so the merge folds them), the person's words, thoughts that say a heading and one that is sealed, calls with their outputs, the counts after each response, and its end
//   with `orphans`, each turn searches once more with no id and no end of its own, in the same words every time, as Codex 0.120 to 0.130 wrote it
//   with `scripts`, each turn runs its commands from a script as well, as the code mode of 0.153 on does (the custom tool `exec`, and a line for each thing that it did): one that says nothing more than its command, every 3rd one that prints something of its own, every 4th one whose command goes on behind it and is looked at, every 5th one whose output comes two turns later; a turn that is stopped leaves one behind whose end says so in the next
//   every 7th turn is stopped · every 5th leaves its last call open, and its output comes two turns later · every 4th searches the web, and repeats a search that has no id (`searches` false: none does) · every 6th edits a file
import fs from 'node:fs';
import path from 'node:path';

const T0 = Date.UTC(2027, 0, 2, 9);
const hex = (n, w) => Number(n).toString(16).padStart(w, '0');
/** an id as the program makes them: by time, so two of one conversation stand in their order */
export const idOf = (n, tail = 0) => `01a3${hex(0x1000 + (n >> 12), 4)}-${hex(n & 0xfff, 4)}-7000-8000-${hex(tail, 12)}`;

/** → the records. `id`: the conversation's; `from`: the number of its first turn; `ids` false: an older program's, which gave its messages none and named no turn in them, and (`tasks`) did not write that a turn began or was over; `base`: its file goes on from another's ({ file, ordinal, byte }); `ordinal`: what its first record bears; `at`: when it begins, in seconds */
export function talk({ id = idOf(1), turns = 6, calls = 3, from = 1, ids = true, tasks = ids, orphans = false, scripts = false, searches = true, base = null, ordinal = 0, at = from * 1000, meta = {}, first = true } = {}) {
  const out = []; let ms = T0 + at * 1000, total = from * 1000, ord = ordinal; const open = [];
  const put = (type, payload, more = {}) => { ms += 7; out.push({ timestamp: new Date(ms).toISOString(), ordinal: ord++, type, payload, ...more }); return out[out.length - 1]; };
  if (first) put('session_meta', { session_id: id, id, timestamp: new Date(ms).toISOString(), cwd: '/srv/stand-in', originator: 'stand-in', cli_version: ids ? '0.177.3' : '0.98.0', model_provider: 'stand-in', ...(base ? { history_base: { thread_id: base.file, end_ordinal_exclusive: base.ordinal, ...(base.byte ? { end_byte_offset: base.byte } : {}) } } : {}), ...meta });
  for (let n = from; n < from + turns; n++) {
    const turn = idOf(n, 0xa0000 + n), bears = (kinds, by) => (ids ? { internal_chat_message_metadata_passthrough: { turn_id: turn, ...(kinds ? { content_item_kinds: kinds, content_item_metadata: [{ provenance: { type: by } }] } : {}) } } : {});
    const says = (role, text, k, more = {}) => put('response_item', { type: 'message', ...(ids ? { id: `msg_${idOf(n, 0xb0000 + n * 64 + k)}` } : {}), role, content: [{ type: role === 'assistant' ? 'output_text' : 'input_text', text }], ...more, ...bears(role === 'user' ? ['user.text'] : null, 'user') });
    const counts = () => { total += 10; const u = { input_tokens: total, cached_input_tokens: 0, output_tokens: 1, reasoning_output_tokens: 0, total_tokens: total + 1 }; put('event_msg', { type: 'token_count', info: { total_token_usage: u, last_token_usage: { ...u, input_tokens: 10, total_tokens: 11 }, model_context_window: 258400 }, rate_limits: null }); };
    const call = (k, command) => { const c = `call_${n}_${k}`; put('response_item', { type: 'function_call', ...(ids ? { id: `fc_${n}_${k}` } : {}), name: 'exec_command', arguments: JSON.stringify({ cmd: command }), call_id: c, ...bears() }); return c; };
    const answers = (c, text) => put('response_item', { type: 'function_call_output', ...(ids ? { id: `fco_${c}` } : {}), call_id: c, output: `Chunk ID: ${c}\nProcess exited with code 0\nOutput:\n${text}`, ...bears() });
    const settings = () => put('event_msg', { type: 'thread_settings_applied', thread_id: id, thread_settings: { model: 'stand-in-1', approval_policy: 'never', reasoning_effort: n % 9 ? 'high' : 'low', personality: 'none' } });
    if (n > from) settings();   // (the first turn says them behind its context)
    if (tasks) put('event_msg', { type: 'task_started', turn_id: turn, started_at: Math.floor(ms / 1000), model_context_window: 258400 });
    if (n === from && first) put('response_item', { type: 'message', ...(ids ? { id: `msg_${idOf(n, 0xc0000 + n)}` } : {}), role: 'user', content: [{ type: 'input_text', text: '<environment_context>\n  <cwd>/srv/stand-in</cwd>\n  <shell>bash</shell>\n</environment_context>' }], ...bears(['environments.environment_context'], 'harness') });
    put('turn_context', { turn_id: turn, cwd: '/srv/stand-in', approval_policy: 'never', model: 'stand-in-1', effort: n % 9 ? 'high' : 'low', summary: 'auto' });
    if (n === from) settings();
    says('user', n % 3 ? `step ${n}: look at the parts` : 'go on', 0);
    for (const c of open.splice(0).filter((x) => x.till <= n || !open.push(x))) (c.printed || (() => answers(c.id, `late, of turn ${c.of}`)))();
    put('response_item', { type: 'reasoning', ...(ids ? { id: `rs_${n}_0` } : {}), summary: [{ type: 'summary_text', text: '**Weighing it**' }], encrypted_content: `sealed-${n}-${'x'.repeat(200)}`, ...bears() });
    for (let k = 0; k < calls; k++) {
      const c = call(k, `sed -n ${k}p part-${n}.txt`); if (n % 5 === 0 && k === calls - 1) { open.push({ id: c, of: n, till: n + 2 }); continue; }
      answers(c, `line ${k} of part ${n}, `.repeat(6)); if (k % 2) counts();
    }
    if (searches && n % 4 === 0) { for (let k = 0; k < 2; k++) put('response_item', { type: 'web_search_call', status: 'completed', action: { type: 'search', query: 'stand in', queries: ['stand in'] } }); put('event_msg', { type: 'web_search_end', call_id: `ws_${n}`, query: 'stand in', action: { type: 'search', query: 'stand in', queries: ['stand in'] } }); }
    if (scripts) {
      const script = (k, code) => { const c = `call_${n}_s${k}`; put('response_item', { type: 'custom_tool_call', ...(ids ? { id: `ctc_${n}_s${k}` } : {}), status: 'completed', call_id: c, name: 'exec', input: code, ...bears() }); return c; };
      const printed = (c, texts, head = 'Script completed') => put('response_item', { type: 'custom_tool_call_output', call_id: c, output: [`${head}\nWall time 0.1 seconds\nOutput:\n`, ...texts].map((text) => ({ type: 'input_text', text })), ...bears() });
      const did = (k, command, output, began, proc) => put('event_msg', { type: 'item_completed', thread_id: id, turn_id: turn, item: { type: 'CommandExecution', id: `exec-${n}-${k}`, ...(proc ? { process_id: proc } : {}), command: ['/bin/sh', '-c', command], cwd: 'file:///srv/stand-in', status: 'completed', aggregated_output: output, exit_code: 0 }, started_at_ms: began, completed_at_ms: ms });
      const run = (command) => `const r = await tools.exec_command({cmd: ${JSON.stringify(command)}});\ntext(r.output);`, one = script(0, run(`ls part-${n}`)), at0 = ms + 1; if (n % 2) counts(); did(0, `ls part-${n}`, `part ${n}\n`, at0); printed(one, [`part ${n}\n`, ...(n % 3 ? [] : ['and a word of its own'])]);
      if (n % 4 === 0) { const c = script(1, `text(await tools.exec_command({cmd: "make ${n}"}));`), at1 = ms + 1; printed(c, [JSON.stringify({ session_id: n, output: 'step 1\n' })]); counts(); const look = script(2, `text(await tools.write_stdin({session_id: ${n}, chars: ""}));`); did(1, `make ${n}`, 'step 1\nmade\n', at1, String(n)); printed(look, [JSON.stringify({ exit_code: 0, output: 'made\n' })]); }
      if (n % 5 === 0) { const c = script(3, run(`wc part-${n}`)); did(3, `wc part-${n}`, `9 part-${n}\n`, ms + 1); open.push({ id: c, of: n, till: n + 2, printed: () => printed(c, [`9 part-${n}\n`]) }); }
      if (n % 7 === 0) { const c = script(4, run(`tail part-${n}`)); did(4, `tail part-${n}`, '', ms + 1); open.push({ id: c, of: n, till: n + 1, printed: () => put('response_item', { type: 'custom_tool_call_output', call_id: c, output: 'aborted by user after 3.2s', ...bears() }) }); }
    }
    if (orphans) { put('response_item', { type: 'web_search_call', status: 'completed', action: { type: 'search', query: 'the same', queries: ['the same'] } }); counts(); }
    if (n % 6 === 0) { const c = `call_${n}_p`, patch = `*** Begin Patch\n*** Update File: part-${n}.txt\n@@\n-old\n+new\n*** End Patch`; put('response_item', { type: 'custom_tool_call', ...(ids ? { id: `ctc_${n}` } : {}), status: 'completed', call_id: c, name: 'apply_patch', input: patch, ...bears() }); put('event_msg', { type: 'patch_apply_end', call_id: c, turn_id: turn, stdout: 'Success', stderr: '', success: true, changes: { [`/srv/stand-in/part-${n}.txt`]: { type: 'update', unified_diff: '@@\n-old\n+new', move_path: null } } }); put('response_item', { type: 'custom_tool_call_output', call_id: c, output: 'Success', ...bears() }); }
    if (n % 7 === 0) { put('event_msg', { type: 'turn_aborted', turn_id: turn, reason: 'interrupted' }); continue; }
    says('assistant', n % 3 ? `Part ${n} is well.` : 'ok', 1, { phase: 'final_answer' }); counts(); if (n % 2) out.push({ ...out[out.length - 1], timestamp: new Date(ms += 3).toISOString(), ordinal: ord++ });
    if (tasks) put('event_msg', { type: 'task_complete', turn_id: turn, last_agent_message: n % 3 ? `Part ${n} is well.` : 'ok', duration_ms: 40 });
  }
  return out;
}
export const textOf = (recs) => recs.map((r) => JSON.stringify(r) + '\n').join('');
/** the name of a file: the first of a conversation, or (`own`) one that a take-back began */
export const nameOf = (id, own = '', when = '2027-01-02T10-00-00') => `rollout-${when}-${id}${own ? `_${own}` : ''}.jsonl`;
/** …written into a HOME's store → its path */
export function lay(home, name, text, day = '2027/01/02') { const dir = path.join(home, '.codex', 'sessions', ...day.split('/')); fs.mkdirSync(dir, { recursive: true }); const fp = path.join(dir, name); fs.writeFileSync(fp, text); return fp; }
