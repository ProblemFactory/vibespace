#!/usr/bin/env node
// test-tail-facts.mjs — FAST (in-process + the real transcript pool's workers): ROW B-54e3, UNIT 7 (主开发 r15241; the judge's page, musts 4,
// 15 and 16). THE PARSED TAIL OF A CONVERSATION GOES ONCE A WINDOW DREW IT, WHAT A STATUS ASKS OF IT STAYS. A loaded conversation's cards
// are its normalizer's; its transcript's tail stood parsed in the hub (up to 32 MiB of JSON, about twice that in the heap) only so that a
// reconnect and two service reads could scan it again. THE LAW: the facts kept in its place (src/tail-facts.js, a thin record for each
// record) give the SAME answers, follow the file from the transcript worker, and nobody who wants whole records ever reads them.
//   §1 the same answers at EVERY length of a made-up conversation: the status, the open permissions, the steps and background tasks, the
//      handed messages drawn and where — whole records against thin ones, with a line half written, with a tail that began inside a message
//   §2 …and joined as the hub joins them (kept facts + what the worker read), cut at every record; a last line taken back
//   §3 RED: each field left out of the thin record, one at a time, is an answer that differs — in the made-up conversation, or in a second
//      one with the records a transcript of today's CLI does not hold (its stream's own kinds, the hub's marks)
//   §4 the hub's own roads (the real attach, the real service, the real pool): a load, ten re-attaches and ten refreshes of Properties are
//      ONE read of the tail, no file call on this thread; with the conversation growing only what it gained is read; an undelivered message
//      still stands. RED: a store that does not ask its facts; one whose tail stays
//   §5 what the facts are never read for (whole records), what keeps a tail (a history window open on it, a reader that refuses its file),
//      and what they cannot follow: a file rewritten, a file gone, more gained than one answer carries, a reader's pool that refuses, a
//      worker that stands still in the file past this ask's own bound. The journal's two lines, each told once, by a code. A tail asked to go
//      while it is read, and while its file gains; the bound of all the facts together, and who goes past it
//   §6 the heap before and after (read once the tail's own list is gone; RED: a store that keeps it), a workflow's script never held by its
//      name, the census row, the facts of a conversation that ended; PRINTED:
//      what one append to a long conversation costs the hub's loop
//   §7 a list whose oldest cards left (a floor, src/server/history-floor.js): the facts above it go, at every record of the conversation, and the status, the steps and the tasks that run stay; the file is followed
//      on without a read of its tail (RED: the old beginning's bytes kept; a let-go that asks for no cut; a cut that does not look again); what no cut touches; whose floor it is
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);

// every call this thread makes to a conversation's folder is counted (armed), laid before any product module takes a function out of `fs`
const trap = { on: false, hits: [] };
for (const [host, at] of [[fs, ''], [fs.promises, 'promises.']]) for (const name of Object.keys(host)) {
  if (typeof host[name] !== 'function' || !/^[a-z]/.test(name)) continue;
  const real = host[name];
  host[name] = Object.assign(function (...a) { if (trap.on && typeof a[0] === 'string' && a[0].includes(`${path.sep}.claude${path.sep}projects`)) trap.hits.push(`${at}${name}`); return real.apply(this, a); }, real);
}
const counted = async (fn) => { trap.hits = []; trap.on = true; try { const out = await fn(); return { out, hits: trap.hits.slice() }; } finally { trap.on = false; } };

const HOME = require('node:os').homedir();
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const TF = require(path.join(REPO, 'src/tail-facts.js'));
const TSM = require(path.join(REPO, 'src/transcript-service.js'));
const WSH = require(path.join(REPO, 'src/ws-handler.js'));
const HANDED = require(path.join(REPO, 'src/handed-records.js'));
const ENF = require(path.join(REPO, 'src/server/memory-enforce.js'));
const H = require(path.join(REPO, 'src/harnesses/claude.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const MC = mutantCopies('tail-facts', REPO);
const TFSRC = read('src/tail-facts.js'), SSRC = read('src/session-store.js');

const pool = CX.transcriptPool(), realCall = pool.call.bind(pool);
let asked = [], standIn = null;   // the ops sent to the pool; (op, payload) → an answer in the worker's place, or undefined
pool.call = (op, payload, opts) => {
  asked.push(op === 'boundedParsedPage' && payload && !payload.token ? 'tail' : op === 'jsonlTail' || op === 'boundedParsed' ? 'tail' : op);   // 'tail': a read of the whole tail (its later pages come from the worker's memory)
  const s = standIn ? standIn(op, payload, opts) : undefined;
  return s !== undefined ? s : realCall(op, payload, opts);
};
const tails = () => asked.filter((x) => x === 'tail').length;
let parsed = 0;   // the transcript bytes parsed, wherever it was done (the store's own measure)
const metricWas = global.__vsMetric;
global.__vsMetric = (k, v) => { if (k === 'srv-jsonl-parse-bytes') parsed += v; };
const until = async (fn, ms = 8000) => { for (const t0 = performance.now(); performance.now() - t0 < ms;) { if (fn()) return true; await new Promise((r) => setTimeout(r, 5)); } return !!fn(); };

const CWD = path.join(HOME, 'work', 'shed'), BUF = path.join(HOME, 'buffers');
const PROJ = path.dirname(SS.placesOf('x', CWD)[0]);
fs.mkdirSync(PROJ, { recursive: true }); fs.mkdirSync(path.join(BUF, HANDED.DIRNAME), { recursive: true });
const sidOf = (n) => `15241007-0000-4000-9000-${String(n).padStart(12, '0')}`;
const fileOf = (sid) => path.join(PROJ, `${sid}.jsonl`);
const linesOf = (recs) => recs.map((r) => J(r)).join('\n') + '\n';

// ── the made-up conversation: every kind of record a status reader looks at, in the shapes the CLI writes them ──
const T0 = Date.UTC(2026, 11, 22, 1, 0, 0), at = (k) => new Date(T0 + k * 1000).toISOString();
const usage = (n) => ({ input_tokens: n, cache_read_input_tokens: 10 * n, cache_creation_input_tokens: 1, output_tokens: 7 });
const PAD = 'the words of an answer nobody asks a status for '.repeat(40);
const HANDS = { byUuid: 'hand-uuid-0001', merged: 'hand-uuid-0002', queued: 'hand-uuid-0003', lost: 'hand-uuid-0004' };
function conversation() {
  const out = [];
  let k = 0, m = 0;
  const push = (r) => { out.push({ uuid: `u-${String(++k).padStart(4, '0')}`, timestamp: at(k), ...r }); };
  const says = (content, x = {}) => push({ type: 'assistant', message: { id: `msg_${x.same ? m : ++m}`, role: 'assistant', model: x.model || 'claude-one', content, ...(x.usage ? { usage: x.usage } : {}) } });
  const calls = (id, name, input, x) => says([{ type: 'tool_use', id, name, input }], x);
  const gets = (id, content, x = {}) => push({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content }] }, toolUseResult: { text: PAD }, ...x });
  const typed = (content, x = {}) => push({ type: 'user', message: { role: 'user', content }, ...x });
  const note = (id, status, summary) => `<task-notification>\n<task-id>t</task-id>\n<tool-use-id>${id}</tool-use-id>\n<status>${status}</status>\n<summary>${summary}</summary>\n</task-notification>\n${PAD}`;
  typed('the first question');
  says([{ type: 'thinking', thinking: PAD }], { usage: usage(100) });
  says([{ type: 'text', text: PAD }], { same: true, usage: usage(100) });
  calls('ag-1', 'Agent', { description: 'read the shed ' + 'x'.repeat(200), prompt: PAD }, { same: true, usage: usage(101) });
  gets('ag-1', `Async agent launched successfully.\nagentId: ab12cd (internal)\n${PAD}`);
  calls('sh-1', 'Bash', { command: 'sleep 600', run_in_background: true });
  gets('sh-1', `Command running in background with ID: shell-9. Output is being written to a file.\n${PAD}`);
  calls('sh-2', 'Bash', { command: 'ls', description: 'list the shed' });
  gets('sh-2', PAD);
  calls('wf-1', 'Workflow', { script: `export const meta = { name: 'nightly-sweep', description: 'x' }\n${PAD}` });
  gets('wf-1', `Workflow launched in background.\nRun ID: wf_ab-1\n${PAD}`);
  calls('wf-2', 'Workflow', { scriptPath: '/srv/flows/second.js' });
  gets('wf-2', [{ type: 'text', text: `Workflow launched in background.\nSummary: second: sweeps every shelf of the shed, twice over\nRun ID: wf_ab-2` }, { type: 'text', text: PAD }]);
  calls('rd-1', 'Read', { file_path: '/srv/notes' }, { usage: usage(140) });
  gets('rd-1', `Async agent launched\nagentId: zz99\nRun ID: wf_zz-9\nTask #7 created\n${PAD}`);   // another tool's answer that quotes a launch: none
  push({ type: 'queue-operation', operation: 'enqueue', content: note('ag-1', 'completed', `${'s'.repeat(199)} a summary cut at a space, then more`) });
  push({ type: 'attachment', attachment: { type: 'queued_command', source_uuid: HANDS.queued, prompt: note('sh-1', 'Failed', 'the shell ended') } });
  typed(note('wf-1', 'completed', 'swept'));
  calls('td-1', 'TodoWrite', { todos: [{ content: 'old step', status: 'pending', activeForm: 'stepping' }] });
  gets('td-1', 'Todos have been modified successfully.');
  calls('tc-1', 'TaskCreate', { subject: 'paint the door', description: PAD, activeForm: 'painting' });
  gets('tc-1', `Task #1 created successfully: paint the door`);
  calls('tc-2', 'TaskCreate', { subject: 'oil the hinge', description: PAD });
  gets('tc-2', [{ type: 'text', text: 'Task #2 created successfully: oil the hinge' }]);
  calls('tu-1', 'TaskUpdate', { taskId: '1', status: 'in_progress', description: PAD });
  gets('tu-1', 'Updated task #1 status');
  typed('two sends, one turn', { mergedSendUuids: ['other', HANDS.merged] });
  push({ type: 'assistant', message: { id: 'synth', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: 'a refusal' }], usage: usage(0) } });
  says([{ type: 'fallback', from: { model: 'claude-one' }, to: { model: 'claude-two' } }, { type: 'text', text: PAD }], { model: 'claude-two', usage: usage(20000) });
  typed('sent while the agent was working', { uuid: HANDS.byUuid });
  const from = out.length;
  calls('ag-2', 'Agent', { description: 'a helper that answers in place', prompt: PAD }, { model: 'claude-two' });
  gets('ag-2', PAD);
  calls('ag-3', 'Agent', { description: 'still out', prompt: PAD }, { model: 'claude-two' });
  gets('ag-3', [{ type: 'text', text: `Async agent launched successfully.\nagentId: ff01` }]);
  const said = out.slice(from);
  calls('tu-2', 'TaskUpdate', { taskId: '2', status: 'deleted' }, { model: 'claude-two' });
  gets('tu-2', 'Updated task #2 status');
  calls('wf-3', 'Workflow', { scriptPath: '/srv/flows/third.js' }, { model: 'claude-two' });
  gets('wf-3', `Workflow launched in background.\nRun ID: wf_ab-3\nSummary: third: goes on where Run ID: wf_ab-2 stopped`);   // its own id first, another run's quoted below it
  out.push(...said.map((r) => ({ ...r })));   // a resume writes again what was said: two calls and their answers, under their very uuids
  push({ type: 'system', subtype: 'task_started', tool_use_id: 'st-1', task_id: 'live-1', task_type: 'local_agent', description: 'a task told by the stream' });
  push({ type: 'system', subtype: 'task_progress', tool_use_id: 'st-1', last_tool_name: 'Read', description: 'a task told by the stream, further' });
  push({ type: 'system', subtype: 'task_notification', tool_use_id: 'st-1', task_id: 'live-1', status: 'completed', waiting_on_agents: true });   // it waits for its own helpers (row B-939e)…
  typed(note('wf-2', '', 'the person paused it; another said <status>completed</status>').replace('<status></status>\n', ''));   // a notice with no status: news of a task that goes on, whatever its words quote
  typed(note('elsewhere', 'failed', 'it broke').replace('<task-id>t<', '<task-id>live-1<'));   // …and ends by a notice that names it and another call
  says([{ type: 'text', text: 'the end' }], { model: 'claude-two', usage: usage(21000) });
  calls('td-2', 'TodoWrite', { todos: [{ content: 'new step', status: 'in_progress', activeForm: 'stepping on' }, { content: 'last', status: 'pending' }] }, { model: 'claude-two' });
  gets('td-2', 'Todos have been modified successfully.');
  // one message whose call was answered, and followed by a note of the CLI's own, before its last part was written (主开发 r16095)
  says([{ type: 'thinking', thinking: PAD }], { model: 'claude-two' });
  calls('rd-2', 'Read', { file_path: '/srv/plan' }, { same: true, model: 'claude-two' });
  gets('rd-2', PAD);
  typed('Base directory for this skill: /srv/skills/plan', { isMeta: true });
  says([{ type: 'text', text: PAD }], { same: true, model: 'claude-two' });
  typed('thanks');
  return out;
}
const CONV = conversation(), LONG = CONV.length;
// …and one with records no transcript of today's CLI holds, were they there: its stream's own kinds, the hub's marks, a source named beside
// another type; its steps are the task list's alone (a TodoWrite anywhere above hides that list from the walk)
const ODD = [...CONV.slice(0, 15),
  { type: 'system', subtype: 'init', uuid: 'o-1', timestamp: at(200), model: 'claude-nine[1m]', slash_commands: ['q'], permissionMode: 'plan', session_id: 'x' },
  { type: 'control_response', response: { subtype: 'success', request_id: 'rq-5', response: {} } },
  { type: 'result', subtype: 'success', uuid: 'o-2', total_cost_usd: 0.5, usage: usage(9), modelUsage: { 'claude-nine[1m]': { contextWindow: 1000000 } }, session_id: 'x' },
  { type: 'system', subtype: 'commands_changed', uuid: 'o-3', commands: [{ name: 'z' }] },
  { type: 'user', uuid: 'o-4', timestamp: at(205), msgId: 'h-lost', _fromWebui: true, message: { role: 'user', content: 'the words of the lost one' } },
  { type: 'progress', uuid: 'o-5', timestamp: at(206), attachment: { type: 'queued_command', source_uuid: HANDS.queued, prompt: PAD } },
  { type: 'system', subtype: 'task_started', uuid: 'o-6', timestamp: at(207), tool_use_id: 'st-2', task_id: 'live-2', task_type: 'local_agent', description: 'a helper that waits, then is stopped' },
  { type: 'system', subtype: 'task_notification', uuid: 'o-7', timestamp: at(208), tool_use_id: 'st-2', task_id: 'live-2', status: 'completed', waiting_on_agents: true },
  { type: 'system', subtype: 'task_updated', uuid: 'o-8', timestamp: at(209), task_id: 'live-2', patch: { status: 'killed' } },
  ...CONV.slice(20).filter((r) => !J(r).includes('"td-'))];
