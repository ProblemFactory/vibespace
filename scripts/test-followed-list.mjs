#!/usr/bin/env node
// THE LIST OF A FILE FOLLOWED AS IT GROWS (row B-1c52, 主开发 r18332, r18337) — in-process. The cards of a live terminal are drawn from the file the program writes: a history of what stands there, and then,
// row by row, the ops a chat is told (src/message-manager.js followFile, followRow, restFile). THE RULE THAT CARRIES IT: after EVERY row, the cards a page holds from those ops are the cards a history
// of the same rows makes, field for field.
//   §1 THE RULE, over whole made-up conversations (results, side by side and late; helpers; todos; a compaction; what a terminal alone writes) and the ten recorded rewinds of a terminal, followed from
//      several places on, at rest after every row and only now and then
//   §2 WHAT NO OP CAN SAY: a row that stands in the file twice, one said before the list began, a rewind taken back: the list is drawn anew, by name, and never more often than that
// REDS: each cure taken out of a copy by a string-exact edit; and a page that takes the new cards alone never has the result of a call.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), J = (x) => JSON.stringify(x);
const M = mutantCopies('followed-list', REPO);
const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
const ONCE = require(path.join(REPO, 'src/read-once.js'));

// ── made-up rows, in the form the program writes them ──
const T0 = Date.parse('2026-12-20T10:00:00.000Z');
/** a conversation's writer: each row hangs on the last one, a second later */
function writer() {
  let n = 0, tip = null;
  const rows = [], base = () => ({ parentUuid: tip, isSidechain: false, userType: 'external', cwd: '/w', sessionId: 'made-up', version: '2.1.335', gitBranch: 'main' });
  const id = () => `f0110000-0000-4000-8000-${String(1000 + ++n).padStart(12, '0')}`, stamp = () => new Date(T0 + n * 1000).toISOString();
  const add = (row, { hangs = true } = {}) => { const uuid = id(), r = { ...base(), ...row, uuid, timestamp: stamp() }; if (hangs) tip = uuid; rows.push(r); return r; };
  const user = (content, more = {}) => add({ type: 'user', message: { role: 'user', content }, ...more });
  let msg = 0;
  const answer = (blocks, { same = false, model = 'claude-made-up-1', ...more } = {}) => {
    if (!same) msg++;
    return add({ type: 'assistant', message: { id: `msg_made_${msg}`, type: 'message', role: 'assistant', model, content: blocks, stop_reason: null, usage: { input_tokens: 3, output_tokens: 10 + n } }, requestId: `req_${msg}`, ...more });
  };
  return {
    rows, user, answer, add, id,
    say: (text, more) => answer([{ type: 'text', text }], more),
    think: (thinking, more) => answer([{ type: 'thinking', thinking, signature: 's' }], more),
    call: (callId, name, input, more) => answer([{ type: 'tool_use', id: callId, name, input }], more),
    result: (callId, content, more = {}) => user([{ type: 'tool_result', tool_use_id: callId, content, ...(more.is_error ? { is_error: true } : {}) }], { toolUseResult: more.told ?? String(content).slice(0, 40), ...(more.sourceToolAssistantUUID ? { sourceToolAssistantUUID: more.sourceToolAssistantUUID } : {}) }),
    bare: (row) => { rows.push(row); return row; },   // a row with no id of its own
    system: (subtype, more = {}) => add({ type: 'system', subtype, isMeta: false, ...more }),
    attach: (attachment) => add({ type: 'attachment', attachment }),
    again: (r) => { rows.push(JSON.parse(J(r))); },
    leaf: () => tip,
  };
}
const PIC = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP4//8/AAX+Av6n1qTBAAAAAElFTkSuQmCC' } };
const SCENES = {
  /** a turn of work: words in several rows, calls side by side whose results come the other way round, a failed one, an edit, a stop */
  work() {
    const w = writer();
    w.user('Please make the list shorter.');
    w.think('Look first.'); w.say('I will', { same: true }); w.say('I will read the file first.', { same: true });
    w.call('toolu_a1', 'Read', { file_path: '/w/list.txt' }, { same: true }); w.call('toolu_a2', 'Bash', { command: 'wc -l list.txt', description: 'Count the lines' }, { same: true });
    w.result('toolu_a2', '12 list.txt'); w.result('toolu_a1', '1\tone\n2\ttwo');
    w.say('Twelve lines.');
    w.call('toolu_a3', 'Edit', { file_path: '/w/list.txt', old_string: 'one', new_string: 'ONE' });
    w.result('toolu_a3', 'The file /w/list.txt has been updated.', { told: { filePath: '/w/list.txt', oldString: 'one', newString: 'ONE', structuredPatch: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ['-one', '+ONE'] }] } });
    w.call('toolu_a4', 'Bash', { command: 'false', description: 'Fail' }); w.result('toolu_a4', 'Exit code 1', { is_error: true });
    w.call('toolu_a5', 'Read', { file_path: '/w/p.png' }); w.result('toolu_a5', [PIC], { told: 'picture' });
    w.say('Done.');
    w.system('stop_hook_summary', { hookCount: 1, hookInfos: [{ command: 'node check.mjs' }], hookErrors: [], preventedContinuation: false, stopReason: '', hasOutput: false, level: 'suggestion' });
    w.system('turn_duration', { durationMs: 12000, messageCount: 14 });
    w.user('And now stop.'); w.say('Working on'); w.call('toolu_a6', 'Bash', { command: 'sleep 60', description: 'Wait' }, { same: true });
    w.result('toolu_a6', 'The user doesn\'t want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.', { is_error: true });
    w.user([{ type: 'text', text: '[Request interrupted by user for tool use]' }]);
    return w.rows;
  },
  /** todos, by both of the program's tools; a helper in the background and a command, each closed by its notice, one of them in the middle of a turn */
  helpers() {
    const w = writer();
    w.user('Do three things.');
    w.call('toolu_b1', 'TodoWrite', { todos: [{ content: 'One', status: 'in_progress', activeForm: 'Doing one' }, { content: 'Two', status: 'pending', activeForm: 'Doing two' }] }); w.result('toolu_b1', 'Todos have been modified successfully.');
    w.call('toolu_b2', 'TaskCreate', { subject: 'Third', description: 'the third' }); w.result('toolu_b2', 'Task #1 created successfully: Third');
    w.call('toolu_b3', 'TaskUpdate', { taskId: '1', status: 'completed' }); w.result('toolu_b3', 'Updated task #1 status');
    w.call('toolu_b4', 'Agent', { description: 'Look around', prompt: 'Look.', subagent_type: 'Explore', run_in_background: true });
    w.result('toolu_b4', [{ type: 'text', text: 'Async agent launched successfully.\nagentId: a1b2c3d4e5f6a7b8c (internal ID)\noutput_file: /w/a.output' }], { told: { isAsync: true, status: 'async_launched', agentId: 'a1b2c3d4e5f6a7b8c' } });
    w.call('toolu_b5', 'Bash', { command: 'make all', description: 'Build it', run_in_background: true }); w.result('toolu_b5', 'Command running in background with ID: bk7x2. Output is being written to: /w/bk7x2.output');
    w.call('toolu_b6', 'Agent', { description: 'Read one file', prompt: 'Read.', subagent_type: 'Explore' }); w.result('toolu_b6', [{ type: 'text', text: 'It holds twelve lines.' }]);
    const note = (id, call, status, words) => `<task-notification>\n<task-id>${id}</task-id>\n<tool-use-id>${call}</tool-use-id>\n<output-file>/w/${id}.output</output-file>\n<status>${status}</status>\n<summary>${words}</summary>\n</task-notification>`;
    const done = note('a1b2c3d4e5f6a7b8c', 'toolu_b4', 'completed', 'Agent "Look around" completed');
    w.bare({ type: 'queue-operation', operation: 'enqueue', timestamp: new Date(T0 + 90000).toISOString(), sessionId: 'made-up', content: done });
    w.say('Both run.');
    w.attach({ type: 'queued_command', prompt: done, commandMode: 'task-notification' });
    w.say('The helper is back.');
    w.user(note('bk7x2', 'toolu_b5', 'failed', 'Background command "Build it" failed with exit code 2'), { origin: { kind: 'task-notification' }, promptSource: 'system' });
    w.say('The build failed.');
    return w.rows;
  },
  /** what is typed in a terminal, and what the program writes beside the conversation */
  typed() {
    const w = writer();
    w.bare({ type: 'mode', mode: 'default', sessionId: 'made-up' });
    w.attach({ type: 'hook_success', hookName: 'SessionStart:startup', hookEvent: 'SessionStart', stdout: 'Good morning', stderr: '', exitCode: 0, content: 'Good morning' });
    w.attach({ type: 'hook_additional_context', content: ['Good morning'] });
    w.attach({ type: 'hook_additional_context', content: ['<rules>\nBe brief.\n</rules>'] });
    w.user([{ type: 'text', text: 'Look at this' }, PIC]);
    w.user([PIC], { isMeta: true }); w.user([PIC, PIC], { isMeta: true });
    w.say('A small picture.');
    w.attach({ type: 'queued_command', prompt: [{ type: 'text', text: 'and be quick' }], commandMode: 'prompt' });
    w.say('Yes.');
    w.system('away_summary', { content: 'You looked at a picture.' });
    w.system('local_command', { content: '<command-name>/context</command-name>\n<command-message>context</command-message>\n<command-args></command-args>', level: 'info' });
    w.system('local_command', { content: '<local-command-stdout>12% used</local-command-stdout>', level: 'info' });
    w.user('<command-name>/model</command-name>\n<command-message>model</command-message>\n<command-args></command-args>'); w.user('<local-command-stdout>Set model to made-up</local-command-stdout>');
    w.user('<bash-input>ls</bash-input>'); w.user('<bash-stdout>list.txt</bash-stdout><bash-stderr></bash-stderr>');
    w.system('informational', { content: 'A word of the program\'s.', level: 'notice' });
    w.user('Go on.');
    w.say('API Error: 529 overloaded', { model: '<synthetic>', isApiErrorMessage: true, error: 'server_error' });
    w.bare({ type: 'pr-link', sessionId: 'made-up', prNumber: 7, prUrl: 'https://example.invalid/r/pull/7', prRepository: 'r', timestamp: new Date(T0 + 95000).toISOString() });
    w.attach({ type: 'goal_status', condition: 'the list is short', met: false });
    w.bare({ type: 'last-prompt', lastPrompt: 'Go on.', leafUuid: w.leaf(), sessionId: 'made-up' });
    w.bare({ type: 'a-row-nobody-knows', sessionId: 'made-up', timestamp: new Date(T0 + 96000).toISOString(), words: 'new' });
    w.user('Once more.'); w.say('Here.');
    return w.rows;
  },
  /** a compaction that writes the last of what stood above it a second time, and the conversation goes on */
  compaction() {
    const w = writer();
    w.user('First.'); w.say('Answer one.'); w.user('Second.');
    const kept = [w.call('toolu_c1', 'Bash', { command: 'ls', description: 'List' }), w.result('toolu_c1', 'list.txt'), w.say('Answer two.')];
    w.system('compact_boundary', { content: 'Conversation compacted', level: 'info', logicalParentUuid: kept[2].uuid, compactMetadata: { trigger: 'manual', preTokens: 1000 } });
    w.user('This session is being continued from a previous conversation. Summary: two questions.', { isCompactSummary: true, isVisibleInTranscriptOnly: true });
    for (const r of kept) w.again(r);
    w.user('Third.'); w.say('Answer three.');
    return w.rows;
  },
  /** a compaction with nothing written again */
  compacted() {
    const w = writer();
    w.user('First.'); w.say('Answer one.');
    w.system('compact_boundary', { content: 'Conversation compacted', level: 'info', logicalParentUuid: w.leaf(), compactMetadata: { trigger: 'auto', preTokens: 1000 } });
    w.user('This session is being continued from a previous conversation. Summary: one question.', { isCompactSummary: true, isVisibleInTranscriptOnly: true });
    w.user('Second.'); w.say('Answer two.');
    return w.rows;
  },
  /** VibeSpace's own rewind, and one the program takes back at once */
  ours() {
    const w = writer();
    w.user('First.'); w.say('Answer one.'); const kept = w.leaf(), two = w.user('Second.'); w.say('Answer two.'); const tip = w.leaf();
    w.bare({ type: 'last-prompt', lastPrompt: 'Second.', explicit: true, rewound: true, cutUuid: two.uuid, leafUuid: kept, sessionId: 'made-up' });
    w.bare({ type: 'last-prompt', lastPrompt: 'Second.', explicit: true, leafUuid: tip, sessionId: 'made-up' });
    w.user('Third.'); w.say('Answer three.'); const three = w.leaf(), four = w.user('Fourth.'); w.say('Answer four.');
    w.bare({ type: 'last-prompt', lastPrompt: 'Fourth.', explicit: true, rewound: true, cutUuid: four.uuid, leafUuid: three, sessionId: 'made-up' });
    w.user('Fifth.'); w.say('Answer five.');
    return w.rows;
  },
};
{
  const F = JSON.parse(read('scripts/fixtures/claude-cli/2.1.358-terminal-rewinds.json'));
  for (const name of Object.keys(F.scenes)) SCENES[`rewind: ${name}`] = () => [...F.head, ...F.scenes[name]];
}

