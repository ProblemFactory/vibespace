#!/usr/bin/env node
// r17797 (the owner's word): EACH OF A CODEX AGENT's MESSAGES STANDS ONCE. Two writers tell one thing: the program, in its own file, and the
// chat wrapper, in the stream it keeps; the merge (src/codex-session-store.js) keeps one of the two. Held here, in this process, over the
// real merge, the real normalizer and the real reader, with records made up here in the shapes both write:
//   ① a message, in the old shape and in today's (`status` beside it, `annotations` and `logprobs` in each block), whichever copy comes first:
//     one card. Its id is not the merge's to change
//   ② the same words said twice are two; what is cut from the stream takes nothing with it
//   ③ one id, two texts: the program takes a citation out of what it shows
//   ④ EVERY KIND BOTH WRITE, one record of each: one card. And a field neither copy has today changes nothing
//   ⑤ a hub that starts, a list read anew: the file and the stream together, through the reader; and over the program's REAL bytes
//   ⑥ an agent that says one sentence all night: the steps of a find, counted (r17805)
//   ⑦ the person types while the agent writes: its message goes on in its own card, above that line (主开发 r19400)
// The way each stood before is a RED copy that leaves out one thing. No CLI, no process, no vendor call.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const HOME = scratch('codex-said-once');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the codex modules load: their sessions root is the scratch HOME's ~/.codex/sessions
delete process.env.CODEX_HOME;
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const MUT = mutantCopies('codex-said-once', REPO);
const TURNS = 'src/codex-turns.js', MANAGER = 'src/codex-message-manager.js', STORE = 'src/codex-session-store.js', MERGE = 'src/codex-merge.js', SHAPES = 'src/record-shape.js';
const NOW = { S: require(path.join(REPO, STORE)), MM: require(path.join(REPO, MANAGER)).CodexMessageManager };
const C = require(path.join(REPO, 'src/adapters/codex.js'));
/** the merge with one thing left out of it */
const readsBy = (merge, tag) => MUT.load(STORE, anchored(read(STORE), "require('./codex-merge.js')", `require(${JSON.stringify(MUT.write(MERGE, merge, tag))})`, tag), tag);
const store = (from, to, tag) => ({ ...NOW, S: readsBy(anchored(read(MERGE), from, to, tag), tag) });
/** …and out of what both the merge and the card's id ask */
const both = (from, to, tag) => {
  const at = MUT.write(TURNS, anchored(read(TURNS), from, to, tag), tag), over = (f) => anchored(read(f), "require('./codex-turns.js')", `require(${JSON.stringify(at)})`, tag);
  return { S: readsBy(over(MERGE), tag), MM: MUT.load(MANAGER, over(MANAGER), tag).CodexMessageManager };
};

// ── the two writers ──
const T0 = Date.UTC(2026, 11, 25, 1, 0, 0), TID = '01a07000-0000-7000-8000-0000000000aa', TURN = '01a07000-0000-7000-8000-0000000000b1', NEXT = '01a07000-0000-7000-8000-0000000000b2';
const at = (s) => new Date(T0 + Math.round(s * 1000)).toISOString();
const rec = (type) => (s, payload) => ({ timestamp: at(s), type, payload }), item = rec('response_item'), event = rec('event_msg');
const context = (s, turn = TURN) => ({ timestamp: at(s), type: 'turn_context', payload: { turn_id: turn, model: 'm' } });
const its = (turn = TURN) => ({ internal_chat_message_metadata_passthrough: { turn_id: turn } }), ofTurn = (turn = TURN) => ({ thread_id: TID, turn_id: turn });
/** the program's copy: `shape` 'old', 'today', or 'later' (a field more, in the record and in each block) */
const program = (s, id, text, { phase = 'commentary', shape = 'today', turn = TURN } = {}) => item(s, { type: 'message', ...(id ? { id } : {}), role: 'assistant', ...(shape === 'old' ? {} : { status: 'completed' }), ...(shape === 'later' ? { weight: 3 } : {}),
  content: [{ type: 'output_text', text, ...(shape === 'old' ? {} : { annotations: [], logprobs: [] }), ...(shape === 'later' ? { origin: 'x' } : {}) }], ...(phase ? { phase } : {}), ...its(turn) });
/** the wrapper's */
const wrapper = (s, id, text, { phase = 'commentary', turn = TURN } = {}) => item(s, { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }], phase, item_id: id, ...ofTurn(turn) });
const SHAPES_OF = ['old', 'today', 'later'], think = { type: 'reasoning', summary: [{ type: 'summary_text', text: 'weighing' }] };

const drawn = ({ MM }, recs) => { const mm = new MM('w-once'); mm.convertHistory(recs); return mm.messages.filter((m) => m.noticeKind !== 'unknown-fields'); };
const textOf = (m) => m.content.map((b) => b.text || b.output || b.name || b.type).join('');
const page = (road, recs) => drawn(road, recs).map(textOf).join(' | ');
const merged = (road, theirs, ours) => page(road, road.S.mergeCodexRecords([context(0), ...theirs], ours));
const idsOf = (road, recs) => drawn(road, recs).map((m) => m.id).join(' ');

console.log('— ① one message, both copies');
{
  const by = Object.fromEntries(SHAPES_OF.map((shape) => [shape, (gap, road = NOW) => merged(road, [program(5, 'msg_a', 'one', { shape }), program(9, 'msg_b', 'the end', { shape, phase: 'final_answer' })], [wrapper(5 + gap, 'msg_a', 'one'), wrapper(9 + gap, 'msg_b', 'the end', { phase: 'final_answer' })])]));
  const all = SHAPES_OF.flatMap((shape) => [0.02, -0.02].map((gap) => by[shape](gap)));
  ok(all.every((x) => x === 'one | the end'), 'the old shape, today\'s and one with a field more, either copy first: each message once', all);
  const Left = both("  return text ? { kind, text, phase: kind === 'message' && typeof item.phase === 'string' ? item.phase : '' } : null;", '  return null;', 'by-what-is-left');
  ok(by.old(0.02, Left) === 'one | the end' && by.today(0.02, Left) === 'one | one | the end | the end', 'RED (known by what is left of the record, as before): the old shape is one each, today\'s stands twice', [by.old(0.02, Left), by.today(0.02, Left)]);
  // THE CARD's ID (r17809): the index of the global search keeps the ids of cards read from the FILE, so they stay as they were, all that is left of
  // the record in them; the card of both copies bears the stream's
  const p = program(5, 'msg_a', 'one'), w = wrapper(5.02, 'msg_a', 'one'), [file, stream, one, other] = [[p], [w], NOW.S.mergeCodexRecords([p], [w]), NOW.S.mergeCodexRecords([], [w, { ...p, timestamp: at(6) }])].map((recs) => idsOf(NOW, recs));
  ok(one === stream && other === stream && file !== stream, 'the card of both copies bears the id the stream\'s alone gives, whichever comes first; the file\'s alone has its own', [file, stream, one, other]);
  // the merged list goes through the merge again (a fork's files, then the stream; a tail behind the stream)
  const twice = NOW.S.mergeCodexRecords(NOW.S.mergeCodexRecords([context(0), p], [w]), [w, p]);
  ok(page(NOW, twice) === 'one' && p.payload.item_id === undefined && w.payload.id === undefined, 'merged again with either copy it is one still, and neither record handed in is written on', [page(NOW, twice), p.payload, w.payload]);
}