const LISTS = { CONV, ODD };
// the output ring beside it: an init, an ask answered, an ask withdrawn, an ask still open, a turn's result, a notice of the CLI's
const line = (r) => J(r) + '\n';
const RINGS = {
  none: '',
  asks: line({ type: 'system', subtype: 'init', model: 'claude-one[1m]', slash_commands: ['a', 'b'], permissionMode: 'default', session_id: 'x' })
    + line({ ...CONV[3] })
    + line({ type: 'control_request', request_id: 'rq-1', request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: 'sh-1', input: {} } })
    + line({ type: 'control_request', request_id: 'rq-2', request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: 'sh-9', input: {} } })
    + line({ type: 'control_response', response: { subtype: 'success', request_id: 'rq-2', response: {} } })
    + line({ type: 'control_request', request_id: 'rq-3', request: { subtype: 'can_use_tool', tool_name: 'Bash', tool_use_id: 'sh-8', input: {} } })
    + line({ type: 'control_cancel_request', request_id: 'rq-3' })
    + line({ ...CONV[13], uuid: 'the-streams-own-0001' })   // as the stream has it: another uuid, the same message
    + line({ type: 'control_request', request_id: 'rq-4', request: { subtype: 'can_use_tool', tool_name: 'Read', tool_use_id: 'rd-1', input: {} } })
    + line({ type: 'control_request', request_id: 'rq-5', request: { subtype: 'can_use_tool', tool_name: 'Edit', tool_use_id: 'ed-1', input: { file_path: '/srv/x' } } }),
  turn: line({ ...CONV[1] }) + line({ type: 'system', subtype: 'commands_changed', commands: [{ name: 'c' }, { name: 'd' }] })
    + line({ type: 'result', subtype: 'success', total_cost_usd: 0.25, usage: usage(5), modelUsage: { 'claude-one[1m]': { contextWindow: 1000000 } }, session_id: 'x' })
    + line({ ...CONV[27] }) + line({ type: 'user', message: { role: 'user', content: 'typed here' }, _fromWebui: true, msgId: 'mine-1', timestamp: at(500) }),
};
const handOf = (msgId, cliUuid, k) => ({ msgId, state: 'undelivered', at: T0 + k * 1000 + 500, copy: J({ type: 'user', message: { role: 'user', content: `handed: ${msgId}` }, msgId, cliUuid, _fromWebui: true, webui_copy: true, timestamp: new Date(T0 + k * 1000 + 500).toISOString() }) });   // the copy as the wrapper writes it: its bubble is named by both marks
const handsOf = (sid) => fs.writeFileSync(path.join(BUF, HANDED.DIRNAME, `${sid}.json`), J({ frames: [handOf('h-uuid', HANDS.byUuid, 6), handOf('h-merged', HANDS.merged, 9), handOf('h-queued', HANDS.queued, 12), handOf('h-lost', HANDS.lost, 14)] }));

/** one reader over these very records, as the product's rebuild hands it a kept entry */
const CID = sidOf(1);
const sessionOf = (sid, buffer = '', x = {}) => ({ backend: 'claude', mode: 'chat', claudeSessionId: sid, backendSessionId: sid, cwd: CWD, buffer, clients: new Map(), ...x });
const readerOver = (messages, buffer = '', { spanStart = 0, S = SS } = {}) => {
  const sm = new S.SessionMessages(sessionOf(CID, buffer), 'sess-tf', { buffersDir: BUF, permissionModes: ['default'] });
  sm._takenEntry = { messages, starts: messages.map((_, i) => spanStart + i * 100), spanStart, spanEnd: spanStart + messages.length * 100, ino: 1, dev: 1 };
  try { sm._ensureParsed(); } finally { sm._takenEntry = null; }
  return sm;
};
const answers = (sm) => ({ status: sm.chatStatus(), asks: sm.activePendingPermissions(), state: sm.taskState(), drawn: sm._all.map((m, i) => (m && (m.undelivered || m.unconfirmed) ? `${i}:${m.msgId}` : null)).filter(Boolean), records: sm._all.length, start: sm._residentStart });
const same = (a, b) => J(a) === J(b);