// ── the two sides ──
/** the records a reader hands on of these rows: each in its one place (src/read-once.js), as the store's reader does */
function handed(rows) {
  const at = new Map();
  rows.forEach((r, i) => { if (r.uuid) { const v = at.get(r.uuid); if (v) v.push(i); else at.set(r.uuid, [i]); } });
  const other = ONCE.otherPlaces(rows, [...at.values()].filter((v) => v.length > 1), { begin: 0 });
  return other ? ONCE.listFacts(rows, other, { whole: true }) : rows;
}
const copy = (x) => JSON.parse(J(x));
const listOf = (MM, rows, follow = false) => { const mm = new MM('fl'); if (follow) mm.followFile(); mm.convertHistory(handed(copy(rows))); return mm; };
/** a page: the cards it was handed at first, and then the ops alone, each as it came over the wire */
function page(mm, { newOnly = false } = {}) {
  let cards = copy(mm.messages);
  mm.onOp((op) => {
    const o = copy(op), at = (id) => cards.findIndex((m) => m.id === id);
    if (o.op === 'create') { if (o.before) cards.splice(at(o.before), 0, o.message); else cards.push(o.message); return; }
    if (newOnly) return;
    if (o.op === 'edit') Object.assign(cards[at(o.id)], o.fields);
    else if (o.op === 'move') { const [m] = cards.splice(at(o.id), 1); if (o.before) cards.splice(at(o.before), 0, m); else cards.push(m); }
    else if (o.op === 'meta' && o.subtype === 'rewound') for (const id of o.data.ids) { const m = cards[at(id)]; if (!m.rewound) m.rewound = o.data.kind; }
  });
  return { cards: () => cards };
}
const texts = new Map();   // a scene → what a history of its first n rows makes, by n (this tree's converter alone)
const wanted = (name, rows) => { if (!texts.has(name)) texts.set(name, Array.from({ length: rows.length + 1 }, (_, n) => listOf(MessageManager, rows.slice(0, n)).messages.map(J))); return texts.get(name); };
const FIELDS = (a, b) => { const x = JSON.parse(a || '{}'), y = JSON.parse(b || '{}'); return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => J(x[k]) !== J(y[k])).map((k) => `${k}: ${J(x[k])} for ${J(y[k])}`.slice(0, 160)); };
/** Follow `rows` from the row `from` on, at rest after every `each` rows → { odd: where the page's cards were not the history's, anew: why and where the list was drawn anew } */
function follow(MM, name, rows, from, { each = 1, newOnly = false, redraw = true } = {}) {
  const want = wanted(name, rows), odd = [], anew = [];
  let mm = listOf(MM, rows.slice(0, from), true), p = page(mm, { newOnly });
  for (let i = from; i < rows.length; i++) {
    const why = mm.followRow(copy(rows[i]));
    if (why) anew.push([why, i]);
    if (why && redraw) { mm = listOf(MM, rows.slice(0, i + 1), true); p = page(mm, { newOnly }); }
    else if ((i + 1 - from) % each !== 0 && i !== rows.length - 1) continue;
    mm.restFile();
    const have = p.cards().map(J), w = want[i + 1], k = w.findIndex((x, j) => x !== have[j]);
    if (have.length !== w.length || k >= 0) { odd.push({ row: i, after: rows[i].type, cards: [have.length, w.length], first: k < 0 ? null : FIELDS(have[k], w[k]) }); if (odd.length > 2) break; }
  }
  return { odd, anew };
}
const starts = (rows) => [...new Set([0, 1, ...Array.from({ length: 9 }, (_, i) => Math.round((i + 1) * rows.length / 10)), rows.length - 1])].filter((n) => n < rows.length);