console.log('— ② the same words said twice');
{
  const words = (road, theirs, ours) => merged(road, theirs, ours), a = program(5, 'msg_a', 'ok'), b = program(9, 'msg_b', 'ok');
  const full = [wrapper(5.02, 'msg_a', 'ok'), wrapper(9.02, 'msg_b', 'ok')];
  const got = [words(NOW, [a, b], full), words(NOW, [a, b], [full[1]]), words(NOW, [a, b], []), words(NOW, [a], [full[1]]), words(NOW, [], full)];
  ok(got.every((x) => x === 'ok | ok'), 'two messages of one turn with the same words, each with an id of its own: two, with the whole stream, with its end alone, with none of it, and where the file is not written yet', got);
  const One = store('(e.own.length > 0 && own.length > 0 && !e.own.some((i) => own.includes(i))) || ', '', 'ids-that-differ'), lost = [words(One, [a, b], []), words(One, [a], [full[1]])];
  ok(lost.every((x) => x === 'ok'), 'RED (two ids that differ say nothing): the second is taken for a copy of the first, and is gone', lost);
  // an older program's: the app-server names an item it has no id for by a uuid of its own, the file has none
  const U = ['01a07000-0000-7000-8000-0000000000c1', '01a07000-0000-7000-8000-0000000000c2'], bare = [program(5.01, '', 'ok', { shape: 'old' }), program(9.01, '', 'ok', { shape: 'old' })], made = [wrapper(5, U[0], 'ok'), wrapper(9, U[1], 'ok')];
  ok(words(NOW, bare, made) === 'ok | ok' && words(NOW, [bare[0]], [made[0]]) === 'ok', 'a file with no ids: the copies are paired by their words, one with one', [words(NOW, bare, made), words(NOW, [bare[0]], [made[0]])]);
  const Same = store('!!(e.live && item && e.live !== item) || ', '', 'two-items'), fewer = words(Same, bare, made);
  ok(fewer === 'ok', 'RED (two items of one stream taken for one): the second is gone', fewer);
  // two thoughts under one heading, in a file with no ids: what the program sealed with each tells them apart
  const thought = (s, seal) => item(s, { type: 'reasoning', summary: [{ type: 'summary_text', text: 'weighing' }], encrypted_content: seal, ...its() }), sealed = [thought(5, 'gAAAAAB1'), thought(90, 'gAAAAAB2')];
  const Bare = store(' || !!(e.seal && seal && e.seal !== seal)', '', 'unsealed');
  ok(merged(NOW, sealed, []) === 'weighing | weighing' && merged(Bare, sealed, []) === 'weighing', 'two thoughts under one heading in a file with no ids are two (RED: the heading alone asked, one is gone)', [merged(NOW, sealed, []), merged(Bare, sealed, [])]);
  // …and a fork's file tells both once more, one behind the other: each is its own, however many came since
  const Unasked = store("if (e.seal) once('seal', () => at(bySeal, e.seal).push(e));", '', 'seal-unasked'), forked = (road) => merged(road, [...sealed, thought(100, 'gAAAAAB1'), thought(100.01, 'gAAAAAB2')], []);
  ok(forked(NOW) === 'weighing | weighing' && forked(Unasked) === Array(4).fill('weighing').join(' | '), 'the two told again by a fork\'s file stand once each (RED: what is sealed not asked for, twice)', [forked(NOW), forked(Unasked)]);
  // …and each has a card's id of its own, as two reviews' ends have: an older page is drawn by them. (The red copy: the seal left out of the id)
  const seals = (road) => new Set(drawn(road, sealed).map((m) => m.id.replace(/\.\d+$/, ''))).size, ends = drawn(NOW, [5, 90].map((s) => event(s, { type: 'exited_review_mode', review_output: { findings: [s] } }))).map((m) => m.id.replace(/\.\d+$/, ''));
  const Unkeyed = { ...NOW, MM: MUT.load(MANAGER, anchored(read(MANAGER), 'const { item_id, itemId, id, internal_chat_message_metadata_passthrough, webui_peer,', 'const { encrypted_content, item_id, itemId, id, internal_chat_message_metadata_passthrough, webui_peer,', 'unkeyed'), 'unkeyed').CodexMessageManager };
  ok(seals(NOW) === 2 && seals(Unkeyed) === 1 && new Set(ends).size === 2, 'two thoughts under one heading, two reviews\' ends, read from the file: two ids (RED: the seal not in it, one)', [seals(NOW), seals(Unkeyed), ends]);
  // THE SAME WORDS IN TWO TURNS of a file without ids, which name their turn or do not; a tail in which no turn's begin is read
  const old = (s, turn) => item(s, { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'ok' }], ...(turn ? its(turn) : {}) }), Place = store('const placesOf = (turn, pos) => (turn && turn !== pos ? [turn, pos] : [pos]);', "const placesOf = () => [''];", 'any-place'), Turn = store('const sameTurn = (e) => !(e.turn && turn && e.turn !== turn);', 'const sameTurn = () => true;', 'any-turn');
  const turns = (road, ours) => merged(road, [old(5), context(20, NEXT), old(25)], ours), tail = (road) => page(road, road.S.mergeCodexRecords([old(5, TURN), old(25, NEXT)], [])), both2 = [wrapper(5.02, U[0], 'ok'), wrapper(25.02, U[1], 'ok', { turn: NEXT })];
  ok([turns(NOW, []), turns(NOW, both2), turns(NOW, both2.slice(1)), tail(NOW)].every((x) => x === 'ok | ok') && turns(Place, []) === 'ok' && tail(Turn) === 'ok', 'the same words in the next turn are a message of their own, in a file with no ids (RED: the turn a record stands in not asked; RED: the turn it names)', [turns(NOW, []), turns(NOW, both2), turns(NOW, both2.slice(1)), tail(NOW), turns(Place, []), tail(Turn)]);
  // AN ID MADE UP: the copy the app-server tells of a conversation whose file is gone names its items item-3, item-4
  const told = (s, id, text) => item(s, { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }], item_id: id }), Made = store('/^(?:item-\\d+|', '/^(?:', 'item-n'), copy = (road) => merged(road, [told(5, 'item-3', 'ok')], [full[0]]);
  ok(copy(NOW) === 'ok' && copy(Made) === 'ok | ok', 'an id like item-3 says nothing against a pair (RED: held for the program\'s own, it stands twice)', [copy(NOW), copy(Made)]);
  const again = (road) => merged(road, [told(5, 'item-17', 'ok'), context(20, NEXT), told(25, 'item-17', 'ok')], []);
  ok(again(NOW) === 'ok | ok' && again(Place) === 'ok', '…nor for one: borne in two turns, with the same words, it is two messages (RED: the turn not asked)', [again(NOW), again(Place)]);
  // …while what the FILE bears is the program's own, a uuid too
  const Uuid = store('id: p.id });   // the program\'s own', 'id: MADE_UP_ID.test(p.id) ? \'\' : p.id });   // the program\'s own', 'uuid'), byUuid = (road) => merged(road, [program(5, U[0], 'ok'), program(9, U[1], 'ok')], []);
  ok(byUuid(NOW) === 'ok | ok' && byUuid(Uuid) === 'ok', 'two messages the file names by two uuids are two (RED: a uuid there held for made up)', [byUuid(NOW), byUuid(Uuid)]);
  // THE NEAREST: the stream is cut between two alike, and what is left of it is the second's, pieces and whole
  const bit = (type) => (s, id, delta) => event(s, { type, item_id: id, delta }), First = store('_mergeCounts.looked++; return all[all.length - 1]; };', '_mergeCounts.looked++; return all[0]; };', 'the-first');
  const cut = (road) => [merged(road, [program(1, 'msg_a', 'ok'), program(9, 'msg_b', 'ok')], [bit('agent_message_delta')(8.9, U[1], 'o'), bit('agent_message_delta')(8.95, U[1], 'k'), wrapper(9.02, U[1], 'ok')]),
    merged(road, sealed, [bit('agent_reasoning_delta')(89.9, U[1], 'weighing'), item(90.02, { type: 'reasoning', summary: [{ type: 'summary_text', text: 'weighing' }], content: null, item_id: U[1], ...ofTurn() })])];
  ok(cut(NOW).join() === 'ok | ok,weighing | weighing' && cut(First).join() === 'ok | ok | ok,weighing | weighing | weighing', 'of two copies that fit it is the nearest in time (RED: the first: the pieces of the second stand beside it)', [cut(NOW), cut(First)]);
  // a thought and a message, a commentary and an answer with the same words are not copies of each other
  const kinds = merged(NOW, [program(5, '', 'ok', { shape: 'old' }), program(6, '', 'ok', { shape: 'old', phase: 'final_answer' })], [item(7, { type: 'reasoning', summary: [{ type: 'summary_text', text: 'ok' }], content: null, item_id: 'rs_1', ...ofTurn() })]);
  ok(kinds === 'ok | ok | ok', 'an answer is no copy of a commentary, nor a thought of either', kinds);
}