try {
  handsOf(CID);
  await HANDED.warm([CID], { dir: BUF });

  console.log('§1 the same answers from the thin records as from the whole, at every length of the conversation');
  {
    const full = answers(readerOver(CONV.slice(), RINGS.asks)), T = full.state.tasks, turn = answers(readerOver(CONV.slice(), RINGS.turn));
    ok(Object.keys(T).length === 7 && T['ag-1'].status === 'completed' && T['ag-1'].summary.length === 200 && T['ag-1'].description.length === 120 && T['sh-1'].status === 'failed' && T['wf-1'].description === 'nightly-sweep' && T['wf-2'].status === 'running'
      && T['wf-2'].summary.startsWith('second: sweeps') && T['ag-3'].status === 'running' && T['st-1'].lastTool === 'Read' && T['st-1'].status === 'failed' && !T['st-1'].waits && T['wf-3'].id === 'wf_ab-3' && !T['rd-1'] && !T['ag-2'],
      `the made-up conversation holds what the readers look for: ${Object.keys(T).length} background tasks (two agents, a shell, three workflows, one told by the stream; ${Object.values(T).filter((t) => t.status === 'running').length} still running, ${Object.values(T).filter((t) => t.status === 'failed').length} failed)`, T);
    ok(full.state.todos.length === 2 && full.state.todos[0].content === 'new step' && full.status.model === 'claude-two' && full.status.lastAsked === 'claude-one' && full.status.lastUsage.input_tokens === 21000 && turn.status.contextWindow === 1000000 && turn.status.total_cost_usd > 0
      && J(turn.status.slashCommands) === J(['c', 'd']) && J(Object.keys(full.asks)) === J(['ed-1']) && J(full.drawn.map((x) => x.split(':')[1])) === J(['h-lost']),
      'the steps as last written, the model served and the one asked, the last usage, the window, the cost, the commands as last pushed; of five asks one is open; of four handed messages the one the CLI never recorded is drawn', { status: full.status, asks: Object.keys(full.asks), drawn: full.drawn });
    const early = answers(readerOver(CONV.slice(0, 16), RINGS.none));
    ok(early.drawn.length === 4, `…and before the CLI recorded them all four are drawn (${early.drawn.join(' ')})`);
    let read = 0; const differ = [];
    for (const [name, recs] of Object.entries(LISTS)) for (const [ring, buffer] of Object.entries(RINGS)) for (let n = 0; n <= recs.length; n++) {
      const whole = recs.slice(0, n), a = answers(readerOver(whole, buffer));
      const b = answers(readerOver(TF.thin(whole).list, buffer)), c = answers(readerOver(TF.thin(whole, { partial: n > 0 }).list, buffer));
      read++;
      if (!same(a, b)) differ.push(`${name} ${ring} ${n}`);
      if (!same(a, c)) differ.push(`${name} ${ring} ${n}, its last line half written`);
    }
    ok(differ.length === 0 && read === 3 * (LONG + ODD.length + 2), `${read} lengths and rings (0 to ${LONG} records and 0 to ${ODD.length} of the second list, three rings): every answer the same, a last line not finished yet included`, differ.slice(0, 12));
    const odd = answers(readerOver(ODD.slice(), RINGS.asks));
    ok(odd.status.model === 'claude-nine[1m]' && J(odd.status.slashCommands) === J(['z']) && Object.keys(odd.asks).length === 0 && odd.drawn.length === 0 && odd.state.todos.length === 1 && odd.state.todos[0].content === 'paint the door' && odd.state.tasks['st-2'].status === 'killed',
      'the second list says what it was written for: a model and its commands told by the stream, the ask answered in it, every handed message known, the steps of the task list', { status: odd.status, asks: Object.keys(odd.asks), drawn: odd.drawn, todos: odd.state.todos });
    const strange = JSON.parse('[null,5,"x",[1],{},{"type":"user","message":null},{"type":"assistant","message":{"content":[null,5,{"type":"tool_use"}]}}]'), odds = TF.thin(strange);
    ok(odds.list.length === strange.length && new Set(odds.list).size === strange.length && odds.list.every((x) => x && typeof x === 'object' && !Array.isArray(x)), 'a line that is no record (a null, a number, a word, a list) has an empty record in its place: the count stands');
    const cutIn = []; let skipped = 0;
    for (let d = 1; d < LONG; d++) {
      const whole = CONV.slice(d), a = answers(readerOver(whole, RINGS.asks, { spanStart: 5000 })), b = answers(readerOver(TF.thin(whole).list, RINGS.asks, { spanStart: 5000 }));
      if (a.start && a.start.skipped) skipped++;
      if (!same(a, b)) cutIn.push(d);
    }
    ok(cutIn.length === 0 && skipped > 0, `a tail that begins at any record of it: the same answers and the same first record (${skipped} of the cuts fall inside a message, whose records are left to the older page)`, cutIn);
    const thin = TF.thin(CONV);
    ok(thin.list.length === LONG && new Set(thin.list).size === LONG && thin.bytes > 0 && J(thin.list).length * 4 < J(CONV).length && !J(thin.list).includes(PAD.slice(0, 60)),
      `one thin record a record, each an object of its own (the merge's index knows them by identity): ${J(thin.list).length} characters of JSON for ${J(CONV).length}, no word of an answer among them`);
    const slow = TF.thinner(CONV); let turns = 0; while (!slow.step(5)) turns++;
    ok(J(slow.list) === J(thin.list) && slow.bytes === thin.bytes && turns >= Math.floor(LONG / 5) - 1, `made five at a time (${turns + 1} portions) it is the same list`);
  }

  // WHAT A WINDOW'S ANSWER ASKS OF EVERY RECORD IS GONE THROUGH ONCE, AHEAD OF IT (主开发 r18380, row B-88e9; src/ws-handler.js asks it in a turn of its own)
  {
    const ONCE = require(path.join(REPO, 'src/read-once.js')), real = ONCE.newestBy, FORGETS = MC.load('src/session-store.js', anchored(SSRC, '    _newestMemo.set(all, { again, at });\n', '', 'what was found is not kept'), 'newest-forgotten');
    let looks = 0; ONCE.newestBy = (...a) => { looks++; return real(...a); };
    try {
      const asks = (S, ahead) => { const sm = readerOver(CONV.slice(), RINGS.asks, { S }); looks = 0; if (ahead) sm.askAhead(); const n = [looks, sm._taskState !== undefined], said = J(answers(sm)); sm.chatStatus(); return { said, n: [...n, looks] }; };
      const plain = asks(SS, false), ahead = asks(SS, true), red = asks(FORGETS, true);
      ok(ahead.said === plain.said && J(ahead.n) === '[1,true,1]' && J(plain.n) === '[0,false,1]' && red.said === plain.said && J(red.n) === '[1,true,3]', 'asked ahead, the answers are the same and no record is gone through for them again; RED (what was found is not kept): once more for each', { plain: plain.n, ahead: ahead.n, red: red.n });
      const sm = readerOver(CONV.slice(), RINGS.asks); sm.chatStatus(); looks = 0; sm.chatStatus(); const kept = looks; sm._again = !sm._again; sm.chatStatus();
      ok(kept === 0 && looks === 1, 'the same records known to hold one twice are asked anew: which one is the newest is another question then', { kept, looks });
      const none = readerOver(CONV.slice(), RINGS.none), walked = { n: 0 }; none.chatStatus(); none._pendingPerms = {}; none._all = new Proxy(none._all, { get: (t, k) => { if (k === Symbol.iterator) walked.n++; return t[k]; } });
      const free = J(none.activePendingPermissions()), of0 = walked.n; none._pendingPerms = { x: { request_id: 'r-x' } }; const one = Object.keys(none.activePendingPermissions());
      ok(free === '{}' && of0 === 0 && J(one) === '["x"]' && walked.n === 1, 'nobody was asked for a permission: no record is gone through to say so; one was: all of them', { free, of0, one, walked: walked.n });
    } finally { ONCE.newestBy = real; }
  }

  console.log('§2 the kept facts and what the worker read since, joined at every record');
  {
    const bad = [], back = [];
    const whole = J(answers(readerOver(CONV.slice(), RINGS.asks)));
    for (let k = 0; k <= LONG; k++) {
      const joined = TF.thin(CONV.slice(0, k)).list.concat(TF.thin(CONV.slice(k)).list);
      if (J(answers(readerOver(joined, RINGS.asks))) !== whole) bad.push(k);
      if (!k) continue;
      const half = TF.thin(CONV.slice(0, k), { partial: true }).list.slice(0, k - 1);   // the line half written is read again: its record goes
      if (J(answers(readerOver(half.concat(TF.thin(CONV.slice(k - 1)).list), RINGS.asks))) !== whole) bad.push(`${k} (its last line read again)`);
      if (!same(answers(readerOver(half, RINGS.asks)), answers(readerOver(CONV.slice(0, k - 1), RINGS.asks)))) back.push(k);
    }
    ok(bad.length === 0, `${2 * LONG + 1} joins: the answers of the whole (a call above the join and its answer below it among them)`, bad);
    ok(back.length === 0, `a last line that turned out to be no record: the answers of the records before it, at every length`, back);
    const slid = []; for (let d = 1; d < LONG; d++) if (!same(answers(readerOver(TF.thin(CONV).list.slice(d), RINGS.asks)), answers(readerOver(CONV.slice(d), RINGS.asks)))) slid.push(d);
    ok(slid.length === 0, `the head of a long tail let go as the file grows: the answers of what is left, at every record`, slid);
  }

  console.log('§3 RED: a field left out of the thin record is an answer that differs');
  {
    const LEFT_OUT = [
      ['the uuids of sends the CLI merged', '    if (Array.isArray(m.mergedSendUuids)) t.mergedSendUuids = W(m.mergedSendUuids);\n', ''],
      ['the uuid of a queued message', "      if (typeof m.attachment.source_uuid === 'string') a.source_uuid = S(m.attachment.source_uuid);\n", ''],
      ['the block that names the model asked', "      if (b.type === 'fallback') { out.push(W(b)); continue; }\n", ''],
      ['the text of an answer that launches or makes', '        if (ack) t.content = S(ack);\n        else if', '        if (ack) { /* left out */ }\n        else if'],
      ['the notice queued beside the turn', "    if (type === 'queue-operation') { const c = notificationOf(m.content); if (c) t.content = S(c); }\n", ''],
      ['the last usage', "        if (holds('usage', i)) { if (g.usage) w.usage = W(g.usage); }\n", ''],
      ['the model that served', "(holds('usage', i) || holds('model', i)) && g.model !== undefined", 'false'],
      ['the task a stream record tells', '      if (m.tool_use_id || m.task_id != null) {', '      if (false) {'],
      ['a stream record that names its task alone', '      if (m.tool_use_id || m.task_id != null) {', '      if (m.tool_use_id) {'],
      ['the mark of a helper that waits', ", 'status', 'waiting_on_agents']", ", 'status']"],
      ['a stop of a helper that waits', ' if (m.patch && m.patch.status !== undefined) t.patch = { status: m.patch.status };', ''],
      ['the task a notice names', "[['task-id', n.task], ", '['],
      ['a notice that gives no status', "['status', n.status]", "['status', n.status || 'completed']"],
      ['the calls a message answers', "        w.content = typeof g.content === 'string' ? S(notificationOf(g.content)) : Array.isArray(g.content) ? answersOf(g.content) : g.content == null ? g.content : NONE;", "        w.content = typeof g.content === 'string' ? S(notificationOf(g.content)) : g.content == null ? g.content : NONE;"],
      ['the newest finished record beside a half line', 'const n = records.length, end = partial ? n - 1 : n;', 'const n = records.length, end = n;'],
      ['a record\'s uuid', "    if (m.uuid) t.uuid = typeof m.uuid === 'string' ? S(m.uuid) : m.uuid;\n", ''],
      ['a record\'s time', "    if (m.timestamp != null) t.timestamp = typeof m.timestamp === 'string' ? S(m.timestamp) : m.timestamp;\n", ''],
      ['a message\'s id', "      if (g.id) w.id = typeof g.id === 'string' ? S(g.id) : g.id;\n", ''],
      ['the hub\'s own marks', "    for (const k of ['msgId', '_fromWebui', 'webui_copy']) if (m[k] !== undefined) t[k] = m[k];", ''],
      ['a source named beside another type', "    if (m.attachment && typeof m.attachment === 'object') {", "    if (type === 'attachment' && m.attachment && typeof m.attachment === 'object') {"],
      ['the stream\'s results and answers', "    if (type === 'result' || type === 'control_request' || type === 'control_response' || type === 'control_cancel_request') return W(m);\n", ''],
      ['the stream\'s first frame and its commands', "    if (type === 'system' && (m.subtype === 'init' || m.subtype === 'commands_changed')) return W(m);\n", ''],
      ['what a helper was sent for', "return { description: cut(String(p.description || ''), 120) };", "return { description: '' };"],
      ['what a shell runs', "return { description: cut(String(p.description || p.command || ''), 120) };", "return { description: '' };"],
      ['a workflow\'s name in its own script', "return { name: flat(cut(String(workflowNameFromAck(p, '') || ''), ACK_MAX)) };", "return { name: '' };"],
      ['a new step\'s words', "name === 'TaskCreate' ? ['subject', 'activeForm'] :", "name === 'TaskCreate' ? [] :"],
      ['a step\'s move', "['taskId', 'status', 'subject', 'activeForm']", "['taskId']"],
      ['the newest list of steps', "(hasTodos(b) && holds('todos', i))", 'false'],
      ['the order of an answer\'s lines', 'parts.sort((a, b) => a.at - b.at).map', 'parts.map'],
      ['the notice a queued command carries', '      if (p) a.prompt = S(p);\n', ''],
      ['the notice a person\'s record carries', "w.content = typeof g.content === 'string' ? S(notificationOf(g.content)) :", "w.content = typeof g.content === 'string' ? '' :"],
      ['the kind of a system record', "      if (m.subtype !== undefined) t.subtype = typeof m.subtype === 'string' ? N(m.subtype) : m.subtype;\n", ''],
      ['the type of a record', '    const t = { type };\n', '    const t = {};\n'],
      ['a call\'s id', "const t = { type: 'tool_use', id: typeof b.id === 'string' ? S(b.id) : b.id };", "const t = { type: 'tool_use' };"],
      ['a call\'s name', 'if (kept) { t.name = N(b.name); ', 'if (kept) { '],
      ['the call an answer answers', "const t = { type: 'tool_result', tool_use_id: typeof b.tool_use_id === 'string' ? S(b.tool_use_id) : b.tool_use_id };\n      const use = uses.get(t.tool_use_id);", "const t = { type: 'tool_result' };\n      const use = uses.get(b.tool_use_id);"],
    ];
    const wholeSays = new Map();   // the whole records' answers, asked once a list, ring and length
    const says = (name, ring, k) => { const key = `${name} ${ring} ${k}`; if (!wholeSays.has(key)) wholeSays.set(key, J(answers(readerOver(LISTS[name].slice(0, k), RINGS[ring])))); return wholeSays.get(key); };
    /** the first length at which the thin records of the module copy `M` answer otherwise (its last line half written, then taken back) */
    const firstOther = (M) => {
      for (const name of Object.keys(LISTS)) for (const ring of Object.keys(RINGS)) for (let k = 1; k <= LISTS[name].length; k++) {
        const list = M.thin(LISTS[name].slice(0, k), { partial: true }).list;
        if (J(answers(readerOver(list, RINGS[ring]))) !== says(name, ring, k) || J(answers(readerOver(list.slice(0, k - 1), RINGS[ring]))) !== says(name, ring, k - 1)) return `${k} record(s) of ${name === 'CONV' ? 'the conversation' : 'the second list'}, the ring «${ring}»`;
      }
      return null;
    };
    ok(firstOther(TF) === null, 'CONTROL: nothing left out, no length answers otherwise');
    LEFT_OUT.forEach(([what, from, to], x) => {
      const first = firstOther(MC.load('src/tail-facts.js', anchored(TFSRC, from, to, what), `left-out-${x}`));
      ok(first !== null, `RED (${what}): an answer differs, first at ${first}`);
    });
  }

  console.log('§4 a load, ten re-attaches and ten refreshes of Properties: one read of the tail');
  const storeWas = { t: H.store.warmTranscript, s: H.store.warmTaskState, g: H.store.letTailGo };
  /** one hub over the store module `S` and the service module `T`: the real attach handler and the real service on one map of sessions, one
   *  page's socket at a time. `atWait.side`: what happens while a reader's side file is awaited */
  const hub = (S = SS, { T = TSM } = {}) => {
    H.store.warmTranscript = S.warmSessionJsonlAsync; H.store.warmTaskState = S.warmSessionJsonlAsync; H.store.letTailGo = S.letTailGo;
    const atWait = { side: null };
    const sessions = new Map(), createSessionMessages = (s, id, o = {}) => { const sm = new S.SessionMessages(s, id, { buffersDir: BUF, permissionModes: ['default'], ...o }); if (atWait.side) sm.loadWrapperMeta = atWait.side; return sm; };
    S.setFactsStanding(() => ENF.loadedOf(sessions));
    const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, BUFFERS_DIR: BUF, SOCKETS_DIR: BUF, fs, path, os: require('node:os'), telemetry: { record() { } }, serverNotice() { }, activeSessionsPayload: () => [], resizeSessionToMin() { },
      broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => null, writeSessionMeta() { }, readLayouts: () => ({}), writeLayouts() { }, createSessionMessages }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
    const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
    WSH.registerWsHandler(wss, ctx);
    const svc = T.createTranscriptService({ activeSessions: sessions, createSessionMessages, hosts: null });
    const born = (sid, x = {}) => { const s = sessionOf(sid, RINGS.asks, { _normalizer: createMessageManager('claude', sid), _historyLoaded: false, _normEpoch: 1788550000000, ...x }); sessions.set(sid, s); return s; };
    const attach = async (sid) => {
      const h = {}, frames = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => frames.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
      wss.clients.add(sock); on.connection(sock);
      await h.message(J({ type: 'attach', sessionId: sid }));
      await until(() => frames.some((f) => f.type === 'attached' && f.sessionId === sid));
      return frames.find((f) => f.type === 'attached' && f.sessionId === sid) || null;
    };
    const properties = async (sid) => { const ref = { backend: 'claude', sessionId: sid, cwd: CWD }; return { ...(await svc.status(ref)), todos: await svc.taskState(ref) }; };
    return { sessions, svc, born, attach, properties, S, atWait };
  };
  /** what a reader of the file as it stands answers, whole, in a store of its own */
  const FRESH = MC.load('src/session-store.js', SSRC, 'a-store-of-its-own', { same: true });
  const truth = async (sid, buffer = RINGS.asks) => {
    FRESH.jsonlCacheClear(); await FRESH.warmSessionJsonlAsync(sid, CWD);
    const sm = new FRESH.SessionMessages(sessionOf(sid, buffer), sid, { buffersDir: BUF, permissionModes: ['default'] }); sm.raw();
    return { chatStatus: sm.chatStatus(), taskState: sm.taskState(), asks: sm.activePendingPermissions(), drawn: answers(sm).drawn };
  };
  const word = (f) => (f ? J({ m: f.chatStatus && f.chatStatus.model, u: f.chatStatus && f.chatStatus.lastUsage, cw: f.chatStatus && f.chatStatus.contextWindow, sc: f.chatStatus && f.chatStatus.slashCommands, st: f.taskState }) : 'none');
  const readyWith = async (sid, recs = CONV) => { fs.writeFileSync(fileOf(sid), linesOf(recs)); handsOf(sid); await HANDED.warm([sid], { dir: BUF }); };
  const round = async (HB, sid, { grow = null } = {}) => {
    const r = { load: 0, after: 0, wrong: [], hits: [], undelivered: 0, parsed: 0, grown: 0 };
    asked = []; parsed = 0;
    HB.born(sid);
    const first = await HB.attach(sid);
    r.loaded = HB.sessions.get(sid)._historyLoaded === true && !!first && Array.isArray(first.messages) && first.messages.length > 0;
    r.gone = await until(() => !HB.S.jsonlHas(sid), 3000);
    r.load = tails(); r.loadParsed = parsed; r.size = fs.statSync(fileOf(sid)).size;
    asked = []; parsed = 0;
    for (let k = 0; k < 10; k++) {
      if (grow) { const more = linesOf(grow(k)); fs.appendFileSync(fileOf(sid), more); r.grown += Buffer.byteLength(more); }
      const got = await counted(async () => ({ frame: await HB.attach(sid), props: await HB.properties(sid) }));
      r.hits.push(...got.hits);
      r.asks = (r.asks || 0) + asked.length; r.after += tails(); r.parsed += parsed; asked = []; parsed = 0;
      const t = await truth(sid); asked = []; parsed = 0;
      const { frame, props } = got.out;
      if (word(frame) !== word(t) || J(frame && frame.pendingPermissions) !== J(t.asks)) r.wrong.push(`attach ${k}`);
      if (word(props) !== word(t) || J(props.todos) !== J(t.taskState)) r.wrong.push(`Properties ${k}`);
      if (frame && frame.messages.some((m) => m && m.queueState === 'undelivered')) r.undelivered++;
      r.last = { frame, props, t };
    }
    return r;
  };
  try {
    const A = hub(), a = sidOf(2);
    await readyWith(a);
    const r = await round(A, a);
    ok(r.loaded && r.gone && r.load === 1 && r.after === 0 && r.parsed === 0 && r.loadParsed === r.size,
      `the load reads the tail once (${r.loadParsed} of its ${r.size} bytes); ten re-attaches and ten refreshes read none of it (${r.after} reads, ${r.parsed} bytes parsed; ${r.asks} questions to the worker)`, { load: r.load, after: r.after, loaded: r.loaded, gone: r.gone, parsed: r.parsed });
    ok(r.wrong.length === 0, 'every one of them answers what a reader of the whole file answers: the status, the open ask, the steps and tasks', { wrong: r.wrong, frame: word(r.last.frame), truth: word(r.last.t) });
    ok(r.hits.length === 0, 'no call to the conversation\'s folder on this thread in any of them', r.hits.slice(0, 8));
    ok(r.undelivered === 10 && r.last.t.drawn.length === 1, `the message that was never delivered stands in every re-attached window (${r.undelivered} of 10)`, r.last.t.drawn);
    ok(!SS.jsonlHas(a) && !!SS._tailFacts.of(a) && SS._tailFacts.of(a).messages.length === LONG && SS.factsStats().holding === 1, `the tail is gone from the hub, ${LONG} thin records stand in its place`, SS.factsStats());

    const b = sidOf(3), more = (k) => [
      { type: 'user', uuid: `g-${k}-1`, timestamp: at(1000 + 10 * k), message: { role: 'user', content: `more ${k}` } },
      { type: 'assistant', uuid: `g-${k}-2`, timestamp: at(1001 + 10 * k), message: { id: `msg_g${k}`, role: 'assistant', model: k % 2 ? 'claude-two' : 'claude-three', content: [{ type: 'tool_use', id: `gb-${k}`, name: 'Bash', input: { command: `sleep ${k}`, run_in_background: true } }], usage: usage(22000 + k) } },
      { type: 'user', uuid: `g-${k}-3`, timestamp: at(1002 + 10 * k), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `gb-${k}`, content: `Command running in background with ID: grown-${k}. ${PAD}` }] } },
      ...(k ? [{ type: 'user', uuid: `g-${k}-4`, timestamp: at(1003 + 10 * k), message: { role: 'user', content: `<task-notification>\n<tool-use-id>gb-${k - 1}</tool-use-id>\n<status>completed</status>\n<summary>shell ${k - 1} ended</summary>\n</task-notification>` } }] : []),
    ];
    await readyWith(b);
    const g = await round(A, b, { grow: more });
    ok(g.load === 1 && g.after === 0 && g.parsed === g.grown && g.wrong.length === 0 && g.hits.length === 0,
      `the conversation grows before each of ten rounds: what it gained is parsed once (${g.parsed} of ${g.grown} bytes), by the worker, the tail never again; every answer follows`, { load: g.load, after: g.after, parsed: g.parsed, grown: g.grown, wrong: g.wrong, hits: g.hits.slice(0, 6), frame: word(g.last.frame), truth: word(g.last.t) });
    const grownTasks = g.last.frame.taskState.tasks;
    ok(grownTasks['gb-9'] && grownTasks['gb-9'].status === 'running' && grownTasks['gb-8'].status === 'completed' && g.last.frame.chatStatus.lastUsage.input_tokens === 22009, 'a task launched in one append and ended in the next is told so, the last usage is the last append\'s', { nine: grownTasks['gb-9'], eight: grownTasks['gb-8'] });

    // a line half written, finished later: read again, never twice
    const c = sidOf(4), tailLine = J(more(3)[1]);
    await readyWith(c); A.born(c); await A.attach(c); await until(() => !SS.jsonlHas(c), 3000);
    asked = [];
    fs.appendFileSync(fileOf(c), tailLine.slice(0, 90)); const halfWay = await A.properties(c);
    fs.appendFileSync(fileOf(c), tailLine.slice(90)); const unended = await A.properties(c);
    fs.appendFileSync(fileOf(c), '\n' + J(more(3)[2]) + '\n'); const ended = await A.properties(c), tc = await truth(c);
    ok(halfWay.chatStatus.model === 'claude-two' && unended.chatStatus.model === 'claude-two' && unended.chatStatus.lastUsage.input_tokens === 22003 && word(ended) === word(tc) && ended.taskState.tasks['gb-3'].status === 'running' && SS._tailFacts.of(c).messages.length === LONG + 2,
      'a line half written, then whole without its end, then ended: read again each time, one record of it kept', { half: word(halfWay), unended: word(unended), ended: word(ended), truth: word(tc) });

    const NOFACTS = MC.load('src/session-store.js', anchored(SSRC, '  if (f && !wholeOf(id)) { const e = await factsNow(id, cwd, f, turn); if (e !== undefined) return e; }\n', '', 'the facts kept and never asked'), 'facts-not-asked');
    const d = sidOf(5); await readyWith(d);
    const n = await round(hub(NOFACTS), d);
    ok(n.load === 1 && n.after >= 10, `RED (the tail let go, its facts never asked): the ten rounds read the tail ${n.after} times more`, { load: n.load, after: n.after });
    const STAYS = MC.load('src/session-store.js', anchored(SSRC, '      if (_jsonlCache.delete(id)) _jsonlResident = Math.max(0, _jsonlResident - _jsonlBytes(whole));\n', '', 'the tail that stays'), 'tail-stays');
    const e = sidOf(6); await readyWith(e);
    const HS = hub(STAYS); HS.born(e); await HS.attach(e);
    await STAYS.letTailGo(e);
    ok(STAYS.jsonlHas(e) === true, 'RED (the entry never deleted): the tail of the drawn conversation still stands in the hub');
    const NOLET = hub({ ...SS, SessionMessages: SS.SessionMessages, letTailGo: () => false }), f = sidOf(7);
    await readyWith(f); NOLET.born(f); await NOLET.attach(f); await new Promise((res) => setTimeout(res, 50));
    ok(SS.jsonlHas(f) === true && !SS._tailFacts.of(f), 'CONTROL: it is the attach that lets it go (its word taken out, the tail of a drawn conversation stays)');
    SS.jsonlCacheClear();

    // the history released while the steps' answer waits for the reader's side file: the transcript is warmed AFTER that wait, not opened here
    const released = async (T, sid) => {
      const HB = hub(SS, { T });
      await readyWith(sid); HB.born(sid); await HB.attach(sid); const gone = await until(() => !SS.jsonlHas(sid), 3000);
      HB.atWait.side = async () => { HB.sessions.get(sid)._historyLoaded = false; await new Promise((res) => setTimeout(res, 20)); return null; };
      const got = await counted(() => HB.svc.taskState({ backend: 'claude', sessionId: sid, cwd: CWD }));
      const opened = got.hits.filter((h) => h === 'openSync' || h === 'readFileSync').length; SS.jsonlCacheClear();
      return { gone, opened, tasks: Object.keys((got.out && got.out.tasks) || {}).length };
    };
    const TSRC = read('src/transcript-service.js');
    const EARLIER = MC.load('src/transcript-service.js', anchored(anchored(TSRC, '    const live = liveSession(r);\n    const sm = await sideFileOf(', '    await taskWarmOf(r);\n    const live = liveSession(r);\n    const sm = await sideFileOf(', 'the warm before the side file'),
      '    else await taskWarmOf(r); // B-299b A2: GET', '    // B-299b A2: GET', 'no warm after it'), 'warm-before-the-wait');
    const after = await released(TSM, sidOf(8)), before = await released(EARLIER, sidOf(9));
    ok(after.gone && after.opened === 0 && after.tasks === 7, 'a history released while its steps are asked: the transcript is warmed after the last wait, never opened on this thread', after);
    ok(before.gone && before.opened > 0 && before.tasks === 7, `RED (warmed before that wait): the transcript is opened and parsed on this thread (${before.opened})`, before);
  } finally { H.store.warmTranscript = storeWas.t; H.store.warmTaskState = storeWas.s; H.store.letTailGo = storeWas.g; }

  console.log('§5 who never reads the facts, what keeps a tail, and what the facts cannot follow');
  {
    const A = hub(), a = sidOf(20);
    await readyWith(a); A.born(a); await A.attach(a); await until(() => !SS.jsonlHas(a), 3000);
    const sm = new SS.SessionMessages(A.sessions.get(a), a, { buffersDir: BUF, permissionModes: [] });
    asked = [];
    const thin = await sm.rawAsync({ statusOnly: true }), status = J(sm.chatStatus()), thinUser = thin.some((m) => m && m.message && J(m.message).includes(PAD.slice(0, 40)));
    const none = tails();
    const whole = await sm.rawAsync(), text = whole.some((m) => m && m.message && J(m.message).includes(PAD.slice(0, 40)));
    const twiceIn = (list) => { const ids = list.map((m) => m && m.uuid).filter(Boolean); return ids.length - new Set(ids).size; }, wroteAgain = twiceIn(thin), left = twiceIn(whole);   // what a resume wrote again: the facts keep both places, the records handed on hold each once (src/read-once.js)
    ok(!thinUser && none === 0 && text && wroteAgain === 4 && whole.length === thin.length - wroteAgain && left === 0 && J(sm.chatStatus()) === status && sm.search('first question').length === 1, 'one reader asked for a status, then for the records: the records are whole ones, read from the file, each once, the status the same', { none, thin: thin.length, whole: whole.length, wroteAgain, left });
    const readerOf = () => new SS.SessionMessages(A.sessions.get(a), a, { buffersDir: BUF, permissionModes: [] });
    const wentAgain = await SS.letTailGo(a), sm2 = readerOf(), first2 = J(await sm2.rawAsync({ statusOnly: true }));
    ok(wentAgain && !first2.includes(PAD.slice(0, 40)) && J(sm2.raw()).includes(PAD.slice(0, 40)) && sm2.tail(1).length === 1, '…and one that asks them with no word before (raw, tail) parses the file too, never the facts');
    // one reader asked both ways at once, its status answered while the records are still read
    await SS.letTailGo(a);
    const both = readerOf(); let thinMeanwhile = false;
    standIn = (op, payload, opts) => (['boundedParsedPage', 'jsonlTail', 'boundedParsed'].includes(op) ? until(() => both._thin === true, 3000).then((x) => { thinMeanwhile = thinMeanwhile || x; standIn = null; return realCall(op, payload, opts); }) : undefined);
    let recs2, quick; try { [recs2, quick] = await Promise.all([both.rawAsync(), both.rawAsync({ statusOnly: true })]); } finally { standIn = null; }
    ok(thinMeanwhile && !J(quick).includes(PAD.slice(0, 40)) && J(recs2).includes(PAD.slice(0, 40)) && both._thin === false, 'one reader asked for its records and for its status at once: the status from the facts, the records from the file');
    const LEAKS = MC.load('src/session-store.js', anchored(SSRC, '  _letFactsGo(all = false) { if (!this._thin && !all) return;', '  _letFactsGo() { return;', 'whole records from the facts'), 'facts-leak');
    LEAKS.setFactsStanding(() => ENF.loadedOf(A.sessions)); await LEAKS.warmSessionJsonlAsync(a, CWD); await LEAKS.letTailGo(a);
    const smx = new LEAKS.SessionMessages(A.sessions.get(a), a, { buffersDir: BUF, permissionModes: [] }); await smx.rawAsync({ statusOnly: true });
    ok(!J(smx.raw()).includes(PAD.slice(0, 40)), 'RED (a reader that keeps what it answered a status from): its records are the thin ones');
    const stopped = new SS.SessionMessages(sessionOf(a), a, { buffersDir: BUF, permissionModes: [] });
    ok(J(await stopped.rawAsync({ statusOnly: true })).includes(PAD.slice(0, 40)), 'a conversation whose history no window loaded: its status is read from the whole records, as before');

    const ws = { readyState: 1 }, b = sidOf(21);
    await readyWith(b); A.born(b);
    SS.noteJsonlView(ws, b, 'view-1'); SS.noteJsonlView(ws, b, 'view-2');
    await A.attach(b); const kept = await SS.letTailGo(b);
    ok(kept === false && SS.jsonlHas(b), 'a history window open on the conversation keeps its tail');
    SS.dropJsonlView(ws, 'view-1'); await SS.letTailGo(b);
    ok(SS.jsonlHas(b), '…one of two closed: it stays');
    SS.dropJsonlView(ws, 'view-2');
    ok(await until(() => !SS.jsonlHas(b), 3000) && !!SS._tailFacts.of(b), '…the last one closed: it goes, its facts stay');

    // rewritten in its place (a rewind's new file), then gone, then refused
    asked = [];
    fs.rmSync(fileOf(b)); fs.writeFileSync(fileOf(b), linesOf(CONV.slice(0, 30)));
    const p1 = await A.properties(b), once = tails(), t1 = await truth(b), after1 = SS.factsStats();
    ok(once === 1 && word(p1) === word(t1) && J(p1.chatStatus.lastUsage) !== J((await truth(a)).chatStatus.lastUsage) && await until(() => !SS.jsonlHas(b), 3000) && SS._tailFacts.of(b).messages.length === 30, 'a file written anew under the conversation: the facts do not follow it, the tail is read once more and let go again', { once, got: word(p1), truth: word(t1), after1 });
    asked = []; const p2 = await A.properties(b);
    ok(word(p2) === word(t1) && tails() === 0, '…and the next refresh reads its facts again');
    const refuses = () => Promise.reject(Object.assign(new Error('its worker ended'), { status: 503, code: 'worker_exit' }));   // every op: a pool that lost its workers
    standIn = refuses;
    let p3; try { fs.appendFileSync(fileOf(b), linesOf(CONV.slice(30))); p3 = await A.properties(b); } finally { standIn = null; }
    ok(word(p3) === word(p2) && !SS.jsonlHas(b), 'the reader\'s pool refuses: the status as it stood, nothing of the file parsed here', { got: word(p3), was: word(p2) });
    await until(() => !CX.poolRefusing(), 3000);
    const p4 = await A.properties(b), t4 = await truth(b);
    ok(word(p4) === word(t4) && word(p4) !== word(p3), '…and once it answers again the status is the file\'s', { got: word(p4), truth: word(t4) });
    fs.rmSync(fileOf(b));
    const p5 = await A.properties(b);
    ok(!SS._tailFacts.of(b) && J((p5.chatStatus || {}).lastUsage || null) !== J(t4.chatStatus.lastUsage), 'the file gone: its facts go with it, the status says no more than the output ring holds', { status: p5.chatStatus });

    // a reader that refuses this very file: nobody could follow it, its tail stays
    const g = sidOf(22), refusedWas = CX.fileRefused; let stays;
    await readyWith(g); A.born(g); await SS.warmSessionJsonlAsync(g, CWD);
    CX.fileRefused = (fp) => fp === fileOf(g) || refusedWas(fp);
    try { stays = await SS.letTailGo(g); } finally { CX.fileRefused = refusedWas; }
    ok(stays === false && SS.jsonlHas(g) && await SS.letTailGo(g) === true && !SS.jsonlHas(g), 'a file the reader refuses keeps its tail; once it is read again the tail goes');

    // more gained than one answer of the worker carries: the tail is read once, in the warm's pages
    asked = [];
    fs.appendFileSync(fileOf(g), linesOf([{ type: 'user', uuid: 'long-1', timestamp: at(2000), message: { role: 'user', content: 'x'.repeat(TF.APPEND_MAX) } }, { type: 'assistant', uuid: 'long-2', timestamp: at(2001), message: { id: 'msg_long', role: 'assistant', model: 'claude-two', content: [{ type: 'text', text: 'read' }], usage: usage(30000) } }]));
    A.sessions.get(g)._historyLoaded = true;
    const pg = await A.properties(g), ng = tails(), tg = await truth(g);
    ok(ng === 1 && word(pg) === word(tg) && pg.chatStatus.lastUsage.input_tokens === 30000 && await until(() => !SS.jsonlHas(g), 3000) && SS._tailFacts.of(g).messages.length === LONG + 2, `more than ${TF.APPEND_MAX / 1048576} MiB gained at once: the tail is read once more, its facts kept again`, { ng, got: word(pg), truth: word(tg) });

    // a file that refuses a read is told in the journal, once a conversation; a page that waits is told once it is read again
    const said = [], warnWas = console.warn, told = [], off = SS.onHistoryReadable((x) => told.push(x));
    console.warn = (...x) => { said.push(x.join(' ')); };
    standIn = (op) => (op === 'tailFacts' ? Promise.reject(Object.assign(new Error('EACCES: permission denied, open'), { code: 'EACCES' })) : undefined);
    let q1; try { q1 = await A.properties(g); await until(() => !SS.jsonlHas(g), 3000); await A.properties(g); } finally { standIn = null; console.warn = warnWas; }
    ok(said.filter((x) => x.includes(g) && x.includes('EACCES')).length === 1 && word(q1) === word(tg), 'a transcript that cannot be followed is told in the journal with its raw code, once a conversation; its tail answers', said.slice(0, 4));
    await until(() => !SS.jsonlHas(g), 3000); SS.noteAwaiting(g); asked = []; told.length = 0;
    await A.properties(g); off();
    ok(told.includes(g) && tails() === 0, 'a page that waits for this conversation is told once its facts could be read');

    // no transcript yet: as many looks for one as a conversation no window loaded
    const looks = async (n, loaded) => (await counted(() => new SS.SessionMessages(sessionOf(sidOf(n), '', { _historyLoaded: loaded }), sidOf(n), { buffersDir: BUF, permissionModes: [] }).rawAsync({ statusOnly: true }))).hits;
    await looks(23, false);
    const plain = await looks(24, false), loadedNone = await looks(25, true);
    ok(plain.length > 0 && J(plain) === J(loadedNone), `no transcript yet: a loaded conversation's status looks for one ${loadedNone.length} time(s) on this thread, as any other's`, { plain, loadedNone });

    // the journal: facts that cannot be followed and a transcript the parse cannot read are two lines, each told once
    const hears = async (fn) => { const lines = [], was = console.warn; console.warn = (...x) => { lines.push(x.join(' ')); }; try { await fn(); } finally { console.warn = was; } return lines; };
    const drawn = async (HB, sid) => { await readyWith(sid); HB.born(sid); await HB.attach(sid); return until(() => !HB.S.jsonlHas(sid), 3000); };
    const failsWith = (e) => (op) => (op === 'tailFacts' ? Promise.reject(e) : undefined);
    const bothFail = async (S, sid) => {
      const HB = hub(S), real = fs.statSync;
      await drawn(HB, sid);
      return (await hears(async () => {
        standIn = failsWith(Object.assign(new Error('EACCES: permission denied, open'), { code: 'EACCES' }));
        try { await HB.properties(sid); } finally { standIn = null; }
        await until(() => !S.jsonlHas(sid), 3000);
        fs.statSync = function (p, ...x) { if (p === fileOf(sid)) throw Object.assign(new Error('EIO: i/o error, stat'), { code: 'EIO' }); return real.call(this, p, ...x); };
        try { new S.SessionMessages(HB.sessions.get(sid), sid, { buffersDir: BUF, permissionModes: [] }).raw(); } finally { fs.statSync = real; }
      })).filter((x) => x.includes(sid));
    };
    const two = await bothFail(SS, sidOf(27));
    ok(two.length === 2 && /could not be followed: EACCES$/.test(two[0]) && /could not be read: EIO$/.test(two[1]), 'its facts could not be followed, later the file itself could not be read: the journal has both lines, each with its raw code', two);
    const ONEMARK = MC.load('src/session-store.js', anchored(SSRC, 'const k = `${line} ${id}`;', 'const k = id;', 'one mark for every line'), 'one-mark');
    const lone = await bothFail(ONEMARK, sidOf(28));
    ok(lone.length === 1 && lone[0].includes('EACCES'), 'RED (one mark for the two): the file that could not be read is never told', lone);
    const B = hub(), e = sidOf(29), WORDS = 'the words of a failure', thinnerWas = TF.thinner;
    await drawn(B, e);
    let stayed;
    const nameless = (await hears(async () => {
      standIn = failsWith(new Error(WORDS)); try { await B.properties(e); await until(() => !SS.jsonlHas(e), 3000); } finally { standIn = null; }
      await SS.warmSessionJsonlAsync(e, CWD);
      TF.thinner = () => { throw new Error(WORDS); }; try { stayed = [await SS.letTailGo(e), await SS.letTailGo(e), SS.jsonlHas(e)]; } finally { TF.thinner = thinnerWas; }
    })).filter((x) => x.includes(e));
    ok(nameless.length === 2 && /could not be followed: an error$/.test(nameless[0]) && /stays: an error$/.test(nameless[1]) && !nameless.join('').includes(WORDS) && J(stayed) === J([false, false, true]) && await SS.letTailGo(e) === true,
      'facts that cannot be followed, then a tail that cannot be made thin, of one conversation: both told, each once, with no code as «an error» and never by the message; that tail stays, and goes at the next ask', { nameless, stayed });

    // the reader's bound for this ask: a worker that stands still in the very file past it (a hundredth of it here)
    const h = sidOf(31), lock = new SharedArrayBuffer(4); let sentWith = 'not asked';
    await drawn(B, h); const h0 = await B.properties(h);
    fs.appendFileSync(fileOf(h), linesOf([{ type: 'assistant', uuid: 'late-1', timestamp: at(2500), message: { id: 'msg_late', role: 'assistant', model: 'claude-two', content: [{ type: 'text', text: 'late' }], usage: usage(40000) } }]));
    asked = [];
    standIn = (op, payload, opts) => { if (op !== 'tailFacts') return undefined; sentWith = opts; return realCall('__hold', { fp: payload.fp, sab: lock, ms: 20000 }, { timeoutMs: pool.timeouts.tailFacts / 100 }); };
    let h1; try { h1 = await B.properties(h); } finally { standIn = null; Atomics.store(new Int32Array(lock), 0, 1); Atomics.notify(new Int32Array(lock), 0); }
    const sends = asked.filter((x) => x === 'tailFacts').length;
    ok(pool.timeouts.tailFacts === 20000 && pool.timeouts.tailFacts < pool.timeouts.jsonlTail && sentWith === undefined, `what a transcript gained is asked under a bound of its own, ${pool.timeouts.tailFacts / 1000} s (a whole tail's: ${pool.timeouts.jsonlTail / 1000} s)`, sentWith);
    ok(sends === 1 && tails() === 0 && CX.fileStorageHung(fileOf(h)) && word(h1) === word(h0) && !SS.jsonlHas(h), 'the bound run out in this very file: the file is the storage\'s, the status answers as it stood, its tail is not asked, nor the file a second time', { sends, tails: tails(), got: word(h1), was: word(h0) });
    await until(() => !CX.poolRefusing(), 3000);

    // letting go, at its edges
    const m = sidOf(35), n = sidOf(36); await readyWith(m); await readyWith(n);
    const none3 = [await SS.letTailGo(''), await SS.letTailGo(null), await SS.letTailGo(m)];
    const warm = SS.warmSessionJsonlAsync(m, CWD), going = SS.letTailGo(m), joined = SS.letTailGo(m) === going, waited = await going; await warm;
    ok(J(none3) === J([false, false, false]) && joined && waited === true && !SS.jsonlHas(m) && SS._tailFacts.of(m).messages.length === LONG, 'no conversation named, none held: nothing goes; asked while its tail is being read: it goes once that read has ended, and a second ask joins the first', { none3, joined, waited });
    const NOWAIT = MC.load('src/session-store.js', anchored(SSRC, '      if (warming.length) { await Promise.all(warming.map((w) => w.catch(() => false))); continue; }\n', '', 'the read in flight not waited for'), 'no-wait');
    let answer, wentN; const held = new Promise((r) => { answer = r; });   // the read answers only once that is known
    standIn = (op, payload, opts) => (['boundedParsedPage', 'jsonlTail', 'boundedParsed'].includes(op) ? held.then(() => realCall(op, payload, opts)) : undefined);
    const warmN = NOWAIT.warmSessionJsonlAsync(n, CWD); try { wentN = await NOWAIT.letTailGo(n); } finally { standIn = null; answer(); } await warmN;
    ok(wentN === false && NOWAIT.jsonlHas(n), 'RED (the read in flight not waited for): the tail it brings stays');
    /** its tail let go while the file gains a record in each of the first `times` portions of work */
    const movesOn = async (times) => {
      let made = 0; const warms = [];
      await SS.warmSessionJsonlAsync(m, CWD);
      TF.thinner = (recs, o) => { if (made++ < times) { fs.appendFileSync(fileOf(m), linesOf([{ type: 'user', uuid: `on-${times}-${made}`, timestamp: at(3000 + made), message: { role: 'user', content: 'said meanwhile' } }])); warms.push(SS.warmSessionJsonlAsync(m, CWD).catch(() => false)); } return thinnerWas(recs, o); };
      try { return { went: await SS.letTailGo(m), made }; } finally { TF.thinner = thinnerWas; await Promise.all(warms); }
    };
    const once1 = await movesOn(1), held1 = SS._tailFacts.of(m).messages.length;
    ok(once1.went === true && once1.made === 2 && held1 === LONG + 1 && !SS.jsonlHas(m), 'the file gained a record while its tail was made thin: made thin again, the kept facts hold the new record', { ...once1, held1 });
    const always = await movesOn(Infinity), stands1 = SS.jsonlHas(m), later = await SS.letTailGo(m);
    ok(always.went === false && always.made > 1 && stands1 && later === true && SS._tailFacts.of(m).messages.length === LONG + 1 + always.made, `a conversation that never stops: given up after ${always.made} tries, its tail stands; the next ask lets it go`, always);

    // the bound of all the facts together, in a copy where it holds two and a half of these conversations
    const each = TF.thin(CONV).bytes, SMALL = MC.load('src/session-store.js', anchored(SSRC, 'const FACTS_MAX_BYTES = 128 * 1024 * 1024', `const FACTS_MAX_BYTES = ${Math.floor(2.5 * each)}`, 'room for two and a half conversations'), 'small-bound');
    const Q = hub(SMALL), trio = [32, 33, 34].map(sidOf);
    await drawn(Q, trio[0]); await drawn(Q, trio[1]); const pair = SMALL.factsStats();
    await Q.properties(trio[0]);   // asked: the second one is now the longest unasked
    await drawn(Q, trio[2]); const full3 = SMALL.factsStats(), here = trio.map((s) => !!SMALL._tailFacts.of(s));
    asked = []; const back1 = await Q.properties(trio[1]), read1 = tails();
    ok(pair.holding === 2 && pair.pushedOut === 0 && full3.holding === 2 && full3.pushedOut === 1 && full3.bytes <= 2.5 * each && J(here) === J([true, false, true]) && read1 === 1 && word(back1) === word(await truth(trio[1])),
      'past the bound of them all the facts longest unasked go, those asked just before stand; the next ask of the one that went reads its tail once', { pair, full3, here, read1 });
    H.store.warmTranscript = storeWas.t; H.store.warmTaskState = storeWas.s; H.store.letTailGo = storeWas.g;
  }

  console.log('§6 the heap before and after, and who keeps facts');
  {
    SS.jsonlCacheClear(); SS.setFactsStanding(null);
    v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
    const heap = () => { gc(); gc(); return process.memoryUsage().heapUsed; };
    const big = sidOf(40), recs = [];
    for (let k = 0; k < 40; k++) for (const x of CONV) recs.push({ ...x, uuid: `${x.uuid}-${k}`, ...(x.message && x.message.id ? { message: { ...x.message, id: `${x.message.id}-${k}` } } : {}) });
    const rows = recs.length; fs.writeFileSync(fileOf(big), linesOf(recs)); recs.length = 0;
    // THE HEAP IS READ ONCE THE LIST ITSELF IS GONE, said by a WeakRef to it, never at the answer: the engine may hold what a function it has
    // just run worked on for a while longer and lets it go by itself (Node 22 in the whole tier of a train: the tail still counted at the
    // answer, both zones, every try; Node 24: not). Nothing of the product is called while this waits, so what the PRODUCT holds stands to the
    // end of the wait: the red copy keeps the tail, and is told by the list and by the heap
    const turn = () => new Promise((r) => { setImmediate(r); });
    const stands0 = (ref) => ref.deref() !== undefined;   // in a call of its own: no frame that waits holds the list it asked about
    const goneAfter = async (ref, ms = 5000) => { for (let k = 1, t0 = performance.now(); ; k++) { await turn(); gc(); if (!stands0(ref)) return k; if (performance.now() - t0 > ms) return 0; } };   // → the turns of the loop it took; 0 = it stands
    const mb = (n) => (n / 1048576).toFixed(2);
    const size = fs.statSync(fileOf(big)).size;
    const goes = async (S, ms) => {
      for (let k = 0; k < 3; k++) { await turn(); gc(); }
      const h0 = heap(); await S.warmSessionJsonlAsync(big, CWD);
      const h1 = heap(), live1 = S.jsonlCacheCensus()[1].bytes, tail = (() => new WeakRef(S.parseSessionJsonl(big, CWD)))();
      const went = await S.letTailGo(big), turns = await goneAfter(tail, ms);
      return { went, turns, h0, h1, h2: heap(), live1, live2: S.jsonlCacheCensus()[1].bytes, facts: S.factsStats() };
    };
    const g = await goes(SS), whole = g.h1 - g.h0, left = g.h2 - g.h0;
    ok(g.went === true && g.turns > 0 && whole > size && left < whole / 2, `a transcript of ${mb(size)} MB (${rows} records): the heap holds ${mb(whole)} MB of it with its tail, ${mb(left)} MB with its facts (the tail's list gone ${g.turns} turn(s) of the loop after the answer)`, g);
    ok(g.live2 < g.live1 / 2 && g.live2 >= g.facts.bytes && g.facts.bytes > left / 4 && g.facts.bytes < left * 4, `the census says it: ${mb(g.live1)} MB, then ${mb(g.live2)} MB; the facts' own estimate ${mb(g.facts.bytes)} MB`, g);
    const KEEPS = MC.load('src/session-store.js', anchored(SSRC, '      _factsStats.letGo++;\n', '      _factsStats.letGo++; globalThis.__vsKeptTail = whole;\n', 'the tail kept'), 'tail-kept');
    const r = await goes(KEEPS, 300); delete globalThis.__vsKeptTail; KEEPS.jsonlCacheClear();
    ok(r.went === true && r.turns === 0 && r.h1 - r.h0 > size && r.h2 - r.h0 > (r.h1 - r.h0) / 2, `RED (a store that keeps the tail): its list stands, ${mb(r.h1 - r.h0)} MB of the heap with the tail, ${mb(r.h2 - r.h0)} MB after it «went»`, r);
    // a workflow told by its script: the name found in it is a slice of it, so the twin keeps a copy of the name
    const heldBy = async (M) => {
      const g0 = heap();
      const made = () => {   // in a call of its own: a frame still open holds what it handed on (here the 8 MB of JSON)
        const records = JSON.parse(J([{ type: 'assistant', uuid: 'w-1', message: { id: 'msg_w', role: 'assistant', model: 'claude-one', content: [{ type: 'tool_use', id: 'wf-big', name: 'Workflow', input: { script: `export const meta = { name: 'a-sweep-with-a-long-name' }\n${'y'.repeat(8 * 1048576)}` } }] } }]));
        return { list: M.thin(records).list, given: new WeakRef(records) };
      };
      const { list, given } = made(), turns = await goneAfter(given);   // the records it was made of are gone, as above: what is left is the twin's
      /b(.)d/.exec('a bid');   // the engine holds the subject of its last match: another one
      const held = heap() - g0;
      return { held, turns, name: list[0].message.content[0].input.name };
    };
    const copied = await heldBy(TF), sliced = await heldBy(MC.load('src/tail-facts.js', anchored(TFSRC, 'return { name: flat(cut(', 'return { name: (cut(', 'the name as it was found'), 'name-as-found'));
    ok(copied.name === 'a-sweep-with-a-long-name' && copied.turns > 0 && copied.held < 4 * 1048576, `a run named in its own 8 MB script: its name is kept, ${mb(copied.held)} MB of the heap with it`, copied);
    ok(sliced.name === copied.name && sliced.turns > 0 && sliced.held > 4 * 1048576, `RED (the name as it was found): ${mb(sliced.held)} MB stay behind those ${sliced.name.length} characters`, sliced);
    SS.setFactsStanding(() => new Set([big])); SS.jsonlCacheTrim(Date.now());
    const stands = !!SS._tailFacts.of(big);
    SS.setFactsStanding(() => new Set()); SS.jsonlCacheTrim(Date.now());
    ok(stands && !SS._tailFacts.of(big), 'at the census tick the facts of a loaded conversation stand, those of one that ended or was released go');
    const loaded = ENF.loadedOf(new Map([['x', { _historyLoaded: true, claudeSessionId: 'c1', backendSessionId: 'b1' }], ['y', { _historyLoaded: false, claudeSessionId: 'c2' }], ['z', null]]));
    ok(J([...loaded].sort()) === J(['b1', 'c1']), 'the ids that stand: a loaded conversation\'s, under both of its names');
    ok(SS._tailFacts.FACTS_MAX_BYTES === 128 * 1024 * 1024, 'their bound: 128 MiB for all of them');
    // PRINTED, judged by nobody (r15134): what one append costs the hub's loop on a long list — the offsets copied for the worker and sent, then
    // the records' and the offsets' lists copied with the new ones behind them
    const TIMED = MC.load('src/session-store.js', anchored(anchored(anchored(SSRC, '    try { r = await C().tailFactsAsync(fp, prev, starts); }\n', '    try { const q0 = performance.now(), q = C().tailFactsAsync(fp, prev, starts); globalThis.__vsFactsCopy = performance.now() - q0; r = await q; }\n', 'the send timed'),
      '      const to = r.drop + r.kept;\n', '      const q1 = performance.now(), to = r.drop + r.kept;\n', 'the copies timed, from here'), '      carryPosFrom(entry, f.entry);\n', '      carryPosFrom(entry, f.entry); globalThis.__vsFactsCopy += performance.now() - q1;\n', '…to here'), 'timed');
    const many = sidOf(41), MANY = 100000, small = (k) => ({ type: k % 2 ? 'assistant' : 'user', uuid: `s-${k}`, timestamp: at(k), message: { ...(k % 2 ? { id: `msg_s${k}`, model: 'claude-one' } : {}), role: k % 2 ? 'assistant' : 'user', content: 'ok' } });
    { const text = []; for (let k = 0; k < MANY; k++) text.push(J(small(k))); fs.writeFileSync(fileOf(many), text.join('\n') + '\n'); }
    await TIMED.warmSessionJsonlAsync(many, CWD); const wentMany = await TIMED.letTailGo(many), took = [];
    for (let k = 0; k < 8; k++) { globalThis.__vsFactsCopy = NaN; fs.appendFileSync(fileOf(many), J(small(MANY + k)) + '\n'); await TIMED.warmSessionJsonlAsync(many, CWD, { standing: true }); took.push(globalThis.__vsFactsCopy); }
    ok(wentMany === true && TIMED.factsStats().appends === 8 && TIMED._tailFacts.of(many).messages.length === MANY + 8 && took.every((x) => x > 0), `an append to a conversation of ${MANY} records (${mb(fs.statSync(fileOf(many)).size)} MB) copies its lists on this thread: ${Math.min(...took).toFixed(2)} ms at best, ${Math.max(...took).toFixed(2)} ms at most of 8 (printed, not judged)`, took);
    delete globalThis.__vsFactsCopy; TIMED.jsonlCacheClear();
  }
  console.log('§7 a floor: the facts above it go');
  {
    const HB = hub(), nameless = CONV.map((r) => (TF.saysAsked(r) ? { ...r, message: { ...r.message, content: r.message.content.slice(1) } } : r)), startOf = (recs, k) => Buffer.byteLength(linesOf(recs.slice(0, k)));   // `nameless`: no record of it says which model a turn asked for
    SS.setFactsFloor((id) => ENF.floorOf(HB.sessions, id));
    const drawn = async (B, sid, recs) => { H.store.warmTranscript = B.S.warmSessionJsonlAsync; H.store.warmTaskState = B.S.warmSessionJsonlAsync; H.store.letTailGo = B.S.letTailGo; await readyWith(sid, recs); B.born(sid, { buffer: '' }); await B.attach(sid); return until(() => !B.S.jsonlHas(sid), 3000); };
    /** the list of a conversation begins at its record `k`: the two fields the step writes (src/server/history-floor.js) */
    const floorAt = (B, sid, recs, k, over = {}) => { const st = fs.statSync(fileOf(sid)); Object.assign(B.sessions.get(sid), { _historyFloor: { at: k }, _residentStart: { ino: st.ino, dev: st.dev, byte: startOf(recs, k), ...over } }); };
    const factsOf = (sid, S = SS) => S._tailFacts.of(sid), bar = ({ chatStatus: c, todos, taskState }) => J([c.model, c.lastAsked, c.lastUsage, c.contextWindow, c.slashCommands, (todos || taskState).todos]), running = (st) => Object.entries(st.tasks).filter(([, x]) => x.status === 'running').map(([id]) => id).sort();
    const launchOf = (recs, id) => recs.findLastIndex((r) => (r.subtype === 'task_started' ? r.tool_use_id === id : r.type === 'assistant' && r.message.content.some((b) => b.type === 'tool_use' && b.id === id)));
    const usageAt = CONV.findLastIndex(TF.saysUsage), askedAt = CONV.findLastIndex(TF.saysAsked);
    ok(askedAt > 20 && usageAt > askedAt + 5 && usageAt < LONG - 5 && !nameless.some(TF.saysAsked), 'a premise: the last model asked by name, some records on the last usage, and more behind it', { askedAt, usageAt, LONG });
    // the floor goes down a record at a time
    for (const [name, sid, recs, last] of [['a conversation whose turn asked for a model by name', sidOf(50), CONV, askedAt], ['one where none did', sidOf(51), nameless, usageAt]]) {
      const gone = await drawn(HB, sid, recs), whole = factsOf(sid), t = await truth(sid, ''), text = linesOf(recs), wrong = []; let read = 0, before = SS.factsStats().bytes;
      for (let k = 1; k < LONG; k++) {
        floorAt(HB, sid, recs, k); asked = [];
        const from = LONG - factsOf(sid).messages.length, went = await SS.trimFacts(sid), e = factsOf(sid), at = Math.min(k, last), byte = startOf(recs, at), bytes = SS.factsStats().bytes;
        if (went !== at - from || e.messages.length !== LONG - at || e.messages.some((m, i) => m !== whole.messages[at + i]) || J(e.starts) !== J(whole.starts.slice(at))) wrong.push([k, 'the records', went]);
        if (e.spanStart !== byte || e.headProbe !== Buffer.from(text).subarray(byte, byte + 4096).toString('latin1') || e.spanEnd !== whole.spanEnd || e.tailProbe !== whole.tailProbe) wrong.push([k, 'the span']);
        if (went ? !(bytes < before) : bytes !== before) wrong.push([k, 'the weight']);
        before = bytes;
        const p = await HB.properties(sid); read += tails();
        if (bar(p) !== bar(t)) wrong.push([k, 'the status and the steps', bar(p)]);
        if (J(running(p.todos)) !== J(running(t.taskState).filter((id) => launchOf(recs, id) >= at))) wrong.push([k, 'the tasks that run', running(p.todos)]);
      }
      ok(gone && wrong.length === 0 && read === 0 && running(t.taskState).length >= 3, `${name}, its floor at each of ${LONG - 1} records in turn: the facts begin at the floor, up to record ${last} (behind it none would say what the status says), the very records that stood there; the status and the steps stay, and the tasks that run and were launched below; the tail is never read`, wrong.slice(0, 8));
    }

    const LATER = [{ type: 'user', uuid: 'later-1', timestamp: at(4000), message: { role: 'user', content: 'and now?' } }, { type: 'assistant', uuid: 'later-2', timestamp: at(4001), message: { id: 'msg_later', role: 'assistant', model: 'claude-two', content: [{ type: 'text', text: 'done' }], usage: usage(23000) } }], K = 15;
    const grows = async (B, sid) => {
      const had = await drawn(B, sid, CONV); floorAt(B, sid, CONV, K); const went = await B.S.trimFacts(sid); fs.appendFileSync(fileOf(sid), linesOf(LATER)); asked = [];
      const p = await B.properties(sid), n = tails(); return { had, went, n, same: bar(p) === bar(await truth(sid, '')), usage: p.chatStatus.lastUsage.input_tokens, records: (factsOf(sid, B.S) || { messages: [] }).messages.length };
    };
    const copy = (tag, from, to) => { const S = MC.load('src/session-store.js', anchored(SSRC, from, to, tag), tag), B = hub(S); S.setFactsFloor((id) => ENF.floorOf(B.sessions, id)); return B; };
    const on = await grows(HB, sidOf(52));
    ok(J(on) === J({ had: true, went: K, n: 0, same: true, usage: 23000, records: LONG + 2 - K }), 'the conversation goes on behind the cut: the worker reads what it gained, the tail is not read', on);
    const PROBE = copy('old-probe', ', headProbe: there.head.slice(0, e.spanEnd - at.byte) }', ' }'), off = await grows(PROBE, sidOf(53));
    ok(off.went === K && off.n === 1 && off.same, 'RED (the bytes of the old beginning kept): the file seems another one, and its tail is read whole again', off);

    const LEAD = copy('lead-cut', ' && !entry.atCard ? SEAM.leadCut(jsonl)', ' ? SEAM.leadCut(jsonl)'), firstRuns = async (B, sid) => { const k = launchOf(CONV, 'wf-2'); await drawn(B, sid, CONV); floorAt(B, sid, CONV, k); await B.S.trimFacts(sid); const a = running((await B.properties(sid)).todos); fs.appendFileSync(fileOf(sid), linesOf(LATER)); return [a.includes('wf-2'), running((await B.properties(sid)).todos).includes('wf-2')]; };
    const first = await firstRuns(HB, sidOf(60)), led = await firstRuns(LEAD, sidOf(61));
    ok(J(first) === '[true,true]' && J(led) === '[false,false]', 'the list begins at a task that still runs: the status says that it runs, and goes on saying it as the file grows (RED, its first message taken for the rest of one from above: it is gone from there)', { first, led });

    // the facts go for a reason of their own and are read whole again: they begin at the floor again
    const again = async (B, sid) => {
      await drawn(B, sid, CONV); floorAt(B, sid, CONV, K); await B.S.trimFacts(sid);
      B.S.setFactsStanding(() => new Set()); B.S.jsonlCacheTrim(Date.now()); const none = !factsOf(sid, B.S); B.S.setFactsStanding(() => ENF.loadedOf(B.sessions));
      asked = []; await B.properties(sid); const n = tails(); await until(() => !!factsOf(sid, B.S) && factsOf(sid, B.S).messages.length === LONG - K, 1000);
      return [none, n, (factsOf(sid, B.S) || { messages: [] }).messages.length];
    };
    const back = await again(HB, sidOf(54)), stands = await again(copy('not-again', '      trimFacts(id);   // not waited for: an attach waits for this let-go\n', ''), sidOf(55));
    ok(J(back) === J([true, 1, LONG - K]) && J(stands) === J([true, 1, LONG]), 'a tail that had to be read whole again: its facts begin at the floor again (RED, a let-go that asks for no cut: they stand whole)', { back, stands });

    // the file is followed while the bytes at the new beginning are read
    const meanwhile = async (B, sid) => {
      await drawn(B, sid, CONV); floorAt(B, sid, CONV, K); asked = [];
      let let1; const held = new Promise((r) => { let1 = r; }); standIn = (op, payload, opts) => (op === 'viewHead' ? held.then(() => realCall(op, payload, opts)) : undefined);
      let went; try { const p = B.S.trimFacts(sid); fs.appendFileSync(fileOf(sid), linesOf(LATER)); await B.properties(sid); let1(); went = await p; } finally { standIn = null; let1(); }
      return [went, factsOf(sid, B.S).messages.length, asked.filter((x) => x === 'viewHead').length, tails()];
    };
    const both = await meanwhile(HB, sidOf(56)), older = await meanwhile(copy('not-looked', '    if (_facts.get(id) !== f) continue;   // they followed the file meanwhile\n', ''), sidOf(57));
    ok(J(both) === J([K, LONG + 2 - K, 2, 0]) && J(older) === J([K, LONG - K, 1, 0]), 'facts that followed the file while their new beginning was read: cut as they are now (RED, not looked at again: what they had gained is gone from them)', { both, older });

    // …or another file takes its place meanwhile: the bytes read are that one's
    const replaced = async (B, sid) => {
      await drawn(B, sid, CONV); floorAt(B, sid, CONV, K);
      let let1; const held = new Promise((r) => { let1 = r; }); standIn = (op, payload, opts) => (op === 'viewHead' ? held.then(() => realCall(op, payload, opts)) : undefined);
      let went; try { const p = B.S.trimFacts(sid); fs.writeFileSync(`${fileOf(sid)}.new`, linesOf(CONV)); fs.renameSync(`${fileOf(sid)}.new`, fileOf(sid)); let1(); went = await p; } finally { standIn = null; let1(); }
      return [went, factsOf(sid, B.S).messages.length];
    };
    const taken = await replaced(HB, sidOf(62)), blindly = await replaced(copy('any-file', ' || String(there.ino) !== String(e.ino) || String(there.dev) !== String(e.dev) || there.size < e.spanEnd) return 0;', ') return 0;'), sidOf(63));
    ok(J(taken) === J([0, LONG]) && J(blindly) === J([K, LONG - K]), 'another file in its place while its bytes are read: nothing goes (RED, whose bytes they are not asked: the facts take their new beginning from a file they are not of)', { taken, blindly });

    // what no cut touches
    const sid = sidOf(58), keep = []; await drawn(HB, sid, CONV);
    const tries = { 'no floor': () => { HB.sessions.get(sid)._historyFloor = null; }, 'a byte inside a line': () => floorAt(HB, sid, CONV, K, { byte: startOf(CONV, K) + 3 }), 'another file': () => floorAt(HB, sid, CONV, K, { ino: 1 }), 'another disk': () => floorAt(HB, sid, CONV, K, { dev: 1 }),
      'a second window of it that holds it whole': () => { floorAt(HB, sid, CONV, K); HB.sessions.set('second', { _historyLoaded: true, claudeSessionId: sid }); }, 'a reader that does not answer': () => { HB.sessions.delete('second'); standIn = (op) => (op === 'viewHead' ? Promise.reject(new Error('its worker ended')) : undefined); },
      'a floor that throws': () => { standIn = null; SS.setFactsFloor(() => { throw new Error('no map'); }); } };
    try { for (const [name, make] of Object.entries(tries)) { make(); keep.push([name, await SS.trimFacts(sid), factsOf(sid).messages.length]); } } finally { standIn = null; SS.setFactsFloor((id) => ENF.floorOf(HB.sessions, id)); }
    ok(keep.every(([, n, records]) => n === 0 && records === LONG) && await SS.trimFacts('') === 0 && await SS.trimFacts(sidOf(59)) === 0 && await SS.trimFacts(sid) === K, 'nothing goes with no floor, at a byte that begins no line, for another file, while another live session holds the conversation whole, or where the reader does not answer; asked again, it goes', keep);
    const old = (() => new WeakRef(factsOf(sid).messages))(); floorAt(HB, sid, CONV, K + 3); const three = await SS.trimFacts(sid), gc = vm.runInNewContext('gc'); let turns = 0;
    for (; turns < 200 && ((r) => r.deref() !== undefined)(old); turns++) { await new Promise((r) => { setImmediate(r); }); gc(); }
    ok(three === 3 && turns < 200, 'the longer list is held by nobody', { three, turns });
    const S2 = (a, b) => ({ _historyLoaded: true, claudeSessionId: 'c', backendSessionId: 'b', _historyFloor: a, _residentStart: b && { byte: b, ino: 7, dev: 8, load: {} } }), of = (...list) => J([ENF.floorOf(new Map(list.map((s, i) => [i, s])), 'c'), ENF.floorOf(new Map(list.map((s, i) => [i, s])), 'b')]), one = (n) => J([{ byte: n, ino: 7, dev: 8 }, { byte: n, ino: 7, dev: 8 }]);
    ok(of(S2({}, 40)) === one(40) && of(S2({}, 40), null, S2({}, 20), { ...S2(null, 9), _historyLoaded: false }, { ...S2({}, 5), claudeSessionId: 'd', backendSessionId: 'e' }) === one(20) && of(S2({}, 40), S2(null, 9)) === '[null,null]' && of(S2(null, 9)) === '[null,null]' && of() === '[null,null]',
      'whose floor it is: the loaded session\'s, by either of its ids; of several the one furthest up; none where one of them holds the conversation from its load on');
    SS.setFactsFloor(null); H.store.warmTranscript = storeWas.t; H.store.warmTaskState = storeWas.s; H.store.letTailGo = storeWas.g; SS.jsonlCacheClear();
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || String(e)); }
finally { trap.on = false; global.__vsMetric = metricWas; pool.close(); }
report();