const run = () => {
  console.log('§1 THE RULE');
  let steps = 0;
  const anewOf = {};
  for (const name of Object.keys(SCENES)) {
    const rows = SCENES[name](), odd = [];
    anewOf[name] = new Set();
    for (const from of starts(rows)) for (const each of [1, 3]) {
      const r = follow(MessageManager, name, rows, from, { each });
      steps += rows.length - from;
      for (const [why, i] of r.anew) anewOf[name].add(`${why} ${i}`);
      if (r.odd.length) odd.push({ from, each, ...r.odd[0] });
    }
    ok(!odd.length, `${name}: ${rows.length} rows, followed from ${starts(rows).length} places on, ${wanted(name, rows)[rows.length].length} cards at the end: after every row the page holds what a history of the rows makes`, odd.slice(0, 2));
  }
  console.log(`  · ${steps} rows followed`);
  {
    const work = SCENES.work(), r = follow(MessageManager, 'work', work, 0, { newOnly: true });
    ok(r.odd.length > 0, 'RED (a page that takes the new cards alone): a result written behind its call never comes to the call\'s card', r.odd[0]);
  }
  const src = read('src/message-manager.js');
  const red = (from, to, why, name, { at = 0, each = 1 } = {}) => {
    const { MessageManager: MM } = M.load('src/message-manager.js', anchored(src, from, to, why), why.replace(/[^a-z]+/g, '-').slice(0, 40));
    const r = follow(MM, name, SCENES[name](), at, { each });
    ok(r.odd.length > 0, `RED (${why}): ${name} is another list than its history`, r.odd[0]);
  };
  red("    if (f.open) { f.open.status = 'streaming'; this._openText = f.open; f.open = null; }", '    f.open = null;', 'an answer left closed at a rest', 'work');
  red('  _heardNow(emit) { return !!emit && !this._follow; }', '  _heardNow(emit) { return !!emit; }', 'a row of a file taken for one heard now', 'helpers');
  red("    if (this._follow) { this._rewindMoments = null; this.restFile(false); return; }", '    if (this._follow) this.restFile(false);', 'the chain let go at the end of the first read', 'rewind: terminal', { at: 39 });
  red('    if (this._pendingRowCut) { this._flushRowCut(emit); f.cut = true; }\n', '', 'a rewind\'s row left waiting at a rest', 'ours');

  console.log('§2 WHAT NO OP CAN SAY');
  const said = (name) => [...anewOf[name]].sort();
  ok(J(said('compaction')) === J(['again 10', 'again 8', 'again 9']), 'the three rows a compaction writes a second time: each is said to stand there again, and the list is drawn anew', said('compaction'));
  ok(J(said('ours')) === J(['healed 5']), 'a rewind the program takes back behind its row: the list is drawn anew, once', said('ours'));
  const others = Object.keys(SCENES).filter((n) => !['compaction', 'ours'].includes(n)).flatMap((n) => said(n).map((s) => `${n}: ${s}`));
  ok(!others.length, `the other ${Object.keys(SCENES).length - 2} conversations are never drawn anew`, others);
  {
    const rows = SCENES.work(), mm = listOf(MessageManager, rows.slice(4), true), older = { ...copy(rows[2]), uuid: 'f0110000-0000-4000-8000-00000000ffff' };
    ok(mm.followRow(older) === 'again' && mm.messages.length === listOf(MessageManager, rows.slice(4)).messages.length, 'a row said before the first one of the list is asked to be read with the whole, and nothing is drawn for it');
  }
  const { MessageManager: TWICE } = M.load('src/message-manager.js', anchored(src, "raw.timestamp < f.first)) return 'again';", "raw.timestamp < f.first)) {}", 'a second place told as a first'), 'second-place');
  ok(follow(TWICE, 'compaction', SCENES.compaction(), 0).odd.length > 0, 'RED (a second place told as a first): the words a compaction writes again stand there twice');
  const { MessageManager: STRUCK } = M.load('src/message-manager.js', anchored(src, "!saysNoLeaf(raw)) return 'healed';", "!saysNoLeaf(raw)) {}", 'a rewind taken back that stays'), 'not-healed');
  ok(follow(STRUCK, 'ours', SCENES.ours(), 0).odd.length > 0, 'RED (a rewind taken back that stays): the messages the program kept are struck');
};
run();
report();