console.log('— ③ one id, two texts');
{
  const whole = 'The plan stands.<cite>notes</cite>', shown = 'The plan stands.', cite = (road, gap) => merged(road, [program(5, 'msg_a', whole)], [wrapper(5 + gap, 'msg_a', shown)]);
  ok(cite(NOW, 0.02) === shown && cite(NOW, -0.02) === shown, 'the program\'s file holds a citation its screen does not show: one message, in the words shown, whichever comes first', [cite(NOW, 0.02), cite(NOW, -0.02)]);
  const ById = store('e = e || find(byIds(byId, ids.filter(oneText)), sameWords);', '', 'by-words-alone');
  ok(cite(ById, 0.02) === `${whole} | ${shown}`, 'RED (the id both bear not asked): it stands twice', cite(ById, 0.02));
  // the merged list goes through the merge again: it bears one of the two texts, and either copy comes once more
  const more = (road) => { const p = program(5, 'msg_a', whole), w = wrapper(5.02, 'msg_a', shown); return page(road, road.S.mergeCodexRecords(road.S.mergeCodexRecords([context(0), p], [w]), [w, p, w])); };
  const Lone = store('find(byIds(byId, ids.filter(oneText)), sameWords);', 'find(byIds(byId, ids.filter(oneText)), (x) => others(x, s) && sameWords(x));', 'each-side-once');
  ok(more(NOW) === shown && more(Lone) !== shown, '…and merged again with both copies it is one still (RED: the id asked of the other side alone)', [more(NOW), more(Lone)]);
  // a service behind the program that names every message alike: an id that stands for two texts joins none
  const named = [['first', 5], ['second', 7], ['third', 9]], alike = (road) => merged(road, named.map(([t, s]) => program(s, 'msg_0', t)), [wrapper(6.9, 'msg_0', 'second'), wrapper(9.02, 'msg_0', 'third')]);
  ok(alike(NOW) === 'first | second | third', 'an id given to every message joins no two texts: nothing is lost', alike(NOW));
  const Any = store("const oneText = (id) => under.get('ours ' + id) !== null && under.get('theirs ' + id) !== null;", 'const oneText = () => true;', 'any-id');
  ok(alike(Any) !== 'first | second | third', 'RED (that not looked at): a message goes under another\'s words', alike(Any));
  // …nor one text that is a commentary and then the answer, or a heading of two thoughts, by what was sealed with each
  const told = (road) => [merged(road, [program(5, 'msg_0', 'Done.'), program(9, 'msg_0', 'Done.', { phase: 'final_answer' })], []), merged(road, ['A', 'B'].map((seal, i) => item(5 + 85 * i, { ...think, id: 'rs_0', encrypted_content: seal, ...its() })), [])];
  const ByIdAlone = store('find(byIds(here.ids, ids), sameWords) || (seal', 'find(byIds(here.ids, ids), sameTurn) || (seal', 'by-id-alone');
  ok(told(NOW).join() === 'Done. | Done.,weighing | weighing' && told(ByIdAlone).join() === 'Done.,weighing', 'one id and one text, a commentary and the answer, two seals: two each (RED: the id alone asked)', [told(NOW), told(ByIdAlone)]);
}

console.log('— ④ every kind both write');
const plain = (extra) => (p) => ({ ...p, ...extra });
const reply = (from, id, s = 5) => item(s, { type: 'agent_message', id, author: '/root/helper', recipient: '/root', ...from });
/** kind → what the program's file has of it, what the stream has, the cards it makes */
const KINDS = {
  'a message': [[program(5, 'msg_a', 'one')], [wrapper(5.02, 'msg_a', 'one')], 'one'],
  'a thought': [[item(5, { ...think, id: 'rs_1', encrypted_content: 'gAAAAAB', content: [{ type: 'reasoning_text', text: 'weighing it all' }], ...its() })], [item(5.02, { ...think, content: null, item_id: 'rs_1', ...ofTurn() })], 'weighing'],
  'a thought in parts': [[item(5, { type: 'reasoning', id: 'rs_2', summary: [{ type: 'summary_text', text: 'first' }, { type: 'summary_text', text: 'then' }], encrypted_content: 'gAAAAAC', ...its() })], [item(5.02, { type: 'reasoning', summary: [{ type: 'summary_text', text: 'firstthen' }], content: null, item_id: 'rs_2', ...ofTurn() })], 'firstthen'],
  'a stop': [[event(5, { type: 'turn_aborted', turn_id: TURN, reason: 'interrupted', started_at: 1, completed_at: 2, duration_ms: 3 })], [event(5.02, { type: 'turn_aborted', turn_id: TURN, webui_history_mode: 'paginated' })], 'Interrupted'],
  'a turn a jump stopped': [[event(5, { type: 'turn_aborted', turn_id: TURN, reason: 'interrupted' })], [event(5.02, { type: 'turn_aborted', turn_id: TURN, jump: { level: 'now' }, webui_history_mode: 'paginated' })], ''],
  'a compaction': [[event(5, { type: 'context_compacted' })], [event(5.02, { type: 'context_compacted', item_id: 'cmp_1', source: 'item' })], 'Context compacted'],
  'a review begun': [[event(5, { type: 'entered_review_mode', target: { type: 'uncommittedChanges' }, user_facing_hint: 'changes' })], [event(5.02, { type: 'entered_review_mode', item_id: 'rv_1' })], 'Entered review mode'],
  'a review ended': [[event(5, { type: 'exited_review_mode', review_output: { findings: [] } })], [event(5.02, { type: 'exited_review_mode', item_id: 'rv_2' })], 'Exited review mode'],
  'a command': [[item(5, { type: 'function_call', id: 'fc_1', name: 'exec_command', namespace: null, status: 'completed', arguments: '{"cmd":"ls"}', call_id: 'call_1', ...its() }), item(6, { type: 'function_call_output', id: 'fo_1', call_id: 'call_1', output: 'a b', ...its() })],
    [item(5.02, { type: 'function_call', name: 'exec_command', arguments: '{"command":"ls","cwd":"/srv"}', call_id: 'call_1', ...ofTurn() }), item(6.02, { type: 'function_call_output', call_id: 'call_1', output: 'a b', is_error: false, ...ofTurn() })], 'a b'],
  'a change to files': [[item(5, { type: 'custom_tool_call', id: 'ct_1', status: 'completed', call_id: 'call_2', name: 'apply_patch', input: '*** Begin Patch', ...its() }), item(6, { type: 'custom_tool_call_output', id: 'co_1', call_id: 'call_2', output: 'done', ...its() })],
    [item(5.02, { type: 'function_call', name: 'apply_patch', arguments: '{"changes":[]}', call_id: 'call_2', ...ofTurn() }), item(6.02, { type: 'function_call_output', call_id: 'call_2', output: '', is_error: false, ...ofTurn() })], 'done'],
  'a search': [[item(5, { type: 'web_search_call', id: 'ws_1', status: 'completed', action: { type: 'search', query: 'q' }, ...its() })], [item(5.02, { type: 'function_call', name: 'web_search', arguments: '{"query":"q","action":{"type":"search","query":"q"}}', call_id: 'ws_1', ...ofTurn() }), event(5.04, { type: 'web_search_end', call_id: 'ws_1', query: 'q', action: { type: 'search', query: 'q' } })], 'searched: q'],
  'a message between agents': [[reply({ content: [{ type: 'input_text', text: 'Message Type: FINAL_ANSWER\nTask name: /root\nSender: /root/helper\nPayload:\nfound it' }], ...its() }, 'amsg_1')], [reply({ content: [{ type: 'output_text', text: 'found it' }], phase: 'final_answer', delivery: null, msg_type: 'FINAL_ANSWER', ...ofTurn() }, 'msg_9', 5.02)], 'found it'],
  'what a helper did': [[event(5, { type: 'item_completed', item: { type: 'SubAgentActivity', id: 'sa_1', kind: 'completed', agent_thread_id: 'th-2', agent_path: '/root/helper' } })], [event(5.02, { type: 'sub_agent_activity', event_id: 'sa_1', kind: 'completed', agent_thread_id: 'th-2', agent_path: '/root/helper' })], 'helper completed'],
  'a person\'s message': [[item(5.02, { type: 'message', id: 'msg_u', role: 'user', status: 'completed', content: [{ type: 'input_text', text: 'hello', annotations: [] }], ...its() })], [item(5, { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'hello' }], webui_msg_id: 'm-1' })], 'hello'],
};
{
  const later = plain({ weight: 3 }), more = (recs) => recs.map((r) => ({ ...r, payload: later(r.payload) }));
  const count = (road, recs) => drawn(road, recs).length;
  const rows = Object.entries(KINDS).map(([kind, [theirs, ours, want]]) => {
    const alone = count(NOW, ours), got = [[theirs, ours], [more(theirs), ours], [theirs, more(ours)]].map(([t, o]) => NOW.S.mergeCodexRecords([context(0), ...t], o));
    return { kind, alone, cards: got.map((r) => count(NOW, r)), text: page(NOW, got[0]), want };
  });
  const off = rows.filter((r) => !r.cards.every((n) => n === r.alone) || r.text !== r.want || r.alone !== (r.kind === 'a turn a jump stopped' ? 0 : 1));
  ok(rows.length === 14 && off.length === 0, `${rows.length} kinds, one record of each from both writers: as many cards as from one writer alone (a turn a jump stopped has none), each with its words, with a field more on either side too`, off.map((r) => `${r.kind}: ${r.alone}/${r.cards} «${r.text}»`));
  const twiceBy = (road) => Object.entries(KINDS).filter(([, [theirs, ours]]) => count(road, road.S.mergeCodexRecords([context(0), ...theirs], ours)) > count(NOW, ours)).map(([kind]) => kind).join(', ');
  const Before = both("const TOLD_TWICE = new Set(['turn_aborted', 'context_compacted', 'entered_review_mode', 'exited_review_mode']);", 'const TOLD_TWICE = new Set();', 'lines-left'), Unsaid = both("  return text ? { kind, text, phase: kind === 'message' && typeof item.phase === 'string' ? item.phase : '' } : null;", '  return null;', 'words-left');
  ok(twiceBy(NOW) === '' && twiceBy(Before) === 'a stop, a turn a jump stopped, a compaction, a review begun, a review ended' && twiceBy(Unsaid) === 'a message, a thought, a thought in parts', 'RED (as they were known before): a message and a thought stand twice, and so do a stop, a compaction and a review\'s two lines; a jump\'s stop reads «Interrupted»', [twiceBy(NOW), twiceBy(Before), twiceBy(Unsaid)]);
  const Person = store('  const bare = { type: payload.type, role: payload.role, content: payload.content };', "  const bare = { ...payload }; for (const k of [...WEBUI_USER_MARKERS, 'id', 'internal_chat_message_metadata_passthrough']) delete bare[k];", 'person-left');
  ok(twiceBy(Person) === 'a person\'s message', 'RED (a person\'s message by what is left of it): it would stand twice the day its record gains a field', twiceBy(Person));
  // …and the two lines of one, written on both sides of a turn's begin: within a few seconds they are one
  const over = (road) => merged(road, [event(19.99, { type: 'context_compacted' }), context(20, NEXT)], [event(20.01, { type: 'context_compacted', item_id: 'cmp_1', source: 'item' })]), Within = store('justNow(all, ts, lacks) || ', '', 'one-turn');
  ok(over(NOW) === 'Context compacted' && over(Within) === 'Context compacted | Context compacted', 'a compaction told on both sides of a turn\'s begin is one (RED: looked for in one turn alone)', [over(NOW), over(Within)]);
  // more than one compaction in a long turn: as many as there were
  const lines = [event(5, { type: 'context_compacted' }), event(90, { type: 'context_compacted' })], two = (road, tail) => merged(road, lines, [event(5.02, { type: 'context_compacted', item_id: 'cmp_1', source: 'item' }), event(90.02, { type: 'context_compacted', item_id: 'cmp_2', source: 'item' })].slice(tail));
  const three = [0, 1, 2].map((tail) => two(NOW, tail)), Turn = store(' && x.ours === ours && (near(x) || recordThreadOf(x.record) !== recordThreadOf(record)));', ' && x.ours === ours);', 'one-a-turn');
  ok(three.every((x) => x === 'Context compacted | Context compacted') && two(Turn, 1) === 'Context compacted', 'two compactions of one turn are two, with the whole stream, its end or none of it (RED: one a turn, the second is gone)', [three, two(Turn, 1)]);
  const numbered = (road) => merged(road, [], [event(5, { type: 'context_compacted', item_id: 'item-3', source: 'item' }), context(20, NEXT), event(25, { type: 'context_compacted', item_id: 'item-3', source: 'item' })]), Anywhere = store('(justNow(all, ts, (x) => x.id === id) || find(here, (x) => x.id === id))', 'find(all, (x) => x.id === id)', 'any-id-of-a-line');
  ok(numbered(NOW) === 'Context compacted | Context compacted' && numbered(Anywhere) === 'Context compacted', 'two compactions under one made-up id, in two turns, are two (RED: the id asked over the whole conversation)', [numbered(NOW), numbered(Anywhere)]);
  const parent = NOW.S.tagRecordThread([context(0), ...lines.slice(0, 1).map((r) => ({ ...r }))], 'th-parent'), child = NOW.S.tagRecordThread([context(30), event(31, { type: 'context_compacted' })], 'th-child');
  ok(page(NOW, NOW.S.mergeCodexRecords(parent, child)) === 'Context compacted', '…and one that a fork\'s file repeats from its parent\'s is one', page(NOW, NOW.S.mergeCodexRecords(parent, child)));
  // `status`, in a message and in a call since October, is a field the table knows. (The program's lines bear `metadata` beside the payload too, which it does not yet)
  const strange = (MM) => { const mm = new MM('w-shape'); mm.convertHistory([context(0), program(5, 'msg_a', 'one'), KINDS['a command'][0][0]]); return mm.messages.filter((m) => m.noticeKind === 'unknown-fields').length; };
  ok(strange(NOW.MM) === 0, 'and the `status` of a message and of a call makes no «unknown field» line', strange(NOW.MM));
  const file = MUT.write(SHAPES, anchored(read(SHAPES), "'codex:rollout:response_item/message': sh(['type', 'id', 'role', 'status', ", "'codex:rollout:response_item/message': sh(['type', 'id', 'role', ", 'no-status'), 'no-status');
  const Strange = MUT.load(MANAGER, anchored(read(MANAGER), "require('./record-shape.js')", `require(${JSON.stringify(file)})`, 'no-status'), 'no-status').CodexMessageManager;
  ok(strange(Strange) === 1, 'RED (`status` not among the fields known): each such conversation has one', strange(Strange));
}

console.log('— ⑤ a hub that starts, a list read anew');
{
  const DAY = path.join(HOME, '.codex', 'sessions', '2026', '12', '25');
  fs.mkdirSync(DAY, { recursive: true });
  const line = (r) => JSON.stringify(r) + '\n', person = (s, own) => item(s, { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'go on' }], ...(own ? { webui_msg_id: 'm-1' } : { id: 'msg_u', ...its() }) });
  const file = [{ timestamp: at(0), type: 'session_meta', payload: { id: TID, session_id: TID, cwd: '/srv', cli_version: '0.185.0' } }, event(0.1, { type: 'task_started', turn_id: TURN }), context(0.2), person(0.3), program(5, 'msg_a', 'one'), program(6, 'msg_b', 'two parts'), program(9, 'msg_c', 'the end', { phase: 'final_answer' }), event(9.5, { type: 'task_complete', turn_id: TURN })];
  fs.writeFileSync(path.join(DAY, `rollout-2026-12-25T01-00-00-${TID}.jsonl`), file.map(line).join(''));
  C._resetRolloutIndexForTests(); await C.refreshCodexRolloutIndex();
  const piece = (s, id, delta) => event(s, { type: 'agent_message_delta', item_id: id, delta });
  // the last piece of a message is read from the program after the file's whole copy was written: two processes, two clocks
  const ring = [person(0, true), event(0.12, { type: 'task_started', turn_id: TURN }), context(0.22), piece(4.9, 'msg_a', 'one'), wrapper(5.02, 'msg_a', 'one'), piece(5.9, 'msg_b', 'two '), piece(6.01, 'msg_b', 'parts'), wrapper(6.02, 'msg_b', 'two parts'), piece(8.9, 'msg_c', 'the end'), wrapper(9.02, 'msg_c', 'the end', { phase: 'final_answer' }), event(9.52, { type: 'task_complete', turn_id: TURN, webui_history_mode: 'paginated' })];
  const records = ({ S }, recs = ring) => new S.CodexSessionMessages({ backend: 'codex', mode: 'chat', backendSessionId: TID, cwd: '/srv', buffer: recs.map(line).join('') }, TID, {}).rawAsync();
  const WANT = 'go on | one | two parts | the end', cardsOf = async (road, recs) => drawn(road, await records(road, recs)), said = (cards) => cards.map(textOf).join(' | ');
  const live = drawn(NOW, ring), start = await cardsOf(NOW), again = await cardsOf(NOW), ended = await cardsOf(NOW, []), rest = await cardsOf(NOW, ring.slice(7));
  ok([live, start, again, ended, rest].every((x) => said(x) === WANT), 'the page before, the hub started anew, the list let go and read again, the conversation from its file alone, with the end of the stream alone: each message once', [live, start, again, ended, rest].map(said));
  ok(start.every((m) => m.status === 'complete') && start.map((m) => m.id).join() === again.map((m) => m.id).join() && start.map((m) => m.id).join() === live.map((m) => m.id).join(), 'each read of the file and the stream gives each card the id it had on the page before', [live, start, again].map((x) => x.map((m) => m.id)));
  ok(ended.slice(1).every((m, i) => m.id !== start[i + 1].id) && ended[1].id === drawn(NOW, [program(5, 'msg_a', 'one')])[0].id, '…where the stream still holds the pieces of a message its card is begun by the first of them and bears that record\'s id, as before: the file alone gives the whole\'s', [ended, start].map((x) => x.map((m) => m.id)));
  // the red copies read here, in this process: the reader hands its merge to a worker, which loads the tree's own
  const here = ({ S, MM }, recs = ring) => said(drawn({ MM }, new S.CodexSessionMessages({ backend: 'codex', mode: 'chat', backendSessionId: TID, cwd: '/srv', buffer: recs.map(line).join('') }, TID, {}).raw()));
  ok(here(NOW) === WANT, '…and by the road without a worker', here(NOW));
  const Pieces = store("if (record.type === 'event_msg' && DELTAS.has(p.type)) {", 'if (false) {', 'pieces'), late = here(Pieces);
  ok(late !== WANT && late.split(' | ').length === 5, 'RED (a piece that comes after the whole is kept): it begins a second card', late);
  const Before = both("  return text ? { kind, text, phase: kind === 'message' && typeof item.phase === 'string' ? item.phase : '' } : null;", '  return null;', 'before'), was = here(Before);
  ok(was.split(' | ').length > 6, 'RED (as before): the hub started, each of the agent\'s messages stands twice', was);
  // an older program's file has no ids: the last piece names an item only the stream knows, and its whole is still to come
  const U = '01a07000-0000-7000-8000-0000000000c1', older = (road) => merged(road, [program(6, '', 'two parts', { shape: 'old' })], [piece(5.9, U, 'two '), piece(6.01, U, 'parts'), wrapper(6.02, U, 'two parts')]);
  const Known = store(' || (here && (here.sorts.get(place) || []).some((l) => justNow(l.all, ts, ends)))', '', 'its-whole');
  ok(older(NOW) === 'two parts' && older(Known) === 'two parts | parts', '…and where the file has no ids (RED: only the ids asked)', [older(NOW), older(Known)]);
  // A MESSAGE THE AGENT IS STILL WRITING as the hub starts: every piece of it, two alike in one moment too, under an id another turn's message bears as well
  const writing = (road) => merged(road, [program(5, 'msg_0', 'one'), context(20, NEXT)], [wrapper(5.02, 'msg_0', 'one'), context(20.02, NEXT), piece(21, 'msg_0', 'na '), piece(21, 'msg_0', 'na '), piece(21.8, 'msg_0', 'hey')]);
  const Alike = store('return stop ? { before: stop.record } : false;', 'return stop ? { before: stop.record } : null;', 'pieces-alike');
  ok(writing(NOW) === 'one | na na hey' && writing(Alike) === 'one | na hey', 'a message still being written stands with each of its pieces (RED: two alike held for one)', [writing(NOW), writing(Alike)]);
  // …and the next message under the same id, whose first piece stands in the words before it: behind the stream's own whole, in the next turn, later; and one whose words do not
  const next = (road, s, delta, { own = false, turn = '' } = {}) => merged(road, [program(5, 'msg_0', 'one'), ...(turn ? [context(5.5, turn)] : [])], [...(own ? [wrapper(5.02, 'msg_0', 'one')] : []), piece(s, 'msg_0', delta)]);
  const got = [next(NOW, 6, 'on', { own: true }), next(NOW, 6, 'on', { turn: NEXT }), next(NOW, 21, 'on'), next(NOW, 6, 'and')], Own = store('ends = (e) => !e.ours && ', 'ends = (e) => ', 'own-whole'), Late = store('(e) => ts - e.ts <= NEAR_MS && test(e))', 'test)', 'any-time'), Words = store("ends = (e) => !e.ours && e.text.includes(p.delta || '');", 'ends = (e) => !e.ours;', 'any-words');
  const lostPiece = [next(Own, 6, 'on', { own: true }), next(Late, 21, 'on'), next(Words, 6, 'and')];
  ok(got.join() === 'one | on,one | on,one | on,one | and' && lostPiece.every((x) => x === 'one'), '…and the next message\'s first piece is its own (RED: behind the stream\'s whole; RED: the time not looked at; RED: its words)', [got, lostPiece]);
  // THE PERSON's STOP WHILE THE AGENT THINKS: the file's stop, then the last piece of the thought, then the stream's stop. The one that stands closes the whole thought
  const think2 = (s, delta) => event(s, { type: 'agent_reasoning_delta', item_id: 'rs_9', delta }), stopped = (road) => { const cards = drawn(road, road.S.mergeCodexRecords([context(0), event(5, { type: 'turn_aborted', turn_id: TURN, reason: 'interrupted' })], [think2(4.9, 'weigh'), think2(5.008, 'ing'), event(5.015, { type: 'turn_aborted', turn_id: TURN, webui_history_mode: 'paginated' }), item(30, { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'go on' }], webui_msg_id: 'm-2' })])); return cards.map((m) => textOf(m) + (m.status === 'streaming' ? ' …' : '')).join(' | '); };
  const Behind = store('return stop ? { before: stop.record } : false;', 'return false;', 'behind-the-stop');
  ok(stopped(NOW) === 'weighing | Interrupted | go on' && stopped(Behind) !== stopped(NOW), 'a piece of a thought behind the file\'s stop stands before it, and the stop closes the thought (RED: it stays behind, a card of its own)', [stopped(NOW), stopped(Behind)]);
  // …of ITS turn: the next one's first thought, begun right behind it, is behind it
  const AnyStop = store('notices.get(`turn_aborted at ${pos}`)', "notices.get('turn_aborted')", 'any-stop'), goesOn = (road) => merged(road, [event(5, { type: 'turn_aborted', turn_id: TURN, reason: 'interrupted' }), context(6, NEXT)], [think2(7, 'weighing')]);
  ok(goesOn(NOW) === 'Interrupted | weighing' && goesOn(AnyStop) === 'weighing | Interrupted', '…while the thought the next turn begins with, two seconds later, stands behind that stop (RED: the turn of the piece not asked)', [goesOn(NOW), goesOn(AnyStop)]);
}
{
  // THE PROGRAM's REAL BYTES (0.177.3), and beside each message the wrapper's record in the wrapper's real shape (data/bin/codex-chat-wrapper.js, agentMessage)
  const REAL = Object.values(JSON.parse(read('scripts/fixtures/codex-taken-back-0.177.3.json')).files)[0].map((l) => JSON.parse(l)), said = REAL.filter((r) => r.type === 'response_item' && r.payload.role === 'assistant'), after = (r) => new Date(Date.parse(r.timestamp) + 20).toISOString();
  const ring = said.map((r) => ({ timestamp: after(r), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: r.payload.content.map((b) => b.text).join('') }], phase: null, item_id: r.payload.id, thread_id: TID, turn_id: r.payload.internal_chat_message_metadata_passthrough.turn_id } }));
  const answers = ({ S, MM }) => drawn({ MM }, S.mergeCodexRecords(REAL, ring)).map(textOf).filter((t) => /^VS-A/.test(t)).join(' | ');
  const Before = both("  return text ? { kind, text, phase: kind === 'message' && typeof item.phase === 'string' ? item.phase : '' } : null;", '  return null;', 'real-before');
  ok(said.length === 3 && answers(NOW) === 'VS-A11 done | VS-A12 done | VS-A13 done' && answers(Before) === 'VS-A11 done | VS-A11 done | VS-A12 done | VS-A12 done | VS-A13 done | VS-A13 done', 'over the program\'s real bytes each of its messages stands once (RED: as before, twice)', [answers(NOW), answers(Before)]);
  // …and a card read from that file has the id the release before this one gave it, by which the search's index knows it
  ok(idsOf(NOW, [said[0]]) === 'w-once:h:1ni6s5j:145', 'a card read from the file has the id the index of the search has for it', idsOf(NOW, [said[0]]));
}

console.log('— a message cut off, and a compaction said too early (rows B-1970, B-18d9)');
{
  // the program marks it in its own file alone (`status`; the value is the service's own word: no kept run holds one). The stream's copy stands for both, so the mark goes with it, and the card's id stays the stream's
  const whole = program(5, 'msg_a', 'one'), short = { ...whole, payload: { ...whole.payload, status: 'incomplete' } }, stream = wrapper(5.02, 'msg_a', 'one'), bits = [event(4.9, { type: 'agent_message_delta', item_id: 'msg_a', delta: 'on' })];
  const marks = (road, file, ours) => drawn(road, road.S.mergeCodexRecords([context(0), ...file], ours)).map((m) => `${textOf(m)}${m.backendMeta?.cutOff ? ', cut off' : ''}`).join(' | ');
  const all = (road) => [marks(road, [short], []), marks(road, [short], [stream]), marks(road, [short], [{ ...stream, timestamp: at(4.98) }]), marks(road, [short], bits)], Lost = store('...(cutOff(its) ? { webui_cut_off: true } : {}),', '', 'cut-off-lost');
  ok(all(NOW).every((x) => x === 'one, cut off') && marks(NOW, [whole], [stream]) === 'one' && marks(NOW, [], [stream]) === 'one', 'a message the program marks as cut off is one card that says so, from the file alone, beside the stream\'s copy, whichever comes first, and where the stream had begun to draw it', [all(NOW), marks(NOW, [whole], [stream])]);
  ok(marks(Lost, [short], [stream]) === 'one', 'RED (the mark not taken over): with the stream beside it nothing is said', marks(Lost, [short], [stream]));
  const Keyed = { ...NOW, MM: MUT.load(MANAGER, anchored(read(MANAGER), 'webui_no_commit, webuiNoCommit, webui_cut_off, thread_id,', 'webui_no_commit, webuiNoCommit, thread_id,', 'mark-in-the-id'), 'mark-in-the-id').CodexMessageManager }, idOf = (road) => idsOf(road, NOW.S.mergeCodexRecords([], [stream, short]));
  ok(idOf(NOW) === idsOf(NOW, [stream]) && idOf(Keyed) !== idsOf(NOW, [stream]), '…under the id the stream\'s copy alone gives, which an open page has it under (RED: the mark in it, another one)', [idOf(NOW), idOf(Keyed)]);

  // a wrapper started before the cure said «compacted» as the program took the command, a minute early; its item says it when it is so
  const early = event(5, { type: 'context_compacted', source: 'rpc' }), file = event(90, { type: 'context_compacted' }), done = event(90.02, { type: 'context_compacted', item_id: 'cmp_1', source: 'item' });
  const roads = (road) => [merged(road, [file], [early, done]), merged(road, [], [early, done]), merged(road, [file], [early])];
  const Kept = both("event.type === 'context_compacted' && event.source === 'rpc'", 'false', 'early-kept'), Paired = store('        if (saidTooEarly(p)) return true;\n', '', 'early-paired');
  ok(roads(NOW).every((x) => x === 'Context compacted') && roads(Kept).slice(0, 2).every((x) => x === 'Context compacted | Context compacted'), 'what such a wrapper wrote is one compaction on the page: with both files, with its stream alone, and where the stream\'s end is not there (RED: the early line kept, two)', [roads(NOW), roads(Kept)]);
  ok(roads(Paired)[2] === '', 'RED (the early line taken for a copy of the file\'s): there the compaction would be said nowhere', roads(Paired));
}

console.log('— ⑥ one sentence, all night');
{
  const N = 600, all = [...Array(N).keys()], each = (f) => all.map(f), U = (i) => `01a07000-0000-7000-8000-${String(i).padStart(12, '0')}`, seconds = (i) => 10 * i + 5;
  const file = (id, turn = () => TURN) => each((i) => program(seconds(i), id(i), 'still at it', { turn: turn(i), ...(id(i) ? {} : { shape: 'old' }) })), stream = (id, turn = () => TURN) => each((i) => wrapper(seconds(i) + 0.02, id(i), 'still at it', { turn: turn(i) }));
  const own = (i) => `msg_${i}`, none = () => '', thoughts = [each((i) => item(seconds(i), { ...think, encrypted_content: `gAAAAAB${i}`, ...its() })), each((i) => item(seconds(i) - 0.02, { ...think, content: null, item_id: U(i), ...ofTurn() }))];
  const NIGHTS = {
    'a turn each': [[...each((i) => context(10 * i, U(i))), ...file(own, U)], stream(own, U)],
    'in one turn': [file(own), stream(own)],
    'in one turn, the stream cut': [file(own), stream(own).slice(N / 2)],
    'in one turn, a file with no ids': [file(none), stream(U)],
    'thoughts under one heading, a file with no ids': thoughts,
    'thoughts under one heading and one id': [each((i) => item(seconds(i), { ...think, id: 'rs_0', encrypted_content: `gAAAAAB${i}`, ...its() })), []],
  };
  /** how many kept records one record is held against, in the mean */
  const steps = ({ S }, [theirs, ours]) => { const before = S.mergeCounts().looked, got = S.mergeCodexRecords([context(0), ...theirs], ours).filter((r) => r.type === 'response_item'); return { said: got.length, each: Math.round((S.mergeCounts().looked - before) / (theirs.length + ours.length) * 10) / 10 }; };
  const nights = Object.entries(NIGHTS).map(([night, recs]) => ({ night, ...steps(NOW, recs) }));
  ok(nights.every((x) => x.said === N && x.each <= (x.night.endsWith('and one id') ? 20 : 5)), `one sentence ${N} times: each stands, and a record is held against a few, not against all before it`, nights);
  const NoTurn = store('const placesOf = (turn, pos) => (turn && turn !== pos ? [turn, pos] : [pos]);', "const placesOf = () => [''];", 'no-turn'), OneByOne = store('e.phase, e.turn].join();', 'e.phase, e.turn, e.n].join();', 'one-by-one'), AllOfId = store('(map.get(`${x} ${i}`) || []).slice(-8)', '(map.get(`${x} ${i}`) || [])', 'all-of-an-id');
  const walks = [steps(NoTurn, NIGHTS['a turn each']), steps(OneByOne, NIGHTS['in one turn, a file with no ids']), steps(AllOfId, NIGHTS['thoughts under one heading and one id'])];
  ok(walks.every((x) => x.said === N && x.each > 50), 'RED (kept by the words alone, without the turn; each looked at, not the first of its sort; all that bear one id): it grows with the night', walks);
}

console.log('— ⑦ the person types while the agent writes');
{
  const ROOM = require(path.join(REPO, 'src/private-room.js')), typed = (s, words, id) => item(s, { type: 'message', role: 'user', content: [{ type: 'input_text', text: words }], webui_msg_id: id }), piece = (s, id, delta) => event(s, { type: 'agent_message_delta', item_id: id, delta }), begins = (s, turn = TURN) => event(s, { type: 'task_started', turn_id: turn }), ends = (s, turn = TURN) => event(s, { type: 'task_complete', turn_id: turn });
  const heard = ({ MM }, recs) => { const mm = new MM('w-typed'); for (const r of recs) mm.processLive(r); return mm.messages.filter((m) => m.role !== 'system'); }, seen = (cards) => cards.map((m) => `${textOf(m)}${m.status === 'streaming' ? ' …' : ''}`).join(' | '), room = (cards) => ROOM.turnsOf(cards).map((t) => `${t.text} ${t.said ? t.said.text : '-'}`).join(' | ');
  // (as the wrapper writes them: the line first, then the turn's settings, then its begin)
  const open = [typed(1, 'the pumps?', 'm-1'), context(1.05), begins(1.1), piece(2, 'msg_a', 'The pumps ru'), typed(3, 'and the crane?', 'm-2'), piece(4, 'msg_a', 'n.')], over = [...open, wrapper(5, 'msg_a', 'The pumps run.'), wrapper(8, 'msg_b', 'It turns.'), ends(9)], half = heard(NOW, open), whole = heard(NOW, over);
  ok(seen(half) === 'the pumps? | The pumps run. … | and the crane?' && seen(whole) === 'the pumps? | The pumps run. | and the crane? | It turns.' && room(whole) === 'the pumps? The pumps run. | and the crane? It turns.', 'the message goes on in its own card above the line, once, and the first line has the whole of it for its answer', [seen(half), seen(whole), room(whole)]);
  const Late = { MM: MUT.load(MANAGER, anchored(read(MANAGER), 'if (first) { this._finalizeStreaming(emit, { includeReasoning: true }); this._turnBegins(); }', 'if (first && this._turnRunning === 0) this._turnBegins();', 'the-begin-is-not-seen'), 'the-begin-is-not-seen').CodexMessageManager }, unseen = heard(Late, over); ok(seen(unseen) !== seen(whole) && whole.filter((m) => m.role === 'user').map((m) => m.turnStart === true).join() === 'true,false' && unseen.filter((m) => m.role === 'user').every((m) => m.turnStart === true), 'RED (the begin of a turn whose settings came first is not seen, as it was): no turn runs for the list, so the line closes the text, and each line counts as one that began a turn', [seen(unseen), whole.map((m) => m.turnStart)]);
  const Shut = { MM: MUT.load(MANAGER, anchored(read(MANAGER), 'if ((!queueMsgId || webuiMsgId) && !this._turnRunning) this._finalizeStreaming(emit);', 'if (!queueMsgId || webuiMsgId) this._finalizeStreaming(emit);', 'any-line-closes-it'), 'any-line-closes-it').CodexMessageManager }, was = heard(Shut, over);
  ok(seen(was) === 'the pumps? | The pumps ru | and the crane? | The pumps run. | It turns.' && room(was).startsWith('the pumps? The pumps ru |'), 'RED (any typed line closes it): half a sentence stands there for good, the whole once more below, and the first line has the half for its answer', [seen(was), room(was)]);
  // the turn ends before that text is told whole: closed by its name, though the person's line stands below it
  const cut = [...open, event(5, { type: 'turn_aborted', turn_id: TURN, reason: 'interrupted' })], stopped = heard(NOW, cut), Scan = { MM: MUT.load(MANAGER, anchored(read(MANAGER), 'for (const id of [...this.streamingAgentMessages.values(), ...(includeReasoning ? this.streamingReasoningMessages.values() : [])]) {', 'for (const id of []) {', 'by-the-scan-alone'), 'by-the-scan-alone').CodexMessageManager }, left = heard(Scan, cut), at7 = (cards) => (cards.find((m) => textOf(m) === 'The pumps run.') || {}).status;
  ok(at7(stopped) === 'complete' && at7(left) === 'streaming', 'a turn that is stopped closes it all the same (RED, by the scan up to the last line alone: it is being written for good)', [seen(stopped), seen(left)]);
  // the same begin read once more (the program's file has it as well as the stream) closes nothing
  const again = [...open.slice(0, 4), begins(2.2), ...open.slice(4)], Each = { MM: MUT.load(MANAGER, anchored(read(MANAGER), 'if (first) { this._finalizeStreaming(', 'if (true) { this._finalizeStreaming(', 'each-begin-counts'), 'each-begin-counts').CodexMessageManager }, twice = [seen(heard(NOW, again)), seen(heard(Each, again))]; ok(twice[0] === seen(half) && twice[1] !== twice[0], 'one begin that is read twice begins one turn (RED, each counts: the text is cut where the second one stands)', twice);
  // an end that names a turn begun before the one that runs is that one's, read late: the program's file and the stream each tell of it (a hub that starts in the middle)
  const twoTurns = [typed(1, 'one', 'm-1'), context(1.05), begins(1.1), wrapper(2, 'msg_0', 'done'), ends(3), context(3.05, NEXT), begins(3.1, NEXT), ends(3.2), begins(3.3, NEXT), piece(4, 'msg_a', 'The pumps ru'), typed(5, 'two', 'm-2'), piece(6, 'msg_a', 'n.')], AnyEnd = { MM: MUT.load(MANAGER, anchored(read(MANAGER), '(named ? !before :', '(named ? true :', 'any-end-ends-it'), 'any-end-ends-it').CodexMessageManager }, older = [seen(heard(NOW, twoTurns)), seen(heard(AnyEnd, twoTurns))];
  ok(older[0] === 'one | done | The pumps run. … | two' && older[1] !== older[0], 'an end that names the turn before ends nothing of the one that runs (RED, any end does: the person\'s line cuts the text again)', older);
  // …and what the page hears of a failure in the middle: the row, and no word that the turn is over; the half of an answer that the program tries again is closed, for it is written anew under another id
  const hears = (recs) => { const mm = new NOW.MM('w-ops'), ops = []; mm.onOp((o) => ops.push(o)); for (const r of recs) mm.processLive(r); return [ops.filter((o) => o.op === 'meta' && o.subtype === 'turn_complete').length, mm.messages.filter((m) => m.role === 'assistant').map((m) => `${textOf(m)} ${m.status}`).join()]; }, mid = (more) => event(2.5, { type: 'task_failed', error: 'stream disconnected', ...more });
  const words7 = [hears([...open.slice(0, 4), mid({})]), hears([...open.slice(0, 4), mid({ in_turn: TURN, will_retry: true }), piece(3, 'msg_b', 'The')]), hears([...open.slice(0, 4), mid({ turn_id: TURN })])];
  ok(JSON.stringify(words7) === JSON.stringify([[0, 'The pumps ru streaming'], [0, 'The pumps ru complete,The streaming'], [1, 'The pumps ru complete']]), 'a failure in the middle of a turn sends the page no word that it is over; what is tried again closes the half; the turn\'s own end says it', words7);
  { const W = read('data/bin/codex-chat-wrapper.js'), i = W.lastIndexOf("  if (method === 'error') {") /* the conversation's own: the first such block is another agent's */, body = W.slice(i, W.indexOf('\n  }\n', i) + 5), tells = (params) => { let got = null; new Function('method', 'params', 'emitTaskEvent', `(() => { ${body} })();`)('error', params, (type, p) => { got = got || { type, ...p }; }); return got; }, a = tells({ threadId: 't', turnId: TURN, willRetry: true, error: { message: 'x' } }), b = tells({ threadId: 't', message: 'x' });
    ok(i > 0 && a.type === 'task_failed' && a.in_turn === TURN && a.will_retry === true && !('turn_id' in a) && !('in_turn' in b) && !('will_retry' in b), 'the wrapper hands on the turn that an error names and whether it is tried again, never as the turn\'s own end, and nothing where the program says neither', { a, b }); }
  // a failure that names no turn is a report in the middle of one; the one that names it is its end
  const fails = (named) => heard(NOW, [...open.slice(0, 4), event(2.5, { type: 'task_failed', error: 'the line was not queued', ...(named ? { turn_id: TURN } : {}) }), ...open.slice(4)]), told = [fails(false), fails(true)].map((cards) => cards.filter((m) => m.role === 'assistant').map((m) => `${textOf(m)} ${m.status}`).join());
  ok(told[0] === 'The pumps run. streaming' && told[1] !== told[0], 'a failure that names no turn stops nothing: the message goes on in its card; one that names the turn ends it', told);
  // a turn whose end never came (its program died): the next begin closes what it left open; and where the list has read no begin at all, a typed line does, as before
  const died = heard(NOW, [typed(1, 'one', 'm-1'), context(1.05), begins(1.1), piece(2, 'msg_a', 'half'), typed(3, 'two', 'm-2'), context(3.05, NEXT), begins(3.1, NEXT)]), lost = heard(NOW, [typed(1, 'one', 'm-1'), piece(2, 'msg_a', 'half'), typed(3, 'two', 'm-2')]); ok([died, lost].every((x) => seen(x) === 'one | half | two'), 'a text that its turn never finished is closed as the next turn begins, or by a typed line where no begin was read', [seen(died), seen(lost)]);
}
report();
